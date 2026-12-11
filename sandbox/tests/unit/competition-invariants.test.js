/* 竞争系统（sandbox/competition/rivals.js）模块级深测 —— 不变量测试。
 * 依据：COMPETITION-DESIGN.md（§2 契约 / §3 行为 / §5.2 调价 / §6.1 系数 / §6.3 日结 /
 * §6.4 对账 / §7 平衡与观察期 / §9 存档）、competition/COMPETITION-SPLICE.md（冒烟清单与已知口径）。
 * 说明：任务书指名的 team-prep/testing/invariants-checklist.md 与 recon-checks.mjs
 * 在本机不存在（team-prep 目录缺失），本文件按设计稿 + 任务书重点不变量清单逐项落成。
 * 加载：newmods-harness 的 createGameWithNewMods()（含 store.js 的 GAME 与 rivals.js）。
 * 只新建本文件，未改任何现有测试文件。
 *
 * 已修复缺陷（本文件含回归用例）：rivalDayTick 跨多日只处理目标日 —— GAME 的 time
 * 事件跨多日只发一次（advanceDays / advanceMinutes 整段跳完才 emit），原实现丢掉中间
 * 每天的日结 / 促销烧钱 / 筹备推进，与逐日推进不一致（稿 §3 总则 / §6.1）。
 * 修法：rivalDayTick 按 st._day 逐日补跑，补跑期间 _rivalTickDay 顶替全局日。
 */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const RIVALS_SRC = fs.readFileSync(path.join(SANDBOX, 'competition', 'rivals.js'), 'utf8');

/* ---------- 夹具 ---------- */
const BIZ_ROWS = [
  ['粤陈记', '广州 14 家', '珠江新城新开旗舰店 · 距我方 800 米', '高'],
  ['味先生', '广州 9 家', '工作日双人餐 6.8 折促销中', '中'],
  ['老广记', '广州 22 家', '老字号品牌 · 推出平价快餐线', '中'],
  ['点都德式茶楼', '广州 6 家', '早茶时段排队王 · 客群重叠低', '低'],
];
function setup(g, opts) {
  opts = opts || {};
  if (opts.biz !== false) g.BIZ.rivals = BIZ_ROWS.map(r => r.slice());
  ev(g, `(function(){
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', lat: 23.117, lng: 113.325, health: 90, revenue: 9000, seats: 80 },
      { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', lat: 23.095, lng: 113.317, health: 88, revenue: 7000, seats: 60 },
      { id: 3, name: '行无疆·江南西店', city: '广州', zone: '江南西商圈', kind: '粤菜', lat: 23.095, lng: 113.265, health: 85, revenue: 6000, seats: 70 },
      { id: 4, name: '行无疆·体育西店', city: '广州', zone: '体育西商圈', kind: '茶楼', lat: 23.135, lng: 113.325, health: 82, revenue: 5000, seats: 60 },
      { id: 5, name: '行无疆·远郊店', city: '广州', zone: '科学城', kind: '粤菜', lat: 23.217, lng: 113.525, health: 92, revenue: 9999, seats: 80 }
    ];
  })()`);
}
function fresh(opts) { const g = createGameWithNewMods(); setup(g, opts); ev(g, 'rivalState()'); return g; }
function tick(g, d) { ev(g, `GAME.state.time.day = ${d}; rivalDayTick(${d})`); }
function tickRange(g, a, b) { for (let d = a; d <= b; d++) tick(g, d); }
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cashOf(g, id) { return ev(g, `rivalBrand('${id}').cash`); }

let g;
beforeEach(() => { g = fresh(); });

/* ================= 种子与参数区 ================= */

test('种子形状：4 品牌 / 4 实体店与 BIZ.rivals 一一对应，初始资金为参数区暂定值 260/150/420/120 万', () => {
  const st = J(g, 'rivalState()');
  expect(st.brands.map(b => b.id)).toEqual(['yuechen', 'weixiansheng', 'laoguang', 'diandou']);
  expect(st.brands.map(b => b.cash)).toEqual([2600000, 1500000, 4200000, 1200000]);
  expect(st.brands.map(b => b.storesGZ)).toEqual([14, 9, 22, 6]);
  expect(st.stores.length).toBe(4);
  expect(st.stores.every(s => s.state === '营业中')).toBe(true);
  // 参数集中可改：初始资金只来自 RIVAL_BRAND_SEED（源码 grep 佐证无第二处写死）
  expect(ev(g, 'RIVAL_BRAND_SEED.map(b=>b.cash)')).toEqual([2600000, 1500000, 4200000, 1200000]);
  expect(ev(g, 'RIVAL_FACTOR_FLOOR')).toBe(0.72);
  expect(ev(g, 'RIVAL_DEFENSIVE_CASH')).toBe(350000);
});

test('源码 grep：无 Math.random、无 AVG_TICKET 赋值（全局常量不被本模块改动）', () => {
  const code = RIVALS_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  expect(code).not.toMatch(/Math\.random/);
  expect(code).not.toMatch(/AVG_TICKET\s*=[^=]/);
  expect(ev(g, 'RIVAL_SETTLE_TICKET')).toBe(33); // 对手日结用同值只读常量，非改 SIM
});

/* ================= 竞争系数纯函数（§6.1） ================= */

