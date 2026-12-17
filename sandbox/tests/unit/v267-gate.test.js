/* twin v2.67 · 或有承诺大事拦截。
 * 开承兑票据（敞口=票据面额）、签加盟商贷款担保（敞口=担保额）、
 * 子公司独立授信申请核额（敞口=核定额度；提款是已批额度内的
 * 执行，不重复拦）、供应商年框（敞口=一年订量 × 签约时到手价
 * 估算；没行情价估算不出先不签、不编数）：当下无支出、将来可能
 * 真出钱，满 ¥500,000 退居二线时首次整笔拦下、零副作用，返回
 * needFounderConfirm；玩家亲手点确认后带 { founderConfirmed: true }
 * 再办才放行；没退居二线、没到那条线一律照旧。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP/;

function newGame() {
  const g = createGame();
  for (const f of ['founder/founder.js', 'founder/founder2.js',
    'kitchen/kitchen.js', 'scfinance.js', 'overseas.js', 'groupfin.js',
    'capital/capital.js']) load(g, f);
  ev(g, `seedTalent();
    GAME.state.stores.list = Array.from({ length: 30 }, (_, i) => ({
      id: i + 1, name: '行无疆·广州' + (i + 1) + '店', city: '广州', zone: '天河',
      kind: '快餐', area: 200, seats: 60, health: 88, revenue: 9000, profit: 900,
      rating: 4.6, mgr: '马俊杰', staff: 12, status: '营业中' }));
    GAME.state.stores.total = 30; GAME.state.stores.gz = 30;
    GAME.state.stores.byCity = { '广州': 30 };
    GAME.state.money.cash = 90000000; capState();
    GAME.state.money.cash = 10000000;
    kitchenState();
    GAME.state.franchise = { stores: [
      { id: 'FRS1', name: '行无疆·客村加盟店', state: '营业中', arrears: 0,
        estRev: 120000, inspectAvg: 85, inspectCount: 3 } ] };
    /* 海外店累计净额 195 万：登记成子公司后累计净贡献 90 万，
     * 担保授信核额 72 万（过线）、不担保核额 45 万（没到线）。 */
    GAME.state.overseas = {
      stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore', status: 'open',
        openedDay: 150, openCost: 150000, rentMonth: 98000, laborMonth: 26000,
        debtCny: 0, receivableCny: 0, lastSettledDay: 214, ledger: [],
        totals: { days: 64, revenueCny: 3250000, costCny: 1300000,
          netCny: 1950000, cashDeltaCny: 1950000 } }],
      prep: { marketId: 'singapore', status: 'ready', spent: 800000,
        openedStoreId: 'ov-store-1', history: [] },
      prepHistory: [], store: null, log: [], lastTickDay: 214, seq: 3 };`);
  const reg = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(reg.ok).toBe(true);
  return { g, subId: reg.sub.id };
}
/* 种一位「可接班」候选人，正式任命并退居二线（同 v266 搭法） */
function goBackstage(g) {
  ev(g, `GAME.state.founderLife = {
    seq: 0, assets: [], debts: [], ledger: [], related: [], relatedWarnings: [],
    taxHist: [], bonusYears: {}, reputationHit: 0, lastTickDay: null, lastMonthlyKey: '',
    legacy: { will: null, gifts: [], trust: null, familyEquityPct: 0,
      succession: {
        plan: { startedDay: 100, planB: null, candidates: [
          { id: 'child-1', kind: 'child', refId: 'child-1', name: '小满', enrolledDay: 100,
            rotations: [], assessments: [{ day: 120, score: 88, grade: '可接班' }],
            grade: '可接班', lastAssessDay: 120 } ] },
        charterExec: [], charterReviews: [], allocTarget: null, rebalanceHist: [],
        pilots: [], boardEvals: [], familyMeetings: [] } }
  };`);
  const r = J(g, 'fdr2AppointSuccessor("child-1", "vice-chair")');
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r.effectiveDay};`);
  expect(J(g, 'fdr2SetFounderBackstage(true)').ok).toBe(true);
}
function expectBlocked(r, exposureYuan) {
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(r.founderMustDecide).toBe(true);
  expect(r.blockedBy).toContain('founder');
  expect(['acceptance','guarantee','credit','framework','contingent']).toContain(r.majorKind);
  expect(r.amountYuan).toBe(exposureYuan);
  expect(r.exposureYuan).toBe(exposureYuan);
  expect(r.amountYuan).toBeGreaterThanOrEqual(500000);
  expect(r.reason).toContain('得等老板亲自拍板');
  expect(r.reason).not.toMatch(ARCH);
}
/* 年框订量：按当天到手价凑到目标承诺金额附近（价随日子走） */
function frameworkQty(g, targetYuan) {
  const unit = ev(g, `kitchenSupplyUnitPrice(kitchenSupplierById('sup-meat'))`);
  expect(unit).toBeGreaterThan(0);
  const qty = Math.max(3000, Math.ceil(targetYuan / unit));
  return { qty, unit, commitValue: Math.round(qty * unit) };
}

