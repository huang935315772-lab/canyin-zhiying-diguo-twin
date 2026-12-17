import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForTimeout(5000);
const ds = [['天河区', 'tianhe'], ['越秀区', 'yuexiu'], ['海珠区', 'haizhu'], ['荔湾区', 'liwan'], ['白云区', 'baiyun'], ['黄埔区', 'huangpu'], ['番禺区', 'panyu'], ['花都区', 'huadu'], ['南沙区', 'nansha']];
for (const [name, slug] of ds) {
  await p.evaluate((n) => { const btn = [...document.querySelectorAll('#crDistSw button')].find(x => x.textContent === n); if (btn) btn.click(); }, name);
  let cnt = 0;
  for (let i = 0; i < 9; i++) { await p.waitForTimeout(7000); cnt = await p.evaluate(() => document.querySelectorAll('.cr-poi').length); if (cnt > 25) break; }
  await p.waitForTimeout(2500);
  await p.screenshot({ path: '../ui-framework/fw46-' + slug + '.png', timeout: 90000 });
  console.log(name, 'badges:', cnt, 'shot ok');
}
await b.close();
