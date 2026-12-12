/* mobile.html 端到端验证：照 PC 全搬版。
 * 移动端测试必须用真实触屏点按（page.touchscreen.tap；滑动用 CDP 真实触摸事件，
 * DOM.click 会绕过命中测试，故不用；文本输入用 fill）。横屏 844×390 全程 +
 * 932×430 复核；竖屏只测横屏提示。全程零 pageerror 才算通过；失败时截图留证
 * 并以非零码退出。
 * 覆盖：主界面（顶栏/10 项导航/地图/城市总览/底部条）→ 门店/经营分析/总部
 * （总览密集表/组织架构/审批中心完整链/跨部门系统/部门工作台 16 项）→
 * 供应链/配送三页签/配送管理中心 9 模块 → 人才 8 页签（协作矩阵/企业生态/
 * 员工档案）→ 营销/城市发展（开店管线立项-取消）→ 城市市场三页签 →
 * 系统设置（云同步 TwinCloud）→ 审批按钮+左滑批准+执行付款 → 本地存档与
 * PC 跨端读写 → 触控目标 ≥44px 抽查。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/mobile-verify.mjs
 * （需 8896/8897 服务在跑；测原型用 MOBILE_URL=http://127.0.0.1:8898/mobile.html，
 * 此时电脑端地址自动取同源的 twin.html，保证跨端存档同一 localStorage）
 * （需 8896/8897 服务在跑，见 test-all.sh） */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const URL = process.env.MOBILE_URL || 'http://127.0.0.1:8896/mobile.html';
const TWIN_URL = URL.replace(/mobile\.html$/, 'twin.html');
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
/* toast（#toast 盖在弹层上方，.on 时只有「查看」按钮可点；等它消失再点，避免误触） */
async function waitNoToast() {
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    const s = document.querySelector('#sheetToast');
    return (!t || !t.classList.contains('on')) && (!s || !s.classList.contains('on'));
  }, null, { timeout: 9000 }).catch(() => {});
}
/* 真实触屏点按：先滚进视野，等 toast 消失，再取元素中心坐标 touchscreen.tap */
/* 真实触屏点按：locator 命中测试 + touchscreen.tap（不用 DOM.click）。
   scrollIntoViewIfNeeded 的「等元素稳定」在 ticker 轮播/地图动效时偶发误判，
   失败时退回 boundingBox 坐标点按（touchscreen.tap 本身仍走命中测试）。 */
