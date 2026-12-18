/* twin v3.71 · 钱够不够周转（fin371.js）第一步。
 * 现金、近三十天已记进出、货款应付到期、贷款余额与到
 * 期、工资税款等已记支出一屏摆现账，照最近进出算现金
 * 大约能撑多少天，暂缺明说不编；亲手提前还一笔贷款本
 * 金走原有还款出口真扣一处留单号、同笔隔七天再还、拒
 * 绝零副作用；回看近一个月还款记录对照。只看不落键、
 * 读档清洗防假记录挤占、开局零变化。 */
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

function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时还款落 journal，与正式拼版一致 */
  load(g, 'fin371.js');
  return g;
}
/* 摆上现账：现金 ¥50 万；近十天有账，每天进 ¥8 万出
 * ¥10 万；银行贷款还剩 ¥30 万、经营贷 ¥20 万、其余欠
 * 款 ¥10 万；货款应付两笔未付一笔已付；代扣待缴税。 */
function seedBooks(g) {
  ev(g, `GAME.state.money.cash = 500000;
    GAME.state.money.loan = 600000;
    GAME.state.money.loans = [{ id: 'op385-1', kind: 'op385',
      principal: 200000, balance: 200000, rate: 0.0385,
      takenDay: 100, lastInterestDay: 214 }];
    GAME.state.bank = { bankLoans: [{ id: 'bl-1', bankId: 'icbc',
      kind: 'business', principal: 300000, balance: 300000,
      rate: 0.045, takenDay: 100, dueDay: 244, status: 'active',
      lastInterestDay: 214,
      schedule: [{ n: 1, amt: 40000, dueDay: 220, status: '待付' }] }],
      ledger: [], seq: 1 };
    GAME.state.kitchen = { supply: { payables: [
      { id: 'p1', supName: '鲜达食品', amount: 60000, dueDay: 210, state: '待付' },
      { id: 'p2', supName: '恒丰粮油', amount: 30000, lateFee: 500, dueDay: 218, state: '待付' },
      { id: 'p3', supName: '付清的', amount: 99999, dueDay: 215, state: '已付' }] } };
    GAME.state.capital = { taxPayableC: 1234500, payablesC: 0 };
    GAME.state.money.journalDaily = {};
    for (var d = 205; d <= 214; d++) {
      GAME.state.money.journalDaily[d] = { inC: 8000000, outC: 10000000,
        byAcct: { labor: { inC: 0, outC: 3000000 },
          tax: { inC: 0, outC: 500000 }, rent: { inC: 0, outC: 1000000 },
          util: { inC: 0, outC: 400000 }, interest: { inC: 0, outC: 100000 } } };
    }`);
}
const view = g => J(g, 'fin371View()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.fin371)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  loan: GAME.state.money.loan, loans: GAME.state.money.loans,
  journal: GAME.state.money.journal,
  journalDaily: GAME.state.money.journalDaily,
  bank: GAME.state.bank || null, kitchen: GAME.state.kitchen || null,
  capital: GAME.state.capital || null,
  fin371: (GAME.state.cross && GAME.state.cross.fin371) || null })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const rowOf = (v, key) => v.loans.find(l => l.key === key);

test('开局零变化、只看不落键：账没摆上桌明说暂缺，不拿零冒充', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.cashYuan).toBe(12665700); // 开局现金照现账
  expect(v.loanTotalYuan).toBe(1800000);
  expect(v.flow.recordedDays).toBe(0);
  expect(v.runway.days).toBeNull(); // 进出暂缺不编天数
  expect(v.payables).toBeNull();
  expect(v.bankTotalYuan).toBe(0); // 银行账在桌上、确实没欠银行
  expect(v.loans).toEqual([]);
  expect(v.otherYuan).toBe(1800000); // 开局旧贷不在上面几笔里，照实摆
  expect(v.missing.join('')).toContain('货款应付的账暂缺');
  const html = ev(g, 'fin371CardHTML()');
  expect(html).toContain('货款应付的账暂缺');
  expect(html).toContain('老板个人账户的钱不在这里');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before); // 看卡不动任何一本账
});

