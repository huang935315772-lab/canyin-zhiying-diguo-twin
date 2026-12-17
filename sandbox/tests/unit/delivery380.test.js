/* twin v3.80 · 外卖抽佣怎么传到账上（delivery380.js）：
 * 选店→外卖占比/抽佣四截/配送费/包装暂缺→每单到手对
 * 堂食→毛利与现金（净应收/待结/自家台账/本月利润）→
 * 平台骑手店长总部关系→两头机会成本，只读现账、暂缺
 * 明说不编、平台单与自家台账不相加；亲手谈抽佣准备
 * 或自营配送试点（两步确认、只走公司现金 misc 科目一
 * 处出口挂店号留单号凭证、同店隔三十天、拒绝零副作
 * 用、只记记录不改费率不开入口不切单）；一个月回看。
 * 只看不落键、读档清洗防假记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。广州1店近三十天平台单
 * 100 单：每单总价 ¥50、顾客付 ¥48、商家应收 ¥49，技
 * 术服务费 ¥3、履约费 ¥5、调度费 ¥2、商家满减 ¥1，
 * 每单抽走 ¥11、到手净应收 ¥39；合计抽走 ¥1,100、实
 * 际抽走 22.0%、净应收 ¥3,900。流水外卖占 30.0%，堂
 * 食每位到店客人 ¥35。深圳1店 20 单抽走 ¥120，成都
 * 1店只有 5 单。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'delivery380.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', seats: 60, staff: 14, revenue: 10000, rating: 4.5,
      mgr: '陈小梅', lat: 23.130, lng: 113.320, openDay: 50 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', zone: '南山', kind: '茶饮',
      status: '营业中', seats: 40, staff: 11, revenue: 7000, rating: 4.5,
      mgr: '王芳', lat: 22.540, lng: 114.060, openDay: 55 },
    { id: 3, name: '行无疆·成都1店', city: '成都', zone: '锦江', kind: '火锅',
      status: '营业中', seats: 80, staff: 16, revenue: 11000, rating: 4.6,
      mgr: '赵磊', lat: 30.660, lng: 104.060, openDay: 40 }
  ];
  GAME.state.money.journal = [];
  for (var d = 185; d <= 214; d++) {
    GAME.state.money.journal.push({ day: d, acct: 'rev_store',
      amountC: 700000, memo: '门店营收', bizRef: { type: 'store', id: 1 } });
    GAME.state.money.journal.push({ day: d, acct: 'rev_dlv',
      amountC: 300000, memo: '外卖营收', bizRef: { type: 'store', id: 1 } });
    GAME.state.money.journal.push({ day: d, acct: 'rev_store',
      amountC: 600000, memo: '门店营收', bizRef: { type: 'store', id: 2 } });
    GAME.state.money.journal.push({ day: d, acct: 'rev_dlv',
      amountC: 100000, memo: '外卖营收', bizRef: { type: 'store', id: 2 } });
  }
  GAME.state.sim2 = { cust: { dayStats: {} } };
  for (var d2 = 185; d2 <= 214; d2++) {
    GAME.state.sim2.cust.dayStats[d2] = {
      1: { arrived: 200 }, 2: { arrived: 150 } };
  }
  var orders = [];
  for (var i = 0; i < 100; i++) {
    orders.push({ id: 'PO' + i, day: 214 - (i % 30), storeId: 1,
      platformId: 'meituan', fulfillMode: 'platform',
      amount: 50, customerPaid: 48, merchantReceivable: 49,
      techFee: 3, fulfillFee: 5, dispatchFee: 2, merchantSubsidy: 1,
      netReceivable: 39, status: '待结' });
  }
  for (var j = 0; j < 20; j++) {
    orders.push({ id: 'PE' + j, day: 214 - (j % 30), storeId: 2,
      platformId: 'eleme', fulfillMode: 'self',
      amount: 40, customerPaid: 40, merchantReceivable: 40,
      techFee: 2, fulfillFee: 4, dispatchFee: 0, merchantSubsidy: 0,
      netReceivable: 34, status: '待结' });
  }
  for (var k = 0; k < 5; k++) {
    orders.push({ id: 'PC' + k, day: 214, storeId: 3,
      platformId: 'meituan', fulfillMode: 'platform',
      amount: 60, customerPaid: 60, merchantReceivable: 60,
      techFee: 4, fulfillFee: 6, dispatchFee: 0, merchantSubsidy: 0,
      netReceivable: 50, status: '待结' });
  }
  GAME.state.platforms = {
    channels: [
      { id: 'meituan', name: '美团外卖', state: '营业中' },
      { id: 'eleme', name: '饿了么', state: '营业中' } ],
    contracts: [
      { id: 'C1', platformId: 'meituan', status: '生效',
        commission: 6.8, techFee: 0.068, settleDays: 7 },
      { id: 'C2', platformId: 'eleme', status: '生效',
        commission: 6.0, techFee: 0.06, settleDays: 3 } ],
    storefronts: [
      { storeId: 1, platformId: 'meituan', status: '营业中',
        fulfillMode: 'platform', rating: 4.6, onTimeRate: 0.95 },
      { storeId: 2, platformId: 'eleme', status: '营业中',
        fulfillMode: 'self', rating: 4.4, onTimeRate: 0.92 } ],
    orders: orders,
    settlements: [
      { id: 'PS1', platformId: 'meituan', orderDay: 211,
        dueDay: 218, amount: 12000, status: '待结', orderIds: [] },
      { id: 'PS2', platformId: 'eleme', orderDay: 211,
        dueDay: 220, amount: 8000, status: '待结', orderIds: [] },
      { id: 'PS3', platformId: 'meituan', orderDay: 200,
        dueDay: 207, amount: 9999, status: '已结', orderIds: [] } ],
    negotiations: [],
    ownChannel: { status: '未开通', promoTier: 'none', openedDay: null,
      orders: 0, revenue: 0, savedCommission: 0,
      maintenancePaid: 0, promoPaid: 0 }
  };
  var ledger = [];
  for (var m = 0; m < 10; m++) {
    ledger.push({ id: 'D' + m, day: 210, storeId: 1, type: 'delivery',
      provider: 'dada', amount: 40, fee: 5, providerFee: 6,
      subsidy: 1, compensation: 0, total: 7, profit: 38,
      state: 'signed' });
  }
  GAME.state.delivery = { ledger: ledger, riders: [
    { id: 'R1', status: 'idle' }, { id: 'R2', status: 'idle' },
    { id: 'R3', status: 'busy' }, { id: 'R4', status: 'busy' },
    { id: 'R5', status: 'busy' }, { id: 'R6', status: 'off' } ] };
  cost354StoreView = function (storeId) {
    return { known: true, ymTxt: '2026年12月', revC: 30000000,
      profitC: 4500000, profitPct: 15.0 };
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  platforms: GAME.state.platforms || null,
  delivery: GAME.state.delivery || null,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.delivery380)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：占比抽佣四截到手对堂食毛利现金关系机会成本，包装暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `delivery380View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.storeCount).toBe(3);
  expect(v.rows.map(r => r.storeId)).toEqual(['1', '2', '3']); // 按抽走排
  const sel = v.sel;
  expect(sel).toMatchObject({ storeId: '1', mgr: '陈小梅',
    orders30: 100, grossYuan: 5000, receivableYuan: 4900,
    customerPaidYuan: 4800, techFeeYuan: 300, fulfillFeeYuan: 500,
    dispatchFeeYuan: 200, subsidyYuan: 100, feesYuan: 1100,
    netYuan: 3900, takePct: 22.0, perNetYuan: 39, perGrossYuan: 50,
    sharePct: 30.0, perGuestYuan: 35,
    mainPlatformName: '美团外卖', commissionPct: 6.8, settleDays: 7,
    rating: 4.6, onTimePct: 95,
    ownSigned30: 10, ownFeeYuan: 50, ownProviderFeeYuan: 60,
    ownProfitYuan: 380 });
  expect(sel.journal).toMatchObject({ storeYuan: 210000,
    dlvYuan: 90000, recorded: 30 });
  expect(sel.month).toMatchObject({ profitYuan: 45000, profitPct: 15 });
  expect(v.pendingYuan).toBe(20000);
  expect(v.pendingCount).toBe(2);
  expect(v.chain.map(s => s.key)).toEqual(
    ['source', 'fees', 'perorder', 'money', 'people', 'tradeoff']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('外卖占 30.0%');
  expect(chainText).toContain('技术服务费 ¥300');
  expect(chainText).toContain('合同费率 6.8%');
  expect(chainText).toContain('实际抽走比例 22.0%');
  expect(chainText).toContain('每单包装费现账还没单列，暂缺');
  expect(chainText).toContain('每单到手净应收约 ¥39.0');
  expect(chainText).toContain('每位到店客人花的钱约 ¥35.0');
  expect(chainText).toContain('只对照不归因');
  expect(chainText).toContain('账期 7 天');
  expect(chainText).toContain('待结款眼下 ¥20,000');
  expect(chainText).toContain('2026年12月7日到账');
  expect(chainText).toContain('配送毛利 ¥380');
  expect(chainText).toContain('不相加');
  expect(chainText).toContain('经营利润 ¥45,000');
  expect(chainText).toContain('店长陈小梅');
  expect(chainText).toContain('自家骑手共 6 人');
  expect(chainText).toContain('自家点单入口眼下未开通');
  expect(v.steps.negotiate).toMatchObject({ baseYuan: 2000,
    subYuan: 2000, totalYuan: 4000, can: true });
  expect(v.steps.selfpilot).toMatchObject({ baseYuan: 2500,
    subYuan: 2500, totalYuan: 5000, can: true });
  const html = ev(g, 'delivery380CardHTML()');
  expect(html).toContain('▲ 哪家店被抽走最多');
  expect(html).toContain('¥ 谈抽佣准备');
  expect(html).toContain('¥ 自营配送试点');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 平台账配送账一格不动
});

test('亲手干预：两步确认、真扣现金记凭证、别店不动、一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, `delivery380View(2).sel`);
  const ask = J(g, `delivery380Help(1, 'negotiate')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(4000);
  expect(ask.msg).toContain('不改费率、不开通自家入口');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `delivery380Help(1, '谈抽佣准备', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^FL-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'negotiate', storeId: '1',
    ordersBefore: 100, grossBefore: 5000, feesBefore: 1100,
    netBefore: 3900, takePctBefore: 22.0, sharePctBefore: 30.0,
    perNetBefore: 39, commissionPctBefore: 6.8,
    baseYuan: 2000, subYuan: 2000, totalYuan: 4000 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 4000);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-4000 * 100);
  expect(String(hit.bizRef.id)).toBe('1'); // 挂这家店
  expect(J(g, 'GAME.state.platforms')).toEqual(before.platforms);
  expect(J(g, 'GAME.state.delivery')).toEqual(before.delivery);
  expect(J(g, `delivery380View(2).sel`)).toEqual(otherBefore);
  expect(hasKey(g)).toBe(true);

  // 同一家店三十天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `delivery380Help(1, 'selfpilot', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别的店不受这家冷却影响：深圳店办自营试点
  const pilot = J(g, `delivery380Act('selfpilot', 2, true)`);
  expect(pilot.ok).toBe(true);
  expect(pilot.docNo).toMatch(/-002$/);
  expect(pilot).toMatchObject({ kind: 'selfpilot', totalYuan: 5000 });

  // 满一个月回看：办时与眼下对照、近一个月对再往前一个月
  adv(g, 30);
  const v = J(g, `delivery380View(1)`);
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 9000 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('平台抽走办时¥1,100');
  // 隔满三十天广州店可以再办，单号递增（先补进眼下新单）
  ev(g, `for (var n = 0; n < 20; n++) {
    GAME.state.platforms.orders.push({ id: 'PN' + n,
      day: GAME.state.time.day, storeId: 1, platformId: 'meituan',
      fulfillMode: 'platform', amount: 50, customerPaid: 48,
      merchantReceivable: 49, techFee: 3, fulfillFee: 5,
      dispatchFee: 2, merchantSubsidy: 1, netReceivable: 39,
      status: '待结' }); }`);
  const r3 = J(g, `delivery380Help(1, 'selfpilot', true)`);
  expect(r3.ok).toBe(true);
  expect(r3.docNo).toMatch(/-003$/);
});

test('拒绝零副作用：假店假种类、单太少、谈判中、自家入口已开、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `delivery380Help(99, 'negotiate', true)`).ok).toBe(false);
  expect(J(g, `delivery380Help(1, 'discount', true)`).reason).toBe('kind');
  const few = J(g, `delivery380Help(3, 'negotiate', true)`);
  expect(few.ok).toBe(false);
  expect(few.msg).toContain('只有 5 单');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  ev(g, `GAME.state.platforms.negotiations.push(
    { id: 'PNEG1', platformId: 'meituan', status: '谈判中' });`);
  const talking = J(g, `delivery380Help(1, 'negotiate', true)`);
  expect(talking.ok).toBe(false);
  expect(talking.msg).toContain('同一场谈判不办两遍');
  ev(g, `GAME.state.platforms.negotiations = [];
    GAME.state.platforms.ownChannel.status = '营业中';`);
  const opened = J(g, `delivery380Help(1, 'selfpilot', true)`);
  expect(opened.ok).toBe(false);
  expect(opened.msg).toContain('已经开着了');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);

  ev(g, `GAME.state.platforms.ownChannel.status = '未开通';
    GAME.state.money.cash = 100;`);
  const poor = J(g, `delivery380Help(1, 'negotiate', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
});

test('账不在场明说暂缺不编；无营业店明说暂无', () => {
  const g = fresh();
  ev(g, `
  delete GAME.state.platforms;
  delete GAME.state.delivery;
  GAME.state.money.journal = [];
  GAME.state.sim2 = null;
  cost354StoreView = undefined;`);
  const v = J(g, `delivery380View(1)`);
  expect(v.known).toBe(false);
  expect(v.sel.orders30).toBeNull();
  expect(v.sel.sharePct).toBeNull();
  expect(v.sel.takePct).toBeNull(); // 不编抽佣数
  expect(v.sel.perGuestYuan).toBeNull();
  expect(v.sel.ownSigned30).toBeNull();
  expect(v.sel.month).toBeNull();
  const missing = v.missing.join('');
  expect(missing).toContain('平台账不在场');
  expect(missing).toContain('外卖营收占比');
  expect(missing).toContain('包装费');
  expect(v.chain.map(s => s.text).join('')).toContain('暂缺');
  expect(J(g, `delivery380Help(1, 'negotiate', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, `'platforms' in GAME.state`)).toBe(false); // 不替平台账落键

  const g2 = fresh();
  ev(g2, `GAME.state.stores.list = [];`);
  const v2 = J(g2, 'delivery380View()');
  expect(v2.known).toBe(false);
  expect(v2.rows).toEqual([]);
  expect(v2.text).toContain('暂无不编');
  expect(ev(g2, 'delivery380CardHTML()')).toContain('暂无不编');
  expect(hasKey(g2)).toBe(false);
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `delivery380Help(1, 'negotiate', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.delivery380));
  saved.entries.unshift({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'selfpilot',
    storeId: '2', storeName: '行无疆·深圳1店', city: '深圳',
    platformName: '饿了么',
    ordersBefore: 20, grossBefore: 800, feesBefore: 120,
    netBefore: 680, takePctBefore: 15.0, sharePctBefore: 14.3,
    perNetBefore: 34, commissionPctBefore: 6.0,
    baseYuan: 2500, subYuan: 2500, totalYuan: 5000,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'negotiate', storeId: '1',
    docNo: 'FL-20990101-099', day: 99999,
    ordersBefore: 100, grossBefore: 5000, feesBefore: 1100,
    netBefore: 3900, takePctBefore: 22.0, perNetBefore: 39,
    baseYuan: 2000, subYuan: 2000, totalYuan: 4000 });
  saved.entries.push({ kind: 'negotiate', storeId: '__proto__',
    docNo: 'FL-20261203-100', day: GAME.state.time.day,
    ordersBefore: 100, grossBefore: 5000, feesBefore: 1100,
    netBefore: 3900, takePctBefore: 22.0, perNetBefore: 39,
    baseYuan: 2000, subYuan: 2000, totalYuan: 4000 });
  saved.entries.push({ kind: 'negotiate', storeId: '2',
    docNo: 'FL-20261203-101', day: GAME.state.time.day,
    ordersBefore: 20, grossBefore: 800, feesBefore: 120,
    netBefore: 680, takePctBefore: 99.9, perNetBefore: 34,
    baseYuan: 2000, subYuan: 2000, totalYuan: 4000 });
  saved.stores = { '2': { storeId: '2',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  delivery380Restore(saved);`);
  const st = J(g, 'GAME.state.cross.delivery380');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].kind).toBe('negotiate');
  expect(st.entries[0].storeId).toBe('1');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.stores['2']).toBeUndefined(); // 假冷却不算数
  expect(st.stores['1'].count).toBe(1);
  ev(g, 'delivery380Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'delivery380View()').history).toEqual([]);
});

test('卡片按钮：选店、先问一句、确认干预都走同一入口', () => {
  const g = fresh();
  ev(g, `
  var btns = [];
  function mkBtn(act) {
    var b = { act: act, fn: null,
      getAttribute: function () { return act; },
      addEventListener: function (evName, fn) { b.fn = fn; } };
    btns.push(b); return b;
  }
  var root = { innerHTML: '',
    querySelectorAll: function () { return btns; } };
  mkBtn('sel|' + encodeURIComponent('1'));
  delivery380Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask|negotiate|' + encodeURIComponent('1'));
  delivery380Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_del380SelId')).toBe('1');
  expect(ev(g, '_del380Confirm')).toBe('negotiate:1');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes|negotiate|' + encodeURIComponent('1'));
  delivery380Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 4000);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_del380Msg')).toContain('谈抽佣准备');
});

test('回归：已取消与重号订单不计数，负净应收与抽走过百入口先拦', () => {
  const g = fresh();
  ev(g, `GAME.state.platforms.orders.push(
    { id: 'PO-cancel', day: 214, storeId: 1, platformId: 'meituan',
      amount: 9999, customerPaid: 9999, merchantReceivable: 9999,
      techFee: 900, fulfillFee: 900, dispatchFee: 0,
      merchantSubsidy: 0, netReceivable: 8199, status: '已取消' },
    { id: 'PO0', day: 214, storeId: 1, platformId: 'meituan',
      amount: 9999, customerPaid: 9999, merchantReceivable: 9999,
      techFee: 900, fulfillFee: 900, dispatchFee: 0,
      merchantSubsidy: 0, netReceivable: 8199, status: '待结' });`);
  const v = J(g, 'delivery380View(1)');
  expect(v.sel.orders30).toBe(100);
  expect(v.sel.grossYuan).toBe(5000);
  expect(v.sel.netYuan).toBe(3900);
  /* 净应收是负数：入口预检与清洗同规则，整笔不动 */
  ev(g, `GAME.state.platforms.orders.forEach(function (o) {
    if (o.storeId === 1 && o.status !== '已取消') o.netReceivable = -5; });`);
  let before = snap(g);
  let bad = J(g, `delivery380Help(1, 'negotiate', true)`);
  expect(bad.ok).toBe(false);
  expect(bad.msg).toContain('核对清楚');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);
  /* 抽走超过全部订单价：同样先拦 */
  ev(g, `GAME.state.platforms.orders.forEach(function (o) {
    if (o.storeId === 1 && o.status !== '已取消') {
      o.netReceivable = 39; o.techFee = 60; } });`);
  before = snap(g);
  bad = J(g, `delivery380Help(1, 'negotiate', true)`);
  expect(bad.ok).toBe(false);
  expect(bad.msg).toContain('核对清楚');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);
});

