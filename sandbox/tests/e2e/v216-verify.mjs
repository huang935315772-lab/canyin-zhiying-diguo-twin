/* v2.16 独立浏览器验收：跑 twin-repo/twin.html（8898）。
 * 供集成拼版后跑；覆盖：版本四要素、总部总览加载中点击有反馈、公共记录页
 * 到期流转可见、复位回归、竞品深链回归（「去看菜品」「去看选址」仍直达）。
 * 只读核查 + 内存内操作：种子记录与快进只改内存里的当次世界；保存 toast 步骤
 * 会写 localStorage（浏览器内存型测试档），跑完开头与结尾各清一次 localStorage，
 * 不动仓库文件。失败截图存 tests/e2e/last-failure-v216-<tag>.png，非零码退出。
 * 用法：cd sandbox && node tests/e2e/v216-verify.mjs [url]
 *   默认 http://127.0.0.1:8898/twin.html；8898 未起时本脚本自起 rangeserver。
 * 在 v2.15 的 twin.html 上跑应按预期失败（版本四要素 + 占位/toast + 公示期满区）。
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
  if (await up(URL)) { console.log('[v216] 8898 已在跑，复用'); return; }
  console.log('[v216] 自起 rangeserver 8898（twin-repo）');
  server = spawn('node', ['rangeserver.mjs', REPO, String(PORT)], { cwd: SB, stdio: 'ignore' });
  for (let i = 0; i < 15; i++) {
    await sleep(1000);
    if (await up(URL)) { console.log('[v216] 8898 OK'); return; }
  }
  throw new Error('rangeserver 8898 启动失败');
}
async function ensurePmt() {
  if (await up('http://127.0.0.1:8897/')) return;
  console.log('[v216] 自起 pmtiles 8897');
  spawn('/home/hatch/workspace/game-dev/tools/pmtiles-bin/pmtiles', ['serve', '--port=8897', "--cors=*", '/home/hatch/workspace/game-dev/ui-framework/prototype/assets/maps'], { stdio: 'ignore' });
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
  const p = `${SHOT_DIR}/last-failure-v216-${tag}.png`;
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

let delayedTab = false;
await page.route('**/vendor/tabulator.min.js', async (route) => {
  if (!delayedTab) {
    delayedTab = true;
    await sleep(2500); // 造出约 2.5 秒加载窗口，覆盖「加载中点击」
  }
  await route.continue();
});

