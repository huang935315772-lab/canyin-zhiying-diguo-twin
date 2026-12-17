/* twin v3.30 居民组 · 结伴下馆子（pop-social-ops.js）：
 * 朋友聚餐/同事午餐/家庭消费/情侣约会四类群体按街坊构成
 * （家庭/年轻人/上班族/收入）与日子时段（周末家庭、工作日
 * 同事午餐、周五朋友情侣）确定性演算订单占比与每桌花费
 * 倍数；老板亲手推一档群体套餐真扣钱管 21 天，增量只多引
 * 一小截（平日结伴客已在来客里，不整份重乘），来客与街坊
 * 调整共用 0.94–1.06 总封顶、客单压在既有封顶内；没推恒
 * 零、开局零变化，拒绝零副作用，坏档清洗、原型键防护。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* 本文件在 sandbox/ 下；若集成时挪进 tests/unit/ 也能跑 */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SB = fs.existsSync(path.join(HERE, 'pop-social-ops.js'))
  ? HERE : path.resolve(HERE, '..', '..');
const harnessPath = fs.existsSync(path.join(HERE, 'tests', 'unit', 'harness.js'))
  ? './tests/unit/harness.js' : './harness.js';
const { createGame, ev } = await import(harnessPath);

const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 900000, withPop = true) {
  const g = createGame();
  if (withPop) { load(g, 'pop-ops.js'); load(g, 'pop-env-ops.js'); }
  load(g, 'pop-social-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·大学城店', city: '广州', zone: '番禺大学城', kind: '火锅',
      seats: 70, area: 160, health: 85, rating: 4.4, revenue: 5200, status: '营业中' },
    { id: 2, name: '行无疆·陆家嘴店', city: '上海', zone: '陆家嘴', kind: '快餐',
      seats: 90, area: 220, health: 88, rating: 4.5, revenue: 11800, status: '营业中' },
    { id: 3, name: '行无疆·客村店', city: '广州', zone: '海珠客村', kind: '粤菜',
      seats: 80, area: 200, health: 86, rating: 4.6, revenue: 7600, status: '营业中' }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.money.journal = [];`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    popsocial330: (GAME.state.cross && GAME.state.cross.popsocial330) || null })`);
}
const soc = (g, id, day) => J(g, `popSocialOf(${id}${day == null ? '' : ', ' + day})`);
const grp = (r, id) => r.groups.find(x => x.id === id);
/* 在 [from, from+14) 里找某个星期几的游戏天（0=周日） */
function weekdayDay(g, from, wd) {
  return ev(g, `(() => { for (let d = ${from}; d < ${from + 14}; d++)
    if (gameDate(d).getDay() === ${wd}) return d; return -1; })()`);
}

test('开局零变化：看卡不落键不动账，增量恒零、两系数恒 1，构成确定性', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'popSocialView()');
  expect(v.engaged).toBe(false);
  expect(v.stores.length).toBe(3);
  expect(v.pushingCount).toBe(0);
  const today = ev(g, 'gDay');
  for (const id of [1, 2, 3]) {
    for (const d of [today, today + 3, today + 30]) {
      expect(ev(g, `popSocialTrafficDelta(${id}, ${d})`)).toBe(0);
      expect(ev(g, `popSocialTicketDelta(${id}, ${d})`)).toBe(0);
      expect(ev(g, `popSocialCombinedTrafficFactor(${id}, ${d})`)).toBe(1);
      expect(ev(g, `popSocialCombinedTicketFactor(${id}, ${d})`)).toBe(1);
    }
    expect(soc(g, id)).toEqual(soc(g, id)); // 同一家店同一天同一个构成
    const r = soc(g, id);
    expect(r.groups.map(x => x.id)).toEqual(['friends', 'colleagues', 'family', 'couple']);
    // 四类结伴 + 散客凑满一整份，占比各自封顶
    expect(r.groupShare + r.soloShare).toBeCloseTo(1, 2);
    expect(r.groupShare).toBeLessThanOrEqual(0.42);
    for (const x of r.groups) {
      expect(x.share).toBeGreaterThan(0);
      expect(x.share).toBeLessThanOrEqual(0.20);
      expect(x.ticketMul).toBeGreaterThan(1); // 结伴桌比散客一桌花得多
    }
    expect(grp(r, 'couple').people).toBe(2);
    expect(grp(r, 'friends').people).toBeGreaterThan(3);
    expect(r.blendedTicketMul).toBeGreaterThan(1);
    expect(r.blendedTicketMul).toBeLessThan(grp(r, 'friends').ticketMul);
  }
  const html = ev(g, 'popSocialCardHTML()');
  expect(html).toContain('结伴下馆子');
  expect(html).toContain('data-popsoc-push=');
  expect(J(g, 'popSocialTick()')).toEqual({ packagesExpired: 0 });
  expect(J(g, 'popSocialKpis()').length).toBe(4);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popsocial330')).toBeUndefined();
});

