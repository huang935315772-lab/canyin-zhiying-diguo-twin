/* twin v3.62 · 门店员工运营（employee362.js）：选店看员工
 * 人数与五岗缺口（读门店现账与班组岗位 storeCrew344 现
 * 账）、本月招聘培训工服劳保员工餐宿舍离职替补花费（读
 * 总账流水摘要认项），账缺明说暂缺不编；人手只看已知缺
 * 口分档不另造系数，健康评分只读提醒不改原账；亲手全员
 * 培训/替补招募真扣现金经一处科目挂店号带凭证，效果只
 * 记本卡台账不改店员总数与排班防双计，冷却防刷、拒绝零
 * 副作用，只看不落键、开局零变化。 */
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

/* 游戏日 214（2026年12月3日）。1店 8 人 60 座：五岗应到
 * 14、当班 7、缺 7 人；本月流水有人工工资、培训、工服
 * 劳保、员工餐，招聘/宿舍/离职替补暂缺，另有别店与上月
 * 流水不该认进来。2店 12 人 24 座五岗齐了。 */
function fresh(withCrew = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withCrew) load(g, 'store-crew-ops.js');
  load(g, 'employee362.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, staff: 8, status: '营业中',
      revenue: 9900, health: 62, rating: 3.9 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '烘焙',
      area: 80, seats: 24, staff: 12, status: '营业中',
      revenue: 4200, health: 90, rating: 4.6 }
  ];
  GAME.state.money.cash = 500000;
  var _d = GAME.state.time.day;
  GAME.state.money.journal = [
    { day: _d - 1, acct: 'labor', amountC: -3840000,
      bizRef: { type: 'store', id: 1 }, memo: '广州1店11月工资' },
    { day: _d - 1, acct: 'misc', amountC: -120000,
      bizRef: { type: 'store', id: 1 }, memo: '新员工入职培训费' },
    { day: _d - 2, acct: 'misc', amountC: -48000,
      bizRef: { type: 'store', id: 1 }, memo: '工服劳保采购' },
    { day: _d - 2, acct: 'misc', amountC: -96000,
      bizRef: { type: 'store', id: 1 }, memo: '员工餐餐补' },
    { day: _d - 1, acct: 'misc', amountC: -99900,
      bizRef: { type: 'store', id: 2 }, memo: '深圳1店培训费' },
    { day: _d - 40, acct: 'misc', amountC: -77700,
      bizRef: { type: 'store', id: 1 }, memo: '上月宿舍租金' }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);

