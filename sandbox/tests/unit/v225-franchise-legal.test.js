/* v2.25 加盟深度背调接法务审批链：
 * 下单先送法务合规中心审批（法务核材料 1 天，批下来才扣 ¥12,000 下单，驳回零扣费），
 * 报告到了经法务复核（1 天）批过结论才生效，复核驳回报告不采纳、细查费不退；
 * 审批/查证/复核期间可面谈披露、不可签约；不深调直接签约仍可绕开。
 * 桩注入方式同 v223-franchise.test.js。 */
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
const legalHtml = (g) => ev(g, `(function(){ var el = { innerHTML: '', querySelector: function(){ return null; }, querySelectorAll: function(){ return []; } }; franchiseLegalHome(el, null, null); return el.innerHTML; })()`);
const candOf = (g, id) => ev(g, `franchiseState().candidates.find(c => c.id === '${id}')`);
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
/* 基础背调 + 送审，返回送审结果 */
function submitDeep(g, id) {
  expect(ev(g, `GAME.mut.franchise.checkCandidate('${id}', 1)`).ok).toBe(true);
  const r = ev(g, `GAME.mut.franchise.checkCandidate('${id}', 2)`);
  expect(r.ok).toBe(true);
  return r;
}

test('送审：零扣费、真生成法务合同审批单、当天批不了、审批中不可签可面谈、两边界面可见进度', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  const cash0 = ev(g, 'GAME_CASH');
  const day0 = ev(g, 'GAME.state.time.day');
  const r = submitDeep(g, cand.id);
  expect(r.stage).toBe('法务审批中');
  expect(r.readyDay).toBe(day0 + 1);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 2000); // 只扣了基础背调 ¥2,000，送审本身零扣费
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '深度背调费').length`)).toBe(0);
  // 审批单：合同审批 / 法务合规中心 / ¥12,000 / 法务发起本级回避 / 当前审批人 CEO
  const a = ev(g, `APPR.find(x => x.id === ${r.approvalId})`);
  expect(a.type).toBe('合同审批');
  expect(a.dept).toBe('法务合规中心');
  expect(a.amount).toBe(12000);
  expect(a.title).toContain(cand.name);
  expect(a.levels[0].role).toBe('法务总监');
  expect(a.levels[0].status).toBe('done');
  expect(a.levels.find(l => l.status === 'current').role).toBe('CEO');
  // 法务核材料没到日子，老板也批不了，且零副作用
  const early = ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`);
  expect(early.ok).toBe(false); expect(early.reason).toContain('法务还在核');
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 2000);
  expect(candOf(g, cand.id).deepState).toBe('法务审批中');
  // 审批中不可签约、不可婉拒，面谈照常；重复送审拦截
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(sign.ok).toBe(false); expect(sign.reason).toContain('法务合规中心等批');
  expect(ev(g, `GAME.mut.franchise.rejectCandidate('${cand.id}')`).ok).toBe(false);
  expect(ev(g, `GAME.mut.franchise.interview('${cand.id}')`).ok).toBe(true);
  expect(ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 2)`).ok).toBe(false);
  // 加盟界面看进度，法务工作台看待审单与批/驳按钮，只读口一致
  expect(html(g)).toContain('在法务合规中心等批');
  const lh = legalHtml(g);
  expect(lh).toContain('等着批的加盟细查单');
  expect(lh).toContain(cand.name);
  expect(lh).toContain('批了，请第三方细查');
  expect(lh).toContain('驳回，不查了（不扣钱）');
  const pend = ev(g, 'GAME.sel.franchiseDeepPending()');
  expect(pend.length).toBe(1);
  expect(pend[0].kind).toBe('下单审批');
  expect(pend[0].amount).toBe(12000);
}, 30000);

test('次日批下单：真扣 ¥12,000 进查证中，审批单已批准，重复批拦截不重复扣', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  const r = submitDeep(g, cand.id);
  adv(g, 1);
  const cash0 = ev(g, 'GAME_CASH');
  const day0 = ev(g, 'GAME.state.time.day');
  const ok = ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`);
  expect(ok.ok).toBe(true);
  expect(ok.dueDay).toBe(day0 + 5);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 12000);
  expect(candOf(g, cand.id).deepState).toBe('查证中');
  expect(ev(g, `APPR.find(x => x.id === ${r.approvalId}).status`)).toBe('已批准');
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '深度背调费').length`)).toBe(1);
  expect(legalHtml(g)).toContain('第三方细查中');
  const again = ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`);
  expect(again.ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 12000);
}, 30000);

