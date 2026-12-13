/* v2.48 遗留收尾：子品牌关停时加盟店逐店处置 / 大会与区域代理
 * 线索选招牌 / 聚合门店证照按城市抽查。全部真账、旧档懒补齐、
 * 现金不够拒绝零副作用。加载方式同 v247。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const cash = g => ev(g, 'GAME.state.money.cash');

function game() {
  const g = createGame();
  load(g, 'brands/brands.js');
  load(g, 'franchise/franchise.js');
  load(g, 'storeops/storeops.js');
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粉面', revenue: 5200, profit: 500, health: 90, rating: 4.6, staff: 12, seats: 54, area: 180, mgr: '马俊杰', status: '营业中', brandId: 'main' },
      { id: 2, name: '行无疆·广州2店', city: '广州', zone: '海珠', kind: '快餐', revenue: 6100, profit: 600, health: 88, rating: 4.5, staff: 12, seats: 60, area: 210, mgr: '罗美玲', status: '营业中', brandId: 'main' },
      { id: 101, name: '老广记·海岸城店', city: '深圳', zone: '海岸城', kind: '粤菜', revenue: 6100, profit: 600, health: 84, rating: 4.4, staff: 10, seats: 60, area: 150, mgr: '', status: '营业中' },
      { id: 102, name: '老广记·福田中心店', city: '深圳', zone: '福田中心', kind: '粤菜', revenue: 5800, profit: 400, health: 80, rating: 4.3, staff: 9, seats: 54, area: 140, mgr: '', status: '营业中' },
      { id: 103, name: '蜀香记·春熙路店', city: '成都', zone: '春熙路', kind: '川菜', revenue: 5900, profit: 450, health: 85, rating: 4.4, staff: 10, seats: 58, area: 155, mgr: '', status: '营业中' },
      { id: 104, name: '蜀香记·宽窄巷子店', city: '成都', zone: '宽窄巷子', kind: '川菜', revenue: 5600, profit: 420, health: 83, rating: 4.3, staff: 9, seats: 52, area: 145, mgr: '', status: '营业中' },
      { id: 3, name: '行无疆·上海1店', city: '上海', zone: '静安', kind: '面馆', revenue: 6000, profit: 520, health: 89, rating: 4.5, staff: 11, seats: 56, area: 175, mgr: '', status: '营业中', brandId: 'main' },
      { id: 4, name: '行无疆·北京1店', city: '北京', zone: '朝阳', kind: '烘焙', revenue: 5700, profit: 480, health: 87, rating: 4.4, staff: 10, seats: 50, area: 165, mgr: '', status: '营业中', brandId: 'main' }
    ];
    GAME.sel.kitchenCoverage = function (x) {
      var s = (typeof x === 'number') ? GAME.sel.storeById(x) : null;
      return (!s || s.city === '广州') ? { id: 'K-GZ', city: '广州' } : null;
    };
    GAME.sel.brandRep = function (seg) { return { office: 72, student: 68, family: 70, tourist: 66 }[seg] || 70; };
    GAME.sel.creditTaxGrade = function () { return 'B'; };
    GAME.sel.creditTier = function () { return 0; };`);
  return g;
}
function acceptSub(g, id, name, kind, storeIds) {
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify({
    brandId: id, name, kind, positioning: '经营稳定的社区店',
    priceIdx: 1, quality: 72, segAffinity: {}, storeIds, storeCount: storeIds.length,
    recentPL: 1, keyPeople: [name + '店长'], menuKeep: [], reviewNote: '', earnoutRef: null,
  })})`);
  if (!r.ok) throw new Error('accept failed: ' + JSON.stringify(r));
  return r.brand.id;
}
const subId = g => acceptSub(g, 'acq-lgj', '老广记', '粤菜', [101, 102]);

/* 一家挂老广记招牌的加盟店 + 一份还没开业的合同（可选） */
function franchiseUnderSub(g, brandId, extraPartner) {
  ev(g, `GAME.state.franchise = {
    enabled: true, filed: true, seq: 20, _day: GAME.state.time.day,
    quota: [], candidates: [], ledger: [], disputes: [], regionConflicts: [],
    conferences: [], agents: [], transfers: [], settlements: {},
    deposits: { FRP1: 150000${extraPartner ? ', FRP2: 100000' : ''} },
    partners: [
      { id: 'FRP1', candId: 'FRC1', contractId: 'FR-HT-1', signedDay: GAME.state.time.day,
        termYears: 5, contractEndDay: GAME.state.time.day + 1825,
        city: '广州', zone: '天河', tier: 'T1', fee: 200000, deposit: 150000,
        stage: '已开业', state: '履约中', storeId: 'FRS1', brandId: '${brandId}', brandName: '老广记' }
      ${extraPartner ? `, { id: 'FRP2', candId: 'FRC2', contractId: 'FR-HT-2', signedDay: GAME.state.time.day,
        termYears: 5, contractEndDay: GAME.state.time.day + 1825,
        city: '广州', zone: '海珠', tier: 'T1', fee: 200000, deposit: 100000,
        stage: '装修验收', state: '履约中', storeId: null, brandId: '${brandId}', brandName: '老广记' }` : ''}
    ],
    stores: [
      { id: 'FRS1', partnerId: 'FRP1', name: '老广记·天河加盟店', city: '广州', zone: '天河',
        state: '营业中', brandId: '${brandId}', brandName: '老广记', partnerName: '陈国强',
        estRev: 200000, lastRev: 200000, arrears: 20000, arrearsSinceDay: GAME.state.time.day }
    ] };`);
}

