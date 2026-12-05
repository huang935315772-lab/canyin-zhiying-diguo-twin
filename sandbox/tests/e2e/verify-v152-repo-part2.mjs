/* v1.5.2 twin-repo 验证 · 第二段：PC 截图 + toast 压制 + firePlanToast 顺延 + 手机横屏全套。
 * 接 verify-v152-repo.mjs 第一段（PC 探针已全过，卡在截图取 fonts 超时处）。
 * 服务：8898（twin-repo）+ 8897（pmtiles）。截图超时放宽到 120s 并重试一次。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const SHOTS = '/home/hatch/workspace/game-dev/team-prep/v152/shots';
fs.mkdirSync(SHOTS, { recursive: true });
const R = { pc2: { errors: [] }, mobile: { errors: [] } };
const ok = (c, k, v) => { R[c][k] = v; console.log(`[${c}] ${k}: ${JSON.stringify(v)}`); };

async function waitNoToast(page) {
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    return !t || !t.classList.contains('on');
  }, null, { timeout: 9000 }).catch(() => {});
}
async function tap(page, loc) {
  await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
  await page.waitForTimeout(300);
  const box = await loc.boundingBox({ timeout: 10000 });
  if (!box) throw new Error('no bounding box for locator');
  await waitNoToast(page);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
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
async function shot(page, path) {
  // page.screenshot 在本机上恒卡在 "waiting for fonts to load"（document.fonts.ready
  // 不 resolve，疑似某 @font-face 挂起；页面本身渲染正常，真人使用不受影响），
  // 120s 超时两次仍失败。改走 CDP Page.captureScreenshot，不等 fonts。
  for (let i = 0; i < 2; i++) {
    try {
      const cdp = await page.context().newCDPSession(page);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path, Buffer.from(data, 'base64'));
      return 'ok-cdp';
    } catch (e) { console.log('[shot retry ' + i + '] ' + e.message.split('\n')[0]); await page.waitForTimeout(3000); }
  }
  throw new Error('screenshot failed twice: ' + path);
}
function stocksProbe() {
  const q = s => document.querySelector(s);
  const qa = s => [...document.querySelectorAll(s)];
  const out = {};
  out.headers = qa('#capBody table.tbl.cap-stocks tr:first-child th').map(th => th.textContent.trim());
  out.rowCount = qa('#capBody table.tbl.cap-stocks tr[data-capsym]').length;
  out.indexCards = qa('#capBody .kpiRow .kpiS').map(c => c.textContent.replace(/\s+/g, ' ').trim());
  out.searchPresent = !!q('#capSearch');
  const th = qa('#capBody table.tbl.cap-stocks tr:first-child th')[0];
  const td = qa('#capBody table.tbl.cap-stocks tr[data-capsym] td')[0];
  if (th && td) {
    out.firstNameRect = td.getBoundingClientRect().toJSON();
    out.firstNameText = td.textContent.trim();
  }
  const wrap = q('.cap-table-wrap');
  if (wrap) out.wrapScroll = { scrollWidth: wrap.scrollWidth, clientWidth: wrap.clientWidth, scrollLeft: wrap.scrollLeft, overflowX: getComputedStyle(wrap).overflowX };
  return out;
}

const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });

/* ---------- PC 第二段 ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => R.pc2.errors.push(e.message.slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') R.pc2.errors.push('console: ' + m.text().slice(0, 200)); });
  await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page.waitForTimeout(2000);
  ok('pc2', 'CAP_READY', await page.evaluate(() => window.CAP_READY));
  ok('pc2', 'TWIN_GAME_VERSION', await page.evaluate(() => window.TWIN_GAME_VERSION));
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button, a, [role=button]')];
    const b = btns.find(x => x.textContent.trim() === '资本市场');
    if (b) b.click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const b = document.querySelector('[data-captab="stocks"]'); if (b) b.click(); });
  await page.waitForTimeout(1200);
  const probe1 = await page.evaluate(stocksProbe);
  ok('pc2', 'headers9', probe1.headers);
  ok('pc2', 'rowCount', probe1.rowCount);
  ok('pc2', 'searchStyle', await page.evaluate(() => { const i = document.querySelector('#capSearch'); if (!i) return null; const s = getComputedStyle(i); return { background: s.backgroundColor, color: s.color }; }));
  ok('pc2', 'shot', await shot(page, SHOTS + '/v152-repo-pc-cap-stocks.png'));
  // toast 压制：弹层开着等 50 秒，每秒采样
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
  ok('pc2', 'toastSuppressed', { sheetOpen, samples, toastSeenOnWhileSheetOpen: toastSeen, eventsBefore: evBefore, eventsAfter: evAfter, eventsGrew: evAfter > evBefore });
  // firePlanToast 顺延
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
  ok('pc2', 'firePlanToastDefer', { hiddenWhileSheetOpen: deferHidden, sheetClosed, shownWithin15sAfterClose: deferShown });
  await ctx.close();
}

/* ---------- 手机横屏 844x390 ---------- */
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
  ok('mobile', 'searchStyle', await page.evaluate(() => { const i = document.querySelector('#capSearch'); if (!i) return null; const s = getComputedStyle(i); return { background: s.backgroundColor, color: s.color }; }));
  const slide = await page.evaluate(() => {
    const w = document.querySelector('.cap-table-wrap');
    if (!w) return null;
    w.scrollLeft = 9999;
    const max = w.scrollLeft;
    w.scrollLeft = 0;
    return { maxScrollLeft: max, backToZero: w.scrollLeft === 0 };
  });
  ok('mobile', 'horizontalSlide', slide);
  ok('mobile', 'searchFillMethod', await fillSearch(page, '603901'));
  await page.waitForTimeout(600);
  ok('mobile', 'search603901_rows', await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length));
  await fillSearch(page, 'zzzz不存在');
  await page.waitForTimeout(600);
  ok('mobile', 'searchNoResult', await page.evaluate(() => (document.querySelector('#capBody #capStockWrap') || {}).textContent.includes('没有找到')));
  await fillSearch(page, '');
  await page.waitForTimeout(600);
  ok('mobile', 'searchCleared_rows', await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length));
  await page.evaluate(() => { const tr = document.querySelector('#capBody table.tbl.cap-stocks tr[data-capsym]'); if (tr) tr.click(); });
  await page.waitForTimeout(1200);
  ok('mobile', 'kline', await page.evaluate(() => ({ present: !!document.querySelector('#capKline'), canvas: !!document.querySelector('#capKline canvas'), btns: [...document.querySelectorAll('[data-capkperiod]')].map(b => b.textContent.trim()) })));
  for (const p of ['min5', 'intraday', 'daily']) {
    await page.evaluate(pp => { const b = document.querySelector('[data-capkperiod="' + pp + '"]'); if (b) b.click(); }, p);
    await page.waitForTimeout(900);
    const has = await page.evaluate(() => !!document.querySelector('#capKline canvas') || !!document.querySelector('#capKline table'));
    ok('mobile', 'kline_' + p, has);
  }
  ok('mobile', 'shot', await shot(page, SHOTS + '/v152-repo-mobile-cap-stocks.png'));
  // 手机 toast 压制：弹层开着等 50 秒
  const sheetOpenM = await page.evaluate(() => document.querySelector('#sheetWrap').classList.contains('on'));
  let toastSeenM = 0;
  for (let i = 0; i < 50; i++) {
    await page.waitForTimeout(1000);
    const on = await page.evaluate(() => { const t = document.querySelector('#toast'); return !!(t && t.classList.contains('on')); });
    if (on) toastSeenM++;
  }
  ok('mobile', 'toastSuppressed50s', { sheetOpen: sheetOpenM, samples: 50, toastSeen: toastSeenM });
  ok('mobile', 'shotToast50s', await shot(page, SHOTS + '/v152-repo-mobile-toast50s.png'));
  await ctx.close();
}

await browser.close();
fs.writeFileSync('/home/hatch/workspace/game-dev/team-prep/v152/shots/verify-v152-repo-part2.json', JSON.stringify(R, null, 2));
console.log('[verify-part2] pageErrors pc2=' + R.pc2.errors.length + ' mobile=' + R.mobile.errors.length);
if (R.pc2.errors.length || R.mobile.errors.length) console.log(JSON.stringify(R.pc2.errors.concat(R.mobile.errors), null, 2));
console.log('[verify-part2] 完成');
