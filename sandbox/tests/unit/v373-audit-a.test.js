/* twin v3.73 深查修复组A（业务）回归：
 * A1 五模块单号序号至多九位，塞四百个九的序号不认、冷
 * 却不失效连点不重复扣款，序号顶到九位上限换小序号；
 * A3 重复单号先验真再去重，假记录劫持不了真记录；
 * A4 清洗先筛合格记录再截断，两万多垃圾挤不掉真记录；
 * B1 现金为负明说已为负撑不到，不给负天数；
 * B3 今日营收为零照昨日营收估出餐，厨房维度不缺；
 * B6 还款费用超旧上限照实落记录设冷却，费率离谱先拒绝
 * 不扣款；文案清「加成/系数」。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const HUGE = '9'.repeat(400);

/* 在真记录前面堆两万零一条合格样子的假记录、再加一条四
 * 百个九序号的记录，读档清洗后真记录必须还在。 */
function restoreWithGarbage(g, key, restoreFn, fakeExpr, hugeExpr) {
  ev(g, `var _saved = JSON.parse(JSON.stringify(GAME.state.cross.${key}));
    var _fakes = [];
    for (var i = 0; i < 20001; i++) { _fakes.push(${fakeExpr}); }
    _fakes.unshift(${hugeExpr});
    _saved.entries = _fakes.concat(_saved.entries);
    ${restoreFn}(_saved);`);
  return J(g, `GAME.state.cross.${key}`);
}
function expectTrueKept(st, docNo) {
  const hit = st.entries.find(e => e.docNo === docNo);
  expect(hit).toBeTruthy();
  expect(hit.verified).toBe(true);
  expect(st.entries.every(e => /-\d{3,9}$/.test(e.docNo))).toBe(true);
  expect(Number.isFinite(st.seq)).toBe(true);
  expect(st.seq).toBeLessThanOrEqual(999999999);
  return hit;
}

function freshOrg() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'org370.js');
  ev(g, 'GAME.state.money.cash = 500000; seedAppr();');
  return g;
}
function freshStore(withKitchen = false) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  if (withKitchen) {
    load(g, 'kitchen-queue-ops.js');
    load(g, 'order-review-ops.js');
  }
  load(g, 'store371.js');
  ev(g, `GAME.state.money.cash = 500000;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河城店', city: '广州', zone: '天河', kind: '粤菜',
      mgr: '陈晨', status: '营业中', revenue: 9900, rating: 4.2, health: 80,
      seats: 40, staff: 10, queue: 12,
      lastDay: { revenue: 9600, orders: 300, wasteCost: 180 } },
    { id: 2, name: '行无疆·巷子口店', city: '广州', zone: '越秀', kind: '粉面',
      mgr: '李强', status: '营业中', revenue: 6600, rating: 4.6, health: 88,
      seats: 60, staff: 12, queue: 3,
      lastDay: { revenue: 6400, orders: 180, wasteCost: 60 } },
    { id: 3, name: '行无疆·茶饮店', city: '广州', zone: '海珠', kind: '茶饮',
      status: '营业中', revenue: 3300, rating: 3.9, health: 76,
      seats: 30, staff: 6 },
  ];`);
  return g;
}
function freshFin() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'fin371.js');
  ev(g, `GAME.state.money.cash = 500000;
    GAME.state.money.loan = 600000;
    GAME.state.money.loans = [{ id: 'op385-1', kind: 'op385',
      principal: 200000, balance: 200000, rate: 0.0385,
      takenDay: 100, lastInterestDay: 214 }];
    GAME.state.bank = { bankLoans: [{ id: 'bl-1', bankId: 'icbc',
      kind: 'business', principal: 300000, balance: 300000,
      rate: 0.045, takenDay: 100, dueDay: 244, status: 'active',
      lastInterestDay: 214, schedule: [] }], ledger: [], seq: 1 };
    GAME.state.money.journalDaily = {};
    for (var d = 205; d <= 214; d++) {
      GAME.state.money.journalDaily[d] =
        { inC: 8000000, outC: 10000000, byAcct: {} };
    }`);
  return g;
}
function freshRes() {
  const g = createGameWithNewMods();
  load(g, 'res372.js');
  ev(g, `GAME.state.money.cash = 500000;
    GAME.state.money.journal = [{ day: 214, amountC: -8000, acct: 'misc',
      bizRef: { type: 'res372', id: 'soc1234abcd' },
      memo: '请街坊阿珍到行无疆·广州1店试新品，试菜小份¥80，' +
        '从公司现金出（单号 SP-20261203-001）。' }];
    if (!GAME.state.cross) GAME.state.cross = {};
    GAME.state.cross.res372 = { v: 1, seq: 1, startedDay: 214,
      lastTasteDay: 214, lastTaste: {}, stats: {},
      entries: [{ kind: 'taste', personId: 'soc1234abcd', name: '阿珍',
        storeName: '行无疆·广州1店', verdict: 'liked', text: '合口味',
        costYuan: 80, day: 214, docNo: 'SP-20261203-001' }] };`);
  return g;
}
function freshWealth() {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  load(g, 'wealth368.js');
  load(g, 'wealth372.js');
  ev(g, `GAME.state.money.cash = 500000;
    var fl = fdrState(true);
    fl.debts.push({ id: 'credit-1', kind: 'credit', name: '个人消费贷',
      balanceC: 20000000, rateAnnual: 0.18, monthPayC: 0 });`);
  return g;
}

