/* twin v3.62 · 这场天气怎么传到店里（causal362.js）：区域
 * 暴雨→路上堵与配送时效→客人堂食外卖结构→门店订单成本
 * →利润拆解，五步追踪只读现账拆解不另造系数不双计；没
 * 下雨的城不跟着变；老板亲手安排经天气安排现有出口真办
 * （骑手补贴/备货/营业安排），平稳天气只预警回看不造假
 * 扣款；拒绝零副作用，只看不落键。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 302 = 2027年3月1日，各城晴；次日 303 广州暴雨、
 * 北京晴、深圳晴。广州1店日营收 ¥10,000（本城就这一家，
 * 暴雨合计约多花营收的 6% = ¥600），北京1店 ¥8,000。
 * 广州1店外卖占 40%、约 80 单、堂食约 120 单；已送到
 * 4 单平均 45 分钟、2 单超时。 */
function fresh(withDyn = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withDyn) load(g, 'dyncity.js');
  load(g, 'store-delivery-ops.js');
  load(g, 'causal362.js');
  ev(g, `
  GAME.state.time.day = 302;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '快餐',
      area: 150, seats: 60, staff: 12, status: '营业中', revenue: 10000, todayCust: 300 },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '朝阳', kind: '火锅',
      area: 120, seats: 50, staff: 10, status: '营业中', revenue: 8000, todayCust: 200 }
  ];
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.delivery = { orders: [0, 1, 2, 3].map(function (i) {
    return { storeId: 1, type: 'delivery', state: 'signed', etaMin: 35,
      timeline: { placed: 302 * 1440, signed: 302 * 1440 + (i < 2 ? 55 : 35) },
      cost: { compensation: i < 2 ? 10 : 0 } };
  }), riders: [], zones: [] };
  storeOrderView = function (store) {
    return store.id === 1
      ? { deliveryPct: 40, deliveryOrders: 80, orders: 200, kitchenQueue: 3, waitMin: 12 }
      : { deliveryPct: 30, deliveryOrders: 45, orders: 150, kitchenQueue: 1, waitMin: 8 };
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  eco: GAME.state.eco || null, cross: GAME.state.cross || null })`);

test('一条链摆清：源头天气→路上→客人→这家店的账→插手处，钱只拆不扣', () => {
  const g = fresh();
  const v = J(g, `causal362View(1, { day: 303 })`);
  expect(v.known).toBe(true);
  expect(v.weather).toMatchObject({ city: '广州', weather: 'storm', name: '暴雨', extreme: true });
  expect(v.chain.map(c => c.step)).toEqual(
    ['源头天气', '传到路上', '传到客人', '落到这家店的账', '你能插手']);
  expect(v.chain[0].text).toContain('2027年3月2日');
  expect(v.chain[0].text).toContain('广州·天河是暴雨');
  expect(v.chain[0].text).toContain('北京晴');
  /* 路上：午市拥堵暴雨 86 分、晴天 62 分，都读现账 */
  expect(v.road.congestion).toBe(0.86);
  expect(v.road.congestionSun).toBe(0.62);
  expect(v.road.deliveryTimeFactor).toBeGreaterThan(v.road.deliveryTimeSun);
  expect(v.road.timeoutPct).toBe(60);
  expect(v.chain[1].text).toContain('超时风险约 +60%');
  /* 客人：到店 -22%、外卖 +45% 读现账；广州店不再另压一截 */
  expect(v.guests.dinePct).toBe(-22);
  expect(v.guests.takeoutPct).toBe(45);
  expect(v.guests.storeFactor).toBe(1);
  expect(v.chain[2].text).toContain('不再另压一截');
  expect(v.guests.deliveryPct).toBe(40);
  expect(v.guests.deliveryOrders).toBe(80);
  expect(v.guests.dineOrders).toBe(120);
  expect(v.guests.avgMin).toBe(45);
  expect(v.guests.lateOrders).toBe(2);
  /* 账：本城合计 ¥600 全摊到这家店，占日营收 6%；
   * 超时预计赔付 ¥20 已含在里面，不另加一遍 */
  expect(v.impact.cityBaseLossYuan).toBe(600);
  expect(v.impact.storeShareYuan).toBe(600);
  expect(v.impact.sharePct).toBe(6);
  expect(v.impact.expectedCompYuan).toBe(20);
  expect(v.impact.text).toContain('不另加一遍');
  expect(v.impact.text).toContain('还没结就一分钱没动');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000);
  /* 明日预警 + 能插手：三项安排按全公司 2 家店算钱 */
  expect(v.warning.name).toBe('暴雨');
  expect(v.warning.text).toContain('气象台说明天广州暴雨');
  expect(v.canRespond).toBe(true);
  expect(v.respondForDay).toBe(303);
  const rider = v.actions.find(a => a.key === 'rider');
  expect(rider.costYuan).toBe(180); /* 每店 ¥90 × 在营 2 家 */
  expect(rider.can).toBe(true);
  const html = ev(g, `causal362CardHTML(1, { day: 303 })`);
  expect(html).toContain('怎么传到店里');
  expect(html).toContain('亲手给骑手加补贴');
  expect(html).toContain('各座城各算各的');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('rgba(16,37,30,.96)'); /* 深玻璃 */
  expect(html).toContain('#fbf6ea'); /* 暖象牙 */
  expect(html).toContain('#b08d3e'); /* 黄铜金 */
  for (const bad of ['引擎', '事件队列', '状态机', '模型', 'LLM', '系数']) {
    expect(html).not.toContain(bad);
  }
  expect(ev(g, `typeof causal362Mount`)).toBe('function');
  expect(ev(g, `typeof causal362Bind`)).toBe('function');
});