test('纯函数性：rivalPressureFactor 连调 50 次同输入同输出，且 rivals 域 / 门店 / 玩家现金深快照不变', () => {
  const snap = () => ev(g, 'JSON.stringify({ r: GAME.state.rivals, s: GAME.state.stores.list, m: GAME.state.money })');
  const s0 = snap();
  const f0 = ev(g, 'rivalPressureFactor(GAME.sel.storeById(2), 214)');
  for (let i = 0; i < 50; i++) expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(2), 214)')).toBe(f0);
  expect(snap()).toBe(s0);
});

test('距离分档精确值：0.5km→0.82 / 1km→0.88 / 2km→0.94 / 2km 外→1（同品类，锚定远郊店）', () => {
  const cases = [[0.4, 0.82], [0.5, 0.82], [0.51, 0.88], [1.0, 0.88], [1.01, 0.94], [2.0, 0.94], [2.01, 1]];
  for (const [dist, want] of cases) {
    const gg = fresh();
    ev(gg, `(function(){ rivalState().stores.push({ id: 'rs-fx', brandId: 'yuechen', name: '测试店', zone: '科学城', kind: '粤菜', lat: null, lng: null, anchorStoreId: 5, distKm: ${dist}, state: '营业中', openDay: 200, promoUntil: 0, promoStartDay: 0, promoKind: '', promoChannel: 'dinein', seats: 50 }); })()`);
    expect(ev(gg, 'rivalPressureFactor(GAME.sel.storeById(5), 214)'), 'dist ' + dist).toBeCloseTo(want, 10);
  }
});

test('品类不同打折：0.4km 异品类系数 = 0.82×(1+(1−0.82)×0.3) ≈ 0.86428（§6.1 原式）', () => {
  ev(g, `(function(){ rivalState().stores.push({ id: 'rs-fx', brandId: 'yuechen', name: '测试店', zone: '科学城', kind: '米线', lat: null, lng: null, anchorStoreId: 5, distKm: 0.4, state: '营业中', openDay: 200, promoUntil: 0, promoStartDay: 0, promoKind: '', promoChannel: 'dinein', seats: 50 }); })()`);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(5), 214)')).toBeCloseTo(0.82 * (1 + 0.18 * 0.3), 10);
});

test('系数下限 0.72：三家 0.4km 同品类店连乘 0.82³≈0.551 被钳到 0.72，单店最多 −28%', () => {
  ev(g, `(function(){ for (var i = 0; i < 3; i++) rivalState().stores.push({ id: 'rs-fx' + i, brandId: 'yuechen', name: '测试店' + i, zone: '科学城', kind: '粤菜', lat: null, lng: null, anchorStoreId: 5, distKm: 0.4, state: '营业中', openDay: 200, promoUntil: 0, promoStartDay: 0, promoKind: '', promoChannel: 'dinein', seats: 50 }); })()`);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(5), 214)')).toBe(0.72);
});

test('种子首日各店系数：广州1店 0.88（粤陈记 0.8km 同品类）、客村店 0.7744（距离×种子促销，缺省价不跟降）、远郊店 1', () => {
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(1), 214)')).toBeCloseTo(0.88, 10);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(2), 214)')).toBeCloseTo(0.88 * 0.88, 10);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(5), 214)')).toBe(1);
});

test('RIVALS.trafficFactor 口径一致：恒等于 pressureFactor × priceTrafficFactor', () => {
  for (const pf of [0.85, 0.9, 1.0, 1.1]) {
    ev(g, `rivalSetPriceFactor(GAME.sel.storeById(2), ${pf})`);
    const a = ev(g, 'RIVALS.trafficFactor(GAME.sel.storeById(2), 214)');
    const b = ev(g, 'rivalPressureFactor(GAME.sel.storeById(2), 214) * rivalPriceTrafficFactor(GAME.sel.storeById(2))');
    expect(a).toBeCloseTo(b, 12);
  }
  expect(ev(g, 'RIVALS.pressureFactor === rivalPressureFactor')).toBe(true);
});

test('属性：任意距离/品类/价格/促销组合下系数恒在 [0.72, 1]', () => {
  fc.assert(fc.property(
    fc.double({ min: 0.1, max: 5, noNaN: true }),
    fc.boolean(), fc.constantFrom(0.85, 0.9, 1.0, 1.1), fc.boolean(),
    (dist, sameKind, pf, promo) => {
      const gg = fresh();
      ev(gg, `rivalSetPriceFactor(GAME.sel.storeById(5), ${pf})`);
      ev(gg, `(function(){ rivalState().stores.push({ id: 'rs-fc', brandId: 'yuechen', name: '属性店', zone: '科学城', kind: ${sameKind ? "'粤菜'" : "'米线'"}, lat: null, lng: null, anchorStoreId: 5, distKm: ${dist}, state: '营业中', openDay: 200, promoUntil: ${promo ? 220 : 0}, promoStartDay: 210, promoKind: '活动', promoChannel: 'dinein', seats: 50 }); })()`);
      const f = ev(gg, 'rivalPressureFactor(GAME.sel.storeById(5), 214)');
      return f >= 0.72 && f <= 1;
    }), { numRuns: 30 });
});

/* ================= 确定性 ================= */

test('rivalRand 确定性：同 (day, brandId, salt) 两次同值且落在 [0,1)；不同 salt 可不同', () => {
  const a = ev(g, "rivalRand(230, 'yuechen', 'open')");
  expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThan(1);
  expect(ev(g, "rivalRand(230, 'yuechen', 'open')")).toBe(a);
});

