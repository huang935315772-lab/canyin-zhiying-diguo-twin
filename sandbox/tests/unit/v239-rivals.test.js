/* twin v2.39 · 动态竞争对手先行：AI 企业有自己的资金 / 员工 / 品牌 / 门店 / 打法，
 * 会扩张、降价、研发新品、关店倒闭、强者收购弱者门店
 * （sandbox/competition/rivals.js brands[].company 公司层）。
 * 覆盖：默认开局零变化与账目对账 / 同行近况可见 / 宽裕扩张 / 承压降价 /
 * 品质研发上新 / 枯竭关店 / 倒闭退出与压力更新 / 对手间收购门店 /
 * 每周自主决策 / 旧档补齐与存档往返 / 已并入品牌不复活 / 确定性回放。
 * 加载同 v231-rivals.test.js。 */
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
function co(g, id) { return J(g, `rivalCompanyData().brands.filter(b=>b.id==='${id}')[0]`); }

/* ================= 默认开局零变化 ================= */

test('默认开局零变化：种子钱/店/客流与 v2.38 一致，四家打法员工势头可见，玩家现金不动', () => {
  const g = fresh(false);
  const d = J(g, 'GAME.sel.rivalCompany()');
  expect(d.brands.map(b => b.id)).toEqual(['yuechen', 'weixiansheng', 'laoguang', 'diandou']);
  expect(d.brands.map(b => b.cash)).toEqual([2600000, 1500000, 4200000, 1200000]);
  expect(d.brands.map(b => b.storesGZ)).toEqual([14, 9, 22, 6]);
  expect(d.brands.map(b => b.strategy)).toEqual(['品质型', '价格型', '扩张型', '保守型']);
  expect(d.brands.map(b => b.staff)).toEqual([196, 99, 308, 78]); // 店数 × 单店员工
  expect(d.brands.every(b => b.storeDelta === 0 && b.fundLabel === '平稳')).toBe(true);
  expect(d.brands.every(b => b.reserveMonths >= 2.8 && b.reserveMonths <= 3.7)).toBe(true);
  expect(d.brands.every(b => b.momentum >= 35 && b.momentum <= 75)).toBe(true);
  // 种子首日客流压力与既有口径一致
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(1), 214)')).toBeCloseTo(0.88, 10);
  expect(ev(g, 'rivalPressureFactor(GAME.sel.storeById(5), 214)')).toBe(1);
  // 观察期内只记账不出手：推进 6 天玩家现金不变、无公司层动作大事记
  const before = J(g, 'rivalState().brands.map(b => [b.id, b.cash])');
  tick(g, 215);
  const sums = J(g, 'rivalState().settleLog.filter(e => e.day === 215)');
  for (const [id, c0] of before) {
    const sum = sums.filter(e => e.brandId === id).reduce((n, e) => n + e.amount, 0);
    expect(ev(g, `rivalBrand('${id}').cash`) - c0, id).toBe(sum); // 现金增量 = 当日账目之和
    expect(sums.some(e => e.brandId === id && e.kind === 'ops-cost' && e.amount < 0)).toBe(true);
  }
  tick(g, 220);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000);
  expect(J(g, `rivalState().log.filter(e => e.kind.indexOf('company-') === 0)`).length).toBe(0);
});

test('界面：竞品情报有「同行近况」，打法/店数变化/员工/钱紧不紧/势头摆明，文案无架构词', () => {
  const g = fresh();
  const html = ev(g, 'rivalIntelHTML()');
  expect(html).toContain('同行近况');
  for (const t of ['品质型', '价格型', '扩张型', '保守型', '员工约 308 人', '钱袋子平稳', '够撑约', '势头']) {
    expect(html).toContain(t);
  }
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'GOAP', 'Utility AI', 'LLM', '三层架构', '系数']) {
    expect(html).not.toContain(banned);
  }
});

/* ================= 自主决策：扩张 / 降价 / 研发 ================= */

test('资金宽裕扩张开店：扩张型老广记盘新店，筹备后真开业、店数与开业计数 +1', () => {
  const g = fresh();
  ev(g, `rivalBrand('laoguang').cash = 8000000; rivalBrand('laoguang').nextActDay = 214;`);
  const cash0 = ev(g, `rivalBrand('laoguang').cash`);
  const r = J(g, `GAME.mut.rivals.companyDecide('laoguang', { force: true })`);
  expect(r.ok).toBe(true); expect(r.action).toBe('expand');
  const rs = J(g, `rivalStoreById('${r.storeId}')`);
  expect(rs.state).toBe('筹备中');
  expect(ev(g, `rivalBrand('laoguang').cash`)).toBeLessThan(cash0); // 开店钱真花了
  tick(g, rs.openDay);
  expect(ev(g, `rivalStoreById('${r.storeId}').state`)).toBe('营业中');
  expect(co(g, 'laoguang').storesGZ).toBe(23);
  expect(co(g, 'laoguang').storeDelta).toBe(1);
  expect(co(g, 'laoguang').opened).toBe(1);
});

