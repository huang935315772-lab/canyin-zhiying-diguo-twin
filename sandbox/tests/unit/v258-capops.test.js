/* twin v2.58 · 新股东分红代扣个税 + 新股东沟通与关系 +
 * 估值拆分基准日持股快照：
 * 分红计提税后口径（税前/代扣20%/到手三数对平、税款记
 * 代缴账、支付真扣税后额、现金不够记欠账）、关系分沟通
 * 真花钱真耗时/久不沟通掉分/异议拦截资本运作/关系好支持
 * 放宽可转债上限、拆分按基准日快照不随眼下持股变、旧
 * 报告无快照如实标注；默认开局零变化、旧档可读。 */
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
const row = (split, key) => split.rows.find(r => r.key === key);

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
const REP = `({ id: 'VAL-1', dateLabel: '2026年12月', periodLabel: '本期',
  synth: { midC: 50000000000, lowC: 45000000000, highC: 55000000000 },
  bridge: { evC: 50000000000, cashC: 0, debtC: 0, nonOpC: 0, minorityC: 0,
    prefC: 0, equityC: 50000000000, netDebtC: 0, leaseNote: '租金已扣除',
    split: { founderC: 39000000000, platformC: 5000000000, investorC: 6000000000 } },
  wacc: { waccBp: 1000, rfBp: 250, kdBp: 400 },
  dcfBase: { ok: false, message: '参数不全' }, comps: { ok: false, note: '样本不足' },
  compTx: { ok: false, note: '' },
  scenarios: { pess: { scenario: { name: '悲观', gBp: 100 }, dcf: { ok: false }, waccBp: 1100 },
    base: { scenario: { name: '基准', gBp: 200 }, dcf: { ok: false }, waccBp: 1000 },
    opt: { scenario: { name: '乐观', gBp: 300 }, dcf: { ok: false }, waccBp: 900 } },
  adjustments: [], assumptions: ['按账目编制'], integrity: [], limitations: ['仅供参考'] })`;
const BANNED = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
  '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
  '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
  '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];

test('零变化：无新股东时计划为 null、关系不启动、只读不落键', () => {
  const g = newGameFull();
  expect(J(g, 'capopsNewHolderDividendPlan(100000000)')).toBeNull();
  const rel = J(g, 'capopsHolderRelationView()');
  expect(rel).toMatchObject({ hasNewHolder: false, score: null, level: '无新股东', objection: null });
  expect(J(g, 'capopsHolderSupport()')).toMatchObject({
    hasNewHolder: false, blocksCapitalOps: false, cbCapRatio: 0.5 });
  const act = J(g, `GAME.mut.capops.holderRelationAction('call')`);
  expect(act.ok).toBe(false);
  expect(act.reason).toContain('没有新股东');
  const ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv).toEqual({ payableYuan: 0, paidYuan: 0, grossAccruedYuan: 0,
    taxWithheldYuan: 0, taxPayableYuan: 0, entries: [] });
  expect(ev(g, 'capopsHTML()')).toContain('眼下没有新股东，不用维护这层关系');
  expect(ev(g, 'GAME.state.capops')).toBeUndefined();
  expect(cash(g)).toBe(50000000);
  // 无新股东分红与从前完全一致
  const r = J(g, `capTransfer('dividend', 10000000, { approved: true, profitC: 100000000 })`);
  expect(r.ok).toBe(true);
  expect(r.newHolderDividend).toBeNull();
  expect(r.othersPayableC).toBe(2200000);
  expect(cash(g)).toBe(50000000 - 78000); // 只划创始人毛额（v2.93）
  expect(ev(g, 'GAME.state.capops')).toBeUndefined();
});

