/* ================= 企业估值 · 会计核算（sandbox/finance/accounting.js） =================
 * 本文件由原 sandbox/valuation.js 按用户定的 finance/ 目录结构拆分而来（组织结构
 * 调整：功能、全局函数名、GAME.state.valuation 域结构与行为一律不变，只拆文件）。
 * 本文件职责：会计核算层入口——参数区 VAL_PARAMS / VAL_SCENARIOS（全模块唯一
 * 参数源，置于最先加载的本文件顶部）、小工具、估值数据域懒种子、参数版本、
 * 只读适配器（稿 §2.1）、月度快照采集与定格入账（稿 §2.2 采集侧）。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * VAL_READY 在此声明为 false，由 valuation.js（第 9 个加载）末尾置 true。
 */
var VAL_READY = false;

/* ================= 参数区（集成契约第 2 条） =================
 * 全部可调参数集中于此；每项注明设计稿出处。改参数 = 在 paramSets 里
 * 新增一个版本（稿 §6.4），不许就地改旧版本——VAL_PARAMS 是「出厂默认」，
 * valEnsureParamSet() 首次运行时把它冻结成 paramSets 的第 1 版。 */
var VAL_PARAMS = {
  caliberVer: 'VAL-CALIBER-1',        // 口径版本（稿 §1.3 / §4.4：一期费用化口径）
  forecastYears: 5,                   // DCF 预测期年数（稿 §6.1 / 拍板题 ⑤ 推荐 5 年；10 年只作可选档）
  snapshotKeepMonths: 120,            // 月度快照保留月数（稿 §2.2：120 个月 ≈ 200KB 上限）
  reportsKeep: 60,                    // 报告归档上限，超出最旧转摘要（稿 §11.2）
  /* ---- WACC（稿 §6.2）---- */
  waccSourceBankFirst: true,          // WACC 参数来源开关：true = 先读 bank 域利率锚，缺席时降级参数表并在报告披露（稿 §2.1 valMacroAdapter / §6.2 Rf 行）
  rfFallbackBp: 260,                  // 无风险利率过渡值 2.60%（稿 §6.2：BANK 稿未落地前用参数表过渡值并披露）
  termSpreadBp: 40,                   // 期限利差：Rf = LPR 5 年期 + 本利差（稿 §6.2 Rf 行）
  betaBp: 10000,                      // β = 1.00（稿 §6.2：行业带 0.8–1.2 取中值，一期参数口径并披露）
  erpBp: 550,                         // 市场风险溢价 5.50%（稿 §6.2：A 股长期带 5%–6%）
  /* ---- 税（稿 §6.2 T 行 / §6.3）---- */
  citSmallMicroBp: 500,               // 小微企业所得税率 5%（与 SIM.calcTax 现行档一致）
  citStandardBp: 2500,                // 标准企业所得税率 25%
  smallMicroProfitCapC: 300000000,    // 小微认定守卫：年应纳税所得额上限 ¥300 万（分）（稿 §6.2 规模守卫）
  /* ---- 终值与情景（稿 §6.1 / §6.3 / §10）---- */
  gBaseBp: 200,                       // 永续增长率基准 2.00%
  gPessBp: 100,                       // 永续增长率悲观 1.00%
  gOptBp: 250,                        // 永续增长率乐观 2.50%（仍须 < WACC，守卫见 valRunDCF）
  sensWaccStepsBp: [-100, -50, 0, 50, 100], // 敏感性矩阵一：WACC 五档（稿 §6.3 ±100bp 五档）
  sensGBp: [0, 75, 150, 225, 300],          // 敏感性矩阵一：g 五档 0–3%（稿 §6.3）
  pessWaccAddBp: 50,                  // 悲观情景 WACC +50bp（稿 §10）
  /* ---- 门店预测（稿 §5）---- */
  rampCurveBp: [5500, 6800, 7800, 8600, 9300, 10000], // 爬坡系数 0–5 月（稿 §5.1）
  sssgBaseBp: 300,                    // 成熟店同店增长基准 3.00%（宏观带中位，稿 §5.1 / §10）
  sssgPessBp: 0,                      // 悲观 0.00%（宏观带下分位）
  sssgOptBp: 550,                     // 乐观 5.50%（宏观带上分位）
  closeProbBaseBp: 200,               // 健康门店年关闭概率 2.00%（稿 §5.1 关闭风险，参数化）
  closeProbRiskBp: 1500,              // 风险门店（健康 <70 或连续亏损）年关闭概率 15.00%
  rentRenewUpBp: 300,                 // 租约到期续租涨幅 3.00%（稿 §5.1 租金重定价）
  hqCostGrowthBp: 400,                // 总部费用年涨幅 4.00%（含社保涨幅，稿 §5.5）
  nwcRevBp: 300,                      // 营运资金占营收比 3.00%（快照无实际值时的参数口径，稿 §5.5 ΔNWC）
  /* ---- 备考表（稿 §4.2）---- */
  perStoreC: 11600000,                // 单店投资 ¥116,000（分）（expand.js PER_STORE：装修 ¥86,000 + 设备 ¥30,000；运行时优先读 PER_STORE 全局量）
  deprLifeMonths: 60,                 // 装修/设备直线折旧 5 年、残值 0（稿 §4.2）
  depositMonths: 2,                   // 租赁押金 = 月租 × 2 个月（稿 §4.2，参数化）
  aggAssumedAgeMonths: 36,            // 聚合门店组备考折旧的假定平均店龄（无个体账，模型口径，报告披露）
  founderInvestBp: 6000,              // 期初净资产拆分：股东投入占 60%，其余归留存收益（稿 §4.3 初始化约定）
  bsRollDiffWarnBp: 500,              // 期初滚动值 vs 备考重构值差异告警阈值 5%（稿 §4.3）
  /* ---- 旧贷（拍板题 ④ 推荐：补录为参数）---- */
  oldLoanRateBp: 435,                 // 旧贷 ¥180 万补录利率 4.35%（仅估值口径 Kd/利息披露用；不改旧贷本体、不产生任何真实利息扣款）
  /* ---- 可比公司法（稿 §7.3）---- */
  compTopN: 6,                        // 选倍样本上限 N = min(样本数, 6)
  compMinSamples: 3,                  // 有效样本 < 3 不出值（稿 §7.4）
  realPeersEnabled: false,            // 真实同行快照默认不启用（拍板题 ② 推荐）
  /* ---- 区间合成（稿 §10）---- */
  divergeBp: 4000,                    // 两法差异 > 40% 时不合成、并列展示
  /* ---- 可比交易（稿 §8）---- */
  compTxMinSamples: 3,                // 样本 ≥ 3 才启用
  compTxMaxAgeMonths: 24,             // 超 24 个月的样本降权/剔除
};