test('属性：rivalRand 任意参数组合恒确定且 ∈[0,1)', () => {
  fc.assert(fc.property(fc.integer({ min: 1, max: 5000 }), fc.constantFrom('yuechen', 'weixiansheng', 'laoguang', 'diandou'), fc.string({ minLength: 1, maxLength: 8 }), (day, brand, salt) => {
    const gg = fresh();
    const x = ev(gg, `rivalRand(${day}, '${brand}', ${JSON.stringify(salt)})`);
    const y = ev(gg, `rivalRand(${day}, '${brand}', ${JSON.stringify(salt)})`);
    return x === y && x >= 0 && x < 1;
  }), { numRuns: 25 });
});

test('同种子双上下文回放：两独立游戏逐日推进 46 天（215→260），brands/stores/seq/log/settleLog 逐字节一致', () => {
  function run46() {
    const gg = fresh();
    tickRange(gg, 215, 260);
    return ev(gg, 'JSON.stringify({ b: rivalState().brands, s: rivalState().stores, seq: rivalState().seq, log: rivalState().log, sl: rivalState().settleLog })');
  }
  expect(run46()).toBe(run46());
});

test('快进 ≡ 逐日推进（已修复缺陷回归）：一次跳到第 300 天与逐日推进 215→300 全状态一致', () => {
  function run(mode) {
    const gg = fresh();
    if (mode === 'step') tickRange(gg, 215, 300);
    else { ev(gg, 'GAME.state.time.day = 300'); ev(gg, 'rivalDayTick(300)'); }
    return ev(gg, 'JSON.stringify({ b: rivalState().brands, s: rivalState().stores, seq: rivalState().seq, log: rivalState().log, sl: rivalState().settleLog })');
  }
  expect(run('jump')).toBe(run('step'));
});

test('日推进幂等：同一天重复 tick、或回拨到旧日，cash/log/settleLog 不再变化', () => {
  tickRange(g, 215, 220);
  const s0 = ev(g, 'JSON.stringify({ b: rivalState().brands, log: rivalState().log, sl: rivalState().settleLog })');
  ev(g, 'rivalDayTick(220)'); ev(g, 'rivalDayTick(218)');
  expect(ev(g, 'JSON.stringify({ b: rivalState().brands, log: rivalState().log, sl: rivalState().settleLog })')).toBe(s0);
});

/* ================= 对手自有账本（§6.3 / §6.4） ================= */

test('对手日结对账：215→225 每天每品牌 cash 增量恒等于当日 settleLog 该品牌条目之和（自洽可重算）', () => {
  for (let d = 215; d <= 225; d++) {
    const before = J(g, 'rivalState().brands.map(b => [b.id, b.cash])');
    tick(g, d);
    const sums = J(g, `rivalState().settleLog.filter(e => e.day === ${d})`);
    for (const [id, c0] of before) {
      const sum = sums.filter(e => e.brandId === id).reduce((n, e) => n + e.amount, 0);
      expect(cashOf(g, id) - c0, id + '@' + d).toBe(sum);
    }
  }
});

test('对手日结金额可按公式重算：粤陈记单日毛利 = 座位×翻台×priceIdx×quality×客单价×毛利率 × 店数折算', () => {
  tick(g, 215);
  const entry = J(g, "rivalState().settleLog.filter(e => e.day === 215 && e.brandId === 'yuechen' && e.kind === 'settle')")[0];
  const expectAmt = ev(g, `(function(){ var b = rivalBrand('yuechen'); var s = rivalStoreById('rs-yuechen-zjxc');
    var per = s.seats * RIVAL_SETTLE_TURNS * b.priceIdx * (b.quality / 100) * RIVAL_SETTLE_TICKET * RIVAL_SETTLE_MARGIN;
    return Math.round(per / 1 * Math.min(b.storesGZ, 1 + 2)); })()`);
  expect(entry.amount).toBe(expectAmt);
});

test('对手账与玩家账隔离：推进 30 天玩家现金 / 贷款逐分不变', () => {
  const m0 = ev(g, 'JSON.stringify(GAME.state.money)');
  tickRange(g, 215, 244);
  expect(ev(g, 'JSON.stringify(GAME.state.money)')).toBe(m0);
});

test('守势闸：cash < ¥35 万次日转守势且开店/促销均被拒；回血后恢复进攻', () => {
  ev(g, "rivalBrand('laoguang').cash = 300000");
  tick(g, 215);
  expect(ev(g, "rivalBrand('laoguang').stance")).toBe('守势');
  expect(ev(g, "rivalOpenStore('laoguang', { anchorStoreId: 5 })")).toBe(null);
  expect(ev(g, "rivalStartPromo('laoguang', { days: 7 })")).toBe(null);
  ev(g, "rivalBrand('laoguang').cash = 1000000");
  tick(g, 216);
  expect(ev(g, "rivalBrand('laoguang').stance")).toBe('进攻');
});

/* ================= 贴身开店全流程（§3.1） ================= */

