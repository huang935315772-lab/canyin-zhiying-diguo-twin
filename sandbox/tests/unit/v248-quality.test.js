/* v2.48 质量深化二期：供应商质量审核 / 门店食安星级 / 追溯扩到门店出品。
 * 全部真账、不双计；默认开局零变化、老档懒补齐、现金不够拒绝零副作用。 */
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
  ev(g, 'GAME.mut.money.borrowOp385(3000000)');
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');

test('默认开局零变化：星级因子恒 1、追溯 0 档、自动审核关、推进不动现金', () => {
  const g = newGame();
  const ov = ev(g, 'GAME.sel.kitchenQualityOverview()');
  expect(ov.autoAudit).toBe(false);
  expect(ov.trace.level).toBe(0);
  expect(ov.stars.length).toBeGreaterThan(0);
  expect(ov.stars.every(x => x.factor === 1 && x.stars === x.baseStars)).toBe(true);
  expect(ov.audits.every(a => a.lastDay === 0 && !a.suspended && a.passRate === 1)).toBe(true);
  const before = cash(g);
  ev(g, 'qualityV248Tick(230)');
  ev(g, 'qualityV248Tick(230)'); // 同日幂等
  expect(cash(g)).toBe(before);
});

test('审核合格：真扣费、质量分涨、留痕，突击比定期贵', () => {
  const g = newGame();
  const q0 = ev(g, `kitchenSupplierById('sup-veg').qualityScore`);
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.auditSupplier('sup-veg', '定期')`);
  expect(r.ok).toBe(true);
  expect(r.level).toBe('合格');
  expect(r.fee).toBe(4000);
  expect(cash(g)).toBe(before - 4000);
  expect(ev(g, `kitchenSupplierById('sup-veg').qualityScore`)).toBe(Math.min(99, q0 + 2));
  expect(ev(g, `kitchenState().ledger.some(e => e.kind === '供应商质量审核' && e.amount === 4000)`)).toBe(true);
  const r2 = ev(g, `GAME.mut.kitchen.auditSupplier('sup-meat', '突击')`);
  expect(r2.fee).toBe(6500);
});

test('审核一般问题：整改真扣等工期，验收回补消记过，复审合格', () => {
  const g = newGame();
  ev(g, `var s = kitchenSupplierById('sup-veg'); s.qualityScore = 70; s.onTime = 85; s.rel = 60; s.strikes = 0;`);
  const r = ev(g, `GAME.mut.kitchen.auditSupplier('sup-veg', '突击')`);
  expect(r.level).toBe('一般');
  expect(ev(g, `kitchenSupplierById('sup-veg').qualityScore`)).toBe(68);
  const before = cash(g);
  const rect = ev(g, `GAME.mut.kitchen.rectifySupplierAudit('sup-veg')`);
  expect(rect.ok).toBe(true);
  expect(rect.cost).toBe(5000);
  expect(cash(g)).toBe(before - 5000);
  // 整改中不能复审、不能重复整改
  expect(ev(g, `GAME.mut.kitchen.auditSupplier('sup-veg', '定期').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.kitchen.rectifySupplierAudit('sup-veg').ok`)).toBe(false);
  ev(g, `qualityV248Tick(${rect.dueDay})`);
  expect(ev(g, `kitchenSupplierById('sup-veg').qualityScore`)).toBe(80); // 68 + 回补 12
  const re = ev(g, `GAME.mut.kitchen.auditSupplier('sup-veg', '定期')`);
  expect(re.level).toBe('合格');
  expect(ev(g, `GAME.sel.kitchenSupplierAudits().find(a => a.id === 'sup-veg').finding`)).toBe(null);
});

test('审核严重问题：记过、暂停供货真挡下单、降 C 级、合格率跌；整改验收恢复供货', () => {
  const g = newGame();
  ev(g, `var s = kitchenSupplierById('sup-veg'); s.qualityScore = 50; s.onTime = 70; s.rel = 40; s.strikes = 1;`);
  const r = ev(g, `GAME.mut.kitchen.auditSupplier('sup-veg', '突击')`);
  expect(r.level).toBe('严重');
  expect(r.suspendedUntil).toBe(214 + 14);
  expect(ev(g, `kitchenSupplierById('sup-veg').strikes`)).toBe(2);
  expect(ev(g, `GAME.sel.kitchenSupplierGrades().find(x => x.id === 'sup-veg').grade`)).toBe('C');
  expect(r.passRate).toBeLessThan(1); // 质量分跌破线，来货合格率跟着跌（同一口径）
  const blocked = ev(g, `GAME.mut.kitchen.placeOrder('sup-veg', 100)`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toContain('暂停供货');
  // 记过攒够，已可走既有淘汰换备选
  expect(ev(g, `GAME.sel.kitchenSupplierGrades().find(x => x.id === 'sup-veg').canEliminate`)).toBe(true);
  const rect = ev(g, `GAME.mut.kitchen.rectifySupplierAudit('sup-veg')`);
  expect(rect.cost).toBe(25000);
  ev(g, `qualityV248Tick(${rect.dueDay})`);
  expect(ev(g, `kitchenSupplierById('sup-veg').strikes`)).toBe(1); // 验收消一笔
  expect(ev(g, `GAME.mut.kitchen.placeOrder('sup-veg', 100).ok`)).toBe(true); // 恢复供货
});

test('定期审核到期：默认只提醒不扣钱，开了自动派人才真扣', () => {
  const g = newGame();
  const due = ev(g, `GAME.sel.kitchenSupplierAudits().find(a => a.id === 'sup-veg').nextDueDay`);
  const before = cash(g);
  ev(g, `qualityV248Tick(${due})`);
  expect(cash(g)).toBe(before);
  expect(ev(g, `GAME.sel.kitchenSupplierAudits().find(a => a.id === 'sup-veg').lastDay`)).toBe(0);
  ev(g, 'GAME.mut.kitchen.setSupplierAuditAuto(true)');
  ev(g, `kitchenState().v248.supAudit['sup-veg'].nextDueDay = ${due + 1}`);
  ev(g, `qualityV248Tick(${due + 1})`);
  const a = ev(g, `GAME.sel.kitchenSupplierAudits().find(a => a.id === 'sup-veg')`);
  expect(a.lastDay).toBe(due + 1);
  expect(a.lastMode).toBe('定期');
  expect(cash(g)).toBeLessThan(before);
});

test('星级公示与升星：投入真扣、卫生真涨、验收升星、因子封顶单一出口', () => {
  const g = newGame();
  const s0 = ev(g, 'GAME.sel.kitchenStoreStars()[0]');
  expect(s0.stars).toBe(4); // 卫生 80 分公示四星
  expect(s0.factor).toBe(1);
  const before = cash(g);
  const inv = ev(g, `GAME.mut.kitchen.investStoreStar(${JSON.stringify(s0.storeId)})`);
  expect(inv.ok).toBe(true);
  expect(inv.cost).toBe(8000 * 4);
  expect(cash(g)).toBe(before - inv.cost);
  expect(ev(g, `GAME.mut.kitchen.investStoreStar(${JSON.stringify(s0.storeId)}).ok`)).toBe(false); // 整改中不重复投
  ev(g, `qualityV248Tick(${inv.dueDay})`);
  const s1 = ev(g, 'GAME.sel.kitchenStoreStars()[0]');
  expect(s1.parts.health).toBe(90);
  expect(s1.stars).toBe(5);
  expect(s1.factor).toBe(1.02); // 相对开局四星 +2%
  expect(ev(g, `GAME.sel.kitchenStoreStarFactor(${JSON.stringify(s0.storeId)})`)).toBe(1.02);
});

test('掉星预警整改期：先预警不掉星，期满没改回来才掉，因子封顶 -6%', () => {
  const g = newGame();
  ev(g, 'GAME.sel.kitchenStoreStars()'); // 开局先公示四星
  ev(g, 'GAME.state.stores.list[0].health = 55');
  ev(g, 'qualityV248Tick(215)');
  let s = ev(g, 'GAME.sel.kitchenStoreStars()[0]');
  expect(s.stars).toBe(4); // 预警期公示不变
  expect(s.warnUntil).toBe(215 + 14);
  expect(s.targetStars).toBe(1);
  ev(g, 'qualityV248Tick(229)');
  s = ev(g, 'GAME.sel.kitchenStoreStars()[0]');
  expect(s.stars).toBe(1);
  expect(s.factor).toBe(0.94); // 差 3 星本应 -6%，正好封顶
  expect(s.history.some(h => h.to === 1)).toBe(true);
});

test('预警期投入整改：验收后评级回来，保住星级不掉', () => {
  const g = newGame();
  ev(g, 'GAME.sel.kitchenStoreStars()');
  ev(g, 'GAME.state.stores.list[0].health = 72'); // 评级三星，公示四星
  ev(g, 'qualityV248Tick(215)');
  expect(ev(g, 'GAME.sel.kitchenStoreStars()[0].warnUntil')).toBe(229);
  const inv = ev(g, 'GAME.mut.kitchen.investStoreStar(GAME.state.stores.list[0].id)');
  expect(inv.ok).toBe(true);
  ev(g, `qualityV248Tick(${inv.dueDay})`); // 卫生 72+10=82，回到四星评级
  const s = ev(g, 'GAME.sel.kitchenStoreStars()[0]');
  expect(s.stars).toBe(4);
  expect(s.warnUntil).toBe(0);
  ev(g, 'qualityV248Tick(235)');
  expect(ev(g, 'GAME.sel.kitchenStoreStars()[0].stars')).toBe(4);
});

test('星级评级读真店况：飞检低分、投诉、超温报警都压分', () => {
  const g = newGame();
  const base = ev(g, 'GAME.sel.kitchenStoreStars()[0].score');
  ev(g, `GAME.state.cross = GAME.state.cross || {}; GAME.state.cross.qa = { inspections: [{ id: 'i1', kind: '飞检', day: 214, storeId: GAME.state.stores.list[0].id, score: 60, level: '较重', findings: [] }],
    issues: [{ id: 'q1', storeId: GAME.state.stores.list[0].id, level: '较重', status: '待整改' }] };
    GAME.state.customers = { complaints: [{ id: 'c1', storeId: GAME.state.stores.list[0].id, day: 214 }, { id: 'c2', storeId: GAME.state.stores.list[0].id, day: 213 }] };`);
  ev(g, `kitchenState().batches.push({ id: 'PROC-HOT', kind: 'PROC', lots: [], sku: 'semi-veg', qty: 100, leftQty: 100, day: 214, expiresDay: 216, status: '正常', qa: '合格',
    deliveries: [{ storeId: GAME.state.stores.list[0].id, qty: 100, day: 214 }] })`);
  ev(g, `GAME.mut.kitchen.recordTemp('PROC-HOT', 11)`);
  const s = ev(g, 'GAME.sel.kitchenStoreStars()[0]');
  // 卫生80 与飞检60 各半 = 70，未结较重问题 -6，投诉 2 起 -6，超温 1 批 -4 → 54
  expect(s.score).toBe(54);
  expect(s.score).toBeLessThan(base);
  expect(s.parts).toMatchObject({ inspection: 60, complaints: 2, tempAlarms: 1, openIssues: 1 });
});

test('追溯升级：分档真扣、月维护真扣、出品登记查得到菜与销量', () => {
  const g = newGame();
  const before = cash(g);
  const up = ev(g, 'GAME.mut.kitchen.investTrace()');
  expect(up.ok).toBe(true);
  expect(up.level).toBe(1);
  expect(cash(g)).toBe(before - 60000);
  ev(g, `kitchenState().batches.push({ id: 'PROC-T9', kind: 'PROC', lots: ['LOT-X'], sku: 'semi-veg', qty: 1000, leftQty: 1000, day: 214, expiresDay: 216, status: '正常', qa: '合格',
    deliveries: [{ storeId: GAME.state.stores.list[0].id, qty: 1000, day: 214 }] })`);
  const rec = ev(g, `GAME.mut.kitchen.recordServing('PROC-T9', GAME.state.stores.list[0].id, '时令小炒拼盘', 1000, 800)`);
  expect(rec.ok).toBe(true);
  const trace = ev(g, `GAME.sel.kitchenDishTrace('PROC-T9')`);
  expect(trace.lots).toEqual(['LOT-X']);
  expect(trace.soldQty).toBe(800);
  expect(trace.leftQty).toBe(200);
  expect(trace.servings[0].dishName).toBe('时令小炒拼盘');
  ev(g, 'qualityV248Tick(244)'); // 满 30 天维护
  const upkeep = ev(g, `kitchenState().ledger.filter(e => e.kind === '追溯维护')`);
  expect(upkeep.length).toBe(1);
  expect(upkeep[0].amount).toBe(1500);
});

test('精准召回只收没卖掉的，运回费率随档降；没登记照旧整批召回', () => {
  const g = newGame();
  ev(g, 'GAME.mut.kitchen.investTrace()');
  ev(g, 'GAME.mut.kitchen.investTrace()'); // 2 档，运回 4%
  ev(g, `kitchenState().batches.push({ id: 'PROC-R1', kind: 'PROC', lots: [], sku: 'semi-veg', qty: 1000, leftQty: 1000, day: 214, expiresDay: 216, status: '正常', qa: '合格',
    deliveries: [{ storeId: GAME.state.stores.list[0].id, qty: 1000, day: 214 }] })`);
  ev(g, `GAME.mut.kitchen.recordServing('PROC-R1', GAME.state.stores.list[0].id, '时令小炒拼盘', 1000, 800)`);
  const unit = ev(g, `kitchenBatchUnitPrice(kitchenBatchById('PROC-R1'), 214)`);
  const before = cash(g);
  const r = ev(g, `GAME.mut.kitchen.preciseRecall('PROC-R1')`);
  expect(r.ok).toBe(true);
  expect(r.precise).toBe(true);
  expect(r.scrappedValue).toBe(Math.round(200 * unit)); // 只报废没卖掉的 200 份
  expect(r.reverseFee).toBe(Math.round(r.scrappedValue * 0.04));
  expect(cash(g)).toBe(before - r.loss);
  expect(ev(g, `kitchenBatchById('PROC-R1').status`)).toBe('销毁');
  // 没登记的批次：照旧整批召回（8% 运回）
  ev(g, `kitchenState().batches.push({ id: 'PROC-R2', kind: 'PROC', lots: [], sku: 'semi-veg', qty: 500, leftQty: 500, day: 214, expiresDay: 216, status: '正常', qa: '合格',
    deliveries: [{ storeId: GAME.state.stores.list[0].id, qty: 500, day: 214 }] })`);
  const r2 = ev(g, `GAME.mut.kitchen.preciseRecall('PROC-R2')`);
  expect(r2.precise).toBe(false);
  expect(r2.scrappedValue).toBe(Math.round(500 * unit));
  expect(r2.reverseFee).toBe(Math.round(r2.scrappedValue * 0.08));
});

test('现金不够：审核 / 整改 / 升星 / 追溯升级全拒绝且零副作用', () => {
  const g = newGame();
  ev(g, `var s = kitchenSupplierById('sup-veg'); s.qualityScore = 70; s.onTime = 85; s.rel = 60;`);
  ev(g, `GAME.mut.kitchen.auditSupplier('sup-veg', '定期')`); // 先查出一般问题
  ev(g, 'GAME.state.money.cash = 0');
  const q = ev(g, `kitchenSupplierById('sup-veg').qualityScore`);
  expect(ev(g, `GAME.mut.kitchen.auditSupplier('sup-meat', '定期').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.kitchen.rectifySupplierAudit('sup-veg').ok`)).toBe(false);
  expect(ev(g, 'GAME.mut.kitchen.investStoreStar(GAME.state.stores.list[0].id).ok')).toBe(false);
  expect(ev(g, 'GAME.mut.kitchen.investTrace().ok')).toBe(false);
  expect(cash(g)).toBe(0);
  expect(ev(g, `kitchenSupplierById('sup-veg').qualityScore`)).toBe(q);
  expect(ev(g, `GAME.sel.kitchenSupplierAudits().find(a => a.id === 'sup-veg').finding.state`)).toBe('待整改');
  expect(ev(g, 'GAME.sel.kitchenTraceLevel().level')).toBe(0);
  expect(ev(g, 'GAME.sel.kitchenStoreStars()[0].invest')).toBe(null);
});

test('老档懒补齐：删掉 v248 域后补空与开局星，不动现金不造历史', () => {
  const g = newGame();
  ev(g, 'GAME.sel.kitchenQualityOverview()');
  const before = cash(g);
  ev(g, 'delete GAME.state.kitchen.v248');
  const ov = ev(g, 'GAME.sel.kitchenQualityOverview()');
  expect(ov.trace.level).toBe(0);
  expect(ov.trace.servings.length).toBe(0);
  expect(ov.audits.every(a => a.lastDay === 0 && a.history.length === 0)).toBe(true);
  expect(ov.stars.every(x => x.factor === 1 && x.history.length === 1)).toBe(true);
  expect(cash(g)).toBe(before);
});

test('界面入口渲染：门店食安页与追溯卡文案只写店里厂里的事', () => {
  const g = newGame();
  const html = ev(g, `var el = { innerHTML: '', querySelectorAll: function () { return []; } };
    kitchenTabQuality(el, null, null, null); el.innerHTML`);
  expect(html).toContain('各店门口挂几颗星');
  expect(html).toContain('4 星');
  const trace = ev(g, 'kitchenTraceHtml()');
  expect(trace).toContain('这批货最后做成了什么菜');
  for (const bad of ['GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM', '模型口径', '内部模型', '指挥中心', '工作台皮肤']) {
    expect(html + trace).not.toContain(bad);
  }
});
