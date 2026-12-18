/* twin v4.16 界面组：总部徽标名单「只看本周到期的」
 * + 合理性遗留：资金风险量级。只认明说本周/七天内/
 * 还有几天（七天以内）/今日明天到期的，三十天内、
 * 临近到期、已逾期、本周无到期不算；与没看过、最急
 * 五张、按急事排、还没排上、排上了、已逾期叠用交集
 * 计数同步，叠空直说；没哪张本周到期或都本周到期按
 * 不动；纯显示不落键、弹层让开、44px；chain416a/
 * chain416b/asset416 新卡登记归经营门店那摊。
 * 资金风险：68 店日营收约 60 万，现金 100 万不到两天
 * 营收不能算低风险；开局现金 1266 万不该挂「低于安
 * 全线」预警。阈值按每店现金分档。 */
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
const SRC415 = fs.readFileSync(path.join(SB, 'ui415.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui416.js'), 'utf8');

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
  runInContext(SRC415, ctx, { filename: 'ui415.js' });
  runInContext(SRC, ctx, { filename: 'ui416.js' });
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
const overBtn = inner => inner.querySelectorAll('#ui415OnlyBtn')[0];
const onlyBtn = inner => inner.querySelectorAll('#ui416OnlyBtn')[0];
const emptyNote = inner => inner.querySelectorAll('#ui416Empty')[0];
/* 眼下摆着的卡名钮按摆的先后读：标了先后照先后，
 * 没标照名单原位；这边收走的与别的档收走的都不算
 * 摆着 */
const visibleNames = inner => list(inner).children
  .map((c, idx) => ({ c, idx }))
  .filter(x => x.c.style.display !== 'none' &&
    !String(x.c.className).split(' ').includes('ui416Hidden') && !String(x.c.className).split(' ').includes('ui415Hidden') && !String(x.c.className).split(' ').includes('ui414Hidden') && !String(x.c.className).split(' ').includes('ui412Hidden') && !String(x.c.className).split(' ').includes('ui410Hidden'))
  .sort((a, b) =>
    ((parseInt(a.c.style.order, 10) || 0) -
     (parseInt(b.c.style.order, 10) || 0)) || (a.idx - b.idx))
  .map(x => x.c.textContent.replace(/ · 正看着$/, ''));
function mountAll(ctx) {
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  ev(ctx, 'ui408Mount()'); ev(ctx, 'ui410Mount()');
  ev(ctx, 'ui411Mount()'); ev(ctx, 'ui412Mount()');
  ev(ctx, 'ui414Mount()'); ev(ctx, 'ui415Mount()'); ev(ctx, 'ui416Mount()');
}

/* 八张有事三张本周到期：房租本周到期、证照还有3天
 * 到期、食材明天到期（清理已安排，与排上了交集一
 * 张）；库存还没排上、牛肉10天后到期、客人排队、
 * 冷柜下个月到期、水电三十天内到期都不算 */
function eightBusy(sheetBody) {
  const cards = [
    card('c1Box', '房租到期', '房租本周到期，待处理'),
    card('c2Box', '库存预警', '库存预警，补货还没排上'),
    card('c3Box', '证照到期', '证照还有3天到期，待处理'),
    card('c4Box', '牛肉缺货', '牛肉缺货，采购待排期，合同10天后到期'),
    card('c5Box', '食材保质', '食材明天到期，待处理，清理已安排'),
    card('c6Box', '客人投诉', '有投诉待处理，客人排队等位'),
    card('c7Box', '冷柜故障', '冷柜故障，维修已安排，保修下个月到期'),
    card('c8Box', '水电欠费', '水电三十天内到期，缴费已排好'),
  ];
  cards.forEach(c => sheetBody.appendChild(c));
  return cards;
}
const ORIGINAL = ['《房租到期》', '《库存预警》', '《证照到期》',
  '《牛肉缺货》', '《食材保质》', '《客人投诉》', '《冷柜故障》',
  '《水电欠费》'];
const WEEK = ['《房租到期》', '《证照到期》', '《食材保质》'];

