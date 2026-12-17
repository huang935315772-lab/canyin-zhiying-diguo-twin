/* twin v2.75 店员个体满意度补齐 + 因果联动一条。
 * 此前在岗店员（emp3 个体）没有满意度字段，单店平均只能读店长
 * 与少数登记了的人。本版：生成时按 (种子, 门店, 序号) 确定性取
 * 68–77 分，整店平均必在 65–80 寻常区间内，开局来客零变化；
 * 老档缺字段由 emp3EnsureStore 按同一种子幂等补齐、已有记录不
 * 动；日界按当日疲劳与缺编向负荷对应的分数漂移（过劳/缺人顶
 * 班靠向低分、单日最多 −2，寻常日子向 72 分慢慢回，正常经营
 * 不累扣成螺旋），休息中被提前召回 −2。
 * 因果一条链：满意度低 → 招呼慢、来客少（仍只乘
 * staffServiceFactor 一个值，不叠乘）；店员不到 50 分先提醒怕
 * 走人，跌到 35 分及以下当晚真走人（店长除外、每店每天至多
 * 1 人），排班出现真实缺口，人走不再另扣来客。
 * 新增界面文案逐行复查：只写游戏世界里的事，无架构词。 */
import { test, expect } from 'vitest';
import { ev } from './harness.js';
import { createEmp3World } from './sim2-shadow.js';

const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;
const store = (id) => `GAME.state.stores.list.find(s => s.id === ${id})`;
const staffOf = (g, id) => J(g, `GAME.state.sim2.emp3.staff[${id}]`);
const viewOf = (g, id) => J(g, `staffServiceView(${store(id)})`);
const traffic = (g, id) => ev(g, `SIM.expectedTraffic(${store(id)}, 214)`);
const demand = (g, id) => ev(g, `custDemandBase(${store(id)}, 214)`);

test('开局零变化：店员人人有分、整店平均在寻常区间、逐店来客恒 1', () => {
  const g = createEmp3World(42);
  for (const id of [1, 2, 3]) {
    const list = staffOf(g, id);
    expect(list.length).toBe(10);
    for (const e of list) {
      expect(typeof e.satisfaction).toBe('number');
      expect(e.satisfaction).toBeGreaterThanOrEqual(68);
      expect(e.satisfaction).toBeLessThanOrEqual(77);
    }
    const v = viewOf(g, id);
    expect(v.fallback).toBe(false);
    expect(v.count).toBe(10); /* 店长 1 + 店员 9，真读店员 */
    expect(v.crewCount).toBe(9);
    expect(v.crewTotal).toBe(9);
    expect(v.avg).toBeGreaterThanOrEqual(65);
    expect(v.avg).toBeLessThanOrEqual(80);
    expect(v.factor).toBe(1);
    expect(v.quitWarnCount).toBe(0);
    expect(v.text).toContain('店长和 9 名店员');
    expect(v.text).toContain('招呼客人没受影响');
    expect(v.text).toContain(`店长 ${v.mgrSat} 分，店员平均 ${v.crewAvg} 分`);
    expect(v.text).not.toMatch(ARCH_WORDS);
  }
  const seeded = [1, 2, 3].map((id) => staffOf(g, id).map((e) => e.satisfaction));
  /* 与全员钉在 72 分（寻常区间内）时逐位一致，即开局来客没被动过 */
  const t = [1, 2, 3].map((id) => traffic(g, id));
  const d = [1, 2, 3].map((id) => demand(g, id));
  ev(g, 'Object.values(GAME.state.sim2.emp3.staff).forEach(l => l.forEach(e => { e.satisfaction = 72; }))');
  [1, 2, 3].forEach((id, i) => {
    expect(traffic(g, id)).toBe(t[i]);
    expect(demand(g, id)).toBe(d[i]);
  });
  /* 确定性种子：同种子重建世界，逐人同分 */
  const g2 = createEmp3World(42);
  [1, 2, 3].forEach((id, i) => {
    expect(staffOf(g2, id).map((e) => e.satisfaction)).toEqual(seeded[i]);
  });
});

