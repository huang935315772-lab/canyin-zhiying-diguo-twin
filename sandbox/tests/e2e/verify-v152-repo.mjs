/* v1.5.2 集成验收：股票页签重做 + toast 压制 + .tbl + 版本号。
 * 用量：node verify-v152.mjs（需 8898/8897 在跑）。只读验证 + 界面点按，不改游戏代码。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const SHOTS = '/home/hatch/workspace/game-dev/team-prep/v152/shots';
fs.mkdirSync(SHOTS, { recursive: true });
const R = { pc: { errors: [] }, mobile: { errors: [] } };
const ok = (c, k, v) => { R[c][k] = v; console.log(`[${c}] ${k}: ${JSON.stringify(v)}`); };

async function waitNoToast(page) {
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    return !t || !t.classList.contains('on');
  }, null, { timeout: 9000 }).catch(() => {});
}
// 搜索框输入：page.fill 在本机高负载下会卡在稳定性等待上超时（元素本身在位、可见、
// 节点稳定、中心点即输入框，见 diag-capsearch*.mjs；属 harness 侧问题非游戏 bug）。
// 先用真实键盘输入（最接近真人操作），失败再用 evaluate 设值 + input 事件兜底。
async function fillSearch(page, text) {
  try {
    await page.click('#capSearch', { timeout: 15000 });
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type(text, { delay: 30 });
    return 'keyboard';
  } catch (e) {
    await page.evaluate(t => {
      const el = document.querySelector('#capSearch');
      el.value = t;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, text);
    return 'evaluate-fallback';
  }
}
async function tap(page, loc) {
  await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
  await page.waitForTimeout(300);
  const box = await loc.boundingBox({ timeout: 10000 });
  if (!box) throw new Error('no bounding box for locator');
  await waitNoToast(page);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
async function openCapitalPC(page) {
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button, a, [role=button]')];
    const b = btns.find(x => x.textContent.trim() === '资本市场');
    if (b) b.click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const b = document.querySelector('[data-captab="stocks"]'); if (b) b.click(); });
  await page.waitForTimeout(1200);
}
function stocksProbe() {
  const q = s => document.querySelector(s);
  const qa = s => [...document.querySelectorAll(s)];
  const out = {};
  out.headers = qa('#capBody table.tbl.cap-stocks tr:first-child th').map(th => th.textContent.trim());
  out.rowCount = qa('#capBody table.tbl.cap-stocks tr[data-capsym]').length;
  out.firstRow = qa('#capBody table.tbl.cap-stocks tr[data-capsym] td').slice(0, 9).map(td => td.textContent.trim());
  const idx = qa('#capBody .kpiRow .kpiS').map(c => c.textContent.replace(/\s+/g, ' ').trim());
  out.indexCards = idx;
  out.indexCount = idx.length;
  out.searchPresent = !!q('#capSearch');
  out.searchPlaceholder = q('#capSearch') ? q('#capSearch').placeholder : null;
  out.klinePresent = !!q('#capKline');
  out.periodBtns = qa('[data-capkperiod]').map(b => b.textContent.trim());
  const th = qa('#capBody table.tbl.cap-stocks tr:first-child th')[0];
  const td = qa('#capBody table.tbl.cap-stocks tr[data-capsym] td')[0];
  if (th && td) {
    const s1 = getComputedStyle(th), s2 = getComputedStyle(td);
    out.thStyle = { padding: s1.padding, textAlign: s1.textAlign, whiteSpace: s1.whiteSpace };
    out.tdStyle = { padding: s2.padding, textAlign: s2.textAlign, whiteSpace: s2.whiteSpace };
    out.firstNameRect = td.getBoundingClientRect().toJSON();
    out.firstNameText = td.textContent.trim();
  }
  const wrap = q('.cap-table-wrap');
  if (wrap) out.wrapScroll = { scrollWidth: wrap.scrollWidth, clientWidth: wrap.clientWidth, scrollLeft: wrap.scrollLeft, overflowX: getComputedStyle(wrap).overflowX };
  return out;
}

const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });

/* ---------- PC 1440x900：twin.html ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => R.pc.errors.push(e.message.slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') R.pc.errors.push('console: ' + m.text().slice(0, 200)); });
  await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page.waitForTimeout(2000);
  ok('pc', 'CAP_READY', await page.evaluate(() => window.CAP_READY));
  ok('pc', 'TWIN_GAME_VERSION', await page.evaluate(() => window.TWIN_GAME_VERSION));
  ok('pc', 'TWIN_SAVE_FORMAT', await page.evaluate(() => window.TWIN_SAVE_FORMAT));
  ok('pc', 'title', await page.title());
  await openCapitalPC(page);
  const probe1 = await page.evaluate(stocksProbe);
  ok('pc', 'headers9', probe1.headers);
  ok('pc', 'rowCount', probe1.rowCount);
  ok('pc', 'indexCards', probe1.indexCards);
  ok('pc', 'searchPresent', probe1.searchPresent);
  ok('pc', 'thTdStyle', { th: probe1.thStyle, td: probe1.tdStyle });
  // 搜索框深色样式（v1.5.2 代码组两处小改之一）：背景应为半透明深色而非白底
  ok('pc', 'searchStyle', await page.evaluate(() => { const i = document.querySelector('#capSearch'); if (!i) return null; const s = getComputedStyle(i); return { background: s.backgroundColor, color: s.color, border: s.borderColor }; }));
  // 搜索：603901 只剩 1 行；无结果文案；再搜名称
  ok('pc', 'searchFillMethod', await fillSearch(page, '603901'));
  await page.waitForTimeout(600);
  ok('pc', 'search603901_rows', await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length));
  await fillSearch(page, 'zzzz不存在');
  await page.waitForTimeout(600);
  ok('pc', 'searchNoResult', await page.evaluate(() => (document.querySelector('#capBody #capStockWrap') || {}).textContent.includes('没有找到')));
  await fillSearch(page, '');
  await page.waitForTimeout(600);
  ok('pc', 'searchCleared_rows', await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length));
  // 排序：点「涨跌幅」表头两次（默认已是降序，第一下变升序），取首行涨跌幅验证方向变化
  const chgBefore = await page.evaluate(() => document.querySelector('#capBody table.tbl.cap-stocks tr[data-capsym] td:nth-child(4)').textContent.trim());
  await page.evaluate(() => { const th = document.querySelector('#capBody th[data-capsort="chg"]'); if (th) th.click(); });
  await page.waitForTimeout(800);
  const chgAfter = await page.evaluate(() => document.querySelector('#capBody table.tbl.cap-stocks tr[data-capsym] td:nth-child(4)').textContent.trim());
  ok('pc', 'sortChg', { before: chgBefore, afterClick: chgAfter });
  // 点一行出 K 线 + 三档切换
  await page.evaluate(() => { const tr = document.querySelector('#capBody table.tbl.cap-stocks tr[data-capsym]'); if (tr) tr.click(); });
  await page.waitForTimeout(1200);
  const kl = await page.evaluate(() => {
    const k = document.querySelector('#capKline');
    return { present: !!k, canvas: !!document.querySelector('#capKline canvas'), h: k ? k.getBoundingClientRect().height : 0, btns: [...document.querySelectorAll('[data-capkperiod]')].map(b => b.textContent.trim()) };
  });
  ok('pc', 'kline', kl);
  for (const p of ['min5', 'intraday', 'daily']) {
    await page.evaluate(pp => { const b = document.querySelector('[data-capkperiod="' + pp + '"]'); if (b) b.click(); }, p);
    await page.waitForTimeout(900);
    const has = await page.evaluate(() => !!document.querySelector('#capKline canvas') || !!document.querySelector('#capKline table'));
    ok('pc', 'kline_' + p, has);
  }
  await page.screenshot({ path: SHOTS + '/v152-repo-pc-cap-stocks.png' });
  // toast 压制：弹层开着，等 50 秒（覆盖 20 秒首发 + 45 秒间隔两轮），每秒采样 #toast
  const evBefore = await page.evaluate(() => (window.EVENTS || []).length);
  const sheetOpen = await page.evaluate(() => document.querySelector('#sheetWrap').classList.contains('on'));
  let toastSeen = 0, samples = 0;
  for (let i = 0; i < 50; i++) {
    await page.waitForTimeout(1000);
    const on = await page.evaluate(() => { const t = document.querySelector('#toast'); return !!(t && t.classList.contains('on')); });
    samples++;
    if (on) toastSeen++;
  }
  const evAfter = await page.evaluate(() => (window.EVENTS || []).length);
  ok('pc', 'toastSuppressed', { sheetOpen, samples, toastSeenOnWhileSheetOpen: toastSeen, eventsBefore: evBefore, eventsAfter: evAfter, eventsGrew: evAfter > evBefore });
  // firePlanToast 顺延：弹层开着时调一次 → 2 秒内不弹；关弹层 → 15 秒内补弹
  await page.evaluate(() => { if (typeof firePlanToast === 'function') firePlanToast('🧪', '验收测试推送', '顺延验证'); });
  await page.waitForTimeout(2000);
  const deferHidden = await page.evaluate(() => { const t = document.querySelector('#toast'); return !(t && t.classList.contains('on')); });
  await page.evaluate(() => { const x = document.querySelector('#sheetX'); if (x) x.click(); else if (typeof closeSheet === 'function') closeSheet(); });
  await page.waitForTimeout(500);
  const sheetClosed = await page.evaluate(() => !document.querySelector('#sheetWrap').classList.contains('on'));
  let deferShown = false;
  for (let i = 0; i < 16; i++) {
    await page.waitForTimeout(1000);
    const on = await page.evaluate(() => { const t = document.querySelector('#toast'); return !!(t && t.classList.contains('on')) && (document.querySelector('#toastTx') || {}).textContent === '验收测试推送'; });
    if (on) { deferShown = true; break; }
  }
  ok('pc', 'firePlanToastDefer', { hiddenWhileSheetOpen: deferHidden, sheetClosed, shownWithin15sAfterClose: deferShown });
  await ctx.close();
}

/* ---------- 手机横屏 844x390：mobile.html ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => R.mobile.errors.push(e.message.slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') R.mobile.errors.push('console: ' + m.text().slice(0, 200)); });
  await page.goto('http://127.0.0.1:8898/mobile.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  ok('mobile', 'CAP_READY', await page.evaluate(() => window.CAP_READY));
  ok('mobile', 'TWIN_GAME_VERSION', await page.evaluate(() => window.TWIN_GAME_VERSION));
  ok('mobile', 'TWIN_SAVE_FORMAT', await page.evaluate(() => window.TWIN_SAVE_FORMAT));
  await tap(page, page.locator('.spd button[data-spd="0"]').first());
  await page.waitForTimeout(300);
  await tap(page, page.locator('#btnMenu'));
  await page.waitForTimeout(500);
  await tap(page, page.locator('#rail button[data-k="capital"]'));
  await page.waitForTimeout(1000);
  await tap(page, page.locator('[data-captab="stocks"]'));
  await page.waitForTimeout(1200);
  const probe = await page.evaluate(stocksProbe);
  ok('mobile', 'headers9', probe.headers);
  ok('mobile', 'rowCount', probe.rowCount);
  ok('mobile', 'indexCards', probe.indexCards);
  ok('mobile', 'firstName', { text: probe.firstNameText, rect: probe.firstNameRect });
  ok('mobile', 'wrapScroll', probe.wrapScroll);
  ok('mobile', 'searchStyle', await page.evaluate(() => { const i = document.querySelector('#capSearch'); if (!i) return null; const s = getComputedStyle(i); return { background: s.backgroundColor, color: s.color, border: s.borderColor }; }));
  // 横滑：把容器滚到底，看 scrollLeft 能否变大、首列是否仍可滚回
  const slide = await page.evaluate(() => {
    const w = document.querySelector('.cap-table-wrap');
    if (!w) return null;
    w.scrollLeft = 9999;
    const max = w.scrollLeft;
    w.scrollLeft = 0;
    return { maxScrollLeft: max, backToZero: w.scrollLeft === 0 };
  });
  ok('mobile', 'horizontalSlide', slide);
  // 搜索可用
  ok('pc', 'searchFillMethod', await fillSearch(page, '603901'));
  await page.waitForTimeout(600);
  ok('mobile', 'search603901_rows', await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length));
  await fillSearch(page, '');
  await page.waitForTimeout(600);
  // 点一行出 K 线
  await page.evaluate(() => { const tr = document.querySelector('#capBody table.tbl.cap-stocks tr[data-capsym]'); if (tr) tr.click(); });
  await page.waitForTimeout(1200);
  ok('mobile', 'kline', await page.evaluate(() => ({ present: !!document.querySelector('#capKline'), canvas: !!document.querySelector('#capKline canvas'), btns: [...document.querySelectorAll('[data-capkperiod]')].map(b => b.textContent.trim()) })));
  await page.screenshot({ path: SHOTS + '/v152-repo-mobile-cap-stocks.png' });
  await ctx.close();
}

await browser.close();
fs.writeFileSync('/home/hatch/workspace/game-dev/team-prep/v152/shots/verify-v152-repo.json', JSON.stringify(R, null, 2));
console.log('[verify] pageErrors pc=' + R.pc.errors.length + ' mobile=' + R.mobile.errors.length);
if (R.pc.errors.length || R.mobile.errors.length) console.log(JSON.stringify(R.pc.errors.concat(R.mobile.errors), null, 2));
console.log('[verify] 完成');
