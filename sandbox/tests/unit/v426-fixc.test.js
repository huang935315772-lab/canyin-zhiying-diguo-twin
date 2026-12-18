/* v4.26 工人C 假数：供应链/品牌营销/质量安全三组写死静态数
 * 改现算或明说暂缺。供应商读名册与中央厨房账的价格指数/
 * 到货准时/在途单，活动读营销活动账，流失预警读会员工单，
 * 食安事件/整改关闭/抽检读质检账；没账不留旧数。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

const kpi = (g, id, label) => ev(g, `deptById('${id}').kpis.find(k=>k[0]==='${label}')[1]`);
const row = (g, id, label) => ev(g, `(()=>{for(const m of deptById('${id}').mods)for(const r of (m.rows||[]))if(r[0]==='${label}')return r[1];return null;})()`);
const allVals = (g, id) => ev(g, `(()=>{const d=deptById('${id}');const out=d.kpis.map(k=>k[1]);for(const m of d.mods)for(const r of (m.rows||[]))out.push(r[1]);return out.join('|');})()`);

test('供应链：供应商读名册现数，无中央厨房账时指数/准时/周转暂缺', () => {
  const g = createGame();
  ev(g, `deptCaliberLive(deptById('scm'));`);
  expect(kpi(g, 'scm', '合作供应商')).toBe('6 家'); // SCMOPS_ROSTER 现数，非写死 26
  expect(kpi(g, 'scm', '采购成本指数')).toBe('暂缺');
  expect(kpi(g, 'scm', '冷链准时率')).toBe('暂缺');
  expect(kpi(g, 'scm', '库存周转')).toBe('暂缺');
  expect(row(g, 'scm', '冷链在途')).toBe('暂缺');
  expect(row(g, 'scm', '配送路线优化')).toBe('暂缺');
  expect(allVals(g, 'scm')).not.toContain('101.2');
  expect(allVals(g, 'scm')).not.toContain('412 公里');
});

test('供应链：中央厨房账在场时指数/准时/在途现算', () => {
  const g = createGame();
  ev(g, `kitchenState = () => ({ suppliers: [
      { id: 'a', name: '甲', priceIdx: 1.02, onTime: 99 },
      { id: 'b', name: '乙', priceIdx: 0.98, onTime: 97 }],
    supply: { deliveries: [{ state: '在途' }, { state: '已到货' }, { state: '在途' }] } });
    deptCaliberLive(deptById('scm'));`);
  expect(kpi(g, 'scm', '合作供应商')).toBe('2 家');
  expect(kpi(g, 'scm', '采购成本指数')).toContain('100.0');
  expect(kpi(g, 'scm', '冷链准时率')).toContain('98.0%');
  expect(row(g, 'scm', '冷链在途')).toBe('2 单在途');
});

test('品牌营销：活动/流失预警现算，ROI/舆情/粉丝无账不编', () => {
  const g = createGame();
  ev(g, `deptCaliberLive(deptById('mkt'));`);
  expect(kpi(g, 'mkt', '活动进行中')).toBe('暂缺'); // abtest 未加载
  expect(row(g, 'mkt', '流失预警会员')).toBe('暂缺');
  ev(g, `abMktCampaigns = () => [
      { status: '进行中', startDay: gDay - 2, endDay: gDay + 5 },
      { status: '进行中', startDay: gDay - 9, endDay: gDay - 1 },
      { status: '已结束', startDay: gDay - 20, endDay: gDay - 10 },
      { status: '进行中', startDay: gDay - 1, endDay: gDay + 3 }];
    GAME.sel.churnCount = () => 37;
    deptCaliberLive(deptById('mkt'));`);
  expect(kpi(g, 'mkt', '活动进行中')).toBe('2 个');
  expect(row(g, 'mkt', '流失预警会员')).toBe('37 人');
  expect(kpi(g, 'mkt', '本月营销 ROI')).not.toContain('3.8');
  expect(kpi(g, 'mkt', '品牌舆情')).toBe('暂缺');
  expect(allVals(g, 'mkt')).not.toContain('42 万');
  expect(allVals(g, 'mkt')).not.toContain('2,140');
  expect(allVals(g, 'mkt')).not.toContain('96%');
});

test('质量安全：食安事件/整改关闭/抽检读质检账，留样等无账暂缺', () => {
  const g = createGame();
  ev(g, `GAME.state.stores.total = 68;
    GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.qa = { v: 1, seq: 9, certs: {}, recalls: [],
      issues: [
        { id: 'i1', level: '一般', status: '已关闭', source: '巡检', storeName: '甲店', title: 't', score: 80, openDay: gDay - 5, dueDay: gDay, findings: [] },
        { id: 'i2', level: '较重', status: '整改中', source: '飞检', storeName: '乙店', title: 't', score: 70, openDay: gDay - 2, dueDay: gDay + 5, findings: [] },
        { id: 'i3', level: '一般', status: '已关闭', source: '巡检', storeName: '丙店', title: 't', score: 85, openDay: gDay - 60, dueDay: gDay - 50, findings: [] }],
      inspections: [
        { id: 'n1', kind: '巡检', day: gDay - 3, storeName: '甲店', score: 92, level: '合格', findings: [] },
        { id: 'n2', kind: '飞检', day: gDay - 4, storeName: '乙店', score: 88, level: '合格', findings: [] },
        { id: 'n3', kind: '巡检', day: gDay - 6, storeName: '丙店', score: 75, level: '一般', findings: [] }] };
    deptCaliberLive(deptById('qa'));`);
  expect(kpi(g, 'qa', '食品安全事件')).toBe('2 起（近30天）');
  expect(kpi(g, 'qa', '整改关闭率')).toContain('67%');
  expect(row(g, 'qa', '产品质量抽检')).toBe('合格 2/3 次');
  expect(row(g, 'qa', '食品留样合规率')).toBe('暂缺');
  expect(row(g, 'qa', '批次追溯覆盖')).toBe('暂缺');
  expect(row(g, 'qa', '员工健康证')).toBe('暂缺');
  expect(row(g, 'qa', '食品投诉（本月）')).toBe('暂缺');
  expect(row(g, 'qa', '冷藏温度监控')).toBe('全国 68 店在线');
  expect(allVals(g, 'qa')).not.toContain('99.2');
  expect(allVals(g, 'qa')).not.toContain('98.6');
  expect(allVals(g, 'qa')).not.toContain('异常 1 次');
});