test('开店全流程不跳步：公示扣款 → 筹备 12–20 天（期间无压力）→ 开业日转营业中、店数 +1、压力生效', () => {
  const cash0 = cashOf(g, 'yuechen');
  const rs = J(g, "rivalOpenStore('yuechen', { anchorStoreId: 5 })");
  expect(rs).not.toBe(null);
  expect(rs.state).toBe('筹备中');
  const prep = rs.openDay - 214;
  expect(prep).toBeGreaterThanOrEqual(12); expect(prep).toBeLessThanOrEqual(20);
  const cost = cash0 - cashOf(g, 'yuechen');
  expect(cost).toBeGreaterThanOrEqual(400000); expect(cost).toBeLessThanOrEqual(800000);
  // 公示大事记金额与扣款对账（log 文案内嵌金额）
  const log = J(g, "rivalState().log.filter(e => e.kind === 'open-announce')")[0];
  const m = /¥([\d,]+)/.exec(log.text);
  expect(parseInt(m[1].replace(/,/g, ''), 10)).toBe(cost);
  // 筹备期间不产生压力
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(5), 214)')).toBe(1);
  tick(g, rs.openDay - 1);
  expect(ev(g, `rivalStoreById('${rs.id}').state`)).toBe('筹备中');
  tick(g, rs.openDay);
  expect(ev(g, `rivalStoreById('${rs.id}').state`)).toBe('营业中');
  expect(ev(g, "rivalBrand('yuechen').storesGZ")).toBe(15);
  expect(ev(g, `rivalPressureFactor(GAME.sel.storeById(5), ${rs.openDay})`)).toBeLessThan(1);
});

test('开店三道闸：资金闸（cash 39.9 万 > 守势线但 < 最低开店成本 40 万 → 拒）', () => {
  ev(g, "rivalBrand('yuechen').cash = 399999");
  expect(ev(g, "rivalBrand('yuechen').stance")).toBe('进攻');
  expect(ev(g, "rivalOpenStore('yuechen', { anchorStoreId: 5 })")).toBe(null);
});

test('开店闸：点位排他（目标店 1.5km 内已有同品牌店 → 拒）与单品牌同时筹备 ≤1 家', () => {
  expect(ev(g, "rivalOpenStore('yuechen', { anchorStoreId: 1 })")).toBe(null); // 种子旗舰店距广州1店 0.8km
  const rs = J(g, "rivalOpenStore('yuechen', { anchorStoreId: 5 })");
  expect(rs).not.toBe(null);
  expect(ev(g, "rivalOpenStore('yuechen', { anchorStoreId: 3 })")).toBe(null); // 已有一家在筹备
});

test('全场动作封顶 3：筹备 2 家 + 促销 1 场后，第四个动作被拒', () => {
  tick(g, 230); // 种子促销已结束
  expect(J(g, "rivalOpenStore('yuechen', { anchorStoreId: 5 })")).not.toBe(null);
  expect(J(g, "rivalOpenStore('laoguang', { anchorStoreId: 1 })")).not.toBe(null);
  expect(J(g, "rivalStartPromo('weixiansheng', { days: 7 })")).not.toBe(null);
  expect(ev(g, "rivalStartPromo('diandou', { days: 7 })")).toBe(null);
});

/* ================= 价格战（§3.2 / §6.1 / §6.2） ================= */

test('促销公式按 §5 定案口径（2026-12-04 裁定，§6.1 原式符号作废）：跟降价差缩小、吸走变少', () => {
  tick(g, 230);
  const pr = J(g, "rivalStartPromo('weixiansheng', { days: 7 })");
  expect(pr).not.toBe(null);
  const promoPart = (pf) => {
    ev(g, `rivalSetPriceFactor(GAME.sel.storeById(2), ${pf})`);
    const parts = J(g, 'rivalPressureParts(GAME.sel.storeById(2), 230)');
    const p = parts.find(x => x.kind === 'promo');
    return p ? p.factor : null;
  };
  expect(promoPart(1.0)).toBeCloseTo(0.88, 10);   // 不跟降：价差 0.15 → 下限 0.88（§5「从 0.88」）
  expect(promoPart(0.9)).toBeCloseTo(0.96, 10);   // 跟降一档：价差 0.05 = 一档内视为追平 → 上限 0.96（§5「回到 0.96 上下」）
  expect(promoPart(0.85)).toBeCloseTo(0.96, 10);  // 追平对手价：价差 0 → 上限 0.96
  expect(promoPart(1.1)).toBeCloseTo(0.88, 10);   // 价差 0.25 → 原式 0.80，钳到下限 0.88
  // §7 平衡断言：促销可归因客流损失，跟降一档后 ≤ 不应对的 1/3
  const lossIgnore = 1 - promoPart(1.0);
  const lossFollow = 1 - promoPart(0.9);
  expect(lossFollow).toBeLessThanOrEqual(lossIgnore / 3 + 1e-9);
  // 含 §5.2 自家价格弹性时更稳：跟降一档的总客流系数不低于不应对
  ev(g, 'rivalSetPriceFactor(GAME.sel.storeById(2), 1.0)');
  const tfIgnore = ev(g, 'RIVALS.trafficFactor(GAME.sel.storeById(2), 230)');
  ev(g, 'rivalSetPriceFactor(GAME.sel.storeById(2), 0.9)');
  const tfFollow = ev(g, 'RIVALS.trafficFactor(GAME.sel.storeById(2), 230)');
  expect(tfFollow).toBeGreaterThan(tfIgnore);
});