test('一屏摆现账：近三十天进出、能撑天数、到期压力、贷款与刚性支出', () => {
  const g = fresh();
  seedBooks(g);
  const before = snap(g);
  const v = view(g);
  expect(v.cashYuan).toBe(500000);
  expect(v.flow).toMatchObject({ recordedDays: 10, inYuan: 800000,
    outYuan: 1000000, netYuan: -200000 });
  expect(v.flow.rigid).toEqual({ labor: 300000, tax: 50000,
    rent: 100000, util: 40000, interest: 10000 });
  expect(v.runway.burnPerDayYuan).toBe(20000);
  expect(v.runway.days).toBe(25); // 50 万除以每天净出 2 万
  expect(v.runway.text).toContain('大约能撑25天');
  expect(v.runway.text).toContain('没记账的日子没算进去');
  expect(v.payables).toMatchObject({ count: 2, totalYuan: 90500,
    overdueYuan: 60000, overdueCount: 1, weekYuan: 30500,
    monthYuan: 90500 });
  expect(v.payables.nearest.supName).toBe('鲜达食品');
  const bank = rowOf(v, 'bank:bl-1');
  expect(bank.label).toBe('工商银行经营贷款');
  expect(bank.balanceYuan).toBe(300000);
  expect(bank.ratePct).toBe(4.5);
  expect(bank.nextInst).toMatchObject({ amtYuan: 40000, overdue: false });
  expect(bank.canRepay).toBe(true);
  const op = rowOf(v, 'op385');
  expect(op.balanceYuan).toBe(200000);
  expect(op.dueDay).toBeNull(); // 没写到期日子照实说
  expect(op.dailyInterestYuan).toBe(21);
  expect(v.otherYuan).toBe(100000);
  expect(v.capital.taxYuan).toBe(12345);
  // 未来三十天到期：货款 90500 + 贷款分期 40000
  expect(v.dueMonth.knownYuan).toBe(130500);
  expect(v.dueMonth.text).toContain('盖得住，还剩¥369,500');
  expect(v.dueMonth.text).toContain('还没摆上桌的没算进去');
  const html = ev(g, 'fin371CardHTML()');
  expect(html).toContain('◆ 近三十天已记的支出');
  expect(html).toContain('⏳ 货款应付到期');
  expect(html).toContain('¥ 提前还工商银行经营贷款本金 · ¥50,000');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('backdrop-filter:blur(10px)'); // 深玻璃面板
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('提前还款真扣一处出口留凭证，同笔隔七天、别笔不受影响', () => {
  const g = fresh();
  seedBooks(g);
  const r = J(g, "fin371Repay('bank:bl-1')");
  expect(r.ok).toBe(true);
  expect(r.paidYuan).toBe(50000);
  expect(r.feeYuan).toBe(0);
  expect(r.docNo).toBe('HK-20261203-001');
  expect(r.balanceAfterYuan).toBe(250000);
  expect(cash(g)).toBe(450000);
  expect(ev(g, 'GAME.state.bank.bankLoans[0].balance')).toBe(250000);
  expect(ev(g, 'GAME.state.money.loan')).toBe(550000);
  const journal = J(g, 'GAME.state.money.journal');
  const hits = journal.filter(e => e.memo && e.memo.includes('偿还银行贷款'));
  expect(hits).toHaveLength(1); // 只经原有还款出口，只留一笔凭证
  expect(hits[0].amountC).toBe(-5000000);
  expect(hasKey(g)).toBe(true);

  const v = view(g);
  expect(rowOf(v, 'bank:bl-1').canRepay).toBe(false);
  expect(rowOf(v, 'bank:bl-1').nextRepayTxt).toBe('2026年12月10日');
  expect(v.history[0]).toMatchObject({ docNo: r.docNo,
    balanceBeforeYuan: 300000, balanceNowYuan: 250000 });

  const before = snap(g);
  const early = J(g, "fin371Repay('bank:bl-1')");
  expect(early.ok).toBe(false);
  expect(early.reason).toBe('repayCooldown');
  expect(snap(g)).toEqual(before);
  // 经营贷同日照样能还，走 money.repay 一处出口
  const op = J(g, "fin371Repay('op385')");
  expect(op.ok).toBe(true);
  expect(op.docNo).toBe('HK-20261203-002');
  expect(cash(g)).toBe(400000);
  expect(ev(g, 'GAME.state.money.loans[0].balance')).toBe(150000);
  expect(ev(g, 'GAME.state.money.loan')).toBe(500000);
  const opHits = J(g, 'GAME.state.money.journal')
    .filter(e => e.acct === 'loan_out' && e.memo.includes('偿还贷款'));
  expect(opHits).toHaveLength(1);
  expect(opHits[0].amountC).toBe(-5000000);
  // 隔满七天同一笔再还（这七天利息照银行规矩另扣）
  adv(g, 7);
  expect(J(g, "fin371Repay('bank:bl-1')").ok).toBe(true);
  expect(cash(g)).toBeLessThanOrEqual(350000);
  expect(cash(g)).toBeGreaterThan(349000);
  expect(ev(g, 'GAME.state.bank.bankLoans[0].balance')).toBe(200000);
});

test('抵押贷款一年内提前还收费照银行规矩，现金不够连费用一起拒', () => {
  const g = fresh();
  seedBooks(g);
  ev(g, `GAME.state.bank.bankLoans[0].kind = 'mortgage';
    GAME.state.bank.bankLoans[0].takenDay = 200;
    GAME.state.money.cash = 50100;`);
  const before = snap(g);
  const poor = J(g, "fin371Repay('bank:bl-1')");
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('cash'); // 本金 5 万加费用 250，差 150
  expect(poor.msg).toContain('加费用¥250');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 50250;');
  const r = J(g, "fin371Repay('bank:bl-1')");
  expect(r.ok).toBe(true);
  expect(r.feeYuan).toBe(250);
  expect(cash(g)).toBe(0);
  expect(ev(g, 'GAME.state.bank.bankLoans[0].balance')).toBe(250000);
});

test('拒绝零副作用：假贷款、没欠款、现金不够都不动账不落键', () => {
  const g = fresh();
  seedBooks(g);
  const before = snap(g);
  expect(J(g, "fin371Repay('bank:moon')").reason).toBe('loan');
  expect(J(g, "fin371Repay('__proto__')").reason).toBe('loan');
  expect(J(g, "fin371Repay('')").reason).toBe('loan');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect({}.polluted).toBeUndefined();

  ev(g, 'GAME.state.money.cash = 40000;');
  const before2 = snap(g);
  const poor = J(g, "fin371Repay('op385')");
  expect(poor.reason).toBe('cash');
  expect(poor.msg).toContain('只有¥40,000');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before2);

  const g2 = fresh(); // 开局没有认得出的贷款可还
  const before3 = snap(g2);
  expect(J(g2, "fin371Repay('op385')").reason).toBe('loan');
  expect(hasKey(g2)).toBe(false);
  expect(snap(g2)).toEqual(before3);
});

test('回看对照：还时还剩对眼下还剩，近一个月记录一屏对照', () => {
  const g = fresh();
  seedBooks(g);
  J(g, "fin371Repay('bank:bl-1')");
  adv(g, 3);
  J(g, "fin371Repay('op385')");
  const v = view(g);
  expect(v.review.recentCount).toBe(2);
  expect(v.review.recentPrincipalYuan).toBe(100000);
  expect(v.review.text).toContain('近一个月提前还过2回，本金一共¥100,000');
  const bankEntry = v.history.find(e => e.loanKey === 'bank:bl-1');
  expect(bankEntry.text).toContain('还时这笔还剩¥300,000，还完剩¥250,000');
  expect(bankEntry.text).toContain('眼下还剩¥250,000');
  expect(ev(g, 'fin371CardHTML()')).toContain('☰ 回看近一个月提前还款');
  adv(g, 40);
  const v2 = view(g);
  expect(v2.review.recentCount).toBe(0);
  expect(v2.review.text).toContain('近一个月还没提前还过');
  expect(v2.history).toHaveLength(2); // 旧记录还在，只是落出近一个月
});

test('Restore 清洗：假记录挤不掉真记录，假日子堵不了真还款，旧档清残留', () => {
  const g = fresh();
  seedBooks(g);
  const r = J(g, "fin371Repay('bank:bl-1')");
  const saved = J(g, 'GAME.state.cross.fin371');
  const dirty = JSON.parse(JSON.stringify(saved));
  const fakes = [];
  for (let i = 0; i < 80; i++) {
    // 样子全对、只是流水里对不上的假记录，想把真记录挤出去
    fakes.push({ kind: 'repay', loanKey: 'bank:bl-9', amountYuan: 50000,
      feeYuan: 0, day: 214, docNo: 'HK-20261203-' + String(900 + i),
      balanceBeforeYuan: 300000, balanceAfterYuan: 250000 });
    fakes.push({ kind: 'repay', loanKey: 'bank:bl-1', amountYuan: 999999,
      feeYuan: 0, day: 214, docNo: 'HK-20261203-' + String(800 + i),
      balanceBeforeYuan: 999999, balanceAfterYuan: 0 }); // 超一回上限
    fakes.push({ kind: 'repay', loanKey: 'op385', amountYuan: 50000,
      feeYuan: 999, day: 214, docNo: 'HK-20261203-' + String(700 + i),
      balanceBeforeYuan: 200000, balanceAfterYuan: 150000 }); // 经营贷收费不合规矩
    fakes.push({ kind: 'repay', loanKey: 'bank:bl-1', amountYuan: 50000,
      feeYuan: 0, day: 214, docNo: 'HK-20260101-' + String(600 + i),
      balanceBeforeYuan: 300000, balanceAfterYuan: 123 }); // 单号日子与余额都对不上
  }
  dirty.entries = fakes.concat(dirty.entries, dirty.entries);
  dirty.loans = { op385: { loanKey: 'op385', lastRepayDay: 214, repayCount: 999 } };
  dirty.extra = { hack: 1 };
  ev(g, `fin371Restore(${JSON.stringify(dirty)})`);
  const st = J(g, 'GAME.state.cross.fin371');
  expect(st.entries).toHaveLength(1); // 真记录留下了，假的全清走
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].verified).toBe(true);
  expect(st.seq).toBe(1);
  expect(st.loans.op385).toBeUndefined(); // 单独塞的假日子不算数
  expect(st.extra).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  // 经营贷没被假日子堵住，照样能还
  expect(J(g, "fin371Repay('op385')").ok).toBe(true);
  // 旧档传 undefined 清残留
  ev(g, 'fin371Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).history).toEqual([]);
  expect(view(g).review.recentCount).toBe(0);
});

