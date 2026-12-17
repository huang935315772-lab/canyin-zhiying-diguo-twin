/* twin v3.94 · 节假日用工怎么传到账上（chain394a.js）：
 * 假期从哪来→排班加班人手够不够→加班费人力成本→排
 * 班缺口服务等待→营收利润现金机会成本→现金摆哪头→
 * 员工/店长/总部人事/客人关系，只读现账；亲手办节前
 * 排班储备或节后轮休慰问（各守其时、两步确认、只走
 * 公司现金 misc 科目一处出口挂店编号留单号凭证、同店
 * 隔三十天、拒绝零副作用、只记台账快照不改排班表与
 * 发薪、未受影响店不动）；一个月回看对照。只看不落
 * 键、读档清洗防假记录挤占。 */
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

/* 游戏日 240 = 2026年12月29日，元旦假期（2027年1月1
 * 日至1月3日、放 3 天）还剩 3 天，来客大约多 10%。
 * 天河店在岗 12 人、大约需要 14 人、缺 2 人，加班费约
 * ¥10,800，客人约多等 12 分钟，一天约少卖 ¥676，假
 * 期约多卖 ¥2,580，节前排班储备 ¥2,160、节后轮休慰
 * 问 ¥1,400；北京1店在岗 20 人缺 2 人；深圳店在岗
 * 10 人缺 1 人；广州旧店没开门；无人店在岗暂缺；无
 * 账店日营收暂缺。 */
function fresh(day = 240) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain394a.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = ${day}; gDay = ${day};
  GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 12, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', seats: 72,
      staff: 20, rating: 4.6, health: 90, revenue: 11000,
      lastDay: { revenue: 12000, orders: 300, netProfit: 2000 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      kind: '快餐', mgr: '李店长', status: '营业中', seats: 48,
      staff: 10, rating: 4.5, health: 88, revenue: 6200,
      lastDay: { revenue: 6000, orders: 180, netProfit: 900 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      kind: '正餐', mgr: '赵店长', status: '装修中', seats: 56,
      staff: 8, rating: 4.2, health: 80, revenue: 0,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 } },
    { id: 5, name: '行无疆·无人店', city: '上海', zone: '静安寺',
      kind: '正餐', mgr: '刘店长', status: '营业中', seats: 60,
      rating: 4.4, health: 85, revenue: 5200,
      lastDay: { revenue: 5000, orders: 160, netProfit: 700 } },
    { id: 6, name: '行无疆·无账店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '周店长', status: '营业中', seats: 50,
      staff: 9, rating: 0, health: 75, revenue: 0,
      lastDay: { revenue: 0, orders: 0 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain394a)');
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }

