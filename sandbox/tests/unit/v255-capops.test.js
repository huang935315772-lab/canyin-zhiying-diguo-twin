/* twin v2.55 · B 组资本运作深化：
 * 可转债（发行真进账、低息半年付息、转股只记本域份额账明示摊薄、
 * 到期还本、提前赎回付溢价、欠息重试）、股份回购（按估值真扣、
 * 库存股、注销明示每股分母、划给二期、上限与现金不够拒绝）、
 * 员工持股计划二期（设立费真扣、认购真进账、锁定期分批解锁、
 * 离职按原价回购、与期权/信托分开记）。
 * 全部玩家亲手开启，默认开局零变化；估值/持股/名单守卫读不到
 * 拒绝标暂无不编数；现金不够整笔拒绝零副作用。
 * 加载方式同 v254（createGame + vm 直载）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

function newGame() {
  const g = createGame(); // 开局第 214 天
  load(g, 'capops.js');
  /* 现金 ¥2,000万；注册资本 ¥1,000万 → 总份额 1,000万份；
   * 估值报告股权价值 ¥5亿 → 每份 ¥50，转股价 ¥60，二期认购价 ¥40 */
  ev(g, `GAME.state.money.cash = 20000000;
    GAME.state.capital = { equityStruct: { founderPct: 78, familyPct: 0, platformPct: 12,
      investorPct: 10, optionPoolPct: 0, employeePct: 0, regCapitalC: 1000000000 } };
    GAME.state.valuation = { reports: [{ dateLabel: '2026年12月',
      bridge: { equityC: 50000000000 }, synth: { midC: 48000000000 } }] };
    GAME.state.employees.list = [
      { name: '张三' }, { name: '李四' }, { name: '王五' }, { name: '赵六' } ];`);
  return g;
}

test('零变化：只读总览/渲染/日界不落键、不动现金', () => {
  const g = newGame();
  const ov = J(g, 'capopsOverview()');
  expect(ov.started).toBe(false);
  expect(ov.bonds).toEqual([]);
  expect(ov.esop2).toBeNull();
  expect(ov.valuationYuan).toBe(500000000);
  expect(ov.perShareC).toBe(5000);
  expect(ov.baseShares).toBe(10000000);
  expect(ev(g, 'capopsHTML()')).toContain('可转债');
  expect(J(g, 'capopsV255Tick(400)').changed).toBe(false);
  expect(ev(g, 'capopsRestore()')).toBe(false);
  expect(ev(g, 'GAME.state.capops')).toBeUndefined();
  expect(cash(g)).toBe(20000000);
});

test('可转债发行与付息转股：真进账、年息1.2%半年付、转股写回持股账明示摊薄', () => {
  const g = newGame();
  const r = J(g, 'GAME.mut.capops.issueBond(5000000)');
  expect(r.ok).toBe(true);
  expect(r.bond.maturityDay).toBe(214 + 1080);
  expect(r.bond.convPriceC).toBe(6000); // 每份估值 ¥50 上浮两成
  expect(r.couponHalfYuan).toBe(30000); // 500万×1.2%÷2，远低于普通债 4.2%
  expect(cash(g)).toBe(25000000); // 发行款真进账
  // 满半年前不能转股
  const early = J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('满半年');
  expect(J(g, 'capopsV255Tick(393)').changed).toBe(false);
  expect(cash(g)).toBe(25000000);
  ev(g, 'GAME.state.time.day = 394; capopsV255Tick(394);'); // 半年付息真扣
  expect(cash(g)).toBe(25000000 - 30000);
  expect(J(g, 'capopsV255Tick(394)').changed).toBe(false); // 幂等
  expect(cash(g)).toBe(24970000);
  const cv = J(g, `GAME.mut.capops.convertBond('${r.bond.id}')`);
  expect(cv.ok).toBe(true);
  expect(cv.shares).toBe(83333); // floor(500万÷¥60)
  expect(cv.dilutionPct).toBe(0.83);
  expect(cv.text).toContain('摊薄');
  expect(cash(g)).toBe(24970000); // 转股不用出现金
  const ov = J(g, 'capopsOverview()');
  expect(ov.bonds[0].status).toBe('已转股');
  expect(ov.convertedShares).toBe(83333);
  expect(ov.bondsOutstandingYuan).toBe(0);
  // 持股回写后：总份额增加、创始人被摊薄（详见 v256 用例）
  expect(ev(g, 'GAME.state.capital.equityStruct.totalShares')).toBe(10083333);
  expect(ev(g, 'GAME.state.capital.equityStruct.founderPct')).toBeLessThan(78);
  expect(ev(g, 'GAME.state.capital.equityStruct.shares.bondholder')).toBe(83333);
  expect(ev(g, 'capopsHTML()')).toContain('不能拿去市场上买卖');
});

