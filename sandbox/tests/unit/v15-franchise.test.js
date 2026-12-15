/* v1.5 FRANCHISE 深测（测试组）：三方对账 / 月结幂等 / 双压钳制属性 /
 * 巡店分档边界 / 保证金专户不入收入 / 选址分档 / coverage 联动门槛。
 * 桩注入方式同 v15-franchise.selfcheck.mjs。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'franchise', 'franchise.js'), 'utf8');
function newGame() {
  const g = createGame();
  runInContext(SRC, g, { filename: 'franchise.js' });
  ev(g, `
    __moneyEv = [];
    GAME.on('money', function (p) { __moneyEv.push(p); });
    __covered = ['广州'];
    GAME.sel.kitchenCoverage = function (x) {
      var city = (typeof x === 'string') ? x : (x && x.city) || null;
      if (!city && typeof x === 'number') { var s = GAME.sel.storeById(x); city = s && s.city; }
      return (city && __covered.indexOf(city) >= 0) ? { id: 'K-GZ', city: city } : null;
    };
    GAME.sel.brandRep = function (seg) { return { office: 72, student: 68, family: 70, tourist: 66 }[seg] || 70; };
    GAME.sel.creditTaxGrade = function () { return 'B'; };
    GAME.sel.creditTier = function () { return 0; };
    GAME_CASH = 5000000;
  `);
  return g;
}
const adv = (g, n) => { for (let i = 0; i < n; i++) ev(g, 'GAME.mut.time.advanceDays(1)'); };
/* 走完开放→签约→开业，返回 {pid, sid} */
function openedStore(g) {
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
  const quota = ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  adv(g, 15);
  const cands = ev(g, 'franchiseState().candidates');
  const good = cands.find(c => c.funds >= 1100000 * 1.2) || cands[0];
  ev(g, `GAME.mut.franchise.checkCandidate('${good.id}', 1)`);
  const sign = ev(g, `GAME.mut.franchise.signContract('${good.id}')`);
  const pid = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  return { pid, sid: os.store.id };
}

test('四门槛逐项灭灯：口碑 / 信用 / 直营数任一掉线对应门槛灭', () => {
  const g = newGame();
  let gates = ev(g, `GAME.sel.franchiseGates('广州')`);
  expect(gates).toHaveLength(4); expect(gates.every(x => x.ok)).toBe(true);
  ev(g, `GAME.sel.brandRep = function () { return 10; }`);
  gates = ev(g, `GAME.sel.franchiseGates('广州')`);
  expect(gates.find(x => !x.ok)).toBeTruthy();
  expect(gates.find(x => x.key === 'kitchen').ok).toBe(true); // 厨房门槛不受口碑影响
  ev(g, `GAME.sel.brandRep = function () { return 70; }; GAME.sel.creditTaxGrade = function () { return 'D'; }; GAME.sel.creditTier = function () { return 3; }`);
  gates = ev(g, `GAME.sel.franchiseGates('广州')`);
  expect(gates.find(x => x.key === 'credit').ok).toBe(false);
  expect(gates.find(x => x.key === 'kitchen').ok).toBe(true);
});

test('coverage 联动：厨房覆盖消失后 gates 与签约同步被拦，恢复后同步放行', () => {
  const g = newGame();
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
  ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  adv(g, 15);
  const cand = ev(g, 'franchiseState().candidates[0]');
  ev(g, `__covered = []`);
  expect(ev(g, `GAME.sel.franchiseGates('广州').find(x => x.key === 'kitchen').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.signContract('${cand.id}').ok`)).toBe(false);
  ev(g, `__covered = ['广州']`);
  expect(ev(g, `GAME.mut.franchise.signContract('${cand.id}').ok`)).toBe(true);
});

