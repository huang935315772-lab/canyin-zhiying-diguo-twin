/* twin v2.59 · 遗留收尾（D 组）：
 * 1) 区域设立费记录保全：设立实付逐笔独立留账，不随往来
 *    记录滚动丢失；集团累计贡献回溯优先读留账，旧档往来
 *    记录里还找得到的读档时补进留账，已经丢了的标暂无、
 *    不拿眼下价钱冒充，往后新设立只往后记、更早那截仍暂无。
 * 2) 保险按店营收分档保费：财产险/营业中断险按门店日营收
 *    低/中/高三档逐店算（公众责任险照旧一口价），日营收
 *    读不到的按中档算并明示家数，界面逐份明示档位与保费；
 *    已投保旧保单按投保时保费走不回改，续保才按眼下营收
 *    重新分档；各档期望赔付率大致均衡。
 * 默认开局零变化、旧档可读。加载方式同 v258。 */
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

function newGame(cashYuan = 5000000) {
  const g = createGame(); // 开局第 214 天
  load(g, 'region.js');
  load(g, 'groupfin.js');
  load(g, 'riskmgmt.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.money.loan = 0;
    GAME.state.stores = { total: 8, gz: 5, list: [
      { id: 1, name: '行无疆·广州1店', city: '广州', health: 85, revenue: 6000 },
      { id: 2, name: '行无疆·广州2店', city: '广州', health: 85, revenue: 6000 },
      { id: 3, name: '行无疆·深圳1店', city: '深圳', health: 85, revenue: 6000 },
      { id: 4, name: '行无疆·上海1店', city: '上海', health: 85, revenue: 6000 },
      { id: 5, name: '行无疆·上海2店', city: '上海', health: 85, revenue: 6000 },
      { id: 6, name: '行无疆·杭州1店', city: '杭州', health: 85, revenue: 6000 },
      { id: 7, name: '行无疆·北京1店', city: '北京', health: 85, revenue: 6000 },
      { id: 8, name: '行无疆·北京2店', city: '北京', health: 85, revenue: 6000 } ] };
    finMonthPL = function () {
      return { ym: '2026-12', revC: 123456700, netC: 23456700, partial: false };
    };`);
  return g;
}
const regionCluster = (g, id) => J(g, 'regionOverview()').clusters.find(c => c.id === id);
const groupSub = (g, sourceId) => J(g, 'groupfinOverview()').subs.find(s => s.sourceId === sourceId);
const quote = (g, kind) => J(g, `riskmgmtOverview()`).policies[kind].quote;

test('零变化：只读与渲染不落键不动现金，没设过设立费标暂无', () => {
  const g = newGame();
  const hist = J(g, `regionSetupFeeHistory('gba')`);
  expect(hist).toMatchObject({ available: false, totalYuan: null, complete: false });
  expect(hist.note).toContain('暂无');
  expect(regionCluster(g, 'gba').setupFeesPaidTotal).toBeNull();
  ev(g, 'regionHTML(); groupfinHTML(); riskmgmtHTML();');
  expect(ev(g, `'region' in GAME.state`)).toBe(false);
  expect(ev(g, `'groupfin' in GAME.state`)).toBe(false);
  expect(ev(g, `'riskmgmt' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(5000000);
  expect(ev(g, 'typeof GAME.sel.regionSetupFeeHistory')).toBe('function');
  // 8 家店日营收都是中档基准 ¥6,000：保费与分档前一口价相同
  expect(quote(g, 'property').premiumYuan).toBe(8 * 2100);
  expect(quote(g, 'interruption').premiumYuan).toBe(8 * 700);
  expect(quote(g, 'property').unknownRevenueCount).toBe(0);
});

