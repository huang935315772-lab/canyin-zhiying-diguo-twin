/* v3.14 公司总部 3D 向参考图靠一档（B 组）：右侧部门卡每
 * 张带一张照当下样子画的工区小图（工位随编制、坐着的人
 * 随在岗、墙上柱子随效率），暂存封顶、关掉整层释放、不
 * 进存档；指挥大屏单独成区——数据墙读真账、屏前三席调
 * 度同事坐着盯屏，会议桌退到区后，造价工位动线不变；
 * 幕墙反光、三层楼群、天空街道、地板木纹、柔和阴影，
 * 画不动先降清晰度再降帧。开局零变化、只读不扣钱。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HQ_JS = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
const REF_SRC = HQ_JS.slice(HQ_JS.indexOf('总部向参考图靠'),
  HQ_JS.indexOf('function secHQ'));
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');
const HQ3D_SRC = DECOR_SRC.slice(DECOR_SRC.indexOf('公司总部 3D 自由装修'));

/* 能画的假画布：记下每一次落笔的颜色，小图内容不同
 * 导出的串就不同，够验「照当下样子画」。 */
function fakeCanvasDoc() {
  return {
    hidden: false,
    getElementById: () => null,
    createElement: () => {
      const styles = [];
      const ctx = {
        createLinearGradient: () => ({ addColorStop() {} }),
        fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
        moveTo() {}, lineTo() {}, arc() {}, ellipse() {},
        fill() {}, stroke() {}, setLineDash() {},
        bezierCurveTo() {}, measureText: () => ({ width: 10 }),
        fillText() {},
      };
      Object.defineProperty(ctx, 'fillStyle', {
        get: () => styles[styles.length - 1],
        set: v => styles.push(String(v)),
      });
      return {
        width: 0, height: 0,
        getContext: () => ctx,
        toDataURL: () => {
          let h = 0;
          const s = styles.join('|');
          for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
          return 'data:image/png;base64,' + h.toString(36) + '_' + styles.length;
        },
      };
    },
  };
}
function newGame(withCanvas) {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  if (withCanvas) put(g, 'document', fakeCanvasDoc());
  return g;
}

test('部门卡小图：14 张都画得出，照在岗与部门样子走', () => {
  const g = newGame(true);
  const panel = ev(g, 'hqRefPanelHTML()');
  expect((panel.match(/<img /g) || []).length).toBe(14);
  expect(panel).toContain('data:image/png');
  expect(panel).toContain('的工区');
  for (const name of ev(g, 'DEPTS.map(d=>d.name)')) {
    expect(panel).toContain(name);
  }
  /* 同一个中心同一副样子，每次画出来一样 */
  const a = ev(g, "hqDeptThumb(hqRefSummary().depts[1])");
  const b = ev(g, "hqDeptThumb(hqRefSummary().depts[1])");
  expect(a).toBe(b);
  expect(a.startsWith('data:image/')).toBe(true);
  /* 在岗人数变了，工区里坐着的人跟着变，小图不一样 */
  const full = ev(g, "hqDeptThumb({id:'ops',name:'运营管理中心',onDuty:46,cap:46,eff:92,level:3})");
  const empty = ev(g, "hqDeptThumb({id:'ops',name:'运营管理中心',onDuty:0,cap:46,eff:92,level:3})");
  expect(full).not.toBe(empty);
  /* 不同中心颜色与楼群不一样 */
  const other = ev(g, "hqDeptThumb({id:'fin',name:'财务管理中心',onDuty:14,cap:14,eff:95,level:4})");
  expect(other).not.toBe(full);
});

test('小图暂存封顶、放掉重画，不进存档', () => {
  const g = newGame(true);
  ev(g, `for (let i = 0; i < 60; i++) {
    hqDeptThumb({ id: 'd' + i, name: '中心' + i, onDuty: i, cap: 40, eff: 90, level: 2 });
  }`);
  expect(ev(g, 'hqDeptThumbCacheSize()')).toBeLessThanOrEqual(
    ev(g, 'HQ_DEPT_THUMB_CAP'));
  expect(ev(g, 'HQ_DEPT_THUMB_CAP')).toBe(28);
  ev(g, 'hqDeptThumbClear()');
  expect(ev(g, 'hqDeptThumbCacheSize()')).toBe(0);
  expect(ev(g, "hqDeptThumb({id:'ops',name:'运营',onDuty:9,cap:10,eff:90,level:2})"))
    .toContain('data:image/');
  expect(ev(g, 'hqDeptThumbCacheSize()')).toBe(1);
  /* 小图只在眼前，不落进游戏状态 */
  expect(JSON.stringify(ev(g, 'GAME.state'))).not.toContain('data:image');
  expect(ev(g, 'GAME.state.hqDecor')).toBeUndefined();
});

