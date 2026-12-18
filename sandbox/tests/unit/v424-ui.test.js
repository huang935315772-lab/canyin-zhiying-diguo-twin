/* twin v4.24 界面组：总部徽标名单「只看明年到期的」。
 * 只认明说明年/一年后/十二个月后/还有九十一到三
 * 百六十五天到期的，今年、明年（九十天内）、三
 * 百六十六天后、后年、临近没说清、已逾期、明年
 * 无到期、为零不算；与既有各档叠用交集计数同步，
 * 叠空直说；纯显示不落键、44px；chain424a/
 * chain424b/asset424 新卡归经营门店那摊。
 * 合理性：招聘计划「已到岗 2 人 / 面试通过率 38%
 * / 平均到岗周期 21 天」原是写死的假数，哪个部门
 * 看都一样；已到岗改按本部门名册入职日现算（近
 * 30 天），通过率与周期没人记账直说暂无记录、去
 * 候选人看板看走到哪一步。 */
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
const SRC416 = fs.readFileSync(path.join(SB, 'ui416.js'), 'utf8');
const SRC418 = fs.readFileSync(path.join(SB, 'ui418.js'), 'utf8');
const SRC419 = fs.readFileSync(path.join(SB, 'ui419.js'), 'utf8');
const SRC420 = fs.readFileSync(path.join(SB, 'ui420.js'), 'utf8');
const SRC422 = fs.readFileSync(path.join(SB, 'ui422.js'), 'utf8');
const SRC423 = fs.readFileSync(path.join(SB, 'ui423.js'), 'utf8');
const SRC = fs.readFileSync(path.join(SB, 'ui424.js'), 'utf8');
import { createGame, ev as gev } from './harness.js';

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
  runInContext(SRC416, ctx, { filename: 'ui416.js' });
  runInContext(SRC418, ctx, { filename: 'ui418.js' });
  runInContext(SRC419, ctx, { filename: 'ui419.js' });
  runInContext(SRC420, ctx, { filename: 'ui420.js' });
  runInContext(SRC422, ctx, { filename: 'ui422.js' });
  runInContext(SRC423, ctx, { filename: 'ui423.js' });
  runInContext(SRC, ctx, { filename: 'ui424.js' });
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
const weekBtn = inner => inner.querySelectorAll('#ui416OnlyBtn')[0];
const monthBtn = inner => inner.querySelectorAll('#ui418OnlyBtn')[0];
const nextWeekBtn = inner => inner.querySelectorAll('#ui419OnlyBtn')[0];
const nextNextBtn = inner => inner.querySelectorAll('#ui420OnlyBtn')[0];
const nextMonthBtn = inner => inner.querySelectorAll('#ui422OnlyBtn')[0];
const nextQuarterBtn = inner => inner.querySelectorAll('#ui423OnlyBtn')[0];
const onlyBtn = inner => inner.querySelectorAll('#ui424OnlyBtn')[0];
const emptyNote = inner => inner.querySelectorAll('#ui424Empty')[0];
/* 眼下摆着的卡名钮按摆的先后读：标了先后照先后，
 * 没标照名单原位；这边收走的与别的档收走的都不算
 * 摆着 */
const visibleNames = inner => list(inner).children
  .map((c, idx) => ({ c, idx }))
  .filter(x => x.c.style.display !== 'none' &&
    !String(x.c.className).split(' ').includes('ui424Hidden') && !String(x.c.className).split(' ').includes('ui423Hidden') && !String(x.c.className).split(' ').includes('ui422Hidden') && !String(x.c.className).split(' ').includes('ui420Hidden') && !String(x.c.className).split(' ').includes('ui419Hidden') && !String(x.c.className).split(' ').includes('ui418Hidden') && !String(x.c.className).split(' ').includes('ui416Hidden') && !String(x.c.className).split(' ').includes('ui415Hidden') && !String(x.c.className).split(' ').includes('ui414Hidden') && !String(x.c.className).split(' ').includes('ui412Hidden') && !String(x.c.className).split(' ').includes('ui410Hidden'))
  .sort((a, b) =>
    ((parseInt(a.c.style.order, 10) || 0) -
     (parseInt(b.c.style.order, 10) || 0)) || (a.idx - b.idx))
  .map(x => x.c.textContent.replace(/ · 正看着$/, ''));
function mountAll(ctx) {
  ev(ctx, 'ui406Mount()'); ev(ctx, 'ui407Mount()');
  ev(ctx, 'ui408Mount()'); ev(ctx, 'ui410Mount()');
  ev(ctx, 'ui411Mount()'); ev(ctx, 'ui412Mount()');
  ev(ctx, 'ui414Mount()'); ev(ctx, 'ui415Mount()'); ev(ctx, 'ui416Mount()'); ev(ctx, 'ui418Mount()'); ev(ctx, 'ui419Mount()'); ev(ctx, 'ui420Mount()'); ev(ctx, 'ui422Mount()'); ev(ctx, 'ui423Mount()'); ev(ctx, 'ui424Mount()');
}

