/* twin v3.92 · 员工宿舍怎么传到账上（chain392b.js）：
 * 宿舍人数花费→睡不好传到上工→宿舍钱跟工资比→房租
 * 水电从哪出→现金机会成本→店长/住宿舍员工/总部人事
 * 行政/房东物业关系，只读现账；亲手办宿舍添置修缮或
 * 住宿补贴加一档（两步确认、只走公司现金 misc 科目
 * 一处出口挂店编号留单号凭证、同店隔三十天、拒绝零
 * 副作用、只记台账快照不改总账流水店员人数、未受影
 * 响店不动）；一个月回看对照。只看不落键、读档清洗
 * 防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。天河店店员 20 人、本月
 * 宿舍 ¥20,000（2 笔）、人均 ¥1,000 宿舍吃紧，人工
 * 工资 ¥90,000，日营收 ¥8,600，添置修缮 ¥2,000、住
 * 宿补贴 ¥1,400；北京1店店员 16 人、宿舍 ¥6,400、人
 * 均 ¥400 在住；深圳店没记宿舍花费；广州旧店没开
 * 门；上海店记着宿舍但店员人数暂缺；无账店宿舍吃紧
 * 但日营收暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain392b.js');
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
      rating: 4.4, health: 85, revenue: 5200,
      lastDay: { revenue: 5000, orders: 160, netProfit: 700 } },
    { id: 6, name: '行无疆·无账店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '周店长', status: '营业中', seats: 50,
      staff: 18, rating: 0, health: 75, revenue: 0,
      lastDay: { revenue: 0, orders: 0 } }
  ];
  GAME.state.money.journal = [
    { day: 212, acct: 'misc', amountC: -1600000,
      memo: '员工宿舍房租', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -400000,
      memo: '宿舍水电', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'labor', amountC: -9000000,
      memo: '本月工资', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'misc', amountC: -640000,
      memo: '员工住宿', bizRef: { type: 'store', id: 2 } },
    { day: 213, acct: 'labor', amountC: -6400000,
      memo: '本月工资', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'misc', amountC: -500000,
      memo: '员工宿舍房租', bizRef: { type: 'store', id: 4 } },
    { day: 212, acct: 'misc', amountC: -800000,
      memo: '员工宿舍房租', bizRef: { type: 'store', id: 5 } },
    { day: 212, acct: 'misc', amountC: -1800000,
      memo: '员工宿舍房租', bizRef: { type: 'store', id: 6 } },
    { day: 200, acct: 'misc', amountC: -9990000,
      memo: '上月员工宿舍房租', bizRef: { type: 'store', id: 3 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  chain: (GAME.state.cross && GAME.state.cross.chain392b) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain392b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：宿舍上工工资房租现金关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain392bView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.heavyCount).toBe(2); // 天河店、无账店
  expect(v.group.housedCount).toBe(1); // 北京1店
  expect(v.group.dormTotal).toBe(44400); // 20000+6400+18000
  expect(v.group.staffTotal).toBe(54); // 20+16+18
  expect(v.rows[0].name).toBe('行无疆·天河店');
  const v1 = J(g, 'chain392bView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'heavy',
    phaseName: '宿舍吃紧', staff: 20, dormYuan: 20000,
    dormCount: 2, perHeadYuan: 1000, laborYuan: 90000,
    dormSharePct: 22.2, dailyRevYuan: 8600, mgr: '陈店长' });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['dorm', 'work', 'share', 'cost', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('住宿舍的员工');
  expect(chainText).toContain('总部人事行政');
  expect(chainText).toContain('房东物业');
  expect(chainText).toContain('暂缺'); // 住宿人数、迟到请假、房租水电分项没单独记
  expect(chainText).toContain('不重复算');
  expect(v1.steps.repair).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 500, totalYuan: 2000 });
  expect(v1.steps.subsidy).toMatchObject(
    { can: true, baseYuan: 1000, subYuan: 400, totalYuan: 1400 });
  const v2 = J(g, 'chain392bView(2)');
  expect(v2.sel).toMatchObject({ phase: 'housed', perHeadYuan: 400, dormYuan: 6400 });
  expect(v2.steps.repair.totalYuan).toBe(1800);
  expect(v2.steps.subsidy.totalYuan).toBe(1200);
  /* 没记宿舍、没开门、人数暂缺、日营收暂缺明说，不编 */
  const calm = J(g, 'chain392bView(3)');
  expect(calm.sel.phase).toBe('calm'); // 上月宿舍流水不算本月
  expect(calm.sel.dormYuan).toBeNull();
  expect(calm.steps.repair.can).toBe(false);
  const closed = J(g, 'chain392bView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const noStaff = J(g, 'chain392bView(5)');
  expect(noStaff.sel.phase).toBe('missing');
  expect(noStaff.sel.perHeadYuan).toBeNull();
  expect(noStaff.missing.join('')).toContain('暂缺');
  expect(noStaff.steps.subsidy.can).toBe(false);
  const noRev = J(g, 'chain392bView(6)');
  expect(noRev.sel.phase).toBe('heavy');
  expect(noRev.sel.dailyRevYuan).toBeNull();
  expect(noRev.steps.repair.can).toBe(false);
  const html = ev(g, 'chain392bCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch392b-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain392bHelp(1, 'repair')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2000);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain392bHelp(1, 'repair', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('SX-20261203-001');
  expect(r.totalYuan).toBe(2000);
  expect(r.perHeadYuanBefore).toBe(1000);
  expect(r.dormYuanBefore).toBe(20000);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2000);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-200000);
  expect(hit.bizRef).toEqual({ type: 'chain392b', id: 1 });
  expect(hit.memo).toContain('宿舍添置修缮');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  /* 亲手办的钱不进本月宿舍花费重复算 */
  expect(J(g, 'chain392bView(1)').sel.dormYuan).toBe(20000);
  const again = J(g, `chain392bHelp(1, 'subsidy', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2000);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  adv(g, 30);
  /* 一个月后新月份宿舍流水记上，隔三十天可办下一回，走统一入口 */
  ev(g, `GAME.state.money.journal.push(
    { day: 243, acct: 'misc', amountC: -1900000,
      memo: '员工宿舍房租', bizRef: { type: 'store', id: 1 } });`);
  const r2 = J(g, `chain392bAct('subsidy', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('BZ-20270102-002');
  expect(r2.totalYuan).toBe(1400);
  expect(r2.dormYuanBefore).toBe(19000);
});