test('旧档自愈：缺字段/非法值按生成种子补齐，已有记录不动，补齐幂等不崩', () => {
  const g = createEmp3World(42);
  const before = staffOf(g, 1).map((e) => [e.id, e.satisfaction]);
  /* 模拟旧档：整店删字段，一人写坏值，一人留真实记录 55 分 */
  ev(g, `(() => {
    const l = GAME.state.sim2.emp3.staff[1];
    l.forEach(e => { delete e.satisfaction; });
    l[0].satisfaction = '没登记';
    l[1].satisfaction = null;
    l.find(e => e.role === 'server').satisfaction = 55;
  })()`);
  /* 补齐前查看不崩：只读得到那位 55 分的店员 */
  const pre = viewOf(g, 1);
  expect(pre.count).toBe(1);
  expect(pre.crewAvg).toBe(55);
  ev(g, `emp3EnsureStore(${store(1)})`);
  const after = staffOf(g, 1);
  for (const e of after) {
    expect(typeof e.satisfaction).toBe('number');
    const orig = before.find(([id]) => id === e.id)[1];
    if (e.role === 'server' && e.satisfaction === 55) continue; /* 已有记录不动 */
    expect(e.satisfaction).toBe(orig); /* 补齐与新生成逐人同值 */
  }
  expect(after.filter((e) => e.satisfaction === 55).length).toBe(1);
  const once = JSON.stringify(after);
  ev(g, `emp3EnsureStore(${store(1)}); emp3Ensure();`);
  expect(JSON.stringify(staffOf(g, 1))).toBe(once); /* 幂等 */
  const v = viewOf(g, 1);
  expect(v.count).toBe(10);
  expect(v.factor).toBe(1); /* 补齐后整店平均仍在寻常区间 */
});

test('单店隔离与构成：1 店店员全跌到 40 分只影响 1 店，详情明示构成与走人提醒', () => {
  const g = createEmp3World(42);
  const t2 = traffic(g, 2), d2 = demand(g, 2), d1 = demand(g, 1);
  ev(g, 'GAME.state.sim2.emp3.staff[1].forEach(e => { e.satisfaction = 40; })');
  const v = viewOf(g, 1);
  expect(v.avg).toBe(40);
  expect(v.mgrSat).toBe(40);
  expect(v.crewAvg).toBe(40);
  expect(v.quitWarnCount).toBe(9); /* 9 名店员都不到 50 分 */
  expect(v.factor).toBe(0.955); /* 跌到底也只压到九成五五（封顶） */
  expect(v.text).toContain('本店员工满意度 40 分');
  expect(v.text).toContain('店长 40 分，店员平均 40 分');
  expect(v.text).toContain('店员里有 9 人满意度不到 50 分，再拖下去怕是要走人');
  expect(v.text).not.toMatch(ARCH_WORDS);
  const html = ev(g, `storeStaffServiceHTML(${store(1)})`);
  expect(html).toContain('店长 / 店员平均');
  expect(html).toContain('40 分 / 40 分');
  expect(html).not.toMatch(ARCH_WORDS);
  /* 来客只乘这一个值一次，不叠乘；2 店逐位不动 */
  expect(demand(g, 1) / d1).toBeCloseTo(0.955, 6);
  expect(traffic(g, 2)).toBe(t2);
  expect(demand(g, 2)).toBe(d2);
  expect(viewOf(g, 2).factor).toBe(1);
  expect(viewOf(g, 2).quitWarnCount).toBe(0);
});

test('驱动变化：召回扣分、日界过劳/缺编往下掉、寻常日子向 72 分回', () => {
  const g = createEmp3World(42);
  /* 休息中被提前召回：疲劳 +5 之外满意度 −2；触底钳在 5 分 */
  const recall = J(g, `(() => {
    const c = GAME.state.sim2.emp3.staff[1].find(e => e.role === 'chef');
    c.state = 'resting'; c.satisfaction = 70; c.fatigue = 50;
    const ok = emp3RecallChef(1, c.id);
    const mid = c.satisfaction;
    c.state = 'resting'; c.satisfaction = 6;
    emp3RecallChef(1, c.id);
    return { ok, mid, floor: c.satisfaction };
  })()`);
  expect(recall).toEqual({ ok: true, mid: 68, floor: 5 });
  /* 日界：1 店全员透支（疲劳 90）−2；2 店寻常日子 60 分向 72 回 +0.6；
   * 3 店缺 1 人顶班 −1（疲劳不高也掉） */
  ev(g, `(() => {
    const S = GAME.state.sim2.emp3.staff;
    S[1].forEach(e => { e.fatigue = 90; e.satisfaction = 70; });
    S[2].forEach(e => { e.fatigue = 10; e.satisfaction = 60; });
    const idx = S[3].findIndex(e => e.role === 'server');
    S[3].splice(idx, 1);
    S[3].forEach(e => { e.fatigue = 10; e.satisfaction = 70; });
  })()`);
  expect(ev(g, 'emp3DayClose(214)')).toBe(true);
  expect(staffOf(g, 1).every((e) => e.satisfaction === 68)).toBe(true);
  expect(staffOf(g, 2).every((e) => e.satisfaction === 60.6)).toBe(true);
  expect(staffOf(g, 3).length).toBe(9);
  expect(staffOf(g, 3).every((e) => e.satisfaction === 69)).toBe(true);
});

