/* twin v3.40 B组 · 并购整合与商誉（ma-integrate-ops.js）：
 * 整合台账读现有账（举牌持股到两成/控股的同业、收购已
 * 交割的交易），每桩人员/供应链/品牌/系统四项进度由持
 * 股与日子确定性派生，账缺明说暂缺，没有标的明说暂无
 * 摆明门槛；亲手推进真扣整合费、冷却、拒绝零副作用；
 * 商誉由收购溢价派生只读摆明，年度减值测试亲手发起真
 * 扣审计费，基本面走弱计提减值只调账面不产生现金、基
 * 本面好不减值；整合过半协同只摆预估区间不进营收账；
 * 股价涨不给集团加现金；mainteg340 懒种子只看不落键、
 * maIntegRestore 强制覆盖清洗坏数据。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
const SYM = '002512.SZ'; // 城配快运：市值最小一档，举牌走得完
function fresh(cashAmt = 10000000000) {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'sector-index-ops.js');
  load(g, 'sector-invest-ops.js');
  load(g, 'takeover-ops.js');
  load(g, 'ma-integrate-ops.js');
  ev(g, `capState();
    GAME.state.money.cash = ${cashAmt};`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  mi: (GAME.state.cross && GAME.state.cross.mainteg340) || null,
  tk: (GAME.state.cross && GAME.state.cross.takeover336) || null })`);
const view = g => J(g, 'maIntegView()');
const deal = (g, key) => view(g).deals.find(d => d.key === key);
/* 大宗增持四笔各 5 个百分点走到 20%（每笔冷却三天），
 * 第四笔落在第 223 天，整合从那天起算。 */
function to20(g, sym = SYM) {
  let day = 214;
  for (let i = 0; i < 4; i++) {
    setDay(g, day);
    expect(J(g, `takeoverBlockBuy("${sym}", 5)`).ok).toBe(true);
    day += 3;
  }
  setDay(g, 223);
  return deal(g, 'tk:' + sym);
}
function fakeAcquire(g, over = {}) {
  const d = Object.assign({
    id: 'ACQD9', stage: '已交割', targetName: '老街粉面（2 家店）',
    priceC: 300000000, refRangeC: [200000000, 240000000],
    closedDay: 200, outcome: '留牌经营',
    brandSnapshot: { name: '老街粉面', trueRevC: 5000000000, trueEbitdaC: 500000000 },
  }, over);
  put(g, 'fakeAcq340', { deals: [d], holdings: [{ dealId: d.id, integStartDay: 200, integEndDay: 290, mode: 'keep' }] });
  ev(g, 'GAME.state.acquire = fakeAcq340;');
  return d;
}

test('开局零变化无标的明说：暂无并购标的、门槛摆明、只看不落键', () => {
  const g = fresh(265700); // 开局现金原样
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.deals).toEqual([]);
  expect(v.dealCount).toBe(0);
  expect(v.goodwillNet).toBe(0);
  expect(v.synergyAppliedToLedger).toBe(false);
  expect(v.thresholdTxt).toContain('20%');
  expect(v.thresholdTxt).toContain('收购已经交割');
  expect(J(g, 'maIntegSummary()').dealCount).toBe(0);
  expect(J(g, 'maIntegKpis()').length).toBe(4);
  expect(J(g, 'maIntegKpis()')[0][1]).toContain('暂无');
  const html = ev(g, 'maIntegCardHTML()');
  expect(html).toContain('并购整合');
  expect(html).toContain('暂无并购标的');
  expect(html).toContain('不造假标的');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(before); // 看卡读数不落任何键、不动钱
  expect(ev(g, 'GAME.state.cross.mainteg340')).toBeUndefined();
  expect(ev(g, 'GAME.state.acquire')).toBeFalsy(); // 只看不把收购域种子落下
});

