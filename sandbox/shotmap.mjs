import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2500);
await p.evaluate(() => { document.querySelector('[data-v="stores"]').click(); });
await p.waitForTimeout(800);
await p.evaluate(() => { [...document.querySelectorAll('.seg button')].find(x => x.dataset.seg === 'map').click(); });
await p.waitForTimeout(1200);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw-map2.png' });
// click a candidate plot
await p.evaluate(() => { document.querySelector('[data-plot="A"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); });
await p.waitForTimeout(500);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw-map3.png' });
console.log('errors:', JSON.stringify(errs));
await b.close();
