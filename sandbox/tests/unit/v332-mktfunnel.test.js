/* twin v3.32 B组 · 活动招客四步与定向主攻（mkt-funnel-ops.js）：
 * 每类活动/渠道摆看见→点开→到店→下单四步，按五类客人
 * （价格敏感/品牌忠诚/高收入/低频/高频）摆差异反应，读活动
 * 账真实活动与花费派生、无活动摆常态基线并明说；结算表单与
 * 门店申请/审批按钮上卡面，点按调用活动账既有函数真扣钱；
 * 定向主攻真扣 ¥800 明日起管 14 天，来客增量至多多 0.5 个
 * 百分点、没选恒 0、没活动在办恒 0；拒绝零副作用、坏档
 * 清洗、只看不落键、文案只写游戏世界的事。 */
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
  load(g, 'marketing-ledger-ops.js'); // 活动账先拼入，结算/申请走它的函数
  load(g, 'mkt-funnel-ops.js');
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
  funnel: (GAME.state.cross && GAME.state.cross.mktfunnel332) || null })`);
function funded(g, pool = 300000, offline = 120000) {
  expect(J(g, `mktLedgerSetPool(${pool})`).ok).toBe(true);
  expect(J(g, `mktLedgerAllocateChannel('offline', ${offline})`).ok).toBe(true);
}
function running(g, over = {}) {
  const o = Object.assign({ name: '周末促销', type: '促销', channel: 'offline', budget: 20000, days: 7 }, over);
  const c = J(g, `mktLedgerCreateCampaign(${JSON.stringify(o)})`).campaign;
  expect(J(g, `mktLedgerApproveCampaign('${c.id}')`).ok).toBe(true);
  expect(J(g, `mktLedgerScheduleCampaign('${c.id}', {})`).ok).toBe(true);
  ev(g, 'mktLedgerTick()');
  return c;
}
const segOf = (f, id) => f.segments.find(s => s.id === id);

test('无活动摆常态基线并明说：只看不落键不动账，四步单调递减', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'mktFunnelView()');
  expect(v.baseline).toBe(true);
  expect(v.basisTxt).toContain('常态');
  expect(v.basisTxt).toContain('不是活动招来的');
  expect(v.spendTotal).toBe(0);
  expect(v.pendingSettle).toEqual([]);
  const counts = v.overall.stages.map(s => s.count);
  expect(v.overall.stages.map(s => s.name)).toEqual(['看见活动', '点开细看', '走进店里', '下单付款']);
  for (let i = 1; i < 4; i++) expect(counts[i]).toBeLessThan(counts[i - 1]);
  expect(counts[3]).toBeGreaterThan(0);
  const html = ev(g, 'mktFunnelCardHTML()');
  expect(html).toContain('平日自然客流');
  expect(html).toContain('眼下没有等结算的活动');
  expect(J(g, 'mktFunnelTick()')).toEqual({ focusExpired: 0 });
  expect(ev(g, 'mktFunnelFocusBonus(1)')).toBe(0); // 没选主攻恒 0
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktfunnel332')).toBeUndefined();
  expect(ev(g, 'GAME.state.cross.mktledger330')).toBeUndefined();
});

test('四步纯算：每类客人单调递减，五类相加正好是总数，花费翻倍看见人数翻倍', () => {
  const g = fresh();
  const f = J(g, `mktFunnelCalc({ type: '促销', channel: 'offline', spend: 20000 })`);
  expect(f.segments.map(s => s.id)).toEqual(['price', 'loyal', 'affluent', 'infrequent', 'frequent']);
  for (const s of f.segments) {
    expect(s.seen).toBeGreaterThan(s.clicked);
    expect(s.clicked).toBeGreaterThan(s.visited);
    expect(s.visited).toBeGreaterThan(s.ordered);
    expect(s.freshOrders + s.wouldComeOrders).toBe(s.ordered);
  }
  for (const k of ['seen', 'clicked', 'visited', 'ordered', 'freshOrders']) {
    expect(f.segments.reduce((a, s) => a + s[k], 0)).toBe(f.total[k]);
  }
  const dbl = J(g, `mktFunnelCalc({ type: '促销', channel: 'offline', spend: 40000 })`);
  expect(dbl.total.seen).toBe(f.total.seen * 2);
  expect(dbl.total.ordered).toBeGreaterThan(f.total.ordered);
  // 同样的钱，社交私域被看见的人比线下门店多，线下到店更实在
  const social = J(g, `mktFunnelCalc({ type: '促销', channel: 'social', spend: 20000 })`);
  expect(social.total.seen).toBeGreaterThan(f.total.seen);
  expect(social.total.visitRate).toBeLessThan(f.total.visitRate);
  expect(f.total.costPerFreshOrder).toBeGreaterThan(f.total.costPerOrder);
});

test('五类客人差异方向：同券不同人，促销招价格敏感、高收入看新品联名、高频多是蚕食', () => {
  const g = fresh();
  const promo = J(g, `mktFunnelCalc({ type: '促销', channel: 'offline', spend: 20000 })`);
  // 价格敏感见优惠最动心，忠诚不靠优惠点开最少
  expect(segOf(promo, 'price').clickRate).toBeGreaterThan(segOf(promo, 'loyal').clickRate);
  expect(segOf(promo, 'price').seenToOrder).toBeGreaterThan(segOf(promo, 'loyal').seenToOrder);
  expect(segOf(promo, 'loyal').clickRate).toBe(Math.min(...promo.segments.map(s => s.clickRate)));
  // 高收入不图便宜：促销招不动，联名与广告招得动
  const collab = J(g, `mktFunnelCalc({ type: '联名', channel: 'ad', spend: 20000 })`);
  const adPromo = J(g, `mktFunnelCalc({ type: '促销', channel: 'ad', spend: 20000 })`);
  expect(segOf(collab, 'affluent').seenToOrder).toBeGreaterThan(segOf(adPromo, 'affluent').seenToOrder);
  // 低频被唤醒的下单里多招来的份量最高；高频下单勤但大半本来就会来
  expect(segOf(promo, 'infrequent').freshRatio).toBe(Math.max(...promo.segments.map(s => s.freshRatio)));
  expect(segOf(promo, 'frequent').freshRatio).toBe(Math.min(...promo.segments.map(s => s.freshRatio)));
  expect(segOf(promo, 'frequent').wouldComeOrders).toBeGreaterThan(segOf(promo, 'frequent').freshOrders);
  expect(segOf(promo, 'loyal').wouldComeOrders).toBeGreaterThan(segOf(promo, 'loyal').freshOrders);
  // 会员活动招忠诚与高频比促销对路
  const member = J(g, `mktFunnelCalc({ type: '会员', channel: 'social', spend: 20000 })`);
  const socialPromo = J(g, `mktFunnelCalc({ type: '促销', channel: 'social', spend: 20000 })`);
  expect(segOf(member, 'loyal').clickRate).toBeGreaterThan(segOf(socialPromo, 'loyal').clickRate);
});

test('读活动账真实活动派生：在办按预算摊、结算后按真实花费，按类别渠道归堆', () => {
  const g = fresh();
  funded(g);
  const c = running(g); // 预算 20000 办 7 天，今天第一天
  let v = J(g, 'mktFunnelView()');
  expect(v.baseline).toBe(false);
  expect(v.runningSpend).toBe(Math.round(20000 / 7));
  expect(v.settledSpend).toBe(0);
  expect(v.groups.length).toBe(1);
  expect(v.groups[0].type).toBe('促销');
  expect(v.groups[0].channelName).toBe('线下门店');
  expect(v.pendingSettle.map(x => x.id)).toEqual([c.id]);
  const seenRunning = v.overall.total.seen;
  expect(seenRunning).toBeGreaterThan(0);
  // 结算真实花费 12000 后，四步改按真实花费算
  const r = J(g, `mktFunnelSettleDo('${c.id}', { discount: 6000, fulfillment: 2000, media: 4000,
    grossMarginGain: 30000, baseline: 12000, cannibalization: 2500 })`);
  expect(r.ok).toBe(true);
  v = J(g, 'mktFunnelView()');
  expect(v.settledSpend).toBe(12000);
  expect(v.runningSpend).toBe(0);
  expect(v.overall.total.seen).toBeGreaterThan(seenRunning);
  expect(v.pendingSettle).toEqual([]);
  expect(v.basisTxt).toContain('真实花费');
});

test('结算上卡真扣钱：卡面有花费输入框与按钮，结算走活动账、结果回显', () => {
  const g = fresh();
  funded(g);
  const c = running(g);
  const html = ev(g, 'mktFunnelCardHTML()');
  expect(html).toContain('待结算的活动');
  expect(html).toContain('周末促销');
  expect(html).toContain(`data-mf-in="${c.id}|discount"`);
  expect(html).toContain(`data-mf-in="${c.id}|media"`);
  expect(html).toContain(`data-mf-settle="${c.id}"`);
  expect(html).toContain('按真实花费结算');
  const cash0 = cash(g);
  const r = J(g, `mktFunnelSettleDo('${c.id}', { discount: '6000', fulfillment: 2000, media: 4000,
    grossMarginGain: 30000, baseline: 12000, cannibalization: 2500 })`);
  expect(r.ok).toBe(true);
  expect(r.attribution.totalCost).toBe(12000);
  expect(cash(g)).toBe(cash0 - 12000); // 经活动账现金一处真扣
  expect(J(g, 'mktLedgerView()').campaigns[0].status).toBe('结算');
  const after = ev(g, 'mktFunnelCardHTML()');
  expect(after).toContain('结算完了'); // 结果回显到卡面
  expect(after).not.toContain(`data-mf-settle="${c.id}"`);
  // 结算不给本文件落键：账只记在活动账一处
  expect(ev(g, 'GAME.state.cross.mktfunnel332')).toBeUndefined();
});

test('结算拒绝零副作用：超预算/花费填错/没这场活动都不动钱不动账', () => {
  const g = fresh();
  funded(g);
  const c = running(g);
  const before = snap(g);
  const over = J(g, `mktFunnelSettleDo('${c.id}', { discount: 15000, media: 10000 })`);
  expect(over.ok).toBe(false);
  expect(over.reason).toBe('budget');
  expect(J(g, `mktFunnelSettleDo('${c.id}', { media: -5 })`).ok).toBe(false);
  expect(J(g, `mktFunnelSettleDo('${c.id}', { media: 'abc' })`).ok).toBe(false);
  expect(J(g, `mktFunnelSettleDo('nope', { media: 100 })`).ok).toBe(false);
  expect(J(g, `mktFunnelSettleDo('__proto__', { media: 100 })`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

test('门店申请上卡：递申请、批准圈住渠道桶、驳回不占桶，拒绝零副作用', () => {
  const g = fresh();
  funded(g, 300000, 50000);
  let html = ev(g, 'mktFunnelCardHTML()');
  expect(html).toContain('门店申请本地活动额度');
  expect(html).toContain('data-mf-req-submit="1"');
  expect(html).toContain('data-mf-req-field="amount"');
  const r1 = J(g, `mktFunnelStoreRequestDo({ storeId: 1, channel: 'offline', amount: 30000, reason: '商圈周年庆' })`);
  expect(r1.ok).toBe(true);
  expect(r1.request.status).toBe('待审批');
  html = ev(g, 'mktFunnelCardHTML()');
  expect(html).toContain(`data-mf-req-approve="${r1.request.id}"`);
  expect(html).toContain(`data-mf-req-reject="${r1.request.id}"`);
  expect(html).toContain('商圈周年庆');
  expect(J(g, `mktFunnelDecideRequestDo('${r1.request.id}', true)`).ok).toBe(true);
  const ch = J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline');
  expect(ch.grantHeld).toBe(30000);
  expect(ch.free).toBe(20000);
  // 再申请一笔超桶：批不下零副作用，驳回后不占桶
  const r2 = J(g, `mktFunnelStoreRequestDo({ storeId: 2, channel: 'offline', amount: 25000 })`);
  const before = snap(g);
  expect(J(g, `mktFunnelDecideRequestDo('${r2.request.id}', true)`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(J(g, `mktFunnelDecideRequestDo('${r2.request.id}', false)`).ok).toBe(true);
  expect(J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline').free).toBe(20000);
  // 坏申请拒绝不落新账
  const before2 = snap(g);
  expect(J(g, `mktFunnelStoreRequestDo({ storeId: 99, channel: 'offline', amount: 5000 })`).ok).toBe(false);
  expect(J(g, `mktFunnelStoreRequestDo({ storeId: 1, channel: 'tv', amount: 5000 })`).ok).toBe(false);
  expect(J(g, `mktFunnelDecideRequestDo('__proto__', true)`).ok).toBe(false);
  expect(snap(g)).toEqual(before2);
});

test('定向主攻真扣 ¥800 明日起管 14 天：有活动在办才多招客，至多多 0.5 个百分点', () => {
  const g = fresh();
  funded(g);
  const c = running(g, { storeIds: [1] }); // 促销活动只在天河城店办
  const cash0 = cash(g);
  const q = J(g, `mktFunnelFocusQuote('price')`);
  expect(q.cost).toBe(800);
  expect(q.days).toBe(14);
  expect(snap(g).funnel).toBeNull(); // 报价只看不落键
  const r = J(g, `mktFunnelFocusPick('price')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 800);
  expect(r.msg).toContain('主攻价格敏感客人');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'mktFunnelFocusBonus(1)')).toBe(0); // 明天才起，今天不动
  setDay(g, 215);
  const bonus = ev(g, 'mktFunnelFocusBonus(1)');
  expect(bonus).toBeGreaterThan(0);
  expect(bonus).toBeLessThanOrEqual(0.005);
  expect(bonus).toBe(0.005); // 促销正对价格敏感客人的胃口，吃满上限
  expect(ev(g, 'mktFunnelFocusBonus({ id: 1 })')).toBe(bonus);
  expect(ev(g, 'mktFunnelFocusBonus(2)')).toBe(0); // 没办活动的店恒 0
  expect(ev(g, 'mktFunnelFocusBonus(3)')).toBe(0); // 关着门的店恒 0
  // 活动办完结算后，主攻还在管期内也不凭空招客
  expect(J(g, `mktFunnelSettleDo('${c.id}', { media: 1000 })`).ok).toBe(true);
  expect(ev(g, 'mktFunnelFocusBonus(1)')).toBe(0);
  // 到期后恒 0，日界提醒一次不重复
  setDay(g, 229); // 管 215–228
  expect(ev(g, 'mktFunnelFocusBonus(1)')).toBe(0);
  expect(J(g, 'mktFunnelTick()')).toEqual({ focusExpired: 1 });
  expect(J(g, 'mktFunnelTick()')).toEqual({ focusExpired: 0 });
  expect(ev(g, 'mktFunnelCardHTML()')).toContain('定向投放到期了');
});

