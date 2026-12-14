/* v2.82 大事门补齐（品牌现金出口）：首店筹备金、首店开业补款、
 * 再开一家补款、关差店补款、整改补款、营销投入（行无疆直出与
 * 子品牌差额）、手动收回授权退保证金——从集团现金出的那份一律
 * 过同一道大事门（满线先上会、退居二线亲手拍板、近 30 天同类
 * 聚合）；品牌账已到账部分不重复过门；被拦零副作用，亲手确认
 * 后才办，付款成功 commit。加载方式同 v281-brand。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
const DAY = 214;

function store(id, brandId, name, extra = {}) {
  return {
    id, name: name + '·店' + id, city: '广州', zone: '天河', kind: '茶饮',
    revenue: 5000, profit: 400, health: 85, rating: 4.4, staff: 10,
    seats: 54, area: 150, mgr: '', status: '营业中',
    ...(brandId ? { brandId } : {}), ...extra,
  };
}
function newGame(brands, stores) {
  const g = createGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  const head = ev(g, 'GAME.mut.brands.headCandidates(20)[0].id');
  const rows = brands.map(b => ({ headEmpId: head, ...b }));
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.list = ${JSON.stringify([store(1, 'main', '行无疆'), ...stores])};
    GAME.state.brands = { seq: 9, _day: ${DAY}, list: ${JSON.stringify([
      { id: 'main', name: '行无疆', stage: 'mature', source: 'main', storeIds: [1],
        budget: { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] } },
      ...rows,
    ])} };
    GAME.sel.brandList();`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const brand = (g, id) => ev(g, `GAME.sel.brandById('${id}')`);
const emptyBudget = () => ({ approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] });

/* 大事门桩同 v281：满 ¥500,000（含近30天同类聚合）未亲手确认就拦 */
function installGate(g, sum = 0) {
  ev(g, `globalThis.__gateCalls = []; globalThis.__gateSum = ${sum};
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

test('首店筹备金过大事门：聚合满线未确认整笔拦下零副作用，确认后才批', () => {
  const g = newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'pilot', source: 'incubated',
       storeIds: [], canPromote: true, budget: emptyBudget() }],
    [],
  );
  installGate(g, 400000); // 近30天同类已办40万，再批18万满线
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.promoteStage('b1', 'first')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 180000]]);
  expect(cash(g)).toBe(cash0);
  expect(brand(g, 'b1').stage).toBe('pilot');
  expect(brand(g, 'b1').firstStore).toBeNull();
  expect(brand(g, 'b1').canPromote).toBe(true);
  const r2 = ev(g, `GAME.mut.brands.promoteStage('b1', 'first', { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 180000);
  expect(brand(g, 'b1').stage).toBe('first');
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('首店筹备金未满线零变化：照常批、只记一笔同类账', () => {
  const g = newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'pilot', source: 'incubated',
       storeIds: [], canPromote: true, budget: emptyBudget() }],
    [],
  );
  installGate(g, 0);
  const r = ev(g, `GAME.mut.brands.promoteStage('b1', 'first')`);
  expect(r.ok).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 180000]]);
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('首店开业补款过大事门：品牌账花空时差额满聚合线先拦，确认后开业；品牌账够时不过门', () => {
  const mk = budget => newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'first', source: 'incubated',
       storeIds: [], budget,
       firstStore: { status: '待选址开业', startDay: DAY - 14, readyDay: DAY,
         budget: 180000, hostStoreId: 1 } }],
    [],
  );
  // 品牌账已花空：开业18万全走集团现金补款
  const g = mk({ approved: 180000, funded: 180000, spent: 180000, stageCap: 180000, ledger: [] });
  installGate(g, 400000);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.openFirstStore('b1')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 180000]]);
  expect(cash(g)).toBe(cash0);
  expect(brand(g, 'b1').firstStore.status).toBe('待选址开业');
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(1);
  const r2 = ev(g, `GAME.mut.brands.openFirstStore('b1', null, { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(r2.fromCash).toBe(180000);
  expect(cash(g)).toBe(cash0 - 180000);
  expect(ev(g, '__gateCommit')).toBe(1);
  // 品牌账够付：筹备金批时已过门，开业不再过一遍
  const g2 = mk({ approved: 240000, funded: 240000, spent: 60000, stageCap: 240000, ledger: [] });
  installGate(g2, 490000);
  const r3 = ev(g2, `GAME.mut.brands.openFirstStore('b1')`);
  expect(r3.ok).toBe(true);
  expect(r3.fromCash).toBe(0);
  expect(ev(g2, '__gateCalls')).toEqual([]);
});

test('再开一家补款过大事门：聚合满线未确认不开店不动钱，确认后才开', () => {
  const g = newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'replicate', source: 'acquired',
       storeIds: [101], bornDay: DAY - 40, budget: emptyBudget() }],
    [store(101, 'b1', '青禾茶饮')],
  );
  installGate(g, 400000);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.openCopyStore('b1')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 180000]]);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(2);
  expect(brand(g, 'b1').storeIds).toEqual([101]);
  const r2 = ev(g, `GAME.mut.brands.openCopyStore('b1', null, { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(r2.fromCash).toBe(180000);
  expect(cash(g)).toBe(cash0 - 180000);
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('拆单开店进聚合账：两家各18万未满线、加既有同类满线时拦下', () => {
  const g = newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'replicate', source: 'acquired',
       storeIds: [101], bornDay: DAY - 40, budget: emptyBudget() },
     { id: 'b2', name: '麦香里', kind: '烘焙', stage: 'replicate', source: 'acquired',
       storeIds: [201], bornDay: DAY - 40, budget: emptyBudget() }],
    [store(101, 'b1', '青禾茶饮'), store(201, 'b2', '麦香里', { kind: '烘焙' })],
  );
  installGate(g, 200000);
  expect(ev(g, `GAME.mut.brands.openCopyStore('b1')`).ok).toBe(true); // 聚合38万
  const cash1 = cash(g);
  const r = ev(g, `GAME.mut.brands.openCopyStore('b2')`); // 聚合56万满线
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash1);
  expect(brand(g, 'b2').storeIds).toEqual([201]);
});

