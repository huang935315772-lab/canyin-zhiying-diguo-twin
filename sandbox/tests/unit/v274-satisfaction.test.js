/* twin v2.74 员工满意度细到单店（v2.73 已知遗留：此前取总部
 * 名册平均、未细到单店）。
 * 口径：传门店时只算这家店读得到的人——店长（巡店留下的店长
 * 记录优先，与进店视察看到的同一个数；无记录时读换店长后在
 * 总部名册里的本人；再无读在岗名单里的店长个体，同人只算一
 * 次）+ 在岗店员里登记了满意度的人，能读到多少算多少；一家
 * 店一个人都读不到时回退全公司平均并在说法里明示。死区
 * 65–80 分与封顶（九成五五到一点零三）与 v2.73 不变；开局各
 * 店无单店记录、回退平均约 72 分在死区内，逐店来客零变化，
 * 查看/算来客不替店长建记录、不落新键。sim 来客与 cust2 需
 * 求基数乘同一个单店值，两条路径互斥不叠乘。
 * 新增界面文案逐行复查：只写游戏世界里的事，无架构词。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function staffGame() {
  const g = createGame();
  load(g, 'sim.js'); load(g, 'customer/cust2.js');
  ev(g, 'seedTalent(); enrichEMP();');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', mgr: '店长甲', city: '广州', zone: '天河', seats: 100, health: 80, staff: 12 },
    { id: 2, name: '行无疆·广州2店', mgr: '店长乙', city: '广州', zone: '海珠', seats: 100, health: 80, staff: 12 },
  ];`);
  return g;
}
const store = (id) => `GAME.state.stores.list.find(s => s.id === ${id})`;
const viewOf = (g, id) => J(g, `staffServiceView(${store(id)})`);
const setCompanySat = (g, v) => ev(g, `EMP.forEach(e => { e.satisfaction = ${v}; })`);
const setMgrRec = (g, id, sat) => ev(g, `(function () {
  if (!GAME.state.immersion) GAME.state.immersion = { mgrs: {} };
  if (!GAME.state.immersion.mgrs) GAME.state.immersion.mgrs = {};
  GAME.state.immersion.mgrs['${id}'] = { name: '店长', storeId: ${id}, satisfaction: ${sat}, mood: 70, stress: 40 };
})()`);
const traffic = (g, id) => ev(g, `SIM.expectedTraffic(${store(id)}, 214)`);
const demand = (g, id) => ev(g, `custDemandBase(${store(id)}, 214)`);

test('开局零变化：各店无单店记录回退全公司平均，死区内逐店恒 1 且不落键', () => {
  const g = staffGame();
  const company = J(g, 'staffServiceView()');
  expect(company.count).toBe(203);
  expect(company.avg).toBeGreaterThan(65);
  expect(company.avg).toBeLessThan(80);
  for (const id of [1, 2]) {
    const v = viewOf(g, id);
    expect(v.fallback).toBe(true);
    expect(v.count).toBe(0);
    expect(v.avg).toBe(company.avg);
    expect(v.factor).toBe(1);
    expect(v.text).toContain('先按全公司平均');
    expect(v.text).toContain('招呼客人没受影响');
    expect(v.text).not.toMatch(ARCH_WORDS);
  }
  const t1 = traffic(g, 1), t2 = traffic(g, 2);
  const d1 = demand(g, 1), d2 = demand(g, 2);
  /* 与全公司平均钉在死区内（72 分）时逐位一致，即开局来客没被这一截动过 */
  setCompanySat(g, 72);
  expect(traffic(g, 1)).toBe(t1);
  expect(traffic(g, 2)).toBe(t2);
  expect(demand(g, 1)).toBe(d1);
  expect(demand(g, 2)).toBe(d2);
  /* 查看与算来客不替店长建记录、不种在岗名单 */
  expect(ev(g, 'GAME.state.immersion')).toBeNull();
  expect(ev(g, 'GAME.state.sim2.emp3')).toBeUndefined();
  /* 巡店后店长记录初值 70 分也在死区内，来客仍不变 */
  setMgrRec(g, 1, 70);
  expect(viewOf(g, 1).fallback).toBe(false);
  expect(viewOf(g, 1).factor).toBe(1);
  expect(traffic(g, 1)).toBe(t1);
  expect(demand(g, 1)).toBe(d1);
});

