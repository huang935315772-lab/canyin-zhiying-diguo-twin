/* v2.15 浏览器实测：跑 twin-repo/twin.html（8899），验版本、curDept null 修复、
 * ceohub 真实渲染、S5 文案、CEO 标题、深链落点与复位回归。
 * 用法：先起服务 node rangeserver.mjs ~/workspace/twin-repo 8899，
 * 再 node tests/e2e/v215-verify.mjs（在 sandbox 目录下执行）。
 * 全程零 pageerror、零 console error（除已知 cityreal 图层噪音 winlights/mallglow/cars-glow）才算通过。
 *
 * 交棒说明（集成组注意）：
 * - 本脚本只能在集成拼版之后跑：它断言 twin.html 里的 TWIN_GAME_VERSION === 'v2.15'、
 *   设置页 v2.15、toast · v2.15，以及拼入 twin 的 hq.js / immersion-ui.js / dish-ui.js
 *   v2.15 改动。拼版前跑必然在版本门处失败，那是预期行为，不是脚本问题。
 * - 拼版前只能做加载检查：node --check 语法通过 + 对 v2.14 twin 跑一遍确认脚本能
 *   正常加载、执行到版本门并按预期失败（测试组已做，见 v215 验收报告）。
 * - v213-verify.mjs:243-276 的 ceohub KNOWN-ISSUE 断言自 v2.14 起已与行为相反，
 *   不得当验收门跑；本脚本的 ceohub 段是正向断言（点行落目标部门工作台）。
 * - 竞品全链路种子与 v213-verify.mjs 同款：先走 rivalWatchSite / _rivalDishStep
 *   真实函数，闸门不过时才按 rivals.js 的记录形状直接写 st.siteWatch / st.dishActive。
 * - 壳待办「报税」只在 SIM.tax.pendingReturns 非空时出现，且 refreshTodos 只渲染
 *   前 3 条待办（slice(0,3)），种子态的审批/补货/巡店/进度项常把它挤出可视行；
 *   脚本先在内存里清掉排在它前面的四类项（仅当次临时 profile 的种子态，不碰存档），
 *   再按 refreshTodos 读取的字段形状补一条待申报并重刷（只验 UI 接线）。
 * - Playwright 用全新临时 profile，localStorage 从空开始；种子只改内存，不影响用户真实存档。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8899/twin.html';
const SHOT_DIR = '/home/hatch/workspace/game-dev/v215-verify';
fs.mkdirSync(SHOT_DIR, { recursive: true });
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
async function shot(page, tag) {
  const p = `${SHOT_DIR}/v215-verify-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(() => {});
  console.log('     截图：' + p);
}
async function clickRail(page, k) {
  return await page.evaluate((k) => {
    const b = document.querySelector('#rail button[data-k="' + k + '"]');
    if (!b) return false; b.click(); return true;
  }, k);
}
async function sheetTitle(page) {
  return await page.evaluate(() => (document.querySelector('#sheetTitle') || {}).textContent || '');
}
async function sheetSub(page) {
  return await page.evaluate(() => (document.querySelector('#sheetSub') || {}).textContent || '');
}
async function sheetBodyText(page) {
  return await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
}
async function curDeptId(page) {
  return await page.evaluate(() => (typeof curDept !== 'undefined' && curDept ? curDept.id : null));
}
/* 工作台左侧导航激活态 + 全局 wbNav / wbMod / curDept */
async function wbState(page) {
  return await page.evaluate(() => {
    const b0 = document.querySelector('#sheetBody [data-wb="0"]');
    const b3 = document.querySelector('#sheetBody [data-wb="3"]');
    return {
      nav0: !!(b0 && b0.classList.contains('on')),
      nav3: !!(b3 && b3.classList.contains('on')),
      wbNav: (typeof wbNav === 'number' ? wbNav : null),
      wbMod: (typeof wbMod === 'number' ? wbMod : null),
      curDept: (typeof curDept !== 'undefined' && curDept ? curDept.id : null),
    };
  });
}
async function clickIntelBtn(page, label) {
  return await page.evaluate((label) => {
    const btns = [...document.querySelectorAll('#sheetBody button')];
    const b = btns.find(x => (x.textContent || '').trim() === label);
    if (!b) return false; b.click(); return true;
  }, label);
}
async function pageText(page) {
  return await page.evaluate(() => document.documentElement.innerHTML || '');
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 300)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});

