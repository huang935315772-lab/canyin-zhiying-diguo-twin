/* 估值与财务系统（sandbox/finance/ 十文件）模块级深测。
 * 对照：VALUATION-DESIGN.md §13 测试表 + team-prep/testing/invariants-checklist.md
 * C 组 13 条（C1–C13）逐条落位，并补任务书重点不变量（月度快照逐项重算、
 * 备考表三态、只读铁律、哈希覆盖、存档往返、报告合成规则等）。
 * 加载走 newmods-harness 的 createGameWithNewMods()（含 finance 十文件，
 * 顺序 accounting→…→valuation-report）；SIM 用桩注入（put），只测 finance
 * 侧读 SIM 的口径，不测 SIM 本体。
 * 存档往返：payload 构建走真实 save.js/twinsave.js（format 仍为 1）；
 * valuation 域的恢复按 VALUATION-SPLICE.md ②c 的规定动作在本测试内执行
 * （save.js 本体的 ②c 恢复行属集成拼接项，未拼前不在本文件断言范围）。 */
import { test, expect, describe } from 'vitest';
import fc from 'fast-check';
import { createGameWithNewMods, loadNewMods } from './newmods-harness.js';
import { createGame, ev, put } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
function fresh() { return createGameWithNewMods(); }

/* 健康门店 fixture：8 家详细店（total=8，无聚合组）+ 1 个月真实快照。
 * 单店月营收 ¥540,000、集团月 EBITDA ¥1,667,200（分口径见 group）。 */
function healthy(g) {
  ev(g, `(function(){
    var list = [];
    for (var i = 1; i <= 8; i++) list.push({ id: i, name: '行无疆·广州' + i + '店', city: '广州', area: 200, staff: 10, health: 85, open: '2024-01-01', revenue: 6000, revTotal: 4320000 });
    GAME.state.stores.list = list; GAME.state.stores.total = 8;
    var per = list.map(function (s) { return { id: s.id, name: s.name, city: '广州', revC: 54000000, foodC: 20520000, rentC: 2400000, laborC: 4500000, days: 30 }; });
    vstate().finHistory.push({ ym: '2026-11', closedDay: 200, days: 30, source: 'live',
      group: { revC: 432000000, foodC: 164160000, rentC: 19200000, laborStoreC: 36000000, laborHqC: 20000000, utilC: 25920000, delivCostC: 0, ebitdaC: 166720000, taxPaidC: 0, citRateBp: 500 },
      perStore: per, cohorts: [], bs: null, citLossCarryC: 0 });
  })()`);
}
/* SIM 桩：lastSettle / tax 累积 / calcTax / payroll 四个只读面。 */
function simStub(g, over) {
  const base = {
    lastSettle: { day: 213, rev: 1000, profit: 100, perStore: [{ store: '天河城店', revC: 100000, rentC: 10000, laborC: 20000, foodC: 38000, profitC: 32000 }] },
    tax: { accruedMonth: { rev: 30000, food: 11400, rent: 3000, labor: 6000, util: 1800, days: 5 }, accruedQuarter: { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 }, pendingReturns: [], paidTotal: 0, carryoverCredit: 0 },
    calcTax: function () { return { citRate: 0.05, totalTax: 100 }; },
    calcPayrollSummary: function () { return { totalCost: 50000 }; },
  };
  put(g, 'SIM', Object.assign(base, over || {}));
}
/* 可比公司 fixture：写入 capital.peers（valCompAdapter 的主数据源）。 */
function peers(g, list) { put(g, '__peers', list); ev(g, 'GAME.state.capital = { peers: __peers }'); }
function peer(multX, growthBp) {
  return { name: '同行' + multX + '-' + growthBp, revC: 100000000, ebitdaC: 50000000, evC: Math.round(multX * 50000000), netIncomeC: 20000000, mcapC: 1200000000, debtC: 0, cashC: 0, growthBp: growthBp, source: 'sim' };
}

/* ================= 加载与参数区 ================= */
describe('加载与参数', () => {
  test('十文件加载完成：VAL_READY 与关键函数齐全', () => {
    const g = fresh();
    expect(ev(g, 'VAL_READY')).toBe(true);
    for (const fn of ['valRunValuation', 'valRunDCF', 'valComputeWACC', 'valSensitivity', 'valRunComps', 'valRunCompTx', 'valBridge', 'valBuildBS', 'valFinalizeMonth', 'valRecomputeReport', 'valLatestSummary', 'valAddAdjustment', 'valReviewAdjustment', 'valMacroAdapter', 'valDebtAdapter', 'valRestore'])
      expect(ev(g, 'typeof ' + fn)).toBe('function');
  });
  test('参数区出厂值与设计稿一致（口径/预测期/保留上限）', () => {
    const g = fresh();
    const p = ev(g, 'VAL_PARAMS');
    expect(p.caliberVer).toBe('VAL-CALIBER-1');
    expect(p.forecastYears).toBe(5);
    expect(p.snapshotKeepMonths).toBe(120);
    expect(p.reportsKeep).toBe(60);
    expect(p.compMinSamples).toBe(3);
    expect(p.divergeBp).toBe(4000);
    expect(p.rfFallbackBp).toBe(260);
  });
  test('参数版本：改参数 = 新版本，旧版本冻结可回读', () => {
    const g = fresh();
    const r = ev(g, `(function(){ var p1 = valEnsureParamSet(); var p2 = valNewParamSet({ gBaseBp: 150 }, '测试调整'); var back = valParamSet(1); return { v1: p1.ver, v2: p2.ver, backG: back.values.gBaseBp, newG: p2.values.gBaseBp, count: vstate().paramSets.length }; })()`);
    expect(r.v1).toBe(1); expect(r.v2).toBe(2);
    expect(r.backG).toBe(200); expect(r.newG).toBe(150); expect(r.count).toBe(2);
  });
});