test('A1+A3+A4 org370：四百个九序号不认、两万垃圾挤不掉、重复单号假记录劫持不了，冷却不失效', () => {
  const g = freshOrg();
  const r = J(g, "org370Urge('ops')");
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('CB-20261203-001');
  const st = restoreWithGarbage(g, 'org370', 'org370Restore',
    `{ kind: 'urge', deptId: 'hr', amountYuan: 200, day: 214,
       docNo: 'CB-20261203-' + String(1000 + i), pendingBefore: 99 }`,
    `{ kind: 'urge', deptId: 'ops', amountYuan: 200, day: 214,
       docNo: 'CB-20261203-${HUGE}', pendingBefore: 99 }`);
  expectTrueKept(st, r.docNo);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const again = J(g, "org370Urge('ops')");
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('urgeCooldown');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);

  // A3：同单号假记录（别的部门）排在真记录前面
  const g2 = freshOrg();
  const r2 = J(g2, "org370Urge('ops')");
  ev(g2, `var dirty = JSON.parse(JSON.stringify(GAME.state.cross.org370));
    dirty.entries.unshift({ kind: 'urge', deptId: 'hr', amountYuan: 200,
      day: 214, docNo: '${r2.docNo}', pendingBefore: 99 });
    org370Restore(dirty);`);
  const st2 = J(g2, 'GAME.state.cross.org370');
  expect(st2.entries).toHaveLength(1);
  expect(st2.entries[0].deptId).toBe('ops');
  expect(J(g2, "org370Urge('hr')").ok).toBe(true); // 人力没被假记录堵住
  expect(J(g2, "org370Urge('ops')").reason).toBe('urgeCooldown');
});

test('A1 org370：序号顶到九位上限，下一张单号换没占用的小序号且记录留得下', () => {
  const g = freshOrg();
  ev(g, `if (!GAME.state.cross) GAME.state.cross = {};
    GAME.state.cross.org370 = { v: 1, seq: 999999999, engagedDay: 214,
      depts: {}, entries: [{ kind: 'urge', deptId: 'hr', amountYuan: 200,
        day: 214, docNo: 'CB-20261203-999999999', pendingBefore: 1 }] };`);
  const r = J(g, "org370Urge('ops')");
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^CB-20261203-\d{3,9}$/);
  const st = J(g, 'GAME.state.cross.org370');
  expect(st.entries.some(e => e.docNo === r.docNo)).toBe(true);
  expect(J(g, "org370Urge('ops')").reason).toBe('urgeCooldown');
});

