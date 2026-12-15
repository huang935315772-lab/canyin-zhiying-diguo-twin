/* v2.81 修复组1（品牌/收购/涨薪）：A1 合并/关停/加盟处置现金过大事门、
 * A2 涨薪持久标记/冷却/薪资带/负数拒绝、A4 合并进 frozen 牌子拦截、
 * A5 同名收购交割失败回滚含定位、反向定位合并客单因子按店数摊、
 * brands 授权文案改游戏世界话。加载方式同 v278-brandmerge / v224-acqkeep。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
const ACQ_SRC = fs.readFileSync(path.join(SB, 'acquire', 'acquire.js'), 'utf8');
const DAY = 214;
const range = (from, n) => Array.from({ length: n }, (_, i) => from + i);

function store(id, brandId, brandName) {
  return {
    id, name: brandName + '·店' + id, city: '广州', zone: '天河', kind: '粤菜',
    revenue: 5000, profit: 400, health: 85, rating: 4.4, staff: 8,
    seats: 54, area: 150, mgr: '', status: '营业中',
    ...(brandId ? { brandId } : {}),
  };
}
function brandRow(id, name, storeIds, stance, budget) {
  const b = {
    id, name, kind: '粤菜', stage: 'scale', source: 'acquired', storeIds,
    budget: budget || { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] },
  };
  if (stance) b.stance = stance;
  return b;
}
const premium = (sinceDay = DAY - 40) => ({
  key: 'premium', sinceDay, fromFactor: 1, targetFactor: 1.03, repDelta: 5,
  history: [{ day: sinceDay, from: 'steady', to: 'premium', cost: 32000 }],
});
const value = (sinceDay = DAY - 40) => ({
  key: 'value', sinceDay, fromFactor: 1, targetFactor: 1.05, repDelta: -2,
  history: [{ day: sinceDay, from: 'steady', to: 'value', cost: 44000 }],
});
const storesOf = (brandId, brandName, ids) => ids.map(id => store(id, brandId, brandName));

function newGame(brands, stores) {
  const g = createGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  const allStores = [store(1, 'main', '行无疆'), ...stores];
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.list = ${JSON.stringify(allStores)};
    GAME.state.brands = { seq: 9, _day: ${DAY}, list: ${JSON.stringify([
      { id: 'main', name: '行无疆', stage: 'mature', source: 'main', storeIds: [1] },
      ...brands,
    ])} };
    GAME.sel.brandList();`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const brand = (g, id) => ev(g, `GAME.sel.brandById('${id}')`);
const stance = (g, id) => ev(g, `GAME.sel.brandStance('${id}')`);

/* 大事门桩：满 ¥500,000（含近30天同类聚合）未亲手确认就拦，
 * 确认才放行；记录每次调用与 commit/rollback。 */
function installGate(g) {
  ev(g, `globalThis.__gateCalls = []; globalThis.__gateSum = 0;
    globalThis.__gateCommit = 0; globalThis.__gateRollback = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      __gateCalls.push([kind, amt]);
      if (__gateSum + amt >= 500000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          blockedBy: ['founder'], majorKind: kind, amountYuan: amt,
          reason: '这件大事得等老板亲自拍板' };
      }
      __gateSum += amt;
      return null;
    };
    globalThis.governanceMajorGateCommit = function () { __gateCommit++; };
    globalThis.governanceMajorGateRollback = function () { __gateRollback++; };`);
}