test('驳回下单：零扣费零流水，可重新申请；另一人驳回后不查直接签约照常（绕开路保留）', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  setCand(g, cand.id, { funds: 3000000 });
  submitDeep(g, cand.id);
  const cash0 = ev(g, 'GAME_CASH');
  const ledgerLen = ev(g, 'franchiseState().ledger.length');
  // 不等核材料日子，老板随时可驳
  const rej = ev(g, `GAME.mut.franchise.deepReject('${cand.id}')`);
  expect(rej.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'franchiseState().ledger.length')).toBe(ledgerLen);
  const c = candOf(g, cand.id);
  expect(c.deepState).toBe('');
  expect(c.deepNote).toContain('驳回');
  expect(html(g)).toContain('没下单、没扣钱');
  // 重新申请照常送审
  const again = ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 2)`);
  expect(again.ok).toBe(true);
  expect(candOf(g, cand.id).deepState).toBe('法务审批中');
  // 第二位：送审被驳后不查直接签，正常加盟费/保证金、无深调结论
  const cand2 = ev(g, 'franchiseState().candidates')[1];
  setCand(g, cand2.id, { funds: 3000000 });
  submitDeep(g, cand2.id);
  expect(ev(g, `GAME.mut.franchise.deepReject('${cand2.id}')`).ok).toBe(true);
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand2.id}')`);
  expect(sign.ok).toBe(true);
  expect(sign.partner.fee).toBe(200000);
  expect(sign.partner.deposit).toBe(150000);
  expect(sign.partner.deepVerdict).toBe('');
}, 30000);

test('在审批中心直接批/驳也落地：批后到日子自动下单扣费，驳后零扣费解开', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  const r = submitDeep(g, cand.id);
  const cash0 = ev(g, 'GAME_CASH');
  // 当天就在审批中心批了：法务材料没核完，不立即下单；次日日推进自动下单
  ev(g, `apprAct(${r.approvalId}, 'approve', '同意')`);
  expect(candOf(g, cand.id).deepState).toBe('法务审批中');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  adv(g, 1);
  expect(candOf(g, cand.id).deepState).toBe('查证中');
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 12000);
  // 第二位在审批中心驳回，推进一天后状态解开、零扣费
  const cand2 = ev(g, 'franchiseState().candidates')[1];
  const r2 = submitDeep(g, cand2.id);
  ev(g, `apprAct(${r2.approvalId}, 'reject', '先不查')`);
  adv(g, 1);
  expect(candOf(g, cand2.id).deepState).toBe('');
  expect(candOf(g, cand2.id).deepNote).toContain('驳回');
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 12000 - 2000); // 第二位只扣基础背调，驳回零扣细查费
}, 30000);

test('报告复核：报告到结论未生效、不可签、界面不露结论；复核次日批过才生效并挂钩保证金', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  setCand(g, cand.id, { funds: 3000000, exp: 80, discipline: 80, hidden: { honesty: 20, riskAppetite: 90 } });
  submitDeep(g, cand.id);
  adv(g, 1);
  expect(ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`).ok).toBe(true);
  adv(g, 5);
  const c = candOf(g, cand.id);
  expect(c.deepState).toBe('待法务复核');
  expect(c.checked).toBe(1);
  expect(c.deepReport.verdict).toBe('高风险');
  // 复核单已生成（金额 0），加盟界面不露结论，签约被拦
  const ra = ev(g, `APPR.find(x => x.id === ${c.deepReviewApprId})`);
  expect(ra.type).toBe('合同审批');
  expect(ra.dept).toBe('法务合规中心');
  expect(ra.amount).toBe(0);
  expect(html(g)).toContain('法务正在复核');
  expect(html(g)).not.toContain('第三方细查结论');
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(sign.ok).toBe(false); expect(sign.reason).toContain('法务还没复核完');
  // 法务工作台能看到结论与复核按钮；当天批不了
  const lh = legalHtml(g);
  expect(lh).toContain('细查报告复核');
  expect(lh).toContain('高风险');
  expect(lh).toContain('复核通过，结论生效');
  const early = ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`);
  expect(early.ok).toBe(false); expect(early.reason).toContain('法务正在复核');
  // 次日批过：结论生效，签约保证金加收 50%
  adv(g, 1);
  const ok = ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`);
  expect(ok.ok).toBe(true);
  expect(candOf(g, cand.id).deepState).toBe('已出报告');
  expect(candOf(g, cand.id).checked).toBe(2);
  expect(html(g)).toContain('第三方细查结论');
  const sign2 = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(sign2.ok).toBe(true);
  expect(sign2.partner.deposit).toBe(225000);
  expect(sign2.partner.deepVerdict).toBe('高风险');
}, 30000);

test('复核驳回：报告不采纳、细查费不退、回到未深调，可不查直接签按正常条件', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  setCand(g, cand.id, { funds: 3000000, exp: 80, discipline: 80, hidden: { honesty: 20, riskAppetite: 90 } });
  submitDeep(g, cand.id);
  adv(g, 1);
  const cash0 = ev(g, 'GAME_CASH');
  expect(ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`).ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 12000);
  adv(g, 5);
  expect(candOf(g, cand.id).deepState).toBe('待法务复核');
  const rej = ev(g, `GAME.mut.franchise.deepReject('${cand.id}')`);
  expect(rej.ok).toBe(true);
  const c = candOf(g, cand.id);
  expect(c.deepState).toBe('');
  expect(c.deepReport).toBe(null);
  expect(c.checked).toBe(1);
  expect(c.deepNote).toContain('不采纳');
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 12000); // 已付第三方，不退
  // 不查直接签：高风险结论不生效，正常保证金
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(sign.ok).toBe(true);
  expect(sign.partner.deposit).toBe(150000);
  expect(sign.partner.deepVerdict).toBe('');
}, 30000);

