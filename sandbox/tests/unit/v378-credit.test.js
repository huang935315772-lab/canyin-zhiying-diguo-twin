/* twin v3.78 · 信用怎么传到钱袋子（credit378.js）：应付/
 * 贷款/税款逾期→企业信用与纳税信用→银行利率授信、供
 * 应商账期、房东押金→现金周转天数与利息拆解→亲手提前
 * 结清一笔货款或提交信用修复材料（两步确认、经现有出
 * 口/一处现金出口真扣、凭证、冷却、拒绝零副作用）→回
 * 看对照。只读现账暂缺明说不编、只看不落键、读档清洗
 * 防假记录挤占，投诉预警不等于违法。 */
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

/* 游戏日 214 = 2026年12月3日。逾期货款 1 笔 ¥81,200
 * （含罚息 ¥1,200）；还没到期的货款：江南果菜 ¥60,000
 * 还有 10 天到期、谈下早付折扣 2%（下单 4 天前，窗口
 * 内），提前结清实付 ¥58,800 省 ¥1,200；白云肉联
 * ¥40,000 还有 30 天到期。银行贷款 ¥100 万年利率
 * 3.60% + 逾期 ¥20 万年利率 5.00%，经营贷 ¥50 万年利
 * 率 3.85%，其余欠款 ¥10 万认不出利率。每天利息银行
 * 约 ¥126、经营贷约 ¥53。逾期税单 ¥30,000，三十天内
 * 待缴税款共 ¥80,000；未来三十天到期要付货款 ¥181,200
 * + 贷款 ¥300,000 + 税款 ¥80,000 = ¥561,200，现金
 * ¥500,000 还差 ¥61,200。近三十天有账 10 天，每天进
 * ¥20,000 出 ¥22,000，平均每天净出 ¥2,000，现金能撑
 * 250 天，已记利息 ¥15,000。信用分 72（A 级，档位利率
 * 不加不减、授信系数 1，再掉一档每借一百万一年多付
 * ¥6,000），纳税信用 B 级。供应商账期 38/46/30 天平
 * 均 38 天。已签铺子押 2 个月、押金压了 ¥60,000，在谈
 * 铺子对方开押 3 个月。公示记录一条已履行、公示期已
 * 满可提交修复材料（工时 ¥1,500），一条还没履行完。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'kitchen/kitchen.js'); /* 提前结清走中央厨房原有出口 */
  load(g, 'credit378.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.money.loan = 1800000;
  GAME.state.money.loans = [
    { id: 'op1', kind: 'op385', balance: 500000, rate: 0.0385 } ];
  GAME.state.money.journalDaily = {};
  for (var d = 205; d <= 214; d++) {
    GAME.state.money.journalDaily[d] = { inC: 2000000, outC: 2200000,
      byAcct: { labor: -800000, tax: -100000, rent: -200000,
        util: -50000, interest: -150000 } };
  }
  GAME.state.kitchen = { suppliers: [
      { id: 'sup-meat', name: '白云肉联食品', inv: '五花肉（冷鲜）',
        termsDays: 38, rel: 75 },
      { id: 'sup-veg', name: '江南果菜批发', inv: '青菜（时令）',
        termsDays: 46, rel: 80,
        earlyPay: { rate: 0.02, windowDays: 10, sinceDay: 200 } },
      { id: 'sup-rice', name: '南方面粉集团', inv: '面粉（高筋）',
        termsDays: 30, rel: 68 } ],
    supply: { deliveries: [], payables: [
      { id: 'pay-overdue', supId: 'sup-meat', supName: '白云肉联食品',
        amount: 80000, lateFee: 1200, dueDay: 204, state: '逾期',
        note: '五花肉（冷鲜）货款' },
      { id: 'pay-soon', supId: 'sup-veg', supName: '江南果菜批发',
        amount: 60000, lateFee: 0, dueDay: 224, createdDay: 210,
        state: '待付', note: '青菜（时令）货款' },
      { id: 'pay-later', supId: 'sup-meat', supName: '白云肉联食品',
        amount: 40000, lateFee: 0, dueDay: 244, createdDay: 214,
        state: '待付', note: '五花肉（冷鲜）货款' } ] },
    ledger: [], log: [], seq: 10 };
  GAME.state.bank.bankLoans = [
    { id: 'loan1', bankId: 'icbc', kind: 'business', status: 'active',
      balance: 1000000, rate: 0.036, dueDay: 300, takenDay: 100,
      schedule: [ { amt: 50000, dueDay: 200, status: '逾期' },
                  { amt: 50000, dueDay: 230, status: '待付' } ] },
    { id: 'loan2', bankId: 'icbc', kind: 'credit', status: 'overdue',
      balance: 200000, rate: 0.05, dueDay: 200, takenDay: 50,
      schedule: [] } ];
  GAME.state.credit.tier = 1;
  GAME.state.credit.taxGrade = { grade: 'B', sinceDay: 214,
    lastEvalDay: 0, nextEvalDay: 333, hist: [] };
  GAME.state.credit.ledger = [
    { id: 'CR1', day: 200, cat: '信贷', kind: '逾期', ref: 'loan2',
      days: 14, level: '不良' },
    { id: 'CR2', day: 205, cat: '纳税', kind: '欠税发生', ref: 'vat1',
      amount: 30000, level: '不良' },
    { id: 'CR3', day: 204, cat: '供应商', kind: '拖欠',
      ref: 'pay-overdue', amount: 81200, level: '不良' } ];
  GAME.state.credit.public = [
    { id: 'CP1', day: 180, kind: '食安整改', title: '后厨整改公示',
      status: '公示中', fulfilled: true, publicUntil: 210 },
    { id: 'CP2', day: 210, kind: '价格公示', title: '明码标价公示',
      status: '公示中', publicUntil: 300 } ];
  GAME.state.credit.repairs = [];
  GAME.state.credit.inquiries = [
    { day: 210, by: 'icbc', reason: '贷款审批', hard: true } ];
  GAME.state.capital = { taxPayableC: 1234500, payablesC: 0 };
  GAME.state.cross.expPrep = { v: 1, seq: 2, projects: [
    { id: 'p1', stage: '装修中', rentMonthly: 30000, depositPaid: 60000,
      lease: { signedDay: 200, freeDays: 45, escalatePct: 4,
        depositMonths: 2 } },
    { id: 'p2', stage: '选址评估', rentMonthly: 40000,
      leasePreview: { depositMonths: 3 } } ] };
  SIM = { tax: { pendingReturns: [
      { id: 'vat1', kind: 'vat', title: '增值税申报', period: '2026年10月',
        taxDue: 30000, dueDay: 210, status: '逾期' },
      { id: 'cit1', kind: 'cit', title: '企业所得税申报',
        period: '2026年四季度', taxDue: 50000, dueDay: 230,
        status: '待申报' } ],
    history: [] } };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, kitchen: GAME.state.kitchen,
  bank: GAME.state.bank, credit: GAME.state.credit,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.credit378)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('整条链读现账：逾期→信用→银行供应商房东→周转利息，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'credit378View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.payables).toMatchObject({ count: 3, totalYuan: 181200,
    overdueCount: 1, overdueYuan: 81200, overdueMaxDays: 10,
    lateFeeYuan: 1200, monthYuan: 181200 });
  expect(v.loans).toMatchObject({ bankTotalYuan: 1200000,
    opTotalYuan: 500000, loanTotalYuan: 1800000, otherYuan: 100000,
    overdueCount: 2, overdueBalanceYuan: 1200000,
    overdueInstYuan: 50000, dueMonthYuan: 300000,
    bankDailyInterestYuan: 126, opDailyInterestYuan: 53,
    rateMissingYuan: 100000 });
  expect(v.tax).toMatchObject({ pendingCount: 2, pendingYuan: 80000,
    overdueCount: 1, overdueYuan: 30000, monthYuan: 80000,
    withholdingYuan: 12345 });
  expect(v.credit).toMatchObject({ tier: 1, tierLabel: '关注',
    taxGrade: 'B', arrearsOpenCount: 1, arrearsOpenYuan: 30000,
    publicActiveCount: 1, hardInquiries30: 1 });
  expect(v.credit.counts).toMatchObject({ loanOverdue: 1,
    taxArrears: 1, supplierLate: 1 });
  expect(v.bank.score).toBe(72);
  expect(v.bank.grade).toBe('A');
  expect(v.bank.mainBankName).toBe('工商银行');
  expect(v.bank.loanOpRatePct).toBe(3.59);
  expect(v.bank.spreadBp).toBe(59);
  expect(v.bank.capYuan).toBe(20000000);
  expect(v.bank.tierNow).toMatchObject({ label: 'A', adjBp: 0, coeff: 1 });
  expect(v.bank.tierWorse).toMatchObject({ label: 'BBB', adjBp: 60, coeff: 0.6 });
  expect(v.bank.worseExtraPerMillionYuan).toBe(6000);
  expect(v.supplier).toMatchObject({ count: 3, avgTermsDays: 38,
    minTermsDays: 30, maxTermsDays: 46, cashCount: 0, earlyPayCount: 1,
    baseTermsDays: 38, priceDiffPct: 0 });
  expect(v.landlord).toMatchObject({ signedCount: 1, previewCount: 1,
    signedAvgMonths: 2, previewAvgMonths: 3, depositPaidYuan: 60000,
    previewExtraMonthYuan: 40000 });
  expect(v.flow).toMatchObject({ recordedDays: 10, inYuan: 200000,
    outYuan: 220000, netYuan: -20000 });
  expect(v.flow.rigid).toMatchObject({ interest: 15000, tax: 10000,
    rent: 20000, labor: 80000 });
  expect(v.runway).toMatchObject({ days: 250, burnPerDayYuan: 2000 });
  expect(v.dueMonth.knownYuan).toBe(561200);
  expect(v.dueMonth.text).toContain('还差¥61,200');
  expect(v.interest).toMatchObject({ recorded30Yuan: 15000,
    dailyYuan: 179, monthApproxYuan: 5370, lateFeeYuan: 1200 });
  expect(v.chain.map(s => s.title)).toEqual([
    '① 欠款逾期', '② 企业信用与纳税信用', '③ 银行、供应商、房东给的条件',
    '④ 现金周转与利息', '⑤ 亲手干预与回看']);
  expect(v.chain[0].text).toContain('不等于已经认定违法');
  expect(v.chain[2].text).toContain('每借一百万一年多付利息约¥6,000');
  expect(v.chain[2].text).toContain('押金一共压了¥60,000');
  expect(v.selPayable.row.id).toBe('pay-soon');
  expect(v.selPayable.step).toMatchObject({ canSettle: true,
    totalYuan: 58800, discountYuan: 1200, earlyDays: 10 });
  expect(v.selPublic.row.id).toBe('CP1');
  expect(v.selPublic.step).toMatchObject({ canRepair: true, totalYuan: 1500 });
  const html = ev(g, 'credit378CardHTML()');
  expect(html).toContain('① 欠款逾期');
  expect(html).toContain('¥ 亲手提前结清一笔货款');
  expect(html).toContain('✦ 亲手提交信用修复材料');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 不替别家账落键、不改账
});

