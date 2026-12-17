/* twin v2.60 · 集团战略峰会：
 * 年度战略复盘（真实年度账目/门店数/口碑，读不到标暂无、
 * 筹备真扣、一年一场、纪要进企业档案）、三年滚动规划
 * （定三年目标逐年分解、每年滚动修编真扣、达成复盘）、
 * 集团牌子梳理（真实子品牌/门店归属现算、梳理真扣、
 * 分工建议与执行台账）；默认开局零变化、旧档懒补齐。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

/* 开局第 214 天（2026-12-03），现金 ¥500万。 */
function newGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'summit.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};`);
  return g;
}
/* 真实账目样本：2026 年月账营收 ¥6,000万、利润 ¥600万（12 个月），
 * 2027 年营收 ¥7,200万、利润 ¥720万；企业档案留了 2025 年末
 * 60 家、2027 年末 90 家；口碑账两家店均分 75。 */
function injectBooks(g) {
  ev(g, `finLedgerMonths = function (year) {
    var mk = function (y, revC, netC) {
      var rows = [];
      for (var m = 1; m <= 12; m++) rows.push({ ym: y + '-' + String(m).padStart(2, '0'),
        revC: revC / 12, netC: netC / 12, days: 30 });
      return rows;
    };
    if (year === 2026) return mk(2026, 6000000000, 600000000);
    if (year === 2027) return mk(2027, 7200000000, 720000000);
    return [];
  };
  GAME.state.history = { yearly: [
    { year: 2025, storesEnd: 60 }, { year: 2027, storesEnd: 90 }] };
  GAME.state.customers = { rep: {
    1: { '上班族': 80, '学生': 70 }, 2: { '上班族': 90, '家庭': 60 } } };`);
}
/* 牌子与门店样本：主牌子行无疆挂 2 家（1 家没写归属）、茶饮副牌
 * 「山茶集」挂 1 家、烘焙副牌「麦田里」没店、1 家店挂名册外牌子。 */
function injectBrands(g) {
  ev(g, `GAME.state.brands = { seq: 3, _day: 214, list: [
    { id: 'main', name: '行无疆', kind: null, stage: 'mature', storeIds: [] },
    { id: 'tea', name: '山茶集', kind: '茶饮', stage: 'replicate', storeIds: [3] },
    { id: 'bake', name: '麦田里', kind: '烘焙', stage: 'pilot', storeIds: [] }] };
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', brandId: 'main', revenue: 8000, profit: 900, health: 88 },
    { id: 2, name: '行无疆·上海1店', city: '上海', revenue: 6000, profit: 500, health: 80 },
    { id: 3, name: '山茶集·天河店', city: '广州', revenue: 3000, profit: 400, health: 85 },
    { id: 4, name: '老街粉面店', city: '深圳', brandId: 'ghost', revenue: 2000, profit: -100, health: 60 }];
  GAME.state.stores.total = 68;`);
}

test('零变化：没办过不落新键，只读/渲染/tick 不动现金；读不到标暂无不编数', () => {
  const g = newGame();
  ev(g, 'GAME.state.stores.list = []; GAME.state.stores.total = 68;');
  const ov = J(g, 'summitOverview()');
  expect(ov.started).toBe(false);
  expect(ov.reviewMaterial).toMatchObject({ year: 2026, revYuan: null,
    profitYuan: null, storesNow: 68, storesDelta: null, reputation: null, held: false });
  expect(ov.reviewMaterial.text).toContain('暂无');
  expect(ov.plan).toBeNull();
  expect(ov.brandMap.available).toBe(false);
  expect(ov.brandMap.note).toContain('暂无');
  ev(g, 'summitHTML()');
  expect(J(g, 'summitV260Tick(400)').changed).toBe(false);
  expect(ev(g, 'GAME.state.summit')).toBeUndefined();
  expect(cash(g)).toBe(5000000);
  // 没牌子没店时梳理拒绝且不收费；没规划时修编/复盘拒绝；目标全空拒绝
  for (const code of ['GAME.mut.summit.brandAudit()',
      'GAME.mut.summit.revisePlan({stores: 100})',
      'GAME.mut.summit.reviewPlanYear()',
      'GAME.mut.summit.setPlan({})',
      'GAME.mut.summit.holdReview(2027)',
      `GAME.mut.summit.completeBrandTask('x')`]) {
    expect(J(g, code).ok, code).toBe(false);
    expect(cash(g)).toBe(5000000);
    expect(ev(g, 'GAME.state.summit')).toBeUndefined();
  }
});