test('可转债到期还本：六次付息后到期转待处理，老板选还本整笔真扣', () => {
  const g = newGame();
  const r = J(g, 'GAME.mut.capops.issueBond(5000000)');
  ev(g, 'GAME.state.time.day = 1294; capopsV255Tick(1294);'); // 到期日，含最后一期利息
  let ov = J(g, 'capopsOverview()');
  expect(ov.bonds[0].status).toBe('到期待处理');
  expect(ov.bonds[0].couponPaidYuan).toBe(180000); // 6×30000
  expect(cash(g)).toBe(25000000 - 180000);
  const rp = J(g, `GAME.mut.capops.repayBond('${r.bond.id}')`);
  expect(rp.ok).toBe(true);
  expect(rp.paidYuan).toBe(5000000);
  expect(cash(g)).toBe(25000000 - 180000 - 5000000);
  ov = J(g, 'capopsOverview()');
  expect(ov.bonds[0].status).toBe('已还本');
  // 到期前还本被拒、指去提前赎回
  const g2 = newGame();
  const r2 = J(g2, 'GAME.mut.capops.issueBond(5000000)');
  const early = J(g2, `GAME.mut.capops.repayBond('${r2.bond.id}')`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('提前赎回');
  expect(cash(g2)).toBe(25000000);
});

test('欠息重试与提前赎回溢价：现金不够记欠息不假装付，赎回付103%', () => {
  const g = newGame();
  J(g, 'GAME.mut.capops.issueBond(5000000)');
  ev(g, 'GAME.state.money.cash = 10000; capopsV255Tick(394);');
  let b = J(g, 'capopsOverview()').bonds[0];
  expect(b.couponOwedYuan).toBe(30000);
  expect(b.couponPaidYuan).toBe(0);
  expect(cash(g)).toBe(10000);
  ev(g, 'GAME.state.money.cash = 100000; capopsV255Tick(395);');
  b = J(g, 'capopsOverview()').bonds[0];
  expect(b.couponOwedYuan).toBe(0);
  expect(b.couponPaidYuan).toBe(30000);
  expect(cash(g)).toBe(70000);
  // 提前赎回：现金不够整笔拒绝零副作用
  const no = J(g, `GAME.mut.capops.redeemBond('${b.id}')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('现金不够');
  expect(cash(g)).toBe(70000);
  expect(J(g, 'capopsOverview()').bonds[0].status).toBe('存续');
  ev(g, 'GAME.state.money.cash = 10000000;');
  const rd = J(g, `GAME.mut.capops.redeemBond('${b.id}')`);
  expect(rd.ok).toBe(true);
  expect(rd.premiumYuan).toBe(150000); // 500万×3%
  expect(rd.paidYuan).toBe(5150000);
  expect(cash(g)).toBe(10000000 - 5150000);
  expect(J(g, 'capopsOverview()').bonds[0].status).toBe('已提前赎回');
});

test('估值读不到三件事都拒绝标暂无不落键；发行超估值一半拒绝', () => {
  const g = newGame();
  ev(g, 'GAME.state.valuation = null;');
  for (const code of ['GAME.mut.capops.issueBond(5000000)',
                      'GAME.mut.capops.buyback(10000)',
                      'GAME.mut.capops.setupEsop2({poolShares:100000})']) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('暂无');
  }
  expect(ev(g, 'GAME.state.capops')).toBeUndefined();
  expect(cash(g)).toBe(20000000);
  expect(ev(g, 'capopsHTML()')).toContain('公司估值眼下暂无');
  // 估值只有 ¥800万时，一半上限 ¥400万，¥500万发行被拒
  const g2 = newGame();
  ev(g2, 'GAME.state.valuation.reports[0].bridge.equityC = 800000000;');
  const r2 = J(g2, 'GAME.mut.capops.issueBond(5000000)');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('估值的一半');
  expect(ev(g2, 'GAME.state.capops')).toBeUndefined();
  expect(cash(g2)).toBe(20000000);
});

test('股份回购与注销：按估值真扣记库存股，注销明示每股分母，上限与现金拦截', () => {
  const g = newGame();
  const over = J(g, 'GAME.mut.capops.buyback(1000001)'); // 超总份额一成
  expect(over.ok).toBe(false);
  expect(over.reason).toContain('一成');
  expect(ev(g, 'GAME.state.capops')).toBeUndefined();
  const r = J(g, 'GAME.mut.capops.buyback(10000)');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(500000); // 10000份×¥50
  expect(cash(g)).toBe(19500000);
  let ov = J(g, 'capopsOverview()');
  expect(ov.treasuryShares).toBe(10000);
  expect(ov.totalBoughtShares).toBe(10000);
  const cx = J(g, 'GAME.mut.capops.cancelTreasury(4000)');
  expect(cx.ok).toBe(true);
  expect(cx.text).toContain('分母');
  expect(cx.text).toContain('9,996,000'); // 总份额 1000万注销4000后（库存还剩6000，分母 9,990,000）
  expect(cash(g)).toBe(19500000); // 注销本身不动现金
  ov = J(g, 'capopsOverview()');
  expect(ov.treasuryShares).toBe(6000);
  expect(ov.cancelledShares).toBe(4000);
  // 注销写回持股账：总份额减少，创始人占比随重算（回购时先降、注销后回升）
  expect(ev(g, 'GAME.state.capital.equityStruct.totalShares')).toBe(9996000);
  expect(ev(g, 'GAME.state.capital.equityStruct.shares.treasury')).toBe(6000);
  // 现金不够整笔拒绝零副作用
  ev(g, 'GAME.state.money.cash = 100000;');
  const no = J(g, 'GAME.mut.capops.buyback(10000)');
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('现金不够');
  expect(cash(g)).toBe(100000);
  expect(J(g, 'capopsOverview()').treasuryShares).toBe(6000);
});

test('库存股划给二期：池子做大、份额来源明示，不动现金', () => {
  const g = newGame();
  J(g, 'GAME.mut.capops.buyback(10000)'); // 现金 1950万，库存 10000 份
  const before = J(g, 'GAME.mut.capops.allocateTreasuryToEsop2(10000)');
  expect(before.ok).toBe(false); // 二期还没设立
  expect(before.reason).toContain('还没设立');
  J(g, 'GAME.mut.capops.setupEsop2({poolShares:100000})');
  const cashAfterSetup = cash(g);
  const r = J(g, 'GAME.mut.capops.allocateTreasuryToEsop2(10000)');
  expect(r.ok).toBe(true);
  expect(r.poolShares).toBe(110000);
  expect(cash(g)).toBe(cashAfterSetup);
  const ov = J(g, 'capopsOverview()');
  expect(ov.treasuryShares).toBe(0);
  expect(ov.esop2.treasuryBackedShares).toBe(10000);
  expect(ev(g, 'capopsHTML()')).toContain('划进来的库存股');
});

test('二期设立认购与分批解锁：设立费真扣、认购真进账、锁一年三批解', () => {
  const g = newGame();
  const r = J(g, 'GAME.mut.capops.setupEsop2({poolShares:100000})');
  expect(r.ok).toBe(true);
  expect(r.priceC).toBe(4000); // 每份估值 ¥50 的八折
  expect(cash(g)).toBe(20000000 - 80000);
  const sub = J(g, `GAME.mut.capops.subscribeEsop2('张三', 10000)`);
  expect(sub.ok).toBe(true);
  expect(sub.paidYuan).toBe(400000);
  expect(cash(g)).toBe(20000000 - 80000 + 400000);
  // 超池认购拒绝零副作用
  const over = J(g, `GAME.mut.capops.subscribeEsop2('李四', 100000)`);
  expect(over.ok).toBe(false);
  expect(over.reason).toContain('还剩');
  expect(cash(g)).toBe(20320000);
  // 不在名单拒绝
  expect(J(g, `GAME.mut.capops.subscribeEsop2('路人', 1000)`).ok).toBe(false);
  ev(g, 'capopsV255Tick(573)'); // 锁定期内
  expect(J(g, 'capopsOverview()').esop2.members[0].unlockedShares).toBe(0);
  ev(g, 'capopsV255Tick(574)'); // 满一年解四成
  expect(J(g, 'capopsOverview()').esop2.members[0].unlockedShares).toBe(4000);
  ev(g, 'capopsV255Tick(754)'); // 再半年累计七成
  expect(J(g, 'capopsOverview()').esop2.members[0].unlockedShares).toBe(7000);
  ev(g, 'capopsV255Tick(934)'); // 全部解锁
  const m = J(g, 'capopsOverview()').esop2.members[0];
  expect(m.unlockedShares).toBe(10000);
  expect(J(g, 'capopsV255Tick(934)').changed).toBe(false); // 幂等
  expect(cash(g)).toBe(20320000); // 解锁不动现金
  // 离职按原认购价买回（v2.81：在职不能按离职回购，先真离职再补办）
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(e => e.name !== '张三')`);
  const lv = J(g, `GAME.mut.capops.esop2Leave('张三')`);
  expect(lv.ok).toBe(true);
  expect(lv.paidYuan).toBe(400000);
  expect(cash(g)).toBe(20320000 - 400000);
  const ov = J(g, 'capopsOverview()');
  expect(ov.esop2.subscribedShares).toBe(0);
  expect(ov.esop2.availableShares).toBe(100000); // 份额回池
  expect(ov.esop2.members[0].status).toBe('已离职回购');
});

test('二期离职自动回购：名单消失日界买回，现金不够记待回购重试', () => {
  const g = newGame();
  ev(g, `GAME.mut.capops.setupEsop2({poolShares:100000});
    GAME.mut.capops.subscribeEsop2('李四', 10000);
    GAME.state.employees.list = GAME.state.employees.list.filter(e => e.name !== '李四');
    GAME.state.money.cash = 100000; capopsV255Tick(215);`);
  let ov = J(g, 'capopsOverview()');
  expect(ov.esop2.members[0].status).toBe('待回购');
  expect(cash(g)).toBe(100000); // 没假装付了
  ev(g, 'GAME.state.money.cash = 500000; capopsV255Tick(216);');
  ov = J(g, 'capopsOverview()');
  expect(ov.esop2.members[0].status).toBe('已离职回购');
  expect(ov.esop2.totalRepurchasedYuan).toBe(400000);
  expect(cash(g)).toBe(100000);
  // 设立费现金不够整笔拒绝不落键
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 50000;');
  const r2 = J(g2, 'GAME.mut.capops.setupEsop2({poolShares:100000})');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('现金不够');
  expect(ev(g2, 'GAME.state.capops')).toBeUndefined();
  expect(cash(g2)).toBe(50000);
});

test('旧档 restore 自愈：残缺字段补齐、坏行剔除，补齐后照常推进', () => {
  const g = newGame();
  ev(g, `GAME.state.capops = {
    bonds: [{ principalYuan: 5000000, issueDay: 214, nextCouponDay: 394, convPriceC: 6000 },
            { principalYuan: -1 }, '坏行'],
    buybacks: [{ shares: 10000, priceC: 5000 }, { shares: 0 }],
    treasuryShares: 10000, cancelledShares: '坏的',
    esop2: { setupDay: 214, poolShares: 100000, priceC: 4000, subscribedShares: 999999,
             members: [{ name: '张三', shares: 10000 }, { name: 42 }] },
    log: '坏的' };`);
  expect(ev(g, 'capopsRestore()')).toBe(true);
  const ov = J(g, 'capopsOverview()');
  expect(ov.bonds.length).toBe(1);
  expect(ov.bonds[0].status).toBe('存续');
  expect(ov.bonds[0].maturityDay).toBe(214 + 1080);
  expect(ov.buybacks.length).toBe(1);
  expect(ov.treasuryShares).toBe(10000);
  expect(ov.cancelledShares).toBe(0);
  expect(ov.esop2.subscribedShares).toBe(10000); // 以成员账为准重算
  expect(ov.esop2.members.length).toBe(1);
  ev(g, 'capopsV255Tick(394)'); // 半年付息 30000 真扣
  expect(cash(g)).toBe(20000000 - 30000);
  expect(J(g, 'capopsOverview()').bonds[0].couponPaidYuan).toBe(30000);
});

test('HTML 无禁词、按钮直调 GAME.mut.capops、三笔账分开明示', () => {
  const g = newGame();
  ev(g, `GAME.mut.capops.issueBond(5000000);
    GAME.mut.capops.buyback(10000);
    GAME.mut.capops.setupEsop2({poolShares:100000});
    GAME.mut.capops.subscribeEsop2('张三', 10000);`);
  const html = ev(g, 'capopsHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('GAME.mut.capops.issueBond');
  expect(html).toContain('GAME.mut.capops.convertBond');
  expect(html).toContain('GAME.mut.capops.buyback');
  expect(ev(newGame(), 'capopsHTML()')).toContain('GAME.mut.capops.setupEsop2');
  expect(html).toContain('GAME.mut.capops.subscribeEsop2');
  expect(html).toContain('三笔不同的账');
  expect(html).toContain('员工持股信托');
  expect(ev(g, 'typeof GAME.mut.capops.esop2Leave')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.capopsOverview')).toBe('function');
});
