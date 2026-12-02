import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8895/', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(5000);
console.log('title:', await p.title());
await p.evaluate(() => document.getElementById('dctMapBtn').click());
await p.waitForTimeout(800);
await p.evaluate(() => { const b = [...document.querySelectorAll('#dctMapPick .city')].find(x => x.textContent === '广州市'); if (b) b.click(); });
await p.waitForTimeout(12000);
console.log(JSON.stringify(await p.evaluate(() => {
  const m = window.CITYREAL && CITYREAL._map();
  const st = window.CITYREAL.state();
  return { hasSync: typeof CITYREAL.syncClock, dragRotate: m ? m.dragRotate.isEnabled() : null, touchRotate: m ? m.touchZoomRotate.isEnabled() : null, bearing0: m ? Math.round(m.getBearing()) : null, hour: +st.hour.toFixed(2), clock: st.clock, rtClock: (document.getElementById('rtClock') || {}).textContent };
})));
// rotation actually works?
await p.evaluate(() => CITYREAL._map().setBearing(120));
await p.waitForTimeout(600);
console.log('bearing after set:', await p.evaluate(() => Math.round(CITYREAL._map().getBearing())));
// clock stays synced to game clock (07:00, game not started) instead of racing
const h1 = await p.evaluate(() => CITYREAL.state().hour);
await p.waitForTimeout(6000);
const h2 = await p.evaluate(() => CITYREAL.state().hour);
console.log('hour drift over 6s (should be ~0):', (h2 - h1).toFixed(3));
console.log('errors:', JSON.stringify(errs.slice(0, 4)));
await b.close();