test('分红代扣：计提税后、三数对平、代缴账与现金流全对上', () => {
  const g = newGameFull();
  convertBond(g);
  const plan = J(g, 'capopsNewHolderDividendPlan(100000000)');
  expect(plan).toMatchObject({ grossYuan: 8264, taxYuan: 1653, netYuan: 6611,
    amountYuan: 6611, amountC: 826400, taxC: 165300, netC: 661100, taxRate: 0.2 });
  expect(plan.holders[0]).toMatchObject({ key: 'bondholder',
    grossYuan: 8264, taxYuan: 1653, netYuan: 6611, amountYuan: 6611 });
  expect(plan.grossYuan).toBe(plan.taxYuan + plan.netYuan);

  const before = cash(g);
  const taxBefore = ev(g, 'GAME.state.capital.taxPayableC');
  const r = J(g, `capTransfer('dividend', 100000000, { approved: true, profitC: 200000000 })`);
  expect(r.ok).toBe(true);
  expect(r.newHolderDividend).toMatchObject({ amountYuan: 6611, grossYuan: 8264,
    taxYuan: 1653, netYuan: 6611, amountC: 826400, payableYuan: 6611 });
  // 其他股东应付不含新股东税前那份，税款不混进去
  expect(r.othersPayableC).toBe(100000000 - r.founderGrossC - 826400);
  expect(ev(g, 'GAME.state.capital.payablesC')).toBe(r.othersPayableC);
  // 代缴账：资本账 taxPayableC 增加新股东代扣（另含创始人代扣）
  expect(ev(g, 'GAME.state.capital.taxPayableC')).toBe(taxBefore + r.taxC + 165300);
  // 计提时现金只留税后到手这一截，税款随分红划出
  expect(cash(g)).toBe(before - 773554); // 现金只划创始人毛额，其余股东+新股东记应付留账（v2.93）

  const ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv).toMatchObject({ payableYuan: 6611, paidYuan: 0,
    grossAccruedYuan: 8264, taxWithheldYuan: 1653, taxPayableYuan: 1653 });
  expect(ov.newHolderDiv.grossAccruedYuan)
    .toBe(ov.newHolderDiv.taxWithheldYuan + ov.newHolderDiv.paidYuan + ov.newHolderDiv.payableYuan);
  expect(ov.newHolderDiv.entries[0]).toMatchObject({ kind: '计提', amountYuan: 6611,
    grossYuan: 8264, taxYuan: 1653, netYuan: 6611 });
  expect(ov.newHolderDiv.entries[0].note).toContain('税前应得');
  expect(ov.newHolderDiv.entries[0].note).toContain('代扣个税');
  expect(ov.newHolderDiv.entries[0].note).toContain('到手');

  const html = ev(g, 'capopsHTML()');
  expect(html).toContain('按 20% 代扣个人所得税');
  expect(html).toContain('累计税前应得 ¥8,264');
  expect(html).toContain('累计代扣个税 ¥1,653');
  expect(html).toContain('应付余额（税后）¥6,611');
  for (const w of BANNED) expect(html, '禁词：' + w).not.toContain(w);

  const pay = J(g, 'GAME.mut.capops.payNewHolderDividend()');
  expect(pay).toMatchObject({ ok: true, paidYuan: 6611, shortfallYuan: 0, payableYuan: 0 });
  expect(pay.text).toContain('税后到手');
  expect(cash(g)).toBe(before - 773554 - 6611); // 创始人毛额+新股东到手，其余应付仍留账 // 两段合计正好分红总额
  const ov2 = J(g, 'capopsOverview()');
  expect(ov2.newHolderDiv.paidYuan).toBe(6611);
  expect(ov2.newHolderDiv.grossAccruedYuan)
    .toBe(ov2.newHolderDiv.taxWithheldYuan + ov2.newHolderDiv.paidYuan + ov2.newHolderDiv.payableYuan);
});