test('承压降价抢客：价格型味先生储备见底时降价做活动，客流压力真出现', () => {
  const g = fresh();
  ev(g, `rivalBrand('weixiansheng').cash = 800000; rivalStoreById('rs-wei-kechun').promoUntil = 0;`);
  expect(co(g, 'weixiansheng').fundLabel).toBe('承压');
  const r = J(g, `rivalCompanyDecide('weixiansheng', { force: true })`);
  expect(r.ok).toBe(true); expect(r.action).toBe('promo');
  expect(ev(g, `rivalStoreById('rs-wei-kechun').promoUntil`)).toBeGreaterThanOrEqual(214);
  expect(parts(g, 2, 214).some(p => p.kind === 'promo' && p.brandId === 'weixiansheng')).toBe(true);
});

test('品质型投研发上新菜：真扣研发钱、出品变好、新菜压同品类门店客流', () => {
  const g = fresh();
  ev(g, `rivalBrand('yuechen').cash = 4000000; rivalState().lastOpenDay = 214;`);
  const r = J(g, `rivalCompanyDecide('yuechen', { force: true })`);
  expect(r.ok).toBe(true); expect(r.action).toBe('rd');
  expect(ev(g, `rivalBrand('yuechen').quality`)).toBe(89);
  expect(ev(g, `rivalBrand('yuechen').cash`)).toBe(4000000 - 80000);
  expect(J(g, 'rivalState().dishActive').length).toBe(1);
  expect(parts(g, 5, 214).some(p => p.kind === 'dish' && p.brandId === 'yuechen')).toBe(true);
});

/* ================= 收缩 / 倒闭 / 收购 ================= */

test('资金枯竭关店止血：店真关、员工真减、压力消失、大事记与应对建议都看得见', () => {
  const g = fresh();
  ev(g, `rivalBrand('diandou').cash = 100000;`);
  expect(co(g, 'diandou').fundLabel).toBe('枯竭');
  expect(parts(g, 4, 214).some(p => p.brandId === 'diandou')).toBe(true);
  const r = J(g, `rivalCompanyDecide('diandou', { force: true })`);
  expect(r.ok).toBe(true); expect(r.action).toBe('close');
  const c = co(g, 'diandou');
  expect(c.storesGZ).toBe(5); expect(c.storeDelta).toBe(-1); expect(c.closed).toBe(1);
  expect(c.staff).toBe(78 - 13);
  expect(ev(g, `rivalBrand('diandou').cash`)).toBe(100000 - 20000); // 遣散退租真扣
  expect(ev(g, `rivalStoreById('rs-diandou-tx').state`)).toBe('已关店');
  expect(parts(g, 4, 214).some(p => p.brandId === 'diandou')).toBe(false); // 压力真消失
  expect(J(g, 'rivalActiveActions()').some(a => a.kind === 'company-distress' && a.brandId === 'diandou')).toBe(true);
  expect(J(g, 'rivalSuggestions()').some(x => x.title.includes('撑不住了'))).toBe(true);
  expect(ev(g, 'rivalIntelHTML()')).toContain('已关 1 家');
});

test('倒闭退出：只剩一家店枯竭满月后关门退出，地图店关停、BIZ 店数清零、不再出手', () => {
  const g = fresh();
  ev(g, `(function(){ var b = rivalBrand('weixiansheng'); b.cash = 100000; b.storesGZ = 1; b.company.distressDays = 30; })()`);
  tick(g, 215);
  const c = co(g, 'weixiansheng');
  expect(c.exited).toBe(true); expect(c.storesGZ).toBe(0); expect(c.staff).toBe(0);
  expect(ev(g, `rivalBrand('weixiansheng').stance`)).toBe('已退出');
  expect(ev(g, `rivalStoreById('rs-wei-kechun').state`)).toBe('已关店');
  expect(parts(g, 2, 215).some(p => p.brandId === 'weixiansheng')).toBe(false);
  expect(J(g, `rivalCompanyDecide('weixiansheng', { force: true })`).ok).toBe(false);
  expect(ev(g, `rivalOpenStore('weixiansheng', { anchorStoreId: 5 })`)).toBe(null);
  expect(ev(g, 'rivalIntelHTML()')).toContain('已退出广州');
  // 退出后日推进不再给它记日常开销、姿态不翻回
  tick(g, 220);
  expect(ev(g, `rivalBrand('weixiansheng').stance`)).toBe('已退出');
  expect(J(g, `rivalState().settleLog.filter(e => e.brandId === 'weixiansheng' && e.day > 215)`).length).toBe(0);
});

