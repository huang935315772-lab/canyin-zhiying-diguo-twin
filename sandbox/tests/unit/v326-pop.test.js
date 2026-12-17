/* twin v3.26 A组 · 周边居民三级区域统计层（pop-ops.js）：
 * 街坊画像按门店城市/商圈/业态/营收确定性演算、属性互相
 * 咬合（收入高→价格敏感低/开车多，年轻人多→外卖夜宵旺）；
 * 天气/周末节假日/发薪旬/促销/拥堵只算这片街坊与别处不
 * 一样的那一截，不与大盘重复；来客只经 popTrafficFactor
 * 一处出口封顶 0.94–1.06，没调研没调整恒 1 开局零变化；
 * 老板亲手调研（真扣钱等天数）→按口味调整（真扣、管一
 * 个月、到期回落），拒绝零副作用、坏档清洗、原型键防护。 */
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
  const g = createGame();
  load(g, 'pop-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·大学城店', city: '广州', zone: '番禺大学城', kind: '粉面',
      seats: 60, area: 140, health: 85, rating: 4.4, revenue: 4200, status: '营业中' },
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
    popops326: (GAME.state.cross && GAME.state.cross.popops326) || null })`);
}
const prof = (g, id) => J(g, `popProfileOf(${id})`);
/* 找某个「月日」对应的游戏天（日历锚点第 1 天 = 2026-05-04） */
function dayOf(g, month, date) {
  return ev(g, `(() => { for (let d = 1; d < 800; d++) { const t = gameDate(d);
    if (t.getMonth() + 1 === ${month} && t.getDate() === ${date}) return d; } return -1; })()`);
}

test('开局零变化：看卡不落键不动账，来客系数恒 1，画像确定性同商圈同样子', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'popOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.stores.length).toBe(3);
  expect(v.surveyedCount).toBe(0);
  for (const id of [1, 2, 3]) {
    expect(ev(g, `popTrafficFactor(${id})`)).toBe(1);
    expect(ev(g, `popTrafficFactor(${id}, ${ev(g, 'gDay') + 30})`)).toBe(1);
    expect(prof(g, id)).toEqual(prof(g, id)); // 同一家店每次打开同一个画像
  }
  const html = ev(g, 'popCardHTML()');
  expect(html).toContain('周边居民');
  expect(html).toContain('街坊画像');
  expect(html).toContain('data-pop-survey=');
  expect(J(g, 'popOpsTick()')).toEqual({ surveysDone: 0, adjustsExpired: 0 });
  expect(J(g, 'popOpsKpis()').length).toBe(4);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popops326')).toBeUndefined();
});

test('属性互相咬合：收入高价格敏感低开车多，年轻人多外卖夜宵旺，家庭多周末旺', () => {
  const g = fresh();
  const campus = prof(g, 1), office = prof(g, 2), home = prof(g, 3);
  expect(campus.zoneName).toBe('大学城边');
  expect(office.zoneName).toBe('写字楼片区');
  expect(home.zoneName).toBe('居民社区');
  // 陆家嘴收入档明显高于大学城 → 价格敏感更低、开车来的更多、人均舍得花更多
  expect(office.income).toBeGreaterThan(campus.income + 0.25);
  expect(office.priceSens).toBeLessThan(campus.priceSens);
  expect(office.car).toBeGreaterThan(campus.car);
  expect(office.avgSpend).toBeGreaterThan(campus.avgSpend + 25);
  expect(campus.priceName).toBe('对价格敏感');
  // 大学城年轻人多 → 外卖与夜宵都比居民社区旺，步行来的多
  expect(campus.youth).toBeGreaterThan(home.youth + 0.15);
  expect(campus.takeout).toBeGreaterThan(home.takeout);
  expect(campus.night).toBeGreaterThan(home.night);
  expect(campus.walk).toBeGreaterThan(office.walk);
  // 出行方式四项凑满一整份
  for (const p of [campus, office, home]) {
    expect(p.car + p.metro + p.walk + p.bus).toBeGreaterThan(0.97);
    expect(p.car + p.metro + p.walk + p.bus).toBeLessThan(1.03);
    expect(p.topKinds.length).toBe(3);
    expect(p.scaleHighWan).toBeGreaterThan(p.scaleLowWan); // 没调研报宽区间明说估算
  }
  expect(campus.topKinds).toContain('粉面'); // 年轻人+价格敏感，粉面靠前
  expect(office.topKinds).toContain('快餐'); // 上班族多，午市快餐靠前
  expect(home.topKinds[0]).toBe('粤菜'); // 广州家庭社区，粤菜居首
  expect(home.fit).toBeGreaterThan(0.8); // 业态正对街坊口味
});

test('环境反应：雨天步行街坊掉得狠、堵车开车街坊掉、周末写字楼淡社区旺、发薪旬松一截', () => {
  const g = fresh();
  const today = ev(g, 'gDay');
  // 天气读城里现成的天气账： stub 成暴雨，大学城（步行多）环境差比陆家嘴更负
  ev(g, `DynCity = { wxForecast: () => 'storm', congestionIndex: () => 0.2 };`);
  const rainCampus = J(g, `popDemandOf(1, ${today})`);
  const rainOffice = J(g, `popDemandOf(2, ${today})`);
  expect(rainCampus.weatherKnown).toBe(true);
  expect(rainCampus.envDelta).toBeLessThan(rainOffice.envDelta);
  expect(rainCampus.parts.some(x => x.name === '暴雨')).toBe(true);
  // 晴天同一天环境差回升（只算街坊差，不重复压大盘）
  ev(g, `DynCity = { wxForecast: () => 'sun', congestionIndex: () => 0.2 };`);
  expect(J(g, `popDemandOf(1, ${today})`).envDelta).toBeGreaterThan(rainCampus.envDelta);
  // 路上堵：开车多的陆家嘴掉，步行多的大学城基本不掉
  ev(g, `DynCity = { wxForecast: () => 'sun', congestionIndex: () => 0.9 };`);
  const jamOffice = J(g, `popDemandOf(2, ${today})`);
  expect(jamOffice.parts.some(x => x.name === '路上拥堵' && x.deltaPct < 0)).toBe(true);
  // 周末：找一个周六，写字楼环境差为负、居民社区为正
  const sat = ev(g, `(() => { for (let d = 214; d < 260; d++) if (gameDate(d).getDay() === 6) return d; })()`);
  ev(g, `DynCity = { wxForecast: () => 'sun', congestionIndex: () => 0.2 };`);
  expect(J(g, `popDemandOf(2, ${sat})`).envDelta).toBeLessThan(0);
  expect(J(g, `popDemandOf(3, ${sat})`).envDelta).toBeGreaterThan(0);
  // 节假日（国庆）：家庭社区旺
  const oct1 = dayOf(g, 10, 1);
  const hol = J(g, `popDemandOf(3, ${oct1})`);
  expect(hol.holiday).toBe(true);
  expect(hol.parts.some(x => x.name === '节假日' && x.deltaPct > 0)).toBe(true);
  // 发薪旬（每月 10–16 日按日期推导明说）：有这一截、方向为正
  const payDay = dayOf(g, 12, 12);
  const pay = J(g, `popDemandOf(1, ${payDay})`);
  expect(pay.parts.some(x => x.name === '发薪旬' && x.deltaPct > 0)).toBe(true);
  // 促销在跑：价格敏感的大学城多吃一截（只算敏感差，促销本身别处已算）
  ev(g, `groupbuyTrafficBonus = () => 0.05;`);
  const promo = J(g, `popDemandOf(1, ${payDay})`);
  expect(promo.promo).toBe(true);
  expect(promo.envDelta).toBeGreaterThan(pay.envDelta);
  // 天气账不在场：明说暂缺、环境差不瞎编天气那截
  ev(g, `DynCity = undefined; groupbuyTrafficBonus = undefined;`);
  const noWx = J(g, `popDemandOf(1, ${today})`);
  expect(noWx.weatherKnown).toBe(false);
  expect(noWx.parts.some(x => ['暴雨', '下雨', '高温', '寒潮'].includes(x.name))).toBe(false);
  // 环境差封顶 ±2.5 个百分点，什么日子都不越界
  for (let d = today; d < today + 120; d += 7) {
    for (const id of [1, 2, 3]) {
      const e = J(g, `popDemandOf(${id}, ${d})`).envDelta;
      expect(e).toBeGreaterThanOrEqual(-0.025);
      expect(e).toBeLessThanOrEqual(0.025);
    }
  }
});

test('调研→调整因果链：真扣钱等天数、准数与建议、调整期来客多一截封顶、到期回落', () => {
  const g = fresh();
  const cash0 = cash(g);
  // 没调研先调整：拒绝零副作用
  const before0 = snap(g);
  const early = J(g, 'popAdjustDo(3, {})');
  expect(early.ok).toBe(false);
  expect(early.msg).toContain('还没做过居民调研');
  expect(snap(g)).toEqual(before0);
  // 调研报价：底子 3000 + 周边人数×350，取整到百；等天数明说
  const q = J(g, 'popSurveyQuote(3)');
  const p0 = prof(g, 3);
  expect(q.cost).toBe(Math.round((3000 + p0.scaleWan * 350) / 100) * 100);
  expect(q.days).toBeGreaterThanOrEqual(3);
  const r = J(g, 'popSurveyDo(3, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q.cost);
  expect(ev(g, 'popTrafficFactor(3)')).toBe(1); // 调研中来客不变
  // 调研中重复调研、抢先调整都拒绝零副作用
  const before1 = snap(g);
  expect(J(g, 'popSurveyDo(3, {})').ok).toBe(false);
  expect(J(g, 'popAdjustDo(3, {})').msg).toContain('还没出来');
  expect(snap(g)).toEqual(before1);
  // 等到出结果：日界提醒一次，画像区间变窄、建议明说
  adv(g, q.days);
  expect(J(g, 'popOpsTick()').surveysDone).toBe(1);
  expect(J(g, 'popOpsTick()').surveysDone).toBe(0);
  const p1 = prof(g, 3);
  expect(p1.surveyed).toBe(true);
  expect(p1.scaleHighWan - p1.scaleLowWan).toBeLessThan(p0.scaleHighWan - p0.scaleLowWan);
  const row = J(g, 'popOpsView()').stores.find(x => x.storeId === 3);
  expect(row.hints.join('')).toContain('街坊最爱粤菜');
  expect(row.hints.join('')).toContain('改不改价老板自己定'); // 建议不自动改价
  // 结果新鲜期内重复调研拒绝
  expect(J(g, 'popSurveyDo(3, {})').ok).toBe(false);
  // 按口味调整：真扣 800+座位×6，管 30 天，来客多一截且封顶内
  const aq = J(g, 'popAdjustQuote(3)');
  expect(aq.cost).toBe(800 + 80 * 6);
  expect(aq.gainPct).toBeGreaterThan(3);
  const cash1 = cash(g);
  const ar = J(g, 'popAdjustDo(3, {})');
  expect(ar.ok).toBe(true);
  expect(cash(g)).toBe(cash1 - aq.cost);
  const f = ev(g, 'popTrafficFactor(3)');
  expect(f).toBeGreaterThan(1.01);
  expect(f).toBeLessThanOrEqual(1.06);
  expect(ev(g, 'popTrafficFactor(1)')).toBe(1); // 没调整的店恒 1
  // 调整期内重复调整（还剩 >7 天）拒绝零副作用
  const before2 = snap(g);
  expect(J(g, 'popAdjustDo(3, {})').ok).toBe(false);
  expect(snap(g)).toEqual(before2);
  // 整个调整期+之后系数都在 0.94–1.06 内，到期回落 1 且提醒一次
  const today = ev(g, 'gDay');
  for (let d = today; d < today + 60; d++) {
    const x = ev(g, `popTrafficFactor(3, ${d})`);
    expect(x).toBeGreaterThanOrEqual(0.94);
    expect(x).toBeLessThanOrEqual(1.06);
  }
  adv(g, 31);
  expect(ev(g, 'popTrafficFactor(3)')).toBe(1);
  expect(J(g, 'popOpsTick()').adjustsExpired).toBe(1);
  expect(J(g, 'popOpsTick()').adjustsExpired).toBe(0);
  // 封顶函数本身：天文数也压回 0.94–1.06
  expect(ev(g, '_popClampFactor(1.5)')).toBe(1.06);
  expect(ev(g, '_popClampFactor(0.5)')).toBe(0.94);
  expect(ev(g, '_popClampFactor(NaN)')).toBe(1);
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行真扣', () => {
  const g = fresh(1000);
  const before = snap(g);
  const r = J(g, 'popSurveyDo(2, {})');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popops326')).toBeUndefined();

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, 'popSurveyDo(2, {})');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const q = J(g2, 'popSurveyQuote(2)');
  const ok = J(g2, 'popSurveyDo(2, { founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(900000 - q.cost);
});

test('坏输入与关店拒绝零副作用，商圈暂缺明说', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list.push({ id: 4, name: '行无疆·新店', city: '杭州', kind: '烘焙',
    seats: 40, revenue: 3000, rating: 4.3, status: '营业中' });
  GAME.state.stores.list[0].status = '已关店';`);
  const before = snap(g);
  expect(J(g, 'popSurveyDo(1, {})').ok).toBe(false); // 关店不调研
  expect(J(g, "popSurveyDo('__proto__', {})").ok).toBe(false);
  expect(J(g, 'popSurveyDo(999, {})').ok).toBe(false);
  expect(J(g, "popAdjustDo('constructor', {})").ok).toBe(false);
  expect(ev(g, "popTrafficFactor('__proto__')")).toBe(1);
  expect(ev(g, 'popTrafficFactor(null)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.popops326')).toBeUndefined();
  const p = prof(g, 4);
  expect(p.zoneKnown).toBe(false);
  expect(ev(g, 'popCardHTML()')).toContain('商圈暂缺');
});

