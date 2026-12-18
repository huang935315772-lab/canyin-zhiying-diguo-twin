/* v4.28 界面组假数：CEO 办公室/战略数据/财务管理
 * 三组写死静态数改现算或明说暂缺。战略进度读全国
 * 门店数与本年营收账（不编一个综合百分比），督办
 * 读任务账未办完数，城市覆盖读按城门店账，财务读
 * 现金/贷款/本月账目；决议、数字化、数据仓库、决
 * 策报告、分区利润率没账不留旧数。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

const kpi = (g, id, label) => ev(g, `deptById('${id}').kpis.find(k=>k[0]==='${label}')[1]`);
const row = (g, id, label) => ev(g, `(()=>{for(const m of deptById('${id}').mods)for(const r of (m.rows||[]))if(r[0]==='${label}')return r[1];return null;})()`);
const allVals = (g, id) => ev(g, `(()=>{const d=deptById('${id}');const out=d.kpis.map(k=>k[1]);for(const m of d.mods)for(const r of (m.rows||[]))out.push(r[1]);return out.join('|');})()`);

test('CEO 办公室：战略进度/督办/城市覆盖现算，决议与数字化无账暂缺', () => {
  const g = createGame();
  ev(g, `deptCaliberLive(deptById('ceo'));`);
  /* 开局全国 68 家、本年营收账为空：只报门店进度，营收明说暂缺 */
  expect(kpi(g, 'ceo', '年度战略目标')).toBe('门店 68/100 家 · 营收暂缺');
  expect(kpi(g, 'ceo', '董事会决议')).toBe('暂缺');
  /* 督办账还没种子时不编数 */
  expect(kpi(g, 'ceo', '重点督办')).toBe('暂缺');
  expect(row(g, 'ceo', '数字化覆盖率')).toBe('暂缺');
  expect(row(g, 'ceo', '新总部大楼购置')).toBe('暂无记录');
  expect(row(g, 'ceo', '华东大区组织调整')).toBe('暂无记录');
  expect(row(g, 'ceo', '年度预算 V2 修订')).toBe('暂无记录');
  expect(allVals(g, 'ceo')).not.toContain('78%');
  expect(allVals(g, 'ceo')).not.toContain('12 项');
  expect(allVals(g, 'ceo')).not.toContain('11 / 15');
  expect(allVals(g, 'ceo')).not.toContain('92%');
  const g2 = createGame();
  ev(g2, `GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    XTASK = [
      { name: '甲事', dept: '运营管理中心', owner: '陈志强', due: gDay + 2, pr: 60 },
      { name: '乙事', dept: '财务管理中心', owner: '刘芳', due: gDay - 1, pr: 30 },
      { name: '丙事', dept: '人力资源中心', owner: '张慧', due: gDay - 3, pr: 100 }];
    deptCaliberLive(deptById('ceo'));`);
  expect(kpi(g2, 'ceo', '重点督办')).toBe('2 项未办完');
  /* 六城分布逐城报数：广州 8、成都还没店，其余未分配 54 家 */
  expect(row(g2, 'ceo', '六城分布')).toBe(
    '广州 8 · 深圳 1 · 成都 0 · 上海 2 · 北京 2 · 杭州 1 · 未分配 54 家');
});

test('战略数据：目标达成同 CEO 口径现算，数据仓库/决策报告无账暂缺', () => {
  const g = createGame();
  ev(g, `deptCaliberLive(deptById('str'));`);
  expect(kpi(g, 'str', '年度目标达成')).toBe('门店 68/100 家 · 营收暂缺');
  expect(kpi(g, 'str', '数据仓库')).toBe('暂缺');
  expect(kpi(g, 'str', '决策报告')).toBe('暂缺');
  expect(allVals(g, 'str')).not.toContain('78%');
  expect(allVals(g, 'str')).not.toContain('14 域');
  expect(allVals(g, 'str')).not.toContain('本月 9 份');
});

test('财务管理：现金/贷款现算，本月净利率与应付无账暂缺，分区利润率不留旧数', () => {
  const g = createGame();
  ev(g, `deptCaliberLive(deptById('fin'));`);
  expect(kpi(g, 'fin', '现金余额')).toBe('¥12,665,700');
  expect(kpi(g, 'fin', '贷款余额')).toBe('¥1,800,000');
  expect(kpi(g, 'fin', '本月净利润率')).toBe('暂缺');
  expect(kpi(g, 'fin', '应付账款')).toBe('暂缺');
  expect(row(g, 'fin', '总部汇总')).toBe('暂缺');
  expect(row(g, 'fin', '华南大区')).toBe('暂缺');
  expect(row(g, 'fin', '华东大区')).toBe('暂缺');
  expect(row(g, 'fin', '门店逐店')).toBe('看月度 / 年度经营总表');
  expect(row(g, 'fin', '资产负债表')).toBe('暂缺');
  expect(row(g, 'fin', '银行贷款')).toBe(
    '贷款余额 ¥1,800,000 · 台账内 ¥0（日息 ¥0） · 旧贷 ¥1,800,000利息暂缺');
  expect(allVals(g, 'fin')).not.toContain('9.8%');
  expect(allVals(g, 'fin')).not.toContain('¥412 万');
  expect(allVals(g, 'fin')).not.toContain('11.2%');
  expect(allVals(g, 'fin')).not.toContain('11.4%');
  expect(allVals(g, 'fin')).not.toContain('9.6%');
  expect(allVals(g, 'fin')).not.toContain('全覆盖');
  const g2 = createGame();
  ev(g2, `GAME_CASH = 5000000; GAME_LOAN = 900000;
    deptCaliberLive(deptById('fin'));`);
  expect(kpi(g2, 'fin', '现金余额')).toBe('¥5,000,000');
  expect(kpi(g2, 'fin', '贷款余额')).toBe('¥900,000');
  expect(row(g2, 'fin', '银行贷款')).toBe(
    '贷款余额 ¥900,000 · 台账内 ¥0（日息 ¥0） · 旧贷 ¥900,000利息暂缺');
});
