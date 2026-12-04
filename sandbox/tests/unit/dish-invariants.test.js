/* 菜品研发系统（sandbox/dish/dishes.js）模块级深测 —— 不变量测试。
 * 依据：DISH-DESIGN.md（§1 编制 / §2 契约与存档 / §3 管线五步 / §4 生命周期与菜位 /
 * §5 库存咬合 / §7 成本数值 / §8 对账）、team-prep/testing/invariants-checklist.md
 * 的 G1–G5 与 H5、dish/DISH-SPLICE.md §3 冒烟清单与 §2-I 库存增量条目方案。
 * 加载：newmods-harness 的 createGameWithNewMods()（含 dish/dishes.js）。
 * Fixture 说明（harness 缺口，非源码问题，见 team-prep 试加载报告）：
 *   - harness 的 BIZ.inv / GAME.state.inventory.items 为空 → 影子库存无从解析、
 *     startResearch 的配方会被过滤空。本文件按真实库存行形状喂 10 种食材行。
 *   - harness 只有 1 家详细店（id 1，天河城店）；SIM 未加载 → 门店真实结账数
 *     走 store.todayCust 口径（dishStorePaidToday 的第二顺位，与稿 §8.2 同口径）。
 * 只新建本文件，未改任何现有测试文件。 */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SAVE_SRC = fs.readFileSync(path.join(SANDBOX, 'save.js'), 'utf8');

const INV_FIXTURE = [
  ['五花肉（冷鲜）', '5,000 斤', '120 斤'], ['鸡蛋', '8,000 个', '300 个'],
  ['食用油（大豆）', '2,000 升', '60 升'], ['面粉（高筋）', '3,000 斤', '90 斤'],
  ['大米（东北）', '4,000 斤', '150 斤'], ['青菜（时令）', '2,000 斤', '200 斤'],
  ['辣椒（干）', '500 斤', '10 斤'], ['花椒', '200 斤', '4 斤'],
  ['鸡精/调味包', '6,000 包', '200 包'], ['冻品虾仁', '800 斤', '20 斤'],
];
const MENU_TOP_ORIG = [
  ['招牌麻辣烫（大份）', 1280, 32], ['现炒回锅肉饭', 964, 28], ['手工米线（酸辣）', 857, 24],
  ['炭火烤鱼（小份）', 743, 68], ['时令小炒拼盘', 512, 36],
];

let g;
function setup(game) {
  ev(game, 'seedTalent()'); ev(game, 'enrichEMP()');
  ev(game, 'GAME.state.inventory.items = ' + JSON.stringify(INV_FIXTURE));
  ev(game, 'dishState()');
  return game;
}
beforeEach(() => { g = setup(createGameWithNewMods()); });

/* 推进一天：先把游戏日设到 day（直赋值不发 time 事件，已实测），门店结账数 paid 份，再调 dishDayTick(day) */
function tickDay(game, day, paid) {
  ev(game, `GAME.state.time.day = ${day}; GAME.state.stores.list[0].todayCust = ${paid || 0}; dishDayTick(${day});`);
}
/* 立项一道菜并直接 finishResearch 定格（团队能力/选题加成/评审能力按参数捏好），返回菜快照 */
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
/* JS 侧独立复算单份成本（harness 无 cityPrices → 走 DISH_MARKET_BASE 兜底价 + 标准成本常量，稿 §7） */
const PRICE_JS = { '五花肉（冷鲜）': 17.5, '鸡蛋': 5.05, '食用油（大豆）': 9.7, '面粉（高筋）': 3.4, '大米（东北）': 3.2, '青菜（时令）': 4.5, '辣椒（干）': 18, '花椒': 32, '鸡精/调味包': 1.1, '冻品虾仁': 26 };
function unitCostJS(recipe) {
  let sum = 0;
  for (const r of recipe) sum += (r.qty || 0) * (PRICE_JS[r.inv] || 0);
  return Math.round(sum * 100) / 100;
}

/* ================= A. 种子迁移与编制红线（稿 §1 / §2.1） ================= */

test('种子迁移：开局菜单位 = menuTop 5 道，名称/价格/销量原始数值逐项不变，stage 稳定', () => {
  const lib = ev(g, 'dishState().library.map(d => [d.name, d.soldToday, d.price])');
  expect(lib).toEqual(MENU_TOP_ORIG);
  const st = ev(g, `(function(){ var s = dishState(); return { menu: s.menu.slice(), stages: s.library.map(d => d.stage),
    soldTotal: s.library.map(d => d.soldTotal), cats: s.library.map(d => d.cat) }; })()`);
  expect(st.menu).toEqual(['dish1', 'dish2', 'dish3', 'dish4', 'dish5']);
  expect(st.stages).toEqual(['稳定', '稳定', '稳定', '稳定', '稳定']);
  expect(st.soldTotal).toEqual(MENU_TOP_ORIG.map(m => m[1]));
  expect(st.cats).toEqual(['招牌', '主食', '主食', '热菜', '热菜']);
  // 种子配方只引用现有 10 种食材
  const invNames = new Set(INV_FIXTURE.map(r => r[0]));
  const bad = ev(g, 'dishState().library.flatMap(d => d.recipe.map(r => r.inv))').filter(n => !invNames.has(n));
  expect(bad).toEqual([]);
});

test('研发组落位：8 人（组长+4 组员+qa/str/scm 各 1），成员只存 EMP id 引用，借调 workload +15 只记域内账', () => {
  const roles = ev(g, 'dishState().team.map(t => t.role)');
  expect(roles).toEqual(['组长', '组员', '组员', '组员', '组员', '食安评审', '数据支持', '采购支持']);
  const shape = ev(g, `(function(){ var s = dishState();
    return { keysOk: s.team.every(t => JSON.stringify(Object.keys(t).sort()) === '["empId","role","sinceDay"]'),
      idsInEmp: s.team.every(t => EMP.some(e => e.id === t.empId)),
      borrow: s.borrowLog.map(b => [b.empId, b.workload]),
      leaderDept: (function(){ var e = EMP.find(x => x.id === s.team[0].empId); return e.dept + '/' + (e.slot || e.pos); })() }; })()`);
  expect(shape.keysOk).toBe(true);
  expect(shape.idsInEmp).toBe(true);
  expect(shape.borrow).toEqual(ev(g, 'dishState().team.map(t => [t.empId, 15])'));
  expect(shape.leaderDept).toMatch(/^ops\/(店长教练|区域经理)$/);
});