test('只看本周到期的：钮添进名单头、计数写清、挑好再点全摆回来', () => {
  const { ctx, sheetBody, inner, document } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  expect(inner.querySelectorAll('#ui416OnlyBtn')).toHaveLength(1);
  expect(row(inner).children.map(c => c.id)).toEqual(
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui407SeenEmpty',
     'ui408ClearBtn', 'ui410UrgentBtn', 'ui411SortBtn',
     'ui412OnlyBtn', 'ui412Empty', 'ui414OnlyBtn',
     'ui414Empty', 'ui415OnlyBtn', 'ui415Empty',
     'ui416OnlyBtn', 'ui416Empty']);
  badge(inner).click();
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(ev(ctx, 'ui416WeekCount()')).toBe(3);
  expect(onlyBtn(inner).disabled).toBe(false);
  expect(onlyBtn(inner).textContent)
    .toBe('只看本周到期的 3 张 · 共 8 张');
  expect(onlyBtn(inner).attrs['aria-pressed']).toBe('false');
  expect(emptyNote(inner).hidden).toBe(true);
  document.activeElement = list(inner).children[1];
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui416Only()')).toBe(true);
  expect(visibleNames(inner)).toEqual(WEEK);
  expect(list(inner).children[0].focused).toBe(true);
  expect(onlyBtn(inner).textContent)
    .toBe('本周到期的 3 张摆着 · 看全部 8 张');
  expect(onlyBtn(inner).attrs['aria-pressed']).toBe('true');
  expect(badge(inner).textContent).toBe('眼前有事 8 张 · 收起名单');
  expect(allBtn(inner).textContent).toBe('全部 8 张');
  ev(ctx, 'ui414Guard()'); ev(ctx, 'ui415Guard()');
  expect(schedBtn(inner).textContent)
    .toBe('只看排上了的 1 张 · 共 8 张');
  expect(sheetBody.children.every(c => c.style.display !== 'none'
    || c.id === 'hqsplit370Bar')).toBe(true);
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui416Only()')).toBe(false);
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(list(inner).children.every(c =>
    !String(c.className).split(' ').includes('ui416Hidden')))
    .toBe(true);
  ev(ctx, 'ui416Mount()'); ev(ctx, 'ui416Guard()');
  expect(inner.querySelectorAll('#ui416OnlyBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).toContain('min-height:44px');
  expect(SRC).toContain(
    '#ui406BusyList button.ui416Hidden{display:none!important}');
});

test('没哪张有事、没哪张本周到期、都本周到期：按不动直说不用挑', () => {
  const none = load();
  mountAll(none.ctx);
  expect(onlyBtn(none.inner).disabled).toBe(false); expect(onlyBtn(none.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(none.inner).textContent)
    .toBe('眼前没哪张有事，不用挑');
  expect(ev(none.ctx, 'ui416ToggleOnly()')).toBe(false);

  const far = load();
  far.sheetBody.appendChild(
    card('c1Box', '水电欠费', '水电三十天内到期，临近到期'));
  far.sheetBody.appendChild(
    card('c2Box', '库存预警', '库存预警，本周无到期，七天内到期 0 件'));
  far.sheetBody.appendChild(
    card('c3Box', '房租逾期', '房租已逾期，到期未缴'));
  mountAll(far.ctx);
  badge(far.inner).click();
  expect(ev(far.ctx, 'ui416WeekCount()')).toBe(0);
  expect(onlyBtn(far.inner).disabled).toBe(false); expect(onlyBtn(far.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(far.inner).textContent)
    .toBe('没哪张说本周到期 · 共 3 张');
  expect(ev(far.ctx, 'ui416ToggleOnly()')).toBe(false);

  const all = load();
  all.sheetBody.appendChild(
    card('c1Box', '房租到期', '房租本周到期，待处理'));
  all.sheetBody.appendChild(
    card('c2Box', '证照到期', '证照七天内到期，待处理'));
  mountAll(all.ctx);
  badge(all.inner).click();
  expect(ev(all.ctx, 'ui416WeekCount()')).toBe(2);
  expect(onlyBtn(all.inner).disabled).toBe(false); expect(onlyBtn(all.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(all.inner).textContent)
    .toBe('有事的都本周到期 · 共 2 张');
  expect(ev(all.ctx, 'ui416ToggleOnly()')).toBe(false);
});

test('与按急事排、没看过、排上了、已逾期叠用：交集计数同步', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  badge(inner).click();
  sortBtn(inner).click();
  const sortedAll = visibleNames(inner);
  onlyBtn(inner).click();
  expect(visibleNames(inner))
    .toEqual(sortedAll.filter(n => WEEK.includes(n)));
  expect(onlyBtn(inner).textContent)
    .toBe('本周到期的 3 张摆着 · 看全部 8 张');
  ev(ctx, 'ui410Guard()');
  expect(urgentBtn(inner).disabled).toBe(false); expect(urgentBtn(inner).getAttribute('aria-disabled')).toBe('true');
  expect(urgentBtn(inner).textContent)
    .toBe('眼前摆着的就 3 张，不用再挑');
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c1Box').click();
  unseenBtn(inner).click();
  expect(visibleNames(inner))
    .toEqual(sortedAll.filter(n => WEEK.includes(n)
      && n !== '《房租到期》'));
  expect(onlyBtn(inner).textContent)
    .toBe('本周到期的 2 张摆着 · 看全部 8 张');
  allBtn(inner).click();
  schedBtn(inner).click();
  ev(ctx, 'ui416Guard()');
  expect(visibleNames(inner)).toEqual(['《食材保质》']);
  expect(onlyBtn(inner).textContent)
    .toBe('本周到期的 1 张摆着 · 看全部 8 张');
  expect(schedBtn(inner).textContent)
    .toBe('排上了的 1 张摆着 · 看全部 8 张');
  expect(emptyNote(inner).hidden).toBe(true);
  schedBtn(inner).click();
  ev(ctx, 'ui416Guard()');
  onlyBtn(inner).click();
  sortBtn(inner).click();
  expect(visibleNames(inner)).toEqual(ORIGINAL);
});

test('叠得一张不剩直说都收在别的档里了；弹层让开；新卡登记置顶', () => {
  const { ctx, sheetBody, inner, extra } = load();
  sheetBody.appendChild(card('c1Box', '房租到期', '房租本周到期，待处理'));
  sheetBody.appendChild(card('c2Box', '证照到期', '证照今日到期，待处理'));
  sheetBody.appendChild(card('c3Box', '冷柜故障', '冷柜故障，维修已安排'));
  sheetBody.appendChild(
    card('c4Box', '夜班待办', '待处理，夜班还没排'));
  const n1 = card('chain416aBox', '新链甲', '待处理');
  const n2 = card('chain416bBox', '新链乙', '待处理');
  const n3 = card('asset416Box', '物件总册', '添新味');
  [n1, n2, n3].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  expect(ev(ctx, "ui416Classify('chain416aBox', '')")).toBe('ops');
  expect(ev(ctx, "ui416Classify('chain416bBox', '')")).toBe('ops');
  expect(ev(ctx, "ui416Classify('asset416Box', '')")).toBe('ops');
  expect(ev(ctx, "ui416Classify('chain416aCardBox', '')")).toBe('');
  expect(ev(ctx, "ui416Classify('chain415aBox', '')")).toBe('ops');
  expect(ctx._hqsplit370Known.chain416a).toBe('ops');
  expect(ctx._hqsplit370Known.chain416b).toBe('ops');
  expect(ctx._hqsplit370Known.asset416).toBe('ops');
  expect(n1.style.order).toBe('-45');
  badge(inner).click();
  onlyBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《房租到期》', '《证照到期》']);
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c1Box').click();
  list(inner).children
    .find(c => c.dataset.ui406CardId === 'c2Box').click();
  unseenBtn(inner).click();
  expect(visibleNames(inner)).toEqual([]);
  expect(emptyNote(inner).hidden).toBe(false);
  expect(emptyNote(inner).textContent)
    .toBe('本周到期的这会儿都没摆在名单里；再点一回挑着的钮就摆回来');
  allBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《房租到期》', '《证照到期》']);
  onlyBtn(inner).click();
  const modal = fakeEl('div'); modal.className = 'modal';
  modal.offsetHeight = 100; modal.offsetWidth = 100;
  const kid = fakeEl('div'); kid.textContent = '弹层';
  modal.appendChild(kid); extra.appendChild(modal);
  expect(ev(ctx, 'ui416ToggleOnly()')).toBe(false);
  extra.removeChild(modal);
  expect(ev(ctx, 'ui416ToggleOnly()')).toBe(true);
});

/* —— 合理性遗留：资金风险量级 ——
 * 开局 68 店、现金 1266.57 万（每店约 18.6 万，约 21
 * 天营收）是健康档，不该挂「低于安全线」；现金掉到
 * 100 万（每店约 1.5 万，不到两天营收）是严重档，
 * 300 万高、600 万中。旧阈值 100 万以上一律低风险。 */
import { createGame } from './harness.js';
const fundRisk = g => JSON.parse(ev(g,
  "JSON.stringify(XRISK().find(r => r.cat === '资金'))"));

test('资金风险按每店现金分档，开局健康不误报低于安全线', () => {
  const g = createGame();
  expect(ev(g, 'GAME.state.stores.total')).toBe(68);
  expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
  expect(fundRisk(g).lv).toBe(1);
  expect(ev(g, "XWARN.some(w => w.name === '可用现金低于安全线')"))
    .toBe(false);
  ev(g, 'GAME.state.money.cash = 6000000');
  expect(fundRisk(g).lv).toBe(2);
  ev(g, 'GAME.state.money.cash = 3000000');
  expect(fundRisk(g).lv).toBe(3);
  ev(g, 'GAME.state.money.cash = 1000000');
  expect(fundRisk(g).lv).toBe(4);
  ev(g, 'GAME.state.money.cash = 40000');
  expect(fundRisk(g).lv).toBe(4);
});

test('旧档残留的低于安全线预警：现金健康时不抬高资金风险', () => {
  const g = createGame();
  ev(g, `seedCross();
    XWARN.unshift({ name: '可用现金低于安全线', cat: '资金',
      lv: 3, dept: '财务管理中心', when: '今日' });`);
  expect(fundRisk(g).lv).toBe(1);
  ev(g, 'GAME.state.money.cash = 3000000');
  expect(fundRisk(g).lv).toBe(3);
});
