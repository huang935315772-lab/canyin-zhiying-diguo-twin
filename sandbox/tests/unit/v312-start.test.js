/* twin v3.12 B 组（界面+美术）：启动界面沉浸深化。
 * ①首帧遮罩：脚本一执行就盖品牌遮罩（不等页面就绪），仪式文案
 * 轮换不报假进度，启动屏同帧接手摘遮罩，勾过直接进入不盖；
 * ②昼夜随存档时刻/本地时间（清晨/白天/黄昏/夜里光影与开场白），
 * 主场城市决定天际线种子与旗舰招牌；③存档一瞥读真账（主场城市、
 * 等批申请、最近大事，读不到不写）；④进入推镜淡出可点按跳过。
 * 坏档明说、记住选择独立键等 v3.11 行为不回退（见 v311 测试）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'startscreen.js'), 'utf8');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|第\s*\d+\s*天/;

function fakeStorage(init = {}) {
  const map = new Map(Object.entries(init));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); },
    _map: map,
  };
}
function saveRaw(over = {}) {
  const game = {
    time: { day: 214, min: 630 },
    money: { cash: 265700 },
    stores: {
      total: 68, gz: 3,
      list: [
        { id: 1, city: '广州' }, { id: 2, city: '广州' }, { id: 3, city: '广州' },
        { id: 4, city: '上海' }, { id: 5, city: '上海' }, { id: 6, city: '北京' },
      ],
      byCity: { '上海': 2, '北京': 1 },
    },
    approvals: {
      list: [
        { id: 1, title: '11 月蔬菜批量采购', status: '待审批' },
        { id: 2, title: '新店装修预算', status: '待审批' },
        { id: 3, title: '旧合同续签', status: '已批准' },
      ],
      held: {},
    },
    eco: { feed: [{ day: 214, time: '09:12', dept: '运营', actor: '店长', text: '广州1店午市排队到门口', kind: '经营' }] },
  };
  return JSON.stringify({
    format: 1, gameVersion: 'v3.11',
    savedAt: new Date(2026, 11, 15, 16, 20).toISOString(),
    savedDay: 214, game, ...over,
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
    textAlign: '', textBaseline: '', font: '',
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    beginPath() {}, arc() {}, fill() { calls.fill++; },
    fillRect() { calls.fillRect++; }, strokeRect() {},
    fillText(t) { calls.texts.push(t); },
    drawImage() { calls.drawImage++; }, setTransform() {},
  };
}
function fakeEl(calls) {
  const el = {
    id: '', textContent: '', _html: '', style: {}, dataset: {}, children: [],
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
    setAttribute(k, v) { el._attrs[k] = v; },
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
/* 带假 document 的环境；计时器可捕获手动触发（遮罩轮换/兜底/转场） */
function domCtx({ storage, manual = true, reduced = true, readyState = 'complete' } = {}) {
  const calls = { fill: 0, fillRect: 0, drawImage: 0, texts: [] };
  const root = fakeEl(calls);
  const body = fakeEl(calls);
  root.appendChild(body);
  const docListeners = {};
  const document = {
    body, documentElement: root, readyState, hidden: false,
    createElement: () => fakeEl(calls),
    addEventListener(type, fn) { (docListeners[type] = docListeners[type] || []).push(fn); },
    removeEventListener(type, fn) {
      const l = docListeners[type] || []; const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1);
    },
  };
  const timers = new Map();
  let timerSeq = 0;
  const fakeSetTimeout = (fn, ms) => { const id = ++timerSeq; timers.set(id, { fn, ms }); return id; };
  const fakeClearTimeout = id => { timers.delete(id); };
  const fireTimers = ms => {
    [...timers.entries()].filter(([, t]) => t.ms === ms)
      .forEach(([id, t]) => { timers.delete(id); t.fn(); });
  };
  const raf = { requested: 0, cancelled: 0, cb: null };
  const ctx = {
    console, setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout, document,
    localStorage: storage || fakeStorage(),
    window: {
      innerWidth: 1600, innerHeight: 900, devicePixelRatio: 2,
      addEventListener() {}, removeEventListener() {},
    },
    matchMedia: q => ({ matches: reduced, media: q }),
    requestAnimationFrame: cb => { raf.requested++; raf.cb = cb; return raf.requested; },
    cancelAnimationFrame: () => { raf.cancelled++; },
    TWIN_GAME_VERSION: 'v3.12',
  };
  if (manual) ctx.startScreenManualOnly = true;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'startscreen.js' });
  const overlay = () => body.children.find(c => c.id === 'twin-start-screen') || null;
  const cover = () => root.children.find(c => c.id === 'twin-start-cover') ||
    body.children.find(c => c.id === 'twin-start-cover') || null;
  const key = k => (docListeners.keydown || []).slice().forEach(fn =>
    fn({ key: k, target: { tagName: 'BODY' }, preventDefault() {} }));
  const domReady = () => (docListeners.DOMContentLoaded || []).slice().forEach(fn => fn({}));
  return { ctx, calls, root, body, document, docListeners, timers, fireTimers, raf, overlay, cover, key, domReady };
}

