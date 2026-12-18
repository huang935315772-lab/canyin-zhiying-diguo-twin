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
function _valDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _valDateOf(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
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
    /* v2.61 孤儿清理：sources/note 虽不上屏，也改成老板能看懂的说法，
     * 日后真要摆到报告里也不带开发口径。旧档里已存的旧说法不回写。 */
    sources: {
      rf: '按眼下银行存款利率估的无风险收益', beta: '餐饮同行股价波动 0.8–1.2 倍，取中间',
      erp: 'A 股长期多赚的 5%–6%', kd: '按实际借款的加权利率（经营贷台账加旧贷）',
      oldLoanRate: '旧贷利率，只在算公司值多少钱时用',
    },
    note: '开局定下的头一版规矩，之后改动都另记一版',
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
    if (out.oldLoanC > 0 && oldRateBp > 0) { wSum += out.oldLoanC * oldRateBp; wBal += out.oldLoanC; out.kdNote = '旧贷按补录利率 ' + _valPctBp(oldRateBp) + ' 计入债务成本'; }
    else if (out.oldLoanC > 0) out.kdNote = '旧贷没记下利率，未计入债务成本';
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
  var out = { transition: true, rfBp: v.rfFallbackBp, lpr5yBp: null, source: '暂按现行银行利率估的数', sssgBandBp: [v.sssgPessBp, v.sssgBaseBp, v.sssgOptBp] };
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
  if (st.finHistory.length > keep) st.finHistory.splice(0, st.finHistory.length - keep); /* v2.81 超长一次截断 */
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

/* ================= v2.31 预算与资金池（财务深水区） =================
 * 状态挂 GAME.state.valuation.finBudget（随存档整仓进出，格式不变）；
 * 未下达预算、未动资金池时不种子、不改任何经营数字。钱只走
 * GAME.mut.money.spend/earn；预算基线只读现有账目（finLedgerMonths /
 * SIM 税务累积 / 门店现时经营），理财收益读银行当日报价。 */
var FINB_PARAMS = {
  tiers: { conservative: { name: '保守', revBp: 9500, laborBp: 10000 }, steady: { name: '稳健', revBp: 10000, laborBp: 10000 }, enterprising: { name: '进取', revBp: 11000, laborBp: 10300 } },
  scaleMinBp: 8000, scaleMaxBp: 13000,
  seasonBp: [9200, 8800, 10000, 10200, 10500, 10000, 9800, 9900, 10300, 10600, 10200, 10500], // 1–12 月营收季节系数（春节低、节假高），下达时归一
  rollBlendBp: 5000,          // 滚动修正：完成率影响权重 50%，其余保留原预算
  rollFactorMinBp: 7000, rollFactorMaxBp: 13000,
  ticketFallbackC: 3300,      // 客单价兜底 ¥33（sim.js AVG_TICKET 同值，SIM 在场时读它）
  foodRateBp: 3800, utilRateBp: 600, // 门店兜底基线的食材/水电率（sim.js 结算同值）
  poolSeed: [ // 资金池账户种子：占现金比例与安全垫（元）
    // v4.15 现金量级：安全垫按 68 店集团月支出量级放大（原合计
    // 18 万对千万级现金形同虚设）；合计 360 万 ≈ 开局现金 28%，
    // 工资户 100 万约覆盖小半月薪酬社保（月薪合计约 252 万）。
    { id: 'main', name: '基本户', shareBp: 5000, safety: 1600000 },
    { id: 'store', name: '门店收款户', shareBp: 2500, safety: 600000 },
    { id: 'payroll', name: '工资社保户', shareBp: 1500, safety: 1000000 },
    { id: 'tax', name: '税费户', shareBp: 1000, safety: 400000 },
  ],
  wealthTerms: [30, 90, 180, 365],
  wealthTenorAdjBp: { 30: -30, 90: -15, 180: 0, 365: 20 }, // 相对银行理财报价的期限加减
  wealthBaseFallbackBp: 195,  // 银行未就绪时的理财年化兜底（与银行理财基准同值）
  demandFallbackBp: 15,       // 提前赎回活期计息兜底
  wealthMin: 10000,           // 理财起购（元）
  earlyFeeBp: 30,             // 提前赎回费用：本金 0.30%
  ledgerCap: 200,
};
function _finbDay() { return _valNowDay(); }
function _finbCash() { try { return GAME.state.money.cash || 0; } catch (e) { return 0; } }
function _finbTicketC() {
  try { if (typeof SIM !== 'undefined' && SIM && SIM.AVG_TICKET > 0) return Math.round(SIM.AVG_TICKET * 100); } catch (e) {}
  return FINB_PARAMS.ticketFallbackC;
}
function _finbYmAdd(ym, n) {
  var p = String(ym).split('-'); var t = (+p[0]) * 12 + (+p[1] - 1) + n;
  return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0');
}
/* 状态懒种子 + 旧档补齐：只在玩家打开/操作本页时调用。 */
function finBudgetState() {
  var st = vstate();
  var fb = st.finBudget;
  if (!fb || typeof fb !== 'object') fb = st.finBudget = { budget: null, pool: null, actuals: {}, seq: 0, _lastTickDay: -1, _lastCollectDay: -1 };
  if (!fb.actuals || typeof fb.actuals !== 'object') fb.actuals = {};
  if (typeof fb.seq !== 'number') fb.seq = 0;
  if (typeof fb._lastTickDay !== 'number') fb._lastTickDay = -1;
  if (typeof fb._lastCollectDay !== 'number') fb._lastCollectDay = -1;
  if (fb.budget && !Array.isArray(fb.budget.months)) fb.budget = null;
  if (fb.pool) {
    if (!Array.isArray(fb.pool.accounts)) fb.pool.accounts = [];
    if (!Array.isArray(fb.pool.wealth)) fb.pool.wealth = [];
    if (!Array.isArray(fb.pool.ledger)) fb.pool.ledger = [];
  }
  return fb;
}
function _finbRaw() { try { var v = GAME.state.valuation; return (v && v.finBudget) || null; } catch (e) { return null; } }

/* ---- 预算基线：近月真实账目月均（分）；无账目时按门店现时经营估 ---- */
function finBudgetBaseline() {
  var day = _finbDay(), curYm = _valYmOf(day), year = +curYm.split('-')[0];
  var rows = [];
  try {
    if (typeof finLedgerMonths === 'function') {
      rows = finLedgerMonths(year - 1, curYm).concat(finLedgerMonths(year, curYm))
        .filter(function (r) { return r && r.revC > 0 && r.foodC != null; });
    }
  } catch (e) { rows = []; }
  if (rows.length) {
    var take = rows.slice(-3), g = { revC: 0, foodC: 0, laborC: 0, rentC: 0, utilC: 0, otherC: 0, taxC: 0 };
    take.forEach(function (r) {
      var f = 30 / Math.max(1, Math.min(30, r.days || 30));
      ['revC', 'foodC', 'laborC', 'rentC', 'utilC', 'otherC', 'taxC'].forEach(function (k) { g[k] += (r[k] || 0) * f; });
    });
    var n = take.length, out = { source: '按最近 ' + n + ' 个月账目平均', months: n };
    ['revC', 'foodC', 'laborC', 'rentC', 'utilC', 'otherC', 'taxC'].forEach(function (k) { out[k] = Math.round(g[k] / n); });
    out.netC = out.revC - out.foodC - out.laborC - out.rentC - out.utilC - out.otherC - out.taxC;
    return out;
  }
  try { /* SIM 税务当期累积（元）折整月 */
    var am = (typeof SIM !== 'undefined' && SIM && SIM.tax) ? SIM.tax.accruedMonth : null;
    if (am && am.days > 0 && am.rev > 0) {
      var f2 = 30 / Math.max(1, Math.min(30, am.days));
      var b2 = { source: '按本月已结算账目折算', months: 1, revC: Math.round(am.rev * 100 * f2), foodC: Math.round(am.food * 100 * f2), laborC: Math.round(am.labor * 100 * f2), rentC: Math.round(am.rent * 100 * f2), utilC: Math.round(am.util * 100 * f2), otherC: 0, taxC: 0 };
      try { if (typeof SIM.calcTax === 'function') b2.taxC = Math.round((SIM.calcTax({ rev: am.rev, food: am.food, rent: am.rent, labor: am.labor, util: am.util, periodType: 'month', carryoverCredit: 0 }).totalTax || 0) * 100 * f2); } catch (e) {}
      b2.netC = b2.revC - b2.foodC - b2.laborC - b2.rentC - b2.utilC - b2.otherC - b2.taxC;
      return b2;
    }
  } catch (e) {}
  var stores = [], total = 0;
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; total = (GAME.state.stores && GAME.state.stores.total) || stores.length; } catch (e) {}
  var dailyRev = 0, rentM = 0, laborM = 0;
  stores.forEach(function (s) {
    if (!s) return;
    dailyRev += (s.revenue || 0);
    rentM += (s.area || 200) * 120;
    laborM += (s.staff || 10) * 150 * 30;
  });
  var scale = stores.length ? Math.max(1, total / stores.length) : 1;
  var revC = Math.round(dailyRev * 30 * scale * 100);
  var b3 = { source: '按门店现时经营估算', months: 0, revC: revC, foodC: Math.round(revC * FINB_PARAMS.foodRateBp / 10000), laborC: Math.round(laborM * scale * 100), rentC: Math.round(rentM * scale * 100), utilC: Math.round(revC * FINB_PARAMS.utilRateBp / 10000), otherC: 0, taxC: 0 };
  b3.netC = b3.revC - b3.foodC - b3.laborC - b3.rentC - b3.utilC;
  return b3;
}
/* ---- 下达年度预算：自本月起 12 个月；档位或自定义比例 ---- */
function finBudgetIssue(tierOrScale) {
  var fb = finBudgetState();
  var tierKey = 'steady', scaleBp = null;
  if (typeof tierOrScale === 'number' && isFinite(tierOrScale)) { scaleBp = Math.round(tierOrScale <= 2 ? tierOrScale * 10000 : tierOrScale); tierKey = 'custom'; }
  else if (tierOrScale && FINB_PARAMS.tiers[tierOrScale]) tierKey = tierOrScale;
  var tier = FINB_PARAMS.tiers[tierKey] || { name: '自定义', revBp: scaleBp, laborBp: 10000 };
  var revBp = _valClamp(scaleBp != null ? scaleBp : tier.revBp, FINB_PARAMS.scaleMinBp, FINB_PARAMS.scaleMaxBp);
  var base = finBudgetBaseline();
  if (!(base.revC > 0)) return { ok: false, reason: '眼下还没有可用的经营账目，先营业一段时间再下达预算' };
  var seasonAvg = FINB_PARAMS.seasonBp.reduce(function (a, b) { return a + b; }, 0) / 12;
  var curYm = _valYmOf(_finbDay()), ticketC = _finbTicketC(), months = [];
  for (var i = 0; i < 12; i++) {
    var ym = _finbYmAdd(curYm, i), mIdx = +ym.split('-')[1] - 1;
    var sf = FINB_PARAMS.seasonBp[mIdx] / seasonAvg;
    var revC = Math.round(base.revC * revBp / 10000 * sf);
    var foodC = Math.round(base.foodC * revC / base.revC);
    var utilC = Math.round(base.utilC * revC / base.revC);
    var otherC = Math.round(base.otherC * revC / base.revC);
    var laborC = Math.round(base.laborC * (tier.laborBp || 10000) / 10000);
    var rentC = base.rentC;
    var taxC = Math.max(0, Math.round(base.taxC * revBp / 10000 * sf));
    months.push({ ym: ym, revC: revC, foodC: foodC, laborC: laborC, rentC: rentC, utilC: utilC, otherC: otherC, taxC: taxC, netC: revC - foodC - laborC - rentC - utilC - otherC - taxC, orders: Math.round(revC / ticketC), ticketC: ticketC, forecast: null });
  }
  var tot = months.reduce(function (a, m) { a.revC += m.revC; a.netC += m.netC; a.costC += m.revC - m.netC; return a; }, { revC: 0, netC: 0, costC: 0 });
  fb.budget = { tier: tierKey, tierName: tier.name, revBp: revBp, issuedDay: _finbDay(), startYm: curYm, baseline: base, months: months, totalRevC: tot.revC, totalCostC: tot.costC, totalNetC: tot.netC, rolledDay: null };
  return { ok: true, budget: fb.budget };
}
/* ---- 实际数：优先日结采集，其次总账拼月行 ---- */
function finBudgetCollectDay(day) {
  var fb = _finbRaw(); if (!fb || !fb.budget) return false;
  var ls = null;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && Array.isArray(SIM.lastSettle.perStore)) ls = SIM.lastSettle; } catch (e) {}
  if (!ls || typeof ls.day !== 'number' || ls.day <= (fb._lastCollectDay || -1)) return false;
  if (day != null && ls.day > day) return false;
  var ym = _valYmOf(ls.day);
  var a = fb.actuals[ym] || (fb.actuals[ym] = { ym: ym, days: 0, orders: 0, revC: 0, foodC: 0, laborC: 0, rentC: 0, utilC: 0, otherC: 0, taxC: 0 });
  ls.perStore.forEach(function (r) {
    if (!r) return;
    a.revC += r.revC || 0; a.foodC += r.foodC || 0; a.rentC += r.rentC || 0; a.laborC += r.laborC || 0;
  });
  a.orders += ls.orders || 0;
  a.utilC = Math.round(a.revC * FINB_PARAMS.utilRateBp / 10000);
  a.days++; fb._lastCollectDay = ls.day;
  return true;
}
function finBudgetActual(ym) {
  var fb = finBudgetState();
  var a = fb.actuals[ym];
  if (a && a.days > 0) {
    var netC = a.revC - a.foodC - a.laborC - a.rentC - a.utilC - (a.otherC || 0) - (a.taxC || 0);
    return { ym: ym, days: a.days, orders: a.orders || 0, revC: a.revC, foodC: a.foodC, laborC: a.laborC, rentC: a.rentC, utilC: a.utilC, otherC: a.otherC || 0, taxC: a.taxC || 0, netC: netC, source: '日结账目' };
  }
  try {
    if (typeof finLedgerMonths === 'function') {
      var year = +String(ym).split('-')[0], curYm = _valYmOf(_finbDay());
      var rows = finLedgerMonths(year, curYm);
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (r.ym === ym && r.revC > 0 && r.foodC != null) return { ym: ym, days: r.days || 0, orders: 0, revC: r.revC, foodC: r.foodC, laborC: r.laborC, rentC: r.rentC, utilC: r.utilC, otherC: r.otherC, taxC: r.taxC, netC: r.revC - r.foodC - r.laborC - r.rentC - r.utilC - r.otherC - r.taxC, source: '月度账目' };
      }
    }
  } catch (e) {}
  return null;
}
/* ---- 偏差归因：各行之和逐分等于利润偏差 ---- */
function finBudgetVariance(ym) {
  var fb = finBudgetState();
  if (!fb.budget) return { ok: false, reason: '还没有下达预算' };
  ym = ym || _valYmOf(_finbDay());
  var bm = null;
  fb.budget.months.forEach(function (m) { if (m.ym === ym) bm = m; });
  if (!bm) return { ok: false, reason: ym + ' 不在预算期里' };
  var act = finBudgetActual(ym);
  if (!act) return { ok: false, reason: _valYmLabel(ym) + ' 还没有实际账目', budget: bm };
  var revVarC = act.revC - bm.revC;
  var trafficC, ticketC2;
  if (act.orders > 0) {
    trafficC = Math.round((act.orders - bm.orders) * bm.ticketC);
    ticketC2 = revVarC - trafficC;
  } else { trafficC = revVarC; ticketC2 = 0; }
  var rows = [
    { key: 'traffic', label: '客流', amtC: trafficC },
    { key: 'ticket', label: '客单', amtC: ticketC2 },
    { key: 'food', label: '食材', amtC: -(act.foodC - bm.foodC) },
    { key: 'labor', label: '人工', amtC: -(act.laborC - bm.laborC) },
    { key: 'rent', label: '租金', amtC: -(act.rentC - bm.rentC) },
    { key: 'util', label: '水电燃气', amtC: -(act.utilC - bm.utilC) },
    { key: 'other', label: '其他运营', amtC: -(act.otherC - bm.otherC) },
    { key: 'tax', label: '税费', amtC: -(act.taxC - bm.taxC) },
  ];
  var profitVarC = act.netC - bm.netC;
  var sumC = rows.reduce(function (n, r) { return n + r.amtC; }, 0);
  return { ok: true, ym: ym, budget: bm, actual: act, revVarC: revVarC, profitVarC: profitVarC, rows: rows, reconciled: sumC === profitVarC, completionBp: bm.revC ? Math.round(act.revC / bm.revC * 10000) : null };
}
/* ---- 滚动预测：按已过月份完成率修正剩余月份 ---- */
function finBudgetRolling() {
  var fb = finBudgetState();
  if (!fb.budget) return { ok: false, reason: '还没有下达预算' };
  var curYm = _valYmOf(_finbDay());
  var actRev = 0, budRev = 0, elapsed = 0;
  fb.budget.months.forEach(function (m) {
    if (m.ym < curYm) { var a = finBudgetActual(m.ym); if (a) { actRev += a.revC; budRev += m.revC; elapsed++; } }
  });
  var rateBp = budRev > 0 ? Math.round(actRev / budRev * 10000) : 10000;
  var factorBp = _valClamp(10000 + Math.round((rateBp - 10000) * FINB_PARAMS.rollBlendBp / 10000), FINB_PARAMS.rollFactorMinBp, FINB_PARAMS.rollFactorMaxBp);
  var fcRev = 0, fcNet = 0, doneRev = 0, doneNet = 0;
  fb.budget.months.forEach(function (m) {
    if (m.ym < curYm) {
      var a = finBudgetActual(m.ym);
      m.forecast = null;
      doneRev += a ? a.revC : m.revC; doneNet += a ? a.netC : m.netC;
    } else {
      var revC = Math.round(m.revC * factorBp / 10000);
      var foodC = m.revC ? Math.round(m.foodC * revC / m.revC) : m.foodC;
      var utilC = m.revC ? Math.round(m.utilC * revC / m.revC) : m.utilC;
      var otherC = m.revC ? Math.round(m.otherC * revC / m.revC) : m.otherC;
      var taxC = Math.max(0, Math.round(m.taxC * factorBp / 10000));
      m.forecast = { revC: revC, foodC: foodC, laborC: m.laborC, rentC: m.rentC, utilC: utilC, otherC: otherC, taxC: taxC, netC: revC - foodC - m.laborC - m.rentC - utilC - otherC - taxC };
      fcRev += revC; fcNet += m.forecast.netC;
    }
  });
  fb.budget.rolledDay = _finbDay();
  fb.budget.completionBp = rateBp; fb.budget.rollFactorBp = factorBp;
  return { ok: true, elapsedMonths: elapsed, completionBp: rateBp, factorBp: factorBp, forecastRevC: doneRev + fcRev, forecastNetC: doneNet + fcNet, budget: fb.budget };
}