test('文案只写游戏世界的事：卡片与答复无实现说法，按钮带字带形够大', () => {
  const g = fresh();
  seedBooks(g);
  const msgs = [ev(g, 'fin371CardHTML()')];
  msgs.push(J(g, "fin371Repay('bank:bl-1')").msg);
  msgs.push(J(g, "fin371Repay('bank:bl-1')").msg);
  msgs.push(J(g, "fin371Repay('moon')").msg);
  msgs.push(ev(g, 'fin371CardHTML()'));
  adv(g, 8);
  msgs.push(JSON.stringify(view(g)));
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '模块', '系统', '功能清单', '台账',
    '第' + '天', '冷却', '架构', '口径', '市值'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const html = ev(g, 'fin371CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('¥ 提前还');
  expect(html).toContain('☰ 回看近一个月提前还款');
});

test('按钮绑定与挂载：Bind 还款办得成，Mount 摆得上且只看不动账', () => {
  const g = fresh();
  seedBooks(g);
  ev(g, `var __handlers = [];
    var __root = { querySelectorAll: function () {
      return [{ getAttribute: function () { return 'bank:bl-1'; },
        addEventListener: function (evName, fn) { __handlers.push(fn); } }];
    } };
    var __redraws = 0;
    fin371Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers[0]();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(cash(g)).toBe(450000);
  expect(view(g).history[0].loanKey).toBe('bank:bl-1');
  // 统一动作入口
  expect(J(g, "fin371Act('repay', 'op385')").ok).toBe(true);
  expect(J(g, "fin371Act('moon')").ok).toBe(false);

  const g2 = fresh();
  seedBooks(g2);
  const before = snap(g2);
  ev(g2, `var __kids = [];
    var __box = { innerHTML: '', querySelectorAll: function () { return []; } };
    var __origCreate = document.createElement;
    document.createElement = function () {
      return { className: '', style: {}, innerHTML: '',
        querySelector: function () { return __box; } };
    };
    var __el = { appendChild: function (c) { __kids.push(c); } };
    var __mounted = fin371Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].className')).toBe('miniCard glass');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('钱够不够周转');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('fin371Box');
  expect(ev(g2, '__box.innerHTML')).toContain('fin371-card');
  expect(hasKey(g2)).toBe(false);
  expect(snap(g2)).toEqual(before);
});