test('A1+A3+A4 store371：四百个九序号不认、两万垃圾挤不掉、重复单号假记录劫持不了，冷却不失效', () => {
  const g = freshStore();
  const r = J(g, 'store371Help(1)');
  expect(r.ok).toBe(true);
  const st = restoreWithGarbage(g, 'store371', 'store371Restore',
    `{ kind: 'help', storeId: '2', amountYuan: 600, day: 214,
       docNo: 'LB-20261203-' + String(1000 + i) }`,
    `{ kind: 'help', storeId: '1', amountYuan: 600, day: 214,
       docNo: 'LB-20261203-${HUGE}' }`);
  expectTrueKept(st, r.docNo);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(J(g, 'store371Help(1)').reason).toBe('helpCooldown');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);

  const g2 = freshStore();
  const r2 = J(g2, 'store371Help(1)');
  ev(g2, `var dirty = JSON.parse(JSON.stringify(GAME.state.cross.store371));
    dirty.entries.unshift({ kind: 'help', storeId: '2', amountYuan: 600,
      day: 214, docNo: '${r2.docNo}' });
    store371Restore(dirty);`);
  const st2 = J(g2, 'GAME.state.cross.store371');
  expect(st2.entries).toHaveLength(1);
  expect(st2.entries[0].storeId).toBe('1');
  expect(J(g2, 'store371Help(2)').ok).toBe(true);
  expect(J(g2, 'store371Help(1)').reason).toBe('helpCooldown');
});

test('A1+A3+A4 fin371：四百个九序号不认、两万垃圾挤不掉、重复单号假记录劫持不了，冷却不失效', () => {
  const g = freshFin();
  const r = J(g, "fin371Repay('bank:bl-1')");
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('HK-20261203-001');
  const st = restoreWithGarbage(g, 'fin371', 'fin371Restore',
    `{ kind: 'repay', loanKey: 'op385', amountYuan: 1000, feeYuan: 0,
       day: 214, docNo: 'HK-20261203-' + String(1000 + i),
       balanceBeforeYuan: 200000, balanceAfterYuan: 199000 }`,
    `{ kind: 'repay', loanKey: 'bank:bl-1', amountYuan: 50000, feeYuan: 0,
       day: 214, docNo: 'HK-20261203-${HUGE}',
       balanceBeforeYuan: 300000, balanceAfterYuan: 250000 }`);
  expectTrueKept(st, r.docNo);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(J(g, "fin371Repay('bank:bl-1')").reason).toBe('repayCooldown');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);

  const g2 = freshFin();
  const r2 = J(g2, "fin371Repay('bank:bl-1')");
  ev(g2, `var dirty = JSON.parse(JSON.stringify(GAME.state.cross.fin371));
    dirty.entries.unshift({ kind: 'repay', loanKey: 'op385',
      amountYuan: 50000, feeYuan: 0, day: 214, docNo: '${r2.docNo}',
      balanceBeforeYuan: 200000, balanceAfterYuan: 150000 });
    fin371Restore(dirty);`);
  const st2 = J(g2, 'GAME.state.cross.fin371');
  expect(st2.entries).toHaveLength(1);
  expect(st2.entries[0].loanKey).toBe('bank:bl-1');
  expect(J(g2, "fin371Repay('bank:bl-1')").reason).toBe('repayCooldown');
});

test('A1+A3+A4 res372：四百个九序号不认、两万垃圾挤不掉、重复单号假记录劫持不了', () => {
  const g = freshRes();
  const st = restoreWithGarbage(g, 'res372', 'res372Restore',
    `{ kind: 'taste', personId: 'soc' + i.toString(16).padStart(8, '0'),
       name: '假人', verdict: 'liked', costYuan: 80, day: 214,
       docNo: 'SP-20261203-' + String(1000 + i) }`,
    `{ kind: 'taste', personId: 'soc1234abcd', name: '阿珍',
       verdict: 'liked', costYuan: 80, day: 214,
       docNo: 'SP-20261203-${HUGE}' }`);
  const hit = expectTrueKept(st, 'SP-20261203-001');
  expect(hit.personId).toBe('soc1234abcd');
  expect(st.lastTaste.soc1234abcd).toBe(214);

  const g2 = freshRes();
  ev(g2, `var dirty = JSON.parse(JSON.stringify(GAME.state.cross.res372));
    dirty.entries.unshift({ kind: 'taste', personId: 'soc5678efab',
      name: '阿强', verdict: 'liked', costYuan: 80, day: 214,
      docNo: 'SP-20261203-001' });
    res372Restore(dirty);`);
  const st2 = J(g2, 'GAME.state.cross.res372');
  expect(st2.entries).toHaveLength(1);
  expect(st2.entries[0].personId).toBe('soc1234abcd');
  expect(st2.lastTaste.soc5678efab).toBeUndefined();
});

