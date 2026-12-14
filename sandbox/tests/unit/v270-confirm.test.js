/* twin v2.70 · 确认记录空档入口：还没留过档时任命
 * 卡上也摆导出与下载，并明说这里记的是退居二线时
 * 亲手拍板放行的大事、眼下下载只有表头；复制导出
 * 空档同样摆得出来。只读不扣钱不改档，默认开局零
 * 变化；有记录时行为照旧。加载同 v269。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function fresh(companyCash = 1000000) {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder.js'), 'utf8'), g, { filename: 'founder/founder.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder2.js'), 'utf8'), g, { filename: 'founder/founder2.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder-ui.js'), 'utf8'), g, { filename: 'founder/founder-ui.js' });
  ev(g, `GAME.state.money.cash = ${companyCash};`);
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const succ = g => J(g, 'fdr2SuccessionOverview()');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档|Blob|createObjectURL/;

function clickAct(g, act, id = '') {
  ev(g, `var __btn = { _h: null,
      getAttribute: function (k) {
        return k === 'data-fdr-act' ? ${JSON.stringify(act)}
          : k === 'data-fdr-id' ? ${JSON.stringify(id)} : ''; },
      addEventListener: function (t, h) { this._h = h; } };
    var __B = { innerHTML: '',
      querySelectorAll: function () { return [__btn]; },
      querySelector: function () { return null; } };
    _fdrBind(__B, '财富传承'); __btn._h();`);
  return ev(g, '__B.innerHTML');
}
/* 存文件那套本事的替身：记下存了什么、点了没有（同 v269） */
function mockDownloadEnv(g) {
  ev(g, `var __dl = { blobParts: null, blobType: null, url: null,
      revoked: null, link: null, appended: false, removed: false };
    var __Blob = function (parts, opts) {
      __dl.blobParts = parts; __dl.blobType = opts && opts.type; };
    var __URL = {
      createObjectURL: function (b) { __dl.url = 'blob:mock-1'; return __dl.url; },
      revokeObjectURL: function (u) { __dl.revoked = u; } };
    var __doc = {
      body: {
        appendChild: function (el) { __dl.appended = true; el.parentNode = __doc.body; },
        removeChild: function (el) { __dl.removed = true; el.parentNode = null; } },
      createElement: function (tag) {
        var el = { tag: tag, href: '', download: '', style: {},
          parentNode: null, clicked: false,
          click: function () { this.clicked = true; } };
        __dl.link = el; return el; } };`);
}

