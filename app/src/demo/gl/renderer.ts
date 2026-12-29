/**
 * Draws a Scene3D (src/demo/scene3d.ts) with WebGL: lit ellipsoids, exact tapered capsules (one
 * shared mesh, shaped in the vertex shader), boxes and triangle shapes; a floor with a grid and
 * soft contact shadows; the target areas glowing on the skin. Orthographic camera on the same view
 * box as the SVG drawing, so framing, cues and controls stay identical.
 *
 * Plain WebGL 1 calls and GLSL ES 1.00 only (no extensions, textures, instancing or VAOs): the same
 * code runs on an expo-gl context in the app and on a browser canvas in the web build and its tests.
 */
import type { Vec3 } from '../../anatomy3d/vec';
import type { ViewBox } from '../draw';
import { HUMAN_BONES, HUMAN_STRIDE, humanMesh } from '../human';
import { COLORS3D, MAX_GLOWS, MAX_SHADOWS, type RGB, type Scene3D, type Shape3D } from '../scene3d';

/** The WebGL calls used here (an expo-gl context or a browser WebGLRenderingContext). */
export type GL = WebGLRenderingContext;

export interface RenderOptions {
  /** Drawing-buffer size in device pixels. */
  width: number;
  height: number;
  /** Flip left-right (left-side demos). */
  mirror?: boolean;
  /** Clear colour, sRGB. */
  background: RGB;
}

// ─── Shaders ────────────────────────────────────────────────────────────────────────────
const PRECISION = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

const MESH_VS = `
attribute vec3 aPos;
attribute vec3 aNrm;
uniform mat4 uViewProj;
uniform mat3 uM;
uniform mat3 uN;
uniform vec3 uC;
uniform float uDepthBias;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vec3 p = uC + uM * aPos;
  vNormal = uN * aNrm;
  vWorld = p;
  gl_Position = uViewProj * vec4(p, 1.0);
  gl_Position.z -= uDepthBias;
}`;

// Tapered capsule: each vertex is (azimuth, ring 0…1, end 0 = A / 1 = B). Rings of end A run from its
// pole up to the circle where the tangent cone touches sphere A; end B's from there to B's pole —
// so the band between the two ends is exactly the cone.
const CAPSULE_VS = `
attribute vec3 aCap;
uniform mat4 uViewProj;
uniform vec3 uA;
uniform vec3 uB;
uniform float uRa;
uniform float uRb;
uniform mat3 uBasis;
uniform float uDepthBias;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  float d = length(uB - uA);
  float s = clamp((uRa - uRb) / max(d, 0.0001), -0.98, 0.98);
  float phi = asin(s);
  float polar = aCap.z < 0.5 ? mix(-1.5707963, phi, aCap.y) : mix(phi, 1.5707963, aCap.y);
  vec3 nl = vec3(cos(polar) * cos(aCap.x), cos(polar) * sin(aCap.x), sin(polar));
  vec3 n = uBasis * nl;
  vec3 c = aCap.z < 0.5 ? uA : uB;
  float r = aCap.z < 0.5 ? uRa : uRb;
  vec3 p = c + n * r;
  vNormal = n;
  vWorld = p;
  gl_Position = uViewProj * vec4(p, 1.0);
  gl_Position.z -= uDepthBias;
}`;

// The human body: linear-blend skinning, up to 4 segments per vertex (three vec4 rows per segment).
const HUMAN_VS = `
attribute vec3 aPos;
attribute vec3 aNrm;
attribute vec4 aBone;
attribute vec4 aWt;
attribute vec4 aMat;
uniform mat4 uViewProj;
uniform vec4 uBone[${HUMAN_BONES * 3}];
uniform float uPush;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec4 vCloth;
varying vec2 vEye;
void addBone(float b, float w, vec4 p, vec3 n, inout vec3 sp, inout vec3 sn) {
  int i = int(b + 0.5) * 3;
  vec4 r0 = uBone[i];
  vec4 r1 = uBone[i + 1];
  vec4 r2 = uBone[i + 2];
  sp += w * vec3(dot(r0, p), dot(r1, p), dot(r2, p));
  sn += w * vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n));
}
void main() {
  vec4 p = vec4(aPos, 1.0);
  vec3 sp = vec3(0.0);
  vec3 sn = vec3(0.0);
  addBone(aBone.x, aWt.x, p, aNrm, sp, sn);
  addBone(aBone.y, aWt.y, p, aNrm, sp, sn);
  addBone(aBone.z, aWt.z, p, aNrm, sp, sn);
  addBone(aBone.w, aWt.w, p, aNrm, sp, sn);
  vNormal = sn;
  vWorld = sp;
  // Distances to the shorts' edges and the hairline (cm) and the face marks, interpolated so each
  // edge is a clean line through the triangles; eyes carry their iris coordinate instead.
  float eye = step(4.5, aMat.x);
  vCloth = vec4(mix(aMat.y, -6.0, eye), aMat.z, aMat.w, 0.0);
  vEye = vec2(eye, aMat.y);
  gl_Position = uViewProj * vec4(sp, 1.0);
  gl_Position.z += uPush;
}`;

