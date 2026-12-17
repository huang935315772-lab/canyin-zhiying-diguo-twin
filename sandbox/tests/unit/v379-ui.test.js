/* twin v3.79 · 界面组：本摊先看这三张按急事排、
 * 点名跳卡亮金边；新行进折叠条与零重叠加固 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HQ_SRC = fs.readFileSync(path.join(SB, 'hqsplit379.js'), 'utf8');
const UI_SRC = fs.readFileSync(path.join(SB, 'ui-deep-v379.js'), 'utf8');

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
    makeCard('store379Box', '门店排队', '待处理一件事'),
    makeCard('tax379Box', '税务申报', '逾期未缴，催办中'),
    makeCard('reg379Box', '监管巡查', '待整改 2 处'),
    makeCard('supply379Box', '食材采购', '牛肉断供，缺货'),
    makeCard('family379Box', '一起过日子', '今天天气不错'),
    makeCard('deptTbl', '部门名单', '逾期也不挑它'),
    Object.assign(fakeEl('div'), { id: 'empty379Box' }),
  ];
  cards.forEach(c => root.appendChild(c));
  return { root, bar, inner, btns, cards };
}

test('首行标记、自执行幂等、显式挂载同口、巡检一个', () => {
  expect(HQ_SRC.split('\n')[0]).toBe(
    '/* ================= 总部分组查看第七步（sandbox/hqsplit379.js）v3.79 =================');
  expect(HQ_SRC).toContain('排在 hqsplit378.js 之后');
  const g = load(HQ_SRC, 'hqsplit379.js');
  expect(g.head.children.filter(c => c.id === 'hqsplit379-style').length)
    .toBe(1);
  expect(ev(g, 'hqsplit379Mount()')).toBe(true);
  expect(g.head.children.length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
});

test('急事分等：逾期欠费最急，同一句刷屏封顶', () => {
  const g = load(HQ_SRC, 'hqsplit379.js');
  const score = t => JSON.parse(ev(g,
    `JSON.stringify(hqsplit379Score(${JSON.stringify(t)}))`));
  expect(score('今天客流平稳')).toEqual(
    { score: 0, hits: 0, reason: '' });
  expect(score('待处理一件事').score).toBe(1);
  expect(score('待整改 2 处').score).toBe(2);
  expect(score('逾期未缴').score).toBeGreaterThan(
    score('待整改').score);
  expect(score('逾期未缴').reason).toBe('逾期');
  /* 逾期写十遍也只算三遍 */
  expect(score('逾期'.repeat(10)).score).toBe(9);
  expect(score(null).score).toBe(0);
});

test('挑三张：全部里最急在前，本摊只挑本摊，只挑有事不凑数', () => {
  const hq = makeHq();
  const g = load(HQ_SRC, 'hqsplit379.js', ctx => { ctx.__root = hq.root; });
  const pick = (grp, only) => JSON.parse(ev(g,
    `JSON.stringify(hqsplit379Pick(__root,${JSON.stringify(grp)},3,${!!only}))`));
  const all = pick('all');
  expect(all.map(c => c.id)).toEqual(
    ['tax379Box', 'supply379Box', 'reg379Box']);
  expect(all[0].reason).toBe('逾期');
  expect(pick('ops').map(c => c.id)).toEqual(
    ['supply379Box', 'store379Box']);
  expect(pick('ops', true).map(c => c.id)).toEqual(
    ['supply379Box', 'store379Box']);
  expect(pick('life', true)).toEqual([]);
  expect(pick('life').map(c => c.id)).toEqual(['family379Box']);
  expect(pick('瞎编的摊')).toEqual([]);
});

test('按钮话与一句话：名次圈加急事原话，没急事说清', () => {
  const g = load(HQ_SRC, 'hqsplit379.js');
  expect(ev(g, "hqsplit379ChipText({title:'税务申报',score:6," +
    "reason:'逾期'},0)")).toBe('① ⚑ 税务申报 · 逾期');
  expect(ev(g, "hqsplit379ChipText({title:'一起过日子',score:0," +
    "reason:''},1)")).toBe('② 一起过日子');
  expect(ev(g, "hqsplit379StatusText([{score:6}],'fin')"))
    .toContain('「财务税务」先看这1张');
  expect(ev(g, "hqsplit379StatusText([{score:0},{score:0}],'life')"))
    .toContain('没有写着待处理、逾期这类话的卡');
  expect(ev(g, "hqsplit379StatusText([],'life')"))
    .toContain('没有要先看的卡');
});

