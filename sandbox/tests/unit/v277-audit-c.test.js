/* v2.77 全面深查 · 审计 C（入口巡检/死按钮 + 文案禁令）回归。
 * 三条确认问题先红，修好转绿：
 * ① brands/brands.js 与 marketing/abtest.js 同名顶层定义
 *    （brandState/brandRestore/brandDayTick/brandFeed/BRAND_PARAMS）
 *    在 twin.html 里 abtest 拼在后面、整组覆盖 brands 那组：
 *    「集团的品牌」入口点开即抛错（st.list 不是数组），
 *    v2.76 品牌定位按钮在真机上根本到不了。按 twin 拼版
 *    顺序（brands 先、abtest 后）同上下文加载复现。
 * ② 待办清单键盘（v2.75）没给快速跳转小窗（v2.76）设防：
 *    小窗开着、焦点不在输入框时，↑↓/回车同时被清单吃掉
 *    （两套监听都在 document 捕获阶段，stopPropagation
 *    拦不住同节点监听），回车会顺手点掉选中待办的「处理」。
 * ③ 品牌定位近况文案讲算法（相抵/按这个算），违文案禁令：
 *    界面只写游戏世界里的事，不写数是怎么算出来的。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');

test('品牌中心入口：brands 与 abtest 同拼一页时互不覆盖', () => {
  const g = createGame();
  /* twin.html 拼版顺序：brands 区块在前、abtest 区块在后 */
  runInContext(read('brands/brands.js'), g, { filename: 'brands.js' });
  runInContext(read('marketing/abtest.js'), g, { filename: 'abtest.js' });
  /* 多品牌那套状态须还是多品牌的样子（集团的品牌页靠它渲染） */
  const st = ev(g, 'brandState()');
  expect(Array.isArray(st.list)).toBe(true);
  expect(st.list.some(b => b.id === 'main')).toBe(true);
  expect(ev(g, 'BRAND_PARAMS.assetNeutral')).toBe(55);
  expect(() => ev(g, 'brandsMatrixHTML()')).not.toThrow();
  expect(ev(g, 'brandsMatrixHTML()')).toContain('集团的品牌');
});

/* ---- 待办键盘 × 快速跳转：假 DOM（仿 v276-ui.test.js） ---- */
function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', className: '', title: '',
    textContent: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, value: '', placeholder: '', type: '',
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

test('快速跳转开着时待办键盘不抢键（焦点不在输入框也一样）', () => {
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  const queueHost = fakeEl('div'); queueHost.id = 'immQueueHost';
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  let clicks = 0;
  const rows = [0, 1].map(() => {
    const row = fakeEl('div'); row.className = 'imm-qrow';
    const btn = fakeEl('button'); btn.dataset.immQgo = 't';
    btn.addEventListener('click', () => { clicks += 1; });
    row.querySelector = sel => (sel === '[data-imm-qgo]' ? btn : null);
    return row;
  });
  queueHost.querySelectorAll = sel => (sel === '.imm-qrow' ? rows : []);
  let quickHost = null;
  const byId = { rail, immQueueHost: queueHost, sheetBody };
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null,
    createElement: t => fakeEl(t),
    getElementById: id => (id === 'uiQuickGo' ? quickHost : null) || byId[id]
      || head.children.find(c => c.id === id)
      || body.children.find(c => c.id === id)
      || rail.children.find(c => c.id === id) || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: false, media: q }),
    GAME: { sel: { storeList: () => [] } },
    DEPTS: [],
    openSheet() {}, renderSection() {}, closeSheet() {}, deptWorkbench() {},
    $: () => sheetBody,
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(read('immersion-ui.js'), ctx, { filename: 'immersion-ui.js' });
  const key = e => {
    e.target = { tagName: 'BODY' };
    e.preventDefault = function () {};
    e.stopPropagation = function () {};
    return runInContext('uiQueueOnKey', ctx)(e);
  };
  /* 小窗没开：清单键盘照常 */
  expect(key({ key: 'ArrowDown' })).toBe('queue-move');
  /* 小窗开着（#uiQuickGo 在场）：方向键与回车都归小窗，清单不动 */
  quickHost = fakeEl('div'); quickHost.id = 'uiQuickGo';
  expect(key({ key: 'ArrowDown' })).toBe(null);
  expect(key({ key: 'Enter' })).toBe(null);
  expect(clicks).toBe(0);
});

test('品牌定位近况文案只写店里发生的事，不讲算法', () => {
  const g = createGame();
  runInContext(read('brands/brands.js'), g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 2, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.stores.list = [
      { id: 101, name: '老广记·海岸城店', city: '深圳', zone: '海岸城', kind: '粤菜', revenue: 6100, profit: 600, health: 84, rating: 4.4, staff: 10, seats: 60, area: 150, mgr: '', status: '营业中' },
      { id: 102, name: '老广记·福田中心店', city: '深圳', zone: '福田中心', kind: '粤菜', revenue: 5800, profit: 400, health: 80, rating: 4.3, staff: 9, seats: 54, area: 140, mgr: '', status: '营业中' }
    ];`);
  const r = ev(g, `GAME.mut.brands.acceptHandover({
    brandId: 'acq-lgj', name: '老广记', kind: '粤菜', positioning: '经营稳定的社区店',
    priceIdx: 1, quality: 72, segAffinity: {}, storeIds: [101, 102], storeCount: 2,
    recentPL: 1, keyPeople: ['老广记·海岸城店店长'], menuKeep: [], reviewNote: '', earnoutRef: null })`);
  expect(r.ok).toBe(true);
  const set = ev(g, `GAME.mut.brands.setStance('${r.brand.id}', 'premium')`);
  expect(set.ok).toBe(true);
  /* 品牌卡上逐行摆的近况（brandsCardsHTML / 会员互通卡同源） */
  const lines = ev(g, `GAME.sel.brandAssetFactors('${r.brand.id}').lines`).join('\n');
  expect(lines).not.toMatch(/相抵|按这个算|不另算|只乘|封顶/);
});