/* ================= C1/C3/C6 DCF ================= */
describe('C1 DCF 已知答案', () => {
  test('永续终值口径：5 年等额 FCFF 手算逐分一致', () => {
    const g = fresh();
    const d = ev(g, 'valRunDCF([1000000,1000000,1000000,1000000,1000000], 1000, 200, null, null)');
    expect(d.ok).toBe(true);
    // 手算：PV = Σ 1e6/1.1^t = 909091+826446+751315+683013+620921
    expect(d.pvRows.map(r => r.pvC)).toEqual([909091, 826446, 751315, 683013, 620921]);
    expect(d.pvFcffC).toBe(3790786);
    // TV = 1e6×1.02/(0.10−0.02) = 12,750,000；PV(TV) = TV/1.1^5
    expect(d.tvPerpC).toBe(12750000);
    expect(d.pvTvPerpC).toBe(7916747);
    expect(d.evPerpC).toBe(11707533);
  });
  test('退出倍数口径：TV = 退出年 EBITDA × 倍数，单独成立', () => {
    const g = fresh();
    const d = ev(g, 'valRunDCF([1000000,1000000,1000000,1000000,1000000], 1000, 200, 80000, 5000000)');
    expect(d.tvExitC).toBe(40000000); // 5,000,000 × 8.0
    expect(d.pvTvExitC).toBe(24836853);
    expect(d.evExitC).toBe(28627639);
    expect(d.evPerpC).toBe(11707533); // 双终值互不污染
  });
  test('fast-check：任意 FCFF 序列与独立复算逐分一致且确定性', () => {
    const g = fresh();
    fc.assert(fc.property(
      fc.array(fc.integer({ min: 1, max: 10_000_000 }), { minLength: 1, maxLength: 7 }),
      fc.integer({ min: 400, max: 2000 }), fc.integer({ min: 0, max: 300 }),
      (series, waccBp, gBp) => {
        if (waccBp <= gBp) return true;
        const a = ev(g, `valRunDCF(${JSON.stringify(series)}, ${waccBp}, ${gBp}, null, null)`);
        const b = ev(g, `valRunDCF(${JSON.stringify(series)}, ${waccBp}, ${gBp}, null, null)`);
        if (JSON.stringify(a) !== JSON.stringify(b)) return false;
        const w = waccBp / 10000;
        let pv = 0; series.forEach((f, i) => { pv += Math.round(f / Math.pow(1 + w, i + 1)); });
        const tv = Math.round(Math.round(series[series.length - 1] * (10000 + gBp) / 10000) / ((waccBp - gBp) / 10000));
        const pvTv = Math.round(tv / Math.pow(1 + w, series.length));
        return a.pvFcffC === pv && a.tvPerpC === tv && a.evPerpC === pv + pvTv;
      }), { numRuns: 40 });
  });
});
describe('C3 终值守卫 / C6 负现金流', () => {
  test('WACC ≤ g 必须报错不出数；g = WACC − 1bp 正常出数', () => {
    const g = fresh();
    expect(ev(g, 'valRunDCF([100000], 800, 800, null, null)')).toMatchObject({ ok: false, error: 'WACC_NOT_GT_G' });
    expect(ev(g, 'valRunDCF([100000], 800, 900, null, null)')).toMatchObject({ ok: false, error: 'WACC_NOT_GT_G' });
    expect(ev(g, 'valRunDCF([100000], 800, 799, null, null).ok')).toBe(true);
    expect(ev(g, 'valRunDCF([100000], null, 200, null, null)')).toMatchObject({ ok: false, error: 'WACC_MISSING' });
  });
  test('FCFF 前两年为负、后段转正 → 仍出数', () => {
    const g = fresh();
    const d = ev(g, 'valRunDCF([-500000,-200000,300000,600000,900000], 900, 200, null, null)');
    expect(d.ok).toBe(true); expect(d.evPerpC).toBeGreaterThan(0);
  });
  test('FCFF 全程为负 → 标不适用、不出值（§13 C6）', () => {
    const g = fresh();
    const d = ev(g, 'valRunDCF([-100,-200,-300], 800, 200, null, null)');
    expect(d.ok).toBe(false); expect(d.error).toBe('FCFF_ALL_NEGATIVE');
    expect(d.evPerpC).toBeUndefined();
  });
});

/* ================= C2 WACC ================= */
describe('C2 WACC 与取数', () => {
  test('手算复核：Ke/Kd/T/权重/WACC 全链逐项对上', () => {
    const g = fresh();
    const w = ev(g, 'valComputeWACC()');
    // 开局：bank 在场 LPR y5=3.50% → Rf = 350+40 = 390；Ke = 390 + 1.00×550 = 940
    expect(w.rfBp).toBe(390); expect(w.keBp).toBe(940);
    // 无 op385：Kd = 旧贷补录 435；T 无 SIM 时走小微 500
    expect(w.kdBp).toBe(435); expect(w.tBp).toBe(500);
    const tot = w.dC + w.eC;
    expect(w.waccBp).toBe(Math.round((w.eC * 940 + w.dC * 435 * (10000 - 500) / 10000) / tot));
    expect(w.wD + w.wE).toBeGreaterThanOrEqual(9999); expect(w.wD + w.wE).toBeLessThanOrEqual(10001);
  });
  test('Kd 读 op385 实际台账利率 3.85%（加权逐分）', () => {
    const g = fresh();
    ev(g, `GAME.state.money.loan = 200000; GAME.state.money.loans = [{ id: 'op385-x', kind: 'op385', principal: 200000, balance: 200000, rate: 0.0385, takenDay: 214 }];`);
    const d = ev(g, 'valDebtAdapter()');
    expect(d.op385C).toBe(20000000); expect(d.oldLoanC).toBe(0);
    expect(d.kdBp).toBe(385);
    // 混合：旧贷 ¥180 万 @4.35%（补录参数）+ op385 ¥20 万 @3.85% → 加权 430bp
    const g2 = fresh();
    ev(g2, 'GAME.mut.money.borrowOp385(200000)');
    expect(ev(g2, 'valDebtAdapter().kdBp')).toBe(Math.round((180000000 * 435 + 20000000 * 385) / 200000000));
  });
  test('LPR 路径对齐：读 bank.lpr.y5（非 bank.macro.lpr5yBp）；bank 缺席降级参数表并标过渡', () => {
    const g = fresh();
    const m1 = ev(g, 'valMacroAdapter()');
    expect(m1.lpr5yBp).toBe(350); expect(m1.rfBp).toBe(390); expect(m1.transition).toBe(false);
    ev(g, 'GAME.state.bank = null');
    const m2 = ev(g, 'valMacroAdapter()');
    expect(m2.transition).toBe(true); expect(m2.rfBp).toBe(260);
    expect(m2.source).toContain('估'); /* v2.70 文案改游戏世界说法 */
  });
  test('T 读 SIM.calcTax 实际档：calcTax 返回 25% 时 WACC 的 T = 2500bp', () => {
    const g = fresh();
    simStub(g, { calcTax: function () { return { citRate: 0.25, totalTax: 0 }; } });
    expect(ev(g, 'valComputeWACC().tBp')).toBe(2500);
    const g2 = fresh();
    simStub(g2, { calcTax: function () { return { citRate: 0.05, totalTax: 0 }; } });
    expect(ev(g2, 'valComputeWACC().tBp')).toBe(500);
  });
  test('预测税规模守卫：年利润超小微上限 ¥300 万自动切 25%，小规模保持 5%', () => {
    const g = fresh(); healthy(g);
    const yrs = ev(g, 'valForecast(valEnsureParamSet(), VAL_SCENARIOS.base).years');
    expect(yrs.every(y => y.taxRateBp === 2500)).toBe(true);
    expect(yrs[0].taxNote || '').toContain('25%');
    const g2 = fresh();
    ev(g2, `(function(){ // 小规模：单店快照，口径与预测公式自洽（租金=面积×120、人工=人数×150×30）
      GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', area: 100, staff: 3, health: 85, open: '2024-01-01', revenue: 2000, revTotal: 1440000 }];
      GAME.state.stores.total = 1;
      vstate().finHistory.push({ ym: '2026-11', closedDay: 200, days: 30, source: 'live',
        group: { revC: 6000000, foodC: 2280000, rentC: 1200000, laborStoreC: 1350000, laborHqC: 50000, utilC: 360000, delivCostC: 0, ebitdaC: 760000, taxPaidC: 0, citRateBp: 500 },
        perStore: [{ id: 1, name: '行无疆·广州1店', city: '广州', revC: 6000000, foodC: 2280000, rentC: 1200000, laborC: 1350000, days: 30 }], cohorts: [], bs: null, citLossCarryC: 0 });
    })()`);
    const yrs2 = ev(g2, 'valForecast(valEnsureParamSet(), VAL_SCENARIOS.base).years');
    expect(yrs2[0].taxRateBp).toBe(500);
  });
  test('净资产 ≤ 0 且无上期报告：WACC 不出值，E 如实报原值（废除兜底 1 分塌缩）', () => {
    const g = fresh();
    ev(g, 'GAME.state.money.cash = -5000000'); // 备考净资产为负
    const w = ev(g, 'valComputeWACC()');
    expect(w.eInvalid).toBe(true);
    expect(w.waccBp).toBe(null);
    expect(w.wD).toBe(null); expect(w.wE).toBe(null);
    expect(w.eC).toBeLessThanOrEqual(0); // 如实报净资产原值，不是兜底的 1 分
    expect(w.missing.join(' ')).toContain('不出值');
    // 收益法随之不出值（与全负现金流守卫同口径）
    expect(ev(g, 'valRunDCF([100000, 200000], valComputeWACC().waccBp, 200, null, null)')).toMatchObject({ ok: false, error: 'WACC_MISSING' });
  });
  test('E 取数：有上期报告后 WACC 的 E = 上期股权价值', () => {
    const g = fresh(); healthy(g);
    ev(g, 'GAME.state.money.cash = 3000000'); // 偿付能力前提：缺省现金下备考净资产被 ¥180 万旧贷压成负数，按 2026-12-04 定案 DCF 不出值、无从生成上期股权价值
    const r = ev(g, `(function(){ var rep = valRunValuation({ _noArch: true }); var w = valComputeWACC(); return { eq: rep.bridge.equityC, eC: w.eC, src: w.eSource }; })()`);
    expect(r.eC).toBe(r.eq); expect(r.src).toContain('上期');
  });
});

