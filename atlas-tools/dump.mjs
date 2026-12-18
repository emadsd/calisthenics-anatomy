import fs from 'fs';
import * as THREE from 'three';
globalThis.self = globalThis;
THREE.PropertyBinding.sanitizeNodeName = n => n;
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const [src, out] = process.argv.slice(2);
const buf = fs.readFileSync(src);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const loader = new FBXLoader();
// avoid texture loading
loader.setResourcePath('/nonexistent/');
let root;
try { root = loader.parse(ab, ''); } catch (e) { console.error('parse error', e); process.exit(1); }
root.updateMatrixWorld(true);
const names = [], parents = [], vcounts = [], tcounts = [];
const P = [], I = [];
let vbase = 0;
root.traverse(o => {
  if (!o.isMesh) return;
  const g = o.geometry.clone();
  g.applyMatrix4(o.matrixWorld);
  const pos = g.getAttribute('position');
  let idx = g.index ? Array.from(g.index.array) : [...Array(pos.count).keys()];
  if (o.matrixWorld.determinant() < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i+1]; idx[i+1] = idx[i+2]; idx[i+2] = t; }
  names.push(o.name); parents.push(o.parent ? o.parent.name : '');
  vcounts.push(pos.count); tcounts.push(idx.length / 3);
  for (let i = 0; i < pos.count; i++) P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
  for (const k of idx) I.push(k);
});
fs.writeFileSync(out + '.pos.f32', Buffer.from(new Float32Array(P).buffer));
fs.writeFileSync(out + '.idx.u32', Buffer.from(new Uint32Array(I).buffer));
fs.writeFileSync(out + '.json', JSON.stringify({ names, parents, vcounts, tcounts }));
console.log(names.length, P.length / 3, I.length / 3);
