/* twin v2.68 · 确认记录扩围 + 导出 + 大事清单自检：
 * 亲政时办的大事可选留档（开关默认关、零变化；打开
 * 后亲政满线大事逐笔留档，与退居二线确认放行的分开
 * 标注）。确认记录可导出成表格/文字整段复制，导出
 * 不扣钱不改档。大事清单五条与判定口类别/金额线自
 * 检：收购/分红/股权不论金额、大额投资满 ¥500,000、
 * 或有承诺敞口满 ¥500,000，对不上时一条条报出。默
 * 认开局零变化、旧档可读。加载同 v267。 */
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
const day = g => ev(g, 'GAME.state.time.day');
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d};`);
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|单一出口|懒结算|防串档/;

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

test('默认开局零变化：亲政留档关着，亲政大事不记，导出空表不落键', () => {
  const g = fresh();
  const o = succ(g);
  expect(o.majorConfirmReignRecordOn).toBe(false);
  expect(o.majorConfirmCount).toBe(0);
  expect(o.majorConfirmReignCount).toBe(0);
  expect(o.majorConfirmBackstageCount).toBe(0);
  expect(ev(g, 'typeof GAME.mut.founder.setMajorConfirmReignRecord')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.fdrMajorConfirmExport')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.fdrMajorMattersSelfCheck')).toBe('function');
  // 关着时亲政满线大事照旧不记，定成关着再定也不落键
  expect(J(g, 'GAME.mut.founder.recordMajorConfirm("acquire", 9000000, "买下测试小馆")').ok)
    .toBe(false);
  expect(J(g, 'GAME.mut.founder.setMajorConfirmReignRecord(false)').ok).toBe(false);
  // 还没留过档也能导出，抄出来是空表，不落键不动钱
  const exp = J(g, 'GAME.sel.fdrMajorConfirmExport("csv")');
  expect(exp).toMatchObject({ ok: true, format: 'csv', count: 0 });
  expect(exp.content).toBe('日期,类别,金额（元）,当时情形,说明');
  expect(exp.note).toContain('还没有留档的大事');
  expect(J(g, 'fdr2MajorConfirmExport("pdf")').ok).toBe(false);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('亲政留档关着');
  expect(html).toContain('data-fdr-act="succ-major-reign-record-on"');
  expect(html).toContain('succ-major-export') /* v2.70 空档也摆入口 */;
  expect(html).not.toMatch(ARCH);
  expect(cash(g)).toBe(1000000);
});

test('打开亲政留档：亲政满线大事逐笔留档标明亲政，没到线的不记，关掉照旧', () => {
  const g = fresh();
  // 界面层点「打开亲政留档」
  const html0 = clickAct(g, 'succ-major-reign-record-on');
  expect(succ(g).majorConfirmReignRecordOn).toBe(true);
  expect(html0).toContain('亲政留档开着');
  expect(html0).toContain('succ-major-reign-record-off');
  // 已经开着再打开：零副作用
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(false);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);

  const today = day(g);
  const r1 = J(g, 'GAME.mut.founder.recordMajorConfirm("acquire", 9000000, "买下客村那家小馆，亲政时拍的板。")');
  expect(r1.ok).toBe(true);
  expect(r1.record).toMatchObject({ day: today, kind: 'acquire',
    mode: 'reign', modeLabel: '亲政时办的' });
  expect(r1.note).toContain('亲政时办了收购');
  // 不论金额的三类小额也记，满线的投资/或有承诺记
  expect(J(g, 'fdr2RecordMajorConfirm("dividend", 1000, "年度分红。")').record.mode)
    .toBe('reign');
  expect(J(g, 'fdr2RecordMajorConfirm("invest", 500000, "投一家中央厨房。")').ok)
    .toBe(true);
  expect(J(g, 'fdr2RecordMajorConfirm("guarantee", 500000, "替门店担保贷款。")').record)
    .toMatchObject({ kind: 'contingent', mode: 'reign' });
  // 没到线、类别不清、金额没说清：都不记
  const saved1 = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  expect(J(g, 'fdr2RecordMajorConfirm("invest", 499999, "小投资")').ok).toBe(false);
  expect(J(g, 'fdr2RecordMajorConfirm("contingent", 499999, "小敞口")').ok).toBe(false);
  expect(J(g, 'fdr2RecordMajorConfirm("invest", null, "没说金额")').ok).toBe(false);
  expect(J(g, 'fdr2RecordMajorConfirm("party", 100, "聚会")').ok).toBe(false);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved1);

  let o = succ(g);
  expect(o.majorConfirmCount).toBe(4);
  expect(o.majorConfirmReignCount).toBe(4);
  expect(o.majorConfirmBackstageCount).toBe(0);
  const view = J(g, 'GAME.sel.fdrMajorConfirmLog()');
  expect(view).toMatchObject({ totalCount: 4, reignRecordOn: true, reignCount: 4 });
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('收购 · 亲政时办的');
  expect(html).toContain('导出确认记录（表格）');
  expect(html).toContain('导出确认记录（文字）');
  expect(html).not.toMatch(ARCH);

  // 关掉后亲政大事不再记，已经留下的还在
  expect(J(g, 'GAME.mut.founder.setMajorConfirmReignRecord(false)').ok).toBe(true);
  expect(J(g, 'fdr2RecordMajorConfirm("acquire", 100, "又买一家")').ok).toBe(false);
  o = succ(g);
  expect(o.majorConfirmReignRecordOn).toBe(false);
  expect(o.majorConfirmCount).toBe(4);
  expect(cash(g)).toBe(1000000);
});

test('亲政与退居确认分开标注：转家族股权、卖股权两条路都认开关', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  // 退居二线确认放行的，标退居
  const r1 = J(g, 'fdr2RecordMajorConfirm("acquire", 9000000, "买下客村那家小馆，你亲手拍板放行。")');
  expect(r1.record).toMatchObject({ mode: 'backstage', modeLabel: '退居二线时确认放行' });
  const blocked = J(g, 'GAME.mut.founder.transferFamilyEquity(1)');
  expect(blocked).toMatchObject({ ok: false, needFounderConfirm: true });
  const okBack = J(g, 'GAME.mut.founder.transferFamilyEquity(1, { founderConfirmed: true })');
  expect(okBack.majorConfirmRecorded).toBe(true);
  expect(succ(g).majorConfirmLog.at(-1)).toMatchObject({
    kind: 'equity', mode: 'backstage' });

  // 恢复亲政、打开亲政留档：转股权与卖股权都逐笔留档标亲政
  expect(J(g, 'fdr2SetFounderBackstage(false)').ok).toBe(true);
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(true);
  const okReign = J(g, 'GAME.mut.founder.transferFamilyEquity(1)');
  expect(okReign.ok).toBe(true);
  expect(okReign.majorConfirmRecorded).toBe(true);
  expect(succ(g).majorConfirmLog.at(-1)).toMatchObject({
    kind: 'equity', mode: 'reign', modeLabel: '亲政时办的' });
  expect(succ(g).majorConfirmLog.at(-1).note).toContain('亲政时办的');
  const sold = J(g, 'GAME.mut.founder.sellEquity(1)');
  expect(sold.ok).toBe(true);
  expect(sold.majorConfirmRecorded).toBe(true);
  expect(succ(g).majorConfirmLog.at(-1)).toMatchObject({
    kind: 'equity', mode: 'reign' });

  // 关掉亲政留档：亲政再转不记，退居确认的照常记
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(false)').ok).toBe(true);
  const n0 = succ(g).majorConfirmCount;
  const okOff = J(g, 'GAME.mut.founder.transferFamilyEquity(1)');
  expect(okOff.ok).toBe(true);
  expect(okOff.majorConfirmRecorded).toBe(false);
  expect(succ(g).majorConfirmCount).toBe(n0);
  const o = succ(g);
  expect(o.majorConfirmBackstageCount).toBe(2);
  expect(o.majorConfirmReignCount).toBe(2);
  const html = ev(g, 'fdr2SuccessionHTML()');
  expect(html).toContain('退居二线时确认放行');
  expect(html).toContain('亲政时办的');
  expect(html).not.toMatch(ARCH);
  expect(cash(g)).toBe(1000000);
});

test('确认记录导出：表格与文字整段可复制，导出不扣钱不改档，界面可收起', () => {
  const g = fresh();
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(true);
  J(g, `fdr2RecordMajorConfirm("acquire", 9000000, '买下"客村"小馆,含设备。')`);
  J(g, 'fdr2RecordMajorConfirm("invest", 500000, "投中央厨房。")');
  const saved0 = ev(g, 'JSON.stringify(GAME.state.founderLife)');

  const csv = J(g, 'GAME.sel.fdrMajorConfirmExport("csv")');
  expect(csv).toMatchObject({ ok: true, format: 'csv', count: 2,
    filename: '大事确认记录.csv' });
  const lines = csv.content.split('\n');
  expect(lines[0]).toBe('日期,类别,金额（元）,当时情形,说明');
  expect(lines[1]).toContain(',收购,9000000,亲政时办的,');
  expect(lines[1]).toContain('"买下""客村""小馆,含设备。"'); // 引号与逗号妥善包住
  expect(lines[2]).toContain(',大额投资,500000,亲政时办的,投中央厨房。');
  expect(csv.note).toContain('导出不花钱，记录本身不动');

  const txt = J(g, 'fdr2MajorConfirmExport("text")');
  expect(txt.content).toContain('你亲手拍板过的大事（共 2 笔）');
  expect(txt.content).toContain('收购 · ¥9,000,000 · 亲政时办的');
  expect(txt.content).toContain('大额投资 · ¥500,000 · 亲政时办的');
  // 默认不带格式抄表格
  expect(J(g, 'fdr2MajorConfirmExport()').format).toBe('csv');
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  expect(cash(g)).toBe(1000000);

  // 界面层点导出：卡上摆出可复制的一份，收起后不再摆，记录不动
  let html = clickAct(g, 'succ-major-export', 'csv');
  expect(html).toContain('<textarea readonly');
  expect(html).toContain('日期,类别,金额（元）,当时情形,说明');
  expect(html).toContain('整段复制就能留底');
  expect(html).toContain('succ-major-export-hide');
  html = clickAct(g, 'succ-major-export-hide');
  expect(html).not.toContain('<textarea readonly');
  expect(succ(g).majorConfirmCount).toBe(2);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(saved0);
  expect(cash(g)).toBe(1000000);
});

test('大事清单自检：五条与判定口一致时通过，对不上时一条条报出', () => {
  const g = fresh();
  const chk = J(g, 'GAME.sel.fdrMajorMattersSelfCheck()');
  expect(chk.ok).toBe(true);
  expect(chk.problems).toEqual([]);
  expect(chk.investLineYuan).toBe(500000);
  expect(chk.note).toContain('收购、分红、股权变动不论金额');
  expect(chk.note).toContain('大额投资满 ¥500,000');
  expect(chk.note).toContain('或有承诺敞口满 ¥500,000');
  // 判定口逐档与清单同口径
  for (const kind of ['acquire', 'dividend', 'equity']) {
    expect(J(g, `fdr2BackstageMajorGate("${kind}", 1)`).major).toBe(true);
  }
  for (const kind of ['invest', 'contingent']) {
    expect(J(g, `fdr2BackstageMajorGate("${kind}", 499999)`).major).toBe(false);
    expect(J(g, `fdr2BackstageMajorGate("${kind}", 500000)`).major).toBe(true);
  }
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined(); // 自检只读不落键

  // 递一份写错的清单进来核：金额线、类别、或有承诺少写都要报出
  const bad = J(g, `fdr2MajorMattersSelfCheck({
    investLineYuan: 400000,
    items: [
      { kind: 'acquire', label: '收购', alwaysMajor: true, lineYuan: null },
      { kind: 'dividend', label: '分红', alwaysMajor: false, lineYuan: 500000 },
      { kind: 'equity', label: '股权', alwaysMajor: true, lineYuan: null },
      { kind: 'invest', label: '大额投资', alwaysMajor: false, lineYuan: 400000 },
      { kind: 'contingent', label: '或有承诺', alwaysMajor: false,
        lineYuan: 500000, detail: '开承兑票据、签担保' } ] })`);
  expect(bad.ok).toBe(false);
  const joined = bad.problems.join('；');
  expect(joined).toContain('金额线对不上');
  expect(joined).toContain('「分红」对不上');
  expect(joined).toContain('该是「股权变动」');
  expect(joined).toContain('「大额投资」的金额线对不上');
  expect(joined).toContain('少写了「给子公司授信」');
  expect(joined).toContain('少写了「跟供应商签框架协议」');

  // 眼下这份清单被人改坏了，自检同样报得出，改回即通过
  ev(g, 'FDR2_MAJOR_MATTERS[3].always = true;');
  const broken = J(g, 'fdr2MajorMattersSelfCheck()');
  expect(broken.ok).toBe(false);
  expect(broken.problems.join('；')).toContain('大额投资');
  ev(g, 'FDR2_MAJOR_MATTERS[3].always = false;');
  expect(J(g, 'fdr2MajorMattersSelfCheck()').ok).toBe(true);
  expect(cash(g)).toBe(1000000);
});

test('旧档可读：旧记录认作退居确认、开关缺省关，开关与亲政记录随档往返', () => {
  const g = fresh();
  seedCandidate(g);
  appointBackstage(g);
  // 模拟旧档：记录没有当时情形标记，开关字段写坏
  ev(g, `var s = GAME.state.founderLife.legacy.succession;
    s.majorConfirmReignRecord = 'yes';
    s.majorConfirmLog = [
      { day: 200, kind: 'dividend', label: '分红', amountYuan: 100000,
        note: '年度分红，你亲手拍板放行。' },
      { day: 201, kind: 'acquire', label: '收购', amountYuan: null,
        note: '亲政那年买的馆子。', mode: 'reign' },
      { day: '写坏了', kind: 'dividend', note: '残缺' } ];`);
  let o = succ(g);
  expect(o.majorConfirmReignRecordOn).toBe(false);
  expect(o.majorConfirmCount).toBe(2);
  expect(o.majorConfirmLog[0]).toMatchObject({
    mode: 'backstage', modeLabel: '退居二线时确认放行' });
  expect(o.majorConfirmLog[1]).toMatchObject({
    mode: 'reign', modeLabel: '亲政时办的', amountYuan: null });
  const csv = J(g, 'fdr2MajorConfirmExport("csv")');
  expect(csv.content).toContain('2026年11月19日,分红,100000,退居二线时确认放行');
  expect(csv.content).toContain('2026年11月20日,收购,,亲政时办的');

  // 打开开关后存档往返：开关与记录原样回来
  expect(J(g, 'fdr2SetFounderBackstage(false)').ok).toBe(true);
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(true);
  expect(J(g, 'fdr2RecordMajorConfirm("equity", 123456, "亲政时转了一点股权。")').ok)
    .toBe(true);
  const saved = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  const g2 = fresh();
  ev(g2, `GAME.state.founderLife = ${saved};`);
  o = succ(g2);
  expect(o.majorConfirmReignRecordOn).toBe(true);
  expect(o.majorConfirmCount).toBe(3);
  expect(o.majorConfirmReignCount).toBe(2);
  expect(o.majorConfirmBackstageCount).toBe(1);
  expect(ev(g2, 'fdr2SuccessionHTML()')).toContain('亲政留档开着');
  expect(cash(g)).toBe(1000000);
  expect(cash(g2)).toBe(1000000);
});
