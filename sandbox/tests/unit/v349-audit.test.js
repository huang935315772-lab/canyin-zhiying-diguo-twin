/* twin v3.49 全面深查回归：进建筑不卡死、租约不多收一月、
 * 房产清洗防造钱、集团房产进资产负债表、带房贷不互转、
 * 收租失败不推进、挂牌物业费照扣、抵押标记精确、原型键
 * 防护、图册复用与索引、界面深优六卡。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
function freshProp() {
  const g = createGame();
  load(g, 'property-ops348.js');
  ev(g, `GAME.state.money.cash = 60000000;
  GAME.state.capital = { accounts: { founder: { bankC: 2000000000 }, corp: {} } };
  GAME.state.founderLife = { seq: 10, ledger: [], relatedWarnings: [], assets: [
    { id: 'seed-home', catalogId: null, kind: 'house', name: '自住房', buyDay: 1,
      buyPriceC: 420000000, valueC: 420000000, monthCostC: 120000, status: '持有',
      sellDays: 60, rentC: 0, mortgageDebtId: 'seed-mortgage', listDay: null,
      sellDueDay: null, sellPriceC: null } ] };`);
  return g;
}
const adv = (g, n) => ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`);

test('租约总收款=月租×月数，到期那天不多收一月', () => {
  const g = freshProp();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  J(g, `property348LeaseOut('${buy.id}', 0, { termMonths: 6 })`);
  adv(g, 7); J(g, 'property348Tick()'); // 签约首月
  const cashAfterSign = ev(g, 'GAME.state.money.cash');
  adv(g, 180); J(g, 'property348Tick()'); // 一口气快进到租约到期后
  const v = J(g, 'property348View()');
  expect(v.stats.rentCollectedYuan).toBe(8300 * 6);
  expect(ev(g, 'GAME.state.money.cash')).toBeLessThan(cashAfterSign + 8300 * 5);
});

test('清洗防造钱：估值封顶三倍、楼层按类型截断、用途校验、flId去重、seq取最大', () => {
  const g = freshProp();
  ev(g, `GAME.state.founderLife.assets.push(
    { id: 'fa-pr348-9', catalogId: 'prop348-shop', kind: 'house', name: '个人商铺',
      buyDay: 1, buyPriceC: 198000000, valueC: 198000000, monthCostC: 150000,
      status: '持有', sellDays: 75, rentC: 0, mortgageDebtId: null });
  GAME.state.cross.property348 = { v: 1, seq: 1, props: {
    'pr348-3': { type: 'shop', owner: 'group', flId: null, name: '坏档商铺', buyDay: 1,
      valueYuan: 999999999, monthCostYuan: 999999, status: '持有', condition: 100,
      arrearsYuan: 0, nextUpkeepDay: null,
      floors: Array.from({length: 20}, () => ({ use: 'home', tenant: null, listing: null })) },
    'pr348-4': { type: 'shop', owner: 'personal', flId: 'fa-pr348-9', name: '个人商铺',
      buyDay: 1, status: '持有', condition: 100, arrearsYuan: 0,
      floors: [{ use: 'retail', tenant: null, listing: null }] },
    'pr348-5': { type: 'shop', owner: 'personal', flId: 'fa-pr348-9', name: '重复商铺',
      buyDay: 1, status: '持有', condition: 100, arrearsYuan: 0,
      floors: [{ use: 'retail', tenant: null, listing: null }] }
  }, relatedOpen: [], stats: {}, log: [] };`);
  const v = J(g, 'property348View()');
  const bad = v.props.find(p => p.id === 'pr348-3');
  expect(bad.valueYuan).toBe(1980000 * 3);
  expect(bad.floors.length).toBe(1);
  expect(bad.floors[0].use).toBe('retail'); // 商铺不能住人，改回首选
  expect(v.props.filter(p => p.name.includes('个人商铺') || p.name.includes('重复')).length).toBe(1);
  expect(ev(g, 'property348Restore(GAME.state.cross.property348); GAME.state.cross.property348.seq')).toBeGreaterThanOrEqual(9);
});

test('带房贷个人住宅互转拒绝，钱一分不动', () => {
  const g = freshProp();
  const before = ev(g, 'GAME.state.money.cash');
  const r = J(g, `property348Transfer('fl:seed-home', 'group', {})`);
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('房贷');
  expect(ev(g, 'GAME.state.money.cash')).toBe(before);
});

test('收租入账失败不推进收租日并记应收', () => {
  const g = freshProp();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  J(g, `property348LeaseOut('${buy.id}', 0, {})`);
  adv(g, 7);
  ev(g, `GAME.mut.money.earn = function () { return false; };`);
  J(g, 'property348Tick()');
  const p = J(g, 'property348View()').props.find(x => x.id === buy.id);
  expect(p.rentDueYuan).toBe(8300);
  expect(p.floors[0].tenant.nextRentDay).toBe(ev(g, 'GAME.state.time.day'));
  expect(J(g, 'property348View()').log[0].text).toContain('还没进账');
});

test('挂牌期间物业费照扣，成交结清欠费', () => {
  const g = freshProp();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  const sell = J(g, `property348Sell('${buy.id}', {})`);
  expect(sell.ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 0;'); // 物业费付不出，先欠着
  adv(g, 31); J(g, 'property348Tick()');
  let p = J(g, 'property348View()').props.find(x => x.id === buy.id);
  expect(p.arrearsYuan).toBe(1500);
  adv(g, 60); J(g, 'property348Tick()'); // 挂牌到期成交
  expect(ev(g, 'GAME.state.money.cash')).toBe(sell.priceYuan - 4500); // 挂牌期间三期物业费都欠着，成交一并结清
});

test('抵押标记：已取消不活跃，按申请号精确核对', () => {
  const g = freshProp();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  ev(g, `GAME.state.bank = { mainBankId: 'b1', applications: [
      { id: 'app-other', status: '审批中', collateral: { type: 'property348:${buy.id}' } },
      { id: 'app-mine', status: '已取消', collateral: { type: 'property348:${buy.id}' } } ],
    bankLoans: [] };
  GAME.state.cross.property348.props['${buy.id}'].mortgage =
    { bankId: 'b1', amountYuan: 500000, day: GAME.state.time.day, appId: 'app-mine' };`);
  const r = J(g, `property348Sell('${buy.id}', { urgent: true })`);
  expect(r.ok).toBe(true); // 自己的申请已取消，别人的申请不算这处房的押
});

test('集团房产估值进资产负债表，个人房产不进', () => {
  const g = freshProp();
  load(g, 'fin3-ops.js');
  J(g, `property348Buy('shop', 'group', {})`);
  const bs = J(g, 'fin3BalanceSheet()');
  const row = bs.assetRows.find(r => r.key === 'groupProperty');
  expect(row).toBeTruthy();
  expect(row.amount).toBe(1980000);
  expect(bs.check.balanced).toBe(true);
});

test('房产卡按钮带真id、确认与无障碍齐全', () => {
  const g = freshProp();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  const html = ev(g, 'property348CardHTML()');
  expect(html).toContain(`data-property348-lease="${buy.id}"`);
  expect(html).toContain('id="property348Card"');
  expect(html).toContain('aria-label="挑一类房产"');
  expect(html).toContain('property348-danger');
  const src = fs.readFileSync(path.join(SB, 'property-ops348.js'), 'utf8');
  expect(src).toContain('_pr348Busy');
  expect(src).toContain("role=\"status\" aria-live=\"polite\"");
});

test('停业店进店入口拦下；关门回地图原位只认同一栋', () => {
  const g = createGame();
  load(g, 'scene3d-entry-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '开着的店', city: '广州', status: '营业中', lat: 23.1, lng: 113.2 },
    { id: 2, name: '关着的店', city: '广州', status: '停业', lat: 23.1, lng: 113.2 } ];
  GAME.state.founderLife = { assets: [] };`);
  expect(J(g, `scene3d346Enter('store', 2, null)`).ok).toBe(false);
  expect(J(g, `scene3d346Enter('store', 1, { center: [113.2, 23.1], zoom: 14 })`).ok).toBe(true);
  expect(ev(g, `scene3d346ExitIfInside('hq', 'hq')`)).toBe(false);
  expect(ev(g, `scene3d346ExitIfInside('store', 1)`)).toBe(true);
  expect(ev(g, 'scene3d346Inside()')).toBeNull();
});

test('房产外观新类型映射、原型键不骗、实例成批释放', () => {
  const g = createGame();
  load(g, 'property3d348.js');
  expect(J(g, `property348Of({ id: 'x', catalogId: 'prop348-office', name: '写字楼整层', status: '持有' })`).type).toBe('office');
  expect(J(g, `property348Of({ id: 'y', catalogId: 'prop348-complex', name: '综合体份额', status: '持有' })`).type).toBe('complex');
  expect(J(g, `property348Of({ id: 'z', catalogId: '__proto__', name: '坏档', status: '持有' })`).type).toBe('seed');
  let disposed = 0;
  ev(g, `globalThis.__grp = { parent: null, traverse: function (fn) {
    fn({ isInstancedMesh: true, dispose: function () { globalThis.__disposed = (globalThis.__disposed || 0) + 1; },
      geometry: { dispose: function () {} }, material: { dispose: function () {} } });
  } };`);
  expect(ev(g, 'property348Dispose(globalThis.__grp)')).toBe(true);
  expect(ev(g, 'globalThis.__disposed')).toBe(1);
});

test('图册编号索引与总览复用同一份摆法清单', () => {
  const g = createGame();
  const src = fs.readFileSync(path.join(SB, 'assetlib348.js'), 'utf8');
  expect(src).toContain('_al348EntryCache');
  expect(src).toContain('assetlib348LoadPlan(sel ? { focusStoreId: sel.storeId } : {}, all)');
  expect(src).not.toContain('neighbor.sourceText');
  expect(src).not.toContain('派生一份');
});

test('界面深优六卡与顶栏、文案旧词清掉', () => {
  const cssSrc = fs.readFileSync(path.join(SB, 'ui-deep-v349.js'), 'utf8');
  for (const r of ['#orgReportCard', '#delegate347Card', '#scene3d346Box',
    '#assetlib348Box', '#property348Card', '#property3d348Card',
    '#decor3dRoot', '#hqDecorRoot', '#homeDecorRoot']) {
    expect(cssSrc).toContain(r);
  }
  expect(cssSrc).toContain('prefers-reduced-motion');
  expect(cssSrc).toContain('min-height:44px');
  const decor = fs.readFileSync(path.join(SB, 'storeops/decor3d.js'), 'utf8');
  expect(decor).not.toContain('3D漫游');
  expect(decor).not.toContain('按 Esc 回店里');
  expect(decor).not.toContain('按总部人数派生');
  const home = fs.readFileSync(path.join(SB, 'founder/home3d.js'), 'utf8');
  expect(home).not.toContain('3D漫游');
  for (const [f, bad] of [['org-region-ops.js', '派生摆数'],
    ['customer/customers.js', '派生面孔'], ['store-crew-ops.js', '摊算'],
    ['delivery-center.js', '本店配送工作台']]) {
    expect(fs.readFileSync(path.join(SB, f), 'utf8')).not.toContain(bad);
  }
});
