/* twin v3.31 C组 · 同业公司可投资第一步（sector-invest-ops.js）：
 * 七行业二十八家同业公司可买入/卖出，账户跟随现有股票面板
 * （集团/创始人个人双账户可切换、默认创始人个人），买入真扣
 * 证券账户、卖出款进待交收落袋，浮动盈亏只读不产生现金
 * （股价涨不给账户加钱），单家持仓成本上限、同一家一天买一笔
 * 冷却、T+1，拒绝零副作用，开局零持仓不落键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh() {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'sector-index-ops.js');
  load(g, 'sector-invest-ops.js');
  /* 开好两个证券账户并转入钱（模拟面板里的银证转账/集团调拨）：
   * 创始人个人 ¥1,000,000、集团 ¥500,000，经营现金另记一笔哨兵。 */
  ev(g, `capState();
    GAME.state.capital.accounts.founder.sec.availC = 100000000;
    GAME.state.capital.accounts.corp.sec.availC = 50000000;
    GAME.state.money.cash = 777000;
    capUiAcct = 'founder';`);
  return g;
}
function snap(g) {
  return J(g, `({
    cash: GAME.state.money.cash,
    cross: (GAME.state.cross && GAME.state.cross.sectorinv331) || null,
    founderSec: GAME.state.capital.accounts.founder.sec,
    corpSec: GAME.state.capital.accounts.corp.sec,
    founderBankC: GAME.state.capital.accounts.founder.bankC,
    ledgerLen: GAME.state.capital.ledger.length })`);
}
const secTotal = s => s.availC + s.frozenC + s.unsettledC;

test('开局零持仓：看价看卡不落键不动账，二十八家齐全，默认跟随面板创始人个人账户', () => {
  const g = fresh();
  const before = snap(g);
  const comps = J(g, 'sectorInvCompanies()');
  expect(comps.length).toBe(28);
  expect(new Set(comps.map(c => c.sym)).size).toBe(28);
  expect(new Set(comps.map(c => c.sectorName)).size).toBe(7);
  for (const c of comps) expect(c.priceC).toBeGreaterThan(0);
  const v = J(g, 'sectorInvView()');
  expect(v.acct).toBe('founder'); // 面板默认创始人个人账户
  expect(v.holdingsCount).toBe(0);
  expect(v.posValueC).toBe(0);
  expect(v.floatPnlC).toBe(0);
  expect(J(g, 'sectorInvSummary("corp")').posValueC).toBe(0);
  expect(J(g, 'sectorInvKpis()').length).toBe(4);
  const html = ev(g, 'sectorInvCardHTML()');
  expect(html).toContain('同业公司投资');
  expect(html).toContain('粤陈记');
  expect(html).toContain('江南银行');
  expect(html).toContain('未持有');
  expect(snap(g)).toEqual(before); // 只看不落键、一分不动
});

test('买入真扣钱：扣创始人证券账户含费用，集团账户与经营现金一分不动', () => {
  const g = fresh();
  const before = snap(g);
  const q = J(g, "sectorInvQuote('603901.SH', 'buy', 1000)");
  expect(q.priceC).toBe(2860); // 标的池同名锚价 ¥28.60（开局日）
  expect(q.amountC).toBe(2860000);
  expect(q.feeC).toBe(715 + 29); // 佣金 0.025% + 过户费 0.001%
  const r = J(g, "sectorInvBuy('603901.SH', 1000)");
  expect(r.ok).toBe(true);
  const after = snap(g);
  expect(after.founderSec.availC).toBe(before.founderSec.availC - q.needC);
  expect(after.corpSec).toEqual(before.corpSec); // 账户隔离
  expect(after.cash).toBe(before.cash); // 不碰经营现金
  expect(after.founderBankC).toBe(before.founderBankC);
  const v = J(g, 'sectorInvView()');
  expect(v.holdingsCount).toBe(1);
  expect(v.holdings[0].qty).toBe(1000);
  expect(v.posCostC).toBe(q.needC); // 成本含买入费用
  expect(v.posValueC).toBe(1000 * 2860);
  // 资产负债只读汇总只报市值，不含现金
  const sum = J(g, 'sectorInvSummary("founder")');
  expect(sum.posValueC).toBe(v.posValueC);
  expect(sum.floatPnlC).toBe(v.posValueC - v.posCostC);
  expect(J(g, 'sectorInvSummary("corp")').posValueC).toBe(0);
});

test('集团账户买入只扣集团：明说账户与面板切换都认，个人账不动', () => {
  const g = fresh();
  const before = snap(g);
  const r = J(g, "sectorInvBuy('601101.SH', 1000, { acct: 'corp' })");
  expect(r.ok).toBe(true);
  expect(r.acct).toBe('corp');
  let after = snap(g);
  expect(after.corpSec.availC).toBe(before.corpSec.availC - r.needC);
  expect(after.founderSec).toEqual(before.founderSec);
  expect(J(g, 'sectorInvView("corp")').holdingsCount).toBe(1);
  expect(J(g, 'sectorInvView("founder")').holdingsCount).toBe(0);
  // 面板切到集团账户，本卡跟随
  ev(g, "capUiAcct = 'corp';");
  expect(J(g, 'sectorInvView()').acct).toBe('corp');
  const r2 = J(g, "sectorInvBuy('002301.SZ', 100)");
  expect(r2.acct).toBe('corp');
  after = snap(g);
  expect(after.founderSec).toEqual(before.founderSec);
});

