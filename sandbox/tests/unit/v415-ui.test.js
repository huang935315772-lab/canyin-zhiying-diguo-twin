/* twin v4.15 界面组：总部徽标名单里「只看已逾期
 * 的」+ 右面板合理性遗留两项（本市今日营收分子
 * 只算本市、人口/GDP 标基数年）。逾期照卡面话认：
 * 逾期/已过期/过期未处理算，将到期/临近到期/未逾
 * 期/暂无逾期/逾期为零不算；与没看过、最急五张、
 * 按急事排、还没排上、排上了叠着用交集计数同步，
 * 叠得一张不剩直说都收在别的档里了；没哪张逾期、
 * 或都逾期时按不动直说不用挑；纯显示不落键、弹层
 * 开让开、44px；chain415a/chain415b/asset415 新
 * 卡登记归经营门店那摊、加固置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC406 = fs.readFileSync(path.join(SB, 'ui406.js'), 'utf8');
const SRC407 = fs.readFileSync(path.join(SB, 'ui407.js'), 'utf8');
const SRC408 = fs.readFileSync(path.join(SB, 'ui408.js'), 'utf8');
const SRC410 = fs.readFileSync(path.join(SB, 'ui410.js'), 'utf8');
const SRC411 = fs.readFileSync(path.join(SB, 'ui411.js'), 'utf8');
const SRC412 = fs.readFileSync(path.join(SB, 'ui412.js'), 'utf8');
const SRC414 = fs.readFileSync(path.join(SB, 'ui414.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui415.js'), 'utf8');
const CITY = fs.readFileSync(path.join(SB, 'citystats.js'), 'utf8');
const CPRENDER = fs.readFileSync(path.join(SB, 'citypanel-render.js'), 'utf8');

function matchOne(el, s) {
  s = s.trim().split(/\s+/).pop();
  const nots = [...s.matchAll(/:not\(([^)]*)\)/g)].map(m => m[1]);
  s = s.replace(/:not\([^)]*\)/g, '');
  if (nots.some(n => matchOne(el, n))) return false;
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
    offsetHeight: 0, offsetWidth: 0, offsetTop: 0, scrollTop: 0,
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    removeChild(c) {
      const i = el.children.indexOf(c);
      if (i >= 0) el.children.splice(i, 1);
      c.parentNode = null; return c;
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
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    addEventListener(t, fn) {
      (el.listeners[t] = el.listeners[t] || []).push(fn);
    },
    fire(t, ev) {
      (el.listeners[t] || []).slice().forEach(fn => fn(ev || {}));
    },
    click() { el.fire('click', { target: el }); },
    focus() { el.focused = true; },
    scrollIntoView(opts) { el.scrolled = opts || true; },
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
    } });
  return el;
}
function card(id, title, body) {
  const c = fakeEl('div'); c.id = id;
  const inner = fakeEl('div'); inner.className = 'miniCard';
  const h = fakeEl('h4'); h.textContent = title; inner.appendChild(h);
  const b = fakeEl('div'); b.textContent = body || '正文';
  inner.appendChild(b);
  const cb = fakeEl('div');
  cb.id = id.replace(/Box$/, 'CardBox');
  cb.textContent = body || '正文';
  inner.appendChild(cb);
  c.appendChild(inner);
  c.textContent = title + (body || '正文');
  return c;
}
function load() {
  const head = fakeEl('head');
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const inner = fakeEl('div'); inner.textContent = '分组';
  bar.appendChild(inner); sheetBody.appendChild(bar);
  const extra = fakeEl('div');
  const find = id => (sheetBody.id === id ? sheetBody : null) ||
    sheetBody.querySelectorAll('#' + id)[0] ||
    extra.querySelectorAll('#' + id)[0] ||
    head.children.find(c => c.id === id) || null;
  const document = { head, createElement: t => fakeEl(t),
    getElementById: find, activeElement: null,
    querySelectorAll: sel => sheetBody.querySelectorAll(sel)
      .concat(extra.querySelectorAll(sel)) };
  const ctx = { console, document, setInterval: () => 0,
    setTimeout: (fn) => { fn(); return 0; },
    matchMedia: () => ({ matches: false }),
    _hqsplit370Known: {},
    ui404Classify: id => (id === 'chain404aBox' ? 'ops' : ''),
    ui403Classify: id => (id === 'chain403aBox' ? 'ops' : ''),
    ui402Classify: id => (id === 'chain402aBox' ? 'ops' : ''),
    ui401Classify: id => (id === 'orgAlignBox' ? 'people' : ''),
    ui400Classify: id => (id === 'chain400aBox' ? 'ops' : '') };
  createContext(ctx);
  runInContext(SRC406, ctx, { filename: 'ui406.js' });
  runInContext(SRC407, ctx, { filename: 'ui407.js' });
  runInContext(SRC408, ctx, { filename: 'ui408.js' });
  runInContext(SRC410, ctx, { filename: 'ui410.js' });
  runInContext(SRC411, ctx, { filename: 'ui411.js' });
  runInContext(SRC412, ctx, { filename: 'ui412.js' });
  runInContext(SRC414, ctx, { filename: 'ui414.js' });
  runInContext(SRC, ctx, { filename: 'ui415.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);
const badge = inner => inner.querySelectorAll('#ui406BusyBadgeBtn')[0];
const list = inner => inner.querySelectorAll('#ui406BusyList')[0];
const row = inner => inner.querySelectorAll('#ui407SeenRow')[0];
const allBtn = inner => inner.querySelectorAll('#ui407AllBtn')[0];
const unseenBtn = inner => inner.querySelectorAll('#ui407UnseenBtn')[0];
const urgentBtn = inner => inner.querySelectorAll('#ui410UrgentBtn')[0];
const sortBtn = inner => inner.querySelectorAll('#ui411SortBtn')[0];
const unschedBtn = inner => inner.querySelectorAll('#ui412OnlyBtn')[0];
const schedBtn = inner => inner.querySelectorAll('#ui414OnlyBtn')[0];
const onlyBtn = inner => inner.querySelectorAll('#ui415OnlyBtn')[0];
const emptyNote = inner => inner.querySelectorAll('#ui415Empty')[0];
/* 眼下摆着的卡名钮按摆的先后读：标了先后照先后，
 * 没标照名单原位；这边收走的与别的档收走的都不算
 * 摆着 */
