/* 顾客口碑与分层系统（sandbox/customer/customers.js）模块级深测 —— 不变量测试。
 * 依据：CUSTOMER-DESIGN.md（完整版 §0–§13；§12 四题已按推荐值定案、会员宽容垫 0.5 定案）、
 * customer/CUSTOMER-SPLICE.md §③ 冒烟清单。
 * 注：任务书所指 team-prep/testing/invariants-checklist.md 与 recon-checks.mjs 在盘上不存在
 * （2026-12-04 实测 sandbox 下无 team-prep 目录），故对账以 SPLICE §③ + 设计稿 §5.1/§10 为准。
 * 加载：newmods-harness 的 createGameWithNewMods()（旧九文件 + 七系统）。
 * 只新建本文件，不改任何现有测试文件。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');

/* 4 家明细店夹具：覆盖写字楼/大学城/居民区/老城四类商圈与快餐/茶饮/烘焙/早茶四种业态 */
const STORES = [
  { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '快餐', rating: 4.4, health: 80, seats: 40 },
  { id: 2, name: '行无疆·广州2店', city: '广州', zone: '大学城', kind: '茶饮', rating: 4.0, health: 80, seats: 30 },
  { id: 3, name: '行无疆·客村店', city: '广州', zone: '客村商圈', kind: '烘焙', rating: 3.8, health: 65, seats: 50 },
  { id: 4, name: '行无疆·北京路店', city: '广州', zone: '北京路', kind: '早茶', rating: 4.5, health: 90, seats: 60 },
];
const SEGS = ['office', 'student', 'family', 'tourist'];

function fresh(stores) {
  const g = createGameWithNewMods();
  ev(g, `GAME.state.stores.list = ${JSON.stringify(stores || STORES)}; GAME.state.stores.total = 68;`);
  ev(g, 'custState()');
  return g;
}
function snap(g) { return JSON.parse(ev(g, 'JSON.stringify(GAME.state.customers)')); }
function tick(g, d) { ev(g, `custDayTick(${d})`); }
function rep(g, id, seg) { return ev(g, `GAME.state.customers.rep[${id}]['${seg}']`); }

/* ================= 种子 / 客层构成（稿 §2.1 / §3.1 / §6.5） ================= */
test('就绪旗与会员种子：CUST_READY、会员 124380 人 / 储值 386 万、四层占比 42/13/38/7、宽容垫 0.5 定案值', () => {
  const g = fresh();
  expect(ev(g, 'CUST_READY')).toBe(true);
  expect(ev(g, 'CUST_MEMBER_PAD_K')).toBe(0.5);
  const st = snap(g);
  expect(st.members).toEqual({ total: 124380, stored: 3860000, bySeg: { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 } });
  expect(st.complaints).toEqual([]); // 懒种子绝不凭空造历史投诉
  expect(st.pending).toEqual([]);
});

test('客层构成：zone×kind 确定性派生，四店期望值（基准+业态修正后归一化）且占比和恒 = 1', () => {
  const g = fresh();
  const expMix = {
    1: { office: 65 / 110, student: 10 / 110, family: 20 / 110, tourist: 15 / 110 },   // 写字楼 55/10/20/15 + 快餐 office+10
    2: { office: 15 / 115, student: 70 / 115, family: 15 / 115, tourist: 15 / 115 },   // 大学城 10/60/15/15 + 茶饮 student+10 office+5
    3: { office: 30 / 110, student: 10 / 110, family: 55 / 110, tourist: 15 / 110 },   // 居民区 30/10/45/15 + 烘焙 family+10
    4: { office: 20 / 115, student: 10 / 115, family: 45 / 115, tourist: 40 / 115 },  // 老城 20/10/35/35 + 早茶 family+10 tourist+5
  };
  const st = snap(g);
  for (const id of [1, 2, 3, 4]) {
    let sum = 0;
    for (const s of SEGS) { expect(st.mix[id][s], `${id}.${s}`).toBeCloseTo(expMix[id][s], 9); sum += st.mix[id][s]; }
    expect(sum).toBeCloseTo(1, 9);
  }
});

test('客层构成确定性：两个全新游戏同夹具 mix/rep 逐字一致；同店重复现算同值', () => {
  const a = fresh(), b = fresh();
  expect(ev(a, 'JSON.stringify(GAME.state.customers.mix)')).toBe(ev(b, 'JSON.stringify(GAME.state.customers.mix)'));
  expect(ev(a, 'JSON.stringify(GAME.state.customers.rep)')).toBe(ev(b, 'JSON.stringify(GAME.state.customers.rep)'));
  expect(ev(a, 'JSON.stringify(custMixOf(GAME.state.stores.list[0]))')).toBe(ev(a, 'JSON.stringify(custMixOf(GAME.state.stores.list[0]))'));
});

