/* twin v3.84 · 界面组：回到顶部+摊位定位浮钮（翻深才
 * 浮、钳边距、可收起、钮高至少 44px、弹层开着让开）
 * 与弹层抽屉四边钳制。只动摆法与标签，不改经营数值。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* 本文件摆在 sandbox/ 或 tests/unit/ 都能找到源文件 */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SB = fs.existsSync(path.join(HERE, 'ui384.js'))
  ? HERE : path.resolve(HERE, '..', '..');
const UI = fs.readFileSync(path.join(SB, 'ui384.js'), 'utf8');

function fakeEl(id) {
  const el = {
    id: id || '', textContent: '', dataset: {}, hidden: false,
    children: [], lastChild: null, parentNode: null,
    scrollHeight: 0, clientHeight: 0, scrollTop: 0,
    offsetWidth: 0, offsetHeight: 0, rect: null, scrollToOpts: null,
    style: { props: {},
      setProperty(k, v) { this.props[k] = v; } },
    attrs: {}, listeners: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(k, fn) { this.listeners[k] = fn; },
    click() { if (this.listeners.click) this.listeners.click(); },
    scrollTo(opts) {
      this.scrollToOpts = opts;
      if (opts && typeof opts.top === 'number') {
        this.scrollTop = opts.top;
      }
    },
    getBoundingClientRect() { return this.rect; },
    appendChild(c) {
      if (c.parentNode) {
        const i = c.parentNode.children.indexOf(c);
        if (i >= 0) c.parentNode.children.splice(i, 1);
      }
      c.parentNode = this;
      this.children.push(c);
      this.lastChild = c;
      return c;
    },
    insertBefore(c, ref) {
      const i = ref ? this.children.indexOf(ref) : -1;
      if (i < 0) return this.appendChild(c);
      c.parentNode = this;
      this.children.splice(i, 0, c);
      this.lastChild = this.children[this.children.length - 1];
      return c;
    },
    classList: {
      set: new Set(),
      contains(c) { return this.set.has(c); },
      add(c) { this.set.add(c); },
      toggle(c, on) { if (on) this.set.add(c); else this.set.delete(c); },
    },
    querySelector: () => null,
  };
  return el;
}
function findById(roots, id) {
  for (const r of roots) {
    if (!r) continue;
    if (r.id === id) return r;
    const hit = findById(r.children || [], id);
    if (hit) return hit;
  }
  return null;
}
function loadUI(extra) {
  const head = fakeEl('head');
  const docBody = fakeEl('body');
  const els = (extra && extra.els) || {};
  const document = { head, body: docBody,
    createElement: () => fakeEl(''),
    getElementById: id =>
      findById([head, docBody, ...Object.values(els)], id),
    querySelectorAll: sel =>
      ((extra && extra.qsa) || {})[sel] || [] };
  const timers = [];
  const ctx = createContext({ console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; },
    setTimeout: () => 1,
    ...(extra && extra.globals) });
  runInContext(UI, ctx, { filename: 'ui384.js' });
  return { ctx, head, docBody, timers };
}
function deepBody() {
  const body = fakeEl('sheetBody');
  body.scrollHeight = 2400;
  body.clientHeight = 580;
  body.scrollTop = 900;
  return body;
}

