/* twin v2.36 · 创始人财富与私人生活（上半场）：个人财务 / 资产管理 / 消费商城。
 * 核心规矩：个人支出只扣个人银行账户，绝不扣公司现金；资金来源只有工资、
 * 年终奖、分红、股权交易、个人投资五条；挪用公司钱走关联交易审查。
 * 日期锚点：第 214 天 = 2026-12-03，第 243 天 = 2027-01-01。 */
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
  ev(g, `GAME.state.money.cash = ${companyCash};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }
function ov(g) { return J(g, 'fdrOverview()'); }
/* 注入近一年日利润：每天 profit 元 × 365 天 */
function injectProfit(g, dailyProfit) {
  ev(g, `SIM = { cashHistory: Array.from({ length: 365 }, (_, i) => ({ day: 214 - 364 + i, profit: ${dailyProfit}, rev: 50000 })) };`);
}

test('查看不落键：种子资产看得见，founderLife 与 capital 都不惊动', () => {
  const g = fresh();
  const o = ov(g);
  expect(o.bankYuan).toBe(1500000);
  expect(o.salaryMonthlyYuan).toBe(60000);
  expect(o.founderPct).toBe(78);
  expect(o.assetsValueYuan).toBe(4580000); // 自住房 420 万 + 家用车 38 万
  expect(o.debtYuan).toBe(1800000);
  expect(o.netWorthYuan).toBe(4280000); // 150 万 + 458 万 − 180 万
  expect(o.assets.map(a => a.id)).toEqual(['seed-home', 'seed-car']);
  expect(o.assets[0]).toMatchObject({ kind: 'house', valueYuan: 4200000, monthCostYuan: 1200, status: '持有' });
  expect(o.assets[1]).toMatchObject({ kind: 'car', valueYuan: 380000, monthCostYuan: 3500, status: '持有' });
  expect(o.debts).toHaveLength(1);
  expect(o.debts[0]).toMatchObject({ kind: 'mortgage', amountYuan: 1800000, balanceYuan: 1800000, monthPayYuan: 9800 });
  expect(o.monthSpendYuan).toBe(0);
  expect(o.ledger).toEqual([]);
  expect(o.relatedWarnings).toEqual([]);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(ev(g, 'GAME.state.capital')).toBeNull();
  // 注册口齐全
  expect(ev(g, 'typeof GAME.mut.founder.buy')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.founder.sellEquity')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.fdrOverview')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.fdrCatalog')).toBe('function');
});

test('商城目录：房产/汽车/收藏品各 4 档、金融产品 3 档，价格梯度对得上个人账户', () => {
  const g = fresh();
  const cat = J(g, 'fdrCatalog()');
  const byKind = k => cat.filter(c => c.kind === k);
  expect(byKind('house')).toHaveLength(4);
  expect(byKind('car')).toHaveLength(4);
  expect(byKind('collect')).toHaveLength(4);
  expect(byKind('fin')).toHaveLength(3);
  expect(byKind('collect').map(c => c.name).join()).toContain('名表');
  expect(byKind('collect').map(c => c.name).join()).toContain('字画');
  expect(byKind('fin').map(c => c.name)).toEqual(['货币基金', '债券基金', '指数基金']);
  for (const c of cat) {
    expect(c.priceYuan).toBeGreaterThan(0);
    expect(typeof c.monthCostYuan).toBe('number');
    expect(typeof c.rentYuan).toBe('number');
    expect(c.desc.length).toBeGreaterThan(5);
  }
  expect(byKind('house').every(c => c.rentYuan > 0)).toBe(true);
  expect(byKind('collect').every(c => c.rentYuan === 0)).toBe(true);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined(); // 看目录不落键
});

test('买不起明确拒绝且零副作用：不落键、不动个人与公司账户', () => {
  const g = fresh(5000000);
  const r = J(g, 'fdrBuy("house-villa")'); // 680 万 > 个人 150 万
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('个人账户');
  expect(ov(g).bankYuan).toBe(1500000);
  expect(cash(g)).toBe(5000000);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
  expect(ev(g, 'GAME.state.capital')).toBeNull();
  expect(J(g, 'fdrBuy("no-such-thing")').ok).toBe(false);
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();
});

test('正常购买只扣个人账户：资产入账、流水落账、公司现金纹丝不动', () => {
  const g = fresh();
  const r = J(g, 'fdrBuy("collect-watch")'); // 名表 ¥128,000
  expect(r.ok).toBe(true);
  expect(r.asset).toMatchObject({ kind: 'collect', name: '瑞士名表', buyPriceYuan: 128000, valueYuan: 128000, monthCostYuan: 300, status: '持有' });
  const o = ov(g);
  expect(o.bankYuan).toBe(1372000);
  expect(cash(g)).toBe(1000000);
  expect(o.assetsValueYuan).toBe(4580000 + 128000);
  expect(o.monthSpendYuan).toBe(128000);
  expect(o.ledger).toHaveLength(1);
  expect(o.ledger[0]).toMatchObject({ kind: 'buy', amountYuan: -128000 });
  // 金融产品申购同样走个人账户
  const f = J(g, 'fdrBuy("fin-money")');
  expect(f.ok).toBe(true);
  expect(ov(g).bankYuan).toBe(1272000);
  expect(cash(g)).toBe(1000000);
});

test('关联交易默认拦截：用公司账户买私人用品被拒、留痕、不扣任何账户', () => {
  const g = fresh();
  const r = J(g, 'fdrBuy("collect-watch", { payFrom: "company" })');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('关联交易');
  const o = ov(g);
  expect(o.bankYuan).toBe(1500000);
  expect(cash(g)).toBe(1000000);
  expect(o.assets).toHaveLength(2); // 没买成
  expect(o.relatedWarnings).toHaveLength(1);
  expect(o.relatedWarnings[0]).toMatchObject({ amountYuan: 128000, status: '已拦截' });
  expect(o.ledger[0].note).toContain('关联交易');
  expect(o.ledger[0].amountYuan).toBe(0);
});

test('硬要挪用：公司现金真扣、资产记个人、14 天后审查补税滞纳金伤信用', () => {
  const g = fresh();
  J(g, 'fdrTick(214)'); // 先把 12 月工资发了，免得和审查结算搅在一起
  expect(ov(g).bankYuan).toBe(1546410); // 150 万 + 工资净额 46,410
  expect(cash(g)).toBe(940000);
  const r = J(g, 'fdrBuy("collect-watch", { payFrom: "company", forceRelated: true })');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(940000 - 128000); // 公司现金真扣
  expect(ov(g).bankYuan).toBe(1546410); // 个人账户没动
  expect(r.review).toMatchObject({ amountYuan: 128000, status: '审查中', dueDay: 228 });
  expect(ov(g).assets.some(a => a.name === '瑞士名表')).toBe(true);
  expect(ov(g).relatedWarnings[0]).toMatchObject({ status: '审查中', dueDay: 228 });

  ev(g, 'gDay = 227;');
  expect(J(g, 'fdrTick(227)').relatedSettled).toHaveLength(0); // 没到期不结算
  ev(g, 'gDay = 228;');
  const t = J(g, 'fdrTick(228)');
  expect(t.relatedSettled).toHaveLength(1);
  // 补税 128,000×20% = 25,600；滞纳金 25,600×0.05%×14 天 = 179.20
  expect(t.relatedSettled[0]).toMatchObject({ taxYuan: 25600, lateYuan: 179.2, status: '已处理' });
  expect(ov(g).bankYuan).toBe(1546410 - 25600 - 179.2);
  expect(cash(g)).toBe(812000); // 结算扣个人，不回头扣公司
  expect(ov(g).reputationHit).toBe(5);
  expect(ov(g).relatedReviews[0].status).toBe('已处理');
  expect(ov(g).taxYearYuan).toBe(13590 + 25600); // 工资预扣 + 补缴
  // 信用域落了账（开局保护期内负面事实只记提示级，是信用域自己的规矩）
  expect(ev(g, 'GAME.state.credit.ledger.some(e => e.kind === "关联交易补缴")')).toBe(true);
  // 重复 tick 不重复结算
  expect(J(g, 'fdrTick(228)').relatedSettled).toHaveLength(0);
  expect(ov(g).bankYuan).toBe(1520630.8);
});

test('急售立刻到账估值八二折；卖带房贷的房子先还贷再到手', () => {
  const g = fresh();
  const r = J(g, 'fdrSell("seed-car", { urgent: true })');
  expect(r.ok).toBe(true);
  expect(r.proceedsYuan).toBe(311600); // 380,000 × 0.82
  expect(r.netYuan).toBe(311600);
  expect(ov(g).bankYuan).toBe(1811600);
  expect(cash(g)).toBe(1000000);
  expect(ov(g).assets.map(a => a.id)).toEqual(['seed-home']);
  expect(J(g, 'fdrSell("seed-car", { urgent: true })').ok).toBe(false); // 已售不能再卖

  const g2 = fresh();
  const h = J(g2, 'fdrSell("seed-home", { urgent: true })');
  expect(h.proceedsYuan).toBe(3444000); // 420 万 × 0.82
  expect(h.mortgageRepaidYuan).toBe(1800000);
  expect(h.netYuan).toBe(1644000);
  expect(ov(g2).bankYuan).toBe(3144000);
  expect(ov(g2).debtYuan).toBe(0);
});

test('挂牌出售按流动性到期成交、撤牌恢复持有', () => {
  const g = fresh();
  const buy = J(g, 'fdrBuy("collect-watch")');
  const id = buy.asset.id;
  const list = J(g, `fdrSell("${id}")`);
  expect(list.ok).toBe(true);
  expect(list.dueDay).toBe(228); // 名表挂牌 14 天
  expect(list.priceYuan).toBeGreaterThanOrEqual(128000 * 0.94);
  expect(list.priceYuan).toBeLessThanOrEqual(128000);
  expect(ov(g).pendingSales).toHaveLength(1);
  expect(ov(g).pendingSales[0]).toMatchObject({ assetId: id, dueDay: 228, priceYuan: list.priceYuan });
  expect(J(g, `fdrSell("${id}")`).ok).toBe(false); // 已挂牌不重复挂

  const cancel = J(g, `fdrCancelSell("${id}")`);
  expect(cancel.ok).toBe(true);
  expect(cancel.asset.status).toBe('持有');
  expect(ov(g).pendingSales).toHaveLength(0);

  const list2 = J(g, `fdrSell("${id}")`);
  ev(g, 'gDay = 228;');
  const t = J(g, 'fdrTick(228)');
  expect(t.sold).toHaveLength(1);
  expect(t.sold[0].proceedsYuan).toBe(list2.priceYuan); // 按挂牌价成交
  // 150 万 − 买表 12.8 万 + 12 月工资净额 46,410 + 卖表款
  expect(ov(g).bankYuan).toBe(1500000 - 128000 + 46410 + list2.priceYuan);
  expect(ov(g).assets.some(a => a.id === id)).toBe(false);
});

test('租赁：首月立刻扣租、不进净资产、每月扣租、退租停租；租不起拒绝', () => {
  const g = fresh();
  const r = J(g, 'fdrRent("house-apartment")'); // 月租 ¥6,500
  expect(r.ok).toBe(true);
  expect(r.asset).toMatchObject({ status: '租赁中', monthCostYuan: 6500, buyPriceYuan: 0 });
  let o = ov(g);
  expect(o.bankYuan).toBe(1493500);
  expect(o.assetsValueYuan).toBe(4580000); // 租来的不算自己的
  expect(o.netWorthYuan).toBe(1493500 + 4580000 - 1800000);
  expect(J(g, `fdrSell("${r.asset.id}", { urgent: true })`).ok).toBe(false); // 租来的不能卖

  J(g, 'fdrTick(214)'); // 12 月工资
  ev(g, 'gDay = 243;'); // 2027-01-01
  const t = J(g, 'fdrTick(243)');
  // 月度支出 = 生活 18,000 + 房贷 9,800 + 物业 1,200 + 车 3,500 + 租金 6,500
  expect(t.monthlyChargedYuan).toBe(39000);
  expect(ov(g).bankYuan).toBe(1493500 + 46410 + 46410 - 39000); // 两月工资 − 月度支出

  const end = J(g, `fdrEndRent("${r.asset.id}")`);
  expect(end.ok).toBe(true);
  expect(ov(g).assets.some(a => a.id === r.asset.id)).toBe(false);
  expect(J(g, 'fdrRent("collect-watch")').ok).toBe(false); // 收藏品不可租

  const poor = fresh();
  ev(poor, 'capState().accounts.founder.bankC = 100000;'); // 个人账户只剩 ¥1,000
  expect(J(poor, 'fdrRent("house-apartment")').ok).toBe(false);
  expect(ev(poor, 'GAME.state.founderLife')).toBeUndefined(); // 租不起零副作用
});

test('升级：花估值 15%、估值 +22%、月支出 +10%，最多 3 次', () => {
  const g = fresh();
  const r = J(g, 'fdrUpgrade("seed-car")');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(57000); // 380,000 × 15%
  expect(r.asset.valueYuan).toBe(463600); // 380,000 × 1.22
  expect(r.asset.monthCostYuan).toBe(3850); // 3,500 × 1.10
  expect(ov(g).bankYuan).toBe(1443000);
  expect(cash(g)).toBe(1000000);
  expect(J(g, 'fdrUpgrade("seed-car")').ok).toBe(true);
  expect(J(g, 'fdrUpgrade("seed-car")').ok).toBe(true);
  const fourth = J(g, 'fdrUpgrade("seed-car")');
  expect(fourth.ok).toBe(false);
  expect(fourth.reason).toContain('升级到顶');
});

test('工资 tick 入账且防重：公司真扣、预扣个税、个人到账净额', () => {
  const g = fresh();
  const t = J(g, 'fdrTick(214)');
  // 月薪 60,000，工资税档 30% − 速算扣除 4,410 = 13,590，净额 46,410
  expect(t.salary).toEqual({ grossYuan: 60000, taxYuan: 13590, netYuan: 46410 });
  expect(ov(g).bankYuan).toBe(1546410);
  expect(cash(g)).toBe(940000);
  expect(ov(g).taxYearYuan).toBe(13590);
  expect(ov(g).monthIncomeYuan).toBe(46410);
  const t2 = J(g, 'fdrTick(214)'); // 同日重复 tick
  expect(t2.salary).toBeNull();
  expect(ov(g).bankYuan).toBe(1546410);
  expect(cash(g)).toBe(940000);
});

test('每月 1 日持续支出：生活+房贷+养资产全扣个人，房贷本金真减少', () => {
  const g = fresh();
  J(g, 'fdrTick(214)');
  ev(g, 'gDay = 243;'); // 2027-01-01
  const t = J(g, 'fdrTick(243)');
  expect(t.monthlyChargedYuan).toBe(32500); // 18,000 + 9,800 + 1,200 + 3,500
  expect(t.monthlyBorrowedYuan).toBe(0);
  // 个人：150 万 + 12 月工资 + 1 月工资 − 月度支出
  expect(ov(g).bankYuan).toBe(1500000 + 46410 * 2 - 32500);
  expect(cash(g)).toBe(1000000 - 120000); // 公司只出了两月工资
  // 房贷月供 9,800 先息后本：利息 180 万×4.2%/12 = 6,300，本金还 3,500
  expect(ov(g).debts[0].balanceYuan).toBe(1796500);
  const again = J(g, 'fdrTick(243)');
  expect(again.monthlyChargedYuan).toBe(0); // 同月不重复扣
  expect(ov(g).bankYuan).toBe(1560320);
});

test('个人账户不够记消费贷：年化 18% 按日计息，绝不扣公司现金', () => {
  const g = fresh(0); // 公司没钱，工资发不出
  ev(g, 'capState().accounts.founder.bankC = 0; gDay = 243;');
  const t = J(g, 'fdrTick(243)'); // 2027-01-01 月度支出 32,500
  expect(t.monthlyChargedYuan).toBe(32500);
  expect(t.monthlyBorrowedYuan).toBe(32500);
  expect(ov(g).bankYuan).toBe(0);
  expect(cash(g)).toBe(0);
  const credit = ov(g).debts.find(d => d.kind === 'credit');
  expect(credit.balanceYuan).toBe(32500);
  expect(credit.rateAnnual).toBe(0.18);
  expect(ov(g).ledger.some(l => l.note.includes('消费贷'))).toBe(true);

  ev(g, 'gDay = 244;');
  J(g, 'fdrTick(244)');
  const credit2 = ov(g).debts.find(d => d.kind === 'credit');
  expect(credit2.balanceYuan).toBe(32516.03); // 32,500 × 18% / 365 = 16.03
  expect(cash(g)).toBe(0);
});

test('估值演算方向：房产升值、汽车折旧、收藏品与货币基金向上', () => {
  const g = fresh(10000000);
  J(g, 'fdrBuy("collect-watch")');
  J(g, 'fdrBuy("fin-money")');
  J(g, 'fdrTick(214)');
  const before = ov(g).assets;
  ev(g, 'gDay = 579;'); // 一年后
  J(g, 'fdrTick(579)');
  const after = ov(g).assets;
  const val = (list, id) => list.find(a => a.id === id).valueYuan;
  expect(val(after, 'seed-home')).toBeGreaterThan(val(before, 'seed-home'));
  expect(val(after, 'seed-car')).toBeLessThan(val(before, 'seed-car'));
  expect(val(after, 'seed-car')).toBeLessThan(380000 * 0.9); // 年折旧约 15%
  const watch = after.find(a => a.name === '瑞士名表');
  const fund = after.find(a => a.name === '货币基金');
  expect(watch.valueYuan).toBeGreaterThan(128000);
  expect(fund.valueYuan).toBeGreaterThan(100000);
});

test('年终奖：12 月窗口外拒绝、亏损董事会否决、赚钱按利润 3% 发且一年一次', () => {
  const jan = fresh();
  ev(jan, 'gDay = 243;'); // 1 月
  const out = J(jan, 'fdrBonus()');
  expect(out.ok).toBe(false);
  expect(out.reason).toContain('12 月');
  expect(ev(jan, 'GAME.state.founderLife')).toBeUndefined();

  const loss = fresh();
  injectProfit(loss, -1000); // 年亏 36.5 万
  const veto = J(loss, 'fdrBonus()');
  expect(veto.ok).toBe(false);
  expect(veto.reason).toContain('董事会否决');
  expect(cash(loss)).toBe(1000000);
  expect(ov(loss).bankYuan).toBe(1500000);

  const g = fresh();
  injectProfit(g, 10000); // 年净利润 365 万
  const r = J(g, 'fdrBonus()');
  expect(r.ok).toBe(true);
  expect(r.profitYuan).toBe(3650000);
  expect(r.grossYuan).toBe(109500); // 365 万 × 3%
  expect(r.taxYuan).toBe(28440); // 工资税档：109,500×30% − 4,410
  expect(r.netYuan).toBe(81060);
  expect(ov(g).bankYuan).toBe(1581060);
  expect(cash(g)).toBe(1000000 - 109500); // 公司现金真扣
  expect(ov(g).taxYearYuan).toBe(28440);
  expect(J(g, 'fdrBonus()').ok).toBe(false); // 一年一次防重
  expect(cash(g)).toBe(890500);
});

test('股权交易：控股下限 51%、持股真增减、代扣 20% 个税、公司现金不动', () => {
  const g = fresh();
  injectProfit(g, 10000); // 年净利润 365 万，估值 = 365 万 × 6 = 2,190 万
  const over = J(g, 'fdrSellEquity(28)'); // 78 − 28 = 50 < 51
  expect(over.ok).toBe(false);
  expect(over.reason).toContain('51%');
  expect(ev(g, 'GAME.state.founderLife')).toBeUndefined();

  const r = J(g, 'fdrSellEquity(5)');
  expect(r.ok).toBe(true);
  expect(r.valuationYuan).toBe(21900000);
  expect(r.grossYuan).toBe(1095000);
  expect(r.taxYuan).toBe(219000);
  expect(r.netYuan).toBe(876000);
  expect(r.founderPct).toBe(73);
  expect(r.investorPct).toBe(15);
  expect(ov(g).bankYuan).toBe(2376000);
  expect(ov(g).founderPct).toBe(73);
  expect(cash(g)).toBe(1000000); // 买家付给个人，不经过公司账户
  expect(ev(g, 'capState().equityStruct.history.some(h => h.kind === "股权转让")')).toBe(true);
  expect(J(g, 'fdrSellEquity(23)').ok).toBe(false); // 73 − 23 = 50，超限
  expect(J(g, 'fdrSellEquity(22)').founderPct).toBe(51); // 刚好保控股
});

test('分红走既有通道进个人账户，代扣个税计入今年已缴', () => {
  const g = fresh();
  const r = J(g, "capTransfer('dividend', 10000000, { approved: true, profitC: 100000000 })");
  expect(r.ok).toBe(true);
  expect(r.founderGrossC).toBe(7800000); // 分红总额 10 万 × 持股 78%
  expect(r.taxC).toBe(1560000);
  expect(ov(g).bankYuan).toBe(1500000 + 62400);
  expect(cash(g)).toBe(922000); // 现金只划创始人毛额7.8万，其余2.2万记应付留账（v2.93）
  expect(ov(g).taxYearYuan).toBe(15600);
});

test('近 30 天现金流：进账与花掉分开算', () => {
  const g = fresh();
  J(g, 'fdrBuy("collect-watch")'); // 花 128,000
  J(g, 'fdrTick(214)'); // 工资进 46,410
  const o = ov(g);
  expect(o.monthIncomeYuan).toBe(46410);
  expect(o.monthSpendYuan).toBe(128000);
  expect(o.cashflow30Yuan).toBe(-81590);
});
