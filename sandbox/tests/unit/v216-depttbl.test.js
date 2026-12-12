/* v2.16 #deptTbl 加载中点击有反馈 + #empTbl 加载占位（hq.js / talent.js）。
 * 桩法（按 workbench-deeplink-v215.test.js 模式）：createGame() 已加载 hq.js /
 * talent.js；$ / setTabs / deptWorkbench / apprCount / toastMsg 用 put() 桩；
 * ensureTabulator 用可控 deferred（手动 resolve / reject / 永不决议）；
 * setTimeout / clearTimeout 用可控 fake timer（精确到 1ms 断言 10000ms 边界）；
 * Tabulator 用可控桩——构造时按 config.data 生成 .tabulator-row 子元素并支持 getRow；
 * 姓名 span（[data-prof]）挂在行元素下，行点击兜底路径可走。
 * 跑法：cd sandbox && npx vitest run tests/unit/v216-depttbl.test.js */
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
function deptTblOf(B) { return B._deptTbl; }
function openOverview(fx, d) {
  fx.ensureQueue.push(d);
  ev(fx.g, 'secHQ(__B, "总部总览")');
  return deptTblOf(fx.B);
}

describe('v2.16 #deptTbl 加载中点击有反馈 + #empTbl 加载占位', () => {
  it('T1 加载占位可见', () => {
    const fx = freshDept();
    const el = openOverview(fx, deferred());
    expect(el.innerHTML).toContain('正在打开部门名单…');
    expect(ev(fx.g, 'sheetTable')).toBeNull();
  });

  it('T2 加载中点击 toast，不开工作台', () => {
    const fx = freshDept();
    const el = openOverview(fx, deferred());
    el.click(el.children[0]); // 点占位
    expect(fx.toasts).toEqual(['稍等一下，正在打开']);
    expect(fx.wbCalls).toHaveLength(0);
    expect(ev(fx.g, 'curDept')).toBeNull();
  });

  it('T3 建表后行点击落点', async () => {
    const fx = freshDept();
    const d = deferred();
    const el = openOverview(fx, d);
    d.res();
    await flush2();
    expect(el.children).toHaveLength(14);
    expect(el.innerHTML).not.toContain('正在打开部门名单…');
    expect(ev(fx.g, 'sheetTable')).toBe(TabStub.calls[0]);
    el.click(el.children[2]); // 第 3 行 = DEPTS[2] = scm
    expect(ev(fx.g, 'curDept.id')).toBe('scm');
    expect(fx.wbCalls).toHaveLength(1);
    expect(fx.wbCalls[0][0]).toBe(fx.B);
    expect(fx.wbCalls[0][1]).toBe(ev(fx.g, 'DEPTS[2]'));
    expect(fx.wbCalls[0][2]).toBe(0);
    expect(fx.toasts).toHaveLength(0);
  });

  it('T4 建表后表头点击静默', async () => {
    const fx = freshDept();
    const d = deferred();
    const el = openOverview(fx, d);
    d.res();
    await flush2();
    expect(el.children).toHaveLength(14);
    el.click(el); // 点表头区域（无 .tabulator-row 祖先）
    expect(fx.toasts).toHaveLength(0);
    expect(fx.wbCalls).toHaveLength(0);
  });

  it('T5 超时兜底', () => {
    const fx = freshDept();
    const el = openOverview(fx, deferred()); // 永不决议
    fx.ft.advance(10000);
    expect(el.innerHTML).toContain('名单暂时打不开，稍后再进来看');
    el.click(el.children[0] || el);
    expect(fx.toasts).toEqual(['部门名单打不开，稍后再试']);
    expect(fx.wbCalls).toHaveLength(0);
  });

  it('T5b onFail 回调只调一次（直接调 mountTable 计数）', () => {
    const fx = freshDept();
    const d = deferred();
    fx.ensureQueue.push(d);
    ev(fx.g, 'secHQ(__B, "总部总览")'); // 先建 #deptTbl 元素（seq=1 挂载在途）
    fx.ensureQueue.push(deferred());
    ev(fx.g, `mountTable('#deptTbl', { data: DEPTS }, null, __onFail)`); // seq=2
    fx.ft.advance(10000); // seq=1 与 seq=2 的 timer 都到期；只有 seq=2 的失败体能跑
    expect(fx.onFailCalls).toHaveLength(1);
    expect(fx.onFailCalls[0][1]).toBe(2);
  });

  it('T6 加载 reject 兜底：失败占位 + toast + _assetPromises 失败缓存已清', async () => {
    const fx = freshDept();
    ev(fx.g, `(function(){ var p = Promise.reject(new Error('load fail')); p.catch(function(){}); _assetPromises['vendor/tabulator.min.js'] = p; _assetPromises['vendor/tabulator.min.css'] = Promise.resolve(); })()`);
    expect(ev(fx.g, `'vendor/tabulator.min.js' in _assetPromises`)).toBe(true);
    const d = deferred();
    const el = openOverview(fx, d);
    d.rej(new Error('load fail'));
    await flush2();
    expect(el.innerHTML).toContain('名单暂时打不开，稍后再进来看');
    expect(ev(fx.g, `'vendor/tabulator.min.js' in _assetPromises`)).toBe(false);
    expect(ev(fx.g, `'vendor/tabulator.min.css' in _assetPromises`)).toBe(false);
    el.click(el.children[0] || el);
    expect(fx.toasts).toEqual(['部门名单打不开，稍后再试']);
  });

  it('T7 超时后成功挂载不串表', async () => {
    const fx = freshDept();
    const d1 = deferred();
    const el = openOverview(fx, d1); // seq=1 永不决议
    fx.ft.advance(10000); // seq=1 超时失败
    expect(el.innerHTML).toContain('名单暂时打不开，稍后再进来看');
    const d2 = deferred();
    fx.ensureQueue.push(d2);
    ev(fx.g, `mountTable('#deptTbl', { data: DEPTS }, null, __onFail)`); // seq=2
    d2.res();
    await flush2();
    expect(el.children).toHaveLength(14);
    expect(el.innerHTML).not.toContain('名单暂时打不开，稍后再进来看');
    expect(ev(fx.g, 'sheetTable')).toBe(TabStub.calls[0]); // seq=1 超时未建表，唯一一次构造即 seq=2 的表
    d1.res(); // seq=1 的迟到 resolve 不得覆盖 seq=2 的表
    await flush2();
    expect(ev(fx.g, 'sheetTable')).toBe(TabStub.calls[0]);
    expect(el.children).toHaveLength(14);
  });

  it('T8 旧挂载失败不覆盖新表', async () => {
    const fx = freshDept();
    const d1 = deferred();
    const el = openOverview(fx, d1); // seq=1
    const d2 = deferred();
    fx.ensureQueue.push(d2);
    ev(fx.g, `mountTable('#deptTbl', { data: DEPTS }, null, __onFail)`); // seq=2
    d1.rej(new Error('stale fail'));
    await flush2();
    expect(el.innerHTML).not.toContain('名单暂时打不开，稍后再进来看');
    expect(fx.onFailCalls).toHaveLength(0);
    el.click(el.children[0] || el); // 仍是加载中 toast，不是失败 toast
    expect(fx.toasts).toEqual(['稍等一下，正在打开']);
    d2.res();
    await flush2();
    expect(el.children).toHaveLength(14);
    expect(ev(fx.g, 'sheetTable')).toBe(TabStub.calls[0]); // seq=1 失败未建表，唯一一次构造即 seq=2 的表
  });

  it('T9 超时值与签名', () => {
    expect(ev(freshDept().g, 'mountTable.length')).toBe(4);
    const fx = freshDept();
    const el = openOverview(fx, deferred()); // 永不决议
    fx.ft.advance(9999);
    expect(el.innerHTML).toContain('正在打开部门名单…');
    expect(el.innerHTML).not.toContain('名单暂时打不开，稍后再进来看');
    fx.ft.advance(1); // 满 10000ms
    expect(el.innerHTML).toContain('名单暂时打不开，稍后再进来看');
  });

  it('T10 empTbl 占位与不修缓冲', async () => {
    const fx = freshDept();
    const d = deferred();
    fx.ensureQueue.push(d);
    ev(fx.g, `secHR(__B, '员工档案')`);
    const el = fx.B._empTbl;
    expect(el.innerHTML).toContain('正在打开员工名单…');
    el.click(el.children[0] || el); // 加载中点 #empTbl：无 toast（占位本身即反馈）
    expect(fx.toasts).toHaveLength(0);
    d.res();
    await flush2();
    expect(el.children.length).toBeGreaterThan(0);
    const firstRow = el.children[0];
    const firstId = ev(fx.g, 'EMP[0].id');
    expect(firstRow._data.id).toBe(firstId);
    el.click(firstRow.children[0]); // 点姓名 [data-prof] 兜底路径
    expect(fx.profCalls).toEqual([firstId]);
  });

  it('T11 回归：复位语义不变', async () => {
    const fx = freshDept();
    const d1 = deferred();
    const el = openOverview(fx, d1);
    d1.res();
    await flush2();
    expect(el.children).toHaveLength(14);
    el.click(el.children[2]);
    expect(ev(fx.g, 'curDept.id')).toBe('scm');
    const d2 = deferred();
    fx.ensureQueue.push(d2);
    ev(fx.g, 'secHQ(__B, "总部总览")'); // 点页签「总部总览」复位
    expect(ev(fx.g, 'curDept')).toBeNull();
    expect(fx.B._deptTbl.innerHTML).toContain('正在打开部门名单…');
    d2.res();
    await flush2();
    expect(fx.B._deptTbl.children).toHaveLength(14);
  });
});