test('A1 合并大额现金过大事门：未确认整笔拦下零副作用，确认后才办', () => {
  const g = newGame(
    [brandRow('bFrom', '老广记', range(201, 20)), brandRow('bTo', '青禾茶饮', [101])],
    [...storesOf('bFrom', '老广记', range(201, 20)), ...storesOf('bTo', '青禾茶饮', [101])],
  );
  installGate(g);
  const pv = ev(g, `GAME.sel.brandMergePreview('bFrom', 'bTo')`);
  expect(pv.ok).toBe(true);
  expect(pv.fromCash).toBe(670000); // 20×(25000+8000)+10000，品牌账空全走现金
  expect(pv.lines.join('')).toContain('上会');
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.mergeBrand('bFrom', 'bTo')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 670000]]);
  expect(cash(g)).toBe(cash0);
  expect(brand(g, 'bFrom').stage).not.toBe('closed');
  expect(brand(g, 'bTo').storeIds).toEqual([101]);
  const r2 = ev(g, `GAME.mut.brands.mergeBrand('bFrom', 'bTo', { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 670000);
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('A1 拆单合并进聚合账：两笔各未满线、加起来满线，第二笔被拦', () => {
  const g = newGame(
    [brandRow('bA', '甲记', range(201, 14)), brandRow('bB', '乙记', range(301, 14)),
     brandRow('bTo', '青禾茶饮', [101])],
    [...storesOf('bA', '甲记', range(201, 14)), ...storesOf('bB', '乙记', range(301, 14)),
     ...storesOf('bTo', '青禾茶饮', [101])],
  );
  installGate(g);
  const r1 = ev(g, `GAME.mut.brands.mergeBrand('bA', 'bTo')`);
  expect(r1.ok).toBe(true); // 472000 未满线
  const cash1 = cash(g);
  const r2 = ev(g, `GAME.mut.brands.mergeBrand('bB', 'bTo')`);
  expect(r2.ok).toBe(false); // 聚合 944000 满线
  expect(r2.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash1);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 472000], ['invest', 472000]]);
});

test('A1 合并只按现金差额过门：品牌账已到账部分不重复过门', () => {
  const funded = { approved: 600000, funded: 600000, spent: 0, stageCap: 600000, ledger: [] };
  const g = newGame(
    [brandRow('bFrom', '老广记', range(201, 20), null, funded), brandRow('bTo', '青禾茶饮', [101])],
    [...storesOf('bFrom', '老广记', range(201, 20)), ...storesOf('bTo', '青禾茶饮', [101])],
  );
  installGate(g);
  const r = ev(g, `GAME.mut.brands.mergeBrand('bFrom', 'bTo')`);
  expect(r.ok).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 70000]]); // 670000-600000
});

test('A1 关停大额现金过大事门：未确认不关店不动钱，确认后关停', () => {
  const g = newGame(
    [brandRow('bFrom', '老广记', range(201, 20))],
    storesOf('bFrom', '老广记', range(201, 20)),
  );
  installGate(g);
  const pv = ev(g, `GAME.mut.brands.shutdownPreview('bFrom')`);
  expect(pv.ok).toBe(true);
  expect(pv.cashNeeded).toBeGreaterThanOrEqual(500000);
  expect(pv.lines.join('')).toContain('上会');
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.shutdownBrand('bFrom')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', pv.cashNeeded]]);
  expect(cash(g)).toBe(cash0);
  expect(brand(g, 'bFrom').stage).not.toBe('closed');
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(21);
  const r2 = ev(g, `GAME.mut.brands.shutdownBrand('bFrom', { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(brand(g, 'bFrom').stage).toBe('closed');
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('A1 加盟换挂/解约赔付现金过大事门（聚合口径同定位）', () => {
  const g = newGame([brandRow('bSub', '老广记', [101])], storesOf('bSub', '老广记', [101]));
  ev(g, `GAME.state.franchise = {
    enabled: true, filed: true, seq: 20, _day: GAME.state.time.day,
    quota: [], candidates: [], ledger: [], disputes: [], regionConflicts: [],
    conferences: [], agents: [], transfers: [], settlements: {},
    deposits: { FRP1: 150000 },
    partners: [{ id: 'FRP1', candId: 'FRC1', contractId: 'FR-HT-1', signedDay: GAME.state.time.day,
      termYears: 5, contractEndDay: GAME.state.time.day + 1825,
      city: '广州', zone: '天河', tier: 'T1', fee: 200000, deposit: 150000,
      stage: '已开业', state: '履约中', storeId: 'FRS1', brandId: 'bSub', brandName: '老广记' }],
    stores: [{ id: 'FRS1', partnerId: 'FRP1', name: '老广记·天河加盟店', city: '广州', zone: '天河',
      state: '营业中', brandId: 'bSub', brandName: '老广记', partnerName: '陈国强',
      estRev: 200000, lastRev: 200000, arrears: 20000, arrearsSinceDay: GAME.state.time.day }] };`);
  installGate(g);
  ev(g, '__gateSum = 480000'); // 近30天同类已花 48 万，再花换挂费即满线
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.shutdownFranchiseDispose('bSub', 'FRS1', 'main')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 33000]]);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.franchise.stores[0].brandId')).toBe('bSub');
  const r2 = ev(g, `GAME.mut.brands.shutdownFranchiseDispose('bSub', 'FRS1', 'main', { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 33000);
});

test('A4 合并进钱被停住的牌子被拦，零副作用', () => {
  const g = newGame(
    [brandRow('bFrom', '老广记', [201, 202]), brandRow('bTo', '青禾茶饮', [101])],
    [...storesOf('bFrom', '老广记', [201, 202]), ...storesOf('bTo', '青禾茶饮', [101])],
  );
  ev(g, `GAME.sel.brandById('bTo').frozen = true`);
  const pv = ev(g, `GAME.sel.brandMergePreview('bFrom', 'bTo')`);
  expect(pv.ok).toBe(false);
  expect(pv.reasons.join('')).toContain('停住');
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.mergeBrand('bFrom', 'bTo')`);
  expect(r.ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(brand(g, 'bTo').storeIds).toEqual([101]);
  expect(brand(g, 'bFrom').stage).not.toBe('closed');
});

test('反向定位合并客单因子按店数摊：9家亲民并入1家品质，收益不超足份品质', () => {
  const funded = { approved: 1000000, funded: 1000000, spent: 0, stageCap: 1000000, ledger: [] };
  const g = newGame(
    [brandRow('bFrom', '老广记', range(201, 9), value(), funded),
     brandRow('bTo', '青禾茶饮', [101], premium(), funded)],
    [...storesOf('bFrom', '老广记', range(201, 9)), ...storesOf('bTo', '青禾茶饮', [101])],
  );
  const r = ev(g, `GAME.mut.brands.mergeBrand('bFrom', 'bTo')`);
  expect(r.ok).toBe(true);
  const s = stance(g, 'bTo');
  expect(s.key).toBe('premium');
  expect(s.targetFactor).toBeCloseTo(1.048, 4);
  expect(s.ticketFactor).toBeCloseTo((1.15 + 9 * 0.88) / 10, 4); // 0.907，不是足份 1.15
  expect(s.targetFactor * s.ticketFactor).toBeLessThanOrEqual(1.03 * 1.15);
});

test('品质小牌子并入大批照旧店：客单因子同样摊薄', () => {
  const funded = { approved: 1000000, funded: 1000000, spent: 0, stageCap: 1000000, ledger: [] };
  const g = newGame(
    [brandRow('bFrom', '老广记', range(201, 9), null, funded),
     brandRow('bTo', '青禾茶饮', [101], premium(), funded)],
    [...storesOf('bFrom', '老广记', range(201, 9)), ...storesOf('bTo', '青禾茶饮', [101])],
  );
  expect(ev(g, `GAME.mut.brands.mergeBrand('bFrom', 'bTo').ok`)).toBe(true);
  const s = stance(g, 'bTo');
  expect(s.ticketFactor).toBeCloseTo((1.15 + 9 * 1) / 10, 4);
});

test('A5 同名收购交割款付不出：回滚含定位，反复失败不摊薄', () => {
  const g = createGameWithNewMods();
  runInContext(ACQ_SRC, g, { filename: 'acquire.js' });
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, 'GAME.state.money.cash = 20000000');
  const tid = ev(g, `(function(){ var m = acqState().market.filter(t => t.storeCount === 2).sort((a,b) => b.repEst - a.repEst); return (m[0] || acqState().market[0]).id; })()`);
  const dd = ev(g, `GAME.mut.acquire.startDD('${tid}')`);
  expect(dd.ok).toBe(true);
  ev(g, `GAME.mut.time.advanceDays(${dd.doneDay} - GAME.state.time.day)`);
  const deal = ev(g, `acqOpenDealFor('${tid}')`);
  const offer = ev(g, `(function(){ var t = acqTargetById('${tid}'); var d = acqOpenDealFor('${tid}'); return t.askC - (d.ddKnownFixC || 0); })()`);
  expect(ev(g, `GAME.mut.acquire.makeOffer('${tid}', ${offer}).ok`)).toBe(true);
  ev(g, `GAME.mut.acquire.acceptDeal('${deal.id}')`);
  expect(ev(g, `GAME.mut.acquire.signDeal('${deal.id}').ok`)).toBe(true);
  const tName = ev(g, `String(acqTargetById('${tid}').name).replace(/（\\d+ 家店）$/, '')`);
  /* 同名牌子已在集团手里：1 家店、品质升级足份 */
  ev(g, `GAME.sel.brandList();
    GAME.state.stores.list.push(${JSON.stringify(store(901, 'bSame', tName))});
    GAME.state.brands.list.push(${JSON.stringify({
      id: 'bSame', name: tName, kind: '粤菜', stage: 'scale', source: 'acquired',
      storeIds: [901], stance: premium(ev(g, 'GAME.state.time.day') - 40),
      budget: { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] },
    })});
    GAME.state.money.cash = 1;`);
  for (let i = 0; i < 2; i++) {
    const r = ev(g, `GAME.mut.acquire.chooseIntegMode('${deal.id}', 'keep')`);
    expect(r.ok).toBe(false);
    const s = stance(g, 'bSame');
    expect(s.targetFactor).toBeCloseTo(1.03, 4);
    expect(s.repDelta).toBe(5);
    expect(s.ticketFactor).toBeCloseTo(1.15, 4);
    expect(brand(g, 'bSame').storeIds).toEqual([901]);
  }
}, 30000);

