import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForFunction(() => window.CITYREAL.state().segs > 0, null, { timeout: 120000 });
console.log('tianhe badges:', await p.evaluate(() => document.querySelectorAll('.cr-poi').length));
await p.evaluate(() => { [...document.querySelectorAll('#crDistSw button')].find(x => x.textContent === '番禺区').click(); });
await p.waitForTimeout(10000);
console.log('after fly:', JSON.stringify(await p.evaluate(() => {
  const m = window.CITYREAL._map();
  const pois = m.querySourceFeatures('basemap', { sourceLayer: 'pois' });
  const kinds = {};
  let named = 0;
  for (const f of pois) { kinds[f.properties.kind] = (kinds[f.properties.kind] || 0) + 1; if (f.properties.name) named++; }
  return { center: m.getCenter().toArray().map(v => v.toFixed(3)).join(','), total: pois.length, named, kinds: Object.entries(kinds).slice(0, 12), badges: document.querySelectorAll('.cr-poi').length };
})));
await b.close();