test('没有画布也不抛错：小图回空，卡片用颜色顶上', () => {
  const g = newGame(false); /* 桩画布没有画笔 */
  expect(ev(g, "hqDeptThumb({id:'ops',name:'运营',onDuty:9,cap:10,eff:90,level:2})"))
    .toBe('');
  expect(ev(g, 'hqDeptThumb(null)')).toBe('');
  expect(ev(g, 'hqDeptThumbCacheSize()')).toBe(0); /* 画失败不占暂存 */
  const panel = ev(g, 'hqRefPanelHTML()');
  expect(panel).not.toContain('<img ');
  expect(panel).toContain('总部部门与人员');
  for (const name of ev(g, 'DEPTS.map(d=>d.name)')) {
    expect(panel).toContain(name);
  }
  expect(() => ev(g, 'hqDeptThumbClear(); hqCommandZoneSummary()')).not.toThrow();
});

test('指挥大屏区读数同源：门店效率待审批现金都是真账', () => {
  const g = newGame(true);
  const s = ev(g, 'hqRefSummary()');
  const z = ev(g, 'hqCommandZoneSummary()');
  expect(z.stores).toBe(s.stores);
  expect(z.storesGz).toBe(s.storesGz);
  expect(z.effAvg).toBe(s.effAvg);
  expect(z.pending).toBe(s.pending);
  expect(z.cash).toBe(ev(g, 'GAME.sel.cash()'));
  expect(z.staff).toBe(s.staff);
  expect(z.seats).toBe(3);
  expect(z.bars.length).toBe(14);
  expect(z.watch.length).toBe(3);
  expect(z.watch[0].eff).toBeLessThanOrEqual(z.watch[1].eff);
  expect(z.watch[1].eff).toBeLessThanOrEqual(z.watch[2].eff);
  expect(z.watch[0].eff).toBe(Math.min(...s.depts.map(d => d.eff)));
  /* 账变了屏上跟着变，不是写死的 */
  ev(g, 'GAME.state.stores.total = 73');
  ev(g, "APPR = [{status:'待审批'},{status:'待审批'},{status:'待审批'}]");
  const z2 = ev(g, 'hqCommandZoneSummary()');
  expect(z2.stores).toBe(73);
  expect(z2.pending).toBe(3);
});

test('指挥大屏单独成区：屏在区里、会议桌在区后、三席盯屏', () => {
  const g = newGame(true);
  const plan = ev(g, 'hqDecorPlanOf()');
  const cmd = plan.zones.find(z => z.id === 'command');
  const meet = plan.zones.find(z => z.id === 'meeting');
  expect(cmd.name).toBe('指挥大屏区');
  expect(meet.name).toBe('会议室');
  expect(cmd.z + cmd.d).toBe(meet.z); /* 两区前后分开，不重叠 */
  const items = ev(g, 'hqDecorDefaultLayout()');
  const screen = items.find(it => it.id === 'hqCommandScreen');
  const table = items.find(it => it.id === 'hqMeetTable');
  expect(screen.x).toBeGreaterThanOrEqual(cmd.x);
  expect(screen.z).toBeGreaterThanOrEqual(cmd.z);
  expect(screen.z).toBeLessThan(cmd.z + cmd.d);
  expect(table.z).toBeGreaterThanOrEqual(meet.z);
  expect(ev(g, 'hqDecorValidate(hqDecorDefaultLayout()).ok')).toBe(true);
  for (const shift of ['arrive', 'meeting', 'lunch', 'focus', 'training', 'evening']) {
    const people = ev(g,
      `hqDecorPeoplePlan(hqDecorDefaultLayout(), hqDecorPlanOf(), '${shift}')`);
    expect(people.length).toBeLessThanOrEqual(44); /* 人数封顶不变 */
    const dispatch = people.filter(p => p.zone === 'command');
    expect(dispatch.length).toBeGreaterThanOrEqual(3);
    const seated = dispatch.filter(p => p.pose === 'sit' &&
      p.activityName === '盯着大屏调度');
    expect(seated.length).toBe(3);
  }
});