test('提前结清一笔：两步确认、经原出口真扣销账、冷却、回看对照', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `credit378Settle('pay-soon')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(58800);
  expect(ask.msg).toContain('早付折扣省 ¥1,200');
  expect(ask.msg).toContain('天的周转');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `credit378Settle('pay-soon', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^XY-\d{8}-001$/);
  expect(r).toMatchObject({ faceYuan: 60000, discountYuan: 1200,
    totalYuan: 58800, earlyDays: 10 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 58800);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e =>
    String(e.memo || '').includes('提前付供应商货款'));
  expect(hit.acct).toBe('food'); // 中央厨房原有出口一处出钱
  expect(hit.amountC).toBe(-58800 * 100);
  expect(hit.bizRef).toEqual({ type: 'kitchen', id: 'sup-veg' });
  const paid = J(g, 'GAME.state.kitchen.supply.payables')
    .find(p => p.id === 'pay-soon');
  expect(paid.state).toBe('已付');
  expect(paid.paidAmount).toBe(58800);
  expect(hasKey(g)).toBe(true);

  const v = J(g, 'credit378View()');
  expect(v.payables.totalYuan).toBe(121200);
  expect(v.review.recent).toEqual(
    { count: 1, totalYuan: 58800, discountYuan: 1200 });
  expect(v.history[0].text).toContain('办时信用分 72');
  expect(v.history[0].text).toContain('逾期货款 ¥81,200');

  // 同一家供应商七天内再提前结清下一笔：整笔不动
  ev(g, `GAME.state.kitchen.supply.payables.push(
    { id: 'pay-veg2', supId: 'sup-veg', supName: '江南果菜批发',
      amount: 10000, lateFee: 0, dueDay: 240, createdDay: 214,
      state: '待付', note: '青菜（时令）货款' });`);
  const mid = snap(g);
  const again = J(g, `credit378Settle('pay-veg2', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再结清下一笔');
  expect(snap(g)).toEqual(mid);
  // 别的供应商不受影响，统一入口先问一句
  expect(J(g, `credit378Act('settle', { payableId: 'pay-later' })`)
    .needConfirm).toBe(true);
  // 隔满七天可以再结清，单号递增
  adv(g, 7);
  const r2 = J(g, `credit378Settle('pay-veg2', true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/-002$/);
});

