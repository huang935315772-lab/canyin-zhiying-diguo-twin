import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const logs = [];
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text().slice(0, 160)); });
p.on('pageerror', e => logs.push('pageerror: ' + e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
for (let i = 0; i < 6; i++) {
  await p.waitForTimeout(10000);
  const s = await p.evaluate(() => {
    const m = window.CITYREAL._map();
    if (!m) return { nomap: true };
    let roads = -1, pois = -1, err = '';
    try { roads = m.querySourceFeatures('basemap', { sourceLayer: 'roads' }).length; } catch (e) { err = e.message; }
    try { pois = m.querySourceFeatures('basemap', { sourceLayer: 'pois' }).length; } catch (e) {}
    return { tiles: m.areTilesLoaded(), roads, pois, segs: window.CITYREAL.state().segs, err };
  });
  console.log('t+' + (i + 1) * 10 + 's', JSON.stringify(s));
  if (s.segs > 0) break;
}
console.log('logs:', JSON.stringify(logs.slice(0, 6), null, 1));
await p.screenshot({ path: '../ui-framework/fw33-debug.png', timeout: 90000 });
await b.close();