/* ================= C4/C5/C8 桥与备考表 ================= */
describe('C4 股权桥恒等式', () => {
  test('fast-check：任意备考表下桥逐分恒等，净债务 = 债务 − 现金', () => {
    const g = fresh();
    fc.assert(fc.property(
      fc.integer({ min: -1_000_000_000, max: 1_000_000_000 }),
      fc.integer({ min: 0, max: 500_000_000 }), fc.integer({ min: 0, max: 500_000_000 }), fc.integer({ min: 0, max: 100_000_000 }),
      (evC, cashC, debtC, nonOpC) => {
        const b = ev(g, `valBridge(${evC}, { cashC: ${cashC}, debtC: ${debtC}, nonOpAssetsC: ${nonOpC}, day: 214 })`);
        return b.equityC === evC + cashC - debtC + nonOpC - b.minorityC - b.prefC
          && b.netDebtC === debtC - cashC && b.evC === evC;
      }), { numRuns: 40 });
  });
  test('结构断言：现金/债务各出现一次，无租赁负债行（C5 费用化口径）', () => {
    const g = fresh();
    const b = ev(g, 'valBridge(1000000, { cashC: 100, debtC: 200, nonOpAssetsC: 0, day: 214 })');
    const keys = Object.keys(b);
    expect(keys.filter(k => /cash/i.test(k))).toEqual(['cashC']);
    expect(keys.filter(k => /debt/i.test(k)).sort()).toEqual(['debtC', 'netDebtC']);
    expect(keys.some(k => /lease/i.test(k) && /liab|debt|C$/.test(k))).toBe(false);
    expect(b.leaseNote).toContain('不另扣租赁负债');
    const bs = ev(g, 'valBuildBS()');
    expect(bs.leaseCaliber).toContain('费用化');
    expect(bs.caliberVer).toBe('VAL-CALIBER-1');
  });
  test('C8 负净资产：报告出资产基础法补充提示 + 局限性显著披露，收益法不出值，桥随 DCF 无值而缺省（v1.8 任务 4，按稿 §13）', () => {
    const g = fresh(); healthy(g);
    ev(g, 'GAME.state.money.cash = -5000000'); // 现金深负 → 备考净资产为负
    const r = ev(g, `(function(){ var rep = valRunValuation({ _noArch: true }); return { neg: rep.negativeNetAssets, lim: rep.limitations.join(' '), bridge: rep.bridge, dcfOk: rep.dcfBase.ok, waccBp: rep.wacc.waccBp, assetBase: rep.assetBase, bsNet: rep.bs.netAssetsC, html: valReportHTML(rep) }; })()`);
    expect(r.neg).toBe(true);
    expect(r.bsNet).toBeLessThan(0);
    expect(r.assetBase).toBeTruthy();
    expect(r.assetBase.valueC).toBe(r.bsNet); // 资产基础法提示 = 备考净资产
    expect(r.assetBase.valueC).toBeLessThan(0);
    expect(r.lim).toContain('净资产为零或为负');
    expect(r.lim).toContain('资产基础法');
    expect(r.lim).toContain('不出值');
    expect(r.html).toContain('资产基础法补充提示'); // 报告页显著披露，不只在局限清单里
    expect(r.html).toContain('不高于零');
    expect(r.waccBp).toBe(null);      // 权重不成立 → 无 WACC
    expect(r.dcfOk).toBe(false);      // 收益法不出值
    expect(r.bridge).toBe(null);      // 无 EV 则无桥（桥恒等式本身由 C4 在有值时锁定）
  });
  test('资产基础法补充提示恒有：净资产为正时 valueC 仍等于备考净资产', () => {
    const g = fresh(); healthy(g); simStub(g);
    const r = ev(g, `(function(){ var rep = valRunValuation({ _noArch: true }); return { neg: rep.negativeNetAssets, assetBase: rep.assetBase, bsNet: rep.bs.netAssetsC }; })()`);
    expect(r.assetBase).toBeTruthy();
    expect(r.assetBase.valueC).toBe(r.bsNet);
  });
});
describe('备考资产负债表', () => {
  test('恒等式与三态标注逐行成立', () => {
    const g = fresh();
    const bs = ev(g, 'valBuildBS()');
    expect(bs.assetsC).toBe((bs.cashC || 0) + bs.storeNetC + bs.depositC + (bs.invC || 0));
    expect(bs.liabC).toBe((bs.debtC || 0) + (bs.apApproxC || 0) + (bs.taxPayableC || 0) + (bs.payrollPayableC || 0));
    expect(bs.netAssetsC).toBe(bs.assetsC - bs.liabC);
    expect(bs.cashState).toBe('实账'); expect(bs.invState).toBe('缺失');
    expect(bs.storeNetState).toBe('估算'); expect(bs.depositState).toBe('估算');
    expect(bs.note).toBe('备考重构，非审计报表');
    expect(bs.debtC).toBe(180000000); // ¥180 万旧贷全额在账
  });
  test('折旧逐店可重算：满 5 年店净值 0、新店净值 = 投入全额', () => {
    const g = fresh();
    ev(g, `(function(){ GAME.state.stores.list = [
      { id: 1, name: '老店', city: '广州', area: 100, staff: 5, health: 80, open: '2021-12-01' },
      { id: 2, name: '新店', city: '广州', area: 100, staff: 5, health: 80, open: '2026-12-01' }];
      GAME.state.stores.total = 2; })()`);
    const bs = ev(g, 'valBuildBS()');
    // 单店投入 11,600,000 分；老店月龄 60 → 净值 0；新店月龄 0 → 全额
    expect(bs.storeNetC).toBe(11600000);
    expect(bs.daMonthlyC).toBe(Math.round(11600000 / 60) * 2);
    expect(bs.depositC).toBe(100 * 120 * 100 * 2 * 2); // 两店：月租×2 个月
  });
  test('期初表冻结：两次调用同一记录，投入 + 留存 = 净资产，拆分带披露', () => {
    const g = fresh();
    const r = ev(g, `(function(){ var a = valEnsureOpeningBS(); var b = valEnsureOpeningBS(); return { same: a === b, sum: a.investedC + a.retainedC, net: a.bs.netAssetsC, frozen: a.frozen, note: a.splitNote }; })()`);
    expect(r.same).toBe(true); expect(r.sum).toBe(r.net); expect(r.frozen).toBe(true);
    expect(r.note).toContain('估算');
  });
});

