/* twin v2.73 因果联动组：三条此前断裂/孤岛的因果链做实。
 * 一、食安口碑（cross.js qa repScore，此前只在质量安全页展示、
 *     召回掉分不影响任何生意）→ 外卖平台曝光：只经
 *     qaPlatformFactor 一处进 platExposureOf，满分恒 1、封顶
 *     八成二；平台评分与堂食门店评分是另外两笔，不重复算。
 * 二、员工满意度（此前只进部门效率与离职意愿）→ 门店来客：
 *     只经 staffServiceFactor 一处，sim 来客与 cust2 需求基数
 *     乘同一个值、两条路径互斥；平均 65–80 分恒 1（开局约
 *     72 分零变化），封顶九成五五到一点零三。
 * 三、客人评价（品牌口碑，此前只卡加盟开放门槛；招商期次看
 *     的是牌子响不响）→ 加盟商大会现场与区域代理带来的人数：
 *     只经 frBrandLeadDelta 一处，60–74 分增减为 0，封顶 ±2
 *     位且至少来 1 位；与招商期次那批登记的人不重复算。
 * 新增界面文案逐行复查：只写游戏世界里的事（谁、发生了什么、
 * 有什么影响），无架构词。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

/* ---------- 一、食安口碑 → 外卖平台人气 ---------- */
function platformGame() {
  const g = createGame();
  load(g, 'delivery.js'); load(g, 'competition/rivals.js'); load(g, 'platform/platforms.js');
  ev(g, `GAME.mut.platforms.signContract('meituan', {})`);
  return g;
}
const exposure1 = (g) => ev(g, `platformState().storefronts.find(f => f.storeId === 1 && f.platformId === 'meituan').exposure`);
const recompute = (g) => ev(g, `platRecomputeAll(platformState(), platDay())`);

test('食安口碑：没出过事恒中性，查看不落键，平台曝光与旧版一致', () => {
  const g = platformGame();
  const exp0 = exposure1(g);
  expect(ev(g, 'qaPlatformFactor()')).toBe(1);
  recompute(g);
  expect(exposure1(g)).toBe(exp0);
  expect(ev(g, 'GAME.state.cross.qa')).toBeUndefined();
  /* 口碑满分同样恒 1 */
  ev(g, 'qaState(true).repScore = 100');
  expect(ev(g, 'qaPlatformFactor()')).toBe(1);
  recompute(g);
  expect(exposure1(g)).toBe(exp0);
});

test('食安口碑掉分 → 平台曝光同比例变少，只乘一次，封顶八成二', () => {
  const g = platformGame();
  const exp0 = exposure1(g);
  ev(g, 'qaState(true).repScore = 75');
  expect(ev(g, 'qaPlatformFactor()')).toBe(0.9);
  recompute(g);
  /* 只乘一截：0.9 倍，不是曝光与分流各乘一次的 0.81 倍 */
  expect(exposure1(g)).toBeCloseTo(exp0 * 0.9, 3);
  /* 渠道分流总量守恒，平台切走的份额随曝光变少 */
  const split = J(g, 'GAME.sel.platSplitCounts(1, 100)');
  expect(split.own + split.byPlatform.meituan + split.byPlatform.eleme).toBe(100);
  /* 封顶：口碑跌到底也只压到八成二 */
  ev(g, 'qaState(true).repScore = 0');
  expect(ev(g, 'qaPlatformFactor()')).toBe(0.82);
  ev(g, 'qaState(true).repScore = 40');
  expect(ev(g, 'qaPlatformFactor()')).toBe(0.82);
  /* 口碑补回来，人气跟着回来 */
  ev(g, 'qaState(true).repScore = 100');
  recompute(g);
  expect(exposure1(g)).toBe(exp0);
});

test('食安口碑的后果界面上看得见：平台店块与质量安全页都明说', () => {
  const g = platformGame();
  ev(g, 'qaState(true).repScore = 75');
  recompute(g);
  const platHtml = ev(g, 'platStorefrontHTML(1)');
  expect(platHtml).toContain('食安口碑还没补回来');
  expect(platHtml).toContain('少约 10%');
  expect(platHtml).not.toMatch(ARCH_WORDS);
  const qaHtml = ev(g, `(function(){ var el = { innerHTML: '', querySelectorAll: function(){ return []; } };
    renderFoodSafety(el, null, null); return el.innerHTML; })()`);
  expect(qaHtml).toContain('眼下口碑 75 分');
  expect(qaHtml).toContain('外卖平台上愿意点开咱们店的人比平常少约 10%');
  const line = qaHtml.slice(qaHtml.indexOf('眼下口碑'), qaHtml.indexOf('</div>', qaHtml.indexOf('眼下口碑')));
  expect(line).not.toMatch(ARCH_WORDS);
});

/* ---------- 二、员工满意度 → 门店来客 ---------- */
function staffGame() {
  const g = createGame();
  load(g, 'sim.js'); load(g, 'customer/cust2.js');
  ev(g, 'seedTalent(); enrichEMP();');
  return g;
}
const setSat = (g, v) => ev(g, `EMP.forEach(e => { e.satisfaction = ${v}; })`);

test('员工满意度：开局平均约 72 分恒中性，来客与旧版一致', () => {
  const g = staffGame();
  const view = J(g, 'staffServiceView()');
  expect(view.count).toBe(203);
  expect(view.avg).toBeGreaterThan(65);
  expect(view.avg).toBeLessThan(80);
  expect(view.factor).toBe(1);
  expect(view.text).toContain('招呼客人没受影响');
  expect(view.text).not.toMatch(ARCH_WORDS);
  /* 死区两端都恒 1 */
  setSat(g, 65); expect(ev(g, 'staffServiceFactor()')).toBe(1);
  setSat(g, 80); expect(ev(g, 'staffServiceFactor()')).toBe(1);
});

