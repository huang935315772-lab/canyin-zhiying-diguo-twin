/* v2.42 遗留收尾：①个人声誉进口碑/银行报价（有界、防双计）
 * ②联名逐单真单价（每单真实成交价、对账防重复扣，含跨轮）
 * ③年度大事错过补偿排期（补办/补偿/放过，花真钱或机会成本）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function load(g, f) { runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f }); }
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* ---------- ① 个人声誉 ---------- */
function repGame() {
  const g = createGameWithNewMods(); // bank + customers
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  ev(g, 'GAME.state.money.cash = 3000000;');
  return g;
}
function setRep(g, mode) {
  ev(g, `_fdr2Ensure();
    var _st = GAME.state.founderLife, _life = _st.life;
    _st.reputationHit = 0; _life.scandalPoints = 0; _life.charityTotalC = 0;
    Object.keys(_life.circles).forEach(function (k) { _life.circles[k] = 20; });`);
  if (mode === 'good') ev(g, `GAME.state.founderLife.life.charityTotalC = 200000000;
    Object.keys(GAME.state.founderLife.life.circles).forEach(function (k) { GAME.state.founderLife.life.circles[k] = 100; });`);
  if (mode === 'bad') ev(g, 'GAME.state.founderLife.reputationHit = 80; GAME.state.founderLife.life.scandalPoints = 20;');
  return J(g, 'fdr2ReputationImpact()');
}

test('声誉影响有界：好封顶、差封底、中性近零，查看不落键不动账', () => {
  const g = repGame();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const seed = J(g, 'fdr2ReputationImpact()');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined(); // 查看不落键
  expect(Math.abs(seed.brandDelta)).toBeLessThanOrEqual(0.5);
  expect(seed.charityYuan).toBe(0);
  const good = setRep(g, 'good');
  expect(good.score).toBeGreaterThan(85); // 慈善/圈层/经营全满也只到八十几分
  expect(good.brandDelta).toBeGreaterThan(1);
  expect(good.brandDelta).toBeLessThanOrEqual(2); // 有界封顶
  expect(good.financingBp).toBeLessThan(-20);
  expect(good.financingBp).toBeGreaterThanOrEqual(-30);
  expect(good.lineFactor).toBeGreaterThan(1.04);
  expect(good.lineFactor).toBeLessThanOrEqual(1.06);
  expect(good.franchiseFactor).toBeLessThanOrEqual(1.05);
  expect(good.impactText).toContain('抬高了 ' + good.brandDelta + ' 分');
  expect(good.bankText).toContain('抵押贷款看抵押物');
  const bad = setRep(g, 'bad');
  expect(bad.score).toBeLessThan(10);
  expect(bad).toMatchObject({ brandDelta: -2, financingBp: 30, lineFactor: 0.94, franchiseFactor: 0.95 });
  expect(bad.impactText).toContain('压低了 2 分');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0); // 公司账不动
  expect(J(g, 'fdrOverview()').reputation.brandDelta).toBe(-2);
});

