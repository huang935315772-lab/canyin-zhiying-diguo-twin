import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
// worst-case pattern: no rAF pumping, plain sleeps
for (let i = 0; i < 8; i++) {
  await p.waitForTimeout(10000);
  const s = await p.evaluate(() => ({ segs: window.CITYREAL.state().segs, badges: document.querySelectorAll('.cr-poi').length }));
  console.log('t+' + (i + 1) * 10 + 's', JSON.stringify(s));
  if (s.segs > 0 && s.badges > 0) break;
}
for (const d of ['番禺区', '南沙区']) {
  await p.evaluate((dd) => { [...document.querySelectorAll('#crDistSw button')].find(x => x.textContent === dd).click(); }, d);
  await p.waitForTimeout(20000);
  console.log(d, 'segs:', await p.evaluate(() => window.CITYREAL.state().segs), 'badges:', await p.evaluate(() => [...document.querySelectorAll('.cr-poi')].map(e => e.textContent).slice(0, 5).join(' | ') || 'NONE'));
}
await p.screenshot({ path: '../ui-framework/fw33-nansha.png', timeout: 90000 });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
