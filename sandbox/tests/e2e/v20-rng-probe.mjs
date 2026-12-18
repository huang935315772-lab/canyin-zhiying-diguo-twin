/* 一次性探针 5：18:00 各店 f._rngDay / f.acc / f.accOrder，判别 5 家店是否走了旧聚合路径。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-rng-probe.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const SB = '/home/hatch/workspace/game-dev/sandbox';
const TWIN_REPO = '/home/hatch/workspace/twin-repo';
const URL = 'http://127.0.0.1:8896/twin.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', ['rangeserver.mjs', TWIN_REPO, '8896'], { cwd: SB, stdio: 'ignore' });
let up = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try { const r = await fetch(URL); const t = await r.text(); if (r.ok && t.includes('EMP3_UI_READY')) { up = true; break; } } catch (e) {}
}
if (!up) { console.error('server 未起'); server.kill(); process.exit(1); }
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200)));
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(async () => { const m = 18 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  const out = await page.evaluate(() => {
    return GAME.sel.storeList().map((s) => {
      const f = SIM.flowState(s);
      return { id: s.id, name: s.name, rngDay: f._rngDay, acc: +((f.acc || 0).toFixed(2)), accOrder: +((f.accOrder || 0).toFixed(2)),
        accCook: +((f.accCook || 0).toFixed(2)), accEat: +((f.accEat || 0).toFixed(2)), accServe: +((f.accServe || 0).toFixed(2)),
        queue: f.queue, seated: f.seated, toCook: f.toCook, cooking: f.cooking, ready: f.ready, served: f.served,
        paid: f.paid, arrived: f.todayArrived, todayPaid: f.todayPaid, custN: (f.customers || []).length };
    });
  });
  console.log(JSON.stringify(out, null, 2));
  console.log('pageerrors: ' + errs.length, errs.slice(0, 3));
} catch (e) {
  console.log('探针异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
