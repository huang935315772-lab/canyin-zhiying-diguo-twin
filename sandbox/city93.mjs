import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForTimeout(12000);
await p.evaluate(() => window.CITYREAL._map().flyTo({ center: [113.3248, 23.1348], zoom: 16.6, duration: 1500 }));
let n = 0;
for (let i = 0; i < 8; i++) { await p.waitForTimeout(7000); n = await p.evaluate(() => document.querySelectorAll('.cr-poi').length); if (n > 40) break; }
console.log('badges at z16.6:', n);
await p.waitForTimeout(3000);
await p.screenshot({ path: '../ui-framework/fw49-zoom-street.png', timeout: 90000 });
await b.close();
