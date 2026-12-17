/* twin v2.21 · 对手反制三招（sandbox/competition/rivals.js rivalCounter*）深测。
 * ①会员锁客（贴身筹备/大促）②跟价留人（挖角）③同品类老客价（对手新菜）。
 * 覆盖：扣款 / 效果系数 / 冷却 / 到期失效 / 预检拦截 / 与既有应对不重复计数 /
 * 入口按钮 / 存档克隆往返与老档缺字段补齐。加载同 competition-v211.test.js。 */
import { test, expect } from 'vitest';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

function setup(g) {
  ev(g, `(function(){
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', lat: 23.117, lng: 113.325, health: 90, revenue: 9000, seats: 80 },
      { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', lat: 23.095, lng: 113.317, health: 88, revenue: 7000, seats: 60 },
      { id: 3, name: '行无疆·江南西店', city: '广州', zone: '江南西商圈', kind: '粤菜', lat: 23.095, lng: 113.265, health: 85, revenue: 6000, seats: 70 },
      { id: 4, name: '行无疆·体育西店', city: '广州', zone: '体育西商圈', kind: '茶楼', lat: 23.135, lng: 113.325, health: 82, revenue: 5000, seats: 60 },
      { id: 5, name: '行无疆·远郊店', city: '广州', zone: '科学城', kind: '粉面', lat: 23.217, lng: 113.525, health: 92, revenue: 9999, seats: 80 }
    ];
    GAME.state.money.cash = 500000;
  })()`);
}
function fresh() { const g = createGameWithNewMods(); setup(g); ev(g, 'rivalState()'); return g; }
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function parts(g, storeId, day) {
  return J(g, `rivalPressureParts(GAME.state.stores.list.filter(s=>s.id===${storeId})[0], ${day})`);
}
function partFactor(g, storeId, day, kind, brandId) {
  const p = parts(g, storeId, day).filter(x => x.kind === kind && x.brandId === brandId)[0];
  return p ? p.factor : null;
}
function seedEmp(g) {
  ev(g, `(function(){
    seedTalent(); enrichEMP();
    var e = EMP[0];
    e.status = '在职'; e.ability = 85; e.perf = 90; e.salary = 9000;
    e.satisfaction = 30; e.stress = 90; e.reputation = 50; e.potential = '中';
    e.persona = { extra: 60, con: 60, agree: 60, stable: 60, open: 60 };
    e.workload = 100;
  })()`);
  return ev(g, 'EMP[0].id');
}
function startPoach(g) {
  const empId = seedEmp(g);
  ev(g, 'GAME.state.time.day = 260; rivalRand = function(){ return 0; };');
  const p = J(g, `GAME.mut.rivals.poachStart('yuechen')`);
  return { empId, p };
}

/* ================= ① 会员锁客 ================= */