test('拒绝零副作用：没记宿舍、没开门、暂缺、假店、假种类、现金不够、流水不在场、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain392bHelp(3, 'repair', true)`,
    `chain392bHelp(4, 'subsidy', true)`,
    `chain392bHelp(5, 'repair', true)`,
    `chain392bHelp(6, 'subsidy', true)`,
    `chain392bHelp(999, 'repair', true)`,
    `chain392bHelp(1, 'night', true)`,
    `chain392bAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain392bHelp(1, 'repair', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  const g2 = fresh();
  ev(g2, 'delete GAME.state.money.journal;');
  const v2 = J(g2, 'chain392bView(1)');
  expect(v2.sel.phase).toBe('missing');
  expect(v2.sel.dormYuan).toBeNull();
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g2, `chain392bHelp(1, 'repair', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  const g3 = fresh();
  ev(g3, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gated = J(g3, `chain392bHelp(1, 'repair', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g3)).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain392bHelp(1, 'repair', true)`);
  let v = J(g, 'chain392bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 2000 });
  adv(g, 30);
  ev(g, `GAME.state.money.journal.push(
      { day: 243, acct: 'misc', amountC: -1300000,
        memo: '员工宿舍房租', bizRef: { type: 'store', id: 1 } });
    GAME.state.stores.list[0].staff = 22;
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain392bView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('heavy');
  expect(v.history[0].phaseNow).toBe('housed');
  expect(v.history[0].perHeadYuanBefore).toBe(1000);
  expect(v.history[0].perHeadYuanNow).toBe(591);
  expect(v.history[0].dormYuanBefore).toBe(20000);
  expect(v.history[0].dormYuanNow).toBe(13000);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 2000 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain392bHelp(1, 'repair', true)`);
  const saved = J(g, 'GAME.state.cross.chain392b');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'heavy', staffBefore: 20, dormYuanBefore: 20000,
    dormCountBefore: 2, perHeadYuanBefore: 1000,
    laborYuanBefore: 90000, dailyRevBefore: 8600,
    storeRatingBefore: 4.3, healthBefore: 82,
    basisYuan: 8600, day: 214, basis: '假' };
  saved.entries.push(
    { kind: 'subsidy', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'housed', staffBefore: 16, dormYuanBefore: 6400,
      dormCountBefore: 1, perHeadYuanBefore: 400,
      laborYuanBefore: 64000, dailyRevBefore: 4800,
      storeRatingBefore: 4.6, healthBefore: 90,
      basisYuan: 4800, baseYuan: 1000, subYuan: 200, totalYuan: 1200,
      day: 214, docNo: 'BZ-20261203-777', basis: '假' },
    { ...base, kind: 'subsidy', baseYuan: 1000, subYuan: 400,
      totalYuan: 9999, docNo: 'BZ-20261203-778' },
    { ...base, kind: 'subsidy', baseYuan: 1000, subYuan: 400,
      totalYuan: 1400, day: 999, docNo: 'BZ-20261203-001' },
    { ...base, kind: 'repair', phaseBefore: 'calm',
      baseYuan: 1500, subYuan: 500, totalYuan: 2000,
      docNo: 'SX-20261203-779' },
    { ...base, kind: 'repair', perHeadYuanBefore: 999,
      baseYuan: 1500, subYuan: 500, totalYuan: 2000,
      docNo: 'SX-20261203-780' },
    { ...base, kind: 'repair', dormYuanBefore: 0,
      perHeadYuanBefore: 0,
      baseYuan: 1500, subYuan: 500, totalYuan: 2000,
      docNo: 'SX-20261203-781' },
    { ...base, kind: 'repair', storeId: '__proto__',
      baseYuan: 1500, subYuan: 500, totalYuan: 2000,
      docNo: 'SX-20261203-782' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain392bRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain392bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('SX-20261203-001');
  const r = J(g, `chain392bHelp(2, 'subsidy', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1200);
  ev(g, 'chain392bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain392bView(1)').history).toHaveLength(0);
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
  ev(g, `_btns = [mkBtn('sel|2')]; chain392bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain392bView()').selId).toBe('2');
  ev(g, `_btns = [mkBtn('ask|repair|1')]; chain392bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain392bCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|repair|1')]; chain392bBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2000);
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain392bMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('员工宿舍');
});
