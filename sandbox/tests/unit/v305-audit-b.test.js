/* v3.05 深查 B 组：3D 装修面积分档 + 供应链真实进货 + 全域抽查。
 * 回归先红后绿：老格局小店不能借旧平面套大模板、面积小数边界
 * 不串档、坏面积不放大预算、旗舰模板不被存档清洗丢掉；证照
 * 过期下单就拦、未知供应商/未到货不能验收、验收与盘点追查
 * 退款失败零副作用、坏盘点差异不造钱、验收记录不无限膨胀、
 * 到货检出不合格与验收退货不双扣同一批。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function decorGame() {
  const g = createGame();
  load(g, 'storeops/storeops.js');
  load(g, 'storeops/decor3d.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 180, seats: 48, status: '营业中' },
    { id: 2, name: '行无疆·深圳2店', city: '深圳', area: 80, seats: 26, status: '营业中' },
    { id: 3, name: '行无疆·上海1店', city: '上海', area: 360, seats: 108, status: '营业中' },
    { id: 4, name: '行无疆·北京1店', city: '北京', area: 180, seats: 48, status: '已关店' },
  ]; GAME.mut.money.earn(10000000, 'v305注资');`);
  return g;
}
function supplyGame() {
  const g = createGame();
  load(g, 'dish/dishes.js');
  load(g, 'kitchen/kitchen.js');
  ev(g, `GAME.state.inventory.items = [
    ['五花肉（冷鲜）','1,240 斤','186 斤',6.7,'正常'],
    ['青菜（时令）','390 斤','260 斤',1.5,'告急'],
    ['冻品虾仁','160 斤','34 斤',4.7,'正常'],
    ['大米（东北）','2,150 斤','480 斤',4.5,'正常']];`);
  return g;
}
function orderArrive(g, supId, qty) {
  const r = J(g, `kitchenPlaceOrder(${JSON.stringify(supId)}, ${qty})`);
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.order.arriveDay};
    kitchenSupplyAdvance(kitchenState(), GAME.state.time.day);`);
  return r.order;
}

test('装修：老格局小店借旧平面套不进大摆法，原样保留与小摆法照常', () => {
  const g = decorGame();
  const std = J(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  put(g, '__items', std);
  ev(g, `GAME.state.stores.list[1].decor3d = { items: __items,
    appliedCost: 118800, appliedDay: 200, metrics: { cost: 118800 } };
    decor3dEnsure(GAME.state.stores.list[1]);`);
  expect(J(g, 'decor3dPlanOf(GAME.state.stores.list[1])').legacyFit).toBe(true);
  // 换一套新的标准店大小摆法（挪一件）不是老格局保留，整笔拒绝零扣款
  const moved = std.map(it => ({ ...it }));
  moved[0] = { ...moved[0], x: moved[0].x + 0, z: 2 };
  // 保证挪动后在 14×10 内不重叠：改用另一套标准摆法（撤一件加一件）
  const other = std.slice(1).concat([{ uid: 'x1', id: 'plant', x: 0, z: 0, rot: 0 }]);
  put(g, '__other', other);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = J(g, 'decor3dApply(GAME.state.stores.list[1], __other, null, null)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('小店');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(J(g, 'GAME.state.stores.list[1].decor3d.items')).toHaveLength(std.length);
  // 模板同样不串档
  put(g, '__tpl', { name: '标准摆法', items: other });
  expect(J(g, 'decor3dApplyTemplate(GAME.state.stores.list[1], __tpl)').ok).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  // 原样再应用老格局不收费、不被拒（保留既有摆法）
  put(g, '__items', std);
  const keep = J(g, 'decor3dApply(GAME.state.stores.list[1], __items, null, null)');
  expect(keep.ok).toBe(true);
  expect(keep.charged).toBe(0);
  // 小店自己的摆法照常应用并回到真实大小
  const small = J(g, 'decor3dDefaultLayout(GAME.state.stores.list[1])');
  put(g, '__small', small);
  expect(J(g, 'decor3dApply(GAME.state.stores.list[1], __small, null, null)').ok).toBe(true);
  expect(J(g, 'decor3dPlanOf(GAME.state.stores.list[1])').legacyFit).toBe(false);
});

test('装修：面积小数边界不串档，坏面积不放大预算，假店关店照拦', () => {
  const g = decorGame();
  const tierAt = a => { put(g, '__a', a); return J(g, 'decor3dPlanOf({ area: __a })').tier; };
  expect(tierAt(119.5)).toBe('small');
  expect(tierAt(199.5)).toBe('standard');
  expect(tierAt(319.5)).toBe('large');
  expect(tierAt(320)).toBe('flagship');
  // 坏档把面积写成天价，预算限额封顶到旗舰店扩面顶格口径
  ev(g, 'GAME.state.stores.list[2].area = 100000;');
  const m = J(g, 'decor3dMetrics([], GAME.state.stores.list[2])');
  expect(m.budgetLimit).toBe(150000 + 360 * 600);
  expect(m.tier).toBe('flagship');
  // 假店与已关店：应用拒绝、来客恒 1、现金不动
  const cash0 = ev(g, 'GAME.sel.cash()');
  const items = J(g, 'decor3dDefaultLayout(GAME.state.stores.list[0])');
  put(g, '__items', items);
  expect(J(g, "decor3dApply({ id: 999, area: 360, status: '营业中' }, __items, null, null)").ok).toBe(false);
  expect(J(g, 'decor3dApply(GAME.state.stores.list[3], __items, null, null)').ok).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[3])')).toBe(1);
  // 来客封顶单一出口：空摆法与塞满摆法都不出 0.92–1.10
  ev(g, 'GAME.state.stores.list[0].decor3d = { items: [], appliedCost: 0, appliedDay: 1, metrics: {} };');
  const tf0 = ev(g, 'decor3dTrafficFactor(GAME.state.stores.list[0])');
  expect(tf0).toBeGreaterThanOrEqual(0.92);
  expect(tf0).toBeLessThanOrEqual(1.10);
});

test('装修：旗舰店合法大模板存得下且存档清洗不丢', () => {
  const g = decorGame();
  load(g, 'save.js');
  // 旗舰店 22×14 里摆 150 件高脚椅（合法、超过旧标准店 140 格）
  const items = [];
  for (let z = 0; z < 14 && items.length < 150; z++)
    for (let x = 0; x < 22 && items.length < 150; x++)
      items.push({ uid: 's' + items.length, id: 'stool', x, z, rot: 0 });
  put(g, '__items', items);
  expect(J(g, "decor3dSaveTemplate('旗舰大摆法', __items, null, null)").ok).toBe(true);
  const cleaned = J(g, '_saveCleanDecorTemplates(GAME.state.decorTemplates)');
  expect(cleaned).toHaveLength(1);
  expect(cleaned[0].items).toHaveLength(150);
});

test('供应链：证照过期下单就拦，续证后照常下单', () => {
  const g = supplyGame();
  J(g, 'scmOpsInfo()');
  ev(g, `GAME.state.inventory.scmOps.certs['sup-frozen'].expireDay = GAME.state.time.day - 1;`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const no = J(g, "kitchenPlaceOrder('sup-frozen', 100)");
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('证照');
  expect(ev(g, 'kitchenState().supply.deliveries.length')).toBe(0);
  expect(ev(g, 'kitchenState().supply.payables.length')).toBe(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  // 催办续证、新证下来后照常下单
  const renew = J(g, "scmOpsRenewCert('sup-frozen')");
  expect(renew.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${renew.renewingUntilDay};`);
  expect(J(g, "kitchenPlaceOrder('sup-frozen', 100)").ok).toBe(true);
});

test('供应链：未知供应商与未到货批次不能验收，拒绝零副作用', () => {
  const g = supplyGame();
  J(g, 'scmOpsInfo()');
  ev(g, `kitchenState().supply.deliveries.push(
    { id: 'po-ghost', supId: 'sup-ghost', supName: '来路不明', cat: '冻品',
      inv: '冻品虾仁', qty: 100, unitPrice: 26, amount: 2600,
      orderDay: GAME.state.time.day, arriveDay: GAME.state.time.day,
      state: '已到货', termsDays: 0 },
    { id: 'po-future', supId: 'sup-frozen', supName: '大旺冻品', cat: '冻品',
      inv: '冻品虾仁', qty: 100, unitPrice: 26, amount: 2600,
      orderDay: GAME.state.time.day, arriveDay: GAME.state.time.day + 5,
      state: '已到货', termsDays: 0 });`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const stock0 = ev(g, 'GAME.state.inventory.items[2][1]');
  for (const id of ['po-ghost', 'po-future']) {
    for (const mode of ['normal', 'strict']) {
      const r = J(g, `scmOpsAcceptDelivery('${id}', '${mode}')`);
      expect(r.ok, id + mode).toBe(false);
    }
  }
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'GAME.state.inventory.items[2][1]')).toBe(stock0);
  expect(J(g, 'Object.keys(GAME.state.inventory.scmOps.accepted)')).toEqual([]);
  // 整批退货对未知供应商仍可办（货不能留）
  expect(J(g, "scmOpsAcceptDelivery('po-ghost', 'rejectAll')").ok).toBe(true);
});

test('供应链：验收退款进不了账时零副作用，抽检费不先扣', () => {
  const g = supplyGame();
  const order = orderArrive(g, 'sup-meat', 300);
  ev(g, `var p = kitchenState().supply.payables[0];
    p.state = '已付'; p.paidDay = GAME.state.time.day;
    globalThis.__earnBak = GAME.mut.money.earn;
    GAME.mut.money.earn = function () { return false; };`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const stock0 = ev(g, 'GAME.state.inventory.items[0][1]');
  const r = J(g, `scmOpsAcceptDelivery(${JSON.stringify(order.id)}, 'strict')`);
  expect(r.ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe(stock0);
  expect(J(g, 'Object.keys(GAME.state.inventory.scmOps.accepted)')).toEqual([]);
  ev(g, 'GAME.mut.money.earn = globalThis.__earnBak;');
  // 恢复后照常验，不重复扣抽检费
  const r2 = J(g, `scmOpsAcceptDelivery(${JSON.stringify(order.id)}, 'strict')`);
  expect(r2.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 300 + r2.refunded);
});

test('供应链：坏盘点差异清洗后不造钱，重复行不双扣库存', () => {
  const g = supplyGame();
  J(g, 'scmOpsInfo()');
  ev(g, `GAME.state.inventory.scmOps.pendingCount = {
    day: GAME.state.time.day, docNo: 'PD-x',
    totalDiffValue: 99999999,
    lines: [
      { inv: '冻品虾仁', book: 160, actual: 0, diffQty: 100000, diffValue: 99999999 },
      { inv: '冻品虾仁', book: 160, actual: 150, diffQty: 10, diffValue: 260 },
      { inv: '不存在的货', book: 10, actual: 0, diffQty: 10, diffValue: 50000 },
    ] };`);
  const info = J(g, 'scmOpsInfo()');
  expect(info.pendingCount).not.toBe(null);
  // 差异量封顶到账面、价值按现价重算、重复行只留一笔
  expect(info.pendingCount.lines).toHaveLength(2);
  const shrimp = info.pendingCount.lines.find(l => l.inv === '冻品虾仁');
  expect(shrimp.diffQty).toBeLessThanOrEqual(160);
  expect(shrimp.actual).toBeCloseTo(shrimp.book - shrimp.diffQty, 1);
  expect(info.pendingCount.totalDiffValue).toBeLessThan(10000);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const done = J(g, "scmOpsResolveStocktake('investigate')");
  expect(done.ok).toBe(true);
  expect(done.recovered).toBeLessThan(4000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 1500 + done.recovered);
});

test('供应链：验收记录与台账清洗封顶，老键不无限膨胀', () => {
  const g = supplyGame();
  ev(g, `var acc = {}, led = [];
    for (var i = 0; i < 500; i++) {
      acc['po' + i] = { day: Math.max(1, i - 285), mode: 'normal', rejectQty: 'x',
        rejectValue: 1e12, docNo: 'YS-' + 'x'.repeat(500) };
      led.push({ day: Math.max(1, i - 285), text: '记'.repeat(2000) });
    }
    GAME.state.inventory.scmOps = { certs: {}, accepted: acc, ledger: led,
      pendingCount: null, lastCountDay: -9999, seedDay: 100, seq: 1e12 };`);
  const info = J(g, 'scmOpsInfo()');
  expect(info.ok).toBe(true);
  const keys = J(g, 'Object.keys(GAME.state.inventory.scmOps.accepted)');
  expect(keys.length).toBeLessThanOrEqual(220); // 窗口外 200 + 窗口内全留
  expect(keys).toContain('po499');
  const one = J(g, "GAME.state.inventory.scmOps.accepted['po499']");
  expect(one.rejectValue).toBeLessThanOrEqual(10000000);
  expect(one.docNo.length).toBeLessThanOrEqual(32);
  const led = J(g, 'GAME.state.inventory.scmOps.ledger');
  expect(led.length).toBeLessThanOrEqual(60);
  expect(led.every(x => x.text.length <= 300)).toBe(true);
});

test('供应链：到货检出不合格与验收退货不双扣同一批', () => {
  const g = supplyGame();
  ev(g, `kitchenState().suppliers.find(s => s.id === 'sup-frozen').qualityScore = 60;`);
  // 找一单到货会检出不合格的（确定性哈希，逐单试到检出为止）
  let order = null, qc = null;
  for (let i = 0; i < 40 && !qc; i++) {
    order = orderArrive(g, 'sup-frozen', 1000);
    qc = J(g, `kitchenState().supply.qualityCases.find(c => c.batchId === ${JSON.stringify(order.id)}) || null`);
    if (!qc) ev(g, 'GAME.state.time.day += 1;');
  }
  expect(qc).not.toBe(null);
  const stockBefore = parseFloat(ev(g, 'GAME.state.inventory.items[2][1]').replace(/,/g, ''));
  const payBefore = J(g, `kitchenState().supply.payables.find(p => p.orderId === ${JSON.stringify(order.id)})`).amount;
  const r = J(g, `scmOpsAcceptDelivery(${JSON.stringify(order.id)}, 'strict')`);
  expect(r.ok).toBe(true);
  // 已检出的那部分不再退第二次：退货量不超过验收新查出的部分，
  // 库存只扣验收退货量，应付只冲验收退货额
  const stockAfter = parseFloat(ev(g, 'GAME.state.inventory.items[2][1]').replace(/,/g, ''));
  expect(stockBefore - stockAfter).toBe(r.rejectQty);
  const payAfter = J(g, `kitchenState().supply.payables.find(p => p.orderId === ${JSON.stringify(order.id)})`).amount;
  expect(payBefore - payAfter).toBe(r.offset);
  expect(r.alreadyDefectQty).toBe(qc.qty);
});

test('全域抽查：68 店来客系数与供应链页读数在性能预算内', () => {
  const g = decorGame();
  ev(g, `GAME.state.stores.list = [];
    for (var i = 0; i < 68; i++) {
      var s = { id: i + 1, name: '行无疆·店' + i, area: [80, 180, 260, 360][i % 4],
        seats: 50, status: '营业中' };
      GAME.state.stores.list.push(s);
      s.decor3d = { items: decor3dDefaultLayout(s), appliedCost: 100000,
        appliedDay: 1, metrics: {} };
    }`);
  const t0 = Date.now();
  const sum = ev(g, `GAME.state.stores.list.reduce(
    (n, s) => n + decor3dTrafficFactor(s), 0)`);
  const ms = Date.now() - t0;
  expect(sum).toBeGreaterThan(68 * 0.92);
  expect(sum).toBeLessThan(68 * 1.10);
  expect(ms).toBeLessThan(150);
});

test('供应链：快进与逐日推进结果一致，验收扣影子库存', () => {
  const run = jump => {
    const g = supplyGame();
    const r = J(g, "kitchenPlaceOrder('sup-frozen', 500)");
    expect(r.ok).toBe(true);
    const due = J(g, 'kitchenState().supply.payables[0]').dueDay;
    if (jump) {
      ev(g, `GAME.state.time.day = ${due};
        kitchenSupplyAdvance(kitchenState(), GAME.state.time.day);`);
    } else {
      for (let d = r.order.arriveDay; d <= due; d++) {
        ev(g, `GAME.state.time.day = ${d};
          kitchenSupplyAdvance(kitchenState(), GAME.state.time.day);`);
      }
    }
    return {
      cash: ev(g, 'GAME.state.money.cash'),
      pay: J(g, 'kitchenState().supply.payables[0]'),
      stock: ev(g, 'GAME.state.inventory.items[2][1]'),
      state: J(g, 'kitchenState().supply.deliveries[0]').state,
    };
  };
  const a = run(true), b = run(false);
  expect(a.cash).toBe(b.cash);
  expect(a.pay.state).toBe('已付');
  expect(a.pay.amount).toBe(b.pay.amount);
  expect(a.stock).toBe(b.stock);
  expect(a.state).toBe('已到货');
  // 验收退货同步扣菜品影子库存，成本传导不断链
  const g = supplyGame();
  const order = orderArrive(g, 'sup-frozen', 1000);
  const dishBefore = ev(g, `dishState().stock['冻品虾仁']
    ? dishState().stock['冻品虾仁'].qty : null`);
  const r = J(g, `scmOpsAcceptDelivery(${JSON.stringify(order.id)}, 'strict')`);
  expect(r.ok).toBe(true);
  if (dishBefore != null && r.rejectQty > 0) {
    const dishAfter = ev(g, `dishState().stock['冻品虾仁'].qty`);
    expect(dishBefore - dishAfter).toBeCloseTo(r.rejectQty, 1);
  }
});

test('全域抽查：供应链页按钮都有接线，文案无实现词', () => {
  const g = supplyGame();
  orderArrive(g, 'sup-frozen', 100);
  const html = ev(g, 'scmOpsHTML()');
  for (const attr of ['data-scmops-renew', 'data-scmops-accept', 'data-scmops-count']) {
    expect(html).toContain(attr);
  }
  const src = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
  for (const attr of ['data-scmops-renew', 'data-scmops-accept',
    'data-scmops-count', 'data-scmops-resolve']) {
    expect(src).toContain(`[${attr}]`);
  }
  for (const bad of ['引擎', '状态机', '模型口径', '工作台皮肤', '先进先出', 'LLM']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  const decorSrc = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');
  // 装修界面文案抽查：只看界面字符串区（参数区之后），禁实现词
  const uiPart = decorSrc.slice(decorSrc.indexOf('function openDecor3D'));
  for (const bad of ['状态机', '模型口径', '工作台皮肤', 'LLM']) {
    expect(uiPart).not.toContain(bad);
  }
});
