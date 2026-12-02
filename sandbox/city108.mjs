import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForTimeout(15000);
console.log('summer GZ:', JSON.stringify(await p.evaluate(() => window.CITYREAL.state())));
await p.evaluate(() => { window.CITYREAL.setDay(276); window.CITYREAL.setTime(12.0); });
await p.waitForTimeout(6000);
for (let i = 0; i < 5; i++) { await p.mouse.move(120 + i * 20, 400); await p.waitForTimeout(800); }
console.log('autumn 国庆:', JSON.stringify(await p.evaluate(() => window.CITYREAL.state())));
console.log('season chip:', JSON.stringify(await p.evaluate(() => document.getElementById('crSeason').textContent + ' || ' + document.getElementById('crClock').textContent)));
await p.evaluate(() => window.CITYREAL._map().jumpTo({ center: [113.3237, 23.1355], zoom: 14.6, pitch: 50 }));
await p.waitForTimeout(5000);
await p.screenshot({ path: '../ui-framework/fw65-autumn.png', timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '北京市', city: '北京市', status: 'in', stores: ['北京三里屯旗舰店'], rev: 38.5, score: 86 }));
await p.evaluate(() => { window.CITYREAL.setDay(20); window.CITYREAL.setWx(4); window.CITYREAL.setTime(13.0); });
await p.waitForTimeout(16000);
for (let i = 0; i < 6; i++) { await p.mouse.move(140 + i * 16, 410); await p.waitForTimeout(900); }
console.log('winter BJ snow:', JSON.stringify(await p.evaluate(() => window.CITYREAL.state())));
await p.evaluate(() => window.CITYREAL._map().jumpTo({ center: [116.4551, 39.9335], zoom: 14.8, pitch: 50 }));
await p.waitForTimeout(5000);
await p.screenshot({ path: '../ui-framework/fw66-snow.png', timeout: 90000 });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