test('设立费保全：往来记录滚掉设立那笔，留账与集团回溯都不丢', () => {
  const g = newGame();
  const setup = J(g, `GAME.mut.region.setupHQ('gba')`);
  expect(setup).toMatchObject({ ok: true, setupFee: 300000,
    setupFeesPaidTotal: 300000, setupFeeComplete: true });
  expect(cash(g)).toBe(4700000);
  // 反复开关协同把往来记录滚满，设立那笔被挤出去
  ev(g, `for (var i = 0; i < 80; i++) GAME.mut.region.setSynergy('gba', i % 2 === 0);`);
  const log = J(g, 'GAME.state.region.log');
  expect(log.length).toBeLessThanOrEqual(60);
  expect(log.some(e => e.text.includes('区域总部设立了'))).toBe(false);
  // 留账还在，逐笔可查
  expect(J(g, 'GAME.state.region.clusters.gba.setupFeeRecords'))
    .toEqual([{ day: 214, amount: 300000 }]);
  expect(J(g, `regionSetupFeeHistory('gba')`)).toMatchObject({
    available: true, totalYuan: 300000, complete: true });
  expect(regionCluster(g, 'gba')).toMatchObject({
    setupFeesPaidTotal: 300000, setupFeeComplete: true });
  expect(ev(g, 'regionHTML()')).toContain('设立费一共付过 ¥300,000');
  // 存档往返后照常读
  ev(g, `GAME.state.region = JSON.parse(JSON.stringify(GAME.state.region));
    regionRestore();`);
  expect(J(g, `regionSetupFeeHistory('gba')`).totalYuan).toBe(300000);
  // 集团累计贡献优先读留账：设立费 30万 + 登记费 10万都算进去
  expect(J(g, `GAME.mut.groupfin.register('region:gba')`).ok).toBe(true);
  const sub = groupSub(g, 'region:gba');
  expect(sub.founding).toMatchObject({ knownYuan: 300000, complete: true,
    preserved: true, recordCount: 1 });
  expect(sub.standaloneYuan).toBe(-400000);
  expect(sub.standaloneYuan).toBe(sub.settledYuan + sub.unsettledYuan);
});

test('撤销再设立：设立费逐笔接着记，累计两笔对平', () => {
  const g = newGame();
  J(g, `GAME.mut.region.setupHQ('gba')`);
  ev(g, 'GAME.state.time.day = 260;');
  expect(J(g, `GAME.mut.region.closeHQ('gba')`).ok).toBe(true);
  const again = J(g, `GAME.mut.region.setupHQ('gba')`);
  expect(again).toMatchObject({ ok: true, setupFeesPaidTotal: 600000,
    setupFeeComplete: true });
  expect(cash(g)).toBe(5000000 - 600000);
  expect(J(g, 'GAME.state.region.clusters.gba.setupFeeRecords'))
    .toEqual([{ day: 214, amount: 300000 }, { day: 260, amount: 300000 }]);
  // 往来记录全清掉也不影响回溯
  ev(g, 'GAME.state.region.log = [];');
  expect(J(g, `regionSetupFeeHistory('gba')`).totalYuan).toBe(600000);
  J(g, `GAME.mut.groupfin.register('region:gba')`);
  expect(groupSub(g, 'region:gba').founding).toMatchObject({
    knownYuan: 600000, complete: true, preserved: true, recordCount: 2 });
});

test('旧档补账：往来记录里设立那笔还在，读档补进留账且按实付数', () => {
  const g = newGame();
  // 旧档样本：设立费当年实付 ¥280,000（与眼下价钱不同），
  // 没有逐笔留账，只有往来记录里那一笔。
  ev(g, `GAME.state.region = {
    clusters: { gba: { active: true, synergy: false, sinceDay: 160,
      closedDay: null, nextBillDay: 250, arrears: 0,
      feesPaid: 80000, savingsGot: 0 } },
    log: [{ id: 'region1', day: 160, amount: -280000,
      text: '粤港澳大湾区区域总部设立了，设立费 ¥280,000 已付清（含头一个月），往后每满 30 天运营费 ¥40,000。' }],
    lastDay: 214, lastTickDay: 214, seq: 1 };`);
  J(g, `GAME.mut.groupfin.register('region:gba')`);
  // 还没补账时集团退回往来记录认实付数，不拿眼下 ¥300,000 顶替
  expect(groupSub(g, 'region:gba').founding).toMatchObject({
    knownYuan: 280000, complete: true, preserved: false });
  expect(ev(g, 'regionRestore()')).toBe(true);
  expect(J(g, 'GAME.state.region.clusters.gba.setupFeeRecords'))
    .toEqual([{ day: 160, amount: 280000 }]);
  // 补账后再把往来记录滚掉，留账与回溯都还在
  ev(g, 'GAME.state.region.log = [];');
  expect(J(g, `regionSetupFeeHistory('gba')`)).toMatchObject({
    totalYuan: 280000, complete: true });
  expect(groupSub(g, 'region:gba').founding).toMatchObject({
    knownYuan: 280000, complete: true, preserved: true });
  // 重复读档不重复补账
  ev(g, 'regionRestore(); regionRestore();');
  expect(J(g, 'GAME.state.region.clusters.gba.setupFeeRecords').length).toBe(1);
  expect(cash(g)).toBe(5000000 - 100000); // 只扣了登记费
});

