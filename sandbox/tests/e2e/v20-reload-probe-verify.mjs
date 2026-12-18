/* 一次性探针 2：验证「中午存档读入是否吹胀 fulfil 均值」。
 * 流程：新开局 → 推到 11:00 → twinSaveNow + 刷新读档 → 推到 18:00 →  dump 各店当日统计。
 * 对照：无读档的干净探针（v20-fulfil-probe）上海1店 fulfilAvg 20.5、慢单 37。
 * 若本探针 fulfilAvg 显著放大（如 >60），说明读档污染了在途订单的计时基线，是真 bug。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-reload-probe.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const SB = '/home/hatch/workspace/game-dev/sandbox';
const TWIN_REPO = process.env.TWIN_VERIFY_REPO || '/home/hatch/workspace/twin-repo';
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
  // 推到 11:00
  await page.evaluate(async () => { const m = 11 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  const at11 = await page.evaluate(() => ({ day: SIM.day, min: SIM.min }));
  console.log('11:00 到达：' + JSON.stringify(at11));
  // 存档 + 刷新读档（不删 emp3，纯读档）
  const sv = await page.evaluate(() => { const r = twinSaveNow(); return { ok: r && r.ok, bytes: r && r.bytes }; });
  console.log('存档：' + JSON.stringify(sv));
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  const afterReload = await page.evaluate(() => ({ day: SIM.day, min: SIM.min, emp3: GAME.sel.emp3Count() }));
  console.log('读档后：' + JSON.stringify(afterReload));
  // 推到 18:00
  await page.evaluate(async () => { const m = 18 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  const out = await page.evaluate(() => {
    const e3 = GAME.state.sim2.emp3;
    const day = SIM.day;
    const ds = e3.dayStats[day] || {};
    const stores = GAME.sel.storeList();
    const per = stores.map((s) => {
      const d = ds[s.id] || ds[String(s.id)] || {};
      const cookN = d.cookN || 0, fulfilN = d.fulfilN || 0;
      return {
        name: s.name, staff: s.staff,
        cookAvg: cookN ? +(d.cookSumMin / cookN).toFixed(1) : null,
        fulfilAvg: fulfilN ? +(d.fulfilSumMin / fulfilN).toFixed(1) : null,
        cookN, fulfilN,
        slowOrders: d.slowOrders || 0, lostByWait: d.lostByWait || 0, restShifts: d.restShifts || 0,
      };
    });
    return { day, min: SIM.min, per };
  });
  console.log(JSON.stringify(out, null, 2));
  console.log('pageerrors: ' + errs.length, errs.slice(0, 3));
} catch (e) {
  console.log('探针异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
