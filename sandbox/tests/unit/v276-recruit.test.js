/* twin v2.76 门店招聘：走人缺口不再打开详情自动补新人。
 * 已播种门店有人走后缺口保留（emp3EnsureStore / emp3Ensure 只对账
 * 不补人）；新店与老档首次播种仍补齐编制、开局零变化；编制调高
 * 只补调高的那几人。补人走真招聘：发布（发布费走现金出口、明示）
 * → 等数日候选人到店（日界推进）→ 看岗位/手艺/期望月薪 → 录用
 * （付入职培训费、新人到岗关缺口、头 7 天上手期手艺渐进）或放弃；
 * 现金不足 / 无缺口 / 重复发布 / 候选人没到等拒绝明说零副作用。
 * 缺口传导沿用既有（在岗厨师少了能接的单就少、缺编顶班满意度
 * 目标更低），来客仍只乘 staffServiceFactor 一个值，不双计。
 * 存档 format 仍为 1：招聘状态随 sim2.emp3 克隆往返，老档无此块
 * 按在岗与编制差推出缺口，候选人带 storeId 防串店。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createEmp3World } from './sim2-shadow.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;
const store = (id) => `GAME.state.stores.list.find(s => s.id === ${id})`;
const staffOf = (g, id) => J(g, `GAME.state.sim2.emp3.staff[${id}]`);
const cash = (g) => ev(g, 'GAME.state.money.cash');
const ov = (g, id) => J(g, `emp3RecruitOverview(${id})`);
function fresh(seed = 42) {
  const g = createEmp3World(seed);
  runInContext(fs.readFileSync(path.join(SANDBOX, 'employee/emp3-ui.js'), 'utf8'), g,
    { filename: 'employee/emp3-ui.js' });
  return g;
}
function setDay(g, d) {
  ev(g, `GAME.state.time.day = ${d}; SIM.day = ${d};`);
}
/* 让 1 店一名指定岗位店员满意度见底，当晚走人（真实走人路径） */
function quitOne(g, id, role, day = 214) {
  ev(g, `(() => {
    const l = GAME.state.sim2.emp3.staff[${id}];
    l.forEach(e => { e.fatigue = 10; e.satisfaction = 72; });
    l.find(e => e.role === '${role}').satisfaction = 30;
  })()`);
  expect(ev(g, `emp3DayClose(${day})`)).toBe(true);
}

test('开局零变化：人齐无缺口、招聘区不出、总览不花钱不补人', () => {
  const g = fresh();
  const c0 = cash(g);
  for (const id of [1, 2, 3]) {
    expect(staffOf(g, id).length).toBe(10);
    const o = ov(g, id);
    expect(o.gap).toBe(0);
    expect(o.posting).toBeNull();
    expect(o.feeYuan).toBe(0);
    const html = ev(g, `EMP3UI.storeKitchenHTML(${store(id)})`);
    expect(html).toContain('今天后厨');
    expect(html).not.toContain('店里缺人');
    expect(html).not.toContain('发布招聘');
  }
  expect(cash(g)).toBe(c0);
  expect(ev(g, 'typeof GAME.mut.recruit.publish')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.recruit.hire')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.recruit.abandon')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.recruitOverview')).toBe('function');
  expect(ev(g, 'typeof EMP3UI.recruitHTML')).toBe('function');
  expect(ev(g, 'typeof EMP3UI.recruitBind')).toBe('function');
});

