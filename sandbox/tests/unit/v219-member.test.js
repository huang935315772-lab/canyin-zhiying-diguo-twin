/* v2.19 会员运营台深测（代码开发组 A）：入会活动 / 储值充值日 /
 * 积分兑换周 / 处理退卡退款四动词的真实后果（现金 / 会员数 / 储值
 * 负债 / 积分负债 / 让利账）、冷却防连点、现金不足与覆盖红线拒绝、
 * 旧档（无 ops 字段）restore 不崩、运营台按钮渲染。
 * 加载方式同 v15-member.test.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
const MEMB_SRC = fs.readFileSync(path.join(SB, 'member', 'member.js'), 'utf8');
function newGame() {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  runInContext(MEMB_SRC, g, { filename: 'member.js' });
  return g;
}
function richGame() { const g = newGame(); ev(g, 'memberState()'); ev(g, 'GAME.mut.money.earn(10000000, "运营台深测注资")'); return g; }

test('入会活动：真花 ¥30,000 现金、新来 1,200 位注册会员（按客层构成拆），办完进冷却', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const total0 = ev(g, 'GAME.sel.memberTotal()');
  const normal0 = ev(g, 'GAME.sel.memberByTier().normal');
  const plan = ev(g, 'membOpPlan("enroll")');
  expect(plan.cost).toBe(30000); expect(plan.members).toBe(1200);
  expect(plan.bySeg).toEqual({ office: 504, student: 156, family: 456, tourist: 84 }); // 种子客层构成 42/13/38/7
  const r = ev(g, 'GAME.mut.member.opsRun("enroll")');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 30000);
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(total0 + 1200);
  expect(ev(g, 'GAME.sel.memberByTier().normal')).toBe(normal0 + 1200);
  expect(ev(g, 'memberState().cells["office|normal"].n')).toBeGreaterThan(504);
  expect(ev(g, 'memberState().ops.enrollRuns')).toBe(1);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 防连点：冷却内再办被拒，现金与人数都不动
  const r2 = ev(g, 'GAME.mut.member.opsRun("enroll")');
  expect(r2.ok).toBe(false); expect(r2.reason).toContain('歇');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 30000);
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(total0 + 1200);
  // 歇满 14 天可再办一期
  ev(g, 'GAME.mut.time.advanceDays(14)');
  expect(ev(g, 'GAME.mut.member.opsRun("enroll").ok')).toBe(true);
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(total0 + 2400);
});

test('入会活动：现金不足拒绝且不招人、不进冷却', () => {
  const g = newGame();
  ev(g, 'memberState()');
  ev(g, 'GAME.state.money.cash = 10000');
  const total0 = ev(g, 'GAME.sel.memberTotal()');
  const r = ev(g, 'GAME.mut.member.opsRun("enroll")');
  expect(r.ok).toBe(false); expect(r.reason).toContain('现金');
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(total0);
  expect(ev(g, 'GAME.sel.cash()')).toBe(10000);
  expect(ev(g, 'memberState().ops.enrollRuns')).toBe(0);
});

test('储值充值日：充500送60、约0.2%会员来充，现金真进账、储值负债真增加、发卡按张记', () => {
  const g = richGame();
  const plan = ev(g, 'membOpPlan("stored")');
  expect(plan.people).toBe(248); // floor(124380 × 0.2%)
  expect(plan.principal).toBe(124000); expect(plan.gift).toBe(14880);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const bal0 = ev(g, 'GAME.sel.storedLiability()');
  const r = ev(g, 'GAME.mut.member.opsRun("stored")');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 + 124000);
  expect(ev(g, 'GAME.sel.storedLiability()')).toBe(bal0 + 124000 + 14880);
  const st = ev(g, 'memberState()');
  expect(st.stored.principal).toBe(124000); expect(st.stored.gift).toBe(14880);
  expect(st.stored.cards).toBe(248); expect(st.stored.maxCard).toBe(560); // 单卡面 500+60，未破 ¥5,000
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 30 天冷却防把会员的钱当提款机
  const r2 = ev(g, 'GAME.mut.member.opsRun("stored")');
  expect(r2.ok).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 + 124000);
});

test('储值充值日：现金盖不住储值（覆盖 < 0.8）被既有红线拦下，账不动', () => {
  const g = newGame(); // v4.15 开局现金千万级已盖得住，显式压回低现金锁红线
  ev(g, 'GAME.state.money.cash = 265700;');
  ev(g, 'memberState()');
  const bal0 = ev(g, 'GAME.sel.storedLiability()');
  const cash0 = ev(g, 'GAME.sel.cash()');
  const pre = ev(g, 'GAME.mut.member.opsPreview("stored")');
  expect(pre.ok).toBe(false); expect(pre.reason).toContain('盖不住');
  const r = ev(g, 'GAME.mut.member.opsRun("stored")');
  expect(r.ok).toBe(false);
  expect(ev(g, 'GAME.sel.storedLiability()')).toBe(bal0);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'memberState().ops.storedRuns')).toBe(0);
});

test('积分兑换周：真扣未用积分 25%、积分负债同额减少、让利成本记让利账且分级恒等', () => {
  const g = richGame();
  ev(g, 'GAME.mut.member.pointsIssue(400000)');
  expect(ev(g, 'GAME.sel.pointsLiability()')).toBe(4000);
  const r = ev(g, 'GAME.mut.member.opsRun("points")');
  expect(r.ok).toBe(true);
  const st = ev(g, 'memberState()');
  expect(st.points.redeemed).toBe(100000);
  expect(st.points.liabilityYuan).toBe(3000);
  expect(st.concession.totalYuan).toBe(1000); // 让利 = 100000 分 ÷ 100
  expect(st.concession.monthYuan).toBe(1000);
  const tierSum = st.concession.byTier.normal + st.concession.byTier.silver + st.concession.byTier.gold + st.concession.byTier.black;
  expect(Math.round(tierSum * 100)).toBe(100000);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  expect(ev(g, 'GAME.mut.member.opsRun("points").ok')).toBe(false); // 冷却
  expect(ev(g, 'memberState().points.redeemed')).toBe(100000);
});

test('积分兑换周：积分攒得太少时拒绝，不扣分不记让利', () => {
  const g = richGame();
  const r = ev(g, 'GAME.mut.member.opsRun("points")'); // 种子态未用积分 0
  expect(r.ok).toBe(false); expect(r.reason).toContain('积分');
  expect(ev(g, 'memberState().points.redeemed')).toBe(0);
  expect(ev(g, 'memberState().concession.totalYuan')).toBe(0);
});

test('退卡退款：按本金池 0.5% 汇总一期，负债即时减少、现金 5 日后真出账', () => {
  const g = richGame();
  const plan = ev(g, 'membOpPlan("refund")');
  expect(plan.amount).toBe(19300); // 3,860,000 × 0.5%，在 ¥5,000–50,000 内
  const cash0 = ev(g, 'GAME.sel.cash()');
  const bal0 = ev(g, 'GAME.sel.storedLiability()');
  const r = ev(g, 'GAME.mut.member.opsRun("refund")');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.storedLiability()')).toBe(bal0 - 19300);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0); // 5 日才到账，不提前出账
  const pend = ev(g, 'memberState().stored.pendingRefunds');
  expect(pend.length).toBe(1); expect(pend[0].principal).toBe(19300);
  expect(ev(g, 'GAME.mut.member.opsRun("refund").ok')).toBe(false); // 7 天一期，防连点
  ev(g, 'GAME.mut.time.advanceDays(5)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 19300); // membProcessRefunds 走备付口径真出账
  expect(ev(g, 'memberState().stored.pendingRefunds.length')).toBe(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('退卡退款：有赠额时赠额按比例作废（不绕过既有退款口径）', () => {
  const g = richGame();
  ev(g, 'GAME.mut.member.opsRun("stored")'); // 先有赠额池 ¥14,880
  const gift0 = ev(g, 'memberState().stored.gift');
  const r = ev(g, 'GAME.mut.member.opsRun("refund")');
  expect(r.ok).toBe(true);
  expect(ev(g, 'memberState().stored.gift')).toBeLessThan(gift0);
  expect(ev(g, 'memberState().stored.pendingRefunds[0].giftVoid')).toBeGreaterThan(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('旧档 restore：无 ops 字段的存档读入不崩、补默认值且四动词可预检；ops 随档往返保留', () => {
  const a = richGame();
  ev(a, 'GAME.mut.member.opsRun("enroll")');
  // 模拟 v2.18 及更早的旧档：删掉 ops 字段再序列化
  const rawOld = ev(a, 'var __m = JSON.parse(JSON.stringify(GAME.state.member)); delete __m.ops; JSON.stringify({ format: 1, cash: GAME.state.money.cash, member: __m })');
  const b = newGame();
  put(b, '__raw', rawOld);
  ev(b, 'var __p = JSON.parse(__raw); GAME.state.member = __p.member; GAME.state.money.cash = __p.cash;');
  expect(() => ev(b, 'memberRestore()')).not.toThrow();
  expect(ev(b, 'memberState().ops.enrollRuns')).toBe(0);
  expect(ev(b, 'GAME.mut.member.opsPreview("enroll").ok')).toBe(true); // 从没办过，不被冷却误拦
  expect(ev(b, 'membReconcile().ok')).toBe(true);
  // 新档往返：冷却与次数随存档走，读档后不能连点刷
  const rawNew = ev(a, 'JSON.stringify({ format: 1, cash: GAME.state.money.cash, member: GAME.state.member })');
  const c = newGame();
  put(c, '__raw', rawNew);
  ev(c, 'var __p2 = JSON.parse(__raw); GAME.state.member = __p2.member; GAME.state.money.cash = __p2.cash; memberRestore();');
  expect(ev(c, 'memberState().ops.enrollRuns')).toBe(1);
  expect(ev(c, 'GAME.mut.member.opsRun("enroll").ok')).toBe(false);
});

test('确定性口径：同状态两局的四动词计划逐值一致（不掷骰子）', () => {
  const a = richGame(); const b = richGame();
  for (const kind of ['enroll', 'stored', 'points', 'refund']) {
    expect(ev(a, `JSON.stringify(membOpPlan("${kind}"))`)).toBe(ev(b, `JSON.stringify(membOpPlan("${kind}"))`));
  }
});

test('运营台界面：会员运营页有四个可点入口，办过一期后该按钮变歇一歇', () => {
  const g = richGame();
  put(g, '__el', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'memberCenterHome(__el)');
  const html = g.__el.innerHTML;
  for (const kind of ['enroll', 'stored', 'points', 'refund']) {
    expect(html).toContain(`data-memb-act="${kind}"`);
  }
  expect(html).toContain('办一期入会活动');
  expect(html).toContain('办储值充值日');
  expect(html).toContain('办积分兑换周');
  expect(html).toContain('处理退卡退款');
  ev(g, 'GAME.mut.member.opsRun("enroll")');
  ev(g, 'memberCenterHome(__el)');
  expect(g.__el.innerHTML).not.toContain('data-memb-act="enroll"');
  expect(g.__el.innerHTML).toContain('歇一歇');
  expect(g.__el.innerHTML).toContain('data-memb-act="stored"'); // 其他入口不受影响
});
