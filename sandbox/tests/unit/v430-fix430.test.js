/* v4.30 合理性清假数：信息技术/审计风控/客户服务
 * 三组总部卡原是静态指针话（见运维卡/逐店销项/
 * 一季一次/清查办结/逐项销项/金卡黑金等，跑多久
 * 都不动），改照运维/审计/客服三本真账现算；
 * 真账不在场明说暂缺，不留旧话。fix430.js 独立
 * 一块，集成组在 deptCaliberLive 之后调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix430.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix430.js' }); return g; }
const kpi = (g, id, label) =>
  ev(g, `deptById('${id}').kpis.find(k=>k[0]==='${label}')[1]`);
const row = (g, id, label) => ev(g,
  `(()=>{for(const m of deptById('${id}').mods)for(const r of (m.rows||[]))` +
  `if(r[0]==='${label}')return r[1];return null;})()`);
const allVals = (g, id) => ev(g,
  `(()=>{const d=deptById('${id}');const out=d.kpis.map(k=>k[1]);` +
  `for(const m of d.mods)for(const r of (m.rows||[]))out.push(r[1]);` +
  `return out.join('|');})()`);

test('真账不在场：三组静态指针话全换暂缺，不留旧话', () => {
  const g = load(createGame());
  ev(g, `fix430DeptLive(deptById('it'));
    fix430DeptLive(deptById('aud'));
    fix430DeptLive(deptById('cs'));`);
  for (const [id, label] of [
    ['it', '门店系统巡检'], ['it', '隐患整改'],
    ['it', '备份恢复演练'], ['it', '离职账号回收'],
    ['aud', '在审专项'], ['aud', '待整改问题'],
    ['aud', '待核查举报'], ['aud', '内控评价'],
    ['cs', '待处理客诉'], ['cs', '重大客诉'],
    ['cs', '近30天投诉办结'], ['cs', '高价值会员待回访'],
  ]) expect(kpi(g, id, label), id + label).toBe('暂缺');
  expect(row(g, 'it', '数据备份')).toBe('暂缺');
  expect(row(g, 'it', '离职账号')).toBe('暂缺');
  expect(row(g, 'aud', '举报箱')).toBe('暂缺');
  expect(row(g, 'aud', '舞弊线索')).toBe('暂缺');
  expect(row(g, 'cs', '门店服务分')).toBe('暂缺');
  expect(row(g, 'cs', '赔偿与补券')).toBe('暂缺');
  expect(allVals(g, 'it')).not.toContain('见运维卡');
  expect(allVals(g, 'it')).not.toContain('一季一次');
  expect(allVals(g, 'it')).not.toContain('清查办结');
  expect(allVals(g, 'aud')).not.toContain('见审计卡');
  expect(allVals(g, 'aud')).not.toContain('逐项销项');
  expect(allVals(g, 'cs')).not.toContain('见客服卡');
  expect(allVals(g, 'cs')).not.toContain('金卡黑金');
  /* 别组不动 */
  const before = allVals(g, 'ops');
  ev(g, `fix430DeptLive(deptById('ops'));`);
  expect(allVals(g, 'ops')).toBe(before);
});

test('信息技术：巡检隐患/演练有效期/待回收账号照运维账现算', () => {
  const g = load(createGame());
  ev(g, `itOpsView = () => ({ engaged: true, inspecting: null,
      hazardTotal: 3,
      hazards: [{ count: 2, fixing: false, overdue: true },
        { count: 1, fixing: true, overdue: false }],
      drill: { lastDay: 100, valid: true, dueTxt: '2027年1月1日',
        overdueDays: 0, running: null },
      acct: { pending: 2, running: null } });
    fix430DeptLive(deptById('it'));`);
  expect(kpi(g, 'it', '门店系统巡检')).toBe('隐患 3 项');
  expect(kpi(g, 'it', '隐患整改')).toBe('2 项待整改 · 逾期 1 店');
  expect(kpi(g, 'it', '备份恢复演练')).toBe('演练有效 · 到2027年1月1日');
  expect(kpi(g, 'it', '离职账号回收')).toBe('2 个待回收');
  expect(row(g, 'it', '数据备份')).toBe('演练有效 · 到2027年1月1日');
  expect(row(g, 'it', '离职账号')).toBe('2 个待回收');

  const g2 = load(createGame());
  ev(g2, `itOpsView = () => ({ engaged: false, inspecting: null,
      hazardTotal: 0, hazards: [],
      drill: { lastDay: null, valid: false, dueTxt: '',
        overdueDays: null, running: null },
      acct: { pending: 0, running: null } });
    fix430DeptLive(deptById('it'));`);
  expect(kpi(g2, 'it', '门店系统巡检')).toBe('还没巡检过');
  expect(kpi(g2, 'it', '隐患整改')).toBe('暂缺');
  expect(kpi(g2, 'it', '备份恢复演练')).toBe('还没演练过');
  expect(kpi(g2, 'it', '离职账号回收')).toBe('暂无待回收');
});

