import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('[err]', (e.stack || e.message).slice(0, 500)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(4500);
const info = await p.evaluate(() => ({ STORE3D: typeof window.STORE3D, HQ3D: typeof window.HQ3D, stageKids: document.getElementById('hqStage').childElementCount }));
console.log(JSON.stringify(info));
await b.close();
