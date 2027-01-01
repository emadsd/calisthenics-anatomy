/**
 * Imperative three.js layer: one Mesh + RawShaderMaterial per scene part, driven by DrawState.
 * Kept deliberately thin — all selection / heat / picking logic lives in src/anatomy3d (pure TS),
 * shared with the CI preview renderer.
 */
import '@/lib/polyfills'; // before three: Hermes lacks FinalizationRegistry / WeakRef
import * as THREE from 'three';
import type { AnatomyBundle } from '@/anatomy3d/bundle';
import type { CameraPose } from '@/anatomy3d/camera';
import type { DrawState, LookKey, PartState } from '@/anatomy3d/drawState';
import type { MeshData } from '@/anatomy3d/mesh';
import { MUSCLE_THROUGH, THROUGH } from '@/anatomy3d/markerMesh';
import { ACCENTS, FRAGMENT_SHADER, fiberScaleFor, LOOKS, VERTEX_SHADER } from '@/anatomy3d/shaders';

/** The subset of the expo-gl context this layer needs (keeps the class testable/typed). */
export interface GLContextLike {
  drawingBufferWidth: number;
  drawingBufferHeight: number;
}

interface Entry {
  mesh: THREE.Mesh;
  material: THREE.RawShaderMaterial;
  heat: THREE.BufferAttribute;
  hasHeat: boolean;
}

// Shader uniforms are uploaded untouched, so these stay raw (they are the same values the shaders
// were tuned with). The clear colour is different: three converts it from its linear working space
// to the sRGB output, so it is declared as sRGB to come out as the exact page background.
const color = (rgb: readonly [number, number, number]) => new THREE.Color(rgb[0], rgb[1], rgb[2]);
const srgbColor = (rgb: readonly [number, number, number]) =>
  new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace);

function geometryOf(data: MeshData): { geometry: THREE.BufferGeometry; heat: THREE.BufferAttribute } {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
  const heat = new THREE.BufferAttribute(new Float32Array((data.positions.length / 3) * 2), 2);
  heat.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('heat', heat);
  geometry.setIndex(new THREE.BufferAttribute(data.indices, 1));
  geometry.computeBoundingSphere();
  return { geometry, heat };
}

