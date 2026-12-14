/* twin v2.56 · 持股结构回写：
 * 转股新份额进持股结构（总份额增、债主入账、原股东摊薄、占比
 * 恒 100%、创始人跌破 51% 明示不拦截）、回购按比例进库存股、
 * 注销总份额真减少、划给二期与二期认购新发不双计、持股视图
 * （份额/占比/变动记录，读不到标暂无）、旧档补记一次不重放、
 * 默认开局零变化。份额全整数，占比由整数份额算。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const eqOf = g => J(g, 'GAME.state.capital.equityStruct');
const holder = (ov, key) => ov.equity.holders.find(h => h.key === key);
function expectPctSum100(ov) {
  const units = ov.equity.holders.reduce((sum, h) => sum + Math.round(h.pct * 10000), 0);
  expect(units).toBe(1000000); // 0.0001% 单位合计恒 100%
  expect(ov.equity.totalPct).toBe(100);
  const shares = ov.equity.holders.reduce((sum, h) => sum + h.shares, 0);
  expect(shares).toBe(ov.equity.totalShares);
}

function newGame(founderPct = 78) {
  const g = createGame(); // 开局第 214 天
  load(g, 'capops.js');
  /* 现金 ¥5,000万；注册资本 ¥1,000万 → 总份额 1,000万份；
   * 估值 ¥5亿 → 每份 ¥50，转股价 ¥60，二期认购价 ¥40 */
  ev(g, `GAME.state.money.cash = 50000000;
    GAME.state.capital = { equityStruct: { founderPct: ${founderPct}, familyPct: 0,
      platformPct: ${88 - founderPct}, investorPct: 12, optionPoolPct: 0, employeePct: 0,
      regCapitalC: 1000000000,
      history: [{ day: 214, kind: '开局', note: '开局持股' }] } };
    GAME.state.valuation = { reports: [{ dateLabel: '2026年12月',
      bridge: { equityC: 50000000000 }, synth: { midC: 48000000000 } }] };
    GAME.state.employees.list = [
      { name: '张三' }, { name: '李四' }, { name: '王五' }, { name: '赵六' } ];`);
  return g;
}

test('零变化：没做资本运作持股不变，只读视图/渲染/日界不落键不动账', () => {
  const g = newGame();
  const before = ev(g, 'JSON.stringify(GAME.state.capital.equityStruct)');
  const ov = J(g, 'capopsOverview()');
  expect(ov.equity.available).toBe(true);
  expect(ov.equity.totalShares).toBe(10000000);
  expect(holder(ov, 'founder')).toMatchObject({ shares: 7800000, pct: 78 });
  expect(holder(ov, 'platform').shares).toBe(1000000);
  expect(holder(ov, 'investor').shares).toBe(1200000);
  expect(ov.equity.history).toEqual([]);
  expectPctSum100(ov);
  expect(ev(g, 'capopsHTML()')).toContain('持股结构');
  expect(ev(g, 'capopsHTML()')).toContain('合计');
  expect(J(g, 'capopsV255Tick(400)').changed).toBe(false);
  expect(ev(g, 'capopsRestore()')).toBe(false);
  expect(ev(g, 'GAME.state.capops')).toBeUndefined();
  expect(ev(g, 'JSON.stringify(GAME.state.capital.equityStruct)')).toBe(before);
  expect(cash(g)).toBe(50000000);
});