test('昼夜判定：四时段边界准，坏时刻退夜里', () => {
  const g = pureCtx();
  const cases = [[0, 'night'], [299, 'night'], [300, 'dawn'], [479, 'dawn'],
    [480, 'day'], [1019, 'day'], [1020, 'dusk'], [1169, 'dusk'], [1170, 'night'], [1439, 'night']];
  for (const [m, p] of cases) expect(ev(g, `startScreenPhaseFor(${m})`)).toBe(p);
  expect(ev(g, `startScreenPhaseFor('x')`)).toBe('night');
  expect(ev(g, 'startScreenPhaseFor(null)')).toBe('night');
});

test('时刻来源：有存档按经营时刻，没存档按本地时间', () => {
  const g = pureCtx();
  const info = J(g, `startScreenParseSave(${JSON.stringify(saveRaw())})`);
  expect(info.minutes).toBe(630);
  const mo = J(g, `startScreenMoment(startScreenParseSave(${JSON.stringify(saveRaw())}), new Date(2026,0,1,23,0))`);
  expect(mo).toMatchObject({ phase: 'day', source: 'save', clockText: '10:30', word: '白天' });
  const local = J(g, `startScreenMoment({state:'none'}, new Date(2026,0,1,18,5))`);
  expect(local).toMatchObject({ phase: 'dusk', source: 'local', clockText: '18:05', word: '黄昏' });
  // 存档时刻坏了（越界）→ 不用它，退本地
  const badMin = saveRaw();
  const parsed = JSON.parse(badMin); parsed.game.time.min = 9999;
  const info2 = J(g, `startScreenParseSave(${JSON.stringify(JSON.stringify(parsed))})`);
  expect(info2.minutes).toBeNull();
});

test('存档一瞥：主场城市/待批申请/最近大事全读真账', () => {
  const g = pureCtx();
  const info = J(g, `startScreenParseSave(${JSON.stringify(saveRaw())})`);
  expect(info).toMatchObject({
    city: '广州', cityCount: 3, pendingAppr: 2,
    pendingTitle: '11 月蔬菜批量采购', recentText: '广州1店午市排队到门口',
  });
  expect(J(g, `startScreenGlanceLines(startScreenParseSave(${JSON.stringify(saveRaw())}))`)).toEqual([
    '主场在广州，3 座城市都有店',
    '桌上还有 2 份申请等你批：11 月蔬菜批量采购',
    '最近：广州1店午市排队到门口',
  ]);
  // 名单缺失退城市汇总；申请名单缺失退当面递事队列；动态缺失退已办标题
  const alt = JSON.stringify({
    format: 1,
    game: {
      time: { day: 10, min: 1200 }, money: { cash: 100 },
      stores: { gz: 2, byCity: { '上海': 5 } },
      immersion: {
        queue: [{ title: '供应商来谈价', status: 'queued' }, { title: '旧事', status: 'done' }],
        doneLog: [{ title: '巡完广州1店', day: 9 }],
      },
    },
  });
  const altInfo = J(g, `startScreenParseSave(${JSON.stringify(alt)})`);
  expect(altInfo).toMatchObject({
    city: '上海', cityCount: 2, pendingAppr: null,
    todoCount: 1, todoTitle: '供应商来谈价', recentText: '巡完广州1店',
  });
  // 什么都读不到：一瞥为空，不编造；申请为零则明说没有
  const bare = JSON.stringify({
    format: 1,
    game: { time: { day: 1, min: 600 }, approvals: { list: [] } },
  });
  const bareInfo = J(g, `startScreenParseSave(${JSON.stringify(bare)})`);
  expect(bareInfo).toMatchObject({ city: '', pendingAppr: 0, recentText: '' });
  expect(J(g, `startScreenGlanceLines(startScreenParseSave(${JSON.stringify(bare)}))`))
    .toEqual(['桌上没有等你批的申请']);
  expect(J(g, `startScreenGlanceLines({state:'none'})`)).toEqual([]);
  expect(J(g, `startScreenGlanceLines({state:'broken'})`)).toEqual([]);
  // 带实现词/裸天数的标题不上屏
  const dirty = JSON.parse(saveRaw());
  dirty.game.approvals.list[0].title = '第3天引擎模块申请';
  dirty.game.eco.feed[0].text = '状态机已切换';
  const dirtyInfo = J(g, `startScreenParseSave(${JSON.stringify(JSON.stringify(dirty))})`);
  expect(dirtyInfo.pendingTitle).toBe('新店装修预算');
  expect(dirtyInfo.recentText).toBe('');
});

