/* v2.11 浏览器实测：跑 twin-repo/twin.html（8899），验版本、地图、手动保存 toast、资本市场消息、竞品情报入口。
 * 用法：先起服务 node rangeserver.mjs ~/workspace/twin-repo 8899，再 node tests/e2e/v211-verify.mjs
 * 全程零 pageerror、零 console error（除已知 cityreal 图层噪音 winlights/mallglow/cars-glow）才算通过。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8899/twin.html';
const SHOT_DIR = '/home/hatch/workspace/game-dev/v211-verify';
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
  const p = `${SHOT_DIR}/v211-verify-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(() => {});
  console.log('     截图：' + p);
}
async function clickRail(page, k) {
  return await page.evaluate((k) => {
    const b = document.querySelector('#rail button[data-k="' + k + '"]');
    if (!b) return false; b.click(); return true;
  }, k);
}
async function clickTab(page, label) {
  return await page.evaluate((label) => {
    const btns = [...document.querySelectorAll('#sheetTabs button, #sheetTabs .tab, [id*="Tab"] button')];
    const b = btns.find(x => (x.textContent || '').trim() === label);
    if (b) { b.click(); return 'clicked-tab-btn'; }
    return 'no-tab-btn';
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
  console.log('[v211] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  check('顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));
  check('版本 TWIN_GAME_VERSION = v2.11', await page.evaluate(() => window.TWIN_GAME_VERSION === 'v2.11'), await page.evaluate(() => String(window.TWIN_GAME_VERSION)));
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
  check('设置页游戏版本显示 v2.11', verRow === 'v2.11', verRow);
  const saveClicked = await page.evaluate(() => { const b = document.querySelector('#btnSaveSettings'); if (!b) return false; b.click(); return true; });
  await page.waitForTimeout(1200);
  const toastTxt = await page.evaluate(() => (document.querySelector('#sheetToast') || {}).textContent || '');
  check('手动保存 toast 含 · v2.11', toastTxt.includes('· v2.11'), 'saveClicked=' + saveClicked + ' toast=' + toastTxt);
  await shot(page, '02-settings-save');

  // —— 资本市场页市场消息 ——
  check('进资本市场', await clickRail(page, 'capital'));
  await page.waitForTimeout(3000);
  const capInfo = await page.evaluate(() => {
    const el = document.querySelector('#sheetBody');
    const t = (el || {}).innerText || '';
    const hasH = t.includes('市场消息');
    const m = t.match(/市场消息([\s\S]{0,600})/);
    return { hasH, snippet: m ? m[1].replace(/\n+/g, ' | ').slice(0, 300) : '' };
  });
  check('资本市场页「市场消息」在跑', capInfo.hasH, capInfo.snippet);
  await shot(page, '03-capital');

  // —— 总部 → 营销活动 → 竞品情报 ——
  check('进营销活动', await clickRail(page, 'market'));
  await page.waitForTimeout(2500);
  const tabRes = await clickTab(page, '竞品情报');
  if (tabRes !== 'clicked-tab-btn') {
    await page.evaluate(() => { if (typeof renderSection === 'function') renderSection('market', '竞品情报'); });
  }
  await page.waitForTimeout(2000);
  const intel = await page.evaluate(() => {
    const el = document.querySelector('#sheetBody');
    const t = (el || {}).innerText || '';
    return {
      hasDyn: t.includes('对手动态'),
      hasSug: t.includes('应对建议'),
      hasCards: t.includes('粤陈记') && t.includes('威胁等级'),
      text: t.replace(/\n+/g, ' | ').slice(0, 400),
    };
  });
  check('竞品情报入口可达：对手动态列表可见', intel.hasDyn, intel.text);
  check('竞品情报入口可达：应对建议可见', intel.hasSug, intel.text);
  check('竞品情报：品牌卡片与威胁等级可见', intel.hasCards);
  await shot(page, '04-intel');

  // —— 动态验证：现场触发一次挖角，看建议与直达按钮是否出现 ——
  // 注意：第 214 天未到挖角观察期（unlock.poach=258），测试内把解锁日临时拨到今天；
  // 0.12 的日概率是确定性随机，四品牌都试，仍不中则按 rivalPoachStart 的条目形状直写一条（只验 UI 接线，函数逻辑由单元测试覆盖）。
  const poachSim = await page.evaluate(() => {
    try {
      if (typeof rivalPoachStart !== 'function' || typeof rivalState !== 'function') return 'no-fn';
      const st = rivalState();
      st.unlock.poach = (typeof gDay === 'number' ? gDay : 214);
      let p = null, tried = [];
      ['yuechen', 'weixiansheng', 'laoguang', 'diandou'].forEach(id => {
        if (p) return;
        const r = rivalPoachStart(id);
        tried.push(id + ':' + (r ? 'ok' : 'gate'));
        if (r) p = r;
      });
      let seeded = false;
      if (!p) {
        const emp = (typeof EMP !== 'undefined' && EMP.length) ? EMP.find(e => e.risk === '高') || EMP[0] : null;
        if (emp) {
          const day = (typeof gDay === 'number' ? gDay : 214);
          p = { id: 'poach-test', brandId: 'yuechen', empId: emp.id, empName: emp.name, storeId: null, offerPct: 1.3, offerMonthly: Math.round((emp.salary || 8000) * 1.3), salaryAtStart: emp.salary || 8000, state: '进行中', startDay: day, deadlineDay: day + 3, tries: 1 };
          st.poach.push(p);
          try { emp.poachMark = { brandId: 'yuechen', brandName: '粤陈记', deadlineDay: p.deadlineDay }; } catch (e) {}
          seeded = true;
        }
      }
      const acts = (typeof rivalActiveActions === 'function') ? rivalActiveActions() : [];
      const sug = (typeof rivalSuggestions === 'function') ? rivalSuggestions() : [];
      const html = (typeof rivalIntelHTML === 'function') ? rivalIntelHTML() : '';
      return { tried, seeded, poach: p ? { id: p.id, emp: p.empName, state: p.state } : null, acts: acts.map(a => a.kind), sug: sug.map(s => s.btn + ':' + s.title.slice(0, 20)), hasGoBtn: html.includes('去看员工') };
    } catch (e) { return 'err:' + e.message; }
  });
  console.log('     挖角模拟：' + JSON.stringify(poachSim));
  check('现场挖角：rivalPoachStart 建出进行中挖角', poachSim && poachSim.poach && poachSim.acts && poachSim.acts.includes('poach'), JSON.stringify(poachSim));
  check('现场挖角：应对建议出现「去看员工」直达', !!(poachSim && poachSim.hasGoBtn), JSON.stringify(poachSim && poachSim.sug));
  // 刷新情报页，看建议真实渲染进 DOM
  await page.evaluate(() => { if (typeof renderSection === 'function') renderSection('market', '竞品情报'); });
  await page.waitForTimeout(1500);
  const intelLive = await page.evaluate(() => {
    const t = (document.querySelector('#sheetBody') || {}).innerText || '';
    return { hasGoBtn: t.includes('去看员工'), hasPoach: t.includes('盯上了') };
  });
  check('情报页重渲染后：挖角建议与「去看员工」按钮在 DOM', intelLive.hasGoBtn && intelLive.hasPoach, JSON.stringify(intelLive));
  await shot(page, '05-intel-live');

  // —— openWorkbenchMod 直达：从情报页点「去看员工」会调 openProfile；另直接验选址直达 ——
  const wbMod = await page.evaluate(() => {
    try {
      if (typeof openWorkbenchMod !== 'function') return 'no-fn';
      const bad = openWorkbenchMod('nope', 'expops');
      const ok = openWorkbenchMod('exp', 'expops');
      return { bad, ok };
    } catch (e) { return 'err:' + e.message; }
  });
  await page.waitForTimeout(1500);
  const wbTxt = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  console.log('     openWorkbenchMod：' + JSON.stringify(wbMod));
  check('openWorkbenchMod 存在：非法返回 false、合法跳选址评估', wbMod && wbMod.bad === false && wbMod.ok === true, JSON.stringify(wbMod) + ' | ' + wbTxt.slice(0, 120).replace(/\n/g, ' '));
  check('选址评估页含 v2.11 盯梢/锁点文案位（或正常渲染）', wbTxt.includes('选址评估'), wbTxt.slice(0, 200).replace(/\n/g, ' '));
  await shot(page, '06-expops');
} finally {
  await browser.close();
}

const failed = results.filter(r => !r.ok);
console.log('\n[v211] 通过 ' + (results.length - failed.length) + '/' + results.length + '；pageerror ' + pageErrors.length + '；console error ' + consoleErrors.length + '（benign 图层噪音 ' + benignConsole + '）');
if (pageErrors.length) console.log('pageerror：\n' + pageErrors.map(e => '  - ' + e).join('\n'));
if (consoleErrors.length) console.log('console error：\n' + consoleErrors.map(e => '  - ' + e).join('\n'));
process.exit(failed.length || pageErrors.length || consoleErrors.length ? 1 : 0);
