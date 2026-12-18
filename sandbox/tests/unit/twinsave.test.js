/* V24 存档接线（C 线）单测：twinSaveSeed / twinSaveRestore /
 * twinSaveSync / twinSaveCompact / twinMigrateBrand。
 * 用 harness 的 vm 沙箱加载 sandbox 模块源码 + twinsave.js，
 * 不改源码结构即可直接调用。 */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { createGame, ev, put } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function loadTwin(g) {
  runInContext(fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8'), g, { filename: 'twinsave.js' });
}

function freshGame(day) {
  const g = createGame();
  loadTwin(g);
  put(g, '__G', {
    day, cash: 265700, debt: 1800000,
    brandName: '行无疆', companyName: '行无疆餐饮管理有限公司', stores: [],
  });
  return g;
}

test('seed：203 名员工 / 40 件审批 / 6 个项目 / 14 部门增量 / 序号接续', () => {
  const g = freshGame(214);
  ev(g, 'twinSaveSeed(__G)');
  expect(ev(g, '__G.twin.v')).toBe(1);
  expect(ev(g, '__G.twin.employees.list.length')).toBe(203);
  expect(ev(g, '__G.twin.employees.flows.length')).toBe(0);
  expect(ev(g, '__G.twin.approvals.length')).toBe(40);
  expect(ev(g, 'Object.keys(__G.twin.held).length')).toBeGreaterThan(0);
  expect(ev(g, '__G.twin.projects.length')).toBe(6);
  expect(ev(g, '__G.twin.cross.proj.length')).toBe(6);
  expect(ev(g, '__G.twin.cross.meet.length')).toBe(5);
  expect(ev(g, '__G.twin.cross.reg.length')).toBe(6);
  expect(ev(g, '__G.twin.cross.arch.length')).toBe(8);
  expect(ev(g, '__G.twin.cross.task.length')).toBe(7);
  expect(ev(g, '__G.twin.cross.warn.length')).toBe(4); // v4.19:现金千万级开局健康,低现金预警不误报,种子4条
  expect(ev(g, '__G.twin.depts.length')).toBe(14);
  expect(ev(g, '__G.twin.depts[0].id')).toBe('ceo');
  expect(ev(g, '__G.twin.depts.every(d => Number.isFinite(d.hc) && Number.isFinite(d.cap) && typeof d.lead === "string")')).toBe(true);
  expect(ev(g, '__G.twin.eco.feed.length')).toBe(0);
  expect(ev(g, '__G.twin.seq.emp')).toBe(203);
  expect(ev(g, '__G.twin.seq.appr')).toBe(40);
  expect(ev(g, '__G.twin.seq.proj')).toBe(6);
  expect(ev(g, '__G.twin.seq.plan')).toBe(0);
  // 员工含 life 全量字段
  expect(ev(g, 'typeof __G.twin.employees.list[0].persona')).toBe('object');
  expect(ev(g, '__G.twin.employees.list[0].rels.length')).toBeGreaterThanOrEqual(3);
  expect(ev(g, '__G.twin.employees.list.every(e => e.edu && e.career && e.goal && e.spend)')).toBe(true);
});

test('seed 确定性：同一天两次种子，G.twin 字节级一致', () => {
  const a = freshGame(214);
  const b = freshGame(214);
  ev(a, 'twinSaveSeed(__G)');
  ev(b, 'twinSaveSeed(__G)');
  expect(ev(a, 'JSON.stringify(__G.twin)')).toBe(ev(b, 'JSON.stringify(__G.twin)'));
});

test('seed→序列化→restore：审批数 / 项目进度 / 员工数 / 扩张管线进度一致', () => {
  const a = freshGame(214);
  ev(a, `twinSaveSeed(__G);
    globalThis.__plan = createPlan('广州', 2);
    approvePlanStage(__plan);       // 第 0 站（CEO 审批）通过
    advancePlan(__plan, 5);         // 推进 5 天：第 1 站做完、第 2 站进行中
    globalThis.__sal0 = EMP[0].salary;
    EMP[0].salary += 1000;          // 运行时改动必须进存档
    globalThis.__apprN = APPR.length;
    globalThis.__projPr = projPr(XPROJ2[0]);
    globalThis.__planCur = __plan.cur;
    globalThis.__planRemain = __plan.stages[__plan.cur].remain;
    twinSaveSync(__G);`);
  const json = ev(a, 'JSON.stringify(__G.twin)');
  const before = {
    appr: ev(a, '__apprN'), projPr: ev(a, '__projPr'),
    emp: ev(a, 'EMP.length'), cur: ev(a, '__planCur'),
    remain: ev(a, '__planRemain'), sal: ev(a, '__sal0') + 1000,
  };
  const b = freshGame(214);
  put(b, '__twinJson', json);
  ev(b, `__G.twin = JSON.parse(__twinJson);
    globalThis.__r = twinSaveRestore(__G);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.seeded')).toBe(false);
  expect(ev(b, 'APPR.length')).toBe(before.appr);
  expect(ev(b, 'projPr(XPROJ2[0])')).toBe(before.projPr);
  expect(ev(b, 'EMP.length')).toBe(before.emp);
  expect(ev(b, 'EMP[0].salary')).toBe(before.sal);
  expect(ev(b, 'PLANS.length')).toBe(1);
  expect(ev(b, 'PLANS[0].city')).toBe('广州');
  expect(ev(b, 'PLANS[0].count')).toBe(2);
  expect(ev(b, 'PLANS[0].cur')).toBe(before.cur);
  expect(ev(b, 'PLANS[0].stages[PLANS[0].cur].remain')).toBe(before.remain);
  expect(ev(b, 'GAME.state.time.day')).toBe(214);
  // 序号接续：新审批编号不与旧的撞号
  expect(ev(b, `newAppr('付款申请', '运营管理中心', '王磊', 1000, '测试', '测试').id`)).toBe(41);
});

test('旧档（无 G.twin）restore：种子出完整状态，原字段不动', () => {
  const g = freshGame(180);
  ev(g, `__G.stores = [{ id: 'st_old_1', name: '上海 1号店（陆家嘴）', cityId: 'shanghai' }];
    __G.brandName = '星火直营餐饮';
    globalThis.__r = twinSaveRestore(__G);`);
  expect(ev(g, '__r.ok')).toBe(true);
  expect(ev(g, '__r.seeded')).toBe(true);
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, 'APPR.length')).toBe(40);
  expect(ev(g, 'XPROJ2.length')).toBe(6);
  expect(ev(g, '__G.day')).toBe(180);
  expect(ev(g, '__G.cash')).toBe(265700);
  expect(ev(g, '__G.brandName')).toBe('星火直营餐饮'); // restore 不改品牌，改名是 twinMigrateBrand 的事
  expect(ev(g, '__G.stores.length')).toBe(1);
  expect(ev(g, '__G.stores[0].name')).toBe('上海 1号店（陆家嘴）');
});

test('损坏的 G.twin（员工表为空）restore：重新种子，不抛错', () => {
  const g = freshGame(214);
  ev(g, `__G.twin = { v: 1, employees: { list: [] } };
    globalThis.__r = twinSaveRestore(__G);`);
  expect(ev(g, '__r.ok')).toBe(true);
  expect(ev(g, '__r.seeded')).toBe(true);
  expect(ev(g, 'EMP.length')).toBe(203);
});

test('twinSaveSync：保存前快照，活状态改动进 G.twin，不调则不进', () => {
  const g = freshGame(214);
  ev(g, `twinSaveSeed(__G);
    EMP[0].salary += 5000;
    globalThis.__before = __G.twin.employees.list[0].salary;
    twinSaveSync(__G);
    globalThis.__after = __G.twin.employees.list[0].salary;`);
  expect(ev(g, '__after')).toBe(ev(g, '__before') + 5000);
});

test('compact 后 restore 仍可用：业务状态一个不少，可再生字段按级裁剪', () => {
  const a = freshGame(214);
  ev(a, `twinSaveSeed(__G);
    __G.twin.eco.feed = Array.from({length: 40}, (_, i) => ({ day: 214, time: '10:30', dept: '运营管理中心', actor: '王建国', text: '动态 ' + i, kind: '经营' }));
    __G.twin.employees.list.forEach(e => { e.memory = Array.from({length: 8}, (_, k) => ({ day: 200 + k, text: '记忆 ' + k, kind: '工作' })); });
    __G.twin.employees.flows = Array.from({length: 30}, (_, i) => ({ day: 200 + i, kind: '入职', text: '记录 ' + i }));
    __G.twin.eco.trend = { store: { name: '天河城店', id: 1 }, pct: 18, days: 3, handled: true };
    __G.twin.eco.plans = [
      { id: 1, owner: 1, store: '天河城店', pct: 18, steps: ['a'], ix: 1, status: '已完成', kind: 'A', created: 200 },
      { id: 2, owner: 2, store: '天河城店', pct: 15, steps: ['a'], ix: 0, status: '进行中', kind: 'B', created: 213 },
    ];
    __G.twin.approvals.forEach(x => { x.history = Array.from({length: 12}, (_, k) => ({ time: '第 200 天', who: '张三', action: '批准', opinion: '同意 ' + k })); });
    globalThis.__c1 = twinSaveCompact(__G, false);
    globalThis.__c2 = twinSaveCompact(__G, true);`);
  expect(ev(a, '__c1.ok')).toBe(true);
  expect(ev(a, '__c1.after')).toBeLessThan(ev(a, '__c1.before'));
  expect(ev(a, '__c2.after')).toBeLessThan(ev(a, '__c1.after'));
  expect(ev(a, '__G.twin.eco.feed.length')).toBe(5);
  expect(ev(a, '__G.twin.employees.list[0].memory.length')).toBe(0);
  expect(ev(a, '__G.twin.eco.trend')).toBe(null);
  expect(ev(a, '__G.twin.eco.plans.length')).toBe(1); // 只剩进行中
  expect(ev(a, '__G.twin.eco.plans[0].status')).toBe('进行中');
  // 业务状态不受影响
  expect(ev(a, '__G.twin.employees.list.length')).toBe(203);
  expect(ev(a, '__G.twin.approvals.length')).toBe(40);
  expect(ev(a, '__G.twin.projects.length')).toBe(6);
  const json = ev(a, 'JSON.stringify(__G.twin)');
  const b = freshGame(214);
  put(b, '__twinJson', json);
  ev(b, `__G.twin = JSON.parse(__twinJson); twinSaveRestore(__G);`);
  expect(ev(b, 'EMP.length')).toBe(203);
  expect(ev(b, 'APPR.length')).toBe(40);
  expect(ev(b, 'XPROJ2.length')).toBe(6);
  expect(ev(b, 'LIFE.feed.length')).toBe(5);
  expect(ev(b, 'EMP[0].memory.length')).toBe(0);
  expect(ev(b, 'EMP[0].persona.tags.length')).toBe(2); // 静态档案与演化量没被裁
  expect(ev(b, 'typeof EMP[0].satisfaction')).toBe('number');
});

test('compact 不丢业务状态：改过的薪资与审批历史在压缩后仍在', () => {
  const a = freshGame(214);
  ev(a, `twinSaveSeed(__G);
    EMP[0].salary = 99999;
    twinSaveSync(__G);
    twinSaveCompact(__G, true);`);
  const json = ev(a, 'JSON.stringify(__G.twin)');
  const b = freshGame(214);
  put(b, '__twinJson', json);
  ev(b, `__G.twin = JSON.parse(__twinJson); twinSaveRestore(__G);`);
  expect(ev(b, 'EMP[0].salary')).toBe(99999);
  expect(ev(b, 'APPR.length')).toBe(40);
});

test('体积上限：种子 twin 远小于 localStorage 5MB', () => {
  const g = freshGame(214);
  ev(g, 'twinSaveSeed(__G)');
  const bytes = ev(g, 'twinSaveBytes(__G)');
  expect(bytes).toBeGreaterThan(100000); // 203 人全量字段，实测约 202KB
  expect(bytes).toBeLessThan(1000000); // 不到 1MB，不到 5MB 上限的 1/5
});

test('品牌迁移：星火系改名，门店只按城市+序号（不看业态），重名只用一次，用户自填名保留', () => {
  const g = freshGame(214);
  ev(g, `__G.brandName = '星火直营餐饮';
    __G.companyName = '';
    __G.companyFounded = true;
    __G.modelId = 'noodle';
    __G.stores = [
      { id: 's1', name: '上海 1号店（陆家嘴）', city: '上海', kind: '粉面' },
      { id: 's2', name: '上海 2号店（徐家汇）', city: '上海', kind: '粉面' },
      { id: 's3', name: '广州 1号店（天河）', city: '广州', kind: '粉面' },
      { id: 's4', name: '行无疆·深圳1店', city: '深圳', kind: '茶饮' },
      { id: 's5', name: '老王私房菜', city: '上海', kind: '粉面' },
      { id: 's6', name: '上海 1号店（徐家汇）', city: '上海', kind: '粉面' },
    ];
    __G.subsidiaries = [{ name: '星火中央厨房科技有限公司', bizEntity: '星火央厨食品(全资)' }];
    globalThis.__rep = twinMigrateBrand(__G);`);
  expect(ev(g, '__G.brandName')).toBe('行无疆');
  expect(ev(g, '__G.companyName')).toBe('行无疆餐饮管理有限公司');
  expect(ev(g, '__rep.brandChanged')).toBe(true);
  expect(ev(g, '__rep.companyChanged')).toBe(true);
  expect(ev(g, '__G.stores[0].name')).toBe('行无疆·上海1店');
  expect(ev(g, '__G.stores[1].name')).toBe('行无疆·上海2店'); // 同城第二家也改，不看业态
  expect(ev(g, '__G.stores[2].name')).toBe('行无疆·广州1店');
  expect(ev(g, '__G.stores[3].name')).toBe('行无疆·深圳1店'); // 已是新名，不动
  expect(ev(g, '__G.stores[4].name')).toBe('老王私房菜'); // 用户自填名，保留
  expect(ev(g, '__G.stores[5].name')).toBe('上海 1号店（徐家汇）'); // 目标名已被 s1 占用，保留
  expect(ev(g, '__rep.renamed.length')).toBe(3);
  expect(ev(g, '__rep.kept')).toBe(2);
  expect(ev(g, '__G.subsidiaries[0].name')).toBe('行无疆中央厨房科技有限公司');
  expect(ev(g, '__rep.subs')).toBe(1);
});

test('品牌迁移：业态不决定店名；用户自填品牌存档不改名（含子公司）', () => {
  // 火锅档 + 星火品牌：照样改名（kind 不参与改名）
  const g = freshGame(214);
  ev(g, `__G.brandName = '星火直营餐饮';
    __G.modelId = 'hotpot';
    __G.stores = [{ id: 's1', name: '北京 1号店（三里屯）', city: '北京' }];
    globalThis.__rep = twinMigrateBrand(__G);`);
  expect(ev(g, '__G.stores[0].name')).toBe('行无疆·北京1店');
  expect(ev(g, '__rep.renamed.length')).toBe(1);
  // 同一家店，用户自填品牌：门店与子公司都不动（品牌门控）
  const g2 = freshGame(214);
  ev(g2, `__G.brandName = '老王餐饮';
    __G.companyName = '老王餐饮管理有限公司';
    __G.modelId = 'hotpot';
    __G.stores = [{ id: 's1', name: '北京 1号店（三里屯）', city: '北京' }];
    __G.subsidiaries = [{ name: '星火中央厨房科技有限公司', bizEntity: '星火央厨食品(全资)' }];
    globalThis.__rep = twinMigrateBrand(__G);`);
  expect(ev(g2, '__G.brandName')).toBe('老王餐饮');
  expect(ev(g2, '__G.companyName')).toBe('老王餐饮管理有限公司');
  expect(ev(g2, '__G.stores[0].name')).toBe('北京 1号店（三里屯）');
  expect(ev(g2, '__rep.renamed.length')).toBe(0);
  expect(ev(g2, '__G.subsidiaries[0].name')).toBe('星火中央厨房科技有限公司');
  expect(ev(g2, '__rep.subs')).toBe(0);
});

test('品牌迁移：cityId 与 cityNameOf 不再影响改名（城市与序号直接从店名解析）', () => {
  const g = freshGame(214);
  ev(g, `__G.brandName = '星火';
    __G.modelId = 'fastfood';
    __G.stores = [{ id: 's1', name: '北京 1号店', cityId: 'beijing' }];
    globalThis.__rep = twinMigrateBrand(__G, { cityNameOf: function (id) { return id === 'beijing' ? '北京' : null; } });`);
  expect(ev(g, '__G.stores[0].name')).toBe('行无疆·北京1店');
});

test('读档恢复扩张 dyn：JSON 丢弃后按 dept+name 从 EXP_STAGES 挂回，推进本身不调 dyn', () => {
  const a = freshGame(214);
  ev(a, `twinSaveSeed(__G);
    globalThis.__plan = createPlan('广州', 10);
    approvePlanStage(__plan);
    twinSaveSync(__G);`);
  // 推进不调 dyn：在未恢复的 JSON 副本上跑 advancePlan，照常推进
  ev(a, `globalThis.__copy = JSON.parse(JSON.stringify(__plan));
    globalThis.__remain0 = __copy.stages[1].remain;
    advancePlan(__copy, 1);`);
  expect(ev(a, 'typeof __copy.stages[2].dyn')).toBe('undefined');
  expect(ev(a, '__copy.stages[1].remain')).toBeLessThan(ev(a, '__remain0'));
  // 走完整 restore：dyn 挂回
  const json = ev(a, 'JSON.stringify(__G.twin)');
  const b = freshGame(214);
  put(b, '__twinJson', json);
  ev(b, `__G.twin = JSON.parse(__twinJson); twinSaveRestore(__G);`);
  expect(ev(b, 'PLANS.length')).toBe(1);
  expect(ev(b, 'typeof PLANS[0].stages[2].dyn')).toBe('function'); // 选址与建设
  expect(ev(b, 'PLANS[0].stages[2].dyn(10)')).toBe(5); // 3 + 10×0.2
  expect(ev(b, 'typeof PLANS[0].stages[5].dyn')).toBe('function'); // 招聘与培训
  expect(ev(b, 'PLANS[0].stages[5].dyn(10)')).toBe(4); // 2 + 10×0.2
});

test('seed→序列化→restore 属性测试：任意天数下员工数与审批数一致', () => {
  fc.assert(fc.property(fc.integer({ min: 1, max: 365 }), (day) => {
    const a = freshGame(day);
    ev(a, 'twinSaveSeed(__G)');
    const json = ev(a, 'JSON.stringify(__G.twin)');
    const b = freshGame(day);
    put(b, '__twinJson', json);
    ev(b, '__G.twin = JSON.parse(__twinJson); twinSaveRestore(__G);');
    return ev(b, 'EMP.length') === 203 && ev(b, 'APPR.length') === 40 &&
      ev(b, 'XPROJ2.length') === 6 && ev(b, 'DEPTS.length') === 14 &&
      ev(b, 'GAME.state.time.day') === day;
  }), { numRuns: 10 });
});
