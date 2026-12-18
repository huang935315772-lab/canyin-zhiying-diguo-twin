/* 一次性探针 4：18:00 各店 _staged / customers 明细数 / emp3 agg 键，定位 5 家店 cookN=0 的原因。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-staged-probe.mjs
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
  const pre = await page.evaluate(() => ({
    cust2Ready: (typeof CUST2_READY !== 'undefined') ? CUST2_READY : 'undef',
    emp3Ready: (typeof EMP3_READY !== 'undefined') ? EMP3_READY : 'undef',
    flagshipId: SIM.flagshipId,
    storeIds: GAME.sel.storeList().map((s) => s.id),
  }));
  console.log('启动态：' + JSON.stringify(pre));
  await page.evaluate(async () => { const m = 18 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  const out = await page.evaluate(() => {
    const e3 = GAME.state.sim2.emp3;
    const day = SIM.day;
    const ds = e3.dayStats[day] || {};
    return GAME.sel.storeList().map((s) => {
      const f = SIM.flowState(s);
      const byState = {};
      (f.customers || []).forEach((c) => { byState[c.state] = (byState[c.state] || 0) + 1; });
      const d = ds[s.id] || ds[String(s.id)] || null;
      return { id: s.id, name: s.name, staged: !!f._staged, custN: (f.customers || []).length, byState,
        arrived: f.todayArrived, paid: f.todayPaid, ds: d ? { cookN: d.cookN || 0, fulfilN: d.fulfilN || 0 } : null,
        agg: e3.agg ? (e3.agg[s.id] || e3.agg[String(s.id)] || null) : null };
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
