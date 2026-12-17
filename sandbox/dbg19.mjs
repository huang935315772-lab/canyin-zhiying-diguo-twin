import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[c]', m.text().slice(0, 200)); });
p.on('response', r => { if (r.status() >= 400) console.log('[http]', r.status(), r.url()); });
p.on('pageerror', e => console.log('[err]', (e.stack || e.message).slice(0, 300)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
for (let i = 0; i < 6; i++) {
  await p.waitForTimeout(2000);
  const t = await p.evaluate(() => typeof window.STORE3D);
  console.log('t+' + (i * 2 + 2) + 's STORE3D:', t);
  if (t === 'object') break;
}
await b.close();