test('单店值计算：店长 + 登记了的店员，能读到多少算多少，同人只算一次', () => {
  const g = staffGame();
  setCompanySat(g, 72);
  setMgrRec(g, 1, 50);
  ev(g, `GAME.state.sim2.emp3 = { staff: { 1: [
    { id: 'm1', role: 'manager', satisfaction: 99 },
    { id: 'c1', role: 'chef', satisfaction: 70 },
    { id: 'c2', role: 'server', satisfaction: 60 },
    { id: 'c3', role: 'cashier' },
  ] } };`);
  const v = viewOf(g, 1);
  /* (店长 50 + 厨师 70 + 服务员 60) / 3 = 60；在岗名单里的店长
   * 个体 99 分是同一个人，不重复算；没登记的收银不编数 */
  expect(v.avg).toBe(60);
  expect(v.count).toBe(3);
  expect(v.mgrCount).toBe(1);
  expect(v.crewCount).toBe(2);
  expect(v.crewTotal).toBe(3);
  expect(v.fallback).toBe(false);
  expect(v.factor).toBe(0.988); /* 1 − (65−60)×0.25% */
  expect(v.text).toContain('本店员工满意度 60 分');
  expect(v.text).toContain('店长和 2 名登记了的店员');
  expect(v.text).toContain('本店来客比平常少约 1%');
  expect(v.text).not.toMatch(ARCH_WORDS);
  /* 只传 id 也能算（按门店表找店） */
  expect(J(g, 'staffServiceView(1)').avg).toBe(60);
});

test('店长读法：无巡店记录时读名册本人，有记录后以记录为准不双计', () => {
  const g = staffGame();
  setCompanySat(g, 72);
  /* 换店长后：2 店店长是名册里的人（mgrEmpId），满意度 90 分 */
  ev(g, `EMP[0].satisfaction = 90; ${store(2)}.mgrEmpId = EMP[0].id; ${store(2)}.mgr = EMP[0].name;`);
  let v = viewOf(g, 2);
  expect(v.fallback).toBe(false);
  expect(v.avg).toBe(90);
  expect(v.count).toBe(1);
  expect(v.factor).toBe(1.02);
  expect(v.text).toContain('眼下只有店长一人有记录');
  /* 巡店留下记录后以记录为准（与进店视察看到的同一个数），
   * 名册本人那份不再叠进来 */
  setMgrRec(g, 2, 50);
  v = viewOf(g, 2);
  expect(v.avg).toBe(50);
  expect(v.count).toBe(1);
  expect(v.factor).toBe(0.963); /* 1 − (65−50)×0.25%，取整到千分位 */
});

test('回退口径：读不到单店的人按全公司平均并明示，全公司也读不到恒 1', () => {
  const g = staffGame();
  setCompanySat(g, 55);
  const v = viewOf(g, 1);
  expect(v.fallback).toBe(true);
  expect(v.avg).toBe(55);
  expect(v.companyAvg).toBe(55);
  expect(v.companyCount).toBe(203);
  expect(v.factor).toBe(0.975);
  expect(v.text).toContain('本店员工还没逐个登记满意度，先按全公司平均 55 分看');
  expect(v.text).toContain('本店来客比平常少约 3%');
  expect(v.text).not.toMatch(ARCH_WORDS);
  /* 不传门店仍是全公司口径（人才总览那一行，v2.73 旧断言不破） */
  const co = J(g, 'staffServiceView()');
  expect(co.avg).toBe(55);
  expect(co.count).toBe(203);
  expect(ev(g, 'staffServiceFactor()')).toBe(0.975);
  /* 谁都没登记：不编数，来客恒 1，界面一行不显示 */
  ev(g, 'EMP.forEach(e => { delete e.satisfaction; })');
  const none = viewOf(g, 1);
  expect(none.avg).toBeNull();
  expect(none.factor).toBe(1);
  expect(none.text).toBe('');
  expect(ev(g, `storeStaffServiceHTML(${store(1)})`)).toBe('');
});