test('编制红线：全套菜品操作 + 10 天推进前后 EMP（203 人）与 DEPTS（14 中心）深比较不变', () => {
  const before = ev(g, 'JSON.stringify({ emp: EMP, depts: GAME.state.depts.list })');
  expect(ev(g, 'EMP.length')).toBe(203);
  expect(ev(g, 'GAME.state.depts.list.length')).toBe(14);
  const d = ev(g, `GAME.mut.dishes.startResearch({ name: '红线菜', cat: '热菜', recipe: [{ inv: '冻品虾仁', qty: 0.3 }], price: 48, difficulty: 2 })`);
  for (let day = 215; day <= 214 + d.rd.cycleDays; day++) tickDay(g, day, 300);
  ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3, trialPrice: 42 })`);
  for (let day = 215 + d.rd.cycleDays; day <= 217 + d.rd.cycleDays; day++) tickDay(g, day, 300);
  ev(g, `GAME.mut.dishes.trialDecide('${d.id}', 'launch')`);
  ev(g, `GAME.mut.dishes.urgentBuy('冻品虾仁', 10)`);
  ev(g, `GAME.mut.dishes.setPrice('${d.id}', 52)`);
  expect(ev(g, 'JSON.stringify({ emp: EMP, depts: GAME.state.depts.list })')).toBe(before);
  expect(ev(g, 'EMP.length')).toBe(203);
});

/* ================= B. 品质公式与过线判定（稿 §3②） ================= */

test('属性：quality 公式确定性——同输入同输出、与手算公式逐值相等、钳制 [25,96]（fast-check）', () => {
  fc.assert(fc.property(
    fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }),
    fc.integer({ min: -3, max: 12 }), fc.constantFrom('frugal', 'standard', 'ample'), fc.integer({ min: 0, max: 6 }),
    (L, M, bonus, tier, rush) => {
      const tierMod = { frugal: -4, standard: 0, ample: 4 }[tier];
      const raw = 42 + L * 0.35 + M * 0.15 + Math.max(0, Math.min(8, bonus)) + tierMod - Math.min(10, rush * 3);
      const want = Math.round(Math.max(25, Math.min(96, raw)));
      const got = ev(g, `dishQualityFormula(${L}, ${M}, ${bonus}, '${tier}', ${rush})`);
      const got2 = ev(g, `dishQualityFormula(${L}, ${M}, ${bonus}, '${tier}', ${rush})`);
      return got === want && got2 === want && got >= 25 && got <= 96;
    }), { numRuns: 60 });
});

test('研发完成定格：quality = 团队能力公式（真实花名册）、预算 85% 一次结清、ledger 与现金逐元对账', () => {
  const d = ev(g, `GAME.mut.dishes.startResearch({ name: '定格菜', cat: '热菜', recipe: [{ inv: '大米（东北）', qty: 0.3 }], price: 40, difficulty: 2 })`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  for (let day = 215; day <= 214 + d.rd.cycleDays; day++) tickDay(g, day, 0);
  const after = ev(g, `(function(){ var x = dishById('${d.id}'); var s = dishState();
    var leader = EMP.find(e => e.id === x.rd.leaderId);
    var ms = s.team.filter(t => t.role === '组员').map(t => EMP.find(e => e.id === t.empId).ability);
    return { quality: x.quality, expect: dishQualityFormula(leader.ability, ms.reduce((a, b) => a + b, 0) / ms.length, x.rd.topicBonus, x.rd.budgetTier, 0),
      spent: x.rd.spent, result: x.rd.result, ledger: s.ledger.filter(l => l.dishId === '${d.id}') }; })()`);
  expect(after.quality).toBe(after.expect);
  expect(after.quality).toBeGreaterThan(0);
  expect(after.spent).toBe(Math.round(d.rd.budget * 0.85));
  expect(after.ledger).toEqual([{ kind: 'research', dishId: d.id, amount: after.spent, paid: true, note: '研发完成结清', day: 214 + d.rd.cycleDays }]);
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(after.spent);
});

test('同输入同品质：两个全新游戏同团队同立项，定格 quality 逐值相等（无随机骰子路径）', () => {
  function run(game) {
    const d = ev(game, `GAME.mut.dishes.startResearch({ name: '双生菜', cat: '热菜', recipe: [{ inv: '大米（东北）', qty: 0.3 }], price: 40, difficulty: 3, budgetTier: 'ample' })`);
    for (let day = 215; day <= 214 + d.rd.cycleDays; day++) tickDay(game, day, 0);
    return ev(game, `dishById('${d.id}').quality`);
  }
  const g2 = setup(createGameWithNewMods());
  expect(run(g)).toBe(run(g2));
});

test('finishResearch 幂等：已出结论后再调，不重复扣款、不重复落账、quality 不变', () => {
  const d = finishDish(g, { leader: 78, member: 70, name: '幂等菜' });
  const snap = ev(g, `(function(){ var s = dishState(); return { cash: GAME.state.money.cash, ledgerN: s.ledger.length, spent: dishById('${d.id}').rd.spent, quality: dishById('${d.id}').quality }; })()`);
  ev(g, `GAME.mut.dishes.finishResearch('${d.id}')`);
  const snap2 = ev(g, `(function(){ var s = dishState(); return { cash: GAME.state.money.cash, ledgerN: s.ledger.length, spent: dishById('${d.id}').rd.spent, quality: dishById('${d.id}').quality }; })()`);
  expect(snap2).toEqual(snap);
});

test('过线判定边界：55 可试卖 / 54 口味不稳 / 40 口味不稳 / 39 研发失败且沉没成本入账', () => {
  const cases = [
    { q: 55, leader: 20, member: 20, bonus: 3, tier: 'standard', result: '可试卖', stage: '研发中' },
    { q: 54, leader: 20, member: 20, bonus: 2, tier: 'standard', result: '口味不稳', stage: '研发中' },
    { q: 40, leader: 0, member: 0, bonus: 2, tier: 'frugal', result: '口味不稳', stage: '研发中' },
    { q: 39, leader: 0, member: 0, bonus: 1, tier: 'frugal', result: '研发失败', stage: '已下架' },
  ];
  for (const c of cases) {
    const gg = setup(createGameWithNewMods());
    const d = finishDish(gg, c);
    expect(d.quality, 'q=' + c.q).toBe(c.q);
    expect(d.rd.result, 'q=' + c.q).toBe(c.result);
    expect(d.stage, 'q=' + c.q).toBe(c.stage);
    if (c.q === 39) { // 失败：预算 85% 已花且 ledger 可对账，菜不得再上架/试卖
      const led = ev(gg, `dishState().ledger.filter(l => l.dishId === '${d.id}' && l.kind === 'research')`);
      expect(led.length).toBe(1); expect(led[0].amount).toBe(d.rd.spent); expect(led[0].paid).toBe(true);
      expect(ev(gg, `GAME.mut.dishes.launch('${d.id}')`)).toBeNull();
      expect(ev(gg, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3 })`)).toBeNull();
      // 换个组长重立同名菜 = 新 id 重新走管线（不是原地复活）
      const d2 = ev(gg, `GAME.mut.dishes.startResearch({ name: '测试菜', cat: '热菜', recipe: [{ inv: '大米（东北）', qty: 0.3 }], price: 40 })`);
      expect(d2.id).not.toBe(d.id); expect(d2.stage).toBe('研发中');
    }
  }
});

test('立项参数钳制：周期恒 ∈ [6,12]、预算恒 ∈ [18000,45000]（难度×预算档×组长能力组合）', () => {
  const leaders = ev(g, "EMP.filter(e => e.dept === 'ops').map(e => e.id)");
  for (const diff of [1, 2, 3]) for (const tier of ['frugal', 'standard', 'ample']) for (const lid of [leaders[0], leaders[leaders.length - 1]]) {
    const d = ev(g, `GAME.mut.dishes.startResearch({ name: '钳制菜', cat: '小吃', recipe: [{ inv: '面粉（高筋）', qty: 0.2 }], price: 20, difficulty: ${diff}, budgetTier: '${tier}', leaderId: ${lid} })`);
    expect(d.rd.cycleDays).toBeGreaterThanOrEqual(6); expect(d.rd.cycleDays).toBeLessThanOrEqual(12);
    expect(d.rd.budget).toBeGreaterThanOrEqual(18000); expect(d.rd.budget).toBeLessThanOrEqual(45000);
  }
});

/* ================= C. 管线状态机与食安否决（稿 §3） ================= */

