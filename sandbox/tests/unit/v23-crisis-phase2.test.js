/* v2.3 危机二期（代码开发组）：声明反噬 / 信用落账 / 股价冲击 / 抹黑反制。
 * 依据：sandbox/CRISIS-DESIGN.md §5.2/§6/§7.1/§7.2/§7.3/§8/§13/§15/§16。
 * 加载：newmods-harness（credit + bank + rivals + customers + capital + finance
 * 十文件）再加 crisis.js；抹黑触发在 newGame 里先关掉（smearDailyChance = 0），
 * 只在触发用例里恢复设计值，避免其他用例被随机抹黑苗头干扰。
 * 口碑接线口径同 v22：冲击唯一走 addImpulse，宽容垫由 customers 域在落账时打折。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CRISIS_SRC = fs.readFileSync(path.join(SB, 'crisis', 'crisis.js'), 'utf8');
function newGame(day) {
  const g = createGameWithNewMods();
  runInContext(CRISIS_SRC, g, { filename: 'crisis.js' });
  ev(g, 'GAME_CASH = 20000000');
  ev(g, 'CRISIS_PARAMS.smearDailyChance = 0'); // 关抹黑触发，除非用例单独开
  if (day > 214) ev(g, 'GAME.mut.time.advanceDays(' + (day - 214) + ')');
  ev(g, `GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;`);
  return g;
}
const adv = (g, n) => ev(g, 'GAME.mut.time.advanceDays(' + n + ')');
/* 食安 L2 成案（同 v22：day 251 苗头 → 256 苗头到期自然成案） */
function openFoodCase(g) {
  ev(g, 'GAME.mut.stores.setHealth(1, 30)');
  adv(g, 1);
  const omen = ev(g, 'crisisState().omens.find(o => !o.resolved && o.kind === "食安")');
  expect(omen).toBeTruthy();
  adv(g, 5); // 256：苗头到期成案 2 级
  const c = ev(g, 'crisisState().active.find(x => x.state === "进行中")');
  expect(c && c.level).toBe(2);
  return c.id;
}
/* 抹黑 L2 成案（定性由测试固定，验证"生成时已定性、查证只是揭晓"） */
function openSmearCase(g, brandId, spend, smearReal) {
  ev(g, `GAME.mut.crisis.raiseOmen('抹黑', { storeId: 1, sub: '水军假差评', rivalBrandId: '${brandId}', rivalSpend: ${spend} })`);
  const omen = ev(g, `crisisState().omens.find(o => !o.resolved && o.kind === '抹黑')`);
  expect(omen).toBeTruthy();
  ev(g, `crisisState().omens.find(o => o.id === '${omen.id}').smearReal = ${smearReal}; crisisState().omens.find(o => o.id === '${omen.id}').smearClues = crisisSmearClues(${smearReal});`);
  const c = ev(g, `GAME.mut.crisis.openCase('${omen.id}')`);
  expect(c).toBeTruthy();
  expect(c.level).toBe(2);
  return c.id;
}
/* ================= 1 · 声明反噬 ================= */

test('声明反噬：声明在先、结论证实有问题，热度 +20、已落冲击加倍（封顶内）', () => {
  const g = newGame(250);
  const id = openFoodCase(g); // 256 L2
  ev(g, `GAME.mut.crisis.act('${id}', 'statement')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'investigation')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`); // 达标压回 L1 观察，L2 冲击落账
  let c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.level).toBe(1);
  const heat0 = c.heat;
  // L2 冲击落账值（宽容垫后）：−4 × (1 − 0.38 × 0.5) = −3.24，读结案小结的实测值
  expect(ev(g, `GAME.sel.crisisOutcome('${id}').impulse.family`)).toBeCloseTo(-3.24, 2);
  adv(g, 2); // 258：结论出
  c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.findingReady).toBe(true);
  expect(c.backlash).toBe(true);
  expect(c.heat).toBe(heat0 + 20);
  expect(ev(g, `GAME.sel.crisisOutcome('${id}').impulse.family`)).toBeCloseTo(-6.48, 2); // 加倍：−8 × 0.81
  expect(ev(g, `crisisState().log.some(l => l.text.indexOf('声明与查明的事实对不上') >= 0)`)).toBe(true);
  expect(ev(g, `CRISIS.detailHTML('${id}')`)).toContain('声明和查出来的情况对不上');
});

