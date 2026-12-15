/* twin v2.51 · 重大事项接线（A 组逻辑接线）。
 * governanceMajorGate/consumeMajor 接到执行处：
 *  - 收购交割 acqChooseIntegMode（议案金额 = 成交价）；
 *  - 分红 _capExecDividend（金额 = 分红总额）；
 *  - 股权变动：注资 _capExecInject、期权池 capEsopSetupPool、
 *    卖股权 fdrSellEquity、转家族 fdr2TransferFamilyEquity。
 * 没立董事会一律放行零变化；立了须有已通过未用过 90 天内议案，
 * 一事一议销账；拦截零副作用（不扣钱不改状态），说法用游戏世界
 * 的话（先上董事会表决），不出现架构术语。 */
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

function newGame() {
  const g = createGameWithNewMods();
  load(g, 'governance.js');
  load(g, 'acquire/acquire.js');
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  ev(g, `GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '快餐', area: 120, seats: 60, health: 88, revenue: 9000, profit: 900, rating: 4.6, mgr: '马俊杰', staff: 12, status: '营业中' }
    ];
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.money.cash = 60000000;
    capState(); acqState();`);
  return g;
}
function board(g) {
  const r = J(g, 'GAME.mut.governance.establishBoard()');
  expect(r.ok).toBe(true);
  return r;
}
/* 提议案并开会表决通过（金额占现金比例小，三席赞成） */
function passProposal(g, kind, title, amount) {
  const p = J(g, `GAME.mut.governance.propose('${kind}', '${title}', ${amount})`);
  expect(p.ok).toBe(true);
  const m = J(g, 'GAME.mut.governance.holdMeeting()');
  expect(m.ok).toBe(true);
  const decided = m.decided.find(x => x.id === p.proposal.id);
  expect(decided.status).toBe('approved');
  return p.proposal.id;
}
function proposal(g, id) {
  return J(g, `GAME.state.governance.proposals.filter(function (p) { return p.id === '${id}'; })[0]`);
}
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    eq: GAME.state.capital.equityStruct,
    founderBankC: GAME.state.capital.accounts.founder.bankC,
    payablesC: GAME.state.capital.payablesC,
    stores: GAME.state.stores.list.length })`);
}
/* 已签约待交割的单店收购（成交价 ¥100 万，一次付清） */
function signedDeal(g) {
  ev(g, `acqState().market.push({
      id: 'ACQV251', kind: 'indie-single', name: '测试小馆', city: '广州', zone: '客村',
      stores: [{ zone: '客村', city: '广州', kind: '粤菜', area: 150, seats: 60, openDay: 0, ageDays: 800,
        rentC: 5000000, staff: 12, staffYears: 3, revYrC: 300000000, ebitdaYrC: 30000000 }],
      storeCount: 1, reason: 'loss-exit', listedDay: acqDay(), expireDay: acqDay() + 90,
      askC: 100000000, infoLevel: 'public', seed: 12345,
      trueRevC: 300000000, trueEbitdaC: 30000000, annualRentC: 60000000,
      reportedRevC: 300000000, reportedEbitdaC: 30000000,
      segAffinity: { office: 0.3, student: 0.1, family: 0.4, tourist: 0.2 }, repEst: 60,
      issues: [], ddCount: 0 });
    acqState().deals.push({ id: 'DEALV251', targetRef: 'ACQV251', stage: '已签约',
      priceC: 100000000, depositC: 0, terms: { payPlan: 'once' }, ledger: [] });`);
  return 'DEALV251';
}
const DIV = `capTransfer('dividend', 10000000, { approved: true, profitC: 100000000 })`; // 分红 ¥10 万

test('没立董事会：收购交割/分红/股权变动一律放行，零变化照旧办', () => {
  const g = newGame();
  const dealId = signedDeal(g);
  const close = J(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand')`);
  expect(close.ok).toBe(true);
  expect(ev(g, `acqDealById('${dealId}').stage`)).toBe('已交割');
  expect(J(g, DIV).ok).toBe(true);
  expect(J(g, `capTransfer('inject', 10000000, {})`).ok).toBe(true); // 注资 ¥10 万改持股
  expect(J(g, 'fdrSellEquity(1)').ok).toBe(true);
  expect(J(g, 'fdr2TransferFamilyEquity(1)').ok).toBe(true);
  expect(J(g, 'capEsopSetupPool(5)').ok).toBe(true);
  expect(ev(g, 'GAME.state.governance')).toBeUndefined(); // 没立就不落键
});

test('立了董事会无议案：收购交割拦截零副作用，说法是先上董事会表决', () => {
  const g = newGame();
  const dealId = signedDeal(g);
  board(g);
  const before = snap(g);
  const r = J(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('须先上董事会表决通过');
  expect(r.reason).not.toMatch(/状态机|决策引擎|规则引擎|模型口径|内部模型/);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `acqDealById('${dealId}').stage`)).toBe('已签约');
  expect(ev(g, 'acqState().holdings.length')).toBe(0);
});

