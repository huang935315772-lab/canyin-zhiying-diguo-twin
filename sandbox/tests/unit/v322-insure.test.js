/* twin v3.22 · 雇主责任险与工伤理赔（insure-ops.js）：三档老板亲手
 * 定、保费按在职人数按月真扣、工伤风险读排班/疲劳/店况确定性判定、
 * 报案垫付与赔款分账防双计、未投保全额公司出、安全培训降风险；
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
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  load(g, 'insure-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 60, rating: 3.6, status: '营业中', seats: 60, staff: 12 },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 95, rating: 4.8, status: '营业中', seats: 60, staff: 8 }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.employees.list = [
    { status: '在职' }, { status: '在职' }, { status: '试用期' },
    { status: '在职' }, { status: '在职' }, { status: '离职' }
  ];
  GAME.state.storeops = { roster: { byStore: {
    1: { storeId: 1, mode: 'lean', sinceDay: 200, lastSettleDay: 214 }
  } } };
  GAME.state.sim2 = { emp3: { staff: { 1: [
    { fatigue: 80, satisfaction: 55 }, { fatigue: 80, satisfaction: 55 }
  ] } } };`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    insureops: (GAME.state.cross && GAME.state.cross.insureops) || null })`);
}
/* 广州1店精简排班+店员累+店况差，风险约 0.71%/天；确定性种子下
 * 214–304 天不出事，305 天切配轻伤（医药 ¥8,000、休养 5 天）。 */
function toInjuryDay(g) { adv(g, 90); } // 214 -> 304

test('开局零变化：看保险卡不落键不动账，未投保不扣保费、来客恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'insureOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.tier).toBe('none');
  expect(v.monthlyPremium).toBe(0);
  expect(v.insuredHeads).toBe(0);
  expect(v.heads).toEqual({ storeHeads: 20, hqHeads: 5, total: 25 });
  const html = ev(g, 'insureOpsHTML()');
  expect(html).toContain('● 当前档位');
  expect(html).toContain('未投保');
  expect(J(g, 'insureOpsTick()').claims).toEqual([]);
  expect(J(g, 'insureOpsEffect()').engaged).toBe(false);
  expect(ev(g, 'insureOpsTrafficFactor(1)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.insureops')).toBeUndefined();
  const kpis = J(g, 'insureOpsKpis()');
  expect(kpis[0]).toEqual(['雇主责任险', '未投保']);
  expect(kpis[2][1]).toBe('没人保着');
});

