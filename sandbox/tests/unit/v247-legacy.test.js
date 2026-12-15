/* v2.47 遗留收尾：品牌授权候选刷新（定期换批/退出补位）/
 * 供应商分级绝对待遇（按当前等级、开局零变化）/ 加盟品牌
 * 归属补齐（候选-合同-加盟店一路带、旧档懒补齐、估值按归属）。
 * 全部真账、旧档可读、存档格式仍 1。加载方式同 v246。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const cash = g => ev(g, 'GAME.state.money.cash');

function brandGame() {
  const g = createGame();
  load(g, 'brands/brands.js');
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 2, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粉面', revenue: 5200, profit: 500, health: 90, rating: 4.6, staff: 12, seats: 54, area: 180, mgr: '马俊杰', status: '营业中' },
      { id: 2, name: '行无疆·广州2店', city: '广州', zone: '海珠', kind: '快餐', revenue: 6100, profit: 600, health: 88, rating: 4.5, staff: 12, seats: 60, area: 210, mgr: '罗美玲', status: '营业中', brandId: 'main' },
      { id: 101, name: '老广记·海岸城店', city: '深圳', zone: '海岸城', kind: '粤菜', revenue: 6100, profit: 600, health: 84, rating: 4.4, staff: 10, seats: 60, area: 150, mgr: '', status: '营业中' },
      { id: 102, name: '老广记·福田中心店', city: '深圳', zone: '福田中心', kind: '粤菜', revenue: 5800, profit: 400, health: 80, rating: 4.3, staff: 9, seats: 54, area: 140, mgr: '', status: '营业中' }
    ];`);
  return g;
}
function acceptSub(g) {
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify({
    brandId: 'acq-lgj', name: '老广记', kind: '粤菜', positioning: '经营稳定的社区店',
    priceIdx: 1, quality: 72, segAffinity: {}, storeIds: [101, 102], storeCount: 2,
    recentPL: 1, keyPeople: ['老广记·海岸城店店长'], menuKeep: [], reviewNote: '', earnoutRef: null,
  })})`);
  if (!r.ok) throw new Error('accept failed: ' + JSON.stringify(r));
  return r.brand.id;
}

/* ---------- 1. 品牌授权候选刷新 ---------- */

test('授权名单开局不变：还是原来 8 家，90 天后换批，看名单不动钱', () => {
  const g = brandGame();
  const cash0 = cash(g);
  const cands = ev(g, `GAME.sel.brandLicenseCandidates('main')`);
  expect(cands).toHaveLength(8);
  expect(cands[0].licensee).toBe('陈记餐饮管理有限公司');
  expect(cands[7].licensee).toBe('湛江市海鲜大排档餐饮有限公司');
  const info = ev(g, 'GAME.sel.brandLicenseCandidateInfo()');
  expect(info.generation).toBe(0);
  expect(info.refreshDay).toBe(ev(g, 'GAME.state.time.day') + 90);
  expect(info.lines.join('')).toContain('换一批');
  expect(cash(g)).toBe(cash0);
});

test('签约后名单马上补位：签走一家补上一家新的人，始终摆满 8 家', () => {
  const g = brandGame();
  const first = ev(g, `GAME.sel.brandLicenseCandidates('main')[0]`);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.licenseSign('main', '${first.candidateId}')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 + r.upfrontFee + r.deposit); // 真账口径不变
  const cands = ev(g, `GAME.sel.brandLicenseCandidates('main')`);
  expect(cands).toHaveLength(8);
  expect(cands.some(c => c.licensee === first.licensee)).toBe(false);
  expect(cands.some(c => c.licensee === '广州市穗香餐饮管理有限公司')).toBe(true); // 下一批的人补上来
});

