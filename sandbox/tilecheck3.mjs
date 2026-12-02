import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
const rad = Math.PI / 180;
function tileXY(lng, lat, z) { const n = 2 ** z; return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(lat * rad) + 1 / Math.cos(lat * rad)) / Math.PI) / 2 * n)]; }
const [x, y] = tileXY(113.3237, 23.1355, 14);
const res = await fetch(`http://127.0.0.1:8897/guangzhou/14/${x}/${y}.mvt`);
const vt = new VectorTile(new PbfReader(Buffer.from(await res.arrayBuffer())));
const roads = vt.layers['roads'];
for (let i = 0; i < roads.length; i++) { const f = roads.feature(i); if (f.properties.kind === 'rail') console.log('RAIL:', JSON.stringify(f.properties).slice(0, 220)); }
const pois = vt.layers['pois'];
const bk = {};
for (let i = 0; i < pois.length; i++) { const f = pois.feature(i); const k = f.properties.kind; if (/bus|subway|station|transit/.test(k)) bk[k] = (bk[k] || 0) + 1; }
console.log('transit pois kinds:', JSON.stringify(bk));
for (let i = 0; i < pois.length; i++) { const f = pois.feature(i); if (/bus/.test(f.properties.kind)) console.log('BUS POI:', JSON.stringify(f.properties).slice(0, 180)); }
