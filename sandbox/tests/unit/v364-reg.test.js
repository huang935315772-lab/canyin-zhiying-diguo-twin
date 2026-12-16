/* twin v3.64 · 合规与食品安全中心（reg364.js）：市监第
 * 一步深化。市/区/基层所三级辖区按门店城市、所在区、商
 * 圈归属派生，账缺逐级明说暂缺；每店食安档案读
 * compliance360 现账（许可证、健康证、供应商追溯、自
 * 查整改、冷藏留样临期），风险分级低中高只作监管重点
 * 不作处罚依据，投诉不等于违法，案件六步线索→核查→立
 * 案→调查→告知→决定与多结果照监管原账摆；内部巡检复
 * 用 compliance360 食安检测一处出口真扣现金，提交整改
 * 材料留凭证带冷却、不改案件状态，拒绝零副作用，只看
 * 不落键、开局零变化。 */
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

/* 游戏日 214。1店广州天河区珠江新城，健康 55、评分 3.6：
 * 食品证 20 天后到期、消防年检已过期、健康证还早，巡检
 * 挂冷藏温度与留样，采购单有最近一笔进货。2店深圳南山
 * 区，健康 90、评分 4.6，证照都还早。 */
function fresh(withCompliance = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'store-equipsafe-ops.js');
  load(g, 'gov352.js');
  if (withCompliance) load(g, 'compliance360.js');
  load(g, 'reg364.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河区珠江新城',
      kind: '快餐', area: 150, seats: 60, staff: 12, status: '营业中',
      revenue: 9900, health: 55, rating: 3.6 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', district: '南山区',
      zone: '海岸城', kind: '烘焙', area: 80, seats: 24, staff: 6,
      status: '营业中', revenue: 4200, health: 90, rating: 4.6 }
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
  };
  GAME.state.cross.supply356 = { v: 1, seq: 1, orders: [
    { docNo: 'CG-20261128-001', storeId: 1, inv: '五花肉（冷鲜）',
      supName: '华南食材集采', day: _d - 5 }
  ], locks: {} };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);

test('三级辖区与食安档案照现账摆，风险高只作监管重点', () => {
  const g = fresh();
  const v = J(g, `reg364View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const tiers = v.jurisdiction.tiers;
  expect(tiers.map(t => t.level)).toEqual(['市级', '区级', '基层所']);
  expect(tiers[0].name).toBe('广州市市场监督管理局');
  expect(tiers[1].name).toBe('广州市天河区市场监督管理局');
  expect(tiers[2].name).toContain('珠江新城监管所');
  expect(tiers.every(t => t.known)).toBe(true);
  expect(v.jurisdictions.length).toBeGreaterThanOrEqual(2);
  const arch = Object.fromEntries(v.archive.map(x => [x.key, x]));
  expect(arch.license.known).toBe(true);
  expect(arch.license.daysLeft).toBe(20);
  expect(arch.health.known).toBe(true);
  expect(arch.health.text).toContain('同一张，只算一回');
  expect(arch.supplier.known).toBe(true);
  expect(arch.supplier.supName).toBe('华南食材集采');
  expect(arch.supplier.text).toContain('索证索票');
  expect(arch.selfcheck.known).toBe(true);
  expect(arch.selfcheck.text).toContain('冷藏温度');
  expect(arch.daily.known).toBe(true);
  expect(arch.daily.level).toBe(3);
  /* 消防年检已过期，整体要紧，风险分级高 */
  expect(v.risk.grade).toBe('高');
  expect(v.risk.text).toContain('不是处罚依据');
  expect(v.risk.text).toContain('只决定监管盯得紧不紧');
  expect(v.riskSummary.high).toBe(1);
  expect(v.riskSummary.low).toBe(1);
  expect(v.complaint.text).toContain('投诉不等于违法');
  const html = ev(g, `reg364CardHTML(1)`);
  expect(html).toContain('三级辖区');
  expect(html).toContain('食品安全档案');
  expect(html).toContain('安排内部巡检');
  expect(html).toContain('提交整改材料');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#14532d'); /* 墨绿 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  expect(html).not.toMatch(/引擎|模型|状态机|工作台|口径|LLM|系数/);
});

test('区划账缺逐级明说暂缺，不编区名所名', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list[0].zone = '客村';`);
  const v = J(g, `reg364View(1)`);
  expect(v.jurisdiction.tiers[0].known).toBe(true);
  expect(v.jurisdiction.tiers[1].known).toBe(false);
  expect(v.jurisdiction.tiers[1].name).toContain('暂缺');
  expect(v.jurisdiction.tiers[2].known).toBe(false);
  expect(v.jurisdiction.tiers[2].name).toContain('客村一带');
  expect(v.missing.join('')).toContain('区级辖区暂缺');
  ev(g, `GAME.state.stores.list[0].city = '';
    GAME.state.stores.list[0].zone = '';`);
  const v2 = J(g, `reg364View(1)`);
  expect(v2.jurisdiction.knownCount).toBe(0);
  expect(v2.jurisdiction.text).toContain('不编区名所名');
  const html = ev(g, `reg364CardHTML(1)`);
  expect(html).toContain('归属暂缺');
});

