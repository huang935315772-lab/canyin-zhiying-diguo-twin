/* twin v2.74 · 大事门反拆分 + 董事会门补全：
 * 大额投资/或有承诺拆成几笔小额，近 30 天同类加起来
 * 满大事线也算大事——退居二线拦到创始人面前亲手拍
 * 板，立了董事会要先上会表决（议案金额须盖住同类总
 * 数）。判定/预览只读不记账，真去办放行才记一笔，
 * 被拦没确认不重复记，窗口过期自然不算。收购/分红/
 * 股权变动/大额投资各执行处补齐董事会门；审批单与
 * 董事会议案提交后换类别/改金额一律拦下。没退居、
 * 没立董事会零变化。加载同 v273。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|单一出口|判定口|聚合账/;

function fresh(cashYuan = 20000000) {
  const g = createGameWithNewMods();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  ev(g, `seedTalent(); seedAppr();
    GAME.state.money.cash = ${cashYuan};
    GAME.state.capital = GAME.state.capital || {};
    GAME.state.capital.equityStruct = { founderPct: 78, investorPct: 10, platformPct: 12 };`);
  return g;
}
function boardWithInd(g) {
  ev(g, `GAME.mut.governance.establishBoard();
         GAME.mut.governance.appointIndependent('chen');`);
}
function seedCandidate(g) {
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [],
    relatedWarnings: [], taxHist: [], bonusYears: {}, reputationHit: 0,
    lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满',
            enrolledDay: 100, rotations: [],
            assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null,
        rebalanceHist: [], pilots: [], boardEvals: [],
        familyMeetings: [] } } };`);
  ev(g, `var v = _fdr2Ensure(); v.life.members.forEach(function (m) {
    if (m.id === "child-1") m.ability = 85; });`);
}
function appointBackstage(g) {
  seedCandidate(g);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.effectiveDay};`);
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}
function approveAll(g, id) {
  for (let i = 0; i < 10; i++) {
    if (ev(g, `APPR.find(a => a.id === ${id}).status`) !== '待审批') break;
    ev(g, `apprAct(${id}, 'approve')`);
  }
  return ev(g, `APPR.find(a => a.id === ${id}).status`);
}
function investAppr(g, amount, title) {
  const id = ev(g, `newAppr('重大投资', '财务管理中心', '刘芳', ${amount}, '${title}', '测试').id`);
  expect(approveAll(g, id)).toBe('已批准');
  return id;
}
const windowOf = (g, kind) => J(g, `fdr2MajorSpendWindow('${kind}')`);
const cash = g => ev(g, 'GAME.state.money.cash');

test('拆分两笔聚合拦：第一笔日常放行记账，第二笔加起来满线拦到面前，确认只记一次', () => {
  const g = fresh();
  appointBackstage(g);
  const cash0 = cash(g);

  const id1 = investAppr(g, 300000, '扩冷库一期');
  expect(J(g, `execAppr(${id1})`).ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 300000);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 300000, count: 1, windowDays: 30 });

  // 判定/预览只读：反复看都不记账、不动现金
  for (let i = 0; i < 3; i++) {
    const gate = J(g, `fdr2BackstageMajorGate('invest', 300000, { probe: true })`);
    expect(gate).toMatchObject({ major: true, aggregated: true, founderMustDecide: true,
      windowSumYuan: 300000, totalYuan: 600000 });
    expect(gate.reason).toContain('这阵子同类事已经办了');
    expect(gate.reason).toContain('加起来已满线');
    expect(gate.reason).not.toMatch(ARCH);
    J(g, `fdr2BackstageMajorGate('invest', 300000)`);
    expect(J(g, `governanceMajorExecuteGate('invest', 300000, { probe: true })`)
      .needFounderConfirm).toBe(true);
  }
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 300000, count: 1 });
  expect(cash(g)).toBe(cash0 - 300000);

  // 第二笔真去办：拦下、零副作用，被拦重试不重复记
  const id2 = investAppr(g, 300000, '扩冷库二期');
  const blocked = J(g, `execAppr(${id2})`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.blockedBy).toContain('founder');
  expect(blocked.reason).toContain('加起来已满线');
  expect(J(g, `execAppr(${id2})`).ok).toBe(false);
  expect(cash(g)).toBe(cash0 - 300000);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 300000, count: 1 });
  expect(ev(g, `APPR.find(a => a.id === ${id2}).status`)).toBe('已批准');

  // 亲手确认放行：只记这一次，单子执行完不能再记第二遍
  expect(J(g, `execAppr(${id2}, { founderConfirmed: true })`).ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 600000);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 600000, count: 2 });
  expect(J(g, `execAppr(${id2}, { founderConfirmed: true })`).ok).toBe(false);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 600000, count: 2 });
});

test('或有承诺四类同账聚合：担保与承兑拆开办也加起来算', () => {
  const g = fresh();
  appointBackstage(g);
  expect(ev(g, `governanceMajorExecuteGate('guarantee', 300000)`)).toBeNull();
  expect(windowOf(g, 'contingent')).toMatchObject({ sumYuan: 300000, count: 1 });
  const blocked = J(g, `governanceMajorExecuteGate('acceptance', 300000)`);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.aggregated).toBe(true);
  expect(blocked.reason).toContain('加起来已满线');
  expect(windowOf(g, 'contingent')).toMatchObject({ sumYuan: 300000, count: 1 });
  expect(ev(g, `governanceMajorExecuteGate('framework', 300000, { founderConfirmed: true })`))
    .toBeNull();
  expect(windowOf(g, 'contingent')).toMatchObject({ sumYuan: 600000, count: 2 });
  // 投资与承诺分开算，不串类
  expect(windowOf(g, 'invest').sumYuan).toBe(0);
});

test('窗口过期不拦：29 天内还算，满 30 天掉出窗口', () => {
  const g = fresh();
  appointBackstage(g);
  const id1 = investAppr(g, 300000, '扩冷库一期');
  expect(J(g, `execAppr(${id1})`).ok).toBe(true);
  ev(g, 'GAME.state.time.day += 29;');
  expect(J(g, `fdr2BackstageMajorGate('invest', 300000, { probe: true })`)
    .founderMustDecide).toBe(true);
  ev(g, 'GAME.state.time.day += 1;'); // 第一笔已满 30 天
  const gate = J(g, `fdr2BackstageMajorGate('invest', 300000, { probe: true })`);
  expect(gate).toMatchObject({ major: false, canDelegate: true, aggregated: false });
  const id2 = investAppr(g, 300000, '扩冷库二期');
  expect(J(g, `execAppr(${id2})`).ok).toBe(true);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 300000, count: 1 });
});

test('没退居/没立董事会零变化：不记账、不拦、判定照旧', () => {
  const g = fresh();
  const cash0 = cash(g);
  expect(J(g, `governanceMajorGate('invest', 600000)`))
    .toMatchObject({ allowed: true, required: false });
  expect(J(g, `fdr2BackstageMajorGate('invest', 600000, { probe: true })`))
    .toMatchObject({ major: true, founderMustDecide: false, backstageOn: false });
  expect(ev(g, `governanceMajorExecuteGate('invest', 300000)`)).toBeNull();
  const id = investAppr(g, 300000, '扩冷库');
  expect(J(g, `execAppr(${id})`).ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 300000);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 0, count: 0 });
  expect(ev(g, 'GAME.state.governance')).toBeUndefined();
  const log = ev(g, `GAME.state.founderLife && GAME.state.founderLife.legacy &&
    GAME.state.founderLife.legacy.succession &&
    GAME.state.founderLife.legacy.succession.majorSpendLog`);
  expect(!log || log.length === 0).toBe(true);
});

test('董事会门补全（审批重大投资）：没表决拦、表决通过放行销账、拆分聚合也要上会', () => {
  const g = fresh();
  boardWithInd(g);
  const cash0 = cash(g);

  const id1 = investAppr(g, 600000, '新建中央厨房');
  const blocked = J(g, `execAppr(${id1})`);
  expect(blocked.ok).toBe(false);
  expect(blocked.blockedBy).toContain('board');
  expect(blocked.reason).toContain('须先上董事会表决通过');
  expect(cash(g)).toBe(cash0);

  expect(J(g, `gvPropose('invest', '新建中央厨房', 600000)`).ok).toBe(true);
  expect(J(g, 'gvHoldBoardMeeting()').decided[0].status).toBe('approved');
  expect(J(g, `execAppr(${id1})`).ok).toBe(true);
  // 一事一议：同一份通过不能再办第二笔
  const id2 = investAppr(g, 600000, '再建一座冷库');
  expect(J(g, `execAppr(${id2})`).blockedBy).toContain('board');

  // 拆分聚合（只立董事会、没退居）：300k 放行记账，再 300k 须上会
  const g2 = fresh();
  boardWithInd(g2);
  const a1 = investAppr(g2, 300000, '扩冷库一期');
  expect(J(g2, `execAppr(${a1})`).ok).toBe(true);
  expect(windowOf(g2, 'invest')).toMatchObject({ sumYuan: 300000, count: 1 });
  const a2 = investAppr(g2, 300000, '扩冷库二期');
  const b2 = J(g2, `execAppr(${a2})`);
  expect(b2.ok).toBe(false);
  expect(b2.blockedBy).toContain('board');
  expect(b2.reason).toContain('这阵子同类事已经办了');
  expect(b2.reason).toContain('加起来已满线');
  expect(b2.reason).not.toMatch(ARCH);
  // 议案只盖这一笔不够，须盖住同类总数
  expect(J(g2, `gvPropose('invest', '扩冷库二期', 300000)`).ok).toBe(true);
  J(g2, 'gvHoldBoardMeeting()');
  expect(J(g2, `execAppr(${a2})`).ok).toBe(false);
  expect(J(g2, `gvPropose('invest', '扩冷库两期合计', 600000)`).ok).toBe(true);
  J(g2, 'gvHoldBoardMeeting()');
  expect(J(g2, `execAppr(${a2})`).ok).toBe(true);
  expect(windowOf(g2, 'invest')).toMatchObject({ sumYuan: 600000, count: 2 });
});

test('董事会门补全点：各执行处大额投资/分红/股权没表决都拦，表决后放行', () => {
  const points = [
    // [文件, 执行门调用, 议案类别]
    [null, `_expandFounderGate(600000)`, 'invest'],
    ['digital.js', `_dgFounderGate('invest', 600000, null, '这批设备')`, 'invest'],
    ['csr.js', `_csrFounderGate('invest', 600000, null, '这批改造')`, 'invest'],
    ['summit.js', `_smFounderGate('invest', 600000, null, '追加投入')`, 'invest'],
    ['groupfin.js', `_gfFounderGate('invest', 600000, null, '往子公司下拨')`, 'invest'],
    ['scfinance.js', `_scfFounderGate('dividend', 600000, null, '这笔分红')`, 'dividend'],
    ['capops.js', `_coFounderGate('equity', 600000)`, 'equity'],
    ['capops.js', `_coFounderGate('dividend', 600000)`, 'dividend'],
    [null, `_capFounderGate('invest', 600000)`, 'invest'],
    ['franchise/franchise.js', `_frFounderGate('invest', 600000, null, '加盟商大会')`, 'invest'],
    ['brands/brands.js', `_brandFounderGate('invest', 600000, null, '批这笔钱')`, 'invest'],
    ['kitchen/kitchen.js', `_kitchenFounderGate('invest', 600000, null, '买冷藏车')`, 'invest'],
    ['storeops/property.js', `_propFounderGate('invest', 600000, null, '买下铺子')`, 'invest'],
  ];
  for (const [file, call, kind] of points) {
    const g = fresh();
    if (file) load(g, file);
    boardWithInd(g);
    const blocked = J(g, call);
    expect(blocked, call).not.toBeNull();
    expect(blocked.blockedBy, call).toContain('board');
    expect(J(g, `gvPropose('${kind}', '上会事项', 600000)`).ok, call).toBe(true);
    expect(J(g, 'gvHoldBoardMeeting()').decided[0].status, call).toBe('approved');
    expect(ev(g, call), call).toBeNull();
    // 通过记录已销账，再办一笔又得上会
    expect(J(g, call).blockedBy, call).toContain('board');
  }
});

test('换类别被拦：审批单换类别/改金额、资本通道换样、董事会议案换类别都不认', () => {
  const g = fresh();
  const cash0 = cash(g);
  const id = ev(g, `newAppr('重大投资', '财务管理中心', '刘芳', 600000, '新建中央厨房', '测试').id`);
  ev(g, `APPR.find(a => a.id === ${id}).type = '采购申请';`);
  const catBlock = J(g, `apprAct(${id}, 'approve')`);
  expect(catBlock.ok).toBe(false);
  expect(catBlock.blockedBy).toContain('category');
  expect(catBlock.reason).toContain('类别提交后不能换');
  expect(ev(g, `APPR.find(a => a.id === ${id}).status`)).toBe('待审批');
  ev(g, `APPR.find(a => a.id === ${id}).type = '重大投资';`);
  expect(approveAll(g, id)).toBe('已批准');
  ev(g, `APPR.find(a => a.id === ${id}).amount = 100;`);
  const amtBlock = J(g, `execAppr(${id})`);
  expect(amtBlock.ok).toBe(false);
  expect(amtBlock.blockedBy).toContain('category');
  expect(amtBlock.reason).toContain('金额改了须重新提交');
  expect(cash(g)).toBe(cash0);
  ev(g, `APPR.find(a => a.id === ${id}).amount = 600000;`);
  expect(J(g, `execAppr(${id})`).ok).toBe(true);

  // 资本通道提交时是分红、执行时换成内部调拨：拦
  const id2 = investAppr(g, 600000, '公司分红');
  ev(g, `var a2 = APPR.find(a => a.id === ${id2});
    a2.capitalChannelId = 'CH-TEST';
    a2.capitalChannelKind = 'dividend';
    a2.capitalChannelAmountYuan = 600000;
    capState().pendingChannels.push({ id: 'CH-TEST', kind: 'internal',
      amountC: 60000000, status: '已批准' });`);
  const chanBlock = J(g, `execAppr(${id2})`);
  expect(chanBlock.ok).toBe(false);
  expect(chanBlock.blockedBy).toContain('category');
  expect(chanBlock.reason).toContain('换了样');

  // 董事会议案通过后换类别/改金额：通过记录不认
  const g2 = fresh();
  boardWithInd(g2);
  expect(J(g2, `gvPropose('invest', '新建中央厨房', 600000)`).ok).toBe(true);
  J(g2, 'gvHoldBoardMeeting()');
  expect(J(g2, `governanceMajorGate('invest', 600000)`).allowed).toBe(true);
  ev(g2, `GAME.state.governance.proposals[0].kind = 'dividend';`);
  expect(J(g2, `governanceMajorGate('dividend', 600000)`).allowed).toBe(false);
  ev(g2, `GAME.state.governance.proposals[0].kind = 'invest';
          GAME.state.governance.proposals[0].amount = 900000;`);
  expect(J(g2, `governanceMajorGate('invest', 600000)`).allowed).toBe(false);
});

test('旧档懒补齐与防串档：写坏/将来的聚合账不认，从眼下起记', () => {
  const g = fresh();
  appointBackstage(g);
  const today = ev(g, 'GAME.state.time.day');
  ev(g, `GAME.state.founderLife.legacy.succession.majorSpendLog = [
    { day: ${today + 10}, kind: 'invest', amountYuan: 400000 },
    { day: ${today}, kind: 'party', amountYuan: 400000 },
    { day: ${today}, kind: 'invest', amountYuan: -5 },
    { day: ${today - 40}, kind: 'invest', amountYuan: 400000 },
    '坏账', null ];`);
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 0, count: 0 });
  expect(J(g, `fdr2BackstageMajorGate('invest', 300000, { probe: true })`)
    .canDelegate).toBe(true);
  expect(ev(g, `governanceMajorExecuteGate('invest', 100000)`)).toBeNull();
  expect(windowOf(g, 'invest')).toMatchObject({ sumYuan: 100000, count: 1 });
  expect(ev(g, 'GAME.state.founderLife.legacy.succession.majorSpendLog.length')).toBe(1);
  // 清单自检不受聚合账影响（只核单笔口径）
  expect(J(g, 'fdr2MajorMattersSelfCheck()').ok).toBe(true);
});