test('提交修复材料：两步确认、进审核真扣工时、不改分不改等级', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `credit378Repair('CP1')`);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1500);
  expect(ask.msg).toContain('材料交上去只是进审核');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  const r = J(g, `credit378Act('repair', { publicId: 'CP1' }, true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^XY-\d{8}-001$/);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1500);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-1500 * 100);
  expect(hit.bizRef).toEqual({ type: 'credit378', id: 'CP1' });
  const credit = J(g, 'GAME.state.credit');
  expect(credit.public.find(p => p.id === 'CP1').status).toBe('修复审核中');
  expect(credit.repairs).toHaveLength(1);
  expect(credit.repairs[0]).toMatchObject(
    { publicId: 'CP1', status: '审核中' });
  expect(credit.taxGrade.grade).toBe('B'); // 不改等级
  expect(ev(g, 'GAME.state.bank.credit.score')).toBe(72); // 不改分

  // 审核中再提交：整笔不动
  const mid = snap(g);
  const again = J(g, `credit378Repair('CP1', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('已经在审核中');
  expect(snap(g)).toEqual(mid);
  const v = J(g, 'credit378View()');
  expect(v.review.recent.count).toBe(1);
  expect(v.history[0].text).toContain('提交了信用修复材料');
});

test('拒绝零副作用：假对象、已逾期、没履行完、现金不够、大额核对', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `credit378Settle('pay99', true)`).ok).toBe(false);
  expect(J(g, `credit378Settle('', true)`).reason).toBe('payable');
  expect(J(g, `credit378Repair('CP99', true)`).ok).toBe(false);
  const overdue = J(g, `credit378Settle('pay-overdue', true)`);
  expect(overdue.ok).toBe(false);
  expect(overdue.msg).toContain('已经逾期');
  const notDone = J(g, `credit378Repair('CP2', true)`);
  expect(notDone.ok).toBe(false);
  expect(notDone.msg).toContain('义务还没履行完');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 公示期没满：履行完了也不能急
  ev(g, `GAME.state.credit.public[1].fulfilled = true;`);
  const early = J(g, `credit378Repair('CP2', true)`);
  expect(early.ok).toBe(false);
  expect(early.msg).toContain('最短公示期还没满');
  ev(g, `delete GAME.state.credit.public[1].fulfilled;`);

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 1000;');
  const poor = J(g, `credit378Settle('pay-soon', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  const poorRepair = J(g, `credit378Repair('CP1', true)`);
  expect(poorRepair.ok).toBe(false);
  expect(poorRepair.msg).toContain('还差 ¥500');
  expect(ev(g, 'GAME.state.money.cash')).toBe(1000);
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'GAME.state.money.journal')).toEqual([]);
  ev(g, 'GAME.state.money.cash = 500000;');

  // 大额核对没过：一分钱不动、不落键
  ev(g, `governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
  };`);
  const gated = J(g, `credit378Settle('pay-soon', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
  ev(g, 'governanceMajorExecuteGate = undefined;');
});

