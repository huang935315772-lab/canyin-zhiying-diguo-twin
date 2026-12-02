import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForFunction(() => window.CITYREAL._map() && window.CITYREAL._map().areTilesLoaded(), null, { timeout: 180000 });
await p.waitForTimeout(5000);
console.log(JSON.stringify(await p.evaluate(() => {
  const m = window.CITYREAL._map();
  const all = m.querySourceFeatures('basemap', { sourceLayer: 'roads' });
  const kd = {};
  let stationFeats = [];
  for (const f of all) { const k = f.properties.kind + '/' + f.properties.kind_detail; kd[k] = (kd[k] || 0) + 1; if (f.properties.kind_detail === 'station') stationFeats.push({ name: f.properties.name, geom: f.geometry.type }); }
  let filtered = -1;
  try { filtered = m.querySourceFeatures('basemap', { sourceLayer: 'roads', filter: ['==', ['get', 'kind_detail'], 'station'] }).length; } catch (e) { filtered = 'ERR ' + e.message; }
  return { railKinds: Object.fromEntries(Object.entries(kd).filter(([k]) => k.startsWith('rail'))), stationFeats: stationFeats.slice(0, 6), filtered };
}), null, 1));
await b.close();