try {
  console.log('[v215] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  check('顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));
  check('版本 TWIN_GAME_VERSION = v2.15', await page.evaluate(() => window.TWIN_GAME_VERSION === 'v2.15'), await page.evaluate(() => String(window.TWIN_GAME_VERSION)));
  check('地图画布已挂载', await page.evaluate(() => !!document.querySelector('#center canvas') || (window.CITYREAL && !!document.querySelector('.maplibregl-canvas'))));
  await shot(page, '01-map');

  // —— 设置页版本显示 + 手动保存 toast ——
  check('进系统设置', await clickRail(page, 'settings'));
  await page.waitForTimeout(2000);
  const verRow = await page.evaluate(() => {
    const el = document.querySelector('#sheetBody');
    const t = (el || {}).innerText || '';
    const m = t.match(/游戏版本\s*\n?\s*(v[0-9.]+)/);
    return m ? m[1] : 'not-found';
  });
  check('设置页游戏版本显示 v2.15', verRow === 'v2.15', verRow);
  const saveClicked = await page.evaluate(() => { const b = document.querySelector('#btnSaveSettings'); if (!b) return false; b.click(); return true; });
  await page.waitForTimeout(1200);
  const toastTxt = await page.evaluate(() => (document.querySelector('#sheetToast') || {}).textContent || '');
  check('手动保存 toast 含 · v2.15', toastTxt.includes('· v2.15'), 'saveClicked=' + saveClicked + ' toast=' + toastTxt);
  await shot(page, '02-settings-save');

  // —— openWorkbenchMod 直达 + curDept 不再为 null（v2.15 核心）——
  const wbExp = await page.evaluate(() => {
    try {
      const bad = openWorkbenchMod('nope', 'expops');
      const okExp = openWorkbenchMod('exp', 'expops');
      return { bad, okExp, curDept: (typeof curDept !== 'undefined' && curDept ? curDept.id : null) };
    } catch (e) { return 'err:' + e.message; }
  });
  await page.waitForTimeout(1500);
  const expTitle = await sheetTitle(page);
  const expTxt = await sheetBodyText(page);
  console.log('     openWorkbenchMod(exp)：' + JSON.stringify(wbExp) + ' title=' + expTitle);
  check('选址直达：非法 false、合法 true、curDept=exp', !!(wbExp && wbExp.bad === false && wbExp.okExp === true && wbExp.curDept === 'exp'), JSON.stringify(wbExp));
  check('选址直达：标题 拓展建设中心、含 选址评估与工程督办', expTitle === '拓展建设中心' && expTxt.includes('选址评估与工程督办'), expTitle);
  await shot(page, '03-expops');

  const wbTax = await page.evaluate(() => {
    try {
      const ok = openWorkbenchMod('fin', 'tax');
      return { ok, curDept: (typeof curDept !== 'undefined' && curDept ? curDept.id : null), wbMod: (typeof wbMod === 'number' ? wbMod : null) };
    } catch (e) { return 'err:' + e.message; }
  });
  await page.waitForTimeout(1500);
  const taxTitle = await sheetTitle(page);
  const taxTxt = await sheetBodyText(page);
  console.log('     openWorkbenchMod(fin,tax)：' + JSON.stringify(wbTax) + ' title=' + taxTitle);
  check('税务直达：curDept=fin 且 wbMod=3', !!(wbTax && wbTax.ok === true && wbTax.curDept === 'fin' && wbTax.wbMod === 3), JSON.stringify(wbTax));
  check('税务直达：标题 财务管理中心、含 税务筹划与申报', taxTitle === '财务管理中心' && taxTxt.includes('税务筹划与申报'), taxTitle);
  await shot(page, '04-tax');

  // —— 工作台内重入刷新仍留在工作台（curDept null 修复的核心验证）——
  // renderSection('hq', '') 走 secHQ :134 的 if (curDept) 分支重渲染；curDept 为 null
  // 时会跌回总部总览（标题变 行无疆总部），修好后仍留在财务管理中心。
  await page.evaluate(() => { if (typeof renderSection === 'function') renderSection('hq', ''); });
  await page.waitForTimeout(1500);
  const reTitle = await sheetTitle(page);
  const reDept = await curDeptId(page);
  const reState = await wbState(page);
  console.log('     重入刷新后：title=' + reTitle + ' curDept=' + reDept + ' state=' + JSON.stringify(reState));
  check('工作台内重入刷新：仍在财务管理中心、curDept 仍为 fin', reTitle === '财务管理中心' && reDept === 'fin', 'title=' + reTitle + ' curDept=' + reDept);
  check('工作台内重入刷新：重渲染回首模块 wbMod=0', reState.wbMod === 0, JSON.stringify(reState));
  await shot(page, '05-reentry');

  // —— S3 核发 / S4 菜品 / S5 沉浸跳 ——
  const wbPay = await page.evaluate(() => {
    try {
      const ok = openWorkbenchMod('fin', 'payroll');
      return { ok, curDept: (typeof curDept !== 'undefined' && curDept ? curDept.id : null), wbMod: (typeof wbMod === 'number' ? wbMod : null) };
    } catch (e) { return 'err:' + e.message; }
  });
  await page.waitForTimeout(1500);
  check('核发直达：curDept=fin 且 wbMod=4、标题 财务管理中心', !!(wbPay && wbPay.ok === true && wbPay.curDept === 'fin' && wbPay.wbMod === 4) && (await sheetTitle(page)) === '财务管理中心', JSON.stringify(wbPay));

  const wbDish = await page.evaluate(() => {
    try {
      const ok = (typeof dishUIGoWorkbench === 'function') ? dishUIGoWorkbench() : 'no-fn';
      return { ok, curDept: (typeof curDept !== 'undefined' && curDept ? curDept.id : null), wbMod: (typeof wbMod === 'number' ? wbMod : null) };
    } catch (e) { return 'err:' + e.message; }
  });
  await page.waitForTimeout(1500);
  const dishTitle = await sheetTitle(page);
  const dishTxt = await sheetBodyText(page);
  const dishNav = await wbState(page);
  console.log('     dishUIGoWorkbench：' + JSON.stringify(wbDish) + ' title=' + dishTitle);
  check('菜品研发：curDept=ops 且 wbMod=3、含 想个新菜 / 菜品库', !!(wbDish && wbDish.ok === true && wbDish.curDept === 'ops' && wbDish.wbMod === 3) && dishTxt.includes('想个新菜') && dishTxt.includes('菜品库'), JSON.stringify(wbDish) + ' title=' + dishTitle);
  check('菜品研发：左侧导航激活 部门工作台（不是部门预算）', dishNav.nav0 === true && dishNav.nav3 === false && dishNav.wbNav === 0, JSON.stringify(dishNav));
  await shot(page, '06-dishes');

  const wbImm = await page.evaluate(() => {
    try {
      const a = immJumpTo('finance');
      const s1 = { curDept: (typeof curDept !== 'undefined' && curDept ? curDept.id : null), wbMod: (typeof wbMod === 'number' ? wbMod : null) };
      const b = immJumpTo('bank-loan');
      const s2 = { curDept: (typeof curDept !== 'undefined' && curDept ? curDept.id : null), wbMod: (typeof wbMod === 'number' ? wbMod : null) };
      return { a, s1, b, s2 };
    } catch (e) { return 'err:' + e.message; }
  });
  await page.waitForTimeout(1500);
  console.log('     immJumpTo：' + JSON.stringify(wbImm));
  check('S5 沉浸跳：immJumpTo(finance) → curDept=fin 且 wbMod=0', !!(wbImm && wbImm.a === true && wbImm.s1.curDept === 'fin' && wbImm.s1.wbMod === 0), JSON.stringify(wbImm));
  check('S5 沉浸跳：immJumpTo(bank-loan) → curDept=fin 且 wbMod=0', !!(wbImm && wbImm.b === true && wbImm.s2.curDept === 'fin' && wbImm.s2.wbMod === 0), JSON.stringify(wbImm));
  check('S5 沉浸跳：落点标题 财务管理中心', (await sheetTitle(page)) === '财务管理中心', await sheetTitle(page));

  // —— S5 文案（页面已 shipped 的文本）——
  const shipped = await pageText(page);
  check('S5 文案：hint 新句已 shipped', shipped.includes('去财务管理中心，银行贷款在「银行与融资」里谈，年利率 3.85%'));
  check('S5 文案：note 新句已 shipped', shipped.includes('去财务管理中心，银行贷款在「银行与融资」里谈，经营贷年利率 3.85%'));
  check('S5 文案：旧句「去银行贷款页」已清零', !shipped.includes('去银行贷款页'));
  check('CEO 标题：旧标题「CEO 经营指挥中枢」已清零', !shipped.includes('CEO 经营指挥中枢'));

  // —— ceohub 真实渲染（B1/B2）：总部总览 → CEO 办公室行 → 透视表点行 ——
  check('进总部管理', await clickRail(page, 'hq'));
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  const ceoClicked = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#deptTbl .tabulator-row')];
    const r = rows.find(x => (x.textContent || '').includes('CEO 办公室'));
    if (!r) return 'no-row';
    r.click(); return 'clicked';
  });
  await page.waitForTimeout(1500);
  const ceoTitle = await sheetTitle(page);
  const ceoTxt = await sheetBodyText(page);
  const ceoRowCount = await page.evaluate(() => document.querySelectorAll('[data-ceo-dp]').length);
  console.log('     ceohub 入口：' + ceoClicked + ' title=' + ceoTitle + ' rows=' + ceoRowCount);
  check('ceohub 入口：进 CEO 办公室工作台、模块名「CEO 经营总览」可见', ceoClicked === 'clicked' && ceoTitle === 'CEO 办公室' && ceoTxt.includes('CEO 经营总览'), ceoClicked + ' title=' + ceoTitle);
  check('ceohub 透视表：14 大中心各一行', ceoRowCount === 14, 'rows=' + ceoRowCount);
  await shot(page, '07-ceohub');

  const ceoRowOps = await page.evaluate(() => {
    const r = [...document.querySelectorAll('[data-ceo-dp]')].find(x => x.dataset.ceoDp === 'ops');
    if (!r) return 'no-row';
    r.click(); return 'clicked-ops';
  });
  await page.waitForTimeout(1500);
  const opsTitle = await sheetTitle(page);
  const opsDept = await curDeptId(page);
  const opsTxt = await sheetBodyText(page);
  console.log('     ceohub 点 ops 行：' + ceoRowOps + ' title=' + opsTitle + ' curDept=' + opsDept);
  check('B1 ceohub 点运营行：标题 运营管理中心、curDept=ops、首模块 门店经营诊断系统', ceoRowOps === 'clicked-ops' && opsTitle === '运营管理中心' && opsDept === 'ops' && opsTxt.includes('门店经营诊断系统'), 'title=' + opsTitle + ' curDept=' + opsDept);
  await shot(page, '08-ceohub-ops');

  // 回总览再进 CEO 办公室，点财务行（B2）
  await page.evaluate(() => { const b = document.querySelector('#bkHub'); if (b) b.click(); });
  await page.waitForTimeout(1500);
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const r = [...document.querySelectorAll('#deptTbl .tabulator-row')].find(x => (x.textContent || '').includes('CEO 办公室'));
    if (r) r.click();
  });
  await page.waitForTimeout(1500);
  const ceoRowFin = await page.evaluate(() => {
    const r = [...document.querySelectorAll('[data-ceo-dp]')].find(x => x.dataset.ceoDp === 'fin');
    if (!r) return 'no-row';
    r.click(); return 'clicked-fin';
  });
  await page.waitForTimeout(1500);
  const finTitle = await sheetTitle(page);
  const finDept = await curDeptId(page);
  const finCrumb = await page.evaluate(() => (document.querySelector('#sheetCrumb') || {}).textContent || '');
  console.log('     ceohub 点 fin 行：' + ceoRowFin + ' title=' + finTitle + ' curDept=' + finDept);
  check('B2 ceohub 点财务行：标题 财务管理中心、curDept=fin、面包屑 行无疆总部 › 财务管理中心', ceoRowFin === 'clicked-fin' && finTitle === '财务管理中心' && finDept === 'fin' && finCrumb === '行无疆总部 › 财务管理中心', 'title=' + finTitle + ' crumb=' + finCrumb);
  await shot(page, '09-ceohub-fin');

  // —— 全链路：强制 rivals 状态，点情报页真实按钮（与 v213-verify.mjs 同款种子）——
  const seed = await page.evaluate(() => {
    try {
      if (typeof rivalState !== 'function') return 'no-fn';
      const st = rivalState();
      const day = (typeof gDay === 'number' ? gDay : 214);
      st.unlock.site = day; st.unlock.dish = day;
      let siteOk = null; const siteTried = [];
      if (typeof rivalWatchSite === 'function') {
        const n = (typeof _rivalSites === 'function') ? _rivalSites().length : 0;
        for (let i = 0; i < n; i++) {
          const w = rivalWatchSite(i);
          siteTried.push(i + ':' + (w ? 'ok' : 'gate'));
          if (w) { siteOk = { index: i, brandId: w.brandId }; break; }
        }
      }
      let siteSeeded = false;
      if (!siteOk) {
        const sites = (typeof _rivalSites === 'function') ? _rivalSites() : [];
        const b = (st.brands || []).find(x => x.stance === '进攻') || (st.brands || [])[0];
        if (sites.length && b) {
          st.siteWatch[0] = { brandId: b.id, sinceDay: day, deadlineDay: day + 10, state: '盯梢中', lockedUntil: 0 };
          siteSeeded = true; siteOk = { index: 0, brandId: b.id };
        }
      }
      let dishOk = null;
      if (typeof _rivalDishStep === 'function') {
        (st.brands || []).forEach(b => { b.lastDishDay = -999; });
        _rivalDishStep(st, day);
        const d = (st.dishActive || []).find(x => x && day <= x.endDay);
        if (d) dishOk = { dishName: d.dishName, brandId: d.brandId };
      }
      let dishSeeded = false;
      if (!dishOk) {
        const pool = (typeof RIVAL_DISH_NAME_POOL !== 'undefined' && RIVAL_DISH_NAME_POOL.yuechen) ? RIVAL_DISH_NAME_POOL.yuechen : ['测试新菜'];
        const b = (st.brands || []).find(x => x.id === 'yuechen') || (st.brands || [])[0];
        if (b) {
          st.seq = (st.seq || 0) + 1;
          st.dishActive.push({ id: 'dish-test' + st.seq, brandId: b.id, dishName: pool[0], cat: b.kind, startDay: day, endDay: day + 13 });
          dishSeeded = true; dishOk = { dishName: pool[0], brandId: b.id };
        }
      }
      const acts = (typeof rivalActiveActions === 'function') ? rivalActiveActions() : [];
      const sug = (typeof rivalSuggestions === 'function') ? rivalSuggestions() : [];
      return { siteTried, siteOk, siteSeeded, dishOk, dishSeeded, acts: acts.map(a => a.kind), sug: sug.map(s => s.btn) };
    } catch (e) { return 'err:' + e.message; }
  });
  console.log('     rivals 种子：' + JSON.stringify(seed));
  check('全链路种子：进行中 dish + site 动作各一条', !!(seed && seed.acts && seed.acts.includes('dish') && seed.acts.includes('site')), JSON.stringify(seed));
  check('全链路种子：应对建议出现「去看菜品」「去看选址」', !!(seed && seed.sug && seed.sug.includes('去看菜品') && seed.sug.includes('去看选址')), JSON.stringify(seed && seed.sug));
  await page.evaluate(() => { if (typeof renderSection === 'function') renderSection('market', '竞品情报'); });
  await page.waitForTimeout(1500);
  const intelTxt = await sheetBodyText(page);
  check('情报页重渲染后：两条应对建议在 DOM', intelTxt.includes('去看菜品') && intelTxt.includes('去看选址'), intelTxt.slice(0, 200).replace(/\n/g, ' '));
  await shot(page, '10-intel-seeded');

  check('全链路：点「去看菜品」真实按钮', await clickIntelBtn(page, '去看菜品'));
  await page.waitForTimeout(1500);
  const chainDishTitle = await sheetTitle(page);
  const chainDishTxt = await sheetBodyText(page);
  const chainDishDept = await curDeptId(page);
  check('全链路「去看菜品」：标题 运营管理中心、含 菜品研发、curDept=ops', chainDishTitle === '运营管理中心' && chainDishTxt.includes('菜品研发') && chainDishDept === 'ops', 'title=' + chainDishTitle + ' curDept=' + chainDishDept);
  await shot(page, '11-chain-dishes');

  await page.evaluate(() => { if (typeof renderSection === 'function') renderSection('market', '竞品情报'); });
  await page.waitForTimeout(1500);
  check('全链路：点「去看选址」真实按钮', await clickIntelBtn(page, '去看选址'));
  await page.waitForTimeout(1500);
  const chainExpTitle = await sheetTitle(page);
  const chainExpTxt = await sheetBodyText(page);
  const chainExpDept = await curDeptId(page);
  check('全链路「去看选址」：标题 拓展建设中心、含 选址评估与工程督办、curDept=exp', chainExpTitle === '拓展建设中心' && chainExpTxt.includes('选址评估与工程督办') && chainExpDept === 'exp', 'title=' + chainExpTitle + ' curDept=' + chainExpDept);
  await shot(page, '12-chain-expops');

  // —— 壳待办「报税」（S6）：#todoList 里 tg=报税 的行，点后落税务模块 ——
  const todoSeed = await page.evaluate(() => {
    try {
      if (typeof refreshTodos === 'function') refreshTodos();
      const has = [...document.querySelectorAll('#todoList .todoRow')].some(x => (x.textContent || '').includes('报税'));
      if (has) return 'exists';
      if (typeof SIM === 'undefined' || !SIM.tax || !Array.isArray(SIM.tax.pendingReturns)) return 'no-sim-tax';
      // 「报税」在 refreshTodos 的待办序里排第 5 位，只渲染前 3 条：先清掉排在它前面的
      // 四类项（审批/补货/巡店/进度），仅改当次临时 profile 的内存种子态，不碰存档。
      if (typeof APPR !== 'undefined' && Array.isArray(APPR)) APPR.forEach(a => { if (a.status === '待审批') a.status = '已批准'; });
      if (typeof BIZ !== 'undefined' && Array.isArray(BIZ.inv)) BIZ.inv.forEach(r => { if (r[4] === '告急' || r[4] === '偏低') r[4] = '充足'; });
      if (typeof BIZ !== 'undefined' && Array.isArray(BIZ.storesX)) BIZ.storesX.forEach(s => { s.health = 90; s.rating = 5; });
      if (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) PLANS.forEach(p => { if (p.status === 'active') p.status = 'done'; });
      SIM.tax.pendingReturns.push({ id: 't-v215', kind: 'vat', freq: '月报', period: '2026年11月', title: '增值税申报', dueDay: 220, taxDue: 12000, detail: '', status: '待申报', base: 0 });
      if (typeof refreshTodos === 'function') refreshTodos();
      const rows = [...document.querySelectorAll('#todoList .todoRow')].map(x => (x.textContent || '').trim());
      return 'seeded rows=' + JSON.stringify(rows);
    } catch (e) { return 'err:' + e.message; }
  });
  await page.waitForTimeout(800);
  console.log('     待办报税种子：' + todoSeed);
  const todoClicked = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#todoList .todoRow')];
    const r = rows.find(x => (x.textContent || '').includes('报税'));
    if (!r) return 'no-row';
    r.click(); return 'clicked';
  });
  await page.waitForTimeout(1500);
  const todoTitle = await sheetTitle(page);
  const todoState = await wbState(page);
  console.log('     待办报税点击：' + todoClicked + ' title=' + todoTitle + ' state=' + JSON.stringify(todoState));
  check('S6 壳待办「报税」：点后落税务模块 wbMod=3、curDept=fin', todoClicked === 'clicked' && todoTitle === '财务管理中心' && todoState.curDept === 'fin' && todoState.wbMod === 3, todoClicked + ' title=' + todoTitle + ' state=' + JSON.stringify(todoState));
  await shot(page, '13-todo-tax');

  // —— R1′ 复位回归：工作台内点页签「总部总览」→ curDept 清零、回总览 ——
  const tabClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => (x.textContent || '').trim() === '总部总览');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1500);
  const rTitle = await sheetTitle(page);
  const rSub = await sheetSub(page);
  const rDept = await curDeptId(page);
  const rRows = await page.evaluate(() => document.querySelectorAll('#deptTbl .tabulator-row').length);
  console.log('     复位：tab=' + tabClicked + ' title=' + rTitle + ' curDept=' + rDept + ' rows=' + rRows);
  check('R1′ 复位回归：点「总部总览」后 curDept=null、标题 行无疆总部', tabClicked === true && rDept === null && rTitle === '行无疆总部', 'title=' + rTitle + ' curDept=' + rDept);
  check('R1′ 复位回归：总览表 14 行在 DOM', rRows === 14, 'rows=' + rRows);
  await shot(page, '14-reset');
} finally {
  await browser.close();
}

const failed = results.filter(r => !r.ok);
console.log('\n[v215] 通过 ' + (results.length - failed.length) + '/' + results.length + '；pageerror ' + pageErrors.length + '；console error ' + consoleErrors.length + '（benign 图层噪音 ' + benignConsole + '）');
if (pageErrors.length) console.log('pageerror：\n' + pageErrors.map(e => '  - ' + e).join('\n'));
if (consoleErrors.length) console.log('console error：\n' + consoleErrors.map(e => '  - ' + e).join('\n'));
process.exit(failed.length || pageErrors.length || consoleErrors.length ? 1 : 0);