/* ================= 月度快照层 ================= */
describe('月度快照采集（§2.2）', () => {
  test('日界滞后采集：逐店四项逐分入账，同日重复采集不双记', () => {
    const g = fresh(); simStub(g);
    expect(ev(g, '_valCollectSettledDay(213)')).toBe(true);
    expect(ev(g, '_valCollectSettledDay(213)')).toBe(false);
    const acc = ev(g, 'vstate()._acc');
    expect(acc.days).toBe(1);
    expect(acc.revC).toBe(100000); expect(acc.foodC).toBe(38000);
    expect(acc.rentC).toBe(10000); expect(acc.laborStoreC).toBe(20000);
    expect(acc.perStore['1'].revC).toBe(100000);
  });
  test('未结算日不采不补：lastSettle 对不上号直接跳过', () => {
    const g = fresh(); simStub(g);
    expect(ev(g, '_valCollectSettledDay(200)')).toBe(false);
    expect(ev(g, 'vstate()._acc')).toBe(null);
  });
  test('税月度副本防清零守卫：accruedMonth 天数回落后不覆盖已留存副本', () => {
    const g = fresh(); simStub(g);
    ev(g, '_valCollectSettledDay(213)');
    ev(g, `SIM.tax.accruedMonth = { rev: 999, food: 1, rent: 1, labor: 1, util: 1, days: 2 };
           SIM.lastSettle = { day: 214, rev: 1000, profit: 100, perStore: [{ store: '天河城店', revC: 100000, rentC: 10000, laborC: 20000, foodC: 38000, profitC: 32000 }] };`);
    ev(g, '_valCollectSettledDay(214)');
    const tm = ev(g, 'vstate()._acc.taxMonth');
    expect(tm.days).toBe(5); expect(tm.rev).toBe(30000); // 仍是旧副本
  });
  test('跨月定格：快照逐项可重算（EBITDA 公式/逐店求和/月末现金）', () => {
    const g = fresh(); simStub(g);
    ev(g, '_valCollectSettledDay(213)');
    ev(g, `SIM.lastSettle = { day: 244, rev: 500, profit: 50, perStore: [{ store: '天河城店', revC: 50000, rentC: 5000, laborC: 10000, foodC: 19000, profitC: 16000 }] };`);
    ev(g, '_valCollectSettledDay(244)'); // 2027-01 的结算日 → 先定格 2026-12
    const h = ev(g, 'vstate().finHistory');
    expect(h.length).toBe(1);
    const s = h[0];
    expect(s.ym).toBe('2026-12'); expect(s.source).toBe('live'); expect(s.days).toBe(1);
    const gr = s.group;
    expect(gr.revC).toBe(100000);
    expect(gr.ebitdaC).toBe(gr.revC - gr.foodC - gr.rentC - gr.laborStoreC - gr.laborHqC - gr.utilC - gr.delivCostC);
    expect(gr.laborHqC).toBe(5000000); // payroll 桩 ¥50,000 → 分
    expect(gr.utilC).toBe(Math.round(100000 * 6 / 100));
    expect(s.perStore.reduce((n, p) => n + p.revC, 0)).toBe(gr.revC);
    expect(s.bs.cashC).toBe(1266570000); // 定格时点 money.cash ¥12,665,700
    expect(s.delivState).toBe('缺失'); // 无 delivery 域如实标缺失
  });
  test('配送净成本从 delivery 台账逐笔求和入账', () => {
    const g = fresh(); simStub(g);
    ev(g, `GAME.state.delivery = { ledger: [{ day: 213, total: 120.5 }, { day: 213, total: 30 }, { day: 212, total: 999 }] }`);
    ev(g, '_valCollectSettledDay(213)');
    ev(g, `SIM.lastSettle = { day: 244, rev: 0, profit: 0, perStore: [] };`);
    ev(g, '_valCollectSettledDay(244)');
    const s = ev(g, 'vstate().finHistory[0]');
    expect(s.group.delivCostC).toBe(15050); // (120.5+30)×100，212 日那笔不入
    expect(s.delivState).toBe('实账');
  });
  test('120 个月环形：定格第 121 个月后仍只留 120 条且最旧被顶掉', () => {
    const g = fresh(); simStub(g);
    ev(g, `(function(){ var st = vstate(); for (var i = 0; i < 120; i++) st.finHistory.push({ ym: 'Y' + i, closedDay: i, days: 30, source: 'live', group: { revC: 0, foodC: 0, rentC: 0, laborStoreC: 0, laborHqC: 0, utilC: 0, delivCostC: 0, ebitdaC: 0, taxPaidC: 0, citRateBp: 500 }, perStore: [], cohorts: [], bs: null, citLossCarryC: 0 }); })()`);
    ev(g, '_valCollectSettledDay(213)');
    const r = ev(g, `(function(){ var snap = valFinalizeMonth(); var st = vstate(); return { len: st.finHistory.length, first: st.finHistory[0].ym, got: !!snap }; })()`);
    expect(r.got).toBe(true); expect(r.len).toBe(120); expect(r.first).toBe('Y1');
  });
  test('拼凑基期：标 stitched 与真实快照分开计数，满 12 个月 live 后退役', () => {
    const g = fresh(); simStub(g);
    const s = ev(g, 'valBuildStitched()');
    expect(s.source).toBe('stitched');
    expect(ev(g, 'valBuildStitched()')).toBe(null); // 只拼一次
    let st = ev(g, 'valHistoryStats()');
    expect(st).toMatchObject({ liveMonths: 0, stitchedMonths: 1, stitchedRetired: false });
    ev(g, `(function(){ var v = vstate(); for (var i = 0; i < 12; i++) v.finHistory.push({ ym: 'L' + i, closedDay: i, days: 30, source: 'live', group: { revC: 1, ebitdaC: 1 }, perStore: [], cohorts: [] }); })()`);
    st = ev(g, 'valHistoryStats()');
    expect(st.liveMonths).toBe(12); expect(st.stitchedRetired).toBe(true);
  });
  test('cohorts：详细店按城市分组，聚合组按单店均值估算且标 estimated', () => {
    const g = fresh();
    const c = ev(g, `_valBuildCohorts([{ city: '广州', revC: 300 }, { city: '广州', revC: 100 }, { city: '深圳', revC: 200 }], 600, 600)`);
    const gz = c.find(x => x.city === '广州'); const agg = c.find(x => x.key === 'agg');
    expect(gz.stores).toBe(2); expect(gz.revC).toBe(400);
    // 聚合组店数 = 总店数 − GAME 详细店数（详细数以宿主实际 list 为准）
    const detailed = ev(g, '(GAME.state.stores.list || []).length');
    expect(agg.stores).toBe(68 - detailed);
    expect(agg.revC).toBe(Math.round(600 / Math.max(1, detailed) * agg.stores));
    expect(agg.source).toBe('estimated');
  });
});

