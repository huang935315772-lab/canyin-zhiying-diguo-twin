/* v2.24 收购品牌复制开店：接纳的牌子（无 firstStore）接同一复制链路。
 * 定案：接手满 30 天开接手后第一家（与首店观察同口径），之后隔 21 天；
 * 健康/评分平均线、3 点位（2 家乡城新商圈+1 异城）、¥180,000 四笔构成
 * 与自有新牌子一致；接手门店按 storeIds 归属并补 brandId；
 * keyPeople 是店长姓名不是花名册 id，集团负责人没定拦截新投入且不进 watch。 */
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
    GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粉面', revenue: 5200, profit: 500, health: 90, rating: 4.6, staff: 12, seats: 54, area: 180, mgr: '马俊杰', status: '营业中' },
      { id: 101, name: '行无疆·海岸城店', city: '深圳', zone: '海岸城', kind: '粤菜', revenue: 6100, profit: 600, health: 84, rating: 4.4, staff: 10, seats: 60, area: 150, mgr: '', status: '营业中', acquiredFrom: '老广记' },
      { id: 102, name: '行无疆·福田中心店', city: '深圳', zone: '福田中心', kind: '粤菜', revenue: 5800, profit: 400, health: 80, rating: 4.3, staff: 9, seats: 54, area: 140, mgr: '', status: '营业中', acquiredFrom: '老广记' }
    ];`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const brand = (g, id) => ev(g, `GAME.sel.brandById('${id}')`);
const gate = (g, id) => ev(g, `GAME.sel.brandCopyGate('${id}')`);
function accept(g, over = {}) {
  const h = Object.assign({
    brandId: 'acq-lgj', name: '老广记', kind: '粤菜', positioning: '经营稳定的社区店',
    priceIdx: 1, quality: 72, segAffinity: {}, storeIds: [101, 102], storeCount: 2,
    recentPL: 1, keyPeople: ['老广记·海岸城店店长', '老广记·福田中心店店长'],
    menuKeep: [], reviewNote: '', earnoutRef: null,
  }, over);
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`);
  if (!r.ok) throw new Error('accept failed: ' + JSON.stringify(r));
  return r.brand.id;
}
function setHead(g, id) {
  const hid = ev(g, `GAME.mut.brands.headCandidates(20, '${id}')[0].id`);
  const r = ev(g, `GAME.mut.brands.setHead('${id}', ${hid})`);
  if (!r.ok) throw new Error('setHead failed: ' + JSON.stringify(r));
  return hid;
}

test('接纳形态：无firstStore、接手店补brandId归属、keyPeople不冒充负责人且不进watch', () => {
  const g = newGame();
  const id = accept(g);
  const b = brand(g, id);
  expect(b.source).toBe('acquired');
  expect(b.stage).toBe('replicate');
  expect(b.firstStore).toBeNull();
  expect(b.headEmpId).toBe('老广记·海岸城店店长'); // 既有接纳口径保留
  expect(b.headSinceDay).toBeNull();
  expect(ev(g, `GAME.sel.brandStores('${id}').length`)).toBe(2);
  expect(ev(g, `GAME.sel.brandStoreCount('${id}')`)).toBe(2);
  expect(ev(g, 'GAME.sel.storeById(101).brandId')).toBe(id);
  // 日推进不会因为店长姓名不在花名册就把牌子打进等负责人
  ev(g, 'GAME.mut.time.advanceDays(3)');
  expect(brand(g, id).stage).toBe('replicate');
  // 但集团负责人没定：复制开店拦截、零副作用
  const gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.lines.join('')).toContain('负责人还没到任');
  const snap = JSON.stringify(brand(g, id));
  const blocked = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
  expect(blocked.ok).toBe(false);
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(3);
});

test('门槛：接手满30天才准再开并明示还差几天；达线后点位2深圳新商圈+1异城、口径复用首店', () => {
  const g = newGame();
  const id = accept(g);
  setHead(g, id);
  let gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.daysLeft).toBe(30);
  expect(gt.lines.join('')).toContain('接手了 0 天');
  expect(gt.lines.join('')).toContain('还差 30 天');
  ev(g, 'GAME.mut.time.advanceDays(29)');
  expect(gate(g, id).daysLeft).toBe(1);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  gt = gate(g, id);
  expect(gt.ok).toBe(true);
  expect(gt.storeCount).toBe(2);
  expect(gt.health).toBe(82); // (84+80)/2 接手店真实平均
  expect(gt.rating).toBe(4.3); // (4.4+4.3)/2
  const sites = ev(g, `GAME.sel.brandCopySites('${id}')`);
  expect(sites).toHaveLength(3);
  expect(sites.filter(s => s.city === '深圳')).toHaveLength(2); // 家乡城=接手门店最多的城市
  expect(sites.filter(s => s.city !== '深圳')).toHaveLength(1);
  for (const s of sites) {
    expect(['海岸城', '福田中心']).not.toContain(s.zone);
    expect(s.area).toBeGreaterThanOrEqual(110); // 粤菜不在业态池，面积基准兜底120±10
    expect(s.area).toBeLessThanOrEqual(130);
    expect(s.rentMonthly).toBe(s.area * 120);
    expect(s.fitOut + s.equipment + s.deposit + s.prep).toBe(180000);
    expect(s.seq).toBe(3);
  }
  // 接手店健康拖低平均也拦
  ev(g, 'GAME.sel.storeById(101).health = 50; GAME.sel.storeById(102).health = 50;');
  gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.lines.join('')).toContain('健康 50');
});