test('回归：截断保每店最近一笔，流水对不上的假记录不设冷却', () => {
  const g = fresh();
  const r = J(g, `delivery380Help(1, 'negotiate', true)`);
  expect(r.ok).toBe(true);
  const good = J(g, 'GAME.state.cross.delivery380.entries[0]');
  const fake = { ...good, storeId: '2',
    docNo: good.docNo.replace('-001', '-002') };
  ev(g, `delivery380Restore(${JSON.stringify({
    v: 1, seq: 2, engagedDay: 214, entries: [fake, good] })})`);
  let st = J(g, 'GAME.state.cross.delivery380');
  expect(st.entries).toHaveLength(1);
  expect(st.stores['2']).toBeUndefined();
  const clones = [];
  for (let i = 0; i < 70; i++) {
    clones.push({ ...good, storeId: String(100 + i),
      docNo: good.docNo.replace('-001', '-' + String(100 + i)) });
  }
  ev(g, 'GAME.state.money.journalDroppedDay = 214;');
  ev(g, `delivery380Restore(${JSON.stringify({
    v: 1, seq: 999, engagedDay: 214, entries: [...clones, good] })})`);
  st = J(g, 'GAME.state.cross.delivery380');
  expect(st.entries.length).toBeGreaterThan(60);
  expect(st.stores['1'].lastDay).toBe(214);
});
