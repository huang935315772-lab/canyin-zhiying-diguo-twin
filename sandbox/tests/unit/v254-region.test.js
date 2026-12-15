/* twin v2.54 · A 组区域扩张深化：
 * 三大城市群总览只读现算；区域总部满 3 家可设、设立费 ¥30 万真扣、
 * 运营费 ¥4 万/月每满 30 天日界结算、撤销停扣；跨城供应链协同
 * 含在运营费里，每店每月省 ¥1.2 万、单群封顶 ¥9.6 万真进现金；
 * 欠费记欠账、协同停发，补清后下一期恢复。全部玩家亲手开启，
 * 默认开局零变化，现金不够整笔拒绝零副作用。
 * 加载方式同 v253（createGame + vm 直载）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const setCash = (g, n) => ev(g, `GAME.state.money.cash = ${n};`);
const hasKey = g => ev(g, `'region' in GAME.state && GAME.state.region != null`);

/* 按城市摆店：{ 广州: 2, 深圳: 1 } 之类，开局日第 214 天。 */
function newRegionGame(cities = { '广州': 2, '深圳': 1, '上海': 2, '杭州': 1, '北京': 2 }, cash0 = 2000000) {
  const g = createGame();
  load(g, 'region.js');
  const list = [];
  let id = 1;
  for (const [city, n] of Object.entries(cities)) {
    for (let i = 0; i < n; i++) list.push({ id: id++, name: '行无疆·店' + id, city, health: 80 });
  }
  ev(g, `GAME.state.stores.list = ${JSON.stringify(list)};
    GAME.state.stores.total = ${list.length};
    GAME.state.money.cash = ${cash0};`);
  return g;
}
const cluster = (g, id) => J(g, 'regionOverview()').clusters.find(c => c.id === id);

test('零变化：只看总览/界面/日界/恢复都不落键、不动现金，总览现算正确', () => {
  const g = newRegionGame();
  const ov = J(g, 'regionOverview()');
  expect(ov.started).toBe(false);
  const gba = ov.clusters.find(c => c.id === 'gba');
  expect(gba.storeCount).toBe(3);
  expect(gba.cities).toEqual([{ city: '广州', stores: 2 }, { city: '深圳', stores: 1 }]);
  expect(gba.coveredCities).toBe(2);
  expect(gba.eligible).toBe(true);
  expect(gba.rating).toContain('站稳了');
  expect(ov.clusters.find(c => c.id === 'yrd').storeCount).toBe(3);
  const jjj = ov.clusters.find(c => c.id === 'jjj');
  expect(jjj.storeCount).toBe(2);
  expect(jjj.eligible).toBe(false);
  expect(jjj.rating).toContain('刚起步');
  expect(ev(g, 'regionHTML()')).toContain('粤港澳大湾区');
  expect(J(g, 'regionV254Tick(300)').changed).toBe(false);
  expect(ev(g, 'regionRestore()')).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(2000000);
});

