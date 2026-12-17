/* v2.23 加盟深度背调：第三方细查 ¥12,000 / 5 天 / 结论挂钩签约与开店后表现。
 * v2.25 起下单先经法务审批（核材料 1 天）、报告经法务复核（1 天）才生效，
 * 本文件流程已按新链更新，法务链本身的用例见 v225-franchise-legal.test.js。
 * 桩注入方式同 v219-franchise.test.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'franchise', 'franchise.js'), 'utf8');
function newGame() {
  const g = createGame();
  runInContext(SRC, g, { filename: 'franchise.js' });
  ev(g, `
    __covered = ['广州'];
    GAME.sel.kitchenCoverage = function (x) {
      var city = (typeof x === 'string') ? x : (x && x.city) || null;
      if (!city && typeof x === 'number') { var s = GAME.sel.storeById(x); city = s && s.city; }
      return (city && __covered.indexOf(city) >= 0) ? { id: 'K-GZ', city: city } : null;
    };
    GAME.sel.brandRep = function (seg) { return { office: 72, student: 68, family: 70, tourist: 66 }[seg] || 70; };
    GAME.sel.creditTaxGrade = function () { return 'B'; };
    GAME.sel.creditTier = function () { return 0; };
    GAME_CASH = 5000000;
  `);
  return g;
}
const adv = (g, n) => { for (let i = 0; i < n; i++) ev(g, 'GAME.mut.time.advanceDays(1)'); };
const html = (g) => ev(g, `(function(){ var el = { innerHTML: '', querySelector: function(){ return null; }, querySelectorAll: function(){ return []; } }; franchiseCenterHome(el, null, null); return el.innerHTML; })()`);
const candOf = (g, id) => ev(g, `franchiseState().candidates.find(c => c.id === '${id}')`);
/* 开放 + 招商 + 备案完成，返回第一位候选人（属性由各用例定格） */
function readyCandidate(g) {
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
  ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  adv(g, 15);
  return ev(g, 'franchiseState().candidates')[0];
}
function setCand(g, id, patch) {
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${id}'); Object.assign(c, ${JSON.stringify(patch)}); })()`);
}
/* 基础背调 + 送法务审批（1 天）+ 批下单 + 等满 5 天报告 + 法务复核（1 天）批过，返回生效报告 */
function deepReport(g, id) {
  expect(ev(g, `GAME.mut.franchise.checkCandidate('${id}', 1)`).ok).toBe(true);
  expect(ev(g, `GAME.mut.franchise.checkCandidate('${id}', 2)`).ok).toBe(true);
  adv(g, 1);
  expect(ev(g, `GAME.mut.franchise.deepApprove('${id}')`).ok).toBe(true);
  adv(g, 5);
  expect(candOf(g, id).deepState).toBe('待法务复核');
  adv(g, 1);
  expect(ev(g, `GAME.mut.franchise.deepApprove('${id}')`).ok).toBe(true);
  expect(candOf(g, id).deepState).toBe('已出报告');
  return candOf(g, id).deepReport;
}