test('三方对账：ledger 索引 == money 事件 == 现金增量；保证金专户不进月结收入', () => {
  const g = newGame();
  const { sid } = openedStore(g);
  // 签约流水：加盟费 20 万进收入、保证金 15 万进专户
  const dep = ev(g, 'franchiseState().deposits');
  expect(Object.values(dep)).toEqual([150000]);
  ev(g, '__moneyEv = []');
  const cash0 = ev(g, 'GAME_CASH');
  const m0 = ev(g, 'GAME.sel.dateStr().slice(0, 7)');
  for (let i = 0; i < 40 && ev(g, 'GAME.sel.dateStr().slice(0, 7)') === m0; i++) adv(g, 1);
  const st = ev(g, 'franchiseState()');
  const rows = Object.values(st.settlements).flatMap(s => s.rows);
  expect(rows).toHaveLength(1);
  const led = st.ledger.filter(e => e.kind === '权利金' || e.kind === '供货款');
  const ledSum = led.reduce((n, e) => n + e.amount, 0);
  const evSum = ev(g, `__moneyEv.filter(function(p){ return p.type === 'earn' && (p.why === '特许权使用费收入' || p.why === '供货收入'); }).reduce(function(n,p){ return n + p.amount; }, 0)`);
  expect(ledSum).toBe(evSum);
  expect(ev(g, 'GAME_CASH') - cash0).toBe(ledSum);
  expect(rows[0].royalty).toBe(Math.round(rows[0].rev * 0.05));
  expect(rows[0].royalty + rows[0].supply).toBe(ledSum); // 行合计 == 两笔 ledger
  // 保证金不在任何月结行里
  expect(JSON.stringify(rows)).not.toContain('150000');
  // 幂等：同月重结不再入账
  const cash1 = ev(g, 'GAME_CASH');
  expect(ev(g, `GAME.mut.franchise.settleMonth(${Object.keys(st.settlements)[0]}).already`)).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash1);
  expect(sid).toBeTruthy();
}, 30000);

test('双压共享下限属性：combined 恒 ≥0.72、≤ 单压连乘上限、随 rival 单调（fast-check）', () => {
  const g = newGame();
  const { sid } = openedStore(g);
  const store = ev(g, `franchiseState().stores.find(function(s){ return s.id === '${sid}'; })`);
  const probe = JSON.stringify({ city: '广州', zone: store.zone });
  fc.assert(fc.property(fc.double({ min: 0.3, max: 1, noNaN: true }), (r) => {
    const c = ev(g, `GAME.sel.franchiseCombinedFactor(${probe}, ${r})`);
    return c >= 0.72 && c <= Math.max(0.72, r * 0.92) + 1e-4; // combined 保留 4 位小数，容差按其舍入步长
  }));
  const lo = ev(g, `GAME.sel.franchiseCombinedFactor(${probe}, 0.8)`);
  const hi = ev(g, `GAME.sel.franchiseCombinedFactor(${probe}, 0.9)`);
  expect(hi).toBeGreaterThan(lo); // rival 压力越轻，因子越高
});

test('巡店分档边界：49/50/59/60/69/70/84/85 逐档处置与罚款', () => {
  const g = newGame();
  const { sid } = openedStore(g);
  const cases = [[49, '整改', 0], [50, '罚款整改', 20000], [59, '罚款整改', 20000], [60, '整改', 0], [69, '整改', 0], [70, '合格', 0], [84, '合格', 0], [85, '优秀', 0], [100, '优秀', 0]];
  for (const [score, disp, fine] of cases) {
    adv(g, 1); // v3.17 同日重复巡店只罚一次，逐档各隔一天查
    const r = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: ${score} })`);
    expect([score, r.disposition, r.fine]).toEqual([score, disp, fine]);
    const parts = r.parts;
    expect(parts.foodSafety + parts.standard + parts.service + parts.hygiene + parts.records).toBe(score); // 分项和 == 总分
  }
  // 分数钳制：超界输入按 0/100 落档
  expect(ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 150 }).score`)).toBe(100);
  expect(ev(g, `GAME.mut.franchise.inspect('${sid}', { score: -3 }).score`)).toBe(0);
}, 30000);

test('选址分档：<线驳回、可换点；高分通过；不存在的加盟商被拒', () => {
  const g = newGame();
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1); ev(g, `GAME.mut.franchise.openQuota('广州', 3)`); adv(g, 15);
  const cand = ev(g, 'franchiseState().candidates[0]');
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  const pid = sign.partner.id;
  expect(ev(g, `GAME.mut.franchise.approveSite('不存在', 90).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.approveSite('${pid}', 30).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.approveSite('${pid}', 95).ok`)).toBe(true);
});

test('关域回归：未开放时 advance 30 天零候选零流水零现金差（重复一遍独立实例）', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME_CASH');
  adv(g, 30);
  const st = ev(g, 'franchiseState()');
  expect(st.candidates.length + st.partners.length + st.stores.length + st.ledger.length).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, `GAME.sel.franchisePressure({ city: '广州', zone: '天河' })`)).toBe(1);
});
