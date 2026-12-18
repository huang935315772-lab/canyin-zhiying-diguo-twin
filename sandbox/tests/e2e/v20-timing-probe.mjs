/* 一次性探针 6：11:00 与 13:00 两时点各店 todayArrived/custN，定位 5 家店的聚合计数是启动追赶期的还是白天也在跑。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-timing-probe.mjs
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
async function snap(tag) {
  const out = await page.evaluate(() => {
    const e3 = GAME.state.sim2.emp3;
    const day = SIM.day;
    const ds = e3.dayStats[day] || {};
    return { min: SIM.min, per: GAME.sel.storeList().map((s) => {
      const f = SIM.flowState(s);
      const d = ds[s.id] || ds[String(s.id)] || null;
      return { id: s.id, name: s.name, arrived: f.todayArrived, paid: f.todayPaid, custN: (f.customers || []).length,
        cookN: d ? (d.cookN || 0) : 0, acc: +((f.acc || 0).toFixed(2)), accServe: +((f.accServe || 0).toFixed(1)) };
    }) };
  });
  console.log('--- ' + tag + ' min=' + out.min + ' ---');
  out.per.forEach((p) => console.log(`  ${p.name} arrived=${p.arrived} paid=${p.paid} custN=${p.custN} cookN=${p.cookN} acc=${p.acc} accServe=${p.accServe}`));
}
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await snap('加载后（启动追赶已跑完）');
  await page.evaluate(async () => { const m = 11 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  await snap('11:00');
  await page.evaluate(async () => { const m = 13 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  await snap('13:00（午市后）');
  await page.evaluate(async () => { const m = 18 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  await snap('18:00');
  console.log('pageerrors: ' + errs.length, errs.slice(0, 3));
} catch (e) {
  console.log('探针异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
