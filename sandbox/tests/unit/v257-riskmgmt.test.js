/* twin v2.57 · 财产险与营业中断出险点 + 手动理赔审核期统一：
 * 火灾 / 停水停电 / 设备故障三类真实出险点，日界当天确定性演算
 * （同日同店固定、概率低、乘 paceEventFactor 守卫读取），财产
 * 损失与停业损失分开记、合计真扣现金、受影响天数明示，财产类
 * 走财产险、停业类走营业中断险自动登记，同一事件防重复，现金
 * 不够记欠账明示可补付。手动 fileClaim 改为与自动登记一致的
 * 7 天审核期（登记待审、到期日界真进现金、明示预计到账日），
 * 旧档已赔记录不受影响。没出险不落键、不动现金。
 * 加载方式同 v255/v256（createGame + vm 直载）。 */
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
      { id: 1, name: '行无疆·广州1店', health: 90, revenue: 6000 },
      { id: 2, name: '行无疆·广州2店', health: 80, revenue: 6000 } ] };`);
  return g;
}
/* 把三类出险概率钉死：只让指定一类必出（或全关），其余为零。
 * 参数集中在 RISK_PARAMS.incidents，测试直接调它。 */
function setProbs(g, only) {
  ev(g, `Object.keys(RISK_PARAMS.incidents).forEach(function (k) {
    RISK_PARAMS.incidents[k].dailyProbPerStore = (k === ${JSON.stringify(only)}) ? 1 : 0;
  });`);
}
const tickTo = (g, day) => { ev(g, `GAME.state.time.day = ${day};`); return J(g, `riskmgmtV255Tick(${day})`); };

test('零变化：没出险不落键不动现金，纯演算不留痕', () => {
  const g = newGame();
  expect(J(g, 'riskmgmtIncidentsForDay(214)')).toEqual([]);
  for (let d = 214; d < 244; d++) ev(g, `riskmgmtIncidentsForDay(${d});`);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(tickTo(g, 214).changed).toBe(false);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('还没有门店出事的记录');
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
});

test('确定性与低概率：同日同店结果固定，十年演算出事不多', () => {
  const g = newGame();
  let firstDay = null, first = null, total = 0;
  const byType = { fire: 0, utility: 0, equipment: 0 };
  for (let d = 214; d < 214 + 3650; d++) {
    const rows = J(g, `riskmgmtIncidentsForDay(${d})`);
    total += rows.length;
    rows.forEach(r => { byType[r.type] += 1; });
    if (firstDay == null && rows.length) { firstDay = d; first = rows; }
  }
  // 2 家店十年：期望约 12 起，火灾明显最少
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThan(40);
  expect(byType.fire).toBeLessThan(byType.utility + byType.equipment);
  // 同一天再演算、换一局再演算，结果一字不差
  expect(J(g, `riskmgmtIncidentsForDay(${firstDay})`)).toEqual(first);
  const g2 = newGame();
  expect(J(g2, `riskmgmtIncidentsForDay(${firstDay})`)).toEqual(first);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  // 真到那天日界结算，损失与演算一致
  const before = cash(g2);
  const r = tickTo(g2, firstDay);
  expect(r.incidents.length).toBe(first.length);
  expect(r.incidents[0].totalLossYuan).toBe(first[0].totalLossYuan);
  expect(cash(g2)).toBe(before - first.reduce((a, x) => a + x.totalLossYuan, 0));
});

test('难度倍率守卫读取：读不到恒 1，倍率 0 时不出事', () => {
  const g = newGame();
  setProbs(g, 'fire'); // 没装 pace.js，paceEventFactor 读不到 → 恒 1
  expect(J(g, 'riskmgmtIncidentsForDay(215)').length).toBe(2);
  ev(g, 'paceEventFactor = function () { return 0; };');
  expect(J(g, 'riskmgmtIncidentsForDay(215)')).toEqual([]);
  ev(g, 'paceEventFactor = function () { return 1; };'); // 标准档
  expect(J(g, 'riskmgmtIncidentsForDay(215)').length).toBe(2);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
});

test('火灾投保：财产/停业分开记真扣，两笔理赔待审 7 天到账', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');
    GAME.mut.riskmgmt.buyInsurance('interruption');`); // 保费 21000+7000（v2.58 校准）
  setProbs(g, 'fire');
  const planned = J(g, 'riskmgmtIncidentsForDay(215)');
  expect(planned.length).toBe(2); // 两家店同一天都着火（概率钉死为 1）
  const r = tickTo(g, 215);
  setProbs(g, null);
  expect(r.changed).toBe(true);
  expect(r.incidents.length).toBe(2);
  const totalLoss = planned.reduce((a, x) => a + x.totalLossYuan, 0);
  expect(cash(g)).toBe(1000000 - 28000 - totalLoss);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.incidents.length).toBe(2);
  const inc = ov.incidents[0];
  expect(inc.label).toBe('火灾');
  expect(inc.storeName).toBe('行无疆·广州1店');
  expect(inc.propertyLossYuan).toBeGreaterThanOrEqual(40000);
  expect(inc.interruptionLossYuan).toBeGreaterThan(10000);
  expect(inc.totalLossYuan).toBe(inc.propertyLossYuan + inc.interruptionLossYuan);
  expect(inc.affectedDays).toBeGreaterThanOrEqual(3);
  expect(inc.affectedDays).toBeLessThanOrEqual(10);
  expect(inc.untilDay).toBe(215 + inc.affectedDays);
  expect(inc.paidYuan).toBe(inc.totalLossYuan);
  expect(inc.arrearsYuan).toBe(0);
  // 财产类走财产险（免赔 5000）、停业类走营业中断险（免赔 3000，v2.58 校准）
  expect(inc.claims[0]).toMatchObject({ insuranceName: '财产险', eventKind: '火灾',
    status: '待审', payoutYuan: inc.propertyLossYuan - 5000, dueDay: 222 });
  expect(inc.claims[1]).toMatchObject({ insuranceName: '营业中断险', eventKind: '停业',
    status: '待审', payoutYuan: inc.interruptionLossYuan - 3000, dueDay: 222 });
  expect(ov.claimSummary.pendingCount).toBe(4);
  const html = ev(g, 'riskmgmtHTML()');
  for (const t of ['门店出事记录', '行无疆·广州1店出了火灾', '财产损失', '停业损失',
    '受影响', '预计赔', '审核到2026年12月11日进账']) {
    expect(html).toContain(t);
  }
  // 同一天重复日界不重复扣、不重复登记
  expect(tickTo(g, 215).changed).toBe(false);
  expect(cash(g)).toBe(1000000 - 28000 - totalLoss);
  expect(J(g, 'riskmgmtOverview()').incidents.length).toBe(2);
  // 审核没满不进账，满 7 天两笔一起进账
  const pendingYuan = ov.claimSummary.pendingYuan;
  tickTo(g, 221);
  expect(cash(g)).toBe(1000000 - 28000 - totalLoss);
  tickTo(g, 222);
  expect(cash(g)).toBe(1000000 - 28000 - totalLoss + pendingYuan);
  const ov2 = J(g, 'riskmgmtOverview()');
  expect(ov2.claimSummary).toMatchObject({ pendingCount: 0, paidCount: 4 });
  expect(ov2.incidents[0].claims[0].status).toBe('已赔');
  expect(ev(g, 'riskmgmtHTML()')).toContain('已在2026年12月11日进账');
});

