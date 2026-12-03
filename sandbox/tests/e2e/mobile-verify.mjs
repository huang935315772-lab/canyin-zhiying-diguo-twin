/* mobile.html 端到端验证：五屏全通、本地存档读写、PC 开店 → 同一浏览器手机端看到同一家店。
 * 移动端测试必须用真实触屏点按（page.touchscreen.tap；滑动用 CDP 真实触摸事件，
 * DOM.click 会绕过命中测试，故不用）。横屏 844×390 与 932×430，竖屏只测横屏提示。
 * 全程零 pageerror 才算通过；失败时截图留证并以非零码退出。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/mobile-verify.mjs
 * （需 8896/8897 服务在跑，见 test-all.sh） */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const URL = 'http://127.0.0.1:8896/mobile.html';
const TWIN_URL = 'http://127.0.0.1:8896/twin.html';
const SHOTS = path.resolve(process.cwd(), '../ui-framework/desktop-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
// 已知的无害噪音：与 twin-smoke.mjs 同源，cityreal 昼夜调色与图层创建竞态，偶发样式报错，地图与功能不受影响。
// twin-smoke 只列了 winlights/mallglow/cars-glow 三个层名；同一竞态还会报 heat/activity/fest 等其他层名，
// 故按整类过滤（Cannot style non-existing layer），不按层名白名单。
const BENIGN_CONSOLE = /Cannot style non-existing layer/;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 300)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
async function failShot(tag) {
  const p = path.join('tests', 'e2e', `last-failure-mobile-${tag}.png`);
  await page.screenshot({ path: p, timeout: 60000 }).catch(() => {});
  console.log('     截图：' + p);
}
/* 真实触屏点按：取元素中心坐标，用 touchscreen.tap（不走 DOM.click） */
async function tap(selector, nth = 0) {
  const box = await page.locator(selector).nth(nth).boundingBox({ timeout: 10000 });
  if (!box) throw new Error('no bounding box for ' + selector);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
/* 真实触摸滑动：CDP Input.dispatchTouchEvent（左滑为负向） */
async function swipeCard(dx) {
  const cdp = await ctx.newCDPSession(page);
  const box = await page.locator('.apprCard').first().boundingBox({ timeout: 10000 });
  const x0 = box.x + box.width * 0.75, y0 = box.y + box.height * 0.3;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
  const steps = 6;
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (dx * i) / steps, y: y0, id: 1 }] });
    await page.waitForTimeout(30);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach().catch(() => {});
}
const gotoTwin = async () => {
  // 先关掉手机页的地图循环（cityreal 的 rAF + WebGL 在无头 Chromium 里很占 CPU，
  // 长时间运行后会拖慢导航；跨存档校验只关心 localStorage，不需要地图活着）
  await page.evaluate(() => { try { if (window.CITYREAL) CITYREAL.close(); } catch (e) {} }).catch(() => {});
  await page.waitForTimeout(1000);
  // twin.html 体量大、地图启动慢：不等 load 事件，等顶栏现金牌出现即算就绪，失败重试一次
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await page.goto(TWIN_URL, { waitUntil: 'domcontentloaded', timeout: 180000 });
      await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
      await page.waitForTimeout(3000);
      return;
    } catch (e) { if (attempt === 2) throw e; console.log('     twin 加载重试…'); await page.waitForTimeout(5000); }
  }
};
const readSave = () => page.evaluate(() => {
  try { const raw = localStorage.getItem('twin_save_v1'); if (!raw) return null; const p = JSON.parse(raw); return { format: p.format, savedDay: p.savedDay, stores: (p.game && p.game.stores && p.game.stores.list ? p.game.stores.list.length : -1), names: (p.game && p.game.stores && p.game.stores.list ? p.game.stores.list.map(s => s.name) : []) }; }
  catch (e) { return { error: String(e) }; }
});

