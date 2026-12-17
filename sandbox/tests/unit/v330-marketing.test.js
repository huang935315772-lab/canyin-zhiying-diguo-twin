/* twin v3.30 营销组 · 营销活动账（marketing-ledger-ops.js）：
 * 六类活动统一登记走立项→审批→排期→执行→结算→复盘；预算
 * 三级（集团总池→渠道桶→门店申请）超支拒绝零副作用；同一批
 * 客人只认一场（联名>团购>会员>其它>临期特价）；增量归因扣
 * 自然消费/让利蚕食/履约/投放算 ROI；来客增量只经一处出口、
 * 与团购临期差额补齐不双计、开局恒零；结算真扣钱过大额门；
 * 坏档清洗、只看不落键、文案无实现词。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function fresh() {
  const g = createGame();
  load(g, 'marketing-ledger-ops.js');
  ev(g, `GAME.state.money.cash = 2000000;
    GAME.state.stores.list = [
      { id: 1, name: '天河城店', city: '广州', zone: '天河', kind: '粤菜', seats: 80, revenue: 8000, status: '营业中' },
      { id: 2, name: '陆家嘴店', city: '上海', zone: '陆家嘴', kind: '西餐', seats: 60, revenue: 9000, status: '营业中' },
    ];`);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, '({ cash: GAME.state.money.cash, ledger: GAME.state.cross.mktledger330 || null })');
function funded(g, pool = 300000, offline = 120000) {
  expect(J(g, `mktLedgerSetPool(${pool})`).ok).toBe(true);
  expect(J(g, `mktLedgerAllocateChannel('offline', ${offline})`).ok).toBe(true);
}
function campaign(g, over = {}) {
  const o = Object.assign({ name: '周末促销', type: '促销', channel: 'offline', budget: 20000, days: 7 }, over);
  const r = J(g, `mktLedgerCreateCampaign(${JSON.stringify(o)})`);
  expect(r.ok).toBe(true);
  return r.campaign;
}
function running(g, over = {}) {
  const c = campaign(g, over);
  expect(J(g, `mktLedgerApproveCampaign('${c.id}')`).ok).toBe(true);
  expect(J(g, `mktLedgerScheduleCampaign('${c.id}', {})`).ok).toBe(true);
  ev(g, 'mktLedgerTick()');
  return c;
}

test('开局恒零只看不落键：来客增量/视图/卡片都不落键、不动钱', () => {
  const g = fresh();
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
  expect(ev(g, 'mktLedgerTrafficBonus({ id: 1 })')).toBe(0);
  const v = J(g, 'mktLedgerView()');
  expect(v.engaged).toBe(false);
  expect(v.pool).toBe(0);
  expect(v.campaigns).toEqual([]);
  expect(J(g, 'mktLedgerKpis()').length).toBe(4);
  expect(J(g, 'mktLedgerTick()')).toEqual({ started: 0, ended: 0 });
  const html = ev(g, 'mktLedgerCardHTML()');
  expect(html).toContain('营销活动账');
  expect(html).toContain('还没办过活动');
  expect(ev(g, 'GAME.state.cross.mktledger330')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('预算三级：总池分渠道桶，超池/收桶低于占用都拒绝且零副作用', () => {
  const g = fresh();
  /* 没定总池就分桶：拒绝且不落键 */
  expect(J(g, `mktLedgerAllocateChannel('offline', 100000)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.cross.mktledger330')).toBeUndefined();
  funded(g);
  const before = snap(g);
  expect(J(g, `mktLedgerAllocateChannel('ad', 200000)`).ok).toBe(false); /* 合计超总池 */
  expect(J(g, `mktLedgerSetPool(100000)`).ok).toBe(false); /* 总池小于已分出 */
  expect(J(g, `mktLedgerAllocateChannel('nope', 1000)`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  const v = J(g, 'mktLedgerView()');
  expect(v.pool).toBe(300000);
  expect(v.poolFree).toBe(180000);
  expect(v.channels.find(c => c.channel === 'offline').free).toBe(120000);
});

test('门店申请：批下来圈住渠道桶，桶不够批不下且申请挂着零副作用', () => {
  const g = fresh();
  funded(g, 300000, 50000);
  const r1 = J(g, `mktLedgerStoreRequest({ storeId: 1, channel: 'offline', amount: 30000, reason: '商圈周年庆' })`);
  expect(r1.ok).toBe(true);
  expect(r1.request.status).toBe('待审批');
  /* 申请本身不占桶 */
  expect(J(g, 'mktLedgerView()').channels.find(c => c.channel === 'offline').free).toBe(50000);
  expect(J(g, `mktLedgerDecideStoreRequest('${r1.request.id}')`).ok).toBe(true);
  let ch = J(g, 'mktLedgerView()').channels.find(c => c.channel === 'offline');
  expect(ch.grantHeld).toBe(30000);
  expect(ch.free).toBe(20000);
  /* 再申请一笔超桶：批不下、零副作用、申请仍待审批 */
  const r2 = J(g, `mktLedgerStoreRequest({ storeId: 2, channel: 'offline', amount: 25000 })`);
  const before = snap(g);
  const denied = J(g, `mktLedgerDecideStoreRequest('${r2.request.id}')`);
  expect(denied.ok).toBe(false);
  expect(denied.reason).toBe('budget');
  expect(snap(g)).toEqual(before);
  /* 驳回不占桶；已决定的不能再改 */
  expect(J(g, `mktLedgerDecideStoreRequest('${r2.request.id}', { approve: false })`).ok).toBe(true);
  expect(J(g, `mktLedgerDecideStoreRequest('${r2.request.id}')`).ok).toBe(false);
  ch = J(g, 'mktLedgerView()').channels.find(c => c.channel === 'offline');
  expect(ch.free).toBe(20000);
  /* 没这家店/金额不对的申请拒绝不落新账 */
  expect(J(g, `mktLedgerStoreRequest({ storeId: 99, channel: 'offline', amount: 5000 })`).ok).toBe(false);
  expect(J(g, `mktLedgerStoreRequest({ storeId: 1, channel: 'offline', amount: 10 })`).ok).toBe(false);
});

test('生命周期全程：立项→审批占预算→排期→执行→结算真扣→复盘定性', () => {
  const g = fresh();
  funded(g);
  const c = campaign(g, { name: '会员日大促', type: '会员', budget: 20000 });
  expect(c.status).toBe('立项');
  expect(c.traffic).toBe(0.07); /* 会员按会员日既有口径 */
  /* 立项不占预算、没开办没来客 */
  expect(J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline').free).toBe(120000);
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
  /* 跳步拒绝：没审批不能排期、没开办不能结算复盘 */
  expect(J(g, `mktLedgerScheduleCampaign('${c.id}', {})`).ok).toBe(false);
  expect(J(g, `mktLedgerSettleCampaign('${c.id}', { media: 1000 })`).ok).toBe(false);
  expect(J(g, `mktLedgerReviewCampaign('${c.id}')`).ok).toBe(false);
  expect(J(g, `mktLedgerApproveCampaign('${c.id}')`).ok).toBe(true);
  expect(J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline').reserved).toBe(20000);
  expect(J(g, `mktLedgerApproveCampaign('${c.id}')`).ok).toBe(false); /* 不能重复审批 */
  expect(J(g, `mktLedgerScheduleCampaign('${c.id}', { startDay: 216, days: 5 })`).ok).toBe(true);
  expect(ev(g, 'mktLedgerTrafficBonus(1, 215)')).toBe(0); /* 没到日子 */
  setDay(g, 216);
  expect(J(g, 'mktLedgerTick()').started).toBe(1);
  expect(J(g, 'mktLedgerTick()').started).toBe(0); /* 重复调不重复 */
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0.07);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const settled = J(g, `mktLedgerSettleCampaign('${c.id}', {
    grossMarginGain: 30000, baseline: 12000, discount: 6000,
    cannibalization: 2500, fulfillment: 2000, media: 4000, newCustomers: 300 })`);
  expect(settled.ok).toBe(true);
  expect(settled.attribution.totalCost).toBe(12000);
  expect(settled.attribution.incremental).toBe(6000); /* 30000-12000-12000 */
  expect(settled.attribution.roi).toBe(0.5);
  expect(settled.attribution.cac).toBe(40);
  expect(settled.refund).toBe(8000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 12000); /* 真扣一处 */
  const ch = J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline');
  expect(ch.reserved).toBe(0);
  expect(ch.spent).toBe(12000);
  expect(ch.free).toBe(108000); /* 没花完的退回桶里 */
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0); /* 结算后不再招客 */
  const reviewed = J(g, `mktLedgerReviewCampaign('${c.id}', { note: '会员日值得再办' })`);
  expect(reviewed.ok).toBe(true);
  expect(reviewed.campaign.status).toBe('复盘');
  expect(reviewed.msg).toContain('回报率 50%');
  expect(reviewed.msg).toContain('本就会来的客人享掉');
});

test('六类活动都能登记，类型/渠道/预算/日子不对拒绝且不落键', () => {
  const g = fresh();
  expect(J(g, `mktLedgerCreateCampaign({ type: '抽奖', channel: 'offline', budget: 5000 })`).ok).toBe(false);
  expect(J(g, `mktLedgerCreateCampaign({ type: '促销', channel: 'tv', budget: 5000 })`).ok).toBe(false);
  expect(J(g, `mktLedgerCreateCampaign({ type: '促销', channel: 'offline', budget: 10 })`).ok).toBe(false);
  expect(J(g, `mktLedgerCreateCampaign({ type: '促销', channel: 'offline', budget: 5000, days: 99 })`).ok).toBe(false);
  expect(J(g, `mktLedgerCreateCampaign({ type: '促销', channel: 'offline', budget: 5000, startDay: 100 })`).ok).toBe(false);
  expect(J(g, `mktLedgerCreateCampaign({ type: '促销', channel: 'offline', budget: 5000, storeIds: [99] })`).ok).toBe(false);
  expect(ev(g, 'GAME.state.cross.mktledger330')).toBeUndefined();
  funded(g, 1000000, 500000);
  const types = ['开业', '促销', '会员', '广告', '节日', '联名'];
  const traffics = types.map(t => campaign(g, { type: t, budget: 5000 }).traffic);
  expect(traffics).toEqual([0.10, 0.09, 0.07, 0.08, 0.09, 0.10]);
  expect(J(g, 'mktLedgerView()').campaigns.length).toBe(6);
});

test('审批超支拒绝零副作用：桶不够活动挂在立项，腾出钱再批', () => {
  const g = fresh();
  funded(g, 300000, 30000);
  const a = campaign(g, { name: '大促销', budget: 25000 });
  const b = campaign(g, { name: '小促销', budget: 10000 });
  expect(J(g, `mktLedgerApproveCampaign('${a.id}')`).ok).toBe(true);
  const before = snap(g);
  const denied = J(g, `mktLedgerApproveCampaign('${b.id}')`);
  expect(denied.ok).toBe(false);
  expect(denied.reason).toBe('budget');
  expect(snap(g)).toEqual(before);
  /* 取消已审批的活动退回占用，另一场就能批了 */
  expect(J(g, `mktLedgerCancelCampaign('${a.id}')`).ok).toBe(true);
  expect(J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline').free).toBe(30000);
  expect(J(g, `mktLedgerApproveCampaign('${b.id}')`).ok).toBe(true);
  /* 执行中的活动取消不了 */
  ev(g, `mktLedgerScheduleCampaign('${b.id}', {}); mktLedgerTick();`);
  expect(J(g, `mktLedgerCancelCampaign('${b.id}')`).ok).toBe(false);
});

test('门店额度办活动：占用从额度出不双占桶，超额度审批拒绝', () => {
  const g = fresh();
  funded(g, 300000, 50000);
  const req = J(g, `mktLedgerStoreRequest({ storeId: 1, channel: 'offline', amount: 30000 })`).request;
  expect(J(g, `mktLedgerDecideStoreRequest('${req.id}')`).ok).toBe(true);
  const c = campaign(g, { name: '天河城店庆', budget: 20000, requestId: req.id });
  expect(c.storeIds).toEqual(['1']); /* 自动挂到申请的店 */
  expect(J(g, `mktLedgerApproveCampaign('${c.id}')`).ok).toBe(true);
  const ch = J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline');
  expect(ch.reserved).toBe(20000);
  expect(ch.grantHeld).toBe(10000); /* 额度剩一万还圈着 */
  expect(ch.free).toBe(20000); /* 同一笔钱不占两遍 */
  const big = campaign(g, { name: '超额度活动', budget: 15000, requestId: req.id });
  const before = snap(g);
  expect(J(g, `mktLedgerApproveCampaign('${big.id}')`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  /* 没批的额度/渠道对不上挂不上活动 */
  const pending = J(g, `mktLedgerStoreRequest({ storeId: 2, channel: 'offline', amount: 5000 })`).request;
  expect(J(g, `mktLedgerCreateCampaign({ type: '促销', channel: 'offline', budget: 5000, requestId: '${pending.id}' })`).ok).toBe(false);
  expect(J(g, `mktLedgerCreateCampaign({ type: '广告', channel: 'ad', budget: 5000, requestId: '${req.id}' })`).ok).toBe(false);
});

test('同一批客人只认一场：联名压会员、会员压临期，同级认招客多的', () => {
  const g = fresh();
  funded(g, 1000000, 500000);
  const member = running(g, { name: '会员日', type: '会员', budget: 10000 });
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0.07);
  const collab = running(g, { name: '山茶联名', type: '联名', budget: 30000 });
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0.10); /* 只认联名，不叠加 */
  expect(J(g, 'mktLedgerWinnerOf(1)').id).toBe(collab.id);
  /* 另一家店只参加会员活动时认会员 */
  const storeOnly = running(g, { name: '陆家嘴会员日', type: '会员', budget: 8000, storeIds: [2] });
  expect(ev(g, 'mktLedgerTrafficBonus(2)')).toBe(0.10); /* 全店联名仍在 */
  /* 纯算归属：联名>团购>会员>其它>临期特价 */
  const r = J(g, `mktLedgerResolveClaims([
    { source: '临期特价', bonus: 0.05 }, { source: '会员', bonus: 0.07 },
    { source: '团购', bonus: 0.08 }, { source: '联名', bonus: 0.04 }])`);
  expect(r.winner).toBe('联名');
  expect(r.total).toBe(0.04);
  expect(r.recognized.filter(x => x.recognized > 0).length).toBe(1);
  const r2 = J(g, `mktLedgerResolveClaims([
    { source: '临期特价', bonus: 0.05 }, { source: '促销', bonus: 0.09 }])`);
  expect(r2.winner).toBe('促销');
  expect(J(g, 'mktLedgerResolveClaims([])')).toEqual({ winner: null, total: 0, recognized: [] });
  expect(member.id).not.toBe(storeOnly.id);
});

test('与团购临期差额补齐不双计：认下的少就扣回多算那截', () => {
  const g = fresh();
  funded(g, 1000000, 500000);
  ev(g, `var _gb = 0, _exo = 0;
    groupbuyTrafficBonus = function () { return _gb; };
    expiryOpsTrafficBonus = function () { return _exo; };`);
  running(g, { name: '会员日', type: '会员', budget: 10000 }); /* 招客 0.07 */
  ev(g, '_gb = 0.08;');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0); /* 团购先认，会员不重复算 */
  ev(g, '_gb = 0; _exo = 0.03;');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0.04); /* 会员认下，只补差额 */
  ev(g, '_exo = 0;');
  running(g, { name: '小联名', type: '联名', budget: 10000, traffic: 0.04 });
  ev(g, '_gb = 0.08;');
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(-0.04); /* 联名先认但招客少，扣回多算 */
  /* 没活动时恒零，哪怕团购在招客也不从这里出 */
  const g2 = fresh();
  ev(g2, 'groupbuyTrafficBonus = function () { return 0.08; };');
  expect(ev(g2, 'mktLedgerTrafficBonus(1)')).toBe(0);
});

test('增量归因纯算：扣基线/让利蚕食/履约/投放，亏了明说，蚕食不重复扣', () => {
  const g = fresh();
  const a = J(g, `mktLedgerAttribution({ grossMarginGain: 20000, baseline: 9000,
    discount: 5000, cannibalization: 3000, fulfillment: 1500, media: 2500, newCustomers: 180 })`);
  expect(a.totalCost).toBe(9000);
  expect(a.incremental).toBe(2000);
  expect(a.roi).toBe(0.2222);
  expect(a.cac).toBe(50);
  const loss = J(g, `mktLedgerAttribution({ grossMarginGain: 8000, baseline: 7000,
    discount: 4000, cannibalization: 99999, fulfillment: 1000, media: 1000 })`);
  expect(loss.cannibalization).toBe(4000); /* 蚕食是让利的一部分，收回界内 */
  expect(loss.incremental).toBe(-5000);
  expect(loss.verdict).toContain('亏了');
  const free = J(g, 'mktLedgerAttribution({ grossMarginGain: 1000, baseline: 400 })');
  expect(free.roi).toBeNull();
  expect(free.incremental).toBe(600);
  expect(J(g, 'mktLedgerAttribution(null)').incremental).toBe(0);
  expect(J(g, `mktLedgerAttribution({ discount: -500, media: 'x' })`).totalCost).toBe(0);
});

test('结算超预算/现金不够拒绝零副作用，大额过大事门', () => {
  const g = fresh();
  funded(g, 1000000, 500000);
  const c = running(g, { budget: 10000 });
  const before = snap(g);
  const over = J(g, `mktLedgerSettleCampaign('${c.id}', { discount: 8000, media: 5000 })`);
  expect(over.ok).toBe(false);
  expect(over.reason).toBe('budget');
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 3000;');
  const poor = J(g, `mktLedgerSettleCampaign('${c.id}', { media: 5000 })`);
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('cash');
  expect(ev(g, 'GAME.state.money.cash')).toBe(3000);
  /* 大事门拦下：不扣钱、不结算；老板确认后照常结 */
  ev(g, `GAME.state.money.cash = 2000000;
    governanceMajorExecuteGate = function (kind, fee, opts) {
      return opts && opts.founderConfirmed ? null
        : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
    };`);
  const gated = J(g, `mktLedgerSettleCampaign('${c.id}', { media: 5000 })`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(gated.needFounderConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000);
  expect(J(g, 'mktLedgerView()').campaigns[0].status).toBe('执行');
  const ok = J(g, `mktLedgerSettleCampaign('${c.id}', { media: 5000 }, { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(1995000);
  /* 不能重复结算 */
  expect(J(g, `mktLedgerSettleCampaign('${c.id}', { media: 1000 })`).ok).toBe(false);
});

test('日界推进：办完提醒结算一次，快进与逐日结果一致', () => {
  const jump = fresh(); funded(jump);
  const step = fresh(); funded(step);
  for (const g of [jump, step]) running(g, { name: '节日大促', type: '节日', budget: 15000, days: 3 });
  setDay(jump, 230);
  expect(J(jump, 'mktLedgerTick()')).toEqual({ started: 0, ended: 1 });
  expect(J(jump, 'mktLedgerTick()')).toEqual({ started: 0, ended: 0 });
  for (let d = 215; d <= 230; d++) { setDay(step, d); ev(step, 'mktLedgerTick()'); }
  const a = J(jump, 'GAME.state.cross.mktledger330');
  const b = J(step, 'GAME.state.cross.mktledger330');
  expect(a.campaigns).toEqual(b.campaigns);
  expect(a.log.map(x => x.text)).toEqual(b.log.map(x => x.text));
});

test('坏档清洗与读档：原型键/天文数/假状态收回界内，旧档删残留', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.mktledger330 = {
    v: 9, seq: 1e12, pool: 100000,
    buckets: { offline: 999999999, ad: -5, evil: 1000 },
    requests: [{ id: '__proto__', storeId: 1, channel: 'offline', amount: 5000, status: '已批准' },
      { id: 'mkr1', storeId: 1, channel: 'offline', amount: 1e12, status: '已批准' }],
    campaigns: [{ id: 'mkl1', name: '坏活动', type: '促销', channel: 'offline',
        budget: 1e12, traffic: 9, startDay: 214, days: 999, status: '结算',
        actuals: { discount: 999999 } },
      { id: 'mkl1', name: '重复活动', type: '促销', channel: 'offline', budget: 5000, status: '立项' },
      { id: 'mkl2', name: '假类型', type: '抽奖', channel: 'offline', budget: 5000, status: '立项' }],
    log: [{ day: 214, text: '旧记录' }, { nope: true }] };`);
  const v = J(g, 'mktLedgerView()');
  expect(v.pool).toBe(100000);
  expect(v.bucketSum).toBeLessThanOrEqual(100000);
  expect(v.requests.length).toBe(1);
  expect(v.requests[0].amount).toBe(500000);
  expect(v.campaigns.length).toBe(1);
  expect(v.campaigns[0].budget).toBe(500000);
  expect(v.campaigns[0].traffic).toBe(0.12);
  expect(v.campaigns[0].days).toBe(30);
  expect(v.campaigns[0].status).toBe('立项'); /* v3.33:聚合占用超桶,假结算退回立项不占桶 */
  expect({}.polluted).toBeUndefined();
  /* 读档以存档为准，旧档传 undefined 删残留且来客恒零 */
  const saved = J(g, 'GAME.state.cross.mktledger330');
  ev(g, 'mktLedgerRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.mktledger330')).toBeUndefined();
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
  ev(g, `mktLedgerRestore(${JSON.stringify(saved)});`);
  expect(J(g, 'mktLedgerView()').campaigns.length).toBe(1);
});

test('卡片文案只写游戏世界的事：无实现词、日期年月日、按钮够大', () => {
  const g = fresh();
  funded(g);
  const c = campaign(g, { name: '开业庆典', type: '开业', budget: 20000 });
  const html = ev(g, 'mktLedgerCardHTML()');
  expect(html).toContain('营销活动账');
  expect(html).toContain('开业庆典');
  expect(html).toContain('线下门店桶');
  expect(html).toContain('data-mkl-approve="' + c.id + '"');
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '封顶', '出口', '口径', '归因', '增量归因']) {
    expect(html).not.toContain(bad);
  }
  const src = fs.readFileSync(path.join(SB, 'marketing-ledger-ops.js'), 'utf8');
  const visible = src.split('\n').filter(l => !l.trim().startsWith('*') && !l.trim().startsWith('/*')).join('\n');
  for (const bad of ['决策引擎', '规则引擎', '状态机', '工作台皮肤', '模型口径']) {
    expect(visible).not.toContain(bad);
  }
});
