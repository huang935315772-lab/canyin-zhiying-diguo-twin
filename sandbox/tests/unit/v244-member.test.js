/* twin v2.44 · 会员深化（sandbox/member/member.js）。
 * 分等级招呼规矩 / 门店会员群 / 每月会员日 / 认真请老会员回来：
 * 默认全关开局零变化，四件事只算增量真账、券只按真回来的人算、
 * 同一批人不重复算。加载方式同 v224-memberchurn.test.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
const MEMB_SRC = fs.readFileSync(path.join(SB, 'member', 'member.js'), 'utf8');
function newGame() {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  runInContext(MEMB_SRC, g, { filename: 'member.js' });
  ev(g, 'memberState()');
  return g;
}
function richGame() {
  const g = newGame();
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', health: 88, revenue: 9000, seats: 80 },
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '珠江新城', kind: '快餐', health: 86, revenue: 7000, seats: 60 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', health: 87, revenue: 8000, seats: 70 }
  ]; GAME.mut.money.earn(10000000, '会员深化深测注资'); memberDayTick(membDay());`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function snap(g) {
  return ev(g, 'JSON.stringify({ m: GAME.state.member, cash: GAME.state.money.cash })');
}
function advance(g, days) {
  ev(g, `GAME.state.time.day += ${days}; memberDayTick(membDay());`);
}
function cash(g) { return ev(g, 'GAME.sel.cash()'); }
function deepTotals(g) { return J(g, 'memberState().deep.totals'); }

test('默认全关开局零变化；旧档缺字段与坏字段自愈', () => {
  const g = richGame();
  const cash0 = cash(g);
  expect(deepTotals(g)).toEqual({ spend: 0, cost: 0, coupon: 0, food: 0, concession: 0, netCash: 0, returned: 0, runs: 0 });
  expect(ev(g, 'MEMB_TIERS.every(function(t){ return !memberState().deep.auto.rules[t].enabled; })')).toBe(true);
  expect(ev(g, 'memberState().deep.memberDay.enabled')).toBe(false);
  expect(ev(g, 'Object.keys(memberState().deep.groups.byKey).length')).toBe(0);
  advance(g, 5);
  expect(cash(g)).toBe(cash0);
  expect(deepTotals(g).netCash).toBe(0);
  // 旧档没有 deep：补默认值，不动现金与会员总数
  ev(g, 'delete GAME.state.member.deep; memberState();');
  expect(ev(g, 'memberState().deep.memberDay.dayOfMonth')).toBe(18);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.sel.memberTotal()')).toBe(124380);
  // 坏字段修回默认，已定的规矩不被抹掉
  ev(g, `memberState().deep.auto.rules.gold.enabled = true;
    memberState().deep.auto.rules.gold.freqDays = 999;
    memberState().deep.auto.rules.gold.trigger = '乱来';
    memberState().deep.memberDay.dayOfMonth = 99;
    memberState().deep.groups.byKey = { bad: null };
    memberState();`);
  expect(ev(g, 'memberState().deep.auto.rules.gold.enabled')).toBe(true);
  expect(ev(g, 'memberState().deep.auto.rules.gold.freqDays')).toBe(7);
  expect(ev(g, 'memberState().deep.auto.rules.gold.trigger')).toBe('quiet');
  expect(ev(g, 'memberState().deep.memberDay.dayOfMonth')).toBe(18);
  expect(ev(g, 'Object.keys(memberState().deep.groups.byKey).length')).toBe(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('分等级招呼：按规矩自己跑、真扣真进、隔几天才跑下一轮、能暂停', () => {
  const g = richGame();
  const plan0 = J(g, 'membAutoPlan("gold")');
  expect(plan0.targeted).toBeGreaterThan(0);
  expect(plan0.returned).toBeGreaterThan(0);
  expect(J(g, 'GAME.mut.member.autoSet("gold", { trigger: "quiet", freqDays: 7, budgetCap: 6000, enabled: true })').ok).toBe(true);
  const cash0 = cash(g);
  advance(g, 1);
  const rule = J(g, 'memberState().deep.auto.rules.gold');
  expect(rule.runs).toBe(1);
  expect(rule.returned).toBeGreaterThan(0);
  expect(rule.spentMonth).toBeLessThanOrEqual(6000);
  const t1 = deepTotals(g);
  expect(t1.spend).toBeGreaterThan(0);
  expect(cash(g) - cash0).toBe(t1.netCash); // 现金增减与增量账净额分毫不差
  expect(t1.netCash).toBe(t1.spend - t1.cost - t1.coupon - t1.food);
  // 隔 7 天：接下来 6 天不跑，第 7 天跑第二轮
  advance(g, 6);
  expect(ev(g, 'memberState().deep.auto.rules.gold.runs')).toBe(1);
  advance(g, 1);
  expect(ev(g, 'memberState().deep.auto.rules.gold.runs')).toBe(2);
  // 暂停后不再跑、不再花钱
  expect(J(g, 'GAME.mut.member.autoSet("gold", { enabled: false })').ok).toBe(true);
  const cash1 = cash(g), runs1 = ev(g, 'memberState().deep.auto.rules.gold.runs');
  advance(g, 14);
  expect(ev(g, 'memberState().deep.auto.rules.gold.runs')).toBe(runs1);
  expect(cash(g)).toBe(cash1);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('分等级招呼：每月预算上限绝不超支；积分没攒够时不招呼；非法规矩零副作用', () => {
  const g = richGame();
  expect(J(g, 'GAME.mut.member.autoSet("silver", { trigger: "quiet", freqDays: 1, budgetCap: 500, enabled: true })').ok).toBe(true);
  for (let i = 0; i < 40; i++) {
    advance(g, 1);
    expect(ev(g, 'memberState().deep.auto.rules.silver.spentMonth')).toBeLessThanOrEqual(500);
  }
  expect(ev(g, 'memberState().deep.auto.rules.silver.runs')).toBeGreaterThan(0);
  // 积分触发：没积分不找人、不花钱；攒下积分后才有可招呼的人
  const g2 = richGame();
  expect(J(g2, 'membAutoPlan("normal")').eligible).toBeGreaterThan(0); // quiet 有人
  ev(g2, 'GAME.mut.member.autoSet("normal", { trigger: "points", freqDays: 1, budgetCap: 6000, enabled: true })');
  expect(ev(g2, 'membAutoPlan("normal").eligible')).toBe(0);
  const cash0 = cash(g2);
  advance(g2, 3);
  expect(ev(g2, 'memberState().deep.auto.rules.normal.runs')).toBe(0);
  expect(cash(g2)).toBe(cash0);
  ev(g2, 'membPointsIssue(2000000, {})');
  expect(ev(g2, 'membAutoPlan("normal").eligible')).toBeGreaterThan(0);
  // 生日触发有人可招呼
  ev(g2, 'GAME.mut.member.autoSet("black", { trigger: "birthday", freqDays: 7, budgetCap: 4000, enabled: true })');
  expect(ev(g2, 'membAutoPlan("black").targeted')).toBeGreaterThan(0);
  // 非法规矩拒绝且零副作用
  const before = snap(g2);
  expect(J(g2, 'GAME.mut.member.autoSet("gold", { trigger: "乱来", enabled: true })').ok).toBe(false);
  expect(J(g2, 'GAME.mut.member.autoSet("gold", { freqDays: 0, enabled: true })').ok).toBe(false);
  expect(J(g2, 'GAME.mut.member.autoSet("不存在", { enabled: true })').ok).toBe(false);
  expect(snap(g2)).toBe(before);
});

test('门店会员群：按店与商圈建群、专属券与拼团真账、日常维护与热闹升降', () => {
  const g = richGame();
  const opts = J(g, 'membPrivGroupOptions()');
  expect(opts.some(o => o.key === 'store:1')).toBe(true);
  expect(opts.some(o => o.key === 'zone:广州|珠江新城')).toBe(true);
  const cash0 = cash(g);
  const created = J(g, 'GAME.mut.member.privGroupCreate("store:1")');
  expect(created.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 2500);
  expect(created.group.members).toBeGreaterThan(0);
  expect(created.group.members).toBeLessThanOrEqual(2500);
  // 重复建群拒绝零副作用
  const mid = snap(g);
  expect(J(g, 'GAME.mut.member.privGroupCreate("store:1")').ok).toBe(false);
  expect(J(g, 'GAME.mut.member.privGroupCreate("store:999")').ok).toBe(false);
  expect(snap(g)).toBe(mid);
  // 专属券：现金增减 = 消费 − 张罗 − 券 − 食材
  const plan = J(g, 'membPrivGroupPlan("store:1", "coupon")');
  expect(plan.orders).toBeGreaterThan(0);
  const cash1 = cash(g);
  expect(J(g, 'GAME.mut.member.privGroupAction("store:1", "coupon")').ok).toBe(true);
  expect(cash(g) - cash1).toBe(plan.net);
  expect(ev(g, 'memberState().deep.groups.byKey["store:1"].activity')).toBeGreaterThan(45);
  // 歇期内重办拒绝
  expect(J(g, 'GAME.mut.member.privGroupAction("store:1", "coupon")').ok).toBe(false);
  // 拼团：让掉的钱只记让利、不从现金扣第二遍
  const buy = J(g, 'membPrivGroupPlan("store:1", "groupBuy")');
  expect(buy.concession).toBe(Math.round(buy.gross * 0.10));
  expect(buy.spend).toBe(buy.gross - buy.concession);
  const cash2 = cash(g);
  expect(J(g, 'GAME.mut.member.privGroupAction("store:1", "groupBuy")').ok).toBe(true);
  expect(cash(g) - cash2).toBe(buy.spend - buy.opsCost - buy.food);
  expect(ev(g, 'memberState().deep.groups.totals.concession')).toBe(buy.concession);
  // 日常：维护费与群友多来一趟逐日结，现金与总账对得上，热闹慢慢凉
  const act0 = ev(g, 'memberState().deep.groups.byKey["store:1"].activity');
  const cash3 = cash(g), net3 = deepTotals(g).netCash;
  advance(g, 3);
  expect(cash(g) - cash3).toBe(deepTotals(g).netCash - net3);
  expect(ev(g, 'memberState().deep.groups.byKey["store:1"].activity')).toBeLessThan(act0);
  expect(ev(g, 'memberState().deep.groups.byKey["store:1"].ordersTotal')).toBeGreaterThan(plan.orders + buy.orders);
  // 商圈群建群更贵、人数封顶按店数
  const cash4 = cash(g);
  const zone = J(g, 'GAME.mut.member.privGroupCreate("zone:广州|珠江新城")');
  expect(zone.ok).toBe(true);
  expect(cash(g)).toBe(cash4 - 3500);
  expect(zone.group.members).toBeLessThanOrEqual(5000);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('每月会员日：排期结算、多打折与双倍积分真账、当天其他招呼停一停', () => {
  const g = richGame();
  const tomorrowDate = ev(g, 'membDateOf(membDay() + 1).getDate()');
  expect(tomorrowDate).toBeLessThanOrEqual(28);
  // 同一天还开了金卡招呼：会员日当天应停一停，不重复打扰
  ev(g, 'GAME.mut.member.autoSet("gold", { trigger: "quiet", freqDays: 1, budgetCap: 6000, enabled: true })');
  const set = J(g, `GAME.mut.member.memberDaySet({ dayOfMonth: ${tomorrowDate}, extraDiscount: 0.10, doublePoints: true, exclusiveDish: true, enabled: true })`);
  expect(set.ok).toBe(true);
  expect(set.plan.nextDay).toBe(ev(g, 'membDay() + 1'));
  expect(set.plan.people).toBeGreaterThan(0);
  const pts0 = ev(g, 'memberState().points.issued');
  const cash0 = cash(g);
  advance(g, 1);
  const hist = J(g, 'memberState().deep.memberDay.history');
  expect(hist.length).toBe(1);
  const e = hist[0];
  expect(e.skipped).toBe(false);
  expect(e.paid).toBe(e.gross - e.concession); // 多打折只少收一次
  expect(e.net).toBe(e.paid - e.prep - e.food);
  expect(cash(g) - cash0).toBe(e.net);
  expect(e.concession).toBeGreaterThan(0);
  expect(e.extraPoints).toBeGreaterThan(0);
  // 双倍积分多发的那份真进了积分账（另有消费本身攒的分）
  expect(ev(g, 'memberState().points.issued') - pts0).toBeGreaterThanOrEqual(e.extraPoints);
  expect(ev(g, 'memberState().deep.auto.rules.gold.runs')).toBe(0); // 当天停一停
  expect(ev(g, 'memberState().deep.memberDay.totals.concession')).toBe(e.concession);
  // 下个月同一天再办一场
  advance(g, 31);
  expect(ev(g, 'memberState().deep.memberDay.history.length')).toBe(2);
  // 暂停后不再办
  ev(g, 'GAME.mut.member.memberDaySet({ enabled: false })');
  advance(g, 35);
  expect(ev(g, 'memberState().deep.memberDay.history.length')).toBe(2);
  // 非法日子拒绝
  expect(J(g, 'GAME.mut.member.memberDaySet({ dayOfMonth: 31, enabled: true })').ok).toBe(false);
  expect(J(g, 'GAME.mut.member.memberDaySet({ extraDiscount: 0.5, enabled: true })').ok).toBe(false);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('认真请老会员：分档预算与招呼法子、睡得越久越难请、到期复盘真账', () => {
  const g = richGame();
  const soft = J(g, 'membWinbackPlan({ budget: 15000, channel: "sms", tone: "gentle" })');
  const hard = J(g, 'membWinbackPlan({ budget: 15000, channel: "host", tone: "friend" })');
  expect(hard.rate).toBeGreaterThan(soft.rate); // 店长亲邀 + 老友专享更请得动
  const plan = J(g, 'membWinbackPlan({ budget: 15000, channel: "call", tone: "gift" })');
  expect(plan.targeted).toBeGreaterThanOrEqual(100);
  expect(plan.estCost).toBeLessThanOrEqual(15000); // 预算含预计券钱，不超支
  expect(plan.returned).toBeGreaterThan(0);
  // 睡得越久回来比例越低（同等级同法子）
  const rates = J(g, `[90, 135, 180].map(function(d){
    return membWinbackRate({ tier: "gold", sleepDays: d, winbackAttempts: 0 }, "call", "gift"); })`);
  expect(rates[0]).toBeGreaterThan(rates[1]);
  expect(rates[1]).toBeGreaterThan(rates[2]);
  const cash0 = cash(g);
  const started = J(g, 'GAME.mut.member.winbackStart({ budget: 15000, channel: "call", tone: "gift" })');
  expect(started.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - plan.touch); // 先只出招呼钱，券结账时按真回来的人出
  // 同一批人被占住：普通召回也跳过他们；第二期认真请被拒
  expect(ev(g, 'membRecallPlan("all").locked')).toBeGreaterThan(0);
  expect(J(g, 'GAME.mut.member.winbackStart({ budget: 15000, channel: "call", tone: "gift" })').ok).toBe(false);
  advance(g, 13);
  expect(ev(g, 'memberState().deep.winback.campaigns[0].state')).toBe('open');
  const cash1 = cash(g);
  advance(g, 1);
  const camp = J(g, 'memberState().deep.winback.campaigns[0]');
  expect(camp.state).toBe('settled');
  expect(camp.report.returned).toBeGreaterThan(0);
  expect(camp.report.returned).toBeLessThanOrEqual(camp.report.targeted);
  expect(camp.report.net).toBe(camp.report.spend - camp.report.touch - camp.report.coupon - camp.report.food);
  expect(cash(g) - cash1).toBe(camp.report.spend - camp.report.coupon - camp.report.food);
  expect(camp.report.costPerReturned).toBeGreaterThan(0);
  expect(camp.report.verdict.length).toBeGreaterThan(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('认真请老会员防双计：池里人已被请走则同比少算；预算太小与非法选项拒绝', () => {
  const g = richGame();
  expect(J(g, 'GAME.mut.member.winbackStart({ budget: 15000, channel: "call", tone: "gift" })').ok).toBe(true);
  // 模拟这批人已被别的活动请走：沉睡池清空且不再有新人沉下去，
  // 结账时不应再记消费（新沉下去的人是另一批，不在此列）
  ev(g, `memberState().sleep.forEach(function(b){ b.count = 0; });
    MEMB_TIERS.forEach(function(t){ MEMB_PARAMS.sleepInflowRate[t] = 0; });`);
  const cash0 = cash(g);
  advance(g, 14);
  const camp = J(g, 'memberState().deep.winback.campaigns[0]');
  expect(camp.report.returned).toBe(0);
  expect(camp.report.spend).toBe(0);
  expect(camp.report.coupon).toBe(0);
  expect(cash(g)).toBe(cash0);
  expect(camp.report.verdict).toContain('没请回来');
  const g2 = richGame();
  const before = snap(g2);
  expect(J(g2, 'GAME.mut.member.winbackStart({ budget: 1000, channel: "host", tone: "friend" })').ok).toBe(false);
  expect(J(g2, 'GAME.mut.member.winbackStart({ budget: 15000, channel: "乱来", tone: "gift" })').ok).toBe(false);
  expect(J(g2, 'GAME.mut.member.winbackStart({ budget: 15000, channel: "call", tone: "乱来" })').ok).toBe(false);
  expect(snap(g2)).toBe(before);
});

test('四件事一起跑二十天：现金增减与增量总账分毫不差，对账全过', () => {
  const g = richGame();
  ev(g, `GAME.mut.member.autoSet("gold", { trigger: "quiet", freqDays: 7, budgetCap: 6000, enabled: true });
    GAME.mut.member.autoSet("normal", { trigger: "birthday", freqDays: 14, budgetCap: 6000, enabled: true });
    GAME.mut.member.privGroupCreate("store:1");
    GAME.mut.member.privGroupAction("store:1", "coupon");
    GAME.mut.member.memberDaySet({ dayOfMonth: membDateOf(membDay() + 3).getDate(), extraDiscount: 0.05, doublePoints: true, exclusiveDish: true, enabled: true });
    GAME.mut.member.winbackStart({ budget: 15000, channel: "call", tone: "gift" });`);
  const cash0 = cash(g), net0 = deepTotals(g).netCash;
  advance(g, 20);
  expect(cash(g) - cash0).toBe(deepTotals(g).netCash - net0);
  expect(ev(g, 'memberState().deep.memberDay.history.length')).toBe(1);
  expect(ev(g, 'memberState().deep.winback.campaigns[0].state')).toBe('settled');
  expect(ev(g, 'memberState().deep.auto.rules.gold.runs')).toBeGreaterThan(0);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
  // 存档往返后规矩与账还在，继续跑不丢结算
  ev(g, 'GAME.state.member = JSON.parse(JSON.stringify(GAME.state.member)); memberRestore();');
  expect(ev(g, 'memberState().deep.auto.rules.gold.enabled')).toBe(true);
  expect(ev(g, 'memberState().deep.memberDay.enabled')).toBe(true);
  expect(ev(g, 'Object.keys(memberState().deep.groups.byKey).length')).toBe(1);
  const cash1 = cash(g), net1 = deepTotals(g).netCash;
  advance(g, 10);
  expect(cash(g) - cash1).toBe(deepTotals(g).netCash - net1);
  expect(ev(g, 'membReconcile().ok')).toBe(true);
});

test('界面：四件事入口齐全、按钮够大、文案无禁词、取消零副作用', () => {
  const g = richGame();
  put(g, '__el', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'memberCenterHome(__el)');
  const html = g.__el.innerHTML;
  for (const s of ['分等级招呼老会员', '门店会员群', '每月会员日', '认真请一回',
    'data-memb-auto-set=', 'data-memb-pgroup-create', 'data-memb-mday-set', 'data-memb-winback-start',
    '注册会员', '银卡会员', '金卡会员', '黑金会员', 'min-height:44px']) {
    expect(html, '缺入口：' + s).toContain(s);
  }
  for (const w of ['状态机', '权重', '系数', '模型口径', '指挥中心', '工作台皮肤', 'Agent', '模拟', '效用', '客层', '系统', '二期开放', '自动化', '触发条件']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
  // 认真请一回：取消确认零副作用，确认后真开一期
  const before = snap(g);
  ev(g, `window.confirm = function(){ return false; };
    var __sel = function(v){ return { value: v, dataset: {}, addEventListener: function(){} }; };
    var __btn = { dataset: {}, addEventListener: function(ev2, fn){ __btn.fn = fn; } };
    var __el2 = { innerHTML: '', querySelectorAll: function(sel){
      if (sel === '[data-memb-winback-start]') return [__btn];
      if (sel === '[data-memb-winback-budget]') return [__sel('15000')];
      if (sel === '[data-memb-winback-channel]') return [__sel('call')];
      if (sel === '[data-memb-winback-tone]') return [__sel('gift')];
      return [];
    } };
    memberCenterHome(__el2); __btn.fn();`);
  expect(snap(g)).toBe(before);
  ev(g, 'window.confirm = function(){ return true; }; __btn.fn();');
  expect(ev(g, 'memberState().deep.winback.campaigns.length')).toBe(1);
});