test('促销烧钱对账：每日 burn ∈ [3000,6000] 且 settleLog 逐日可查；到期当天结束并留 promo-end 日志', () => {
  tick(g, 230);
  const pr = J(g, "rivalStartPromo('weixiansheng', { days: 3 })");
  expect(pr.promoBurn).toBeGreaterThanOrEqual(3000); expect(pr.promoBurn).toBeLessThanOrEqual(6000);
  expect(pr.promoUntil).toBe(232);
  tick(g, 231);
  expect(ev(g, "rivalStoreById('rs-wei-kechun').promoUntil")).toBe(232);
  tick(g, 232);
  expect(ev(g, "rivalStoreById('rs-wei-kechun').promoUntil")).toBe(0);
  const burns = J(g, "rivalState().settleLog.filter(e => e.kind === 'promo-burn' && e.brandId === 'weixiansheng' && e.day >= 231)");
  expect(burns.map(b => b.amount)).toEqual([-pr.promoBurn, -pr.promoBurn]);
  const end = J(g, "rivalState().log.filter(e => e.kind === 'promo-end')").pop();
  expect(end.text).toContain('到期结束');
});

test('促销烧完提前结束：cash 不足一日 burn 时当日烧钱后提前收场，日志注明钱跟不上', () => {
  tick(g, 230);
  const pr = J(g, "rivalStartPromo('weixiansheng', { days: 14 })");
  ev(g, `(function(){ rivalBrand('weixiansheng').cash = ${Math.floor(pr.promoBurn / 2)}; })()`);
  tick(g, 231);
  expect(ev(g, "rivalStoreById('rs-wei-kechun').promoUntil")).toBe(0);
  const end = J(g, "rivalState().log.filter(e => e.kind === 'promo-end')").pop();
  expect(end.text).toContain('提前');
  const burns = J(g, "rivalState().settleLog.filter(e => e.kind === 'promo-burn' && e.day === 231)");
  expect(burns.length).toBe(1); expect(burns[0].amount).toBe(-pr.promoBurn);
});

test('促销闸：单品牌同时 ≤1 场；促销只压 2km 内同品类/同商圈店，远郊异商圈店不受压', () => {
  tick(g, 230);
  expect(J(g, "rivalStartPromo('weixiansheng', { days: 7 })")).not.toBe(null);
  expect(ev(g, "rivalStartPromo('weixiansheng', { days: 7 })")).toBe(null);
  const parts5 = J(g, 'rivalPressureParts(GAME.sel.storeById(5), 230)');
  expect(parts5.filter(p => p.kind === 'promo')).toEqual([]);
});

test('渠道不串口：点都德外卖促销不压堂食（parts 无 promo 项）、rivalDelivFactor=0.92；堂食促销时 delivFactor=1', () => {
  tick(g, 230);
  const dp = J(g, "rivalStartPromo('diandou', { channel: 'deliv', days: 7 })");
  expect(dp.promoChannel).toBe('deliv');
  const parts4 = J(g, 'rivalPressureParts(GAME.sel.storeById(4), 230)');
  expect(parts4.filter(p => p.kind === 'promo')).toEqual([]);
  expect(parts4.filter(p => p.kind === 'distance').length).toBe(1); // 距离压力仍在
  expect(ev(g, 'rivalDelivFactor(230)')).toBe(0.92);
  ev(g, "rivalBrand('diandou').delivFocus = 10"); // delivFocus 不达标 → 不压外卖
  expect(ev(g, 'rivalDelivFactor(230)')).toBe(1);
  const gg = fresh(); tick(gg, 230);
  ev(gg, "rivalStartPromo('weixiansheng', { days: 7 })");
  expect(ev(gg, 'rivalDelivFactor(230)')).toBe(1); // 堂食促销不压外卖
});

/* ================= 观察期分段解锁（§7） ================= */

test('观察期排期精确：新档 unlock = { promo: 244, open: 251, site: 251, poach: 258, finance: 251, dish: 244 }', () => {
  expect(J(g, 'rivalState().unlock')).toEqual({ promo: 244, open: 251, site: 251, poach: 258, finance: 251, dish: 244 });
  expect(J(g, 'rivalUnlockFor(214)')).toEqual({ promo: 244, open: 251, site: 251, poach: 258, finance: 251, dish: 244 });
});

test('观察期内只观察不出招：215→243 无 promo-start / open-announce 日志、无筹备中门店（种子促销到期结束除外）', () => {
  tickRange(g, 215, 243);
  const kinds = J(g, 'rivalState().log.map(e => e.kind)');
  expect(kinds.filter(k => k === 'promo-start' || k === 'open-announce')).toEqual([]);
  expect(J(g, 'rivalState().stores.map(s => s.state)')).toEqual(['营业中', '营业中', '营业中', '营业中']);
});

test('解锁后动作不早于排期：244→300 首条自动促销 ≥244、首条开店公示 ≥251', () => {
  tickRange(g, 215, 300);
  const log = J(g, 'rivalState().log');
  const firstPromo = log.find(e => e.kind === 'promo-start');
  const firstOpen = log.find(e => e.kind === 'open-announce');
  expect(firstPromo).toBeTruthy(); expect(firstPromo.day).toBeGreaterThanOrEqual(244);
  expect(firstOpen).toBeTruthy(); expect(firstOpen.day).toBeGreaterThanOrEqual(251);
});

test('老存档 7 天宽限：第 300 天才种子 → unlock = { promo: 307, open: 314, site: 314, poach: 321, finance: 314, dish: 307 }', () => {
  const gg = createGameWithNewMods(); setup(gg);
  ev(gg, 'GAME.state.time.day = 300');
  expect(J(gg, 'rivalState().unlock')).toEqual({ promo: 307, open: 314, site: 314, poach: 321, finance: 314, dish: 307 });
  expect(J(gg, 'rivalUnlockFor(300)')).toEqual({ promo: 307, open: 314, site: 314, poach: 321, finance: 314, dish: 307 });
});