test('关差店补款过大事门：未确认不关店不动钱，确认后关', () => {
  const bad = store(102, 'b1', '青禾茶饮', { health: 50, rating: 3.5, profit: -100 });
  const g = newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'replicate', source: 'acquired',
       storeIds: [101, 102], bornDay: DAY - 90, budget: emptyBudget() }],
    [store(101, 'b1', '青禾茶饮'), bad],
  );
  installGate(g, 450000);
  const pv = ev(g, `GAME.mut.brands.closePreview('b1', 102)`);
  expect(pv.ok).toBe(true);
  expect(pv.fromCash).toBe(84000); // 违约金36000+安置48000，品牌账空全走现金
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.closeStore('b1', 102)`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 84000]]);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(3);
  const r2 = ev(g, `GAME.mut.brands.closeStore('b1', 102, { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 84000);
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('整改补款过大事门：未确认不整改不动钱，确认后整改', () => {
  const bad = store(102, 'b1', '青禾茶饮', { health: 60, rating: 3.8, profit: -100 });
  const g = newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'replicate', source: 'acquired',
       storeIds: [101, 102], bornDay: DAY - 90, budget: emptyBudget() }],
    [store(101, 'b1', '青禾茶饮'), bad],
  );
  installGate(g, 470000);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.rectifyStore('b1', 102)`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 40000]]);
  expect(cash(g)).toBe(cash0);
  expect(brand(g, 'b1').storeWatch).toEqual({});
  const r2 = ev(g, `GAME.mut.brands.rectifyStore('b1', 102, { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 40000);
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('营销投入过大事门：行无疆直出与子品牌差额都拦、确认后才投', () => {
  const g = newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'scale', source: 'acquired',
       storeIds: [101], budget: emptyBudget() }],
    [store(101, 'b1', '青禾茶饮')],
  );
  installGate(g, 350000);
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.investMarketing('main', 200000)`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash0);
  const r2 = ev(g, `GAME.mut.brands.investMarketing('main', 200000, { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 200000);
  // 子品牌差额（品牌账空）同样过门，确认口径透传
  const g2 = newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'scale', source: 'acquired',
       storeIds: [101], budget: emptyBudget() }],
    [store(101, 'b1', '青禾茶饮')],
  );
  installGate(g2, 350000);
  const cash2 = cash(g2);
  const r3 = ev(g2, `GAME.mut.brands.investMarketing('b1', 200000)`);
  expect(r3.ok).toBe(false);
  expect(r3.needFounderConfirm).toBe(true);
  expect(cash(g2)).toBe(cash2);
  const r4 = ev(g2, `GAME.mut.brands.investMarketing('b1', 200000, { founderConfirmed: true })`);
  expect(r4.ok).toBe(true);
  expect(cash(g2)).toBe(cash2 - 200000);
});

