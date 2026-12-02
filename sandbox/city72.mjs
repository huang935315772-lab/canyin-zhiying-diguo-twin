import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
for (let i = 0; i < 10; i++) { await p.waitForTimeout(8000); if (await p.evaluate(() => document.querySelectorAll('.cr-poi').length) >= 40) break; }
console.log('天河区 badges:', await p.evaluate(() => document.querySelectorAll('.cr-poi').length));
for (const d of ['越秀区', '海珠区', '荔湾区', '白云区', '黄埔区', '番禺区', '花都区', '南沙区']) {
  await p.evaluate((dd) => { [...document.querySelectorAll('#crDistSw button')].find(x => x.textContent === dd).click(); }, d);
  await p.waitForTimeout(22000);
  const r = await p.evaluate(() => {
    const els = [...document.querySelectorAll('.cr-poi')];
    const classes = new Set(els.map(e => e.className.split(' ')[1]));
    return { n: els.length, cls: classes.size, sample: els.slice(0, 4).map(e => e.textContent).join(' | ') };
  });
  console.log(d, JSON.stringify(r));
  if (d === '花都区') await p.screenshot({ path: '../ui-framework/fw36-huadu.png', timeout: 90000 });
  if (d === '越秀区') await p.screenshot({ path: '../ui-framework/fw36-yuexiu.png', timeout: 90000 });
}
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
