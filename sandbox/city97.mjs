import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 110)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForTimeout(20000);
console.log('landmark layer:', await p.evaluate(() => { const m = window.CITYREAL._map(); return m && m.getLayer('landmarks3d') ? 'ADDED' : 'MISSING'; }));
// Zhujiang New Town: twin towers view
await p.evaluate(() => window.CITYREAL._map().jumpTo({ center: [113.3280, 23.1205], zoom: 14.6, pitch: 55 }));
await p.waitForTimeout(12000);
await p.screenshot({ path: '../ui-framework/fw54-landmarks.png', timeout: 90000 });
// CITIC Plaza view
await p.evaluate(() => window.CITYREAL._map().jumpTo({ center: [113.3252, 23.1400], zoom: 15.2, pitch: 55 }));
await p.waitForTimeout(10000);
await p.screenshot({ path: '../ui-framework/fw55-citic.png', timeout: 90000 });
console.log('errors:', JSON.stringify(errs.slice(0, 4)));
await b.close();
