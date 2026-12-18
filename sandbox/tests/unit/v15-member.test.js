/* v1.5 MEMBER 深测（测试组）：三本账恒等（储值/积分/成长）属性化 /
 * 存管备付新口径（v1.5.1：普通 spend 不拦、池出账 fromStoredPool 超限拦、
 * 退款畅通、老存档回归） / FIFO 过期 / 抵现上限属性 / 人数守恒 /
 * 宽容垫与 customers 一致性 / 老档懒种子不造历史。
 * 加载方式同 v15-member.selfcheck.mjs。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
const MEMB_SRC = fs.readFileSync(path.join(SB, 'member', 'member.js'), 'utf8');
function newGame(withMember = true) {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  if (withMember) runInContext(MEMB_SRC, g, { filename: 'member.js' });
  return g;
}
function richGame() { const g = newGame(true); ev(g, 'memberState()'); ev(g, 'GAME.mut.money.earn(10000000, "深测注资")'); return g; }

test('储值三本账恒等（属性）：任意合法充值/消费序列后 balance == seedEstimated+principal+gift 且 reconcile 全过', () => {
  fc.assert(fc.property(fc.array(fc.record({ charge: fc.integer({ min: 100, max: 900 }), giftPct: fc.integer({ min: 0, max: 15 }), consume: fc.integer({ min: 0, max: 400 }) }), { minLength: 1, maxLength: 6 }), (ops) => {
    const g = richGame();
    for (const op of ops) {
      const gift = Math.floor(op.charge * op.giftPct / 100);
      const r = ev(g, `GAME.mut.member.storedCharge(${op.charge}, ${gift})`);
      if (!r.ok) continue;
      if (op.consume > 0) ev(g, `GAME.mut.member.storedConsume(${op.consume})`);
      const st = ev(g, 'memberState()');
      if (Math.round(st.stored.balance * 100) !== Math.round((st.stored.seedEstimated + st.stored.principal + st.stored.gift) * 100)) return false;
      if (!ev(g, 'membReconcile().ok')) return false;
    }
    return true;
  }));
});

test('存管备付新口径①：冻结 ¥1,158,000 > 现金时普通经营 spend(1000) 成功且现金正确减少（v1.5.1 修复）', () => {
  const g = newGame(true); // v4.15 开局现金已千万级，显式压回低现金保留冻结>现金回归场景
  ev(g, 'GAME.state.money.cash = 265700;');
  ev(g, 'memberState()');
  const frozen = ev(g, 'GAME.sel.storedEscrowFrozen()');
  expect(frozen).toBe(Math.round(3860000 * 0.3 * 100) / 100); // 冻结定义未变：余额 × 30%
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(cash0).toBeLessThan(frozen);
  expect(ev(g, 'GAME.mut.money.spend(1000, "种子态经营支出")')).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 1000);
  // escrowExempt 保留兼容：带它同样畅通，不报错、无拦截差异
  expect(ev(g, 'GAME.mut.money.spend(1000, "兼容出账", { escrowExempt: true })')).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 2000);
});

test('存管备付新口径②：池出账（fromStoredPool）超「余额−冻结」被拦且现金未动；界内放行', () => {
  const g = richGame(); // 注资后现金充足，确保拦下的是池约束而不是现金不足
  const bal = ev(g, 'GAME.sel.storedLiability()');
  const frozen = ev(g, 'GAME.sel.storedEscrowFrozen()');
  const usable = bal - frozen; // 3,860,000 − 1,158,000 = 2,702,000
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, `GAME.mut.money.spend(${usable + 1}, "池出账超限", { fromStoredPool: true })`)).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0); // 现金未动
  expect(ev(g, `GAME.mut.money.spend(${usable}, "池出账界内", { fromStoredPool: true })`)).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - usable);
});

test('存管备付新口径③：正常会员退款走既有退款路径畅通（充值→退款→5 日到账，现金 −本金）', () => {
  const g = richGame();
  ev(g, 'GAME.mut.member.storedCharge(500, 60)');
  const cashB = ev(g, 'GAME.sel.cash()');
  const rf = ev(g, 'GAME.mut.member.storedRefund(200)');
  expect(rf.ok).toBe(true); expect(rf.principal).toBe(200);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashB); // 5 日才到账
  ev(g, 'GAME.mut.time.advanceDays(5)'); // 到期出账走池标记（fromStoredPool），单卡本金远低于可动用额
  expect(ev(g, 'GAME.sel.cash()')).toBe(cashB - 200);
});

test('老存档回归：带会员种子的存档（format 1）JSON 往返载入后普通 spend 正常（v1.5.1）', () => {
  // 存档/读档按域 serialize/restore 既有模式（同 bank-invariants 的域往返写法）：
  // 源局物化会员种子 → 序列化 {format, cash, member} → 新局载入 → spend 应畅通。
  const a = newGame(true);
  ev(a, 'memberState()');
  const raw = ev(a, 'JSON.stringify({ format: 1, cash: GAME.state.money.cash, member: GAME.state.member })');
  const b = newGame(true);
  put(b, '__raw', raw);
  ev(b, 'var __p = JSON.parse(__raw); GAME.state.member = __p.member; GAME.state.money.cash = 265700;'); // 低现金老档量级
  expect(ev(b, 'JSON.parse(__raw).format')).toBe(1); // 存档 format 不变
  expect(ev(b, 'GAME.sel.storedEscrowFrozen()')).toBe(1158000); // 会员种子随档载入
  const cash0 = ev(b, 'GAME.sel.cash()');
  expect(cash0).toBeLessThan(1158000); // 冻结 > 现金的老档量级
  expect(ev(b, 'GAME.mut.money.spend(1000, "读档后经营支出")')).toBe(true);
  expect(ev(b, 'GAME.sel.cash()')).toBe(cash0 - 1000);
});

test('积分 FIFO：多批次发放后抵现先扣最早批次；过期只冲已到期批次', () => {
  const g = richGame();
  ev(g, 'GAME.mut.member.pointsIssue(1000)');
  ev(g, 'GAME.mut.time.advanceDays(10)');
  ev(g, 'GAME.mut.member.pointsIssue(2000)');
  const rd = ev(g, 'GAME.mut.member.pointsRedeem(1500, { billYuan: 10000 })');
  expect(rd.ok).toBe(true);
  const lots = ev(g, 'memberState().pointsLots');
  expect(lots[0].left).toBe(0);            // 最早批次先扣完
  expect(lots[1].left).toBe(1500);         // 第二批扣掉 500
  ev(g, 'memberState().pointsLots[1].day -= 731'); // 仅第二批推过期
  const ex = ev(g, 'GAME.mut.member.pointsExpire()');
  expect(ex).toBe(1500);
  const st = ev(g, 'memberState()');
  expect(st.points.issued - st.points.redeemed - st.points.expired).toBe(0);
  expect(st.points.liabilityYuan).toBe(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('积分抵现上限属性：抵现额恒 ≤ 应付 20%，恰在界内放行、界外拦（fast-check）', () => {
  const g = richGame();
  ev(g, 'GAME.mut.member.pointsIssue(1000000)');
  fc.assert(fc.property(fc.integer({ min: 1, max: 5000 }), fc.integer({ min: 10, max: 1000 }), (pts, bill) => {
    const r = ev(g, `GAME.mut.member.pointsRedeem(${pts}, { billYuan: ${bill} })`);
    return pts / 100 <= bill * 0.2 ? r.ok === true : r.ok === false;
  }), { numRuns: 30 });
});

test('人数守恒属性：任意 tierMove 后四级合计恒 = 124380（fast-check）', () => {
  const g = richGame();
  fc.assert(fc.property(fc.constantFrom('normal', 'silver', 'gold'), fc.constantFrom('silver', 'gold', 'black'), fc.integer({ min: 1, max: 50 }), (from, to, n) => {
    if (from === to) return true;
    ev(g, `GAME.mut.member.tierMove("family", "${from}", "${to}", ${n})`);
    const bt = ev(g, 'GAME.sel.memberByTier()');
    return bt.normal + bt.silver + bt.gold + bt.black === 124380;
  }), { numRuns: 20 });
});

test('宽容垫一致性：member 接管后 _custPad 与接管前逐层逐值一致（四层 × 多冲击值）', () => {
  const before = newGame(false);
  const after = richGame();
  for (const seg of ['office', 'student', 'family', 'tourist']) {
    for (const imp of [-12, -10, -5, -1, 0, 3]) {
      expect(ev(after, `_custPad(custState(), "${seg}", ${imp})`)).toBe(ev(before, `_custPad(custState(), "${seg}", ${imp})`));
    }
    expect(ev(after, `GAME.sel.memberShare(null, "${seg}")`)).toBe(ev(before, `custState().members.bySeg["${seg}"]`));
  }
});

test('成长口径属性：实付 = 总额 − 赠额 − 抵现，成长增量恒 == 实付（fast-check）', () => {
  fc.assert(fc.property(fc.integer({ min: 100, max: 5000 }), fc.integer({ min: 0, max: 400 }), fc.integer({ min: 0, max: 100 }), (total, gift, pts) => {
    if (gift + pts >= total) return true;
    const g = richGame();
    const c0 = ev(g, 'memberState().cells["family|gold"].growth12');
    const s = ev(g, `GAME.mut.member.settleSpend("family", "gold", ${total}, { giftYuan: ${gift}, pointsYuan: ${pts} })`);
    const c1 = ev(g, 'memberState().cells["family|gold"].growth12');
    return s.realPaid === total - gift - pts && c1 - c0 === s.realPaid;
  }), { numRuns: 15 });
});

test('老档懒种子：customers 无 members 字段时接管不造历史（stored 全额标估算、points 零流水）', () => {
  const g = newGame(true);
  const st = ev(g, 'memberState()');
  expect(st.stored.historyEstimated).toBe(true);
  expect(st.stored.principal).toBe(0); expect(st.stored.gift).toBe(0);
  expect(st.points.issued).toBe(0); expect(st.points.redeemed).toBe(0); expect(st.points.expired).toBe(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('快进幂等：同一天重复触发日结不重复记让利/不重复过期', () => {
  const g = richGame();
  ev(g, 'GAME.mut.member.pointsIssue(5000)');
  ev(g, 'GAME.mut.time.advanceDays(3)');
  const snap1 = ev(g, 'JSON.stringify(memberState().points) + "|" + memberState().stored.balance');
  ev(g, 'GAME.mut.time.advanceDays(0)');
  const snap2 = ev(g, 'JSON.stringify(memberState().points) + "|" + memberState().stored.balance');
  expect(snap2).toBe(snap1);
});
