/* 企业信用系统（credit）模块级深测：不变量测试。
 * 依据：CREDIT-DESIGN.md（口径/不变量）、CREDIT-SPLICE.md §3/§4（银行接口与冒烟）、
 * team-prep/testing/invariants-checklist.md 的 B1–B5 与 H1（credit 域往返）。
 * 加载走 newmods-harness（旧九文件 + 七系统），只新建本文件，不改任何现有测试。
 * 跨界说明：SIM 不在 harness 内，税务巡查用例以 put() 注入 SIM.tax 桩（形状同 sim.js）；
 * 银行贷款以与 _bankDisburse 同形状的对象注入 GAME.state.bank.bankLoans。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { createGameWithNewMods } from './newmods-harness.js';
import { createGame, ev, put } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/* 只加载 credit.js 的沙箱：种子转记路径（§10.3）要求 credit 首次被触碰前
 * 台账/SIM 桩已就位；全量 newmods 加载时 bank 等模块会先一步触发 credit 种子，
 * 故种子类用例单独用这个入口（与 team-prep 的 credit-bank 探针同款隔离法）。 */
function freshCreditOnly() {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'credit', 'credit.js'), 'utf8'), g, { filename: 'credit.js' });
  return g;
}

/* ---------- 工具 ---------- */
function fresh() {
  const g = createGameWithNewMods();
  ev(g, 'creditState()');
  return g;
}
function setDay(g, d) { ev(g, 'GAME.state.time.day = ' + d); }
function dayOf(g, y, m, d) {
  return ev(g, `(function(){ var b = new Date(2026,4,4); var t = new Date(${y},${m - 1},${d}); return Math.round((t - b) / 86400000) + 1; })()`);
}
function snap(g) { return JSON.parse(ev(g, 'JSON.stringify(GAME.state.credit)')); }
function bankLoan(g, id, takenDay, dueDay, balance) {
  ev(g, `(function(){ var b = GAME.state.bank || (GAME.state.bank = { bankLoans: [] });
    b.bankLoans.push({ id: '${id}', takenDay: ${takenDay}, dueDay: ${dueDay}, balance: ${balance}, principal: ${balance}, status: 'active' }); })()`);
}
function tick(g, d) { setDay(g, d); ev(g, 'creditDaily(' + d + ')'); }

/* 独立复算（按设计稿 §7/§12/§13 从 ledger+public+loanNotes+inquiries 纯函数重算，
 * 不调用 credit.js 的任何派生函数；条目的 _noTier/_tierFrom/_neverTier 标记本身
 * 是 ledger 的一部分，按 §13/§14 口径解读） */
function tierCountsE(e, day) {
  if (!e._noTier) return true;
  if (e._neverTier) return false;
  if (e._tierFrom && day < e._tierFrom) return false;
  return true;
}
function recomputeFeed(s, day) {
  var rollovers = 0, overdueCount = 0, maxOverdueDays = 0, clearedCount = 0, openByRef = {};
  s.ledger.forEach(function (e) {
    if (e.cat !== '信贷') return;
    if (e.kind === '利息滚本') rollovers++;
    if (e.kind === '逾期') {
      overdueCount++; maxOverdueDays = Math.max(maxOverdueDays, e.days || 0);
      var dd = s.loanNotes[e.ref] ? s.loanNotes[e.ref].dueDay : null;
      openByRef[e.ref] = (typeof dd === 'number') ? Math.max(e.days || 0, day - dd) : (e.days || 0);
    }
    if (e.kind === '逾期结清' || e.kind === '结清') { clearedCount++; delete openByRef[e.ref]; }
  });
  var openOverdue = 0, openOverdueDays = 0;
  Object.keys(openByRef).forEach(function (k) { openOverdue++; openOverdueDays = Math.max(openOverdueDays, openByRef[k]); });
  var taxOverdue365 = 0, paid365 = 0, arr = {};
  s.ledger.forEach(function (e) {
    if (e.cat !== '纳税') return;
    if (e.kind === '欠税发生') arr[e.ref] = e.amount || 0;
    if (e.kind === '欠税缴清') delete arr[e.ref];
    if ((day - e.day) > 365) return;
    if (e.kind === '逾期申报' || e.kind === '逾期缴纳') taxOverdue365++;
    if (e.kind === '按时缴纳' || e.kind === '逾期缴纳') paid365 += e.amount || 0;
  });
  var arrearsAmount = Object.keys(arr).reduce(function (n, k) { return n + arr[k]; }, 0);
  var hard30 = 0;
  s.inquiries.forEach(function (q) { if (q.hard && q.day <= day && (day - q.day) <= 30) hard30++; });
  return {
    repay: { rollovers, overdueCount, maxOverdueDays, clearedCount, openOverdue, openOverdueDays },
    tax: { grade: s.taxGrade.grade, overduePeriods365: taxOverdue365, arrearsOpen: Object.keys(arr).length, arrearsAmount, paid365 },
    inquiries30d: hard30,
    publicActive: s.public.filter(function (p) { return p.status === '修复审核中' || (p.status === '公示中' && p.publicUntil > day); }).length,
  };
}
function recomputeTier(s, day) {
  var loanState = {};
  s.ledger.forEach(function (e) {
    if (!tierCountsE(e, day) || e.cat !== '信贷') return;
    var st = loanState[e.ref] || (loanState[e.ref] = { openDays: 0, clearedDay: 0, wasOverdue: false });
    if (e.kind === '逾期') {
      var dd = s.loanNotes[e.ref] ? s.loanNotes[e.ref].dueDay : null;
      st.openDays = Math.max(st.openDays, (typeof dd === 'number') ? Math.max(e.days || 1, day - dd) : (e.days || 1));
      st.clearedDay = 0;
    }
    if (e.kind === '逾期结清' || e.kind === '结清') { if (st.openDays > 0) st.wasOverdue = true; st.openDays = 0; st.clearedDay = e.day; }
  });
  var severe = 0, over15 = 0, clearedRetained = 0;
  Object.keys(loanState).forEach(function (k) {
    var st = loanState[k];
    if (st.openDays > 90) severe++;
    if (st.openDays > 15) over15++;
    if (!st.openDays && st.clearedDay && (day - st.clearedDay) <= 180 && st.wasOverdue) clearedRetained++;
  });
  var arr = {};
  s.ledger.forEach(function (e) {
    if (e.cat !== '纳税' || !tierCountsE(e, day)) return;
    if (e.kind === '欠税发生') arr[e.ref] = true;
    if (e.kind === '欠税缴清') delete arr[e.ref];
  });
  var arrEver = s.ledger.some(function (e) { return e.cat === '纳税' && e.kind === '欠税发生' && tierCountsE(e, day); });
  var pub = s.public.filter(function (p) { return p.status === '修复审核中' || (p.status === '公示中' && p.publicUntil > day); });
  var lawsuit = s.public.some(function (p) { return p.kind === '司法诉讼' && p.status !== '已修复'; });
  var penalty = s.ledger.some(function (e) { return e.cat === '纳税' && e.kind === '税务处罚' && tierCountsE(e, day); });
  var t = 0;
  if (clearedRetained > 0 || pub.length === 1 || (arrEver && Object.keys(arr).length === 0)) t = Math.max(t, 1);
  if (over15 > 0 || Object.keys(arr).length > 0 || pub.length >= 2 || lawsuit) t = Math.max(t, 2);
  if (severe >= 2 || (Object.keys(arr).length > 0 && penalty)) t = Math.max(t, 3);
  return t;
}