test('浮钮摆法：钳边距、钮高至少 44px、三档宽度不横溢', () => {
  const { ctx } = loadUI();
  const css = ctx.V384_CSS;
  expect(css).toContain('#v384Dock{position:fixed;z-index:95;');
  expect(css).toContain(
    'right:max(clamp(12px,2vw,24px),env(safe-area-inset-right));' +
    'bottom:max(clamp(12px,2vh,24px),env(safe-area-inset-bottom));' +
    'max-width:calc(100vw - 24px);');
  expect(css).toContain('#v384Dock[hidden]{display:none!important}');
  expect(css).toContain('#v384Dock button{flex:0 1 auto;' +
    'min-width:44px;min-height:44px;');
  expect(css).toContain('#v384Dock #v384CloseBtn{flex:0 0 44px;' +
    'width:44px;');
  expect(css).toContain('#v384Dock button:focus-visible{' +
    'outline:2px solid #F5C86B;outline-offset:2px}');
  /* 页尾留白盖得住浮钮一排，末行不被埋 */
  expect(css).toContain('#sheetBody{scroll-padding-bottom:84px;' +
    'padding-bottom:84px!important}');
  /* 三档：宽、中、窄边距与字号跟着收 */
  expect(css).toContain('@media (min-width:961px) and ' +
    '(max-width:1280px){#v384Dock{right:max(16px,');
  expect(css).toContain('@media (max-width:960px){' +
    '#v384Dock{right:max(12px,');
  expect(css).toContain('@media (max-width:640px){' +
    '#v384Dock{max-width:calc(100vw - 24px)}');
  /* 边距换算：至少 12、至多 24，量不到按 12 */
  expect(ctx.v384DockMargin(320, 568)).toEqual(
    { right: 12, bottom: 12 });
  expect(ctx.v384DockMargin(1000, 800)).toEqual(
    { right: 20, bottom: 16 });
  expect(ctx.v384DockMargin(1920, 1080)).toEqual(
    { right: 24, bottom: 22 });
  expect(ctx.v384DockMargin(0, 0)).toEqual({ right: 12, bottom: 12 });
});

test('浮钮显隐判定：翻深才浮，弹层开着与收起后让开', () => {
  const { ctx } = loadUI();
  const base = { scrollHeight: 2400, clientHeight: 580,
    hasBar: true, sheetVisible: true };
  expect(ctx.v384DockState({ ...base, scrollTop: 100 }))
    .toMatchObject({ visible: false, reason: 'shallow' });
  expect(ctx.v384DockState({ ...base, scrollTop: 900 }))
    .toMatchObject({ visible: true, showStall: true,
      showTop: true, reason: 'deep' });
  expect(ctx.v384DockState({ ...base, scrollTop: 900,
    modalOpen: true }))
    .toMatchObject({ visible: false, reason: 'modal' });
  expect(ctx.v384DockState({ ...base, scrollTop: 900,
    dismissed: true }))
    .toMatchObject({ visible: false, reason: 'dismissed' });
  expect(ctx.v384DockState({ ...base, scrollTop: 900,
    sheetVisible: false }))
    .toMatchObject({ visible: false, reason: 'hidden' });
  /* 没分组条的功能页只留回到顶部，不硬凑摊位钮 */
  expect(ctx.v384DockState({ ...base, scrollTop: 900,
    hasBar: false }))
    .toMatchObject({ visible: true, showStall: false,
      showTop: true });
  /* 一页装得下不浮 */
  expect(ctx.v384DockState({ scrollTop: 0, scrollHeight: 500,
    clientHeight: 580, hasBar: true }))
    .toMatchObject({ scrollable: false, visible: false });
});

