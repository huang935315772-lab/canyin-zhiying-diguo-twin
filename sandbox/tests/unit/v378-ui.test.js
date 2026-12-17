/* twin v3.78 · 界面组：每摊有事徽标、一键只看本摊
 * 有事、记住上次摊位；新行进折叠条与零重叠加固 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HQ_SRC = fs.readFileSync(path.join(SB, 'hqsplit378.js'), 'utf8');
const UI_SRC = fs.readFileSync(path.join(SB, 'ui-deep-v378.js'), 'utf8');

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
  Object.defineProperty(el, 'firstChild',
    { get: () => el.children[0] || null });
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
    b.clicks = 0;
    b.addEventListener('click', () => {
      b.clicks += 1;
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
  return card;
}
function makeHq(extraCards) {
  const root = fakeEl('div');
  const { bar, inner, btns } = makeBar('all');
  root.appendChild(bar);
  const cards = extraCards || [
    makeCard('reg378Box', '监管巡查', '待整改 2 处'),
    makeCard('compliance378Box', '食品安全', '逾期未复查'),
    makeCard('tax378Box', '税务申报', '待缴纳本月税款'),
    makeCard('store378Box', '门店排队', '今天客流平稳'),
    makeCard('mystery378Box', '天外来客', '待确认一件事'),
    makeCard('deptTbl', '部门名单', '待处理也不数它'),
    Object.assign(fakeEl('div'), { id: 'empty378Box' }),
  ];
  cards.forEach(c => root.appendChild(c));
  return { root, bar, inner, btns, cards };
}
const badgesOf = btn => btn.children.filter(
  c => String(c.className).split(' ').includes('hqsplit378Badge'));

test('首行标记、自执行幂等、显式挂载同口、巡检一个', () => {
  expect(HQ_SRC.split('\n')[0]).toBe(
    '/* ================= 总部分组查看第六步（sandbox/hqsplit378.js）v3.78 =================');
  expect(HQ_SRC).toContain('排在 hqsplit376.js 之后');
  const g = load(HQ_SRC, 'hqsplit378.js');
  expect(g.head.children.filter(c => c.id === 'hqsplit378-style').length)
    .toBe(1);
  expect(ev(g, 'hqsplit378Mount()')).toBe(true);
  expect(g.head.children.length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
});

test('每摊有事计数：收着的也数，名单与空盒不数', () => {
  const hq = makeHq();
  const g = load(HQ_SRC, 'hqsplit378.js', ctx => { ctx.__root = hq.root; });
  const counts = JSON.parse(ev(g,
    'JSON.stringify(hqsplit378TodoCounts(__root))'));
  expect(counts.todo).toEqual(
    { all: 4, ops: 0, fin: 1, reg: 2, people: 0, life: 0, other: 1 });
  expect(counts.cards).toEqual(
    { all: 5, ops: 1, fin: 1, reg: 2, people: 0, life: 0, other: 1 });
});

test('红牌与一句话：没事不挂牌，有事按多少排', () => {
  const g = load(HQ_SRC, 'hqsplit378.js');
  expect(ev(g, 'hqsplit378BadgeText(0)')).toBe('');
  expect(ev(g, 'hqsplit378BadgeText(3)')).toBe('⚑ 有事3');
  expect(ev(g, 'hqsplit378BadgeText(-2)')).toBe('');
  const busy = JSON.parse(ev(g, 'JSON.stringify(hqsplit378BusyGroups(' +
    '{todo:{all:6,ops:1,fin:2,reg:2,people:0,life:0,other:1}}))'));
  expect(busy.map(x => x.key)).toEqual(['fin', 'reg', 'ops', 'other']);
  expect(busy[0]).toEqual(
    { key: 'fin', label: '财务税务', mark: '◆', todo: 2 });
  expect(ev(g, 'hqsplit378StatusText({todo:{all:0}})'))
    .toContain('各摊都没有');
  expect(ev(g, 'hqsplit378StatusText(' +
    '{todo:{all:3,reg:2,fin:1}})'))
    .toContain('合规监管 2 张、财务税务 1 张');
});

test('徽标挂上分组按钮、哪摊有事一行摆好，巡检不重复摆', () => {
  const hq = makeHq();
  const g = load(HQ_SRC, 'hqsplit378.js', (ctx, byId) => {
    byId.hqsplit370Bar = hq.bar;
  });
  expect(badgesOf(hq.btns.all).map(b => b.textContent))
    .toEqual(['⚑ 有事4']);
  expect(badgesOf(hq.btns.reg).map(b => b.textContent))
    .toEqual(['⚑ 有事2']);
  expect(badgesOf(hq.btns.fin).map(b => b.textContent))
    .toEqual(['⚑ 有事1']);
  expect(badgesOf(hq.btns.life)).toEqual([]);
  expect(hq.btns.reg.getAttribute('title')).toContain('有 2 张卡');
  const rows = hq.bar.children.filter(c => c.id === 'hqsplit378Row');
  expect(rows.length).toBe(1);
  const chips = rows[0].querySelector('#hqsplit378Chips').children;
  expect(chips.map(c => c.textContent)).toEqual([
    '⚖ 合规监管 · 有事 2 张',
    '◆ 财务税务 · 有事 1 张',
    '• 没归摊的 · 有事 1 张',
  ]);
  expect(chips[0].getAttribute('aria-label'))
    .toBe('只看合规监管这一摊有事要办的卡');
  expect(rows[0].querySelector('#hqsplit378Status').textContent)
    .toContain('哪摊有事一眼看清');
  ev(g, 'hqsplit378Guard()');
  expect(hq.bar.children.filter(c => c.id === 'hqsplit378Row').length)
    .toBe(1);
  expect(badgesOf(hq.btns.reg).length).toBe(1);
  /* 卡上的话变了，红牌跟着变：税务办完就不挂牌 */
  hq.cards[2].textContent = '税务申报\n本月都缴清了';
  ev(g, 'hqsplit378Guard()');
  expect(badgesOf(hq.btns.fin)).toEqual([]);
  expect(badgesOf(hq.btns.all).map(b => b.textContent))
    .toEqual(['⚑ 有事3']);
});