test('聚合店全市平均构成常量：32/18/32/18，合计 1（稿 §2.1）', () => {
  const g = fresh();
  const m = ev(g, 'CUST_CITY_AVG_MIX');
  expect(m).toEqual({ office: 0.32, student: 0.18, family: 0.32, tourist: 0.18 });
  expect(m.office + m.student + m.family + m.tourist).toBeCloseTo(1, 12);
});

/* ================= 口碑初值（稿 §4.1） ================= */
test('初值公式：rep = clamp(round((rating−3)×45)+fit, 30, 92)，四店逐层精确', () => {
  const g = fresh();
  const st = snap(g);
  expect(st.rep[1]).toEqual({ office: 69, student: 63, family: 63, tourist: 63 }); // base63 + 快餐 office fit+6
  expect(st.rep[2]).toEqual({ office: 45, student: 53, family: 45, tourist: 45 }); // base45 + 茶饮 student fit+8
  expect(st.rep[3]).toEqual({ office: 36, student: 36, family: 34, tourist: 36 }); // base36 + 烘焙 family+4 + 低健康(65<70) family−6
  expect(st.rep[4]).toEqual({ office: 68, student: 68, family: 73, tourist: 68 }); // base68(67.5→68) + 早茶 family+5
});

test('初值与 rating 排序一致：同商圈同业态下 rating 越高加权初值严格越高', () => {
  const g = fresh();
  const ws = [3.6, 3.9, 4.2, 4.5].map(r => ev(g, `(function(){ var s = { id: 99, zone: '珠江新城', kind: '快餐', rating: ${r}, health: 80 };
    var mix = custMixOf(s), rep = custInitRepOf(s), w = 0; for (var k in mix) w += mix[k] * rep[k]; return w; })()`));
  for (let i = 1; i < ws.length; i++) expect(ws[i]).toBeGreaterThan(ws[i - 1]);
});

/* ================= 每日演化（稿 §4.2） ================= */
test('涨慢 k=0.03：rep 30 向目标 56.25（health 80）一日靠拢 30.7875', () => {
  const g = fresh();
  ev(g, `GAME.state.customers.rep[1] = { office: 30, student: 30, family: 30, tourist: 30 }`);
  tick(g, 215);
  for (const s of SEGS) expect(rep(g, 1, s)).toBeCloseTo(30 + (56.25 - 30) * 0.03, 3);
});

test('跌快 k=0.10：rep 90 向目标 56.25 一日靠拢 86.625（涨跌不对称）', () => {
  const g = fresh();
  ev(g, `GAME.state.customers.rep[1] = { office: 90, student: 90, family: 90, tourist: 90 }`);
  tick(g, 215);
  for (const s of SEGS) expect(rep(g, 1, s)).toBeCloseTo(90 + (56.25 - 90) * 0.10, 3);
});

test('pending 时滞摊开：家庭层 −9（宽容垫后 −7.29）按 3 天均摊，pending 逐日递减直至清空', () => {
  const g = fresh();
  ev(g, `custAddImpulse(1, 'family', -9, null, null)`);
  let p = snap(g).pending.filter(x => x.seg === 'family');
  expect(p).toHaveLength(1);
  expect(p[0].delta).toBeCloseTo(-7.29, 2);
  expect(p[0].left).toBe(3);
  tick(g, 215);
  p = snap(g).pending.filter(x => x.seg === 'family');
  expect(p).toHaveLength(1); expect(p[0].delta).toBeCloseTo(-4.86, 2); expect(p[0].left).toBe(2);
  tick(g, 216);
  p = snap(g).pending.filter(x => x.seg === 'family');
  expect(p).toHaveLength(1); expect(p[0].delta).toBeCloseTo(-2.43, 2); expect(p[0].left).toBe(1);
  tick(g, 217);
  expect(snap(g).pending.filter(x => x.seg === 'family')).toHaveLength(0);
});

