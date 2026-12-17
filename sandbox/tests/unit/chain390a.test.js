/* twin v3.90 · 外卖差评怎么传到账上（chain390a.js）：
 * 差评从哪来→评分排位→约少来单少卖→退款安抚→传到
 * 门店与集团账→现金摆哪头→客人/平台/店长/总部运营
 * 关系，只读现账；亲手办差评逐条回访安抚或出餐打包
 * 整改一轮（两步确认、只走公司现金 misc 科目一处出
 * 口挂店编号留单号凭证、同店隔三十天、拒绝零副作用、
 * 只记台账快照不改差评评分排位、未受影响店不动）；
 * 一个月回看对照。只看不落键、读档清洗防假记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。天河店近七天外卖 70 单
 * 差评 6 条、待处理 3 条待退上限 ¥270、评分 3.9、排位
 * 读数 0.8，一天约少来 2.5 单、客单 ¥50 约少卖 ¥125，
 * 日营收 ¥8,600，回访安抚 ¥1,500、整改 ¥2,500；北京1
 * 店差评 2 条待处理 1 条评分 4.3 约少卖 ¥12；深圳店差
 * 评不多；广州旧店没开门；上海店没线上店；无账店差
 * 评压着但日营收暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain390a.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', seats: 72,
      rating: 4.6, health: 90, revenue: 5000,
      lastDay: { revenue: 4800, orders: 150, netProfit: 500 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      kind: '快餐', mgr: '李店长', status: '营业中', seats: 48,
      rating: 4.5, health: 88, revenue: 6200,
      lastDay: { revenue: 6000, orders: 180, netProfit: 900 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      kind: '正餐', mgr: '赵店长', status: '装修中', seats: 56,
      rating: 4.2, health: 80, revenue: 0,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 } },
    { id: 5, name: '行无疆·上海店', city: '上海', zone: '静安寺',
      kind: '正餐', mgr: '刘店长', status: '营业中', seats: 60,
      rating: 4.4, health: 85, revenue: 5200,
      lastDay: { revenue: 5000, orders: 160, netProfit: 700 } },
    { id: 6, name: '行无疆·无账店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '周店长', status: '营业中', seats: 50,
      rating: 0, health: 75, revenue: 0,
      lastDay: { revenue: 0, orders: 0 } }
  ];
  function hist(n, bad, late) {
    var out = [];
    for (var i = 0; i < n; i++) out.push({ day: 214 - (i % 7),
      orderId: 'PO' + i, cookMin: 12, onTime: i >= late,
      bad: i < bad, cancelled: false, rating: i < bad ? 2 : 5 });
    return out;
  }
  function platOrders(storeId, n, net) {
    var out = [];
    for (var i = 0; i < n; i++) out.push({ id: 'PO' + storeId + '-' + i,
      day: 213, storeId: storeId, platformId: 'meituan',
      amount: net + 10, netReceivable: net, status: '待结' });
    return out;
  }
  GAME.state.platforms = {
    storefronts: [
      { storeId: 1, platformId: 'meituan', score: 62, rating: 3.9,
        exposure: 0.8, status: '营业中', _hist: hist(70, 6, 10) },
      { storeId: 2, platformId: 'meituan', score: 78, rating: 4.3,
        exposure: 0.95, status: '营业中', _hist: hist(35, 2, 3) },
      { storeId: 3, platformId: 'meituan', score: 92, rating: 4.8,
        exposure: 1.1, status: '营业中', _hist: hist(20, 0, 1) },
      { storeId: 4, platformId: 'meituan', score: 60, rating: 3.8,
        exposure: 0.7, status: '营业中', _hist: hist(10, 4, 4) },
      { storeId: 6, platformId: 'meituan', score: 65, rating: 3.8,
        exposure: 0.7, status: '营业中', _hist: hist(14, 3, 2) }
    ],
    reviews: [
      { id: 'PREV1', day: 213, storeId: 1, platformId: 'meituan',
        rating: 2, reason: '出餐太慢', amount: 80, status: '待处理' },
      { id: 'PREV2', day: 212, storeId: 1, platformId: 'meituan',
        rating: 1, reason: '出餐太慢', amount: 90, status: '待处理' },
      { id: 'PREV3', day: 211, storeId: 1, platformId: 'meituan',
        rating: 2, reason: '配送超时', amount: 100, status: '待处理' },
      { id: 'PREV4', day: 205, storeId: 1, platformId: 'meituan',
        rating: 2, reason: '出餐太慢', amount: 70, status: '待处理',
        repliedDay: 206 },
      { id: 'PREV5', day: 200, storeId: 1, platformId: 'meituan',
        rating: 2, reason: '配送超时', amount: 60, status: '待处理',
        repliedDay: 201 },
      { id: 'PREV6', day: 170, storeId: 1, platformId: 'meituan',
        rating: 2, reason: '口味不合', amount: 50, status: '待处理',
        repliedDay: 171 },
      { id: 'PREV7', day: 213, storeId: 2, platformId: 'meituan',
        rating: 2, reason: '口味不合', amount: 60, status: '待处理' }
    ],
    orders: platOrders(1, 10, 50).concat(platOrders(2, 5, 40))
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  platforms: GAME.state.platforms, cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain390a)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：差评评分排位少卖待退集团账现金关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain390aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.heavyCount).toBe(2); // 天河店、无账店（评分 3.8）
  expect(v.group.badCount).toBe(1); // 北京1店
  expect(v.group.pendingTotal).toBe(4);
  expect(v.group.bad7Total).toBe(11);
  expect(v.group.pendingAmountTotal).toBe(330);
  expect(v.group.estLostTotal).toBe(137);
  expect(v.rows[0].name).toBe('行无疆·天河店');
  const v1 = J(g, 'chain390aView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'heavy',
    phaseName: '差评成串', bad7: 6, orders7: 70, late7: 10,
    pending: 3, bad30: 5, pendingAmountYuan: 270,
    rating: 3.9, exposure: 0.8, position: '靠后',
    ticketYuan: 50, lostOrdersDay: 2.5, estLostRevYuan: 125,
    topReason: '出餐太慢', mgr: '陈店长' });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['reviews', 'rating', 'lost', 'refund', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('客人');
  expect(chainText).toContain('平台');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('总部运营');
  expect(chainText).toContain('估算');
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('上限');
  expect(v1.steps.reply).toMatchObject(
    { can: true, baseYuan: 1000, subYuan: 500, totalYuan: 1500 });
  expect(v1.steps.rectify).toMatchObject(
    { can: true, baseYuan: 1600, subYuan: 900, totalYuan: 2500 });
  const v2 = J(g, 'chain390aView(2)');
  expect(v2.sel).toMatchObject({ phase: 'bad', bad7: 2, pending: 1,
    rating: 4.3, lostOrdersDay: 0.3, estLostRevYuan: 12 });
  expect(v2.steps.reply.totalYuan).toBe(1300);
  /* 差评不多、没开门、没线上店、日营收暂缺明说，不编 */
  const calm = J(g, 'chain390aView(3)');
  expect(calm.sel.phase).toBe('calm');
  expect(calm.sel.lostOrdersDay).toBe(0);
  expect(calm.steps.reply.can).toBe(false);
  const closed = J(g, 'chain390aView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const noFront = J(g, 'chain390aView(5)');
  expect(noFront.sel.phase).toBe('missing');
  expect(noFront.sel.rating).toBeNull();
  expect(noFront.missing.join('')).toContain('暂缺');
  expect(noFront.steps.rectify.can).toBe(false);
  const noRev = J(g, 'chain390aView(6)');
  expect(noRev.sel.dailyRevYuan).toBeNull();
  expect(noRev.sel.estLostRevYuan).toBeNull();
  expect(noRev.steps.reply.can).toBe(false);
  /* 只看卡也不落键、不动任何现账 */
  const html = ev(g, 'chain390aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch390a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain390aHelp(1, 'reply')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1500);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain390aHelp(1, 'reply', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('HF-20261203-001');
  expect(r.totalYuan).toBe(1500);
  expect(r.bad7Before).toBe(6);
  expect(r.ratingBefore).toBe(3.9);
  expect(r.estLostRevBefore).toBe(125);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1500);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-150000);
  expect(hit.bizRef).toEqual({ type: 'chain390a', id: 1 });
  expect(hit.memo).toContain('差评逐条回访安抚');
  /* 只记干预：门店与平台现账一分一毫不动 */
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, 'GAME.state.platforms')).toEqual(before.platforms);
  /* 同店冷却：另一件也办不了，钱不动 */
  const again = J(g, `chain390aHelp(1, 'rectify', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1500);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 隔三十天可办下一回，走统一动作入口 */
  adv(g, 30);
  const r2 = J(g, `chain390aAct('rectify', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('ZG-20270102-002');
  expect(r2.totalYuan).toBe(2500);
});