test('不自动补：走人后打开详情/ensure 保持缺口，新店仍补齐编制', () => {
  const g = fresh();
  quitOne(g, 1, 'server');
  expect(staffOf(g, 1).length).toBe(9);
  expect(J(g, 'emp3ShiftCounts(1)').gap).toBe(1);
  /* 打开单店详情会走的路：emp3EnsureStore + 后厨卡渲染，重复多次 */
  for (let i = 0; i < 3; i++) {
    ev(g, `emp3EnsureStore(${store(1)}); emp3Ensure();`);
    const html = ev(g, `EMP3UI.storeKitchenHTML(${store(1)})`);
    expect(html).toContain('店里缺人');
    expect(html).toContain('缺 1 人（服务员）');
    expect(html).toContain('发布招聘（发布费 ¥800）');
    expect(html).not.toMatch(ARCH_WORDS);
    expect(staffOf(g, 1).length).toBe(9);
  }
  const o = ov(g, 1);
  expect(o.gap).toBe(1);
  expect(o.vacancies).toEqual([{ role: 'server', roleName: '服务员', sinceDay: 214 }]);
  expect(o.feeYuan).toBe(800);
  expect(o.waitDays).toBe(2);
  /* 别的店不受影响 */
  expect(staffOf(g, 2).length).toBe(10);
  expect(ov(g, 2).gap).toBe(0);
  /* 新店首次播种补齐编制（店长 1 + 厨师 3 + 收银 2 + 服务员 4） */
  ev(g, `(() => {
    const s = { id: 99, name: '行无疆·测试店', city: '广州', staff: 10, health: 80, status: '营业中' };
    GAME.state.stores.list.push(s);
    emp3EnsureStore(s);
  })()`);
  const nl = staffOf(g, 99);
  expect(nl.length).toBe(10);
  expect(nl.filter((e) => e.role === 'manager').length).toBe(1);
  expect(nl.filter((e) => e.role === 'chef').length).toBe(3);
  expect(ov(g, 99).gap).toBe(0);
});

