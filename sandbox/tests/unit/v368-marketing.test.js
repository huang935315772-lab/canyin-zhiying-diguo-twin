/* twin v3.68 营销线 · 这回活动值不值（marketing368.js）：
 * 读营销活动账/优惠券账/会员账现账摆最近办的：花了多少、
 * 来了多少、其中多少是本来就会来的、让利与履约拆解，读
 * 不到明说暂缺不编增量；亲手定去留（继续/缩小/停掉）只
 * 记决定与十四天间隔，不另扣钱、不改活动现账（二选一选
 * 了不扣钱，活动钱早在各自账里扣过）；回看对照近一个月
 * 对再往前一个月、定那天的数对今天的账；不另造来客系
 * 数，拒绝零副作用，只看不落键，读档清洗防串档。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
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
function fresh(withSources = true, withBook = false) {
  const g = createGame();
  if (withSources) {
    load(g, 'marketing-ledger-ops.js');
    load(g, 'coupon-ops.js');
    load(g, 'member-deep-ops.js');
  }
  load(g, 'marketing368.js');
  ev(g, `GAME.state.money.cash = 2000000;
    GAME.state.time.day = 214; gDay = 214;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·天河城店', city: '广州', status: '营业中' },
      { id: 2, name: '行无疆·陆家嘴店', city: '上海', status: '营业中' },
    ];`);
  if (withBook) ev(g, MEMBER_BOOK);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const view = g => J(g, 'marketing368View()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.marketing368)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  m368: (GAME.state.cross && GAME.state.cross.marketing368) || null,
  ledger: (GAME.state.cross && GAME.state.cross.mktledger330) || null,
  coupon: (GAME.state.cross && GAME.state.cross.coupon334) || null,
  deep: (GAME.state.cross && GAME.state.cross.memberdeep336) || null })`);
/* 办一场活动并结算：默认挣着的周末促销 */
function settledCampaign(g, over = {}, actuals = {}) {
  if (!ev(g, '!!(GAME.state.cross && GAME.state.cross.mktledger330)')) {
    expect(J(g, 'mktLedgerSetPool(300000)').ok).toBe(true);
    expect(J(g, "mktLedgerAllocateChannel('offline', 120000)").ok).toBe(true);
  }
  const o = Object.assign(
    { name: '周末促销', type: '促销', channel: 'offline', budget: 20000, days: 5 }, over);
  const c = J(g, `mktLedgerCreateCampaign(${JSON.stringify(o)})`).campaign;
  expect(J(g, `mktLedgerApproveCampaign('${c.id}')`).ok).toBe(true);
  expect(J(g, `mktLedgerScheduleCampaign('${c.id}', {})`).ok).toBe(true);
  ev(g, 'mktLedgerTick()');
  const a = Object.assign({
    grossMarginGain: 30000, baseline: 12000, discount: 6000,
    cannibalization: 2500, fulfillment: 2000, media: 4000, newCustomers: 300,
  }, actuals);
  const r = J(g, `mktLedgerSettleCampaign('${c.id}', ${JSON.stringify(a)})`);
  expect(r.ok).toBe(true);
  return c;
}

test('只看不落键：还没办过明说没有可看的账，看卡不动钱不落任何键', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.rows).toEqual([]);
  expect(v.settledCount).toBe(0);
  expect(v.text).toContain('还没办过活动');
  expect(v.bookTxt).toContain('暂缺');
  expect(v.missingSources).toEqual([]);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.decisionOptions.map(d => d.id)).toEqual(['keep', 'shrink', 'stop']);
  expect(J(g, 'marketing368Kpis()').length).toBe(4);
  expect(J(g, 'marketing368Effect()').decided).toBe(0);
  const html = ev(g, 'marketing368CardHTML()');
  expect(html).toContain('最近办的值不值');
  expect(html).toContain('还没有可看的账');
  expect(html).not.toContain('data-marketing368-decision');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  /* 不另造来客系数：这张卡对来客一分影响都没有 */
  expect(ev(g, 'typeof marketing368TrafficBonus')).toBe('undefined');
  expect(ev(g, 'typeof marketing368TrafficClaim')).toBe('undefined');
});

