/* twin v3.40 C组 · 区域与门店营销预算（mkt-region-ops.js）：
 * 六大区按门店真实城市归区，额度从活动账总池/渠道桶派生
 * （没亲手定的按门店数分），老板亲手调区域额度只调分配
 * 不扣钱，合计超渠道桶、收得比已占还小都拒绝零副作用；
 * 门店申请走活动账既有申请/审批占桶，区域额度与渠道桶
 * 任一层不够批不下、申请挂着，结算走活动账不另造账；
 * 市场对增长的看法只摆数，不改股价不产生现金；来客只经
 * 活动账单一出口，本卡不另加；没办恒零、只看不落键、
 * mktregion340 懒种子、坏档清洗、文案只写游戏世界。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh({ ledger = true, orgRegion = true } = {}) {
  const g = createGame();
  if (orgRegion) load(g, 'org-region-ops.js'); // 六大区城市名单那份
  if (ledger) load(g, 'marketing-ledger-ops.js');
  load(g, 'mkt-region-ops.js');
  ev(g, `GAME.state.money.cash = 2000000;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜', seats: 80, status: '营业中' },
      { id: 2, name: '行无疆·深圳1店', city: '深圳', zone: '福田', kind: '粤菜', seats: 60, status: '营业中' },
      { id: 3, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '西餐', seats: 60, status: '营业中' },
      { id: 4, name: '行无疆·北京1店', city: '北京', zone: '朝阳', kind: '京菜', seats: 60, status: '营业中' },
      { id: 5, name: '行无疆·成都1店', city: '成都', zone: '锦江', kind: '川菜', seats: 60, status: '营业中' },
      { id: 6, name: '行无疆·临渊1店', city: '临渊', zone: '老城', kind: '家常菜', seats: 40, status: '营业中' },
    ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  region340: (GAME.state.cross && GAME.state.cross.mktregion340) || null,
  ledger330: (GAME.state.cross && GAME.state.cross.mktledger330) || null })`);
const view = g => J(g, 'mktRegionView()');
const region = (g, id) => view(g).regions.find(r => r.id === id);
/* 总池 30 万，线下桶 12 万、广告桶 6 万，渠道桶合计 18 万；
 * 六家店华南 2、华东/华北/西南各 1、未归区 1。 */
function funded(g) {
  expect(J(g, 'mktLedgerSetPool(300000)').ok).toBe(true);
  expect(J(g, `mktLedgerAllocateChannel('offline', 120000)`).ok).toBe(true);
  expect(J(g, `mktLedgerAllocateChannel('ad', 60000)`).ok).toBe(true);
}

test('开局零变化只看不落键：六大区摆清、账没定明说、来客恒零', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.ledgerPresent).toBe(true);
  expect(v.funded).toBe(false); // 活动账在场但还没定总池
  expect(v.regions.map(r => r.name)).toEqual(['华南', '华东', '华北', '华中', '西南', '西北']);
  expect(v.regions.map(r => r.storeCount)).toEqual([2, 1, 1, 0, 1, 0]);
  expect(v.unassigned.storeCount).toBe(1); // 临渊未归区，不硬分
  expect(v.quotaSum).toBe(0);
  expect(v.apps).toEqual([]);
  expect(v.signal.label).toBe('还没看法');
  expect(J(g, 'mktRegionKpis()').length).toBe(4);
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
  const html = ev(g, 'mktRegionCardHTML()');
  expect(html).toContain('区域与门店营销预算');
  expect(html).toContain('还没定总池');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktregion340')).toBeUndefined();
  expect(ev(g, 'GAME.state.cross.mktledger330')).toBeUndefined();
});

