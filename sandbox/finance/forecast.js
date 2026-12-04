/* ================= 企业估值 · 财务预测（sandbox/finance/forecast.js） =================
 * 本文件由原 sandbox/valuation.js 拆分而来（结构调整，行为不变）。
 * 本文件职责：门店级财务预测（稿 §5）——基期数据汇总（valBaseData）、门店
 * 阶段判定与逐月推演、按年汇总出 FCFF 序列（valForecast），供 dcf.js 折现。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * 参数区位置：本文件不另设参数——全模块唯一参数源 VAL_PARAMS 在 accounting.js 顶部参数区，改数值只改那里。
 */

/* ================= 门店级预测（稿 §5） =================
 * 基期数据优先级：真实快照（live）> 拼凑基期（stitched，满 12 个月真实
 * 快照后退役）> 门店当前运行率兜底（revTotal/月龄、今日营收×30）。
 * 兜底只在完全没有快照时用，来源在返回值 baseSource 里标明、报告披露。
 * 成本率取快照实际率（稿 §5.1），不用界面上的比例数。 */
function valBaseData() {
  var st = vstate();
  var stats = valHistoryStats();
  var snaps = st.finHistory.filter(function (s) { return s.source === 'live' || (s.source === 'stitched' && !stats.stitchedRetired); });
  var out = { snaps: snaps, months: snaps.length, baseSource: snaps.length ? (stats.liveMonths ? '月度快照' : '拼凑基期') : '门店运行率兜底', group: null, perStore: {}, aggMonthlyRevC: 0 };
  if (snaps.length) {
    /* 月均口径：快照是「实采天数」的合计（首月可能只有几天），流量项一律
     * 按 30/实采天数 折算成整月再平均，否则半月快照会把月均压低一半。
     * 例外：laborHqC 在定格时已是整月口径（月末花名册一个月），不折算。 */
    var g = { revC: 0, foodC: 0, rentC: 0, laborStoreC: 0, laborHqC: 0, utilC: 0, delivCostC: 0 };
    var psMap = {};
    snaps.forEach(function (s) {
      var gr = s.group || {};
      var f = 30 / Math.max(1, s.days || 30);
      g.revC += (gr.revC || 0) * f; g.foodC += (gr.foodC || 0) * f; g.rentC += (gr.rentC || 0) * f;
      g.laborStoreC += (gr.laborStoreC || 0) * f; g.utilC += (gr.utilC || 0) * f; g.delivCostC += (gr.delivCostC || 0) * f;
      g.laborHqC += gr.laborHqC || 0;
      (s.perStore || []).forEach(function (p) {
        var key = p.id != null ? String(p.id) : ('name:' + p.name);
        var cur = psMap[key] || (psMap[key] = { id: p.id, name: p.name, city: p.city, revC: 0, foodC: 0, rentC: 0, laborC: 0, days: 0 });
        var pf = 30 / Math.max(1, p.days || s.days || 30);
        cur.revC += (p.revC || 0) * pf; cur.foodC += (p.foodC || 0) * pf; cur.rentC += (p.rentC || 0) * pf; cur.laborC += (p.laborC || 0) * pf; cur.days++;
      });
    });
    var n = snaps.length;
    var ebitdaMC = Math.round((g.revC - g.foodC - g.rentC - g.laborStoreC - g.utilC - g.delivCostC) / n) - Math.round(g.laborHqC / n);
    out.group = { revMC: Math.round(g.revC / n), foodBp: g.revC ? Math.round(g.foodC / g.revC * 10000) : 3800, rentMC: Math.round(g.rentC / n), laborStoreMC: Math.round(g.laborStoreC / n), laborHqMC: Math.round(g.laborHqC / n), utilBp: g.revC ? Math.round(g.utilC / g.revC * 10000) : 600, delivBp: g.revC ? Math.round(g.delivCostC / g.revC * 10000) : 0, ebitdaMC: ebitdaMC };
    for (var key in psMap) { var p = psMap[key]; p.revMC = Math.round(p.revC / Math.max(1, p.days)); p.foodBp = p.revC ? Math.round(p.foodC / p.revC * 10000) : out.group.foodBp; out.perStore[key] = p; }
    /* 聚合组单店月均：取最近一条带 cohorts 的快照（同样按天数折整月） */
    for (var i = snaps.length - 1; i >= 0; i--) {
      var agg = (snaps[i].cohorts || []).filter(function (c) { return c.key === 'agg'; })[0];
      if (agg && agg.stores > 0) { out.aggMonthlyRevC = Math.round(agg.revC / agg.stores * 30 / Math.max(1, snaps[i].days || 30)); break; }
    }
  }
  return out;
}
function _valStoreStage(ageMonths, health) {
  if (health != null && health < 70) return 'risk';
  if (ageMonths == null) return 'mature';
  if (ageMonths < 6) return 'ramp';
  if (ageMonths < 18) return 'growth';
  return 'mature';
}
/* 预测主函数：按月推演 forecastYears 年，再按年汇总（稿 §5/§6.1）。
 * 返回 { years:[{year, revC, ebitdaC, daC, ebitC, taxC, taxRateBp,
 * maintCapexC, expCapexC, dNwcC, fcffC}], meta:{...} } */
