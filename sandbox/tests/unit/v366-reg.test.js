/* twin v3.66 · 市场监管自主巡查（reg366.js）：机关按辖区
 * 风险自主排巡查，排期定死、玩家不可操纵、卡上没有指挥
 * 机构改排期的入口；线索→核查→立案→调查取证→事实认定
 * →告知→决定→整改复查→归档多结果程序，投诉不等于违
 * 法，风险分级只定监管重点不作处罚依据；亲手提交核查材
 * 料、安排整改经 gov352 原有出口真扣现金、留回执、带冷
 * 却，证据追溯对上证照、进货单、案件与回执；拒绝零副
 * 作用，只看不落键、开局零变化。 */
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
 * 食安与投诉线索都在，消防年检已过期，风险高。3店同辖
 * 区，健康 88、评分 4.6、证照都还早，风险低。2店深圳南
 * 山区海岸城，另一辖区，风险低。采购单有 1 店最近进货。 */
function fresh(opts = {}) {
  const withGov = opts.gov !== false;
  const withCompliance = opts.compliance !== false;
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'store-equipsafe-ops.js');
  if (withGov) load(g, 'gov352.js');
  if (withCompliance) load(g, 'compliance360.js');
  if (withGov && withCompliance) load(g, 'reg364.js');
  load(g, 'reg366.js');
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河区珠江新城',
      kind: '快餐', area: 150, seats: 60, staff: 12, status: '营业中',
      revenue: 9900, health: 55, rating: 3.6 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', district: '南山区',
      zone: '海岸城', kind: '烘焙', area: 80, seats: 24, staff: 6,
      status: '营业中', revenue: 4200, health: 90, rating: 4.6 },
    { id: 3, name: '行无疆·广州2店', city: '广州', zone: '天河区珠江新城',
      kind: '快餐', area: 90, seats: 30, staff: 7, status: '营业中',
      revenue: 5100, health: 88, rating: 4.6 }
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
      status: '有效', fineDue: 0 },
    { id: 'lic-3-food', storeId: 3, type: 'food', expiryDay: _d + 800,
      status: '有效', fineDue: 0 },
    { id: 'lic-3-fire', storeId: 3, type: 'fire', expiryDay: _d + 300,
      status: '有效', fineDue: 0 },
    { id: 'lic-3-health', storeId: 3, type: 'health', expiryDay: _d + 200,
      status: '有效', fineDue: 0 },
    { id: 'lic-3-biz', storeId: 3, type: 'biz', expiryDay: _d + 209,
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

test('自主排期定死：高风险每周一轮排辖区第一，低风险每月一轮', () => {
  const g = fresh();
  const v = J(g, `reg366View(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.jurisdiction.agencyName).toBe('广州市天河区市场监督管理局');
  expect(v.jurisdiction.baseName).toContain('珠江新城监管所');
  expect(v.risk.grade).toBe('高');
  expect(v.risk.text).toContain('不是处罚依据');
  expect(v.risk.text).toContain('只定监管重点');
  expect(v.patrol.cycleDays).toBe(7);
  expect(v.patrol.nextDateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.patrol.daysUntil).toBeGreaterThanOrEqual(0);
  expect(v.patrol.daysUntil).toBeLessThan(7);
  expect(v.patrol.priority).toBe(1);
  expect(v.patrol.priorityTotal).toBe(2); /* 只数同辖区的 1、3 店 */
  expect(v.patrol.playerCanChange).toBe(false);
  expect(v.patrol.text).toContain('咱们改不了');
  expect(v.patrol.focus.join('')).toContain('进货台账');
  expect(v.schedule.map(r => r.storeId)).toEqual([1, 3]);
  expect(v.schedule[1].grade).toBe('低');
  expect(v.schedule[1].cycleDays).toBe(30);
  expect(v.jurisdictions).toHaveLength(2); /* 广州天河、深圳南山 */
  /* 同一天看多少次排期都一样 */
  const again = J(g, `reg366View(1)`);
  expect(again.patrol).toEqual(v.patrol);
  expect(again.schedule).toEqual(v.schedule);
  const html = ev(g, `reg366CardHTML(1)`);
  expect(html).toContain('自主巡查排期');
  expect(html).toContain('本辖区排期顺序');
  expect(html).toContain('证据追溯');
  expect(html).toContain('提交核查材料');
  expect(html).not.toContain('安排整改 ·');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#14532d'); /* 墨绿 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  /* 没有指挥机构、改排期的入口 */
  expect(html).not.toContain('data-reg366-plan');
  expect(html).not.toContain('data-reg366-appoint');
  expect(html).not.toMatch(/任命|改计划|调整排期|引擎|模型|状态机|工作台|口径|LLM|系数/);
});

test('线索程序多结果：投诉不等于违法，证据链对上账', () => {
  const g = fresh();
  const v = J(g, `reg366View(1)`);
  expect(v.procedure.stages).toEqual(['线索', '核查', '立案', '调查取证',
    '事实认定', '告知', '决定', '整改复查', '归档']);
  expect(v.procedure.outcomes).toContain('核查后未发现违法，不予立案');
  expect(v.procedure.outcomes).toContain('证据不足，继续核查再定');
  const complaint = v.clues.find(c => c.kind === 'complaint');
  expect(complaint).toBeTruthy();
  expect(complaint.stageTxt).toBe('线索');
  expect(complaint.stages[0].state).toBe('current');
  expect(complaint.text).toContain('投诉不等于违法');
  expect(complaint.outcomes).toContain('核查后未发现违法，不予立案');
  const food = v.clues.find(c => c.kind === 'food');
  expect(food.clueKey).toBe('clue-1-food');
  const fire = v.clues.find(c => c.kind === 'fire');
  expect(fire.inScope).toBe(false); /* 消防归消防，不在本卡办 */
  expect(fire.text).toContain('归消防那边管');
  expect(v.complaint.text).toContain('投诉不等于违法');
  const evMap = Object.fromEntries(v.evidence.map(e => [e.key, e]));
  expect(evMap['clue-food'].ref).toBe('clue-1-food');
  expect(evMap['clue-food'].text).toContain('健康分只有 55');
  expect(evMap['license-food'].known).toBe(true);
  expect(evMap.supplier.known).toBe(true);
  expect(evMap.supplier.ref).toBe('CG-20261128-001');
  expect(evMap.supplier.text).toContain('华南食材集采');
  expect(evMap.supplier.text).toContain('索证索票');
});

test('只看不落键、开局零变化：看卡选店都不动账', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `reg366CardHTML(1); reg366View(2); reg366CardHTML(3);
    reg366View(1);`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.reg366)`))
    .toBe(false);
});