test('空档也摆入口：四颗按钮都在，说明记的是什么、下载只有表头', () => {
  const g = fresh();
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('导出确认记录（表格）');
  expect(html).toContain('导出确认记录（文字）');
  expect(html).toContain('下载确认记录（表格）');
  expect(html).toContain('下载确认记录（文字）');
  expect(html).toContain('data-fdr-act="succ-major-export"');
  expect(html).toContain('data-fdr-act="succ-major-download"');
  // 没记录时说明这是记什么的
  expect(html).toContain('还没有大事拦到你面前亲手拍板过');
  expect(html).toContain('这里记的是退居二线时拦到你面前、由你亲手拍板放行的大事');
  expect(html).toContain('往后逐笔留在这里');
  expect(html).toContain('现在下载只会得到只有表头的空表');
  expect(html).toContain('整段复制的也一样是空的');
  expect(html).not.toMatch(ARCH);
  // 只读查看那一份的空档说明口径一致
  const view = J(g, 'GAME.sel.fdrMajorConfirmLog()');
  expect(view.totalCount).toBe(0);
  expect(view.emptyText).toContain('退居二线时亲手拍板放行的大事');
  expect(view.emptyText).toContain('下载也只有表头');
  // 默认开局零变化：看一眼不落键、不动钱
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('空档复制导出可达：点导出摆出空表，收起照旧，不落键不动钱', () => {
  const g = fresh();
  ev(g, 'var __toasts = []; var toastMsg = function (m) { __toasts.push(m); };');
  let html = clickAct(g, 'succ-major-export', 'csv');
  expect(html).toContain('<textarea');
  expect(html).toContain('日期,类别,金额（元）,当时情形,说明');
  expect(html).toContain('succ-major-export-hide');
  expect(html).toContain('下载确认记录（表格）');
  expect(J(g, '__toasts').join('；')).toContain('只有表头');
  html = clickAct(g, 'succ-major-export', 'text');
  expect(html).toContain('你亲手拍板过的大事（共 0 笔）');
  expect(html).toContain('还没有留档的大事');
  html = clickAct(g, 'succ-major-export-hide');
  expect(html).not.toContain('<textarea');
  expect(html).toContain('下载确认记录（文字）');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('空档下载照常可用：表格只有表头，文字明说空着，记录不动', () => {
  const g = fresh();
  const csv = J(g, 'GAME.sel.fdrMajorConfirmDownloadFile("csv", "2026-12-14")');
  expect(csv).toMatchObject({ ok: true, count: 0,
    filename: '确认记录-2026-12-14.csv' });
  expect(csv.content).toBe('\ufeff日期,类别,金额（元）,当时情形,说明');
  expect(csv.note).toContain('还没有留档的大事');
  expect(csv.note).toContain('只有表头');
  const txt = J(g, 'GAME.sel.fdrMajorConfirmDownloadFile("text", "2026-12-14")');
  expect(txt).toMatchObject({ ok: true, count: 0,
    filename: '确认记录-2026-12-14.txt' });
  expect(txt.content).toContain('共 0 笔');
  expect(txt.note).toContain('是空的');

  // 点任命卡上的下载按钮，真存出一份只有表头的空表
  mockDownloadEnv(g);
  ev(g, `var document = __doc; var Blob = __Blob; var URL = __URL;
    var __toasts = []; var toastMsg = function (m) { __toasts.push(m); };`);
  const html = clickAct(g, 'succ-major-download', 'csv');
  const dl = J(g, '__dl');
  expect(dl.link.clicked).toBe(true);
  expect(dl.link.download).toMatch(/^确认记录-\d{4}-\d{2}-\d{2}\.csv$/);
  expect(dl.blobParts[0]).toBe('\ufeff日期,类别,金额（元）,当时情形,说明');
  expect(J(g, '__toasts').join('；')).toContain('存好了');
  expect(J(g, '__toasts').join('；')).toContain('只有表头');
  expect(html).toContain('下载确认记录（表格）');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('亲政留档开着但还没记录：空档说明带上亲政那一份，入口照摆', () => {
  const g = fresh();
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(true);
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('退居二线时拦到你面前、由你亲手拍板放行的大事');
  expect(html).toContain('亲政留档开着，亲政时办的满线大事也记');
  expect(html).toContain('下载确认记录（表格）');
  expect(html).toContain('导出确认记录（文字）');
  expect(html).not.toMatch(ARCH);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  expect(cash(g)).toBe(1000000);
});

test('有记录时行为不变：按钮、复制、下载与空档说明互不串扰', () => {
  const g = fresh();
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(true);
  J(g, 'fdr2RecordMajorConfirm("dividend", 100000, "年度分红。")');
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  const html0 = ev(g, 'fdr2SuccessionHTML()');
  expect(html0).toContain('导出确认记录（表格）');
  expect(html0).toContain('下载确认记录（文字）');
  expect(html0).not.toContain('还没有大事拦到你面前亲手拍板过');
  expect(html0).not.toContain('只有表头的空表');
  expect(html0).not.toMatch(ARCH);
  expect(succ(g).majorConfirmCount).toBe(1);

  ev(g, 'var __toasts = []; var toastMsg = function (m) { __toasts.push(m); };');
  const html = clickAct(g, 'succ-major-export', 'csv');
  expect(html).toContain('分红,100000,亲政时办的');
  expect(J(g, '__toasts').join('；')).toContain('一共 1 笔');

  mockDownloadEnv(g);
  ev(g, 'var document = __doc; var Blob = __Blob; var URL = __URL;');
  clickAct(g, 'succ-major-download', 'text');
  const dl = J(g, '__dl');
  expect(dl.link.clicked).toBe(true);
  expect(dl.blobParts[0]).toContain('分红 · ¥100,000 · 亲政时办的');
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  expect(cash(g)).toBe(1000000);
});
