/* twin v3.91 · 品牌联名活动怎么传到账上（chain391b.js）：
 * 联名曝光→新客进店→联名款销量毛利→授权费物料成本→
 * 现金机会成本→合作方/店长/老客/总部市场关系，只读
 * 现账；亲手办联名物料加印或联名款试吃引流（两步确
 * 认、只走公司现金 misc 科目一处出口挂店编号留单号
 * 凭证、同店隔三十天、拒绝零副作用、只记台账快照不
 * 改活动账曝光新客、未受影响店不动）；一个月回看对
 * 照。只看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。天河店在办「与青柠汽水
 * 联名」曝光 10%、预算 ¥60,000、新客 320 位、毛利增量
 * ¥18,000、真实花费 ¥6,500，日营收 ¥8,600，物料加印
 * ¥1,700、试吃引流 ¥1,100；北京1店曝光 5% 在办；深圳
 * 店没办联名；广州旧店没开门；上海店联名曝光读数暂
 * 缺；无账店联名正热但日营收暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain391b.js');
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
  GAME.state.cross = GAME.state.cross || {};
  GAME.state.cross.mktledger330 = { v: 1, seq: 3, pool: 200000,
    buckets: { ad: 0, social: 0, offline: 100000, delivery: 0 },
    requests: [], log: [],
    campaigns: [
      { id: 'c1', name: '与青柠汽水联名·夏日限定', type: '联名',
        channel: 'offline', claim: '联名', storeIds: ['1', '4', '6'],
        budget: 60000, traffic: 0.10, startDay: 210, days: 14,
        endDay: 223, status: '执行', createdDay: 205,
        actuals: { grossMarginGain: 18000, baseline: 6000,
          discount: 2000, cannibalization: 500, fulfillment: 1500,
          media: 3000, newCustomers: 320 },
        attribution: { grossMarginGain: 18000, baseline: 6000,
          discount: 2000, cannibalization: 500, fulfillment: 1500,
          media: 3000, totalCost: 6500, incremental: 5500,
          newCustomers: 320 } },
      { id: 'c2', name: '与本地茶饮联名', type: '联名',
        channel: 'social', claim: '联名', storeIds: ['2'],
        budget: 30000, traffic: 0.05, startDay: 212, days: 10,
        endDay: 221, status: '执行', createdDay: 208,
        actuals: { grossMarginGain: 8000, baseline: 3000,
          discount: 800, cannibalization: 200, fulfillment: 600,
          media: 1200, newCustomers: 90 },
        attribution: { grossMarginGain: 8000, baseline: 3000,
          discount: 800, cannibalization: 200, fulfillment: 600,
          media: 1200, totalCost: 2600, incremental: 2400,
          newCustomers: 90 } },
      { id: 'c3', name: '与文创市集联名', type: '联名',
        channel: 'offline', claim: '联名', storeIds: ['5'],
        budget: 20000, startDay: 213, days: 7,
        endDay: 219, status: '执行', createdDay: 210,
        actuals: null, attribution: null },
      { id: 'c4', name: '周末促销', type: '促销',
        channel: 'offline', claim: '促销', storeIds: ['3'],
        budget: 10000, traffic: 0.09, startDay: 213, days: 3,
        endDay: 215, status: '执行', createdDay: 212,
        actuals: null, attribution: null }
    ] };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  ledger: GAME.state.cross.mktledger330,
  chain: (GAME.state.cross && GAME.state.cross.chain391b) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain391b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：曝光新客毛利授权物料现金关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain391bView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.hotCount).toBe(2); // 天河店、无账店
  expect(v.group.warmCount).toBe(1); // 北京1店
  expect(v.group.newCustTotal).toBe(410); // 320+90，同场不重复算
  expect(v.group.grossMarginTotal).toBe(26000);
  expect(v.group.budgetTotal).toBe(90000);
  expect(v.rows[0].name).toBe('行无疆·天河店');
  const v1 = J(g, 'chain391bView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'hot',
    phaseName: '联名正热', campaignName: '与青柠汽水联名·夏日限定',
    campaignStart: 210, campaignEnd: 223, exposurePct: 10,
    budgetYuan: 60000, newCustomers: 320, grossMarginYuan: 18000,
    campaignCostYuan: 6500, incrementalYuan: 5500,
    dailyRevYuan: 8600, mgr: '陈店长' });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['exposure', 'newcust', 'margin', 'cost', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('合作方');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('老客');
  expect(chainText).toContain('总部市场');
  expect(chainText).toContain('授权费');
  expect(chainText).toContain('暂缺'); // 授权费与联名款份数现账没单独记
  expect(chainText).toContain('不重复算');
  expect(v1.steps.reprint).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 500, totalYuan: 1700 });
  expect(v1.steps.tasting).toMatchObject(
    { can: true, baseYuan: 800, subYuan: 300, totalYuan: 1100 });
  const v2 = J(g, 'chain391bView(2)');
  expect(v2.sel).toMatchObject({ phase: 'warm', exposurePct: 5, newCustomers: 90 });
  expect(v2.steps.reprint.totalYuan).toBe(1500);
  expect(v2.steps.tasting.totalYuan).toBe(1000);
  /* 没办联名、没开门、曝光暂缺、日营收暂缺明说，不编 */
  const calm = J(g, 'chain391bView(3)');
  expect(calm.sel.phase).toBe('calm');
  expect(calm.steps.reprint.can).toBe(false);
  const closed = J(g, 'chain391bView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const noRead = J(g, 'chain391bView(5)');
  expect(noRead.sel.phase).toBe('missing');
  expect(noRead.sel.exposurePct).toBeNull();
  expect(noRead.missing.join('')).toContain('暂缺');
  expect(noRead.steps.tasting.can).toBe(false);
  const noRev = J(g, 'chain391bView(6)');
  expect(noRev.sel.phase).toBe('hot');
  expect(noRev.sel.dailyRevYuan).toBeNull();
  expect(noRev.steps.reprint.can).toBe(false);
  const html = ev(g, 'chain391bCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch391b-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain391bHelp(1, 'reprint')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1700);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain391bHelp(1, 'reprint', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('LM-20261203-001');
  expect(r.totalYuan).toBe(1700);
  expect(r.exposurePctBefore).toBe(10);
  expect(r.newCustBefore).toBe(320);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1700);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-170000);
  expect(hit.bizRef).toEqual({ type: 'chain391b', id: 1 });
  expect(hit.memo).toContain('联名物料加印');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, 'GAME.state.cross.mktledger330')).toEqual(before.ledger);
  const again = J(g, `chain391bHelp(1, 'tasting', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1700);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  adv(g, 30);
  /* 一个月后联名续办一轮，隔三十天可办下一回，走统一入口 */
  ev(g, `GAME.state.cross.mktledger330.campaigns.forEach(function (c) {
    if (c.id === 'c1') { c.startDay = 240; c.endDay = 253; } });`);
  const r2 = J(g, `chain391bAct('tasting', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('SC-20270102-002');
  expect(r2.totalYuan).toBe(1100);
});

