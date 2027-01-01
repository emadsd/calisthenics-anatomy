/**
 * GLSL ES 1.00 shaders shared by the device (three.js RawShaderMaterial) and the CI preview (raw
 * WebGL). WebGL2 contexts accept GLSL 1.00, so one source serves both.
 *
 * Attributes: position, normal, uv (x = across-fibre cm; y = baked tendon + occlusion, see
 * shading.ts), heat (x = essential referral, y = spillover referral, both 0…1). Every geometry must
 * carry all four.
 */

export const VERTEX_SHADER = /* glsl */ `
precision highp float;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat3 normalMatrix;
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;
attribute vec2 heat;
varying vec3 vNormal;
varying vec3 vViewPos;
varying vec3 vWorld;
varying float vAcross;
varying float vTendon;
varying float vAO;
varying vec2 vHeat;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewPos = mv.xyz;
  vNormal = normalize(normalMatrix * normal);
  vWorld = position;
  vAcross = uv.x;
  // uv.y packs two baked bytes (shading.ts): tendon · 256 + ambient occlusion. Decoded per vertex,
  // then interpolated as two separate values.
  float bits = floor(uv.y * 65535.0 + 0.5);
  vTendon = floor(bits / 256.0) / 255.0;
  vAO = mod(bits, 256.0) / 255.0;
  vHeat = heat;
  gl_Position = projectionMatrix * mv;
}
`;

export const FRAGMENT_SHADER = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uBase;
uniform vec3 uRim;
uniform vec3 uTendon;
uniform vec3 uFocus;
uniform vec3 uHeat;
uniform float uFocusAmt;
uniform float uDim;
uniform float uGhost;
uniform float uOpacity;
uniform float uFibers;
uniform float uFiberScale;
uniform float uWrap;
uniform float uSpec;
uniform float uTime;
varying vec3 vNormal;
varying vec3 vViewPos;
varying vec3 vWorld;
varying float vAcross;
varying float vTendon;
varying float vAO;
varying vec2 vHeat;

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(-vViewPos);
  if (dot(n, v) < 0.0) n = -n;
  vec3 key = normalize(vec3(0.35, 0.55, 0.75));
  vec3 fill = normalize(vec3(-0.7, 0.1, 0.35));
  vec3 back = normalize(vec3(0.0, 0.35, -1.0));
  float ndv = max(dot(n, v), 0.0);
  float fres = pow(1.0 - ndv, 2.0);
  float hemi = 0.5 + 0.5 * n.y;

  // Tendons and aponeuroses: silvery white, smoother and glossier than the belly.
  float tendon = clamp(vTendon * uFibers, 0.0, 1.0);
  float ao = mix(0.3, 1.0, vAO);

  // Fibre bundles: two frequencies across the fibres, fading where the surface turns away and on tendon.
  float s1 = sin(vAcross * 8.5);
  float s2 = sin(vAcross * 23.0 + 1.7 * sin(vAcross * 3.1));
  float stripe = 0.5 + 0.34 * s1 + 0.16 * s2;
  float fibAmt = uFibers * uFiberScale * (1.0 - fres) * (1.0 - 0.8 * tendon);
  vec3 albedo = mix(uBase, uTendon, tendon) * mix(1.0, 0.8 + 0.3 * stripe, fibAmt);

  // Soft "wrapped" diffuse reads as flesh rather than plastic; occlusion darkens the crevices.
  float dKey = max((dot(n, key) + uWrap) / (1.0 + uWrap), 0.0);
  float dFill = max((dot(n, fill) + uWrap) / (1.0 + uWrap), 0.0);
  vec3 col = albedo * ((0.2 + 0.22 * hemi) * ao + (0.78 * dKey + 0.2 * dFill) * (0.45 + 0.55 * ao));
  // Warm light scattered through the tissue at the terminator.
  col += uBase * uWrap * 0.22 * pow(1.0 - abs(dot(n, key)), 3.0) * ao;
  // Wet sheen: tighter and brighter on tendon.
  vec3 h = normalize(key + v);
  float gloss = mix(28.0, 64.0, tendon);
  col += vec3(1.0, 0.97, 0.94) * (uSpec + 0.25 * tendon) * pow(max(dot(n, h), 0.0), gloss) * (0.4 + 0.6 * ao);
  // Rim + back light separate the forms from the dark background.
  col += uRim * (fres * 0.38 + 0.12 * max(dot(n, back), 0.0)) * ao;

  // While something is selected, everything else steps back (darker, less saturated).
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, vec3(lum) * vec3(0.86, 0.9, 1.0), 0.55 * uDim) * (1.0 - 0.42 * uDim);

  // Selection keeps its natural colour, a little brighter, with an indigo rim glow.
  col = mix(col, col * 1.18, uFocusAmt * 0.7) + uFocus * (0.03 + fres * 0.75) * uFocusAmt;

  // Referred pain glows on top of the anatomy (emissive, pulsing), so it never reads as muscle colour:
  // essential = solid glow, spillover = glowing stipple (Travell & Simons convention).
  float pulse = 0.72 + 0.28 * sin(uTime * 2.6);
  vec3 cell = fract(vWorld * 0.85) - 0.5;
  float dots = 1.0 - smoothstep(0.2, 0.27, length(cell));
  float heat = clamp(max(vHeat.x * pulse, vHeat.y * dots * 0.95), 0.0, 1.0);
  vec3 glow = uHeat * (1.05 + 0.75 * fres) + vec3(1.0, 0.82, 0.86) * 0.28 * vHeat.x * pulse;
  col = mix(col, col * 0.3, heat * 0.65) + glow * heat * 0.95;

  float alpha = uOpacity;
  if (uGhost > 0.5) {
    // X-ray: rim-lit glass that stays out of the way of the layers underneath.
    col = mix(uRim * 0.9, col, 0.35 + 0.65 * max(heat, uFocusAmt));
    alpha = uOpacity * (0.04 + 0.5 * fres) * (1.0 - 0.45 * uDim) + heat * 0.55 + uFocusAmt * 0.35;
  }
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