const visibleNames = inner => list(inner).children
  .map((c, idx) => ({ c, idx }))
  .filter(x => x.c.style.display !== 'none' &&
    !String(x.c.className).split(' ').includes('ui415Hidden') && !String(x.c.className).split(' ').includes('ui414Hidden') && !String(x.c.className).split(' ').includes('ui412Hidden') && !String(x.c.className).split(' ').includes('ui410Hidden'))
  .sort((a, b) =>
    ((parseInt(a.c.style.order, 10) || 0) -
     (parseInt(b.c.style.order, 10) || 0)) || (a.idx - b.idx))
  .map(x => x.c.textContent.replace(/ · 正看着$/, ''));
function mountAll(ctx) {
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  ev(ctx, 'ui408Mount()'); ev(ctx, 'ui410Mount()');
  ev(ctx, 'ui411Mount()'); ev(ctx, 'ui412Mount()');
  ev(ctx, 'ui414Mount()'); ev(ctx, 'ui415Mount()');
}

/* 八张有事的里三张已逾期：房租逾期、证照已过期、
 * 食材过期未处理（清理已安排，与排上了那档交集一
 * 张）；库存还没排上、牛肉待排期、客人排队等位、
 * 冷柜已安排、水电将到期都不算逾期 */
function eightBusy(sheetBody) {
  const cards = [
    card('c1Box', '房租逾期', '房租逾期未缴，待处理'),
    card('c2Box', '库存预警', '库存预警，补货还没排上'),
    card('c3Box', '证照到期', '证照已过期，待处理'),
    card('c4Box', '牛肉缺货', '牛肉缺货，采购待排期'),
    card('c5Box', '食材过期', '食材过期未处理，待处理，清理已安排'),
    card('c6Box', '客人投诉', '有投诉待处理，客人排队等位'),
    card('c7Box', '冷柜故障', '冷柜故障，维修已安排'),
    card('c8Box', '水电欠费', '水电欠费将到期，缴费已排好'),
  ];
  cards.forEach(c => sheetBody.appendChild(c));
  return cards;
}
const ORIGINAL = ['《房租逾期》', '《库存预警》', '《证照到期》',
  '《牛肉缺货》', '《食材过期》', '《客人投诉》', '《冷柜故障》',
  '《水电欠费》'];
const OVERDUE = ['《房租逾期》', '《证照到期》', '《食材过期》'];

