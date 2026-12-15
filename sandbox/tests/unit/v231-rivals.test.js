/* twin v2.31 · 竞争深水区：对手联盟 / 行业协会 / 行业峰会
 * （sandbox/competition/rivals.js st.industry）。
 * 覆盖：默认零变化 / 联盟触发与压力进客流、供应成本真扣 / 差异化与正面应战 /
 * 逐个分化瓦解 / 入会扣费 / 标准提案表决与合规成本、不达标多交、整改 /
 * 评级荣誉进口碑 / 峰会参会结算（情报、人脉、加盟线索到账、曝光）与缺席边缘化 /
 * 旧档补齐与存档往返 / 界面区块与文案。加载同 v221-rivals.test.js。 */
import { test, expect } from 'vitest';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

function setup(g) {
  ev(g, `(function(){
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', lat: 23.117, lng: 113.325, health: 90, revenue: 9000, seats: 80 },
      { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '快餐', lat: 23.095, lng: 113.317, health: 88, revenue: 7000, seats: 60 },
      { id: 3, name: '行无疆·江南西店', city: '广州', zone: '江南西商圈', kind: '粤菜', lat: 23.095, lng: 113.265, health: 85, revenue: 6000, seats: 70 },
      { id: 4, name: '行无疆·体育西店', city: '广州', zone: '体育西商圈', kind: '茶楼', lat: 23.135, lng: 113.325, health: 82, revenue: 5000, seats: 60 },
      { id: 5, name: '行无疆·远郊店', city: '广州', zone: '科学城', kind: '粉面', lat: 23.217, lng: 113.525, health: 92, revenue: 9999, seats: 80 }
    ];
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.money.cash = 2000000;
  })()`);
}
function fresh(isolate = true) {
  const g = createGameWithNewMods(); setup(g); ev(g, 'rivalState()');
  if (isolate) ev(g, `rivalState().unlock = { promo: 9999, open: 214, site: 9999, poach: 9999, finance: 9999, dish: 9999 };`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function part(g, storeId, day, kind) {
  return J(g, `rivalPressureParts(GAME.state.stores.list.filter(s=>s.id===${storeId})[0], ${day})`).filter(x => x.kind === kind)[0] || null;
}
function formAlliance(g) {
  ev(g, 'GAME.state.stores.total = 80; GAME.state.stores.gz = 12; GAME.state.time.day = 215;');
  ev(g, 'rivalDayTick(215)');
  return J(g, 'rivalState().industry.alliance');
}

/* ================= 默认零变化 ================= */

test('默认开局零变化：未结盟、未入会、无生效标准、峰会未到，客流与现金与 v2.30 一致', () => {
  const g = fresh(false);
  const d = J(g, 'rivalIndustryData()');
  expect(d.alliance).toBe(null);
  expect(d.assoc.member).toBe(false);
  expect(d.assoc.standards.length).toBe(0);
  expect(d.summit.invite).toBe(null);
  expect(d.dailyCost.total).toBe(0);
  expect(d.trigger.met).toBe(false); // 68 店 / 广州 8 家 / 份额 8/(8+51)≈13.6%
  expect(d.trigger.share).toBeCloseTo(0.136, 3);
  // 客流压力只有既有来源，没有联盟/峰会/荣誉项
  const kinds = J(g, `rivalPressureParts(GAME.state.stores.list[1], 214)`).map(p => p.kind);
  expect(kinds).not.toContain('alliance');
  expect(kinds).not.toContain('summit-missed');
  expect(kinds).not.toContain('assoc-honor');
  const before = cash(g);
  ev(g, 'rivalDayTick(220)');
  expect(cash(g)).toBe(before); // 日推进不扣一分钱
  expect(J(g, 'rivalState().industry.alliance')).toBe(null);
});

/* ================= 对手联盟 ================= */

test('联盟触发：扩张到 80 店后三家结盟，压力进客流、供应链施压按日真扣、成员烧自己的钱', () => {
  const g = fresh();
  expect(J(g, 'rivalAllianceTrigger()').met).toBe(false);
  const before = cash(g);
  const al = formAlliance(g);
  expect(al.state).toBe('围剿中');
  expect(al.members.length).toBe(3);
  expect(al.members).toEqual(['weixiansheng', 'laoguang', 'yuechen']); // 按进攻性取前三
  expect(al.endDay).toBe(215 + 44);
  // 联合促销 + 选址围堵进客流：(1-0.054)×(1-0.024)-0.005 ≈ 0.918
  const p = part(g, 1, 215, 'alliance');
  expect(p).not.toBe(null);
  expect(p.factor).toBeCloseTo(0.9183, 3);
  expect(p.note).toContain('结盟');
  // 供应链施压：140 × 广州 12 家 × (3/3) = 1680/日，结盟当天就扣
  expect(J(g, 'rivalIndustryDailyCost(215)').alliance).toBe(1680);
  expect(cash(g)).toBe(before - 1680);
  // 成员各烧 ¥3,500
  expect(ev(g, `rivalState().settleLog.filter(e=>e.kind==='alliance-burn').length`)).toBe(3);
  // 进行中动作与威胁等级都看得见
  expect(J(g, 'rivalActiveActions()').some(a => a.kind === 'alliance')).toBe(true);
  expect(ev(g, `rivalThreatOf(rivalState(), 'weixiansheng')`)).toBe('高');
  // 次日继续扣
  ev(g, 'rivalDayTick(216)');
  expect(cash(g)).toBe(before - 3360);
});

test('联盟应对：差异化真扣 ¥60,000 且压力大减；正面应战更贵、对方多烧钱、心更不齐', () => {
  const g = fresh();
  formAlliance(g);
  const f0 = part(g, 1, 215, 'alliance').factor;
  const before = cash(g);
  const r = J(g, `GAME.mut.rivals.allianceCounter('differentiate')`);
  expect(r.ok).toBe(true); expect(r.cost).toBe(60000); expect(r.endDay).toBe(215 + 13);
  expect(cash(g)).toBe(before - 60000);
  const f1 = part(g, 1, 215, 'alliance').factor;
  expect(f1).toBeCloseTo(1 - (1 - f0) * 0.35, 3); // 压力只剩 35%
  expect(f1).toBeGreaterThan(0.97);
  // 到期失效
  expect(part(g, 1, 229, 'alliance').factor).toBeCloseTo(f0, 3);
  // 正面应战
  const g2 = fresh();
  formAlliance(g2);
  const cohesion0 = ev(g2, 'rivalState().industry.alliance.cohesion');
  const r2 = J(g2, `rivalAllianceCounter('frontal')`);
  expect(r2.ok).toBe(true); expect(r2.cost).toBe(90000);
  expect(ev(g2, 'rivalState().industry.alliance.cohesion')).toBe(cohesion0 - 10);
  const f2 = part(g2, 1, 215, 'alliance').factor;
  expect(f2).toBeCloseTo(1 - (1 - f0) * 0.55, 3);
  // 应战期间成员每天多烧 ¥8,000
  ev(g2, 'rivalDayTick(216)');
  const burns = J(g2, `rivalState().settleLog.filter(e=>e.kind==='alliance-burn' && e.day===216)`);
  expect(burns.length).toBe(3);
  expect(burns[0].amount).toBe(-11500);
  // 没联盟时不花冤枉钱
  const g3 = fresh();
  expect(J(g3, `rivalAllianceCounter('differentiate')`).ok).toBe(false);
  expect(cash(g3)).toBe(2000000);
});

test('逐个分化：谈走一家压力变小、冷却 7 天，谈到只剩一家联盟瓦解且 60 天内不再结盟', () => {
  const g = fresh();
  formAlliance(g);
  const f0 = part(g, 1, 215, 'alliance').factor;
  const price = ev(g, `rivalAllianceSplitPrice('weixiansheng')`);
  expect(price).toBe(60000 + 80 * 500 + 90 * 300); // 127,000
  const before = cash(g);
  const r = J(g, `GAME.mut.rivals.allianceSplit('weixiansheng')`);
  expect(r.ok).toBe(true); expect(r.cost).toBe(price); expect(r.membersLeft).toBe(2);
  expect(cash(g)).toBe(before - price);
  const f1 = part(g, 1, 215, 'alliance').factor;
  expect(f1).toBeGreaterThan(f0); // 两家联手比三家轻
  // 冷却内谈第二家被拒、零扣款
  const again = J(g, `rivalAllianceSplit('laoguang')`);
  expect(again.ok).toBe(false); expect(again.cooldownDays).toBe(7);
  expect(cash(g)).toBe(before - price);
  // 7 天后谈走第二家 → 只剩一家，联盟瓦解
  ev(g, 'GAME.state.time.day = 222');
  const r2 = J(g, `rivalAllianceSplit('laoguang')`);
  expect(r2.ok).toBe(true); expect(r2.dissolved).toBe(true);
  expect(ev(g, 'rivalState().industry.alliance.state')).toBe('已瓦解');
  expect(part(g, 1, 222, 'alliance')).toBe(null);
  expect(J(g, 'rivalIndustryDailyCost(222)').alliance).toBe(0);
  // 冷却期内扩张条件仍满足也不再结盟
  ev(g, 'rivalDayTick(230)');
  expect(ev(g, 'rivalState().industry.alliance.state')).toBe('已瓦解');
  expect(ev(g, 'rivalState().industry.allianceFormed')).toBe(1);
});

test('联盟存续期：45 天到期自动散伙；现金不够时供应成本记欠账、现金回来先补', () => {
  const g = fresh();
  formAlliance(g);
  ev(g, 'rivalDayTick(260)'); // endDay=259，260 散伙
  expect(ev(g, 'rivalState().industry.alliance.state')).toBe('已瓦解');
  expect(part(g, 1, 260, 'alliance')).toBe(null);

  const g2 = fresh();
  formAlliance(g2);
  ev(g2, 'GAME.state.money.cash = 0');
  ev(g2, 'rivalDayTick(216)');
  expect(ev(g2, 'rivalState().industry.assoc.arrears')).toBe(1680);
  ev(g2, 'GAME.state.money.cash = 100000');
  ev(g2, 'rivalDayTick(217)'); // 先补 1680 欠账，再付当天 1680
  expect(ev(g2, 'rivalState().industry.assoc.arrears')).toBe(0);
  expect(cash(g2)).toBe(100000 - 3360);
});

/* ================= 行业协会 ================= */

test('入会真扣年费（¥30,000 + ¥250×68 店），重复入会拒绝，退会后无投票权', () => {
  const g = fresh();
  expect(ev(g, 'rivalAssocFee()')).toBe(47000);
  const before = cash(g);
  const r = J(g, 'GAME.mut.rivals.assocJoin()');
  expect(r.ok).toBe(true); expect(r.cost).toBe(47000); expect(r.paidUntil).toBe(214 + 364);
  expect(cash(g)).toBe(before - 47000);
  expect(J(g, 'rivalAssocJoin()').ok).toBe(false);
  expect(cash(g)).toBe(before - 47000);
  // 非会员不能提案/投票
  const g2 = fresh();
  expect(J(g2, `rivalAssocPropose('food')`).ok).toBe(false);
  expect(J(g2, `rivalAssocVote('std-x', 'yes')`).ok).toBe(false);
  // 现金不够入不了会
  ev(g2, 'GAME.state.money.cash = 10000');
  const poor = J(g2, 'rivalAssocJoin()');
  expect(poor.ok).toBe(false); expect(poor.reason).toContain('还差 ¥37,000');
  expect(ev(g2, 'rivalState().industry.assoc.member')).toBe(false);
  // 退会
  expect(J(g, 'rivalAssocLeave()').ok).toBe(true);
  expect(ev(g, 'rivalState().industry.assoc.member')).toBe(false);
});

test('标准表决：提案食安标准 4:1 通过，7 天后生效，合规成本按日真扣（¥35×68 店）', () => {
  const g = fresh();
  J(g, 'rivalAssocJoin()');
  const r = J(g, `GAME.mut.rivals.assocPropose('food')`);
  expect(r.ok).toBe(true);
  expect(r.standard.state).toBe('表决中');
  expect(r.standard.deadlineDay).toBe(221);
  expect(r.standard.votes.player).toBe('yes');
  // 表决期间不能再提第二项
  expect(J(g, `rivalAssocPropose('service')`).ok).toBe(false);
  ev(g, 'rivalDayTick(221)');
  const s = J(g, 'rivalState().industry.assoc.standards[0]');
  expect(s.state).toBe('已通过');
  expect(s.yes).toBe(4); expect(s.no).toBe(1); // 粤陈记/老广记/点都德式茶楼 + 我们，味先生反对
  expect(s.effectiveDay).toBe(228);
  // 生效前不扣钱
  expect(J(g, 'rivalIndustryDailyCost(227)').standards).toBe(0);
  const before = cash(g);
  ev(g, 'rivalDayTick(228)');
  expect(ev(g, 'rivalState().industry.assoc.standards[0].state')).toBe('已生效');
  expect(cash(g)).toBe(before - 2380); // 35 × 68，已达标无罚金
  ev(g, 'rivalDayTick(229)');
  expect(cash(g)).toBe(before - 4760);
});

test('标准表决：用工标准 1:4 没通过不扣钱；服务标准靠我们一票过线，投反对就过不了', () => {
  const g = fresh();
  J(g, 'rivalAssocJoin()');
  J(g, `rivalAssocPropose('labor')`);
  ev(g, 'rivalDayTick(221)');
  const s = J(g, 'rivalState().industry.assoc.standards[0]');
  expect(s.state).toBe('未通过');
  expect(s.yes).toBe(1); expect(s.no).toBe(4);
  expect(J(g, 'rivalIndustryDailyCost(230)').total).toBe(0);

  const g2 = fresh();
  J(g2, 'rivalAssocJoin()');
  const r = J(g2, `rivalAssocPropose('service')`);
  ev(g2, 'rivalDayTick(221)');
  const s2 = J(g2, 'rivalState().industry.assoc.standards[0]');
  expect(s2.state).toBe('已通过'); // 我们 + 粤陈记 + 点都德式茶楼 = 3 票
  expect(s2.yes).toBe(3);

  const g3 = fresh();
  J(g3, 'rivalAssocJoin()');
  const r3 = J(g3, `rivalAssocPropose('service')`);
  const v = J(g3, `GAME.mut.rivals.assocVote('${r3.standard.id}', 'no')`);
  expect(v.ok).toBe(true);
  ev(g3, 'rivalDayTick(221)');
  const s3 = J(g3, 'rivalState().industry.assoc.standards[0]');
  expect(s3.state).toBe('未通过'); // 改投反对后 2:3
  expect(s3.yes).toBe(2); expect(s3.no).toBe(3);
});

test('不达标多交一笔、非会员合规更贵；做整改真扣钱后达标', () => {
  const g = fresh();
  ev(g, 'GAME.state.stores.list.forEach(s => { s.health = 60; });');
  J(g, 'rivalAssocJoin()');
  J(g, `rivalAssocPropose('food')`);
  ev(g, 'rivalDayTick(228)'); // 表决 221 通过、228 生效
  const cost = J(g, 'rivalIndustryDailyCost(228)');
  expect(cost.standards).toBe(2380);
  expect(cost.penalty).toBe(Math.round(2380 * 0.6)); // 健康 60+会员 3 < 80，不达标
  // 整改：¥25,000 + ¥500×68 = ¥59,000，90 天内达标
  const before = cash(g);
  const r = J(g, `GAME.mut.rivals.assocComply('food')`);
  expect(r.ok).toBe(true); expect(r.cost).toBe(59000);
  expect(cash(g)).toBe(before - 59000);
  expect(J(g, 'rivalIndustryDailyCost(228)').penalty).toBe(0);
  expect(J(g, `rivalAssocComply('food')`).ok).toBe(false); // 有效期内不重复花钱
  // 非会员：同一标准合规成本 ×1.2
  J(g, 'rivalAssocLeave()');
  expect(J(g, 'rivalIndustryDailyCost(228)').standards).toBe(Math.round(2380 * 1.2));
});

test('评级与荣誉：申请评级真扣 ¥8,000，五星拿荣誉牌子，口碑冲击进顾客域，荣誉期客流微涨', () => {
  const g = fresh();
  ev(g, 'custState()');
  J(g, 'rivalAssocJoin()');
  const before = cash(g);
  const r = J(g, 'GAME.mut.rivals.assocEvaluateRating()');
  expect(r.ok).toBe(true); expect(r.cost).toBe(8000);
  expect(cash(g)).toBe(before - 8000);
  // 平均健康 87.4×0.65 + 无生效标准合规满分 25 + 会员 10 ≈ 92
  expect(r.score).toBeGreaterThanOrEqual(88);
  expect(r.rating).toBe('五星');
  expect(r.honor).toBe('食品安全示范单位');
  expect(ev(g, 'custState().pending.length')).toBeGreaterThan(0); // 口碑冲击入队
  const p = part(g, 1, 214, 'assoc-honor');
  expect(p.factor).toBeCloseTo(1.003, 4);
  // 冷却内不能重复申请
  expect(J(g, 'rivalAssocEvaluateRating(true)').ok).toBe(false);
  expect(cash(g)).toBe(before - 8000);
  // 非会员不能评级
  const g2 = fresh();
  expect(J(g2, 'rivalAssocEvaluateRating(true)').ok).toBe(false);
});

/* ================= 行业峰会 ================= */

test('峰会参会结算：报名真扣费，开会得情报与人脉、曝光进口碑与客流，加盟线索 14 天后到账', () => {
  const g = fresh();
  ev(g, 'custState(); rivalState().industry.summit.nextDay = 228;');
  ev(g, 'rivalDayTick(215)'); // 邀请函提前 14 天到
  expect(ev(g, 'rivalState().industry.summit.invite.state')).toBe('待回复');
  // 非会员冠名赞助 ¥100,000×1.5
  expect(ev(g, `rivalSummitTierCost('sponsor')`)).toBe(150000);
  const before = cash(g);
  const r = J(g, `GAME.mut.rivals.summitRegister('sponsor')`);
  expect(r.ok).toBe(true); expect(r.cost).toBe(150000);
  expect(cash(g)).toBe(before - 150000);
  ev(g, 'rivalDayTick(228)'); // 开会结算
  const s = J(g, 'rivalState().industry.summit');
  expect(s.attended).toBe(1);
  expect(s.intel.length).toBeGreaterThanOrEqual(4); // 三家动向 + 联盟风险
  expect(s.contacts.length).toBe(1);
  expect(s.leads.length).toBe(1);
  expect(s.leads[0].amount).toBe(60000);
  expect(ev(g, 'custState().pending.length')).toBeGreaterThan(0);
  const p = part(g, 1, 228, 'summit-exposure');
  expect(p.factor).toBeCloseTo(1.01, 4);
  expect(s.nextDay).toBe(228 + 90);
  // 加盟线索 14 天后签约到账
  const beforeLead = cash(g);
  ev(g, 'rivalDayTick(242)');
  expect(cash(g)).toBe(beforeLead + 60000);
  expect(ev(g, 'rivalState().industry.summit.leads[0].state')).toBe('已签约');
});

test('峰会会员价与档位：会员参会 ¥15,000；不回邀请被边缘化 30 天客流打折，婉拒打折更轻', () => {
  const g = fresh();
  J(g, 'rivalAssocJoin()');
  expect(ev(g, `rivalSummitTierCost('attend')`)).toBe(15000);
  expect(ev(g, `rivalSummitTierCost('speech')`)).toBe(40000);
  ev(g, 'rivalState().industry.summit.nextDay = 228;');
  ev(g, 'rivalDayTick(215)');
  const r = J(g, `rivalSummitRegister('attend')`);
  expect(r.ok).toBe(true); expect(r.cost).toBe(15000);
  ev(g, 'rivalDayTick(228)');
  expect(ev(g, 'rivalState().industry.summit.attended')).toBe(1);
  expect(part(g, 1, 228, 'summit-missed')).toBe(null);

  // 不回邀请：边缘化 0.99 持续 30 天
  const g2 = fresh();
  ev(g2, 'rivalState().industry.summit.nextDay = 221;');
  ev(g2, 'rivalDayTick(215)');
  expect(ev(g2, 'rivalState().industry.summit.invite.state')).toBe('待回复');
  ev(g2, 'rivalDayTick(221)');
  expect(ev(g2, 'rivalState().industry.summit.missed')).toBe(1);
  expect(part(g2, 1, 221, 'summit-missed').factor).toBeCloseTo(0.99, 4);
  expect(part(g2, 1, 250, 'summit-missed').factor).toBeCloseTo(0.99, 4);
  expect(part(g2, 1, 251, 'summit-missed')).toBe(null);

  // 婉拒：0.995 持续 14 天
  const g3 = fresh();
  ev(g3, 'rivalState().industry.summit.nextDay = 221;');
  ev(g3, 'rivalDayTick(215)');
  expect(J(g3, 'rivalSummitDecline()').ok).toBe(true);
  ev(g3, 'rivalDayTick(221)');
  expect(part(g3, 1, 221, 'summit-missed').factor).toBeCloseTo(0.995, 4);
  expect(part(g3, 1, 235, 'summit-missed')).toBe(null);
});

/* ================= 界面 / 存档 ================= */

test('界面：竞品情报有「联盟与协会」区块，状态威胁应对按钮摆明，文案无架构词', () => {
  const g = fresh();
  let html = ev(g, 'rivalIntelHTML()');
  expect(html).toContain('联盟与协会');
  expect(html).toContain('同行还没结盟');
  expect(html).toContain("rivalIndustryClick('join','')");
  expect(html).toContain('加入协会 · 年费 ¥47,000');
  expect(html).toContain('下一次行业峰会');
  formAlliance(g);
  J(g, 'rivalAssocJoin()');
  ev(g, 'rivalState().industry.summit.nextDay = 230;');
  ev(g, 'rivalDayTick(216)');
  html = ev(g, 'rivalIntelHTML()');
  expect(html).toContain('结了盟');
  expect(html).toContain("rivalIndustryClick('differentiate','')");
  expect(html).toContain("rivalIndustryClick('frontal','')");
  expect(html).toContain("rivalIndustryClick('split','weixiansheng')");
  expect(html).toContain("rivalIndustryClick('propose','food')");
  expect(html).toContain("rivalIndustryClick('summit','sponsor')");
  expect(html).toContain("rivalIndustryClick('decline','')");
  // 应对建议行也带联盟/峰会条目
  const sug = J(g, 'rivalSuggestions()');
  expect(sug.some(x => x.title.includes('结了盟'))).toBe(true);
  expect(sug.some(x => x.title.includes('行业峰会'))).toBe(true);
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'GOAP', 'Utility AI', 'LLM', '三层架构']) {
    expect(html).not.toContain(banned);
  }
});

