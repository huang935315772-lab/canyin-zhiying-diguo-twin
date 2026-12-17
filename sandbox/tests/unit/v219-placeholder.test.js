/* v2.19 mountTable 失败占位按表定制（hq.js）。
 * 表名走 config.listName（如「部门名单」）：签名行是 check-hq-talent.mjs 段 1 的
 * 锚点原文、段 2 跳过区写死行号、v216 断言 mountTable.length===4，
 * 故不加第 5 参、不增删行。传名失败显示「<表名>暂时打不开，稍后再进来看」，
 * 不传/空名保持原句「名单暂时打不开，稍后再进来看」；listName 不进 Tabulator 配置。
 * 桩法参照 v216-depttbl.test.js：可控 deferred + fake timer + Tabulator 桩。
 * 跑法：cd sandbox && npx vitest run tests/unit/v219-placeholder.test.js */
import { describe, it, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';

const flush2 = async () => { await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r)); };

class MiniEl {
  constructor() {
    this._html = ''; this.textContent = ''; this.value = '';
    this.style = {}; this.dataset = {}; this.children = []; this.parent = null;
    this._deptTbl = null; this._inDoc = true; this._handlers = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
  }
  set innerHTML(v) {
    this._html = String(v); this.children = []; this._deptTbl = null;
    const open = '<div id="deptTbl">', i = this._html.indexOf(open);
    if (i >= 0) {
      let depth = 0, j = i;
      while (j < this._html.length) {
        const o = this._html.indexOf('<div', j), c = this._html.indexOf('</div>', j);
        if (c < 0) break;
        if (o >= 0 && o < c) { depth++; j = o + 4; }
        else { depth--; j = c + 6; if (depth === 0) { const el = new MiniEl(); el._html = this._html.slice(i + open.length, c); el.parent = this; this._deptTbl = el; this.children.push(el); break; } }
      }
    }
  }
  get innerHTML() { return this._html; }
  querySelector(sel) { return sel === '#deptTbl' ? this._deptTbl : new MiniEl(); }
  querySelectorAll() { return []; }
  addEventListener(t, fn) { (this._handlers[t] = this._handlers[t] || []).push(fn); }
  removeEventListener() {}
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  setAttribute() {}
  getAttribute() { return null; }
}

class TabStub {
  constructor(el, config) { this.el = el; this.config = config; TabStub.calls.push(this); }
  destroy() {}
}
TabStub.calls = [];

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
        timers.delete(due.id); now = due.at; due.fn();
      }
      now = target;
    },
  };
}
function deferred() { let res, rej; const p = new Promise((a, b) => { res = a; rej = b; }); return { p, res, rej }; }

function fresh() {
  const g = createGame();
  g.document.body = { contains: (el) => !!el && el._inDoc !== false };
  const reg = {};
  const B = new MiniEl();
  put(g, '$', (sel) => {
    if (sel === '#deptTbl' && B._deptTbl) return B._deptTbl;
    if (!reg[sel]) reg[sel] = new MiniEl();
    return reg[sel];
  });
  put(g, 'setTabs', () => {});
  put(g, 'apprCount', () => 0);
  put(g, 'sheetTable', null);
  const ft = fakeTimers();
  put(g, 'setTimeout', ft.setTimeout);
  put(g, 'clearTimeout', ft.clearTimeout);
  const ensureQueue = [];
  put(g, 'ensureTabulator', () => ensureQueue.shift().p);
  put(g, 'Tabulator', TabStub);
  TabStub.calls = [];
  const onFailCalls = [], onReadyCalls = [];
  put(g, '__onFail', (el, seq) => { onFailCalls.push([el, seq]); });
  put(g, '__onReady', (t, seq) => { onReadyCalls.push([t, seq]); });
  put(g, '__B', B);
  return { g, reg, B, ft, ensureQueue, onFailCalls, onReadyCalls };
}

