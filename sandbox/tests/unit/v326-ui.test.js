/* v3.26 界面组 C：街坊灯火（pop-ui.js）。
 * 四个时段看街坊去向：时段判定、去向占比合计一百、周末与
 * 雨天挪人、只读零变化、选中不只靠颜色、文案无实现词。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'pop-ui.js'), 'utf8');
const ARCH_WORDS = /LOD|模拟层|状态机|决策引擎|规则引擎|模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|实例池/;
/* 第 214 天 = 2026年12月3日周四；第 6 天 = 2026年5月9日周六 */
const THU = 214, SAT = 6;

function baseState(day, min) {
  return {
    time: { day, min },
    money: { cash: 265700 },
    stores: { total: 4, list: [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', revenue: 12000 },
      { id: 2, name: '行无疆·广州2店', city: '广州', status: '营业中', revenue: 6000 },
      { id: 3, name: '行无疆·上海1店', city: '上海', status: '营业中', revenue: 99999 },
      { id: 4, name: '行无疆·广州3店', city: '广州', status: '停业整顿', revenue: 88888 },
    ] },
  };
}
function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', textContent: '', innerHTML: '',
    children: [], parentNode: null, handlers: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); return c; },
    addEventListener(type, fn) { el.handlers[type] = fn; },
    querySelector(sel) {
      return el.children.find(c => sel === '#' + c.id) || null;
    },
  };
  return el;
}
function load(state, dyn) {
  const head = fakeEl('head');
  const document = {
    head, createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id) || null,
  };
  const ctx = { console, document };
  if (state) {
    ctx.GAME = { state, sel: { currentCity: () => '广州' } };
  }
  if (dyn) ctx.DynCity = dyn;
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'pop-ui.js' });
  return { ctx, head };
}
const ev = (g, code) => runInContext(code, g.ctx);
function dynStub(weather) {
  const calls = [];
  return {
    calls,
    pedLevel(o) { calls.push({ ...o }); return o.hour === 12 ? 0.9 : 0.5; },
    wxOfDay(day, opts) { return { weather, name: weather === 'rain' ? '小雨' : '晴', city: opts.city }; },
    festivalOf() { return null; },
  };
}

test('文件头标记与时段判定：四个时段边界与坏时辰', () => {
  expect(SRC.startsWith('/* ================= 街坊灯火（sandbox/pop-ui.js）v3.26 ================= */')).toBe(true);
  const g = load(null, null);
  const slotOf = h => ev(g, `popStreetSlotOf(${h})`);
  expect(slotOf(5)).toBe('morning');
  expect(slotOf(9.9)).toBe('morning');
  expect(slotOf(10)).toBe('lunch');
  expect(slotOf(14.9)).toBe('lunch');
  expect(slotOf(15)).toBe('evening');
  expect(slotOf(20.9)).toBe('evening');
  expect(slotOf(21)).toBe('night');
  expect(slotOf(0)).toBe('night');
  expect(slotOf(4.9)).toBe('night');
  expect(slotOf(24 + 8)).toBe('morning');
  expect(ev(g, 'popStreetSlotOf(null)')).toBe('lunch');
  expect(ev(g, 'popStreetSlotOf("x")')).toBe('lunch');
});

test('读真实日子城市门店：眼下时段、热度读街上行人、去向合计一百', () => {
  const dyn = dynStub('sun');
  const g = load(baseState(THU, 8 * 60 + 30), dyn);
  const v = ev(g, 'popStreetView()');
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.weekTxt).toBe('周四');
  expect(v.clockTxt).toBe('08:30');
  expect(v.city).toBe('广州');
  expect(v.storeCount).toBe(2); /* 上海店与停业店不算 */
  expect(v.topStoreName).toBe('行无疆·广州1店');
  expect(v.nowKey).toBe('morning');
  expect(v.selKey).toBe('morning');
  expect(v.previewing).toBe(false);
  expect(dyn.calls[0].hour).toBe(8);
  expect(dyn.calls[0].flow).toBeCloseTo(1.5); /* 广州两店账面均值 9000 / 6000 */
  const want = { morning: '上班', lunch: '午餐', evening: '购物', night: '夜宵' };
  for (const key of Object.keys(want)) {
    const s = ev(g, `popStreetView('${key}')`);
    expect(s.dest.reduce((a, d) => a + d.share, 0)).toBe(100);
    expect(s.dest.map(d => d.name)).toContain(want[key]);
    expect(s.heatPct).toBeGreaterThan(0);
    expect(s.heatPct).toBeLessThanOrEqual(100);
  }
  const eve = ev(g, "popStreetView('evening')");
  expect(eve.dest.map(d => d.name)).toContain('回家');
});

