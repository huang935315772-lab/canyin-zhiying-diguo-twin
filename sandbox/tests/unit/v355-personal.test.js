/* twin v3.55 · 个人月度账单（personal355.js）：创始人私人生活页
 * 新增账单卡。本月到手收入分列读真账（薪酬/奖金/分红/租金/
 * 股息），持有成本逐套房产逐辆车分列（打理费合笔明说暂未
 * 拆、车辆折旧单列不扣现金），日常开支与房贷月供进每月固
 * 定账单，净现金流与个人现金/资产/负债/净资产四数一屏；
 * 到期真扣只走既有每月1日出口 fdrTick 不重复扣，余额不足
 * 明说差额并给出售资产/个人贷款去向，绝不动公司现金；只
 * 看不落键、开局零变化、读档清洗防串档。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

function fresh(withFounder = true, withFounder2 = false) {
  const g = createGameWithNewMods();
  if (withFounder) load(g, 'founder/founder.js');
  if (withFounder2) load(g, 'founder/founder2.js');
  load(g, 'personal355.js');
  ev(g, 'GAME.state.money.cash = 500000;');
  return g;
}
const view = g => J(g, 'personal355View()');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.personal355)');
const cash = g => ev(g, 'GAME.state.money.cash');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  cross355: (GAME.state.cross && GAME.state.cross.personal355) || null,
  founderLife: GAME.state.founderLife || null,
  capital: GAME.state.capital || null })`);

test('只看不落键：看账单、看卡、展开明细都不落键不动账，开局零变化', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.monthTxt).toBe('2026年12月');
  // 开局名下：自住房打理费1200、家用车3500、生活开销18000、房贷月供9800
  expect(v.holding.lines.map(l => [l.name, l.cashYuan])).toEqual([
    ['自住房', 1200], ['家用车', 3500],
  ]);
  expect(v.holding.lines[1].depreciationYuan).toBe(4750); // 38万×15%/12
  expect(v.daily.livingYuan).toBe(18000);
  expect(v.bill.mortgageYuan).toBe(9800);
  expect(v.bill.totalYuan).toBe(32500);
  expect(v.bill.nextDueTxt).toBe('2027年1月1日');
  expect(v.bill.statusTxt).toContain('2027年1月1日扣');
  // 本月还没收入：月薪明说还没到账，不算进收入
  expect(v.income.totalYuan).toBe(0);
  expect(v.income.salaryMonthlyYuan).toBe(60000);
  expect(v.income.salaryPaidThisMonth).toBe(false);
  expect(v.netCashflowYuan).toBe(-32500);
  // 四数：现金150万、资产458万、负债180万、净资产428万
  expect(v.four).toMatchObject({ cashYuan: 1500000, assetsYuan: 4580000,
    debtsYuan: 1800000, netWorthYuan: 4280000 });
  expect(v.shortfallYuan).toBe(0);
  const html = ev(g, 'personal355CardHTML(true)');
  expect(html).toContain('个人月度账单'.slice(0, 2)); // 个人这本账
  expect(html).toContain('还没到账');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('本月收入分列读真账：薪酬/奖金/分红/租金/股息各归各，不双计', () => {
  const g = fresh();
  ev(g, `var cap = capState();
    cap.ledger.push({ day: GAME.state.time.day, acct: 'founderBank', kind: '薪酬', deltaC: 5000000 });
    cap.ledger.push({ day: GAME.state.time.day, acct: 'founderBank', kind: '分红', deltaC: 8000000 });
    cap.ledger.push({ day: GAME.state.time.day, acct: 'founderSec', kind: '分红', deltaC: 300000 });
    cap.ledger.push({ day: GAME.state.time.day - 40, acct: 'founderBank', kind: '薪酬', deltaC: 9999900 });
    cap.accounts.founder.lastSalaryKey = '2026-12';
    cap.accounts.founder.sec.availC = 10000000;
    var fl = fdrState(true);
    fl.ledger.push({ day: GAME.state.time.day, kind: 'salary', amountC: 5000000, note: '工资到账' });
    fl.ledger.push({ day: GAME.state.time.day, kind: 'bonus', amountC: 2000000, note: '年终奖' });
    fl.ledger.push({ day: GAME.state.time.day, kind: 'rent', amountC: 900000, note: '商铺租金' });
    fl.ledger.push({ day: GAME.state.time.day, kind: 'rent', amountC: -650000, note: '租公寓首月租金' });`);
  const v = view(g);
  expect(v.income).toMatchObject({ salaryYuan: 50000, bonusYuan: 20000,
    dividendYuan: 80000, rentYuan: 9000, investYuan: 3000, totalYuan: 162000 });
  expect(v.income.salaryPaidThisMonth).toBe(true);
  expect(v.netCashflowYuan).toBe(162000 - 32500);
  // 证券账户10万进资产与净资产
  expect(v.four.secYuan).toBe(100000);
  expect(v.four.assetsYuan).toBe(4680000);
  expect(v.four.netWorthYuan).toBe(4380000);
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('分红退回税后账：流水没有时读 divTaxHist 公司分红净额', () => {
  const g = fresh();
  ev(g, `var cap = capState();
    cap.accounts.founder.divTaxHist.push({ day: GAME.state.time.day,
      grossC: 10000000, taxC: 2000000, kind: '公司分红' });
    cap.accounts.founder.divTaxHist.push({ day: GAME.state.time.day,
      grossC: 5000000, taxC: 0, kind: '股息' });`);
  expect(view(g).income.dividendYuan).toBe(80000);
});

test('账单已扣状态：本月1日扣过就明说，下一期下月1日', () => {
  const g = fresh();
  ev(g, `var fl = fdrState(true);
    fl.lastMonthlyKey = '2026-12';
    fl.ledger.push({ day: GAME.state.time.day - 2, kind: 'living',
      amountC: -3250000, note: '本月个人支出' });`);
  const v = view(g);
  expect(v.bill.chargedThisMonth).toBe(true);
  expect(v.bill.chargedYuan).toBe(32500);
  expect(v.bill.chargedDateTxt).toBe('2026年12月1日');
  expect(v.bill.statusTxt).toContain('已经在2026年12月1日从你个人账户扣过了');
  expect(v.bill.nextDueTxt).toBe('2027年1月1日');
});

test('余额不足明说差额与去向：卖资产急售价、个人贷款、消费贷，公司钱不能补', () => {
  const g = fresh();
  ev(g, 'capState().accounts.founder.bankC = 1000000;'); // 个人账户只剩1万
  const v = view(g);
  expect(v.four.cashYuan).toBe(10000);
  expect(v.shortfallYuan).toBe(22500);
  const txt = v.guidance.join('');
  expect(txt).toContain('还差约¥22,500');
  expect(txt).toContain('公司的钱不能拿来补私人账单');
  expect(txt).toContain('个人消费贷（年化18%');
  expect(txt).toContain('自住房急售约到手¥3,444,000'); // 420万×82%
  expect(txt).toContain('去银行谈一笔个人贷款');
  const html = ev(g, 'personal355CardHTML()');
  expect(html).toContain('还差约¥22,500');
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('到期真扣只扣一处：每月1日扣个人账户，不够记消费贷，公司现金不动，重复调不重复扣', () => {
  const g = fresh();
  // 2027年1月1日（第243天）；本月工资已发过，个人账户只剩1万
  ev(g, `gDay = 243; GAME.state.time.day = 243;
    var cap = capState();
    cap.accounts.founder.bankC = 1000000;
    cap.accounts.founder.lastSalaryKey = '2027-1';`);
  const r = J(g, 'personal355Tick(243)');
  expect(r.ok).toBe(true);
  expect(r.chargedYuan).toBe(32500);
  expect(r.borrowedYuan).toBe(22500);
  expect(r.msg).toContain('2027年1月1日');
  expect(r.msg).toContain('记成了个人消费贷');
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(0);
  expect(cash(g)).toBe(500000); // 公司现金一分不动
  const debts = J(g, 'GAME.state.founderLife.debts');
  const credit = debts.find(d => d.kind === 'credit');
  expect(credit.balanceC).toBe(2250000);
  expect(hasKey(g)).toBe(true);
  expect(view(g).bills).toHaveLength(1);
  expect(view(g).bills[0]).toMatchObject({ monthKey: '2027-1', chargedYuan: 32500, borrowedYuan: 22500 });
  // 同日重复调、再调既有出口，都不重复扣
  const again = J(g, 'personal355Tick(243)');
  expect(again.chargedYuan).toBe(0);
  ev(g, 'fdrTick(243);');
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(0);
  expect(view(g).bills).toHaveLength(1);
  expect(cash(g)).toBe(500000);
});

test('余额够时到期付清不借钱；没到期不扣不落键', () => {
  const g = fresh();
  ev(g, "capState().accounts.founder.lastSalaryKey = '2026-12';"); // 本月工资已发，单看账单
  const r0 = J(g, 'personal355Tick(GAME.state.time.day)');
  expect(r0.ok).toBe(true);
  expect(r0.chargedYuan).toBe(0);
  expect(hasKey(g)).toBe(false);
  ev(g, `gDay = 243; GAME.state.time.day = 243;
    capState().accounts.founder.lastSalaryKey = '2027-1';`);
  const bank0 = ev(g, 'capState().accounts.founder.bankC');
  const r = J(g, 'personal355Tick(243)');
  expect(r.chargedYuan).toBe(32500);
  expect(r.borrowedYuan).toBe(0);
  expect(r.msg).toContain('没动公司的钱');
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bank0 - 3250000);
  expect(cash(g)).toBe(500000);
});

test('家里与私人团队支出并入日常开支分项（founder2 在场）', () => {
  const g = fresh(true, true);
  const v = view(g);
  expect(v.daily.parts.length).toBeGreaterThan(0);
  expect(v.daily.totalYuan).toBeGreaterThan(v.daily.livingYuan);
  expect(v.bill.totalYuan).toBe(32500 + (v.daily.totalYuan - 18000));
  const html = ev(g, 'personal355CardHTML(true)');
  expect(html).toContain('日常开支分项');
  expect(hasKey(g)).toBe(false);
});

test('账暂缺明说不编：没拼创始人账时卡明说看不了，扣款入口拒绝零副作用', () => {
  const g = fresh(false);
  const v = view(g);
  expect(v.known).toBe(false);
  expect(v.text).toContain('还没对上');
  expect(ev(g, 'personal355CardHTML()')).toContain('还没对上');
  const r = J(g, 'personal355Tick(GAME.state.time.day)');
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('钱一分没动');
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('Restore 清洗防串档：假月份/未来日子/天文数/重复期收回界内，旧档清残留', () => {
  const g = fresh();
  put(g, '__saved', { v: 1, seq: 1, engagedDay: 214,
    bills: [{ monthKey: '2026-11', day: 200, chargedYuan: 32500, borrowedYuan: 0, salaryNetYuan: 50000 }] });
  ev(g, 'personal355Restore(__saved);');
  expect(view(g).bills).toHaveLength(1);
  ev(g, 'personal355Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(view(g).bills).toEqual([]);
  ev(g, `personal355Restore(JSON.parse(JSON.stringify({
    v: 99, seq: 1e12, engagedDay: 99999, junk: 'x',
    bills: [
      { monthKey: '2026-13', day: 1, chargedYuan: 1 },
      { monthKey: 'bad', day: 1, chargedYuan: 1 },
      { monthKey: '2026-11', day: 99999, chargedYuan: 1e12, borrowedYuan: -5, salaryNetYuan: '多' },
      { monthKey: '2026-11', day: 200, chargedYuan: 1 },
      'junk'
    ] })));`);
  const st = J(g, 'GAME.state.cross.personal355');
  expect(Object.keys(st)).not.toContain('junk');
  expect(st.bills).toHaveLength(1);
  expect(st.bills[0].chargedYuan).toBe(1000000000);
  expect(st.bills[0].borrowedYuan).toBe(0);
  expect(st.bills[0].day).toBeLessThanOrEqual(214);
  expect({}.polluted).toBeUndefined();
});

test('卡片文案说人话：分列齐全、按钮够大、无架构术语、资产名转义', () => {
  const g = fresh();
  ev(g, `var fl = fdrState(true); fl.assets[0].name = '自住<script>房';`);
  const html = ev(g, 'personal355CardHTML(true)');
  for (const w of ['到手收入', '薪酬', '公司分红', '租金', '投资收益',
    '每月固定账单', '日常开支', '房贷月供', '净现金流', '个人现金',
    '个人资产', '个人负债', '个人净资产', '物业、水电合在一笔',
    '保险、油费、保养合在一笔', '折旧', '暂未分开记', 'min-height:44px',
    '收起账单明细', '&lt;script&gt;']) {
    expect(html, w).toContain(w);
  }
  expect(html).not.toContain('<script>房');
  for (const w of ['引擎', '模型', '状态机', '公式', '工作台', '模块', '系数', '功能清单']) {
    expect(html, w).not.toContain(w);
  }
  const closed = ev(g, 'personal355CardHTML(false)');
  expect(closed).toContain('展开账单明细');
  expect(closed).not.toContain('逐件看持有成本');
});

test('展开按钮与挂载：Bind 绑得上，Mount 摆得上且不动账', () => {
  const g = fresh();
  ev(g, `var __handlers = {};
    var __root = { querySelectorAll: function (sel) {
      if (sel !== '[data-per355-toggle]') return [];
      return [{ getAttribute: function () { return '1'; },
        addEventListener: function (evName, fn) { __handlers.toggle = fn; } }];
    } };
    var __redraws = 0;
    personal355Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers.toggle();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(ev(g, 'personal355CardHTML()')).toContain('逐件看持有成本');
  ev(g, '__handlers.toggle();');
  expect(ev(g, 'personal355CardHTML()')).not.toContain('逐件看持有成本');
  expect(hasKey(g)).toBe(false);

  const g2 = fresh();
  const before = snap(g2);
  ev(g2, `var __kids = [];
    var __box = { innerHTML: '', querySelectorAll: function () { return []; } };
    var __origCreate = document.createElement;
    document.createElement = function () {
      return { className: '', style: {}, innerHTML: '',
        querySelector: function () { return __box; } };
    };
    var __el = { appendChild: function (c) { __kids.push(c); } };
    var __mounted = personal355Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('个人月度账单');
  expect(ev(g2, '__box.innerHTML')).toContain('到手收入');
  expect(snap(g2)).toEqual(before);
});
