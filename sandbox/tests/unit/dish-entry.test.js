/* 菜品研发操作入口（sandbox/dish/dish-ui.js + dishes.js v2.2）—— 入口与咬合深测。
 * 依据：DISH-DESIGN.md §3 管线五步 / §6 跟学与被模仿 / §9 界面落点；
 *   SIMV2-STAGE2-SPEC.md §2.3 试卖选店加成（U_DISH）；COMPETITION-DESIGN.md §12
 *   模仿接口（触发与文案在菜品稿里定义）。
 * 加载：newmods-harness 的 createGameWithNewMods()（含 dish/dishes.js + dish/dish-ui.js）；
 *   顾客 Agent 活线部分用 sim2-shadow.js 的 createCustWorld()（含 cust2.js）。
 * Fixture 与 dish-invariants.test.js 同款（10 种食材行；harness 只有 1 家详细店 id 1；
 *   SIM 未加载时门店结账数走 store.todayCust 口径）。 */
import { test, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';
import { createCustWorld, cust2Ready } from './sim2-shadow.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DISH_UI_SRC = fs.readFileSync(path.join(SANDBOX, 'dish', 'dish-ui.js'), 'utf8');

const INV_FIXTURE = [
  ['五花肉（冷鲜）', '5,000 斤', '120 斤'], ['鸡蛋', '8,000 个', '300 个'],
  ['食用油（大豆）', '2,000 升', '60 升'], ['面粉（高筋）', '3,000 斤', '90 斤'],
  ['大米（东北）', '4,000 斤', '150 斤'], ['青菜（时令）', '2,000 斤', '200 斤'],
  ['辣椒（干）', '500 斤', '10 斤'], ['花椒', '200 斤', '4 斤'],
  ['鸡精/调味包', '6,000 包', '200 包'], ['冻品虾仁', '800 斤', '20 斤'],
];

let g;
function setup(game) {
  ev(game, 'seedTalent()'); ev(game, 'enrichEMP()');
  ev(game, 'GAME.state.inventory.items = ' + JSON.stringify(INV_FIXTURE));
  ev(game, 'dishState()');
  return game;
}
beforeEach(() => { g = setup(createGameWithNewMods()); });

/* 推进一天：先把游戏日设到 day（直赋值不发 time 事件），门店结账数 paid 份，再调 dishDayTick(day) */
function tickDay(game, day, paid) {
  ev(game, `GAME.state.time.day = ${day}; GAME.state.stores.list[0].todayCust = ${paid || 0}; dishDayTick(${day});`);
}
/* 跑完一道菜的研发（真实团队），返回 {id, cycleDays, budget} */
function researchDone(game, name) {
  const d = ev(game, `GAME.mut.dishes.startResearch({ name: ${JSON.stringify(name || '试卖菜')}, cat: '热菜', recipe: [{ inv: '冻品虾仁', qty: 0.3 }, { inv: '青菜（时令）', qty: 0.2 }], price: 48, difficulty: 2 })`);
  for (let day = 215; day <= 214 + d.rd.cycleDays; day++) tickDay(game, day, 0);
  return d;
}
/* 立项并直接 finishResearch 定格（团队能力按参数捏好），返回菜快照 */
function finishDish(game, o) {
  const id = ev(game, `(function(){ var d = GAME.mut.dishes.startResearch({ name: ${JSON.stringify(o.name || '测试菜')}, cat: '热菜',
    recipe: ${JSON.stringify(o.recipe || [{ inv: '大米（东北）', qty: 0.3 }])}, price: 40, difficulty: ${o.difficulty || 2},
    budgetTier: ${JSON.stringify(o.tier || 'standard')} }); return d ? d.id : null; })()`);
  expect(id).toBeTruthy();
  ev(game, `(function(){ var s = dishState();
    s.team.forEach(function(t){ var e = EMP.find(function(x){ return x.id === t.empId; }); if (!e) return;
      if (t.role === '组长') e.ability = ${o.leader};
      else if (t.role === '组员') e.ability = ${o.member};
      else if (t.role === '食安评审') e.ability = ${o.reviewer == null ? 10 : o.reviewer}; });
    var d = dishById('${id}'); if (d && d.rd) d.rd.topicBonus = ${o.bonus || 0};
  })()`);
  ev(game, `GAME.mut.dishes.finishResearch('${id}')`);
  return ev(game, `(function(){ var d = dishById('${id}'); return JSON.parse(JSON.stringify(d)); })()`);
}
/* 对手爆款记录（稿 §6 形状 + dishId 去重键） */
function seedHit(game, o) {
  ev(game, `(function(){ dishState().rivalHits.push({ id: ${JSON.stringify(o.id || 'hit1')}, dishId: ${JSON.stringify(o.dishId || null)},
    dishName: ${JSON.stringify(o.name || '对手招牌牛腩煲')}, rivalName: ${JSON.stringify(o.rival || '粤陈记')}, rivalId: 'yuechen',
    cat: ${JSON.stringify(o.cat || '热菜')}, sinceDay: ${o.sinceDay == null ? 214 : o.sinceDay}, heat: ${o.heat == null ? 9 : o.heat}, copiedByUs: ${!!o.copied} }); })()`);
}

/* ================= A. 跟学对手（稿 §6：预算 70% / 周期 60% / 品质上限 −8 / 无新品期） ================= */

test('跟学立项：预算恰为同档自研 70%、周期恰为 60%（下限 6 天保底）、已学标记、项目预算同步', () => {
  seedHit(g, { sinceDay: 214 }); // 当日 214，情报滞后 2 天已过（跟学发生在 214 当日？见下——本用例先把日设到 216）
  ev(g, 'GAME.state.time.day = 216');
  const ctl = ev(g, `GAME.mut.dishes.startResearch({ name: '对照菜', cat: '热菜', recipe: [{ inv: '青菜（时令）', qty: 0.4 }, { inv: '鸡蛋', qty: 2 }, { inv: '五花肉（冷鲜）', qty: 0.15 }, { inv: '食用油（大豆）', qty: 0.05 }], price: 68, difficulty: 2, budgetTier: 'standard' })`);
  const d = ev(g, `GAME.mut.dishes.followRival('hit1')`);
  expect(d).toBeTruthy();
  expect(d.source).toBe('跟学');
  expect(d.rd.budget).toBe(Math.round(ctl.rd.budget * 0.70 / 100) * 100);
  expect(d.rd.cycleDays).toBe(Math.max(6, Math.round(ctl.rd.cycleDays * 0.60)));
  expect(d.rd.followHitId).toBe('hit1');
  expect(d.rd.topicBonus).toBe(0);
  expect(ev(g, `dishState().rivalHits[0].copiedByUs`)).toBe(true);
  // 真项目预算同步成折扣后
  const proj = ev(g, `(function(){ var list = GAME.state.projects.list || []; for (var i = 0; i < list.length; i++) if (list[i].id === ${d.projectId}) return list[i].budget; return null; })()`);
  expect(proj).toBe(d.rd.budget);
  // 同一道对手菜只学一次
  expect(ev(g, `GAME.mut.dishes.followRival('hit1')`)).toBeNull();
  expect(ev(g, 'dishState().library.length')).toBe(7); // 种子 5 + 对照 1 + 跟学 1
});

test('跟学情报滞后：对手刚上 2 天内学不了，第 2 天起可学；不存在的记录学不了', () => {
  seedHit(g, { id: 'hitFresh', sinceDay: 214 });
  expect(ev(g, `GAME.mut.dishes.followRival('hitFresh')`)).toBeNull(); // 当日 214，滞后未过
  ev(g, 'GAME.state.time.day = 215');
  expect(ev(g, `GAME.mut.dishes.followRival('hitFresh')`)).toBeNull(); // 只过 1 天
  ev(g, 'GAME.state.time.day = 216');
  expect(ev(g, `GAME.mut.dishes.followRival('hitFresh')`)).toBeTruthy(); // 满 2 天
  expect(ev(g, `GAME.mut.dishes.followRival('不存在')`)).toBeNull();
});

test('跟学品质上限 −8：强团队自研能到 96，跟学定格 ≤88；上架即「稳定」，无新品期', () => {
  seedHit(g, { sinceDay: 214 });
  ev(g, 'GAME.state.time.day = 216');
  const id = ev(g, `GAME.mut.dishes.followRival('hit1')`);
  expect(id).toBeTruthy();
  ev(g, `(function(){ var s = dishState();
    s.team.forEach(function(t){ var e = EMP.find(function(x){ return x.id === t.empId; }); if (!e) return;
      if (t.role === '组长') e.ability = 100; else if (t.role === '组员') e.ability = 100; else if (t.role === '食安评审') e.ability = 10; });
  })()`);
  // 自研对照：同团队同参数能到 96（42+35+15+0+4 ample=96）
  const ctl = finishDish(setup(createGameWithNewMods()), { leader: 100, member: 100, tier: 'ample', name: '对照菜' });
  expect(ctl.quality).toBe(96);
  const d = ev(g, `(function(){ var x = dishById('${id.id}'); x.rd.budgetTier = 'ample'; GAME.mut.dishes.finishResearch('${id.id}'); return JSON.parse(JSON.stringify(dishById('${id.id}'))); })()`);
  expect(d.quality).toBe(88); // 96 扣帽 8
  expect(d.rd.result).toBe('可试卖');
  ev(g, `GAME.mut.dishes.startTrial('${id.id}', { storeIds: [1], days: 3 })`);
  const sd = 216;
  for (let day = 217; day <= 219; day++) tickDay(g, day, 300);
  expect(ev(g, `GAME.mut.dishes.trialDecide('${id.id}', 'launch')`)).toBe(true);
  expect(ev(g, `dishById('${id.id}').stage`)).toBe('稳定'); // 跟学无新品期
  expect(ev(g, `dishById('${id.id}').onDay`)).toBe(219);
});

/* ================= B. 被模仿（稿 §6：爆款满 12 天对手上仿品） ================= */

function hotDishFixture(game) {
  // 一道已上架的新菜：onDay 设到 7 天前（不走初期均值采样），stage 爆款、hotDay 214
  const d = researchDone(game, '爆款菜');
  const sd = 214 + d.rd.cycleDays;
  ev(game, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3 })`);
  for (let i = 1; i <= 3; i++) tickDay(game, sd + i, 300);
  ev(game, `GAME.mut.dishes.trialDecide('${d.id}', 'launch')`);
  ev(game, `(function(){ var x = dishById('${d.id}'); x.stage = '爆款'; x.hotDay = 214; x.rating = 4.6; x.onDay = 200; x._earlySum = 0; x._earlyCnt = 0; })()`);
  return d;
}

test('被模仿计时：爆款满 12 天记 rivalHits + imitatedDay，11 天不记，重复扫描不重复记', () => {
  const d = hotDishFixture(g);
  const r11 = ev(g, `dishImitationScan(dishState(), 225)`);
  expect(r11).toEqual([]);
  expect(ev(g, `dishById('${d.id}').imitatedDay`)).toBeNull();
  expect(ev(g, 'dishState().rivalHits.length')).toBe(0);
  const r12 = ev(g, `dishImitationScan(dishState(), 226)`);
  expect(r12.length).toBe(1);
  const hit = r12[0];
  expect(hit.dishId).toBe(d.id);
  expect(hit.dishName).toBe('爆款菜');
  expect(hit.cat).toBe('热菜');
  expect(hit.sinceDay).toBe(226);
  expect(hit.copiedByUs).toBe(false);
  expect(['粤陈记', '味先生', '老广记', '点都德式茶楼']).toContain(hit.rivalName);
  expect(ev(g, `dishById('${d.id}').imitatedDay`)).toBe(226);
  expect(ev(g, 'dishState().rivalHits.length')).toBe(1);
  // 再次扫描不重复
  expect(ev(g, `dishImitationScan(dishState(), 227)`)).toEqual([]);
  expect(ev(g, 'dishState().rivalHits.length')).toBe(1);
  // 非爆款不触发
  ev(g, `dishById('dish1').stage = '爆款'; dishById('dish1').hotDay = 200;`);
  ev(g, `dishImitationScan(dishState(), 226)`);
  expect(ev(g, 'dishState().rivalHits.length')).toBe(2); // dish1 也满 12 天（226-200）
});

test('被模仿全链：日推进自动跑扫描，满 12 天被仿、再满 10 天转衰退', () => {
  const d = hotDishFixture(g);
  // _dishDayStep 按「刚结束的那一天」跑（endDay = tick 日 −1）：第 226 天结束
  // （tick 到 227）时 226−214=12 满线，imitatedDay 记 226；再满 10 天（endDay 236，
  // tick 到 237）转衰退。
  const startDay = ev(g, 'dishState()._day');
  for (let day = startDay + 1; day <= 227; day++) tickDay(g, day, 300);
  expect(ev(g, `dishById('${d.id}').imitatedDay`)).toBe(226);
  expect(ev(g, 'dishState().rivalHits.length')).toBe(1);
  expect(ev(g, `dishById('${d.id}').stage`)).toBe('爆款'); // 刚被仿还没衰退
  for (let day = 228; day <= 237; day++) tickDay(g, day, 300);
  expect(ev(g, `dishById('${d.id}').stage`)).toBe('衰退'); // 被仿满 10 天
  expect(ev(g, 'dishState().rivalHits.length')).toBe(1); // 没重复记
});

/* ================= C. 动作分发 dishUIAction（入口逻辑层） ================= */

test('dishUIAction 立项：合法立项返回 id；空名/无售价/无主料被拒且不落库', () => {
  const n0 = ev(g, 'dishState().library.length');
  const ok = ev(g, `dishUIAction('start-research', { name: '酸汤鱼片', cat: '热菜', mainInv: '冻品虾仁', recipe: [{ inv: '冻品虾仁', qty: 0.3 }], price: 48, difficulty: 2, budgetTier: 'standard' })`);
  expect(ok.ok).toBe(true);
  expect(ok.id).toBeTruthy();
  expect(ev(g, 'dishState().library.length')).toBe(n0 + 1);
  expect(ev(g, `dishUIAction('start-research', { name: '', cat: '热菜', mainInv: '冻品虾仁', price: 48 })`).ok).toBe(false);
  expect(ev(g, `dishUIAction('start-research', { name: '没价菜', cat: '热菜', mainInv: '冻品虾仁', price: 0 })`).ok).toBe(false);
  expect(ev(g, `dishUIAction('start-research', { name: '没料菜', cat: '热菜', price: 48 })`).ok).toBe(false);
  expect(ev(g, `dishUIAction('start-research', { name: '菜名超过十二个字的一道菜名', cat: '热菜', mainInv: '冻品虾仁', price: 48 })`).ok).toBe(false);
  expect(ev(g, 'dishState().library.length')).toBe(n0 + 1); // 被拒的都没落库
  expect(ev(g, `dishUIAction('不存在的操作', {})`).ok).toBe(false);
});

test('dishUIAction 全流程走通：立项 → 研发完成 → 试卖 → 报告 → 上架 → 改价 → 下架', () => {
  const r1 = ev(g, `dishUIAction('start-research', { name: '全流程菜', cat: '热菜', mainInv: '冻品虾仁', recipe: [{ inv: '冻品虾仁', qty: 0.3 }], price: 48, difficulty: 2, budgetTier: 'standard' })`);
  expect(r1.ok).toBe(true);
  const id = r1.id;
  const d = ev(g, `dishById('${id}')`);
  for (let day = 215; day <= 214 + d.rd.cycleDays; day++) tickDay(g, day, 0);
  expect(ev(g, `dishById('${id}').rd.result`)).toBe('可试卖');
  // 试卖前不许上架（分发层也拦不住就错了——mut 层拦）
  expect(ev(g, `dishUIAction('launch', { id: '${id}' })`).ok).toBe(false);
  expect(ev(g, `dishUIAction('start-trial', { id: '${id}', storeIds: [], days: 3 })`).ok).toBe(false); // 没挑店
  expect(ev(g, `dishUIAction('start-trial', { id: '${id}', storeIds: [1], days: 3, trialPrice: 42 })`).ok).toBe(true);
  const sd = 214 + d.rd.cycleDays;
  for (let i = 1; i <= 3; i++) tickDay(g, sd + i, 300);
  expect(ev(g, `dishState().trials['${id}'].status`)).toBe('待裁决');
  const rep = ev(g, `GAME.sel.dishTrialReport('${id}')`);
  expect(rep.days).toBe(3);
  expect(ev(g, `dishUIAction('trial-decide', { id: '${id}', decision: 'launch' })`).ok).toBe(true);
  expect(ev(g, `dishById('${id}').stage`)).toBe('新品');
  expect(ev(g, `dishUIAction('set-price', { id: '${id}', price: 52 })`).ok).toBe(true);
  expect(ev(g, `dishById('${id}').price`)).toBe(52);
  expect(ev(g, `dishUIAction('set-price', { id: '${id}', price: 0 })`).ok).toBe(false);
  expect(ev(g, `dishUIAction('retire', { id: '${id}' })`).ok).toBe(true);
  expect(ev(g, `dishById('${id}').stage`)).toBe('已下架');
  expect(ev(g, `dishUIAction('launch', { id: '${id}' })`).ok).toBe(true); // 曾上架过的菜可重新上架
});

test('dishUIAction 立项：组长 id 经表单 select 回传为字符串时仍能找到人（v2.2 浏览器实测回归）', () => {
  const leaderId = ev(g, `(function(){ var t = dishState().team.filter(function(x){ return x.role === '组长'; })[0]; return t ? t.empId : null; })()`);
  expect(leaderId).not.toBeNull();
  // 真机 EMP id 是数字，select 的 .value 回来是字符串；此前严格 === 查不到人，立项直接失败
  const r = ev(g, `dishUIAction('start-research', { name: '字符串组长菜', cat: '热菜', mainInv: '冻品虾仁', recipe: [{ inv: '冻品虾仁', qty: 0.3 }], price: 48, difficulty: 2, budgetTier: 'standard', leaderId: String(${JSON.stringify(leaderId)}) })`);
  expect(r.ok).toBe(true);
  expect(String(ev(g, `dishById('${r.id}').rd.leaderId`))).toBe(String(leaderId));
});

test('dishUIAction 回炉/整改/提前结束：状态不对时被拒，状态对时放行', () => {
  // 口味不稳 → 回炉放行、带病试卖放行
  const d = finishDish(g, { leader: 5, member: 5, bonus: 0, tier: 'frugal', name: '不稳菜', difficulty: 2 });
  expect(d.rd.result).toBe('口味不稳');
  expect(ev(g, `dishUIAction('rework', { id: '${d.id}' })`).ok).toBe(true);
  // 回炉中再回炉被拒
  expect(ev(g, `dishUIAction('rework', { id: '${d.id}' })`).ok).toBe(false);
  // 整改只对食安否决的菜放行
  const gg = setup(createGameWithNewMods());
  const bad = finishDish(gg, { leader: 0, member: 0, bonus: 1, tier: 'frugal', reviewer: 95, name: '问题菜', recipe: [{ inv: '冻品虾仁', qty: 0.3 }] });
  expect(bad.rd.qaVerdict).toBe('否决');
  expect(ev(gg, `dishUIAction('rectify', { id: '${bad.id}' })`).ok).toBe(true);
  expect(ev(gg, `dishUIAction('rectify', { id: '${bad.id}' })`).ok).toBe(false); // 已在整改中
  // 提前结束只对试卖中的菜放行
  const g3 = setup(createGameWithNewMods());
  const ok = researchDone(g3, '试卖菜');
  expect(ev(g3, `dishUIAction('stop-trial', { id: '${ok.id}' })`).ok).toBe(false); // 还没试卖
  ev(g3, `GAME.mut.dishes.startTrial('${ok.id}', { storeIds: [1], days: 3 })`);
  expect(ev(g3, `dishUIAction('stop-trial', { id: '${ok.id}' })`).ok).toBe(true);
  expect(ev(g3, `dishState().trials['${ok.id}'].status`)).toBe('已叫停');
});

/* ================= D. 面板 HTML（入口找得到、用得起来） ================= */

test('工作台整板：六块都在，立项表单字段齐全，关键按钮带 data-dish-act', () => {
  const html = ev(g, 'dishWorkbenchHTML()');
  for (const sec of ['想个新菜', '选题池', '对手在卖', '在研与试卖', '菜品库', '研发组']) expect(html).toContain(sec);
  for (const f of ['data-dui-field="name"', 'data-dui-field="cat"', 'data-dui-field="mainInv"', 'data-dui-field="price"', 'data-dui-field="difficulty"', 'data-dui-field="budgetTier"', 'data-dui-field="leaderId"']) expect(html).toContain(f);
  expect(html).toContain('data-dish-act="start-research"');
  expect(html).toContain('立项做这道菜');
  // 在研菜出现后，面板上有试卖/回炉/改价/下架按钮
  const d = researchDone(g, '面板菜');
  const html2 = ev(g, 'dishWorkbenchHTML()');
  expect(html2).toContain('data-dish-act="start-trial"');
  expect(html2).toContain('开始试卖');
  expect(html2).toContain('data-dish-act="set-price"');
  expect(html2).toContain('data-dish-act="retire"');
  expect(html2).toContain('改价');
  expect(html2).toContain('下架');
  // 试卖待裁决后，三个裁决按钮都在
  const sd = 214 + d.rd.cycleDays;
  ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3 })`);
  for (let i = 1; i <= 3; i++) tickDay(g, sd + i, 300);
  const html3 = ev(g, 'dishWorkbenchHTML()');
  expect(html3).toContain('data-dish-act="trial-decide"');
  expect(html3).toContain('上架开卖');
  expect(html3).toContain('降价再试 2 天');
  expect(html3).toContain('放弃');
});