test('名单定期换批：90 天后整批换人，上一批没谈成的签不了', () => {
  const g = brandGame();
  const before = ev(g, `GAME.sel.brandLicenseCandidates('main').map(c => c.licensee)`);
  ev(g, 'GAME.mut.time.advanceDays(90)');
  const info = ev(g, 'GAME.sel.brandLicenseCandidateInfo()');
  expect(info.generation).toBe(1);
  const after = ev(g, `GAME.sel.brandLicenseCandidates('main')`);
  expect(after).toHaveLength(8);
  expect(after[0].licensee).toBe('广州市穗香餐饮管理有限公司');
  expect(after.some(c => before.includes(c.licensee))).toBe(false);
  // 上一批的人已经不在名单上
  const stale = ev(g, `GAME.mut.brands.licenseSign('main', 'cand-1')`);
  expect(stale.ok).toBe(false);
  expect(stale.reason).toContain('不在这一批名单');
  // 这一批的能签，真账照旧
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.licenseSign('main', '${after[0].candidateId}')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 + r.upfrontFee + r.deposit);
  // 同日重复推进不重复换批
  ev(g, 'GAME.mut.brands.v246Tick(GAME.state.time.day); GAME.mut.brands.dayTick(GAME.state.time.day)');
  expect(ev(g, 'GAME.sel.brandLicenseCandidateInfo().generation')).toBe(1);
});

test('授权退出后补位：收回招牌的人隔一批才再来，空位补新的人', () => {
  const g = brandGame();
  const cand = ev(g, `GAME.sel.brandLicenseCandidates('main')[7]`); // 做事毛糙的那家
  const r = ev(g, `GAME.mut.brands.licenseSign('main', '${cand.candidateId}')`);
  expect(r.ok).toBe(true);
  ev(g, `var lic = GAME.state.brands.licenses[0]; lic.quality = 30; lic.diligence = 30; lic.lastInspectDay = GAME.state.time.day - 31;`);
  expect(ev(g, `GAME.mut.brands.licenseInspect('${r.license.id}').pass`)).toBe(false);
  ev(g, `GAME.state.brands.licenses[0].lastInspectDay = GAME.state.time.day - 31;`);
  const i2 = ev(g, `GAME.mut.brands.licenseInspect('${r.license.id}')`);
  expect(i2.revoked).toBe(true);
  const cands = ev(g, `GAME.sel.brandLicenseCandidates('main')`);
  expect(cands).toHaveLength(8); // 空位补满
  expect(cands.some(c => c.licensee === cand.licensee)).toBe(false); // 刚退出的人不马上回来
  expect(cands.some(c => c.licensee === '广州市穗香餐饮管理有限公司')).toBe(true);
  // 隔够一批（换批后）他才可能再出现在名单上
  ev(g, 'GAME.mut.time.advanceDays(90)');
  ev(g, 'GAME.mut.time.advanceDays(90)');
  ev(g, 'GAME.mut.time.advanceDays(90)'); // 名单轮回第一批，冷却也早过了
  const later = ev(g, `GAME.sel.brandLicenseCandidates('main')`);
  expect(later.some(c => c.licensee === cand.licensee)).toBe(true);
});

test('授权名单旧档懒补齐：没有换批字段的旧档眼下这批不变，不造合同不动钱', () => {
  const g = brandGame();
  ev(g, `GAME.state.brands = { seq: 1, _day: GAME.state.time.day,
    list: [{ id: 'main', name: '行无疆', stage: 'mature', source: 'main' }] };`);
  const cash0 = cash(g);
  const cands = ev(g, `GAME.sel.brandLicenseCandidates('main')`);
  expect(cands).toHaveLength(8);
  expect(cands[0].licensee).toBe('陈记餐饮管理有限公司');
  expect(ev(g, 'GAME.state.brands.licenses')).toEqual([]);
  expect(ev(g, 'GAME.sel.brandLicenseCandidateInfo().refreshDay')).toBe(ev(g, 'GAME.state.time.day') + 90);
  expect(cash(g)).toBe(cash0);
});

/* ---------- 2. 供应商分级绝对待遇 ---------- */

