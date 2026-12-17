/* twin v3.47 A组 · 总部楼层空间切换（storeops/decor3d.js）：
 * 大堂（前台/电梯厅/等候沙发绿植/招牌字）、董事长办公室
 * （大办公桌/会客区/落地窗/书架/品牌墙）、会议室（长桌围椅/
 * 大屏）独立空间，现有整层办公区保留为办公层且默认进来
 * 零变化。样子照总部人数、楼面、装修档次与办公层会议桌
 * 派生，账缺明说暂缺不编；Esc 子空间回大堂、大堂回办公层、
 * 办公层才关界面；楼层只记当次打开不进存档，家具库只在
 * 办公层出现。纯呈现不另造账、不扣钱。文案只写总部里的事。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  return g;
}
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const planOf = (staffNeed, cols, rows) => ({
  isHqPlan: true, cols, rows, area: cols * rows * 3,
  tierName: staffNeed <= 100 ? '紧凑总部' : staffNeed <= 170 ? '标准总部'
    : staffNeed <= 270 ? '宽敞总部' : '集团总部',
  staffNeed, staffSource: '花名册', budgetLimit: 1000000, byDept: {},
});
const lobbyOf = (g, opts) => {
  put(g, '__opts', opts);
  return json(g, 'hqLobbyOf(__opts)');
};

test('大堂样子派生：前台招牌字、电梯厅三部梯、等候沙发绿植吊灯', () => {
  const g = newGame();
  const spec = lobbyOf(g, {
    plan: planOf(150, 24, 15), items: [], appliedCost: 800000,
    shift: 'arrive',
  });
  expect(spec.signText).toBe('行无疆餐饮管理有限公司');
  expect(spec.lobby.signText).toBe('行无疆餐饮管理有限公司');
  expect(spec.lobby.ceilingH).toBeGreaterThan(4.5);   // 挑高
  expect(spec.lobby.frontDesk.x).toBe(0);             // 前台正对大门
  expect(spec.lobby.frontDesk.z).toBeLessThan(0);
  expect(spec.lobby.elevatorCount).toBe(3);
  expect(spec.lobby.elevators.map(e => e.label))
    .toEqual(['1号梯', '2号梯', '3号梯']);
  for (const el of spec.lobby.elevators) {
    expect(el.x).toBeGreaterThan(9);                  // 电梯厅在侧边
    expect(Math.abs(el.z)).toBeLessThan(7.5);
  }
  expect(spec.lobby.sofaCount).toBe(3);
  expect(spec.lobby.sofas.length).toBe(3);
  expect(spec.lobby.plantCount).toBe(8);              // 装修气派绿植多
  expect(spec.lobby.pendants).toBe(3);
  expect(spec.lobby.receptionists).toBe(2);
  expect(spec.lobby.walkers.length).toBe(5);          // 上班到岗最忙
  expect(spec.staff).toBe(150);
  expect(spec.tierName).toBe('标准总部');
  expect(spec.area).toBe(1080);
  expect(spec.decorGrade).toBe('气派');
  expect(spec.missing).toEqual([]);
  expect(spec.desc).toContain('行无疆餐饮管理有限公司');
  expect(spec.desc).toContain('电梯厅三部电梯');
  expect(spec.desc).toContain('总部在册 150 人');
  /* 人越多等候沙发越多，傍晚大堂走动的人最少 */
  const small = lobbyOf(g, { plan: planOf(60, 20, 13), items: [],
    appliedCost: 100000, shift: 'evening' });
  expect(small.lobby.sofaCount).toBe(2);
  expect(small.lobby.walkers.length).toBe(2);
  expect(small.decorGrade).toBe('简洁大方');
  const big = lobbyOf(g, { plan: planOf(320, 32, 19), items: [],
    appliedCost: 500000, shift: 'lunch' });
  expect(big.lobby.sofaCount).toBe(4);
  expect(big.lobby.pendants).toBe(5);
  expect(big.decorGrade).toBe('讲究');
});

