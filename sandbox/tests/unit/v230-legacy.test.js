/* v2.30 遗留收尾三小项：
 * ① 品牌家底进每日客流（sim 预计客流与顾客需求基数同口径乘家底
 *    来客一项），与会员互通增量对账、防双计（复购增量只在互通
 *    日结入账一次，日常客流不乘复购，brandFlowReconcile 断言）；
 * ② 外卖平台界面出价/要价数字输入框（校验范围、非法输入只提示
 *    不花钱，任意合法值可出价/要价）；
 * ③ 未开业加盟合同到期自动了结（提醒/宽限/了结，保证金全额退、
 *    加盟费不退、现金不够应退未退、状态与台账记录、只结一次）。
 * 加载方式同 v229-brands / v229-platform / v229-franchise。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });

/* ---------- ① 家底进每日客流 + 对账 ---------- */
function brandGame() {
  const g = createGame();
  load(g, 'member/member.js');
  load(g, 'brands/brands.js');
  load(g, 'sim.js');
  load(g, 'customer/cust2.js');
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 2, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粉面', revenue: 5200, profit: 500, health: 90, rating: 4.6, staff: 12, seats: 54, area: 180, mgr: '马俊杰', status: '营业中' },
      { id: 101, name: '老广记·海岸城店', city: '深圳', zone: '海岸城', kind: '粤菜', revenue: 6100, profit: 600, health: 84, rating: 4.4, staff: 10, seats: 60, area: 150, mgr: '', status: '营业中' },
      { id: 102, name: '老广记·福田中心店', city: '深圳', zone: '福田中心', kind: '粤菜', revenue: 5800, profit: 400, health: 80, rating: 4.3, staff: 9, seats: 54, area: 140, mgr: '', status: '营业中' }
    ];`);
  const h = {
    brandId: 'acq-lgj', name: '老广记', kind: '粤菜', positioning: '经营稳定的社区店',
    priceIdx: 1, quality: 72, segAffinity: {}, storeIds: [101, 102], storeCount: 2,
    recentPL: 1, keyPeople: ['老广记·海岸城店店长'], menuKeep: [], reviewNote: '', earnoutRef: null,
  };
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`);
  if (!r.ok) throw new Error('accept failed: ' + JSON.stringify(r));
  return { g, id: r.brand.id };
}
const setAsset = (g, id, aware, rep) =>
  ev(g, `var a = GAME.sel.brandById('${id}').asset; a.awareness = ${aware}; a.reputation = ${rep};`);

test('家底进每日客流：预计客流与需求基数都按家底来客缩放，中性家底不多不少，家底拉满/拉空有界', () => {
  const { g, id } = brandGame();
  const day = ev(g, 'GAME.state.time.day');
  // 中性 55/55 → 每日客流一项为 1
  setAsset(g, id, 55, 55);
  expect(ev(g, `GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))`)).toBe(1);
  const baseExp = ev(g, `SIM.expectedTraffic(GAME.sel.storeById(101), ${day})`);
  const baseDem = ev(g, `custDemandBase(GAME.sel.storeById(101), ${day})`);
  expect(baseExp).toBeGreaterThan(0);
  expect(baseDem).toBeGreaterThan(0);
  // 家底拉厚：两条客流路径同比例变多，且比例 = 家底来客一项
  setAsset(g, id, 92, 90);
  const hiF = ev(g, `GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))`);
  expect(hiF).toBe(ev(g, `GAME.sel.brandAssetFactors('${id}').trafficFactor`));
  expect(hiF).toBeGreaterThan(1.05);
  expect(hiF).toBeLessThanOrEqual(1.12);
  const hiExp = ev(g, `SIM.expectedTraffic(GAME.sel.storeById(101), ${day})`);
  const hiDem = ev(g, `custDemandBase(GAME.sel.storeById(101), ${day})`);
  expect(Math.abs(hiExp / baseExp - hiF)).toBeLessThan(0.02);
  expect(Math.abs(hiDem / baseDem - hiF)).toBeLessThan(0.001);
  // 家底拉薄：来客变少，下限 0.90
  setAsset(g, id, 5, 10);
  const loF = ev(g, `GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))`);
  expect(loF).toBeGreaterThanOrEqual(0.90);
  expect(loF).toBeLessThan(1);
  expect(ev(g, `SIM.expectedTraffic(GAME.sel.storeById(101), ${day})`)).toBeLessThan(baseExp);
  expect(ev(g, `custDemandBase(GAME.sel.storeById(101), ${day})`)).toBeLessThan(baseDem);
  // 没挂牌子的店按行无疆家底算；拆开看的文案写明日常来客已按家底算
  const bd = ev(g, `GAME.sel.brandDailyFlowBreakdown(GAME.sel.storeById(101))`);
  expect(bd.dailyFlowFactor).toBe(loF);
  expect(bd.memberIncrementInDaily).toBe(false);
  expect(bd.lines.join('')).toContain('日常来客');
});

