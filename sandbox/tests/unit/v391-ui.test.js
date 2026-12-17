/* twin v3.91 界面组：总部卡片「一键全收 / 全展」——纯
 * 显示不改账、可关、会话内记着不落键、弹层开让开，
 * 与单张长卡收起、「只看有事的卡」、分组收卡不打架，
 * 391Box 加固归摊置顶。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui391.js'), 'utf8');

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
    v390Classify: id => (/^tax/.test(id) ? 'fin' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui391.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('一键全收只留题头、名单不动，再点全展，不替单张长卡展开', () => {
  const { ctx, sheetBody, inner, document } = load();
  const a = card('moneyBox', '钱账一屏', '账目清爽');
  const inA = fakeEl('button'); inA.textContent = '去看账';
  a.children[1].appendChild(inA);
  const bWrap = fakeEl('div'); bWrap.id = 'lifeBox';
  const b = card('', '街坊生活', '照常过日子');
  bWrap.appendChild(b); bWrap.textContent = b.textContent;
  // 单张长卡已自己收起：题头 + 收起钮行 + 卡身
  const c = fakeEl('div'); c.id = 'opsBox'; c.className = 'v386Folded';
  const ch = fakeEl('h4'); ch.textContent = '门店经营'; c.appendChild(ch);
  const row = fakeEl('div'); row.className = 'v386FoldRow';
  const rowBtn = fakeEl('button'); rowBtn.className = 'v386FoldBtn';
  rowBtn.textContent = '▸ 展开这张'; row.appendChild(rowBtn);
  c.appendChild(row);
  const cb = fakeEl('div'); cb.textContent = '各店照常开门';
  c.appendChild(cb); c.textContent = '门店经营各店照常开门';
  const dept = card('wrapBox', '部门名单', '各部门照常上班');
  const tbl = fakeEl('div'); tbl.id = 'deptTbl'; dept.appendChild(tbl);
  const groupHid = card('hrBox', '人力', '照常上班');
  groupHid.style.display = 'none'; // 分组那一摊收起的
  const quiet = card('calmBox', '街坊口味', '照常');
  quiet.className = 'v390Quiet'; // 只看有事的卡收走的
  quiet.setAttribute('aria-hidden', 'true');
  quiet.dataset.v390Hid = '1';
  const noTitle = fakeEl('div'); noTitle.id = 'plainBox';
  const p1 = fakeEl('div'); p1.textContent = '一截';
  const p2 = fakeEl('div'); p2.textContent = '又一截';
  noTitle.appendChild(p1); noTitle.appendChild(p2);
  noTitle.textContent = '一截又一截';
  const empty = fakeEl('div'); empty.id = 'emptyBox';
  [a, bWrap, c, dept, groupHid, quiet, noTitle, empty]
    .forEach(x => sheetBody.appendChild(x));
  ev(ctx, 'ui391Mount()');
  const btns = inner.querySelectorAll('#ui391AllBtn');
  expect(btns).toHaveLength(1);
  const btn = btns[0];
  // 张数只数摆在眼前可收的：a、b、c 三张
  expect(btn.textContent).toBe('一键收起全部卡 · 3 张');
  expect(btn.attrs['aria-pressed']).toBe('false');
  document.activeElement = inA; // 焦点在要收走的卡身里
  btn.click();
  expect(ev(ctx, 'ui391AllFolded()')).toBe(true);
  expect(btn.focused).toBe(true); // 焦点挪回这枚钮
  expect(a.className).toContain('ui391Folded');
  expect(a.children[0].className).toContain('ui391Keep'); // 题头留着
  expect(b.className).toContain('ui391Folded'); // 收内层卡
  expect(bWrap.className).not.toContain('ui391Folded');
  expect(c.className).toContain('v386Folded');
  expect(c.className).toContain('ui391Folded');
  expect(dept.className).not.toContain('ui391Folded'); // 名单收不走
  expect(noTitle.className).not.toContain('ui391Folded'); // 没题头不硬收
  // 别处收走的卡不被摆出来，摆法原样
  expect(groupHid.style.display).toBe('none');
  expect(quiet.className).toContain('v390Quiet');
  expect(quiet.attrs['aria-hidden']).toBe('true');
  expect(a.style.display).toBeUndefined(); // 不动卡原先摆法
  expect(btn.textContent).toBe('卡都收好了 · 3 张 · 点这里全展开');
  expect(btn.attrs['aria-pressed']).toBe('true');
  btn.click(); // 全展：只撤这一钮收的
  expect(ev(ctx, 'ui391AllFolded()')).toBe(false);
  expect(a.className).not.toContain('ui391Folded');
  expect(b.className).not.toContain('ui391Folded');
  expect(c.className).not.toContain('ui391Folded');
  expect(c.className).toContain('v386Folded'); // 单张收的照旧收着
  expect(groupHid.style.display).toBe('none'); // 分组收的仍归分组
  expect(quiet.className).toContain('v390Quiet'); // 只看有事的仍归它
  expect(quiet.attrs['aria-hidden']).toBe('true');
  expect(btn.textContent).toBe('一键收起全部卡 · 3 张');
  expect(btn.attrs['aria-pressed']).toBe('false');
  ev(ctx, 'ui391Mount()'); ev(ctx, 'ui391Guard()');
  expect(inner.querySelectorAll('#ui391AllBtn')).toHaveLength(1);
});

test('全收记着，页重摆照旧收好，不落存档键', () => {
  const { ctx, sheetBody, inner } = load();
  const a = card('aBox', '钱账一屏', '账目清爽');
  const b = card('bBox', '街坊生活', '照常过日子');
  sheetBody.appendChild(a); sheetBody.appendChild(b);
  ev(ctx, 'ui391Mount()');
  inner.querySelectorAll('#ui391AllBtn')[0].click();
  expect(a.className).toContain('ui391Folded');
  // 翻去别的页再回来：钮没了、卡是新的，记着的全收照旧
  const a2 = card('aBox', '钱账一屏', '账目清爽');
  const b2 = card('bBox', '街坊生活', '照常过日子');
  sheetBody.children.splice(1, sheetBody.children.length - 1, a2, b2);
  inner.children.length = 0;
  ev(ctx, 'ui391Guard()');
  expect(ev(ctx, 'ui391AllFolded()')).toBe(true);
  expect(a2.className).toContain('ui391Folded');
  expect(b2.className).toContain('ui391Folded');
  const btns = inner.querySelectorAll('#ui391AllBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].attrs['aria-pressed']).toBe('true');
  expect(btns[0].textContent).toBe('卡都收好了 · 2 张 · 点这里全展开');
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('没分组条不摆钮；弹层开着先让开，关了再摆', () => {
  const { ctx, sheetBody, bar, inner, extra } = load();
  const a = card('aBox', '钱账一屏', '账目清爽');
  const b = card('bBox', '街坊生活', '照常过日子');
  sheetBody.appendChild(a); sheetBody.appendChild(b);
  inner.children.length = 0; // 自执行时摆的钮先拿掉
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_ui391DialogOpen()')).toBe(true);
  expect(ev(ctx, '_ui391Sync()')).toBe(0);
  expect(inner.querySelectorAll('#ui391AllBtn')).toHaveLength(0);
  expect(a.className).not.toContain('ui391Folded'); // 弹层后不动页
  expect(ev(ctx, 'ui391ToggleAll()')).toBe(false); // 这钮也不动
  expect(a.className).not.toContain('ui391Folded');
  dlg.style.display = 'none';
  expect(ev(ctx, '_ui391Sync()')).toBe(1);
  const btns = inner.querySelectorAll('#ui391AllBtn');
  expect(btns).toHaveLength(1);
  btns[0].click();
  expect(a.className).toContain('ui391Folded');
  expect(b.className).toContain('ui391Folded');
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_ui391EnsureBtn()')).toBe(false);
});

test('391Box 归摊置顶，钮高四十四整段收走，文案只说游戏里的事', () => {
  const { ctx, sheetBody, bar } = load();
  const tax = card('tax391Box', '税务台账', '税款逾期未缴');
  sheetBody.appendChild(tax);
  ev(ctx, 'ui391Mount()');
  expect(ctx._hqsplit370Known.tax391).toBe('fin');
  expect(tax.style.order).toBe('-24');
  expect(sheetBody.children[sheetBody.children.indexOf(bar) + 1]).toBe(tax);
  const css = ev(ctx, 'UI391_CSS');
  for (const s of ['#ui391AllBtn{flex:0 1 auto;min-width:44px;',
    'min-height:44px', 'white-space:normal;overflow-wrap:anywhere',
    '#sheetBody .ui391Folded>*:not(.ui391Keep):not(.v386FoldRow)' +
      '{display:none!important}',
    '[id$="391Box"]{max-width:100%', '[id$="391Box"]:empty',
    '#hqsplit370Bar>div{flex-wrap:wrap']) {
    expect(css, s).toContain(s);
  }
  // 钮不浮不粘不压卡，收卡只留题头、不留半截
  const btnCss = css.split('\n')
    .filter(l => l.includes('#ui391AllBtn')).join('\n');
  expect(btnCss).not.toMatch(/position:|z-index/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui391.js）v3.91 =================');
  expect(SRC).toContain('总部界面改进结束 v3.91');
  const visible = SRC.match(
    /'[^']*(一键收起全部卡|卡都收好了|全展开|没有可收的卡)[^']*'/g).join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径/);
});

test('init 与 mount 同一入口；没可收的卡直说，来了新卡照旧收', () => {
  const { ctx, sheetBody, inner } = load();
  const dept = card('wrapBox', '部门名单', '各部门照常上班');
  const tbl = fakeEl('div'); tbl.id = 'deptTbl'; dept.appendChild(tbl);
  sheetBody.appendChild(dept);
  expect(ev(ctx, 'ui391Init()')).toBe(true);
  expect(ev(ctx, 'ui391Mount()')).toBe(true);
  const btns = inner.querySelectorAll('#ui391AllBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('一键收起全部卡');
  btns[0].click();
  expect(ev(ctx, 'ui391AllFolded()')).toBe(true);
  expect(dept.className).not.toContain('ui391Folded');
  expect(btns[0].textContent).toBe('眼下没有可收的卡 · 点这里关');
  const fresh = card('freshBox', '新来的卡', '正文');
  sheetBody.appendChild(fresh);
  ev(ctx, 'ui391Guard()');
  expect(fresh.className).toContain('ui391Folded');
  expect(btns[0].textContent).toBe('卡都收好了 · 1 张 · 点这里全展开');
  btns[0].click();
  expect(fresh.className).not.toContain('ui391Folded');
});
