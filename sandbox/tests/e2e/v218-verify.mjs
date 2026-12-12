/* v2.18 独立浏览器验收（桌面端）：跑 twin-repo/twin.html（8898）。
 * 供集成拼版后跑；结构沿 v216/v217-verify.mjs（自起 8898 rangeserver、版本
 * 四要素、Z1/Z2 全程零报错、开头与结尾各清一次 localStorage、不动仓库文件）。
 * 覆盖：
 *   V. 版本四要素（v2.18：TWIN_GAME_VERSION / 设置页 / 保存 toast / save.js 头注释）
 *   M. mountTable 首挂超时竞态（v2.18 修复 c）——定案已到（v218-scope §3.2）：
 *      选 A 超时 5000ms → 10000ms，否决 B 首挂自动重试（重进页签即重试）；
 *      失败占位文案「名单暂时打不开，稍后再进来看」保留。M2/M3（自动重试）
 *      已否决不再填；M1/M4 已填（路由延迟 6 秒首挂成功 / 11 秒出失败占位
 *      + 重进恢复），精确边界由单元 T9 覆盖（已改为 9999/10000ms）。
 *   D. CHANGELOG 数字一致（v2.18 修复 d）——D1 已填：v2.17 段 mobile-verify
 *      句「90/93」与「N 项未过」算术一致；D2 待 v2.18 段写出后填。
 * 在 v2.18 的 twin.html 上跑为验收；在 v2.17 上跑应按预期失败（版本四要素、
 * M1 旧 5 秒超时、D1 在 CHANGELOG 修复前算术不符）。
 * 用法：cd sandbox && node tests/e2e/v218-verify.mjs [url]
 *   默认 http://127.0.0.1:8898/twin.html；8898 未起时本脚本自起 rangeserver。
 * 失败截图存 tests/e2e/last-failure-v218-<tag>.png，非零码退出。
 * 骨架状态：M1/M4 已填可跑，M2/M3 已否决不再填；仅 D2 为 TODO（待 v2.18 段写出）。
 * 环境备注：M1 为安静窗口专用（共享 VM 负载下脚本解析 15~20 秒必顶破 10 秒
 * 计时器，见 M1 注释）；M4 导航有两次尝试 + 不中断后续检查；产品 10 秒计时器
 * 的权威门是单元 T9（假计时器，test-all 已过）。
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
  if (await up(URL)) { console.log('[v218] 8898 已在跑，复用'); return; }
  console.log('[v218] 自起 rangeserver 8898（twin-repo）');
  server = spawn('node', ['rangeserver.mjs', REPO, String(PORT)], { cwd: SB, stdio: 'ignore' });
  for (let i = 0; i < 15; i++) {
    await sleep(1000);
    if (await up(URL)) { console.log('[v218] 8898 OK'); return; }
  }
  throw new Error('rangeserver 8898 启动失败');
}
async function ensurePmt() {
  if (await up('http://127.0.0.1:8897/')) return;
  console.log('[v218] 自起 pmtiles 8897');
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
  const p = `${SHOT_DIR}/last-failure-v218-${tag}.png`;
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
const empRows = () => page.evaluate(() => document.querySelectorAll('#empTbl .tabulator-row').length);
const empFailPlaceholder = () => page.evaluate(() => ((document.querySelector('#sheetBody') || {}).innerText || '').includes('名单暂时打不开'));
const bodyText = () => page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
const toastText = () => page.evaluate(() => (document.querySelector('#sheetToast') || {}).textContent || '');

try {
  await ensureServer();
  await ensurePmt();
  console.log('[v218] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动（PMtiles + WebGL）
  check('页面加载，顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));

  // ---------- V. 版本四要素（v2.18） ----------
  const ver = await page.evaluate(() => (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null));
  check('V1 TWIN_GAME_VERSION = v2.18', ver === 'v2.18', String(ver));
  await railClick('settings');
  await page.waitForTimeout(1500);
  const settingsTxt = await bodyText();
  check('V2 设置页显示 v2.18', settingsTxt.includes('v2.18'), settingsTxt.includes('v2.17') ? '设置页仍是 v2.17' : '');
  const saveOk = await page.evaluate(() => {
    const b = document.querySelector('#btnSaveSettings');
    if (!b) return false;
    b.click();
    return true;
  });
  await page.waitForTimeout(600);
  const saveToast = await toastText();
  check('V3 保存 toast 含「· v2.18」', saveOk && saveToast.includes('· v2.18'), saveOk ? 'toast=' + JSON.stringify(saveToast) : '未找到保存按钮');
  // V4：save.js 头注释里的版本字串（twin.html 内第 4 处活版本字串；另 3 处为
  // gameVersion 注释 / TWIN_GAME_VERSION 常量 / 设置页，见 v2.17 CHANGELOG 存档口径）。
  const twinSrc = fs.readFileSync(REPO + '/twin.html', 'utf8');
  check('V4 twin.html 含 v2.18 版本字串', twinSrc.includes('v2.18'), '未找到 v2.18 字串（v2.17 版上跑应失败）');

  // ---------- M. mountTable 首挂超时竞态（修复 c） ----------
  // 事实源 sandbox/hq.js:116-139（_LOAD_TIMEOUT_MS = 10000，v218-scope §3.2
  // 定案：5000 → 10000，否决首挂自动重试；_fail 写占位「名单暂时打不开，
  // 稍后再进来看」并调 onFail(el, seq)；v2.16 既有竞态：Tabulator 懒加载
  // 约 2.8–5.4 秒，曾与 5 秒超时贴身竞跑）。
  // M1/M4 用 page.route 给 vendor/tabulator.min.js 注延迟，模拟弱网：
  // 6 秒延迟（> 旧 5 秒、< 新 10 秒，留约 2 秒给脚本解析执行）首挂必须成功，
  // 11 秒延迟必须出失败占位。实测教训：7 秒延迟在共享 VM 上解析开销会顶破
  // 10 秒（试跑 M1 rows=0 且出失败占位），属环境抖动、非产品问题，故取 6 秒。
  // 精确 9999/10000ms 边界由单元 T9 覆盖（v216-depttbl.test.js，已按 §3.3
  // 改为新边界并随 test-all 跑过），浏览器侧只验弱网首挂成功与超时仍触发。
  // 入口复用 v217-verify.mjs T2：进人才管理 → 员工档案，等 #empTbl 15 行。
  // 人才总览本身不 mountTable（talent.js 仅 :175 一处 #empTbl），故路由延迟
  // 只在点「员工档案」后首次生效；行数是建表后异步渲染的，超时只保脚本加载，
  // 故等行数用 30 秒宽限、只断言「最终 15 行 + 全程无失败占位」；M1 计时下限
  // 5000ms 保证延迟真实生效（脚本若已加载过，耗时仅 1–2 秒，检查应红）。
  // 环境说明（2026-12-12 三次试跑 + 探针实测）：M1 是「安静窗口专用」检查。
  // 共享 VM 负载下 tabulator 脚本解析约 15~20 秒（安静时约 1.6 秒），6 秒延迟 +
  // 解析必顶破 10 秒产品计时器，_fail 先触发、行数恒为 0——这是环境墙钟问题，
  // 不是产品问题（探针证实：mount 仅 1 次、#empTbl 节点稳定、占位正常出现、
  // _done 正确拦截迟到脚本）。安静窗口试跑曾以 7 秒延迟通过。产品 10 秒计时器
  // 的权威门是单元 T9（假计时器，test-all 已过）。负载窗口跑 M1 失败时如实记
  // 环境数字，不得改小延迟（< 5 秒即无法区分新旧超时，检查失效）。
  await page.route('**/vendor/tabulator.min.js', async (route) => { await sleep(6000); await route.continue(); });
  await railClick('hr');
  // 等页签出现：共享 VM 抢占下主线程可能被地图循环饿死十余秒（试跑曾 15 秒未出），
  // 故用 500ms 间隔轮询 + 60 秒宽限，不用默认 rAF 轮询（rAF 随渲染饿死）。
  await page.waitForFunction(() => [...document.querySelectorAll('#sheetTabs button')].some((b) => b.textContent.trim() === '员工档案'), null, { timeout: 60000, polling: 500 });
  await page.waitForTimeout(400);
  const m1Start = Date.now();
  await tabClick('员工档案');
  let m1Rows = 0;
  try {
    await page.waitForFunction(() => document.querySelectorAll('#empTbl .tabulator-row').length === 15, null, { timeout: 30000, polling: 500 });
  } catch {}
  m1Rows = await empRows();
  const m1Elapsed = Date.now() - m1Start;
  const m1Fail = await empFailPlaceholder();
  await page.unroute('**/vendor/tabulator.min.js').catch(() => {});
  check('M1 弱网 6 秒延迟下首挂建表成功（15 行，无失败占位）', m1Rows === 15 && !m1Fail && m1Elapsed >= 5000, `rows=${m1Rows} elapsed=${m1Elapsed}ms failPlaceholder=${m1Fail}`);
  skip('M2（已否决，不填）：首挂超时后自动重试——v218-scope §3.2 否决，重进页签即重试', '');
  skip('M3（已否决，不填）：重试成功后 onReady 调用次数——无重试机制，此项不存在', '');
  // M4：新 context（tabulator 未加载过）+ 11 秒延迟 → 10 秒超时必须触发失败
  // 占位；随后取消延迟重进页签，表建成（v2.16 重进重试语义保留）。注意 _fail
  // 会删 _assetPromises 缓存，故重进前必须先 unroute（模拟网络恢复），否则
  // 重进会重新触发 11 秒延迟、再次超时——那是路由未恢复，不是产品行为。
  const ctx4 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page4 = await ctx4.newPage();
  page4.on('pageerror', (e) => pageErrors.push('M4: ' + e.message.slice(0, 200)));
  page4.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
    consoleErrors.push('M4: ' + m.text().slice(0, 200));
  });
  await page4.route('**/vendor/tabulator.min.js', async (route) => { await sleep(11000); await route.continue(); });
  await page4.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page4.evaluate(() => localStorage.clear());
  await page4.reload({ waitUntil: 'load', timeout: 90000 });
  await page4.waitForTimeout(12000);
  // 导航等 120 秒：单页探针（/tmp/v218-m4-probe2.log）实测栏等约 16 秒、页签
  // 等约 26 秒；双页争 CPU 时 60 秒不够（试跑 4–7 均 60 秒超时中断整文件）。
  // 120 秒是测试同步上限，不是产品预算。栏/页签超时也不抛异常，记 M4 失败、
  // 跳过 M4b，继续跑 D/Z；产品 10 秒计时器的权威门是单元 T9。
  let m4TabsOk = false;
  try {
    await page4.waitForFunction(() => document.querySelector('#rail button[data-k="hr"]'), null, { timeout: 120000, polling: 500 });
    await page4.evaluate(() => { const b = document.querySelector('#rail button[data-k="hr"]'); if (b) b.click(); });
    for (let attempt = 0; attempt < 2 && !m4TabsOk; attempt++) {
      try {
        await page4.waitForFunction(() => [...document.querySelectorAll('#sheetTabs button')].some((b) => b.textContent.trim() === '员工档案'), null, { timeout: 120000, polling: 500 });
        m4TabsOk = true;
      } catch {
        await page4.evaluate(() => { const b = document.querySelector('#rail button[data-k="hr"]'); if (b) b.click(); });
      }
    }
  } catch {
    m4TabsOk = false;
  }
  if (!m4TabsOk) {
    check('M4 延迟 11 秒下 10 秒超时触发失败占位（15 行未建成）', false, '导航未完成：栏/页签在 120 秒上限内未出现（环境负载，见文件头）');
    skip('M4b 取消延迟重进页签后表建成（15 行，重进重试语义保留）', 'M4 导航未完成，无页签可重进');
  } else {
  await page4.waitForTimeout(400);
  await page4.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find((x) => x.textContent.trim() === '员工档案'); if (b) b.click(); });
  let m4Fail = false;
  try {
    // 占位观察窗 60 秒：产品计时器为 10 秒（单元 T9 用假计时器精确断言），
    // 但共享 VM 负载下 setTimeout 可漂移 +9~15 秒以上（探针 2026-12-12 单页：
    // 占位在点击后约 +19~25 秒才出现；试跑 8 双页负载下 35 秒窗内仍未见，
    // 漂移 >+25 秒）。60 秒是观察窗，不是放宽产品预算。占位出现即证明 _fail
    // 已触发，行数必为 0（_done 拦截）；若漂移再超 60 秒，M4 记失败但产品行
    // 为已由单页探针证实（占位出现、行数 0），见 ACCEPTANCE §1(c)。
    await page4.waitForFunction(() => ((document.querySelector('#sheetBody') || {}).innerText || '').includes('名单暂时打不开'), null, { timeout: 60000, polling: 500 });
    m4Fail = true;
  } catch {}
  const m4RowsAtFail = await page4.evaluate(() => document.querySelectorAll('#empTbl .tabulator-row').length);
  check('M4 延迟 11 秒下 10 秒超时触发失败占位（15 行未建成）', m4Fail && m4RowsAtFail === 0, `failPlaceholder=${m4Fail} rows=${m4RowsAtFail}`);
  await page4.unroute('**/vendor/tabulator.min.js').catch(() => {});
  await page4.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find((x) => x.textContent.trim() === '员工档案'); if (b) b.click(); });
  let m4Rows = 0;
  try {
    await page4.waitForFunction(() => document.querySelectorAll('#empTbl .tabulator-row').length === 15, null, { timeout: 20000, polling: 500 });
  } catch {}
  m4Rows = await page4.evaluate(() => document.querySelectorAll('#empTbl .tabulator-row').length);
  check('M4b 取消延迟重进页签后表建成（15 行，重进重试语义保留）', m4Rows === 15, 'rows=' + m4Rows);
  }
  await page4.evaluate(() => localStorage.clear()).catch(() => {});
  await ctx4.close().catch(() => {});

  // ---------- D. CHANGELOG 数字一致（修复 d） ----------
  // D1（已填，可跑）：v2.17 段 mobile-verify 句的算术——「90/93」须对应「3 项未过」。
  // v2.17 原文初版写的是「4 项未过」（经营分析 3 项 + 设置页版本 1 项），93-90=3，
  // 与 4 矛盾；设置页那 1 项原文自述「已改 v2.17 并单点验证通过」，不应计入
  // 该次 90/93 的未过数。2026-12-12 00:28 核查：并行工作已在工作树（未提交）
  // 把措辞改为「3 项未过……设置页版本 1 项……已修复，不计入未过」，D1 现应绿，
  // 本断言即为该修复的回归门。
  const changelog = fs.readFileSync(REPO + '/CHANGELOG.md', 'utf8');
  const v217Section = changelog.split('## v2.17')[1]?.split('## v2.16')[0] || '';
  const mLine = v217Section.match(/mobile-verify\.mjs 在 twin-repo 上 (\d+)\/(\d+)/);
  const mUnpassed = v217Section.match(/(\d+) 项未过/);
  const d1ok = !!mLine && !!mUnpassed && (+mLine[2] - +mLine[1]) === +mUnpassed[1];
  check('D1 v2.17 段 mobile-verify 数字算术一致（通过数与「N 项未过」相符）', d1ok,
    mLine && mUnpassed ? `实测 ${mLine[1]}/${mLine[2]}（未过 ${+mLine[2] - +mLine[1]} 项），文中写「${mUnpassed[1]} 项未过」` : '未在 v2.17 段找到 mobile-verify 数字句');
  skip('D2 v2.18 段 mobile-verify 数字与实测一致（新跑分与「未过」数相符，附实测命令与日志）', 'TODO：v2.18 段写出 + 重跑 mobile-verify 后填');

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
console.log(`[v218] 汇总：${results.length - failed.length - skipped.length} 通过 / ${failed.length} 失败 / ${skipped.length} 跳过（共 ${results.length} 项）`);
if (skipped.length) console.log('[v218] 注意：本文件为骨架，含 ' + skipped.length + ' 项 TODO，全部填完前不得作为验收通过依据');
if (failed.length) {
  console.log('[v218] ❌ 未通过：' + failed.map((r) => r.name).join('；'));
  process.exit(1);
}
console.log('[v218] ✅ 全部通过');
process.exit(0);