/* ---------- A2 涨薪（wb.js） ---------- */
function fakeBtn(id) {
  return {
    dataset: { wb280Raise: String(id) }, disabled: false, textContent: '涨薪 ¥500', _fn: null,
    addEventListener(type, fn) { if (type === 'click') this._fn = fn; },
    click() { if (this._fn) this._fn(); },
  };
}
function fakeEl() {
  const el = {
    _html: '', msg: { textContent: '' }, sals: {}, btns: [], style: {}, dataset: {},
    querySelector(sel) {
      if (sel === '#wb280RaiseMsg') return el.msg;
      const m = /data-wb280-sal="([^"]+)"/.exec(sel);
      if (m) return el.sals[m[1]] || (el.sals[m[1]] = { textContent: '' });
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '[data-wb280-raise]') {
        if (!el.btns.length) el.btns = [...el._html.matchAll(/data-wb280-raise="([^"]+)"/g)].map(m => fakeBtn(m[1]));
        return el.btns;
      }
      return [];
    },
  };
  Object.defineProperty(el, 'innerHTML', {
    get() { return el._html; }, set(v) { el._html = String(v); el.btns = []; },
  });
  return el;
}
function raiseGame() {
  const g = createGame();
  ev(g, 'seedTalent()');
  const id = ev(g, `(() => {
    const ops = EMP.filter(e => e.dept === 'ops');
    ops.forEach(e => { e.perf = 60; });
    ops[0].perf = 95; ops[0].salary = 10000; ops[0].pos = '区域经理'; // 薪资带 ¥14–18k
    return ops[0].id;
  })()`);
  return { g, id };
}
function renderPerf(g) {
  const el = fakeEl(); put(g, '__el', el);
  ev(g, `wbPerf(__el, DEPTS.find(d => d.id === 'ops'), deptX(DEPTS.find(d => d.id === 'ops')))`);
  return el;
}