/* 情景定义（稿 §10：联动参数集，不是整表 ±%） */
var VAL_SCENARIOS = {
  pess: { key: 'pess', name: '悲观', sssgBp: VAL_PARAMS.sssgPessBp, gBp: VAL_PARAMS.gPessBp, waccAddBp: VAL_PARAMS.pessWaccAddBp, closeMultBp: 15000, multPick: 'q1', includeIntentPlans: false },
  base: { key: 'base', name: '基准', sssgBp: VAL_PARAMS.sssgBaseBp, gBp: VAL_PARAMS.gBaseBp, waccAddBp: 0, closeMultBp: 10000, multPick: 'median', includeIntentPlans: false },
  opt: { key: 'opt', name: '乐观', sssgBp: VAL_PARAMS.sssgOptBp, gBp: VAL_PARAMS.gOptBp, waccAddBp: 0, closeMultBp: 6000, multPick: 'median', includeIntentPlans: true },
};

/* ================= 小工具 ================= */
function _valClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _valHash(s) { s = String(s == null ? '' : s); var h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return ('0000000' + h.toString(16)).slice(-8); }
function _valEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function _valMoneyC(c) { // 分 → 展示元（只在展示层用）
  if (c == null || !isFinite(c)) return '—';
  var y = c / 100;
  try { if (typeof fmt === 'function') return fmt(y); } catch (e) {}
  return '¥' + Math.round(y).toLocaleString();
}
function _valPctBp(bp) { return (bp == null || !isFinite(bp)) ? '—' : (bp / 100).toFixed(2) + '%'; }
function _valNowDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number') return SIM.day; } catch (e) {}
  return 214;
}
function _valDateOf(day) { // 游戏日 → Date（store.js gameDate 为唯一锚点；缺席时按锚点自算：第 1 天 = 2026-05-04）
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 4, 4 + (day - 1));
}
function _valYmOf(day) { var dt = _valDateOf(day); return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'); }
function _valYmLabel(ym) { var p = String(ym || '').split('-'); return p.length === 2 ? (p[0] + '年' + (+p[1]) + '月') : String(ym || ''); }
function _valMonthsBetween(ymA, ymB) { // ymB - ymA 的月数差
  var a = String(ymA).split('-'), b = String(ymB).split('-');
  if (a.length !== 2 || b.length !== 2) return 0;
  return (+b[0] - +a[0]) * 12 + (+b[1] - +a[1]);
}
function _valStoreAgeMonths(store, day) { // 由 open 日期字符串与当前游戏日算月龄；open 缺失返回 null
  if (!store || !store.open) return null;
  var m = String(store.open).match(/(\d{4})-(\d{1,2})/);
  if (!m) return null;
  var now = _valDateOf(day || _valNowDay());
  return Math.max(0, (now.getFullYear() - +m[1]) * 12 + (now.getMonth() + 1 - +m[2]));
}
function _valPerStoreC() {
  try { if (typeof PER_STORE === 'number' && PER_STORE > 0) return Math.round(PER_STORE * 100); } catch (e) {}
  return VAL_PARAMS.perStoreC;
}

/* ================= 数据域：GAME.state.valuation 懒种子 =================
 * 字段与稿 §1.2 一字不差：finHistory / adjustments / paramSets / reports /
 * compTx / openingBS。下划线字段是模块内部状态（日采集累加器等），不进
 * 对外契约。存档由 save.js 整仓序列化 GAME.state 自动带上（见 SPLICE）。 */
function vstate() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.valuation : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object') {
    st = {
      finHistory: [], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null,
      _acc: null, _lastCollectDay: -1, _lastSettledDay: -1, _seq: 0, _adjSeq: 0, _repSeq: 0, _stitchedDone: false,
    };
    try { GAME.state.valuation = st; } catch (e) {}
  }
  if (!Array.isArray(st.finHistory)) st.finHistory = [];
  if (!Array.isArray(st.adjustments)) st.adjustments = [];
  if (!Array.isArray(st.paramSets)) st.paramSets = [];
  if (!Array.isArray(st.reports)) st.reports = [];
  if (!Array.isArray(st.compTx)) st.compTx = [];
  if (st.openingBS === undefined) st.openingBS = null;
  if (st._lastCollectDay == null) st._lastCollectDay = -1;
  if (st._lastSettledDay == null) st._lastSettledDay = -1;
  return st;
}
/* 读档恢复后调用（SPLICE 指引 save.js 调用）：累加器与去重位不跨档沿用，
 * 避免把读档前未定格的半月数据与读档后的日子接错。 */
