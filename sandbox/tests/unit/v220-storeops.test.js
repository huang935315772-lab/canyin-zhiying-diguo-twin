/* v2.20 门店装修升级 + 换店长深测（代码组 B）：报价/工期定案、真扣现金、
 * 施工中关门、到期自动完工提升、90 天冷却、候选人排除、换店长真扣/
 * 原店长去向/交接期客流与到期恢复、旧档缺字段与 restore、详情卡文案。
 * 加载方式同 v219：harness 建局后 vm 加载 storeops.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  return g;
}
/* 两家详细店：上海1店 260㎡（店长赵明轩，固定店长册姓名）、广州1店 180㎡（店长马俊杰） */
function seedStores(g) {
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', mgr: '赵明轩',
      area: 260, seats: 80, health: 74, rating: 4.3, status: '营业中', cert: '健康证 3 人待续', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
      area: 180, seats: 60, health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 },
  ];`);
}
function richGame() {
  const g = newGame();
  seedStores(g);
  ev(g, 'GAME.mut.money.earn(1000000, "装修换店长深测注资")');
  return g;
}
/* 手工花名册：运营骨干 + 强骨干 + 现任店长同名 + 品牌负责人 + 离职/试用期/弱骨干 */
function seedEmps(g) {
  ev(g, `GAME.state.employees.list = [
    { id: 11, name: '薛志强', dept: 'ops', pos: '区域经理', slot: '区域经理', ability: 77, perf: 76, salary: 16000, workload: 95, status: '在职' },
    { id: 12, name: '谢伟', dept: 'ops', pos: '运营督导', slot: '运营督导', ability: 73, perf: 69, salary: 10500, workload: 88, status: '在职' },
    { id: 13, name: '陈浩然', dept: 'ops', pos: '门店运营专员', slot: '门店运营专员', ability: 76, perf: 72, salary: 7000, workload: 70, status: '在职' },
    { id: 14, name: '林静姝', dept: 'str', pos: '战略数据总监', slot: '战略数据总监', ability: 88, perf: 87, salary: 24000, workload: 100, status: '在职' },
    { id: 15, name: '马俊杰', dept: 'ops', pos: '区域经理', slot: '区域经理', ability: 90, perf: 90, salary: 17000, workload: 90, status: '在职' },
    { id: 16, name: '赵思远', dept: 'mkt', pos: '品牌营销总监', slot: '品牌营销总监', ability: 85, perf: 84, salary: 22000, workload: 92, status: '在职' },
    { id: 17, name: '离职甲', dept: 'ops', pos: '运营督导', slot: '运营督导', ability: 80, perf: 80, salary: 10000, workload: 80, status: '离职' },
    { id: 18, name: '试用乙', dept: 'ops', pos: '店长教练', slot: '店长教练', ability: 80, perf: 80, salary: 11000, workload: 80, status: '试用期' },
    { id: 19, name: '弱骨干', dept: 'fin', pos: '财务专员', slot: '财务专员', ability: 60, perf: 65, salary: 8000, workload: 80, status: '在职' },
    { id: 20, name: '赵明轩', dept: 'ops', pos: '运营督导', slot: '运营督导', ability: 82, perf: 81, salary: 11000, workload: 85, status: '在职' },
  ];
  GAME.state.brands = { list: [{ id: 'b1', name: '青禾茶饮', headEmpId: 16 }], seq: 1, _day: 214 };`);
}

test('定案数值：报价按面积（下限/取整/封顶）与工期（260㎡ 分界）', () => {
  const g = richGame();
  // 180㎡：58000+20×180=61600→62000→钳到下限 68000；10 天
  let p = ev(g, 'storeRenoPlan(2)');
  expect(p.ok).toBe(true); expect(p.cost).toBe(68000); expect(p.days).toBe(10);
  // 260㎡：58000+100×180=76000；面积不 >260，仍 10 天
  p = ev(g, 'storeRenoPlan(1)');
  expect(p.cost).toBe(76000); expect(p.days).toBe(10);
  expect(p.startDay).toBe(214); expect(p.endDay).toBe(223); expect(p.reopenDay).toBe(224);
  expect(p.areaAfter).toBe(272); expect(p.seatsAfter).toBe(88);
  expect(p.healthAfter).toBe(88); // 74+14=88
  expect(p.ratingAfter).toBe(4.5);
  // 261㎡：58000+101×180=76180→向上取整 77000；14 天
  ev(g, 'GAME.state.stores.list[0].area = 261');
  p = ev(g, 'storeRenoPlan(1)');
  expect(p.cost).toBe(77000); expect(p.days).toBe(14);
  // 360㎡：94000；超大店封顶 128000
  ev(g, 'GAME.state.stores.list[0].area = 360');
  expect(ev(g, 'storeRenoPlan(1).cost')).toBe(94000);
  ev(g, 'GAME.state.stores.list[0].area = 900');
  expect(ev(g, 'storeRenoPlan(1).cost')).toBe(128000);
  // 参数区与就绪旗
  expect(ev(g, 'STOREOPS_READY')).toBe(true);
  expect(ev(g, 'STOREOPS_PARAMS.mgrChangeFee')).toBe(6000);
  expect(ev(g, 'typeof GAME.mut.storeops.startReno')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.storeOpsState')).toBe('function');
});

test('现金不足：装修与换店长都拒绝，现金/门店/台账零副作用，原因写清余额与所需', () => {
  const g = newGame();
  seedStores(g); seedEmps(g);
  ev(g, 'GAME.state.money.cash = 50000');
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const r = ev(g, 'storeRenoStart(1)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥50,000'); expect(r.reason).toContain('¥76,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(50000);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(before);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy(); // 失败不种台账
  ev(g, 'GAME.state.money.cash = 5000');
  const r2 = ev(g, 'storeMgrChange(1, 11)');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('¥5,000'); expect(r2.reason).toContain('¥6,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(5000);
  expect(ev(g, 'GAME.state.stores.list[0].mgr')).toBe('赵明轩');
  expect(ev(g, 'GAME.state.stores.list[0].mgrHandover')).toBeFalsy();
});

test('开工：真扣现金、当天起装修中、客流为 0、不可翻牌营业；重复开工不重复扣', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, 'GAME.mut.storeops.startReno(1)');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 76000);
  const s = ev(g, 'GAME.state.stores.list[0]');
  expect(s.status).toBe('装修中');
  expect(s.reno.status).toBe('施工中');
  expect(s.reno.startDay).toBe(214); expect(s.reno.endDay).toBe(223); expect(s.reno.reopenDay).toBe(224);
  expect(s.reno.cost).toBe(76000); expect(s.reno.areaBefore).toBe(260); expect(s.reno.seatsBefore).toBe(80);
  expect(s.reno.healthBefore).toBe(74); expect(s.reno.ratingBefore).toBe(4.3); expect(s.reno.level).toBe(1);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBe(0);
  expect(ev(g, 'storeOpsCanToggle(GAME.state.stores.list[0])')).toBe(false);
  // 连点
  const r2 = ev(g, 'storeRenoStart(1)');
  expect(r2.ok).toBe(false); expect(r2.reason).toContain('还剩 10 天');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 76000);
  expect(ev(g, 'storeOpsState().log.length')).toBe(1);
});

test('到期自动完工：面积/座位/健康/评分/证照提升，复业日开业，完工后 30 天客流 ×1.06，幂等不重复结算', () => {
  const g = richGame();
  ev(g, 'storeRenoStart(1)');
  ev(g, 'GAME.mut.time.advanceDays(9)'); // 第 223 天，施工最后一天
  expect(ev(g, 'GAME.state.stores.list[0].status')).toBe('装修中');
  ev(g, 'GAME.mut.time.advanceDays(1)'); // 第 224 天复业
  const s = ev(g, 'GAME.state.stores.list[0]');
  expect(s.status).toBe('营业中');
  expect(s.area).toBe(272); expect(s.seats).toBe(88);
  expect(s.health).toBe(88); expect(s.rating).toBe(4.5);
  expect(s.cert).toBe('齐全'); expect(s.level).toBe(1);
  expect(s.reno.status).toBe('已完工'); expect(s.reno.doneDay).toBe(224); expect(s.reno.lastDoneDay).toBe(224);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 224)')).toBe(1.06);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 253)')).toBe(1.06);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 254)')).toBe(1);
  expect(ev(g, 'storeOpsCanToggle(GAME.state.stores.list[0])')).toBe(true);
  // 同日/次日重复 tick 不再涨面积
  ev(g, 'storeOpsDayTick(224); storeOpsDayTick(225); storeOpsDayTick(300)');
  expect(ev(g, 'GAME.state.stores.list[0].area')).toBe(272);
  expect(ev(g, "storeOpsState().log.filter(l => l.kind === 'renoDone').length")).toBe(1);
});

test('90 天冷却：完工后不满 90 天不能再装，满 90 天可以；健康下限 88 与面积/座位上限', () => {
  const g = richGame();
  ev(g, 'storeRenoStart(2)'); // 180㎡，健康 92
  ev(g, 'GAME.mut.time.advanceDays(10)'); // 224 完工
  expect(ev(g, 'GAME.state.stores.list[1].health')).toBe(100); // 92+14 钳 100
  const p = ev(g, 'storeRenoPlan(2)');
  expect(p.ok).toBe(false); expect(p.cooldownLeft).toBe(90);
  expect(ev(g, 'storeRenoStart(2).ok')).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(89)'); // 距完工 89 天
  expect(ev(g, 'storeRenoPlan(2).ok')).toBe(false);
  ev(g, 'GAME.mut.time.advanceDays(1)'); // 距完工 90 天
  expect(ev(g, 'storeRenoPlan(2).ok')).toBe(true);
  // 上限：面积 355→360、座位 118→120、健康 60→88（下限）
  ev(g, 'var s = GAME.state.stores.list[1]; s.area = 355; s.seats = 118; s.health = 60; s.rating = 4.95;');
  const p2 = ev(g, 'storeRenoPlan(2)');
  expect(p2.areaAfter).toBe(360); expect(p2.seatsAfter).toBe(120);
  expect(p2.healthAfter).toBe(88); expect(p2.ratingAfter).toBe(5);
});

test('完工熟客口碑：customers 在场时走现成 reno 信号（四层冲击入队）', () => {
  const g = richGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  ev(g, 'storeRenoStart(1)');
  // 直接跑复业日的日推进看冲击入队（走 advanceDays 跳天时 customers 会同轮摊开消费）
  ev(g, 'storeOpsDayTick(224)');
  const pend = ev(g, "custState().pending.filter(p => p.kind === 'reno')");
  expect(pend.length).toBe(4);
  const bySeg = {};
  pend.forEach(p => { bySeg[p.seg] = p.delta; });
  expect(bySeg.family).toBeGreaterThan(bySeg.office); // 家庭客最吃新店面
});

test('候选人：运营骨干优先排序，排除现任店长/品牌负责人/离职/试用期/弱骨干；花名册未备好返回空带说明', () => {
  const g = richGame();
  // 未种子
  let cands = ev(g, 'storeMgrCandidates(1)');
  expect(cands.length).toBe(0);
  expect(cands.note).toContain('花名册还没备好');
  seedEmps(g);
  cands = ev(g, 'storeMgrCandidates(1)');
  const names = cands.map(c => c.name);
  expect(names).toContain('薛志强'); expect(names).toContain('谢伟');
  expect(names).toContain('陈浩然'); expect(names).toContain('林静姝'); // 能力/绩效双 70+ 骨干
  expect(names).not.toContain('马俊杰'); // 现任广州1店店长
  expect(names).not.toContain('赵明轩'); // 这家店现任店长
  expect(names).not.toContain('赵思远'); // 品牌负责人
  expect(names).not.toContain('离职甲'); expect(names).not.toContain('试用乙');
  expect(names).not.toContain('弱骨干');
  // 排序：区域经理权重最高，薛志强（30+77+76=183）居首
  expect(cands[0].name).toBe('薛志强');
  expect(cands[0]).toEqual({ id: 11, name: '薛志强', pos: '区域经理', dept: 'ops', ability: 77, perf: 76, salary: 16000, workload: 95 });
  expect(ev(g, 'storeMgrCandidates(1, 2).length')).toBe(2);
});

test('候选人真实花名册：seedTalent 后有运营骨干入围且不含现任店长名', () => {
  const g = richGame();
  ev(g, 'seedTalent()');
  const cands = ev(g, 'storeMgrCandidates(1, 12)');
  expect(cands.length).toBe(12);
  expect(cands[0].dept).toBe('ops');
  expect(cands.map(c => c.name)).not.toContain('赵明轩');
  expect(cands.map(c => c.name)).not.toContain('马俊杰');
  for (const c of cands) expect(c.ability + c.perf).toBeGreaterThan(90);
});

test('换店长：真扣 ¥6,000、新人到任、原店长（在册）回运营管理中心当督导、交接期健康/评分/客流与到期恢复', () => {
  const g = richGame();
  seedEmps(g); // 赵明轩在册（id 20）
  const cash0 = ev(g, 'GAME.sel.cash()');
  const plan = ev(g, 'storeMgrChangePlan(1, 13)'); // 陈浩然接店
  expect(plan.ok).toBe(true); expect(plan.fee).toBe(6000);
  expect(plan.fate).toContain('运营督导');
  const r = ev(g, 'GAME.mut.storeops.changeMgr(1, 13)');
  expect(r.ok).toBe(true);
  expect(r.note).toContain('陈浩然开始和赵明轩交接了，7天后正式接行无疆·上海1店');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
  const s = ev(g, 'GAME.state.stores.list[0]');
  expect(s.mgr).toBe('陈浩然'); expect(s.mgrEmpId).toBe(13); expect(s.mgrSinceDay).toBe(214);
  expect(s.health).toBe(71); expect(s.rating).toBe(4.2); // 交接头几天生疏
  expect(s.mgrHandover).toEqual({ from: '赵明轩', to: '陈浩然', startDay: 214, endDay: 220, healthDelta: -3, status: '交接中' });
  expect(s.mgrHistory.length).toBe(1);
  expect(s.mgrHistory[0].from).toBe('赵明轩'); expect(s.mgrHistory[0].to).toBe('陈浩然');
  const emp = ev(g, 'GAME.state.employees.list.find(e => e.id === 13)');
  expect(emp.pos).toBe('店长'); expect(emp.slot).toBe('店长');
  expect(emp.dept).toBe('ops'); expect(emp.storeId).toBe(1); expect(emp.storeName).toBe('行无疆·上海1店');
  expect(emp.workload).toBe(90); // 70 → 至少 90
  const old = ev(g, 'GAME.state.employees.list.find(e => e.id === 20)');
  expect(old.storeId).toBeNull(); expect(old.pos).toBe('运营督导'); expect(old.dept).toBe('ops'); expect(old.slot).toBe('运营督导');
  // 交接期客流 ×0.96（含最后一天），重复办同一个人被拒不重复扣
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(0.96);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 220)')).toBe(0.96);
  expect(ev(g, 'storeMgrChange(1, 13).ok')).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 6000);
  // 交接满 7 天（第 221 天）稳下来：健康 +5、评分 +0.1，幂等
  ev(g, 'GAME.mut.time.advanceDays(7)');
  const s2 = ev(g, 'GAME.state.stores.list[0]');
  expect(s2.mgrHandover.status).toBe('已交接');
  expect(s2.health).toBe(76); expect(s2.rating).toBe(4.3);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  ev(g, 'storeOpsDayTick(221); storeOpsDayTick(230)');
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(76);
});

test('换店长：原店长不在花名册（固定店长册）记回中心待命，不编造员工；新人保留原部门', () => {
  const g = richGame();
  seedEmps(g);
  ev(g, 'GAME.state.employees.list = GAME.state.employees.list.filter(e => e.name !== "赵明轩")');
  const n0 = ev(g, 'GAME.state.employees.list.length');
  const r = ev(g, 'storeMgrChange(1, 14)'); // 林静姝（战略数据）接店
  expect(r.ok).toBe(true);
  expect(r.plan.fate).toContain('回运营管理中心待命/支援新店筹备');
  expect(ev(g, 'GAME.state.employees.list.length')).toBe(n0);
  expect(ev(g, 'GAME.state.employees.list.find(e => e.id === 14).dept')).toBe('str');
  expect(ev(g, 'GAME.state.stores.list[0].mgrHistory[0].fromEmpId')).toBeNull();
});

test('换店长预检：施工中拒绝、停业整顿可换带提醒、同人/他店店长/品牌负责人/弱骨干冲突零副作用', () => {
  const g = richGame();
  seedEmps(g);
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, 'storeMgrChangePlan(1, 20).ok')).toBe(false); // 同人赵明轩
  expect(ev(g, 'storeMgrChangePlan(1, 15).reason')).toContain('正管着'); // 马俊杰管广州1店
  expect(ev(g, 'storeMgrChangePlan(1, 16).reason')).toContain('品牌'); // 赵思远
  expect(ev(g, 'storeMgrChangePlan(1, 19).ok')).toBe(false); // 弱骨干
  expect(ev(g, 'storeMgrChangePlan(1, 999).ok')).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  // 停业整顿可换
  ev(g, "GAME.state.stores.list[1].status = '停业整顿'");
  const p = ev(g, 'storeMgrChangePlan(2, 11)');
  expect(p.ok).toBe(true); expect(p.warning).toContain('停业整顿');
  // 装修施工中不可换
  ev(g, 'storeRenoStart(1)');
  const p2 = ev(g, 'storeMgrChangePlan(1, 11)');
  expect(p2.ok).toBe(false); expect(p2.reason).toContain('装修');
  expect(ev(g, 'storeMgrChange(1, 11).ok')).toBe(false);
  expect(ev(g, 'GAME.state.stores.list[0].mgr')).toBe('赵明轩');
});

test('旧档缺字段：无 storeops/reno/mgrHistory 也能预检办理；restore 补字段对齐 _day 不洗施工/交接状态', () => {
  const g = richGame();
  seedEmps(g);
  // 旧档样子：什么新字段都没有
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
  expect(ev(g, 'storeRenoPlan(1).ok')).toBe(true);
  expect(ev(g, 'storeMgrCandidates(1).length')).toBeGreaterThan(0);
  ev(g, 'storeRenoStart(1)');
  ev(g, 'storeMgrChange(2, 11)'); // 广州1店交接中
  // 模拟存档往返 + 删掉台账字段
  const raw = ev(g, `JSON.stringify({ stores: GAME.state.stores.list, cash: GAME.state.money.cash,
    emps: GAME.state.employees.list, day: GAME.state.time.day })`);
  const b = newGame();
  put(b, '__raw', raw);
  ev(b, `var __p = JSON.parse(__raw);
    GAME.state.stores.list = __p.stores; GAME.state.money.cash = __p.cash;
    GAME.state.employees.list = __p.emps; GAME.state.time.day = __p.day + 3;`);
  expect(() => ev(b, 'storeOpsRestore()')).not.toThrow();
  expect(ev(b, 'storeOpsState()._day')).toBe(217);
  expect(ev(b, 'GAME.state.stores.list[0].reno.status')).toBe('施工中'); // 不洗状态
  expect(ev(b, 'GAME.state.stores.list[0].status')).toBe('装修中');
  expect(ev(b, 'GAME.state.stores.list[1].mgrHandover.status')).toBe('交接中');
  expect(Array.isArray(ev(b, 'GAME.state.stores.list[0].mgrHistory'))).toBe(true);
  // 读档后推进到复业日照常完工、交接照常收尾
  ev(b, 'GAME.mut.time.advanceDays(7)'); // 224
  expect(ev(b, 'GAME.state.stores.list[0].status')).toBe('营业中');
  expect(ev(b, 'GAME.state.stores.list[1].mgrHandover.status')).toBe('已交接');
  // 台账随档往返：log/seq 保留
  const raw2 = ev(g, 'JSON.stringify(GAME.state.storeops)');
  const c = newGame();
  put(c, '__raw2', raw2);
  ev(c, 'GAME.state.storeops = JSON.parse(__raw2); storeOpsRestore();');
  expect(ev(c, 'storeOpsState().log.length')).toBe(ev(g, 'storeOpsState().log.length'));
  expect(ev(c, 'storeOpsState().seq')).toBe(ev(g, 'storeOpsState().seq'));
});

test('详情卡：定稿文案与稳定选择器、按钮 ≥44px；施工中/交接中/空态样子', () => {
  const g = richGame();
  seedEmps(g);
  let html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('id="sdRenoBtn"'); expect(html).toContain('id="sdMgrSelect"');
  expect(html).toContain('id="sdMgrBtn"'); expect(html).toContain('id="sdOpsMsg"');
  expect(html).toContain('停业装修，花 ¥76,000 · 停业 10 天');
  expect(html).toContain('谁来接行无疆·上海1店？');
  expect(html).toContain('现任店长是赵明轩');
  expect(html).toContain('交接费 ¥6,000');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('薛志强');
  // 施工中
  ev(g, 'storeRenoStart(1)');
  html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('装修中 · 还剩 10 天');
  expect(html).toContain('工地围起来了，客人进不来');
  expect(html).toContain('disabled');
  // 交接中
  ev(g, 'storeMgrChange(2, 11)');
  html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[1])');
  expect(html).toContain('店长交接中：马俊杰带薛志强熟悉店里，还剩 7 天');
  // 空态：花名册清空
  ev(g, 'GAME.state.employees.list = []');
  html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[1])');
  expect(html).toContain('暂时没有能接店的人。先在人力那边培养几个储备店长，再来换。');
});

test('详情卡绑定：confirm 写清报价/停业/复业与新人交代，成功回话重画后保留，预检失败红字不扣钱', () => {
  const g = richGame();
  seedEmps(g);
  const cash0 = ev(g, 'GAME.sel.cash()');
  // DOM 桩：按选择器发元素，rerender 时用新 HTML 里的回话验证保留
  put(g, '__mk', () => {
    const els = {};
    const mk = () => ({ textContent: '', value: '11', style: {}, _fn: null,
      addEventListener(evName, fn) { this._fn = fn; } });
    return { els, root: { querySelector: sel => (els[sel] = els[sel] || mk()) } };
  });
  ev(g, 'var __d = __mk(); window.confirm = function (t) { window.__confirmText = t; return true; };');
  let rerenders = 0;
  put(g, '__rerender', () => { rerenders++; });
  ev(g, 'storeOpsBindDetail(__d.root, GAME.state.stores.list[0], __rerender)');
  ev(g, '__d.root.querySelector("#sdRenoBtn")._fn()');
  const confirmText = ev(g, 'window.__confirmText');
  expect(confirmText).toContain('给行无疆·上海1店装修升级？');
  expect(confirmText).toContain('¥76,000'); expect(confirmText).toContain('施工 10 天');
  expect(confirmText).toContain('关门停业、没有进账');
  expect(confirmText).toContain('面积 +12㎡'); expect(confirmText).toContain('座位 +8');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 76000);
  expect(rerenders).toBe(1);
  // 重画后的新卡片仍带回话
  const html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('关门装修了');
  expect(html).toContain('工地围起来了，客人进不来');
  // 换店长 confirm（广州1店，选薛志强 id=11）
  ev(g, 'var __d2 = __mk(); storeOpsBindDetail(__d2.root, GAME.state.stores.list[1], __rerender)');
  ev(g, '__d2.root.querySelector("#sdMgrBtn")._fn()');
  const ct2 = ev(g, 'window.__confirmText');
  expect(ct2).toContain('薛志强'); expect(ct2).toContain('马俊杰');
  expect(ct2).toContain('账目、钥匙和熟客');
  expect(ct2).toContain('¥6,000');
  expect(ev(g, 'GAME.state.stores.list[1].mgr')).toBe('薛志强');
  // 预检失败：现金抽干后点装修，红字且不扣
  const h = richGame();
  seedEmps(h);
  ev(h, 'GAME.state.money.cash = 1000; var __d3 = (function(){ var els={}; var mk=function(){return {textContent:"",value:"11",style:{},_fn:null,addEventListener:function(n,f){this._fn=f;}};}; return {root:{querySelector:function(s){return els[s]=els[s]||mk();}}}; })();');
  ev(h, 'storeOpsBindDetail(__d3.root, GAME.state.stores.list[0], function(){})');
  ev(h, '__d3.root.querySelector("#sdRenoBtn")._fn()');
  const msgEl = ev(h, '__d3.root.querySelector("#sdOpsMsg")');
  expect(msgEl.textContent).toContain('账上现金只有 ¥1,000');
  expect(msgEl.style.color).toBe('#FF9D9D');
  expect(ev(h, 'GAME.sel.cash()')).toBe(1000);
});