test('学生层时滞 1 天：冲击次日全额入账（与无冲击对照店差 ≈ 垫后值）', () => {
  const a = fresh(), b = fresh();
  ev(a, `custAddImpulse(1, 'student', -3, null, null)`); // 垫后 −3×(1−0.13×0.5) ≈ −2.80
  tick(a, 215); tick(b, 215);
  expect(snap(a).pending).toHaveLength(0);
  const diff = rep(a, 1, 'student') - rep(b, 1, 'student');
  expect(diff).toBeLessThan(-2.4);
  expect(diff).toBeGreaterThan(-3.0);
});

test('单日单层冲击钳制 −8…+5：−100 与 +100 入账后与对照差分别落在钳制带内', () => {
  const a = fresh(), b = fresh();
  ev(a, `custAddImpulse(1, 'student', -100, 1, null); custAddImpulse(1, 'tourist', 100, 1, null);`);
  tick(a, 215); tick(b, 215);
  const dn = rep(a, 1, 'student') - rep(b, 1, 'student');
  const up = rep(a, 1, 'tourist') - rep(b, 1, 'tourist');
  expect(dn).toBeGreaterThan(-8.6); expect(dn).toBeLessThan(-6.5);
  expect(up).toBeGreaterThan(3.8); expect(up).toBeLessThan(5.3);
});

/* ================= 影响矩阵（稿 §4.4） ================= */
test('影响矩阵全表与设计稿 §4.4 逐格一致', () => {
  const g = fresh();
  expect(ev(g, 'CUST_IMPACT')).toEqual({
    slowCook: { office: -4, student: -1, family: -1, tourist: -2 },
    queue: { office: -3, student: -2, family: -1, tourist: -4 },
    hygiene: { office: -2, student: -2, family: -6, tourist: -4 },
    badReview: { office: -2, student: -3, family: -2, tourist: -2 },
    replied: { office: 1, student: 1, family: 2, tourist: 1 },
    priceUp: { office: -2, student: -5, family: -3, tourist: 0 },
    priceDown: { office: 1, student: 4, family: 2, tourist: 1 },
    hitDish: { office: 1, student: 4, family: 2, tourist: 4 },
    reno: { office: 1, student: 2, family: 4, tourist: 3 },
    reopen: { office: -1, student: 0, family: 3, tourist: 1 },
  });
});

test('矩阵抽查入队值：出餐慢上班族 −4、卫生家庭 −6、涨价学生 −5、新菜学生/游客 +4（负向经宽容垫、正向不打折）', () => {
  const g = fresh();
  const grab = (expr) => ev(g, expr);
  grab(`custAddImpulse(1, null, null, null, 'slowCook')`);
  grab(`custAddImpulse(1, null, null, null, 'hygiene')`);
  grab(`custAddImpulse(1, null, null, null, 'priceUp')`);
  grab(`custAddImpulse(1, null, null, null, 'hitDish')`);
  const p = snap(g).pending;
  const find = (kind, seg) => p.find(x => x.kind === kind && x.seg === seg);
  expect(find('slowCook', 'office').delta).toBeCloseTo(-4 * 0.79, 2);   // −4 ×(1−0.42×0.5)
  expect(find('hygiene', 'family').delta).toBeCloseTo(-4.86, 2);        // −6 ×(1−0.38×0.5) ≈ −4.9（稿 §6.5 算例）
  expect(find('priceUp', 'student').delta).toBeCloseTo(-5 * 0.935, 2);  // −5 ×(1−0.13×0.5)
  expect(find('hitDish', 'student').delta).toBe(4);
  expect(find('hitDish', 'tourist').delta).toBe(4);
});

/* ================= 会员宽容垫（稿 §6.5，已定案 0.5） ================= */
test('宽容垫算例逐层：−6 在四层分别实扣 −4.74 / −5.61 / −4.86 / −5.79；正向 +6 四层均不打折', () => {
  const g = fresh();
  for (const s of SEGS) ev(g, `custAddImpulse(1, '${s}', -6, null, null); custAddImpulse(2, '${s}', 6, null, null);`);
  const p = snap(g).pending;
  const neg = s => p.find(x => x.storeId === 1 && x.seg === s).delta;
  const pos = s => p.find(x => x.storeId === 2 && x.seg === s).delta;
  expect(neg('office')).toBeCloseTo(-6 * (1 - 0.42 * 0.5), 2);
  expect(neg('student')).toBeCloseTo(-6 * (1 - 0.13 * 0.5), 2);
  expect(neg('family')).toBeCloseTo(-4.86, 2);
  expect(neg('tourist')).toBeCloseTo(-6 * (1 - 0.07 * 0.5), 2);
  for (const s of SEGS) expect(pos(s)).toBe(6);
});

