import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof maplibregl === 'object', null, { timeout: 60000 });
const res = await p.evaluate(async () => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:500px;z-index:9999;background:#fff';
  document.body.appendChild(d);
  const m = new maplibregl.Map({ container: d, center: [113.33, 23.133], zoom: 13.6, style: { version: 8, sources: { b: { type: 'vector', tiles: ['http://127.0.0.1:8897/guangzhou/{z}/{x}/{y}.mvt'], maxzoom: 15 } }, layers: [
    { id: 'earth', type: 'fill', source: 'b', 'source-layer': 'earth', paint: { 'fill-color': '#EDE9DC' } },
    { id: 'water', type: 'fill', source: 'b', 'source-layer': 'water', paint: { 'fill-color': '#A9CCE8' } },
    { id: 'roads', type: 'line', source: 'b', 'source-layer': 'roads', paint: { 'line-color': '#FFFFFF', 'line-width': 2.5 } },
    { id: 'bld', type: 'fill', source: 'b', 'source-layer': 'buildings', minzoom: 14, paint: { 'fill-color': '#DCD5C3' } }
  ] } });
  const o = { load: false };
  m.on('error', e => (o.errs = o.errs || []).push(String(e.error && e.error.message || e).slice(0, 120)));
  await new Promise(r => { m.on('load', () => { o.load = true; r(); }); setTimeout(r, 12000); });
  o.tiles = m.areTilesLoaded();
  return o;
});
console.log('serve-tiles probe:', JSON.stringify(res));
await p.screenshot({ path: '../ui-framework/fw26-probe5.png', timeout: 30000 });
await b.close();
