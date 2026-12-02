import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 110)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
const buy = async (idx) => { await p.evaluate(i => { document.querySelectorAll('#ashop .buybtn')[i].click(); }, idx); await p.waitForTimeout(450); };
await buy(1); // ws_pro
await buy(1); // ws_pro again
await buy(0); // ws_basic
await buy(2); // printer
await buy(4); // sofa
await buy(6); // coffee
await buy(7); // server
await buy(5); // plant
const stats = await p.evaluate(() => ({
  score: document.getElementById('ascore').textContent,
  assets: document.getElementById('aassets').textContent,
  cash: document.getElementById('acash').textContent,
  grade: document.getElementById('agrade').textContent
}));
console.log('stats:', JSON.stringify(stats));
await p.evaluate(() => document.getElementById('ashop').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(500);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw13-shop.png' });
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView({ block: 'center' }));
for (let i = 0; i < 6; i++) { await p.waitForTimeout(700); await p.evaluate(() => window.scrollBy(0, 1)); }
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw13-office.png' });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