test('停水停电与设备故障：各自出险、各自登记', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');
    GAME.mut.riskmgmt.buyInsurance('interruption');`);
  setProbs(g, 'utility');
  const r1 = tickTo(g, 215);
  setProbs(g, null);
  expect(r1.incidents[0].label).toBe('停水停电');
  expect(r1.incidents[0].affectedDays).toBeLessThanOrEqual(2);
  let ov = J(g, 'riskmgmtOverview()');
  expect(ov.incidents[0].claims[0]).toMatchObject({ insuranceName: '财产险', eventKind: '设备损坏' });
  expect(ov.incidents[0].claims[1]).toMatchObject({ insuranceName: '营业中断险', eventKind: '停业' });
  expect(ev(g, 'riskmgmtHTML()')).toContain('停水停电');
  setProbs(g, 'equipment');
  const r2 = tickTo(g, 216);
  setProbs(g, null);
  expect(r2.incidents[0].label).toBe('设备故障');
  ov = J(g, 'riskmgmtOverview()');
  expect(ov.incidents.length).toBe(4); // 两天各 2 家店
  expect(ov.incidents[2].claims[0].eventKind).toBe('设备损坏');
  expect(cash(g)).toBeLessThan(1000000 - 28000);
});

test('没投保出事：损失照扣，理赔登记拒赔写明缘由', () => {
  const g = newGame();
  setProbs(g, 'equipment');
  const planned = J(g, 'riskmgmtIncidentsForDay(215)');
  const r = tickTo(g, 215);
  setProbs(g, null);
  expect(r.incidents.length).toBe(2);
  expect(cash(g)).toBe(1000000 - planned.reduce((a, x) => a + x.totalLossYuan, 0));
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.claimSummary).toMatchObject({ pendingCount: 0, paidCount: 0, rejectedCount: 4 });
  expect(ov.incidents[0].claims[0].reason).toContain('还没投保财产险');
  expect(ov.incidents[0].claims[1].reason).toContain('还没投保营业中断险');
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('还没投保财产险');
  expect(html).toContain('只登记、没有赔付');
  // 事后补投也不能倒签这笔
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');`);
  const dup = J(g, `GAME.mut.riskmgmt.fileClaim('property',
    ${JSON.stringify(planned[0].id + '-property')}, ${planned[0].propertyLossYuan}, '设备损坏')`);
  expect(dup.ok).toBe(false);
});