test('只看不落键、开局零变化：看卡选店都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `reg364CardHTML(1); reg364View(2); reg364CardHTML(2);
    reg364View(1);`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.reg364)`))
    .toBe(false);
});

test('内部巡检复用合规出口：真扣现金一处凭证，本卡不落键不双计', () => {
  const g = fresh();
  const v = J(g, `reg364View(1)`);
  expect(v.actions.inspect.can).toBe(true);
  expect(v.actions.inspect.cost).toBe(1560); /* 合规食安检测原价 */
  const r = J(g, `reg364Act('inspect', 1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^JC-\d{8}-001$/);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 1560);
  const journal = J(g, `GAME.state.money.journal`);
  const entry = journal.find(e => e.memo && e.memo.includes(r.docNo));
  expect(entry.acct).toBe('misc');
  expect(entry.amountC).toBe(-1560 * 100);
  expect(entry.bizRef).toEqual({ type: 'store', id: 1 });
  expect(journal.filter(e => e.memo && e.memo.includes(r.docNo)))
    .toHaveLength(1); /* 只经一处出口 */
  /* 凭证记在合规台账，本卡不另记一遍、不落键 */
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.reg364)`))
    .toBe(false);
  expect(J(g, `compliance360View(1).entries`)).toHaveLength(1);
  /* 冷却防刷：马上再巡检被挡，零副作用 */
  const before = snap(g);
  const again = J(g, `reg364Inspect(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
});

test('提交整改材料：凭证留档不花钱、不改案件、冷却防刷', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.gov352 = { v: 1, seq: 1, cases: [
    { id: 'gov352-1', clueKey: 'clue-1-food', kind: 'food', storeId: 1,
      agencyId: 'gz-market-base', status: 'ordered', severity: 'general',
      health: 55, fine: 0, appealed: false, orderedDay: GAME.state.time.day - 2 }
  ], log: [] };`);
  const casesBefore = J(g, `GAME.state.cross.gov352.cases`);
  const r = J(g, `reg364Submit(1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^ZG-\d{8}-001$/);
  expect(r.cost).toBe(0);
  expect(r.basis).toContain('不替机构作决定');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  /* 案件状态一分没改，认定复查仍由监管那边办 */
  expect(J(g, `GAME.state.cross.gov352.cases`)).toEqual(casesBefore);
  const v = J(g, `reg364View(1)`);
  expect(v.entries[0].docNo).toBe(r.docNo);
  expect(v.actions.submit.can).toBe(false);
  const before = snap(g);
  const again = J(g, `reg364Submit(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
  ev(g, `GAME.state.time.day += 7;`);
  const r2 = J(g, `reg364Submit(1)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/-002$/);
});

test('拒绝零副作用：假店、原型键、假动作、没挂着事不白交', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `reg364Submit(999)`).reason).toBe('store');
  expect(J(g, `reg364Submit('__proto__')`).reason).toBe('store');
  expect(J(g, `reg364Inspect('constructor')`).reason).toBe('store');
  expect(J(g, `reg364Act('hack', 1)`).reason).toBe('action');
  /* 2店平稳没挂着事，提交材料被挡 */
  expect(J(g, `reg364View(2).risk.grade`)).toBe('低');
  expect(J(g, `reg364Submit(2)`).reason).toBe('nothing');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.reg364)`))
    .toBe(false);
});