/* ================= C13 正常化调整 ================= */
describe('C13 正常化调整台账', () => {
  test('未审调整不进计算；已审才进，扣减方向正确', () => {
    const g = fresh();
    const r = ev(g, `(function(){
      var a = valAddAdjustment({ item: '关店损失', category: 'closureLoss', adjAmtC: 100000, origAmtC: 120000, reason: '北京1店关停', evidenceRef: { kind: 'event', id: 'EV1' } });
      var before = valApprovedAdjC(null).netC;
      valReviewAdjustment(a.id, true);
      var b = valAddAdjustment({ item: '资产减值', category: 'impairment', adjAmtC: 30000, direction: 'deduct' });
      valReviewAdjustment(b.id, true);
      var c = valAddAdjustment({ item: '一次性损益', category: 'nonRecurring', adjAmtC: 999999 });
      valReviewAdjustment(c.id, false);
      var after = valApprovedAdjC(null);
      return { before: before, net: after.netC, add: after.addBackC, ded: after.deductC, n: after.list.length };
    })()`);
    expect(r.before).toBe(0);
    expect(r.add).toBe(100000); expect(r.ded).toBe(30000); expect(r.net).toBe(70000); expect(r.n).toBe(2);
  });
  test('调整记录字段齐全（原额/调整额/理由/依据/审核人/参数版本）', () => {
    const g = fresh();
    const a = ev(g, `valAddAdjustment({ item: '关店损失', category: 'closureLoss', origAmtC: 120000, adjAmtC: 100000, reason: '关停', evidenceRef: { kind: 'approval', id: 'A1' }, proposedBy: '财务管理中心' })`);
    for (const k of ['id', 'period', 'item', 'category', 'origAmtC', 'adjAmtC', 'direction', 'reason', 'evidenceRef', 'proposedBy', 'reviewer', 'status', 'paramVer'])
      expect(a).toHaveProperty(k);
    expect(a.status).toBe('待审'); expect(a.reviewer).toBe('审计风控中心');
  });
  test('黑名单：精确名与加后缀写法都必须被驳回', () => {
    const g = fresh();
    const r = ev(g, `(function(){
      var out = {};
      ['日常食材', '日常人工', '日常租金', '常态营销', '例行维修', '日常食材采购', '例行维修保养'].forEach(function (item) {
        var a = valAddAdjustment({ item: item, adjAmtC: 1000 });
        out[item] = valReviewAdjustment(a.id, true).status;
      });
      var ok = valAddAdjustment({ item: '关店损失', category: 'closureLoss', adjAmtC: 1000 });
      out['关店损失'] = valReviewAdjustment(ok.id, true).status;
      return out;
    })()`);
    for (const k of ['日常食材', '日常人工', '日常租金', '常态营销', '例行维修', '日常食材采购', '例行维修保养']) expect(r[k]).toBe('驳回');
    expect(r['关店损失']).toBe('已审');
  });
  test('正常化 EBITDA = 账面 + 已审净调整，且只算基期期间内的', () => {
    const g = fresh();
    const r = ev(g, `(function(){
      var a = valAddAdjustment({ item: '关店损失', period: '2026-11', adjAmtC: 50000 });
      valReviewAdjustment(a.id, true);
      var b = valAddAdjustment({ item: '关店损失', period: '2026-10', adjAmtC: 777777 });
      valReviewAdjustment(b.id, true);
      var n = valNormalizedEbitda([{ ym: '2026-11', group: { ebitdaC: 1000000 } }]);
      return n;
    })()`);
    expect(r.bookC).toBe(1000000); expect(r.adjNetC).toBe(50000); expect(r.normalizedC).toBe(1050000);
    expect(r.adjustments.length).toBe(1);
  });
});

