/* twin v3.80 · 界面组：本摊急事一句话汇总、
 * 点汇总只看急事卡、再点都摆回来 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HQ_SRC = fs.readFileSync(path.join(SB, 'hqsplit380.js'), 'utf8');
const UI_SRC = fs.readFileSync(path.join(SB, 'ui-deep-v380.js'), 'utf8');

function matches(el, sel) {
  const s = String(sel).trim().split(/\s+/).pop();
  if (s[0] === '#') return el.id === s.slice(1);
  if (s[0] === '.') {
    return String(el.className).split(' ').includes(s.slice(1));
  }
  const m = s.match(/^\[([^\]=]+)(?:="([^"]*)")?\]$/);
  if (m) {
    const v = el.getAttribute ? el.getAttribute(m[1]) : null;
    return m[2] == null ? v != null : v === m[2];
  }
  return String(el.tagName).toLowerCase() === s.toLowerCase();
}
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    insertBefore(c, ref) {
      const i = ref ? el.children.indexOf(ref) : -1;
      if (c.parentNode) {
        const j = c.parentNode.children.indexOf(c);
        if (j >= 0) c.parentNode.children.splice(j, 1);
      }
      if (i >= 0) el.children.splice(i, 0, c); else el.children.push(c);
      c.parentNode = el; return c;
    },
    removeChild(c) {
      const i = el.children.indexOf(c);
      if (i >= 0) el.children.splice(i, 1);
      c.parentNode = null; return c;
    },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    addEventListener(t, fn) {
      (el.listeners[t] = el.listeners[t] || []).push(fn);
    },
    fire(t, ev) {
      (el.listeners[t] || []).slice().forEach(fn => fn(ev || {}));
    },
    click() { el.fire('click', { target: el }); },
    querySelectorAll(sel) {
      const out = [];
      const walk = node => {
        for (const c of node.children) {
          if (matches(c, sel)) out.push(c);
          walk(c);
        }
      };
      walk(el); return out;
    },
    querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
  };
  Object.defineProperty(el, 'nextSibling', {
    get: () => {
      if (!el.parentNode) return null;
      const sibs = el.parentNode.children;
      return sibs[sibs.indexOf(el) + 1] || null;
    },
  });
  return el;
}
function load(src, filename, extra) {
  const head = fakeEl('head'), timers = [], byId = {};
  const document = { head, createElement: t => fakeEl(t),
    getElementById: id => byId[id] ||
      head.children.find(c => c.id === id) || null,
    querySelectorAll: () => [] };
  const ctx = { console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return timers.length; },
    setTimeout: () => 1, Date };
  ctx.window = ctx; createContext(ctx);
  if (extra) extra(ctx, byId, document);
  runInContext(src, ctx, { filename });
  return { ctx, head, timers, byId, document };
}
const ev = (g, code) => runInContext(code, g.ctx);
const GROUPS = ['all', 'ops', 'fin', 'reg', 'people', 'life'];
function makeBar(current) {
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const inner = fakeEl('div'); bar.appendChild(inner);
  const btns = {};
  for (const key of GROUPS) {
    const b = fakeEl('button');
    b.setAttribute('data-hqsplit370-group', key);
    b.setAttribute('aria-pressed', key === (current || 'all')
      ? 'true' : 'false');
    b.textContent = key;
    b.addEventListener('click', () => {
      for (const k of GROUPS) {
        btns[k].setAttribute('aria-pressed', k === key ? 'true' : 'false');
      }
    });
    btns[key] = b; inner.appendChild(b);
  }
  return { bar, inner, btns };
}
function makeCard(id, title, body) {
  const card = fakeEl('div'); card.id = id;
  const h = fakeEl('h4'); h.textContent = title;
  card.appendChild(h);
  card.textContent = title + '\n' + (body || '');
  card.scrolled = 0;
  card.scrollIntoView = () => { card.scrolled += 1; };
  return card;
}
function makeHq(current) {
  const root = fakeEl('div');
  const { bar, inner, btns } = makeBar(current || 'all');
  root.appendChild(bar);
  const cards = [
    makeCard('store380Box', '门店排队', '待处理一件事'),
    makeCard('tax380Box', '税务申报', '逾期未缴，催办中'),
    makeCard('reg380Box', '监管巡查', '待整改 2 处'),
    makeCard('supply380Box', '食材采购', '牛肉断供，缺货'),
    makeCard('family380Box', '一起过日子', '今天天气不错'),
    makeCard('deptTbl', '部门名单', '逾期也不挑它'),
    Object.assign(fakeEl('div'), { id: 'empty380Box' }),
  ];
  cards.forEach(c => root.appendChild(c));
  return { root, bar, inner, btns, cards };
}


test('首行标记、自执行幂等、显式挂载同口、巡检一个', () => {
  expect(HQ_SRC.split('\n')[0]).toBe(
    '/* ================= 总部分组查看第八步（sandbox/hqsplit380.js）v3.80 =================');
  expect(HQ_SRC).toContain('排在 hqsplit379.js 之后');
  const g = load(HQ_SRC, 'hqsplit380.js');
  expect(g.head.children.filter(c => c.id === 'hqsplit380-style').length)
    .toBe(1);
  expect(ev(g, 'hqsplit380Mount()')).toBe(true);
  expect(g.head.children.length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
});

test('急事汇总：全部与本摊分开数，最急原话摆出来', () => {
  const hq = makeHq();
  const g = load(HQ_SRC, 'hqsplit380.js', ctx => { ctx.__root = hq.root; });
  const sum = grp => JSON.parse(ev(g,
    `JSON.stringify(hqsplit380Summary(__root,${JSON.stringify(grp)}))`));
  const all = sum('all');
  expect(all).toMatchObject({ label: '全部', total: 5, urgent: 4,
    hot: 2, mid: 1, low: 1, reasons: ['逾期', '断供'] });
  expect(all.ids).toEqual(
    ['tax380Box', 'supply380Box', 'reg380Box', 'store380Box']);
  expect(sum('ops')).toMatchObject({ total: 2, urgent: 2, hot: 1,
    mid: 0, low: 1, reasons: ['断供'] });
  expect(sum('life')).toMatchObject({ total: 1, urgent: 0, hot: 0 });
  expect(sum('瞎编的摊')).toMatchObject({ total: 0, urgent: 0 });
});

test('一句话汇总：有急事报清分等，没急事直说', () => {
  const g = load(HQ_SRC, 'hqsplit380.js');
  const txt = (s, on) => ev(g,
    `hqsplit380SummaryText(${JSON.stringify(s)},${!!on})`);
  expect(txt({ label: '全部', total: 5, urgent: 4, hot: 2, mid: 1,
    low: 1, reasons: ['逾期', '断供'] })).toBe(
    '⚑ 「全部」急事共4张：最急2张（逾期、断供），' +
    '待整改这类1张，待处理这类1张。点这里只看这4张急事卡。');
  expect(txt({ label: '全部', urgent: 4, hot: 2, mid: 1, low: 1,
    reasons: ['逾期'] }, true)).toContain('正在只看这4张，点这里都摆回来');
  expect(txt({ label: '街坊生活', total: 1, urgent: 0 })).toBe(
    '✓ 「街坊生活」这会儿没有急事卡，共1张照常翻看就行。');
});

test('一行摆好、点汇总只看急事、再点都摆回来', () => {
  const hq = makeHq();
  load(HQ_SRC, 'hqsplit380.js', (ctx, byId) => {
    byId.hqsplit370Bar = hq.bar;
  });
  const rows = hq.bar.children.filter(c => c.id === 'hqsplit380Row');
  expect(rows.length).toBe(1);
  const btn = rows[0].querySelector('#hqsplit380Btn');
  expect(btn.textContent).toContain('⚑ 「全部」急事共4张');
  expect(btn.getAttribute('aria-pressed')).toBe('false');
  expect(rows[0].querySelector('#hqsplit380Status').textContent)
    .toContain('点上面那句汇总');
  btn.click();
  expect(btn.getAttribute('aria-pressed')).toBe('true');
  expect(btn.textContent).toContain('正在只看这4张');
  /* 没急事的街坊卡收起，急事卡与部门名单不动 */
  expect(hq.cards[4].className).toContain('hqsplit380Hide');
  for (const i of [0, 1, 2, 3, 5]) {
    expect(hq.cards[i].className).not.toContain('hqsplit380Hide');
  }
  btn.click();
  expect(btn.getAttribute('aria-pressed')).toBe('false');
  expect(hq.cards[4].className).not.toContain('hqsplit380Hide');
});

