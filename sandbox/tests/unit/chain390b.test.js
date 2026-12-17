/* twin v3.90 · 中央厨房送货延误怎么传到账上（chain390b.js）：
 * 货几点出发几点到→缺货损耗→临时补料价差→出餐日营
 * 收→传到门店与集团账→现金摆哪头→中央厨房/司机/店
 * 长/供应商关系，只读现账；亲手办央厨加急专车补送或
 * 门店备料缓冲一轮（两步确认、只走公司现金 misc 科
 * 目一处出口挂店编号留单号凭证、同店隔三十天、拒绝
 * 零副作用、只记台账快照不改送货缺货损耗、未受影响
 * 店不动）；一个月回看对照。只看不落键、读档清洗防
 * 假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。天河店最近一趟货 06:00
 * 出发 10:20 到店、迟到 80 分钟、缺货 40 份损耗 25 份、
 * 运费 ¥900，日营收 ¥8,600，加急专车 ¥2,200、备料缓冲
 * ¥1,300；北京1店迟到 20 分钟没缺货；深圳店准时；广
 * 州旧店没开门；上海店没送货记录；无账店延误缺货但
 * 日营收暂缺。近三十天临时补料 2 回多付价差 ¥1,050。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain390b.js');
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
  GAME.state.kitchen = {
    kitchens: [{ id: 'k1', name: '番禺中央厨房', state: '投产' }],
    routes: [
      { kitchenId: 'k1', storeId: 1, routeNo: 1, strategy: '均衡',
        lastDay: 213, nextDay: 214, costPerTrip: 850,
        departMin: 360, arriveMin: 600, lateMin: 60,
        lossRate: 0.05, wastePortions: 20, stockoutPortions: 30 },
      { kitchenId: 'k1', storeId: 1, routeNo: 1, strategy: '均衡',
        lastDay: 214, nextDay: 215, costPerTrip: 900,
        departMin: 360, arriveMin: 620, lateMin: 80,
        lossRate: 0.06, wastePortions: 25, stockoutPortions: 40 },
      { kitchenId: 'k1', storeId: 2, routeNo: 2, strategy: '均衡',
        lastDay: 214, nextDay: 215, costPerTrip: 600,
        departMin: 400, arriveMin: 560, lateMin: 20,
        lossRate: 0.03, wastePortions: 8, stockoutPortions: 0 },
      { kitchenId: 'k1', storeId: 3, routeNo: 3, strategy: '均衡',
        lastDay: 214, nextDay: 215, costPerTrip: 500,
        departMin: 380, arriveMin: 520, lateMin: 0,
        lossRate: 0.02, wastePortions: 3, stockoutPortions: 0 },
      { kitchenId: 'k1', storeId: 4, routeNo: 1, strategy: '均衡',
        lastDay: 214, nextDay: 215, costPerTrip: 700,
        departMin: 360, arriveMin: 630, lateMin: 90,
        lossRate: 0.07, wastePortions: 30, stockoutPortions: 50 },
      { kitchenId: 'k1', storeId: 6, routeNo: 2, strategy: '均衡',
        lastDay: 214, nextDay: 215, costPerTrip: 550,
        departMin: 390, arriveMin: 600, lateMin: 60,
        lossRate: 0.05, wastePortions: 5, stockoutPortions: 10 }
    ],
    fleet: { mode: '第三方', vehicles: [] },
    schedule: { strategy: '均衡' },
    suppliers: [
      { id: 'sup-meat', name: '白云肉联食品', cat: '肉类',
        priceIdx: 1.02, onTime: 99, alt: '顺德食材供应', status: '在供' },
      { id: 'sup-veg', name: '江南果菜批发', cat: '蔬菜',
        priceIdx: 0.98, onTime: 97, alt: '江南果菜', status: '在供' },
      { id: 'sup-frozen', name: '大旺冻品', cat: '冻品',
        priceIdx: 1.01, onTime: 95, alt: '粤冷冻品', status: '在供' }
    ],
    supply: { emergencies: [
      { id: 'emg1', day: 210, cat: '肉类', inv: '五花肉（冷鲜）',
        qty: 200, amount: 5000, premium: 650, altName: '顺德食材供应' },
      { id: 'emg2', day: 190, cat: '蔬菜', inv: '青菜（时令）',
        qty: 300, amount: 3000, premium: 400, altName: '江南果菜' },
      { id: 'emg3', day: 100, cat: '肉类', inv: '五花肉（冷鲜）',
        qty: 100, amount: 2000, premium: 999, altName: '顺德食材供应' }
    ], deliveries: [], outages: [], payables: [] }
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  kitchen: GAME.state.kitchen, cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain390b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：出发到店缺货损耗价差出餐集团账现金关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain390bView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.severeCount).toBe(2); // 天河店、无账店
  expect(v.group.lateCount).toBe(1); // 北京1店
  expect(v.group.stockoutTotal).toBe(50);
  expect(v.group.wasteTotal).toBe(38); // 25+5+8
  expect(v.group.emgCount30).toBe(2);
  expect(v.group.emgPremium30).toBe(1050);
  expect(v.group.worstSupplier.name).toBe('大旺冻品');
  expect(v.rows[0].name).toBe('行无疆·天河店');
  const v1 = J(g, 'chain390bView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'severe',
    phaseName: '延误缺货', kitchenName: '番禺中央厨房',
    routeDay: 214, departMin: 360, arriveMin: 620, lateMin: 80,
    stockout: 40, waste: 25, lossRatePct: 6, costPerTrip: 900,
    dailyRevYuan: 8600, mgr: '陈店长' });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['ship', 'stockout', 'premium', 'revenue', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('中央厨房');
  expect(chainText).toContain('司机');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('供应商');
  expect(chainText).toContain('价差');
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('10:20');
  expect(v1.steps.expedite).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 700, totalYuan: 2200 });
  expect(v1.steps.buffer).toMatchObject(
    { can: true, baseYuan: 900, subYuan: 400, totalYuan: 1300 });
  const v2 = J(g, 'chain390bView(2)');
  expect(v2.sel).toMatchObject({ phase: 'late', lateMin: 20, stockout: 0 });
  expect(v2.steps.expedite.totalYuan).toBe(1900);
  expect(v2.steps.buffer.totalYuan).toBe(1100);
  /* 准时、没开门、没送货记录、日营收暂缺明说，不编 */
  const calm = J(g, 'chain390bView(3)');
  expect(calm.sel.phase).toBe('calm');
  expect(calm.steps.expedite.can).toBe(false);
  const closed = J(g, 'chain390bView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const noRoute = J(g, 'chain390bView(5)');
  expect(noRoute.sel.phase).toBe('missing');
  expect(noRoute.sel.lateMin).toBeNull();
  expect(noRoute.missing.join('')).toContain('暂缺');
  expect(noRoute.steps.buffer.can).toBe(false);
  const noRev = J(g, 'chain390bView(6)');
  expect(noRev.sel.phase).toBe('severe');
  expect(noRev.sel.dailyRevYuan).toBeNull();
  expect(noRev.steps.expedite.can).toBe(false);
  const html = ev(g, 'chain390bCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch390b-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain390bHelp(1, 'expedite')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2200);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain390bHelp(1, 'expedite', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('JC-20261203-001');
  expect(r.totalYuan).toBe(2200);
  expect(r.lateMinBefore).toBe(80);
  expect(r.stockoutBefore).toBe(40);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2200);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-220000);
  expect(hit.bizRef).toEqual({ type: 'chain390b', id: 1 });
  expect(hit.memo).toContain('央厨加急专车补送');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, 'GAME.state.kitchen')).toEqual(before.kitchen);
  const again = J(g, `chain390bHelp(1, 'buffer', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2200);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  adv(g, 30);
  /* 一个月后货还是晚到，隔三十天可办下一回，走统一入口；
   * 送货记录日子须跟到眼下近七天内 */
  ev(g, `GAME.state.kitchen.routes.forEach(function (r) {
    if (r.storeId === 1 && r.lastDay === 214) r.lastDay = 244; });`);
  const r2 = J(g, `chain390bAct('buffer', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('BL-20270102-002');
  expect(r2.totalYuan).toBe(1300);
});

