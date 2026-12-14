/* twin v2.89 全面深查 B 组修复回归（边界损坏数据/存档兼容/
 * 导出只读/性能预算）。清单必查面 4/5/9/11 + 排版记住专项：
 * B1 过期未结算记录挤掉刚付钱的新活动（答谢周/家属日/试吃日
 *    及同族店庆/晚档/团餐）：清洗截断先保正在办的、过期另留
 *    一份等日推进结算，不再整笔蒸发；
 * B2 三版新状态 history/active 残缺清洗：未知大字段丢弃、数值
 *    封顶、未来日期历史整条丢弃、baselineRev 不到天文数；
 * B3 原型键店号：__proto__ 店的记录真落档、constructor/toString
 *    假店记录读档清掉不串档；
 * B4 satDays 与 satThrough 对齐，历史满意度总量不翻倍；
 * B5 超长 active/lastStart 清洗先收界，不逐条洗十万假键；
 * B6 排版记住：坏表样子（原型键/超长/非数宽/非正经列号）丢弃，
 *    保存去重、拖动中不反复写、松手写一次；
 * 干净面锁定：极旧档清新状态不串档、往返一致、排版键不进存档、
 * 导出只读与公式注入、满额活动+满历史日推进不卡。
 * 存档 format 仍 1、旧档可读、清洗不编数。 */
import { test, expect } from 'vitest';
import { runInContext, createContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function soGame() {
  const g = createGame(); load(g, 'storeops/storeops.js');
  ev(g, `GAME.state.stores.list = [1,2,3,4,5].map(function (i) {
      return { id: i, name: '行无疆·店' + i, city: '广州', mgr: '店长', area: 160,
        seats: 50, health: 90, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5000 }; });
    GAME.mut.money.earn(1000000, '深测注资');`);
  put(g, 'custAddImpulse', () => {});
  return g;
}
const expired3 = tier => `{
  '1': { id: 1, storeId: 1, tier: '${tier}', startDay: 100, endDay: 106 },
  '2': { id: 2, storeId: 2, tier: '${tier}', startDay: 110, endDay: 116 },
  '3': { id: 3, storeId: 3, tier: '${tier}', startDay: 120, endDay: 126 } }`;

/* ---------------- B1 过期记录挤掉新活动 ---------------- */
test.each([
  ['thanks', 'storeThanksStart', 'simple'],
  ['kin', 'storeKinStart', 'simple'],
  ['taste', 'storeTasteStart', 'simple'],
  ['anniv', 'storeAnnivStart', 'simple'],
  ['night', 'storeNightStart', 'late'],
])('B1 %s：3 条过期未结算不挤掉刚付钱的新活动，日推进后新活动还在、过期进历史', (key, start, tier) => {
  const g = soGame();
  ev(g, `GAME.state.storeops = { seq: 0, log: [], _day: 214,
    ${key}: { seq: 9, active: ${expired3(tier)},
      lastStart: { '1': 100, '2': 110, '3': 120 }, history: [] } };`);
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, `${start}(4, '${tier}').ok`)).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBeLessThan(cash0);
  ev(g, 'storeOpsDayTick(214)');
  const st = J(g, `GAME.state.storeops.${key}`);
  expect(Object.keys(st.active)).toEqual(['4']); /* 新活动没被截断吃掉 */
  expect(st.history.length).toBe(3); /* 过期的照常结算进历史 */
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[3], 214)')).toBeGreaterThan(1);
});

test('B1 banquet：4 单过期未结算不挤掉新订的团餐', () => {
  const g = soGame();
  ev(g, `GAME.state.storeops = { seq: 0, log: [], _day: 214,
    banquet: { seq: 9, active: {
      '1': { id: 1, storeId: 1, tier: 'half', bookDay: 100, eventDay: 102 },
      '2': { id: 2, storeId: 2, tier: 'half', bookDay: 110, eventDay: 112 },
      '3': { id: 3, storeId: 3, tier: 'half', bookDay: 120, eventDay: 122 },
      '5': { id: 5, storeId: 5, tier: 'half', bookDay: 130, eventDay: 132 } },
      lastBook: { '1': 100, '2': 110, '3': 120, '5': 130 }, history: [] } };`);
  expect(ev(g, "storeBanquetStart(4, 'half').ok")).toBe(true);
  ev(g, 'storeOpsDayTick(214)');
  const st = J(g, 'GAME.state.storeops.banquet');
  expect(Object.keys(st.active)).toEqual(['4']);
  expect(st.history.length).toBe(4);
});

