/* twin v3.94 · 商场扣点怎么传到账上（chain394b.js）：
 * 扣点比例→每单到手→对账结算压款→门店毛利→集团现
 * 金机会成本→商场物业/店长/总部运营财务/客人关系，
 * 只读现账（现账无扣点比例与压款记录就明说暂缺不
 * 估）；亲手办扣点谈判准备或对账催结跑动（两步确
 * 认、只走公司现金 misc 科目一处出口挂店编号留单号
 * 凭证、同店隔三十天、拒绝零副作用、只记台账快照不
 * 改总账流水扣点比例、未受影响店不动）；一个月回看
 * 对照。只看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。天河店本月营收流水
 * ¥200,000、扣点 ¥40,000（2 笔）、比例 20% 扣点吃
 * 紧，租金 ¥20,000，本月商场结算到账 ¥50,000，日营
 * 收 ¥8,600/240 单，谈判准备 ¥1,600、催结跑动
 * ¥1,100；北京1店营收 ¥100,000、扣点 ¥12,000、比例
 * 12% 在扣；深圳店没记扣点；广州旧店没开门；上海店
 * 记着扣点但本月营收流水暂缺；无账店扣点吃紧但日营
 * 收暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain394b.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 20, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', seats: 72,
      staff: 16, rating: 4.6, health: 90, revenue: 5000,
      lastDay: { revenue: 4800, orders: 150, netProfit: 500 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      kind: '快餐', mgr: '李店长', status: '营业中', seats: 48,
      staff: 12, rating: 4.5, health: 88, revenue: 6200,
      lastDay: { revenue: 6000, orders: 180, netProfit: 900 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      kind: '正餐', mgr: '赵店长', status: '装修中', seats: 56,
      staff: 10, rating: 4.2, health: 80, revenue: 0,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 } },
    { id: 5, name: '行无疆·上海店', city: '上海', zone: '静安寺',
      kind: '正餐', mgr: '刘店长', status: '营业中', seats: 60,
      staff: 14, rating: 4.4, health: 85, revenue: 5200,
      lastDay: { revenue: 5000, orders: 160, netProfit: 700 } },
    { id: 6, name: '行无疆·无账店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '周店长', status: '营业中', seats: 50,
      staff: 18, rating: 0, health: 75, revenue: 0,
      lastDay: { revenue: 0, orders: 0 } }
  ];
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 12000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: 8000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rent', amountC: -3000000,
      memo: '商场联营扣点', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -1000000,
      memo: '商场扣点', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rent', amountC: -2000000,
      memo: '门店租金', bizRef: { type: 'store', id: 1 } },
    { day: 200, acct: 'misc', amountC: 4000000,
      memo: '商场结算到账', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: 5000000,
      memo: '商场结算到账', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 10000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rent', amountC: -1200000,
      memo: '商场联营扣点', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 9000000,
      memo: '门店营收 行无疆·深圳店', bizRef: { type: 'store', id: 3 } },
    { day: 200, acct: 'rent', amountC: -9990000,
      memo: '上月商场扣点', bizRef: { type: 'store', id: 3 } },
    { day: 212, acct: 'rev_store', amountC: 6000000,
      memo: '门店营收 行无疆·广州旧店', bizRef: { type: 'store', id: 4 } },
    { day: 212, acct: 'rent', amountC: -1500000,
      memo: '商场扣点', bizRef: { type: 'store', id: 4 } },
    { day: 212, acct: 'rent', amountC: -800000,
      memo: '商场扣点', bizRef: { type: 'store', id: 5 } },
    { day: 212, acct: 'rev_store', amountC: 5000000,
      memo: '门店营收 行无疆·无账店', bizRef: { type: 'store', id: 6 } },
    { day: 212, acct: 'rent', amountC: -1000000,
      memo: '商场扣点', bizRef: { type: 'store', id: 6 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  chain: (GAME.state.cross && GAME.state.cross.chain394b) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain394b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：比例到手结算毛利现金关系，暂缺不估，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain394bView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.heavyCount).toBe(2); // 天河店、无账店
  expect(v.group.payingCount).toBe(1); // 北京1店
  expect(v.group.deductTotal).toBe(62000); // 40000+12000+10000
  expect(v.group.monthRevTotal).toBe(350000);
  expect(v.rows[0].name).toBe('行无疆·天河店');
  const v1 = J(g, 'chain394bView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'heavy',
    phaseName: '扣点吃紧', deductYuan: 40000, deductCount: 2,
    monthRevYuan: 200000, ratePct: 20, rentYuan: 20000,
    deductRentPct: 200, settleYuan: 50000, settleCount: 1,
    lastSettleTxt: '2026年12月2日', settleGapDays: 1,
    dailyRevYuan: 8600, orders: 240, ticketYuan: 36,
    perOrderDeductYuan: 7, perOrderNetYuan: 29,
    netProfitYuan: 1200, marginPct: 14, mgr: '陈店长' });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['rate', 'ticket', 'settle', 'margin', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('商场物业');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('总部运营财务');
  expect(chainText).toContain('客人');
  expect(chainText).toContain('暂缺'); // 合同点数、结算周期、压款没单独记
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('不估');
  expect(v1.steps.negotiate).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 400, totalYuan: 1600 });
  expect(v1.steps.chase).toMatchObject(
    { can: true, baseYuan: 800, subYuan: 300, totalYuan: 1100 });
  const v2 = J(g, 'chain394bView(2)');
  expect(v2.sel).toMatchObject({ phase: 'paying', ratePct: 12, deductYuan: 12000 });
  expect(v2.sel.settleYuan).toBeNull(); // 没记结算到账，压款暂缺不编
  expect(v2.chain[2].value).toBe('暂缺');
  expect(v2.steps.negotiate.totalYuan).toBe(1400);
  expect(v2.steps.chase.totalYuan).toBe(1000);
  /* 没记扣点、没开门、营收暂缺、日营收暂缺明说，不估 */
  const calm = J(g, 'chain394bView(3)');
  expect(calm.sel.phase).toBe('calm'); // 上月扣点流水不算本月
  expect(calm.sel.deductYuan).toBeNull();
  expect(calm.sel.ratePct).toBeNull();
  expect(calm.steps.negotiate.can).toBe(false);
  const closed = J(g, 'chain394bView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const noRev = J(g, 'chain394bView(5)');
  expect(noRev.sel.phase).toBe('missing');
  expect(noRev.sel.ratePct).toBeNull();
  expect(noRev.missing.join('')).toContain('暂缺');
  expect(noRev.steps.chase.can).toBe(false);
  const noDaily = J(g, 'chain394bView(6)');
  expect(noDaily.sel.phase).toBe('heavy');
  expect(noDaily.sel.dailyRevYuan).toBeNull();
  expect(noDaily.steps.negotiate.can).toBe(false);
  const html = ev(g, 'chain394bCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch394b-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain394bHelp(1, 'negotiate')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1600);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain394bHelp(1, 'negotiate', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('KT-20261203-001');
  expect(r.totalYuan).toBe(1600);
  expect(r.ratePctBefore).toBe(20);
  expect(r.deductYuanBefore).toBe(40000);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1600);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-160000);
  expect(hit.bizRef).toEqual({ type: 'chain394b', id: 1 });
  expect(hit.memo).toContain('扣点谈判准备');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  /* 亲手办的钱不进本月扣点重复算 */
  expect(J(g, 'chain394bView(1)').sel.deductYuan).toBe(40000);
  const again = J(g, `chain394bHelp(1, 'chase', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1600);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  adv(g, 30);
  /* 一个月后新月份扣点流水记上，隔三十天可办下一回，走统一入口 */
  ev(g, `GAME.state.money.journal.push(
    { day: 243, acct: 'rev_store', amountC: 19000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 243, acct: 'rent', amountC: -2850000,
      memo: '商场联营扣点', bizRef: { type: 'store', id: 1 } });`);
  const r2 = J(g, `chain394bAct('chase', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('DC-20270102-002');
  expect(r2.totalYuan).toBe(1100);
  expect(r2.deductYuanBefore).toBe(28500);
  expect(r2.ratePctBefore).toBe(15);
});

