/* twin v2.69 · 确认记录文件下载 + 董事会金额线联动：
 * 确认记录除整段复制外可存成一份真文件带走（表格/
 * 文字两种，文件名带日子；表格逗号/引号/换行包好，
 * 空档只有表头；存不了文件时明说、不崩）。大事金额
 * 线单一事实源在董事会那边：任命卡清单、判定口、
 * 自检基准全读同一条线，董事会改线各处跟着走；读
 * 不到回退 ¥500,000。现行线仍是 ¥500,000，默认开
 * 局零变化、旧档可读。加载同 v268，董事会那份按
 * 需加载。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function fresh(companyCash = 1000000, withGovernance = false) {
  const g = createGameWithNewMods();
  if (withGovernance) {
    runInContext(fs.readFileSync(path.join(SANDBOX, 'governance.js'), 'utf8'), g, { filename: 'governance.js' });
  }
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder.js'), 'utf8'), g, { filename: 'founder/founder.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder2.js'), 'utf8'), g, { filename: 'founder/founder2.js' });
  runInContext(fs.readFileSync(path.join(SANDBOX, 'founder/founder-ui.js'), 'utf8'), g, { filename: 'founder/founder-ui.js' });
  ev(g, `GAME.state.money.cash = ${companyCash};`);
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const succ = g => J(g, 'fdr2SuccessionOverview()');
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d};`);
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档|Blob|createObjectURL/;

function seedCandidate(g) {
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [],
    relatedWarnings: [], taxHist: [], bonusYears: {}, reputationHit: 0,
    lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满',
            enrolledDay: 100, rotations: [],
            assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null,
        rebalanceHist: [], pilots: [], boardEvals: [],
        familyMeetings: [] } } };`);
  ev(g, `var v = _fdr2Ensure(); v.life.members.forEach(function (m) {
    if (m.id === "child-1") m.ability = 85; });`);
}
function appointBackstage(g) {
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  setDay(g, r.effectiveDay);
  expect(succ(g).appointment.status).toBe('在任');
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}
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
/* 存文件那套本事的替身：记下存了什么、点了没有 */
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