test('强者收购弱者门店：店换招牌品类、员工跟着走、钱真划账、压力换成买家', () => {
  const g = fresh();
  ev(g, `rivalBrand('laoguang').cash = 6000000; rivalBrand('diandou').cash = 200000;`);
  const r = J(g, `GAME.mut.rivals.companyDecide('laoguang', { force: true })`);
  expect(r.ok).toBe(true); expect(r.action).toBe('acquire'); expect(r.weakId).toBe('diandou');
  expect(r.price).toBe(163333); // 15 万 + 弱者单店现金约 3.3 万 × 0.4
  expect(ev(g, `rivalBrand('laoguang').cash`)).toBe(6000000 - 163333);
  expect(ev(g, `rivalBrand('diandou').cash`)).toBe(200000 + 163333);
  expect(co(g, 'laoguang').storesGZ).toBe(23);
  expect(co(g, 'diandou').storesGZ).toBe(5);
  expect(co(g, 'laoguang').acquired).toBe(1);
  expect(co(g, 'diandou').sold).toBe(1);
  const rs = J(g, `rivalStoreById('rs-diandou-tx')`);
  expect(rs.brandId).toBe('laoguang');
  expect(rs.name).toContain('老广记');
  expect(rs.kind).toBe('粤菜');
  expect(parts(g, 4, 214).some(p => p.brandId === 'laoguang')).toBe(true);
  expect(parts(g, 4, 214).some(p => p.brandId === 'diandou')).toBe(false);
  const logs = J(g, `rivalState().settleLog.filter(e => e.kind === 'company-acquire' || e.kind === 'company-sold')`);
  expect(logs.map(e => e.amount).sort((a, b) => a - b)).toEqual([-163333, 163333]);
});

test('每周自主决策：观察期满后枯竭的同行不用人催，自己关店收缩并留下周度近况', () => {
  const g = fresh();
  ev(g, `rivalState().unlock.promo = 214; rivalBrand('diandou').cash = 100000;`);
  tick(g, 240);
  const c = co(g, 'diandou');
  expect(c.closed).toBeGreaterThanOrEqual(1);
  expect(c.storesGZ).toBeLessThan(6);
  expect(c.hist.length).toBeGreaterThanOrEqual(1);
  expect(J(g, `rivalState().log.filter(e => e.kind === 'company-close')`).length).toBeGreaterThanOrEqual(1);
});

/* ================= 存档 / 旧档 / 确定性 ================= */

test('旧档补齐与存档往返：删掉 company 按当下店数补齐；克隆恢复后逐字节一致', () => {
  const g = fresh();
  tick(g, 230);
  const saved = ev(g, 'JSON.stringify(GAME.state.rivals)');
  ev(g, `GAME.state.rivals = JSON.parse(${JSON.stringify(saved)}); rivalState();`);
  expect(ev(g, 'JSON.stringify(GAME.state.rivals)')).toBe(saved);
  ev(g, `rivalState().brands.forEach(b => { delete b.company; }); delete rivalState().lastCoAcquireDay;`);
  const d = J(g, 'rivalCompanyData()');
  expect(d.brands.map(b => b.strategy)).toEqual(['品质型', '价格型', '扩张型', '保守型']);
  expect(d.brands.every(b => b.storeDelta === 0 && b.staff > 0)).toBe(true);
  expect(ev(g, 'rivalState().lastCoAcquireDay')).toBe(-999);
});

test('已并入行无疆的品牌不复活：姿态不变、无日常开销、近况显示已并入', () => {
  const g = fresh();
  ev(g, `(function(){ var b = rivalBrand('diandou'); b.exited = true; b.stance = '已并入'; b.storesGZ = 0; b.cash = 0; b.aggr = 0; })()`);
  tick(g, 220);
  expect(ev(g, `rivalBrand('diandou').stance`)).toBe('已并入');
  expect(J(g, `rivalState().settleLog.filter(e => e.brandId === 'diandou')`).length).toBe(0);
  const c = co(g, 'diandou');
  expect(c.exited).toBe(true); expect(c.staff).toBe(0); expect(c.fundLabel).toBe('已并入行无疆');
});

test('确定性回放：两独立游戏同种子推进到第 300 天，公司层状态逐字节一致', () => {
  function run() {
    const g = fresh(false);
    tick(g, 300);
    return ev(g, 'JSON.stringify({ b: rivalState().brands, s: rivalState().stores, seq: rivalState().seq, log: rivalState().log })');
  }
  expect(run()).toBe(run());
});
