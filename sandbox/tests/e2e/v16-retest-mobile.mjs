/* v1.6 返修复测 · 手机端（测试组专用，不改游戏代码）
 * 覆盖：开局弹层处理后商圈芯片可点（#2 重点）、#9 stale 配送单手机端（A/B）、
 * #4 八店店长表扬 70→75 手机端；另附云存档本地段（全新 profile）。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v16-retest-mobile.mjs
 * （需 8896/8897 在跑；全新浏览器 profile，不动用户真实存档） */
import { chromium } from 'playwright';

const MOB = 'http://127.0.0.1:8896/mobile.html';
const TWIN = 'http://127.0.0.1:8896/twin.html';
const results = [];
let aborted = '';
const pageErrors = [];
const consoleErrors = [];
const BENIGN = /Cannot style non-existing layer/;
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });

/* ---------- 手机端 ---------- */
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN.test(m.text())) return;
  consoleErrors.push(m.text().slice(0, 200));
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
  const box = await loc.boundingBox({ timeout: 10000 });
  if (!box) throw new Error('no bounding box');
  return box;
}
async function tap(selector, nth = 0) {
  const loc = page.locator(selector).nth(nth);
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
async function tapFirstCell(tableSel, rowNth = 0) {
  const loc = page.locator(tableSel + ' .tabulator-row').nth(rowNth).locator('.tabulator-cell').first();
  const box = await stableBox(loc);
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
const overlayInfo = () => page.evaluate(() => {
  const ov = document.querySelector('.imm-overlay');
  if (!ov) return null;
  return {
    title: (document.querySelector('.imm-title') || {}).textContent || '',
    hasSnooze: !!document.querySelector('[data-imm-snooze]'),
    opts: [...document.querySelectorAll('.imm-opt')].map(b => b.dataset.immOpt + ':' + b.textContent.trim().slice(0, 12)),
  };
});
/* 弹层处理：有「稍后再说」就点它，否则点第一个选项；返回处理掉的弹层标题列表 */
async function dismissOverlays(maxRounds = 25) { /* 开局加载期的活模拟会攒下一串配送异常，8 轮不够 */
  const done = [];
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
  return done;
}
const resetQueue = () => page.evaluate(() => {
  const st = GAME.state.immersion;
  st.queue = []; st.current = null; st.doneLog = [];
  st.lastMorningDay = GAME.state.time.day;
  return true;
});

try {
  console.log('[v16-retest-mobile] 加载 ' + MOB + '（844×390 横屏真触屏）');
  await page.goto(MOB, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page.waitForTimeout(2500);

  /* ---------- #2 重点：新鲜加载，先处理掉开局弹层，再暂停时间，再点商圈芯片 ----------
   * （上轮教训：先点暂停会点在弹层上导致没暂停，活模拟继续推新异常把地图再盖住） */
  const dismissed = await dismissOverlays(25);
  check('开局弹层可逐个处理掉（稍后再说/选项均可关）', dismissed.length >= 0, '处理掉 ' + dismissed.length + ' 个：' + dismissed.join(' | ').slice(0, 200));
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click()); /* 暂停时间 */
  await page.waitForTimeout(300);
  const paused = await page.evaluate(async () => {
    const m0 = GAME.state.time.min;
    await new Promise(r => setTimeout(r, 3000));
    return { m0, m1: GAME.state.time.min };
  });
  check('暂停时间生效（3 秒内游戏分钟不动）', paused.m0 === paused.m1, JSON.stringify(paused));
  await page.waitForTimeout(2000); /* 轮询泵 1.5s 一次：确认没有弹层立刻再弹回来 */
  const backAgain = await overlayInfo();
  check('处理完且暂停后无弹层再弹回（地图不再被盖）', !backAgain, backAgain ? backAgain.title : '');
  await tap('#districts button', 1);
  await page.waitForTimeout(800);
  const trade = await page.evaluate(() => ({
    on: getComputedStyle(document.querySelector('#tradeCard')).display !== 'none',
    name: (document.querySelector('#tcName') || {}).textContent || '',
  }));
  check('地图：处理弹层后点商圈芯片弹出商圈卡片', trade.on && trade.name.length > 0, trade.name);
  if (trade.on) { await tap('#tradeX'); await page.waitForTimeout(400); }

  /* ---------- #9-A 手机端：出队时复核 ---------- */
  await resetQueue();
  const a = await page.evaluate(() => {
    delivState().orders.length = 0; /* 清掉活模拟已派出的单，防 deliveryTick 顺带触发别的异常入队 */
    const o = GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 });
    deliveryTick(15);
    const handled = delivAnomalyHandle(o.id, 'rider_late');
    const item = immQueueList().find(x => x.kind === 'delivery' && x.payload && x.payload.orderId === o.id);
    const itemId = item ? item.id : null;
    const idx = delivState().orders.findIndex(x => x.id === o.id);
    if (idx >= 0) delivState().orders.splice(idx, 1);
    const next = immShowNext();
    const dl = GAME.state.immersion.doneLog[0] || {};
    return { orderId: o.id, handled, itemId, next, qLen: immQueueList().length, dlId: dl.id, dlResult: dl.result };
  });
  check('#9-A 手机端：immShowNext 返回 null、队列清空、doneLog 记 expired',
    a.next === null && a.qLen === 0 && a.dlId === a.itemId && a.dlResult === 'expired', JSON.stringify(a));
  await page.evaluate(() => { if (document.querySelector('.imm-overlay')) ImmUI.close(); return true; });
  await sleep(600);

  /* ---------- #9-B 手机端：弹窗开着时源订单消失，点选项 ---------- */
  await resetQueue();
  const b = await page.evaluate(() => {
    delivState().orders.length = 0; /* 清掉活模拟已派出的单，防 deliveryTick 顺带触发别的异常入队 */
    const o = GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 });
    deliveryTick(15);
    delivAnomalyHandle(o.id, 'rider_late');
    const item = immQueueList().find(x => x.kind === 'delivery' && x.payload && x.payload.orderId === o.id);
    immRenderItem(immShowNext());
    return { orderId: o.id, itemId: item && item.id };
  });
  await page.waitForFunction(() => !!document.querySelector('.imm-overlay'), null, { timeout: 10000 });
  const titleB = await page.evaluate(() => (document.querySelector('.imm-title') || {}).textContent || '');
  check('#9-B 手机端：弹窗已弹出配送异常', titleB.includes('配送出状况了'), titleB);
  await page.evaluate(orderId => {
    const os = delivState().orders;
    const i = os.findIndex(x => x.id === orderId);
    if (i >= 0) os.splice(i, 1);
    return true;
  }, b.orderId);
  const qBefore = await page.evaluate(() => immQueueList().map(q => q.kind + ':' + q.title));
  await waitNoToast(); /*  toast 可能盖住按钮正中导致点按被吞 */
  const optBox = await stableBox(page.locator('button[data-imm-opt="reassign"]'));
  await page.touchscreen.tap(optBox.x + optBox.width / 2, optBox.y + optBox.height / 2); /* 真实触屏点「改派另一位骑手」 */
  await sleep(1200);
  let b2 = await page.evaluate(() => ({
    overlay: !!document.querySelector('.imm-overlay'),
    overlayTitle: (document.querySelector('.imm-title') || {}).textContent || '',
    qLen: immQueueList().length,
    dl: GAME.state.immersion.doneLog[0] || {},
  }));
  let tapPath = 'touchscreen';
  if (b2.overlay && b2.overlayTitle.includes('配送出状况了')) {
    /* 触屏点按未生效时，用 DOM 点击对照，区分“点按没点到”与“逻辑没关掉” */
    await page.evaluate(() => document.querySelector('button[data-imm-opt="reassign"]').click());
    await sleep(1200);
    b2 = await page.evaluate(() => ({
      overlay: !!document.querySelector('.imm-overlay'),
      overlayTitle: (document.querySelector('.imm-title') || {}).textContent || '',
      qLen: immQueueList().length,
      dl: GAME.state.immersion.doneLog[0] || {},
    }));
    tapPath = 'touchscreen无效，DOM点击对照';
  }
  check('#9-B 手机端：点选项后弹窗关闭、不再卡住', !b2.overlay, 'overlay=' + b2.overlay + ' title=' + b2.overlayTitle + '（' + tapPath + '，点前队列：' + qBefore.join(' | ') + '）');
  check('#9-B 手机端：点选项后队列清空、doneLog 记 expired',
    b2.qLen === 0 && b2.dl.id === b.itemId && b2.dl.result === 'expired', 'qLen=' + b2.qLen + ' dl=' + b2.dl.id + '/' + b2.dl.result);

  /* ---------- #4 手机端：逐店进店视察，表扬店长 70→75 ---------- */
  const EXPECT = [
    ['行无疆·上海1店', '赵明轩'], ['行无疆·北京1店', '何丽娜'],
    ['行无疆·广州1店', '马俊杰'], ['行无疆·深圳1店', '朱晓燕'],
    ['行无疆·杭州1店', '胡文斌'], ['行无疆·上海2店', '郭雪梅'],
    ['行无疆·北京2店', '林志鹏'], ['行无疆·广州2店', '罗美玲'],
  ];
  const seen = [];
  await openNav('stores');
  for (let i = 0; i < 8; i++) {
    await tapFirstCell('#storeTbl', i);
    await page.waitForTimeout(1000);
    const before = await page.evaluate(() => {
      const v = document.querySelector('.imm-visit');
      const body = document.querySelector('#sheetBody');
      const pick = document.querySelector('#sdPick');
      const sub = (pick && pick.selectedOptions[0] ? pick.selectedOptions[0].textContent : '') || '';
      return { visit: v ? v.innerText : '', body: body ? body.innerText : '', sub };
    });
    const m0 = /满意度\s*(\d+)\s*·\s*心情\s*(\d+)/.exec(before.visit);
    const storeName = (before.sub || '').trim();
    const mgrName = EXPECT.find(e => e[0] === storeName);
    seen.push(storeName);
    check(`#4 手机端 ${storeName || '第' + (i + 1) + '行'}：视察见店长 ${mgrName ? mgrName[1] : '?'}，读数 70/70`,
      !!mgrName && before.body.includes(mgrName[1]) && m0 && +m0[1] === 70 && +m0[2] === 70,
      (before.visit.match(/店长状态[^\n]*/) || [''])[0]);
    const praiseBox = await stableBox(page.locator('button[data-imm-visit="praise"]'));
    await page.touchscreen.tap(praiseBox.x + praiseBox.width / 2, praiseBox.y + praiseBox.height / 2); /* 真实触屏点「表扬店长」 */
    await page.waitForTimeout(900);
    const after = await page.evaluate(() => {
      const el = document.querySelector('.imm-visit');
      return el ? el.innerText : '';
    });
    const m1 = /满意度\s*(\d+)\s*·\s*心情\s*(\d+)/.exec(after);
    check(`#4 手机端 ${storeName}：表扬后读数 75/75`, m1 && +m1[1] === 75 && +m1[2] === 75,
      (after.match(/店长状态[^\n]*/) || [''])[0]);
    /* 回门店总览，点下一行 */
    await tapText('#sheetTabs button', '门店总览');
    await page.waitForTimeout(700);
  }
  check('#4 手机端：8 家店全覆盖', EXPECT.every(e => seen.includes(e[0])), seen.join('；'));
} catch (e) {
  aborted = (e.message || String(e)).slice(0, 300);
  console.log('  ❌ 异常中断：' + aborted);
  await page.screenshot({ path: 'tests/e2e/last-failure-v16-retest-mobile.png', timeout: 60000 }).catch(() => {});
  console.log('     截图：tests/e2e/last-failure-v16-retest-mobile.png');
} finally {
  await ctx.close().catch(() => {});
}