test('旧档已丢标暂无：不冒充；新设立只记新笔，更早那截仍暂无', () => {
  const g = newGame();
  ev(g, `GAME.state.region = {
    clusters: { gba: { active: true, synergy: false, sinceDay: 160,
      closedDay: null, nextBillDay: 250, arrears: 0,
      feesPaid: 80000, savingsGot: 192000 } },
    log: [], lastDay: 214, lastTickDay: 214, seq: 9 };`);
  expect(ev(g, 'regionRestore()')).toBe(true);
  expect(J(g, 'GAME.state.region.clusters.gba.setupFeeRecords')).toEqual([]);
  expect(ev(g, 'GAME.state.region.clusters.gba.setupFeesPaid')).toBeNull();
  expect(J(g, `regionSetupFeeHistory('gba')`)).toMatchObject({
    available: false, totalYuan: null, complete: false });
  expect(ev(g, 'regionHTML()')).toContain('先标暂无');
  J(g, `GAME.mut.groupfin.register('region:gba')`);
  let sub = groupSub(g, 'region:gba');
  expect(sub.founding.knownYuan).toBeNull();
  expect(sub.founding.complete).toBe(false);
  expect(sub.founding.note).toContain('暂无');
  // 撤销再设立：新一笔 ¥300,000 记上，更早那截仍标暂无
  expect(J(g, `GAME.mut.region.closeHQ('gba')`).ok).toBe(true);
  const again = J(g, `GAME.mut.region.setupHQ('gba')`);
  expect(again).toMatchObject({ ok: true, setupFeesPaidTotal: 300000,
    setupFeeComplete: false });
  expect(J(g, `regionSetupFeeHistory('gba')`)).toMatchObject({
    available: true, totalYuan: 300000, complete: false });
  expect(J(g, `regionSetupFeeHistory('gba')`).note).toContain('更早那截');
  sub = groupSub(g, 'region:gba');
  expect(sub.founding).toMatchObject({ knownYuan: 300000, complete: false,
    preserved: true, recordCount: 1 });
  expect(sub.founding.note).toContain('更早那截暂无');
  expect(sub.standaloneYuan).toBe(sub.settledYuan + sub.unsettledYuan);
});

test('分档保费：三档逐店算、边界认准，公众责任险照旧一口价', () => {
  const g = newGame();
  ev(g, `GAME.state.stores = { total: 6, list: [
    { id: 1, name: '低1', city: '广州', revenue: 2000 },
    { id: 2, name: '低2', city: '广州', revenue: 3999 },
    { id: 3, name: '中1', city: '广州', revenue: 4000 },
    { id: 4, name: '中2', city: '广州', revenue: 7999 },
    { id: 5, name: '高1', city: '广州', revenue: 8000 },
    { id: 6, name: '高2', city: '广州', revenue: 15000 } ] };`);
  const pq = quote(g, 'property');
  expect(pq.tierBreakdown.map(e => [e.tier, e.storeCount, e.premiumPerStoreYuan, e.premiumYuan]))
    .toEqual([['low', 2, 1900, 3800], ['mid', 2, 2100, 4200], ['high', 2, 2300, 4600]]);
  expect(pq.premiumYuan).toBe(12600);
  expect(pq.unknownRevenueCount).toBe(0);
  const iq = quote(g, 'interruption');
  expect(iq.tierBreakdown.map(e => [e.tier, e.premiumPerStoreYuan]))
    .toEqual([['low', 220], ['mid', 700], ['high', 1700]]);
  expect(iq.premiumYuan).toBe(2 * 220 + 2 * 700 + 2 * 1700);
  const pub = quote(g, 'public');
  expect(pub.premiumYuan).toBe(6 * 1200);
  expect(pub.tierBreakdown).toBeNull();
  // 界面逐份明示档位与保费
  const html = ev(g, 'riskmgmtHTML()');
  for (const t of ['财产险', '低档每店每年保费 ¥1,900', '中档每店每年保费 ¥2,100',
    '高档每店每年保费 ¥2,300', '营业中断险', '低档每店每年保费 ¥220',
    '中档每店每年保费 ¥700', '高档每店每年保费 ¥1,700',
    '一年保费 ¥12,600', '低档 2 家', '中档 2 家', '高档 2 家',
    '一年保费 ¥5,240']) {
    expect(html).toContain(t);
  }
  expect(ev(g, `'riskmgmt' in GAME.state`)).toBe(false);
  // 真扣按分档总数，档位构成记在保单上
  const buy = J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(buy.ok).toBe(true);
  expect(buy.policy.premiumYuan).toBe(12600);
  expect(buy.policy.premiumTierBreakdown.map(e => e.storeCount)).toEqual([2, 2, 2]);
  expect(buy.text).toContain('低档 2 家');
  J(g, `GAME.mut.riskmgmt.buyInsurance('interruption')`);
  expect(cash(g)).toBe(5000000 - 12600 - 5240);
});

