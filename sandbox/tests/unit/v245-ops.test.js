/* v2.45 运营深化：门店分级 / 区域经理巡店 / 经营例会与复盘。
 * 加载方式同 v238：harness 建局后 vm 加载 storeops.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SRC, g, { filename: 'storeops.js' });
  ev(g, `
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', mgr: '赵明轩',
        area: 260, seats: 80, health: 92, rating: 4.7, status: '营业中', cert: '齐全', revenue: 8000 },
      { id: 2, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
        area: 180, seats: 60, health: 80, rating: 4.2, status: '营业中', cert: '齐全', revenue: 5000 },
      { id: 3, name: '行无疆·广州2店', city: '广州', zone: '客村', kind: '快餐', mgr: '胡文斌',
        area: 150, seats: 50, health: 62, rating: 3.9, status: '营业中', cert: '待补', revenue: 3000 },
    ];
    GAME.state.employees.list = [
      { id: 'e1', name: '王督导', pos: '运营督导', slot: '运营督导', dept: 'ops', ability: 82, perf: 80, salary: 12000, workload: 80, status: '在职' },
      { id: 'e2', name: '李专员', pos: '门店运营专员', slot: '门店运营专员', dept: 'ops', ability: 65, perf: 66, salary: 8000, workload: 80, status: '在职' },
    ];
    GAME.mut.money.earn(2000000, '运营深化深测注资');
  `);
  return g;
}
const cash = (g) => ev(g, 'GAME.sel.cash()');
const adv = (g, n) => ev(g, `GAME.mut.time.advanceDays(${n})`);

test('默认开局零变化：没定级/没设区域经理/没开例会，来客恒 1、不收费、界面能进', () => {
  const g = newGame();
  const c0 = cash(g);
  for (const id of [1, 2, 3]) {
    expect(ev(g, `storeOpsTrafficFactor(${id})`)).toBe(1);
    expect(ev(g, `opsDeepTrafficFactor(${id})`)).toBe(1);
    expect(ev(g, `opsGradeOf(${id}).grade`)).toBeNull();
  }
  const html = ev(g, 'storeOpsDetailHTML(3)');
  for (const t of ['这家店的等级', '给全公司门店定级', '广州这一片谁盯着', '任命区域经理', '新聘一位', '经营例会', '开周例会', '开月例会'])
    expect(html).toContain(t);
  for (const bad of ['模型口径', '内部模型', '指挥中心', '工作台皮肤', '状态机', '决策引擎'])
    expect(html).not.toContain(bad);
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.deep')).toBeFalsy();
  expect(cash(g)).toBe(c0);
  adv(g, 40); // 日推进不凭空收费、不建状态
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.deep')).toBeFalsy();
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1);
});

test('分级：按真实近况定旗舰/标准/培育，月费到期真扣，重复结算不重复扣', () => {
  const g = newGame();
  const c0 = cash(g);
  const r = ev(g, 'GAME.mut.storeops.gradeEvaluateAll()');
  expect(r.ok).toBe(true);
  expect(ev(g, 'opsGradeOf(1).grade')).toBe('flagship');
  expect(ev(g, 'opsGradeOf(2).grade')).toBe('standard');
  expect(ev(g, 'opsGradeOf(3).grade')).toBe('nurture');
  expect(cash(g)).toBe(c0); // 第一次定级不收费
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1.03); // 旗舰倾斜
  expect(ev(g, 'storeOpsTrafficFactor(2)')).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(3)')).toBe(0.99); // 培育少投入
  adv(g, 30); // 月费 9000+3000+1200
  expect(cash(g)).toBe(c0 - 13200);
  ev(g, 'opsDeepTick(); opsDeepTick(); storeOpsDayTick()');
  expect(cash(g)).toBe(c0 - 13200); // 幂等
  expect(ev(g, 'opsGradeOf(1).grade')).toBe('flagship'); // 自动复评不乱动
});

test('手动调整：真扣费、冷却防刷、硬抬旗舰被拦、锁定期内自动复评不改', () => {
  const g = newGame();
  const c0 = cash(g);
  // 弱店硬抬旗舰：综合分不够，零扣费
  const gate = ev(g, `opsGradeAdjust(3, 'flagship')`);
  expect(gate.ok).toBe(false); expect(gate.reason).toContain('离旗舰店还差一截');
  expect(cash(g)).toBe(c0);
  ev(g, 'opsGradeEvaluateAll()');
  adv(g, 30); // 过调整冷却（定级日算起满 30 天）
  const c1 = cash(g);
  const up = ev(g, `opsGradeAdjust(2, 'flagship')`); // 综合 70.4 分够格
  expect(up.ok).toBe(true); expect(up.fee).toBe(4000);
  expect(cash(g)).toBe(c1 - 4000);
  expect(ev(g, 'storeOpsTrafficFactor(2)')).toBe(1.03);
  const again = ev(g, `opsGradeAdjust(2, 'standard')`);
  expect(again.ok).toBe(false); expect(again.reason).toContain('刚调过级');
  expect(cash(g)).toBe(c1 - 4000);
  // 近况崩了，锁定期内自动复评也不把它打下来
  ev(g, 'Object.assign(GAME.state.stores.list[1], { revenue: 1000, rating: 3.0, health: 40 })');
  adv(g, 31);
  expect(ev(g, 'opsGradeOf(2).grade')).toBe('flagship');
  expect(ev(g, 'opsGradeOf(2).warning')).toBeNull();
});

test('降级预警与整改期：先预警不降，拉不回来到期降，拉回来撤预警', () => {
  const g = newGame();
  ev(g, 'opsGradeEvaluateAll()');
  ev(g, 'Object.assign(GAME.state.stores.list[0], { revenue: 1000, rating: 3.0, health: 40 })');
  ev(g, 'opsGradeEvaluateAll()');
  expect(ev(g, 'opsGradeOf(1).grade')).toBe('flagship'); // 还没降
  expect(ev(g, 'opsGradeOf(1).warning.toGrade')).toBe('nurture');
  adv(g, 14);
  expect(ev(g, 'opsGradeOf(1).grade')).toBe('nurture'); // 整改期过、没拉回来
  expect(ev(g, 'opsGradeOf(1).warning')).toBeNull();
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(0.99);

  const g2 = newGame();
  ev(g2, 'opsGradeEvaluateAll()');
  ev(g2, 'Object.assign(GAME.state.stores.list[0], { revenue: 1000, rating: 3.0, health: 40 })');
  ev(g2, 'opsGradeEvaluateAll()');
  expect(ev(g2, 'opsGradeOf(1).warning')).toBeTruthy();
  ev(g2, 'Object.assign(GAME.state.stores.list[0], { revenue: 8000, rating: 4.7, health: 92 })');
  adv(g2, 14);
  expect(ev(g2, 'opsGradeOf(1).grade')).toBe('flagship');
  expect(ev(g2, 'opsGradeOf(1).warning')).toBeNull();
});

test('区域经理任命与巡店整改闭环：差旅/整改真扣，复查不过退回，过了销项，覆盖联动来客', () => {
  const g = newGame();
  const c0 = cash(g);
  const ap = ev(g, `GAME.mut.storeops.appointRegionMgr('广州', { empId: 'e1' })`);
  expect(ap.ok).toBe(true); expect(ap.fee).toBe(8000);
  expect(cash(g)).toBe(c0 - 8000);
  expect(ev(g, `opsAppointRegionMgr('广州', { hire: true })`).ok).toBe(false); // 一城一位
  expect(cash(g)).toBe(c0 - 8000);
  const ins = ev(g, `opsInspectNow('广州')`);
  expect(ins.ok).toBe(true); expect(ins.cost).toBe(2000); // 800 + 600×2 家
  expect(cash(g)).toBe(c0 - 10000);
  expect(ev(g, `opsInspectNow('广州')`).ok).toBe(false); // 刚巡过防刷
  const recs = ev(g, 'opsInspections()');
  const good = recs.find(r => r.storeId === 2), bad = recs.find(r => r.storeId === 3);
  expect(good.status).toBe('已通过');
  expect(ev(g, 'GAME.state.stores.list[1].health')).toBe(81);
  expect(bad.status).toBe('待整改'); expect(bad.issues.length).toBe(4);
  // 整改：4 处 ×2500，健康 62→78、评分 3.9→4.1、证照补齐
  const fix = ev(g, `opsRectify('${bad.id}')`);
  expect(fix.ok).toBe(true); expect(fix.cost).toBe(10000);
  expect(cash(g)).toBe(c0 - 20000);
  expect(ev(g, `opsRectify('${bad.id}')`).ok).toBe(false); // 不重复办
  const s3 = ev(g, 'GAME.state.stores.list[2]');
  expect(s3.health).toBe(78); expect(s3.rating).toBeCloseTo(4.1, 5); expect(s3.cert).toBe('齐全');
  adv(g, 3); // 复查：评分 4.1 没到 4.2，退回再改
  expect(ev(g, `opsInspections(3)[0].status`)).toBe('待整改');
  expect(ev(g, `opsInspections(3)[0].failCount`)).toBe(1);
  const fix2 = ev(g, `opsRectify('${bad.id}')`);
  expect(fix2.ok).toBe(true);
  adv(g, 3); // 复查过关销项
  expect(ev(g, `opsInspections(3)[0].status`)).toBe('已销项');
  // 覆盖 2/2：来客 +1%（没定级、没例会时就是这一项）
  expect(ev(g, 'storeOpsTrafficFactor(3)')).toBe(1.01);
  const ov = ev(g, 'GAME.sel.opsDeepOverview()');
  expect(ov.regionMgrs[0].coverage.rate).toBe(1);
  expect(ov.openInspections.length).toBe(0);
});

test('巡店逾期：过了期限健康再掉、只罚一次，来客跟着受影响', () => {
  const g = newGame();
  ev(g, `opsAppointRegionMgr('广州', { empId: 'e1' })`);
  ev(g, `opsInspectNow('广州')`);
  adv(g, 8); // 整改期限 7 天已过
  expect(ev(g, 'GAME.state.stores.list[2].health')).toBe(60); // 62-2
  ev(g, 'opsDeepTick(); opsDeepTick()');
  expect(ev(g, 'GAME.state.stores.list[2].health')).toBe(60); // 不重复罚
  expect(ev(g, 'storeOpsTrafficFactor(3)')).toBeCloseTo(1.01 * 0.99, 4);
});

test('新聘区域经理：签约费与月薪真扣，撤换结清后不再扣', () => {
  const g = newGame();
  const c0 = cash(g);
  const hire = ev(g, `opsAppointRegionMgr('上海', { hire: true, name: '周建军' })`);
  expect(hire.ok).toBe(true); expect(hire.fee).toBe(30000);
  expect(cash(g)).toBe(c0 - 30000);
  adv(g, 30); // 月薪 18000 + 巡店两轮各 1400（v2.46 起跳天按原定日子逐轮补）
  expect(cash(g)).toBe(c0 - 30000 - 18000 - 2 * 1400);
  const rm = ev(g, `opsRemoveRegionMgr('上海')`);
  expect(rm.ok).toBe(true); expect(rm.fee).toBe(20000);
  const c1 = cash(g);
  adv(g, 40);
  expect(cash(g)).toBe(c1); // 撤了不再扣月薪、不再巡店
  expect(ev(g, 'opsDeepOverview().regionMgrs.length')).toBe(0);
});

test('例会：议题照真实近况、决议定目标、达成发奖金涨士气、纪要留档可回看', () => {
  const g = newGame();
  const c0 = cash(g);
  const m = ev(g, `GAME.mut.storeops.holdMeeting('week')`);
  expect(m.ok).toBe(true); expect(m.cost).toBe(4500); // 3000 + 500×3 家
  expect(cash(g)).toBe(c0 - 4500);
  expect(m.meeting.minutes).toContain('行无疆·广州2店');
  expect(m.meeting.resolutions.length).toBe(2);
  expect(m.meeting.resolutions[0].target).toBe(67); // 健康 62→67
  expect(m.meeting.resolutions[1].target).toBe(5600); // 平均营收 5333→5600
  expect(ev(g, `opsHoldMeeting('week')`).ok).toBe(false); // 刚开过
  expect(cash(g)).toBe(c0 - 4500);
  // 把事做成：弱店状态拉上去、全公司营收涨上去
  ev(g, 'GAME.state.stores.list[2].health = 70; GAME.state.stores.list[0].revenue = 9000');
  adv(g, 7);
  const done = ev(g, 'opsMeetings()[0]');
  expect(done.resolutions.map(r => r.status)).toEqual(['已达成', '已达成']);
  expect(done.resolutions.every(r => r.bonusPaid)).toBe(true);
  expect(cash(g)).toBe(c0 - 4500 - 10000); // 两条决议奖金各 5000
  ev(g, 'opsDeepTick(); opsDeepTick()');
  expect(cash(g)).toBe(c0 - 14500); // 奖金只发一次
  expect(ev(g, 'storeOpsTrafficFactor(2)')).toBe(1.01); // 士气正旺
  expect(ev(g, 'storeOpsDetailHTML(2)')).toContain('周例会纪要');
});

test('例会决议未达成：不发奖金、士气低一阵，复盘结果留档', () => {
  const g = newGame();
  const c0 = cash(g);
  const m = ev(g, `opsHoldMeeting('month')`);
  expect(m.ok).toBe(true); expect(m.cost).toBe(11000); // 8000 + 1000×3
  adv(g, 30); // 什么都没改
  const done = ev(g, 'opsMeetings()[0]');
  expect(done.resolutions.map(r => r.status)).toEqual(['未达成', '未达成']);
  expect(cash(g)).toBe(c0 - 11000);
  expect(ev(g, 'storeOpsTrafficFactor(2)')).toBe(0.995);
});

test('现金不够时月费挂账、倾斜暂停，读入口懒结算补扣且只扣一次；旧档缺字段自愈', () => {
  const g = newGame();
  ev(g, 'opsGradeEvaluateAll()');
  ev(g, 'GAME.state.money.cash = 100');
  adv(g, 30);
  expect(ev(g, 'opsGradeOf(1).unpaid')).toBe(true);
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1); // 没付钱没倾斜
  ev(g, 'GAME.mut.money.earn(100000, "补现金")');
  const c1 = cash(g);
  ev(g, 'opsDeepOverview()'); // 读入口懒结算：三家月费补齐
  expect(cash(g)).toBe(c1 - 13200);
  expect(ev(g, 'opsGradeOf(1).unpaid')).toBe(false);
  expect(ev(g, 'storeOpsTrafficFactor(1)')).toBe(1.03);
  ev(g, 'opsDeepOverview(); opsDeepTick()');
  expect(cash(g)).toBe(c1 - 13200);
  // 旧档自愈：删掉 deep 里的新字段，恢复后补齐、存量等级不丢
  ev(g, `(function(){ var d = GAME.state.storeops.deep;
    delete d.meetings; delete d.inspections; delete d.regionMgrs; delete d.lastMeetingDay; })()`);
  ev(g, 'storeOpsRestore()');
  expect(ev(g, 'opsGradeOf(1).grade')).toBe('flagship');
  expect(ev(g, 'opsMeetings()')).toEqual([]);
  expect(ev(g, 'storeOpsDetailHTML(1)')).toContain('旗舰店');
});