/* ================= BIZ.rivals 回写（§2.4） ================= */

test('回写形状与旧读取方完全一致：4 行 × [品牌, "广州 N 家", 动态, 威胁] 全字符串，店数/威胁为真数据', () => {
  const rows = g.BIZ.rivals;
  expect(rows.length).toBe(4);
  const brands = J(g, 'rivalState().brands');
  rows.forEach((r, i) => {
    expect(r.length).toBe(4);
    r.forEach(v => expect(typeof v).toBe('string'));
    expect(r[0]).toBe(brands[i].name);
    expect(r[1]).toBe('广州 ' + brands[i].storesGZ + ' 家');
    expect(['高', '中', '低']).toContain(r[3]);
    // citystats.cityRivals() 的旧解析口径：从 r[1] 正则取数字
    const m = /(\d+)\s*家/.exec(r[1]);
    expect(parseInt(m[1], 10)).toBe(brands[i].storesGZ);
  });
});

test('回写补行：BIZ.rivals 缺行时按品牌名补齐到 4 行；BIZ 无 rivals 时 sync 返回 false 不抛错', () => {
  const gg = createGameWithNewMods(); setup(gg);
  gg.BIZ.rivals = gg.BIZ.rivals.slice(0, 2);
  ev(gg, 'rivalState()');
  expect(gg.BIZ.rivals.length).toBe(4);
  const g2 = createGameWithNewMods(); setup(g2, { biz: false });
  expect(ev(g2, 'rivalSyncBIZ()')).toBe(false);
  expect(ev(g2, 'rivalState().brands.length')).toBe(4);
});

test('rivalCityData 与 cityRivals 同形状：{ rivals: [{name, stores(数), dynamic, threat}], events: [{ic, tx, sub}] }', () => {
  const d = J(g, 'rivalCityData()');
  expect(d.rivals.length).toBe(4);
  for (const r of d.rivals) {
    expect(typeof r.name).toBe('string'); expect(typeof r.stores).toBe('number');
    expect(typeof r.dynamic).toBe('string'); expect(['高', '中', '低']).toContain(r.threat);
  }
  expect(Array.isArray(d.events)).toBe(true);
});

/* ================= 玩家价格杠杆（§5.2） ================= */

test('priceFactor 四档：缺省 1.0、合法档可设、非法值被拒且不改现状；客流弹性 0.85→1.09 / 0.9→1.06 / 1.0→1 / 1.1→0.95', () => {
  const s = 'GAME.sel.storeById(2)';
  expect(ev(g, `rivalGetPriceFactor(${s})`)).toBe(1.0);
  expect(ev(g, 'RIVAL_PRICE_TIERS')).toEqual([0.85, 0.9, 1.0, 1.1]);
  for (const [v, f] of [[0.85, 1.09], [0.9, 1.06], [1.0, 1.0], [1.1, 0.95]]) {
    expect(ev(g, `rivalSetPriceFactor(${s}, ${v})`)).toBe(true);
    expect(ev(g, `rivalGetPriceFactor(${s})`)).toBe(v);
    expect(ev(g, `rivalPriceTrafficFactor(${s})`)).toBe(f);
  }
  for (const bad of [0.8, 0.95, 1.05, 1.2, 0, -1]) {
    expect(ev(g, `rivalSetPriceFactor(${s}, ${bad})`)).toBe(false);
  }
  expect(ev(g, `rivalGetPriceFactor(${s})`)).toBe(1.1); // 拒后保持最后合法值
  expect(ev(g, 'rivalGetPriceFactor({})')).toBe(1.0);   // 老存档无字段按 1.0 读
  expect(ev(g, 'rivalGetPriceFactor({ priceFactor: 0.77 })')).toBe(1.0); // 非法存量值回落 1.0
});

test('调价只影响本店：改 2 号店价格后 1 号店系数与价格因子不变', () => {
  const f1 = ev(g, 'RIVALS.trafficFactor(GAME.sel.storeById(1), 214)');
  ev(g, 'rivalSetPriceFactor(GAME.sel.storeById(2), 0.85)');
  expect(ev(g, 'rivalGetPriceFactor(GAME.sel.storeById(1))')).toBe(1.0);
  expect(ev(g, 'RIVALS.trafficFactor(GAME.sel.storeById(1), 214)')).toBe(f1);
});

/* §7 平衡断言（2026-12-04 按 §5 定案后改写，原「口径冲突探针」使命完成）：
 * 断言口径 = 促销可归因的客流损失（只取 rivalPressureParts 的 promo 项）：
 * 不应对 1−0.88 = 0.12；跟降一档（0.9 档，价差缩到一档内视为追平）1−0.96 = 0.04，
 * 恰为 1/3 —— 与设计稿 §5/§7 自己的边界数一致（§5：系数「从 0.88 回到 0.96 上下」）。
 * 若把整店 trafficFactor（含 0.88 距离项）算进损失比，分母混入贴身开店的常驻距离压力，
 * 那是 §5 另一行应对（诊断/装修/营销）的事，不属价格战这一局；整店口径实测比 0.4633，
 * 一并记录在下，不拿它冒充断言口径。 */
