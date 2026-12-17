/* twin v3.36 B组 · 会员经营深化（member-deep-ops.js）：
 * 等级/储值/积分/沉睡只读既有会员账摆结构，读不到明说暂缺不
 * 编；老板亲手办会员日或沉睡召回，真扣钱、管若干天、冷却、拒
 * 绝零副作用；来客只交一笔「会员」认领（至多多 1.5 个百分点）
 * 给营销活动账差额合并，与活动/团购/临期/优惠券不双计，没办
 * 恒零开局零变化；复盘增量扣让利与成本算回报，亏了明说。 */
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
const MEMBER_BOOK = `GAME.state.member = {
  total: 124380,
  byTier: { normal: 77200, silver: 29850, gold: 13680, black: 3650 },
  stored: { balance: 3860000 },
  points: { issued: 5000000, redeemed: 3200000, expired: 300000, liabilityYuan: 15000 },
  concession: { monthYuan: 42000 },
  sleep: [
    { tier: 'normal', count: 8000, lost: 3000, sleepDays: 135 },
    { tier: 'silver', count: 2000, lost: 800, sleepDays: 135 },
    { tier: 'gold', count: 700, lost: 250, sleepDays: 135 },
    { tier: 'black', count: 150, lost: 50, sleepDays: 135 },
  ],
  deep: { memberDay: { enabled: false, dayOfMonth: 18 }, winback: { campaigns: [] } },
};`;
function fresh(cashAmt = 2000000, withBook = true) {
  const g = createGame();
  load(g, 'marketing-ledger-ops.js'); // 活动账先拼入，来客差额合并走它
  load(g, 'coupon-ops.js');
  load(g, 'member-deep-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·天河城店', city: '广州', status: '营业中' },
      { id: 2, name: '行无疆·陆家嘴店', city: '上海', status: '营业中' },
      { id: 3, name: '行无疆·深圳1店', city: '深圳', status: '停业' },
    ];`);
  if (withBook) ev(g, MEMBER_BOOK);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  member: GAME.state.member || null,
  ledger: (GAME.state.cross && GAME.state.cross.mktledger330) || null,
  coupon: (GAME.state.cross && GAME.state.cross.coupon334) || null,
  deep: (GAME.state.cross && GAME.state.cross.memberdeep336) || null })`);
const quote = (g, over = {}) => J(g, `memberDeep336Quote(${JSON.stringify(Object.assign(
  { kind: 'memberday', days: 3, discount: 0.05 }, over))})`);
const run = (g, over = {}) => J(g, `memberDeep336Run(${JSON.stringify(Object.assign(
  { kind: 'memberday', days: 3, discount: 0.05 }, over))})`);
const recallQuote = (g, over = {}) => quote(g, Object.assign(
  { kind: 'recall', days: 14, budget: 15000, channel: 'sms' }, over));
const recallRun = (g, over = {}) => run(g, Object.assign(
  { kind: 'recall', days: 14, budget: 15000, channel: 'sms' }, over));

test('开局零变化：只看不落键、没办来客恒零、会员结构读既有账摆清', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'memberDeep336View()');
  expect(v.engaged).toBe(false);
  expect(v.active).toEqual([]);
  expect(v.trafficClaim).toBe(0);
  expect(ev(g, 'memberDeep336TrafficClaim(1)')).toBe(0);
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
  expect(J(g, 'memberDeep336Tick()')).toEqual({ expired: 0 });
  expect(J(g, 'memberDeep336Review()').reviews).toEqual([]);
  // 等级/储值/积分/沉睡都读既有会员账现数
  expect(v.book.total).toBe(124380);
  expect(v.book.tierTotal).toBe(124380);
  expect(v.book.tiers.map(t => t.count)).toEqual([77200, 29850, 13680, 3650]);
  expect(v.book.tiers[0].share).toBeCloseTo(0.6207, 4);
  expect(v.book.storedBalance).toBe(3860000);
  expect(v.book.pointsOutstanding).toBe(1500000);
  expect(v.book.pointsLiability).toBe(15000);
  expect(v.book.sleepTotal).toBe(10850);
  expect(v.book.lostTotal).toBe(4100);
  expect(v.book.activeTotal).toBe(109430);
  expect(v.book.missing).toEqual([]);
  const html = ev(g, 'memberDeep336CardHTML()');
  expect(html).toContain('会员经营');
  expect(html).toContain('注册会员');
  expect(html).toContain('黑金会员');
  expect(html).toContain('沉睡');
  expect(snap(g)).toEqual(before); // 只看不动会员账、不落新键
  expect(ev(g, 'GAME.state.cross.memberdeep336')).toBeUndefined();
  expect(ev(g, 'GAME.state.cross.mktledger330')).toBeUndefined();
});