test('场景随时段与城市变：配色/日月/招牌，布局封顶不变', () => {
  const g = pureCtx();
  const night = J(g, `startScreenScenePlan(7, 1600, 900)`);
  const day = J(g, `startScreenScenePlan(7, 1600, 900, {phase:'day', city:'广州'})`);
  const dusk = J(g, `startScreenScenePlan(7, 1600, 900, 'dusk')`);
  expect(night.phase).toBe('night');
  expect(day.phase).toBe('day');
  expect(day.palette.sky).not.toEqual(night.palette.sky);
  expect(day.palette.starAlpha).toBe(0);
  expect(night.palette.starAlpha).toBe(1);
  expect(dusk.moon.x).toBeLessThan(night.moon.x);       // 黄昏日落西边
  expect(day.windowTotal).toBe(night.windowTotal);     // 布局不随时段漂移
  expect(day.shops.map(s => s.name)).toContain('行无疆 · 广州旗舰店');
  expect(night.shops.map(s => s.name)).toContain('行无疆 · 旗舰店');
  expect(J(g, `startScreenScenePlan(7, 1600, 900, {phase:'bogus'})`).phase).toBe('night');
  // 城市种子：同城同景、换城不同
  expect(ev(g, `startScreenCitySeed('广州')`)).toBe(ev(g, `startScreenCitySeed('广州')`));
  expect(ev(g, `startScreenCitySeed('广州')`)).not.toBe(ev(g, `startScreenCitySeed('上海')`));
  expect(ev(g, `startScreenCitySeed('')`)).toBe(0);
});

test('覆盖层文案：时刻行/一瞥/时段开场白，无架构词无裸天数', () => {
  const g = pureCtx();
  const html = ev(g, `startScreenHTML(startScreenParseSave(${JSON.stringify(saveRaw())}), 'v3.12')`);
  for (const t of ['广州 · 2026年12月3日 10:30 · 白天', '日头正好',
                   '主场在广州，3 座城市都有店', '桌上还有 2 份申请等你批',
                   '最近：广州1店午市排队到门口', '继续经营']) {
    expect(html).toContain(t);
  }
  expect(html).not.toMatch(ARCH);
  const nightRaw = JSON.parse(saveRaw()); nightRaw.game.time.min = 1260;
  const nightHtml = ev(g, `startScreenHTML(startScreenParseSave(${JSON.stringify(JSON.stringify(nightRaw))}), '')`);
  expect(nightHtml).toContain('21:00 · 夜里');
  expect(nightHtml).toContain('华灯初上');
  // 一瞥字串进页面前转义
  const xss = JSON.parse(saveRaw());
  xss.game.eco.feed[0].text = '<img src=x onerror=1>';
  const xssHtml = ev(g, `startScreenHTML(startScreenParseSave(${JSON.stringify(JSON.stringify(xss))}), '')`);
  expect(xssHtml).not.toContain('<img');
});

test('遮罩文案：开门亮灯仪式感，不报假进度', () => {
  const g = pureCtx();
  expect(J(g, `startScreenLoadingLines({state:'ok'})`)).toContain('正在打开总部大门');
  expect(ev(g, `startScreenLoadingLineAt({state:'ok'}, 0)`)).toBe('正在打开总部大门');
  expect(ev(g, `startScreenLoadingLineAt({state:'ok'}, 4)`)).toBe('正在打开总部大门'); // 轮换回头
  expect(ev(g, `startScreenLoadingLineAt({state:'none'}, 0)`)).toContain('第一家店');
  const coverHtml = ev(g, `startScreenCoverHTML({state:'ok'})`);
  expect(coverHtml).toContain('行无疆');
  expect(coverHtml).toContain('正在打开总部大门');
  expect(coverHtml).not.toMatch(/%|％/);
  expect(coverHtml).not.toMatch(ARCH);
  expect(ev(g, `startScreenCoverBg('day')`)).not.toBe(ev(g, `startScreenCoverBg('night')`));
  expect(ev(g, 'startScreenCSS()')).toContain('#twin-start-cover');
});

