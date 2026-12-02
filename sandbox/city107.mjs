import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 90)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => { window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }); window.CITYREAL.setTime(12.2); });
await p.waitForTimeout(30000);
for (let i = 0; i < 8; i++) { await p.mouse.move(110 + i * 20, 390); await p.waitForTimeout(1000); }
const s1 = await p.evaluate(() => { const m = window.CITYREAL._map(); const f = m.getSource('riders')._data.features; return { st: window.CITYREAL.state(), pos: f.length ? f[0].geometry.coordinates : null }; });
await p.waitForTimeout(9000);
for (let i = 0; i < 6; i++) { await p.mouse.move(200 - i * 12, 420); await p.waitForTimeout(800); }
const s2 = await p.evaluate(() => { const m = window.CITYREAL._map(); const f = m.getSource('riders')._data.features; return { riders: window.CITYREAL.state().riders, pos: f.length ? f[0].geometry.coordinates : null }; });
console.log('s1:', JSON.stringify(s1));
console.log('s2:', JSON.stringify(s2));
if (s1.pos && s2.pos) console.log('moved_m:', Math.round(Math.hypot((s2.pos[0] - s1.pos[0]) * 95500, (s2.pos[1] - s1.pos[1]) * 111320)));
// store sheet check
await p.evaluate(() => { const el = [...document.querySelectorAll('.cr-pin')].find(e => e.textContent.includes('店')); if (el) el.click(); });
await p.waitForTimeout(2500);
console.log('sheet:', JSON.stringify(await p.evaluate(() => { const s = document.getElementById('crSheet'); return s ? s.innerText.replace(/\n/g, ' | ').slice(0, 300) : 'none'; })));
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