test('冷却与 T+1：同一家一天买一笔，今天买的今天卖不了，拒绝零副作用', () => {
  const g = fresh();
  expect(J(g, "sectorInvBuy('603901.SH', 1000)").ok).toBe(true);
  const before = snap(g);
  const again = J(g, "sectorInvBuy('603901.SH', 100)");
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  const sellToday = J(g, "sectorInvSell('603901.SH', 100)");
  expect(sellToday.ok).toBe(false);
  expect(sellToday.reason).toBe('t1');
  expect(snap(g)).toEqual(before);
  // 次日可卖，也可再买
  ev(g, 'gDay += 1;');
  expect(J(g, 'sectorInvView()').holdings[0].availQty).toBe(1000);
  expect(J(g, "sectorInvBuy('603901.SH', 100)").ok).toBe(true);
});

test('浮盈不产生现金、卖出才落袋：涨价后看卡估值现金一分不变，卖出进待交收', () => {
  const g = fresh();
  const buy = J(g, "sectorInvBuy('603901.SH', 1000)");
  expect(buy.ok).toBe(true);
  // 找一个股价高于买入价的日子（同业市值涨了的那天）
  const upDay = ev(g, `(() => { for (let d = 215; d < 700; d++) {
    if (sectorInvPriceOf('603901.SH', d).priceC > ${buy.priceC}) return d; } return -1; })()`);
  expect(upDay).toBeGreaterThan(214);
  ev(g, `gDay = ${upDay};`);
  const before = snap(g);
  const v = J(g, 'sectorInvView()');
  expect(v.floatPnlC).toBeGreaterThan(0); // 账面浮盈是真的
  expect(v.posValueC).toBeGreaterThan(v.posCostC);
  ev(g, 'sectorInvCardHTML()');
  J(g, 'sectorInvSummary("founder")');
  expect(snap(g)).toEqual(before); // 看估值不产生一分现金
  const q = J(g, "sectorInvQuote('603901.SH', 'sell', 0)");
  expect(q.qty).toBe(1000);
  expect(q.feeC).toBe(Math.max(500, Math.round(q.amountC * 0.00025))
    + Math.round(q.amountC * 0.0005) + Math.round(q.amountC * 0.00001)); // 含印花税
  const sell = J(g, "sectorInvSell('603901.SH', 0)");
  expect(sell.ok).toBe(true);
  expect(sell.proceedsC).toBe(q.proceedsC);
  const after = snap(g);
  expect(after.founderSec.availC).toBe(before.founderSec.availC); // 先进待交收
  expect(after.founderSec.unsettledC).toBe(before.founderSec.unsettledC + sell.proceedsC);
  expect(secTotal(after.founderSec)).toBe(secTotal(before.founderSec) + sell.proceedsC);
  expect(after.cash).toBe(before.cash);
  expect(sell.realizedC).toBe(sell.proceedsC - buy.needC);
  const v2 = J(g, 'sectorInvView()');
  expect(v2.holdingsCount).toBe(0);
  expect(v2.floatPnlC).toBe(0);
  expect(v2.realizedC).toBe(sell.realizedC); // 清仓后已实现盈亏还记着
});

test('上限与各类拒绝零副作用：超单家上限、钱不够、坏代码、非整手、没持仓', () => {
  const g = fresh();
  const before = snap(g);
  // 江南银行每股 ¥6.85，买 50000 股要 ¥342,500，超单家上限 ¥300,000
  const cap = J(g, "sectorInvBuy('601101.SH', 50000)");
  expect(cap.ok).toBe(false);
  expect(cap.reason).toBe('cap');
  expect(J(g, "sectorInvBuy('999999.SH', 100)").ok).toBe(false);
  expect(J(g, "sectorInvBuy('__proto__', 100)").ok).toBe(false);
  expect(J(g, "sectorInvBuy('603901.SH', 150)").reason).toBe('lot');
  expect(J(g, "sectorInvSell('603901.SH', 100)").ok).toBe(false);
  expect(J(g, "sectorInvBuy('603901.SH', 100, { acct: 'evil' })").ok).toBe(false);
  expect(snap(g)).toEqual(before); // 全拒绝：不落键、一分不动
  // 钱不够：把可用钱抽到只剩 ¥1,000
  ev(g, 'GAME.state.capital.accounts.founder.sec.availC = 100000;');
  const poor = snap(g);
  const r = J(g, "sectorInvBuy('603901.SH', 1000)");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(poor);
  // 累计逼近上限后加仓被拒：先买 ¥274,400 的江南银行，次日再买超限
  ev(g, 'GAME.state.capital.accounts.founder.sec.availC = 100000000;');
  expect(J(g, "sectorInvBuy('601101.SH', 40000)").ok).toBe(true);
  ev(g, 'gDay += 1;');
  const near = snap(g);
  const over = J(g, "sectorInvBuy('601101.SH', 10000)");
  expect(over.ok).toBe(false);
  expect(over.reason).toBe('cap');
  expect(snap(g)).toEqual(near);
});

