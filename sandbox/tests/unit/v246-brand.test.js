/* v2.46 品牌深化二期：招牌值多少钱（按一年生意/知名度美誉度/
 * 门店与加盟规模折价、走势按日记、只读不入账不叠加公司价钱）、
 * 子品牌一览（定位/价位带/门店归属、抢客与顺带分开且与组合
 * 近况同账）、关停子品牌（赔付安置/收尾/授权赔偿真花钱、店真
 * 退出）、合并子品牌（换招牌真花钱、店账家底并过去）、品牌
 * 授权（授权费分成真到账、保证金押着不算收入、品控巡检真花
 * 钱、再不过收回招牌、到期退保证金/续约，与加盟分开不双计）。
 * 加载方式同 v229-brands.test.js。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
function newGame(cashAmt = 5000000) {
  const g = createGame();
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

test('开局零变化：只有行无疆、招牌价钱只读展示不入账、没有授权、子品牌一览只有一行', () => {
  const g = newGame();
  const cash0 = cash(g);
  const v = ev(g, `GAME.sel.brandValue('main')`);
  expect(v.value).toBeGreaterThan(0);
  expect(v.displayOnly).toBe(true);
  expect(v.countedInEnterpriseValue).toBe(false);
  // 101/102 还没接纳、无品牌归属，按既有口径归行无疆
  expect(v.annualRevenue).toBe((5200 + 6100 + 6100 + 5800) * 365);
  expect(v.storeCount).toBe(4);
  expect(v.franchiseCount).toBe(0);
  expect(v.licenseCount).toBe(0);
  expect(v.lines.join('')).toContain('不叠加');
  expect(v.lines.join('')).toContain('不算两遍');
  const rep = ev(g, 'GAME.sel.brandValueReport()');
  expect(rep.brands).toHaveLength(1);
  expect(rep.total).toBe(v.value);
  expect(rep.countedInEnterpriseValue).toBe(false);
  expect(ev(g, 'GAME.sel.brandLicenses().licenses')).toHaveLength(0);
  expect(ev(g, 'GAME.sel.brandMatrix().brands')).toHaveLength(1);
  expect(cash(g)).toBe(cash0); // 看价钱不花钱不入账
});

test('招牌价钱随生意/口碑/门店/加盟规模变，走势按日记且同日重复推进不重记', () => {
  const g = newGame();
  const id = accept(g);
  const v0 = ev(g, `GAME.sel.brandValue('${id}')`);
  expect(v0.storeCount).toBe(2);
  // 营收翻倍 + 口碑拉高，价钱明显涨
  ev(g, `GAME.sel.storeById(101).revenue = 12200; GAME.sel.storeById(102).revenue = 11600;
         var a = GAME.sel.brandById('${id}').asset; a.awareness = 85; a.reputation = 88;`);
  const v1 = ev(g, `GAME.sel.brandValue('${id}')`);
  expect(v1.value).toBeGreaterThan(v0.value * 1.8);
  expect(v1.royaltyRate).toBeGreaterThan(v0.royaltyRate);
  // 加盟店越多招牌越值钱（加盟店归行无疆，子品牌不沾光）
  const main0 = ev(g, `GAME.sel.brandValue('main')`);
  ev(g, `GAME.state.franchise = { stores: [
    { id: 'FRS1', state: '营业中', city: '广州' }, { id: 'FRS2', state: '营业中', city: '深圳' },
    { id: 'FRS3', state: '已摘牌', city: '广州', terminatedDay: 200 } ] };`);
  const main1 = ev(g, `GAME.sel.brandValue('main')`);
  expect(main1.franchiseCount).toBe(2); // 已摘牌的不算
  expect(main1.value).toBeGreaterThan(main0.value);
  expect(ev(g, `GAME.sel.brandValue('${id}').franchiseCount`)).toBe(0);
  // 走势：推进 10 天多出走势点，同日重复 tick 不重记
  ev(g, 'GAME.mut.time.advanceDays(10)');
  const hist = brand(g, id).valueHistory;
  expect(hist.length).toBeGreaterThan(5);
  expect(hist[hist.length - 1].day).toBe(ev(g, 'GAME.state.time.day'));
  const snap = JSON.stringify(hist);
  ev(g, 'GAME.mut.brands.v246Tick(GAME.state.time.day); GAME.mut.brands.dayTick(GAME.state.time.day)');
  expect(JSON.stringify(brand(g, id).valueHistory)).toBe(snap);
  const view = ev(g, `GAME.sel.brandValue('${id}')`);
  expect(view.history.length).toBeGreaterThan(5);
  expect(view.history[view.history.length - 1].value).toBe(view.value);
});

test('旧档懒补齐：没有走势/授权字段的旧档补今天一个点与空授权账，不造历史不造合同', () => {
  const g = newGame();
  ev(g, `GAME.state.brands = { seq: 2, _day: 214, list: [
    { id: 'main', name: '行无疆', stage: 'mature', source: 'main' },
    { id: 'b2', name: '老广记', kind: '粤菜', stage: 'replicate', source: 'acquired',
      budget: { approved: 240000, spent: 180000, stageCap: 240000, ledger: [] }, storeIds: [101, 102] }
  ] };`);
  const cash0 = cash(g);
  const list = ev(g, 'GAME.sel.brandList()');
  expect(list).toHaveLength(2);
  expect(brand(g, 'main').valueHistory).toHaveLength(1);
  expect(brand(g, 'b2').valueHistory).toHaveLength(1);
  expect(brand(g, 'b2').mergedInto).toBeNull();
  expect(ev(g, 'GAME.state.brands.licenses')).toEqual([]);
  expect(ev(g, 'GAME.sel.brandLicenses().totals.active')).toBe(0);
  expect(ev(g, `GAME.sel.brandValue('b2').value`)).toBeGreaterThan(0);
  expect(cash(g)).toBe(cash0);
  ev(g, 'GAME.mut.time.advanceDays(3)');
  expect(brand(g, 'b2').valueHistory.length).toBeGreaterThan(1);
});

test('子品牌一览：定位/价位带/门店归属摆齐，抢客与顺带分开且净影响与组合近况对得上', () => {
  const g = newGame();
  ev(g, `GAME.state.stores.list.push(
    { id: 103, name: '青禾茶饮·天河店', city: '广州', zone: '体育西', kind: '茶饮', revenue: 4000, profit: 400, health: 85, rating: 4.4, staff: 8, status: '营业中' });`);
  const aId = accept(g, { storeIds: [101], storeCount: 1 });
  ev(g, 'GAME.sel.storeById(101).city = "广州"; GAME.sel.storeById(101).zone = "越秀";');
  const bId = accept(g, {
    brandId: 'acq-qh', name: '青禾茶饮', kind: '茶饮', positioning: '下午茶小店', priceIdx: 0.9,
    storeIds: [103], storeCount: 1, keyPeople: ['青禾茶饮店长'],
  });
  const m = ev(g, 'GAME.sel.brandMatrix()');
  expect(m.brands).toHaveLength(3);
  const main = m.brands.find(x => x.brandId === 'main');
  const a = m.brands.find(x => x.brandId === aId);
  const b = m.brands.find(x => x.brandId === bId);
  expect(a.positioning).toContain('社区店');
  expect(a.priceBand.label).toBe('中档');
  expect(b.priceBand.low).toBe(14); // 茶饮 15–25 按 priceIdx 0.9 挪
  expect(b.stores.map(s => s.name)).toEqual(['青禾茶饮·天河店']);
  expect(main.cannibalEffect).toBeLessThan(0); // 与老广记同城同为正餐抢客
  expect(main.synergyEffect).toBeGreaterThan(0); // 与茶饮同城不同类顺带
  expect(b.cannibalEffect).toBe(0);
  expect(b.synergyEffect).toBeGreaterThan(0);
  // 净影响与组合近况同一笔账
  const portfolio = ev(g, 'GAME.sel.brandPortfolio()');
  for (const row of m.brands) {
    const p = portfolio.brands.find(x => x.brandId === row.brandId);
    expect(row.factor).toBe(p.factor);
    expect(Math.abs(1 + row.cannibalEffect + row.synergyEffect - row.factor)).toBeLessThan(0.0002);
  }
  expect(a.lines.join('')).toContain('抢走');
  expect(b.lines.join('')).toContain('顺带');
});

test('关停子品牌：预检纯读，执行赔付安置收尾真花钱、店真退出、招牌停牌；钱不够整笔不动', () => {
  const g = newGame();
  const id = accept(g);
  ev(g, `GAME.mut.brands.allocateBudget('${id}', 100000)`);
  const cash0 = cash(g);
  const pv = ev(g, `GAME.sel.brandShutdownPreview('${id}')`);
  expect(pv.ok).toBe(true);
  expect(pv.storeCount).toBe(2);
  expect(pv.penalty).toBeGreaterThan(0);
  expect(pv.severance).toBe(19 * 4800);
  expect(pv.netCost).toBe(pv.gross - pv.recovery);
  expect(cash(g)).toBe(cash0); // 预检纯读
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(4);
  const total0 = ev(g, 'GAME.state.stores.total');
  const r = ev(g, `GAME.mut.brands.shutdownBrand('${id}')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - r.fromCash);
  expect(r.fromBrandAccount).toBe(Math.min(pv.gross, 100000));
  const b = brand(g, id);
  expect(b.stage).toBe('closed');
  expect(b.closedDay).toBe(ev(g, 'GAME.state.time.day'));
  expect(b.storeIds).toEqual([]);
  expect(b.budget.ledger.some(e => e.type === '关停租约违约金')).toBe(true);
  expect(b.budget.ledger.some(e => e.type === '招牌收尾')).toBe(true);
  expect(b.budget.ledger.some(e => e.type === '关停设备回收')).toBe(true);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(2);
  expect(ev(g, 'GAME.state.stores.total')).toBe(total0 - 2);
  expect(r.transferred + r.released).toBe(19);
  expect(ev(g, `GAME.sel.brandValue('${id}').value`)).toBeLessThan(pv.gross); // 停牌只剩商标价
  // 重复关停 / 关停行无疆拒绝
  expect(ev(g, `GAME.mut.brands.shutdownBrand('${id}').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.brands.shutdownBrand('main').reason`)).toContain('当家招牌');

  // 钱不够整笔不动
  const g2 = newGame(1000);
  const id2 = accept(g2);
  const snap = JSON.stringify(brand(g2, id2).budget);
  const r2 = ev(g2, `GAME.mut.brands.shutdownBrand('${id2}')`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('还差');
  expect(cash(g2)).toBe(1000);
  expect(JSON.stringify(brand(g2, id2).budget)).toBe(snap);
  expect(ev(g2, 'GAME.state.stores.list.length')).toBe(4);
  expect(brand(g2, id2).stage).not.toBe('closed');
});

test('合并子品牌：换招牌真花钱、店与账与家底并过去、原招牌停用；拒绝条件零副作用', () => {
  const g = newGame();
  const id = accept(g);
  ev(g, `GAME.mut.brands.allocateBudget('${id}', 200000)`);
  const cash0 = cash(g);
  const pv = ev(g, `GAME.sel.brandMergePreview('${id}', 'main')`);
  expect(pv.ok).toBe(true);
  expect(pv.totalCost).toBe(2 * 25000 + 2 * 8000 + 10000);
  expect(cash(g)).toBe(cash0);
  const r = ev(g, `GAME.mut.brands.mergeBrand('${id}', 'main')`);
  expect(r.ok).toBe(true);
  expect(r.storeCount).toBe(4);
  // 品牌账出合并费，余钱回集团现金
  expect(cash(g)).toBe(cash0 - r.fromCash + r.cashBack);
  expect(r.cashBack).toBe(200000 - pv.totalCost);
  const names = ev(g, 'GAME.state.stores.list.map(s => s.name)');
  expect(names).toContain('行无疆·海岸城店');
  expect(names).toContain('行无疆·福田中心店');
  expect(ev(g, `GAME.sel.brandStoreCount('main')`)).toBe(4);
  const from = brand(g, id);
  expect(from.stage).toBe('closed');
  expect(from.mergedInto).toBe('main');
  expect(from.budget.funded).toBe(0);
  expect(from.budget.ledger.some(e => e.type === '合并换招牌')).toBe(true);
  // 拒绝：行无疆并出、同牌合并、已停牌再并
  expect(ev(g, `GAME.mut.brands.mergeBrand('main', '${id}').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.brands.mergeBrand('${id}', '${id}').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.brands.mergeBrand('${id}', 'main').ok`)).toBe(false);

  // 子品牌并进子品牌：账并过去不回现金
  const g2 = newGame();
  ev(g2, `GAME.state.stores.list.push(
    { id: 103, name: '青禾茶饮·天河店', city: '广州', zone: '体育西', kind: '茶饮', revenue: 4000, profit: 400, health: 85, rating: 4.4, staff: 8, status: '营业中' },
    { id: 104, name: '青禾茶饮·海珠店', city: '广州', zone: '江南西', kind: '茶饮', revenue: 3800, profit: 380, health: 86, rating: 4.5, staff: 8, status: '营业中' });`);
  const aId = accept(g2);
  const bId = accept(g2, {
    brandId: 'acq-qh', name: '青禾茶饮', kind: '茶饮', storeIds: [103, 104], storeCount: 2,
    keyPeople: ['青禾茶饮店长'],
  });
  ev(g2, `GAME.mut.brands.allocateBudget('${aId}', 300000)`);
  const cash2 = cash(g2);
  const r2 = ev(g2, `GAME.mut.brands.mergeBrand('${aId}', '${bId}')`);
  expect(r2.ok).toBe(true);
  expect(r2.cashBack).toBe(0);
  expect(cash(g2)).toBe(cash2 - r2.fromCash);
  expect(ev(g2, `GAME.sel.brandStoreCount('${bId}')`)).toBe(4);
  expect(brand(g2, bId).budget.funded).toBe(300000);
  expect(brand(g2, bId).budget.ledger.some(e => e.type === '合并并入')).toBe(true);
  expect(ev(g2, 'GAME.state.stores.list.map(s => s.name)')).toContain('青禾茶饮·海岸城店');
});

test('品牌授权签约：授权费与保证金真到账、保证金不算收入、不进加盟账；重复/同城/不够格拒绝', () => {
  const g = newGame();
  const id = accept(g);
  const cands = ev(g, `GAME.sel.brandLicenseCandidates('${id}')`);
  expect(cands.length).toBeGreaterThan(3);
  expect(cands[0].lines.join('')).toContain('授权费');
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.licenseSign('${id}', '${cands[0].candidateId}')`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 + r.upfrontFee + r.deposit);
  const view = ev(g, 'GAME.sel.brandLicenses()');
  expect(view.totals.active).toBe(1);
  expect(view.totals.fee).toBe(r.upfrontFee);
  expect(view.totals.depositHeld).toBe(r.deposit);
  expect(view.totals.royalty).toBe(0);
  expect(view.lines.join('')).toContain('不算加盟店');
  // 不进加盟账、不算加盟店，招牌价钱里授权与加盟分开列
  expect(ev(g, 'GAME.state.franchise')).toBeFalsy();
  const v = ev(g, `GAME.sel.brandValue('${id}')`);
  expect(v.licenseCount).toBe(1);
  expect(v.franchiseCount).toBe(0);
  // 同一家/同一座城市不再借第二份
  expect(ev(g, `GAME.mut.brands.licenseSign('${id}', '${cands[0].candidateId}').ok`)).toBe(false);
  const sameCity = cands.find(c => c.city === cands[0].city && c.candidateId !== cands[0].candidateId);
  if (sameCity) expect(ev(g, `GAME.mut.brands.licenseSign('${id}', '${sameCity.candidateId}').ok`)).toBe(false);
  // 不够格：试点新牌子借不出去
  const hid = ev(g, 'GAME.mut.brands.headCandidates(20)[0].id');
  const p = ev(g, `GAME.mut.brands.propose({ kind: '茶饮', name: '青禾茶饮', hostStoreId: 1, headEmpId: ${hid}, budget: 60000 })`);
  const no = ev(g, `GAME.mut.brands.licenseSign('${p.brand.id}', 'cand-1')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('借');
});

test('授权分成与巡检：30 天分成真到账不双结，90 天巡检真花钱并留记录', () => {
  const g = newGame();
  const id = accept(g);
  const cand = ev(g, `GAME.sel.brandLicenseCandidates('main')[0]`);
  const r = ev(g, `GAME.mut.brands.licenseSign('main', '${cand.candidateId}')`);
  expect(r.ok).toBe(true);
  const licId = r.license.id;
  const cash0 = cash(g);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  const lic = ev(g, `GAME.state.brands.licenses.find(l => l.id === '${licId}')`);
  expect(lic.totals.royalty).toBeGreaterThan(0);
  expect(lic.accruedRoyalty).toBeLessThan(lic.totals.royalty);
  expect(lic.ledger.some(e => e.type === '分成到账')).toBe(true);
  // 现金只多了分成（这期间没有别的品牌账动作；门店日结不在本沙箱）
  expect(cash(g)).toBeGreaterThanOrEqual(cash0 + lic.totals.royalty - 1);
  // 同日重复 tick 不双结
  const royalty1 = lic.totals.royalty;
  const cash1 = cash(g);
  ev(g, 'GAME.mut.brands.v246Tick(GAME.state.time.day); GAME.mut.brands.v246Tick(GAME.state.time.day)');
  expect(ev(g, `GAME.state.brands.licenses[0].totals.royalty`)).toBe(royalty1);
  expect(cash(g)).toBe(cash1);
  // 到 90 天自动品控巡检：花钱、留记录
  ev(g, 'GAME.mut.time.advanceDays(60)');
  const lic2 = ev(g, `GAME.state.brands.licenses.find(l => l.id === '${licId}')`);
  expect(lic2.inspectHistory.length).toBeGreaterThanOrEqual(1);
  expect(lic2.ledger.some(e => e.type === '品控巡检' && e.amount === -6000)).toBe(true);
  expect(lic2.totals.royalty).toBeGreaterThan(royalty1);
});

test('品控不过：先警告扣保证金，再不过收回招牌、保证金抵违约金余款退还，分成停结', () => {
  const g = newGame();
  const cand = ev(g, `GAME.sel.brandLicenseCandidates('main')[7]`); // 做事毛糙的那家
  const r = ev(g, `GAME.mut.brands.licenseSign('main', '${cand.candidateId}')`);
  expect(r.ok).toBe(true);
  const licId = r.license.id;
  // 把对方做事底子压到很差，巡检必不过
  ev(g, `var lic = GAME.state.brands.licenses[0]; lic.quality = 30; lic.diligence = 30; lic.lastInspectDay = GAME.state.time.day - 31;`);
  const cash0 = cash(g);
  const i1 = ev(g, `GAME.mut.brands.licenseInspect('${licId}')`);
  expect(i1.ok).toBe(true);
  expect(i1.pass).toBe(false);
  expect(i1.fine).toBe(10000);
  expect(cash(g)).toBe(cash0 - 6000); // 巡检费真花，罚款从押着的保证金扣、不动现金
  let lic = ev(g, 'GAME.state.brands.licenses[0]');
  expect(lic.state).toBe('整改中');
  expect(lic.warnings).toBe(1);
  expect(lic.depositHeld).toBe(r.deposit - 10000);
  // 整改期满复检还不过 → 收回招牌
  ev(g, `GAME.state.brands.licenses[0].lastInspectDay = GAME.state.time.day - 31;`);
  const cash1 = cash(g);
  const i2 = ev(g, `GAME.mut.brands.licenseInspect('${licId}')`);
  expect(i2.ok).toBe(true);
  expect(i2.revoked).toBe(true);
  lic = ev(g, 'GAME.state.brands.licenses[0]');
  expect(lic.state).toBe('已收回');
  expect(lic.depositHeld).toBe(0);
  // 保证金先扣罚款 1 万，剩下全抵违约金（违约金上限 3 万），无余款可退
  expect(lic.totals.penalties).toBe(r.deposit - 10000);
  expect(i2.refund).toBe(0);
  // 现金：巡检费出、保证金余款退、攒下的分成结清
  expect(cash(g)).toBe(cash1 - 6000 - i2.refund + lic.totals.royalty);
  // 收回后不再攒分成、不再巡检
  const royalty = lic.totals.royalty;
  ev(g, 'GAME.mut.time.advanceDays(40)');
  expect(ev(g, 'GAME.state.brands.licenses[0].totals.royalty')).toBe(royalty);
  expect(ev(g, `GAME.mut.brands.licenseInspect('${licId}').ok`)).toBe(false);
  // 做得好好的不能单方面收回
  const cand2 = ev(g, `GAME.sel.brandLicenseCandidates('main')[0]`);
  const r2 = ev(g, `GAME.mut.brands.licenseSign('main', '${cand2.candidateId}')`);
  expect(ev(g, `GAME.mut.brands.licenseRevoke('${r2.license.id}').reason`)).toContain('做得好好的');
});

test('授权到期退保证金、续约收续约费延长合同；关停带授权的牌子要赔对方并了结', () => {
  const g = newGame();
  const cand = ev(g, `GAME.sel.brandLicenseCandidates('main')[0]`);
  const r = ev(g, `GAME.mut.brands.licenseSign('main', '${cand.candidateId}')`);
  const licId = r.license.id;
  // 续约太早拒绝；临近到期可续
  expect(ev(g, `GAME.mut.brands.licenseRenew('${licId}').ok`)).toBe(false);
  ev(g, `GAME.state.brands.licenses[0].endDay = GAME.state.time.day + 60;`);
  const cash0 = cash(g);
  const renew = ev(g, `GAME.mut.brands.licenseRenew('${licId}')`);
  expect(renew.ok).toBe(true);
  expect(renew.fee).toBe(Math.round(r.upfrontFee * 0.5));
  expect(cash(g)).toBe(cash0 + renew.fee);
  expect(renew.endDay).toBe(ev(g, 'GAME.state.time.day') + 60 + 1095);
  // 到期：保证金退还、招牌收回
  ev(g, `var lic = GAME.state.brands.licenses[0];
         lic.endDay = GAME.state.time.day + 2; lic.nextInspectDay = lic.endDay + 90;`);
  const cash1 = cash(g);
  ev(g, 'GAME.mut.time.advanceDays(3)');
  const lic = ev(g, 'GAME.state.brands.licenses[0]');
  expect(lic.state).toBe('已到期');
  expect(lic.depositHeld).toBe(0);
  expect(cash(g)).toBeLessThan(cash1); // 保证金退了出去（分成小额到账抵不过）
  expect(lic.ledger.some(e => e.type === '合同到期')).toBe(true);

  // 关停带授权的子品牌：赔偿 + 退保证金 + 授权了结
  const g2 = newGame();
  const id2 = accept(g2);
  const cand2 = ev(g2, `GAME.sel.brandLicenseCandidates('${id2}')[0]`);
  const sign2 = ev(g2, `GAME.mut.brands.licenseSign('${id2}', '${cand2.candidateId}')`);
  expect(sign2.ok).toBe(true);
  const pv = ev(g2, `GAME.sel.brandShutdownPreview('${id2}')`);
  expect(pv.licenses).toHaveLength(1);
  expect(pv.licenseCompensation).toBeGreaterThan(0);
  expect(pv.depositRefunds).toBe(sign2.deposit);
  const cash2 = cash(g2);
  const shut = ev(g2, `GAME.mut.brands.shutdownBrand('${id2}')`);
  expect(shut.ok).toBe(true);
  expect(cash(g2)).toBe(cash2 - shut.fromCash - sign2.deposit);
  const lic2 = ev(g2, 'GAME.state.brands.licenses[0]');
  expect(lic2.state).toBe('随招牌关停了结');
  expect(lic2.depositHeld).toBe(0);
  expect(brand(g2, id2).budget.ledger.some(e => e.type === '授权赔偿')).toBe(true);
});

test('界面：品牌中心页有招牌价钱、子品牌一览、授权入口，文案只写游戏世界的事', () => {
  const g = newGame();
  const id = accept(g);
  const cand = ev(g, `GAME.sel.brandLicenseCandidates('${id}')[0]`);
  ev(g, `GAME.mut.brands.licenseSign('${id}', '${cand.candidateId}')`);
  const html = ev(g, `var el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    brandsCenterHome(el, null, null); el.innerHTML;`);
  expect(html).toContain('招牌值多少钱');
  expect(html).toContain('子品牌一览');
  expect(html).toContain('把招牌授权给别人用');
  expect(html).toContain('关停这个牌子');
  expect(html).toContain('并进这个牌子');
  expect(html).toContain('派人巡检');
  expect(html).toContain('收回招牌');
  expect(html).toContain('不算加盟店');
  expect(html).toContain('经营稳定的社区店');
  for (const bad of ['架构', 'GOAP', 'Utility', '决策引擎', '规则引擎', '状态机', 'LLM',
    '模型口径', '内部模型', '指挥中心', '工作台皮肤', '系数', '接口', '演算', '估值模型']) {
    expect(html).not.toContain(bad);
  }
});