test('拒绝零副作用：没记扣点、没开门、暂缺、假店、假种类、现金不够、流水不在场、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain394bHelp(3, 'negotiate', true)`,
    `chain394bHelp(4, 'chase', true)`,
    `chain394bHelp(5, 'negotiate', true)`,
    `chain394bHelp(6, 'chase', true)`,
    `chain394bHelp(999, 'negotiate', true)`,
    `chain394bHelp(1, 'night', true)`,
    `chain394bAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain394bHelp(1, 'negotiate', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  const g2 = fresh();
  ev(g2, 'delete GAME.state.money.journal;');
  const v2 = J(g2, 'chain394bView(1)');
  expect(v2.sel.phase).toBe('missing');
  expect(v2.sel.deductYuan).toBeNull();
  expect(v2.sel.ratePct).toBeNull();
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g2, `chain394bHelp(1, 'negotiate', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  const g3 = fresh();
  ev(g3, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gated = J(g3, `chain394bHelp(1, 'negotiate', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g3)).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain394bHelp(1, 'negotiate', true)`);
  let v = J(g, 'chain394bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 1600 });
  adv(g, 30);
  ev(g, `GAME.state.money.journal.push(
      { day: 243, acct: 'rev_store', amountC: 20000000,
        memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
      { day: 243, acct: 'rent', amountC: -2600000,
        memo: '商场联营扣点', bizRef: { type: 'store', id: 1 } });
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain394bView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('heavy');
  expect(v.history[0].phaseNow).toBe('paying');
  expect(v.history[0].ratePctBefore).toBe(20);
  expect(v.history[0].ratePctNow).toBe(13);
  expect(v.history[0].deductYuanBefore).toBe(40000);
  expect(v.history[0].deductYuanNow).toBe(26000);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 1600 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain394bHelp(1, 'negotiate', true)`);
  const saved = J(g, 'GAME.state.cross.chain394b');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'heavy', ordersBefore: 240, deductYuanBefore: 40000,
    deductCountBefore: 2, ratePctBefore: 20,
    monthRevYuanBefore: 200000, dailyRevBefore: 8600,
    storeRatingBefore: 4.3, healthBefore: 82,
    basisYuan: 8600, day: 214, basis: '假' };
  saved.entries.push(
    { kind: 'chase', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'paying', ordersBefore: 150, deductYuanBefore: 12000,
      deductCountBefore: 1, ratePctBefore: 12,
      monthRevYuanBefore: 100000, dailyRevBefore: 4800,
      storeRatingBefore: 4.6, healthBefore: 90,
      basisYuan: 4800, baseYuan: 800, subYuan: 200, totalYuan: 1000,
      day: 214, docNo: 'DC-20261203-777', basis: '假' },
    { ...base, kind: 'chase', baseYuan: 800, subYuan: 300,
      totalYuan: 9999, docNo: 'DC-20261203-778' },
    { ...base, kind: 'chase', baseYuan: 800, subYuan: 300,
      totalYuan: 1100, day: 999, docNo: 'DC-20261203-001' },
    { ...base, kind: 'negotiate', phaseBefore: 'calm',
      baseYuan: 1200, subYuan: 400, totalYuan: 1600,
      docNo: 'KT-20261203-779' },
    { ...base, kind: 'negotiate', ratePctBefore: 19,
      baseYuan: 1200, subYuan: 400, totalYuan: 1600,
      docNo: 'KT-20261203-780' },
    { ...base, kind: 'negotiate', deductYuanBefore: 0,
      ratePctBefore: 0,
      baseYuan: 1200, subYuan: 400, totalYuan: 1600,
      docNo: 'KT-20261203-781' },
    { ...base, kind: 'negotiate', storeId: '__proto__',
      baseYuan: 1200, subYuan: 400, totalYuan: 1600,
      docNo: 'KT-20261203-782' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain394bRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain394bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('KT-20261203-001');
  const r = J(g, `chain394bHelp(2, 'chase', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1000);
  ev(g, 'chain394bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain394bView(1)').history).toHaveLength(0);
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
  ev(g, `_btns = [mkBtn('sel|2')]; chain394bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain394bView()').selId).toBe('2');
  ev(g, `_btns = [mkBtn('ask|negotiate|1')]; chain394bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain394bCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|negotiate|1')]; chain394bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1600);
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain394bMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('商场扣点');
});

test('v3.97审计：扣点认提成租约租金对账流水，团购流水不串进来', () => {
  const g = fresh();
  ev(g, `
  GAME.state.money.journal = [
    { day: 213, acct: 'rent', amountC: -4000000,
      memo: '行无疆·天河店租金对账（保底加提成，本月营收 ¥200,000，应交 ¥50,000，已按固定租金交 ¥10,000）',
      bizRef: { type: 'rentops', id: 1 } },
    { day: 213, acct: 'rent', amountC: -9990000,
      memo: '团购佣金扣点', bizRef: { type: 'store', id: 1 } }
  ];
  GAME.state.cross = GAME.state.cross || {};
  GAME.state.cross.rentops = { contracts: {
    1: { storeId: '1', mode: 'baseShare', baseMonthly: 10000,
      fixedMonthly: 10000, rate: 0.06 },
    2: { storeId: '2', mode: 'pureShare', baseMonthly: 0,
      fixedMonthly: 8000, rate: 0.09 } } };`);
  const v = J(g, 'chain394bView(1)');
  expect(v.sel).toMatchObject({ phase: 'heavy', deductYuan: 40000,
    monthRevYuan: 200000, ratePct: 20, rentYuan: 50000,
    settleYuan: 50000, hasContract: true });
  const v2 = J(g, 'chain394bView(2)');
  expect(v2.sel.phase).toBe('missing'); // 签了提成还没到对账日
  expect(v2.sel.missing.join('')).toContain('租金对账流水');
  const r = J(g, `chain394bHelp(1, 'negotiate', true)`);
  expect(r.ok).toBe(true); // 干预不再恒死
});