test('切摊自动都摆回来，本摊没急事点汇总不收卡', () => {
  const hq = makeHq('ops');
  const g = load(HQ_SRC, 'hqsplit380.js', (ctx, byId) => {
    byId.hqsplit370Bar = hq.bar;
  });
  const row = hq.bar.querySelector('#hqsplit380Row');
  const btn = row.querySelector('#hqsplit380Btn');
  expect(btn.textContent).toContain('「经营门店」急事共2张');
  btn.click();
  /* 本摊两张都有急事，别的摊的卡不归这一行收 */
  expect(hq.cards.every(
    c => !String(c.className).includes('hqsplit380Hide'))).toBe(true);
  hq.btns.life.click();
  ev(g, 'hqsplit380Guard()');
  expect(btn.getAttribute('aria-pressed')).toBe('false');
  expect(btn.textContent).toContain('「街坊生活」这会儿没有急事卡');
  btn.click();
  expect(hq.cards[4].className).not.toContain('hqsplit380Hide');
  ev(g, 'hqsplit380Guard()');
  expect(hq.bar.children.filter(c => c.id === 'hqsplit380Row').length)
    .toBe(1);
});

test('汇总按钮够大带字带形、长话换行，纯显示不落存档', () => {
  const g = load(HQ_SRC, 'hqsplit380.js');
  const css = ev(g, 'V380HQ_CSS');
  expect(css).toContain('.hqsplit380Btn{flex:1 1 260px;' +
    'min-height:44px;min-width:44px');
  expect(css).toContain('overflow-wrap:anywhere');
  expect(css).toContain('.hqsplit380Hide{display:none!important}');
  for (const src of [HQ_SRC, UI_SRC]) {
    expect(src).not.toContain('localStorage');
    expect(src).not.toContain('sessionStorage');
    expect(src).not.toContain('setItem');
    const visible = src.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const banned of ['引擎', '模型', '状态机', 'LLM', '工作台',
      '皮肤', '口径', '架构', '挂载区', '巡检', '自执行']) {
      expect(visible).not.toContain(banned);
    }
  }
});