function kitchenGame() {
  const g = createGame();
  load(g, 'geobase.js'); load(g, 'kitchen/kitchen.js');
  ev(g, 'GAME.mut.money.borrowOp385(3000000)');
  return g;
}
const gradeOf = (g, id) => ev(g, `GAME.sel.kitchenSupplierGrades().find(x => x.id === '${id}')`);
function setStats(g, id, q, onTime, rel, strikes) {
  ev(g, `var s = kitchenSupplierById('${id}'); s.qualityScore = ${q}; s.onTime = ${onTime}; s.rel = ${rel}; s.strikes = ${strikes};`);
  return ev(g, `GAME.mut.kitchen.regradeSupplier('${id}')`);
}

test('分级绝对待遇开局零变化：实际账期全 38 天、到货全 2 天、到手价不变', () => {
  const g = kitchenGame();
  const ov = ev(g, 'GAME.sel.kitchenSupplyOverview()');
  expect(ov.suppliers.find(s => s.id === 'sup-meat').unitPrice).toBe(17.85);
  expect(ov.suppliers.every(s => s.termsDays === 38 && s.effectiveTerms === 38 && s.leadDays === 2)).toBe(true);
  const grades = ev(g, 'GAME.sel.kitchenSupplierGrades()');
  expect(grades.filter(x => x.grade === 'A')).toHaveLength(2);
  // A 级待遇写在等级上，打底数预先扣掉加成，所以实际不变
  expect(grades.filter(x => x.grade === 'A').every(x => x.termsOffset === 7 && x.leadOffset === -1 && x.baseTermsDays === 31)).toBe(true);
  expect(grades.filter(x => x.grade === 'B').every(x => x.termsOffset === 0 && x.leadOffset === 0 && x.baseTermsDays === 38)).toBe(true);
  const order = ev(g, `GAME.mut.kitchen.placeOrder('sup-meat', 100)`);
  expect(order.order.arriveDay).toBe(216);
  expect(order.order.termsDays).toBe(38);
  const before = cash(g);
  ev(g, 'kitchenDayTick(220)');
  expect(cash(g)).toBe(before);
});

test('待遇只看当前等级：升降往返不叠加，同级待遇一样', () => {
  const g = kitchenGame();
  // 江南果菜开局 B 级：升 A 账期 45/到货 1，降回 B 回到 38/2，降 C 变 31/3，再升 A 还是 45/1（不叠加）
  expect(setStats(g, 'sup-veg', 99, 99, 100, 0).grade).toBe('A');
  let v = gradeOf(g, 'sup-veg');
  expect([v.termsOffset, v.leadOffset, v.effectiveTerms, v.leadDays]).toEqual([7, -1, 45, 1]);
  expect(setStats(g, 'sup-veg', 93, 97, 75, 0).grade).toBe('B');
  v = gradeOf(g, 'sup-veg');
  expect([v.effectiveTerms, v.leadDays]).toEqual([38, 2]);
  expect(setStats(g, 'sup-veg', 30, 70, 40, 3).grade).toBe('C');
  v = gradeOf(g, 'sup-veg');
  expect([v.termsOffset, v.leadOffset, v.effectiveTerms, v.leadDays]).toEqual([-7, 1, 31, 3]);
  expect(setStats(g, 'sup-veg', 99, 99, 100, 0).grade).toBe('A');
  v = gradeOf(g, 'sup-veg');
  expect([v.effectiveTerms, v.leadDays]).toEqual([45, 1]);
  // 白云肉联开局 A 级（打底 31 天）：降 C 实际 24 天/4 天到货，升回 A 回到 38/2
  expect(setStats(g, 'sup-meat', 30, 70, 40, 3).grade).toBe('C');
  let m = gradeOf(g, 'sup-meat');
  expect([m.termsOffset, m.leadOffset, m.effectiveTerms, m.leadDays]).toEqual([-7, 1, 24, 4]);
  expect(setStats(g, 'sup-meat', 95, 99, 75, 0).grade).toBe('A');
  m = gradeOf(g, 'sup-meat');
  expect([m.effectiveTerms, m.leadDays]).toEqual([38, 2]);
  // 下单真按新待遇走：C 级账期与到货都落在订单上
  setStats(g, 'sup-veg', 30, 70, 40, 3);
  const order = ev(g, `GAME.mut.kitchen.placeOrder('sup-veg', 100)`);
  expect(order.order.termsDays).toBe(31);
  expect(order.order.arriveDay).toBe(ev(g, 'GAME.state.time.day') + 3);
});

