/* twin v3.68 · 个人与财富中心（wealth368.js）第一步。
 * 个人家底一屏：现金、备用金、持股估值（标估值非现金、
 * 未上市市值暂缺不假上市）、房车估值、负债、净资产；每
 * 月持有成本与个人月度账单对照（持有成本已含在账单里不
 * 双计、净资产差在哪儿说清）；亲手动作定财富小目标、闲
 * 钱挪进备用金单独放着/挪回个人账户（真扣真退一处出口
 * 留凭证、隔些日子再挪、挪回与放下两步确认、净资产不
 * 变）；回看对照近一个月对再往前一个月。拒绝零副作用、
 * 绝不动公司现金；只看不落键、读档清洗防串档。 */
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

function fresh(withFounder = true, with355 = true) {
  const g = createGameWithNewMods();
  if (withFounder) load(g, 'founder/founder.js');
  if (with355) load(g, 'personal355.js');
  load(g, 'wealth368.js');
  ev(g, 'GAME.state.money.cash = 500000;');
  return g;
}
const view = g => J(g, 'wealth368View()');
const bankC = g => ev(g, '_fdrBankC()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.wealth368)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  wealth368: (GAME.state.cross && GAME.state.cross.wealth368) || null,
  founderLife: GAME.state.founderLife || null,
  capital: GAME.state.capital || null })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('只看不落键：家底一屏读现账，未上市持股估值暂缺不计入，开局零变化', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  // 开局：现金150万、备用金0、自住房420万、家用车38万、房贷180万
  expect(v.cashYuan).toBe(1500000);
  expect(v.reserveYuan).toBe(0);
  expect(v.secCashYuan).toBe(0);
  expect(v.positionsYuan).toBe(0);
  expect(v.houseYuan).toBe(4200000);
  expect(v.carYuan).toBe(380000);
  expect(v.propertyVehicleYuan).toBe(4580000);
  expect(v.debtsYuan).toBe(1800000);
  expect(v.debtLines).toHaveLength(1);
  expect(v.netWorthYuan).toBe(4280000);
  // 还没上市：持股估值暂缺、未计入净资产，不假上市编市值
  expect(v.ownShares.listed).toBe(false);
  expect(v.ownShares.valueYuan).toBeNull();
  expect(v.ownShares.text).toContain('还没上市');
  expect(v.ownShares.text).toContain('未计入净资产');
  expect(v.holdingsYuan).toBeNull();
  expect(v.netWorthNote).toContain('未计入');
  expect(v.goal).toBeNull();
  expect(v.goalOptions.map(x => x.id))
    .toEqual(['reserve100', 'reserve300', 'reserve600']);
  expect(v.moveSteps).toEqual([5000, 10000, 20000, 50000]);
  const html = ev(g, 'wealth368CardHTML()');
  expect(html).toContain('估值、不是现金');
  expect(html).toContain('公司的钱不在个人家底里');
  expect(html).toContain('min-height:44px');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('每月持有成本与个人账单对照：持有成本已含在账单里不双计，能撑几个月照现账算', () => {
  const g = fresh();
  const v = view(g);
  // 打理费自住房1200+家用车3500，折旧38万×15%/12
  expect(v.monthly.holdingCashYuan).toBe(4700);
  expect(v.monthly.depreciationYuan).toBe(4750);
  // 个人月度账单现账：账单32500、本月到手0、净现金流-32500
  expect(v.monthly.billYuan).toBe(32500);
  expect(v.monthly.incomeYuan).toBe(0);
  expect(v.monthly.netCashflowYuan).toBe(-32500);
  expect(v.monthly.nextDueTxt).toBe('2027年1月1日');
  expect(v.monthly.text).toContain('已经含在每月固定账单');
  expect(v.monthly.text).toContain('不再加一遍');
  expect(v.monthly.text).toContain('不扣现金');
  // 现金150万够付约46.2个月账单，备用金单独0个月
  expect(v.monthly.coverMonths).toBe(46.2);
  expect(v.monthly.reserveCoverMonths).toBe(0);
  // 与个人月度账单净资产对得上
  expect(v.monthly.billNetWorthYuan).toBe(4280000);
  expect(v.monthly.netDiffYuan).toBe(0);
  expect(v.monthly.netDiffText).toContain('两边对得上');
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('上市后持股估值读现账：股数股价算估值标非现金，净资产差在哪儿说清', () => {
  const g = fresh();
  ev(g, `var cap = capState();
    cap.equityStruct.founderPct = 60;
    cap.listed = { listed: true, code: '688001.SH', name: '行无疆',
      sharesTotal: 100000000, sharesFloat: 40000000,
      listDay: GAME.state.time.day - 30, issuePriceC: 800,
      bars: [{ d: GAME.state.time.day - 1, c: 1000 }] };
    cap.accounts.founder.sec.availC = 20000000;
    cap.accounts.founder.pos['603901.SH'] = { qty: 10000, costC: 28600000 };`);
  const v = view(g);
  expect(v.ownShares.listed).toBe(true);
  expect(v.ownShares.shares).toBe(60000000);
  expect(v.ownShares.priceYuan).toBe(10);
  expect(v.ownShares.valueYuan).toBe(600000000);
  expect(v.ownShares.text).toContain('估值、不是现金');
  expect(v.ownShares.text).toContain('不给公司加现金');
  expect(v.secCashYuan).toBe(200000);
  expect(v.positionsYuan).toBeGreaterThan(0); // 证券持仓按现价估值
  expect(v.holdingsYuan).toBe(v.positionsYuan + 600000000);
  expect(v.netWorthYuan).toBe(
    4280000 + 200000 + v.positionsYuan + 600000000);
  // 与个人月度账单的差：自家持股估值只在这里计入
  expect(v.monthly.netDiffYuan).toBe(600000000);
  expect(v.monthly.netDiffText).toContain('自家持股估值');
  expect(v.monthly.netDiffText).toContain('只在这里计入');
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('上市了却读不到股价：持股估值与净资产明说暂缺，不编数不拿零冒充', () => {
  const g = fresh();
  ev(g, `var cap = capState();
    cap.equityStruct.founderPct = 60;
    cap.listed = { listed: true, code: '688001.SH', name: '行无疆',
      sharesTotal: 100000000, listDay: GAME.state.time.day - 30,
      issuePriceC: 0, bars: [] };`);
  const v = view(g);
  expect(v.ownShares.listed).toBe(true);
  expect(v.ownShares.valueYuan).toBeNull();
  expect(v.ownShares.text).toContain('暂缺');
  expect(v.netWorthYuan).toBeNull();
  expect(ev(g, 'wealth368CardHTML()')).toContain('暂缺');
  expect(hasKey(g)).toBe(false);
});

test('定小目标不花钱、挪进备用金真扣留凭证、净资产不变、公司现金不动', () => {
  const g = fresh();
  const bank0 = bankC(g);
  const set = J(g, "wealth368GoalSet('reserve100')");
  expect(set.ok).toBe(true);
  expect(set.costYuan).toBe(0);
  expect(set.targetYuan).toBe(100000);
  expect(bankC(g)).toBe(bank0);
  // 正备着不能再定新的、假目标拒绝
  expect(J(g, "wealth368GoalSet('reserve300')").reason).toBe('goalBusy');
  expect(J(g, "wealth368GoalSet('moon')").ok).toBe(false);
  expect(J(g, 'wealth368ReserveIn(123)').reason).toBe('amount');

  const r = J(g, 'wealth368ReserveIn(50000)');
  expect(r.ok).toBe(true);
  expect(r.reserveYuan).toBe(50000);
  expect(r.goalDone).toBe(false);
  expect(bankC(g)).toBe(bank0 - 5000000);
  expect(cash(g)).toBe(500000);
  const voucher = J(g, 'GAME.state.founderLife.ledger')
    .find(l => l.amountC === -5000000);
  expect(voucher).toBeTruthy();
  expect(voucher.note).toContain('挪到备用金单独放着');
  expect(voucher.note).toContain('公司的账没动');
  const v = view(g);
  expect(v.cashYuan).toBe(1450000);
  expect(v.reserveYuan).toBe(50000);
  expect(v.netWorthYuan).toBe(4280000); // 挪位置不增减净资产
  expect(v.goal).toMatchObject({ pct: 50, leftYuan: 50000, done: false });
  expect(v.monthly.netDiffYuan).toBe(50000); // 差在备用金单独放着
  expect(v.monthly.netDiffText).toContain('备用金');
  expect(v.monthly.reserveCoverMonths).toBe(1.5); // 5万/3.25万
});

test('挪钱隔些日子再挪、备满办成、刚办成隔些日子再定新的', () => {
  const g = fresh();
  J(g, "wealth368GoalSet('reserve100')");
  expect(J(g, 'wealth368ReserveIn(50000)').ok).toBe(true);
  const before = snap(g);
  const early = J(g, 'wealth368ReserveIn(50000)');
  expect(early.ok).toBe(false);
  expect(early.reason).toBe('moveCooldown');
  expect(early.msg).toContain('之后再挪下一笔');
  expect(snap(g)).toEqual(before);
  // 挪回同样要等日子
  expect(J(g, 'wealth368ReserveOut(5000, true)').reason).toBe('moveCooldown');
  expect(snap(g)).toEqual(before);
  adv(g, 7);
  const r = J(g, 'wealth368ReserveIn(50000)');
  expect(r.ok).toBe(true);
  expect(r.goalDone).toBe(true);
  expect(r.msg).toContain('办成了');
  expect(view(g).goal.done).toBe(true);
  expect(view(g).goal.pct).toBe(100);
  expect(view(g).history.map(h => h.kind))
    .toEqual(['goal-done', 'reserve-in', 'reserve-in', 'goal-set']);
  expect(J(g, "wealth368GoalSet('reserve300')").reason).toBe('goalCooldown');
  adv(g, 7);
  expect(J(g, "wealth368GoalSet('reserve300')").ok).toBe(true);
  expect(cash(g)).toBe(500000);
});

test('挪回两步确认：先问一句什么都不变，确认后原样退回个人账户', () => {
  const g = fresh();
  const bank0 = bankC(g);
  J(g, 'wealth368ReserveIn(50000)');
  adv(g, 7);
  const before = snap(g);
  const ask = J(g, 'wealth368ReserveOut(20000)');
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.msg).toContain('挪回个人账户');
  expect(snap(g)).toEqual(before);
  const r = J(g, 'wealth368ReserveOut(20000, true)');
  expect(r.ok).toBe(true);
  expect(r.reserveYuan).toBe(30000);
  expect(bankC(g)).toBe(bank0 - 3000000);
  expect(cash(g)).toBe(500000);
  const voucher = J(g, 'GAME.state.founderLife.ledger')
    .find(l => l.amountC === 2000000);
  expect(voucher.note).toContain('挪回个人账户');
  expect(view(g).netWorthYuan).toBe(4280000);
  expect(view(g).history[0].kind).toBe('reserve-out');
  // 最后一笔只挪剩的那点，多的一分不退
  adv(g, 7);
  const last = J(g, 'wealth368ReserveOut(50000, true)');
  expect(last.ok).toBe(true);
  expect(last.amountYuan).toBe(30000);
  expect(last.reserveYuan).toBe(0);
  expect(bankC(g)).toBe(bank0);
  // 备用金空了再挪回拒绝零副作用
  adv(g, 7);
  const before2 = snap(g);
  expect(J(g, 'wealth368ReserveOut(5000, true)').reason).toBe('noReserve');
  expect(snap(g)).toEqual(before2);
});

test('放下小目标两步确认：备用金还单独放着不消失，刚放下隔些日子再定', () => {
  const g = fresh();
  J(g, "wealth368GoalSet('reserve300')");
  J(g, 'wealth368ReserveIn(10000)');
  const before = snap(g);
  const ask = J(g, 'wealth368GoalDrop()');
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.msg).toContain('不会消失');
  expect(snap(g)).toEqual(before);
  const r = J(g, 'wealth368GoalDrop(true)');
  expect(r.ok).toBe(true);
  expect(r.reserveYuan).toBe(10000);
  expect(view(g).goal).toBeNull();
  expect(view(g).reserveYuan).toBe(10000);
  expect(view(g).history[0].kind).toBe('goal-drop');
  expect(J(g, "wealth368GoalSet('reserve100')").reason).toBe('goalCooldown');
  adv(g, 14);
  expect(J(g, "wealth368GoalSet('reserve100')").ok).toBe(true);
  // 没定目标时放下拒绝、不落键
  const g2 = fresh();
  expect(J(g2, 'wealth368GoalDrop(true)').reason).toBe('noGoal');
  expect(hasKey(g2)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('钱不够挪进备用金拒绝零副作用：明说差多少，不能动公司的钱', () => {
  const g = fresh();
  ev(g, 'capState().accounts.founder.bankC = 3000000;'); // 个人账户只剩3万
  const before = snap(g);
  const r = J(g, 'wealth368ReserveIn(50000)');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('balance');
  expect(r.msg).toContain('还差¥20,000');
  expect(r.msg).toContain('不能动公司的钱');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(bankC(g)).toBe(3000000);
  expect(cash(g)).toBe(500000);
  // 够的那档照样能挪
  expect(J(g, 'wealth368ReserveIn(20000)').ok).toBe(true);
});

test('回看对照：近一个月与再往前一个月挪了多少、挪回多少、净增多少', () => {
  const g = fresh();
  J(g, "wealth368GoalSet('reserve300')");
  J(g, 'wealth368ReserveIn(50000)');
  adv(g, 7);
  J(g, 'wealth368ReserveOut(10000, true)');
  let review = view(g).review;
  expect(review.recent).toEqual(
    { movedInYuan: 50000, movedOutYuan: 10000, netYuan: 40000 });
  expect(review.earlier).toEqual(
    { movedInYuan: 0, movedOutYuan: 0, netYuan: 0 });
  expect(review.text).toContain('近一个月往备用金挪了¥50,000');
  expect(review.lastSnap.netWorthYuan).toBe(4280000);
  expect(review.text).toContain('挪进挪出备用金本身不增减净资产');
  // 过了四十天，这些事落进再往前那个月
  adv(g, 40);
  review = view(g).review;
  expect(review.recent.movedInYuan).toBe(0);
  expect(review.earlier).toEqual(
    { movedInYuan: 50000, movedOutYuan: 10000, netYuan: 40000 });
  expect(ev(g, 'wealth368CardHTML()')).toContain('☰ 回看对照');
});

test('账读不到明说暂缺：没创始人账看不了也挪不了，零副作用不落键', () => {
  const g = fresh(false, false);
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(false);
  expect(v.cashYuan).toBeNull();
  expect(v.netWorthYuan).toBeNull();
  expect(v.text).toContain('还没对上');
  expect(v.missing.join('')).toContain('暂缺');
  expect(ev(g, 'wealth368CardHTML()')).toContain('还没对上');
  const r = J(g, 'wealth368ReserveIn(5000)');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('bank');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('没有个人月度账单时每月账单暂缺：只摆持有成本，不编账单数', () => {
  const g = fresh(true, false);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.monthly.holdingCashYuan).toBe(4700);
  expect(v.monthly.billYuan).toBeNull();
  expect(v.monthly.coverMonths).toBeNull();
  expect(v.monthly.text).toContain('每月账单总额暂缺');
  expect(v.missing.join('')).toContain('个人月度账单');
  expect(v.netWorthYuan).toBe(4280000);
  expect(hasKey(g)).toBe(false);
});

test('Restore 清洗：坏档收回界内、旧档清残留不串档', () => {
  const g = fresh();
  J(g, "wealth368GoalSet('reserve100')");
  J(g, 'wealth368ReserveIn(50000)');
  const saved = J(g, 'GAME.state.cross.wealth368');
  const dirty = JSON.parse(JSON.stringify(saved));
  dirty.reserveYuan = 1e12;
  dirty.lastMoveDay = 999999;
  dirty.goal.targetYuan = 1e12;
  dirty.goal.setDay = 999999;
  dirty.goalCooldownUntil = 999999;
  dirty.history.push({ day: 999999, kind: 'hack', text: '假事', amountYuan: 1e12 });
  dirty.stats.movedInTotal = -5;
  dirty.extra = { hack: 1 };
  ev(g, `wealth368Restore(${JSON.stringify(dirty)})`);
  const st = J(g, 'GAME.state.cross.wealth368');
  const today = ev(g, 'GAME.state.time.day');
  expect(st.reserveYuan).toBe(0); // v3.69 勾稽：无挪入记录的备用金不认
  expect(st.lastMoveDay).toBeLessThanOrEqual(today);
  expect(st.goal.targetYuan).toBe(100000); // 目标金额认预设，不认坏档天文数
  expect(st.goalCooldownUntil).toBeLessThanOrEqual(today + 90);
  expect(st.history.every(h => h.kind !== 'hack')).toBe(true);
  expect(st.stats.movedInTotal).toBe(0);
  expect(st.extra).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  // 假目标整格收走
  ev(g, `wealth368Restore({ reserveYuan: 8000,
    goal: { id: 'moon', targetYuan: 99999 }, history: [] })`);
  expect(view(g).goal).toBeNull();
  expect(view(g).reserveYuan).toBe(0); // v3.69 勾稽同上
  // 旧档传 undefined 清残留
  ev(g, 'wealth368Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).reserveYuan).toBe(0);
  expect(view(g).history).toEqual([]);
});

test('文案只写游戏世界的事：卡片与答复无实现说法，按钮带字带形够大', () => {
  const g = fresh();
  const msgs = [ev(g, 'wealth368CardHTML()')];
  msgs.push(J(g, "wealth368GoalSet('reserve100')").msg);
  msgs.push(J(g, 'wealth368ReserveIn(50000)').msg);
  msgs.push(ev(g, 'wealth368CardHTML()'));
  adv(g, 7);
  msgs.push(J(g, 'wealth368ReserveOut(10000)').msg);
  msgs.push(J(g, 'wealth368ReserveOut(10000, true)').msg);
  msgs.push(J(g, 'wealth368GoalDrop()').msg);
  msgs.push(J(g, 'wealth368GoalDrop(true)').msg);
  msgs.push(JSON.stringify(view(g)));
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '模块', '系统', '功能清单', '台账',
    '第' + '天', '冷却'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const html = ev(g, 'wealth368CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('backdrop-filter:blur(10px)'); // 深玻璃面板
  expect(html).toContain('✦ 财富小目标');
  expect(html).toContain('▣ 备用金');
});

test('按钮绑定与挂载：Bind 挪进备用金办得成，Mount 摆得上且只看不动账', () => {
  const g = fresh();
  ev(g, `var __handlers = [];
    var __root = { querySelectorAll: function () {
      return [{ getAttribute: function () { return 'reserve-in:10000'; },
        addEventListener: function (evName, fn) { __handlers.push(fn); } }];
    } };
    var __redraws = 0;
    wealth368Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers[0]();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(view(g).reserveYuan).toBe(10000);
  expect(view(g).history[0].kind).toBe('reserve-in');
  expect(cash(g)).toBe(500000);
  // 统一动作入口
  adv(g, 7);
  expect(J(g, "wealth368Act('reserve-out', 5000)").needConfirm).toBe(true);
  expect(J(g, "wealth368Act('reserve-out', 5000, true)").ok).toBe(true);
  expect(J(g, "wealth368Act('moon')").ok).toBe(false);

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
    var __mounted = wealth368Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('个人与财富中心');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('wealth368Box');
  expect(ev(g2, '__box.innerHTML')).toContain('wealth368-card');
  expect(snap(g2)).toEqual(before);
});
