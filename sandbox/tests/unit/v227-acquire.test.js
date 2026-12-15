/* v2.27：完整版尽调（ACQUIRE-DESIGN §5）+ 对手品牌整体收购（§3.2）。
 * 覆盖：完整版费用/时长分档、法务审批下单与报告复核、报告三线分级、
 * 查实问题压底价/出价上限/对赌加码、要求整改与降价；
 * 品牌估值与闸门、至多 3 轮还价、签约覆盖闸门、交割并店与对手退出、
 * 整合期成本/爬坡/流失/报告、旧档字段兼容、界面文案。 */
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

const STORES = [
  { id: 1, name: '行无疆·上海1店', city: '上海', zone: '交通枢纽', kind: '粉面', rating: 4.4, lat: 31.204, lng: 121.4263, staff: 9, revenue: 11614, profit: 1715, health: 88, status: '营业中' },
  { id: 2, name: '行无疆·北京1店', city: '北京', zone: '大学城', kind: '快餐', rating: 3.6, lat: 39.991, lng: 116.352, staff: 28, revenue: 22922, profit: 3236, health: 75, status: '营业中' },
  { id: 3, name: '行无疆·广州1店', city: '广州', zone: '写字楼区域', kind: '米线', rating: 4.3, lat: 23.125, lng: 113.319, staff: 15, revenue: 7182, profit: 231, health: 88, status: '营业中' },
  { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '居民区', kind: '茶饮', rating: 4.2, lat: 22.518, lng: 113.937, staff: 24, revenue: 6208, profit: 304, health: 85, status: '营业中' },
  { id: 5, name: '行无疆·杭州1店', city: '杭州', zone: '写字楼区域', kind: '烧烤', rating: 3.8, lat: 30.252, lng: 120.213, staff: 7, revenue: 16626, profit: 1896, health: 82, status: '营业中' },
  { id: 6, name: '行无疆·上海2店', city: '上海', zone: '居民区', kind: '面馆', rating: 4.5, lat: 31.2009, lng: 121.4745, staff: 16, revenue: 21593, profit: 510, health: 78, status: '营业中' },
  { id: 7, name: '行无疆·北京2店', city: '北京', zone: '交通枢纽', kind: '烘焙', rating: 4.7, lat: 39.863, lng: 116.378, staff: 13, revenue: 3790, profit: 75, health: 92, status: '营业中' },
  { id: 8, name: '行无疆·广州2店', city: '广州', zone: '交通枢纽', kind: '酒馆', rating: 3.9, lat: 22.989, lng: 113.27, staff: 10, revenue: 6000, profit: -500, health: 55, status: '营业中' },
];