/* ---- 资金池：账户余额之和恒等于现金，经营进出记在基本户 ---- */
function _finbPoolSeed() {
  var fb = finBudgetState();
  if (fb.pool && fb.pool.accounts.length) return fb.pool;
  var cash = Math.max(0, _finbCash());
  var mainBankName = '';
  try { if (typeof bankStateData === 'function' && typeof bankById === 'function') { var bs = bankStateData(); var prof = bankById(bs.mainBankId); if (prof) mainBankName = prof.name; } } catch (e) {}
  var accounts = [], allocated = 0;
  FINB_PARAMS.poolSeed.forEach(function (s, i) {
    var bal = i === 0 ? 0 : Math.round(cash * s.shareBp / 10000);
    allocated += bal;
    accounts.push({ id: s.id, name: s.name, bankName: i === 0 ? mainBankName : '', balance: bal, safety: Math.min(s.safety, Math.round(cash * s.shareBp / 10000 * 0.5)) });
  });
  accounts[0].balance = cash - allocated;
  fb.pool = { accounts: accounts, wealth: [], ledger: [], seededDay: _finbDay() };
  return fb.pool;
}
function _finbPoolSync() {
  var pool = _finbPoolSeed();
  var sum = pool.accounts.reduce(function (n, a) { return n + a.balance; }, 0);
  var delta = _finbCash() - sum;
  if (delta !== 0) pool.accounts[0].balance += delta;
  pool.accounts.forEach(function (a) {
    if (!a.safetySet && a.safety > Math.max(0, a.balance)) {
      a.safety = Math.max(0, Math.floor(a.balance * 0.5));
    }
  });
  return pool;
}
function _finbPoolLog(pool, text, amount) {
  pool.ledger.push({ day: _finbDay(), text: text, amount: amount || 0 });
  if (pool.ledger.length > FINB_PARAMS.ledgerCap) pool.ledger.splice(0, pool.ledger.length - FINB_PARAMS.ledgerCap);
}
function finPoolOverview() {
  var pool = _finbPoolSync();
  var idle = 0;
  pool.accounts.forEach(function (a) { a.idle = a.id === 'main' ? Math.max(0, a.balance - a.safety) : Math.max(0, a.balance - a.safety); if (a.id !== 'main') idle += a.idle; });
  var wealthActive = pool.wealth.filter(function (w) { return w.status === '持有中'; });
  return { accounts: pool.accounts, cash: _finbCash(), collectable: idle, wealth: pool.wealth, wealthPrincipal: wealthActive.reduce(function (n, w) { return n + w.principal; }, 0), ledger: pool.ledger.slice(-8).reverse() };
}
function finPoolSetSafety(id, amount) {
  var pool = _finbPoolSync(), acct = null;
  pool.accounts.forEach(function (a) { if (a.id === id) acct = a; });
  if (!acct) return { ok: false, reason: '没有这个账户' };
  amount = Math.round(+amount || 0);
  if (amount < 0) return { ok: false, reason: '安全垫不能为负数' };
  acct.safety = amount; acct.safetySet = true;
  return { ok: true, account: acct };
}
function finPoolCollect() {
  var pool = _finbPoolSync(), main = pool.accounts[0], moved = 0, lines = [];
  pool.accounts.forEach(function (a) {
    if (a.id === 'main') return;
    var idle = Math.max(0, a.balance - a.safety);
    if (idle > 0) { a.balance -= idle; main.balance += idle; moved += idle; lines.push({ id: a.id, name: a.name, amount: idle }); }
  });
  if (moved > 0) _finbPoolLog(pool, '归集闲置资金到基本户', moved);
  return { ok: true, moved: moved, lines: lines, mainBalance: main.balance };
}
function finPoolAllocate(id, amount) { /* 基本户下拨到专户 */
  var pool = _finbPoolSync(), main = pool.accounts[0], acct = null;
  pool.accounts.forEach(function (a) { if (a.id === id) acct = a; });
  amount = Math.round(+amount || 0);
  if (!acct || acct.id === 'main') return { ok: false, reason: '没有这个账户' };
  if (amount <= 0) return { ok: false, reason: '金额不正确' };
  if (main.balance - amount < main.safety) return { ok: false, reason: '基本户要留足安全垫 ' + _valMoneyC(main.safety * 100) + '，下拨不了这么多' };
  main.balance -= amount; acct.balance += amount;
  _finbPoolLog(pool, '基本户下拨到' + acct.name, amount);
  return { ok: true, account: acct, mainBalance: main.balance };
}

