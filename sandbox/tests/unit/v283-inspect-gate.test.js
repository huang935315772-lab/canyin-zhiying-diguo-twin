/* v2.83 手动巡检费进聚合口径：老板亲手派的授权品控巡检
 * （brands.js brandLicenseInspect，¥6,000）与门店巡检
 * （cross.js qaRunPatrol，¥1,200/家）同走 'invest' 一类
 * 大事门——满线先上会、退居二线亲手拍板、近 30 天同类
 * 投入聚合，拆着巡也累计；被拦整笔零副作用，付款失败
 * 回滚凭据、成功 commit。按合同到期自动巡检不入门、
 * 不卡日推进。加载方式同 v282-brand-gate / v234-qa。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
const CROSS_SRC = fs.readFileSync(path.join(SB, 'cross.js'), 'utf8');
const DAY = 214;

/* 大事门桩同 v282：满 ¥500,000（含近30天同类聚合）未亲手确认就拦，
 * 放行才记这一笔进同类账；commit/rollback 只计数验凭据走向。 */
function installGate(g, sum = 0) {
  ev(g, `globalThis.__gateCalls = []; globalThis.__gateSum = ${sum};
    globalThis.__gateCommit = 0; globalThis.__gateRollback = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      __gateCalls.push([kind, amt]);
      if (__gateSum + amt >= 500000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          blockedBy: ['founder'], majorKind: kind, amountYuan: amt,
          aggregated: true, windowSumYuan: __gateSum, totalYuan: __gateSum + amt,
          reason: '这阵子同类事加起来已满线，这件大事得等老板亲自拍板' };
      }
      __gateSum += amt;
      return null;
    };
    globalThis.governanceMajorGateCommit = function () { __gateCommit++; };
    globalThis.governanceMajorGateRollback = function () { __gateRollback++; };`);
}
/* 董事会那道没过：亲手确认也放不了行，须先上会表决。 */
function installBoardGate(g) {
  ev(g, `globalThis.__gateCalls = []; globalThis.__gateCommit = 0; globalThis.__gateRollback = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      __gateCalls.push([kind, amt]);
      return { ok: false, blockedBy: ['board'], majorKind: kind, amountYuan: amt,
        reason: '这阵子同类事加起来已满线，是重大事项，须先上董事会表决通过才能执行：先提议案，再开董事会表决。' };
    };
    globalThis.governanceMajorGateCommit = function () { __gateCommit++; };
    globalThis.governanceMajorGateRollback = function () { __gateRollback++; };`);
}
const cash = g => ev(g, 'GAME.state.money.cash');