function game(cash = 60000000) {
  const g = createGameWithNewMods();
  runInContext(ACQ_SRC, g, { filename: 'acquire.js' });
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.stores.list = ${JSON.stringify(STORES)};
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.money.cash = ${cash};
    acqState(); rivalState();`);
  return g;
}
function acqTo(g, day) { ev(g, `GAME.state.time.day = ${day}; acqDayTick(${day})`); }

/* 自报营收高三成、埋租约+欠薪的单店标的：完整版必查出重大风险 */
function injectTarget(g) {
  ev(g, `acqState().market.push({
    id: 'ACQMTEST', kind: 'indie-single', name: '测试小馆', city: '广州', zone: '客村',
    stores: [{ zone: '客村', city: '广州', kind: '粤菜', area: 150, seats: 60, openDay: 0, ageDays: 800,
      rentC: 5000000, staff: 12, staffYears: 3, revYrC: 300000000, ebitdaYrC: 30000000 }],
    storeCount: 1, reason: 'loss-exit', listedDay: acqDay(), expireDay: acqDay() + 90,
    askC: 300000000, infoLevel: 'public', seed: 12345,
    trueRevC: 300000000, trueEbitdaC: 30000000, annualRentC: 60000000,
    reportedRevC: 400000000, reportedEbitdaC: 60000000,
    segAffinity: { office: 0.3, student: 0.1, family: 0.4, tourist: 0.2 }, repEst: 52,
    issues: [
      { key: 'lease-short', label: '租约只剩不到一年，房东已口头要涨租三成', surface: true, found: false, fixCostC: 0 },
      { key: 'wage-arrears', label: '欠薪 1–3 个月，员工私下在找下家', surface: false, found: false, fixCostC: 4500000 },
    ],
    ddCount: 0,
  })`);
  return 'ACQMTEST';
}
/* 走完完整版法务链：送审 → 次日批下单 → 到期出报告 → 次日批复核 */
function runFullDD(g, targetId) {
  const start = ev(g, `GAME.mut.acquire.startDD('${targetId}', 'full')`);
  if (!start.ok) throw new Error('startDD full failed: ' + JSON.stringify(start));
  const dealId = start.dealId;
  acqTo(g, ev(g, 'acqDay()') + 1);
  const ap = ev(g, `GAME.mut.acquire.approveDD('${dealId}')`);
  if (!ap.ok) throw new Error('approveDD order failed: ' + JSON.stringify(ap));
  const doneDay = ev(g, `acqDealById('${dealId}').ddDoneDay`);
  acqTo(g, doneDay);
  if (ev(g, `acqDealById('${dealId}').ddState`) !== '待法务复核') throw new Error('report not in review');
  acqTo(g, doneDay + 1);
  const rv = ev(g, `GAME.mut.acquire.approveDD('${dealId}')`);
  if (!rv.ok) throw new Error('approveDD review failed: ' + JSON.stringify(rv));
  return { dealId, start, doneDay };
}

test('完整版尽调分档：单店/小连锁/品牌费用与周期都在参数带内，基础版口径不变', () => {
  const g = game();
  const quotes = ev(g, `acqState().market.map(function (t) {
    return { n: t.storeCount, full: GAME.sel.acqDDQuote(t.id, 'full'), basic: GAME.sel.acqDDQuote(t.id, 'basic') };
  })`);
  for (const q of quotes) {
    if (q.n === 1) {
      expect(q.full.feeYuan).toBeGreaterThanOrEqual(80000);
      expect(q.full.feeYuan).toBeLessThanOrEqual(150000);
      expect(q.basic.feeYuan).toBeGreaterThanOrEqual(30000);
      expect(q.basic.feeYuan).toBeLessThanOrEqual(50000);
    } else {
      expect(q.full.feeYuan).toBeGreaterThanOrEqual(200000);
      expect(q.full.feeYuan).toBeLessThanOrEqual(350000);
      expect(q.basic.feeYuan).toBeGreaterThanOrEqual(80000);
      expect(q.basic.feeYuan).toBeLessThanOrEqual(120000);
    }
    expect(q.full.days).toBeGreaterThanOrEqual(10);
    expect(q.full.days).toBeLessThanOrEqual(14);
    expect(q.basic.days).toBeGreaterThanOrEqual(5);
    expect(q.basic.days).toBeLessThanOrEqual(7);
    expect(q.full.feeYuan).toBeGreaterThan(q.basic.feeYuan);
  }
  acqTo(g, 244);
  const bq = ev(g, `GAME.sel.acqDDQuote('rival:diandou', 'full')`);
  expect(bq.feeYuan).toBeGreaterThanOrEqual(400000);
  expect(bq.feeYuan).toBeLessThanOrEqual(600000);
  expect(bq.days).toBeGreaterThanOrEqual(10);
  expect(bq.days).toBeLessThanOrEqual(14);
}, 30000);

test('法务链：送审零扣费真生成合同审批单，当天批不了，批下来才扣费立项三线任务', () => {
  const g = game();
  const tid = injectTarget(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const start = ev(g, `GAME.mut.acquire.startDD('${tid}', 'full')`);
  expect(start.ok).toBe(true);
  expect(start.stage).toBe('法务审批中');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0); // 送审零扣费
  const appr = ev(g, `APPR.filter(a => a.acqDealId === '${start.dealId}')[0]`);
  expect(appr.type).toBe('合同审批');
  expect(appr.dept).toBe('法务合规中心');
  expect(appr.amount).toBe(start.feeC / 100);
  expect(appr.levels[0].role).toBe('法务总监');
  const early = ev(g, `GAME.mut.acquire.approveDD('${start.dealId}')`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('法务还在核');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  // 审批中不能报价
  expect(ev(g, `GAME.mut.acquire.makeOffer('${start.dealId}', 200000000).ok`)).toBe(false);
  acqTo(g, ev(g, 'acqDay()') + 1);
  const ap = ev(g, `GAME.mut.acquire.approveDD('${start.dealId}')`);
  expect(ap.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - start.feeC / 100); // 真扣现金
  const proj = ev(g, `GAME.state.projects.list.filter(p => p.acqDealId === '${start.dealId}')[0]`);
  expect(proj.type).toBe('尽职调查');
  const taskNames = proj.tasks.map(t => t.name).join(' ');
  expect(taskNames).toContain('真实流水');
  expect(taskNames).toContain('隐性负债');
  expect(taskNames).toContain('租赁合同');
  expect(taskNames).toContain('真实客流');
  expect(proj.expenses[0].amount).toBe(start.feeC / 100);
  expect(proj.due - proj.start).toBe(start.days);
}, 30000);

test('报告分级：三线结论与查实清单带修复成本，复核前不生效、复核后置信高', () => {
  const g = game();
  const tid = injectTarget(g);
  const start = ev(g, `GAME.mut.acquire.startDD('${tid}', 'full')`);
  acqTo(g, ev(g, 'acqDay()') + 1);
  ev(g, `GAME.mut.acquire.approveDD('${start.dealId}')`);
  const doneDay = ev(g, `acqDealById('${start.dealId}').ddDoneDay`);
  acqTo(g, doneDay);
  // 报告到了但没复核：结论不生效、置信不到高、不能报价
  expect(ev(g, `acqDealById('${start.dealId}').ddState`)).toBe('待法务复核');
  expect(ev(g, `acqDealById('${start.dealId}').ddReport`)).toBeNull();
  expect(ev(g, `GAME.sel.acqRefRange(acqDealById('${start.dealId}')).confidence`)).not.toBe('高');
  expect(ev(g, `GAME.mut.acquire.makeOffer('${start.dealId}', 200000000).ok`)).toBe(false);
  const pending = ev(g, `acqDealById('${start.dealId}').ddPendingReport`);
  expect(pending.lines.finance.grade).toBe('重大风险'); // 自报营收高三成
  expect(pending.lines.legal.grade).toBe('重大风险'); // 租约短约+欠薪
  expect(['无重大问题', '有瑕疵', '重大风险']).toContain(pending.lines.ops.grade);
  expect(pending.overallGrade).toBe('重大风险');
  expect(pending.majorCount).toBeGreaterThanOrEqual(2);
  expect(pending.verifiedRevC).toBe(300000000);
  expect(pending.revDeviationPct).toBeGreaterThan(20);
  for (const f of pending.findings) {
    expect(['finance', 'legal', 'ops']).toContain(f.line);
    expect(f.fixCostC).toBeGreaterThan(0); // 每项带修复成本估算
  }
  expect(pending.findings.some(f => f.key === 'rev-overstated')).toBe(true);
  acqTo(g, doneDay + 1);
  const rv = ev(g, `GAME.mut.acquire.approveDD('${start.dealId}')`);
  expect(rv.ok).toBe(true);
  expect(ev(g, `GAME.sel.acqRefRange(acqDealById('${start.dealId}')).confidence`)).toBe('高');
  expect(ev(g, `acqDealById('${start.dealId}').stage`)).toBe('已尽调');
}, 30000);

test('风险压价：修复成本+风险预留压底价，出价上限下调且超限要确认，对赌加码', () => {
  const g = game();
  const tid = injectTarget(g);
  const { dealId } = runFullDD(g, tid);
  const info = ev(g, `(function () {
    var d = acqDealById('${dealId}'); var t = acqDealTarget(d);
    return { askC: t.askC, fixC: d.ddKnownFixC, reserveC: d.ddReserveC, capC: d.ddOfferCapC,
      floorC: acqSellerFloorC(d, t), major: d.ddMajorCount };
  })()`);
  expect(info.major).toBeGreaterThanOrEqual(2);
  expect(info.fixC).toBeGreaterThan(0);
  expect(info.reserveC).toBeGreaterThan(0);
  expect(info.floorC).toBe(info.askC - info.fixC - info.reserveC);
  expect(info.capC).toBe(info.floorC);
  expect(info.floorC).toBeLessThan(info.askC * 0.75);
  // 报过上限被拦，明知风险确认后才放行
  const over = ev(g, `GAME.mut.acquire.makeOffer('${dealId}', ${info.capC + 50000000})`);
  expect(over.ok).toBe(false);
  expect(over.overCap).toBe(true);
  expect(over.offerCapC).toBe(info.capC);
  const offer = ev(g, `GAME.mut.acquire.makeOffer('${dealId}', ${Math.round(info.floorC * 0.92)})`);
  expect(offer.ok).toBe(true);
  expect(offer.reply).toBe('accepted');
  ev(g, `GAME.mut.acquire.acceptDeal('${dealId}')`);
  const sign = ev(g, `GAME.mut.acquire.signDeal('${dealId}', { payPlan: 'installment', downPct: 50, periods: 3, earnout: true })`);
  expect(sign.ok).toBe(true);
  const eo = ev(g, `acqDealById('${dealId}').terms.earnout`);
  expect(eo.majorBoost).toBe(true);
  expect(eo.promiseRate).toBe(0.95); // 承诺比例 90%→95%
  const close = ev(g, `GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep')`);
  expect(close.ok).toBe(true);
  const eo2 = ev(g, `acqDealById('${dealId}').terms.earnout`);
  expect(eo2.days).toBe(450); // 留牌观察期 360→450
  expect(eo2.baselineRevC).toBe(Math.round(300000000 * 450 / 365 * 0.95 / 100) * 100); // 按核实营收算
}, 30000);

