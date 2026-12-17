/* twin v3.11 D 组（界面+美术）：PC 端沉浸式启动界面。
 * 夜景程序化绘制（确定性种子、元素封顶、减少动态静止）、品牌与
 * 公司名、继续经营读真存档信息（日子换算年月日、门店数、现金、
 * 上次保存时刻）、坏档明说、开始经营二次确认防误覆盖、回车/Esc
 * 快速进入、「以后直接进入」独立键记住且设置可恢复、进入淡出并
 * 释放动画与监听。无 document 环境不抛错，纯函数可测。 */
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
  return JSON.stringify({
    format: 1, gameVersion: 'v3.10',
    savedAt: new Date(2026, 11, 15, 16, 20).toISOString(),
    savedDay: 214,
    game: {
      time: { day: 214, min: 630 },
      money: { cash: 265700 },
      stores: { total: 68, gz: 8, list: Array.from({ length: 8 }, (_, i) => ({ id: i + 1 })), byCity: {} },
    },
    ...over,
  });
}
/* 无 document 的纯函数环境 */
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
    _listeners: {}, _qs: {},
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
    setAttribute() {}, getAttribute: () => null,
    focus() { el._focused = true; },
    click() { (el._listeners.click || []).forEach(fn => fn({})); },
    getContext: () => fakeCtx2d(calls),
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
  };
  Object.defineProperty(el, 'innerHTML', {
    get() { return el._html; }, set(v) { el._html = String(v); },
  });
  return el;
}
/* 带假 document 的环境；默认手动显示、减少动态（进入即移除） */
function domCtx({ storage, manual = true, reduced = true, readyState = 'complete' } = {}) {
  const calls = { fill: 0, fillRect: 0, drawImage: 0, texts: [] };
  const body = fakeEl(calls);
  const docListeners = {};
  const document = {
    body, readyState, hidden: false,
    createElement: () => fakeEl(calls),
    addEventListener(type, fn) { (docListeners[type] = docListeners[type] || []).push(fn); },
    removeEventListener(type, fn) {
      const l = docListeners[type] || []; const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1);
    },
  };
  const raf = { requested: 0, cancelled: 0, cb: null };
  const ctx = {
    console, setTimeout, clearTimeout, document,
    localStorage: storage || fakeStorage(),
    window: {
      innerWidth: 1600, innerHeight: 900, devicePixelRatio: 2,
      addEventListener() {}, removeEventListener() {},
    },
    matchMedia: q => ({ matches: reduced, media: q }),
    requestAnimationFrame: cb => { raf.requested++; raf.cb = cb; return raf.requested; },
    cancelAnimationFrame: () => { raf.cancelled++; },
    TWIN_GAME_VERSION: 'v3.11',
  };
  if (manual) ctx.startScreenManualOnly = true;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'startscreen.js' });
  const overlay = () => body.children.find(c => c.id === 'twin-start-screen') || null;
  const key = k => (docListeners.keydown || []).slice().forEach(fn =>
    fn({ key: k, target: { tagName: 'BODY' }, preventDefault() {} }));
  return { ctx, calls, body, document, docListeners, raf, overlay, key };
}