test('账期谈判谈的是实际账期：A 级谈到 45 天，降级后跟着等级走；现款不受等级影响', () => {
  const g = kitchenGame();
  const price0 = ev(g, `GAME.sel.kitchenSupplyOverview().suppliers.find(s => s.id === 'sup-meat').unitPrice`);
  const r = ev(g, `GAME.mut.kitchen.negotiateTerms('sup-meat', 45)`);
  expect(r.ok).toBe(true);
  expect(r.termsDays).toBe(45);
  expect(r.effectiveTerms).toBe(45);
  expect(r.unitPrice).toBeGreaterThan(price0); // 账期长了到手价跟着涨
  // 降到 B 级：实际账期 = 谈好的打底 38 + 0
  setStats(g, 'sup-meat', 93, 97, 75, 0);
  expect(gradeOf(g, 'sup-meat').effectiveTerms).toBe(38);
  // 谈成现款：等级再变也不改现款
  ev(g, `kitchenSupplierById('sup-meat').lastNegoDay = 0;`);
  const cashR = ev(g, `GAME.mut.kitchen.negotiateTerms('sup-meat', 0)`);
  expect(cashR.ok).toBe(true);
  expect(cashR.effectiveTerms).toBe(0);
  setStats(g, 'sup-meat', 30, 70, 40, 3);
  expect(gradeOf(g, 'sup-meat').effectiveTerms).toBe(0);
});

test('分级旧档折算：v2.46 存档读入实际账期/到货不变，之后按当前等级算', () => {
  const g = kitchenGame();
  ev(g, 'GAME.sel.kitchenSupplyOverview()');
  // 模拟 v2.46 存档：账期全是 38、无打底到货天数、档案无 absV，
  // 且江南果菜已经从 B 升到 A（旧口径实际账期 45、到货 1 天）
  ev(g, `kitchenState().suppliers.forEach(function (s) { s.termsDays = 38; delete s.leadBaseDays; });
    var grades = kitchenState().v246.grades;
    Object.keys(grades).forEach(function (k) { delete grades[k].absV; });
    grades['sup-veg'].grade = 'A'; grades['sup-veg'].baseGrade = 'B';`);
  const before = cash(g);
  const meat = gradeOf(g, 'sup-meat');
  expect([meat.effectiveTerms, meat.leadDays]).toEqual([38, 2]); // 开局 A 级折算后不变
  const veg = gradeOf(g, 'sup-veg');
  expect([veg.effectiveTerms, veg.leadDays]).toEqual([45, 1]); // 已升 A 的实际待遇不变
  expect(ev(g, `GAME.sel.kitchenSupplyOverview().suppliers.find(s => s.id === 'sup-meat').unitPrice`)).toBe(17.85);
  expect(cash(g)).toBe(before);
  // 折算只做一次：重复读不重复扣
  expect(gradeOf(g, 'sup-meat').baseTermsDays).toBe(31);
  expect(gradeOf(g, 'sup-meat').effectiveTerms).toBe(38);
  // 之后降级按当前等级算，不再看开局等级
  setStats(g, 'sup-veg', 93, 97, 75, 0);
  expect(gradeOf(g, 'sup-veg').effectiveTerms).toBe(38);
});

/* ---------- 3. 加盟品牌归属补齐 ---------- */