/* ---------------- B2 history/active 残缺清洗 ---------------- */
test('B2 三版新状态 history：大字段丢弃、数值封顶、未来日期整条丢弃', () => {
  const g = soGame();
  ev(g, `var blob = 'z'.repeat(1000000);
    GAME.state.storeops = { seq: 0, log: [], _day: 214,
      thanks: { seq: 1, active: {}, lastStart: {}, history: [
        { id: 1, storeId: 1, tier: 'simple', status: '已办完', startDay: 200,
          endDay: 206, doneDay: 207, cost: 1e308, baselineRev: 1e308,
          avgRev: 1e308, revDays: 999, repDelta: 999, blob: blob,
          note: 'n'.repeat(100000) },
        { id: 2, storeId: 1, tier: 'simple', startDay: 1000000000,
          endDay: 1000000006, doneDay: 1000000007, cost: 2500 } ] },
      kin: { seq: 1, active: {}, lastStart: {}, history: [
        { id: 1, storeId: 1, tier: 'simple', startDay: 200, endDay: 206,
          doneDay: 207, cost: 1e308, satGainTotal: 999, blob: blob } ] },
      taste: { seq: 1, active: {}, lastStart: {}, history: [
        { id: 1, storeId: 1, tier: 'simple', startDay: 200, endDay: 204,
          doneDay: 205, cost: 1e308, repDelta: -999, satDropTotal: 999,
          blob: blob } ] } };
    storeOpsRestore();`);
  const th = J(g, 'GAME.state.storeops.thanks.history');
  expect(th.length).toBe(1); /* 未来日期那条整条丢弃 */
  expect(th[0].blob).toBeUndefined();
  expect(th[0].cost).toBeLessThanOrEqual(1e12);
  expect(th[0].baselineRev).toBeLessThanOrEqual(1e12);
  expect(th[0].avgRev).toBeLessThanOrEqual(1e12);
  expect(th[0].repDelta).toBeLessThanOrEqual(2);
  expect(th[0].revDays).toBeLessThanOrEqual(366);
  expect(th[0].note.length).toBeLessThanOrEqual(256);
  const kin = J(g, 'GAME.state.storeops.kin.history[0]');
  expect(kin.blob).toBeUndefined();
  expect(kin.cost).toBeLessThanOrEqual(1e12);
  expect(kin.satGainTotal).toBeLessThanOrEqual(10);
  const ta = J(g, 'GAME.state.storeops.taste.history[0]');
  expect(ta.blob).toBeUndefined();
  expect(ta.repDelta).toBeGreaterThanOrEqual(-2);
  expect(ta.satDropTotal).toBeLessThanOrEqual(10);
  expect(ev(g, 'JSON.stringify(GAME.state.storeops).length')).toBeLessThan(100000);
});

test('B2 active 残缺：未知大字段丢弃、baselineRev 封顶、id/status 收界', () => {
  const g = soGame();
  ev(g, `GAME.state.storeops = { seq: 0, log: [], _day: 214,
    thanks: { seq: 1, lastStart: { '1': 214 }, history: [], active: {
      '1': { id: 'x'.repeat(100000), storeId: 1, tier: 'simple',
        status: 'y'.repeat(100000), startDay: 214, endDay: 220,
        baselineRev: 1e308, blob: 'z'.repeat(1000000) } } } };
    storeOpsRestore();`);
  const rec = J(g, "GAME.state.storeops.thanks.active['1']");
  expect(rec.blob).toBeUndefined();
  expect(rec.baselineRev).toBeLessThanOrEqual(1e9);
  expect(typeof rec.id).toBe('number');
  expect(rec.status.length).toBeLessThanOrEqual(16);
  expect(ev(g, 'JSON.stringify(GAME.state.storeops).length')).toBeLessThan(100000);
});

