/* twin v3.88 · 夜市人流怎么传到账上（chain388a.js）：
 * 今晚什么天夜市多少人→夜里占全天多少→今晚约多卖
 * 少卖多少→座位夜班接不接得住→传到门店与集团账→
 * 现金摆哪头→店长/夜班伙计/夜市摊主街坊/总部运营
 * 关系，只读现账；亲手办夜市口迎客或夜班备货守摊
 * （两步确认、只走公司现金 misc 科目一处出口挂店编
 * 号留单号凭证、同店隔三十天、拒绝零副作用、只记台
 * 账快照不改天气人流营收、未受影响店不动）；一个月
 * 回看对照。只看不落键、读档清洗防假记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。广州天河店今晚高温、
 * 夜市人流约平常百分之110、夜里约占全天百分之20、
 * 日营收 ¥8,600，今晚约多卖 ¥172，夜市口迎客 ¥1,900、
 * 夜班备货守摊 ¥2,800；北京1店寒潮、人流百分之62、
 * 夜里占比百分之15、日营收 ¥4,800，约少卖 ¥274；
 * 深圳店晴、人流照常不花这笔钱；广州旧店没开门；上
 * 海店夜里占比暂缺；无账店日营收暂缺。天气读数顺手
 * 往天气账里塞东西，只看卡须原样放回。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain388a.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.eco = {};
  var WXMAP = { '广州': 'heat', '北京': 'cold', '深圳': 'sun', '上海': 'rain' };
  var WXNAME = { heat: '高温', cold: '寒潮', sun: '晴', rain: '雨' };
  var WXPED = { heat: 1.1, cold: 0.62, sun: 1, rain: 0.82 };
  var DynCity = {
    wxCityKey: function (city) { return WXMAP[city] ? city : null; },
    wxOfDay: function (day, opts) {
      GAME.state.eco.dyn242 = { seenCity: opts.city };
      var w = WXMAP[opts.city];
      return { weather: w, name: WXNAME[w], temp: w === 'heat' ? 33 : 2 };
    },
    wxOpsFactors: function (weather) { return { nightPed: WXPED[weather] }; }
  };
  var SHARE = { 1: 0.20, 2: 0.15, 3: 0.12, 6: 0.20 };
  var popFlowOf = function (store, day) {
    if (SHARE[store.id] == null) return null;
    return { dayName: '工作日', rough: false,
      periods: [{ id: 'night', share: SHARE[store.id] }] };
  };
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', seats: 72,
      rating: 4.6, health: 90, revenue: 5000,
      lastDay: { revenue: 4800, orders: 150, netProfit: 500 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      kind: '快餐', mgr: '李店长', status: '营业中', seats: 48,
      rating: 4.5, health: 88, revenue: 6200,
      lastDay: { revenue: 6000, orders: 180, netProfit: 900 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      kind: '正餐', mgr: '赵店长', status: '装修中', seats: 56,
      rating: 4.2, health: 80, revenue: 0,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 } },
    { id: 5, name: '行无疆·上海店', city: '上海', zone: '静安寺',
      kind: '正餐', mgr: '刘店长', status: '营业中', seats: 60,
      rating: 4.4, health: 85, revenue: 5200,
      lastDay: { revenue: 5000, orders: 160, netProfit: 700 } },
    { id: 6, name: '行无疆·无账店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '周店长', status: '营业中', seats: 50,
      rating: 0, health: 75, revenue: 0,
      lastDay: { revenue: 0, orders: 0 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  eco: GAME.state.eco, cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain388a)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：天气人流占比多卖少卖座位集团账现金关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain388aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.busyCount).toBe(2); // 天河店、无账店
  expect(v.group.quietCount).toBe(1); // 北京1店
  expect(v.group.nightDeltaTotal).toBe(172 - 274);
  expect(v.rows[0].name).toBe('行无疆·北京1店'); // 少卖更要紧排最前
  const v1 = J(g, 'chain388aView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'busy',
    phaseName: '夜里人多', weather: 'heat', weatherName: '高温',
    nightPedPct: 110, nightSharePct: 20, dailyRevYuan: 8600,
    nightDeltaYuan: 172, nightOrders: 53, rating: 4.3, mgr: '陈店长' });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['weather', 'share', 'delta', 'seats', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('夜班伙计');
  expect(chainText).toContain('夜市摊主');
  expect(chainText).toContain('街坊');
  expect(chainText).toContain('总部运营');
  expect(chainText).toContain('估算');
  expect(chainText).toContain('不重复算');
  expect(v1.steps.stall).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 700, totalYuan: 1900 });
  expect(v1.steps.late).toMatchObject(
    { can: true, baseYuan: 1800, subYuan: 1000, totalYuan: 2800 });
  /* 人少：寒潮夜里冷清，少卖照占比与人流折算 */
  const quiet = J(g, 'chain388aView(2)');
  expect(quiet.sel).toMatchObject({ phase: 'quiet', weather: 'cold',
    nightPedPct: 62, nightSharePct: 15, nightDeltaYuan: -274 });
  expect(quiet.steps.stall.totalYuan).toBe(1600);
  /* 照常、没开门、占比与日营收暂缺明说，不编 */
  const calm = J(g, 'chain388aView(3)');
  expect(calm.sel.phase).toBe('calm');
  expect(calm.sel.nightDeltaYuan).toBe(0);
  expect(calm.steps.stall.can).toBe(false);
  const closed = J(g, 'chain388aView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const noShare = J(g, 'chain388aView(5)');
  expect(noShare.sel.phase).toBe('missing');
  expect(noShare.sel.nightSharePct).toBeNull();
  expect(noShare.missing.join('')).toContain('暂缺');
  expect(noShare.steps.late.can).toBe(false);
  const noRev = J(g, 'chain388aView(6)');
  expect(noRev.sel.dailyRevYuan).toBeNull();
  expect(noRev.sel.nightDeltaYuan).toBeNull();
  expect(noRev.steps.stall.can).toBe(false);
  /* 只看卡也不落键、不动任何现账（天气账读数原样放回） */
  const html = ev(g, 'chain388aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch388a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain388aHelp(1, 'stall')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1900);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain388aHelp(1, 'stall', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('YS-20261203-001');
  expect(r.totalYuan).toBe(1900);
  expect(r.nightPedPctBefore).toBe(110);
  expect(r.nightDeltaBefore).toBe(172);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1900);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-190000);
  expect(hit.bizRef).toEqual({ type: 'chain388a', id: 1 });
  expect(hit.memo).toContain('夜市口迎客');
  /* 只记干预：门店现账一分一毫不动，未选店不动 */
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  /* 同店冷却：另一件也办不了，钱不动 */
  const again = J(g, `chain388aHelp(1, 'late', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1900);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 隔三十天可办下一回，走统一动作入口 */
  adv(g, 30);
  const r2 = J(g, `chain388aAct('late', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('YS-20270102-002');
  expect(r2.totalYuan).toBe(2800);
  const hit2 = J(g, 'GAME.state.money.journal')
    .find(e => String(e.memo || '').includes(r2.docNo));
  expect(hit2.amountC).toBe(-280000);
});