/* ================= C7 + 可比公司法 ================= */
describe('可比公司法（§7）', () => {
  test('样本为空 / 有效样本 <3 → 不出值且如实披露', () => {
    const g = fresh();
    expect(ev(g, 'valRunComps(1000000, 10000000)')).toMatchObject({ ok: false, reason: '暂无可比公司数据' });
    peers(g, [peer(10, 300), peer(12, 300)]);
    const c = ev(g, 'valRunComps(1000000, 10000000)');
    expect(c.ok).toBe(false); expect(c.reason).toBe('样本不足'); expect(c.evFromEbitdaC).toBe(null);
  });
  test('中位数选倍：倍数 [6,8,10,12,14] 取中位 10 倍出值', () => {
    const g = fresh();
    peers(g, [6, 8, 10, 12, 14].map(m => peer(m, 300)));
    const c = ev(g, 'valRunComps(60000000, 100000000)'); // 本企业利润率 60% > 样本中位 50%，不触发封顶
    expect(c.ok).toBe(true);
    expect(c.multStats).toMatchObject({ q1: 80000, median: 100000, q3: 120000, n: 5 });
    expect(c.pickedMultBp).toBe(100000);
    expect(c.evFromEbitdaC).toBe(600000000);
    expect(c.evQ1C).toBe(480000000); expect(c.evQ3C).toBe(720000000);
  });
  test('不许套最高倍数：本企业利润率处下半区时倍数以全组中位数为上限', () => {
    const g = fresh();
    // 高倍数组（20–24 倍，增速贴近基准 → 可比评分高）+ 低倍数组（5–7 倍，增速远）
    peers(g, [20, 21, 22, 23, 24].map(m => peer(m, 300)).concat([5, 6, 7].map(m => peer(m, 4000))));
    const c = ev(g, 'valRunComps(5000000, 100000000)'); // 本企业利润率 5%，远低于样本 50%
    expect(c.ok).toBe(true);
    expect(c.multStats.median).toBe(205000);
    expect(c.pickedMultBp).toBe(205000); // 被封顶到全组中位数，而非前 N 家中位 215000，更非最高 240000
    expect(c.pickedMultBp).toBeLessThan(240000);
  });
  test('负 EBITDA 样本剔出倍数组；本企业负 EBITDA 转营收倍数交叉值（C7）', () => {
    const g = fresh();
    peers(g, [peer(10, 300), peer(12, 300), peer(14, 300),
      { name: '亏损同行', revC: 100000000, ebitdaC: -5000000, evC: 800000000, netIncomeC: -1000000, mcapC: 0, debtC: 0, cashC: 0, growthBp: 300, source: 'sim' }]);
    const c = ev(g, 'valRunComps(-1000000, 100000000)');
    expect(c.samples.length).toBe(3); // 亏损样本不在 EBITDA 组
    expect(c.ok).toBe(false); expect(c.evFromEbitdaC).toBe(null);
    expect(c.evFromRevC).not.toBe(null); // 营收倍数交叉值仍给
    expect(c.note).toContain('负');
  });
  test('四分位/中位数工具与独立实现一致（fast-check）', () => {
    const g = fresh();
    fc.assert(fc.property(fc.array(fc.integer({ min: 1, max: 100000 }), { minLength: 1, maxLength: 15 }), (arr) => {
      const med = ev(g, `_valMedian(${JSON.stringify(arr)})`);
      const sorted = arr.slice().sort((x, y) => x - y);
      const m = Math.floor(sorted.length / 2);
      const expMed = sorted.length % 2 ? sorted[m] : Math.round((sorted[m - 1] + sorted[m]) / 2);
      if (med !== expMed) return false;
      const q = ev(g, `_valQuartiles(${JSON.stringify(arr)})`);
      return q.q1 <= q.median && q.median <= q.q3;
    }), { numRuns: 30 });
  });
});
describe('可比交易法（§8，一期只建库）', () => {
  test('零样本如实披露；满 3 笔也只统计倍数、不单独出值', () => {
    const g = fresh();
    expect(ev(g, 'valRunCompTx()')).toMatchObject({ ok: false, reason: '暂无可比交易', evC: null });
    ev(g, `valRecordCompTx({ target: 'A店', type: 'control', priceC: 100000000, revC: 50000000, ebitdaC: 10000000 });
           valRecordCompTx({ target: 'B店', type: 'minority', priceC: 50000000, revC: 40000000, ebitdaC: 8000000 });`);
    expect(ev(g, 'valRunCompTx().ok')).toBe(false);
    ev(g, `valRecordCompTx({ target: 'C店', type: 'control', priceC: 120000000, revC: 60000000, ebitdaC: 10000000 })`);
    const t = ev(g, 'valRunCompTx()');
    expect(t.ok).toBe(true); expect(t.evC).toBe(null); // 一期不出值
    expect(t.controlMedianBp).toBe(110000); // (10x,12x) 中位 11x
    expect(t.minorityMedianBp).toBe(62500);
  });
  test('超 24 个月的交易不进可用样本', () => {
    const g = fresh();
    // day −800 ≈ 2024 年初，距当前（2026-12）34 个月 > 24 个月上限
    ev(g, `(function(){ for (var i = 0; i < 3; i++) valRecordCompTx({ target: '老交易' + i, type: 'control', priceC: 100000000, revC: 50000000, ebitdaC: 10000000, day: -800 }); })()`);
    const t = ev(g, 'valRunCompTx()');
    expect(t.count).toBe(3); expect(t.usable).toBe(0); expect(t.ok).toBe(false);
  });
});

/* ================= C9/C10 预测与敏感性 ================= */
describe('C9/C10 预测与敏感性', () => {
  test('FCFF 公式逐年逐步重算：FCFF = EBIT − 税 + D&A − 维护 − 扩张 − ΔNWC', () => {
    const g = fresh(); healthy(g);
    const yrs = ev(g, 'valForecast(valEnsureParamSet(), VAL_SCENARIOS.base).years');
    expect(yrs.length).toBe(5);
    for (const y of yrs) {
      expect(y.ebitC).toBe(y.ebitdaC - y.daC);
      expect(y.fcffC).toBe(y.ebitC - y.taxC + y.daC - y.maintCapexC - y.expCapexC - y.dNwcC);
    }
  });
  test('C9 单调性：SSSG 悲观 < 基准 < 乐观 ⇒ 营收与 EV 同序', () => {
    const g = fresh(); healthy(g);
    const evs = {};
    for (const k of ['pess', 'base', 'opt']) {
      evs[k] = ev(g, `(function(){ var fc = valForecast(valEnsureParamSet(), VAL_SCENARIOS.${k}); var d = valRunDCF(fc.years.map(function (y) { return y.fcffC; }), 800, VAL_SCENARIOS.${k}.gBp, null, null); return { rev: fc.years[0].revC, ev: d.evPerpC }; })()`);
    }
    expect(evs.pess.rev).toBeLessThan(evs.base.rev);
    expect(evs.base.rev).toBeLessThan(evs.opt.rev);
    expect(evs.pess.ev).toBeLessThan(evs.base.ev);
    expect(evs.base.ev).toBeLessThan(evs.opt.ev);
  });
  test('C10 敏感性矩阵：WACC↑⇒EV↓、g↑⇒EV↑、倍数↑⇒EV↑，逐格断言且可复算', () => {
    const g = fresh();
    const s = ev(g, 'valSensitivity([1000000,1100000,1200000,1300000,1400000], 900, 6000000, [80000,100000,120000])');
    const m1 = s.waccG;
    expect(m1.waccStepsBp).toEqual([800, 850, 900, 950, 1000]);
    expect(m1.gStepsBp).toEqual([0, 75, 150, 225, 300]);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      if (j > 0) expect(m1.rows[i][j]).toBeGreaterThan(m1.rows[i][j - 1]); // g ↑
      if (i > 0) expect(m1.rows[i][j]).toBeLessThan(m1.rows[i - 1][j]); // WACC ↑
    }
    const spot = ev(g, 'valRunDCF([1000000,1100000,1200000,1300000,1400000], 900, 150, null, null).evPerpC');
    expect(m1.rows[2][2]).toBe(spot);
    const m2 = s.waccMult;
    for (let i = 0; i < 5; i++) for (let j = 1; j < 3; j++) expect(m2.rows[i][j]).toBeGreaterThan(m2.rows[i][j - 1]);
    // 可比样本不足时矩阵二不出（返回 null），如实标注
    expect(ev(g, 'valSensitivity([1000000], 900, 6000000, null).waccMult')).toBe(null);
  });
});

