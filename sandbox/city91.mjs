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
await p.waitForTimeout(8000);
await p.evaluate(() => window.CITYREAL._map().flyTo({ center: [113.3245, 23.1325], zoom: 14.8, duration: 1000 }));
await p.waitForTimeout(12000);
const target = await p.evaluate(() => {
  const m = window.CITYREAL._map();
  const feats = m.queryRenderedFeatures({ layers: ['bus-stops'] });
  let pick = null;
  const rect = m.getCanvas().getBoundingClientRect();
  for (const x of feats) { if (!x.properties.refs) continue; const c = m.project(x.geometry.coordinates); if (c.x > 60 && c.x < 330 && c.y > 150 && c.y < 550) { pick = { x: c.x + rect.left, y: c.y + rect.top, name: x.properties.name, refs: x.properties.refs, total: feats.length }; break; } }
  return pick;
});
console.log('target stop:', JSON.stringify(target));
if (target) { await p.mouse.click(target.x, target.y); await p.waitForTimeout(1500); }
console.log('sheet:', await p.evaluate(() => document.getElementById('crSheet').innerText.replace(/\n/g, ' ').slice(0, 220)));
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