test('凭报告要求降价：卖方按成因让出修复成本一部分并计一轮还价', () => {
  const g = game();
  const tid = injectTarget(g);
  const { dealId } = runFullDD(g, tid);
  const fixC = ev(g, `acqDealById('${dealId}').ddKnownFixC`);
  const askC = ev(g, `acqDealTarget(acqDealById('${dealId}')).askC`);
  const r = ev(g, `GAME.mut.acquire.demandRemediation('${dealId}', 'discount')`);
  expect(r.ok).toBe(true);
  expect(r.reply).toBe('counter');
  expect(r.round).toBe(1);
  expect(r.cutC).toBeGreaterThan(0);
  expect(r.counterC).toBeLessThan(askC);
  expect(ev(g, `acqDealById('${dealId}').stage`)).toBe('报价待确认');
  // 亏损出清让八成（取整到千元，允许底线钳制）
  expect(r.cutC).toBeLessThanOrEqual(Math.round(fixC * 0.8 / 100000) * 100000 + 100000);
}, 30000);

test('凭报告要求整改：卖方答应则修复成本清零且整改期不能签，拒绝则还价让步加码', () => {
  const g = game();
  const tid = injectTarget(g);
  const { dealId } = runFullDD(g, tid);
  const r = ev(g, `GAME.mut.acquire.demandRemediation('${dealId}', 'remediate')`);
  expect(r.ok).toBe(true);
  if (r.reply === 'accepted') {
    expect(ev(g, `acqDealById('${dealId}').ddKnownFixC`)).toBe(0);
    expect(ev(g, `acqDealById('${dealId}').ddOfferCapC`)).toBe(0);
    expect(r.remediateUntilDay).toBeGreaterThan(ev(g, 'acqDay()'));
    const floor = ev(g, `acqSellerFloorC(acqDealById('${dealId}'), acqDealTarget(acqDealById('${dealId}')))`);
    const offer = ev(g, `GAME.mut.acquire.makeOffer('${dealId}', ${Math.round(floor * 0.95)})`);
    expect(offer.reply).toBe('accepted');
    ev(g, `GAME.mut.acquire.acceptDeal('${dealId}')`);
    const sign = ev(g, `GAME.mut.acquire.signDeal('${dealId}', {})`);
    expect(sign.ok).toBe(false);
    expect(sign.reason).toContain('整改');
    acqTo(g, r.remediateUntilDay);
    expect(ev(g, `GAME.mut.acquire.signDeal('${dealId}', {}).ok`)).toBe(true);
  } else {
    expect(r.reply).toBe('refused');
    expect(ev(g, `acqDealById('${dealId}').ddConcedeBonus`)).toBeGreaterThan(0);
    expect(ev(g, `acqDealById('${dealId}').ddKnownFixC`)).toBeGreaterThan(0);
  }
  // 没做完整版不能开口要求整改
  const g2 = game();
  const t2 = ev(g2, 'acqState().market[0].id');
  const off = ev(g2, `GAME.mut.acquire.makeOffer('${t2}', ${ev(g2, 'acqState().market[0].askC')})`);
  expect(ev(g2, `GAME.mut.acquire.demandRemediation('${off.dealId}', 'discount').ok`)).toBe(false);
}, 30000);