// Lighting shared by the primitives and the human: a warm key from the viewer's upper left
// (wrapped), a cool fill, sky/ground ambience, a blue rim from behind, a soft highlight, and the
// target areas glowing on the skin.
const LIGHT_GLSL = `
uniform float uPulse;
uniform vec3 uView;
uniform vec3 uKey;
uniform vec3 uFill;
uniform vec3 uRim;
uniform vec4 uGlowC[${MAX_GLOWS}];
uniform vec4 uGlowU[${MAX_GLOWS}];
uniform vec4 uGlowV[${MAX_GLOWS}];
uniform vec4 uGlowN[${MAX_GLOWS}];
uniform vec3 uGlowCol[${MAX_GLOWS}];
varying vec3 vNormal;
varying vec3 vWorld;
vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
vec3 toSRGB(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
// base: linear colour · spec: highlight strength · sss: warm light past the terminator (skin).
vec3 shade(vec3 base, vec3 n, float glowOn, float spec, float sss) {
  // Target areas: a soft ellipsoid round each centre on the skin (only this side of the limb).
  float gsum = 0.0;
  vec3 gcol = vec3(0.0);
  for (int i = 0; i < ${MAX_GLOWS}; i++) {
    vec4 c = uGlowC[i];
    if (c.w < 0.5) continue;
    vec3 d = vWorld - c.xyz;
    float a = dot(d, uGlowU[i].xyz) * uGlowU[i].w;
    float b = dot(d, uGlowV[i].xyz) * uGlowV[i].w;
    float e = dot(d, uGlowN[i].xyz) * uGlowN[i].w;
    float g = exp(-(a * a + b * b + e * e) * 1.25);
    gsum += g;
    gcol += toLinear(uGlowCol[i]) * g;
  }
  float glow = clamp(gsum, 0.0, 1.0) * glowOn;
  vec3 glowCol = gcol / max(gsum, 0.0001);
  base = mix(base, glowCol, 0.62 * glow);
  float ndk = dot(n, uKey);
  float key = max((ndk + 0.28) / 1.28, 0.0);
  vec3 ambient = mix(vec3(0.055, 0.06, 0.075), vec3(0.24, 0.27, 0.33), 0.5 + 0.5 * n.y);
  vec3 col = base * (ambient + vec3(1.0, 0.97, 0.92) * 0.88 * key + vec3(0.32, 0.42, 0.6) * 0.32 * max(dot(n, uFill), 0.0));
  col += base * vec3(1.0, 0.35, 0.22) * sss * 0.22 * (1.0 - abs(ndk)) * step(-0.6, ndk);
  // The rim is for the outline only: deep in a fold the skin faces away, and would light up.
  float toward = dot(n, uView);
  float facing = max(toward, 0.0);
  col += vec3(0.45, 0.66, 1.0) * 0.38 * pow(1.0 - facing, 2.6) * smoothstep(-0.4, 0.0, toward) * clamp(dot(n, uRim) + 0.55, 0.0, 1.0);
  vec3 h = normalize(uKey + uView);
  col += vec3(spec) * pow(max(dot(n, h), 0.0), 40.0) * step(0.0, ndk);
  col += glowCol * glow * (0.22 + 0.38 * uPulse);
  return col;
}`;

const SHADE_FS = `${PRECISION}
uniform vec3 uColor;
uniform float uAlpha;
uniform float uUnlit;
uniform float uGlowOn;
${LIGHT_GLSL}
void main() {
  if (uUnlit > 0.5) {
    gl_FragColor = vec4(uColor, uAlpha);
    return;
  }
  vec3 col = shade(toLinear(uColor), normalize(vNormal), uGlowOn, 0.2, 0.0);
  gl_FragColor = vec4(toSRGB(col), uAlpha);
}`;