test('审计风控：在审专项/待整改/待核查举报/内控分照审计账现算', () => {
  const g = load(createGame());
  ev(g, `auditOpsView = () => ({ engaged: true,
      auditing: { scope: 'purchase' },
      scopes: [
        { id: 'purchase', name: '采购专项审计', running: {} },
        { id: 'store', name: '门店经营审计', running: null },
        { id: 'stock', name: '库存盘点审计', running: null },
        { id: 'project', name: '工程结算审计', running: null }],
      findings: [{ scope: 'purchase', overdue: true },
        { scope: 'store', overdue: false }],
      overdueFindings: 1,
      reports: [{ running: null }, { running: {} }],
      eval: { overallScore: 82 } });
    fix430DeptLive(deptById('aud'));`);
  expect(kpi(g, 'aud', '在审专项')).toBe('采购专项审计');
  expect(kpi(g, 'aud', '待整改问题')).toBe('2 项 · 逾期 1 项');
  expect(kpi(g, 'aud', '待核查举报')).toBe('1 件');
  expect(kpi(g, 'aud', '内控评价')).toBe('82 分');
  expect(row(g, 'aud', '采购专项审计')).toBe('审计中');
  expect(row(g, 'aud', '门店经营审计')).toBe('待整改 1 项');
  expect(row(g, 'aud', '库存盘点审计')).toBe('暂无待整改');
  expect(row(g, 'aud', '举报箱')).toBe('1 件待核查');
  expect(row(g, 'aud', '问题清单')).toBe('2 项 · 逾期 1 项');
  expect(row(g, 'aud', '内控评价')).toBe('82 分');
  expect(row(g, 'aud', '舞弊线索')).toBe('暂缺');
});

test('客户服务：待处理/重大/办结率/待回访/服务分/赔偿照客服账现算', () => {
  const g = load(createGame());
  ev(g, `csOpsView = () => ({ openTotal: 5, overdueTotal: 2,
      majorOpen: 1, closeRate30: 75, memberWaiting: 120,
      serviceAvg: 88, lowStores: [{}, {}], compMonth: 1234 });
    fix430DeptLive(deptById('cs'));`);
  expect(kpi(g, 'cs', '待处理客诉')).toBe('5 单 · 逾期 2 单');
  expect(kpi(g, 'cs', '重大客诉')).toBe('1 起待处理');
  expect(kpi(g, 'cs', '近30天投诉办结')).toBe('75%');
  expect(kpi(g, 'cs', '高价值会员待回访')).toBe('120 人');
  expect(row(g, 'cs', '门店服务分')).toBe('88 分 · 低分 2 店');
  expect(row(g, 'cs', '高价值会员挽回')).toBe('120 人待回访');
  expect(row(g, 'cs', '赔偿与补券')).toBe('近30天 ¥1,234');

  const g2 = load(createGame());
  ev(g2, `csOpsView = () => ({ openTotal: 0, overdueTotal: 0,
      majorOpen: 0, closeRate30: null, memberWaiting: 0,
      serviceAvg: null, lowStores: [], compMonth: 0 });
    fix430DeptLive(deptById('cs'));`);
  expect(kpi(g2, 'cs', '待处理客诉')).toBe('0 单');
  expect(kpi(g2, 'cs', '重大客诉')).toBe('暂无');
  expect(kpi(g2, 'cs', '近30天投诉办结')).toBe('近30天没投诉');
  expect(kpi(g2, 'cs', '高价值会员待回访')).toBe('暂无');
  expect(row(g2, 'cs', '门店服务分')).toBe('还没抽检过');
  expect(row(g2, 'cs', '赔偿与补券')).toBe('近30天 ¥0');
});