/* ---------------- B3 原型键店号 ---------------- */
test('B3 __proto__ 店试吃日：记录真落档、往返不丢、冷却在；假店原型键清掉', () => {
  const g = soGame();
  ev(g, `GAME.state.stores.list.push({ id: '__proto__', name: '行无疆·怪店',
      city: '广州', mgr: '店长', area: 160, seats: 50, health: 90, rating: 4.6,
      status: '营业中', cert: '齐全', revenue: 5000 });
    GAME.state.storeops = { seq: 0, log: [], _day: 214,
      taste: { seq: 0, lastStart: {}, history: [], active: {
        'constructor': { id: 1, storeId: 'constructor', tier: 'simple',
          startDay: 214, endDay: 218 },
        'toString': { id: 2, storeId: 'toString', tier: 'simple',
          startDay: 214, endDay: 218 } } } };
    storeOpsRestore();`);
  expect(ev(g, 'Object.keys(GAME.state.storeops.taste.active).length')).toBe(0);
  expect(ev(g, "storeTasteStart('__proto__', 'simple').ok")).toBe(true);
  const round = J(g, 'GAME.state.storeops.taste');
  expect(Object.keys(round.active)).toEqual(['__proto__']);
  expect(Object.keys(round.lastStart)).toEqual(['__proto__']);
  expect(ev(g, "storeTastePlan('__proto__', 'simple').ok")).toBe(false);
  expect({}.storeId).toBeUndefined(); /* 没污染原型 */
});

/* ---------------- B4 satDays 对齐 ---------------- */
test('B4 satDays 预填满格不翻倍：试吃/家属历史满意度总量封顶真实天数', () => {
  const g = soGame();
  ev(g, `GAME.state.sim2.emp3 = { staff: { 1: [
      { id: 'e1', role: 'server', satisfaction: 70 } ] } };
    GAME.state.storeops = { seq: 0, log: [], _day: 214,
      taste: { seq: 1, lastStart: { '1': 210 }, history: [], active: {
        '1': { id: 1, storeId: 1, tier: 'lively', startDay: 210, endDay: 214,
          cost: 4000, traffic: 1.04, repEst: 1, satThrough: 209, satDays: 5 } } } };
    storeOpsRestore(); storeOpsDayTick(215);`);
  expect(ev(g, 'GAME.state.storeops.taste.history[0].satDropTotal')).toBe(2);
});

/* ---------------- B5 超长清洗收界 ---------------- */
test('B5 十万假键 active/lastStart：清洗快、真记录留住', () => {
  const g = soGame();
  ev(g, `var act = { '1': { id: 1, storeId: 1, tier: 'simple',
        startDay: 214, endDay: 220 } }, ls = { '1': 214 };
    for (var i = 0; i < 100000; i++) {
      act['f' + i] = { storeId: 'f' + i, tier: 'simple', startDay: 200, endDay: 206 };
      ls['f' + i] = 200;
    }
    GAME.state.storeops = { seq: 0, log: [], _day: 214,
      thanks: { seq: 1, active: act, lastStart: ls, history: [] } };`);
  const t0 = performance.now();
  ev(g, 'storeOpsRestore()');
  expect(performance.now() - t0).toBeLessThan(200);
  expect(ev(g, 'Object.keys(GAME.state.storeops.thanks.active).join()')).toBe('1');
  expect(ev(g, 'Object.keys(GAME.state.storeops.thanks.lastStart).join()')).toBe('1');
});

/* ---------------- 干净面：存档/导出/满额推进 ---------------- */
const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8')
  .split('/* v2.5：以下启动尾行')[0];
function saveGame() {
  const g = createGame(); load(g, 'sim.js'); load(g, 'twinsave.js');
  runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' }); load(g, 'storeops/storeops.js');
  return g;
}
function memStorage() {
  const m = {};
  return { _map: m, getItem(k) { return k in m ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); }, removeItem(k) { delete m[k]; } };
}

test('存档：极旧档清三版新状态不串档、往返一致不种子、排版键不进档', () => {
  const g = saveGame();
  const st = memStorage(); put(g, '__st', st); ev(g, 'twinSaveBoot(__st)');
  const p = JSON.parse(st._map['twin_save_v1']);
  ev(g, `GAME.state.storeops = {
    thanks: { seq: 1, active: {}, lastStart: { '1': 214 }, history: [] },
    kin: { seq: 1, active: {}, lastStart: {}, history: [] },
    taste: { seq: 1, active: {}, lastStart: {}, history: [] } };`);
  const old = { format: 1, version: 'v1.0',
    game: { time: p.game.time, money: p.game.money, stores: p.game.stores } };
  put(g, '__raw', JSON.stringify(old));
  expect(J(g, 'twinSaveRestorePayload(JSON.parse(__raw))').ok).toBe(true);
  expect(ev(g, 'GAME.state.storeops')).toBeUndefined();
  /* 往返：只办过答谢周，家属日/试吃日不被种子出来 */
  ev(g, `GAME.state.storeops = { seq: 0, log: [], _day: 214,
    thanks: { seq: 1, active: {}, lastStart: { '1': 200 }, history: [
      { id: 1, storeId: 1, tier: 'simple', status: '已办完', startDay: 200,
        endDay: 206, doneDay: 207, cost: 2500, baselineRev: 5000,
        avgRev: 5500, revDays: 7, repDelta: 1 } ] } };`);
  const built = ev(g, 'JSON.stringify(twinSaveBuildPayload())');
  expect(built).not.toContain('twin_ui_');
  const g2 = saveGame(); put(g2, '__raw', built);
  expect(J(g2, 'twinSaveRestorePayload(JSON.parse(__raw))').ok).toBe(true);
  expect(J(g2, 'GAME.state.storeops.thanks.history').length).toBe(1);
  expect(ev(g2, '!!GAME.state.storeops.kin')).toBe(false);
  expect(ev(g2, '!!GAME.state.storeops.taste')).toBe(false);
});