test('人数岗位与本月分项：照现账摆、暂缺不编、别店上月不认', () => {
  const g = fresh();
  const v = J(g, `employee362View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.staff).toBe(8);
  expect(v.onDuty).toBe(7);
  expect(v.needTotal).toBe(14);
  expect(v.gapTotal).toBe(7);
  expect(v.level).toBe(3);
  expect(v.levelTxt).toContain('✕');
  const roles = Object.fromEntries(v.roles.map(r => [r.key, r]));
  expect(roles.chef.gap).toBe(2);
  expect(roles.cashier.gap).toBe(1);
  expect(v.worstRole.gap).toBe(2);
  expect(v.costs.laborKnown).toBe(true);
  expect(v.costs.laborYuan).toBe(38400);
  const items = Object.fromEntries(v.costs.items.map(x => [x.key, x]));
  expect(items.train.amountYuan).toBe(1200);
  expect(items.uniform.amountYuan).toBe(480);
  expect(items.meal.amountYuan).toBe(960);
  expect(items.hire.known).toBe(false);
  expect(items.hire.amountYuan).toBe(null);
  expect(items.dorm.known).toBe(false); /* 上月宿舍不认进本月 */
  expect(items.turnover.known).toBe(false);
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.text).toContain('不改店员总数和排班');
  const html = ev(g, `employee362CardHTML(1)`);
  expect(html).toContain('安排全员培训');
  expect(html).toContain('安排替补招募');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#14532d'); /* 墨绿 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  expect(html).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM/);
});

test('跨系统只读传导：缺口提醒随健康评分摆、原账一分不改', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `employee362View(1)`);
  expect(v.health).toBe(62);
  expect(v.rating).toBe(3.9);
  expect(v.remindTxt).toContain('缺 7 人');
  expect(v.remindTxt).toContain('不改健康分和顾客评分');
  const v2 = J(g, `employee362View(2)`);
  expect(v2.gapTotal).toBe(0);
  expect(v2.level).toBe(0);
  expect(v2.remindTxt).toContain('五岗都齐了');
  expect(snap(g)).toEqual(before);
});

test('只看不落键、开局零变化：看卡选店都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `employee362CardHTML(1); employee362View(2);
    _employee362SelStore = 2; employee362CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.employee362)`))
    .toBe(false);
});

test('安排全员培训：真扣现金挂店号带凭证、冷却防刷、不改现账', () => {
  const g = fresh();
  const v = J(g, `employee362View(1)`);
  const crewBefore = J(g, `storeCrew344View(1).roles`);
  const r = J(g, `employee362Train(1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^PX-\d{8}-001$/);
  expect(r.cost).toBe(v.actions.train.cost);
  expect(r.cost).toBe(1440); /* 8 人 × 每人 180 */
  expect(r.heads).toBe(8);
  expect(r.nextTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(r.basis).toContain('不改店员总数、排班与健康评分');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('misc');
  expect(entry.amountC).toBe(-r.cost * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  expect(journal.filter(e => e.memo && e.memo.includes(r.docNo)))
    .toHaveLength(1); /* 只经一处出口 */
  /* 店员总数、岗位、健康、评分一分没改；本卡培训费不在
   * 分项里重复认，培训分项仍是原来那 1200，不双计 */
  const after = J(g, `employee362View(1)`);
  expect(after.staff).toBe(8);
  expect(after.gapTotal).toBe(7);
  expect(after.health).toBe(62);
  expect(after.rating).toBe(3.9);
  expect(J(g, `storeCrew344View(1).roles`)).toEqual(crewBefore);
  expect(after.costs.items.find(x => x.key === 'train').amountYuan).toBe(1200);
  expect(after.actions.train.lastTxt).toBe(after.dateTxt);
  expect(after.entries[0].docNo).toBe(r.docNo);
  const before = snap(g);
  const again = J(g, `employee362Train(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
});

test('安排替补招募：按缺口至多三人真扣现金、不直接添人数', () => {
  const g = fresh();
  const v = J(g, `employee362View(1)`);
  const r = J(g, `employee362Recruit(1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^TB-\d{8}-001$/);
  expect(r.cost).toBe(v.actions.recruit.cost);
  expect(r.heads).toBe(3); /* 缺 7 人，一回至多招三人 */
  expect(r.cost).toBe(3600);
  expect(r.basis).toContain('不直接把店员总数加上去');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('misc');
  expect(entry.amountC).toBe(-r.cost * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  expect(journal.filter(e => e.memo && e.memo.includes(r.docNo)))
    .toHaveLength(1);
  const after = J(g, `employee362View(1)`);
  expect(after.staff).toBe(8); /* 人没到岗，人数不先加上去 */
  expect(after.gapTotal).toBe(7);
  expect(after.entries[0].heads).toBe(3);
  const before = snap(g);
  const again = J(g, `employee362Recruit(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
});

test('还没到期不重复花钱：冷却过了但周期没到、人手又不吃紧', () => {
  const g = fresh();
  /* 2店五岗齐了：培训办完，31 天后冷却已过但 90 天周期没到 */
  expect(J(g, `employee362Train(2)`).ok).toBe(true);
  ev(g, `GAME.state.time.day += 31;`);
  const before = snap(g);
  const again = J(g, `employee362Train(2)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('notdue');
  expect(snap(g)).toEqual(before);
  /* 周期真到了就能再办 */
  ev(g, `GAME.state.time.day += 60;`);
  expect(J(g, `employee362Train(2)`).ok).toBe(true);
});

test('拒绝零副作用：假店、原型键、没营业、五岗已齐、现金不够、大额被门拦', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `employee362Train(999)`).reason).toBe('store');
  expect(J(g, `employee362Recruit('__proto__')`).reason).toBe('store');
  expect(J(g, `employee362Train('constructor')`).reason).toBe('store');
  /* 2店五岗已齐，替补招募白花钱，拒绝不动账 */
  expect(J(g, `employee362Recruit(2)`).reason).toBe('nogap');
  expect(snap(g)).toEqual(before);
  ev(g, `GAME.state.stores.list[0].status = '停业整顿中';`);
  const closed = snap(g);
  expect(J(g, `employee362Train(1)`).reason).toBe('closed');
  expect(J(g, `employee362Recruit(1)`).reason).toBe('closed');
  expect(snap(g)).toEqual(closed);
  ev(g, `GAME.state.stores.list[0].status = '营业中';
    GAME.state.money.cash = 10;`);
  const poor = snap(g);
  expect(J(g, `employee362Train(1)`).reason).toBe('cash');
  expect(J(g, `employee362Recruit(1)`).reason).toBe('cash');
  expect(snap(g)).toEqual(poor);
  ev(g, `GAME.state.money.cash = 500000;
    governanceMajorExecuteGate = function () {
      return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
    };`);
  const gated = snap(g);
  const blocked = J(g, `employee362Train(1)`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(gated);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.employee362)`))
    .toBe(false);
});

test('读不到明说暂缺不编：人数岗位流水都不在场时不办事', () => {
  const g = fresh(false);
  ev(g, `delete GAME.state.stores.list[0].staff;
    delete GAME.state.stores.list[0].health;
    delete GAME.state.stores.list[0].rating;
    GAME.state.money.journal = null;`);
  const v = J(g, `employee362View(1)`);
  expect(v.known).toBe(false);
  expect(v.staff).toBe(null);
  expect(v.roles).toEqual([]);
  expect(v.gapTotal).toBe(null);
  expect(v.level).toBe(null);
  expect(v.costs.journalKnown).toBe(false);
  expect(v.costs.items.every(x => !x.known && x.amountYuan === null)).toBe(true);
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.text).toContain('先不编人');
  const before = snap(g);
  expect(J(g, `employee362Train(1)`).reason).toBe('missing');
  expect(J(g, `employee362Recruit(1)`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.employee362)`))
    .toBe(false);
  const html = ev(g, `employee362CardHTML(1)`);
  expect(html).toContain('暂缺');
  expect(html).not.toContain('安排全员培训 ·');
});

