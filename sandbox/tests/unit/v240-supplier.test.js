/* v2.40 供应商谈判深化：年框量价与违约 / 竞价评标定标 / 战略合作与联合研发 /
 * 专供品类 / 原料涨价预警与囤货·替代料·菜单调价 / 断供索赔 /
 * 批次质量退货索赔·整改·淘汰替补。全部真账，不重复扣款；默认开局零变化。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame(withDish) {
  const g = createGame(); load(g, 'geobase.js');
  if (withDish) { load(g, 'customer/customers.js'); load(g, 'member/member.js'); load(g, 'dish/dishes.js'); }
  load(g, 'kitchen/kitchen.js');
  ev(g, 'GAME.mut.money.borrowOp385(3000000)');
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');

test('默认开局零变化：到手价与 v2.30 相同，无竞标/预警/质量案/监控标记', () => {
  const g = newGame();
  const ov = ev(g, 'GAME.sel.kitchenSupplyOverview()');
  expect(ov.suppliers.find(s => s.id === 'sup-meat').unitPrice).toBe(17.85);
  expect(ov.suppliers.find(s => s.id === 'sup-veg').unitPrice).toBe(4.41);
  expect(ov.bids.length + ov.priceAlerts.length + ov.qualityCases.length + ov.frameworks.length).toBe(0);
  expect(ov.flags.length).toBe(0);
  const before = cash(g);
  ev(g, 'kitchenDayTick(220)');
  expect(cash(g)).toBe(before);
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().payableSum')).toBe(0);
});

test('年框：量价折扣进到手价、到货算履约、提前解约按剩余承诺赔（先扣保证金）', () => {
  const g = newGame();
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.signFramework('sup-meat', 12000)`);
  expect(r.ok).toBe(true);
  expect(r.deal.disc).toBe(0.02);
  expect(r.deal.deposit).toBe(4284); // 12000×17.85×2%
  expect(cash(g)).toBe(before - 4284);
  expect(ev(g, `GAME.sel.kitchenSupplyUnitPrice('sup-meat')`)).toBe(17.49); // 17.85×0.98
  expect(ev(g, `GAME.mut.kitchen.signFramework('sup-meat', 12000).ok`)).toBe(false); // 不能叠签
  ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 300)`);
  ev(g, 'kitchenDayTick(216)');
  expect(ev(g, `GAME.sel.kitchenSupplyOverview().frameworks[0].fulfilledQty`)).toBe(300);
  const end = ev(g, `GAME.mut.kitchen.endFramework('${r.deal.id}')`);
  expect(end.penalty).toBe(6265); // (12000-300)×17.85×3%
  expect(end.refund).toBe(0);
  expect(cash(g)).toBe(before - 4284 - 1981); // 保证金扣完，余下 1981 现付
  expect(ev(g, `GAME.sel.kitchenSupplyUnitPrice('sup-meat')`)).toBe(17.85); // 折扣没了
});

test('年框到期：订满有返利保证金全退；订不到八成按缺口赔违约金', () => {
  const g = newGame();
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.signFramework('sup-veg', 3000)`);
  expect(r.deal.deposit).toBe(265); // 3000×4.41×2%
  ev(g, `GAME.mut.kitchen.placeOrder('sup-veg', 3000)`); // 4.37×3000=13110，账期付
  ev(g, 'kitchenDayTick(580)');
  const deal = ev(g, `kitchenState().deals.find(d => d.kind === 'framework')`);
  expect(deal.state).toBe('已到期');
  expect(deal.rebate).toBe(66); // 13230×0.5%
  expect(deal.refund).toBe(265);
  expect(cash(g)).toBe(before - 13110 + 66);

  const g2 = newGame();
  const before2 = cash(g2);
  ev(g2, `GAME.mut.kitchen.signFramework('sup-spice', 3000)`);
  ev(g2, 'kitchenDayTick(580)');
  const deal2 = ev(g2, `kitchenState().deals.find(d => d.kind === 'framework')`);
  expect(deal2.penalty).toBe(2095); // 2400×17.46×5%
  expect(cash(g2)).toBe(before2 - 2095); // 保证金 1048 + 现付 1047
});

test('竞价采购：四家报价评标推荐，定标即下单挂应付，不能重复定标；过期作废', () => {
  const g = newGame();
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.openBid('肉类', 300)`);
  expect(r.ok).toBe(true);
  expect(r.tender.bidders.length).toBe(4);
  const rec = r.tender.bidders[r.tender.recommended];
  expect(rec.score).toBe(Math.max(...r.tender.bidders.map(b => b.score)));
  const award = ev(g, `GAME.mut.kitchen.awardBid('${r.tender.id}')`);
  expect(award.ok).toBe(true);
  expect(award.order.amount).toBe(Math.round(rec.unitPrice * 300));
  expect(cash(g)).toBe(before); // 都有账期，定标不付现款
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().payableSum')).toBe(award.order.amount);
  expect(ev(g, `GAME.mut.kitchen.awardBid('${r.tender.id}').ok`)).toBe(false);
  // 独家期内开不了竞标
  ev(g, `GAME.mut.kitchen.signExclusive('sup-veg', 90)`);
  expect(ev(g, `GAME.mut.kitchen.openBid('蔬菜', 100).ok`)).toBe(false);
  // 过期
  const g2 = newGame();
  const b2 = ev(g2, `GAME.mut.kitchen.openBid('蔬菜', 100)`);
  ev(g2, 'kitchenDayTick(218)');
  expect(ev(g2, `kitchenState().supply.bids[0].state`)).toBe('已过期');
  expect(ev(g2, `GAME.mut.kitchen.awardBid('${b2.tender.id}').ok`)).toBe(false);
});

test('竞标没选低价进舞弊监控；大额年框与专供安排同样上榜', () => {
  const g = newGame();
  const r = ev(g, `GAME.mut.kitchen.openBid('肉类', 300)`);
  ev(g, `var t = kitchenState().supply.bids[0];
    t.bidders[t.recommended].unitPrice = 10;
    t.bidders[(t.recommended + 1) % 4].unitPrice = 12;`);
  const other = (r.tender.recommended + 1) % 4;
  ev(g, `GAME.mut.kitchen.awardBid('${r.tender.id}', ${other})`);
  ev(g, `GAME.mut.kitchen.signFramework('sup-grain', 30000)`); // 货值 30000×3.4=102000 不够线，换肉类验证在下
  const g2 = newGame();
  ev(g2, `GAME.mut.kitchen.signFramework('sup-meat', 30000)`); // 535500 过线
  ev(g2, `GAME.mut.kitchen.upgradePartner('sup-veg')`);
  ev(g2, `GAME.mut.kitchen.setPartnerCategory('sup-veg', true)`);
  const flags = ev(g, 'GAME.sel.kitchenFraudFlags()');
  expect(flags.some(f => f.kind === '竞标未选低价' && f.level === '高')).toBe(true);
  const flags2 = ev(g2, 'GAME.sel.kitchenFraudFlags()');
  expect(flags2.some(f => f.kind === '大额年框承诺')).toBe(true);
  expect(flags2.some(f => f.kind === '专供安排')).toBe(true);
});

test('战略合作：优待随关系演算、账期加天不涨价、联合研发出结果、关系凉了降级', () => {
  const g = newGame();
  const up = ev(g, `GAME.mut.kitchen.upgradePartner('sup-meat')`); // 关系 75
  expect(up.ok).toBe(true);
  expect(up.disc).toBe(0.0075); // 1.5% × (75-50)/50
  expect(ev(g, `GAME.sel.kitchenSupplyUnitPrice('sup-meat')`)).toBe(17.72);
  const order = ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 100)`);
  expect(order.order.termsDays).toBe(45); // 38+7
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().payables[0].dueDay')).toBe(259);
  // 深度合作要先做完联合研发
  ev(g, `kitchenSupplierById('sup-meat').rel = 90`);
  expect(ev(g, `GAME.mut.kitchen.upgradePartner('sup-meat').ok`)).toBe(false);
  const before = cash(g);
  const joint = ev(g, `GAME.mut.kitchen.startJointRd('sup-meat')`);
  expect(joint.ok).toBe(true);
  expect(cash(g)).toBe(before - 40000);
  ev(g, 'kitchenDayTick(244)');
  expect(ev(g, `kitchenSupplierById('sup-meat').jointDone`)).toBe(1);
  expect(ev(g, `kitchenSupplierById('sup-meat').qualityScore`)).toBe(99); // 95+5 封顶
  const up2 = ev(g, `GAME.mut.kitchen.upgradePartner('sup-meat')`);
  expect(up2.ok).toBe(true);
  expect(up2.disc).toBeGreaterThan(0.02);
  // 关系跌破线降级
  ev(g, `kitchenSupplierById('sup-meat').rel = 40`);
  ev(g, 'kitchenDayTick(245)');
  expect(ev(g, `kitchenSupplierById('sup-meat').partnerLevel`)).toBe(1);
});

test('专供品类：包下后开不了竞标，解了恢复', () => {
  const g = newGame();
  expect(ev(g, `GAME.mut.kitchen.setPartnerCategory('sup-veg', true).ok`)).toBe(false); // 还不是伙伴
  ev(g, `GAME.mut.kitchen.upgradePartner('sup-veg')`);
  expect(ev(g, `GAME.mut.kitchen.setPartnerCategory('sup-veg', true).ok`)).toBe(true);
  expect(ev(g, `GAME.mut.kitchen.openBid('蔬菜', 100).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.kitchen.placeOrder('sup-veg', 100).ok`)).toBe(true); // 专供的这家照常订
  ev(g, `GAME.mut.kitchen.setPartnerCategory('sup-veg', false)`);
  expect(ev(g, `GAME.mut.kitchen.openBid('蔬菜', 100).ok`)).toBe(true);
});

test('原料涨价预警与囤货：预警不花钱，囤货付仓储费走正常下单账', () => {
  const g = newGame();
  ev(g, `var _p = { '五花肉（冷鲜）': 17.5 }; dishInvUnitPrice = function (inv) { return _p[inv] || 10; };`);
  ev(g, 'kitchenDayTick(215)');
  const before = cash(g);
  ev(g, `_p['五花肉（冷鲜）'] = 20;`);
  ev(g, 'kitchenDayTick(222)');
  const ov = ev(g, 'GAME.sel.kitchenSupplyOverview()');
  expect(ov.priceAlerts.length).toBe(1);
  expect(ov.priceAlerts[0].inv).toBe('五花肉（冷鲜）');
  expect(cash(g)).toBe(before); // 预警本身不扣钱
  const r = ev(g, `GAME.mut.kitchen.stockpile('五花肉（冷鲜）', 300)`);
  expect(r.ok).toBe(true);
  expect(r.fee).toBe(92); // 20.4×300×1.5%
  expect(cash(g)).toBe(before - 92);
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().payableSum')).toBe(6120); // 20.4×300 挂账期
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().priceAlerts.length')).toBe(0); // 已应对
});

test('涨价联动菜单调价与替代料：走菜品侧真改价、真换配方', () => {
  const g = newGame(true);
  ev(g, 'dishState()');
  ev(g, `var _p = { '五花肉（冷鲜）': 17.5, '鸡蛋': 5.05, '青菜（时令）': 4.5, '辣椒（干）': 18, '花椒': 32, '鸡精/调味包': 1.1, '大米（东北）': 3.2, '面粉（高筋）': 3.4, '食用油（大豆）': 9.7, '冻品虾仁': 26 };
    dishInvUnitPrice = function (inv) { return _p[inv] || 10; };`);
  ev(g, 'kitchenDayTick(215)');
  ev(g, `_p['五花肉（冷鲜）'] = 22;`);
  ev(g, 'kitchenDayTick(222)');
  const advice = ev(g, `GAME.sel.kitchenMenuPriceAdvice('五花肉（冷鲜）')`);
  expect(advice.length).toBeGreaterThan(0);
  expect(advice[0].costUpPerServing).toBeGreaterThan(0);
  const applied = ev(g, `GAME.mut.kitchen.applyMenuPriceAdvice('五花肉（冷鲜）')`);
  expect(applied.ok).toBe(true);
  expect(applied.changed[0].suggestedPrice).toBeGreaterThan(applied.changed[0].price);
  expect(ev(g, `dishById('${applied.changed[0].dishId}').price`)).toBe(applied.changed[0].suggestedPrice);

  const g2 = newGame(true);
  ev(g2, `GAME.state.inventory.items = [['五花肉（冷鲜）','50000 斤','120 斤'],['鸡蛋','80000 个','300 个'],['食用油（大豆）','20000 升','60 升'],['面粉（高筋）','30000 斤','90 斤'],['大米（东北）','40000 斤','150 斤'],['青菜（时令）','20000 斤','200 斤'],['辣椒（干）','5000 斤','10 斤'],['花椒','2000 斤','4 斤'],['鸡精/调味包','60000 包','200 包'],['冻品虾仁','8000 斤','20 斤']]`);
  ev(g2, 'dishState()');
  const subs = ev(g2, `GAME.sel.kitchenSubstituteOptions('五花肉（冷鲜）')`);
  expect(subs.length).toBeGreaterThan(0);
  const r = ev(g2, `GAME.mut.kitchen.applySubstitute('${subs[0].dishId}', '五花肉（冷鲜）', '${subs[0].toInv}')`);
  expect(r.ok).toBe(true);
});

test('断供索赔：普通供货赔得少、年框期内按合同赔，只赔一次', () => {
  const g = newGame();
  const o = ev(g, `GAME.mut.kitchen.triggerOutage('sup-meat', 3, '冷库检修')`);
  const before = cash(g);
  const claim = ev(g, `GAME.mut.kitchen.claimOutageCompensation('${o.id}')`);
  expect(claim.amount).toBe(315); // 300×17.5×3×2%
  expect(cash(g)).toBe(before + 315);
  expect(ev(g, `GAME.mut.kitchen.claimOutageCompensation('${o.id}').ok`)).toBe(false);

  const g2 = newGame();
  ev(g2, `GAME.mut.kitchen.signFramework('sup-meat', 12000)`);
  const o2 = ev(g2, `GAME.mut.kitchen.triggerOutage('sup-meat', 3, '停产')`);
  const claim2 = ev(g2, `GAME.mut.kitchen.claimOutageCompensation('${o2.id}')`);
  expect(claim2.amount).toBe(788); // 300×17.5×3×5%
  expect(claim2.hasContract).toBe(true);
  expect(ev(g2, 'GAME.sel.kitchenSupplyOverview().frameworks[0].outageDays')).toBe(3);
});

test('质量退货索赔：先抵应付不进现金、库存真减、记过降分，不能重复索赔', () => {
  const g = newGame();
  ev(g, `GAME.state.inventory.items = [['五花肉（冷鲜）', '1,000 kg', '100 kg/天', 10, '正常']]`);
  ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 300)`);
  ev(g, 'kitchenDayTick(216)');
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('1,300 kg');
  const qc = ev(g, `GAME.mut.kitchen.reportQualityIssue('sup-meat', 100)`);
  expect(qc.qualityCase.claim).toBe(2142); // 100×17.85×1.2
  const before = cash(g);
  const settle = ev(g, `GAME.mut.kitchen.settleQualityCase('${qc.qualityCase.id}', 'return')`);
  expect(settle.offsetPayable).toBe(2142);
  expect(settle.cashIn).toBe(0);
  expect(cash(g)).toBe(before); // 抵账不重复进现金
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().payableSum')).toBe(5355 - 2142);
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('1,200 kg');
  expect(ev(g, `kitchenSupplierById('sup-meat').strikes`)).toBe(1);
  expect(ev(g, `GAME.mut.kitchen.settleQualityCase('${qc.qualityCase.id}', 'return').ok`)).toBe(false);
  // 留用折价：只赔三成进现金
  const qc2 = ev(g, `GAME.mut.kitchen.reportQualityIssue('sup-veg', 100)`);
  const keep = ev(g, `GAME.mut.kitchen.settleQualityCase('${qc2.qualityCase.id}', 'keep')`);
  expect(keep.amount).toBe(132); // 100×4.41×30%
  expect(cash(g)).toBe(before + 132);
});

test('批次不合格自动进质量账；整改验收过消记过；记过攒够淘汰换备选', () => {
  const g = newGame();
  ev(g, `kitchenState().batches.push({ id: 'LOT-TEST-001', kind: 'LOT', ingredient: '五花肉（冷鲜）',
    supplier: '白云肉联食品', qty: 50, leftQty: 50, day: 214, qa: '不合格', status: '封存', storeId: 1 })`);
  ev(g, 'kitchenDayTick(215)');
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().qualityCases.length')).toBe(1);
  ev(g, 'kitchenDayTick(216)');
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().qualityCases.length')).toBe(1); // 不重复报
  const qc = ev(g, 'GAME.sel.kitchenSupplyOverview().qualityCases[0]');
  ev(g, `GAME.mut.kitchen.settleQualityCase('${qc.id}', 'return')`);
  expect(ev(g, `kitchenSupplierById('sup-meat').strikes`)).toBe(1);
  const before = cash(g);
  expect(ev(g, `GAME.mut.kitchen.demandRectification('sup-meat').ok`)).toBe(true);
  expect(cash(g)).toBe(before - 3000);
  ev(g, 'kitchenDayTick(247)');
  expect(ev(g, `kitchenSupplierById('sup-meat').strikes`)).toBe(0);
  expect(ev(g, `kitchenSupplierById('sup-meat').qualityScore`)).toBe(98); // 95-3+6

  const g2 = newGame();
  ev(g2, `GAME.mut.kitchen.signExclusive('sup-meat', 90)`);
  for (let i = 0; i < 2; i++) {
    const c = ev(g2, `GAME.mut.kitchen.reportQualityIssue('sup-meat', 50)`);
    ev(g2, `GAME.mut.kitchen.settleQualityCase('${c.qualityCase.id}', 'keep')`);
  }
  const before2 = cash(g2);
  const elim = ev(g2, `GAME.mut.kitchen.eliminateSupplier('sup-meat')`);
  expect(elim.ok).toBe(true);
  expect(elim.replacement).toBe('顺德食材供应');
  expect(elim.refunded).toBe(20000); // 独家保证金全退
  expect(cash(g2)).toBe(before2 + 20000);
  expect(ev(g2, `GAME.sel.kitchenSupplyUnitPrice('sup-meat')`)).toBe(18.2); // 17.5×1.04
  expect(ev(g2, `GAME.mut.kitchen.placeOrder('sup-meat', 100).ok`)).toBe(true); // 替补照常供货
});

test('供应商合作页新入口齐全；存档往返带走年框/竞标/质量账', () => {
  const g = newGame();
  ev(g, `GAME.mut.kitchen.signFramework('sup-meat', 12000)`);
  ev(g, `GAME.mut.kitchen.openBid('蔬菜', 300)`);
  ev(g, `GAME.mut.kitchen.reportQualityIssue('sup-sea', 80)`);
  const html = ev(g, `var _b = { innerHTML: '', querySelector: function () { return null; }, querySelectorAll: function () { return []; } };
    kitchenTabSupply(_b, null, null, null); _b.innerHTML;`);
  for (const t of ['签年框', '开竞标比价', '升战略合作', '等着定标的竞标', '定给这家', '质量问题等处置', '退货索赔', '下整改通知']) {
    expect(html).toContain(t);
  }
  for (const bad of ['状态机', '决策引擎', '模型口径', '工作台皮肤']) expect(html).not.toContain(bad);
  const round = ev(g, 'JSON.parse(JSON.stringify(GAME.state.kitchen))');
  expect(round.deals.some(d => d.kind === 'framework' && d.state === '生效')).toBe(true);
  expect(round.supply.bids.length).toBe(1);
  expect(round.supply.qualityCases.length).toBe(1);
});