test('编制调高只补调高部分，走人缺口不被顺带补上', () => {
  const g = fresh();
  quitOne(g, 1, 'chef');
  expect(staffOf(g, 1).length).toBe(9);
  ev(g, `GAME.state.stores.list.find(s => s.id === 1).staff = 12; emp3EnsureStore(${store(1)});`);
  expect(staffOf(g, 1).length).toBe(11); /* 补调高的 2 人，厨师缺口还在 */
  const o = ov(g, 1);
  expect(o.gap).toBe(1);
  expect(o.vacancies[0].role).toBe('chef');
  /* 编制调回与在岗齐平，缺口划掉，不再要招 */
  ev(g, `GAME.state.stores.list.find(s => s.id === 1).staff = 11; emp3EnsureStore(${store(1)});`);
  expect(ov(g, 1).gap).toBe(0);
  const r = J(g, 'GAME.mut.recruit.publish(1)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('没有缺口');
});

test('招聘全流程：发布扣费→等候选人→录用关缺口→上手期渐进', () => {
  const g = fresh();
  quitOne(g, 1, 'chef'); /* 厨师缺口：发布费 ¥1,200，等 3 天 */
  setDay(g, 215);
  const c0 = cash(g);
  const pub = J(g, 'GAME.mut.recruit.publish(1)');
  expect(pub).toEqual({ ok: true, feeYuan: 1200, arriveDay: 218, gap: 1 });
  expect(cash(g)).toBe(c0 - 1200); /* 发布费真走现金出口 */
  let o = ov(g, 1);
  expect(o.posting.status).toBe('waiting');
  expect(o.posting.candidates.length).toBe(0); /* 没到店不提前露人 */
  /* 没到日子录不了、弃不了，零副作用 */
  const snap = ev(g, 'JSON.stringify(GAME.state.sim2.emp3.recruit)');
  const early = J(g, `GAME.mut.recruit.hire(1, 'cand_1_1_0_0')`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('还没到店');
  expect(ev(g, 'JSON.stringify(GAME.state.sim2.emp3.recruit)')).toBe(snap);
  expect(cash(g)).toBe(c0 - 1200);
  /* 日界推进到到店日 */
  setDay(g, 216); ev(g, 'emp3DayClose(215)');
  expect(ov(g, 1).posting.status).toBe('waiting');
  setDay(g, 217); ev(g, 'emp3DayClose(216)');
  expect(ov(g, 1).posting.status).toBe('waiting');
  setDay(g, 218); ev(g, 'emp3DayClose(217)');
  o = ov(g, 1);
  expect(o.posting.status).toBe('arrived');
  expect(o.posting.candidates.length).toBe(2);
  for (const c of o.posting.candidates) {
    expect(c.role).toBe('chef');
    expect(c.roleName).toBe('厨师');
    expect(c.skill).toBeGreaterThanOrEqual(45);
    expect(c.skill).toBeLessThanOrEqual(90);
    expect(c.salaryYuan).toBeGreaterThan(0);
    expect(c.trainFeeYuan).toBe(Math.round(c.salaryYuan / 2));
    expect(c.storeId).toBe(1);
  }
  const html = ev(g, `EMP3UI.storeKitchenHTML(${store(1)})`);
  expect(html).toContain('候选人到店了');
  expect(html).toContain('期望月薪');
  expect(html).toContain('还在上手');
  expect(html).not.toMatch(ARCH_WORDS);
  /* 放弃一位，另一位还在；发布费不退 */
  const [cA, cB] = o.posting.candidates;
  const ab = J(g, `GAME.mut.recruit.abandon(1, '${cA.id}')`);
  expect(ab.ok).toBe(true);
  expect(ov(g, 1).posting.candidates.map((c) => c.id)).toEqual([cB.id]);
  /* v2.77：等候选人这 3 天缺口没补上，在岗顶班加班费
   * 每天 ¥120 真扣现金，发布费之外另扣 ¥360。 */
  expect(cash(g)).toBe(c0 - 1200 - 360);
  /* 录用另一位：付入职培训费，新人到岗，缺口关闭 */
  const hire = J(g, `GAME.mut.recruit.hire(1, '${cB.id}')`);
  expect(hire.ok).toBe(true);
  expect(hire.gapLeft).toBe(0);
  expect(cash(g)).toBe(c0 - 1200 - 360 - cB.trainFeeYuan);
  const list = staffOf(g, 1);
  expect(list.length).toBe(10);
  const emp = list.find((e) => e.id === hire.emp.id);
  expect(emp.name).toBe(cB.name);
  expect(emp.skill).toBe(cB.skill);
  expect(emp.salaryYuan).toBe(cB.salaryYuan);
  expect(emp.hireDay).toBe(218);
  expect(ov(g, 1).gap).toBe(0);
  expect(ov(g, 1).posting).toBeNull();
  /* 上手期：到岗当天手艺有效值七成，7 天后十成，出餐随之变快 */
  const eff0 = ev(g, `emp3EffectiveSkill(GAME.state.sim2.emp3.staff[1].find(e => e.id === '${emp.id}'), 218)`);
  expect(eff0).toBeCloseTo(Math.round(cB.skill * 0.7 * 10) / 10, 5);
  const eff7 = ev(g, `emp3EffectiveSkill(GAME.state.sim2.emp3.staff[1].find(e => e.id === '${emp.id}'), 225)`);
  expect(eff7).toBe(cB.skill);
  const cook = J(g, `(() => {
    const e = GAME.state.sim2.emp3.staff[1].find(x => x.id === '${emp.id}');
    e.fatigue = 30;
    const day0 = emp3CookMinFor(e, 1);
    GAME.state.time.day = 225; SIM.day = 225;
    const day7 = emp3CookMinFor(e, 1);
    return { day0, day7 };
  })()`);
  expect(cook.day0).toBeGreaterThan(cook.day7);
  /* 界面明说上手期；人齐后招聘区消失 */
  setDay(g, 219);
  const html2 = ev(g, `EMP3UI.storeKitchenHTML(${store(1)})`);
  expect(html2).toContain('刚到岗第 2 天，还在上手');
  expect(html2).not.toContain('店里缺人');
});

test('拒绝路径明说零副作用：无缺口/重复发布/现金不足/串店候选人', () => {
  const g = fresh();
  const c0 = cash(g);
  /* 无缺口发布 */
  let r = J(g, 'GAME.mut.recruit.publish(2)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('没有缺口');
  expect(cash(g)).toBe(c0);
  expect(ov(g, 2).posting).toBeNull();
  /* 现金不足发布 */
  quitOne(g, 1, 'server');
  setDay(g, 215);
  ev(g, 'GAME.state.money.cash = 500;');
  const snap1 = ev(g, 'JSON.stringify(GAME.state.sim2.emp3.recruit)');
  r = J(g, 'GAME.mut.recruit.publish(1)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金不够');
  expect(r.reason).toContain('¥800');
  expect(cash(g)).toBe(500);
  expect(ev(g, 'JSON.stringify(GAME.state.sim2.emp3.recruit)')).toBe(snap1);
  expect(staffOf(g, 1).length).toBe(9);
  /* 补足现金发布成功；重复发布拒绝且不重复扣费 */
  ev(g, 'GAME.state.money.cash = 100000;');
  expect(J(g, 'GAME.mut.recruit.publish(1)').ok).toBe(true);
  expect(cash(g)).toBe(100000 - 800);
  r = J(g, 'GAME.mut.recruit.publish(1)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('不用重复发布');
  expect(cash(g)).toBe(100000 - 800);
  /* 候选人到店后，拿 1 店候选人去 2 店录用：串店拒绝 */
  setDay(g, 217);
  const cand = ov(g, 1).posting.candidates[0];
  expect(cand).toBeTruthy();
  r = J(g, `GAME.mut.recruit.hire(2, '${cand.id}')`);
  expect(r.ok).toBe(false);
  expect(staffOf(g, 2).length).toBe(10);
  /* 现金不足录用：不扣钱、人不进、候选人还在 */
  ev(g, 'GAME.state.money.cash = 10;');
  r = J(g, `GAME.mut.recruit.hire(1, '${cand.id}')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金不够');
  expect(cash(g)).toBe(10);
  expect(staffOf(g, 1).length).toBe(9);
  expect(ov(g, 1).posting.candidates.length).toBe(2);
  /* 放弃光候选人：这一轮结束，缺口还在，可重新发布 */
  ev(g, 'GAME.state.money.cash = 100000;');
  for (const c of ov(g, 1).posting.candidates) {
    expect(J(g, `GAME.mut.recruit.abandon(1, '${c.id}')`).ok).toBe(true);
  }
  expect(ov(g, 1).posting).toBeNull();
  expect(ov(g, 1).gap).toBe(1);
  expect(J(g, 'GAME.mut.recruit.publish(1)').ok).toBe(true);
  expect(cash(g)).toBe(100000 - 800);
});

test('候选人等太久去别家：过期后这一轮结束，缺口保留可重发', () => {
  const g = fresh();
  quitOne(g, 1, 'cashier');
  setDay(g, 215);
  expect(J(g, 'GAME.mut.recruit.publish(1)').arriveDay).toBe(217);
  setDay(g, 217);
  expect(ov(g, 1).posting.status).toBe('arrived');
  setDay(g, 224); /* 到店后第 7 天还在 */
  expect(ov(g, 1).posting).toBeTruthy();
  setDay(g, 225); /* 等满 7 天没定，人走了 */
  const o = ov(g, 1);
  expect(o.posting).toBeNull();
  expect(o.gap).toBe(1);
  expect(o.log.some((n) => n.text.includes('去别家了'))).toBe(true);
  expect(J(g, 'GAME.mut.recruit.publish(1)').ok).toBe(true);
});

test('缺口传导不双计：厨师少了能接的单就少，来客只乘一个值', () => {
  const g = fresh();
  const demand = (id) => ev(g, `custDemandBase(${store(id)}, 214)`);
  /* 派单容量：在岗厨师 3 人时能同时接 6 单，走 1 位厨师后只接 4 单 */
  const cap = (gg) => ev(gg, `(() => {
    const s = ${store(1)};
    let n = 0;
    for (let i = 0; i < 10; i++) { if (emp3AssignCook(s, {})) n++; else break; }
    return n;
  })()`);
  expect(cap(g)).toBe(6);
  const g2 = fresh();
  const dBefore = ev(g2, `custDemandBase(${store(1)}, 214)`);
  const fBefore = ev(g2, `staffServiceFactor(${store(1)})`);
  quitOne(g2, 1, 'chef');
  expect(cap(g2)).toBe(4); /* 人手真实受压：少一位厨师少接 2 单 */
  /* 来客变化只来自满意度那一个值，不因缺口另扣一截 */
  const fAfter = ev(g2, `staffServiceFactor(${store(1)})`);
  const dAfter = ev(g2, `custDemandBase(${store(1)}, 214)`);
  expect(dAfter / dBefore).toBeCloseTo(fAfter / fBefore, 6);
  /* 缺编顶班：剩下的人满意度目标更低（既有漂移，不新增乘数） */
  ev(g2, `GAME.state.sim2.emp3.staff[1].forEach(e => { e.fatigue = 10; e.satisfaction = 70; })`);
  setDay(g2, 215);
  expect(ev(g2, 'emp3DayClose(215)')).toBe(true);
  expect(staffOf(g2, 1).every((e) => e.satisfaction === 69)).toBe(true);
});

test('旧档兼容：无招聘块推出缺口、克隆往返不丢、状态有界', () => {
  const g = fresh();
  /* 模拟 v2.75 旧档：删掉招聘块，且 1 店已走 1 位服务员、2 店人齐 */
  ev(g, `(() => {
    const l = GAME.state.sim2.emp3.staff[1];
    l.splice(l.findIndex(e => e.role === 'server'), 1);
    delete GAME.state.sim2.emp3.recruit;
  })()`);
  /* 读档后打开详情：缺口保留不自动补，招聘总览如实报缺口 */
  ev(g, `emp3EnsureStore(${store(1)}); emp3Ensure();`);
  expect(staffOf(g, 1).length).toBe(9);
  expect(staffOf(g, 2).length).toBe(10);
  const o = ov(g, 1);
  expect(o.gap).toBe(1);
  expect(o.vacancies[0].role).toBe('server');
  /* 发布后整块克隆往返（存档 format 1 同款 JSON 克隆），进度不丢 */
  setDay(g, 215);
  expect(J(g, 'GAME.mut.recruit.publish(1)').ok).toBe(true);
  ev(g, `GAME.state.sim2 = JSON.parse(JSON.stringify(GAME.state.sim2));`);
  setDay(g, 217);
  const o2 = ov(g, 1);
  expect(o2.posting.status).toBe('arrived');
  expect(o2.posting.candidates.length).toBe(2);
  const hire = J(g, `GAME.mut.recruit.hire(1, '${o2.posting.candidates[0].id}')`);
  expect(hire.ok).toBe(true);
  expect(staffOf(g, 1).length).toBe(10);
  /* 状态有界：记录条数与候选人数都有上限 */
  const bounds = J(g, `(() => {
    const r = GAME.state.sim2.emp3.recruit;
    let maxLog = 0, maxVac = 0, maxCand = 0;
    for (const k in r.stores) {
      maxLog = Math.max(maxLog, r.stores[k].log.length);
      maxVac = Math.max(maxVac, r.stores[k].vacancies.length);
      if (r.stores[k].posting) maxCand = Math.max(maxCand, r.stores[k].posting.candidates.length);
    }
    return { maxLog, maxVac, maxCand };
  })()`);
  expect(bounds.maxLog).toBeLessThanOrEqual(12);
  expect(bounds.maxVac).toBeLessThanOrEqual(30);
  expect(bounds.maxCand).toBeLessThanOrEqual(24);
});