test('手动收回授权退保证金过大事门：未确认合同与钱都不动，确认后收回', () => {
  const g = newGame(
    [{ id: 'b1', name: '青禾茶饮', kind: '茶饮', stage: 'scale', source: 'acquired',
       storeIds: [101, 102], budget: emptyBudget() }],
    [store(101, 'b1', '青禾茶饮'), store(102, 'b1', '青禾茶饮')],
  );
  ev(g, `GAME.state.brands.licenses = [{
    id: 'LIC1', brandId: 'b1', licensee: '陈国强', city: '深圳',
    storesOpened: 2, plannedStores: 2, startDay: ${DAY - 100}, endDay: ${DAY + 900},
    state: '整改中', upfrontFee: 300000, royaltyRate: 0.04,
    deposit: 150000, depositHeld: 150000, estDailyPerStore: 4000,
    quality: 45, diligence: 60, warnings: 1, accruedRoyalty: 0, accruedRevenue: 0,
    lastDay: ${DAY}, nextSettleDay: ${DAY + 30}, nextInspectDay: ${DAY + 30},
    lastInspectDay: ${DAY - 5}, inspectHistory: [], ledger: [], refundDue: 0, renewCount: 0,
    totals: { fee: 300000, royalty: 0, fines: 10000, penalties: 0, revenue: 0 } }];
    GAME.sel.brandList();`);
  installGate(g, 400000); // 退12万（15万抵3万违约金）聚合满线
  const cash0 = cash(g);
  const r = ev(g, `GAME.mut.brands.licenseRevoke('LIC1')`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 120000]]);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, `GAME.state.brands.licenses[0].state`)).toBe('整改中');
  expect(ev(g, `GAME.state.brands.licenses[0].depositHeld`)).toBe(150000);
  const r2 = ev(g, `GAME.mut.brands.licenseRevoke('LIC1', { founderConfirmed: true })`);
  expect(r2.ok).toBe(true);
  expect(r2.refund).toBe(120000);
  expect(cash(g)).toBe(cash0 - 120000);
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('界面文案明说大事门：开店/关店/整改/营销/收回授权确认话里写清上会与亲手拍板', () => {
  expect(BRANDS_SRC).toContain('满了大事线要先上会定下来');
  expect(BRANDS_SRC).toContain('你确认亲手拍板批首店筹备金吗');
  expect(BRANDS_SRC).toContain('你确认亲手拍板开首店吗');
  expect(BRANDS_SRC).toContain('你确认亲手拍板再开一家吗');
  expect(BRANDS_SRC).toContain('你确认亲手拍板关这家店吗');
  expect(BRANDS_SRC).toContain('你确认亲手拍板整改这家店吗');
  expect(BRANDS_SRC).toContain('你确认亲手拍板投这笔营销吗');
  expect(BRANDS_SRC).toContain('你确认亲手拍板收回招牌吗');
});