test('董事长办公室与会议室：大桌会客落地窗，座椅照会议桌现账对', () => {
  const g = newGame();
  const items = [
    { uid: 1, id: 'hqMeetTable', x: 15, z: 2, rot: 0 },
    { uid: 2, id: 'hqMeetSmall', x: 15, z: 5, rot: 0 },
    { uid: 3, id: 'hqCommandScreen', x: 15, z: 0, rot: 0 },
    { uid: 4, id: 'hqDesk4', x: 2, z: 6, rot: 0 },
    null, { uid: 5, id: 'nope', x: 0, z: 0, rot: 0 },
  ];
  const spec = lobbyOf(g, { plan: planOf(150, 24, 15), items,
    appliedCost: 600000, shift: 'meeting' });
  expect(spec.chairman.desk.w).toBeGreaterThan(3);
  expect(spec.chairman.desk.z).toBeLessThan(0);
  expect(spec.chairman.guestSofas.length).toBe(2);
  expect(spec.chairman.bookshelves.length).toBe(2);
  expect(spec.chairman.brandWall.z).toBeLessThan(-6);
  expect(spec.chairman.windowWall).toBe('left');
  expect(spec.chairman.people).toBe(2);
  /* 十人桌加六人桌，会议室就围十六把椅 */
  expect(spec.meeting.chairs).toBe(16);
  expect(spec.meeting.chairsSource).toContain('会议桌');
  expect(spec.meeting.seatSpots.length).toBe(16);
  expect(spec.meeting.screen.fromOffice).toBe(true);
  expect(spec.meeting.screen.z).toBeLessThan(-6);
  expect(spec.meeting.people).toBe(8);   // 上午例会围桌的人多
  expect(spec.desc).toContain('长桌围 16 把椅');
  /* 没摆会议桌就按总部人数派生，人多桌长椅多 */
  const noTable = lobbyOf(g, { plan: planOf(240, 28, 17), items: [],
    appliedCost: 600000 });
  expect(noTable.meeting.chairs).toBe(14);
  expect(noTable.meeting.chairsSource).toContain('照来开会的人数围的');
  expect(noTable.meeting.table.len)
    .toBeGreaterThan(lobbyOf(g, { plan: planOf(60, 20, 13), items: [],
      appliedCost: 1 }).meeting.table.len);
  /* 座椅封顶，摆再多会议桌也不把会议室挤爆 */
  const many = Array.from({ length: 9 }, (_, i) =>
    ({ uid: i, id: 'hqMeetTable', x: 0, z: 0, rot: 0 }));
  expect(lobbyOf(g, { plan: planOf(150, 24, 15), items: many,
    appliedCost: 1 }).meeting.chairs).toBe(18);
});

test('账缺明说暂缺：人数楼面装修档次读不到不编，样子先摆着看', () => {
  const g = newGame();
  const spec = lobbyOf(g, {});
  expect(spec.staff).toBeNull();
  expect(spec.staffKnown).toBe(false);
  expect(spec.decorGrade).toBeNull();
  expect(spec.decorKnown).toBe(false);
  expect(spec.floorKnown).toBe(false);
  expect(spec.missing).toContain('总部人数暂缺');
  expect(spec.missing).toContain('总部楼面暂缺');
  expect(spec.missing).toContain('装修档次暂缺');
  expect(spec.desc).toContain('暂缺');
  expect(spec.desc).not.toContain('总部在册');
  expect(spec.meeting.chairs).toBe(12);
  expect(spec.meeting.chairsSource).toContain('暂缺');
  expect(spec.cols).toBe(24);            // 先按标准楼面摆着看
  expect(spec.lobby.elevatorCount).toBe(3);
  /* 坏账同样暂缺，不把字符串人数当真数 */
  const bad = lobbyOf(g, { plan: { cols: '宽', rows: -3, staffNeed: '多',
    budgetLimit: '贵' }, items: '一堆', appliedCost: '很多' });
  expect(bad.staff).toBeNull();
  expect(bad.decorGrade).toBeNull();
  expect(bad.missing.length).toBe(3);
  /* 只缺一样就只说一样，其余照真账 */
  const part = lobbyOf(g, { plan: planOf(150, 24, 15), items: [] });
  expect(part.missing).toEqual(['装修档次暂缺']);
  expect(part.staff).toBe(150);
  /* 不传参读总部当下的账，人数与招牌都在 */
  const now = json(g, 'hqLobbyOf()');
  expect(now.signText).toBe('行无疆餐饮管理有限公司');
  expect(now.staffKnown).toBe(true);
  expect(now.staff).toBeGreaterThan(0);
});

test('楼层切换：默认办公层，Esc 子空间回大堂、大堂回办公层、再按才关', () => {
  const g = newGame();
  const next = (cur, act) => {
    put(g, '__cur', cur); put(g, '__act', act);
    return json(g, 'hqFloorNext(__cur, __act)');
  };
  expect(ev(g, 'hqFloorOf(undefined)')).toBe('office');
  expect(ev(g, 'hqFloorOf("lobby")')).toBe('lobby');
  expect(ev(g, 'hqFloorOf("董事长办公室")')).toBe('office');
  expect(next('office', 'lobby')).toEqual({ floor: 'lobby', close: false });
  expect(next('lobby', 'chairman'))
    .toEqual({ floor: 'chairman', close: false });
  expect(next('chairman', 'meeting'))
    .toEqual({ floor: 'meeting', close: false });
  expect(next('meeting', 'office')).toEqual({ floor: 'office', close: false });
  expect(next('chairman', 'escape')).toEqual({ floor: 'lobby', close: false });
  expect(next('meeting', 'escape')).toEqual({ floor: 'lobby', close: false });
  expect(next('lobby', 'escape')).toEqual({ floor: 'office', close: false });
  expect(next('office', 'escape')).toEqual({ floor: 'office', close: true });
  expect(next(undefined, 'escape').close).toBe(true);
  expect(next('lobby', 'nope')).toEqual({ floor: 'lobby', close: false });
  const spaces = json(g, 'HQ_FLOOR_SPACES');
  expect(spaces.map(s => s.id))
    .toEqual(['lobby', 'office', 'chairman', 'meeting']);
  expect(spaces.map(s => s.name))
    .toEqual(['大堂', '办公层', '董事长办公室', '会议室']);
});

