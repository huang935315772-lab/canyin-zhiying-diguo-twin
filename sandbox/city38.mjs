import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const logs = [];
p.on('console', m => logs.push(m.type() + ': ' + m.text().slice(0, 200)));
p.on('requestfailed', r => logs.push('reqfail: ' + r.url().slice(0, 110) + ' ' + (r.failure() || {}).errorText));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof pmtiles === 'object', null, { timeout: 60000 });
const probe = await p.evaluate(async () => {
  const out = {};
  try {
    const pt = new pmtiles.PMTiles('assets/maps/guangzhou.pmtiles');
    const h = await pt.getHeader();
    out.header = { minZoom: h.minZoom, maxZoom: h.maxZoom, tileType: h.tileType };
    const t = await pt.getZxy(13, 6662, 3565);
    out.tile = t ? t.data.byteLength : null;
  } catch (e) { out.pmErr = String(e).slice(0, 200); }
  return out;
});
console.log('pmtiles probe:', JSON.stringify(probe));
const mapProbe = await p.evaluate(async () => {
  const out = { errs: [] };
  const protocol = new pmtiles.Protocol();
  maplibregl.addProtocol('pmtiles', protocol.tile);
  const div = document.createElement('div');
  div.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:500px;z-index:9999';
  document.body.appendChild(div);
  const m = new maplibregl.Map({ container: div, center: [113.33, 23.133], zoom: 13.6, style: { version: 8, sources: { b: { type: 'vector', url: 'pmtiles://assets/maps/guangzhou.pmtiles' } }, layers: [{ id: 'earth', type: 'fill', source: 'b', 'source-layer': 'earth', paint: { 'fill-color': '#EDE9DC' } }, { id: 'water', type: 'fill', source: 'b', 'source-layer': 'water', paint: { 'fill-color': '#A9CCE8' } }] } });
  m.on('error', e => out.errs.push(String(e.error && e.error.message || e).slice(0, 180)));
  await new Promise(r => { m.on('load', r); setTimeout(r, 9000); });
  out.loaded = m.loaded();
  out.styleLoaded = m.isStyleLoaded();
  out.tilesLoaded = m.areTilesLoaded();
  window.__probeMap = m;
  return out;
});
console.log('map probe:', JSON.stringify(mapProbe));
await p.screenshot({ path: '../ui-framework/fw26-probe.png', timeout: 30000 });
console.log('logs:', JSON.stringify(logs.slice(0, 8), null, 1));
await b.close();
