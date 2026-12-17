/* twin v3.22 · 商业地产阶梯租金与销售额提成谈判（rent-ops.js）：
 * 三种租约样子老板亲手谈（固定默认零变化 / 保底七成加提 6% /
 * 纯提 9% 季抽查），谈成看真实营收口碑店况、把握中等商场还价、
 * 太弱谈崩冷却；提成按对账月读累计营收增量结算，差额只记一笔
 * 进租金账防双计、封顶 2.5 倍；90 天冷却、12 个月合同期提前改
 * 付违约金、到期回固定重谈；拒绝零副作用、坏档清洗、旧档兼容。 */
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
function fresh(cashAmt = 900000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj
  load(g, 'storeops/storeops.js');
  load(g, 'storeops/property.js');
  load(g, 'rent-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 200, health: 90, rating: 4.6,
      revenue: 8000, revTotal: 1000000, status: '营业中' },
    { id: 2, name: '行无疆·客村店', city: '广州', area: 250, health: 80, rating: 4.2,
      revenue: 4000, revTotal: 500000, status: '营业中' },
    { id: 3, name: '行无疆·郊区店', city: '广州', area: 300, health: 60, rating: 3.8,
      revenue: 2000, revTotal: 200000, status: '营业中' },
    { id: 4, name: '行无疆·天河城店', city: '广州', area: 220, health: 92, rating: 4.7,
      revenue: 9000, revTotal: 1200000, status: '营业中',
      property: { mode: 'mall', rentPerSqm: 85, mall: { name: '星汇广场', sharePct: 0.1, traffic: 1.22 } } },
    { id: 5, name: '行无疆·自有铺店', city: '广州', area: 180, health: 88, rating: 4.5,
      revenue: 7000, revTotal: 800000, status: '营业中',
      property: { mode: 'owned', rentPerSqm: 120, owned: {} } }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.money.journal = [];`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    rentops: (GAME.state.cross && GAME.state.cross.rentops) || null })`);
}
/* 强店谈成保底加提成：谈判费 ¥3,000、等 5 天，合同自办结日起算 */
function signBaseShare(g) {
  const r = J(g, "rentOpsNegotiate(1, 'baseShare', {})");
  expect(r.ok).toBe(true);
  adv(g, 5);
  expect(J(g, 'rentOpsTick()').signed).toBe(1);
  return r;
}

test('开局零变化：看租约卡不落键不动账，各店默认固定租金，报价手算一致', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'rentOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.rows.length).toBe(5);
  expect(v.rows.every(r => r.mode === 'fixed')).toBe(true);
  expect(v.shareCount).toBe(0);
  // 强店：面积 200㎡ × ¥120 = 月租 ¥24,000；保底七成 ¥16,800；
  // 近月营收推算 8,000×30=¥240,000，提 6% = ¥14,400，应交 ¥31,200
  const q = J(g, "rentOpsQuote(1, 'baseShare')");
  expect(q.fixedMonthly).toBe(24000);
  expect(q.baseMonthly).toBe(16800);
  expect(q.rate).toBe(0.06);
  expect(q.estMonthRev).toBe(240000);
  expect(q.estDue).toBe(31200);
  expect(q.estAdj).toBe(7200);
  expect(q.score).toBe(80);
  expect(q.can).toBe(true);
  const html = ev(g, 'rentOpsHTML()');
  expect(html).toContain('门店租约');
  expect(html).toContain('✓ 当前租约 · 固定租金');
  expect(html).toContain('min-height:44px');
  expect(J(g, 'rentOpsTick()')).toEqual({ signed: 0, broken: 0, settled: 0, adjTotal: 0, checks: 0, expired: 0 });
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.rentops')).toBeUndefined();
});

