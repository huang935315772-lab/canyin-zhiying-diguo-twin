import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('console', m => console.log('[' + m.type() + ']', m.text().slice(0, 200)));
p.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 200)));
p.on('requestfailed', r => console.log('[reqfail]', r.url().slice(-60), r.failure()?.errorText));
p.on('response', r => { if (r.status() >= 400) console.log('[http', r.status() + ']', r.url().slice(-60)); });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(5000);
const info = await p.evaluate(() => ({
  gl: !!document.getElementById('gl'),
  canvas: !!document.querySelector('#gl canvas'),
  staff: document.getElementById('staffCard')?.innerHTML?.slice(0, 60),
  strip: document.getElementById('staffStrip')?.children?.length
}));
console.log(JSON.stringify(info));
await b.close();
