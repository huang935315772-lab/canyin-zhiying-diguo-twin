/* twin v4.01 界面组：总部长页拆摊补齐——没归摊的卡
 * 登记归摊、外层没名字的照里层认、默认只摆经营门店
 * 那一摊（点全部看全）、分组条工具钮折叠只留摊位+
 * 只看有事+找卡目录、重复密度钮收走。纯显示不改账、
 * 不落键。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui401.js'), 'utf8');
const HQ = fs.readFileSync(path.join(SB, 'hqsplit370.js'), 'utf8');

function matchOne(el, s) {
  s = s.trim().split(/\s+/).pop();
  if (s[0] === '#') return el.id === s.slice(1);
  if (s[0] === '.') return String(el.className).split(' ').includes(s.slice(1));
  if (s[0] === '[') {
    const conds = [...s.matchAll(/\[([a-z-]+)([$^]?=)"([^"]*)"\]/g)];
    return conds.length > 0 && conds.every(([, attr, op, val]) => {
      const got = attr === 'id' ? String(el.id) : String(el.attrs[attr] ?? '');
      return op === '$=' ? got.endsWith(val)
        : op === '^=' ? got.startsWith(val) : got === val;
    });
  }
  return String(el.tagName).toLowerCase() === s.toLowerCase();
}
function matches(el, sel) {
  return String(sel).split(',').some(s => matchOne(el, s));
}
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    offsetHeight: 0, offsetWidth: 0,
    appendChild(c) {
      if (c.parentNode) {
        const j = c.parentNode.children.indexOf(c);
        if (j >= 0) c.parentNode.children.splice(j, 1);
      }
      c.parentNode = el; el.children.push(c); return c;
    },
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
    click() { el.fire('click'); },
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
  return el;
}
function card(outerId, innerId, title) {
  const c = fakeEl('div'); c.id = outerId;
  const inner = fakeEl('div'); inner.id = innerId;
  const h = fakeEl('h4'); h.textContent = title;
  inner.appendChild(h); c.appendChild(inner);
  c.textContent = title + '正文';
  return c;
}
function btn(id, text, attrs) {
  const b = fakeEl('button'); b.id = id; b.textContent = text;
  Object.assign(b.attrs, attrs || {});
  return b;
}
function load() {
  const head = fakeEl('head');
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const inner = fakeEl('div');
  bar.appendChild(inner); sheetBody.appendChild(bar);
  for (const [key, label] of [['all', '全部'], ['ops', '经营门店'],
      ['fin', '财务税务'], ['reg', '合规监管'],
      ['people', '人事组织'], ['life', '街坊生活']]) {
    inner.appendChild(btn('', label,
      { 'data-hqsplit370-group': key }));
  }
  inner.appendChild(btn('v377DirToggle', '找卡目录'));
  inner.appendChild(btn('v390BusyBtn', '只看有事的卡'));
  for (const id of ['ui391AllBtn', 'ui392BackBtn',
      'ui394DensityBtn', 'ui395MarkBtn', 'ui396OnlyNewBtn',
      'ui398LastBtn', 'ui399FirstBtn', 'ui400BusyBtn',
      'v387DensityBtn']) {
    inner.appendChild(btn(id, id));
  }
  const overview = fakeEl('div');
  const dept = fakeEl('div'); dept.id = 'deptTbl';
  overview.appendChild(dept); overview.textContent = '部门名单';
  sheetBody.appendChild(overview);
  const kitchen = card('', 'kitchen331Box', '后厨三道工序');
  const org = card('', 'orgAlignBox', '部门协调与人才梯队');
  const gov = card('gov352Box', 'gov352CardBox', '政府监管');
  const fin = card('chain398aBox', 'chain398aCardBox', '储值卡');
  const people = card('chain398bBox', 'chain398bCardBox', '员工餐');
  const life = card('', 'popBox', '周边居民');
  const morning = card('mbWrap', '', '老板今日三件事');
  const asset = card('asset400Box', 'asset400CardBox', '食材册添新味');
  [kitchen, org, gov, fin, people, life, morning, asset]
    .forEach(c => sheetBody.appendChild(c));
  const find = id => (sheetBody.id === id ? sheetBody : null) ||
    sheetBody.querySelectorAll('#' + id)[0] ||
    head.children.find(c => c.id === id) || null;
  const document = { head, createElement: t => fakeEl(t),
    getElementById: find,
    querySelectorAll: sel => sheetBody.querySelectorAll(sel) };
  const ctx = { console, document, setInterval: () => 0,
    setTimeout: fn => { fn(); return 0; } };
  createContext(ctx);
  runInContext(HQ, ctx, { filename: 'hqsplit370.js' });
  // 前几版先登记错了摊，ui401 须照事改过来
  ctx._hqsplit370Known.chain398a = 'ops';
  ctx._hqsplit370Known.chain398b = 'ops';
  runInContext(SRC, ctx, { filename: 'ui401.js' });
  return { ctx, head, sheetBody, bar, inner, overview,
    kitchen, org, gov, fin, people, life, morning, asset };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('没归摊的卡逐张登记，外层没名字的照里层认摊', () => {
  const { ctx, kitchen, org, life } = load();
  const known = ctx._hqsplit370Known;
  for (const [bare, group] of [
    ['orgalign', 'people'], ['orgexec', 'people'],
    ['orgregion', 'people'], ['orgstaff', 'people'],
    ['orgpage', 'people'], ['orgdyn', 'people'],
    ['orgloop', 'people'], ['orgpeople', 'people'],
    ['orgreport', 'people'], ['gov352', 'reg'],
    ['kitchen331', 'ops'], ['orderinv334', 'ops'],
    ['orderreview336', 'ops'], ['equipsafe339', 'ops'],
    ['delivery342', 'ops'], ['storecheckout343', 'ops'],
    ['storecrew344', 'ops'], ['storeorder328', 'ops'],
    ['pt326', 'ops'], ['scene3d346', 'ops'],
    ['assetlib348', 'ops'], ['mbwrap', 'ops'],
    ['qcare325', 'ops'], ['delegate347', 'ops'],
    ['pop', 'life'], ['pstwrap', 'life'],
    ['fin3', 'fin'], ['ccalwrap', 'fin'],
    ['chain398a', 'fin'], ['chain398b', 'people'],
    ['chain399a', 'ops'], ['chain399b', 'ops'],
    ['chain400a', 'ops'], ['chain400b', 'ops'],
    ['asset398', 'ops'], ['asset399', 'ops'], ['asset400', 'ops'],
  ]) {
    expect(known[bare], bare).toBe(group);
    expect(ev(ctx, `ui401Classify('${bare}Box')`), bare).toBe(group);
  }
  expect(kitchen.id).toBe('kitchen331BoxWrap');
  expect(org.id).toBe('orgAlignBoxWrap');
  expect(life.id).toBe('popBoxWrap');
  expect(known.kitchen331boxwrap).toBe('ops');
  expect(known.orgalignboxwrap).toBe('people');
  expect(ev(ctx, "ui401Classify('chain398aCardBox')")).toBe('');
});

test('默认只摆经营门店摊，点全部看全，同一页不抢回去', () => {
  const { ctx, sheetBody, overview, kitchen, org, gov,
    fin, people, life, morning, asset } = load();
  // 自执行已摆好：经营门店 + 概览摆着，其余摊收起
  expect(kitchen.style.display).not.toBe('none');
  expect(morning.style.display).not.toBe('none');
  expect(asset.style.display).not.toBe('none');
  expect(overview.style.display).not.toBe('none');
  for (const c of [org, gov, fin, people, life]) {
    expect(c.style.display).toBe('none');
  }
  expect(ev(ctx, '_hqsplit370Current')).toBe('ops');
  // 用户点全部：全都回来，巡检不再抢回经营门店
  ev(ctx, "hqsplit370Apply(document.getElementById('sheetBody'), 'all')");
  ev(ctx, 'ui401Guard()');
  for (const c of [org, gov, fin, people, life]) {
    expect(c.style.display).not.toBe('none');
  }
  expect(ev(ctx, '_hqsplit370Current')).toBe('all');
  expect(sheetBody.children.length).toBeGreaterThan(5);
});

test('工具钮折叠：只留摊位+只看有事+找卡目录，重复密度钮收走', () => {
  const { ctx, inner } = load();
  const row = inner.querySelectorAll('#ui401ToolRow')[0];
  const toggle = inner.querySelectorAll('#ui401ToolsBtn')[0];
  expect(row).toBeTruthy();
  expect(toggle.textContent).toBe('更多工具');
  expect(toggle.attrs['aria-expanded']).toBe('false');
  expect(row.hidden).toBe(true);
  expect(row.style.display).toBe('none');
  for (const id of ['ui391AllBtn', 'ui392BackBtn',
      'ui394DensityBtn', 'ui395MarkBtn', 'ui396OnlyNewBtn',
      'ui398LastBtn', 'ui399FirstBtn', 'ui400BusyBtn']) {
    const tool = row.querySelectorAll('#' + id)[0];
    expect(tool, id).toBeTruthy();
    expect(tool.parentNode).toBe(row);
  }
  // 常摆的还在分组条那一行里，没被搬走
  for (const id of ['v377DirToggle', 'v390BusyBtn']) {
    const keep = inner.querySelectorAll('#' + id)[0];
    expect(keep.parentNode).toBe(inner);
  }
  expect(inner.children.filter(
    c => c.attrs['data-hqsplit370-group'])).toHaveLength(6);
  // 重复密度钮收走，只留 ui394 那枚（在折叠行里）
  expect(inner.querySelectorAll('#v387DensityBtn')).toHaveLength(0);
  expect(row.querySelectorAll('#ui394DensityBtn')).toHaveLength(1);
  // 点开摆出来，再点收回
  toggle.click();
  expect(row.hidden).toBe(false);
  expect(row.style.display).toBe('flex');
  expect(toggle.textContent).toBe('收起工具');
  expect(toggle.attrs['aria-expanded']).toBe('true');
  toggle.click();
  expect(row.hidden).toBe(true);
  // 重复挂载不摆第二份
  ev(ctx, 'ui401Mount()'); ev(ctx, 'ui401Guard()');
  expect(inner.querySelectorAll('#ui401ToolsBtn')).toHaveLength(1);
  expect(inner.querySelectorAll('#ui401ToolRow')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(ev(ctx, 'UI401_CSS')).toContain('min-height:44px');
});