test('员工满意度跌破/涨过寻常 → 两条来客路径同乘一截，封顶不叠乘', () => {
  const g = staffGame();
  const store = `{ id: 99, seats: 100, health: 80 }`;
  setSat(g, 72);
  const sim0 = ev(g, `SIM.expectedTraffic(${store}, 214)`);
  const cust0 = ev(g, `custDemandBase(${store}, 214)`);
  setSat(g, 55);
  expect(ev(g, 'staffServiceFactor()')).toBe(0.975);
  const sim1 = ev(g, `SIM.expectedTraffic(${store}, 214)`);
  const cust1 = ev(g, `custDemandBase(${store}, 214)`);
  /* 两条路径各乘一次同一个 0.975（互斥，不是一条路径乘两次） */
  expect(cust1 / cust0).toBeCloseTo(0.975, 6);
  expect(sim1).toBeLessThan(sim0);
  expect(sim1 / sim0).toBeCloseTo(0.975, 2);
  /* 封顶：再差也只压到九成五五，再好也只多 3% */
  setSat(g, 20); expect(ev(g, 'staffServiceFactor()')).toBe(0.955);
  setSat(g, 95); expect(ev(g, 'staffServiceFactor()')).toBe(1.03);
  const view = J(g, 'staffServiceView()');
  expect(view.text).toContain('来客比平常多约 3%');
  expect(view.text).not.toMatch(ARCH_WORDS);
  setSat(g, 55);
  expect(J(g, 'staffServiceView()').text).toContain('招呼客人慢了半拍');
});

/* ---------- 三、客人评价 → 大会/代理带来的人 ---------- */
function franchiseGame() {
  const g = createGame();
  load(g, 'franchise/franchise.js');
  ev(g, `__rep = 69;
    GAME.sel.brandRep = function () { return __rep; };
    GAME.sel.kitchenCoverage = function () { return { id: 'K-GZ' }; };`);
  return g;
}
const setRep = (g, v) => ev(g, `__rep = ${v}`);
function holdConf(g) {
  return ev(g, `(function(){ var st = franchiseState(); st.enabled = true;
    var conf = { scale: 'small', agenda: '经营分享', budget: 30000, cost: 30000, brandId: 'main', brandName: '行无疆' };
    frHoldConference(st, conf, frDay()); return conf; })()`);
}

test('客人评价寻常时大会/代理人数照旧，评价还没攒起来也不增减', () => {
  const g = franchiseGame();
  expect(J(g, 'frBrandLeadDelta()')).toEqual({ delta: 0, avg: 69, text: '' });
  setRep(g, 60); expect(ev(g, 'frBrandLeadDelta().delta')).toBe(0);
  setRep(g, 74); expect(ev(g, 'frBrandLeadDelta().delta')).toBe(0);
  setRep(g, 69);
  const conf = holdConf(g);
  expect(conf.leads).toBe(2); /* 小型座谈会原有 2 位，不多不少 */
  expect(conf.note).not.toContain('客人评价综合');
  /* 评价读不到（顾客那边还没攒起来）恒 0，不编数 */
  ev(g, 'GAME.sel.brandRep = function () { throw new Error("none"); }');
  expect(ev(g, 'frBrandLeadDelta().delta')).toBe(0);
});

test('客人评价高 → 大会与代理多带来人；评价低 → 少来，封顶 ±2 且至少 1 位', () => {
  const g = franchiseGame();
  setRep(g, 90);
  const d = J(g, 'frBrandLeadDelta()');
  expect(d.delta).toBe(2);
  expect(d.text).toContain('牌子在客人嘴里传开了');
  expect(d.text).not.toMatch(ARCH_WORDS);
  const conf = holdConf(g);
  expect(conf.leads).toBe(4); /* 原有 2 位 + 多认识 2 位 */
  expect(conf.note).toContain('多认识了 2 位想加盟的人');
  expect(conf.note).not.toMatch(ARCH_WORDS);
  setRep(g, 78); expect(ev(g, 'frBrandLeadDelta().delta')).toBe(1);
  setRep(g, 55); expect(ev(g, 'frBrandLeadDelta().delta')).toBe(-1);
  setRep(g, 40);
  expect(ev(g, 'frBrandLeadDelta().delta')).toBe(-2);
  const conf2 = holdConf(g);
  expect(conf2.leads).toBe(1); /* 原有 2 位少 2 位也至少留 1 位 */
  expect(conf2.note).toContain('想加盟的人先观望');
});

test('区域代理带来的人同样随客人评价增减，同一天只差评价这一截', () => {
  const g = franchiseGame();
  ev(g, `(function(){ var st = franchiseState(); st.enabled = true; st.paused = false;
    st.agents = [{ id: 'A1', name: '代理甲', city: '广州', zone: '', state: '合作中',
      brandId: 'main', lastRecruitDay: 0, recruited: 0, developed: 0 }]; })()`);
  const recruit = () => ev(g, `(function(){ var st = franchiseState();
    st.agents[0].lastRecruitDay = 0; var r = franchiseAgentRecruit('A1');
    return r.ok ? r.candidates.length : -1; })()`);
  setRep(g, 69);
  const base = recruit();
  expect(base).toBeGreaterThanOrEqual(2);
  setRep(g, 90);
  expect(recruit()).toBe(base + 2);
  setRep(g, 40);
  expect(recruit()).toBe(Math.max(1, base - 2));
});
