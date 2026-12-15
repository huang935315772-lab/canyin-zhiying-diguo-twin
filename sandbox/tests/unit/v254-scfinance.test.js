/* twin v2.54 · B 组供应链金融深化：
 * 供应商票据（开票延期、到期真扣、逾期罚息真扣、贴现只展示）、
 * 加盟商贷款担保（担保费按季真进账、违约代偿真扣、分期追偿、
 * 总额封顶与现金挂钩）、员工持股信托（设立费/每月计提真扣进池、
 * 分红进池再分配、离职回池、池与公司现金分清）。
 * 全部玩家亲手开启，默认开局零变化；守卫读不到拒绝/标暂无不编数；
 * 现金不够整笔拒绝零副作用。加载方式同 v253（createGame + vm 直载）。 */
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
  load(g, 'scfinance.js');
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.kitchen = { suppliers: [
      { id: 'sup1', name: '华南食材', rel: 70, priceIdx: 1 },
      { id: 'sup2', name: '珠江冷链', rel: 99, priceIdx: 1 } ] };
    GAME.state.franchise = { stores: [
      { id: 'FRS1', name: '行无疆·客村加盟店', state: '营业中', arrears: 0, estRev: 120000, inspectAvg: 85, inspectCount: 3 },
      { id: 'FRS2', name: '行无疆·番禺加盟店', state: '营业中', arrears: 0, estRev: 90000, inspectAvg: 80, inspectCount: 2 } ] };
    GAME.state.employees.list = [
      { name: '张三' }, { name: '李四' }, { name: '王五' }, { name: '赵六' } ];
    GAME.state.capital = { equityStruct: { founderPct: 78, platformPct: 12, investorPct: 10,
      familyPct: 0, optionPoolPct: 1, employeePct: 0.5 } };`);
  return g;
}

test('零变化：只读总览/渲染/日界不落键、不动现金', () => {
  const g = newGame();
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.started).toBe(false);
  expect(ov.notes).toEqual([]);
  expect(ov.trust).toBeNull();
  expect(ov.suppliers.length).toBe(2);
  expect(ov.franchiseStores.length).toBe(2);
  expect(ev(g, 'scfinanceHTML()')).toContain('供应商票据');
  expect(J(g, 'scfinanceV254Tick(300)').changed).toBe(false);
  expect(ev(g, 'scfinanceRestore()')).toBe(false);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('开票延期：当场不动现金、关系+2 采购价不动，到期整笔真扣且幂等', () => {
  const g = newGame();
  const r = J(g, `GAME.mut.scfinance.issueNote('sup1', 100000, 90)`);
  expect(r.ok).toBe(true);
  expect(r.note.dueDay).toBe(304);
  expect(r.discountPreviewYuan).toBe(99137); // 贴现参考只展示
  expect(cash(g)).toBe(1000000); // 延期付款，开票不付钱
  expect(ev(g, 'GAME.state.kitchen.suppliers[0].rel')).toBe(72);
  expect(ev(g, 'GAME.state.kitchen.suppliers[0].priceIdx')).toBe(1);
  expect(J(g, 'scfinanceV254Tick(303)').changed).toBe(false);
  expect(cash(g)).toBe(1000000);
  expect(J(g, 'scfinanceV254Tick(304)').changed).toBe(true);
  expect(cash(g)).toBe(900000); // 到期整笔真扣
  expect(J(g, 'scfinanceOverview()').notes[0].status).toBe('已兑付');
  expect(J(g, 'scfinanceV254Tick(304)').changed).toBe(false); // 幂等
  expect(cash(g)).toBe(900000);
});

test('逾期罚息：到期现金不够记逾期，罚息先真扣，宽裕后连票面整笔了结', () => {
  const g = newGame();
  ev(g, `GAME.mut.scfinance.issueNote('sup1', 100000, 90);
    GAME.state.money.cash = 10000;`);
  ev(g, 'scfinanceV254Tick(304)'); // 到期日：现金不够整笔
  let n = J(g, 'scfinanceOverview()').notes[0];
  expect(n.status).toBe('逾期');
  expect(n.penaltyOwedYuan).toBe(0);
  expect(cash(g)).toBe(10000);
  ev(g, 'scfinanceV254Tick(305)'); // 逾期一天罚息 100000×万分之五=50，先真扣
  n = J(g, 'scfinanceOverview()').notes[0];
  expect(n.penaltyPaidYuan).toBe(50);
  expect(n.penaltyOwedYuan).toBe(0);
  expect(cash(g)).toBe(9950);
  ev(g, 'GAME.state.money.cash = 200000; scfinanceV254Tick(306);');
  n = J(g, 'scfinanceOverview()').notes[0]; // 又一天罚息 50，整笔 100050 了结
  expect(n.status).toBe('已兑付');
  expect(n.penaltyPaidYuan).toBe(100);
  expect(cash(g)).toBe(99950);
});

test('票据守卫与上限：名单读不到拒绝不落键，超现金一倍半拒绝零副作用', () => {
  const g = newGame();
  ev(g, 'GAME.state.kitchen = null;');
  const r1 = J(g, `GAME.mut.scfinance.issueNote('sup1', 100000, 90)`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('读不到');
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, 'scfinanceHTML()')).toContain('供应商名单眼下暂无');
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 100000;'); // 上限 150000
  expect(J(g2, `GAME.mut.scfinance.issueNote('sup1', 100000, 90)`).ok).toBe(true);
  const r2 = J(g2, `GAME.mut.scfinance.issueNote('sup2', 100000, 180)`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('上限');
  expect(J(g2, 'scfinanceOverview()').notes.length).toBe(1);
  expect(ev(g2, 'GAME.state.kitchen.suppliers[1].rel')).toBe(99); // 没开成，关系不动
  expect(cash(g2)).toBe(100000);
});

test('担保费按季真进账：年化 1.5%，每季担保额×1.5%÷4', () => {
  const g = newGame();
  const r = J(g, `GAME.mut.scfinance.signGuarantee('FRS1', 200000)`);
  expect(r.ok).toBe(true);
  expect(r.feePerQuarterYuan).toBe(750);
  expect(cash(g)).toBe(1000000); // 签约当场不动现金
  ev(g, 'scfinanceV254Tick(303)');
  expect(cash(g)).toBe(1000000);
  ev(g, 'scfinanceV254Tick(304)'); // 满一季收 750
  expect(cash(g)).toBe(1000750);
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.guarantees[0].feePaidYuan).toBe(750);
  expect(ov.guarantees[0].status).toBe('担保中');
  expect(J(g, 'scfinanceV254Tick(304)').changed).toBe(false);
  expect(cash(g)).toBe(1000750);
});

test('担保封顶拦截：合计超现金一半整笔拒绝零副作用，名单读不到标暂无', () => {
  const g = newGame(); // 现金 100 万，上限 50 万
  expect(J(g, `GAME.mut.scfinance.signGuarantee('FRS1', 400000)`).ok).toBe(true);
  const r = J(g, `GAME.mut.scfinance.signGuarantee('FRS2', 200000)`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('上限');
  expect(J(g, 'scfinanceOverview()').guarantees.length).toBe(1);
  expect(cash(g)).toBe(1000000);
  const g2 = newGame();
  ev(g2, 'GAME.state.franchise = null;');
  const r2 = J(g2, `GAME.mut.scfinance.signGuarantee('FRS1', 200000)`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('暂无');
  expect(ev(g2, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g2, 'scfinanceHTML()')).toContain('加盟店名单眼下暂无');
});

test('违约代偿与追偿：欠款压过担保额三成认定违约，整笔代偿后分 6 期追回', () => {
  const g = newGame();
  ev(g, `GAME.mut.scfinance.signGuarantee('FRS1', 200000);
    GAME.state.franchise.stores[0].arrears = 80000;`); // ≥ 200000×30%
  ev(g, 'scfinanceV254Tick(304)'); // 先收季费 750，再违约代偿 200000
  expect(cash(g)).toBe(1000000 + 750 - 200000);
  let gu = J(g, 'scfinanceOverview()').guarantees[0];
  expect(gu.status).toBe('已代偿追偿中');
  expect(gu.compensatedYuan).toBe(200000);
  expect(gu.recoveryLeftYuan).toBe(200000);
  ev(g, 'scfinanceV254Tick(334)'); // 第一期追偿 ceil(200000/6)=33334
  expect(cash(g)).toBe(1000000 + 750 - 200000 + 33334);
  ev(g, 'scfinanceV254Tick(484)'); // 追满 6 期
  gu = J(g, 'scfinanceOverview()').guarantees[0];
  expect(gu.status).toBe('已了结');
  expect(gu.recoveredYuan).toBe(200000);
  expect(gu.recoveryLeftYuan).toBe(0);
  expect(cash(g)).toBe(1000750); // 代偿全数追回，只多一季担保费
});

test('信托设立与每月计提：设立费真扣，计提真扣进池，池与公司现金分清', () => {
  const g = newGame();
  const r = J(g, `GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 })`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(950000); // 设立费 50000 真扣
  let t = J(g, 'scfinanceOverview()').trust;
  expect(t.memberCount).toBe(4);
  expect(t.poolYuan).toBe(0);
  ev(g, 'scfinanceV254Tick(243)');
  expect(cash(g)).toBe(950000);
  ev(g, 'scfinanceV254Tick(244)'); // 满 30 天计提 30000 进池
  expect(cash(g)).toBe(920000);
  t = J(g, 'scfinanceOverview()').trust;
  expect(t.poolYuan).toBe(30000); // 池单独记，不再算公司现金
  expect(t.totalAccruedYuan).toBe(30000);
  expect(J(g, 'scfinanceV254Tick(244)').changed).toBe(false);
  expect(cash(g)).toBe(920000);
});

test('信托分红进池再分配与离职回池：只拿自己份额，不与行权持股双计', () => {
  const g = newGame();
  ev(g, `GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 });
    scfinanceV254Tick(244);`); // 现金 920000，池 30000
  const r = J(g, 'GAME.mut.scfinance.trustDividend(1000000)');
  expect(r.ok).toBe(true);
  expect(r.trustShareYuan).toBe(20000); // 只按信托 2% 拿，不碰期权池/行权那份
  expect(r.paidOutYuan).toBe(20000); // 4 人各 100 份，每人 5000
  expect(cash(g)).toBe(900000);
  let t = J(g, 'scfinanceOverview()').trust;
  expect(t.poolYuan).toBe(30000); // 分红进池又分出，计提款原样留池
  expect(t.members.map(m => m.paidTotalYuan)).toEqual([5000, 5000, 5000, 5000]);
  // 王五离职：从在职名单消失，日界份额回池
  ev(g, `GAME.state.employees.list = GAME.state.employees.list.filter(e => e.name !== '王五');
    scfinanceV254Tick(245);`);
  t = J(g, 'scfinanceOverview()').trust;
  expect(t.memberCount).toBe(3);
  expect(t.unallocatedUnits).toBe(100);
  expect(t.leftCount).toBe(1);
  expect(t.poolYuan).toBe(30000);
});

test('分红来源读不到只记池内余额明示，现金不够整笔拒绝零副作用', () => {
  const g = newGame();
  ev(g, `GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 });
    scfinanceV254Tick(244);
    GAME.state.capital = null;`);
  const r = J(g, 'GAME.mut.scfinance.trustDividend(1000000)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('暂无');
  expect(r.poolYuan).toBe(30000);
  expect(cash(g)).toBe(920000); // 一分没动
  expect(ev(g, 'scfinanceHTML()')).toContain('池内余额先原样留着');
  // 现金不够付设立费：整笔拒绝、不落键
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 40000;');
  const r2 = J(g2, `GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 })`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('现金不够');
  expect(ev(g2, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g2)).toBe(40000);
  // 计提月现金不够：当月不提、不欠账、池不变
  const g3 = newGame();
  ev(g3, `GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 });
    GAME.state.money.cash = 10000; scfinanceV254Tick(244);`);
  expect(cash(g3)).toBe(10000);
  expect(J(g3, 'scfinanceOverview()').trust.poolYuan).toBe(0);
  expect(ev(g3, 'scfinanceHTML()')).toContain('当月就不提了');
});

test('旧档 restore 自愈：残缺字段补齐、坏行剔除，补齐后照常推进', () => {
  const g = newGame();
  ev(g, `GAME.state.scfinance = {
    notes: [{ amount: 50000, supName: '华南食材', issueDay: 214, dueDay: 304 },
            { amount: -1 }, '坏行'],
    guarantees: [{ amount: 100000, storeName: '行无疆·客村加盟店', startDay: 214 }],
    trust: { monthlyYuan: 20000, sharePct: 9, poolYuan: 12345,
             members: [{ name: '张三' }, { name: 42 }] },
    log: '坏的' };`);
  expect(ev(g, 'scfinanceRestore()')).toBe(true);
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.notes.length).toBe(1);
  expect(ov.notes[0].status).toBe('未到期');
  expect(ov.guarantees.length).toBe(1);
  expect(ov.guarantees[0].status).toBe('担保中');
  expect(ov.trust.sharePct).toBe(5); // 超上限收回 5%
  expect(ov.trust.poolYuan).toBe(12345);
  expect(ov.trust.memberCount).toBe(1);
  ev(g, 'scfinanceV254Tick(304)'); // 票据到期真扣，担保收一季费 375，信托计提 3 个月
  expect(cash(g)).toBe(1000000 - 50000 + 375 - 20000 * 3);
  expect(J(g, 'scfinanceOverview()').trust.poolYuan).toBe(12345 + 20000 * 3);
});

test('HTML 无禁词且按钮直调 GAME.mut.scfinance', () => {
  const g = newGame();
  ev(g, `GAME.mut.scfinance.issueNote('sup1', 100000, 90);
    GAME.mut.scfinance.signGuarantee('FRS1', 200000);
    GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 });`);
  const html = ev(g, 'scfinanceHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('GAME.mut.scfinance.issueNote');
  expect(html).toContain('GAME.mut.scfinance.signGuarantee');
  expect(html).toContain('scfTrustDividendUI('); // v2.66 大事拦截：按钮先经亲手确认入口再调 trustDividend
  expect(ev(g, 'typeof GAME.mut.scfinance.setupTrust')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.scfinanceOverview')).toBe('function');
});