test('存档解析：无档/坏档/好档三种局面，数字全读存档真值', () => {
  const g = pureCtx();
  expect(J(g, 'startScreenParseSave(null)')).toEqual({ state: 'none' });
  expect(J(g, `startScreenParseSave('')`)).toEqual({ state: 'none' });
  for (const bad of ['{oops', '"text"', '[1,2]', '{"game":null}', '{"game":{"time":{"day":0}}}',
                     '{"savedDay":"x","game":{}}']) {
    expect(J(g, `startScreenParseSave(${JSON.stringify(bad)})`)).toEqual({ state: 'broken' });
  }
  const info = J(g, `startScreenParseSave(${JSON.stringify(saveRaw())})`);
  expect(info.state).toBe('ok');
  expect(info.dateText).toBe('2026年12月3日');       // 214 天按锚点换算
  expect(info.stores).toBe(8);                        // 门店名单长度，不是 total
  expect(info.cashText).toBe('¥265,700');
  expect(info.savedAtText).toBe('2026年12月15日 16:20');
  expect(info.gameVersion).toBe('v3.10');
  expect(ev(g, `startScreenInfoLine(startScreenParseSave(${JSON.stringify(saveRaw())}))`))
    .toBe('经营至 2026年12月3日 · 8 家门店 · 账上现金 ¥265,700');
  // 名单缺失时按城市汇总；现金缺失就留空不凑数
  const alt = JSON.stringify({ format: 1, game: { time: { day: 1 }, stores: { gz: 3, byCity: { '上海': 2, '北京': 1 } } } });
  const altInfo = J(g, `startScreenParseSave(${JSON.stringify(alt)})`);
  expect(altInfo).toMatchObject({ state: 'ok', dateText: '2026年5月4日', stores: 6, cashText: '' });
  expect(J(g, 'startScreenEntryPlan({state:"ok"})'))
    .toEqual({ primary: 'continue', showContinue: true, confirmNew: true });
  expect(J(g, 'startScreenEntryPlan({state:"none"})'))
    .toEqual({ primary: 'start', showContinue: false, confirmNew: false });
  expect(J(g, 'startScreenEntryPlan({state:"broken"})'))
    .toEqual({ primary: 'start', showContinue: false, confirmNew: true });
});

test('日期与金额换算：锚点准、坏值留空', () => {
  const g = pureCtx();
  expect(ev(g, 'startScreenDateText(1)')).toBe('2026年5月4日');
  expect(ev(g, 'startScreenDateText(214)')).toBe('2026年12月3日');
  expect(ev(g, 'startScreenDateText(365)')).toBe('2027年5月3日');
  for (const bad of [0, -3, 'x', null, 999999]) {
    expect(ev(g, `startScreenDateText(${JSON.stringify(bad)})`)).toBe('');
  }
  expect(ev(g, `startScreenSavedAtText('not-a-date')`)).toBe('');
  expect(ev(g, 'startScreenMoneyText(1234567)')).toBe('¥1,234,567');
  expect(ev(g, 'startScreenMoneyText(-500)')).toBe('-¥500');
  expect(ev(g, `startScreenMoneyText('x')`)).toBe('');
  expect(ev(g, 'startScreenVersionText()')).toBe('');   // 没定义就不编版本号
});

test('偏好独立键：记住直接进入、设置可恢复、坏值当没记', () => {
  const st = fakeStorage();
  const g = pureCtx(st);
  expect(ev(g, 'startScreenShouldShow()')).toBe(true);
  expect(J(g, 'startScreenPrefSetSkip(null, true)')).toEqual({ ok: true, skip: true });
  expect(ev(g, 'startScreenShouldShow()')).toBe(false);
  expect(st._map.has('twin_startscreen_pref_v1')).toBe(true);
  expect(st._map.has('twin_save_v1')).toBe(false);      // 不进游戏存档
  expect(J(g, 'startScreenResetPref()')).toEqual({ ok: true });
  expect(ev(g, 'startScreenShouldShow()')).toBe(true);
  st.setItem('twin_startscreen_pref_v1', '{broken');
  expect(ev(g, 'startScreenShouldShow()')).toBe(true);
  const noStore = pureCtx();
  expect(J(noStore, 'startScreenPrefSetSkip(null, true)').ok).toBe(false);
  expect(ev(noStore, 'startScreenShouldShow()')).toBe(true);
});