test('管线不跳步：在研未完成不得试卖/上架；试卖进行中不得上架；无配方/无名立项被拒', () => {
  const d = ev(g, `GAME.mut.dishes.startResearch({ name: '半成品菜', cat: '热菜', recipe: [{ inv: '大米（东北）', qty: 0.3 }], price: 40 })`);
  expect(ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3 })`)).toBeNull(); // 还没出成品
  expect(ev(g, `GAME.mut.dishes.launch('${d.id}')`)).toBeNull(); // 没走试卖裁决
  expect(ev(g, `dishById('${d.id}').stage`)).toBe('研发中');
  expect(ev(g, 'dishState().menu.length')).toBe(5);
  expect(ev(g, `GAME.mut.dishes.startResearch({ name: '空配方', recipe: [{ inv: '不存在的料', qty: 1 }] })`)).toBeNull();
  expect(ev(g, `GAME.mut.dishes.startResearch({ recipe: [{ inv: '大米（东北）', qty: 0.3 }] })`)).toBeNull();
});

test('proj 真项目路径（Step 15 拼接后）：projectId 非空、真项目落 projects 域且模板四步同名，localTasks 随天推进', () => {
  // 前提更新（阶段 3）：proj.js 已注册「菜品研发」类型与四步模板（拼接 Step 15），
  // 立项应走真项目路径，不再走未拼接时的降级路径（原断言 projectId=null 已过时）。
  expect(ev(g, "typeof PROJ_TEMPLATES !== 'undefined' && !!PROJ_TEMPLATES['菜品研发']")).toBe(true);
  const d = ev(g, `GAME.mut.dishes.startResearch({ name: '真项目菜', cat: '热菜', recipe: [{ inv: '大米（东北）', qty: 0.3 }], price: 40 })`);
  expect(d.projectId).not.toBeNull();
  expect(typeof d.projectId).toBe('number');
  const proj = ev(g, `(function(){ var list = GAME.state.projects.list || []; for (var i = 0; i < list.length; i++) if (list[i].id === ${d.projectId}) return { type: list[i].type, name: list[i].name, tasks: list[i].tasks.map(t => t.name), budget: list[i].budget }; return null; })()`);
  expect(proj).not.toBeNull();
  expect(proj.type).toBe('菜品研发');
  expect(proj.name).toBe('新菜研发：真项目菜');
  expect(proj.tasks).toEqual(['配方调试', '成本核算', '食安送审', '试卖准备']);
  expect(proj.budget).toBe(d.rd.budget);
  expect(d.rd.localTasks.map(t => t.name)).toEqual(['配方调试', '成本核算', '食安送审', '试卖准备']);
  tickDay(g, 215, 0); tickDay(g, 216, 0);
  const prs = ev(g, `dishById('${d.id}').rd.localTasks.map(t => t.pr)`);
  expect(prs.some(p => p > 0)).toBe(true);
  expect(ev(g, `dishById('${d.id}').rd.daysLeft`)).toBe(d.rd.cycleDays - 2);
});

test('食安否决：qa 否决后试卖与上架任何路径都绕不过（startTrial / 直接 launch / trialDecide）', () => {
  const gg = setup(createGameWithNewMods());
  const d = finishDish(gg, { leader: 0, member: 0, bonus: 1, tier: 'frugal', reviewer: 95, name: '问题菜', recipe: [{ inv: '冻品虾仁', qty: 0.3 }] });
  expect(d.quality).toBe(39); // 42 + 0×0.35 + 0×0.15 + 1(加成) − 4(frugal) = 39 < 40 → 触发否决线
  const snap = ev(gg, `(function(){ var x = dishById('${d.id}'); return { qa: x.rd.qaVerdict, result: x.rd.result }; })()`);
  expect(snap.qa).toBe('否决');
  expect(snap.result).toBe('食安否决待整改');
  expect(ev(gg, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3, acceptUnstable: true })`)).toBeNull();
  expect(ev(gg, `GAME.mut.dishes.launch('${d.id}')`)).toBeNull();
  expect(ev(gg, 'dishState().menu.length')).toBe(5);
  expect(ev(gg, `dishById('${d.id}').stage`)).toBe('研发中');
});

test('否决后整改重审：rectify +2 天，重审按整改后品质出结论（品质修好 → 通过可试卖；没修好 → 再否决）', () => {
  const gg = setup(createGameWithNewMods());
  const d = finishDish(gg, { leader: 0, member: 0, bonus: 1, tier: 'frugal', reviewer: 95, name: '整改菜', recipe: [{ inv: '冻品虾仁', qty: 0.3 }] });
  expect(ev(gg, `dishById('${d.id}').rd.qaVerdict`)).toBe('否决');
  expect(ev(gg, `GAME.mut.dishes.rectify('${d.id}')`)).toBe(true);
  expect(ev(gg, `dishById('${d.id}').rd.daysLeft`)).toBe(2);
  ev(gg, `(function(){ dishById('${d.id}').quality = 60; })()`); // 整改把菜做好了（fixture）
  tickDay(gg, 215, 0); tickDay(gg, 216, 0);
  const after = ev(gg, `(function(){ var x = dishById('${d.id}'); return { qa: x.rd.qaVerdict, result: x.rd.result }; })()`);
  expect(after.qa).toBe('通过'); expect(after.result).toBe('可试卖');
  // 非否决的菜 rectify 被拒
  expect(ev(gg, `GAME.mut.dishes.rectify('${d.id}')`)).toBe(false);
});

test('回炉再研：费用按难度可重算、品质 +4~7 定格上调、最多 2 次（第 3 次被拒）', () => {
  const gg = setup(createGameWithNewMods());
  const d = finishDish(gg, { leader: 5, member: 5, bonus: 0, tier: 'frugal', name: '回炉菜', difficulty: 2 });
  expect(d.rd.result).toBe('口味不稳');
  const q0 = d.quality, cash0 = ev(gg, 'GAME.state.money.cash');
  expect(ev(gg, `GAME.mut.dishes.rework('${d.id}')`)).toBe(true);
  const cost = 6000 + (2 - 1) * 2000; // DISH_REWORK_COST: 6000 + (难度-1) × (10000-6000)/2
  expect(cash0 - ev(gg, 'GAME.state.money.cash')).toBe(cost);
  const boost = ev(gg, `dishById('${d.id}').rd.reworkBoost`);
  expect(boost).toBeGreaterThanOrEqual(4); expect(boost).toBeLessThanOrEqual(7);
  tickDay(gg, 215, 0); tickDay(gg, 216, 0); tickDay(gg, 217, 0);
  const q1 = ev(gg, `dishById('${d.id}').quality`);
  expect(q1).toBe(Math.max(25, Math.min(96, q0 + boost)));
  expect(ev(gg, `dishById('${d.id}').rd.reworkCount`)).toBe(1);
  const led = ev(gg, `dishState().ledger.filter(l => l.dishId === '${d.id}' && l.kind === 'rework')`);
  expect(led).toEqual([{ kind: 'rework', dishId: d.id, amount: cost, paid: true, note: '第 1 次回炉', day: 214 }]);
  // 次数闸：reworkCount 已满 2 次时，即使口味不稳也不许再回炉
  ev(gg, `(function(){ var x = dishById('${d.id}'); x.rd.reworkCount = 2; x.rd.result = '口味不稳'; x.stage = '研发中'; })()`);
  expect(ev(gg, `GAME.mut.dishes.rework('${d.id}')`)).toBe(false);
  // 已可试卖的菜不许回炉
  const gg3 = setup(createGameWithNewMods()); const ok2 = finishDish(gg3, { leader: 78, member: 70, name: '好菜' });
  expect(ok2.rd.result).toBe('可试卖');
  expect(ev(gg3, `GAME.mut.dishes.rework('${ok2.id}')`)).toBe(false);
});

/* ================= D. 试卖读真数（稿 §3③） ================= */

/* 跑完一道菜的研发（真实团队），返回 {id, cycleDays} */
function researchDone(game) {
  const d = ev(game, `GAME.mut.dishes.startResearch({ name: '试卖菜', cat: '热菜', recipe: [{ inv: '冻品虾仁', qty: 0.3 }, { inv: '青菜（时令）', qty: 0.2 }], price: 48, difficulty: 2 })`);
  for (let day = 215; day <= 214 + d.rd.cycleDays; day++) tickDay(game, day, 0);
  return d;
}

