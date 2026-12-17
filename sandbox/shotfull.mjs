import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 110)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2200);
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(600);
// enter fullscreen via the button
await p.tap('#hqEnter');
await p.waitForTimeout(1500);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw12-full1.png' });
// drag to orbit (mouse drag works via pointer events)
await p.mouse.move(195, 420);
await p.mouse.down();
await p.mouse.move(110, 380, { steps: 12 });
await p.mouse.up();
await p.waitForTimeout(900);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw12-full2.png' });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
