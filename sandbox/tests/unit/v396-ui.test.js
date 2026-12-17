/* twin v3.96 界面组：总部卡片只看本摊新卡——纯显示
 * 不改账、会话内记着不落键、弹层开让开，与全收全
 * 展、「只看有事的卡」、分组收卡、「回到刚才看的
 * 卡」、紧凑宽松、「标出本摊新卡」不打架；本摊新卡
 * 一张都没摆在眼前时不藏旧卡；chain396a/chain396b/
 * asset396 新卡照 ui395 的样子在本文件登记归摊加固
 * 置顶（集成组已登记的不改口）。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'ui396.js'), 'utf8');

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
    fire(t, ev) {
      (el.listeners[t] || []).slice().forEach(fn => fn(ev || {}));
    },
    click() { el.fire('click'); },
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
  // 真卡的样子：外层 Box 里还有一层内层 CardBox，
  // 认卡时不许把内层也算成一张（张数翻倍、双金边）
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
    ui395Classify: id => (id === 'chain395aBox' ? 'ops' : ''),
    ui394Classify: id => (id === 'chain394bBox' ? 'people' : ''),
    ui393Classify: id => (/^tax/.test(id) ? 'fin' : '') };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'ui396.js' });
  return { ctx, head, sheetBody, bar, inner, extra, document };
}
const ev = (ctx, code) => runInContext(code, ctx);

test('钮在分组条一行里只看全摆回来回换，张数话与按下状态跟着走，只摆一份', () => {
  const { ctx, sheetBody, inner } = load();
  sheetBody.appendChild(card('moneyBox', '钱账一屏', '账目清爽'));
  sheetBody.appendChild(card('chain396aBox', '新的一条', '正文'));
  sheetBody.appendChild(card('chain396bBox', '又一条', '正文'));
  sheetBody.appendChild(card('asset396Box', '物件总册', '正文'));
  ev(ctx, 'ui396Mount()');
  const btns = inner.querySelectorAll('#ui396OnlyNewBtn');
  expect(btns).toHaveLength(1);
  const btn = btns[0];
  expect(ev(ctx, 'ui396OnlyNew()')).toBe(false); // 起手全摆着
  expect(sheetBody.className).not.toContain('ui396OnlyNew');
  expect(btn.textContent).toBe('只看本摊新卡 · 眼下摆着 3 张');
  expect(btn.attrs['aria-pressed']).toBe('false');
  expect(btn.attrs['aria-label']).toContain('只看本摊新卡');
  expect(btn.attrs['aria-label']).toContain('部门名单照旧留着');
  btn.click();
  expect(ev(ctx, 'ui396OnlyNew()')).toBe(true);
  expect(sheetBody.className).toContain('ui396OnlyNew');
  expect(btn.textContent).toBe('正只看本摊新卡 · 3 张 · 点这里全摆回');
  expect(btn.attrs['aria-pressed']).toBe('true');
  expect(btn.attrs['aria-label']).toContain('全摆回来');
  btn.click();
  expect(ev(ctx, 'ui396OnlyNew()')).toBe(false);
  expect(sheetBody.className).not.toContain('ui396OnlyNew');
  expect(btn.textContent).toBe('只看本摊新卡 · 眼下摆着 3 张');
  // 直接点名只不只看也行，认不出的按全摆着摆
  expect(ev(ctx, 'ui396SetOnlyNew(true)')).toBe(true);
  expect(ev(ctx, 'ui396ToggleOnlyNew(false)')).toBe(false);
  expect(ev(ctx, "ui396SetOnlyNew('随便')")).toBe(false);
  ev(ctx, 'ui396Mount()'); ev(ctx, 'ui396Guard()');
  expect(inner.querySelectorAll('#ui396OnlyNewBtn')).toHaveLength(1);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});

test('这一回记着：页重摆照旧只看，没分组条的页不带过去，回来再摆上', () => {
  const { ctx, sheetBody, bar, inner } = load();
  sheetBody.appendChild(card('chain396aBox', '新的一条', '正文'));
  ev(ctx, 'ui396SetOnlyNew(true)');
  // 翻去别的页再回来：钮没了、长页的记号也没了，记着的照旧
  inner.children.length = 0;
  sheetBody.className = '';
  sheetBody.appendChild(card('lifeBox', '街坊生活', '照常过日子'));
  ev(ctx, 'ui396Guard()');
  const btns = inner.querySelectorAll('#ui396OnlyNewBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('正只看本摊新卡 · 1 张 · 点这里全摆回');
  expect(sheetBody.className).toContain('ui396OnlyNew');
  // 没分组条的页：不摆钮，收法也不带过去
  sheetBody.children.splice(sheetBody.children.indexOf(bar), 1);
  expect(ev(ctx, '_ui396EnsureBtn()')).toBe(false);
  ev(ctx, '_ui396Sync()');
  expect(sheetBody.className).not.toContain('ui396OnlyNew');
  expect(ev(ctx, 'ui396OnlyNew()')).toBe(true); // 记着的没丢
  sheetBody.insertBefore(bar, sheetBody.children[0] || null);
  ev(ctx, '_ui396Sync()');
  expect(sheetBody.className).toContain('ui396OnlyNew');
});

test('本摊新卡一张都没摆在眼前时不藏旧卡，摆回来一拍就只看', () => {
  const { ctx, sheetBody, inner } = load();
  const old = card('moneyBox', '钱账一屏', '账目清爽');
  sheetBody.appendChild(old);
  ev(ctx, 'ui396Mount()');
  const btn = inner.querySelectorAll('#ui396OnlyNewBtn')[0];
  expect(btn.textContent).toBe('只看本摊新卡 · 本摊新卡还没摆上');
  btn.click(); // 记下只看，但眼前没新卡，不藏旧卡免得剩空页
  expect(ev(ctx, 'ui396OnlyNew()')).toBe(true);
  expect(sheetBody.className).not.toContain('ui396OnlyNew');
  expect(btn.textContent)
    .toBe('本摊新卡眼下没摆在眼前，卡都摆着 · 点这里关');
  // 新卡摆上后同步一拍就只看，张数跟着走
  sheetBody.appendChild(card('asset396Box', '物件总册', '正文'));
  ev(ctx, 'ui396Guard()');
  expect(sheetBody.className).toContain('ui396OnlyNew');
  expect(btn.textContent).toBe('正只看本摊新卡 · 1 张 · 点这里全摆回');
  // 新卡被分组那一摊收走：不硬摆出来，也不藏旧卡
  const asset = sheetBody.querySelectorAll('#asset396Box')[0];
  asset.style.display = 'none';
  ev(ctx, '_ui396Sync()');
  expect(sheetBody.className).not.toContain('ui396OnlyNew');
  expect(asset.style.display).toBe('none'); // 不替分组摆出来
  expect(btn.textContent)
    .toBe('本摊新卡眼下没摆在眼前，卡都摆着 · 点这里关');
  asset.style.display = '';
  ev(ctx, '_ui396Sync()');
  expect(sheetBody.className).toContain('ui396OnlyNew');
  // 外层被收走、内层 CardBox 还摆着也不算数（查祖先
  // 隐藏），免得张数虚报、只看时剩空页
  asset.style.display = 'none';
  ev(ctx, '_ui396Sync()');
  expect(ev(ctx, '_ui396NewShown()')).toBe(0);
  expect(sheetBody.className).not.toContain('ui396OnlyNew');
  // 新卡套在收起的层里同样不算摆在眼前
  const wrap = fakeEl('div'); wrap.style.display = 'none';
  wrap.appendChild(card('chain396aBox', '套着的新卡', '正文'));
  sheetBody.appendChild(wrap);
  ev(ctx, '_ui396Sync()');
  expect(ev(ctx, '_ui396NewShown()')).toBe(0);
  expect(sheetBody.className).not.toContain('ui396OnlyNew');
  expect(btn.textContent)
    .toBe('本摊新卡眼下没摆在眼前，卡都摆着 · 点这里关');
});

test('只看不碰全收题头、只看有事与分组收走的卡，也不碰回到刚才、标出与空当', () => {
  const { ctx, sheetBody, inner } = load();
  sheetBody.className = 'ui394Compact ui395MarkNew';
  const foldedNew = card('chain396aBox', '收好的新卡', '正文收着');
  foldedNew.children[0].className = 'miniCard ui391Folded';
  const quietNew = card('chain396bBox', '没事的新卡', '照常');
  quietNew.className = 'v390Quiet';
  quietNew.setAttribute('aria-hidden', 'true');
  const groupedNew = card('asset396Box', '别摊的新卡', '照常');
  groupedNew.style.display = 'none'; // 分组那一摊收起的
  const here = card('hereBox', '刚才看的卡', '正文');
  here.className = 'ui392Here';
  here.setAttribute('tabindex', '-1');
  [foldedNew, quietNew, groupedNew, here]
    .forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui396Mount()');
  const btn = inner.querySelectorAll('#ui396OnlyNewBtn')[0];
  // 眼下摆在眼前的新卡只有全收题头那张，张数照实说
  expect(btn.textContent).toBe('只看本摊新卡 · 眼下摆着 1 张');
  for (let i = 0; i < 2; i++) {
    btn.click(); // 只看、再全摆回，来回都验
    expect(foldedNew.children[0].className).toContain('ui391Folded');
    expect(quietNew.className).toContain('v390Quiet');
    expect(quietNew.attrs['aria-hidden']).toBe('true');
    expect(quietNew.style.display).toBeUndefined(); // 不替只看有事摆出来
    expect(groupedNew.style.display).toBe('none'); // 不替分组摆出来
    expect(here.className).toContain('ui392Here');
    expect(here.attrs.tabindex).toBe('-1');
    expect(here.scrolled).toBeUndefined(); // 不替回到刚才滚页
    expect(sheetBody.className).toContain('ui394Compact'); // 空当照旧
    expect(sheetBody.className).toContain('ui395MarkNew'); // 标记照旧
    expect(here.style.display).toBeUndefined(); // 收卡只靠长页记号
  }
  expect(ev(ctx, 'ui396OnlyNew()')).toBe(false);
  expect(sheetBody.className).not.toContain('ui396OnlyNew');
});

test('焦点落在要收起的旧卡里先挪回钮，落在新卡与部门名单里不动', () => {
  const { ctx, sheetBody, inner, document } = load();
  const old = card('moneyBox', '钱账一屏', '账目清爽');
  const fresh = card('chain396aBox', '新的一条', '正文');
  const dept = card('deptWrapBox', '部门名单', '各部门');
  const tbl = fakeEl('table'); tbl.id = 'deptTbl';
  dept.appendChild(tbl);
  [old, fresh, dept].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui396Mount()');
  const btn = inner.querySelectorAll('#ui396OnlyNewBtn')[0];
  document.activeElement = old.children[0].children[1];
  btn.click();
  expect(btn.focused).toBe(true); // 旧卡要收起，焦点挪回钮
  btn.click(); // 全摆回
  btn.focused = false;
  document.activeElement = fresh.children[0].children[1];
  btn.click();
  expect(btn.focused).toBe(false); // 新卡照旧摆着，不抢焦点
  btn.click();
  document.activeElement = tbl;
  btn.click();
  expect(btn.focused).toBe(false); // 部门名单照旧留着，不抢焦点
});

test('弹层开着先让开：不添钮不换收法，关了再摆', () => {
  const { ctx, sheetBody, inner, extra } = load();
  sheetBody.appendChild(card('chain396aBox', '新的一条', '正文'));
  inner.children.length = 0; // 自执行时摆的钮先拿掉
  const dlg = fakeEl('div'); dlg.className = 'modal';
  dlg.textContent = '确认一下'; dlg.offsetHeight = 200;
  dlg.offsetWidth = 320; extra.appendChild(dlg);
  expect(ev(ctx, '_ui396DialogOpen()')).toBe(true);
  expect(ev(ctx, '_ui396Sync()')).toBe(0);
  expect(inner.querySelectorAll('#ui396OnlyNewBtn')).toHaveLength(0);
  expect(ev(ctx, 'ui396ToggleOnlyNew()')).toBe(false); // 收法也不换
  expect(sheetBody.className).not.toContain('ui396OnlyNew');
  dlg.style.display = 'none';
  expect(ev(ctx, '_ui396Sync()')).toBe(1);
  const btns = inner.querySelectorAll('#ui396OnlyNewBtn');
  expect(btns).toHaveLength(1);
  btns[0].click();
  expect(ev(ctx, 'ui396OnlyNew()')).toBe(true);
  expect(sheetBody.className).toContain('ui396OnlyNew');
});

test('chain396a/chain396b/asset396 逐张登记归摊置顶，已登记的不改口', () => {
  const { ctx, sheetBody } = load();
  const a = card('chain396aBox', '新的一条', '正文');
  const b = card('chain396bBox', '又一条', '正文');
  const asset = card('asset396Box', '物件总册', '正文');
  b.style.order = '-3'; // 卡自己排了先后的不抢
  // 同步登记：卡还没摆上页，册子里已经记好，首访数
  // 张数就认得，不等巡检补登记
  expect(ctx._hqsplit370Known.chain396a).toBe('ops');
  expect(ctx._hqsplit370Known.asset396).toBe('ops');
  // 模拟登记这一拍才补上：删掉两条，挂载时应重登记
  // 并把分组条按钮上的张数原地对齐
  delete ctx._hqsplit370Known.chain396a;
  delete ctx._hqsplit370Known.asset396;
  const refreshArgs = [];
  ctx.hqsplit370RefreshCounts = root => { refreshArgs.push(root); };
  ctx._hqsplit370Known.chain396b = 'people'; // 集成组先登记好的
  const old = card('moneyBox', '钱账一屏', '账目清爽');
  [old, a, b, asset].forEach(c => sheetBody.appendChild(c));
  ev(ctx, 'ui396Mount()');
  expect(refreshArgs).toContain(sheetBody); // 登记后重绘张数
  // 真挪位到分组条后（光写先后序挪不动），顺序照
  // a、asset；自己排了先后的 b 与旧卡不抢位
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain396aBox', 'asset396Box',
     'moneyBox', 'chain396bBox']);
  // 内层 CardBox 不登记、不挪位、不算一张
  expect(Object.keys(ctx._hqsplit370Known)
    .some(k => /card$/.test(k))).toBe(false);
  expect(ev(ctx, "ui396Classify('chain396aCardBox')")).toBe('');
  const innerBox = a.querySelectorAll('#chain396aCardBox')[0];
  expect(innerBox.style.order).toBeUndefined();
  expect(innerBox.dataset.ui396Top).toBeUndefined();
  expect(ctx._hqsplit370Known.chain396a).toBe('ops');
  expect(ctx._hqsplit370Known.chain396b).toBe('people'); // 不改口
  expect(ctx._hqsplit370Known.asset396).toBe('ops');
  expect(a.style.order).toBe('-28');
  expect(b.style.order).toBe('-3');
  expect(asset.style.order).toBe('-28');
  expect(ev(ctx, "ui396Classify('chain396aBox')")).toBe('ops');
  expect(ev(ctx, "ui396Classify('chain396bBox')")).toBe('people');
  expect(ev(ctx, "ui396Classify('asset396Box')")).toBe('ops');
  // 旧登记照旧认：ui395 的 chain395a、ui394 的 chain394b、ui393 的税务卡
  expect(ev(ctx, "ui396Classify('chain395aBox')")).toBe('ops');
  expect(ev(ctx, "ui396Classify('chain394bBox')")).toBe('people');
  expect(ev(ctx, "ui396Classify('tax392Box')")).toBe('fin');
  ev(ctx, 'ui396Guard()'); // 再同步不重复登记、不改先后
  expect(sheetBody.children.map(c => c.id)).toEqual(
    ['hqsplit370Bar', 'chain396aBox', 'asset396Box',
     'moneyBox', 'chain396bBox']);
  expect(a.style.order).toBe('-28');
  expect(ctx._hqsplit370Known.chain396a).toBe('ops');
});

test('收卡只靠长页一笔：旧卡整张收走、新卡不写摆法，钮不矮', () => {
  const { ctx } = load();
  const css = ev(ctx, 'UI396_CSS');
  for (const s of ['#ui396OnlyNewBtn{flex:0 1 auto;min-width:44px;',
    'min-height:44px', 'white-space:normal;overflow-wrap:anywhere',
    '#hqsplit370Bar>div{flex-wrap:wrap',
    '#sheetBody.ui396OnlyNew>*:not(#hqsplit370Bar)',
    ':not(#v365Dir):not(#deptTbl)',
    ':not(#chain396aBox):not(#chain396bBox)',
    ':not(#asset396Box)',
    ':not(:has(#deptTbl)):not(:has(#hqDecorBtn))',
    '[id^="chain396"][id$="Box"]:not([id$="CardBox"])', '[id^="asset396"][id$="Box"]:not([id$="CardBox"])',
    '[id^="chain396"][id$="Box"]:not([id$="CardBox"]):empty']) {
    expect(css, s).toContain(s);
  }
  // 只看那条只收旧卡：不给新卡写 display，不写描边与
  // 空当，免得跟标出新卡、回到刚才、紧凑宽松打架
  const onlyCss = css.split('\n')
    .filter(l => l.includes('ui396OnlyNew>')).join('\n');
  expect(onlyCss).toContain('display:none!important');
  expect(onlyCss).not.toMatch(/outline|margin|padding|position|z-index/);
  expect(SRC.split('\n')[0]).toBe(
    '/* ================= 总部界面改进（sandbox/ui396.js）v3.96 =================');
  expect(SRC).toContain('总部界面改进结束 v3.96');
  // 新卡归摊登记需求在注释里写清，集成组照此核对
  expect(SRC).toContain('新卡归摊登记需求');
  expect(SRC).toContain('chain396aBox / chain396bBox');
  const visible = SRC.match(
    /'[^']*(只看本摊新卡|正只看本摊新卡|全摆回)[^']*'/g)
    .join(' ');
  expect(visible).not.toMatch(/引擎|模型|状态机|LLM|工作台|口径|密度/);
});

test('init 与 mount 同一入口；分组条重摆后点别钮也能把这钮对齐回来', () => {
  const { ctx, sheetBody, bar, inner } = load();
  sheetBody.appendChild(card('chain396aBox', '新的一条', '正文'));
  expect(ev(ctx, 'ui396Init()')).toBe(true);
  expect(ev(ctx, 'ui396Mount()')).toBe(true);
  expect(inner.querySelectorAll('#ui396OnlyNewBtn')).toHaveLength(1);
  ev(ctx, 'ui396SetOnlyNew(true)');
  // 分组条那一行被重摆、这枚钮没了：点条上别的钮，等一拍对齐
  inner.children.length = 0;
  sheetBody.className = '';
  bar.fire('click', { target: inner });
  const btns = inner.querySelectorAll('#ui396OnlyNewBtn');
  expect(btns).toHaveLength(1);
  expect(btns[0].textContent).toBe('正只看本摊新卡 · 1 张 · 点这里全摆回');
  expect(sheetBody.className).toContain('ui396OnlyNew');
});
