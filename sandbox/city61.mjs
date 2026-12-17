import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店', '深圳海岸城店'], rev: 61.7, score: 88 }));
await p.waitForFunction(() => window.CITYREAL.state().segs > 0, null, { timeout: 120000 });
console.log('dist row:', await p.evaluate(() => document.getElementById('crDistSw').innerText.replace(/\n/g, '|')));
for (const [dist, name] of [['番禺区', 'panyu'], ['南沙区', 'nansha'], ['越秀区', 'yuexiu']]) {
  await p.evaluate((d) => { [...document.querySelectorAll('#crDistSw button')].find(x => x.textContent === d).click(); }, dist);
  await p.waitForTimeout(12000);
  console.log(dist, 'segs:', await p.evaluate(() => window.CITYREAL.state().segs), 'badges:', await p.evaluate(() => document.querySelectorAll('.cr-poi').length));
  await p.screenshot({ path: '../ui-framework/fw33-' + name + '.png', timeout: 90000 });
}
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