test('分红欠账：税后额现金不够记欠账、伤关系，日界重试付清', () => {
  const g = newGameFull();
  convertBond(g);
  J(g, `capTransfer('dividend', 100000000, { approved: true, profitC: 200000000 })`);
  const scoreBefore = J(g, 'capopsHolderRelationView()').score;
  ev(g, 'GAME.state.money.cash = 1000;');
  const pay = J(g, 'GAME.mut.capops.payNewHolderDividend()');
  expect(pay).toMatchObject({ ok: true, paidYuan: 1000, shortfallYuan: 5611, payableYuan: 5611 });
  expect(pay.text).toContain('记欠账');
  expect(cash(g)).toBe(0);
  let ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv.entries.map(e => e.kind)).toEqual(['计提', '支付', '欠账']);
  expect(ov.holderRel.score).toBe(scoreBefore - 5); // 欠账伤关系
  expect(ov.holderRel.records.some(x => x.kind === '分红欠账')).toBe(true);
  // 现金仍不够，日界重试不重复记欠账、不重复掉分
  ev(g, 'GAME.state.time.day = 395; capopsV255Tick(395);');
  ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv.entries.filter(e => e.kind === '欠账').length).toBe(1);
  expect(ov.holderRel.score).toBe(scoreBefore - 5);
  // 现金宽裕后日界自动付清税后余额
  ev(g, 'GAME.state.money.cash = 50000; GAME.state.time.day = 396; capopsV255Tick(396);');
  ov = J(g, 'capopsOverview()');
  expect(ov.newHolderDiv.payableYuan).toBe(0);
  expect(ov.newHolderDiv.paidYuan).toBe(6611);
  expect(cash(g)).toBe(50000 - 5611);
});

