// Copies the web build (../web) into assets/web so Metro can bundle it as assets.
// .js files get the .webjs extension so Metro treats them as plain files, not code.
const fs = require('fs');
const path = require('path');

const src = path.resolve(__dirname, '..', '..', 'web');
const out = path.resolve(__dirname, '..', 'assets', 'web');
const files = [
  ['index.html', 'index.html'],
  ['app.js', 'app.webjs'],
  ['atlas.js', 'atlas.webjs'],
];

fs.mkdirSync(out, { recursive: true });
for (const [from, to] of files) {
  const a = path.join(src, from);
  if (!fs.existsSync(a)) {
    console.error(`sync-web: missing ${a}`);
    process.exit(1);
  }
  fs.copyFileSync(a, path.join(out, to));
}
console.log(`sync-web: copied ${files.length} files from web/ to assets/web/`);
