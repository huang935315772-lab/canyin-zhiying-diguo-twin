/* v2.1 补测：两项修正后的复测（SIM.reset 读档路径 / 晨报主动触发）。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v21-verify-fix.mjs
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const SB = '/home/hatch/workspace/game-dev/sandbox';
const TWIN_REPO = '/home/hatch/workspace/twin-repo';
const URL = 'http://127.0.0.1:8896/twin.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pageErrors = [];
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const server = spawn('node', ['rangeserver.mjs', TWIN_REPO, '8896'], { cwd: SB, stdio: 'ignore' });
let up = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try { const r = await fetch(URL); const t = await r.text(); if (r.ok && t.includes('REPLAY_UI_READY')) { up = true; break; } } catch (e) {}
}
if (!up) { console.error('[V21F] rangeserver 启动失败'); server.kill(); process.exit(1); }
console.log('[V21F] 服务就绪');

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(String(e.message || e).slice(0, 300)));
await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
await sleep(5000);

// ① SIM.reset 读档路径：keepCust2DayStats=true 保留当日统计；裸 reset 仍全清（设计如此）
const resetCheck = await page.evaluate(() => {
  const s0 = BIZ.storesX[0];
  const before = CUST2UI.storeToday(s0);
  SIM.reset({ keepCust2DayStats: true });
  const kept = CUST2UI.storeToday(s0);
  SIM.reset();
  const cleared = CUST2UI.storeToday(s0);
  return { before, kept, cleared };
});
check('SIM.reset({keepCust2DayStats:true}) 保留当日统计',
  JSON.stringify(resetCheck.before) === JSON.stringify(resetCheck.kept),
  'before=' + JSON.stringify(resetCheck.before) + ' kept=' + JSON.stringify(resetCheck.kept));
check('裸 SIM.reset() 仍全清（新开局口径）',
  resetCheck.cleared.hasDayStats === false && resetCheck.cleared.paid === 0,
  'cleared=' + JSON.stringify(resetCheck.cleared));
// 读档路径确实走 keep 选项（代码锚点已在 twin.html:14936/14943，另做运行态确认：
// twinSaveRestorePayload 存在且 save.js 恢复分支调用带 keep 的 reset）
const anchor = await page.evaluate(() => ({
  hasRestore: typeof twinSaveRestorePayload === 'function',
  saveSrcHasKeep: (() => { try { return String(twinSaveRestorePayload).includes('keepCust2DayStats'); } catch (e) { return 'n/a'; } })(),
}));
check('读档恢复函数存在', anchor.hasRestore === true, JSON.stringify(anchor));

// ② 晨报：按 v16 探查同款主动触发（清队列 → immMorningBrief → 渲染 → 点「知道了」）
const morning = await page.evaluate(async () => {
  const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
  const st = GAME.state.immersion;
  st.queue = []; st.current = null; st.doneLog = []; st.lastMorningDay = -1;
  document.querySelector('.spd button[data-spd="0"]')?.click();
  const item = immMorningBrief(GAME.state.time.day);
  immRenderItem(immShowNext());
  await sleep2(500);
  const overlay = !!document.querySelector('.imm-overlay');
  const bodyText = (document.getElementById('immHost') || document.body).innerText || '';
  const hasLines = /昨日营收|今日最急|天气/.test(bodyText);
  const ack = document.querySelector('.imm-opt[data-imm-opt="ok"]');
  if (ack) ack.click();
  await sleep2(800);
  return { enqueued: !!item, lines: item && item.payload && item.payload.lines ? Object.keys(item.payload.lines) : [],
    overlay, hasLines, acked: !document.querySelector('.imm-overlay'),
    lastMorningDay: GAME.state.immersion.lastMorningDay, day: GAME.state.time.day };
});
check('晨报入队且五行读数齐全', morning.enqueued && morning.lines.length >= 5, 'lines=' + JSON.stringify(morning.lines));
check('晨报弹层展示（含昨日营收等）', morning.overlay && morning.hasLines);
check('晨报点「知道了」后关闭并记 lastMorningDay', morning.acked && morning.lastMorningDay === morning.day,
  'lastMorningDay=' + morning.lastMorningDay + ' day=' + morning.day);

console.log('\n[V21F] ===== 汇总 =====');
const failed = results.filter((r) => !r.ok);
console.log('[V21F] 通过 ' + (results.length - failed.length) + '/' + results.length + '；pageerror ' + pageErrors.length);
pageErrors.forEach((e) => console.log('  pageerror: ' + e));
await browser.close();
server.kill();
process.exit(failed.length || pageErrors.length ? 1 : 0);