test('夜景布局：确定性种子同一座城，元素封顶，招牌在位', () => {
  const g = pureCtx();
  const a = J(g, 'startScreenScenePlan(20261215, 1600, 900)');
  const b = J(g, 'startScreenScenePlan(20261215, 1600, 900)');
  expect(a).toEqual(b);
  expect(a.windowTotal).toBeGreaterThan(100);
  expect(a.windowTotal).toBeLessThanOrEqual(1800);
  expect(a.stars.length).toBeLessThanOrEqual(160);
  expect(a.far.length + a.near.length).toBeLessThanOrEqual(80);
  expect(a.shops.map(s => s.name)).toContain('行无疆');
  expect(a.horizon).toBeGreaterThan(a.shore);
  const huge = J(g, 'startScreenScenePlan(1, 99999, 99999)');
  expect(huge.w).toBeLessThanOrEqual(3840);
  expect(huge.h).toBeLessThanOrEqual(2160);
  expect(ev(g, 'startScreenRng(42)()')).toBe(ev(g, 'startScreenRng(42)()'));
});

test('覆盖层文案：品牌/公司名/入口/真存档行/版本号，无架构词无裸天数', () => {
  const g = pureCtx();
  const okHtml = ev(g, `startScreenHTML(startScreenParseSave(${JSON.stringify(saveRaw())}), 'v3.11')`);
  for (const t of ['行无疆', '行无疆餐饮管理有限公司', '继续经营', '开始经营',
                   '经营至 2026年12月3日 · 8 家门店 · 账上现金 ¥265,700',
                   '上次保存于 2026年12月15日 16:20', '以后直接进入', '回车进入', 'v3.11',
                   '确认重新开始']) {
    expect(okHtml).toContain(t);
  }
  expect(okHtml).not.toMatch(ARCH);
  const noneHtml = ev(g, `startScreenHTML({state:'none'}, '')`);
  expect(noneHtml).toMatch(/第一家店的(灯还没亮起来|招牌还没挂起来)/); // v3.13 按昼夜分开写
  expect(noneHtml).not.toContain('继续经营');
  expect(noneHtml).not.toMatch(ARCH);
  const brokenHtml = ev(g, `startScreenHTML({state:'broken'}, '')`);
  expect(brokenHtml).toContain('读不出来');
  expect(brokenHtml).not.toContain('继续经营');
  expect(brokenHtml).not.toMatch(ARCH);
  // 存档带来的字串进页面前转义
  expect(ev(g, `startScreenHTML({state:'none'}, '<b>x</b>')`)).not.toContain('<b>x</b>');
  expect(ev(g, 'startScreenCSS()')).toContain('#twin-start-screen');
});

test('无 document 环境：显示不抛错、明说原因', () => {
  const g = pureCtx(fakeStorage());
  expect(J(g, 'startScreenShow()')).toEqual({ ok: false, shown: false, reason: 'no-document' });
  expect(ev(g, 'startScreenIsShowing()')).toBe(false);
  expect(J(g, 'startScreenDismiss()')).toEqual({ ok: true, dismissed: false });
});

test('显示与进入：夜景真画、回车继续、淡出后监听与滚动全释放', () => {
  const st = fakeStorage({ twin_save_v1: saveRaw() });
  const d = domCtx({ storage: st });
  let continued = null;
  d.ctx.__onContinue = info => { continued = info; };
  const r = J(d.ctx, 'startScreenShow({ onContinue: __onContinue })');
  expect(r).toMatchObject({ ok: true, shown: true });
  expect(r.info).toMatchObject({ state: 'ok', stores: 8 });
  const el = d.overlay();
  expect(el).not.toBeNull();
  expect(el.innerHTML).toContain('继续经营');
  expect(el.innerHTML).toContain('v3.11');              // 版本号读 TWIN_GAME_VERSION
  expect(d.calls.fillRect).toBeGreaterThan(100);        // 楼群窗光招牌真画了
  expect(d.calls.texts).toContain('行无疆');            // 招牌字真画了
  expect(d.raf.requested).toBe(0);                      // 减少动态：不跑动画
  expect(d.body.style.overflow).toBe('hidden');
  expect(J(d.ctx, 'startScreenShow()').reason).toBe('already-showing'); // 不叠第二层
  d.key('Enter');
  expect(continued).toMatchObject({ state: 'ok', stores: 8 });
  expect(d.overlay()).toBeNull();                       // 减少动态直接移除
  expect(d.body.style.overflow).toBe('');
  expect(d.docListeners.keydown || []).toHaveLength(0); // 键盘监听已摘
  expect(ev(d.ctx, 'startScreenIsShowing()')).toBe(false);
});