/* ================= B5 / 种子（§10.3） ================= */
test('B5 种子自洽：纳税 B 级、梯度 0、银行读数与无不良一致', () => {
  const g = fresh();
  const st = snap(g);
  expect(st.taxGrade.grade).toBe('B');
  expect(st.taxGrade.hist).toHaveLength(1);
  expect(st.taxGrade.hist[0].via).toBe('存量推定');
  expect(st.tier).toBe(0);
  const feed = ev(g, 'GAME.sel.creditBankFeed()');
  expect(feed).toEqual({
    repay: { rollovers: 0, overdueCount: 0, maxOverdueDays: 0, clearedCount: 0, openOverdue: 0, openOverdueDays: 0 },
    tax: { grade: 'B', overduePeriods365: 0, arrearsOpen: 0, arrearsAmount: 0, paid365: 0 },
    inquiries30d: 0, tier: 0, publicActive: 0,
  });
});

test('种子：旧贷只有账户无逐笔流水；用工/供应商/公共空账不编造', () => {
  const g = fresh();
  const st = snap(g);
  expect(Object.keys(st.loanNotes)).toEqual(['old180']);
  expect(st.loanNotes.old180).toEqual({ src: 'old180', takenDay: 214, dueDay: null });
  expect(st.ledger).toHaveLength(0);
  expect(st.public).toHaveLength(0);
  expect(st.inquiries).toHaveLength(0);
  expect(st.repairs).toHaveLength(0);
});

test('种子：已有 op385 逐笔按 takenDay 转记，金额读原台账', () => {
  const g = freshCreditOnly();
  ev(g, 'GAME.mut.money.borrowOp385(150000)'); // 先于首次 creditState：走种子转记路径
  ev(g, 'creditState()');
  const st = snap(g);
  expect(st.loanNotes['op385-1'].src).toBe('op385');
  const entries = st.ledger.filter(e => e.kind === '借款发生' && e.ref === 'op385-1');
  expect(entries).toHaveLength(1);
  expect(entries[0].day).toBe(214);
  expect(entries[0].note).toBe('存量推定');
  const view = ev(g, "GAME.sel.creditLoanView('op385-1')");
  expect(view.balance).toBe(150000);
  expect(view.principal).toBe(150000);
});

test('种子：SIM.tax.history 现存条目逐条转记且标存量推定', () => {
  const g = freshCreditOnly();
  put(g, 'SIM', { day: 214, min: 630, tax: { pendingReturns: [], history: [
    { day: 200, period: '2026年11月', title: '增值税', totalPaid: 42000, taxDue: 42000, lateFee: 0 },
    { day: 190, period: '2026年10月', title: '增值税', totalPaid: 43000, taxDue: 42000, lateFee: 500 },
  ] } });
  ev(g, 'creditState()');
  const st = snap(g);
  const tax = st.ledger.filter(e => e.cat === '纳税');
  expect(tax).toHaveLength(2);
  expect(tax.every(e => e.note === '存量推定')).toBe(true);
  expect(tax.map(e => e.kind).sort()).toEqual(['按时缴纳', '逾期缴纳']);
});

test('账户索引不存金额副本：改原台账余额，报告/账户视图即时跟随', () => {
  const g = fresh();
  ev(g, 'GAME.mut.money.borrowOp385(100000)');
  tick(g, 215);
  ev(g, 'GAME.state.money.loans[0].balance = 43210'); // 只动原台账
  const view = ev(g, "GAME.sel.creditLoanView('op385-1')");
  expect(view.balance).toBe(43210);
  const rep = ev(g, 'GAME.sel.creditReport()');
  const row = rep.openLoans.find(v => v.ref === 'op385-1');
  expect(row.balance).toBe(43210);
  const st = snap(g);
  Object.values(st.loanNotes).forEach(n => {
    expect(Object.keys(n).sort()).toEqual(['dueDay', 'src', 'takenDay']);
  });
});

/* ================= 账本只追加（§10.1） ================= */
test('落账唯一入口形状：mut.credit 只有 record/addPublic/applyRepair/applyTaxReeval/noteInquiry', () => {
  const g = fresh();
  expect(ev(g, 'Object.keys(GAME.mut.credit).sort()')).toEqual(['addPublic', 'applyRepair', 'applyTaxReeval', 'noteInquiry', 'record']);
});

test('账本滚动：超 800 条只丢最旧良好级，不良/严重永不滚出', () => {
  const g = fresh();
  setDay(g, 300);
  ev(g, `(function(){ for (var i = 0; i < 810; i++) creditRecord('供应商', '按时付款', 's' + i, { day: 300, level: '良好' }); })()`);
  ev(g, `(function(){ for (var i = 0; i < 10; i++) creditRecord('信贷', '逾期', 'bad' + i, { day: 300, days: 5, level: '不良' }); })()`);
  const st = snap(g);
  expect(st.ledger.length).toBeLessThanOrEqual(810);
  expect(st.ledger.filter(e => e.level === '不良')).toHaveLength(10);
  expect(st.ledger.filter(e => e.ref === 'bad0')).toHaveLength(1);
  // 全是不良时允许超上限，一条不丢
  const g2 = fresh();
  setDay(g2, 300);
  ev(g2, `(function(){ for (var i = 0; i < 810; i++) creditRecord('信贷', '逾期', 'x' + i, { day: 300, days: 5, level: '不良' }); })()`);
  expect(snap(g2).ledger).toHaveLength(810);
});