/* 八张有事四张明年到期：房租明年到期、证照还有
 * 200天到期（已安排）、食材一年后到期、水电三百
 * 天内到期（已排好）；库存还没排上、牛肉下季度
 * 到期、客人投诉、冷柜还有75天到期都不算 */
function eightBusy(sheetBody) {
  const cards = [
    card('c1Box', '房租到期', '房租明年到期，待处理'),
    card('c2Box', '库存预警', '库存预警，补货还没排上'),
    card('c3Box', '证照到期', '证照还有200天到期，待处理，续办已安排'),
    card('c4Box', '牛肉缺货', '牛肉缺货，采购待排期，合同下季度到期'),
    card('c5Box', '食材保质', '食材一年后到期，待处理'),
    card('c6Box', '客人投诉', '有投诉待处理，客人排队等位'),
    card('c7Box', '冷柜故障', '冷柜故障，维修已安排，保修还有75天到期'),
    card('c8Box', '水电欠费', '水电三百天内到期，缴费已排好'),
  ];
  cards.forEach(c => sheetBody.appendChild(c));
  return cards;
}
const ORIGINAL = ['《房租到期》', '《库存预警》', '《证照到期》',
  '《牛肉缺货》', '《食材保质》', '《客人投诉》', '《冷柜故障》',
  '《水电欠费》'];
const NEXTYEAR = ['《房租到期》', '《证照到期》', '《食材保质》', '《水电欠费》'];

test('只看明年到期的：钮添进名单头最后、计数写清、挑好再点全摆回来', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  expect(inner.querySelectorAll('#ui424OnlyBtn')).toHaveLength(1);
  expect(row(inner).children.map(c => c.id)).toEqual(
    ['ui407AllBtn', 'ui407UnseenBtn', 'ui407SeenEmpty',
     'ui408ClearBtn', 'ui410UrgentBtn', 'ui411SortBtn',
     'ui412OnlyBtn', 'ui412Empty', 'ui414OnlyBtn',
     'ui414Empty', 'ui415OnlyBtn', 'ui415Empty',
     'ui416OnlyBtn', 'ui416Empty',
     'ui418OnlyBtn', 'ui418Empty',
     'ui419OnlyBtn', 'ui419Empty',
     'ui420OnlyBtn', 'ui420Empty',
     'ui422OnlyBtn', 'ui422Empty',
     'ui423OnlyBtn', 'ui423Empty',
     'ui424OnlyBtn', 'ui424Empty']);
  badge(inner).click();
  expect(visibleNames(inner)).toEqual(ORIGINAL);
  expect(ev(ctx, 'ui424NextYearCount()')).toBe(4);
  expect(onlyBtn(inner).disabled).toBe(false);
  expect(onlyBtn(inner).textContent)
    .toBe('只看明年到期的 4 张 · 共 8 张');
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui424Only()')).toBe(true);
  expect(visibleNames(inner)).toEqual(NEXTYEAR);
  expect(onlyBtn(inner).textContent)
    .toBe('明年到期的 4 张摆着 · 看全部 8 张');
  onlyBtn(inner).click();
  expect(ev(ctx, 'ui424Only()')).toBe(false);
  expect(visibleNames(inner)).toEqual(ORIGINAL);
});

test('与排上了、本月到期、下季度到期叠用：交集计数同步', () => {
  const { ctx, sheetBody, inner } = load();
  eightBusy(sheetBody);
  mountAll(ctx);
  badge(inner).click();
  onlyBtn(inner).click();
  schedBtn(inner).click();
  // 明年 ∩ 排上了 = 证照到期、水电欠费
  expect(visibleNames(inner)).toEqual(['《证照到期》', '《水电欠费》']);
  expect(onlyBtn(inner).textContent)
    .toBe('明年到期的 2 张摆着 · 看全部 8 张');
  expect(schedBtn(inner).textContent).toContain('2 张');
  schedBtn(inner).click();
  expect(visibleNames(inner)).toEqual(NEXTYEAR);
  // 明年 ∩ 本月 = 空（这批压根没本月到期的）：本月
  // 钮直说没哪张、aria-disabled 可聚焦，点了不切
  expect(monthBtn(inner).textContent)
    .toBe('没哪张说本月到期 · 共 8 张');
  expect(monthBtn(inner).getAttribute('aria-disabled')).toBe('true');
  monthBtn(inner).click();
  expect(ev(ctx, 'ui418Only()')).toBe(false);
  expect(visibleNames(inner)).toEqual(NEXTYEAR);
  // 明年 ∩ 下季度 = 空，同理（下季度那张已被这档收走）
  expect(nextQuarterBtn(inner).textContent)
    .toBe('只看下季度到期的 0 张 · 共 8 张');
  expect(nextQuarterBtn(inner).getAttribute('aria-disabled')).toBe('true');
  nextQuarterBtn(inner).click();
  expect(ev(ctx, 'ui423Only()')).toBe(false);
  expect(visibleNames(inner)).toEqual(NEXTYEAR);
});

