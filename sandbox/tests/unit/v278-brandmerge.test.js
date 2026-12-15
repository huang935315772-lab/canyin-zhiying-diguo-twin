/* v2.78 品牌合并保留定位/冷却：合并后按留下的招牌的打法
 * 走，来客与美誉的好处按两边店数摊到全部店（大店并进已调
 * 定位的小牌子不免每店成本），等待期取两边更严的（借合并
 * 重置冷却不行），适应进度接着眼下的数走不跳变。同名去
 * 重、子品牌合并、同名收购并入三条路同一口径；并进行无
 * 疆按行无疆照旧走。旧档无定位字段按照旧补齐不崩，开局
 * 零变化，合并价钱与改版前一致。加载方式同 v276-gameplay。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
const DAY = 214; // harness 开局日，与 v276 一致

function store(id, brandId, brandName) {
  return {
    id, name: brandName + '·店' + id, city: '广州', zone: '天河', kind: '粤菜',
    revenue: 5000, profit: 400, health: 85, rating: 4.4, staff: 8,
    seats: 54, area: 150, mgr: '', status: '营业中',
    ...(brandId ? { brandId } : {}),
  };
}
function brandRow(id, name, storeIds, stance) {
  const b = {
    id, name, kind: '粤菜', stage: 'scale', source: 'acquired', storeIds,
    budget: { approved: 1000000, funded: 1000000, spent: 0, stageCap: 1000000, ledger: [] },
  };
  if (stance) b.stance = stance;
  return b;
}
const steady = () => ({ key: 'steady', sinceDay: null, fromFactor: 1, targetFactor: 1, repDelta: 0, history: [] });
const premium = (sinceDay, targetFactor = 1.03, repDelta = 5) => ({
  key: 'premium', sinceDay, fromFactor: 1, targetFactor, repDelta,
  history: [{ day: sinceDay, from: 'steady', to: 'premium', cost: 32000 }],
});
const value = (sinceDay, targetFactor = 1.05, repDelta = -2) => ({
  key: 'value', sinceDay, fromFactor: 1, targetFactor, repDelta,
  history: [{ day: sinceDay, from: 'steady', to: 'value', cost: 44000 }],
});

/* brands: 子品牌行数组；stores: 门店数组（不含行无疆 1 号店） */
function newGame(brands, stores) {
  const g = createGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  const allStores = [store(1, 'main', '行无疆'), ...stores];
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.list = ${JSON.stringify(allStores)};
    GAME.state.brands = { seq: 9, _day: ${DAY}, list: ${JSON.stringify([
      { id: 'main', name: '行无疆', stage: 'mature', source: 'main', storeIds: [1] },
      ...brands,
    ])} };
    GAME.sel.brandList();`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const brand = (g, id) => ev(g, `GAME.sel.brandById('${id}')`);
const stance = (g, id) => ev(g, `GAME.sel.brandStance('${id}')`);
const storesOf = (brandId, brandName, ids) => ids.map(id => store(id, brandId, brandName));
const range = (from, n) => Array.from({ length: n }, (_, i) => from + i);

test('大店并入已调定位的小牌子不免成本：好处按店数摊薄、等待保留、再调整按全部店付钱', () => {
  const g = newGame(
    [brandRow('bS', '青禾茶饮', [101], premium(DAY - 20)),
     brandRow('bB', '老广记', range(201, 9))], // 大牌子旧档无定位字段
    [...storesOf('bS', '青禾茶饮', [101]), ...storesOf('bB', '老广记', range(201, 9))],
  );
  const cash0 = cash(g);
  const pv = ev(g, `GAME.sel.brandMergePreview('bB', 'bS')`);
  expect(pv.ok).toBe(true);
  expect(pv.stanceKey).toBe('premium'); // 按留下的招牌的打法走
  expect(pv.stanceTargetFactor).toBeCloseTo(1.003, 4); // (1.03 + 9×1) / 10，不是足份 1.03
  expect(pv.stanceFactorNow).toBeCloseTo(1.003, 4);
  expect(pv.stanceDiluted).toBe(true);
  expect(pv.stanceCooldownLeft).toBe(8); // 小牌子 20 天前换的打法，等待不因合并抹掉
  const lines = pv.lines.join('');
  expect(lines).toContain('按「青禾茶饮」眼下走的品质升级打法走');
  expect(lines).toContain('摊到全部店上');
  expect(lines).toContain('每家店分到的比原来少');
  expect(lines).toContain('还要等 8 天才能再调整打法');
  expect(lines).toContain('合并不会把这段等待抹掉');
  // 预检只看不改
  expect(cash(g)).toBe(cash0);
  expect(stance(g, 'bS').targetFactor).toBe(1.03);

  const r = ev(g, `GAME.mut.brands.mergeBrand('bB', 'bS')`);
  expect(r.ok).toBe(true);
  expect(r.storeCount).toBe(10);
  const st = stance(g, 'bS');
  expect(st.key).toBe('premium');
  expect(st.targetFactor).toBeCloseTo(1.003, 4);
  expect(st.factorNow).toBeCloseTo(1.003, 4);
  expect(st.repDelta).toBeCloseTo(0.5, 4); // 美誉好处同样摊薄：5 / 10
  // 好处总量没多没少：原来 1 家店多 3%，现在 10 家店各多 0.3%
  expect((st.factorNow - 1) * 10).toBeCloseTo(0.03, 3);
  // 等待期内借合并立刻再换打法：拒绝
  const again = ev(g, `GAME.mut.brands.setStance('bS', 'value')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('还没满四周');
  // 等满后想足份走新打法，按全部 10 家店付每店那份，免不了
  ev(g, 'GAME.mut.time.advanceDays(8)');
  const pv2 = ev(g, `GAME.sel.brandStancePreview('bS', 'value')`);
  expect(pv2.ok).toBe(true);
  expect(pv2.storeCount).toBe(10);
  expect(pv2.cost).toBe(20000 + 12000 * 10);
});