/** The human's colours (sRGB). */
const HUMAN_COLORS = {
  skin: [0.8, 0.6, 0.49],
  shorts: [0.17, 0.21, 0.28],
  hair: [0.16, 0.13, 0.12],
  brows: [0.22, 0.17, 0.14],
  lips: [0.68, 0.42, 0.38],
  sclera: [0.86, 0.84, 0.8],
  iris: [0.28, 0.19, 0.13],
  pupil: [0.03, 0.03, 0.03],
} as const;
const glsl3 = (c: readonly number[]) => `vec3(${c.map((v) => v.toFixed(3)).join(', ')})`;

const HUMAN_FS = `${PRECISION}
uniform float uAlpha;
uniform float uGhost;
uniform vec3 uGhostColor;
varying vec4 vCloth;
varying vec2 vEye;
${LIGHT_GLSL}
void main() {
  vec3 n = normalize(vNormal);
  if (uGhost > 0.5) {
    gl_FragColor = vec4(toSRGB(shade(toLinear(uGhostColor), n, 0.0, 0.1, 0.0)), uAlpha);
    return;
  }
  vec3 base = ${glsl3(HUMAN_COLORS.skin)};
  float spec = 0.13;
  float sss = 1.0;
  float shorts = smoothstep(-0.2, 0.2, vCloth.x);
  base = mix(base, ${glsl3(HUMAN_COLORS.shorts)}, shorts);
  float hair = smoothstep(-0.45, 0.45, vCloth.y);
  base = mix(base, ${glsl3(HUMAN_COLORS.hair)}, hair);
  base = mix(base, ${glsl3(HUMAN_COLORS.brows)}, 0.6 * smoothstep(0.2, 0.6, vCloth.z));
  base = mix(base, ${glsl3(HUMAN_COLORS.lips)}, 0.5 * smoothstep(0.2, 0.6, -vCloth.z));
  spec = mix(spec, 0.05, max(shorts, hair));
  sss *= 1.0 - max(shorts, hair);
  float glowOn = 1.0 - 0.35 * shorts;
  if (vEye.x > 0.5) {
    float t = vEye.y;
    base = t > 0.965 ? ${glsl3(HUMAN_COLORS.pupil)} : t > 0.88 ? ${glsl3(HUMAN_COLORS.iris)} : ${glsl3(HUMAN_COLORS.sclera)};
    spec = 0.45;
    sss = 0.0;
    glowOn = 0.0;
  }
  gl_FragColor = vec4(toSRGB(shade(toLinear(base), n, glowOn, spec, sss)), uAlpha);
}`;