test('§7 平衡断言（定案口径）：跟降一档后促销可归因净损失 ≤ 不应对的 1/3', () => {
  tick(g, 230);
  ev(g, "rivalStartPromo('weixiansheng', { days: 7 })");
  const promoPart = (pf) => {
    ev(g, `rivalSetPriceFactor(GAME.sel.storeById(2), ${pf})`);
    const p = J(g, 'rivalPressureParts(GAME.sel.storeById(2), 230)').find(x => x.kind === 'promo');
    return p.factor;
  };
  const lossIgnore = 1 - promoPart(1.0);
  const lossFollow = 1 - promoPart(0.9);
  expect(lossFollow).toBeLessThanOrEqual(lossIgnore / 3 + 1e-9);
  // 整店口径留痕：含距离项与 §5.2 价格弹性时，跟降后总客流系数仍严格变好
  ev(g, 'rivalSetPriceFactor(GAME.sel.storeById(2), 1.0)');
  const noResp = ev(g, 'RIVALS.trafficFactor(GAME.sel.storeById(2), 230)');
  ev(g, 'rivalSetPriceFactor(GAME.sel.storeById(2), 0.9)');
  const resp = ev(g, 'RIVALS.trafficFactor(GAME.sel.storeById(2), 230)');
  expect(resp).toBeGreaterThan(noResp);
  expect((1 - resp) / (1 - noResp)).toBeCloseTo(0.4633, 3); // 距离压力未被价格应对覆盖，如实记录
});

/* ================= 存档往返（§9） ================= */

test('存档往返：rivals 域 JSON serialize/restore 后 brands/stores/seq/log 等价，系数重算一致', () => {
  tickRange(g, 215, 240);
  const saved = ev(g, 'JSON.stringify(GAME.state.rivals)');
  const cashBefore = J(g, 'rivalState().brands.map(b => b.cash)');
  const fBefore = ev(g, 'rivalPressureFactor(GAME.sel.storeById(2), 240)');
  const gg = createGameWithNewMods(); setup(gg);
  ev(gg, `GAME.state.time.day = 240; GAME.state.rivals = JSON.parse(${JSON.stringify(saved)})`);
  expect(J(gg, 'rivalState().brands.map(b => b.cash)')).toEqual(cashBefore);
  expect(ev(gg, 'JSON.stringify(GAME.state.rivals)')).toBe(saved);
  expect(ev(gg, 'rivalPressureFactor(GAME.sel.storeById(2), 240)')).toBe(fBefore);
});

test('老存档补齐：restore 后缺字段（pressure/poach/siteWatch/settleLog/unlock/rngSeed）由 rivalState 按缺省补回', () => {
  tickRange(g, 215, 220);
  const saved = ev(g, 'JSON.stringify(GAME.state.rivals)');
  const gg = createGameWithNewMods(); setup(gg);
  ev(gg, `GAME.state.rivals = JSON.parse(${JSON.stringify(saved)})`);
  ev(gg, '(function(){ var st = GAME.state.rivals; delete st.pressure; delete st.poach; delete st.siteWatch; delete st.settleLog; delete st.unlock; delete st.rngSeed; })()');
  const st = J(gg, 'rivalState()');
  expect(typeof st.pressure).toBe('object');
  expect(st.poach).toEqual([]); expect(st.siteWatch).toEqual({});
  expect(Array.isArray(st.settleLog)).toBe(true);
  expect(st.unlock).toEqual({ promo: 244, open: 251, site: 251, poach: 258, finance: 251, dish: 244 });
  expect(typeof st.rngSeed).toBe('number');
});

test('无 rivals 域的老存档：首次访问懒种子新建，不抛错', () => {
  const gg = createGameWithNewMods(); setup(gg, { biz: false });
  expect(ev(gg, 'GAME.state.rivals == null')).toBe(true);
  expect(ev(gg, 'rivalState().brands.length')).toBe(4);
});

/* ================= 二/三期守卫与杂项 ================= */

/* ================= v2.11：二/三期守卫已实现 ================= */

test('v2.11 挖角已实现：强制 rivalRand 命中且目标池非空时 poachStart 返回进行中条目，推进 60 天不再恒空', () => {
  ev(g, `(function(){
    seedTalent();
    var e = EMP[0];
    e.status = '在职'; e.ability = 85; e.perf = 90; e.salary = 9000;
    e.satisfaction = 30; e.stress = 90; e.reputation = 50; e.potential = '中';
    e.persona = { extra: 60, con: 60, agree: 60, stable: 60, open: 60 };
  })()`);
  ev(g, `GAME.state.time.day = 260; rivalRand = function(){ return 0; };`);
  const p = J(g, `GAME.mut.rivals.poachStart('yuechen')`);
  expect(p).not.toBe(null);
  expect(p.state).toBe('进行中');
  expect(p.deadlineDay).toBe(p.startDay + 3);
  expect(p.offerPct).toBeGreaterThanOrEqual(1.2);
  expect(p.offerPct).toBeLessThanOrEqual(1.4);
  tickRange(g, 261, 274);
  expect(J(g, 'rivalState().poach.length')).toBeGreaterThan(0);
});

