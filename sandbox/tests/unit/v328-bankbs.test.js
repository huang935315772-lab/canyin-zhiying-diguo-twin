/* twin v3.28 银行主线 · 银行家底与放款松紧（bank-bs-ops.js）：
 * 每家合作银行存款负债/贷款资产/坏账拨备/资本充足率/存贷比
 * 周频结算，快进补齐与逐周走一致；坏账由城里形势与咱们逾期/
 * 约定状态确定性演算；只产出单一出口 bankCreditFactor()
 * （0.85–1.05，开局恒 1、只看不落键）；提前还款/追加担保/
 * 债务重组三手真扣钱真改账、拒绝零副作用、冷却防刷；
 * 收缩有地板、新手期保护；坏档清洗防串档；文案无实现词。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh(withMacro) {
  const g = createGame();
  if (withMacro) load(g, 'macro-ops.js');
  load(g, 'bank-bs-ops.js');
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
function giveLoan(g, over) {
  ev(g, `GAME.state.money.cash = 2000000; GAME.state.money.loan = 1000000;
    GAME.state.bank = { mainBankId: 'icbc', deposits: [
      { id: 'd1', bankId: 'icbc', principal: 300000, status: 'active' }],
      bankLoans: [{ id: 'ln1', bankId: 'icbc', kind: 'op', balance: 1000000,
        rate: 0.05, status: '${over ? 'overdue' : 'active'}', takenDay: 214,
        dueDay: 214 + 720, collateral: null,
        schedule: [{ n: 1, amt: 100000, dueDay: 214 + 90, status: '${over ? '逾期' : '待付'}' }] }],
      credit: { score: 72, events: [] }, deep: { covenant: { status: '正常' } } };`);
}
const moneyBank = g => J(g, '({ cash: GAME.state.money.cash, loan: GAME.state.money.loan,'
  + ' bank: GAME.state.bank || null, cross: GAME.state.cross.bankbs328 || null })');

test('开局恒 1 只看不落键：快照/系数/读数不落锚，第一次打开卡片落锚仍恒 1', () => {
  const g = fresh(true);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, 'bankCreditFactor()')).toBe(1);
  const v = J(g, 'bankBsSnapshot()');
  expect(v.engaged).toBe(false);
  expect(v.factor).toBe(1);
  expect(v.banks.length).toBeGreaterThanOrEqual(8);
  for (const b of v.banks) {
    expect(b.deposits).toBeGreaterThan(0);
    expect(b.loans).toBeGreaterThan(0);
    expect(b.ldr).toBeGreaterThan(0.6); expect(b.ldr).toBeLessThan(0.85);
    expect(b.nplRate).toBeGreaterThan(0.008); expect(b.nplRate).toBeLessThan(0.025);
    expect(b.provisionCover).toBeCloseTo(1.8, 1);
    expect(b.car).toBeGreaterThan(0.09); expect(b.car).toBeLessThan(0.14);
    /* 家底配平：贷款+债券+准备金-拨备 = 存款+同业拆借+资本 */
    expect(b.loans + b.bonds + b.reserves - b.provision)
      .toBe(b.deposits + b.interbank + b.capital);
    expect(b.ourLoan).toBe(0); /* 没借过不编造玩家余额 */
  }
  expect(J(g, 'bankBsKpis()').length).toBe(4);
  expect(ev(g, 'GAME.state.cross.bankbs328')).toBeUndefined();
  const html = ev(g, 'bankBsCardHTML()');
  expect(html).toContain('合作银行家底');
  expect(html).toContain('存贷比');
  expect(ev(g, 'bankCreditFactor()')).toBe(1);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'bankBsTick()')).toEqual({ settled: 0, factor: 1, changed: false });
});

test('周结算补齐一致：一次跳十周与逐周走家底/系数/历史逐位相同，重复调不重复结算', () => {
  const jump = fresh(true); giveLoan(jump, true);
  const step = fresh(true); giveLoan(step, true);
  for (const g of [jump, step]) { ev(g, 'macroOpsTick(); bankBsTick();'); }
  setDay(jump, 214 + 70);
  expect(J(jump, 'bankBsTick()').settled).toBe(10);
  for (let w = 1; w <= 10; w++) {
    setDay(step, 214 + w * 7);
    expect(J(step, 'bankBsTick()').settled).toBe(1);
  }
  const a = J(jump, 'GAME.state.cross.bankbs328');
  const b = J(step, 'GAME.state.cross.bankbs328');
  expect(a.banks).toEqual(b.banks);
  expect(a.history).toEqual(b.history);
  expect(ev(jump, 'bankCreditFactor()')).toBe(ev(step, 'bankCreditFactor()'));
  expect(J(jump, 'bankBsTick()').settled).toBe(0); /* 重复调不重复 */
  /* 纯演算确定性：同输入同结果 */
  const s1 = J(jump, "bankBsStepWeek(GAME.state.cross.bankbs328.banks.icbc,"
    + " { id: 'icbc', name: '工商银行', cap: 20000000, quotaSens: 0.6 }, 99, 0.8, 0.5)");
  const s2 = J(jump, "bankBsStepWeek(GAME.state.cross.bankbs328.banks.icbc,"
    + " { id: 'icbc', name: '工商银行', cap: 20000000, quotaSens: 0.6 }, 99, 0.8, 0.5)");
  expect(s1).toEqual(s2);
});