test('证券账户没开当场拒绝：不拿经营现金顶替、不种子资本域', () => {
  const g = createGame();
  load(g, 'sector-index-ops.js');
  load(g, 'sector-invest-ops.js');
  ev(g, 'GAME.state.money.cash = 900000;');
  const r = J(g, "sectorInvBuy('603901.SH', 100)");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('account');
  expect(ev(g, 'GAME.state.money.cash')).toBe(900000);
  expect(ev(g, 'GAME.state.capital == null')).toBe(true);
  expect(ev(g, '!!(GAME.state.cross && GAME.state.cross.sectorinv331)')).toBe(false);
  expect(ev(g, 'sectorInvCardHTML()')).toContain('账户还没开');
});

test('坏档清洗：天文股数钳回界内、假公司与假账户丢弃、旧档恢复删残留', () => {
  const g = fresh();
  ev(g, `sectorInvRestore({
    v: 99, engagedDay: 999999,
    holdings: {
      founder: {
        '603901.SH': { qty: 1e12, costC: -500, availQty: 1e12, buyDayLast: 999999, lastBuyDay: 'x', realizedC: 1e12 },
        '999999.SH': { qty: 100, costC: 100 },
        '__proto__': { qty: 100, costC: 100 },
        '601101.SH': { qty: 0, costC: 500, realizedC: 12345 }
      },
      corp: '坏账',
      evil: { '603901.SH': { qty: 100, costC: 100 } }
    },
    log: [{ day: 214, text: '旧流水' }, { nope: 1 }, 'x']
  });`);
  const st = J(g, 'GAME.state.cross.sectorinv331');
  expect(Object.keys(st.holdings).sort()).toEqual(['corp', 'founder']);
  expect(Object.keys(st.holdings.founder).sort()).toEqual(['601101.SH', '603901.SH']);
  const h = st.holdings.founder['603901.SH'];
  expect(h.qty).toBeLessThanOrEqual(1000000);
  expect(h.costC).toBe(0);
  expect(h.availQty).toBeLessThanOrEqual(h.qty);
  expect(h.buyDayLast).toBeLessThanOrEqual(214);
  expect(st.holdings.founder['601101.SH'].realizedC).toBe(12345); // 清仓已实现保留
  expect(st.log.length).toBe(1);
  // 旧档没有这一格：恢复传 undefined 删残留，回到零持仓
  ev(g, 'sectorInvRestore(undefined);');
  expect(ev(g, '!!(GAME.state.cross && GAME.state.cross.sectorinv331)')).toBe(false);
  expect(J(g, 'sectorInvView()').holdingsCount).toBe(0);
});

test('价格随同业市值走：同日确定性、行业涨跌与公司价同向、非标的池公司也有价', () => {
  const g = fresh();
  expect(J(g, "sectorInvPriceOf('603901.SH', 400)"))
    .toEqual(J(g, "sectorInvPriceOf('603901.SH', 400)"));
  // 岭南调味不在资本标的池，照样有参考价可买
  const p = J(g, "sectorInvPriceOf('002411.SZ')");
  expect(p.name).toBe('岭南调味');
  expect(p.sectorName).toBe('食品制造');
  expect(p.priceC).toBeGreaterThan(0);
  expect(J(g, "sectorInvBuy('002411.SZ', 1000)").ok).toBe(true);
  // 一年后至少有几家价格离开开局价（不是钉死的）
  const now = J(g, 'sectorInvCompanies(214)');
  const later = J(g, 'sectorInvCompanies(579)');
  const moved = later.filter((c, i) => c.priceC !== now[i].priceC);
  expect(moved.length).toBeGreaterThan(10);
  expect(ev(g, "sectorInvPriceOf('不存在')")).toBeNull();
});

test('文案只写游戏世界的事：卡无实现说法与裸天数，按钮够大，日期年月日', () => {
  const g = fresh();
  expect(J(g, "sectorInvBuy('603901.SH', 1000)").ok).toBe(true);
  const html = ev(g, 'sectorInvCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', 'LOD', '模拟', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('浮动盈亏');
  expect(html).toContain('卖掉才落袋');
  expect(html).toContain('创始人个人账户');
  expect(html).toContain('集团账户');
  expect(html).toContain('data-sinv-buy="603901.SH"');
  expect(html).toContain('data-sinv-sell="603901.SH"');
  const btns = html.match(/<button[^>]*>/g) || [];
  expect(btns.length).toBeGreaterThanOrEqual(28 * 2 + 2);
  for (const b of btns) expect(b).toContain('min-height:44px');
});
