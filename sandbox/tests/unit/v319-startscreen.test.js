/* twin v3.19 C 组（界面+美术）：PC 启动界面质感再提一档。
 * 玻璃幕墙天光倒影/框格受光边、室内吊灯光锥与顶棚灯带、江面
 * 雾带、标题金箔细纹、账本纸纹缝线，四档一致受益；一处可见
 * 交互：右下「街景」小牌预览四档光影（只换眼前街景，经营时刻
 * 与账目不动），选中靠实心点+粗字+金线不只靠颜色，触控高度
 * 达标，减少动态时直接换。纯视觉：零数值、零存档变化。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'startscreen.js'), 'utf8');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|第\s*\d+\s*天/;
const PHASES = ['dawn', 'day', 'dusk', 'night'];

function fakeStorage(init = {}) {
  const map = new Map(Object.entries(init));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); },
    _map: map,
  };
}
function saveRaw() {
  return JSON.stringify({
    format: 1, gameVersion: 'vX',
    savedAt: new Date(2026, 11, 15, 16, 20).toISOString(),
    savedDay: 214,
    game: {
      time: { day: 214, min: 630 },
      money: { cash: 265700 },
      stores: { list: [{ city: '广州' }, { city: '广州' }, { city: '上海' }] },
      approvals: { list: [{ title: '蔬菜采购', status: '待审批' }] },
      eco: { feed: [{ text: '广州1店午市排队到门口' }] },
    },
  });
}
function pureCtx(storage) {
  const ctx = { console, setTimeout, clearTimeout };
  if (storage) ctx.localStorage = storage;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'startscreen.js' });
  return ctx;
}
const ev = (ctx, code) => runInContext(code, ctx);
const J = (ctx, code) => JSON.parse(ev(ctx, `JSON.stringify(${code})`));

function fakeCtx2d(calls) {
  const grad = { addColorStop() {} };
  return {
    fillStyle: '', strokeStyle: '', globalAlpha: 1, lineWidth: 1,
    textAlign: '', textBaseline: '', font: '', lineCap: '',
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    beginPath() {}, arc() {}, fill() { calls.fill++; },
    fillRect() { calls.fillRect++; }, strokeRect() {}, stroke() { calls.stroke++; },
    fillText(t) { calls.texts.push(t); },
    drawImage() { calls.drawImage++; }, setTransform() {},
  };
}
function fakeEl(calls) {
  const el = {
    id: '', textContent: '', _html: '', style: {}, children: [],
    hidden: false, checked: false, parentNode: null, width: 0, height: 0,
    _listeners: {}, _qs: {}, _attrs: {},
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); }, remove(c) { this._set.delete(c); },
      contains(c) { return this._set.has(c); },
    },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener(type, fn) {
      const l = el._listeners[type] || []; const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1);
    },
    querySelector(sel) {
      if (!el._qs[sel]) el._qs[sel] = fakeEl(calls);
      return el._qs[sel];
    },
    querySelectorAll: () => [],
    appendChild(c) { el.children.push(c); c.parentNode = el; return c; },
    removeChild(c) {
      const i = el.children.indexOf(c); if (i >= 0) el.children.splice(i, 1);
      c.parentNode = null; return c;
    },
    setAttribute(k, v) { el._attrs[k] = String(v); },
    getAttribute(k) { return el._attrs[k] ?? null; },
    focus() { el._focused = true; },
    click() { (el._listeners.click || []).slice().forEach(fn => fn({})); },
    getContext: () => fakeCtx2d(calls),
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
  };
  Object.defineProperty(el, 'innerHTML', {
    get() { return el._html; }, set(v) { el._html = String(v); },
  });
  return el;
}
function domCtx({ storage, reduced = true } = {}) {
  const calls = { fill: 0, fillRect: 0, stroke: 0, drawImage: 0, texts: [] };
  const root = fakeEl(calls);
  const body = fakeEl(calls);
  root.appendChild(body);
  const docListeners = {};
  const document = {
    body, documentElement: root, readyState: 'complete', hidden: false,
    createElement: () => fakeEl(calls),
    addEventListener(type, fn) { (docListeners[type] = docListeners[type] || []).push(fn); },
    removeEventListener(type, fn) {
      const l = docListeners[type] || []; const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1);
    },
  };
  const timers = new Map();
  let seq = 0;
  const ctx = {
    console, document,
    setTimeout: (fn, ms) => { const id = ++seq; timers.set(id, { fn, ms }); return id; },
    clearTimeout: id => { timers.delete(id); },
    localStorage: storage || fakeStorage(),
    window: {
      innerWidth: 1600, innerHeight: 900, devicePixelRatio: 1.5,
      addEventListener() {}, removeEventListener() {},
    },
    matchMedia: q => ({ matches: reduced, media: q }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    startScreenManualOnly: true,
  };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'startscreen.js' });
  const overlay = () => body.children.find(c => c.id === 'twin-start-screen') || null;
  const fireTimers = ms => {
    [...timers.entries()].filter(([, t]) => t.ms === ms)
      .forEach(([id, t]) => { timers.delete(id); t.fn(); });
  };
  return { ctx, calls, body, timers, fireTimers, overlay };
}

test('四档渲染：同一座城四种光，布局与元素数不漂移', () => {
  const g = pureCtx();
  const plans = PHASES.map(ph =>
    J(g, `startScreenScenePlan(99, 1600, 900, {phase:'${ph}', city:'广州'})`));
  for (const plan of plans) {
    expect(plan.shops.map(s => s.x)).toEqual(plans[0].shops.map(s => s.x));
    expect(plan.windowTotal).toBe(plans[0].windowTotal);
    expect(plan.shops.find(s => s.kind === 'flagship').name).toBe('行无疆 · 广州旗舰店');
  }
  const skies = new Set(plans.map(p => p.palette.sky[0]));
  expect(skies.size).toBe(4);   // 四档配色各不相同
  for (const ph of PHASES) {
    const calls = { fill: 0, fillRect: 0, stroke: 0, drawImage: 0, texts: [] };
    g.__calls = calls;
    ev(g, `_startScreenPaintStatic((() => {
      const grad = { addColorStop() {} };
      return { fillStyle:'', strokeStyle:'', globalAlpha:1, lineWidth:1,
        textAlign:'', textBaseline:'', font:'', lineCap:'',
        createLinearGradient: () => grad, createRadialGradient: () => grad,
        beginPath(){}, arc(){}, fill(){ __calls.fill++; },
        fillRect(){ __calls.fillRect++; }, strokeRect(){}, stroke(){ __calls.stroke++; },
        fillText(t){ __calls.texts.push(t); }, drawImage(){}, setTransform(){} };
    })(), startScreenScenePlan(99, 1600, 900, {phase:'${ph}', city:'广州'}))`);
    expect(calls.fillRect).toBeGreaterThan(400);
    expect(calls.texts.join('')).toContain('旗舰店');
  }
});

test('质感样式：金箔细纹/账本缝线/时段小牌，减少动态全停', () => {
  const g = pureCtx();
  const css = ev(g, 'startScreenCSS()');
  expect(css).toContain('@keyframes ss-foil');
  expect(css).toContain('.ss-ledger::after');
  expect(css).toContain('border:1px dashed rgba(201,164,92,.22)');
  expect(css).toContain('button.ss-phase-btn{cursor:pointer;min-height:44px');   // 触控高度达标
  expect(css).toContain('button.ss-phase-btn::before{content:"○ "');
  expect(css).toContain('button.ss-phase-btn[aria-pressed="true"]::before{content:"● "');
  expect(css).toContain('box-shadow:inset 0 -3px 0 #e8b85c');    // 选中不只靠颜色
  expect(css).toContain('canvas.ss-night.ss-phase-fading{opacity:.45}');
  const reduced = css.slice(css.indexOf('prefers-reduced-motion'));
  expect(reduced).toContain('.ss-brand');
  expect(reduced).toContain('button.ss-phase-btn{transition:none}');
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});

test('街景小牌文案：四档齐、选中态对、无架构词', () => {
  const g = pureCtx();
  for (const ph of PHASES) {
    const html = ev(g, `startScreenPhaseDockHTML({phase:'${ph}'})`);
    for (const w of ['清晨', '白天', '黄昏', '夜里', '街景']) expect(html).toContain(w);
    expect((html.match(/aria-pressed="true"/g) || []).length).toBe(1);
    expect(html).toContain(`data-ss-phase="${ph}" aria-pressed="true"`);
    expect(html).not.toMatch(ARCH);
  }
  const full = ev(g, `startScreenHTML(startScreenParseSave(${JSON.stringify(saveRaw())}), '')`);
  expect(full).toContain('ss-phase-dock');
  expect(full).toContain('广州 · 2026年12月3日 10:30 · 白天');   // 真时刻行不被预览带偏
  expect(full).not.toMatch(ARCH);
});

test('预览判定纯函数：换/不换/认不出都不乱动', () => {
  const g = pureCtx();
  expect(J(g, `startScreenPhasePreviewPlan('day','night')`))
    .toEqual({ phase: 'night', changed: true, valid: true });
  expect(J(g, `startScreenPhasePreviewPlan('day','day')`))
    .toEqual({ phase: 'day', changed: false, valid: true });
  expect(J(g, `startScreenPhasePreviewPlan('day','bogus')`))
    .toEqual({ phase: 'day', changed: false, valid: false });
  expect(J(g, `startScreenPhasePreviewPlan('bogus','dawn')`))
    .toEqual({ phase: 'dawn', changed: true, valid: true });
  expect(J(g, 'startScreenPhaseOrder')).toEqual(PHASES);
});

test('交互（减少动态）：点夜里直换街景，存档与真账零变化', () => {
  const raw = saveRaw();
  const storage = fakeStorage({ twin_save_v1: raw });
  const d = domCtx({ storage, reduced: true });
  const before = J(d.ctx, `startScreenParseSave(${JSON.stringify(raw)})`);
  ev(d.ctx, 'startScreenShow({ force: true })');
  const el = d.overlay();
  expect(el).toBeTruthy();
  expect(el.getAttribute('data-phase')).toBe('day');
  const fillsBefore = d.calls.fillRect;
  el.querySelector('[data-ss-phase="night"]').click();
  expect(el.getAttribute('data-phase')).toBe('night');
  expect(el.querySelector('[data-ss-phase="night"]').getAttribute('aria-pressed')).toBe('true');
  expect(el.querySelector('[data-ss-phase="day"]').getAttribute('aria-pressed')).toBe('false');
  expect(d.calls.fillRect).toBeGreaterThan(fillsBefore);          // 真重画了
  expect(d.timers.size).toBe(0);                                   // 减少动态不等
  // 再点同一档：不重画
  const fillsAfter = d.calls.fillRect;
  el.querySelector('[data-ss-phase="night"]').click();
  expect(d.calls.fillRect).toBe(fillsAfter);
  // 零数值零存档：原文、解析真账、入口局面全不变
  expect(storage._map.get('twin_save_v1')).toBe(raw);
  expect(J(d.ctx, `startScreenParseSave(${JSON.stringify(raw)})`)).toEqual(before);
  expect(ev(d.ctx, `startScreenInfoLine(startScreenParseSave(${JSON.stringify(raw)}))`))
    .toBe('经营至 2026年12月3日 · 3 家门店 · 账上现金 ¥265,700');
});

test('交互（正常动态）：先淡下再换景；确认覆盖时不许换景分心', () => {
  const storage = fakeStorage({ twin_save_v1: saveRaw() });
  const d = domCtx({ storage, reduced: false });
  ev(d.ctx, 'startScreenShow({ force: true })');
  const el = d.overlay();
  el.querySelector('[data-ss-phase="dusk"]').click();
  expect(el.querySelector('[data-ss="canvas"]').classList.contains('ss-phase-fading')).toBe(true);
  expect(el.getAttribute('data-phase')).toBe('day');               // 还没换完
  d.fireTimers(170);
  expect(el.getAttribute('data-phase')).toBe('dusk');
  expect(el.querySelector('[data-ss="canvas"]').classList.contains('ss-phase-fading')).toBe(false);
  // 打开重新开始确认后，点时段不换景
  el.querySelector('[data-ss="start"]').click();
  el.querySelector('[data-ss-phase="dawn"]').click();
  d.fireTimers(170);
  expect(el.getAttribute('data-phase')).toBe('dusk');
});

test('性能封顶只降不升、无外部素材', () => {
  expect(SRC).toContain('for (i = 0; i < 850; i++)');             // 颗粒 1500→850
  expect(SRC).toContain('drawn < 96');                             // 窗光闪烁 110→96
  expect(SRC).toContain('for (var k = 0; k < 44; k++)');           // 江面碎光 52→44
  expect(SRC).not.toMatch(/https?:\/\/|\.jpg|\.png|url\(/);        // 不贴外部实景图
});