test('法务驳回：下单驳回零扣费可重申请；复核驳回报告不采纳、尽调费不退', () => {
  const g = game();
  const tid = injectTarget(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const s1 = ev(g, `GAME.mut.acquire.startDD('${tid}', 'full')`);
  const rej = ev(g, `GAME.mut.acquire.rejectDD('${s1.dealId}')`);
  expect(rej.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, `acqDealById('${s1.dealId}').stage`)).toBe('接洽中');
  // 重新申请走完到报告，再驳回复核
  const s2 = ev(g, `GAME.mut.acquire.startDD('${tid}', 'full')`);
  expect(s2.ok).toBe(true);
  acqTo(g, ev(g, 'acqDay()') + 1);
  ev(g, `GAME.mut.acquire.approveDD('${s2.dealId}')`);
  const cashAfterFee = ev(g, 'GAME.state.money.cash');
  expect(cashAfterFee).toBe(cash0 - s2.feeC / 100);
  const doneDay = ev(g, `acqDealById('${s2.dealId}').ddDoneDay`);
  acqTo(g, doneDay);
  const rej2 = ev(g, `GAME.mut.acquire.rejectDD('${s2.dealId}')`);
  expect(rej2.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashAfterFee); // 费不退
  expect(ev(g, `acqDealById('${s2.dealId}').ddReport`)).toBeNull();
  expect(ev(g, `acqDealById('${s2.dealId}').ddEffectiveTier`)).toBeNull();
  expect(ev(g, `GAME.sel.acqRefRange(acqDealById('${s2.dealId}')).confidence`)).toBe('低');
}, 30000);

