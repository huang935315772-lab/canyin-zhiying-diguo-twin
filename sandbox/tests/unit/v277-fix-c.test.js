/* twin v2.77 修复组 2（品牌/存档/海外/UI）回归：
 * C1 brands 与 abtest 同页双加载互不覆盖、日结各跑一遍、旧档两边都读；
 * C3 待办面板可关（收起钮/Esc/铃铛再点）；UI 执行按钮防连点；
 * B2/B3/B15 存档防串档补项；B13/B14 海外归档对账与体积；
 * C5 城市发展副标题不再是功能清单。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
const load = (g, f) => runInContext(read(f), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('C1 双加载：多品牌与品牌活动各是各的，日结各跑一遍不重跑', () => {
  const g = createGame();
  load(g, 'brands/brands.js');       /* twin 拼版顺序：brands 先 */
  load(g, 'marketing/abtest.js');    /* abtest 后 */
  ev(g, `seedTalent(); GAME.state.money.cash = 5000000;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', revenue: 9000, health: 90, rating: 4.4, staff: 10, seats: 80 },
      { id: 101, name: '老广记·海岸城店', city: '深圳', kind: '粤菜', revenue: 6100, health: 84, rating: 4.4, staff: 10, seats: 60, status: '营业中' }];`);
  /* 多品牌那套没被覆盖 */
  expect(ev(g, 'brandState().list.some(b => b.id === "main")')).toBe(true);
  expect(ev(g, 'BRAND_PARAMS.assetNeutral')).toBe(55);
  expect(ev(g, 'brandsMatrixHTML()')).toContain('集团的品牌');
  /* 品牌活动那套在自己的名字下 */
  expect(ev(g, 'AB_BRAND_PARAMS.factorCap')).toBe(1.35);
  expect(ev(g, 'abBrandHasState()')).toBe(false);
  const promo = J(g, `GAME.mut.brand.bookPromo('secondHalf', { days: 7 })`);
  expect(promo.ok).toBe(true);
  expect(ev(g, 'abBrandState().promos.length')).toBe(1);
  /* 集团的品牌页与定位调整可达 */
  const h = { brandId: 'acq-lgj', name: '老广记', kind: '粤菜',
    positioning: '社区店', priceIdx: 1, quality: 72, segAffinity: {},
    storeIds: [101], storeCount: 1, recentPL: 1, keyPeople: ['x'],
    menuKeep: [], reviewNote: '', earnoutRef: null };
  expect(J(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`).ok).toBe(true);
  expect(ev(g, 'brandsCardsHTML()')).toContain('data-brand-act="set-stance"');
  expect(J(g, `brandSetStance('acq-lgj', 'premium')`).ok).toBe(true);
  /* 日结：品牌活动推进一天只记一遍，多品牌日结也跑 */
  const day = ev(g, 'GAME.state.time.day');
  ev(g, `GAME.state.time.day = ${day + 1}; abDayTick(${day + 1}); brandDayTick(${day + 1});`);
  expect(ev(g, 'abBrandState()._day')).toBe(day + 1);
  expect(ev(g, 'brandState()._day')).toBe(day + 1);
  const logLen = ev(g, 'abBrandState().log.length');
  ev(g, `abDayTick(${day + 1}); brandDayTick(${day + 1});`); /* 同日再调不重记 */
  expect(ev(g, 'abBrandState().log.length')).toBe(logLen);
  /* 来客一项真跑（不再恒 1 的静默关闭）：主品牌家底分决定数值、有限 */
  const f = ev(g, 'brandDailyFlowFactor(GAME.state.stores.list[0])');
  expect(Number.isFinite(f)).toBe(true);
});

test('C1 旧档兼容：brands 与 abtest.brand 两边数据都读得回', () => {
  const g = createGame();
  load(g, 'twinsave.js'); load(g, 'save.js');
  load(g, 'brands/brands.js'); load(g, 'marketing/abtest.js');
  ev(g, 'seedTalent(); enrichEMP(); GAME.state.money.cash = 5000000;');
  ev(g, `GAME.mut.brand.bookPromo('memberDay', { days: 7 });`);
  const p = J(g, 'twinSaveBuildPayload()');
  expect(p.game.abtest.brand.promos.length).toBe(1);
  const g2 = createGame();
  load(g2, 'twinsave.js'); load(g2, 'save.js');
  load(g2, 'brands/brands.js'); load(g2, 'marketing/abtest.js');
  ev(g2, 'seedTalent(); enrichEMP();');
  ev(g2, `globalThis.__p = ${JSON.stringify(p)}`);
  expect(J(g2, 'twinSaveRestorePayload(__p)').ok).toBe(true);
  expect(ev(g2, 'abBrandState().promos.length')).toBe(1);
  expect(ev(g2, 'brandState().list.some(b => b.id === "main")')).toBe(true);
  expect(ev(g2, 'brandsMatrixHTML()')).toContain('集团的品牌');
});

/* ---- 假 DOM（仿 v277-audit-c） ---- */
function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '', title: '',
    textContent: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, value: '', placeholder: '', type: '',
    disabled: false,
    _cls: new Set(), _listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    click() { el.fire('click', { target: el }); },
    focus() {}, scrollIntoView() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] != null ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    fire(type, e) { (el._listeners[type] || []).forEach(f => f(e || { target: el })); },
  };
  let html = '';
  Object.defineProperty(el, 'innerHTML', {
    get() { return html; },
    set(v) { html = v; if (v === '') el.children = []; },
  });
  el.classList = {
    add(...cs) { cs.forEach(c => el._cls.add(c)); },
    remove(...cs) { cs.forEach(c => el._cls.delete(c)); },
    contains(c) { return el._cls.has(c); },
    toggle() {},
  };
  return el;
}
function uiWorld() {
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  const host = fakeEl('div'); host.id = 'immQueueHost';
  const bell = fakeEl('button'); bell.id = 'immBell';
  const byId = { rail, immQueueHost: host, immBell: bell };
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null,
    createElement: t => fakeEl(t),
    getElementById: id => byId[id]
      || head.children.find(c => c.id === id)
      || body.children.find(c => c.id === id)
      || rail.children.find(c => c.id === id) || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const timers = [];
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: false, media: q }),
    GAME: { sel: { storeList: () => [] } },
    DEPTS: [],
    openSheet() {}, renderSection() {}, closeSheet() {}, deptWorkbench() {},
    $: () => fakeEl('div'),
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(read('immersion-ui.js'), ctx, { filename: 'immersion-ui.js' });
  return { ctx, host, bell, timers };
}

test('C3 待办面板可关：收起钮在面板上、铃铛再点收、Esc 收', () => {
  const { ctx, host } = uiWorld();
  const html = runInContext(
    `immQueueListUI([{ id: 'x', kind: 'ask', title: '店长来请示', speaker: { name: '何丽娜', role: '店长' } }])`, ctx);
  expect(html).toContain('data-imm-qclose');
  expect(html).toContain('收起');
  /* 铃铛开关：开着再点（无类别）收起 */
  host.innerHTML = html;
  expect(runInContext('immQueueIsOpen()', ctx)).toBe(true);
  expect(runInContext('immOpenQueue()', ctx)).toBe('queue-close');
  expect(host.innerHTML).toBe('');
  /* Esc 收清单（小卡/弹窗都不在时） */
  host.innerHTML = html;
  const esc = { key: 'Escape', target: { tagName: 'BODY' },
    preventDefault() {}, stopPropagation() {} };
  expect(runInContext('uiKeysOnKey', ctx)(esc)).toBe('queue-close');
  expect(host.innerHTML).toBe('');
  /* 快速跳转开着时 ?/Esc 不叠开小卡 */
  const byIdDoc = runInContext('document', ctx);
  const quick = fakeEl('div'); quick.id = 'uiQuickGo';
  const origGet = byIdDoc.getElementById;
  byIdDoc.getElementById = id => (id === 'uiQuickGo' ? quick : origGet(id));
  const q = { key: '?', target: { tagName: 'BODY' },
    preventDefault() {}, stopPropagation() {} };
  expect(runInContext('uiKeysOnKey', ctx)(q)).toBe(null);
});

test('UI 防连点：执行按钮点后办理中禁用、连点拦下、到时恢复', () => {
  const { ctx, timers } = uiWorld();
  const btn = fakeEl('button');
  btn.className = 'actBtn'; btn.innerHTML = '批准发放';
  const e = { target: btn, preventDefault() {}, stopPropagation() {},
    stopImmediatePropagation() {} };
  expect(runInContext('uiBusyMark', ctx)(e)).toBe('busy-mark');
  expect(btn.disabled).toBe(true);
  expect(btn.innerHTML).toBe('办理中…');
  expect(runInContext('uiBusyGuard', ctx)(e)).toBe('busy-block');
  /* 到时恢复原样 */
  timers.forEach(t => t.fn());
  expect(btn.disabled).toBe(false);
  expect(btn.innerHTML).toBe('批准发放');
  expect(runInContext('uiBusyGuard', ctx)(e)).toBe(null);
  /* 页签/收起不拦 */
  const tab = fakeEl('button');
  tab.className = 'actBtn'; tab.dataset.immQcat = 'all'; tab.innerHTML = '全部';
  expect(runInContext('uiBusyMark', ctx)({ target: tab })).toBe(null);
  expect(tab.disabled).toBe(false);
});

test('B2/B15 存档：税单不串档、空 payload 明说拒绝、子键清残留', () => {
  const g = createGame();
  load(g, 'twinsave.js'); load(g, 'save.js');
  ev(g, `GAME.state.employees.talentDeep = { seq: 99 };
    GAME.state.projects.strategy = { x: 1 };`);
  const payload = { format: 1, savedDay: 300,
    game: { time: { day: 300 }, money: { cash: 111 },
      stores: { list: [], total: 0, gz: 0, byCity: {} }, inventory: {},
      employees: { list: [], flows: [] }, approvals: { list: [], held: {} },
      projects: { list: [] }, cross: {}, eco: {}, plans: [], depts: { list: [] } },
    twin: null, sim: null };
  ev(g, `globalThis.__p = ${JSON.stringify(payload)}`);
  expect(J(g, 'twinSaveRestorePayload(__p)').ok).toBe(true);
  expect(ev(g, 'GAME.state.employees.talentDeep')).toBeFalsy();
  expect(ev(g, 'GAME.state.projects.strategy')).toBeFalsy();
  expect(J(g, 'GAME.state.money.loans')).toEqual([]);
  /* 空/数组 payload 拒绝，不当已恢复 */
  expect(J(g, 'twinSaveRestorePayload({})').ok).toBe(false);
  expect(J(g, 'twinSaveRestorePayload([1,2])').ok).toBe(false);
  expect(J(g, `twinSaveParse('{}')`).ok).toBe(false);
  expect(J(g, `twinSaveParse('{"game":{}}')`).ok).toBe(true);
});

test('B13/B14 海外：summary 计数钳到家数、ranges 大数组规范化有界', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const v = J(g, `_ovStoreHistorySummaryView({ entries: [
    { marketId: 'singapore', label: '新加坡首店', episodeCount: 2,
      archiveCount: 99, boostCount: 1, archiveBoostCount: 99,
      totals: { days: 10, revenueCny: 100, costCny: 60, netCny: 40, cashDeltaCny: 40 } }],
    older: { count: 1, totalsUnknownCount: 99, unknownClosedDayCount: 99,
      standingUnknownCount: 99, standingCorrectedCount: 99,
      standingNoneCount: 99, episodeCount: 3, archiveCount: 99,
      boostCount: 2, archiveBoostCount: 99 } })`);
  expect(v.entries[0].archiveCount).toBeLessThanOrEqual(2);
  expect(v.entries[0].archiveBoostCount).toBeLessThanOrEqual(1);
  expect(v.totalsUnknownCount).toBeLessThanOrEqual(2);
  expect(v.standingUnknownCount + v.standingCorrectedCount +
    v.standingNoneCount).toBeLessThanOrEqual(2);
  const a = J(g, `_ovEpisodeArchiveNorm({ count: 20000, totalCny: 2000000,
    advancedDays: 0, completedCount: 20000,
    ranges: Array.from({ length: 20000 }, (_, i) => [i, i + 1, 0, 100, 0, -1, 0, 0, 0, 0, 0]) })`);
  expect(a.ranges.length).toBeLessThanOrEqual(48);
  expect(a.olderRangeCount + a.ranges.length).toBe(20000);
  expect(a.olderDetail.totalCny + a.ranges.reduce((s, r) => s + r[3], 0))
    .toBe(2000000);
});

test('C5 城市发展副标题不是功能清单', () => {
  const src = read('suite.js');
  expect(src).not.toContain('选址模型');
  expect(src).not.toContain('客流 / 租金 / 竞品 / 回本');
  expect(src).toContain('下一家店开在哪儿');
});
