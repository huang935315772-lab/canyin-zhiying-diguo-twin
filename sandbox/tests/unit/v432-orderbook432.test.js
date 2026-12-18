/* twin v4.32 · 盘口撮合怎么成价（orderbook432.js）：
 * 阶段四证券市场深化第一步：买卖五档挂单、席位彼此撮合
 * 的成交记录（双方/价格/数量/日子）、今日这根K线照成交
 * 一笔笔算开高低收；盘中时分现账没记明说暂缺不编；亲手
 * 二选一挂单试探或请做市商报价（两步确认、公司现金 misc
 * 一处出口留单号 OB/OM、同家公司隔三十天、拒绝零副作
 * 用）；一个月回看只对照不归因；干预钱不进成交额、不算
 * 买股、不冻挂单钱，同一笔钱不算两遍。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。粤陈记（603901.SH）参考价
 * ¥28.60，买一 ¥28.61、卖一 ¥28.75，价差 14 分；席位彼此
 * 成交 3 笔、414,800 股、成交额 ¥11,914,800，均价 ¥28.72，
 * 开 ¥28.55、高 ¥28.75、低 ¥28.55、收 ¥28.75。挂单试探
 * 底钱 ¥800+跑动 ¥200=¥1,000，请做市商报价底钱 ¥1,500+
 * 跑动 ¥300=¥1,800。 */
function fresh() {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'sector-index-ops.js');
  load(g, 'macro-ops.js');
  load(g, 'sector-invest-ops.js');
  load(g, 'orderbook-ops.js');
  load(g, 'ledger.js');
  load(g, 'orderbook432.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.time.min = 10 * 60 + 30;
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [
    { day: 214, acct: 'misc', amountC: 0, memo: '期初余额接管',
      bizRef: { type: 'opening', id: null } } ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  ob334: (GAME.state.cross && GAME.state.cross.orderbook334) || null,
  sinv: (GAME.state.cross && GAME.state.cross.sectorinv331) || null,
  ob432: (GAME.state.cross && GAME.state.cross.orderbook432) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.orderbook432)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('盘口读现账：五档、成交双方价量、K线照成交算，暂缺明说，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `orderbook432View('603901.SH')`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.sel).toMatchObject({ sym: '603901.SH', name: '粤陈记',
    refPriceC: 2860, bid1C: 2861, ask1C: 2875, spreadC: 14,
    tradeCount: 3, volumeQty: 414800, amountYuan: 11914800,
    vwapC: 2872, canHelp: true });
  expect(v.bids.length).toBe(5);
  expect(v.asks.length).toBe(5);
  expect(v.bids[0]).toMatchObject({ priceC: 2861, qty: 72800 });
  expect(v.asks[0]).toMatchObject({ priceC: 2875, qty: 118200 });
  expect(v.trades.map(t => [t.buySeatName, t.sellSeatName, t.priceC, t.qty]))
    .toEqual([
      ['私募基金', '个人大户', 2855, 53500],
      ['私募基金', '私募基金', 2875, 272400],
      ['私募基金', '量化席位', 2875, 88900],
    ]);
  expect(v.trades[0].dateTxt).toBe('2026年12月3日');
  expect(v.trades[0].timeTxt).toContain('暂缺');
  expect(v.kline).toMatchObject({ openC: 2855, highC: 2875,
    lowC: 2855, closeC: 2875, volumeQty: 414800,
    amountYuan: 11914800 });
  expect(v.kline.basis).toContain('照成交');
  expect(v.kline.basis).toContain('不重复算');
  expect(v.steps.probe).toMatchObject(
    { can: true, baseYuan: 800, subYuan: 200, totalYuan: 1000 });
  expect(v.steps.maker).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 300, totalYuan: 1800 });
  /* 没认出的公司：明说暂缺，不编盘口 */
  const none = J(g, `orderbook432View('999999.SH')`);
  expect(none.known).toBe(false);
  expect(none.sel).toBeNull();
  expect(none.missing.join('')).toContain('暂缺');
  const html = ev(g, 'orderbook432CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ob432-act');
  expect(html).toContain('买一');
  expect(html).toContain('卖一');
  expect(html).toContain('私募基金');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `orderbook432Help('603901.SH', 'probe')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1000);
  expect(ask.msg).toContain('买一');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `orderbook432Help('603901.SH', 'probe', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('OB-20261203-001');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1000);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-100000);
  expect(hit.bizRef).toEqual({ type: 'orderbook432', id: '603901.SH' });
  expect(hit.memo).toContain('挂单试探');
  /* 干预钱不进成交额、不落持仓、不冻挂单钱 */
  const vAfter = J(g, `orderbook432View('603901.SH')`);
  expect(vAfter.sel.amountYuan).toBe(11914800);
  expect(vAfter.sel.volumeQty).toBe(414800);
  expect(snap(g).ob334).toBeNull();
  expect(snap(g).sinv).toBeNull();
  const again = J(g, `orderbook432Help('603901.SH', 'maker')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1000);
  adv(g, 30);
  const v = J(g, `orderbook432View('603901.SH')`);
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].spreadCBefore).toBe(14);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `orderbook432Act('maker', '603901.SH')`);
  const r2 = J(g, `orderbook432Act('maker', '603901.SH', true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/^OM-20270102-002$/);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `orderbook432Help('999999.SH', 'probe')`).ok).toBe(false);
  expect(J(g, `orderbook432Help('603901.SH', 'bogus')`).ok).toBe(false);
  expect(J(g, `orderbook432Help('603901.SH', 'probe', true)`).ok).toBe(false);
  /* 问后日子变了：拒绝重确认，不扣款 */
  J(g, `orderbook432Help('603901.SH', 'probe')`);
  adv(g, 1);
  const drift = J(g, `orderbook432Help('603901.SH', 'probe', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  adv(g, -1);
  ev(g, 'GAME.state.money.cash = 100;');
  J(g, `orderbook432Help('603901.SH', 'probe')`);
  expect(J(g, `orderbook432Help('603901.SH', 'probe', true)`).ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);
  J(g, `orderbook432Help('603901.SH', 'probe')`);
  const r = J(g, `orderbook432Help('603901.SH', 'probe', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.orderbook432');
  const fake = { ...saved.entries[0], sym: '603902.SH', name: '老广记',
    docNo: 'OB-20261203-777', seqNo: 777 };
  ev(g, `orderbook432Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, `orderbook432View('603901.SH')`);
  expect(v.history[0].docNo).toBe('OB-20261203-001');
  expect(v.history.some(e => e.docNo === 'OB-20261203-777')).toBe(false);
  /* entries 丢了但凭证还在：照凭证重建，冷却不失效 */
  ev(g, `orderbook432Restore({ v: 1, seq: 0, engagedDay: 214, syms: {}, entries: [] })`);
  const v2 = J(g, `orderbook432View('603901.SH')`);
  expect(v2.history[0].docNo).toBe('OB-20261203-001');
  expect(J(g, `orderbook432Help('603901.SH', 'maker')`).msg)
    .toContain('2027年1月2日');
  ev(g, 'orderbook432Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});