test('镜头预设位：办公层与从前一字不改，其它空间站位各就各位', () => {
  const g = newGame();
  put(g, '__plan', planOf(150, 24, 15));
  const cam = (space) => {
    put(g, '__space', space);
    return json(g, 'hqFloorCamOf(__space, __plan)');
  };
  expect(cam('office')).toEqual(
    { theta: 0.55, phi: 0.9, radius: 22.08, tx: 0, tz: 0.5 });
  expect(cam('nope')).toEqual(cam('office'));
  expect(cam(undefined)).toEqual(cam('office'));
  for (const id of ['lobby', 'chairman', 'meeting']) {
    const c = cam(id);
    expect(c.radius).toBeLessThan(22.08);
    expect(c.radius).toBeGreaterThan(12);
    expect(c.phi).toBeGreaterThan(0.9);
    expect(c.phi).toBeLessThanOrEqual(1.35);
  }
  expect(cam('chairman').radius).toBeLessThan(cam('lobby').radius);
});

test('空间里的人：大堂接待等候走动，会议室围桌，办公层不在此列', () => {
  const g = newGame();
  put(g, '__opts', { plan: planOf(150, 24, 15), items: [],
    appliedCost: 600000, shift: 'arrive' });
  const people = (space) => {
    put(g, '__space', space);
    return json(g, 'hqFloorPeopleOf(__space, hqLobbyOf(__opts))');
  };
  const lobby = people('lobby');
  expect(lobby.filter(p => p.activityName === '前台接待').length).toBe(2);
  expect(lobby.filter(p => p.activityName === '等候引领').length)
    .toBeGreaterThan(0);
  const walkers = lobby.filter(p => p.route);
  expect(walkers.length).toBe(5);
  for (const w of walkers) {
    expect(w.route.length).toBe(3);
    for (const pt of w.route) {
      expect(Math.abs(pt.x)).toBeLessThanOrEqual(12);
      expect(Math.abs(pt.z)).toBeLessThanOrEqual(7.5);
    }
    /* 路线从大门进、往电梯厅去 */
    expect(w.route[0].z).toBeGreaterThan(5);
    expect(w.route[2].x).toBeGreaterThan(8);
  }
  expect(people('chairman').length).toBe(2);
  expect(people('office')).toEqual([]);
  put(g, '__opts', { plan: planOf(150, 24, 15), items: [],
    appliedCost: 600000, shift: 'meeting' });
  const meeting = people('meeting');
  expect(meeting.length).toBe(8);
  expect(meeting.every(p => p.pose === 'sit')).toBe(true);
});

test('纯呈现零变化：派生不改传入对象、不扣钱、办公层指标逐位不变', () => {
  const g = newGame();
  const opts = { plan: planOf(150, 24, 15),
    items: [{ uid: 1, id: 'hqMeetTable', x: 15, z: 2, rot: 0 }],
    appliedCost: 600000, shift: 'arrive' };
  const optsBefore = JSON.stringify(opts);
  put(g, '__opts', opts);
  const before = ev(g, `JSON.stringify({
    cash: GAME.sel.cash(),
    factor: hqDecorFactor(),
    metrics: hqDecorMetrics(hqDecorDefaultLayout(hqDecorPlanOf()),
      hqDecorPlanOf()),
    saved: GAME.state.hqDecor || null,
  })`);
  ev(g, `for (var i = 0; i < 20; i++) {
    var spec = hqLobbyOf(__opts);
    hqFloorNext('chairman', 'escape');
    hqFloorCamOf('lobby', __opts.plan);
    hqFloorPeopleOf('lobby', spec);
    hqFloorPeopleOf('meeting', spec);
  }`);
  const after = ev(g, `JSON.stringify({
    cash: GAME.sel.cash(),
    factor: hqDecorFactor(),
    metrics: hqDecorMetrics(hqDecorDefaultLayout(hqDecorPlanOf()),
      hqDecorPlanOf()),
    saved: GAME.state.hqDecor || null,
  })`);
  expect(after).toBe(before);
  expect(JSON.stringify(opts)).toBe(optsBefore);
});

