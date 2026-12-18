/* 一次性探针：v2.0 实机 18:00 各店当日统计（cook/fulfil 均值、慢单、等走流失）+ 午市流失动态。
 * 用法：cd ~/workspace/game-dev/sandbox && node /tmp/v20-fulfil-probe.mjs
 * 自起 rangeserver（twin-repo:8896）；只读，不改游戏文件。 */
import { chromium } from 'playwright';
import fs from 'node:fs';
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
  await page.evaluate(async () => {
    const mins = 18 * 60 - SIM.min;
    if (mins > 0) await SIM.fastForwardAsync(mins);
  });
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
    const feed = LIFE.feed.map((f) => f.dept + '·' + f.actor + ' ' + f.text);
    const lunchFeed = feed.filter((t) => /流失|等太久|排队|走了|离开/.test(t));
    return { day, min: SIM.min, per, lunchFeed, feedLen: feed.length };
  });
  console.log(JSON.stringify(out, null, 2));
  console.log('pageerrors: ' + errs.length, errs.slice(0, 3));
} catch (e) {
  console.log('探针异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