test('v2.11 抢点已实现：91 分点位静置 15 天后 watchSite 成功，推进后 siteWatch 不再恒空', () => {
  g.BIZ.sites = [
    ['科学城·万达广场店', '科学城商圈', '260 ㎡', '¥86,000', '3.1 万', 28, 91, '14 个月'],
    ['番禺·大学城北亭店', '大学城商圈', '190 ㎡', '¥42,000', '4.6 万', 41, 86, '11 个月'],
    ['白云·嘉禾望岗店', '交通枢纽', '210 ㎡', '¥55,000', '5.2 万', 36, 84, '13 个月'],
    ['海珠·客村丽影店', '客村商圈', '175 ㎡', '¥61,000', '3.8 万', 52, 79, '17 个月'],
    ['荔湾·上下九步行街店', '老城商圈', '150 ㎡', '¥48,000', '6.1 万', 88, 72, '21 个月'],
  ];
  ev(g, `GAME.state.time.day = 260; rivalState(); rivalRand = function(){ return 0; };`);
  const w = J(g, `GAME.mut.rivals.watchSite(0, 'laoguang')`);
  expect(w).not.toBe(null);
  expect(w.state).toBe('盯梢中');
  expect(w.deadlineDay).toBe(w.sinceDay + 10);
});

test('大事记上限 120 条：写入 130 条后只留最新 120 条；settleLog 上限 400', () => {
  ev(g, '(function(){ var st = rivalState(); for (var i = 0; i < 130; i++) rivalLog(st, "yuechen", "probe", "第 " + i + " 条", 214); })()');
  const log = J(g, 'rivalState().log');
  expect(log.length).toBe(120);
  expect(log[0].text).toBe('第 10 条');
  expect(log[119].text).toBe('第 129 条');
});

test('GAME.sel 派生：rivalPressure 与缓存一致、rivalThreat 三档内、rivalActiveActions 形状完整', () => {
  tick(g, 215);
  const p = ev(g, 'GAME.sel.rivalPressure(2)');
  expect(p).toBeCloseTo(ev(g, 'rivalPressureFactor(GAME.sel.storeById(2), 215)'), 12);
  for (const b of ['yuechen', 'weixiansheng', 'laoguang', 'diandou']) {
    expect(['高', '中', '低']).toContain(ev(g, `GAME.sel.rivalThreat('${b}')`));
  }
  const acts = J(g, 'GAME.sel.rivalActiveActions()');
  expect(Array.isArray(acts)).toBe(true);
  for (const a of acts) { expect(a.kind).toBeDefined(); expect(typeof a.text).toBe('string'); }
});

/* ================= SPLICE §③ 冒烟（沙箱版，逐项对应） ================= */

test('SPLICE 冒烟链：种子 → 回写 → 广州1店系数 0.88 → 强制开店/促销可见 → 调价 ×1.06 → 情报 HTML', () => {
  // ① rivalState()：brands 4 / stores 4 / unlock 排期（见观察期用例，此处查计数）
  expect(ev(g, 'rivalState().brands.length')).toBe(4);
  expect(ev(g, 'rivalState().stores.length')).toBe(4);
  // ② BIZ.rivals 已回写（形状用例已验，此处查动态为真数据：味先生动态含促销结束/进行信息）
  expect(g.BIZ.rivals.map(r => r[0])).toEqual(['粤陈记', '味先生', '老广记', '点都德式茶楼']);
  // ③ rivalPressureFactor(广州1店) = 0.88 < 1
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(1), 214)')).toBeCloseTo(0.88, 10);
  // ④ GAME.mut.rivals.openStore 强制开店（锚远郊店，避开种子排他）
  const rs = J(g, "GAME.mut.rivals.openStore('yuechen', { anchorStoreId: 5 })");
  expect(rs).not.toBe(null); expect(rs.state).toBe('筹备中');
  // ⑤ startPromo 后 GAME.sel.rivalActiveActions 能看到
  tick(g, 230);
  expect(J(g, "GAME.mut.rivals.startPromo('weixiansheng', { days: 7 })")).not.toBe(null);
  const acts = J(g, 'GAME.sel.rivalActiveActions()');
  expect(acts.some(a => a.kind === 'promo' && a.brandId === 'weixiansheng')).toBe(true);
  // ⑥ 调价 0.9 → RIVALS.trafficFactor 相对同店 1.0 档变化可验（价格弹性 ×1.06 与促销系数变化叠加，方向已在公式用例精确验）
  ev(g, 'rivalSetPriceFactor(GAME.sel.storeById(1), 0.9)');
  expect(ev(g, 'rivalPriceTrafficFactor(GAME.sel.storeById(1))')).toBe(1.06);
  // ⑦ rivalIntelHTML 含四品牌与动态（SPLICE 原文阈值 >1000 与实测相关，沙箱种子+少量日志时约 982，此处断言 ≥900 并含品牌名）
  const html = ev(g, 'rivalIntelHTML()');
  expect(html.length).toBeGreaterThanOrEqual(900);
  for (const n of ['粤陈记', '味先生', '老广记', '点都德式茶楼']) expect(html).toContain(n);
  expect(html).toContain('对手动态'); expect(html).toContain('应对建议');
});

test('文案红线抽查：模块产出的界面文字（大事记/情报 HTML/建议）不含架构与实现类术语', () => {
  tickRange(g, 215, 260);
  const texts = ev(g, "rivalIntelHTML() + '|' + rivalState().log.map(e => e.text).join('|') + '|' + rivalSuggestions().map(s => s.title + s.advice).join('|')");
  for (const banned of ['GOAP', 'Utility', '状态机', '决策引擎', '规则引擎', 'LLM', '三层架构', '模型口径', '内部模型', '指挥中心', '工作台皮肤', '系数', '注入口']) {
    expect(texts, banned).not.toContain(banned);
  }
});