try {
  await ensureServer();
  await ensurePmt();
  console.log('[v216] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动（PMtiles + WebGL）
  check('页面加载，顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));

  // ---------- V. 版本四要素 ----------
  const ver = await page.evaluate(() => (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null));
  check('V1 TWIN_GAME_VERSION = v2.16', ver === 'v2.16', String(ver));
  await railClick('settings');
  await page.waitForTimeout(1500);
  const settingsTxt = await bodyText();
  check('V2 设置页显示 v2.16', settingsTxt.includes('v2.16'), settingsTxt.includes('v2.15') ? '设置页仍是 v2.15' : '');
  const saveOk = await page.evaluate(() => {
    const b = document.querySelector('#btnSaveSettings');
    if (!b) return false;
    b.click();
    return true;
  });
  await page.waitForTimeout(600);
  const saveToast = await toastText();
  check('V3 保存 toast 含「· v2.16」', saveOk && saveToast.includes('· v2.16'), saveOk ? 'toast=' + JSON.stringify(saveToast) : '未找到保存按钮');

  // ---------- H. 总部总览加载中点击 ----------
  const tabPreloaded = await page.evaluate(() => typeof Tabulator !== 'undefined');
  if (tabPreloaded) {
    skip('H1 加载中点击 toast（Tabulator 首屏已加载，无加载窗口可测）', '需在干净首屏复测');
  } else {
    await railClick('hq');
    await page.waitForTimeout(300); // 占位已渲染，Tabulator 还在路上（被 route 拖 2.5s）
    const ph = await page.evaluate(() => {
      const el = document.querySelector('#deptTbl');
      return el ? el.innerText : '';
    });
    check('H1a 加载占位「正在打开部门名单…」可见', ph.includes('正在打开部门名单…'), JSON.stringify(ph.slice(0, 60)));
    await page.evaluate(() => {
      // 直接在占位子元素上派发 click（等价于用户点占位；page.click 的
      // 稳定性等待会在 Tabulator 建表改高度时超时，见 v2.15 试跑）
      const el = document.querySelector('#deptTbl');
      const t = (el && el.firstElementChild) || el;
      t.click();
    });
    await page.waitForTimeout(400);
    const t1 = await toastText();
    check('H1b 加载中点击 toast「稍等一下，正在打开」', t1 === '稍等一下，正在打开', 'toast=' + JSON.stringify(t1));
    await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length === 14, null, { timeout: 60000 });
    check('H1c 表建好：14 行部门', true);
  }
  // 行点击落点 + 复位回归
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length === 14, null, { timeout: 60000 });
  await page.evaluate(() => { document.querySelectorAll('#deptTbl .tabulator-row')[2].click(); });
  await page.waitForTimeout(1500);
  const cur1 = await page.evaluate(() => (typeof curDept !== 'undefined' && curDept ? curDept.id : null));
  check('H2 行点击落点：SCM（供应链管理中心）', cur1 === 'scm', 'curDept=' + String(cur1));
  await tabClick('总部总览');
  await page.waitForTimeout(800);
  const cur2 = await page.evaluate(() => (typeof curDept !== 'undefined' ? curDept : 'undef'));
  check('H3 复位：点「总部总览」curDept 清零', cur2 === null, 'curDept=' + JSON.stringify(cur2));
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length === 14, null, { timeout: 60000 });
  check('H3b 复位后总览表重建：14 行', true);

  // ---------- C. 公共记录页到期流转 ----------
  await page.evaluate(() => {
    const row = [...document.querySelectorAll('#deptTbl .tabulator-row')].find((r) => r.textContent.includes('财务管理中心'));
    if (!row) throw new Error('finance row not found');
    row.click();
  });
  await page.waitForTimeout(1500);
  const creditBtn = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody button')].find((x) => x.textContent.trim() === '企业信用');
    if (!b) return false;
    b.click();
    return true;
  });
  check('C0 进入财务中心「企业信用」', creditBtn);
  await page.waitForTimeout(1200);
  const pubBtn = await page.evaluate(() => {
    const b = document.querySelector('#sheetBody button[data-ctab="public"]');
    if (!b) return false;
    b.click();
    return true;
  });
  check('C0b 打开「公共记录」页签', pubBtn);
  await page.waitForTimeout(800);
  const cTxt = await bodyText();
  check('C1 公共记录页有「公示期满 · 待履行」区（v2.16 新增）', cTxt.includes('公示期满 · 待履行'), cTxt.includes('公共记录') ? '页在，但无此区（v2.15 行为）' : '公共记录页未打开');
  if (!cTxt.includes('公示期满 · 待履行')) await failShot('no-expired-section');
  // 种子两条记录并快进 31 天（轻微公示期 30 天）
  const seed = await page.evaluate(() => {
    try {
      const a = GAME.mut.credit.addPublic('食安处罚', '验证·已履行轻微', { level: '轻微', fulfilled: true });
      const b = GAME.mut.credit.addPublic('经营异常', '验证·未履行轻微', { level: '轻微' });
      if (!a || !b) return 'addPublic 返回空';
      GAME.mut.time.advanceDays(31);
      return 'ok day=' + GAME.state.time.day + ' untilA=' + a.publicUntil + ' untilB=' + b.publicUntil;
    } catch (e) { return 'ERR ' + e.message; }
  });
  check('C2 种子记录 + 快进 31 天', typeof seed === 'string' && seed.startsWith('ok'), String(seed));
  // 等状态落定后重开公共记录页
  let settled = false;
  for (let i = 0; i < 60; i++) {
    const s = await page.evaluate(() => {
      const ps = GAME.state.credit.public;
      const a = ps.find((p) => p.title === '验证·已履行轻微');
      const b = ps.find((p) => p.title === '验证·未履行轻微');
      return a && b ? (a.status + '|' + b.status + '|' + GAME.state.time.day + '|' + b.publicUntil) : 'missing';
    });
    if (s.startsWith('已履行|公示中|')) { settled = true; break; }
    await page.waitForTimeout(1000);
  }
  check('C2b 到期流转落定：已履行翻转、未履行仍公示中', settled, settled ? '' : '超时未落定');
  await page.evaluate(() => {
    const b = document.querySelector('#sheetBody button[data-ctab="public"]');
    if (b) b.click();
  });
  await page.waitForTimeout(800);
  const secTxt = await page.evaluate(() => {
    const txt = (document.querySelector('#sheetBody') || {}).innerText || '';
    const section = (h) => {
      const hs = [...document.querySelectorAll('#sheetBody h4')].find((x) => x.textContent.trim() === h);
      if (!hs) return null;
      let t = '';
      let n = hs.nextSibling;
      while (n && !(n.tagName === 'H4')) { t += n.innerText || ''; n = n.nextSibling; }
      return t;
    };
    return { all: txt, expired: section('公示期满 · 待履行'), done: section('已履行与已修复') };
  });
  check('C3 未履行记录进「公示期满 · 待履行」区且标「已到期」',
    !!secTxt.expired && secTxt.expired.includes('验证·未履行轻微') && secTxt.expired.includes('已到期'),
    secTxt.expired === null ? '无此区' : JSON.stringify((secTxt.expired || '').slice(0, 120)));
  check('C4 已履行记录进「已履行与已修复」区',
    !!secTxt.done && secTxt.done.includes('验证·已履行轻微') && secTxt.done.includes('已履行'),
    secTxt.done === null ? '无此区' : JSON.stringify((secTxt.done || '').slice(0, 120)));

  // ---------- R. 竞品深链回归 ----------
  const rivalSeed = await page.evaluate(() => {
    try {
      const day = GAME.state.time.day;
      const st = GAME.state.rivals;
      st.dishActive = st.dishActive || [];
      st.dishActive.push({ brandId: 'yuechen', dishName: '验证新菜', endDay: day + 5 });
      st.siteWatch = st.siteWatch || {};
      st.siteWatch[0] = { brandId: 'yuechen', state: '盯梢中', deadlineDay: day + 5 };
      return 'ok';
    } catch (e) { return 'ERR ' + e.message; }
  });
  check('R0 种子竞品动作（新菜 + 盯梢点位）', rivalSeed === 'ok', String(rivalSeed));
  await railClick('market');
  await page.waitForTimeout(1200);
  await tabClick('竞品情报');
  await page.waitForTimeout(1200);
  const dishBtn = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody button')].find((x) => x.textContent.trim() === '去看菜品');
    if (!b) return false;
    b.click();
    return true;
  });
  check('R1 点「去看菜品」按钮', dishBtn);
  await page.waitForTimeout(1500);
  const land1 = await page.evaluate(() => ({
    dept: (typeof curDept !== 'undefined' && curDept ? curDept.id : null),
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    body: (document.querySelector('#sheetBody') || {}).innerText || '',
  }));
  check('R1b 直达运营中心菜品研发', land1.dept === 'ops' && land1.body.includes('菜品'), 'dept=' + land1.dept + ' title=' + land1.title);
  await railClick('market');
  await page.waitForTimeout(1200);
  await tabClick('竞品情报');
  await page.waitForTimeout(1200);
  const siteBtn = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody button')].find((x) => x.textContent.trim() === '去看选址');
    if (!b) return false;
    b.click();
    return true;
  });
  check('R2 点「去看选址」按钮', siteBtn);
  await page.waitForTimeout(1500);
  const land2 = await page.evaluate(() => ({
    dept: (typeof curDept !== 'undefined' && curDept ? curDept.id : null),
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    body: (document.querySelector('#sheetBody') || {}).innerText || '',
  }));
  check('R2b 直达拓展中心选址', land2.dept === 'exp' && (land2.body.includes('选址') || land2.title.includes('拓展')), 'dept=' + land2.dept + ' title=' + land2.title);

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
console.log(`[v216] 汇总：${results.length - failed.length - skipped.length} 通过 / ${failed.length} 失败 / ${skipped.length} 跳过（共 ${results.length} 项）`);
if (failed.length) {
  console.log('[v216] ❌ 未通过：' + failed.map((r) => r.name).join('；'));
  process.exit(1);
}
console.log('[v216] ✅ 全部通过');
process.exit(0);