test('批下单时现金不够：留在审批中零扣费，补齐现金再批只扣一次', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  submitDeep(g, cand.id);
  adv(g, 1);
  ev(g, 'GAME_CASH = 5000');
  const fail = ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`);
  expect(fail.ok).toBe(false);
  expect(fail.reason).toContain('现金不够');
  expect(ev(g, 'GAME_CASH')).toBe(5000);
  expect(candOf(g, cand.id).deepState).toBe('法务审批中');
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '深度背调费').length`)).toBe(0);
  ev(g, 'GAME_CASH = 100000');
  const ok = ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`);
  expect(ok.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(100000 - 12000);
  expect(candOf(g, cand.id).deepState).toBe('查证中');
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '深度背调费').length`)).toBe(1);
}, 30000);

test('法务工作台按钮真实可点 + 总部法务页委托渲染待审单', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  submitDeep(g, cand.id);
  adv(g, 1);
  // 总部 renderMod 的 franchiseLegal 分支委托到 franchiseLegalHome
  const viaHq = ev(g, `(function(){ var el = { innerHTML: '', querySelector: function(){ return null; }, querySelectorAll: function(){ return []; } };
    renderMod(el, DEPTS.find(function(d){ return d.id === 'law'; }), { t: '特许合同与备案', sp: 'franchiseLegal' });
    return el.innerHTML; })()`);
  expect(viaHq).toContain('等着批的加盟细查单');
  expect(viaHq).toContain('批了，请第三方细查');
  // 捕获批按钮的点击处理并真实点击
  ev(g, `(function(){
    var btn = { getAttribute: function(){ return '${cand.id}'; }, addEventListener: function(evName, fn){ globalThis.__deepOkClick = fn; } };
    var el = { innerHTML: '', querySelector: function(){ return null; },
      querySelectorAll: function(sel){ return sel.indexOf('deep-ok') >= 0 ? [btn] : []; } };
    globalThis.__legalEl = el;
    franchiseLegalHome(el, null, null);
  })()`);
  const cash0 = ev(g, 'GAME_CASH');
  ev(g, '__deepOkClick()');
  expect(candOf(g, cand.id).deepState).toBe('查证中');
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 12000);
  expect(ev(g, '__legalEl.innerHTML')).toContain('第三方细查中');
}, 30000);

test('旧档兼容：已出报告结论直接生效不补复核；查证中旧档报告到走复核', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  setCand(g, cand.id, { funds: 3000000 });
  // 模拟 v2.23 旧档：报告已出、无复核字段
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${cand.id}');
    c.checked = 2; c.deepState = '已出报告';
    c.deepReport = { day: 200, verdict: '谨慎', verifiedFunds: 2500000, fundsRatio: 0.83, depositExtra: 37500, feeDiscount: 0, advice: '保证金加收', text: '第三方细查结论「谨慎」' };
    delete c.deepApprId; delete c.deepReviewApprId; delete c.deepReviewReadyDay; delete c.deepNote; })()`);
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(sign.ok).toBe(true);
  expect(sign.partner.deposit).toBe(187500);
  expect(sign.partner.deepVerdict).toBe('谨慎');
  // 查证中旧档：到期出报告后进待法务复核，不直接生效
  const cand2 = ev(g, 'franchiseState().candidates')[1];
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${cand2.id}');
    c.checked = 1; c.deepState = '查证中'; c.deepDueDay = GAME.state.time.day + 2; })()`);
  adv(g, 2);
  expect(candOf(g, cand2.id).deepState).toBe('待法务复核');
  expect(candOf(g, cand2.id).checked).toBe(1);
}, 30000);

test('快进不卡死：审批中心批后快进 10 天，报告已到待复核且可批生效', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  const r = submitDeep(g, cand.id);
  ev(g, `apprAct(${r.approvalId}, 'approve', '同意')`);
  adv(g, 10);
  const c = candOf(g, cand.id);
  expect(c.deepState).toBe('待法务复核');
  expect(ev(g, 'GAME.state.time.day')).toBeGreaterThanOrEqual(c.deepReviewReadyDay);
  const ok = ev(g, `GAME.mut.franchise.deepApprove('${cand.id}')`);
  expect(ok.ok).toBe(true);
  expect(candOf(g, cand.id).deepState).toBe('已出报告');
  expect(candOf(g, cand.id).checked).toBe(2);
}, 30000);