test('说法边界：明年/九十一天/365天算，今年/后年/90天/366天/无到期/为零不算', () => {
  const { ctx, sheetBody, inner } = load();
  [
    card('m1Box', '甲事', '合同明年到期，待处理'),
    card('m2Box', '乙事', '证照还有九十一天到期，待处理'),
    card('m3Box', '丙事', '保修今年到期，待处理'),
    card('m4Box', '丁事', '房租后年到期，待处理'),
    card('m5Box', '戊事', '明年无到期，库存预警待处理'),
    card('m6Box', '己事', '明年到期为零，客人投诉待处理'),
    card('m7Box', '庚事', '证照还有90天到期，待处理'),
    card('m8Box', '辛事', '合同还有366天到期，待处理'),
  ].forEach(c => sheetBody.appendChild(c));
  mountAll(ctx);
  badge(inner).click();
  expect(ev(ctx, 'ui424NextYearCount()')).toBe(2);
  onlyBtn(inner).click();
  expect(visibleNames(inner)).toEqual(['《甲事》', '《乙事》']);
});

test('没哪张明年到期或都明年到期：钮按不动直说不用挑', () => {
  const a = load();
  [card('n1Box', '库存预警', '库存预警待处理'),
   card('n2Box', '客人投诉', '有投诉待处理')]
    .forEach(c => a.sheetBody.appendChild(c));
  mountAll(a.ctx);
  badge(a.inner).click();
  expect(onlyBtn(a.inner).disabled).toBe(false); expect(onlyBtn(a.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(a.inner).textContent).toContain('没哪张说明年到期');
  const b = load();
  [card('n1Box', '房租到期', '房租明年到期，待处理'),
   card('n2Box', '证照到期', '证照还有200天到期，待处理')]
    .forEach(c => b.sheetBody.appendChild(c));
  mountAll(b.ctx);
  badge(b.inner).click();
  expect(onlyBtn(b.inner).disabled).toBe(false); expect(onlyBtn(b.inner).getAttribute('aria-disabled')).toBe('true');
  expect(onlyBtn(b.inner).textContent).toContain('都明年到期');
});

test('纯显示不落键、44px、新卡归经营门店那摊', () => {
  const { ctx, sheetBody, inner, head } = load();
  eightBusy(sheetBody);
  ['chain424aBox', 'chain424bBox', 'asset424Box']
    .forEach(id => sheetBody.appendChild(card(id, '新卡', '正文待处理')));
  mountAll(ctx);
  expect(ev(ctx, "ui424Classify('chain424aBox','')")).toBe('ops');
  expect(ev(ctx, "ui424Classify('chain424bBox','')")).toBe('ops');
  expect(ev(ctx, "ui424Classify('asset424Box','')")).toBe('ops');
  expect(ev(ctx, "ui424Classify('asset424CardBox','')")).toBe('');
  const css = head.children.find(c => c.id === 'ui424-style').textContent;
  expect(css).toContain('min-height:44px');
  expect(css).toContain('ui424Hidden');
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  badge(inner).click();
  const before = list(inner).children.map(c => c.textContent);
  onlyBtn(inner).click();
  onlyBtn(inner).click();
  expect(list(inner).children.map(c => c.textContent)).toEqual(before);
});

test('合理性：招聘已到岗读名册现算，通过率/周期不再写死', () => {
  const g = createGame();
  gev(g, 'seedTalent()');
  const n = gev(g, `(() => {
    const ops = EMP.filter(e => e.dept === 'ops');
    ops.forEach(e => { e.joinDay = gDay - 400; });
    ops[0].joinDay = gDay - 2; ops[1].joinDay = gDay - 15;
    ops[2].joinDay = gDay;      /* 近30天到岗 3 人 */
    ops[3].joinDay = gDay - 30; /* 正好30天前不算近30天 */
    return ops.length;
  })()`);
  expect(n).toBeGreaterThan(4);
  const html = gev(g, `(() => {
    const el = { innerHTML: '', querySelectorAll: () => [] };
    wbHire(el, DEPTS.find(d => d.id === 'ops'),
      deptX(DEPTS.find(d => d.id === 'ops')));
    return el.innerHTML;
  })()`);
  expect(html).toContain('已到岗（近30天）');
  expect(html).toContain('3 人');
  expect(html).toContain('暂无记录，去候选人看板看走到哪一步');
  expect(html).not.toContain('38%');
  expect(html).not.toContain('21 天');
});
