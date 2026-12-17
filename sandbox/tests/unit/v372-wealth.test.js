/* twin v3.72 · 个人钱往哪放（wealth372.js）财富中心第二步。
 * 个人现金、备用金、证券、持股估值（未上市明说不是现金、
 * 估值暂缺未计入）、房车收藏、负债、净资产一屏摆占比，
 * 暂缺明说不编；亲手提前还一笔个人欠款（两步确认、只走
 * 个人账户一处出口留单号凭证、同笔隔七天、拒绝零副作用、
 * 净资产不变不双计、绝不动公司现金）；回看近一个月与再
 * 往前一个月对照。只看不落键、读档清洗防假记录挤占。 */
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

function fresh(withFounder = true, with368 = true) {
  const g = createGameWithNewMods();
  if (withFounder) load(g, 'founder/founder.js');
  if (with368) load(g, 'wealth368.js');
  load(g, 'wealth372.js');
  ev(g, 'GAME.state.money.cash = 500000;');
  return g;
}
const view = g => J(g, 'wealth372View()');
const bankC = g => ev(g, '_fdrBankC()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.wealth372)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  wealth372: (GAME.state.cross && GAME.state.cross.wealth372) || null,
  wealth368: (GAME.state.cross && GAME.state.cross.wealth368) || null,
  founderLife: GAME.state.founderLife || null,
  capital: GAME.state.capital || null })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const bucketOf = (v, key) => v.buckets.find(b => b.key === key);
const debtOf = (v, id) => v.debts.find(d => d.id === id);