test('坏档清洗与旧档兼容：原型键/天文数/假调研假调整收回界内', () => {
  const g = fresh();
  const today = ev(g, 'gDay');
  ev(g, `popOpsRestore(JSON.parse('{"v":9,"seq":1e9,"engagedDay":${today},"surveys":{' +
    '"__proto__":{"startDay":1,"doneDay":2},' +
    '"广州|海珠客村":{"city":"广州","zone":"海珠客村","startDay":${today},"doneDay":999999,"cost":1e12}},' +
    '"adjusts":{"__proto__":{"startDay":1,"untilDay":999999},' +
    '"3":{"startDay":${today},"untilDay":999999,"cost":1e12,"fit":99}},' +
    '"stats":{"costTotal":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.popops326');
  expect(Object.keys(st.surveys)).toEqual(['广州|海珠客村']);
  expect(st.surveys['广州|海珠客村'].doneDay).toBeLessThanOrEqual(today + 14);
  expect(st.surveys['广州|海珠客村'].cost).toBeLessThanOrEqual(100000);
  expect(Object.keys(st.adjusts)).toEqual(['3']);
  expect(st.adjusts['3'].untilDay).toBeLessThanOrEqual(today + 37);
  expect(st.adjusts['3'].fit).toBe(1); // 假契合度钳回 1
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const f = ev(g, 'popTrafficFactor(3)');
  expect(f).toBeGreaterThanOrEqual(0.94);
  expect(f).toBeLessThanOrEqual(1.06); // 坏档也冲不破封顶
  ev(g, 'popOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.popops326')).toBeUndefined();
  expect(J(g, 'popOpsView()').engaged).toBe(false);
  expect(ev(g, 'popCardHTML()')).toContain('周边居民');
});

test('文案只写游戏世界的事：卡片摆清画像热度花费，不出现实现说法与裸天数', () => {
  const g = fresh();
  const q = J(g, 'popSurveyQuote(3)');
  expect(J(g, 'popSurveyDo(3, {})').ok).toBe(true);
  adv(g, q.days);
  expect(ev(g, 'popCardHTML()')).toContain('data-pop-adjust="3"'); // 调研完调整按钮亮起
  expect(J(g, 'popAdjustDo(3, {})').ok).toBe(true);
  const html = ev(g, 'popCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', 'LOD', '模拟', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('行无疆·客村店');
  expect(html).toContain('需求热度');
  expect(html).toContain('街坊最爱');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('aria-pressed="false"');
  expect(html).toContain('data-pop-survey=');
  expect(html).toContain('按街坊口味调整');
});
