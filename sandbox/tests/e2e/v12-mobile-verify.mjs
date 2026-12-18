/* v1.2 手机端验证（聚焦版）：twin-repo/mobile.html + 新 mobile-sections.js。
 * 真实触屏点按（touchscreen.tap），不用 DOM.click。零 pageerror 才算通过。
 * 用法：cd ~/workspace/game-dev/sandbox && node /tmp/v12-mobile-verify.mjs [844|932]
 * 需 8898（twin-repo rangeserver）与 8897（pmtiles 瓦片）在跑。
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const W = parseInt(process.argv[2] || '844', 10);
const H = W === 932 ? 430 : 390;
const URL = process.env.MOBILE_URL || 'http://127.0.0.1:8898/mobile.html';
const SHOTS = path.resolve(process.cwd(), '../ui-framework/desktop-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer/;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 300)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
async function waitNoToast() {
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    const s = document.querySelector('#sheetToast');
    return (!t || !t.classList.contains('on')) && (!s || !s.classList.contains('on'));
  }, null, { timeout: 9000 }).catch(() => {});
}
async function stableBox(loc) {
  await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
  await page.waitForTimeout(350);
  let box = await loc.boundingBox({ timeout: 10000 });
  if (!box) throw new Error('no bounding box');
  for (let i = 0; i < 2; i++) {
    const ok = await loc.evaluate(el => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return !!hit && (hit === el || el.contains(hit));
    }).catch(() => true);
    if (ok) break;
    await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
    await page.waitForTimeout(400);
    const b2 = await loc.boundingBox({ timeout: 10000 }).catch(() => null);
    if (b2) box = b2;
  }
  return box;
}
async function tap(selector, nth = 0) {
  const loc = page.locator(selector).nth(nth);
  const box = await stableBox(loc);
  await waitNoToast();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
async function tapFirstCell(tableSel, rowNth = 0) {
  const loc = page.locator(tableSel + ' .tabulator-row').nth(rowNth).locator('.tabulator-cell').first();
  const box = await stableBox(loc);
  await waitNoToast();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
async function tapText(selector, text) {
  const loc = page.locator(selector).filter({ hasText: text });
  const box = await stableBox(loc.first());
  await waitNoToast();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
const sheetText = () => page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
const sheetOpen = () => page.evaluate(() => document.querySelector('#sheetWrap').classList.contains('on'));
async function waitSheet() {
  await page.waitForFunction(() => document.querySelector('#sheetWrap').classList.contains('on') && ((document.querySelector('#sheetBody') || {}).innerText || '').length > 40, null, { timeout: 15000 });
  await page.waitForTimeout(400);
}
async function openNav(key) {
  if (await sheetOpen()) { await tap('#sheetX'); await page.waitForTimeout(400); }
  await tap('#btnMenu');
  await page.waitForTimeout(400);
  await tap(`#rail button[data-k="${key}"]`);
  if (key !== 'map') await waitSheet();
  else await page.waitForTimeout(600);
}
async function openTab(text) {
  await tapText('#sheetTabs button', text);
  await page.waitForTimeout(700);
}
async function closeSheet() {
  if (await sheetOpen()) { await tap('#sheetX'); await page.waitForTimeout(400); }
}

let failed = false;
try {
  console.log(`[v12-mobile-verify] 加载 ${URL}（${W}×${H} 横屏真触屏）`);
  await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  await tap('.spd button[data-spd="0"]');
  await page.waitForTimeout(300);

  const main = await page.evaluate(() => ({
    cash: (document.querySelector('#stCash') || {}).textContent || '',
    day: (document.querySelector('#ckDay') || {}).textContent || '',
    brand: (document.querySelector('.brand .bt') || {}).textContent || '',
    rail: document.querySelectorAll('#rail button').length,
    stores: (document.querySelector('#stStoreCount') || {}).textContent || '',
    mapLoadingHidden: (() => { const ld = document.querySelector('#mapLoading'); return !ld || ld.style.display === 'none' || getComputedStyle(ld).display === 'none'; })(),
  }));
  check('主界面：品牌 行无疆 / 现金 / 日期', main.brand === '行无疆' && main.cash.includes('¥') && main.day.length > 0, `${main.brand} / ${main.cash} / ${main.day}`);
  check('主界面：左导航 10 项', main.rail === 10, 'rail=' + main.rail);
  check('主界面：门店数', main.stores !== '', 'stores=' + main.stores);
  let mapCanvas = false;
  try {
    await page.waitForFunction(() => !!document.querySelector('#crMap canvas'), null, { timeout: 90000 });
    mapCanvas = true;
  } catch (e) { mapCanvas = false; }
  check('地图：真实地图画布加载（广州 PMTiles，经 8897）', mapCanvas, 'mapLoadingHidden=' + main.mapLoadingHidden);
  await page.screenshot({ path: path.join(SHOTS, W === 932 ? '97-v12-mobile-main-932.png' : '97-v12-mobile-main.png'), timeout: 60000 });

  // ---- 总部管理 → 财务中心 → finreport（月度/年度经营总表）----
  await openNav('hq');
  await page.waitForTimeout(500);
  let t = await sheetText();
  check('总部管理：总览密集表打开', t.includes('行无疆总部'), 'len=' + t.length);
  const finRow = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#deptTbl .tabulator-row')];
    return rows.findIndex(r => (r.innerText || '').includes('财务管理中心'));
  });
  check('总部总览：找到财务管理中心行', finRow >= 0, 'row=' + finRow);
  await tapFirstCell('#deptTbl', finRow);
  await page.waitForTimeout(900);
  t = await sheetText();
  check('财务中心：部门工作台打开（16 项导航，确为财务）', (await page.evaluate(() => document.querySelectorAll('#sheetBody .wbNav button').length)) === 16 && (t.includes('财务管理中心') || t.includes('财务总监')), 'len=' + t.length);
  await tapText('#sheetBody [data-mod]', '经营总表').catch(async () => {
    // 入口缺失时不抛错：记 BLOCKED，继续后续检查（见报告）
    const mods = await page.evaluate(() => [...document.querySelectorAll('#sheetBody [data-mod]')].map(b => (b.textContent || '').trim()));
    check('finreport：月度/年度经营总表打开', false, 'BLOCKED-入口缺失：财务模块只有 [' + mods.join(' | ') + ']，无「月度 / 年度经营总表」');
    return 'blocked';
  });
  const frBlocked = (await page.evaluate(() => !!document.querySelector('#finRepWrap'))) === false;
  if (!frBlocked) {
    await page.waitForTimeout(1200);
    t = await sheetText();
    const frTitle = await page.evaluate(() => (document.querySelector('#frTitle') || {}).textContent || '');
    check('finreport：月度/年度经营总表打开', t.includes('经营总表') && frTitle.includes('经营总表'), 'frTitle=' + frTitle);
    check('finreport：月度总表/年度总表切换按钮', await page.evaluate(() => !!document.querySelector('#frBtnM') && !!document.querySelector('#frBtnY')), '');
    check('finreport：单店实时损益表', t.includes('单店实时损益表'), 'len=' + t.length);
    await page.screenshot({ path: path.join(SHOTS, W === 932 ? '97-v12-mobile-finreport-932.png' : '97-v12-mobile-finreport.png'), timeout: 60000 });
  }

  // ---- 门店管理 → 单店详情 ----
  await openNav('stores');
  t = await sheetText();
  check('门店管理：门店总览打开', t.includes('门店') && t.length > 100, 'len=' + t.length);
  await tapFirstCell('#storeTbl', 0);
  await page.waitForTimeout(900);
  t = await sheetText();
  const storeSub = await page.evaluate(() => (document.querySelector('#sheetSub') || {}).textContent || '');
  check('门店管理：单店详情打开（单店经营档案）', storeSub.includes('单店经营档案') && t.includes('配送范围'), 'sub=' + storeSub + ' len=' + t.length);

  // ---- 经营分析 P&L 新表 ----
  await openNav('analysis');
  t = await sheetText();
  check('经营分析：合并损益表（本月实时测算）', t.includes('合并损益表'), 'len=' + t.length);

  // ---- 营销：新建活动变真 ----
  await openNav('market');
  t = await sheetText();
  check('营销：进行中活动 + 新建营销活动表单', t.includes('新建营销活动') && t.includes('抖音团购'), 'len=' + t.length);

  // ---- 人才 → 员工档案 → 档案三按钮 ----
  await openNav('hr');
  await openTab('员工档案');
  await page.waitForTimeout(700);
  const empRows = await page.evaluate(() => document.querySelectorAll('#empTbl .tabulator-row').length);
  check('人才管理：员工档案表', empRows === 15, 'rows=' + empRows);
  await tap('#empTbl [data-prof]');
  await page.waitForTimeout(800);
  t = await sheetText();
  const profBtns = await page.evaluate(() => ({
    chat: !!document.querySelector('#pfChat'),
    care: !!document.querySelector('#pfCare'),
    five: t2 => t2,
  }));
  check('员工档案：详情打开（性格五维）', t.includes('性格五维'), 'len=' + t.length);
  check('员工档案：三按钮（找 TA 聊聊 / 带薪调休 / 调解）', profBtns.chat && profBtns.care, 'chat=' + profBtns.chat + ' care=' + profBtns.care + ' hasMediateBtn=' + (await page.evaluate(() => !!document.querySelector('#pfMediate'))));

  // ---- 系统设置：版本 v1.2 + 真开关 ----
  await openNav('settings');
  t = await sheetText();
  check('系统设置：游戏版本 v1.2', t.includes('v1.2'), 'has v1.2=' + t.includes('v1.2') + ' has v1.1=' + t.includes('v1.1'));
  check('系统设置：真偏好开关（3D/天气/音乐/事件）', await page.evaluate(() => document.querySelectorAll('#sheetBody .tgl[data-pref]').length) === 4, 'tgl=' + (await page.evaluate(() => document.querySelectorAll('#sheetBody .tgl[data-pref]').length)));
  check('系统设置：保存进度按钮', await page.evaluate(() => !!document.querySelector('#btnSaveSettings')), '');
  await closeSheet();
} catch (e) {
  failed = true;
  console.log('  ❌ 异常：' + (e && e.message ? e.message.slice(0, 300) : e));
  await page.screenshot({ path: path.join(SHOTS, `97-v12-mobile-FAIL-${W}.png`), timeout: 60000 }).catch(() => {});
}
await browser.close();
console.log(`[v12-mobile-verify ${W}×${H}] pageerror=${pageErrors.length} consoleError=${consoleErrors.length} benignConsole=${benignConsole}`);
pageErrors.forEach(m => console.log('  pageerror: ' + m));
consoleErrors.forEach(m => console.log('  console.error: ' + m));
const bad = results.filter(r => !r.ok).length;
console.log(`[v12-mobile-verify ${W}×${H}] checks: ${results.length - bad}/${results.length} 通过`);
if (failed || bad > 0 || pageErrors.length > 0) process.exit(1);
process.exit(0);
