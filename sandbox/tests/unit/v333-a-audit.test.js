/* twin v3.33 深查 A 组（v3.30–v3.32 新系统）回归：原型键类型、
 * 归属冒充、台账上限挤出未结清记录、序号撞号、坏档聚合超桶、
 * 既有招客天文数、换档多送天数、高管状态锁死与换人继承、
 * 高管卡大额门无重试、三表天文资产与债务跨表不一致、零资产
 * 发债、现金流量表原型科目崩溃、付息快进守卫截断、到期利息
 * 双记、健康文案与打折口径不一致、厨房并发误拦与无大额门、
 * 同业成本上限被费用突破、证券负余额被抹除、读档串档、
 * 区域同名任命双计与名册城市坏数据、漏斗无店编常态。
 * 每条对应 v333-findings-a.md 一组发现，修复前应红。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const STORES = `GAME.state.money.cash = 5000000;
  GAME.state.stores.list = [
    { id: 1, name: '广州1店', city: '广州', zone: '天河', kind: '粤菜', status: '营业中', seats: 80, staff: 14, revenue: 9000, area: 200 },
    { id: 2, name: '上海1店', city: '上海', zone: '陆家嘴', kind: '西餐', status: '营业中', seats: 60, staff: 12, revenue: 9000, area: 200 }];
  GAME.state.stores.total = 2;`;
function fresh(files, setup) {
  const g = createGame();
  files.forEach(f => load(g, f));
  ev(g, setup || STORES);
  return g;
}

test('营销原型键：constructor 不是活动类型也不是渠道，漏斗纯算不崩不 NaN', () => {
  const g = fresh(['marketing-ledger-ops.js', 'mkt-funnel-ops.js']);
  expect(J(g, `mktLedgerCreateCampaign({ type: 'constructor', channel: 'offline', budget: 5000 })`).ok).toBe(false);
  expect(J(g, `mktLedgerCreateCampaign({ type: '促销', channel: 'constructor', budget: 5000 })`).ok).toBe(false);
  expect(ev(g, 'GAME.state.cross.mktledger330')).toBeUndefined();
  const f = J(g, `mktFunnelCalc({ type: 'constructor', channel: 'constructor', spend: 10000 })`);
  for (const s of f.stages) expect(Number.isFinite(s.count)).toBe(true);
});

test('营销归属不冒充：促销活动自报联名归属也压不过团购', () => {
  const g = fresh(['marketing-ledger-ops.js']);
  ev(g, `mktLedgerSetPool(1000000); mktLedgerAllocateChannel('offline', 500000);`);
  const c = J(g, `mktLedgerCreateCampaign({ name: '假联名', type: '促销', channel: 'offline',
    budget: 10000, claim: '联名', traffic: 0.12 })`).campaign;
  ev(g, `mktLedgerApproveCampaign('${c.id}'); mktLedgerScheduleCampaign('${c.id}', {});
    mktLedgerTick(); groupbuyTrafficBonus = function () { return 0.08; };`);
  expect(J(g, 'mktLedgerWinnerOf(1)').claim).toBe('促销');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0); /* 团购先认，促销不重复算 */
});

test('营销台账上限不挤出未结清：已审批活动与已批准额度不被新立项/新申请顶掉', () => {
  const g = fresh(['marketing-ledger-ops.js']);
  ev(g, `mktLedgerSetPool(300000); mktLedgerAllocateChannel('offline', 120000);`);
  const a = J(g, `mktLedgerCreateCampaign({ name: '已审批', type: '促销', channel: 'offline', budget: 100000 })`).campaign;
  ev(g, `mktLedgerApproveCampaign('${a.id}')`);
  for (let i = 0; i < 120; i++) {
    ev(g, `mktLedgerCreateCampaign({ name: '填充${i}', type: '促销', channel: 'offline', budget: 1000 })`);
  }
  expect(ev(g, `mktLedgerView().campaigns.some(c => c.id === '${a.id}')`)).toBe(true);
  expect(J(g, 'mktLedgerView().channels').find(x => x.channel === 'offline').reserved).toBe(100000);

  const g2 = fresh(['marketing-ledger-ops.js']);
  ev(g2, `mktLedgerSetPool(1000000); mktLedgerAllocateChannel('offline', 500000);
    var rq = mktLedgerStoreRequest({ storeId: 1, channel: 'offline', amount: 400000 }).request;
    mktLedgerDecideStoreRequest(rq.id);`);
  for (let i = 0; i < 120; i++) {
    ev(g2, `mktLedgerStoreRequest({ storeId: 1, channel: 'offline', amount: 1000 })`);
  }
  expect(J(g2, 'mktLedgerView().channels').find(x => x.channel === 'offline').grantHeld).toBe(400000);
});