test('开始经营二次确认：Esc 先退回、回车不误确认、亲手点才重开', () => {
  const st = fakeStorage({ twin_save_v1: saveRaw() });
  const d = domCtx({ storage: st });
  let newGames = 0;
  d.ctx.__onNew = () => { newGames++; return { ok: true }; };
  ev(d.ctx, 'startScreenShow({ onNewGame: __onNew })');
  const el = d.overlay();
  el.querySelector('[data-ss="start"]').click();
  expect(el.querySelector('[data-ss="confirm"]').hidden).toBe(false);
  expect(el.querySelector('[data-ss="actions"]').hidden).toBe(true);
  d.key('Enter');                                       // 确认态回车不算数
  expect(newGames).toBe(0);
  d.key('Escape');                                      // Esc 先退回入口
  expect(el.querySelector('[data-ss="confirm"]').hidden).toBe(true);
  expect(d.overlay()).not.toBeNull();
  el.querySelector('[data-ss="start"]').click();
  el.querySelector('[data-ss="confirm-no"]').click();
  expect(newGames).toBe(0);
  el.querySelector('[data-ss="start"]').click();
  el.querySelector('[data-ss="confirm-yes"]').click();
  expect(newGames).toBe(1);
  expect(d.overlay()).toBeNull();
});

test('重开钩子失败：停留在启动屏明说，记录还在', () => {
  const st = fakeStorage({ twin_save_v1: saveRaw() });
  const d = domCtx({ storage: st });
  d.ctx.__onNew = () => ({ ok: false });
  ev(d.ctx, 'startScreenShow({ onNewGame: __onNew })');
  const el = d.overlay();
  el.querySelector('[data-ss="start"]').click();
  el.querySelector('[data-ss="confirm-yes"]').click();
  expect(d.overlay()).not.toBeNull();
  const notice = el.querySelector('[data-ss="notice"]');
  expect(notice.hidden).toBe(false);
  expect(notice.textContent).toContain('经营记录还好好地在');
  d.key('Escape');                                      // 还能 Esc 继续经营进去
  expect(d.overlay()).toBeNull();
});

test('无存档与坏档：开始经营是主按钮，坏档也要确认才覆盖', () => {
  const fresh = domCtx({ storage: fakeStorage() });
  let news = 0;
  fresh.ctx.__onNew = () => { news++; return { ok: true }; };
  const r1 = J(fresh.ctx, 'startScreenShow({ onNewGame: __onNew })');
  expect(r1.info.state).toBe('none');
  expect(fresh.overlay().innerHTML).not.toContain('继续经营');
  fresh.key('Enter');                                   // 无档回车直接开始
  expect(news).toBe(1);
  expect(fresh.overlay()).toBeNull();

  const broken = domCtx({ storage: fakeStorage({ twin_save_v1: '{oops' }) });
  let news2 = 0;
  broken.ctx.__onNew = () => { news2++; return { ok: true }; };
  const r2 = J(broken.ctx, 'startScreenShow({ onNewGame: __onNew })');
  expect(r2.info.state).toBe('broken');
  expect(broken.overlay().innerHTML).toContain('读不出来');
  broken.key('Escape');                                 // Esc 不直接覆盖坏档
  expect(news2).toBe(0);
  expect(broken.overlay().querySelector('[data-ss="confirm"]').hidden).toBe(false);
  broken.overlay().querySelector('[data-ss="confirm-yes"]').click();
  expect(news2).toBe(1);
});

test('加载时抄存档：启动种子写的新档不冒充老记录，坏档不被顶掉', () => {
  const st = fakeStorage();
  const d = domCtx({ storage: st });
  st.setItem('twin_save_v1', saveRaw());                // 模拟 save.js 种子后写档
  expect(J(d.ctx, 'startScreenShow()').info.state).toBe('none');

  const st2 = fakeStorage({ twin_save_v1: '{broken' });
  const d2 = domCtx({ storage: st2 });
  st2.setItem('twin_save_v1', saveRaw());               // 模拟坏档被种子顶掉
  expect(J(d2.ctx, 'startScreenShow()').info.state).toBe('broken');
});

