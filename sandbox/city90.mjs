import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForTimeout(15000);
await p.evaluate(() => { [...document.querySelectorAll('.crchip')].find(x => x.getAttribute('data-l') === 'bus').click(); });
await p.waitForTimeout(12000);
// click on a bus stop near Tianhe sports center (113.3248, 23.1335-ish)
const pt = await p.evaluate(() => { const m = window.CITYREAL._map(); const c = m.project([113.3248, 23.1338]); return { x: c.x, y: c.y }; });
await p.mouse.click(pt.x, pt.y);
await p.waitForTimeout(1500);
console.log('sheet after stop-area click:', await p.evaluate(() => document.getElementById('crSheet').innerText.replace(/\n/g, ' ').slice(0, 220)));
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
