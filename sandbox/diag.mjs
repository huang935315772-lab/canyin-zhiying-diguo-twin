import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.evaluate(() => { [...document.querySelectorAll('#imDock button')].find(x => x.dataset.scene === 'store').click(); });
await p.waitForTimeout(500);
await p.evaluate(() => { window.__storeOrbit = { theta: 0.62, phi: 1.02, radius: 10.5, tx: -1.2, tz: 0.9 }; });
await p.waitForTimeout(2500);
await p.screenshot({ path: '/tmp/diag-shadow.png' });
// inspect the table top material via the scene: find table_set clone meshes
const info = await p.evaluate(() => {
  const out = [];
  document.querySelectorAll('canvas');
  return out;
});
console.log('baseline shot taken');
await b.close();
