/* twin v3.90 界面组：总部「只看有事的卡」开关——纯显示
 * 不改账、可关、会话内记着不落键、弹层开让开、分组收
 * 起的卡不打架、390Box 加固归摊置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui390.js'), 'utf8');

function matchOne(el, s) {
  s = s.trim().split(/\s+/).pop();
  if (s[0] === '#') return el.id === s.slice(1);
  if (s[0] === '.') return String(el.className).split(' ').includes(s.slice(1));
  let m = s.match(/^\[id\$="([^"]*)"\]$/);
  if (m) return String(el.id).endsWith(m[1]);
  m = s.match(/^\[role="([^"]*)"\]$/);
  if (m) return el.attrs.role === m[1];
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
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    addEventListener(t, fn) {
      (el.listeners[t] = el.listeners[t] || []).push(fn);
    },
    fire(t) { (el.listeners[t] || []).slice().forEach(fn => fn({})); },
    click() { el.fire('click'); },
    focus() { el.focused = true; },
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
  Object.defineProperty(el, 'firstChild', {
    get: () => el.children[0] || null });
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
  const h = fakeEl('h4'); h.textContent = title; c.appendChild(h);
  const b = fakeEl('div'); b.textContent = body || '正文';
  c.appendChild(b);
  c.textContent = title + (body || '正文');
  return c;
}
function load() {
  const head = fakeEl('head');
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const inner = fakeEl('div'); inner.textContent = '分组';
  bar.appendChild(inner); sheetBody.appendChild(bar);
  const extra = fakeEl('div'); // 页外弹层挂这儿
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
    _hqsplit370Known: {},
    v389Classify: id => (/^tax/.test(id) ? 'fin' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui390.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('只看有事的卡：收没事的、留有事的与部门名单，再点全摆回', () => {
  const { ctx, sheetBody, inner } = load();
  const busy = card('taxBox', '税务台账', '有一笔税款逾期未缴');
  const quiet = card('lifeBox', '街坊生活', '这周街坊照常过日子');
  const dept = card('wrapBox', '部门名单', '各部门照常上班');
  const tbl = fakeEl('div'); tbl.id = 'deptTbl'; dept.appendChild(tbl);
  const groupHid = card('opsBox', '门店经营', '照常开门');
  groupHid.style.display = 'none'; // 分组那一摊收起的
  const empty = fakeEl('div'); empty.id = 'emptyBox';
  [busy, quiet, dept, groupHid, empty]
    .forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui390Mount()');
  const btns = inner.querySelectorAll('#v390BusyBtn');
  expect(btns).toHaveLength(1);
  const btn = btns[0];
  expect(btn.textContent).toBe('只看有事的卡 · 1 张有事');
  expect(btn.attrs['aria-pressed']).toBe('false');
  expect(quiet.className).not.toContain('v390Quiet');
  btn.click();
  expect(ev(ctx, 'v390OnlyBusy()')).toBe(true);
  expect(busy.className).not.toContain('v390Quiet');
  expect(dept.className).not.toContain('v390Quiet'); // 名单收不走
  expect(quiet.className).toContain('v390Quiet');
  expect(quiet.attrs['aria-hidden']).toBe('true');
  expect(quiet.style.display).toBeUndefined(); // 不动卡原先摆法
  expect(groupHid.className).not.toContain('v390Quiet'); // 不打架
  expect(groupHid.style.display).toBe('none');
  expect(btn.textContent).toContain('正只看有事的卡 · 1 张');
  expect(btn.attrs['aria-pressed']).toBe('true');
  btn.click(); // 可关：原样放回
  expect(ev(ctx, 'v390OnlyBusy()')).toBe(false);
  expect(quiet.className).not.toContain('v390Quiet');
  expect(quiet.attrs['aria-hidden']).toBeUndefined();
  expect(groupHid.style.display).toBe('none'); // 分组收的仍归分组
  expect(btn.attrs['aria-pressed']).toBe('false');
  ev(ctx, 'ui390Mount()'); ev(ctx, 'v390Guard()');
  expect(inner.querySelectorAll('#v390BusyBtn')).toHaveLength(1);
});

test('认事不认错：暂无逾期、待办0件是没事，品牌名不挡真事', () => {
  const { ctx } = load();
  const busyOf = body => {
    ctx.__c = card('xBox', '卡', body);
    return ev(ctx, 'v390CardBusy(__c)');
  };
  expect(busyOf('暂无逾期，账目清爽')).toBe(false);
  expect(busyOf('没有投诉，街坊都满意')).toBe(false);
  expect(busyOf('待办 0 件，都办完了')).toBe(false);
  expect(busyOf('0 件待处理')).toBe(false);
  expect(busyOf('无风险，照常运转')).toBe(false);
  expect(busyOf('尚未到期，还有半个月')).toBe(false);
  expect(busyOf('上回查出的已整改')).toBe(false);
  expect(busyOf('整改完成，复查通过')).toBe(false);
  expect(busyOf('投诉处理完了')).toBe(false);
  expect(busyOf('待办清零')).toBe(false);
  expect(busyOf('许可证即将到期')).toBe(true);
  expect(busyOf('临期食材先用')).toBe(true);
  expect(busyOf('行无疆天河店有一笔账逾期了')).toBe(true);
  expect(busyOf('待处理 3 件')).toBe(true);
  expect(busyOf('冷库故障，赶紧叫人修')).toBe(true);
  expect(busyOf('⚠ 库存不足')).toBe(true);
  const marked = card('yBox', '卡', '照常');
  const pill = fakeEl('span'); pill.className = 'pill warn';
  marked.appendChild(pill);
  ctx.__c = marked;
  expect(ev(ctx, 'v390CardBusy(__c)')).toBe(true);
});

test('眼下都没事不藏卡；开关记着，页重摆照旧，不落存档键', () => {
  const { ctx, sheetBody, inner } = load();
  const a = card('aBox', '钱账一屏', '账目清爽');
  const b = card('bBox', '街坊生活', '照常过日子');
  sheetBody.appendChild(a); sheetBody.appendChild(b);
  ev(ctx, 'ui390Mount()');
  const btn = inner.querySelectorAll('#v390BusyBtn')[0];
  expect(btn.textContent).toBe('只看有事的卡');
  btn.click();
  expect(a.className).not.toContain('v390Quiet');
  expect(b.className).not.toContain('v390Quiet');
  expect(btn.textContent).toContain('眼下都没事，卡都摆着');
  // 来了件真事，页重新摆一遍：钮没了、卡是新的，
  // 记着的开关照旧把没事的收起来。
  const busy = card('taxBox', '税务台账', '税款逾期未缴');
  const quiet = card('lifeBox', '街坊生活', '照常过日子');
  sheetBody.children.splice(1, sheetBody.children.length - 1,
    busy, quiet);
  inner.children.length = 0;
  ev(ctx, 'v390Guard()');
  expect(ev(ctx, 'v390OnlyBusy()')).toBe(true);
  expect(busy.className).not.toContain('v390Quiet');
  expect(quiet.className).toContain('v390Quiet');
  const btn2 = inner.querySelectorAll('#v390BusyBtn');
  expect(btn2).toHaveLength(1);
  expect(btn2[0].attrs['aria-pressed']).toBe('true');
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('没分组条不摆钮；弹层开着先让开，关了再摆', () => {
  const { ctx, sheetBody, bar, inner, extra } = load();
  const tax = card('tax390Box', '税务台账', '税款逾期未缴');
  const quiet = card('lifeBox', '街坊生活', '照常过日子');
  sheetBody.appendChild(tax); sheetBody.appendChild(quiet);
  ev(ctx, 'v390ToggleOnlyBusy(true)');
  expect(quiet.className).toContain('v390Quiet');
  inner.children.length = 0;
  quiet.className = ''; delete quiet.dataset.v390Hid;
  quiet.removeAttribute('aria-hidden');
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_v390DialogOpen()')).toBe(true);
  expect(ev(ctx, '_v390Sync()')).toBe(0);
  expect(inner.querySelectorAll('#v390BusyBtn')).toHaveLength(0);
  expect(quiet.className).not.toContain('v390Quiet'); // 弹层后不动页
  expect(ev(ctx, 'v390ToggleOnlyBusy()')).toBe(true); // 开关也不动
  dlg.style.display = 'none';
  expect(ev(ctx, '_v390Sync()')).toBe(1);
  expect(inner.querySelectorAll('#v390BusyBtn')).toHaveLength(1);
  expect(quiet.className).toContain('v390Quiet');
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_v390EnsureBtn()')).toBe(false);
});

test('390Box 归摊置顶，钮高四十四整张收起，文案只说游戏里的事', () => {
  const { ctx, sheetBody, bar } = load();
  const tax = card('tax390Box', '税务台账', '税款逾期未缴');
  sheetBody.appendChild(tax);
  ev(ctx, 'ui390Mount()');
  expect(ctx._hqsplit370Known.tax390).toBe('fin');
  expect(tax.style.order).toBe('-23');
  expect(sheetBody.children[sheetBody.children.indexOf(bar) + 1]).toBe(tax);
  const css = ev(ctx, 'V390_CSS');
  for (const s of ['#v390BusyBtn{flex:0 1 auto;min-width:44px;',
    'min-height:44px', 'white-space:normal;overflow-wrap:anywhere',
    '#sheetBody>.v390Quiet{display:none!important}',
    '[id$="390Box"]{max-width:100%', '[id$="390Box"]:empty',
    '#hqsplit370Bar>div{flex-wrap:wrap']) {
    expect(css, s).toContain(s);
  }
  // 钮不浮不粘不压卡，收卡整张收、不留半截
  const btnCss = css.split('\n')
    .filter(l => l.includes('#v390BusyBtn')).join('\n');
  expect(btnCss).not.toMatch(/position:|z-index/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui390.js）v3.90 =================');
  expect(SRC).toContain('总部界面改进结束 v3.90');
  const visible = SRC.match(/'[^']*(只看有事的卡|眼下都没事|全摆回)[^']*'/g).join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径/);
});

test('init 与 mount 同一入口；名单有事也计数、照旧收不走', () => {
  const { ctx, sheetBody, inner } = load();
  const dept = card('wrapBox', '部门名单', '财务部有一笔税款逾期');
  const tbl = fakeEl('div'); tbl.id = 'deptTbl'; dept.appendChild(tbl);
  const quiet = card('lifeBox', '街坊生活', '照常过日子');
  sheetBody.appendChild(dept); sheetBody.appendChild(quiet);
  expect(ev(ctx, 'ui390Init()')).toBe(true);
  expect(ev(ctx, 'ui390Mount()')).toBe(true);
  const btns = inner.querySelectorAll('#v390BusyBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('只看有事的卡 · 1 张有事');
  btns[0].click();
  expect(dept.className).not.toContain('v390Quiet');
  expect(quiet.className).toContain('v390Quiet');
});

test('开关收的卡被分组再收：不抹分组的记号，放出来再按开关摆', () => {
  const { ctx, sheetBody, inner } = load();
  const busy = card('taxBox', '税务台账', '税款逾期未缴');
  const quiet = card('lifeBox', '街坊生活', '照常过日子');
  sheetBody.appendChild(busy); sheetBody.appendChild(quiet);
  ev(ctx, 'ui390Init()');
  inner.querySelectorAll('#v390BusyBtn')[0].click();
  expect(quiet.className).toContain('v390Quiet');
  // 分组那一摊把这张也收了（display:none），开关不碰它
  quiet.style.display = 'none';
  ev(ctx, '_v390Sync()');
  expect(quiet.style.display).toBe('none');
  expect(quiet.className).toContain('v390Quiet');
  // 分组放它出来，开关还开着：照旧只看有事的
  quiet.style.display = '';
  ev(ctx, '_v390Sync()');
  expect(quiet.className).toContain('v390Quiet');
  expect(quiet.attrs['aria-hidden']).toBe('true');
  // 关掉开关：整张放回，记号清干净
  ev(ctx, 'v390ToggleOnlyBusy(false)');
  expect(quiet.className).not.toContain('v390Quiet');
  expect(quiet.attrs['aria-hidden']).toBeUndefined();
  expect(quiet.dataset.v390Hid).toBeUndefined();
});
