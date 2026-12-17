/* ================= 企业估值 · 可比公司估值（sandbox/finance/multiples.js） =================
 * 本文件由原 sandbox/valuation.js 拆分而来（结构调整，行为不变）。
 * 本文件职责：可比公司法（稿 §7，valRunComps，含四分位/IQR 工具）与可比
 * 交易库结构及采集（稿 §8，valRecordCompTx / valRunCompTx，一期只建库、
 * 不出值）。样本经 accounting.js 的 valCompAdapter 只读取得。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * 参数区位置：本文件不另设参数——全模块唯一参数源 VAL_PARAMS 在 accounting.js 顶部参数区，改数值只改那里。
 */

/* ================= 可比公司法（稿 §7） ================= */
function _valMedian(arr) { if (!arr.length) return null; var a = arr.slice().sort(function (x, y) { return x - y; }); var m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2); }
function _valQuartiles(arr) {
  if (!arr.length) return { q1: null, median: null, q3: null };
  var a = arr.slice().sort(function (x, y) { return x - y; });
  function q(p) { var idx = (a.length - 1) * p; var lo = Math.floor(idx); var hi = Math.ceil(idx); return Math.round(a[lo] + (a[hi] - a[lo]) * (idx - lo)); }
  return { q1: q(0.25), median: q(0.5), q3: q(0.75) };
}
/* IQR 异常剔除（稿 §7.3）：返回 {kept, removed:[names]} */
function _valIqrFilter(items, getV) {
  var vals = items.map(getV).filter(function (x) { return x != null && isFinite(x); });
  if (vals.length < 4) return { kept: items.slice(), removed: [] };
  var qs = _valQuartiles(vals);
  var iqr = qs.q3 - qs.q1;
  var lo = qs.q1 - Math.round(1.5 * iqr), hi = qs.q3 + Math.round(1.5 * iqr);
  var kept = [], removed = [];
  items.forEach(function (it) { var val = getV(it); if (val != null && (val < lo || val > hi)) removed.push(it.name || ''); else kept.push(it); });
  return { kept: kept, removed: removed };
}
/* 可比法主函数。ourEbitdaC 为正常化后的年化 EBITDA（分），ourRevC 为
 * 年化营收（分）。负 EBITDA 时 EV/EBITDA 不呈现、转 EV/Revenue 交叉值
 * （稿 §13 负 EBITDA 场景）。样本 < 3 不出数值（稿 §7.4）。 */