function valRestore() {
  var st = vstate();
  st._acc = null;
  st._lastCollectDay = -1;
  st._lastSettledDay = -1;
  return st;
}

/* ================= 参数版本（稿 §6.4） ================= */
function valEnsureParamSet() {
  var st = vstate();
  if (st.paramSets.length) return st.paramSets[st.paramSets.length - 1];
  var ps = {
    ver: 1, effectiveDay: _valNowDay(),
    values: JSON.parse(JSON.stringify(VAL_PARAMS)),
    sources: {
      rf: '参数表过渡值（银行利率锚未接入时）', beta: '参数口径：餐饮行业带 0.8–1.2 取中值',
      erp: '参数表：A 股长期带 5%–6%', kd: '实际有息债务加权（经营贷台账 + 旧贷补录参数）',
      oldLoanRate: '拍板题 ④ 补录参数，仅估值口径使用',
    },
    note: '一期初始参数版本（出厂默认冻结）',
  };
  st.paramSets.push(ps);
  return ps;
}
function valParamSet(ver) {
  var st = vstate();
  if (ver == null) return valEnsureParamSet();
  for (var i = 0; i < st.paramSets.length; i++) if (st.paramSets[i].ver === ver) return st.paramSets[i];
  return valEnsureParamSet();
}
/* 改参数 = 新增版本（稿 §6.4：不许就地改旧版本）。patch 为部分覆盖。 */
function valNewParamSet(patch, note) {
  var st = vstate();
  var prev = valEnsureParamSet();
  var values = JSON.parse(JSON.stringify(prev.values));
  if (patch) for (var k in patch) values[k] = patch[k];
  var ps = { ver: prev.ver + 1, effectiveDay: _valNowDay(), values: values, sources: JSON.parse(JSON.stringify(prev.sources || {})), note: note || '参数调整' };
  st.paramSets.push(ps);
  return ps;
}

/* ================= 只读适配器（稿 §2.1） =================
 * 每个适配器只做「读 + 口径换算 + 缺失标记」，不缓存回写、不改源数据。
 * 缺数据返回 null 或带 missing 的对象，绝不返回编造的 0 值序列。 */

/* 集团损益（估值口径）：读 SIM.tax 累积 + SIM.calcTax + payroll 汇总。
 * 注意 SIM.tax.accrued* 的金额单位是「元」（sim.js 累积的是 settleDay 的
 * 元口径字段），进估值口径时统一 ×100 转分。 */
function valFinAdapter() {
  var out = { missing: [], accruedMonth: null, accruedQuarter: null, taxNow: null, payroll: null, pendingTaxC: 0, paidTaxTotalC: 0 };
  try {
    if (typeof SIM === 'undefined' || !SIM) { out.missing.push('经营结算数据未就绪'); return out; }
    if (SIM.tax) {
      if (SIM.tax.accruedMonth && SIM.tax.accruedMonth.days > 0) out.accruedMonth = JSON.parse(JSON.stringify(SIM.tax.accruedMonth));
      if (SIM.tax.accruedQuarter && SIM.tax.accruedQuarter.days > 0) out.accruedQuarter = JSON.parse(JSON.stringify(SIM.tax.accruedQuarter));
      var pend = 0;
      (SIM.tax.pendingReturns || []).forEach(function (r) { if (r && r.status !== '已申报') pend += Math.round((r.taxDue || 0) * 100); });
      out.pendingTaxC = pend;
      out.paidTaxTotalC = Math.round((SIM.tax.paidTotal || 0) * 100);
      if (typeof SIM.calcTax === 'function' && out.accruedMonth) {
        var t = SIM.calcTax({ rev: out.accruedMonth.rev, food: out.accruedMonth.food, rent: out.accruedMonth.rent, labor: out.accruedMonth.labor, util: out.accruedMonth.util, periodType: 'month', carryoverCredit: SIM.tax.carryoverCredit || 0 });
        out.taxNow = t;
      }
    } else out.missing.push('税务累积未就绪');
    if (typeof SIM.calcPayrollSummary === 'function') out.payroll = SIM.calcPayrollSummary(); // 金额单位：元
    else out.missing.push('总部薪酬汇总未就绪');
  } catch (e) { out.missing.push('财务数据读取异常'); }
  return out;
}

/* 债务（稿 §2.1 valDebtAdapter）：现金、债务总额、op385 逐笔、旧贷、
 * bank 域银行贷款（缺席时 loans 为空数组并标 bankMissing）。 */