test('构成随街坊走：大学城朋友多、写字楼同事多、居民社区家庭多，情侣人均最舍得', () => {
  const g = fresh();
  const today = ev(g, 'gDay');
  const wed = weekdayDay(g, today, 3); // 工作日比构成，不被周末挪份额干扰
  const campus = soc(g, 1, wed), office = soc(g, 2, wed), home = soc(g, 3, wed);
  expect(grp(campus, 'friends').share).toBeGreaterThan(grp(home, 'friends').share);
  expect(grp(office, 'colleagues').share).toBeGreaterThan(grp(campus, 'colleagues').share + 0.05);
  expect(grp(office, 'colleagues').share).toBeGreaterThan(grp(home, 'colleagues').share + 0.05);
  expect(grp(home, 'family').share).toBeGreaterThan(grp(campus, 'family').share);
  expect(grp(home, 'family').people).toBeGreaterThan(grp(campus, 'family').people);
  // 收入高的陆家嘴情侣占比与人均都高于大学城；情侣人均全场最高
  expect(grp(office, 'couple').share).toBeGreaterThan(grp(campus, 'couple').share);
  expect(grp(office, 'couple').perPerson).toBeGreaterThan(grp(campus, 'couple').perPerson);
  for (const r of [campus, office, home]) {
    expect(grp(r, 'couple').perPerson).toBeGreaterThan(grp(r, 'friends').perPerson);
    expect(grp(r, 'friends').ticketMul).toBeGreaterThan(grp(r, 'couple').ticketMul);
  }
  // 画像不在场时按商圈派生粗构成并明说，方向一致
  const g2 = fresh(900000, false);
  const rough = soc(g2, 2, wed);
  expect(rough.rough).toBe(true);
  expect(grp(rough, 'colleagues').share).toBeGreaterThan(grp(soc(g2, 3, wed), 'colleagues').share);
  expect(ev(g2, 'popSocialCombinedTrafficFactor(2)')).toBe(1);
});

test('构成随日子走：周末家庭旺同事散、工作日午餐齐、周五朋友情侣多', () => {
  const g = fresh();
  const today = ev(g, 'gDay');
  const wed = weekdayDay(g, today, 3), fri = weekdayDay(g, today, 5), sat = weekdayDay(g, today, 6);
  const homeWed = soc(g, 3, wed), homeSat = soc(g, 3, sat);
  expect(homeSat.weekend).toBe(true);
  expect(grp(homeSat, 'family').share).toBeGreaterThan(grp(homeWed, 'family').share + 0.03);
  expect(homeSat.topGroup).toBe('family'); // 居民社区周末家庭居首
  const offWed = soc(g, 2, wed), offSat = soc(g, 2, sat);
  expect(offWed.topGroup).toBe('colleagues'); // 写字楼工作日同事午餐居首
  expect(grp(offSat, 'colleagues').share).toBeLessThan(grp(offWed, 'colleagues').share / 3);
  const camWed = soc(g, 1, wed), camFri = soc(g, 1, fri);
  expect(grp(camFri, 'friends').share).toBeGreaterThan(grp(camWed, 'friends').share);
  expect(grp(camFri, 'couple').share).toBeGreaterThan(grp(camWed, 'couple').share);
  // 一整年扫一遍：占比与合计永不越封顶
  for (let d = today; d < today + 365; d += 9) {
    for (const id of [1, 2, 3]) {
      const r = soc(g, id, d);
      expect(r.groupShare).toBeLessThanOrEqual(0.42);
      for (const x of r.groups) expect(x.share).toBeLessThanOrEqual(0.20);
    }
  }
});