test('一行摆好、点名跳卡亮金边、切摊跟着重排，巡检不重复摆', () => {
  const hq = makeHq();
  const g = load(HQ_SRC, 'hqsplit379.js', (ctx, byId) => {
    byId.hqsplit370Bar = hq.bar;
  });
  const rows = hq.bar.children.filter(c => c.id === 'hqsplit379Row');
  expect(rows.length).toBe(1);
  const chips = rows[0].querySelector('#hqsplit379Chips').children;
  expect(chips.map(c => c.textContent)).toEqual([
    '① ⚑ 税务申报 · 逾期',
    '② ⚑ 食材采购 · 断供',
    '③ ⚑ 监管巡查 · 待整改',
  ]);
  expect(chips[0].getAttribute('aria-label'))
    .toBe('跳到「税务申报」这张卡，卡上写着逾期');
  expect(rows[0].querySelector('#hqsplit379Status').textContent)
    .toContain('「全部」先看这3张');
  chips[1].click();
  expect(hq.cards[3].scrolled).toBe(1);
  expect(hq.cards[3].className).toContain('hqsplit379Flash');
  chips[0].click();
  expect(hq.cards[1].className).toContain('hqsplit379Flash');
  expect(hq.cards[3].className).not.toContain('hqsplit379Flash');
  /* 切到街坊生活那一摊，三张跟着换成本摊的 */
  hq.btns.life.click();
  ev(g, 'hqsplit379Guard()');
  const chips2 = rows[0].querySelector('#hqsplit379Chips').children;
  expect(chips2.map(c => c.textContent)).toEqual(['① 一起过日子']);
  expect(rows[0].querySelector('#hqsplit379Status').textContent)
    .toContain('「街坊生活」这会儿没有写着');
  ev(g, 'hqsplit379Guard()');
  expect(hq.bar.children.filter(c => c.id === 'hqsplit379Row').length)
    .toBe(1);
  /* 卡不在了点名不报错 */
  expect(ev(g, "hqsplit379Go(document.getElementById('hqsplit370Bar')," +
    "'没这张卡')")).toBe(false);
});

test('只看有事打开时只挑有事的卡，免得跳到收着的卡', () => {
  const hq = makeHq('life');
  const todoBtn = fakeEl('button');
  todoBtn.id = 'hqsplit375Todo';
  todoBtn.setAttribute('aria-pressed', 'true');
  hq.bar.appendChild(todoBtn);
  load(HQ_SRC, 'hqsplit379.js', (ctx, byId) => {
    byId.hqsplit370Bar = hq.bar;
  });
  const row = hq.bar.querySelector('#hqsplit379Row');
  expect(row.querySelector('#hqsplit379Chips').children.length).toBe(0);
  expect(row.querySelector('#hqsplit379Status').textContent)
    .toContain('没有要先看的卡');
});

