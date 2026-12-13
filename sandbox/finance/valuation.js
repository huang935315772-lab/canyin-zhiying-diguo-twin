/* ================= 企业估值 · 综合估值（sandbox/finance/valuation.js） =================
 * 本文件由原 sandbox/valuation.js 拆分而来（结构调整，行为不变）。
 * 本文件职责：EV→股权桥（稿 §9，valBridge）、三法合成与估值执行
 * （稿 §10/§11，valRunValuation）、数据完整性与局限清单、复算
 * （valRecomputeReport）、最新报告摘要（valLatestSummary）、二期接口空位，
 * 以及模块注册与就绪（文件末尾：GAME.on('time') 快照采集器注册、
 * VAL_VERSION、VAL_READY = true）。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * 参数区位置：本文件不另设参数——全模块唯一参数源 VAL_PARAMS 在 accounting.js 顶部参数区，改数值只改那里。
 */

/* ================= EV → 股权桥（稿 §9） =================
 * 现金只加一次、债务只扣一次；每行标来源与时点。租赁按费用化口径，
 * 桥中不扣租赁负债（与 EBITDA 已扣租金对应，防重复扣）。 */
function valBridge(evC, bs) {
  var b = bs || valBuildBS(_valNowDay());
  var nonOpC = b.nonOpAssetsC || 0;
  var minorityC = 0, prefC = 0; // 一期无子公司少数权益、无优先股，明示为零（稿 §9）
  var equityC = (evC || 0) + (b.cashC || 0) - (b.debtC || 0) + nonOpC - minorityC - prefC;
  var eqStruct = valEquityAdapter();
  var split = null;
  if (eqStruct && typeof eqStruct.founderPct === 'number') {
    split = {
      founderC: Math.round(equityC * eqStruct.founderPct / 100),
      platformC: Math.round(equityC * (eqStruct.platformPct || 0) / 100),
      investorC: 0,
    };
    split.investorC = equityC - split.founderC - split.platformC;
    split.source = '已登记的股权结构';
  }
  return {
    evC: evC, cashC: b.cashC || 0, debtC: b.debtC || 0, nonOpC: nonOpC,
    minorityC: minorityC, prefC: prefC, equityC: equityC,
    netDebtC: (b.debtC || 0) - (b.cashC || 0),
    split: split, splitNote: split ? '' : '股权结构尚未登记，本期不拆分股权价值',
    leaseNote: '租金已在经营利润中扣除，桥中不另扣租赁负债',
    day: b.day,
  };
}

/* ================= 估值执行与区间合成（稿 §10 / §11） =================
 * 合成规则（不许简单平均）：以 DCF 基准为中枢；可比法区间作校验带；
 * 权重按数据完整性等级定；两法差异 > 40% 时不合成、并列展示。 */
function _valDataHash(ps) {
  var st = vstate();
  var debt = valDebtAdapter();
  var parts = {
    hist: st.finHistory.map(function (s) { return [s.ym, s.source, s.group.revC, s.group.ebitdaC, s.days]; }),
    cashC: debt.cashC, debtC: debt.debtTotalC, op385C: debt.op385C,
    stores: 0, detailed: 0, paramVer: ps.ver,
    /* 调整台账与逐店档案同样是本次估值的实际输入（正常化 EBITDA、逐店
     * 预测与备考折旧都读它们），必须进哈希——否则改一笔已审调整或一家
     * 店的面积/开业时间，复算哈希不变、差异查不出来（稿 §11.3）。 */
    adj: st.adjustments.map(function (a) { return [a.id, a.period, a.status, a.adjAmtC, a.direction]; }),
    /* 公司治理倍率是估值的实际输入（v2.51），进哈希：治理变了复算
     * 哈希跟着变，差异查得出来；没立起来恒 1。 */
    govMult: (typeof valGovernanceEffect === 'function') ? valGovernanceEffect().valuationMult : 1,
    storesList: [],
    comps: [],
  };
  try {
    parts.stores = GAME.state.stores.total || 0; parts.detailed = (GAME.state.stores.list || []).length;
    parts.storesList = (GAME.state.stores.list || []).map(function (s) { return s ? [s.id, s.area, s.open, s.health, s.revTotal, s.revenue, s.staff] : null; });
  } catch (e) {}
  try { parts.comps = valCompAdapter(ps).map(function (c) { return [c.name, c.revC, c.ebitdaC, c.evC]; }); } catch (e) {}
  return _valHash(JSON.stringify(parts));
}
/* v2.51 公司治理进估值：只读 governanceFinanceEffect() 的
 * valuationMult 一截（出口已封顶 0.99~1.03），在区间合成后对
 * 企业价值低/中/高三档各乘一次，再按合成中枢重跑股权桥；收益法
 * 与市场法的原始结果不改、报告里明示治理那一截。利率基点那截
 * 归银行报价，不在这里重复。没立董事会/监事会或治理域未拼入时
 * 倍率恒 1，估值数字与旧版逐位一致。 */