test('品牌估值与闸门：四品牌全盘要价、保护期、同时只挂一笔、太强直接拒绝', () => {
  const g = game(30000000);
  expect(ev(g, `GAME.mut.acquire.startBrandDeal('diandou').ok`)).toBe(false); // 开局保护期
  acqTo(g, 244);
  const list = ev(g, 'GAME.sel.acqBrandTargets()');
  expect(list).toHaveLength(4);
  for (const b of list) {
    expect(b.askC).toBeGreaterThan(0);
    expect(b.storeCount).toBeGreaterThan(0);
    expect(b.reportedRevC).toBeGreaterThan(0);
  }
  const diandou = list.filter(b => b.brandId === 'diandou')[0];
  expect(diandou.storeCount).toBe(6);
  const start = ev(g, `GAME.mut.acquire.startBrandDeal('diandou')`);
  expect(start.ok).toBe(true);
  expect(start.storeCount).toBe(6);
  expect(start.confidence).toBe('低'); // 没尽调置信低
  const second = ev(g, `GAME.mut.acquire.startBrandDeal('weixiansheng')`);
  expect(second.ok).toBe(false);
  expect(second.reason).toContain('同时只谈一家');
  // 太强：现金 100 万谈老广记（22 家）直接拒绝并说明承受力
  const poor = game(1000000);
  acqTo(poor, 244);
  const strong = ev(poor, `GAME.mut.acquire.startBrandDeal('laoguang')`);
  expect(strong.ok).toBe(false);
  expect(strong.tooStrong).toBe(true);
  expect(strong.askC).toBeGreaterThan(strong.affordableC * 1.5);
  expect(strong.reason).toContain('差得太远');
}, 30000);

