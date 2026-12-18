/* twin v2.54 · D 组遗留收尾：收单逐日营收历史、托管日志筛选、成就墙扩容。
 * 收单：日界记各店营收（封顶 90 天），手续费按逐日历史逐日结，
 * 漏结补结、不重复扣、未签恒不扣，旧日子无记录标暂无不编数。
 * 日志：新条目带 kind/kinds，旧条目按文字认类，筛选不进存档、
 * 只读不落键不动现金。成就：新增九个读真实状态守卫判定，读不到
 * 不解锁，解锁进企业档案不重复、无奖金，旧档已解锁不丢失。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameWithNewMods } from './newmods-harness.js';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

function bankGame() {
  const g = createGameWithNewMods();
  load(g, 'geobase.js');
  return g;
}
function setRevenue(g, yuan) {
  ev(g, `GAME.state.stores.list.forEach((s, i) => s.revenue = i === 0 ? ${yuan} : 0)`);
}

test('收单零变化：没签约日界不记营收、不扣费，开局现金不动', () => {
  const g = bankGame();
  setRevenue(g, 100000);
  ev(g, 'GAME.state.time.day = 217; bankDailyTick()');
  expect(cash(g)).toBe(12665700);
  expect(J(g, 'bankAcquireView()').signed).toBe(false);
  expect(J(g, 'bankAcquireView()').revHistory).toEqual([]);
  expect(J(g, 'bankRecordStoreRevenue(217)').skipped).toBe(true);
  expect(J(g, 'bankAcquireSettle(217)').skipped).toBe(true);
  expect(cash(g)).toBe(12665700);
});

test('逐日营收历史：日界逐日记录各店营收，同日不重复记、不改已记的', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')");
  setRevenue(g, 100000);
  ev(g, 'GAME.state.time.day = 215; bankDailyTick()');
  setRevenue(g, 50000);
  ev(g, 'GAME.state.time.day = 216; bankDailyTick()');
  const hist = J(g, 'bankAcquireView()').revHistory;
  expect(hist.map(r => [r.day, r.revenue])).toEqual([[215, 100000], [216, 50000]]);
  expect(hist[0].stores.length).toBeGreaterThan(0);
  expect(hist[0].stores[0].revenue).toBe(100000);
  // 同一天再记不覆盖
  setRevenue(g, 999999);
  expect(J(g, 'bankRecordStoreRevenue(216)').already).toBe(true);
  expect(J(g, 'bankAcquireView()').revHistory[1].revenue).toBe(50000);
  // 手续费按各自那天的营收：10 万→305，5 万→153（扫码3万×0.3%+刷卡1.25万×0.5%=90+63）
  expect(cash(g)).toBe(12665700 - 305 - 153);
});

test('逐日结算不重复：同日再结、倒退日子都不再扣', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')");
  setRevenue(g, 100000);
  ev(g, 'GAME.state.time.day = 215; bankDailyTick()');
  expect(cash(g)).toBe(12665700 - 305);
  expect(J(g, 'bankAcquireSettle(215)').skipped).toBe(true);
  expect(J(g, 'bankAcquireSettle(214)').skipped).toBe(true);
  ev(g, 'bankDailyTick()');
  expect(cash(g)).toBe(12665700 - 305);
  expect(J(g, 'bankAcquireView()').totalFee).toBe(305);
});

test('漏结补结：记了营收没结算的日子逐日补结，各按那天的营收', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')"); // 第 214 天签，lastSettle=214
  setRevenue(g, 100000);
  ev(g, 'bankRecordStoreRevenue(215)');
  setRevenue(g, 200000);
  ev(g, 'bankRecordStoreRevenue(216)');
  expect(cash(g)).toBe(12665700); // 只记没结，还没扣
  const r = J(g, 'bankAcquireSettle(216)');
  // 215: 305；216: 扫码12万×0.3%+刷卡5万×0.5%=360+250=610
  expect(r.settledDays).toBe(2);
  expect(r.fee).toBe(305 + 610);
  expect(r.missingDays).toEqual([]);
  expect(cash(g)).toBe(12665700 - 915);
  expect(J(g, 'bankAcquireSettle(216)').skipped).toBe(true);
  expect(cash(g)).toBe(12665700 - 915);
});

test('旧日子无营收记录：标暂无、不收手续费、不拿今天的数顶替', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')");
  // 215、216 没记营收（旧档/签约前），直接结到 217：前两天暂无，
  // 217 当天记下再结
  setRevenue(g, 100000);
  const r = J(g, 'bankAcquireSettle(217)');
  expect(r.missingDays).toEqual([215, 216]);
  expect(r.fee).toBe(305);
  expect(cash(g)).toBe(12665700 - 305);
  const hist = J(g, 'bankStateData().acquire.history');
  expect(hist[0].revenue).toBeNull();
  expect(hist[0].missing).toBe(true);
  expect(hist[0].note).toContain('暂无');
  expect(hist[0].fee).toBe(0);
  // 界面如实标暂无（结到无记录的日子后看上次结算）
  const g2 = bankGame();
  J(g2, "bankSignAcquire('icbc')");
  ev(g2, 'bankStateData().acquire.lastSettleDay = 213');
  const r2 = J(g2, 'bankAcquireSettle(214)'); // 签约当天不记营收、不收费
  expect(r2.fee).toBe(0);
  expect(J(g2, 'bankAcquireView()').revHistory.length).toBe(0);
});

test('逐日营收历史封顶 90 天，旧档残缺条目自愈防串档', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')");
  setRevenue(g, 10000);
  ev(g, 'for (var d = 215; d <= 320; d++) bankRecordStoreRevenue(d)');
  const hist = J(g, 'bankAcquireView()').revHistory;
  expect(hist.length).toBe(90);
  expect(hist[0].day).toBe(231);
  expect(hist[hist.length - 1].day).toBe(320);
  // 残缺/重复/乱序条目读档自愈：剔坏的、同日留一条、排序
  ev(g, `bankStateData().acquire.revHistory = [
    { day: 220, revenue: 5000 }, { day: 219, revenue: 4000 },
    { day: 220, revenue: 9999 }, { day: 'x', revenue: 1 },
    { day: 221, revenue: -5 }, null, { revenue: 100 }];`);
  const healed = J(g, 'bankAcquireView()').revHistory;
  expect(healed.map(r => [r.day, r.revenue])).toEqual([[219, 4000], [220, 5000]]);
  // 旧档只有 acquireBankId：营收历史从空开始，不回填
  const g2 = bankGame();
  ev(g2, "bankStateData().acquire = null; bankStateData().acquireBankId = 'icbc'");
  expect(J(g2, 'bankAcquireView()').revHistory).toEqual([]);
  expect(cash(g2)).toBe(12665700);
});

test('换行改签：旧约漏结日子先按旧行结清，营收历史随新约带走', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')");
  setRevenue(g, 100000);
  ev(g, 'bankRecordStoreRevenue(215)'); // 记了没结
  J(g, "bankOpenAccount('gzrcb', 'general')");
  ev(g, 'GAME.state.time.day = 215');
  J(g, "bankSignAcquire('gzrcb')");
  expect(cash(g)).toBe(12665700 - 305); // 215 按工行费率结清
  const view = J(g, 'bankAcquireView()');
  expect(view.bankId).toBe('gzrcb');
  expect(view.revHistory.map(r => r.day)).toEqual([215]);
  ev(g, 'GAME.state.time.day = 216; bankDailyTick()');
  expect(cash(g)).toBe(12665700 - 305 - 246); // 216 按农商行费率
});

/* ---------------- 托管日志筛选 ---------------- */
function paceGame(cashYuan = 100000) {
  const g = createGame();
  load(g, 'pace.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', health: 82 },
      { id: 2, name: '行无疆·广州2店', health: 45 }];`);
  return g;
}

test('日志分类：新条目带 kind/kinds，日常条目费用与各范围都找得到', () => {
  const g = paceGame();
  const d0 = ev(g, 'GAME.state.time.day');
  ev(g, 'paceStartDelegate()');
  ev(g, `paceV252Tick(${d0 + 1})`);
  const log = J(g, 'GAME.state.pace.log');
  const daily = log[log.length - 1];
  expect(daily.kind).toBe('fee');
  expect(daily.kinds).toEqual(expect.arrayContaining(['fee', 'restock', 'patrol', 'promo']));
  expect(J(g, "paceLogFiltered('patrol')").length).toBe(1);
  expect(J(g, "paceLogFiltered('fee')").length).toBe(1);
  expect(J(g, "paceLogFiltered('all')").length).toBe(log.length);
  expect(J(g, "paceLogFiltered('other')").length).toBe(1); // 接手代管那条
});

test('旧条目兼容：没有 kind 的按文字认类，认不出归其他，不改旧条目', () => {
  const g = paceGame();
  ev(g, `GAME.state.pace = { difficulty: 'standard', speed: 'normal',
    delegate: { on: false, scopes: { restock: true, patrol: true, promo: true } },
    log: [
      { id: 'a', day: 210, text: '向供应商订了 50 斤牛肉，货款 ¥1,000。', cost: 1000 },
      { id: 'b', day: 211, text: '巡了 8 家店，都还稳当。', cost: 0 },
      { id: 'c', day: 212, text: '排上了促销，预算 ¥5,000 已付清。', cost: 5000 },
      { id: 'd', day: 213, text: '账上现金不够付区域经理的代管费，代管自动停了。', cost: 0 },
      { id: 'e', day: 214, text: '老板把代管关了。', cost: 0 },
      { id: 'f', day: 214, text: '区域经理代管一天（服务费 ¥800）：巡了 8 家店。', cost: 800 }
    ], lastDay: 214, lastTickDay: 214, seq: 6 };`);
  expect(J(g, "paceLogFiltered('restock')").map(e => e.id)).toEqual(['a']);
  expect(J(g, "paceLogFiltered('patrol')").map(e => e.id)).toEqual(['b', 'f']);
  expect(J(g, "paceLogFiltered('promo')").map(e => e.id)).toEqual(['c']);
  expect(J(g, "paceLogFiltered('fee')").map(e => e.id)).toEqual(['d', 'f']);
  expect(J(g, "paceLogFiltered('other')").map(e => e.id)).toEqual(['e']);
  // 筛选只读：旧条目不被补写 kind，现金不动
  expect(ev(g, "GAME.state.pace.log.every(e => !('kind' in e))")).toBe(true);
  expect(cash(g)).toBe(100000);
});

test('筛选状态不进存档、不落键：没动过 pace 也能点筛选，界面按类显示', () => {
  const g = paceGame();
  expect(J(g, "paceSetLogFilter('patrol')").ok).toBe(true);
  expect(ev(g, 'GAME.state.pace')).toBeUndefined(); // 不落键
  expect(ev(g, 'paceLogFilter()')).toBe('patrol');
  expect(J(g, "paceSetLogFilter('乱写')").ok).toBe(false);
  expect(ev(g, 'paceLogFilter()')).toBe('patrol');
  const d0 = ev(g, 'GAME.state.time.day');
  ev(g, 'paceStartDelegate()');
  ev(g, `paceV252Tick(${d0 + 1})`);
  const html = ev(g, 'paceHTML()');
  expect(html).toContain('只看哪一类');
  expect(html).toContain('补货（1）');
  expect(html).toContain('巡店（1）');
  expect(html).toContain('巡了 2 家店');
  // 筛到没有记录的类如实明说
  ev(g, "paceSetLogFilter('other')");
  expect(ev(g, 'paceHTML()')).toContain('区域经理接手代管');
  expect(cash(g)).toBe(100000 - 800); // 筛选本身不动现金
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', 'LLM', 'GOAP']) {
    expect(html).not.toContain(banned);
  }
});

/* ---------------- 成就墙扩容 ---------------- */
function guideGame(storeCount = 8, revenue = 6000) {
  const g = createGame();
  load(g, 'history/history.js');
  load(g, 'guide.js');
  ev(g, `GAME.state.stores.list = Array.from({ length: ${storeCount} }, (_, i) => ({
    id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', health: 80,
    revenue: ${revenue}, rating: 4.5, staff: 12 }));
  GAME.state.stores.total = ${storeCount};
  GAME.state.money.cash = 1000000;`);
  return g;
}
const unlockedIds = g => J(g, 'guideOverview()').achievements.filter(a => a.unlocked).map(a => a.id);

test('成就墙扩容：共 21 个，开局新成就一个不误发、现金零变化', () => {
  const g = guideGame();
  const ov = J(g, 'guideOverview()');
  expect(ov.achievements.length).toBe(21);
  ev(g, 'guideV253Tick(215)');
  const ids = unlockedIds(g);
  for (const id of ['stores-200', 'rev-10m', 'cities-10', 'region-hq', 'overseas-first',
    'bill-first', 'guarantee-first', 'trust-first', 'acquire-sign']) {
    expect(ids).not.toContain(id);
  }
  expect(cash(g)).toBe(1000000);
});

test('新成就读真实状态解锁：二百家店/破千万/十座城/信托/收单签约', () => {
  const g = guideGame(200, 2000); // 200 店，日营收 40 万折月 1200 万
  ev(g, `GAME.state.stores.list.forEach((s, i) => s.city = '城' + (i % 10));
    GAME.state.founderLife = { legacy: { trust: { balanceC: 50000000, setupDay: 214 } } };
    GAME.state.bank = { acquire: { bankId: 'icbc' }, ledger: [] };`);
  ev(g, 'guideV253Tick(215)');
  const ids = unlockedIds(g);
  for (const id of ['stores-200', 'rev-10m', 'cities-10', 'trust-first', 'acquire-sign']) {
    expect(ids).toContain(id);
  }
  // 无奖金：大目标可能发奖，成就本身不动现金——单看成就档案金额为空
  const arch = J(g, 'GAME.state.guide.archive');
  expect(arch.filter(e => e.title.startsWith('达成成就：')).every(e => e.amountYuan == null)).toBe(true);
  // 不重复：再 tick 一天，企业档案里每条成就只记一次
  ev(g, 'guideV253Tick(216)');
  const titles = J(g, '(GAME.state.history.decisions || []).map(d => d.title)');
  expect(titles.filter(t => t === '达成成就：二百家店').length).toBe(1);
  expect(titles.filter(t => t === '达成成就：家族信托设立').length).toBe(1);
});

test('区域总部/海外/票据/担保：有真实记录才解锁，空壳不算', () => {
  const g = guideGame();
  ev(g, `GAME.state.regionHqs = [];
    GAME.state.overseas = {};
    GAME.state.bank = { bills: [], guarantees: [], ledger: [{ day: 214, kind: '存款', text: '聊了聊票据和担保' }] };`);
  ev(g, 'guideV253Tick(215)');
  let ids = unlockedIds(g);
  for (const id of ['region-hq', 'overseas-first', 'bill-first', 'guarantee-first']) {
    expect(ids).not.toContain(id); // 空名单/正文提一句都不算
  }
  ev(g, `GAME.state.regionHqs = [{ id: 'rh1', name: '华南区域总部', setupDay: 216 }];
    GAME.state.kitchen = { supply: { global: { warehouses: [
      { id: 'w1', name: '悉尼海外仓', kind: '海外仓', state: '在租' }] } } };
    GAME.state.bank.bills = [{ id: 'b1', amount: 100000 }];
    GAME.state.bank.ledger.push({ day: 216, kind: '担保', text: '担保首单办成' });`);
  ev(g, 'guideV253Tick(216)');
  ids = unlockedIds(g);
  for (const id of ['region-hq', 'overseas-first', 'bill-first', 'guarantee-first']) {
    expect(ids).toContain(id);
  }
  expect(cash(g)).toBe(1000000); // 成就无奖金
});

test('旧档兼容：已解锁成就（含新成就）读档不丢失，坏记录剔掉', () => {
  const g = guideGame();
  ev(g, `GAME.state.guide = { startedDay: 214, chainStarted: true, baselinePending: false,
    skipped: false, doneSteps: [], chainRewardPaid: false, stagesPaid: {}, stagesBaseline: {},
    achievements: { 'first-store': { day: 214, date: '2026年12月3日' },
      'trust-first': { day: 214, date: '2026年12月3日' },
      '不存在的成就': { day: 214 }, 'stores-10': '坏记录' },
    archive: [], lastDay: 214, seq: 0, log: [] };`);
  expect(ev(g, 'guideRestore()')).toBe(true);
  const ids = unlockedIds(g);
  expect(ids).toContain('first-store');
  expect(ids).toContain('trust-first');
  expect(Object.keys(J(g, 'GAME.state.guide.achievements')).sort())
    .toEqual(['first-store', 'trust-first']);
  // 界面成就墙显示新成就与计数
  const html = ev(g, 'guideHTML()');
  expect(html).toContain('成就墙（已解锁 2 / 21）');
  expect(html).toContain('区域总部设立');
  expect(html).toContain('家族信托设立');
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', 'LLM', 'GOAP']) {
    expect(html).not.toContain(banned);
  }
});