test('开局零变化：造价工位动线不变，照开局应用不花钱', () => {
  const g = newGame(true);
  const m = ev(g, 'hqDecorMetrics(hqDecorDefaultLayout())');
  expect(m.cost).toBe(1214000);
  expect(m.seats).toBe(219);
  expect(m.meetCap).toBe(60);
  expect(m.flow).toBeGreaterThanOrEqual(93);
  expect(m.budgetLimit).toBe(1310000); /* 预算封顶只降不升，没抬 */
  const cashBefore = ev(g, 'GAME.sel.cash()');
  ev(g, 'hqRefPanelHTML(); hqCommandZoneSummary();' +
    'hqDecorPeoplePlan(hqDecorDefaultLayout())');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashBefore);
  expect(ev(g, 'hqDecorFactor()')).toBe(1);
  expect(ev(g, 'hqRefSummary().bonusPct')).toBe(0);
  expect(ev(g, 'GAME.state.hqDecor')).toBeUndefined();
  const r = ev(g, 'hqDecorApply(hqDecorDefaultLayout())');
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(0);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashBefore);
});

test('指挥大屏浮卡是数据墙：效率柱与盯紧的中心都在', () => {
  const g = newGame(false);
  const stage = {
    children: [], style: {},
    appendChild(c) { stage.children.push(c); c.parentNode = stage; },
    querySelector: sel => (sel === '#hqRefScreen'
      ? stage.children.find(c => c.id === 'hqRefScreen') || null : null),
  };
  const root = {
    style: {}, children: [],
    querySelector: sel => (sel === '#hq3Stage' ? stage : null),
    appendChild() {},
  };
  let alive = true;
  put(g, 'document', {
    hidden: false,
    getElementById: id => (id === 'hqDecorRoot' && alive ? root : null),
    createElement: () => {
      const card = {
        id: '', style: {}, _html: '', parentNode: null, isConnected: true,
        _btn: { _fn: null, addEventListener(n, fn) { this._fn = fn; } },
        querySelector: () => card._btn,
      };
      Object.defineProperty(card, 'innerHTML', {
        get: () => card._html, set: v => { card._html = String(v); },
      });
      return card;
    },
  });
  let tick = null, cleared = 0;
  put(g, 'setInterval', fn => { tick = fn; return 9; });
  put(g, 'clearInterval', () => { cleared += 1; });
  expect(ev(g, 'hqRefMountOverlay()')).toBe(true);
  const card = stage.children[0];
  expect(card.innerHTML).toContain('指挥大屏');
  expect(card.innerHTML).toContain('各中心办事效率');
  expect(card.innerHTML).toContain('调度席位');
  expect(card.innerHTML).toContain('这会儿盯紧的中心');
  const watchName = ev(g, 'hqCommandZoneSummary().watch[0].name');
  expect(card.innerHTML).toContain(watchName);
  expect(card.innerHTML).toContain('覆盖门店');
  expect(card.innerHTML).toContain('待审批');
  /* 收起再展开，关掉整层停表 */
  card._btn._fn();
  expect(card.innerHTML).not.toContain('各中心办事效率');
  card._btn._fn();
  expect(card.innerHTML).toContain('各中心办事效率');
  alive = false;
  tick();
  expect(cleared).toBeGreaterThanOrEqual(1);
  expect(ev(g, '_hqRefOverlayTimer')).toBeNull();
});

test('画面质感一档都在，且不贴实景图、关闭释放', () => {
  for (const mark of ['斜射在玻璃上的天光反光带', '三层楼群',
    '_hqSkyTexture', '_hqStreetTexture', '_hqFloorTexture',
    '屋顶水箱与天线', 'PCFSoftShadowMap', 'pixelNow',
    '只降不升', '指挥大屏区单独成区', '两侧斜翼小屏',
    'hqDeptThumbClear', '_hqThumbCache = Object.create(null)',
    'prefers-reduced-motion', 'idleMs']) {
    expect(HQ3D_SRC).toContain(mark);
  }
  expect(HQ3D_SRC).not.toMatch(/hq-3d-standard|reference\//);
  expect(REF_SRC).not.toMatch(/hq-3d-standard|reference\//);
  /* 数据墙屏面读真账，不是写死的示意数 */
  expect(HQ3D_SRC).toContain('hqCommandZoneSummary');
  expect(HQ3D_SRC).toContain('覆盖 ');
});

test('界面文案只写总部里的事', () => {
  const g = newGame(true);
  const html = ev(g, 'hqRefPanelHTML()');
  expect(html).not.toMatch(/状态机|决策引擎|模型口径|工作台皮肤|渲染引擎|寻路算法|第\d+天/);
  expect(REF_SRC).not.toMatch(/状态机|决策引擎|模型口径|工作台皮肤|第\d+天/);
  const zoneNames = ev(g, 'hqDecorPlanOf().zones.map(z=>z.name).join(" ")');
  expect(zoneNames).toContain('指挥大屏区');
  expect(zoneNames).not.toMatch(/第\d+天/);
});
