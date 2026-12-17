/* twin v2.77 全面深查 B（边界损坏数据 + 存档兼容 + 因果双计）回归。
 * 确认 bug 先红：招聘残缺旧档抛错/软锁、候选人天价数值、满意度越界、
 * 品牌定位原型键、海外归档对账不闭合、读档串档。干净面一并锁住防回退。
 * 加载方式同 v276-recruit / v276-gameplay / v276-legacy。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createEmp3World } from './sim2-shadow.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const dropServer = `(() => { const l = GAME.state.sim2.emp3.staff[1];
  l.splice(l.findIndex(e => e.role === 'server'), 1); })()`;

test('招聘残缺：缺口条目为 null 时总览不抛错、缺口数是有限数', () => {
  const g = createEmp3World(42);
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1] =
    { seededTarget: 10, vacancies: [null], posting: null, log: [], hireSeq: 0 }`);
  const ov = J(g, 'emp3RecruitOverview(1)');
  expect(Number.isFinite(ov.gap)).toBe(true);
  expect(Number.isFinite(ov.feeYuan)).toBe(true);
});

test('招聘残缺：发布记录缺候选人名单时总览/录用不抛错', () => {
  const g = createEmp3World(42);
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1] =
    { seededTarget: 10, vacancies: [{ role: 'chef', sinceDay: 214 }],
      posting: { id: 'p', status: 'waiting', arriveDay: 214 }, log: [], hireSeq: 0 }`);
  expect(() => ev(g, 'emp3RecruitOverview(1)')).not.toThrow();
  expect(() => ev(g, `emp3RecruitHire(1, 'x')`)).not.toThrow();
});

test('招聘残缺：发布状态对不上/到店日无效不软锁（能重发或被清掉）', () => {
  const g = createEmp3World(42);
  ev(g, dropServer);
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1] =
    { seededTarget: 10, vacancies: [{ role: 'server', sinceDay: 214 }],
      posting: { id: 'p', status: 'bogus', arriveDay: 'x', candidates: [] },
      log: [], hireSeq: 0 }`);
  const pub = J(g, 'emp3RecruitPublish(1)');
  const ov = J(g, 'emp3RecruitOverview(1)');
  /* 不许出现「已到店先定人」与「还没到店」互相矛盾、永远发不了的局面 */
  expect(pub.ok || ov.posting === null).toBe(true);
});

test('招聘残缺：缺口岗位不是店员岗位时费用是有限数、不招出第二个店长', () => {
  for (const role of ['manager', '__proto__', 'bogus']) {
    const g = createEmp3World(42);
    ev(g, dropServer);
    ev(g, `GAME.state.sim2.emp3.recruit.stores[1] =
      { seededTarget: 10, vacancies: [{ role: '${role}', sinceDay: 214 }],
        posting: null, log: [], hireSeq: 0 }`);
    const ov = J(g, 'emp3RecruitOverview(1)');
    expect(Number.isFinite(ov.feeYuan)).toBe(true);
    expect(Number.isFinite(ov.waitDays)).toBe(true);
    const pub = J(g, 'emp3RecruitPublish(1)');
    if (pub.ok) {
      ev(g, 'GAME.state.time.day += 3; SIM.day += 3;');
      const ov2 = J(g, 'emp3RecruitOverview(1)');
      const cand = ov2.posting && ov2.posting.candidates[0];
      if (cand) ev(g, `emp3RecruitHire(1, '${cand.id}')`);
    }
    expect(ev(g, `GAME.state.sim2.emp3.staff[1].filter(e => e.role === 'manager').length`)).toBe(1);
  }
});