test('对账防双计：互通开起来复购增量只在日结入账一次，日常客流不乘复购，断言全过', () => {
  const { g, id } = brandGame();
  setAsset(g, id, 80, 82);
  ev(g, 'GAME.mut.member.pointsIssue(1000000, {})');
  ev(g, `GAME.mut.brands.setBrandMemberLink('${id}', true)`);
  const dailyBefore = ev(g, `GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))`);
  expect(ev(g, 'GAME.mut.brands.setMemberLink({ enabled: true }).ok')).toBe(true);
  const repF = ev(g, `GAME.sel.brandMemberRepurchaseFactor('${id}')`);
  expect(repF).toBeGreaterThan(1);
  // 开互通不改变日常客流一项（复购不进每日客流）
  expect(ev(g, `GAME.sel.brandDailyFlowFactor(GAME.sel.storeById(101))`)).toBe(dailyBefore);
  const bd = ev(g, `GAME.sel.brandDailyFlowBreakdown(GAME.sel.storeById(101))`);
  expect(bd.dailyFlowFactor).toBe(bd.assetFactor);
  expect(bd.dailyFlowFactor).toBeLessThan(bd.assetFactor * repF);
  expect(bd.lines.join('')).toContain('不重复算');
  // 对账断言：逐项全过
  const rec = ev(g, `GAME.sel.brandFlowReconcile(GAME.sel.storeById(101))`);
  expect(rec.checks.length).toBeGreaterThanOrEqual(4);
  for (const c of rec.checks) expect(c.ok, c.name + '：' + c.detail).toBe(true);
  expect(rec.ok).toBe(true);
  // 日结：增量营收只进这一次账，现金变化对得上，重复结不双扣
  ev(g, `GAME.mut.brands.allocateBudget('${id}', 50000)`);
  const cash1 = ev(g, 'GAME.state.money.cash');
  ev(g, 'GAME.state.brands.memberLink.lastDay = 213');
  const settled = ev(g, 'GAME.mut.brands.settleMemberLink(214)');
  expect(settled.ok).toBe(true);
  const e = settled.entry;
  expect(e.incrementalRevenue).toBeGreaterThan(0);
  expect(e.flowReconcile.dailyIncludesRepurchase).toBe(false);
  expect(e.flowReconcile.incrementalBookedHere).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1 + e.incrementalRevenue - e.foodCost - e.fromCash);
  const cash2 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, 'GAME.mut.brands.settleMemberLink(214).already')).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash2);
  expect(ev(g, `GAME.sel.brandFlowReconcile(GAME.sel.storeById(101)).ok`)).toBe(true);
});

/* ---------- ② 平台出价/要价输入框 ---------- */
function platGame() {
  const g = createGame();
  load(g, 'delivery.js');
  load(g, 'competition/rivals.js');
  load(g, 'platform/platforms.js');
  ev(g, `GAME.mut.platforms.signContract('meituan', {})`);
  return g;
}