function valForecast(paramSet, scen) {
  var ps = paramSet || valEnsureParamSet();
  var v = ps.values || VAL_PARAMS;
  var sc = scen || VAL_SCENARIOS.base;
  var base = valBaseData();
  var dayNow = _valNowDay();
  var ymNow = _valYmOf(dayNow);
  var bs = valBuildBS(dayNow);
  var fin = valFinAdapter();
  var stores = [];
  var totalStores = 0;
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; totalStores = (GAME.state.stores && GAME.state.stores.total) || stores.length; } catch (e) {}
  var perStoreC = _valPerStoreC();
  var months = (v.forecastYears || 5) * 12;
  var years = [];
  for (var y = 0; y < (v.forecastYears || 5); y++) years.push({ year: y + 1, revC: 0, ebitdaC: 0, daC: 0, ebitC: 0, taxC: 0, taxRateBp: 0, maintCapexC: 0, expCapexC: 0, dNwcC: 0, fcffC: 0 });
  var gMonthBp = Math.round((sc.sssgBp || 0) / 12); // 月度同店增长（万分位近似，年率/12）
  function storeMonthlyLine(s, isAgg, aggCount) {
    /* 返回逐月 {revC, costC} 数组（长度 months）与月均维护 CapEx 基数 */
    var age = isAgg ? v.aggAssumedAgeMonths : _valStoreAgeMonths(s, dayNow);
    var baseRevMC = 0, foodBp = base.group ? base.group.foodBp : 3800, utilBp = base.group ? base.group.utilBp : 600, delivBp = base.group ? base.group.delivBp : 0;
    var rentMC = 0, laborMC = 0;
    if (isAgg) {
      baseRevMC = base.aggMonthlyRevC || (base.group && stores.length ? Math.round(base.group.revMC / stores.length) : 0);
      rentMC = Math.round(200 * 120 * 100); laborMC = Math.round(10 * 150 * 30 * 100);
    } else {
      var key = s.id != null ? String(s.id) : ('name:' + s.name);
      var bp = base.perStore[key];
      if (bp && bp.revMC > 0) { baseRevMC = bp.revMC; foodBp = bp.foodBp; }
      else if (typeof s.revenue === 'number' && s.revenue > 0) baseRevMC = Math.round(s.revenue * 30 * 100);
      else if ((s.revTotal || 0) > 0 && age) baseRevMC = Math.round(s.revTotal * 100 / Math.max(1, age));
      else baseRevMC = base.group && stores.length ? Math.round(base.group.revMC / stores.length) : 0;
      rentMC = Math.round(((s.area || 200) * 120) * 100);
      laborMC = Math.round(((s.staff || 10) * 150 * 30) * 100);
    }
    var health = isAgg ? null : (typeof s.health === 'number' ? s.health : null);
    var stage = _valStoreStage(age, health);
    var closeBp = Math.round(((stage === 'risk' ? v.closeProbRiskBp : v.closeProbBaseBp) * (sc.closeMultBp || 10000)) / 10000);
    var leaseRisk = false;
    if (!isAgg && s.lease) { var lm = String(s.lease).match(/(\d{4})-(\d{1,2})/); if (lm) { var lMonths = (+lm[1] - _valDateOf(dayNow).getFullYear()) * 12 + (+lm[2] - (_valDateOf(dayNow).getMonth() + 1)); if (lMonths >= 0 && lMonths <= 12) leaseRisk = true; } }
    if (leaseRisk && stage !== 'risk') closeBp = Math.max(closeBp, Math.round(v.closeProbRiskBp / 2));
    var revArr = [], costArr = [];
    for (var m = 0; m < months; m++) {
      var ageM = (age == null ? 24 : age) + m;
      var rev = baseRevMC;
      if (stage === 'ramp' || ageM < 6) {
        /* 爬坡：当前月均是已爬坡后的实际值，按曲线折算成熟锚再逐月爬 */
        var curF = v.rampCurveBp[Math.min(5, Math.max(0, ageM - m))] || 10000;
        var futF = v.rampCurveBp[Math.min(5, ageM)] || 10000;
        rev = Math.round(baseRevMC / Math.max(1, curF) * futF * 100) / 100;
      }
      rev = rev * Math.pow(1 + gMonthBp / 10000, Math.max(0, m - 5)); // 成熟增长自爬坡结束后起算（近似）
      var survival = Math.pow(1 - closeBp / 10000, m / 12); // 关闭概率的期望口径（稿 §5.1）
      rev = rev * survival;
      var rent = rentMC;
      if (leaseRisk && m >= 12) rent = Math.round(rentMC * (10000 + v.rentRenewUpBp) / 10000); // 续租重定价（近似自第 2 年起）
      var cost = rev * foodBp / 10000 + rent + laborMC * Math.pow(1 + (v.hqCostGrowthBp || 0) / 10000, Math.floor(m / 12)) + rev * utilBp / 10000 + rev * delivBp / 10000;
      revArr.push(rev); costArr.push(cost);
    }
    /* 维护 CapEx 年基数（稿 §5.4：按店龄分档） */
    var ageY = (age == null ? v.aggAssumedAgeMonths : age) / 12;
    var maintBp = ageY < 2 ? 100 : (ageY < 5 ? 300 : 800); // 占单店投资额的年比例（万分位）
    return { revArr: revArr, costArr: costArr, maintYearC: Math.round(perStoreC * maintBp / 10000), stage: stage, baseRevMC: Math.round(baseRevMC) };
  }
  var detailLines = [];
  stores.forEach(function (s) { if (s) detailLines.push(storeMonthlyLine(s, false, 1)); });
  var aggN = Math.max(0, totalStores - stores.length);
  var aggLine = aggN > 0 ? storeMonthlyLine(null, true, aggN) : null;
  /* 扩张计划（稿 §5.2）：已立项/进行中进基准与悲观；仅意向只进乐观 */
  var capex = valCapexAdapter();
  var planLines = [];
  capex.plans.forEach(function (p) {
    var active = (p.status === 'active' || p.status === '进行中' || p.status === '已批准' || p.status === 'approved');
    if (!active && !(sc.includeIntentPlans && p.intent)) return;
    if (!active && !p.intent) return;
    var openMonth = Math.max(0, _valMonthsBetween(ymNow, _valYmOf(p.openDayEst || dayNow)));
    planLines.push({ plan: p, openMonth: openMonth });
    var yIdx = Math.floor(openMonth / 12);
    if (years[yIdx]) years[yIdx].expCapexC += p.costC || Math.round((p.count || 0) * perStoreC);
  });
  var hqMonthC = base.group ? base.group.laborHqMC : (fin.payroll ? Math.round((fin.payroll.totalCost || 0) * 100) : 0);
  var prevRevYearC = base.group ? base.group.revMC * 12 : 0;
  var lossCarryC = 0;
  var firstSnap = vstate().finHistory[vstate().finHistory.length - 1];
  if (firstSnap && firstSnap.citLossCarryC) lossCarryC = firstSnap.citLossCarryC;
  for (var yi = 0; yi < years.length; yi++) {
    var yr = years[yi];
    var revY = 0, costY = 0, maintY = 0;
    detailLines.forEach(function (L) {
      for (var m = yi * 12; m < yi * 12 + 12; m++) { revY += L.revArr[m] || 0; costY += L.costArr[m] || 0; }
      maintY += L.maintYearC;
    });
    if (aggLine) {
      for (var m2 = yi * 12; m2 < yi * 12 + 12; m2++) { revY += (aggLine.revArr[m2] || 0) * aggN; costY += (aggLine.costArr[m2] || 0) * aggN; }
      maintY += aggLine.maintYearC * aggN;
    }
    planLines.forEach(function (pl) {
      /* 新店开业后按同城同业态成熟锚 + 爬坡曲线贡献营收（稿 §5.2） */
      var anchorMC = base.group && stores.length ? Math.round(base.group.revMC / stores.length) : 0;
      for (var m3 = yi * 12; m3 < yi * 12 + 12; m3++) {
        var ageM = m3 - pl.openMonth;
        if (ageM < 0) continue;
        var f = v.rampCurveBp[Math.min(5, ageM)] || 10000;
        var revM = anchorMC * f / 10000 * (pl.plan.count || 0) * Math.pow(1 + gMonthBp / 10000, Math.max(0, ageM - 5));
        revY += revM;
        costY += revM * 0.62; // 新店成本率近似（食材+能源+配送约 44% + 租金人工按锚店均值摊薄，口径在报告假设中披露）
        maintY += Math.round(perStoreC * 100 / 10000) * (pl.plan.count || 0);
      }
      yr.expCapexC += 0; // 扩张 CapEx 已在开业年计入（见上方 planLines 预处理）
    });
    var hqY = Math.round(hqMonthC * 12 * Math.pow(1 + (v.hqCostGrowthBp || 0) / 10000, yi));
    yr.revC = Math.round(revY);
    yr.ebitdaC = Math.round(revY - costY) - hqY;
    yr.daC = (bs.daAnnualC || 0) + planLines.reduce(function (n, pl) { return n + (yi * 12 >= pl.openMonth ? Math.round(perStoreC / v.deprLifeMonths * 12) * (pl.plan.count || 0) : 0); }, 0); // 新店年折旧 = 单店投资 ÷ 折旧月数 × 12 × 店数（开业后计）
    yr.daC = Math.round(yr.daC);
    yr.ebitC = yr.ebitdaC - yr.daC;
    yr.maintCapexC = Math.round(maintY);
    /* 税（稿 §6.2 T / §6.3）：亏损结转 + 小微规模守卫 */
    var taxableC = yr.ebitC;
    if (taxableC < 0) { lossCarryC += -taxableC; yr.taxC = 0; yr.taxRateBp = 0; }
    else {
      var useCarry = Math.min(lossCarryC, taxableC);
      lossCarryC -= useCarry;
      var afterC = taxableC - useCarry;
      var smallMicro = true;
      try { if (typeof SIM !== 'undefined' && SIM && SIM.tax && SIM.tax.smallMicroCit === false) smallMicro = false; } catch (e) {}
      var rateBp = (smallMicro && afterC <= v.smallMicroProfitCapC) ? v.citSmallMicroBp : v.citStandardBp;
      yr.taxRateBp = rateBp;
      yr.taxC = Math.round(afterC * rateBp / 10000);
      if (rateBp === v.citStandardBp && smallMicro) yr.taxNote = '预测利润超过小微认定上限，本年起按 25% 标准税率';
    }
    yr.dNwcC = Math.round((yr.revC - prevRevYearC) * (v.nwcRevBp || 0) / 10000);
    prevRevYearC = yr.revC;
    /* FCFF = EBIT×(1−T) + D&A − CapEx（维护+扩张分列）− ΔNWC（稿 §6.1）；
     * 这里以「EBIT − 实际税额」实现 EBIT×(1−T)，亏损年税额为 0。 */
    yr.fcffC = yr.ebitC - yr.taxC + yr.daC - yr.maintCapexC - yr.expCapexC - yr.dNwcC;
  }
  return {
    years: years, scenario: sc.key,
    meta: {
      baseSource: base.baseSource, baseMonths: base.months, detailedStores: stores.length, totalStores: totalStores,
      aggStores: aggN, coverageBp: totalStores ? Math.round(stores.length / totalStores * 10000) : 0,
      hqMonthC: hqMonthC, newStoreCostNote: '新店成本率按锚店结构近似（约 62%），见报告核心假设',
    },
  };
}
