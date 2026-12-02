import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('/tmp/persist-profile', { viewport: { width: 390, height: 844 }, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = ctx.pages()[0] || await ctx.newPage();
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2800);
await p.evaluate(() => document.querySelector('.astats').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(600);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw13-shop.png' });
// fullscreen look at the projector in the meeting room: enter + orbit toward back wall
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView({ block: 'center' }));
await p.click('#hqEnter');
await p.waitForTimeout(1200);
await p.mouse.move(195, 430); await p.mouse.down(); await p.mouse.move(120, 470, { steps: 10 }); await p.mouse.up();
await p.waitForTimeout(900);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw13-full.png' });
await ctx.close();
console.log('done');
