import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => { window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }); window.CITYREAL.setTime(12.2); });
await p.waitForTimeout(25000);
// pump frames with mouse moves so the loop advances
for (let i = 0; i < 10; i++) { await p.mouse.move(120 + i * 18, 400); await p.waitForTimeout(1200); }
console.log('riders:', JSON.stringify(await p.evaluate(() => { const m = window.CITYREAL._map(); const rd = m.getSource('riders'); const dl = m.getSource('delivery'); return { riderPts: rd && rd._data ? rd._data.features.length : -1, routes: dl && dl._data ? dl._data.features.length : -1, heatPts: m.getSource('heat')._data.features.length }; })));
await p.evaluate(() => window.CITYREAL._map().jumpTo({ center: [113.3237, 23.1355], zoom: 15.2, pitch: 52 }));
await p.waitForTimeout(6000);
for (let i = 0; i < 6; i++) { await p.mouse.move(150 + i * 15, 420); await p.waitForTimeout(900); }
await p.screenshot({ path: '../ui-framework/fw64-delivery.png', timeout: 90000 });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
