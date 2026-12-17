/* twin v3.18 C组 · 品牌联名限定活动（虚拟IP，marketing/abtest.js）：
 * 排期→素材送审→付授权费+周边备货开场（过大事聚合门/品牌声量份额）、
 * 限定周边逐日按真实单量消化、暗号日多招多送、调性不合翻车打对折、
 * 增量只乘既有来客入口总封顶不变、复盘与会员券/外卖活动防双计、
 * 排期日历条+倒计时徽标。开局零变化、旧档无 ipCollabs 懒补齐、
 * 坏数据清洗原型键防护。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function fresh(day = 214, cash = 2000000) {
  const g = createGameWithNewMods();
  runInContext(fs.readFileSync(path.join(SB, 'marketing', 'abtest.js'), 'utf8'), g, { filename: 'abtest.js' });
  runInContext(fs.readFileSync(path.join(SB, 'crisis', 'crisis.js'), 'utf8'), g, { filename: 'crisis.js' });
  ev(g, `GAME.state.time.day = ${day};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', revenue: 9000, profit: 2000, health: 90, seats: 80 },
      { id: 2, name: '行无疆·客村店', city: '广州', status: '营业中', revenue: 7000, profit: 1500, health: 88, seats: 60 },
      { id: 3, name: '行无疆·江南西店', city: '广州', status: '营业中', revenue: 6000, profit: 1200, health: 85, seats: 70 },
      { id: 4, name: '行无疆·体育西店', city: '广州', status: '营业中', revenue: 5000, profit: 1000, health: 82, seats: 60 }
    ];
    GAME.state.money.cash = ${cash};
    CRISIS_PARAMS.smearDailyChance = 0; CRISIS_PARAMS.mediaVisitChance = 0; CRISIS_PARAMS.rivalPileChance = 0;
    custState();
    var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = ${day};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }
function tick(g, day) { ev(g, `GAME.state.time.day = ${day}; abDayTick(${day});`); }
function injectDayStats(g, from, to, paidPerStore, revPerStore) {
  ev(g, `GAME.state.sim2.cust = GAME.state.sim2.cust || {};
    GAME.state.sim2.cust.dayStats = GAME.state.sim2.cust.dayStats || {};
    for (var d = ${from}; d <= ${to}; d++) {
      GAME.state.sim2.cust.dayStats[d] = {};
      GAME.state.stores.list.forEach(function (s) {
        GAME.state.sim2.cust.dayStats[d][s.id] = { paid: ${paidPerStore}, revC: ${revPerStore} * 100 };
      });
    }`);
}
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    brand: GAME.state.abtest && GAME.state.abtest.brand ? GAME.state.abtest.brand : null })`);
}
function stubGate(g) {
  ev(g, `GAME.state.gateCalls = [];
  governanceMajorExecuteGate = function (kind, cost, opts) {
    GAME.state.gateCalls.push({ kind: kind, cost: cost, confirmed: !!(opts && opts.founderConfirmed) });
    if (cost >= 10000 && !(opts && opts.founderConfirmed)) {
      return { ok: false, needFounderConfirm: true, founderMustDecide: true,
        blockedBy: ['founder'], majorKind: kind, amountYuan: cost, reason: '这件大事须你亲手拍板' };
    }
    return null;
  };`);
}
function scheduleOk(g, ip = 'xingtu', opts = `{ days: 7, startOffset: 3, merchTier: 'normal' }`) {
  const r = J(g, `GAME.mut.brand.ipSchedule('${ip}', ${opts})`);
  expect(r.ok).toBe(true);
  const id = r.campaign.id;
  const rev = J(g, `GAME.mut.brand.ipReviewCreative('${id}', '行无疆和联名角色一起开场，套餐送限定周边，暗号日对暗号多送一份，欢迎来尝。')`);
  expect(rev.ok).toBe(true);
  return id;
}

test('开局零变化：没排期不建 ipCollabs、客流恒 1、日历条只读无实现词无裸天数', () => {
  const g = fresh();
  expect(ev(g, 'abBrandHasState()')).toBe(false);
  expect(ev(g, 'abTrafficFactor(1, 214)')).toBe(1);
  expect(J(g, 'GAME.sel.ipCollab()').campaigns).toEqual([]);
  const html = ev(g, 'abCenterHTML()');
  expect(html).toContain('和虚拟角色联名，办限定活动');
  expect(html).toContain('星兔漫游记');
  expect(html).toContain('江湖食客传');
  expect(html).toContain('喵掌柜日记');
  expect(html).toContain('限定活动排期日历');
  expect(html).toContain('data-ab-ip-act="schedule"');
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'LLM', '系数', '权重', '第214天']) {
    expect(html).not.toContain(banned);
  }
  expect(ev(g, 'abBrandHasState()')).toBe(false);
  tick(g, 220);
  expect(ev(g, 'abBrandHasState()')).toBe(false);
  expect(cash(g)).toBe(2000000);
});

test('排期→送审→开场：排期不花钱、夸大文案驳回、授权费加周边真扣现金', () => {
  const g = fresh();
  const pre = J(g, `GAME.mut.brand.ipPreview('xingtu', { days: 7, startOffset: 3, merchTier: 'normal' })`);
  expect(pre.ok).toBe(true);
  expect(pre.startDay).toBe(217);
  expect(pre.endDay).toBe(223);
  expect(pre.codeDay).toBe(220);
  expect(pre.licenseFee).toBe(80000);
  expect(pre.merchStock).toBe(25 * 4 * 7);
  expect(pre.merchCost).toBe(700 * 6);
  expect(pre.cost).toBe(84200);
  expect(pre.forecastVisits).toBeGreaterThan(0);
  const r = J(g, `GAME.mut.brand.ipSchedule('xingtu', { days: 7, startOffset: 3, merchTier: 'normal' })`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(2000000); // 排期不花钱
  const id = r.campaign.id;
  // 没过审不能开场
  expect(J(g, `GAME.mut.brand.ipLaunch('${id}')`).ok).toBe(false);
  expect(cash(g)).toBe(2000000);
  // 夸大文案驳回
  const bad = J(g, `GAME.mut.brand.ipReviewCreative('${id}', '行无疆全城第一、最好吃，不来就亏大了！')`);
  expect(bad.ok).toBe(false);
  expect(bad.rejected).toBe(true);
  expect(J(g, `GAME.mut.brand.ipLaunch('${id}')`).ok).toBe(false);
  // 稳妥文案过审后开场真扣
  expect(J(g, `GAME.mut.brand.ipReviewCreative('${id}', '行无疆和星兔漫游记联名限定开场，套餐送星兔杯套与徽章，欢迎来尝。')`).ok).toBe(true);
  const launch = J(g, `GAME.mut.brand.ipLaunch('${id}')`);
  expect(launch.ok).toBe(true);
  expect(launch.cost).toBe(84200);
  expect(cash(g)).toBe(2000000 - 84200);
  expect(launch.campaign.status).toBe('进行中');
  // 同一IP不能叠排、撞期不能排
  expect(J(g, `GAME.mut.brand.ipSchedule('xingtu', { days: 7, startOffset: 14 })`).ok).toBe(false);
  expect(J(g, `GAME.mut.brand.ipSchedule('miaozhanggui', { days: 7, startOffset: 3 })`).ok).toBe(false);
  expect(J(g, `GAME.mut.brand.ipSchedule('__proto__', {})`).ok).toBe(false);
  expect(J(g, `GAME.mut.brand.ipSchedule('constructor', {})`).ok).toBe(false);
});

test('大事聚合门与预算份额：被拦零副作用，确认后才付；已花归品牌声量', () => {
  const g = fresh();
  stubGate(g);
  const id = scheduleOk(g);
  const before = snap(g);
  const blocked = J(g, `GAME.mut.brand.ipLaunch('${id}')`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const ok = J(g, `GAME.mut.brand.ipLaunch('${id}', { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(cash(g)).toBe(2000000 - 84200);
  // 预算份额：品牌声量份额不够时拦下
  const g2 = fresh();
  J(g2, `GAME.mut.brand.setBudget({ period: 'month', total: 60000 })`); // 品牌声量 10% = 6000
  const id2 = scheduleOk(g2, 'miaozhanggui');
  const before2 = snap(g2);
  const b2 = J(g2, `GAME.mut.brand.ipLaunch('${id2}')`);
  expect(b2.ok).toBe(false);
  expect(b2.budgetBlocked).toBe(true);
  expect(snap(g2)).toEqual(before2);
  // 盘子够大时已花现算进品牌声量
  const g3 = fresh();
  J(g3, `GAME.mut.brand.setBudget({ period: 'quarter', total: 1500000 })`);
  const id3 = scheduleOk(g3);
  expect(J(g3, `GAME.mut.brand.ipLaunch('${id3}')`).ok).toBe(true);
  const view = J(g3, 'GAME.mut.brand.budgetView()');
  expect(view.rows.find(x => x.channel === 'brand').spent).toBe(84200);
});

test('来客只乘既有入口：开场前恒1、期间增、暗号日多一截、总封顶不变、暂停止招', () => {
  const g = fresh();
  const id = scheduleOk(g); // 217-223，暗号日 220，traffic=0.10*(0.7+0.3*0.85)=0.0955
  J(g, `GAME.mut.brand.ipLaunch('${id}')`);
  expect(ev(g, 'abBrandTrafficFactor(1, 216)')).toBe(1);
  expect(ev(g, 'abBrandTrafficFactor(1, 217)')).toBeCloseTo(1.0955, 4);
  expect(ev(g, 'abBrandTrafficFactor(1, 220)')).toBeCloseTo(1.1355, 4); // 暗号日 +0.04
  expect(ev(g, 'abBrandTrafficFactor(1, 224)')).toBe(1);
  // 与促销/联名/投放叠满也不破总封顶 1.35
  ev(g, `var b = abBrandState();
    b.promos.push({ id: 'x1', kind: 'secondHalf', name: '第二份半价', status: '进行中', startDay: 217, endDay: 223, traffic: 0.12, cost: 0, daily: [] });
    b.collabs.push({ id: 'x2', partner: 'xinghe', name: '星河商场', status: '进行中', startDay: 217, endDay: 223, traffic: 0.11, cost: 0, daily: [], orderLedger: [], statements: [] });
    b.media.push({ id: 'x3', channel: 'shortVideo', name: '短视频信息流', status: '进行中', startDay: 217, endDay: 223, traffic: 0.07, cost: 0, daily: [] });`);
  expect(ev(g, 'abBrandTrafficFactor(1, 220)')).toBeLessThanOrEqual(1.35);
  expect(ev(g, 'abBrandCampaignRunning(220)')).toBe(true);
  ev(g, 'abBrandPauseAll()');
  expect(ev(g, 'abBrandTrafficFactor(1, 220)')).toBe(1);
});

test('周边消化与复盘：逐日按真实单量送、暗号日多送、剩余作废明说、投入产出算清', () => {
  const g = fresh();
  const id = scheduleOk(g, 'miaozhanggui', `{ days: 7, startOffset: 3, merchTier: 'lean' }`);
  // 授权费 50000，周边 12*4*7=336 份 *6 = 2016
  const launch = J(g, `GAME.mut.brand.ipLaunch('${id}')`);
  expect(launch.cost).toBe(52016);
  injectDayStats(g, 217, 223, 300, 9900); // 每店每日 300 单、营收 9900（账面基线 27000/日 → 实账 39600/日）
  tick(g, 224);
  const view = J(g, 'GAME.sel.ipCollab()');
  const c = view.campaigns[0];
  expect(c.status).toBe('已结束');
  expect(c.recordedDays).toBe(7);
  // 每日单量 1200，八成带周边=96/日，暗号日 144；7 天想送 720 > 库存 336，送完为止
  expect(c.merchGiven).toBe(336);
  expect(c.merchLeft).toBe(0);
  expect(c.merchWaste).toBe(0);
  expect(c.review).toBeTruthy();
  expect(c.review.cost).toBe(52016);
  expect(c.review.attributedRevenue).toBeGreaterThan(0);
  expect(c.review.verdict).toBeTruthy();
  // 复盘列表里有这一场
  const reviews = J(g, 'GAME.mut.brand.reviewList(6)');
  expect(reviews.some(r => r.label.includes('喵掌柜日记'))).toBe(true);
  // 周边备多了：剩余作废值明说
  const g2 = fresh();
  const id2 = scheduleOk(g2, 'miaozhanggui', `{ days: 7, startOffset: 3, merchTier: 'big' }`);
  J(g2, `GAME.mut.brand.ipLaunch('${id2}')`); // 库存 45*4*7=1260
  injectDayStats(g2, 217, 223, 100, 3300); // 每日 400 单 → 送 32/日，暗号日 48
  tick(g2, 224);
  const c2 = J(g2, 'GAME.sel.ipCollab()').campaigns[0];
  expect(c2.merchGiven).toBe(32 * 6 + 48);
  expect(c2.merchLeft).toBe(1260 - 240);
  expect(c2.merchWaste).toBe((1260 - 240) * 6);
  const html = ev(g2, 'abIpCenterHTML()');
  expect(html).toContain('作废值');
  expect(html).toContain('复盘');
});

test('防双计：会员发券/外卖活动同日先留份额，归因增量不放大', () => {
  function run(withReserve) {
    const g = fresh();
    const id = scheduleOk(g, 'miaozhanggui', `{ days: 7, startOffset: 3, merchTier: 'lean' }`);
    J(g, `GAME.mut.brand.ipLaunch('${id}')`);
    if (withReserve) {
      ev(g, `GAME.state.member = GAME.state.member || {};
        GAME.state.member.layer = { campaigns: [{ state: 'open', startDay: 217, settleDay: 223 }] };
        GAME.state.platforms = GAME.state.platforms || {};
        GAME.state.platforms.campaigns = [{ status: '进行中', startDay: 217, endDay: 223, boost: 0.10 }];`);
    }
    injectDayStats(g, 217, 223, 300, 9900);
    tick(g, 224);
    return J(g, 'GAME.sel.ipCollab()').campaigns[0].review;
  }
  const alone = run(false);
  const shared = run(true);
  expect(alone.attributedRevenue).toBeGreaterThan(0);
  expect(shared.attributedRevenue).toBeLessThan(alone.attributedRevenue);
  expect(shared.attributedOrders).toBeLessThan(alone.attributedOrders);
});

test('翻车：调性不合的IP翻车后招客打对折、周边送不动；调性合的更稳', () => {
  const g = fresh();
  // 江湖食客传 fit 0.70 → 逐日翻车机会 1.8%；直接把种子判定结果摆成已翻车验后果
  const id = scheduleOk(g, 'jianghu', `{ days: 14, startOffset: 3, merchTier: 'normal' }`);
  J(g, `GAME.mut.brand.ipLaunch('${id}')`);
  const before = ev(g, 'abBrandTrafficFactor(1, 218)');
  expect(before).toBeGreaterThan(1.05);
  ev(g, `var c = abIpList()[0]; c.flop = true; c.flopDay = 218;`);
  const after = ev(g, 'abBrandTrafficFactor(1, 218)');
  expect(after - 1).toBeCloseTo((before - 1) / 2, 4);
  // 暗号日翻车后也不多招
  const codeDay = J(g, 'GAME.sel.ipCollab()').campaigns[0].codeDay;
  expect(ev(g, `abBrandTrafficFactor(1, ${codeDay})`)).toBeCloseTo(after, 4);
  // 周边消化减半
  injectDayStats(g, 217, 230, 100, 3300); // 每日 400 单
  tick(g, 220); // 记 217/218/219 三天（翻车标记在 218 前已摆好，逐日都按翻车算）
  const c = J(g, 'GAME.sel.ipCollab()').campaigns[0];
  expect(c.merchGiven).toBe(Math.round(400 * 0.08 * 0.5) * 3);
  // 预览把翻车话说在前面：江湖的提醒比喵掌柜重
  const g2 = fresh();
  expect(J(g2, `GAME.mut.brand.ipPreview('jianghu', {})`).fitNote).toContain('翻车');
  expect(J(g2, `GAME.mut.brand.ipPreview('miaozhanggui', {})`).fitNote).toContain('机会小');
  expect(J(g2, `GAME.mut.brand.ipPreview('jianghu', {})`).flopDaily)
    .toBeGreaterThan(J(g2, `GAME.mut.brand.ipPreview('miaozhanggui', {})`).flopDaily);
});

test('取消：未付钱不花钱；已付未开场授权费退八成周边作废；开场后停不下来', () => {
  const g = fresh();
  const r = J(g, `GAME.mut.brand.ipSchedule('xingtu', { days: 7, startOffset: 7 })`);
  const cancel1 = J(g, `GAME.mut.brand.ipCancel('${r.campaign.id}')`);
  expect(cancel1.ok).toBe(true);
  expect(cancel1.refund).toBe(0);
  expect(cash(g)).toBe(2000000);
  const id = scheduleOk(g);
  J(g, `GAME.mut.brand.ipLaunch('${id}')`);
  expect(cash(g)).toBe(2000000 - 84200);
  const cancel2 = J(g, `GAME.mut.brand.ipCancel('${id}')`);
  expect(cancel2.ok).toBe(true);
  expect(cancel2.refund).toBe(64000); // 授权费 80000 退八成，周边 4200 不退
  expect(cash(g)).toBe(2000000 - 84200 + 64000);
  expect(ev(g, 'abBrandTrafficFactor(1, 218)')).toBe(1);
  const id3 = scheduleOk(g, 'miaozhanggui');
  J(g, `GAME.mut.brand.ipLaunch('${id3}')`);
  tick(g, 217);
  expect(J(g, `GAME.mut.brand.ipCancel('${id3}')`).ok).toBe(false);
});

test('日历条与倒计时徽标：排期高亮、暗号日标明、还有几天开场', () => {
  const g = fresh();
  const id = scheduleOk(g);
  J(g, `GAME.mut.brand.ipLaunch('${id}')`);
  let html = ev(g, 'abIpCenterHTML()');
  expect(html).toContain('还有 3 天开场');
  expect(html).toContain('暗号日');
  expect(html).toContain('星兔喊你吃饭');
  expect(html).toContain('data-ab-ip-act="cancel"');
  tick(g, 220); // 暗号日当天
  html = ev(g, 'abIpCenterHTML()');
  expect(html).toContain('今天暗号日');
  tick(g, 221);
  html = ev(g, 'abIpCenterHTML()');
  expect(html).toContain('还剩 3 天');
  for (const banned of ['状态机', '内部模型', '模型口径', 'LLM', '系数', '第220天', '第221天']) {
    expect(html).not.toContain(banned);
  }
});

test('坏数据清洗与原型键防护：白名单IP/状态、数值收回界内、旧档可读', () => {
  const g = fresh();
  ev(g, `GAME.state.abtest = GAME.state.abtest || { seq: 0, current: null, history: [], rollout: null, _day: 214 };
    GAME.state.abtest.brand = { seq: 9, promos: [], collabs: [], endorsers: [], launches: [], media: [],
      pausedAll: false, pausedDay: -1, log: [], _day: 214,
      ipCollabs: [
        { id: 'bad1', ipKey: '__proto__', status: '进行中', startDay: 214, endDay: 220, traffic: 9 },
        { id: 'bad2', ipKey: 'xingtu', status: '乱写的', startDay: -5, endDay: 999999, traffic: 9,
          cost: 1e12, merchStock: 100, merchGiven: 99999, creative: 'x'.repeat(500),
          evil: 'polluted', daily: [{ day: 'x', orders: -3, revenue: 'y' }, null, 'junk'] },
        'junk', null
      ] };`);
  const list = J(g, 'abIpList()');
  expect(list.length).toBe(1);
  expect(list[0].id).toBe('bad2');
  expect(list[0].status).toBe('已取消');
  expect(list[0].traffic).toBeLessThanOrEqual(0.2);
  expect(list[0].cost).toBeLessThanOrEqual(1e7);
  expect(list[0].merchGiven).toBeLessThanOrEqual(100);
  expect(list[0].merchLeft).toBe(0);
  expect(list[0].creative.length).toBeLessThanOrEqual(120);
  expect(list[0].evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'abBrandTrafficFactor(1, 214)')).toBe(1);
  // 旧档没有 ipCollabs：读口空、排期照常懒补齐
  const g2 = fresh();
  ev(g2, `GAME.state.abtest = { seq: 0, current: null, history: [], rollout: null, _day: 214,
    brand: { seq: 1, promos: [], collabs: [], endorsers: [], launches: [], media: [],
      pausedAll: false, pausedDay: -1, log: [], _day: 214 } };`);
  expect(J(g2, 'GAME.sel.ipCollab()').campaigns).toEqual([]);
  expect(ev(g2, 'abBrandTrafficFactor(1, 214)')).toBe(1);
  const id = scheduleOk(g2);
  expect(J(g2, `GAME.mut.brand.ipLaunch('${id}')`).ok).toBe(true);
  // 存档往返：JSON 克隆后恢复，活动与周边账都在
  const saved = ev(g2, 'JSON.stringify(GAME.state.abtest)');
  const g3 = fresh();
  ev(g3, `GAME.state.abtest = JSON.parse(${JSON.stringify(saved)}); abRestore();`);
  const view = J(g3, 'GAME.sel.ipCollab()');
  expect(view.campaigns.length).toBe(1);
  expect(view.campaigns[0].status).toBe('进行中');
  expect(view.campaigns[0].merchStock).toBe(700);
});
