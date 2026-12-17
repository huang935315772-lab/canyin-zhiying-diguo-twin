/* v2.76 多品牌玩法深化：品牌定位调整（亲民走量 / 照旧 /
 * 品质升级）。看各店真实评分与健康拍板，换菜单门头价签
 * 培训真花钱（品牌账先出、差额现金补），客人两周适应、
 * 四周内不再折腾；因果只走每日来客一处（定位一项与家底
 * 相乘、整体封顶，营收随来客进门店日结不另记），美誉
 * 走向进家底慢慢传导。照旧为默认，开局零变化；拒绝与
 * 钱不够零副作用；旧档无定位字段按照旧补齐。
 * 加载方式同 v246-brand.test.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
function newGame(cashAmt = 5000000) {
  const g = createGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cashAmt};
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 2, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粉面', revenue: 5200, profit: 500, health: 90, rating: 4.6, staff: 12, seats: 54, area: 180, mgr: '马俊杰', status: '营业中' },
      { id: 101, name: '老广记·海岸城店', city: '深圳', zone: '海岸城', kind: '粤菜', revenue: 6100, profit: 600, health: 84, rating: 4.4, staff: 10, seats: 60, area: 150, mgr: '', status: '营业中' },
      { id: 102, name: '老广记·福田中心店', city: '深圳', zone: '福田中心', kind: '粤菜', revenue: 5800, profit: 400, health: 80, rating: 4.3, staff: 9, seats: 54, area: 140, mgr: '', status: '营业中' }
    ];`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const brand = (g, id) => ev(g, `GAME.sel.brandById('${id}')`);
function accept(g, over = {}) {
  const h = Object.assign({
    brandId: 'acq-lgj', name: '老广记', kind: '粤菜', positioning: '经营稳定的社区店',
    priceIdx: 1, quality: 72, segAffinity: {}, storeIds: [101, 102], storeCount: 2,
    recentPL: 1, keyPeople: ['老广记·海岸城店店长'], menuKeep: [], reviewNote: '', earnoutRef: null,
  }, over);
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`);
  if (!r.ok) throw new Error('accept failed: ' + JSON.stringify(r));
  return r.brand.id;
}

test('开局零变化：默认照旧、来客与价位带与改版前一致，预检只看不改', () => {
  const g = newGame();
  const id = accept(g);
  const cash0 = cash(g);
  const st = ev(g, `GAME.sel.brandStance('${id}')`);
  expect(st.key).toBe('steady');
  expect(st.factorNow).toBe(1);
  expect(st.priceBand.low).toBe(45); // 粤菜 45–80，照旧不动
  expect(st.priceBand.high).toBe(80);
  const f = ev(g, `GAME.sel.brandAssetFactors('${id}')`);
  expect(f.stanceFactor).toBe(1);
  expect(f.dailyFlowFactor).toBe(f.trafficFactor);
  expect(ev(g, 'GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))')).toBe(f.dailyFlowFactor);
  // 预检：评分 4.35 撑得起品质升级，账算清但一分不动
  const pv = ev(g, `GAME.sel.brandStancePreview('${id}', 'premium')`);
  expect(pv.ok).toBe(true);
  expect(pv.avgRating).toBe(4.35);
  expect(pv.cost).toBe(20000 + 12000 * 2);
  expect(pv.trafficTarget).toBe(1.03);
  expect(pv.repDelta).toBe(5);
  expect(pv.priceBandAfter.low).toBe(52); // 45 × 1.15
  expect(pv.priceBandAfter.high).toBe(92);
  expect(pv.lines.join('')).toContain('没拍板之前什么都不改');
  expect(cash(g)).toBe(cash0);
  expect(brand(g, id).stance.key).toBe('steady');
  expect(brand(g, id).budget.ledger).toHaveLength(0);
});

test('拍板品质升级全流程：真花钱落账、两周爬坡、四周冷却、换回照旧慢慢退', () => {
  const g = newGame();
  const id = accept(g);
  const cash0 = cash(g);
  const daily0 = ev(g, 'GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))');
  const r = ev(g, `GAME.mut.brands.setStance('${id}', 'premium')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(44000);
  expect(r.fromCash).toBe(44000); // 品牌账没钱，差额全走集团现金
  expect(cash(g)).toBe(cash0 - 44000);
  const b = brand(g, id);
  expect(b.stance.key).toBe('premium');
  expect(b.stance.sinceDay).toBe(214);
  expect(b.stance.history).toHaveLength(1);
  expect(b.budget.ledger[b.budget.ledger.length - 1].type).toBe('定位调整');
  expect(b.budget.spent).toBe(44000);
  // 拍板当天来客不跳变，客人慢慢适应
  expect(ev(g, `GAME.sel.brandStance('${id}').factorNow`)).toBe(1);
  expect(ev(g, 'GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))')).toBe(daily0);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g, `GAME.sel.brandStance('${id}').factorNow`)).toBeCloseTo(1.015, 4);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g, `GAME.sel.brandStance('${id}').factorNow`)).toBe(1.03);
  const bd = ev(g, 'GAME.sel.brandDailyFlowBreakdown(GAME.sel.storeById(101))');
  expect(bd.stanceFactor).toBe(1.03);
  expect(bd.dailyFlowFactor).toBeCloseTo(Math.min(1.14, bd.assetFactor * 1.03), 3);
  expect(bd.lines.join('')).toContain('品质升级');
  expect(ev(g, 'GAME.mut.brands.flowReconcile(GAME.sel.storeById(101)).ok')).toBe(true);
  const row = ev(g, 'GAME.sel.brandMatrix()').brands.find(x => x.brandId === id);
  expect(row.stanceLabel).toBe('品质升级');
  expect(row.priceBand.low).toBe(52);
  expect(row.positioning).toContain('眼下走品质升级');
  // 冷却期内再换：拒绝且零副作用
  const cash1 = cash(g);
  const again = ev(g, `GAME.mut.brands.setStance('${id}', 'value')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('一分钱不动');
  expect(cash(g)).toBe(cash1);
  expect(brand(g, id).stance.key).toBe('premium');
  // 满四周换回照旧：少花一半，来客两周慢慢退干净
  ev(g, 'GAME.mut.time.advanceDays(14)');
  const back = ev(g, `GAME.mut.brands.setStance('${id}', 'steady')`);
  expect(back.ok).toBe(true);
  expect(back.cost).toBe(22000);
  expect(ev(g, `GAME.sel.brandStance('${id}').factorNow`)).toBe(1.03);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  expect(ev(g, `GAME.sel.brandStance('${id}').factorNow`)).toBe(1);
  expect(brand(g, id).stance.history).toHaveLength(2);
});

test('拒绝路径全零副作用：同走法/主品牌/没听过的走法/钱停住/钱不够/还没开店', () => {
  const g = newGame();
  const id = accept(g);
  const snap = () => JSON.stringify({
    cash: cash(g), stance: brand(g, id).stance,
    ledger: brand(g, id).budget.ledger.length, spent: brand(g, id).budget.spent,
  });
  const before = snap();
  for (const [bid, key] of [[id, 'steady'], ['main', 'premium'], [id, 'luxury'], ['nope', 'value']]) {
    const r = ev(g, `GAME.mut.brands.setStance('${bid}', '${key}')`);
    expect(r.ok).toBe(false);
    expect(snap()).toBe(before);
  }
  ev(g, `GAME.sel.brandById('${id}').frozen = true`);
  expect(ev(g, `GAME.mut.brands.setStance('${id}', 'value')`).ok).toBe(false);
  ev(g, `GAME.sel.brandById('${id}').frozen = false`);
  expect(snap()).toBe(before);
  // 钱不够：整笔拒绝，现金与打法都不动
  ev(g, 'GAME.state.money.cash = 1000');
  const poor = ev(g, `GAME.mut.brands.setStance('${id}', 'premium')`);
  expect(poor.ok).toBe(false);
  expect(poor.reason).toContain('一分钱不动');
  expect(cash(g)).toBe(1000);
  expect(brand(g, id).stance.key).toBe('steady');
  expect(brand(g, id).budget.ledger).toHaveLength(0);
  // 还没开店的牌子没有真实生意可看
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.brands.list.push({ id: 'b9', name: '空牌子', kind: '茶饮', stage: 'pilot', source: 'incubated', storeIds: [] });`);
  const empty = ev(g, `GAME.mut.brands.setStance('b9', 'value')`);
  expect(empty.ok).toBe(false);
  expect(empty.reason).toContain('还没开店');
  expect(cash(g)).toBe(5000000);
});

test('后果看真实近况：评分撑不起升级会少来客掉美誉，亲民走量来客多但美誉慢慢掉', () => {
  const weak = () => {
    const g = newGame();
    ev(g, `GAME.sel.storeById(101).rating = 3.7; GAME.sel.storeById(101).health = 55;
           GAME.sel.storeById(102).rating = 3.8; GAME.sel.storeById(102).health = 58;`);
    return [g, accept(g)];
  };
  const [g1, id1] = weak();
  const pvP = ev(g1, `GAME.sel.brandStancePreview('${id1}', 'premium')`);
  expect(pvP.ok).toBe(true); // 明知会亏也允许拍板，但把话说在前面
  expect(pvP.trafficTarget).toBe(0.97);
  expect(pvP.repDelta).toBe(-3);
  expect(pvP.lines.join('')).toContain('觉得不值');
  const pvV = ev(g1, `GAME.sel.brandStancePreview('${id1}', 'value')`);
  expect(pvV.trafficTarget).toBe(1.02); // 健康太差出餐跟不上，涨得有限
  expect(pvV.repDelta).toBe(-4);
  // 美誉传导：同近况两局，一局走量一局照旧，30 天后走量局美誉明显更低
  const [g2, id2] = weak();
  for (const [g, id] of [[g1, id1], [g2, id2]]) {
    ev(g, `var a = GAME.sel.brandById('${id}').asset; a.awareness = 50; a.reputation = 60;`);
  }
  expect(ev(g1, `GAME.mut.brands.setStance('${id1}', 'value')`).ok).toBe(true);
  ev(g1, 'GAME.mut.time.advanceDays(30)');
  ev(g2, 'GAME.mut.time.advanceDays(30)');
  const repValue = brand(g1, id1).asset.reputation;
  const repSteady = brand(g2, id2).asset.reputation;
  expect(repValue).toBeLessThan(repSteady - 0.5);
  // 来客传导：走量局定位一项到位后为 1.02
  expect(ev(g1, `GAME.sel.brandStance('${id1}').factorNow`)).toBe(1.02);
});

test('传导封顶：家底拉满加走量也超不过整体上限，改坏的存档数值被钳住', () => {
  const g = newGame();
  const id = accept(g);
  expect(ev(g, `GAME.mut.brands.setStance('${id}', 'value')`).ok).toBe(true);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  ev(g, `var a = GAME.sel.brandById('${id}').asset; a.awareness = 100; a.reputation = 100;`);
  // 家底来客封顶 1.12 × 走量 1.05 = 1.176，整体钳在 1.14
  expect(ev(g, 'GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))')).toBe(1.14);
  expect(ev(g, 'GAME.mut.brands.flowReconcile(GAME.sel.storeById(101)).ok')).toBe(true);
  // 存档被改坏：目标 9 倍、美誉 +99、历史 100 条，加载即钳住且有界
  ev(g, `var b = GAME.sel.brandById('${id}');
    b.stance = { key: 'value', sinceDay: 200, fromFactor: 9, targetFactor: 9, repDelta: 99,
      history: Array.from({ length: 100 }, function (_, i) { return { day: 100 + i, from: 'steady', to: 'value', cost: 1 }; }) };
    GAME.sel.brandList();`);
  const st = brand(g, id).stance;
  expect(st.targetFactor).toBe(1.06);
  expect(st.repDelta).toBe(6);
  expect(st.history.length).toBeLessThanOrEqual(12);
  expect(ev(g, 'GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))')).toBeLessThanOrEqual(1.14);
});

test('旧档可读不串档：无定位字段按照旧补齐，存读一轮打法保留、别的牌子不受影响', () => {
  const g = newGame();
  ev(g, `GAME.state.brands = { seq: 2, _day: 214, list: [
    { id: 'main', name: '行无疆', stage: 'mature', source: 'main' },
    { id: 'b2', name: '老广记', kind: '粤菜', stage: 'replicate', source: 'acquired',
      budget: { approved: 240000, spent: 180000, stageCap: 240000, ledger: [] }, storeIds: [101, 102] }
  ] };`);
  const cash0 = cash(g);
  ev(g, 'GAME.sel.brandList()');
  expect(brand(g, 'b2').stance.key).toBe('steady');
  expect(ev(g, `GAME.sel.brandStance('b2').factorNow`)).toBe(1);
  expect(cash(g)).toBe(cash0); // 补齐不花钱
  const applied = ev(g, `GAME.mut.brands.setStance('b2', 'premium')`);
  expect(applied.ok).toBe(true);
  expect(applied.fromBrandAccount).toBe(44000); // 品牌账上还有 6 万，先花品牌账
  expect(applied.fromCash).toBe(0);
  expect(cash(g)).toBe(cash0); // 不重复扣集团现金
  // 存读一轮（JSON 往返模拟存档 format 1 的加字段兼容）
  const saved = JSON.stringify(ev(g, 'GAME.state.brands'));
  const g2 = newGame();
  ev(g2, `GAME.state.brands = ${saved}; GAME.sel.brandList();`);
  expect(brand(g2, 'b2').stance.key).toBe('premium');
  expect(brand(g2, 'b2').stance.history).toHaveLength(1);
  expect(brand(g2, 'main').stance.key).toBe('steady'); // 不串到行无疆头上
  expect(ev(g2, `GAME.sel.brandStance('main').factorNow`)).toBe(1);
});

test('界面入口可见且文案是游戏世界话：卡上有调整定位、因果写明、无架构词', () => {
  const g = newGame();
  const id = accept(g);
  const card = ev(g, `brandsCardHTML(GAME.sel.brandById('${id}'))`);
  expect(card).toContain('调整定位');
  expect(card).toContain('data-brand-stance="' + id + '"');
  expect(card).toContain('亲民走量');
  expect(card).toContain('品质升级');
  expect(card).toContain('打法照旧');
  const pv = ev(g, `GAME.sel.brandStancePreview('${id}', 'value')`);
  expect(pv.lines.join('')).toContain('来客');
  expect(pv.lines.join('')).toContain('美誉');
  const matrix = ev(g, 'brandsSubMatrixHTML()');
  expect(matrix).toContain('子品牌一览');
  const banned = /引擎|模型口径|内部模型|工作台皮肤|状态机|GOAP|Utility AI|LLM|指挥中心/;
  expect(banned.test(card)).toBe(false);
  expect(banned.test(pv.lines.join(''))).toBe(false);
  expect(banned.test(matrix)).toBe(false);
});
