/* twin v3.34 B组 · 优惠券中心定向发券（coupon-ops.js）：
 * 五类客人选一或全客群无差别发，满50减10档位，发放费真扣；
 * 定向价格敏感/低频增量实在，忠诚/高频/全客群蚕食白让利摆
 * 明；来客只经营销活动账差额合并（券排活动之后、至多多 1.2
 * 个百分点、与团购/临期不双计）；同时在发至多三批、同一类
 * 客人七天冷却；到期复盘亏了明说；拒绝零副作用、坏档清洗、
 * 只看不落键、文案只写游戏世界的事。 */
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
function fresh(cashAmt = 2000000, withCoupon = true) {
  const g = createGame();
  load(g, 'marketing-ledger-ops.js'); // 活动账先拼入，来客差额合并走它
  if (withCoupon) load(g, 'coupon-ops.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·天河城店', city: '广州', zone: '天河', kind: '粤菜', seats: 80, revenue: 8000, status: '营业中' },
      { id: 2, name: '行无疆·陆家嘴店', city: '上海', zone: '陆家嘴', kind: '西餐', seats: 60, revenue: 9000, status: '营业中' },
      { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '福田中心', kind: '粤菜', seats: 60, revenue: 0, status: '停业' },
    ];`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  ledger: (GAME.state.cross && GAME.state.cross.mktledger330) || null,
  coupon: (GAME.state.cross && GAME.state.cross.coupon334) || null })`);
const issue = (g, over = {}) => J(g, `couponIssue(${JSON.stringify(Object.assign(
  { audience: 'price', faceC: 1000, thresholdC: 5000, count: 1000, days: 7 }, over))})`);
const quote = (g, over = {}) => J(g, `couponQuote(${JSON.stringify(Object.assign(
  { audience: 'price', faceC: 1000, thresholdC: 5000, count: 1000, days: 7 }, over))})`);

test('开局零变化：只看不落键、没发券来客恒零、卡面摆清定向与无差别', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'couponView()');
  expect(v.engaged).toBe(false);
  expect(v.active).toEqual([]);
  expect(v.trafficClaim).toBe(0);
  expect(ev(g, 'couponTrafficClaim(1)')).toBe(0);
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
  expect(J(g, 'couponTick()')).toEqual({ expired: 0 });
  expect(J(g, 'couponReview()').reviews).toEqual([]);
  const html = ev(g, 'couponCardHTML()');
  expect(html).toContain('优惠券中心');
  expect(html).toContain('全客群无差别发券看着热闹，增量最差');
  expect(html).toContain('白让利');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.coupon334')).toBeUndefined();
  expect(ev(g, 'GAME.state.cross.mktledger330')).toBeUndefined();
});

test('定向 vs 无差别：同张满50减10，价格敏感/低频增量实在，全客群最差且净增量为负', () => {
  const g = fresh();
  const price = quote(g).estimate;
  const infrequent = quote(g, { audience: 'infrequent' }).estimate;
  const all = quote(g, { audience: 'all' }).estimate;
  const loyal = quote(g, { audience: 'loyal' }).estimate;
  const frequent = quote(g, { audience: 'frequent' }).estimate;
  const affluent = quote(g, { audience: 'affluent' }).estimate;
  // 定向人群增量单占比高、到期约挣钱
  expect(price.freshShare).toBeGreaterThan(0.7);
  expect(infrequent.freshShare).toBeGreaterThan(price.freshShare);
  expect(price.net).toBeGreaterThan(0);
  expect(infrequent.net).toBeGreaterThan(0);
  // 无差别发：增量单比定向少、白让利更多、净增量为负
  expect(all.freshOrders).toBeLessThan(price.freshOrders);
  expect(all.cannibalization).toBeGreaterThan(price.cannibalization);
  expect(all.net).toBeLessThan(0);
  expect(all.net).toBeLessThan(price.net);
  // 忠诚/高频核销不低但多为本就会来，蚕食最重
  expect(frequent.redeemed).toBeGreaterThan(price.redeemed);
  expect(frequent.wouldComeOrders).toBeGreaterThan(frequent.freshOrders);
  expect(loyal.wouldComeOrders).toBeGreaterThan(loyal.freshOrders);
  expect(loyal.net).toBeLessThan(0);
  expect(frequent.net).toBeLessThan(loyal.net);
  // 高收入不图便宜：核销最低
  expect(affluent.redeemed).toBe(Math.min(price.redeemed, infrequent.redeemed,
    all.redeemed, loyal.redeemed, frequent.redeemed, affluent.redeemed));
  // 两截正好凑满核销，白让利单独摆明
  for (const e of [price, all, loyal, frequent]) {
    expect(e.freshOrders + e.wouldComeOrders).toBe(e.redeemed);
    expect(e.cannibalization).toBe(e.wouldComeOrders * 10);
    expect(e.net).toBe(e.grossGain - e.discount - e.issueFee - e.fulfillment);
  }
  expect(snap(g).coupon).toBeNull(); // 报价只看不落键
});