test('坏账升则收缩、封顶地板：冷形势+逾期连结一年坏账走高，系数压向但不破 0.85', () => {
  const g = fresh(false);
  const traj = J(g, `(() => {
    const profs = _bbsProfiles(); const banks = {};
    profs.forEach(p => { banks[p.id] = _bbsSeedBank(p); });
    const f0 = bankBsFactorOf(banks);
    let npl0 = 0, loan0 = 0;
    profs.forEach(p => { npl0 += banks[p.id].npl; loan0 += banks[p.id].loans; });
    for (let w = 1; w <= 52; w++) profs.forEach(p => {
      banks[p.id] = bankBsStepWeek(banks[p.id], p, w, 1, 1); });
    let npl1 = 0, loan1 = 0;
    profs.forEach(p => { npl1 += banks[p.id].npl; loan1 += banks[p.id].loans; });
    return { f0, f1: bankBsFactorOf(banks), nplRate0: npl0 / loan0, nplRate1: npl1 / loan1 };
  })()`);
  expect(traj.f0).toBe(1);
  expect(traj.nplRate1).toBeGreaterThan(traj.nplRate0 * 1.8);
  expect(traj.f1).toBeLessThan(0.97);
  expect(traj.f1).toBeGreaterThanOrEqual(0.85);
  /* 极端坏账也只压到地板；家底极厚也只抬到上限 */
  const extreme = J(g, `(() => {
    const profs = _bbsProfiles(); const bad = {}, good = {};
    profs.forEach(p => { const s = _bbsSeedBank(p);
      bad[p.id] = { ...s, npl: Math.round(s.loans * 0.06),
        provision: Math.round(s.loans * 0.1), capital: Math.round(s.loans * 0.04),
        loans: Math.round(s.deposits * 0.92) };
      good[p.id] = { ...s, npl: Math.round(s.loans * 0.003),
        capital: Math.round(s.loans * 0.2), loans: Math.round(s.deposits * 0.5) }; });
    return { bad: bankBsFactorOf(bad), good: bankBsFactorOf(good) };
  })()`);
  expect(extreme.bad).toBe(0.85);
  expect(extreme.good).toBeLessThanOrEqual(1.05);
  expect(extreme.good).toBeGreaterThan(1);
});

test('新手期保护与信用豁免：锚定头九十天地板 0.97，信用好豁免部分收缩', () => {
  const g = fresh(false);
  giveLoan(g, false);
  ev(g, `bankBsTick();
    Object.keys(GAME.state.cross.bankbs328.banks).forEach(id => {
      const b = GAME.state.cross.bankbs328.banks[id];
      b.npl = Math.round(b.loans * 0.06); b.capital = Math.round(b.loans * 0.04);
      b.loans = Math.round(b.deposits * 0.92); });`);
  expect(ev(g, 'bankCreditFactor()')).toBeGreaterThanOrEqual(0.97); /* 新手期 */
  setDay(g, 214 + 120);
  const fPlain = ev(g, 'bankCreditFactor()');
  expect(fPlain).toBe(0.85);
  ev(g, 'GAME.state.bank.credit.score = 95;');
  const fGood = ev(g, 'bankCreditFactor()');
  expect(fGood).toBeGreaterThan(fPlain);
  expect(fGood).toBeLessThanOrEqual(1);
  ev(g, 'GAME.state.bank.credit.score = 72;');
  expect(ev(g, 'bankCreditFactor()')).toBe(0.85);
});

