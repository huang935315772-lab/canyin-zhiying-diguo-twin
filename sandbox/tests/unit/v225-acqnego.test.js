/* v2.25 A组：收购多轮还价 + 分期 + 对赌 + 竞价截胡 + 同名牌子去重。
 * 覆盖：还价收敛不破底线、谈崩冷却/二次下架、答复超时、竞价截胡、
 * 分期账期自动扣款与对账恒等、逾期罚息+信用记录、对赌扣尾款/超额
 * 奖励、同名合并接纳/满员合并/旧档同名加载合并/合并回滚零副作用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ACQ_SRC = fs.readFileSync(path.join(SB, 'acquire', 'acquire.js'), 'utf8');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
function acqGame(cash = 30000000) {
  const g = createGameWithNewMods();
  runInContext(ACQ_SRC, g, { filename: 'acquire.js' });
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cash}`);
  return g;
}
function firstTarget(g) {
  return ev(g, `(function(){ var t = acqState().market[0]; return { id: t.id, askC: t.askC, reason: t.reason, name: t.name, storeCount: t.storeCount }; })()`);
}
/* 按要价报价→接受→按条款签约，停在已签约 */
function signAtAsk(g, opts = {}) {
  const t = firstTarget(g);
  const off = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${t.askC})`);
  if (!off.ok || off.reply !== 'accepted') throw new Error('offer failed: ' + JSON.stringify(off));
  ev(g, `GAME.mut.acquire.acceptDeal('${off.dealId}')`);
  const sign = ev(g, `GAME.mut.acquire.signDeal('${off.dealId}', ${JSON.stringify(opts)})`);
  if (!sign.ok) throw new Error('sign failed: ' + JSON.stringify(sign));
  return { ...t, dealId: off.dealId, sign };
}

test('多轮还价：对方逐轮让步不破底线，五轮内谈到低于要价', () => {
  const g = acqGame();
  ev(g, 'if (GAME.state.rivals) GAME.state.rivals.brands = []'); // 关竞价，单测让步节奏
  const t = firstTarget(g);
  let offer = Math.round(t.askC * 0.8);
  let r = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${offer})`);
  expect(r.ok).toBe(true);
  expect(r.reply).toBe('counter');
  expect(r.counterC).toBeLessThan(t.askC);
  expect(r.counterC).toBeGreaterThan(offer);
  const bottom = ev(g, `acqDealById('${r.dealId}').sellerBottomC`);
  expect(r.counterC).toBeGreaterThanOrEqual(bottom);
  let prevCounter = r.counterC;
  for (let i = 0; i < 4 && r.reply === 'counter'; i++) {
    offer = Math.round((offer + prevCounter) / 2);
    r = ev(g, `GAME.mut.acquire.counterOffer('${r.dealId}', ${offer})`);
    expect(r.ok).toBe(true);
    if (r.reply === 'counter') {
      expect(r.counterC).toBeLessThan(prevCounter); // 每轮都往下让
      expect(r.counterC).toBeGreaterThanOrEqual(bottom); // 不破底线
      prevCounter = r.counterC;
    }
  }
  const deal = ev(g, `acqDealById('${r.dealId}')`);
  expect(deal.round).toBeLessThanOrEqual(5);
  expect(deal.negoLog.length).toBeGreaterThanOrEqual(4); // 每轮留痕
  const acc = ev(g, `GAME.mut.acquire.acceptDeal('${r.dealId}')`);
  expect(acc.ok).toBe(true);
  expect(acc.priceC).toBeLessThan(t.askC); // 谈下来了，比要价低
  expect(acc.priceC).toBeGreaterThanOrEqual(bottom);
}, 30000);

