/* v2.2 浏览器实测：跑 twin-repo/twin.html（8899），验版本、地图、菜品研发入口、危机入口。
 * 用法：先起服务 node rangeserver.mjs ~/workspace/twin-repo 8899（8897 pmtiles 已有 test-all 在跑），再 node /tmp/v22-verify.mjs
 * 全程零 pageerror、零 console error（除已知 benign winlights/mallglow/cars-glow 噪音）才算通过。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8899/twin.html';
const SHOT_DIR = '/home/hatch/workspace/game-dev/sandbox/tests/e2e';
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
  const p = `${SHOT_DIR}/v22-verify-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(() => {});
  console.log('     截图：' + p);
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
  console.log('[v22] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  check('顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));
  check('版本为 v2.2', await page.evaluate(() => window.TWIN_GAME_VERSION === 'v2.2'), await page.evaluate(() => String(window.TWIN_GAME_VERSION)));
  check('地图画布已挂载', await page.evaluate(() => !!document.querySelector('#center canvas') || (window.CITYREAL && !!document.querySelector('.maplibregl-canvas'))));
  check('CRISIS_READY', await page.evaluate(() => window.CRISIS_READY === true));
  check('DISH_READY', await page.evaluate(() => window.DISH_READY === true));
  await shot(page, '01-map');

  // —— 菜品研发入口：总部管理 → 运营管理中心工作台 → 菜品研发 ——
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await page.waitForTimeout(3000);
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const opsClicked = await page.evaluate(() => {
    const row = [...document.querySelectorAll('#deptTbl .tabulator-row')].find(r => r.textContent.includes('运营管理中心'));
    if (!row) return false; row.click(); return true;
  });
  check('总部总览：点进运营管理中心工作台', opsClicked);
  await page.waitForTimeout(1500);
  const dishClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody button')].find(x => x.textContent.trim() === '菜品研发');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1200);
  const dishBody = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  check('菜品研发模块打开：六块齐全', dishClicked && dishBody.includes('想个新菜') && dishBody.includes('选题池') && dishBody.includes('对手在卖') && dishBody.includes('在研与试卖') && dishBody.includes('菜品库') && dishBody.includes('研发组'), dishClicked ? dishBody.slice(0, 120).replace(/\n/g, ' / ') : '未找到「菜品研发」按钮');
  await shot(page, '02-dish-workbench');

  // 真实点击立项：填菜名 → 点「立项做这道菜」
  // 注意：GAME 是顶层 const，不挂 window，evaluate 里须用裸 GAME（window.GAME 恒 undefined）
  const before = await page.evaluate(() => { try { const st = dishState(); return st.library.length; } catch (e) { return -1; } });
  await page.evaluate(() => {
    const inp = document.querySelector('[data-dui-field="name"]');
    inp.value = '酸汤鱼片';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.evaluate(() => {
    const b = document.querySelector('[data-dish-act="start-research"]');
    if (b) b.click();
  });
  await page.waitForTimeout(1200);
  const after = await page.evaluate(() => {
    const st = dishState();
    return { n: st.library.length, last: st.library.length ? st.library[st.library.length - 1].name : '' };
  });
  check('菜品研发：真实点击立项成功', after.n === before + 1 && after.last === '酸汤鱼片', `立项前 ${before} 道 → 立项后 ${after.n} 道，末道：${after.last}`);
  await shot(page, '03-dish-created');

  // —— 危机入口：先造一个苗头，再验顶栏横条 / 门店状态条 ——
  await page.evaluate(() => { GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '后厨卫生被拍' }); GAME.mut.time.advanceDays(1); });
  await page.waitForTimeout(1500);
  const topAlert = await page.evaluate(() => {
    const el = document.querySelector('#crisisTopAlert');
    return el ? el.innerText : '';
  });
  check('顶栏危机横条出现（含去处理）', topAlert.includes('去处理') && topAlert.length > 5, topAlert.slice(0, 120));
  await shot(page, '04-top-alert');

  // 审计风控中心常驻总览
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await page.waitForTimeout(2500);
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const audClicked = await page.evaluate(() => {
    const row = [...document.querySelectorAll('#deptTbl .tabulator-row')].find(r => r.textContent.includes('审计风控中心'));
    if (!row) return false; row.click(); return true;
  });
  await page.waitForTimeout(1500);
  const audBody = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  check('审计风控中心：常驻总览「最近的风险与处置记录」可见', audClicked && audBody.includes('最近的风险与处置记录'), audClicked ? '' : '未找到审计风控中心行');
  check('审计风控中心：待处置条在总览上方', audBody.indexOf('待处置') !== -1 && audBody.indexOf('待处置') < audBody.indexOf('最近的风险与处置记录'));
  await shot(page, '05-audit-overview');

  // 门店详情危机状态条（1 号店有苗头）
  await page.evaluate(() => {
    const s = GAME.sel.storeById(1);
    renderSection('stores', '单店详情', s);
  });
  await page.waitForTimeout(1500);
  const sdBody = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  check('门店详情：1 号店危机状态条出现', sdBody.includes('去处理') || sdBody.includes('苗头') || sdBody.includes('留意'), sdBody.slice(0, 150).replace(/\n/g, ' / '));
  await shot(page, '06-store-crisis-bar');

  // XRISK 直达：跨部门系统 → 企业风险预警中心 → 点危机条目的「处理」应切到处置详情
  await page.evaluate(() => {
    openSheet('hq', '总部管理');
    renderSection('hq', '跨部门系统');
  });
  await page.waitForTimeout(1200);
  const riskOpened = await page.evaluate(() => {
    const b = document.querySelector('[data-sys="risk"]');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1200);
  const xrisk = await page.evaluate(() => {
    const B = document.querySelector('#sheetBody');
    return { n: B.querySelectorAll('[data-wx]').length, hasCrisis: B.innerText.includes('后厨卫生') };
  });
  check('风险中心：苗头条目在列', riskOpened && xrisk.hasCrisis, JSON.stringify(xrisk));
  const detailOpened = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#sheetBody [data-wx]')];
    const B = document.querySelector('#sheetBody');
    const idx = [...B.querySelectorAll('tr')].findIndex(tr => tr.textContent.includes('后厨卫生'));
    if (idx < 0) return false;
    const btn = B.querySelectorAll('tr')[idx].querySelector('[data-wx]');
    if (!btn) return false; btn.click(); return true;
  });
  await page.waitForTimeout(1200);
  const detailBody = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  check('XRISK：点危机条目直达处置详情', detailOpened && detailBody.includes('危机处置'), detailBody.slice(0, 120).replace(/\n/g, ' / '));
  await shot(page, '07-xrisk-detail');

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 3).join(' | ') : '');
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 3).join(' | ') : (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 实测执行异常：' + e.message.slice(0, 300));
  await shot(page, 'exception');
  results.push({ name: '实测执行异常', ok: false });
} finally {
  await browser.close();
}

const passed = results.filter(r => r.ok).length;
console.log(`[v22] ${passed}/${results.length} 通过`);
if (passed !== results.length) { console.log('[v22] 失败：请看上方 ❌ 项与截图'); process.exit(1); }