test('深调流程：须先基础背调、法务审批后真扣 ¥12,000、5 天出报告、法务复核后结论生效、期间不可签约、重复深调拦截不扣钱', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  // 没做基础背调不能直接深调，且零扣钱
  const cash0 = ev(g, 'GAME_CASH');
  const early = ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 2)`);
  expect(early.ok).toBe(false); expect(early.reason).toContain('基础核验');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  // 基础背调后行内出现深调入口
  expect(ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 1)`).ok).toBe(true);
  expect(html(g)).toContain('请第三方细查');
  expect(html(g)).toContain('min-height:44px');
  // 发起深调：先送法务审批、还没扣钱；法务核材料 1 天后批下单才扣 12000
  const day0 = ev(g, 'GAME.state.time.day');
  const cash1 = ev(g, 'GAME_CASH');
  const start = ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 2)`);
  expect(start.ok).toBe(true);
  expect(start.stage).toBe('法务审批中');
  expect(start.readyDay).toBe(day0 + 1);
  expect(ev(g, 'GAME_CASH')).toBe(cash1);
  expect(candOf(g, cand.id).deepState).toBe('法务审批中');
  expect(html(g)).toContain('在法务合规中心等批');
  adv(g, 1);
  const appr = ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`);
  expect(appr.ok).toBe(true);
  expect(appr.dueDay).toBe(day0 + 1 + 5);
  expect(ev(g, 'GAME_CASH')).toBe(cash1 - 12000);
  expect(candOf(g, cand.id).deepState).toBe('查证中');
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '深度背调费').length`)).toBe(1);
  // 查证中：签约被拦（等报告），面谈照常；重复发起被拦不扣钱
  const signEarly = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(signEarly.ok).toBe(false); expect(signEarly.reason).toContain('细查报告还没到');
  expect(ev(g, `GAME.mut.franchise.interview('${cand.id}')`).ok).toBe(true);
  const again = ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 2)`);
  expect(again.ok).toBe(false); expect(again.reason).toContain('正在细查');
  expect(ev(g, 'GAME_CASH')).toBe(cash1 - 12000);
  expect(html(g)).toContain('第三方细查中');
  // 4 天还没报告，第 5 天报告到、送法务复核；复核 1 天后批过结论才生效
  adv(g, 4);
  expect(candOf(g, cand.id).deepState).toBe('查证中');
  adv(g, 1);
  expect(candOf(g, cand.id).deepState).toBe('待法务复核');
  expect(candOf(g, cand.id).checked).toBe(1);
  expect(html(g)).toContain('法务正在复核');
  expect(html(g)).not.toContain('第三方细查结论');
  adv(g, 1);
  expect(ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`).ok).toBe(true);
  const done = candOf(g, cand.id);
  expect(done.deepState).toBe('已出报告');
  expect(done.checked).toBe(2);
  expect(['优质', '稳健', '谨慎', '高风险']).toContain(done.deepReport.verdict);
  expect(done.deepReport.text).toContain(done.deepReport.verdict);
  expect(html(g)).toContain('第三方细查结论');
  expect(html(g)).toContain('婉拒他');
  // 出报告后重复深调拦截、零扣钱
  const cash2 = ev(g, 'GAME_CASH');
  const repeat = ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 2)`);
  expect(repeat.ok).toBe(false); expect(repeat.reason).toContain('已经出了');
  expect(ev(g, 'GAME_CASH')).toBe(cash2);
}, 30000);

test('报告种子确定性：同一候选人跨局结论与核实资金一致，只露区间不露隐藏真值', () => {
  const reports = [];
  for (let i = 0; i < 2; i++) {
    const g = newGame();
    const cand = readyCandidate(g);
    setCand(g, cand.id, { funds: 2000000, exp: 60, discipline: 70, hidden: { honesty: 42, riskAppetite: 66 } });
    reports.push(deepReport(g, cand.id));
  }
  expect(reports[0].verdict).toBe(reports[1].verdict);
  expect(reports[0].verifiedFunds).toBe(reports[1].verifiedFunds);
  expect(reports[0].text).toBe(reports[1].text);
  // honesty 42 → 谨慎档；核实资金打折但报告不出现隐藏属性真值
  expect(reports[0].verdict).toBe('谨慎');
  expect(reports[0].verifiedFunds).toBeLessThan(2000000);
  expect(reports[0].text).not.toContain('42');
  expect(reports[0].depositExtra).toBe(37500); // 广州保证金 150000 × 25%
}, 30000);

