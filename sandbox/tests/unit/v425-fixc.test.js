/* v4.25 工人C 假数：CEO待批/运营健康巡店/人力优秀率/组织图现算，
 * cross 制度档案绩效现算，wb 培训薪资构成/绩效无名册不造数。
 * 没真账明说暂缺，不留旧静态数。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const kpi = (g, id, label) => ev(g, `deptById('${id}').kpis.find(k=>k[0]==='${label}')[1]`);
const row = (g, id, label) => ev(g, `(()=>{for(const m of deptById('${id}').mods)for(const r of (m.rows||[]))if(r[0]==='${label}')return r[1];return null;})()`);

test('hq CEO待批接APPR、运营健康巡店接门店账、人力优秀率接名册', () => {
  const g = createGame();
  ev(g, `APPR = [{status:'待审批'},{status:'待审批'},{status:'已批准'}];
    GAME.state.stores.total = 10; GAME.state.stores.gz = 4;
    GAME.state.stores.byCity = {深圳:1,上海:2,杭州:1,北京:2};
    GAME.state.stores.list = [
      {id:1,city:'广州',health:90,status:'营业中'},
      {id:2,city:'广州',health:70,status:'营业中'},
      {id:3,city:'上海',health:80,status:'停业整顿'}];
    GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.opsPatrol = {v:1,seq:2,records:[
      {id:'patrol-1',day:gDay,storeId:1,storeName:'a',total:90,items:[]},
      {id:'patrol-2',day:gDay,storeId:1,storeName:'a',total:91,items:[]},
      {id:'patrol-3',day:gDay-60,storeId:2,storeName:'b',total:88,items:[]}],
      fixes:[]};
    EMP = [{id:1,dept:'hr',pos:'专员',perf:95},{id:2,dept:'ops',pos:'区域经理',perf:80},
           {id:3,dept:'ops',pos:'专员',perf:92},{id:4,dept:'hr',pos:'专员',perf:70}];
    deptCaliberLive(deptById('ceo')); deptCaliberLive(deptById('ops'));
    deptCaliberLive(deptById('hr'));`);
  expect(kpi(g, 'ceo', '待批事项')).toBe('2 件');
  expect(kpi(g, 'ops', '有档案门店平均健康度')).toContain('80.0 分');
  expect(kpi(g, 'ops', '本月巡店完成（全国）')).toBe('1 / 10 家');
  expect(kpi(g, 'ops', '异常门店')).toContain('2 家');
  expect(row(g, 'hr', '绩效优秀率')).toContain('50%');
  expect(row(g, 'hr', '培训完成率')).toBe('暂缺');
});

test('hq 兜底：账读不到时旧数改暂缺，不留静态假数', () => {
  const g = createGame();
  ev(g, `APPR = null; EMP = [];
    GAME.state.stores.total = null; GAME.state.stores.list = [];
    deptCaliberLive(deptById('ceo')); deptCaliberLive(deptById('ops'));
    deptCaliberLive(deptById('hr'));`);
  expect(kpi(g, 'ceo', '待批事项')).toBe('暂缺');
  expect(kpi(g, 'ops', '全国直营门店')).toBe('暂缺');
  expect(kpi(g, 'ops', '有档案门店平均健康度')).toBe('暂缺');
  expect(kpi(g, 'ops', '本月巡店完成（全国）')).toBe('暂缺');
  expect(row(g, 'hr', '绩效优秀率')).toBe('暂缺');
});

test('hq 组织图：持股与各城店数现算，读不到标暂缺', () => {
  const g = createGame();
  ev(g, `GAME.state.stores.gz = 4;
    GAME.state.stores.byCity = {深圳:1,上海:2,杭州:0,北京:3};
    var B = {innerHTML:''}; hqOrg(B); globalThis.__org = B.innerHTML;`);
  const org = ev(g, '__org');
  expect(org).toContain('广州 4 店 · 深圳 1 店');
  expect(org).toContain('上海 2 店 · 杭州 0 店');
  expect(org).toContain('北京 3 店');
  expect(org).not.toContain('持股 68%');
  expect(org).toContain('持股暂缺'); // capops 未加载时不编
});

test('cross 制度/档案/绩效中心现算，无账暂缺', () => {
  const g = createGame();
  ev(g, `seedCross();
    var B = {innerHTML:'', querySelectorAll:()=>[]};
    crossReg(B); globalThis.__reg = B.innerHTML;
    crossArch(B); globalThis.__arch = B.innerHTML;
    crossPerf(B); globalThis.__perf = B.innerHTML;
    globalThis.__stats = CROSS.map(c=>c.id+':'+c.stat()).join('|');`);
  const reg = ev(g, '__reg'), arch = ev(g, '__arch'), perf = ev(g, '__perf');
  const stats = ev(g, '__stats');
  expect(reg).toContain('6 项'); // XREG 现数，非 42
  expect(reg).not.toContain('42 项');
  expect(reg).toContain('暂缺'); // 本月修订/执行检查无账
  expect(arch).not.toContain('486 份');
  expect(arch).toContain('2 份'); // 合同现数
  expect(perf).not.toContain('9 / 14');
  expect(perf).not.toContain('38.6');
  expect(perf).toContain('暂缺');
  expect(stats).toContain('制度 6 项');
  expect(stats).not.toContain('1,786');
});

test('wb 培训/薪资构成无账暂缺，绩效无名册不造分', () => {
  const g = createGame();
  ev(g, `EMP = [];
    var el = {innerHTML:'', querySelectorAll:()=>[], querySelector:()=>null};
    wbTrain(el, deptById('ops')); globalThis.__train = el.innerHTML;
    wbSalary(el, deptById('ops'), deptX(deptById('ops'))); globalThis.__sal = el.innerHTML;
    wbPerf(el, deptById('ops'), deptX(deptById('ops'))); globalThis.__perf = el.innerHTML;`);
  const train = ev(g, '__train'), sal = ev(g, '__sal'), perf = ev(g, '__perf');
  expect(train).not.toContain('96%');
  expect(train).toContain('暂缺');
  expect(sal).not.toContain('62%');
  expect(sal).toContain('暂缺');
  expect(perf).not.toContain('陈晓');
  expect(perf).toContain('暂缺');
  const wb = fs.readFileSync(path.join(SB, 'wb.js'), 'utf8');
  expect(wb).not.toContain('96 - i * 3');
});