/* ================= B2 逾期统一口径（§3.2） ================= */
test('B2 银行贷款逾期：到期日不判、升档各落一笔、同档不重复、结清落逾期结清', () => {
  const g = fresh();
  bankLoan(g, 'bl-1', 290, 300, 200000);
  tick(g, 300);
  const count = () => snap(g).ledger.filter(e => e.kind === '逾期' && e.ref === 'bl-1').length;
  expect(count()).toBe(0); // 到期日当天不判逾期
  tick(g, 305);
  expect(count()).toBe(1);
  let es = snap(g).ledger.filter(e => e.kind === '逾期' && e.ref === 'bl-1');
  expect(es[0].days).toBe(5);
  expect(es[0].level).toBe('不良');
  tick(g, 306);
  expect(count()).toBe(1); // 同档不重复
  tick(g, 340); // 逾期 40 天 → 第 2 档
  expect(count()).toBe(2);
  tick(g, 395); // 逾期 95 天 → 第 3 档
  es = snap(g).ledger.filter(e => e.kind === '逾期' && e.ref === 'bl-1');
  expect(es).toHaveLength(3);
  expect(es[2].level).toBe('严重');
  ev(g, "GAME.state.bank.bankLoans[0].status = 'cleared'; GAME.state.bank.bankLoans[0].balance = 0;");
  tick(g, 396);
  const st = snap(g);
  expect(st.ledger.some(e => e.kind === '逾期结清' && e.ref === 'bl-1')).toBe(true);
  expect(st._ovStage['bl-1']).toBe(0);
  const view = ev(g, "GAME.sel.creditLoanView('bl-1')");
  expect(view.status).toBe('已结清（曾逾期）');
});

test('B2 op385 无到期日：余额增=利息滚本（不良信号），不产生到期逾期', () => {
  const g = fresh();
  ev(g, 'GAME.mut.money.borrowOp385(100000)');
  tick(g, 300);
  ev(g, 'GAME.state.money.loans[0].balance = 100800'); // 利息滚本 +800
  tick(g, 301);
  let st = snap(g);
  const rolls = st.ledger.filter(e => e.kind === '利息滚本' && e.ref === 'op385-1');
  expect(rolls).toHaveLength(1);
  expect(rolls[0].amount).toBe(800);
  expect(rolls[0].level).toBe('不良');
  expect(st.ledger.some(e => e.kind === '逾期' && e.ref === 'op385-1')).toBe(false);
  // 还款与结清：曾滚本 → 逾期结清
  ev(g, 'GAME.state.money.loans[0].balance = 50000');
  tick(g, 302);
  ev(g, 'GAME.state.money.loans[0].balance = 0');
  tick(g, 303);
  st = snap(g);
  expect(st.ledger.some(e => e.kind === '还款' && e.ref === 'op385-1' && e.amount === 50800)).toBe(true);
  expect(st.ledger.some(e => e.kind === '逾期结清' && e.ref === 'op385-1')).toBe(true);
  // 无滚本的正常结清只记「结清」
  const g2 = fresh();
  ev(g2, 'GAME.mut.money.borrowOp385(50000)');
  tick(g2, 300);
  ev(g2, 'GAME.state.money.loans[0].balance = 0');
  tick(g2, 301);
  const st2 = snap(g2);
  expect(st2.ledger.some(e => e.kind === '结清' && e.ref === 'op385-1')).toBe(true);
  expect(st2.ledger.some(e => e.kind === '逾期结清')).toBe(false);
});

/* ================= 纳税等级（§4.2） ================= */
test('纳税即时调整：欠税降一档、再欠降到底、税务处罚直降 D（保护期不拦）', () => {
  const g = fresh();
  setDay(g, 220); // 保护期内：纳税即时降级不受保护期影响（SPLICE §5）
  ev(g, "creditRecord('纳税', '欠税发生', 'bill-a', { day: 220, amount: 10000, level: '不良' })");
  expect(ev(g, 'GAME.sel.creditTaxGrade()')).toBe('C');
  ev(g, "creditRecord('纳税', '欠税发生', 'bill-b', { day: 220, amount: 10000, level: '不良' })");
  expect(ev(g, 'GAME.sel.creditTaxGrade()')).toBe('D');
  const g2 = fresh();
  setDay(g2, 300);
  ev(g2, "creditRecord('纳税', '税务处罚', 'bill-c', { day: 300, level: '严重' })");
  expect(ev(g2, 'GAME.sel.creditTaxGrade()')).toBe('D');
  expect(ev(g2, 'GAME.sel.creditInvoiceCap()')).toBe(0.5);
});

test('欠税全周期（SIM 桩）：逾期落账→缴清配对同 ref→欠税关闭→可复评', () => {
  const g = fresh();
  put(g, 'SIM', { day: 300, min: 630, tax: { pendingReturns: [
    { id: 'bill-1', period: '2027年1月', title: '增值税', taxDue: 50000, dueDay: 295, status: '逾期' },
  ], history: [] } });
  tick(g, 300);
  let st = snap(g);
  expect(st.ledger.map(e => e.kind)).toEqual(expect.arrayContaining(['应申报', '逾期申报', '欠税发生']));
  expect(ev(g, 'creditTaxOpenArrears()')).toHaveLength(1);
  expect(ev(g, 'GAME.sel.creditTaxGrade()')).toBe('C');
  expect(ev(g, 'creditApplyTaxReeval()')).toBeNull(); // 欠税未清不能复评
  ev(g, "SIM.tax.pendingReturns = []; SIM.tax.history = [{ day: 302, period: '2027年1月', title: '增值税', totalPaid: 51000, taxDue: 50000, lateFee: 1000 }]; SIM.day = 302;");
  tick(g, 302);
  st = snap(g);
  const cleared = st.ledger.filter(e => e.kind === '欠税缴清');
  expect(cleared).toHaveLength(1);
  expect(cleared[0].ref).toBe('bill-1'); // 与欠税发生同 ref 配对
  expect(ev(g, 'creditTaxOpenArrears()')).toHaveLength(0);
  expect(ev(g, 'GAME.sel.creditBankFeed()').tax.arrearsOpen).toBe(0);
  const r = ev(g, 'creditApplyTaxReeval()');
  expect(r && r.status).toBe('审核中');
});