test('只看已逾期的：钮添进名单头、计数写清、挑好再点全摆回来', () => {
  const { ctx, sheetBody, inner, document } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  expect(inner.querySelectorAll('#ui415OnlyBtn')).toHaveLength(1);
  expect(row(inner).children.map(c => c.id)).toEqual(
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui407SeenEmpty',
     'ui408ClearBtn', 'ui410UrgentBtn', 'ui411SortBtn',
     'ui412OnlyBtn', 'ui412Empty', 'ui414OnlyBtn',
     'ui414Empty', 'ui415OnlyBtn', 'ui415Empty']);
  badge(inner).click();
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(ev(ctx, 'ui415OverdueCount()')).toBe(3);
  expect(onlyBtn(inner).disabled).toBe(false);
  expect(onlyBtn(inner).textContent)
    .toBe('只看已逾期的 3 张 · 共 8 张');
  expect(onlyBtn(inner).attrs['aria-pressed']).toBe('false');
  expect(emptyNote(inner).hidden).toBe(true);
  document.activeElement = list(inner).children[1];
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui415Only()')).toBe(true);
  expect(visibleNames(inner)).toEqual(OVERDUE);
  expect(list(inner).children[0].focused).toBe(true);
  expect(onlyBtn(inner).textContent)
    .toBe('已逾期的 3 张摆着 · 看全部 8 张');
  expect(onlyBtn(inner).attrs['aria-pressed']).toBe('true');
  expect(badge(inner).textContent).toBe('眼前有事 8 张 · 收起名单');
  expect(allBtn(inner).textContent).toBe('全部 8 张');
  // 别的档计数照交集报：排上了的只剩食材过期那张摆着
  ev(ctx, 'ui414Guard()'); ev(ctx, 'ui412Guard()');
  expect(schedBtn(inner).textContent)
    .toBe('只看排上了的 1 张 · 共 8 张');
  expect(sheetBody.children.every(c => c.style.display !== 'none'
    || c.id === 'hqsplit370Bar')).toBe(true);
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui415Only()')).toBe(false);
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(list(inner).children.every(c =>
    !String(c.className).split(' ').includes('ui415Hidden')))
    .toBe(true);
  ev(ctx, 'ui415Mount()'); ev(ctx, 'ui415Guard()');
  expect(inner.querySelectorAll('#ui415OnlyBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).toContain('min-height:44px');
  expect(SRC).toContain(
    '#ui406BusyList button.ui415Hidden{display:none!important}');
});

test('没哪张有事、没哪张逾期、都逾期：钮按不动直说不用挑', () => {
  const none = load();
  mountAll(none.ctx);
  expect(onlyBtn(none.inner).disabled).toBe(false); expect(onlyBtn(none.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(none.inner).textContent)
    .toBe('眼前没哪张有事，不用挑');
  expect(ev(none.ctx, 'ui415ToggleOnly()')).toBe(false);

  const soon = load();
  soon.sheetBody.appendChild(
    card('c1Box', '水电欠费', '水电欠费将到期，尚未逾期'));
  soon.sheetBody.appendChild(
    card('c2Box', '库存预警', '库存预警，暂无逾期，逾期：0'));
  mountAll(soon.ctx);
  badge(soon.inner).click();
  expect(ev(soon.ctx, 'ui415OverdueCount()')).toBe(0);
  expect(onlyBtn(soon.inner).disabled).toBe(false); expect(onlyBtn(soon.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(soon.inner).textContent)
    .toBe('没哪张说已逾期 · 共 2 张');
  expect(ev(soon.ctx, 'ui415ToggleOnly()')).toBe(false);

  const all = load();
  all.sheetBody.appendChild(
    card('c1Box', '房租逾期', '房租逾期未缴'));
  all.sheetBody.appendChild(
    card('c2Box', '证照到期', '证照已过期，待处理'));
  mountAll(all.ctx);
  badge(all.inner).click();
  expect(ev(all.ctx, 'ui415OverdueCount()')).toBe(2);
  expect(onlyBtn(all.inner).disabled).toBe(false); expect(onlyBtn(all.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(all.inner).textContent)
    .toBe('有事的都已逾期 · 共 2 张');
  expect(ev(all.ctx, 'ui415ToggleOnly()')).toBe(false);
});

test('与按急事排、没看过、排上了叠着用：交集计数同步', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  badge(inner).click();
  sortBtn(inner).click();
  const sortedAll = visibleNames(inner);
  onlyBtn(inner).click();
  expect(visibleNames(inner))
    .toEqual(sortedAll.filter(n => OVERDUE.includes(n)));
  expect(onlyBtn(inner).textContent)
    .toBe('已逾期的 3 张摆着 · 看全部 8 张');
  ev(ctx, 'ui410Guard()');
  expect(urgentBtn(inner).disabled).toBe(false); expect(urgentBtn(inner).getAttribute('aria-disabled')).toBe('true');
  expect(urgentBtn(inner).textContent)
    .toBe('眼前摆着的就 3 张，不用再挑');
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c1Box').click();
  unseenBtn(inner).click();
  expect(visibleNames(inner))
    .toEqual(sortedAll.filter(n => OVERDUE.includes(n)
      && n !== '《房租逾期》'));
  expect(onlyBtn(inner).textContent)
    .toBe('已逾期的 2 张摆着 · 看全部 8 张');
  allBtn(inner).click();
  // 再叠排上了那档：交集只剩食材过期一张，两边计数都对
  schedBtn(inner).click();
  ev(ctx, 'ui415Guard()');
  expect(visibleNames(inner)).toEqual(['《食材过期》']);
  expect(onlyBtn(inner).textContent)
    .toBe('已逾期的 1 张摆着 · 看全部 8 张');
  expect(schedBtn(inner).textContent)
    .toBe('排上了的 1 张摆着 · 看全部 8 张');
  expect(emptyNote(inner).hidden).toBe(true);
  schedBtn(inner).click();
  ev(ctx, 'ui415Guard()');
  expect(visibleNames(inner))
    .toEqual(sortedAll.filter(n => OVERDUE.includes(n)));
  onlyBtn(inner).click();
  sortBtn(inner).click();
  expect(visibleNames(inner)).toEqual(ORIGINAL);
});

test('叠得一张不剩直说都收在别的档里了；弹层让开；新卡登记置顶', () => {
  const { ctx, sheetBody, inner, extra } = load();
  sheetBody.appendChild(card('c1Box', '房租逾期', '房租逾期未缴'));
  sheetBody.appendChild(card('c2Box', '证照到期', '证照已过期，待处理'));
  sheetBody.appendChild(card('c3Box', '冷柜故障', '冷柜故障，维修已安排'));
  sheetBody.appendChild(
    card('c4Box', '夜班待办', '待处理，夜班还没排'));
  const n1 = card('chain415aBox', '新链甲', '待处理');
  const n2 = card('chain415bBox', '新链乙', '待处理');
  const n3 = card('asset415Box', '物件总册', '添新味');
  [n1, n2, n3].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  expect(ev(ctx, "ui415Classify('chain415aBox', '')")).toBe('ops');
  expect(ev(ctx, "ui415Classify('chain415bBox', '')")).toBe('ops');
  expect(ev(ctx, "ui415Classify('asset415Box', '')")).toBe('ops');
  expect(ev(ctx, "ui415Classify('chain415aCardBox', '')")).toBe('');
  expect(ev(ctx, "ui415Classify('chain414aBox', '')")).toBe('ops');
  expect(ctx._hqsplit370Known.chain415a).toBe('ops');
  expect(ctx._hqsplit370Known.chain415b).toBe('ops');
  expect(ctx._hqsplit370Known.asset415).toBe('ops');
  expect(n1.style.order).toBe('-44');
  badge(inner).click();
  onlyBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《房租逾期》', '《证照到期》']);
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c1Box').click();
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c2Box').click();
  unseenBtn(inner).click();
  expect(visibleNames(inner)).toEqual([]);
  expect(emptyNote(inner).hidden).toBe(false);
  expect(emptyNote(inner).textContent)
    .toBe('已逾期的这会儿都没摆在名单里；再点一回挑着的钮就摆回来');
  allBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《房租逾期》', '《证照到期》']);
  onlyBtn(inner).click();
  const modal = fakeEl('div'); modal.className = 'modal';
  modal.offsetHeight = 100; modal.offsetWidth = 100;
  const kid = fakeEl('div'); kid.textContent = '弹层';
  modal.appendChild(kid); extra.appendChild(modal);
  expect(ev(ctx, 'ui415ToggleOnly()')).toBe(false);
  extra.removeChild(modal);
  expect(ev(ctx, 'ui415ToggleOnly()')).toBe(true);
});

/* —— 合理性遗留：右面板本市今日营收分子只算本市 ——
 * 广州 8 家 = 2 家有档案 + 6 家聚合；聚合店今日还
 * 没有逐店账，按有档案店今日店均营收折算那 6 家，
 * 外地有档案店的营收一分不进广州分子。 */
function loadCity() {
  const stores = [
    { id: 1, name: '广州1店', city: '广州', _rev: 1000 },
    { id: 2, name: '广州2店', city: '广州', _rev: 2000 },
    { id: 3, name: '上海1店', city: '上海', _rev: 9000 },
    { id: 4, name: '北京1店', city: '北京', _rev: 8000 },
  ];
  const ctx = { console,
    GAME: { state: { stores: { total: 68, gz: 8, list: stores } },
      sel: { storeList: () => stores, gzStoreCount: () => 8,
        storeCount: () => 68, currentCity: () => '广州',
        ourStoreCountByCity: c => (c === '广州' ? 8
          : stores.filter(s => s.city === c).length) } },
    SIM: { day: 214, min: 630,
      today: { rev: 20000, orders: 0, customers: 0, deliv: 0 },
      flowState: s => ({ todayRev: s._rev || 0,
        todayArrived: 1, todayPaid: 1 }),
      _aggById: { agg_1: { id: 'agg_1', city: '广州' },
        agg_2: { id: 'agg_2', city: '上海' } },
      lastSettle: null },
  };
  createContext(ctx);
  runInContext(CITY, ctx, { filename: 'citystats.js' });
  return ctx;
}

test('本市今日营收分子：只算本市有档案店 + 本市聚合店折算', () => {
  const ctx = loadCity();
  // 广州：1000+2000 + 6 家聚合 × 店均(20000/4=5000) = 33000
  expect(ev(ctx, "cityOurRevenue('广州')")).toBe(33000);
  // 上海：只有 1 家有档案、无聚合计数，只算它自己
  expect(ev(ctx, "cityOurRevenue('上海')")).toBe(9000);
  const soFar = ev(ctx, "cityMarketDaySoFar(214, 630, '广州')");
  expect(ev(ctx, "cityOurShare(214, 630, '广州')"))
    .toBeCloseTo(33000 / soFar, 10);
  const v = ev(ctx, "cityPanelValues(214, 630, '广州')");
  expect(v.ourRev).toBe(33000);
  expect(v.cityStores).toBe(8);
});

test('无逐店账时按本市店数占比分摊全国今日营收，不整笔算本市', () => {
  const ctx = loadCity();
  ev(ctx, 'GAME.state.stores.list.forEach(s => { s._rev = 0; });' +
    'SIM.today.rev = 8000;');
  // 店均 8000/4=2000，广州 8 家折算 16000；旧口径整笔 8000 反而少算聚合店
  expect(ev(ctx, "cityOurRevenue('广州')")).toBe(16000);
  expect(ev(ctx, "cityOurRevenue('上海')")).toBe(2000);
});

test('份额历史记录：昨日营收只记本市那几家', () => {
  const ctx = loadCity();
  ev(ctx, `SIM.lastSettle = { day: 213, rev: 99999, perStore: [
    { storeId: 1, rev: 1000 }, { storeId: 2, rev: 2000 },
    { storeId: 3, rev: 9000 }, { storeId: 'agg_1', rev: 1200 },
    { storeId: 'agg_2', rev: 800 } ] };`);
  const hist = ev(ctx, "cityHistRecord('广州')");
  expect(hist[hist.length - 1].ourRev).toBe(4200);
});

test('人口/GDP 标基数年，与今年约数的门店数分清', () => {
  const ctx = loadCity();
  const v = ev(ctx, "cityPanelValues(214, 630, '广州')");
  expect(v.pop).toBe(18978000);
  expect(v.baseYear).toBe(2024);
  // 渲染层把基数年写在人口/GDP 数后面
  const els = {};
  ['cityPanel', 'cpPop', 'cpGdp', 'cpGdpPc', 'cpRetail',
   'cpReg', 'cpMktDay', 'cpMktDaySub', 'cpStores',
   'cpStoresSub', 'cpGzStores', 'cpOurRev', 'cpShare',
   'cpCurveCap'].forEach(id => {
    const e = fakeEl('div'); e.id = id; els[id] = e;
  });
  els.cityPanel.querySelector = () => null;
  els.cityPanel.querySelectorAll = () => [];
  const rctx = { console, gDay: 214, gMin: 630,
    document: { getElementById: id => els[id] || null },
    GAME: { sel: { cityPanelValues: () => v } } };
  createContext(rctx);
  runInContext(CPRENDER, rctx, { filename: 'citypanel-render.js' });
  ev(rctx, 'refreshCityPanel()');
  expect(els.cpPop.textContent).toContain('2024');
  expect(els.cpGdp.textContent).toContain('2024');
});