test('关系维护：沟通真花钱真耗时、有间隔，关系好支持资本运作', () => {
  const g = newGame();
  convertBond(g);
  let rel = J(g, 'capopsHolderRelationView()');
  expect(rel).toMatchObject({ hasNewHolder: true, score: 60, level: '中立' });
  expect(rel.records[0].kind).toBe('入账');
  const before = cash(g);
  const a1 = J(g, `GAME.mut.capops.holderRelationAction('meeting')`);
  expect(a1).toMatchObject({ ok: true, costYuan: 80000, days: 3, scoreBefore: 60, scoreAfter: 69 });
  expect(cash(g)).toBe(before - 80000);
  // 忙着收尾，下一轮办不了（真耗时）
  const busy = J(g, `GAME.mut.capops.holderRelationAction('call')`);
  expect(busy.ok).toBe(false);
  expect(busy.reason).toContain('还没收尾');
  expect(cash(g)).toBe(before - 80000);
  // 忙完后沟通拜访，涨过支持线
  ev(g, 'GAME.state.time.day = 397; capopsV255Tick(397);');
  const a2 = J(g, `GAME.mut.capops.holderRelationAction('call')`);
  expect(a2).toMatchObject({ ok: true, costYuan: 20000, scoreAfter: 73, level: '支持' });
  expect(J(g, 'capopsHolderSupport()')).toMatchObject({
    level: '支持', blocksCapitalOps: false, cbCapRatio: 0.55 });
  expect(J(g, 'GAME.sel.capopsHolderSupport()').level).toBe('支持');
  // 同一件事有间隔：沟通拜访刚办过
  ev(g, 'GAME.state.time.day = 398; capopsV255Tick(398);');
  const again = J(g, `GAME.mut.capops.holderRelationAction('call')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('刚办过不久');
  // 现金不够整轮拒绝、零副作用
  ev(g, 'GAME.state.money.cash = 1000; GAME.state.time.day = 430; capopsV255Tick(430);');
  const poor = J(g, `GAME.mut.capops.holderRelationAction('briefing')`);
  expect(poor.ok).toBe(false);
  expect(cash(g)).toBe(1000);
  rel = J(g, 'capopsHolderRelationView()');
  expect(rel.totalSpentYuan).toBe(100000);
  expect(rel.records.map(x => x.kind)).toContain('说明会');
  expect(rel.records.map(x => x.kind)).toContain('沟通拜访');
  const html = ev(g, 'capopsHTML()');
  expect(html).toContain('新股东沟通与关系');
  expect(html).toContain('关系分 70 分'); // 第 427 天满 30 天没沟通，掉 3 分
  for (const w of BANNED) expect(html, '禁词：' + w).not.toContain(w);
});

test('关系掉分与异议：久不沟通掉到线下提异议、拦截资本运作，说明会化解', () => {
  const g = newGame();
  convertBond(g); // 第 394 天入账，关系分 60
  // 210 天不沟通：每 30 天掉 3 分，掉到 39 提异议
  ev(g, 'GAME.state.time.day = 604; capopsV255Tick(604);');
  let rel = J(g, 'capopsHolderRelationView()');
  expect(rel.score).toBe(39);
  expect(rel.level).toBe('异议');
  expect(rel.objection).toMatchObject({ kind: '要求说明' });
  expect(rel.records.some(x => x.kind === '久未沟通')).toBe(true);
  expect(rel.records.some(x => x.kind === '异议')).toBe(true);
  expect(J(g, 'capopsHolderSupport()').blocksCapitalOps).toBe(true);
  // 异议没化解：发债/回购/设立二期都先停，零副作用
  const before = cash(g);
  for (const code of ['GAME.mut.capops.issueBond(5000000)',
                      'GAME.mut.capops.buyback(10000)',
                      'GAME.mut.capops.setupEsop2({poolShares:100000})']) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('异议');
  }
  expect(cash(g)).toBe(before);
  // 开说明会答复：39+9=48，异议解除
  const meet = J(g, `GAME.mut.capops.holderRelationAction('meeting')`);
  expect(meet).toMatchObject({ ok: true, scoreAfter: 48, objectionResolved: true, objection: null });
  rel = J(g, 'capopsHolderRelationView()');
  expect(rel.objection).toBeNull();
  expect(rel.records.some(x => x.kind === '异议解除')).toBe(true);
  // 化解后资本运作照常
  const bond = J(g, 'GAME.mut.capops.issueBond(5000000)');
  expect(bond.ok).toBe(true);
  const html = ev(g, 'capopsHTML()');
  for (const w of BANNED) expect(html, '禁词：' + w).not.toContain(w);
});

test('基准日快照：拆分按基准日持股算，不随眼下持股变动', () => {
  const g = newGameFull();
  const snap = J(g, 'capopsEquitySnapshot()');
  expect(snap).toMatchObject({ totalShares: 10000000, remainderShares: 0 });
  expect(snap.shares).toMatchObject({ founder: 7800000, platform: 1000000,
    investor: 1200000, bondholder: 0, esop2: 0 });
  expect(ev(g, 'GAME.state.capops')).toBeUndefined(); // 只读不落键
  convertBond(g); // 基准日之后持股变了
  const bySnap = J(g, `capopsEquitySplit(50000000000, ${JSON.stringify(snap)})`);
  expect(bySnap.basisKind).toBe('基准日');
  expect(bySnap.basisDay).toBe(snap.day);
  expect(bySnap.totalShares).toBe(10000000);
  expect(row(bySnap, 'bondholder').shares).toBe(0);
  expect(row(bySnap, 'founder')).toMatchObject({ shares: 7800000, valueC: 39000000000 });
  expect(bySnap.totalC).toBe(50000000000);
  expect(bySnap.note).toContain('按估值基准日');
  expect(bySnap.note).toContain('不改这张表');
  const byNow = J(g, 'capopsEquitySplit(50000000000)');
  expect(byNow.basisKind).toBe('眼下');
  expect(byNow.totalShares).toBe(10083333);
  expect(row(byNow, 'bondholder').shares).toBe(83333);
  expect(byNow.note).toContain('没有留基准日持股记录');
  expect(byNow.note).toContain('按眼下登记的持股');
  // 记录残缺：按眼下持股并明说
  const bad = J(g, `capopsEquitySplit(50000000000, { shares: { founder: 1 }, totalShares: 999 })`);
  expect(bad.basisKind).toBe('眼下');
  expect(bad.note).toContain('读不全');
  expect(bad.totalShares).toBe(10083333);
});

test('估值报告：留了基准日记录按基准日拆，旧报告如实标注按眼下持股', () => {
  const g = newGameFull();
  // 生成时留记录（valAttachHolderSnapshot），之后转股
  ev(g, `globalThis.__rep = ${REP}; valAttachHolderSnapshot(__rep);`);
  expect(ev(g, '__rep.holderSnapshot.totalShares')).toBe(10000000);
  expect(ev(g, '__rep.holderSnapshot.dateLabel')).toBe('2026年12月');
  convertBond(g);
  const htmlSnap = ev(g, 'valReportHTML(__rep)');
  expect(htmlSnap).toContain('按估值基准日（2026年12月）登记的持股拆分');
  expect(htmlSnap).toContain('10,000,000 份');
  expect(htmlSnap).not.toContain('可转债转股股东（新股东）');
  expect(htmlSnap).toContain('新股东单列，合计与股权价值对平');
  // 旧报告没留记录：按眼下持股拆并标注，新股东单列
  const htmlOld = ev(g, `valReportHTML(${REP})`);
  expect(htmlOld).toContain('没有留基准日持股记录');
  expect(htmlOld).toContain('按眼下登记的持股拆分');
  expect(htmlOld).toContain('可转债转股股东（新股东）');
  expect(htmlOld).toContain('10,083,333 份');
  for (const w of BANNED) {
    expect(htmlSnap, '禁词：' + w).not.toContain(w);
    expect(htmlOld, '禁词：' + w).not.toContain(w);
  }
});

test('旧档可读：无关系账/无税字段时照常，懒建关系、分红代扣', () => {
  const g = newGameFull();
  ev(g, `GAME.state.capops = {
    bonds: [{ id: 'cb-1', principalYuan: 5000000, issueDay: 214, maturityDay: 1294,
      convPriceC: 6000, nextCouponDay: 394, status: '已转股', convertedShares: 83333 }],
    buybacks: [], treasuryShares: 0, treasuryCostYuan: 0, cancelledShares: 0,
    totalBoughtShares: 0, convertedShares: 83333, esop2: null,
    newHolderDiv: { payableYuan: 5000, paidYuan: 3000, owedNotedYuan: 0,
      entries: [{ day: 300, kind: '计提', amountYuan: 8000, balanceAfterYuan: 8000,
        holders: [{ key: 'bondholder', label: '可转债转股股东', pct: 0.83, shares: 83333, amountYuan: 8000 }],
        note: '旧计提' }] },
    log: [], lastDay: 214, lastTickDay: 214, seq: 1 };`);
  expect(ev(g, 'capopsRestore()')).toBe(true);
  const ov = J(g, 'capopsOverview()');
  // 旧应付/已付不动，税前累计按应付+已付补，代扣零，不追溯扣税
  expect(ov.newHolderDiv).toMatchObject({ payableYuan: 5000, paidYuan: 3000,
    grossAccruedYuan: 8000, taxWithheldYuan: 0, taxPayableYuan: 0 });
  expect(ov.newHolderDiv.entries[0]).toMatchObject({ grossYuan: 8000, taxYuan: 0, netYuan: 8000 });
  // 关系账还没建时按入账分展示，只读不落键
  expect(ov.holderRel).toMatchObject({ hasNewHolder: true, score: 60, level: '中立' });
  expect(ev(g, 'GAME.state.capops.holderRel')).toBeNull();
  // 新分红按税后计提，关系账懒建
  const r = J(g, `capTransfer('dividend', 100000000, { approved: true, profitC: 200000000 })`);
  expect(r.newHolderDividend).toMatchObject({ grossYuan: 8264, taxYuan: 1653, netYuan: 6611 });
  const ov2 = J(g, 'capopsOverview()');
  expect(ov2.newHolderDiv.payableYuan).toBe(5000 + 6611);
  expect(ov2.newHolderDiv.grossAccruedYuan).toBe(8000 + 8264);
  expect(ov2.newHolderDiv.taxWithheldYuan).toBe(1653);
  expect(ov2.holderRel.score).toBe(60);
  // 沟通照常办
  const act = J(g, `GAME.mut.capops.holderRelationAction('briefing')`);
  expect(act).toMatchObject({ ok: true, costYuan: 30000, scoreAfter: 66 });
});