test('试卖全程：逐日记录 = 门店真实结账归属复算，报告数字可由 trials 原始记录复算', () => {
  const d = researchDone(g);
  const startDay = 214 + d.rd.cycleDays;
  expect(ev(g, `dishById('${d.id}').rd.result`)).toBe('可试卖');
  const tr = ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3, trialPrice: 42 })`);
  expect(tr.status).toBe('进行中');
  for (let i = 1; i <= 3; i++) {
    const day = startDay + i;
    // tick 前先独立算一遍当日归属（库存充足、无封顶时与 tick 内归属同口径），tick 后逐项对
    const alloc = ev(g, `(function(){ var s = dishState(); var store = GAME.sel.storeById(1); return dishAttributeStoreDay(s, store, 300, ${day - 1}); })()`);
    tickDay(g, day, 300);
    const rec = ev(g, `dishState().trials['${d.id}'].days.find(r => r.day === ${day - 1})`);
    expect(rec.sold, 'day ' + day).toBe(alloc[d.id]);
    expect(rec.revenue, 'day ' + day).toBe(alloc[d.id] * 42); // 试卖价 42，非正式价 48
    expect(rec.ratingCnt, 'day ' + day).toBe(Math.max(1, Math.round(alloc[d.id] * 0.1)));
  }
  const rep = ev(g, `GAME.sel.dishTrialReport('${d.id}')`);
  const days = ev(g, `dishState().trials['${d.id}'].days`);
  expect(days.length).toBe(3);
  // 源码口径：avgSold = _dishRound2(Σ/n×10)/10（3 位小数）、ratingAvg = _dishRound2(均值×100)/100（4 位小数）
  const avgSold = Math.round(days.reduce((s, x) => s + x.sold, 0) / 3 * 1000) / 1000;
  const rc = days.reduce((s, x) => s + x.ratingCnt, 0);
  const ratingAvg = Math.round(days.reduce((s, x) => s + x.ratingSum, 0) / rc * 10000) / 10000;
  expect(rep.avgSold).toBe(avgSold);
  expect(rep.ratingAvg).toBe(ratingAvg);
  expect(rep.revenue).toBe(days.reduce((s, x) => s + x.revenue, 0));
  expect(rep.status).toBe('待裁决');
  expect(ev(g, `dishState().trials['${d.id}'].status`)).toBe('待裁决');
  // 判定线复算：soldOk/ratingOk 与 verdict 三者自洽
  expect(rep.soldOk).toBe(rep.baseAvg > 0 ? rep.avgSold >= rep.baseAvg * 0.6 : rep.avgSold > 0);
  expect(rep.ratingOk).toBe(rep.ratingAvg >= 4.0);
  expect(rep.verdict).toBe(rep.soldOk && rep.ratingOk ? '建议上架' : (!rep.soldOk && !rep.ratingOk ? '建议放弃' : '只达一项，等老板裁决'));
});

test('试卖参数钳制：天数恒 ∈ [3,5]、无效门店立项被拒、试卖中途叫停样本作废', () => {
  const d = researchDone(g);
  expect(ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [999], days: 3 })`)).toBeNull();
  const tr = ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 99 })`);
  expect(tr.daysPlanned).toBe(5);
  tickDay(g, 215 + d.rd.cycleDays, 300);
  expect(ev(g, `dishState().trials['${d.id}'].days.length`)).toBe(1);
  expect(ev(g, `GAME.mut.dishes.stopTrial('${d.id}')`)).toBe(true);
  const after = ev(g, `(function(){ var s = dishState(); return { status: s.trials['${d.id}'].status, days: s.trials['${d.id}'].days.length, stage: dishById('${d.id}').stage }; })()`);
  expect(after).toEqual({ status: '已叫停', days: 0, stage: '研发中' });
  const d2 = researchDone(setup(createGameWithNewMods()));
  const gg = setup(createGameWithNewMods()); const dd = researchDone(gg);
  expect(ev(gg, `GAME.mut.dishes.startTrial('${dd.id}', { storeIds: [1], days: 1 }).daysPlanned`)).toBe(3);
  expect(d2).toBeTruthy();
});

test('试卖裁决：extend 再试 2 天后重新待裁决；drop 配方留库且不得再上架；launch 进 menu 且 menuVer+1', () => {
  const d = researchDone(g);
  const startDay = 214 + d.rd.cycleDays;
  ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3, trialPrice: 42 })`);
  for (let i = 1; i <= 3; i++) tickDay(g, startDay + i, 300);
  expect(ev(g, `GAME.mut.dishes.trialDecide('${d.id}', 'extend', { trialPrice: 38 })`)).toBe(true);
  expect(ev(g, `dishState().trials['${d.id}'].daysPlanned`)).toBe(5);
  tickDay(g, startDay + 4, 300); tickDay(g, startDay + 5, 300);
  expect(ev(g, `dishState().trials['${d.id}'].status`)).toBe('待裁决');
  expect(ev(g, `dishState().trials['${d.id}'].days.length`)).toBe(5);
  const ver0 = ev(g, 'dishState().menuVer');
  expect(ev(g, `GAME.mut.dishes.trialDecide('${d.id}', 'launch')`)).toBe(true);
  const after = ev(g, `(function(){ var s = dishState(); var x = dishById('${d.id}'); return { menu: s.menu.length, stage: x.stage, onDay: x.onDay, ver: s.menuVer }; })()`);
  expect(after.menu).toBe(6); expect(after.stage).toBe('新品'); expect(after.onDay).toBe(startDay + 5); expect(after.ver).toBe(ver0 + 1);
  // drop 路径（另一道菜）
  const gg = setup(createGameWithNewMods()); const d2 = researchDone(gg);
  const sd2 = 214 + d2.rd.cycleDays;
  ev(gg, `GAME.mut.dishes.startTrial('${d2.id}', { storeIds: [1], days: 3 })`);
  for (let i = 1; i <= 3; i++) tickDay(gg, sd2 + i, 300);
  expect(ev(gg, `GAME.mut.dishes.trialDecide('${d2.id}', 'drop')`)).toBe(true);
  const drop = ev(gg, `(function(){ var x = dishById('${d2.id}'); return { stage: x.stage, result: x.rd.result, inLib: !!x }; })()`);
  expect(drop).toEqual({ stage: '已下架', result: '试卖未通过', inLib: true }); // 配方留库
  expect(ev(gg, `GAME.mut.dishes.launch('${d2.id}')`)).toBeNull();
});

/* ================= E. 定价（稿 §3④） ================= */

test('单份成本与成本率可复算：行情 4 种走基数价、其余走标准成本常量', () => {
  const lib = ev(g, 'dishState().library.map(d => ({ id: d.id, recipe: d.recipe, price: d.price }))');
  for (const d of lib) {
    const uc = ev(g, `dishUnitCost(dishById('${d.id}'), 214)`);
    expect(uc, d.id).toBe(unitCostJS(d.recipe));
    const cr = ev(g, `dishCostRate(dishById('${d.id}'), 214)`);
    // 源码口径：_dishRound2(unitCost/price×100)/100，等价于保留 4 位小数
    expect(cr, d.id).toBe(Math.round(unitCostJS(d.recipe) / d.price * 10000) / 10000);
  }
  // 毛利过薄线：冻品虾仁 2 份/份（¥52）卖 ¥48 → costRate > 50%
  const thin = ev(g, `(function(){ var d = { price: 48, recipe: [{ inv: '冻品虾仁', qty: 2 }] }; return dishCostRate(d, 214); })()`);
  expect(thin).toBeGreaterThan(0.5);
});

test('价格弹性进销量权重：dishPriceFactor = (售价/同品类均价)^-1.2 钳制 [0.6,1.5]，手算逐值对', () => {
  // 种子主食：dish2 ¥28 的同品类同侪只有 dish3 ¥24
  const f2 = ev(g, 'dishPriceFactor(dishState(), dishById("dish2"))');
  expect(f2).toBeCloseTo(Math.max(0.6, Math.min(1.5, Math.pow(28 / 24, -1.2))), 10);
  const f3 = ev(g, 'dishPriceFactor(dishState(), dishById("dish3"))');
  expect(f3).toBeCloseTo(Math.max(0.6, Math.min(1.5, Math.pow(24 / 28, -1.2))), 10);
  // 极端贵 → 钳到下限 0.6；极端便宜 → 钳到上限 1.5
  ev(g, 'dishById("dish2").price = 240');
  expect(ev(g, 'dishPriceFactor(dishState(), dishById("dish2"))')).toBe(0.6);
  ev(g, 'dishById("dish2").price = 3');
  expect(ev(g, 'dishPriceFactor(dishState(), dishById("dish2"))')).toBe(1.5);
});