const FLOOR_VS = `
attribute vec2 aXZ;
uniform mat4 uViewProj;
uniform vec3 uCenter;
uniform float uExtent;
varying vec3 vWorld;
void main() {
  vec3 p = vec3(uCenter.x + aXZ.x * uExtent, -0.15, uCenter.z + aXZ.y * uExtent);
  vWorld = p;
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

const FLOOR_FS = `${PRECISION}
uniform vec3 uCenter;
uniform vec3 uBg;
uniform vec3 uFloor;
uniform vec3 uFloorMid;
uniform vec4 uShA[${MAX_SHADOWS}];
uniform vec4 uShR[${MAX_SHADOWS}];
varying vec3 vWorld;
float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  return length(p - (a + ab * t));
}
void main() {
  vec2 p = vWorld.xz;
  float dist = length(p - uCenter.xz);
  // A soft pool of light under the body (a grid would shimmer at these low camera angles).
  vec3 col = mix(uFloorMid, uFloor, smoothstep(20.0, 200.0, dist));
  // Soft contact shadows under whatever is near the floor.
  float occ = 0.0;
  for (int i = 0; i < ${MAX_SHADOWS}; i++) {
    vec4 r = uShR[i];
    if (r.z < 0.5) continue;
    float dd = segDist(p, uShA[i].xy, uShA[i].zw);
    float o = 1.0 - smoothstep(r.x * 0.45, r.x * 1.35 + r.y * 0.6 + 1.5, dd);
    occ += o * (1.0 - smoothstep(0.0, 30.0, r.y)) * 0.5;
  }
  col *= 1.0 - min(occ, 0.75);
  // Fades into the background: no hard horizon.
  col = mix(col, uBg, smoothstep(260.0, 640.0, dist));
  gl_FragColor = vec4(col, 1.0);
}`;

// ─── Meshes ─────────────────────────────────────────────────────────────────────────────
interface Mesh {
  buffer: WebGLBuffer;
  index: WebGLBuffer;
  count: number;
}

function sphereMesh(): { data: Float32Array; idx: Uint16Array } {
  const LAT = 22;
  const LON = 36;
  const data: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= LAT; i++) {
    const th = (i / LAT) * Math.PI;
    for (let j = 0; j <= LON; j++) {
      const ph = (j / LON) * Math.PI * 2;
      const x = Math.sin(th) * Math.cos(ph);
      const y = Math.cos(th);
      const z = Math.sin(th) * Math.sin(ph);
      data.push(x, y, z, x, y, z);
    }
  }
  for (let i = 0; i < LAT; i++)
    for (let j = 0; j < LON; j++) {
      const a = i * (LON + 1) + j;
      const b = a + LON + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  return { data: new Float32Array(data), idx: new Uint16Array(idx) };
}

function capsuleMesh(): { data: Float32Array; idx: Uint16Array } {
  const AZ = 28;
  const RINGS = 9; // per end
  const data: number[] = [];
  const idx: number[] = [];
  const rows: [number, number][] = [];
  for (let e = 0; e < 2; e++) for (let r = 0; r < RINGS; r++) rows.push([e, r / (RINGS - 1)]);
  for (const [e, t] of rows) for (let j = 0; j <= AZ; j++) data.push((j / AZ) * Math.PI * 2, t, e);
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j < AZ; j++) {
      const a = i * (AZ + 1) + j;
      const b = a + AZ + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  return { data: new Float32Array(data), idx: new Uint16Array(idx) };
}

function cubeMesh(): { data: Float32Array; idx: Uint16Array } {
  const data: number[] = [];
  const idx: number[] = [];
  const faces: [Vec3, Vec3, Vec3][] = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  ];
  faces.forEach(([n, u, v], f) => {
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const)
      data.push(n[0] + u[0] * su + v[0] * sv, n[1] + u[1] * su + v[1] * sv, n[2] + u[2] * su + v[2] * sv, n[0], n[1], n[2]);
    const o = f * 4;
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  return { data: new Float32Array(data), idx: new Uint16Array(idx) };
}

// ─── Small linear algebra on 3×3 (columns) ─────────────────────────────────────────────
function inverseTranspose(ax: readonly [Vec3, Vec3, Vec3], out: Float32Array): void {
  const [a, b, c] = ax;
  // Columns of M are a, b, c. (M⁻¹)ᵀ has columns (b×c, c×a, a×b) / det.
  const bc: Vec3 = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]];
  const ca: Vec3 = [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]];
  const ab: Vec3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const det = a[0] * bc[0] + a[1] * bc[1] + a[2] * bc[2];
  const k = Math.abs(det) < 1e-12 ? 0 : 1 / det;
  out.set([bc[0] * k, bc[1] * k, bc[2] * k, ca[0] * k, ca[1] * k, ca[2] * k, ab[0] * k, ab[1] * k, ab[2] * k]);
}

function basisAlong(a: Vec3, b: Vec3, out: Float32Array): void {
  let z: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(z[0], z[1], z[2]);
  z = L < 1e-6 ? [0, 1, 0] : [z[0] / L, z[1] / L, z[2] / L];
  const h: Vec3 = Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let x: Vec3 = [h[1] * z[2] - h[2] * z[1], h[2] * z[0] - h[0] * z[2], h[0] * z[1] - h[1] * z[0]];
  const xl = Math.hypot(x[0], x[1], x[2]);
  x = [x[0] / xl, x[1] / xl, x[2] / xl];
  const y: Vec3 = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  out.set([x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]]);
}

// ─── Programs ───────────────────────────────────────────────────────────────────────────
type Uniforms = Record<string, WebGLUniformLocation | null>;
interface Program {
  prog: WebGLProgram;
  u: Uniforms;
  attrs: Record<string, number>;
}

function compile(gl: GL, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error('createShader failed');
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) ?? '';
    gl.deleteShader(sh);
    throw new Error(`demo shader: ${log.slice(0, 300)}`);
  }
  return sh;
}

function program(gl: GL, vs: string, fs: string, uniforms: string[], attrs: string[]): Program {
  const p = gl.createProgram();
  if (!p) throw new Error('createProgram failed');
  const v = compile(gl, gl.VERTEX_SHADER, vs);
  const f = compile(gl, gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`demo program: ${(gl.getProgramInfoLog(p) ?? '').slice(0, 300)}`);
  const u: Uniforms = {};
  for (const n of uniforms) u[n] = gl.getUniformLocation(p, n);
  const a: Record<string, number> = {};
  for (const n of attrs) a[n] = gl.getAttribLocation(p, n);
  return { prog: p, u, attrs: a };
}

const LIGHT_UNIFORMS = ['uViewProj', 'uPulse', 'uView', 'uKey', 'uFill', 'uRim', 'uGlowC', 'uGlowU', 'uGlowV', 'uGlowN', 'uGlowCol'];
const SHADE_UNIFORMS = [...LIGHT_UNIFORMS, 'uColor', 'uAlpha', 'uUnlit', 'uGlowOn', 'uDepthBias'];
/** NDC depth per cm (the camera's depth range is ±900 cm). */
const DEPTH_PER_CM = 1 / 900;
/** Shoulder blades and the spine show through this much skin. */
const DECAL_DEPTH_CM = 2.5;
/** The ghost sits this far behind, so it shows beside the body and doesn't grey the parts that haven't moved. */
const GHOST_DEPTH_CM = 4;

export class DemoGLRenderer {
  private readonly mesh: Program;
  private readonly cap: Program;
  private readonly floor: Program;
  private human: { prog: Program; buffer: WebGLBuffer; index: WebGLBuffer; count: number } | null = null;
  private readonly sphere: Mesh;
  private readonly capsule: Mesh;
  private readonly cube: Mesh;
  private readonly quad: WebGLBuffer;
  private readonly dyn: WebGLBuffer;
  private readonly viewProj = new Float32Array(16);
  private readonly m3 = new Float32Array(9);
  private readonly n3 = new Float32Array(9);
  private readonly glowC = new Float32Array(MAX_GLOWS * 4);
  private readonly glowU = new Float32Array(MAX_GLOWS * 4);
  private readonly glowV = new Float32Array(MAX_GLOWS * 4);
  private readonly glowN = new Float32Array(MAX_GLOWS * 4);
  private readonly glowCol = new Float32Array(MAX_GLOWS * 3);
  private readonly shA = new Float32Array(MAX_SHADOWS * 4);
  private readonly shR = new Float32Array(MAX_SHADOWS * 4);
  private readonly v3a = new Float32Array(3);
  private disposed = false;

  /** Uniform vec3 from any triple (always handed to GL as a Float32Array). */
  private vec3(x: ArrayLike<number>): Float32Array {
    this.v3a[0] = x[0] ?? 0;
    this.v3a[1] = x[1] ?? 0;
    this.v3a[2] = x[2] ?? 0;
    return this.v3a;
  }

  constructor(private readonly gl: GL) {
    this.mesh = program(gl, MESH_VS, SHADE_FS, [...SHADE_UNIFORMS, 'uM', 'uN', 'uC'], ['aPos', 'aNrm']);
    this.cap = program(gl, CAPSULE_VS, SHADE_FS, [...SHADE_UNIFORMS, 'uA', 'uB', 'uRa', 'uRb', 'uBasis'], ['aCap']);
    this.floor = program(gl, FLOOR_VS, FLOOR_FS, ['uViewProj', 'uCenter', 'uExtent', 'uBg', 'uFloor', 'uFloorMid', 'uShA', 'uShR'], ['aXZ']);
    this.sphere = this.upload(sphereMesh());
    this.capsule = this.upload(capsuleMesh());
    this.cube = this.upload(cubeMesh());
    this.quad = this.buffer(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]));
    const dyn = gl.createBuffer();
    if (!dyn) throw new Error('createBuffer failed');
    this.dyn = dyn;
  }

  private buffer(data: Float32Array): WebGLBuffer {
    const gl = this.gl;
    const b = gl.createBuffer();
    if (!b) throw new Error('createBuffer failed');
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }

  private upload(m: { data: Float32Array; idx: Uint16Array }): Mesh {
    const gl = this.gl;
    const buffer = this.buffer(m.data);
    const index = gl.createBuffer();
    if (!index) throw new Error('createBuffer failed');
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    return { buffer, index, count: m.idx.length };
  }

  /** Orthographic projection on the SVG view box: x = r·p, y = u·p (screen up), depth along d. */
  private setCamera(scene: Scene3D, view: ViewBox, mirror: boolean): void {
    const { r, u, d } = scene.cam;
    const sx = (view.w / 2) * (mirror ? -1 : 1);
    const sy = view.h / 2;
    const x0 = view.x + view.w / 2;
    const y0 = -(view.y + view.h / 2);
    const zr = 900;
    const c = scene.floor?.center ?? [0, 100, 0];
    const zc = c[0] * d[0] + c[1] * d[1] + c[2] * d[2];
    const m = this.viewProj;
    m[0] = r[0] / sx;
    m[4] = r[1] / sx;
    m[8] = r[2] / sx;
    m[12] = -x0 / sx;
    m[1] = u[0] / sy;
    m[5] = u[1] / sy;
    m[9] = u[2] / sy;
    m[13] = -y0 / sy;
    m[2] = -d[0] / zr;
    m[6] = -d[1] / zr;
    m[10] = -d[2] / zr;
    m[14] = zc / zr;
    m[3] = 0;
    m[7] = 0;
    m[11] = 0;
    m[15] = 1;
  }

  private shared(p: Program, scene: Scene3D): void {
    const gl = this.gl;
    const { r, u, d } = scene.cam;
    const dir = (x: number, y: number, z: number): [number, number, number] => {
      const v: [number, number, number] = [r[0] * x + u[0] * y + d[0] * z, r[1] * x + u[1] * y + d[1] * z, r[2] * x + u[2] * y + d[2] * z];
      const l = Math.hypot(v[0], v[1], v[2]);
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    gl.uniformMatrix4fv(p.u.uViewProj ?? null, false, this.viewProj);
    gl.uniform3fv(p.u.uView ?? null, this.vec3(d));
    gl.uniform3fv(p.u.uKey ?? null, this.vec3(dir(-0.55, 0.78, 0.62)));
    gl.uniform3fv(p.u.uFill ?? null, this.vec3(dir(0.75, -0.05, 0.45)));
    gl.uniform3fv(p.u.uRim ?? null, this.vec3(dir(0.3, 0.5, -0.85)));
    gl.uniform1f(p.u.uPulse ?? null, scene.pulse);
    gl.uniform4fv(p.u.uGlowC ?? null, this.glowC);
    gl.uniform4fv(p.u.uGlowU ?? null, this.glowU);
    gl.uniform4fv(p.u.uGlowV ?? null, this.glowV);
    gl.uniform4fv(p.u.uGlowN ?? null, this.glowN);
    gl.uniform3fv(p.u.uGlowCol ?? null, this.glowCol);
  }

  private packGlows(scene: Scene3D): void {
    this.glowC.fill(0);
    scene.glows.slice(0, MAX_GLOWS).forEach((g, i) => {
      const thick = g.wid * 1.1 + 1.5;
      this.glowC.set([g.c[0], g.c[1], g.c[2], 1], i * 4);
      this.glowU.set([g.u[0], g.u[1], g.u[2], 1 / Math.max(0.5, g.len * 1.25)], i * 4);
      this.glowV.set([g.v[0], g.v[1], g.v[2], 1 / Math.max(0.5, g.wid * 1.25)], i * 4);
      this.glowN.set([g.n[0], g.n[1], g.n[2], 1 / thick], i * 4);
      this.glowCol.set(g.color, i * 3);
    });
  }

  private look(p: Program, s: Shape3D): void {
    const gl = this.gl;
    gl.uniform3fv(p.u.uColor ?? null, this.vec3(s.color));
    gl.uniform1f(p.u.uAlpha ?? null, s.alpha ?? 1);
    gl.uniform1f(p.u.uUnlit ?? null, s.unlit ? 1 : 0);
    gl.uniform1f(p.u.uGlowOn ?? null, s.glow ? 1 : 0);
    gl.uniform1f(p.u.uDepthBias ?? null, s.decal ? DECAL_DEPTH_CM * DEPTH_PER_CM : 0);
  }

  /** The human's program and mesh, built on first use. */
  private humanGL() {
    if (this.human) return this.human;
    const gl = this.gl;
    const prog = program(gl, HUMAN_VS, HUMAN_FS, [...LIGHT_UNIFORMS, 'uBone', 'uPush', 'uAlpha', 'uGhost', 'uGhostColor'], ['aPos', 'aNrm', 'aBone', 'aWt', 'aMat']);
    const m = humanMesh();
    const buffer = this.buffer(m.vertices);
    const index = gl.createBuffer();
    if (!index) throw new Error('createBuffer failed');
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW);
    this.human = { prog, buffer, index, count: m.indices.length };
    return this.human;
  }

  /** The skinned body (or its ghost: one flat colour, only its nearest surface, faint). */
  private drawHuman(scene: Scene3D, bones: Float32Array, ghost: boolean): void {
    const gl = this.gl;
    const h = this.humanGL();
    const p = h.prog;
    gl.useProgram(p.prog);
    this.shared(p, scene);
    gl.uniform4fv(p.u.uBone ?? null, bones);
    gl.uniform1f(p.u.uPush ?? null, ghost ? GHOST_DEPTH_CM * DEPTH_PER_CM : 0);
    gl.uniform1f(p.u.uAlpha ?? null, ghost ? 0.22 : 1);
    gl.uniform1f(p.u.uGhost ?? null, ghost ? 1 : 0);
    gl.uniform3fv(p.u.uGhostColor ?? null, this.vec3(COLORS3D.ghost));
    gl.bindBuffer(gl.ARRAY_BUFFER, h.buffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, h.index);
    const F = 4;
    const S = HUMAN_STRIDE * F;
    const attrs: [string, number, number][] = [['aPos', 3, 0], ['aNrm', 3, 3], ['aBone', 4, 6], ['aWt', 4, 10], ['aMat', 4, 14]];
    for (const [name, size, at] of attrs) {
      const loc = p.attrs[name] as number;
      if (loc < 0) continue;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, S, at * F);
    }
    if (ghost) {
      // Depth first, then colour where it's nearest: a faint figure without its inside showing.
      gl.colorMask(false, false, false, false);
      gl.depthMask(true);
      gl.drawElements(gl.TRIANGLES, h.count, gl.UNSIGNED_SHORT, 0);
      gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.EQUAL);
      gl.drawElements(gl.TRIANGLES, h.count, gl.UNSIGNED_SHORT, 0);
      gl.depthFunc(gl.LEQUAL);
    } else gl.drawElements(gl.TRIANGLES, h.count, gl.UNSIGNED_SHORT, 0);
    for (const [name] of attrs) {
      const loc = p.attrs[name] as number;
      if (loc >= 0) gl.disableVertexAttribArray(loc);
    }
  }


  private bindMesh(p: Program, m: Mesh): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.index);
    const pos = p.attrs.aPos as number;
    const nrm = p.attrs.aNrm as number;
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(nrm);
    gl.vertexAttribPointer(nrm, 3, gl.FLOAT, false, 24, 12);
  }

  private drawEllOrBox(p: Program, s: Extract<Shape3D, { k: 'ell' | 'box' }>): void {
    const gl = this.gl;
    const m = s.k === 'ell' ? this.sphere : this.cube;
    this.bindMesh(p, m);
    const [a, b, c] = s.ax;
    this.m3.set([a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]]);
    inverseTranspose(s.ax, this.n3);
    gl.uniformMatrix3fv(p.u.uM ?? null, false, this.m3);
    gl.uniformMatrix3fv(p.u.uN ?? null, false, this.n3);
    gl.uniform3fv(p.u.uC ?? null, this.vec3(s.c));
    this.look(p, s);
    gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
  }

  private drawTris(p: Program, s: Extract<Shape3D, { k: 'tri' }>): void {
    const gl = this.gl;
    const n = s.pts.length - (s.pts.length % 3);
    if (n < 3) return;
    const data = new Float32Array(n * 6);
    for (let i = 0; i < n; i += 3) {
      const p0 = s.pts[i] as Vec3;
      const p1 = s.pts[i + 1] as Vec3;
      const p2 = s.pts[i + 2] as Vec3;
      // Face normal for shapes without their own normals.
      const e1: Vec3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
      const e2: Vec3 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
      const fn: Vec3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      for (let k = 0; k < 3; k++) {
        const q = s.pts[i + k] as Vec3;
        const nn = s.n?.[i + k] ?? fn;
        data.set([q[0], q[1], q[2], nn[0], nn[1], nn[2]], (i + k) * 6);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dyn);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const pos = p.attrs.aPos as number;
    const nrm = p.attrs.aNrm as number;
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(nrm);
    gl.vertexAttribPointer(nrm, 3, gl.FLOAT, false, 24, 12);
    this.m3.set([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    gl.uniformMatrix3fv(p.u.uM ?? null, false, this.m3);
    gl.uniformMatrix3fv(p.u.uN ?? null, false, this.m3);
    gl.uniform3fv(p.u.uC ?? null, this.vec3([0, 0, 0]));
    this.look(p, s);
    gl.drawArrays(gl.TRIANGLES, 0, n);
  }

  private drawCapsule(p: Program, s: Extract<Shape3D, { k: 'cap' }>): void {
    const gl = this.gl;
    basisAlong(s.a, s.b, this.m3);
    gl.uniformMatrix3fv(p.u.uBasis ?? null, false, this.m3);
    gl.uniform3fv(p.u.uA ?? null, this.vec3(s.a));
    gl.uniform3fv(p.u.uB ?? null, this.vec3(s.b));
    gl.uniform1f(p.u.uRa ?? null, s.ra);
    gl.uniform1f(p.u.uRb ?? null, s.rb);
    this.look(p, s);
    gl.drawElements(gl.TRIANGLES, this.capsule.count, gl.UNSIGNED_SHORT, 0);
  }

  private pass(scene: Scene3D, shapes: Shape3D[]): void {
    const gl = this.gl;
    // Ellipsoids, boxes and triangle shapes.
    const meshShapes = shapes.filter((s) => s.k !== 'cap');
    if (meshShapes.length) {
      gl.useProgram(this.mesh.prog);
      this.shared(this.mesh, scene);
      for (const s of meshShapes) {
        if (s.k === 'tri') this.drawTris(this.mesh, s);
        else if (s.k === 'ell' || s.k === 'box') this.drawEllOrBox(this.mesh, s);
      }
      gl.disableVertexAttribArray(this.mesh.attrs.aNrm as number);
      gl.disableVertexAttribArray(this.mesh.attrs.aPos as number);
    }
    const caps = shapes.filter((s): s is Extract<Shape3D, { k: 'cap' }> => s.k === 'cap');
    if (caps.length) {
      gl.useProgram(this.cap.prog);
      this.shared(this.cap, scene);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.capsule.buffer);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.capsule.index);
      const at = this.cap.attrs.aCap as number;
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 12, 0);
      for (const s of caps) this.drawCapsule(this.cap, s);
      gl.disableVertexAttribArray(at);
    }
  }

  private drawFloor(scene: Scene3D, bg: RGB): void {
    const gl = this.gl;
    const f = this.floor;
    const floor = scene.floor;
    if (!floor) return;
    gl.useProgram(f.prog);
    gl.uniformMatrix4fv(f.u.uViewProj ?? null, false, this.viewProj);
    gl.uniform3fv(f.u.uCenter ?? null, this.vec3(floor.center));
    gl.uniform1f(f.u.uExtent ?? null, 900);
    gl.uniform3fv(f.u.uBg ?? null, this.vec3(bg));
    gl.uniform3fv(f.u.uFloor ?? null, this.vec3([0.055, 0.072, 0.098]));
    gl.uniform3fv(f.u.uFloorMid ?? null, this.vec3([0.1, 0.125, 0.165]));
    this.shA.fill(0);
    this.shR.fill(0);
    scene.shadows.slice(0, MAX_SHADOWS).forEach((s, i) => {
      this.shA.set([s.a[0], s.a[2], s.b[0], s.b[2]], i * 4);
      this.shR.set([s.r, s.h, 1, 0], i * 4);
    });
    gl.uniform4fv(f.u.uShA ?? null, this.shA);
    gl.uniform4fv(f.u.uShR ?? null, this.shR);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    const at = f.attrs.aXZ as number;
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 8, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disableVertexAttribArray(at);
  }

  /** Draws one frame into the current framebuffer (the caller presents it). */
  render(scene: Scene3D, view: ViewBox, opts: RenderOptions): void {
    if (this.disposed) return;
    const gl = this.gl;
    const bg = opts.background;
    gl.viewport(0, 0, opts.width, opts.height);
    gl.clearColor(bg[0], bg[1], bg[2], 1);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    this.setCamera(scene, view, !!opts.mirror);
    this.packGlows(scene);
    this.drawFloor(scene, bg);
    if (scene.human) this.drawHuman(scene, scene.human.bones, false);

    const opaque: Shape3D[] = [];
    const clear: Shape3D[] = [];
    const over: Shape3D[] = [];
    for (const s of scene.shapes) ((s as { over?: boolean }).over ? over : (s.alpha ?? 1) < 1 ? clear : opaque).push(s);
    this.pass(scene, opaque);
    if (clear.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      this.pass(scene, clear);
    }
    if (scene.human?.ghost) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.drawHuman(scene, scene.human.ghost, true);
      gl.depthMask(false);
    }
    if (over.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST);
      this.pass(scene, over);
      gl.enable(gl.DEPTH_TEST);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    try {
      for (const m of [this.sphere, this.capsule, this.cube]) {
        gl.deleteBuffer(m.buffer);
        gl.deleteBuffer(m.index);
      }
      gl.deleteBuffer(this.quad);
      gl.deleteBuffer(this.dyn);
      gl.deleteProgram(this.mesh.prog);
      gl.deleteProgram(this.cap.prog);
      gl.deleteProgram(this.floor.prog);
      if (this.human) {
        gl.deleteBuffer(this.human.buffer);
        gl.deleteBuffer(this.human.index);
        gl.deleteProgram(this.human.prog.prog);
      }
    } catch {
      // The context is already gone; its resources went with it.
    }
  }
}