test('单店满意度变化只影响本店来客，两条路径同乘一个单店值', () => {
  const g = staffGame();
  setCompanySat(g, 72);
  setMgrRec(g, 1, 72);
  setMgrRec(g, 2, 72);
  const t1 = traffic(g, 1), t2 = traffic(g, 2);
  const d1 = demand(g, 1), d2 = demand(g, 2);
  /* 1 店店长满意度跌到 55 分：1 店两条路径各乘一次 0.975，2 店逐位不动 */
  setMgrRec(g, 1, 55);
  expect(ev(g, `staffServiceFactor(${store(1)})`)).toBe(0.975);
  expect(ev(g, `staffServiceFactor(${store(2)})`)).toBe(1);
  expect(demand(g, 1) / d1).toBeCloseTo(0.975, 6);
  expect(traffic(g, 1)).toBeLessThan(t1);
  expect(traffic(g, 1) / t1).toBeCloseTo(0.975, 2);
  expect(traffic(g, 2)).toBe(t2);
  expect(demand(g, 2)).toBe(d2);
  /* 1 店涨到 95 分：只多 3%（封顶），2 店仍不动 */
  setMgrRec(g, 1, 95);
  expect(demand(g, 1) / d1).toBeCloseTo(1.03, 6);
  expect(traffic(g, 2)).toBe(t2);
  expect(demand(g, 2)).toBe(d2);
});

test('死区与封顶口径不变：65/80 恒 1，再差九成五五、再好多 3%', () => {
  const g = staffGame();
  setCompanySat(g, 72);
  for (const [sat, f] of [[65, 1], [80, 1], [20, 0.955], [98, 1.03]]) {
    setMgrRec(g, 1, sat);
    expect(viewOf(g, 1).factor).toBe(f);
  }
  /* 只有店员登记、店长读不到时按店员算，同样封顶 */
  ev(g, `GAME.state.sim2.emp3 = { staff: { 2: [
    { id: 'c1', role: 'chef', satisfaction: 95 },
    { id: 'c2', role: 'server', satisfaction: 95 },
  ] } };`);
  const v = viewOf(g, 2);
  expect(v.avg).toBe(95);
  expect(v.mgrCount).toBe(0);
  expect(v.crewCount).toBe(2);
  expect(v.factor).toBe(1.03);
  expect(v.text).toContain('本店来客比平常多约 3%');
});

test('界面：单店详情与进店视察都看得到本店满意度与来客说法', () => {
  const g = staffGame();
  load(g, 'immersion-ui.js');
  setCompanySat(g, 72);
  setMgrRec(g, 1, 55);
  const html = ev(g, `storeStaffServiceHTML(${store(1)})`);
  expect(html).toContain('本店员工满意度');
  expect(html).toContain('55 分');
  expect(html).toContain('本店来客比平常少约 3%');
  expect(html).not.toMatch(ARCH_WORDS);
  /* 回退的店在详情里明示按全公司平均 */
  const fbHtml = ev(g, `storeStaffServiceHTML(${store(2)})`);
  expect(fbHtml).toContain('按全公司平均');
  expect(fbHtml).not.toMatch(ARCH_WORDS);
  /* 进店视察场景同样带这一句 */
  const sceneHtml = ev(g, `immStoreSceneUI({ storeId: 1, storeName: '行无疆·广州1店', mgrName: '店长甲', health: 80, mgrSatisfaction: 55, mgrMood: 70, mgrStress: 40, hall: {}, kitchen: {} }, 'hall')`);
  expect(sceneHtml).toContain('本店员工满意度 55 分');
  expect(sceneHtml).toContain('本店来客比平常少约 3%');
});