test('存档往返与旧档补齐：industry 随 rivals 域克隆后仍生效；删掉 industry 自动补齐且零变化', () => {
  const g = fresh();
  formAlliance(g);
  J(g, 'rivalAssocJoin()');
  J(g, `rivalAssocPropose('food')`);
  const f0 = part(g, 1, 215, 'alliance').factor;
  ev(g, 'GAME.state.rivals = JSON.parse(JSON.stringify(GAME.state.rivals)); rivalSyncBIZ();');
  expect(part(g, 1, 215, 'alliance').factor).toBeCloseTo(f0, 4);
  expect(ev(g, 'rivalState().industry.assoc.member')).toBe(true);
  expect(ev(g, 'rivalState().industry.assoc.standards[0].state')).toBe('表决中');
  // 旧档：没有 industry 字段 → 补齐为未结盟未入会，压力项消失、每日成本为零
  ev(g, 'delete GAME.state.rivals.industry;');
  const ind = J(g, 'rivalState().industry');
  expect(ind.alliance).toBe(null);
  expect(ind.assoc.member).toBe(false);
  expect(ind.summit.invite).toBe(null);
  expect(part(g, 1, 215, 'alliance')).toBe(null);
  expect(J(g, 'rivalIndustryDailyCost(215)').total).toBe(0);
});
