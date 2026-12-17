/* ================= 企业估值 · 三大财务报表（sandbox/finance/statements.js） =================
 * 本文件由原 sandbox/valuation.js 拆分而来（结构调整，行为不变）。
 * 本文件职责：备考资产负债表构建（valBuildBS）、期初备考表冻结
 * （valEnsureOpeningBS）与净资产滚动校验（valBSRollCheck）——三大报表中的
 * 资产负债表与权益滚动在此；利润表口径由 ledger.js 的月度快照 group 行承载、
 * 现金流口径由 forecast.js 的 FCFF 推演承载，报表数字全部只读派生自运营系统，
 * 不另立账本（见 ledger.js 文件头的关系口径）。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * 参数区位置：本文件不另设参数——全模块唯一参数源 VAL_PARAMS 在 accounting.js 顶部参数区，改数值只改那里。
 */

/* ================= 备考资产负债表（稿 §4） =================
 * 按公开规则从真实台账重构，报告中标注「备考重构，非审计报表」；
 * 每行带三态（实测/估算/模型化/缺失，稿 §2.3）。租赁口径：一期费用化
 * （拍板题 ③ 推荐）——租金已扣进 EBITDA，桥中不扣租赁负债（稿 §4.4）。 */
function valBuildBS(day) {
  var ps = valEnsureParamSet();
  var v = ps.values || VAL_PARAMS;
  var debt = valDebtAdapter();
  var fin = valFinAdapter();
  var dayNow = day || _valNowDay();
  var ymNow = _valYmOf(dayNow);
  var stores = [];
  var totalStores = 0;
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; totalStores = (GAME.state.stores && GAME.state.stores.total) || stores.length; } catch (e) {}
  var perStoreC = _valPerStoreC();
  /* 门店装修及设备净值：逐店 PER_STORE × 直线折旧（5 年，残值 0，按
   * open 起算）；open 缺失的详细店按聚合组假定店龄。聚合组：店数 ×
   * PER_STORE × 假定店龄折旧系数（模型化，稿 §4.2）。 */
  var grossC = 0, netC = 0, depositC = 0, daMonthlyC = 0;
  stores.forEach(function (s) {
    if (!s) return;
    grossC += perStoreC;
    var age = _valStoreAgeMonths(s, dayNow);
    if (age == null) age = v.aggAssumedAgeMonths;
    var remain = Math.max(0, v.deprLifeMonths - age);
    netC += Math.round(perStoreC * remain / v.deprLifeMonths);
    daMonthlyC += Math.round(perStoreC / v.deprLifeMonths);
    var rentMonthC = Math.round(((s.area || 200) * 120) * 100); // 月租 = 面积 × ¥120/㎡/月（sim.js RENT_PER_SQM 同口径）
    depositC += rentMonthC * (v.depositMonths || 2);
  });
  var aggN = Math.max(0, totalStores - stores.length);
  if (aggN > 0) {
    grossC += aggN * perStoreC;
    var aggRemain = Math.max(0, v.deprLifeMonths - v.aggAssumedAgeMonths);
    netC += Math.round(aggN * perStoreC * aggRemain / v.deprLifeMonths);
    daMonthlyC += Math.round(aggN * perStoreC / v.deprLifeMonths);
  }
  /* 存货：库存行是 [名称, …, 数量, 可用天数, 状态] 的数组行，没有单价
   * 字段，采购订单行亦无可靠金额 —— 按稿 §0.3 标「缺失」，不估数。 */
  var invC = null, invState = '缺失';
  /* 应付账款近似：未结采购订单金额；订单行金额字段不可靠时标缺失。 */
  var apC = null, apState = '缺失';
  try {
    var pos = (GAME.state.inventory && GAME.state.inventory.orders) || [];
    var sum = 0, seen = false;
    pos.forEach(function (o) { if (o && typeof o.amount === 'number' && o.status !== '已完成') { sum += Math.round(o.amount * 100); seen = true; } });
    if (seen) { apC = sum; apState = '估算'; }
  } catch (e) {}
  var payrollPayableC = fin.payroll ? Math.round((fin.payroll.totalCost || 0) * 100) : null;
  var assetsC = (debt.cashC || 0) + netC + depositC + (invC || 0);
  var liabC = (debt.debtTotalC || 0) + (apC || 0) + (fin.pendingTaxC || 0) + (payrollPayableC || 0);
  return {
    day: dayNow, ym: ymNow, caliberVer: v.caliberVer,
    cashC: debt.cashC, cashState: '实账',
    invC: invC, invState: invState,
    storeGrossC: grossC, storeNetC: netC, storeNetState: '估算',
    depositC: depositC, depositState: '估算',
    nonOpAssetsC: 0, nonOpState: '实账', // 一期集团对外投资为零并明示（稿 §4.2）
    assetsC: assetsC,
    debtC: debt.debtTotalC, debtState: '实账', op385C: debt.op385C, oldLoanC: debt.oldLoanC, bankLoanC: debt.bankLoans.reduce(function (n, l) { return n + (l.balanceC || 0); }, 0),
    apApproxC: apC, apState: apState,
    taxPayableC: fin.pendingTaxC || 0, taxPayableState: '实账',
    payrollPayableC: payrollPayableC, payrollPayableState: fin.payroll ? '估算' : '缺失',
    liabC: liabC, netAssetsC: assetsC - liabC,
    daMonthlyC: daMonthlyC, daAnnualC: daMonthlyC * 12,
    leaseCaliber: '费用化（租金已计入经营成本，股权桥不另扣租赁负债）',
    note: '备考重构，非审计报表',
  };
}
/* 期初构建（稿 §4.3）：首次运行生成一次并冻结留痕；净资产按股权结构
 * 比例拆分——equityStruct 未落地时用参数 founderInvestBp 拆「股东投入 /
 * 留存收益」，并标明这是初始化约定、不是历史事实。 */