test('提交核查材料经监管出口：严重认定真扣罚款、回执、冷却、排期不变', () => {
  const g = fresh();
  const before = J(g, `reg366View(1)`);
  expect(before.actions.submit.can).toBe(true);
  expect(before.actions.submit.clueKey).toBe('clue-1-food');
  const r = J(g, `reg366Act('submit', 1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^XC-\d{8}-001$/);
  expect(r.caseId).toBe('gov352-1');
  /* 健康 55 认定严重，罚款按营收两倍取整到百：¥19,800 */
  expect(r.fine).toBe(19800);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 19800);
  const journal = J(g, `GAME.state.money.journal`);
  const fines = journal.filter(e => e.amountC === -19800 * 100);
  expect(fines).toHaveLength(1); /* 只经一处出口 */
  expect(fines[0].acct).toBe('misc');
  expect(fines[0].bizRef).toEqual({ type: 'gov352', id: 'gov352-1' });
  expect(r.basis).toContain('CG-20261128-001'); /* 证据对账进回执 */
  expect(r.patrolNextTxt).toBe(before.patrol.nextDateTxt);
  const v = J(g, `reg366View(1)`);
  expect(v.patrol.nextDay).toBe(before.patrol.nextDay); /* 交材料改不了排期 */
  expect(v.patrol.cycleDays).toBe(before.patrol.cycleDays);
  expect(v.cases).toHaveLength(1);
  expect(v.cases[0].status).toBe('ordered');
  expect(v.cases[0].stageTxt).toBe('整改复查');
  expect(v.entries[0].docNo).toBe(r.docNo);
  expect(v.entries[0].amountYuan).toBe(19800);
  /* 冷却防刷：投诉线索还在，七天内再交被挡，零副作用 */
  expect(v.actions.submit.can).toBe(false);
  expect(v.actions.submit.cooldown).toBe(true);
  const snapBefore = snap(g);
  const again = J(g, `reg366Submit(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(snapBefore);
  ev(g, `GAME.state.time.day += 7;`);
  expect(J(g, `reg366View(1).actions.submit.can`)).toBe(true);
});

test('安排整改经监管出口：真扣整改费、等复查、重复安排被挡', () => {
  const g = fresh();
  ev(g, `reg366Submit(1);`); /* 严重认定，整改费 ¥8,000 */
  const v = J(g, `reg366View(1)`);
  expect(v.actions.rectify.can).toBe(true);
  expect(v.actions.rectify.cost).toBe(8000);
  const r = J(g, `reg366Rectify(1)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^XC-\d{8}-002$/);
  expect(r.cost).toBe(8000);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 19800 - 8000);
  const journal = J(g, `GAME.state.money.journal`);
  expect(journal.filter(e => e.amountC === -8000 * 100)).toHaveLength(1);
  const v2 = J(g, `reg366View(1)`);
  expect(v2.cases[0].status).toBe('rectifying');
  expect(v2.cases[0].resultTxt).toContain('整改中');
  expect(v2.cases[0].outcomes).toContain('复查通过，案件结案归档');
  expect(v2.entries[0].kind).toBe('rectify');
  const snapBefore = snap(g);
  const again = J(g, `reg366Rectify(1)`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('nothing');
  expect(snap(g)).toEqual(snapBefore);
  /* 复查日子到了也不替监管结案 */
  ev(g, `GAME.state.time.day += 3;`);
  const v3 = J(g, `reg366View(1)`);
  expect(v3.cases[0].status).toBe('rectifying');
  expect(v3.cases[0].resultTxt).toContain('等监管那边复查结案');
});

test('一般认定不罚款：交材料没花钱，整改按一般问题收费', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list[0].health = 68;`); /* 食安线索、一般认定 */
  const r = J(g, `reg366Submit(1)`);
  expect(r.ok).toBe(true);
  expect(r.fine).toBe(0);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  expect(J(g, `reg366View(1).actions.rectify.cost`)).toBe(3000);
  const r2 = J(g, `reg366Rectify(1)`);
  expect(r2.ok).toBe(true);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 3000);
});

test('拒绝零副作用：假店、原型键、改排期动作、没线索不白交、停业', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `reg366Submit(999)`).reason).toBe('store');
  expect(J(g, `reg366Submit('__proto__')`).reason).toBe('store');
  expect(J(g, `reg366Rectify('constructor')`).reason).toBe('store');
  expect(J(g, `reg366Act('plan', 1)`).reason).toBe('action');
  expect(J(g, `reg366Act('appoint', 1)`).reason).toBe('action');
  expect(J(g, `reg366Act('patrol', 1)`).reason).toBe('action');
  expect(J(g, `reg366View(2).risk.grade`)).toBe('低');
  expect(J(g, `reg366Submit(2)`).reason).toBe('nothing');
  expect(J(g, `reg366Rectify(2)`).reason).toBe('nothing');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.reg366)`))
    .toBe(false);
  ev(g, `GAME.state.stores.list[0].status = '停业整顿';`);
  const closedSnap = snap(g);
  expect(J(g, `reg366Submit(1)`).reason).toBe('closed');
  expect(J(g, `reg366Rectify(1)`).reason).toBe('closed');
  expect(snap(g)).toEqual(closedSnap);
});

test('现金不够整笔不动：罚款缴不起、整改费付不起都不落键', () => {
  const g = fresh();
  ev(g, `GAME.state.money.cash = 1000;`);
  const before = snap(g);
  const r = J(g, `reg366Submit(1)`); /* 严重认定罚款 ¥19,800 */
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.reg366)`))
    .toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.gov352)`))
    .toBe(false);

  const g2 = fresh();
  ev(g2, `var _d = GAME.state.time.day;
  GAME.state.cross.gov352 = { v: 1, seq: 1, engagedDay: _d, cases: [
    { id: 'gov352-1', clueKey: 'clue-1-food', kind: 'food', storeId: 1,
      storeName: '行无疆·广州1店', city: '广州',
      agencyId: 'gz-market-base', agencyName: '广州市市场监督管理局基层监管所',
      status: 'ordered', severity: 'general', health: 68, fine: 0,
      rectifyCost: 3000, foundDay: _d - 2, orderedDay: _d - 2,
      rectifyDay: 0, reviewDay: 0, closedDay: 0,
      appealed: false, appealWon: false, refund: 0, refundDue: 0 }
  ], log: [], stats: { cooperated: 1, fines: 0, rectified: 0,
    appeals: 0, refunds: 0, closed: 0, spent: 0 } };
  GAME.state.money.cash = 1000;`);
  const before2 = snap(g2);
  const r2 = J(g2, `reg366Rectify(1)`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('cash');
  expect(r2.cost).toBe(3000);
  expect(snap(g2)).toEqual(before2);
  expect(ev(g2, `!!(GAME.state.cross && GAME.state.cross.reg366)`))
    .toBe(false);
});

test('案件程序多结果：决定责令整改、整改中、结案归档照原账摆', () => {
  const g = fresh();
  ev(g, `var _d = GAME.state.time.day;
  GAME.state.cross.gov352 = { v: 1, seq: 3, engagedDay: _d - 9, cases: [
    { id: 'gov352-1', clueKey: 'clue-1-food', kind: 'food', storeId: 1,
      status: 'ordered', severity: 'serious', health: 55, fine: 8000,
      rectifyCost: 8000, orderedDay: _d - 2 },
    { id: 'gov352-2', clueKey: 'clue-1-complaint', kind: 'complaint',
      storeId: 1, status: 'rectifying', severity: 'general', health: 66,
      fine: 0, rectifyCost: 3000, orderedDay: _d - 6,
      rectifyDay: _d - 1, reviewDay: _d + 2 },
    { id: 'gov352-3', clueKey: 'clue-1-fire', kind: 'fire', storeId: 1,
      status: 'closed', severity: 'general', health: 66, fine: 4000,
      appealed: true, appealWon: true, refund: 2000, closedDay: _d - 1 }
  ], log: [{ day: _d - 2, caseId: 'gov352-1',
    text: '基层所检查后认定严重问题，责令整改。' }],
  stats: { cooperated: 3, fines: 12000, rectified: 1, appeals: 1,
    refunds: 2000, closed: 1, spent: 12000 } };`);
  const v = J(g, `reg366View(1)`);
  expect(v.cases).toHaveLength(3);
  const ordered = v.cases.find(c => c.status === 'ordered');
  expect(ordered.stageTxt).toBe('整改复查');
  expect(ordered.stages).toHaveLength(9);
  expect(ordered.stages[6].state).toBe('done'); /* 决定已走完 */
  expect(ordered.resultTxt).toContain('责令整改');
  expect(ordered.resultTxt).toContain('罚款 ¥8,000');
  expect(ordered.outcomes.join('')).toContain('行政复议');
  const rectifying = v.cases.find(c => c.status === 'rectifying');
  expect(rectifying.resultTxt).toContain('整改中');
  const closed = v.cases.find(c => c.status === 'closed');
  expect(closed.stageTxt).toBe('归档');
  expect(closed.stages.every(s => s.state === 'done')).toBe(true);
  expect(closed.text).toContain('归消防那边管');
  /* 在办同类线索不再重复亮，消防刚结案十四天内也不再出线索 */
  expect(v.clues.map(c => c.kind)).toEqual([]);
  const log = v.evidence.find(e => e.key === 'govlog');
  expect(log.ref).toBe('gov352-1');
  expect(log.text).toContain('认定严重问题');
  const html = ev(g, `reg366CardHTML(1)`);
  expect(html).toContain('安排整改 · ¥8,000');
  expect(html).toContain('不予立案');
});

test('读不到明说暂缺不编：监管与合规账不在场时排期摸底、动作办不了', () => {
  const g = fresh({ gov: false, compliance: false });
  const v = J(g, `reg366View(1)`);
  expect(v.jurisdiction.agencyName).toBe('广州市天河区市场监督管理局');
  expect(v.risk.grade).toBe(null);
  expect(v.risk.gradeTxt).toContain('暂缺');
  expect(v.patrol.cycleDays).toBe(21); /* 账暂缺不当低风险 */
  expect(v.clues).toHaveLength(0);
  expect(v.missing.join('')).toContain('暂缺');
  const supplier = v.evidence.find(e => e.key === 'supplier');
  expect(supplier.known).toBe(true); /* 采购单现账还在 */
  const before = snap(g);
  expect(J(g, `reg366Submit(1)`).reason).toBe('missing');
  expect(J(g, `reg366Rectify(1)`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
  const html = ev(g, `reg366CardHTML(1)`);
  expect(html).toContain('暂缺');
  expect(html).not.toContain('>提交核查材料<');
  expect(html).not.toContain('安排整改 ·');
});

test('区划账缺明说暂缺，不编区名所名，排期照常排', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list[0].zone = '客村';`);
  const v = J(g, `reg366View(1)`);
  expect(v.jurisdiction.known).toBe(false);
  expect(v.jurisdiction.agencyName).toBe('广州市市场监督管理局');
  expect(v.jurisdiction.baseName).toBe('');
  expect(v.jurisdiction.text).toContain('不编区名所名');
  expect(v.patrol.nextDateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  ev(g, `GAME.state.stores.list[0].city = '';
    GAME.state.stores.list[0].zone = '';`);
  const v2 = J(g, `reg366View(1)`);
  expect(v2.jurisdiction.agencyName).toBe('');
  expect(v2.jurisdiction.text).toContain('暂缺');
});

