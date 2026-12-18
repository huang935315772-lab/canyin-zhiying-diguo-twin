/* v1.9 午市动态挂接验证：加载 twin-repo/twin.html → 零 pageerror/零 console error、
 * 版本 v1.9 → 快进过 13:00 → 检查 LIFE.feed 是否出现午市动态；自然流失不足 20 人时
 * 以注入日统计的方式验证挂接通路（浏览器内临时改数，不改任何文件），并如实区分两种结果。
 * 用法：node tests/e2e/lunch-feed-v19.mjs（需 8899 服务在跑：node rangeserver.mjs ~/workspace/twin-repo 8899） */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8899/twin.html';
const SHOT = 'tests/e2e/lunch-feed-v19.png';
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
const out = { version: null, lunchDay: null, lunchLostByStore: {}, feedHits: [], injected: false, naturalMax: 0 };

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 200));
});

function log(...a) { console.log(...a); }
async function state() {
  return page.evaluate(() => ({
    day: (typeof SIM !== 'undefined') ? SIM.day : null,
    min: (typeof SIM !== 'undefined') ? SIM.min : null,
    running: (typeof SIM !== 'undefined') ? !!SIM.running : null,
    speed: (typeof SIM !== 'undefined') ? SIM.speed : null,
    hasCUST2UI: typeof CUST2UI !== 'undefined' && !!CUST2UI.lunchFeedCheck,
    feedLen: (typeof LIFE !== 'undefined' && LIFE.feed) ? LIFE.feed.length : null,
  }));
}
// 快进到目标（day, minAbs）：用 SIM.fastForwardAsync，完成后返回实际 state
async function ffTo(targetDay, targetMin) {
  await page.evaluate(async ({ targetDay, targetMin }) => {
    if (typeof SIM === 'undefined') return;
    SIM.running = true;
    if (!SIM.speed) SIM.speed = 1;
    const now = SIM.day * 1440 + SIM.min;
    let tgt = targetDay * 1440 + targetMin;
    if (tgt <= now) tgt += 1440;
    await SIM.fastForwardAsync(tgt - now, { chunkMin: 240 });
  }, { targetDay, targetMin });
  await page.waitForTimeout(1500);
  return state();
}
async function lunchStats(day) {
  return page.evaluate((day) => {
    const ds = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2 && GAME.state.sim2.cust)
      ? GAME.state.sim2.cust.dayStats : null;
    const rows = (ds && (ds[day] || ds[String(day)])) || null;
    const per = {};
    if (rows) for (const id in rows) per[id] = rows[id].lunchLost;
    const feed = (typeof LIFE !== 'undefined' && LIFE.feed) ? LIFE.feed.filter(f => (f.text || '').includes('午市门口排起了长队')).map(f => ({ day: f.day, time: f.time, dept: f.dept, actor: f.actor, text: f.text })) : [];
    return { per, feed };
  }, day);
}

try {
  log('[验证] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  out.version = await page.evaluate(() => (document.title || '') + ' | ' + ((document.querySelector('#stCash') || {}).textContent || ''));
  log('  版本/顶栏：' + out.version);
  log('  顶栏现金牌含 ¥：' + out.version.includes('¥'));
  const s0 = await state();
  log('  初始状态：day=' + s0.day + ' min=' + s0.min + '（' + Math.floor(s0.min / 60) + ':' + String(s0.min % 60).padStart(2, '0') + '） running=' + s0.running + ' CUST2UI.lunchFeedCheck=' + s0.hasCUST2UI);

  // —— 自然快进：过一次 13:00（若已过 13:00 则等下一天 13:05）
  let targetDay = s0.day, targetMin = 13 * 60 + 5;
  if (s0.min >= 13 * 60 + 5) targetDay = s0.day + 1;
  const s1 = await ffTo(targetDay, targetMin);
  out.lunchDay = s1.day;
  log('  快进后：day=' + s1.day + ' min=' + s1.min);
  const nat = await lunchStats(s1.day);
  out.lunchLostByStore = nat.per;
  out.naturalMax = Math.max(0, ...Object.values(nat.per).map(v => v || 0));
  out.feedHits = nat.feed;
  log('  自然午市流失（day ' + s1.day + '）：' + JSON.stringify(nat.per) + '，最高 ' + out.naturalMax + ' 人');
  log('  自然动态命中：' + nat.feed.length + ' 条' + (nat.feed.length ? ' → ' + JSON.stringify(nat.feed) : ''));

  // —— 自然未触发（最高 ≤20）时注入验证挂接通路：下一天 12:30 设某店 lunchLost=25，再过 13:00
  if (nat.feed.length === 0) {
    const inj = await page.evaluate(async () => {
      const st = { day: SIM.day, min: SIM.min };
      // 快进到下一天 12:30
      SIM.running = true; if (!SIM.speed) SIM.speed = 1;
      const now = SIM.day * 1440 + SIM.min;
      let tgt = (SIM.day + 1) * 1440 + 12 * 60 + 30;
      if (tgt <= now) tgt += 1440;
      await SIM.fastForwardAsync(tgt - now, { chunkMin: 240 });
      const ds = GAME.state.sim2.cust.dayStats;
      const day = SIM.day;
      const rows = ds[day] || ds[String(day)];
      const ids = Object.keys(rows || {});
      if (!ids.length) return { ok: false, reason: 'dayStats 无行', day };
      const id = ids[0];
      rows[id].lunchLost = 25;
      if (rows[id].lostBySlot) rows[id].lostBySlot.lunch = 25;
      const before = (LIFE.feed || []).filter(f => (f.text || '').includes('午市门口排起了长队')).length;
      await SIM.fastForwardAsync(40, { chunkMin: 240 }); // 12:30 → 13:10，跨过 13:00 挂接点
      await new Promise(r => setTimeout(r, 800));
      const hits = (LIFE.feed || []).filter(f => (f.text || '').includes('午市门口排起了长队'));
      return { ok: true, day, storeId: id, storeName: rows[id] && rows[id].storeName, before, hits };
    });
    out.injected = true;
    out.injectResult = inj;
    log('  注入验证：' + JSON.stringify(inj));
    if (inj.ok) {
      const after = await lunchStats(inj.day);
      out.feedHits = after.feed;
      log('  注入后动态：' + after.feed.length + ' 条' + (after.feed.length ? ' → ' + JSON.stringify(after.feed) : ''));
    }
  }

  await page.screenshot({ path: SHOT, timeout: 60000 });
  log('  截图：' + SHOT);
} catch (e) {
  log('  ❌ 验证过程异常：' + (e && e.message));
  await page.screenshot({ path: SHOT, timeout: 60000 }).catch(() => {});
} finally {
  await browser.close();
}
log('--- 结果 ---');
log('pageerror(' + pageErrors.length + '): ' + JSON.stringify(pageErrors));
log('console error(' + consoleErrors.length + '，另有已知无害 ' + benignConsole + ' 条): ' + JSON.stringify(consoleErrors));
log(JSON.stringify(out, null, 2));
const ok = pageErrors.length === 0 && consoleErrors.length === 0 && out.version.includes('v1.9') && out.feedHits.length > 0;
log(ok ? '✅ 全部通过' : '❌ 未全部通过（见上）');
process.exit(ok ? 0 : 1);