test('年度复盘：读真实账目/门店/口碑、筹备真扣、一年一场、纪要进企业档案', () => {
  const g = newGame();
  injectBooks(g); injectBrands(g);
  ev(g, `globalThis.__hist = [];
    histRecord = function (kind, title, detail, amount) {
      __hist.push({ kind, title, detail, amount }); return { id: 'h1' }; };`);
  const mat = J(g, 'summitReviewMaterial()');
  expect(mat).toMatchObject({ revYuan: 60000000, profitYuan: 6000000,
    storesNow: 68, storesBefore: 60, storesDelta: 8, reputation: 75 });
  expect(ev(g, 'GAME.state.summit')).toBeUndefined(); // 只读不落键
  const r = J(g, 'GAME.mut.summit.holdReview()');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(120000);
  expect(cash(g)).toBe(4880000);
  expect(r.minutes).toContain('营收 ¥60,000,000');
  expect(r.minutes).toContain('比上一年多了 8 家');
  expect(r.minutes).toContain('口碑 75 分');
  expect(r.inHistory).toBe(true);
  const hist = J(g, '__hist');
  expect(hist.length).toBe(1);
  expect(hist[0]).toMatchObject({ kind: '战略', title: '2026 年集团战略峰会复盘', amount: -120000 });
  expect(hist[0].detail).toContain('营收 ¥60,000,000');
  // 同年再开：拒绝不重复扣
  const again = J(g, 'GAME.mut.summit.holdReview(2026)');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('一年一场');
  expect(cash(g)).toBe(4880000);
  expect(J(g, '__hist').length).toBe(1);
});

test('年度复盘：账目读不到标暂无照样能开、现金不够整笔拒绝零副作用', () => {
  const g = newGame(100000);
  const no = J(g, 'GAME.mut.summit.holdReview()');
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('现金不够');
  expect(cash(g)).toBe(100000);
  expect(ev(g, 'GAME.state.summit')).toBeUndefined();
  ev(g, 'GAME.state.money.cash = 200000;');
  const r = J(g, 'GAME.mut.summit.holdReview()');
  expect(r.ok).toBe(true);
  expect(r.minutes).toContain('营收 暂无');
  expect(r.minutes).toContain('口碑 暂无');
  expect(cash(g)).toBe(80000);
});

test('三年规划：定第三年目标逐年分解、真扣、不另起第二份', () => {
  const g = newGame();
  injectBooks(g);
  const r = J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98, profitYuan: 9000000 })');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(80000);
  expect(cash(g)).toBe(4920000);
  // 家底营收 6000万/门店68/利润600万，爬到 9000万/98家/900万，末年恰达
  expect(r.plan.years.map(y => [y.year, y.revTargetYuan, y.storeTarget, y.profitTargetYuan]))
    .toEqual([[2027, 70000000, 78, 7000000],
              [2028, 80000000, 88, 8000000],
              [2029, 90000000, 98, 9000000]]);
  expect(r.text).toContain('2029 年目标');
  const again = J(g, 'GAME.mut.summit.setPlan({ stores: 120 })');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('滚动修编');
  expect(cash(g)).toBe(4920000);
  // 同年修编拒绝（一年一次）
  const early = J(g, 'GAME.mut.summit.revisePlan({ stores: 110 })');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('一年一次');
  expect(cash(g)).toBe(4920000);
});

test('三年规划：滚动修编窗口后滚、旧目标留痕真扣；到期复盘按真实账判定', () => {
  const g = newGame();
  injectBooks(g);
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  // 走到 2028 年初（第 214 天=2026-12-03，+395 天≈2028-01-02）
  ev(g, 'GAME.state.time.day = 214 + 395;');
  expect(J(g, 'summitOverview()').planDueYears).toEqual([2027]);
  expect(J(g, 'summitOverview()').canRevisePlan).toBe(true);
  // 先复盘 2027：营收实际 7200万≥7000万达成，门店年末 90≥78 达成
  const rev = J(g, 'GAME.mut.summit.reviewPlanYear(2027)');
  expect(rev.ok).toBe(true);
  expect(rev.reviews[0].verdict).toBe('达成');
  expect(rev.text).toContain('实际 ¥72,000,000');
  expect(J(g, 'GAME.mut.summit.reviewPlanYear(2027)').ok).toBe(false);
  // 滚动修编到 2029—2031 窗口（定 2031 年目标），真扣 5 万
  const before = cash(g);
  const rv = J(g, `GAME.mut.summit.revisePlan({ revYuan: 120000000, stores: 128 }, '租金涨得比预期快')`);
  expect(rv.ok).toBe(true);
  expect(rv.costYuan).toBe(50000);
  expect(cash(g)).toBe(before - 50000);
  expect(rv.plan.years.map(y => y.year)).toEqual([2027, 2028, 2029, 2030, 2031]);
  expect(rv.plan.years[0]).toMatchObject({ revTargetYuan: 70000000, verdict: '达成' }); // 过完的年份不改
  expect(rv.plan.years[4]).toMatchObject({ revTargetYuan: 120000000, storeTarget: 128 });
  expect(rv.revision.changed.some(c => c.year === 2029 && c.from.revTargetYuan === 90000000)).toBe(true);
  expect(rv.revision.reason).toBe('租金涨得比预期快');
  // 同年再修编拒绝
  expect(J(g, 'GAME.mut.summit.revisePlan({ stores: 130 })').ok).toBe(false);
  expect(cash(g)).toBe(before - 50000);
});