test('冷却不重置：刚换打法的牌子并进照旧牌子，等待与适应都接着算', () => {
  const g = newGame(
    [brandRow('bA', '巷口粉面', [101, 102], value(DAY - 7)),
     brandRow('bT', '禾麦工坊', [201, 202], steady())],
    [...storesOf('bA', '巷口粉面', [101, 102]), ...storesOf('bT', '禾麦工坊', [201, 202])],
  );
  // 合并前 bA 来客走到 1.025（适应一半），摊到 4 家店是 1.0125
  expect(stance(g, 'bA').factorNow).toBeCloseTo(1.025, 4);
  const pv = ev(g, `GAME.sel.brandMergePreview('bA', 'bT')`);
  expect(pv.ok).toBe(true);
  expect(pv.stanceKey).toBe('steady'); // 按留下的招牌照旧走
  expect(pv.stanceFactorNow).toBeCloseTo(1.0125, 4); // 合并当天不跳变
  expect(pv.stanceTargetFactor).toBe(1);
  expect(pv.stanceCooldownLeft).toBe(21); // 7 天前换的，还要等 21 天
  expect(pv.stanceAdaptDays).toBe(7); // 适应还剩 7 天，不从头再来
  const lines = pv.lines.join('');
  expect(lines).toContain('原先走亲民走量');
  expect(lines).toContain('慢慢退掉');
  expect(lines).toContain('还要等 21 天');

  const r = ev(g, `GAME.mut.brands.mergeBrand('bA', 'bT')`);
  expect(r.ok).toBe(true);
  expect(stance(g, 'bT').factorNow).toBeCloseTo(1.0125, 4);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(stance(g, 'bT').factorNow).toBe(1); // 好处退干净
  // 适应完了但等待还没满：仍不能换打法
  expect(ev(g, `GAME.mut.brands.setStance('bT', 'premium')`).ok).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  expect(ev(g, `GAME.sel.brandStancePreview('bT', 'premium')`).ok).toBe(true);
});