test('推套餐因果链：真扣钱管 21 天、增量随日子走、到期回落、临到期可续可换', () => {
  const g = fresh();
  const cash0 = cash(g);
  // 报价：四档齐全，家庭套餐 (600+80×5)×1.10=1100，居民社区最划算的是家庭档
  const q = J(g, "popSocialQuote(3, 'family')");
  expect(q.options.length).toBe(4);
  expect(q.cost).toBe(1100);
  expect(q.days).toBe(21);
  expect(q.recommended).toBe('family');
  expect(q.trafficGainPct).toBeGreaterThan(0);
  expect(q.trafficGainPct).toBeLessThanOrEqual(1.8);
  expect(q.ticketGainPct).toBeLessThanOrEqual(1.5);
  const r = J(g, "popSocialPushDo(3, 'family', {})");
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q.cost);
  const today = ev(g, 'gDay');
  // 增量只多引一小截：远小于家庭订单占比本身（不整份重乘）
  const sat = weekdayDay(g, today, 6), wed = weekdayDay(g, today, 3);
  const rSat = soc(g, 3, sat), rWed = soc(g, 3, wed);
  expect(rSat.pushing).toBe(true);
  expect(rSat.trafficDelta).toBeGreaterThan(0);
  expect(rSat.trafficDelta).toBeLessThan(grp(rSat, 'family').share / 4);
  expect(rSat.trafficDelta).toBeGreaterThan(rWed.trafficDelta); // 家庭套餐周末更旺
  expect(rSat.ticketDelta).toBeGreaterThan(0);
  expect(ev(g, `popSocialCombinedTrafficFactor(3, ${sat})`)).toBeGreaterThan(1);
  expect(ev(g, `popSocialCombinedTrafficFactor(3, ${sat})`)).toBeLessThanOrEqual(1.06);
  expect(ev(g, `popSocialCombinedTicketFactor(3, ${sat})`)).toBeGreaterThan(1);
  expect(ev(g, 'popSocialCombinedTrafficFactor(1)')).toBe(1); // 没推的店恒 1
  // 正推着且还剩 >5 天：重复推/换档都拒绝零副作用
  const before1 = snap(g);
  expect(J(g, "popSocialPushDo(3, 'family', {})").ok).toBe(false);
  expect(J(g, "popSocialPushDo(3, 'couple', {})").msg).toContain('别重复花钱');
  expect(snap(g)).toEqual(before1);
  // 临到期（还剩 5 天内）换一档：真扣钱、日子顺延 21 天
  adv(g, 17);
  const q2 = J(g, "popSocialQuote(3, 'couple')");
  expect(q2.can).toBe(true);
  expect(q2.switching).toBe(true);
  const cash1 = cash(g);
  const r2 = J(g, "popSocialPushDo(3, 'couple', {})");
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash1 - q2.cost);
  expect(r2.untilDay).toBe(251); /* v3.33:换档从换档日起管21天,不白得旧档剩余 */
  expect(soc(g, 3).pkg.group).toBe('couple');
  // 到期回落：增量归零、系数回 1、提醒一次
  adv(g, 30);
  expect(ev(g, 'popSocialTrafficDelta(3)')).toBe(0);
  expect(ev(g, 'popSocialCombinedTrafficFactor(3)')).toBe(1);
  expect(ev(g, 'popSocialCombinedTicketFactor(3)')).toBe(1);
  expect(J(g, 'popSocialTick()').packagesExpired).toBe(1);
  expect(J(g, 'popSocialTick()').packagesExpired).toBe(0);
});

