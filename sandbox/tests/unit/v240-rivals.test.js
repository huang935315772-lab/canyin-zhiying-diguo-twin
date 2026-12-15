/* twin v2.40 · 动态竞争对手续深（sandbox/competition/rivals.js）：
 * 对手研发新品与品牌动作上图上榜（真扣对手的钱、地图标记、城里正热榜、
 * 客流分配真受影响）/ 倒闭门店空铺挂牌被接手（我们或其余对手低价接、
 * 街区繁荣联动）/ 协会表决不计已退出品牌（投票与合规扣费都剔除）。
 * 加载同 v239-rivals.test.js。 */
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
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.money.cash = 2000000;
  })()`);
}
function fresh(isolate = true) {
  const g = createGameWithNewMods(); setup(g); ev(g, 'rivalState()');
  if (isolate) ev(g, `rivalState().unlock = { promo: 9999, open: 9999, site: 9999, poach: 9999, finance: 9999, dish: 9999 };`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function tick(g, d) { ev(g, `GAME.state.time.day = ${d}; rivalDayTick(${d})`); }
function parts(g, storeId, day) {
  return J(g, `rivalPressureParts(GAME.state.stores.list.filter(s=>s.id===${storeId})[0], ${day})`);
}
function closeDiandou(g) {
  ev(g, `rivalBrand('diandou').cash = 100000;`);
  return J(g, `rivalCompanyDecide('diandou', { force: true })`);
}

/* ================= 默认开局零变化 ================= */

test('默认开局零变化：无品牌动作无空铺，钱/店/客流与 v2.39 一致，热榜只有种子活动', () => {
  const g = fresh(false);
  expect(J(g, 'rivalState().brands.map(b => b.cash)')).toEqual([2600000, 1500000, 4200000, 1200000]);
  expect(J(g, 'rivalState().brandMoves')).toEqual([]);
  expect(J(g, 'rivalState().vacancies')).toEqual([]);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(1), 214)')).toBeCloseTo(0.88, 10);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(5), 214)')).toBe(1);
  const hot = J(g, 'GAME.sel.rivalHotList()');
  expect(hot.length).toBe(1); // 味先生种子活动上榜，本就是进行中的事
  expect(hot[0].kind).toBe('promo');
  const markers = J(g, 'GAME.sel.rivalMapMarkers()');
  expect(markers.length).toBe(4);
  expect(markers.every(m => m.kind === 'rival-store' && typeof m.lat === 'number')).toBe(true);
  tick(g, 220); // 观察期内不出手：玩家现金不动、无新动作大事记
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000);
  expect(J(g, `rivalState().log.filter(e => e.kind === 'brand-move' || e.kind.indexOf('vacancy') === 0)`).length).toBe(0);
});

/* ================= 新品上图上榜 ================= */

test('对手新品上市：上市费真扣、旗舰店上图、热榜有名、同品类客流真被分走', () => {
  const g = fresh();
  const cash0 = ev(g, `rivalBrand('yuechen').cash`);
  const d = J(g, `_rivalLaunchDish(rivalState(), rivalBrand('yuechen'), 214, {})`);
  expect(d).not.toBe(null);
  expect(d.cost).toBe(30000);
  expect(d.storeId).toBe('rs-yuechen-zjxc');
  expect(typeof d.lat).toBe('number');
  expect(ev(g, `rivalBrand('yuechen').cash`)).toBe(cash0 - 30000);
  expect(J(g, `rivalState().settleLog.filter(e => e.kind === 'dish-launch-cost')`))
    .toEqual([expect.objectContaining({ brandId: 'yuechen', amount: -30000 })]);
  // 客流：粤菜映射粉面店被压 0.95，粤菜店本身不在映射表里不受新菜压
  expect(parts(g, 5, 214).some(p => p.kind === 'dish' && p.brandId === 'yuechen' && p.factor === 0.95)).toBe(true);
  // 上榜 + 上图 + 情报可见
  const hot = J(g, 'rivalHotListData()');
  expect(hot.some(x => x.kind === 'dish' && x.title.includes(d.dishName) && x.rank >= 1)).toBe(true);
  const markers = J(g, 'rivalMapMarkers()');
  expect(markers.some(m => m.kind === 'dish' && m.badge.includes('城里正热'))).toBe(true);
  const html = ev(g, 'rivalIntelHTML()');
  expect(html).toContain('城里正热');
  expect(html).toContain(d.dishName);
  // 冷却内再上不上、也不重复扣钱；钱不够的品牌上不了
  expect(ev(g, `_rivalLaunchDish(rivalState(), rivalBrand('yuechen'), 214, {})`)).toBe(null);
  expect(ev(g, `rivalBrand('yuechen').cash`)).toBe(cash0 - 30000);
  ev(g, `rivalBrand('weixiansheng').cash = 10000;`);
  expect(ev(g, `_rivalLaunchDish(rivalState(), rivalBrand('weixiansheng'), 214, {})`)).toBe(null);
  expect(ev(g, `rivalBrand('weixiansheng').cash`)).toBe(10000);
});

/* ================= 品牌动作上图上榜 ================= */

test('品牌动作：扩张型老广记盘账后办活动，真扣钱、压同品类客流、上榜上图、到期恢复', () => {
  const g = fresh();
  const cash0 = ev(g, `rivalBrand('laoguang').cash`);
  const r = J(g, `GAME.mut.rivals.companyDecide('laoguang', { force: true })`);
  expect(r.ok).toBe(true); expect(r.action).toBe('brand-move');
  expect(r.cost).toBeGreaterThanOrEqual(70000);
  expect(ev(g, `rivalBrand('laoguang').cash`)).toBe(cash0 - r.cost);
  expect(J(g, `rivalState().settleLog.filter(e => e.kind === 'brand-move')`))
    .toEqual([expect.objectContaining({ brandId: 'laoguang', amount: -r.cost })]);
  const move = J(g, 'rivalState().brandMoves[0]');
  expect(move.storeId).toBe('rs-laoguang-jnx');
  expect(move.endDay - move.startDay).toBe(9);
  // 客流：老广记粤菜映射粉面店 ×0.97；到期次日消失
  expect(parts(g, 5, move.startDay).some(p => p.kind === 'brand-move' && p.factor === 0.97)).toBe(true);
  expect(parts(g, 5, move.endDay + 1).some(p => p.kind === 'brand-move')).toBe(false);
  // 上榜 / 上图 / 进行中动作 / 应对建议 / 情报
  expect(J(g, 'rivalHotListData()').some(x => x.kind === 'brand-move' && x.brandId === 'laoguang')).toBe(true);
  expect(J(g, 'rivalMapMarkers()').some(m => m.kind === 'brand-move' && m.brandId === 'laoguang')).toBe(true);
  expect(J(g, 'rivalActiveActions()').some(a => a.kind === 'brand-move')).toBe(true);
  expect(J(g, 'rivalSuggestions()').some(x => x.title.includes(r.moveName))).toBe(true);
  expect(ev(g, 'rivalIntelHTML()')).toContain(r.moveName);
  expect(ev(g, 'rivalCityHTML()')).toContain('城里正热');
  // 冷却内不重复办、不重复扣钱
  expect(ev(g, `rivalBrandMoveStart('laoguang')`)).toBe(null);
  expect(ev(g, `rivalBrand('laoguang').cash`)).toBe(cash0 - r.cost);
});

/* ================= 空铺挂牌与接手 ================= */

test('关店空铺挂牌：我们低价接手，转让费给原东家、门店真增、街区拖累消失', () => {
  const g = fresh();
  const r = closeDiandou(g);
  expect(r.action).toBe('close'); expect(r.vacancyId).toBeTruthy();
  const v = J(g, `rivalVacanciesData()[0]`);
  expect(v.askPrice).toBe(148000); // 80 座 × 1600 + 近我方店 20000，远低于新开一家店
  expect(v.price).toBe(148000);
  expect(v.prosperity.vacant).toBe(1);
  // 空铺拖累街区：体育西店多一项 0.995，地图上有空铺标记，情报有挂牌卡与接手按钮
  expect(parts(g, 4, 214).some(p => p.kind === 'vacancy' && p.factor === 0.995)).toBe(true);
  expect(J(g, 'rivalMapMarkers()').some(m => m.kind === 'vacancy' && m.badge.includes('空铺挂牌'))).toBe(true);
  const html = ev(g, 'rivalIntelHTML()');
  expect(html).toContain('空铺挂牌');
  expect(html).toContain('接手这间铺');
  expect(html).toContain('繁荣度');
  const scoreBefore = v.prosperity.score;
  const sellerCash = ev(g, `rivalBrand('diandou').cash`); // 100000 − 关店 20000
  expect(sellerCash).toBe(80000);
  const take = J(g, `GAME.mut.rivals.takeVacancy('${v.id}')`);
  expect(take.ok).toBe(true); expect(take.price).toBe(148000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 148000);
  expect(ev(g, `rivalBrand('diandou').cash`)).toBe(80000 + 148000); // 还在经营的原东家拿到转让费
  expect(ev(g, 'GAME.state.stores.total')).toBe(69);
  expect(ev(g, 'GAME.state.stores.gz')).toBe(9);
  expect(take.store.name).toContain('接手店');
  expect(take.store.city).toBe('广州');
  expect(J(g, 'rivalVacanciesData()')).toEqual([]);
  expect(parts(g, 4, 214).some(p => p.kind === 'vacancy')).toBe(false);
  const after = J(g, `rivalStreetProsperity('体育西商圈', 214)`);
  expect(after.vacant).toBe(0);
  expect(after.score).toBeGreaterThan(scoreBefore); // 接手后街区繁荣回升
  // 同一间铺不能接两次
  expect(J(g, `rivalTakeVacancy('${v.id}')`).ok).toBe(false);
});

test('空铺被其余对手接手：买家真付钱换招牌重新营业，挂得越久越便宜', () => {
  const g = fresh();
  closeDiandou(g);
  const v = J(g, 'rivalVacanciesData()[0]');
  expect(ev(g, `rivalVacancyPrice(rivalVacancyById('${v.id}'), 224)`)).toBe(133200); // 挂 10 天九折
  expect(J(g, `rivalTakeVacancyByRival('diandou', '${v.id}')`).ok).toBe(false); // 不能买回自己关的店
  ev(g, `rivalBrand('weixiansheng').cash = 50000;`);
  expect(J(g, `rivalTakeVacancyByRival('weixiansheng', '${v.id}')`).ok).toBe(false); // 钱不够
  const buyerCash = ev(g, `rivalBrand('laoguang').cash`);
  const r = J(g, `GAME.mut.rivals.takeVacancyByRival('laoguang', '${v.id}')`);
  expect(r.ok).toBe(true); expect(r.price).toBe(148000);
  expect(ev(g, `rivalBrand('laoguang').cash`)).toBe(buyerCash - 148000);
  expect(ev(g, `rivalBrand('diandou').cash`)).toBe(80000 + 148000);
  expect(ev(g, `rivalBrand('laoguang').storesGZ`)).toBe(23);
  const rs = J(g, `rivalStoreById('rs-diandou-tx')`);
  expect(rs.brandId).toBe('laoguang');
  expect(rs.state).toBe('营业中');
  expect(rs.name).toContain('老广记');
  expect(parts(g, 4, 214).some(p => p.brandId === 'laoguang' && p.kind === 'distance')).toBe(true);
  expect(parts(g, 4, 214).some(p => p.kind === 'vacancy')).toBe(false);
});

test('倒闭空铺：品牌退出后空铺照样挂牌，我们接手转让费不进已退出品牌的账', () => {
  const g = fresh();
  ev(g, `(function(){ var b = rivalBrand('weixiansheng'); b.cash = 100000; b.storesGZ = 1; b.company.distressDays = 30; })()`);
  tick(g, 215);
  expect(ev(g, `rivalBrand('weixiansheng').stance`)).toBe('已退出');
  const v = J(g, 'rivalVacanciesData()[0]');
  expect(v.fromBrandId).toBe('weixiansheng');
  expect(v.askPrice).toBe(116000); // 60 座 × 1600 + 20000
  const exitedCash = ev(g, `rivalBrand('weixiansheng').cash`);
  const take = J(g, `rivalTakeVacancy('${v.id}')`);
  expect(take.ok).toBe(true);
  expect(take.text).toContain('房东');
  expect(ev(g, `rivalBrand('weixiansheng').cash`)).toBe(exitedCash); // 已退出品牌一分不进
  expect(ev(g, 'GAME.state.stores.gz')).toBe(9);
});

test('空铺自动接手与过期撤牌：头几天先紧着我们，之后同行下手；没人接过期撤牌', () => {
  const g = fresh();
  closeDiandou(g);
  ev(g, `rivalRand = function(day, brandId, salt){ return String(salt).indexOf('vacancy-take') === 0 ? 0 : 0.5; };`);
  tick(g, 216); // 挂牌第 2 天，同行还不能下手
  expect(J(g, 'rivalVacanciesData()').length).toBe(1);
  tick(g, 217); // 满 3 天，钱宽裕的粤陈记低价接走（148000 × 0.97）
  const v = J(g, 'rivalState().vacancies[0]');
  expect(v.state).toBe('已被接手');
  expect(v.takenBy).toBe('yuechen');
  expect(v.dealPrice).toBe(143600); // 148000 × 0.97 后按百元取整

  const g2 = fresh();
  closeDiandou(g2);
  ev(g2, `rivalState().brands.forEach(b => { if (b.id !== 'diandou') b.cash = 100000; });`);
  tick(g2, 259); // 挂牌期 45 天已过，其余同行也都接不起
  expect(J(g2, 'rivalState().vacancies[0].state')).toBe('已撤牌');
  expect(J(g2, `rivalTakeVacancy(rivalState().vacancies[0].id)`).ok).toBe(false);
});

/* ================= 协会表决不计已退出 ================= */

test('协会表决：已退出品牌不投票，过半数即通过；在营同行真交合规钱、已退出不交', () => {
  const g = fresh();
  ev(g, `_rivalCoExitBrand(rivalState(), rivalBrand('diandou'), 214, '点都德式茶楼退出了广州市场');
         _rivalCoExitBrand(rivalState(), rivalBrand('laoguang'), 214, '老广记退出了广州市场');`);
  ev(g, 'rivalState().vacancies = [];'); // 隔离：退出留下的空铺先撤下，免得被同行接走改了店数
  J(g, 'rivalAssocJoin()');
  const r = J(g, `rivalAssocPropose('food')`); // 粤陈记赞成、味先生反对、我们赞成
  expect(r.ok).toBe(true);
  tick(g, 221);
  const s = J(g, 'rivalState().industry.assoc.standards[0]');
  expect(s.yes).toBe(2); expect(s.no).toBe(1); expect(s.eligible).toBe(3);
  expect(Object.keys(s.votes.brands).sort()).toEqual(['weixiansheng', 'yuechen']);
  expect(s.state).toBe('已通过'); // 2:1 过半数，旧口径数上已退出两家会是 4:1
  tick(g, 228); // 生效日：在营同行按店数交合规钱，已退出两家不交
  const charges = J(g, `rivalState().settleLog.filter(e => e.kind === 'assoc-compliance' && e.day === 228)`);
  expect(charges.map(e => [e.brandId, e.amount]).sort()).toEqual([['weixiansheng', -315], ['yuechen', -490]]);
});

test('协会表决：已退出支持者不凑数，该过不了的过不了', () => {
  const g = fresh();
  ev(g, `_rivalCoExitBrand(rivalState(), rivalBrand('yuechen'), 214, '粤陈记退出了广州市场');
         _rivalCoExitBrand(rivalState(), rivalBrand('diandou'), 214, '点都德式茶楼退出了广州市场');`);
  J(g, 'rivalAssocJoin()');
  J(g, `rivalAssocPropose('service')`); // 只剩我们赞成，老广记与味先生反对
  tick(g, 221);
  const s = J(g, 'rivalState().industry.assoc.standards[0]');
  expect(s.yes).toBe(1); expect(s.no).toBe(2); expect(s.eligible).toBe(3);
  expect(s.state).toBe('未通过'); // 旧口径把已退出两家算上会是 3:2 通过
});

/* ================= 存档 / 旧档 / 确定性 ================= */

test('旧档补齐与存档往返：删掉新字段按空补齐；克隆恢复后逐字节一致', () => {
  const g = fresh();
  J(g, `rivalCompanyDecide('laoguang', { force: true })`);
  closeDiandou(g);
  const saved = ev(g, 'JSON.stringify(GAME.state.rivals)');
  ev(g, `GAME.state.rivals = JSON.parse(${JSON.stringify(saved)}); rivalState();`);
  expect(ev(g, 'JSON.stringify(GAME.state.rivals)')).toBe(saved);
  ev(g, `delete rivalState().brandMoves; delete rivalState().vacancies;
         rivalState().brands.forEach(b => { delete b.lastBrandMoveDay; });`);
  expect(J(g, 'rivalState().brandMoves')).toEqual([]);
  expect(J(g, 'rivalState().vacancies')).toEqual([]);
  expect(J(g, 'rivalHotListData()').every(x => x.kind !== 'brand-move')).toBe(true);
});

test('界面文案：新卡片只写游戏世界的事，无架构词', () => {
  const g = fresh();
  J(g, `rivalCompanyDecide('laoguang', { force: true })`);
  closeDiandou(g);
  const html = ev(g, 'rivalIntelHTML() + rivalCityHTML()');
  for (const t of ['城里正热', '空铺挂牌', '接手这间铺']) expect(html).toContain(t);
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'GOAP', 'Utility AI', 'LLM', '三层架构', '系数']) {
    expect(html).not.toContain(banned);
  }
});

test('确定性回放：两独立游戏同种子推进到第 300 天，品牌动作与空铺状态逐字节一致', () => {
  function run() {
    const g = fresh(false);
    tick(g, 300);
    return ev(g, 'JSON.stringify({ b: rivalState().brands, s: rivalState().stores, m: rivalState().brandMoves, v: rivalState().vacancies, seq: rivalState().seq, log: rivalState().log })');
  }
  expect(run()).toBe(run());
});