try {
  console.log('[mobile-verify] 加载 ' + URL + '（844×390 横屏真触屏）');
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page.waitForTimeout(2500);

  // 暂停时间，避免 2 秒刷新在点按瞬间重绘列表
  await tap('.spdbtn[data-speed="0"]');
  await page.waitForTimeout(300);

  // ---- 首页 ----
  const home = await page.evaluate(() => ({
    cash: (document.querySelector('#stCash') || {}).textContent || '',
    kpis: document.querySelectorAll('#homeKpis .kpi').length,
    todos: document.querySelectorAll('#homeTodos .rowline').length,
    feedLen: (document.querySelector('#homeFeed') || {}).innerText.length || 0,
    stores: (document.querySelector('#stStoreCount') || {}).textContent || '',
    day: (document.querySelector('#clockLine') || {}).textContent || '',
  }));
  check('首页：现金牌渲染（¥）', home.cash.includes('¥'), home.cash);
  check('首页：5 项今日关键数', home.kpis === 5, 'kpis=' + home.kpis);
  check('首页：3 行待办（审批/异常/扩张）', home.todos === 3, 'todos=' + home.todos);
  check('首页：今日大事区有内容', home.feedLen > 0, 'feedLen=' + home.feedLen);
  check('首页：门店 68 家 · 第 214 天', home.stores === '68' && home.day.includes('第 214 天'), home.stores + ' / ' + home.day);
  await page.screenshot({ path: path.join(SHOTS, '94-mobile-home.png'), timeout: 60000 });

  // ---- 地图 ----
  await tap('#rail button[data-screen="map"]');
  await page.waitForTimeout(1500);
  const mapOn = await page.evaluate(() => document.querySelector('#scr-map').classList.contains('on'));
  check('地图：切到地图屏', mapOn);
  let mapCanvas = false;
  try {
    await page.waitForFunction(() => !!document.querySelector('#crMap canvas'), null, { timeout: 60000 });
    mapCanvas = true;
  } catch (e) { mapCanvas = false; }
  check('地图：真实地图画布加载（广州 PMTiles）', mapCanvas);
  if (!mapCanvas) await failShot('map');
  const chips = await page.evaluate(() => document.querySelectorAll('#mapChips .chip').length);
  check('地图：门店/商圈 chips 渲染', chips >= 2, 'chips=' + chips);
  // 点一家广州店 → 底部弹卡片
  await tap('#mapChips .chip');
  await page.waitForTimeout(800);
  const cardOn = await page.evaluate(() => document.querySelector('#mapCard').classList.contains('on'));
  check('地图：点门店 chips 底部弹卡片', cardOn);
  if (!cardOn) await failShot('mapcard');
  await page.waitForTimeout(2500); // 等地图瓦片多画一点再截图
  await page.screenshot({ path: path.join(SHOTS, '94-mobile-map.png'), timeout: 60000 });

  // ---- 门店 ----
  await tap('#rail button[data-screen="stores"]');
  await page.waitForTimeout(800);
  const storeCount = await page.evaluate(() => document.querySelectorAll('#storeList .listBtn').length);
  check('门店：8 家档案店列表', storeCount === 8, 'count=' + storeCount);
  await page.screenshot({ path: path.join(SHOTS, '94-mobile-stores.png'), timeout: 60000 });
  await tap('#storeList .listBtn');
  await page.waitForTimeout(800);
  const detail = await page.evaluate(() => ({
    on: document.querySelector('#mSheetWrap').classList.contains('on'),
    body: (document.querySelector('#mSheetBody') || {}).innerText || '',
  }));
  check('门店详情：弹层打开，含配送工作台/出餐/评价', detail.on && detail.body.includes('配送工作台') && detail.body.includes('今日实时') && detail.body.includes('顾客评价'), 'len=' + detail.body.length);
  if (!detail.on) await failShot('storedetail');
  await tap('#mSheetX');
  await page.waitForTimeout(500);

  // ---- 总部 ----
  await tap('#rail button[data-screen="hq"]');
  await page.waitForTimeout(800);
  const deptCount = await page.evaluate(() => document.querySelectorAll('#hqList .listBtn').length);
  check('总部：14 大中心列表', deptCount === 14, 'count=' + deptCount);
  await page.screenshot({ path: path.join(SHOTS, '94-mobile-hq.png'), timeout: 60000 });
  await tap('#hqList .listBtn');
  await page.waitForTimeout(800);
  const bench = await page.evaluate(() => ({
    on: document.querySelector('#mSheetWrap').classList.contains('on'),
    body: (document.querySelector('#mSheetBody') || {}).innerText || '',
  }));
  check('总部工作台：弹层打开，含待审批/待办', bench.on && bench.body.includes('待审批') && bench.body.includes('待办'), 'len=' + bench.body.length);
  if (!bench.on) await failShot('hqbench');
  await tap('#mSheetX');
  await page.waitForTimeout(500);

  // ---- 我的 ----
  await tap('#rail button[data-screen="me"]');
  await page.waitForTimeout(800);
  const me = await page.evaluate(() => {
    const body = document.querySelector('#meBody') || {};
    const btn = document.querySelector('#meCloudLogin');
    const r = btn ? btn.getBoundingClientRect() : null;
    return {
      text: body.innerText || '', btnRight: r ? r.right : -1, vw: window.innerWidth,
      cloudApi: (typeof window.TwinCloud !== 'undefined' && window.TwinCloud && typeof window.TwinCloud.status === 'function' && typeof window.TwinCloud.syncNow === 'function'),
      cloudStatus: (() => { try { return window.TwinCloud.status(); } catch (e) { return null; } })(),
      hasEmail: !!document.querySelector('#meCloudEmail'),
    };
  });
  check('我的：创始人/存档/云同步状态', me.text.includes('创始人') && me.text.includes('本地存档') && me.text.includes('云同步'), 'len=' + me.text.length);
  check('我的：云同步模块已接（TwinCloud.status/syncNow 存在，未登录）', me.cloudApi === true && me.cloudStatus && me.cloudStatus.loggedIn === false && me.hasEmail === true, JSON.stringify(me.cloudStatus));
  check('我的：云同步登录按钮不溢出屏幕', me.btnRight > 0 && me.btnRight <= me.vw, 'btnRight=' + me.btnRight + ' vw=' + me.vw);
  await page.screenshot({ path: path.join(SHOTS, '94-mobile-me.png'), timeout: 60000 });

  // ---- 审批：按钮批准 + 左滑批准（审批是多级流转，批一级不一定让卡片消失，改以审批记录增长为准） ----
  const apprHist = () => page.evaluate(() => {
    const a = APPR.find(x => x.status === '待审批');
    return a ? { id: a.id, hist: a.history.length, pend: APPR.filter(x => x.status === '待审批').length } : { id: -1, hist: -1, pend: 0 };
  });
  await tap('#rail button[data-screen="home"]');
  await page.waitForTimeout(600);
  await tap('[data-go="appr"]');
  await page.waitForTimeout(800);
  const appr0 = await page.evaluate(() => document.querySelectorAll('.apprCard').length);
  check('审批：待审批卡片列出', appr0 > 0, 'cards=' + appr0);
  const h0 = await apprHist();
  await tap('[data-appr-ok]');
  await page.waitForTimeout(800);
  const h1 = await apprHist();
  check('审批：点「批准」后审批记录增长 1 条', h1.hist === h0.hist + 1 || h1.pend === h0.pend - 1, JSON.stringify(h0) + ' → ' + JSON.stringify(h1));
  const h1b = await apprHist();
  await swipeCard(-150);
  await page.waitForTimeout(800);
  const h2 = await apprHist();
  check('审批：左滑批准后审批记录再增长 1 条', h2.hist === h1b.hist + 1 || h2.pend === h1b.pend - 1, JSON.stringify(h1b) + ' → ' + JSON.stringify(h2));
  if (!(h2.hist === h1b.hist + 1 || h2.pend === h1b.pend - 1)) await failShot('swipe');
  await tap('#mSheetX');
  await page.waitForTimeout(400);

  // ---- 本地存档：手机端写入格式 ----
  const save1 = await readSave();
  check('存档：手机端已写 twin_save_v1（format=1）', !!save1 && save1.format === 1 && save1.stores === 8, JSON.stringify(save1));

  // ---- PC 开店 → 手机端看到同一家店（同一浏览器 localStorage） ----
  console.log('[mobile-verify] 切到电脑端 twin.html 开一家店');
  await gotoTwin();
  const pcAdded = await page.evaluate(() => {
    try {
      GAME.mut.stores.add({ id: 'st_test_mobile', name: '行无疆·手机验证店', kind: '粉面', city: '广州', zone: '天河商圈', revenue: 1000, profit: 100, rating: 4.5, staff: 5, status: '营业中', lat: 23.13, lng: 113.32, health: 88 });
      const r = twinSaveManual();
      return { ok: r && r.ok, total: GAME.sel.storeCount(), list: GAME.sel.storeList().length };
    } catch (e) { return { error: String(e && e.message ? e.message : e) }; }
  });
  check('电脑端：开店并手动保存', !!pcAdded && pcAdded.ok && pcAdded.list === 9, JSON.stringify(pcAdded));
  const save2 = await readSave();
  check('存档：电脑端保存后仍是 format=1，档案店 9 家', !!save2 && save2.format === 1 && save2.stores === 9 && (save2.names || []).includes('行无疆·手机验证店'), JSON.stringify(save2));

  console.log('[mobile-verify] 回到手机端读同一份存档');
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page.waitForTimeout(2000);
  await tap('.spdbtn[data-speed="0"]');
  await tap('#rail button[data-screen="stores"]');
  await page.waitForTimeout(800);
  const mobileSees = await page.evaluate(() => ({
    count: document.querySelectorAll('#storeList .listBtn').length,
    text: (document.querySelector('#storeList') || {}).innerText || '',
  }));
  check('手机端：看到电脑端开的同一家店', mobileSees.count === 9 && mobileSees.text.includes('行无疆·手机验证店'), 'count=' + mobileSees.count);
  if (mobileSees.count !== 9) await failShot('crosssave');

  // ---- 反向：手机端保存 → 电脑端读到 ----
  await tap('#btnSave');
  await page.waitForTimeout(800);
  await gotoTwin();
  const pcSees = await page.evaluate(() => {
    try { return { list: GAME.sel.storeList().length, has: GAME.sel.storeList().some(s => s.name === '行无疆·手机验证店') }; }
    catch (e) { return { error: String(e) }; }
  });
  check('电脑端：读到手机端保存的同一家店', pcSees.has === true && pcSees.list === 9, JSON.stringify(pcSees));

  // ---- 横屏 932×430：五屏导航 ----
  console.log('[mobile-verify] 横屏 932×430 复核');
  const page2 = await ctx.newPage();
  page2.on('pageerror', e => pageErrors.push('932: ' + e.message.slice(0, 200)));
  await page2.setViewportSize({ width: 932, height: 430 });
  await page2.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page2.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page2.waitForTimeout(1500);
  for (const scr of ['home', 'map', 'stores', 'hq', 'me']) {
    const box = await page2.locator(`#rail button[data-screen="${scr}"]`).boundingBox();
    await page2.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page2.waitForTimeout(700);
    const on = await page2.evaluate(s => document.querySelector('#scr-' + s).classList.contains('on'), scr);
    check(`932×430：切到「${scr}」屏`, on);
    if (!on) await failShot('nav932-' + scr);
  }
  await page2.close();

  // ---- 竖屏只测横屏提示 ----
  console.log('[mobile-verify] 竖屏 390×844 只测横屏提示');
  const page3 = await ctx.newPage();
  page3.on('pageerror', e => pageErrors.push('portrait: ' + e.message.slice(0, 200)));
  await page3.setViewportSize({ width: 390, height: 844 });
  await page3.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page3.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page3.waitForTimeout(1200);
  const hint = await page3.evaluate(() => {
    const el = document.querySelector('#rotateHint');
    const cs = getComputedStyle(el);
    return { display: cs.display, text: (el.innerText || '').slice(0, 40) };
  });
  check('竖屏：显示横屏提示', hint.display === 'flex' && hint.text.includes('横屏'), JSON.stringify(hint));
  // 竖屏截图只是留证：无头 Chromium 偶发 captureScreenshot 协议失败，重试一次仍失败只记警告，不判产品失败
  try {
    await page3.screenshot({ path: path.join(SHOTS, '94-mobile-portrait.png'), timeout: 60000 });
  } catch (e) {
    console.log('     竖屏截图重试…');
    await page3.waitForTimeout(1500);
    await page3.screenshot({ path: path.join(SHOTS, '94-mobile-portrait.png'), timeout: 60000 }).catch(err => console.log('     竖屏截图失败（仅留证）：' + String(err && err.message ? err.message : err).slice(0, 120)));
  }
  await page3.close();
} catch (e) {
  console.log('  ❌ 异常中断：' + (e && e.message ? e.message : e));
  results.push({ name: '未异常中断', ok: false, detail: String(e && e.message ? e.message : e) });
  await failShot('exception').catch(() => {});
} finally {
  await browser.close().catch(() => {});
}

const failed = results.filter(r => !r.ok);
console.log(`\n[mobile-verify] ${results.length - failed.length}/${results.length} 通过；pageerror ${pageErrors.length} 条（console error ${consoleErrors.length} 条，无害噪音 ${benignConsole} 条）`);
if (pageErrors.length) { console.log('  pageerror：'); pageErrors.slice(0, 10).forEach(m => console.log('   - ' + m)); }
if (consoleErrors.length) { console.log('  console error：'); consoleErrors.slice(0, 10).forEach(m => console.log('   - ' + m)); }
if (failed.length || pageErrors.length || consoleErrors.length) {
  console.log('[mobile-verify] ❌ 未通过');
  process.exit(1);
}
console.log('[mobile-verify] ✅ 全部通过');
