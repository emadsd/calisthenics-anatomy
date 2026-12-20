/**
 * Runtime entry point. Ships the pre-generated scene (scripts/build-anatomy-scene.ts) and unpacks
 * it in ~100 ms; if the content changed since generation (hash mismatch) it rebuilds from the
 * dataset instead — correct, but a few seconds on device, so `npm run build:scene` before release.
 * An imported anatomical atlas (assets/anatomy/atlas.bin, see generated/atlas.ts) replaces the
 * parametric body when present — loadAnatomyAsync().
 */
import type { Dataset } from '../domain/schema';
import { readAtlasBytes } from './atlas/asset';
import { decodeAtlas } from './atlas/format';
import { atlasSourceHash } from './atlas/importer';
import { buildAnatomy, type AnatomyBundle } from './bundle';
import { ATLAS } from './generated/atlas';
import { PACKED_SCENE } from './generated/scene';
import { sceneSourceHash, unpackScene } from './pack';

let cached: { ds: Dataset; bundle: AnatomyBundle; fromPack: boolean } | null = null;

export function loadAnatomy(ds: Dataset): AnatomyBundle {
  if (cached?.ds === ds) return cached.bundle;
  const hash = sceneSourceHash(ds);
  const fresh = PACKED_SCENE !== null && PACKED_SCENE.sourceHash === hash;
  if (!fresh && typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn('[anatomy3d] Generated scene is stale — building at runtime. Run `npm run build:scene`.');
  }
  // The stale-scene rebuild skips the occlusion bake: it would take many seconds in Hermes.
  const bundle = fresh && PACKED_SCENE ? unpackScene(PACKED_SCENE) : buildAnatomy(ds, { occlusion: false });
  cached = { ds, bundle, fromPack: fresh };
  return bundle;
}

/** For diagnostics/tests. */
export const isUsingPackedScene = (): boolean => cached?.fromPack ?? false;

let atlasLoad: Promise<AnatomyBundle> | null = null;

/** Credit line for the imported atlas (CC BY-SA requires it on screen), or null. */
export const atlasCredit = (): string | null => ATLAS?.credit ?? null;

/**
 * The bundle every 3D view draws: the imported anatomical atlas when one was imported
 * (`npm run import:atlas`), else the built-in parametric body. Loads once; falls back to the built-in
 * body if the atlas file can't be read.
 */
export function loadAnatomyAsync(ds: Dataset): Promise<AnatomyBundle> {
  const atlas = ATLAS;
  if (!atlas) return Promise.resolve(loadAnatomy(ds));
  atlasLoad ??= readAtlasBytes(atlas)
    .then((bytes) => {
      const bundle = decodeAtlas(bytes);
      if (bundle.sourceHash !== atlasSourceHash(ds) && typeof __DEV__ !== 'undefined' && __DEV__) {
        console.warn('[anatomy3d] The imported atlas was built for older content — run `npm run import:atlas` again.');
      }
      return bundle as AnatomyBundle;
    })
    .catch((error: unknown) => {
      console.warn('[anatomy3d] Could not load the imported atlas; using the built-in body.', error);
      return loadAnatomy(ds);
    });
  return atlasLoad;
}
