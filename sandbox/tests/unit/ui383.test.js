/* twin v3.83 · 界面组：全站半切行清零——去底部渐隐、
 * 滚动区底部留白不少于一行、末行留气、行高完整单元格
 * 折行、粘性条不盖行、底卡不埋行，页尾「行看全」提示
 * 纯显示。只动摆法与标签，不改经营数值。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* 本文件摆在 sandbox/ 或 tests/unit/ 都能找到源文件 */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SB = fs.existsSync(path.join(HERE, 'ui383.js'))
  ? HERE : path.resolve(HERE, '..', '..');
const UI = fs.readFileSync(path.join(SB, 'ui383.js'), 'utf8');

function fakeEl(id) {
  const el = {
    id: id || '', textContent: '', dataset: {}, hidden: false,
    children: [], lastChild: null, parentNode: null,
    scrollHeight: 0, clientHeight: 0, scrollTop: 0,
    style: { props: {},
      setProperty(k, v) { this.props[k] = v; } },
    attrs: {}, listeners: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(k, fn) { this.listeners[k] = fn; },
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
      toggle(c, on) { if (on) this.set.add(c); else this.set.delete(c); },
    },
    querySelector: () => null,
  };
  return el;
}
function loadUI(extra) {
  const head = fakeEl('head');
  const els = (extra && extra.els) || {};
  const document = { head,
    createElement: () => fakeEl(''),
    getElementById: id =>
      head.children.find(c => c.id === id) ||
      (els.sheetBody && els.sheetBody.children
        .find(c => c.id === id)) ||
      els[id] || null,
    querySelectorAll: sel =>
      ((extra && extra.qsa) || {})[sel] || [] };
  const timers = [];
  const ctx = createContext({ console, document,
    setInterval: (fn, ms) => { timers.push([fn, ms]); return 1; },
    ...(extra && extra.globals) });
  runInContext(UI, ctx, { filename: 'ui383.js' });
  return { ctx, head, timers };
}

test('去底部渐隐：抽屉底卡右面板贴边行不被淡掉半截', () => {
  const { ctx } = loadUI();
  const css = ctx.V383_CSS;
  expect(css).toContain('#sheetBody,#bottom .bcard,#cityPanel,' +
    '#rail,#evPanel,.wbBody,.kbCol,.imm-dialog{' +
    'mask-image:none!important;-webkit-mask-image:none!important}');
  /* 本版样式里不许再出现渐隐遮罩 */
  expect(css).not.toContain('mask-image:linear-gradient');
  expect(css).not.toContain('transparent 100%');
});

test('滚动容器底部留白不少于一行，末行留气滑到底整行露', () => {
  const { ctx } = loadUI();
  const css = ctx.V383_CSS;
  expect(css).toContain('#sheetBody{scroll-padding-top:' +
    'var(--v382-sticky-h,156px);scroll-padding-bottom:72px;' +
    'padding-bottom:72px!important;');
  expect(css).toContain('#cityPanel,#evPanel,.wbBody,.kbCol{' +
    'scroll-padding-top:16px;scroll-padding-bottom:56px;' +
    'padding-bottom:56px!important;');
  expect(css).toContain('#bottom .bcard{overflow-y:auto!important;');
  expect(css).toContain('scroll-padding-bottom:56px;' +
    'padding-bottom:56px!important;');
  expect(css).toContain('#rail{scroll-padding-top:12px;' +
    'scroll-padding-bottom:56px;padding-bottom:56px!important;');
  expect(css).toContain('#hqsplit370Bar.v377Open{' +
    'scroll-padding-top:8px;scroll-padding-bottom:56px;' +
    'padding-bottom:56px!important}');
  expect(css).toContain('#sheetBody>*:last-child,' +
    '#cityPanel>*:last-child,');
  expect(css).toContain('#bottom .bcard>*:last-child,');
  expect(css).toContain('margin-bottom:16px!important}');
  expect(css).toContain('#sheetBody li:last-child,');
  expect(css).toContain('#sheetBody tbody tr:last-child td,');
  expect(css).toContain('padding-bottom:12px}');
  /* 留白换算：不少于一行高，量不到兜底，封顶防大片空 */
  expect(ctx.v383BottomPad(0)).toBe(56);
  expect(ctx.v383BottomPad(40)).toBe(56);
  expect(ctx.v383BottomPad(44)).toBe(60);
  expect(ctx.v383BottomPad(30)).toBe(56);
  expect(ctx.v383BottomPad(200)).toBe(128);
  expect(ctx.v383BottomPad(44)).toBeGreaterThanOrEqual(44);
});