test('导出只读与公式注入复核：创始人确认导出不播种、危险打头加记号', () => {
  const g = createGame(); load(g, 'founder/founder.js'); load(g, 'founder/founder2.js');
  ev(g, `GAME.state.founderLife = { legacy: { succession: { majorConfirmLog: [
    { day: 214, kind: 'acquire', label: ' =2+2', amountYuan: 100, note: '|cmd', mode: 'backstage' },
    { day: 214, kind: 'acquire', label: '\\t@SUM(A1)', amountYuan: 1e308, note: '%x', mode: 'backstage' } ] } } };`);
  const before = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  const exp = J(g, "fdr2MajorConfirmExport('csv')");
  expect(exp.ok).toBe(true);
  expect(exp.content).toContain("' =2+2");
  expect(exp.content).toContain("'|cmd");
  expect(exp.content).not.toContain('e+308');
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(before);
});

test('满额活动+满历史日推进不卡：三系统各 3 家在办、60 条历史', () => {
  const g = soGame();
  ev(g, `function mkHist() { var h = []; for (var i = 0; i < 60; i++)
      h.push({ id: i, storeId: 1, tier: 'simple', startDay: 100, endDay: 106,
        doneDay: 107, cost: 2500, repDelta: 1 }); return h; }
    function mkAct(days) { var a = {}; [1,2,3].forEach(function (id) {
      a[String(id)] = { id: id, storeId: id, tier: 'simple', startDay: 214,
        endDay: 214 + days - 1, satThrough: 213, satDays: 0,
        baselineRev: 5000, revSum: 0, revDays: 0, revThrough: 0 }; }); return a; }
    GAME.state.storeops = { seq: 0, log: [], _day: 214,
      thanks: { seq: 9, active: mkAct(7), lastStart: {}, history: mkHist() },
      kin: { seq: 9, active: mkAct(7), lastStart: {}, history: mkHist() },
      taste: { seq: 9, active: mkAct(5), lastStart: {}, history: mkHist() } };`);
  const t0 = performance.now();
  ev(g, 'storeOpsDayTick(215)');
  expect(performance.now() - t0).toBeLessThan(50);
});