test('谈判真扣费等天数：强店谈成保底加提成，谈判中重复谈拒绝零副作用', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, "rentOpsNegotiate(1, 'baseShare', {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(3000);
  expect(r.days).toBe(5);
  expect(cash(g)).toBe(cash0 - 3000);
  const before = snap(g);
  expect(J(g, "rentOpsNegotiate(1, 'pureShare', {})").ok).toBe(false); // 正在谈这一轮
  expect(J(g, "rentOpsNegotiate(1, 'baseShare', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  adv(g, 5);
  expect(J(g, 'rentOpsTick()').signed).toBe(1);
  const row = J(g, 'rentOpsView()').rows[0];
  expect(row.mode).toBe('baseShare');
  expect(row.baseMonthly).toBe(16800);
  expect(row.rate).toBe(0.06);
  expect(row.endDay - row.startDay).toBe(360); // 合同期 12 个月
  expect(row.endTxt).toBe(ev(g, `fmtDate(${row.endDay})`));
  expect(cash(g)).toBe(cash0 - 3000); // 签约本身不再扣钱
  const html = ev(g, 'rentOpsHTML()');
  expect(html).toContain('✓ 当前租约 · 保底加提成');
  expect(html).toContain('合同' + row.endTxt + '到期');
});

test('提成月结防双计：旺季只补交差额一笔，重复结算不重复扣', () => {
  const g = fresh();
  signBaseShare(g);
  // 对账月真实营收 ¥200,000：应交 16,800 + 200,000×6% = ¥28,800；
  // 已按固定租金交 ¥24,000，只补差额 ¥4,800，不是再交一整份
  ev(g, 'GAME.state.stores.list[0].revTotal += 200000;');
  adv(g, 30);
  const cash0 = cash(g);
  const tick = J(g, 'rentOpsTick()');
  expect(tick.settled).toBe(1);
  expect(tick.adjTotal).toBe(4800);
  expect(cash(g)).toBe(cash0 - 4800);
  const row = J(g, 'rentOpsView()').rows[0];
  expect(row.lastMonthRev).toBe(200000);
  expect(row.lastDue).toBe(28800);
  expect(row.lastAdj).toBe(4800);
  expect(J(g, 'rentOpsTick()').adjTotal).toBe(0); // 同一天重复调不重复扣
  expect(cash(g)).toBe(cash0 - 4800);
  // 淡季营收 ¥100,000：应交 16,800+6,000=¥22,800，差额退回 ¥1,200
  ev(g, 'GAME.state.stores.list[0].revTotal += 100000;');
  adv(g, 30);
  const cash1 = cash(g);
  expect(J(g, 'rentOpsTick()').adjTotal).toBe(-1200);
  expect(cash(g)).toBe(cash1 + 1200);
});

test('纯提成淡季少交与按季抽查：无保底提 9%，抽查账实相符不扣钱', () => {
  const g = fresh();
  const r = J(g, "rentOpsNegotiate(1, 'pureShare', {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(5000);
  expect(r.days).toBe(7);
  adv(g, 7);
  expect(J(g, 'rentOpsTick()').signed).toBe(1);
  const row0 = J(g, 'rentOpsView()').rows[0];
  expect(row0.mode).toBe('pureShare');
  expect(row0.baseMonthly).toBe(0);
  expect(row0.rate).toBe(0.09);
  // 月营收 ¥100,000 应交 ¥9,000，已交固定 ¥24,000，退回 ¥15,000
  ev(g, 'GAME.state.stores.list[0].revTotal += 100000;');
  adv(g, 30);
  const cash0 = cash(g);
  expect(J(g, 'rentOpsTick()').adjTotal).toBe(-15000);
  expect(cash(g)).toBe(cash0 + 15000);
  // 再过两个对账月（营收不动，应交 0、每月退 ¥24,000），满一季抽查
  adv(g, 60);
  const cash1 = cash(g);
  const tick = J(g, 'rentOpsTick()');
  expect(tick.settled).toBe(2);
  expect(tick.checks).toBe(1);
  expect(tick.adjTotal).toBe(-48000);
  expect(cash(g)).toBe(cash1 + 48000); // 抽查本身不扣钱
  expect(J(g, 'rentOpsView()').log.map(x => x.text).join('')).toContain('账实相符');
});

test('封顶：营收爆表月应交封顶固定月租 2.5 倍，不交天文数', () => {
  const g = fresh();
  const q = J(g, "rentOpsDueFor('baseShare', 16800, 0.06, 24000, 2000000)");
  expect(q.rawDue).toBe(136800);
  expect(q.due).toBe(60000); // 24,000 × 2.5
  expect(q.capped).toBe(true);
  expect(q.adj).toBe(36000);
  signBaseShare(g);
  ev(g, 'GAME.state.stores.list[0].revTotal += 2000000;');
  adv(g, 30);
  const cash0 = cash(g);
  const tick = J(g, 'rentOpsTick()');
  expect(tick.adjTotal).toBe(36000);
  expect(cash(g)).toBe(cash0 - 36000);
  expect(J(g, 'rentOpsView()').rows[0].lastDue).toBe(60000);
  expect(J(g, 'rentOpsView()').log[0].text).toContain('封顶');
});

test('把握中等商场还价：提成率多要一个点才签', () => {
  const g = fresh();
  const q = J(g, "rentOpsQuote(2, 'baseShare')");
  expect(q.score).toBe(54); // 营收撑得起但不算旺，商场要还价
  expect(q.outlook).toContain('还价');
  expect(J(g, "rentOpsNegotiate(2, 'baseShare', {})").ok).toBe(true);
  adv(g, 5);
  expect(J(g, 'rentOpsTick()').signed).toBe(1);
  const row = J(g, 'rentOpsView()').rows[1];
  expect(row.mode).toBe('baseShare');
  expect(row.baseMonthly).toBe(21000); // 30,000 × 七成
  expect(row.rate).toBeCloseTo(0.07, 10); // 6% 还价到 7%
  expect(J(g, 'rentOpsView()').log[0].text).toContain('还价');
});

test('弱店谈崩：谈判费花出去、合同没签、一个月冷却内拒绝零副作用', () => {
  const g = fresh();
  const q = J(g, "rentOpsQuote(3, 'baseShare')");
  expect(q.score).toBe(28);
  expect(q.outlook).toContain('不点头');
  const cash0 = cash(g);
  expect(J(g, "rentOpsNegotiate(3, 'baseShare', {})").ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 3000);
  adv(g, 5);
  const tick = J(g, 'rentOpsTick()');
  expect(tick.broken).toBe(1);
  expect(tick.signed).toBe(0);
  expect(J(g, 'rentOpsView()').rows[2].mode).toBe('fixed');
  expect(J(g, 'rentOpsView()').log[0].text).toContain('谈崩');
  const before = snap(g);
  const again = J(g, "rentOpsNegotiate(3, 'pureShare', {})");
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('谈崩');
  expect(snap(g)).toEqual(before);
  adv(g, 30); // 冷却过后可以再谈
  expect(J(g, "rentOpsQuote(3, 'baseShare')").can).toBe(true);
});

test('冷却与合同期：签下 90 天内不许改，期满前提前改付一个月保底违约金', () => {
  const g = fresh();
  signBaseShare(g);
  const before = snap(g);
  const tooSoon = J(g, "rentOpsNegotiate(1, 'pureShare', {})");
  expect(tooSoon.ok).toBe(false);
  expect(tooSoon.msg).toContain('不许改');
  expect(snap(g)).toEqual(before);
  adv(g, 91); // 过冷却、未到期：可谈，谈成付违约金 ¥16,800（一个月保底）
  const q = J(g, "rentOpsQuote(1, 'pureShare')");
  expect(q.can).toBe(true);
  expect(q.earlyFee).toBe(16800);
  expect(J(g, "rentOpsNegotiate(1, 'pureShare', {})").ok).toBe(true);
  adv(g, 7);
  const cash0 = cash(g);
  expect(J(g, 'rentOpsTick()').signed).toBe(1);
  expect(cash(g)).toBe(cash0 - 16800); // 违约金在谈成时付，只付一笔
  const row = J(g, 'rentOpsView()').rows[0];
  expect(row.mode).toBe('pureShare');
  expect(row.rate).toBe(0.09);
});

test('合同到期回固定：12 个对账月逐月结清，到期可免费重谈', () => {
  const g = fresh();
  signBaseShare(g);
  adv(g, 360); // 快进整份合同期，营收不动：每月应交保底 ¥16,800、退 ¥7,200
  const cash0 = cash(g); // 物业那摊的日界差额在推进时已结，这里只看本模块对账
  const tick = J(g, 'rentOpsTick()');
  expect(tick.settled).toBe(12);
  expect(tick.adjTotal).toBe(-86400);
  expect(tick.expired).toBe(1);
  expect(cash(g)).toBe(cash0 + 86400);
  expect(J(g, 'rentOpsView()').rows[0].mode).toBe('fixed');
  expect(J(g, 'rentOpsTick()').adjTotal).toBe(0); // 不重复结
  const q = J(g, "rentOpsQuote(1, 'baseShare')");
  expect(q.can).toBe(true);
  expect(q.earlyFee).toBe(0);
});

test('综合体与自有铺不谈提成：拒绝零副作用并说明白', () => {
  const g = fresh();
  const before = snap(g);
  const mall = J(g, "rentOpsNegotiate(4, 'pureShare', {})");
  expect(mall.ok).toBe(false);
  expect(mall.msg).toContain('综合体');
  const owned = J(g, "rentOpsNegotiate(5, 'baseShare', {})");
  expect(owned.ok).toBe(false);
  expect(owned.msg).toContain('自家');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.rentops')).toBeUndefined();
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行真扣', () => {
  const g = fresh(2000);
  const before = snap(g);
  const r = J(g, "rentOpsNegotiate(1, 'baseShare', {})");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, "rentOpsNegotiate(1, 'baseShare', {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const ok = J(g2, "rentOpsNegotiate(1, 'baseShare', { founderConfirmed: true })");
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(900000 - 3000);
});

test('坏档清洗与旧档兼容：原型键/天文数/假合同/重复谈判收回界内', () => {
  const g = fresh();
  ev(g, `rentOpsRestore(JSON.parse('{"v":9,"seq":1e9,"contracts":{' +
    '"__proto__":{"mode":"pureShare"},' +
    '"1":{"mode":"pureShare","fixedMonthly":1e12,"rate":9,"startDay":214,"endDay":574,"cycleStartDay":214,"revBase":-5},' +
    '"2":{"mode":"fixed","fixedMonthly":30000}},' +
    '"talks":[{"id":"a","storeId":"1","mode":"baseShare","dueDay":999999},' +
    '{"id":"b","storeId":"1","mode":"pureShare","dueDay":1},' +
    '{"id":"__proto__","storeId":"2","mode":"baseShare"}],' +
    '"failUntil":{"__proto__":1,"3":1e9},"stats":{"adjTotal":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.rentops');
  expect(Object.keys(st.contracts)).toEqual(['1']); // 假合同与原型键都不要
  expect(st.contracts['1'].fixedMonthly).toBe(5000000); // 天文数钳回界内
  expect(st.contracts['1'].rate).toBe(0.3);
  expect(st.talks.length).toBe(1); // 同店重复谈判只留一轮
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'rentOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.rentops')).toBeUndefined();
  expect(J(g, 'rentOpsView()').engaged).toBe(false);
  expect(ev(g, 'rentOpsHTML()')).toContain('门店租约');
});

test('文案只写游戏世界的事：租约卡摆清保底提成到期日，不出现实现说法与裸天数', () => {
  const g = fresh();
  signBaseShare(g);
  adv(g, 30);
  ev(g, 'GAME.state.stores.list[0].revTotal += 200000;');
  const html = ev(g, 'rentOpsHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('保底 ¥16,800');
  expect(html).toContain('月营收提 6%');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('data-ro-talk=');
  expect(html).toContain('上月营收 ¥200,000');
});