test('拒绝零副作用：照常、没开门、暂缺、假店、假种类、现金不够、天气人流账不在场', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain388aHelp(3, 'stall', true)`,   // 夜里照常，白花钱
    `chain388aHelp(4, 'late', true)`,    // 没开门
    `chain388aHelp(5, 'stall', true)`,   // 夜里占比暂缺
    `chain388aHelp(6, 'late', true)`,    // 日营收暂缺
    `chain388aHelp(999, 'stall', true)`, // 假店
    `chain388aHelp(1, 'night', true)`,   // 假种类
    `chain388aAct('nope', 1, true)`,
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain388aHelp(1, 'stall', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
  /* 天气与门口人流账不在场：暂缺明说，干预婉拒零副作用 */
  const g2 = fresh();
  ev(g2, 'DynCity = undefined; popFlowOf = undefined;');
  const v2 = J(g2, 'chain388aView(1)');
  expect(v2.sel.phase).toBe('missing');
  expect(v2.sel.weather).toBeNull();
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g2, `chain388aHelp(1, 'stall', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain388aHelp(1, 'stall', true)`);
  let v = J(g, 'chain388aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 1900 });
  adv(g, 30);
  /* 一个月后这座城下雨、店里营收评分变了，回看照实摆 */
  ev(g, `WXMAP['广州'] = 'rain';
    var s = GAME.state.stores.list[0];
    s.rating = 4.7; s.health = 94;
    s.lastDay = { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain388aView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('busy');
  expect(v.history[0].phaseNow).toBe('quiet');
  expect(v.history[0].nightPedPctBefore).toBe(110);
  expect(v.history[0].nightPedPctNow).toBe(82);
  expect(v.history[0].dailyRevBefore).toBe(8600);
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].ratingNow).toBe(4.7);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 1900 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain388aHelp(1, 'stall', true)`);
  const saved = J(g, 'GAME.state.cross.chain388a');
  /* 塞假记录：无流水凭证的近记录（想堵北京店）、花费对
   * 不上、日子在往后重复单号、照常天气还花钱、人流与
   * 天气对不上、多卖少卖对不上、原型键店编号 */
  saved.entries.push(
    { kind: 'stall', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'quiet', weatherBefore: 'cold',
      nightPedPctBefore: 62, nightSharePctBefore: 15,
      dailyRevBefore: 4800, nightDeltaBefore: -274,
      ratingBefore: 4.6, healthBefore: 90, seatsBefore: 72,
      basisYuan: 4800, baseYuan: 1200, subYuan: 400, totalYuan: 1600,
      day: 214, docNo: 'ZX-20261203-777', basis: '假' },
    { kind: 'late', storeId: '1', storeName: '行无疆·天河店',
      phaseBefore: 'busy', weatherBefore: 'heat',
      nightPedPctBefore: 110, nightSharePctBefore: 20,
      dailyRevBefore: 8600, nightDeltaBefore: 172,
      ratingBefore: 4.3, healthBefore: 82, seatsBefore: 64,
      basisYuan: 8600, baseYuan: 1800, subYuan: 1000, totalYuan: 9999,
      day: 214, docNo: 'ZX-20261203-778', basis: '假花费' },
    { kind: 'late', storeId: '1', storeName: '行无疆·天河店',
      phaseBefore: 'busy', weatherBefore: 'heat',
      nightPedPctBefore: 110, nightSharePctBefore: 20,
      dailyRevBefore: 8600, nightDeltaBefore: 172,
      ratingBefore: 4.3, healthBefore: 82, seatsBefore: 64,
      basisYuan: 8600, baseYuan: 1800, subYuan: 1000, totalYuan: 2800,
      day: 999, docNo: 'ZX-20261203-001', basis: '假日子重复单号' },
    { kind: 'stall', storeId: '3', storeName: '行无疆·深圳店',
      phaseBefore: 'busy', weatherBefore: 'sun',
      nightPedPctBefore: 100, nightSharePctBefore: 12,
      dailyRevBefore: 6000, nightDeltaBefore: 0,
      ratingBefore: 4.5, healthBefore: 88, seatsBefore: 48,
      basisYuan: 6000, baseYuan: 1200, subYuan: 500, totalYuan: 1700,
      day: 214, docNo: 'ZX-20261203-779', basis: '照常还花钱' },
    { kind: 'stall', storeId: '1', storeName: '行无疆·天河店',
      phaseBefore: 'busy', weatherBefore: 'rain',
      nightPedPctBefore: 110, nightSharePctBefore: 20,
      dailyRevBefore: 8600, nightDeltaBefore: 172,
      ratingBefore: 4.3, healthBefore: 82, seatsBefore: 64,
      basisYuan: 8600, baseYuan: 1200, subYuan: 700, totalYuan: 1900,
      day: 214, docNo: 'ZX-20261203-780', basis: '人流与天气对不上' },
    { kind: 'stall', storeId: '1', storeName: '行无疆·天河店',
      phaseBefore: 'busy', weatherBefore: 'heat',
      nightPedPctBefore: 110, nightSharePctBefore: 20,
      dailyRevBefore: 8600, nightDeltaBefore: 9999,
      ratingBefore: 4.3, healthBefore: 82, seatsBefore: 64,
      basisYuan: 8600, baseYuan: 1200, subYuan: 700, totalYuan: 1900,
      day: 214, docNo: 'ZX-20261203-781', basis: '多卖对不上' },
    { kind: 'stall', storeId: '__proto__', storeName: '假店',
      phaseBefore: 'busy', weatherBefore: 'heat',
      nightPedPctBefore: 110, nightSharePctBefore: 20,
      dailyRevBefore: 8600, nightDeltaBefore: 172,
      ratingBefore: 4.3, healthBefore: 82, seatsBefore: 64,
      basisYuan: 8600, baseYuan: 1200, subYuan: 700, totalYuan: 1900,
      day: 214, docNo: 'ZX-20261203-782', basis: '假' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain388aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain388aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('YS-20261203-001');
  /* 假冷却不算数：北京店照样能办 */
  const r = J(g, `chain388aHelp(2, 'stall', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1600);
  /* 旧档传 undefined 清残留，不串档 */
  ev(g, 'chain388aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain388aView(1)').history).toHaveLength(0);
});