test('会员账读不到明说暂缺不编：没账办不了，半本账只摆读到的', () => {
  const g = fresh(2000000, false);
  ev(g, 'GAME.state.member = null; GAME.state.customers = null;');
  const before = snap(g);
  const v = J(g, 'memberDeep336View()');
  expect(v.book.total).toBeNull();
  expect(v.book.tiers.every(t => t.count === null)).toBe(true);
  expect(v.book.sleepTotal).toBeNull();
  expect(v.book.missing).toContain('等级人数');
  const html = ev(g, 'memberDeep336CardHTML()');
  expect(html).toContain('暂缺');
  expect(html).not.toContain('124,380'); // 不拿种子数冒充
  const q = quote(g);
  expect(q.can).toBe(false);
  expect(q.reason).toBe('memberbook');
  expect(run(g).ok).toBe(false);
  expect(recallRun(g).ok).toBe(false);
  expect(snap(g)).toEqual(before);

  // 顾客账里只有总数与储值：摆这两格，等级/积分/沉睡仍暂缺
  ev(g, `GAME.state.customers = { members: { total: 50000, stored: 900000 } };`);
  const v2 = J(g, 'memberDeep336View()');
  expect(v2.book.total).toBe(50000);
  expect(v2.book.storedBalance).toBe(900000);
  expect(v2.book.tierTotal).toBeNull();
  expect(v2.book.missing).toContain('沉睡会员');
  expect(quote(g).can).toBe(false);
});

test('会员日真扣备货宣传：管三天、日期写年月日、预计增量摆清', () => {
  const g = fresh();
  const cash0 = cash(g);
  const q = quote(g);
  expect(q.can).toBe(true);
  expect(q.cost).toBe(15045); // (6000+300×2 家营业店) × 3^0.75
  expect(q.estimate.people).toBe(536);
  expect(q.estimate.net).toBeGreaterThan(0);
  expect(q.estimate.net).toBe(q.estimate.grossGain - q.estimate.concession
    - q.estimate.upfront - q.estimate.fulfill);
  const r = run(g);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 15045);
  expect(r.campaign.kind).toBe('memberday');
  expect(r.campaign.endDay - r.campaign.startDay).toBe(2);
  expect(r.msg).toContain('会员日办起来了');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  const v = J(g, 'memberDeep336View()');
  expect(v.active.length).toBe(1);
  expect(v.active[0].status).toBe('在办');
  expect(v.active[0].peopleSoFar).toBeGreaterThan(0);
  expect(v.active[0].peopleSoFar).toBeLessThan(v.active[0].people);
  // 拉长又打九折：人多回来一些，账却亏，预览当场摆明
  const g2 = fresh();
  const long = quote(g2, { days: 7, discount: 0.10 }).estimate;
  expect(long.people).toBeGreaterThan(q.estimate.people);
  expect(long.net).toBeLessThan(0);
});

test('沉睡召回真扣招呼与回店券：不超预算不超池，招呼越贵人越多账越难看', () => {
  const g = fresh();
  const sms = recallQuote(g).estimate;
  const call = recallQuote(g, { channel: 'call' }).estimate;
  const host = recallQuote(g, { channel: 'host', budget: 40000 }).estimate;
  expect(sms.targeted).toBe(4000); // 客服量级封顶，不一口吃掉沉睡池
  expect(sms.targeted).toBeLessThanOrEqual(sms.pool);
  expect(sms.upfront).toBeLessThanOrEqual(15000);
  expect(sms.upfront).toBe(sms.touch + sms.couponCost);
  expect(sms.concession).toBe(sms.couponCost);
  expect(call.people).toBeGreaterThan(sms.people);
  expect(host.people).toBeGreaterThan(call.people);
  expect(host.net).toBeLessThan(call.net);
  expect(call.net).toBeLessThan(sms.net);
  expect(sms.net).toBeLessThan(0); // 睡了约 135 天的人，短信找也约亏，预览明说
  const cash0 = cash(g);
  const r = recallRun(g);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - sms.upfront);
  expect(r.campaign.endDay - r.campaign.startDay).toBe(13);
  expect(r.msg).toContain('沉睡召回办起来了');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  // 预算小了找的人也少，真扣不超预算
  const g2 = fresh();
  const small = recallQuote(g2, { budget: 3000 }).estimate;
  expect(small.targeted).toBeLessThan(4000);
  expect(small.upfront).toBeLessThanOrEqual(3000);
});

