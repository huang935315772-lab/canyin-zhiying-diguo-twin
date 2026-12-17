import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
for (let i = 0; i < 10; i++) { await p.waitForTimeout(8000); const n = await p.evaluate(() => document.querySelectorAll('.cr-poi').length); console.log('t+' + (i + 1) * 8 + 's badges:', n); if (n > 50) break; }
await b.close();
