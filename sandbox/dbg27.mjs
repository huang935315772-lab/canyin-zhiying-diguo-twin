import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 140)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(6000);
console.log('dock html:', await p.evaluate(() => document.getElementById('imDock')?.innerHTML?.slice(0, 400) || 'NO DOCK'));
console.log('CITY3D:', await p.evaluate(() => typeof window.CITY3D));
await b.close();