test('现金不够记欠账明示，有钱了手动补付清账', () => {
  const g = newGame();
  ev(g, 'GAME.state.money.cash = 1000;');
  setProbs(g, 'fire');
  const planned = J(g, 'riskmgmtIncidentsForDay(215)');
  const totalLoss = planned.reduce((a, x) => a + x.totalLossYuan, 0);
  tickTo(g, 215);
  setProbs(g, null);
  expect(cash(g)).toBe(0); // 账上 1000 全扣掉，剩下记欠账
  let ov = J(g, 'riskmgmtOverview()');
  expect(ov.incidentArrearsYuan).toBe(totalLoss - 1000);
  expect(ov.incidents[0].arrearsYuan).toBeGreaterThan(0);
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('出事账欠着没付');
  expect(html).toContain('补付欠账');
  expect(html).toContain('记在欠账里');
  // 没钱补付不动、欠账不藏
  const poor = J(g, 'GAME.mut.riskmgmt.payIncidentArrears()');
  expect(poor.ok).toBe(false);
  expect(poor.remainingYuan).toBe(totalLoss - 1000);
  // 先补一部分，再补清
  ev(g, 'GAME.state.money.cash = 5000;');
  const part = J(g, 'GAME.mut.riskmgmt.payIncidentArrears()');
  expect(part).toMatchObject({ ok: true, paidYuan: 5000, remainingYuan: totalLoss - 6000 });
  expect(cash(g)).toBe(0);
  ev(g, 'GAME.state.money.cash = 1000000;');
  const done = J(g, 'GAME.mut.riskmgmt.payIncidentArrears()');
  expect(done).toMatchObject({ ok: true, remainingYuan: 0 });
  expect(cash(g)).toBe(1000000 - (totalLoss - 6000));
  ov = J(g, 'riskmgmtOverview()');
  expect(ov.incidentArrearsYuan).toBe(0);
  expect(ov.incidents[0].arrearsLeftYuan).toBe(0);
  expect(ev(g, 'riskmgmtHTML()')).not.toContain('出事账欠着没付');
  expect(ev(g, 'riskmgmtHTML()')).toContain('这笔欠账后来已经补清了');
  expect(J(g, 'GAME.mut.riskmgmt.payIncidentArrears()').ok).toBe(false);
});