function valGovernanceEffect() {
  var out = { started: false, score: 0, valuationMult: 1, note: '' };
  try {
    if (typeof governanceFinanceEffect === 'function') {
      var r = governanceFinanceEffect() || {};
      if (r.started && typeof r.valuationMult === 'number' && isFinite(r.valuationMult)) {
        out.started = true;
        out.valuationMult = Math.round(Math.max(0.99, Math.min(1.03, r.valuationMult)) * 10000) / 10000;
        if (typeof r.score === 'number' && isFinite(r.score)) out.score = r.score;
        if (r.text) out.note = r.text;
      }
    }
  } catch (e) {}
  return out;
}
function valRunValuation(opts) {
  opts = opts || {};
  var st = vstate();
  var ps = opts.paramVer ? valParamSet(opts.paramVer) : valEnsureParamSet();
  var v = ps.values || VAL_PARAMS;
  if (!st.finHistory.length) valBuildStitched(); // 拍板题 ①：拼凑基期
  valCollectNow(); // 先把已结算未采的日子补上（只读采集）
  var dayNow = _valNowDay();
  var bs = valBuildBS(dayNow);
  var opening = valEnsureOpeningBS();
  var roll = valBSRollCheck(bs);
  var base = valBaseData();
  var histStats = valHistoryStats();
  /* 基期 EBITDA / 营收（正常化后年化）：月数不足 12 时按可得月数年化，
   * 并在报告中如实披露基期长度（稿 §0.3 / §7.3）。 */
  var norm = valNormalizedEbitda(base.snaps);
  var monthsUsed = Math.max(1, base.months);
  /* 年化按 valBaseData 的整月折算口径（ebitdaMC/revMC 已按实采天数折整月）：
   * 账面 EBITDA 年化 = 月均 × 12；已审调整按基期月数年化后叠加。 */
  var ebitdaAnnC = base.group ? Math.round(base.group.ebitdaMC * 12 + norm.adjNetC * 12 / monthsUsed) : 0;
  var revAnnC = base.group ? Math.round(base.group.revMC * 12) : 0;
  if (!base.months) { // 无快照兜底：用预测首年作基期参考并显著披露
    var fb = valForecast(ps, VAL_SCENARIOS.base);
    ebitdaAnnC = fb.years[0] ? fb.years[0].ebitdaC : 0;
    revAnnC = fb.years[0] ? fb.years[0].revC : 0;
  }
  var wacc = valComputeWACC(ps, bs);
  var comps = valRunComps(ebitdaAnnC, revAnnC, ps);
  var compTx = valRunCompTx(ps);
  /* 三情景 DCF */
  var scenResults = {};
  ['pess', 'base', 'opt'].forEach(function (key) {
    var sc = VAL_SCENARIOS[key];
    var fc = valForecast(ps, sc);
    var wBp = (wacc.waccBp == null) ? null : wacc.waccBp + (sc.waccAddBp || 0);
    var multBp = null;
    if (comps.ok) multBp = (sc.multPick === 'q1') ? comps.multStats.q1 : comps.multStats.median;
    var lastEbitdaC = fc.years.length ? fc.years[fc.years.length - 1].ebitdaC : null;
    var dcf = valRunDCF(fc.years.map(function (y) { return y.fcffC; }), wBp, sc.gBp, multBp, lastEbitdaC);
    scenResults[key] = { scenario: sc, forecast: fc, waccBp: wBp, dcf: dcf };
  });
  var baseDcf = scenResults.base.dcf;
  /* 终值口径：主口径永续增长；退出倍数口径并列（稿 §6.1 双口径） */
  var dcfEvC = baseDcf.ok ? baseDcf.evPerpC : null;
  var bridge = dcfEvC != null ? valBridge(dcfEvC, bs) : null;
  /* 敏感性（基准情景） */
  var sens = null;
  if (baseDcf.ok) {
    var multBand = comps.ok ? [comps.multStats.q1, comps.multStats.median, comps.multStats.q3] : null;
    sens = valSensitivity(scenResults.base.forecast.years.map(function (y) { return y.fcffC; }), scenResults.base.waccBp, scenResults.base.forecast.years[scenResults.base.forecast.years.length - 1].ebitdaC, multBand);
  }
  /* 区间合成（稿 §10） */
  var synth = { merged: false, lowC: null, midC: null, highC: null, wDcfBp: 10000, wCompBp: 0, lowConfidence: false, note: '' };
  if (dcfEvC != null) {
    var dLow = scenResults.pess.dcf.ok ? scenResults.pess.dcf.evPerpC : dcfEvC;
    var dHigh = scenResults.opt.dcf.ok ? scenResults.opt.dcf.evPerpC : dcfEvC;
    synth.lowC = dLow; synth.midC = dcfEvC; synth.highC = dHigh; synth.merged = true;
    if (comps.ok && comps.evFromEbitdaC != null) {
      var diffBp = Math.round(Math.abs(comps.evFromEbitdaC - dcfEvC) / Math.max(1, dcfEvC) * 10000);
      if (diffBp > (v.divergeBp || 4000)) {
        synth.merged = false;
        synth.note = '收益法与市场法结果差异 ' + _valPctBp(diffBp) + '，超过四成，两法区间并列展示、不合成';
        synth.compLowC = comps.evQ1C; synth.compMidC = comps.evFromEbitdaC; synth.compHighC = comps.evQ3C;
      } else {
        var full = histStats.liveMonths >= 12 && (comps.multStats && comps.multStats.n >= 5);
        synth.wDcfBp = full ? 6000 : (histStats.totalMonths < 6 ? 4000 : 5000);
        synth.wCompBp = 10000 - synth.wDcfBp;
        if (histStats.totalMonths < 6) { synth.lowConfidence = true; synth.note = '历史数据不足六个月，这份报告的把握不大'; }
        var cLow = comps.evQ1C != null ? comps.evQ1C : comps.evFromEbitdaC;
        var cHigh = comps.evQ3C != null ? comps.evQ3C : comps.evFromEbitdaC;
        synth.lowC = Math.round((dLow * synth.wDcfBp + cLow * synth.wCompBp) / 10000);
        synth.midC = Math.round((dcfEvC * synth.wDcfBp + comps.evFromEbitdaC * synth.wCompBp) / 10000);
        synth.highC = Math.round((dHigh * synth.wDcfBp + cHigh * synth.wCompBp) / 10000);
      }
    } else if (histStats.totalMonths < 6) { synth.lowConfidence = true; synth.note = '历史数据不足六个月，这份报告的把握不大'; }
    if (bridge && synth.midC !== dcfEvC) {
      /* 合成中枢变化时按中枢重跑桥（桥只认一个 EV 输入，口径一致） */
      bridge = valBridge(synth.midC, bs);
    }
  }
  /* 公司治理那一截（v2.51）：合成区间三档各乘一次倍率，股权桥按
   * 乘完的中枢重跑（现金只加一次、债务只扣一次的桥口径不变）；
   * 倍率为 1 时整段跳过，数字与旧版逐位一致。 */
  var govEff = valGovernanceEffect();
  if (govEff.valuationMult !== 1 && synth.midC != null) {
    var _gm = govEff.valuationMult;
    synth.lowC = Math.round(synth.lowC * _gm);
    synth.midC = Math.round(synth.midC * _gm);
    synth.highC = Math.round(synth.highC * _gm);
    if (synth.compLowC != null) synth.compLowC = Math.round(synth.compLowC * _gm);
    if (synth.compMidC != null) synth.compMidC = Math.round(synth.compMidC * _gm);
    if (synth.compHighC != null) synth.compHighC = Math.round(synth.compHighC * _gm);
    synth.governanceMult = _gm;
    bridge = valBridge(synth.midC, bs);
  }
  var negEbitda = ebitdaAnnC <= 0;
  /* 资产基础法补充提示（稿 §13 负净资产场景）：按备考净资产给一个账面
   * 口径的股权价值提示——净资产为负时提示不高于零。它只是补充提示，
   * 不是合成中枢、不进三法加权；收益法不出值时报告仍有这一行数可看。 */
  var assetBase = {
    netAssetsC: bs.netAssetsC,
    valueC: bs.netAssetsC,
    note: bs.netAssetsC < 0
      ? '账面净资产为负，负债已超过资产：按账面算，公司的股权价值不高于零'
      : '按账面净资产算的股权价值提示，仅作补充参考',
  };
  var report = {
    id: 'VAL-' + (++st._repSeq),
    day: dayNow, dateLabel: (function () { try { return typeof fmtDate === 'function' ? fmtDate(dayNow) : String(dayNow); } catch (e) { return String(dayNow); } })(),
    ym: _valYmOf(dayNow),
    versions: { data: _valYmOf(dayNow) + ' · 第 ' + dayNow + ' 天', paramVer: ps.ver, caliberVer: v.caliberVer },
    inputHash: '', // 下方回填（含报告自身关键输入）
    periodLabel: base.months ? ('依据最近 ' + base.months + ' 个月的经营账目' + (histStats.stitchedMonths ? '（其中 ' + histStats.stitchedMonths + ' 个月为公司早年账目，按月估算）' : '')) : '尚无成月的经营账目，先按未来一年的预计数起算',
    baseSource: base.baseSource, baseMonths: base.months, histStats: histStats,
    bs: bs, openingNote: opening ? opening.splitNote : '', rollCheck: roll,
    wacc: wacc, scenarios: scenResults, dcfBase: baseDcf,
    comps: comps, compTx: compTx, bridge: bridge, synth: synth, sens: sens,
    governance: govEff,
    ebitdaAnnC: ebitdaAnnC, revAnnC: revAnnC, negEbitda: negEbitda, assetBase: assetBase,
    adjustments: norm.adjustments, adjNetC: norm.adjNetC, bookEbitdaC: norm.bookC,
    negativeNetAssets: bs.netAssetsC < 0,
    assumptions: [
      '预测期 ' + (v.forecastYears || 5) + ' 年，年末时点折现',
      '租金按经营费用处理，已计入经营利润；股权价值中不另扣租赁负债',
      '新店开业后按成熟门店的经营水平逐步爬坡，' + ((scenResults.base.forecast.meta && scenResults.base.forecast.meta.newStoreCostNote) || ''),
      '总部费用按当前薪酬水平逐年上浮 ' + _valPctBp(v.hqCostGrowthBp),
      '所得税：盈利未超过小微认定上限时按 ' + _valPctBp(v.citSmallMicroBp) + '，超过后按 ' + _valPctBp(v.citStandardBp),
      wacc.rfTransition ? '无风险利率暂按 ' + _valPctBp(wacc.rfBp) + ' 计，银行牌价明确后按银行的价更新' : '无风险利率按银行利率锚计 ' + _valPctBp(wacc.rfBp),
    ].concat(govEff.valuationMult !== 1 ? [
      govEff.valuationMult > 1
        ? '公司治理齐整，投资人愿意为这份放心多付一点：企业价值按 ' + govEff.valuationMult + ' 倍计'
        : '公司治理还没齐整，投资人心里没底：企业价值按 ' + govEff.valuationMult + ' 倍计',
    ] : []),
    integrity: valIntegrityRows(bs, base, histStats),
    limitations: valLimitations(bs, base, histStats, comps, compTx),
    trigger: opts.trigger || '手动',
  };
  report.inputHash = _valDataHash(ps);
  /* 归档（稿 §11.2）：全文报告上限 60 份，超出把最旧的全文转摘要并
   * 留索引（摘要不占全文额度；旧写法转完摘要又把同一条 shift 掉，
   * 摘要从未真正留下，等于直接删档）。 */
  st.reports.push(report);
  var keepFull = v.reportsKeep || 60;
  for (;;) {
    var fullCount = 0, oldestFull = -1;
    for (var ri = 0; ri < st.reports.length; ri++) if (!st.reports[ri].summaryOnly) { fullCount++; if (oldestFull < 0) oldestFull = ri; }
    if (fullCount <= keepFull || oldestFull < 0) break;
    var old = st.reports[oldestFull];
    st.reports[oldestFull] = { id: old.id, day: old.day, ym: old.ym, summaryOnly: true, versions: old.versions, inputHash: old.inputHash, synth: old.synth, bridge: old.bridge ? { equityC: old.bridge.equityC, netDebtC: old.bridge.netDebtC } : null };
  }
  /* 档案中心登记一行（稿 §11.2）：行格式与现有档案一致
   * [名称, 类型, 部门, 日期, 密级]（见 cross.js XARCH 种子）。 */
  try {
    var arch = (GAME.state.cross && GAME.state.cross.arch) || null;
    if (Array.isArray(arch) && !opts._noArch) arch.unshift(['企业估值报告（' + report.dateLabel + '）', '估值报告', '财务管理中心', report.ym, '内部']);
  } catch (e) {}
  return report;
}
/* 数据完整性说明（稿 §11.1 / §2.3 三态）：逐行 [项目, 状态, 说明] */
function valIntegrityRows(bs, base, histStats) {
  var debt = valDebtAdapter();
  var rows = [
    ['营业收入', '实账', '来自逐店每日结算与成月账目'],
    ['食材成本', '实账', '逐店每日结算的实扣数，含配送菜品的食材实扣'],
    ['租金', '实账', '按各店面积与租约逐店计'],
    ['门店人工', '实账', '逐店每日结算的实扣数'],
    ['总部人工', '估算', '按月末花名册计一个月，含企业五险一金与年金'],
    ['能源费', '估算', '按营业收入的 6% 估算'],
    ['现金与有息债务', '实账', '现金、经营贷台账与债务总额逐笔可查'],
    ['旧贷利息', '估算', '旧贷 ¥180 万按补录利率计入本报告，公司账目未变'],
    ['门店装修及设备净值', '估算', '按每家店的投入与开业年头逐店折算'],
    ['存货与应付账款', (bs.invC == null ? '缺失' : '估算'), bs.invC == null ? '库存无单价记录，本期未计入' : '按未结订单近似'],
    ['平台佣金与营销分摊', '缺失', '门店层级无分摊记录，集团层级在经营利润中已整体扣除'],
    ['月度历史', histStats.liveMonths >= 12 ? '实账' : '估算', '成月账目 ' + histStats.liveMonths + ' 个月' + (histStats.stitchedMonths ? '，另有早年账目 ' + histStats.stitchedMonths + ' 个月（按月估算）' : '')],
    ['详细门店覆盖', '实账', '详细账目门店 ' + _valStoreCounts().detailed + ' 家 / 共 ' + _valStoreCounts().total + ' 家，其余门店按平均水平估算'],
  ];
  return rows;
}
function _valStoreCounts() {
  var c = { detailed: 0, total: 0 };
  try { c.detailed = (GAME.state.stores.list || []).length; c.total = GAME.state.stores.total || c.detailed; } catch (e) {}
  return c;
}
/* 估值局限（稿 §11.1）：只写本期真实存在的局限，不写套话。 */
function valLimitations(bs, base, histStats, comps, compTx) {
  var out = [];
  out.push('本报告的资产负债为备考重构，非审计报表；期初净资产的拆分是按公司早年账目估算的，不是历史事实');
  if (histStats.liveMonths < 12) out.push('月度真实历史尚不足一年，预测基期偏短，结论对近期经营波动更敏感');
  if (_valStoreCounts().total > _valStoreCounts().detailed) out.push('没有逐店账目的那些门店，其营收与利润按详细门店的平均水平估算，是本报告最大的估计来源');
  if (!comps.ok) out.push('市场法本期不出值：' + (comps.note || comps.reason || '可比样本不足'));
  if (!compTx.ok) out.push('交易法本期不出值：' + (compTx.note || '暂无可比交易'));
  if (bs.netAssetsC <= 0) out.push('备考净资产为零或为负（' + _valMoneyC(bs.netAssetsC) + '），负债已超过资产，资本结构权重不成立，本期收益法（折现现金流）不出值；本期以资产基础法作补充提示：按账面净资产算，股权价值不高于零，请结合现金流与后续经营改善审慎看待');
  out.push('估值是基准日的时点结论，经营、利率与市场变化都会使结论变化，不构成对未来交易价格的保证');
  return out;
}
/* 复算（稿 §11.3）：以报告冻结的参数版本重跑，比对中枢与股权价值。 */
function valRecomputeReport(id) {
  var st = vstate();
  var rep = null;
  for (var i = 0; i < st.reports.length; i++) if (st.reports[i].id === id) rep = st.reports[i];
  if (!rep) return { ok: false, reason: '报告不存在' };
  if (rep.summaryOnly) return { ok: false, reason: '该报告仅存摘要，无法复算' };
  var before = st.reports.length;
  /* 复算须在与原报告相同的输入环境下重跑：WACC 的权益权重取「上期报告」
   * （稿 §6.2），若把本报告自己留在归档里当上期，权重就会变、结果必偏。
   * 故先把本报告临时移出归档，重跑后原位放回；复算本身不新增归档。 */
  var idx = st.reports.indexOf(rep);
  if (idx >= 0) st.reports.splice(idx, 1);
  var fresh = valRunValuation({ paramVer: rep.versions.paramVer, trigger: '复算', _noArch: true });
  st.reports.length = before - (idx >= 0 ? 1 : 0); // 去掉复算过程新压入的报告
  if (idx >= 0) st.reports.splice(idx, 0, rep);
  var sameMid = fresh.synth && rep.synth && fresh.synth.midC === rep.synth.midC;
  /* 无值报告两侧 bridge 同为 null 也算一致（原写法 null 参与 && 恒为
   * false，会把「本期不出值」的报告误报成复算有差异）。 */
  var sameEq = (fresh.bridge == null && rep.bridge == null) || (fresh.bridge && rep.bridge && fresh.bridge.equityC === rep.bridge.equityC);
  return { ok: true, consistent: !!(sameMid && sameEq), midOldC: rep.synth ? rep.synth.midC : null, midNewC: fresh.synth ? fresh.synth.midC : null, equityOldC: rep.bridge ? rep.bridge.equityC : null, equityNewC: fresh.bridge ? fresh.bridge.equityC : null, hashOld: rep.inputHash, hashNew: fresh.inputHash };
}
/* 最新报告摘要（战略数据中心估值行改读用，见 SPLICE）：无报告返回 null。 */
function valLatestSummary() {
  var st = vstate();
  for (var i = st.reports.length - 1; i >= 0; i--) {
    var r = st.reports[i];
    if (r && r.synth && r.synth.midC != null) return { reportId: r.id, day: r.day, dateLabel: r.dateLabel || '', midC: r.synth.midC, lowC: r.synth.lowC, highC: r.synth.highC, equityC: r.bridge ? r.bridge.equityC : null };
  }
  return null;
}
/* 二期接口空位（稿 §12 对齐点 3 / §14.1 明确不做）：融资与 IPO 定价
 * 二期只能以「报告引用 id + 区间只读接口」消费估值，不许绕过报告直读
 * 引擎中间量。一期这两个函数只返回未启用标记，不产生任何数。 */
function valForFinancing(reportId) { return { ok: false, phase: 2, reason: '眼下只提供估值报告，融资请到财务中心的银行与融资办理', reportId: reportId || null }; }
function valForIPO(reportId) { return { ok: false, phase: 2, reason: '眼下只提供估值报告，公司上市定价尚未开放', reportId: reportId || null }; }

/* ================= 注册与就绪 =================
 * 快照采集器自订 GAME.on('time')（集成契约第 4 条）；GAME 缺席时不注册、
 * 不报错，valCollectNow() 仍可手动调用。 */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') GAME.on('time', _valOnTimeEvent);
} catch (e) {}
var VAL_VERSION = { engine: 1, caliber: (VAL_PARAMS.caliberVer), phase: 1 };
VAL_READY = true; // 本文件全部执行完（常量与函数都已赋值），守卫从此放行
