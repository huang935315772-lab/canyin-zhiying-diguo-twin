/* twin v3.35 B组 · 店门口的街坊（pop-near-ops.js）：选一家店，
 * 门口约十二位具名街坊（年纪/营生/家里/收入/口味/价格敏感/
 * 常来时段/与本店关系）按既有街坊构成确定性生成、属性咬合、
 * 同店同日稳定、随日子缓慢熟络；每人今日一句话日程随日子与
 * 天气走；老板亲手办街坊试吃日/熟客招呼真扣钱管 7 天，来客
 * 只经 popNearTrafficClaim 认领至多 +0.8 个百分点，与巡店/
 * 结伴/人流共用 0.94–1.06 总封顶只补差额，没办恒零。 */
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
function fresh(cashAmt = 500000, withProfile = true) {
  const g = createGame();
  if (withProfile) load(g, 'pop-ops.js'); // 街坊构成 popProfileOf
  load(g, 'pop-near-ops.js');
  /* 第 214 天周四：陆家嘴快餐店上班族多、客村粤菜店家庭多、
   * 下沙大学城火锅店学生多、深圳店关着门。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', status: '营业中', seats: 60, staff: 14, revenue: 9000 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '客村', kind: '粤菜', status: '营业中', seats: 90, staff: 16, revenue: 8000 },
    { id: 3, name: '行无疆·杭州1店', city: '杭州', zone: '下沙大学城', kind: '火锅', status: '营业中', seats: 80, staff: 15, revenue: 7000 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', status: '已关店', seats: 60, staff: 10, revenue: 0 }
  ];
  GAME.state.money.cash = ${cashAmt};`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    popnear335: (GAME.state.cross && GAME.state.cross.popnear335) || null })`);
}
const avg = (arr, f) => arr.reduce((a, x) => a + f(x), 0) / arr.length;

test('街坊册十二位具名：字段齐全、同店同日稳定、名字不重', () => {
  const g = fresh();
  const r = J(g, 'popNearRosterOf(1)');
  expect(J(g, 'popNearRosterOf(1)')).toEqual(r); // 同一天同一家店，每次一样
  expect(r.people.length).toBe(12);
  expect(new Set(r.people.map(p => p.name)).size).toBe(12);
  for (const p of r.people) {
    for (const k of ['name', 'ageBand', 'job', 'family', 'incomeName', 'diet',
      'priceName', 'slot', 'relation', 'todayPlan', 'visitName']) {
      expect(typeof p[k]).toBe('string');
      expect(p[k].length).toBeGreaterThan(0);
    }
    expect(p.income).toBeGreaterThanOrEqual(0);
    expect(p.income).toBeLessThanOrEqual(1);
    expect(p.priceSens).toBeGreaterThanOrEqual(0);
    expect(p.priceSens).toBeLessThanOrEqual(1);
    expect(p.spendPerMeal).toBeGreaterThanOrEqual(15);
    expect(p.walkMinutes).toBeGreaterThanOrEqual(3);
    expect(p.walkMinutes).toBeLessThanOrEqual(15);
    expect(['熟客', '常客', '偶尔来', '路过看看', '还没进过门']).toContain(p.relation);
  }
  expect(r.rough).toBe(false); // 画像在场读既有街坊构成
  expect(r.regulars + r.freshFaces).toBeLessThanOrEqual(12);
});

test('构成跟着商圈走：大学城学生多、写字楼上班族多、社区带娃老人多', () => {
  const g = fresh();
  const office = J(g, 'popNearRosterOf(1)');
  const home = J(g, 'popNearRosterOf(2)');
  const campus = J(g, 'popNearRosterOf(3)');
  expect(campus.counts.student).toBeGreaterThan(office.counts.student);
  expect(office.counts.office).toBeGreaterThan(campus.counts.office);
  expect(home.counts.parent + home.counts.retiree)
    .toBeGreaterThan(office.counts.parent + office.counts.retiree);
  for (const r of [office, home, campus]) {
    expect(Object.values(r.counts).reduce((a, x) => a + x, 0)).toBe(12);
  }
});

test('属性互相咬合：学生收入紧价格敏感、上班族收入高舍得花', () => {
  const g = fresh();
  const people = [1, 2, 3].flatMap(id => J(g, `popNearRosterOf(${id})`).people);
  const students = people.filter(p => p.kindId === 'student');
  const offices = people.filter(p => p.kindId === 'office');
  expect(avg(students, p => p.income)).toBeLessThan(avg(offices, p => p.income));
  expect(avg(students, p => p.priceSens)).toBeGreaterThan(avg(offices, p => p.priceSens));
  expect(avg(students, p => p.spendPerMeal)).toBeLessThan(avg(offices, p => p.spendPerMeal));
  // 收入越宽裕，一顿饭舍得花的越多、对价格越不计较
  const rich = people.slice().sort((a, b) => b.income - a.income)[0];
  const tight = people.slice().sort((a, b) => a.income - b.income)[0];
  expect(rich.spendPerMeal).toBeGreaterThan(tight.spendPerMeal);
  expect(rich.priceSens).toBeLessThan(tight.priceSens);
  // 带娃的常傍晚周末来、学生常夜里来、老人常清早傍晚来
  for (const p of people.filter(x => x.kindId === 'parent')) expect(p.slot).toContain('傍晚');
  for (const p of students) expect(p.slot).toContain('夜里');
});

test('随日子缓慢变化：人还是那批人，跟本店慢慢熟起来', () => {
  const g = fresh();
  const now = J(g, 'popNearRosterOf(2, 214)');
  const later = J(g, 'popNearRosterOf(2, 274)');
  const same = later.people.filter(p => now.people.some(q => q.name === p.name)).length;
  expect(same).toBeGreaterThanOrEqual(10); // 两个月过去至多换一两张面孔
  expect(avg(later.people, p => p.familiarity))
    .toBeGreaterThan(avg(now.people, p => p.familiarity));
  expect(avg(later.people, p => p.familiarity) - avg(now.people, p => p.familiarity))
    .toBeLessThan(0.1); // 是慢慢熟，不是一夜变样
});

test('今日日程随日子走：工作日上班接娃、周末逛街带娃', () => {
  const g = fresh();
  const thu = J(g, 'popNearRosterOf(1, 214)'); // 周四
  const sat = J(g, 'popNearRosterOf(1, 216)'); // 周六
  expect(thu.dayName).toBe('工作日');
  expect(sat.dayName).toBe('周末');
  const planOf = (r, kind) => r.people.find(p => p.kindId === kind).todayPlan;
  expect(planOf(thu, 'office')).toContain('上班');
  expect(planOf(thu, 'office')).toContain('中午');
  expect(planOf(sat, 'office')).toContain('周末');
  expect(planOf(thu, 'parent')).toContain('接孩子放学');
  expect(planOf(sat, 'parent')).toContain('带孩子');
  expect(planOf(thu, 'student')).toContain('上课');
  expect(planOf(sat, 'student')).toContain('夜宵');
  // 日程天天不一样，但人还是那批人
  expect(sat.people.map(p => p.name)).toEqual(thu.people.map(p => p.name));
});

test('今日日程随天气与发薪旬走：下雨就近、发薪舍得下馆子', () => {
  const g = fresh();
  ev(g, `DynCity = { wxForecast: function () { return 'rain'; } };`);
  const rainy = J(g, 'popNearRosterOf(2)');
  expect(rainy.weather).toBe('rain');
  for (const p of rainy.people) expect(p.todayPlan).toContain('下雨');
  ev(g, `DynCity = { wxForecast: function () { return 'heat'; } };`);
  expect(J(g, 'popNearRosterOf(2)').people[0].todayPlan).toContain('天热');
  // 找到发薪旬的工作日：价格敏感的街坊日程里提刚发工资
  ev(g, `DynCity = { wxForecast: function () { return 'sun'; } };`);
  let payday = null;
  for (let d = 214; d < 280 && !payday; d++) {
    const r = J(g, `popNearRosterOf(3, ${d})`);
    if (r.payday && !r.weekend && !r.holiday) payday = r;
  }
  expect(payday).not.toBeNull();
  expect(payday.people.some(p => p.todayPlan.includes('刚发工资'))).toBe(true);
});

test('画像不在场明说粗估：只拼本文件也能摆街坊册', () => {
  const g = fresh(500000, false);
  const r = J(g, 'popNearRosterOf(3)');
  expect(r.rough).toBe(true);
  expect(r.people.length).toBe(12);
  expect(r.counts.student).toBeGreaterThan(1); // 大学城粗估也认得出学生多
  expect(ev(g, 'popNearCardHTML()')).toContain('街坊构成粗估');
  expect(ev(g, 'popNearTrafficClaim(3)')).toBe(0);
});

test('开局认领恒零：只看不落键不动账', () => {
  const g = fresh();
  const before = snap(g);
  J(g, 'popNearRosterOf(1)');
  J(g, 'popNearQuote(1)');
  J(g, 'popNearView(2)');
  ev(g, 'popNearCardHTML(2)');
  ev(g, 'popNearKpis()');
  ev(g, 'popNearEffect()');
  expect(ev(g, 'popNearTrafficClaim(1)')).toBe(0);
  expect(ev(g, 'popNearTrafficClaim(4)')).toBe(0); // 关店恒零
  expect(ev(g, 'popNearTrafficClaim("__proto__")')).toBe(0);
  expect(J(g, 'popNearRosterOf(4)')).toBeNull();
  expect(J(g, 'popNearRosterOf(99)')).toBeNull();
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popnear335')).toBeUndefined();
});

test('报价摆清两件事：花费、契合、管期平均增量与推荐', () => {
  const g = fresh();
  const q = J(g, 'popNearQuote(1)');
  expect(q.ok).toBe(true);
  expect(q.can).toBe(true);
  expect(q.options.map(o => o.act)).toEqual(['tasting', 'greeting']);
  expect(q.options[0].cost).toBe(580);  // 400 + 60 座 × 3
  expect(q.options[1].cost).toBe(370);  // 250 + 60 座 × 2
  for (const o of q.options) {
    expect(o.trafficGainPct).toBeGreaterThan(0);
    expect(o.trafficGainPct).toBeLessThanOrEqual(0.8);
    expect(o.fit).toBeGreaterThanOrEqual(0);
    expect(o.fit).toBeLessThanOrEqual(1);
  }
  expect(q.recommended).toBe(q.options.slice()
    .sort((a, b) => b.trafficGainPct - a.trafficGainPct)[0].act);
  expect(q.days).toBe(7);
  expect(q.untilDay).toBe(220);
  expect(q.untilTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(J(g, 'popNearQuote(1, "midnight")').ok).toBe(false);
  expect(J(g, 'popNearQuote(99)').ok).toBe(false);
});

test('亲手办试吃日：真扣钱管七天，认领至多零点八个百分点', () => {
  const g = fresh();
  const r = J(g, 'popNearDo(1, "tasting")');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(580);
  expect(cash(g)).toBe(500000 - 580);
  expect(r.untilDay).toBe(220);
  for (let d = 214; d <= 220; d++) {
    const claim = ev(g, `popNearTrafficClaim(1, ${d})`);
    expect(claim).toBeGreaterThan(0);
    expect(claim).toBeLessThanOrEqual(0.008);
  }
  expect(ev(g, 'popNearTrafficClaim(1, 221)')).toBe(0); // 到期回落
  expect(ev(g, 'popNearTrafficClaim(2)')).toBe(0);      // 没办的店恒零
  const roster = J(g, 'popNearRosterOf(1)');
  expect(roster.running).toBe(true);
  expect(roster.prog.actName).toBe('街坊试吃日');
  // 与巡店/结伴/人流共用总封顶只补差额：原系数顶满时一分不加
  const claim = ev(g, 'popNearTrafficClaim(1)');
  const merged = base => Math.max(0.94, Math.min(1.06, base + claim));
  expect(merged(1.06)).toBe(1.06);
  expect(merged(1.055)).toBeLessThanOrEqual(1.06);
  expect(merged(1)).toBeGreaterThan(1);
  expect(merged(1)).toBeLessThanOrEqual(1.008);
});

test('熟客招呼同样真扣钱；到期提醒一次、重复日界不重复记', () => {
  const g = fresh();
  const r = J(g, 'popNearDo(2, "greeting")');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(430); // 250 + 90 座 × 2
  expect(cash(g)).toBe(500000 - 430);
  expect(ev(g, 'popNearTrafficClaim(2)')).toBeGreaterThan(0);
  adv(g, 7); // 221，已过期
  expect(ev(g, 'popNearTrafficClaim(2)')).toBe(0);
  expect(J(g, 'popNearTick()')).toEqual({ programsExpired: 1 });
  expect(J(g, 'popNearTick()')).toEqual({ programsExpired: 0 });
  const v = J(g, 'popNearView(2)');
  expect(v.log[0].text).toContain('熟客招呼到期了');
  expect(v.runningCount).toBe(0);
});

test('防重复花钱：正办着拒绝，临到期可续可换一件', () => {
  const g = fresh();
  expect(J(g, 'popNearDo(1, "tasting")').ok).toBe(true);
  const after = snap(g);
  const again = J(g, 'popNearDo(1, "greeting")');
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('别重复花钱');
  expect(snap(g)).toEqual(after);
  adv(g, 5); // 219，管到 220，还剩 1 天可续
  const renew = J(g, 'popNearDo(1, "tasting")');
  expect(renew.ok).toBe(true);
  expect(renew.untilDay).toBe(227); // 接旧到期日往后延 7 天
  expect(cash(g)).toBe(500000 - 580 - renew.cost);
  // 换一件从换的那天起算，旧的剩下的天数不白送
  const g2 = fresh();
  expect(J(g2, 'popNearDo(1, "tasting")').ok).toBe(true);
  adv(g2, 5);
  const swap = J(g2, 'popNearDo(1, "greeting")');
  expect(swap.ok).toBe(true);
  expect(swap.untilDay).toBe(225);
  expect(J(g2, 'popNearRosterOf(1)').prog.act).toBe('greeting');
});

test('拒绝零副作用：关店/没这家店/坏事/现金不够/大额门没确认', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, 'popNearDo(4, "tasting")').ok).toBe(false);
  expect(J(g, 'popNearDo(99, "tasting")').ok).toBe(false);
  expect(J(g, 'popNearDo(1, "midnight")').ok).toBe(false);
  expect(J(g, 'popNearDo("__proto__", "tasting")').ok).toBe(false);
  expect(J(g, 'popNearDo(1, "__proto__")').ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popnear335')).toBeUndefined();

  const poor = fresh(100);
  const poorBefore = snap(poor);
  const r = J(poor, 'popNearDo(1, "tasting")');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.popnear335')).toBeUndefined();

  const gated = fresh();
  ev(gated, `governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const gatedBefore = snap(gated);
  const gr = J(gated, 'popNearDo(1, "tasting")');
  expect(gr.ok).toBe(false);
  expect(gr.needFounderConfirm).toBe(true);
  expect(snap(gated)).toEqual(gatedBefore);
  expect(ev(gated, 'GAME.state.cross.popnear335')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/假事/天文数收回界内', () => {
  const g = fresh();
  ev(g, `popNearRestore(JSON.parse('{"v":9,"seq":1e9,"programs":{' +
    '"1":{"act":"tasting","startDay":214,"untilDay":99999,"cost":1e9,"fit":9},' +
    '"2":{"act":"midnight","startDay":214,"untilDay":220},' +
    '"__proto__":{"act":"tasting","startDay":214,"untilDay":220}},' +
    '"stats":{"launches":1e9,"costTotal":1e12},"log":"坏","junk":1}'));`);
  const st = J(g, 'GAME.state.cross.popnear335');
  expect(Object.keys(st.programs)).toEqual(['1']);
  expect(st.programs['1'].untilDay).toBe(214 + 7 + 2);
  expect(st.programs['1'].fit).toBe(1);
  expect(st.programs['1'].cost).toBe(100000);
  expect(st.junk).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'popNearTrafficClaim(1)')).toBeLessThanOrEqual(0.008);
  ev(g, 'popNearRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.popnear335')).toBeUndefined();
  expect(ev(g, 'popNearTrafficClaim(1)')).toBe(0);
  expect(ev(g, 'popNearCardHTML()')).toContain('店门口的街坊');
});

test('卡片选店摆册：十二位都在眼前、按钮够大、文案只说游戏世界的事', () => {
  const g = fresh();
  const html = ev(g, 'popNearCardHTML(2)');
  const roster = J(g, 'popNearRosterOf(2)');
  for (const p of roster.people) expect(html).toContain(p.name);
  for (const word of ['行无疆·上海1店', '行无疆·广州1店', '行无疆·杭州1店',
    '街坊试吃日', '熟客招呼', '今天多半会来', '步行约']) {
    expect(html).toContain(word);
  }
  expect(html).not.toContain('行无疆·深圳1店'); // 关店不进选店名单
  expect(html).toContain('data-popnear-store');
  expect(html).toContain('data-popnear-act');
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\d+天/);
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台', '口径',
    '系数', '封顶', '认领', '差额', '近距', 'LOD', 'AI']) {
    expect(html).not.toContain(bad);
  }
  const r = J(g, 'popNearDo(2, "tasting")');
  expect(r.ok).toBe(true);
  expect(r.msg).not.toMatch(/第\d+天/);
  expect(r.msg).toContain('至多多 6%');
  const after = ev(g, 'popNearCardHTML(2)');
  expect(after).toContain('正办着街坊试吃日');
  expect(after).not.toMatch(/第\d+天/);
});

test('一屏读数与成效：办后名单认得出，关店不进名单', () => {
  const g = fresh();
  expect(J(g, 'popNearDo(3, "tasting")').ok).toBe(true);
  const v = J(g, 'popNearView()');
  expect(v.stores.map(s => s.storeId).sort()).toEqual([1, 2, 3]);
  expect(v.runningCount).toBe(1);
  expect(v.roster.people.length).toBe(12);
  expect(v.stats.launches).toBe(1);
  expect(v.stats.costTotal).toBeGreaterThan(0);
  const eff = J(g, 'popNearEffect()');
  expect(eff.running).toBe(1);
  expect(eff.byStore['3'].actName).toBe('街坊试吃日');
  expect(eff.byStore['3'].trafficClaim).toBeGreaterThan(0);
  expect(eff.byStore['3'].trafficClaim).toBeLessThanOrEqual(0.008);
  expect(J(g, 'popNearKpis()').length).toBe(4);
});