test('欠税催告期满：税务处罚公共记录 + 纳税处罚事实 + 直降 D（§5.1）', () => {
  const g = fresh();
  put(g, 'SIM', { day: 300, min: 630, tax: { pendingReturns: [
    { id: 'bill-9', period: '2027年2月', title: '增值税', taxDue: 30000, dueDay: 295, status: '逾期' },
  ], history: [] } });
  tick(g, 300);
  ev(g, 'SIM.day = 311;');
  tick(g, 311); // 逾期 16 天 > 催告期 15 天
  const st = snap(g);
  const pub = st.public.filter(p => p.kind === '税务处罚');
  expect(pub).toHaveLength(1);
  expect(pub[0].publicUntil).toBe(311 + 90); // 一般级公示 90 天
  expect(st.ledger.some(e => e.cat === '纳税' && e.kind === '税务处罚' && e.ref === 'bill-9')).toBe(true);
  expect(ev(g, 'GAME.sel.creditTaxGrade()')).toBe('D');
});

test('复评封顶：降级前 B、两笔欠税掉到 D，缴清复评 15 天后只回到 C', () => {
  const g = fresh();
  setDay(g, 300);
  ev(g, "creditRecord('纳税', '欠税发生', 'a1', { day: 300, amount: 1000, level: '不良' })");
  ev(g, "creditRecord('纳税', '欠税发生', 'a2', { day: 300, amount: 1000, level: '不良' })");
  expect(ev(g, 'GAME.sel.creditTaxGrade()')).toBe('D');
  ev(g, "creditRecord('纳税', '欠税缴清', 'a1', { day: 301, level: '良好' })");
  ev(g, "creditRecord('纳税', '欠税缴清', 'a2', { day: 301, level: '良好' })");
  setDay(g, 302);
  expect(ev(g, 'creditApplyTaxReeval()')).not.toBeNull();
  tick(g, 316); // 14 天：未出结果
  expect(ev(g, 'GAME.sel.creditTaxGrade()')).toBe('D');
  tick(g, 317); // 15 天：复评通过，封顶 = 降级前一档之下（B 之下 = C）
  expect(ev(g, 'GAME.sel.creditTaxGrade()')).toBe('C');
  const st = snap(g);
  expect(st.taxGrade.hist[st.taxGrade.hist.length - 1].via).toBe('复评');
});

/* 年度评定查表（§4.2）：每档一个 fixture */
function evalFixture(build) {
  const g = fresh();
  const y2027 = (m, d) => dayOf(g, 2027, m, d);
  build(g, y2027);
  setDay(g, dayOf(g, 2028, 4, 2));
  return ev(g, 'creditTaxEvalYear(2027)');
}
test('年度评定：全年按时足额 → A', () => {
  const r = evalFixture((g, d) => {
    [3, 6, 9].forEach((m, i) => ev(g, `creditRecord('纳税', '按时缴纳', 'p${i}', { day: ${d(m, 10)}, amount: 40000, level: '良好' })`));
  });
  expect(r.grade).toBe('A');
});
test('年度评定：逾期 1 期已补正 → B', () => {
  const r = evalFixture((g, d) => {
    ev(g, `creditRecord('纳税', '按时缴纳', 'p1', { day: ${d(3, 10)}, amount: 40000, level: '良好' })`);
    ev(g, `creditRecord('纳税', '逾期缴纳', 'p2', { day: ${d(6, 20)}, amount: 40000, level: '不良' })`);
  });
  expect(r.grade).toBe('B');
});
test('年度评定：逾期超 2 期 → C；欠税已缴清 → C', () => {
  const r1 = evalFixture((g, d) => {
    [3, 5, 7].forEach((m, i) => ev(g, `creditRecord('纳税', '逾期申报', 'o${i}', { day: ${d(m, 20)}, level: '不良' })`));
    ev(g, `creditRecord('纳税', '按时缴纳', 'p1', { day: ${d(9, 10)}, amount: 40000, level: '良好' })`);
  });
  expect(r1.grade).toBe('C');
  const r2 = evalFixture((g, d) => {
    ev(g, `creditRecord('纳税', '欠税发生', 'ax', { day: ${d(5, 10)}, amount: 9000, level: '不良' })`);
    ev(g, `creditRecord('纳税', '欠税缴清', 'ax', { day: ${d(6, 10)}, level: '良好' })`);
    ev(g, `creditRecord('纳税', '按时缴纳', 'p1', { day: ${d(9, 10)}, amount: 40000, level: '良好' })`);
  });
  expect(r2.grade).toBe('C');
});
test('年度评定：欠税未缴 → D；有税务处罚 → D；无任何记录 → M', () => {
  const r1 = evalFixture((g, d) => {
    ev(g, `creditRecord('纳税', '欠税发生', 'ax', { day: ${d(5, 10)}, amount: 9000, level: '不良' })`);
    ev(g, `creditRecord('纳税', '按时缴纳', 'p1', { day: ${d(9, 10)}, amount: 40000, level: '良好' })`);
  });
  expect(r1.grade).toBe('D');
  const r2 = evalFixture((g, d) => {
    ev(g, `creditRecord('纳税', '税务处罚', 'ax', { day: ${d(5, 10)}, level: '严重' })`);
    ev(g, `creditRecord('纳税', '按时缴纳', 'p1', { day: ${d(9, 10)}, amount: 40000, level: '良好' })`);
  });
  expect(r2.grade).toBe('D');
  const r3 = evalFixture(() => {});
  expect(r3.grade).toBe('M');
});
test('年度评定节奏：4 月第一个游戏日自动评上一年，只评一次', () => {
  const g = fresh();
  const apr1 = dayOf(g, 2027, 4, 1); // 开局后第一个 4 月：评 2026（开局年，不完整 → 只登记不评）
  tick(g, apr1);
  let st = snap(g);
  expect(st._lastEvalYear).toBe(2026);
  const apr2 = dayOf(g, 2028, 4, 1);
  ev(g, `creditRecord('纳税', '按时缴纳', 'p1', { day: ${dayOf(g, 2027, 6, 10)}, amount: 40000, level: '良好' })`);
  tick(g, apr2);
  st = snap(g);
  expect(st._lastEvalYear).toBe(2027);
  expect(st.taxGrade.grade).toBe('A');
  const histLen = st.taxGrade.hist.length;
  tick(g, apr2 + 1);
  expect(snap(g).taxGrade.hist.length).toBe(histLen); // 同年不重评
});

/* ================= 失信梯度（§7） ================= */
test('B4 保护期只记不用：第 214–243 天负面事实记提示级，244 天起全量生效', () => {
  const g = fresh();
  bankLoan(g, 'bl-p', 215, 219, 100000); // 到期日 219，保护期内逾期
  for (let d = 220; d <= 243; d++) {
    tick(g, d);
    expect(ev(g, 'GAME.sel.creditTier()')).toBe(0);
  }
  const st = snap(g);
  const es = st.ledger.filter(e => e.kind === '逾期' && e.ref === 'bl-p');
  expect(es).toHaveLength(1); // 事实照记
  expect(es[0].level).toBe('提示');
  expect(es[0]._noTier).toBe(true);
  tick(g, 244); // 保护期满：逾期已 25 天 > 15 → 2 档全量生效
  expect(ev(g, 'GAME.sel.creditTier()')).toBe(2);
  expect(ev(g, 'creditComputeTier(creditState(), 244)')).toBe(2);
});

