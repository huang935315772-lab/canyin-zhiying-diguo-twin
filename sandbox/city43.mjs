import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof maplibregl === 'object', null, { timeout: 60000 });
const res = await p.evaluate(async () => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:560px;z-index:9999;background:#fff';
  document.body.appendChild(d);
  const src = { type: 'vector', tiles: ['http://127.0.0.1:8897/guangzhou/{z}/{x}/{y}.mvt'], maxzoom: 15 };
  const m = new maplibregl.Map({ container: d, center: [113.33, 23.133], zoom: 13.6, style: { version: 8, sources: { basemap: src }, layers: [
    { id: 'earth', type: 'fill', source: 'basemap', 'source-layer': 'earth', paint: { 'fill-color': '#EDE9DC' } },
    { id: 'roads-casing', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['in', ['get', 'kind'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#C9C2AE', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 2.5, 15, 7] } },
    { id: 'roads-major', type: 'line', source: 'basemap', 'source-layer': 'roads', filter: ['in', ['get', 'kind'], ['literal', ['primary', 'secondary', 'tertiary']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.8, 15, 5] } }
  ] } });
  const o = { errs: [] };
  m.on('error', e => o.errs.push(String(e.error && e.error.message || e).slice(0, 150)));
  await new Promise(r => setTimeout(r, 14000));
  try { o.roadFeats = m.queryRenderedFeatures({ layers: ['roads-major'] }).length; } catch (e) { o.qErr = String(e).slice(0, 120); }
  try { o.srcFeats = m.querySourceFeatures('basemap', { sourceLayer: 'roads' }).length; } catch (e) { o.qErr2 = String(e).slice(0, 120); }
  return o;
});
console.log('roads probe:', JSON.stringify(res));
await p.screenshot({ path: '../ui-framework/fw26-probe6.png', timeout: 30000 });
await b.close();
