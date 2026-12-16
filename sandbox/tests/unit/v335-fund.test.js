/* twin v3.35 A组 · 基金机构（fund-ops.js）：
 * 公募/私募/保险长投/量化四类各自规模、申赎、持仓偏好与
 * 调仓节奏，确定性演算同日同果；增减持动向只读摆明、
 * fundSeatSignal 只作盘口席位强弱信号，不改价不产生现金；
 * 老板认购公募份额真扣集团现金、份额记账、净值随同业指数
 * 与大气候、赎回 T+1 到账、费用明示、冷却/上限/拒绝零
 * 副作用，浮盈不产生现金、赎回才落袋；懒种子只看不落键，
 * fundRestore 强制覆盖清洗坏数据。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 2000000) {
  const g = createGame();
  load(g, 'sector-index-ops.js');
  load(g, 'macro-ops.js');
  load(g, 'fund-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  fund: (GAME.state.cross && GAME.state.cross.fund335) || null })`);
const sub = (g, fundId = 'fund-consume', amount = 50000, opts = {}) =>
  J(g, `fundSubscribe(${JSON.stringify(fundId)}, ${JSON.stringify(amount)}, ${JSON.stringify(opts)})`);

test('开局只看不落键：四类机构齐全，看规模申赎动向与卡面一分不动', () => {
  const g = fresh();
  const before = snap(g);
  const inst = J(g, 'fundInstitutions()');
  expect(inst.map(x => x.name)).toEqual(['公募基金', '私募基金', '保险长投', '量化基金']);
  for (const x of inst) {
    expect(x.scaleYi).toBeGreaterThan(0);
    expect(x.subYi).toBeGreaterThan(0);
    expect(x.redYi).toBeGreaterThan(0);
    expect(Math.abs(x.subYi - x.redYi - x.netFlowYi)).toBeLessThan(0.02);
    expect(x.topHoldings.length).toBe(5);
    expect(x.sectorPref).toMatch(/%/);
    expect(x.rebalanceTxt).toMatch(/调仓/);
  }
  expect(J(g, 'fundMoves()').length).toBeGreaterThan(0);
  expect(J(g, 'fundSeatSignal()').seats.length).toBe(4);
  expect(J(g, 'fundTick()')).toEqual({ ok: true, paid: 0, amount: 0, msgs: [] });
  const v = J(g, 'fundView()');
  expect(v.engaged).toBe(false);
  expect(v.holdings).toEqual([]);
  expect(v.funds.length).toBe(3);
  const html = ev(g, 'fundCardHTML()');
  expect(html).toContain('基金机构');
  expect(html).toContain('今日增减持动向');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.fund335')).toBeUndefined();
});

test('四类脾气分明：保险规模最大仓位最轻调仓最慢，量化天天调仓', () => {
  const g = fresh();
  const [mutual, priv, insurance, quant] = J(g, 'fundInstitutions()');
  expect(insurance.scaleYi).toBe(Math.max(mutual.scaleYi, priv.scaleYi, insurance.scaleYi, quant.scaleYi));
  expect(insurance.equityRatio).toBeLessThan(mutual.equityRatio);
  expect(insurance.rebalanceEveryDays).toBe(30);
  expect(mutual.rebalanceEveryDays).toBe(7);
  expect(priv.rebalanceEveryDays).toBe(3);
  expect(quant.rebalanceEveryDays).toBe(1);
  expect(quant.isRebalanceDay).toBe(true);
  // 申赎进出幅度：量化最快、保险最稳（按规模折算）
  const grossRate = x => (x.subYi + x.redYi) / x.scaleYi;
  expect(grossRate(quant)).toBeGreaterThan(grossRate(mutual));
  expect(grossRate(insurance)).toBeLessThan(grossRate(mutual));
  // 持仓偏好：保险偏爱金融，私募与量化偏爱科技，公募偏爱科技与消费
  expect(insurance.sectorPref).toContain('金融 36%');
  expect(priv.sectorPref).toContain('科技 32%');
  expect(quant.sectorPref).toContain('科技 26%');
  expect(mutual.subscribable).toBe(true);
  expect(priv.subscribable).toBe(false);
  expect(insurance.subscribable).toBe(false);
  expect(quant.subscribable).toBe(false);
});

test('确定性同日同果：规模申赎增减持与席位信号重复打开一模一样', () => {
  const g = fresh();
  setDay(g, 260);
  const a = J(g, '({ i: fundInstitutions(), m: fundMoves(260, 20), s: fundSeatSignal("603901.SH", 260) })');
  const b = J(g, '({ i: fundInstitutions(), m: fundMoves(260, 20), s: fundSeatSignal("603901.SH", 260) })');
  expect(b).toEqual(a);
  for (const seat of a.s.seats) {
    expect(seat.signal).toBeGreaterThanOrEqual(-1);
    expect(seat.signal).toBeLessThanOrEqual(1);
    if (Math.abs(seat.moveYi) >= 0.01) {
      expect(Math.sign(seat.moveYi)).toBe(Math.sign(seat.signal));
    }
  }
  expect(a.s.totalSignal).toBeCloseTo(
    a.s.seats.reduce((sum, x) => sum + x.signal, 0) / 4, 2);
  // 动向按金额从大到小，方向与金额符号一致
  for (let i = 1; i < a.m.length; i++) {
    expect(Math.abs(a.m[i - 1].moveYi)).toBeGreaterThanOrEqual(Math.abs(a.m[i].moveYi));
  }
  for (const m of a.m) expect(m.direction).toBe(m.moveYi > 0 ? '增持' : '减持');
  expect(snap(g).fund).toBeNull();
});

test('席位信号只读：问一席位/一家公司/全场都不改价不动账不落键', () => {
  const g = fresh();
  setDay(g, 240);
  const before = snap(g);
  const priceBefore = J(g, 'sectorIndexOf("餐饮", 240)');
  const one = J(g, 'fundSeatSignal("mutual", "603901.SH", 240)');
  expect(one.seatId).toBe('mutual');
  expect(one.signal).toBe(one.seats.find(x => x.seatId === 'mutual').signal);
  expect(['增持', '减持', '观望']).toContain(one.direction);
  const byObj = J(g, 'fundSeatSignal({ seatId: "quant", sym: "603901.SH", day: 240 })');
  expect(byObj.signal).toBe(byObj.seats.find(x => x.seatId === 'quant').signal);
  const unknown = J(g, 'fundSeatSignal("999999.SH", 240)');
  expect(unknown.sym).toBeNull();
  expect(unknown.seats.length).toBe(4);
  const badSeat = J(g, 'fundSeatSignal("__proto__", "603901.SH", 240)');
  expect(badSeat.signal).toBe(0);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(J(g, 'sectorIndexOf("餐饮", 240)')).toEqual(priceBefore);
  expect(snap(g)).toEqual(before);
});

test('认购真扣集团现金：申购费明示、份额记账、成本含费', () => {
  const g = fresh();
  const q = J(g, 'fundQuoteSubscribe("fund-consume", 50000)');
  expect(q.ok).toBe(true);
  expect(q.can).toBe(true);
  expect(q.nav).toBe(1); // 开局锚点日净值 1.0000
  expect(q.fee).toBe(75); // 50000 外扣 0.15%
  expect(q.netAmount).toBe(49925);
  expect(q.shares).toBe(49925);
  expect(snap(g).fund).toBeNull(); // 报价只看不落键
  const cash0 = cash(g);
  const r = sub(g);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 50000);
  expect(r.msg).toContain('申购费 ¥75');
  expect(r.msg).toContain('赎回才落袋');
  const v = J(g, 'fundView()');
  expect(v.holdingsCount).toBe(1);
  expect(v.holdings[0].shares).toBe(49925);
  expect(v.holdings[0].cost).toBe(50000);
  expect(v.holdings[0].availShares).toBe(0); // 今天认购明天确认
  expect(v.floatPnl).toBe(v.posValue - 50000);
  expect(J(g, 'fundSummary()').posValue).toBe(v.posValue);
});

test('冷却与确认：同一只一天认购一笔，今天认购的今天不能赎', () => {
  const g = fresh();
  expect(sub(g).ok).toBe(true);
  const before = snap(g);
  const again = sub(g, 'fund-consume', 10000);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(again.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  const redeem = J(g, 'fundRedeem("fund-consume", "all")');
  expect(redeem.ok).toBe(false);
  expect(redeem.reason).toBe('confirm');
  expect(snap(g)).toEqual(before); // 拒绝零副作用
  // 换一只基金同一天可以认购
  expect(sub(g, 'fund-dividend', 10000).ok).toBe(true);
  setDay(g, 215);
  expect(sub(g, 'fund-consume', 10000).ok).toBe(true); // 冷却过了
});

test('拒绝零副作用：三家不能认购、金额不对、现金不够都不动钱不落键', () => {
  const g = fresh();
  const before = snap(g);
  for (const id of ['private', 'insurance', 'quant', 'nope', '__proto__']) {
    const r = sub(g, id, 50000);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('fund');
  }
  expect(sub(g, 'private', 50000).msg).toContain('门槛高');
  expect(sub(g, 'quant', 50000).msg).toContain('不对外募资');
  for (const amt of [0, 999, 200001, 'abc', -5000]) {
    expect(sub(g, 'fund-consume', amt).ok).toBe(false);
  }
  expect(J(g, 'fundRedeem("fund-consume", "all")').reason).toBe('none');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.fund335')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();

  const poor = fresh(30000);
  const poorBefore = snap(poor);
  const r = sub(poor, 'fund-consume', 50000);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.fund335')).toBeUndefined();
});

test('持有成本上限：三只合计塞满五十万后多一笔都拒绝', () => {
  const g = fresh();
  expect(sub(g, 'fund-consume', 200000).ok).toBe(true);
  expect(sub(g, 'fund-dividend', 200000).ok).toBe(true);
  const before = snap(g);
  const over = sub(g, 'fund-growth', 100001);
  expect(over.ok).toBe(false);
  expect(over.reason).toBe('cap');
  expect(over.msg).toContain('¥500,000');
  expect(snap(g)).toEqual(before);
  expect(sub(g, 'fund-growth', 100000).ok).toBe(true);
  expect(J(g, 'fundView()').posCost).toBe(500000);
  expect(J(g, 'fundView()').capRoom).toBe(0);
});

test('浮盈不产生现金：净值涨跌只动账面，现金纹丝不动', () => {
  const g = fresh();
  expect(sub(g).ok).toBe(true);
  const cash0 = cash(g);
  setDay(g, 300);
  const v = J(g, 'fundView()');
  expect(v.holdings[0].nav).not.toBe(1);
  expect(v.floatPnl).toBe(v.posValue - v.posCost);
  ev(g, 'fundCardHTML(); fundMoves(); fundSeatSignal("603901.SH"); fundTick();');
  expect(cash(g)).toBe(cash0);
});

test('赎回 T+1 到账：申请日算钱扣费、次日才落袋、不重复付', () => {
  const g = fresh();
  expect(sub(g).ok).toBe(true);
  setDay(g, 215);
  const cash0 = cash(g);
  const q = J(g, 'fundQuoteRedeem("fund-consume", "all")');
  expect(q.availShares).toBe(49925);
  expect(q.fee).toBe(Math.round(q.gross * 0.015)); // 持有不满七天 1.5%
  expect(q.net).toBe(q.gross - q.fee);
  expect(q.payTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  const r = J(g, 'fundRedeem("fund-consume", "all")');
  expect(r.ok).toBe(true);
  expect(r.net).toBe(q.net);
  expect(r.msg).toContain('到账（T+1）');
  expect(cash(g)).toBe(cash0); // 申请当天一分没到账
  expect(J(g, 'fundTick()').paid).toBe(0);
  expect(cash(g)).toBe(cash0);
  const v = J(g, 'fundView()');
  expect(v.holdings).toEqual([]);
  expect(v.pendingNet).toBe(q.net);
  expect(J(g, 'fundSummary()').pendingNet).toBe(q.net);
  setDay(g, 216);
  const paid = J(g, 'fundTick()');
  expect(paid.paid).toBe(1);
  expect(paid.amount).toBe(q.net);
  expect(cash(g)).toBe(cash0 + q.net); // 赎回才落袋
  expect(J(g, 'fundTick()').paid).toBe(0); // 不重复付
  expect(cash(g)).toBe(cash0 + q.net);
  expect(J(g, 'fundView()').pending).toEqual([]);
  expect(J(g, 'fundView()').realized).toBe(r.realized);
});

test('赎回费分档与部分赎回：拿满三十天费率最轻，份额逐批扣', () => {
  const g = fresh();
  expect(sub(g, 'fund-growth', 100000).ok).toBe(true);
  setDay(g, 214 + 40);
  const q = J(g, 'fundQuoteRedeem("fund-growth", 10000)');
  expect(q.lotsUsed[0].feeRate).toBe(0.0025);
  expect(q.fee).toBe(Math.round(q.gross * 0.0025));
  const cash0 = cash(g);
  const r = J(g, 'fundRedeem("fund-growth", 10000)');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0);
  const v = J(g, 'fundView()');
  expect(v.holdings[0].shares).toBeCloseTo(q.holdingShares - 10000, 2);
  expect(v.holdings[0].cost).toBe(q.holdingCost - q.costOut);
  // 赎超可赎份额拒绝零副作用
  const before = snap(g);
  const over = J(g, 'fundRedeem("fund-growth", 99999999)');
  expect(over.ok).toBe(false);
  expect(over.reason).toBe('shares');
  expect(snap(g)).toEqual(before);
  setDay(g, 214 + 41);
  expect(J(g, 'fundTick()').amount).toBe(r.net);
  expect(cash(g)).toBe(cash0 + r.net);
});

test('净值随同业篮子与大气候：科技大涨时成长精选跑赢红利稳健', () => {
  const g = fresh();
  // 摆一副行情：科技指数大涨、其余平盘，基准利率抬高
  ev(g, `sectorIndexList = function () {
    return [
      { id: 'catering', points: 1000, changePct: 0, companies: [] },
      { id: 'food', points: 1000, changePct: 0, companies: [] },
      { id: 'retail', points: 1000, changePct: 0, companies: [] },
      { id: 'logistics', points: 1000, changePct: 0, companies: [] },
      { id: 'property', points: 1000, changePct: 0, companies: [] },
      { id: 'tech', points: 1500, changePct: 2, companies: [] },
      { id: 'finance', points: 1000, changePct: 0, companies: [] },
    ];
  };
  macroOpsView = function () {
    return { indicators: { gdp: 5, cpi: 1.5, baseRate: 5, unemployment: 5.1,
      income: 5.5, money: 8, confidence: 100, property: 100 } };
  };`);
  const growth = ev(g, 'fundNavOf("fund-growth", 214)');
  const dividend = ev(g, 'fundNavOf("fund-dividend", 214)');
  const consume = ev(g, 'fundNavOf("fund-consume", 214)');
  expect(growth).toBeGreaterThan(consume);
  expect(consume).toBeGreaterThan(dividend);
  expect(growth).toBeGreaterThan(1.15); // 科技占四成多、仓位九成
  expect(ev(g, 'fundNavOf("nope", 214)')).toBeNull();
  expect(ev(g, 'fundNavOf("__proto__", 214)')).toBeNull();
});

test('大额认购过大事门：没确认一分不动，确认后照常认购', () => {
  const g = fresh();
  ev(g, `governanceMajorExecuteGate = function (kind, amount, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
  };`);
  const before = snap(g);
  const blocked = sub(g, 'fund-consume', 200000);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const r = sub(g, 'fund-consume', 200000, { founderConfirmed: true });
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before.cash - 200000);
});

test('到账入账不成留着在途：下次补付不丢钱', () => {
  const g = fresh();
  expect(sub(g).ok).toBe(true);
  setDay(g, 215);
  const r = J(g, 'fundRedeem("fund-consume", "all")');
  setDay(g, 216);
  ev(g, 'GAME.mut.money.__earnBak = GAME.mut.money.earn; GAME.mut.money.earn = function () { return false; };');
  expect(J(g, 'fundTick()').paid).toBe(0);
  expect(J(g, 'fundView()').pendingNet).toBe(r.net);
  const cash0 = cash(g);
  ev(g, 'GAME.mut.money.earn = GAME.mut.money.__earnBak;');
  expect(J(g, 'fundTick()').paid).toBe(1);
  expect(cash(g)).toBe(cash0 + r.net);
});

test('坏档清洗与旧档兼容：原型键/无成本份额/假在途/天文数都收回界内', () => {
  const g = fresh();
  ev(g, `fundRestore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},' +
    '"holdings":{' +
    '"fund-consume":{"shares":1e9,"cost":1e12,"lots":[{"day":214,"shares":1e9,"cost":1e12}],"lastSubDay":9999},' +
    '"fund-dividend":{"shares":50000,"cost":0,"lots":[]},' +
    '"fund-growth":{"shares":1000,"cost":1000,"lots":[{"day":214,"shares":10,"cost":10}]},' +
    '"__proto__":{"shares":1,"cost":1},"nope":{"shares":1,"cost":1}},' +
    '"pending":[' +
    '{"id":"fund3","fundId":"fund-consume","shares":100,"gross":1000,"fee":10,"net":990,"applyDay":214,"payDay":9999},' +
    '{"id":"fund4","fundId":"fund-consume","shares":100,"gross":1000,"fee":10,"net":99999,"applyDay":214},' +
    '{"id":"__proto__","fundId":"fund-consume","shares":1,"gross":10,"fee":0,"net":10,"applyDay":214}],' +
    '"stats":{"subscribed":1e12},"log":"坏","evil":1}'));`);
  const st = J(g, 'GAME.state.cross.fund335');
  expect(st.holdings['fund-consume'].shares).toBeLessThanOrEqual(2000000);
  expect(st.holdings['fund-consume'].cost).toBeLessThanOrEqual(1000000);
  expect(st.holdings['fund-consume'].lastSubDay).toBeLessThanOrEqual(214);
  expect(st.holdings['fund-dividend']).toBeUndefined(); // 无成本份额收回
  // 批次对不上总份额：按总份额重记一笔
  expect(st.holdings['fund-growth'].lots).toEqual([{ day: 214, shares: 1000, cost: 1000 }]);
  expect(st.pending.length).toBe(1); // 对不上的在途与原型键清掉
  expect(st.pending[0].payDay).toBe(215); // 到账日按申请日重算
  expect(st.evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'fundRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.fund335')).toBeUndefined();
  expect(ev(g, 'fundCardHTML()')).toContain('基金机构');
});

test('fundRestore 强制覆盖：上一局持有不串档，存档为准', () => {
  const g = fresh();
  expect(sub(g, 'fund-consume', 50000).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.fund335');
  setDay(g, 220);
  expect(sub(g, 'fund-growth', 30000).ok).toBe(true);
  expect(J(g, 'fundView()').holdingsCount).toBe(2);
  put(g, 'savedFund335', saved);
  ev(g, 'fundRestore(savedFund335)');
  const v = J(g, 'fundView()');
  expect(v.holdingsCount).toBe(1);
  expect(v.holdings[0].id).toBe('fund-consume');
  ev(g, 'fundRestore(null)');
  expect(ev(g, 'GAME.state.cross.fund335')).toBeUndefined();
  expect(J(g, 'fundView()').holdings).toEqual([]);
});

/* 假卡面：按钮与输入框按选择器摆好，点按走真正的绑定逻辑 */
function fakeEl(attrs, value) {
  return {
    attrs, value: value == null ? '' : value, innerHTML: '', listeners: {},
    getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
    addEventListener(evName, fn) { this.listeners[evName] = fn; },
    click() { if (this.listeners.click) this.listeners.click(); },
    fire(evName) { if (this.listeners[evName]) this.listeners[evName](); },
  };
}
function fakeRoot(map) {
  return { querySelectorAll(sel) { return map[sel] || []; } };
}

