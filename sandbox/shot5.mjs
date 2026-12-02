import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 90)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2400);
for (const v of ['finance', 'hr', 'supply', 'capital', 'founder']) {
  await p.evaluate(vv => { document.querySelector(`[data-v="${vv}"]`).click(); }, v);
  await p.waitForTimeout(1300);
  await p.screenshot({ path: `/home/hatch/workspace/game-dev/ui-framework/fw7-${v}.png` });
}
console.log('errors:', JSON.stringify(errs));
await b.close();
