/* v3.07 公司总部 3D 装修深化（B 组）：员工沿空地在工位/
 * 会议室/茶水区/前台之间走动，路被家具堵死就不走、不穿
 * 模；开会培训时段人往会议培训聚、午间茶水区人多、下午
 * 回工位、傍晚人少；人数封顶 44 不变、不进存档。默认摆
 * 法工位簇间留横走道、后排分两簇留竖道、绿植减量、打印
 * 区落得下，工位够坐、会议容量不减、动线不降，照默认应
 * 用仍零差额、舒适系数恒 1。界面多一排「总部这时候」时
 * 段钮，切换只换人不动摆法价钱。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');
const HQ_SRC = DECOR_SRC.slice(DECOR_SRC.indexOf('公司总部 3D 自由装修'));

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  return g;
}
const peopleAt = (g, shift) =>
  ev(g, `hqDecorPeoplePlan(hqDecorDefaultLayout(), hqDecorPlanOf(), '${shift}')`);
const countAct = (people, names) =>
  people.filter(p => names.includes(p.activityName)).length;

test('时段认法：分钟/名字/对象都行，坏值回上午例会，副本不污染表', () => {
  const g = newGame();
  expect(ev(g, 'HQDECOR_SHIFTS.map(s=>s.id)')).toEqual(
    ['arrive', 'meeting', 'lunch', 'focus', 'training', 'evening']);
  expect(ev(g, 'hqDecorShiftOf().id')).toBe('meeting'); /* 开局 10:30 */
  expect(ev(g, 'hqDecorShiftOf(510).id')).toBe('arrive');
  expect(ev(g, 'hqDecorShiftOf(569).id')).toBe('arrive');
  expect(ev(g, 'hqDecorShiftOf(570).id')).toBe('meeting');
  expect(ev(g, 'hqDecorShiftOf(750).id')).toBe('lunch');
  expect(ev(g, "hqDecorShiftOf('focus').id")).toBe('focus');
  expect(ev(g, 'hqDecorShiftOf({min:1020}).id')).toBe('training');
  expect(ev(g, 'hqDecorShiftOf(1140).id')).toBe('evening');
  expect(ev(g, 'hqDecorShiftOf(60).id')).toBe('evening'); /* 夜里归收尾档 */
  expect(ev(g, "hqDecorShiftOf('nope').id")).toBe('meeting');
  expect(ev(g, 'hqDecorShiftOf(NaN).id')).toBe('meeting');
  ev(g, "hqDecorShiftOf('lunch').caps.hqDesk4 = 999");
  expect(ev(g, "hqDecorShiftOf('lunch').caps.hqDesk4")).toBe(10);
  /* 游戏时间变了，默认时段跟着变 */
  ev(g, 'GAME.state.time.min = 750');
  expect(ev(g, 'hqDecorShiftOf().id')).toBe('lunch');
});

test('走动的人：各时段都有，路线沿空地不穿家具，封顶不变', () => {
  const g = newGame();
  const plan = ev(g, 'hqDecorPlanOf()');
  const items = ev(g, 'hqDecorDefaultLayout()');
  const catalog = ev(g, 'HQDECOR_CATALOG');
  const byId = {};
  catalog.forEach(c => { byId[c.id] = c; });
  const occ = new Set();
  items.forEach(it => {
    const c = byId[it.id];
    const rot = it.rot === 90 || it.rot === 270;
    const w = rot ? c.d : c.w, d = rot ? c.w : c.d;
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      occ.add((it.x + x) + ',' + (it.z + z));
    }
  });
  for (const shift of ['arrive', 'meeting', 'lunch', 'focus', 'training', 'evening']) {
    const people = peopleAt(g, shift);
    expect(people.length).toBeLessThanOrEqual(44);
    expect(people.length).toBeGreaterThan(20);
    const walkers = people.filter(p => p.route);
    expect(walkers.length).toBeGreaterThanOrEqual(3);
    for (const w of walkers) {
      expect(w.pose).toBe('stand');
      expect(w.activity).toBe('walking');
      expect(w.speed).toBeGreaterThan(0.6);
      expect(w.speed).toBeLessThan(1.1);
      expect(w.route.length).toBeGreaterThanOrEqual(2);
      expect(w.x).toBe(w.route[0].x);
      expect(w.z).toBe(w.route[0].z);
      /* 沿路线密采样，每一点都落在空地上，不穿桌子 */
      for (let i = 1; i < w.route.length; i++) {
        const a = w.route[i - 1], b = w.route[i];
        const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 4));
        for (let j = 0; j <= n; j++) {
          const x = a.x + (b.x - a.x) * j / n;
          const z = a.z + (b.z - a.z) * j / n;
          const cx = Math.floor(x + plan.cols / 2);
          const cz = Math.floor(z + plan.rows / 2);
          expect(cx).toBeGreaterThanOrEqual(0);
          expect(cx).toBeLessThan(plan.cols);
          expect(cz).toBeGreaterThanOrEqual(0);
          expect(cz).toBeLessThan(plan.rows);
          expect(occ.has(cx + ',' + cz)).toBe(false);
        }
      }
    }
    /* 同一套摆法同一时段，每次算出来一样 */
    expect(JSON.stringify(peopleAt(g, shift))).toBe(JSON.stringify(people));
  }
  /* 走动只管样子：不写存档字段、不动现金 */
  const cashBefore = ev(g, 'GAME.sel.cash()');
  peopleAt(g, 'lunch');
  expect(ev(g, 'GAME.state.hqDecor')).toBeUndefined();
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashBefore);
});