test('首帧遮罩：页面未就绪先盖住，就绪后启动屏同帧接手', () => {
  const st = fakeStorage({ twin_save_v1: saveRaw() });
  const d = domCtx({ storage: st, manual: false, readyState: 'loading' });
  expect(d.cover()).not.toBeNull();                    // 脚本一执行就盖，不等就绪
  expect(d.overlay()).toBeNull();
  expect(d.cover().innerHTML).toContain('正在打开总部大门');
  expect(d.cover().style.cssText).toContain('position:fixed'); // 首帧即不透明
  expect(d.cover().getAttribute('data-phase')).toBe('day');    // 按存档时刻
  d.document.readyState = 'complete';
  d.domReady();
  expect(d.overlay()).not.toBeNull();                  // 启动屏接手
  expect(d.cover()).toBeNull();                        // 遮罩同帧摘掉
  expect(d.overlay().getAttribute('data-phase')).toBe('day');
  expect(d.overlay().innerHTML).toContain('主场在广州');
  expect(d.calls.texts).toContain('行无疆 · 广州旗舰店'); // 旗舰招牌带主场城市
});

test('遮罩开关：勾过直接进入不盖、手动模式不盖、公开口可盖可摘', () => {
  const stSkip = fakeStorage({
    twin_save_v1: saveRaw(), twin_startscreen_pref_v1: '{"skip":true}',
  });
  const autoSkip = domCtx({ storage: stSkip, manual: false, readyState: 'loading' });
  expect(autoSkip.cover()).toBeNull();
  autoSkip.document.readyState = 'complete';
  autoSkip.domReady();
  expect(autoSkip.overlay()).toBeNull();               // 直接进入，不拦

  const manual = domCtx({ storage: fakeStorage({ twin_save_v1: saveRaw() }), readyState: 'loading' });
  expect(manual.cover()).toBeNull();                   // 手动模式不自动盖
  expect(J(manual.ctx, 'startScreenCoverShow()')).toMatchObject({ ok: true, shown: true });
  expect(manual.cover()).not.toBeNull();
  expect(J(manual.ctx, 'startScreenCoverShow()').reason).toBe('already-showing');
  expect(J(manual.ctx, 'startScreenCoverHide()')).toEqual({ ok: true, hidden: true });
  expect(manual.cover()).toBeNull();
  // 遮罩盖着时手动显示启动屏：接手摘遮罩
  ev(manual.ctx, 'startScreenCoverShow()');
  ev(manual.ctx, 'startScreenShow()');
  expect(manual.overlay()).not.toBeNull();
  expect(manual.cover()).toBeNull();
});

test('遮罩轮换与兜底：文案轮换、久等不到启动屏自摘、减少动态静止', () => {
  const d = domCtx({
    storage: fakeStorage({ twin_save_v1: saveRaw() }),
    manual: false, reduced: false, readyState: 'loading',
  });
  const lineEl = d.cover().querySelector('[data-ss-cover="line"]');
  d.fireTimers(1150);
  expect(lineEl.textContent).toBe('各家门店陆续亮起灯');
  d.fireTimers(1150);
  expect(lineEl.textContent).toBe('账本和申请都摆上了桌');
  d.fireTimers(30000);                                 // 兜底：不把人关在门外
  expect(d.cover()).toBeNull();

  const calm = domCtx({
    storage: fakeStorage({ twin_save_v1: saveRaw() }),
    manual: false, reduced: true, readyState: 'loading',
  });
  expect(calm.cover()).not.toBeNull();
  expect([...calm.timers.values()].some(t => t.ms === 1150)).toBe(false); // 不轮换
});