test('只看不落键：钱放哪儿一屏占比读现账，未上市持股不是现金、估值暂缺未计入', () => {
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
  expect(v.debtsYuan).toBe(1800000);
  expect(v.grossYuan).toBe(6080000); // 150+420+38，未上市持股未计入
  expect(v.netWorthYuan).toBe(4280000);
  expect(bucketOf(v, 'cash').pct).toBe(24.7);
  expect(bucketOf(v, 'house').pct).toBe(69.1);
  expect(bucketOf(v, 'car').pct).toBe(6.3);
  expect(bucketOf(v, 'ownShares').amountYuan).toBeNull();
  expect(bucketOf(v, 'ownShares').pct).toBeNull();
  expect(v.liquidYuan).toBe(1500000);
  expect(v.liquidPct).toBe(24.7);
  expect(v.valuationYuan).toBe(4580000);
  expect(v.valuationPct).toBe(75.3);
  expect(v.debtPct).toBe(29.6);
  expect(v.ownShares.listed).toBe(false);
  expect(v.ownShares.text).toContain('还没上市');
  expect(v.ownShares.text).toContain('持股不是现金');
  expect(v.ownShares.text).toContain('未计入家底与净资产');
  expect(v.placement.join('')).toContain('手边能动的钱¥1,500,000');
  expect(v.placement.join('')).toContain('备用金那格还空着');
  const m = debtOf(v, 'seed-mortgage');
  expect(m).toMatchObject({ balanceYuan: 1800000, ratePct: 4.2,
    monthPayYuan: 9800, canRepay: true });
  expect(m.steps.map(s => s.yuan)).toEqual([10000, 20000, 50000]);
  const html = ev(g, 'wealth372CardHTML()');
  expect(html).toContain('◆ 钱都放在哪儿');
  expect(html).toContain('估值、不是现金');
  expect(html).toContain('公司的钱不在个人家底里');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box'); // 零重叠加固
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('备用金证券收藏各摆一次不双计：贵的那笔欠款摆在明处', () => {
  const g = fresh();
  // 真挪5万进备用金（现金145万+备用金5万，家底不变）
  expect(J(g, 'wealth368ReserveIn(50000)').ok).toBe(true);
  ev(g, `var cap = capState();
    cap.accounts.founder.sec.availC = 20000000;
    cap.accounts.founder.pos['603901.SH'] = { qty: 10000, costC: 28600000 };
    capPosValueC = function () { return 30000000; };
    var fl = fdrState(true);
    fl.assets.push({ id: 'collect-1', kind: 'collect', name: '窖藏名酒一箱',
      valueC: 10000000, monthCostC: 15000, status: '持有', rentC: 0 });
    fl.debts.push({ id: 'credit-1', kind: 'credit', name: '个人消费贷',
      balanceC: 5000000, rateAnnual: 0.18, monthPayC: 0 });`);
  const v = view(g);
  expect(v.cashYuan).toBe(1450000);
  expect(v.reserveYuan).toBe(50000);
  expect(v.secCashYuan).toBe(200000);
  expect(v.positionsYuan).toBe(300000);
  expect(v.otherAssetsYuan).toBe(100000);
  expect(v.debtsYuan).toBe(1850000);
  // 家底145+5+20+30+420+38+10=668万，净资产668-185=483万
  expect(v.grossYuan).toBe(6680000);
  expect(v.netWorthYuan).toBe(4830000);
  expect(v.liquidYuan).toBe(1700000); // 145+5+20，备用金只算一次
  expect(v.valuationYuan).toBe(4980000);
  expect(v.placement.join('')).toContain('个人消费贷还欠¥50,000，年化18%');
  expect(v.placement.join('')).toContain('利息压得最重');
  expect(v.placement.join('')).not.toContain('备用金那格还空着');
  expect(debtOf(v, 'credit-1').yearlyInterestYuan).toBe(9000);
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('上市后持股估值计入占比标非现金；读不到股价占比与净资产明说暂缺', () => {
  const g = fresh();
  ev(g, `var cap = capState();
    cap.equityStruct.founderPct = 60;
    cap.listed = { listed: true, code: '688001.SH', name: '行无疆',
      sharesTotal: 100000000, listDay: GAME.state.time.day - 30,
      issuePriceC: 800, bars: [{ d: GAME.state.time.day - 1, c: 1000 }] };`);
  const v = view(g);
  expect(v.ownShares.valueYuan).toBe(600000000);
  expect(v.ownShares.text).toContain('估值、不是现金');
  expect(v.ownShares.text).toContain('不给公司加现金');
  expect(v.grossYuan).toBe(6080000 + 600000000);
  expect(v.netWorthYuan).toBe(4280000 + 600000000);
  expect(bucketOf(v, 'ownShares').pct).toBeGreaterThan(98);
  expect(hasKey(g)).toBe(false);

  const g2 = fresh();
  ev(g2, `var cap = capState();
    cap.equityStruct.founderPct = 60;
    cap.listed = { listed: true, code: '688001.SH', name: '行无疆',
      sharesTotal: 100000000, listDay: GAME.state.time.day - 30,
      issuePriceC: 0, bars: [] };`);
  const v2 = view(g2);
  expect(v2.ownShares.valueYuan).toBeNull();
  expect(v2.grossYuan).toBeNull();
  expect(v2.netWorthYuan).toBeNull();
  expect(bucketOf(v2, 'cash').pct).toBeNull();
  expect(v2.placement.join('')).toContain('占比暂缺');
  expect(ev(g2, 'wealth372CardHTML()')).toContain('暂缺');
  expect(hasKey(g2)).toBe(false);
});

test('提前还款两步确认：先问一句什么都不变，确认后真扣留凭证、净资产不变、公司现金不动', () => {
  const g = fresh();
  expect(J(g, 'wealth368ReserveIn(50000)').ok).toBe(true);
  const bank0 = bankC(g);
  const before = snap(g);
  const ask = J(g, "wealth372Repay('seed-mortgage', 50000)");
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.amountYuan).toBe(50000);
  expect(ask.msg).toContain('真要提前还自住房房贷¥50,000吗');
  expect(ask.msg).toContain('一年利息约少¥2,100'); // 5万×4.2%
  expect(ask.msg).toContain('净资产不变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  const r = J(g, "wealth372Repay('seed-mortgage', 50000, true)");
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('GR-20261203-001');
  expect(r.balanceBeforeYuan).toBe(1800000);
  expect(r.balanceAfterYuan).toBe(1750000);
  expect(bankC(g)).toBe(bank0 - 5000000);
  expect(cash(g)).toBe(500000);
  const voucher = J(g, 'GAME.state.founderLife.ledger')
    .find(l => l.amountC === -5000000 && l.note.includes('GR-'));
  expect(voucher).toBeTruthy();
  expect(voucher.note).toContain('提前还了自住房房贷¥50,000');
  expect(voucher.note).toContain('单号 GR-20261203-001');
  expect(voucher.note).toContain('公司的账没动');
  const v = view(g);
  expect(v.cashYuan).toBe(1400000);
  expect(v.reserveYuan).toBe(50000); // 备用金没被拿去还款
  expect(v.debtsYuan).toBe(1750000);
  expect(v.netWorthYuan).toBe(4280000); // 现金少5万、欠款少5万，不双计
  expect(v.history[0]).toMatchObject({ docNo: r.docNo,
    balanceBeforeYuan: 1800000, balanceAfterYuan: 1750000,
    balanceNowYuan: 1750000 });
  expect(debtOf(v, 'seed-mortgage').nextRepayTxt).toBe('2026年12月10日');
});

test('同笔隔七天再还、别笔不受影响，隔满日子照样能还', () => {
  const g = fresh();
  ev(g, `var fl = fdrState(true);
    fl.debts.push({ id: 'credit-1', kind: 'credit', name: '个人消费贷',
      balanceC: 20000000, rateAnnual: 0.18, monthPayC: 0 });`);
  expect(J(g, "wealth372Repay('seed-mortgage', 20000, true)").ok).toBe(true);
  const before = snap(g);
  const early = J(g, "wealth372Repay('seed-mortgage', 20000, true)");
  expect(early.ok).toBe(false);
  expect(early.reason).toBe('repayCooldown');
  expect(early.msg).toContain('2026年12月10日之后再还下一回');
  expect(snap(g)).toEqual(before);
  // 先问一句也被日子挡住，不假装能还
  expect(J(g, "wealth372Repay('seed-mortgage', 20000)").reason)
    .toBe('repayCooldown');
  expect(snap(g)).toEqual(before);
  // 消费贷同日照样能还
  const op = J(g, "wealth372Repay('credit-1', 50000, true)");
  expect(op.ok).toBe(true);
  expect(op.docNo).toBe('GR-20261203-002');
  expect(debtOf(view(g), 'credit-1').balanceYuan).toBe(150000);
  adv(g, 7);
  expect(J(g, "wealth372Repay('seed-mortgage', 20000, true)").ok).toBe(true);
  expect(debtOf(view(g), 'seed-mortgage').balanceYuan).toBe(1760000);
  expect(cash(g)).toBe(500000);
});

test('拒绝零副作用：假欠款、假档位、个人现金不够都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, "wealth372Repay('moon', 10000, true)").reason).toBe('debt');
  expect(J(g, "wealth372Repay('__proto__', 10000, true)").reason).toBe('debt');
  expect(J(g, "wealth372Repay('seed-mortgage', 12345, true)").reason)
    .toBe('amount');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect({}.polluted).toBeUndefined();

  ev(g, 'capState().accounts.founder.bankC = 3000000;'); // 个人账户只剩3万
  const before2 = snap(g);
  const poor = J(g, "wealth372Repay('seed-mortgage', 50000, true)");
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('balance');
  expect(poor.msg).toContain('还差¥20,000');
  expect(poor.msg).toContain('不能动公司的钱');
  expect(poor.msg).toContain('不借新的欠款来还旧的');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before2);
  expect(bankC(g)).toBe(3000000);
  expect(cash(g)).toBe(500000);
  // 够的那档照样能还
  expect(J(g, "wealth372Repay('seed-mortgage', 20000, true)").ok).toBe(true);
  expect(bankC(g)).toBe(1000000);
});

test('欠得比一档少整笔还清：只扣欠的那点，每月那格没了', () => {
  const g = fresh();
  ev(g, `var fl = fdrState(true);
    fl.debts.push({ id: 'credit-1', kind: 'credit', name: '个人消费贷',
      balanceC: 3000000, rateAnnual: 0.18, monthPayC: 200000 });`);
  const bank0 = bankC(g);
  const ask = J(g, "wealth372Repay('credit-1', 50000)");
  expect(ask.needConfirm).toBe(true);
  expect(ask.amountYuan).toBe(30000);
  expect(ask.payoff).toBe(true);
  expect(ask.msg).toContain('这笔就还清了');
  const r = J(g, "wealth372Repay('credit-1', 50000, true)");
  expect(r.ok).toBe(true);
  expect(r.amountYuan).toBe(30000);
  expect(r.balanceAfterYuan).toBe(0);
  expect(bankC(g)).toBe(bank0 - 3000000);
  const v = view(g);
  expect(debtOf(v, 'credit-1')).toBeUndefined();
  expect(v.debtsYuan).toBe(1800000);
  expect(v.netWorthYuan).toBe(4250000); // 添3万消费贷后净资产425万，还清后现金与欠款同少3万
  expect(v.history[0].balanceNowYuan).toBe(0);
  expect(v.history[0].text).toContain('眼下这笔已经不在欠款里了');
  expect(cash(g)).toBe(500000);
});

test('回看对照：近一个月与再往前一个月还过几回共还多少，还时还剩对眼下还剩', () => {
  const g = fresh();
  J(g, "wealth372Repay('seed-mortgage', 50000, true)");
  adv(g, 7);
  J(g, "wealth372Repay('seed-mortgage', 20000, true)");
  let v = view(g);
  expect(v.review.recent).toEqual({ count: 2, totalYuan: 70000 });
  expect(v.review.earlier).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.text).toContain('近一个月提前还过2回，共还¥70,000');
  expect(v.history[1].text)
    .toContain('还时这笔还剩¥1,800,000，还完剩¥1,750,000');
  expect(v.history[1].text).toContain('眼下还剩¥1,730,000');
  expect(ev(g, 'wealth372CardHTML()')).toContain('☰ 回看近一个月提前还款');
  adv(g, 40);
  v = view(g);
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 70000 });
  expect(v.review.text).toContain('近一个月还没提前还过');
  expect(v.history).toHaveLength(2); // 旧记录还在，只是落出近一个月
});