test('时段聚集：开会培训聚、午间茶水多、下午回工位、傍晚人少', () => {
  const g = newGame();
  const meeting = peopleAt(g, 'meeting');
  const lunch = peopleAt(g, 'lunch');
  const focus = peopleAt(g, 'focus');
  const training = peopleAt(g, 'training');
  const evening = peopleAt(g, 'evening');
  const meetTrain = p => countAct(p, ['会议室开会', '培训上课', '小会议室碰头']);
  const tea = p => p.filter(x =>
    x.activityName.includes('茶水') || x.activityName === '午休小憩').length;
  const desk = p => countAct(p, ['工位办公', '部门办公']);
  expect(meetTrain(meeting)).toBeGreaterThan(meetTrain(lunch));
  expect(countAct(training, ['培训上课']))
    .toBeGreaterThan(countAct(meeting, ['培训上课']));
  expect(tea(lunch)).toBeGreaterThan(tea(meeting));
  expect(tea(lunch)).toBeGreaterThan(tea(focus));
  expect(desk(focus)).toBeGreaterThan(desk(meeting));
  expect(evening.length).toBeLessThan(meeting.length);
  /* 关键岗位各时段都在：老板、前台、工位有人 */
  for (const p of [meeting, lunch, focus, training]) {
    const acts = p.map(x => x.activityName);
    expect(acts).toContain('老板办公');
    expect(acts).toContain('前台接待');
    expect(acts).toContain('工位办公');
  }
});

test('路被堵死就不走：整排家具隔断时没人穿过去，空总部没人', () => {
  const g = newGame();
  expect(ev(g, "hqDecorPeoplePlan([], hqDecorPlanOf(), 'meeting').length")).toBe(0);
  const walled = ev(g, `(() => {
    const it = [];
    for (let x = 0; x < 28; x++) {
      it.push({ uid: 'w' + x, id: 'hqPlant', x, z: 8, rot: 0 });
    }
    it.push({ uid: 'd', id: 'hqDesk4', x: 2, z: 4, rot: 0 });
    it.push({ uid: 'm', id: 'hqMeetTable', x: 20, z: 1, rot: 0 });
    it.push({ uid: 't', id: 'hqTeaBar', x: 0, z: 14, rot: 0 });
    return hqDecorPeoplePlan(it, hqDecorPlanOf(), 'lunch');
  })()`);
  /* 茶水区在墙南、工位会议在墙北：跨墙的趟次一趟都不走 */
  for (const w of walled.filter(p => p.route)) {
    const zs = w.route.map(pt => pt.z);
    expect(Math.min(...zs) < 0.5 && Math.max(...zs) > 0.5).toBe(false);
  }
  /* 摆法里没有茶水/会议家具时不报错，走动只剩走得通的趟 */
  const sparse = ev(g, `hqDecorPeoplePlan(
    [{ uid: 'd', id: 'hqDesk4', x: 2, z: 4, rot: 0 },
     { uid: 'f', id: 'hqFrontDesk', x: 16, z: 14, rot: 0 }],
    hqDecorPlanOf(), 'arrive')`);
  expect(sparse.length).toBeGreaterThan(0);
  expect(sparse.length).toBeLessThanOrEqual(44);
});