test('拒绝零副作用：准时、没开门、暂缺、假店、假种类、现金不够、央厨账不在场、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain390bHelp(3, 'expedite', true)`,
    `chain390bHelp(4, 'buffer', true)`,
    `chain390bHelp(5, 'expedite', true)`,
    `chain390bHelp(6, 'buffer', true)`,
    `chain390bHelp(999, 'expedite', true)`,
    `chain390bHelp(1, 'night', true)`,
    `chain390bAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain390bHelp(1, 'expedite', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
  const g2 = fresh();
  ev(g2, 'delete GAME.state.kitchen;');
  const v2 = J(g2, 'chain390bView(1)');
  expect(v2.sel.phase).toBe('missing');
  expect(v2.sel.lateMin).toBeNull();
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g2, `chain390bHelp(1, 'expedite', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  const g3 = fresh();
  ev(g3, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gated = J(g3, `chain390bHelp(1, 'expedite', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g3)).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain390bHelp(1, 'expedite', true)`);
  let v = J(g, 'chain390bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 2200 });
  adv(g, 30);
  ev(g, `GAME.state.kitchen.routes.push(
    { kitchenId: 'k1', storeId: 1, routeNo: 1, strategy: '时效优先',
      lastDay: 244, nextDay: 245, costPerTrip: 950,
      departMin: 340, arriveMin: 530, lateMin: 0,
      lossRate: 0.02, wastePortions: 2, stockoutPortions: 0 });
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain390bView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('severe');
  expect(v.history[0].phaseNow).toBe('calm');
  expect(v.history[0].lateMinBefore).toBe(80);
  expect(v.history[0].lateMinNow).toBe(0);
  expect(v.history[0].stockoutBefore).toBe(40);
  expect(v.history[0].stockoutNow).toBe(0);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 2200 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain390bHelp(1, 'expedite', true)`);
  const saved = J(g, 'GAME.state.cross.chain390b');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'severe', kitchenNameBefore: '番禺中央厨房',
    routeDayBefore: 214, departMinBefore: 360, arriveMinBefore: 620,
    lateMinBefore: 80, stockoutBefore: 40, wasteBefore: 25,
    lossRatePctBefore: 6, costPerTripBefore: 900,
    dailyRevBefore: 8600, storeRatingBefore: 4.3, healthBefore: 82,
    basisYuan: 8600, day: 214, basis: '假' };
  saved.entries.push(
    { kind: 'buffer', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'late', kitchenNameBefore: '番禺中央厨房',
      routeDayBefore: 214, departMinBefore: 400, arriveMinBefore: 560,
      lateMinBefore: 20, stockoutBefore: 0, wasteBefore: 8,
      lossRatePctBefore: 3, costPerTripBefore: 600,
      dailyRevBefore: 4800, storeRatingBefore: 4.6, healthBefore: 90,
      basisYuan: 4800, baseYuan: 900, subYuan: 200, totalYuan: 1100,
      day: 214, docNo: 'BL-20261203-777', basis: '假' },
    { ...base, kind: 'buffer', baseYuan: 900, subYuan: 400,
      totalYuan: 9999, docNo: 'BL-20261203-778' },
    { ...base, kind: 'buffer', baseYuan: 900, subYuan: 400,
      totalYuan: 1300, day: 999, docNo: 'BL-20261203-001' },
    { ...base, kind: 'expedite', phaseBefore: 'calm',
      baseYuan: 1500, subYuan: 700, totalYuan: 2200,
      docNo: 'JC-20261203-779' },
    { ...base, kind: 'expedite', lateMinBefore: 0, stockoutBefore: 0,
      baseYuan: 1500, subYuan: 700, totalYuan: 2200,
      docNo: 'JC-20261203-780' },
    { ...base, kind: 'expedite', routeDayBefore: 200,
      baseYuan: 1500, subYuan: 700, totalYuan: 2200,
      docNo: 'JC-20261203-781' },
    { ...base, kind: 'expedite', storeId: '__proto__',
      baseYuan: 1500, subYuan: 700, totalYuan: 2200,
      docNo: 'JC-20261203-782' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain390bRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain390bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('JC-20261203-001');
  const r = J(g, `chain390bHelp(2, 'buffer', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1100);
  ev(g, 'chain390bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain390bView(1)').history).toHaveLength(0);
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
  `);
  ev(g, `_btns = [mkBtn('sel|2')]; chain390bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain390bView()').selId).toBe('2');
  ev(g, `_btns = [mkBtn('ask|expedite|1')]; chain390bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain390bCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|expedite|1')]; chain390bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2200);
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain390bMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('中央厨房送货延误');
});
