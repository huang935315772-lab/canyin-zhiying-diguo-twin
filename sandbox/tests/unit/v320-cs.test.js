/* twin v3.20 · 客户服务中心校准（cs-ops.js）：客诉工单读真实投诉账
 * 三档处理真扣钱、客人印象只经投诉账一处每店每天封顶、高价值会员
 * 流失挽回复用会员派单账不重复找人、服务抽检出分低分整改销项；
 * 开局零变化、拒绝零副作用、坏档清洗、旧档兼容（格式仍 1）。 */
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
function fresh(cashAmt = 500000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj
  load(g, 'customer/customers.js');
  ev(g, 'custState()');
  load(g, 'member/member.js');
  ev(g, 'memberState()');
  load(g, 'cs-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 60, rating: 3.6, status: '营业中', seats: 60 },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 95, rating: 4.8, status: '营业中', seats: 60 }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.customers.complaints = [];
  GAME.state.customers.pending = [];`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    csops: (GAME.state.cross && GAME.state.cross.csops) || null,
    complaints: GAME.state.customers.complaints,
    pending: GAME.state.customers.pending,
    churn: GAME.state.member.churnWatch.map(t => ({ id: t.id, state: t.state, cost: t.cost })) })`);
}
function addComplaint(g, storeId, seg, kind, daysAgo = 0) {
  return ev(g, `custAddComplaint(${storeId}, '${seg}', '${kind}', gDay - ${daysAgo}).id`);
}