test('账读不到明说暂缺：没创始人账看不了也还不了，零副作用不落键', () => {
  const g = fresh(false, false);
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(false);
  expect(v.cashYuan).toBeNull();
  expect(v.grossYuan).toBeNull();
  expect(v.netWorthYuan).toBeNull();
  expect(v.text).toContain('还没对上');
  expect(v.missing.join('')).toContain('暂缺');
  expect(ev(g, 'wealth372CardHTML()')).toContain('还没对上');
  const r = J(g, "wealth372Repay('seed-mortgage', 10000, true)");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('missing');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('Restore 清洗：假记录挤不掉真记录，假日子堵不了真还款，旧档清残留', () => {
  const g = fresh();
  ev(g, `var fl = fdrState(true);
    fl.debts.push({ id: 'credit-1', kind: 'credit', name: '个人消费贷',
      balanceC: 20000000, rateAnnual: 0.18, monthPayC: 0 });`);
  const r = J(g, "wealth372Repay('seed-mortgage', 50000, true)");
  const saved = J(g, 'GAME.state.cross.wealth372');
  const dirty = JSON.parse(JSON.stringify(saved));
  const fakes = [];
  for (let i = 0; i < 80; i++) {
    fakes.push({ kind: 'repay', debtId: 'moon-' + i, debtName: '假欠款',
      amountYuan: 50000, day: 214,
      docNo: 'GR-20261203-' + String(900 + i),
      balanceBeforeYuan: 300000, balanceAfterYuan: 250000 }); // 认不出欠款
    fakes.push({ kind: 'repay', debtId: 'seed-mortgage', amountYuan: 999999,
      day: 214, docNo: 'GR-20261203-' + String(800 + i),
      balanceBeforeYuan: 999999, balanceAfterYuan: 0 }); // 超一档上限
    fakes.push({ kind: 'repay', debtId: 'seed-mortgage', amountYuan: 50000,
      day: 214, docNo: 'GR-20260101-' + String(700 + i),
      balanceBeforeYuan: 1800000, balanceAfterYuan: 123 }); // 单号日子与余额对不上
    fakes.push({ kind: 'hack', debtId: 'credit-1', amountYuan: 50000,
      day: 214, docNo: 'GR-20261203-' + String(600 + i),
      balanceBeforeYuan: 200000, balanceAfterYuan: 150000 });
  }
  dirty.entries = fakes.concat(dirty.entries, dirty.entries);
  dirty.debts = { 'credit-1': { debtId: 'credit-1',
    lastRepayDay: 214, repayCount: 999 } };
  dirty.extra = { hack: 1 };
  ev(g, `wealth372Restore(${JSON.stringify(dirty)})`);
  const st = J(g, 'GAME.state.cross.wealth372');
  expect(st.entries).toHaveLength(1); // 真记录留下了，假的全清走
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].verified).toBe(true);
  expect(st.seq).toBe(1);
  expect(st.debts['credit-1']).toBeUndefined(); // 单独塞的假日子不算数
  expect(st.extra).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  // 消费贷没被假日子堵住，照样能还
  expect(J(g, "wealth372Repay('credit-1', 10000, true)").ok).toBe(true);
  // 旧档传 undefined 清残留
  ev(g, 'wealth372Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).history).toEqual([]);
  expect(view(g).review.recent.count).toBe(0);
});

test('文案只写游戏世界的事：卡片与答复无实现说法，按钮带字带形够大', () => {
  const g = fresh();
  const msgs = [ev(g, 'wealth372CardHTML()')];
  msgs.push(J(g, "wealth372Repay('seed-mortgage', 50000)").msg);
  msgs.push(J(g, "wealth372Repay('seed-mortgage', 50000, true)").msg);
  msgs.push(J(g, "wealth372Repay('seed-mortgage', 50000, true)").msg);
  msgs.push(J(g, "wealth372Repay('moon', 10000, true)").msg);
  msgs.push(ev(g, 'wealth372CardHTML()'));
  adv(g, 8);
  msgs.push(JSON.stringify(view(g)));
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '模块', '系统', '功能清单', '台账',
    '第' + '天', '冷却', '架构', '口径', '市值'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const html = ev(g, 'wealth372CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('backdrop-filter:blur(10px)'); // 深玻璃面板
  expect(html).toContain('¥ 提前还自住房房贷 · ¥50,000');
  expect(html).toContain('☰ 回看近一个月提前还款');
});

test('按钮绑定与挂载：Bind 先问再确认还得成，Mount 摆得上且只看不动账', () => {
  const g = fresh();
  const bank0 = bankC(g);
  ev(g, `var __handlers = [];
    var __root = { querySelectorAll: function () {
      return [{ getAttribute: function () {
          return 'repay-ask:seed-mortgage:10000'; },
        addEventListener: function (evName, fn) { __handlers.push(fn); } }];
    } };
    var __redraws = 0;
    wealth372Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers[0]();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(bankC(g)).toBe(bank0); // 先问一句，钱没动
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'wealth372CardHTML()')).toContain('就这样还');
  ev(g, `__handlers = [];
    __root = { querySelectorAll: function () {
      return [{ getAttribute: function () {
          return 'repay-yes:seed-mortgage:10000'; },
        addEventListener: function (evName, fn) { __handlers.push(fn); } }];
    } };
    wealth372Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers[0]();');
  expect(bankC(g)).toBe(bank0 - 1000000);
  expect(view(g).history[0].amountYuan).toBe(10000);
  expect(cash(g)).toBe(500000);
  // 统一动作入口
  expect(J(g, "wealth372Act('repay', { debtId: 'seed-mortgage', yuan: 10000 })")
    .reason).toBe('repayCooldown');
  expect(J(g, "wealth372Act('moon')").ok).toBe(false);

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
    var __mounted = wealth372Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('个人钱往哪放');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('wealth372Box');
  expect(ev(g2, '__box.innerHTML')).toContain('wealth372-card');
  expect(hasKey(g2)).toBe(false);
  expect(snap(g2)).toEqual(before);
});