test('链条读现账：假期排班缺口加班费等待少卖集团账现金关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain394aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月29日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.eligibleCount).toBe(5);
  expect(v.group.gapTotal).toBe(6);
  expect(v.group.overtimeTotal).toBe(45900);
  expect(v.group.estLostTotal).toBe(1576);
  expect(v.group.holiday.fest).toMatchObject({ name: '元旦',
    phase: 'before', offsetDays: 3, holidayDays: 3, surgePct: 10 });
  const v1 = J(g, 'chain394aView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'before',
    phaseName: '节前', festivalName: '元旦', offsetDays: 3,
    staff: 12, needStaff: 14, gap: 2, overtimePayYuan: 10800,
    waitExtraMin: 12, estLostRevDayYuan: 676, extraRevYuan: 2580,
    dailyRevYuan: 8600, mgr: '陈店长' });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['holiday', 'staffing', 'overtime', 'wait', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('员工');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('总部人事');
  expect(chainText).toContain('客人');
  expect(chainText).toContain('估算');
  expect(chainText).toContain('不重复');
  expect(chainText).toContain('2027年1月1日');
  expect(chainText).toContain('三倍工资');
  expect(v1.steps.reserve).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 960, totalYuan: 2160 });
  /* 节后慰问节前办不了，各守其时 */
  expect(v1.steps.rest.can).toBe(false);
  expect(v1.steps.rest.why).toContain('还没开始');
  const v3 = J(g, 'chain394aView(3)');
  expect(v3.sel).toMatchObject({ staff: 10, needStaff: 11, gap: 1,
    waitExtraMin: 6, estLostRevDayYuan: 300 });
  expect(v3.steps.reserve.totalYuan).toBe(2000);
  /* 没开门、在岗暂缺、日营收暂缺明说，不编 */
  const closed = J(g, 'chain394aView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  expect(closed.steps.reserve.can).toBe(false);
  const noStaff = J(g, 'chain394aView(5)');
  expect(noStaff.sel.staff).toBeNull();
  expect(noStaff.sel.gap).toBeNull();
  expect(noStaff.missing.join('')).toContain('在岗人数');
  expect(noStaff.steps.reserve.can).toBe(false);
  const noRev = J(g, 'chain394aView(6)');
  expect(noRev.sel.dailyRevYuan).toBeNull();
  expect(noRev.sel.estLostRevDayYuan).toBeNull();
  expect(noRev.steps.reserve.can).toBe(false);
  /* 只看卡也不落键、不动任何现账 */
  const html = ev(g, 'chain394aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch394a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：节前储备先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain394aHelp(1, 'reserve')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2160);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain394aHelp(1, 'reserve', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('PB-20261229-001');
  expect(r.totalYuan).toBe(2160);
  expect(r.festivalName).toBe('元旦');
  expect(r.offsetDaysBefore).toBe(3);
  expect(r.gapBefore).toBe(2);
  expect(r.overtimePayBefore).toBe(10800);
  expect(r.dateTxt).toBe('2026年12月29日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2160);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-216000);
  expect(hit.bizRef).toEqual({ type: 'chain394a', id: 1 });
  expect(hit.memo).toContain('节前排班储备');
  /* 只记干预：门店一分一毫不动 */
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  /* 假期结束想办慰问，冷却没到也办不了，钱不动 */
  setDay(g, 246);
  const again = J(g, `chain394aHelp(1, 'rest', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月28日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2160);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
});

test('节后轮休慰问：假期结束七天内可办，假期中与平日婉拒', () => {
  const g = fresh(246); /* 2027年1月4日，元旦假期结束 1 天 */
  const v = J(g, 'chain394aView(1)');
  expect(v.sel).toMatchObject({ phase: 'after', phaseName: '节后',
    festivalName: '元旦', offsetDays: 1 });
  expect(v.steps.rest).toMatchObject(
    { can: true, baseYuan: 800, subYuan: 600, totalYuan: 1400 });
  expect(v.steps.reserve.can).toBe(false);
  const r = J(g, `chain394aAct('rest', 1, true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('LX-20270104-001');
  expect(r.totalYuan).toBe(1400);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1400);
  /* 假期正当中：两件都赶不上趟 */
  const g2 = fresh(244); /* 2027年1月2日，假期中 */
  const v2 = J(g2, 'chain394aView(1)');
  expect(v2.sel.phase).toBe('during');
  expect(v2.steps.reserve.can).toBe(false);
  expect(v2.steps.rest.can).toBe(false);
  expect(J(g2, `chain394aHelp(1, 'reserve', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  /* 平日：明说下一个假期，不编假期，干预婉拒 */
  const g3 = fresh(214); /* 2026年12月3日 */
  const v3 = J(g3, 'chain394aView(1)');
  expect(v3.sel.phase).toBe('calm');
  expect(v3.group.holiday.fest).toBeNull();
  expect(v3.group.holiday.next.name).toBe('元旦');
  expect(v3.missing.join('')).toContain('不在假期边上');
  expect(J(g3, `chain394aHelp(1, 'reserve', true)`).ok).toBe(false);
  expect(hasKey(g3)).toBe(false);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(500000);
});

test('拒绝零副作用：时辰不对、没开门、暂缺、假店、假种类、现金不够、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain394aHelp(1, 'rest', true)`,
    `chain394aHelp(4, 'reserve', true)`,
    `chain394aHelp(5, 'reserve', true)`,
    `chain394aHelp(6, 'reserve', true)`,
    `chain394aHelp(999, 'reserve', true)`,
    `chain394aHelp(1, 'night', true)`,
    `chain394aAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain394aHelp(1, 'reserve', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
  /* 大额核对没确认：一分钱不动、不落键 */
  const g4 = fresh();
  ev(g4, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gated = J(g4, `chain394aHelp(1, 'reserve', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g4)).toBe(false);
  expect(ev(g4, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain394aHelp(1, 'reserve', true)`);
  let v = J(g, 'chain394aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月28日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 2160 });
  setDay(g, 270);
  /* 一个月后假期早过完、在岗补了人、营收变了 */
  ev(g, `GAME.state.stores.list[0].staff = 14;
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain394aView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('before');
  expect(v.history[0].phaseNow).toBe('calm');
  expect(v.history[0].festivalName).toBe('元旦');
  expect(v.history[0].staffBefore).toBe(12);
  expect(v.history[0].staffNow).toBe(14);
  expect(v.history[0].gapBefore).toBe(2);
  expect(v.history[0].gapNow).toBeNull();
  expect(v.history[0].overtimePayBefore).toBe(10800);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 2160 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain394aHelp(1, 'reserve', true)`);
  const saved = J(g, 'GAME.state.cross.chain394a');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'before', festivalName: '元旦',
    festivalStartDayBefore: 243, festivalEndDayBefore: 245,
    holidayDaysBefore: 3, offsetDaysBefore: 3, surgePctBefore: 10,
    staffBefore: 12, needStaffBefore: 14, gapBefore: 2,
    overtimePayBefore: 10800, waitExtraMinBefore: 12,
    estLostRevDayBefore: 676, extraRevBefore: 2580,
    dailyOrdersBefore: 240, dailyRevBefore: 8600,
    storeRatingBefore: 4.3, healthBefore: 82,
    basisStaff: 12, day: 240, basis: '假' };
  saved.entries.push(
    /* 无流水凭证的近记录，想堵北京店 */
    { kind: 'reserve', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'before', festivalName: '元旦',
      festivalStartDayBefore: 243, festivalEndDayBefore: 245,
      holidayDaysBefore: 3, offsetDaysBefore: 3, surgePctBefore: 10,
      staffBefore: 20, needStaffBefore: 22, gapBefore: 2,
      overtimePayBefore: 18000, waitExtraMinBefore: 12,
      estLostRevDayBefore: 600, extraRevBefore: 3600,
      dailyOrdersBefore: 300, dailyRevBefore: 12000,
      storeRatingBefore: 4.6, healthBefore: 90,
      basisStaff: 20, baseYuan: 1200, subYuan: 1600, totalYuan: 2800,
      day: 240, docNo: 'PB-20261229-777', basis: '假' },
    { ...base, kind: 'reserve', baseYuan: 1200, subYuan: 960,
      totalYuan: 9999, docNo: 'PB-20261229-778' },
    { ...base, kind: 'reserve', baseYuan: 1200, subYuan: 960,
      totalYuan: 2160, day: 999, docNo: 'PB-20261229-001' },
    { ...base, kind: 'rest', phaseBefore: 'after',
      baseYuan: 800, subYuan: 600, totalYuan: 1400,
      docNo: 'LX-20261229-779' },
    { ...base, kind: 'reserve', festivalName: '国庆',
      baseYuan: 1200, subYuan: 960, totalYuan: 2160,
      docNo: 'PB-20261229-780' },
    { ...base, kind: 'reserve', gapBefore: 9,
      baseYuan: 1200, subYuan: 960, totalYuan: 2160,
      docNo: 'PB-20261229-781' },
    { ...base, kind: 'reserve', overtimePayBefore: 99999,
      baseYuan: 1200, subYuan: 960, totalYuan: 2160,
      docNo: 'PB-20261229-782' },
    { ...base, kind: 'reserve', offsetDaysBefore: 9,
      baseYuan: 1200, subYuan: 960, totalYuan: 2160,
      docNo: 'PB-20261229-783' },
    { ...base, kind: 'reserve', storeId: '__proto__',
      baseYuan: 1200, subYuan: 960, totalYuan: 2160,
      docNo: 'PB-20261229-784' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 240, count: 9 } };
  ev(g, `chain394aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain394aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('PB-20261229-001');
  const r = J(g, `chain394aHelp(2, 'reserve', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(2800);
  ev(g, 'chain394aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain394aView(1)').history).toHaveLength(0);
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
  chain394aBind(_root, function () {});
  `);
  /* 选店按钮 */
  ev(g, `_btns = [mkBtn('sel|2')]; chain394aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain394aView()').selId).toBe('2');
  /* 先问一句再确认真办 */
  ev(g, `_btns = [mkBtn('ask|reserve|1')]; chain394aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain394aCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|reserve|1')]; chain394aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2160);
  /* 挂载到总部容器 */
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain394aMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('节假日用工');
});

test('v3.97审计：View只看不写回、seq保留存档序号', () => {
  const g = fresh();
  ev(g, `GAME.state.cross = GAME.state.cross || {};
  GAME.state.cross.chain394a = { v: 1, seq: 500, engagedDay: 214,
    stores: { 2: { storeId: '2', lastDay: 214, count: 9 } },
    entries: [{ junk: true }] };`);
  const before = J(g, 'GAME.state.cross.chain394a');
  J(g, 'chain394aView(1)');
  expect(J(g, 'GAME.state.cross.chain394a')).toEqual(before);
  ev(g, 'chain394aRestore(GAME.state.cross.chain394a)');
  expect(ev(g, 'GAME.state.cross.chain394a.seq')).toBe(500);
});
