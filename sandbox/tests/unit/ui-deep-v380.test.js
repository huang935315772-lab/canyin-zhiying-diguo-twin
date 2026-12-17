/* twin v3.80 · 界面组：急事汇总行进折叠条与零重叠加固 */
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


test('加固首行标记、自执行幂等、显式挂载同口、巡检一个', () => {
  expect(UI_SRC.split('\n')[0]).toBe(
    '/* ================= 零重叠加固 v3.80（sandbox/ui-deep-v380.js） =================');
  expect(UI_SRC).toContain('排在 ui-deep-v379.js 之后');
  expect(UI_SRC).toContain('hqsplit380.js 之后');
  const g = load(UI_SRC, 'ui-deep-v380.js');
  expect(g.head.children.filter(c => c.id === 'v380-style').length).toBe(1);
  expect(ev(g, 'ui380Mount()')).toBe(true);
  expect(g.head.children.length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
});

test('汇总行进折叠条、抽屉弹层四边钳制、新卡同口径、三档不溢出', () => {
  const g = load(UI_SRC, 'ui-deep-v380.js');
  const css = ev(g, 'V380_CSS');
  for (const frag of [
    '#hqsplit370Bar:not(.v377Open) #hqsplit380Row{display:none!important}',
    '#hqsplit379Row,#hqsplit380Row{background:#10263F;border-radius:10px',
    '#hqsplit380Row .hqsplit380Btn{min-height:44px;min-width:44px;' +
      'max-width:100%',
    '#sheetBody .hqsplit380Hide{display:none!important}',
    '#sheetBody [id$="380Box"]{max-width:100%;min-width:0',
    '#sheetBody [id$="380Box"]:empty{display:none!important',
    '#sheetBody [id$="380Box"] table{display:block;max-width:100%',
    '[role="dialog"]{max-width:calc(100dvw - 32px);' +
      'max-height:calc(100dvh - 32px)',
    '#toast,#cityPanel{max-width:calc(100dvw - 32px)',
    '#sheetBody>*{max-width:100%;min-width:0;box-sizing:border-box;' +
      'scroll-margin-top:76px}',
    'html,body{max-width:100dvw;overflow-x:hidden;overflow-x:clip}',
    '#hqsplit380Row .hqsplit380Btn{flex:1 1 100%}',
  ]) expect(css).toContain(frag);
  for (const w of ['max-width:1280px', 'max-width:1440px',
    'max-width:1920px']) expect(css).toContain(w);
  expect(css).not.toContain('width:100vw');
  expect(css).not.toContain('transform:scale');
});

test('新卡归组：认卡号头与卡名，认不出不硬塞', () => {
  const g = load(UI_SRC, 'ui-deep-v380.js');
  const cls = (id, t) => ev(g,
    `v380Classify(${JSON.stringify(id)},${JSON.stringify(t)})`);
  expect(cls('tax380Box', '申报对账')).toBe('fin');
  expect(cls('dish380Box', '哪道菜最不挣钱')).toBe('ops');
  expect(cls('org380Box', '接班人够不够')).toBe('people');
  expect(cls('reg380Box', '监管巡查')).toBe('reg');
  expect(cls('family380Box', '一起过日子')).toBe('life');
  expect(cls('mystery380Box', '天外来客')).toBe('');
  expect(cls('', '门店排队太长')).toBe('ops');
  expect(cls(null, null)).toBe('');
});

test('新卡置顶并登记归摊，只摆一次', () => {
  let body, bar, card, old;
  const g = load(UI_SRC, 'ui-deep-v380.js', (ctx, byId, document) => {
    body = fakeEl('div'); body.id = 'sheetBody';
    bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
    bar.appendChild(fakeEl('div'));
    old = fakeEl('div'); old.id = 'oldBox';
    card = makeCard('dish380Box', '哪道菜最不挣钱', '');
    [bar, old, card].forEach(c => body.appendChild(c));
    byId.sheetBody = body; byId.hqsplit370Bar = bar;
    ctx._hqsplit370Known = {};
    document.querySelectorAll = sel =>
      sel.includes('380Box') ? [card] : [];
  });
  expect(body.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'dish380Box', 'oldBox']);
  expect(card.style.order).toBe('-13');
  expect(ev(g, '_hqsplit370Known.dish380')).toBe('ops');
  ev(g, 'v380Guard()');
  expect(body.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'dish380Box', 'oldBox']);
});

test('旧残留清干净：同一行两份、红牌两块都只留一份', () => {
  let bar, btn;
  const g = load(UI_SRC, 'ui-deep-v380.js', (ctx, byId, document) => {
    bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
    btn = fakeEl('button');
    btn.setAttribute('data-hqsplit370-group', 'reg');
    for (let i = 0; i < 2; i++) {
      const badge = fakeEl('span');
      badge.className = 'hqsplit378Badge';
      badge.textContent = '⚑ 有事2';
      btn.appendChild(badge);
    }
    bar.appendChild(btn);
    for (const id of ['hqsplit380Row', 'hqsplit379Row',
      'hqsplit380Row', 'hqsplit378Row', 'hqsplit379Row']) {
      const row = fakeEl('div'); row.id = id;
      bar.appendChild(row);
    }
    byId.hqsplit370Bar = bar;
    document.querySelectorAll = sel =>
      sel.includes('data-hqsplit370-group') ? [btn] : [];
  });
  expect(bar.children.filter(c => c.id === 'hqsplit380Row').length).toBe(1);
  expect(bar.children.filter(c => c.id === 'hqsplit379Row').length).toBe(1);
  expect(bar.children.filter(c => c.id === 'hqsplit378Row').length).toBe(1);
  expect(btn.children.filter(
    c => String(c.className).split(' ').includes('hqsplit378Badge'))
    .length).toBe(1);
  expect(ev(g, '_v380Dedupe()')).toBe(0);
});

test('纯显示不落存档，界面话只说游戏世界的事', () => {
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