test('一键只看本摊有事：切摊并打开只看有事，看全部摊都回来', () => {
  const hq = makeHq();
  const todoBtn = fakeEl('button');
  todoBtn.id = 'hqsplit375Todo';
  todoBtn.setAttribute('aria-pressed', 'false');
  todoBtn.addEventListener('click', () => {
    todoBtn.setAttribute('aria-pressed',
      todoBtn.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
  });
  hq.bar.appendChild(todoBtn);
  const g = load(HQ_SRC, 'hqsplit378.js', (ctx, byId) => {
    byId.hqsplit370Bar = hq.bar;
  });
  const row = hq.bar.querySelector('#hqsplit378Row');
  const chip = row.querySelector('#hqsplit378Chips').children[0];
  chip.click();
  expect(hq.btns.reg.getAttribute('aria-pressed')).toBe('true');
  expect(todoBtn.getAttribute('aria-pressed')).toBe('true');
  expect(row.querySelector('#hqsplit378Status').textContent)
    .toContain('正在只看「合规监管」有事要办的卡');
  expect(ev(g, '_hqsplit378LastGroup')).toBe('reg');
  row.querySelector('#hqsplit378All').click();
  expect(hq.btns.all.getAttribute('aria-pressed')).toBe('true');
  expect(todoBtn.getAttribute('aria-pressed')).toBe('false');
  expect(row.querySelector('#hqsplit378Status').textContent)
    .toContain('哪摊有事一眼看清');
});

test('记住上次摊位：重开总部页回到那摊，看全部就不硬切', () => {
  const hq = makeHq();
  const g = load(HQ_SRC, 'hqsplit378.js', (ctx, byId) => {
    byId.hqsplit370Bar = hq.bar;
  });
  expect(ev(g, "hqsplit378Remember('fin')")).toBe('fin');
  expect(ev(g, "hqsplit378Remember('瞎编的摊')")).toBe('fin');
  /* 新的一张总部页，条还停在全部 */
  const hq2 = makeHq();
  g.byId.hqsplit370Bar = hq2.bar;
  ev(g, 'hqsplit378Guard()');
  expect(hq2.btns.fin.clicks).toBe(1);
  expect(hq2.btns.fin.getAttribute('aria-pressed')).toBe('true');
  ev(g, 'hqsplit378Guard()');
  expect(hq2.btns.fin.clicks).toBe(1); /* 不重复点 */
  expect(hq2.bar.querySelector('#hqsplit378Row')).toBeTruthy();
  /* 上次看的是全部，重开就停在全部 */
  hq2.btns.all.click();
  ev(g, 'hqsplit378Guard()');
  expect(ev(g, '_hqsplit378LastGroup')).toBe('all');
  const hq3 = makeHq();
  g.byId.hqsplit370Bar = hq3.bar;
  ev(g, 'hqsplit378Guard()');
  expect(GROUPS.reduce((n, k) => n + hq3.btns[k].clicks, 0)).toBe(0);
});

test('加固首行标记、自执行幂等、显式挂载同口、巡检一个', () => {
  expect(UI_SRC.split('\n')[0]).toBe(
    '/* ================= 零重叠加固 v3.78（sandbox/ui-deep-v378.js） =================');
  expect(UI_SRC).toContain('排在 ui-deep-v377.js 之后');
  const g = load(UI_SRC, 'ui-deep-v378.js');
  expect(g.head.children.filter(c => c.id === 'v378-style').length).toBe(1);
  expect(ev(g, 'ui378Mount()')).toBe(true);
  expect(g.head.children.length).toBe(1);
  expect(g.timers.length).toBe(1);
  expect(g.timers[0][1]).toBe(1500);
});

test('新行进折叠条、红牌不接点击、新卡同口径、三档不溢出', () => {
  const g = load(UI_SRC, 'ui-deep-v378.js');
  const css = ev(g, 'V378_CSS');
  for (const frag of [
    '#hqsplit370Bar:not(.v377Open) #hqsplit378Row{display:none!important}',
    '#hqsplit378Row{background:#10263F;border-radius:10px',
    '#hqsplit370Bar .hqsplit378Badge{pointer-events:none',
    '#hqsplit378Row .hqsplit378Chip,#hqsplit378Row .hqsplit378AllBtn{' +
      'min-height:44px;min-width:44px;max-width:100%',
    '#sheetBody [id$="378Box"]{max-width:100%;min-width:0',
    '#sheetBody [id$="378Box"]:empty{display:none!important',
    '#sheetBody [id$="378Box"] table{display:block;max-width:100%',
    '#sheetBody>*{max-width:100%;min-width:0;box-sizing:border-box;' +
      'scroll-margin-top:76px}',
    'html,body{max-width:100dvw;overflow-x:hidden;overflow-x:clip}',
  ]) expect(css).toContain(frag);
  for (const w of ['max-width:1280px', 'max-width:1440px',
    'max-width:1920px']) expect(css).toContain(w);
  expect(css).not.toContain('width:100vw');
  expect(css).not.toContain('transform:scale');
  const hqCss = load(HQ_SRC, 'hqsplit378.js');
  expect(ev(hqCss, 'V378HQ_CSS')).toContain(
    '.hqsplit378Chip,.hqsplit378AllBtn{min-height:44px;min-width:44px');
  expect(ev(hqCss, 'V378HQ_CSS')).toContain('pointer-events:none');
});

test('新卡归组：认卡号头与卡名，认不出不硬塞', () => {
  const g = load(UI_SRC, 'ui-deep-v378.js');
  const cls = (id, t) => ev(g,
    `v378Classify(${JSON.stringify(id)},${JSON.stringify(t)})`);
  expect(cls('tax378Box', '申报对账')).toBe('fin');
  expect(cls('dish378Box', '哪道菜最不挣钱')).toBe('ops');
  expect(cls('org378Box', '接班人够不够')).toBe('people');
  expect(cls('reg378Box', '监管巡查')).toBe('reg');
  expect(cls('family378Box', '一起过日子')).toBe('life');
  expect(cls('mystery378Box', '天外来客')).toBe('');
  expect(cls('', '门店排队太长')).toBe('ops');
  expect(cls(null, null)).toBe('');
});

test('新卡置顶并登记归摊，只摆一次', () => {
  let body, bar, card, old;
  const g = load(UI_SRC, 'ui-deep-v378.js', (ctx, byId, document) => {
    body = fakeEl('div'); body.id = 'sheetBody';
    bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
    bar.appendChild(fakeEl('div'));
    old = fakeEl('div'); old.id = 'oldBox';
    card = makeCard('dish378Box', '哪道菜最不挣钱', '');
    [bar, old, card].forEach(c => body.appendChild(c));
    byId.sheetBody = body; byId.hqsplit370Bar = bar;
    ctx._hqsplit370Known = {};
    document.querySelectorAll = sel =>
      sel.includes('378Box') ? [card] : [];
  });
  expect(body.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'dish378Box', 'oldBox']);
  expect(card.style.order).toBe('-11');
  expect(ev(g, '_hqsplit370Known.dish378')).toBe('ops');
  ev(g, 'v378Guard()');
  expect(body.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'dish378Box', 'oldBox']);
});

test('旧残留清干净：同一行两份、红牌两块都只留一份', () => {
  let bar, btn;
  const g = load(UI_SRC, 'ui-deep-v378.js', (ctx, byId, document) => {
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
    for (const id of ['hqsplit378Row', 'hqsplit376Row',
      'hqsplit378Row', 'hqsplit375Tools', 'hqsplit376Row']) {
      const row = fakeEl('div'); row.id = id;
      bar.appendChild(row);
    }
    byId.hqsplit370Bar = bar;
    document.querySelectorAll = sel =>
      sel.includes('data-hqsplit370-group') ? [btn] : [];
  });
  expect(bar.children.filter(c => c.id === 'hqsplit378Row').length).toBe(1);
  expect(bar.children.filter(c => c.id === 'hqsplit376Row').length).toBe(1);
  expect(bar.children.filter(c => c.id === 'hqsplit375Tools').length).toBe(1);
  expect(badgesOf(btn).length).toBe(1);
  expect(ev(g, '_v378Dedupe()')).toBe(0);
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
