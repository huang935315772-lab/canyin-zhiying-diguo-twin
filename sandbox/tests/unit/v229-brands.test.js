/* v2.29 多品牌深水区：品牌家底（知名度/美誉度按日积累，门店/
 * 营收/评分口碑/危机差评/营销投入都进账，旧档补齐起点）、家底
 * 影响再开一家预计客流并给出加盟吸引/来客/成交读数、跨牌子
 * 会员互通（开关/参加退出/等级互认/积分比例，权益成本分摊
 * 真付、积分真核销真发放、增量营收与食材钱真进真出）、牌子
 * 组合互相帮衬与抢客（同城同类/不同类/中央厨房/会员互通，
 * 组合近况与每牌净影响、选址点位城市口径）、拒绝条件零副作用。
 * 加载方式同 v224-brandacq.test.js，会员账用真实 member.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
const MEMBER_SRC = fs.readFileSync(path.join(SB, 'member', 'member.js'), 'utf8');
function newGame(cashAmt = 5000000, withMember = false) {
  const g = createGame();
  if (withMember) runInContext(MEMBER_SRC, g, { filename: 'member.js' });
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cashAmt};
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
const cash = g => ev(g, 'GAME.state.money.cash');
const brand = (g, id) => ev(g, `GAME.sel.brandById('${id}')`);
const asset = (g, id) => ev(g, `GAME.sel.brandAsset('${id}')`);
function accept(g, over = {}) {
  const h = Object.assign({
    brandId: 'acq-lgj', name: '老广记', kind: '粤菜', positioning: '经营稳定的社区店',
    priceIdx: 1, quality: 72, segAffinity: {}, storeIds: [101, 102], storeCount: 2,
    recentPL: 1, keyPeople: ['老广记·海岸城店店长'], menuKeep: [], reviewNote: '', earnoutRef: null,
  }, over);
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`);
  if (!r.ok) throw new Error('accept failed: ' + JSON.stringify(r));
  return r.brand.id;
}
function setHead(g, id) {
  const hid = ev(g, `GAME.mut.brands.headCandidates(20, '${id}')[0].id`);
  const r = ev(g, `GAME.mut.brands.setHead('${id}', ${hid})`);
  if (!r.ok) throw new Error('setHead failed: ' + JSON.stringify(r));
}

test('家底起点与按日积累：行无疆最厚、收购牌子次之、试点最薄；评分拖低美誉度，危机涨知名度掉美誉度，同日重复推进不重算', () => {
  const g = newGame();
  const id = accept(g);
  const main0 = asset(g, 'main'), acq0 = asset(g, id);
  expect(main0.awareness).toBeGreaterThan(acq0.awareness);
  expect(acq0.awareness).toBeGreaterThan(25);
  expect(acq0.reputation).toBeGreaterThan(60); // 接手店评分 4.3–4.4 + 成色 72
  expect(main0.lines.join('')).toContain('知名度');
  // 试点新牌子家底最薄
  const hid = ev(g, 'GAME.mut.brands.headCandidates(20)[0].id');
  const p = ev(g, `GAME.mut.brands.propose({ kind: '茶饮', name: '青禾茶饮', hostStoreId: 1, headEmpId: ${hid}, budget: 60000 })`);
  expect(p.ok).toBe(true);
  expect(asset(g, p.brand.id).awareness).toBeLessThan(acq0.awareness);
  // 门店越多知名度天花板越高：给收购牌子多加几家店，推进后知名度涨
  ev(g, `for (let i = 0; i < 4; i++) GAME.state.stores.list.push({ id: 200 + i, name: '老广记·新店' + i, city: '深圳', zone: '新区' + i, kind: '粤菜', revenue: 6000, profit: 500, health: 85, rating: 4.4, staff: 10, status: '营业中', brandId: '${id}' });`);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  expect(asset(g, id).awareness).toBeGreaterThan(acq0.awareness + 2);
  expect(asset(g, id).history.length).toBeGreaterThan(10);
  // 同一天重复推进不重算
  const snap = JSON.stringify(brand(g, id).asset);
  ev(g, 'GAME.mut.brands.dayTick(GAME.state.time.day); GAME.mut.brands.dayTick(GAME.state.time.day)');
  expect(JSON.stringify(brand(g, id).asset)).toBe(snap);

  // 差评拖美誉度：评分砸到 3.5，推进 20 天美誉度明显掉
  const g2 = newGame();
  const id2 = accept(g2);
  const rep0 = asset(g2, id2).reputation;
  ev(g2, 'GAME.sel.storeById(101).rating = 3.5; GAME.sel.storeById(102).rating = 3.5;');
  ev(g2, 'GAME.mut.time.advanceDays(20)');
  expect(asset(g2, id2).reputation).toBeLessThan(rep0 - 5);
  expect(asset(g2, id2).badStores).toBe(2);
  expect(asset(g2, id2).lines.join('')).toContain('差评拖着美誉度');

  // 危机：与无危机对照，知名度更高、美誉度更低
  const g3 = newGame();
  const id3 = accept(g3);
  ev(g3, `GAME.sel.crisisActive = () => [{ id: 'c1', storeId: 101, level: 3, state: '进行中' }];`);
  const g4 = newGame();
  const id4 = accept(g4);
  ev(g3, 'GAME.mut.time.advanceDays(10)');
  ev(g4, 'GAME.mut.time.advanceDays(10)');
  expect(asset(g3, id3).awareness).toBeGreaterThan(asset(g4, id4).awareness);
  expect(asset(g3, id3).reputation).toBeLessThan(asset(g4, id4).reputation - 2);
  expect(asset(g3, id3).crisisCount).toBe(1);
});

test('营销投入真账：副牌走品牌账不重复扣现金、行无疆走现金，知名度当天涨且之后接着涨；金额不对/钱不够/停牌拒绝零副作用', () => {
  const g = newGame();
  const id = accept(g);
  ev(g, `GAME.mut.brands.allocateBudget('${id}', 100000)`);
  const cash0 = cash(g);
  const aware0 = asset(g, id).awareness;
  const r = ev(g, `GAME.mut.brands.investMarketing('${id}', 40000)`);
  expect(r.ok).toBe(true);
  expect(r.fromBrandAccount).toBe(40000);
  expect(r.fromCash).toBe(0);
  expect(cash(g)).toBe(cash0); // 品牌账先出，不重复扣集团现金
  const b = brand(g, id);
  expect(b.budget.spent).toBe(40000);
  expect(b.budget.ledger.filter(e => e.type === '营销投入')).toHaveLength(1);
  expect(b.asset.marketingTotal).toBe(40000);
  expect(b.asset.mktStock).toBeCloseTo(10, 5);
  expect(asset(g, id).awareness).toBeGreaterThan(aware0);
  // 之后几天营销劲头接着推知名度（与没投的对照）
  const g2 = newGame();
  const id2 = accept(g2);
  ev(g, 'GAME.mut.time.advanceDays(14)');
  ev(g2, 'GAME.mut.time.advanceDays(14)');
  expect(asset(g, id).awareness).toBeGreaterThan(asset(g2, id2).awareness + 0.5);
  // 行无疆投营销走集团现金
  const cash1 = cash(g);
  const rm = ev(g, `GAME.mut.brands.investMarketing('main', 50000)`);
  expect(rm.ok).toBe(true);
  expect(rm.fromCash).toBe(50000);
  expect(cash(g)).toBe(cash1 - 50000);
  // 拒绝条件零副作用
  const snapAsset = JSON.stringify(brand(g, id).asset);
  const snapCash = cash(g);
  expect(ev(g, `GAME.mut.brands.investMarketing('${id}', 100).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.brands.investMarketing('${id}', 999999).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.brands.investMarketing('nope', 20000).ok`)).toBe(false);
  ev(g, 'GAME.state.money.cash = 100');
  expect(ev(g, `GAME.mut.brands.investMarketing('main', 50000).ok`)).toBe(false);
  expect(cash(g)).toBe(100);
  expect(JSON.stringify(brand(g, id).asset)).toBe(snapAsset);
  expect(snapCash).toBeGreaterThan(100);
  // 停牌牌子不投营销
  ev(g, `GAME.sel.brandById('${id}').stage = 'shelved'`);
  expect(ev(g, `GAME.mut.brands.investMarketing('${id}', 20000).reason`)).toContain('收起来了');
});

test('家底读数与复制开店真实使用：家底厚加盟吸引/来客/成交都更高且有界，点位预计客流随家底变，门槛说明写明知名度美誉度', () => {
  const g = newGame();
  const id = accept(g);
  setHead(g, id);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  const gate = ev(g, `GAME.sel.brandCopyGate('${id}')`);
  expect(gate.ok).toBe(true);
  expect(gate.asset.copyFactor).toBeGreaterThan(0);
  expect(gate.lines.join('')).toContain('知名度');
  expect(gate.lines.join('')).toContain('美誉度');
  // 家底拉满 vs 拉空，同一组点位预计客流真实不同
  ev(g, `var a = GAME.sel.brandById('${id}').asset; a.awareness = 92; a.reputation = 90;`);
  const hiSites = ev(g, `GAME.sel.brandCopySites('${id}')`);
  const hiF = ev(g, `GAME.sel.brandAssetFactors('${id}')`);
  ev(g, `var a2 = GAME.sel.brandById('${id}').asset; a2.awareness = 18; a2.reputation = 30;`);
  const loSites = ev(g, `GAME.sel.brandCopySites('${id}')`);
  const loF = ev(g, `GAME.sel.brandAssetFactors('${id}')`);
  expect(hiF.copyFactor).toBeGreaterThan(loF.copyFactor);
  expect(hiF.franchiseFactor).toBeGreaterThan(loF.franchiseFactor);
  expect(hiF.trafficFactor).toBeGreaterThan(loF.trafficFactor);
  expect(hiF.conversionFactor).toBeGreaterThan(loF.conversionFactor);
  expect(hiF.franchiseFactor).toBeLessThanOrEqual(1.32);
  expect(loF.franchiseFactor).toBeGreaterThanOrEqual(0.78);
  expect(hiSites[0].assetFactor).toBe(hiF.copyFactor);
  const hiFlow = hiSites.reduce((s, x) => s + x.expectedFlow, 0);
  const loFlow = loSites.reduce((s, x) => s + x.expectedFlow, 0);
  expect(hiFlow).toBeGreaterThan(loFlow * 1.1);
  // 只读读数供其他页面取：加盟吸引、按门店查来客
  expect(ev(g, `GAME.sel.brandFranchiseFactor('${id}')`)).toBe(loF.franchiseFactor);
  expect(ev(g, 'GAME.sel.brandTrafficFactor(GAME.sel.storeById(101))')).toBe(loF.trafficFactor);
  expect(ev(g, `GAME.sel.brandConversionFactor('${id}')`)).toBe(loF.conversionFactor);
  expect(hiF.lines.join('')).toContain('想加盟的人');
});

test('旧档补齐：没有家底/互通字段的旧档加载后补起点与关着的互通，品牌账结转不丢，走势不造历史', () => {
  const g = newGame();
  ev(g, `GAME.state.brands = { seq: 2, _day: 214, list: [
    { id: 'main', name: '行无疆', stage: 'mature', source: 'main' },
    { id: 'b2', name: '青禾茶饮', kind: '茶饮', stage: 'replicate', source: 'incubated',
      budget: { approved: 240000, spent: 180000, stageCap: 240000, ledger: [] }, storeIds: [] }
  ] };`);
  const list = ev(g, 'GAME.sel.brandList()');
  expect(list).toHaveLength(2);
  const main = brand(g, 'main'), sub = brand(g, 'b2');
  expect(main.asset.awareness).toBeGreaterThan(40);
  expect(main.asset.history).toHaveLength(1); // 只补起点，不造历史走势
  expect(main.memberLink.joined).toBe(true);
  expect(sub.asset.awareness).toBeGreaterThan(0);
  expect(sub.memberLink.joined).toBe(false);
  expect(sub.budget.funded).toBe(240000); // 旧账结转口径不变
  const view = ev(g, 'GAME.sel.brandMemberLink()');
  expect(view.enabled).toBe(false);
  expect(view.tierMapMode).toBe('same');
  expect(view.pointsRate).toBe(1);
  // 补齐后日推进照常积累
  ev(g, 'GAME.mut.time.advanceDays(5)');
  expect(brand(g, 'main').asset.history.length).toBeGreaterThan(1);
});

test('会员互通真账：预览纯读、开互通后每日结账权益分摊真付/积分真核销发放/增量真进出，重复结不双扣，停掉后不再结', () => {
  const g = newGame(5000000, true);
  const id = accept(g);
  ev(g, 'GAME.mut.member.pointsIssue(1000000, {})'); // 未用积分 100 万分
  // 只有行无疆参加时开不了互通
  const early = ev(g, 'GAME.mut.brands.setMemberLink({ enabled: true })');
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('至少要有两个');
  expect(ev(g, 'GAME.sel.brandMemberLink().enabled')).toBe(false);
  // 加入后预览纯读：现金/品牌账/积分都不动
  expect(ev(g, `GAME.mut.brands.setBrandMemberLink('${id}', true).ok`)).toBe(true);
  const cash0 = cash(g);
  const spent0 = brand(g, id).budget.spent;
  const out0 = ev(g, 'GAME.sel.pointsLiability()');
  const plan = ev(g, 'GAME.mut.brands.memberLinkPreview()');
  expect(plan.crossRevenue).toBeGreaterThan(0);
  expect(plan.benefitCost).toBeGreaterThan(0);
  expect(plan.perBrand.reduce((s, x) => s + x.benefitShare, 0)).toBe(plan.benefitCost);
  expect(plan.lines.join('')).toContain('权益成本');
  expect(cash(g)).toBe(cash0);
  expect(brand(g, id).budget.spent).toBe(spent0);
  expect(ev(g, 'GAME.sel.pointsLiability()')).toBe(out0);
  // 开互通，手动结一天（隔离会员日结的影响，账目可对）
  ev(g, `GAME.mut.brands.allocateBudget('${id}', 50000)`);
  expect(ev(g, 'GAME.mut.brands.setMemberLink({ enabled: true }).ok')).toBe(true);
  expect(ev(g, `GAME.sel.brandMemberRepurchaseFactor('${id}')`)).toBeGreaterThan(1);
  const cash1 = cash(g);
  const spent1 = brand(g, id).budget.spent;
  const liability1 = ev(g, 'GAME.sel.pointsLiability()');
  ev(g, 'GAME.state.brands.memberLink.lastDay = 213');
  const settled = ev(g, 'GAME.mut.brands.settleMemberLink(214)');
  expect(settled.ok).toBe(true);
  const e = settled.entry;
  expect(e.paidTotal).toBe(e.benefitCost);
  expect(e.perBrand.reduce((s, x) => s + x.paid, 0)).toBe(e.benefitCost);
  expect(e.pointsRedeemed).toBeGreaterThan(0);
  expect(e.pointsIssued).toBeGreaterThan(0);
  // 现金变化 = 增量营收 − 食材钱 − 现金付的那份权益成本
  expect(cash(g)).toBe(cash1 + e.incrementalRevenue - e.foodCost - e.fromCash);
  // 副牌那份走品牌账
  const subShare = e.perBrand.find(x => x.brandId === id);
  expect(subShare.viaBrand).toBe(true);
  expect(brand(g, id).budget.spent).toBe(spent1 + subShare.paid);
  expect(brand(g, id).budget.ledger.some(x => x.type === '会员互通权益分摊')).toBe(true);
  // 积分负债变化 = 新发 − 核销（100 分 = ¥1）
  const liability2 = ev(g, 'GAME.sel.pointsLiability()');
  expect(Math.round((liability2 - liability1) * 100)).toBe(e.pointsIssued - e.pointsRedeemed);
  // 同一天重复结不双扣
  const cash2 = cash(g);
  expect(ev(g, 'GAME.mut.brands.settleMemberLink(214).already')).toBe(true);
  expect(cash(g)).toBe(cash2);
  // 日推进自动结账，停掉后不再结
  ev(g, 'GAME.mut.time.advanceDays(2)');
  const days1 = ev(g, 'GAME.sel.brandMemberLink().totals.settleDays');
  expect(days1).toBeGreaterThanOrEqual(3);
  expect(ev(g, 'GAME.mut.brands.setMemberLink({ enabled: false }).ok')).toBe(true);
  expect(ev(g, `GAME.sel.brandMemberRepurchaseFactor('${id}')`)).toBe(1);
  ev(g, 'GAME.mut.time.advanceDays(3)');
  expect(ev(g, 'GAME.sel.brandMemberLink().totals.settleDays')).toBe(days1);
});

test('等级互认与积分比例：降一档认权益成本更低、复购增幅更小，积分打折入账更少；定错档位/比例整笔拒绝不动', () => {
  const g = newGame(5000000, true);
  const id = accept(g);
  ev(g, `GAME.mut.brands.setBrandMemberLink('${id}', true); GAME.mut.brands.setMemberLink({ enabled: true });`);
  const samePlan = ev(g, 'GAME.mut.brands.memberLinkPreview()');
  const sameRep = ev(g, `GAME.sel.brandMemberRepurchaseFactor('${id}')`);
  expect(ev(g, `GAME.mut.brands.setMemberLink({ tierMapMode: 'down1' }).ok`)).toBe(true);
  const downPlan = ev(g, 'GAME.mut.brands.memberLinkPreview()');
  expect(downPlan.concessionRate).toBeLessThan(samePlan.concessionRate);
  expect(downPlan.discountCost).toBeLessThan(samePlan.discountCost);
  expect(ev(g, `GAME.sel.brandMemberRepurchaseFactor('${id}')`)).toBeLessThan(sameRep);
  expect(ev(g, 'GAME.sel.brandMemberLink().tierMap.black')).toBe('gold');
  // 积分比例减半，新发积分约减半
  expect(ev(g, 'GAME.mut.brands.setMemberLink({ pointsRate: 0.5 }).ok')).toBe(true);
  const halfPlan = ev(g, 'GAME.mut.brands.memberLinkPreview()');
  expect(halfPlan.pointsIssued).toBeLessThan(downPlan.pointsIssued * 0.6);
  // 自定义档位
  expect(ev(g, `GAME.mut.brands.setMemberLink({ tierMap: { normal: 'normal', silver: 'silver', gold: 'gold', black: 'gold' } }).ok`)).toBe(true);
  expect(ev(g, 'GAME.sel.brandMemberLink().tierMapMode')).toBe('custom');
  // 定错整笔拒绝、原设置不动
  const snap = JSON.stringify(ev(g, 'GAME.state.brands.memberLink'));
  expect(ev(g, `GAME.mut.brands.setMemberLink({ tierMapMode: 'up2' }).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.brands.setMemberLink({ tierMap: { normal: 'normal', silver: 'silver', gold: 'gold' } }).ok`)).toBe(false);
  expect(ev(g, 'GAME.mut.brands.setMemberLink({ pointsRate: 2 }).ok')).toBe(false);
  expect(ev(g, 'GAME.mut.brands.setMemberLink({ pointsRate: 0.1 }).ok')).toBe(false);
  expect(JSON.stringify(ev(g, 'GAME.state.brands.memberLink'))).toBe(snap);
  // 没开店的牌子不能加入互通
  const hid = ev(g, 'GAME.mut.brands.headCandidates(20)[0].id');
  const p = ev(g, `GAME.mut.brands.propose({ kind: '烘焙', name: '麦田初醒', hostStoreId: 1, headEmpId: ${hid}, budget: 60000 })`);
  const join = ev(g, `GAME.mut.brands.setBrandMemberLink('${p.brand.id}', true)`);
  expect(join.ok).toBe(false);
  expect(join.reason).toContain('还没开店');
});

test('互通现金不够整天不结：记没结成的账，现金与积分都不动', () => {
  const g = newGame(5000000, true);
  const id = accept(g);
  ev(g, 'GAME.mut.member.pointsIssue(1000000, {})');
  ev(g, `GAME.mut.brands.setBrandMemberLink('${id}', true); GAME.mut.brands.setMemberLink({ enabled: true });`);
  ev(g, 'GAME.state.money.cash = 0; GAME.state.brands.memberLink.lastDay = 213');
  const liability0 = ev(g, 'GAME.sel.pointsLiability()');
  const r = ev(g, 'GAME.mut.brands.settleMemberLink(214)');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金不够');
  expect(cash(g)).toBe(0);
  expect(ev(g, 'GAME.sel.pointsLiability()')).toBe(liability0);
  const ledger = ev(g, 'GAME.state.brands.memberLink.ledger');
  expect(ledger[ledger.length - 1].type).toBe('没结成');
  expect(ev(g, 'GAME.sel.brandMemberLink().totals.settleDays')).toBe(0);
});

test('牌子组合：同城同类抢客、不同类顺带、共用中央厨房与会员互通帮衬，每牌净影响与组合近况可查，选址按点位城市算', () => {
  const g = newGame(5000000, true);
  // 老广记（粤菜=正餐）与行无疆同在广州同类抢客；青禾茶饮不同类顺带
  ev(g, `GAME.state.stores.list.push(
    { id: 103, name: '青禾茶饮·天河店', city: '广州', zone: '体育西', kind: '茶饮', revenue: 4000, profit: 400, health: 85, rating: 4.4, staff: 8, status: '营业中' });`);
  const aId = accept(g, { storeIds: [101], storeCount: 1 });
  ev(g, 'GAME.sel.storeById(101).city = "广州"; GAME.sel.storeById(101).zone = "越秀";');
  const bId = accept(g, {
    brandId: 'acq-qh', name: '青禾茶饮', kind: '茶饮', storeIds: [103], storeCount: 1,
    keyPeople: ['青禾茶饮店长'],
  });
  let rep = ev(g, 'GAME.sel.brandPortfolio()');
  const pairMainA = rep.pairs.find(p => [p.a, p.b].includes('main') && [p.a, p.b].includes(aId));
  expect(pairMainA.effect).toBeLessThan(0);
  expect(pairMainA.lines.join('')).toContain('抢客');
  const pairMainB = rep.pairs.find(p => [p.a, p.b].includes('main') && [p.a, p.b].includes(bId));
  expect(pairMainB.effect).toBeGreaterThan(0);
  expect(pairMainB.lines.join('')).toContain('顺带');
  for (const x of rep.brands) {
    expect(x.factor).toBeGreaterThanOrEqual(0.88);
    expect(x.factor).toBeLessThanOrEqual(1.10);
  }
  expect(rep.lines.join('')).toContain('摆在一起');
  // 中央厨房真覆盖 + 会员互通，帮衬再多一截
  const before = rep.brands.find(x => x.brandId === bId).factor;
  ev(g, 'GAME.sel.kitchenCoverage = () => ({ kitchenId: "k1" });');
  ev(g, `GAME.mut.brands.setBrandMemberLink('${aId}', true);
         GAME.mut.brands.setBrandMemberLink('${bId}', true);
         GAME.mut.brands.setMemberLink({ enabled: true });`);
  rep = ev(g, 'GAME.sel.brandPortfolio()');
  expect(rep.lines.join('')).toContain('中央厨房');
  expect(rep.lines.join('')).toContain('会员卡互通');
  expect(rep.brands.find(x => x.brandId === bId).factor).toBeGreaterThan(before);
  expect(ev(g, `GAME.sel.brandPortfolioFactor('${bId}')`)).toBe(rep.brands.find(x => x.brandId === bId).factor);
  // 选址点位城市口径：茶饮在广州有不同类自家牌子顺带；正餐牌子在广州同类抢客净负
  expect(ev(g, `GAME.mut.brands.portfolioReport().brands.length`)).toBe(3);
  const siteB = ev(g, `brandSitePortfolioFactor('${bId}', '广州')`);
  const siteA = ev(g, `brandSitePortfolioFactor('${aId}', '广州')`);
  expect(siteB).toBeGreaterThan(1);
  expect(siteA).toBeLessThan(1);
  expect(ev(g, `brandSitePortfolioFactor('${bId}', '成都')`)).toBe(1);
});

test('界面：中心页有家底列、组合近况、会员互通开关与营销入口，文案只写游戏世界的事', () => {
  const g = newGame(5000000, true);
  const id = accept(g);
  ev(g, `GAME.mut.brands.setBrandMemberLink('${id}', true)`);
  const html = ev(g, `var el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    brandsCenterHome(el, null, null); el.innerHTML;`);
  expect(html).toContain('知名度 / 美誉度');
  expect(html).toContain('几个牌子摆在一起');
  expect(html).toContain('会员卡几个牌子通用');
  expect(html).toContain('投一笔营销');
  expect(html).toContain('开会员互通');
  expect(html).toContain('退出会员互通');
  expect(html).toContain('同级互认');
  for (const bad of ['架构', 'GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM',
    '模型口径', '内部模型', '指挥中心', '工作台皮肤', '系数', '接口', '演算']) {
    expect(html).not.toContain(bad);
  }
});
