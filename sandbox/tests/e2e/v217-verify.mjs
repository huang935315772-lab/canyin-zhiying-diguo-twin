/* v2.17 独立浏览器验收：跑 twin-repo/twin.html（8898）。
 * 供集成拼版后跑；覆盖：版本四要素（v2.17）、桌面人才管理员工档案真实渲染
 * （T10：进人才管理 → 员工档案 → 点 #empTbl [data-prof] → 断言档案页含
 * 「性格五维 / 学历与工作经历 / 人际关系」）。桌面 v216-verify.mjs 里 empTbl
 * 出现 0 次，桌面路径此前完全没有姓名点击的真实覆盖，本文件补上。
 * 只读核查 + 内存内操作：保存 toast 步骤会写 localStorage（浏览器内存型测试档），
 * 跑完开头与结尾各清一次 localStorage，不动仓库文件。失败截图存
 * tests/e2e/last-failure-v217-<tag>.png，非零码退出。
 * 用法：cd sandbox && node tests/e2e/v217-verify.mjs [url]
 *   默认 http://127.0.0.1:8898/twin.html；8898 未起时本脚本自起 rangeserver。
 * 在 v2.16 的 twin.html 上跑应按预期失败（版本四要素）。
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const SB = process.cwd();
const REPO = '/home/hatch/workspace/twin-repo';
const PORT = 8898;
const URL = process.argv[2] || `http://127.0.0.1:${PORT}/twin.html`;
const SHOT_DIR = 'tests/e2e';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
function skip(name, detail = '') {
  results.push({ name, ok: null, detail });
  console.log('  ⏭️  ' + name + (detail ? ' — ' + detail : ''));
}

async function up(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(3000) });
    return r.ok;
  } catch { return false; }
}
let server = null;
async function ensureServer() {
  if (await up(URL)) { console.log('[v217] 8898 已在跑，复用'); return; }
  console.log('[v217] 自起 rangeserver 8898（twin-repo）');
  server = spawn('node', ['rangeserver.mjs', REPO, String(PORT)], { cwd: SB, stdio: 'ignore' });
  for (let i = 0; i < 15; i++) {
    await sleep(1000);
    if (await up(URL)) { console.log('[v217] 8898 OK'); return; }
  }
  throw new Error('rangeserver 8898 启动失败');
}
async function ensurePmt() {
  if (await up('http://127.0.0.1:8897/')) return;
  console.log('[v217] 自起 pmtiles 8897');
  spawn('/home/hatch/workspace/game-dev/tools/pmtiles-bin/pmtiles', ['serve', '--port=8897', '--cors=*', '/home/hatch/workspace/game-dev/ui-framework/prototype/assets/maps'], { stdio: 'ignore' });
  await sleep(2000);
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 200)));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 200));
});
async function failShot(tag) {
  const p = `${SHOT_DIR}/last-failure-v217-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(() => {});
  console.log('     截图：' + p);
}
const railClick = async (k) => page.evaluate((key) => {
  const b = document.querySelector(`#rail button[data-k="${key}"]`);
  if (!b) throw new Error('rail button not found: ' + key);
  b.click();
}, k);
const tabClick = async (label) => page.evaluate((t) => {
  const b = [...document.querySelectorAll('#sheetTabs button')].find((x) => x.textContent.trim() === t);
  if (!b) throw new Error('sheet tab not found: ' + t);
  b.click();
}, label);
const bodyText = () => page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
const toastText = () => page.evaluate(() => (document.querySelector('#sheetToast') || {}).textContent || '');

try {
  await ensureServer();
  await ensurePmt();
  console.log('[v217] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动（PMtiles + WebGL）
  check('页面加载，顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));

  // ---------- V. 版本四要素 ----------
  const ver = await page.evaluate(() => (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null));
  check('V1 TWIN_GAME_VERSION = v2.17', ver === 'v2.17', String(ver));
  await railClick('settings');
  await page.waitForTimeout(1500);
  const settingsTxt = await bodyText();
  check('V2 设置页显示 v2.17', settingsTxt.includes('v2.17'), settingsTxt.includes('v2.16') ? '设置页仍是 v2.16' : '');
  const saveOk = await page.evaluate(() => {
    const b = document.querySelector('#btnSaveSettings');
    if (!b) return false;
    b.click();
    return true;
  });
  await page.waitForTimeout(600);
  const saveToast = await toastText();
  check('V3 保存 toast 含「· v2.17」', saveOk && saveToast.includes('· v2.17'), saveOk ? 'toast=' + JSON.stringify(saveToast) : '未找到保存按钮');

  // ---------- T10. 桌面员工档案真实渲染 ----------
  await railClick('hr');
  await page.waitForTimeout(1200);
  let t = await bodyText();
  check('T1 人才管理总览渲染（总部在岗/部门人力健康/离职风险）', t.includes('总部在岗') && t.includes('部门人力健康') && t.includes('离职风险'), 'len=' + t.length);
  await tabClick('员工档案');
  // 首挂 Tabulator 懒加载在共享 VM 上约 3–5.5 秒，与 mountTable 5 秒超时贴身竞跑
  // （curl 证实网络仅 2ms，主线程被地图循环占满；v2.16 既有竞态，非本版回归）。
  // 首挂未成时按 v2.16 设计重进即重试：此时 Tabulator 已加载完成，立即建表。
  let firstRows = 0;
  try {
    await page.waitForFunction(() => document.querySelectorAll('#empTbl .tabulator-row').length === 15, null, { timeout: 12000 });
  } catch {}
  firstRows = await page.evaluate(() => document.querySelectorAll('#empTbl .tabulator-row').length);
  if (firstRows !== 15) {
    await tabClick('员工档案');
    await page.waitForFunction(() => document.querySelectorAll('#empTbl .tabulator-row').length === 15, null, { timeout: 10000 }).catch(() => {});
  }
  const empRows = await page.evaluate(() => document.querySelectorAll('#empTbl .tabulator-row').length);
  check('T2 员工档案表（分页 15 行）', empRows === 15, 'rows=' + empRows + (firstRows !== 15 ? '（首挂 ' + firstRows + ' 行，重进后恢复）' : ''));
  const profClicked = await page.evaluate(() => {
    const s = document.querySelector('#empTbl [data-prof]');
    if (!s) return false;
    s.click();
    return true;
  });
  check('T3 点 #empTbl [data-prof] 姓名', profClicked);
  await page.waitForTimeout(800);
  t = await bodyText();
  check('T4 员工档案详情（性格五维/学历/人际关系）', t.includes('性格五维') && t.includes('学历与工作经历') && t.includes('人际关系'), 'len=' + t.length);

  // ---------- Z. 全程零报错 ----------
  check('Z1 全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  check('Z2 全程零 console error（已知地图噪音除外）', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
} catch (e) {
  console.log('  ❌ 异常中断：' + (e && e.message));
  await failShot('exception').catch(() => {});
  results.push({ name: '脚本未异常中断', ok: false, detail: String(e && e.message) });
} finally {
  await page.evaluate(() => localStorage.clear()).catch(() => {});
  await browser.close();
  if (server) server.kill();
}

const failed = results.filter((r) => r.ok === false);
const skipped = results.filter((r) => r.ok === null);
console.log(`[v217] 汇总：${results.length - failed.length - skipped.length} 通过 / ${failed.length} 失败 / ${skipped.length} 跳过（共 ${results.length} 项）`);
if (failed.length) {
  console.log('[v217] ❌ 未通过：' + failed.map((r) => r.name).join('；'));
  process.exit(1);
}
console.log('[v217] ✅ 全部通过');
process.exit(0);
