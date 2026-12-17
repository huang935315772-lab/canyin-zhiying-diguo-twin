/* twin v2.58 · 保险数值平衡：
 * 1) 保费与赔付期望校准：财产险每店每年 ¥2,100、营业中断险
 *    ¥700（免赔 ¥3,000），三类出险概率下调，期望赔付率落在
 *    55%–75%（riskmgmtExpectedPayout 确定性复算），界面明示
 *    每店保费/保额/免赔/保障范围。
 * 2) 出险停客流：riskmgmtStoreTrafficFactor(storeId, day) 停业
 *    期返回 <1（分档）、无出险恒 1；真扣的停业损失只算照付的
 *    固定开支，少卖的钱走客流出口，不双计。
 * 3) 聚合门店抽查：只读 sim2.aggStores 名册（60 家、含城市），
 *    每家每周轮抽一次、抽查日按七天累计机会演算，与详细店
 *    同口径；出事真扣、逐笔列城市与损失、理赔走既有台账。
 * 跳天不补算、确定性、同日同店固定、难度倍率守卫读取保持。
 * 加载方式同 v255–v257（createGame + vm 直载）。 */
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

function newGame() {
  const g = createGame(); // 开局第 214 天
  load(g, 'riskmgmt.js');
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.stores = { total: 10, gz: 2, list: [
      { id: 1, name: '行无疆·广州1店', city: '广州', health: 90, revenue: 6000 },
      { id: 2, name: '行无疆·广州2店', city: '广州', health: 80, revenue: 6000 } ] };`);
  return g;
}
/* 聚合名册照 sim.js 的样子种子：60 家、id agg_N、城市六城轮转。 */
function aggGame() {
  const g = createGame();
  load(g, 'riskmgmt.js');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores = { total: 68, gz: 8, list: [] };
    var cities = ['广州', '上海', '北京', '深圳', '杭州', '成都'];
    GAME.state.sim2.aggStores = [];
    for (var i = 0; i < 60; i++) {
      var city = cities[i % cities.length];
      GAME.state.sim2.aggStores.push({ id: 'agg_' + (i + 1), agg: true,
        name: '行无疆·' + city + '聚合' + (i + 1) + '店', city: city,
        status: '营业中', health: 85 });
    }`);
  return g;
}
function setProbs(g, only) {
  ev(g, `Object.keys(RISK_PARAMS.incidents).forEach(function (k) {
    RISK_PARAMS.incidents[k].dailyProbPerStore = (k === ${JSON.stringify(only)}) ? 1 : 0;
  });`);
}
const tickTo = (g, day) => { ev(g, `GAME.state.time.day = ${day};`); return J(g, `riskmgmtV255Tick(${day})`); };