test('出价/要价输入校验：任意合法值可填，空/写字/负数/超范围只提示不花钱', () => {
  const g = platGame();
  const cash0 = ev(g, 'GAME_CASH');
  // 合法任意值
  expect(ev(g, `GAME.sel.platParseBidInput('4321', 'search')`)).toEqual({ ok: true, amount: 4321 });
  expect(ev(g, `GAME.sel.platParseBidInput(' 3000 ', 'search').amount`)).toBe(3000);
  expect(ev(g, `GAME.sel.platParseBidInput('60000', 'home').amount`)).toBe(60000);
  const commission = ev(g, `platActiveContract('meituan').commission`);
  const ask = Math.round((commission - 0.3) * 10) / 10;
  expect(ev(g, `GAME.sel.platParseAskInput('${ask}', ${commission})`)).toEqual({ ok: true, askPct: ask });
  // 非法输入：逐项拒绝并给出能照着改的提示
  for (const raw of ['', '  ', 'abc', '-100', '0']) {
    const r = ev(g, `GAME.sel.platParseBidInput(${JSON.stringify(raw)}, 'search')`);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('起价');
  }
  expect(ev(g, `GAME.sel.platParseBidInput('2999', 'search').reason`)).toContain('太低');
  expect(ev(g, `GAME.sel.platParseBidInput('60001', 'search').reason`)).toContain('太高');
  for (const raw of ['', 'xyz', '-1', '0']) {
    const r = ev(g, `GAME.sel.platParseAskInput(${JSON.stringify(raw)}, ${commission})`);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('现费率');
  }
  expect(ev(g, `GAME.sel.platParseAskInput('${commission}', ${commission}).ok`)).toBe(false);
  expect(ev(g, `GAME.sel.platParseAskInput('${commission + 1}', ${commission}).reason`)).toContain('低');
  // 校验本身零副作用
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'platformState().bids.length')).toBe(0);
  // 按填的值真出价/真要价（底层收任意值）
  const bid = ev(g, `GAME.mut.platforms.placeSlotBid('meituan', 'search', GAME.sel.platParseBidInput('4321', 'search').amount)`);
  expect(bid.ok).toBe(true);
  expect(bid.bid.amount).toBe(4321);
  ev(g, `GAME.mut.platforms.startCommissionNegotiation('meituan')`);
  const offer = ev(g, `GAME.mut.platforms.commissionOffer('meituan', GAME.sel.platParseAskInput('${ask}', ${commission}).askPct)`);
  expect(offer.ok).toBe(true);
  expect(ev(g, `GAME.sel.platActiveNegotiation('meituan').rounds[0].askPct`)).toBe(ask);
});

test('平台界面有出价/要价输入框：范围写在框上，文案只写经营事实', () => {
  const g = platGame();
  ev(g, `GAME.mut.platforms.startCommissionNegotiation('meituan')`);
  const html = ev(g, `var el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    platCenterHome(el, null, null); el.innerHTML;`);
  expect(html).toContain('data-plataskinput="meituan"');
  expect(html).toContain('data-plataskcustom="meituan"');
  expect(html).toContain('自己填要价');
  expect(html).toContain('data-platbidinput="meituan:search"');
  expect(html).toContain('data-platbidcustom="meituan:search"');
  expect(html).toContain('自己填出价');
  expect(html).toContain('type="number"');
  for (const bad of ['架构', 'GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM', '模型口径', '内部模型', '系数', '接口', '演算']) {
    expect(html).not.toContain(bad);
  }
});

/* ---------- ③ 未开业加盟合同到期自动了结 ---------- */
function frGame() {
  const g = createGame();
  load(g, 'franchise/franchise.js');
  ev(g, `
    __covered = ['广州'];
    GAME.sel.kitchenCoverage = function (x) {
      var city = (typeof x === 'string') ? x : (x && x.city) || null;
      if (!city && typeof x === 'number') { var s = GAME.sel.storeById(x); city = s && s.city; }
      return (city && __covered.indexOf(city) >= 0) ? { id: 'K-GZ', city: city } : null;
    };
    GAME.sel.brandRep = function (seg) { return { office: 72, student: 68, family: 70, tourist: 66 }[seg] || 70; };
    GAME.sel.creditTaxGrade = function () { return 'B'; };
    GAME.sel.creditTier = function () { return 0; };
    GAME_CASH = 5000000;
  `);
  return g;
}
const adv = (g, n) => { for (let i = 0; i < n; i++) ev(g, 'GAME.mut.time.advanceDays(1)'); };
function signedUnopened(g) {
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
  ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  adv(g, 15);
  const cands = ev(g, 'franchiseState().candidates');
  const cand = cands.find(c => c.funds >= 1100000 * 1.2) || cands[0];
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${cand.id}'); c.funds = 3000000; })()`);
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(sign.ok).toBe(true);
  return sign.partner;
}
const partnerOf = (g, pid) => ev(g, `franchiseState().partners.find(p => p.id === '${pid}')`);