test('浮钮真可用：回页首、摊位定位展开目录、可收起再浮', () => {
  const body = deepBody();
  const bar = fakeEl('hqsplit370Bar');
  const toggle = fakeEl('v377DirToggle');
  let toggleClicks = 0;
  toggle.addEventListener('click', () => { toggleClicks += 1; });
  const loaded = loadUI({ els: { sheetBody: body,
    hqsplit370Bar: bar, v377DirToggle: toggle } });
  const dock = loaded.docBody.children.find(c => c.id === 'v384Dock');
  expect(dock).toBeTruthy();
  expect(dock.hidden).toBe(false);
  expect(dock.dataset.v384State).toBe('deep');
  expect(dock.attrs['aria-label']).toBe('翻页小钮');
  const btns = dock._v384Btns;
  expect(btns.stall.textContent).toBe('◎ 摊位定位');
  expect(btns.top.textContent).toBe('↑ 回到顶部');
  expect(btns.close.textContent).toBe('×');
  expect(btns.stall.hidden).toBe(false);
  expect(typeof body.listeners.scroll).toBe('function');
  /* 摊位定位：滚回顶并展开找卡目录，展开后不重复点 */
  btns.stall.click();
  expect(toggleClicks).toBe(1);
  expect(body.scrollToOpts).toMatchObject({ top: 0 });
  bar.classList.add('v377Open');
  body.scrollTop = 900;
  btns.stall.click();
  expect(toggleClicks).toBe(1);
  /* 回到顶部：滚回页首，浮钮随之收起 */
  body.scrollTop = 900;
  loaded.ctx._v384Sync();
  expect(dock.hidden).toBe(false);
  btns.top.click();
  expect(body.scrollTop).toBe(0);
  loaded.ctx._v384Sync();
  expect(dock.hidden).toBe(true);
  expect(dock.dataset.v384State).toBe('shallow');
  /* × 先收起；回页首后下回翻深再浮出来 */
  body.scrollTop = 900;
  loaded.ctx._v384Sync();
  btns.close.click();
  expect(dock.hidden).toBe(true);
  expect(dock.dataset.v384State).toBe('dismissed');
  body.scrollTop = 900;
  loaded.ctx._v384Sync();
  expect(dock.hidden).toBe(true);
  body.scrollTop = 0;
  loaded.ctx._v384Sync();
  body.scrollTop = 900;
  loaded.ctx._v384Sync();
  expect(dock.hidden).toBe(false);
  /* 重复挂载不摆第二份 */
  expect(loaded.ctx.ui384Mount()).toBe(true);
  expect(loaded.docBody.children.filter(c => c.id === 'v384Dock'))
    .toHaveLength(1);
  expect(loaded.head.children.filter(c => c.id === 'v384-style'))
    .toHaveLength(1);
  expect(loaded.timers).toHaveLength(1);
  expect(loaded.timers[0][1]).toBe(1500);
  /* 没分组条时摊位钮藏起、摊位定位不硬凑 */
  const body2 = deepBody();
  const loaded2 = loadUI({ els: { sheetBody: body2 } });
  const dock2 = loaded2.docBody.children.find(c => c.id === 'v384Dock');
  expect(dock2.hidden).toBe(false);
  expect(dock2._v384Btns.stall.hidden).toBe(true);
  expect(dock2._v384Btns.top.hidden).toBe(false);
  expect(loaded2.ctx._v384Stall()).toBe(false);
});

test('弹层抽屉四边钳制：宽高收进屏内、出屏拉回、居中不碰', () => {
  const { ctx } = loadUI();
  const css = ctx.V384_CSS;
  expect(css).toContain('#sheet,.modal,.drawer,.popover,' +
    '.imm-dialog,#crSheet,[role="dialog"]{' +
    'max-width:calc(100vw - 24px)!important;' +
    'max-height:calc(100dvh - 24px)!important;');
  expect(css).toContain('overscroll-behavior:contain;');
  expect(css).toContain('.modal table,.drawer table,' +
    '[role="dialog"] table{display:block;max-width:100%;' +
    'overflow-x:auto;');
  expect(css).toContain('.modal button,.drawer button,' +
    '.popover button,.imm-dialog button,[role="dialog"] button{' +
    'min-height:44px;');
  /* 钳制换算：四边至少留 12px */
  expect(ctx.v384ClampBox({ viewportW: 1000, viewportH: 800,
    left: 900, top: 700, width: 300, height: 200 }))
    .toMatchObject({ left: 688, top: 588, width: 300,
      height: 200, clamped: true });
  expect(ctx.v384ClampBox({ viewportW: 1000, viewportH: 800,
    left: -40, top: -20, width: 300, height: 200 }))
    .toMatchObject({ left: 12, top: 12, clamped: true });
  expect(ctx.v384ClampBox({ viewportW: 400, viewportH: 700,
    left: 12, top: 12, width: 600, height: 900 }))
    .toMatchObject({ left: 12, top: 12, width: 376,
      height: 676, clamped: true });
  expect(ctx.v384ClampBox({ viewportW: 1000, viewportH: 800,
    left: 100, top: 100, width: 300, height: 200 }))
    .toMatchObject({ left: 100, top: 100, clamped: false });
  expect(ctx.v384ClampBox({ viewportW: 0, viewportH: 0,
    left: 5, top: 6, width: 300, height: 200 }))
    .toMatchObject({ left: 5, top: 6, clamped: false });
  /* 真弹层出屏被拉回；居中摆好的不挪 */
  const sel = '.modal,.drawer,.popover,.imm-dialog,[role="dialog"]';
  const modal = fakeEl('m1');
  modal.offsetWidth = 300;
  modal.offsetHeight = 200;
  modal.rect = { left: 900, top: 700, width: 300, height: 200 };
  const loaded = loadUI({
    qsa: { [sel]: [modal] },
    globals: { innerWidth: 1000, innerHeight: 800,
      getComputedStyle: () => ({ position: 'fixed',
        transform: 'none' }) },
  });
  expect(modal.style.left).toBe('688px');
  expect(modal.style.top).toBe('588px');
  expect(modal.style.right).toBe('auto');
  expect(loaded.ctx._v384ModalOpen()).toBe(true);
  const centered = fakeEl('m2');
  centered.offsetWidth = 300;
  centered.offsetHeight = 200;
  centered.rect = { left: 900, top: 700, width: 300, height: 200 };
  loadUI({
    qsa: { [sel]: [centered] },
    globals: { innerWidth: 1000, innerHeight: 800,
      getComputedStyle: () => ({ position: 'fixed',
        transform: 'translate(-50%,-50%)' }) },
  });
  expect(centered.style.left).toBeUndefined();
  /* 弹层开着时浮钮让开 */
  const body = deepBody();
  const loaded3 = loadUI({
    els: { sheetBody: body },
    qsa: { [sel]: [modal] },
    globals: { innerWidth: 1000, innerHeight: 800,
      getComputedStyle: () => ({ position: 'fixed',
        transform: 'none' }) },
  });
  const dock3 = loaded3.docBody.children.find(c => c.id === 'v384Dock');
  expect(dock3.hidden).toBe(true);
  expect(dock3.dataset.v384State).toBe('modal');
});