test('转股回写：总份额增、债主入账、原股东摊薄、恒100%、每份价与分红占比随之更新', () => {
  const g = newGame();
  const r = J(g, 'GAME.mut.capops.issueBond(5000000)');
  ev(g, 'GAME.state.time.day = 394; capopsV255Tick(394);');
  const cv = J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
  expect(cv.ok).toBe(true);
  expect(cv.shares).toBe(83333);
  expect(cv.equitySynced).toBe(true);
  expect(cv.totalSharesAfter).toBe(10083333);
  expect(cv.founderPctBefore).toBe(78);
  expect(cv.founderPctAfter).toBeGreaterThan(77.35);
  expect(cv.founderPctAfter).toBeLessThan(77.36);
  expect(cv.controlWarning).toBe(false);
  expect(cv.text).toContain('写进持股结构');
  expect(cv.text).toContain('分红按新占比分');
  const eq = eqOf(g);
  expect(eq.totalShares).toBe(10083333);
  expect(eq.regCapitalC).toBe(1008333300); // 注册资本随总份额走
  expect(eq.shares.founder).toBe(7800000); // 创始人份额没变，占比被摊薄
  expect(eq.shares.bondholder).toBe(83333);
  expect(eq.founderPct).toBe(cv.founderPctAfter); // 分红读的就是这个占比
  expect(eq.bondholderPct).toBeGreaterThan(0.82);
  expect(eq.history.some(x => x.kind === '转股' && x.shares === 83333)).toBe(true);
  const ov = J(g, 'capopsOverview()');
  expectPctSum100(ov);
  expect(holder(ov, 'bondholder').shares).toBe(83333);
  expect(ov.perShareC).toBe(4959); // ¥5亿 ÷ 10,083,333 份，不双计
  expect(ov.equity.history.map(x => x.kind)).toEqual(['转股']);
  // 重复 restore / 日界不重放，不双计
  const histLen = eq.history.length;
  expect(ev(g, 'capopsRestore()')).toBe(true);
  ev(g, 'capopsV255Tick(395);');
  expect(eqOf(g).totalShares).toBe(10083333);
  expect(eqOf(g).history.length).toBe(histLen);
});

test('创始人跌破51%：转股不强行拦截，但明示控股风险', () => {
  const g = newGame(52); // 创始人 52%、平台 36%、投资人 12%
  const r = J(g, 'GAME.mut.capops.issueBond(20000000)');
  expect(r.ok).toBe(true);
  ev(g, 'GAME.state.time.day = 394; capopsV255Tick(394);');
  const cv = J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
  expect(cv.ok).toBe(true); // 不拦截
  expect(cv.shares).toBe(333333);
  expect(cv.founderPctAfter).toBeLessThan(51);
  expect(cv.founderPctAfter).toBeGreaterThan(50.3);
  expect(cv.controlWarning).toBe(true);
  expect(cv.text).toContain('跌破 51% 控股线');
  expect(cv.text).toContain('没有强行拦下');
  const ov = J(g, 'capopsOverview()');
  expect(ov.equity.controlWarning).toBe(true);
  expectPctSum100(ov);
  expect(ev(g, 'capopsHTML()')).toContain('已跌破 51% 控股线');
});

test('回购进库存股、注销回写：总份额真减少、占比重算恒100%、每股分母一致', () => {
  const g = newGame();
  const bb = J(g, 'GAME.mut.capops.buyback(100000)'); // 1%，花 ¥500万
  expect(bb.ok).toBe(true);
  expect(bb.totalSharesAfter).toBe(10000000); // 回购总份额不变
  expect(bb.founderPctAfter).toBe(77.22); // 按比例买回，创始人份额 7,722,000
  let ov = J(g, 'capopsOverview()');
  expect(holder(ov, 'treasury')).toMatchObject({ shares: 100000, pct: 1 });
  expect(holder(ov, 'founder').shares).toBe(7722000);
  expect(ov.equity.outstandingShares).toBe(9900000); // 每股收益/净资产分母
  expect(ov.perShareC).toBe(5051); // ¥5亿 ÷ 990万份，与每股分母同一口径
  expectPctSum100(ov);

  const cx = J(g, 'GAME.mut.capops.cancelTreasury(40000)');
  expect(cx.ok).toBe(true);
  expect(cx.totalSharesAfter).toBe(9960000);
  expect(cx.outstandingAfter).toBe(9900000);
  expect(cx.text).toContain('合计仍是 100%');
  ov = J(g, 'capopsOverview()');
  expect(holder(ov, 'treasury').shares).toBe(60000);
  expect(holder(ov, 'founder').pct).toBeGreaterThan(77.22);
  expect(holder(ov, 'founder').pct).toBeLessThan(78);
  expectPctSum100(ov);
  expect(eqOf(g).regCapitalC).toBe(996000000);

  const cx2 = J(g, 'GAME.mut.capops.cancelTreasury(60000)');
  expect(cx2.totalSharesAfter).toBe(9900000);
  ov = J(g, 'capopsOverview()');
  expect(holder(ov, 'founder').pct).toBe(78); // 库存全注销，占比回到回购前
  expect(holder(ov, 'treasury').shares).toBe(0);
  expectPctSum100(ov);
  expect(ov.equity.history.map(x => x.kind)).toEqual(['回购', '注销', '注销']);
});