test('周末与雨天挪人：周六上班大减、购物变多；雨天更多人直接回家', () => {
  const thu = load(baseState(THU, 18 * 60), dynStub('sun'));
  const sat = load(baseState(SAT, 18 * 60), dynStub('sun'));
  const share = (g, key, name) =>
    ev(g, `popStreetView('${key}')`).dest.find(d => d.name === name)?.share || 0;
  expect(share(sat, 'morning', '上班')).toBeLessThan(share(thu, 'morning', '上班'));
  expect(share(sat, 'evening', '购物')).toBeGreaterThan(share(thu, 'evening', '购物'));
  expect(ev(sat, 'popStreetView()').weekend).toBe(true);
  const rain = load(baseState(THU, 18 * 60), dynStub('rain'));
  expect(share(rain, 'evening', '回家')).toBeGreaterThan(share(thu, 'evening', '回家'));
  expect(share(rain, 'evening', '购物')).toBeLessThan(share(thu, 'evening', '购物'));
  expect(ev(rain, 'popStreetView()').weatherName).toBe('小雨');
});

test('纯只读零变化：看卡、预览、挂载点按都不动存档', () => {
  const state = baseState(THU, 12 * 60);
  const before = JSON.stringify(state);
  const g = load(state, dynStub('sun'));
  ev(g, 'popStreetView()');
  ev(g, "popStreetHTML('night')");
  expect(ev(g, "popStreetSelect('evening')")).toBe('evening');
  ev(g, 'popStreetHTML()');
  expect(ev(g, 'popStreetSelect(null)')).toBeNull();
  expect(ev(g, "popStreetSelect('不存在')")).toBeNull();
  expect(JSON.stringify(state)).toBe(before);
  expect(SRC).not.toMatch(/localStorage|sessionStorage|twin_save/);
});

test('选中态不只靠颜色：已选字样、aria-pressed、眼下标记、预览说明', () => {
  const g = load(baseState(THU, 8 * 60), dynStub('sun'));
  const html = ev(g, "popStreetHTML('night')");
  expect(html).toContain('街坊灯火');
  expect(html).toContain('✓ 已选 · 夜宵时分');
  expect(html.match(/aria-pressed="true"/g).length).toBe(1);
  expect(html.match(/aria-pressed="false"/g).length).toBe(3);
  expect(html).toContain('清晨到上午 · 眼下');
  expect(html).toContain('正在预览夜宵时分的样子，街上眼下还是早通勤');
  expect(html).toContain('data-pst-slot="now"');
  expect(html).toContain('回到眼下');
  expect(html).toContain('去夜宵');
  const css = ev(g, 'POP_STREET_CSS');
  expect(css).toContain('min-height:44px');
  expect(css).toContain('prefers-reduced-motion:reduce');
  expect(css).toContain('text-decoration:underline');
  expect(css).toMatch(/\.pstTab\.sel\{border:2px/);
});

test('文案只写游戏世界的事：四时段全渲染无实现词、无裸天数', () => {
  const g = load(baseState(SAT, 22 * 60), dynStub('rain'));
  for (const key of ['morning', 'lunch', 'evening', 'night']) {
    const html = ev(g, `popStreetHTML('${key}')`);
    expect(html).not.toMatch(ARCH_WORDS);
    expect(html).not.toMatch(/第\s*\d+\s*天/);
    expect(html).not.toContain('undefined');
    expect(html).not.toContain('NaN');
  }
});

test('挂载：点时段就地重画、重复挂不叠卡、样式只装一次', () => {
  const g = load(baseState(THU, 8 * 60), dynStub('sun'));
  const el = fakeEl('div');
  g.ctx.__el = el;
  expect(ev(g, 'popStreetMount(__el)')).toBe(true);
  expect(el.children.length).toBe(1);
  expect(el.children[0].innerHTML).toContain('✓ 已选 · 早通勤');
  const btn = { getAttribute: () => 'lunch' };
  el.handlers.click({ target: { closest: () => btn } });
  expect(el.children[0].innerHTML).toContain('✓ 已选 · 午餐时分');
  expect(el.children[0].innerHTML).toContain('去午餐');
  const back = { getAttribute: () => 'now' };
  el.handlers.click({ target: { closest: () => back } });
  expect(el.children[0].innerHTML).toContain('✓ 已选 · 早通勤');
  expect(ev(g, 'popStreetMount(__el)')).toBe(true);
  expect(el.children.length).toBe(1);
  expect(g.head.children.filter(c => c.id === 'pstStyle').length).toBe(1);
  expect(ev(g, 'popStreetMount(null)')).toBe(false);
});

test('街面人数只降不升；无账目时不编日子城市；店名转义', () => {
  const g = load(null, null);
  for (const cap of [0, 1, 37, 200]) {
    for (const heat of [0, 0.3, 0.7, 1, 5, -1]) {
      expect(ev(g, `popStreetCountWithin(${cap}, ${heat})`)).toBeLessThanOrEqual(Math.max(0, cap));
    }
  }
  expect(ev(g, 'popStreetCountWithin(200, 1)')).toBe(200);
  expect(ev(g, 'popStreetCountWithin(200, 0)')).toBeLessThan(200);
  const html = ev(g, 'popStreetHTML()');
  expect(html).toContain('城里的街坊一天怎么过');
  expect(html).not.toMatch(/\d{4}年\d+月\d+日/);
  const evil = baseState(THU, 12 * 60);
  evil.stores.list[0].name = '<script>alert(1)</script>';
  const g2 = load(evil, dynStub('sun'));
  const html2 = ev(g2, 'popStreetHTML()');
  expect(html2).not.toContain('<script>');
  expect(html2).toContain('&lt;script&gt;');
});
