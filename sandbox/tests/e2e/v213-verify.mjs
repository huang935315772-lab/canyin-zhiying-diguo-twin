/* v2.13 浏览器实测：跑 twin-repo/twin.html（8899），验版本、深链直达、全链路、
 * #deptTbl 正向、ceohub 已知问题复核。
 * 用法：先起服务 node rangeserver.mjs ~/workspace/twin-repo 8899，
 * 再 node tests/e2e/v213-verify.mjs（在 sandbox 目录下执行）。
 * 全程零 pageerror、零 console error（除已知 cityreal 图层噪音 winlights/mallglow/cars-glow）才算通过。
 *
 * 交棒说明（集成组注意）：
 * - 本脚本只能在集成拼版之后跑：它断言 twin.html 里的 TWIN_GAME_VERSION === 'v2.13'、
 *   设置页 v2.13、toast · v2.13，以及拼入 twin 的 wb.js targetSp / hq.js openWorkbenchMod
 *   改动。拼版前跑必然在版本门处失败，那是预期行为，不是脚本问题。
 * - 拼版前只能做加载检查：node --check 语法通过 + 对 v2.12 twin 跑一遍确认脚本能
 *   正常加载、执行到版本门并按预期失败（测试组已做，见 v213 验收报告）。
 * - ceohub 检查（第 5 段）是「复现成功即预期」的只记录断言：本批不修 ceohub，
 *   落点仍为总部总览时该项记为 KNOWN-ISSUE 通过；若它忽然落点正确（有人顺手修了），
 *   该项报红且脚本 exit 1——说明有计划外改动进了 twin，须停下排查，不得放行。
 * - 全链路种子：先走 rivalWatchSite / _rivalDishStep 真实函数，闸门不过时才按
 *   rivals.js 的记录形状直接写 st.siteWatch / st.dishActive（只验 UI 接线，
 *   与 v211-verify 的 poachSim 种子回落同款做法）；seed 报告会打印走了哪条路。
 * - Playwright 用全新临时 profile，localStorage 从空开始；种子只改内存，不影响用户真实存档。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8899/twin.html';
const SHOT_DIR = '/home/hatch/workspace/game-dev/v213-verify';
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
  const p = `${SHOT_DIR}/v213-verify-${tag}.png`;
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
/* 工作台左侧导航激活态：返回 { nav0: bool, nav3: bool } */
async function wbNavState(page) {
  return await page.evaluate(() => {
    const b0 = document.querySelector('#sheetBody [data-wb="0"]');
    const b3 = document.querySelector('#sheetBody [data-wb="3"]');
    return {
      nav0: !!(b0 && b0.classList.contains('on')),
      nav3: !!(b3 && b3.classList.contains('on')),
      wbNav: (typeof wbNav === 'number' ? wbNav : null),
      wbMod: (typeof wbMod === 'number' ? wbMod : null),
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

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 300)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});

try {
  console.log('[v213] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  check('顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));
  check('版本 TWIN_GAME_VERSION = v2.13', await page.evaluate(() => window.TWIN_GAME_VERSION === 'v2.13'), await page.evaluate(() => String(window.TWIN_GAME_VERSION)));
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
  check('设置页游戏版本显示 v2.13', verRow === 'v2.13', verRow);
  const saveClicked = await page.evaluate(() => { const b = document.querySelector('#btnSaveSettings'); if (!b) return false; b.click(); return true; });
  await page.waitForTimeout(1200);
  const toastTxt = await page.evaluate(() => (document.querySelector('#sheetToast') || {}).textContent || '');
  check('手动保存 toast 含 · v2.13', toastTxt.includes('· v2.13'), 'saveClicked=' + saveClicked + ' toast=' + toastTxt);
  await shot(page, '02-settings-save');

  // —— openWorkbenchMod 直达（page.evaluate 内调，与 v211-verify 同款）——
  const wbMod = await page.evaluate(() => {
    try {
      if (typeof openWorkbenchMod !== 'function') return 'no-fn';
      const bad = openWorkbenchMod('nope', 'expops');
      const okExp = openWorkbenchMod('exp', 'expops');
      return { bad, okExp };
    } catch (e) { return 'err:' + e.message; }
  });
  await page.waitForTimeout(1500);
  const expTitle = await sheetTitle(page);
  const expTxt = await sheetBodyText(page);
  console.log('     openWorkbenchMod(exp)：' + JSON.stringify(wbMod) + ' title=' + expTitle);
  check('openWorkbenchMod 非法返回 false、合法跳选址评估', wbMod && wbMod.bad === false && wbMod.okExp === true, JSON.stringify(wbMod));
  check('选址直达：标题 拓展建设中心', expTitle === '拓展建设中心', expTitle);
  check('选址直达：#sheetBody 含 选址评估与工程督办', expTxt.includes('选址评估与工程督办'), expTxt.slice(0, 120).replace(/\n/g, ' '));
  await shot(page, '03-expops');

  const wbDish = await page.evaluate(() => {
    try {
      const ok = openWorkbenchMod('ops', 'dishes');
      return { ok };
    } catch (e) { return 'err:' + e.message; }
  });
  await page.waitForTimeout(1500);
  const dishTitle = await sheetTitle(page);
  const dishTxt = await sheetBodyText(page);
  const dishNav = await wbNavState(page);
  console.log('     openWorkbenchMod(ops,dishes)：' + JSON.stringify(wbDish) + ' title=' + dishTitle + ' nav=' + JSON.stringify(dishNav));
  check('菜品直达：openWorkbenchMod 返回 true', !!(wbDish && wbDish.ok === true), JSON.stringify(wbDish));
  check('菜品直达：标题 运营管理中心', dishTitle === '运营管理中心', dishTitle);
  check('菜品直达：#sheetBody 含 菜品研发', dishTxt.includes('菜品研发'), dishTxt.slice(0, 120).replace(/\n/g, ' '));
  check('菜品直达：左侧导航激活 部门工作台（不是部门预算）', dishNav.nav0 === true && dishNav.nav3 === false && dishNav.wbNav === 0 && dishNav.wbMod === 3, JSON.stringify(dishNav));
  await shot(page, '04-dishes');

  // —— 全链路：强制 rivals 状态，点情报页真实按钮 ——
  // 注意：第 214 天未到抢点/新菜解锁日（unlock.site=251、unlock.dish=244），测试内把
  // 解锁日临时拨到今天；先走 rivalWatchSite / _rivalDishStep 真实函数，闸门不过时
  // 按 rivals.js 记录形状直接写 state（只验 UI 接线，函数逻辑由单元测试覆盖）。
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
  await shot(page, '05-intel-seeded');

  check('全链路：点「去看菜品」真实按钮', await clickIntelBtn(page, '去看菜品'));
  await page.waitForTimeout(1500);
  const chainDishTitle = await sheetTitle(page);
  const chainDishTxt = await sheetBodyText(page);
  const chainDishNav = await wbNavState(page);
  check('全链路「去看菜品」：标题 运营管理中心、含 菜品研发、导航 部门工作台', chainDishTitle === '运营管理中心' && chainDishTxt.includes('菜品研发') && chainDishNav.nav0 === true && chainDishNav.nav3 === false, 'title=' + chainDishTitle + ' nav=' + JSON.stringify(chainDishNav));
  await shot(page, '06-chain-dishes');

  await page.evaluate(() => { if (typeof renderSection === 'function') renderSection('market', '竞品情报'); });
  await page.waitForTimeout(1500);
  check('全链路：点「去看选址」真实按钮', await clickIntelBtn(page, '去看选址'));
  await page.waitForTimeout(1500);
  const chainExpTitle = await sheetTitle(page);
  const chainExpTxt = await sheetBodyText(page);
  check('全链路「去看选址」：标题 拓展建设中心、含 选址评估与工程督办', chainExpTitle === '拓展建设中心' && chainExpTxt.includes('选址评估与工程督办'), 'title=' + chainExpTitle);
  await shot(page, '07-chain-expops');

  // —— #deptTbl 正向验证（v213-scope §3.3 收尾）：总部总览行点击进部门工作台 ——
  check('进总部管理', await clickRail(page, 'hq'));
  /* Tabulator 行用 Playwright 真实点击/可见性检查会卡在动作检查上（虚拟 DOM 重渲染），
   * 按 twin-smoke.mjs 既定做法：waitForFunction 等行数 > 0，再用 DOM click 走委托监听。 */
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  const deptClicked = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#deptTbl .tabulator-row')];
    const r = rows.find(x => (x.textContent || '').includes('运营管理中心'));
    if (!r) return 'no-row';
    r.click(); return 'clicked';
  });
  await page.waitForTimeout(1500);
  const tblTitle = await sheetTitle(page);
  const tblTxt = await sheetBodyText(page);
  const tblNav = await wbNavState(page);
  console.log('     #deptTbl 点击：' + deptClicked + ' title=' + tblTitle);
  check('#deptTbl 行点击：点 运营管理中心 行进工作台', deptClicked === 'clicked' && tblTitle === '运营管理中心', deptClicked + ' title=' + tblTitle);
  check('#deptTbl 行点击：导航 部门工作台、首模块 门店经营诊断系统', tblNav.nav0 === true && tblNav.wbMod === 0 && tblTxt.includes('门店经营诊断系统'), 'nav=' + JSON.stringify(tblNav));
  await shot(page, '08-depttbl');

  // —— ceohub 已知问题复核（只记录、不设通过门；复现成功即预期）——
  // 复现步骤（v213-scope §3.4）：总部总览 → CEO 办公室行 → ceohub 模块 →
  // 点「14 大中心执行力透视」表里 运营管理中心 行。预期（本批未修）：落点仍为
  // 总部总览（标题 行无疆总部、副标题 14 大中心）。若落点正确，说明有计划外
  // 改动进了 twin，本项报红、脚本 exit 1，须停下排查。
  await page.evaluate(() => { const b = document.querySelector('#bkHub'); if (b) b.click(); });
  await page.waitForTimeout(1500);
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
  const hasCeoTable = await page.evaluate(() => !!document.querySelector('[data-ceo-dp]'));
  console.log('     ceohub 入口：' + ceoClicked + ' title=' + ceoTitle + ' hasCeoTable=' + hasCeoTable);
  check('ceohub 复核：进 CEO 办公室工作台、透视表在 DOM', ceoClicked === 'clicked' && ceoTitle === 'CEO 办公室' && hasCeoTable === true, ceoClicked + ' title=' + ceoTitle + ' hasTable=' + hasCeoTable);
  const ceoRowClicked = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-ceo-dp]')];
    const r = rows.find(x => x.dataset.ceoDp === 'ops');
    if (!r) return 'no-row';
    r.click(); return 'clicked-ops';
  });
  await page.waitForTimeout(1500);
  const afterTitle = await sheetTitle(page);
  const afterSub = await sheetSub(page);
  console.log('     ceohub 行点击：' + ceoRowClicked + ' title=' + afterTitle + ' sub=' + afterSub);
  await shot(page, '09-ceohub-known-issue');
  const stillBroken = ceoRowClicked === 'clicked-ops' && afterTitle === '行无疆总部' && afterSub.includes('14 大中心');
  const unexpectedlyFixed = ceoRowClicked === 'clicked-ops' && afterTitle === '运营管理中心';
  check('KNOWN-ISSUE ceohub-deeplink：点透视表行后落点仍为总部总览（本批未修，复现成功即预期）', stillBroken, 'title=' + afterTitle + ' sub=' + afterSub + (unexpectedlyFixed ? ' —— UNPLANNED CHANGE：ceohub 深链忽然通了，须停下排查计划外改动' : ''));
} finally {
  await browser.close();
}

const failed = results.filter(r => !r.ok);
console.log('\n[v213] 通过 ' + (results.length - failed.length) + '/' + results.length + '；pageerror ' + pageErrors.length + '；console error ' + consoleErrors.length + '（benign 图层噪音 ' + benignConsole + '）');
if (pageErrors.length) console.log('pageerror：\n' + pageErrors.map(e => '  - ' + e).join('\n'));
if (consoleErrors.length) console.log('console error：\n' + consoleErrors.map(e => '  - ' + e).join('\n'));
process.exit(failed.length || pageErrors.length || consoleErrors.length ? 1 : 0);