/* ---------- 1. 子品牌关停时加盟店处置 ---------- */

test('关停被加盟店拦下：先列清单，换挂行无疆真花换牌费，处置完才能关停', () => {
  const g = game();
  const id = subId(g);
  franchiseUnderSub(g, id);
  const plan = ev(g, `GAME.sel.brandShutdownFranchisePlan('${id}')`);
  expect(plan.count).toBe(1);
  expect(plan.items[0].name).toContain('老广记·天河加盟店');
  expect(plan.items[0].rebrandCost).toBe(33000);
  expect(plan.items[0].terminateComp).toBe(100000); // 加盟费20万×剩余5/5×一半
  expect(plan.items[0].depositRefund).toBe(130000); // 保证金15万抵欠款2万
  const pv = ev(g, `GAME.mut.brands.shutdownPreview('${id}')`);
  expect(pv.ok).toBe(false);
  expect(pv.franchiseCount).toBe(1);
  expect(pv.reasons.join('')).toContain('没定去处');
  expect(ev(g, `GAME.mut.brands.shutdownBrand('${id}').ok`)).toBe(false);

  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.shutdownFranchiseDispose('${id}', 'FRS1', 'main')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(33000);
  expect(r.remaining).toBe(0);
  expect(cash(g)).toBe(cash0 - 33000);
  const store = ev(g, 'GAME.state.franchise.stores[0]');
  expect(store.brandId).toBe('main');
  expect(store.name).toBe('行无疆·天河加盟店');
  expect(ev(g, 'GAME.state.franchise.partners[0].brandId')).toBe('main');
  expect(ev(g, 'GAME.state.franchise.deposits.FRP1')).toBe(150000); // 保证金照旧押着
  // 处置完可以关停
  const shut = ev(g, `GAME.mut.brands.shutdownBrand('${id}')`);
  expect(shut.ok).toBe(true);
  expect(ev(g, `GAME.sel.brandById('${id}').stage`)).toBe('closed');
});