/* ---- 授权品控巡检（brands.js） ---- */
function licFixture(id, extra = {}) {
  return {
    id, brandId: 'b1', licensee: '陈国强', city: '深圳',
    storesOpened: 2, plannedStores: 2, startDay: DAY - 100, endDay: DAY + 900,
    state: '营业中', upfrontFee: 150000, royaltyRate: 0.04,
    deposit: 75000, depositHeld: 75000, estDailyPerStore: 4000,
    quality: 90, diligence: 80, warnings: 0, accruedRoyalty: 0, accruedRevenue: 0,
    lastDay: DAY, nextSettleDay: DAY + 30, nextInspectDay: DAY + 50,
    lastInspectDay: DAY - 40, inspectHistory: [], ledger: [], refundDue: 0, renewCount: 0,
    totals: { fee: 150000, royalty: 0, fines: 0, penalties: 0, revenue: 0 },
    ...extra,
  };
}
function brandGame(licenses) {
  const g = createGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  const head = ev(g, 'GAME.mut.brands.headCandidates(20)[0].id');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河',
      kind: '粤菜', revenue: 5000, profit: 400, health: 85, rating: 4.4, staff: 10,
      seats: 54, area: 150, mgr: '', status: '营业中', brandId: 'main' }];
    GAME.state.brands = { seq: 9, _day: ${DAY}, list: [
      { id: 'main', name: '行无疆', stage: 'mature', source: 'main', storeIds: [1],
        budget: { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] } },
      { id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'scale', source: 'acquired',
        headEmpId: ${JSON.stringify(head)}, storeIds: [],
        budget: { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] } },
    ], licenses: ${JSON.stringify(licenses)} };
    GAME.sel.brandList();`);
  return g;
}
const lic = (g, i = 0) => ev(g, `GAME.state.brands.licenses[${i}]`);

test('手动授权巡检进聚合账：拆着一家一家巡也累计', () => {
  const g = brandGame([licFixture('LIC1'), licFixture('LIC2', { licensee: '李秀英' })]);
  installGate(g, 0);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.licenseInspect('LIC1')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(6000);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 6000]]);
  expect(ev(g, '__gateSum')).toBe(6000);
  expect(ev(g, '__gateCommit')).toBe(1);
  expect(cash(g)).toBe(cash0 - 6000);
  expect(lic(g).inspectHistory.length).toBe(1);
  expect(lic(g).inspectHistory[0].manual).toBe(true);
  // 拆开再巡第二家：同类账接着累计，绕不过去
  const r2 = ev(g, `GAME.mut.brands.licenseInspect('LIC2')`);
  expect(r2.ok).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 6000], ['invest', 6000]]);
  expect(ev(g, '__gateSum')).toBe(12000);
  expect(ev(g, '__gateCommit')).toBe(2);
  expect(cash(g)).toBe(cash0 - 12000);
});

test('手动授权巡检聚合满线：未亲手确认整笔拦下零副作用，确认后才巡', () => {
  const g = brandGame([licFixture('LIC1')]);
  installGate(g, 497000); // 近30天同类已办49.7万，再巡6000满线
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.licenseInspect('LIC1')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(r.reason).toContain('亲自拍板');
  expect(ev(g, '__gateCalls')).toEqual([['invest', 6000]]);
  expect(ev(g, '__gateSum')).toBe(497000); // 被拦不记账
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(cash(g)).toBe(cash0);
  expect(lic(g).inspectHistory.length).toBe(0);
  expect(lic(g).lastInspectDay).toBe(DAY - 40);
  expect(lic(g).nextInspectDay).toBe(DAY + 50);
  expect(lic(g).warnings).toBe(0);
  expect(lic(g).state).toBe('营业中');
  expect(lic(g).depositHeld).toBe(75000);
  expect(lic(g).ledger.length).toBe(0);
  const r2 = ev(g, `GAME.mut.brands.licenseInspect('LIC1', { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 6000);
  expect(lic(g).inspectHistory.length).toBe(1);
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('手动授权巡检董事会没过：亲手确认也巡不了，reason 明说先上会', () => {
  const g = brandGame([licFixture('LIC1')]);
  installBoardGate(g);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.licenseInspect('LIC1', { founderConfirmed: true })`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBeFalsy();
  expect(r.blockedBy).toEqual(['board']);
  expect(r.reason).toContain('上董事会表决');
  expect(cash(g)).toBe(cash0);
  expect(lic(g).inspectHistory.length).toBe(0);
  expect(lic(g).nextInspectDay).toBe(DAY + 50);
  expect(ev(g, '__gateCommit')).toBe(0);
});

test('自动授权巡检不进聚合：满线也照常巡、不卡日推进；现金紧照旧推迟', () => {
  const g = brandGame([licFixture('LIC1', {
    lastDay: DAY - 1, nextInspectDay: DAY, lastInspectDay: DAY - 90,
  })]);
  installGate(g, 999999); // 聚合早已满线，自动巡检也不该被卡
  const cash0 = cash(g);
  const summary = ev(g, `brandV246Tick(${DAY})`);
  expect(summary.inspected).toBe(1);
  expect(ev(g, '__gateCalls')).toEqual([]);
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(cash(g)).toBe(cash0 - 6000);
  expect(lic(g).inspectHistory.length).toBe(1);
  expect(lic(g).inspectHistory[0].manual).toBe(false);

  const poor = brandGame([licFixture('LIC1', {
    lastDay: DAY - 1, nextInspectDay: DAY, lastInspectDay: DAY - 90,
  })]);
  installGate(poor, 999999);
  ev(poor, 'GAME.state.money.cash = 1000;');
  const s2 = ev(poor, `brandV246Tick(${DAY})`);
  expect(s2.inspected).toBe(0);
  expect(ev(poor, '__gateCalls')).toEqual([]);
  expect(cash(poor)).toBe(1000);
  expect(lic(poor).nextInspectDay).toBe(DAY + 7); // 现金紧推迟一周，照旧
  expect(lic(poor).inspectHistory.length).toBe(0);
});

test('手动授权巡检付款失败：回滚凭据、不落记录不动钱', () => {
  const g = brandGame([licFixture('LIC1')]);
  installGate(g, 0);
  ev(g, 'GAME.mut.money.spend = function () { return false; };');
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.licenseInspect('LIC1')`);
  expect(r.ok).toBe(false);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 6000]]);
  expect(ev(g, '__gateRollback')).toBe(1);
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(cash(g)).toBe(cash0);
  expect(lic(g).inspectHistory.length).toBe(0);
  expect(lic(g).nextInspectDay).toBe(DAY + 50);
  expect(lic(g).warnings).toBe(0);
});