test('再开一家全链路：现金全额补并记批额到账、四笔流水、新店并入、间隔21天、重复点already', () => {
  const g = newGame();
  const id = accept(g);
  setHead(g, id);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  const site = ev(g, `GAME.sel.brandCopySites('${id}')`).find(s => s.city === '深圳');
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.openCopyStore('${id}', '${site.siteId}')`);
  expect(r.ok).toBe(true);
  expect(r.fromBrandAccount).toBe(0); // 收购牌子账上没批过钱
  expect(r.fromCash).toBe(180000);
  expect(cash(g)).toBe(cash0 - 180000);
  const b = brand(g, id);
  expect(b.budget.spent).toBe(180000);
  expect(ev(g, `GAME.sel.brandBudget('${id}').available`)).toBe(0);
  expect(b.frozen).toBe(false);
  const ledger = b.budget.ledger.filter(e => e.type.startsWith('再开一家') && e.type !== '再开一家补款到账');
  expect(ledger.reduce((n, e) => n + e.amount, 0)).toBe(180000);
  expect(r.store.name).toBe(`老广记·${site.zone}店`);
  expect(r.store.brandId).toBe(id);
  expect(r.store.kind).toBe('粤菜');
  expect(ev(g, 'GAME.state.stores.total')).toBe(69);
  expect(ev(g, `GAME.sel.brandStoreCount('${id}')`)).toBe(3);
  expect(b.stage).toBe('replicate');
  expect(b.copyStores).toHaveLength(1);
  expect(b.copyStores[0].seq).toBe(3);
  const again = ev(g, `GAME.mut.brands.openCopyStore('${id}', '${site.siteId}')`);
  expect(again.already).toBe(true);
  expect(cash(g)).toBe(cash0 - 180000);
  // 下一家隔21天
  expect(gate(g, id).daysLeft).toBe(21);
  ev(g, 'GAME.mut.time.advanceDays(21)');
  expect(gate(g, id).ok).toBe(true);
  const r2 = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
  expect(r2.ok).toBe(true);
  expect(r2.storeCount).toBe(4);
});

test('开到5家进scale；资金不足/frozen/假点位拒绝零副作用', () => {
  const g = newGame();
  const id = accept(g);
  setHead(g, id);
  ev(g, 'GAME.mut.time.advanceDays(30)');
  ev(g, 'GAME.state.money.cash = 100000;');
  let gt = gate(g, id);
  expect(gt.ok).toBe(false);
  expect(gt.shortfall).toBe(80000);
  const snap = JSON.stringify(brand(g, id));
  expect(ev(g, `GAME.mut.brands.openCopyStore('${id}')`).ok).toBe(false);
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  expect(cash(g)).toBe(100000);
  ev(g, 'GAME.state.money.cash = 5000000;');
  expect(ev(g, `GAME.mut.brands.openCopyStore('${id}', '深圳|不存在的商圈')`).ok).toBe(false);
  expect(JSON.stringify(brand(g, id))).toBe(snap);
  ev(g, `GAME.sel.brandById('${id}').frozen = true;`);
  expect(gate(g, id).ok).toBe(false);
  expect(ev(g, `GAME.mut.brands.openCopyStore('${id}')`).ok).toBe(false);
  ev(g, `GAME.sel.brandById('${id}').frozen = false;`);
  for (let n = 3; n <= 5; n++) {
    const r = ev(g, `GAME.mut.brands.openCopyStore('${id}')`);
    expect(r.ok).toBe(true);
    expect(r.storeCount).toBe(n);
    expect(brand(g, id).stage).toBe(n >= 5 ? 'scale' : 'replicate');
    if (n < 5) ev(g, 'GAME.mut.time.advanceDays(21)');
  }
});

test('旧档收购牌子：无bornDay/storeWatch补齐后可续走复制，近况卡出入口与达标率', () => {
  const g = newGame();
  const hid = ev(g, 'GAME.mut.brands.headCandidates(20)[0].id');
  ev(g, `GAME.state.brands = { seq: 5, _day: 214, list: [
      { id: 'main', name: '行无疆', stage: 'mature', source: 'main', approvalStatus: '已批准', tmStatus: 'registered' },
      { id: 'acq-old', name: '老广记', kind: '粤菜', source: 'acquired', stage: 'replicate', approvalStatus: '已批准', tmStatus: 'registered',
        headEmpId: ${hid}, headSinceDay: 200, storeIds: [101, 102],
        budget: { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] },
        handover: { storeCount: 2, storeIds: [101, 102], positioning: '经营稳定的社区店', keyPeople: ['老广记·海岸城店店长'] } }
    ] };`);
  ev(g, 'brandRestore()');
  const b0 = brand(g, 'acq-old');
  expect(typeof b0.bornDay).toBe('number');
  expect(b0.storeWatch).toEqual({});
  expect(b0.closedStores).toEqual([]);
  expect(gate(g, 'acq-old').ok).toBe(true); // 不为缺字段干等30天
  const render = () => {
    g.__el = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    ev(g, 'brandsCenterHome(__el)');
    return g.__el.innerHTML;
  };
  const html = render();
  expect(html).toContain('收购接手的牌子');
  expect(html).toContain('达标 2 家（100%');
  expect(html).toContain('data-brand-act="open-copy"');
  expect(html).toContain('min-height:44px');
  for (const bad of ['状态机', '决策引擎', '规则引擎', '模型口径', '内部模型', '复制开店', 'replicate', 'storeWatch']) {
    expect(html).not.toContain(bad);
  }
  const r = ev(g, `GAME.mut.brands.openCopyStore('acq-old')`);
  expect(r.ok).toBe(true);
  expect(ev(g, `GAME.sel.brandStoreCount('acq-old')`)).toBe(3);
});
