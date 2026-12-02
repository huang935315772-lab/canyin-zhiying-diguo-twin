import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(4200);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw3-scene.png' });
// force night phase
await p.evaluate(() => { phaseIdx = 3; applyPhase(); });
await p.waitForTimeout(1200);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw3-night.png' });
console.log('errors:', JSON.stringify(errs));
await b.close();
