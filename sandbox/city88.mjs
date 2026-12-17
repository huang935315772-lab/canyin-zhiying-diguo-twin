import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 90)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForTimeout(5000);
const districts = ['天河区', '越秀区', '海珠区', '荔湾区', '白云区', '黄埔区', '番禺区', '花都区', '南沙区'];
for (const d of districts) {
  await p.evaluate((name) => { const btn = [...document.querySelectorAll('#crDistSw button')].find(x => x.textContent === name); if (btn) btn.click(); }, d);
  let n = 0;
  for (let i = 0; i < 9; i++) { await p.waitForTimeout(7000); n = await p.evaluate(() => document.querySelectorAll('.cr-poi').length); if (n > 25) break; }
  const vis = await p.evaluate(() => window.CITYREAL._map().getLayoutProperty('labels-pois', 'visibility') || 'visible');
  console.log(d + ': badges=' + n + ' textLayer=' + vis);
}
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