test('活动账不在场明说账缺：定额度、递申请都拒绝且不落键', () => {
  const g = fresh({ ledger: false, orgRegion: false }); // 城市名单走兜底那份
  const before = snap(g);
  const v = view(g);
  expect(v.ledgerPresent).toBe(false);
  expect(v.regions.map(r => r.storeCount)).toEqual([2, 1, 1, 0, 1, 0]);
  expect(v.signal.text).toContain('暂缺');
  const r1 = J(g, `mktRegionSetQuota('south', 60000)`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toBe('ledger');
  const r2 = J(g, `mktRegionApply({ storeId: 1, amount: 20000 })`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('ledger');
  expect(ev(g, 'mktRegionCardHTML()')).toContain('暂缺');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktregion340')).toBeUndefined();
});

test('六大区额度派生与已用归区：按门店数分渠道桶，活动占用与门店额度各归其区不双计', () => {
  const g = fresh();
  funded(g);
  // 渠道桶合计 18 万按门店数分：华南 6 万，华东/华北/西南各 3 万，未归区留 3 万
  expect(region(g, 'south').quota).toBe(60000);
  expect(region(g, 'east').quota).toBe(30000);
  expect(region(g, 'north').quota).toBe(30000);
  expect(region(g, 'southwest').quota).toBe(30000);
  expect(region(g, 'central').quota).toBe(0);
  expect(view(g).unassigned.derivedQuota).toBe(30000);
  expect(view(g).quotaSum).toBe(150000);
  expect(view(g).overAllocated).toBe(false);
  // 华南一场活动审批占 2 万（广州店），华东一笔门店额度批下圈住 1 万（上海店）
  const c = J(g, `mktLedgerCreateCampaign({ name: '周末促销', type: '促销', channel: 'offline', budget: 20000, days: 7, storeIds: [1] })`).campaign;
  expect(J(g, `mktLedgerApproveCampaign('${c.id}')`).ok).toBe(true);
  const req = J(g, `mktLedgerStoreRequest({ storeId: 3, channel: 'offline', amount: 10000 })`).request;
  expect(J(g, `mktLedgerDecideStoreRequest('${req.id}')`).ok).toBe(true);
  const south = region(g, 'south');
  expect(south.reserved).toBe(20000);
  expect(south.committed).toBe(20000);
  expect(south.free).toBe(40000);
  const east = region(g, 'east');
  expect(east.grantHeld).toBe(10000);
  expect(east.committed).toBe(10000);
  expect(east.free).toBe(20000);
  // 各区已占合计与活动账占用加圈住对得上，一分不差、不双计
  const ch = J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline');
  expect(view(g).committedTotal).toBe(ch.reserved + ch.spent + ch.grantHeld);
});

test('亲手定区域额度：只调分配不扣钱，合计超渠道桶、收得比已占小都拒绝零副作用', () => {
  const g = fresh();
  funded(g);
  const cash0 = cash(g);
  const r = J(g, `mktRegionSetQuota('south', 50000)`);
  expect(r.ok).toBe(true);
  expect(r.msg).toContain('只调分配、不扣现金');
  expect(cash(g)).toBe(cash0); // 调额度不扣钱
  expect(region(g, 'south').quota).toBe(50000);
  expect(region(g, 'south').quotaSet).toBe(true);
  expect(view(g).quotaSum).toBe(140000);
  // 华南收回 1 万后，华东能多分到 6 万（合计 17 万，没超渠道桶 18 万）
  expect(J(g, `mktRegionSetQuota('east', 60000)`).ok).toBe(true);
  expect(view(g).quotaSum).toBe(170000);
  // 再给华东加到 8 万合计 19 万，超渠道桶合计：拒绝零副作用
  const before = snap(g);
  const over = J(g, `mktRegionSetQuota('east', 80000)`);
  expect(over.ok).toBe(false);
  expect(over.reason).toBe('pool');
  expect(snap(g)).toEqual(before);
  // 华南已有活动占住 2 万，额度收得比这小：拒绝
  const c = J(g, `mktLedgerCreateCampaign({ name: '周末促销', type: '促销', channel: 'offline', budget: 20000, days: 7, storeIds: [1] })`).campaign;
  expect(J(g, `mktLedgerApproveCampaign('${c.id}')`).ok).toBe(true);
  const before2 = snap(g);
  const shrink = J(g, `mktRegionSetQuota('south', 10000)`);
  expect(shrink.ok).toBe(false);
  expect(shrink.reason).toBe('committed');
  expect(snap(g)).toEqual(before2);
  // 区选错、金额不对同样不动
  expect(J(g, `mktRegionSetQuota('华南以南', 10000)`).reason).toBe('region');
  expect(J(g, `mktRegionSetQuota('south', -5)`).reason).toBe('amount');
  expect(snap(g)).toEqual(before2);
});

test('没定总池分桶就定区域额度：明说先定预算，不落键', () => {
  const g = fresh();
  const before = snap(g);
  const r = J(g, `mktRegionSetQuota('south', 60000)`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('ledger');
  expect(r.msg).toContain('先把总池与渠道桶定下来');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktregion340')).toBeUndefined();
});

test('门店申请闭环：递申请记活动账、批下来真占渠道桶与区域额度', () => {
  const g = fresh();
  funded(g);
  const r = J(g, `mktRegionApply({ storeId: 1, channel: 'offline', amount: 30000, reason: '商圈周年庆' })`);
  expect(r.ok).toBe(true);
  expect(r.app.status).toBe('待审批');
  expect(r.app.regionName).toBe('华南');
  expect(r.app.ledgerRequestId).toMatch(/^mkr\d+$/);
  // 申请本身不占桶、不占区域额度，只摆等审批
  let ch = J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline');
  expect(ch.free).toBe(120000);
  expect(region(g, 'south').committed).toBe(0);
  expect(region(g, 'south').pending).toBe(30000);
  // 同一家店已有待审批，再递被拦零副作用
  const before = snap(g);
  const dup = J(g, `mktRegionApply({ storeId: 1, amount: 10000 })`);
  expect(dup.ok).toBe(false);
  expect(dup.reason).toBe('pending');
  expect(snap(g)).toEqual(before);
  // 批准：活动账圈住 3 万，华南已占 3 万
  const ok = J(g, `mktRegionDecide('${r.app.id}', { approve: true })`);
  expect(ok.ok).toBe(true);
  expect(ok.app.status).toBe('已批准');
  ch = J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline');
  expect(ch.grantHeld).toBe(30000);
  expect(ch.free).toBe(90000);
  expect(region(g, 'south').grantHeld).toBe(30000);
  expect(region(g, 'south').free).toBe(30000);
  expect(view(g).pendingApps).toEqual([]);
  // 已批准的不能再改
  const again = J(g, `mktRegionDecide('${r.app.id}', { approve: false })`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('status');
  // 批额度本身不招客：来客仍只认活动账里在办的活动
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0);
});

test('审批超区域额度拒绝：申请挂着、两本账零变化，驳回一分不占', () => {
  const g = fresh();
  funded(g);
  expect(J(g, `mktRegionSetQuota('south', 20000)`).ok).toBe(true); // 华南只给 2 万
  const r = J(g, `mktRegionApply({ storeId: 2, amount: 30000 })`);
  expect(r.ok).toBe(true);
  const before = snap(g);
  const denied = J(g, `mktRegionDecide('${r.app.id}')`);
  expect(denied.ok).toBe(false);
  expect(denied.reason).toBe('quota');
  expect(denied.msg).toContain('华南额度');
  expect(snap(g)).toEqual(before); // 申请仍待审批，桶一分没占
  expect(view(g).apps[0].status).toBe('待审批');
  // 把华南额度调大再批就过
  expect(J(g, `mktRegionSetQuota('south', 40000)`).ok).toBe(true);
  expect(J(g, `mktRegionDecide('${r.app.id}')`).ok).toBe(true);
  expect(region(g, 'south').committed).toBe(30000);
  // 另一笔驳回：不占桶不占额度
  const r2 = J(g, `mktRegionApply({ storeId: 3, amount: 10000 })`);
  expect(J(g, `mktRegionDecide('${r2.app.id}', { approve: false })`).ok).toBe(true);
  expect(view(g).apps.find(a => a.id === r2.app.id).status).toBe('已驳回');
  expect(region(g, 'east').committed).toBe(0);
  const ch = J(g, 'mktLedgerView()').channels.find(x => x.channel === 'offline');
  expect(ch.grantHeld).toBe(30000); // 只有华南那笔圈着
});

test('审批超渠道桶拒绝：区域额度够、桶不够也批不下，桶分大些再批', () => {
  const g = fresh();
  expect(J(g, 'mktLedgerSetPool(300000)').ok).toBe(true);
  expect(J(g, `mktLedgerAllocateChannel('offline', 20000)`).ok).toBe(true);
  expect(J(g, `mktLedgerAllocateChannel('ad', 160000)`).ok).toBe(true);
  // 渠道桶合计仍 18 万，华南额度派生 6 万够用，但线下桶只有 2 万
  expect(region(g, 'south').quota).toBe(60000);
  const r = J(g, `mktRegionApply({ storeId: 1, channel: 'offline', amount: 30000 })`);
  expect(r.ok).toBe(true);
  const before = snap(g);
  const denied = J(g, `mktRegionDecide('${r.app.id}')`);
  expect(denied.ok).toBe(false);
  expect(denied.reason).toBe('budget');
  expect(denied.msg).toContain('线下门店桶');
  expect(snap(g)).toEqual(before);
  expect(J(g, `mktLedgerAllocateChannel('offline', 50000)`).ok).toBe(true);
  expect(J(g, `mktRegionDecide('${r.app.id}')`).ok).toBe(true);
});

test('未归区与坏申请拒绝：城市没归区、没这家店、金额不对都不落账', () => {
  const g = fresh();
  funded(g);
  const before = snap(g);
  const un = J(g, `mktRegionApply({ storeId: 6, amount: 10000 })`);
  expect(un.ok).toBe(false);
  expect(un.reason).toBe('region');
  expect(un.msg).toContain('还没归进六大区');
  expect(J(g, `mktRegionApply({ storeId: 99, amount: 10000 })`).reason).toBe('none');
  expect(J(g, `mktRegionApply({ storeId: 1, amount: 10 })`).reason).toBe('amount');
  expect(J(g, `mktRegionApply({ storeId: 1, channel: '没有这个桶', amount: 10000 })`).reason).toBe('channel');
  expect(J(g, `mktRegionDecide('mr340-99')`).reason).toBe('none');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.mktregion340')).toBeUndefined();
});

test('结算走活动账既有路径：额度办活动、真扣现金、区域已占不双计、来客只认活动', () => {
  const g = fresh();
  funded(g);
  const app = J(g, `mktRegionApply({ storeId: 1, amount: 30000, reason: '商圈周年庆' })`).app;
  expect(J(g, `mktRegionDecide('${app.id}')`).ok).toBe(true);
  // 店里立项活动挂这笔额度，预算 2 万
  const c = J(g, `mktLedgerCreateCampaign({ name: '周年庆促销', type: '促销', channel: 'offline',
    budget: 20000, days: 7, storeIds: [1], requestId: '${app.ledgerRequestId}' })`).campaign;
  expect(J(g, `mktLedgerApproveCampaign('${c.id}')`).ok).toBe(true);
  // 额度圈住转活动占用：华南已占仍是 3 万，不是 5 万
  expect(region(g, 'south').reserved).toBe(20000);
  expect(region(g, 'south').grantHeld).toBe(10000);
  expect(region(g, 'south').committed).toBe(30000);
  expect(J(g, `mktLedgerScheduleCampaign('${c.id}', {})`).ok).toBe(true);
  ev(g, 'mktLedgerTick()');
  // 来客只经活动账一处：促销活动那一截，本卡不另加
  expect(ev(g, 'mktLedgerTrafficBonus(1)')).toBe(0.09);
  expect(ev(g, 'mktLedgerTrafficBonus(3)')).toBe(0);
  const cash0 = cash(g);
  const settled = J(g, `mktLedgerSettleCampaign('${c.id}',
    { grossMarginGain: 40000, baseline: 5000, discount: 5000, cannibalization: 1000,
      fulfillment: 3000, media: 7000, newCustomers: 300 })`);
  expect(settled.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 15000); // 真实花费只扣一遍
  // 已花 1.5 万 + 额度还圈着 1.5 万，华南已占仍 3 万
  expect(region(g, 'south').spent).toBe(15000);
  expect(region(g, 'south').grantHeld).toBe(15000);
  expect(region(g, 'south').committed).toBe(30000);
  expect(J(g, `mktLedgerReviewCampaign('${c.id}')`).ok).toBe(true);
});

test('市场对增长的看法：复盘回报摆明，只看不落键、不动现金', () => {
  const g = fresh();
  funded(g);
  const app = J(g, `mktRegionApply({ storeId: 1, amount: 30000 })`).app;
  expect(J(g, `mktRegionDecide('${app.id}')`).ok).toBe(true);
  const c = J(g, `mktLedgerCreateCampaign({ name: '周年庆促销', type: '促销', channel: 'offline',
    budget: 20000, days: 7, storeIds: [1], requestId: '${app.ledgerRequestId}' })`).campaign;
  J(g, `mktLedgerApproveCampaign('${c.id}')`);
  J(g, `mktLedgerScheduleCampaign('${c.id}', {})`);
  ev(g, 'mktLedgerTick()');
  // 没复盘前没看法
  expect(J(g, 'mktRegionMarketSignal()').label).toBe('还没看法');
  J(g, `mktLedgerSettleCampaign('${c.id}',
    { grossMarginGain: 40000, baseline: 5000, discount: 5000, fulfillment: 3000, media: 7000 })`);
  J(g, `mktLedgerReviewCampaign('${c.id}')`);
  const before = snap(g);
  const sig = J(g, 'mktRegionMarketSignal()');
  expect(sig.reviewedCount).toBe(1);
  expect(sig.invested).toBe(15000);
  expect(sig.incremental).toBe(20000);
  expect(sig.roi).toBeCloseTo(20000 / 15000, 4);
  expect(sig.label).toBe('看好增长');
  expect(sig.note).toContain('不改股价、不产生现金');
  expect(snap(g)).toEqual(before); // 读看法不动钱不落键
  expect(ev(g, 'mktRegionCardHTML()')).toContain('不改股价、不产生现金');
  // 亏钱的复盘摆谨慎
  const g2 = fresh();
  funded(g2);
  const c2 = J(g2, `mktLedgerCreateCampaign({ name: '冷场促销', type: '促销', channel: 'offline',
    budget: 20000, days: 7, storeIds: [1] })`).campaign;
  J(g2, `mktLedgerApproveCampaign('${c2.id}')`);
  J(g2, `mktLedgerScheduleCampaign('${c2.id}', {})`);
  ev(g2, 'mktLedgerTick()');
  J(g2, `mktLedgerSettleCampaign('${c2.id}',
    { grossMarginGain: 2000, baseline: 5000, discount: 5000, fulfillment: 3000, media: 7000 })`);
  J(g2, `mktLedgerReviewCampaign('${c2.id}')`);
  const sig2 = J(g2, 'mktRegionMarketSignal()');
  expect(sig2.incremental).toBeLessThan(0);
  expect(sig2.label).toBe('偏向谨慎');
});

test('界面：六大区、申请台账、看法齐全，按钮够大，文案只写游戏世界', () => {
  const g = fresh();
  funded(g);
  const app = J(g, `mktRegionApply({ storeId: 1, amount: 30000, reason: '商圈周年庆' })`).app;
  const html = ev(g, 'mktRegionCardHTML()');
  expect(html).toContain('区域与门店营销预算');
  expect(html).toContain('六大区额度');
  for (const name of ['华南', '华东', '华北', '华中', '西南', '西北']) {
    expect(html).toContain(name);
  }
  expect(html).toContain('未归区');
  expect(html).toContain('门店申请本地营销预算');
  expect(html).toContain('批准并占额度 · ¥30,000');
  expect(html).toContain('驳回申请');
  expect(html).toContain('定区域额度 · 只调分配不扣钱');
  expect(html).toContain('市场对增长的看法');
  expect(html).toContain('● ');
  expect(html).toContain('○ ');
  // 定额度、递申请、批准、驳回加各输入框下拉，个个不小于四十四像素
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(8);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤',
    '单一出口', '差额', '懒种子', '派生', '信号', '只读']) {
    expect(html).not.toContain(bad);
  }
  expect(app.createdTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});

test('坏档清洗与读档强制覆盖：天文数收回界内、旧档删残留、防串档', () => {
  const g = fresh();
  funded(g);
  expect(J(g, `mktRegionSetQuota('south', 50000)`).ok).toBe(true);
  ev(g, `mktRegionRestore(JSON.parse('{"v":9,"__proto__":{"x":1},"seq":1e12,' +
    '"regionCaps":{"south":1e12,"east":-5,"华南以南":99999,"north":"abc"},' +
    '"apps":[{"id":"mr340-1","storeId":1,"storeName":"<广州1店>","city":"广州","regionId":"south",' +
    '"channel":"offline","amount":1e9,"status":"乱状态","ledgerRequestId":"mkr1","createdDay":99999},' +
    '{"id":"mr340-1","storeId":2,"regionId":"south","channel":"offline","amount":10000},' +
    '{"id":"乱编号","storeId":3,"regionId":"east","channel":"offline","amount":10000},' +
    '{"id":"mr340-2","storeId":3,"regionId":"east","channel":"offline","amount":10000,"ledgerRequestId":"mkr1"}],' +
    '"log":"x","陌生字段":1}'));`);
  const st = J(g, 'GAME.state.cross.mktregion340');
  expect(st.v).toBe(1);
  expect(st.regionCaps.south).toBeLessThanOrEqual(5000000);
  expect(st.regionCaps.east).toBeUndefined(); // 负数不认，回到按门店数分
  expect(st.regionCaps['华南以南']).toBeUndefined();
  expect(st.regionCaps.north).toBeUndefined();
  expect(st.apps.length).toBe(1); // 重编号、乱编号、活动账编号重复的都丢掉
  expect(st.apps[0].amount).toBeLessThanOrEqual(500000);
  expect(st.apps[0].status).toBe('待审批');
  expect(st.log).toEqual([]);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined(); // 原型没被污染
  const html = ev(g, 'mktRegionCardHTML()');
  expect(html).not.toContain('<广州1店>');
  // 旧档没有这一格：残留删掉，回到没办过
  ev(g, 'mktRegionRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.mktregion340')).toBeUndefined();
  expect(view(g).engaged).toBe(false);
  ev(g, 'mktRegionRestore("坏档");');
  expect(ev(g, 'GAME.state.cross.mktregion340')).toBeUndefined();
  expect(ev(g, 'mktRegionRestore()')).toBeNull();
  // 正常存档读回：额度与申请都在
  const g2 = fresh();
  funded(g2);
  J(g2, `mktRegionSetQuota('east', 40000)`);
  J(g2, `mktRegionApply({ storeId: 3, amount: 10000 })`);
  const saved = J(g2, 'GAME.state.cross.mktregion340');
  ev(g, `mktRegionRestore(${JSON.stringify(saved)});`);
  expect(region(g, 'east').quota).toBe(40000);
  expect(view(g).apps.length).toBe(1);
  expect(view(g).engaged).toBe(true);
});