/* ---- 门店巡检（cross.js qaRunPatrol） ---- */
function qaGame(cashAmt = 500000) {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  ev(g, `GAME.state.money.cash = ${cashAmt};`);
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('门店巡检进聚合账：整轮费用一笔过门、成功 commit', () => {
  const g = qaGame();
  installGate(g, 0);
  const cash0 = cash(g);
  const r = J(g, 'qaRunPatrol()');
  expect(r.ok).toBe(true);
  expect(r.cost).toBeGreaterThan(0);
  expect(ev(g, '__gateCalls')).toEqual([['invest', r.cost]]);
  expect(ev(g, '__gateSum')).toBe(r.cost);
  expect(ev(g, '__gateCommit')).toBe(1);
  expect(cash(g)).toBe(cash0 - r.cost);
  expect(J(g, 'qaStats()').patrolCount).toBe(r.records.length);
});

test('门店巡检聚合满线：未亲手确认整轮拦下零副作用，确认后才跑', () => {
  const g = qaGame();
  installGate(g, 499999); // 再巡任何一家都满线
  const cash0 = cash(g);
  const r = J(g, 'qaRunPatrol()');
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(r.reason).toContain('亲自拍板');
  expect(r.cost).toBeGreaterThan(0);
  expect(ev(g, '__gateSum')).toBe(499999);
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'qaStats()').patrolCount).toBe(0); // 没落巡检记录
  // 被拦没留记录，亲手确认后同一天照常能跑（opts 也可直接作第一参）
  const r2 = J(g, 'qaRunPatrol({ founderConfirmed: true })');
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - r2.cost);
  expect(J(g, 'qaStats()').patrolCount).toBe(r2.records.length);
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('门店巡检董事会没过：reason 明说先上会，不扣钱不落记录', () => {
  const g = qaGame();
  installBoardGate(g);
  const cash0 = cash(g);
  const r = J(g, 'qaRunPatrol(null, { founderConfirmed: true })');
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBeFalsy();
  expect(r.blockedBy).toEqual(['board']);
  expect(r.reason).toContain('上董事会表决');
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'qaStats()').patrolCount).toBe(0);
  expect(ev(g, '__gateCommit')).toBe(0);
});

test('门店巡检付款失败：回滚凭据、不落记录不动钱', () => {
  const g = qaGame();
  installGate(g, 0);
  ev(g, 'GAME.mut.money.spend = function () { return false; };');
  const cash0 = cash(g);
  const r = J(g, 'qaRunPatrol()');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(ev(g, '__gateCalls')).toEqual([['invest', r.cost]]);
  expect(ev(g, '__gateRollback')).toBe(1);
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'qaStats()').patrolCount).toBe(0);
});

test('界面文案明说大事门：两处巡检确认话里写清上会与亲手拍板', () => {
  expect(BRANDS_SRC).toContain('brandsMajorLineText(BRAND_PARAMS.licenseInspectCost)');
  expect(BRANDS_SRC).toContain('你确认亲手拍板派人巡检吗');
  expect(CROSS_SRC).toContain('你确认亲手拍板跑这一轮巡检吗');
});