test('三年规划：实际账读不到不下结论；未达成判定如实', () => {
  const g = newGame();
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  ev(g, 'GAME.state.time.day = 214 + 395;'); // 2028 年初，2027 到期
  const no = J(g, 'GAME.mut.summit.reviewPlanYear(2027)');
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('暂无');
  expect(J(g, 'summitOverview()').plan.years[0].reviewedDay).toBeNull();
  // 补上 2027 账：营收只有 2000万（目标 3000万）、年末 70 家（目标 78 家），两样都没达成
  ev(g, `finLedgerMonths = function (year) {
      return year === 2027 ? [{ ym: '2027-12', revC: 2000000000, netC: 100000000, days: 30 }] : []; };
    GAME.state.history = { yearly: [{ year: 2027, storesEnd: 70 }] };`);
  const rev = J(g, 'GAME.mut.summit.reviewPlanYear()');
  expect(rev.ok).toBe(true);
  expect(rev.reviews[0].verdict).toBe('未达成');
  expect(rev.text).toContain('没达成');
});

test('牌子梳理：真实归属现算、建议指着数说话、真扣落台账、勾掉不重复', () => {
  const g = newGame();
  injectBrands(g);
  const map = J(g, 'summitBrandMap()');
  expect(map.available).toBe(true);
  const byId = Object.fromEntries(map.rows.map(r => [r.id, r]));
  expect(byId.main).toMatchObject({ name: '行无疆', storeCount: 2, unmarkedStores: 1, revYuan: 14000 });
  expect(byId.tea).toMatchObject({ name: '山茶集', kind: '茶饮', storeCount: 1 });
  expect(byId.bake).toMatchObject({ name: '麦田里', storeCount: 0 });
  expect(byId.ghost).toMatchObject({ inRoster: false, storeCount: 1 });
  expect(ev(g, 'GAME.state.summit')).toBeUndefined(); // 只读不落键
  const brandsBefore = ev(g, 'JSON.stringify(GAME.state.brands)');
  const r = J(g, 'GAME.mut.summit.brandAudit()');
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(60000);
  expect(cash(g)).toBe(4940000);
  const titles = r.tasks.map(t => t.title).join('；');
  expect(titles).toContain('认回牌子');
  expect(titles).toContain('没挂牌子');
  expect(titles).toContain('麦田里');
  expect(titles).toContain('山茶集');
  expect(r.tasks.every(t => t.status === '待办')).toBe(true);
  expect(ev(g, 'JSON.stringify(GAME.state.brands)')).toBe(brandsBefore); // 不改牌子名册
  // 90 天内再梳理拒绝不重复扣
  const again = J(g, 'GAME.mut.summit.brandAudit()');
  expect(again.ok).toBe(false);
  expect(cash(g)).toBe(4940000);
  // 勾掉一件、重复勾拒绝
  const done = J(g, `GAME.mut.summit.completeBrandTask('${r.tasks[0].id}')`);
  expect(done.ok).toBe(true);
  expect(done.task.status).toBe('已办');
  expect(J(g, `GAME.mut.summit.completeBrandTask('${r.tasks[0].id}')`).ok).toBe(false);
  expect(J(g, 'summitOverview()').openBrandTasks).toBe(r.tasks.length - 1);
});