test('还价纪律：加价不高于上一轮被拒且零副作用；报到要价按要价成交不多付', () => {
  const g = acqGame();
  ev(g, 'if (GAME.state.rivals) GAME.state.rivals.brands = []');
  const t = firstTarget(g);
  const r1 = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${Math.round(t.askC * 0.8)})`);
  expect(r1.reply).toBe('counter');
  const bad = ev(g, `GAME.mut.acquire.counterOffer('${r1.dealId}', ${Math.round(t.askC * 0.79)})`);
  expect(bad.ok).toBe(false);
  expect(ev(g, `acqDealById('${r1.dealId}').round`)).toBe(1); // 没推进轮次
  const over = ev(g, `GAME.mut.acquire.counterOffer('${r1.dealId}', ${Math.round(t.askC * 1.2)})`);
  expect(over.reply).toBe('accepted');
  expect(over.agreedC).toBeLessThanOrEqual(t.askC); // 不多付自己喊高的部分
}, 30000);

test('报价太低谈崩：冷处理20天内不接洽，二次谈崩直接下架', () => {
  const g = acqGame();
  const t = firstTarget(g);
  ev(g, `GAME.mut.acquire.watch('${t.id}', true)`);
  const r = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${Math.round(t.askC * 0.5)})`);
  expect(r.reply).toBe('rejected');
  expect(ev(g, `acqTargetById('${t.id}') !== null`)).toBe(true); // 还在架，只是冷处理
  const again = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${t.askC})`);
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('气头上');
  ev(g, 'GAME.mut.time.advanceDays(21)');
  expect(ev(g, `acqTargetById('${t.id}') !== null`)).toBe(true);
  const r2 = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${Math.round(t.askC * 0.5)})`);
  expect(r2.reply).toBe('rejected');
  expect(ev(g, `acqTargetById('${t.id}')`)).toBeNull(); // 谈崩两次，老板不卖了
}, 30000);

test('还价答复超时谈崩并进入冷处理', () => {
  const g = acqGame();
  ev(g, 'if (GAME.state.rivals) GAME.state.rivals.brands = []');
  const t = firstTarget(g);
  ev(g, `GAME.mut.acquire.watch('${t.id}', true)`);
  const r = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${Math.round(t.askC * 0.8)})`);
  expect(r.reply).toBe('counter');
  ev(g, 'GAME.mut.time.advanceDays(4)'); // 答复期 3 天
  const deal = ev(g, `acqDealById('${r.dealId}')`);
  expect(deal.stage).toBe('已破裂');
  expect(deal.outcome).toContain('迟迟没答复');
  expect(ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${t.askC}).ok`)).toBe(false);
}, 30000);

test('竞价截胡：对手入场出价高于我方，我方放弃后标的被对手买走', () => {
  const g = acqGame();
  const t = firstTarget(g);
  // 种子判定：换 deal id 试到对手入场为止，验证出价真实进 bids
  const bid = ev(g, `(function(){
    var t = acqTargetById('${t.id}');
    for (var i = 1; i < 60; i++) {
      var fake = { id: 'ACQDX' + i, rivalBid: null, ddKnownFixC: 0 };
      var b = acqRivalBidMaybe(acqState(), fake, t, Math.round(t.askC * 0.8), 3);
      if (b) return b;
    }
    return null;
  })()`);
  expect(bid).not.toBeNull();
  expect(bid.amtC).toBeGreaterThan(Math.round(t.askC * 0.8));
  expect(bid.name.length).toBeGreaterThan(0);
  // 真实谈判中挂上竞价后放弃 → 标的下架被截胡
  ev(g, 'if (GAME.state.rivals) GAME.state.rivals.brands = []');
  const r = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${Math.round(t.askC * 0.8)})`);
  ev(g, `acqDealById('${r.dealId}').rivalBid = ${JSON.stringify(bid)}`);
  const w = ev(g, `GAME.mut.acquire.walkAway('${r.dealId}')`);
  expect(w.ok).toBe(true);
  expect(ev(g, `acqTargetById('${t.id}')`)).toBeNull();
  expect(ev(g, `acqDealById('${r.dealId}').outcome`)).toContain('买走了');
}, 30000);

test('分期全链：首付补足交割、尾款到期自动扣款、对账恒等、敞口归零', () => {
  const g = acqGame();
  const { dealId, askC, sign } = signAtAsk(g, { payPlan: 'installment', downPct: 50, periods: 3 });
  expect(sign.downC + sign.tailC).toBe(askC);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep')`);
  expect(r.ok).toBe(true);
  // 交割只付首付补足（首付−定金），尾款留账期
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - (sign.downC - sign.depositC) / 100);
  const view = ev(g, `GAME.sel.acqDealView('${dealId}')`);
  expect(view.schedule).toHaveLength(3);
  expect(view.owingC).toBe(sign.tailC);
  expect(ev(g, 'GAME.sel.acqExposure()')).toBe(sign.tailC);
  const closeDay = ev(g, 'GAME.state.time.day');
  expect(view.schedule[0].dueDay).toBe(closeDay + 90);
  expect(view.schedule[2].dueDay).toBe(closeDay + 270);
  ev(g, 'GAME.mut.time.advanceDays(90)');
  expect(ev(g, `GAME.sel.acqDealView('${dealId}').schedule[0].status`)).toBe('已付');
  ev(g, 'GAME.mut.time.advanceDays(180)');
  const view2 = ev(g, `GAME.sel.acqDealView('${dealId}')`);
  expect(view2.owingC).toBe(0);
  const rec = ev(g, `GAME.sel.acqReconcile('${dealId}')`);
  expect(rec.ok).toBe(true);
  expect(rec.paidC).toBe(askC);
  expect(ev(g, 'GAME.sel.acqExposure()')).toBe(0);
}, 60000);