test('384Box 同口径加固与归摊置顶', () => {
  const { ctx } = loadUI();
  const css = ctx.V384_CSS;
  expect(css).toContain('#sheetBody [id$="384Box"]{max-width:100%;' +
    'min-width:0;');
  expect(css).toContain('#sheetBody [id$="384Box"]:empty{' +
    'display:none!important;');
  expect(css).toContain('#sheetBody [id$="384Box"] table{' +
    'display:block;max-width:100%;overflow-x:auto;');
  expect(css).toContain('#sheetBody [id$="384Box"] tr,');
  expect(css).toContain('#sheetBody [id$="384Box"]>*:last-child{' +
    'margin-bottom:12px}');
  expect(css).toContain('#sheetBody [id$="384Box"] button{' +
    'min-height:44px;max-width:100%;');
  expect(ctx.v384Classify('tax384Box', '')).toBe('fin');
  expect(ctx.v384Classify('ingredient384Box', '门店食材'))
    .toBe('ops');
  expect(ctx.v384Classify('employee384Box', '')).toBe('people');
  expect(ctx.v384Classify('whatever384Box', '')).toBe('');
  expect(UI).toContain("card.style.order = '-17'");
  expect(UI).toContain('function ui384Mount()');
  expect(UI).toContain('v384Install();');
  expect(UI).toContain('v3.84');
});

test('文案无架构词、不落存档键、不改经营数', () => {
  const body = deepBody();
  const loaded = loadUI({ els: { sheetBody: body } });
  for (const bad of ['引擎', '状态机', '模型口径', '工作台皮肤',
    '全生命周期', '导出 CSV']) {
    expect(loaded.ctx.V384_CSS, bad).not.toContain(bad);
  }
  const dock = loaded.docBody.children.find(c => c.id === 'v384Dock');
  const visible = dock.children
    .map(b => b.textContent + ' ' + (b.attrs['aria-label'] || ''))
    .join(' ');
  for (const bad of ['引擎', '状态机', '模型', '工作台']) {
    expect(visible, bad).not.toContain(bad);
  }
  expect(visible).toContain('摊位定位');
  expect(visible).toContain('回到顶部');
  expect(UI).not.toContain('localStorage');
  expect(UI).not.toContain('saveGame');
});