test('未开业合同到期自动了结：提醒与宽限先行，宽限过了保证金全额退、加盟费不退、只结一次', () => {
  const g = frGame();
  const p = signedUnopened(g);
  const pid = p.id, dep = p.deposit, fee = p.fee;
  expect(p.stage).toBe('选址审核');
  // 挂一单区域保护协商，了结时应一并了结
  ev(g, `franchiseState().regionConflicts.push({ id: 'FRC-TEST', state: '待协商', incomingPartnerId: '${pid}', existingPartnerId: 'FRP-OTHER' })`);
  const day0 = ev(g, 'GAME.state.time.day');
  ev(g, `franchiseState().partners.find(x => x.id === '${pid}').contractEndDay = ${day0 + 10}`);
  // 没到日子：手动了结拒绝、零副作用；未开业不能续约
  const cash0 = ev(g, 'GAME_CASH');
  expect(ev(g, `GAME.mut.franchise.settleUnopenedExpiry('${pid}').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.renewContract('${pid}', { years: 5 }).reason`)).toContain('还没开业');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(partnerOf(g, pid).stage).toBe('选址审核');
  // 到期前窗口内提醒一次
  adv(g, 1);
  expect(partnerOf(g, pid).unopenedWarnedFor).toBe(day0 + 10);
  // 过了到期日进宽限期，还不了结
  adv(g, 10);
  expect(partnerOf(g, pid).contractState).toBe('宽限期');
  expect(partnerOf(g, pid).stage).toBe('选址审核');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  const status = ev(g, `GAME.mut.franchise.contractStatus('${pid}')`);
  expect(status.opened).toBe(false);
  expect(status.unopenedSettleDay).toBe(day0 + 10 + 30 + 1);
  // 宽限过了自动了结：保证金全额退、加盟费不退
  adv(g, 31);
  const done = partnerOf(g, pid);
  expect(done.state).toBe('已解约');
  expect(done.stage).toBe('已终止');
  expect(done.contractState).toBe('未开业到期了结');
  expect(done.terminatedDay).toBe(day0 + 10 + 30 + 1);
  expect(done.expirySettlement.depositHeld).toBe(dep);
  expect(done.expirySettlement.feeKept).toBe(fee);
  expect(done.expirySettlement.feeRefund).toBe(0);
  expect(done.expirySettlement.refundPaid).toBe(dep);
  expect(done.expirySettlement.refundPending).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - dep);
  expect(ev(g, `franchiseState().deposits['${pid}']`)).toBe(0);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '未开业到期了结').length`)).toBe(1);
  expect(ev(g, `franchiseState().regionConflicts.find(x => x.id === 'FRC-TEST').state`)).toBe('门店已退出');
  // 再推进不重复退钱
  adv(g, 10);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - dep);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '未开业到期了结').length`)).toBe(1);
  expect(ev(g, `GAME.mut.franchise.settleUnopenedExpiry('${pid}').ok`)).toBe(false);
});

test('未开业了结现金不够：记应退未退、专户保留，合同照样了结；旧档缺字段也能了结', () => {
  const g = frGame();
  const p = signedUnopened(g);
  const pid = p.id, dep = p.deposit;
  // 模拟旧档：删掉 v2.30 新字段，状态读取时懒补齐
  ev(g, `(function(){ var x = franchiseState().partners.find(y => y.id === '${pid}');
    delete x.unopenedWarnedFor; delete x.expirySettlement;
    x.contractEndDay = GAME.state.time.day - 31; })()`);
  ev(g, 'GAME_CASH = 100');
  adv(g, 1);
  const done = partnerOf(g, pid);
  expect(done.contractState).toBe('未开业到期了结');
  expect(done.expirySettlement.refundPaid).toBe(0);
  expect(done.expirySettlement.refundPending).toBe(dep);
  expect(ev(g, `franchiseState().deposits['${pid}']`)).toBe(dep);
  expect(ev(g, 'GAME_CASH')).toBe(100);
  expect(ev(g, `franchiseState().ledger.some(e => e.kind === '保证金应退')`)).toBe(true);
});

test('已开业合同不走未开业了结：到期仍按自然退出结算', () => {
  const g = frGame();
  const p = signedUnopened(g);
  const pid = p.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  expect(os.ok).toBe(true);
  expect(ev(g, `GAME.mut.franchise.settleUnopenedExpiry('${pid}').ok`)).toBe(false);
  ev(g, `franchiseState().partners.find(x => x.id === '${pid}').contractEndDay = GAME.state.time.day - 31`);
  adv(g, 1);
  const done = partnerOf(g, pid);
  expect(done.contractState).toBe('已到期退出');
  expect(done.expirySettlement).toBe(null);
});
