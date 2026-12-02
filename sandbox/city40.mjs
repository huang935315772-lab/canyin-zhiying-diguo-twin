import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('console', m => { if (m.type() === 'error') console.log('console-error:', m.text().slice(0, 180)); });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof maplibregl === 'object', null, { timeout: 60000 });
const res = await p.evaluate(async () => {
  const out = {};
  // test 1: background-only style
  const div = document.createElement('div');
  div.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:400px;z-index:9999';
  document.body.appendChild(div);
  const m1 = new maplibregl.Map({ container: div, center: [113.33, 23.133], zoom: 13, style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#F00' } }] } });
  out.m1 = await new Promise(r => { const o = { load: false }; m1.on('load', () => { o.load = true; r(o); }); setTimeout(() => r(o), 6000); });
  // test 2: geojson source
  const m2 = new maplibregl.Map({ container: div, center: [113.33, 23.133], zoom: 13, style: { version: 8, sources: { g: { type: 'geojson', data: { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [113.33, 23.133] }, properties: {} }] } } }, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#0F0' } }, { id: 'pt', type: 'circle', source: 'g', paint: { 'circle-radius': 20, 'circle-color': '#00F' } }] } });
  out.m2 = await new Promise(r => { const o = { load: false }; m2.on('load', () => { o.load = true; o.tiles = m2.areTilesLoaded(); r(o); }); setTimeout(() => r(o), 6000); });
  return out;
});
console.log('core probe:', JSON.stringify(res));
await p.screenshot({ path: '../ui-framework/fw26-probe3.png', timeout: 30000 });
await b.close();
