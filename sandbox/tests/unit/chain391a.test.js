/* twin v3.91 · 道路施工封路怎么传到账上（chain391a.js）：
 * 围挡封路从哪来→进店客人被挡→约少来客少卖→骑手绕
 * 行→传到门店与集团账→现金摆哪头→客人/施工围挡/骑
 * 手/店长/总部运营关系，只读现账；亲手办绕行配送排
 * 班或门口迎客引导（两步确认、只走公司现金 misc 科
 * 目一处出口挂店编号留单号凭证、同店隔三十天、拒绝
 * 零副作用、只记台账快照不改工程进度、未受影响店不
 * 动）；一个月回看对照。只看不落键、读档清洗防假记
 * 录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。城市更新大工程第 180
 * 天开工、围挡立满、第 289 天收尾还剩 76 天，广州牵
 * 连重（客人约少 7.8%）、北京轻（约少 3.6%），深圳
 * 上海不在波及城市；天河店日营收 ¥8,600、昨日 240
 * 单，一天约少来 20.3 位客人、约少卖 ¥728，绕行排
 * 班 ¥1,800、迎客引导 ¥1,200；北京1店约少卖 ¥179；
 * 路上施工封路 1 处；深圳店门口通畅；广州旧店没开
 * 门；无账店围挡封路但日营收暂缺。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain391a.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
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
  ];
  GAME.state.worldEvents = { seq: 1, history: [], lastTickDay: 214,
    cooldowns: {}, ledger: [], active: [
    { id: 'wev-city-1', kind: 'annualCity', title: '城市更新大工程开工',
      detail: '老街区改造、道路拓宽一起上，围挡立到店门口。',
      startDay: 180, warnEndDay: 191, fermentEndDay: 199, endDay: 289,
      severity: 2, trafficBase: 0.94, intensity: 1, dailyYuan: 900,
      cities: [ { city: '广州', weight: 1.3, share: 0.5 },
        { city: '北京', weight: 0.6, share: 0.3 } ],
      choice: null }
  ] };
  GAME.state.delivery = {
    orders: [
      { id: 'D1', storeId: 1, state: 'delivering' },
      { id: 'D2', storeId: 1, state: 'picked' },
      { id: 'D3', storeId: 1, state: 'signed' },
      { id: 'D4', storeId: 2, state: 'cooking' }
    ],
    ledger: [
      { id: 'D8', day: 213, storeId: 1, anomaly: 'timeout',
        compensation: 10, state: 'signed' },
      { id: 'D9', day: 212, storeId: 1, anomaly: 'timeout',
        compensation: 10, state: 'signed' },
      { id: 'D10', day: 200, storeId: 1, anomaly: 'timeout',
        compensation: 50, state: 'signed' }
    ]
  };
  var SIM = { queue: [
    { id: 'q1', day: 214, kind: 'road', label: '天河路施工封路' },
    { id: 'q2', day: 214, kind: 'check', label: '例行巡查' }
  ] };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  worldEvents: GAME.state.worldEvents || null,
  delivery: GAME.state.delivery || null,
  queue: (typeof SIM !== 'undefined' && SIM) ? SIM.queue : null,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain391a)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：围挡客人少卖骑手集团账现金关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain391aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.storeCount).toBe(6);
  expect(v.group.severeCount).toBe(2); // 天河店、无账店（广州牵连重）
  expect(v.group.pressedCount).toBe(1); // 北京1店
  expect(v.group.estLostTotal).toBe(907);
  expect(v.group.lostGuestsTotal).toBe(25.9);
  expect(v.group.queueCount).toBe(1);
  expect(v.group.event.remainDays).toBe(76);
  expect(v.rows[0].name).toBe('行无疆·天河店');
  const v1 = J(g, 'chain391aView(1)');
  expect(v1.sel).toMatchObject({ id: '1', phase: 'severe',
    phaseName: '围挡封路', guestFactor: 0.922, lostPct: 7.8,
    remainDays: 76, queueCount: 1, dailyOrders: 240,
    lostGuestsDay: 20.3, estLostRevYuan: 728,
    activeDeliv: 2, timeout7: 2, comp7Yuan: 20, mgr: '陈店长' });
  expect(v1.chain.map(s => s.key)).toEqual(
    ['road', 'guests', 'lost', 'delivery', 'money', 'opportunity', 'people']);
  const chainText = v1.chain.map(s => s.text).join('');
  expect(chainText).toContain('客人');
  expect(chainText).toContain('施工围挡');
  expect(chainText).toContain('骑手');
  expect(chainText).toContain('店长');
  expect(chainText).toContain('总部运营');
  expect(chainText).toContain('估算');
  expect(chainText).toContain('不重复算');
  expect(chainText).toContain('路上约慢两成');
  expect(v1.steps.detour).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 600, totalYuan: 1800 });
  expect(v1.steps.guide).toMatchObject(
    { can: true, baseYuan: 800, subYuan: 400, totalYuan: 1200 });
  const v2 = J(g, 'chain391aView(2)');
  expect(v2.sel).toMatchObject({ phase: 'pressed', lostPct: 3.6,
    lostGuestsDay: 5.6, estLostRevYuan: 179 });
  expect(v2.steps.guide.totalYuan).toBe(1000);
  /* 门口通畅、没开门、日营收暂缺明说，不编 */
  const calm = J(g, 'chain391aView(3)');
  expect(calm.sel.phase).toBe('calm');
  expect(calm.sel.lostPct).toBe(0);
  expect(calm.steps.guide.can).toBe(false);
  const closed = J(g, 'chain391aView(4)');
  expect(closed.sel.phase).toBe('closed');
  expect(closed.chain[0].value).toBe('没开门');
  const noRev = J(g, 'chain391aView(6)');
  expect(noRev.sel.phase).toBe('severe');
  expect(noRev.sel.dailyRevYuan).toBeNull();
  expect(noRev.sel.estLostRevYuan).toBeNull();
  expect(noRev.steps.detour.can).toBe(false);
  /* 只看卡也不落键、不动任何现账 */
  const html = ev(g, 'chain391aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch391a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain391aHelp(1, 'guide')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1200);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain391aHelp(1, 'guide', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('YK-20261203-001');
  expect(r.totalYuan).toBe(1200);
  expect(r.lostPctBefore).toBe(7.8);
  expect(r.remainDaysBefore).toBe(76);
  expect(r.estLostRevBefore).toBe(728);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1200);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-120000);
  expect(hit.bizRef).toEqual({ type: 'chain391a', id: 1 });
  expect(hit.memo).toContain('门口迎客引导');
  /* 只记干预：门店、施工、配送现账一分一毫不动 */
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, 'GAME.state.worldEvents')).toEqual(before.worldEvents);
  expect(J(g, 'GAME.state.delivery')).toEqual(before.delivery);
  /* 同店冷却：另一件也办不了，钱不动 */
  const again = J(g, `chain391aHelp(1, 'detour', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1200);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 隔三十天可办下一回，走统一动作入口 */
  adv(g, 30);
  const r2 = J(g, `chain391aAct('detour', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('RX-20270102-002');
  expect(r2.totalYuan).toBe(1800);
});

