import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 500, height: 500 } });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 120)));
p.on('console', m => console.log('[c]', m.text().slice(0, 160)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(1500);
const info = await p.evaluate(async () => {
  const { GLTFLoader } = await import('./vendor/addons/loaders/GLTFLoader.js').catch(e => ({ err: e.message }));
  return 'skip';
}).catch(e => 'evalfail');
console.log(info);
await b.close();