test('发券真扣发放费：落批次、日期写年月日、在发进度与每日核销摆明', () => {
  const g = fresh();
  const cash0 = cash(g);
  const q = quote(g);
  expect(q.cost).toBe(400); // 底费 200 + 1000 张 × ¥0.2
  const r = issue(g);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 400);
  expect(r.batch.audience).toBe('price');
  expect(r.msg).toContain('满50减10');
  expect(r.msg).toContain('白让利');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  const v = J(g, 'couponView()');
  expect(v.activeCount).toBe(1);
  expect(v.active[0].status).toBe('在发');
  expect(v.active[0].todayRedeemed).toBeGreaterThan(0);
  expect(v.active[0].todayFresh).toBeGreaterThan(0);
  expect(v.active[0].todayFresh).toBeLessThan(v.active[0].todayRedeemed);
  expect(v.todayDiscount).toBe(v.active[0].todayRedeemed * 10);
  // 累计核销随日子只增不减，到期正好是预计全批数
  const day1 = v.active[0].redeemedSoFar;
  setDay(g, 217);
  const mid = J(g, 'couponView()').active[0];
  expect(mid.redeemedSoFar).toBeGreaterThan(day1);
  setDay(g, 220); // 有效期最后一日（214 起 7 天）
  const last = J(g, 'couponView()').active[0];
  expect(last.redeemedSoFar).toBe(last.redeemedExpected);
  expect(last.freshSoFar).toBe(last.freshExpected);
});

test('来客单一出口：券单独至多多 1.2 个百分点，经活动账差额合并', () => {
  const g = fresh();
  expect(issue(g, { count: 20000 }).ok).toBe(true); // 发得再多也不超
  const claim = ev(g, 'couponTrafficClaim(1)');
  expect(claim).toBeGreaterThan(0);
  expect(claim).toBeLessThanOrEqual(0.012);
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(claim); // 只经营销单一出口
  expect(ev(g, 'mktLedgerTrafficBonus({ id: 2 })')).toBe(claim);
  expect(ev(g, 'couponTrafficClaim(3)')).toBe(0); // 关着门的店恒零
  setDay(g, 221); // 到期后恒零
  expect(ev(g, 'couponTrafficClaim(1)')).toBe(0);
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
});

test('差额不双计：活动在办认活动券不另加，团购在招券补零，临期只补差额', () => {
  const g = fresh();
  // 先立一场促销活动在天河城店办（活动账既有路）
  J(g, 'mktLedgerSetPool(300000)');
  J(g, `mktLedgerAllocateChannel('offline', 120000)`);
  const c = J(g, `mktLedgerCreateCampaign({ name: '周末促销', type: '促销',
    channel: 'offline', budget: 20000, days: 7, storeIds: [1] })`).campaign;
  J(g, `mktLedgerApproveCampaign('${c.id}')`);
  J(g, `mktLedgerScheduleCampaign('${c.id}', {})`);
  ev(g, 'mktLedgerTick()');
  const activityOnly = ev(g, 'mktLedgerTrafficBonus(1)');
  expect(activityOnly).toBe(0.09);
  expect(issue(g).ok).toBe(true);
  expect(ev(g, 'couponTrafficClaim(1)')).toBeGreaterThan(0);
  // 同一批客人认活动，券排活动之后不另加一截
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(activityOnly);
  // 没办活动的店，券照常多招
  expect(ev(g, 'mktLedgerTrafficBonus(2)')).toBe(ev(g, 'couponTrafficClaim(2)'));
  // 归属纯算：券排活动之后、临期之前
  const resolved = J(g, `mktLedgerResolveClaims([
    { source: '优惠券', bonus: 0.012 }, { source: '促销', bonus: 0.09 },
    { source: '临期特价', bonus: 0.02 }, { source: '团购', bonus: 0.05 }])`);
  expect(resolved.winner).toBe('团购');
  expect(resolved.total).toBe(0.05);
  expect(resolved.recognized.find(x => x.source === '优惠券').recognized).toBe(0);

  // 团购已经在招：券认领排在团购之后，差额补零不双计
  const g2 = fresh();
  ev(g2, 'groupbuyTrafficBonus = function () { return 0.05; };');
  expect(issue(g2).ok).toBe(true);
  expect(ev(g2, 'mktLedgerTrafficBonus(1)')).toBe(0);
  // 临期特价已经在招得比券多：认券后把多算的那截扣回来（可为负）
  const g3 = fresh();
  ev(g3, 'expiryOpsTrafficBonus = function () { return 0.02; };');
  expect(issue(g3).ok).toBe(true);
  const claim3 = ev(g3, 'couponTrafficClaim(1)');
  expect(ev(g3, 'mktLedgerTrafficBonus(1)')).toBe(Math.round((claim3 - 0.02) * 10000) / 10000);
  expect(ev(g3, 'mktLedgerTrafficBonus(1)')).toBeLessThan(0);
});