test('账不在场明说暂缺：不编逾期不编条件、办事婉拒零副作用', () => {
  const g = fresh();
  ev(g, `
  GAME.state.kitchen = null;
  GAME.state.bank = null;
  GAME.state.credit = null;
  GAME.state.capital = null;
  delete GAME.state.cross.expPrep;
  GAME.state.money.journalDaily = null;
  SIM = undefined;`);
  const v = J(g, 'credit378View()');
  expect(v.payables).toBeNull();
  expect(v.credit).toBeNull();
  expect(v.bank).toBeNull();
  expect(v.supplier).toBeNull();
  expect(v.landlord).toBeNull();
  expect(v.tax.pendingKnown).toBe(false);
  expect(v.tax.overdueYuan).toBeNull();
  expect(v.runway.days).toBeNull();
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.chain[0].text).toContain('不编记录');
  expect(v.chain[2].text).toContain('暂缺');
  expect(J(g, `credit378Settle('pay-soon', true)`).ok).toBe(false);
  expect(J(g, `credit378Repair('CP1', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const html = ev(g, 'credit378CardHTML()');
  expect(html).toContain('暂缺');
  expect(html).toContain('不等于违法');
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r1 = J(g, `credit378Settle('pay-soon', true)`);
  const r2 = J(g, `credit378Repair('CP1', true)`);
  expect(r1.ok && r2.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.credit378));
  saved.entries.push({
    docNo: ${JSON.stringify(r1.docNo)}, kind: 'settle',
    targetId: 'pay-later', targetName: '白云肉联食品', supId: 'sup-meat',
    faceYuan: 40000, discountYuan: 0, totalYuan: 40000,
    refDay: 244, earlyDays: 30, scoreBefore: 72, taxGradeBefore: 'B',
    overdueBeforeYuan: 81200, day: GAME.state.time.day, basis: '假的',
    bonus: 999 });
  saved.entries.push({ kind: 'repair', targetId: 'CP2',
    targetName: '明码标价公示', supId: '', faceYuan: 0, discountYuan: 0,
    totalYuan: 1, refDay: 210, earlyDays: 0,
    docNo: 'XY-20261203-099', day: GAME.state.time.day });
  saved.entries.push({ kind: 'settle', targetId: '__proto__',
    docNo: 'XY-20990101-100', day: 99999 });
  saved.targets = { 'settle:sup-meat': { key: 'settle:sup-meat',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  credit378Restore(saved);`);
  const st = J(g, 'GAME.state.cross.credit378');
  expect(st.entries).toHaveLength(2);
  expect(st.entries.map(e => e.docNo).sort())
    .toEqual([r1.docNo, r2.docNo].sort());
  expect(st.entries.every(e => e.verified)).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.targets['settle:sup-meat']).toBeUndefined(); // 假冷却不算数
  expect(st.targets['settle:sup-veg'].count).toBe(1);
  expect(J(g, `credit378Settle('pay-later')`).needConfirm).toBe(true);
  ev(g, 'credit378Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'credit378View()').history).toEqual([]);
});

