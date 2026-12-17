import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const logs = [];
p.on('console', m => { if (m.type() === 'error') logs.push(m.text().slice(0, 200)); });
p.on('pageerror', e => logs.push('pageerror: ' + e.message.slice(0, 200)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForTimeout(30000);
console.log(JSON.stringify(await p.evaluate(() => {
  const m = window.CITYREAL._map();
  if (!m) return { nomap: true };
  let layer = 'unknown', styleLoaded = false;
  try { styleLoaded = m.isStyleLoaded(); } catch (e) {}
  try { layer = m.getLayer('routes-edge') ? 'exists' : 'missing'; } catch (e) { layer = 'throw:' + e.message.slice(0, 60); }
  return { styleLoaded, layer, tiles: m.areTilesLoaded(), layers: m.getStyle() ? m.getStyle().layers.length : -1 };
}), null, 1));
console.log('logs:', JSON.stringify(logs.slice(0, 5), null, 1));
await p.screenshot({ path: '../ui-framework/fw38-routes.png', timeout: 90000 });
await b.close();