test('日营收读不到按中档算并明示家数，基准规模保费不变', () => {
  const g = newGame();
  ev(g, `GAME.state.stores = { total: 10, list: [
    { id: 1, name: '行无疆·广州1店', city: '广州', revenue: 6000 },
    { id: 2, name: '行无疆·广州2店', city: '广州', revenue: 6000 } ] };`);
  const pq = quote(g, 'property');
  expect(pq.premiumYuan).toBe(21000);
  expect(pq.unknownRevenueCount).toBe(8);
  expect(pq.tierBreakdown.find(e => e.tier === 'mid').storeCount).toBe(10);
  expect(ev(g, 'riskmgmtHTML()')).toContain('其中 8 家店的日营收读不到，先按中档算');
  // 名册为空、只有总数（聚合店的样子）：全按中档，与从前一样
  ev(g, 'GAME.state.stores = { total: 68, list: [] };');
  expect(quote(g, 'property').premiumYuan).toBe(68 * 2100);
  expect(quote(g, 'interruption').premiumYuan).toBe(68 * 700);
  expect(quote(g, 'property').unknownRevenueCount).toBe(68);
  // 现金不够整笔拒绝，理由里明示分档，零副作用
  const poor = newGame(1000);
  const no = J(poor, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('按日营收分档');
  expect(no.reason).toContain('中档 8 家');
  expect(ev(poor, `'riskmgmt' in GAME.state`)).toBe(false);
  expect(cash(poor)).toBe(1000);
});

test('已投保不回改：营收变了保单保费与构成照旧，续保才重新分档', () => {
  const g = newGame();
  ev(g, `GAME.state.stores = { total: 3, list: [
    { id: 1, name: '低', city: '广州', revenue: 2000 },
    { id: 2, name: '中', city: '广州', revenue: 6000 },
    { id: 3, name: '高', city: '广州', revenue: 12000 } ] };`);
  J(g, `GAME.mut.riskmgmt.buyInsurance('property')`); // 1900+2100+2300
  expect(cash(g)).toBe(5000000 - 6300);
  // 三家店营收全涨到高档：眼下报价变了，在保保单不变
  ev(g, 'GAME.state.stores.list.forEach(s => { s.revenue = 20000; });');
  const ov = J(g, 'riskmgmtOverview()').policies.property;
  expect(ov.quote.premiumYuan).toBe(3 * 2300);
  expect(ov.policy.premiumYuan).toBe(6300);
  expect(ov.policy.premiumTierBreakdown.map(e => e.storeCount)).toEqual([1, 1, 1]);
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('这份保单投保时保费 ¥6,300');
  expect(html).toContain('保期内就按这个数走，店里营收变了也不回头改');
  // 存档往返 + 自愈不回改
  ev(g, `GAME.state.riskmgmt = JSON.parse(JSON.stringify(GAME.state.riskmgmt));
    riskmgmtRestore();`);
  expect(J(g, 'riskmgmtOverview()').policies.property.policy.premiumYuan).toBe(6300);
  // 快到期续保：按眼下营收重新分档（三家高档）
  ev(g, 'GAME.state.riskmgmt.policies.property.endDay = GAME.state.time.day + 10;');
  const renew = J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(renew).toMatchObject({ ok: true, renewed: true });
  expect(renew.policy.premiumYuan).toBe(3 * 2300);
  expect(renew.policy.premiumTierBreakdown.map(e => e.storeCount)).toEqual([0, 0, 3]);
  expect(cash(g)).toBe(5000000 - 6300 - 6900);
});

test('旧保单可读：没有档位构成照常按投保时保费走，不编档位', () => {
  const g = newGame();
  ev(g, `GAME.state.riskmgmt = {
    policies: { property: { kind: 'property', premiumYuan: 14400,
      coverYuan: 4000000, deductibleYuan: 5000, storeCount: 8,
      startDay: 100, endDay: 464, status: '生效中', paidTotalYuan: 0,
      reminded: false } },
    claims: [], drills: {}, log: [], incidents: [], incidentArrears: [],
    lastDay: 214, lastTickDay: 214, seq: 1 };`);
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  const ov = J(g, 'riskmgmtOverview()').policies.property;
  expect(ov.policy.premiumYuan).toBe(14400); // 旧价不回改
  expect(ov.policy.premiumTierBreakdown).toBeNull();
  const html = ev(g, 'riskmgmtHTML()');
  expect(html).toContain('这份保单投保时保费 ¥14,400');
  expect(html).toContain('保期内就按这个数走');
  expect(html).not.toContain('按当时日营收分档');
  expect(cash(g)).toBe(5000000);
  // 理赔照旧走这份保单的免赔额
  ev(g, `GAME.state.riskmgmt.incidents.push({ id: 'INC-OLD2', day: 214, type: 'fire', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 25000, interruptionLossYuan: 0, totalLossYuan: 25000, paidYuan: 25000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' });`);
  const claim = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-OLD2-property', 25000, '火灾')`);
  expect(claim).toMatchObject({ ok: true, status: '待审', payoutYuan: 20000 });
});

test('期望赔付率各档大致均衡，测算可复算、旧字段不变', () => {
  const g = newGame();
  const e = J(g, 'riskmgmtExpectedPayout()');
  expect(e.tiers.map(t => [t.tier, t.representativeDailyRevenueYuan]))
    .toEqual([['low', 3000], ['mid', 6000], ['high', 12000]]);
  expect(e.tiers.map(t => t.property.premiumPerStoreYuan)).toEqual([1900, 2100, 2300]);
  expect(e.tiers.map(t => t.interruption.premiumPerStoreYuan)).toEqual([220, 700, 1700]);
  for (const part of ['property', 'interruption', 'combined']) {
    const ratios = e.tiers.map(t => t[part].payoutRatio);
    for (const r of ratios) {
      expect(r).toBeGreaterThanOrEqual(0.55);
      expect(r).toBeLessThanOrEqual(0.80);
    }
    expect(Math.max(...ratios) - Math.min(...ratios)).toBeLessThanOrEqual(0.16);
  }
  // 中档就是 v2.58 基准：顶层字段与中档一致
  expect(e.property.payoutRatio).toBeCloseTo(e.tiers[1].property.payoutRatio, 10);
  expect(e.interruption.payoutRatio).toBeCloseTo(e.tiers[1].interruption.payoutRatio, 10);
  expect(e.combined.payoutRatio).toBeGreaterThanOrEqual(0.55);
  expect(e.combined.payoutRatio).toBeLessThanOrEqual(0.75);
  expect(ev(g, `'riskmgmt' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(5000000);
});

test('界面文案无禁词：区域、集团、保险三种样子都查', () => {
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG',
    '哈希', '概率', '参数', '演算', '期望赔付', '保全', '回溯'];
  const g = newGame();
  ev(g, `GAME.state.stores.list[0].revenue = 2000;
    GAME.state.stores.list[1].revenue = 15000;`);
  J(g, `GAME.mut.region.setupHQ('gba')`);
  J(g, `GAME.mut.groupfin.register('region:gba')`);
  J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  J(g, `GAME.mut.riskmgmt.buyInsurance('interruption')`);
  const old = newGame();
  ev(old, `GAME.state.region = { clusters: { gba: { active: true, synergy: false,
      sinceDay: 160, closedDay: null, nextBillDay: 250, arrears: 0,
      feesPaid: 0, savingsGot: 0 } }, log: [], lastDay: 214, lastTickDay: 214, seq: 1 };
    regionRestore();`);
  for (const html of [ev(g, 'regionHTML()'), ev(g, 'groupfinHTML()'),
                      ev(g, 'riskmgmtHTML()'), ev(old, 'regionHTML()'),
                      ev(newGame(), 'riskmgmtHTML()')]) {
    for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  }
  expect(ev(g, 'riskmgmtHTML()')).toContain('低档 1 家');
  expect(ev(old, 'regionHTML()')).toContain('先标暂无');
});