test('声誉进口碑只算一处：选店系数随名声动，品牌口碑本身不叠加', () => {
  const g = repGame();
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河',
    kind: '快餐', seats: 80, health: 90, rating: 4.5, status: '营业中', revenue: 8000 }];`);
  setRep(g, 'neutral');
  const f0 = ev(g, 'custRepFactor(GAME.state.stores.list[0])');
  const brand0 = ev(g, "custBrandRep('office')");
  setRep(g, 'good');
  const fGood = ev(g, 'custRepFactor(GAME.state.stores.list[0])');
  expect(fGood).toBeGreaterThan(f0);
  expect(fGood - f0).toBeLessThanOrEqual(2 * 0.0043 + 1e-9); // 最多 +2 分那一截
  expect(ev(g, "custBrandRep('office')")).toBe(brand0); // 不在品牌口碑再算一遍
  const parts = J(g, 'custRepFactorParts(GAME.state.stores.list[0])');
  expect(parts.founderDelta).toBeGreaterThan(1);
  expect(parts.note).toContain('抬高了 ' + parts.founderDelta + ' 分');
  setRep(g, 'bad');
  expect(ev(g, 'custRepFactor(GAME.state.stores.list[0])')).toBeLessThan(f0);
  expect(J(g, 'custRepFactorParts(GAME.state.stores.list[0])').founderDelta).toBe(-2);
});

test('声誉进银行：新贷款报价与额度受益/受损，抵押不动，合同不回头改', () => {
  const g = repGame();
  const bankId = ev(g, 'BANK_PARAMS.banks[0].id');
  setRep(g, 'neutral');
  const q0 = J(g, `bankQuoteOf('${bankId}')`);
  const line0 = J(g, `bankCreditLine('${bankId}')`);
  setRep(g, 'good');
  const qGood = J(g, `bankQuoteOf('${bankId}')`); // 同日名声变，报价当天跟上
  expect(qGood.founderRepBp).toBeLessThan(-20);
  expect(qGood.founderRepBp).toBeGreaterThanOrEqual(-30);
  expect(qGood.loanOp).toBeLessThan(q0.loanOp);
  expect(qGood.loanMortgage).toBe(q0.loanMortgage); // 抵押看抵押物
  const lineGood = J(g, `bankCreditLine('${bankId}')`);
  expect(lineGood.founderRepLineFactor).toBeGreaterThan(1.04);
  expect(lineGood.founderRepLineFactor).toBeLessThanOrEqual(1.06);
  expect(lineGood.line).toBe(Math.round(lineGood.lineBeforeFounderRep * lineGood.founderRepLineFactor));
  expect(lineGood.line).toBeGreaterThan(line0.line);
  setRep(g, 'bad');
  const qBad = J(g, `bankQuoteOf('${bankId}')`);
  expect(qBad.founderRepBp).toBe(30);
  expect(qBad.loanOp).toBeGreaterThan(q0.loanOp);
  expect(qBad.loanMortgage).toBe(q0.loanMortgage);
  expect(Math.round((qBad.loanOp - qGood.loanOp) * 10000)).toBe(30 - qGood.founderRepBp); // 好坏差有界
  const lineBad = J(g, `bankCreditLine('${bankId}')`);
  expect(lineBad.line).toBe(Math.round(lineBad.lineBeforeFounderRep * 0.94));
  expect(J(g, 'bankFounderRep()').note).toContain('约高 0.3 个百分点');
});

/* ---------- ② 联名逐单真单价 ---------- */
function collabGame() {
  const g = createGame();
  load(g, 'marketing/abtest.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
      status: '营业中', revenue: 10000, health: 90, seats: 80 }];
    GAME.state.money.cash = 2000000;`);
  return g;
}
/* 214 日 100 单真实成交价：¥20..¥119 各一单，合计 ¥6950 */
function seedPayDay(g, day) {
  const amounts = Array.from({ length: 100 }, (_, i) => (20 + i) * 100);
  const sumC = amounts.reduce((a, b) => a + b, 0);
  put(g, 'SIM2', { tierB: amounts.map((amountC, i) => ({
    kind: 'cust.pay', day, storeId: 1, seq: 1000 + i,
    payload: { amountC, seg: 'office', channel: 'dine' },
  })) });
  ev(g, `GAME.state.sim2.cust = { dayStats: { ${day}: { 1: { paid: 100, revC: ${sumC} } } } };`);
  return { amounts, sumC };
}

test('联名真单价：逐单按真实成交价分成，非均分，对账四处对齐', () => {
  const g = collabGame();
  const { amounts } = seedPayDay(g, 214);
  const r = J(g, "abBrandSignCollab('shancha', { days: 14 })"); // attach 10%，分成 30%
  expect(r.ok).toBe(true);
  const cashAfterFee = ev(g, 'GAME.state.money.cash');
  ev(g, 'GAME.state.time.day = 215; abDayTick(215);');
  const col = J(g, 'abBrandState().collabs[0]');
  expect(col.orderLedger).toHaveLength(10);
  expect(col.orderLedger.every(e => e.priceKind === '真单价' && e.paySeq != null)).toBe(true);
  const prices = col.orderLedger.map(e => e.amountC);
  expect(new Set(prices).size).toBeGreaterThan(1); // 不是均分同一个数
  prices.forEach(p => expect(amounts).toContain(p)); // 每单都是真实成交价
  col.orderLedger.forEach(e => expect(e.shareC).toBe(Math.round(e.amountC * 0.3)));
  const dueYuan = Math.round(col.orderLedger.reduce((a, e) => a + e.shareC, 0) / 100);
  expect(col.sharePaid).toBe(dueYuan);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashAfterFee - dueYuan); // 现金只扣一次
  const rec = J(g, `abBrandCollabReconcile('${r.collab.id}')`);
  expect(rec.ok).toBe(true);
  expect(rec.realPriceOrders).toBe(10);
  expect(rec.checks).toMatchObject({ cashIdentity: true, ledgerIdentity: true,
    perOrderFormula: true, noDuplicatePaySeq: true, noCrossDuplicatePaySeq: true });
  // 同一天重复推进不重复记单/扣钱
  ev(g, 'abDayTick(215);');
  expect(J(g, 'abBrandState().collabs[0]').orderLedger).toHaveLength(10);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashAfterFee - dueYuan);
});