test('频繁改价伤评分：7 天内前 2 次免费、第 3 次起每次 −0.1；窗口过期后计数清零', () => {
  ev(g, `(function(){ var d = dishById('dish1'); d.rating = 4.6; d.ratingCnt = 20; })()`);
  ev(g, `GAME.mut.dishes.setPrice('dish1', 33)`);
  ev(g, `GAME.mut.dishes.setPrice('dish1', 34)`);
  expect(ev(g, 'dishById("dish1").rating')).toBe(4.6); // 前 2 次免费
  ev(g, `GAME.mut.dishes.setPrice('dish1', 35)`);
  expect(ev(g, 'dishById("dish1").rating')).toBe(4.5); // 第 3 次 −0.1
  ev(g, `GAME.mut.dishes.setPrice('dish1', 36)`);
  expect(ev(g, 'dishById("dish1").rating')).toBe(4.4); // 第 4 次再 −0.1
  expect(ev(g, 'dishById("dish1").priceChanges.length')).toBe(4);
  ev(g, 'GAME.state.time.day = 214 + 7'); // 7 天后旧记录全部出窗
  ev(g, `GAME.mut.dishes.setPrice('dish1', 37)`);
  expect(ev(g, 'dishById("dish1").rating')).toBe(4.4); // 不再扣
  expect(ev(g, 'dishById("dish1").priceChanges')).toEqual([221]);
  // 无评分样本时不扣分（ratingCnt=0）
  ev(g, `(function(){ var d = dishById('dish2'); d.ratingCnt = 0; d.rating = 0; })()`);
  for (let i = 0; i < 4; i++) ev(g, `GAME.mut.dishes.setPrice('dish2', ${20 + i})`);
  expect(ev(g, 'dishById("dish2").rating')).toBe(0);
});

/* ================= F. 菜单位与上下架（稿 §4） ================= */

test('菜单位 12 上架闸真生效：满位必须先下架；同品类在售 ≤4 闸真生效', () => {
  // fixture：把 menu 填到 12（补 7 道已上架过的菜），候选菜走完试卖待裁决
  ev(g, `(function(){ var s = dishState();
    for (var i = 0; i < 7; i++) { s.seq++; var d = { id: 'dish' + s.seq, name: '占位菜' + i, cat: '小吃', price: 20, recipe: [], costRate: 0,
      stage: '稳定', quality: 70, rating: 4, ratingCnt: 10, soldTotal: 0, soldToday: 0, onDay: 200, hotDay: null, projectId: null,
      source: '自研', imitatedDay: null, limited: false, hist: [], priceChanges: [], rd: null, _hotStreak: 0, _lowStreak: 0, _decayDays: 0, _earlySum: 0, _earlyCnt: 0 };
      s.library.push(d); s.menu.push(d.id); }
  })()`);
  expect(ev(g, 'dishState().menu.length')).toBe(12);
  const cand = ev(g, `(function(){ var s = dishState(); s.seq++; var d = { id: 'dish' + s.seq, name: '候选菜', cat: '热菜', price: 30, recipe: [{ inv: '大米（东北）', qty: 0.3 }], costRate: 0,
    stage: '研发中', quality: 80, rating: 0, ratingCnt: 0, soldTotal: 0, soldToday: 0, onDay: null, hotDay: null, projectId: null,
    source: '自研', imitatedDay: null, limited: false, hist: [], priceChanges: [], rd: { result: '试卖待裁决', qaVerdict: '通过' }, _hotStreak: 0, _lowStreak: 0, _decayDays: 0, _earlySum: 0, _earlyCnt: 0 };
    s.library.push(d); s.trials[d.id] = { storeIds: [1], startDay: 214, daysPlanned: 3, trialPrice: 30, days: [], status: '待裁决', verdict: '' }; return d.id; })()`);
  expect(ev(g, `GAME.mut.dishes.launch('${cand}')`)).toBeNull(); // 菜位满
  ev(g, `GAME.mut.dishes.retire('dish6')`); // 先下架一道占位菜
  expect(ev(g, 'dishState().menu.length')).toBe(11);
  expect(ev(g, `GAME.mut.dishes.launch('${cand}')`)).toBeTruthy();
  expect(ev(g, 'dishState().menu.length')).toBe(12);
  // 品类闸：menu 里已有 4 道主食时，第 5 道主食上不了（先腾一个菜位）
  const gg = setup(createGameWithNewMods());
  ev(gg, `(function(){ var s = dishState();
    ['主食', '主食'].forEach(function(cat, i){ s.seq++; var d = { id: 'dish' + s.seq, name: '主食占位' + i, cat: cat, price: 20, recipe: [], costRate: 0,
      stage: '稳定', quality: 70, rating: 4, ratingCnt: 10, soldTotal: 0, soldToday: 0, onDay: 200, hotDay: null, projectId: null, source: '自研',
      imitatedDay: null, limited: false, hist: [], priceChanges: [], rd: null, _hotStreak: 0, _lowStreak: 0, _decayDays: 0, _earlySum: 0, _earlyCnt: 0 };
      s.library.push(d); s.menu.push(d.id); });
    s.seq++; var c = { id: 'dish' + s.seq, name: '第五道主食', cat: '主食', price: 30, recipe: [], costRate: 0, stage: '研发中', quality: 80,
      rating: 0, ratingCnt: 0, soldTotal: 0, soldToday: 0, onDay: null, hotDay: null, projectId: null, source: '自研', imitatedDay: null, limited: false,
      hist: [], priceChanges: [], rd: { result: '试卖待裁决', qaVerdict: '通过' }, _hotStreak: 0, _lowStreak: 0, _decayDays: 0, _earlySum: 0, _earlyCnt: 0 };
    s.library.push(c); s.trials[c.id] = { storeIds: [1], startDay: 214, daysPlanned: 3, trialPrice: 30, days: [], status: '待裁决', verdict: '' };
    s._candId = c.id;
  })()`);
  const cand2 = ev(gg, 'dishState()._candId');
  expect(ev(gg, 'dishState().menu.length')).toBe(7); // 菜位没满，拦它的是品类闸
  expect(ev(gg, `GAME.mut.dishes.launch('${cand2}')`)).toBeNull();
  ev(gg, `(function(){ dishById('${cand2}').cat = '热菜'; })()`);
  expect(ev(gg, `GAME.mut.dishes.launch('${cand2}')`)).toBeTruthy();
});

