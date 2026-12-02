import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
async function run(name, mutate) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
  await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
  await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
  if (mutate) {
    await p.waitForFunction(() => !!window.CITYREAL._map(), null, { timeout: 20000 });
    await p.evaluate(mutate);
  }
  await p.waitForTimeout(45000);
  await p.screenshot({ path: '../ui-framework/dbg2-' + name + '.png', timeout: 90000 });
  console.log('shot', name);
  await p.close();
}
await run('flat', () => { document.querySelector('[data-l="d3"]').click(); });
await run('nolabels', () => { const m = window.CITYREAL._map(); for (const id of ['labels-pois', 'labels-roads', 'labels-places', 'labels-water']) if (m.getLayer(id)) m.removeLayer(id); });
await b.close();