test('持股没到两成不进台账：举牌 5% 还只是举牌，不冒充并购整合', () => {
  const g = fresh();
  expect(J(g, `takeoverBlockBuy("${SYM}", 5)`).ok).toBe(true);
  expect(view(g).deals).toEqual([]);
  const r = J(g, `maIntegPush("tk:${SYM}", "people")`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('none');
  expect(ev(g, 'GAME.state.cross.mainteg340')).toBeUndefined();
});

test('举牌到两成进台账：四项进度按日子定死、商誉按溢价那一截派生', () => {
  const g = fresh();
  const d0 = to20(g);
  expect(d0).toBeTruthy();
  expect(d0.sourceTxt).toBe('举牌持股');
  expect(d0.stakePct).toBeGreaterThanOrEqual(20);
  expect(d0.controlled).toBe(false);
  expect(d0.dims.map(x => x.name)).toEqual(['人员', '供应链', '品牌', '系统']);
  expect(d0.dims.map(x => x.pct)).toEqual([0, 0, 0, 0]); // 刚到两成那天
  expect(d0.startTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  // 商誉 = 买入成本 × 溢价/(100+溢价)，只读派生
  expect(d0.goodwillGross).toBe(Math.round(d0.cost * d0.premiumPct / (100 + d0.premiumPct)));
  expect(d0.goodwillNet).toBe(d0.goodwillGross);
  expect(d0.goodwillTxt).toContain('溢价');
  // 过 90 天：系统 90/150=60% 但没控股上限四成，人员 90/180=50% 同样压到四成
  setDay(g, 223 + 90);
  const d1 = deal(g, 'tk:' + SYM);
  expect(d1.dims.map(x => x.pct)).toEqual([40, 37, 30, 40]);
  expect(d1.overallPct).toBe(37);
  expect(d1.synergy).toBeNull(); // 还没过半不摆协同
  const again = deal(g, 'tk:' + SYM);
  expect(again.dims).toEqual(d1.dims); // 确定性，重复看一模一样
  expect(ev(g, 'GAME.state.cross.mainteg340')).toBeUndefined(); // 只看不落键
});

test('亲手推进整合：真扣整合费、那一项真涨、冷却内拒绝零副作用', () => {
  const g = fresh();
  to20(g);
  const q = J(g, `maIntegQuotePush("tk:${SYM}", "people")`);
  expect(q.ok).toBe(true);
  expect(q.can).toBe(true);
  expect(q.fee).toBeGreaterThan(0);
  expect(q.pctBefore).toBe(0);
  expect(q.pctAfter).toBe(8);
  expect(snap(g).mi).toBeNull(); // 报价只看不落键
  const cash0 = cash(g);
  const r = J(g, `maIntegPush("tk:${SYM}", "people")`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q.fee); // 真扣集团现金，分毫不差
  expect(r.pctAfter).toBe(8);
  expect(r.msg).toContain('▲涨到 8%');
  expect(deal(g, 'tk:' + SYM).dims[0].pct).toBe(8);
  expect(view(g).stats.pushes).toBe(1);
  // 冷却十四天内再推进：拒绝零副作用
  const after = snap(g);
  const again = J(g, `maIntegPush("tk:${SYM}", "supply")`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(again.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(after);
  setDay(g, 223 + 13);
  expect(J(g, `maIntegPush("tk:${SYM}", "supply")`).reason).toBe('cooldown');
  setDay(g, 223 + 14); // 冷却满十四天
  expect(J(g, `maIntegPush("tk:${SYM}", "supply")`).ok).toBe(true);
});

test('推进校验：项目不对/没这桩/现金不够/大事门没过都不动钱不落键', () => {
  const g = fresh();
  to20(g);
  const before = snap(g);
  for (const [code, reason] of [
    [`maIntegPush("tk:${SYM}", "财务")`, 'dim'],
    [`maIntegPush("tk:999999.SH", "people")`, 'none'],
    [`maIntegPush("__proto__", "people")`, 'none'],
    [`maIntegPush(null, "people")`, 'none'],
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe(reason);
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mainteg340')).toBeUndefined();
  // 现金不够
  ev(g, 'GAME.state.money.cash = 1000;');
  const poor = J(g, `maIntegPush("tk:${SYM}", "people")`);
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('cash');
  expect(cash(g)).toBe(1000);
  expect(ev(g, 'GAME.state.cross.mainteg340')).toBeUndefined();
  // 大事门被拦，老板亲手确认后才办
  const g2 = fresh();
  to20(g2);
  ev(g2, `governanceMajorExecuteGate = function (kind, amount, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, `maIntegPush("tk:${SYM}", "people")`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  expect(J(g2, `maIntegPush("tk:${SYM}", "people", { founderConfirmed: true })`).ok).toBe(true);
});

test('减值判定走弱计提：真扣审计费、商誉账面调低、现金不再扣一遍', () => {
  const g = fresh(30000000000);
  const d0 = to20(g, '000901.SZ'); // 南城地产：增速 0%，基本面走弱
  expect(d0.growthPct).toBe(0);
  const q = J(g, 'maIntegQuoteTest("tk:000901.SZ")');
  expect(q.can).toBe(true);
  expect(q.weak).toBe(true);
  expect(q.ratePct).toBe(25); // 10 + (3-0)×5
  expect(q.impairEst).toBe(Math.round(q.goodwillNetBefore * 0.25));
  expect(snap(g).mi).toBeNull(); // 报价只看不落键
  const cash0 = cash(g);
  const r = J(g, 'maIntegImpairTest("tk:000901.SZ")');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q.fee); // 只扣审计费，减值不产生也不扣现金
  expect(r.impair).toBe(q.impairEst);
  expect(r.goodwillNetAfter).toBe(q.goodwillNetBefore - q.impairEst);
  expect(r.msg).toContain('▼');
  expect(r.msg).toContain('只记账面、不产生一分现金');
  const d1 = deal(g, 'tk:000901.SZ');
  expect(d1.impairAccum).toBe(q.impairEst);
  expect(d1.goodwillNet).toBe(r.goodwillNetAfter);
  expect(view(g).impairAccum).toBe(q.impairEst);
  // 一年内再测：拒绝零副作用
  const after = snap(g);
  const again = J(g, 'maIntegImpairTest("tk:000901.SZ")');
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(after);
  setDay(g, 223 + 365); // 下一年可再测，账面再调低一截
  const r2 = J(g, 'maIntegImpairTest("tk:000901.SZ")');
  expect(r2.ok).toBe(true);
  expect(r2.impair).toBeGreaterThan(0);
  expect(r2.goodwillNetAfter).toBeLessThan(r.goodwillNetAfter);
});

test('减值判定基本面好不减值：审计费照付、商誉账面原样', () => {
  const g = fresh(30000000000);
  const d0 = to20(g, '603901.SH'); // 粤陈记：增速 10%、利润率约 11%
  expect(d0.growthPct).toBe(10);
  const q = J(g, 'maIntegQuoteTest("tk:603901.SH")');
  expect(q.can).toBe(true);
  expect(q.weak).toBe(false);
  expect(q.impairEst).toBe(0);
  const cash0 = cash(g);
  const r = J(g, 'maIntegImpairTest("tk:603901.SH")');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q.fee);
  expect(r.impair).toBe(0);
  expect(r.goodwillNetAfter).toBe(r.goodwillNetBefore);
  expect(r.msg).toContain('不用减值');
  expect(deal(g, 'tk:603901.SH').impairAccum).toBe(0);
  expect(deal(g, 'tk:603901.SH').tests).toBe(1);
});

test('收购交割进台账：商誉按成交价高出参考价那一截、过半摆协同预估不进账', () => {
  const g = fresh(500000);
  fakeAcquire(g);
  const d0 = deal(g, 'acq:ACQD9');
  expect(d0).toBeTruthy();
  expect(d0.sourceTxt).toBe('收购交割');
  expect(d0.stakePct).toBe(100);
  expect(d0.controlled).toBe(true);
  expect(d0.cost).toBe(3000000);
  expect(d0.goodwillGross).toBe(800000); // 300 万 − 参考价中间值 220 万
  expect(d0.growthPct).toBeNull(); // 增速账缺明说暂缺
  expect(d0.marginPct).toBe(10);
  // 交割后 200 天：人员满、供应链 83、品牌 66、系统满，整体过半
  setDay(g, 400);
  const d1 = deal(g, 'acq:ACQD9');
  expect(d1.dims.map(x => x.pct)).toEqual([100, 83, 66, 100]);
  expect(d1.overallPct).toBeGreaterThanOrEqual(50);
  expect(d1.synergy).not.toBeNull();
  expect(d1.synergy.lowAnnual).toBeLessThan(d1.synergy.highAnnual);
  expect(d1.synergy.appliedToLedger).toBe(false);
  expect(d1.synergy.txt).toContain('还没进集团账');
  const cash0 = cash(g);
  ev(g, 'maIntegCardHTML(); maIntegView(); maIntegSummary();');
  expect(cash(g)).toBe(cash0); // 预估不产生现金
  expect(ev(g, 'GAME.state.cross.mainteg340')).toBeUndefined();
  // 已并完的项目再推进被拦
  const done = J(g, 'maIntegPush("acq:ACQD9", "people")');
  expect(done.ok).toBe(false);
  expect(done.reason).toBe('done');
  // 没并完的照常亲手推进
  const r = J(g, 'maIntegPush("acq:ACQD9", "brand")');
  expect(r.ok).toBe(true);
  expect(r.pctBefore).toBe(66);
  expect(r.pctAfter).toBe(74);
});

test('账缺明说暂缺不编：参考价缺商誉暂缺测不了、起算日子缺只计亲手推进', () => {
  const g = fresh(500000);
  fakeAcquire(g, { refRangeC: null, closedDay: 0 });
  ev(g, 'GAME.state.acquire.holdings = [];');
  const d0 = deal(g, 'acq:ACQD9');
  expect(d0.goodwillGross).toBeNull();
  expect(d0.goodwillNet).toBeNull();
  expect(d0.goodwillTxt).toContain('暂缺');
  expect(d0.startDay).toBeNull();
  expect(d0.progressTxt).toContain('暂缺');
  expect(d0.dims.map(x => x.naturalPct)).toEqual([null, null, null, null]);
  expect(view(g).goodwillUnknownCount).toBe(1);
  const before = snap(g);
  const t = J(g, 'maIntegImpairTest("acq:ACQD9")');
  expect(t.ok).toBe(false);
  expect(t.reason).toBe('unknown');
  expect(snap(g)).toEqual(before); // 测不了不扣审计费、不落键
  // 亲手推进照常，那一截真涨
  const r = J(g, 'maIntegPush("acq:ACQD9", "system")');
  expect(r.ok).toBe(true);
  expect(deal(g, 'acq:ACQD9').dims[3].pct).toBe(8);
  const html = ev(g, 'maIntegCardHTML()');
  expect(html).toContain('暂缺');
});

test('股价涨不给集团加现金：持股市值与商誉账面各走各的、看卡一分不动', () => {
  const g = fresh();
  to20(g);
  const cash0 = cash(g);
  const gw0 = deal(g, 'tk:' + SYM).goodwillNet;
  setDay(g, 600);
  const d1 = deal(g, 'tk:' + SYM);
  expect(d1.goodwillNet).toBe(gw0); // 商誉不跟股价涨
  ev(g, `maIntegCardHTML(); maIntegQuotePush("tk:${SYM}", "brand");
    maIntegQuoteTest("tk:${SYM}"); maIntegSummary(); maIntegKpis();`);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.cross.mainteg340')).toBeUndefined();
});

test('坏档清洗与读档强制覆盖：天文数收回界内、旧档删残留、防串档', () => {
  const g = fresh();
  to20(g);
  expect(J(g, `maIntegPush("tk:${SYM}", "people")`).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.mainteg340');
  ev(g, `maIntegRestore(JSON.parse('{"v":9,"__proto__":{"polluted":1},' +
    '"deals":{"tk:${SYM}":{"boost":{"people":1e9,"supply":-5,"财务":50},' +
    '"lastPushDay":99999,"impairAccum":1e15,"lastTestDay":99999,"tests":1e9},' +
    '"tk:999999.SH":{"boost":{"people":50}},' +
    '"acq:ACQD9":{"boost":{"brand":30},"impairAccum":1000},' +
    '"__proto__":{"boost":{"people":50}},"乱键":{"boost":{"people":50}}},' +
    '"stats":{"pushes":1e9,"impairTotal":1e15},"log":"坏","evil":1}'));`);
  const st = J(g, 'GAME.state.cross.mainteg340');
  expect(st.v).toBe(1);
  expect(st.deals['tk:' + SYM].boost.people).toBeLessThanOrEqual(100);
  expect(st.deals['tk:' + SYM].boost.supply).toBe(0);
  expect(st.deals['tk:' + SYM].boost['财务']).toBeUndefined();
  expect(st.deals['tk:' + SYM].lastPushDay).toBeLessThanOrEqual(223);
  expect(st.deals['tk:' + SYM].impairAccum).toBeLessThanOrEqual(2000000000000);
  expect(st.deals['acq:ACQD9'].boost.brand).toBe(30); // 合法编号留着
  expect(st.deals['乱键']).toBeUndefined();
  expect(st.evil).toBeUndefined();
  expect(st.log).toEqual([]);
  expect(ev(g, '({}).polluted')).toBeUndefined(); // 原型没被污染
  // 商誉净额不被坏档减成负数
  expect(deal(g, 'tk:' + SYM).goodwillNet).toBeGreaterThanOrEqual(0);
  // 旧档没有这一格：残留删掉
  ev(g, 'maIntegRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.mainteg340')).toBeUndefined();
  expect(view(g).engaged).toBe(false);
  ev(g, 'maIntegRestore("坏档");');
  expect(ev(g, 'GAME.state.cross.mainteg340')).toBeUndefined();
  expect(ev(g, 'maIntegRestore()')).toBeNull();
  // 正常存档读回：推进记录还在
  put(g, 'savedMi340', saved);
  ev(g, 'maIntegRestore(savedMi340);');
  expect(deal(g, 'tk:' + SYM).dims[0].boost).toBe(8);
  expect(view(g).engaged).toBe(true);
});

/* 假卡面：按钮按选择器摆好，点按走真正的绑定逻辑 */
function fakeEl(attrs) {
  return {
    attrs, innerHTML: '', listeners: {},
    getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
    addEventListener(evName, fn) { this.listeners[evName] = fn; },
    click() { if (this.listeners.click) this.listeners.click(); },
  };
}

test('卡面真办事：点推进真扣钱真涨、点减值测试真扣审计费', () => {
  const g = fresh(30000000000);
  to20(g, '000901.SZ');
  const html = ev(g, 'maIntegCardHTML()');
  expect(html).toContain('data-ma-push="tk:000901.SZ|people"');
  expect(html).toContain('data-ma-test="tk:000901.SZ"');
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(5);
  const pushBtn = fakeEl({ 'data-ma-push': 'tk:000901.SZ|people' });
  const testBtn = fakeEl({ 'data-ma-test': 'tk:000901.SZ' });
  const root = { querySelectorAll(sel) {
    return sel === '[data-ma-push]' ? [pushBtn] : sel === '[data-ma-test]' ? [testBtn] : [];
  } };
  let redraws = 0;
  put(g, 'fakeRoot340', root);
  put(g, 'fakeRedraw340', () => { redraws++; });
  ev(g, 'maIntegBind(fakeRoot340, fakeRedraw340)');
  const cash0 = cash(g);
  const pq = J(g, 'maIntegQuotePush("tk:000901.SZ", "people")');
  pushBtn.click();
  expect(cash(g)).toBe(cash0 - pq.fee);
  expect(deal(g, 'tk:000901.SZ').dims[0].pct).toBe(8);
  expect(redraws).toBe(1);
  const tq = J(g, 'maIntegQuoteTest("tk:000901.SZ")');
  testBtn.click();
  expect(cash(g)).toBe(cash0 - pq.fee - tq.fee);
  expect(deal(g, 'tk:000901.SZ').impairAccum).toBe(tq.impairEst);
  expect(redraws).toBe(2);
});

test('文案只写游戏世界的事：四项与商誉齐全、按钮够大、日期写年月日、涨跌带形', () => {
  const g = fresh(30000000000);
  to20(g, '000901.SZ');
  expect(J(g, 'maIntegImpairTest("tk:000901.SZ")').ok).toBe(true);
  const html = ev(g, 'maIntegCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '漏斗', 'AI', 'ROI', '信号函数', '出口', '双计', '懒种子']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['并购整合', '整合台账', '人员', '供应链', '品牌', '系统',
    '商誉', '减值', '审计费', '协同', '还没进集团账', '不会给集团加一分现金',
    '持股', '举牌持股']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('▲');
  expect(html).toContain('▼');
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});