/* ================= 因果出口 repFactor（稿 §5.1 / §10 契约） ================= */
test('repFactor 纯函数（未种子）：50 次调用同值、不触发懒种子、状态保持 null', () => {
  const g = createGameWithNewMods();
  ev(g, `GAME.state.stores.list = ${JSON.stringify(STORES)}; GAME.state.stores.total = 68;`);
  expect(ev(g, 'GAME.state.customers == null')).toBe(true);
  const vals = ev(g, `(function(){ var s = GAME.state.stores.list[0], out = []; for (var i = 0; i < 50; i++) out.push(custRepFactor(s)); return out; })()`);
  expect(new Set(vals).size).toBe(1);
  expect(ev(g, 'GAME.state.customers == null')).toBe(true);
  // 店 1 加权初值 63 + 0.5909×6 ≈ 66.55 → 0.72 + 66.55×0.0043 ≈ 1.0061
  expect(vals[0]).toBeCloseTo(0.72 + (63 + (65 / 110) * 6) * 0.0043, 3);
});

test('repFactor 纯函数（已种子）：多次调用状态逐字不变；GAME.sel.repFactor 与 CUST.repFactor 同值', () => {
  const g = fresh();
  const before = ev(g, 'JSON.stringify(GAME.state.customers)');
  const v1 = ev(g, 'custRepFactor(GAME.state.stores.list[0])');
  ev(g, `(function(){ var s = GAME.state.stores.list[0]; for (var i = 0; i < 20; i++) { custRepFactor(s); custWeightedRep(s); custBrandRep('family'); } })()`);
  expect(ev(g, 'JSON.stringify(GAME.state.customers)')).toBe(before);
  expect(ev(g, 'GAME.sel.repFactor(GAME.state.stores.list[0])')).toBe(v1);
  expect(ev(g, 'typeof GAME.mut.customers.addImpulse')).toBe('function');
  expect(ev(g, 'GAME.sel.brandRep')).toBeTypeOf('function');
});

test('repFactor 公式与值域：rep 全层同值 r 时 factor = clamp(0.72 + r×0.0043, 0.78, 1.15)', () => {
  const g = fresh();
  for (const r of [25, 50, 63, 80, 95]) {
    ev(g, `GAME.state.customers.rep[1] = { office: ${r}, student: ${r}, family: ${r}, tourist: ${r} }`);
    const f = ev(g, 'custRepFactor(GAME.state.stores.list[0])');
    expect(f).toBeCloseTo(Math.max(0.78, Math.min(1.15, 0.72 + r * 0.0043)), 9);
    expect(f).toBeGreaterThanOrEqual(0.78);
    expect(f).toBeLessThanOrEqual(1.15);
  }
  // 开局中位口径：rep 63 → ≈0.99（稿 §5.1）
  ev(g, `GAME.state.customers.rep[1] = { office: 63, student: 63, family: 63, tourist: 63 }`);
  expect(ev(g, 'custRepFactor(GAME.state.stores.list[0])')).toBeCloseTo(0.9909, 3);
});

/* ================= 品牌口碑只派生不落库（稿 §4.3） ================= */
test('brandRep 只派生：状态无 brandRep 字段；改一店口碑后品牌值随之现算变化', () => {
  const g = fresh();
  expect(Object.keys(snap(g))).not.toContain('brandRep');
  expect(CUST_SRC).not.toMatch(/st\.brandRep\s*=/);
  expect(CUST_SRC).not.toMatch(/state\.customers\s*=\s*\{[^}]*brandRep/);
  const b0 = ev(g, `custBrandRep('family')`);
  ev(g, `GAME.state.customers.rep[1].family += 20`);
  const b1 = ev(g, `custBrandRep('family')`);
  expect(b1).toBeGreaterThan(b0);
});

