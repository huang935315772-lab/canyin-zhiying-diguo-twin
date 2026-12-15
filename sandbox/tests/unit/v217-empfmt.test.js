/* v2.17 #empTbl 姓名列真实 formatter 覆盖（talent.js:176，secHR 员工档案 build() 内）。
 * 桩法复用 v216-depttbl.test.js 的 freshDept()（MiniEl / TabStub / fakeTimers /
 * deferred 全文照搬）：portraitImg → ''、ensureTabulator 可控 deferred、
 * Tabulator 用可控桩（构造时按 config.data 生成 .tabulator-row 子元素并支持 getRow）。
 * 与 v216 T10（只点桩行走兜底路径）不同：本文件直接调真实 formatter——
 * sheetTable 已是 vm 全局，config 挂在其上，formatter 调用全程在 vm 内用 ev(g, …)
 * 执行，避免跨 realm 调函数。断言必须落在 formatter 输出上：formatter 被改坏，
 * 此用例必须变红。
 * 跑法：cd sandbox && npx vitest run tests/unit/v217-empfmt.test.js */
import { describe, it, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';

const flush = () => new Promise(r => setImmediate(r));
const flush2 = async () => { await flush(); await flush(); };

/* ---- mini-DOM：innerHTML setter 按 id 抽出 #deptTbl / #empTbl 子元素 ---- */
function extractDiv(html, id) {
  const open = '<div id="' + id + '">';
  const i = html.indexOf(open);
  if (i < 0) return null;
  let depth = 0, j = i;
  while (j < html.length) {
    const o = html.indexOf('<div', j), c = html.indexOf('</div>', j);
    if (c < 0) return null;
    if (o >= 0 && o < c) { depth++; j = o + 4; }
    else {
      depth--; j = c + 6;
      if (depth === 0) { const el = new MiniEl(); el._html = html.slice(i + open.length, c); return el; }
    }
  }
  return null;
}
class MiniEl {
  constructor() {
    this._html = '';
    this.textContent = '';
    this.value = '';
    this.style = {};
    this.dataset = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
    this._handlers = {};
    this.children = [];
    this.parent = null;
    this._row = false;
    this._data = null;
    this._deptTbl = null;
    this._empTbl = null;
    this._inDoc = true;
  }
  set innerHTML(v) {
    this._html = String(v);
    this.children = [];
    this._deptTbl = null;
    this._empTbl = null;
    for (const id of ['deptTbl', 'empTbl']) {
      const child = extractDiv(this._html, id);
      if (child) {
        child.parent = this;
        this.children.push(child);
        if (id === 'deptTbl') this._deptTbl = child; else this._empTbl = child;
      }
    }
  }
  get innerHTML() { return this._html; }
  querySelector(sel) {
    if (sel === '#deptTbl') return this._deptTbl;
    if (sel === '#empTbl') return this._empTbl;
    return new MiniEl();
  }
  querySelectorAll() { return []; }
  addEventListener(t, fn) { (this._handlers[t] = this._handlers[t] || []).push(fn); }
  removeEventListener() {}
  click(target) {
    const e = { target: target || this, currentTarget: this };
    (this._handlers.click || []).forEach(fn => fn.call(this, e));
  }
  closest(sel) {
    let el = this;
    while (el) {
      if (sel === '.tabulator-row' && el._row) return el;
      if (sel === '[data-prof]' && el.dataset && el.dataset.prof != null) return el;
      if (sel === '[data-ea]' && el.dataset && el.dataset.ea != null) return el;
      el = el.parent;
    }
    return null;
  }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  setAttribute() {}
  getAttribute() { return null; }
}

/* ---- 可控 Tabulator 桩 ---- */
class TabStub {
  constructor(el, config) {
    this.el = el; this.config = config;
    TabStub.calls.push(this);
    el.children = (config.data || []).map(d => {
      const r = new MiniEl();
      r._row = true; r._data = d; r.parent = el;
      const nm = new MiniEl();
      nm.dataset.prof = String(d.id); nm.parent = r;
      r.children.push(nm);
      return r;
    });
  }
  getRow(rowEl) { return rowEl && rowEl._row ? { getData: () => rowEl._data } : null; }
  destroy() { this.el.children = []; }
}
TabStub.calls = [];

/* ---- 可控 fake timer（精确到 1ms） ---- */
function fakeTimers() {
  const timers = new Map();
  let now = 0, nextId = 1;
  return {
    setTimeout(fn, ms) { const id = nextId++; timers.set(id, { id, fn, at: now + (ms || 0) }); return id; },
    clearTimeout(id) { timers.delete(id); },
    advance(ms) {
      const target = now + ms;
      for (;;) {
        let due = null;
        for (const t of timers.values()) if (t.at <= target && (!due || t.at < due.at)) due = t;
        if (!due) break;
        timers.delete(due.id);
        now = due.at;
        due.fn();
      }
      now = target;
    },
    pending() { return timers.size; },
  };
}
function deferred() { let res, rej; const p = new Promise((a, b) => { res = a; rej = b; }); return { p, res, rej }; }

function freshDept() {
  const g = createGame();
  g.document.body = { contains: (el) => !!el && el._inDoc !== false };
  const reg = {};
  const B = new MiniEl();
  put(g, '$', (sel) => {
    if (sel === '#deptTbl' && B._deptTbl) return B._deptTbl;
    if (sel === '#empTbl' && B._empTbl) return B._empTbl;
    if (!reg[sel]) reg[sel] = new MiniEl();
    return reg[sel];
  });
  put(g, 'setTabs', () => {});
  put(g, 'apprCount', () => 0);
  put(g, 'portraitImg', () => '');
  const toasts = [];
  put(g, 'toastMsg', (m) => { toasts.push(m); });
  const wbCalls = [];
  put(g, 'deptWorkbench', (Bx, d, sp) => { wbCalls.push([Bx, d, sp]); });
  const profCalls = [];
  put(g, 'openProfile', (id) => { profCalls.push(id); });
  put(g, 'sheetTable', null);
  const ft = fakeTimers();
  put(g, 'setTimeout', ft.setTimeout);
  put(g, 'clearTimeout', ft.clearTimeout);
  const ensureQueue = [];
  put(g, 'ensureTabulator', () => ensureQueue.shift().p);
  put(g, 'Tabulator', TabStub);
  TabStub.calls = [];
  const onFailCalls = [];
  put(g, '__onFail', (el, seq) => { onFailCalls.push([el, seq]); });
  put(g, '__B', B);
  return { g, reg, B, toasts, wbCalls, profCalls, ft, ensureQueue, onFailCalls };
}

/* 在 vm 内调 #empTbl 姓名列（field==='n'）的真实 formatter，返回输出字符串。
 * cell 按 Tabulator 约定造：getValue() → row.n，getRow().getData() → row。 */
function fmtName(g, rowIdx) {
  return ev(g, `(function(){
    var cfg = sheetTable.config;
    var col = null;
    for (var i = 0; i < cfg.columns.length; i++) { if (cfg.columns[i].field === 'n') { col = cfg.columns[i]; break; } }
    if (!col || typeof col.formatter !== 'function') return null;
    var row = cfg.data[${rowIdx}];
    return col.formatter({ getValue: function(){ return row.n; }, getRow: function(){ return { getData: function(){ return row; } }; } });
  })()`);
}

async function openEmpTbl(fx) {
  // 先 seedTalent（幂等：EMP 已存在即返回），再挂接触标记，最后建表。
  // EMP[1] 挂一个未到期的同行接触（pm=5），EMP[0] 确保无接触（pm=null）。
  ev(fx.g, `seedTalent(); delete EMP[0].poachMark; EMP[1].poachMark = { brandId: 'yuechen', brandName: '粤陈记', deadlineDay: gDay + 5 };`);
  const d = deferred();
  fx.ensureQueue.push(d);
  ev(fx.g, `secHR(__B, '员工档案')`);
  d.res();
  await flush2();
  return fx.B._empTbl;
}

describe('v2.17 #empTbl 姓名列真实 formatter', () => {
  it('T1 formatter 输出含 data-prof 与姓名', async () => {
    const fx = freshDept();
    await openEmpTbl(fx);
    const out = fmtName(fx.g, 0);
    expect(typeof out).toBe('string');
    const id0 = ev(fx.g, 'EMP[0].id');
    const name0 = ev(fx.g, 'EMP[0].name');
    expect(out).toContain('data-prof="' + id0 + '"');
    expect(out).toContain(name0);
  });

  it('T2 有同行接触的行含 pill，无接触的行不含', async () => {
    const fx = freshDept();
    await openEmpTbl(fx);
    expect(ev(fx.g, 'sheetTable.config.data[1].pm')).toBe(5);
    expect(ev(fx.g, 'sheetTable.config.data[0].pm')).toBeNull();
    expect(fmtName(fx.g, 1)).toContain('有同行接触 · 还剩');
    expect(fmtName(fx.g, 0)).not.toContain('有同行接触');
  });

  it('T3 从 formatter 输出提出 id 走委托点击，profCalls 为该 id', async () => {
    const fx = freshDept();
    const el = await openEmpTbl(fx);
    const out = fmtName(fx.g, 0);
    const m = out.match(/data-prof="(\d+)"/);
    expect(m).not.toBeNull();
    const id = Number(m[1]);
    expect(id).toBe(ev(fx.g, 'EMP[0].id'));
    const rowEl = el.children.find(r => r._data && r._data.id === id);
    expect(rowEl).toBeTruthy();
    el.click(rowEl.children[0]); // 点姓名 [data-prof] span，委托监听器接住
    expect(fx.profCalls).toEqual([id]);
  });
});
