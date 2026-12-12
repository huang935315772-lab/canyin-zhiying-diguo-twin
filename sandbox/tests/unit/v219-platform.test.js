/* v2.19 外卖平台四动作（代码开发组 C）：发活动 / 竞价排名 / 双价 / 解约谈判。
 * 加载方式同 v15-platform.test.js。覆盖：四动作各一条真实后果（扣费 / 曝光或
 * 结算系数变化 / 合同状态）、未签约拒绝、活动与竞价到期、防连点、旧档容忍。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function newGame() { const g = createGame(); load(g, 'delivery.js'); load(g, 'competition/rivals.js'); load(g, 'platform/platforms.js'); return g; }
function signedGame() { const g = newGame(); ev(g, `GAME.mut.platforms.signContract('meituan', {})`); return g; }
const exposure1 = (g) => ev(g, `platformState().storefronts.find(f => f.storeId === 1 && f.platformId === 'meituan').exposure`);

test('未签约拒绝：四动作 + 谈抽成全部 ok:false，现金与状态不动', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME_CASH');
  for (const expr of [
    `GAME.mut.platforms.setCampaign('meituan', 'manjian')`,
    `GAME.mut.platforms.placeBid('meituan', 6000)`,
    `GAME.mut.platforms.setDualPrice('meituan', 10)`,
    `GAME.mut.platforms.terminate('meituan')`,
    `GAME.mut.platforms.renegotiate('meituan')`,
  ]) {
    const r = ev(g, expr);
    expect(r.ok).toBe(false);
    expect(typeof r.reason).toBe('string');
  }
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'platformState().campaigns.length + platformState().bids.length')).toBe(0);
});

test('发活动：预算按线上店数×每店每天×天数真扣费，期内曝光抬高，连发拒绝不扣费', () => {
  const g = signedGame();
  const online = ev(g, `platformState().storefronts.filter(f => f.platformId === 'meituan' && f.status === '营业中').length`);
  expect(online).toBeGreaterThan(0);
  const cost = ev(g, `GAME.sel.platCampaignCost('meituan', 'manjian')`);
  expect(cost).toBe(online * 300 * 7); // 定案：满30减6，¥300/店/天 × 7 天
  const exp0 = exposure1(g), cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `GAME.mut.platforms.setCampaign('meituan', 'manjian')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - cost);
  expect(exposure1(g)).toBeCloseTo(exp0 * 1.18, 3); // 定案曝光 ×1.18
  // 分流份额真实变大（总量不变、平台切走更多）
  const split = ev(g, `GAME.sel.platSplitCounts(1, 100)`);
  expect(split.own + split.byPlatform.meituan + split.byPlatform.eleme).toBe(100);
  expect(split.byPlatform.meituan).toBeGreaterThan(split.own);
  // 防连点：活动在跑时再发一期拒绝且不扣费
  const r2 = ev(g, `GAME.mut.platforms.setCampaign('meituan', 'freedeliv')`);
  expect(r2.ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - cost);
});

test('活动到期自动结束：推进过 endDay 后状态已结束、曝光回落；提前结束同样回落且不退费', () => {
  const g = signedGame();
  const exp0 = exposure1(g);
  ev(g, `GAME.mut.platforms.setCampaign('meituan', 'freedeliv')`); // 5 天
  expect(exposure1(g)).toBeCloseTo(exp0 * 1.12, 3);
  ev(g, 'GAME.mut.time.advanceDays(5)');
  expect(ev(g, `platformState().campaigns[0].status`)).toBe('已结束');
  expect(ev(g, `platCampaignFactor('meituan')`)).toBe(1);
  expect(exposure1(g)).toBeCloseTo(exp0, 3); // 新店扶持期 14 天内，基线不变

  const g2 = signedGame();
  const cash0 = ev(g2, 'GAME_CASH');
  ev(g2, `GAME.mut.platforms.setCampaign('meituan', 'manjian')`);
  const cash1 = ev(g2, 'GAME_CASH');
  expect(cash1).toBeLessThan(cash0);
  const r = ev(g2, `GAME.mut.platforms.endCampaign('meituan')`);
  expect(r.ok).toBe(true);
  expect(ev(g2, 'GAME_CASH')).toBe(cash1); // 已投预算不退
  expect(ev(g2, `platCampaignFactor('meituan')`)).toBe(1);
});

test('竞价排名：真扣费、曝光上升、逐日衰减、生效期内拒绝叠加、到期失效', () => {
  const g = signedGame();
  const exp0 = exposure1(g), cash0 = ev(g, 'GAME_CASH'), day = ev(g, 'GAME.state.time.day');
  const r = ev(g, `GAME.mut.platforms.placeBid('meituan', 6000)`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 6000);
  // 定案：¥6,000 → 曝光 +12.5%，3 天衰减 全效 → 2/3 → 1/3 → 0
  expect(ev(g, `platBidFactor('meituan', ${day})`)).toBeCloseTo(1.125, 6);
  expect(ev(g, `platBidFactor('meituan', ${day + 1})`)).toBeCloseTo(1 + 0.125 * 2 / 3, 6);
  expect(ev(g, `platBidFactor('meituan', ${day + 2})`)).toBeCloseTo(1 + 0.125 / 3, 6);
  expect(ev(g, `platBidFactor('meituan', ${day + 3})`)).toBe(1);
  expect(exposure1(g)).toBeCloseTo(exp0 * 1.125, 3);
  const r2 = ev(g, `GAME.mut.platforms.placeBid('meituan', 12000)`);
  expect(r2.ok).toBe(false); // 防连点叠加
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 6000);
  ev(g, 'GAME.mut.time.advanceDays(3)');
  expect(ev(g, `platformState().bids[0].status`)).toBe('已结束');
  expect(exposure1(g)).toBeCloseTo(exp0, 3);
});

test('双价：+10% 每单应收抬高 10%、曝光打折；改回同价恢复；非法档位与同档拒绝', () => {
  const g = signedGame();
  const exp0 = exposure1(g);
  expect(ev(g, `GAME.mut.platforms.setDualPrice('meituan', 7)`).ok).toBe(false);
  const r = ev(g, `GAME.mut.platforms.setDualPrice('meituan', 10)`);
  expect(r.ok).toBe(true);
  expect(ev(g, `GAME.sel.platDualPricePct('meituan')`)).toBe(10);
  expect(exposure1(g)).toBeCloseTo(exp0 * 0.88, 3); // 定案曝光 ×0.88
  const o = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2 })`);
  expect(o.baseAmount).toBe(100);
  expect(o.amount).toBe(110);
  expect(o.merchantReceivable).toBe(110); // 毛利端真实抬高（食材成本仍按 100 算）
  expect(ev(g, `GAME.mut.platforms.setDualPrice('meituan', 10)`).ok).toBe(false); // 同档拒绝
  const expHigh = exposure1(g);
  expect(ev(g, `GAME.mut.platforms.setDualPrice('meituan', 0)`).ok).toBe(true);
  expect(ev(g, `platDualPriceFactor('meituan')`)).toBe(1);
  expect(exposure1(g)).toBeGreaterThan(expHigh); // 折扣撤掉（期间首单样本让履约分真实上升，不与 exp0 直比）
  const o2 = ev(g, `platRecordOrder(1, 'meituan', { amount: 100, distKm: 2 })`);
  expect(o2.amount).toBe(100);
});

test('提前解约：违约金按剩余整月×线上店×¥400 真扣，合同终止、线上店下线、订单停，未结款照常到账，可重新入驻', () => {
  const g = signedGame();
  ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 5, { amount: 100, distKm: 2 })`);
  const pending = ev(g, 'GAME.sel.platPendingSettle()');
  expect(pending).toBeGreaterThan(0);
  const online = ev(g, `platformState().storefronts.filter(f => f.platformId === 'meituan' && f.status === '营业中').length`);
  const penalty = ev(g, `GAME.sel.platTerminatePenalty('meituan')`);
  expect(penalty).toBe(12 * online * 400); // 刚签 12 个月：剩余 12 整月
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `GAME.mut.platforms.terminate('meituan')`);
  expect(r.ok).toBe(true);
  expect(r.penalty).toBe(penalty);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - penalty);
  expect(ev(g, `platformState().contracts[0].status`)).toBe('已解约');
  expect(ev(g, `platChannel('meituan').state`)).toBe('未入驻');
  expect(ev(g, `platformState().storefronts.filter(f => f.platformId === 'meituan' && f.status === '营业中').length`)).toBe(0);
  expect(ev(g, `platRecordOrder(1, 'meituan', { amount: 100 })`)).toBeNull(); // 该平台订单停
  expect(ev(g, `GAME.sel.platSplitCounts(1, 50).byPlatform.meituan`)).toBe(0);
  // 未结款仍按 T+7 到账
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g, 'GAME.sel.platPendingSettle()')).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - penalty + pending);
  // 重新入驻：旧线上店重新营业
  const c2 = ev(g, `GAME.mut.platforms.signContract('meituan', {})`);
  expect(c2.status).toBe('生效');
  expect(ev(g, `platformState().storefronts.filter(f => f.platformId === 'meituan' && f.status === '营业中').length`)).toBe(online);
});

test('谈抽成：筹码不够费用照付费率不动且 30 天冷却；近 30 天单量够 200 单谈成降 0.4 个百分点', () => {
  const g = signedGame();
  const rate0 = ev(g, `platActiveContract('meituan').commission`);
  const cash0 = ev(g, 'GAME_CASH');
  const r1 = ev(g, `GAME.mut.platforms.renegotiate('meituan')`);
  expect(r1.ok).toBe(true);
  expect(r1.success).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 3000);
  expect(ev(g, `platActiveContract('meituan').commission`)).toBe(rate0);
  const r2 = ev(g, `GAME.mut.platforms.renegotiate('meituan')`);
  expect(r2.ok).toBe(false); // 冷却期内拒绝、不再扣费
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 3000);

  const g2 = signedGame();
  ev(g2, `GAME.mut.platforms.generateOrders(1, 'meituan', 200, { amount: 100, distKm: 2 })`);
  const r3 = ev(g2, `GAME.mut.platforms.renegotiate('meituan')`);
  expect(r3.success).toBe(true);
  expect(ev(g2, `platActiveContract('meituan').commission`)).toBeCloseTo(rate0 - 0.4, 6);
  // 新单按新费率抽：技术服务费 = 应收 × 新费率
  const o = ev(g2, `platRecordOrder(1, 'meituan', { amount: 1000, distKm: 0 })`);
  expect(o.techFee).toBe(Math.round(1000 * (rate0 - 0.4) / 100));
});

test('现金不足整笔拒绝不落半账：活动 / 竞价 / 解约 / 谈抽成', () => {
  const g = signedGame();
  ev(g, 'GAME_CASH = 100');
  for (const expr of [
    `GAME.mut.platforms.setCampaign('meituan', 'manjian')`,
    `GAME.mut.platforms.placeBid('meituan', 6000)`,
    `GAME.mut.platforms.terminate('meituan')`,
    `GAME.mut.platforms.renegotiate('meituan')`,
  ]) expect(ev(g, expr).ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(100);
  expect(ev(g, `platActiveContract('meituan').status`)).toBe('生效'); // 付不起违约金合同照旧
  expect(ev(g, 'platformState().campaigns.length + platformState().bids.length')).toBe(0);
});

test('旧档容忍：缺双价 / 活动 / 竞价字段时 restore 补齐不抛错，已过期活动读档即收尾', () => {
  const g = signedGame();
  ev(g, `GAME.mut.platforms.setCampaign('meituan', 'manjian')`);
  ev(g, `(function(){ var st = platformState();
    st.campaigns[0].endDay = GAME.state.time.day - 1; // 模拟读档时活动已过期
    delete st.channels[0].dualPricePct;
    st.storefronts.forEach(f => { delete f.dualPricePct; delete f.dualPrice; });
    delete st.bids;
  })()`);
  ev(g, 'platformRestore()');
  expect(ev(g, `platformState().campaigns[0].status`)).toBe('已结束');
  expect(ev(g, `GAME.sel.platDualPricePct('meituan')`)).toBe(0);
  expect(ev(g, 'Array.isArray(platformState().bids)')).toBe(true);
  expect(ev(g, `platCampaignFactor('meituan')`)).toBe(1);
});