test('进入转场：推镜淡出中点按/按键立即跳过', () => {
  const st = fakeStorage({ twin_save_v1: saveRaw() });
  const d = domCtx({ storage: st, reduced: false });
  ev(d.ctx, 'startScreenShow()');
  ev(d.ctx, 'startScreenDismiss()');
  expect(d.overlay()).not.toBeNull();                  // 转场中
  expect(d.overlay().classList.contains('ss-leaving')).toBe(true);
  d.overlay().click();                                 // 点按跳过
  expect(d.overlay()).toBeNull();
  expect(ev(d.ctx, 'startScreenIsShowing()')).toBe(false);

  const d2 = domCtx({ storage: fakeStorage({ twin_save_v1: saveRaw() }), reduced: false });
  let continued = 0;
  d2.ctx.__onContinue = () => { continued++; };
  ev(d2.ctx, 'startScreenShow({ onContinue: __onContinue })');
  d2.key('Enter');                                     // 进入，转场开始
  expect(continued).toBe(1);                           // 底下画面立刻就绪
  expect(d2.overlay()).not.toBeNull();
  d2.key('Escape');                                    // 按键跳过转场
  expect(d2.overlay()).toBeNull();

  const d3 = domCtx({ storage: fakeStorage({ twin_save_v1: saveRaw() }), reduced: false });
  ev(d3.ctx, 'startScreenShow()');
  ev(d3.ctx, 'startScreenDismiss()');
  d3.fireTimers(640);                                  // 不跳过则转场走完自摘
  expect(d3.overlay()).toBeNull();
});

test('夜里存档：夜景开场白与月亮照旧，坏档遮罩明说找记录', () => {
  const nightRaw = JSON.parse(saveRaw()); nightRaw.game.time.min = 1260;
  const d = domCtx({ storage: fakeStorage({ twin_save_v1: JSON.stringify(nightRaw) }) });
  const r = J(d.ctx, 'startScreenShow()');
  expect(r.moment).toMatchObject({ phase: 'night', source: 'save' });
  expect(d.overlay().innerHTML).toContain('华灯初上');
  expect(d.overlay().getAttribute('data-phase')).toBe('night');

  const broken = domCtx({
    storage: fakeStorage({ twin_save_v1: '{oops' }),
    manual: false, readyState: 'loading',
  });
  expect(broken.cover().innerHTML).toContain('正在把上次的记录找回来');
  broken.document.readyState = 'complete';
  broken.domReady();
  expect(broken.overlay().innerHTML).toContain('读不出来');
  expect(broken.overlay().innerHTML).not.toContain('继续经营');
  expect(broken.cover()).toBeNull();
});

test('v3.12 重设计：旗舰店锚点/排队/地标塔在位，账本与印章排版', () => {
  const g = pureCtx();
  const plan = J(g, `startScreenScenePlan(7, 1600, 900, {phase:'night', city:'广州'})`);
  const flagship = plan.shops.find(s => s.kind === 'flagship');
  expect(flagship.name).toBe('行无疆 · 广州旗舰店');
  expect(flagship.x).toBeGreaterThan(1600 * 0.55);          // 右侧视觉锚点，左侧留给菜单
  expect(flagship.w).toBeGreaterThan(1600 * 0.28);
  expect(plan.queue.length).toBeGreaterThanOrEqual(5);       // 门口排队的人
  expect(plan.tower.top).toBeLessThan(900 * 0.2);            // 地标塔
  expect(plan.lamps.length).toBeGreaterThanOrEqual(3);
  expect(plan.boat.w).toBeGreaterThan(0);
  const dayPlan = J(g, `startScreenScenePlan(7, 1600, 900, {phase:'day', city:'广州'})`);
  expect(dayPlan.shops.map(s => s.x)).toEqual(plan.shops.map(s => s.x)); // 布局不随时段漂移
  const html = ev(g, `startScreenHTML(startScreenParseSave(${JSON.stringify(saveRaw())}), 'v3.12')`);
  for (const t of ['经营账本', 'ss-ledger', 'ss-seal', '推门进去，接着今晚的生意',
                   '换个开局，从第一家店再来']) {
    expect(html).toContain(t);
  }
  expect(html).not.toMatch(ARCH);
  const css = ev(g, 'startScreenCSS()');
  expect(css).toContain('Songti SC');                        // 衬线展示字
  expect(css).toContain('.ss-ledger');
  expect(css).toContain('writing-mode:vertical-rl');         // 左缘竖匾
  expect(css).toContain('prefers-reduced-motion');
  const coverHtml = ev(g, `startScreenCoverHTML({state:'ok'})`);
  expect(coverHtml).toContain('ss-cover-seal');
});