test('同事套餐周末几乎没增量、工作日午市才旺；不选档按最划算的推', () => {
  const g = fresh();
  const q = J(g, 'popSocialQuote(2)');
  expect(q.recommended).toBe('colleagues'); // 写字楼最划算的是同事午餐档
  expect(q.group).toBe('colleagues');
  expect(J(g, 'popSocialPushDo(2, {})').ok).toBe(true);
  const today = ev(g, 'gDay');
  const wed = weekdayDay(g, today, 3), sat = weekdayDay(g, today, 6);
  const dWed = ev(g, `popSocialTrafficDelta(2, ${wed})`);
  const dSat = ev(g, `popSocialTrafficDelta(2, ${sat})`);
  expect(dWed).toBeGreaterThan(0.008);
  expect(dSat).toBeLessThan(dWed / 3);
  expect(dWed).toBeLessThanOrEqual(0.018);
});

test('与街坊调整共用总封顶：两截叠满也不破 1.06，客单压在既有封顶内不吃设计截', () => {
  const g = fresh();
  // 先把街坊调整做满：调研→调整，街坊系数已抬一截
  const sq = J(g, 'popSurveyQuote(3)');
  expect(J(g, 'popSurveyDo(3, {})').ok).toBe(true);
  adv(g, sq.days);
  expect(J(g, 'popAdjustDo(3, {})').ok).toBe(true);
  const today = ev(g, 'gDay');
  const baseOnly = ev(g, 'popEnvCombinedFactor(3)');
  expect(baseOnly).toBeGreaterThan(1.01);
  // 没推套餐时合并出口原样等于街坊系数（不另乘一遍）
  expect(ev(g, 'popSocialCombinedTrafficFactor(3)')).toBeCloseTo(baseOnly, 4);
  expect(J(g, "popSocialPushDo(3, 'family', {})").ok).toBe(true);
  // 整个管期逐日：合并系数 = 街坊系数 + 套餐增量，恒在 0.94–1.06
  for (let d = today; d < today + 21; d++) {
    const combined = ev(g, `popSocialCombinedTrafficFactor(3, ${d})`);
    const base = ev(g, `popEnvCombinedFactor(3, ${d})`);
    const delta = ev(g, `popSocialTrafficDelta(3, ${d})`);
    expect(combined).toBeGreaterThanOrEqual(0.94);
    expect(combined).toBeLessThanOrEqual(1.06);
    expect(combined).toBeCloseTo(Math.min(1.06, Math.max(0.94, base + delta)), 4);
  }
  // 封顶函数本身：天文数也压回界内
  expect(ev(g, '_psocClampFactor(1.5)')).toBe(1.06);
  expect(ev(g, '_psocClampFactor(0.5)')).toBe(0.94);
  expect(ev(g, '_psocClampFactor(NaN)')).toBe(1);
  // 客单：既有每桌花费系数已顶到封顶时套餐增量被压掉、不倒扣；
  // 既有系数 1.10 时合并 = 1.10 + 增量（设计截原样保留）
  ev(g, 'storeDesignTicketFactor = () => 1.45;');
  expect(ev(g, 'popSocialCombinedTicketFactor(3)')).toBe(1.45);
  ev(g, 'storeDesignTicketFactor = () => 1.10;');
  const td = ev(g, 'popSocialTicketDelta(3)');
  expect(ev(g, 'popSocialCombinedTicketFactor(3)')).toBeCloseTo(1.10 + td, 4);
  ev(g, 'storeDesignTicketFactor = () => 0.90;');
  expect(ev(g, 'popSocialCombinedTicketFactor(3)')).toBeCloseTo(0.90 + td, 4);
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行真扣', () => {
  const g = fresh(500);
  const before = snap(g);
  const r = J(g, "popSocialPushDo(2, 'colleagues', {})");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popsocial330')).toBeUndefined();

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, "popSocialPushDo(2, 'colleagues', {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const q = J(g2, "popSocialQuote(2, 'colleagues')");
  expect(J(g2, "popSocialPushDo(2, 'colleagues', { founderConfirmed: true })").ok).toBe(true);
  expect(cash(g2)).toBe(900000 - q.cost);
});