test('高风险后果链：保证金加收 50% 真进专户、开店后表现打折、月结拖欠记欠款、巡店更严；也可婉拒', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  setCand(g, cand.id, { funds: 3000000, exp: 80, discipline: 80, hidden: { honesty: 20, riskAppetite: 90 } });
  const rep = deepReport(g, cand.id);
  expect(rep.verdict).toBe('高风险');
  expect(rep.depositExtra).toBe(75000);
  expect(rep.text).toContain('被执行');
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(sign.ok).toBe(true);
  expect(sign.partner.fee).toBe(200000);
  expect(sign.partner.deposit).toBe(225000);
  expect(sign.partner.deepVerdict).toBe('高风险');
  expect(ev(g, `franchiseState().deposits['${sign.partner.id}']`)).toBe(225000);
  // abilityK = 基础 (0.75 + 160/200×0.5 = 1.15) × 0.90 ≈ 1.035 → 1.03（浮点取整）
  expect(sign.partner.abilityK).toBe(1.03);
  expect(sign.partner.abilityK).toBeLessThan(1.15);
  // 开业后月结：24 个月内必有拖欠月份，拖欠记欠款、实收+拖欠=应缴
  const pid = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  expect(os.ok).toBe(true);
  let lateMonths = 0;
  for (let m = 0; m < 24; m++) {
    const r = ev(g, `GAME.mut.franchise.settleMonth(${203001 + m})`);
    const row = r.rows.find(x => x.storeId === os.store.id);
    expect(row.paid + row.arrears).toBe(row.royalty + row.supply);
    if (row.arrears > 0) lateMonths++;
  }
  expect(lateMonths).toBeGreaterThan(0);
  expect(ev(g, `franchiseState().stores[0].arrears`)).toBeGreaterThan(0);
  // 巡店：同一天同一店，高风险结论比无结论低 8 分
  const sHigh = ev(g, `GAME.mut.franchise.inspect('${os.store.id}')`).score;
  ev(g, `franchiseState().partners[0].deepVerdict = ''`);
  const sBase = ev(g, `GAME.mut.franchise.inspect('${os.store.id}')`).score;
  expect(sBase - sHigh).toBe(8);
  // 婉拒另一位高风险候选人
  const cand2 = ev(g, 'franchiseState().candidates')[1];
  setCand(g, cand2.id, { funds: 3000000, hidden: { honesty: 15, riskAppetite: 85 } });
  expect(deepReport(g, cand2.id).verdict).toBe('高风险');
  expect(ev(g, `GAME.mut.franchise.rejectCandidate('${cand2.id}')`).ok).toBe(true);
  expect(candOf(g, cand2.id).state).toBe('已淘汰');
  expect(ev(g, `GAME.mut.franchise.signContract('${cand2.id}')`).ok).toBe(false);
}, 30000);

test('优质后果链：加盟费九折真少收、保证金不加收；资金严重夸大者按核实数拒签', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  setCand(g, cand.id, { funds: 2000000, exp: 80, discipline: 80, hidden: { honesty: 90, riskAppetite: 50 } });
  const rep = deepReport(g, cand.id);
  expect(rep.verdict).toBe('优质');
  expect(rep.feeDiscount).toBe(20000);
  expect(rep.depositExtra).toBe(0);
  const cash0 = ev(g, 'GAME_CASH');
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(sign.ok).toBe(true);
  expect(sign.partner.fee).toBe(180000);
  expect(sign.partner.deposit).toBe(150000);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 180000 + 150000);
  // 自报 150 万够合格线（132 万），细查核实后不够 → 拒签并说明实际数
  const cand2 = ev(g, 'franchiseState().candidates')[1];
  setCand(g, cand2.id, { funds: 1500000, exp: 60, discipline: 60, hidden: { honesty: 20, riskAppetite: 50 } });
  const rep2 = deepReport(g, cand2.id);
  expect(rep2.verifiedFunds).toBeLessThan(1320000);
  const sign2 = ev(g, `GAME.mut.franchise.signContract('${cand2.id}')`);
  expect(sign2.ok).toBe(false);
  expect(sign2.reason).toContain('实际能投');
}, 30000);

test('现金不足零副作用 + 旧档字段懒补齐', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  expect(ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 1)`).ok).toBe(true);
  ev(g, 'GAME_CASH = 5000');
  const ledgerLen = ev(g, 'franchiseState().ledger.length');
  const r = ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 2)`);
  expect(r.ok).toBe(false); expect(r.reason).toContain('现金不足');
  expect(ev(g, 'GAME_CASH')).toBe(5000);
  expect(candOf(g, cand.id).deepState).toBe('');
  expect(candOf(g, cand.id).deepReport).toBe(null);
  expect(ev(g, 'franchiseState().ledger.length')).toBe(ledgerLen);
  // 旧档：删掉深调字段（含 v2.25 法务链字段）后 franchiseState 懒补齐，不丢候选人
  ev(g, `(function(){ var c = franchiseState().candidates[0]; delete c.deepState; delete c.deepStartDay; delete c.deepDueDay; delete c.deepReport; delete c.deepApprId; delete c.deepApprReadyDay; delete c.deepReviewApprId; delete c.deepReviewReadyDay; delete c.deepNote; })()`);
  const restored = candOf(g, cand.id);
  expect(restored.deepState).toBe('');
  expect(restored.deepDueDay).toBe(0);
  expect(restored.deepReport).toBe(null);
  expect(restored.deepApprId).toBe(null);
  expect(restored.deepReviewReadyDay).toBe(0);
  expect(restored.deepNote).toBe('');
  expect(restored.checked).toBe(1);
}, 30000);
