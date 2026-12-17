/* sim-demo.html 端到端验证：独立演示页加载 → 数字随时间跳动 → 快进 1 天结算 → 总部协同落点。
 * 全程零 pageerror、零 console error 才算通过；失败时截图留证并以非零码退出。
 * 用法：node tests/e2e/sim-demo.mjs（8898 未运行时自动启动 rangeserver 供 sandbox/ 目录） */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SANDBOX = path.resolve(DIR, '..', '..');
const URL = 'http://127.0.0.1:8898/sim-demo.html';
const results = [];
const pageErrors = [];
const consoleErrors = [];

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

async function ensureServer() {
  try {
    const r = await fetch(URL, { signal: AbortSignal.timeout(2000) });
    if (r.ok) { console.log('[sim-demo] 8898 已在运行'); return; }
  } catch (e) { /* 未运行，往下启动 */ }
  console.log('[sim-demo] 8898 未运行，正在启动 rangeserver...');
  const child = spawn('node', ['rangeserver.mjs', SANDBOX, '8898'], { cwd: SANDBOX, detached: true, stdio: 'ignore' });
  child.unref();
  for (let i = 0; i < 15; i++) {
    await new Promise(r => setTimeout(r, 500));
    try { const r2 = await fetch(URL, { signal: AbortSignal.timeout(2000) }); if (r2.ok) { console.log('[sim-demo] 8898 已启动'); return; } } catch (e) {}
  }
  throw new Error('8898 启动失败');
}

await ensureServer();

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });

await page.goto(URL, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(1500);

const read = async () => page.evaluate(() => ({
  day: +document.getElementById('cDay').textContent,
  clock: document.getElementById('cClock').textContent,
  arrived: +document.getElementById('fArrived').textContent,
  paid: +document.getElementById('fPaid').textContent,
  rev: document.getElementById('fRev').textContent,
  todayRev: document.getElementById('tRev').textContent,
  queue: document.getElementById('queue').textContent,
  log: document.getElementById('log').textContent,
}));

const s0 = await read();
check('演示页加载完成，时钟与旗舰店数字渲染', s0.day === 214 && /^10:/.test(s0.clock), `第 ${s0.day} 天 ${s0.clock}`);
check('事件队列预排到货与发薪', s0.queue.includes('到货') && s0.queue.includes('发薪'), s0.queue.slice(0, 60));

await page.waitForTimeout(8000);
const s1 = await read();
check('数字随时间变化：时钟推进', s1.clock !== s0.clock, `${s0.clock} → ${s1.clock}`);
check('数字随时间变化：旗舰店到店数增长', s1.arrived > s0.arrived, `${s0.arrived} → ${s1.arrived}`);
check('数字随时间变化：今日营收增长', s1.todayRev !== s0.todayRev, `${s0.todayRev} → ${s1.todayRev}`);

// 快进 1 天：日边界结算 + 发薪事件 + 到货事件全部触发
await page.click('#bFF');
await page.waitForTimeout(800);
const s2 = await read();
check('快进 1 天：天数 +1', s2.day === s1.day + 1, `第 ${s1.day} 天 → 第 ${s2.day} 天`);
const lastSettleText = await page.textContent('#lastSettle');
check('快进 1 天：昨日结算生成', lastSettleText.includes('营收'), lastSettleText);
const poState = await page.evaluate(() => BIZ.pos[0][4]);
check('到货事件：采购单已发货 → 已入库', poState === '已入库', poState);
const invStock = await page.evaluate(() => BIZ.inv[1][1]);
check('到货事件：库存增加', invStock === '1,540 斤', invStock);
const paydayLogged = await page.evaluate(() => SIM.logArr.some(x => x.kind === '发薪'));
check('发薪事件：日志有发薪记录', paydayLogged);

// 模拟门店下滑 → 总部协同：运营自动建督办任务
const taskBefore = await page.evaluate(() => XTASK.length);
await page.click('#bDown');
await page.waitForTimeout(500);
const taskAfter = await page.evaluate(() => XTASK.length);
const hasDiag = await page.evaluate(() => XTASK.some(t => (t.name || '').includes('天河城店')));
check('总部协同：门店下滑后自动建经营诊断任务', taskAfter === taskBefore + 1 && hasDiag, `任务 ${taskBefore} → ${taskAfter}`);

// 安排培训：事件入队
await page.click('#bTrain');
await page.waitForTimeout(500);
const trainQueued = await page.evaluate(() => SIM.queue.some(e => e.kind === 'training-done'));
check('安排培训：培训完成事件已入队', trainQueued);

await page.screenshot({ path: path.join(DIR, 'sim-demo.png'), timeout: 60000 });
check('全程零 pageerror', pageErrors.length === 0, pageErrors.join(' | '));
check('全程零 console error', consoleErrors.length === 0, consoleErrors.join(' | '));

await browser.close();
const failed = results.filter(r => !r.ok);
console.log(`[sim-demo] ${results.length - failed.length}/${results.length} 通过`);
if (failed.length) { console.log('[sim-demo] ❌ 有失败'); process.exit(1); }
console.log('[sim-demo] ✅ 全部通过');