test('A2 涨薪落持久标记：切页重渲染不能再涨，冷却满90天才可再涨', () => {
  const { g, id } = raiseGame();
  let el = renderPerf(g);
  el.querySelectorAll('[data-wb280-raise]')[0].click();
  expect(ev(g, `EMP.find(e => e.id === ${id}).salary`)).toBe(10500);
  expect(ev(g, `EMP.find(e => e.id === ${id}).lastRaiseDay`)).toBe(ev(g, 'GAME.state.time.day'));
  /* 离开再回来重渲染：按钮按标记禁用，连点无效 */
  for (let i = 0; i < 4; i++) {
    el = renderPerf(g);
    const btn = el.querySelectorAll('[data-wb280-raise]')[0];
    expect(el.innerHTML).toContain('已涨薪');
    btn.click();
    expect(ev(g, `EMP.find(e => e.id === ${id}).salary`)).toBe(10500);
  }
  ev(g, 'GAME.state.time.day += 89; gDay = GAME.state.time.day');
  el = renderPerf(g);
  el.querySelectorAll('[data-wb280-raise]')[0].click();
  expect(ev(g, `EMP.find(e => e.id === ${id}).salary`)).toBe(10500);
  ev(g, 'GAME.state.time.day += 1; gDay = GAME.state.time.day');
  el = renderPerf(g);
  el.querySelectorAll('[data-wb280-raise]')[0].click();
  expect(ev(g, `EMP.find(e => e.id === ${id}).salary`)).toBe(11000);
});

test('A2 涨薪钳薪资带上限：到顶不再涨，临顶只涨到顶', () => {
  const { g, id } = raiseGame();
  ev(g, `EMP.find(e => e.id === ${id}).salary = 17800`); // 区域经理带顶 ¥18k
  let el = renderPerf(g);
  el.querySelectorAll('[data-wb280-raise]')[0].click();
  expect(ev(g, `EMP.find(e => e.id === ${id}).salary`)).toBe(18000); // 只涨 200 到顶
  ev(g, `delete EMP.find(e => e.id === ${id}).lastRaiseDay`);
  el = renderPerf(g);
  expect(el.innerHTML).toContain('已到上限');
  el.querySelectorAll('[data-wb280-raise]')[0].click();
  expect(ev(g, `EMP.find(e => e.id === ${id}).salary`)).toBe(18000);
});

test('A2 涨薪金额校验：负数/零/NaN 拒绝，工资与离职风险不动', () => {
  const { g, id } = raiseGame();
  ev(g, `EMP.find(e => e.id === ${id}).risk = '中'`);
  for (const amt of [-20000, 0, 'NaN', 'Infinity']) {
    const r = ev(g, `wbRaiseTry(EMP.find(e => e.id === ${id}), ${amt})`);
    expect(r.ok).toBe(false);
    expect(ev(g, `EMP.find(e => e.id === ${id}).salary`)).toBe(10000);
    expect(ev(g, `EMP.find(e => e.id === ${id}).risk`)).toBe('中');
    expect(ev(g, `EMP.find(e => e.id === ${id}).lastRaiseDay`)).toBeUndefined();
  }
});

test('C3 brands 授权文案改游戏世界话', () => {
  expect(BRANDS_SRC).not.toContain('两边分开记，不双计');
  expect(BRANDS_SRC).toContain('两边分开记，不混在一本账里');
});