/* ---- 理财：收益读银行当日报价，买入/到期/赎回真入账 ---- */
function finWealthQuote(bankId, termDays) {
  termDays = FINB_PARAMS.wealthTerms.indexOf(+termDays) >= 0 ? +termDays : 90;
  var rateBp = FINB_PARAMS.wealthBaseFallbackBp, demandBp = FINB_PARAMS.demandFallbackBp, bankName = '', source = '按公司资金安排的参考收益';
  try {
    if (typeof bankStateData === 'function' && typeof bankQuoteOf === 'function') {
      var bs = bankStateData();
      bankId = bankId || bs.mainBankId;
      var q = bankQuoteOf(bankId);
      if (q && q.wealth > 0) { rateBp = Math.round(q.wealth * 10000); demandBp = Math.round((q.depDemand || 0) * 10000) || demandBp; source = '按银行今日报价'; }
      if (typeof bankById === 'function') { var prof = bankById(bankId); if (prof) bankName = prof.name; }
    }
  } catch (e) {}
  rateBp = Math.max(10, rateBp + (FINB_PARAMS.wealthTenorAdjBp[termDays] || 0));
  return { bankId: bankId || null, bankName: bankName, termDays: termDays, rateBp: rateBp, rate: rateBp / 10000, demandBp: demandBp, source: source };
}
function finWealthBuy(amount, termDays, bankId) {
  var fb = finBudgetState(), pool = _finbPoolSync(), main = pool.accounts[0];
  amount = Math.round(+amount || 0);
  if (amount < FINB_PARAMS.wealthMin) return { ok: false, reason: '理财起购 ' + _valMoneyC(FINB_PARAMS.wealthMin * 100) };
  if (amount > _finbCash()) return { ok: false, reason: '可用现金不足' };
  if (main.balance - amount < main.safety) return { ok: false, reason: '基本户要留足安全垫 ' + _valMoneyC(main.safety * 100) + '，先归集闲置资金或少买一点' };
  var q = finWealthQuote(bankId, termDays);
  var paid = false;
  try { paid = GAME.mut.money.spend(amount, '买入理财'); } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: '可用现金不足' };
  main.balance -= amount;
  fb.seq++;
  var day = _finbDay();
  var w = { id: 'wealth-' + fb.seq, bankId: q.bankId, bankName: q.bankName, principal: amount, rateBp: q.rateBp, demandBp: q.demandBp, termDays: q.termDays, startDay: day, maturityDay: day + q.termDays, status: '持有中', interestPaid: null, feePaid: null };
  pool.wealth.push(w);
  _finbPoolLog(pool, '买入理财 ' + q.termDays + ' 天', -amount);
  return { ok: true, wealth: w, expectedInterest: Math.round(amount * q.rate * q.termDays / 365) };
}
function _finbWealthSettle(w, day, matured) {
  var pool = _finbPoolSync(), main = pool.accounts[0];
  var held = Math.max(0, Math.min(day, w.maturityDay) - w.startDay);
  var interest, fee = 0;
  if (matured) interest = Math.round(w.principal * w.rateBp / 10000 * w.termDays / 365);
  else { interest = Math.round(w.principal * (w.demandBp || FINB_PARAMS.demandFallbackBp) / 10000 * held / 365); fee = Math.round(w.principal * FINB_PARAMS.earlyFeeBp / 10000); }
  var total = w.principal + interest - fee;
  var earned = false;
  try { earned = GAME.mut.money.earn(total, matured ? '理财到期入账' : '理财提前赎回'); } catch (e) { earned = false; }
  if (!earned) return { ok: false, reason: '入账失败' };
  main.balance += total;
  w.status = matured ? '已到期' : '已赎回'; w.closedDay = day; w.interestPaid = interest; w.feePaid = fee;
  _finbPoolLog(pool, matured ? '理财到期，本息入基本户' : '理财提前赎回入基本户', total);
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', matured ? '一笔理财到期，本息 ' + _valMoneyC(total * 100) + ' 已入基本户' : '一笔理财提前赎回，' + _valMoneyC(total * 100) + ' 已入基本户', '财务'); } catch (e) {}
  return { ok: true, principal: w.principal, interest: interest, fee: fee, total: total, matured: matured, heldDays: held };
}
function finWealthRedeem(id) {
  var pool = _finbPoolSync(), w = null;
  pool.wealth.forEach(function (x) { if (x.id === id) w = x; });
  if (!w || w.status !== '持有中') return { ok: false, reason: '这笔理财不存在或已结清' };
  return _finbWealthSettle(w, _finbDay(), _finbDay() >= w.maturityDay);
}
/* ---- 日推进：采集日结、理财到期、跨月滚动（未启用时零动作） ---- */
function finBudgetDayTick(day) {
  var fb = _finbRaw(); if (!fb) return false;
  day = (typeof day === 'number') ? day : _finbDay();
  if (day <= (fb._lastTickDay || -1)) return false;
  var prevYm = fb._lastTickDay > 0 ? _valYmOf(fb._lastTickDay) : null;
  fb._lastTickDay = day;
  try { finBudgetCollectDay(day); } catch (e) {}
  if (fb.pool && Array.isArray(fb.pool.wealth)) {
    fb.pool.wealth.slice().forEach(function (w) {
      if (w && w.status === '持有中' && day >= w.maturityDay) { try { _finbWealthSettle(w, day, true); } catch (e) {} }
    });
  }
  if (fb.budget && prevYm && prevYm !== _valYmOf(day)) { try { finBudgetRolling(); } catch (e) {} }
  return true;
}