test('跟学按钮：有对手记录时面板出现「学这道菜」，滞后 2 天内只显示提示不给按钮', () => {
  seedHit(g, { sinceDay: 214 });
  const htmlFresh = ev(g, 'dishWorkbenchHTML()');
  expect(htmlFresh).toContain('刚听说，还没打听清楚');
  expect(htmlFresh).not.toContain('data-dish-act="follow-rival"');
  ev(g, 'GAME.state.time.day = 216');
  const html = ev(g, 'dishWorkbenchHTML()');
  expect(html).toContain('data-dish-act="follow-rival"');
  expect(html).toContain('学这道菜');
});

test('文案禁令：工作台整板与门店菜单卡不含架构词/功能清单式副标题', () => {
  seedHit(g, { sinceDay: 214 });
  const d = researchDone(g, '文案菜');
  ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3 })`);
  const html = ev(g, 'dishWorkbenchHTML()') + ev(g, 'dishStoreMenuHTML(GAME.sel.storeById(1))');
  for (const w of ['状态机', '权重', '系数', '归属', '管线', '模型口径', '指挥中心', '工作台皮肤', 'Agent', '模拟', '效用', '客层', '系统']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
});

test('门店菜单卡：带「去研发新菜」按钮，点按目标函数存在且沙箱里不抛错', () => {
  const html = ev(g, 'dishStoreMenuHTML(GAME.sel.storeById(1))');
  expect(html).toContain('去研发新菜');
  expect(html).toContain('dishUIGoWorkbench()');
  expect(ev(g, `typeof dishUIGoWorkbench`)).toBe('function');
  expect(ev(g, `typeof DISHUI_READY !== 'undefined' && DISHUI_READY`)).toBe(true);
  expect(ev(g, 'dishUIGoWorkbench()')).toBe(true); // 沙箱无 openSheet/deptById，守卫后仍返回 true 不抛错
});

test('dishWorkbenchHome：往容器写整板并绑定，不抛错；老存档无 dishes 域时懒种子后仍能渲染', () => {
  expect(ev(g, `dishWorkbenchHome(null)`)).toBe(false);
  // 在沙箱里建一个最小容器对象并调 Home
  const ok = ev(g, `(function(){ var el = { innerHTML: '', addEventListener: function(){}, querySelector: function(){ return null; }, querySelectorAll: function(){ return []; } };
    return dishWorkbenchHome(el) && el.innerHTML.indexOf('想个新菜') >= 0 && el.innerHTML.indexOf('菜品库') >= 0; })()`);
  expect(ok).toBe(true);
  const gg = createGameWithNewMods();
  ev(gg, 'seedTalent()'); ev(gg, 'enrichEMP()');
  ev(gg, 'GAME.state.dishes = null');
  const ok2 = ev(gg, `(function(){ var el = { innerHTML: '', addEventListener: function(){}, querySelector: function(){ return null; }, querySelectorAll: function(){ return []; } };
    return dishWorkbenchHome(el) && el.innerHTML.indexOf('想个新菜') >= 0; })()`);
  expect(ok2).toBe(true);
});

test('绑定层点击：假 DOM 点「立项做这道菜」，读表单值走 dishUIAction 落库', () => {
  const made = ev(g, `(function(){
    var fields = { name: { value: '绑定菜' }, cat: { value: '热菜' }, mainInv: { value: '冻品虾仁' }, auxInv: { value: '' },
      price: { value: '48' }, difficulty: { value: '2' }, budgetTier: { value: 'standard' }, leaderId: { value: '' } };
    var btn = { getAttribute: function (k) { return k === 'data-dish-act' ? 'start-research' : null; }, closest: function () { return null; }, parentNode: null };
    var handlers = {};
    var el = { innerHTML: '', addEventListener: function (t, fn) { handlers[t] = fn; },
      querySelector: function (sel) { var m = sel.match(/data-dui-field="([^"]+)"/); return m ? fields[m[1]] : null; },
      querySelectorAll: function () { return []; } };
    dishWorkbenchHome(el);
    if (!handlers.click) return 'no-click-handler';
    handlers.click({ target: { closest: function () { return btn; } } });
    var d = dishState().library.filter(function (x) { return x.name === '绑定菜'; })[0];
    return d ? d.id : null;
  })()`);
  expect(made).toBeTruthy();
  expect(ev(g, `dishById('${made}').stage`)).toBe('研发中');
});

/* ================= E. 顾客 Agent 活线：试卖加成（v1.9 试卖店加成，入口接上它） ================= */

test('试卖店加成活线：入口开的试卖让 _cust2HasTrial 为真，学生/游客效用 +0.40、上班族 +0.15', () => {
  const cw = createCustWorld(42);
  expect(cust2Ready(cw)).toBe(true);
  ev(cw, 'GAME.state.inventory.items = ' + JSON.stringify(INV_FIXTURE));
  ev(cw, 'dishState()');
  const d = ev(cw, `GAME.mut.dishes.startResearch({ name: '试卖菜', cat: '热菜', recipe: [{ inv: '冻品虾仁', qty: 0.3 }], price: 48, difficulty: 2 })`);
  for (let day = 215; day <= 214 + d.rd.cycleDays; day++) {
    ev(cw, `GAME.state.time.day = ${day}; dishDayTick(${day});`);
  }
  expect(ev(cw, `dishById('${d.id}').rd.result`)).toBe('可试卖');
  const target = ev(cw, 'SIM.data.stores()[0]');
  const other = ev(cw, 'SIM.data.stores()[1]');
  ev(cw, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [${JSON.stringify(target.id)}], days: 3, trialPrice: 42 })`);
  const day = ev(cw, 'GAME.state.time.day');
  expect(ev(cw, `typeof _cust2HasTrial === 'function' ? _cust2HasTrial(SIM.data.stores().find(s => s.id === ${JSON.stringify(target.id)}), ${day}) : null`)).toBe(true);
  expect(ev(cw, `typeof _cust2HasTrial === 'function' ? _cust2HasTrial(SIM.data.stores().find(s => s.id === ${JSON.stringify(other.id)}), ${day}) : null`)).toBe(false);
  // 分层加成值与规格 §2.3 逐值相等
  expect(ev(cw, 'CUST2_DISH_TRIAL_BONUS')).toEqual({ office: 0.15, student: 0.40, family: 0.25, tourist: 0.40 });
  const diff = ev(cw, `(function(){ var base = { distKm: 0.5, price: 1, rep: 65, brandAdj: 0, queueRatio: 0, dishTrial: false, affin: 0 };
    var out = {};
    ['office', 'student', 'family', 'tourist'].forEach(function (seg) {
      var a = cust2Utility(Object.assign({}, base, { dishTrial: false }), seg);
      var b = cust2Utility(Object.assign({}, base, { dishTrial: true }), seg);
      out[seg] = Math.round((b - a) * 100) / 100;
    });
    return out; })()`);
  expect(diff).toEqual({ office: 0.15, student: 0.40, family: 0.25, tourist: 0.40 });
  // 选店概率：同等条件下，学生/游客更可能选试卖店
  const probs = ev(cw, `(function(){ var base = { distKm: 0.5, price: 1, rep: 65, brandAdj: 0, queueRatio: 0, affin: 0 };
    var cands = [Object.assign({}, base, { dishTrial: true }), Object.assign({}, base, { dishTrial: false })];
    var out = {};
    ['office', 'student', 'family', 'tourist'].forEach(function (seg) { out[seg] = cust2ChooseProbs(cands, seg)[0]; });
    return out; })()`);
  expect(probs.student).toBeGreaterThan(0.5);
  expect(probs.tourist).toBeGreaterThan(0.5);
  expect(probs.student).toBeGreaterThan(probs.office); // 学生比上班族更吃试卖
});

