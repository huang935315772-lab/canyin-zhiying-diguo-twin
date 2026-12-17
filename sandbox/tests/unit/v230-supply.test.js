/* v2.30 供应链深水区：账期谈判 / 独家供应 / 原料锁价 / 断供应急替代。
 * 加载方式同 v228-kitchen.test.js（createGame + vm 直载模块）。
 * 单价走兜底市价表（五花肉 17.5 / 青菜 4.5），锁价涨跌用桩价验证结算。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() {
  const g = createGame(); load(g, 'geobase.js'); load(g, 'kitchen/kitchen.js');
  ev(g, 'GAME.mut.money.borrowOp385(2000000)');
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');

test('名册种子与到手价：六家沿用现有口径，账期锚 38 天，老档缺字段补齐', () => {
  const g = newGame();
  const ov = ev(g, 'GAME.sel.kitchenSupplyOverview()');
  expect(ov.suppliers.length).toBe(6);
  const meat = ov.suppliers.find(s => s.id === 'sup-meat');
  expect(meat.name).toBe('白云肉联食品');
  expect(meat.termsDays).toBe(38);
  expect(meat.spot).toBe(17.5);
  expect(meat.unitPrice).toBe(17.85); // 17.5 × 价格指数 1.02 × 账期系数 1
  // 老档：suppliers 空、supply 缺失 → 补种子与空账，不造欠款历史
  ev(g, 'GAME.state.kitchen.suppliers = []; delete GAME.state.kitchen.supply;');
  const ov2 = ev(g, 'GAME.sel.kitchenSupplyOverview()');
  expect(ov2.suppliers.length).toBe(6);
  expect(ov2.payableSum).toBe(0);
  expect(ov2.flags.length).toBe(0);
});

test('账期谈判：延长涨价伤关系、缩短降价升关系、提过头只肯到上限、谈完有冷却', () => {
  const g = newGame();
  const r = ev(g, `GAME.mut.kitchen.negotiateTerms('sup-meat', 60)`);
  expect(r.ok).toBe(true);
  expect(r.termsDays).toBe(60);
  expect(r.unitPrice).toBe(18.16); // 17.85 × (1 + 22×0.08%)
  expect(r.rel).toBe(72);          // 75 − 3
  const again = ev(g, `GAME.mut.kitchen.negotiateTerms('sup-meat', 30)`);
  expect(again.ok).toBe(false);    // 14 天冷却
  expect(again.reason).toContain('隔 14 天');
  // 粤香调味关系 68 → 上限 30+68×0.6=71 天，提 90 只肯到 71
  const counter = ev(g, `GAME.mut.kitchen.negotiateTerms('sup-spice', 90)`);
  expect(counter.ok).toBe(true);
  expect(counter.counter).toBe(true);
  expect(counter.termsDays).toBe(71);
  expect(counter.rel).toBe(61);
  // 缩短到现款：青菜到手价 4.5×0.98×(1−38×0.08%)=4.28，关系 +8
  const cut = ev(g, `GAME.mut.kitchen.negotiateTerms('sup-veg', 0)`);
  expect(cut.ok).toBe(true);
  expect(cut.unitPrice).toBe(4.28);
  expect(cut.rel).toBe(83);
});

test('下单真账：账期内挂应付、到货进库存、到期自动付款且关系 +1', () => {
  const g = newGame();
  ev(g, `GAME.state.inventory.items = [['五花肉（冷鲜）', '1,000 kg', '100 kg/天', 10, '正常']]`);
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 300)`);
  expect(r.ok).toBe(true);
  expect(r.order.amount).toBe(5355); // 17.85 × 300
  expect(r.order.arriveDay).toBe(216);
  expect(cash(g)).toBe(before);      // 有账期，下单不付钱
  const ov = ev(g, 'GAME.sel.kitchenSupplyOverview()');
  expect(ov.payableSum).toBe(5355);
  expect(ov.payables[0].dueDay).toBe(252); // 214 + 38
  ev(g, 'kitchenDayTick(216)');
  expect(ev(g, `GAME.state.inventory.items[0][1]`)).toBe('1,300 kg');
  expect(cash(g)).toBe(before);
  ev(g, 'kitchenDayTick(252)');
  expect(cash(g)).toBe(before - 5355);
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().payableSum')).toBe(0);
  expect(ev(g, `kitchenSupplierById('sup-meat').rel`)).toBe(76); // 守时 +1
  expect(ev(g, `kitchenSupplierById('sup-meat').totalPaid`)).toBe(5355);
});

test('现款下单当场付；逾期罚息、关系受损，补上现金后连罚息付清', () => {
  const g = newGame();
  ev(g, `GAME.mut.kitchen.negotiateTerms('sup-veg', 0)`);
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.placeOrder('sup-veg', 100)`);
  expect(r.order.amount).toBe(428); // 4.28 × 100
  expect(cash(g)).toBe(before - 428);
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().payables.length')).toBe(0);
  // 逾期：订肉后把现金抽干，到期付不出
  ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 300)`);
  ev(g, 'GAME.state.money.cash = 0');
  ev(g, 'kitchenDayTick(252)');
  const p = ev(g, 'GAME.sel.kitchenSupplyOverview().payables[0]');
  expect(p.state).toBe('逾期');
  expect(p.lateFee).toBe(3); // 5355 × 万分之五 ≈ 2.68 → 3
  expect(ev(g, `kitchenSupplierById('sup-meat').rel`)).toBe(73); // 75 − 2
  ev(g, 'GAME.mut.money.borrowOp385(100000)');
  const cashBeforePay = cash(g);
  ev(g, 'kitchenDayTick(253)');
  expect(cash(g)).toBe(cashBeforePay - 5358); // 本金 + 罚息
  expect(ev(g, 'GAME.sel.kitchenSupplyOverview().payableSum')).toBe(0);
});

test('独家供应：保证金换折扣与快到货，同品类不能再签，提前解约退一半', () => {
  const g = newGame();
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.signExclusive('sup-meat', 90)`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before - 20000);
  expect(ev(g, `GAME.sel.kitchenSupplyUnitPrice('sup-meat')`)).toBe(17.14); // 17.85 × 0.96
  const dup = ev(g, `GAME.mut.kitchen.signExclusive('sup-meat', 180)`);
  expect(dup.ok).toBe(false);
  const order = ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 100)`);
  expect(order.order.arriveDay).toBe(215); // 独家优先排产，1 天到
  expect(order.order.amount).toBe(1714);
  // 关系不够签不了
  ev(g, `kitchenSupplierById('sup-frozen').rel = 50`);
  expect(ev(g, `GAME.mut.kitchen.signExclusive('sup-frozen', 90).ok`)).toBe(false);
  const end = ev(g, `GAME.mut.kitchen.endExclusive('${r.deal.id}')`);
  expect(end.ok).toBe(true);
  expect(end.refund).toBe(10000);
  expect(cash(g)).toBe(before - 10000);
  expect(ev(g, `GAME.sel.kitchenSupplyUnitPrice('sup-meat')`)).toBe(17.85); // 折扣没了
});

test('独家到期保证金全退', () => {
  const g = newGame();
  ev(g, `GAME.mut.kitchen.signExclusive('sup-veg', 90)`);
  const afterSign = cash(g);
  ev(g, 'kitchenDayTick(305)'); // 214+90=304 到期，305 日结退回
  expect(cash(g)).toBe(afterSign + 20000);
  expect(ev(g, `kitchenState().deals.find(d => d.kind === 'exclusive').state`)).toBe('已到期');
});

test('原料锁价：预付两成保证金，到期市价涨了对方补差价、保证金退回', () => {
  const g = newGame();
  ev(g, 'var _spot = 17.5; dishInvUnitPrice = function () { return _spot; };');
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.lockPrice('五花肉（冷鲜）', 1000, 30)`);
  expect(r.ok).toBe(true);
  expect(r.deal.lockPrice).toBe(17.57); // 17.5 × 1.004
  expect(r.deal.margin).toBe(3514);     // 1000×17.57×20%
  expect(cash(g)).toBe(before - 3514);
  ev(g, '_spot = 20');
  ev(g, 'kitchenDayTick(244)');
  // 差额 (20−17.57)×1000=2430 进账，保证金 3514 退回 → 净 +2430
  expect(cash(g)).toBe(before + 2430);
  const deal = ev(g, `kitchenState().deals.find(d => d.kind === 'lock')`);
  expect(deal.state).toBe('已结算');
  expect(deal.settleDiff).toBe(2430);
});

test('原料锁价：到期市价跌了我们补差价', () => {
  const g = newGame();
  ev(g, 'var _spot = 17.5; dishInvUnitPrice = function () { return _spot; };');
  const before = cash(g);
  ev(g, `GAME.mut.kitchen.lockPrice('五花肉（冷鲜）', 1000, 30)`);
  ev(g, '_spot = 15');
  ev(g, 'kitchenDayTick(244)');
  expect(cash(g)).toBe(before - 2570); // (17.57−15)×1000
});

test('断供应急：断供中下不了单，备选溢价现款顶上，溢价单独记账', () => {
  const g = newGame();
  ev(g, `GAME.state.inventory.items = [['五花肉（冷鲜）', '100 kg', '100 kg/天', 1, '告急']]`);
  const o = ev(g, `GAME.mut.kitchen.triggerOutage('sup-meat', 3, '冷库检修')`);
  expect(o.state).toBe('断供中');
  const blocked = ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 300)`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toContain('断供');
  const before = cash(g);
  const emg = ev(g, `GAME.mut.kitchen.emergencyBuy('肉类', 300, true)`);
  expect(emg.ok).toBe(true);
  expect(emg.rec.unitPrice).toBe(20.13); // 17.5 × 1.15
  expect(emg.rec.amount).toBe(6039);
  expect(emg.rec.premium).toBe(788);     // 17.5×15%×300
  expect(cash(g)).toBe(before - 6039);
  expect(ev(g, `GAME.state.inventory.items[0][1]`)).toBe('400 kg'); // 今天到，立刻进库存
  expect(ev(g, `kitchenActiveOutage('sup-meat').handled`)).toBe(true);
  // 明天到档：溢价 8%，次日日结到货
  const emg2 = ev(g, `GAME.mut.kitchen.emergencyBuy('蔬菜', 200, false)`);
  expect(emg2.rec.unitPrice).toBe(4.86); // 4.5 × 1.08
  ev(g, 'kitchenDayTick(215)');
  expect(ev(g, `GAME.state.inventory.items.some(r => r[0] === '青菜（时令）')`)).toBe(true);
  // 断供到期恢复
  ev(g, 'kitchenDayTick(217)');
  expect(ev(g, `kitchenState().supply.outages[0].state`)).toBe('已恢复');
});

test('舞弊监控视野：90 天账期与独家安排上榜，可立案进审计督办', () => {
  const g = newGame();
  ev(g, `kitchenSupplierById('sup-meat').rel = 100`);
  const nego = ev(g, `GAME.mut.kitchen.negotiateTerms('sup-meat', 90)`);
  expect(nego.ok).toBe(true);
  ev(g, `GAME.mut.kitchen.signExclusive('sup-veg', 90)`);
  const flags = ev(g, 'GAME.sel.kitchenFraudFlags()');
  const termsFlag = flags.find(f => f.kind === '异常账期');
  expect(termsFlag.level).toBe('高');
  expect(termsFlag.supplier).toBe('白云肉联食品');
  expect(flags.some(f => f.kind === '独家安排' && f.supplier === '江南果菜批发')).toBe(true);
  const filed = ev(g, `GAME.mut.kitchen.fileFraud('${termsFlag.key}')`);
  expect(filed.ok).toBe(true);
  expect(ev(g, `XTASK.some(t => t.name.indexOf('采购核查') >= 0 && t.dept === '审计风控中心')`)).toBe(true);
  expect(ev(g, `GAME.mut.kitchen.fileFraud('${termsFlag.key}').ok`)).toBe(false); // 不重复立案
});

test('供应商合作页可操作：谈账期 / 下单 / 签独家 / 锁价 / 立案按钮齐全', () => {
  const g = newGame();
  ev(g, `kitchenSupplierById('sup-meat').termsDays = 90`);
  const html = ev(g, `var _b = { innerHTML: '', querySelector: function () { return null; }, querySelectorAll: function () { return []; } };
    kitchenTabSupply(_b, null, null, null); _b.innerHTML;`);
  expect(html).toContain('白云肉联食品');
  expect(html).toContain('谈账期');
  expect(html).toContain('下单订五花肉（冷鲜）');
  expect(html).toContain('签 90 天独家');
  expect(html).toContain('把原料价先锁住');
  expect(html).toContain('立案调查');
  expect(html).not.toContain('状态机');
});

test('存档往返：供应商 / 合同 / 应付随 kitchen 域整仓进出（格式 1 不变）', () => {
  const g = newGame();
  ev(g, `GAME.mut.kitchen.negotiateTerms('sup-meat', 60)`);
  ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 100)`);
  ev(g, `GAME.mut.kitchen.signExclusive('sup-veg', 90)`);
  ev(g, `GAME.mut.kitchen.lockPrice('冻品虾仁', 200, 60)`);
  const round = ev(g, `JSON.parse(JSON.stringify(GAME.state.kitchen))`);
  expect(round.suppliers.find(s => s.id === 'sup-meat').termsDays).toBe(60);
  expect(round.supply.payables.length).toBe(1);
  expect(round.deals.filter(d => d.state === '生效').length).toBe(2);
});