test('品牌还价至多 3 轮，竞价截胡不来自卖方自己', () => {
  const g = game(60000000);
  acqTo(g, 244);
  const start = ev(g, `GAME.mut.acquire.startBrandDeal('diandou')`);
  const dealId = start.dealId;
  const floor = ev(g, `acqSellerFloorC(acqDealById('${dealId}'), acqDealTarget(acqDealById('${dealId}')))`);
  let offer = Math.round(floor * 0.80);
  let last = null;
  for (let round = 1; round <= 3; round++) {
    last = ev(g, `GAME.mut.acquire.makeOffer('${dealId}', ${offer})`);
    expect(last.ok).toBe(true);
    if (last.reply === 'accepted') break;
    expect(last.reply).toBe('counter');
    expect(last.round).toBe(round);
    expect(last.note).toContain(round < 3 ? '最多 3 轮' : '最后一口价');
    const rb = ev(g, `acqDealById('${dealId}').rivalBid`);
    if (rb) expect(rb.brandId).not.toBe('diandou');
    offer = Math.round((offer + last.counterC) / 2);
  }
  if (last.reply === 'counter') {
    expect(last.round).toBe(3);
    const fourth = ev(g, `GAME.mut.acquire.counterOffer('${dealId}', ${last.counterC})`);
    expect(fourth.ok).toBe(false);
    expect(fourth.reason).toContain('最后一口价');
    // 接受最后一口价仍可签
    expect(ev(g, `GAME.mut.acquire.acceptDeal('${dealId}').ok`)).toBe(true);
  }
}, 30000);