function valDebtAdapter() {
  var out = { missing: [], cashC: null, debtTotalC: null, op385: [], op385C: 0, oldLoanC: 0, bankLoans: [], bankMissing: true, kdBp: null, kdNote: '' };
  try {
    var money = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.money : null;
    if (!money) { out.missing.push('资金台账未就绪'); return out; }
    out.cashC = Math.round((money.cash || 0) * 100);
    out.debtTotalC = Math.round((money.loan || 0) * 100);
    var wSum = 0, wBal = 0;
    (money.loans || []).forEach(function (ln) {
      if (!ln || ln.kind !== 'op385') return;
      var balC = Math.round((ln.balance || 0) * 100);
      out.op385.push({ id: ln.id, principalC: Math.round((ln.principal || 0) * 100), balanceC: balC, rateBp: Math.round((ln.rate || 0.0385) * 10000), takenDay: ln.takenDay, kind: 'op385' });
      out.op385C += balC;
      wSum += balC * Math.round((ln.rate || 0.0385) * 10000); wBal += balC;
    });
    /* 旧贷 = 债务总额 − op385 台账余额（恒等式见 store.js 注释：GAME_LOAN
     * = ¥180 万旧贷 + Σ op385 余额）；旧贷不在台账、无本体参数。 */
    out.oldLoanC = Math.max(0, out.debtTotalC - out.op385C);
    /* bank 域（BANK 稿落地后）：GAME.state.bank.loans[] 元素约定
     * {id, bank, balance, rate}（金额元 / 小数利率）；缺席即降级。 */
    var bank = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.bank : null;
    if (bank && Array.isArray(bank.loans)) {
      out.bankMissing = false;
      bank.loans.forEach(function (ln) {
        if (!ln) return;
        var balC = Math.round((ln.balance || 0) * 100);
        var rateBp = (typeof ln.rateBp === 'number') ? ln.rateBp : Math.round((ln.rate || 0) * 10000);
        out.bankLoans.push({ id: ln.id || '', bank: ln.bank || '', balanceC: balC, rateBp: rateBp, kind: 'bank' });
        wSum += balC * rateBp; wBal += balC;
      });
    }
    /* Kd（稿 §6.2）：有息债务加权平均利率。旧贷按拍板题 ④ 补录参数计入
     * 分子（仅估值口径）；补录参数为 0 时旧贷不计息、单列披露。 */
    var ps = valEnsureParamSet();
    var oldRateBp = (ps.values && ps.values.oldLoanRateBp) || 0;
    if (out.oldLoanC > 0 && oldRateBp > 0) { wSum += out.oldLoanC * oldRateBp; wBal += out.oldLoanC; out.kdNote = '旧贷按补录利率 ' + _valPctBp(oldRateBp) + ' 计入债务成本（仅估值口径）'; }
    else if (out.oldLoanC > 0) out.kdNote = '旧贷无利率参数，未计入债务成本';
    out.kdBp = wBal > 0 ? Math.round(wSum / wBal) : null;
    if (out.kdBp == null) out.missing.push('无可计息债务，债务成本不可算');
  } catch (e) { out.missing.push('债务数据读取异常'); }
  return out;
}

/* 宏观（稿 §2.1 valMacroAdapter）：优先 bank 域利率锚；缺席降级参数表
 * 过渡值并标 transition:true，报告必须披露（稿 §6.2 Rf 行）。
 * 利率锚字段对齐（2026-12-04 接口对齐）：bank 域真实字段是
 * GAME.state.bank.lpr.y5（小数利率，如 0.035 = 3.50%，见 bank/bank.js
 * bankSeedState）；本适配器把它换算成 bp 后使用。此前误读的
 * bank.macro.lpr5yBp 路径在 bank 域并不存在，已删除；下方 BANK.* 两条
 * 仅作守卫降级保留（bank 域未提供该全局时自动跳过）。 */
function valMacroAdapter(paramSet) {
  var ps = paramSet || valEnsureParamSet();
  var v = ps.values || VAL_PARAMS;
  var out = { transition: true, rfBp: v.rfFallbackBp, lpr5yBp: null, source: '参数表过渡值（银行利率体系未接入）', sssgBandBp: [v.sssgPessBp, v.sssgBaseBp, v.sssgOptBp] };
  if (v.waccSourceBankFirst) {
    try {
      var bank = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.bank : null;
      var lpr = null;
      if (bank && bank.lpr && typeof bank.lpr.y5 === 'number' && isFinite(bank.lpr.y5) && bank.lpr.y5 > 0) lpr = bank.lpr.y5 <= 1 ? Math.round(bank.lpr.y5 * 10000) : Math.round(bank.lpr.y5); // 小数利率 → bp（>1 视为已是 bp 的兜底）
      else if (typeof BANK !== 'undefined' && BANK && typeof BANK.lpr5yBp === 'number') lpr = BANK.lpr5yBp;
      else if (typeof BANK !== 'undefined' && BANK && typeof BANK.getLpr === 'function') { var g = BANK.getLpr(); if (g && typeof g.lpr5yBp === 'number') lpr = g.lpr5yBp; }
      if (lpr != null) { out.transition = false; out.lpr5yBp = lpr; out.rfBp = lpr + (v.termSpreadBp || 0); out.source = '银行利率锚（5 年期 LPR + 期限利差）'; }
    } catch (e) { /* 降级参数表，不抛错 */ }
  }
  return out;
}

/* 资本开支（稿 §2.1 valCapexAdapter）：单店投资锚点 + 在册扩张计划 +
 * 项目台账里的装修/设备类支出（口径不全，标部分来源）。 */