test('A1+A3+A4 wealth372：四百个九序号不认、两万垃圾挤不掉、重复单号假记录劫持不了，冷却不失效', () => {
  const g = freshWealth();
  const r = J(g, "wealth372Repay('seed-mortgage', 50000, true)");
  expect(r.ok).toBe(true);
  const st = restoreWithGarbage(g, 'wealth372', 'wealth372Restore',
    `{ kind: 'repay', debtId: 'credit-1', debtName: '个人消费贷',
       amountYuan: 10000, day: 214,
       docNo: 'GR-20261203-' + String(1000 + i),
       balanceBeforeYuan: 200000, balanceAfterYuan: 190000 }`,
    `{ kind: 'repay', debtId: 'seed-mortgage', amountYuan: 50000,
       day: 214, docNo: 'GR-20261203-${HUGE}',
       balanceBeforeYuan: 1800000, balanceAfterYuan: 1750000 }`);
  expectTrueKept(st, r.docNo);
  expect(J(g, "wealth372Repay('seed-mortgage', 50000, true)").reason)
    .toBe('repayCooldown');

  const g2 = freshWealth();
  const r2 = J(g2, "wealth372Repay('seed-mortgage', 50000, true)");
  ev(g2, `var dirty = JSON.parse(JSON.stringify(GAME.state.cross.wealth372));
    dirty.entries.unshift({ kind: 'repay', debtId: 'credit-1',
      debtName: '个人消费贷', amountYuan: 50000, day: 214,
      docNo: '${r2.docNo}',
      balanceBeforeYuan: 200000, balanceAfterYuan: 150000 });
    wealth372Restore(dirty);`);
  const st2 = J(g2, 'GAME.state.cross.wealth372');
  expect(st2.entries).toHaveLength(1);
  expect(st2.entries[0].debtId).toBe('seed-mortgage');
  expect(J(g2, "wealth372Repay('credit-1', 10000, true)").ok).toBe(true);
  expect(J(g2, "wealth372Repay('seed-mortgage', 50000, true)").reason)
    .toBe('repayCooldown');
});

test('B1 fin371：现金为负明说已为负撑不到，不给负天数；现金见底同样明说', () => {
  const g = freshFin();
  ev(g, 'GAME.state.money.cash = -50000;');
  let v = J(g, 'fin371View()');
  expect(v.runway.days).toBe(0);
  expect(v.runway.text).toContain('现金已为负');
  expect(v.runway.text).toContain('撑不到');
  expect(v.runway.text).not.toMatch(/能撑-\d/);
  expect(v.text).not.toMatch(/能撑-\d/);
  // 近三十天进比出多，现金为负也照样明说撑不到
  ev(g, `for (var d = 205; d <= 214; d++) {
    GAME.state.money.journalDaily[d] =
      { inC: 10000000, outC: 8000000, byAcct: {} };
  }`);
  v = J(g, 'fin371View()');
  expect(v.runway.days).toBe(0);
  expect(v.runway.text).toContain('现金已为负');
  ev(g, 'GAME.state.money.cash = 0;');
  v = J(g, 'fin371View()');
  expect(v.runway.days).toBe(0);
  expect(v.runway.text).toContain('见底');
  expect(v.runway.text).toContain('撑不到');
});

