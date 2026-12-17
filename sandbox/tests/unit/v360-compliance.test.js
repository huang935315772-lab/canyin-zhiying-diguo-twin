/* twin v3.60 · 门店合规与风险（compliance360.js）：选店看
 * 证照到期（读法务 cross.law 原账）、食安事项（读
 * equipSafe339 现账）、消防与健康证，账缺明说暂缺不编；
 * 整体只看已知事项最要紧一档不另造系数，健康证只算一
 * 回；监管提示与健康分/顾客评分只读联动不改原账；亲手
 * 食安检测/消防维护真扣现金经一处科目挂店号带凭证，冷
 * 却防刷、拒绝零副作用，只看不落键、开局零变化。 */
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

/* 游戏日 214。1店健康 55、评分 3.6：食品证 20 天后到期、
 * 消防年检已过期欠罚款、健康证还早、年报账暂缺，巡检挂
 * 冷藏温度与留样两件事，监管三条提示都该亮。2店健康 90、
 * 评分 4.6，证照都还早。 */
function fresh(withSafe = true, withGov = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withSafe) load(g, 'store-equipsafe-ops.js');
  if (withGov) load(g, 'gov352.js');
  load(g, 'compliance360.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '快餐',
      area: 150, seats: 60, staff: 12, status: '营业中',
      revenue: 9900, health: 55, rating: 3.6 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '烘焙',
      area: 80, seats: 24, staff: 6, status: '营业中',
      revenue: 4200, health: 90, rating: 4.6 }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  var _d = GAME.state.time.day;
  GAME.state.cross.law = { licenses: [
    { id: 'lic-1-food', storeId: 1, type: 'food', expiryDay: _d + 20,
      status: '有效', fineDue: 0 },
    { id: 'lic-1-fire', storeId: 1, type: 'fire', expiryDay: _d - 5,
      status: '已过期', fineDue: 3000 },
    { id: 'lic-1-health', storeId: 1, type: 'health', expiryDay: _d + 200,
      status: '有效', fineDue: 0 },
    { id: 'lic-2-food', storeId: 2, type: 'food', expiryDay: _d + 800,
      status: '有效', fineDue: 0 },
    { id: 'lic-2-fire', storeId: 2, type: 'fire', expiryDay: _d + 300,
      status: '有效', fineDue: 0 },
    { id: 'lic-2-health', storeId: 2, type: 'health', expiryDay: _d + 200,
      status: '有效', fineDue: 0 },
    { id: 'lic-2-biz', storeId: 2, type: 'biz', expiryDay: _d + 209,
      status: '有效', fineDue: 0 }
  ] };
  GAME.state.cross.qa = {
    inspections: [{ storeId: 1, day: _d - 3 }],
    issues: [{ storeId: 1, status: '整改中', level: '重大', qaItems: [
      { name: '冷链温度', level: '重大', text: '冷藏柜温度超标' },
      { name: '食品留样', level: '较重', text: '留样记录缺两天' }
    ] }]
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);

