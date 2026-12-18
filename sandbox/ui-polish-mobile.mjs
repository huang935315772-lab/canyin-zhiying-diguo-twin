import { chromium } from 'playwright';
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
// landscape 844x390
let p = await b.newPage({ viewport: { width: 844, height: 390 } });
let errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(14000);
await p.screenshot({ path: SHOTS + '89-ui-polish-mobile-landscape.png', timeout: 60000 });
console.log('landscape main done, errors:', JSON.stringify(errs));
await p.evaluate(() => openSheet('hq', '总部管理'));
await p.waitForTimeout(2500);
await p.screenshot({ path: SHOTS + '89-ui-polish-mobile-landscape-hq.png', timeout: 60000 });
console.log('landscape hq done');
await p.close();
// portrait 390x844 (rotate hint)
p = await b.newPage({ viewport: { width: 390, height: 844 } });
errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(8000);
await p.screenshot({ path: SHOTS + '89-ui-polish-mobile-portrait.png', timeout: 60000 });
console.log('portrait done, errors:', JSON.stringify(errs));
await b.close();