function valCapexAdapter() {
  var out = { perStoreC: _valPerStoreC(), plans: [], projCapexC: 0, projCoverage: '部分来源' };
  try {
    var plans = [];
    try { plans = (typeof GAME !== 'undefined' && GAME && GAME.state && Array.isArray(GAME.state.plans)) ? GAME.state.plans : ((typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS : []); } catch (e) { plans = []; }
    plans.forEach(function (p) {
      if (!p) return;
      var totalDays = 0;
      (p.stages || []).forEach(function (s) { totalDays += (s && s.effDays) || 0; });
      out.plans.push({ id: p.id, city: p.city || '', count: p.count || 0, costC: Math.round((p.cost || 0) * 100), status: p.status || '', createdDay: p.createdDay || 0, openDayEst: Math.round((p.createdDay || 0) + totalDays), spentC: Math.round((p.spent || 0) * 100), intent: !!p.intent });
    });
    var proj = [];
    try { proj = (GAME.state.projects && GAME.state.projects.list) || []; } catch (e) { proj = []; }
    proj.forEach(function (p) {
      if (!p) return;
      var name = String(p.name || p.title || '');
      if (/装修|设备|改造|翻新/.test(name)) out.projCapexC += Math.round(((p.cost || p.budget || p.amount || 0)) * 100);
    });
  } catch (e) { /* 适配器不抛错 */ }
  return out;
}

/* 可比公司（稿 §2.1 valCompAdapter / §7.2）：主数据源是资本市场同行股
 * 财报（capital 域 peers / listed）与 rivals 域；都缺席时返回空数组，
 * 可比法按 §7.4 不出值。真实同行快照默认禁用（拍板题 ②）。 */
function valCompAdapter(paramSet) {
  var ps = paramSet || valEnsureParamSet();
  var out = [];
  function norm(c, src) {
    if (!c) return null;
    var revC = (typeof c.revC === 'number') ? c.revC : (typeof c.rev === 'number' ? Math.round(c.rev * 100) : null);
    var ebitdaC = (typeof c.ebitdaC === 'number') ? c.ebitdaC : (typeof c.ebitda === 'number' ? Math.round(c.ebitda * 100) : null);
    var evC = (typeof c.evC === 'number') ? c.evC : (typeof c.ev === 'number' ? Math.round(c.ev * 100) : null);
    if (revC == null || evC == null) return null;
    return {
      name: c.name || c.company || '', code: c.code || '', market: c.market || '',
      date: c.date || '', revC: revC, ebitdaC: ebitdaC,
      netIncomeC: (typeof c.netIncomeC === 'number') ? c.netIncomeC : (typeof c.netIncome === 'number' ? Math.round(c.netIncome * 100) : null),
      evC: evC, mcapC: (typeof c.mcapC === 'number') ? c.mcapC : (typeof c.mcap === 'number' ? Math.round(c.mcap * 100) : null),
      debtC: (typeof c.debtC === 'number') ? c.debtC : (typeof c.debt === 'number' ? Math.round(c.debt * 100) : 0),
      cashC: (typeof c.cashC === 'number') ? c.cashC : (typeof c.cash === 'number' ? Math.round(c.cash * 100) : 0),
      growthBp: (typeof c.growthBp === 'number') ? c.growthBp : null,
      source: c.source || src || 'sim',
    };
  }
  try {
    var gs = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null;
    var cap = gs ? gs.capital : null;
    if (cap) {
      (cap.peers || cap.listed || []).forEach(function (c) { var n = norm(c, 'sim'); if (n) out.push(n); });
    }
    var rivals = gs ? gs.rivals : null;
    var rlist = Array.isArray(rivals) ? rivals : (rivals && Array.isArray(rivals.list) ? rivals.list : []);
    rlist.forEach(function (r) {
      if (!r || !r.fin) return; // rivals 只有带财报（上市同行股口径）的才进可比库
      var n = norm({ name: r.name, code: r.code, market: r.market, rev: r.fin.rev, ebitda: r.fin.ebitda, ev: r.fin.ev, mcap: r.fin.mcap, debt: r.fin.debt, cash: r.fin.cash, growthBp: r.fin.growthBp, source: 'sim' }, 'sim');
      if (n) out.push(n);
    });
    if (ps.values && ps.values.realPeersEnabled && typeof VAL_REAL_PEERS !== 'undefined' && Array.isArray(VAL_REAL_PEERS)) {
      VAL_REAL_PEERS.forEach(function (c) { var n = norm(c, 'real-snapshot'); if (n) { n.appendixOnly = true; out.push(n); } });
    }
  } catch (e) { /* 不抛错 */ }
  return out;
}

/* 股权（稿 §2.1 valEquityAdapter）：capital 域 equityStruct 落地后读它；
 * 未落地返回 null，报告与期初构建按 §4.3 初始化口径处理并披露。 */
function valEquityAdapter() {
  try {
    var gs = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null;
    var cap = gs ? gs.capital : null;
    if (cap && cap.equityStruct) return JSON.parse(JSON.stringify(cap.equityStruct));
    if (typeof CAPITAL !== 'undefined' && CAPITAL && CAPITAL.equityStruct) return JSON.parse(JSON.stringify(CAPITAL.equityStruct));
  } catch (e) {}
  return null;
}

/* ================= 月度财务快照（稿 §2.2，一期地基） =================
 * 采集口径（集成契约第 4 条，写清在此与 SPLICE）：
 *   · 触发：本模块自订 GAME.on('time', …)；采集对象是「已结算日」——
 *     SIM.lastSettle 里最新落地的那一天（通常是昨日 D−1）。注意时序：
 *     跨午夜时 time 事件（setDay）先于日界结算（_onDayBoundary）到达，
 *     事件到达瞬间 lastSettle 可能还是 D−2 的数；采集器因此不按日历
 *     对号、不推游标丢日，而是每次事件都试采 lastSettle.day 这个已
 *     结算日（同日后续事件补上边界后落地的结算），详见 _valOnTimeEvent
 *     的修复注释。采到的必然是完整结算日的数据，不会错位。
 *   · 采哪几个数、从哪个对象读（全部只读）：
 *     - 逐店日结四项：SIM.lastSettle.perStore[]（元素 {store(店名), revC,
 *       rentC, laborC, foodC, profitC}，整数分，sim.js settleDay 产出）；
 *       店名 → 门店对象的映射读 GAME.state.stores.list（取 id/city）。
 *     - 集团日合计：SIM.lastSettle.{rev, profit}（元）×100 转分，与逐店
 *       求和互为校验；两者不一致时以逐店求和为准并在快照标 totalsNote。
 *     - 能源：估算口径 = 营收 × 6%（与 SIM.tax 累积的 util 同口径，稿
 *       §2.3 三态里的「估算」行），不另造数。
 *     - 配送净成本：GAME.state.delivery.ledger 里 day = 已结算日的条目
 *       total 求和（元）×100；delivery 未加载时为 0 并标 delivMissing。
 *     - 税务月累积：SIM.tax.accruedMonth 的最新副本每日留存（_acc.
 *       taxMonth）。原因：跨月时 SIM._taxRollPeriod 会把 accruedMonth
 *       清零，若等月末定格时才读就读到空的——每日留存副本才能在月末
 *       拿到完整月。副本按 accruedMonth.days 是否回落判断是否跨月，
 *       回落（新月已开始）时不覆盖上月副本。
 *     - 总部人工：月末定格时读 SIM.calcPayrollSummary().totalCost（元，
 *       按当月月末花名册计一个月总部薪酬 + 企业五险一金 + 年金）×100。
 *       口径注：这是「月末花名册 × 一个月」的近似，不是当月逐日累积，
 *       在快照里标 laborHqState:'估算'（稿 §2.3）。
 *     - 月末时点备考行：GAME.state.money.{cash, loan, loans} 与库存行
 *       （见 valBuildBS），定格时现算一份存进快照 bs。
 *   · 定格：当采集到的已结算日跨入新月（ym 变化）时，把累加器里上一
 *     月的数据定格为一条 finHistory 快照（只追加不修改，稿 §2.2）；
 *     环形保留最近 snapshotKeepMonths（120）个月，超出删最旧。
 *   · lastSettle 缺席（SIM 未加载 / 当日未结算）：该日不采集、不补数，
 *     累加器 days 不增——快照 days 字段如实记录实采天数，报告据此披露
 *     基期完整度。绝不用公式估算的一天冒充实采（稿 §0.3）。 */
function _valNewAcc(ym) {
  return { ym: ym, days: 0, lastDay: -1, revC: 0, foodC: 0, rentC: 0, laborStoreC: 0, profitC: 0, delivCostC: 0, delivMissing: false, totalsNote: '', perStore: {}, taxMonth: null, taxDaysSeen: -1, citLossCarryC: 0 };
}
function _valCollectSettledDay(settledDay) {
  var st = vstate();
  var ls = null;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && SIM.lastSettle.day === settledDay) ls = SIM.lastSettle; } catch (e) { ls = null; }
  if (!ls || !Array.isArray(ls.perStore)) return false; // 未结算不采、不补
  var ym = _valYmOf(settledDay);
  if (st._acc && st._acc.ym !== ym) valFinalizeMonth(); // 跨月：先把上月定格
  if (!st._acc) st._acc = _valNewAcc(ym);
  var acc = st._acc;
  if (acc.lastDay === settledDay) return false; // 同日去重
  /* 店名 → 门店对象 */
  var byName = {};
  try { ((GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) { if (s && s.name) byName[s.name] = s; }); } catch (e) {}
  var sumRevC = 0, sumFoodC = 0, sumRentC = 0, sumLaborC = 0, sumProfitC = 0;
  ls.perStore.forEach(function (r) {
    if (!r) return;
    var revC = r.revC || 0, foodC = r.foodC || 0, rentC = r.rentC || 0, laborC = r.laborC || 0;
    sumRevC += revC; sumFoodC += foodC; sumRentC += rentC; sumLaborC += laborC; sumProfitC += (r.profitC || 0);
    var store = byName[r.store];
    var key = store ? String(store.id) : ('name:' + r.store);
    var ps0 = acc.perStore[key] || (acc.perStore[key] = { id: store ? store.id : null, name: r.store, city: store ? (store.city || '') : '', revC: 0, foodC: 0, rentC: 0, laborC: 0, days: 0 });
    ps0.revC += revC; ps0.foodC += foodC; ps0.rentC += rentC; ps0.laborC += laborC; ps0.days++;
  });
  acc.revC += sumRevC; acc.foodC += sumFoodC; acc.rentC += sumRentC; acc.laborStoreC += sumLaborC; acc.profitC += sumProfitC;
  var totRevC = Math.round((ls.rev || 0) * 100);
  if (totRevC !== sumRevC) acc.totalsNote = '集团合计与逐店求和不一致，已按逐店求和入账';
  /* 配送净成本（delivery ledger 当日条目） */
  var delivC = 0, delivSeen = false;
  try {
    var dl = (GAME.state.delivery && GAME.state.delivery.ledger) || null;
    if (dl) { delivSeen = true; dl.forEach(function (l) { if (l && l.day === settledDay) delivC += Math.round((l.total || 0) * 100); }); }
  } catch (e) {}
  acc.delivCostC += delivC;
  if (!delivSeen) acc.delivMissing = true;
  /* 税务月累积副本（跨月清零前留存） */
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.tax && SIM.tax.accruedMonth) {
      var am = SIM.tax.accruedMonth;
      if (am.days > 0 && am.days >= acc.taxDaysSeen) { acc.taxMonth = { rev: am.rev, food: am.food, rent: am.rent, labor: am.labor, util: am.util, days: am.days }; acc.taxDaysSeen = am.days; }
    }
  } catch (e) {}
  acc.days++;
  acc.lastDay = settledDay;
  return true;
}
/* 月末定格：把累加器写成一条 finHistory 快照（稿 §2.2 字段形状）。 */
function valFinalizeMonth() {
  var st = vstate();
  var acc = st._acc;
  if (!acc || acc.days <= 0) { st._acc = null; return null; }
  var fin = valFinAdapter();
  var laborHqC = fin.payroll ? Math.round((fin.payroll.totalCost || 0) * 100) : 0;
  var utilC = Math.round(acc.revC * 6 / 100); // 能源估算 6%（稿 §2.3 估算行）
  var ebitdaC = acc.revC - acc.foodC - acc.rentC - acc.laborStoreC - laborHqC - utilC - acc.delivCostC;
  var citRateBp = null, taxPaidC = 0;
  if (acc.taxMonth && typeof SIM !== 'undefined' && SIM && typeof SIM.calcTax === 'function') {
    try {
      var t = SIM.calcTax({ rev: acc.taxMonth.rev, food: acc.taxMonth.food, rent: acc.taxMonth.rent, labor: acc.taxMonth.labor, util: acc.taxMonth.util, periodType: 'month', carryoverCredit: 0 });
      citRateBp = Math.round((t.citRate || 0) * 10000);
      taxPaidC = Math.round((t.totalTax || 0) * 100);
    } catch (e) {}
  }
  var perStore = [];
  for (var k in acc.perStore) { var p = acc.perStore[k]; perStore.push({ id: p.id, name: p.name, city: p.city, revC: p.revC, foodC: p.foodC, rentC: p.rentC, laborC: p.laborC, days: p.days }); }
  var snap = {
    ym: acc.ym, closedDay: acc.lastDay, days: acc.days, source: 'live',
    group: { revC: acc.revC, foodC: acc.foodC, rentC: acc.rentC, laborStoreC: acc.laborStoreC, laborHqC: laborHqC, utilC: utilC, delivCostC: acc.delivCostC, ebitdaC: ebitdaC, taxPaidC: taxPaidC, citRateBp: citRateBp },
    perStore: perStore,
    cohorts: _valBuildCohorts(perStore, ebitdaC, acc.revC),
    bs: null, // 定格时点备考行在下方补（valBuildBS 只读现算）
    citLossCarryC: acc.citLossCarryC || 0,
    /* 会员三行（MEMBER 稿 §5.4，只读 member 台账期末数）：
     * 储值负债 / 积分负债 / 当月会员让利，另附接管前估算余额剩余一行。
     * memberConcessionMonth 在定格时点读到的是刚结束月份的让利累计
     * （跨月后首笔让利记账时才清零），与 snap.ym 同月。 */
    storedLiabC: (function () { try { return (GAME.sel && typeof GAME.sel.storedLiability === 'function') ? Math.round(GAME.sel.storedLiability() * 100) : null; } catch (e) { return null; } })(),
    pointsLiabC: (function () { try { return (GAME.sel && typeof GAME.sel.pointsLiability === 'function') ? Math.round(GAME.sel.pointsLiability() * 100) : null; } catch (e) { return null; } })(),
    memberConcessionC: (function () { try { return (GAME.sel && typeof GAME.sel.memberConcessionMonth === 'function') ? Math.round(GAME.sel.memberConcessionMonth() * 100) : null; } catch (e) { return null; } })(),
    storedSeedEstimatedC: (function () { try { var m = (GAME.sel && typeof GAME.sel.memberState === 'function') ? GAME.sel.memberState() : null; return (m && m.stored) ? Math.round((m.stored.seedEstimated || 0) * 100) : null; } catch (e) { return null; } })(),
    laborHqState: fin.payroll ? '估算' : '缺失',
    delivState: acc.delivMissing ? '缺失' : '实账',
    totalsNote: acc.totalsNote || '',
  };
  try { var bs = valBuildBS(_valNowDay()); snap.bs = { cashC: bs.cashC, debtC: bs.debtC, op385C: bs.op385C, invC: bs.invC, apApproxC: bs.apApproxC }; } catch (e) { snap.bs = null; }
  st.finHistory.push(snap);
  /* 会员红线②分母回填（MEMBER 稿 §5.5）：快照定格后把近 12 个月营收（元）喂 member 域 */
  try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.member && typeof GAME.mut.member.setRev12m === 'function') { var _r12 = 0; for (var _ri = Math.max(0, st.finHistory.length - 12); _ri < st.finHistory.length; _ri++) _r12 += (st.finHistory[_ri].group ? st.finHistory[_ri].group.revC : 0) || 0; GAME.mut.member.setRev12m(Math.round(_r12 / 100)); } } catch (e) {}
  /* 环形保留（稿 §2.2）：只留最近 snapshotKeepMonths 个月 */
  var keep = (valEnsureParamSet().values || VAL_PARAMS).snapshotKeepMonths || 120;
  while (st.finHistory.length > keep) st.finHistory.shift();
  st._acc = null;
  return snap;
}

