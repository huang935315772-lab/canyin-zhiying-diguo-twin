/* ================= 企业估值 · DCF 估值（sandbox/finance/dcf.js） =================
 * 本文件由原 sandbox/valuation.js 拆分而来（结构调整，行为不变）。
 * 本文件职责：现金流折现（稿 §6.1，valRunDCF，含 WACC>g 硬守卫）与两张
 * 敏感性矩阵（稿 §6.3，valSensitivity）。输入 FCFF 来自 forecast.js、
 * WACC 来自 wacc.js。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * 参数区位置：本文件不另设参数——全模块唯一参数源 VAL_PARAMS 在 accounting.js 顶部参数区，改数值只改那里。
 */

/* DCF（稿 §6.1）：年末惯例折现；永续终值硬约束 WACC > g，不满足直接
 * 报错不出数（返回 {ok:false, error:'WACC_NOT_GT_G'}，绝不硬算）。 */
function valRunDCF(fcffYearsC, waccBp, gBp, exitMultBp, exitEbitdaC) {
  if (waccBp == null || !isFinite(waccBp)) return { ok: false, error: 'WACC_MISSING', message: '资本成本资料不全，收益法不出值' };
  if (waccBp <= gBp) return { ok: false, error: 'WACC_NOT_GT_G', message: '加权平均资本成本不高于永续增长率，永续终值不成立，收益法不出值' };
  /* 负现金流守卫（稿 §13 负现金流场景）：预测期现金流全为负（或全为
   * 非正且至少一年为负）时收益法不适用——继续折现只会得出负的企业
   * 价值，误导性强于不出值。前段为负、后段转正的序列不受影响。 */
  if (fcffYearsC.length && fcffYearsC.every(function (x) { return x <= 0; }) && fcffYearsC.some(function (x) { return x < 0; })) {
    return { ok: false, error: 'FCFF_ALL_NEGATIVE', message: '预测期现金流全为负，收益法不适用，本期不出值' };
  }
  var w = waccBp / 10000, n = fcffYearsC.length;
  var pvFcffC = 0;
  var pvRows = [];
  for (var t = 0; t < n; t++) {
    var df = Math.pow(1 + w, t + 1);
    var pv = Math.round(fcffYearsC[t] / df);
    pvFcffC += pv;
    pvRows.push({ year: t + 1, fcffC: fcffYearsC[t], pvC: pv });
  }
  var fcfNextC = Math.round(fcffYearsC[n - 1] * (10000 + gBp) / 10000);
  var tvPerpC = Math.round(fcfNextC / ((waccBp - gBp) / 10000));
  var pvTvPerpC = Math.round(tvPerpC / Math.pow(1 + w, n));
  var out = {
    ok: true, waccBp: waccBp, gBp: gBp, pvFcffC: pvFcffC, pvRows: pvRows,
    tvPerpC: tvPerpC, pvTvPerpC: pvTvPerpC, evPerpC: pvFcffC + pvTvPerpC,
    tvExitC: null, pvTvExitC: null, evExitC: null,
  };
  if (exitMultBp != null && exitEbitdaC != null) {
    out.tvExitC = Math.round(exitEbitdaC * exitMultBp / 10000);
    out.pvTvExitC = Math.round(out.tvExitC / Math.pow(1 + w, n));
    out.evExitC = pvFcffC + out.pvTvExitC;
  }
  return out;
}
/* 敏感性（稿 §6.3）：矩阵一 WACC×g；矩阵二 WACC×退出倍数（倍数带由
 * 可比组四分位生成，样本不足时返回 null，报告如实标注不出矩阵）。 */
function valSensitivity(fcffYearsC, baseWaccBp, exitEbitdaC, multBandBp) {
  var v = (valEnsureParamSet().values || VAL_PARAMS);
  var m1 = { waccStepsBp: [], gStepsBp: v.sensGBp, rows: [] };
  v.sensWaccStepsBp.forEach(function (d) { m1.waccStepsBp.push(baseWaccBp + d); });
  m1.waccStepsBp.forEach(function (wBp) {
    var row = [];
    v.sensGBp.forEach(function (gBp) {
      var r = valRunDCF(fcffYearsC, wBp, gBp, null, null);
      row.push(r.ok ? r.evPerpC : null);
    });
    m1.rows.push(row);
  });
  var m2 = null;
  if (multBandBp && multBandBp.length && exitEbitdaC != null) {
    m2 = { waccStepsBp: m1.waccStepsBp.slice(), multStepsBp: multBandBp, rows: [] };
    m1.waccStepsBp.forEach(function (wBp) {
      var row = [];
      multBandBp.forEach(function (mBp) {
        var r = valRunDCF(fcffYearsC, wBp, 0, mBp, exitEbitdaC);
        row.push(r.ok ? r.evExitC : null);
      });
      m2.rows.push(row);
    });
  }
  return { waccG: m1, waccMult: m2 };
}