function franchiseBrandGame() {
  const g = brandGame();
  load(g, 'franchise/franchise.js');
  ev(g, `
    GAME.sel.kitchenCoverage = function (x) {
      var s = (typeof x === 'number') ? GAME.sel.storeById(x) : null;
      return (s && s.city === '广州') ? { id: 'K-GZ', city: '广州' } : null;
    };
    GAME.sel.brandRep = function (seg) { return { office: 72, student: 68, family: 70, tourist: 66 }[seg] || 70; };
    GAME.sel.creditTaxGrade = function () { return 'B'; };
    GAME.sel.creditTier = function () { return 0; };
  `);
  return g;
}
const adv = (g, n) => { for (let i = 0; i < n; i++) ev(g, 'GAME.mut.time.advanceDays(1)'); };
function openFranchise(g) {
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
}

test('加盟挂子品牌：候选-合同-加盟店一路带归属，招牌价钱按归属算', () => {
  const g = franchiseBrandGame();
  const subId = acceptSub(g);
  openFranchise(g);
  const quota = ev(g, `GAME.mut.franchise.openQuota('广州', 3, { brandId: '${subId}' })`);
  expect(quota.ok).toBe(true);
  expect(quota.quota.brandId).toBe(subId);
  expect(quota.candidates.every(c => c.brandId === subId && c.brandName === '老广记')).toBe(true);
  adv(g, 15); // 备案完成
  const candId = quota.candidates[0].id;
  ev(g, `franchiseState().candidates.find(c => c.id === '${candId}').funds = 3000000;`);
  const cash0 = cash(g);
  const sign = ev(g, `GAME.mut.franchise.signContract('${candId}')`);
  expect(sign.ok).toBe(true);
  expect(sign.partner.brandId).toBe(subId);
  expect(cash(g)).toBeGreaterThan(cash0); // 加盟费+保证金真到账，口径不变
  const pid = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  expect(os.ok).toBe(true);
  expect(os.store.brandId).toBe(subId);
  expect(os.store.name).toContain('老广记·');
  // 招牌价钱：加盟店算老广记的，不算行无疆的
  expect(ev(g, `GAME.sel.brandValue('${subId}').franchiseCount`)).toBe(1);
  expect(ev(g, `GAME.sel.brandValue('main').franchiseCount`)).toBe(0);
  expect(ev(g, `GAME.sel.franchiseBrandStoreCount('${subId}')`)).toBe(1);
  // 不存在的牌子/收起来的牌子不能挂
  expect(ev(g, `GAME.mut.franchise.openQuota('广州', 3, { brandId: 'nope' }).ok`)).toBe(false);
});

test('加盟旧档懒补齐：按合同与店名认领归属，估值不再一律归行无疆', () => {
  const g = franchiseBrandGame();
  const subId = acceptSub(g);
  // 旧档加盟店没有 brandId：一家店名挂老广记、一家合同记了老广记、一家行无疆、一家已摘牌
  ev(g, `GAME.state.franchise = {
    enabled: true, filed: true, seq: 9, _day: GAME.state.time.day,
    quota: [], candidates: [], ledger: [], disputes: [], regionConflicts: [],
    conferences: [], agents: [], transfers: [], settlements: {}, deposits: {},
    partners: [{ id: 'FRP1', candId: 'FRC1', contractId: 'FR-HT-1', signedDay: 200, termYears: 5,
      city: '广州', zone: '天河', tier: 'T1', fee: 200000, deposit: 150000, stage: '已开业',
      state: '履约中', storeId: 'FRS2', brandId: '${subId}', brandName: '老广记' }],
    stores: [
      { id: 'FRS1', partnerId: 'FRPX', name: '老广记·天河加盟店', city: '广州', zone: '天河', state: '营业中', estRev: 200000, lastRev: 200000 },
      { id: 'FRS2', partnerId: 'FRP1', name: '行无疆·海珠加盟店', city: '广州', zone: '海珠', state: '营业中', estRev: 200000, lastRev: 200000 },
      { id: 'FRS3', partnerId: 'FRPY', name: '行无疆·越秀加盟店', city: '广州', zone: '越秀', state: '营业中', estRev: 200000, lastRev: 200000 },
      { id: 'FRS4', partnerId: 'FRPZ', name: '老广记·番禺加盟店', city: '广州', zone: '番禺', state: '已摘牌', terminatedDay: 210, estRev: 0, lastRev: 0 }
    ] };`);
  const cash0 = cash(g);
  // 估值读取侧先认领：老广记 2 家（店名一家+合同一家），行无疆 1 家，摘牌不算
  expect(ev(g, `GAME.sel.brandValue('${subId}').franchiseCount`)).toBe(2);
  expect(ev(g, `GAME.sel.brandValue('main').franchiseCount`)).toBe(1);
  // 认领写回店上
  const stores = ev(g, 'GAME.state.franchise.stores');
  expect(stores.find(s => s.id === 'FRS1').brandId).toBe(subId);
  expect(stores.find(s => s.id === 'FRS2').brandId).toBe(subId);
  expect(stores.find(s => s.id === 'FRS3').brandId).toBe('main');
  expect(cash(g)).toBe(cash0);
  // franchise 侧读状态同样补齐不丢店
  expect(ev(g, 'franchiseState().stores.length')).toBe(4);
  expect(ev(g, 'franchiseState().stores.every(s => !!s.brandId && !!s.brandName)')).toBe(true);
});