test('换挂其他子品牌 / 协商解约赔付 / 转让：逐店真账', () => {
  // 换挂其他子品牌
  let g = game();
  let id = subId(g);
  const otherId = acceptSub(g, 'acq-sxj', '蜀香记', '川菜', [103, 104]);
  franchiseUnderSub(g, id);
  let cash0 = cash(g);
  let r = ev(g, `GAME.mut.brands.shutdownFranchiseDispose('${id}', 'FRS1', 'rebrand', { targetBrandId: '${otherId}' })`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 33000);
  expect(ev(g, 'GAME.state.franchise.stores[0].brandId')).toBe(otherId);
  expect(ev(g, 'GAME.state.franchise.stores[0].name')).toBe('蜀香记·天河加盟店');
  expect(ev(g, 'GAME.state.franchise.partners[0].brandName')).toBe('蜀香记');

  // 协商解约：赔10万 + 退保证金13万（欠款2万已抵）
  g = game(); id = subId(g); franchiseUnderSub(g, id);
  cash0 = cash(g);
  r = ev(g, `GAME.mut.brands.shutdownFranchiseDispose('${id}', 'FRS1', 'terminate')`);
  expect(r.ok).toBe(true);
  expect(r.compensation).toBe(100000);
  expect(r.depositRefund).toBe(130000);
  expect(r.arrearsOffset).toBe(20000);
  expect(cash(g)).toBe(cash0 - 230000);
  expect(ev(g, 'GAME.state.franchise.stores[0].state')).toBe('已摘牌');
  expect(ev(g, 'GAME.state.franchise.partners[0].state')).toBe('已解约');
  expect(ev(g, 'GAME.state.franchise.deposits.FRP1')).toBe(0);
  expect(r.remaining).toBe(0);

  // 转让：月报数20万×3.6=72万，估值扣欠款2万=70万、撮合费21000、欠款结清，保证金转新加盟商
  g = game(); id = subId(g); franchiseUnderSub(g, id);
  cash0 = cash(g);
  r = ev(g, `GAME.mut.brands.shutdownFranchiseDispose('${id}', 'FRS1', 'transfer', { buyerName: '刘建军' })`);
  expect(r.ok).toBe(true);
  expect(r.price).toBe(700000);
  expect(r.serviceFee).toBe(21000);
  expect(r.arrearsSettled).toBe(20000);
  expect(cash(g)).toBe(cash0 + 21000 + 20000);
  const store = ev(g, 'GAME.state.franchise.stores[0]');
  expect(store.brandId).toBe('main');
  expect(store.name).toBe('行无疆·天河加盟店');
  expect(store.partnerName).toBe('刘建军');
  expect(store.arrears).toBe(0);
  expect(ev(g, `GAME.state.franchise.deposits['${r.partner.id}']`)).toBe(150000);
  expect(ev(g, 'GAME.state.franchise.partners[0].state')).toBe('已转让');
  expect(r.remaining).toBe(0);
});