test('期望赔付校准：两份保单与合算赔付率都在 55%–75%', () => {
  const g = newGame();
  const e = J(g, 'riskmgmtExpectedPayout()');
  expect(e.dailyRevenueYuan).toBe(6000);
  // 校准后参数集中在顶部常量区
  expect(J(g, `({ p: RISK_PARAMS.insurance.property.premiumPerStoreYuan,
    i: RISK_PARAMS.insurance.interruption.premiumPerStoreYuan,
    ided: RISK_PARAMS.insurance.interruption.deductibleYuan,
    fire: RISK_PARAMS.incidents.fire.dailyProbPerStore,
    utility: RISK_PARAMS.incidents.utility.dailyProbPerStore,
    equipment: RISK_PARAMS.incidents.equipment.dailyProbPerStore })`))
    .toEqual({ p: 2100, i: 700, ided: 3000,
      fire: 0.000012, utility: 0.00008, equipment: 0.0001 });
  expect(e.property.expectedPayoutPerStoreYuan).toBeGreaterThan(1400);
  expect(e.property.expectedPayoutPerStoreYuan).toBeLessThan(1500);
  expect(e.interruption.expectedPayoutPerStoreYuan).toBeGreaterThan(400);
  expect(e.interruption.expectedPayoutPerStoreYuan).toBeLessThan(480);
  for (const part of [e.property, e.interruption, e.combined]) {
    expect(part.payoutRatio).toBeGreaterThanOrEqual(0.55);
    expect(part.payoutRatio).toBeLessThanOrEqual(0.75);
  }
  // 逐类年机会与期望可复算、加总对得上
  expect(e.byType.map(x => x.type)).toEqual(['fire', 'utility', 'equipment']);
  const sumP = e.byType.reduce((a, x) => a + x.propertyExpectedYuan, 0);
  const sumI = e.byType.reduce((a, x) => a + x.interruptionExpectedYuan, 0);
  expect(sumP).toBeCloseTo(e.property.expectedPayoutPerStoreYuan, 6);
  expect(sumI).toBeCloseTo(e.interruption.expectedPayoutPerStoreYuan, 6);
  // 总览里也带同一份测算；纯演算不落键不动现金
  expect(J(g, 'riskmgmtOverview()').expectedPayout.combined.payoutRatio)
    .toBeCloseTo(e.combined.payoutRatio, 10);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('界面明示保费与保障范围，不藏数', () => {
  const g = newGame();
  const html = ev(g, 'riskmgmtHTML()');
  for (const t of ['财产险', '每店每年保费 ¥2,100', '每店保额 ¥500,000',
    '营业中断险', '每店每年保费 ¥700', '每店保额 ¥200,000',
    '免赔额 ¥5,000', '免赔额 ¥3,000', '保的是火灾、水损、设备损坏、盗抢',
    '一年保费 ¥21,000', '一年保费 ¥7,000']) {
    expect(html).toContain(t);
  }
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  // 新保费真扣：10 店财产险 21000、营业中断险 7000
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');
    GAME.mut.riskmgmt.buyInsurance('interruption');`);
  expect(cash(g)).toBe(1000000 - 21000 - 7000);
  // 营业中断险新免赔 3000：损失 13000 预计赔 10000
  ev(g, `GAME.state.riskmgmt.incidents.push({ id: 'INC-BI', day: 214, type: 'fire', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 0, interruptionLossYuan: 13000, totalLossYuan: 13000, paidYuan: 13000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' });`);
  const r = J(g, `GAME.mut.riskmgmt.fileClaim('interruption', 'INC-BI-interruption', 13000, '停业')`);
  expect(r).toMatchObject({ ok: true, status: '待审', payoutYuan: 10000 });
});

test('停客流出口：停业期来客真变少，分档、无出险恒 1、不落键', () => {
  const g = newGame();
  // 没出过事：查谁都是 1，不落键
  expect(ev(g, 'riskmgmtStoreTrafficFactor(1, 215)')).toBe(1);
  expect(ev(g, `riskmgmtStoreTrafficFactor('行无疆·广州1店', 215)`)).toBe(1);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  setProbs(g, 'fire');
  const planned = J(g, 'riskmgmtIncidentsForDay(215)');
  const r = tickTo(g, 215);
  setProbs(g, null);
  expect(r.incidents.length).toBe(2);
  const inc = r.incidents[0];
  expect(inc.trafficFactor).toBeGreaterThanOrEqual(0);
  expect(inc.trafficFactor).toBeLessThanOrEqual(0.15); // 火灾最重
  // 出事日到恢复日前一天 <1，之前与恢复日回到 1；id 与店名都认
  expect(ev(g, 'riskmgmtStoreTrafficFactor(1, 214)')).toBe(1);
  expect(ev(g, 'riskmgmtStoreTrafficFactor(1, 215)')).toBe(inc.trafficFactor);
  expect(ev(g, `riskmgmtStoreTrafficFactor(1, ${inc.untilDay - 1})`)).toBe(inc.trafficFactor);
  expect(ev(g, `riskmgmtStoreTrafficFactor(1, ${inc.untilDay})`)).toBe(1);
  expect(ev(g, `riskmgmtStoreTrafficFactor('行无疆·广州1店', 215)`)).toBe(inc.trafficFactor);
  expect(ev(g, 'riskmgmtStoreTrafficFactor(999, 215)')).toBe(1);
  expect(ev(g, 'GAME.sel.riskmgmtStoreTrafficFactor(1, 215)')).toBe(inc.trafficFactor);
  // 设备故障档位轻得多
  const g2 = newGame();
  setProbs(g2, 'equipment');
  const r2 = tickTo(g2, 215);
  setProbs(g2, null);
  expect(r2.incidents[0].trafficFactor).toBeGreaterThanOrEqual(0.35);
  expect(r2.incidents[0].trafficFactor).toBeLessThanOrEqual(0.7);
  expect(ev(g2, 'riskmgmtStoreTrafficFactor(2, 215)')).toBe(r2.incidents[1].trafficFactor);
});

test('防双计分工：真扣只算固定开支，少卖的钱走客流，文案明示', () => {
  const g = newGame();
  setProbs(g, 'fire');
  const planned = J(g, 'riskmgmtIncidentsForDay(215)');
  tickTo(g, 215);
  setProbs(g, null);
  // 现金只扣财产损失 + 停业固定开支，不再另扣少卖的钱
  expect(cash(g)).toBe(1000000 - planned.reduce((a, x) => a + x.totalLossYuan, 0));
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.incidents[0].text).toContain('少卖的钱体现在这家店的营业额里');
  expect(ov.incidents[0].text).toContain('照付的开支，两笔不重复算');
  expect(ov.incidents[0].text).toContain('来客');
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('两笔不重复算');
  expect(html).toContain('广州的');
});

test('聚合抽查出险：按城市逐笔列示、真扣、理赔走台账、客流出口有效', () => {
  const g = aggGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');
    GAME.mut.riskmgmt.buyInsurance('interruption');`); // 68 店：142800+47600
  expect(cash(g)).toBe(5000000 - 142800 - 47600);
  setProbs(g, 'equipment'); // 抽查日轮到的店必出设备故障
  const planned = J(g, 'riskmgmtAggregateIncidentsForDay(215)');
  expect(planned.length).toBe(3); // 当天上限 3 家
  expect(planned.every(x => x.aggregate && x.city)).toBe(true);
  expect(planned.map(x => x.city)).toEqual(['成都', '广州', '上海']);
  // 纯演算确定性：同日再算一字不差
  expect(J(g, 'riskmgmtAggregateIncidentsForDay(215)')).toEqual(planned);
  const r = tickTo(g, 215);
  setProbs(g, null);
  expect(r.incidents.length).toBe(3);
  expect(r.incidents.every(x => x.aggregate)).toBe(true);
  const totalLoss = planned.reduce((a, x) => a + x.totalLossYuan, 0);
  expect(cash(g)).toBe(5000000 - 190400 - totalLoss);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.incidents.map(x => x.city)).toEqual(['成都', '广州', '上海']);
  expect(ov.claimSummary.pendingCount).toBe(6); // 每家财产+停业两笔
  expect(ov.claims.every(c => c.city)).toBe(true);
  expect(ov.incidents[0].claims[0]).toMatchObject({ insuranceName: '财产险', status: '待审' });
  expect(ov.incidents[0].claims[1]).toMatchObject({ insuranceName: '营业中断险', status: '待审' });
  const html = ev(g, 'riskmgmtHTML()');
  for (const t of ['成都的行无疆·成都聚合6店出了设备故障', '财产损失', '停业损失']) {
    expect(html).toContain(t);
  }
  // 聚合店停业期客流出口同样 <1，恢复日回 1
  const inc = ov.incidents[0];
  expect(ev(g, `riskmgmtStoreTrafficFactor('${inc.storeKey.replace(/^id/, '')}', 215)`))
    .toBe(inc.trafficFactor);
  expect(ev(g, `riskmgmtStoreTrafficFactor('agg_6', ${inc.untilDay})`)).toBe(1);
  // 同一天重复日界不重复扣
  expect(tickTo(g, 215).changed).toBe(false);
  expect(cash(g)).toBe(5000000 - 190400 - totalLoss);
});

test('聚合抽查口径：名册不在不抽查，难度倍率守卫，长期频率与详细店一致', () => {
  const g = newGame(); // 没有 sim2.aggStores 名册
  setProbs(g, 'fire');
  expect(J(g, 'riskmgmtAggregateIncidentsForDay(215)')).toEqual([]);
  const a = aggGame();
  setProbs(a, 'fire');
  ev(a, 'paceEventFactor = function () { return 0; };');
  expect(J(a, 'riskmgmtAggregateIncidentsForDay(215)')).toEqual([]);
  ev(a, 'paceEventFactor = function () { return 1; };'); // 标准档
  expect(J(a, 'riskmgmtAggregateIncidentsForDay(215)').length).toBe(3);
  // 默认概率十年纯演算：60 家期望约 42 起（与详细店每店每天同口径）
  const b = aggGame();
  let total = 0;
  for (let d = 214; d < 214 + 3650; d++) {
    total += J(b, `riskmgmtAggregateIncidentsForDay(${d})`).length;
  }
  expect(total).toBeGreaterThan(20);
  expect(total).toBeLessThan(70);
  expect(ev(b, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(cash(b)).toBe(5000000);
});

test('详细店与聚合店同一天合计不超过上限，跳天不补抽查', () => {
  const g = aggGame();
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', revenue: 6000 },
    { id: 2, name: '行无疆·广州2店', city: '广州', revenue: 6000 } ];
    GAME.mut.riskmgmt.buyInsurance('property');`);
  setProbs(g, 'fire');
  const r = tickTo(g, 215); // 详细 2 家 + 聚合补 1 家 = 上限 3
  setProbs(g, null);
  expect(r.incidents.length).toBe(3);
  expect(r.incidents.filter(x => !x.aggregate).length).toBe(2);
  expect(r.incidents.filter(x => x.aggregate).length).toBe(1);
  // 跳天：从 215 直接到 222，只结算 222 当天，不补中间日
  setProbs(g, 'equipment');
  const r2 = tickTo(g, 222);
  setProbs(g, null);
  expect(r2.incidents.length).toBeGreaterThan(0);
  expect(r2.incidents.every(x => x.day === 222)).toBe(true);
});

test('零变化：没出事不落键不动现金（聚合名册在也一样）', () => {
  const g = aggGame();
  setProbs(g, null);
  expect(tickTo(g, 215).changed).toBe(false);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(cash(g)).toBe(5000000);
  expect(ev(g, `riskmgmtStoreTrafficFactor('agg_1', 215)`)).toBe(1);
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('还没有门店出事的记录');
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
});

test('旧档可读：出事记录缺新字段自愈，客流出口按店名认', () => {
  const g = newGame();
  ev(g, `GAME.state.riskmgmt = {
    policies: {}, claims: [], drills: {}, log: [],
    lastDay: 214, lastTickDay: 214, seq: 0,
    incidents: [{ id: 'INC-OLD', type: 'fire', storeName: '行无疆·广州1店',
      day: 213, propertyLossYuan: 80000, interruptionLossYuan: 20000,
      totalLossYuan: 100000, paidYuan: 100000, arrearsYuan: 0,
      affectedDays: 5 }],
    incidentArrears: [] };`);
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.incidents[0]).toMatchObject({ city: '', aggregate: false, storeKey: '' });
  expect(ov.incidents[0].trafficFactor).toBeCloseTo(0.075, 10); // 火灾档中值
  expect(ev(g, 'riskmgmtStoreTrafficFactor(1, 215)')).toBeCloseTo(0.075, 10);
  expect(ev(g, 'riskmgmtStoreTrafficFactor(1, 218)')).toBe(1); // 213+5 恢复
  expect(cash(g)).toBe(1000000);
});

test('界面文案无禁词', () => {
  const g = aggGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');
    GAME.mut.riskmgmt.buyInsurance('interruption');`);
  setProbs(g, 'fire');
  tickTo(g, 215);
  setProbs(g, null);
  const html = ev(g, 'riskmgmtHTML()');
  for (const t of ['门店出事记录', '财产损失', '停业损失', '两笔不重复算', '成都的']) {
    expect(html).toContain(t);
  }
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG',
    '哈希', '概率', '参数', '演算', '聚合抽查', '期望赔付'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
});