test('默认摆法密度与绿植修正：留走道、绿植减量、工位容量不减', () => {
  const g = newGame();
  const plan = ev(g, 'hqDecorPlanOf()');
  const items = ev(g, 'hqDecorDefaultLayout()');
  const m = ev(g, 'hqDecorMetrics(hqDecorDefaultLayout())');
  expect(ev(g, 'hqDecorValidate(hqDecorDefaultLayout()).ok')).toBe(true);
  expect(m.seats).toBeGreaterThanOrEqual(m.staffNeed);
  expect(m.meetCap).toBeGreaterThanOrEqual(60);
  expect(m.cost).toBeLessThanOrEqual(m.budgetLimit);
  expect(m.flow).toBeGreaterThanOrEqual(93); /* 动线不比修正前差 */
  const catalog = ev(g, 'HQDECOR_CATALOG');
  const byId = {};
  catalog.forEach(c => { byId[c.id] = c; });
  const covered = new Set();
  items.forEach(it => {
    const c = byId[it.id];
    const rot = it.rot === 90 || it.rot === 270;
    const w = rot ? c.d : c.w, d = rot ? c.w : c.d;
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      covered.add((it.x + x) + ',' + (it.z + z));
    }
  });
  /* 工区两条横走道整列空着，人能从工位走到茶水/前台 */
  for (const aisleX of [7, 14]) {
    for (let z = 4; z <= 12; z++) {
      expect(covered.has(aisleX + ',' + z)).toBe(false);
    }
  }
  /* 后排双人工位簇间竖道空着 */
  expect(covered.has('13,1')).toBe(false);
  expect(covered.has('13,2')).toBe(false);
  /* 绿植点缀不压工区：盆栽+绿植墙合计不超过 7 件（原 9 件） */
  const plants = items.filter(it =>
    it.id === 'hqPlant' || it.id === 'hqPlantWall').length;
  expect(plants).toBeLessThanOrEqual(7);
  expect(plants).toBeGreaterThanOrEqual(3);
  /* 档案区打印复印区落得下，前台边不再被盆栽挡住 */
  expect(items.some(it => it.id === 'hqPrinter')).toBe(true);
  expect(plan.cols).toBe(28);
});

test('各档总部默认摆法：合法、工位够坐、动线不塌', () => {
  for (const n of [60, 150, 219]) {
    const g = newGame();
    ev(g, `GAME.state.employees.list = Array.from({length:${n}},` +
      `(_,i)=>({id:i+1,dept:'ops',status:'在职'}))`);
    expect(ev(g, 'hqDecorValidate(hqDecorDefaultLayout()).ok')).toBe(true);
    const m = ev(g, 'hqDecorMetrics(hqDecorDefaultLayout())');
    expect(m.seats).toBeGreaterThanOrEqual(n);
    expect(m.cost).toBeLessThanOrEqual(m.budgetLimit);
    expect(m.flow).toBeGreaterThanOrEqual(88);
    const people = ev(g,
      "hqDecorPeoplePlan(hqDecorDefaultLayout(), hqDecorPlanOf(), 'meeting')");
    expect(people.length).toBeLessThanOrEqual(44);
    expect(people.filter(p => p.route).length).toBeGreaterThanOrEqual(3);
  }
});

test('开局零变化：照默认应用零差额，舒适系数恒 1', () => {
  const g = newGame();
  const cashBefore = ev(g, 'GAME.sel.cash()');
  expect(ev(g, 'hqDecorFactor()')).toBe(1);
  const r = ev(g, 'hqDecorApply(hqDecorDefaultLayout())');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(0);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashBefore);
  expect(ev(g, 'hqDecorFactor()')).toBe(1);
});