test('读档宽限：宽限内负面事实永不进梯度（§14）', () => {
  const g = fresh();
  setDay(g, 300);
  ev(g, 'creditRestore()'); // 宽限至 307
  ev(g, "creditState().loanNotes['gl-1'] = { src: 'bank', takenDay: 260, dueDay: 265 };");
  ev(g, "creditRecord('信贷', '逾期', 'gl-1', { day: 305, days: 40, level: '不良' })");
  const st = snap(g);
  const e = st.ledger.find(x => x.ref === 'gl-1');
  expect(e.level).toBe('提示');
  expect(e._neverTier).toBe(true);
  expect(ev(g, 'creditComputeTier(creditState(), 400)')).toBe(0);
});

test('梯度分档：>15 天未结清=2、两笔严重未结清=3、欠税+处罚=3、单条公示=1、两条公示=2、诉讼=2', () => {
  const tierAt = (setup) => { const g = fresh(); setDay(g, 300); setup(g); return ev(g, 'creditComputeTier(creditState(), 300)'); };
  expect(tierAt(g => {
    ev(g, "creditState().loanNotes['L1'] = { src: 'bank', takenDay: 270, dueDay: 280 };");
    ev(g, "creditRecord('信贷', '逾期', 'L1', { day: 296, days: 16, level: '不良' })");
  })).toBe(2);
  expect(tierAt(g => {
    ['L1', 'L2'].forEach(r => {
      ev(g, `creditState().loanNotes['${r}'] = { src: 'bank', takenDay: 180, dueDay: 200 };`);
      ev(g, `creditRecord('信贷', '逾期', '${r}', { day: 295, days: 95, level: '严重' })`);
    });
  })).toBe(3);
  expect(tierAt(g => {
    ev(g, "creditRecord('纳税', '欠税发生', 'ax', { day: 300, amount: 5000, level: '不良' })");
    ev(g, "creditRecord('纳税', '税务处罚', 'ax', { day: 300, level: '严重' })");
  })).toBe(3);
  expect(tierAt(g => { ev(g, "creditAddPublic('食安处罚', '测试记录', { level: '轻微' })"); })).toBe(1);
  expect(tierAt(g => {
    ev(g, "creditAddPublic('食安处罚', '记录一', { level: '轻微' })");
    ev(g, "creditAddPublic('经营异常', '记录二', { level: '轻微' })");
  })).toBe(2);
  expect(tierAt(g => { ev(g, "creditAddPublic('司法诉讼', '诉讼记录', { level: '一般' })"); })).toBe(2);
});

test('梯度：轻微逾期结清在保留期内=1 档、过保留期回 0', () => {
  const g = fresh();
  ev(g, "creditState().loanNotes['L1'] = { src: 'bank', takenDay: 270, dueDay: 280 };");
  ev(g, "creditRecord('信贷', '逾期', 'L1', { day: 285, days: 5, level: '不良' })");
  ev(g, "creditRecord('信贷', '逾期结清', 'L1', { day: 290, level: '良好' })");
  expect(ev(g, 'creditComputeTier(creditState(), 300)')).toBe(1);
  expect(ev(g, 'creditComputeTier(creditState(), 290 + 181)')).toBe(0);
});

test('梯度解除观察期：2 档不良全清后先回 1 档观察 30 天，再回 0', () => {
  const g = fresh();
  setDay(g, 300);
  ev(g, "creditAddPublic('食安处罚', '记录一', { level: '轻微' })");
  ev(g, "creditAddPublic('经营异常', '记录二', { level: '轻微' })");
  tick(g, 300);
  expect(ev(g, 'GAME.sel.creditTier()')).toBe(2);
  ev(g, "creditState().public.forEach(function (p) { p.status = '已修复'; p.repairDay = 301; });");
  tick(g, 301);
  expect(ev(g, 'GAME.sel.creditTier()')).toBe(1); // 观察期
  tick(g, 330);
  expect(ev(g, 'GAME.sel.creditTier()')).toBe(1);
  tick(g, 331);
  expect(ev(g, 'GAME.sel.creditTier()')).toBe(0);
});

/* ================= B1 纯函数复算（§12） ================= */
test('B1 复算：富 fixture 下 bankFeed 与梯度可由 ledger+public+hist 纯函数复现', () => {
  const g = fresh();
  setDay(g, 300);
  // 信贷：op385 借款 + 滚本；银行贷款逾期未结清
  ev(g, 'GAME.mut.money.borrowOp385(120000)');
  ev(g, 'creditDaily(300)');
  ev(g, 'GAME.state.money.loans[0].balance = 120500');
  ev(g, 'creditDaily(301)');
  bankLoan(g, 'bl-9', 270, 280, 80000);
  ev(g, 'creditDaily(302)'); // 逾期 22 天落账
  // 纳税：一期按时、一期逾期已缴、一笔欠税未清
  ev(g, "creditRecord('纳税', '按时缴纳', 't1', { day: 290, amount: 30000, level: '良好' })");
  ev(g, "creditRecord('纳税', '逾期缴纳', 't2', { day: 295, amount: 31000, level: '不良' })");
  ev(g, "creditRecord('纳税', '欠税发生', 't3', { day: 298, amount: 20000, level: '不良' })");
  // 公共：一条公示中；查询：2 硬 1 软
  ev(g, "creditAddPublic('食安处罚', '测试公示', { level: '一般' })");
  ev(g, "creditNoteInquiry('icbc', '贷款审批', true); creditNoteInquiry('ccb', '贷款审批', true); creditNoteInquiry('self', '自查报告', false);");
  setDay(g, 302);
  ev(g, 'creditRecomputeTier(creditState(), 302)');
  const s = snap(g);
  const feed = ev(g, 'GAME.sel.creditBankFeed()');
  const expected = recomputeFeed(s, 302);
  expect(feed.repay).toEqual(expected.repay);
  expect(feed.tax).toEqual(expected.tax);
  expect(feed.inquiries30d).toBe(expected.inquiries30d);
  expect(feed.publicActive).toBe(expected.publicActive);
  expect(feed.tier).toBe(recomputeTier(s, 302));
  expect(ev(g, 'creditComputeTier(creditState(), 302)')).toBe(recomputeTier(s, 302));
  expect(feed.tier).toBe(2); // 欠税未清 + 逾期 22 天未结清
});