test('因果封顶：满意度见底当晚走人、每店每天至多 1 人、排班缺口真实、来客不另扣', () => {
  const g = createEmp3World(42);
  /* 1 店两名店员见底（30 / 34 分），店长也低（30 分）但店长不走这条路 */
  ev(g, `(() => {
    const l = GAME.state.sim2.emp3.staff[1];
    l.forEach(e => { e.fatigue = 10; e.satisfaction = 72; });
    const sv = l.filter(e => e.role === 'server');
    sv[0].satisfaction = 30; sv[1].satisfaction = 34;
    l.find(e => e.role === 'manager').satisfaction = 30;
  })()`);
  const dBefore = demand(g, 1);
  const fBefore = viewOf(g, 1).factor;
  expect(ev(g, 'emp3DayClose(214)')).toBe(true);
  const list = staffOf(g, 1);
  expect(list.length).toBe(9); /* 只走 1 人（封顶），最不满意的先走 */
  expect(list.some((e) => e.role === 'manager')).toBe(true);
  expect(list.filter((e) => e.role === 'server').length).toBe(3);
  expect(ev(g, 'GAME.state.sim2.emp3.dayStats[214][1].quits')).toBe(1);
  const counts = J(g, 'emp3ShiftCounts(1)');
  expect(counts.gap).toBe(1); /* 排班真实缺口 */
  /* 走人后平均按剩下的人重算，来客仍只乘这一个值，不因走人另扣一截 */
  const v = viewOf(g, 1);
  expect(v.count).toBe(9);
  expect(ev(g, `staffServiceFactor(${store(1)})`)).toBe(v.factor);
  expect(demand(g, 1) / dBefore).toBeCloseTo(v.factor / fBefore, 6);
  /* 同日重复日界不重复走人 */
  expect(ev(g, 'emp3DayClose(214)')).toBe(false);
  expect(staffOf(g, 1).length).toBe(9);
});

test('正常经营不螺旋：连跑 7 天整店平均仍在寻常区间、无人走人、来客恒 1', () => {
  const g = createEmp3World(42);
  for (let d = 0; d < 7; d++) ev(g, 'SIM.tick(1440)');
  for (const id of [1, 2, 3]) {
    const v = viewOf(g, id);
    expect(staffOf(g, id).length).toBe(10);
    expect(v.avg).toBeGreaterThanOrEqual(65);
    expect(v.avg).toBeLessThanOrEqual(80);
    expect(v.factor).toBe(1);
    expect(v.quitWarnCount).toBe(0);
  }
});

test('封顶口径：店员全满分来客最多多 3%，单日漂移最多掉 2 分、回升最多 0.6 分', () => {
  const g = createEmp3World(42);
  const d1 = demand(g, 1);
  ev(g, 'GAME.state.sim2.emp3.staff[1].forEach(e => { e.satisfaction = 98; })');
  expect(viewOf(g, 1).factor).toBe(1.03);
  expect(demand(g, 1) / d1).toBeCloseTo(1.03, 6);
  /* 透支 + 缺编叠加单日也只掉 2 分；高分寻常日子回落也只动 0.6 分 */
  ev(g, `(() => {
    const S = GAME.state.sim2.emp3.staff;
    const idx = S[1].findIndex(e => e.role === 'server');
    S[1].splice(idx, 1);
    S[1].forEach(e => { e.fatigue = 100; e.satisfaction = 70; });
    S[2].forEach(e => { e.fatigue = 10; e.satisfaction = 98; });
  })()`);
  expect(ev(g, 'emp3DayClose(214)')).toBe(true);
  expect(staffOf(g, 1).every((e) => e.satisfaction === 68)).toBe(true);
  expect(staffOf(g, 2).every((e) => e.satisfaction === 97.4)).toBe(true);
});