test('收购有议案放行并销账：一事一议，用过的议案不能再用', () => {
  const g = newGame();
  const dealId = signedDeal(g);
  board(g);
  const pid = passProposal(g, 'acquire', '收购测试小馆', 1000000);
  const close = J(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand')`);
  expect(close.ok).toBe(true);
  expect(proposal(g, pid).consumedDay).toBe(ev(g, 'GAME.state.time.day'));
  // 同类再交割一笔：旧议案已销账，拦下
  ev(g, `acqState().market.push({ id: 'ACQV252', kind: 'indie-single', name: '第二家小馆', city: '广州', zone: '客村',
      stores: [{ zone: '客村', city: '广州', kind: '粤菜', area: 150, seats: 60, openDay: 0, ageDays: 800,
        rentC: 5000000, staff: 12, staffYears: 3, revYrC: 300000000, ebitdaYrC: 30000000 }],
      storeCount: 1, reason: 'loss-exit', listedDay: acqDay(), expireDay: acqDay() + 90,
      askC: 50000000, infoLevel: 'public', seed: 999,
      trueRevC: 300000000, trueEbitdaC: 30000000, annualRentC: 60000000,
      reportedRevC: 300000000, reportedEbitdaC: 30000000,
      segAffinity: { office: 0.3, student: 0.1, family: 0.4, tourist: 0.2 }, repEst: 60, issues: [], ddCount: 0 });
    acqState().deals.push({ id: 'DEALV252', targetRef: 'ACQV252', stage: '已签约',
      priceC: 50000000, depositC: 0, terms: { payPlan: 'once' }, ledger: [] });`);
  const before = snap(g);
  const r2 = J(g, `GAME.mut.acquire.chooseIntegMode('DEALV252', 'rebrand')`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('须先上董事会表决通过');
  expect(snap(g)).toEqual(before);
});

test('分红：无议案拦截零副作用，有议案放行销账，金额不够覆盖也拦', () => {
  const g = newGame();
  board(g);
  const before = snap(g);
  const r = J(g, DIV);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('分红');
  expect(r.reason).toContain('须先上董事会表决通过');
  expect(snap(g)).toEqual(before);
  // 议案金额 ¥5 万盖不住 ¥10 万分红（开会费已真扣，重新拍快照）
  passProposal(g, 'dividend', '小额分红', 50000);
  const beforeSmall = snap(g);
  expect(J(g, DIV).ok).toBe(false);
  expect(snap(g)).toEqual(beforeSmall);
  // 足额议案放行并销账
  const pid = passProposal(g, 'dividend', '年度分红', 100000);
  expect(J(g, DIV).ok).toBe(true);
  expect(proposal(g, pid).consumedDay).not.toBeNull();
  // 再分一次：议案已用完，拦下
  const before2 = snap(g);
  expect(J(g, DIV).ok).toBe(false);
  expect(snap(g)).toEqual(before2);
});

test('股权变动四处：注资/期权池/卖股权/转家族无议案全拦零副作用', () => {
  const g = newGame();
  board(g);
  const before = snap(g);
  for (const code of [
    `capTransfer('inject', 10000000, {})`,
    'capEsopSetupPool(5)',
    'fdrSellEquity(1)',
    'fdr2TransferFamilyEquity(1)',
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('须先上董事会表决通过');
    expect(snap(g)).toEqual(before);
  }
});

test('股权变动有议案逐件放行销账：一份议案只办一件事', () => {
  const g = newGame();
  board(g);
  // 注资 ¥10 万
  let pid = passProposal(g, 'equity', '创始人注资扩店', 100000);
  expect(J(g, `capTransfer('inject', 10000000, {})`).ok).toBe(true);
  expect(proposal(g, pid).consumedDay).not.toBeNull();
  // 期权池 5%：议案金额按注册资本份额计（注资后注册资本 ¥1,010 万，
  // 5% 约 ¥50.5 万，议案给 ¥60 万盖得住）
  expect(J(g, 'capEsopSetupPool(5)').ok).toBe(false); // 上一份已用完
  pid = passProposal(g, 'equity', '设立股权激励期权池', 600000);
  expect(J(g, 'capEsopSetupPool(5)').ok).toBe(true);
  expect(proposal(g, pid).consumedDay).not.toBeNull();
  // 卖股权 1 个百分点（成交价按估值，议案给足额）
  pid = passProposal(g, 'equity', '转让一小部分股权给早期投资人', 5000000);
  expect(J(g, 'fdrSellEquity(1)').ok).toBe(true);
  expect(proposal(g, pid).consumedDay).not.toBeNull();
  // 转家族 1 个百分点
  pid = passProposal(g, 'equity', '转一小部分股权到家族名下', 5000000);
  expect(J(g, 'fdr2TransferFamilyEquity(1)').ok).toBe(true);
  expect(proposal(g, pid).consumedDay).not.toBeNull();
});

test('过期议案不放行：通过后超过 90 天再执行被拦，零副作用', () => {
  const g = newGame();
  board(g);
  const pid = passProposal(g, 'dividend', '年度分红', 100000);
  expect(proposal(g, pid).validUntilDay).toBe(ev(g, 'GAME.state.time.day') + 90);
  ev(g, 'GAME.state.time.day += 91;');
  const before = snap(g);
  const r = J(g, DIV);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('须先上董事会表决通过');
  expect(snap(g)).toEqual(before);
  expect(proposal(g, pid).consumedDay).toBeNull();
});

test('交割失败不销账：钱不够交割失败后议案留着，补钱后还能用', () => {
  const g = newGame();
  const dealId = signedDeal(g);
  board(g);
  const pid = passProposal(g, 'acquire', '收购测试小馆', 1000000);
  ev(g, 'GAME.state.money.cash = 100000;'); // 交割款 ¥100 万付不出
  const r = J(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand')`);
  expect(r.ok).toBe(false);
  expect(proposal(g, pid).consumedDay).toBeNull();
  ev(g, 'GAME.state.money.cash = 60000000;');
  expect(J(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand')`).ok).toBe(true);
  expect(proposal(g, pid).consumedDay).not.toBeNull();
});