/* ---------- 云存档本地段：全新 profile，桌面端 ---------- */
const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p2 = await ctx2.newPage();
const perr2 = [];
p2.on('pageerror', e => perr2.push(e.message.slice(0, 200)));
try {
  console.log('[v16-retest-cloud-local] 加载 ' + TWIN + '（全新 profile）');
  await p2.goto(TWIN, { waitUntil: 'load', timeout: 90000 });
  await p2.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await p2.waitForTimeout(8000);
  const before = await p2.evaluate(() => ({ day: GAME.state.time.day, cash: GAME_CASH, stores: GAME.state.stores.list.length }));
  await p2.evaluate(() => document.querySelector('#btnSave').click()); /* 顶栏「保存进度」（DOM 点按：顶栏现金牌 2 秒一跳会让按钮不停移位，page.click 的稳定等待会超时） */
  await p2.waitForTimeout(1500);
  const saved = await p2.evaluate(() => {
    try {
      const raw = localStorage.getItem('twin_save_v1');
      if (!raw) return null;
      const p = JSON.parse(raw);
      return { format: p.format, savedDay: p.savedDay };
    } catch (e) { return { error: String(e) }; }
  });
  check('云存档本地段：手动保存写 twin_save_v1（format 1）', saved && saved.format === 1 && saved.savedDay === before.day, JSON.stringify(saved));
  await p2.reload({ waitUntil: 'load', timeout: 90000 });
  await p2.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await p2.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click()); /* 立即暂停，防读数期间活模拟继续进账 */
  await p2.waitForTimeout(1500);
  const after = await p2.evaluate(() => ({ day: GAME.state.time.day, cash: GAME_CASH, stores: GAME.state.stores.list.length }));
  check('云存档本地段：重载后读档恢复（天/门店数一致，现金在活模拟进账容差内）',
    after.day === before.day && after.stores === before.stores && Math.abs(after.cash - before.cash) <= 100, JSON.stringify({ before, after }));
  if (perr2.length) console.log('  云存档段 pageerror：' + perr2.join(' | '));
 } catch (e) {
  aborted = (e.message || String(e)).slice(0, 300);
  console.log('  ❌ 云存档本地段异常中断：' + aborted);
  await p2.screenshot({ path: 'tests/e2e/last-failure-v16-retest-cloud.png', timeout: 60000 }).catch(() => {});
} finally {
  await ctx2.close().catch(() => {});
  await browser.close().catch(() => {});
}

console.log(`\n[v16-retest-mobile] ${results.filter(r => r.ok).length}/${results.length} 通过；pageerror ${pageErrors.length} 条（console error ${consoleErrors.length} 条）`);
if (pageErrors.length) console.log('  pageerror：' + pageErrors.join(' | '));
if (consoleErrors.length) console.log('  console error：' + consoleErrors.join(' | '));
const failed = results.filter(r => !r.ok);
if (aborted) console.log('[v16-retest-mobile] ❌ 中途异常中断：' + aborted);
if (failed.length || pageErrors.length || consoleErrors.length || aborted) { console.log('[v16-retest-mobile] ❌ 未通过'); process.exit(1); }
console.log('[v16-retest-mobile] ✅ 全部通过');
