/* twin v2.59 · 新股东分户关系：
 * 转股股东与员工持股计划二期分开记关系分（各自入账 60、
 * 沟通分别花钱耗时、久不沟通与分红欠账分别掉分、旧共用分
 * 迁移两户各承或一户整本承下不丢档）、任一户掉到 40 分
 * 以下提异议并扩围拦截大额投资/收购交割/分红方案（与
 * 董事会表决守卫并排核对、没立董事会那边照旧放行）、
 * 可转债上限放宽只按转股股东户判定并明示；默认开局零
 * 变化、旧档可读、只读不落键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const relOf = (g, key) => J(g, `capopsHolderRelationView('${key}')`);
const BANNED = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
  '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
  '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
  '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];

function newGame() {
  const g = createGame();
  load(g, 'capops.js');
  ev(g, `GAME.state.money.cash = 50000000;
    GAME.state.capital = { equityStruct: { founderPct: 78, familyPct: 0,
      platformPct: 10, investorPct: 12, optionPoolPct: 0, employeePct: 0,
      regCapitalC: 1000000000, history: [] } };
    GAME.state.valuation = { reports: [{ dateLabel: '2026年12月',
      bridge: { equityC: 50000000000 }, synth: { midC: 48000000000 } }] };
    GAME.state.employees.list = [{ name: '张三' }, { name: '李四' }];`);
  return g;
}
function convertBond(g) {
  const r = J(g, 'GAME.mut.capops.issueBond(5000000)');
  ev(g, 'GAME.state.time.day = 394; capopsV255Tick(394);');
  return J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
}
function setupEsop2(g) {
  const setup = J(g, 'GAME.mut.capops.setupEsop2({poolShares:100000})');
  const sub = J(g, `GAME.mut.capops.subscribeEsop2('张三', 10000)`);
  return { setup, sub };
}
function bothHolders(g) {
  convertBond(g); // 第 394 天转股股东入账
  return setupEsop2(g); // 同日二期认购入账
}
function newGameFull() {
  const g = createGameWithNewMods();
  load(g, 'capops.js');
  ev(g, `capState(); GAME.state.money.cash = 50000000;
    GAME.state.capital.equityStruct = { founderPct: 78, familyPct: 0,
      platformPct: 10, investorPct: 12, optionPoolPct: 0, employeePct: 0,
      bondholderPct: 0, treasuryPct: 0, esop2Pct: 0,
      regCapitalC: 1000000000, history: [] };
    GAME.state.capital.payablesC = 0; GAME.state.capital.taxPayableC = 0;
    GAME.state.valuation = { reports: [{ dateLabel: '2026年12月',
      bridge: { equityC: 50000000000 } }] };
    GAME.state.employees.list = [{ name: '张三' }, { name: '李四' }];`);
  return g;
}

test('零变化与分户入账：各自 60 分，后入账不重置先入账那一户', () => {
  const g = newGame();
  const rel0 = J(g, 'capopsHolderRelationView()');
  expect(rel0).toMatchObject({ hasNewHolder: false, score: null, level: '无新股东' });
  expect(rel0.holders).toEqual({ bondholder: null, esop2: null });
  expect(J(g, 'capopsHolderSupport()')).toMatchObject({
    hasNewHolder: false, blocksCapitalOps: false, blocksMajorOps: false,
    cbCapRatio: 0.5, cbCapBasis: 'bondholder' });
  expect(J(g, `capopsHolderMajorGate('acquire', 1000000)`)).toMatchObject({
    allowed: true, blockedBy: [], boardGate: null });
  expect(ev(g, 'capopsHTML()')).toContain('眼下没有新股东，不用维护这层关系');
  expect(ev(g, 'GAME.state.capops')).toBeUndefined();

  convertBond(g);
  expect(relOf(g, 'bondholder')).toMatchObject({ score: 60, level: '中立', label: '可转债转股股东' });
  expect(relOf(g, 'esop2')).toMatchObject({ hasNewHolder: false, score: null });
  const meet = J(g, `GAME.mut.capops.holderRelationAction('meeting', 'bondholder')`);
  expect(meet).toMatchObject({ ok: true, holderKey: 'bondholder', scoreAfter: 69 });

  const { setup, sub } = setupEsop2(g); // 转股户正忙着收尾，不挡二期设立认购
  expect(setup.ok).toBe(true);
  expect(sub.ok).toBe(true);
  expect(relOf(g, 'esop2')).toMatchObject({ score: 60, level: '中立', label: '员工持股计划二期' });
  expect(relOf(g, 'bondholder').score).toBe(69); // 先入账那一户不被重置
  const rel = J(g, 'capopsHolderRelationView()');
  expect(rel.score).toBe(60); // 合看取低的那户
  expect(rel.level).toBe('中立');
  expect(rel.holderList.map(x => x.key)).toEqual(['bondholder', 'esop2']);
  expect(rel.note).toContain('分开记关系分');
  // 同一户再认购：关系分照旧，不重新起算
  const sub2 = J(g, `GAME.mut.capops.subscribeEsop2('李四', 10000)`);
  expect(sub2.ok).toBe(true);
  expect(relOf(g, 'esop2').score).toBe(60);
  expect(relOf(g, 'esop2').records.filter(x => x.kind === '入账').length).toBe(2);
  expect(relOf(g, 'bondholder').score).toBe(69);

  const html = ev(g, 'capopsHTML()');
  expect(html).toContain('可转债转股股东关系分 69 分');
  expect(html).toContain('员工持股计划二期关系分 60 分');
  expect(html).toContain(`holderRelationAction('call','bondholder')`);
  expect(html).toContain(`holderRelationAction('call','esop2')`);
  expect(html).toContain('只看转股股东这一户');
  for (const w of BANNED) expect(html, '禁词：' + w).not.toContain(w);
});

test('沟通分别花钱耗时：两户都在册须指明户头，忙与间隔各算各的', () => {
  const g = newGame();
  bothHolders(g);
  const before = cash(g);
  const noKey = J(g, `GAME.mut.capops.holderRelationAction('call')`);
  expect(noKey.ok).toBe(false);
  expect(noKey.reason).toContain('分开办');
  expect(cash(g)).toBe(before); // 拒绝零副作用

  const a1 = J(g, `GAME.mut.capops.holderRelationAction('meeting', 'bondholder')`);
  expect(a1).toMatchObject({ ok: true, costYuan: 80000, days: 3, scoreAfter: 69, busyUntilDay: 397 });
  // 转股户忙着收尾，同一天跟二期沟通照样办（分别耗时）
  const a2 = J(g, `GAME.mut.capops.holderRelationAction('call', 'esop2')`);
  expect(a2).toMatchObject({ ok: true, costYuan: 20000, days: 1, scoreAfter: 64, busyUntilDay: 395 });
  expect(cash(g)).toBe(before - 100000); // 分别花钱
  const busyBond = J(g, `GAME.mut.capops.holderRelationAction('call', 'bondholder')`);
  expect(busyBond.ok).toBe(false);
  expect(busyBond.reason).toContain('还没收尾');
  const busyEsop = J(g, `GAME.mut.capops.holderRelationAction('briefing', 'esop2')`);
  expect(busyEsop.ok).toBe(false);
  expect(busyEsop.reason).toContain('员工持股计划二期');

  ev(g, 'GAME.state.time.day = 395; capopsV255Tick(395);');
  const cooldown = J(g, `GAME.mut.capops.holderRelationAction('call', 'esop2')`);
  expect(cooldown.ok).toBe(false); // 二期沟通拜访间隔按二期自己算
  expect(cooldown.reason).toContain('刚办过不久');
  ev(g, 'GAME.state.time.day = 397; capopsV255Tick(397);');
  const a3 = J(g, `GAME.mut.capops.holderRelationAction('call', 'bondholder')`);
  expect(a3).toMatchObject({ ok: true, scoreAfter: 73, level: '支持' });
  expect(relOf(g, 'esop2').score).toBe(64); // 维护转股户不涨二期分
  const rel = J(g, 'capopsHolderRelationView()');
  expect(rel.totalSpentYuan).toBe(120000);
  expect(rel.holders.bondholder.totalSpentYuan).toBe(100000);
  expect(rel.holders.esop2.totalSpentYuan).toBe(20000);
  expect(rel.holders.bondholder.records.map(x => x.kind)).toEqual(['入账', '说明会', '沟通拜访']);
  expect(rel.holders.esop2.records.map(x => x.kind)).toEqual(['入账', '沟通拜访']);
  expect(rel.holders.esop2.records.every(x => x.holderKey === 'esop2')).toBe(true);
});

test('久不沟通分别掉分：维护一户，另一户照旧凉下去', () => {
  const g = newGame();
  bothHolders(g); // 第 394 天两户各 60
  ev(g, 'GAME.state.time.day = 424; capopsV255Tick(424);');
  expect(relOf(g, 'bondholder').score).toBe(57);
  expect(relOf(g, 'esop2').score).toBe(57);
  const meet = J(g, `GAME.mut.capops.holderRelationAction('meeting', 'esop2')`);
  expect(meet).toMatchObject({ ok: true, scoreAfter: 66 });
  ev(g, 'GAME.state.time.day = 454; capopsV255Tick(454);');
  expect(relOf(g, 'bondholder').score).toBe(54); // 60 天没沟通，掉两截
  expect(relOf(g, 'esop2').score).toBe(63); // 维护过，从维护日重新算
  expect(relOf(g, 'bondholder').lastContactDay).toBe(394);
  expect(relOf(g, 'esop2').lastContactDay).toBe(424);
  expect(relOf(g, 'bondholder').records.filter(x => x.kind === '久未沟通').length).toBe(2);
  expect(relOf(g, 'esop2').records.filter(x => x.kind === '久未沟通').length).toBe(2);
  expect(relOf(g, 'bondholder').records.some(x => x.text.includes('可转债转股股东'))).toBe(true);
});

test('分红欠账分别掉分：欠着两户的钱，两户各掉一截', () => {
  const g = newGameFull();
  bothHolders(g);
  const plan = J(g, 'capopsNewHolderDividendPlan(100000000)');
  expect(plan.holders.map(h => h.key)).toEqual(['bondholder', 'esop2']);
  expect(plan.holderGate).toMatchObject({ allowed: true, kind: 'dividend' });
  const r = J(g, `capTransfer('dividend', 100000000, { approved: true, profitC: 200000000 })`);
  expect(r.ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 1000;');
  const pay = J(g, 'GAME.mut.capops.payNewHolderDividend()');
  expect(pay.shortfallYuan).toBeGreaterThan(0);
  expect(relOf(g, 'bondholder').score).toBe(55);
  expect(relOf(g, 'esop2').score).toBe(55);
  expect(relOf(g, 'bondholder').records.some(x => x.kind === '分红欠账')).toBe(true);
  expect(relOf(g, 'esop2').records.some(x => x.kind === '分红欠账')).toBe(true);
});

test('异议扩围：任一户异议拦大额投资/收购交割/分红方案，与董事会守卫并排核对', () => {
  const g = newGame();
  load(g, 'governance.js');
  bothHolders(g); // 394 天两户各 60
  ev(g, 'GAME.state.time.day = 574; capopsV255Tick(574);'); // 两户各掉到 42
  const meet = J(g, `GAME.mut.capops.holderRelationAction('meeting', 'bondholder')`);
  expect(meet.scoreAfter).toBe(51); // 只维护转股户
  ev(g, 'GAME.state.time.day = 604; capopsV255Tick(604);');
  expect(relOf(g, 'bondholder')).toMatchObject({ score: 48, level: '中立', objection: null });
  expect(relOf(g, 'esop2')).toMatchObject({ score: 39, level: '异议' });
  expect(relOf(g, 'esop2').objection).toMatchObject({ kind: '要求说明', holderKey: 'esop2' });
  const support = J(g, 'capopsHolderSupport()');
  expect(support).toMatchObject({ blocksCapitalOps: true, blocksMajorOps: true });
  expect(support.objections.map(o => o.holderKey)).toEqual(['esop2']);

  // 没立董事会：董事会那边照旧放行，异议这边照旧拦
  expect(J(g, `governanceMajorGate('acquire', 1000000)`)).toMatchObject({
    allowed: true, required: false });
  const invest = J(g, `capopsHolderMajorGate('invest', 600000)`);
  expect(invest).toMatchObject({ allowed: false, blockedBy: ['holderObjection'] });
  expect(invest.reason).toContain('员工持股计划二期');
  expect(invest.reason).toContain('大额投资先停一停');
  expect(invest.reason).toContain('董事会还没立起来');
  expect(invest.objectionHolders).toEqual([
    { key: 'esop2', holderKey: 'esop2', label: '员工持股计划二期', score: 39, kind: '要求说明' }]);
  expect(J(g, `capopsHolderMajorGate('invest', 100000)`).allowed).toBe(true); // 没到大额线不拦
  expect(J(g, `capopsHolderMajorGate('acquire', 1000000)`).allowed).toBe(false);
  expect(J(g, `capopsHolderMajorGate('dividend', 100000)`).allowed).toBe(false);
  expect(J(g, `GAME.sel.capopsHolderMajorGate('dividend', 100000)`).allowed).toBe(false);
  // 既有三件事照旧拦
  for (const code of ['GAME.mut.capops.issueBond(5000000)', 'GAME.mut.capops.buyback(10000)']) {
    const blocked = J(g, code);
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toContain('员工持股计划二期');
    expect(blocked.reason).toContain('异议');
  }

  // 立了董事会：两道守卫都拦，原因都写明
  const board = J(g, 'gvEstablishBoard()');
  expect(board.ok).toBe(true);
  const both = J(g, `capopsHolderMajorGate('acquire', 1000000)`);
  expect(both.allowed).toBe(false);
  expect(both.blockedBy).toEqual(['holderObjection', 'board']);
  expect(both.reason).toContain('异议');
  expect(both.reason).toContain('董事会');

  // 维护另一户不能替提异议那一户解除
  const callBond = J(g, `GAME.mut.capops.holderRelationAction('call', 'bondholder')`);
  expect(callBond.ok).toBe(true);
  expect(J(g, `capopsHolderMajorGate('acquire', 1000000)`).blockedBy)
    .toEqual(['holderObjection', 'board']);
  // 维护提异议那一户回分，异议解除；董事会那道照旧拦收购
  const meetEsop = J(g, `GAME.mut.capops.holderRelationAction('meeting', 'esop2')`);
  expect(meetEsop).toMatchObject({ ok: true, scoreAfter: 48, objectionResolved: true });
  expect(relOf(g, 'esop2').objection).toBeNull();
  expect(relOf(g, 'esop2').records.some(x => x.kind === '异议解除')).toBe(true);
  const boardOnly = J(g, `capopsHolderMajorGate('acquire', 1000000)`);
  expect(boardOnly).toMatchObject({ allowed: false, blockedBy: ['board'] });
  expect(boardOnly.reason).toContain('董事会');
  expect(J(g, `capopsHolderMajorGate('invest', 100000)`).allowed).toBe(true);

  const html = ev(g, 'capopsHTML()');
  expect(html).toContain('大额投资、收购交割与分红方案');
  for (const w of BANNED) expect(html, '禁词：' + w).not.toContain(w);
});

test('可转债上限只看转股户：二期支持不放宽，转股支持才放宽并明示', () => {
  // 二期维护到支持、转股户中立：上限仍一半，超限拒绝明示
  const g1 = newGame();
  bothHolders(g1);
  J(g1, `GAME.mut.capops.holderRelationAction('meeting', 'esop2')`);
  ev(g1, 'GAME.state.time.day = 397; capopsV255Tick(397);');
  J(g1, `GAME.mut.capops.holderRelationAction('call', 'esop2')`);
  expect(relOf(g1, 'esop2')).toMatchObject({ score: 73, level: '支持' });
  expect(relOf(g1, 'bondholder')).toMatchObject({ score: 60, level: '中立' });
  const support1 = J(g1, 'capopsHolderSupport()');
  expect(support1).toMatchObject({ cbCapRatio: 0.5, cbCapBasis: 'bondholder',
    bondholderScore: 60, esop2Score: 73, esop2Level: '支持' });
  expect(support1.cbCapNote).toContain('只看转股股东这一户');
  expect(support1.cbCapNote).toContain('员工持股计划二期关系再好，也不算进这条上限');
  for (let i = 0; i < 5; i++) {
    expect(J(g1, 'GAME.mut.capops.issueBond(42000000)').ok).toBe(true);
  }
  const over = J(g1, 'GAME.mut.capops.issueBond(50000000)');
  expect(over.ok).toBe(false); // 2.1 亿 + 0.5 亿超过估值 5 亿的一半
  expect(over.reason).toContain('公司估值的一半');
  expect(over.reason).toContain('只看转股股东这一户');

  // 转股户支持、二期中立：上限放宽到 55% 并明示按转股户判
  const g2 = newGame();
  bothHolders(g2);
  J(g2, `GAME.mut.capops.holderRelationAction('meeting', 'bondholder')`);
  ev(g2, 'GAME.state.time.day = 397; capopsV255Tick(397);');
  J(g2, `GAME.mut.capops.holderRelationAction('call', 'bondholder')`);
  const support2 = J(g2, 'capopsHolderSupport()');
  expect(support2).toMatchObject({ cbCapRatio: 0.55, bondholderScore: 73, esop2Score: 60 });
  expect(support2.cbCapNote).toContain('按转股股东这一户判的');
  const issued = J(g2, 'GAME.mut.capops.issueBond(5000000)');
  expect(issued).toMatchObject({ ok: true, cbCapRatio: 0.55, cbCapBasis: 'bondholder' });
  expect(issued.text).toContain('55%');
  expect(issued.text).toContain('转股股东');
  // 二期掉到异议：上限仍按转股户放宽，但发行被二期异议拦下
  ev(g2, 'GAME.state.capops.holderRel.esop2.score = 39;');
  ev(g2, 'GAME.state.time.day = 398; capopsV255Tick(398);');
  const support3 = J(g2, 'capopsHolderSupport()');
  expect(support3).toMatchObject({ cbCapRatio: 0.55, blocksCapitalOps: true });
  const blocked = J(g2, 'GAME.mut.capops.issueBond(5000000)');
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toContain('员工持股计划二期');
  expect(blocked.reason).toContain('异议');
});

test('旧档共用分迁移（两户在册）：各承旧分与异议，花费不重复算，逐户解除', () => {
  const g = newGameFull();
  bothHolders(g);
  ev(g, `GAME.state.capops.holderRel = { score: 38, sinceDay: 300,
    lastContactDay: 390, busyUntilDay: 0, totalSpentYuan: 50000,
    lastActionDay: { call: 390 },
    objection: { day: 390, kind: '要求说明', note: '新股东提了异议，要求说明。', resolvedDay: null },
    records: [
      { day: 300, kind: '入账', text: '新股东入账了，关系分从 60 分起。', costYuan: 0, scoreAfter: 60 },
      { day: 390, kind: '沟通拜访', text: '办了一轮沟通拜访。', costYuan: 50000, scoreAfter: 38 }] };`);
  // 只读视图按迁移说法投影，不落键改旧账
  const view = J(g, 'capopsHolderRelationView()');
  expect(view.holders.bondholder).toMatchObject({ score: 38, level: '异议' });
  expect(view.holders.esop2).toMatchObject({ score: 38, level: '异议' });
  expect(view.objections.map(o => o.holderKey)).toEqual(['bondholder', 'esop2']);
  expect(view.totalSpentYuan).toBe(50000); // 旧花费只算一遍
  expect(view.holders.bondholder.records.some(x => x.kind === '分户')).toBe(true);
  expect(view.holders.esop2.records.some(x => x.kind === '分户')).toBe(true);
  expect(ev(g, 'typeof GAME.state.capops.holderRel.score')).toBe('number');
  expect(ev(g, 'GAME.state.capops.holderRel.bondholder')).toBeUndefined();

  expect(ev(g, 'capopsRestore()')).toBe(true); // 恢复时真正分户落键
  expect(ev(g, 'GAME.state.capops.holderRel.bondholder.score')).toBe(38);
  expect(ev(g, 'GAME.state.capops.holderRel.esop2.score')).toBe(38);
  expect(ev(g, 'GAME.state.capops.holderRel.legacySpentYuan')).toBe(50000);
  expect(ev(g, 'GAME.state.capops.holderRel.bondholder.objection.kind')).toBe('要求说明');
  expect(ev(g, 'GAME.state.capops.holderRel.esop2.objection.kind')).toBe('要求说明');
  const gate = J(g, `capopsHolderMajorGate('dividend', 100000)`);
  expect(gate.allowed).toBe(false);
  expect(gate.objectionHolders.map(o => o.key)).toEqual(['bondholder', 'esop2']);

  // 只维护转股户：这一户异议解除，二期照旧挂着、照旧拦
  const meet = J(g, `GAME.mut.capops.holderRelationAction('meeting', 'bondholder')`);
  expect(meet).toMatchObject({ ok: true, scoreAfter: 47, objectionResolved: true });
  expect(relOf(g, 'esop2')).toMatchObject({ score: 38, level: '异议' });
  const gate2 = J(g, `capopsHolderMajorGate('dividend', 100000)`);
  expect(gate2.objectionHolders.map(o => o.key)).toEqual(['esop2']);
  const rel = J(g, 'capopsHolderRelationView()');
  expect(rel.totalSpentYuan).toBe(130000); // 分户前 5 万 + 转股户说明会 8 万
  expect(rel.holders.bondholder.totalSpentYuan).toBe(80000);
  expect(rel.holders.esop2.totalSpentYuan).toBe(0);
  const html = ev(g, 'capopsHTML()');
  expect(html).toContain('分户之前共用一本账时花了 ¥50,000');
  for (const w of BANNED) expect(html, '禁词：' + w).not.toContain(w);
});

test('旧档共用分迁移（一户在册整本承下；一户不在册旧账留着等承接）', () => {
  const g = newGame();
  convertBond(g);
  ev(g, `GAME.state.capops.holderRel = { score: 72, sinceDay: 300,
    lastContactDay: 390, busyUntilDay: 0, totalSpentYuan: 20000,
    lastActionDay: {}, objection: null,
    records: [{ day: 390, kind: '沟通拜访', text: '办了一轮沟通拜访。', costYuan: 20000, scoreAfter: 72 }] };`);
  expect(ev(g, 'capopsRestore()')).toBe(true);
  expect(relOf(g, 'bondholder')).toMatchObject({ score: 72, level: '支持', totalSpentYuan: 20000 });
  expect(ev(g, 'GAME.state.capops.holderRel.esop2')).toBeNull();
  expect(ev(g, 'GAME.state.capops.holderRel.legacySpentYuan')).toBe(0);
  expect(J(g, 'capopsHolderSupport()').cbCapRatio).toBe(0.55);
  setupEsop2(g); // 后入账的二期从 60 起，不承转股户的 72
  expect(relOf(g, 'esop2').score).toBe(60);
  expect(relOf(g, 'bondholder').score).toBe(72);

  // 两户都不在册时旧账原样留着，转股入账后由转股户承下不丢
  const g2 = newGame();
  const bond = J(g2, 'GAME.mut.capops.issueBond(5000000)');
  ev(g2, `GAME.state.capops.holderRel = { score: 55, sinceDay: 200,
    lastContactDay: 210, busyUntilDay: 0, totalSpentYuan: 20000,
    lastActionDay: {}, objection: null, records: [] };`);
  expect(ev(g2, 'capopsRestore()')).toBe(true);
  expect(ev(g2, 'GAME.state.capops.holderRel.legacy.score')).toBe(55);
  const view = J(g2, 'capopsHolderRelationView()');
  expect(view).toMatchObject({ hasNewHolder: true, score: 55 });
  expect(view.note).toContain('旧账先原样留着');
  ev(g2, 'GAME.state.time.day = 394; capopsV255Tick(394);');
  const conv = J(g2, `GAME.mut.capops.convertBond('${bond.bond.id}')`);
  expect(conv.ok).toBe(true);
  expect(relOf(g2, 'bondholder').score).toBe(55); // 承旧分，不从 60 重新起算
  expect(relOf(g2, 'bondholder').totalSpentYuan).toBe(20000);
});