test('适应进度不重置：快适应完的打法合并后一天到位，记录两边都留', () => {
  const toStance = premium(DAY - 13, 1.06, 5);
  const fromStance = {
    key: 'steady', sinceDay: DAY - 40, fromFactor: 1.05, targetFactor: 1, repDelta: 0,
    history: [{ day: DAY - 40, from: 'value', to: 'steady', cost: 22000 }],
  };
  const g = newGame(
    [brandRow('bT', '青禾茶饮', [101, 102], toStance),
     brandRow('bA', '老广记', [201, 202], fromStance)],
    [...storesOf('bT', '青禾茶饮', [101, 102]), ...storesOf('bA', '老广记', [201, 202])],
  );
  const before = stance(g, 'bT').factorNow; // 1 + 0.06×13/14 ≈ 1.0557
  expect(before).toBeCloseTo(1.0557, 4);
  const pv = ev(g, `GAME.sel.brandMergePreview('bA', 'bT')`);
  expect(pv.stanceTargetFactor).toBeCloseTo(1.03, 4); // (1.06×2 + 1×2) / 4
  expect(pv.stanceFactorNow).toBeCloseTo((before * 2 + 2) / 4, 3); // 当天不跳变
  expect(pv.stanceAdaptDays).toBe(1); // 只剩 1 天适应，不重置成 14 天
  expect(pv.stanceCooldownLeft).toBe(15);
  const r = ev(g, `GAME.mut.brands.mergeBrand('bA', 'bT')`);
  expect(r.ok).toBe(true);
  expect(brand(g, 'bT').stance.history).toHaveLength(2); // 两边记录都留
  ev(g, 'GAME.mut.time.advanceDays(1)');
  expect(stance(g, 'bT').factorNow).toBeCloseTo(1.03, 4);
});

test('同名去重合并同样保留：定位按留下招牌、好处摊薄、等待取更严', () => {
  const g = newGame(
    [brandRow('b1', '老广记', [101], premium(DAY - 20)),
     brandRow('b2', '老广记', [201, 202, 203], value(DAY - 4))],
    [...storesOf('b1', '老广记', [101]), ...storesOf('b2', '老广记', [201, 202, 203])],
  );
  const list = ev(g, 'GAME.sel.brandList()');
  expect(list.filter(b => b.name === '老广记')).toHaveLength(1);
  expect(ev(g, `GAME.sel.brandStoreCount('b1')`)).toBe(4);
  const st = stance(g, 'b1');
  expect(st.key).toBe('premium');
  expect(st.targetFactor).toBeCloseTo(1.045, 4); // (1.03 + 3×1.05) / 4
  expect(st.repDelta).toBeCloseTo(-0.25, 4); // (5 + 3×(-2)) / 4
  expect(st.factorNow).toBeCloseTo(1.0182, 3); // 当天按店数摊完的数，不跳变
  // 等待取更严：dup 4 天前换的打法，还要等 24 天
  expect(ev(g, `GAME.mut.brands.setStance('b1', 'steady')`).ok).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(10)');
  expect(stance(g, 'b1').factorNow).toBeCloseTo(1.045, 4); // 适应剩 10 天走完
  expect(stance(g, 'main').factorNow).toBe(1); // 不串到行无疆
});