test('案件六步与多结果：线索待核查、决定责令整改、结案', () => {
  const g = fresh();
  const v = J(g, `reg364View(1)`);
  expect(v.flow.stages).toEqual(['线索', '核查', '立案', '调查', '告知', '决定']);
  expect(v.flow.outcomes).toContain('核查后未发现违法，不予立案');
  const complaint = v.clues.find(c => c.kind === 'complaint');
  expect(complaint).toBeTruthy();
  expect(complaint.stageTxt).toBe('线索');
  expect(complaint.stages).toHaveLength(6);
  expect(complaint.stages[0].state).toBe('current');
  expect(complaint.text).toContain('投诉不等于违法');
  expect(complaint.outcomes).toContain('核查后未发现违法，不予立案');
  ev(g, `var _d = GAME.state.time.day;
  GAME.state.cross.gov352 = { v: 1, seq: 3, cases: [
    { id: 'gov352-1', clueKey: 'clue-1-food', kind: 'food', storeId: 1,
      status: 'ordered', severity: 'serious', health: 55, fine: 8000,
      appealed: false, orderedDay: _d - 2 },
    { id: 'gov352-2', clueKey: 'clue-1-complaint', kind: 'complaint',
      storeId: 1, status: 'rectifying', severity: 'general', health: 66,
      fine: 0, appealed: false, orderedDay: _d - 6, reviewDay: _d + 2 },
    { id: 'gov352-3', clueKey: 'clue-1-fire', kind: 'fire', storeId: 1,
      status: 'closed', severity: 'general', health: 66, fine: 4000,
      appealed: true, appealWon: true, refund: 2000, closedDay: _d - 1 }
  ], log: [] };`);
  const v2 = J(g, `reg364View(1)`);
  expect(v2.cases).toHaveLength(3);
  const ordered = v2.cases.find(c => c.status === 'ordered');
  expect(ordered.stageTxt).toBe('决定');
  expect(ordered.stages.every(s => s.state === 'done')).toBe(true);
  expect(ordered.resultTxt).toContain('责令整改');
  expect(ordered.resultTxt).toContain('罚款 ¥8,000');
  expect(ordered.outcomes.join('')).toContain('行政复议');
  const rectifying = v2.cases.find(c => c.status === 'rectifying');
  expect(rectifying.resultTxt).toContain('整改中');
  expect(rectifying.outcomes).toContain('复查通过，案件结案');
  const closed = v2.cases.find(c => c.status === 'closed');
  expect(closed.resultTxt).toContain('已结案');
  expect(closed.resultTxt).toContain('复议减半');
  expect(closed.text).toContain('归消防那边管');
  /* 在办案件同类线索不再重复亮 */
  expect(v2.clues.map(c => c.kind)).not.toContain('food');
  const html = ev(g, `reg364CardHTML(1)`);
  expect(html).toContain('线索');
  expect(html).toContain('决定');
  expect(html).toContain('不予立案');
});

test('读不到明说暂缺不编：合规账不在场时档案风险都暂缺', () => {
  const g = fresh(false);
  const v = J(g, `reg364View(1)`);
  expect(v.jurisdiction.tiers[0].known).toBe(true); /* 辖区照门店账 */
  const arch = Object.fromEntries(v.archive.map(x => [x.key, x]));
  expect(arch.license.known).toBe(false);
  expect(arch.license.text).toContain('暂缺');
  expect(arch.supplier.known).toBe(true); /* 采购单现账还在 */
  expect(v.risk.grade).toBe(null);
  expect(v.risk.gradeTxt).toContain('暂缺');
  expect(v.missing.join('')).toContain('暂缺');
  const before = snap(g);
  expect(J(g, `reg364Inspect(1)`).reason).toBe('missing');
  expect(J(g, `reg364Submit(1)`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  const html = ev(g, `reg364CardHTML(1)`);
  expect(html).toContain('暂缺');
  expect(html).not.toContain('安排内部巡检 ·');
  expect(html).not.toContain('>提交整改材料<');
});

test('按钮绑定真办事：点提交材料只办一回', () => {
  const g = fresh();
  ev(g, `
  var _btn = { getAttribute: function () { return '1'; },
    addEventListener: function (e, fn) { this.click = fn; } };
  var _box = { innerHTML: '', querySelectorAll: function (sel) {
    return sel.indexOf('reg364-submit') >= 0 ? [_btn] : [];
  } };
  reg364Bind(_box, function () {});
  reg364Bind(_box, function () {}); /* 重绑不叠 */
  _btn.click();`);
  expect(J(g, `GAME.state.cross.reg364.entries`)).toHaveLength(1);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  expect(ev(g, `typeof reg364Mount`)).toBe('function');
  expect(ev(g, `typeof reg364Act`)).toBe('function');
  expect(ev(g, `reg364Mount(null)`)).toBe(false);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `reg364Submit(1);`);
  expect(ev(g, `!!GAME.state.cross.reg364`)).toBe(true);
  ev(g, `reg364Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    stores: {
      '1': { storeId: 1, lastSubmitDay: 99999, submitCount: 999999,
        extra: 'drop' },
      '__proto__': { storeId: '__proto__', lastSubmitDay: 1 }
    },
    entries: [
      { docNo: 'ZG-20261203-005', kind: 'submit', storeId: 1,
        storeName: '行无疆·广州1店', day: 99999, basis: '整改材料',
        extra: 'drop' },
      { docNo: 'XX-1', kind: 'hack', storeId: 1, day: 214 },
      { docNo: 'ZG-20261203-005', kind: 'submit', storeId: 1, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.reg364`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(Object.keys(st.stores)).toEqual(['1']);
  expect(st.stores['1'].extra).toBeUndefined();
  expect(st.stores['1'].lastSubmitDay).toBe(0); /* 未来日子收回 */
  expect(st.stores['1'].submitCount).toBeLessThanOrEqual(10000);
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `reg364Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.reg364)`))
    .toBe(false);
});