test('按钮绑定真办事：点全员培训只办一回', () => {
  const g = fresh();
  ev(g, `
  var _btn = { getAttribute: function () { return '1'; },
    addEventListener: function (e, fn) { this.click = fn; } };
  var _box = { innerHTML: '', querySelectorAll: function (sel) {
    return sel.indexOf('employee362-train') >= 0 ? [_btn] : [];
  } };
  employee362Bind(_box, function () {});
  employee362Bind(_box, function () {}); /* 重绑不叠 */
  _btn.click();`);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 1440);
  expect(J(g, `GAME.state.cross.employee362.entries`)).toHaveLength(1);
  expect(ev(g, `typeof employee362Mount`)).toBe('function');
  expect(ev(g, `employee362Mount(null)`)).toBe(false);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `employee362Train(1);`);
  expect(ev(g, `!!GAME.state.cross.employee362`)).toBe(true);
  ev(g, `employee362Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    stores: {
      '1': { storeId: 1, lastTrainDay: 99999, lastRecruitDay: 200,
        trainCount: 3, recruitCount: 999999, recruitedHeads: 6,
        extra: 'drop' },
      '__proto__': { storeId: '__proto__', lastTrainDay: 1 },
      '2': { storeId: 2, lastTrainDay: 210, lastRecruitDay: 0,
        trainCount: 1, recruitCount: 0, recruitedHeads: 0 }
    },
    entries: [
      { docNo: 'PX-20261203-005', kind: 'train', storeId: 1,
        storeName: '行无疆·广州1店', amountYuan: 1440, heads: 8,
        day: 99999, nextDay: 304, basis: '全员培训',
        __proto__: { polluted: 1 }, extra: 'drop' },
      { docNo: 'XX-1', kind: 'hack', storeId: 1, amountYuan: 10, day: 214 },
      { docNo: 'PX-20261203-005', kind: 'train', storeId: 1,
        amountYuan: 1440, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.employee362`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(Object.keys(st.stores).sort()).toEqual(['1', '2']);
  expect(st.stores['1'].extra).toBeUndefined();
  expect(st.stores['1'].lastTrainDay).toBe(0); /* 未来日子收回 */
  expect(st.stores['1'].lastRecruitDay).toBe(200);
  expect(st.stores['1'].recruitCount).toBeLessThanOrEqual(10000);
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  /* 旧档没有这一格：清残留不串档 */
  ev(g, `employee362Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.employee362)`))
    .toBe(false);
});
