/* v1.5.2 twin-repo 验证 · 第三段：手机横屏 844x390 全套（接 part2，part2 手机段卡在
 * tap() 的 boundingBox 稳定性等待上）。tap 改 evaluate 取 rect + touchscreen.tap，
 * 失败回退 DOM click（测试组同款做法）。截图走 CDP。服务：8898（twin-repo）+ 8897。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const SHOTS = '/home/hatch/workspace/game-dev/team-prep/v152/shots';
fs.mkdirSync(SHOTS, { recursive: true });
const R = { mobile: { errors: [] } };
const ok = (k, v) => { R.mobile[k] = v; console.log(`[mobile] ${k}: ${JSON.stringify(v)}`); };

async function waitNoToast(page) {
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    return !t || !t.classList.contains('on');
  }, null, { timeout: 9000 }).catch(() => {});
}
// 稳健点按：evaluate 取 rect → 真触屏点按；失败回退 DOM click。不用 boundingBox。
async function tap(page, selector) {
  const box = await page.evaluate(sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  }, selector);
  if (!box) throw new Error('no element: ' + selector);
  await waitNoToast(page);
  try {
    await page.touchscreen.tap(box.x + box.w / 2, box.y + box.h / 2);
    return 'touch';
  } catch (e) {
    await page.evaluate(sel => { const el = document.querySelector(sel); if (el) el.click(); }, selector);
    return 'dom-click-fallback';
  }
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
    const s1 = getComputedStyle(th), s2 = getComputedStyle(td);
    out.thStyle = { padding: s1.padding, textAlign: s1.textAlign };
    out.tdStyle = { padding: s2.padding, textAlign: s2.textAlign };
  }
  const wrap = q('.cap-table-wrap');
  if (wrap) out.wrapScroll = { scrollWidth: wrap.scrollWidth, clientWidth: wrap.clientWidth, scrollLeft: wrap.scrollLeft, overflowX: getComputedStyle(wrap).overflowX };
  return out;
}

const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => R.mobile.errors.push(e.message.slice(0, 300)));
page.on('console', m => { if (m.type() === 'error') R.mobile.errors.push('console: ' + m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:8898/mobile.html', { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
await page.waitForTimeout(2500);
ok('CAP_READY', await page.evaluate(() => window.CAP_READY));
ok('TWIN_GAME_VERSION', await page.evaluate(() => window.TWIN_GAME_VERSION));
ok('TWIN_SAVE_FORMAT', await page.evaluate(() => window.TWIN_SAVE_FORMAT));
ok('tapPause', await tap(page, '.spd button[data-spd="0"]'));
await page.waitForTimeout(300);
ok('tapMenu', await tap(page, '#btnMenu'));
await page.waitForTimeout(500);
ok('tapCapital', await tap(page, '#rail button[data-k="capital"]'));
await page.waitForTimeout(1000);
ok('tapStocks', await tap(page, '[data-captab="stocks"]'));
await page.waitForTimeout(1200);
const probe = await page.evaluate(stocksProbe);
ok('headers9', probe.headers);
ok('rowCount', probe.rowCount);
ok('indexCards', probe.indexCards);
ok('firstName', { text: probe.firstNameText, rect: probe.firstNameRect });
ok('wrapScroll', probe.wrapScroll);
ok('thTdStyle', { th: probe.thStyle, td: probe.tdStyle });
ok('searchStyle', await page.evaluate(() => { const i = document.querySelector('#capSearch'); if (!i) return null; const s = getComputedStyle(i); return { background: s.backgroundColor, color: s.color }; }));
const slide = await page.evaluate(() => {
  const w = document.querySelector('.cap-table-wrap');
  if (!w) return null;
  w.scrollLeft = 9999;
  const max = w.scrollLeft;
  w.scrollLeft = 0;
  return { maxScrollLeft: max, backToZero: w.scrollLeft === 0 };
});
ok('horizontalSlide', slide);
ok('searchFillMethod', await fillSearch(page, '603901'));
await page.waitForTimeout(600);
ok('search603901_rows', await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length));
await fillSearch(page, 'zzzz不存在');
await page.waitForTimeout(600);
ok('searchNoResult', await page.evaluate(() => (document.querySelector('#capBody #capStockWrap') || {}).textContent.includes('没有找到')));
await fillSearch(page, '');
await page.waitForTimeout(600);
ok('searchCleared_rows', await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length));
await page.evaluate(() => { const tr = document.querySelector('#capBody table.tbl.cap-stocks tr[data-capsym]'); if (tr) tr.click(); });
await page.waitForTimeout(1200);
ok('kline', await page.evaluate(() => ({ present: !!document.querySelector('#capKline'), canvas: !!document.querySelector('#capKline canvas'), btns: [...document.querySelectorAll('[data-capkperiod]')].map(b => b.textContent.trim()) })));
for (const p of ['min5', 'intraday', 'daily']) {
  await page.evaluate(pp => { const b = document.querySelector('[data-capkperiod="' + pp + '"]'); if (b) b.click(); }, p);
  await page.waitForTimeout(900);
  const has = await page.evaluate(() => !!document.querySelector('#capKline canvas') || !!document.querySelector('#capKline table'));
  ok('kline_' + p, has);
}
ok('shot', await shot(page, SHOTS + '/v152-repo-mobile-cap-stocks.png'));
const sheetOpenM = await page.evaluate(() => document.querySelector('#sheetWrap').classList.contains('on'));
let toastSeenM = 0;
for (let i = 0; i < 50; i++) {
  await page.waitForTimeout(1000);
  const on = await page.evaluate(() => { const t = document.querySelector('#toast'); return !!(t && t.classList.contains('on')); });
  if (on) toastSeenM++;
}
ok('toastSuppressed50s', { sheetOpen: sheetOpenM, samples: 50, toastSeen: toastSeenM });
ok('shotToast50s', await shot(page, SHOTS + '/v152-repo-mobile-toast50s.png'));
await ctx.close();
await browser.close();
fs.writeFileSync('/home/hatch/workspace/game-dev/team-prep/v152/shots/verify-v152-repo-part3.json', JSON.stringify(R, null, 2));
console.log('[verify-part3] pageErrors mobile=' + R.mobile.errors.length);
if (R.mobile.errors.length) console.log(JSON.stringify(R.mobile.errors, null, 2));
console.log('[verify-part3] 完成');
