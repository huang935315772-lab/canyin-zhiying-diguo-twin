/* v4.27 界面组假数：运营管理/拓展建设/法务合规三组
 * 写死静态数改现算或明说暂缺。评级读有档案门店健康
 * 度分档（S≥90、A 80–89、C<80 与异常门店同口径），
 * 拓展读筹开台账阶段/开业日/租约到期，法务读合同/
 * 证照/索赔/商标台账；没账不留旧数。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

const kpi = (g, id, label) => ev(g, `deptById('${id}').kpis.find(k=>k[0]==='${label}')[1]`);
const row = (g, id, label) => ev(g, `(()=>{for(const m of deptById('${id}').mods)for(const r of (m.rows||[]))if(r[0]==='${label}')return r[1];return null;})()`);
const allVals = (g, id) => ev(g, `(()=>{const d=deptById('${id}');const out=d.kpis.map(k=>k[1]);for(const m of d.mods)for(const r of (m.rows||[]))out.push(r[1]);return out.join('|');})()`);

test('运营管理：评级按有档案门店健康度现分档，绩效/达标率无账暂缺', () => {
  const g = createGame();
  ev(g, `GAME.state.stores.list = [
      { id: 1, name: '甲店', health: 95 }, { id: 2, name: '乙店', health: 90 },
      { id: 3, name: '丙店', health: 85 }, { id: 4, name: '丁店', health: 80 },
      { id: 5, name: '戊店', health: 79 }, { id: 6, name: '己店', health: 60 },
      { id: 7, name: '庚店', health: 99, status: '已关店' }];
    deptCaliberLive(deptById('ops'));`);
  expect(row(g, 'ops', '门店评级 S 级')).toBe('2 家（有档案店里）');
  expect(row(g, 'ops', '门店评级 A 级')).toBe('2 家（有档案店里）');
  expect(row(g, 'ops', '门店评级 C 级（整改中）')).toBe('2 家（有档案店里）');
  expect(row(g, 'ops', '区域经理绩效（月）')).toBe('暂缺');
  expect(row(g, 'ops', '出餐标准时长')).toBe('≤ 12 分钟 · 达标率暂缺');
  expect(allVals(g, 'ops')).not.toContain('华南 A');
  expect(allVals(g, 'ops')).not.toContain('94%');
  expect(allVals(g, 'ops')).not.toContain('31 家');
});

test('拓展建设：筹开台账现算在建/候选/本年开业/租约到期，回本等无账暂缺', () => {
  const g = createGame();
  ev(g, `deptCaliberLive(deptById('exp'));`);
  expect(kpi(g, 'exp', '在建门店')).toBe('0 家（筹开台账）');
  expect(kpi(g, 'exp', '候选铺位库')).toBe('0 个（筹开台账）');
  expect(kpi(g, 'exp', '平均回本周期')).toBe('暂缺');
  expect(allVals(g, 'exp')).not.toContain('86 个');
  expect(allVals(g, 'exp')).not.toContain('14.2');
  const g2 = createGame();
  ev(g2, `gDay = 400; /* 次年：prep-5 开业日 30 在上一年，不算本年 */
    GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.expPrep = { v: 1, seq: 6, projects: [
      { id: 'prep-1', city: '广州', area: '科学城', kind: '快餐', stage: '装修工程',
        createdDay: gDay - 10, lease: { signedDay: gDay - 5, termYears: 5 } },
      { id: 'prep-2', city: '广州', area: '番禺大学城', kind: '快餐', stage: '选址评估', createdDay: gDay - 3 },
      { id: 'prep-3', city: '深圳', area: '海岸城', kind: '茶饮', stage: '选址评估', createdDay: gDay - 2 },
      { id: 'prep-4', city: '杭州', area: '湖滨', kind: '快餐', stage: '爬坡跟踪',
        createdDay: gDay - 60, openDay: gDay - 20, lease: { signedDay: gDay - 400, termYears: 3 } },
      { id: 'prep-5', city: '成都', area: '太古里', kind: '快餐', stage: '已复盘',
        createdDay: 1, openDay: 30 },
      { id: 'prep-6', city: '北京', area: '三里屯', kind: '快餐', stage: '已放弃', createdDay: gDay - 9 }] };
    deptCaliberLive(deptById('exp'));`);
  expect(kpi(g2, 'exp', '在建门店')).toBe('1 家（筹开台账）');
  expect(kpi(g2, 'exp', '候选铺位库')).toBe('2 个（筹开台账）');
  expect(kpi(g2, 'exp', '本年已开业')).toBe('1 家（筹开台账）');
  expect(row(g2, 'exp', '候选地址库')).toBe('2 个（筹开台账）');
  /* prep-4 租约 signedDay+3年 ≈ gDay+695，近一年内到期 0 家 */
  expect(row(g2, 'exp', '租赁合同到期')).toBe('近一年内到期 0 家（筹开台账）');
  expect(row(g2, 'exp', '行无疆·科学城·万达广场店')).toBe('看选址评估那张卡');
  expect(row(g2, 'exp', '行无疆·杭州湖滨店装修')).toBe('看工程建设那摊');
  expect(row(g2, 'exp', '工程质量验收')).toBe('暂缺');
  expect(row(g2, 'exp', '装修费用审核')).toBe('暂缺');
  expect(allVals(g2, 'exp')).not.toContain('评分 91');
  expect(allVals(g2, 'exp')).not.toContain('82%');
  expect(allVals(g2, 'exp')).not.toContain('6.3%');
});

test('法务合规：合同/证照/诉讼/到期读台账现算，劳动争议等无账暂缺', () => {
  const g = createGame();
  ev(g, `deptCaliberLive(deptById('law'));`);
  expect(allVals(g, 'law')).not.toContain('312 份');
  expect(allVals(g, 'law')).not.toContain('全部有效');
  expect(allVals(g, 'law')).not.toContain('5 份 / 30 天');
  const g2 = createGame();
  ev(g2, `GAME.state.stores.list = [];
    GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.law = { v: 1, seq: 9,
      contracts: [
        { id: 'c1', type: 'supplier', status: '履约中', amount: 100000,
          startDay: gDay - 100, endDay: gDay + 10 },
        { id: 'c2', type: 'lease', status: '履约中', amount: 200000,
          startDay: gDay - 100, endDay: gDay + 200 },
        { id: 'c3', type: 'lease', status: '已终止', amount: 50000,
          startDay: gDay - 300, endDay: gDay - 10 }],
      claims: [{ id: 'k1', contractId: 'c1', status: '仲裁中', amount: 30000 }],
      ip: { trademark: { name: '行无疆', expiryDay: gDay + 75, status: '已注册' },
        applications: [],
        cases: [{ id: 'i1', status: '诉讼中', amount: 60000 },
          { id: 'i2', status: '已发现', amount: 10000 }] },
      licenses: [
        { id: 'l1', storeId: 1, storeName: '甲店', type: 'food', status: '有效', expiryDay: gDay + 20 },
        { id: 'l2', storeId: 1, storeName: '甲店', type: 'fire', status: '有效', expiryDay: gDay + 200 },
        { id: 'l3', storeId: 2, storeName: '乙店', type: 'food', status: '已过期', expiryDay: gDay - 5 },
        { id: 'l4', storeId: 2, storeName: '乙店', type: 'fire', status: '年检中', expiryDay: gDay + 60 }],
      ads: [], log: [] };
    deptCaliberLive(deptById('law'));`);
  expect(kpi(g2, 'law', '合同在管')).toBe('2 份');
  expect(kpi(g2, 'law', '证照有效')).toBe('2/4 张 · 过期 1 张（2 家有档案 · 其余 66 家暂缺）');
  expect(kpi(g2, 'law', '诉讼仲裁')).toBe('2 起进行中（仲裁 1 · 诉讼 1）');
  expect(kpi(g2, 'law', '到期提醒')).toBe('2 份 / 30 天');
  expect(row(g2, 'law', '门店证照台账')).toBe('4 张证照在册（2 家有档案 · 其余 66 家暂缺）');
  expect(row(g2, 'law', '证照续办')).toBe('30天内到期 1 张 · 已过期 1 张');
  expect(row(g2, 'law', '商标续展')).toBe('「行无疆」还有 75 天到期');
  expect(row(g2, 'law', '供应商合同审核')).toBe('履约中 1 份');
  expect(row(g2, 'law', '劳动争议')).toBe('暂缺');
  expect(row(g2, 'law', '监管政策跟踪')).toBe('暂缺');
  expect(allVals(g2, 'law')).not.toContain('本月 9 份');
  expect(allVals(g2, 'law')).not.toContain('调解中');
});