function valRunComps(ourEbitdaC, ourRevC, paramSet) {
  var ps = paramSet || valEnsureParamSet();
  var v = ps.values || VAL_PARAMS;
  var all = valCompAdapter(ps).filter(function (c) { return !c.appendixOnly; });
  var out = { ok: false, reason: '', samples: [], removedOutliers: [], evFromEbitdaC: null, evFromRevC: null, pickedMultBp: null, multStats: null, revMultStats: null, ourMarginBp: null, note: '' };
  if (!all.length) { out.reason = '暂无可比公司数据'; out.note = '暂无可比的同行上市公司财报，本期市场法不出值'; return out; }
  all.forEach(function (c) {
    c.evEbitdaBp = (c.ebitdaC != null && c.ebitdaC > 0) ? Math.round(c.evC / c.ebitdaC * 10000) : null;
    c.evRevBp = c.revC > 0 ? Math.round(c.evC / c.revC * 10000) : null;
    c.peBp = (c.netIncomeC != null && c.netIncomeC > 0 && c.mcapC) ? Math.round(c.mcapC / c.netIncomeC * 10000) : null;
    c.marginBp = (c.ebitdaC != null && c.revC > 0) ? Math.round(c.ebitdaC / c.revC * 10000) : null;
  });
  var ebitdaGroup = all.filter(function (c) { return c.evEbitdaBp != null; });
  var f1 = _valIqrFilter(ebitdaGroup, function (c) { return c.evEbitdaBp; });
  ebitdaGroup = f1.kept; out.removedOutliers = f1.removed;
  out.samples = ebitdaGroup;
  var revGroup = all.filter(function (c) { return c.evRevBp != null; });
  if (revGroup.length) out.revMultStats = _valQuartiles(revGroup.map(function (c) { return c.evRevBp; }));
  if (ourRevC > 0 && ourEbitdaC != null) out.ourMarginBp = Math.round(ourEbitdaC / ourRevC * 10000);
  if (ebitdaGroup.length < (v.compMinSamples || 3)) {
    out.reason = '样本不足';
    out.note = '可比公司有效样本 ' + ebitdaGroup.length + ' 家，少于 ' + (v.compMinSamples || 3) + ' 家，市场法不出值';
    /* 样本不足但营收倍数可用时也不顶上出值（稿 §7.4），只记录统计备查 */
    return out;
  }
  var mults = ebitdaGroup.map(function (c) { return c.evEbitdaBp; });
  out.multStats = _valQuartiles(mults);
  out.multStats.n = mults.length;
  /* 可比程度评分（稿 §7.3）：业态数据缺失时用规模 / 利润率 / 增速三维
   * 距离；缺的维度不计入也不编造。评分高者优先，取前 N 家中位数。 */
  var scored = ebitdaGroup.map(function (c) {
    var dist = 0, dims = 0;
    if (ourRevC > 0 && c.revC > 0) { dist += Math.abs(Math.log(c.revC / ourRevC)); dims++; }
    if (out.ourMarginBp != null && c.marginBp != null) { dist += Math.abs(c.marginBp - out.ourMarginBp) / 10000; dims++; }
    if (c.growthBp != null) { dist += Math.abs(c.growthBp - (v.sssgBaseBp || 300)) / 10000; dims++; }
    return { c: c, score: dims ? (1 / (1 + dist)) : 0.5, dims: dims };
  });
  scored.sort(function (a, b) { return b.score - a.score; });
  var topN = scored.slice(0, Math.min(scored.length, v.compTopN || 6));
  var picked = _valMedian(topN.map(function (s) { return s.c.evEbitdaBp; }));
  /* 不许套最高倍数（稿 §7.3）：本企业利润率处样本下半区时，倍数不高于
   * 全组中位数。 */
  var capped = false;
  if (out.ourMarginBp != null) {
    var margins = ebitdaGroup.map(function (c) { return c.marginBp; }).filter(function (x) { return x != null; });
    var medMargin = _valMedian(margins);
    if (medMargin != null && out.ourMarginBp < medMargin && picked > out.multStats.median) { picked = out.multStats.median; capped = true; }
  }
  out.pickedMultBp = picked;
  out.pickedNames = topN.map(function (s) { return s.c.name; });
  out.pickNote = '按规模、利润率、增速与本企业的接近程度取前 ' + topN.length + ' 家倍数中位数' + (capped ? '；本企业利润率低于可比组中位，倍数以全组中位数为上限' : '');
  if (ourEbitdaC != null && ourEbitdaC > 0) {
    out.ok = true;
    out.evFromEbitdaC = Math.round(ourEbitdaC * picked / 10000);
    out.evQ1C = Math.round(ourEbitdaC * out.multStats.q1 / 10000);
    out.evQ3C = Math.round(ourEbitdaC * out.multStats.q3 / 10000);
  } else {
    out.note = '本企业利润为负，企业价值与营收倍数仅作交叉参考';
  }
  if (out.revMultStats && ourRevC > 0) out.evFromRevC = Math.round(ourRevC * out.revMultStats.median / 10000);
  return out;
}

/* ================= 可比交易法（稿 §8，一期只建库与采集） =================
 * compTx 只追加；事件源（并购/门店转让/老股转让）由后续系统调用
 * valRecordCompTx 登记。一期样本为零时报告明示「暂无可比交易」。 */
function valRecordCompTx(ev) {
  var st = vstate();
  if (!ev) return null;
  var rec = {
    day: (typeof ev.day === 'number') ? ev.day : _valNowDay(), ym: _valYmOf((typeof ev.day === 'number') ? ev.day : _valNowDay()),
    target: ev.target || '', parties: ev.parties || '', type: ev.type || 'control', // control 控制权 | minority 少数股权
    priceC: Math.round(ev.priceC || 0), revC: Math.round(ev.revC || 0), ebitdaC: Math.round(ev.ebitdaC || 0),
    evEbitdaBp: (ev.ebitdaC > 0 && ev.priceC > 0) ? Math.round(ev.priceC / ev.ebitdaC * 10000) : null,
    evRevBp: (ev.revC > 0 && ev.priceC > 0) ? Math.round(ev.priceC / ev.revC * 10000) : null,
    marketState: ev.marketState || '', sourceEventId: ev.sourceEventId || '',
  };
  st.compTx.push(rec);
  return rec;
}
function valRunCompTx(paramSet) {
  var ps = paramSet || valEnsureParamSet();
  var v = ps.values || VAL_PARAMS;
  var st = vstate();
  var ymNow = _valYmOf(_valNowDay());
  var usable = st.compTx.filter(function (t) { return t.evEbitdaBp != null && _valMonthsBetween(t.ym, ymNow) <= (v.compTxMaxAgeMonths || 24); });
  if (usable.length < (v.compTxMinSamples || 3)) {
    return { ok: false, reason: '暂无可比交易', count: st.compTx.length, usable: usable.length, evC: null, note: '尚无并购、门店转让等交易记录，本期交易法不出值' };
  }
  var byType = { control: [], minority: [] };
  usable.forEach(function (t) { (byType[t.type] || byType.control).push(t.evEbitdaBp); });
  return { ok: true, count: st.compTx.length, usable: usable.length, controlMedianBp: _valMedian(byType.control), minorityMedianBp: _valMedian(byType.minority), evC: null, note: '倍数已统计；眼下交易记录还不足以单独作价，本期只作参考' };
}