test('开承兑票据：没退居照旧、退居满线拦下零副作用确认后放行、没到线照旧', () => {
  const plain = newGame();
  expect(J(plain.g, `GAME.mut.scfinance.issueNote('sup-meat', 600000, 90)`).ok).toBe(true);

  const { g } = newGame();
  goBackstage(g);
  const cash0 = cash(g);
  const rel0 = ev(g, `kitchenSupplierById('sup-meat').rel`);
  const r = J(g, `GAME.mut.scfinance.issueNote('sup-meat', 600000, 90)`);
  expectBlocked(r, 600000);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(ev(g, `kitchenSupplierById('sup-meat').rel`)).toBe(rel0);
  const ok = J(g, `GAME.mut.scfinance.issueNote('sup-meat', 600000, 90, { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(ok.note.amount).toBe(600000);
  expect(cash(g)).toBe(cash0); // 开票当下仍不付钱

  const small = newGame();
  goBackstage(small.g);
  expect(J(small.g, `GAME.mut.scfinance.issueNote('sup-meat', 400000, 90)`).ok).toBe(true);
});

test('签加盟商贷款担保：没退居照旧、退居满线拦下零副作用确认后放行、没到线照旧', () => {
  const plain = newGame();
  expect(J(plain.g, `GAME.mut.scfinance.signGuarantee('FRS1', 600000)`).ok).toBe(true);

  const { g } = newGame();
  goBackstage(g);
  const cash0 = cash(g);
  const r = J(g, `GAME.mut.scfinance.signGuarantee('FRS1', 600000)`);
  expectBlocked(r, 600000);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  const ok = J(g, `GAME.mut.scfinance.signGuarantee('FRS1', 600000, { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(ok.guarantee.amount).toBe(600000);
  expect(cash(g)).toBe(cash0); // 签约当下仍不动现金

  const small = newGame();
  goBackstage(small.g);
  expect(J(small.g, `GAME.mut.scfinance.signGuarantee('FRS1', 400000)`).ok).toBe(true);
});

test('子公司独立授信：申请核额处拦（敞口=核定额度），提款不重复拦', () => {
  const plain = newGame();
  const app = J(plain.g, `GAME.mut.groupfin.applyCredit('${plain.subId}', true)`);
  expect(app).toMatchObject({ ok: true, limitYuan: 720000, guaranteed: true });

  const { g, subId } = newGame();
  goBackstage(g);
  const cash0 = cash(g);
  const snap = ev(g, 'JSON.stringify(GAME.state.groupfin)');
  const r = J(g, `GAME.mut.groupfin.applyCredit('${subId}', true)`);
  expectBlocked(r, 720000);
  expect(r.limitYuan).toBe(720000);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'JSON.stringify(GAME.state.groupfin)')).toBe(snap);
  expect(J(g, 'groupfinOverview()').subs[0].credit).toBeNull();
  const ok = J(g, `GAME.mut.groupfin.applyCredit('${subId}', true, { founderConfirmed: true })`);
  expect(ok).toMatchObject({ ok: true, limitYuan: 720000 });
  expect(cash(g)).toBe(cash0); // 申请本身不动现金
  /* 额度已由老板确认，额度内提款哪怕单笔过线也不再重复拦 */
  const draw = J(g, `GAME.mut.groupfin.drawCredit('${subId}', 600000)`);
  expect(draw).toMatchObject({ ok: true, amountYuan: 600000, debtYuan: 600000 });

  /* 不担保核额 45 万没到线，退居二线也照旧申请 */
  const small = newGame();
  goBackstage(small.g);
  const app2 = J(small.g, `GAME.mut.groupfin.applyCredit('${small.subId}', false)`);
  expect(app2).toMatchObject({ ok: true, limitYuan: 450000, guaranteed: false });
});

test('供应商年框：敞口按一年订量×签约时到手价估算，拦在交保证金之前', () => {
  const plain = newGame();
  const big = frameworkQty(plain.g, 600000);
  expect(big.commitValue).toBeGreaterThanOrEqual(500000);
  const signed = J(plain.g, `GAME.mut.kitchen.signFramework('sup-meat', ${big.qty})`);
  expect(signed.ok).toBe(true);
  expect(signed.deal.commitValue).toBe(big.commitValue);

  const { g } = newGame();
  goBackstage(g);
  const big2 = frameworkQty(g, 600000);
  const cash0 = cash(g);
  const rel0 = ev(g, `kitchenSupplierById('sup-meat').rel`);
  const deals0 = ev(g, 'kitchenState().deals.length');
  const r = J(g, `GAME.mut.kitchen.signFramework('sup-meat', ${big2.qty})`);
  expectBlocked(r, big2.commitValue);
  expect(r.commitValue).toBe(big2.commitValue);
  expect(r.reason).toContain('按今天到手价');
  expect(r.reason).toContain('估算');
  expect(cash(g)).toBe(cash0); // 保证金没交
  expect(ev(g, 'kitchenState().deals.length')).toBe(deals0);
  expect(ev(g, `kitchenSupplierById('sup-meat').rel`)).toBe(rel0);
  const ok = J(g, `GAME.mut.kitchen.signFramework('sup-meat', ${big2.qty}, { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(ok.deal.commitValue).toBe(big2.commitValue);
  expect(cash(g)).toBe(cash0 - ok.deal.deposit);

  const small = newGame();
  goBackstage(small.g);
  const smallQty = frameworkQty(small.g, 300000);
  expect(smallQty.commitValue).toBeLessThan(500000);
  expect(J(small.g, `GAME.mut.kitchen.signFramework('sup-meat', ${smallQty.qty})`).ok).toBe(true);
});

test('年框没行情价估算不出：先不签、明说不编数，零副作用', () => {
  const { g } = newGame();
  goBackstage(g);
  ev(g, `kitchenSupplyUnitPrice = function () { return 0; };`);
  const cash0 = cash(g);
  const deals0 = ev(g, 'kitchenState().deals.length');
  const r = J(g, `GAME.mut.kitchen.signFramework('sup-meat', 40000)`);
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBeUndefined();
  expect(r.reason).toContain('没行情价');
  expect(r.reason).toContain('算不出这一年承诺值多少钱');
  expect(r.reason).toContain('免得编数');
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'kitchenState().deals.length')).toBe(deals0);
});

test('界面入口接确认重试：票据/担保/授信按钮先拦下请老板确认', () => {
  const { g, subId } = newGame();
  const scfHtml = ev(g, 'scfinanceHTML()');
  expect(scfHtml).toContain('GAME.mut.scfinance.issueNote(');
  expect(scfHtml).toContain('GAME.mut.scfinance.signGuarantee(');
  expect(scfHtml).toContain('needFounderConfirm');
  expect(scfHtml).toContain('{founderConfirmed:true}');
  expect(scfHtml).toContain('你确认亲手拍板开这张承兑票据吗？');
  expect(scfHtml).toContain('你确认亲手拍板替这家加盟店担保这笔贷款吗？');
  const gfHtml = ev(g, 'groupfinHTML()');
  expect(gfHtml).toContain(`GAME.mut.groupfin.applyCredit('${subId}',true)`);
  expect(gfHtml).toContain('needFounderConfirm');
  expect(gfHtml).toContain('{founderConfirmed:true}');
  expect(gfHtml).toContain('你确认亲手拍板给这家子公司申请这笔授信吗？');
  expect(scfHtml + gfHtml).not.toMatch(ARCH);
});