test('还没开业的合同也算处置对象；现金不够/非法招牌拒绝零副作用', () => {
  const g = game();
  const id = subId(g);
  franchiseUnderSub(g, id, true);
  const plan = ev(g, `GAME.sel.brandShutdownFranchisePlan('${id}')`);
  expect(plan.count).toBe(2);
  const unopened = plan.items.find(x => !x.opened);
  expect(unopened.rebrandCost).toBe(8000); // 只改合同与菜单培训
  // 还没开业转让不了
  expect(ev(g, `GAME.mut.brands.shutdownFranchiseDispose('${id}', 'FRP2', 'transfer').ok`)).toBe(false);
  // 非法招牌
  const cash0 = cash(g);
  expect(ev(g, `GAME.mut.brands.shutdownFranchiseDispose('${id}', 'FRS1', 'rebrand', { targetBrandId: 'nope' }).ok`)).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.franchise.stores[0].brandId')).toBe(id);
  // 现金不够整笔拒绝
  ev(g, 'GAME.state.money.cash = 1000');
  const poor = ev(g, `GAME.mut.brands.shutdownFranchiseDispose('${id}', 'FRS1', 'terminate')`);
  expect(poor.ok).toBe(false);
  expect(cash(g)).toBe(1000);
  expect(ev(g, 'GAME.state.franchise.stores[0].state')).toBe('营业中');
  expect(ev(g, 'GAME.state.franchise.deposits.FRP1')).toBe(150000);
  // 钱够了逐个处置：未开业合同换挂行无疆花8000
  ev(g, 'GAME.state.money.cash = 5000000');
  const r = ev(g, `GAME.mut.brands.shutdownFranchiseDispose('${id}', 'FRP2', 'main')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8000);
  expect(r.remaining).toBe(1);
  expect(ev(g, 'GAME.state.franchise.partners[1].brandId')).toBe('main');
});

test('合并补齐：想加盟的人、招商期次、转让挂牌的招牌跟着换', () => {
  const g = game();
  const id = subId(g);
  franchiseUnderSub(g, id);
  ev(g, `GAME.state.franchise.candidates = [
      { id: 'FRC9', name: '王志明', state: '待面谈', brandId: '${id}', brandName: '老广记' }];
    GAME.state.franchise.quota = [{ id: 'FRQ1', brandId: '${id}', brandName: '老广记' }];
    GAME.state.franchise.transfers = [
      { id: 'FRTR1', storeId: 'FRS1', storeName: '老广记·天河加盟店', state: '挂牌中' }];
    GAME.mut.brands.allocateBudget('${id}', 200000);`);
  const r = ev(g, `GAME.mut.brands.mergeBrand('${id}', 'main')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.franchise.stores[0].brandId')).toBe('main');
  expect(ev(g, 'GAME.state.franchise.partners[0].brandId')).toBe('main');
  expect(ev(g, 'GAME.state.franchise.candidates[0].brandId')).toBe('main');
  expect(ev(g, 'GAME.state.franchise.quota[0].brandId')).toBe('main');
  expect(ev(g, 'GAME.state.franchise.transfers[0].storeName')).toBe('行无疆·天河加盟店');
});

/* ---------- 2. 大会/区域代理线索选招牌 ---------- */

test('大会线索选招牌：筹备时选定，现场线索、合同、加盟店一路带', () => {
  const g = game();
  const id = subId(g);
  franchiseUnderSub(g, 'main');
  // 非法招牌筹备大会：拦下零扣费
  const cash0 = cash(g);
  expect(ev(g, `GAME.mut.franchise.planConference({ scale: 'small', brandId: 'nope' }).ok`)).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.franchise.conferences.length')).toBe(0);

  const plan = ev(g, `GAME.mut.franchise.planConference({ scale: 'small', agenda: '招商说明', brandId: '${id}' })`);
  expect(plan.ok).toBe(true);
  expect(plan.conference.brandId).toBe(id);
  ev(g, `GAME.state.franchise.conferences[0].holdDay = GAME.state.time.day;
    franchiseDayTick(GAME.state.time.day + 1);`);
  const leads = ev(g, `GAME.state.franchise.candidates.filter(c => c.source === '加盟商大会')`);
  expect(leads.length).toBeGreaterThan(0);
  expect(leads.every(c => c.brandId === id && c.brandName === '老广记')).toBe(true);
  // 线索签约带到合同与加盟店
  const leadId = leads[0].id;
  ev(g, `franchiseState().candidates.find(c => c.id === '${leadId}').funds = 3000000;`);
  const sign = ev(g, `GAME.mut.franchise.signContract('${leadId}')`);
  expect(sign.ok).toBe(true);
  expect(sign.partner.brandId).toBe(id);
  const pid = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  expect(os.ok).toBe(true);
  expect(os.store.brandId).toBe(id);
  expect(os.store.name).toContain('老广记·');
});

test('区域代理线索选招牌：设代理时选定，签约前还能改，非法招牌零扣费', () => {
  const g = game();
  const id = subId(g);
  franchiseUnderSub(g, 'main');
  const cash0 = cash(g);
  expect(ev(g, `GAME.mut.franchise.appointAgent({ city: '广州', brandId: 'nope' }).ok`)).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.franchise.agents.length')).toBe(0);

  const ap = ev(g, `GAME.mut.franchise.appointAgent({ city: '广州', brandId: '${id}' })`);
  expect(ap.ok).toBe(true);
  expect(ap.agent.brandId).toBe(id);
  const rec = ev(g, `GAME.mut.franchise.agentRecruit('${ap.agent.id}')`);
  expect(rec.ok).toBe(true);
  expect(rec.candidates.every(c => c.brandId === id && c.brandName === '老广记')).toBe(true);
  // 签约前改挂行无疆
  const leadId = rec.candidates[0].id;
  const cash1 = cash(g);
  expect(ev(g, `GAME.mut.franchise.setLeadBrand('${leadId}', 'nope').ok`)).toBe(false);
  expect(cash(g)).toBe(cash1);
  expect(ev(g, `franchiseState().candidates.find(c => c.id === '${leadId}').brandId`)).toBe(id);
  const set = ev(g, `GAME.mut.franchise.setLeadBrand('${leadId}', 'main')`);
  expect(set.ok).toBe(true);
  ev(g, `franchiseState().candidates.find(c => c.id === '${leadId}').funds = 3000000;`);
  const sign = ev(g, `GAME.mut.franchise.signContract('${leadId}')`);
  expect(sign.ok).toBe(true);
  expect(sign.partner.brandId).toBe('main');
  // 已签约的改不了
  expect(ev(g, `GAME.mut.franchise.setLeadBrand('${leadId}', '${id}').ok`)).toBe(false);
  // 代理下一批也能临时改挂行无疆
  ev(g, `GAME.state.franchise.agents[0].lastRecruitDay = 0;`);
  const rec2 = ev(g, `GAME.mut.franchise.agentRecruit('${ap.agent.id}', { brandId: 'main' })`);
  expect(rec2.ok).toBe(true);
  expect(rec2.candidates.every(c => c.brandId === 'main')).toBe(true);
});

/* ---------- 3. 聚合门店证照抽查 ---------- */

test('聚合门店抽查：60家按城市分，查看不落键，抽查真账与覆盖率', () => {
  const g = game();
  const view = ev(g, 'GAME.sel.aggLicenseView()');
  expect(view.totalAgg).toBe(60); // 总数68 − 详细档案8，详细门店不双计
  expect(view.detailedCount).toBe(8);
  expect(view.byCity.reduce((n, r) => n + r.total, 0)).toBe(60);
  expect(view.checkedCount).toBe(0);
  expect(view.coveragePct).toBe(0);
  expect(view.lines.join('')).toContain('还没抽查过');
  // 查看不建状态、不扣钱
  expect(ev(g, 'GAME.state.storeops && GAME.state.storeops.aggLicense')).toBeFalsy();
  const cash0 = cash(g);
  const gz = view.byCity.find(r => r.city === '广州');
  expect(gz.total).toBeGreaterThan(5);

  const r = ev(g, `GAME.mut.storeops.inspectAggLicense('广州', 5)`);
  expect(r.ok).toBe(true);
  expect(r.count).toBe(5);
  expect(r.inspectCost).toBe(3000 + 600 * 5);
  expect(r.totalCost).toBe(r.inspectCost + r.fineTotal + r.renewTotal);
  expect(cash(g)).toBe(cash0 - r.totalCost);
  expect(r.checkedCount).toBe(5);
  expect(r.coveragePct).toBe(8); // 5/60
  const view2 = ev(g, 'GAME.sel.aggLicenseView()');
  expect(view2.byCity.find(x => x.city === '广州').checked).toBe(5);
  expect(view2.totals.inspectCost).toBe(r.inspectCost);
  expect(view2.totals.finePaid).toBe(r.fineTotal);
  // 状态挂在已持久化对象上
  expect(ev(g, 'Object.keys(GAME.state.storeops.aggLicense.checked).length')).toBe(5);
  expect(ev(g, 'GAME.state.storeops.aggLicense.rounds.length')).toBe(1);
});

test('抽查查出问题：罚款补办真交，补办到日子办结，tick 幂等', () => {
  const g = game();
  // 抽一整城，必然查出过期/缺证（底子定格，少数店证照有问题）
  const view = ev(g, 'GAME.sel.aggLicenseView()');
  const city = view.byCity.slice().sort((a, b) => b.total - a.total)[0].city;
  const total = view.byCity.find(r => r.city === city).total;
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.storeops.inspectAggLicense('${city}', ${total})`);
  expect(r.ok).toBe(true);
  expect(r.issueCount).toBeGreaterThan(0);
  expect(r.fineTotal).toBeGreaterThan(0);
  expect(r.renewTotal).toBeGreaterThan(0);
  expect(cash(g)).toBe(cash0 - r.totalCost);
  // 每张问题证：罚款与补办费（加收五成）与详细门店同口径
  const fees = { '食品经营许可证': [5000, 3750], '消防年检': [3000, 2700], '员工健康证': [1000, 900] };
  r.rows.forEach(row => row.issues.forEach(x => {
    expect([x.fine, x.renewFee]).toEqual(fees[x.label]);
  }));
  expect(ev(g, 'GAME.sel.aggLicenseView().openIssues')).toBe(r.issueCount);
  // 补办到日子办结；同日重复 tick 不重复办
  const day = ev(g, 'GAME.state.time.day');
  const tick = ev(g, `legacyV248Tick(${day + 30})`);
  expect(tick.fixed.length).toBe(r.issueCount);
  expect(ev(g, 'GAME.sel.aggLicenseView().openIssues')).toBe(0);
  const tick2 = ev(g, `legacyV248Tick(${day + 30})`);
  expect(tick2.fixed.length).toBe(0);
  // 现金不够整趟拒绝零副作用
  ev(g, 'GAME.state.money.cash = 100');
  const rounds0 = ev(g, 'GAME.state.storeops.aggLicense.rounds.length');
  const poor = ev(g, `GAME.mut.storeops.inspectAggLicense('上海', 5)`);
  expect(poor.ok).toBe(false);
  expect(cash(g)).toBe(100);
  expect(ev(g, 'GAME.state.storeops.aggLicense.rounds.length')).toBe(rounds0);
  // 没抽查过的档 tick 不建状态
  const g2 = game();
  expect(ev(g2, 'legacyV248Tick(GAME.state.time.day).fixed.length')).toBe(0);
  expect(ev(g2, 'GAME.state.storeops && GAME.state.storeops.aggLicense')).toBeFalsy();
});

/* ---------- 界面入口 ---------- */

test('界面：处置入口、线索选招牌、证照抽查都在页面上，文案只写游戏世界的事', () => {
  const g = game();
  const id = subId(g);
  franchiseUnderSub(g, id);
  ev(g, `GAME.state.franchise.candidates = [
    { id: 'FRC7', name: '吴美玲', city: '广州', zone: '天河', state: '待面谈', source: '加盟商大会',
      brandId: '${id}', brandName: '老广记', funds: 2000000, exp: 60, local: 60, discipline: 60,
      checked: 0, checkNote: '', interviewGrade: '', disclose: '如实', deepState: '', siteScore: 80 }];`);
  const brandHtml = ev(g, `var el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    brandsCenterHome(el, null, null); el.innerHTML;`);
  expect(brandHtml).toContain('换挂行无疆');
  expect(brandHtml).toContain('协商解约');
  // v2.49：转让后招牌可选（默认行无疆），按钮文案随之改
  expect(brandHtml).toContain('转让后换挂');
  expect(brandHtml).toContain('转让给新加盟商并换挂所选招牌');
  expect(brandHtml).toContain('没处置完，这个牌子关停不了');
  const frHtml = ev(g, `var el2 = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    franchiseCenterHome(el2, null, null); el2.innerHTML;`);
  expect(frHtml).toContain('加盟商大会带来的');
  expect(frHtml).toContain('改挂「行无疆」的招牌');
  expect(frHtml).toContain('现场认识的新朋友挂哪块招牌谈加盟');
  expect(frHtml).toContain('新设代理发展的加盟店挂哪块招牌');
  const soHtml = ev(g, 'storeOpsDetailHTML(1)');
  expect(soHtml).toContain('其他门店的证照抽查');
  expect(soHtml).toContain('派人抽查广州');
  expect(soHtml).toContain('覆盖 0%');
  for (const html of [brandHtml, frHtml, soHtml]) {
    for (const bad of ['架构', 'GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM',
      '模型口径', '内部模型', '指挥中心', '工作台皮肤', '系数', '接口', '演算', '聚合门店', '聚合店']) {
      expect(html).not.toContain(bad);
    }
  }
});