test('行完整：高度随内容、行高给足、单元格长话折行', () => {
  const { ctx } = loadUI();
  const css = ctx.V383_CSS;
  expect(css).toContain('#sheetBody tr,#bottom tr,#cityPanel tr,');
  expect(css).toContain('#sheetBody [class*="Row"],' +
    '#bottom [class*="Row"],');
  expect(css).toContain('height:auto!important;max-height:none;' +
    'min-height:40px;line-height:1.45;');
  expect(css).toContain('#bottom .todoRow,#bottom .rankRow{' +
    'min-height:42px;line-height:1.45;height:auto!important}');
  expect(css).toContain('#bottom .todoRow>*,#bottom .rankRow>*{' +
    'white-space:normal!important;overflow:visible!important;' +
    'text-overflow:clip!important;overflow-wrap:anywhere}');
  expect(css).toContain('#sheetBody td,#sheetBody th,');
  expect(css).toContain('line-height:1.45;padding-top:7px;' +
    'padding-bottom:7px;vertical-align:middle;' +
    'white-space:normal;overflow-wrap:anywhere;' +
    'word-break:break-word;');
});

test('粘性条不盖行、底卡不埋行', () => {
  const { ctx } = loadUI();
  const css = ctx.V383_CSS;
  expect(css).toContain('#sheetBody>*,#sheetBody tr,#sheetBody li,' +
    '#sheetBody [class*="Row"]{' +
    'scroll-margin-top:var(--v382-sticky-h,156px);' +
    'scroll-margin-bottom:72px}');
  expect(css).toContain('#cityPanel>*,#bottom .bcard>*,#rail>*{' +
    'scroll-margin-top:16px;scroll-margin-bottom:56px}');
  /* 半切判定：被底边切、被粘性条盖都算，整行露不算 */
  expect(ctx.v383HalfCut({ rowTop: 560, rowBottom: 604,
    viewTop: 0, viewBottom: 580 }))
    .toMatchObject({ intersects: true, fullyVisible: false,
      halfCut: true, cutBottomPx: 24, cutTopPx: 0 });
  expect(ctx.v383HalfCut({ rowTop: 120, rowBottom: 164,
    viewTop: 0, viewBottom: 580, stickyBottom: 156 }))
    .toMatchObject({ halfCut: true, cutTopPx: 36 });
  expect(ctx.v383HalfCut({ rowTop: 200, rowBottom: 244,
    viewTop: 0, viewBottom: 580, stickyBottom: 156 }))
    .toMatchObject({ fullyVisible: true, halfCut: false });
  expect(ctx.v383HalfCut({ rowTop: 700, rowBottom: 744,
    viewTop: 0, viewBottom: 580 }))
    .toMatchObject({ intersects: false, halfCut: false });
});