test('拒绝零副作用：门口通畅、没开门、暂缺、假店、假种类、现金不够、施工账不在场、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain391aHelp(3, 'guide', true)`,
    `chain391aHelp(4, 'detour', true)`,
    `chain391aHelp(5, 'guide', true)`,
    `chain391aHelp(6, 'detour', true)`,
    `chain391aHelp(999, 'guide', true)`,
    `chain391aHelp(1, 'night', true)`,
    `chain391aAct('nope', 1, true)`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain391aHelp(1, 'guide', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
  /* 施工账不在场且路上没封路：暂缺明说，干预婉拒零副作用 */
  const g2 = fresh();
  ev(g2, 'delete GAME.state.worldEvents; SIM.queue = [];');
  const v2 = J(g2, 'chain391aView(1)');
  expect(v2.sel.phase).toBe('missing');
  expect(v2.sel.lostPct).toBeNull();
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g2, `chain391aHelp(1, 'guide', true)`).ok).toBe(false);
  expect(hasKey(g2)).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  /* 只有路上封路、没有大工程账：绕路少客，客人约少暂缺不编，仍可办 */
  const g3 = fresh();
  ev(g3, 'delete GAME.state.worldEvents;');
  const v3 = J(g3, 'chain391aView(1)');
  expect(v3.sel.phase).toBe('pressed');
  expect(v3.sel.lostPct).toBeNull();
  expect(v3.sel.estLostRevYuan).toBeNull();
  const r3 = J(g3, `chain391aHelp(1, 'detour', true)`);
  expect(r3.ok).toBe(true);
  expect(r3.lostPctBefore).toBeNull();
  expect(r3.totalYuan).toBe(1800);
  /* 大额核对没确认：一分钱不动、不落键 */
  const g4 = fresh();
  ev(g4, `var governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gated = J(g4, `chain391aHelp(1, 'guide', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(hasKey(g4)).toBe(false);
  expect(ev(g4, 'GAME.state.money.cash')).toBe(500000);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain391aHelp(1, 'guide', true)`);
  let v = J(g, 'chain391aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 1200 });
  adv(g, 30);
  /* 一个月后围挡拆了、路上通了、营收变了 */
  ev(g, `GAME.state.worldEvents.active = [];
    SIM.queue = [];
    GAME.state.stores.list[0].lastDay =
      { revenue: 9800, orders: 270, netProfit: 2100 };`);
  v = J(g, 'chain391aView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].phaseBefore).toBe('severe');
  expect(v.history[0].phaseNow).toBe('calm');
  expect(v.history[0].lostPctBefore).toBe(7.8);
  expect(v.history[0].lostPctNow).toBe(0);
  expect(v.history[0].remainDaysBefore).toBe(76);
  expect(v.history[0].remainDaysNow).toBeNull();
  expect(v.history[0].dailyRevNow).toBe(9800);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 1200 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain391aHelp(1, 'guide', true)`);
  const saved = J(g, 'GAME.state.cross.chain391a');
  const base = { storeId: '1', storeName: '行无疆·天河店',
    phaseBefore: 'severe', guestFactorBefore: 0.922, lostPctBefore: 7.8,
    trafficBaseBefore: 0.94, phaseFactorBefore: 1, cityWeightBefore: 1.3,
    queueCountBefore: 1, remainDaysBefore: 76,
    eventStartDayBefore: 180, eventEndDayBefore: 289,
    eventTitleBefore: '城市更新大工程开工', severityBefore: 2,
    dailyOrdersBefore: 240, lostGuestsDayBefore: 20.3,
    estLostRevBefore: 728, dailyRevBefore: 8600,
    storeRatingBefore: 4.3, healthBefore: 82,
    basisYuan: 8600, day: 214, basis: '假' };
  saved.entries.push(
    /* 无流水凭证的近记录，想堵北京店 */
    { kind: 'guide', storeId: '2', storeName: '行无疆·北京1店',
      phaseBefore: 'pressed', guestFactorBefore: 0.964, lostPctBefore: 3.6,
      trafficBaseBefore: 0.94, phaseFactorBefore: 1, cityWeightBefore: 0.6,
      queueCountBefore: 1, remainDaysBefore: 76,
      eventStartDayBefore: 180, eventEndDayBefore: 289,
      eventTitleBefore: '城市更新大工程开工', severityBefore: 2,
      dailyOrdersBefore: 150, lostGuestsDayBefore: 5.6,
      estLostRevBefore: 179, dailyRevBefore: 4800,
      storeRatingBefore: 4.6, healthBefore: 90,
      basisYuan: 4800, baseYuan: 800, subYuan: 200, totalYuan: 1000,
      day: 214, docNo: 'YK-20261203-777', basis: '假' },
    { ...base, kind: 'detour', baseYuan: 1200, subYuan: 600,
      totalYuan: 9999, docNo: 'RX-20261203-778' },
    { ...base, kind: 'detour', baseYuan: 1200, subYuan: 600,
      totalYuan: 1800, day: 999, docNo: 'RX-20261203-001' },
    { ...base, kind: 'guide', phaseBefore: 'calm',
      baseYuan: 800, subYuan: 400, totalYuan: 1200,
      docNo: 'YK-20261203-779' },
    { ...base, kind: 'guide', guestFactorBefore: 1, lostPctBefore: 0,
      cityWeightBefore: 0, lostGuestsDayBefore: 0, estLostRevBefore: 0,
      baseYuan: 800, subYuan: 400, totalYuan: 1200,
      docNo: 'YK-20261203-780' },
    { ...base, kind: 'guide', estLostRevBefore: 9999,
      baseYuan: 800, subYuan: 400, totalYuan: 1200,
      docNo: 'YK-20261203-781' },
    { ...base, kind: 'guide', remainDaysBefore: 10,
      baseYuan: 800, subYuan: 400, totalYuan: 1200,
      docNo: 'YK-20261203-782' },
    { ...base, kind: 'guide', storeId: '__proto__',
      baseYuan: 800, subYuan: 400, totalYuan: 1200,
      docNo: 'YK-20261203-783' },
  );
  saved.stores = { 2: { storeId: '2', lastDay: 214, count: 9 } };
  ev(g, `chain391aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain391aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('YK-20261203-001');
  const r = J(g, `chain391aHelp(2, 'guide', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1000);
  ev(g, 'chain391aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain391aView(1)').history).toHaveLength(0);
});

