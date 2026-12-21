import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';

// The web build: index.html loads app.js, and app.js loads atlas.js from the same folder.
// Metro gives bundled assets hashed names, so they are copied into one folder under their
// real names before the WebView opens index.html from there.
const WEB_FILES: [name: string, module: number][] = [
  ['index.html', require('../assets/web/index.html')],
  ['app.js', require('../assets/web/app.webjs')],
  ['atlas.js', require('../assets/web/atlas.webjs')],
];

const DONE_MARKER = '.complete';

async function copyAsset(asset: Asset, dest: File) {
  await asset.downloadAsync();
  const from = asset.localUri ?? asset.uri;
  if (from.startsWith('file://')) {
    await new File(from).copy(dest);
    return;
  }
  // Fallback for a URI the file system can't copy directly.
  const res = await fetch(from);
  if (!res.ok) throw new Error(`Could not read ${dest.name} (${res.status})`);
  dest.create();
  await dest.write(await res.text());
}

/** Returns the file:// URI of index.html and the folder it may read. */
export async function prepareWeb(): Promise<{ indexUri: string; dirUri: string }> {
  const assets = WEB_FILES.map(([name, mod]) => [name, Asset.fromModule(mod)] as const);
  const version = assets.map(([, a]) => (a.hash ?? a.name).slice(0, 8)).join('');

  const root = new Directory(Paths.document, 'web');
  root.create({ intermediates: true, idempotent: true });
  const dir = new Directory(root, version);

  if (!new File(dir, DONE_MARKER).exists) {
    if (dir.exists) dir.delete();
    dir.create();
    for (const [name, asset] of assets) {
      await copyAsset(asset, new File(dir, name));
    }
    new File(dir, DONE_MARKER).create();
  }

  // Remove copies left by older versions of the web build.
  for (const entry of root.list()) {
    if (entry instanceof Directory && entry.name !== version) {
      try {
        entry.delete();
      } catch {
        // Not important; try again next launch.
      }
    }
  }

  return { indexUri: new File(dir, 'index.html').uri, dirUri: dir.uri };
}