test('三间屋子摆得出来：电梯门、沙发、大桌、长桌围椅与大屏都在', () => {
  const g = newGame();
  put(g, '__THREE', THREE);
  put(g, '__opts', { plan: planOf(150, 24, 15),
    items: [{ uid: 1, id: 'hqMeetTable', x: 15, z: 2, rot: 0 }],
    appliedCost: 800000, shift: 'arrive' });
  const built = ev(g, `(() => {
    var spec = hqLobbyOf(__opts);
    var out = {};
    ['lobby', 'chairman', 'meeting'].forEach(function (id) {
      var grp = _hqBuildFloorSpace(__THREE, id, spec);
      var meshes = 0, names = [];
      grp.traverse(function (n) {
        if (n.isMesh) meshes += 1;
        if (n.name) names.push(n.name);
      });
      out[id] = { meshes: meshes, names: names, root: grp.name };
    });
    out.office = _hqBuildFloorSpace(__THREE, 'office', spec);
    return JSON.stringify(out);
  })()`);
  const r = JSON.parse(built);
  expect(r.office).toBeNull();   // 办公层照旧整层办公区，不另搭
  expect(r.lobby.root).toBe('hq_floor_lobby');
  expect(r.lobby.meshes).toBeGreaterThan(120);
  expect(r.lobby.names.filter(n => n === 'hq_lobby_elevator').length).toBe(3);
  expect(r.lobby.names.filter(n => n === 'hq_lobby_sofa').length).toBe(3);
  expect(r.lobby.names).toContain('hq_lobby_frontdesk');
  expect(r.lobby.names).toContain('hq_floor_curtain');
  expect(r.lobby.names.filter(n => n === 'hq_floor_pendant').length).toBe(3);
  expect(r.chairman.root).toBe('hq_floor_chairman');
  expect(r.chairman.meshes).toBeGreaterThan(100);
  expect(r.chairman.names).toContain('hq_chairman_desk');
  expect(r.chairman.names).toContain('hq_chairman_brandwall');
  expect(r.chairman.names.filter(n => n === 'hq_chairman_bookshelf').length)
    .toBe(2);
  expect(r.chairman.names.filter(n => n === 'hq_chairman_sofa').length).toBe(2);
  expect(r.meeting.root).toBe('hq_floor_meeting');
  expect(r.meeting.meshes).toBeGreaterThan(100);
  expect(r.meeting.names).toContain('hq_meeting_table');
  expect(r.meeting.names).toContain('hq_meeting_screen');
  /* 十人会议桌现账：长桌围十把椅加两头主位 */
  expect(r.meeting.names.filter(n => n === 'hq_meeting_chair').length).toBe(12);
});

test('界面接线：顶栏四钮触控够大、默认办公层、家具库只在办公层', () => {
  expect(DECOR_SRC).toContain('data-floor="');
  expect(DECOR_SRC).toContain("name: '大堂'");
  expect(DECOR_SRC).toContain("name: '办公层'");
  expect(DECOR_SRC).toContain("name: '董事长办公室'");
  expect(DECOR_SRC).toContain("name: '会议室'");
  expect(DECOR_SRC).toContain('.hq3-floor{min-height:44px;min-width:44px');
  expect(DECOR_SRC).toContain("floor: 'office'");
  expect(DECOR_SRC).toContain('function setFloorUI(next)');
  expect(DECOR_SRC).toContain("hqFloorNext(S.floor, 'escape')");
  expect(DECOR_SRC).toContain('id="hq3FloorInfo"');
  expect(DECOR_SRC).toContain("$('hq3Cards').style.display = office ? '' : 'none'");
  expect(DECOR_SRC).toContain("$('hq3Tabs').style.display = office ? '' : 'none'");
  expect(DECOR_SRC).toContain('setFloor: function (next)');
  expect(DECOR_SRC).toContain('floorOf: function ()');
  expect(DECOR_SRC).toContain('room.visible = office');
  expect(DECOR_SRC).toContain('furniture.visible = office');
  /* 非办公层点地面不摆家具、点家具卡不挑家具 */
  expect(DECOR_SRC).toContain("if (hqFloorOf(S.floor) !== 'office') return;");
  /* 楼层层新文案逐段查：只写总部里世界的事 */
  const start = DECOR_SRC.indexOf('总部楼层空间层');
  const end = DECOR_SRC.indexOf('function _hqBuildScene');
  const section = DECOR_SRC.slice(start, end);
  const arch = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|渲染|组件|引擎|算法|系数|因子|模块|接口|数据库|缓存/;
  const strings = section.match(/'[^'\n]*[\u4e00-\u9fa5][^'\n]*'/g) || [];
  expect(strings.length).toBeGreaterThan(20);
  for (const s of strings) expect(s, s).not.toMatch(arch);
  const g = newGame();
  expect(lobbyOf(g, {}).desc).not.toMatch(arch);
});
