/* v2.85 全面深查 C 组修复回归：
 * C1 列宽收窄拖完松手，click 落在表头格（共同祖先）上不误触发排序；
 * C2 窗外松手（buttons=0 的 move / 窗口失焦）拖拽收尾、不再跟鼠标走；
 * C3 proj.js 整城撤出评估不再上屏「聚合店/明细店/明细册」；
 * 疑似五项安全修：疏密/快捷键钮被左导航重画摘掉后自动挂回、
 * 列宽认表剔除表头数字（换月不丢）、合计跨列行不挡列宽、
 * 减少动态下卡片/按钮残留过渡静止、新屏裸天数改年月日；
 * 本版 UI 交互更新：排顺序的那一列整列淡金底，一眼看出按哪列排，
 * 恢复原样/换列时金底跟着走或收起，不改字不改数、不落存档键。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev as gev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');
const PROJ = fs.readFileSync(path.join(SB, 'proj.js'), 'utf8');
const DB = fs.readFileSync(path.join(SB, 'databoard.js'), 'utf8');
const CROSS = fs.readFileSync(path.join(SB, 'cross.js'), 'utf8');

function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', title: '',
    textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, type: '', value: '', placeholder: '', name: '',
    disabled: false, readOnly: false, tabIndex: 0, colSpan: 1,
    offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0,
    scrollTop: 0, clientHeight: 0, scrollHeight: 0, scrollTos: [],
    dispatched: [], _cls: new Set(), _listeners: {},
    appendChild(c) {
      if (c.parentNode) c.parentNode.removeChild(c);
      c.parentNode = el; el.children.push(c); return c;
    },
    removeChild(c) { el.children = el.children.filter(x => x !== c); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    click() { el.fire('click', { target: el }); },
    focus() {}, blur() {},
    scrollTo(o) { el.scrollTos.push(o); el.scrollTop = o.top; },
    scrollIntoView() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] != null ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    dispatchEvent(ev) { if (!ev.target) ev.target = el; el.dispatched.push(ev); return true; },
    fire(type, e) { (el._listeners[type] || []).forEach(f => f(e || { target: el })); },
  };
  Object.defineProperty(el, 'className', {
    get() { return [...el._cls].join(' '); },
    set(v) { el._cls = new Set(String(v || '').split(/\s+/).filter(Boolean)); },
  });
  el.classList = {
    add(...cs) { cs.forEach(c => el._cls.add(c)); },
    remove(...cs) { cs.forEach(c => el._cls.delete(c)); },
    contains(c) { return el._cls.has(c); },
    toggle() {},
  };
  return el;
}

function load(setup) {
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  body.appendChild(rail);
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  sheetBody.clientHeight = 600; sheetBody.scrollHeight = 2600;
  body.appendChild(sheetBody);
  if (setup) setup(body);
  const handlers = [], moCbs = [], winHandlers = [];
  const walk = (root, out) => {
    (root.children || []).forEach(c => { out.push(c); walk(c, out); });
    return out;
  };
  const findById = id => head.children.find(c => c.id === id)
    || walk(body, []).find(c => c.id === id) || null;
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    activeElement: null, scrollingElement: null,
    createElement: t => fakeEl(t),
    getElementById: findById,
    querySelector: () => null,
    querySelectorAll: sel => {
      const all = walk(body, []);
      if (sel === 'input') return all.filter(c => c.tagName === 'INPUT');
      if (sel === 'table.pl') return all.filter(c => c.tagName === 'TABLE' && c._cls.has('pl'));
      return [];
    },
    contains(el) {
      let n = el;
      while (n) { if (n === body || n === head) return true; n = n.parentNode; }
      return false;
    },
    addEventListener(type, fn, capture) { handlers.push({ type, fn, capture }); },
    removeEventListener() {},
  };
  class FakeMO {
    constructor(cb) { moCbs.push(cb); }
    observe() {} disconnect() {}
  }
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: false, media: q }),
    addEventListener(type, fn) { winHandlers.push({ type, fn }); },
    removeEventListener() {},
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, head, body, rail, handlers, moCbs, winHandlers };
}
const ev = (g, code) => runInContext(code, g.ctx);

function makeTable(body, heads, rows, opts) {
  opts = opts || {};
  const table = fakeEl('table');
  table.className = opts.cls != null ? opts.cls : 'pl';
  const tbody = fakeEl('tbody');
  table.appendChild(tbody);
  const headRow = fakeEl('tr');
  const ths = heads.map(h => {
    const th = fakeEl('th');
    th.textContent = typeof h === 'string' ? h : (h.t || '');
    if (h && h.colspan) th.colSpan = h.colspan;
    th.offsetWidth = 140;
    headRow.appendChild(th);
    return th;
  });
  tbody.appendChild(headRow);
  const trs = rows.map(cells => {
    const tr = fakeEl('tr');
    if (cells && cells._cls) tr.className = cells._cls;
    (cells.cells || cells).forEach(c => {
      const td = fakeEl('td');
      if (c && typeof c === 'object') { td.textContent = c.t; if (c.colspan) td.colSpan = c.colspan; }
      else td.textContent = c;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
    return tr;
  });
  body.appendChild(table);
  const grip = th => th.children.find(c => c._cls.has('ui-col-grip')) || null;
  return { table, tbody, ths, trs, grip };
}
const orderOf = t => t.tbody.children.slice(1).map(tr => tr.children[0].textContent);

test('C1：收窄拖完松手，click 落在表头格上不误排；抑制只吃那一下', () => {
  let t, other;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,000'], ['上海1店', '¥12,000'], ['北京1店', '¥7,000'],
    ]);
    other = makeTable(body, ['员工', '月薪'], [['林静姝', '¥9,000'], ['张慧', '¥8,000']]);
  });
  const grip = t.grip(t.ths[1]);
  ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 300, preventDefault() {} });
  expect(ev(g, 'uiColOnMove')({ clientX: 220, buttons: 1 })).toBe('col-width-60');
  expect(ev(g, 'uiColOnUp')()).toBe('col-drag-end');
  // 浏览器把 click 派给 mousedown/mouseup 的共同祖先 TH，不在细金边内
  let stopped = false;
  expect(ev(g, 'uiColOnClick')({
    target: t.ths[1], stopPropagation() { stopped = true; }, preventDefault() {},
  })).toBe('col-click-block');
  expect(stopped).toBe(true);
  expect(orderOf(t)).toEqual(['广州1店', '上海1店', '北京1店']); // 没被排
  // 抑制只吃拖完那一下：紧接着真点表头照常排
  expect(ev(g, 'uiColOnClick')({ target: t.ths[1] })).toBeNull();
  expect(ev(g, 'uiSortOnClick')({ target: t.ths[1] })).toBe('sort-desc');
  expect(orderOf(t)).toEqual(['上海1店', '广州1店', '北京1店']);
  // 没真拖动（原地按下松手）不抑制，点表头照常
  ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 300, preventDefault() {} });
  expect(ev(g, 'uiColOnUp')()).toBe('col-drag-none');
  expect(ev(g, 'uiColOnClick')({ target: t.ths[1] })).toBeNull();
  // 拖这张表，抑制不误伤另一张表的点击
  ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 300, preventDefault() {} });
  ev(g, 'uiColOnMove')({ clientX: 260, buttons: 1 });
  ev(g, 'uiColOnUp')();
  expect(ev(g, 'uiColOnClick')({ target: other.ths[1] })).toBeNull();
  // 抑制窗过期后不再拦（把戳拨到过去模拟超时）
  ev(g, '_uiColSuppressUntil = Date.now() - 1');
  expect(ev(g, 'uiColOnClick')({ target: t.ths[1] })).toBeNull();
});

test('C2：窗外松手后鼠标回来不改列宽；窗口失焦也收尾', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,800'], ['上海1店', '¥12,000'],
    ]);
  });
  const grip = t.grip(t.ths[1]);
  ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 200, preventDefault() {} });
  expect(ev(g, 'uiColOnMove')({ clientX: 260, buttons: 1 })).toBe('col-width-200');
  // 窗外松手：mouseup 没送到，回来时 buttons=0 的 move 只收尾不改宽
  expect(ev(g, 'uiColOnMove')({ clientX: 400, buttons: 0 })).toBe('col-drag-end');
  expect(t.ths[1].style.width).toBe('200px');
  expect(g.body.classList.contains('ui-col-resizing')).toBe(false);
  expect(grip.classList.contains('ui-col-dragging')).toBe(false);
  expect(ev(g, 'uiColOnMove')({ clientX: 500, buttons: 0 })).toBeNull();
  expect(t.ths[1].style.width).toBe('200px');
  // 这种「丢了松手」的收尾不抑制下一次真点击
  expect(ev(g, 'uiColOnClick')({ target: t.ths[1] })).toBeNull();
  // 窗口失焦兜底：装了 blur 监听，失焦即收尾
  expect(g.winHandlers.some(h => h.type === 'blur')).toBe(true);
  ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 200, preventDefault() {} });
  ev(g, 'uiColOnMove')({ clientX: 240, buttons: 1 });
  expect(ev(g, 'typeof uiColOnBlur')).toBe('function');
  expect(ev(g, 'uiColOnBlur')()).toBe('col-drag-end');
  expect(g.body.classList.contains('ui-col-resizing')).toBe(false);
  expect(ev(g, 'uiColOnMove')({ clientX: 400, buttons: 1 })).toBeNull();
});

test('C3：整城撤出评估上屏文案无聚合店/明细店/明细册，改店里的话', () => {
  const noComments = PROJ.replace(/\/\*[\s\S]*?\*\//g, '');
  expect(noComments).not.toMatch(/聚合店|明细店|明细册/);
  expect(PROJ).toContain('家没逐店记账的店');
  expect(PROJ).toContain('逐店记账的店月利润合计');
  expect(PROJ).toContain('逐店估价净回合计');
  expect(PROJ).toContain('还没有门店可评估');
});

test('疑似1：左导航重画摘掉疏密/快捷键钮后自动挂回，紧凑状态不丢', () => {
  const g = load();
  const chip = () => g.rail.children.find(c => c.id === 'uiDensityChip') || null;
  const keys = () => g.rail.children.find(c => c.id === 'uiKeysChip') || null;
  expect(chip()).not.toBeNull();
  expect(keys()).not.toBeNull();
  ev(g, 'uiDensityToggle(true)');
  expect(g.body.classList.contains('ui-density-compact')).toBe(true);
  // 壳层重画左导航：两颗钮被摘掉
  chip().remove(); keys().remove();
  expect(chip()).toBeNull();
  g.moCbs.forEach(cb => cb());
  expect(chip()).not.toBeNull();
  expect(keys()).not.toBeNull();
  expect(chip().innerHTML).toContain('紧凑'); // 状态还在，钮样子跟得上
  expect(g.rail.children.filter(c => c.id === 'uiDensityChip').length).toBe(1);
  // 重复触发观察不叠钮
  g.moCbs.forEach(cb => cb());
  expect(g.rail.children.filter(c => c.id === 'uiDensityChip').length).toBe(1);
  expect(g.rail.children.filter(c => c.id === 'uiKeysChip').length).toBe(1);
});

test('疑似2+3：表头带月份换月列宽不丢；合计跨列行不挡列宽', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '营收（12月）'], [
      ['广州1店', '¥9,800'], ['上海1店', '¥12,000'],
      { _cls: 'tot', cells: [{ t: '合计 ¥21,800', colspan: 2 }] },
    ]);
  });
  // 合计跨列行在场，细金边照挂（同排序的豁免口径）
  expect(t.grip(t.ths[0])).not.toBeNull();
  expect(t.grip(t.ths[1])).not.toBeNull();
  const grip = t.grip(t.ths[1]);
  ev(g, 'uiColOnDown')({ target: grip, button: 0, clientX: 100, preventDefault() {} });
  ev(g, 'uiColOnMove')({ clientX: 180, buttons: 1 });
  ev(g, 'uiColOnUp')();
  expect(t.ths[1].style.width).toBe('220px');
  expect(t.trs[2].children[0].style.width).toBeUndefined(); // 合计行不动
  // 换月重画：表头数字变了，拖过的宽窄还在
  const t2 = makeTable(g.body, ['门店', '营收（1月）'], [['北京1店', '¥7,000']]);
  ev(g, 'uiColScan()');
  expect(t2.ths[1].style.width).toBe('220px');
  // 空态跨列行（不是合计）照旧整表不挂，宁可不拖不可拖乱
  const empty = makeTable(g.body, ['门店', '营收'], [[{ t: '今天还没有结清的单', colspan: 2 }]]);
  ev(g, 'uiColScan()');
  expect(empty.grip(empty.ths[0])).toBeNull();
});

test('疑似4：减少动态下卡片与按钮残留过渡/亮度也静止', () => {
  const g = load();
  const css = ev(g, 'UI_POLISH_CSS');
  const media = css.slice(css.indexOf('@media (prefers-reduced-motion:reduce)'));
  expect(media).toContain('.bcard{transition:none}');
  expect(media).toContain('filter:none');
});

test('疑似5：新屏日期走年月日，不再裸「第 X 天」', () => {
  // 派人盯（databoard）：计划说明/已派回话/动态/看板行
  expect(DB).not.toContain("第 ' + active[acct].settleDay + ' 天复算");
  expect(DB).not.toContain("第 ' + plan.settleDay + ' 天拿账本复算");
  expect(DB).not.toContain("第 ' + (today + P.days)");
  expect(DB).not.toContain('正盯着改，第 ');
  expect(DB).toContain('_dbDateTxt');
  // 迎检/证书（cross）：屏上与动态里的证书、监督审核、问题单期限
  expect(CROSS).not.toContain("证书有效期到第 ' + v.expireDay");
  expect(CROSS).not.toContain("限第 ' + x.dueDay");
  expect(CROSS).not.toContain("有效期到第 ' + c.expireDay");
  expect(CROSS).not.toContain("下一次监督审核在第 ' + c.nextSurvDay");
  expect(CROSS).toContain('_qaDateTxt');
  // 真跑一遍派人盯计划：说明里是年月日，不是裸天数
  const game = createGame();
  runInContext(DB, game, { filename: 'databoard.js' });
  gev(game, `GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, revenue: 9000, seats: 60, rating: 4.6 } ];
    for (var d = 207; d < 214; d++) {
      GAME.state.money.journalDaily[d] = { inC: 4000000, outC: 1000000, byAcct: {
        rev_store: { inC: 4000000, outC: 0 }, food: { inC: 0, outC: 1000000 } } };
    }
    GAME.state.money.journalDaily[214] = { inC: 4000000, outC: 1600000, byAcct: {
      rev_store: { inC: 4000000, outC: 0 }, food: { inC: 0, outC: 1600000 } } };`);
  const plan = JSON.parse(gev(game, "JSON.stringify(dbAnomFollowPlan('food'))"));
  expect(plan.ok).toBe(true);
  expect(plan.note).toContain(gev(game, 'fmtDate(221)'));
  expect(plan.note).not.toContain('第 221 天');
  // cross 日期小助手真能用（harness 已加载 cross.js）
  expect(gev(game, 'typeof _qaDateTxt')).toBe('function');
  expect(gev(game, '_qaDateTxt(221)')).toBe(gev(game, 'fmtDate(221)'));
});

test('本版 UI 更新：排顺序的列整列淡金底，换列跟走、恢复收起', () => {
  let t;
  const g = load(body => {
    t = makeTable(body, ['门店', '昨日营收'], [
      ['广州1店', '¥9,000'], ['上海1店', '¥12,000'], ['北京1店', '¥7,000'],
      { _cls: 'tot', cells: ['合计', '¥28,000'] },
    ]);
  });
  const colCls = c => t.trs.map(tr => tr.children[c].classList.contains('ui-sort-col'));
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-desc');
  expect(colCls(1)).toEqual([true, true, true, true]); // 数据行+合计行整列亮
  expect(colCls(0)).toEqual([false, false, false, false]);
  expect(ev(g, 'UI_SORT_CSS')).toContain('table.pl td.ui-sort-col{');
  // 倒过来排，金底还在这一列
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-asc');
  expect(colCls(1)).toEqual([true, true, true, true]);
  // 第三下恢复原样，金底收起
  expect(ev(g, 'uiSortDo')(t.ths[1])).toBe('sort-restore');
  expect(colCls(1)).toEqual([false, false, false, false]);
  // 换一列排，金底跟到新列、旧列收起
  ev(g, 'uiSortDo')(t.ths[1]);
  ev(g, 'uiSortDo')(t.ths[0]);
  expect(colCls(0)).toEqual([true, true, true, true]);
  expect(colCls(1)).toEqual([false, false, false, false]);
  // 格子里的字一个没动
  expect(t.trs.map(tr => tr.children.map(c => c.textContent).join('|')).sort())
    .toEqual(['北京1店|¥7,000', '上海1店|¥12,000', '广州1店|¥9,000', '合计|¥28,000'].sort());
});