/* ================= 信用报告（§3.4） ================= */
test('报告五部分齐全且现算：基本信息/未结清/不良分保留期/公共/查询', () => {
  const g = fresh();
  ev(g, "creditState().loanNotes['L1'] = { src: 'bank', takenDay: 90, dueDay: 100 };");
  ev(g, "creditRecord('信贷', '逾期', 'L1', { day: 300, days: 10, level: '不良' })");
  ev(g, "creditRecord('信贷', '逾期结清', 'L1', { day: 310, level: '良好' })");
  ev(g, "creditState().loanNotes['L2'] = { src: 'bank', takenDay: 40, dueDay: 50 };");
  ev(g, "creditRecord('信贷', '逾期', 'L2', { day: 100, days: 8, level: '不良' })");
  ev(g, "creditRecord('信贷', '逾期结清', 'L2', { day: 110, level: '良好' })");
  setDay(g, 400);
  const rep = ev(g, 'GAME.sel.creditReport()');
  expect(Object.keys(rep).sort()).toEqual(['badCurrent', 'badHistory', 'basic', 'inquiries', 'openLoans', 'publicInfo']);
  expect(rep.basic.taxGrade).toBe('B');
  expect(rep.basic.accountBank).toBeNull(); // 银行未开户，不编造基本户行
  expect(rep.basic.company).toBe('行无疆餐饮管理有限公司');
  expect(rep.openLoans.map(v => v.ref)).toContain('old180');
  expect(rep.openLoans.find(v => v.ref === 'old180').balance).toBe(1800000);
  // L1 结清 90 天（保留期内）→ 正文；L2 结清 290 天 → 历史区
  expect(rep.badCurrent.some(e => (e.entry || e).ref === 'L1')).toBe(true);
  expect(rep.badCurrent.find(e => (e.entry || e).ref === 'L1').retainUntil).toBe(310 + 180);
  expect(rep.badHistory.some(e => (e.entry || e).ref === 'L2')).toBe(true);
  expect(rep.publicInfo.taxGrade).toBe('B');
});

test('报告自查记软查询：同日只记一笔，软查询不进硬查询计数', () => {
  const g = fresh();
  setDay(g, 300);
  ev(g, 'GAME.sel.creditReport()');
  ev(g, 'GAME.sel.creditReport()');
  const st = snap(g);
  expect(st.inquiries.filter(q => q.by === 'self' && !q.hard)).toHaveLength(1);
  expect(ev(g, 'GAME.sel.creditBankFeed()').inquiries30d).toBe(0);
});

/* ================= 查询信号（§3.5） ================= */
test('硬查询 30 天窗：窗内计数、31 天后滚出；软查询零负面', () => {
  const g = fresh();
  setDay(g, 300);
  ev(g, "creditNoteInquiry('icbc', '贷款审批', true); creditNoteInquiry('ccb', '贷款审批', true); creditNoteInquiry('cmb', '贷款审批', true);");
  expect(ev(g, 'GAME.sel.creditBankFeed()').inquiries30d).toBe(3);
  ev(g, "for (var i = 0; i < 10; i++) creditNoteInquiry('self', '自查报告', false);");
  expect(ev(g, 'GAME.sel.creditBankFeed()').inquiries30d).toBe(3);
  setDay(g, 330);
  expect(ev(g, 'GAME.sel.creditBankFeed()').inquiries30d).toBe(3); // 恰 30 天仍在窗内
  setDay(g, 331);
  expect(ev(g, 'GAME.sel.creditBankFeed()').inquiries30d).toBe(0);
  // 查询记录 180 天滚动清理
  setDay(g, 300);
  ev(g, "creditNoteInquiry('icbc', '贷款审批', true)");
  tick(g, 481);
  expect(snap(g).inquiries.filter(q => q.day === 300)).toHaveLength(0);
});

/* ================= §13 银行接口形状 ================= */
test('§13 接口：sel/mut 签名齐全，feed 字段与设计表逐项对齐', () => {
  const g = fresh();
  ['creditBankFeed', 'creditTaxGrade', 'creditTier', 'creditInvoiceCap', 'creditPayFacts', 'creditReport', 'creditLoanView', 'creditPublicActive', 'creditCalendar']
    .forEach(k => expect(typeof ev(g, 'GAME.sel.' + k), k).toBe('function'));
  ['record', 'noteInquiry', 'applyRepair', 'applyTaxReeval']
    .forEach(k => expect(typeof ev(g, 'GAME.mut.credit.' + k), k).toBe('function'));
  const feed = ev(g, 'GAME.sel.creditBankFeed()');
  expect(Object.keys(feed).sort()).toEqual(['inquiries30d', 'publicActive', 'repay', 'tax', 'tier']);
  expect(Object.keys(feed.repay).sort()).toEqual(['clearedCount', 'maxOverdueDays', 'openOverdue', 'openOverdueDays', 'overdueCount', 'rollovers']);
  expect(Object.keys(feed.tax).sort()).toEqual(['arrearsAmount', 'arrearsOpen', 'grade', 'overduePeriods365', 'paid365']);
  expect(ev(g, 'GAME.sel.creditTaxGrade()')).toBe('B');
  expect(ev(g, 'GAME.sel.creditInvoiceCap()')).toBe(1);
  // 供应商付款画像：一期无数据时全零不编造，落账后如实计数
  expect(ev(g, 'GAME.sel.creditPayFacts()')).toEqual({ days: 180, total: 0, onTime: 0, late: 0, openLate: 0, maxLateDays: 0 });
  setDay(g, 300);
  ev(g, "GAME.mut.credit.record('供应商', '按时付款', 'sup-1', { day: 300 })");
  ev(g, "GAME.mut.credit.record('供应商', '拖欠', 'sup-2', { day: 300, days: 12, level: '不良' })");
  const pf = ev(g, 'GAME.sel.creditPayFacts()');
  expect(pf.total).toBe(2); expect(pf.onTime).toBe(1); expect(pf.late).toBe(1); expect(pf.openLate).toBe(1); expect(pf.maxLateDays).toBe(12);
});