test('以后直接进入：勾上记住、自动显示跳过、恢复后重新显示', () => {
  const st = fakeStorage({ twin_save_v1: saveRaw() });
  const d = domCtx({ storage: st });
  ev(d.ctx, 'startScreenShow()');
  const box = d.overlay().querySelector('[data-ss="skip"]');
  box.checked = true;
  (box._listeners.change || []).forEach(fn => fn({}));
  expect(st._map.get('twin_startscreen_pref_v1')).toBe('{"skip":true}');
  d.key('Escape');
  expect(J(d.ctx, 'startScreenShow()')).toMatchObject({ shown: false, reason: 'pref-skip' });
  expect(J(d.ctx, 'startScreenShow({ force: true })').shown).toBe(true); // 强开仍可
  d.key('Escape');
  ev(d.ctx, 'startScreenResetPref()');                  // 设置里恢复
  expect(J(d.ctx, 'startScreenShow()').shown).toBe(true);

  // 自动显示：勾过直接进入的玩家打开游戏不被拦
  const auto = domCtx({ storage: st, manual: false });
  expect(auto.overlay()).not.toBeNull();                // 恢复后自动显示
  const stSkip = fakeStorage({
    twin_save_v1: saveRaw(), twin_startscreen_pref_v1: '{"skip":true}',
  });
  const autoSkip = domCtx({ storage: stSkip, manual: false });
  expect(autoSkip.overlay()).toBeNull();
});

test('默认重新开始与待办标记：删档记标记；没生效明说；已生效直接放行', () => {
  const st = fakeStorage({ twin_save_v1: saveRaw() });
  const g = pureCtx(st);
  expect(J(g, 'startScreenDefaultNewGame()')).toEqual({ ok: true, reloading: false });
  expect(st._map.has('twin_save_v1')).toBe(false);
  expect(ev(g, 'startScreenNewGamePending()')).toBe(true);

  // 守卫没接上：刷新回来旧档还在 → 明说并清标记
  const st2 = fakeStorage({
    twin_save_v1: saveRaw(), twin_startscreen_newgame_v1: '1',
  });
  const d2 = domCtx({ storage: st2 });
  ev(d2.ctx, 'startScreenShow()');
  const notice = d2.overlay().querySelector('[data-ss="notice"]');
  expect(notice.hidden).toBe(false);
  expect(notice.textContent).toContain('重新开始没有生效');
  expect(st2._map.has('twin_startscreen_newgame_v1')).toBe(false);

  // 守卫接上了：启动流程已清标记开新局 → 不再拦一次
  const st3 = fakeStorage({
    twin_save_v1: saveRaw(), twin_startscreen_newgame_v1: '1',
  });
  const d3 = domCtx({ storage: st3 });
  st3.removeItem('twin_startscreen_newgame_v1');        // 模拟启动流程消费标记
  expect(J(d3.ctx, 'startScreenShow()'))
    .toEqual({ ok: true, shown: false, reason: 'new-game-entered' });
  expect(d3.overlay()).toBeNull();
});

test('动画封顶与释放：非减少动态才跑帧，进入即取消', () => {
  const st = fakeStorage({ twin_save_v1: saveRaw() });
  const d = domCtx({ storage: st, reduced: false });
  ev(d.ctx, 'startScreenShow()');
  expect(d.raf.requested).toBeGreaterThanOrEqual(1);
  expect(d.calls.drawImage).toBeGreaterThanOrEqual(1);  // 静态层贴图打底
  ev(d.ctx, 'startScreenDismiss()');
  expect(d.raf.cancelled).toBeGreaterThanOrEqual(1);
  expect(d.overlay().classList.contains('ss-leaving')).toBe(true); // 淡出中
});