test('默认开局零变化：没拼董事会时金额线回退 ¥500,000，自检照常通过', () => {
  const g = fresh();
  expect(ev(g, 'typeof governanceMajorLineYuan')).toBe('undefined');
  const chk = J(g, 'GAME.sel.fdrMajorMattersSelfCheck()');
  expect(chk).toMatchObject({ ok: true, problems: [],
    investLineYuan: 500000, expectedLineYuan: 500000 });
  expect(chk.note).toContain('大额投资满 ¥500,000');
  expect(succ(g).majorMatters.investLineYuan).toBe(500000);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 499999)').major).toBe(false);
  expect(J(g, 'fdr2BackstageMajorGate("invest", 500000)').major).toBe(true);
  expect(ev(g, 'typeof GAME.sel.fdrMajorConfirmDownloadFile')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.fdrMajorConfirmDownload')).toBe('function');
  // 还没留过档：任命卡上不摆下载按钮，空档存文件只有表头、不落键
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('succ-major-download') /* v2.70 空档也摆入口 */;
  expect(html).not.toMatch(ARCH);
  const file = J(g, 'GAME.sel.fdrMajorConfirmDownloadFile("csv", "2026-12-14")');
  expect(file).toMatchObject({ ok: true, format: 'csv', count: 0,
    filename: '确认记录-2026-12-14.csv',
    mimeType: 'text/csv;charset=utf-8' });
  expect(file.content).toBe('\ufeff日期,类别,金额（元）,当时情形,说明');
  expect(file.note).toContain('还没有留档的大事');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('确认记录存文件：文件名带日子，表格转义逗号引号换行，文字一份逐笔', () => {
  const g = fresh();
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(true);
  const note = '买下"客村"小馆,含设备。\n第二行也记下。';
  J(g, `fdr2RecordMajorConfirm("acquire", 9000000, ${JSON.stringify(note)})`);
  J(g, 'fdr2RecordMajorConfirm("invest", 500000, "投中央厨房。")');
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');

  const csv = J(g, 'fdr2MajorConfirmDownloadFile("csv", "2026-12-14")');
  expect(csv).toMatchObject({ ok: true, count: 2,
    filename: '确认记录-2026-12-14.csv' });
  expect(csv.content.startsWith('\ufeff日期,类别,金额（元）,当时情形,说明\n')).toBe(true);
  expect(csv.content).toContain(',收购,9000000,亲政时办的,');
  // 引号翻倍、逗号与换行整格包住，贴进表格软件不串列
  expect(csv.content).toContain('"买下""客村""小馆,含设备。\n第二行也记下。"');
  expect(csv.content).toContain(',大额投资,500000,亲政时办的,投中央厨房。');

  const txt = J(g, 'fdr2MajorConfirmDownloadFile("text", "2026-12-14")');
  expect(txt).toMatchObject({ ok: true, count: 2,
    filename: '确认记录-2026-12-14.txt',
    mimeType: 'text/plain;charset=utf-8' });
  expect(txt.content).toContain('你亲手拍板过的大事（共 2 笔）');
  expect(txt.content).toContain('收购 · ¥9,000,000 · 亲政时办的');
  expect(txt.content).toContain('大额投资 · ¥500,000 · 亲政时办的');
  // 说不清存哪种、日子写坏了都不硬猜：前者明说，后者用今天的日子
  expect(J(g, 'fdr2MajorConfirmDownloadFile("pdf")').ok).toBe(false);
  setDay(g, 225); // 第 214 天是 2026-12-03，第 225 天是 2026-12-14
  expect(J(g, 'fdr2MajorConfirmDownloadFile("csv")').filename)
    .toBe('确认记录-2026-12-14.csv');
  expect(J(g, 'fdr2MajorConfirmDownloadFile("csv", "写坏了")').filename)
    .toBe('确认记录-2026-12-14.csv');
  // 整段复制那一份照旧不动
  expect(J(g, 'fdr2MajorConfirmExport("csv")').filename)
    .toBe('大事确认记录.csv');
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  expect(cash(g)).toBe(1000000);
});

test('真存一份文件：点下载存成带日子的文件，存不了时明说不崩', () => {
  const g = fresh();
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(true);
  J(g, 'fdr2RecordMajorConfirm("acquire", 9000000, "买下客村那家小馆。")');
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');

  mockDownloadEnv(g);
  const r = J(g, `fdr2DownloadMajorConfirm("csv",
    { date: "2026-12-14", document: __doc, Blob: __Blob, URL: __URL })`);
  expect(r).toMatchObject({ ok: true, format: 'csv', count: 1,
    filename: '确认记录-2026-12-14.csv' });
  expect(r.note).toContain('存好了');
  expect(r.note).toContain('确认记录-2026-12-14.csv');
  const dl = J(g, '__dl');
  expect(dl.blobType).toBe('text/csv;charset=utf-8');
  expect(dl.blobParts[0]).toContain('日期,类别,金额（元）,当时情形,说明');
  expect(dl.blobParts[0]).toContain('收购,9000000');
  expect(dl.link).toMatchObject({ tag: 'a', href: 'blob:mock-1',
    download: '确认记录-2026-12-14.csv', clicked: true });
  expect(dl.appended).toBe(true);
  expect(dl.removed).toBe(true);

  // 存文件的本事不在场（替身全给空）：明说存不了、请整段复制，不崩
  const fail = J(g, `fdr2DownloadMajorConfirm("text",
    { date: "2026-12-14", document: null, Blob: null, URL: null })`);
  expect(fail.ok).toBe(false);
  expect(fail.filename).toBe('确认记录-2026-12-14.txt');
  expect(fail.reason).toContain('存不了文件');
  expect(fail.reason).toContain('整段复制');
  expect(fail.content).toContain('收购 · ¥9,000,000');
  // 存到一半出岔子也一样明说，不把错抛到界面上
  const boom = J(g, `fdr2DownloadMajorConfirm("csv", {
    date: "2026-12-14", document: __doc, URL: __URL,
    Blob: function () { throw new Error("boom"); } })`);
  expect(boom.ok).toBe(false);
  expect(boom.reason).toContain('存不了文件');
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  expect(cash(g)).toBe(1000000);
});

test('任命卡上下载按钮：摆在导出旁边，点下去真存文件、记录不动', () => {
  const g = fresh();
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(true);
  J(g, 'fdr2RecordMajorConfirm("dividend", 100000, "年度分红。")');
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  const html0 = ev(g, 'fdr2SuccessionHTML()');
  expect(html0).toContain('导出确认记录（表格）');
  expect(html0).toContain('导出确认记录（文字）');
  expect(html0).toContain('下载确认记录（表格）');
  expect(html0).toContain('下载确认记录（文字）');
  expect(html0).toContain('data-fdr-act="succ-major-download"');
  expect(html0).not.toMatch(ARCH);

  mockDownloadEnv(g);
  ev(g, `var document = __doc; var Blob = __Blob; var URL = __URL;
    var __toasts = []; var toastMsg = function (m) { __toasts.push(m); };`);
  const html = clickAct(g, 'succ-major-download', 'text');
  const dl = J(g, '__dl');
  expect(dl.link.clicked).toBe(true);
  expect(dl.link.download).toMatch(/^确认记录-\d{4}-\d{2}-\d{2}\.txt$/);
  expect(dl.blobParts[0]).toContain('分红 · ¥100,000 · 亲政时办的');
  expect(J(g, '__toasts').join('；')).toContain('存好了');
  expect(html).toContain('下载确认记录（文字）');
  expect(succ(g).majorConfirmCount).toBe(1);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  expect(cash(g)).toBe(1000000);
});

test('董事会改线各处跟着走：清单文案、判定口、自检基准同一条线', () => {
  const g = fresh(1000000, true);
  // 现行线不变：董事会、清单、自检都是 ¥500,000
  expect(ev(g, 'governanceMajorLineYuan()')).toBe(500000);
  expect(ev(g, 'GAME.sel.governanceMajorLine()')).toBe(500000);
  expect(ev(g, 'gvIsMajor("invest", 499999)')).toBe(false);
  expect(ev(g, 'gvIsMajor("invest", 500000)')).toBe(true);
  expect(J(g, 'fdr2MajorMattersSelfCheck()')).toMatchObject({
    ok: true, investLineYuan: 500000, expectedLineYuan: 500000 });

  seedCandidate(g);
  appointBackstage(g);
  // 董事会把线改到 ¥800,000：各处自动跟上，不用再改别处
  ev(g, 'GV_PARAMS.majorInvestYuan = 800000;');
  expect(ev(g, 'governanceMajorLineYuan()')).toBe(800000);
  expect(ev(g, 'gvIsMajor("invest", 799999)')).toBe(false);
  expect(ev(g, 'gvIsMajor("invest", 800000)')).toBe(true);
  const view = succ(g).majorMatters;
  expect(view.investLineYuan).toBe(800000);
  expect(view.items.find(i => i.kind === 'invest').note)
    .toBe('满 ¥800,000 算大事');
  expect(view.items.find(i => i.kind === 'contingent').note)
    .toBe('敞口满 ¥800,000 算大事');
  expect(J(g, 'fdr2BackstageMajorGate("invest", 700000)'))
    .toMatchObject({ major: false, investLineYuan: 800000 });
  expect(J(g, 'fdr2BackstageMajorGate("invest", 800000)').major).toBe(true);
  expect(J(g, 'fdr2BackstageMajorGate("guarantee", 800000)').major).toBe(true);
  const chk = J(g, 'fdr2MajorMattersSelfCheck()');
  expect(chk).toMatchObject({ ok: true, problems: [],
    investLineYuan: 800000, expectedLineYuan: 800000 });
  expect(chk.note).toContain('大额投资满 ¥800,000');
  expect(chk.note).toContain('或有承诺敞口满 ¥800,000');
  // 任命卡上摆的清单文案也读新线
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('满 ¥800,000 算大事');
  expect(html).toContain('敞口满 ¥800,000 算大事');
  expect(html).not.toContain('满 ¥500,000 算大事');
  expect(html).not.toMatch(ARCH);
  // 还按旧线写的清单递进来核：自检报得出对不上
  const stale = J(g, `fdr2MajorMattersSelfCheck({
    investLineYuan: 500000,
    items: [
      { kind: 'acquire', label: '收购', alwaysMajor: true, lineYuan: null },
      { kind: 'dividend', label: '分红', alwaysMajor: true, lineYuan: null },
      { kind: 'equity', label: '股权变动', alwaysMajor: true, lineYuan: null },
      { kind: 'invest', label: '大额投资', alwaysMajor: false, lineYuan: 500000 },
      { kind: 'contingent', label: '或有承诺', alwaysMajor: false,
        lineYuan: 500000,
        detail: '开承兑票据、签担保、给子公司授信、跟供应商签框架协议' } ] })`);
  expect(stale.ok).toBe(false);
  expect(stale.expectedLineYuan).toBe(800000);
  expect(stale.problems.join('；')).toContain('金额线对不上');
  expect(stale.problems.join('；')).toContain('该是 ¥800,000');
  expect(cash(g)).toBe(1000000);
});

test('董事会那条线写坏了：各处回退 ¥500,000 不崩，改回即恢复', () => {
  const g = fresh(1000000, true);
  for (const bad of ['0', '-1', 'NaN', '"八十万"', 'null']) {
    ev(g, `GV_PARAMS.majorInvestYuan = ${bad};`);
    expect(ev(g, 'governanceMajorLineYuan()')).toBe(500000);
    expect(ev(g, 'gvIsMajor("invest", 500000)')).toBe(true);
    expect(succ(g).majorMatters.investLineYuan).toBe(500000);
    expect(J(g, 'fdr2MajorMattersSelfCheck()')).toMatchObject({
      ok: true, expectedLineYuan: 500000 });
  }
  ev(g, 'GV_PARAMS.majorInvestYuan = 500000;');
  expect(J(g, 'fdr2MajorMattersSelfCheck()').ok).toBe(true);
  expect(ev(g, 'GAME.state.governance')).toBeUndefined(); // 只读不落键
  expect(cash(g)).toBe(1000000);
});