test('划给二期与二期认购：划转入账、认购先顶库存股不双发、超出才新发', () => {
  const g = newGame();
  J(g, 'GAME.mut.capops.buyback(10000)');
  J(g, 'GAME.mut.capops.setupEsop2({poolShares:100000})');
  const al = J(g, 'GAME.mut.capops.allocateTreasuryToEsop2(10000)');
  expect(al.ok).toBe(true);
  expect(al.totalSharesAfter).toBe(10000000);
  let ov = J(g, 'capopsOverview()');
  expect(holder(ov, 'treasury').shares).toBe(0);
  expect(holder(ov, 'esop2').shares).toBe(10000);
  expectPctSum100(ov);

  const sub1 = J(g, `GAME.mut.capops.subscribeEsop2('张三', 10000)`);
  expect(sub1.issuedShares).toBe(0); // 用划入的库存股顶，不新发
  ov = J(g, 'capopsOverview()');
  expect(ov.equity.totalShares).toBe(10000000);
  expect(holder(ov, 'esop2').shares).toBe(10000);

  const sub2 = J(g, `GAME.mut.capops.subscribeEsop2('李四', 10000)`);
  expect(sub2.issuedShares).toBe(10000); // 顶不住的才新发
  expect(sub2.totalSharesAfter).toBe(10010000);
  ov = J(g, 'capopsOverview()');
  expect(holder(ov, 'esop2').shares).toBe(20000);
  expectPctSum100(ov);
  expect(ov.equity.history.map(x => x.kind)).toEqual(['回购', '划转', '二期认购']);

  // 离职回购：份额回池仍记二期名下，总份额不变（v2.81 先真离职再补办）
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(e => e.name !== '李四')`);
  const lv = J(g, `GAME.mut.capops.esop2Leave('李四')`);
  expect(lv.ok).toBe(true);
  ov = J(g, 'capopsOverview()');
  expect(ov.equity.totalShares).toBe(10010000);
  expect(holder(ov, 'esop2').shares).toBe(20000);
  expectPctSum100(ov);
});

test('旧档补记：此前转股/回购/注销/划转 restore 时一次性写回，重复不重放', () => {
  const g = newGame();
  ev(g, `GAME.state.capops = {
    bonds: [{ id: 'cb-1', principalYuan: 5000000, issueDay: 214, maturityDay: 1294,
      convPriceC: 6000, nextCouponDay: 394, status: '已转股', convertedShares: 83333 }],
    buybacks: [{ id: 'bb-1', day: 214, shares: 20000, priceC: 5000, costYuan: 1000000 }],
    treasuryShares: 6000, treasuryCostYuan: 300000, cancelledShares: 4000,
    totalBoughtShares: 20000, convertedShares: 83333,
    esop2: { setupDay: 214, poolShares: 110000, priceC: 4000, subscribedShares: 10000,
      treasuryBackedShares: 10000, totalSubscribedYuan: 400000,
      members: [{ name: '张三', shares: 10000, paidYuan: 400000, status: '在职持有' }] },
    log: [], lastDay: 214, lastTickDay: 214, seq: 2 };`);
  expect(ev(g, 'capopsRestore()')).toBe(true);
  const ov = J(g, 'capopsOverview()');
  expect(ov.equity.totalShares).toBe(10000000 - 4000 + 83333);
  expect(holder(ov, 'bondholder').shares).toBe(83333);
  expect(holder(ov, 'treasury').shares).toBe(6000);
  expect(holder(ov, 'esop2').shares).toBe(10000);
  expect(holder(ov, 'founder').shares).toBe(7800000 - 15600); // 回购按比例
  expectPctSum100(ov);
  expect(ov.equity.history.map(x => x.kind)).toEqual(['回购', '注销', '划转', '转股']);
  const histLen = eqOf(g).history.length;
  expect(ev(g, 'capopsRestore()')).toBe(true);
  ev(g, 'capopsV255Tick(300);');
  expect(eqOf(g).totalShares).toBe(10079333);
  expect(eqOf(g).history.length).toBe(histLen);
});

test('持股账读不到：转股先记本域标暂无，读得到后补记；视图标暂无不编数', () => {
  const g = newGame();
  const r = J(g, 'GAME.mut.capops.issueBond(5000000)');
  ev(g, 'GAME.state.capital = null; GAME.state.time.day = 394; capopsV255Tick(394);');
  let ov = J(g, 'capopsOverview()');
  expect(ov.equity.available).toBe(false);
  expect(ov.equity.holders).toEqual([]);
  expect(ev(g, 'capopsHTML()')).toContain('持股账眼下暂无');
  const cv = J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
  expect(cv.ok).toBe(true);
  expect(cv.equitySynced).toBe(false);
  expect(cv.text).toContain('暂无');
  expect(cv.text).toContain('补记');
  // 持股账回来后补记进去
  ev(g, `GAME.state.capital = { equityStruct: { founderPct: 78, familyPct: 0, platformPct: 10,
    investorPct: 12, optionPoolPct: 0, employeePct: 0, regCapitalC: 1000000000, history: [] } };`);
  expect(ev(g, 'capopsRestore()')).toBe(true);
  ov = J(g, 'capopsOverview()');
  expect(ov.equity.totalShares).toBe(10083333);
  expect(holder(ov, 'bondholder').shares).toBe(83333);
  expectPctSum100(ov);
});

test('防串档：换一份持股账并清掉资本运作记录，不会把旧变动重放到新账上', () => {
  const g = newGame();
  const r = J(g, 'GAME.mut.capops.issueBond(5000000)');
  ev(g, 'GAME.state.time.day = 394; capopsV255Tick(394);');
  J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
  expect(eqOf(g).totalShares).toBe(10083333);
  ev(g, `delete GAME.state.capops;
    GAME.state.capital = { equityStruct: { founderPct: 78, familyPct: 0, platformPct: 10,
      investorPct: 12, optionPoolPct: 0, employeePct: 0, regCapitalC: 1000000000, history: [] } };`);
  expect(ev(g, 'capopsRestore()')).toBe(false);
  const ov = J(g, 'capopsOverview()');
  expect(ov.equity.totalShares).toBe(10000000);
  expect(holder(ov, 'founder').pct).toBe(78);
  expect(holder(ov, 'bondholder').shares).toBe(0);
  expect(ov.equity.history).toEqual([]);
});

test('界面：持股表与变动记录齐全、无禁词、未上市不假装上市', () => {
  const g = newGame();
  const r = J(g, 'GAME.mut.capops.issueBond(5000000)');
  ev(g, 'GAME.state.time.day = 394; capopsV255Tick(394);');
  J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
  J(g, 'GAME.mut.capops.buyback(10000)');
  const html = ev(g, 'capopsHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('可转债转股股东');
  expect(html).toContain('库存股（公司持有）');
  expect(html).toContain('合计');
  expect(html).toContain('100%');
  expect(html).toContain('转股');
  expect(html).toContain('回购');
  expect(html).toContain('还没上市');
  expect(html).toContain('不能拿去市场上买卖');
  expect(ev(g, 'typeof GAME.sel.capopsEquityView')).toBe('function');
});

test('资本账联动：转股后资本那边持股拆分含转股股东且合计恒100', () => {
  const g = createGameWithNewMods();
  load(g, 'capops.js');
  ev(g, `capState(); GAME.state.money.cash = 50000000;
    GAME.state.valuation = { reports: [{ dateLabel: '2026年12月',
      bridge: { equityC: 50000000000 } }] };`);
  const r = J(g, 'GAME.mut.capops.issueBond(5000000)');
  expect(r.ok).toBe(true);
  ev(g, 'GAME.state.time.day += 180; capopsV255Tick(GAME.state.time.day);');
  const cv = J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
  expect(cv.ok).toBe(true);
  const bd = J(g, 'capEsopOverview().breakdown');
  expect(bd.bondholderPct).toBeGreaterThan(0.82);
  expect(bd.founderPct).toBeLessThan(78);
  expect(bd.totalPct).toBe(100);
});