/* ================= 公共记录与修复（§5.2/§8） ================= */
test('公共记录公示期按等级查表；修复后 90 天内再犯同类公示期翻倍', () => {
  const g = fresh();
  setDay(g, 300);
  const a = ev(g, "creditAddPublic('食安处罚', '轻微记录', { level: '轻微' })");
  expect(a.publicUntil).toBe(330);
  const b = ev(g, "creditAddPublic('经营异常', '严重记录', { level: '严重' })");
  expect(b.publicUntil).toBe(480);
  ev(g, `(function(){ var p = creditState().public[0]; p.status = '已修复'; p.repairDay = 350; })()`);
  setDay(g, 400); // 距修复 50 天 ≤ 90 → 翻倍
  const c = ev(g, "creditAddPublic('食安处罚', '再犯记录', { level: '轻微' })");
  expect(c.publicUntil).toBe(400 + 60);
});

test('修复申请门槛：未履行/公示期未满拒；满足后审核 10 天转已修复并落账', () => {
  const g = fresh();
  setDay(g, 300);
  const rec = ev(g, "creditAddPublic('食安处罚', '待修复记录', { level: '轻微' })");
  expect(ev(g, `creditApplyRepair('${rec.id}')`)).toBeNull(); // 仍在公示中（未履行）
  ev(g, `(function(){ creditState().public[0].status = '已履行'; })()`);
  expect(ev(g, `creditApplyRepair('${rec.id}')`)).toBeNull(); // 公示期未满
  setDay(g, 330);
  const r = ev(g, `creditApplyRepair('${rec.id}')`);
  expect(r && r.status).toBe('审核中');
  expect(ev(g, `creditApplyRepair('${rec.id}')`)).toBeNull(); // 重复申请拒
  tick(g, 339);
  expect(snap(g).public[0].status).toBe('修复审核中');
  tick(g, 340); // 审核 10 天
  const st = snap(g);
  expect(st.public[0].status).toBe('已修复');
  expect(st.ledger.some(e => e.cat === '公共' && e.kind === '信用修复' && e.ref === rec.id)).toBe(true);
  expect(ev(g, 'GAME.sel.creditPublicActive()')).toHaveLength(0);
});

/* ================= 信用日历（§11） ================= */
test('信用日历：还款/申报/评定/公示到期四类齐全、按日排序、窗外不入', () => {
  const g = fresh();
  bankLoan(g, 'bl-c', 290, 320, 60000);
  ev(g, 'creditDaily(300)');
  put(g, 'SIM', { day: 300, min: 630, tax: { pendingReturns: [
    { id: 'bill-c', period: '2027年3月', title: '增值税', taxDue: 12345, dueDay: 315, status: '待申报' },
  ], history: [] } });
  setDay(g, 300);
  ev(g, "creditAddPublic('经营异常', '证照记录', { level: '轻微' })"); // 公示到期 330
  const cal = ev(g, 'GAME.sel.creditCalendar(300, 360)');
  const kinds = cal.map(x => x.kind);
  expect(kinds).toEqual(expect.arrayContaining(['还款', '申报', '公示到期']));
  expect(cal.find(x => x.kind === '还款').day).toBe(320);
  expect(cal.find(x => x.kind === '申报').amount).toBe(12345);
  for (let i = 1; i < cal.length; i++) expect(cal[i].day).toBeGreaterThanOrEqual(cal[i - 1].day);
  expect(ev(g, 'GAME.sel.creditCalendar(400, 460)').some(x => x.kind === '还款')).toBe(false);
});

/* ================= SPLICE §4 冒烟（沙箱版） ================= */
test('SPLICE 冒烟：借 op385→过一天落账→硬查询计数（§4 控制台清单）', () => {
  const g = fresh();
  const st0 = snap(g);
  expect(st0.taxGrade.grade).toBe('B');
  expect(st0.loanNotes.old180).toBeTruthy();
  const rep = ev(g, 'GAME.sel.creditReport()');
  expect(rep.openLoans.some(v => v.ref === 'old180' && v.balance === 1800000)).toBe(true);
  expect(rep.badCurrent).toHaveLength(0);
  ev(g, 'GAME.mut.money.borrowOp385(100000)');
  ev(g, 'GAME.mut.time.advanceDays(1)');
  const st = snap(g);
  expect(st.ledger.some(e => e.kind === '借款发生' && e.ref === 'op385-1')).toBe(true);
  const feed = ev(g, 'GAME.sel.creditBankFeed()');
  expect(typeof feed.repay.clearedCount).toBe('number');
  expect(feed.inquiries30d).toBe(0);
  ev(g, "GAME.mut.credit.noteInquiry('icbc', '贷款审批', true)");
  expect(ev(g, 'GAME.sel.creditBankFeed()').inquiries30d).toBe(1);
});

/* ================= B3 现金侧（一期口径） ================= */
test('B3 一期无罚款：推进多日后 ledger 无凭空罚款条目、credit 不动现金', () => {
  const g = fresh();
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, 'GAME.mut.money.borrowOp385(80000)');
  for (let d = 215; d <= 260; d++) tick(g, d);
  const st = snap(g);
  expect(st.ledger.some(e => /罚款/.test(e.kind))).toBe(false);
  expect(st.public).toHaveLength(0);
  // credit 巡查本身不经手现金：现金变化只来自借款本金（利息由 SIM 扣，harness 无 SIM）
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + 80000);
});

/* ================= H1 存档往返 ================= */
test('H1 credit 域序列化→恢复后状态等价（feed/梯度/等级/账本条数）', () => {
  const g = fresh();
  setDay(g, 300);
  ev(g, 'GAME.mut.money.borrowOp385(90000)');
  ev(g, 'creditDaily(300)');
  bankLoan(g, 'bl-s', 270, 285, 70000);
  ev(g, 'creditDaily(302)');
  ev(g, "creditRecord('纳税', '欠税发生', 'sv-1', { day: 302, amount: 15000, level: '不良' })");
  ev(g, "creditNoteInquiry('icbc', '贷款审批', true)");
  ev(g, 'creditRecomputeTier(creditState(), 302)');
  const feed1 = ev(g, 'GAME.sel.creditBankFeed()');
  const tier1 = ev(g, 'GAME.sel.creditTier()');
  const grade1 = ev(g, 'GAME.sel.creditTaxGrade()');
  const raw = ev(g, 'JSON.stringify(GAME.state.credit)');
  const len1 = JSON.parse(raw).ledger.length;

  const g2 = createGameWithNewMods();
  put(g2, '__rawCredit', raw);
  ev(g2, 'GAME.state.credit = JSON.parse(__rawCredit); GAME.state.time.day = 302;');
  // 恢复侧需要同样的原台账才能读出金额（存档本体是 GAME.state 全量克隆，此处补齐 money 台账）
  ev(g2, 'GAME.mut.money.borrowOp385(90000)');
  ev(g2, "GAME.state.bank = { bankLoans: [{ id: 'bl-s', takenDay: 270, dueDay: 285, balance: 70000, principal: 70000, status: 'active' }] };");
  ev(g2, 'creditRestore()');
  const feed2 = ev(g2, 'GAME.sel.creditBankFeed()');
  expect(JSON.parse(JSON.stringify(feed2))).toEqual(JSON.parse(JSON.stringify(feed1)));
  expect(ev(g2, 'GAME.sel.creditTier()')).toBe(tier1);
  expect(ev(g2, 'GAME.sel.creditTaxGrade()')).toBe(grade1);
  expect(snap(g2).ledger).toHaveLength(len1);
  const view2 = ev(g2, "GAME.sel.creditLoanView('op385-1')");
  expect(view2.balance).toBe(90000);
});