test('加固首行标记、自执行幂等、显式挂载同口、巡检一个', () => {
  expect(UI_SRC.split('\n')[0]).toBe(
    '/* ================= 零重叠加固 v3.79（sandbox/ui-deep-v379.js） =================');
  expect(UI_SRC).toContain('排在 ui-deep-v378.js 之后');
  const g = load(UI_SRC, 'ui-deep-v379.js');
  expect(g.head.children.filter(c => c.id === 'v379-style').length).toBe(1);
  expect(ev(g, 'ui379Mount()')).toBe(true);
  expect(g.head.children.length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
});

test('新行进折叠条、抽屉弹层四边钳制、新卡同口径、三档不溢出', () => {
  const g = load(UI_SRC, 'ui-deep-v379.js');
  const css = ev(g, 'V379_CSS');
  for (const frag of [
    '#hqsplit370Bar:not(.v377Open) #hqsplit379Row{display:none!important}',
    '#hqsplit379Row{background:#10263F;border-radius:10px',
    '#hqsplit379Row .hqsplit379Chip{min-height:44px;min-width:44px;' +
      'max-width:100%',
    '#sheetBody .hqsplit379Flash{outline:3px solid',
    '#sheetBody [id$="379Box"]{max-width:100%;min-width:0',
    '#sheetBody [id$="379Box"]:empty{display:none!important',
    '#sheetBody [id$="379Box"] table{display:block;max-width:100%',
    '[role="dialog"]{max-width:calc(100dvw - 32px);' +
      'max-height:calc(100dvh - 32px)',
    '#toast,#cityPanel{max-width:calc(100dvw - 32px)',
    '#sheetBody>*{max-width:100%;min-width:0;box-sizing:border-box;' +
      'scroll-margin-top:76px}',
    'html,body{max-width:100dvw;overflow-x:hidden;overflow-x:clip}',
    '#hqsplit379Row .hqsplit379Chip{flex:1 1 100%}',
  ]) expect(css).toContain(frag);
  for (const w of ['max-width:1280px', 'max-width:1440px',
    'max-width:1920px']) expect(css).toContain(w);
  expect(css).not.toContain('width:100vw');
  expect(css).not.toContain('transform:scale');
  const hqCss = load(HQ_SRC, 'hqsplit379.js');
  expect(ev(hqCss, 'V379HQ_CSS')).toContain(
    '.hqsplit379Chip{min-height:44px;min-width:44px');
  expect(ev(hqCss, 'V379HQ_CSS')).toContain('overflow-wrap:anywhere');
});

test('新卡归组：认卡号头与卡名，认不出不硬塞', () => {
  const g = load(UI_SRC, 'ui-deep-v379.js');
  const cls = (id, t) => ev(g,
    `v379Classify(${JSON.stringify(id)},${JSON.stringify(t)})`);
  expect(cls('tax379Box', '申报对账')).toBe('fin');
  expect(cls('dish379Box', '哪道菜最不挣钱')).toBe('ops');
  expect(cls('org379Box', '接班人够不够')).toBe('people');
  expect(cls('reg379Box', '监管巡查')).toBe('reg');
  expect(cls('family379Box', '一起过日子')).toBe('life');
  expect(cls('mystery379Box', '天外来客')).toBe('');
  expect(cls('', '门店排队太长')).toBe('ops');
  expect(cls(null, null)).toBe('');
});

test('新卡置顶并登记归摊，只摆一次', () => {
  let body, bar, card, old;
  const g = load(UI_SRC, 'ui-deep-v379.js', (ctx, byId, document) => {
    body = fakeEl('div'); body.id = 'sheetBody';
    bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
    bar.appendChild(fakeEl('div'));
    old = fakeEl('div'); old.id = 'oldBox';
    card = makeCard('dish379Box', '哪道菜最不挣钱', '');
    [bar, old, card].forEach(c => body.appendChild(c));
    byId.sheetBody = body; byId.hqsplit370Bar = bar;
    ctx._hqsplit370Known = {};
    document.querySelectorAll = sel =>
      sel.includes('379Box') ? [card] : [];
  });
  expect(body.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'dish379Box', 'oldBox']);
  expect(card.style.order).toBe('-12');
  expect(ev(g, '_hqsplit370Known.dish379')).toBe('ops');
  ev(g, 'v379Guard()');
  expect(body.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'dish379Box', 'oldBox']);
});

test('旧残留清干净：同一行两份、红牌两块都只留一份', () => {
  let bar, btn;
  const g = load(UI_SRC, 'ui-deep-v379.js', (ctx, byId, document) => {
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
    for (const id of ['hqsplit379Row', 'hqsplit378Row',
      'hqsplit379Row', 'hqsplit376Row', 'hqsplit378Row']) {
      const row = fakeEl('div'); row.id = id;
      bar.appendChild(row);
    }
    byId.hqsplit370Bar = bar;
    document.querySelectorAll = sel =>
      sel.includes('data-hqsplit370-group') ? [btn] : [];
  });
  expect(bar.children.filter(c => c.id === 'hqsplit379Row').length).toBe(1);
  expect(bar.children.filter(c => c.id === 'hqsplit378Row').length).toBe(1);
  expect(bar.children.filter(c => c.id === 'hqsplit376Row').length).toBe(1);
  expect(btn.children.filter(
    c => String(c.className).split(' ').includes('hqsplit378Badge'))
    .length).toBe(1);
  expect(ev(g, '_v379Dedupe()')).toBe(0);
});

test('纯显示不落存档，界面话只说游戏世界的事', () => {
  for (const src of [HQ_SRC, UI_SRC]) {
    expect(src).not.toContain('localStorage');
    expect(src).not.toContain('sessionStorage');
    expect(src).not.toContain('setItem');
    const visible = src.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const banned of ['引擎', '模型', '状态机', 'LLM', '工作台',
      '皮肤', '口径', '架构', '挂载区', '巡检', '自执行',
      ]) {
      expect(visible).not.toContain(banned);
    }
  }
});