test('v2.8 新店开业当天即补种口碑：completePlan 开业当日 rep 条目已存在，值与次日界补种口径一致', () => {
  const g = fresh();
  ev(g, 'GAME_CASH = 2000000');
  ev(g, `const p = createPlan('广州', 1); globalThis.__p = p;`);
  ev(g, 'approvePlanStage(__p)');
  ev(g, 'advancePlan(__p, 100)');
  ev(g, 'approvePlanStage(__p)');
  ev(g, 'advancePlan(__p, 100)');
  expect(ev(g, '__p.status')).toBe('done');
  const newId = ev(g, `BIZ.storesX.filter(s => s.id >= 1000)[0].id`);
  // 开业当天、未推进任何一日：rep 条目已存在（旧行为：缺条目，直至次日界才补种）
  const repNow = snap(g).rep[newId];
  expect(repNow).toBeTruthy();
  for (const s of SEGS) { expect(typeof repNow[s]).toBe('number'); expect(repNow[s]).toBeGreaterThanOrEqual(30); expect(repNow[s]).toBeLessThanOrEqual(92); }
  expect(snap(g).mix[newId]).toBeTruthy();
  // 对照世界：同夹具、同店（id/商圈/业态/rating/health/seats 与开业新店一致：
  // 计划 id 1、1 家店 → id 1020、海珠客村、茶饮、rating 4.3、health 88、seats 40），
  // 不走开业路径，只算次日界补种口径 = 品牌口碑 ×0.9（钳 30–92）
  const g2 = fresh();
  ev(g2, `GAME.state.stores.list.push({ id: ${newId}, name: '行无疆·海珠客村店', city: '广州', zone: '海珠客村', kind: '茶饮', rating: 4.3, health: 88, seats: 40 }); GAME.state.stores.total = 69;`);
  expect(ev(g2, `GAME.state.customers.rep[${newId}]`)).toBeUndefined(); // 对照：未补种前缺条目
  const seeded = {};
  for (const s of SEGS) seeded[s] = ev(g2, `Math.max(30, Math.min(92, Math.round(custBrandRep('${s}') * 0.9)))`);
  expect(repNow).toEqual(seeded);
  // 次日界不再重复补种：推进一日后，新店 rep 只按目标值漂移一日（health 88 → 目标 58.25，涨慢 k=0.03）
  tick(g, 215);
  const after = snap(g).rep[newId];
  for (const s of SEGS) expect(after[s]).toBeCloseTo(seeded[s] + (58.25 - seeded[s]) * 0.03, 3);
});