test('页尾「行看全」提示：纯显示、摆末尾不盖行、空页不摆', () => {
  const { ctx } = loadUI();
  expect(ctx.v383ScrollHint({ scrollHeight: 500,
    clientHeight: 580, scrollTop: 0 }))
    .toMatchObject({ scrollable: false, atBottom: true,
      label: '✓ 这一页的行都看全了' });
  expect(ctx.v383ScrollHint({ scrollHeight: 1200,
    clientHeight: 580, scrollTop: 0 }))
    .toMatchObject({ scrollable: true, atBottom: false,
      remaining: 620, label: '↓ 往下还有，滑到底最后一行也看全' });
  expect(ctx.v383ScrollHint({ scrollHeight: 1200,
    clientHeight: 580, scrollTop: 620 }))
    .toMatchObject({ atBottom: true, remaining: 0,
      label: '✓ 已经看到最后一行，都看全了' });
  /* 提示进内容末尾（流内），重复挂载不摆第二份 */
  const body = fakeEl('sheetBody');
  body.scrollHeight = 1200;
  body.clientHeight = 580;
  body.appendChild(fakeEl('someCard'));
  const loaded = loadUI({ els: { sheetBody: body } });
  const hint = body.children.find(c => c.id === 'v383RowHint');
  expect(hint).toBeTruthy();
  expect(body.lastChild).toBe(hint);
  expect(hint.textContent).toBe('↓ 往下还有，滑到底最后一行也看全');
  expect(hint.dataset.v383State).toBe('more');
  expect(hint.attrs.role).toBe('status');
  expect(typeof body.listeners.scroll).toBe('function');
  /* 滑到底提示跟着变；再挂载还是同一份 */
  body.scrollTop = 620;
  loaded.ctx._v383Hint();
  expect(hint.textContent).toBe('✓ 已经看到最后一行，都看全了');
  expect(hint.dataset.v383State).toBe('bottom');
  expect(loaded.ctx.ui383Mount()).toBe(true);
  expect(body.children.filter(c => c.id === 'v383RowHint'))
    .toHaveLength(1);
  expect(loaded.head.children.filter(c => c.id === 'v383-style'))
    .toHaveLength(1);
  expect(loaded.timers).toHaveLength(1);
  expect(loaded.timers[0][1]).toBe(1500);
  /* 空页不摆提示占位 */
  const empty = fakeEl('sheetBody');
  const loaded2 = loadUI({ els: { sheetBody: empty } });
  const hint2 = empty.children.find(c => c.id === 'v383RowHint');
  expect(hint2.hidden).toBe(true);
  expect(loaded2.ctx.V383_CSS)
    .toContain('#v383RowHint[hidden]{display:none!important}');
  expect(loaded2.ctx.V383_CSS).toContain('#v383RowHint{display:block;' +
    'order:999;');
  expect(loaded2.ctx.V383_CSS).toContain('pointer-events:none');
});

test('383Box 同口径加固与归摊置顶', () => {
  const { ctx } = loadUI();
  const css = ctx.V383_CSS;
  expect(css).toContain('#sheetBody [id$="383Box"]{max-width:100%;' +
    'min-width:0;');
  expect(css).toContain('#sheetBody [id$="383Box"]:empty{' +
    'display:none!important;');
  expect(css).toContain('#sheetBody [id$="383Box"] table{' +
    'display:block;max-width:100%;overflow-x:auto;');
  expect(css).toContain('#sheetBody [id$="383Box"] tr,');
  expect(css).toContain('#sheetBody [id$="383Box"]>*:last-child{' +
    'margin-bottom:12px}');
  expect(css).toContain('#sheetBody [id$="383Box"] button{' +
    'min-height:44px;max-width:100%;');
  expect(ctx.v383Classify('tax383Box', '')).toBe('fin');
  expect(ctx.v383Classify('ingredient383Box', '门店食材'))
    .toBe('ops');
  expect(ctx.v383Classify('employee383Box', '')).toBe('people');
  expect(ctx.v383Classify('whatever383Box', '')).toBe('');
  expect(UI).toContain("card.style.order = '-16'");
  expect(UI).toContain('function ui383Mount()');
  expect(UI).toContain('v383Install();');
  expect(UI).toContain('v3.83');
});

test('文案无架构词、不落存档键、不改经营数', () => {
  const { ctx } = loadUI();
  for (const bad of ['引擎', '状态机', '模型口径', '工作台皮肤',
    '全生命周期', '导出 CSV']) {
    expect(ctx.V383_CSS, bad).not.toContain(bad);
  }
  const visible = [
    ctx.v383ScrollHint({ scrollHeight: 10, clientHeight: 580 }).label,
    ctx.v383ScrollHint({ scrollHeight: 1200, clientHeight: 580,
      scrollTop: 0 }).label,
    ctx.v383ScrollHint({ scrollHeight: 1200, clientHeight: 580,
      scrollTop: 620 }).label,
  ].join(' ');
  for (const bad of ['引擎', '状态机', '模型', '工作台']) {
    expect(visible, bad).not.toContain(bad);
  }
  expect(UI).not.toContain('localStorage');
  expect(UI).not.toContain('saveGame');
});
