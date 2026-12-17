import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on('console', m => console.log('[' + m.type() + ']', m.text().slice(0, 200)));
p.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 200)));
p.on('requestfailed', r => console.log('[reqfail]', r.url().slice(-60), r.failure() && r.failure().errorText));
await p.goto('http://127.0.0.1:8896/desktop.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(3000);
console.log('import result:', await p.evaluate(async () => {
  try { const m = await import('./deskscene.js'); return 'OK ' + Object.keys(window.DESKSCENE || {}); }
  catch (e) { return 'FAIL: ' + e.message; }
}));
await p.waitForTimeout(6000);
await b.close();