test('手动理赔 7 天审核：登记待审明示到账日，到期真进现金', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');`); // 现金 979000
  ev(g, `GAME.state.riskmgmt.incidents.push({ id: 'INC-M1', day: 214, type: 'fire', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 105000, interruptionLossYuan: 0, totalLossYuan: 105000, paidYuan: 105000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' });`);
  const r = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-M1-property', 105000, '火灾')`);
  expect(r.ok).toBe(true);
  expect(r.status).toBe('待审');
  expect(r.payoutYuan).toBe(100000);
  expect(r.dueDay).toBe(221);
  expect(r.text).toContain('预计2026年12月10日进账');
  expect(cash(g)).toBe(979000); // 登记当下不进账
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.claims[0]).toMatchObject({ status: '待审', dueDay: 221, auto: false });
  expect(ov.policies.property.policy.pendingYuan).toBe(100000);
  expect(ov.policies.property.policy.paidTotalYuan).toBe(0);
  expect(ev(g, 'riskmgmtHTML()')).toContain('审核到2026年12月10日进账');
  // 待审期间同一事件不能再登记
  expect(J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-M1-property', 105000, '火灾')`).ok).toBe(false);
  setProbs(g, null);
  tickTo(g, 220);
  expect(cash(g)).toBe(979000);
  tickTo(g, 221);
  expect(cash(g)).toBe(1079000);
  const ov2 = J(g, 'riskmgmtOverview()');
  expect(ov2.claims[0]).toMatchObject({ status: '已赔', paidDay: 221 });
  expect(ov2.policies.property.policy.paidTotalYuan).toBe(100000);
  expect(tickTo(g, 221).changed).toBe(false);
  expect(cash(g)).toBe(1079000);
});

test('手动理赔拒赔口径不变：没过免赔登记拒赔，没投保不登记', () => {
  const g = newGame();
  const no = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'EV-M0', 105000, '火灾')`);
  expect(no.ok).toBe(false);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');`);
  ev(g, `GAME.state.riskmgmt.incidents.push({ id: 'INC-M2', day: 214, type: 'utility', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 4000, interruptionLossYuan: 0, totalLossYuan: 4000, paidYuan: 4000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' });`);
  const small = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-M2-property', 4000, '设备损坏')`);
  expect(small).toMatchObject({ ok: true, status: '拒赔', payoutYuan: 0, dueDay: null });
  expect(small.text).toContain('没过免赔额');
  expect(cash(g)).toBe(979000);
});

test('旧档可读：已赔记录不重付，出事记录与欠账残缺字段自愈', () => {
  const g = newGame();
  ev(g, `GAME.state.riskmgmt = {
    policies: { property: { kind: 'property', premiumYuan: 18000, coverYuan: 5000000,
      deductibleYuan: 5000, storeCount: 10, startDay: 214, endDay: 578,
      status: '生效中', paidTotalYuan: 100000 } },
    claims: [
      { eventId: 'EV-OLD-PAID', kind: 'property', eventKind: '火灾',
        lossYuan: 105000, payoutYuan: 100000, day: 214 } ],
    drills: {}, log: [], lastDay: 214, lastTickDay: 214, seq: 0,
    incidents: [
      { id: 'INC-OLD', type: 'fire', storeName: '行无疆·广州1店', day: 210,
        propertyLossYuan: 80000, interruptionLossYuan: 20000, totalLossYuan: 100000,
        paidYuan: 60000, arrearsYuan: 40000, affectedDays: 5 },
      { id: 'INC-BAD', type: 'nope', storeName: 'x' },
      { id: 'INC-OLD', type: 'fire', storeName: '重复行' } ],
    incidentArrears: [
      { id: 'INC-OLD-arrears', amountYuan: 40000, day: 210,
        storeName: '行无疆·广州1店', why: '行无疆·广州1店火灾损失欠款' },
      { id: 'BAD', amountYuan: -5 } ] };`);
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.claims[0].status).toBe('已赔'); // 旧档即时赔付记录原样保留
  expect(ov.incidents.length).toBe(1); // 坏行与重复行剔除
  expect(ov.incidents[0].untilDay).toBe(215);
  expect(ov.incidentArrearsYuan).toBe(40000);
  setProbs(g, null);
  tickTo(g, 221);
  expect(cash(g)).toBe(1000000); // 已赔不重付
  const pay = J(g, 'GAME.mut.riskmgmt.payIncidentArrears()');
  expect(pay).toMatchObject({ ok: true, paidYuan: 40000, remainingYuan: 0 });
  expect(cash(g)).toBe(960000);
});

test('界面文案无禁词', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');
    GAME.mut.riskmgmt.buyInsurance('interruption');
    GAME.state.money.cash = 1000;`);
  setProbs(g, 'fire');
  tickTo(g, 215);
  setProbs(g, null);
  const html = ev(g, 'riskmgmtHTML()');
  for (const t of ['门店出事记录', '财产损失', '停业损失', '受影响', '欠账']) {
    expect(html).toContain(t);
  }
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG',
    '哈希', '概率', '参数', '演算'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
});
