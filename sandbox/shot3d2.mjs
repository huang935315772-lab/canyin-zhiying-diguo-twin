import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(1800);
await p.evaluate(() => { document.querySelector('[data-v="stores"]').click(); });
await p.waitForTimeout(400);
await p.evaluate(() => { [...document.querySelectorAll('.seg button')].find(x => x.dataset.seg === 'live').click(); });
// keep the compositor busy so rAF advances the sim
for (let i = 0; i < 30; i++) { await p.waitForTimeout(900); await p.evaluate(() => window.scrollBy(0, 1)); }
const probe = await p.evaluate(() => window.__probe());
console.log('probe:', JSON.stringify(probe));
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw10-busy.png' });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