test('招聘残缺：候选人手艺/月薪/培训费被改坏时不以天价数值入职', () => {
  const g = createEmp3World(42);
  ev(g, dropServer);
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1] =
    { seededTarget: 10, vacancies: [{ role: 'server', sinceDay: 214 }],
      posting: { id: 'p', status: 'arrived', arriveDay: 214, candidates: [
        { id: 'c1', storeId: 1, vacIx: 0, role: 'server', roleName: '服务员',
          name: '改坏的', skill: 99999, expYears: 99, salaryYuan: -999999,
          trainFeeYuan: 1 }] }, log: [], hireSeq: 0 }`);
  const r = J(g, `emp3RecruitHire(1, 'c1')`);
  if (r.ok) {
    expect(r.emp.skill).toBeLessThanOrEqual(100);
    expect(r.emp.salaryYuan).toBeGreaterThanOrEqual(0);
    expect(r.trainFeeYuan).toBeGreaterThan(1);
  }
});

test('店员残缺：名单里有空条目时补齐不抛错', () => {
  const g = createEmp3World(42);
  ev(g, 'GAME.state.sim2.emp3.staff[1][0] = null');
  expect(() => ev(g, 'emp3EnsureStore(GAME.state.stores.list[0])')).not.toThrow();
});

test('满意度越界：9999 / -999 读档补齐后收回 5–98，平均分不念天价', () => {
  const g = createEmp3World(42);
  ev(g, `GAME.state.sim2.emp3.staff[1].forEach(e => { e.satisfaction = 9999; });
    emp3EnsureStore(GAME.state.stores.list[0]);`);
  let v = J(g, 'staffServiceView(GAME.state.stores.list[0])');
  expect(v.avg).toBeLessThanOrEqual(98);
  expect(v.factor).toBeLessThanOrEqual(1.03);
  ev(g, `GAME.state.sim2.emp3.staff[1].forEach(e => { e.satisfaction = -999; });
    emp3EnsureStore(GAME.state.stores.list[0]);`);
  v = J(g, 'staffServiceView(GAME.state.stores.list[0])');
  expect(v.avg).toBeGreaterThanOrEqual(5);
  expect(v.factor).toBeGreaterThanOrEqual(0.955);
});

test('出餐容量残缺：厨师在手单数为负时不能超接单', () => {
  const g = createEmp3World(42);
  ev(g, `GAME.state.sim2.emp3.staff[1].forEach(e => {
    if (e.role === 'chef') { e.activeOrders = -100; e.state = 'idle'; e.fatigue = 10; } });`);
  const n = ev(g, `(() => { let k = 0;
    for (let i = 0; i < 20; i++) if (emp3AssignCook(GAME.state.stores.list[0], {})) k++;
    return k; })()`);
  expect(n).toBeLessThanOrEqual(6); /* 3 名厨师 × 每人 2 单 */
});

function brandGame() {
  const g = createGame();
  load(g, 'brands/brands.js');
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.list = [{ id: 101, name: '老广记·海岸城店', city: '深圳',
      zone: '海岸城', kind: '粤菜', revenue: 6100, health: 84, rating: 4.4,
      staff: 10, seats: 60, status: '营业中' }];`);
  const h = { brandId: 'acq-lgj', name: '老广记', kind: '粤菜', positioning: 'x',
    priceIdx: 1, quality: 72, segAffinity: {}, storeIds: [101], storeCount: 1,
    recentPL: 1, keyPeople: [], menuKeep: [], reviewNote: '', earnoutRef: null };
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`);
  if (!r.ok) throw new Error(JSON.stringify(r));
  return g;
}

test('品牌定位残缺：原型键走法被拒绝、不花钱，价位带不是 NaN', () => {
  const g = brandGame();
  const cash0 = ev(g, 'GAME.state.money.cash');
  for (const k of ['__proto__', 'constructor', 'toString']) {
    expect(J(g, `brandStancePreview('acq-lgj', '${k}')`).ok).toBe(false);
    expect(ev(g, `brandSetStance('acq-lgj', '${k}')`).ok).toBe(false);
  }
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  ev(g, `GAME.sel.brandById('acq-lgj').stance =
    { key: '__proto__', sinceDay: 214, fromFactor: 1, targetFactor: 1.06,
      repDelta: 6, history: [] }`);
  const of = J(g, `brandStanceOf(GAME.sel.brandById('acq-lgj'))`);
  expect(of.key).toBe('steady');
  expect(of.label).toBeTruthy();
  const band = J(g, `brandPriceBand(GAME.sel.brandById('acq-lgj'))`);
  expect(Number.isFinite(band.low)).toBe(true);
  expect(Number.isFinite(band.high)).toBe(true);
});

test('品牌家底残缺：知名度/美誉度为 NaN 时来客一项是有限数', () => {
  const g = brandGame();
  ev(g, `const b = GAME.sel.brandById('acq-lgj');
    brandAssetEnsure(b, 214); b.asset.awareness = NaN; b.asset.reputation = NaN;`);
  expect(Number.isFinite(ev(g, 'brandDailyFlowFactor(GAME.state.stores.list[0])'))).toBe(true);
});

test('品牌域残缺：整域是字符串/名单有空条目时恢复不抛错', () => {
  for (const v of [`'corrupt'`, '{ list: [null] }']) {
    const g = createGame();
    load(g, 'brands/brands.js');
    ev(g, `GAME.state.brands = ${v}`);
    expect(() => ev(g, 'brandRestore()')).not.toThrow();
  }
});

test('海外归档对账：三态合计数与总轮数对平、总区间明细不超全部总数', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const a = J(g, `_ovEpisodeArchiveNorm({ count: 2, totalCny: 100, advancedDays: 1,
    completedCount: 50, interruptedCount: 50, unfinishedCount: 50,
    olderRangeCount: 1, olderFirstStartDay: 10, olderLastEndDay: 5,
    olderDetail: { known: true, totalCny: 999999, advancedDays: 999,
      completedCount: 1, interruptedCount: 0, unfinishedCount: 0 },
    ranges: [[20, 25, 0, 500000, 99, -1, 0, 0, 0, 0, 0]] })`);
  expect(a.completedCount + a.interruptedCount + a.unfinishedCount)
    .toBeLessThanOrEqual(a.count);
  if (a.olderDetail.known) {
    expect(a.olderDetail.totalCny).toBeLessThanOrEqual(a.totalCny);
    expect(a.olderDetail.advancedDays).toBeLessThanOrEqual(a.advancedDays);
  }
  expect(a.olderLastEndDay == null || a.olderFirstStartDay == null
    || a.olderLastEndDay >= a.olderFirstStartDay).toBe(true);
});

test('海外归档体积：coveredBoosts 有上限，留底计数不超家数', () => {
  const g = createGame();
  load(g, 'overseas.js');
  const n = ev(g, `_ovEpisodeArchiveNorm({ count: 1, coveredBoosts:
    Array.from({ length: 5000 }, (_, i) =>
      ({ day: i, kind: 'charity', amountCny: 100, advanceDays: 1 })) })
    .coveredBoosts.length`);
  expect(n).toBeLessThanOrEqual(128);
  const v = J(g, `_ovStoreHistorySummaryView({ entries: [], older: { count: 1,
    totalsUnknownCount: 99, unknownClosedDayCount: 99,
    standingUnknownCount: 99, standingCorrectedCount: 99,
    standingNoneCount: 99 } })`);
  expect(v.totalsUnknownCount).toBeLessThanOrEqual(1);
  expect(v.standingUnknownCount + v.standingCorrectedCount + v.standingNoneCount)
    .toBeLessThanOrEqual(1);
});

test('存档防串档：旧档缺非核心域键时清掉上一局残留', () => {
  const g = createGame();
  load(g, 'twinsave.js'); load(g, 'save.js');
  ev(g, `GAME.state.brands = { list: [{ id: 'old-game-brand' }] };
    GAME.state.sim2 = { emp3: { staff: { 1: [{ id: 'old' }] } } };
    GAME.state.kitchen = { suppliers: [{ name: 'old' }] };
    GAME.state.money.loans = [{ id: 'old-loan', balance: 123 }];
    GAME.state.employees.training = { courses: ['old'] };
    GAME.state.employees.talentDeep = { seq: 99 };
    GAME.state.delivery = { orders: ['old'] };
    GAME.state.capital = { cash: 999 };`);
  const payload = { format: 1, gameVersion: 'v2.76', savedDay: 300,
    game: { time: { day: 300 }, money: { cash: 111 },
      stores: { list: [], total: 0, gz: 0, byCity: {} }, inventory: {},
      employees: { list: [], flows: [] }, approvals: { list: [], held: {} },
      projects: { list: [] }, cross: { proj: [], meet: [], reg: [], arch: [],
        task: [], warn: [] },
      eco: { feed: [], plans: [], planSeq: 0 }, plans: [], depts: { list: [] } },
    twin: null, sim: null };
  ev(g, `globalThis.__p = ${JSON.stringify(payload)}`);
  expect(J(g, 'twinSaveRestorePayload(__p)').ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(111);
  expect(J(g, 'GAME.state.money.loans || []')).toEqual([]);
  expect(ev(g, 'GAME.state.brands && GAME.state.brands.list[0].id')).not.toBe('old-game-brand');
  expect(ev(g, 'GAME.state.sim2 && GAME.state.sim2.emp3')).toBeFalsy();
  expect(ev(g, 'GAME.state.kitchen')).toBeFalsy();
  expect(ev(g, 'GAME.state.employees.training')).toBeFalsy();
  expect(ev(g, 'GAME.state.employees.talentDeep')).toBeFalsy();
  expect(ev(g, 'GAME.state.delivery')).toBeFalsy();
  expect(ev(g, 'GAME.state.capital')).toBeFalsy();
});

test('存档损坏：__proto__ 键不换掉 money 的原型，数组 payload 被拒绝', () => {
  const g = createGame();
  load(g, 'twinsave.js'); load(g, 'save.js');
  const raw = JSON.stringify({ format: 1,
    game: { time: { day: 300 }, money: { cash: 5 }, stores: { list: [] },
      employees: { list: [] }, approvals: { list: [] }, projects: { list: [] },
      cross: {}, eco: {}, plans: [] }, twin: null, sim: null })
    .replace('"cash":5', '"cash":5,"__proto__":{"polluted":123}');
  ev(g, `globalThis.__p = JSON.parse(${JSON.stringify(raw)})`);
  ev(g, 'twinSaveRestorePayload(__p)');
  expect(ev(g, 'GAME.state.money.polluted')).toBeUndefined();
  expect(ev(g, 'Object.getPrototypeOf(GAME.state.money) === Object.prototype')).toBe(true);
  expect(J(g, `twinSaveParse('[1,2]')`).ok).toBe(false);
});

/* ---- 干净面（应保持绿） ---- */

test('干净面：老档无招聘块按编制差推缺口、不自动补人', () => {
  const g = createEmp3World(42);
  ev(g, `(() => { const l = GAME.state.sim2.emp3.staff[1];
    l.splice(l.findIndex(e => e.role === 'chef'), 1);
    delete GAME.state.sim2.emp3.recruit; })()`);
  const ov = J(g, 'emp3RecruitOverview(1)');
  expect(ov.gap).toBe(1);
  expect(ov.vacancies[0].role).toBe('chef');
  expect(ev(g, 'GAME.state.sim2.emp3.staff[1].length')).toBe(9);
});

test('干净面：满意度缺失/字符串按种子补齐，海外留档上限 12/48 生效', () => {
  const g = createEmp3World(42);
  ev(g, `GAME.state.sim2.emp3.staff[1].forEach(e => { e.satisfaction = '90'; });
    emp3EnsureStore(GAME.state.stores.list[0]);`);
  const sats = J(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)');
  sats.forEach(s => { expect(s).toBeGreaterThanOrEqual(68); expect(s).toBeLessThanOrEqual(77); });

  const g2 = createGame();
  load(g2, 'overseas.js');
  ev(g2, `GAME.state.overseas = { stores: [], log: [], seq: 0, lastTickDay: 214,
    storeHistory: Array.from({ length: 20 }, (_, i) => ({ id: 'h' + i,
      marketId: 'singapore', status: 'closed', storeNo: i + 1, openedDay: i,
      closedDay: i + 10, totals: { days: 10, revenueCny: 1000, costCny: 600,
        netCny: 400, cashDeltaCny: 400 } })) }`);
  ev(g2, 'overseasRestore()');
  expect(ev(g2, 'GAME.state.overseas.storeHistory.length')).toBe(12);
  expect(ev(g2, '_ovStoreHistoryTotalCount(GAME.state.overseas)')).toBe(20);
});

test('干净面：sessionStorage 草稿损坏整份清掉回预设数、不抛错', () => {
  for (const raw of ['not json', '{"v":2}', '[1,2]', '123',
    '{"v":1,"page":"p","noteAmount":123,"guaranteeAmount":"2"}']) {
    const map = new Map([['xingwujiang.scfAmountDraft.session.v1', raw]]);
    const g = createGame();
    g.sessionStorage = { getItem: k => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
    load(g, 'scfinance.js');
    expect(() => ev(g, 'scfinanceRestore()')).not.toThrow();
    expect(J(g, 'scfAmountDraftUI()'))
      .toEqual({ noteAmount: '100000', guaranteeAmount: '200000' });
    expect(map.size).toBe(0);
  }
});

test('干净面：format 1 往返、品牌老档无定位按照旧补齐', () => {
  const g = createGame();
  load(g, 'twinsave.js'); load(g, 'save.js');
  ev(g, 'seedTalent(); enrichEMP();');
  const p = J(g, 'twinSaveBuildPayload()');
  expect(p.format).toBe(1);
  const g2 = createGame();
  load(g2, 'twinsave.js'); load(g2, 'save.js');
  ev(g2, 'seedTalent(); enrichEMP();');
  ev(g2, `globalThis.__p = ${JSON.stringify(p)}`);
  expect(J(g2, 'twinSaveRestorePayload(__p)').ok).toBe(true);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(ev(g, 'GAME.state.money.cash'));

  const g3 = createGame();
  load(g3, 'brands/brands.js');
  ev(g3, `GAME.state.brands = { list: [{ id: 'main', name: '行无疆' }], seq: 1 }`);
  ev(g3, 'brandRestore()');
  expect(J(g3, 'GAME.state.brands.list[0].stance').key).toBe('steady');
});

test('因果干净面：厨师缺口只少接单（6→4），编制容量口径不变、不另乘来客', () => {
  const cap = g => ev(g, `(() => { let k = 0;
    for (let i = 0; i < 10; i++) if (emp3AssignCook(GAME.state.stores.list[0], {})) k++;
    return k; })()`);
  expect(cap(createEmp3World(42))).toBe(6);
  const g = createEmp3World(42);
  ev(g, `(() => { const l = GAME.state.sim2.emp3.staff[1];
    l.splice(l.findIndex(e => e.role === 'chef'), 1); })()`);
  expect(cap(g)).toBe(4);
  expect(ev(g, 'SIM._storeCfg(GAME.state.stores.list[0], {}).capCook')).toBe(6);
});