test('两轮联名同日不重复认领同一笔结账；流水对不上退均价并标明', () => {
  const g = collabGame();
  seedPayDay(g, 214);
  expect(J(g, "abBrandSignCollab('shancha', { days: 14 })").ok).toBe(true);
  expect(J(g, "abBrandSignCollab('maixiang', { days: 14 })").ok).toBe(true);
  ev(g, 'GAME.state.time.day = 215; abDayTick(215);');
  const cols = J(g, 'abBrandState().collabs');
  const seqs = cols.flatMap(c => c.orderLedger.map(e => e.paySeq));
  expect(seqs.length).toBe(10 + 8); // 10% + 8%
  expect(new Set(seqs).size).toBe(seqs.length); // 无一笔被两轮重复认领
  cols.forEach(c => expect(J(g, `abBrandCollabReconcile('${c.id}')`).ok).toBe(true));
  // 流水与实账对不上（金额差远超容差）：退均价、明细标明，不冒充真单价
  const g2 = collabGame();
  seedPayDay(g2, 214);
  ev(g2, 'GAME.state.sim2.cust.dayStats[214][1].revC = 99999999;');
  expect(J(g2, "abBrandSignCollab('shancha', { days: 14 })").ok).toBe(true);
  ev(g2, 'GAME.state.time.day = 215; abDayTick(215);');
  const col2 = J(g2, 'abBrandState().collabs[0]');
  expect(col2.orderLedger.every(e => e.priceKind === '均价' && e.paySeq === undefined)).toBe(true);
  expect(J(g2, 'abBrandCollabReconcile()').ok).toBe(true);
});

/* ---------- ③ 年度大事错过补偿排期 ---------- */
function wevGame(cash = 5000000) {
  const g = createGameWithNewMods();
  load(g, 'world/events.js');
  ev(g, `GAME.state.money.cash = ${cash};`);
  return g;
}
/* 跳到 2027 年大事窗口之后：先看排期，再把日子推过窗口且不让它自然发生 */
function missAnnual(g) {
  const plan = J(g, 'wevAnnualPlan(2027, 400)');
  expect(plan.scheduledDay).toBeGreaterThanOrEqual(394);
  const day = plan.scheduledDay + 15; // 窗口（14 天）刚过
  ev(g, `gDay = ${day};
    GAME.state.worldEvents = { seq: 0, active: [], history: [], lastTickDay: ${day - 1},
      cooldowns: { ingredient: 999999, rival: 999999, manager: 999999, mall: 999999,
        bank: 999999, preference: 999999, district: 999999 },
      ledger: [], pendingChains: [], annualYears: {} };`);
  const r = J(g, `wevTick(${day})`);
  return { plan, day, r };
}

test('错过窗口生成补办单：补办延期花真钱、大事迟到且持续期打折', () => {
  const g = wevGame();
  expect(J(g, 'wevAnnualMakeup()')).toBeNull(); // 旧档无此键，查看不落键
  const { plan, r } = missAnnual(g);
  expect(r.annualMakeupOffer).toBeTruthy();
  const mk = J(g, 'wevAnnualMakeup()');
  expect(mk).toMatchObject({ year: 2027, kind: plan.kind, status: 'pending' });
  expect(mk.choices.map(c => c.id)).toEqual(['reschedule', 'compensate', 'skip']);
  expect(mk.choices[0].costYuan).toBeGreaterThan(mk.choices[1].costYuan);
  expect(mk.text).toContain('补办延期');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const resp = J(g, "wevAnnualMakeupRespond('reschedule')");
  expect(resp.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - resp.costYuan); // 真扣公司现金
  expect(resp.event.kind).toBe(plan.kind);
  expect(resp.event.title).toContain('补办：');
  const defDays = ev(g, `WEV_KINDS['${plan.kind}'].effectDays`);
  expect(resp.event.effectDays).toBe(Math.max(7, Math.round(defDays * 0.75))); // 机会成本
  expect(J(g, 'wevAnnualMakeup()').status).toBe('done');
  expect(J(g, "wevAnnualMakeupRespond('compensate')").ok).toBe(false); // 不能补两次
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - resp.costYuan);
});