test('按钮绑定真办事：点提交材料只办一回', () => {
  const g = fresh();
  ev(g, `
  var _btn = { getAttribute: function () { return '1'; },
    addEventListener: function (e, fn) { this.click = fn; } };
  var _box = { innerHTML: '', querySelectorAll: function (sel) {
    return sel.indexOf('reg366-submit') >= 0 ? [_btn] : [];
  } };
  reg366Bind(_box, function () {});
  reg366Bind(_box, function () {}); /* 重绑不叠 */
  _btn.click();`);
  expect(J(g, `GAME.state.cross.reg366.entries`)).toHaveLength(1);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 19800);
  expect(ev(g, `typeof reg366Mount`)).toBe('function');
  expect(ev(g, `typeof reg366Act`)).toBe('function');
  expect(ev(g, `reg366Mount(null)`)).toBe(false);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `reg366Submit(1);`);
  expect(ev(g, `!!GAME.state.cross.reg366`)).toBe(true);
  ev(g, `reg366Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    stores: {
      '1': { storeId: 1, lastSubmitDay: 99999, submitCount: 999999,
        lastRectifyDay: 99999, rectifyCount: 3, extra: 'drop' },
      '__proto__': { storeId: '__proto__', lastSubmitDay: 1 }
    },
    entries: [
      { docNo: 'XC-20261203-005', kind: 'submit', storeId: 1,
        storeName: '行无疆·广州1店', day: 99999, caseId: 'gov352-1',
        clueKey: 'clue-1-food', amountYuan: 99999999,
        basis: '提交材料回执', extra: 'drop' },
      { docNo: 'XX-1', kind: 'hack', storeId: 1, day: 214 },
      { docNo: 'XC-20261203-005', kind: 'rectify', storeId: 1, day: 214 }
    ] });`);
  const st = J(g, `GAME.state.cross.reg366`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(Object.keys(st.stores)).toEqual(['1']);
  expect(st.stores['1'].extra).toBeUndefined();
  expect(st.stores['1'].lastSubmitDay).toBe(0); /* 未来日子收回 */
  expect(st.stores['1'].lastRectifyDay).toBe(0);
  expect(st.stores['1'].submitCount).toBeLessThanOrEqual(10000);
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(214);
  expect(st.entries[0].amountYuan).toBeLessThanOrEqual(5000000);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `reg366Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.reg366)`))
    .toBe(false);
});