/* 拼凑基期（拍板题 ① 推荐）：一期上线前没有快照，首次需要基期时用
 * SIM.tax 当期累积 + 门店 revTotal 累计拼一条 source:'stitched' 的快照，
 * 与真实快照分开计数；满 12 个月真实快照后在报告中自动退役（不再纳入
 * 基期统计，见 valHistoryStats）。拼凑段的逐店行只有累计数、无期间
 * 切分，perStore 留空并在快照标 stitchedNote。 */
function valBuildStitched() {
  var st = vstate();
  if (st._stitchedDone || st.finHistory.length) return null;
  var fin = valFinAdapter();
  var am = fin.accruedMonth;
  if (!am || !(am.days > 0)) return null;
  var revC = Math.round((am.rev || 0) * 100), foodC = Math.round((am.food || 0) * 100), rentC = Math.round((am.rent || 0) * 100), laborStoreC = Math.round((am.labor || 0) * 100);
  var laborHqC = fin.payroll ? Math.round((fin.payroll.totalCost || 0) * 100) : 0;
  var utilC = Math.round((am.util || 0) * 100);
  var ebitdaC = revC - foodC - rentC - laborStoreC - laborHqC - utilC;
  var snap = {
    ym: _valYmOf(_valNowDay()), closedDay: _valNowDay(), days: am.days, source: 'stitched',
    group: { revC: revC, foodC: foodC, rentC: rentC, laborStoreC: laborStoreC, laborHqC: laborHqC, utilC: utilC, delivCostC: 0, ebitdaC: ebitdaC, taxPaidC: fin.taxNow ? Math.round((fin.taxNow.totalTax || 0) * 100) : 0, citRateBp: fin.taxNow ? Math.round((fin.taxNow.citRate || 0) * 10000) : null },
    perStore: [], cohorts: [], bs: null, citLossCarryC: 0,
    laborHqState: fin.payroll ? '估算' : '缺失', delivState: '缺失', totalsNote: '',
    stitchedNote: '公司早年期间没有成月账目，本条按当期纳税记录估算，仅作参考',
  };
  try { var bs = valBuildBS(_valNowDay()); snap.bs = { cashC: bs.cashC, debtC: bs.debtC, op385C: bs.op385C, invC: bs.invC, apApproxC: bs.apApproxC }; } catch (e) {}
  st.finHistory.unshift(snap);
  st._stitchedDone = true;
  return snap;
}