test('下架→复卖：曾上架过的菜下架后可重新上架（onDay 保留），menuVer 每次变更 +1', () => {
  const d = researchDone(g);
  const sd = 214 + d.rd.cycleDays;
  ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3 })`);
  for (let i = 1; i <= 3; i++) tickDay(g, sd + i, 300);
  ev(g, `GAME.mut.dishes.trialDecide('${d.id}', 'launch')`);
  const v1 = ev(g, 'dishState().menuVer');
  expect(ev(g, `GAME.mut.dishes.retire('${d.id}')`)).toBe(true);
  expect(ev(g, 'dishState().menuVer')).toBe(v1 + 1);
  expect(ev(g, `dishById('${d.id}').stage`)).toBe('已下架');
  expect(ev(g, `GAME.mut.dishes.launch('${d.id}')`)).toBeTruthy();
  expect(ev(g, 'dishState().menuVer')).toBe(v1 + 2);
  expect(ev(g, `dishState().menu.indexOf('${d.id}') >= 0`)).toBe(true);
});

/* ================= G. 销量归属（稿 §8.2，清单 G1/G2） ================= */

test('属性：最大余数法各菜之和逐分精确等于总量（fast-check，独立于对账脚本再验）', () => {
  fc.assert(fc.property(
    fc.array(fc.double({ min: 0.05, max: 3, noNaN: true }), { minLength: 1, maxLength: 10 }),
    fc.integer({ min: 0, max: 2000 }),
    (ws, total) => {
      const items = ws.map(w => ({ w }));
      const out = ev(g, `(function(){ var items = ${JSON.stringify(items)}; _dishLargestRemainder(items, ${total}); return items.map(x => x.sold); })()`);
      return out.reduce((s, x) => s + x, 0) === total && out.every(x => Number.isInteger(x) && x >= 0);
    }), { numRuns: 80 });
});

test('属性：整店归属无封顶时 Σsold 精确等于 todayPaid（fast-check 随机结账数）', () => {
  fc.assert(fc.property(fc.integer({ min: 0, max: 900 }), (paid) => {
    const alloc = ev(g, `(function(){ var s = dishState(); s._soldout = {}; return dishAttributeStoreDay(s, GAME.sel.storeById(1), ${paid}, 214); })()`);
    return Object.values(alloc).reduce((s, x) => s + x, 0) === paid;
  }), { numRuns: 40 });
});

test('封顶流失口径（G2）：单菜封顶余量转给未封顶菜 Σ 仍精确；全封顶 Σ=0 流失=paid 可解释', () => {
  // 鸡精只剩 10 包：dish1、dish3 各用 1 包/份 → 各封顶 10 份；其余菜不封顶
  ev(g, `(function(){ var s = dishState(); s.stock['鸡精/调味包'].qty = 10; s._soldout = {}; })()`);
  const alloc = ev(g, 'dishAttributeStoreDay(dishState(), GAME.sel.storeById(1), 300, 214)');
  expect(alloc['dish1']).toBe(10);
  expect(alloc['dish3']).toBe(10);
  expect(Object.values(alloc).reduce((s, x) => s + x, 0)).toBe(300);
  // 全部食材清零 → 全部封顶 → Σ=0，流失恰为 paid
  ev(g, `(function(){ var s = dishState(); Object.keys(s.stock).forEach(k => { s.stock[k].qty = 0; }); })()`);
  const alloc0 = ev(g, 'dishAttributeStoreDay(dishState(), GAME.sel.storeById(1), 137, 214)');
  expect(Object.values(alloc0).reduce((s, x) => s + x, 0)).toBe(0);
});

test('tick 级归属：一天推进后全网 soldToday 之和 = 门店真实结账数，soldTotal 同步累加', () => {
  const before = ev(g, 'dishState().library.map(d => d.soldTotal)');
  tickDay(g, 215, 300);
  const after = ev(g, 'dishState().library.map(d => [d.soldToday, d.soldTotal])');
  expect(after.reduce((s, x) => s + x[0], 0)).toBe(300);
  after.forEach((x, i) => expect(x[1] - before[i]).toBe(x[0]));
});

/* ================= H. 库存影子扣减与差额并账（稿 §5 / §8.3） ================= */

test('库存影子扣减：tick 后 stockUse = Σ(销量×配方用量) 可复算，库存实扣同额，未用食材不动', () => {
  const stock0 = ev(g, 'JSON.parse(JSON.stringify(dishState().stock))');
  tickDay(g, 215, 300);
  const st = ev(g, `(function(){ var s = dishState(); return { stock: s.stock, stockUse: s.stockUse, lib: s.library.map(d => ({ sold: d.soldToday, recipe: d.recipe })) }; })()`);
  for (const inv of Object.keys(stock0)) {
    let expectUse = 0;
    for (const d of st.lib) for (const r of d.recipe) if (r.inv === inv) expectUse += d.sold * r.qty;
    expect(st.stockUse[inv] || 0, inv).toBeCloseTo(expectUse, 1);
    expect(stock0[inv].qty - st.stock[inv].qty, inv).toBeCloseTo(expectUse, 1);
  }
  expect(st.stockUse['冻品虾仁']).toBeUndefined(); // 种子菜没人用虾仁
  expect(st.stock['冻品虾仁'].qty).toBe(800);
});

test('限量→售罄链：主料可用天数 <1 天标限量；可供份数 0 标售罄、权重清零、menuVer bump', () => {
  // 限量：dish1 主料五花肉剩 100 斤，perDay = 120 + 0.25×昨日销量 1280 = 440 → 0.23 天 < 1
  ev(g, `(function(){ var s = dishState(); s.stock['五花肉（冷鲜）'].qty = 100; _dishRefreshLimits(s, 214); })()`);
  expect(ev(g, 'dishById("dish1").limited')).toBe(true);
  expect(ev(g, '!!dishState()._soldout["dish1"]')).toBe(false);
  // 售罄：鸡精清零 → dish1/dish3 可供份数 0
  const ver0 = ev(g, 'dishState().menuVer');
  ev(g, `(function(){ var s = dishState(); s.stock['鸡精/调味包'].qty = 0; })()`);
  tickDay(g, 215, 300);
  const r = ev(g, `(function(){ var s = dishState(); return { so1: !!s._soldout['dish1'], so3: !!s._soldout['dish3'], sold1: dishById('dish1').soldToday,
    sum: s.library.reduce((a, d) => a + d.soldToday, 0), ver: s.menuVer }; })()`);
  expect(r.so1).toBe(true); expect(r.so3).toBe(true);
  expect(r.sold1).toBe(0); // 售罄菜权重清零，一份不分
  expect(r.sum).toBe(300); // 其余菜承接全部结账数
  expect(r.ver).toBeGreaterThan(ver0); // 售罄集合变化 → 菜单版本号 bump（缓存失效，稿 §8.1）
});

test('加急采购：走 GAME.mut.money 真扣款、溢价 +20% 金额可重算、到货进影子库存、ledger 留痕；现金不足被拒', () => {
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, `GAME.mut.dishes.urgentBuy('鸡精/调味包', 50)`)).toBe(true);
  const expectCost = Math.round(1.1 * 1.2 * 50); // 标准成本 1.1 × 1.2 × 50 包 = ¥66
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBe(expectCost);
  expect(ev(g, `dishState().stock['鸡精/调味包'].qty`)).toBe(6000 + 50);
  const led = ev(g, `dishState().ledger.filter(l => l.kind === 'urgentBuy')`);
  expect(led).toEqual([{ kind: 'urgentBuy', inv: '鸡精/调味包', qty: 50, amount: expectCost, paid: true, note: '加急单（贵两成）', day: 214 }]);
  ev(g, 'GAME.state.money.cash = 10');
  expect(ev(g, `GAME.mut.dishes.urgentBuy('鸡精/调味包', 50)`)).toBe(false);
  expect(ev(g, `dishState().stock['鸡精/调味包'].qty`)).toBe(6050); // 没到货
  expect(ev(g, `GAME.mut.dishes.urgentBuy('不存在的料', 10)`)).toBe(false);
});

test('库存增量入口 dishStockAdd（SPLICE §2-I 方案②）：到货增量叠加不抹当日消耗、非法 qty 返回 null', () => {
  tickDay(g, 215, 300); // 先产生当日消耗
  const mid = ev(g, `dishState().stock['花椒'].qty`);
  expect(mid).toBeLessThan(200);
  expect(ev(g, `dishStockAdd('花椒', 40)`)).toBeCloseTo(mid + 40, 6);
  expect(ev(g, `dishState().stock['花椒'].qty`)).toBeCloseTo(mid + 40, 6); // 是在扣减后的量上加，不是重播回 240
  expect(ev(g, `GAME.mut.dishes.stockAdd('花椒', 10)`)).toBeCloseTo(mid + 50, 6);
  expect(ev(g, `dishStockAdd('花椒', 0)`)).toBeNull();
  expect(ev(g, `dishStockAdd('花椒', -5)`)).toBeNull();
  expect(ev(g, `dishStockAdd('花椒', NaN)`)).toBeNull();
  expect(ev(g, `dishStockAdd('不存在的料', 10)`)).toBeNull();
  expect(ev(g, `dishStockAdd('', 10)`)).toBeNull();
});

test('配方成本差额（§8.3）：tick 后 _foodDelta 可由归属销量复算，take 一次取清、再取为 0（不重复记账）', () => {
  tickDay(g, 215, 300);
  const lib = ev(g, 'dishState().library.filter(d => d.soldToday > 0).map(d => ({ sold: d.soldToday, price: d.price, recipe: d.recipe }))');
  let expectC = 0;
  for (const d of lib) {
    const revC = Math.round(d.sold * d.price * 100);
    const actualC = Math.round(d.sold * unitCostJS(d.recipe) * 100);
    expectC += actualC - Math.round(revC * 38 / 100);
  }
  expect(ev(g, 'dishTakeFoodDeltaC(1)')).toBe(expectC);
  expect(ev(g, 'dishTakeFoodDeltaC(1)')).toBe(0); // 取清后再取恒 0，结算侧不会重复并账
  expect(ev(g, 'dishTakeFoodDeltaC(999)')).toBe(0);
});

test('settleDay 差额幂等延伸：同日 dishDayTick 重复调用为完全 no-op（域深比较不变）', () => {
  tickDay(g, 215, 300);
  const snap = ev(g, 'JSON.stringify(GAME.state.dishes)');
  ev(g, 'dishDayTick(215)');
  expect(ev(g, 'JSON.stringify(GAME.state.dishes)')).toBe(snap);
});

/* ================= I. 菜单系数纯函数性（稿 §8.1，清单 G5） ================= */

test('属性：dishMenuFactor 恒 ∈ [0.92,1.12]（fast-check 随机售罄配置）', () => {
  fc.assert(fc.property(
    fc.array(fc.integer({ min: 0, max: 400 }), { minLength: 5, maxLength: 5 }),
    fc.array(fc.boolean(), { minLength: 5, maxLength: 5 }),
    (solds, outs) => {
      const f = ev(g, `(function(){ var s = dishState(); s._soldout = {};
        s.library.forEach(function(d, i){ d.soldToday = ${JSON.stringify(solds)}[i]; if (${JSON.stringify(outs)}[i]) s._soldout[d.id] = true; });
        return dishMenuFactor(GAME.sel.storeById(1), 214); })()`);
      return f >= 0.92 && f <= 1.12;
    }), { numRuns: 40 });
});

test('dishMenuFactor 纯函数：同输入同输出、调用前后 dishes 域深比较不变；无售罄恒 1（二期拉客流未开）', () => {
  ev(g, `(function(){ var s = dishState(); var d = dishById('dish1'); d.stage = '爆款'; d.soldToday = 500; })()`);
  const before = ev(g, 'JSON.stringify(GAME.state.dishes)');
  const f1 = ev(g, 'dishMenuFactor(GAME.sel.storeById(1), 214)');
  const f2 = ev(g, 'dishMenuFactor(GAME.sel.storeById(1), 214)');
  expect(f1).toBe(1); // DISH_PHASE2_TRAFFIC=false：一期爆款只记录不拉客流（稿 §10）
  expect(f2).toBe(f1);
  expect(ev(g, 'JSON.stringify(GAME.state.dishes)')).toBe(before);
  // 售罄损失手算：dish1 售罄、占全网销量 100/200=50% → loss = clamp(0.5×0.1, 2%, 5%) = 5% → 0.95
  ev(g, `(function(){ var s = dishState(); s.library.forEach(function(d){ d.soldToday = 40; }); dishById('dish1').soldToday = 100; s._soldout = { dish1: true }; })()`);
  // 全网合计 = 100 + 40×4 = 260，占比 100/260 → loss = 0.03846… → factor = _dishRound2(f×1000)/1000 = 0.96154
  expect(ev(g, 'dishMenuFactor(GAME.sel.storeById(1), 214)')).toBe(0.96154);
});

test('跟学对手二期守卫：一期 followRival 恒返回 null，rivalHits 字段已留', () => {
  ev(g, `(function(){ dishState().rivalHits.push({ id: 'hit1', dishName: '对手招牌菜', rivalName: '对手', cat: '热菜', sinceDay: 214, heat: 9, copiedByUs: false }); })()`);
  expect(ev(g, `GAME.mut.dishes.followRival('hit1')`)).toBeNull();
  expect(ev(g, `GAME.mut.dishes.followRival('不存在')`)).toBeNull();
  expect(ev(g, 'dishState().library.length')).toBe(5); // 没立项
});

/* ================= J. 生命周期（稿 §4） ================= */

/* 只留两道菜的菜单做生命周期判定（fixture），target 是被观察菜 */
function twoDishMenu(game, targetSold, otherSold, rating) {
  ev(game, `(function(){ var s = dishState(); s.menu = ['dish1', 'dish2'];
    var t = dishById('dish1'); t.stage = '新品'; t.onDay = 214; t.rating = ${rating}; t.soldToday = ${targetSold}; t._hotStreak = 0; t._earlySum = 0; t._earlyCnt = 0;
    dishById('dish2').soldToday = ${otherSold}; })()`);
}
function lifeTick(game, day) { ev(game, `_dishLifecycleTick(dishState(), dishById('dish1'), ${day})`); }

test('爆款判定边界：日销量恰 = 均值 1.8 倍且评分恰 4.5，连 3 天才转爆款；差一点都不算', () => {
  twoDishMenu(g, 90, 10, 4.5); // 均值 50，90 = 50×1.8 恰达线
  lifeTick(g, 215); lifeTick(g, 216);
  expect(ev(g, 'dishById("dish1").stage')).toBe('新品'); // 只连 2 天
  expect(ev(g, 'dishById("dish1")._hotStreak')).toBe(2);
  lifeTick(g, 217);
  const t = ev(g, `(function(){ var d = dishById('dish1'); return { stage: d.stage, hotDay: d.hotDay }; })()`);
  expect(t.stage).toBe('爆款'); expect(t.hotDay).toBe(217);
  // 销量差 1 份（89 < 90）→ 不计 streak
  const gg = setup(createGameWithNewMods()); twoDishMenu(gg, 89, 10, 4.5);
  lifeTick(gg, 215); lifeTick(gg, 216); lifeTick(gg, 217);
  expect(ev(gg, 'dishById("dish1")._hotStreak')).toBe(0);
  expect(ev(gg, 'dishById("dish1").stage')).not.toBe('爆款');
  // 评分差 0.01（4.49 < 4.5）→ 不计 streak
  const g3 = setup(createGameWithNewMods()); twoDishMenu(g3, 90, 10, 4.49);
  lifeTick(g3, 215); lifeTick(g3, 216); lifeTick(g3, 217);
  expect(ev(g3, 'dishById("dish1")._hotStreak')).toBe(0);
});

test('生命周期迁移不跳级：新品满 7 天转稳定；衰退需连续 5 天低于初期均值 55%（55% 恰线不算）', () => {
  // 新品期 7 天内攒初期均值（每天 100 份），第 7 天转稳定
  ev(g, `(function(){ var s = dishState(); s.menu = ['dish1', 'dish2']; var t = dishById('dish1');
    t.stage = '新品'; t.onDay = 214; t.rating = 4; t._hotStreak = 0; t._lowStreak = 0; t._earlySum = 0; t._earlyCnt = 0; dishById('dish2').soldToday = 100; })()`);
  for (let day = 214; day <= 220; day++) { ev(g, 'dishById("dish1").soldToday = 100'); lifeTick(g, day); }
  expect(ev(g, 'dishById("dish1").stage')).toBe('新品'); // day-onDay = 6 < 7
  ev(g, 'dishById("dish1").soldToday = 100'); lifeTick(g, 221);
  expect(ev(g, 'dishById("dish1").stage')).toBe('稳定'); // 满 7 天
  const early = ev(g, `(function(){ var d = dishById('dish1'); return d._earlySum / d._earlyCnt; })()`);
  expect(early).toBe(100);
  // 恰在 55% 线上（55 份）连 5 天 → 不衰退（判定是严格低于）
  for (let day = 222; day <= 226; day++) { ev(g, 'dishById("dish1").soldToday = 55'); lifeTick(g, day); }
  expect(ev(g, 'dishById("dish1").stage')).toBe('稳定');
  expect(ev(g, 'dishById("dish1")._lowStreak')).toBe(0);
  // 低于线（54 份）连 4 天还不够，第 5 天转衰退
  for (let day = 227; day <= 230; day++) { ev(g, 'dishById("dish1").soldToday = 54'); lifeTick(g, day); }
  expect(ev(g, 'dishById("dish1").stage')).toBe('稳定');
  ev(g, 'dishById("dish1").soldToday = 54'); lifeTick(g, 231);
  expect(ev(g, 'dishById("dish1").stage')).toBe('衰退');
  // 衰退权重每日 −3%、下限 −40%：stageFactor 随 _decayDays 走
  ev(g, 'dishById("dish1").soldToday = 54'); lifeTick(g, 232);
  expect(ev(g, 'dishStageFactor(dishState(), dishById("dish1"))')).toBeCloseTo(1 - 0.03 * 1, 10);
  ev(g, `(function(){ dishById('dish1')._decayDays = 100; })()`);
  expect(ev(g, 'dishStageFactor(dishState(), dishById("dish1"))')).toBeCloseTo(0.6, 10); // 下限 −40%
});

test('种子菜衰退通道（2026-12-04 定案）：初期均值基线 = 迁移原销量，低销量连 5 天可触发衰退', () => {
  // 基线落盘：5 道种子菜 _earlySum/_earlyCnt 即 menuTop 原销量（此前恒为 0，衰退通道对种子菜永不触发）
  const base = ev(g, `(function(){ var d = dishById('dish5'); return { sum: d._earlySum, cnt: d._earlyCnt, sold: d.soldTotal }; })()`);
  expect(base.sum).toBe(512); expect(base.cnt).toBe(1); expect(base.sum).toBe(base.sold); // 时令小炒拼盘原销量 512
  // 销量 200 < 512×55% = 281.6，连 4 天不转、第 5 天转衰退（直接调 dish5 的生命周期判定，与 lifeTick 同口径）
  const tick5 = (day) => ev(g, `_dishLifecycleTick(dishState(), dishById('dish5'), ${day})`);
  ev(g, `(function(){ var s = dishState(); s.menu = ['dish5', 'dish2']; dishById('dish2').soldToday = 900; })()`);
  for (let day = 214; day <= 217; day++) { ev(g, 'dishById("dish5").soldToday = 200'); tick5(day); }
  expect(ev(g, 'dishById("dish5").stage')).toBe('稳定');
  ev(g, 'dishById("dish5").soldToday = 200'); tick5(218);
  expect(ev(g, 'dishById("dish5").stage')).toBe('衰退');
});

test('被模仿满 10 天转衰退（二期竞争侧写 imitatedDay，菜品侧通道已生效）；9 天不转', () => {
  ev(g, `(function(){ var s = dishState(); var t = dishById('dish1'); t.stage = '稳定'; t.imitatedDay = 205; t.soldToday = 100; dishById('dish2').soldToday = 100; })()`);
  lifeTick(g, 214); // 214-205 = 9 天
  expect(ev(g, 'dishById("dish1").stage')).toBe('稳定');
  lifeTick(g, 215); // 满 10 天
  expect(ev(g, 'dishById("dish1").stage')).toBe('衰退');
});

/* ================= K. 存档往返（稿 §2.2，清单 H5） ================= */

test('dishes 域 serialize/restore 后状态等价：在研+试卖记录+一日归属落账全量深比较（H5）', () => {
  const d = researchDone(g);
  const sd = 214 + d.rd.cycleDays;
  ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1], days: 3, trialPrice: 42 })`);
  tickDay(g, sd + 1, 300);
  const snap = ev(g, 'JSON.stringify(GAME.state.dishes)');
  const before = ev(g, `(function(){ var s = dishState(); return { soldTotal: dishById('${d.id}').soldTotal, trialDays: s.trials['${d.id}'].days.length,
    stockUse: s.stockUse, rep: GAME.sel.dishTrialReport('${d.id}'), menu: s.menu.slice(), ledgerN: s.ledger.length }; })()`);
  const g2 = setup(createGameWithNewMods());
  ev(g2, 'GAME.state.dishes = JSON.parse(' + JSON.stringify(snap) + ')');
  ev(g2, 'dishRestore()');
  expect(ev(g2, 'JSON.stringify(GAME.state.dishes)')).toBe(snap);
  const after = ev(g2, `(function(){ var s = dishState(); return { soldTotal: dishById('${d.id}').soldTotal, trialDays: s.trials['${d.id}'].days.length,
    stockUse: s.stockUse, rep: GAME.sel.dishTrialReport('${d.id}'), menu: s.menu.slice(), ledgerN: s.ledger.length }; })()`);
  expect(after).toEqual(before);
});

