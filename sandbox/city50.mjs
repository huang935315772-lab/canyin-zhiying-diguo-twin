import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
for (let i = 0; i < 5; i++) {
  await p.waitForTimeout(5000);
  console.log('t+' + (i + 1) * 5 + 's:', JSON.stringify(await p.evaluate(() => {
    const m = window.CITYREAL._map();
    if (!m) return { map: false };
    let roads = -1, err = '';
    try { roads = m.querySourceFeatures('basemap', { sourceLayer: 'roads' }).length; } catch (e) { err = e.message; }
    return { loaded: m.loaded(), tiles: m.areTilesLoaded(), styleLoaded: m.isStyleLoaded(), carsSrc: !!m.getSource('cars'), roads, err, segs: window.CITYREAL.state().segs };
  })));
}
await b.close();
