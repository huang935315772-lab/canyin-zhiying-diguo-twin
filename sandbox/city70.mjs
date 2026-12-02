import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
for (let i = 0; i < 10; i++) {
  await p.waitForTimeout(10000);
  const n = await p.evaluate(() => document.querySelectorAll('.cr-poi').length);
  console.log('t+' + (i + 1) * 10 + 's badges:', n);
  if (n >= 30) break;
}
console.log(JSON.stringify(await p.evaluate(() => {
  const by = {};
  document.querySelectorAll('.cr-poi').forEach(e => { const c = e.className.replace('cr-poi ', ''); (by[c] = by[c] || []).push(e.textContent); });
  return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length + ': ' + v.slice(0, 4).join(' | ')]));
}), null, 1));
await p.screenshot({ path: '../ui-framework/fw34-badges2.png', timeout: 90000 });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