/* ================= C12 只读铁律 ================= */
describe('C12 只读铁律', () => {
  test('估值全流程跑完，经营域（money/stores/employees/inventory）与 SIM 源深比较不变', () => {
    const g = fresh(); healthy(g); simStub(g);
    const snap = () => ev(g, `JSON.stringify({ money: GAME.state.money, stores: GAME.state.stores, employees: GAME.state.employees, inventory: GAME.state.inventory, simTax: SIM.tax, simSettle: SIM.lastSettle })`);
    const before = snap();
    ev(g, 'GAME.state.cross = { arch: [] }'); // 自备档案数组，验唯一允许的域外写
    ev(g, 'valRunValuation()'); // 不带 _noArch：连档案登记的完整流程一起跑
    ev(g, 'valBuildBS(); valForecast(valEnsureParamSet(), VAL_SCENARIOS.base); valRunComps(100, 100); valComputeWACC();');
    expect(snap()).toBe(before);
    // 唯一允许的域外写：档案中心登记一行估值报告（稿 §11.2 明定，行格式与 XARCH 一致）
    const arch = ev(g, 'GAME.state.cross.arch');
    expect(arch.length).toBe(1);
    expect(arch[0][1]).toBe('估值报告'); expect(arch[0][2]).toBe('财务管理中心'); expect(arch[0][4]).toBe('内部');
  });
  test('采集器只写 valuation 域：采集 + 定格后经营域不变、finHistory 只增', () => {
    const g = fresh(); simStub(g);
    const before = ev(g, 'JSON.stringify({ money: GAME.state.money, stores: GAME.state.stores })');
    ev(g, '_valCollectSettledDay(213)');
    ev(g, `SIM.lastSettle = { day: 244, rev: 0, profit: 0, perStore: [] }; _valCollectSettledDay(244);`);
    expect(ev(g, 'JSON.stringify({ money: GAME.state.money, stores: GAME.state.stores })')).toBe(before);
    expect(ev(g, 'vstate().finHistory.length')).toBe(1);
  });
  test('不存在第二本现金账：finance 域内没有任何 cash 余额字段', () => {
    const g = fresh(); healthy(g);
    ev(g, 'valRunValuation({ _noArch: true })');
    const bad = ev(g, `(function(){ var st = vstate(); var bad = []; (st.finHistory || []).forEach(function (s) { if (s.group && typeof s.group.cashC === 'number') bad.push('group.cashC'); }); return bad; })()`);
    expect(bad).toEqual([]);
    // money 仍是唯一资金事实：估值跑完现金与开局一致
    expect(ev(g, 'GAME.state.money.cash')).toBe(12665700);
  });
});

/* ================= 报告与合成（§10/§11） ================= */
describe('报告与区间合成', () => {
  test('报告必备项齐全：基准日/期间/三元组/假设/完整性三态/局限/哈希', () => {
    const g = fresh(); healthy(g);
    ev(g, 'GAME.state.money.cash = 3000000'); // 偿付能力前提（同 C2 E 取数条注）：净资产 ≤ 0 时 DCF 不出值
    const r = ev(g, 'valRunValuation({ _noArch: true })');
    expect(r.dateLabel).toBeTruthy(); expect(r.periodLabel).toContain('最近 1 个月');
    expect(r.versions).toMatchObject({ paramVer: 1, caliberVer: 'VAL-CALIBER-1' });
    expect(r.assumptions.length).toBeGreaterThanOrEqual(5);
    expect(r.integrity.length).toBeGreaterThanOrEqual(10);
    for (const row of r.integrity) expect(['实账', '估算', '缺失']).toContain(row[1]);
    expect(r.limitations.join(' ')).toContain('备考重构，非审计报表');
    expect(r.inputHash).toMatch(/^[0-9a-f]{8}$/);
    expect(r.dcfBase.ok).toBe(true);
    expect(r.bridge.equityC).toBe(r.bridge.evC + r.bridge.cashC - r.bridge.debtC + r.bridge.nonOpC);
  });
  test('合成不是简单平均：按数据完整性定权重（历史 <6 月 → DCF 40%）', () => {
    const g = fresh(); healthy(g);
    ev(g, 'GAME.state.money.cash = 3000000'); // 偿付能力前提（同 C2 E 取数条注）：净资产 ≤ 0 时 DCF 不出值
    peers(g, [14, 14, 14, 14, 14].map(m => peer(m, 300))); // 可比 EV ≈ DCF，差异 <40%（倍数按真实 WACC 689bp 下的 DCF EV 重新标定；旧 32 倍是对着已废除的 1 分兜底 WACC 标的）
    const r = ev(g, 'valRunValuation({ _noArch: true })');
    expect(r.comps.ok).toBe(true);
    expect(r.synth.merged).toBe(true);
    expect(r.synth.wDcfBp).toBe(4000); expect(r.synth.wCompBp).toBe(6000);
    expect(r.synth.lowConfidence).toBe(true);
    const expectMid = Math.round((r.dcfBase.evPerpC * 4000 + r.comps.evFromEbitdaC * 6000) / 10000);
    expect(r.synth.midC).toBe(expectMid);
    const simpleAvg = Math.round((r.dcfBase.evPerpC + r.comps.evFromEbitdaC) / 2);
    if (r.dcfBase.evPerpC !== r.comps.evFromEbitdaC) expect(r.synth.midC).not.toBe(simpleAvg);
  });
  test('两法差异 >40% → 不合成、并列展示', () => {
    const g = fresh(); healthy(g);
    ev(g, 'GAME.state.money.cash = 3000000'); // 偿付能力前提（同 C2 E 取数条注）：净资产 ≤ 0 时 DCF 不出值
    peers(g, [200, 200, 200, 200, 200].map(m => peer(m, 300))); // 可比 EV 约为 DCF 的数倍
    const r = ev(g, 'valRunValuation({ _noArch: true })');
    expect(r.comps.ok).toBe(true);
    expect(r.synth.merged).toBe(false);
    expect(r.synth.midC).toBe(r.dcfBase.evPerpC); // 中枢仍是 DCF，不被拉偏
    expect(r.synth.compMidC).toBe(r.comps.evFromEbitdaC);
    expect(r.synth.note).toContain('并列');
  });
  test('报告 HTML：含三法/情景/矩阵/备考披露，无架构类违规词', () => {
    const g = fresh(); healthy(g);
    const html = ev(g, `(function(){ var r = valRunValuation({ _noArch: true }); return valReportHTML(r); })()`);
    for (const s of ['企业估值报告', '估值基准日', '收益法（现金流折现）', '市场法（可比公司）', '市场法（可比交易）', '三种经营情景', '备考重构，非审计报表', '数据完整性', '估值局限', '本期采用的调整'])
      expect(html).toContain(s);
    expect(html).not.toMatch(/三层架构|GOAP|Utility AI|决策引擎|规则引擎|状态机|LLM|模型口径|内部模型|指挥中心|工作台皮肤/);
  });
  test('归档上限：全文 ≤60 份，超出转摘要并留索引（不直接删档）', () => {
    const g = fresh();
    const r = ev(g, `(function(){ var st = vstate(); for (var i = 0; i < 62; i++) valRunValuation({ _noArch: true }); return { total: st.reports.length, full: st.reports.filter(function (x) { return !x.summaryOnly; }).length, summaries: st.reports.filter(function (x) { return x.summaryOnly; }).length, firstId: st.reports[0].id, firstSummary: !!st.reports[0].summaryOnly, lastId: st.reports[st.reports.length - 1].id }; })()`);
    expect(r.full).toBe(60); expect(r.summaries).toBe(2);
    expect(r.firstId).toBe('VAL-1'); expect(r.firstSummary).toBe(true);
    expect(r.lastId).toBe('VAL-62');
    expect(ev(g, 'valRecomputeReport("VAL-1")')).toMatchObject({ ok: false }); // 摘要不可复算，如实拒绝
  });
  test('二期接口空位：融资/IPO 只返回未启用标记、不产生任何估值数', () => {
    const g = fresh();
    expect(ev(g, 'valForFinancing("VAL-1")')).toMatchObject({ ok: false, phase: 2 });
    expect(ev(g, 'valForIPO("VAL-1")')).toMatchObject({ ok: false, phase: 2 });
  });
});