test('卡片按钮与挂载：选店、先问、确认、再想想都走得通，按钮不小于44px', () => {
  const g = fresh();
  ev(g, `
  var _btns = [];
  function mkBtn(act) {
    var b = { _act: act, _fn: null,
      getAttribute: function () { return this._act; },
      addEventListener: function (evName, fn) { this._fn = fn; } };
    _btns.push(b); return b;
  }
  var _root = { innerHTML: '',
    querySelectorAll: function () { return _btns; } };
  chain391aBind(_root, function () {});
  `);
  /* 选店按钮 */
  ev(g, `_btns = [mkBtn('sel|2')]; chain391aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(J(g, 'chain391aView()').selId).toBe('2');
  /* 先问一句再确认真办 */
  ev(g, `_btns = [mkBtn('ask|guide|1')]; chain391aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(ev(g, 'chain391aCardHTML()')).toContain('就这样办');
  ev(g, `_btns = [mkBtn('yes|guide|1')]; chain391aBind(_root, function () {});
    _btns[0]._fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1200);
  /* 挂载到总部容器 */
  ev(g, `
  var _box = { innerHTML: '', querySelectorAll: function () { return []; } };
  var document = { createElement: function () {
    return { className: '', style: {}, innerHTML: '',
      querySelector: function () { return _box; } };
  } };
  var _el = { children: [], appendChild: function (c) { this.children.push(c); } };
  var _mounted = chain391aMount(_el);`);
  expect(ev(g, '_mounted')).toBe(true);
  expect(ev(g, '_el.children.length')).toBe(1);
  expect(ev(g, '_box.innerHTML')).toContain('min-height:44px');
  expect(ev(g, '_box.innerHTML')).toContain('道路施工封路');
});