test('主攻不对胃口也只多一点：忠诚主攻撞上促销活动，增量低于上限', () => {
  const g = fresh();
  funded(g);
  running(g, { storeIds: [1] });
  expect(J(g, `mktFunnelFocusPick('loyal')`).ok).toBe(true);
  setDay(g, 215);
  const bonus = ev(g, 'mktFunnelFocusBonus(1)');
  expect(bonus).toBeGreaterThan(0);
  expect(bonus).toBeLessThan(0.005);
});

test('主攻拒绝零副作用：不认识的类别/管期内换/现金不够都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `mktFunnelFocusPick('vip')`).ok).toBe(false);
  expect(J(g, `mktFunnelFocusPick('__proto__')`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktfunnel332')).toBeUndefined();

  expect(J(g, `mktFunnelFocusPick('price')`).ok).toBe(true);
  const after = snap(g);
  const again = J(g, `mktFunnelFocusPick('loyal')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('管期内不换');
  expect(snap(g)).toEqual(after);

  const poor = fresh(100);
  const poorBefore = snap(poor);
  const r = J(poor, `mktFunnelFocusPick('price')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.mktfunnel332')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/假类别/管到天荒地老都收回界内', () => {
  const g = fresh();
  funded(g);
  running(g, { storeIds: [1] });
  ev(g, `mktFunnelRestore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},' +
    '"focus":{"segment":"price","pickedDay":214,"startDay":1,"untilDay":99999,"cost":1e9,"bonus":0.5},' +
    '"stats":{"picks":1e9,"spent":1e12},"log":"坏","evil":1}'));`);
  const st = J(g, 'GAME.state.cross.mktfunnel332');
  expect(st.focus.startDay).toBe(215); // 明日起写死，不随坏档挪
  expect(st.focus.untilDay).toBe(228); // 管 14 天写死，不随坏档拉长
  expect(st.focus.cost).toBe(100000);
  expect(st.evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  setDay(g, 215);
  expect(ev(g, 'mktFunnelFocusBonus(1)')).toBeLessThanOrEqual(0.005); // 好处钳回上限
  // 假类别直接清掉
  ev(g, `mktFunnelRestore({ focus: { segment: 'vip', pickedDay: 214 } });`);
  expect(J(g, 'GAME.state.cross.mktfunnel332').focus).toBeNull();
  expect(ev(g, 'mktFunnelFocusBonus(1)')).toBe(0);
  ev(g, 'mktFunnelRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.mktfunnel332')).toBeUndefined();
  expect(ev(g, 'mktFunnelCardHTML()')).toContain('活动招客');
});

/* 假卡面：按钮与输入框按选择器摆好，点按走真正的绑定逻辑 */
function fakeEl(attrs, value) {
  return {
    attrs, value: value == null ? '' : value, listeners: {},
    getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
    addEventListener(evName, fn) { this.listeners[evName] = fn; },
    click() { if (this.listeners.click) this.listeners.click(); },
  };
}
function fakeRoot(map) {
  return { querySelectorAll(sel) { return map[sel] || []; } };
}

test('卡面按钮真办事：点结算按钮调活动账扣钱，点批准按钮圈住额度，点主攻按钮真扣费', () => {
  const g = fresh();
  funded(g, 300000, 50000);
  const c = running(g);
  const req = J(g, `mktFunnelStoreRequestDo({ storeId: 1, channel: 'offline', amount: 10000 })`).request;
  const settleBtn = fakeEl({ 'data-mf-settle': c.id });
  const approveBtn = fakeEl({ 'data-mf-req-approve': req.id });
  const focusBtn = fakeEl({ 'data-mf-focus': 'infrequent' });
  const inputs = [
    fakeEl({ 'data-mf-in': `${c.id}|discount` }, '3000'),
    fakeEl({ 'data-mf-in': `${c.id}|fulfillment` }, '1000'),
    fakeEl({ 'data-mf-in': `${c.id}|media` }, '2000'),
    fakeEl({ 'data-mf-in': `${c.id}|grossMarginGain` }, '9000'),
    fakeEl({ 'data-mf-in': `${c.id}|baseline` }, '4000'),
    fakeEl({ 'data-mf-in': `${c.id}|cannibalization` }, '800'),
  ];
  const root = fakeRoot({
    '[data-mf-settle]': [settleBtn],
    '[data-mf-in]': inputs,
    '[data-mf-req-approve]': [approveBtn],
    '[data-mf-focus]': [focusBtn],
  });
  let redraws = 0;
  put(g, 'fakeRoot332', root);
  put(g, 'fakeRedraw332', () => { redraws++; });
  ev(g, 'mktFunnelBind(fakeRoot332, fakeRedraw332)');
  const cash0 = cash(g);
  settleBtn.click();
  expect(cash(g)).toBe(cash0 - 6000); // 让利 3000 + 履约 1000 + 投放 2000
  expect(J(g, 'mktLedgerView()').campaigns[0].status).toBe('结算');
  approveBtn.click();
  expect(J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline').grantHeld).toBe(10000);
  focusBtn.click();
  expect(cash(g)).toBe(cash0 - 6000 - 800);
  expect(J(g, 'mktFunnelView()').focus.segment).toBe('infrequent');
  expect(redraws).toBe(3);
  expect(ev(g, 'mktFunnelCardHTML()')).toContain('主攻低频客人');
});

test('文案只写游戏世界的事：四步与五类客人齐全、按钮够大、日期写年月日', () => {
  const g = fresh();
  funded(g);
  running(g);
  J(g, `mktFunnelStoreRequestDo({ storeId: 1, channel: 'offline', amount: 10000, reason: '商圈周年庆' })`);
  const html = ev(g, 'mktFunnelCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '漏斗', 'AI', 'ROI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['看见活动', '点开细看', '走进店里', '下单付款',
    '价格敏感', '品牌忠诚', '高收入', '低频', '高频',
    '待结算的活动', '门店申请额度', '下一场活动主攻哪类客人', '本来就会来']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  // 选了主攻后卡面回执也只说游戏世界的事
  J(g, `mktFunnelFocusPick('affluent')`);
  const after = ev(g, 'mktFunnelCardHTML()');
  expect(after).toContain('主攻高收入客人');
  expect(after).not.toMatch(/第\d+天/);
  for (const bad of ['引擎', '模型', '系数', '封顶']) expect(after).not.toContain(bad);
});