test('子品牌合并时加盟店跟着换招牌，归属与店名一起走', () => {
  const g = franchiseBrandGame();
  const subId = acceptSub(g);
  ev(g, `GAME.state.franchise = { stores: [
    { id: 'FRS1', partnerId: 'FRP1', name: '老广记·天河加盟店', city: '广州', zone: '天河', state: '营业中', brandId: '${subId}', brandName: '老广记' }
  ], partners: [{ id: 'FRP1', brandId: '${subId}', brandName: '老广记' }] };`);
  ev(g, `GAME.mut.brands.allocateBudget('${subId}', 200000)`);
  const pv = ev(g, `GAME.sel.brandMergePreview('${subId}', 'main')`);
  expect(pv.franchiseCount).toBe(1);
  expect(pv.lines.join('')).toContain('加盟店也跟着换上');
  const r = ev(g, `GAME.mut.brands.mergeBrand('${subId}', 'main')`);
  expect(r.ok).toBe(true);
  const store = ev(g, 'GAME.state.franchise.stores[0]');
  expect(store.brandId).toBe('main');
  expect(store.name).toBe('行无疆·天河加盟店');
  expect(ev(g, `GAME.sel.brandValue('main').franchiseCount`)).toBe(1);
});

test('界面：授权名单换批与加盟选招牌都在页面上，文案只写游戏世界的事', () => {
  const g = franchiseBrandGame();
  acceptSub(g);
  openFranchise(g);
  const brandHtml = ev(g, `var el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    brandsCenterHome(el, null, null); el.innerHTML;`);
  expect(brandHtml).toContain('想借招牌的人每 90 天换一批');
  expect(brandHtml).toContain('马上补上新的人');
  const frHtml = ev(g, `var el2 = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    franchiseCenterHome(el2, null, null); el2.innerHTML;`);
  expect(frHtml).toContain('这一期挂哪块招牌招人');
  expect(frHtml).toContain('老广记');
  const kitchenHtml = (() => {
    const g2 = kitchenGame();
    return ev(g2, `var body3 = { innerHTML: '', querySelectorAll: () => [] };
      var el3 = { innerHTML: '', querySelectorAll: () => [], querySelector: () => body3 };
      kitchenTab = 'supply'; kitchenCenterHome(el3, null, null); el3.innerHTML + body3.innerHTML;`);
  })();
  expect(kitchenHtml).toContain('账期多给 7 天、到货优先快 1 天');
  expect(kitchenHtml).toContain('实际账期 38 天、2 天到货');
  for (const html of [brandHtml, frHtml, kitchenHtml]) {
    for (const bad of ['架构', 'GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM',
      '模型口径', '内部模型', '指挥中心', '工作台皮肤', '系数', '接口', '演算', '估值模型', '开局等级', '绝对待遇']) {
      expect(html).not.toContain(bad);
    }
  }
});