test('锁客：种子大促期预检通过（金额/天数/门店写清），真扣 ¥30,000，贴身+促销系数 0.88→0.946', () => {
  const g = fresh(); // day 214，味先生种子大促进行中，客村店同品类贴身 0.9km
  expect(partFactor(g, 2, 214, 'distance', 'weixiansheng')).toBeCloseTo(0.88, 6);
  expect(partFactor(g, 2, 214, 'promo', 'weixiansheng')).toBeCloseTo(0.88, 6);
  const pre = J(g, `rivalCounterLockPreview('weixiansheng')`);
  expect(pre.ok).toBe(true);
  expect(pre.cost).toBe(30000); expect(pre.days).toBe(10); expect(pre.endDay).toBe(223);
  expect(pre.storeIds).toContain(2);
  expect(pre.confirmText).toContain('¥30,000'); expect(pre.confirmText).toContain('10 天');
  const r = J(g, `GAME.mut.rivals.counterLock('weixiansheng')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 30000);
  expect(partFactor(g, 2, 214, 'distance', 'weixiansheng')).toBeCloseTo(0.946, 6);
  expect(partFactor(g, 2, 214, 'promo', 'weixiansheng')).toBeCloseTo(0.946, 6);
  // 未受影响门店（远郊粉面店）不沾光
  expect(partFactor(g, 5, 214, 'distance', 'weixiansheng')).toBe(null);
  expect(J(g, `rivalState().log.filter(e=>e.kind==='counter-lock')`).length).toBe(1);
});

test('锁客：进行中重复点拒绝不重复扣款；到期自动失效；冷却 14 天内拒绝、满后可再来', () => {
  const g = fresh();
  J(g, `rivalCounterLock('weixiansheng')`);
  const again = J(g, `rivalCounterLock('weixiansheng')`);
  expect(again.ok).toBe(false); expect(again.active).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(470000);
  // 到期：endDay 223 当天仍生效，224 失效（距离压力回到 0.88）
  expect(partFactor(g, 2, 223, 'distance', 'weixiansheng')).toBeCloseTo(0.946, 6);
  expect(partFactor(g, 2, 224, 'distance', 'weixiansheng')).toBeCloseTo(0.88, 6);
  // 冷却：224 距上次 10 天 <14 拒绝
  ev(g, 'GAME.state.time.day = 224');
  const cd = J(g, `rivalCounterLockPreview('weixiansheng')`);
  expect(cd.ok).toBe(false); expect(cd.cooldownDays).toBe(4);
  // 日推进清过期条目（快进多天不丢、冷却记录保留）
  ev(g, `(function(){ var st = rivalState(); st.unlock = { promo: 9999, open: 9999, site: 9999, poach: 9999, finance: 9999, dish: 9999 }; rivalDayTick(224); })()`);
  expect(ev(g, `!!rivalState().counter.lock['weixiansheng']`)).toBe(false);
  expect(ev(g, `rivalState().counter.lockLast['weixiansheng']`)).toBe(214);
  // 满 14 天且对方又开大促 → 可再锁
  ev(g, `(function(){ GAME.state.time.day = 228; var rs = rivalStoreById('rs-wei-kechun'); rs.promoStartDay = 228; rs.promoUntil = 234; rs.promoKind = '工作日双人餐 6.8 折'; })()`);
  expect(J(g, `rivalCounterLockPreview('weixiansheng')`).ok).toBe(true);
});

test('锁客预检拦截：对方没动作 / 现金不足 / 品牌不存在，均零扣款零状态', () => {
  const g = fresh();
  const idle = J(g, `rivalCounterLock('yuechen')`); // 粤陈记种子店营业中但没筹备没大促
  expect(idle.ok).toBe(false); expect(idle.reason).toContain('没有贴身开店或大促');
  ev(g, 'GAME.state.money.cash = 10000');
  const poor = J(g, `rivalCounterLock('weixiansheng')`);
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('还差 ¥20,000');
  expect(J(g, `rivalCounterLock('不存在')`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(10000);
  expect(ev(g, `Object.keys(rivalState().counter.lock).length`)).toBe(0);
});

test('锁客不重复计数：与抹黑反噬、促销烧钱同在时取最强一档，不叠加', () => {
  const g = fresh();
  ev(g, `(function(){ var b = rivalBrand('weixiansheng'); b.backlashUntil = 230; b.backlashMult = 0.5; })()`);
  // 反噬单独：0.88 → 0.94
  expect(partFactor(g, 2, 214, 'distance', 'weixiansheng')).toBeCloseTo(0.94, 6);
  J(g, `rivalCounterLock('weixiansheng')`);
  // 锁客单独 0.946，叠加会是 0.973——应取 0.946
  expect(partFactor(g, 2, 214, 'distance', 'weixiansheng')).toBeCloseTo(0.946, 6);
  // 促销烧钱（immPromo）把促销系数顶到 0.96 时，锁客不再往上叠（先撤反噬隔离）
  ev(g, `rivalBrand('weixiansheng').backlashUntil = 0; IMMERSION_READY = true; immPromoActiveFor = function(){ return true; };`);
  expect(partFactor(g, 2, 214, 'promo', 'weixiansheng')).toBeCloseTo(0.96, 6);
});

/* ================= ② 跟价留人 ================= */

test('跟价留人：月薪跟到对方出价、奖金=涨幅×6 真扣、人留下且挖角收尾、对方付接触成本', () => {
  const g = fresh();
  const { empId, p } = startPoach(g);
  expect(p).not.toBe(null); expect(p.state).toBe('进行中');
  const pre = J(g, `rivalCounterRetainPreview('${p.id}')`);
  expect(pre.ok).toBe(true);
  expect(pre.targetSalary).toBe(p.offerMonthly);
  expect(pre.cost).toBe((p.offerMonthly - 9000) * 6);
  expect(pre.confirmText).toContain('¥' + p.offerMonthly.toLocaleString());
  const brandCash = ev(g, `rivalBrand('yuechen').cash`);
  const r = J(g, `GAME.mut.rivals.counterRetain('${p.id}')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - pre.cost);
  expect(ev(g, 'EMP[0].salary')).toBe(p.offerMonthly);
  expect(ev(g, 'EMP[0].poachMark')).toBe(undefined);
  expect(ev(g, `rivalState().poach.filter(x=>x.id==='${p.id}')[0].state`)).toBe('已挽留');
  expect(ev(g, `rivalBrand('yuechen').cash`)).toBe(brandCash - 5000);
  // 到期结算不再跑这条，人还在花名册
  ev(g, 'GAME.state.time.day = 263');
  expect(ev(g, `rivalPoachResolve('${p.id}')`)).toBe(false);
  expect(ev(g, `EMP.some(e=>e.id===${empId})`)).toBe(true);
  expect(J(g, `rivalState().log.filter(e=>e.kind==='counter-poach')`).length).toBe(1);
});