test('卡片按钮：选笔、先问一句、确认结清与提交都走同一入口', () => {
  const g = fresh();
  ev(g, `
  var btns = [];
  function mkBtn(act) {
    var b = { act: act, fn: null,
      getAttribute: function () { return act; },
      addEventListener: function (evName, fn) { b.fn = fn; } };
    btns.push(b); return b;
  }
  var root = { innerHTML: '',
    querySelectorAll: function () { return btns; } };
  mkBtn('selpay:pay-later');
  credit378Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('askpay:pay-soon');
  credit378Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_credit378SelPayId')).toBe('pay-soon');
  expect(ev(g, '_credit378Confirm')).toBe('settle:pay-soon');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yespay:pay-soon');
  credit378Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('askrep:CP1');
  credit378Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('yesrep:CP1');
  credit378Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 58800 - 1500);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_credit378Msg')).toContain('提交了信用修复材料');
});

test('回归：原出口与信用卡共用同供应商冷却，提前太久入口先拦', () => {
  const g = fresh();
  /* 先从中央厨房原出口提前付清，信用卡同供应商下一笔
   * 七天内不能再提前结清 */
  const paid = J(g, `kitchenPayPayableEarly('pay-soon')`);
  expect(paid.ok).toBe(true);
  ev(g, `GAME.state.kitchen.supply.payables.push(
    { id: 'pay-veg2', supId: 'sup-veg', supName: '江南果菜批发',
      amount: 10000, lateFee: 0, dueDay: 240, createdDay: 214,
      state: '待付', note: '青菜（时令）货款' });`);
  let mid = snap(g);
  const blocked = J(g, `credit378Settle('pay-veg2', true)`);
  expect(blocked.ok).toBe(false);
  expect(blocked.msg).toContain('之后再结清下一笔');
  expect(snap(g)).toEqual(mid);
  /* 反过来先经信用卡结清，原出口同供应商也隔满七天 */
  const g2 = fresh();
  expect(J(g2, `credit378Settle('pay-soon', true)`).ok).toBe(true);
  ev(g2, `GAME.state.kitchen.supply.payables.push(
    { id: 'pay-veg2', supId: 'sup-veg', supName: '江南果菜批发',
      amount: 10000, lateFee: 0, dueDay: 240, createdDay: 214,
      state: '待付', note: '青菜（时令）货款' });`);
  const quote = J(g2, `kitchenEarlyPayQuote('pay-veg2')`);
  expect(quote.canPay).toBe(false);
  expect(quote.coolUntilDay).toBe(221);
  mid = snap(g2);
  const blocked2 = J(g2, `kitchenPayPayableEarly('pay-veg2')`);
  expect(blocked2.ok).toBe(false);
  expect(blocked2.reason).toContain('之后再提前付下一笔');
  expect(snap(g2)).toEqual(mid);
  /* 提前四百天到期：入口预检与清洗同规则，整笔不动 */
  const g3 = fresh();
  ev(g3, `GAME.state.kitchen.supply.payables.push(
    { id: 'pay-far', supId: 'sup-rice', supName: '南方面粉集团',
      amount: 10000, lateFee: 0, dueDay: 614, createdDay: 214,
      state: '待付', note: '面粉（高筋）货款' });`);
  const before3 = snap(g3);
  const far = J(g3, `credit378Settle('pay-far', true)`);
  expect(far.ok).toBe(false);
  expect(far.msg).toContain('核对清楚');
  expect(snap(g3)).toEqual(before3);
  expect(hasKey(g3)).toBe(false);
});

test('回归：折扣报价口径与原出口一致，截断保每对象最近一笔', () => {
  const g = fresh();
  /* 老应付没记下单日：照实际账期（等级账期加合作加天）
   * 倒推，与原出口报价同一口径，窗口过了就不打折 */
  ev(g, `var sup = GAME.state.kitchen.suppliers[1];
    sup.termsDays = 10; sup.partnerLevel = 2;
    var pay = GAME.state.kitchen.supply.payables[1];
    delete pay.createdDay;`);
  const quote = J(g, `kitchenEarlyPayQuote('pay-soon')`);
  expect(quote.discount).toBe(0);
  const ask = J(g, `credit378Settle('pay-soon')`);
  expect(ask.needConfirm).toBe(true);
  expect(ask.discountYuan).toBe(quote.discount);
  expect(ask.totalYuan).toBe(quote.payAmount);
  /* 七十家供应商各一笔旧记录堆满台账：每对象最近一笔
   * 先保且不受上限截 */
  const r = J(g, `credit378Settle('pay-later', true)`);
  expect(r.ok).toBe(true);
  const good = J(g, 'GAME.state.cross.credit378.entries[0]');
  const clones = [];
  for (let i = 0; i < 70; i++) {
    clones.push({ ...good, targetId: 'pay-x' + i,
      supId: 'sup-x' + i, targetName: '供应商' + i,
      docNo: good.docNo.replace('-001', '-' + String(100 + i)) });
  }
  ev(g, 'GAME.state.kitchen = null;');
  ev(g, `credit378Restore(${JSON.stringify({
    v: 1, seq: 999, engagedDay: 214, entries: [...clones, good] })})`);
  const st = J(g, 'GAME.state.cross.credit378');
  expect(st.entries.length).toBeGreaterThan(60);
  expect(st.targets['settle:sup-meat'].lastDay).toBe(214);
});