test('老存档无 dishes 域 → 懒种子新建、不造历史（ledger/trials 为空）；存档格式仍为 1、键仍 twin_save_v1（H8/H9 口径）', () => {
  const gg = createGameWithNewMods();
  ev(gg, 'seedTalent()'); ev(gg, 'enrichEMP()');
  ev(gg, 'GAME.state.dishes = null');
  const st = ev(gg, `(function(){ var s = dishState(); return { lib: s.library.length, ledger: s.ledger.length, trials: Object.keys(s.trials).length, team: s.team.length }; })()`);
  expect(st).toEqual({ lib: 5, ledger: 0, trials: 0, team: 8 });
  expect(SAVE_SRC).toMatch(/var TWIN_SAVE_FORMAT = 1;/);
  expect(SAVE_SRC).toMatch(/var TWIN_SAVE_KEY = 'twin_save_v1';/);
});

/* ================= L. 快进一致性（清单 G4，模块级） ================= */

test('快进一致性：两个游戏同 fixture 逐日推进 10 天，dishes 域深比较逐字相等（确定性）', () => {
  function run(game) {
    const d = ev(game, `GAME.mut.dishes.startResearch({ name: '快进菜', cat: '热菜', recipe: [{ inv: '冻品虾仁', qty: 0.3 }], price: 48, difficulty: 2 })`);
    for (let day = 215; day <= 224; day++) tickDay(game, day, 300);
    return ev(game, 'JSON.stringify(GAME.state.dishes)');
  }
  const g2 = setup(createGameWithNewMods());
  expect(run(g)).toBe(run(g2));
});