test('区域差异：没下雨的城不跟着变，损耗为零、路上客人按晴天算', () => {
  const g = fresh();
  const gz = J(g, `causal362View(1, { day: 303 })`);
  const bj = J(g, `causal362View(2, { day: 303 })`);
  expect(bj.weather).toMatchObject({ city: '北京', weather: 'sun', name: '晴', extreme: false });
  expect(bj.guests.dinePct).toBe(0);
  expect(bj.guests.takeoutPct).toBe(0);
  expect(bj.road.congestion).toBe(bj.road.congestionSun);
  expect(bj.impact.cityBaseLossYuan).toBe(0);
  expect(bj.impact.storeShareYuan).toBe(0);
  expect(bj.impact.text).toContain('不跟着别座城的坏天气一起扣');
  expect(bj.chain[0].text).toContain('广州暴雨');
  /* 跨城只有现账本来就有的相对差，卡上明说不藏着 */
  expect(bj.guests.storeFactor).toBeGreaterThan(1);
  expect(bj.chain[2].text).toContain('跟广州那天的天气比');
  /* 区域清单：广州受影响、北京没跟着变 */
  const regions = Object.fromEntries(gz.regions.map(r => [r.city, r]));
  expect(regions['广州']).toMatchObject({ affected: true, baseLoss: 600 });
  expect(regions['北京']).toMatchObject({ affected: false, baseLoss: 0, name: '晴' });
  expect(gz.regions[0].city).toBe('广州');
});

test('只看不落键、开局零变化：看卡选店翻日子都不动账、不改记住的城市', () => {
  const g = fresh();
  const before = snap(g);
  ev(g, `causal362CardHTML(1, { day: 303 }); causal362View(2, { day: 303 });
    causal362View(1); _causal362SelStore = 2; causal362CardHTML()`);
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal362)`)).toBe(false);
  expect(ev(g, `!!(GAME.state.eco && GAME.state.eco.dyn242)`)).toBe(false);
  /* 天气账已经记住北京时，看广州的卡也不许把记住的城市冲掉 */
  ev(g, `GAME.state.eco.dyn242 = { wxCity: '北京', wxLat: 39.9 };`);
  const before2 = snap(g);
  ev(g, `causal362View(1, { day: 303 }); causal362CardHTML(1, { day: 303 })`);
  expect(snap(g)).toEqual(before2);
  expect(ev(g, `GAME.state.eco.dyn242.wxCity`)).toBe('北京');
});

test('亲手提前安排：经天气安排真办扣钱、台账记干预、结账后回看省下多少', () => {
  const g = fresh();
  const r = J(g, `causal362Respond(1, 'rider', {})`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^TQ-20270301-001$/);
  expect(r.forDay).toBe(303);
  expect(r.reviewDay).toBe(304);
  expect(r.reviewTxt).toBe('2027年3月3日');
  expect(r.cost).toBe(180);
  expect(r.basis).toContain('约多花 ¥600');
  expect(r.basis).toContain('老板亲手给骑手加补贴');
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 180);
  /* 安排真在天气账上生效，少花成数与骑手提速按现账 */
  const prep = J(g, `DynCity.wxPrepFactors(303)`);
  expect(prep.lossMul).toBe(0.62);
  expect(prep.riderSpeedMul).toBe(1.12);
  const v = J(g, `causal362View(1)`);
  expect(v.entries).toHaveLength(1);
  expect(v.entries[0].docNo).toBe(r.docNo);
  expect(v.actions.find(a => a.key === 'rider').arranged).toBe(true);
  /* 同一项再安排拒绝，钱与台账都不动 */
  const before = snap(g);
  const again = J(g, `causal362Respond(1, 'rider', {})`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('arranged');
  expect(snap(g)).toEqual(before);
  /* 暴雨那天结账：合计 ¥600 按安排少扣，只扣一次 */
  ev(g, `GAME.state.time.day = 303;`);
  const rec = J(g, `DynCity.wxSettle(303)`);
  expect(rec.baseLoss).toBe(600);
  expect(rec.charged).toBe(372);
  expect(rec.avoided).toBe(228);
  expect(ev(g, `GAME.state.money.cash`)).toBe(500000 - 180 - 372);
  expect(ev(g, `DynCity.wxSettle(303)`)).toBeNull(); /* 不重复扣 */
  /* 次日回看：只对照省下多少，不另结钱 */
  ev(g, `GAME.state.time.day = 304;`);
  const cashBefore = ev(g, `GAME.state.money.cash`);
  const v2 = J(g, `causal362View(1, { day: 303 })`);
  expect(v2.entries[0].outcomeDone).toBe(true);
  expect(v2.entries[0].outcomeTxt).toContain('省下约 ¥228');
  expect(v2.entries[0].outcomeTxt).toContain('不另结一笔钱');
  expect(v2.impact.settled.charged).toBe(372);
  expect(ev(g, `GAME.state.money.cash`)).toBe(cashBefore);
  const html = ev(g, `causal362CardHTML(1, { day: 303 })`);
  expect(html).toContain('这家店插过手的事');
  expect(html).toContain(r.docNo);
});

test('拒绝零副作用：假店、假安排、平稳天气、日子太远、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `causal362Respond(999, 'rider', {})`).reason).toBe('store');
  expect(J(g, `causal362Respond('__proto__', 'rider', {})`).reason).toBe('store');
  expect(J(g, `causal362Respond(1, '关门', {})`).reason).toBe('action');
  /* 今天各城晴，安排今天就是白花钱，拒绝不造假扣款 */
  expect(J(g, `causal362Respond(1, 'rider', { forDay: 302 })`).reason).toBe('calm');
  expect(J(g, `causal362Respond(1, 'rider', { forDay: 305 })`).reason).toBe('far');
  expect(J(g, `causal362Respond(1, 'rider', { forDay: 301 })`).reason).toBe('past');
  expect(snap(g)).toEqual(before);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal362)`)).toBe(false);
  /* 现金不够：钱不动、本卡台账不记 */
  ev(g, `GAME.state.money.cash = 10;`);
  const poor = J(g, `causal362Respond(1, 'rider', {})`);
  expect(poor.ok).toBe(false);
  expect(ev(g, `GAME.state.money.cash`)).toBe(10);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal362)`)).toBe(false);
  const v = J(g, `causal362View(1)`);
  expect(v.canRespond).toBe(false);
  expect(v.whyNot).toContain('现金不够');
});

test('平稳天气只预警回看：没预警不摆安排按钮，认不出的城明说暂缺', () => {
  const g = fresh();
  ev(g, `GAME.state.time.day = 296;`); /* 次日广州晴 */
  const v = J(g, `causal362View(1)`);
  expect(v.known).toBe(true);
  expect(v.warning).toBeNull();
  expect(v.canRespond).toBe(false);
  expect(v.whyNot).toContain('不用额外花钱');
  const html = ev(g, `causal362CardHTML(1)`);
  expect(html).not.toContain('data-causal362-action');
  /* 认不出的城不拿别城天气冒充 */
  ev(g, `GAME.state.stores.list[0].city = '武汉';`);
  const v2 = J(g, `causal362View(1)`);
  expect(v2.known).toBe(false);
  expect(v2.chain).toEqual([]);
  expect(v2.missing.join('')).toContain('暂缺');
  expect(J(g, `causal362Respond(1, 'rider', {})`).ok).toBe(false);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal362)`)).toBe(false);
});