test('三本账都没摆到这里：明说暂缺，定去留婉拒零副作用', () => {
  const g = fresh(false);
  const before = snap(g);
  const v = view(g);
  expect(v.missingSources).toEqual(['营销活动账', '优惠券账', '会员账']);
  expect(v.text).toContain('暂缺');
  expect(v.rows).toEqual([]);
  const r = J(g, "marketing368Decide('mkt:abc', 'keep')");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('none');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('活动结算现账摆清：花费拆解、新客与自然消费，总来客暂缺不凑', () => {
  const g = fresh();
  const c = settledCampaign(g);
  expect(J(g, `mktLedgerReviewCampaign('${c.id}')`).ok).toBe(true);
  const before = snap(g);
  const v = view(g);
  expect(v.rows.length).toBe(1);
  const row = v.rows[0];
  expect(row.key).toBe('mkt:' + c.id);
  expect(row.kind).toBe('活动');
  expect(row.settled).toBe(true);
  expect(row.approx).toBe(false);
  expect(row.spent).toBe(12000);
  expect(row.discount).toBe(6000);
  expect(row.cannibalization).toBe(2500);
  expect(row.fulfillment).toBe(2000);
  expect(row.media).toBe(4000);
  expect(row.baselineYuan).toBe(12000);
  expect(row.net).toBe(6000);
  expect(row.roi).toBe(0.5);
  expect(row.newCustomers).toBe(300);
  /* 这本账没记的两样明说暂缺，绝不凑一个增量出来 */
  expect(row.came).toBeNull();
  expect(row.wouldCome).toBeNull();
  expect(row.fresh).toBeNull();
  expect(row.missing).toContain('总来客人数');
  expect(row.missing).toContain('本来就会来的人数');
  expect(row.verdictTxt).toContain('这回值');
  expect(row.canDecide).toBe(true);
  const html = ev(g, 'marketing368CardHTML()');
  expect(html).toContain('白让 ¥2,500');
  expect(html).toContain('暂缺：这本账没记，不凑数');
  expect(html).toContain('继续照办');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('定去留只记决定：不扣钱、不改活动现账，定那天的数记下对照', () => {
  const g = fresh();
  const c = settledCampaign(g);
  const cash0 = cash(g);
  const ledger0 = snap(g).ledger;
  const r = J(g, `marketing368Decide('mkt:${c.id}', 'keep')`);
  expect(r.ok).toBe(true);
  expect(r.msg).toContain('只记下你的决定');
  expect(r.msg).toContain('不再扣一分');
  expect(r.snapshot).toEqual({
    spent: 12000, came: null, fresh: null, wouldCome: null, net: 6000 });
  expect(cash(g)).toBe(cash0);
  expect(snap(g).ledger).toEqual(ledger0);
  expect(hasKey(g)).toBe(true);
  const v = view(g);
  expect(v.stats).toEqual({ decided: 1, keep: 1, shrink: 0, stop: 0 });
  expect(v.rows[0].decision.decision).toBe('keep');
  expect(v.rows[0].decision.driftTxt).toContain('对得上');
  expect(v.history.length).toBe(1);
  expect(v.history[0].text).toContain('定为继续照办');
  const html = ev(g, 'marketing368CardHTML()');
  expect(html).toContain('定为继续照办');
  expect(html).toContain('定过去留的记录');
});

test('券到期与会员办完：核销/多招来/本就会来摆清，约数照实标约', () => {
  const g = fresh(true, true);
  expect(J(g, `couponIssue({ audience: 'price', faceC: 1000,
    thresholdC: 5000, count: 1000, days: 7 })`).ok).toBe(true);
  expect(J(g, `memberDeep336Run({ kind: 'memberday', days: 3,
    discount: 0.05 })`).ok).toBe(true);
  settledCampaign(g, { name: '亏本大促' }, {
    grossMarginGain: 9000, baseline: 7000, discount: 6000,
    cannibalization: 4000, fulfillment: 2000, media: 4000, newCustomers: 80,
  });
  setDay(g, 221); /* 券与会员日都到期办完 */
  const v = view(g);
  expect(v.settledCount).toBe(3);
  const coupon = v.rows.find(r => r.kind === '优惠券');
  expect(coupon.settled).toBe(true);
  expect(coupon.approx).toBe(true);
  expect(coupon.came).toBeGreaterThan(0);
  expect(coupon.fresh + coupon.wouldCome).toBe(coupon.came);
  expect(coupon.fresh).toBeGreaterThan(coupon.wouldCome);
  expect(coupon.cannibalization).toBeGreaterThan(0);
  expect(coupon.spent).toBe(
    coupon.discount + coupon.fulfillment + coupon.media);
  expect(coupon.basisTxt).toContain('估');
  const member = v.rows.find(r => r.kind === '会员');
  expect(member.settled).toBe(true);
  expect(member.fresh).toBeGreaterThan(0);
  expect(member.wouldCome).toBeNull();
  expect(member.missing).toContain('本来就会来的人数');
  expect(v.book.total).toBe(124380);
  expect(v.bookTxt).toContain('注册会员');
  const loss = v.rows.find(r => r.kind === '活动');
  expect(loss.net).toBe(-10000);
  expect(loss.verdictTxt).toContain('这回不值');
  expect(loss.hintTxt).toContain('停掉');
  /* 合计只加各本账自己记的数 */
  expect(v.totals.count).toBe(3);
  expect(v.totals.spent).toBe(coupon.spent + member.spent + loss.spent);
  expect(v.totals.net).toBe(coupon.net + member.net + loss.net);
  expect(v.totals.notWorth).toBeGreaterThanOrEqual(1);
  /* 回看对照：近一个月办完三件，再往前暂缺 */
  expect(v.compare.recent.count).toBe(3);
  expect(v.compare.before.count).toBe(0);
  expect(v.compare.text).toContain('暂缺对照');
  expect(v.compare.text).toContain('不是一笔新账');
  const html = ev(g, 'marketing368CardHTML()');
  expect(html).toContain('本来就会来的约');
  expect(html).toContain('回看对照');
});

test('还没办完先不定去留：活动在办与券在发都婉拒，零副作用不落键', () => {
  const g = fresh();
  expect(J(g, 'mktLedgerSetPool(300000)').ok).toBe(true);
  expect(J(g, "mktLedgerAllocateChannel('offline', 120000)").ok).toBe(true);
  const c = J(g, `mktLedgerCreateCampaign({ name: '在办促销', type: '促销',
    channel: 'offline', budget: 20000, days: 7 })`).campaign;
  J(g, `mktLedgerApproveCampaign('${c.id}')`);
  J(g, `mktLedgerScheduleCampaign('${c.id}', {})`);
  ev(g, 'mktLedgerTick()');
  const batch = J(g, `couponIssue({ audience: 'loyal', faceC: 1000,
    thresholdC: 5000, count: 1000, days: 7 })`).batch;
  const before = snap(g);
  const v = view(g);
  expect(v.runningCount).toBe(2);
  expect(v.rows.every(r => !r.settled && !r.canDecide)).toBe(true);
  expect(v.rows.every(r => r.net === null && r.spent === null)).toBe(true);
  for (const key of ['mkt:' + c.id, 'cpn:' + batch.id]) {
    const r = J(g, `marketing368Decide('${key}', 'stop')`);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('running');
    expect(r.msg).toContain('暂缺');
  }
  const html = ev(g, 'marketing368CardHTML()');
  expect(html).toContain('还没办完，挣亏暂缺');
  expect(html).not.toContain('data-marketing368-decision');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('同一件隔十四天再改去留：间隔内婉拒零变化，到了日子改得成', () => {
  const g = fresh();
  const c = settledCampaign(g);
  expect(J(g, `marketing368Decide('mkt:${c.id}', 'keep')`).ok).toBe(true);
  const before = snap(g);
  const denied = J(g, `marketing368Decide('mkt:${c.id}', 'stop')`);
  expect(denied.ok).toBe(false);
  expect(denied.reason).toBe('cooldown');
  expect(denied.msg).toContain('之后再改');
  expect(snap(g)).toEqual(before);
  expect(view(g).rows[0].canDecide).toBe(false);
  setDay(g, 214 + 14);
  expect(view(g).rows[0].canDecide).toBe(true);
  const r = J(g, `marketing368Act('decide',
    { key: 'mkt:${c.id}', decision: 'shrink' })`);
  expect(r.ok).toBe(true);
  const v = view(g);
  expect(v.rows[0].decision.decision).toBe('shrink');
  expect(v.stats).toEqual({ decided: 2, keep: 1, shrink: 1, stop: 0 });
  expect(v.history.length).toBe(2);
  expect(J(g, "marketing368Act('moon')").ok).toBe(false);
});

test('去留与活动认不出就婉拒：三种之外、假键、原型键都零副作用', () => {
  const g = fresh();
  settledCampaign(g);
  const before = snap(g);
  for (const code of [
    "marketing368Decide('mkt:x', 'moon')",
    "marketing368Decide('mkt:不存在', 'keep')",
    "marketing368Decide('__proto__', 'keep')",
    "marketing368Decide('mkt:__proto__', 'keep')",
    "marketing368Decide(null, 'keep')",
    "marketing368Decide('mkt:x', null)",
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('读档清洗防串档：坏决定/未来日子/天文数/多余格子收回界内', () => {
  const g = fresh();
  const c = settledCampaign(g);
  expect(J(g, `marketing368Decide('mkt:${c.id}', 'stop')`).ok).toBe(true);
  const saved = snap(g).m368;
  /* 旧档传 undefined 清残留 */
  ev(g, 'marketing368Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).stats.decided).toBe(0);
  /* 存档原样读回 */
  ev(g, `marketing368Restore(${JSON.stringify(saved)})`);
  expect(view(g).rows[0].decision.decision).toBe('stop');
  /* 坏档清洗 */
  const bad = {
    v: 9, seq: 1e12, startedDay: 99999, junk: 'x',
    decisions: {
      ['mkt:' + c.id]: { kind: '活动', name: '周末促销', decision: 'keep',
        day: 99999, snapshot: { spent: 1e15, net: 'x', came: -5 } },
      'mkt:bad': { decision: 'moon', day: 214 },
      '__proto__': { decision: 'keep', day: 214 },
      'cpn:ok1': { kind: '外星', name: '券', decision: 'shrink', day: 200,
        snapshot: { spent: 5000, net: -1000 } },
    },
    history: [
      { day: 99999, key: 'mkt:' + c.id, name: '周末促销', decision: 'keep',
        text: '定为继续照办', spent: 1e15, net: 6000 },
      { day: 214, key: 'bad', decision: 'keep', text: '假记录' },
      { day: 214, key: 'mkt:x', decision: 'moon', text: '假决定' },
    ],
    stats: { decided: 1e9, keep: -3, shrink: 2, stop: 1 },
  };
  ev(g, `marketing368Restore(${JSON.stringify(bad)})`);
  const st = snap(g).m368;
  expect(st.v).toBe(1);
  expect(st.junk).toBeUndefined();
  expect(Object.keys(st.decisions).sort()).toEqual(['cpn:ok1', 'mkt:' + c.id].sort());
  expect(st.decisions['mkt:' + c.id].day).toBeLessThanOrEqual(214);
  expect(st.decisions['mkt:' + c.id].snapshot.spent).toBeNull();
  expect(st.decisions['mkt:' + c.id].snapshot.net).toBeNull();
  expect(st.decisions['cpn:ok1'].kind).toBe('活动');
  expect(st.history.length).toBe(1);
  expect(st.history[0].spent).toBeNull();
  expect(st.stats.keep).toBe(0);
  expect(st.stats.decided).toBeLessThanOrEqual(100000);
  /* 不带参只看不清除 */
  ev(g, 'marketing368Restore()');
  expect(hasKey(g)).toBe(true);
});

test('文案只写游戏世界事：无实现词、日期年月日、按钮带字带形够大', () => {
  const g = fresh(true, true);
  settledCampaign(g);
  J(g, `couponIssue({ audience: 'all', faceC: 1000, thresholdC: 5000,
    count: 1000, days: 3 })`);
  setDay(g, 220);
  const v = view(g);
  const html = ev(g, 'marketing368CardHTML()');
  const banned = ['引擎', '模型', '状态机', 'LLM', '系数', '接口', '工作台',
    '皮肤', '指挥中心', '快照', '冷却', '台账', '出口', '第' + '214天'];
  const texts = [v.text, v.bookTxt, v.compare.text, html,
    ...v.rows.flatMap(r => [r.verdictTxt, r.hintTxt, r.basisTxt, r.decideTxt]),
    ...J(g, 'marketing368Kpis()').flat()];
  for (const t of texts) {
    for (const w of banned) expect(t).not.toContain(w);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toContain('backdrop-filter:blur(10px)');
  expect(html).toContain('▶ 继续照办');
  expect(html).toContain('◐ 缩小再办');
  expect(html).toContain('■ 停掉不办了');
  expect(v.rows[0].startTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
});

test('按钮绑定与挂载：Bind 定去留办得成，Mount 摆得上且只看不动账', () => {
  const g = fresh();
  const c = settledCampaign(g);
  const cash0 = cash(g);
  ev(g, `var __handlers = [];
    var __btn = { getAttribute: function (n) {
        return n === 'data-marketing368-key' ? 'mkt:${c.id}' : 'stop'; },
      addEventListener: function (evName, fn) { __handlers.push(fn); } };
    var __root = { querySelectorAll: function () { return [__btn]; } };
    var __redraws = 0;
    marketing368Bind(__root, function () { __redraws++; });
    marketing368Bind(__root, function () { __redraws++; });`);
  expect(ev(g, '__handlers.length')).toBe(1); /* 同一按钮不绑两遍 */
  ev(g, '__handlers[0]();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(view(g).rows[0].decision.decision).toBe('stop');
  expect(cash(g)).toBe(cash0);

  const g2 = fresh();
  const before = snap(g2);
  ev(g2, `var __kids = [];
    var __box = { innerHTML: '', querySelectorAll: function () { return []; } };
    var __origCreate = document.createElement;
    document.createElement = function () {
      return { className: '', style: {}, innerHTML: '',
        querySelector: function () { return __box; } };
    };
    var __el = { appendChild: function (ch) { __kids.push(ch); } };
    var __mounted = marketing368Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('这回活动值不值');
  expect(ev(g2, '__box.innerHTML')).toContain('marketing368-card');
  expect(snap(g2)).toEqual(before);
});