/* ================= 哈希与复算 ================= */
describe('inputHash 与复算（§11.3）', () => {
  test('相同输入必相同；改现金/改已审调整/改门店档案任一输入必变化', () => {
    const g = fresh(); healthy(g);
    const h = () => ev(g, '_valDataHash(valEnsureParamSet())');
    const h1 = h(); expect(h()).toBe(h1);
    ev(g, 'GAME.state.money.cash += 100');
    const h2 = h(); expect(h2).not.toBe(h1);
    ev(g, 'GAME.state.money.cash -= 100');
    expect(h()).toBe(h1); // 改回去哈希复原（纯函数）
    const a = ev(g, `valAddAdjustment({ item: '关店损失', period: '2026-11', adjAmtC: 5000 })`);
    ev(g, `valReviewAdjustment('${a.id}', true)`);
    expect(h()).not.toBe(h1);
    const g2 = fresh(); healthy(g2);
    const hb = ev(g2, '_valDataHash(valEnsureParamSet())');
    ev(g2, 'GAME.state.stores.list[0].area = 999');
    expect(ev(g2, '_valDataHash(valEnsureParamSet())')).not.toBe(hb);
  });
  test('C11 复算：同环境重跑与原报告逐分一致且哈希相同', () => {
    const g = fresh(); healthy(g);
    const rep = ev(g, 'valRunValuation({ _noArch: true })');
    const rc = ev(g, `valRecomputeReport('${rep.id}')`);
    expect(rc.ok).toBe(true); expect(rc.consistent).toBe(true);
    expect(rc.hashNew).toBe(rc.hashOld);
    expect(ev(g, 'vstate().reports.length')).toBe(1); // 复算不新增归档
  });
  test('复算：本期不出值的报告（桥为空）复算也应判一致', () => {
    const g = fresh(); // 裸环境预测现金流全负 → DCF 不适用、无桥
    const rep = ev(g, 'valRunValuation({ _noArch: true })');
    expect(rep.bridge).toBe(null);
    const rc = ev(g, `valRecomputeReport('${rep.id}')`);
    expect(rc.ok).toBe(true); expect(rc.consistent).toBe(true);
  });
});

/* ================= C11/H7 存档往返 ================= */
describe('存档往返（C11/H7/H9）', () => {
  function gameWithSave() {
    const g = createGame();
    runInContext(fs.readFileSync(path.join(SB, 'sim.js'), 'utf8'), g, { filename: 'sim.js' });
    runInContext(fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8'), g, { filename: 'twinsave.js' });
    runInContext(fs.readFileSync(path.join(SB, 'save.js'), 'utf8'), g, { filename: 'save.js' });
    loadNewMods(g);
    return g;
  }
  test('构建存档：format 仍为 1，valuation 域整体进 payload 且逐分一致', () => {
    const g = gameWithSave(); healthy(g);
    ev(g, 'valRunValuation({ _noArch: true })');
    const p = ev(g, 'twinSaveBuildPayload()');
    expect(p.format).toBe(1);
    expect(ev(g, 'TWIN_SAVE_FORMAT')).toBe(1);
    expect(ev(g, 'TWIN_SAVE_KEY')).toBe('twin_save_v1');
    const live = ev(g, 'JSON.stringify(GAME.state.valuation)');
    expect(JSON.stringify(p.game.valuation)).toBe(live);
    expect(p.game.valuation.finHistory.length).toBe(1);
    expect(p.game.valuation.reports.length).toBe(1);
  });
  test('域往返：序列化 → 新沙箱按 ②c 恢复 + valRestore → 复算一致、快照不丢不重', () => {
    const g = gameWithSave(); healthy(g);
    const rep = ev(g, 'valRunValuation({ _noArch: true })');
    const raw = ev(g, 'JSON.stringify(GAME.state.valuation)');
    const g2 = gameWithSave(); healthy(g2); // 同一经营环境
    put(g2, '__rawVal', raw);
    ev(g2, 'GAME.state.valuation = JSON.parse(__rawVal); valRestore();');
    const st = ev(g2, 'vstate()');
    expect(st.finHistory.length).toBe(1);
    expect(st.finHistory[0].ym).toBe('2026-11');
    expect(st._acc).toBe(null); expect(st._lastCollectDay).toBe(-1); // 恢复清累加器防接错
    const rc = ev(g2, `valRecomputeReport('${rep.id}')`);
    expect(rc.ok).toBe(true); expect(rc.consistent).toBe(true);
    expect(rc.hashNew).toBe(rep.inputHash);
  });
  test('老存档无 valuation 域：懒种子新建、不凭空造历史', () => {
    const g = fresh();
    ev(g, 'GAME.state.valuation = null');
    const st = ev(g, 'vstate()');
    expect(st.finHistory).toEqual([]); expect(st.reports).toEqual([]);
    expect(st.openingBS).toBe(null);
    expect(ev(g, 'valLatestSummary()')).toBe(null);
  });
});
