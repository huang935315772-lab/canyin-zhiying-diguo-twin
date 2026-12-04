/* ================= 企业估值 · 资本成本（sandbox/finance/wacc.js） =================
 * 本文件由原 sandbox/valuation.js 拆分而来（结构调整，行为不变）。
 * 本文件职责：WACC 计算（稿 §6.2，valComputeWACC）——Rf/β/ERP/Kd/税率与
 * 债股权重全部经 accounting.js 的只读适配器与参数版本取得。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * 参数区位置：本文件不另设参数——全模块唯一参数源 VAL_PARAMS 在 accounting.js 顶部参数区，改数值只改那里。
 */

/* ================= WACC 与 DCF（稿 §6） ================= */
function valComputeWACC(paramSet, bs) {
  var ps = paramSet || valEnsureParamSet();
  var v = ps.values || VAL_PARAMS;
  var macro = valMacroAdapter(ps);
  var debt = valDebtAdapter();
  var b = bs || valBuildBS(_valNowDay());
  var betaBp = v.betaBp, erpBp = v.erpBp;
  var keBp = macro.rfBp + Math.round(betaBp * erpBp / 10000);
  var kdBp = debt.kdBp;
  var fin = valFinAdapter();
  var tBp = (fin.taxNow && typeof fin.taxNow.citRate === 'number') ? Math.round(fin.taxNow.citRate * 10000) : v.citSmallMicroBp;
  /* E（稿 §6.2 循环引用处理）：用上期报告股权价值；无上期用账面净资产。
   * 定案（2026-12-04）：无上期股权价值且账面净资产 ≤ 0 时，股权权重不成立——
   * 不出 WACC（waccBp = null），收益法随之不出值、报告如实披露，与全负现金流
   * 守卫同一口径（前提不成立就不出数）。原「E 兜底 1 分」塌缩算法已废除：
   * 那会把权重压成近全债务、算出一个看着像样的假 WACC。eC 如实报净资产原值。 */
  var st = vstate();
  var eC = null, eSource = '';
  for (var i = st.reports.length - 1; i >= 0; i--) { if (st.reports[i] && st.reports[i].bridge && typeof st.reports[i].bridge.equityC === 'number') { eC = st.reports[i].bridge.equityC; eSource = '上期估值报告股权价值'; break; } }
  var eInvalid = false;
  if (eC == null || eC <= 0) {
    eSource = '备考账面净资产（尚无上期报告）';
    eC = b.netAssetsC;
    if (!(eC > 0)) eInvalid = true;
  }
  var dC = Math.max(0, b.debtC || 0);
  var tot = dC + eC;
  var waccBp = null;
  if (!eInvalid && kdBp != null && tot > 0) waccBp = Math.round((eC * keBp + dC * kdBp * (10000 - tBp) / 10000) / tot);
  var missing = [];
  if (eInvalid) missing.push('账面净资产为零或为负，股权权重不成立，收益法不出值');
  else if (kdBp == null) missing.push('债务成本不可算（无可计息债务）');
  return {
    rfBp: macro.rfBp, rfSource: macro.source, rfTransition: macro.transition,
    betaBp: betaBp, betaSource: '参数口径（资本市场同行股价格序列未接入）', erpBp: erpBp,
    keBp: keBp, kdBp: kdBp, kdNote: debt.kdNote, tBp: tBp,
    dC: dC, eC: eC, eSource: eSource, eInvalid: eInvalid,
    wD: eInvalid ? null : Math.round(dC / tot * 10000), wE: eInvalid ? null : Math.round(eC / tot * 10000),
    waccBp: waccBp, missing: missing,
  };
}
