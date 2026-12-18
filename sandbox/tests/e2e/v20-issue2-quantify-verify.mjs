/* 一次性探针：问题 ② 量化——自然经营一整天，5 家零分流店的营收是否也归零。
 * 流程：新开局 → 推到 18:00 → dump 各店 cust2 到店/结账、flow 到店/结账/营收、paySumC、emp3 cookN；
 * 再推到次日 07:00 → dump SIM.lastSettle.perStore（当日日结营收/利润）与 SIM.today。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-issue2-quantify.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const SB = '/home/hatch/workspace/game-dev/sandbox';
const TWIN_REPO = process.env.TWIN_VERIFY_REPO || '/home/hatch/workspace/twin-repo';
const URL = 'http://127.0.0.1:8896/twin.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', ['rangeserver.mjs', TWIN_REPO, '8896'], { cwd: SB, stdio: 'ignore' });
let up = false;
for (let i = 0; i < 40; i++) {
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
  const boot = await page.evaluate(() => ({ day: SIM.day, min: SIM.min, cust2Ready: (typeof CUST2_READY !== 'undefined') ? CUST2_READY : 'undef' }));
  console.log('启动：' + JSON.stringify(boot));
  await page.evaluate(async () => { const m = 18 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  const at18 = await page.evaluate(() => {
    const day = SIM.day;
    const e3 = GAME.state.sim2.emp3;
    const ds3 = (e3 && e3.dayStats && e3.dayStats[day]) || {};
    const c2 = (GAME.state.sim2 && GAME.state.sim2.cust) ? GAME.state.sim2.cust : null;
    const dsc = (c2 && c2.dayStats && c2.dayStats[day]) ? c2.dayStats[day] : {};
    return GAME.sel.storeList().map((s) => {
      const f = SIM.flowState(s);
      const d3 = ds3[s.id] || ds3[String(s.id)] || {};
      const dc = dsc[s.id] || dsc[String(s.id)] || null;
      return {
        name: s.name, city: s.city, zone: s.zone, status: s.status,
        cust2arrived: dc ? dc.arrived : null, cust2paid: dc ? dc.paid : null,
        flowArrived: f.todayArrived, flowPaid: f.todayPaid, flowRev: Math.round((f.todayRev || 0) * 100) / 100,
        paySumC: (typeof SIM.paySumC === 'function') ? SIM.paySumC(day, s.id) : null,
        payN: (SIM._payAgg && SIM._payAgg[day] && SIM._payAgg[day][s.id]) ? SIM._payAgg[day][s.id].n : 0,
        cookN: d3.cookN || 0, fulfilN: d3.fulfilN || 0,
        fulfilAvg: d3.fulfilN ? +((d3.fulfilSumMin || 0) / d3.fulfilN).toFixed(1) : null,
      };
    });
  });
  console.log('--- 18:00 各店 ---');
  at18.forEach((o) => console.log(JSON.stringify(o)));
  console.log('SIM.today@18:00 ' + JSON.stringify(await page.evaluate(() => SIM.today)));
  // 推到次日 07:00，取日结
  await page.evaluate(async () => {
    const target = (SIM.day + 1) * 1440 + 7 * 60;
    const now = SIM.day * 1440 + SIM.min;
    if (target > now) await SIM.fastForwardAsync(target - now);
  });
  const settle = await page.evaluate(() => {
    const ls = SIM.lastSettle;
    return {
      day: SIM.day, min: SIM.min,
      settleDay: ls ? ls.day : null,
      settleRev: ls ? ls.rev : null,
      perStore: ls && Array.isArray(ls.perStore) ? ls.perStore.map((p) => ({ store: p.store, storeId: p.storeId, rev: Math.round((p.rev || 0) * 100) / 100, profit: Math.round((p.profit || 0) * 100) / 100, traffic: p.traffic })) : null,
    };
  });
  console.log('--- 次日 07:00 日结（结算日=' + settle.settleDay + '）---');
  console.log(JSON.stringify(settle, null, 2));
  console.log('pageerrors: ' + errs.length, errs.slice(0, 3));
} catch (e) {
  console.log('探针异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