test('证照与食安现账：到期分档、暂缺不编、整体只看最要紧一档', () => {
  const g = fresh();
  const v = J(g, `compliance360View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const lic = Object.fromEntries(v.licenses.map(x => [x.key, x]));
  expect(lic.food.daysLeft).toBe(20);
  expect(lic.food.level).toBe(2);
  expect(lic.food.levelTxt).toContain('▲');
  expect(lic.fire.daysLeft).toBe(-5);
  expect(lic.fire.level).toBe(3);
  expect(lic.fire.levelTxt).toContain('✕');
  expect(lic.fire.fineDueYuan).toBe(3000);
  expect(lic.health.level).toBe(0);
  expect(lic.biz.known).toBe(false);
  expect(lic.biz.expiryDay).toBe(null);
  expect(lic.biz.text).toContain('暂缺');
  expect(v.expiredCount).toBe(1);
  expect(v.due30Count).toBe(1);
  /* 食安四项照现账：温度/留样挂着事，临期账暂缺 */
  const risks = Object.fromEntries(v.foodRisks.map(x => [x.key, x]));
  expect(risks.temp.level).toBe(3);
  expect(risks.sample.level).toBe(2);
  expect(risks.expiry.known).toBe(false);
  expect(v.riskScore).toBeGreaterThanOrEqual(30);
  expect(v.overallLevel).toBe(3);
  expect(v.text).toContain('只看已知事项里最要紧的一档');
  expect(v.text).toContain('不替监管下认定，也不改健康分和顾客评分');
  const html = ev(g, `compliance360CardHTML(1)`);
  expect(html).toContain('安排食安检测');
  expect(html).toContain('安排消防维护');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#14532d'); /* 墨绿 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  expect(html).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM/);
});

test('跨系统只读传导：监管提示随健康评分亮、原账一分不改', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `compliance360View(1)`);
  expect(v.health).toBe(55);
  expect(v.rating).toBe(3.6);
  expect(v.gov.known).toBe(true);
  expect(v.gov.clues.map(c => c.kind).sort())
    .toEqual(['complaint', 'fire', 'food']);
  const v2 = J(g, `compliance360View(2)`);
  expect(v2.gov.clues).toEqual([]);
  expect(v2.gov.text).toContain('没有监管风险提示');
  expect(v2.overallLevel).toBe(0);
  /* 在办案件读原账摆出，同类提示不再重复亮 */
  ev(g, `GAME.state.cross.gov352 = { v: 1, seq: 1, cases: [
    { id: 'gov352-1', clueKey: 'clue-1-food', kind: 'food', storeId: 1,
      status: 'ordered', health: 55, fine: 0, appealed: false }
  ], log: [] };`);
  const v3 = J(g, `compliance360View(1)`);
  expect(v3.gov.cases).toHaveLength(1);
  expect(v3.gov.cases[0].statusName).toContain('责令整改');
  expect(v3.gov.clues.map(c => c.kind)).not.toContain('food');
  /* 看卡不改健康、评分、证照、监管与食安原账 */
  ev(g, `delete GAME.state.cross.gov352;`);
  expect(snap(g)).toEqual(before);
});

test('只看不落键、开局零变化：看卡选店都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `compliance360CardHTML(1); compliance360View(2);
    _compliance360SelStore = 2; compliance360CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.compliance360)`))
    .toBe(false);
});

test('安排食安检测：真扣现金挂店号带凭证、冷却防刷、不改食安原账', () => {
  const g = fresh();
  const v = J(g, `compliance360View(1)`);
  const safeBefore = J(g, `equipSafe339View(1).risks`);
  const r = J(g, `compliance360FoodTest(1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^JC-\d{8}-001$/);
  expect(r.cost).toBe(v.actions.foodTest.cost);
  expect(r.cost).toBe(1560); /* 1200 + 60 座 × 6 */
  expect(r.nextTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(r.basis).toContain('不改食安风险、不续证');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('misc');
  expect(entry.amountC).toBe(-r.cost * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  expect(journal.filter(e => e.memo && e.memo.includes(r.docNo)))
    .toHaveLength(1); /* 只经一处出口 */
  /* 食安现账、健康、评分、证照到期日一分没改，不双计 */
  expect(J(g, `equipSafe339View(1).risks`)).toEqual(safeBefore);
  const after = J(g, `compliance360View(1)`);
  expect(after.health).toBe(55);
  expect(after.rating).toBe(3.6);
  expect(after.licenses[0].daysLeft).toBe(20);
  expect(after.actions.foodTest.lastTxt).toBe(after.dateTxt);
  expect(after.entries[0].docNo).toBe(r.docNo);
  /* 冷却内再办拒绝零副作用 */
  const before = snap(g);
  const again = J(g, `compliance360FoodTest(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
});

test('安排消防维护：真扣现金、不代替年检不延长到期日、冷却防刷', () => {
  const g = fresh();
  const v = J(g, `compliance360View(1)`);
  const r = J(g, `compliance360FireMaint(1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^XF-\d{8}-001$/);
  expect(r.cost).toBe(v.actions.fireMaint.cost);
  expect(r.cost).toBe(2100); /* 1500 + 150 平 × 4 */
  expect(r.basis).toContain('不代替消防年检、不延长年检到期日');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - r.cost);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('misc');
  expect(entry.amountC).toBe(-r.cost * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  /* 消防年检仍是过期那张，维护没有替它续上 */
  const after = J(g, `compliance360View(1)`);
  expect(after.licenses[1].daysLeft).toBe(-5);
  expect(after.licenses[1].statusTxt).toBe('已过期');
  const before = snap(g);
  const again = J(g, `compliance360FireMaint(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
});

test('还没到期不重复花钱：冷却过了但周期没到、又没挂要紧事', () => {
  const g = fresh();
  /* 2店风险平稳：检测办完，61 天后冷却已过但 90 天周期没到 */
  expect(J(g, `compliance360FoodTest(2)`).ok).toBe(true);
  expect(J(g, `compliance360FireMaint(2)`).ok).toBe(true);
  ev(g, `GAME.state.time.day += 61;`);
  let before = snap(g);
  const food = J(g, `compliance360FoodTest(2)`);
  expect(food.ok).toBe(false);
  expect(food.reason).toBe('notdue');
  expect(snap(g)).toEqual(before);
  /* 消防冷却 90 天：再过 30 天冷却已过，180 天周期没到 */
  ev(g, `GAME.state.time.day += 30;`);
  before = snap(g);
  const fire = J(g, `compliance360FireMaint(2)`);
  expect(fire.ok).toBe(false);
  expect(fire.reason).toBe('notdue');
  expect(snap(g)).toEqual(before);
  /* 周期真到了就能再办 */
  ev(g, `GAME.state.time.day += 90;`);
  expect(J(g, `compliance360FireMaint(2)`).ok).toBe(true);
});

test('拒绝零副作用：假店、原型键、没营业、现金不够、大额被门拦', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `compliance360FoodTest(999)`).reason).toBe('store');
  expect(J(g, `compliance360FireMaint('__proto__')`).reason).toBe('store');
  expect(J(g, `compliance360FoodTest('constructor')`).reason).toBe('store');
  expect(snap(g)).toEqual(before);
  ev(g, `GAME.state.stores.list[0].status = '停业整顿中';`);
  const closed = snap(g);
  expect(J(g, `compliance360FoodTest(1)`).reason).toBe('closed');
  expect(J(g, `compliance360FireMaint(1)`).reason).toBe('closed');
  expect(snap(g)).toEqual(closed);
  ev(g, `GAME.state.stores.list[0].status = '营业中';
    GAME.state.money.cash = 10;`);
  const poor = snap(g);
  expect(J(g, `compliance360FoodTest(1)`).reason).toBe('cash');
  expect(J(g, `compliance360FireMaint(1)`).reason).toBe('cash');
  expect(snap(g)).toEqual(poor);
  ev(g, `GAME.state.money.cash = 500000;
    governanceMajorExecuteGate = function () {
      return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
    };`);
  const gated = snap(g);
  const blocked = J(g, `compliance360FoodTest(1)`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(gated);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.compliance360)`))
    .toBe(false);
});

test('读不到明说暂缺不编：证照食安监管都不在场时不办事', () => {
  const g = fresh(false, false);
  ev(g, `delete GAME.state.cross.law; delete GAME.state.cross.qa;
    delete GAME.state.stores.list[0].health;
    delete GAME.state.stores.list[0].rating;`);
  const v = J(g, `compliance360View(1)`);
  expect(v.known).toBe(false);
  expect(v.overallLevel).toBe(null);
  expect(v.licenses.every(l => !l.known && l.expiryDay === null)).toBe(true);
  expect(v.foodRisks).toEqual([]);
  expect(v.riskScore).toBe(null);
  expect(v.gov.known).toBe(false);
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.text).toContain('先不编风险');
  const before = snap(g);
  expect(J(g, `compliance360FoodTest(1)`).reason).toBe('missing');
  expect(J(g, `compliance360FireMaint(1)`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.compliance360)`))
    .toBe(false);
  const html = ev(g, `compliance360CardHTML(1)`);
  expect(html).toContain('暂缺');
  expect(html).not.toContain('安排食安检测 ·');
});

test('按钮绑定真办事：点食安检测只办一回', () => {
  const g = fresh();
  ev(g, `
  var _btn = { getAttribute: function () { return '1'; },
    addEventListener: function (e, fn) { this.click = fn; } };
  var _box = { innerHTML: '', querySelectorAll: function (sel) {
    return sel.indexOf('foodtest') >= 0 ? [_btn] : [];
  } };
  compliance360Bind(_box, function () {});
  compliance360Bind(_box, function () {}); /* 重绑不叠 */
  _btn.click();`);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 1560);
  expect(J(g, `GAME.state.cross.compliance360.entries`)).toHaveLength(1);
  expect(ev(g, `typeof compliance360Mount`)).toBe('function');
  expect(ev(g, `compliance360Mount(null)`)).toBe(false);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `compliance360FoodTest(1);`);
  expect(ev(g, `!!GAME.state.cross.compliance360`)).toBe(true);
  ev(g, `compliance360Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    stores: {
      '1': { storeId: 1, lastFoodDay: 99999, lastFireDay: 200,
        foodCount: 3, fireCount: 999999, extra: 'drop' },
      '__proto__': { storeId: '__proto__', lastFoodDay: 1 },
      '2': { storeId: 2, lastFoodDay: 210, lastFireDay: 0,
        foodCount: 1, fireCount: 0 }
    },
    entries: [
      { docNo: 'JC-20261203-005', kind: 'foodtest', storeId: 1,
        storeName: '行无疆·广州1店', amountYuan: 1560, day: 99999,
        nextDay: 304, basis: '食安检测',
        __proto__: { polluted: 1 }, extra: 'drop' },
      { docNo: 'XX-1', kind: 'hack', storeId: 1, amountYuan: 10, day: 214 },
      { docNo: 'JC-20261203-005', kind: 'foodtest', storeId: 1,
        amountYuan: 1560, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.compliance360`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(Object.keys(st.stores).sort()).toEqual(['1', '2']);
  expect(st.stores['1'].extra).toBeUndefined();
  expect(st.stores['1'].lastFoodDay).toBe(0); /* 未来日子收回 */
  expect(st.stores['1'].lastFireDay).toBe(200);
  expect(st.stores['1'].fireCount).toBeLessThanOrEqual(10000);
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  /* 旧档没有这一格：清残留不串档 */
  ev(g, `compliance360Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.compliance360)`))
    .toBe(false);
});