test('声明反噬：没发过声明，结论出也不反噬', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'investigation')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'verify')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`); // L2 组合：赔偿 + 查证
  const c0 = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c0.level).toBe(1);
  const heat0 = c0.heat;
  adv(g, 2); // 258：结论出
  const c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.findingReady).toBe(true);
  expect(c.backlash).toBe(false);
  expect(c.heat).toBe(heat0);
  expect(ev(g, `GAME.sel.crisisOutcome('${id}').impulse.family`)).toBeCloseTo(-3.24, 2); // 未加倍
});

test('声明反噬：结论出之后才发的声明不反噬（声明是知情后发的）', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'investigation')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'verify')`); // 达标压回 L1
  adv(g, 2); // 258：结论出（此前无声明）
  let c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.findingReady).toBe(true);
  expect(c.backlash).toBe(false);
  ev(g, `GAME.mut.crisis.act('${id}', 'statement')`); // 结论出之后才声明
  c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.backlash).toBe(false);
});

/* ================= 2 · credit.record 落账 ================= */

test('信用落账：4 级结案调 credit.addPublic 落一笔公共记录，只落一次', () => {
  const g = newGame(250);
  const id = openFoodCase(g); // 256 L2
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`);
  adv(g, 2); // 258 升 3 级
  adv(g, 1); // 259 升 4 级
  ev(g, `GAME.mut.crisis.act('${id}', 'regulatorComm')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'rectify')`);
  const c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.state).toBe('已结案');
  expect(c.creditFiled).toBe(true);
  // v2.5 改调 addPublic 双写：ledger 条目的 ref 改指公共记录 id（CP…），按 c.creditRef 查；
  // kind 按 CREDIT 稿 §5.1 统一为「食品安全处罚」，等级「严重」（公示期 180 天）。
  const pub = ev(g, `GAME.state.credit.public.find(p => p.id === '${c.creditRef}')`);
  expect(pub).toBeTruthy();
  expect(pub.kind).toBe('食品安全处罚');
  expect(pub.level).toBe('严重');
  expect(pub.status).toBe('公示中');
  expect(pub.publicUntil).toBe(c.closedDay + 180);
  const recs = ev(g, `GAME.state.credit.ledger.filter(e => e.cat === '公共' && e.ref === '${c.creditRef}')`);
  expect(recs.length).toBe(1);
  expect(recs[0].kind).toBe('食品安全处罚');
  expect(recs[0].amount).toBe(c.fineAmount);
  expect(recs[0].level).toBe('严重');
  expect(ev(g, `crisisState().log.some(l => l.text.indexOf('处罚已记入信用记录') >= 0)`)).toBe(true);
  // 3 级平息不落账
  const g2 = newGame(250);
  const id2 = openFoodCase(g2);
  ev(g2, `GAME.mut.crisis.act('${id2}', 'statement')`);
  ev(g2, `GAME.mut.crisis.act('${id2}', 'investigation')`);
  ev(g2, `GAME.mut.crisis.act('${id2}', 'compensate')`);
  adv(g2, 3); // 观察期满平息
  const c2 = ev(g2, `crisisState().active.find(x => x.id === '${id2}')`);
  expect(c2.state).toBe('已平息');
  expect(ev(g2, `GAME.state.credit.ledger.filter(e => e.cat === '公共' && e.ref === '${id2}').length`)).toBe(0);
});

/* ================= 3 · 股价冲击 ================= */

test('股价冲击：已上市时 3 级 −4%、4 级再追加 −9%，每级只一次', () => {
  const g = newGame(250);
  put(g, '__capCalls', []);
  ev(g, `GAME.sel.capState = function () { return { ipo: { code: 'XWJ' } }; };
    GAME.mut.capital = { marketEvent: function (caseId, pct, opts) { __capCalls.push([caseId, pct, opts && opts.level]); return true; } };`);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`);
  adv(g, 2); // 258 升 3 级
  let calls = ev(g, '__capCalls');
  expect(calls.length).toBe(1);
  expect(calls[0][0]).toBe(id);
  expect(calls[0][1]).toBeCloseTo(-0.04, 10);
  expect(calls[0][2]).toBe(3);
  adv(g, 1); // 259 升 4 级
  calls = ev(g, '__capCalls');
  expect(calls.length).toBe(2);
  expect(calls[1][1]).toBeCloseTo(-0.09, 10);
  expect(calls[1][2]).toBe(4);
  const c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.shareShockApplied).toBe(true);
  expect(c.shareShock.l3).toBeCloseTo(-0.04, 10);
  expect(c.shareShock.l4).toBeCloseTo(-0.09, 10);
  expect(ev(g, `crisisState().log.some(l => l.text.indexOf('股价受冲击 -4%') >= 0)`)).toBe(true);
});

