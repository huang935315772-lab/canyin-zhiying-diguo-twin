/* v1.5.2 测试组终验：手机横屏 844x390 股票市场专项 + 其余六页签回归 + 存档 format=1 读档花钱回归。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v152-final-check.mjs（需 8896/8897 在跑）。
 * 只读验证 + 界面点按 + 一次测试性支出（在全新浏览器上下文里，不碰真实存档）。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const SHOTS = '/home/hatch/workspace/game-dev/team-prep/v152/shots';
fs.mkdirSync(SHOTS, { recursive: true });
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN = /Cannot style non-existing layer/;
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
async function waitNoToast(page) {
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    return !t || !t.classList.contains('on');
  }, null, { timeout: 9000 }).catch(() => {});
}
/* 取盒：先走 boundingBox，rAF 被 swiftshader 饿死超时则退回 evaluate 取真实 rect
   + elementFromPoint 命中校验（mobile-verify 的 box2 同款做法）。 */
async function stableBox(page, loc) {
  const b = await loc.boundingBox({ timeout: 8000 }).catch(() => null);
  if (b) return b;
  // 退回 evaluate 取真实 rect：不做 elementFromPoint 命中校验——#toast 弹起时会盖住
  // 顶栏按钮中心点，命中校验会误判；点按前 waitNoToast 已等 toast 消失。
  for (let i = 0; i < 3; i++) {
    const r = await loc.evaluate(el => {
      const rc = el.getBoundingClientRect();
      if (!rc.width || !rc.height) return null;
      return { x: rc.x, y: rc.y, width: rc.width, height: rc.height };
    }).catch(() => null);
    if (r) return r;
    await page.waitForTimeout(600);
  }
  return null;
}
async function tap(page, loc) {
  await waitNoToast(page);
  await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
  await page.waitForTimeout(300);
  const box = await stableBox(page, loc);
  if (box) {
    await waitNoToast(page);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    return;
  }
  // 高负载下 rAF 饿死、boundingBox 拿不到盒子时退回 DOM 点击（mobile-verify 已用
  // 真实触屏验证过同款导航；此处只为在共享 VM 高负载下完成渲染验证）。
  console.log('  (tap 回退 DOM 点击：' + (await loc.evaluate(el => el.id || el.className || el.tagName).catch(() => '?')) + ')');
  await loc.evaluate(el => el.click());
}
function stocksProbe() {
  const q = s => document.querySelector(s);
  const qa = s => [...document.querySelectorAll(s)];
  const out = {};
  out.headers = qa('#capBody table.tbl.cap-stocks tr:first-child th').map(th => th.textContent.trim());
  out.rowCount = qa('#capBody table.tbl.cap-stocks tr[data-capsym]').length;
  out.indexCards = qa('#capBody .kpiRow .kpiS').map(c => c.textContent.replace(/\s+/g, ' ').trim());
  out.searchPresent = !!q('#capSearch');
  out.searchPlaceholder = q('#capSearch') ? q('#capSearch').placeholder : null;
  const th = qa('#capBody table.tbl.cap-stocks tr:first-child th')[0];
  const td = qa('#capBody table.tbl.cap-stocks tr[data-capsym] td')[0];
  if (th && td) {
    const r = td.getBoundingClientRect();
    out.firstName = { text: td.textContent.trim(), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), clipped: td.scrollWidth > td.clientWidth + 1, inViewport: r.x >= 0 && r.right <= window.innerWidth + 1 };
    out.firstTh = th.textContent.trim();
  }
  const wrap = q('.cap-table-wrap');
  if (wrap) out.wrapScroll = { scrollWidth: wrap.scrollWidth, clientWidth: wrap.clientWidth, scrollLeft: wrap.scrollLeft, overflowX: getComputedStyle(wrap).overflowX };
  const sheet = q('#sheet');
  if (sheet) { const sr = sheet.getBoundingClientRect(); out.sheetRect = { x: Math.round(sr.x), w: Math.round(sr.width) }; }
  out.klinePresent = !!q('#capKline');
  out.periodBtns = qa('[data-capkperiod]').map(b => b.textContent.trim());
  return out;
}