test('卡面真办事：改基金预览摆清费用，点认购真扣钱、点赎回进在途', () => {
  const g = fresh();
  const html = ev(g, 'fundCardHTML()');
  expect(html).toContain('data-fund-field="fundId"');
  expect(html).toContain('data-fund-field="amount"');
  expect(html).toContain('data-fund-preview="1"');
  expect(html).toContain('data-fund-subscribe="1"');
  expect(html).toContain('data-fund-redeem="fund-consume"');
  const fundSel = fakeEl({ 'data-fund-field': 'fundId' }, 'fund-growth');
  const amount = fakeEl({ 'data-fund-field': 'amount' }, '80000');
  const preview = fakeEl({ 'data-fund-preview': '1' });
  const subBtn = fakeEl({ 'data-fund-subscribe': '1' });
  const redeemBtn = fakeEl({ 'data-fund-redeem': 'fund-growth' });
  const root = fakeRoot({
    '[data-fund-field]': [fundSel, amount],
    '[data-fund-preview]': [preview],
    '[data-fund-subscribe]': [subBtn],
    '[data-fund-redeem]': [redeemBtn],
  });
  let redraws = 0;
  put(g, 'fakeRoot335', root);
  put(g, 'fakeRedraw335', () => { redraws++; });
  ev(g, 'fundBind(fakeRoot335, fakeRedraw335)');
  fundSel.fire('change');
  expect(preview.innerHTML).toContain('星野成长精选混合');
  expect(preview.innerHTML).toContain('申购费');
  expect(preview.innerHTML).toContain('赎回才落袋');
  const cash0 = cash(g);
  subBtn.click();
  expect(cash(g)).toBe(cash0 - 80000);
  expect(J(g, 'fundView()').holdings[0].id).toBe('fund-growth');
  expect(redraws).toBe(1);
  redeemBtn.click(); // 今天刚认购，赎不了
  expect(J(g, 'fundView()').pending).toEqual([]);
  setDay(g, 215);
  redeemBtn.click();
  expect(J(g, 'fundView()').pending.length).toBe(1);
  expect(cash(g)).toBe(cash0 - 80000); // 在途未到账
  setDay(g, 216);
  expect(ev(g, 'fundCardHTML()')).toContain('赎回款');
  expect(cash(g)).toBeGreaterThan(cash0 - 80000); // 打开卡面补跑到账
});

test('文案只写游戏世界的事：四类与费用齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  expect(sub(g).ok).toBe(true);
  setDay(g, 215);
  J(g, 'fundRedeem("fund-consume", "all")');
  const html = ev(g, 'fundCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '漏斗', 'AI', 'ROI', '信号函数']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['公募基金', '私募基金', '保险长投', '量化基金',
    '衡岳消费优选混合', '长青红利稳健混合', '星野成长精选混合',
    '净申购', '增持', '减持', '重仓', '调仓', '申购费', '赎回费',
    '管理费', '净值', '浮动盈亏', '赎回才落袋', '赎回在途', '到账']) {
    // 净申购/净赎回随当日行情二选一，单独放行
    if (word === '净申购') {
      expect(html.includes('净申购') || html.includes('净赎回') || html.includes('申赎大体相抵')).toBe(true);
    } else {
      expect(html).toContain(word);
    }
  }
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});
