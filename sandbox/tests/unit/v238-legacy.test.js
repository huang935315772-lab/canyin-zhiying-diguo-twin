/* twin v2.38 · 遗留收尾：家族持股分红单独走账 / 银行收紧接进报价与额度 /
 * 消费者偏好细到单品类业态 / 决策历史续挂（裁员、收购、组织变革）。
 * 默认开局数字不变：家族持股 0、无收紧事件、无偏好事件时与从前一致。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
function load(g, rel) {
  runInContext(fs.readFileSync(path.join(SB, rel), 'utf8'), g, { filename: rel });
}
function fresh(cash = 5000000) {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  load(g, 'history/history.js');
  load(g, 'world/events.js');
  ev(g, `gDay = 300; GAME.state.time.day = 300; GAME.state.money.cash = ${cash};`);
  return g;
}

test('家族分红单独走账：没设信托进家族账户，不进个人、不混应付，流水单独可见', () => {
  const g = fresh();
  ev(g, `capState(); capState().equityStruct.founderPct = 68; capState().equityStruct.familyPct = 10;
    fdrState(true);`);
  const bankBefore = ev(g, 'capState().accounts.founder.bankC');
  const r = J(g, "capTransfer('dividend', 10000000, { approved: true, profitC: 100000000 })");
  expect(r.ok).toBe(true);
  expect(r.founderGrossC).toBe(6800000);
  expect(r.familyGrossC).toBe(1000000); // 总额 10 万 × 家族 10%
  expect(r.familyTaxC).toBe(200000); // 个税 20% 同口径代扣
  expect(r.familyNetC).toBe(800000);
  expect(r.familyToTrust).toBe(false);
  expect(r.othersPayableC).toBe(2200000); // 其余股东 22%，家族那份不再混进来
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bankBefore + r.founderNetC);
  expect(ev(g, 'capState().accounts.family.bankC')).toBe(800000);
  expect(ev(g, 'capState().accounts.family.divTotalC')).toBe(800000);
  expect(ev(g, 'capState().payablesC')).toBe(2200000);
  expect(ev(g, 'capState().taxPayableC')).toBe(r.taxC + 200000);
  const famLedger = J(g, "capState().ledger.filter(e => e.acct === 'familyBank')");
  expect(famLedger).toHaveLength(1);
  expect(famLedger[0].kind).toBe('家族分红');
  expect(famLedger[0].deltaC).toBe(800000);
  expect(famLedger[0].note).toContain('家族持股');
  // 创始人页流水单独一条，金额 0（没进个人账户）
  const fl = J(g, "GAME.state.founderLife.ledger.filter(e => e.kind === 'family-dividend')");
  expect(fl).toHaveLength(1);
  expect(fl[0].amountC).toBe(0);
  expect(fl[0].note).toContain('家族账户');
  // 传承总览单独可见
  const ov = J(g, 'fdrLifeOverview()');
  expect(ov.familyDiv.accountYuan).toBe(8000);
  expect(ov.familyDiv.totalYuan).toBe(8000);
  expect(ov.familyPct).toBe(10);
});

test('家族分红进信托：设了信托直接进信托受保护，累计单独记', () => {
  const g = fresh();
  ev(g, `capState(); capState().equityStruct.founderPct = 68; capState().equityStruct.familyPct = 10;`);
  const setup = J(g, 'fdr2SetupTrust(500000)');
  expect(setup.ok).toBe(true);
  const trustBefore = ev(g, 'GAME.state.founderLife.legacy.trust.balanceC');
  const r = J(g, "capTransfer('dividend', 10000000, { approved: true, profitC: 100000000 })");
  expect(r.familyToTrust).toBe(true);
  expect(r.familyNetC).toBe(800000);
  expect(ev(g, 'GAME.state.founderLife.legacy.trust.balanceC')).toBe(trustBefore + 800000);
  expect(ev(g, 'GAME.state.founderLife.legacy.trust.divInC')).toBe(800000);
  expect(ev(g, 'capState().accounts.family.bankC')).toBe(0);
  const famLedger = J(g, "capState().ledger.filter(e => e.acct === 'familyTrust')");
  expect(famLedger).toHaveLength(1);
  expect(famLedger[0].note).toContain('进家族信托');
  const ov = J(g, 'fdrLifeOverview()');
  expect(ov.trust.divInYuan).toBe(8000);
  expect(ov.familyDiv.trustInYuan).toBe(8000);
  expect(ov.familyDiv.totalYuan).toBe(8000);
  // 传承页文案单独露出来，只写游戏世界的事
  load(g, 'founder/founder-ui.js');
  g.__B = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
  ev(g, "_fdrTabLegacy(__B, 'legacy')");
  expect(g.__B.innerHTML).toContain('家族分红累计到账');
  expect(g.__B.innerHTML).toContain('家族分红进信托累计');
  expect(g.__B.innerHTML).toContain('单独走账');
});

test('默认不变：家族持股为 0 时分红与从前一致，无家族流水', () => {
  const g = fresh();
  const r = J(g, "capTransfer('dividend', 10000000, { approved: true, profitC: 100000000 })");
  expect(r.founderGrossC).toBe(7800000);
  expect(r.familyGrossC).toBe(0);
  expect(r.othersPayableC).toBe(2200000);
  expect(ev(g, 'capState().accounts.family.bankC')).toBe(0);
  expect(J(g, "capState().ledger.filter(e => e.acct === 'familyBank' || e.acct === 'familyTrust')")).toEqual([]);
  // 旧档缺字段自愈：删掉家族账户与 familyPct 再读
  ev(g, 'delete capState().accounts.family; delete capState().equityStruct.familyPct;');
  expect(ev(g, 'capState().accounts.family.bankC')).toBe(0);
  expect(ev(g, 'capState().equityStruct.familyPct')).toBe(0);
});

test('银行收紧接进报价与额度：发酵后利率上浮、额度打折，过去即恢复', () => {
  const g = fresh();
  ev(g, 'gDay = 310; GAME.state.time.day = 310;');
  const baseQuote = J(g, "bankRefreshQuotes(310, true)['icbc']");
  const baseLine = J(g, "bankCreditLine('icbc')");
  expect(baseQuote.tightenBp).toBeUndefined();
  expect(baseLine.tightenActive).toBe(false);
  expect(J(g, 'bankTighteningPenalty()').active).toBe(false);

  const e = J(g, "wevSpawn('bank', { day: 300, severity: 2 })").event;
  expect(e.kind).toBe('bank');
  const pen = J(g, 'wevLoanPenalty()');
  expect(pen.rateAddBp).toBe(100);
  expect(pen.limitMul).toBe(0.7);
  // 同日报价缓存也要跟上收紧，不等明天
  const q = J(g, "bankQuotes()['icbc']");
  expect(q.tightenBp).toBe(100);
  expect(q.tightenLimitMul).toBe(0.7);
  expect(q.loanOp - baseQuote.loanOp).toBeCloseTo(0.01, 6);
  expect(q.loanCredit - baseQuote.loanCredit).toBeCloseTo(0.01, 6);
  expect(q.loanMortgage - baseQuote.loanMortgage).toBeCloseTo(0.01, 6);
  expect(q.loanAcq - baseQuote.loanAcq).toBeCloseTo(0.01, 6);
  expect(q.quotaLabel).toBe('额度偏紧');
  expect(ev(g, "bankLoanQuote('icbc', 'op')")).toBe(q.loanOp);
  const line = J(g, "bankCreditLine('icbc')");
  expect(line.tightenActive).toBe(true);
  expect(line.line).toBe(Math.round(baseLine.line * 0.7));
  expect(line.left).toBeLessThan(baseLine.left);
  // 银行页行情露出来
  const html = ev(g, 'bankFinanceMarketHtml(bankReport())');
  expect(html).toContain('银行正收紧贷款');
  expect(html).toContain('可借额度打 7 折');

  // 事件过去：报价与额度恢复平常
  ev(g, 'GAME.state.worldEvents.active = [];');
  const q2 = J(g, "bankQuotes()['icbc']");
  expect(q2.tightenBp).toBeUndefined();
  expect(q2.loanOp).toBe(baseQuote.loanOp);
  expect(J(g, "bankCreditLine('icbc')").line).toBe(baseLine.line);
});

test('消费者偏好细到单品类：只牵连同业态店，其他店不动，全店按占比摊', () => {
  const g = fresh();
  const kinds = ['粉面', '快餐', '米线', '茶饮', '烧烤', '面馆', '烘焙', '酒馆'];
  ev(g, `GAME.state.stores.list = ${JSON.stringify(kinds.map((k, i) => ({
    name: '店' + i, city: '广州', district: '天河', kind: k, health: 80,
  })))}; GAME.state.stores.total = 68;`);
  const e = J(g, "wevSpawn('preference', { day: 300, severity: 2, category: '烘焙' })").event;
  expect(e.category).toBe('烘焙');
  expect(e.categoryShare).toBeCloseTo(1 / 8, 6);
  expect(e.detail).toContain('其他业态的店');
  ev(g, 'gDay = 310; GAME.state.time.day = 310;');
  expect(J(g, "wevFactors({ kind: '烘焙' })").traffic).toBe(0.93);
  expect(J(g, "wevFactors({ kind: '快餐' })").traffic).toBe(1);
  expect(J(g, "wevFactors({ kind: '茶饮' })").traffic).toBe(1);
  expect(J(g, 'wevFactors()').traffic).toBe(0.991); // 1 - 7% × 1/8
  const ov = J(g, 'wevOverview()');
  expect(ov.active[0].impactText).toContain('烘焙店');
  expect(ov.active[0].impactText).toContain('其他业态的店不受影响');
  // 跟进新品类也只救这类店
  const r = J(g, `wevRespond('${e.id}', 'follow-trend')`);
  expect(r.ok).toBe(true);
  expect(J(g, "wevFactors({ kind: '烘焙' })").traffic).toBe(1.01);
  expect(J(g, "wevFactors({ kind: '快餐' })").traffic).toBe(1);
});

test('偏好旧档自愈：旧品类归到相近业态，占比补齐', () => {
  const g = fresh();
  ev(g, `GAME.state.worldEvents = { seq: 1, history: [], lastTickDay: 300,
    cooldowns: { ingredient: 999999, rival: 999999, manager: 999999, mall: 999999, bank: 999999, preference: 999999, district: 999999 },
    ledger: [], active: [{ id: 'wev-old', kind: 'preference', category: '火锅', startDay: 300, severity: 2 }] };
    gDay = 310; GAME.state.time.day = 310;`);
  const ov = J(g, 'wevOverview()');
  expect(ov.active[0].category).toBe('酒馆');
  expect(ov.active[0].categoryShare).toBeGreaterThan(0);
  expect(J(g, "wevFactors({ kind: '酒馆' })").traffic).toBeLessThan(1);
  expect(J(g, "wevFactors({ kind: '烘焙' })").traffic).toBe(1);
  ev(g, 'wevTick(310)');
  expect(ev(g, 'GAME.state.worldEvents.active[0].category')).toBe('酒馆');
  expect(typeof ev(g, 'GAME.state.worldEvents.active[0].categoryShare')).toBe('number');
});

test('决策历史续挂：组织合并/拆分/汇报线、裁员各记一笔，主动离职不算裁员', () => {
  const g = createGame();
  load(g, 'history/history.js');
  put(g, 'setTabs', () => {});
  put(g, 'portraitImg', () => '');
  ev(g, 'seedTalent(); GAME.state.money.cash = 5000000; gDay = 300;');

  const rep = J(g, "orgSetReport('cs', 'board')");
  expect(rep.ok).toBe(true);
  const split = J(g, "orgSplit('mkt', '会员运营中心', ['会员运营', '内容运营'])");
  expect(split.ok).toBe(true);
  const merge = J(g, "orgMerge('cs', 'ops')");
  expect(merge.ok).toBe(true);

  // 裁员：辞退记、主动离职不记
  ev(g, `var __a = EMP.find(e => e.level !== '总监'); __aName = __a.name; empLeave(__a, '因舞弊查实被辞退');`);
  ev(g, `var __b = EMP.find(e => e.level !== '总监'); empLeave(__b, '主动离职');`);

  const ds = J(g, 'histDecisions(20)');
  const org = ds.filter(d => d.kind === '组织');
  expect(org.some(d => d.title.includes('改向董事会汇报') && d.amountYuan === -rep.cost)).toBe(true);
  expect(org.some(d => d.title.includes('拆出「会员运营中心」') && d.amountYuan === -split.cost)).toBe(true);
  expect(org.some(d => d.title.includes('并入') && d.amountYuan === -merge.cost)).toBe(true);
  const lay = ds.filter(d => d.kind === '裁员');
  expect(lay).toHaveLength(1);
  expect(lay[0].title).toContain(ev(g, '__aName'));
  expect(lay[0].day).toBe(300);
  expect(lay[0].date).toContain('年');
  expect(lay[0].detail).toContain('辞退');
});

test('决策历史续挂：收购签约与交割、私人团队辞退各记一笔', () => {
  const g = fresh(60000000);
  load(g, 'acquire/acquire.js');
  ev(g, `acqState();
    acqState().market.push({ id: 'ACQV238', kind: 'indie-single', name: '巷口小馆', city: '广州', zone: '客村',
      stores: [{ zone: '客村', city: '广州', kind: '快餐', area: 120, seats: 50, staff: 10, rentC: 3000000 }],
      storeCount: 1, reason: 'loss-exit', listedDay: 300, expireDay: 390, askC: 200000000, issues: [] });
    acqState().deals.push({ id: 'deal-v238', targetRef: 'ACQV238', stage: '已接受',
      priceC: 200000000, terms: {}, ledger: [] });`);
  const sign = J(g, "acqSignDeal('deal-v238', { payPlan: 'full' })");
  expect(sign.ok).toBe(true);
  ev(g, `acqFinishClosing(acqState(), acqDealById('deal-v238'),
    acqState().market.find(t => t.id === 'ACQV238'), '换牌并店');`);
  // 私人团队辞退
  expect(J(g, "fdr2HireTeam('driver', 'normal')").ok).toBe(true);
  const fire = J(g, "fdr2FireTeam('driver')");
  expect(fire.ok).toBe(true);

  const ds = J(g, 'histDecisions(20)');
  const acq = ds.filter(d => d.kind === '收购');
  expect(acq.some(d => d.title.includes('签约收购巷口小馆')
    && d.amountYuan === -Math.round(sign.depositC / 100))).toBe(true);
  expect(acq.some(d => d.title.includes('收购巷口小馆交割完成')
    && d.amountYuan === -2000000 && d.detail.includes('换牌并店'))).toBe(true);
  const lay = ds.filter(d => d.kind === '裁员');
  expect(lay.some(d => d.title.includes('辞退私人团队司机')
    && d.amountYuan === -fire.compYuan)).toBe(true);
});