test('补偿活动花少一点、劲头减半三周；放过今年不花钱且不再生成', () => {
  const g = wevGame();
  missAnnual(g);
  const mk = J(g, 'wevAnnualMakeup()');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const resp = J(g, "wevAnnualMakeupRespond('compensate')");
  expect(resp.ok).toBe(true);
  expect(resp.costYuan).toBe(mk.choices[1].costYuan);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - resp.costYuan);
  expect(resp.event.title).toContain('补偿活动：');
  expect(resp.event.effectDays).toBe(21);
  const defTraffic = ev(g, `WEV_KINDS['${mk.kind}'].traffic`);
  expect(resp.event.trafficBase).toBeCloseTo(1 + (defTraffic - 1) * 0.5, 3);

  const g2 = wevGame();
  const { day } = missAnnual(g2);
  const cash2 = ev(g2, 'GAME.state.money.cash');
  expect(J(g2, "wevAnnualMakeupRespond('skip')")).toMatchObject({ ok: true, costYuan: 0 });
  expect(ev(g2, 'GAME.state.money.cash')).toBe(cash2);
  ev(g2, `gDay = ${day + 5};`);
  J(g2, `wevTick(${day + 5})`);
  expect(J(g2, 'wevAnnualMakeup()').status).toBe('skipped'); // 不重复生成
});

test('现金不够明确拒绝零副作用；补办单过期后不能再补', () => {
  const g = wevGame(1000);
  missAnnual(g);
  const mk = J(g, 'wevAnnualMakeup()');
  const cashBefore = ev(g, 'GAME.state.money.cash');
  expect(mk.choices[0].affordable).toBe(false);
  const r = J(g, "wevAnnualMakeupRespond('reschedule')");
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('补办单还在');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashBefore); // 拒绝零副作用
  expect(J(g, 'wevAnnualMakeup()').status).toBe('pending');
  // 拖过期限：过期，今年错过
  ev(g, `GAME.state.money.cash = 5000000; gDay = ${mk.deadlineDay + 1};`);
  J(g, `wevTick(${mk.deadlineDay + 1})`);
  expect(J(g, 'wevAnnualMakeup()').status).toBe('expired');
  const cashExpired = ev(g, 'GAME.state.money.cash');
  expect(J(g, "wevAnnualMakeupRespond('compensate')").ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashExpired);
});

test('界面文案无架构术语（声誉/联名对账/补办单）', () => {
  const banned = ['三层架构', 'GOAP', 'Utility AI', '决策引擎', '规则引擎', '状态机', 'LLM',
    '模型口径', '内部模型', '指挥中心', '工作台皮肤', '系数', 'tick'];
  const g = repGame();
  setRep(g, 'good');
  const texts = [J(g, 'fdr2ReputationImpact()').impactText,
    J(g, 'bankFounderRep()').note,
    ev(g, 'bankFinanceMarketHtml(bankReport())')];
  const g2 = collabGame();
  seedPayDay(g2, 214);
  J(g2, "abBrandSignCollab('shancha', { days: 14 })");
  ev(g2, 'GAME.state.time.day = 215; abDayTick(215);');
  texts.push(J(g2, 'abBrandCollabReconcile()').note, ev(g2, 'abCenterHTML()'));
  const g3 = wevGame();
  missAnnual(g3);
  texts.push(J(g3, 'wevAnnualMakeup()').text);
  g3.__B = { innerHTML: '' };
  ev(g3, 'wevHome(__B)');
  texts.push(g3.__B.innerHTML);
  expect(g3.__B.innerHTML).toContain('补办延期');
  for (const t of texts) for (const w of banned) expect(t).not.toContain(w);
});
