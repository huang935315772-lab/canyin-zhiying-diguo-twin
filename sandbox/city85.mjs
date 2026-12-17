import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForTimeout(20000);
await p.evaluate(() => { [...document.querySelectorAll('.crchip')].find(x => x.getAttribute('data-l') === 'bus').click(); });
const pos = () => p.evaluate(() => { const m = window.CITYREAL._map(); const t = m.getSource('trains')._data.features; const bs = m.getSource('busmove')._data.features; return { train: t.length ? t[3].geometry.coordinates.map(v => v.toFixed(5)).join(',') : '-', bus: bs.length ? bs[0].geometry.coordinates.map(v => v.toFixed(5)).join(',') : '-', nt: t.length, nb: bs.length }; });
for (let i = 0; i < 10; i++) { await p.mouse.move(100 + i * 20, 300); await p.waitForTimeout(600); }
console.log('A:', JSON.stringify(await pos()));
for (let i = 0; i < 16; i++) { await p.mouse.move(300 - i * 15, 320); await p.waitForTimeout(600); }
console.log('B:', JSON.stringify(await pos()));
await p.evaluate(() => window.CITYREAL._map().flyTo({ center: [113.3245, 23.1195], zoom: 14.6, duration: 800 }));
await p.waitForTimeout(6000);
await p.screenshot({ path: '../ui-framework/fw44-live2.png', timeout: 90000 });
await b.close();
