import fs from 'fs';
const gj = JSON.parse(fs.readFileSync('/tmp/china.json', 'utf-8'));
const W = 400, H = 340;
const lonMin = 71, lonMax = 137, latMin = 17, latMax = 55;
const kx = 0.86; // longitude compression for latitude distortion
function px(lon, lat) {
  const x = ((lon - lonMin) / (lonMax - lonMin)) * W;
  const y = H - ((lat - latMin) / (latMax - latMin)) * H;
  return [x, y];
}
function ringPath(ring) {
  let d = '', last = null;
  for (const [lon, lat] of ring) {
    let [x, y] = px(lon, lat);
    x = 200 + (x - 200) * kx;
    if (last && Math.hypot(x - last[0], y - last[1]) < 0.9) continue;
    d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    last = [x, y];
  }
  return d + 'Z';
}
const out = [];
for (const f of gj.features) {
  const g = f.geometry; if (!g) continue;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  let d = '';
  for (const poly of polys) for (const ring of poly) d += ringPath(ring);
  const c = f.properties.centroid || f.properties.center || [105, 35];
  let [cx, cy] = px(c[0], c[1]); cx = 200 + (cx - 200) * kx;
  out.push({ name: f.properties.name, d, cx: Math.round(cx), cy: Math.round(cy) });
}
fs.writeFileSync('/home/hatch/workspace/game-dev/ui-framework/prototype/china.js',
  'window.CHINA = ' + JSON.stringify(out) + ';\n');
const size = fs.statSync('/home/hatch/workspace/game-dev/ui-framework/prototype/china.js').size;
console.log('provinces:', out.length, 'china.js size:', (size / 1024).toFixed(0) + 'KB');
