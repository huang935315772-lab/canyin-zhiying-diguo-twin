/* 一次性探针 8：读档前后厨师状态对比（clean vs 11:00 读档），定位读档吹胀 fulfil 的机制。
 * 流程 A（clean）：直推 18:00；流程 B（reload）：推到 11:00 → twinSaveNow + 刷新 → 推到 18:00。
 * 各 dump：每店厨师状态分布（cooking/resting/idle）与 activeOrders>0 人数、dayStats。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-chef-probe.mjs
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

async function dump(page, tag) {
  const out = await page.evaluate(() => {
    const e3 = GAME.state.sim2.emp3;
    const day = SIM.day;
    const ds = e3.dayStats[day] || {};
    return GAME.sel.storeList().map((s) => {
      const staff = e3.staff[s.id] || e3.staff[String(s.id)] || [];
      const chefs = staff.filter((e) => e.role === 'chef');
      const byState = {};
      chefs.forEach((e) => { byState[e.state] = (byState[e.state] || 0) + 1; });
      const stuck = chefs.filter((e) => (e.activeOrders || 0) > 0).map((e) => ({ id: e.id, state: e.state, ao: e.activeOrders, done: e.dishesDone, fatigue: e.fatigue }));
      const d = ds[s.id] || ds[String(s.id)] || {};
      return { name: s.name, chefs: chefs.length, byState, stuckN: stuck.length, stuck,
        cookN: d.cookN || 0, fulfilAvg: d.fulfilN ? +((d.fulfilSumMin || 0) / d.fulfilN).toFixed(1) : null,
        slow: d.slowOrders || 0, lost: d.lostByWait || 0 };
    });
  });
  console.log('--- ' + tag + ' ---');
  out.forEach((o) => console.log(`  ${o.name} 厨师${o.chefs} ${JSON.stringify(o.byState)} 在途单厨师${o.stuckN} cookN=${o.cookN} fulfilAvg=${o.fulfilAvg} slow=${o.slow} lost=${o.lost}`));
  out.forEach((o) => { if (o.stuckN) console.log(`    stuck详情 ${o.name}: ` + JSON.stringify(o.stuck)); });
}

try {
  // ---- A: clean ----
  let page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', () => {});
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(async () => { const m = 18 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  await dump(page, 'A clean 直推 18:00');
  await page.close();
  // ---- B: reload at 11:00 ----
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', () => {});
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(async () => { const m = 11 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  await page.evaluate(() => twinSaveNow());
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await dump(page, 'B 读档后即刻（11:00+）');
  await page.evaluate(async () => { const m = 18 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  await dump(page, 'B 读档后推到 18:00');
  await page.close();
} catch (e) {
  console.log('探针异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