/* ---------------- B6 排版记住 ---------------- */
const UI_SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');
function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', title: '', textContent: '',
    innerHTML: '', style: {}, children: [], parentNode: null, dataset: {},
    attrs: {}, colSpan: 1, offsetWidth: 140, _cls: new Set(), _listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    insertBefore(c, ref) {
      const i = el.children.indexOf(ref); c.parentNode = el;
      if (i < 0) el.children.push(c); else el.children.splice(i, 0, c); return c;
    },
    addEventListener(t, fn) { (el._listeners[t] = el._listeners[t] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] != null ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    fire(t, e) { (el._listeners[t] || []).forEach(f => f(e || { target: el })); },
    click() { el.fire('click', { target: el }); },
  };
  Object.defineProperty(el, 'firstChild', { get() { return el.children[0] || null; } });
  Object.defineProperty(el, 'className', {
    get() { return [...el._cls].join(' '); },
    set(v) { el._cls = new Set(String(v || '').split(/\s+/).filter(Boolean)); },
  });
  el.classList = {
    add(...cs) { cs.forEach(c => el._cls.add(c)); },
    remove(...cs) { cs.forEach(c => el._cls.delete(c)); },
    contains(c) { return el._cls.has(c); }, toggle() {},
  };
  return el;
}
function loadUI(storage) {
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  const queueHost = fakeEl('div'); queueHost.id = 'immQueueHost';
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  body.appendChild(sheetBody);
  const table = fakeEl('table'); table.className = 'pl';
  const tbody = fakeEl('tbody'); table.appendChild(tbody);
  const headRow = fakeEl('tr');
  const ths = ['门店', '昨日营收', '客流'].map(h => {
    const th = fakeEl('th'); th.textContent = h; headRow.appendChild(th); return th;
  });
  tbody.appendChild(headRow);
  [['广州1店', '¥9,800', '320']].forEach(cells => {
    const tr = fakeEl('tr');
    cells.forEach(c => { const td = fakeEl('td'); td.textContent = c; tr.appendChild(td); });
    tbody.appendChild(tr);
  });
  body.appendChild(table);
  const walk = (root, out) => { (root.children || []).forEach(c => { out.push(c); walk(c, out); }); return out; };
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null,
    createElement: t => fakeEl(t),
    getElementById: id => [rail, queueHost, sheetBody].find(e => e.id === id)
      || head.children.find(c => c.id === id) || walk(body, []).find(c => c.id === id) || null,
    querySelector: () => null,
    querySelectorAll: sel => sel === 'table.pl'
      ? walk(body, []).filter(c => c.tagName === 'TABLE' && c._cls.has('pl')) : [],
    addEventListener() {}, removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = { console, document, MutationObserver: FakeMO, setTimeout, clearTimeout,
    setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: false, media: q }), localStorage: storage };
  ctx.window = ctx; createContext(ctx);
  runInContext(UI_SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, table, ths, grip: th => th.children.find(c => c._cls.has('ui-col-grip')) };
}
const uev = (g, code) => runInContext(code, g.ctx);

test('B6 排版记住坏记录：原型键/超长表样子丢弃、宽钳回 56–480，原型不污染', () => {
  const st = { map: new Map(), getItem(k) { return this.map.get(k) ?? null; },
    setItem(k, v) { this.map.set(k, String(v)); }, removeItem(k) { this.map.delete(k); } };
  const g = loadUI(st);
  const r = uev(g, `uiPrefSanitizeCols(JSON.parse(${JSON.stringify(JSON.stringify({
    '__proto__': { 0: 200 },
    ['x'.repeat(5000)]: { 0: 200 },
    '门店\u0001昨日营收': { 0: true, 1: [200], 2: '200', 3: 220 },
  }))}))`);
  g.ctx.__r = r;
  expect(uev(g, 'Object.getPrototypeOf(__r) === Object.prototype')).toBe(true);
  expect(Object.keys(r)).toEqual(['门店\u0001昨日营收']);
  Object.values(r['门店\u0001昨日营收']).forEach(w => {
    expect(w).toBeGreaterThanOrEqual(56); expect(w).toBeLessThanOrEqual(480);
  });
  expect(r['门店\u0001昨日营收'][3]).toBe(220);
});

test('B6 排版记住保存去重：重复摆同宽/反复扫表不反复写，拖动松手才写一次', () => {
  let writes = 0;
  const st = { map: new Map(), getItem(k) { return this.map.get(k) ?? null; },
    setItem(k, v) { writes++; this.map.set(k, String(v)); },
    removeItem(k) { this.map.delete(k); } };
  const g = loadUI(st);
  uev(g, 'uiLayoutPrefRestore()');
  uev(g, 'uiColApply')(g.table, 0, 200);
  const afterFirst = writes;
  expect(afterFirst).toBeGreaterThan(0);
  uev(g, 'uiColApply')(g.table, 0, 200);
  uev(g, 'uiColScan()'); uev(g, 'uiColScan()'); uev(g, 'uiColScan()');
  expect(writes).toBe(afterFirst); /* 没变化就不写 */
  /* 拖动：移动中只摆样子不落键，松手写一次最终宽 */
  expect(uev(g, 'uiColOnDown')({ target: g.grip(g.ths[0]), button: 0, clientX: 200, preventDefault() {} }))
    .toBe('col-drag-start');
  uev(g, 'uiColOnMove')({ clientX: 230, buttons: 1 });
  uev(g, 'uiColOnMove')({ clientX: 290, buttons: 1 });
  expect(writes).toBe(afterFirst);
  uev(g, 'uiColOnUp')();
  expect(writes).toBe(afterFirst + 1);
  expect(JSON.parse(st.map.get('twin_ui_col_widths_v1'))).toEqual(
    { ['门店\u0001昨日营收\u0001客流']: { 0: 230 } });
});
