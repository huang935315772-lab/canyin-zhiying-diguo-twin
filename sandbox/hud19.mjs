import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 120)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.HQ3D === 'object', null, { timeout: 60000 });
await p.waitForTimeout(2200);
await p.screenshot({ path: '../ui-framework/fw19-hud.png' });
// speed buttons still wired?
const before = await p.evaluate(() => window.__speedF);
await p.evaluate(() => { document.querySelector('#hud .speed button').click(); });
await p.waitForTimeout(300);
const after = await p.evaluate(() => window.__speedF);
const revTick = await p.evaluate(() => document.getElementById('hudRev').textContent);
console.log('speedF before/after:', before, after, '| hudRev:', revTick, '| errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