function valEnsureOpeningBS() {
  var st = vstate();
  if (st.openingBS) return st.openingBS;
  var ps = valEnsureParamSet();
  var bs = valBuildBS(_valNowDay());
  var eq = valEquityAdapter();
  var investedC, retainedC, splitNote;
  if (eq && typeof eq.investedC === 'number') { investedC = eq.investedC; retainedC = bs.netAssetsC - investedC; splitNote = '按已登记的股权结构拆分'; }
  else {
    investedC = Math.round(bs.netAssetsC * ((ps.values.founderInvestBp || 6000) / 10000));
    retainedC = bs.netAssetsC - investedC;
    splitNote = '公司早年账目不全：股东投入按净资产的 ' + _valPctBp(ps.values.founderInvestBp || 6000) + ' 估定，其余归留存收益；这笔拆分是估算，不是当年实账';
  }
  st.openingBS = { day: bs.day, ym: bs.ym, ruleVer: ps.values.caliberVer, bs: bs, investedC: investedC, retainedC: retainedC, splitNote: splitNote, frozen: true };
  return st.openingBS;
}
/* 净资产滚动校验（稿 §4.3）：期初 + 累计净利润 − 分红 vs 本期备考重构，
 * 差异超阈值在报告中给说明。净利润取快照 EBITDA − 折旧 − 税的近似
 * 累计（口径在报告局限里披露）；分红流水未落地时为 0 并标明。 */
function valBSRollCheck(bs) {
  var st = vstate();
  var op = valEnsureOpeningBS();
  if (!op || !bs) return null;
  var cumProfitC = 0;
  st.finHistory.forEach(function (s) {
    if (s.ym <= op.ym) return;
    cumProfitC += (s.group.ebitdaC || 0) - Math.round((bs.daAnnualC || 0) / 12) - (s.group.taxPaidC || 0);
  });
  var rolledC = op.bs.netAssetsC + cumProfitC;
  var diffC = bs.netAssetsC - rolledC;
  var base = Math.max(1, Math.abs(rolledC));
  var diffBp = Math.round(diffC / base * 10000);
  var warnBp = (valEnsureParamSet().values.bsRollDiffWarnBp || 500);
  return { rolledC: rolledC, reconC: bs.netAssetsC, diffC: diffC, diffBp: diffBp, over: Math.abs(diffBp) > warnBp, dividendNote: '分红流水未登记，按零计' };
}