test('来客单一认领封顶差额：至多多 1.5 个百分点，与活动/团购/临期/优惠券不双计', () => {
  const g = fresh();
  expect(run(g).ok).toBe(true);
  expect(recallRun(g).ok).toBe(true);
  const claim = ev(g, 'memberDeep336TrafficClaim(1)');
  expect(claim).toBeGreaterThan(0);
  expect(claim).toBeLessThanOrEqual(0.015);
  expect(ev(g, 'memberDeep336TrafficClaim(3)')).toBe(0); // 关着门的店恒零
  // 活动账差额合并的归属纯算：会员认领排联名、团购之后，
  // 其它活动、优惠券、临期特价之前，同一批客人只认一处
  const withActivity = J(g, `mktLedgerResolveClaims([
    { source: '会员', bonus: ${claim} }, { source: '促销', bonus: 0.09 },
    { source: '优惠券', bonus: 0.012 }, { source: '临期特价', bonus: 0.02 }])`);
  expect(withActivity.winner).toBe('会员');
  expect(withActivity.total).toBe(claim);
  expect(withActivity.recognized.find(x => x.source === '优惠券').recognized).toBe(0);
  expect(withActivity.recognized.find(x => x.source === '促销').recognized).toBe(0);
  const withGroupbuy = J(g, `mktLedgerResolveClaims([
    { source: '会员', bonus: ${claim} }, { source: '团购', bonus: 0.05 },
    { source: '临期特价', bonus: 0.02 }])`);
  expect(withGroupbuy.winner).toBe('团购');
  expect(withGroupbuy.recognized.find(x => x.source === '会员').recognized).toBe(0);
  // 差额口径：认下的总量减团购/临期已经在招的，只补差额不叠加
  const existingSum = 0.02;
  expect(Math.round((withActivity.total - existingSum) * 10000) / 10000)
    .toBeLessThan(claim);
  // 会员活动在办（同为会员认领、招客更多）时本认领认零
  const withMemberCamp = J(g, `mktLedgerResolveClaims([
    { source: '会员', bonus: ${claim} }, { source: '会员', bonus: 0.07 }])`);
  expect(withMemberCamp.total).toBe(0.07);
  expect(withMemberCamp.recognized[0].recognized).toBe(0);
  // 办完到期恒零
  setDay(g, 228);
  expect(ev(g, 'memberDeep336TrafficClaim(1)')).toBe(0);
});

test('在办与冷却：同类同时只办一期，会员日歇三十天、召回歇二十一天', () => {
  const g = fresh();
  expect(run(g).ok).toBe(true);
  const again = run(g);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('active');
  expect(recallRun(g).ok).toBe(true); // 两件事可同期，认领合算封顶
  const recallAgain = recallRun(g);
  expect(recallAgain.ok).toBe(false);
  expect(recallAgain.reason).toBe('active');
  setDay(g, 217); // 会员日办完，还在三十天歇期里
  const cooling = run(g);
  expect(cooling.ok).toBe(false);
  expect(cooling.reason).toBe('cooldown');
  expect(cooling.msg).toContain('歇 30 天');
  setDay(g, 228); // 召回办完，还在二十一天歇期里
  expect(recallRun(g).reason).toBe('cooldown');
  setDay(g, 244); // v3.37 冷却从办完算：244 日两边都还在歇期
  expect(run(g).reason).toBe('cooldown');
  expect(recallRun(g).reason).toBe('cooldown');
  setDay(g, 247); // 会员日办完歇满三十天
  expect(run(g).ok).toBe(true);
  setDay(g, 249); // 召回办完歇满二十一天
  expect(recallRun(g).ok).toBe(true);
});