test('拒绝零副作用：没办联名、没开门、暂缺、假店、假种类、现金不够、活动账不在场、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain391bHelp(3, 'reprint', true)`,
    `chain391bHelp(4, 'tasting', true)`,
    `chain391bHelp(5, 'reprint', true)`,
    `chain391bHelp(6, 'tasting', true)`,
    `chain391bHelp(999, 'reprint', true)`,
    `chain391bHelp(1, 'night', true)`,
    `chain391bAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain391bHelp(1, 'reprint', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
  const g2 = fresh();
  ev(g2, 'delete GAME.state.cross.mktledger330;');
  const v2 = J(g2, 'chain391bView(1)');
  expect(v2.sel.phase).toBe('missing');
  expect(v2.sel.exposurePct).toBeNull();
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g2, `chain391bHelp(1, 'reprint', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  const g3 = fresh();
  ev(g3, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gated = J(g3, `chain391bHelp(1, 'reprint', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g3)).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain391bHelp(1, 'reprint', true)`);
  let v = J(g, 'chain391bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 1700 });
  adv(g, 30);
  ev(g, `GAME.state.cross.mktledger330.campaigns.forEach(function (c) {
      if (c.id === 'c1') { c.startDay = 240; c.endDay = 253;
        c.actuals.newCustomers = 520;
        c.attribution.newCustomers = 520;
        c.actuals.grossMarginGain = 26000;
        c.attribution.grossMarginGain = 26000; } });
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain391bView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('hot');
  expect(v.history[0].phaseNow).toBe('hot');
  expect(v.history[0].exposurePctBefore).toBe(10);
  expect(v.history[0].exposurePctNow).toBe(10);
  expect(v.history[0].newCustBefore).toBe(320);
  expect(v.history[0].newCustNow).toBe(520);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 1700 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain391bHelp(1, 'reprint', true)`);
  const saved = J(g, 'GAME.state.cross.chain391b');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'hot', campaignNameBefore: '与青柠汽水联名·夏日限定',
    campaignStartBefore: 210, campaignEndBefore: 223,
    exposurePctBefore: 10, budgetBefore: 60000,
    newCustBefore: 320, grossMarginBefore: 18000,
    incrementalBefore: 5500, campaignCostBefore: 6500,
    dailyRevBefore: 8600, storeRatingBefore: 4.3, healthBefore: 82,
    basisYuan: 8600, day: 214, basis: '假' };
  saved.entries.push(
    { kind: 'tasting', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'warm', campaignNameBefore: '与本地茶饮联名',
      campaignStartBefore: 212, campaignEndBefore: 221,
      exposurePctBefore: 5, budgetBefore: 30000,
      newCustBefore: 90, grossMarginBefore: 8000,
      incrementalBefore: 2400, campaignCostBefore: 2600,
      dailyRevBefore: 4800, storeRatingBefore: 4.6, healthBefore: 90,
      basisYuan: 4800, baseYuan: 800, subYuan: 200, totalYuan: 1000,
      day: 214, docNo: 'SC-20261203-777', basis: '假' },
    { ...base, kind: 'tasting', baseYuan: 800, subYuan: 300,
      totalYuan: 9999, docNo: 'SC-20261203-778' },
    { ...base, kind: 'tasting', baseYuan: 800, subYuan: 300,
      totalYuan: 1100, day: 999, docNo: 'SC-20261203-001' },
    { ...base, kind: 'reprint', phaseBefore: 'calm',
      baseYuan: 1200, subYuan: 500, totalYuan: 1700,
      docNo: 'LM-20261203-779' },
    { ...base, kind: 'reprint', exposurePctBefore: 0,
      baseYuan: 1200, subYuan: 500, totalYuan: 1700,
      docNo: 'LM-20261203-780' },
    { ...base, kind: 'reprint', campaignStartBefore: 180,
      campaignEndBefore: 190,
      baseYuan: 1200, subYuan: 500, totalYuan: 1700,
      docNo: 'LM-20261203-781' },
    { ...base, kind: 'reprint', storeId: '__proto__',
      baseYuan: 1200, subYuan: 500, totalYuan: 1700,
      docNo: 'LM-20261203-782' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain391bRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain391bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('LM-20261203-001');
  const r = J(g, `chain391bHelp(2, 'tasting', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1000);
  ev(g, 'chain391bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain391bView(1)').history).toHaveLength(0);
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
  ev(g, `_btns = [mkBtn('sel|2')]; chain391bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain391bView()').selId).toBe('2');
  ev(g, `_btns = [mkBtn('ask|reprint|1')]; chain391bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain391bCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|reprint|1')]; chain391bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1700);
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain391bMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('品牌联名活动');
});