test('签约覆盖闸门：现金加并购贷覆盖不足不能签，申请并购贷后放行', () => {
  const g = game(4000000);
  acqTo(g, 244);
  const start = ev(g, `GAME.mut.acquire.startBrandDeal('diandou')`);
  expect(start.ok).toBe(true);
  const dealId = start.dealId;
  const offer = ev(g, `GAME.mut.acquire.makeOffer('${dealId}', ${start.askC})`);
  expect(offer.reply).toBe('accepted');
  ev(g, `GAME.mut.acquire.acceptDeal('${dealId}')`);
  const blocked = ev(g, `GAME.mut.acquire.signDeal('${dealId}', { payPlan: 'installment', downPct: 40, periods: 4 })`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toContain('覆盖不足不能签约');
  const cap = ev(g, `GAME.sel.acqLoanQuote('${dealId}', null, 0, 4).capYuan`);
  expect(cap).toBeGreaterThan(0);
  expect(ev(g, `GAME.mut.acquire.applyLoan('${dealId}', ${cap * 100}, 4, null).ok`)).toBe(true);
  const sign = ev(g, `GAME.mut.acquire.signDeal('${dealId}', { payPlan: 'installment', downPct: 40, periods: 4 })`);
  expect(sign.ok).toBe(true);
}, 30000);

test('品牌交割留牌：门店批量并入计数同步、对手退出竞争、整合期成本爬坡流失与报告', () => {
  const g = game(30000000);
  acqTo(g, 244);
  const start = ev(g, `GAME.mut.acquire.startBrandDeal('diandou')`);
  const dealId = start.dealId;
  const { } = runFullDD(g, dealId);
  expect(ev(g, `GAME.sel.acqDealView('${dealId}').dd.confidence`)).toBe('高');
  const floor = ev(g, `acqSellerFloorC(acqDealById('${dealId}'), acqDealTarget(acqDealById('${dealId}')))`);
  const offer = ev(g, `GAME.mut.acquire.makeOffer('${dealId}', ${Math.round(floor * 0.92)})`);
  expect(offer.reply).toBe('accepted');
  ev(g, `GAME.mut.acquire.acceptDeal('${dealId}')`);
  const cap = ev(g, `GAME.sel.acqLoanQuote('${dealId}', null, 0, 4).capYuan`);
  expect(ev(g, `GAME.mut.acquire.applyLoan('${dealId}', ${cap * 100}, 4, null).ok`)).toBe(true);
  expect(ev(g, `GAME.mut.acquire.signDeal('${dealId}', { payPlan: 'installment', downPct: 50, periods: 3, earnout: true }).ok`)).toBe(true);
  const cashBefore = ev(g, 'GAME.state.money.cash');
  const close = ev(g, `(function () { var r = GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep');
    return { ok: r.ok, storeIds: r.storeIds, integEndDay: r.integEndDay, integCostC: r.integCostC, reason: r.reason }; })()`);
  expect(close.ok).toBe(true);
  expect(close.storeIds).toHaveLength(6);
  expect(close.integCostC).toBe(18000 * 6 * 100); // 整合成本真扣
  expect(ev(g, 'GAME.state.money.cash')).toBeLessThan(cashBefore);
  expect(ev(g, 'GAME.state.stores.total')).toBe(74);
  expect(ev(g, 'GAME.state.stores.gz')).toBe(14);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(14);
  // 留牌进多品牌矩阵，门店带品牌归属
  const brandRow = ev(g, `GAME.state.brands.list.filter(b => b.name === '点都德式茶楼')[0]`);
  expect(brandRow.storeIds).toHaveLength(6);
  // 对手退出：店数清零、现金注销、实体店摘除、压力里没有它
  const rival = ev(g, `rivalState().brands.filter(b => b.id === 'diandou')[0]`);
  expect(rival.exited).toBe(true);
  expect(rival.storesGZ).toBe(0);
  expect(rival.cash).toBe(0);
  expect(ev(g, `rivalState().stores.filter(s => s.brandId === 'diandou').length`)).toBe(0);
  const pressureHas = ev(g, `Object.keys(rivalState().pressure).some(function (k) {
    return (rivalState().pressure[k].parts || []).some(function (p) { return p.brandId === 'diandou'; });
  })`);
  expect(pressureHas).toBe(false);
  expect(ev(g, `GAME.sel.acqBrandTargets().some(b => b.brandId === 'diandou')`)).toBe(false);
  // 整合期：营收七成起步，期满爬回全额并出报告、员工有流失
  const holding = ev(g, `acqState().holdings.filter(h => h.dealId === '${dealId}')[0]`);
  expect(holding.integEndDay - holding.integStartDay).toBeGreaterThanOrEqual(30);
  expect(holding.integEndDay - holding.integStartDay).toBeLessThanOrEqual(60);
  const rampCheck = ev(g, `(function () {
    var h = acqState().holdings.filter(x => x.dealId === '${dealId}')[0];
    return h.integStores.every(function (rec) {
      var s = GAME.state.stores.list.filter(x => x.id === rec.storeId)[0];
      return s && s.revenue === Math.round(rec.fullRevenue * 0.7);
    });
  })()`);
  expect(rampCheck).toBe(true);
  acqTo(g, holding.integEndDay);
  const report = ev(g, `acqState().holdings.filter(h => h.dealId === '${dealId}')[0].integReport`);
  expect(report).toBeTruthy();
  expect(report.storeCount).toBe(6);
  expect(report.integCostC).toBe(18000 * 6 * 100);
  expect(report.churnStaff).toBeGreaterThan(0);
  const fullCheck = ev(g, `(function () {
    var h = acqState().holdings.filter(x => x.dealId === '${dealId}')[0];
    return h.integStores.every(function (rec) {
      var s = GAME.state.stores.list.filter(x => x.id === rec.storeId)[0];
      return s && s.revenue === rec.fullRevenue && s.staff === rec.baseStaff - rec.churnApplied;
    });
  })()`);
  expect(fullCheck).toBe(true);
  // 对账：尾款未付清前 owing 等于尾款，成交回写 compTx
  const rec = ev(g, `GAME.sel.acqReconcile('${dealId}')`);
  expect(rec.owingC).toBeGreaterThan(0);
  expect(ev(g, `GAME.state.valuation.compTx.some(c => c.dealId === '${dealId}')`)).toBe(true);
}, 60000);

test('品牌交割换牌：门店换行无疆招牌并入，对手同样退出', () => {
  const g = game(30000000);
  acqTo(g, 244);
  const start = ev(g, `GAME.mut.acquire.startBrandDeal('weixiansheng')`);
  expect(start.ok).toBe(true);
  const dealId = start.dealId;
  const offer = ev(g, `GAME.mut.acquire.makeOffer('${dealId}', ${start.askC})`);
  expect(offer.reply).toBe('accepted');
  ev(g, `GAME.mut.acquire.acceptDeal('${dealId}')`);
  expect(ev(g, `GAME.mut.acquire.signDeal('${dealId}', {}).ok`)).toBe(true);
  const close = ev(g, `(function () { var r = GAME.mut.acquire.chooseIntegMode('${dealId}', 'rebrand');
    return { ok: r.ok, storeIds: r.storeIds, reason: r.reason }; })()`);
  expect(close.ok).toBe(true);
  expect(close.storeIds).toHaveLength(9);
  const names = ev(g, `GAME.state.stores.list.slice(-9).map(s => s.name)`);
  for (const n of names) expect(n).toContain('行无疆');
  expect(ev(g, `rivalState().brands.filter(b => b.id === 'weixiansheng')[0].exited`)).toBe(true);
  expect(ev(g, 'GAME.state.stores.total')).toBe(77);
}, 60000);

test('旧档兼容：交易缺新字段按缺省补齐，品牌冷却表自动建', () => {
  const g = game();
  ev(g, `acqState().deals.push({ id: 'ACQDOLD', targetKind: 'indie', targetRef: 'ACQM1', stage: '已尽调',
    ddTier: 'basic', ddFindings: [], ddKnownFixC: 0, terms: { schedule: [] }, ledger: [] });
    delete acqState().brandCoolUntil;`);
  const d = ev(g, `acqState().deals.filter(x => x.id === 'ACQDOLD')[0]`);
  expect(d.ddState).toBe('已生效');
  expect(d.ddMajorCount).toBe(0);
  expect(d.maxRounds).toBe(5);
  expect(ev(g, 'typeof acqState().brandCoolUntil')).toBe('object');
}, 30000);

test('界面：档位选择、整体收购入口与完整版报告只写游戏世界的事', () => {
  const g = game(30000000);
  acqTo(g, 244);
  const tid = injectTarget(g);
  const { dealId } = runFullDD(g, tid);
  ev(g, `GAME.mut.acquire.startBrandDeal('diandou')`);
  const marketHtml = ev(g, `(function () { var b = { innerHTML: '', querySelectorAll: function () { return []; } };
    acqTabMarket(b, null, null, null); return b.innerHTML; })()`);
  expect(marketHtml).toContain('基础版尽调');
  expect(marketHtml).toContain('完整版尽调');
  const brandHtml = ev(g, `(function () { var b = { innerHTML: '', querySelectorAll: function () { return []; } };
    acqTabBrands(b, null, null, null); return b.innerHTML; })()`);
  expect(brandHtml).toContain('整体收购');
  expect(brandHtml).toContain('点都德式茶楼');
  const dealsHtml = ev(g, `(function () { var b = { innerHTML: '', querySelectorAll: function () { return []; } };
    acqTabDeals(b, null, null, null); return b.innerHTML; })()`);
  expect(dealsHtml).toContain('财务线');
  expect(dealsHtml).toContain('法务线');
  expect(dealsHtml).toContain('运营线');
  expect(dealsHtml).toContain('置信高');
  expect(dealsHtml).toContain('要求卖方整改');
  for (const bad of ['状态机', '决策引擎', '规则引擎', 'GOAP', 'LLM', '模型口径', '工作台皮肤', 'ddState', 'brandSnapshot']) {
    expect(marketHtml).not.toContain(bad);
    expect(brandHtml).not.toContain(bad);
    expect(dealsHtml).not.toContain(bad);
  }
}, 60000);