test('B3 store371：今日营收为零照昨日营收估出餐，厨房维度不缺、明说估算', () => {
  const g = freshStore(true);
  ev(g, 'GAME.state.stores.list.forEach(s => { s.revenue = 0; });');
  const v = J(g, 'store371View()');
  const s1 = v.stores.find(s => s.id === '1');
  const s2 = v.stores.find(s => s.id === '2');
  const s3 = v.stores.find(s => s.id === '3');
  expect(s1.revenueYuan).toBe(0); // 今日营收照实摆零
  expect(typeof s1.waitMin).toBe('number');
  expect(s1.kitchenApprox).toBe(true);
  expect(s1.ranks.kitchen).toBeGreaterThanOrEqual(1);
  expect(typeof s2.waitMin).toBe('number');
  expect(s2.ranks.kitchen).toBeGreaterThanOrEqual(1);
  expect(s3.waitMin).toBeNull(); // 今日昨日营收都暂缺才明说暂缺
  expect(v.missing.join('')).not.toContain('出餐等待');
  const html = ev(g, 'store371CardHTML()');
  expect(html).toContain('照昨日营收估');
  // 只有今日昨日营收都暂缺的茶饮店那一处明说暂缺
  expect(html.split('出餐约等暂缺')).toHaveLength(2);
});

test('B6 fin371：费用超旧上限照实落记录设冷却不报钱没动；费率离谱先拒绝不扣款', () => {
  const g = freshFin();
  ev(g, `GAME.state.bank.bankLoans[0].kind = 'mortgage';
    GAME.state.bank.bankLoans[0].takenDay = 200;
    BANK_PARAMS.mortgageEarlyFeeRate = 0.01;
    GAME.state.money.cash = 50500;`);
  const v = J(g, 'fin371View()');
  expect(v.loans.find(l => l.key === 'bank:bl-1').feeEstYuan).toBe(500);
  const r = J(g, "fin371Repay('bank:bl-1')");
  expect(r.ok).toBe(true);
  expect(r.feeYuan).toBe(500);
  expect(ev(g, 'GAME.state.money.cash')).toBe(0);
  expect(ev(g, 'GAME.state.bank.bankLoans[0].balance')).toBe(250000);
  const st = J(g, 'GAME.state.cross.fin371');
  expect(st.entries).toHaveLength(1); // 记录留下了，冷却在
  expect(st.entries[0].feeYuan).toBe(500);
  ev(g, 'GAME.state.money.cash = 50500;');
  expect(J(g, "fin371Repay('bank:bl-1')").reason).toBe('repayCooldown');
  expect(ev(g, 'GAME.state.money.cash')).toBe(50500);

  const g2 = freshFin();
  ev(g2, `GAME.state.bank.bankLoans[0].kind = 'mortgage';
    GAME.state.bank.bankLoans[0].takenDay = 200;
    BANK_PARAMS.mortgageEarlyFeeRate = 0.2;`);
  const before = ev(g2, 'GAME.state.money.cash');
  const bad = J(g2, "fin371Repay('bank:bl-1')");
  expect(bad.ok).toBe(false);
  expect(bad.reason).toBe('fee');
  expect(bad.msg).toContain('钱一分没动');
  expect(ev(g2, 'GAME.state.money.cash')).toBe(before);
  expect(ev(g2, 'GAME.state.bank.bankLoans[0].balance')).toBe(300000);
  expect(ev(g2, '!!(GAME.state.cross && GAME.state.cross.fin371)')).toBe(false);
});

test('文案：五模块上屏不再有「加成/系数」，工钱付不出去说人没请成', () => {
  for (const f of ['org370.js', 'fin371.js', 'store371.js',
    'res372.js', 'wealth372.js']) {
    const src = fs.readFileSync(path.join(SB, f), 'utf8');
    expect(src).not.toContain('加成');
    expect(src).not.toContain('系数');
  }
  const g = freshStore();
  ev(g, 'GAME.mut.money.spend = function () { return false; };');
  const r = J(g, 'store371Help(1)');
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('这班人没请成');
  expect(r.msg).toContain('钱一分没动');
});
