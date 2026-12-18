/* 一次性探针 7：18:00 各店 zone / cust2 zones 分组 / custDemandBase / cust2 dayStats arrived，定位 5 家店零分流的原因。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-zone-probe.mjs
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
  await page.evaluate(async () => { const m = 18 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  const out = await page.evaluate(() => {
    const stores = GAME.sel.storeList();
    const c2 = (GAME.state.sim2 && GAME.state.sim2.cust) ? GAME.state.sim2.cust : null;
    const ds = (c2 && c2.dayStats && c2.dayStats[SIM.day]) ? c2.dayStats[SIM.day] : {};
    return {
      zones: c2 ? c2.zones : null,
      rivalCaptured: c2 ? (c2.rivalCaptured[SIM.day] || null) : null,
      per: stores.map((s) => {
        let base = null;
        try { if (typeof custDemandBase === 'function') base = custDemandBase(s, SIM.day); } catch (e) {}
        const d = ds[s.id] || ds[String(s.id)] || null;
        return { id: s.id, name: s.name, city: s.city, zone: s.zone, seats: s.seats, health: s.health,
          status: s.status, base: base, cust2arrived: d ? d.arrived : null, cust2paid: d ? d.paid : null,
          cust2lost: d ? d.lost : null, rivalBySeg: d ? d.rivalBySeg : null };
      }),
    };
  });
  console.log(JSON.stringify(out, null, 2));
  console.log('pageerrors: ' + errs.length, errs.slice(0, 3));
} catch (e) {
  console.log('探针异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