test('H9 存档格式不变：save.js 中 TWIN_SAVE_FORMAT 仍为 1', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const sb = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const src = fs.readFileSync(path.join(sb, 'save.js'), 'utf8');
  expect(src).toMatch(/var TWIN_SAVE_FORMAT = 1;/);
});

/* ================= fast-check 属性 ================= */
test('fc 属性：随机落账序列下 id 唯一递增、既有条目逐字不变（只追加）', () => {
  fc.assert(fc.property(
    fc.array(fc.record({
      cat: fc.constantFrom('信贷', '纳税', '用工', '供应商', '公共'),
      kind: fc.constantFrom('借款发生', '还款', '逾期', '欠税发生', '按时缴纳', '拖欠'),
      level: fc.constantFrom('良好', '提示', '不良', '严重'),
      dayOff: fc.integer({ min: 0, max: 200 }),
      amount: fc.integer({ min: 0, max: 1000000 }),
    }), { minLength: 1, maxLength: 120 }),
    (ops) => {
      const g = fresh();
      let prevJson = '[]';
      ops.forEach((op, i) => {
        ev(g, `creditRecord('${op.cat}', '${op.kind}', 'r${i}', { day: ${300 + op.dayOff}, amount: ${op.amount}, level: '${op.level}' })`);
        const cur = ev(g, 'JSON.stringify(creditState().ledger)');
        const prev = JSON.parse(prevJson);
        const now = JSON.parse(cur);
        // 条数 ≤800 时前缀必须逐字保留（只追加）
        expect(now.slice(0, prev.length)).toEqual(prev);
        prevJson = cur;
      });
      const st = snap(g);
      const ids = st.ledger.map(e => e.id);
      expect(new Set(ids).size).toBe(ids.length);
      const seqs = ids.map(x => parseInt(x.slice(2), 10));
      for (let i = 1; i < seqs.length; i++) expect(seqs[i]).toBeGreaterThan(seqs[i - 1]);
    }
  ), { numRuns: 25 });
});

test('fc 属性：随机信贷/纳税流水下 bankFeed 与独立复算逐项相等', () => {
  fc.assert(fc.property(
    fc.array(fc.record({
      cat: fc.constantFrom('信贷', '纳税'),
      kind: fc.constantFrom('借款发生', '利息滚本', '逾期', '结清', '逾期结清', '按时缴纳', '逾期缴纳', '逾期申报', '欠税发生', '欠税缴清'),
      ref: fc.constantFrom('L1', 'L2', 't1', 't2'),
      dayOff: fc.integer({ min: 0, max: 300 }),
      days: fc.integer({ min: 1, max: 120 }),
      amount: fc.integer({ min: 0, max: 200000 }),
    }), { minLength: 0, maxLength: 60 }),
    fc.array(fc.record({ hard: fc.boolean(), dayOff: fc.integer({ min: 0, max: 60 }) }), { maxLength: 10 }),
    (ops, inqs) => {
      const g = fresh();
      setDay(g, 600);
      ops.forEach(op => {
        const lvl = (op.kind === '逾期' || op.kind === '欠税发生' || op.kind === '利息滚本') ? '不良' : '良好';
        ev(g, `creditRecord('${op.cat}', '${op.kind}', '${op.ref}', { day: ${300 + op.dayOff}, days: ${op.days}, amount: ${op.amount}, level: '${lvl}' })`);
      });
      inqs.forEach(q => {
        ev(g, `(function(){ var st = creditState(); st.inquiries.push({ day: ${570 + q.dayOff}, by: 'x', reason: '贷款审批', hard: ${q.hard} }); })()`);
      });
      const s = snap(g);
      const feed = ev(g, 'GAME.sel.creditBankFeed()');
      const expected = recomputeFeed(s, 600);
      expect(feed.repay).toEqual(expected.repay);
      expect(feed.tax).toEqual(expected.tax);
      expect(feed.inquiries30d).toBe(expected.inquiries30d);
      expect(feed.publicActive).toBe(expected.publicActive);
    }
  ), { numRuns: 40 });
});

test('fc 属性：任意流水下梯度复算确定（同 fixture 两次同值）且恒在 0–3', () => {
  fc.assert(fc.property(
    fc.array(fc.record({
      kind: fc.constantFrom('逾期', '逾期结清', '结清', '利息滚本', '欠税发生', '欠税缴清', '税务处罚'),
      cat: fc.constantFrom('信贷', '纳税'),
      ref: fc.constantFrom('L1', 'L2'),
      dayOff: fc.integer({ min: 0, max: 200 }),
      days: fc.integer({ min: 1, max: 150 }),
    }), { minLength: 0, maxLength: 40 }),
    (ops) => {
      const g = fresh();
      setDay(g, 600);
      ops.forEach(op => {
        if (op.cat === '信贷' && !['逾期', '逾期结清', '结清', '利息滚本'].includes(op.kind)) return;
        if (op.cat === '纳税' && !['欠税发生', '欠税缴清', '税务处罚'].includes(op.kind)) return;
        const lvl = op.kind === '结清' || op.kind === '逾期结清' || op.kind === '欠税缴清' ? '良好' : '不良';
        ev(g, `creditRecord('${op.cat}', '${op.kind}', '${op.ref}', { day: ${350 + op.dayOff}, days: ${op.days}, level: '${lvl}' })`);
      });
      const t1 = ev(g, 'creditComputeTier(creditState(), 600)');
      const t2 = ev(g, 'creditComputeTier(creditState(), 600)');
      expect(t1).toBe(t2);
      expect(t1).toBeGreaterThanOrEqual(0);
      expect(t1).toBeLessThanOrEqual(3);
      expect(t1).toBe(recomputeTier(snap(g), 600));
    }
  ), { numRuns: 40 });
});
