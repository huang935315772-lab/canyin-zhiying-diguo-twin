import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
function tileXY(lng, lat, z) { const n = 2 ** z, x = Math.floor((lng + 180) / 360 * n), y = Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * n); return [x, y]; }
function toLngLat(geom, x, y, z) { const n = 2 ** z, ext = 4096; return geom.map(ring => ring.map(pt => [(x + pt.x / ext) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + pt.y / ext) / n))) * 180 / Math.PI])); }
const dist = (a, b) => Math.hypot((a[0] - b[0]) * 89000, (a[1] - b[1]) * 111000);
const spots = [['广州塔', 113.3240, 23.1089], ['西塔IFC', 113.3256, 23.1189], ['东塔CTF', 113.3307, 23.1185], ['中信广场', 113.3252, 23.1419]];
for (const [nm, lng, lat] of spots) {
  const [x, y] = tileXY(lng, lat, 15);
  const buf = await (await fetch(`http://127.0.0.1:8897/guangzhou/15/${x}/${y}.mvt`)).arrayBuffer();
  const vt = new VectorTile(new PbfReader(new Uint8Array(buf)));
  const layer = vt.layers.buildings; const out = [];
  if (layer) for (let i = 0; i < layer.length; i++) {
    const f = layer.feature(i); const rings = toLngLat(f.loadGeometry(), x, y, 15);
    const c = rings[0][0];
    const d = dist(c, [lng, lat]);
    if (d < 130) out.push(`id=${f.id} h=${f.properties.height || 0} kind=${f.properties.kind_detail || f.properties.kind} d=${Math.round(d)}m`);
  }
  console.log(nm, '->', out.sort().join(' | ') || 'none');
}