test('拒绝零副作用：参数/现金/每月会员日/认真请未结都不动钱不落键', () => {
  const g = fresh();
  const before = snap(g);
  for (const over of [
    { kind: 'vip' }, { kind: '__proto__' }, { days: 0 }, { days: 30 },
    { discount: 0.2 }, { discount: 'abc' },
    { kind: 'recall', days: 3 }, { kind: 'recall', days: 60 },
    { kind: 'recall', days: 14, budget: 10 }, { kind: 'recall', days: 14, budget: 999999 },
    { kind: 'recall', days: 14, channel: 'wechat' },
  ]) {
    expect(run(g, over).ok).toBe(false);
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.memberdeep336')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();

  const poor = fresh(1000);
  const poorBefore = snap(poor);
  expect(run(poor).reason).toBe('cash');
  expect(recallRun(poor).reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);

  const monthly = fresh();
  ev(monthly, 'GAME.state.member.deep.memberDay.enabled = true;');
  const monthlyBefore = snap(monthly);
  const blockedDay = run(monthly);
  expect(blockedDay.ok).toBe(false);
  expect(blockedDay.reason).toBe('monthly');
  expect(blockedDay.msg).toContain('每月固定会员日已经开着');
  expect(snap(monthly)).toEqual(monthlyBefore);
  expect(recallRun(monthly).ok).toBe(true); // 召回不受每月会员日影响

  const winback = fresh();
  ev(winback, `GAME.state.member.deep.winback.campaigns = [{ state: 'open' }];`);
  const winbackBefore = snap(winback);
  const blockedRecall = recallRun(winback);
  expect(blockedRecall.ok).toBe(false);
  expect(blockedRecall.reason).toBe('winback');
  expect(snap(winback)).toEqual(winbackBefore);
  expect(run(winback).ok).toBe(true);
});

test('办完复盘：会员日挣钱摆回报率，召回亏了明说，重复提醒不重复记', () => {
  const g = fresh();
  const day = run(g).campaign;
  const recall = recallRun(g).campaign;
  const running = J(g, `memberDeep336Review('${day.id}')`);
  expect(running.ok).toBe(false); // 还没办完不复盘
  expect(running.msg).toContain('办完');
  setDay(g, 228);
  expect(J(g, 'memberDeep336Tick()')).toEqual({ expired: 2 });
  expect(J(g, 'memberDeep336Tick()')).toEqual({ expired: 0 });
  const rDay = J(g, `memberDeep336Review('${day.id}')`);
  expect(rDay.ok).toBe(true);
  expect(rDay.review.net).toBeGreaterThan(0);
  expect(rDay.review.roi).toBeGreaterThan(0);
  expect(rDay.msg).toContain('回报率');
  expect(rDay.review.net).toBe(rDay.review.grossGain - rDay.review.concession
    - rDay.review.upfront - rDay.review.fulfill);
  expect(rDay.review.upfront).toBe(15045); // 按真扣的备货宣传算
  const rRecall = J(g, `memberDeep336Review('${recall.id}')`);
  expect(rRecall.review.net).toBeLessThan(0);
  expect(rRecall.review.roi).toBeLessThan(0);
  expect(rRecall.msg).toContain('亏了');
  expect(rRecall.msg).toContain('回来的人太少');
  // 回店券让利已含在真扣预提里，复盘只扣一遍，与办前预计对得上
  expect(rRecall.review.net).toBe(rRecall.review.grossGain
    - rRecall.review.upfront - rRecall.review.fulfill);
  expect(rRecall.review.net).toBe(-518);
  expect(rRecall.review.basisTxt).toContain('照会员平日的样子估');
  const all = J(g, 'memberDeep336Review()');
  expect(all.reviews.length).toBe(2);
  expect(all.netTotal).toBe(rDay.review.net + rRecall.review.net);
  const html = ev(g, 'memberDeep336CardHTML()');
  expect(html).toContain('已办完复盘');
  expect(html).toContain('亏了');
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

test('卡面真办事：改选择预览摆清亏赚，点按钮真扣钱办起来', () => {
  const g = fresh();
  const html = ev(g, 'memberDeep336CardHTML()');
  expect(html).toContain('data-md336-field="dayDays"');
  expect(html).toContain('data-md336-field="recallChannel"');
  expect(html).toContain('data-md336-preview="memberday"');
  expect(html).toContain('data-md336-run="recall"');
  expect(html).toContain('预计多回来约');
  const dayDays = fakeEl({ 'data-md336-field': 'dayDays' }, '7');
  const dayDiscount = fakeEl({ 'data-md336-field': 'dayDiscount' }, '0.10');
  const recallBudget = fakeEl({ 'data-md336-field': 'recallBudget' }, '15000');
  const recallChannel = fakeEl({ 'data-md336-field': 'recallChannel' }, 'sms');
  const recallDays = fakeEl({ 'data-md336-field': 'recallDays' }, '14');
  const previewDay = fakeEl({ 'data-md336-preview': 'memberday' });
  const previewRecall = fakeEl({ 'data-md336-preview': 'recall' });
  const runDay = fakeEl({ 'data-md336-run': 'memberday' });
  const runRecall = fakeEl({ 'data-md336-run': 'recall' });
  const root = fakeRoot({
    '[data-md336-field]': [dayDays, dayDiscount, recallBudget, recallChannel, recallDays],
    '[data-md336-preview]': [previewDay, previewRecall],
    '[data-md336-run]': [runDay, runRecall],
  });
  let redraws = 0;
  put(g, 'fakeRoot336', root);
  put(g, 'fakeRedraw336', () => { redraws++; });
  ev(g, 'memberDeep336Bind(fakeRoot336, fakeRedraw336)');
  dayDays.fire('change'); // 拉长到七天打九折，预览当场摆明预计亏
  expect(previewDay.innerHTML).toContain('7 天会员日');
  expect(previewDay.innerHTML).toContain('亏');
  expect(previewRecall.innerHTML).toContain('沉睡会员');
  const cash0 = cash(g);
  runRecall.click();
  expect(cash(g)).toBeLessThan(cash0);
  expect(J(g, 'memberDeep336View()').active[0].kind).toBe('recall');
  expect(redraws).toBe(1);
  expect(ev(g, 'memberDeep336CardHTML()')).toContain('沉睡召回');
});

test('坏档清洗与旧档兼容：原型键/天文数/假种类/未来期都收回界内', () => {
  const g = fresh();
  ev(g, `memberDeep336Restore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},' +
    '"campaigns":[' +
    '{"id":"md336-7","kind":"memberday","days":999,"startDay":214,"discount":0.05,"people":1e9,"gross":1e12,"upfront":1e9,"dailyFresh":1e9},' +
    '{"id":"md336-8","kind":"vip","days":3,"startDay":214},' +
    '{"id":"__proto__","kind":"recall","days":14,"startDay":214,"budget":15000,"channel":"sms"},' +
    '{"id":"md336-9","kind":"recall","days":14,"startDay":9999,"budget":15000,"channel":"sms"},' +
    '{"id":"md336-7","kind":"recall","days":14,"startDay":214,"budget":15000,"channel":"sms"}],' +
    '"stats":{"runs":1e9,"spent":1e12,"people":1e12},"log":"坏","evil":1}'));`);
  const st = J(g, 'GAME.state.cross.memberdeep336');
  expect(st.campaigns.length).toBe(1); // 假种类/原型键/未来期/重号都清掉
  expect(st.campaigns[0].days).toBeLessThanOrEqual(7);
  expect(st.campaigns[0].people).toBeLessThanOrEqual(500000);
  expect(st.campaigns[0].endDay).toBe(st.campaigns[0].startDay + st.campaigns[0].days - 1);
  expect(st.evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'memberDeep336TrafficClaim(1)')).toBeLessThanOrEqual(0.015); // 好处钳回上限
  ev(g, 'memberDeep336Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.memberdeep336')).toBeUndefined();
  expect(ev(g, 'memberDeep336CardHTML()')).toContain('会员经营');
  expect(ev(g, 'memberDeep336TrafficClaim(1)')).toBe(0);
});

test('文案只写游戏世界的事：结构与两件事齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  run(g);
  recallRun(g);
  setDay(g, 228);
  const html = ev(g, 'memberDeep336CardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '漏斗', 'AI', 'ROI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['注册会员', '银卡会员', '金卡会员', '黑金会员', '储值余额',
    '没用掉的积分', '沉睡', '会员日', '沉睡召回', '短信提醒', '店长亲邀',
    '已办完复盘', '回报率', '同一批客人只算一处']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});