test('股价冲击：已上市但资本口未接，占位记档、不硬造股价', () => {
  const g = newGame(250);
  ev(g, `GAME.sel.capState = function () { return { ipo: { code: 'XWJ' } }; };`);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`);
  adv(g, 2); // 258 升 3 级
  const c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.shareShock.l3).toBeCloseTo(-0.04, 10);
  expect(c.shareShockPending).toBe(true);
  expect(c.shareShockApplied).toBe(false);
});

test('股价冲击：未上市不产生股价', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`);
  adv(g, 2); // 258 升 3 级
  const c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.level).toBe(3);
  expect(c.shareShock && c.shareShock.l3).toBeUndefined();
});

/* ================= 3 · 未上市咬合：估值报告 / 银行报价 ================= */

test('估值咬合：报告「风险提示」列入进行中重大危机，无危机时不出此段', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`);
  adv(g, 2); // 258 升 3 级
  ev(g, `var __rep = { id: 'VAL-TEST', dateLabel: '第 258 天', periodLabel: '测试期', synth: {}, bridge: null, wacc: {}, dcfBase: { ok: false }, comps: { ok: false }, compTx: { ok: false }, scenarios: { pess: { dcf: { ok: false }, scenario: { name: '悲观', gBp: 0 }, waccBp: 0 }, base: { dcf: { ok: false }, scenario: { name: '基准', gBp: 0 }, waccBp: 0 }, opt: { dcf: { ok: false }, scenario: { name: '乐观', gBp: 0 }, waccBp: 0 } }, assumptions: [], integrity: [], limitations: [], adjustments: [] };`);
  const html = ev(g, 'valReportHTML(__rep)');
  expect(html).toContain('风险提示');
  expect(html).toContain('天河城店');
  expect(html).toContain('正在处理中');
  // 无危机时不出此段
  const g2 = newGame(250);
  ev(g2, `var __rep = { id: 'VAL-TEST', dateLabel: '第 250 天', periodLabel: '测试期', synth: {}, bridge: null, wacc: {}, dcfBase: { ok: false }, comps: { ok: false }, compTx: { ok: false }, scenarios: { pess: { dcf: { ok: false }, scenario: { name: '悲观', gBp: 0 }, waccBp: 0 }, base: { dcf: { ok: false }, scenario: { name: '基准', gBp: 0 }, waccBp: 0 }, opt: { dcf: { ok: false }, scenario: { name: '乐观', gBp: 0 }, waccBp: 0 } }, assumptions: [], integrity: [], limitations: [], adjustments: [] };`);
  expect(ev(g2, 'valReportHTML(__rep)')).not.toContain('风险提示');
  // 读口本身：进行中重大危机 1 条，2 级案不入清单
  expect(ev(g, `GAME.sel.crisisMajorRecent(180).length`)).toBe(1);
  expect(ev(g2, `GAME.sel.crisisMajorRecent(180).length`)).toBe(0);
});

test('银行咬合：重大危机进行中新增借款报价 +50bp，平息即解除，抵押贷不动', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`);
  adv(g, 2); // 258 升 3 级
  const q1 = ev(g, `bankRefreshQuotes(GAME.state.time.day, true)['icbc']`);
  expect(q1.crisisBp).toBe(50);
  ev(g, `GAME.mut.crisis.close('${id}', '已平息')`);
  const q2 = ev(g, `bankRefreshQuotes(GAME.state.time.day, true)['icbc']`);
  expect(q2.crisisBp).toBeUndefined();
  expect(q1.loanCredit - q2.loanCredit).toBeCloseTo(0.005, 6);
  expect(q1.loanOp - q2.loanOp).toBeCloseTo(0.005, 6);
  expect(q1.loanMortgage).toBe(q2.loanMortgage);
});