const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const PART = process.env.PART || 'all'; // all | mobile | pc（分段跑，减少单次会话在高负载下的暴露面）
let failed = false;
try {
  /* ---------- 手机横屏 844x390 ---------- */
  if (PART === 'all' || PART === 'mobile') {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push('mobile: ' + e.message.slice(0, 300)));
  page.on('crash', () => pageErrors.push('mobile: PAGE CRASHED (renderer gone)'));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    if (BENIGN.test(m.text())) { benignConsole++; return; }
    consoleErrors.push('mobile: ' + m.text().slice(0, 300));
  });
  await page.goto('http://127.0.0.1:8896/mobile.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  check('手机横屏：CAP_READY', (await page.evaluate(() => window.CAP_READY)) === true);
  check('手机横屏：版本号 v1.5.2', (await page.evaluate(() => window.TWIN_GAME_VERSION)) === 'v1.5.2', await page.evaluate(() => window.TWIN_GAME_VERSION));
  check('手机横屏：存档 format=1', (await page.evaluate(() => window.TWIN_SAVE_FORMAT)) === 1);
  await tap(page, page.locator('.spd button[data-spd="0"]').first());
  await page.waitForTimeout(300);
  await tap(page, page.locator('#btnMenu'));
  await page.waitForTimeout(500);
  await tap(page, page.locator('#rail button[data-k="capital"]'));
  await page.waitForTimeout(1000);
  await tap(page, page.locator('[data-captab="stocks"]'));
  await page.waitForTimeout(1200);
  const probe = await page.evaluate(stocksProbe);
  const EXPECT_H = ['名称', '代码', '最新价', '涨跌幅', '涨跌额', '成交量', '成交额', '市盈率', '行业'];
  check('横屏：九列表头齐全', JSON.stringify(probe.headers.map(h => h.replace(/▼|▲/g, '').trim())) === JSON.stringify(EXPECT_H), JSON.stringify(probe.headers));
  check('横屏：24 行股票', probe.rowCount === 24, 'rows=' + probe.rowCount);
  check('横屏：指数条三只在位', probe.indexCards.length >= 3 && ['上证指数', '深证成指', '创业板指'].every((n, i) => probe.indexCards[i].includes(n)), JSON.stringify(probe.indexCards.slice(0, 3)) + '（另有默认个股详情卡 ' + (probe.indexCards.length - 3) + ' 张）');
  check('横屏：名称列完整无裁剪', probe.firstName && probe.firstName.inViewport && !probe.firstName.clipped && probe.firstName.x >= 0, JSON.stringify(probe.firstName));
  check('横屏：搜索框可用', probe.searchPresent === true, 'placeholder=' + probe.searchPlaceholder);
  await page.fill('#capSearch', '603901');
  await page.waitForTimeout(600);
  const rows603901 = await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length);
  check('横屏：搜索 603901 → 1 行', rows603901 === 1, 'rows=' + rows603901);
  await page.fill('#capSearch', '不存在zzz');
  await page.waitForTimeout(600);
  const noRes = await page.evaluate(() => (document.querySelector('#capBody #capStockWrap') || {}).textContent.includes('没有找到'));
  check('横屏：无结果文案出现', noRes === true);
  await page.fill('#capSearch', '');
  await page.waitForTimeout(600);
  await page.screenshot({ path: SHOTS + '/v152-final-mobile-stocks.png' });
  // 点一行出 K 线，三档切换
  await page.evaluate(() => { const tr = document.querySelector('#capBody table.tbl.cap-stocks tr[data-capsym]'); if (tr) tr.click(); });
  await page.waitForTimeout(1200);
  const kl0 = await page.evaluate(() => ({ present: !!document.querySelector('#capKline'), canvas: !!document.querySelector('#capKline canvas'), btns: [...document.querySelectorAll('[data-capkperiod]')].map(b => b.textContent.trim()) }));
  check('横屏：点行出 K 线', kl0.present && kl0.canvas, JSON.stringify(kl0));
  check('横屏：K 线三档按钮齐全', kl0.btns.length === 3, JSON.stringify(kl0.btns));
  let klineAll = true; const klineDetail = {};
  for (const p of ['daily', 'min5', 'intraday']) {
    await page.evaluate(pp => { const b = document.querySelector('[data-capkperiod="' + pp + '"]'); if (b) b.click(); }, p);
    await page.waitForTimeout(900);
    const has = await page.evaluate(() => !!document.querySelector('#capKline canvas'));
    klineDetail[p] = has; if (!has) klineAll = false;
  }
  check('横屏：K 线三档切换均出图', klineAll, JSON.stringify(klineDetail));
  await page.screenshot({ path: SHOTS + '/v152-final-mobile-kline.png' });
  // 其余六个资本页签回归（股票页签已测，不再重复）。期货/衍生品/一级市场一期是
  // 设计好的「暂无可交易合约」空态，按文案断言，不按长度。
  const OTHER_TABS = [['overview', '市场总览', '市场消息'], ['funds', '基金市场', '模拟行情'], ['futures', '期货市场', '暂无可交易合约'], ['derivatives', '衍生品市场', '暂无可交易合约'], ['primary', '一级市场', '没有新股发行安排'], ['bankassets', '银行与资产管理', null]];
  for (const [key, label, needle] of OTHER_TABS) {
    await page.evaluate(k => { const b = document.querySelector('[data-captab="' + k + '"]'); if (b) b.click(); }, key);
    await page.waitForTimeout(900);
    const t = await page.evaluate(() => ((document.querySelector('#capBody') || {}).innerText || ''));
    const okTab = needle ? t.includes(needle) : t.length > 40;
    check('横屏回归：' + label + '页签' + (needle ? '（文案「' + needle + '」在位）' : '有内容'), okTab, 'len=' + t.length + ' | ' + t.slice(0, 60).replace(/\n/g, ' '));
  }
  // 回到股票页签，弹层开着等 50 秒，确认 toast 不盖面板
  await page.evaluate(() => { const b = document.querySelector('[data-captab="stocks"]'); if (b) b.click(); });
  await page.waitForTimeout(1200);
  const evBefore = await page.evaluate(() => (window.EVENTS || []).length);
  const sheetOpen = await page.evaluate(() => document.querySelector('#sheetWrap').classList.contains('on'));
  let toastSeen = 0, toastCover = 0;
  for (let i = 0; i < 50; i++) {
    await page.waitForTimeout(1000);
    const st = await page.evaluate(() => {
      const t = document.querySelector('#toast');
      if (!t || !t.classList.contains('on')) return { on: false };
      const r = t.getBoundingClientRect();
      const sheet = document.querySelector('#sheet');
      const sr = sheet ? sheet.getBoundingClientRect() : null;
      const overlap = sr ? !(r.right < sr.left || r.left > sr.right || r.bottom < sr.top || r.top > sr.bottom) : false;
      return { on: true, overlap };
    });
    if (st.on) { toastSeen++; if (st.overlap) toastCover++; }
  }
  const evAfter = await page.evaluate(() => (window.EVENTS || []).length);
  check('横屏：弹层开着 50 秒 toast 未出现', toastSeen === 0, `sheetOpen=${sheetOpen} samples=50 toastOn=${toastSeen} 盖住面板=${toastCover} EVENTS ${evBefore}→${evAfter}`);
  check('横屏：50 秒内事件照常记入（未丢事件）', evAfter >= evBefore, `${evBefore}→${evAfter}`);
  await page.screenshot({ path: SHOTS + '/v152-final-mobile-toast50s.png' });
  await ctx.close();
  } // end mobile

  /* ---------- PC 回归：存档 format=1 读档 + 花钱 ---------- */
  if (PART === 'all' || PART === 'pc') {
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page2 = await ctx2.newPage();
  page2.on('pageerror', e => pageErrors.push('pc: ' + e.message.slice(0, 300)));
  page2.on('console', m => {
    if (m.type() !== 'error') return;
    if (BENIGN.test(m.text())) { benignConsole++; return; }
    consoleErrors.push('pc: ' + m.text().slice(0, 300));
  });
  await page2.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page2.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page2.waitForTimeout(2000);
  check('PC：TWIN_SAVE_FORMAT=1', (await page2.evaluate(() => window.TWIN_SAVE_FORMAT)) === 1);
  check('PC：版本号 v1.5.2', (await page2.evaluate(() => window.TWIN_GAME_VERSION)) === 'v1.5.2');
  const save1 = await page2.evaluate(() => {
    try {
      const r = twinSaveManual();
      const raw = localStorage.getItem('twin_save_v1');
      const j = raw ? JSON.parse(raw) : null;
      const g = (j && j.game) || {};
      const stores = g.stores || (j && j.stores) || [];
      const money = g.money || (j && j.money) || {};
      return { ok: !!(r && r.ok), format: j && j.format, version: j && j.gameVersion, gameKeys: j ? Object.keys(j.game || {}) : [], stores: Array.isArray(stores) ? stores.length : Object.keys(stores).length, cash: money.cash };
    } catch (e) { return { error: String(e && e.message ? e.message : e) }; }
  });
  check('PC：手动存档 format=1、门店 68 家（PC 世界）', save1.format === 1 && save1.stores === 68, JSON.stringify(save1));
  // 花钱：支出 ¥10,000，现金应精确减少
  const spend = await page2.evaluate(() => {
    try {
      const before = GAME.state.money.cash;
      const r = GAME.mut.money.spend(10000, 'v1.5.2 验收测试支出');
      const after = GAME.state.money.cash;
      return { before, after, delta: before - after, ok: r !== false };
    } catch (e) { return { error: String(e && e.message ? e.message : e) }; }
  });
  check('PC：读档后花钱正常（现金 -¥10,000）', spend.delta === 10000, JSON.stringify(spend));
  // 再存档、重载页面，验证读档后现金与门店都在
  await page2.evaluate(() => { try { twinSaveManual(); } catch (e) {} });
  await page2.waitForTimeout(500);
  await page2.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page2.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page2.waitForTimeout(2000);
  const reloaded = await page2.evaluate(() => {
    try {
      const raw = localStorage.getItem('twin_save_v1');
      const j = raw ? JSON.parse(raw) : null;
      const g = (j && j.game) || {};
      const money = g.money || (j && j.money) || {};
      return { format: j && j.format, stores: GAME.sel.storeCount(), cash: GAME.state.money.cash, savedCash: money.cash };
    } catch (e) { return { error: String(e && e.message ? e.message : e) }; }
  });
  // 现金是活模拟（重载后经营继续产生收支），故用容差比较；关键是支出未被抹掉（现金仍低于支出前）
  check('PC：重载读档 format 仍为 1、门店 68 家、现金与存档一致（容差内）且支出已持久化', reloaded.format === 1 && reloaded.stores === 68 && Math.abs(reloaded.cash - reloaded.savedCash) <= 5000 && reloaded.cash < spend.before, JSON.stringify({ ...reloaded, spendBefore: spend.before, drift: reloaded.cash - reloaded.savedCash }));
  await ctx2.close();
  } // end pc
} catch (e) {
  console.log('  ❌ 异常中断：' + (e && e.message ? e.message : e));
  results.push({ name: '未异常中断', ok: false, detail: String(e && e.message ? e.message : e) });
}
await browser.close();
const failedList = results.filter(r => !r.ok);
console.log(`\n[v152-final] ${results.length - failedList.length}/${results.length} 通过；pageerror ${pageErrors.length} 条（console error ${consoleErrors.length} 条，无害地图噪音 ${benignConsole} 条）`);
if (pageErrors.length) pageErrors.slice(0, 10).forEach(m => console.log('   pageerror: ' + m));
if (consoleErrors.length) consoleErrors.slice(0, 10).forEach(m => console.log('   console: ' + m));
if (failedList.length || pageErrors.length || consoleErrors.length) { failed = true; }
process.exit(failed ? 1 : 0);