test('跟价留人预检拦截：已结束 / 现金不足（零副作用）/ 60 天内跟过价', () => {
  const g = fresh();
  const { empId, p } = startPoach(g);
  ev(g, 'GAME.state.money.cash = 100');
  const poor = J(g, `rivalCounterRetain('${p.id}')`);
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('现金不够');
  expect(ev(g, 'EMP[0].salary')).toBe(9000);
  expect(ev(g, `rivalState().poach[0].state`)).toBe('进行中');
  ev(g, 'GAME.state.money.cash = 500000');
  // 60 天内刚跟过价
  ev(g, `rivalState().counter.poachLast[${empId}] = 250`);
  const cd = J(g, `rivalCounterRetainPreview('${p.id}')`);
  expect(cd.ok).toBe(false); expect(cd.cooldownDays).toBe(50);
  ev(g, `delete rivalState().counter.poachLast[${empId}]`);
  expect(J(g, `rivalCounterRetain('${p.id}')`).ok).toBe(true);
  // 已收尾再点拒绝、不重复扣款
  const cash = ev(g, 'GAME.state.money.cash');
  expect(J(g, `rivalCounterRetain('${p.id}')`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash);
  expect(J(g, `rivalCounterRetainPreview('poach不存在')`).ok).toBe(false);
});

/* ================= ③ 同品类老客价 ================= */

function pushDish(g, startDay) {
  ev(g, `(function(){ var st = rivalState();
    st.dishActive.push({ id: 'dishX', brandId: 'yuechen', dishName: '白切清远鸡', cat: '粤菜', startDay: ${startDay}, endDay: ${startDay + 13} });
  })()`);
}

test('老客价：真扣 ¥20,000，同品类门店新菜系数 0.95→0.985，异品类不受影响，到期失效+冷却', () => {
  const g = fresh();
  pushDish(g, 214); // 粤菜 → 粉面/米线/面馆，远郊店(5,粉面)受压
  expect(partFactor(g, 5, 214, 'dish', 'yuechen')).toBeCloseTo(0.95, 6);
  const pre = J(g, `rivalCounterDishPreview('yuechen')`);
  expect(pre.ok).toBe(true); expect(pre.cost).toBe(20000); expect(pre.days).toBe(7); expect(pre.endDay).toBe(220);
  expect(pre.storeIds).toEqual([5]);
  expect(pre.confirmText).toContain('¥20,000'); expect(pre.confirmText).toContain('白切清远鸡');
  const r = J(g, `GAME.mut.rivals.counterDish('yuechen')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(480000);
  expect(partFactor(g, 5, 214, 'dish', 'yuechen')).toBeCloseTo(0.985, 6);
  expect(partFactor(g, 2, 214, 'dish', 'yuechen')).toBe(null); // 快餐店不在映射内
  // 进行中重复拒绝
  expect(J(g, `rivalCounterDish('yuechen')`).active).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(480000);
  // 到期失效（220 生效、221 回到 0.95，新菜热乎期到 227）
  expect(partFactor(g, 5, 220, 'dish', 'yuechen')).toBeCloseTo(0.985, 6);
  expect(partFactor(g, 5, 221, 'dish', 'yuechen')).toBeCloseTo(0.95, 6);
  // 冷却 14 天：221 拒绝，228（新菜已过期需新一轮）可再来
  ev(g, 'GAME.state.time.day = 221');
  expect(J(g, `rivalCounterDishPreview('yuechen')`).cooldownDays).toBe(7);
  ev(g, 'GAME.state.time.day = 228; rivalState().dishActive = [];');
  pushDish(g, 228);
  expect(J(g, `rivalCounterDishPreview('yuechen')`).ok).toBe(true);
});

test('老客价预检拦截：新菜已过期 / 现金不足；会员锁客不管新菜压力（两招不重复计数）', () => {
  const g = fresh();
  expect(J(g, `rivalCounterDish('yuechen')`).ok).toBe(false); // 没有进行中的新菜
  pushDish(g, 214);
  ev(g, 'GAME.state.money.cash = 5000');
  const poor = J(g, `rivalCounterDish('yuechen')`);
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('还差 ¥15,000');
  expect(ev(g, `Object.keys(rivalState().counter.dish).length`)).toBe(0);
  // 锁客（味先生大促）不改变新菜系数
  ev(g, 'GAME.state.money.cash = 500000');
  J(g, `rivalCounterLock('weixiansheng')`);
  expect(partFactor(g, 5, 214, 'dish', 'yuechen')).toBeCloseTo(0.95, 6);
});

/* ================= 入口 / 存档 / 资本口 ================= */

test('入口：竞品情报应对建议行挂反制按钮（大促→锁客、新菜→老客价、挖角→跟价），进行中显示状态不再出按钮', () => {
  const g = fresh();
  pushDish(g, 214);
  let html = ev(g, 'rivalIntelHTML()');
  expect(html).toContain("rivalCounterClick('lock','weixiansheng')");
  expect(html).toContain('会员锁客 · ¥30,000');
  expect(html).toContain("rivalCounterClick('dish','yuechen')");
  expect(html).toContain('同品类老客价 · ¥20,000');
  J(g, `rivalCounterLock('weixiansheng')`);
  html = ev(g, 'rivalIntelHTML()');
  expect(html).not.toContain("rivalCounterClick('lock','weixiansheng')");
  expect(html).toContain('会员锁客正在进行');
  const g2 = fresh();
  const { p } = startPoach(g2);
  const html2 = ev(g2, 'rivalIntelHTML()');
  expect(html2).toContain(`rivalCounterClick('retain','${p.id}')`);
  expect(html2).toContain('跟价留人');
});

test('存档：counter 随 rivals 域 JSON 克隆往返后仍生效；老档缺 counter 自动补齐；大事记 kind 不被资本口消费', () => {
  const g = fresh();
  J(g, `rivalCounterLock('weixiansheng')`);
  // 模拟 save.js 全量克隆 + 恢复 rivals 域
  ev(g, 'GAME.state.rivals = JSON.parse(JSON.stringify(GAME.state.rivals)); rivalSyncBIZ();');
  expect(partFactor(g, 2, 214, 'promo', 'weixiansheng')).toBeCloseTo(0.946, 6);
  expect(ev(g, `rivalState().counter.lock['weixiansheng'].endDay`)).toBe(223);
  // 老档：删掉 counter 后 rivalState 补齐，不报错
  ev(g, 'delete GAME.state.rivals.counter;');
  expect(ev(g, `JSON.stringify(rivalState().counter)`)).toBe('{"lock":{},"dish":{},"lockLast":{},"dishLast":{},"poachLast":{}}');
  // 反制大事记 kind 为 counter-*（capital/capEventDaily 只消费对手动作 kind，玩家动作不进新闻）
  const kinds = J(g, `rivalState().log.map(e=>e.kind)`);
  expect(kinds).toContain('counter-lock');
  const consumed = ['open-announce', 'open', 'promo-start', 'promo-end', 'stance', 'poach-done', 'site-taken', 'finance', 'dish-launch', 'dish-imitate', 'poach-start', 'poach-fail', 'poach-giveup', 'site-watch', 'site-lost'];
  kinds.filter(k => k.indexOf('counter-') === 0).forEach(k => expect(consumed).not.toContain(k));
});