/* ================= F. 存档往返：跟学 + 被模仿状态随档走 ================= */

test('dishes 域 serialize/restore 后跟学菜与被模仿记录等价（format 仍为 1）', () => {
  seedHit(g, { sinceDay: 214 });
  ev(g, 'GAME.state.time.day = 216');
  const f = ev(g, `GAME.mut.dishes.followRival('hit1')`);
  // 在本游戏里另造一道爆款并跑满 12 天被仿
  const d = researchDone(g, '存档爆款菜');
  const sd = 214 + d.rd.cycleDays;
  ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3 })`);
  for (let i = 1; i <= 3; i++) tickDay(g, sd + i, 300);
  ev(g, `GAME.mut.dishes.trialDecide('${d.id}', 'launch')`);
  ev(g, `(function(){ var x = dishById('${d.id}'); x.stage = '爆款'; x.hotDay = 214; x.rating = 4.6; x.onDay = 200; x._earlySum = 0; x._earlyCnt = 0; })()`);
  ev(g, `dishImitationScan(dishState(), 226)`);
  const snap = ev(g, 'JSON.stringify(GAME.state.dishes)');
  const before = ev(g, `(function(){ var s = dishState(); return { hits: s.rivalHits.length, imitated: dishById('${d.id}').imitatedDay,
    follow: dishById('${f.id}').source, followBudget: dishById('${f.id}').rd.budget, copied: s.rivalHits[0].copiedByUs }; })()`);
  const g2 = setup(createGameWithNewMods());
  ev(g2, 'GAME.state.dishes = JSON.parse(' + JSON.stringify(snap) + ')');
  ev(g2, 'dishRestore()');
  expect(ev(g2, 'JSON.stringify(GAME.state.dishes)')).toBe(snap);
  const after = ev(g2, `(function(){ var s = dishState(); return { hits: s.rivalHits.length, imitated: dishById('${d.id}').imitatedDay,
    follow: dishById('${f.id}').source, followBudget: dishById('${f.id}').rd.budget, copied: s.rivalHits[0].copiedByUs }; })()`);
  expect(after).toEqual(before);
  // 跟学菜在新游戏里仍能走完试卖（存档恢复后管线不断）
  expect(ev(g2, `GAME.mut.dishes.startTrial('${f.id}', { storeIds: [1], days: 3 })`)).toBeTruthy();
});
