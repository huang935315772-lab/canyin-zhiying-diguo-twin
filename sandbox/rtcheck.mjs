import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8895/', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(5000);
console.log(JSON.stringify(await p.evaluate(() => {
  const out = {};
  try { out.typeof_rt = typeof rt; } catch (e) { out.typeof_rt = 'ERR'; }
  try { out.typeof_G = typeof G; } catch (e) { out.typeof_G = 'ERR'; }
  try { out.rt_min = (typeof rt !== 'undefined' && rt) ? rt.minute : null; out.rt_speed = (typeof rt !== 'undefined' && rt) ? rt.speed : null; } catch (e) {}
  try { out.G_day = (typeof G !== 'undefined' && G) ? G.day : null; } catch (e) {}
  return out;
})));
await b.close();
