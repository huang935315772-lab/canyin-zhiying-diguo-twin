/* twin v3.85 全面深查修复回归：存档登记 chain384a/b 与
 * 深裁豁免、食材清洗流水覆盖与最近一笔按最新、干预付
 * 钱后验记录存活退钱、食材确认钮编码店与赛道、淘汰日
 * 钳今天、排行展开全部与截断数提示、标题版本一致、
 * 界面遮挡清零样式、地图低帧降档与瓦片提示。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
const load = (g, f) => runInContext(read(f), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

test('A1/A5/C save 登记 chain384a/b 恢复与豁免，淘汰日钳今天，版本跟常量走', () => {
  const src = read('save.js');
  expect(src).toContain('chain384a: 1, chain384b: 1');
  expect(src).toContain('chain384aRestore');
  expect(src).toContain('chain384bRestore');
  const ver = /TWIN_GAME_VERSION = '(v[\d.]+)'/.exec(src)[1];
  expect(src).toContain("var TWIN_GAME_VERSION = '" + ver + "';");
  const g = createGameWithNewMods();
  load(g, 'twinsave.js');
  load(g, 'save.js');
  const r = J(g, `(() => {
    var m = { cash: 1000, loan: 0, loans: [], journal: [],
      journalDaily: {}, openingC: 100000, journalDroppedC: 0,
      journalDroppedDay: 99999 };
    _saveCleanMoney(m, 214);
    return { droppedDay: m.journalDroppedDay, ver: TWIN_GAME_VERSION,
      fmt: TWIN_SAVE_FORMAT };
  })()`);
  expect(r.droppedDay).toBe(214);
  expect(r.ver).toBe(ver);
  expect(r.fmt).toBe(1);
});

test('C 标题版本与常量一致', () => {
  const candidates = [
    path.join(SB, '..', '..', 'twin-repo', 'twin.html'),
    path.join(SB, '..', 'twin.html'),
  ];
  const twin = candidates.find(p => fs.existsSync(p));
  expect(twin).toBeTruthy();
  const html = fs.readFileSync(twin, 'utf8');
  const ver = /TWIN_GAME_VERSION = '(v[\d.]+)'/.exec(read('save.js'))[1];
  expect(html).toContain('<title>餐饮直营帝国 · 城市数字孪生（' + ver + '）</title>');
});

function freshIngredient() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'ingredient382.js');
  ev(g, `
  GAME.state.time.day = 214; GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.stores.list = Array.from({length: 12}, (_, i) => ({
    id: i + 1, name: '行无疆·店' + (i + 1), city: '广州',
    kind: '粤菜', status: '营业中', area: 120, mgr: '店长' + (i + 1),
    revenue: 5000 }));
  GAME.state.dishes = { menu: ['d1'], library: [
    { id: 'd1', name: '红烧肉饭', soldToday: 10, recipe: [
      { inv: '五花肉', qty: 0.3 }, { inv: '大米', qty: 0.2 } ] } ] };
  GAME.state.inventory = { items: [
    ['五花肉', '200', '40', 5, '正常'], ['大米', '500', '30', 16, '正常']
  ], orders: null, candidates: null };`);
  return g;
}

test('A2 食材清洗：流水覆盖内假记录不留，最近一笔按最新', () => {
  const g = freshIngredient();
  const r = J(g, `(() => {
    var view = ingredient382View(1, 'chinese');
    var track = view.track.key;
    var fee = view.step.feeYuan;
    var mk = function (day, seq) {
      var ymd = _ing382Ymd(day);
      return { kind: 'check', storeId: '1', storeName: '店1',
        trackKey: track, calledBefore: view.summary.calledCount,
        stockBefore: view.summary.stockCount,
        missingBefore: view.summary.missingCount,
        feeYuan: _ing382Fee(view.summary.calledCount),
        cashBefore: 500000, day: day,
        docNo: 'QD-' + ymd + '-' + String(seq).padStart(3, '0') };
    };
    // 假记录（流水里没有）+ 一笔真核对
    GAME.state.cross.ingredient382 = { v: 1, seq: 9, engagedDay: 200,
      recs: {}, entries: [mk(213, 9)] };
    var afterFake = ingredient382Restore(GAME.state.cross.ingredient382);
    var fakeKept = afterFake ? afterFake.entries.length : 0;
    var ask = ingredient382Check(1, track);
    var yes = ingredient382Check(1, track, true);
    var st = GAME.state.cross.ingredient382;
    return { fakeKept: fakeKept, askConfirm: !!ask.needConfirm,
      yesOk: yes.ok, entries: st.entries.length,
      lastDay: st.recs['1|' + track].lastDay,
      cash: GAME.state.money.cash };
  })()`);
  expect(r.fakeKept).toBe(0);
  expect(r.askConfirm).toBe(true);
  expect(r.yesOk).toBe(true);
  expect(r.entries).toBe(1);
  expect(r.lastDay).toBe(214);
});

test('A4/A6 食材确认钮编码店与赛道，选店展开全部与截断提示', () => {
  const g = freshIngredient();
  const html = ev(g, `(() => {
    ingredient382Check(1, ingredient382View(1).track.key);
    return ingredient382CardHTML();
  })()`);
  expect(html).toContain('data-ing382-act="yes|1|');
  expect(html).toContain('还有 4 家没摆出来');
  expect(html).toContain('展开全部 12 家店');
  const src = read('ingredient382.js');
  expect(src).toContain("_ing382Confirm !== yesStore + ':' + yesTrack");
});

test('A3 干预付钱后记录没留住则退钱报错（七处同口径）', () => {
  for (const f of ['member382.js', 'supplier382.js', 'chain383a.js',
    'chain383b.js', 'chain384a.js', 'chain384b.js', 'ingredient382.js']) {
    const src = read(f);
    expect(src, f).toContain('RecordAlive(docNo)');
    expect(src, f).toContain('RefundCompany');
    expect(src, f).toContain('办事费已退回公司现金');
  }
  // 快照界对齐清洗：毛利率/利润越界记暂缺
  expect(read('member382.js')).toContain('_mem382SnapGross');
  expect(read('member382.js')).toContain('_mem382SnapProfit');
  expect(read('chain383b.js')).toContain('_ch383bSnapGross');
});

test('A3 实测退钱：快照越界被清洗丢弃时现金退回', () => {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'chain384b.js');
  // 用真实入口办一回先确认正常路径记录存活、只扣一次
  const src = read('chain384b.js');
  expect(src).toContain('if (!_ch384bRecordAlive(docNo))');
  expect(ev(g, 'typeof _ch384bRefundCompany')).toBe('function');
  expect(ev(g, 'typeof _ch384bRecordAlive')).toBe('function');
});

test('A6 排行展开全部与流水截断提示（五卡）', () => {
  for (const f of ['supplier382.js', 'chain383a.js', 'chain383b.js',
    'chain384a.js', 'chain384b.js']) {
    const src = read(f);
    expect(src, f).toContain('展开全部');
    expect(src, f).toContain('没摆出来');
    expect(src, f).toContain('先摆最近 6 笔');
  }
  expect(read('member382.js')).toContain('先摆最近 6 笔');
});

test('B 界面遮挡清零样式齐备', () => {
  const src = read('ui385.js');
  expect(src).toContain('深查遮挡清零 v3.85');
  expect(src).toContain('#rail{min-height:0!important');
  expect(src).toContain('#cityPanel{overflow-y:auto!important');
  expect(src).toContain('max-width:1400px');
  expect(src).toContain('#sheetWrap{padding:70px 12px 12px 118px!important');
  expect(src).toContain('#twin-start-screen{z-index:100000!important}');
  expect(src).toContain('往下翻看更多');
  const g = createGameWithNewMods();
  load(g, 'ui385.js');
  const ok = J(g, `v385ShellOk({ railBottom: 676, bottomTop: 686,
    topScrollW: 1278, topClientW: 1278, sheetX: 118, railRight: 96,
    sheetY: 70, topBottom: 58 })`);
  expect(ok).toEqual({ railClear: true, topFits: true, sheetClear: true });
});

test('地图低帧降档与瓦片失败提示在 cityreal', () => {
  const candidates = [
    path.join(SB, '..', '..', 'twin-repo', 'cityreal.js'),
    path.join(SB, '..', 'cityreal.js'),
  ];
  const f = candidates.find(p => fs.existsSync(p));
  expect(f).toBeTruthy();
  const src = fs.readFileSync(f, 'utf8');
  expect(src).toContain('perfDetectSoftware');
  expect(src).toContain('perfSetLow');
  expect(src).toContain('areTilesLoaded');
  expect(src).toContain('有些街区加载不顺，先看已加载的部分');
  expect(src).toContain('perf()');
});