test('三动作真账：提前还款/追加担保/债务重组真扣钱真改账，冷却拒绝零副作用', () => {
  const g = fresh(false);
  giveLoan(g, false);
  /* 提前还款 10 万：现金、合同余额、债务总额各减 10 万 */
  const r1 = J(g, "bankBsEarlyRepay({ amount: 100000 })");
  expect(r1.ok).toBe(true); expect(r1.paid).toBe(100000); expect(r1.fee).toBe(0);
  let s = moneyBank(g);
  expect(s.cash).toBe(1900000);
  expect(s.loan).toBe(900000);
  expect(s.bank.bankLoans[0].balance).toBe(900000);
  const beforeCd = moneyBank(g);
  const rCd = J(g, "bankBsEarlyRepay({ amount: 100000 })");
  expect(rCd.ok).toBe(false); expect(rCd.reason).toContain('天后');
  expect(moneyBank(g)).toEqual(beforeCd); /* 冷却拒绝零副作用 */
  /* 追加担保：付费、担保记到合同、豁免记账 */
  const r2 = J(g, 'bankBsAddGuarantee({})');
  expect(r2.ok).toBe(true); expect(r2.pledge).toBe(450000);
  expect(r2.fee).toBe(5000);
  s = moneyBank(g);
  expect(s.cash).toBe(1895000);
  expect(s.bank.bankLoans[0].collateral.value).toBe(750000);
  expect(s.cross.pledges.icbc.value).toBe(450000);
  expect(s.cross.relief).toBeGreaterThan(0);
  const beforeG = moneyBank(g);
  expect(J(g, 'bankBsAddGuarantee({})').ok).toBe(false);
  expect(moneyBank(g)).toEqual(beforeG);
  /* 还得顺当当时重组不受理，零副作用 */
  const rNo = J(g, 'bankBsRestructure({})');
  expect(rNo.ok).toBe(false);
  expect(moneyBank(g)).toEqual(beforeG);
  /* 转逾期后重组：付费、展期半年、降息、逾期转回正常 */
  ev(g, `GAME.state.bank.bankLoans[0].status = 'overdue';
    GAME.state.bank.bankLoans[0].schedule[0].status = '逾期';`);
  const due0 = ev(g, 'GAME.state.bank.bankLoans[0].dueDay');
  const r3 = J(g, 'bankBsRestructure({})');
  expect(r3.ok).toBe(true); expect(r3.fee).toBe(8000);
  s = moneyBank(g);
  expect(s.cash).toBe(1887000);
  expect(s.bank.bankLoans[0].status).toBe('active');
  expect(s.bank.bankLoans[0].dueDay).toBe(due0 + 180);
  expect(s.bank.bankLoans[0].rate).toBeCloseTo(0.047, 4);
  expect(s.bank.bankLoans[0].schedule[0].status).toBe('待付');
  const beforeR = moneyBank(g);
  expect(J(g, 'bankBsRestructure({})').ok).toBe(false); /* 冷却 */
  expect(moneyBank(g)).toEqual(beforeR);
  expect(J(g, "bankBsAct('nope')").ok).toBe(false);
});

test('拒绝零副作用：没贷款不落键、现金不够不动账、信用太差重组被拒', () => {
  const g = fresh(false);
  for (const act of ['bankBsEarlyRepay({})', 'bankBsAddGuarantee({})', 'bankBsRestructure({})']) {
    expect(J(g, act).ok).toBe(false);
  }
  expect(ev(g, 'GAME.state.cross.bankbs328')).toBeUndefined(); /* 拒绝不落键 */
  giveLoan(g, true);
  ev(g, 'GAME.state.money.cash = 1000; GAME.state.bank.credit.score = 40;');
  const before = moneyBank(g);
  expect(J(g, "bankBsEarlyRepay({ amount: 100000 })").ok).toBe(false);
  expect(J(g, 'bankBsAddGuarantee({})').ok).toBe(false);
  const rr = J(g, 'bankBsRestructure({})');
  expect(rr.ok).toBe(false); expect(rr.reason).toContain('信用分');
  expect(moneyBank(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.bankbs328')).toBeUndefined();
});

test('Restore 坏数据清洗防串档：原型键/天文数/假类型收回界内，旧档 undefined 删残留', () => {
  const g = fresh(false);
  ev(g, `bankBsRestore(JSON.parse('{"anchorDay":999999,"settledWeeks":-5,'
    + '"banks":{"__proto__":{"deposits":1},"icbc":{"deposits":1e30,"loans":"x",'
    + '"npl":1e30,"provision":-9,"capital":0}},"relief":9,"reliefUntilDay":"x",'
    + '"cooldownUntil":{"repay":"x","hack":5},"pledges":{"__proto__":{"value":9},'
    + '"icbc":{"value":-1}},"history":[{"week":"x","factor":99}],'
    + '"log":[{"day":"x","text":123}]}'));`);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const v = J(g, 'bankBsSnapshot()');
  expect(v.engaged).toBe(true);
  expect(v.factor).toBeGreaterThanOrEqual(0.85);
  expect(v.factor).toBeLessThanOrEqual(1.05);
  for (const b of v.banks) {
    expect(Number.isFinite(b.deposits)).toBe(true);
    expect(b.npl).toBeLessThanOrEqual(b.loans);
    expect(b.capital).toBeGreaterThan(0);
  }
  expect(J(g, 'GAME.state.cross.bankbs328.cooldownUntil'))
    .toEqual({ repay: 0, guarantee: 0, restructure: 0 });
  ev(g, 'bankBsRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.bankbs328')).toBeUndefined();
  expect(ev(g, 'bankCreditFactor()')).toBe(1); /* 旧档恒 1 */
});

test('文案无实现词、按钮触控与状态不只靠颜色、日期年月日', () => {
  const g = fresh(true);
  giveLoan(g, true);
  const html = ev(g, 'bankBsCardHTML()');
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '单一出口',
    '封顶', '懒种子', '落键', '演算', '模块', '接口', '函数', 'bankbs328'];
  for (const w of banned) expect(html).not.toContain(w);
  expect(html).toContain('min-height:44px');
  expect((html.match(/data-bankbs-act=/g) || []).length).toBe(3);
  expect(html).toContain('提前还款'); expect(html).toContain('追加担保');
  expect(html).toContain('债务重组申请');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('逾期 1 笔');
  expect(html).toContain('咱们在这家');
});