test('拒绝零副作用：差评不多、没开门、暂缺、假店、假种类、现金不够、平台账不在场、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain390aHelp(3, 'reply', true)`,
    `chain390aHelp(4, 'rectify', true)`,
    `chain390aHelp(5, 'reply', true)`,
    `chain390aHelp(6, 'rectify', true)`,
    `chain390aHelp(999, 'reply', true)`,
    `chain390aHelp(1, 'night', true)`,
    `chain390aAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain390aHelp(1, 'reply', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
  /* 平台账不在场：暂缺明说，干预婉拒零副作用 */
  const g2 = fresh();
  ev(g2, 'delete GAME.state.platforms;');
  const v2 = J(g2, 'chain390aView(1)');
  expect(v2.sel.phase).toBe('missing');
  expect(v2.sel.bad7).toBeNull();
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g2, `chain390aHelp(1, 'reply', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  /* 大额核对没确认：一分钱不动、不落键 */
  const g3 = fresh();
  ev(g3, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gated = J(g3, `chain390aHelp(1, 'reply', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g3)).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain390aHelp(1, 'reply', true)`);
  let v = J(g, 'chain390aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 1500 });
  adv(g, 30);
  /* 一个月后差评回完了、评分排位涨回来、营收变了 */
  ev(g, `var f = GAME.state.platforms.storefronts[0];
    f.rating = 4.6; f.exposure = 1.05;
    GAME.state.platforms.reviews.forEach(function (r) {
      if (r.storeId === 1 && typeof r.repliedDay !== 'number') r.repliedDay = 240;
    });
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain390aView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('heavy');
  expect(v.history[0].phaseNow).toBe('calm');
  expect(v.history[0].bad7Before).toBe(6);
  expect(v.history[0].bad7Now).toBe(0);
  expect(v.history[0].ratingBefore).toBe(3.9);
  expect(v.history[0].ratingNow).toBe(4.6);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 1500 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain390aHelp(1, 'reply', true)`);
  const saved = J(g, 'GAME.state.cross.chain390a');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'heavy', bad7Before: 6, pendingBefore: 3,
    ratingBefore: 3.9, exposureBefore: 0.8, orders7Before: 70,
    bad30Before: 5, pendingAmountBefore: 270, ticketBefore: 50,
    lostOrdersDayBefore: 2.5, estLostRevBefore: 125,
    dailyRevBefore: 8600, storeRatingBefore: 4.3, healthBefore: 82,
    basisYuan: 8600, day: 214, basis: '假' };
  saved.entries.push(
    /* 无流水凭证的近记录，想堵北京店 */
    { kind: 'reply', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'bad', bad7Before: 2, pendingBefore: 1,
      ratingBefore: 4.3, exposureBefore: 0.95, orders7Before: 35,
      bad30Before: 1, pendingAmountBefore: 60, ticketBefore: 40,
      lostOrdersDayBefore: 0.3, estLostRevBefore: 12,
      dailyRevBefore: 4800, storeRatingBefore: 4.6, healthBefore: 90,
      basisYuan: 4800, baseYuan: 1000, subYuan: 300, totalYuan: 1300,
      day: 214, docNo: 'HF-20261203-777', basis: '假' },
    { ...base, kind: 'rectify', baseYuan: 1600, subYuan: 900,
      totalYuan: 9999, docNo: 'ZG-20261203-778' },
    { ...base, kind: 'rectify', baseYuan: 1600, subYuan: 900,
      totalYuan: 2500, day: 999, docNo: 'ZG-20261203-001' },
    { ...base, kind: 'reply', phaseBefore: 'calm',
      baseYuan: 1000, subYuan: 500, totalYuan: 1500,
      docNo: 'HF-20261203-779' },
    { ...base, kind: 'reply', bad7Before: 0, pendingBefore: 0,
      ratingBefore: 4.8, baseYuan: 1000, subYuan: 500, totalYuan: 1500,
      docNo: 'HF-20261203-780' },
    { ...base, kind: 'reply', estLostRevBefore: 9999,
      baseYuan: 1000, subYuan: 500, totalYuan: 1500,
      docNo: 'HF-20261203-781' },
    { ...base, kind: 'reply', storeId: '__proto__',
      baseYuan: 1000, subYuan: 500, totalYuan: 1500,
      docNo: 'HF-20261203-782' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain390aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain390aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('HF-20261203-001');
  const r = J(g, `chain390aHelp(2, 'reply', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1300);
  ev(g, 'chain390aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain390aView(1)').history).toHaveLength(0);
});

test('卡片按钮与挂载：选店、先问、确认、再想想都走得通，按钮不小于44px', () => {
  const g = fresh();
  ev(g, `
  var _btns = [];
  function mkBtn(act) {
    var b = { _act: act, _fn: null,
      getAttribute: function () { return this._act; },
      addEventListener: function (evName, fn) { this._fn = fn; } };
    _btns.push(b); return b;
  }
  var _root = { innerHTML: '',
    querySelectorAll: function () { return _btns; } };
  chain390aBind(_root, function () {});
  `);
  /* 选店按钮 */
  ev(g, `_btns = [mkBtn('sel|2')]; chain390aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain390aView()').selId).toBe('2');
  /* 先问一句再确认真办 */
  ev(g, `_btns = [mkBtn('ask|reply|1')]; chain390aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain390aCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|reply|1')]; chain390aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1500);
  /* 挂载到总部容器 */
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain390aMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('外卖差评');
});