test('保费手算：基础档每人每月38、足额档72，按25人真扣，30天续保再扣', () => {
  const g = fresh();
  const v = J(g, 'insureOpsView()');
  expect(v.tiers.find(t => t.id === 'basic').monthly).toBe(38 * 25);
  expect(v.tiers.find(t => t.id === 'full').monthly).toBe(72 * 25);
  const r = J(g, "insureOpsSetTier('basic', {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(950);
  expect(r.heads).toBe(25);
  expect(cash(g)).toBe(500000 - 950);
  expect(J(g, 'insureOpsView()').insuredHeads).toBe(25);
  // 改档冷却 30 天：拒绝零副作用
  const before = snap(g);
  const blocked = J(g, "insureOpsSetTier('full', {})");
  expect(blocked.ok).toBe(false);
  expect(snap(g)).toEqual(before);
  // 30 天后续保真扣第二期
  adv(g, 30);
  const tick = J(g, 'insureOpsTick()');
  expect(tick.premiums).toBe(950);
  expect(cash(g)).toBe(500000 - 1900);
  expect(J(g, 'insureOpsView()').stats.premiumsPaid).toBe(1900);
  // 同日重复 tick 不重复扣
  expect(J(g, 'insureOpsTick()').premiums).toBe(0);
  expect(cash(g)).toBe(500000 - 1900);
});

test('续保现金不够保单停了并明说，不欠费、不假装还保着', () => {
  const g = fresh();
  J(g, "insureOpsSetTier('basic', {})");
  ev(g, 'GAME.state.money.cash = 100;');
  adv(g, 30);
  const tick = J(g, 'insureOpsTick()');
  expect(tick.lapsed).toBe(true);
  expect(cash(g)).toBe(100);
  const v = J(g, 'insureOpsView()');
  expect(v.tier).toBe('none');
  expect(v.insuredHeads).toBe(0);
  expect(v.log[0].text).toContain('保单先停了');
});

test('工伤确定性判定与基础档理赔分账：垫付整笔、赔款一处进账、净担差额', () => {
  const g = fresh();
  toInjuryDay(g);
  expect(J(g, "insureOpsSetTier('basic', {})").ok).toBe(true);
  const cashAfterPremium = cash(g);
  adv(g, 1); // 305 天出事
  const tick = J(g, 'insureOpsTick()');
  expect(tick.claims.length).toBe(1);
  expect(J(g, 'insureOpsTick()').claims).toEqual([]); // 同日不重复
  let v = J(g, 'insureOpsView()');
  expect(v.claims.length).toBe(1);
  const c = v.claims[0];
  expect(c.storeName).toBe('行无疆·广州1店');
  expect(c.roleName).toBe('切配员工');
  expect(c.sev).toBe(1);
  expect(c.medical).toBe(8000);
  expect(c.wageLoss).toBe(5 * 180);
  expect(c.total).toBe(8900);
  expect(c.tierAtEvent).toBe('basic');
  expect(c.expectedPayout).toBe((8000 - 2000) * 0.7); // 基础档只保医药那截
  expect(c.resting).toBe(true);
  // 休养人手紧只经一处轻微影响来客
  expect(ev(g, 'insureOpsTrafficFactor(1)')).toBeCloseTo(0.985, 6);
  expect(ev(g, 'insureOpsTrafficFactor(2)')).toBe(1);
  // 报案：公司先整笔垫付
  const r = J(g, `insureOpsReportClaim('${c.id}', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8900);
  expect(cash(g)).toBe(cashAfterPremium - 8900);
  const before = snap(g);
  expect(J(g, `insureOpsReportClaim('${c.id}', {})`).ok).toBe(false); // 已报案不重复垫
  expect(snap(g)).toEqual(before);
  // 核定 5 天后赔款进现金一处
  adv(g, 5);
  const tick2 = J(g, 'insureOpsTick()');
  expect(tick2.payouts).toBe(4200);
  expect(cash(g)).toBe(cashAfterPremium - 8900 + 4200);
  expect(J(g, 'insureOpsTick()').payouts).toBe(0); // 不重复入账
  v = J(g, 'insureOpsView()');
  expect(v.claims[0].status).toBe('settled');
  expect(v.claims[0].companyNet).toBe(8900 - 4200);
  expect(v.stats.paidTotal).toBe(8900);
  expect(v.stats.payoutTotal).toBe(4200);
  expect(ev(g, 'insureOpsTrafficFactor(1)')).toBe(1); // 已返岗
});

test('足额档保误工与法律费用，赔款封顶；未投保赔款为零', () => {
  const g = fresh();
  // 手算：医药20000+误工2520+法律3000，足额扣免赔1000后九成
  expect(ev(g, "_ioPayoutOf('full', 20000, 2520, 3000)")).toBe(Math.round((25520 - 1000) * 0.9));
  // 基础档只保医药：(20000-2000)*0.7
  expect(ev(g, "_ioPayoutOf('basic', 20000, 2520, 3000)")).toBe(12600);
  expect(ev(g, "_ioPayoutOf('none', 20000, 2520, 3000)")).toBe(0);
  expect(ev(g, "_ioPayoutOf('full', 900000, 0, 0)")).toBe(150000); // 封顶
  expect(ev(g, "_ioPayoutOf('basic', 1000, 0, 0)")).toBe(0); // 没过免赔额
  // 同一起工伤投足额档：赔回更多、净担更少
  toInjuryDay(g);
  J(g, "insureOpsSetTier('full', {})");
  adv(g, 1);
  J(g, 'insureOpsTick()');
  const c = J(g, 'insureOpsView()').claims[0];
  expect(c.expectedPayout).toBe(Math.round((8900 - 1000) * 0.9));
});

test('未投保工伤整笔公司出：没动过保险也会出事落账，赔付后了结', () => {
  const g = fresh();
  toInjuryDay(g);
  adv(g, 1);
  const tick = J(g, 'insureOpsTick()'); // 未投保、没落过键，出事才落账
  expect(tick.claims.length).toBe(1);
  const c = J(g, 'insureOpsView()').claims[0];
  expect(c.tierAtEvent).toBe('none');
  expect(c.expectedPayout).toBe(0);
  const cash0 = cash(g);
  const r = J(g, `insureOpsReportClaim('${c.id}', {})`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 8900);
  const v = J(g, 'insureOpsView()');
  expect(v.claims[0].status).toBe('settled');
  expect(v.claims[0].companyNet).toBe(8900);
  expect(v.stats.payoutTotal).toBe(0);
});

test('风险读真实状态：精简排班、疲劳高、店况差都升风险', () => {
  const g = fresh();
  const lean = J(g, 'insureOpsRiskOf(1)');
  expect(lean.roster).toBe('lean');
  expect(lean.avgFatigue).toBe(80);
  expect(lean.p).toBeCloseTo(0.0009 * 2.2 * 2 * 1.8, 8);
  expect(lean.reasons.join()).toContain('精简排班');
  const good = J(g, 'insureOpsRiskOf(2)');
  expect(good.p).toBeLessThan(lean.p / 5);
  ev(g, `GAME.state.storeops.roster.byStore[1].mode = 'full';
    GAME.state.sim2.emp3.staff[1] = [{ fatigue: 20, satisfaction: 80 }];
    GAME.state.stores.list[0].health = 95;`);
  const calmed = J(g, 'insureOpsRiskOf(1)');
  expect(calmed.p).toBeLessThan(lean.p / 5);
});

test('安全培训真扣钱等两天，办完三个月风险降，台账留记录', () => {
  const g = fresh();
  const p0 = J(g, 'insureOpsRiskOf(1)').p;
  const r = J(g, 'insureOpsTrain(1, {})');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(3500); // 2500 + 12人×80，凑整百
  expect(cash(g)).toBe(500000 - 3500);
  const before = snap(g);
  expect(J(g, 'insureOpsTrain(1, {})').ok).toBe(false); // 正在办拒绝零副作用
  expect(snap(g)).toEqual(before);
  adv(g, 2);
  const tick = J(g, 'insureOpsTick()');
  expect(tick.trainingsDone).toBe(1);
  const p1 = J(g, 'insureOpsRiskOf(1)').p;
  expect(p1).toBeCloseTo(p0 * 0.45, 8);
  const row = J(g, 'insureOpsView()').stores.find(s => s.storeId === 1);
  expect(row.trainCount).toBe(1);
  expect(row.trainedUntil).toBe(214 + 2 + 90);
  expect(J(g, 'insureOpsTrain(1, {})').ok).toBe(false); // 规矩还热着不重复花钱
});

test('跳天不漏不重：一次跳到出事那天只判一起，重复 tick 不重复', () => {
  const g = fresh();
  J(g, 'insureOpsTrain(1, {})'); // 先落账，之后跳天逐天补判
  adv(g, 91); // 214 -> 305
  const tick = J(g, 'insureOpsTick()');
  expect(tick.trainingsDone).toBe(1);
  expect(tick.claims.length).toBe(1);
  expect(J(g, 'insureOpsView()').claims.length).toBe(1);
  expect(J(g, 'insureOpsTick()').claims).toEqual([]);
  expect(J(g, 'insureOpsView()').claims.length).toBe(1);
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行真扣', () => {
  const g = fresh(100);
  const before = snap(g);
  const r = J(g, "insureOpsSetTier('basic', {})"); // 首期 950，现金只有 100
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.insureops')).toBeUndefined();

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, "insureOpsSetTier('full', {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const ok = J(g2, "insureOpsSetTier('full', { founderConfirmed: true })");
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(500000 - 1800);
});

test('坏档清洗与旧档兼容：原型键/天文数/重复单收回界内，旧档无键照常打开', () => {
  const g = fresh();
  ev(g, `insureOpsRestore(JSON.parse('{"v":9,"seq":1e9,"tier":"bogus","lastRiskDay":999999,' +
    '"claims":[' +
    '{"id":"a","storeId":1,"sev":9,"eventDay":200,"medical":1e9,"wageLoss":900,"legal":0,"tierAtEvent":"basic","expectedPayout":1e9,"status":"pending","restUntilDay":205},' +
    '{"id":"a","storeId":1,"eventDay":200,"status":"pending"},' +
    '{"id":"b","storeId":1,"eventDay":200,"status":"pending"},' +
    '{"id":"__proto__","storeId":1,"eventDay":201,"status":"pending"}],' +
    '"trainJobs":[{"id":"t","storeId":"__proto__","dueDay":220}],' +
    '"trainings":{"__proto__":{"lastDay":1},"1":{"lastDay":200,"protectUntilDay":290,"count":2},"x":{"lastDay":1}},' +
    '"stats":{"premiumsPaid":1e12},"log":"坏"}'));`);
  const v = J(g, 'insureOpsView()');
  expect(v.tier).toBe('none');
  expect(v.claims.length).toBe(1); // 同店同日只留一单
  expect(v.claims[0].sev).toBe(3);
  expect(v.claims[0].expectedPayout).toBe(80000); // 基础档封顶钳回
  expect(ev(g, 'GAME.state.cross.insureops.trainJobs.length')).toBe(0);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'insureOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.insureops')).toBeUndefined();
  expect(J(g, 'insureOpsView()').engaged).toBe(false);
  expect(ev(g, 'insureOpsHTML()')).toContain('雇主责任险与工伤理赔');
});

test('文案只写游戏世界的事：保险卡不出现实现说法，按钮够大、选中不只靠颜色', () => {
  const g = fresh();
  J(g, "insureOpsSetTier('basic', {})");
  const html = ev(g, 'insureOpsHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  expect(html).toContain('● 当前档位');
  expect(html).toContain('data-io-tier=');
  expect(html).toContain('data-io-train=');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('行无疆·广州1店');
});