/* time 事件入口：采集「已结算日」（口径见上方长注释，2026-12-04 修复）。
 * 时序事实（实测）：SIM._advance 跨午夜时先 SIM.data.setDay(D) 发出 time
 * 事件、之后才 SIM._onDayBoundary(D) 写 SIM.lastSettle（= D−1 的结算）。
 * 旧实现按日历逐日对号采集且事件一到就把游标推过当天——事件到达时
 * lastSettle 还是 D−2 的数，对号失败、游标已过，该日永久漏采，真实
 * SIM.tick 路径下快照永远攒不起来（advanceDays 直跳更无从对号）。
 * 新口径：采集器只认「已结算日」本身——每次事件都看 SIM.lastSettle.day，
 * 它是新出现且未采过的已结算日就采（同日后续的分钟级事件会把边界后
 * 才落地的结算补上）；未结算的日子（直跳跳过的日子没有结算数据）不采
 * 不补，快照 days 如实记实采天数。_lastSettledDay 是已采结算日游标，
 * 与日历游标 _lastCollectDay 分开记。 */
function _valTryCollectLatest() {
  var st = vstate();
  var sd = null;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && typeof SIM.lastSettle.day === 'number') sd = SIM.lastSettle.day; } catch (e) { sd = null; }
  if (sd == null) return false;
  if (sd <= st._lastSettledDay) return false; // 已采过的结算日不重采
  if (_valCollectSettledDay(sd)) { st._lastSettledDay = sd; return true; }
  if (st._acc && st._acc.lastDay === sd) { st._lastSettledDay = sd; return false; } // 已在累加器里（手动采过）
  return false;
}
function _valOnTimeEvent(payload) {
  var st = vstate();
  var day = (payload && typeof payload.day === 'number') ? payload.day : _valNowDay();
  if (st._lastCollectDay < 0) { // 首次见到事件只认领当天：把当前已结算日标为已见，不倒采历史
    st._lastCollectDay = day;
    try { if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && typeof SIM.lastSettle.day === 'number') st._lastSettledDay = Math.max(st._lastSettledDay, SIM.lastSettle.day); } catch (e) {}
    return;
  }
  if (day > st._lastCollectDay) st._lastCollectDay = day;
  _valTryCollectLatest(); // 同日重复事件也要试：结算往往在本日事件之后才落地
}
/* 手动补采（控制台/测试/估值运行时用）：把 lastSettle 里已结算但未采的日子采掉。 */
function valCollectNow() {
  var st = vstate();
  var day = _valNowDay();
  if (st._lastCollectDay < 0) st._lastCollectDay = day;
  var got = _valTryCollectLatest();
  if (!got) { // lastSettle 缺 day 字段等兜底：按昨日对号试一次（_valCollectSettledDay 内部仍验 day 对号）
    if (_valCollectSettledDay(day - 1)) { st._lastSettledDay = Math.max(st._lastSettledDay, day - 1); got = true; }
  }
  return got;
}