/** Striations fade out when zoomed out (they alias into moiré at full-body distance). */
export const fiberScaleFor = (cameraDistance: number): number => Math.min(1, Math.max(0.15, 1.5 - cameraDistance / 200));

export interface Look {
  base: readonly [number, number, number];
  rim: readonly [number, number, number];
  /** Colour where the surface is tendon / aponeurosis (only on fibred looks). */
  tendon: readonly [number, number, number];
  fibers: number;
  /** Wrapped diffuse (0 = hard plastic … 0.6 = soft tissue). */
  wrap: number;
  /** Specular sheen strength. */
  spec: number;
}

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/**
 * Material looks — realistic: red-brown fibred muscle with white tendon ends, ivory bone, pale
 * fascia where no muscle covers the body. Referred pain is an emissive glow on top (see FRAGMENT_SHADER).
 */
export const LOOKS = {
  skin: { base: hex('#9A7E74'), rim: hex('#D9B8AC'), tendon: hex('#9A7E74'), fibers: 0, wrap: 0.35, spec: 0.08 },
  muscle: { base: hex('#A9433A'), rim: hex('#F2A99B'), tendon: hex('#E8E1D6'), fibers: 1, wrap: 0.5, spec: 0.3 },
  muscleDeep: { base: hex('#97392F'), rim: hex('#E89A8C'), tendon: hex('#DED6CA'), fibers: 1, wrap: 0.5, spec: 0.28 },
  joint: { base: hex('#E4DCCB'), rim: hex('#FFF8EA'), tendon: hex('#E4DCCB'), fibers: 0, wrap: 0.2, spec: 0.3 },
  bone: { base: hex('#D8CCB2'), rim: hex('#F6EEDF'), tendon: hex('#D8CCB2'), fibers: 0, wrap: 0.15, spec: 0.18 },
  // Not its colour in the body (white, like tendon): blue, as in teaching atlases, so the two can be told apart.
  ligament: { base: hex('#6DB7E8'), rim: hex('#D6EEFF'), tendon: hex('#6DB7E8'), fibers: 0, wrap: 0.3, spec: 0.25 },
  marker: { base: hex('#FF4D6A'), rim: hex('#FFC2CC'), tendon: hex('#FF4D6A'), fibers: 0, wrap: 0, spec: 0.3 },
  markerSelected: { base: hex('#FFE4E9'), rim: hex('#FF3B5C'), tendon: hex('#FFE4E9'), fibers: 0, wrap: 0, spec: 0.3 },
} satisfies Record<string, Look>;

export const ACCENTS = {
  focus: hex('#A5B4FC'),
  heat: hex('#FF3B5C'),
  stab: hex('#22D3EE'),
  mob: hex('#34E0A1'),
  marker: hex('#FF6B81'),
  background: hex('#05070B'),
} as const;
