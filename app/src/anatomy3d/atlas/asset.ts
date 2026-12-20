/**
 * Reads the imported atlas file (assets/anatomy/atlas.bin, bundled by Metro as an asset) on device.
 * The web preview build swaps this module for a fetch-based one (verify/web/atlas-asset-web.ts).
 */
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

export interface AtlasAsset {
  /** `require('…/atlas.bin')` — a Metro asset module id. */
  module: number;
  /** atlasSourceHash() of the content it was imported for. */
  sourceHash: string;
  bytes: number;
  triangles: number;
  credit: string;
}

export async function readAtlasBytes(atlas: AtlasAsset): Promise<Uint8Array> {
  const asset = Asset.fromModule(atlas.module);
  await asset.downloadAsync();
  return new File(asset.localUri ?? asset.uri).bytes();
}