test('画面与界面口径：椅子暖灰、工区地面不发绿、时段钮只换人', () => {
  /* 满屋工位椅不再是绿的，品牌墨绿保留在形象墙/前台 */
  expect(HQ_SRC).toContain('mSeat || P.fabricGrey');
  expect(HQ_SRC).toContain("open: 0xd4ab52");
  expect(HQ_SRC).not.toContain('open: 0x2f9e68');
  expect(HQ_SRC).toContain('hqBrandWall');
  /* 时段钮：六档都在，切换走 setPeopleShift，不碰摆法应用 */
  expect(HQ_SRC).toContain('总部这时候');
  expect(HQ_SRC).toContain('data-shift');
  expect(HQ_SRC).toContain('setPeopleShift');
  expect(HQ_SRC).toContain('摆法和价钱都不动');
  /* 人不挡点选：点选只认家具层 */
  expect(HQ_SRC).toContain('ray.intersectObjects(furniture.children, true)');
  /* 减少动态偏好静止、慢了自动降帧、关闭释放人物动作表 */
  expect(HQ_SRC).toContain('prefers-reduced-motion');
  expect(HQ_SRC).toContain('idleMs');
  expect(HQ_SRC).toContain('peopleAnim = [];');
  /* 界面文案只写总部里发生的事 */
  const uiText = HQ_SRC.slice(HQ_SRC.indexOf('界面：全屏摆总部'));
  expect(uiText).not.toMatch(/状态机|决策引擎|模型口径|工作台皮肤|渲染引擎|寻路算法/);
});

test('指挥大屏区：家具库有大屏，默认进会议室，有人盯屏调度', () => {
  const g = newGame();
  const catalog = ev(g, 'HQDECOR_CATALOG');
  const cmd = catalog.find(c => c.id === 'hqCommandScreen');
  expect(cmd).toBeTruthy();
  expect(cmd.cat).toBe('meet');
  expect(cmd.price).toBeGreaterThan(0);
  expect(cmd.w).toBe(4);
  const items = ev(g, 'hqDecorDefaultLayout()');
  expect(items.some(it => it.id === 'hqCommandScreen')).toBe(true);
  expect(ev(g, 'hqDecorValidate(hqDecorDefaultLayout()).ok')).toBe(true);
  const people = peopleAt(g, 'meeting');
  expect(people.map(p => p.activityName)).toContain('盯着大屏调度');
  expect(people.length).toBeLessThanOrEqual(44);
});

test('总部运营读数读真账：员工/编制/效率/预算/门店/加成', () => {
  const g = newGame();
  const ops = ev(g, 'hqDecorOpsSummary()');
  expect(ops.staff).toBe(219);
  expect(ops.staffCap).toBe(219);
  expect(ops.fillRate).toBe(1);
  expect(ops.effAvg).toBeGreaterThanOrEqual(50);
  expect(ops.effAvg).toBeLessThanOrEqual(100);
  expect(ops.budgetMonthlyWan).toBe(
    ev(g, 'DEPTS.reduce((n,d)=>n+d.budget,0)'));
  expect(ops.stores).toBe(68);
  expect(ops.storesGz).toBe(8);
  expect(ops.factor).toBe(1); /* 没应用过装修，加成恒 0 */
  expect(ops.bonusPct).toBe(0);
  expect(ops.depts.length).toBe(14);
  for (const d of ops.depts) {
    expect(d.name.length).toBeGreaterThan(1);
    expect(d.onDuty).toBeGreaterThan(0);
    expect(d.cap).toBeGreaterThan(0);
    expect(d.eff).toBeGreaterThanOrEqual(50);
    expect(d.level).toBeGreaterThanOrEqual(1);
    expect(d.level).toBeLessThanOrEqual(4);
  }
  /* 等级按真实效率分档 */
  expect(ev(g, 'hqDecorDeptLevel(96)')).toBe(4);
  expect(ev(g, 'hqDecorDeptLevel(92)')).toBe(3);
  expect(ev(g, 'hqDecorDeptLevel(88)')).toBe(2);
  expect(ev(g, 'hqDecorDeptLevel(70)')).toBe(1);
});

test('参考图一档落地：幕墙城市景/木格栅/部门面板/底部数据条', () => {
  expect(HQ_SRC).toContain('玻璃幕墙');
  expect(HQ_SRC).toContain('curtain(');
  expect(HQ_SRC).toContain('窗外城市');
  expect(HQ_SRC).toContain('楼板立面');
  expect(HQ_SRC).toContain('木格栅隔断');
  expect(HQ_SRC).toContain('总部部门与人员');
  expect(HQ_SRC).toContain('hq3Depts');
  expect(HQ_SRC).toContain('总部员工总数');
  expect(HQ_SRC).toContain('总部运营效率');
  expect(HQ_SRC).toContain('日常运转成本');
  expect(HQ_SRC).toContain('覆盖门店');
  expect(HQ_SRC).toContain('总部办公加成');
  expect(HQ_SRC).toContain('hqDecorOpsSummary()');
});