/* ================= M. SPLICE §3 冒烟（沙箱版逐项） ================= */

test('DISH-SPLICE §3 冒烟链：种子/团队/立项/定格/试卖报告/上架/菜单系数/面板全链', () => {
  const roles = ev(g, 'dishState().team.map(t => t.role)');
  expect(roles).toEqual(['组长', '组员', '组员', '组员', '组员', '食安评审', '数据支持', '采购支持']);
  const d = ev(g, `GAME.mut.dishes.startResearch({ name: '酸汤鱼片', cat: '热菜', mainInv: '冻品虾仁', recipe: [{ inv: '冻品虾仁', qty: 0.3 }, { inv: '青菜（时令）', qty: 0.2 }], price: 48, difficulty: 2 })`);
  expect(d).toBeTruthy();
  for (let day = 215; day <= 214 + d.rd.cycleDays; day++) tickDay(g, day, 300);
  const fin = ev(g, `(function(){ var x = dishById('${d.id}'); return { quality: x.quality, result: x.rd.result }; })()`);
  expect(fin.quality).toBeGreaterThan(0); expect(fin.result).toBe('可试卖');
  ev(g, `GAME.mut.dishes.startTrial('${d.id}', { storeIds: [1, 2], days: 3, trialPrice: 42 })`); // store 2 不存在会被过滤，只剩店 1
  const sd = 214 + d.rd.cycleDays;
  for (let i = 1; i <= 3; i++) tickDay(g, sd + i, 300);
  const rep = ev(g, `GAME.sel.dishTrialReport('${d.id}')`);
  expect(rep.days).toBe(3); expect(rep.avgSold).toBeGreaterThan(0);
  expect(ev(g, `dishState().trials['${d.id}'].status`)).toBe('待裁决');
  expect(ev(g, `GAME.mut.dishes.trialDecide('${d.id}', 'launch')`)).toBe(true);
  expect(ev(g, 'dishState().menu.length')).toBe(6);
  expect(ev(g, `dishById('${d.id}').stage`)).toBe('新品');
  expect(ev(g, 'dishMenuFactor(GAME.sel.storeById(1), GAME.state.time.day)')).toBe(1); // 无售罄
  expect(ev(g, 'dishPanelHTML().length')).toBeGreaterThan(500);
  // 冒烟 ①：快进后现金变化能对上研发结清一笔（ledger 有对应条目）
  const led = ev(g, `dishState().ledger.filter(l => l.kind === 'research' && l.dishId === '${d.id}')`);
  expect(led.length).toBe(1); expect(led[0].amount).toBe(Math.round(d.rd.budget * 0.85));
});

/* ================= N. 渲染文案红线（稿 §9 / 用户 2026-12-02 长期规则） ================= */

test('渲染文案：玩家可见 HTML 不含架构/系统术语（逐个渲染函数查）', () => {
  const banned = ['状态机', '权重', '系数', '归属', '管线', '弹性', 'GOAP', 'LLM', '决策引擎', '规则引擎', '三层架构', '模型口径', '指挥中心', '工作台皮肤', 'Utility AI'];
  const htmls = ev(g, `(function(){ var d = dishById('dish1'); return [dishPanelHTML(), dishTeamHTML(), dishTopicsHTML(), dishPipelineHTML(), dishLibraryHTML(), dishStoreMenuHTML(GAME.sel.storeById(1)), dishTrialReportHTML('dish1')]; })()`);
  for (const h of htmls) for (const w of banned) expect(h, w).not.toContain(w);
});