test('门店名册读不到标暂无不编数，设立被拒且不落键', () => {
  const g = newRegionGame();
  ev(g, 'GAME.state.stores.list = null;');
  const gba = cluster(g, 'gba');
  expect(gba.storeCount).toBeNull();
  expect(gba.cities[0].stores).toBeNull();
  expect(gba.synergyMonthly).toBeNull();
  expect(ev(g, 'regionHTML()')).toContain('门店数暂无');
  const r = J(g, `GAME.mut.region.setupHQ('gba')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('暂无');
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(2000000);
});

test('门槛拦截：群内不足 3 家设不了，不落键不动现金', () => {
  const g = newRegionGame();
  const r = J(g, `GAME.mut.region.setupHQ('jjj')`); // 北京只有 2 家
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('满 3 家');
  expect(J(g, `GAME.mut.region.setupHQ('nowhere')`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(2000000);
});

test('设立真扣设立费，重复设立不重复扣，下一期 30 天后', () => {
  const g = newRegionGame();
  const r = J(g, `GAME.mut.region.setupHQ('gba')`);
  expect(r.ok).toBe(true);
  expect(r.setupFee).toBe(300000);
  expect(r.nextBillDay).toBe(244); // 第 214 天设立
  expect(cash(g)).toBe(1700000);
  expect(hasKey(g)).toBe(true);
  const again = J(g, `GAME.mut.region.setupHQ('gba')`);
  expect(again.ok).toBe(false);
  expect(again.already).toBe(true);
  expect(cash(g)).toBe(1700000);
  const hq = cluster(g, 'gba').hq;
  expect(hq.monthlyFee).toBe(40000);
  expect(hq.synergy).toBe(false);
  expect(hq.arrears).toBe(0);
});

test('现金不够设立整笔拒绝：不落键、现金一分不动', () => {
  const g = newRegionGame(undefined, 299999);
  const r = J(g, `GAME.mut.region.setupHQ('gba')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金不够');
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(299999);
});

test('月费与协同同日结算且幂等：到期才扣发，重复日界不重复', () => {
  const g = newRegionGame();
  ev(g, `GAME.mut.region.setupHQ('gba'); GAME.mut.region.setSynergy('gba', true);`);
  expect(cash(g)).toBe(1700000);
  expect(J(g, 'regionV254Tick(243)').changed).toBe(false); // 还没满 30 天
  expect(cash(g)).toBe(1700000);
  const t = J(g, 'regionV254Tick(244)');
  expect(t.changed).toBe(true);
  expect(t.charged).toBe(40000);
  expect(t.saved).toBe(36000); // 3 家店 × ¥12,000
  expect(cash(g)).toBe(1700000 - 40000 + 36000);
  expect(J(g, 'regionV254Tick(244)').changed).toBe(false); // 同一天重复调
  expect(J(g, 'regionV254Tick(245)').changed).toBe(false);
  expect(cash(g)).toBe(1696000);
  const t2 = J(g, 'regionV254Tick(274)'); // 第二期照常
  expect(t2.charged).toBe(40000);
  expect(t2.saved).toBe(36000);
  expect(cash(g)).toBe(1692000);
  const hq = cluster(g, 'gba').hq;
  expect(hq.feesPaid).toBe(80000);
  expect(hq.savingsGot).toBe(72000);
  expect(hq.nextBillDay).toBe(304);
});

test('协同封顶：10 家店每月只省封顶 ¥96,000，只算一次', () => {
  const g = newRegionGame({ '广州': 6, '深圳': 4 });
  expect(cluster(g, 'gba').synergyMonthly).toBe(96000);
  ev(g, `GAME.mut.region.setupHQ('gba'); GAME.mut.region.setSynergy('gba', true);`);
  const t = J(g, 'regionV254Tick(244)');
  expect(t.saved).toBe(96000);
  expect(cash(g)).toBe(2000000 - 300000 - 40000 + 96000);
});

test('协同没设总部开不了；关掉后只扣运营费不发节省', () => {
  const g = newRegionGame();
  const r = J(g, `GAME.mut.region.setSynergy('gba', true)`);
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  ev(g, `GAME.mut.region.setupHQ('gba');
    GAME.mut.region.setSynergy('gba', true);
    GAME.mut.region.setSynergy('gba', false);`);
  const t = J(g, 'regionV254Tick(244)');
  expect(t.charged).toBe(40000);
  expect(t.saved).toBe(0);
  expect(cash(g)).toBe(1660000);
});

test('欠费停收益、补付现金不够拒绝、补清后下一期恢复且不补发', () => {
  const g = newRegionGame();
  ev(g, `GAME.mut.region.setupHQ('gba'); GAME.mut.region.setSynergy('gba', true);`);
  setCash(g, 10000); // 结算日现金不够付 ¥40,000
  const t = J(g, 'regionV254Tick(244)');
  expect(t.charged).toBe(0);
  expect(t.saved).toBe(0); // 协同停发
  expect(t.arrearsAdded).toBe(40000);
  expect(cash(g)).toBe(10000);
  expect(cluster(g, 'gba').hq.arrears).toBe(40000);
  // 再欠一期
  expect(J(g, 'regionV254Tick(274)').arrearsAdded).toBe(40000);
  expect(cluster(g, 'gba').hq.arrears).toBe(80000);
  // 现金不够补付：整笔拒绝，欠账原样
  const bad = J(g, `GAME.mut.region.payArrears('gba')`);
  expect(bad.ok).toBe(false);
  expect(cluster(g, 'gba').hq.arrears).toBe(80000);
  expect(cash(g)).toBe(10000);
  // 补清后下一期恢复，欠费两期的节省不补发
  setCash(g, 500000);
  const pay = J(g, `GAME.mut.region.payArrears('gba')`);
  expect(pay.ok).toBe(true);
  expect(pay.paid).toBe(80000);
  expect(cash(g)).toBe(420000);
  const t3 = J(g, 'regionV254Tick(304)');
  expect(t3.charged).toBe(40000);
  expect(t3.saved).toBe(36000);
  expect(cash(g)).toBe(416000);
  expect(J(g, `GAME.mut.region.payArrears('gba')`).ok).toBe(false); // 不欠了
});

test('撤销停扣；撤销后欠账仍要补，补清前不能重新设立', () => {
  const g = newRegionGame();
  ev(g, `GAME.mut.region.setupHQ('gba'); GAME.mut.region.setSynergy('gba', true);`);
  expect(J(g, `GAME.mut.region.closeHQ('gba')`).ok).toBe(true);
  expect(J(g, 'regionV254Tick(400)').changed).toBe(false); // 撤销后不再扣
  expect(cash(g)).toBe(1700000);
  // 重新设立要再付设立费
  expect(J(g, `GAME.mut.region.setupHQ('gba')`).ok).toBe(true);
  expect(cash(g)).toBe(1400000);
  // 欠一期后撤销：往后不再新增欠账，但旧账还在
  ev(g, `GAME.mut.region.setSynergy('gba', true);`);
  setCash(g, 0);
  ev(g, 'regionV254Tick(430)'); // 设立日 214 + 30×… 上一设立 nextBill=244，跳天补算到 430 前的期
  const arrears = cluster(g, 'gba').hq.arrears;
  expect(arrears).toBeGreaterThan(0);
  expect(J(g, `GAME.mut.region.closeHQ('gba')`).arrears).toBe(arrears);
  ev(g, 'regionV254Tick(600)');
  expect(cluster(g, 'gba').arrears).toBe(arrears); // 停扣，不再涨
  const r = J(g, `GAME.mut.region.setupHQ('gba')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('先补清');
  setCash(g, 1000000);
  expect(J(g, `GAME.mut.region.payArrears('gba')`).ok).toBe(true);
  expect(J(g, `GAME.mut.region.setupHQ('gba')`).ok).toBe(true);
});

test('旧档无键可读、残缺字段 restore 自愈后照常结算', () => {
  const g = newRegionGame();
  expect(ev(g, 'regionRestore()')).toBe(false);
  expect(hasKey(g)).toBe(false);
  ev(g, `GAME.state.region = { clusters: { gba: { active: true },
    bogus: { active: true }, yrd: '坏了' }, log: '坏了' };`);
  expect(ev(g, 'regionRestore()')).toBe(true);
  const st = J(g, 'GAME.state.region');
  expect(Object.keys(st.clusters)).toEqual(['gba']);
  expect(st.clusters.gba.arrears).toBe(0);
  expect(st.clusters.gba.synergy).toBe(false);
  expect(st.clusters.gba.nextBillDay).toBe(244); // 自愈为今天 + 30
  expect(st.log).toEqual([]);
  const t = J(g, 'regionV254Tick(244)');
  expect(t.charged).toBe(40000);
  expect(cash(g)).toBe(1960000);
});

test('界面有内容、按钮直调 GAME.mut.region 带 data 属性、无禁词', () => {
  const g = newRegionGame();
  let html = ev(g, 'regionHTML()');
  expect(html).toContain('城市群与区域总部');
  expect(html).toContain('长三角');
  expect(html).toContain('京津冀');
  expect(html).toContain(`onclick="GAME.mut.region.setupHQ('gba')"`);
  expect(html).toContain('data-region-action="setupHQ"');
  expect(html).toContain('data-cluster="gba"');
  expect(html).toContain('还差 1 家'); // 京津冀 2 家
  ev(g, `GAME.mut.region.setupHQ('gba');`);
  html = ev(g, 'regionHTML()');
  expect(html).toContain('区域总部开着');
  expect(html).toContain(`onclick="GAME.mut.region.setSynergy('gba',true)"`);
  expect(html).toContain(`onclick="GAME.mut.region.closeHQ('gba')"`);
  ev(g, `GAME.mut.region.setSynergy('gba', true); GAME.state.money.cash = 0;
    regionV254Tick(244);`);
  html = ev(g, 'regionHTML()');
  expect(html).toContain('还欠着运营费 ¥40,000');
  expect(html).toContain(`onclick="GAME.mut.region.payArrears('gba')"`);
  expect(html).toContain('协同省下的钱停发');

  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG', '模型'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(ev(g, 'typeof GAME.mut.region.setupHQ')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.region.tick')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.regionOverview')).toBe('function');
});
