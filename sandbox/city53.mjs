import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForFunction(() => window.CITYREAL.state().segs > 0, null, { timeout: 120000 });
await p.waitForTimeout(5000);
const layers = await p.evaluate(() => window.CITYREAL._map().getStyle().layers.map(l => l.id));
console.log('layers:', layers.join(','));
for (const id of ['heat', 'congestion', 'buildings3d', 'labels-pois', 'labels-roads', 'labels-places', 'labels-water', 'trade', 'peds', 'cars']) {
  await p.evaluate((lid) => { const m = window.CITYREAL._map(); if (m.getLayer(lid)) m.setLayoutProperty(lid, 'visibility', 'none'); }, id);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: '../ui-framework/dbg-' + id + '.png', timeout: 60000 });
  await p.evaluate((lid) => { const m = window.CITYREAL._map(); if (m.getLayer(lid)) m.setLayoutProperty(lid, 'visibility', 'visible'); }, id);
}
await b.close();
