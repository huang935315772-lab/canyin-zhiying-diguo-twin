import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
const rad = Math.PI / 180;
function tileXY(lng, lat, z) { const n = 2 ** z; return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(lat * rad) + 1 / Math.cos(lat * rad)) / Math.PI) / 2 * n)]; }
for (const [name, lng, lat] of [['越秀·公园前', 113.2655, 23.1285], ['天河·体育西', 113.3237, 23.1355]]) {
  const [x, y] = tileXY(lng, lat, 14);
  const res = await fetch(`http://127.0.0.1:8897/guangzhou/14/${x}/${y}.mvt`);
  const vt = new VectorTile(new PbfReader(Buffer.from(await res.arrayBuffer())));
  const roads = vt.layers['roads'];
  const kinds = {};
  for (let i = 0; i < roads.length; i++) { const f = roads.feature(i); const k = f.properties.kind + '/' + (f.properties.kind_detail || ''); kinds[k] = (kinds[k] || 0) + 1; }
  console.log(name, JSON.stringify(Object.fromEntries(Object.entries(kinds).filter(([k]) => k.startsWith('rail') || k.startsWith('path')))));
}