async function stableBox(loc) {
  /* 居中滚动 + 命中点校验。scrollIntoViewIfNeeded 只保证元素露个边：行的顶部贴在
     视口底边时中心点已在屏外；模块按钮滚到吸顶弹层头（.sh）下面时中心点落在表头上，
     两种都曾让点按落空。block:'center' 把元素放视口中央，避开上下吸顶区；
     再用 elementFromPoint 确认中心点确实落在目标元素（或其子元素）上。 */
  await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
  await page.waitForTimeout(350);
  /* v2.18：boundingBox 的「等元素稳定」依赖 rAF，WebGL 地图 + 共享 VM 抢占下
     rAF 会被饿死、元素明明静止可见也会 10s 超时（与 page2 的 box2 同病，本批
     三轮 mobile-verify 在 #dmCityBtn / [data-ok] / #btnMenu 三处各断一次）；
     超时则退回 evaluate 取真实 rect 并用 elementFromPoint 校验命中点（与 box2
     同口径）；点按仍走 touchscreen.tap 真实点按，不改断言。 */
  const evalBox = async () => loc.evaluate(el => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return (hit && (hit === el || el.contains(hit))) ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
  }).catch(() => null);
  let box = await loc.boundingBox({ timeout: 10000 }).catch(() => null);
  if (!box) box = await evalBox();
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
    else { const eb = await evalBox(); if (eb) box = eb; }
  }
  return box;
}
async function tap(selector, nth = 0) {
  const loc = page.locator(selector).nth(nth);
  const box = await stableBox(loc);
  await waitNoToast();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
/* 点表格行的第一格（门店名/部门名）：行的正中心常落在列宽边界上，那里是
   Tabulator 的列宽拖拽柄（.tabulator-col-resize-handle），点按会被它吃掉、
   到不了行的委托处理；第一格远离边界，是用户实际会点的位置。 */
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
/* 卡片里的按钮：按钮本身文本是「进入」之类，按卡片标题定位再点卡片内按钮 */
async function tapCardBtn(cardText, btnSel) {
  const loc = page.locator('#sheetBody .miniCard', { hasText: cardText }).locator(btnSel).first();
  const box = await stableBox(loc);
  await waitNoToast();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
/* 开局沉浸感弹层（晨报/投诉信/配送异常等）：.imm-overlay 盖住全屏时会吃掉
   后续点按（上轮两轮均在商圈芯片处中断）。先逐个处理掉再点暂停、再点芯片。
   有「稍后再说」就点它，否则点第一个选项；与 v16-retest-mobile.mjs 同款。
   只记日志不另加 check，保持全脚本 93 项不变。 */
const overlayInfo = () => page.evaluate(() => {
  const ov = document.querySelector('.imm-overlay');
  if (!ov) return null;
  return {
    title: (document.querySelector('.imm-title') || {}).textContent || '',
    hasSnooze: !!document.querySelector('[data-imm-snooze]'),
    opts: [...document.querySelectorAll('.imm-opt')].map(b => b.dataset.immOpt + ':' + b.textContent.trim().slice(0, 12)),
  };
});
async function dismissOverlays(maxRounds = 25) {
  const done = [];
  for (let outer = 0; outer < 3; outer++) {
    for (let i = 0; i < maxRounds; i++) {
      const info = await overlayInfo();
      if (!info) break;
      done.push(info.title);
      if (info.hasSnooze) {
        await tap('[data-imm-snooze]');
      } else {
        const box = await stableBox(page.locator('.imm-opt').first());
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      }
      await page.waitForTimeout(1200);
    }
    /* 静默窗口：轮询泵 1.5s 一次，等一轮确认没有新弹层再弹回（上轮教训：
       处理完 0 个、1.5s 后配送异常 D132 才弹出来，盖住了商圈芯片点按） */
    await page.waitForTimeout(1600);
    if (!(await overlayInfo())) break;
  }
  return done;
}
const sheetText = () => page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
const sheetOpen = () => page.evaluate(() => document.querySelector('#sheetWrap').classList.contains('on'));
async function waitSheet() {
  await page.waitForFunction(() => document.querySelector('#sheetWrap').classList.contains('on') && ((document.querySelector('#sheetBody') || {}).innerText || '').length > 40, null, { timeout: 15000 });
  await page.waitForTimeout(400);
}
/* 左导航：先点 ☰菜单 打开横条，再点对应项（点后导航条自动收起） */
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
/* 真实触摸滑动：CDP Input.dispatchTouchEvent（左滑为负向） */
async function swipeCard(dx, cardSel = '#apprList .miniCard') {
  /* boundingBox() 返回未裁剪盒：前一步 scrollIntoView 可能把首卡顶出
     #sheetBody 可视区，起点会落在 #sheetTabs 上、手势到不了卡片。
     派发前先把目标卡片滚入 #sheetBody 可视区，再重新取 boundingBox 算起点。
     默认第一张卡可能是已批准卡（无 [data-ok]，左滑无动作）；审批测试传
     '#apprList .miniCard:has([data-ok])'，滑第一张待审批卡。 */
  await page.locator(cardSel).first().evaluate(el => {
    const body = document.querySelector('#sheetBody');
    if (!body) { el.scrollIntoView({ block: 'center', behavior: 'instant' }); return; }
    const cardRect = el.getBoundingClientRect();
    const bodyRect = body.getBoundingClientRect();
    body.scrollTop += cardRect.top - bodyRect.top - 8;
  }).catch(() => {});
  await page.waitForTimeout(400);
  const cdp = await ctx.newCDPSession(page);
  const box = await page.locator(cardSel).first().boundingBox({ timeout: 10000 });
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

  // 开局：先用 DOM 点按暂停时间（弹层盖住时触屏点按会被吃掉，暂停就没生效），
  // 再逐个处理开局弹层（晨报/投诉/配送异常），静默窗口确认无新弹层再往下走
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click());
  await page.waitForTimeout(300);
  const paused = await page.evaluate(async () => {
    const m0 = GAME.state.time.min;
    await new Promise(r => setTimeout(r, 2000));
    return { m0, m1: GAME.state.time.min };
  });
  console.log('     暂停验证：' + JSON.stringify(paused));
  const dismissed = await dismissOverlays(25);
  console.log('     开局弹层已处理 ' + dismissed.length + ' 个：' + dismissed.join(' | ').slice(0, 200));
  const backAgain = await overlayInfo();
  if (backAgain) console.log('     注意：处理后仍有弹层：' + backAgain.title);
  await page.waitForTimeout(300);

  // ---- 主界面：顶栏 / 10 项导航 / 地图 / 底部条 ----
  const main = await page.evaluate(() => ({
    cash: (document.querySelector('#stCash') || {}).textContent || '',
    day: (document.querySelector('#ckDay') || {}).textContent || '',
    wx: (document.querySelector('#ckWx') || {}).textContent || '',
    stores: (document.querySelector('#stStoreCount') || {}).textContent || '',
    brand: (document.querySelector('.brand .bt') || {}).textContent || '',
    rail: document.querySelectorAll('#rail button').length,
    railKeys: [...document.querySelectorAll('#rail button')].map(b => b.dataset.k).join(','),
    bkRev: (document.querySelector('#bkRev') || {}).textContent || '',
    bkOrd: (document.querySelector('#bkOrd') || {}).textContent || '',
    bkFlow: (document.querySelector('#bkFlow') || {}).textContent || '',
    tick: (document.querySelector('#tickTxt') || {}).textContent || '',
    evBadge: (document.querySelector('#evBadge') || {}).textContent || '',
  }));
  check('主界面：顶栏品牌 行无疆', main.brand === '行无疆', main.brand);
  check('主界面：顶栏日期/天气/现金', main.day.includes('2026年12月3日') && main.wx.includes('晴') && main.cash.includes('¥'), main.day + ' / ' + main.wx + ' / ' + main.cash);
  check('主界面：门店数 68（数值实时更新）', main.stores === '68', main.stores);
  check('主界面：左导航 11 项（与 PC 一致，v1.3 新增资本市场）', main.rail === 11 && main.railKeys === 'map,stores,analysis,hq,supply,delivery,hr,market,develop,capital,settings', main.railKeys);
  check('主界面：底部条实时累计（今日营收/订单/客流）', main.bkRev.includes('¥') && main.bkOrd !== '' && main.bkFlow !== '', main.bkRev + ' / ' + main.bkOrd + ' / ' + main.bkFlow);
  check('主界面：动态栏有文案，城市事件角标 ≥2（模拟推送会增长）', main.tick.length > 5 && +main.evBadge >= 2, main.tick.slice(0, 20) + ' / badge=' + main.evBadge);
  let mapCanvas = false;
  try {
    await page.waitForFunction(() => !!document.querySelector('#crMap canvas'), null, { timeout: 60000 });
    mapCanvas = true;
  } catch (e) { mapCanvas = false; }
  check('地图：真实地图画布加载（广州 PMTiles）', mapCanvas);
  if (!mapCanvas) await failShot('map');
  // 商圈芯片 → 商圈卡片（点前再清一次弹层：地图画布等待期间可能有新异常弹出）
  await dismissOverlays(10);
  await tap('#districts button', 1);
  await page.waitForTimeout(800);
  const trade = await page.evaluate(() => ({ on: getComputedStyle(document.querySelector('#tradeCard')).display !== 'none', name: (document.querySelector('#tcName') || {}).textContent || '' }));
  check('地图：点商圈芯片弹出商圈卡片', trade.on && trade.name.length > 0, trade.name);
  await tap('#tradeX');
  // 城市切换：广州 → 深圳 → 广州（6 城菜单）
  await tap('#dmCityBtn');
  await page.waitForTimeout(600);
  const cityMenu = await page.evaluate(() => [...document.querySelectorAll('#dmCityMenu button')].map(b => b.textContent.trim()));
  check('地图：城市切换菜单 6 城', cityMenu.length === 6, cityMenu.join(' | ').slice(0, 80));
  await tapText('#dmCityMenu button', '深圳');
  await page.waitForFunction(() => { try { return window.DeliveryMap && DeliveryMap.city() === '深圳'; } catch (e) { return false; } }, null, { timeout: 30000 });
  const cityBack = await page.evaluate(() => { try { return window.DeliveryMap.city(); } catch (e) { return '?'; } });
  check('地图：切到深圳', cityBack === '深圳', cityBack);
  await tap('#dmCityBtn');
  await page.waitForTimeout(500);
  await tapText('#dmCityMenu button', '广州');
  await page.waitForFunction(() => { try { return window.DeliveryMap && DeliveryMap.city() === '广州'; } catch (e) { return false; } }, null, { timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('#crMap canvas'), null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(SHOTS, '95-mobile-main.png'), timeout: 60000 });

  // ---- 右侧城市总览面板（☰城市总览 浮钮滑出） ----
  await tap('#btnCity');
  await page.waitForTimeout(700);
  const city = await page.evaluate(() => ({
    open: document.querySelector('#cityPanel').classList.contains('open'),
    pop: (document.querySelector('#cpPop') || {}).textContent || '',
    gdp: (document.querySelector('#cpGdp') || {}).textContent || '',
    mkt: (document.querySelector('#cpMktDay') || {}).textContent || '',
    stores: (document.querySelector('#cpStores') || {}).textContent || '',
    gz: (document.querySelector('#cpGzStores') || {}).textContent || '',
    share: (document.querySelector('#cpShare') || {}).textContent || '',
    curve: !!document.querySelector('#cpCurveCv'),
    distRows: document.querySelectorAll('#cpDistricts .cpTbl tr').length,
    rivals: (document.querySelector('#cpRivals') || {}).innerText.length || 0,
  }));
  check('城市总览：面板滑出，人口/GDP/今日消费/门店数', city.open && city.pop.includes('1,897.8') && city.gdp.includes('31,032.5') && city.mkt.includes('¥') && city.stores.includes('万家'), city.pop + ' / ' + city.gdp + ' / ' + city.mkt + ' / ' + city.stores);
  check('城市总览：我方广州 8 家 · 份额', city.gz.includes('8') && city.share.includes('%'), city.gz + ' / ' + city.share);
  check('城市总览：客流曲线/各区排行/竞争动态', city.curve && city.distRows >= 3 && city.rivals > 0, 'distRows=' + city.distRows + ' rivalsLen=' + city.rivals);
  await page.screenshot({ path: path.join(SHOTS, '95-mobile-city.png'), timeout: 60000 });
  // 城市市场三页签（面板「更多 ›」）
  await tap('#cpMore');
  await waitSheet();
  let t = await sheetText();
  check('城市市场：广州市场页签', t.includes('广州') && t.length > 200, 'len=' + t.length);
  await openTab('天气与品类');
  t = await sheetText();
  check('城市市场：天气与品类页签（天气/品类热度/外卖堂食）', t.includes('今日天气') && t.includes('品类热度') && t.includes('外卖'), 'len=' + t.length);
  await openTab('价格与事件');
  t = await sheetText();
  check('城市市场：价格与事件页签（食材价格指数/城市事件）', t.includes('食材价格指数') && t.includes('城市事件'), 'len=' + t.length);
  await closeSheet();
  await tap('#cpClose');
  await page.waitForTimeout(400);

  // ---- 门店管理 ----
  await openNav('stores');
  t = await sheetText();
  const storeRows = await page.evaluate(() => document.querySelectorAll('#storeTbl .tabulator-row').length);
  check('门店管理：总览表 8 家档案店', storeRows === 8, 'rows=' + storeRows);
  const lowRated = await page.evaluate(() => (typeof BIZ !== 'undefined' && Array.isArray(BIZ.storesX) ? BIZ.storesX.some(s => (s.rating || 5) < 4) : false));
  check('门店管理：日均总营收 KPI + 差评预警仅在有评分<4 的店时出现', t.includes('日均总营收') && (!lowRated || t.includes('差评预警')), 'len=' + t.length + ' lowRated=' + lowRated);
  await page.locator('#stQ').fill('广州');
  await page.waitForTimeout(600);
  const storeRowsF = await page.evaluate(() => document.querySelectorAll('#storeTbl .tabulator-row').length);
  check('门店管理：搜索「广州」筛出 2 家', storeRowsF === 2, 'rows=' + storeRowsF);
  await page.locator('#stQ').fill('');
  await page.waitForTimeout(900);
  await tapFirstCell('#storeTbl', 0);
  await page.waitForTimeout(1000);
  t = await sheetText();
  check('单店详情：档案/近 14 天营收/本店菜单·今日销量前五/配送工作台', t.includes('店长') && t.includes('近 14 天营收') && t.includes('本店菜单') && t.includes('今日销量前五') && t.includes('配送工作台'), 'len=' + t.length);
  if (!t.includes('配送工作台')) await failShot('storedetail');
  await page.screenshot({ path: path.join(SHOTS, '95-mobile-stores.png'), timeout: 60000 });

  // ---- 经营分析 ----
  await openNav('analysis');
  t = await sheetText();
  check('经营分析：损益总览（合并损益表/净利润）', t.includes('合并损益表') && t.includes('净利润'), 'len=' + t.length);
  await openTab('单店对比');
  t = await sheetText();
  check('经营分析：单店对比（柱+线）', t.includes('各门店月营收'), 'len=' + t.length);
  await openTab('成本中心');
  t = await sheetText();
  // 成本中心两种合法状态（v2.18 总协调员裁定选 (a)，与 v218-mobile-verify
  // A2 同口径）：finMonthPL 成本行是写死的 6 个口径（食材成本/人力成本/租金/
  // 水电/其他运营/税费 + 成本合计），生产源码中不存在「营销推广」行——旧断言
  // 要求该行是按想象的渲染写的，任何账目状态都过不了；新鲜开局实测即 6 行
  // 完整成本明细（len=148，桌面手机一致），产品渲染是对的。partial 分支
  // （旧账只有营收与盈亏汇总、无成本明细时显示「没有成本明细，列不出成本
  // 构成」）保留给旧账口径，同样是合法产品状态，不是渲染失败。
  check('经营分析：成本中心（食材成本/人力成本/成本合计，或旧账 partial 空态）', t.includes('成本中心') && ((t.includes('食材成本') && t.includes('人力成本') && t.includes('成本合计')) || t.includes('没有成本明细，列不出成本构成')), 'len=' + t.length);
  await openTab('城市市场');
  t = await sheetText();
  check('经营分析：城市市场页签', t.includes('广州') && t.length > 200, 'len=' + t.length);

  // ---- 总部管理：总览密集表 ----
  await openNav('hq');
  const deptRows = await page.evaluate(() => document.querySelectorAll('#deptTbl .tabulator-row').length);
  t = await sheetText();
  check('总部总览：14 大中心密集表', deptRows === 14, 'rows=' + deptRows);
  check('总部总览：办公评分/效率/预算消耗/待审批列', t.includes('办公评分') && t.includes('待审批') && t.includes('工作台'), 'len=' + t.length);
  await page.screenshot({ path: path.join(SHOTS, '95-mobile-hq.png'), timeout: 60000 });
  // 组织架构
  await openTab('组织架构');
  t = await sheetText();
  check('总部：组织架构（创始人/CEO 办公室/各中心/华南大区）', t.includes('创始人') && t.includes('CEO 办公室') && t.includes('运营') && t.includes('华南大区'), 'len=' + t.length);

  // ---- 审批中心：完整链 + 按钮批准 + 左滑批准 + 执行付款 ----
  await openTab('审批中心');
  t = await sheetText();
  const apprChain = await page.evaluate((tt) => ({
    cards: document.querySelectorAll('#apprList .miniCard').length,
    chainLv: document.querySelectorAll('#apprList .apprChain .apprLv').length,
    hasForm: !!document.querySelector('#naGo'),
    kpi: tt.includes('待审批') && tt.includes('预算占用合计'),
  }), t);
  check('审批中心：待审批卡片列出', apprChain.cards > 0, 'cards=' + apprChain.cards);
  check('审批中心：完整审批链（多级 .apprLv）', apprChain.chainLv >= 2, 'levels=' + apprChain.chainLv);
  check('审批中心：发起审批表单 + 预算占用 KPI', apprChain.hasForm && apprChain.kpi, 'len=' + t.length);
  await page.screenshot({ path: path.join(SHOTS, '95-mobile-appr.png'), timeout: 60000 });
  const apprHist = () => page.evaluate(() => {
    const a = APPR.find(x => x.status === '待审批');
    return a ? { id: a.id, hist: a.history.length, pend: APPR.filter(x => x.status === '待审批').length, status: a.status } : { id: -1, hist: -1, pend: 0, status: '' };
  });
  const h0 = await apprHist();
  await tap('#apprList [data-ok]');
  /* v1.6：点「批准」开签字仪式，须在仪式里点「签名批准」记录才增长（探针已证游戏流正常） */
  await page.waitForFunction(() => !!document.querySelector('.imm-overlay'), null, { timeout: 10000 }).catch(() => {});
  await tap('.imm-opt[data-imm-opt="approve"]');
  await page.waitForFunction(() => !document.querySelector('.imm-overlay'), null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(700);
  const h1 = await apprHist();
  check('审批：点「批准」后审批记录增长 1 条', h1.hist === h0.hist + 1 || h1.pend === h0.pend - 1, JSON.stringify(h0) + ' → ' + JSON.stringify(h1));
  const h1b = await apprHist();
  await swipeCard(-150, '#apprList .miniCard:has([data-ok])'); /* 左滑直接 apprAct，不走仪式；须等仪式关掉再滑，否则手势落在弹层上；滑第一张待审批卡 */
  await page.waitForTimeout(800);
  const h2 = await apprHist();
  check('审批：左滑批准后审批记录再增长 1 条', h2.hist === h1b.hist + 1 || h2.pend === h1b.pend - 1, JSON.stringify(h1b) + ' → ' + JSON.stringify(h2));
  if (!(h2.hist === h1b.hist + 1 || h2.pend === h1b.pend - 1)) await failShot('swipe');
  // 同一单批到终点 → 切全部状态 → 执行付款（批准 ≠ 已付款）
  let targetId = (await apprHist()).id;
  for (let i = 0; i < 5 && targetId > 0; i++) {
    const st = await page.evaluate(id => { const a = APPR.find(x => x.id === id); return a ? a.status : ''; }, targetId);
    if (st !== '待审批') break;
    await tap(`#apprList [data-ok="${targetId}"]`);
    await page.waitForFunction(() => !!document.querySelector('.imm-overlay'), null, { timeout: 10000 }).catch(() => {});
    await tap('.imm-opt[data-imm-opt="approve"]'); /* 每级都要签一次 */
    await page.waitForFunction(() => !document.querySelector('.imm-overlay'), null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(700);
  }
  const targetStatus = await page.evaluate(id => { const a = APPR.find(x => x.id === id); return a ? { status: a.status, execDone: !!a.execDone } : null; }, targetId);
  check('审批：多级批完进入已批准待执行', !!targetStatus && targetStatus.status === '已批准', JSON.stringify(targetStatus));
  await page.selectOption('#afStatus', '');
  await page.waitForTimeout(700);
  t = await sheetText();
  const hasExec = await page.evaluate(id => !!document.querySelector(`#apprList [data-ex="${id}"]`), targetId);
  check('审批：已批准单现出执行按钮（批准 ≠ 已付款）', hasExec && t.includes('审批通过 ≠ 资金已支付'), 'hasExec=' + hasExec);
  if (hasExec) {
    await tap(`#apprList [data-ex="${targetId}"]`);
    await page.waitForTimeout(800);
    const afterExec = await page.evaluate(id => { const a = APPR.find(x => x.id === id); return a ? { status: a.status, execDone: !!a.execDone } : null; }, targetId);
    check('审批：点执行后付款/执行完成', !!afterExec && (afterExec.status === '已付款' || afterExec.status === '已执行') && afterExec.execDone === true, JSON.stringify(afterExec));
  } else {
    check('审批：点执行后付款/执行完成', false, '无执行按钮');
  }

  // ---- 跨部门系统：8 系统 → 项目管理 → 甘特图 ----
  await openTab('跨部门系统');
  t = await sheetText();
  const crossNames = ['企业审批中心', '企业项目管理中心', '企业会议管理中心', '企业制度管理中心', '企业档案中心', '企业任务督办中心', '企业绩效管理中心', '企业风险预警中心'];
  check('跨部门系统：8 大系统齐全', crossNames.every(n => t.includes(n)), 'len=' + t.length);
  await tapCardBtn('企业项目管理中心', '[data-sys]');
  await page.waitForTimeout(800);
  t = await sheetText();
  check('跨部门：项目管理中心（项目列表）', t.includes('项目') && t.length > 200, 'len=' + t.length);
  await tap('#sheetBody [data-open]');
  await page.waitForTimeout(900);
  t = await sheetText();
  const gantt = await page.evaluate(() => ({ has: !!document.querySelector('#sheetBody .gantt'), tabs: [...document.querySelectorAll('#sheetBody .miniCard h4')].map(h => h.textContent).join('|') }));
  check('项目详情：任务与甘特页签 + 甘特图', gantt.has && t.includes('甘特图'), JSON.stringify(gantt).slice(0, 160));
  if (!gantt.has) await failShot('gantt');
  await page.screenshot({ path: path.join(SHOTS, '95-mobile-gantt.png'), timeout: 60000 });

  // ---- 部门工作台：16 项内部导航 ----
  await openNav('hq');
  await page.waitForTimeout(500);
  await tapFirstCell('#deptTbl', 0);
  await page.waitForTimeout(900);
  t = await sheetText();
  const wbNavCount = await page.evaluate(() => document.querySelectorAll('#sheetBody .wbNav button').length);
  check('部门工作台：16 项内部导航', wbNavCount === 16, 'count=' + wbNavCount);
  check('部门工作台：负责人/编制/效率/预算', (t.includes('总监') || t.includes('办公室副主任')) && t.includes('编制') && t.includes('效率') && t.includes('月预算'), 'len=' + t.length);
  await tap('#sheetBody [data-wb="4"]');
  await page.waitForTimeout(800);
  t = await sheetText();
  check('部门工作台：项目管理页签', t.includes('项目') && t.length > 200, 'len=' + t.length);
  await tap('#sheetBody [data-wb="5"]');
  await page.waitForTimeout(800);
  t = await sheetText();
  check('部门工作台：审批管理页签', t.includes('审批') && t.length > 100, 'len=' + t.length);
  await tap('#bkHub');
  await page.waitForTimeout(700);
  t = await sheetText();
  check('部门工作台：返回总部总览', t.includes('行无疆总部') && (await page.evaluate(() => document.querySelectorAll('#deptTbl .tabulator-row').length)) === 14, 'len=' + t.length);

  // ---- 配送管理中心：10 模块（v1.5 平台运营并入，DLV_CENTER_MODS 共 10 项） ----
  await page.evaluate(() => { const h = document.querySelector('#deptTbl .tabulator-tableholder'); if (h) h.scrollTop = h.scrollHeight; });
  await page.waitForTimeout(500);
  const dlvRow = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#deptTbl .tabulator-row')];
    const i = rows.findIndex(r => (r.innerText || '').includes('配送管理中心'));
    return i;
  });
  check('总部总览：找到配送管理中心行', dlvRow >= 0, 'row=' + dlvRow);
  await tapFirstCell('#deptTbl', dlvRow);
  await page.waitForTimeout(900);
  t = await sheetText();
  const dlvMods = await page.evaluate(() => document.querySelectorAll('#sheetBody [data-dlvmod]').length);
  check('配送管理中心：10 模块齐全（含平台运营）', dlvMods === 10, 'mods=' + dlvMods);
  check('配送管理中心：今日配送 KPI', t.includes('今日配送') || t.includes('在途'), 'len=' + t.length);
  await tapText('#sheetBody [data-dlvmod]', '订单调度');
  await page.waitForTimeout(800);
  t = await sheetText();
  check('配送管理中心：订单调度（在途订单表）', t.includes('在途') && t.length > 200, 'len=' + t.length);
  await tapText('#sheetBody [data-dlvmod]', '配送费用');
  await page.waitForTimeout(800);
  t = await sheetText();
  check('配送管理中心：配送费用（毛利台账）', t.includes('配送毛利') && t.includes('菜品收入'), 'len=' + t.length);
  // 在城市地图上看：关弹层回地图（手机有意分歧，见 mobile-shell.js）
  await tapText('#sheetBody [data-dlvmod]', '实时配送地图');
  await page.waitForTimeout(800);
  await tap('#dlvOpenMap');
  await page.waitForTimeout(800);
  const mapBack = await page.evaluate(() => !document.querySelector('#sheetWrap').classList.contains('on') && !!document.querySelector('#crMap canvas'));
  check('配送管理中心：「在城市地图上看」关弹层回地图', mapBack);

  // ---- 供应链 ----
  await openNav('supply');
  t = await sheetText();
  check('供应链：库存监控（中央仓/青菜告急/一键补货）', t.includes('中央仓库存监控') && t.includes('青菜') && t.includes('一键补货'), 'len=' + t.length);
  await openTab('采购订单');
  t = await sheetText();
  check('供应链：采购订单（PO-2026-0841/批准）', t.includes('PO-2026-0841') && t.includes('批准'), 'len=' + t.length);
  await openTab('价格行情');
  await page.waitForTimeout(600);
  t = await sheetText();
  check('供应链：价格行情（标题 + 价格曲线图）', t.includes('主要食材价格') && await page.evaluate(() => !!document.querySelector('#chPrice canvas')), 'len=' + t.length);
  await openTab('供应商');
  await page.waitForTimeout(600);
  const supRows = await page.evaluate(() => document.querySelectorAll('#supTbl .tabulator-row').length);
  check('供应链：供应商表', supRows >= 4, 'rows=' + supRows);

  // ---- 配送三页签 ----
  await openNav('delivery');
  t = await sheetText();
  check('配送：今日订单页签（今日配送 KPI/在途订单/来一单）', t.includes('今日配送') && t.includes('在途订单') && t.includes('来一单外卖'), 'len=' + t.length);
  await openTab('骑手');
  t = await sheetText();
  check('配送：骑手页签（骑手 · N 人）', /骑手 · \d+ 人/.test(t), 'len=' + t.length);
  await openTab('费用结算');
  t = await sheetText();
  check('配送：费用结算页签（菜品收入/配送毛利）', t.includes('菜品收入') && t.includes('配送毛利'), 'len=' + t.length);
  await page.screenshot({ path: path.join(SHOTS, '95-mobile-delivery.png'), timeout: 60000 });

  // ---- 人才管理：8 页签 ----
  await openNav('hr');
  t = await sheetText();
  check('人才管理：人才总览（总部在岗/人力健康/离职风险）', t.includes('总部在岗') && t.includes('部门人力健康') && t.includes('离职风险'), 'len=' + t.length);
  await openTab('员工档案');
  await page.waitForTimeout(700);
  const empRows = await page.evaluate(() => document.querySelectorAll('#empTbl .tabulator-row').length);
  check('人才管理：员工档案表（分页 15 行）', empRows === 15, 'rows=' + empRows);
  await tap('#empTbl [data-prof]');
  await page.waitForTimeout(800);
  t = await sheetText();
  check('人才管理：员工档案详情（性格五维/学历/人际关系）', t.includes('性格五维') && t.includes('学历与工作经历') && t.includes('人际关系'), 'len=' + t.length);
  const portraitImgs = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('#sheetBody img')].filter(i => (i.getAttribute('src') || '').includes('assets/portraits/'));
    return { total: imgs.length, loaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length, src: imgs.length ? imgs[0].getAttribute('src') : '' };
  });
  check('人才管理：员工头像 <img> 真加载（assets/portraits/*.webp，naturalWidth>0）', portraitImgs.total >= 1 && portraitImgs.loaded >= 1, JSON.stringify(portraitImgs));
  await tap('#bkRoster');
  await page.waitForTimeout(700);
  await openTab('薪酬与协作');
  await page.waitForTimeout(700);
  const heatCells = await page.evaluate(() => document.querySelectorAll('#sheetBody .heatC').length);
  check('人才管理：协作矩阵 14×14（196 格）', heatCells === 196, 'cells=' + heatCells);
  await page.screenshot({ path: path.join(SHOTS, '95-mobile-matrix.png'), timeout: 60000 });
  const heatMsg0 = await page.evaluate(() => (document.querySelector('#heatMsg') || {}).textContent || '');
  const heatLoc = page.locator('#sheetBody .heatC').nth(1); // 第 1 行第 2 格（首个非对角格）
  const heatBox = await stableBox(heatLoc);
  await waitNoToast();
  await page.touchscreen.tap(heatBox.x + heatBox.width / 2, heatBox.y + heatBox.height / 2);
  await page.waitForTimeout(600);
  const heatMsg1 = await page.evaluate(() => (document.querySelector('#heatMsg') || {}).textContent || '');
  check('人才管理：点协作矩阵格子出两部门详情', heatMsg1 !== heatMsg0 && heatMsg1.includes('协作效率'), heatMsg1.slice(0, 60));
  await openTab('企业生态');
  await page.waitForTimeout(700);
  t = await sheetText();
  check('人才管理：企业生态页签（企业实时动态/自主行动/关系网络）', t.includes('企业实时动态') && t.includes('自主行动进行中') && t.includes('关系网络'), 'len=' + t.length);

  // ---- 营销活动 ----
  await openNav('market');
  t = await sheetText();
  check('营销活动：进行中活动（新建表单/抖音团购）', t.includes('新建营销活动') && t.includes('抖音团购'), 'len=' + t.length);
  await openTab('会员 CRM');
  t = await sheetText();
  check('营销活动：会员 CRM（124,380 会员/复购率）', t.includes('会员总数') && t.includes('124,380') && t.includes('复购率'), 'len=' + t.length);
  await openTab('口碑评价');
  t = await sheetText();
  check('营销活动：口碑评价（差评需处理）', t.includes('出餐快') && t.includes('差评'), 'len=' + t.length);
  await openTab('竞品情报');
  t = await sheetText();
  check('营销活动：竞品情报（粤陈记/威胁等级）', t.includes('粤陈记') && t.includes('威胁等级'), 'len=' + t.length);

  // ---- 城市发展：全国版图 / 选址 / 开店管线 ----
  await openNav('develop');
  t = await sheetText();
  check('城市发展：全国版图（中国地图/城市布局）', t.includes('全国布局版图') && t.includes('广州') && await page.evaluate(() => !!document.querySelector('#cnMap')), 'len=' + t.length);
  await openTab('选址评估');
  t = await sheetText();
  check('城市发展：选址评估（候选铺位/立项）', t.includes('候选铺位评估') && t.includes('立项'), 'len=' + t.length);
  await openTab('开店管线');
  t = await sheetText();
  check('城市发展：开店管线（新建计划表单/在建看板）', t.includes('新建门店计划') && t.includes('在建项目'), 'len=' + t.length);
  await page.screenshot({ path: path.join(SHOTS, '95-mobile-develop.png'), timeout: 60000 });
  // 立项 1 家广州店再取消（走通 8 站接力的入口与取消）
  await page.selectOption('#npCity', '广州');
  await page.locator('#npCount').fill('1');
  await page.waitForTimeout(300);
  await tap('#npGo');
  await page.waitForTimeout(800);
  t = await sheetText();
  check('城市发展：立项广州 1 家店进管线', t.includes('广州 · 1 家直营店') && t.includes('扩张计划审批'), 'len=' + t.length);
  await tap('#planList [data-act="cancel"]');
  await page.waitForTimeout(800);
  t = await sheetText();
  check('城市发展：取消计划进已取消', t.includes('已取消'), 'len=' + t.length);

  // ---- 系统设置：云同步 ----
  await openNav('settings');
  t = await sheetText();
  const cloud = await page.evaluate(() => ({
    api: (typeof window.TwinCloud !== 'undefined' && window.TwinCloud && typeof window.TwinCloud.status === 'function' && typeof window.TwinCloud.syncNow === 'function'),
    status: (() => { try { return window.TwinCloud.status(); } catch (e) { return null; } })(),
    hasTgl: !!document.querySelector('#cloudTgl'),
    hasBox: !!document.querySelector('#cloudBox'),
  }));
  check('系统设置：云同步开关 + 云同步盒子', cloud.hasTgl && cloud.hasBox, 'len=' + t.length);
  check('系统设置：云同步模块已接（TwinCloud.status/syncNow 存在，未登录）', cloud.api === true && cloud.status && cloud.status.loggedIn === false, JSON.stringify(cloud.status));
  const ver = await page.evaluate(() => (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : 'v1.6'));
  check('系统设置：版本 ' + ver + ' + 保存进度按钮', t.includes(ver) && await page.evaluate(() => !!document.querySelector('#btnSaveSettings')), 'len=' + t.length);
  await tap('#btnSaveSettings');
  await page.waitForTimeout(700);
  const saveInfo = await page.evaluate(() => (document.querySelector('#saveInfo') || {}).textContent || '');
  check('系统设置：点保存进度写本地存档', saveInfo.includes('已保存'), saveInfo);

  // ---- 触控目标抽查（≥44px） ----
  await openNav('stores');
  const touch = await page.evaluate(() => {
    const bad = [];
    const sample = [
      ...[...document.querySelectorAll('#sheetTabs button')].slice(0, 2),
      ...[...document.querySelectorAll('#top .tbtn')].slice(0, 4),
      document.querySelector('#sheetX'),
      ...[...document.querySelectorAll('#sheetBody .actBtn')].slice(0, 3),
    ].filter(Boolean);
    sample.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.height < 44 || r.width < 44) bad.push((el.id || el.className || el.tagName) + ':' + Math.round(r.width) + 'x' + Math.round(r.height));
    });
    return { n: sample.length, bad };
  });
  check('触控：抽查页签/顶栏/关闭/操作按钮 ≥44px', touch.bad.length === 0, 'n=' + touch.n + ' bad=' + touch.bad.join(','));
  await closeSheet();
  await tap('#btnMenu');
  await page.waitForTimeout(400);
  const railTouch = await page.evaluate(() => {
    const bad = [];
    document.querySelectorAll('#rail button').forEach(b => {
      const r = b.getBoundingClientRect();
      if (r.height < 44) bad.push((b.dataset.k || '') + ':' + Math.round(r.height));
    });
    return bad;
  });
  check('触控：左导航 11 项高度 ≥44px', railTouch.length === 0, 'bad=' + railTouch.join(','));
  await tap('#rail button[data-k="map"]');
  await page.waitForTimeout(500);

  // ---- 本地存档：手机端写入格式 ----
  const save1 = await readSave();
  check('存档：手机端已写 twin_save_v1（format=1）', !!save1 && save1.format === 1 && save1.stores === 8, JSON.stringify(save1));

  // ---- PC 开店 → 手机端看到同一家店（同一浏览器 localStorage，同源） ----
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
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click()); /* 先 DOM 暂停，再处理重载后开局弹层 */
  await page.waitForTimeout(300);
  const dismissed2 = await dismissOverlays(25); /* 重载后开局弹层可能再弹，先处理再点暂停 */
  if (dismissed2.length) console.log('     重载后开局弹层已处理 ' + dismissed2.length + ' 个：' + dismissed2.join(' | ').slice(0, 200));
  await openNav('stores');
  const mobileSees = await page.evaluate(() => ({
    count: document.querySelectorAll('#storeTbl .tabulator-row').length,
    text: (document.querySelector('#sheetBody') || {}).innerText || '',
  }));
  check('手机端：看到电脑端开的同一家店', mobileSees.count === 9 && mobileSees.text.includes('行无疆·手机验证店'), 'count=' + mobileSees.count);
  if (mobileSees.count !== 9) await failShot('crosssave');

  // ---- 反向：手机端保存 → 电脑端读到 ----
  await closeSheet();
  await tap('#btnSave');
  await page.waitForTimeout(800);
  await gotoTwin();
  const pcSees = await page.evaluate(() => {
    try { return { list: GAME.sel.storeList().length, has: GAME.sel.storeList().some(s => s.name === '行无疆·手机验证店') }; }
    catch (e) { return { error: String(e) }; }
  });
  check('电脑端：读到手机端保存的同一家店', pcSees.has === true && pcSees.list === 9, JSON.stringify(pcSees));

  // ---- 横屏 932×430：10 项导航 ----
  console.log('[mobile-verify] 横屏 932×430 复核');
  const page2 = await ctx.newPage();
  page2.on('pageerror', e => pageErrors.push('932: ' + e.message.slice(0, 200)));
  await page2.setViewportSize({ width: 932, height: 430 });
  await page2.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page2.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page2.waitForTimeout(1500);
  const NAV_TITLES = { stores: '门店管理', analysis: '经营分析', hq: '行无疆总部', supply: '供应链', delivery: '配送', hr: '人才管理', market: '营销活动', develop: '城市发展', settings: '系统设置' };
  const waitNoToast2 = () => page2.waitForFunction(() => {
    const t = document.querySelector('#toast');
    const st = document.querySelector('#sheetToast');
    return (!t || !t.classList.contains('on')) && (!st || !st.classList.contains('on'));
  }, null, { timeout: 9000 }).catch(() => {});
  /* page2 与 page（844 主页面）双 WebGL 地图同跑时，boundingBox 的「等元素稳定」
     依赖的 rAF 被饿死，元素明明静止可见也会 30s 超时（2026-12-04 实测复现）。
     box2 先走 boundingBox，超时则退回 evaluate 取真实 rect 并用 elementFromPoint
     校验命中点（与 stableBox 同口径）；后续仍是 touchscreen.tap 真实点按。 */
  const box2 = async (loc) => {
    const b = await loc.boundingBox({ timeout: 8000 }).catch(() => null);
    if (b) return b;
    for (let i = 0; i < 2; i++) {
      const r = await loc.evaluate(el => {
        const rc = el.getBoundingClientRect();
        if (!rc.width || !rc.height) return null;
        const hit = document.elementFromPoint(rc.x + rc.width / 2, rc.y + rc.height / 2);
        return (hit && (hit === el || el.contains(hit))) ? { x: rc.x, y: rc.y, width: rc.width, height: rc.height } : null;
      }).catch(() => null);
      if (r) return r;
      await page2.waitForTimeout(600);
    }
    return null;
  };
  for (const [key, title] of Object.entries(NAV_TITLES)) {
    await waitNoToast2();
    const menuBox = await box2(page2.locator('#btnMenu'));
    if (!menuBox) { check(`932×430：打开「${title}」`, false, '菜单按钮无包围盒'); continue; }
    await page2.touchscreen.tap(menuBox.x + menuBox.width / 2, menuBox.y + menuBox.height / 2);
    await page2.waitForTimeout(400);
    await waitNoToast2();
    // 导航栏是横向滚动条：最后一项「系统设置」初始有一半在视口外，须先横向滚进来再点
    await page2.locator(`#rail button[data-k="${key}"]`).evaluate(el => el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' })).catch(() => {});
    await page2.waitForTimeout(300);
    const box = await box2(page2.locator(`#rail button[data-k="${key}"]`));
    if (!box) { check(`932×430：打开「${title}」`, false, '导航按钮无包围盒'); continue; }
    await page2.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page2.waitForTimeout(900);
    const got = await page2.evaluate(() => ({ on: document.querySelector('#sheetWrap').classList.contains('on'), title: (document.querySelector('#sheetTitle') || {}).textContent || '' }));
    check(`932×430：打开「${title}」`, got.on && got.title === title, got.title + (got.on ? '' : '（弹层未开）'));
    if (!got.on || got.title !== title) await failShot('nav932-' + key);
    if (got.on) {
      const xBox = await box2(page2.locator('#sheetX'));
      if (xBox) await page2.touchscreen.tap(xBox.x + xBox.width / 2, xBox.y + xBox.height / 2);
      await page2.waitForTimeout(400);
    }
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
  try {
    await page3.screenshot({ path: path.join(SHOTS, '95-mobile-portrait.png'), timeout: 60000 });
  } catch (e) {
    console.log('     竖屏截图重试…');
    await page3.waitForTimeout(1500);
    await page3.screenshot({ path: path.join(SHOTS, '95-mobile-portrait.png'), timeout: 60000 }).catch(err => console.log('     竖屏截图失败（仅留证）：' + String(err && err.message ? err.message : err).slice(0, 120)));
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