test('优惠券不在场时活动账逐位不变：没活动恒零、有活动照旧认活动', () => {
  const g = fresh(2000000, false); // 只拼活动账，不拼优惠券
  expect(ev(g, 'typeof couponTrafficClaim')).toBe('undefined');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
  J(g, 'mktLedgerSetPool(300000)');
  J(g, `mktLedgerAllocateChannel('offline', 120000)`);
  const c = J(g, `mktLedgerCreateCampaign({ name: '周末促销', type: '促销',
    channel: 'offline', budget: 20000, days: 7, storeIds: [1] })`).campaign;
  J(g, `mktLedgerApproveCampaign('${c.id}')`);
  J(g, `mktLedgerScheduleCampaign('${c.id}', {})`);
  ev(g, 'mktLedgerTick()');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0.09);
  ev(g, 'groupbuyTrafficBonus = function () { return 0.05; };');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0); // 团购认下，差额 0.05-0.05
});

test('批次上限与冷却：同时在发至多三批，同一类客人七天内只发一批', () => {
  const g = fresh();
  expect(issue(g, { audience: 'price' }).ok).toBe(true);
  const again = issue(g, { audience: 'price' });
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(again.msg).toContain('七天内只发一批');
  expect(issue(g, { audience: 'infrequent' }).ok).toBe(true);
  expect(issue(g, { audience: 'loyal' }).ok).toBe(true);
  const before = snap(g);
  const fourth = issue(g, { audience: 'frequent' });
  expect(fourth.ok).toBe(false);
  expect(fourth.reason).toBe('full');
  expect(snap(g)).toEqual(before); // 拒绝零副作用
  // 七天后冷却过了，但三批还在发（有效期 7 天已到期则可发）
  setDay(g, 221);
  expect(J(g, 'couponView()').activeCount).toBe(0);
  expect(issue(g, { audience: 'price' }).ok).toBe(true);
});