test('牌子梳理：名册读不到按门店归属梳理并标暂无；现金不够整笔拒绝', () => {
  const g = newGame(50000);
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', revenue: 8000, profit: 900 }];
  GAME.state.brands = null;`);
  const map = J(g, 'summitBrandMap()');
  expect(map).toMatchObject({ available: true, rosterAvailable: false });
  expect(map.note).toContain('暂无');
  const no = J(g, 'GAME.mut.summit.brandAudit()');
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('现金不够');
  expect(cash(g)).toBe(50000);
  expect(ev(g, 'GAME.state.summit')).toBeUndefined();
  ev(g, 'GAME.state.money.cash = 100000;');
  const r = J(g, 'GAME.mut.summit.brandAudit()');
  expect(r.ok).toBe(true);
  expect(r.text).toContain('暂无');
  expect(cash(g)).toBe(40000);
});

test('tick 提醒幂等：复盘未开/规划到期/修编窗口/台账拖久，只提醒不扣钱', () => {
  const g = newGame();
  injectBooks(g); injectBrands(g);
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  J(g, 'GAME.mut.summit.brandAudit()');
  const before = cash(g);
  const t1 = J(g, 'summitV260Tick(214 + 395)'); // 2028 年初
  expect(t1.changed).toBe(true);
  const log = J(g, 'summitOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('2028 年的战略复盘还没开');
  expect(log).toContain('2027 年已经过完');
  expect(log).toContain('滚动修编一次');
  expect(log).toContain('拖了');
  expect(cash(g)).toBe(before);
  const logLen = J(g, 'summitOverview()').log.length;
  expect(J(g, 'summitV260Tick(214 + 395)').changed).toBe(false);
  expect(J(g, 'summitV260Tick(214 + 396)').changed).toBe(false);
  expect(J(g, 'summitOverview()').log.length).toBe(logLen);
});

test('旧档懒补齐：残缺 summit 自愈，复盘/规划/台账记录不丢、不重放纪要', () => {
  const g = newGame();
  injectBooks(g); injectBrands(g);
  ev(g, `globalThis.__hist = 0;
    histRecord = function () { __hist++; return { id: 'h' }; };
    GAME.state.summit = {
      reviews: [{ year: 2026, day: 214, minutes: '旧纪要', revYuan: 60000000 },
        { year: '乱写的' }],
      plan: { setDay: 214, years: [
        { year: 2027, revTargetYuan: 70000000, storeTarget: 78 },
        { year: 2028, revTargetYuan: 80000000, storeTarget: 88 },
        { year: 2029, revTargetYuan: 90000000, storeTarget: 98 }] },
      brandAudits: [{ day: 214, tasks: [
        { id: 'audit-1-1', title: '旧事项', status: '待办', createdDay: 214 },
        { id: '', title: '坏事项' }] }] };`);
  expect(ev(g, 'summitRestore()')).toBe(true);
  expect(ev(g, '__hist')).toBe(0); // 恢复不重放纪要进企业档案
  const ov = J(g, 'summitOverview()');
  expect(ov.reviews.length).toBe(1);
  expect(ov.reviewMaterial.held).toBe(true);
  expect(ov.plan.years.length).toBe(3);
  expect(ov.openBrandTasks).toBe(1);
  expect(J(g, 'GAME.mut.summit.holdReview(2026)').ok).toBe(false);
  expect(J(g, `GAME.mut.summit.completeBrandTask('audit-1-1')`).ok).toBe(true);
});

test('界面：三件事按钮齐全，无禁词', () => {
  const g = newGame();
  injectBooks(g); injectBrands(g);
  J(g, 'GAME.mut.summit.brandAudit()');
  const html = ev(g, 'summitHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('集团战略峰会');
  expect(html).toContain('GAME.mut.summit.holdReview()');
  expect(html).toContain('GAME.mut.summit.setPlan(');
  expect(html).toContain('GAME.mut.summit.brandAudit()');
  expect(html).toContain('GAME.mut.summit.completeBrandTask(');
  expect(html).toContain('执行台账');
  // 定规划后修编/复盘按钮在到期时出现
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  ev(g, 'GAME.state.time.day = 214 + 395;');
  const html2 = ev(g, 'summitHTML()');
  expect(html2).toContain('GAME.mut.summit.revisePlan(');
  expect(html2).toContain('GAME.mut.summit.reviewPlanYear()');
  for (const w of banned) expect(html2, '禁词：' + w).not.toContain(w);
  expect(ev(g, 'typeof GAME.mut.summit.holdReview')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.summit.setPlan')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.summit.revisePlan')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.summit.reviewPlanYear')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.summit.brandAudit')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.summit.completeBrandTask')).toBe('function');
  expect(ev(g, 'typeof summitV260Tick')).toBe('function');
  expect(ev(g, 'typeof summitRestore')).toBe('function');
});