test('分期逾期：现金不足到期付不出、罚息按天走、落信用记录，补钱后连罚息付清', () => {
  const g = acqGame();
  const { dealId, askC } = signAtAsk(g, { payPlan: 'installment', downPct: 40, periods: 2 });
  expect(ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep').ok`)).toBe(true);
  ev(g, 'GAME.state.money.cash = 100');
  ev(g, 'GAME.mut.time.advanceDays(100)'); // 第一期逾期 10 天
  const view = ev(g, `GAME.sel.acqDealView('${dealId}')`);
  expect(view.schedule[0].status).toBe('逾期');
  const pen = ev(g, `(function(){ var d = acqDealById('${dealId}'); return acqInstPenaltyC(d, d.terms.schedule[0], GAME.state.time.day); })()`);
  expect(pen).toBe(Math.round(askC * 0.0005 * 10 / 100) * 100); // 对价万分之五/日 × 10 天
  const creditHit = ev(g, `(function(){ var l = (GAME.state.credit && GAME.state.credit.ledger) || [];
    return l.some(e => e.cat === '合同' && e.kind === '收购尾款逾期' && e.level === '不良'); })()`);
  expect(creditHit).toBe(true);
  ev(g, 'GAME.state.money.cash = 30000000');
  const pay = ev(g, `GAME.mut.acquire.payInstallment('${dealId}')`);
  expect(pay.ok).toBe(true);
  expect(pay.penaltyC).toBe(pen);
  expect(ev(g, `GAME.sel.acqDealView('${dealId}').schedule[0].status`)).toBe('已付');
}, 60000);

test('对赌未达标：观察期真实营收不足，按差额比例扣减尾款后对账恒等', () => {
  const g = acqGame();
  const { dealId, askC, sign } = signAtAsk(g, { payPlan: 'installment', downPct: 50, periods: 3, earnout: true });
  const r = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand')`); // 换牌观察 60 天
  expect(r.ok).toBe(true);
  const eo0 = ev(g, `GAME.sel.acqDealView('${dealId}').earnout`);
  expect(eo0.status).toBe('观察中');
  expect(eo0.days).toBe(60);
  expect(eo0.baselineRevC).toBeGreaterThan(0);
  // 被收购店观察期只做到承诺的一半营收（真实累计营收口径 revTotal）
  ev(g, `(function(){ var d = acqDealById('${dealId}'); var base = d.terms.earnout.baselineRevC;
    d.storeIds.forEach(function(sid){ var s = GAME.sel.storeById(sid); s.revTotal = (s.revTotal || 0) + base * 0.5 / 100 / d.storeIds.length; }); })()`);
  ev(g, 'GAME.mut.time.advanceDays(60)');
  const eo = ev(g, `GAME.sel.acqDealView('${dealId}').earnout`);
  expect(eo.status).toBe('已结算');
  expect(eo.ratio).toBeCloseTo(0.5, 2);
  expect(eo.deductC).toBe(Math.round(sign.tailC * 0.5 / 100) * 100); // 尾款 × (1−达成率)
  ev(g, 'GAME.mut.time.advanceDays(270)'); // 剩余尾款到期付清
  const rec = ev(g, `GAME.sel.acqReconcile('${dealId}')`);
  expect(rec.ok).toBe(true);
  expect(rec.paidC + rec.deductC).toBe(askC);
}, 60000);

test('对赌超额：留牌观察360天营收超承诺，尾款照付并付封顶超额奖励', () => {
  const g = acqGame();
  const { dealId, askC } = signAtAsk(g, { payPlan: 'installment', downPct: 50, periods: 2, earnout: true });
  expect(ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep').ok`)).toBe(true);
  const eo0 = ev(g, `GAME.sel.acqDealView('${dealId}').earnout`);
  expect(eo0.days).toBe(360);
  ev(g, `(function(){ var d = acqDealById('${dealId}'); var base = d.terms.earnout.baselineRevC;
    d.storeIds.forEach(function(sid){ var s = GAME.sel.storeById(sid); s.revTotal = (s.revTotal || 0) + base * 2 / 100 / d.storeIds.length; }); })()`);
  ev(g, 'GAME.mut.time.advanceDays(360)');
  const eo = ev(g, `GAME.sel.acqDealView('${dealId}').earnout`);
  expect(eo.status).toBe('已结算');
  expect(eo.deductC).toBe(0);
  expect(eo.bonusC).toBe(Math.round(askC * 0.05 / 100) * 100); // 超额奖励封顶对价 5%
  expect(eo.bonusPendingC).toBe(0);
  const rec = ev(g, `GAME.sel.acqReconcile('${dealId}')`);
  expect(rec.ok).toBe(true);
  expect(rec.paidC).toBe(askC);
  expect(rec.bonusC).toBe(eo.bonusC);
}, 90000);

test('对赌必须留尾款：一次付清签对赌被拒且零副作用；关店对赌作废', () => {
  const g = acqGame();
  const t = firstTarget(g);
  const off = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${t.askC})`);
  ev(g, `GAME.mut.acquire.acceptDeal('${off.dealId}')`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const bad = ev(g, `GAME.mut.acquire.signDeal('${off.dealId}', { earnout: true })`);
  expect(bad.ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, `acqDealById('${off.dealId}').stage`)).toBe('已接受');
  const sign = ev(g, `GAME.mut.acquire.signDeal('${off.dealId}', { payPlan: 'installment', earnout: true })`);
  expect(sign.ok).toBe(true);
  expect(ev(g, `GAME.mut.acquire.chooseIntegMode('${off.dealId}', 'close').ok`)).toBe(true);
  expect(ev(g, `GAME.sel.acqDealView('${off.dealId}').earnout.status`)).toBe('已作废');
}, 30000);

test('同名牌子去重：二次接纳合并进已有牌子，门店并集不立新牌', () => {
  const g = acqGame();
  const a = ev(g, `GAME.mut.brands.acceptHandover({ brandId: 'x1', name: '青禾食铺', kind: '快餐', storeCount: 2, recentPL: 1, keyPeople: ['甲店长'], storeIds: [] })`);
  expect(a.ok).toBe(true);
  const n0 = ev(g, 'GAME.sel.brandList().length');
  const b = ev(g, `GAME.mut.brands.acceptHandover({ brandId: 'x2', name: '青禾食铺', kind: '快餐', storeCount: 3, recentPL: 1, keyPeople: ['乙店长'], storeIds: [] })`);
  expect(b.ok).toBe(true);
  expect(b.merged).toBe(true);
  expect(b.brand.id).toBe(a.brand.id);
  expect(ev(g, 'GAME.sel.brandList().length')).toBe(n0);
  expect(ev(g, `GAME.sel.brandById('${a.brand.id}').handover.storeCount`)).toBe(5);
  expect(ev(g, `GAME.sel.brandById('${a.brand.id}').handover.keyPeople`)).toEqual(['甲店长', '乙店长']);
  const main = ev(g, `GAME.mut.brands.acceptHandover({ name: '行无疆', kind: '快餐', storeCount: 1, recentPL: 1, keyPeople: [], storeIds: [] })`);
  expect(main.ok).toBe(false); // 与自家招牌重名拒绝
}, 30000);

test('同名合并占名额豁免：牌子满员时同名合并仍可接纳，新名仍被拒', () => {
  const g = acqGame();
  for (let i = 0; i < 4; i++) {
    expect(ev(g, `GAME.mut.brands.acceptHandover({ brandId: 'fill${i}', name: '占位牌${i}', kind: '茶饮', storeCount: 1, recentPL: 1, keyPeople: [], storeIds: [] }).ok`)).toBe(true);
  }
  const merged = ev(g, `GAME.mut.brands.acceptHandover({ name: '占位牌0', kind: '茶饮', storeCount: 2, recentPL: 1, keyPeople: [], storeIds: [] })`);
  expect(merged.ok).toBe(true);
  expect(merged.merged).toBe(true);
  const fresh = ev(g, `GAME.mut.brands.acceptHandover({ name: '全新牌子', kind: '茶饮', storeCount: 1, recentPL: 1, keyPeople: [], storeIds: [] })`);
  expect(fresh.ok).toBe(false);
}, 30000);

test('旧档同名牌子加载合并：门店归属改指、账目相加、只留一个', () => {
  const g = acqGame();
  ev(g, 'GAME.sel.brandList()'); // 先种子 brands 域，再模拟旧档直推同名牌子
  ev(g, `GAME.state.stores.list.push(
    { id: 901, name: '青禾食铺·客村店', city: '广州', zone: '客村', kind: '快餐', status: '营业中', brandId: 'dupA' },
    { id: 902, name: '青禾食铺·员村店', city: '广州', zone: '员村', kind: '快餐', status: '营业中', brandId: 'dupB' });
    GAME.state.brands.list.push(
      { id: 'dupA', name: '青禾食铺', kind: '快餐', source: 'acquired', stage: 'replicate', storeIds: [901],
        budget: { approved: 100000, funded: 100000, spent: 30000, stageCap: 0, ledger: [] }, handover: { storeCount: 1, keyPeople: [], storeIds: [901] } },
      { id: 'dupB', name: '青禾食铺', kind: '快餐', source: 'acquired', stage: 'replicate', storeIds: [902],
        budget: { approved: 50000, funded: 50000, spent: 10000, stageCap: 0, ledger: [] }, handover: { storeCount: 1, keyPeople: [], storeIds: [902] } });`);
  const list = ev(g, `GAME.sel.brandList().filter(b => b.name === '青禾食铺')`);
  expect(list).toHaveLength(1);
  expect(list[0].id).toBe('dupA');
  expect(list[0].storeIds.slice().sort()).toEqual([901, 902]);
  expect(list[0].budget.funded).toBe(150000);
  expect(list[0].budget.spent).toBe(40000);
  expect(ev(g, 'GAME.sel.storeById(902).brandId')).toBe('dupA');
  expect(ev(g, `GAME.sel.brandStores('dupA').length`)).toBe(2);
}, 30000);

test('收购留牌撞同名：合并进已有牌子；交割款付不出时合并痕迹原样退回', () => {
  const g = acqGame();
  const t = firstTarget(g);
  const brandName = t.name.replace(/（\d+ 家店）$/, '');
  const pre = ev(g, `GAME.mut.brands.acceptHandover({ brandId: 'pre1', name: ${JSON.stringify(brandName)}, kind: '快餐', storeCount: 1, recentPL: 1, keyPeople: ['原店长'], storeIds: [] })`);
  expect(pre.ok).toBe(true);
  const { dealId } = signAtAsk(g, {});
  const n0 = ev(g, 'GAME.sel.brandList().length');
  ev(g, 'GAME.state.money.cash = 10');
  const fail = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep')`);
  expect(fail.ok).toBe(false);
  expect(ev(g, 'GAME.sel.brandList().length')).toBe(n0); // 原有牌子没被删
  expect(ev(g, `GAME.sel.brandById('pre1').handover.storeCount`)).toBe(1); // 合并痕迹退回
  expect(ev(g, `GAME.sel.brandById('pre1').handover.keyPeople`)).toEqual(['原店长']);
  ev(g, 'GAME.state.money.cash = 30000000');
  const r = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep')`);
  expect(r.ok).toBe(true);
  expect(r.merged).toBe(true);
  expect(r.brand.id).toBe('pre1');
  expect(ev(g, 'GAME.sel.brandList().length')).toBe(n0);
  expect(ev(g, `GAME.sel.brandStores('pre1').length`)).toBe(t.storeCount);
  for (const sid of r.storeIds) expect(ev(g, `GAME.sel.storeById(${sid}).brandId`)).toBe('pre1');
}, 30000);