/* ================= 4 · 抹黑触发 ================= */

test('抹黑触发：对手花钱发起，苗头带定性字段、对手 cash 经写口扣减', () => {
  const g = newGame(250);
  ev(g, 'CRISIS_PARAMS.smearDailyChance = 0.03'); // 恢复设计值
  let omen = null;
  for (let i = 0; i < 30 && !omen; i++) {
    adv(g, 1);
    omen = ev(g, `crisisState().omens.find(o => !o.resolved && o.kind === '抹黑')`);
  }
  expect(omen).toBeTruthy();
  expect(omen.rivalBrandId).toBeTruthy();
  expect(omen.rivalSpend).toBeGreaterThanOrEqual(20000);
  expect(omen.rivalSpend).toBeLessThanOrEqual(50000);
  expect(typeof omen.smearReal).toBe('boolean');
  expect(omen.smearClues).toBeTruthy();
  expect(omen.storeId).toBe(1); // 目标为营收最高的店
  const log = ev(g, `RIVALS.state().log.filter(l => l.kind === 'smear' && l.brandId === '${omen.rivalBrandId}')`);
  expect(log.length).toBeGreaterThanOrEqual(1);
  expect(log[0].text).toContain('雇水军抹黑');
  expect(log[0].text).toContain('¥' + omen.rivalSpend.toLocaleString());
  // 触发写口本身：账上不够不执行，够则实扣
  const cash0 = ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng').cash`);
  expect(ev(g, `GAME.mut.rivals.externalSpend('weixiansheng', ${cash0 + 100000}, 'smear', 'test')`)).toBe(false);
  expect(ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng').cash`)).toBe(cash0);
  expect(ev(g, `GAME.mut.rivals.externalSpend('weixiansheng', 30000, 'smear', 'test')`)).toBe(true);
  expect(ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng').cash`)).toBe(cash0 - 30000);
});

/* ================= 4 · 查证种子确定性 ================= */

test('查证种子确定性：同一存档同一苗头结论一致，读档后不变，核查揭晓与定性一致', () => {
  const g1 = newGame(250);
  const g2 = newGame(250);
  const mk = (g) => ev(g, `GAME.mut.crisis.raiseOmen('抹黑', { storeId: 1, sub: '水军假差评', rivalBrandId: 'weixiansheng', rivalSpend: 30000 }); crisisState().omens.find(o => !o.resolved && o.kind === '抹黑').smearReal`);
  expect(mk(g1)).toBe(mk(g2)); // 同号苗头同结论
  const g = g1;
  const before = ev(g, `crisisState().omens.find(o => !o.resolved && o.kind === '抹黑').smearReal`);
  ev(g, `GAME.state.crisis = JSON.parse(JSON.stringify(GAME.state.crisis)); crisisState();`);
  const after = ev(g, `crisisState().omens.find(o => !o.resolved && o.kind === '抹黑').smearReal`);
  expect(after).toBe(before);
  const omen = ev(g, `crisisState().omens.find(o => !o.resolved && o.kind === '抹黑')`);
  const c = ev(g, `GAME.mut.crisis.openCase('${omen.id}')`);
  expect(c).toBeTruthy();
  ev(g, `GAME.mut.crisis.act('${c.id}', 'verify')`);
  const cc = ev(g, `crisisState().active.find(x => x.id === '${c.id}')`);
  expect(cc.verifiedSmear).toBe(before); // 核查揭晓 = 生成时定性
  expect(ev(g, `GAME.mut.crisis.act('${c.id}', 'verify')`).ok).toBe(false); // 只核查一次
});

/* ================= 4 · 反制链全流程（属实） ================= */

test('抹黑反制：核查属实 → 固定证据 → 律师函 → 下架 → 索赔到账、对手 cash 扣减、压力减半', () => {
  const g = newGame(250);
  const id = openSmearCase(g, 'weixiansheng', 30000, true);
  // 链顺序守卫：未核查不给链上动作
  expect(ev(g, `GAME.mut.crisis.act('${id}', 'notarize')`).ok).toBe(false);
  expect(ev(g, `GAME.mut.crisis.act('${id}', 'counterClaim')`).ok).toBe(false);
  // 核查属实
  let r = ev(g, `GAME.mut.crisis.act('${id}', 'verify')`);
  expect(r.ok).toBe(true);
  let c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.verifiedSmear).toBe(true);
  expect(c.verifyDone).toBe(true);
  // 固定证据 ¥0.5 万
  const cash0 = ev(g, 'GAME.state.money.cash');
  r = ev(g, `GAME.mut.crisis.act('${id}', 'notarize')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 5000);
  expect(ev(g, `GAME.mut.crisis.act('${id}', 'notarize')`).ok).toBe(false); // 只固定一次
  // 律师函
  r = ev(g, `GAME.mut.crisis.act('${id}', 'lawyerLetter')`);
  expect(r.ok).toBe(true);
  // 下架：热度 −40
  const heatBefore = ev(g, `crisisState().active.find(x => x.id === '${id}').heat`);
  r = ev(g, `GAME.mut.crisis.act('${id}', 'takedown')`);
  expect(r.ok).toBe(true);
  const heatAfter = ev(g, `crisisState().active.find(x => x.id === '${id}').heat`);
  expect(heatAfter).toBe(Math.max(0, heatBefore - 40));
  // 索赔：金额 1.5–2 倍，对手 cash 实扣、玩家实收
  const partBefore = ev(g, `RIVALS.state().pressure[1].parts.find(p => p.brandId === 'weixiansheng').factor`);
  const overallBefore = ev(g, `GAME.sel.rivalPressure(1)`);
  const rivalCash0 = ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng').cash`);
  const playerCash0 = ev(g, 'GAME.state.money.cash');
  r = ev(g, `GAME.mut.crisis.act('${id}', 'counterClaim')`);
  expect(r.ok).toBe(true);
  c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.claimDone).toBe(true);
  expect(c.claimAmount).toBeGreaterThanOrEqual(45000); // 30000 × 1.5
  expect(c.claimAmount).toBeLessThanOrEqual(60000);    // 30000 × 2
  expect(ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng').cash`)).toBe(rivalCash0 - c.claimAmount);
  expect(ev(g, 'GAME.state.money.cash')).toBe(playerCash0 + c.claimAmount);
  // mut 口同款：counterClaim 走同一结算（已索赔过返回 false）
  expect(ev(g, `GAME.mut.crisis.counterClaim('${id}')`)).toBe(false);
  // 对手反噬：压力减半 14 天（走竞争域压力重算）
  const brand = ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng')`);
  const day = ev(g, 'GAME.state.time.day');
  expect(brand.backlashUntil).toBe(day + 14);
  const partAfter = ev(g, `RIVALS.state().pressure[1].parts.find(p => p.brandId === 'weixiansheng').factor`);
  expect(partAfter).toBeCloseTo(1 - (1 - partBefore) * 0.5, 10);
  expect(ev(g, `GAME.sel.rivalPressure(1)`)).toBeGreaterThan(overallBefore); // 总系数向 1 靠拢（压力变小）
  // 详情页有链进度，索赔只一次
  expect(ev(g, `CRISIS.detailHTML('${id}')`)).toContain('已向对手索赔');
  expect(ev(g, `GAME.mut.crisis.act('${id}', 'counterClaim')`).ok).toBe(false);
});

test('抹黑反制：对手账上不够时按实扣，玩家实收多少是多少', () => {
  const g = newGame(250);
  const id = openSmearCase(g, 'weixiansheng', 30000, true);
  ev(g, `GAME.mut.crisis.act('${id}', 'verify')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'notarize')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'lawyerLetter')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'takedown')`);
  ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng').cash = 10000;`);
  const playerCash0 = ev(g, 'GAME.state.money.cash');
  const r = ev(g, `GAME.mut.crisis.act('${id}', 'counterClaim')`);
  expect(r.ok).toBe(true);
  const c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.claimAmount).toBe(10000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(playerCash0 + 10000);
  expect(ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng').cash`)).toBe(0);
});

test('抹黑反制：核查证实是真差评，反制链关闭、转常规处置、热度照涨', () => {
  const g = newGame(250);
  const id = openSmearCase(g, 'weixiansheng', 30000, false);
  let r = ev(g, `GAME.mut.crisis.act('${id}', 'verify')`);
  expect(r.ok).toBe(true);
  let c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.verifiedSmear).toBe(false);
  expect(c.verifyFailed).toBe(true);
  expect(ev(g, `GAME.mut.crisis.act('${id}', 'notarize')`).ok).toBe(false);
  expect(ev(g, `GAME.mut.crisis.act('${id}', 'counterClaim')`).ok).toBe(false);
  expect(ev(g, `CRISIS.detailHTML('${id}')`)).toContain('不是水军');
  // 热度照涨：次日无处置，热度 +4，案子仍在常规处置中
  const heat0 = c.heat;
  adv(g, 1);
  c = ev(g, `crisisState().active.find(x => x.id === '${id}')`);
  expect(c.heat).toBe(heat0 + 4);
  expect(c.state).toBe('进行中');
});

test('抹黑苗头：真差评清投诉可消解，水军清投诉压不住', () => {
  const g = newGame(250);
  ev(g, `GAME.mut.crisis.raiseOmen('抹黑', { storeId: 1, sub: '水军假差评', rivalBrandId: 'weixiansheng', rivalSpend: 30000 })`);
  let omen = ev(g, `crisisState().omens.find(o => !o.resolved && o.kind === '抹黑')`);
  ev(g, `crisisState().omens.find(o => o.id === '${omen.id}').smearReal = false;`);
  let r = ev(g, `GAME.mut.crisis.act('${omen.id}', 'backlogClear')`);
  expect(r.ok).toBe(true);
  expect(r.resolved).toBe('omen');
  // 水军
  const g2 = newGame(250);
  ev(g2, `GAME.mut.crisis.raiseOmen('抹黑', { storeId: 1, sub: '水军假差评', rivalBrandId: 'weixiansheng', rivalSpend: 30000 })`);
  const omen2 = ev(g2, `crisisState().omens.find(o => !o.resolved && o.kind === '抹黑')`);
  ev(g2, `crisisState().omens.find(o => o.id === '${omen2.id}').smearReal = true;`);
  const r2 = ev(g2, `GAME.mut.crisis.act('${omen2.id}', 'backlogClear')`);
  expect(r2.ok).toBe(true);
  expect(r2.resolved).toBe('');
  expect(ev(g2, `crisisState().omens.find(o => o.id === '${omen2.id}').resolved`)).toBe(false);
  expect(ev(g2, `GAME.mut.crisis.act('${omen2.id}', 'qaInspect')`).ok).toBe(false);
});