test('开局零变化：看客服卡不落键不动账，KPI 读真账、假数退场', () => {
  const g = fresh();
  addComplaint(g, 1, 'family', '食安投诉', 2); // 很要紧、已拖过约好日子
  addComplaint(g, 2, 'office', '差评', 0);
  const before = snap(g);
  const v = J(g, 'csOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.openTotal).toBe(2);
  expect(v.majorOpen).toBe(1);
  expect(v.overdueTotal).toBe(1);
  expect(v.queue[0].kind).toBe('食安投诉'); // 逾期的重大客诉顶最前面
  expect(v.queue[0].overdue).toBe(true);
  expect(v.closeRate30).toBe(0);
  const kpis = J(g, 'csOpsKpis()');
  expect(kpis[0]).toEqual(['待处理客诉', '2 单']);
  expect(kpis[1][1]).toContain('1 起');
  const html = ev(g, 'csOpsHTML()');
  expect(html).toContain('行无疆·广州1店');
  expect(html).not.toContain('94.6');
  expect(html).not.toContain('126 单');
  expect(J(g, 'csOpsTick()')).toEqual({ done: [], lowFound: 0 });
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.csops')).toBeUndefined();
  const deptKpis = JSON.stringify(J(g, "deptById('cs').kpis"));
  expect(deptKpis).not.toContain('94.6');
  expect(deptKpis).not.toContain('3.2 分钟');
});

test('三档处理真扣钱：标准只花人力、加急真赔、回访补券，印象只经投诉账回补', () => {
  const g = fresh();
  const c1 = addComplaint(g, 1, 'office', '差评');
  const c2 = addComplaint(g, 1, 'family', '卫生投诉');
  const c3 = addComplaint(g, 2, 'student', '差评');
  const cash0 = cash(g);
  const r1 = J(g, `csOpsHandle('${c1}', 'standard', {})`);
  expect(r1.ok).toBe(true);
  expect(r1.cost).toBe(40);
  expect(cash(g)).toBe(cash0 - 40);
  expect(ev(g, `GAME.state.customers.complaints.find(c => c.id === '${c1}').followup`)).toBe('待回访');
  expect(ev(g, 'GAME.state.customers.pending.length')).toBe(0); // 标准处理不回补印象

  const r2 = J(g, `csOpsHandle('${c2}', 'expedite', {})`);
  expect(r2.ok).toBe(true);
  expect(r2.cost).toBe(120 + 80); // 加急人力 + 要紧档赔付
  expect(cash(g)).toBe(cash0 - 40 - 200);
  expect(ev(g, `GAME.state.customers.complaints.find(c => c.id === '${c2}').compensation`)).toBe(80);
  const pend = J(g, 'GAME.state.customers.pending');
  expect(pend.length).toBe(1);
  expect(pend[0].delta).toBeGreaterThan(0); // 印象回补只走投诉账这一处

  const r3 = J(g, `csOpsHandle('${c3}', 'revisit', {})`);
  expect(r3.ok).toBe(true);
  expect(r3.cost).toBe(80 + 30); // 回访人力 + 补券
  expect(ev(g, `GAME.state.customers.complaints.find(c => c.id === '${c3}').coupon`)).toBe(30);
  const v = J(g, 'csOpsView()');
  expect(v.openTotal).toBe(0);
  expect(v.followupTotal).toBe(3);
  expect(v.handledToday).toBe(3);
  expect(v.compMonth).toBe(110);
  // 办结的单子再办：拒绝零副作用
  const before = snap(g);
  expect(J(g, `csOpsHandle('${c1}', 'expedite', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('因果封顶：每店每天印象最多回补 3 分，超了拒绝零副作用，标准处理仍可办', () => {
  const g = fresh();
  const big = addComplaint(g, 1, 'family', '食安投诉'); // 赔付回补 3 分，填满封顶
  const next = addComplaint(g, 1, 'office', '差评');
  expect(J(g, `csOpsHandle('${big}', 'expedite', {})`).ok).toBe(true);
  const before = snap(g);
  const blocked = J(g, `csOpsHandle('${next}', 'revisit', {})`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('cap');
  expect(snap(g)).toEqual(before); // 一分没动、单子没被办掉
  expect(J(g, `csOpsHandle('${next}', 'standard', {})`).ok).toBe(true); // 不回补印象的档不受封顶拦
  adv(g, 1);
  const c4 = addComplaint(g, 1, 'student', '差评');
  expect(J(g, `csOpsHandle('${c4}', 'revisit', {})`).ok).toBe(true); // 第二天封顶重新算
});

test('电话回访确认：补过的客人点头翻篇，只回话的要紧投诉重新打开换人盯', () => {
  const g = fresh();
  const paid = addComplaint(g, 2, 'family', '卫生投诉');
  J(g, `csOpsHandle('${paid}', 'expedite', {})`);
  const cash0 = cash(g);
  const r1 = J(g, `csOpsHandle('${paid}', 'revisit', {})`);
  expect(r1.ok).toBe(true);
  expect(r1.cost).toBe(60);
  expect(cash(g)).toBe(cash0 - 60);
  expect(ev(g, `GAME.state.customers.complaints.find(c => c.id === '${paid}').followup`)).toBe('已确认满意');

  const talked = addComplaint(g, 1, 'family', '食安投诉');
  J(g, `csOpsHandle('${talked}', 'standard', {})`);
  const r2 = J(g, `csOpsHandle('${talked}', 'revisit', {})`);
  expect(r2.ok).toBe(true);
  const c = J(g, `GAME.state.customers.complaints.find(c => c.id === '${talked}')`);
  expect(c.handled).toBe(false); // 客人仍不满意，单子重新打开
  expect(c.followup).toBe('客人仍不满意');
  expect(c.stage).toBeGreaterThan(0); // 换更高一层的人盯着
  expect(J(g, 'csOpsView()').queue.some(q => q.id === talked)).toBe(true);
});

test('高价值会员挽回：只派金卡黑金、真扣钱，同一张单两边不重复派', () => {
  const g = fresh();
  const v = J(g, 'csOpsView()');
  expect(v.members.length).toBeGreaterThan(0);
  expect(v.members.every(m => m.tier === 'gold' || m.tier === 'black')).toBe(true);
  const row = v.members.find(m => m.state === '待处理');
  expect(row).toBeTruthy();
  expect(row.callCost).toBeGreaterThan(0);
  const cash0 = cash(g);
  const r = J(g, `csOpsMemberRescue('${row.id}', 'call', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(row.callCost);
  expect(cash(g)).toBe(cash0 - row.callCost); // 钱走会员派单账，只扣一次
  expect(ev(g, `GAME.state.member.churnWatch.find(t => t.id === '${row.id}').state`)).toBe('处理中');
  const before = snap(g);
  const again = J(g, `csOpsMemberRescue('${row.id}', 'tasting', {})`);
  expect(again.ok).toBe(false); // 已派过只能等结果，不重复找人
  expect(snap(g)).toEqual(before);
  // 银卡批次不进客服名单，拿它的单号来派也拒绝
  const silver = ev(g, `(GAME.state.member.churnWatch.find(t => t.tier === 'silver' && t.state === '待处理') || {}).id || ''`);
  if (silver) {
    expect(J(g, `csOpsMemberRescue('${silver}', 'call', {})`).ok).toBe(false);
    expect(snap(g)).toEqual(before);
  }
});

test('服务抽检真扣钱等天数：差店低分列整改，整改销项服务分回升', () => {
  const g = fresh();
  addComplaint(g, 1, 'family', '卫生投诉');
  addComplaint(g, 1, 'office', '差评');
  const cash0 = cash(g);
  const r = J(g, 'csOpsInspect({})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(700); // 2 家店 × 350
  expect(cash(g)).toBe(cash0 - 700);
  const before = snap(g);
  expect(J(g, 'csOpsInspect({})').ok).toBe(false); // 正在抽检拒绝零副作用
  expect(snap(g)).toEqual(before);
  adv(g, 1);
  const tick = J(g, 'csOpsTick()');
  expect(tick.lowFound).toBe(1); // 广州1店评分低、店况差、投诉没办结
  let v = J(g, 'csOpsView()');
  const low = v.scores.find(s => s.storeId === 1);
  const good = v.scores.find(s => s.storeId === 2);
  expect(low.low).toBe(true);
  expect(good.low).toBe(false);
  expect(v.serviceAvg).toBeGreaterThan(0);
  const cash1 = cash(g);
  const fix = J(g, 'csOpsFixBatch({})');
  expect(fix.ok).toBe(true);
  expect(fix.cost).toBe(6000);
  expect(cash(g)).toBe(cash1 - 6000);
  adv(g, 3);
  J(g, 'csOpsTick()');
  v = J(g, 'csOpsView()');
  const after = v.scores.find(s => s.storeId === 1);
  expect(after.low).toBe(false); // 销项
  expect(after.score).toBe(low.score + 8); // 服务分回升
  expect(v.lowStores.length).toBe(0);
  expect(J(g, 'csOpsFixBatch({})').ok).toBe(false); // 没低分店不花钱
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行真扣', () => {
  const g = fresh(100);
  const c1 = addComplaint(g, 1, 'family', '食安投诉');
  const before = snap(g);
  const r = J(g, `csOpsHandle('${c1}', 'expedite', {})`); // 要 320，现金只有 100
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.csops')).toBeUndefined();

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, 'csOpsInspect({})');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const ok = J(g2, 'csOpsInspect({ founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(500000 - 700);
});

test('客服人力上限：一天最多办 8 单，超了拒绝零副作用', () => {
  const g = fresh();
  const ids = [];
  for (let i = 0; i < 9; i++) ids.push(addComplaint(g, 2, 'office', '差评'));
  for (let i = 0; i < 8; i++) expect(J(g, `csOpsHandle('${ids[i]}', 'standard', {})`).ok).toBe(true);
  const before = snap(g);
  const r = J(g, `csOpsHandle('${ids[8]}', 'standard', {})`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cap');
  expect(snap(g)).toEqual(before);
  adv(g, 1);
  expect(J(g, `csOpsHandle('${ids[8]}', 'standard', {})`).ok).toBe(true);
});

test('坏档清洗与旧档兼容：原型键/天文数/重复单收回界内，旧档无键照常打开', () => {
  const g = fresh();
  ev(g, `csOpsRestore(JSON.parse('{"v":9,"seq":1e9,"jobs":[' +
    '{"id":"a","kind":"inspect","dueDay":999999,"cost":1e9},' +
    '{"id":"a","kind":"inspect","dueDay":1,"cost":1},' +
    '{"id":"__proto__","kind":"fix","dueDay":1}],' +
    '"scores":{"__proto__":{"score":3},"1":{"score":999,"day":-5},"x":{"score":2}},' +
    '"fixes":{"1":{"score":-9,"foundDay":1}},"handled":{"day":1,"count":99},' +
    '"causal":{"day":1,"byStore":{"__proto__":9,"1":99}},"log":"坏"}'));`);
  const v = J(g, 'csOpsView()');
  expect(v.scores.length).toBe(1);
  expect(v.scores[0].score).toBe(100); // 999 钳回 100
  expect(ev(g, 'GAME.state.cross.csops.jobs.length')).toBe(1);
  expect(ev(g, 'GAME.state.cross.csops.handled.count')).toBe(8);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'csOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.csops')).toBeUndefined();
  expect(J(g, 'csOpsView()').engaged).toBe(false);
  expect(ev(g, 'csOpsHTML()')).toContain('客诉工单与服务抽检');
});

test('文案只写游戏世界的事：客服卡不出现实现说法', () => {
  const g = fresh();
  addComplaint(g, 1, 'family', '卫生投诉');
  J(g, 'csOpsInspect({})');
  adv(g, 1);
  const html = ev(g, 'csOpsHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI', '队列（今日）']) {
    expect(html).not.toContain(bad);
  }
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('标准处理');
  expect(html).toContain('加急赔付');
  expect(html).toContain('data-cso-handle=');
});
