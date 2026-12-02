import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8895/', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(5000);
console.log(JSON.stringify(await p.evaluate(() => {
  const out = { keys: [], typeof_nowMin: '?' };
  try { out.typeof_nowMin = typeof nowMin; if (out.typeof_nowMin === 'function') out.nowMin = nowMin(); } catch (e) { out.typeof_nowMin = 'ERR'; }
  try { out.keys = Object.keys(G).filter(k => /time|hour|min|speed|clock|day/i.test(k)).map(k => k + '=' + (typeof G[k] === 'object' ? '{..}' : G[k])); } catch (e) {}
  try { out.allkeys = Object.keys(G).length; } catch (e) {}
  return out;
}), null, 1));
await b.close();