test('新店继承品牌口碑 ×0.9：日推进补种子时按当时品牌各层口碑 ×0.9（钳 30–92）', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list.push({ id: 5, name: '行无疆·新店', city: '广州', zone: '珠江新城', kind: '快餐', rating: 4.2, health: 80, seats: 40 }); GAME.state.stores.total = 69;`);
  const seeded = {};
  for (const s of SEGS) seeded[s] = ev(g, `Math.max(30, Math.min(92, Math.round(custBrandRep('${s}') * 0.9)))`);
  tick(g, 215);
  // 种子值 = 品牌×0.9；同一步内还会按目标值（health 80 → 56.25）涨慢 k=0.03 漂移一日
  const after = snap(g).rep[5];
  for (const s of SEGS) expect(after[s]).toBeCloseTo(seeded[s] + (56.25 - seeded[s]) * 0.03, 3);
  expect(snap(g).mix[5]).toBeTruthy();
});

/* ================= 投诉闭环（稿 §5.3 / §6.4） ================= */
test('致歉补券：真走 GAME.mut.money 扣款 ¥20、标记 handled+coupon、pending 多一条该层 +2 回补（时滞 3）', () => {
  const g = fresh();
  const c = ev(g, `custAddComplaint(1, 'family', '卫生投诉')`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const pend0 = snap(g).pending.length;
  expect(ev(g, `custHandleComplaint('${c.id}', 'coupon')`)).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 20);
  const st = snap(g);
  const saved = st.complaints.find(x => x.id === c.id);
  expect(saved.handled).toBe(true);
  expect(saved.coupon).toBe(20);
  expect(st.pending.length).toBe(pend0 + 1);
  const back = st.pending[st.pending.length - 1];
  expect(back).toMatchObject({ storeId: 1, seg: 'family', delta: 2, left: 3, kind: 'replied' });
  expect(ev(g, `custHandleComplaint('${c.id}', 'coupon')`)).toBe(false); // 重复处理拒
  expect(ev(g, `custHandleComplaint('C9999', 'coupon')`)).toBe(false);   // 不存在 id 拒
});

test('回复（免费）：只止跌标记、不扣款、不产生回补冲击（稿 §6.4 回复止跌 / 补券回补）', () => {
  const g = fresh();
  const c = ev(g, `custAddComplaint(1, 'student', '差评')`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const pend0 = snap(g).pending.length;
  expect(ev(g, `custHandleComplaint('${c.id}', 'reply')`)).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(snap(g).pending.length).toBe(pend0);
  expect(snap(g).complaints.find(x => x.id === c.id).handled).toBe(true);
});

test('补券金额钳制 ¥15–30：传 100 只扣 30、传 1 只扣 15', () => {
  const g = fresh();
  const c1 = ev(g, `custAddComplaint(1, 'office', '差评')`);
  const c2 = ev(g, `custAddComplaint(1, 'office', '差评')`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, `custHandleComplaint('${c1.id}', 'coupon', 100)`);
  ev(g, `custHandleComplaint('${c2.id}', 'coupon', 1)`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 45);
});

test('补券扣款失败（现金不足）：不标记已处理、不记 coupon、不回补，现金不动（账实一致）', () => {
  const g = fresh();
  const c = ev(g, `custAddComplaint(1, 'family', '卫生投诉')`);
  ev(g, 'GAME.state.money.cash = 10');
  const pend0 = snap(g).pending.length;
  expect(ev(g, `custHandleComplaint('${c.id}', 'coupon')`)).toBe(false);
  const saved = snap(g).complaints.find(x => x.id === c.id);
  expect(saved.handled).toBe(false);
  expect(saved.coupon).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(10);
  expect(snap(g).pending.length).toBe(pend0);
});

test('投诉超 48h 未处理：第 3 天自动升级——escalated、追加该层 −1（垫后 −0.81）、生成客服待办；已处理的永不升级', () => {
  const g = fresh();
  ev(g, 'GAME.state.cross.task = []');
  const c1 = ev(g, `custAddComplaint(1, 'family', '卫生投诉')`);   // day 214
  const c2 = ev(g, `custAddComplaint(2, 'office', '差评')`);
  ev(g, `custHandleComplaint('${c2.id}', 'reply')`);
  tick(g, 215); tick(g, 216);
  let st = snap(g);
  expect(st.complaints.find(x => x.id === c1.id).escalated).toBeFalsy(); // 未满 48h 不升级
  expect(ev(g, 'GAME.state.cross.task.length')).toBe(0);
  tick(g, 217); // 结算第 216 天：216−214 = 2 天 → 升级
  st = snap(g);
  expect(st.complaints.find(x => x.id === c1.id).escalated).toBe(true);
  expect(st.complaints.find(x => x.id === c2.id).escalated).toBeFalsy();
  const tasks = ev(g, 'GAME.state.cross.task');
  expect(tasks).toHaveLength(1);
  expect(tasks[0].dept).toBe('客户服务中心');
  expect(tasks[0].name).toContain('行无疆·广州1店');
  const esc = st.pending.find(x => x.kind === 'badReview' && x.seg === 'family');
  // 追加 −1 经宽容垫 = −0.81，家庭时滞 3 天：升级同一步已摊掉 1/3，余 −0.54、left 2
  expect(esc.delta).toBeCloseTo(-0.54, 2);
  expect(esc.left).toBe(2);
});

/* ================= 配送差评旁路（稿 §5.3，三本账不串） ================= */
test('配送差评只记投诉侧通道：复购率 / 门店 health / rating 三本账深比较不变；≤2 星记投诉+该层 −2 垫后冲击；不重复记', () => {
  const g = fresh();
  ev(g, `GAME.state.delivery = { orders: [], riders: [], ledger: [
    { id: 'D1', state: 'signed', rating: 1, storeId: 1, day: 214 },
    { id: 'D2', state: 'signed', rating: 5, storeId: 1, day: 214 },
    { id: 'D3', state: 'signed', rating: 2, storeId: 2, day: 214 },
    { id: 'D4', state: 'delivering', rating: 1, storeId: 1, day: 214 }
  ], stats: { todayDeliv: 3, todayOnTime: 2, todayTimeout: 1, todayAnomaly: 0, todayProfit: 55, repurchase: 37.5 } }`);
  const before = ev(g, `JSON.stringify({ stats: GAME.state.delivery.stats, health: GAME.state.stores.list.map(s => s.health), rating: GAME.state.stores.list.map(s => s.rating) })`);
  tick(g, 215);
  const after = ev(g, `JSON.stringify({ stats: GAME.state.delivery.stats, health: GAME.state.stores.list.map(s => s.health), rating: GAME.state.stores.list.map(s => s.rating) })`);
  expect(after).toBe(before); // 三本账逐字不变
  const st = snap(g);
  const dc = st.complaints.filter(x => x.kind === '配送差评');
  expect(dc).toHaveLength(2); // D1、D3（D2 高分、D4 未签收不记）
  expect(dc.map(x => x.ref).sort()).toEqual(['D1', 'D3']);
  // 第 214 天为周四、工作日午间默认归上班族层（游客不归层）
  expect(dc.every(x => x.seg === 'office')).toBe(true);
  const imp = st.pending.find(x => x.kind === 'delivBad' && x.storeId === 1);
  // −2 经宽容垫 = −1.58，上班族时滞 2 天：汇入同一步已摊掉一半，余 −0.79、left 1
  expect(imp.delta).toBeCloseTo(-0.79, 2);
  expect(imp.left).toBe(1);
  tick(g, 216); // 水位去重：不重复记
  expect(snap(g).complaints.filter(x => x.kind === '配送差评')).toHaveLength(2);
});

/* ================= 存档往返（稿 §10） ================= */
test('customers 域序列化→恢复后状态等价：rep/mix/pending/complaints/members 逐字一致、repFactor 不变', () => {
  const g = fresh();
  ev(g, `custAddImpulse(1, 'family', -6, null, 'hygiene'); custAddComplaint(2, 'student', '差评');`);
  const raw = ev(g, 'JSON.stringify(GAME.state.customers)');
  const factors = STORES.map(s => ev(g, `custRepFactor(GAME.state.stores.list[${s.id - 1}])`));
  const g2 = createGameWithNewMods();
  ev(g2, `GAME.state.stores.list = ${JSON.stringify(STORES)}; GAME.state.stores.total = 68;`);
  ev(g2, `GAME.state.customers = JSON.parse(${JSON.stringify(raw)})`);
  expect(ev(g2, 'JSON.stringify(GAME.state.customers)')).toBe(raw);
  STORES.forEach((s, i) => expect(ev(g2, `custRepFactor(GAME.state.stores.list[${i}])`)).toBe(factors[i]));
});

test('老存档无 customers 域：懒种子新建、投诉为空不造历史（稿 §10）', () => {
  const g = createGameWithNewMods();
  ev(g, `GAME.state.stores.list = ${JSON.stringify(STORES)};`);
  expect(ev(g, 'GAME.state.customers == null')).toBe(true);
  ev(g, 'custState()');
  expect(snap(g).complaints).toEqual([]);
  expect(Object.keys(snap(g).rep)).toHaveLength(4);
});

test('存档格式不变：save.js 中 TWIN_SAVE_FORMAT 仍为 1', () => {
  const src = fs.readFileSync(path.join(SB, 'save.js'), 'utf8');
  expect(src).toMatch(/var TWIN_SAVE_FORMAT = 1;/);
});

/* ================= SPLICE §③ 冒烟（沙箱版）+ 二期守卫 + 文案红线 ================= */
test('SPLICE 冒烟：mix 合计 1、repFactor 开局约 0.99–1.01、加冲击次日学生层下降、矩阵 HTML 可渲染', () => {
  const g = fresh();
  const sum = ev(g, `Object.values(custState().mix[1]).reduce((a, b) => a + b, 0)`);
  expect(sum).toBeCloseTo(1, 9);
  const f = ev(g, 'custRepFactor(GAME.state.stores.list[0])');
  expect(f).toBeGreaterThan(0.99); expect(f).toBeLessThan(1.02);
  const r0 = rep(g, 1, 'student');
  ev(g, `GAME.mut.customers.addImpulse(1, 'student', -3, 1, 'badReview')`);
  tick(g, 215);
  expect(rep(g, 1, 'student')).toBeLessThan(r0);
  const html = ev(g, 'custMatrixHTML()');
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('上班族');
  expect(ev(g, 'custComplaintsHTML()')).toContain('暂无投诉记录');
});

test('二期守卫：一期不实现定向营销与分时段曲线（applyCampaign=false、segCurve=null）', () => {
  const g = fresh();
  expect(ev(g, 'custApplyCampaign()')).toBe(false);
  expect(ev(g, 'custSegCurve()')).toBeNull();
  expect(ev(g, 'GAME.mut.customers.applyCampaign()')).toBe(false);
});

test('文案红线：矩阵/投诉渲染输出不含实现口径术语', () => {
  const g = fresh();
  ev(g, `custAddComplaint(1, 'family', '卫生投诉')`);
  const html = ev(g, 'custMatrixHTML() + custComplaintsHTML()');
  for (const w of ['系数', '权重', '目标值', 'pending', '时滞', 'GOAP', '状态机', '决策引擎', '规则引擎', 'Utility']) {
    expect(html, w).not.toContain(w);
  }
});

/* ================= fast-check 属性 ================= */
test('fc 属性：任意 zone×kind 组合 mix 各层 ∈[0,1] 且合计 = 1', () => {
  const g = fresh();
  fc.assert(fc.property(
    fc.constantFrom('珠江新城', '大学城', '客村商圈', '北京路', '火车站', '江南西', '天河城', '未知商圈', ''),
    fc.constantFrom('快餐', '茶饮', '烘焙', '烧烤酒馆', '早茶茶楼', '正餐', ''),
    (zone, kind) => {
      const mix = ev(g, `custMixOf({ zone: ${JSON.stringify(zone)}, kind: ${JSON.stringify(kind)} })`);
      let sum = 0;
      for (const s of SEGS) { expect(mix[s]).toBeGreaterThanOrEqual(0); expect(mix[s]).toBeLessThanOrEqual(1); sum += mix[s]; }
      expect(sum).toBeCloseTo(1, 9);
    }
  ), { numRuns: 60 });
});

test('fc 属性：任意 rep 赋值下 repFactor 恒等于公式值且落在 [0.78, 1.15]', () => {
  const g = fresh();
  fc.assert(fc.property(
    fc.record({ office: fc.integer({ min: 25, max: 95 }), student: fc.integer({ min: 25, max: 95 }), family: fc.integer({ min: 25, max: 95 }), tourist: fc.integer({ min: 25, max: 95 }) }),
    (r) => {
      ev(g, `GAME.state.customers.rep[1] = ${JSON.stringify(r)}`);
      const mix = snap(g).mix[1];
      const w = SEGS.reduce((n, s) => n + mix[s] * r[s], 0);
      const f = ev(g, 'custRepFactor(GAME.state.stores.list[0])');
      expect(f).toBeCloseTo(Math.max(0.78, Math.min(1.15, 0.72 + w * 0.0043)), 9);
      expect(f).toBeGreaterThanOrEqual(0.78);
      expect(f).toBeLessThanOrEqual(1.15);
    }
  ), { numRuns: 40 });
});

test('fc 属性：随机冲击+推进序列下 rep 恒 ∈[25,95]、pending 有限、构成不变', () => {
  fc.assert(fc.property(
    fc.array(fc.record({
      store: fc.integer({ min: 1, max: 4 }),
      seg: fc.constantFrom(...SEGS),
      delta: fc.integer({ min: -30, max: 30 }),
      lag: fc.integer({ min: 1, max: 4 }),
      ticks: fc.integer({ min: 0, max: 3 }),
    }), { minLength: 1, maxLength: 40 }),
    (ops) => {
      const g = fresh();
      let day = 214;
      for (const op of ops) {
        ev(g, `custAddImpulse(${op.store}, '${op.seg}', ${op.delta}, ${op.lag}, null)`);
        for (let i = 0; i < op.ticks; i++) { day++; tick(g, day); }
        const st = snap(g);
        for (const id of Object.keys(st.rep)) for (const s of SEGS) {
          expect(st.rep[id][s]).toBeGreaterThanOrEqual(25);
          expect(st.rep[id][s]).toBeLessThanOrEqual(95);
          expect(Number.isFinite(st.rep[id][s])).toBe(true);
        }
        for (const p of st.pending) expect(Number.isFinite(p.delta)).toBe(true);
      }
    }
  ), { numRuns: 25 });
});

test('fc 属性：宽容垫——任意负冲击入队值 = 原值×(1−该层占比×0.5) 且绝对值不增；正冲击原值入队', () => {
  const g = fresh();
  const share = { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 };
  fc.assert(fc.property(
    fc.constantFrom(...SEGS),
    fc.integer({ min: -50, max: 50 }),
    (seg, delta) => {
      ev(g, 'GAME.state.customers.pending = []');
      ev(g, `custAddImpulse(1, '${seg}', ${delta}, null, null)`);
      const p = snap(g).pending;
      if (delta === 0) { expect(p).toHaveLength(0); return; }
      expect(p).toHaveLength(1);
      const expected = delta < 0 ? delta * (1 - share[seg] * 0.5) : delta;
      expect(Math.abs(p[0].delta - expected)).toBeLessThanOrEqual(0.011); // 入队值按 2 位小数舍入
      if (delta < 0) expect(Math.abs(p[0].delta)).toBeLessThanOrEqual(Math.abs(delta) + 1e-9);
    }
  ), { numRuns: 60 });
});