/* ---- 界面：财务管理中心「三级财务核算」页下方的预算与资金池 ---- */
function _finbSignedC(c) { return (c > 0 ? '+' : c < 0 ? '−' : '') + _valMoneyC(Math.abs(c)); }
function finBudgetHTML() {
  var fb = finBudgetState(), ov = finPoolOverview(), curYm = _valYmOf(_finbDay());
  var h = '<div class="miniCard glass" style="margin-top:12px"><h4>预算与资金池</h4>';
  if (!fb.budget) {
    var base = finBudgetBaseline();
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">还没有下达预算。' + _valEsc(base.source) + '，月均营收约 ' + _valMoneyC(base.revC) + '、月均利润约 ' + _valMoneyC(base.netC) + '。选一档下达，往后每月对照账目看差在哪。</div>';
  } else {
    var b = fb.budget;
    h += '<div class="kvR"><span>' + _valYmLabel(b.startYm) + '起 12 个月 · ' + _valEsc(b.tierName) + '档（' + _valEsc(b.baseline.source) + '）</span><b>营收目标 ' + _valMoneyC(b.totalRevC) + ' · 利润目标 ' + _valMoneyC(b.totalNetC) + '</b></div>';
    if (b.rolledDay) h += '<div class="kvR"><span>已过月份完成率 ' + _valPctBp(b.completionBp) + '，全年预计</span><b>营收 ' + _valMoneyC(b.months.reduce(function (n, m) { var a = m.ym < curYm ? finBudgetActual(m.ym) : null; return n + (a ? a.revC : (m.forecast ? m.forecast.revC : m.revC)); }, 0)) + '</b></div>';
    h += '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>月份</th><th>营收目标</th><th>成本目标</th><th>利润目标</th><th>实际营收</th><th>预计营收</th></tr></thead><tbody>' +
      b.months.map(function (m) { var a = finBudgetActual(m.ym); return '<tr><td>' + _valYmLabel(m.ym) + '</td><td>' + _valMoneyC(m.revC) + '</td><td>' + _valMoneyC(m.revC - m.netC) + '</td><td>' + _valMoneyC(m.netC) + '</td><td>' + (a ? _valMoneyC(a.revC) : '—') + '</td><td>' + (m.forecast ? _valMoneyC(m.forecast.revC) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var v = finBudgetVariance(curYm);
    if (v.ok) {
      h += '<h4 style="margin-top:12px">' + _valYmLabel(curYm) + '差在哪</h4>' +
        '<div class="kvR"><span>营收比目标 ' + _finbSignedC(v.revVarC) + '（完成率 ' + _valPctBp(v.completionBp) + '）</span><b>利润比目标 ' + _finbSignedC(v.profitVarC) + '</b></div>' +
        v.rows.map(function (r) { return '<div class="kvR"><span>' + r.label + '</span><b style="color:' + (r.amtC >= 0 ? '#7BC98F' : '#FF9D9D') + '">' + _finbSignedC(r.amtC) + '</b></div>'; }).join('');
    } else h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:8px">' + _valEsc(v.reason) + '，有了账目这里会逐项对。</div>';
  }
  h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center">' +
    '<button class="actBtn blue" data-fb-issue="conservative">下达保守档</button>' +
    '<button class="actBtn" data-fb-issue="steady">下达稳健档</button>' +
    '<button class="actBtn blue" data-fb-issue="enterprising">下达进取档</button>' +
    '<input id="fbScale" type="number" min="80" max="130" placeholder="自定比例 %" style="width:110px">' +
    '<button class="actBtn blue" data-fb-issue-custom="1">按比例下达</button>' +
    (fb.budget ? '<button class="actBtn blue" data-fb-roll="1">按完成率修正预计</button>' : '') + '</div>';
  h += '<h4 style="margin-top:14px">各账户的钱</h4>' +
    ov.accounts.map(function (a) {
      return '<div class="kvR"><span>' + _valEsc(a.name) + (a.bankName ? '（' + _valEsc(a.bankName) + '）' : '') + '<br><small style="color:var(--mut)">留足 ' + _valMoneyC(a.safety * 100) + (a.id !== 'main' && a.idle > 0 ? ' · 闲置 ' + _valMoneyC(a.idle * 100) : '') + '</small></span><b>' + _valMoneyC(a.balance * 100) + '</b>' +
        '<input type="number" min="0" value="' + a.safety + '" data-fb-safety="' + a.id + '" style="width:96px" title="安全垫（元）"></div>';
    }).join('') +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="actBtn" data-fb-collect="1">归集闲置资金到基本户' + (ov.collectable > 0 ? '（' + _valMoneyC(ov.collectable * 100) + '）' : '') + '</button>' +
    '<button class="actBtn blue" data-fb-safety-save="1">保存各户安全垫</button></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">' +
    '<span style="font-size:12.5px;color:var(--mut);font-weight:700">基本户下拨到</span>' +
    '<select id="fbAllocAcct">' + ov.accounts.filter(function (a) { return a.id !== 'main'; }).map(function (a) { return '<option value="' + a.id + '">' + _valEsc(a.name) + '</option>'; }).join('') + '</select>' +
    '<input id="fbAllocAmt" type="number" min="0" step="10000" placeholder="金额（元）" style="width:130px">' +
    '<button class="actBtn" data-fb-allocate="1">下拨</button>' +
    '<span style="font-size:12px;color:var(--mut);font-weight:700">专户要付大额支出时先下拨过去，基本户的安全垫不能动。</span></div>';
  var q90 = finWealthQuote(null, 90);
  h += '<h4 style="margin-top:14px">闲钱理财</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700">' + (q90.bankName ? _valEsc(q90.bankName) + ' · ' : '') + _valEsc(q90.source) + '，90 天年化约 ' + _valPctBp(q90.rateBp) + '。提前赎回按活期计息，再扣本金 0.30%。</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">' +
    '<input id="fbWealthAmt" type="number" min="' + FINB_PARAMS.wealthMin + '" step="10000" placeholder="金额（元）" style="width:130px">' +
    '<select id="fbWealthTerm">' + FINB_PARAMS.wealthTerms.map(function (t) { var q = finWealthQuote(null, t); return '<option value="' + t + '"' + (t === 90 ? ' selected' : '') + '>' + t + ' 天 · 年化 ' + _valPctBp(q.rateBp) + '</option>'; }).join('') + '</select>' +
    '<button class="actBtn" data-fb-buy="1">买入理财</button></div>' +
    (ov.wealth.length ? ov.wealth.slice().reverse().map(function (w) {
      return '<div class="kvR"><span>' + _valEsc(w.bankName || '理财') + ' ' + w.termDays + ' 天 · 年化 ' + _valPctBp(w.rateBp) + '<br><small style="color:var(--mut)">' + (w.status === '持有中' ? ('到期日 ' + _valDateTxt(w.maturityDay)) : (w.status + ' · 利息 ' + _valMoneyC((w.interestPaid || 0) * 100) + (w.feePaid ? ' · 扣费 ' + _valMoneyC(w.feePaid * 100) : ''))) + '</small></span><b>' + _valMoneyC(w.principal * 100) + '</b>' +
        (w.status === '持有中' ? '<button class="actBtn blue" data-fb-redeem="' + w.id + '">提前赎回</button>' : '') + '</div>';
    }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:6px">还没有买理财，闲钱都在各账户里躺着。</div>') +
    '<div id="fbMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h + finDeepHTML();
}
function finBudgetRender(el) {
  if (!el) return null;
  el.innerHTML = finBudgetHTML();
  _finbBind(el, function () { finBudgetRender(el); });
  return el;
}
function _finbBind(root, rerender) {
  try {
    var msg = function (t, ok) { var m = root.querySelector('#fbMsg'); if (m) { m.textContent = t; m.style.color = ok ? '#7BC98F' : '#F5C86B'; } };
    root.querySelectorAll('[data-fb-issue]').forEach(function (btn) { btn.addEventListener('click', function () { var r = finBudgetIssue(btn.dataset.fbIssue); rerender(); msg(r.ok ? '预算已下达，往后每月对照账目看差在哪。' : r.reason, r.ok); }); });
    root.querySelectorAll('[data-fb-issue-custom]').forEach(function (btn) { btn.addEventListener('click', function () { var inp = root.querySelector('#fbScale'); var pct = inp ? +inp.value : 0; var r = pct > 0 ? finBudgetIssue(pct / 100) : { ok: false, reason: '先填比例，如 105 表示按基线的 105%' }; rerender(); msg(r.ok ? '预算已下达。' : r.reason, r.ok); }); });
    root.querySelectorAll('[data-fb-roll]').forEach(function (btn) { btn.addEventListener('click', function () { var r = finBudgetRolling(); rerender(); msg(r.ok ? '已按完成率修正剩余月份预计。' : r.reason, r.ok); }); });
    root.querySelectorAll('[data-fb-collect]').forEach(function (btn) { btn.addEventListener('click', function () { var r = finPoolCollect(); rerender(); msg(r.moved > 0 ? '已归集 ' + _valMoneyC(r.moved * 100) + ' 到基本户，各户安全垫都留足了。' : '各户都没有超过安全垫的闲钱。', true); }); });
    root.querySelectorAll('[data-fb-safety-save]').forEach(function (btn) { btn.addEventListener('click', function () { root.querySelectorAll('[data-fb-safety]').forEach(function (inp) { finPoolSetSafety(inp.dataset.fbSafety, +inp.value); }); rerender(); msg('各户安全垫已保存。', true); }); });
    root.querySelectorAll('[data-fb-allocate]').forEach(function (btn) { btn.addEventListener('click', function () { var sel = root.querySelector('#fbAllocAcct'), amt = root.querySelector('#fbAllocAmt'); var r = finPoolAllocate(sel ? sel.value : '', amt ? +amt.value : 0); rerender(); msg(r.ok ? '已下拨 ' + _valMoneyC((amt ? +amt.value : 0) * 100) + ' 到' + r.account.name + '，基本户还剩 ' + _valMoneyC(r.mainBalance * 100) + '。' : r.reason, r.ok); }); });
    root.querySelectorAll('[data-fb-buy]').forEach(function (btn) { btn.addEventListener('click', function () { var amt = root.querySelector('#fbWealthAmt'), term = root.querySelector('#fbWealthTerm'); var r = finWealthBuy(amt ? +amt.value : 0, term ? +term.value : 90); rerender(); msg(r.ok ? '已买入，到期本息自动入基本户，预计利息 ' + _valMoneyC(r.expectedInterest * 100) + '。' : r.reason, r.ok); }); });
    root.querySelectorAll('[data-fb-redeem]').forEach(function (btn) { btn.addEventListener('click', function () { var r = finWealthRedeem(btn.dataset.fbRedeem); rerender(); msg(r.ok ? '已赎回，' + _valMoneyC(r.total * 100) + ' 入基本户。' : r.reason, r.ok); }); });
    _finDeepBind(root, rerender);
  } catch (e) {}
}
/* 注册：读数/写操作入口 + 日推进 + 财务页挂接（同文件顺序加载，幂等） */
(function finBudgetInstall() {
  try {
    if (typeof GAME !== 'undefined' && GAME) {
      if (GAME.sel && !GAME.sel.finBudgetOverview) {
        GAME.sel.finBudgetOverview = function () { var fb = finBudgetState(); return { budget: fb.budget, pool: finPoolOverview(), variance: fb.budget ? finBudgetVariance() : null }; };
        GAME.sel.finPoolOverview = finPoolOverview;
        GAME.sel.finBudgetVariance = finBudgetVariance;
        GAME.sel.finWealthQuote = finWealthQuote;
      }
      if (GAME.mut && !GAME.mut.finBudget) {
        GAME.mut.finBudget = { issue: finBudgetIssue, rolling: finBudgetRolling, collect: finPoolCollect, allocate: finPoolAllocate, setSafety: finPoolSetSafety, buyWealth: finWealthBuy, redeemWealth: finWealthRedeem };
      }
      if (typeof GAME.on === 'function' && !GAME._finBudgetSubscribed) {
        GAME._finBudgetSubscribed = true;
        GAME.on('time', function (p) { try { finBudgetDayTick(p && typeof p.day === 'number' ? p.day : _finbDay()); } catch (e) {} });
      }
    }
  } catch (e) {}
  try { /* 财务管理中心「三级财务核算」页下方追加本区块 */
    if (typeof renderMod === 'function' && !renderMod._finBudgetWrapped) {
      var _origRenderMod = renderMod;
      var wrapped = function (el, d, mod) {
        var r = _origRenderMod(el, d, mod);
        try {
          if (el && d && d.id === 'fin' && mod && !mod.sp && mod.t === '三级财务核算') {
            el.innerHTML += finBudgetHTML();
            _finbBind(el, function () { wrapped(el, d, mod); });
          }
        } catch (e) {}
        return r;
      };
      wrapped._finBudgetWrapped = true;
      renderMod = wrapped;
    }
  } catch (e) {}
})();

/* ================= v2.45 财务深化：预算考核兑现 / 成本责任 / 审计轮换 =================
 * 状态挂 GAME.state.valuation.finDeep，随存档整仓进出。三件事都由玩家
 * 亲手开启：未开启时不种子、不动现金、不改任何人（默认开局零变化，
 * 旧档照常读）。开启后按月结算，钱只走 GAME.mut.money.spend 真扣公司
 * 现金；每一笔奖金逐人留档、逐分对平（行合计 = 实付 = 现金减少）。
 * 预算数与 v2.31 同源（finBudgetState 的预算月与实际月），部门数读
 * 部门月预算与已消耗，门店数读门店营收与月度账目逐店行；审计只读
 * 现有内控的权限分离情况，不改内控那边的任何状态。
 * 日界推进：finDeepTick(day) 供集成挂日界；读数入口与界面渲染也会先
 * 懒结算一次，重复调用靠 settled 键幂等，绝不重复发奖。 */
var FINDEEP_PARAMS = {
  /* 考核奖金池：按当月实际营收计提，档位看考核分（营收完成占六成、
   * 花钱守规矩占四成）。分不够 90 不发奖，还要扣负责人绩效。 */
  assessPoolTiers: [ { minScoreBp: 10500, rateBp: 120 }, { minScoreBp: 10000, rateBp: 80 }, { minScoreBp: 9500, rateBp: 40 }, { minScoreBp: 9000, rateBp: 15 } ],
  assessPenaltyScoreBp: 9000,   // 低于此分扣绩效
  assessPenaltyPerf: 2,
  assessDeptShareBp: 5000,      // 奖金池一半分部门、一半分门店
  annualPoolTiers: [ { minScoreBp: 10000, rateBp: 50 }, { minScoreBp: 9500, rateBp: 25 } ], // 预算期满的年终兑现（按全年实际营收）
  /* 成本责任：花掉预算的 70%–95% 才算既干了活又省了钱，节约额的 3%
   * 发奖励（单家封顶）；超支 3% 以上扣负责人绩效，超支额的 5% 从
   * 下个月能花的钱里先扣下。 */
  costRewardRateBp: 300, costRewardCapDept: 3000, costRewardCapStore: 2000,
  costRewardMinRatioBp: 7000, costRewardMaxRatioBp: 9500,
  costOverBp: 10300, costFreezeRateBp: 500, costWarnRatioBp: 9000,
  /* 审计轮换：每位审计每月查一家，半年内不重复查同一家；查一家出
   * 差材料费 ¥800，查出问题立整改，整改要花钱、花日子，逾期扣绩效。 */
  auditMonthsAhead: 3, auditNoRepeatMonths: 6, auditRunCost: 800,
  auditRectifyDays: 14, auditRectifyCost: { '轻': 3000, '中': 8000, '重': 20000 },
  recordCap: 120,
};
function _fdRaw() { try { var v = GAME.state.valuation; return (v && v.finDeep) || null; } catch (e) { return null; } }
/* 状态懒种子 + 旧档补齐：只在玩家开启/操作时调用，读数与渲染不落键。 */
function finDeepState() {
  var st = vstate();
  var fd = st.finDeep;
  if (!fd || typeof fd !== 'object') fd = st.finDeep = {};
  if (!fd.enabled || typeof fd.enabled !== 'object') fd.enabled = { assess: false, cost: false, audit: false };
  ['assess', 'cost', 'audit'].forEach(function (k) { fd.enabled[k] = !!fd.enabled[k]; });
  if (!fd.assess || typeof fd.assess !== 'object') fd.assess = {};
  if (!Array.isArray(fd.assess.records)) fd.assess.records = [];
  if (!fd.assess.settled || typeof fd.assess.settled !== 'object') fd.assess.settled = {};
  if (!fd.cost || typeof fd.cost !== 'object') fd.cost = {};
  if (!Array.isArray(fd.cost.reports)) fd.cost.reports = [];
  if (!fd.cost.settled || typeof fd.cost.settled !== 'object') fd.cost.settled = {};
  if (!fd.cost.frozen || typeof fd.cost.frozen !== 'object') fd.cost.frozen = {};
  /* v2.46 按月落账：每个月的实际数结转进 monthly，旧档没有就补空表，
   * 已结报告照常读（回看时从报告行还原），不洗已有状态。 */
  if (!fd.cost.monthly || typeof fd.cost.monthly !== 'object' || Array.isArray(fd.cost.monthly)) fd.cost.monthly = {};
  if (!fd.audit || typeof fd.audit !== 'object') fd.audit = {};
  if (!Array.isArray(fd.audit.schedule)) fd.audit.schedule = [];
  if (!Array.isArray(fd.audit.findings)) fd.audit.findings = [];
  if (typeof fd.audit.seq !== 'number') fd.audit.seq = 0;
  if (!fd.totals || typeof fd.totals !== 'object') fd.totals = {};
  ['assessPaid', 'costRewardPaid', 'auditCostPaid', 'rectifyPaid'].forEach(function (k) { if (typeof fd.totals[k] !== 'number') fd.totals[k] = 0; });
  if (typeof fd._lastTickDay !== 'number') fd._lastTickDay = -1;
  return fd;
}
function _fdDepts() {
  try { var l = GAME.state.depts && GAME.state.depts.list; if (Array.isArray(l) && l.length) return l; } catch (e) {}
  try { if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) return DEPTS; } catch (e) {}
  return [];
}
function _fdStores() { try { return (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { return []; } }
function _fdEmployees() { try { return (GAME.state.employees && GAME.state.employees.list) || []; } catch (e) { return []; } }
function _fdEmpByName(name) {
  if (!name) return null;
  var list = _fdEmployees();
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].name === name) return list[i];
  return null;
}
/* 部门负责人姓名：lead 有「王建国 · 运营总监」也有「数据总监 · 沈亦舟」，
 * 拿花名册对一对，认得出的人名才是负责人。 */
function _fdDeptOwner(d) {
  var parts = String((d && d.lead) || '').split('·').map(function (s) { return s.trim(); }).filter(Boolean);
  for (var i = 0; i < parts.length; i++) if (_fdEmpByName(parts[i])) return parts[i];
  return parts[0] || '';
}
function _fdStoreOwner(s) { return (s && (s.mgr || s.manager || s.lead)) || '店长'; }
function _fdPerfDelta(name, delta) {
  var emp = _fdEmpByName(name);
  if (!emp || typeof emp.perf !== 'number') return { name: name || '', delta: 0, applied: false };
  var before = emp.perf;
  emp.perf = _valClamp(Math.round(emp.perf + delta), 0, 100);
  return { name: name, delta: emp.perf - before, applied: emp.perf !== before };
}
function _fdFeed(text) { try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', text, '财务'); } catch (e) {} }
/* 把总额（元，整数）按权重分到各行，最大余数法逐元对平。 */
function _fdDistribute(total, weights) {
  var out = weights.map(function () { return 0; });
  var sumW = weights.reduce(function (n, w) { return n + Math.max(0, w); }, 0);
  if (!(total > 0) || !(sumW > 0)) return out;
  var remainders = [];
  var assigned = 0;
  weights.forEach(function (w, i) {
    var exact = total * Math.max(0, w) / sumW;
    out[i] = Math.floor(exact); assigned += out[i];
    remainders.push({ i: i, r: exact - out[i] });
  });
  remainders.sort(function (a, b) { return b.r - a.r; });
  for (var k = 0; assigned < total && k < remainders.length; k++, assigned++) out[remainders[k].i]++;
  return out;
}
function _fdTierRate(tiers, scoreBp) {
  for (var i = 0; i < tiers.length; i++) if (scoreBp >= tiers[i].minScoreBp) return tiers[i].rateBp;
  return 0;
}

/* ---------- 一、全面预算考核兑现 ---------- */
function finAssessEnable(on) {
  var fd = finDeepState();
  fd.enabled.assess = on !== false;
  if (fd.enabled.assess) finDeepTick(_finbDay());
  return { ok: true, enabled: fd.enabled.assess };
}
/* 某月考核分：营收完成率占六成，花钱守规矩占四成（实际成本不超预算
 * 成本得满分，超得越多分越低）。数全来自 v2.31 的预算月与实际月。 */
function _fdAssessScore(bm, act) {
  var revBp = bm.revC > 0 ? Math.round(act.revC / bm.revC * 10000) : 0;
  var budCostC = bm.revC - bm.netC, actCostC = act.revC - act.netC;
  var costBp = actCostC > 0 ? Math.round(budCostC / actCostC * 10000) : 10000;
  costBp = _valClamp(costBp, 5000, 11000);
  return { revBp: revBp, costBp: costBp, scoreBp: Math.round(revBp * 0.6 + costBp * 0.4), budCostC: budCostC, actCostC: actCostC };
}
/* 奖金分到部门与门店：部门按月预算大小分，花钱太猛的部门少分；
 * 门店按当月营收分（有逐店账读逐店账，没有按现时营收）。 */
function _fdAssessLines(poolYuan, ym) {
  var deptPool = Math.round(poolYuan * FINDEEP_PARAMS.assessDeptShareBp / 10000);
  var storePool = poolYuan - deptPool;
  var depts = _fdDepts(), stores = _fdStores();
  if (!stores.length) { deptPool = poolYuan; storePool = 0; }
  if (!depts.length) { storePool = poolYuan; deptPool = 0; }
  var lines = [];
  var dWeights = depts.map(function (d) {
    var w = Math.max(0, +d.budget || 0);
    if ((+d.used || 0) > 100) w = 0; else if ((+d.used || 0) > 90) w = w / 2;
    return w;
  });
  var dAmts = _fdDistribute(deptPool, dWeights);
  depts.forEach(function (d, i) {
    lines.push({ kind: 'dept', id: d.id, name: d.name, owner: _fdDeptOwner(d), amount: dAmts[i], note: '本月预算已消耗 ' + (+d.used || 0) + '%' });
  });
  var perStoreRev = {};
  try {
    var hist = vstate().finHistory || [];
    hist.forEach(function (snap) { if (snap && snap.ym === ym) (snap.perStore || []).forEach(function (p) { perStoreRev[String(p.id)] = p.revC; perStoreRev['name:' + p.name] = p.revC; }); });
  } catch (e) {}
  var sWeights = stores.map(function (s) {
    var r = perStoreRev[String(s.id)];
    if (r == null) r = perStoreRev['name:' + s.name];
    return r != null ? Math.max(0, r) : Math.max(0, +s.revenue || 0) * 100;
  });
  var sAmts = _fdDistribute(storePool, sWeights);
  stores.forEach(function (s, i) {
    lines.push({ kind: 'store', id: s.id, name: s.name, owner: _fdStoreOwner(s), amount: sAmts[i], note: '' });
  });
  return lines;
}
function _fdAssessSettleMonth(budget, bm, act, isAnnual, annualAgg) {
  var fd = finDeepState();
  var key = (isAnnual ? 'annual:' : 'month:') + budget.issuedDay + ':' + (isAnnual ? budget.startYm : bm.ym);
  if (fd.assess.settled[key]) return null;
  var sc = isAnnual ? annualAgg.score : _fdAssessScore(bm, act);
  var actRevC = isAnnual ? annualAgg.actRevC : act.revC;
  var rateBp = _fdTierRate(isAnnual ? FINDEEP_PARAMS.annualPoolTiers : FINDEEP_PARAMS.assessPoolTiers, sc.scoreBp);
  var poolYuan = Math.round(actRevC / 100 * rateBp / 10000);
  if (poolYuan > 0 && poolYuan > _finbCash()) return { deferred: true, ym: bm ? bm.ym : budget.startYm, poolYuan: poolYuan, reason: '公司现金不够发这笔考核奖金，先记着，现金宽裕了自动补发' };
  var lines = poolYuan > 0 ? _fdAssessLines(poolYuan, isAnnual ? null : bm.ym) : [];
  var paid = 0;
  if (poolYuan > 0) {
    var ok = false;
    try { ok = GAME.mut.money.spend(poolYuan, (isAnnual ? '预算期满年终考核奖金' : _valYmLabel(bm.ym) + '预算考核奖金')); } catch (e) { ok = false; }
    if (!ok) return { deferred: true, ym: bm ? bm.ym : budget.startYm, poolYuan: poolYuan, reason: '公司现金不够发这笔考核奖金，先记着，现金宽裕了自动补发' };
    paid = poolYuan;
  }
  var penalties = [];
  if (!isAnnual && sc.scoreBp < FINDEEP_PARAMS.assessPenaltyScoreBp) {
    _fdDepts().forEach(function (d) { penalties.push(Object.assign({ unit: d.name }, _fdPerfDelta(_fdDeptOwner(d), -FINDEEP_PARAMS.assessPenaltyPerf))); });
    _fdStores().forEach(function (s) { penalties.push(Object.assign({ unit: s.name }, _fdPerfDelta(_fdStoreOwner(s), -FINDEEP_PARAMS.assessPenaltyPerf))); });
  }
  var rec = {
    key: key, kind: isAnnual ? 'annual' : 'month', ym: isAnnual ? budget.startYm : bm.ym,
    label: isAnnual ? (_valYmLabel(budget.startYm) + '起这一年') : _valYmLabel(bm.ym),
    settledDay: _finbDay(), revBp: sc.revBp, costBp: sc.costBp, scoreBp: sc.scoreBp,
    budgetRevC: isAnnual ? annualAgg.budRevC : bm.revC, actualRevC: actRevC,
    poolYuan: poolYuan, paidYuan: paid, lines: lines, penalties: penalties,
    verdict: poolYuan > 0 ? '考核过关，奖金已发到各部门和门店负责人手里' : (penalties.length ? '没完成预算，不发奖金，负责人绩效各扣 ' + FINDEEP_PARAMS.assessPenaltyPerf + ' 分' : '离发奖线差一口气，这月不发奖金'),
  };
  fd.assess.settled[key] = rec.settledDay;
  fd.assess.records.push(rec);
  if (fd.assess.records.length > FINDEEP_PARAMS.recordCap) fd.assess.records.splice(0, fd.assess.records.length - FINDEEP_PARAMS.recordCap);
  fd.totals.assessPaid += paid;
  _fdFeed(rec.label + '预算考核定了：营收完成 ' + _valPctBp(sc.revBp) + (paid > 0 ? '，奖金 ' + _valMoneyC(paid * 100) + ' 已发下去' : '，这回不发奖金'));
  return rec;
}
/* 结算所有已结束、还没考核的预算月；预算期满再结一次年终。幂等。 */
function finAssessSettleDue() {
  var fd = _fdRaw();
  if (!fd || !fd.enabled || !fd.enabled.assess) return { ok: false, reason: '还没有开启预算考核兑现', settled: [] };
  fd = finDeepState();
  var fb = _finbRaw();
  if (!fb || !fb.budget) return { ok: false, reason: '还没有下达预算，先下达预算再谈考核', settled: [] };
  var curYm = _valYmOf(_finbDay()), out = [], deferred = null;
  var budRevC = 0, actRevC = 0, budCostC = 0, actCostC = 0, endedWithActual = 0;
  fb.budget.months.forEach(function (bm) {
    if (bm.ym >= curYm) return;
    var act = finBudgetActual(bm.ym);
    if (!act) return;
    endedWithActual++;
    budRevC += bm.revC; actRevC += act.revC;
    budCostC += bm.revC - bm.netC; actCostC += act.revC - act.netC;
    var rec = _fdAssessSettleMonth(fb.budget, bm, act, false, null);
    if (rec && rec.deferred) deferred = rec; else if (rec) out.push(rec);
  });
  var lastYm = fb.budget.months.length ? fb.budget.months[fb.budget.months.length - 1].ym : null;
  if (lastYm && lastYm < curYm && endedWithActual === fb.budget.months.length) {
    var revBp = budRevC > 0 ? Math.round(actRevC / budRevC * 10000) : 0;
    var costBp = actCostC > 0 ? _valClamp(Math.round(budCostC / actCostC * 10000), 5000, 11000) : 10000;
    var agg = { budRevC: budRevC, actRevC: actRevC, score: { revBp: revBp, costBp: costBp, scoreBp: Math.round(revBp * 0.6 + costBp * 0.4) } };
    var arec = _fdAssessSettleMonth(fb.budget, null, null, true, agg);
    if (arec && arec.deferred) deferred = arec; else if (arec) out.push(arec);
  }
  return { ok: true, settled: out, deferred: deferred };
}

/* ---------- 二、成本中心责任制 ---------- */
function finCostEnable(on) {
  var fd = finDeepState();
  fd.enabled.cost = on !== false;
  /* 只从开启当月起结：部门已消耗比例是眼下的数，拿它回结旧月份是假账 */
  if (fd.enabled.cost && !fd.cost.enabledYm) fd.cost.enabledYm = _valYmOf(_finbDay());
  if (fd.enabled.cost) finDeepTick(_finbDay());
  return { ok: true, enabled: fd.enabled.cost };
}
/* 各家本月能花的钱与已经花掉的钱（现时数，只供当月落账与结转取数）。
 * 部门：月预算（万元）是能花的，已消耗比例是花掉的；算在部门头上的是
 * 人工、办公、差旅、招待这类部门自己做主的开支，房租税费不算。
 * 门店：食材、人工、水电燃气算店里头上，按营收份额分预算月的这三项，
 * 实际有逐店账读逐店账，没有按全公司实际同比例分——全公司实际与
 * 预算考核读的是同一份 finBudgetActual，不另算一份、不双计。
 * v2.46 起历史月份不再拿现时数冒充：当月数逐日结转落账（见
 * _fdCostCaptureMonth），过完的月份定格，回看与结算都读落账那一份。 */
function _fdCostLiveReport(ym) {
  ym = ym || _valYmOf(_finbDay());
  var fd = _fdRaw();
  var frozen = (fd && fd.cost && fd.cost.frozen) || {};
  var rows = [];
  _fdDepts().forEach(function (d) {
    var targetC = Math.round((+d.budget || 0) * 10000 * 100);
    var actualC = Math.round(targetC * (+d.used || 0) / 100);
    var fr = frozen['dept:' + d.id] || 0;
    rows.push(_fdCostRow({ kind: 'dept', id: d.id, name: d.name, owner: _fdDeptOwner(d), scope: '人工、办公、差旅、招待', targetC: targetC, actualC: actualC, frozenC: fr }));
  });
  var fb = _finbRaw(), bm = null;
  if (fb && fb.budget) fb.budget.months.forEach(function (m) { if (m.ym === ym) bm = m; });
  var stores = _fdStores();
  if (bm && stores.length) {
    var act = finBudgetActual(ym);
    var perStore = {};
    try { (vstate().finHistory || []).forEach(function (snap) { if (snap && snap.ym === ym) (snap.perStore || []).forEach(function (p) { perStore[String(p.id)] = p; perStore['name:' + p.name] = p; }); }); } catch (e) {}
    var budCtrlC = bm.foodC + bm.laborC + bm.utilC;
    var actCtrlC = act ? act.foodC + act.laborC + act.utilC : null;
    var weights = stores.map(function (s) { var p = perStore[String(s.id)] || perStore['name:' + s.name]; return p ? Math.max(0, p.revC) : Math.max(0, +s.revenue || 0) * 100; });
    var targets = _fdDistribute(Math.round(budCtrlC / 100), weights);
    var actuals = actCtrlC != null ? _fdDistribute(Math.round(actCtrlC / 100), weights) : null;
    stores.forEach(function (s, i) {
      var p = perStore[String(s.id)] || perStore['name:' + s.name];
      var actualC = p ? (p.foodC + p.laborC + Math.round(p.revC * FINB_PARAMS.utilRateBp / 10000)) : (actuals ? actuals[i] * 100 : null);
      var fr = frozen['store:' + s.id] || 0;
      rows.push(_fdCostRow({ kind: 'store', id: s.id, name: s.name, owner: _fdStoreOwner(s), scope: '食材、人工、水电燃气', targetC: targets[i] * 100, actualC: actualC, frozenC: fr }));
    });
  }
  var over = rows.filter(function (r) { return r.status === '超支'; });
  var warn = rows.filter(function (r) { return r.status === '快花超了'; });
  return { ym: ym, label: _valYmLabel(ym), rows: rows, overCount: over.length, warnCount: warn.length, hasBudget: !!bm };
}
function _fdCostRow(r) {
  r.effectiveTargetC = Math.max(0, r.targetC - (r.frozenC || 0));
  r.ratioBp = (r.actualC != null && r.effectiveTargetC > 0) ? Math.round(r.actualC / r.effectiveTargetC * 10000) : null;
  r.diffC = r.actualC != null ? r.effectiveTargetC - r.actualC : null;
  r.status = r.ratioBp == null ? '还没有账' : r.ratioBp > 10000 ? '超支' : r.ratioBp >= FINDEEP_PARAMS.costWarnRatioBp ? '快花超了' : '花得稳当';
  return r;
}
/* ---------- v2.46 成本中心实际数按月落账 ----------
 * 当月：每次推进/读数把现时数结转进 monthly[当月]（覆盖更新，月底
 * 留下的就是整月数）；月份过完定格，之后部门已消耗再怎么变、门店
 * 营收再怎么变，历史月份一分不动。门店实际在定格时按预算考核同一份
 * finBudgetActual 再对一次（食材+人工+水电燃气），与考核同源不双计。
 * 没落过账的历史月份如实说没有，不拿现时数回填假账；只有刚过完的
 * 上个月（或旧档第一次结转）允许在结算时补记一次并定格。 */
function _fdCostTotals(rows) {
  var t = { deptTargetC: 0, deptActualC: 0, storeTargetC: 0, storeActualC: 0, storeActualKnown: true };
  rows.forEach(function (r) {
    if (r.kind === 'dept') { t.deptTargetC += r.effectiveTargetC || 0; t.deptActualC += r.actualC || 0; }
    else {
      t.storeTargetC += r.effectiveTargetC || 0;
      if (r.actualC == null) t.storeActualKnown = false; else t.storeActualC += r.actualC;
    }
  });
  if (!t.storeActualKnown) t.storeActualC = null;
  return t;
}
function _fdCostBudgetTie(ym, rows) {
  var act = null;
  try { act = finBudgetActual(ym); } catch (e) {}
  if (!act) return { budgetRevC: null, budgetCtrlC: null, storeActualDiffC: null };
  var ctrlC = act.foodC + act.laborC + act.utilC;
  var t = _fdCostTotals(rows);
  return { budgetRevC: act.revC, budgetCtrlC: ctrlC,
    storeActualDiffC: t.storeActualC == null ? null : t.storeActualC - ctrlC };
}
function _fdCostCaptureMonth(ym) {
  var fd = _fdRaw();
  if (!fd || !fd.enabled || !fd.enabled.cost) return null;
  fd = finDeepState();
  ym = ym || _valYmOf(_finbDay());
  if (fd.cost.enabledYm && ym < fd.cost.enabledYm) return null;
  var curYm = _valYmOf(_finbDay());
  var prev = fd.cost.monthly[ym];
  if (prev && prev.finalized) return prev;
  if (ym > curYm) return null;
  var live = _fdCostLiveReport(ym);
  var entry = { ym: ym, label: _valYmLabel(ym), rows: live.rows, hasBudget: live.hasBudget,
    capturedDay: _finbDay(), finalized: false, finalizedDay: null, source: ym === curYm ? '当月结转' : '月末补记' };
  entry.totals = _fdCostTotals(entry.rows);
  Object.assign(entry, _fdCostBudgetTie(ym, entry.rows));
  fd.cost.monthly[ym] = entry;
  /* 落账只留最近 36 个月，免得存档越滚越大；已结报告另有留档。 */
  var keys = Object.keys(fd.cost.monthly).sort();
  if (keys.length > 36) keys.splice(0, keys.length - 36).forEach(function (k) { delete fd.cost.monthly[k]; }); /* v2.81 超长一次截断 */
  return entry;
}
/* 月份过完定格：部门行用落账那一份不动；门店行按预算考核同一份实际
 * 再对一次（整月账这时才齐），对完定格，之后回看结算都读这一份。 */
function _fdCostFinalizeMonth(ym) {
  var fd = _fdRaw();
  if (!fd || !fd.enabled || !fd.enabled.cost) return null;
  fd = finDeepState();
  if (ym >= _valYmOf(_finbDay())) return _fdCostCaptureMonth(ym);
  if (fd.cost.settled[ym]) return _fdCostLedgerEntry(ym); /* 已结月份只回看，不补记覆盖 */
  var entry = fd.cost.monthly[ym] || null;
  if (entry && entry.finalized) return entry;
  if (!entry) {
    /* 只给刚过完的上个月补记；更早的月份没落账就是没落账，不回填。 */
    if (ym !== _finbYmAdd(_valYmOf(_finbDay()), -1)) return null;
    entry = _fdCostCaptureMonth(ym);
    if (!entry) return null;
  }
  var live = _fdCostLiveReport(ym);
  var liveStores = {};
  live.rows.forEach(function (r) { if (r.kind === 'store') liveStores[String(r.id)] = r; });
  entry.rows = entry.rows.map(function (r) {
    if (r.kind !== 'store') return r;
    var lr = liveStores[String(r.id)];
    if (!lr) return r;
    /* 能花的钱与先扣的那截以落账时为准，实际数换成整月同源数。 */
    return _fdCostRow({ kind: r.kind, id: r.id, name: r.name, owner: r.owner, scope: r.scope,
      targetC: r.targetC, actualC: lr.actualC, frozenC: r.frozenC || 0 });
  });
  /* 落账时还没有的门店（当月新开）补进来，实际数同样读整月账。 */
  live.rows.forEach(function (r) {
    if (r.kind === 'store' && !entry.rows.some(function (x) { return x.kind === 'store' && String(x.id) === String(r.id); }))
      entry.rows.push(r);
  });
  entry.hasBudget = live.hasBudget;
  entry.totals = _fdCostTotals(entry.rows);
  Object.assign(entry, _fdCostBudgetTie(ym, entry.rows));
  entry.finalized = true; entry.finalizedDay = _finbDay();
  return entry;
}
function _fdCostLedgerEntry(ym) {
  var fd = _fdRaw();
  if (!fd || !fd.cost) return null;
  if (fd.cost.monthly && fd.cost.monthly[ym]) return fd.cost.monthly[ym];
  /* 旧档已结月份没有落账表：从已结报告的行还原回看，不改原报告。 */
  var rep = (fd.cost.reports || []).filter(function (r) { return r.ym === ym; })[0];
  if (!rep) return null;
  var rows = (rep.lines || []).map(function (l) {
    return _fdCostRow({ kind: l.kind, id: l.id, name: l.name, owner: l.owner,
      scope: l.kind === 'dept' ? '人工、办公、差旅、招待' : '食材、人工、水电燃气',
      targetC: l.targetC, actualC: l.actualC, frozenC: 0 });
  });
  var entry = { ym: ym, label: _valYmLabel(ym), rows: rows, hasBudget: true,
    capturedDay: rep.settledDay, finalized: true, finalizedDay: rep.settledDay, source: '已结报告' };
  entry.totals = _fdCostTotals(rows);
  Object.assign(entry, _fdCostBudgetTie(ym, rows));
  return entry;
}
/* 回看某个月落了多少账；不传月份给全部已落账月份（新到旧）。只读，
 * 没开启过成本责任时不落键、不建状态。 */
function finCostMonthlyLedger(ym) {
  var fd = _fdRaw();
  if (!fd || !fd.cost) return ym ? null : [];
  if (fd.enabled && fd.enabled.cost) { try { finDeepTick(_finbDay()); } catch (e) {} fd = _fdRaw(); }
  if (ym) return _fdCostLedgerEntry(ym);
  var seen = {}, out = [];
  Object.keys((fd.cost && fd.cost.monthly) || {}).forEach(function (k) { seen[k] = true; out.push(_fdCostLedgerEntry(k)); });
  ((fd.cost && fd.cost.reports) || []).forEach(function (r) { if (!seen[r.ym]) { seen[r.ym] = true; out.push(_fdCostLedgerEntry(r.ym)); } });
  return out.filter(Boolean).sort(function (a, b) { return a.ym < b.ym ? 1 : -1; });
}
/* 某月各家花钱的账：当月读现时数并顺手结转落账；历史月份只读落账
 * 那一份（没落账如实标出来，实际数不拿现时数冒充）。 */
function finCostCenterReport(ym) {
  ym = ym || _valYmOf(_finbDay());
  var curYm = _valYmOf(_finbDay());
  var fd = _fdRaw();
  if (ym === curYm) {
    if (fd && fd.enabled && fd.enabled.cost) _fdCostCaptureMonth(ym);
    var live = _fdCostLiveReport(ym);
    live.fromLedger = false; live.finalized = false;
    live.totals = _fdCostTotals(live.rows);
    Object.assign(live, _fdCostBudgetTie(ym, live.rows));
    return live;
  }
  if (ym < curYm && fd && fd.enabled && fd.enabled.cost) _fdCostFinalizeMonth(ym);
  var entry = _fdCostLedgerEntry(ym);
  if (entry) {
    var rows = entry.rows;
    return { ym: ym, label: entry.label, rows: rows, hasBudget: entry.hasBudget,
      overCount: rows.filter(function (r) { return r.status === '超支'; }).length,
      warnCount: rows.filter(function (r) { return r.status === '快花超了'; }).length,
      fromLedger: true, finalized: !!entry.finalized, source: entry.source,
      capturedDay: entry.capturedDay, totals: entry.totals || _fdCostTotals(rows),
      budgetRevC: entry.budgetRevC, budgetCtrlC: entry.budgetCtrlC,
      storeActualDiffC: entry.storeActualDiffC,
      settled: !!(fd && fd.cost && fd.cost.settled && fd.cost.settled[ym]) };
  }
  var miss = _fdCostLiveReport(ym);
  miss.rows.forEach(function (r) { r.actualC = null; _fdCostRow(r); });
  miss.fromLedger = false; miss.finalized = false; miss.missingLedger = true;
  miss.overCount = 0; miss.warnCount = 0;
  miss.totals = _fdCostTotals(miss.rows);
  Object.assign(miss, _fdCostBudgetTie(ym, miss.rows));
  return miss;
}
/* 月末结算：省下的发奖励，超支的扣绩效并从下月能花的钱里先扣一截。 */
function finCostCenterSettle(ym) {
  var fd = _fdRaw();
  if (!fd || !fd.enabled || !fd.enabled.cost) return { ok: false, reason: '还没有开启成本责任' };
  fd = finDeepState();
  ym = ym || _finbYmAdd(_valYmOf(_finbDay()), -1);
  if (ym >= _valYmOf(_finbDay())) return { ok: false, reason: _valYmLabel(ym) + '还没过完，月末再结' };
  if (fd.cost.enabledYm && ym < fd.cost.enabledYm) return { ok: false, reason: _valYmLabel(ym) + '在开启成本责任之前，不回头结旧账' };
  if (fd.cost.settled[ym]) return { ok: true, already: true, ym: ym, report: fd.cost.reports.filter(function (r) { return r.ym === ym; })[0] || null };
  /* 结算只读落账那一份：先把这个月定格，定格不了（没落过账的旧月份）
   * 就不结，绝不拿现时数替那个月结账。 */
  var entry = _fdCostFinalizeMonth(ym);
  if (!entry) return { ok: false, ym: ym, missingLedger: true,
    reason: _valYmLabel(ym) + '没有落账，这个月的实际数没记下来，不拿眼下的数替它结' };
  var rep = finCostCenterReport(ym);
  var lines = rep.rows.map(function (r) {
    var line = { kind: r.kind, id: r.id, name: r.name, owner: r.owner, targetC: r.effectiveTargetC, actualC: r.actualC, ratioBp: r.ratioBp, reward: 0, freezeC: 0, perf: null, verdict: '' };
    if (r.ratioBp == null) { line.verdict = '这个月没有账，先不结'; return line; }
    if (r.ratioBp >= FINDEEP_PARAMS.costRewardMinRatioBp && r.ratioBp <= FINDEEP_PARAMS.costRewardMaxRatioBp && r.diffC > 0) {
      var cap = r.kind === 'dept' ? FINDEEP_PARAMS.costRewardCapDept : FINDEEP_PARAMS.costRewardCapStore;
      line.reward = Math.min(cap, Math.round(r.diffC / 100 * FINDEEP_PARAMS.costRewardRateBp / 10000));
      line.verdict = '活干了、钱也省下了，节约奖励发给负责人';
    } else if (r.ratioBp > FINDEEP_PARAMS.costOverBp) {
      line.freezeC = Math.round(-r.diffC * FINDEEP_PARAMS.costFreezeRateBp / 10000);
      line.verdict = '超支了，负责人绩效扣 1 分，下个月能花的钱先扣下 ' + _valMoneyC(line.freezeC);
    } else if (r.ratioBp < FINDEEP_PARAMS.costRewardMinRatioBp) line.verdict = '钱花得太少，活干没干完要另看，这回不发节约奖励';
    else line.verdict = '花得在数里，不奖不罚';
    return line;
  });
  var totalReward = lines.reduce(function (n, l) { return n + l.reward; }, 0);
  if (totalReward > 0 && totalReward > _finbCash()) return { ok: false, deferred: true, ym: ym, totalReward: totalReward, reason: '公司现金不够发节约奖励，先记着，现金宽裕了自动补发' };
  if (totalReward > 0) {
    var ok = false;
    try { ok = GAME.mut.money.spend(totalReward, _valYmLabel(ym) + '节约奖励'); } catch (e) { ok = false; }
    if (!ok) return { ok: false, deferred: true, ym: ym, totalReward: totalReward, reason: '公司现金不够发节约奖励，先记着，现金宽裕了自动补发' };
  }
  lines.forEach(function (l) {
    if (l.reward > 0) l.perf = _fdPerfDelta(l.owner, 1);
    if (l.freezeC > 0) { l.perf = _fdPerfDelta(l.owner, -1); fd.cost.frozen[l.kind + ':' + l.id] = (fd.cost.frozen[l.kind + ':' + l.id] || 0) + l.freezeC; }
  });
  var report = { ym: ym, label: _valYmLabel(ym), settledDay: _finbDay(), lines: lines, totalReward: totalReward, overCount: lines.filter(function (l) { return l.freezeC > 0; }).length,
    totals: rep.totals, budgetRevC: rep.budgetRevC, budgetCtrlC: rep.budgetCtrlC, storeActualDiffC: rep.storeActualDiffC };
  fd.cost.settled[ym] = report.settledDay;
  fd.cost.reports.push(report);
  if (fd.cost.reports.length > FINDEEP_PARAMS.recordCap) fd.cost.reports.splice(0, fd.cost.reports.length - FINDEEP_PARAMS.recordCap);
  fd.totals.costRewardPaid += totalReward;
  _fdFeed(_valYmLabel(ym) + '各家花钱的账结了：节约奖励共发 ' + _valMoneyC(totalReward * 100) + (report.overCount ? '，' + report.overCount + ' 家超支被追责' : '，没有一家超支'));
  return { ok: true, ym: ym, report: report, totalReward: totalReward };
}
function finCostSettleDue() {
  var fd = _fdRaw();
  if (!fd || !fd.enabled || !fd.enabled.cost) return { ok: false, settled: [] };
  fd = finDeepState();
  var curYm = _valYmOf(_finbDay()), out = [], deferred = null, missing = [];
  /* 按落账月份逐月补结（跳天跨几个月就补几个月，每月读自己那份账）；
   * 刚过完的上个月还没落账的补记一次。没落账的更早月份跳过不假结。
   * 现金不够发奖励就停在那个月，后面的月份不抢先结。 */
  var months = {};
  Object.keys(fd.cost.monthly).forEach(function (ym) { if (ym < curYm) months[ym] = true; });
  months[_finbYmAdd(curYm, -1)] = true;
  var list = Object.keys(months).filter(function (ym) {
    return (!fd.cost.enabledYm || ym >= fd.cost.enabledYm) && !fd.cost.settled[ym];
  }).sort();
  for (var i = 0; i < list.length; i++) {
    var r = finCostCenterSettle(list[i]);
    if (r.ok && !r.already) out.push(r);
    else if (r.deferred) { deferred = r; break; }
    else if (r.missingLedger) missing.push(list[i]);
  }
  return { ok: true, settled: out, deferred: deferred, missingLedger: missing };
}

/* ---------- 三、内部审计轮换 ---------- */
function finAuditEnable(on) {
  var fd = finDeepState();
  fd.enabled.audit = on !== false;
  if (fd.enabled.audit) { finAuditRotationPlan(); finDeepTick(_finbDay()); }
  return { ok: true, enabled: fd.enabled.audit };
}
function _fdAuditors() {
  var list = _fdEmployees().filter(function (e) { return e && e.dept === 'aud' && e.status !== '离职'; });
  if (list.length) return list.map(function (e) { return { id: e.id, name: e.name, pos: e.pos || '' }; });
  var d = _fdDepts().filter(function (x) { return x.id === 'aud'; })[0];
  return d ? [{ id: 'aud-lead', name: _fdDeptOwner(d), pos: '审计总监' }] : [];
}
function _fdAuditTargets() {
  var out = _fdDepts().filter(function (d) { return d.id !== 'aud'; }).map(function (d) { return { kind: 'dept', id: d.id, name: d.name, owner: _fdDeptOwner(d) }; });
  _fdStores().forEach(function (s) { out.push({ kind: 'store', id: s.id, name: s.name, owner: _fdStoreOwner(s) }); });
  return out;
}
/* 排往后几个月的轮换表：每位审计每月查一家，挑自己最久没查过的，
 * 半年内查过的尽量避开，免得熟人查熟人。 */
function finAuditRotationPlan() {
  var fd = finDeepState();
  var auditors = _fdAuditors(), targets = _fdAuditTargets();
  if (!auditors.length || !targets.length) return { ok: false, reason: '审计风控中心还没有人，排不了轮换表' };
  var curYm = _valYmOf(_finbDay());
  var have = {};
  fd.audit.schedule.forEach(function (a) { have[a.ym + '|' + a.auditorId] = true; });
  var lastSeen = {}; /* auditorId|targetKey -> 最近排到的月份序号 */
  function ymIdx(ym) { var p = ym.split('-'); return (+p[0]) * 12 + (+p[1]); }
  fd.audit.schedule.forEach(function (a) { lastSeen[a.auditorId + '|' + a.kind + ':' + a.targetId] = Math.max(lastSeen[a.auditorId + '|' + a.kind + ':' + a.targetId] || -9999, ymIdx(a.ym)); });
  var added = [];
  for (var m = 0; m < FINDEEP_PARAMS.auditMonthsAhead; m++) {
    var ym = _finbYmAdd(curYm, m), taken = {};
    fd.audit.schedule.forEach(function (a) { if (a.ym === ym) taken[a.kind + ':' + a.targetId] = true; });
    auditors.forEach(function (au) {
      if (have[ym + '|' + au.id]) return;
      var best = null, bestScore = null;
      targets.forEach(function (t, ti) {
        if (taken[t.kind + ':' + t.id]) return;
        var last = lastSeen[au.id + '|' + t.kind + ':' + t.id];
        var gap = last == null ? 999 : ymIdx(ym) - last;
        var score = gap * 1000 - ti;
        if (bestScore == null || score > bestScore) { bestScore = score; best = t; }
      });
      if (!best) return;
      fd.audit.seq++;
      var entry = { id: 'audit-' + fd.audit.seq, ym: ym, auditorId: au.id, auditor: au.name, kind: best.kind, targetId: best.id, targetName: best.name, owner: best.owner, status: '待查', findingId: null };
      fd.audit.schedule.push(entry); added.push(entry);
      taken[best.kind + ':' + best.id] = true;
      lastSeen[au.id + '|' + best.kind + ':' + best.id] = ymIdx(ym);
    });
  }
  fd.audit.schedule.sort(function (a, b) { return a.ym < b.ym ? -1 : a.ym > b.ym ? 1 : 0; });
  return { ok: true, added: added, schedule: fd.audit.schedule };
}
/* 查一家时看什么：部门看预算消耗与效率、钱路有没有同一个人包办；
 * 门店看健康分。查出毛病立整改，没毛病就记一笔账目清楚。 */
function _fdAuditInspect(entry) {
  var issues = [];
  if (entry.kind === 'dept') {
    var d = _fdDepts().filter(function (x) { return x.id === entry.targetId; })[0];
    if (d) {
      if ((+d.used || 0) >= 90) issues.push({ severity: '重', text: d.name + '本月预算已消耗 ' + d.used + '%，钱花得太快，要把大额开支逐笔对一遍' });
      else if ((+d.used || 0) >= 80) issues.push({ severity: '中', text: d.name + '本月预算已消耗 ' + d.used + '%，后半月的大额开支要提前报备' });
      var eff = (+d.eff || 0);
      try { if (typeof deptEffLive === 'function') eff = deptEffLive(d); } catch (e) {}
      if (eff && eff < 85) issues.push({ severity: '中', text: d.name + '效率只有 ' + Math.round(eff) + ' 分，活压着没人推，要排个清理日子' });
    }
    try {
      if (typeof ictrlSeparationView === 'function') {
        ictrlSeparationView().forEach(function (p) {
          if (p && !p.separated && p.dept === entry.targetName) issues.push({ severity: '中', text: entry.targetName + '里「' + p.a + '」和「' + p.b + '」还是同一个人包办，' + p.why });
        });
      }
    } catch (e) {}
  } else {
    var s = _fdStores().filter(function (x) { return String(x.id) === String(entry.targetId); })[0];
    if (s && typeof s.health === 'number') {
      if (s.health < 75) issues.push({ severity: '重', text: s.name + '健康分只有 ' + s.health + ' 分，现金、库存、排班都要逐项翻一遍' });
      else if (s.health < 85) issues.push({ severity: '轻', text: s.name + '健康分 ' + s.health + ' 分，日结对账和库存盘点要再紧一紧' });
    }
  }
  return issues;
}
function finAuditRun(ym) {
  var fd = _fdRaw();
  if (!fd || !fd.enabled || !fd.enabled.audit) return { ok: false, reason: '还没有开启审计轮换' };
  fd = finDeepState();
  finAuditRotationPlan();
  ym = ym || _valYmOf(_finbDay());
  var due = fd.audit.schedule.filter(function (a) { return a.ym === ym && a.status === '待查'; });
  if (!due.length) return { ok: true, ym: ym, ran: [], findings: [], reason: '这个月排的都查完了' };
  var cost = due.length * FINDEEP_PARAMS.auditRunCost;
  if (cost > _finbCash()) return { ok: false, deferred: true, ym: ym, cost: cost, reason: '公司现金不够审计出差，先记着，现金宽裕了再查' };
  var ok = false;
  try { ok = GAME.mut.money.spend(cost, _valYmLabel(ym) + '审计轮换出差'); } catch (e) { ok = false; }
  if (!ok) return { ok: false, deferred: true, ym: ym, cost: cost, reason: '公司现金不够审计出差，先记着，现金宽裕了再查' };
  fd.totals.auditCostPaid += cost;
  var findings = [];
  due.forEach(function (entry) {
    entry.status = '已查'; entry.ranDay = _finbDay();
    var issues = _fdAuditInspect(entry);
    if (!issues.length) {
      fd.audit.seq++;
      var clean = { id: 'finding-' + fd.audit.seq, ym: ym, auditor: entry.auditor, targetName: entry.targetName, owner: entry.owner, severity: '无', text: entry.auditor + '查了' + entry.targetName + '，账目清楚，没查出毛病', status: '无需整改', cost: 0, dueDay: null };
      fd.audit.findings.push(clean); entry.findingId = clean.id; findings.push(clean);
    } else {
      issues.forEach(function (iss) {
        fd.audit.seq++;
        var f = { id: 'finding-' + fd.audit.seq, ym: ym, auditor: entry.auditor, targetName: entry.targetName, owner: entry.owner, severity: iss.severity, text: iss.text, status: '待整改', cost: FINDEEP_PARAMS.auditRectifyCost[iss.severity] || 8000, dueDay: _finbDay() + FINDEEP_PARAMS.auditRectifyDays, overduePenalized: false };
        fd.audit.findings.push(f); entry.findingId = f.id; findings.push(f);
      });
    }
  });
  if (fd.audit.findings.length > FINDEEP_PARAMS.recordCap) fd.audit.findings.splice(0, fd.audit.findings.length - FINDEEP_PARAMS.recordCap);
  var bad = findings.filter(function (f) { return f.status === '待整改'; });
  _fdFeed(_valYmLabel(ym) + '审计轮换查完了 ' + due.length + ' 家' + (bad.length ? '，查出 ' + bad.length + ' 处毛病，已立整改' : '，账目都清楚'));
  return { ok: true, ym: ym, ran: due, findings: findings, cost: cost };
}
function finAuditRectify(findingId) {
  var fd = finDeepState();
  var f = null;
  fd.audit.findings.forEach(function (x) { if (x.id === findingId) f = x; });
  if (!f) return { ok: false, reason: '没有这一条整改' };
  if (f.status !== '待整改' && f.status !== '已逾期') return { ok: false, reason: '这一条已经整改完了' };
  if (f.cost > _finbCash()) return { ok: false, reason: '公司现金不够整改的钱' };
  var ok = false;
  try { ok = GAME.mut.money.spend(f.cost, f.targetName + '审计整改'); } catch (e) { ok = false; }
  if (!ok) return { ok: false, reason: '公司现金不够整改的钱' };
  fd.totals.rectifyPaid += f.cost;
  f.status = '已整改'; f.rectifiedDay = _finbDay();
  /* 整改见效：部门效率或门店健康分回一点 */
  var d = _fdDepts().filter(function (x) { return x.name === f.targetName; })[0];
  if (d && typeof d.eff === 'number') d.eff = Math.min(98, d.eff + 1);
  var s = _fdStores().filter(function (x) { return x.name === f.targetName; })[0];
  if (s && typeof s.health === 'number') s.health = Math.min(100, s.health + 1);
  _fdFeed(f.targetName + '的审计整改做完了，花了 ' + _valMoneyC(f.cost * 100));
  return { ok: true, finding: f, cost: f.cost };
}
/* 审计独立性：半年内同一个人重复查同一家扣分，整改逾期扣分，
 * 钱路还同一个人包办的也扣分。分越高，审计越不看熟人面子。 */
function finAuditIndependence() {
  var fd = _fdRaw();
  var schedule = (fd && fd.audit && fd.audit.schedule) || [];
  var findings = (fd && fd.audit && fd.audit.findings) || [];
  function ymIdx(ym) { var p = String(ym).split('-'); return (+p[0]) * 12 + (+p[1]); }
  var repeats = 0, seen = {};
  schedule.slice().sort(function (a, b) { return ymIdx(a.ym) - ymIdx(b.ym); }).forEach(function (a) {
    var k = a.auditorId + '|' + a.kind + ':' + a.targetId;
    if (seen[k] != null && ymIdx(a.ym) - seen[k] < FINDEEP_PARAMS.auditNoRepeatMonths) repeats++;
    seen[k] = ymIdx(a.ym);
  });
  var overdue = findings.filter(function (f) { return f.status === '已逾期'; }).length;
  var unseparated = 0;
  try { if (typeof ictrlFraudExposure === 'function') unseparated = ictrlFraudExposure().unseparated || 0; } catch (e) {}
  var score = _valClamp(100 - repeats * 10 - overdue * 5 - unseparated * 2, 0, 100);
  return { score: score, repeats: repeats, overdue: overdue, unseparated: unseparated,
    verdict: score >= 90 ? '审计不看熟人面子，查谁都一样' : score >= 75 ? '大体独立，个别地方还要避嫌' : '熟人查熟人的苗头不小，要盯紧轮换' };
}
function _fdAuditOverdueCheck(day) {
  var fd = finDeepState(), hit = [];
  fd.audit.findings.forEach(function (f) {
    if (f.status === '待整改' && f.dueDay != null && day > f.dueDay) {
      f.status = '已逾期';
      if (!f.overduePenalized) { f.overduePenalized = true; f.perf = _fdPerfDelta(f.owner, -1); }
      hit.push(f);
      _fdFeed(f.targetName + '的审计整改逾期了，负责人绩效扣 1 分');
    }
  });
  return hit;
}

/* ---------- 日推进与读数入口 ---------- */
function finDeepTick(day) {
  var fd = _fdRaw();
  if (!fd) return false; /* 没开启过：零动作、零种子 */
  day = (typeof day === 'number') ? day : _finbDay();
  fd = finDeepState();
  var changed = day > fd._lastTickDay;
  fd._lastTickDay = Math.max(fd._lastTickDay, day);
  try { finAssessSettleDue(); } catch (e) {}
  /* 当月实际数先结转落账，再结过完的月份——跳天时当月那份不丢。 */
  if (fd.enabled.cost) {
    if (!fd.cost.enabledYm) fd.cost.enabledYm = _valYmOf(day);
    try { _fdCostCaptureMonth(_valYmOf(day)); } catch (e) {}
  }
  try { finCostSettleDue(); } catch (e) {}
  if (fd.enabled.audit) {
    try { finAuditRotationPlan(); } catch (e) {}
    try { finAuditRun(_valYmOf(day)); } catch (e) {}
    try { _fdAuditOverdueCheck(day); } catch (e) {}
  }
  return changed;
}
function finDeepOverview() {
  var fd = _fdRaw();
  if (!fd) return { enabled: { assess: false, cost: false, audit: false }, started: false };
  finDeepTick(_finbDay()); /* 读数前先懒结算，重复读不重复发奖 */
  fd = finDeepState();
  return {
    started: true, enabled: fd.enabled, totals: fd.totals,
    assessRecords: fd.assess.records.slice(-6).reverse(),
    costReport: finCostCenterReport(),
    costReports: fd.cost.reports.slice(-3).reverse(),
    costMonthly: finCostMonthlyLedger().slice(0, 12),
    auditSchedule: fd.audit.schedule.filter(function (a) { return a.ym >= _valYmOf(_finbDay()); }).slice(0, 21),
    auditFindings: fd.audit.findings.slice(-8).reverse(),
    independence: finAuditIndependence(),
  };
}

/* ---------- 界面：接在预算与资金池下方 ---------- */
var _fdCostViewYm = null; /* 回看哪个月的落账，只记在页面上、不进存档 */
function finDeepHTML() {
  var fd = _fdRaw();
  if (fd) { try { finDeepTick(_finbDay()); } catch (e) {} fd = _fdRaw(); } /* 打开页面先懒结算，重复打开不重复发奖 */
  var h = '<div class="miniCard glass" style="margin-top:12px"><h4>考核兑现与成本责任</h4>';
  if (!fd || !fd.enabled || !fd.enabled.assess) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">预算下达了，还没跟奖惩挂钩。开启后，每月按营收完成和花钱守不守规矩给各部门、门店发奖金；没完成预算不发奖，负责人绩效还要扣分。奖金从公司现金里真发，逐人留档。</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="actBtn" style="min-height:44px" data-fd-assess-on="1">开启预算考核兑现</button></div>';
  } else {
    var ov = finDeepOverview();
    h += '<div class="kvR"><span>预算考核兑现已开启，累计发奖</span><b>' + _valMoneyC(ov.totals.assessPaid * 100) + '</b></div>';
    if (ov.assessRecords.length) h += ov.assessRecords.map(function (r) {
      return '<div class="kvR"><span>' + _valEsc(r.label) + ' · 营收完成 ' + _valPctBp(r.revBp) + '<br><small style="color:var(--mut)">' + _valEsc(r.verdict) + '</small></span><b>' + (r.paidYuan > 0 ? _valMoneyC(r.paidYuan * 100) : '不发奖') + '</b></div>';
    }).join('');
    else h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:6px">还没有结过一个月的考核，第一个预算月过完就结。</div>';
  }
  h += '<h4 style="margin-top:14px">各家花钱的责任</h4>';
  if (!fd || !fd.enabled || !fd.enabled.cost) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">把每个部门、每家门店都当成一家小店管花钱：部门算人工、办公、差旅、招待，门店算食材、人工、水电燃气，房租和税费不算在他们头上。省下钱的发奖励，超支的扣负责人绩效，下个月能花的钱还要先扣一截。</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="actBtn" style="min-height:44px" data-fd-cost-on="1">开启成本责任</button></div>';
  } else {
    var viewYm = (_fdCostViewYm && _fdCostLedgerEntry(_fdCostViewYm)) ? _fdCostViewYm : null;
    var rep = finCostCenterReport(viewYm || undefined);
    var monthly = finCostMonthlyLedger();
    if (monthly.length) {
      h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
        '<button class="actBtn" style="min-height:44px" data-fd-cost-ym="">本月</button>' +
        monthly.map(function (e) {
          return '<button class="actBtn" style="min-height:44px" data-fd-cost-ym="' + _valEsc(e.ym) + '">' +
            _valEsc(e.label) + (e.finalized ? ' · 已落账' : ' · 结转中') + '</button>';
        }).join('') + '</div>';
    }
    h += '<div class="kvR"><span>' + _valEsc(rep.label) + (rep.fromLedger ? '的账已经落定，回看就是当时那一份' : '的账逐日结转，月底落定') +
      ' · 超支 ' + rep.overCount + ' 家 · 快花超了 ' + rep.warnCount + ' 家</span><b>累计节约奖励 ' + _valMoneyC(finDeepState().totals.costRewardPaid * 100) + '</b></div>' +
      '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>谁家</th><th>负责人</th><th>算在头上的开支</th><th>本月能花</th><th>已花</th><th>花掉几成</th><th>眼下</th></tr></thead><tbody>' +
      rep.rows.map(function (r) {
        return '<tr><td>' + _valEsc(r.name) + '</td><td>' + _valEsc(r.owner) + '</td><td>' + _valEsc(r.scope) + '</td><td>' + _valMoneyC(r.effectiveTargetC) + (r.frozenC ? '<br><small style="color:#FF9D9D">已先扣 ' + _valMoneyC(r.frozenC) + '</small>' : '') + '</td><td>' + (r.actualC != null ? _valMoneyC(r.actualC) : '—') + '</td><td>' + (r.ratioBp != null ? _valPctBp(r.ratioBp) : '—') + '</td><td style="color:' + (r.status === '超支' ? '#FF9D9D' : r.status === '快花超了' ? '#FFD98A' : '#7BC98F') + '">' + r.status + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  h += '<h4 style="margin-top:14px">审计轮换</h4>';
  if (!fd || !fd.enabled || !fd.enabled.audit) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">审计的人轮着查各部门和门店，半年内不重复查同一家，免得熟人查熟人手软。查出毛病就立整改，整改要花钱、要在日子内做完，逾期扣负责人绩效。</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="actBtn" style="min-height:44px" data-fd-audit-on="1">开启审计轮换</button></div>';
  } else {
    var ov2 = finDeepOverview();
    h += '<div class="kvR"><span>审计独立性 ' + ov2.independence.score + ' 分 · ' + _valEsc(ov2.independence.verdict) + '</span><b>累计出差与整改 ' + _valMoneyC((ov2.totals.auditCostPaid + ov2.totals.rectifyPaid) * 100) + '</b></div>' +
      ov2.auditSchedule.slice(0, 14).map(function (a) {
        return '<div class="kvR"><span>' + _valYmLabel(a.ym) + ' · ' + _valEsc(a.auditor) + ' 查 ' + _valEsc(a.targetName) + '</span><b>' + a.status + '</b></div>';
      }).join('');
    var open = ov2.auditFindings.filter(function (f) { return f.status === '待整改' || f.status === '已逾期'; });
    if (open.length) h += open.map(function (f) {
      return '<div class="kvR"><span>' + _valEsc(f.text) + '<br><small style="color:var(--mut)">' + f.status + ' · 整改要花 ' + _valMoneyC(f.cost * 100) + ' · ' + _valDateTxt(f.dueDay) + ' 前做完</small></span>' +
        '<button class="actBtn blue" style="min-height:44px" data-fd-rectify="' + f.id + '">花钱整改</button></div>';
    }).join('');
    else h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:6px">眼下没有待整改的毛病。</div>';
  }
  h += '<div id="fdMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}
function _finDeepBind(root, rerender) {
  try {
    var msg = function (t, ok) { var m = root.querySelector('#fdMsg'); if (m) { m.textContent = t; m.style.color = ok ? '#7BC98F' : '#F5C86B'; } };
    root.querySelectorAll('[data-fd-assess-on]').forEach(function (btn) { btn.addEventListener('click', function () { finAssessEnable(true); rerender(); msg('预算考核兑现已开启，往后每月结一次账。', true); }); });
    root.querySelectorAll('[data-fd-cost-on]').forEach(function (btn) { btn.addEventListener('click', function () { finCostEnable(true); rerender(); msg('成本责任已开启，各家花钱都有人担着。', true); }); });
    root.querySelectorAll('[data-fd-audit-on]').forEach(function (btn) { btn.addEventListener('click', function () { finAuditEnable(true); rerender(); msg('审计轮换已开启，轮换表排好了。', true); }); });
    root.querySelectorAll('[data-fd-rectify]').forEach(function (btn) { btn.addEventListener('click', function () { var r = finAuditRectify(btn.dataset.fdRectify); rerender(); msg(r.ok ? '整改做完了。' : r.reason, r.ok); }); });
    root.querySelectorAll('[data-fd-cost-ym]').forEach(function (btn) { btn.addEventListener('click', function () { _fdCostViewYm = btn.dataset.fdCostYm || null; rerender(); }); });
  } catch (e) {}
}
/* 注册：读数/写操作入口 + 日推进（幂等；集成也可另挂 finDeepTick） */
(function finDeepInstall() {
  try {
    if (typeof GAME !== 'undefined' && GAME) {
      if (GAME.sel && !GAME.sel.finDeepOverview) {
        GAME.sel.finDeepOverview = finDeepOverview;
        GAME.sel.finCostCenterReport = finCostCenterReport;
        GAME.sel.finCostMonthlyLedger = finCostMonthlyLedger;
        GAME.sel.finAuditIndependence = finAuditIndependence;
      }
      if (GAME.mut && !GAME.mut.finDeep) {
        GAME.mut.finDeep = { assessEnable: finAssessEnable, assessSettleDue: finAssessSettleDue, costEnable: finCostEnable, costSettle: finCostCenterSettle, costMonthlyLedger: finCostMonthlyLedger, auditEnable: finAuditEnable, auditRun: finAuditRun, auditRectify: finAuditRectify, tick: finDeepTick };
      }
      if (typeof GAME.on === 'function' && !GAME._finDeepSubscribed) {
        GAME._finDeepSubscribed = true;
        GAME.on('time', function (p) { try { finDeepTick(p && typeof p.day === 'number' ? p.day : _finbDay()); } catch (e) {} });
      }
    }
  } catch (e) {}
})();
