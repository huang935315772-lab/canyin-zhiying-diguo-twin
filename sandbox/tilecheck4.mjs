import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
function tileXY(lng, lat, z) { const n = 2 ** z, x = Math.floor((lng + 180) / 360 * n), y = Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * n); return [x, y]; }
const spots = [['广州塔', 113.3240, 23.1089], ['西塔IFC', 113.3256, 23.1189], ['东塔CTF', 113.3307, 23.1185], ['中信广场', 113.3252, 23.1419]];
for (const [nm, lng, lat] of spots) {
  const [x, y] = tileXY(lng, lat, 15);
  const buf = await (await fetch(`http://127.0.0.1:8897/guangzhou/15/${x}/${y}.mvt`)).arrayBuffer();
  const vt = new VectorTile(new PbfReader(new Uint8Array(buf)));
  const layer = vt.layers.buildings; let found = [];
  if (layer) for (let i = 0; i < layer.length; i++) { const f = layer.feature(i); if (f.properties.height && f.properties.height >= 100) found.push(`${f.properties.name || '(无名)'} h=${f.properties.height} kind=${f.properties.kind_detail || f.properties.kind}`); }
  console.log(nm, '->', found.slice(0, 6).join(' | ') || 'no tall bldg in tile');
}