test('拒绝零副作用：人群/档位/张数/天数/现金不对都不动钱不落键', () => {
  const g = fresh();
  const before = snap(g);
  for (const over of [
    { audience: 'vip' }, { audience: '__proto__' },
    { faceC: 6000, thresholdC: 5000 }, { faceC: 3000, thresholdC: 5000 },
    { faceC: 0 }, { thresholdC: 0 }, { count: 10 }, { count: 99999 },
    { count: 'abc' }, { days: 1 }, { days: 90 },
  ]) {
    expect(issue(g, over).ok).toBe(false);
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.coupon334')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();

  const poor = fresh(100);
  const poorBefore = snap(poor);
  const r = issue(poor);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.coupon334')).toBeUndefined();
});

test('到期复盘：定向挣钱、全客群与忠诚亏了明说白让利，回报率摆明', () => {
  const g = fresh();
  const good = issue(g, { audience: 'price' }).batch;
  const bad = issue(g, { audience: 'loyal' }).batch;
  const running = J(g, `couponReview('${good.id}')`);
  expect(running.ok).toBe(false); // 还没到期不复盘
  expect(running.msg).toContain('到期');
  setDay(g, 221);
  expect(J(g, 'couponTick()')).toEqual({ expired: 2 });
  expect(J(g, 'couponTick()')).toEqual({ expired: 0 }); // 不重复记
  const rGood = J(g, `couponReview('${good.id}')`);
  expect(rGood.ok).toBe(true);
  expect(rGood.review.net).toBeGreaterThan(0);
  expect(rGood.review.roi).toBeGreaterThan(0);
  expect(rGood.msg).toContain('回报率');
  expect(rGood.review.net).toBe(rGood.review.grossGain - rGood.review.discount
    - rGood.review.issueFee - rGood.review.fulfillment);
  expect(rGood.review.issueFee).toBe(400); // 按真扣的发放费算
  const rBad = J(g, `couponReview('${bad.id}')`);
  expect(rBad.review.net).toBeLessThan(0);
  expect(rBad.review.roi).toBeLessThan(0);
  expect(rBad.msg).toContain('亏了');
  expect(rBad.msg).toContain('品牌忠诚客人本来就会来');
  expect(rBad.msg).toContain('白让利');
  expect(rBad.review.basisTxt).toContain('按平日估');
  const all = J(g, 'couponReview()');
  expect(all.reviews.length).toBe(2);
  expect(all.netTotal).toBe(rGood.review.net + rBad.review.net);
  const html = ev(g, 'couponCardHTML()');
  expect(html).toContain('已到期复盘');
  expect(html).toContain('白让利');
});

test('坏档清洗与旧档兼容：原型键/天文数/假人群/未来批次都收回界内', () => {
  const g = fresh();
  ev(g, `couponRestore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},' +
    '"batches":[' +
    '{"id":"cpn7","audience":"price","faceC":1e9,"thresholdC":5000,"count":1e9,"days":999,"issuedDay":214,"issueFee":1e9},' +
    '{"id":"cpn8","audience":"vip","faceC":1000,"thresholdC":5000,"count":1000,"days":7,"issuedDay":214},' +
    '{"id":"__proto__","audience":"price","faceC":1000,"thresholdC":5000,"count":1000,"days":7,"issuedDay":214},' +
    '{"id":"cpn9","audience":"price","faceC":1000,"thresholdC":5000,"count":1000,"days":7,"issuedDay":9999},' +
    '{"id":"cpn7","audience":"loyal","faceC":1000,"thresholdC":5000,"count":1000,"days":7,"issuedDay":214}],' +
    '"stats":{"issued":1e9,"coupons":1e12,"spent":1e12},"log":"坏","evil":1}'));`);
  const st = J(g, 'GAME.state.cross.coupon334');
  expect(st.batches.length).toBe(1); // 假人群/原型键/未来批次/重号都清掉
  expect(st.batches[0].faceC).toBeLessThan(st.batches[0].thresholdC);
  expect(st.batches[0].count).toBeLessThanOrEqual(20000);
  expect(st.batches[0].days).toBeLessThanOrEqual(30);
  expect(st.batches[0].endDay).toBe(st.batches[0].startDay + st.batches[0].days - 1);
  expect(st.evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'couponTrafficClaim(1)')).toBeLessThanOrEqual(0.012); // 好处钳回上限
  ev(g, 'couponRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.coupon334')).toBeUndefined();
  expect(ev(g, 'couponCardHTML()')).toContain('优惠券中心');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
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

test('卡面真办事：改人群预览摆清白让利，点发券按钮真扣发放费', () => {
  const g = fresh();
  const html = ev(g, 'couponCardHTML()');
  expect(html).toContain('data-cpn-field="audience"');
  expect(html).toContain('data-cpn-field="tier"');
  expect(html).toContain('data-cpn-field="count"');
  expect(html).toContain('data-cpn-preview="1"');
  expect(html).toContain('data-cpn-issue="1"');
  expect(html).toContain('预计核销约');
  const audience = fakeEl({ 'data-cpn-field': 'audience' }, 'all');
  const tier = fakeEl({ 'data-cpn-field': 'tier' }, '5000|1000');
  const count = fakeEl({ 'data-cpn-field': 'count' }, '1000');
  const days = fakeEl({ 'data-cpn-field': 'days' }, '7');
  const preview = fakeEl({ 'data-cpn-preview': '1' });
  const issueBtn = fakeEl({ 'data-cpn-issue': '1' });
  const root = fakeRoot({
    '[data-cpn-field]': [audience, tier, count, days],
    '[data-cpn-preview]': [preview],
    '[data-cpn-issue]': [issueBtn],
  });
  let redraws = 0;
  put(g, 'fakeRoot334', root);
  put(g, 'fakeRedraw334', () => { redraws++; });
  ev(g, 'couponBind(fakeRoot334, fakeRedraw334)');
  audience.fire('change'); // 换成全客群，预览当场摆清白让利与预计亏
  expect(preview.innerHTML).toContain('全客群');
  expect(preview.innerHTML).toContain('白让利约');
  expect(preview.innerHTML).toContain('亏');
  const cash0 = cash(g);
  issueBtn.click();
  expect(cash(g)).toBe(cash0 - 400);
  expect(J(g, 'couponView()').active[0].audience).toBe('all');
  expect(redraws).toBe(1);
  expect(ev(g, 'couponCardHTML()')).toContain('发给全客群客人');
});

test('文案只写游戏世界的事：五类客人齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  issue(g, { audience: 'infrequent' });
  setDay(g, 221);
  const html = ev(g, 'couponCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '漏斗', 'AI', 'ROI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['价格敏感', '品牌忠诚', '高收入', '低频', '高频', '全客群',
    '满50减10', '在发的券', '到期复盘', '白让利', '本来就会来', '回报率']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});