test('公司债台账上限不挤出在存债单', () => {
  const g = fresh(['fin3-ops.js'], STORES + 'GAME.state.money.cash = 100000000; GAME.state.money.loan = 40000000;');
  const bonds = Array.from({ length: 40 }, (_, i) => ({
    id: 'b' + i, principal: 1000000, balance: 1000000, couponRate: 0.04,
    issueDay: 214, years: 5, dueDay: 2039, nextCouponDay: 579, status: 'active',
  }));
  ev(g, `fin3Restore(${JSON.stringify({ seq: 40, anchorRatio: 0.1, cooldownUntil: { bond: 0 }, bonds, log: [] })})`);
  J(g, 'fin3IssueBond({ amount: 2000000, years: 3 })');
  expect(ev(g, `GAME.state.cross.fin331.bonds.some(b => b.id === 'b0')`)).toBe(true);
});

test('营销序号撞号：坏档 seq 归零时新活动不与旧活动同号消失', () => {
  const g = fresh(['marketing-ledger-ops.js']);
  ev(g, `GAME.state.cross.mktledger330 = { seq: 0, pool: 300000, buckets: { offline: 120000 },
    requests: [], campaigns: [{ id: 'mkl1', name: '旧活动', type: '促销', channel: 'offline',
      budget: 10000, status: '立项', startDay: 214, days: 7 }], log: [] };`);
  const c = J(g, `mktLedgerCreateCampaign({ name: '新活动', type: '促销', channel: 'offline', budget: 10000 })`).campaign;
  expect(c.id).not.toBe('mkl1');
  expect(J(g, 'mktLedgerView().campaigns.length')).toBe(2);
});