test('坏输入与关店拒绝零副作用', () => {
  const g = fresh();
  ev(g, "GAME.state.stores.list[0].status = '已关店';");
  const before = snap(g);
  expect(J(g, "popSocialPushDo(1, 'friends', {})").ok).toBe(false); // 关店不推
  expect(J(g, "popSocialPushDo('__proto__', 'friends', {})").ok).toBe(false);
  expect(J(g, "popSocialPushDo(999, 'friends', {})").ok).toBe(false);
  expect(J(g, "popSocialPushDo(2, 'vip', {})").ok).toBe(false); // 不认识的档
  expect(J(g, "popSocialPushDo(2, '__proto__', {})").ok).toBe(false);
  expect(ev(g, "popSocialCombinedTrafficFactor('__proto__')")).toBe(1);
  expect(ev(g, 'popSocialCombinedTrafficFactor(null)')).toBe(1);
  expect(ev(g, 'popSocialCombinedTicketFactor(1)')).toBe(1); // 关店恒 1
  expect(ev(g, 'popSocialOf(1)')).toBeNull();
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popsocial330')).toBeUndefined();
});

test('坏档清洗与旧档兼容：原型键/天文数/假套餐收回界内', () => {
  const g = fresh();
  const today = ev(g, 'gDay');
  ev(g, `popSocialRestore(JSON.parse('{"v":9,"seq":1e9,"engagedDay":${today},"packages":{' +
    '"__proto__":{"group":"family","startDay":1,"untilDay":999999},' +
    '"2":{"group":"vip","startDay":${today},"untilDay":999999},' +
    '"3":{"group":"family","startDay":${today},"untilDay":999999,"cost":1e12,"fit":99}},' +
    '"stats":{"costTotal":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.popsocial330');
  expect(Object.keys(st.packages)).toEqual(['3']); // 原型键与假档都收掉
  expect(st.packages['3'].untilDay).toBeLessThanOrEqual(today + 26);
  expect(st.packages['3'].cost).toBeLessThanOrEqual(100000);
  expect(st.packages['3'].fit).toBe(1);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const f = ev(g, 'popSocialCombinedTrafficFactor(3)');
  expect(f).toBeGreaterThanOrEqual(0.94);
  expect(f).toBeLessThanOrEqual(1.06); // 坏档也冲不破总封顶
  expect(ev(g, 'popSocialTrafficDelta(3)')).toBeLessThanOrEqual(0.018);
  ev(g, 'popSocialRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.popsocial330')).toBeUndefined();
  expect(J(g, 'popSocialView()').engaged).toBe(false);
  expect(ev(g, 'popSocialCardHTML()')).toContain('结伴下馆子');
});

test('文案只写游戏世界的事：卡片摆清四类占比花费，不出现实现说法与裸天数', () => {
  const g = fresh();
  expect(ev(g, 'popSocialCardHTML()')).toContain('data-popsoc-push="3|family"');
  expect(J(g, "popSocialPushDo(3, 'family', {})").ok).toBe(true);
  const html = ev(g, 'popSocialCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', 'LOD', '模拟', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('行无疆·客村店');
  for (const name of ['朋友聚餐', '同事午餐', '家庭消费', '情侣约会']) {
    expect(html).toContain(name);
  }
  expect(html).toContain('正推着家庭套餐');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('aria-pressed="false"');
  expect(html).toContain('data-popsoc-push="1|friends"'); // 没推的店按钮还亮着
});
