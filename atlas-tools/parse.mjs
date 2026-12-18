import fs from 'fs';
const s=fs.readFileSync('/home/user/work/out/app.js','utf8');
function grab(start,endMarker){const i=s.indexOf(start);if(i<0)throw new Error('missing '+start);let d=0,j=s.indexOf('{',i);for(let k=j;k<s.length;k++){if(s[k]==='{')d++;else if(s[k]==='}'){d--;if(d===0)return s.slice(i,k+1)}}}
const src=['var uC=[65,84,76,49],gC=e=>e+3&-4;',grab('function dC('),grab('function hC('),grab('function tv('),grab('function tt('),grab('function or(')].join('\n');
const f=new Function(src+'\nreturn tv;');const tv=f();
const buf=fs.readFileSync('/home/user/work/out/atlas.bin');
const r=tv(new Uint8Array(buf.buffer,buf.byteOffset,buf.byteLength));
const sc=r.scene;
console.log('skin',sc.skin.length,'parts',sc.parts.length,'structures',sc.byStructure.size,'bounds',JSON.stringify(sc.bounds));
console.log('markers',Object.keys(r.markers).length,'zones',Object.keys(r.zones).length,'credit',r.credit,'hash',r.sourceHash);
let bad=0;for(const p of [...sc.skin,...sc.parts]){const m=p.mesh,n=m.positions.length/3;for(const i of m.indices)if(i>=n){bad++;break}
 for(let i=0;i<m.normals.length;i+=3){const l=Math.hypot(m.normals[i],m.normals[i+1],m.normals[i+2]);if(!(l>0.9&&l<1.1)){bad++;break}}
 if(!m.positions.every(Number.isFinite))bad++}
console.log('meshes with problems',bad);
const need=JSON.parse(fs.readFileSync('/home/user/work/data/ni.json','utf8'));
const missS=need.parts.map(p=>p.structureId).filter(x=>!sc.byStructure.has(x));
const missM=Object.keys(need.markers).filter(x=>!r.markers[x]);const missZ=Object.keys(need.zones).filter(x=>!r.zones[x]);
console.log('missing structures',missS,'markers',missM,'zones',missZ);
for(const [k,v] of sc.byStructure){if(!v.find(p=>p.side!=='left'))console.log('no right/mid for',k)}
const sides={};for(const p of sc.parts){sides[p.side]=(sides[p.side]||0)+1}console.log('part sides',sides);
const looks={};for(const p of sc.skin){looks[p.look+'/'+(p.layer||'-')]=(looks[p.look+'/'+(p.layer||'-')]||0)+1}console.log('decor looks',looks);
