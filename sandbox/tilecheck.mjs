import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
const R = 6378137, rad = Math.PI / 180;
function tileXY(lng, lat, z) { const n = 2 ** z; const x = Math.floor((lng + 180) / 360 * n); const y = Math.floor((1 - Math.log(Math.tan(lat * rad) + 1 / Math.cos(lat * rad)) / Math.PI) / 2 * n); return [x, y]; }
const [x, y] = tileXY(113.2655, 23.1285, 14);
const res = await fetch(`http://127.0.0.1:8897/guangzhou/14/${x}/${y}.mvt`);
const buf = Buffer.from(await res.arrayBuffer());
const vt = new VectorTile(new PbfReader(buf));
console.log('layers:', Object.keys(vt.layers).join(', '));
const tr = vt.layers['transit'];
if (tr) {
  const kinds = {};
  for (let i = 0; i < tr.length; i++) { const f = tr.feature(i); kinds[f.properties.kind + '/' + (f.properties.kind_detail || '')] = (kinds[f.properties.kind + '/' + (f.properties.kind_detail || '')] || 0) + 1; }
  console.log('transit kinds:', JSON.stringify(kinds));
  for (let i = 0; i < Math.min(tr.length, 6); i++) { const f = tr.feature(i); console.log(' sample:', JSON.stringify(f.properties).slice(0, 160)); }
} else console.log('NO transit layer');