describe('v2.19 mountTable 失败占位按表定制', () => {
  it('T1 传名超时：占位含表名，onFail 只调一次', () => {
    const fx = fresh();
    fx.ensureQueue.push(deferred()); // 永不决议
    ev(fx.g, `mountTable('#empTbl', { listName: '员工名单', data: [] }, null, __onFail)`);
    fx.ft.advance(9999);
    expect(fx.reg['#empTbl'].innerHTML).not.toContain('暂时打不开');
    fx.ft.advance(1); // 满 10000ms
    expect(fx.reg['#empTbl'].innerHTML).toContain('员工名单暂时打不开，稍后再进来看');
    expect(fx.onFailCalls).toHaveLength(1);
  });

  it('T2 不传名超时：保持原句', () => {
    const fx = fresh();
    fx.ensureQueue.push(deferred());
    ev(fx.g, `mountTable('#storeTbl', { data: [] }, null, __onFail)`);
    fx.ft.advance(10000);
    expect(fx.reg['#storeTbl'].innerHTML).toContain('>名单暂时打不开，稍后再进来看</div>');
    expect(fx.onFailCalls).toHaveLength(1);
  });

  it('T3 空名回落原句', () => {
    const fx = fresh();
    fx.ensureQueue.push(deferred());
    ev(fx.g, `mountTable('#supTbl', { listName: '', data: [] }, null, __onFail)`);
    fx.ft.advance(10000);
    expect(fx.reg['#supTbl'].innerHTML).toContain('>名单暂时打不开，稍后再进来看</div>');
  });

  it('T4 传名加载失败（reject）：占位含表名，失败缓存已清', async () => {
    const fx = fresh();
    ev(fx.g, `_assetPromises['vendor/tabulator.min.js'] = Promise.resolve(); _assetPromises['vendor/tabulator.min.css'] = Promise.resolve();`);
    const d = deferred();
    fx.ensureQueue.push(d);
    ev(fx.g, `mountTable('#storeTbl', { listName: '门店名单', data: [] }, null, __onFail)`);
    d.rej(new Error('load fail'));
    await flush2();
    expect(fx.reg['#storeTbl'].innerHTML).toContain('门店名单暂时打不开，稍后再进来看');
    expect(ev(fx.g, `'vendor/tabulator.min.js' in _assetPromises`)).toBe(false);
    expect(ev(fx.g, `'vendor/tabulator.min.css' in _assetPromises`)).toBe(false);
    expect(fx.onFailCalls).toHaveLength(1);
  });

  it('T5 成功挂载：listName 不进 Tabulator 配置，onReady 照常', async () => {
    const fx = fresh();
    const d = deferred();
    fx.ensureQueue.push(d);
    ev(fx.g, `mountTable('#deptTbl', { listName: '部门名单', data: [{ id: 1 }], layout: 'fitColumns' }, __onReady, __onFail)`);
    d.res();
    await flush2();
    expect(TabStub.calls).toHaveLength(1);
    expect(TabStub.calls[0].config.listName).toBeUndefined();
    expect(TabStub.calls[0].config.data).toEqual([{ id: 1 }]);
    expect(TabStub.calls[0].config.layout).toBe('fitColumns');
    expect(fx.onReadyCalls).toHaveLength(1);
    expect(fx.onFailCalls).toHaveLength(0);
  });

  it('T6 总部总览部门表已传名：超时占位是「部门名单暂时打不开…」', () => {
    const fx = fresh();
    fx.ensureQueue.push(deferred());
    ev(fx.g, 'secHQ(__B, "总部总览")');
    expect(fx.B._deptTbl.innerHTML).toContain('正在打开部门名单…');
    fx.ft.advance(10000);
    expect(fx.B._deptTbl.innerHTML).toContain('部门名单暂时打不开，稍后再进来看');
  });

  it('T7 签名与超时值不变（校验锚点/既有断言）', () => {
    expect(ev(fresh().g, 'mountTable.length')).toBe(4);
  });
});