test('同名收购并入摊薄：新店照眼下打法卖，好处摊到全部店、等待保留', () => {
  const g = newGame(
    [brandRow('bS', '青禾茶饮', [101], premium(DAY - 20))],
    [...storesOf('bS', '青禾茶饮', [101]),
     store(201, null, '青禾茶饮'), store(202, null, '青禾茶饮'), store(203, null, '青禾茶饮')],
  );
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify({
    brandId: 'acq-qh2', name: '青禾茶饮', kind: '茶饮', positioning: '',
    storeIds: [201, 202, 203], storeCount: 3, recentPL: 1, keyPeople: ['青禾茶饮店长'],
  })})`);
  expect(r.ok).toBe(true);
  expect(r.merged).toBe(true);
  const st = stance(g, 'bS');
  expect(st.key).toBe('premium');
  expect(st.targetFactor).toBeCloseTo(1.0075, 4); // (1.03 + 3×1) / 4
  expect(ev(g, `GAME.mut.brands.setStance('bS', 'value')`).ok).toBe(false); // 等待还剩 8 天
});

test('旧档无定位不崩、开局零变化：两边照旧合并价钱不变，存读一轮定位保留', () => {
  const g = newGame(
    [brandRow('bA', '老广记', [101, 102]), brandRow('bT', '禾麦工坊', [201, 202])],
    [...storesOf('bA', '老广记', [101, 102]), ...storesOf('bT', '禾麦工坊', [201, 202])],
  );
  expect(stance(g, 'bA').key).toBe('steady');
  expect(stance(g, 'bA').factorNow).toBe(1);
  const pv = ev(g, `GAME.sel.brandMergePreview('bA', 'bT')`);
  expect(pv.ok).toBe(true);
  expect(pv.totalCost).toBe(2 * 25000 + 2 * 8000 + 10000); // 合并价钱与改版前一致
  expect(pv.lines.join('')).toContain('还是照旧打法');
  expect(pv.lines.join('')).toContain('不用再等');
  const r = ev(g, `GAME.mut.brands.mergeBrand('bA', 'bT')`);
  expect(r.ok).toBe(true);
  expect(stance(g, 'bT').key).toBe('steady');
  expect(stance(g, 'bT').factorNow).toBe(1);

  // 旧定位记录没有适应字段：按上回换打法的日子起算，读档不跳变
  const g2 = newGame(
    [brandRow('bS', '青禾茶饮', [101], premium(DAY - 20)),
     brandRow('bB', '老广记', range(201, 9))],
    [...storesOf('bS', '青禾茶饮', [101]), ...storesOf('bB', '老广记', range(201, 9))],
  );
  expect(stance(g2, 'bS').factorNow).toBe(1.03);
  expect(ev(g2, `GAME.mut.brands.mergeBrand('bB', 'bS')`).ok).toBe(true);
  const saved = JSON.stringify(ev(g2, 'GAME.state.brands'));
  const g3 = newGame(
    [brandRow('bS', '青禾茶饮', [101]), brandRow('bB', '老广记', range(201, 9))],
    [...storesOf('bS', '青禾茶饮', [101]), ...storesOf('bB', '老广记', range(201, 9))],
  );
  ev(g3, `GAME.state.brands = ${saved}; GAME.sel.brandList();`);
  const st3 = stance(g3, 'bS');
  expect(st3.key).toBe('premium');
  expect(st3.targetFactor).toBeCloseTo(1.003, 4); // 摊薄后的数存读不回弹
  expect(st3.factorNow).toBeCloseTo(1.003, 4);
  expect(ev(g3, `GAME.mut.brands.setStance('bS', 'value')`).ok).toBe(false); // 等待存读保留
});

test('并进行无疆明说照旧、主品牌零变化；合并文案与卡片无架构词', () => {
  const g = newGame(
    [brandRow('bA', '老广记', [101, 102], premium(DAY - 20))],
    storesOf('bA', '老广记', [101, 102]),
  );
  const pv = ev(g, `GAME.sel.brandMergePreview('bA', 'main')`);
  expect(pv.ok).toBe(true);
  expect(pv.totalCost).toBe(2 * 25000 + 2 * 8000 + 10000);
  expect(pv.lines.join('')).toContain('按行无疆照旧打法走');
  expect(pv.lines.join('')).toContain('不再带过去');
  const r = ev(g, `GAME.mut.brands.mergeBrand('bA', 'main')`);
  expect(r.ok).toBe(true);
  expect(stance(g, 'main').key).toBe('steady');
  expect(stance(g, 'main').factorNow).toBe(1);

  // 文案逐条自查：合并预检行 + 合并后卡片，只写游戏世界的事
  const g2 = newGame(
    [brandRow('bS', '青禾茶饮', [101], premium(DAY - 7)),
     brandRow('bB', '老广记', [201, 202, 203], value(DAY - 3))],
    [...storesOf('bS', '青禾茶饮', [101]), ...storesOf('bB', '老广记', [201, 202, 203])],
  );
  const pv2 = ev(g2, `GAME.sel.brandMergePreview('bB', 'bS')`);
  expect(ev(g2, `GAME.mut.brands.mergeBrand('bB', 'bS')`).ok).toBe(true);
  const card = ev(g2, `brandsCardHTML(GAME.sel.brandById('bS'))`);
  expect(card).toContain('眼下走品质升级');
  const banned = /引擎|模型口径|内部模型|工作台皮肤|状态机|GOAP|Utility AI|LLM|指挥中心|加权|冷却|系数|因子/;
  expect(banned.test(pv2.lines.join(''))).toBe(false);
  expect(banned.test(pv.lines.join(''))).toBe(false);
  expect(banned.test(card)).toBe(false);
});
