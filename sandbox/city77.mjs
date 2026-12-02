import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
for (let i = 0; i < 12; i++) { await p.waitForTimeout(8000); if (await p.evaluate(() => document.querySelectorAll('.cr-station').length) > 0) break; }
console.log('stations:', await p.evaluate(() => [...document.querySelectorAll('.cr-station .nm')].map(e => e.textContent).slice(0, 10).join(' | ')));
await p.evaluate(() => { [...document.querySelectorAll('.crchip')].find(x => x.getAttribute('data-l') === 'bus').click(); });
await p.waitForTimeout(15000);
console.log('bus:', JSON.stringify(await p.evaluate(() => { const m = window.CITYREAL._map(); const s = m.getSource('bus'); const ss = m.getSource('busstops'); return { lines: s && s._data ? s._data.features.length : -1, stops: ss && ss._data ? ss._data.features.length : -1, sampleRefs: s && s._data ? [...new Set(s._data.features.map(f => f.properties.ref))].slice(0, 8).join(',') : '' }; })));
await p.screenshot({ path: '../ui-framework/fw40-bus.png', timeout: 90000 });
// click a station marker
await p.evaluate(() => { const el = [...document.querySelectorAll('.cr-station')].find(e => e.textContent.includes('体育西路')); if (el) el.click(); });
await p.waitForTimeout(1500);
console.log('sheet:', await p.evaluate(() => document.getElementById('crSheet').innerText.replace(/\n/g, ' ').slice(0, 160)));
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