test('营销坏档聚合占用不超桶：十场执行活动占五百万、桶只有十万时结算被拦', () => {
  const g = fresh(['marketing-ledger-ops.js']);
  const camps = Array.from({ length: 10 }, (_, i) => ({
    id: 'mkl' + i, name: '坏' + i, type: '促销', channel: 'offline', budget: 500000,
    traffic: 0.12, startDay: 214, days: 7, status: '执行',
  }));
  ev(g, `GAME.state.cross.mktledger330 = ${JSON.stringify({
    seq: 99, pool: 100000, buckets: { offline: 100000 }, requests: [], campaigns: camps, log: [],
  })};`);
  const ch = J(g, 'mktLedgerView().channels').find(x => x.channel === 'offline');
  expect(ch.free).toBeGreaterThanOrEqual(0);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(J(g, `mktLedgerSettleCampaign('mkl0', { media: 500000 })`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('营销既有招客天文数不毒来客：团购返回 Infinity 或 10 时差额有界', () => {
  const g = fresh(['marketing-ledger-ops.js']);
  ev(g, `mktLedgerSetPool(1000000); mktLedgerAllocateChannel('offline', 500000);
    var c = mktLedgerCreateCampaign({ type: '会员', channel: 'offline', budget: 10000 }).campaign;
    mktLedgerApproveCampaign(c.id); mktLedgerScheduleCampaign(c.id, {}); mktLedgerTick();
    groupbuyTrafficBonus = function () { return Infinity; };`);
  const b1 = ev(g, 'mktLedgerTrafficBonus(1)');
  expect(Number.isFinite(b1)).toBe(true);
  expect(b1).toBeGreaterThanOrEqual(-0.35);
  ev(g, 'groupbuyTrafficBonus = function () { return 10; };');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBeGreaterThanOrEqual(-0.35);
});

test('结伴与人流换档不多送天数：新档只管自己那一轮', () => {
  const g = fresh(['pop-social-ops.js']);
  const r1 = J(g, `popSocialPushDo(1, 'friends')`);
  expect(r1.untilDay).toBe(234); /* 214 起管 21 天 */
  setDay(g, 229);
  const r2 = J(g, `popSocialPushDo(1, 'couple')`);
  expect(r2.ok).toBe(true);
  expect(r2.untilDay).toBe(229 + 20); /* 情侣套餐从换档日管 21 天，不是 27 天 */

  const g2 = fresh(['pop-flow-ops.js']);
  const f1 = J(g2, `popFlowOpenDo(1, 'morning')`);
  expect(f1.untilDay).toBe(227); /* 214 起管 14 天 */
  setDay(g2, 224);
  const f2 = J(g2, `popFlowOpenDo(1, 'night')`);
  expect(f2.ok).toBe(true);
  expect(f2.untilDay).toBe(224 + 13); /* 夜宵引流从换档日管 14 天，不是 18 天 */
});

test('高管休假不永久锁死：没有回岗入口的状态清洗后不该永远办不了事', () => {
  const g = fresh(['org-exec-ops.js']);
  ev(g, `orgExecRestore({ lastActionDay: null,
    execs: { ops: { style: 'steady', baseStyle: 'steady', mgmtBonus: 0, styleCount: 0,
      trainCount: 0, lastStyleDay: null, lastTrainDay: null, status: '休假' } },
    stats: {}, log: [] });`);
  expect(J(g, `orgExecTrain('ops')`).ok).toBe(true);
});

test('高管换人不继承：新人不上任就带前任的培训加成与冷却', () => {
  const g = fresh(['org-exec-ops.js']);
  expect(J(g, `orgExecTrain('ops')`).ok).toBe(true); /* 王建国培训 */
  setDay(g, 230);
  ev(g, `DEPTS.forEach(d => { if (d.id === 'ops') d.lead = '新人 · 运营总监'; });`);
  const e = J(g, `orgExecOf('ops')`);
  expect(e.name).toBe('新人');
  expect(e.management).toBe(84); /* 新人自己的底子，不含前任 +2 */
  expect(e.factor).toBe(1);
  expect(e.trainCount).toBe(0);
});

test('高管卡大额门有确认重试、按钮够大：被门拦下确认后能办成', () => {
  const g = fresh(['org-exec-ops.js']);
  ev(g, `confirm = function () { return true; };
    governanceMajorExecuteGate = function (kind, fee, opts) {
      return (opts && opts.founderConfirmed) ? null
        : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
    };
    var _trainBtn = { getAttribute: function () { return 'ops'; },
      addEventListener: function (evName, fn) { this._click = fn; } };
    var _root = { querySelectorAll: function (sel) {
      return sel.indexOf('data-oe-train') >= 0 ? [_trainBtn] : [];
    } };
    orgExecBind(_root, function () {});`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, '_trainBtn._click()');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 12000);
  const html = ev(g, 'orgExecCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).not.toContain('min-height:40px');
});

test('三表固定资产不吃天文数：门店总数与面积收回界内、关店不算净值', () => {
  const g = fresh(['fin3-ops.js'], STORES + 'GAME.state.stores.total = 1000000000; GAME.state.money.loan = 0;');
  expect(J(g, 'fin3BalanceSheet().assets')).toBeLessThan(100000000000);

  const g2 = fresh(['fin3-ops.js'], STORES + 'GAME.state.stores.list[0].area = 1e12; GAME.state.money.loan = 0;');
  expect(J(g2, 'fin3BalanceSheet().fixed.deposit')).toBeLessThan(100000000);

  const g3 = fresh(['fin3-ops.js'], STORES + `GAME.state.stores.list[1].status = '已关店'; GAME.state.money.loan = 0;`);
  const fixed = J(g3, 'fin3BalanceSheet().fixed');
  expect(fixed.gross).toBe(116000); /* 只剩一家营业店的装修设备原值 */
});

test('三表债务跨表对得上：合同加起来比债务总额多时负债不按小了算、已结清债单不藏余额', () => {
  const g = fresh(['fin3-ops.js'], STORES + `GAME.state.money.loan = 0;
    GAME.state.bank = { deposits: [], bankLoans: [{ status: 'active', balance: 100000000, rate: 0.05, dueDay: 900 }],
      deep: { bonds: [] }, credit: { score: 80 } };`);
  expect(J(g, 'fin3BalanceSheet().liabilities')).toBeGreaterThanOrEqual(100000000);
  expect(J(g, 'fin3Health().debtRatio')).toBeGreaterThan(0);

  const g2 = fresh(['fin3-ops.js'], STORES + `GAME.state.money.loan = 10000000;
    fin3Restore({ seq: 1, anchorRatio: 0.5, cooldownUntil: { bond: 0 },
      bonds: [{ id: 'b1', principal: 10000000, balance: 10000000, couponRate: 0.05,
        issueDay: 214, years: 3, dueDay: 300, nextCouponDay: 300, status: 'closed' }], log: [] });`);
  expect(J(g2, 'fin3BalanceSheet().debt.fin3Bonds')).toBe(10000000);
});

test('三表零资产不发债：家底账没建齐时预览算不准不等于放行五千万', () => {
  const g = fresh(['fin3-ops.js'],
    'GAME.state.money.cash = 0; GAME.state.money.loan = 0; GAME.state.stores.list = []; GAME.state.stores.total = 0;');
  expect(J(g, 'fin3BalanceSheet().assets')).toBe(0);
  expect(J(g, 'fin3IssueBond({ amount: 50000000, years: 5 })').ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(0);
  expect(ev(g, 'GAME.state.money.loan')).toBe(0);
});

test('现金流量表原型科目不崩：toString 科目照常汇总', () => {
  const g = fresh(['fin3-ops.js'], STORES +
    `GAME.state.money.journalDaily = { '214': { byAcct: { toString: 10000, rev_store: 50000 } } };`);
  const cf = J(g, 'fin3CashFlow()');
  expect(cf.available).toBe(true);
  expect(Number.isFinite(cf.net)).toBe(true);
  expect(cf.net).toBe(600);
});

test('公司债付息快进一次补齐：四十笔逾期债跳到两万天不被守卫截断', () => {
  const g = fresh(['fin3-ops.js'], STORES + 'GAME.state.money.cash = 0; GAME.state.money.loan = 0;');
  const bonds = Array.from({ length: 40 }, (_, i) => ({
    id: 'b' + i, principal: 2000000, balance: 2000000, couponRate: 0.05,
    issueDay: 1, years: 2, dueDay: 731, nextCouponDay: 1096, maturityOwed: 1, status: 'overdue',
  }));
  ev(g, `fin3Restore(${JSON.stringify({ seq: 40, anchorRatio: 0.5, cooldownUntil: { bond: 0 }, bonds, log: [] })})`);
  J(g, 'fin3Tick(20000)');
  const nexts = J(g, 'GAME.state.cross.fin331.bonds.map(b => b.nextCouponDay)');
  for (const n of nexts) expect(n).toBeGreaterThan(20000);
});

test('公司债到期利息不双记：利息付出去后还本失败，利息不再滚回余额', () => {
  const g = fresh(['fin3-ops.js'], STORES + `GAME.state.money.cash = 10000000; GAME.state.money.loan = 2000000;
    fin3Restore({ seq: 1, anchorRatio: 0.5, cooldownUntil: { bond: 0 },
      bonds: [{ id: 'b1', principal: 2000000, balance: 2000000, couponRate: 0.05,
        issueDay: 1, years: 2, dueDay: 366, nextCouponDay: 366, status: 'active' }], log: [] });
    var _calls = 0;
    LEDGER = { post: function (e) { _calls++;
      if (_calls === 1) { GAME.state.money.cash -= 100000; return { ok: true }; }
      return { rejected: true }; } };`);
  setDay(g, 366);
  J(g, 'fin3Tick(366)');
  const cash = ev(g, 'GAME.state.money.cash');
  const balance = J(g, 'GAME.state.cross.fin331.bonds[0].balance');
  /* 到期总欠 210 万：已付的钱 + 还欠的余额不许超过这个数 */
  expect((10000000 - cash) + balance).toBeLessThanOrEqual(2100000);
});

test('三表健康文案与打折口径一致：负债率六成五不说在五成五以内', () => {
  const g = fresh(['fin3-ops.js'], STORES + `GAME.state.money.loan = 3370000;
    fin3Restore({ seq: 0, anchorRatio: 0.7, cooldownUntil: { bond: 0 }, bonds: [], log: [] });`);
  const h = J(g, 'fin3Health()');
  expect(h.debtRatio).toBeGreaterThan(0.55);
  expect(h.creditFactor).toBe(1); /* 落锚七成，六成五不打折 */
  expect(ev(g, 'fin3CardHTML()')).not.toContain('负债率在五成五以内');
});

test('厨房并发只算重叠轮次：三家未来才开的帮厨不挡今天这家', () => {
  const g = fresh(['kitchen-queue-ops.js'], STORES + 'GAME.state.stores.list[0].queue = 100;');
  const rounds = [2, 3, 4].map(i => ({
    id: 'k' + i, storeId: i, startDay: 221, endDay: 225, bonus: 0.015, cost: 0,
  }));
  ev(g, `kitchen331Restore(${JSON.stringify({ seq: 9, rounds, cooldowns: {}, stats: {}, log: [] })})`);
  expect(J(g, 'kitchen331View(1).can')).toBe(true);
  expect(J(g, 'kitchen331AddHelper(1)').ok).toBe(true); /* 本轮 215–218，与 221 起的三轮不重叠 */
});

test('厨房加派过大额门：门拦下时一分不动、明说须确认', () => {
  const g = fresh(['kitchen-queue-ops.js'], STORES + `GAME.state.stores.list[0].queue = 100;
    governanceMajorExecuteGate = function (kind, fee, opts) {
      return (opts && opts.founderConfirmed) ? null
        : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
    };`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'kitchen331AddHelper(1)');
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, 'GAME.state.cross.kitchen331')).toBeUndefined();
});

test('同业单家成本上限含费用：金额正好三十万、连费用超上限就买不下', () => {
  const g = fresh(['sector-index-ops.js', 'sector-invest-ops.js'], STORES +
    `GAME.state.capital = { accounts: {
      founder: { sec: { availC: 100000000, unsettledC: 0, lots: [] } },
      corp: { sec: { availC: 0, unsettledC: 0, lots: [] } } } };`);
  const q = J(g, `sectorInvQuote('601101.SH', 'buy', 5000)`);
  expect(q.amountC).toBe(30000000);
  expect(q.needC).toBeGreaterThan(30000000); /* 成本含买入费用 */
  expect(J(g, `sectorInvBuy('601101.SH', 5000)`).ok).toBe(false);
  expect(J(g, 'GAME.state.capital.accounts.founder.sec.availC')).toBe(100000000);
});

test('同业证券负余额不被抹除、零成本持仓卖不出整笔落袋', () => {
  const g = fresh(['sector-index-ops.js', 'sector-invest-ops.js'], STORES +
    `GAME.state.capital = { accounts: {
      founder: { sec: { availC: -5000000, unsettledC: 100000000, lots: [{ day: 215, amtC: 100000000 }] } },
      corp: { sec: { availC: 0, unsettledC: 0, lots: [] } } } };`);
  const comp = J(g, 'sectorInvCompanies()[0]');
  expect(J(g, `sectorInvBuy('${comp.sym}', 1000)`).ok).toBe(true);
  expect(J(g, 'GAME.state.capital.accounts.founder.sec.availC')).toBe(-5000000);

  const g2 = fresh(['sector-index-ops.js', 'sector-invest-ops.js'], STORES +
    `GAME.state.capital = { accounts: {
      founder: { sec: { availC: 0, unsettledC: 0, lots: [] } },
      corp: { sec: { availC: 0, unsettledC: 0, lots: [] } } } };`);
  const comp2 = J(g2, 'sectorInvCompanies()[0]');
  ev(g2, `sectorInvRestore({ engagedDay: 214, holdings: { founder: {
    '${comp2.sym}': { qty: 1000, costC: 0, availQty: 1000, buyDayLast: 200, lastBuyDay: 200, realizedC: 0 } },
    corp: {} }, log: [] });`);
  expect(J(g2, `sectorInvSell('${comp2.sym}', 1000)`).ok).toBe(false);
});

test('同业读档不串档：账户切换与开局市值备忘随读档重置', () => {
  const g = fresh(['sector-index-ops.js', 'sector-invest-ops.js']);
  ev(g, `_sinvAcctOverride = 'corp'; sectorInvRestore(undefined);`);
  expect(ev(g, '_sinvAcct({})')).toBe('founder');

  const g2 = fresh(['sector-invest-ops.js'], STORES +
    `var _cap = 120;
     sectorIndexList = function () { return [{ companies: [{ sym: '603901.SH', name: '粤陈记',
       kind: 'x', sectorId: 'catering', sectorName: '餐饮', capYi: _cap,
       changePct: 0, revYi: 1, growthPct: 1, marginPct: 1 }] }]; };`);
  expect(J(g2, 'sectorInvCompanies()[0].priceC')).toBe(1600);
  ev(g2, '_cap = 240; sectorInvRestore(undefined);');
  /* 新一局开局市值就是 240 亿，参考价不该拿上一局的 120 亿当锚翻倍 */
  expect(J(g2, 'sectorInvCompanies()[0].priceC')).toBe(1600);
});

test('区域同名任命不双计：同一个人不能同时带两个区拿两份好处', () => {
  const g = fresh(['org-region-ops.js'], `GAME.state.money.cash = 5000000;
    GAME.state.stores.list = [
      { id: 1, name: '广州店', city: '广州', status: '营业中' },
      { id: 2, name: '上海店', city: '上海', status: '营业中' }];
    GAME.state.stores.total = 2;
    orgRegionRestore({ lastActionDay: null, regions: {
      south: { appointed: { name: '张三', fromSlot: '店长教练', day: 214, cost: 18000 } },
      east: { appointed: { name: '张三', fromSlot: '店长教练', day: 214, cost: 18000 } } },
      stats: {}, log: [] });`);
  expect(ev(g, 'orgRegionGain()')).toBe(0.006); /* 一位区域总经理一份 */
  const managers = J(g, 'orgRegionView().regions.slice(0, 2).map(r => r.manager.name)');
  expect(managers.filter(n => n === '张三').length).toBe(1);
});

test('区域名册与城市坏数据：离职的人不在岗、原型键城市不消失、广州不双计', () => {
  const g = fresh(['org-region-ops.js'], `GAME.state.money.cash = 5000000;
    GAME.state.stores.list = [{ id: 1, name: '广州店', city: '广州', status: '营业中' }];
    GAME.state.stores.total = 1;
    EMP = [
      { dept: 'ops', slot: '区域经理', name: '离职经理', salary: 20000, perf: 90, status: '离职' },
      { dept: 'ops', slot: '运营督导', name: '离职督导', salary: 10000, perf: 90, status: '离职' }];`);
  const v = J(g, 'orgRegionView()');
  expect(v.regions[0].manager.name).not.toBe('离职经理');
  expect(v.regions[0].supervisors.onDuty).toBe(0);
  expect(v.pool.regionManagerOnDuty).toBe(0);

  const g2 = fresh(['org-region-ops.js'],
    `GAME.state.stores.list = [{ id: 1, name: 'x', city: 'toString', status: '营业中' }]; GAME.state.stores.total = 1;`);
  expect(J(g2, 'orgRegionView().totals.unassignedCount')).toBe(1);

  const g3 = fresh(['org-region-ops.js'],
    `GAME.state.stores.list = []; GAME.state.stores.gz = 5;
     GAME.state.stores.byCity = { '广州': 5, '上海': 3 }; GAME.state.stores.total = 8;`);
  expect(J(g3, 'orgRegionView().totals.countedStores')).toBe(8);
  expect(J(g3, 'orgRegionView().regions[0].storeCount')).toBe(5);
});

test('漏斗无店不编常态：没有营业门店时不摆一百多单自然客流', () => {
  const g = fresh(['mkt-funnel-ops.js'], 'GAME.state.stores.list = []; GAME.state.stores.total = 0;');
  const v = J(g, 'mktFunnelView()');
  expect(v.overall.total.ordered).toBe(0);
  expect(v.overall.total.seen).toBe(0);
});