export class AnatomyThreeScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 1, 1000);
  private readonly entries = new Map<string, Entry>();
  private readonly markers = new THREE.Group();
  /** What is looked at, once more and faintly, over whatever covers it (shares the geometry). */
  private readonly silhouettes = new THREE.Group();
  private readonly shared = {
    uFocus: { value: color(ACCENTS.focus) },
    uHeat: { value: color(ACCENTS.heat) },
    uTime: { value: 0 },
    uFiberScale: { value: 1 },
  };
  private size = { w: 0, h: 0 };

  constructor(
    private readonly gl: GLContextLike,
    bundle: AnatomyBundle,
  ) {
    // three.js wants a canvas; expo-gl gives a bare context. A stub canvas is the standard bridge.
    const canvas = {
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      style: {},
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      clientWidth: gl.drawingBufferWidth,
      clientHeight: gl.drawingBufferHeight,
      getContext: () => gl,
    };
    this.renderer = new THREE.WebGLRenderer({
      canvas: canvas as unknown as HTMLCanvasElement,
      context: gl as unknown as WebGL2RenderingContext,
      antialias: false,
      alpha: false,
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setClearColor(srgbColor(ACCENTS.background), 1);
    for (const s of bundle.scene.skin) this.add(s.key, s.mesh);
    for (const p of bundle.scene.parts) this.add(p.key, p.mesh);
    this.scene.add(this.silhouettes);
    this.scene.add(this.markers);
  }

  private material(look: LookKey): THREE.RawShaderMaterial {
    const l = LOOKS[look];
    return new THREE.RawShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uBase: { value: color(l.base) },
        uRim: { value: color(l.rim) },
        uTendon: { value: color(l.tendon) },
        uFibers: { value: l.fibers },
        uWrap: { value: l.wrap },
        uSpec: { value: l.spec },
        uFocusAmt: { value: 0 },
        uDim: { value: 0 },
        uGhost: { value: 0 },
        uOpacity: { value: 1 },
        uFocus: this.shared.uFocus,
        uHeat: this.shared.uHeat,
        uTime: this.shared.uTime,
        uFiberScale: this.shared.uFiberScale,
      },
      side: THREE.FrontSide,
    });
  }

  private add(key: string, data: MeshData): void {
    const { geometry, heat } = geometryOf(data);
    const material = this.material('muscle');
    const mesh = new THREE.Mesh(geometry, material);
    this.scene.add(mesh);
    this.entries.set(key, { mesh, material, heat, hasHeat: false });
  }

  private style(material: THREE.RawShaderMaterial, look: LookKey, state: Pick<PartState, 'ghost' | 'focus' | 'opacity' | 'dim'>) {
    const l = LOOKS[look];
    const u = material.uniforms as Record<string, { value: unknown }>;
    (u.uBase?.value as THREE.Color).setRGB(l.base[0], l.base[1], l.base[2]);
    (u.uRim?.value as THREE.Color).setRGB(l.rim[0], l.rim[1], l.rim[2]);
    (u.uTendon?.value as THREE.Color).setRGB(l.tendon[0], l.tendon[1], l.tendon[2]);
    if (u.uFibers) u.uFibers.value = l.fibers;
    if (u.uWrap) u.uWrap.value = l.wrap;
    if (u.uSpec) u.uSpec.value = l.spec;
    if (u.uFocusAmt) u.uFocusAmt.value = state.focus;
    if (u.uDim) u.uDim.value = state.dim;
    if (u.uGhost) u.uGhost.value = state.ghost ? 1 : 0;
    if (u.uOpacity) u.uOpacity.value = state.opacity;
    material.transparent = state.ghost || state.opacity < 1;
    material.depthWrite = !material.transparent;
  }

  apply(draw: DrawState): void {
    for (const child of [...this.silhouettes.children]) {
      ((child as THREE.Mesh).material as THREE.Material).dispose();
      this.silhouettes.remove(child);
    }
    for (const [key, entry] of this.entries) {
      const state = draw.parts.get(key);
      if (!state) continue;
      this.style(entry.material, state.look, state);
      entry.mesh.visible = !state.hidden;
      if (state.through) {
        const faint = this.material(state.look);
        this.style(faint, state.look, { ...state, ghost: false, opacity: MUSCLE_THROUGH });
        faint.depthTest = false;
        const mesh = new THREE.Mesh(entry.mesh.geometry, faint);
        mesh.renderOrder = 3;
        this.silhouettes.add(mesh);
      }
      entry.mesh.renderOrder = state.ghost ? 2 : 0;
      if (state.heat) {
        (entry.heat.array as Float32Array).set(state.heat);
        entry.heat.needsUpdate = true;
        entry.hasHeat = true;
      } else if (entry.hasHeat) {
        (entry.heat.array as Float32Array).fill(0);
        entry.heat.needsUpdate = true;
        entry.hasHeat = false;
      }
    }
    for (const child of [...this.markers.children]) {
      const m = child as THREE.Mesh;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      this.markers.remove(m);
    }
    for (const marker of draw.markers) {
      const { geometry } = geometryOf(marker.mesh);
      const material = this.material(marker.state === 'selected' ? 'markerSelected' : 'marker');
      this.style(material, marker.state === 'selected' ? 'markerSelected' : 'marker', {
        ghost: false,
        focus: 0,
        dim: 0,
        opacity: marker.state === 'dimmed' ? 0.4 : 1,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = 5;
      this.markers.add(mesh);
      // And faintly through whatever covers it, so that it is never lost under a neighbour or on the far side.
      const through = this.material('marker');
      this.style(through, 'marker', { ghost: false, focus: 0, dim: 0, opacity: marker.state === 'dimmed' ? 0.15 : THROUGH });
      through.depthTest = false;
      const faint = new THREE.Mesh(geometryOf(marker.mesh).geometry, through);
      faint.renderOrder = 4;
      this.markers.add(faint);
    }
  }

  render(pose: CameraPose, timeSec: number): void {
    const w = this.gl.drawingBufferWidth;
    const h = this.gl.drawingBufferHeight;
    if (w !== this.size.w || h !== this.size.h) {
      this.size = { w, h };
      this.renderer.setSize(w, h, false);
    }
    const cam = this.camera;
    cam.fov = pose.fovDeg;
    cam.aspect = w / Math.max(1, h);
    cam.near = pose.near;
    cam.far = pose.far;
    cam.position.set(pose.eye[0], pose.eye[1], pose.eye[2]);
    cam.up.set(pose.up[0], pose.up[1], pose.up[2]);
    cam.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    cam.updateProjectionMatrix();
    this.shared.uTime.value = timeSec;
    this.shared.uFiberScale.value = fiberScaleFor(
      Math.hypot(pose.eye[0] - pose.target[0], pose.eye[1] - pose.target[1], pose.eye[2] - pose.target[2]),
    );
    this.renderer.render(this.scene, cam);
  }

  dispose(): void {
    for (const { mesh, material } of this.entries.values()) {
      mesh.geometry.dispose();
      material.dispose();
    }
    this.entries.clear();
    for (const child of [...this.silhouettes.children, ...this.markers.children]) {
      const m = child as THREE.Mesh;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.renderer.dispose();
  }
}