test('读不到明说暂缺不编：天气账不在场不摆链、不干预', () => {
  const g = fresh(false);
  const v = J(g, `causal362View(1)`);
  expect(v.known).toBe(false);
  expect(v.chain).toEqual([]);
  expect(v.missing.join('')).toContain('暂缺');
  const before = snap(g);
  expect(J(g, `causal362Respond(1, 'rider', {})`).reason).toBe('missing');
  expect(snap(g)).toEqual(before);
});

test('读档清洗：白名单、原型键丢弃、未来日子收回、旧档清残留', () => {
  const g = fresh();
  ev(g, `causal362Respond(1, 'rider', {});`);
  expect(ev(g, `!!GAME.state.cross.causal362`)).toBe(true);
  ev(g, `causal362Restore({
    v: 9, seq: 5, engagedDay: 99999, evil: 'x',
    entries: [
      { docNo: 'TQ-20270301-005', kind: 'respond', storeId: 1,
        storeName: '行无疆·广州1店', city: '广州', action: 'rider',
        actionName: '给骑手加补贴', cost: 180, stores: 2,
        weather: 'storm', weatherName: '暴雨',
        day: 99999, forDay: 99999, reviewDay: 99999,
        basis: '提前安排', extra: 'drop' },
      { docNo: 'TQ-20270301-006', kind: 'hack', storeId: 1,
        action: 'rider', weather: 'storm', cost: 180, day: 302 },
      { docNo: 'XX-1', kind: 'respond', storeId: '__proto__',
        action: 'rider', weather: 'storm', cost: 180, day: 302 }
    ] });`);
  const st = J(g, `GAME.state.cross.causal362`);
  expect(st.v).toBe(1);
  expect(st.evil).toBeUndefined();
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].extra).toBeUndefined();
  expect(st.entries[0].day).toBeLessThanOrEqual(302);
  expect(st.entries[0].forDay).toBeLessThanOrEqual(st.entries[0].day + 1);
  expect(st.entries[0].reviewDay).toBe(st.entries[0].forDay + 1);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
  ev(g, `causal362Restore(undefined);`);
  expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.causal362)`)).toBe(false);
});
