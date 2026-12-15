/* ================= 上市后引擎（sandbox/capital/listed.js）v2.92 =================
 * 承接 capital.js 的 IPO 筹备（只到「定价完成」）：本文件负责发行申购缴款、
 * 挂牌上市、上市后行情（日线/K线/分时）、前十大股东、公告披露、大宗交易与
 * 主力资金、IR/合规日程、创始人私人银行与股权质押。
 *
 * 口径（与 capital.js 对齐，读源码确认）：
 * - st = GAME.state.capital（capState()）；筹备进程 st.ipo，定价结果
 *   st.ipo.pricing = {priceC,newShares,raiseEstC,underwriteFeeEstC,netRaiseEstC}，
 *   承销费约 6% 已含在净额扣除内（CAP_IPO_PARAMS.underwritePct）。
 * - 发行前股本 = 注册资本 / 每股面值 ¥1（capIpoPricing 同口径：
 *   shares = regCapitalC/100）；新股占发行后总股本 25%
 *   （CAP_IPO_PARAMS.newSharePct），新股即上市初期全部流通股。
 * - 资本域内部一律整数分（字段带 C 后缀）；公司现金只走
 *   GAME.mut.money.earn/spend（元，内部取整到元），创始人个人钱只进
 *   st.accounts.founder.bankC，两套账户严格隔离。
 * - 股价只读派生进创始人身家（持股市值），不另记账；业绩/披露冲击进价格。
 * - 缺真实账目支撑的指标（每股净资产、资产负债率等）一律标「暂缺」，不编数。
 * 拼接：集成组把本文件拼在 capital.js 之后；日推进由 capListedTick 挂
 * GAME.on('time') 自行补齐（与 capital.js 同款），也可由 capDailyDay 调用。
 */
var CAP_LISTED_PARAMS = {
  boardName: 'A股主板',
  faceValueC: 100,            // 每股面值 ¥1
  limitPct: 0.10,             // 主板日涨跌幅 ±10%
  firstDayUpPct: 0.44,        // 上市首日涨幅上限 +44%
  firstDayDownPct: -0.36,     // 上市首日跌幅下限 -36%（盘中临停简化为全日封顶，界面明说）
  anchorPE: 28,               // 基本面锚：近12月净利润 × 合理PE（餐饮同行带上沿，含成长溢价）/ 发行后总股本
  anchorPull: 0.045,          // 向锚回归强度（同 capital.js 日线口径）
  vol: 0.021,                 // 日波动基数（餐饮同行量级）
  barsCap: 750,               // 日线环形上限（约三年交易日）
  disclosuresCap: 300,
  shocksCap: 200,
  abnormal3dPct: 0.20,        // 连续3个交易日累计偏离 ±20% 属异常波动，可停牌核查
  abnormalHaltDays: 1,
  abnormalCooldownDays: 10,
  founderLockDays: 1095,      // 控股股东/实际控制人限售 36 个月（按自然日近似）
  platformLockDays: 365,      // 员工持股平台限售 12 个月
  investorLockDays: 365,      // 上市前机构投资人限售 12 个月
  pledgeRate: 0.50,           // 股权质押融资质押率（市值五折放款，上限规则 60%）
  pledgeMaxOfHoldingPct: 50,  // 创始人累计质押不超过其持股的 50%（超半数须特别披露，引擎直接拦）
  pledgeWarnLine: 1.60,       // 预警线：质押市值/融资本金 160%
  pledgeLiquidLine: 1.30,     // 平仓线：130%
  creditLinePct: 40,          // 私人银行授信额度按持股市值 40% 核定（扣已质押融资）
  reduceAuction90dPct: 1,     // 集中竞价减持：任意连续90日不超过总股本 1%
  reduceBlock90dPct: 2,       // 大宗交易减持：任意连续90日不超过总股本 2%
  reducePreDiscloseTradingDays: 15, // 减持计划提前 15 个交易日预披露
  blockTradeBandPct: 30,      // 大宗交易成交价在前收盘 ±30% 内
  reducePlanValidDays: 180,   // 减持计划实施期（自可卖日起 6 个月，期内不发新计划）
  reduceExecAnnualPct: 25,    // 董监高任职期间每年转让不超过其持股总数的 25%
  blockBuyerLockDays: 180,    // 大宗交易受让方 6 个月内不得转让
  reduceCostBasisC: 100,      // 每股面值 ¥1：仅作创始出资起始批次的核定价（注册资本口径），不再一律当全部持股成本
  costLotsCap: 60,            // 持股成本批次保留上限（超出合并最早批次，总股数与总成本不变）
  reduceIncomeTaxRate: 0.20,  // 限售股转让所得个税 20%（财产转让所得）
  creditLprBasePct: 3.00,     // 一年期 LPR 基准（随市场状态浮动，见利率演算）
  creditSpreadPct: { A: 0.80, B: 1.50, C: 2.50, D: 4.00 }, // 信用等级加点（百分点）
  creditOverduePenaltyMult: 1.5, // 逾期罚息在原利率基础上上浮 50%
  creditMarginCureTradingDays: 5, // 追加担保催告补足期限（交易日，界面明说截止年月日）
  creditMarginHistCap: 40,    // 追加担保处置记录保留上限
  creditLoansCap: 40,         // 未还清提款笔数上限（已还清的先清，绝不挤掉未还清债务）
  reductionsCap: 2000,        // 减持记录保留上限：须远超90日/年内可成交笔数，额度账不能被上限吞掉
  bonusMaxPer10: 10,         // 每10股转增+送股合计上限（10转10封顶，董事会方案口径）
  bonusLeadTradingDays: 10,  // 预案披露后经股东大会审议，约10个交易日后到除权日
  bonusHistCap: 40,
  buybackPriceCapMult: 1.5,   // 回购价格上限不高于董事会决议前30个交易日均价的150%
  buybackAvgDays: 30,         // 决议前交易均价取前30个交易日（成交总额/成交总量）
  buybackDailyVolPct: 25,     // 集中竞价每日回购量不超过当日成交量的25%
  buybackMaxTermMonths: 12,   // 回购期限自董事会审议通过起不超过12个月
  buybackHistCap: 40,
  buybackExecCap: 400,        // 单个方案逐笔回购记录上限（12个月交易日量级）
  placementAvgDays: 20,       // 定增定价基准日前20个交易日均价
  placementFloorPct: 80,      // 发行价不低于定价基准日前20个交易日均价的80%
  placementMaxPricePct: 120, // 发行价不高于定价基准日前20个交易日均价的120%（机构认购溢价上限，再高没人认）
  placementMaxSharesPct: 30,  // 发行股数不超过发行前总股本的30%
  placementFeePct: 2,         // 承销保荐费约募资总额2%（净额中扣除）
  placementLeadTradingDays: 10, // 预案披露后经股东大会审议，约10个交易日后可发行缴款
  placementValidDays: 360,    // 批文有效期约12个月，逾期未发行方案作废
  placementInstLockDays: 180, // 机构/战略投资者认购限售6个月（按自然日近似）
  placementFounderLockDays: 540, // 创始人/控股股东认购限售18个月
  placementHistCap: 40,
  placementLockCap: 80,
  cbFeePct: 1.5,              // 可转债承销保荐费约募资总额1.5%（净额中扣除）
  cbLeadTradingDays: 10,      // 预案披露后经股东大会审议，约10个交易日后可发行
  cbValidDays: 360,           // 批文有效期约12个月，逾期未发行方案作废
  cbConvertFromDays: 180,     // 发行结束满6个月后进入转股期（按自然日近似）
  cbMaxMktCapPct: 30,         // 未转股余额上限：发行前总市值的30%（董事会预案规模上限）
  cbMinYuan: 1000000,         // 单次发行下限 ¥100万，按 ¥1万整数倍发行
  cbRedeemWindowDays: 30,     // 强赎：连续30个交易日中至少15日收盘价≥转股价130%
  cbRedeemCountDays: 15,
  cbRedeemPct: 130,
  cbPutWindowDays: 30,        // 回售：最后两个计息年度连续30个交易日收盘价<转股价70%
  cbPutPct: 70,
  cbRedeemNoticeTradingDays: 15, // 强赎公告后约15个交易日为赎回登记日
  cbRevisePct: 85,            // 下修：连续30个交易日中至少15日收盘价<转股价85%可提议下修
  cbReviseCountDays: 15,
  cbReviseCooldownDays: 180,  // 两次下修至少间隔6个月
  cbAutoConvertPct: 3,        // 强赎临近时持有人每月自发转股约未转股面值的3%
  cbPureBondYieldPct: 3.5,    // 纯债价值折现收益率（同评级普通公司债量级）
  cbHistCap: 40,
};
/* 发行时机构配售名册（虚构机构名，确定性分配；权重为占新股比例，余下为公众股东） */
var CAP_LISTED_INSTITUTIONS = [
  { name: '华南成长精选基金', w: 0.11 }, { name: '江海价值投资基金', w: 0.09 },
  { name: '明州消费主题基金', w: 0.08 }, { name: '岭南养老保险组合', w: 0.07 },
  { name: '珠江社保基金组合', w: 0.06 }, { name: '天河量化对冲基金', w: 0.05 },
  { name: '白云红利低波基金', w: 0.05 }, { name: '南粤产业升级基金', w: 0.04 },
];
var CAP_LISTED_SHOCK = { // 公告对次一交易日股价的冲击（因果通道，幅度封顶 ±9%）
  '分红': 0.015, '回购': 0.025, '质押': -0.010, '解押': 0.005, '减持': -0.030, '增持': 0.025, '送转': 0.010,
  '定增': -0.015, '解禁': -0.005, '可转债': -0.010,
  '业绩预增': 0.050, '业绩预减': -0.050, '重大合同': 0.030, '处罚': -0.060,
  '定期报告': 0, '上市公告': 0, '停牌': 0, '复牌': 0.005, '股东大会': 0, '其他': 0,
};
var CAP_LISTED_EQUITY_KEYS = [
  ['founderPct', '创始人'], ['familyPct', '家族持股'], ['platformPct', '员工持股平台'],
  ['investorPct', '早期投资人'], ['employeePct', '员工行权持股'], ['esop2Pct', '二期员工持股'],
  ['bondholderPct', '可转债转股股东'], ['treasuryPct', '库存股'], ['optionPoolPct', '期权预留'],
  ['placementPct', '定向增发认购股东'],
];

/* ================= 小工具（守卫式读外部口径，缺席不崩） ================= */
function _capListedNum(v, dflt) {
  /* 存档清洗只认真数字：字符串/布尔/对象冒充金额股数一律不认
   * （与办理入口、追加担保账同一口径；正常存档写的都是数字） */
  if (typeof v !== 'number' || !isFinite(v))
    return dflt === undefined ? 0 : dflt;
  return v;
}
/* 办理入口的数值输入只认真数字：布尔/对象/字符串冒充股数金额一律按非法处理 */
function _capListedInputNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : NaN; }
/* 存档清洗用的严格整数：字符串/布尔/对象冒充数字一律不认（追加担保账） */
function _capListedStrictInt(v) {
  return (typeof v === 'number' && isFinite(v)) ? Math.round(v) : null;
}
function _capListedInt(v, dflt) { return Math.round(_capListedNum(v, dflt)); }
function _capListedDateLabel(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = capDate(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
}
function _capListedIsListed(st) {
  return !!(st && st.listed && st.listed.listed && st.listed.code && st.listed.sharesTotal > 0);
}
function _capListedFin() { // 近12月营收/净利润（capIpoFinancials 唯一口径）
  try { return capIpoFinancials(); } catch (e) { return { months: 0, rev12C: 0, net12C: 0, net6C: 0 }; }
}
function _capListedRng(tag) { return _capRng(capSeed() + _capHash('listed|' + tag)); }
function _capListedAdjIssueC(L) { // 复权后的发行价（送转前与原价一致）
  if (!(L && L.issuePriceC > 0)) return 0;
  return Math.max(1, Math.round(L.issuePriceC
    / _capClamp(_capListedNum(L.priceAdjFactor, 1), 1, 1000)));
}

/* ================= 创始人持股成本批次账（v2.95） =================
 * 批次 = {day, source, shares, costC}：取得日期、来源、剩余股数、剩余
 * 成本合计（分）。每股成本 = costC/shares 派生，不另存，避免送转摊薄
 * 后两处对不上。减持按先进先出核销：先卖最早取得的股份——与限售股
 * 解禁顺序一致、每批成本可逐笔核对；加权平均会把不同来源的成本
 * 搅成一锅，批次明细就失去意义，故不用。
 * 起始批次只用可核对的账：后续增资逐笔读个人账户「注资」流水
 * （金额、日期都在账上，增资按注册资本口径增发、每股 ¥1）；其余
 * 持股为创始出资，按注册资本与持股比例核定（每股面值 ¥1），界面
 * 明说这一口径，绝不编造不存在的出资记录。受让等其他来源的批次
 * 若已记在账上（存档里有），清洗后照常参与核销。
 * 对账：批次股数合计恒等于当前创始人持股。注资新股由流水新增
 * 批次；其他股权变动（期权池摊薄等）造成的差额从最新批次核销或
 * 以「持股变动核定」批次补齐（按当时平均成本），小额取整差并入
 * 最新批次。质押不消耗批次，分红不改成本；送转股除权时每批股数
 * 同比例增加、总成本不变，每股成本同比例摊薄（见送转股一节）。
 * 未上市不建账：开局与筹备期零变化，挂牌时才建立。 */
function _capListedCostLidNum(x) {
  var m = /^L(\d+)$/.exec(String((x && x.lid) || ''));
  return m ? +m[1] : 0;
}
function _capListedCostInjections(st) { // 个人账户注资流水：真金白银的增资记录
  return (Array.isArray(st.ledger) ? st.ledger : []).filter(function (x) {
    return x && x.acct === 'founderBank' && x.kind === '注资'
      && _capListedInt(x.deltaC, 0) < 0 && _capListedInt(x.day, 0) > 0;
  }).map(function (x) {
    var paidC = -_capListedInt(x.deltaC, 0);
    return { lid: _capListedCostLidNum(x), day: _capListedInt(x.day, 0),
      shares: Math.round(paidC / CAP_LISTED_PARAMS.faceValueC), costC: paidC };
  }).filter(function (x) { return x.shares > 0; })
    .sort(function (a, b) { return a.day - b.day || a.lid - b.lid; });
}
function _capListedCostMergeCap(lots) { // 超上限合并最早两批，总股数/总成本不变
  while (lots.length > CAP_LISTED_PARAMS.costLotsCap) {
    var a = lots[0], b = lots[1];
    lots.splice(0, 2, { day: a.day, source: '早期出资合计',
      shares: a.shares + b.shares, costC: a.costC + b.costC });
  }
  return lots;
}
function _capListedCostClean(st, L) {
  var today = (typeof capDay === 'function') ? capDay() : 0;
  if (!Array.isArray(L.costLots)) return null;
  var lots = L.costLots.filter(function (x) {
    return x && typeof x === 'object' && !Array.isArray(x);
  }).map(function (x) {
    var shares = Math.max(0, _capListedInt(x.shares, 0));
    if (L.sharesTotal > 0) shares = Math.min(shares, L.sharesTotal);
    var day = _capListedInt(x.day, 0);
    if (!(day > 0) || (today > 0 && day > today)) day = L.listDay || today || 1;
    return { day: day, source: String(x.source || '持股核定').slice(0, 24),
      shares: shares,
      costC: _capClamp(_capListedInt(x.costC, 0), 0, shares * 100000) }; // 每股成本封顶 ¥1000，防坏数据把税算没
  }).filter(function (x) { return x.shares > 0; })
    .sort(function (a, b) { return a.day - b.day; });
  L.costLots = _capListedCostMergeCap(lots);
  L.costInjectLid = Math.max(0, _capListedInt(L.costInjectLid, 0));
  return L.costLots;
}
function _capListedCostTotals(lots) {
  var shares = 0, costC = 0;
  (lots || []).forEach(function (x) { shares += x.shares; costC += x.costC; });
  return { shares: shares, costC: costC };
}
/* 先进先出核销测算（纯读数，不动批次）：预览与成交共用这一处 */
function _capListedCostFifoQuote(lots, shares) {
  var need = Math.max(0, Math.floor(_capListedNum(shares, 0)));
  var detail = [], costC = 0, taken = 0;
  for (var i = 0; i < (lots || []).length && need > 0; i++) {
    var lot = lots[i], take = Math.min(lot.shares, need);
    var c = take >= lot.shares ? lot.costC : Math.round(lot.costC * take / lot.shares);
    detail.push({ day: lot.day, source: lot.source, shares: take, costC: c,
      perShareC: take > 0 ? Math.round(c / take * 100) / 100 : 0 });
    costC += c; taken += take; need -= take;
  }
  var tot = _capListedCostTotals(lots);
  if (need > 0) { // 超出持股的部分按平均成本估（预览提示用，成交会被额度拦下）
    var avg = tot.shares > 0 ? tot.costC / tot.shares : CAP_LISTED_PARAMS.faceValueC;
    costC += Math.round(need * avg); taken += need;
  }
  return { shares: taken, costC: costC, detail: detail,
    avgCostC: taken > 0 ? Math.round(costC / taken * 100) / 100 : 0,
    remainingShares: Math.max(0, tot.shares - Math.min(taken, tot.shares)),
    remainingCostC: Math.max(0, tot.costC - Math.min(costC, tot.costC)) };
}
function _capListedCostConsume(L, shares) { // 成交成功才真核销（先进先出）
  var need = Math.max(0, Math.floor(_capListedNum(shares, 0)));
  var lots = L.costLots || [];
  while (need > 0 && lots.length) {
    var lot = lots[0], take = Math.min(lot.shares, need);
    lot.costC -= take >= lot.shares ? lot.costC : Math.round(lot.costC * take / lot.shares);
    lot.shares -= take; need -= take;
    if (lot.shares <= 0) lots.shift();
  }
  L.costLots = lots;
}
function _capListedCostSeed(st, L) { // 挂牌/旧档首次建立起始批次
  var founderShares = Math.round(L.sharesTotal
    * _capClamp(_capListedNum(st.equityStruct && st.equityStruct.founderPct, 0), 0, 100) / 100);
  var soldTotal = (L.reductions || []).reduce(function (s, r) { return s + (r.shares || 0); }, 0);
  var injections = _capListedCostInjections(st);
  var injShares = injections.reduce(function (s, x) { return s + x.shares; }, 0);
  var gross = founderShares + soldTotal; // 卖掉的先加回，核销顺序才对
  var lots = [];
  var foundingShares = Math.max(0, gross - injShares);
  if (foundingShares > 0) {
    var hist = (st.equityStruct && Array.isArray(st.equityStruct.history)) ? st.equityStruct.history : [];
    var open = null;
    hist.forEach(function (x) { if (!open && x && x.kind === '开局') open = x; });
    lots.push({ day: (open && _capListedInt(open.day, 0) > 0) ? _capListedInt(open.day, 0) : (L.listDay || 1),
      source: '创始出资', shares: foundingShares,
      costC: foundingShares * CAP_LISTED_PARAMS.faceValueC });
  }
  var room = gross - foundingShares;
  injections.forEach(function (x) {
    if (room <= 0) return;
    var take = Math.min(x.shares, room); room -= take;
    lots.push({ day: x.day, source: '后续增资', shares: take,
      costC: take >= x.shares ? x.costC : Math.round(x.costC * take / x.shares) });
  });
  lots.sort(function (a, b) { return a.day - b.day; });
  L.costLots = lots;
  if (soldTotal > 0) _capListedCostConsume(L, soldTotal); // 已减持的按先进先出先核销
  /* 流水号基线取当前流水末尾：上市前没注资过也不能记 0，
   * 否则上市后第一笔注资会被误判成旧账漏入批次 */
  L.costInjectLid = Math.max(_capListedInt(st.ledgerSeq, 0),
    injections.reduce(function (m, x) { return Math.max(m, x.lid); }, 0));
  L.costLots = _capListedCostMergeCap(L.costLots);
}
function _capListedCostSync(st, L) { // 已上市才建账/对账；未上市恒不触发
  if (!_capListedIsListed(st)) return null;
  if (!Array.isArray(L.costLots)) _capListedCostSeed(st, L);
  else {
    _capListedCostClean(st, L);
    var injections = _capListedCostInjections(st);
    var maxLid = injections.reduce(function (m, x) { return Math.max(m, x.lid); }, 0);
    if (!(L.costInjectLid > 0)) L.costInjectLid = maxLid; // 旧账没记流水号：不重复入账，差额走对账
    else injections.forEach(function (x) { // 上市后新注资：逐笔新增批次
      if (x.lid > L.costInjectLid) {
        L.costLots.push({ day: x.day, source: '后续增资', shares: x.shares, costC: x.costC });
        L.costInjectLid = x.lid;
      }
    });
    L.costLots.sort(function (a, b) { return a.day - b.day; });
  }
  /* 与当前持股对账：合计恒等于创始人持股，卖出后剩余批次对得上 */
  var founderShares = Math.round(L.sharesTotal
    * _capClamp(_capListedNum(st.equityStruct && st.equityStruct.founderPct, 0), 0, 100) / 100);
  var tot = _capListedCostTotals(L.costLots);
  var diff = founderShares - tot.shares;
  var tiny = Math.max(10, Math.round(L.sharesTotal * 0.0001)); // 持股比例取整差
  if (diff < 0) { // 股权摊薄等非减持减少：从最新批次核销
    var need = -diff;
    while (need > 0 && L.costLots.length) {
      var lot = L.costLots[L.costLots.length - 1];
      var take = Math.min(lot.shares, need);
      lot.costC -= take >= lot.shares ? lot.costC : Math.round(lot.costC * take / lot.shares);
      lot.shares -= take; need -= take;
      if (lot.shares <= 0) L.costLots.pop();
    }
  } else if (diff > 0 && diff <= tiny && L.costLots.length) {
    var last = L.costLots[L.costLots.length - 1];
    last.costC += Math.round(diff * (last.shares > 0 ? last.costC / last.shares : CAP_LISTED_PARAMS.faceValueC));
    last.shares += diff;
  } else if (diff > 0) {
    var avgC = tot.shares > 0 ? tot.costC / tot.shares : CAP_LISTED_PARAMS.faceValueC;
    L.costLots.push({ day: (typeof capDay === 'function' ? capDay() : L.listDay) || L.listDay || 1,
      source: '持股变动核定', shares: diff, costC: Math.round(diff * avgC) });
  }
  L.costLots = _capListedCostMergeCap(L.costLots);
  return L.costLots;
}
function _capListedCostSummary(st, L) {
  var lots = _capListedCostSync(st, L) || [];
  var tot = _capListedCostTotals(lots);
  return { shares: tot.shares, totalCostC: tot.costC,
    avgCostC: tot.shares > 0 ? Math.round(tot.costC / tot.shares * 100) / 100 : 0,
    lots: lots.map(function (x) {
      return { day: x.day, dateLabel: _capListedDateLabel(x.day), source: x.source,
        shares: x.shares, costC: x.costC,
        perShareC: x.shares > 0 ? Math.round(x.costC / x.shares * 100) / 100 : 0 };
    }),
    note: '卖出时先卖最早取得的股份，成本逐批核销；创始出资按注册资本与持股比例核定（每股面值 1 元），'
      + '后续增资按个人账户注资流水逐笔入账，没有流水的出资不编造。质押不核销成本，分红不改成本；'
      + '送转股后每批股数同比例增加、成本合计不变，每股成本同比例摊薄。' };
}

/* ================= 1. 状态懒补齐 / 坏数据清洗 ================= */
function capListedNormalize(st) {
  st = st || capState();
  /* 个人账户余额是假类型时先清零：质押/提款/减持所得 += 入账
   * 不能把字符串拼成天量余额（公司现金不在这里动） */
  try {
    if (st.accounts && st.accounts.founder
        && (typeof st.accounts.founder.bankC !== 'number'
          || !isFinite(st.accounts.founder.bankC)))
      st.accounts.founder.bankC = 0;
  } catch (e) {}
  if (!st.listed || typeof st.listed !== 'object' || Array.isArray(st.listed)) st.listed = {};
  var L = st.listed;
  var today = (typeof capDay === 'function') ? capDay() : 0;
  L.listed = !!L.listed && typeof L.code === 'string' && !!L.code;
  if (typeof L.code !== 'string') L.code = '';
  if (typeof L.name !== 'string' || !L.name) L.name = '行无疆';
  ['listDay', 'issuePriceC', 'sharesTotal', 'sharesFloat', 'sharesOld', 'newShares',
   'raiseC', 'underwriteFeeC', 'netRaiseC', 'netRaiseYuan', 'lastBarDay', 'seq'].forEach(function (k) {
    L[k] = Math.max(0, _capListedInt(L[k], 0));
  });
  /* 旧档 publicPct 是 0.25 小数单位，迁到百分数 25（v2.93） */
  if (st.equityStruct && typeof st.equityStruct.publicPct === 'number'
      && st.equityStruct.publicPct > 0 && st.equityStruct.publicPct <= 1)
    st.equityStruct.publicPct = Math.round(st.equityStruct.publicPct * 10000) / 100;
  if (L.sharesTotal > 0) {
    L.sharesFloat = Math.min(L.sharesFloat, L.sharesTotal);
    L.newShares = Math.min(L.newShares, L.sharesTotal);
    if (L.newShares > 0) L.sharesOld = L.sharesTotal - L.newShares;
  }
  if (!Array.isArray(L.bars)) L.bars = [];
  var seen = {};
  L.bars = L.bars.filter(function (b) {
    if (!b || typeof b !== 'object') return false;
    b.d = _capListedInt(b.d, 0); b.o = _capListedInt(b.o, 0); b.h = _capListedInt(b.h, 0);
    b.l = _capListedInt(b.l, 0); b.c = _capListedInt(b.c, 0); b.v = Math.max(0, _capListedInt(b.v, 0));
    b.amtC = Math.max(0, _capListedInt(b.amtC, 0));
    b.turnover = Math.max(0, _capListedNum(b.turnover, 0));
    if (!(b.d > 0 && b.c > 0) || seen[b.d]) return false;
    if (today > 0 && b.d > today) return false;               // 未来行情不算数
    if (L.listDay > 0 && b.d < L.listDay) return false;       // 挂牌前没有行情
    if (typeof capIsTradingDay === 'function' && !capIsTradingDay(b.d)) return false;
    seen[b.d] = 1;
    if (!(b.o > 0)) b.o = b.c;
    b.h = Math.max(b.h, b.o, b.c); b.l = b.l > 0 ? Math.min(b.l, b.o, b.c) : Math.min(b.o, b.c);
    return true;
  }).sort(function (a, b) { return a.d - b.d; });
  /* 逐根核对涨跌幅封顶：坏数据里的价格钳回当日涨跌停内，前收盘以真实上一根为准 */
  /* 送转后历史K线已前复权，首日昨收须用复权后的发行价核对涨跌停，
   * 否则会把复权价钳回除权前的区间。发行价本身仍记当年原价。 */
  var adjIssueC = L.issuePriceC > 0
    ? Math.max(1, Math.round(L.issuePriceC / _capClamp(_capListedNum(L.priceAdjFactor, 1), 1, 1000))) : 0;
  var prevC = (L.bars.length && L.listDay > 0 && L.bars[0].d !== L.listDay && _capListedInt(L.bars[0].prevCloseC, 0) > 0)
    ? _capListedInt(L.bars[0].prevCloseC, 0)
    : (adjIssueC > 0 ? adjIssueC : (L.bars.length ? L.bars[0].c : 0));
  L.bars.forEach(function (b, i) {
    var first = (L.listDay > 0 && b.d === L.listDay) || (L.listDay === 0 && i === 0);
    var up = first ? CAP_LISTED_PARAMS.firstDayUpPct : CAP_LISTED_PARAMS.limitPct;
    var down = first ? CAP_LISTED_PARAMS.firstDayDownPct : -CAP_LISTED_PARAMS.limitPct;
    b.prevCloseC = prevC;
    b.limitUpC = Math.max(1, Math.round(prevC * (1 + up)));
    b.limitDownC = Math.max(1, Math.round(prevC * (1 + down)));
    b.o = _capClamp(b.o, b.limitDownC, b.limitUpC);
    b.c = _capClamp(b.c, b.limitDownC, b.limitUpC);
    b.h = _capClamp(Math.max(b.h, b.o, b.c), b.limitDownC, b.limitUpC);
    b.l = _capClamp(Math.min(b.l, b.o, b.c), b.limitDownC, b.limitUpC);
    /* 成交额必须落在当日成交量×[最低价,最高价]内：坏数据把成交额
     * 写成天量或一分钱，会污染回购/定增/可转债的均价基准与回购
     * 成交价，清洗时钳回真实区间（正常行情本就在区间内）。 */
    b.amtC = b.v > 0 ? _capClamp(b.amtC, b.v * b.l, b.v * b.h) : 0;
    prevC = b.c;
  });
  if (L.bars.length > CAP_LISTED_PARAMS.barsCap) L.bars.splice(0, L.bars.length - CAP_LISTED_PARAMS.barsCap);
  L.lastBarDay = L.bars.length ? L.bars[L.bars.length - 1].d : 0;
  if (!Array.isArray(L.disclosures)) L.disclosures = [];
  L.disclosures = L.disclosures.filter(function (x) {
    if (!x || typeof x !== 'object' || !x.title) return false;
    x.day = _capListedInt(x.day, 0);
    if (!(x.day > 0) || (today > 0 && x.day > today)) return false;
    x.kind = String(x.kind || '其他'); x.title = String(x.title); x.body = String(x.body || '');
    return true;
  }).slice(-CAP_LISTED_PARAMS.disclosuresCap);
  if (!Array.isArray(L.shocks)) L.shocks = [];
  L.shocks = L.shocks.filter(function (x) {
    if (!x || typeof x !== 'object') return false;
    x.effDay = _capListedInt(x.effDay, 0);
    x.ret = _capClamp(_capListedNum(x.ret, 0), -0.09, 0.09);
    return x.effDay > 0 && x.ret !== 0;
  }).slice(-CAP_LISTED_PARAMS.shocksCap);
  if (!Array.isArray(L.institutions)) L.institutions = [];
  L.institutions = L.institutions.filter(function (x) {
    if (!x || !x.name) return false;
    x.shares0 = Math.max(0, _capListedInt(x.shares0, 0));
    if (L.sharesFloat > 0) x.shares0 = Math.min(x.shares0, L.sharesFloat);
    return x.shares0 > 0;
  }).slice(0, 20);
  if (!L.halt || typeof L.halt !== 'object' || Array.isArray(L.halt)) L.halt = null;
  if (L.halt) {
    L.halt.fromDay = _capListedInt(L.halt.fromDay, 0);
    L.halt.untilDay = _capListedInt(L.halt.untilDay, 0);
    L.halt.reason = String(L.halt.reason || '重大事项待披露');
    if (!(L.halt.fromDay > 0 && L.halt.untilDay >= L.halt.fromDay)) L.halt = null;
  }
  if (!Array.isArray(L.halts)) L.halts = [];
  L.halts = L.halts.filter(function (x) {
    return x && _capListedInt(x.fromDay, 0) > 0 && _capListedInt(x.untilDay, 0) >= _capListedInt(x.fromDay, 0);
  }).slice(-60);
  if (!L.pledge || typeof L.pledge !== 'object' || Array.isArray(L.pledge)) L.pledge = { shares: 0, loanC: 0, day: 0, hist: [] };
  L.pledge.shares = Math.max(0, _capListedInt(L.pledge.shares, 0));
  if (L.sharesTotal > 0 && st.equityStruct) {
    var founderCap = Math.round(L.sharesTotal * _capClamp(_capListedNum(st.equityStruct.founderPct, 0), 0, 100) / 100);
    L.pledge.shares = Math.min(L.pledge.shares, founderCap);
  }
  /* 欠款封顶与催告账金额封顶同口径，防天量坏数据溢出对账 */
  L.pledge.loanC = Math.min(1000000000000000,
    Math.max(0, _capListedInt(L.pledge.loanC, 0)));
  L.pledge.day = Math.max(0, _capListedInt(L.pledge.day, 0));
  /* 追加担保质押（v2.98）：只押股、不融资的股数是已质押股数的一部分；
   * 质押逾期款是质押融资本金的一部分（逾期子账），两处都不另算一笔钱，
   * 身家只扣质押融资一处。旧档没有这两键按零补齐，坏类型/负数清零。 */
  L.pledge.collateralShares = Math.min(L.pledge.shares,
    Math.max(0, _capListedStrictInt(L.pledge.collateralShares) || 0));
  L.pledge.overdueC = Math.min(L.pledge.loanC,
    Math.max(0, _capListedStrictInt(L.pledge.overdueC) || 0));
  L.pledge.overdueSinceDay = L.pledge.overdueC > 0
    ? Math.max(0, _capListedStrictInt(L.pledge.overdueSinceDay) || 0) : 0;
  if (today > 0 && L.pledge.overdueSinceDay > today) L.pledge.overdueSinceDay = 0;
  L.pledge.overdueLastAccrueDay = L.pledge.overdueC > 0
    ? Math.max(0, _capListedStrictInt(L.pledge.overdueLastAccrueDay) || 0) : 0;
  if (today > 0 && L.pledge.overdueLastAccrueDay > today)
    L.pledge.overdueLastAccrueDay = today;
  if (!Array.isArray(L.pledge.hist)) L.pledge.hist = [];
  L.pledge.hist = L.pledge.hist.filter(function (x) { return x && _capListedInt(x.day, 0) > 0; }).slice(-60);
  L.pledgeWarnLevel = _capClamp(_capListedInt(L.pledgeWarnLevel, 0), 0, 2);
  if (!Array.isArray(L.divHist)) L.divHist = [];
  L.divHist = L.divHist.filter(function (x) {
    if (!x || typeof x !== 'object') return false;
    x.day = _capListedInt(x.day, 0); x.dpsC = _capListedInt(x.dpsC, 0);
    x.exDay = _capListedInt(x.exDay, 0); x.totalC = Math.max(0, _capListedInt(x.totalC, 0));
    return x.day > 0 && x.dpsC > 0 && !(today > 0 && x.day > today);
  }).slice(-40);
  if (!Array.isArray(L.divKeys)) L.divKeys = [];
  L.divKeys = L.divKeys.filter(function (x) { return typeof x === 'string'; }).slice(-2000);
  if (!Array.isArray(L.reductions)) L.reductions = [];
  L.reductions = L.reductions.filter(function (x) {
    if (!x || typeof x !== 'object') return false;
    x.day = _capListedInt(x.day, 0); x.shares = Math.max(0, _capListedInt(x.shares, 0));
    if (x.method !== 'block' && x.method !== 'auction') x.method = '';
    ['priceC', 'grossC', 'feeC', 'taxC', 'netC', 'costC'].forEach(function (k) {
      x[k] = Math.max(0, _capListedInt(x[k], 0));
    });
    return x.day > 0 && x.shares > 0 && !(today > 0 && x.day > today);
  }).slice(-CAP_LISTED_PARAMS.reductionsCap);
  if (!L.reducePlan || typeof L.reducePlan !== 'object' || Array.isArray(L.reducePlan)) L.reducePlan = null;
  if (L.reducePlan) {
    L.reducePlan.shares = Math.max(0, _capListedInt(L.reducePlan.shares, 0));
    L.reducePlan.day = Math.max(0, _capListedInt(L.reducePlan.day, 0));
    L.reducePlan.sellFromDay = Math.max(0, _capListedInt(L.reducePlan.sellFromDay, 0));
    if (L.reducePlan.method !== 'block') L.reducePlan.method = 'auction';
    L.reducePlan.expireDay = _capListedInt(L.reducePlan.expireDay, 0)
      || (L.reducePlan.sellFromDay + CAP_LISTED_PARAMS.reducePlanValidDays);
    var earliest = (typeof capAddTradingDays === 'function' && L.reducePlan.day > 0)
      ? capAddTradingDays(L.reducePlan.day, CAP_LISTED_PARAMS.reducePreDiscloseTradingDays) : 0;
    L.reducePlan.soldShares = Math.max(0, _capListedInt(L.reducePlan.soldShares, 0));
    if (!(L.reducePlan.shares > 0 && L.reducePlan.day > 0)
        || (today > 0 && L.reducePlan.day > today)
        || (earliest > 0 && L.reducePlan.sellFromDay < earliest)
        || (L.sharesTotal > 0 && L.reducePlan.shares > L.sharesTotal)
        || L.reducePlan.soldShares >= L.reducePlan.shares
        || (today > 0 && L.reducePlan.expireDay < today)) L.reducePlan = null;
  }
  if (!L.creditApp || typeof L.creditApp !== 'object' || Array.isArray(L.creditApp)) L.creditApp = null;
  if (L.creditApp) {
    L.creditApp.day = Math.max(0, _capListedInt(L.creditApp.day, 0));
    L.creditApp.limitC = Math.max(0, _capListedInt(L.creditApp.limitC, 0));
    L.creditApp.expireDay = Math.max(0, _capListedInt(L.creditApp.expireDay, 0));
    if (!(L.creditApp.day > 0 && L.creditApp.limitC > 0 && L.creditApp.expireDay >= L.creditApp.day)
        || (today > 0 && (L.creditApp.day > today || L.creditApp.expireDay < today))) L.creditApp = null;
  }
  if (!Array.isArray(L.creditLoans)) L.creditLoans = [];
  var seenLoanIds = {};
  L.creditLoans = L.creditLoans.filter(function (x, xi) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return false;
    x.id = String(x.id || '');
    if (x.id && seenLoanIds[x.id]) x.id = x.id + '-' + xi; // 重号提款改号保留，债务不丢、还款不认错笔
    if (x.id) seenLoanIds[x.id] = 1;
    x.day = _capListedInt(x.day, 0);
    var _amtCap = 1000000000000000; // 与催告账金额封顶同口径
    x.principalC = Math.min(_amtCap, Math.max(0, _capListedInt(x.principalC, 0)));
    x.balanceC = Math.min(_amtCap, Math.max(0, _capListedInt(x.balanceC, 0)));
    x.accruedC = Math.min(_amtCap, Math.max(0, _capListedInt(x.accruedC, 0)));
    x.dueC = Math.min(_amtCap, Math.max(0, _capListedInt(x.dueC, 0)));
    x.paidC = Math.max(0, Math.max(_capListedInt(x.paidC, 0), _capListedInt(x.paidInterestC, 0)));
    x.rateAnnual = _capClamp(_capListedNum(x.rateAnnual, 0), 0, 0.36);
    x.termMonths = _capClamp(_capListedInt(x.termMonths, 12), 1, 24);
    x.maturityDay = _capListedInt(x.maturityDay, 0);
    x.nextInterestDay = _capListedInt(x.nextInterestDay, 0);
    x.lastAccrueDay = _capListedInt(x.lastAccrueDay, x.day);
    x.overdueSinceDay = Math.max(0, _capListedInt(x.overdueSinceDay, 0));
    x.grade = ['A', 'B', 'C', 'D'].indexOf(x.grade) >= 0 ? x.grade : 'B';
    /* 编号/提款日本身是假的才整笔丢弃；真欠款的字段对不上就修复
     * 保留——余额超本金、本金/利率丢了、到期/付息/计息日写坏，
     * 都不能让债务蒸发、逾期消失、冻结被绕过 */
    if (!x.id || !(x.day > 0) || (today > 0 && x.day > today)) return false;
    var owedC = x.balanceC + x.accruedC + x.dueC;
    if (!(x.principalC > 0) && !(owedC > 0)) return false;
    if (x.balanceC > x.principalC) x.principalC = x.balanceC;
    if (!(x.principalC > 0)) x.principalC = Math.min(_amtCap, owedC);
    if (!(x.rateAnnual > 0))
      x.rateAnnual = (CAP_LISTED_PARAMS.creditLprBasePct
        + CAP_LISTED_PARAMS.creditSpreadPct[x.grade]) / 100;
    if (!(x.maturityDay > x.day)) x.maturityDay = x.day + x.termMonths * 30;
    if (!(x.nextInterestDay > x.day)) x.nextInterestDay = x.day + 30;
    x.lastAccrueDay = Math.max(x.day,
      today > 0 ? Math.min(x.lastAccrueDay, today) : x.lastAccrueDay);
    x.maturityDay = Math.min(x.maturityDay, x.day + 24 * 30); // 期限最长24个月，坏数据不能把到期推到天边
    x.nextInterestDay = Math.min(x.nextInterestDay, x.maturityDay);
    x.status = (x.balanceC <= 0 && x.dueC <= 0 && x.accruedC <= 0) ? '已还清'
      : x.dueC > 0 ? '逾期' : '正常';
    return true;
  });
  /* 笔数上限只清已还清的旧笔：未还清债务一笔不许被上限挤掉蒸发 */
  while (L.creditLoans.length > CAP_LISTED_PARAMS.creditLoansCap) {
    var paidIdx = -1;
    for (var li = 0; li < L.creditLoans.length; li++)
      if (L.creditLoans[li].status === '已还清') { paidIdx = li; break; }
    if (paidIdx < 0) break;
    L.creditLoans.splice(paidIdx, 1);
  }
  /* 流水号不回退：新提款/公告编号不与存量重号 */
  L.creditLoans.forEach(function (x) {
    var m = /^CL(\d+)$/.exec(x.id); if (m) L.seq = Math.max(L.seq, +m[1]);
  });
  L.creditOverdueCount = Math.max(0, _capListedInt(L.creditOverdueCount, 0));
  L.creditMarginWarn = !!L.creditMarginWarn;
  /* 追加担保催告账（v2.98）：只在已上市且有生效授信时存在，未上市/无授信
   * 直接删键、恒不触发、开局零变化；旧档只有 creditMarginWarn 没有这本账时
   * 不编造催告日期，日推进发现超额才当场催告、期限从催告日起算。
   * 清洗只认真数字、只留已知字段（原型键/假类型/超长一律丢弃），
   * 截止日对不上交易日历就按催告日重算，处置账对不上就作废处置标记
   * （宁可到期再处置，也不让坏数据把处置永久堵死或重复扣款）。 */
  if (!_capListedIsListed(st) || !L.creditApp) {
    delete L.creditMarginCall;
    if (!_capListedIsListed(st)) { delete L.creditMarginHist; L.creditMarginWarn = false; }
  } else if (L.creditMarginCall != null) {
    var _mc = L.creditMarginCall;
    var _mcSince = (_mc && typeof _mc === 'object' && !Array.isArray(_mc))
      ? _capListedStrictInt(_mc.sinceDay) : null;
    if (!(_mcSince > 0) || _mcSince < L.listDay || (today > 0 && _mcSince > today)) {
      delete L.creditMarginCall;
    } else {
      var _mcCap = 1000000000000000; // 金额封顶（分），防坏数据溢出
      var _mcAmt = function (v) {
        return Math.min(_mcCap, Math.max(0, _capListedStrictInt(v) || 0));
      };
      var _mcDue = _capListedStrictInt(_mc.dueDay);
      var _mcDueOk = _mcDue != null && _mcDue >= _mcSince && _mcDue - _mcSince <= 30
        && (typeof capIsTradingDay !== 'function' || capIsTradingDay(_mcDue));
      if (!_mcDueOk) _mcDue = (typeof capAddTradingDays === 'function')
        ? capAddTradingDays(_mcSince, CAP_LISTED_PARAMS.creditMarginCureTradingDays)
        : _mcSince + CAP_LISTED_PARAMS.creditMarginCureTradingDays;
      var _mcEnforcedDay = Math.max(0, _capListedStrictInt(_mc.enforcedDay) || 0);
      var _mcEnforcedC = _mcAmt(_mc.enforcedC);
      var _mcPaidC = _mcAmt(_mc.paidC), _mcShortC = _mcAmt(_mc.shortfallC);
      /* 处置账对不上作废标记；但天量超额被金额封顶截断时
       * 已付+短缺只会大于封顶后的处置额，那是真处置过的账，
       * 标记必须保留，否则同一催告会被重复处置扣款 */
      if (!(_mcEnforcedDay >= _mcSince) || (today > 0 && _mcEnforcedDay > today)
          || !(_mcEnforcedC > 0)
          || (_mcPaidC + _mcShortC !== _mcEnforcedC
            && !(_mcEnforcedC >= _mcCap && _mcPaidC + _mcShortC >= _mcEnforcedC))) {
        _mcEnforcedDay = 0; _mcEnforcedC = 0; _mcPaidC = 0; _mcShortC = 0;
      }
      L.creditMarginCall = { sinceDay: _mcSince, dueDay: _mcDue,
        amountC: _mcAmt(_mc.amountC), noticeC: _mcAmt(_mc.noticeC) || _mcAmt(_mc.amountC),
        enforcedDay: _mcEnforcedDay, enforcedC: _mcEnforcedC,
        paidC: _mcPaidC, shortfallC: _mcShortC };
      L.creditMarginWarn = true;
    }
  }
  if (_capListedIsListed(st) && L.creditMarginHist != null) {
    L.creditMarginHist = (Array.isArray(L.creditMarginHist) ? L.creditMarginHist : [])
      .filter(function (x) {
        return x && typeof x === 'object' && !Array.isArray(x)
          && _capListedStrictInt(x.enforcedDay) > 0
          && !(today > 0 && _capListedStrictInt(x.enforcedDay) > today);
      }).map(function (x) {
        var cap1 = 1000000000000000;
        var amt1 = function (v) {
          return Math.min(cap1, Math.max(0, _capListedStrictInt(v) || 0));
        };
        return { sinceDay: Math.max(0, _capListedStrictInt(x.sinceDay) || 0),
          dueDay: Math.max(0, _capListedStrictInt(x.dueDay) || 0),
          enforcedDay: _capListedStrictInt(x.enforcedDay),
          amountC: amt1(x.amountC), paidC: amt1(x.paidC),
          shortfallC: amt1(x.shortfallC) };
      }).slice(-CAP_LISTED_PARAMS.creditMarginHistCap);
  }
  if (!Array.isArray(L.reportedKeys)) L.reportedKeys = [];
  L.reportedKeys = L.reportedKeys.filter(function (x) { return typeof x === 'string'; }).slice(-2000);
  L.lastAbnormalHaltDay = Math.max(0, _capListedInt(L.lastAbnormalHaltDay, 0));
  /* 送转股权益账（v2.96）：只在已上市时懒种子，未上市不落键、零变化。
   * 资本公积只认发行溢价这一笔可核对的账：募资净额扣新股面值入股本
   * 的部分；上市前没有溢价记录的出资不编造。旧档没有这一键时按发行
   * 记录补齐；已有值只清洗不重算，转增扣减后不会被种子冲回。 */
  _capListedPlacementClean(st, L, today); // 定增方案/历史/限售批次清洗；未上市删键恒不触发
  _capListedCbClean(st, L, today); // 可转债方案/存续债券/历史清洗；未上市删键恒不触发
  if (_capListedIsListed(st)) {
    var reserveSeedC = Math.max(0, L.netRaiseC - L.newShares * CAP_LISTED_PARAMS.faceValueC);
    /* 定增溢价同样进资本公积：上限须含历次定增净额扣面值的部分，
     * 否则清洗会把真溢价钳掉（转增/回购冲减只会让余额更低） */
    var placementPremiumC = (L.placementHist || []).reduce(function (s, x) {
      return s + Math.max(0, x.reserveAddC || 0);
    }, 0);
    /* 可转债转股溢价同样进资本公积：上限须含已转股部分转入公积的
     * 金额，否则清洗会把真溢价钳掉 */
    var cbPremiumC = (L.cbHist || []).concat(L.cbBonds || [])
      .reduce(function (s, x) { return s + Math.max(0, x.convertedReserveC || 0); }, 0);
    if (typeof L.capitalReserveC !== 'number' || !isFinite(L.capitalReserveC))
      L.capitalReserveC = reserveSeedC;
    L.capitalReserveC = _capClamp(Math.round(L.capitalReserveC), 0,
      Math.max(reserveSeedC, L.netRaiseC) + placementPremiumC + cbPremiumC);
    L.priceAdjFactor = _capClamp(_capListedNum(L.priceAdjFactor, 1), 1, 1000);
    if (!L.bonusPlan || typeof L.bonusPlan !== 'object' || Array.isArray(L.bonusPlan)) L.bonusPlan = null;
    if (L.bonusPlan) {
      var bp = L.bonusPlan;
      bp.convPer10 = Math.round(_capListedNum(bp.convPer10, 0) * 100) / 100;
      bp.bonusPer10 = Math.round(_capListedNum(bp.bonusPer10, 0) * 100) / 100;
      bp.day = _capListedInt(bp.day, 0);
      bp.recordDay = _capListedInt(bp.recordDay, 0);
      bp.exDay = _capListedInt(bp.exDay, 0);
      bp.implAnnounced = !!bp.implAnnounced;
      if (!(bp.convPer10 >= 0 && bp.bonusPer10 >= 0
          && bp.convPer10 + bp.bonusPer10 > 0
          && bp.convPer10 + bp.bonusPer10 <= CAP_LISTED_PARAMS.bonusMaxPer10
          && bp.day >= L.listDay && bp.exDay > bp.day && bp.exDay - bp.day <= 400
          && bp.recordDay >= bp.day && bp.recordDay < bp.exDay
          && !(today > 0 && bp.day > today))) L.bonusPlan = null;
    }
    if (!Array.isArray(L.bonusHist)) L.bonusHist = [];
    L.bonusHist = L.bonusHist.filter(function (x) {
      if (!x || typeof x !== 'object' || Array.isArray(x)) return false;
      x.day = _capListedInt(x.day, 0); x.exDay = _capListedInt(x.exDay, 0);
      x.convPer10 = Math.round(_capListedNum(x.convPer10, 0) * 100) / 100;
      x.bonusPer10 = Math.round(_capListedNum(x.bonusPer10, 0) * 100) / 100;
      ['sharesBefore', 'sharesAfter', 'addedShares', 'prevCloseC', 'exPriceC'].forEach(function (k) {
        x[k] = Math.max(0, _capListedInt(x[k], 0));
      });
      return x.exDay > 0 && x.sharesAfter > x.sharesBefore
        && !(today > 0 && x.exDay > today);
    }).slice(-CAP_LISTED_PARAMS.bonusHistCap);
  }
  _capListedBuybackClean(st, L, today); // 回购方案/历史清洗；未上市删键恒不触发
  _capListedCostSync(st, L); // 已上市：成本批次懒补齐/清洗/对账；未上市零变化
  return L;
}

/* ================= 11. 未上市状态 / 距上市还差什么 ================= */
var CAP_LISTED_STEPS = ['辅导', '材料', '已申报', '问询', '定价', '定价完成'];
function _capListedRemainingSteps(stage) {
  var todo = {
    '辅导': ['完成规范整改并通过辅导验收', '准备申报材料', '提交申报并受理', '回复审核问询', '确定发行价', '发行申购缴款后挂牌上市'],
    '材料': ['备齐申报材料', '提交申报并受理', '回复审核问询', '确定发行价', '发行申购缴款后挂牌上市'],
    '已申报': ['等待受理并进入审核问询', '回复审核问询', '确定发行价', '发行申购缴款后挂牌上市'],
    '问询': ['回复审核问询并通过审核', '确定发行价', '发行申购缴款后挂牌上市'],
    '定价': ['确定发行价', '发行申购缴款后挂牌上市'],
    '定价完成': ['发行申购缴款后挂牌上市'],
  };
  return todo[stage] || ['启动上市筹备', '辅导与规范整改', '准备申报材料', '提交申报并回复问询', '确定发行价', '发行申购缴款后挂牌上市'];
}
function capListedStatus() {
  var st = capState(), L = capListedNormalize(st);
  if (_capListedIsListed(st)) {
    var q = capListedQuote();
    return { listed: true, stage: '已上市', code: L.code, name: L.name, listDay: L.listDay,
      listDateLabel: _capListedDateLabel(L.listDay), issuePriceC: L.issuePriceC,
      sharesTotal: L.sharesTotal, sharesFloat: L.sharesFloat, quote: q,
      note: L.name + '（' + L.code + '）已在' + CAP_LISTED_PARAMS.boardName + '挂牌，发行价 ' + capPriceC(L.issuePriceC) + ' 元/股' };
  }
  var p = (typeof capIpoNormalize === 'function') ? capIpoNormalize(st) : null;
  var el = null;
  try { el = capIpoEligibility(p ? p.board : 'SH'); } catch (e) {}
  var stage = p ? p.stage : '未启动';
  return { listed: false, stage: stage, canGoListed: !!(p && p.stage === '定价完成' && p.pricing && !L.code && !(L.netRaiseC > 0)),
    pricing: p ? p.pricing : null, eligibility: el,
    remaining: _capListedRemainingSteps(stage),
    gaps: _capListedRemainingSteps(stage).concat(el && el.checks ? el.checks.filter(function (c) { return !c.ok && c.gap; }).map(function (c) { return c.label + '：' + c.gap; }) : []),
    note: !p ? '还没有启动上市筹备，先看上市条件差多少'
      : p.stage === '定价完成' ? '发行价已定，可以发行申购缴款并挂牌上市'
      : '上市筹备在「' + stage + '」阶段，还差：' + _capListedRemainingSteps(stage).join('、') };
}

/* ================= 2. 发行申购缴款 → 挂牌上市 ================= */
function _capListedCode(day) { // 主板 60xxxx.SH，确定性生成且避开现有标的池代码
  var base = 1000 + (_capHash(capSeed() + '|xwj|' + day) % 9000);
  for (var i = 0; i < 9000; i++) {
    var code = '60' + String(1000 + ((base - 1000 + i) % 9000)) + '.SH';
    if (typeof capPoolOf !== 'function' || !capPoolOf(code)) return code;
  }
  return '609999.SH';
}
function capIpoGoListed() {
  var st = capState(), L = capListedNormalize(st), day = capDay();
  if (_capListedIsListed(st) || L.listed || L.code || L.netRaiseC > 0 || (st.ipo && st.ipo.stage === '已上市'))
    return { ok: false, reason: '已经挂牌上市了（' + (L.code || '') + '），不能重复发行' };
  var p = (typeof capIpoNormalize === 'function') ? capIpoNormalize(st) : null;
  if (!p) return { ok: false, reason: '还没有启动上市筹备，还差：' + _capListedRemainingSteps('未启动').join('、') };
  if (p.stage !== '定价完成')
    return { ok: false, reason: '现在在「' + p.stage + '」阶段，还不能挂牌，还差：' + _capListedRemainingSteps(p.stage).join('、') };
  var pr = p.pricing || {};
  var priceC = _capListedInt(pr.priceC, 0), newShares = _capListedInt(pr.newShares, 0);
  if (!(priceC > 0 && newShares > 0))
    return { ok: false, reason: '发行定价记录不完整（发行价或新股股数缺失），先重新定价' };
  var sharesOld = Math.max(1, Math.round((st.equityStruct.regCapitalC || 0) / CAP_LISTED_PARAMS.faceValueC));
  /* 定价记录须与当前股本对得上：新股占发行后总股本 25%，发行价在定价区间内。
   * 定价后股本变过（注资等）或记录被改动，都先重新定价，绝不按错账发行。 */
  var expectNew = Math.round(sharesOld * 25 / 75);
  if (Math.abs(newShares - expectNew) > Math.max(1, Math.round(expectNew * 0.001)))
    return { ok: false, reason: '发行股数与当前股本对不上（新股应占发行后总股本 25%），先重新定价再发行' };
  if ((_capListedInt(pr.lowC, 0) > 0 && priceC < _capListedInt(pr.lowC, 0))
      || (_capListedInt(pr.highC, 0) > 0 && priceC > _capListedInt(pr.highC, 0)))
    return { ok: false, reason: '发行价不在定价区间内，先重新定价再发行' };
  var pctSum = 0, pctBad = false;
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    var v = _capListedNum(st.equityStruct[kv[0]], 0);
    if (v < 0 || v > 100) pctBad = true;
    pctSum += Math.max(0, v);
  });
  if (pctBad || pctSum > 100.01)
    return { ok: false, reason: '上市前股权登记对不上（各方持股合计超过 100%），先把股权账核清再发行' };
  var sharesTotal = sharesOld + newShares;
  var raiseC = priceC * newShares;
  var feeC = _capListedInt(pr.underwriteFeeEstC, -1);
  if (!(feeC >= 0 && feeC < raiseC)) feeC = Math.round(raiseC * ((typeof CAP_IPO_PARAMS !== 'undefined' ? CAP_IPO_PARAMS.underwritePct : 6) / 100));
  var netC = raiseC - feeC;
  var netYuan = Math.round(netC / 100); // 公司现金按元入账（GAME.mut.money 口径）
  if (!(netYuan > 0)) return { ok: false, reason: '募资净额算出来不是正数，先核对发行定价' };
  /* 先真进钱，成功后才改股权与阶段；失败零副作用 */
  var earned = false;
  try { earned = (typeof _capCompanyEarnYuan === 'function')
    ? _capCompanyEarnYuan(netYuan, '首次公开发行募资到账（已扣承销保荐费）')
    : !!(GAME.mut.money.earn(netYuan, '首次公开发行募资到账（已扣承销保荐费）')); } catch (e) { earned = false; }
  if (!earned) return { ok: false, reason: '募资款没能进公司账户，挂牌先停下，查清再办' };

  var listDay = capIsTradingDay(day) ? day : capNextTradingDay(day);
  var code = _capListedCode(listDay);
  var dilute = sharesOld / sharesTotal;
  var before = {};
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    before[kv[0]] = _capListedNum(st.equityStruct[kv[0]], 0);
    st.equityStruct[kv[0]] = Math.round(before[kv[0]] * dilute * 10000) / 10000;
  });
  st.equityStruct.publicPct = Math.round(newShares / sharesTotal * 10000) / 100; // 百分数单位，与其他持股一致（v2.93 修：原 0.25 小数使合计缺 24.75）
  st.equityStruct.regCapitalC = (st.equityStruct.regCapitalC || 0) + newShares * CAP_LISTED_PARAMS.faceValueC;
  if (!Array.isArray(st.equityStruct.history)) st.equityStruct.history = [];
  st.equityStruct.history.push({ day: day, kind: '上市发行',
    note: '新股 ' + newShares.toLocaleString() + ' 股占发行后总股本 ' + (newShares / sharesTotal * 100).toFixed(2)
      + '%，老股东同比例摊薄：创始人 ' + before.founderPct + '%→' + st.equityStruct.founderPct + '%' });
  if (st.equityStruct.history.length > 200) st.equityStruct.history.splice(0, st.equityStruct.history.length - 200);

  L.listed = true; L.code = code; L.name = '行无疆'; L.listDay = listDay;
  L.issuePriceC = priceC; L.sharesOld = sharesOld; L.newShares = newShares;
  L.sharesTotal = sharesTotal; L.sharesFloat = newShares;
  L.raiseC = raiseC; L.underwriteFeeC = feeC; L.netRaiseC = netYuan * 100; L.netRaiseYuan = netYuan;
  L.institutions = CAP_LISTED_INSTITUTIONS.map(function (x) {
    return { name: x.name, shares0: Math.round(newShares * x.w) };
  });
  p.stage = '已上市'; p.listDay = listDay; p.code = code;
  _capListedCostSync(st, L); // 挂牌即建持股成本批次账（创始出资核定 + 注资流水逐笔）
  if (Array.isArray(p.log)) p.log.push({ day: day, text: '发行申购缴款完成，募资净额 ' + capMoneyC(L.netRaiseC)
    + ' 已进公司账户（募资总额 ' + capMoneyC(raiseC) + '，承销保荐费 ' + capMoneyC(feeC) + ' 已在净额中扣除）' });
  try { _capLedger(st, 'company', '上市募资', L.netRaiseC,
    '发行 ' + newShares.toLocaleString() + ' 股×' + capPriceC(priceC) + ' 元，募资总额 ' + capMoneyC(raiseC)
    + '，扣承销保荐费 ' + capMoneyC(feeC) + '，净额到账', code); } catch (e) {}
  capListedDisclose('上市公告', '行无疆首次公开发行股票并在主板上市公告',
    '股票代码 ' + code + '，发行价 ' + capPriceC(priceC) + ' 元/股，发行 ' + newShares.toLocaleString()
    + ' 股，发行后总股本 ' + sharesTotal.toLocaleString() + ' 股，流通股 ' + newShares.toLocaleString()
    + ' 股（占总股本 ' + (newShares / sharesTotal * 100).toFixed(2) + '%）。募资净额 ' + capMoneyC(L.netRaiseC)
    + ' 已到账（承销保荐费 ' + capMoneyC(feeC) + ' 已扣除）。上市首日涨跌幅上限 +44%、下限 -36%，其后每日 ±10%，当日买入次日才可卖出。',
    { shock: 0, day: day });
  try { capNews(st, '行无疆（' + code + '）挂牌上市，发行价 ' + capPriceC(priceC) + ' 元，募资净额 ' + capMoneyC(L.netRaiseC) + ' 到账', code); } catch (e) {}
  capEmit('listed');
  return { ok: true, code: code, name: L.name, listDay: listDay, listDateLabel: _capListedDateLabel(listDay),
    issuePriceC: priceC, sharesOld: sharesOld, newShares: newShares, sharesTotal: sharesTotal,
    sharesFloat: newShares, floatPct: Math.round(newShares / sharesTotal * 10000) / 100,
    raiseC: raiseC, underwriteFeeC: feeC, netRaiseC: L.netRaiseC, netRaiseYuan: netYuan,
    founderPctBefore: before.founderPct, founderPctAfter: st.equityStruct.founderPct,
    cashYuan: (typeof capCompanyCashYuan === 'function') ? capCompanyCashYuan() : null,
    note: '募资净额 ' + capMoneyC(L.netRaiseC) + ' 已进公司账户（承销保荐费 ' + capMoneyC(feeC) + ' 已在净额中扣除）；'
      + _capListedDateLabel(listDay) + '起在主板交易，代码 ' + code };
}

/* ================= 7. 公告披露（先于行情定义，冲击进价格） ================= */
function _capListedNextTradeAfterHalt(st, day) {
  var L = st.listed, d = capNextTradingDay(day), guard = 0;
  while (L.halt && d >= L.halt.fromDay && d <= L.halt.untilDay && guard++ < 60) d = capNextTradingDay(d);
  return d;
}
function capListedDisclose(kind, title, body, opts) {
  var st = capState(), L = capListedNormalize(st);
  opts = (opts && typeof opts === 'object') ? opts : {};
  kind = (typeof kind === 'string' && kind) ? kind.slice(0, 24) : '其他';
  var day = Math.min(_capListedInt(opts.day, capDay()), capDay()); // 未来公告不算数
  if (!(day > 0)) day = capDay();
  var rec = { id: 'D' + (++L.seq), day: day, dateLabel: _capListedDateLabel(day), kind: kind,
    title: String(title || kind).slice(0, 200), body: String(body || '').slice(0, 2000) };
  L.disclosures.push(rec);
  if (L.disclosures.length > CAP_LISTED_PARAMS.disclosuresCap)
    L.disclosures.splice(0, L.disclosures.length - CAP_LISTED_PARAMS.disclosuresCap);
  var shock = (typeof opts.shock === 'number' && isFinite(opts.shock)) ? opts.shock
    : (Object.prototype.hasOwnProperty.call(CAP_LISTED_SHOCK, kind) ? CAP_LISTED_SHOCK[kind] : 0);
  shock = _capClamp(shock, -0.09, 0.09);
  if (_capListedIsListed(st) && shock !== 0) {
    L.shocks.push({ effDay: _capListedNextTradeAfterHalt(st, Math.max(day, L.listDay - 1)),
      ret: shock, kind: kind, title: rec.title });
    if (L.shocks.length > CAP_LISTED_PARAMS.shocksCap) L.shocks.splice(0, L.shocks.length - CAP_LISTED_PARAMS.shocksCap);
  }
  if (kind === '分红' && opts.dpsC > 0) {
    L.divHist.push({ day: day, dpsC: _capListedInt(opts.dpsC, 0),
      exDay: _capListedInt(opts.exDay, capAddTradingDays(day, 10)),
      totalC: _capListedInt(opts.dpsC, 0) * (L.sharesTotal || 0) });
    if (L.divHist.length > 40) L.divHist.splice(0, L.divHist.length - 40);
  }
  capEmit('disclose');
  return { ok: true, disclosure: rec, shockPct: Math.round(shock * 10000) / 100 };
}
function capListedDisclosures(limit) {
  var st = capState(), L = capListedNormalize(st);
  var out = L.disclosures.slice().sort(function (a, b) { return a.day - b.day; }).reverse();
  return limit ? out.slice(0, limit) : out;
}
/* 定期报告到期自动生成（年报4月末前、一季报4月末前、半年报8月末前、三季报10月末前）。
 * 按到期日逐年补齐：快进跳过年份与逐日推进生成的报告与冲击一致。 */
function _capListedReportDue(st, day) {
  var L = st.listed;
  if (!_capListedIsListed(st)) return;
  var listYear = capDate(L.listDay).getFullYear();
  var endYear = capDate(day).getFullYear();
  for (var y = listYear; y <= endYear + 1; y++) {
    var dues = [
      { key: (y - 1) + '年报', yy: y, m: 4, d: 30, label: (y - 1) + '年年度报告' },
      { key: y + '一季报', yy: y, m: 4, d: 30, label: y + '年第一季度报告' },
      { key: y + '半年报', yy: y, m: 8, d: 31, label: y + '年半年度报告' },
      { key: y + '三季报', yy: y, m: 10, d: 31, label: y + '年第三季度报告' },
    ];
    dues.forEach(function (x) {
      if (L.reportedKeys.indexOf(x.key) >= 0) return;
      var base = capDate(day);
      var dueDay = day + Math.round((new Date(x.yy, x.m - 1, x.d)
        - new Date(base.getFullYear(), base.getMonth(), base.getDate())) / 86400000);
      if (dueDay > day || dueDay < L.listDay) return;
      L.reportedKeys.push(x.key);
      var fin = _capListedFin();
      var shock = fin.net12C > 0 ? 0.02 : fin.net12C < 0 ? -0.04 : 0;
      capListedDisclose('定期报告', '行无疆' + x.label,
        '近12个月营收 ' + capMoneyC(fin.rev12C) + '，净利润 ' + capMoneyC(fin.net12C)
        + '（账目 ' + fin.months + ' 个月）。报告全文在公司投资者关系页面查阅。', { shock: shock, day: dueDay });
    });
  }
  if (L.reportedKeys.length > 2000) L.reportedKeys.splice(0, L.reportedKeys.length - 2000);
}
/* 上市后公司分红同步成公告：分红执行在资本通道里，这里按创始人到账记录
 * 补齐披露与每股派息，除息影响进次一交易日价格；同一笔只同步一次。 */
function _capListedSyncDividends(st, uptoDay) {
  var L = st.listed;
  if (!_capListedIsListed(st)) return;
  var hist = (st.accounts && st.accounts.founder && st.accounts.founder.divTaxHist) || [];
  var occ = {};
  hist.forEach(function (x) {
    if (!x || x.kind !== '公司分红') return;
    var day = _capListedInt(x.day, 0), grossC = _capListedInt(x.grossC, 0), taxC = _capListedInt(x.taxC, 0);
    if (!(day >= L.listDay && day <= uptoDay && grossC > 0)) return;
    var baseKey = day + '|' + grossC + '|' + taxC;
    occ[baseKey] = (occ[baseKey] || 0) + 1;
    var key = baseKey + '|' + occ[baseKey];
    if (L.divKeys.indexOf(key) >= 0) return;
    L.divKeys.push(key);
    var founderShares = _capListedFounderShares(st);
    var dpsC = founderShares > 0 ? Math.round(grossC / founderShares) : 0;
    var priceC = L.bars.length ? L.bars[L.bars.length - 1].c : _capListedAdjIssueC(L);
    var shock = dpsC > 0 && priceC > 0 ? _capClamp(0.015 - dpsC / priceC, -0.09, 0.09) : 0.015;
    capListedDisclose('分红', '行无疆现金分红公告',
      '公司实施现金分红，每股派 ' + capPriceC(dpsC) + ' 元；创始人按持股应得 ' + capMoneyC(grossC)
      + '，代扣个人所得税 ' + capMoneyC(taxC) + '，税后 ' + capMoneyC(grossC - taxC) + ' 已进个人账户。',
      { shock: shock, day: day, dpsC: dpsC, exDay: capNextTradingDay(day) });
  });
  if (L.divKeys.length > 2000) L.divKeys.splice(0, L.divKeys.length - 2000);
}
/* 质押风险：质押市值/融资本金跌破预警线 160% / 平仓线 130% */
function _capListedPledgeRisk(st, priceC) {
  var L = st.listed;
  if (!(L.pledge.shares > 0 && L.pledge.loanC > 0))
    return { level: 'none', ratio: null, warnPriceC: 0, liquidPriceC: 0, note: '没有质押融资' };
  priceC = priceC || _capListedLastPriceC(st);
  var ratio = L.pledge.shares * priceC / L.pledge.loanC;
  var warnPriceC = Math.round(L.pledge.loanC * CAP_LISTED_PARAMS.pledgeWarnLine / L.pledge.shares);
  var liquidPriceC = Math.round(L.pledge.loanC * CAP_LISTED_PARAMS.pledgeLiquidLine / L.pledge.shares);
  var level = ratio <= CAP_LISTED_PARAMS.pledgeLiquidLine ? 'liquid'
    : ratio <= CAP_LISTED_PARAMS.pledgeWarnLine ? 'warn' : 'safe';
  return { level: level, ratio: Math.round(ratio * 10000) / 10000, priceC: priceC,
    warnPriceC: warnPriceC, liquidPriceC: liquidPriceC,
    pledgedValueC: L.pledge.shares * priceC, loanC: L.pledge.loanC,
    note: level === 'liquid' ? '股价已跌破平仓线 ' + capPriceC(liquidPriceC) + ' 元，银行可要求立即追加担保、提前还款，补不上可能被强制处置'
      : level === 'warn' ? '股价已跌破预警线 ' + capPriceC(warnPriceC) + ' 元，银行会要求追加担保或提前还款'
      : '质押市值是融资本金的 ' + ratio.toFixed(2) + ' 倍，股价跌破 ' + capPriceC(warnPriceC) + ' 元触发预警、跌破 ' + capPriceC(liquidPriceC) + ' 元触及平仓线' };
}
function _capListedPledgeWarnCheck(st, day, priceC) {
  var L = st.listed;
  if (!_capListedIsListed(st)) return;
  var risk = _capListedPledgeRisk(st, priceC);
  var lvl = risk.level === 'liquid' ? 2 : risk.level === 'warn' ? 1 : 0;
  if (lvl > (L.pledgeWarnLevel || 0)) {
    capListedDisclose('质押', '行无疆控股股东股份质押' + (lvl === 2 ? '触及平仓线' : '预警') + '公告',
      '创始人质押 ' + L.pledge.shares.toLocaleString() + ' 股，融资 ' + capMoneyC(L.pledge.loanC)
      + '；当前股价 ' + capPriceC(risk.priceC) + ' 元，' + risk.note + '。',
      { shock: lvl === 2 ? -0.03 : -0.01, day: day });
  }
  L.pledgeWarnLevel = lvl;
}
/* ---- 授信提款共用读数（v2.94）：占用、利率、利息结算 ---- */
function _capListedCreditOutstanding(L) { // 本金+逾期+已计利息都占用授信
  return (L.creditLoans || []).reduce(function (s, x) {
    return s + Math.max(0, x.balanceC || 0) + Math.max(0, x.dueC || 0)
      + Math.max(0, x.accruedC || 0);
  }, 0);
}
/* 授信可用额单一出口：额度先扣质押占用，质押预警时把「扣质押后的
 * 头寸」收紧一半，再扣已提款——分多次提款也提不穿收紧后的可用额；
 * 平仓线冻结为零。读数与提款共用这一处。 */
function _capListedCreditAvailableC(limitC, pledgeLoanC, drawnC, factor) {
  var headroomC = Math.max(0, (limitC || 0) - (pledgeLoanC || 0));
  return Math.max(0, Math.floor(headroomC * factor) - (drawnC || 0));
}
function _capListedCreditRate(st) { // LPR 随市场状态浮动 + 信用等级加点
  var L = st.listed;
  var regime = (st.regime && st.regime.state) || '震荡';
  var lprPct = CAP_LISTED_PARAMS.creditLprBasePct
    + (regime === '牛市' ? 0.20 : regime === '熊市' ? -0.10 : regime === '危机' ? 0.60 : 0);
  var founderShares = _capListedFounderShares(st);
  var pledgePct = founderShares > 0 ? L.pledge.shares / founderShares * 100 : 0;
  var risk = _capListedPledgeRisk(st);
  var hasOverdue = (L.creditLoans || []).some(function (x) { return x.dueC > 0; })
    || (L.pledge && L.pledge.overdueC > 0)
    || !!(L.creditMarginCall && L.creditMarginCall.shortfallC > 0);
  var grade = hasOverdue || risk.level === 'liquid' ? 'D'
    : risk.level === 'warn' || pledgePct > 45 ? 'C'
    : pledgePct > 30 || (L.creditOverdueCount || 0) > 0 ? 'B' : 'A';
  var spreadPct = CAP_LISTED_PARAMS.creditSpreadPct[grade];
  return { grade: grade, lprPct: Math.round(lprPct * 100) / 100, spreadPct: spreadPct,
    ratePct: Math.round((lprPct + spreadPct) * 100) / 100,
    rateAnnual: Math.round((lprPct + spreadPct) * 100) / 10000, regime: regime,
    note: '一年期 LPR ' + lprPct.toFixed(2) + '%（大盘' + regime + '）+ 信用等级 ' + grade
      + ' 加点 ' + spreadPct.toFixed(2) + ' 个百分点' };
}
/* ---- 追加担保催告与逾期处置（v2.98） ----
 * 占用 = 质押融资 + 提款本金/逾期/已计利息；额度随持股市值浮动
 * （批复额与持股市值 40% 取小）。减持使持股变少、股价下跌使市值
 * 变小，都会让占用超过额度。超额单一出口在这里：读数、催告、
 * 处置、提款冻结共用这一处，不各算各的。
 * 追加担保质押（只押股、不提款）按质押率抵超额：押入股份市值
 * × 50% 算银行多拿到的担保，但不增加可提款额度（防拿补押的
 * 股份再借一轮）。催告给 5 个交易日补足，期内还款/追加担保
 * 质押/股价回升使超额归零即解除；逾期未补足冻结新提款，并按
 * 当时超额强制提前还款：先扣创始人个人账户，绝不扣公司现金；
 * 个人账户不够的部分转逾期（提款转逾期款、质押融资记逾期子账，
 * 都是原债务换个状态，不另记一笔、身家只扣一次），罚息按原
 * 利率上浮 50%、信用等级降 D 级。同一催告只处置一次，处置后
 * 超额仍在也不重复扣；超额归零后催告重置，下次超额重新催告。
 * 未上市/无生效授信恒不触发。 */
function _capListedCreditMarginState(st, day) {
  var L = st.listed;
  var approved = !!(_capListedIsListed(st) && L.creditApp
    && L.creditApp.expireDay >= day && day >= L.listDay);
  var priceC = approved ? _capListedLastPriceC(st) : 0;
  var limitC = approved ? Math.min(L.creditApp.limitC, Math.round(
    _capListedFounderShares(st) * priceC * CAP_LISTED_PARAMS.creditLinePct / 100)) : null;
  var drawnC = _capListedCreditOutstanding(L);
  var usedC = L.pledge.loanC + drawnC;
  var collateralShares = Math.min(L.pledge.shares, L.pledge.collateralShares || 0);
  var collateralCreditC = approved
    ? Math.round(collateralShares * priceC * CAP_LISTED_PARAMS.pledgeRate) : 0;
  var excessC = approved ? Math.max(0, usedC - limitC - collateralCreditC) : 0;
  var call = (L.creditMarginCall && typeof L.creditMarginCall === 'object')
    ? L.creditMarginCall : null;
  return { approved: approved, limitC: limitC, usedC: usedC, drawnC: drawnC,
    pledgeLoanC: L.pledge.loanC, collateralShares: collateralShares,
    collateralCreditC: collateralCreditC, excessC: excessC, call: call,
    frozen: excessC > 0 && !!call && (day > call.dueDay || call.shortfallC > 0) };
}
function _capListedCreditMarginClear(st, day, curedNote) {
  var L = st.listed, call = L.creditMarginCall;
  if (!call) { L.creditMarginWarn = false; return false; }
  delete L.creditMarginCall;
  L.creditMarginWarn = false;
  try { _capLedger(st, 'founderBank', '追加担保解除', 0,
    curedNote || ('占用已回到随市值浮动的授信额度内，银行解除追加担保催告'
      + '（催告截止日是' + _capListedDateLabel(call.dueDay) + '）'), L.code); } catch (e) {}
  return true;
}
function _capListedCreditMarginEnforce(st, day, excessC) {
  var L = st.listed, call = L.creditMarginCall;
  var bankBeforeC = Math.max(0, st.accounts.founder.bankC);
  var payTotalC = Math.min(bankBeforeC, excessC);
  var shortfallC = excessC - payTotalC;
  /* 分配顺序写死：先各笔提款（逾期款→已计利息→本金，与主动还款
   * 同口径），再质押融资。先算每段付多少、欠多少，再一次性落账，
   * 个人账户只扣一笔总数，身家只动一次。 */
  var segments = [];
  (L.creditLoans || []).forEach(function (loan) {
    if (loan.balanceC + loan.accruedC + loan.dueC > 0)
      segments.push({ loan: loan, owedC: loan.balanceC + loan.accruedC + loan.dueC });
  });
  if (L.pledge.loanC > 0) segments.push({ pledge: true, owedC: L.pledge.loanC });
  var leftToCoverC = excessC, leftToPayC = payTotalC;
  segments.forEach(function (seg) {
    seg.coverC = Math.min(leftToCoverC, seg.owedC);
    leftToCoverC -= seg.coverC;
    seg.payC = Math.min(leftToPayC, seg.coverC);
    leftToPayC -= seg.payC;
    seg.shortC = seg.coverC - seg.payC;
  });
  st.accounts.founder.bankC -= payTotalC; // 只扣个人账户，公司现金一分不动
  segments.forEach(function (seg) {
    if (seg.coverC <= 0) return;
    if (seg.loan) {
      var loan = seg.loan, payLeft = seg.payC;
      ['dueC', 'accruedC', 'balanceC'].forEach(function (k) {
        var pay = Math.min(payLeft, loan[k]);
        loan[k] -= pay; payLeft -= pay;
      });
      loan.paidC = (loan.paidC || 0) + seg.payC;
      if (seg.shortC > 0) { // 没付清的已计利息/本金转逾期款，原债务不增不减
        var moveC = Math.min(seg.shortC, loan.accruedC + loan.balanceC);
        var fromAccruedC = Math.min(moveC, loan.accruedC);
        loan.accruedC -= fromAccruedC;
        loan.balanceC -= (moveC - fromAccruedC);
        loan.dueC += moveC;
        if (loan.dueC > 0 && !loan.overdueSinceDay) {
          loan.overdueSinceDay = day;
          L.creditOverdueCount = (L.creditOverdueCount || 0) + 1;
        }
      }
      loan.status = (loan.balanceC <= 0 && loan.dueC <= 0 && loan.accruedC <= 0)
        ? '已还清' : loan.dueC > 0 ? '逾期' : '正常';
      if (loan.dueC <= 0) loan.overdueSinceDay = 0;
    } else {
      var overdueBeforeC = L.pledge.overdueC || 0;
      L.pledge.loanC -= seg.payC;
      L.pledge.overdueC = Math.min(L.pledge.loanC, Math.max(
        Math.max(0, overdueBeforeC - seg.payC), seg.shortC));
      if (L.pledge.overdueC > 0) {
        if (!L.pledge.overdueSinceDay) {
          L.pledge.overdueSinceDay = day;
          L.creditOverdueCount = (L.creditOverdueCount || 0) + 1;
        }
        L.pledge.overdueLastAccrueDay = day;
      } else {
        L.pledge.overdueSinceDay = 0; L.pledge.overdueLastAccrueDay = 0;
      }
    }
  });
  call.enforcedDay = day; call.enforcedC = excessC;
  call.paidC = payTotalC; call.shortfallC = shortfallC; call.amountC = excessC;
  if (!Array.isArray(L.creditMarginHist)) L.creditMarginHist = [];
  L.creditMarginHist.push({ sinceDay: call.sinceDay, dueDay: call.dueDay,
    enforcedDay: day, amountC: excessC, paidC: payTotalC, shortfallC: shortfallC });
  if (L.creditMarginHist.length > CAP_LISTED_PARAMS.creditMarginHistCap)
    L.creditMarginHist.splice(0,
      L.creditMarginHist.length - CAP_LISTED_PARAMS.creditMarginHistCap);
  try { _capLedger(st, 'founderBank', '追加担保处置', -payTotalC,
    '追加担保催告' + _capListedDateLabel(call.dueDay) + '到期仍超额 '
    + capMoneyC(excessC) + '，银行冻结新提款并按超额强制提前还款：从个人账户扣 '
    + capMoneyC(payTotalC) + '（公司现金不动）'
    + (shortfallC > 0 ? '，个人账户不够，还差 ' + capMoneyC(shortfallC)
      + ' 转逾期，罚息按原利率上浮 50% 计，信用等级降到 D 级'
      : '，超额已补足'), L.code); } catch (e) {}
  try { capNews(st, shortfallC > 0
    ? '创始人追加担保逾期未补足，私人银行已冻结新提款并强制提前还款，不足部分转逾期'
    : '创始人追加担保逾期未补足，私人银行已按超额从其个人账户强制提前还款', L.code); } catch (e) {}
  return { paidC: payTotalC, shortfallC: shortfallC };
}
function _capListedCreditMarginSync(st, day) {
  var L = st.listed;
  if (!_capListedIsListed(st)) return false;
  var ms = _capListedCreditMarginState(st, day);
  if (!ms.approved) {
    if (L.creditMarginCall) { delete L.creditMarginCall; L.creditMarginWarn = false; return true; }
    return false;
  }
  if (ms.excessC <= 0) {
    if (L.creditMarginCall)
      return _capListedCreditMarginClear(st, day,
        '占用已回到随市值浮动的授信额度内，银行解除追加担保催告'
        + (L.creditMarginCall.shortfallC > 0
          ? '；先前转逾期的款仍按逾期账还清，罚息与信用等级照逾期口径' : ''));
    if (L.creditMarginWarn) { L.creditMarginWarn = false; return true; }
    return false;
  }
  if (!L.creditMarginCall) {
    var dueDay = capAddTradingDays(day, CAP_LISTED_PARAMS.creditMarginCureTradingDays);
    L.creditMarginCall = { sinceDay: day, dueDay: dueDay, amountC: ms.excessC,
      noticeC: ms.excessC, enforcedDay: 0, enforcedC: 0, paidC: 0, shortfallC: 0 };
    L.creditMarginWarn = true;
    try { _capLedger(st, 'founderBank', '追加担保', 0,
      '质押融资与提款合计已超过随市值浮动的授信额度，银行催告追加担保或提前还款 '
      + capMoneyC(ms.excessC) + '，请在' + _capListedDateLabel(dueDay)
      + '前补足（催告后 ' + CAP_LISTED_PARAMS.creditMarginCureTradingDays
      + ' 个交易日）；逾期未补足将冻结新提款，并按超额从个人账户强制提前还款'
      + '（不扣公司现金），个人账户不够的部分转逾期计罚息、信用等级降到 D 级',
      L.code); } catch (e) {}
    try { capNews(st, '行无疆创始人被私人银行催告追加担保，须在'
      + _capListedDateLabel(dueDay) + '前补足', L.code); } catch (e) {}
    return true;
  }
  var call = L.creditMarginCall, changed = false;
  if (call.amountC !== ms.excessC) { call.amountC = ms.excessC; changed = true; }
  /* 同一催告只处置一次：处置记录里已有这一轮（催告日+截止日），
   * 哪怕处置标记被坏数据清洗作废，也不再重复扣款 */
  var alreadyEnforced = (L.creditMarginHist || []).some(function (x) {
    return x && x.sinceDay === call.sinceDay && x.dueDay === call.dueDay
      && x.enforcedDay >= call.sinceDay;
  });
  if (day > call.dueDay && !call.enforcedDay && !alreadyEnforced) {
    _capListedCreditMarginEnforce(st, day, ms.excessC);
    changed = true;
    /* 处置后重新算超额：补足了就解除催告重置；还差着的保留催告
     * 记着逾期短缺，但同一催告不再重复处置扣款。 */
    if (_capListedCreditMarginState(st, day).excessC <= 0)
      _capListedCreditMarginClear(st, day,
        '银行已按超额从个人账户强制提前还款，占用回到额度内，追加担保催告解除');
  }
  return changed;
}

/* 提款利息按日计、每月付息、到期还本：到付息日真扣个人账户，
 * 扣不够的转逾期并按原利率上浮 50% 计罚息；只在日推进里结算，
 * 读数与拒绝路径不顺手扣钱。未上市/无提款时恒不触发。 */
function _capListedCreditTick(st, day) {
  var L = st.listed;
  if (!_capListedIsListed(st)) return;
  var changed = false;
  (L.creditLoans || []).forEach(function (loan) {
    if (loan.status === '已还清') return;
    var from = Math.max(loan.day, loan.lastAccrueDay || loan.day);
    if (day > from) {
      var days = day - from;
      if (loan.balanceC > 0)
        loan.accruedC += Math.round(loan.balanceC * loan.rateAnnual * days / 365);
      if (loan.dueC > 0) // 罚息：逾期部分按上浮后利率与原利率之差补计
        loan.dueC += Math.round(loan.dueC * loan.rateAnnual
          * (CAP_LISTED_PARAMS.creditOverduePenaltyMult - 1) * days / 365);
      loan.lastAccrueDay = day;
      changed = true;
    }
    var guard = 0;
    while (guard++ < 40) {
      var interestDue = loan.nextInterestDay <= day && loan.nextInterestDay <= loan.maturityDay;
      var principalDue = day >= loan.maturityDay && loan.balanceC > 0;
      if (!interestDue && !principalDue) break;
      if (interestDue) {
        loan.dueC += loan.accruedC; loan.accruedC = 0;
        loan.nextInterestDay += 30;
      }
      if (principalDue) { loan.dueC += loan.balanceC; loan.balanceC = 0; }
      if (loan.dueC > 0) {
        var pay = Math.min(Math.max(0, st.accounts.founder.bankC), loan.dueC);
        if (pay > 0) {
          st.accounts.founder.bankC -= pay;
          loan.paidC = (loan.paidC || 0) + pay; loan.dueC -= pay;
          try { _capLedger(st, 'founderBank', principalDue ? '授信还款' : '授信付息', -pay,
            '私人银行提款' + (principalDue ? '到期还款' : '每月付息') + '（年利率 '
            + (loan.rateAnnual * 100).toFixed(2) + '%），从个人账户扣除', loan.id); } catch (e) {}
        }
        if (loan.dueC > 0 && !loan.overdueSinceDay) {
          loan.overdueSinceDay = day;
          L.creditOverdueCount = (L.creditOverdueCount || 0) + 1;
          try { _capLedger(st, 'founderBank', '授信逾期', 0,
            '私人银行提款到期未还清，还欠 ' + capMoneyC(loan.dueC)
            + '，逾期部分按原利率上浮 50% 计罚息，信用等级降到 D 级', loan.id); } catch (e) {}
          try { capNews(st, '创始人私人银行提款出现逾期，银行已把其信用等级降到 D 级并计罚息', L.code); } catch (e) {}
        }
      }
      changed = true;
      if (principalDue) break;
    }
    loan.status = (loan.balanceC <= 0 && loan.dueC <= 0 && loan.accruedC <= 0) ? '已还清'
      : loan.dueC > 0 ? '逾期' : '正常';
    if (loan.dueC <= 0) loan.overdueSinceDay = 0;
  });
  /* 质押逾期罚息：逾期子账按信用等级 D 级利率上浮 50% 的差额逐日
   * 计入质押融资（原债务长罚息，不另记一笔）；只在日推进里计。 */
  if (L.pledge.overdueC > 0) {
    var pFrom = L.pledge.overdueLastAccrueDay || L.pledge.overdueSinceDay || day;
    if (day > pFrom) {
      var pRate = _capListedCreditRate(st).rateAnnual;
      var pAddC = Math.round(L.pledge.overdueC * pRate
        * (CAP_LISTED_PARAMS.creditOverduePenaltyMult - 1) * (day - pFrom) / 365);
      if (pAddC > 0) {
        L.pledge.loanC += pAddC; L.pledge.overdueC += pAddC; changed = true;
      }
      L.pledge.overdueLastAccrueDay = day;
    }
  }
  /* 追加担保催告/解除/逾期处置：利息与到期结算之后再算超额，
   * 同一天不重复扣。没有提款、只有质押占用超额同样催告。 */
  if (_capListedCreditMarginSync(st, day)) changed = true;
  if (changed) capEmit('credit-tick');
}

/* ================= 3. 行情：日线生成 / 停牌 ================= */
function capListedHalt(reason, days) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '还没挂牌上市，没有停牌一说' };
  if (capDay() < L.listDay) return { ok: false, reason: '还没到挂牌交易日（' + _capListedDateLabel(L.listDay) + '），没有停牌一说' };
  if (L.halt && L.halt.untilDay >= capDay())
    return { ok: false, reason: '股票已经停牌（' + L.halt.reason + '，到' + _capListedDateLabel(L.halt.untilDay) + '），不能再叠一层停牌' };
  days = _capClamp(Math.round(_capListedInputNum(days)) || 1, 1, 20);
  var from = (capIsTradingDay(capDay()) && L.lastBarDay < capDay() && capMin() < 570)
    ? capDay() : capNextTradingDay(Math.max(capDay(), L.lastBarDay || L.listDay - 1));
  var until = from;
  for (var i = 1; i < days; i++) until = capNextTradingDay(until);
  L.halt = { fromDay: from, untilDay: until, reason: String(reason || '重大事项待披露') };
  L.halts.push({ fromDay: from, untilDay: until, reason: L.halt.reason });
  if (L.halts.length > 60) L.halts.splice(0, L.halts.length - 60);
  capListedDisclose('停牌', '行无疆股票停牌公告',
    '因' + L.halt.reason + '，公司股票自' + _capListedDateLabel(from) + '起停牌，预计停牌 ' + days
    + ' 个交易日，停牌期间不产生行情。', { shock: 0 });
  capEmit('halt');
  return { ok: true, fromDay: from, untilDay: until, reason: L.halt.reason,
    note: '自' + _capListedDateLabel(from) + '起停牌 ' + days + ' 个交易日（' + L.halt.reason + '），停牌日无行情' };
}
function _capListedIsHalted(L, day) {
  return !!(L.halt && day >= L.halt.fromDay && day <= L.halt.untilDay);
}
function _capListedAnchorC(st) { // 基本面锚：近12月净利润×合理PE/总股本；无利润时回落发行价
  var L = st.listed, fin = _capListedFin();
  if (fin.net12C > 0 && L.sharesTotal > 0)
    return Math.max(1, Math.round(fin.net12C * CAP_LISTED_PARAMS.anchorPE / L.sharesTotal));
  return _capListedAdjIssueC(L);
}
function _capListedNewsShock(st, day, prevDay) { // 经营事件冲击：读 marketNews 中与本公司相关条目
  var L = st.listed, shock = 0, n = 0;
  (st.marketNews || []).forEach(function (x) {
    if (!x || !(x.day > prevDay && x.day <= day)) return;
    var text = String(x.text || '');
    if (x.sym !== L.code && text.indexOf('行无疆') < 0) return;
    if (text.indexOf('挂牌上市') >= 0 || text.indexOf('停牌') >= 0) return;
    if (/处罚|下滑|亏损|危机|召回|停业/.test(text)) shock -= 0.02;
    else if (/增长|开业|利好|新高|签约|获奖/.test(text)) shock += 0.015;
    n++;
  });
  return n ? _capClamp(shock, -0.03, 0.03) : 0;
}
function _capListedGenBar(st, day) {
  var L = st.listed;
  var prev = L.bars.length ? L.bars[L.bars.length - 1] : null;
  var prevCloseC = prev ? prev.c : _capListedAdjIssueC(L);
  var prevDay = prev ? prev.d : L.listDay - 1;
  var firstDay = !prev;
  var regime = (typeof capRegimeAt === 'function') ? capRegimeAt(st, day) : (st.regime && st.regime.state) || '震荡';
  var rng = _capListedRng(L.code + '|' + day);
  var drift = (typeof CAP_PARAMS !== 'undefined' && CAP_PARAMS.regime.drift[regime]) || 0;
  var mkt = drift + ((typeof capMarketFactor === 'function') ? capMarketFactor(day) : 0);
  var ind = (typeof capIndustryFactor === 'function') ? capIndustryFactor(st, '餐饮', day) : 0;
  var anchorC = _capListedAnchorC(st);
  var anchorPull = anchorC > 0 ? _capClamp((anchorC - prevCloseC) / prevCloseC, -0.3, 0.3) * CAP_LISTED_PARAMS.anchorPull : 0;
  var volMult = (typeof CAP_PARAMS !== 'undefined' && CAP_PARAMS.regime.volMult[regime]) || 1;
  var noise = (rng() + rng() + rng() - 1.5) / 1.5 * CAP_LISTED_PARAMS.vol * volMult;
  var shock = _capListedNewsShock(st, day, prevDay);
  L.shocks.forEach(function (s) { if (s.effDay === day) shock += s.ret; });
  var ret = mkt + ind + anchorPull + noise + shock;
  if (firstDay) ret += 0.06 + rng() * 0.10; // 新股上市初期溢价（仍受首日涨跌幅封顶）
  var upPct = firstDay ? CAP_LISTED_PARAMS.firstDayUpPct : CAP_LISTED_PARAMS.limitPct;
  var downPct = firstDay ? CAP_LISTED_PARAMS.firstDayDownPct : -CAP_LISTED_PARAMS.limitPct;
  var limitUpC = Math.max(1, Math.round(prevCloseC * (1 + upPct)));
  var limitDownC = Math.max(1, Math.round(prevCloseC * (1 + downPct)));
  var closeC = _capClamp(Math.round(prevCloseC * (1 + ret)), limitDownC, limitUpC);
  /* 集合竞价开盘价：开盘跳空占全日涨跌的一部分 */
  var openC = _capClamp(Math.round(prevCloseC * (1 + ret * (0.3 + rng() * 0.45))), limitDownC, limitUpC);
  var spread = Math.abs(ret) * 0.5 + CAP_LISTED_PARAMS.vol * 0.35;
  var highC = Math.min(limitUpC, Math.round(Math.max(openC, closeC) * (1 + rng() * spread)));
  var lowC = Math.max(limitDownC, Math.round(Math.min(openC, closeC) * (1 - rng() * spread)));
  var regimeVol = regime === '牛市' ? 1.4 : regime === '熊市' ? 0.7 : regime === '危机' ? 1.2 : 1;
  var turnover = firstDay ? 0.40 + rng() * 0.30
    : Math.min(0.30, (0.008 + Math.abs(ret) * 0.55 + rng() * 0.010) * regimeVol);
  var v = Math.max(100, Math.round(L.sharesFloat * turnover / 100) * 100);
  var avgC = (openC + highC + lowC + closeC) / 4;
  var bar = { d: day, o: openC, h: highC, l: lowC, c: closeC, v: v,
    amtC: Math.round(v * avgC), turnover: Math.round(v / Math.max(1, L.sharesFloat) * 10000) / 10000,
    prevCloseC: prevCloseC, limitUpC: limitUpC, limitDownC: limitDownC };
  L.bars.push(bar);
  if (L.bars.length > CAP_LISTED_PARAMS.barsCap) L.bars.splice(0, L.bars.length - CAP_LISTED_PARAMS.barsCap);
  L.lastBarDay = day;
  /* 异常波动：连续3日累计偏离超 ±20% → 次一交易日起停牌核查1日（冷却期内不重复） */
  if (L.bars.length >= 3 && day - (L.lastAbnormalHaltDay || 0) > CAP_LISTED_PARAMS.abnormalCooldownDays) {
    var b3 = L.bars[L.bars.length - 3];
    var cum = b3.prevCloseC > 0 ? closeC / b3.prevCloseC - 1 : 0;
    if (Math.abs(cum) >= CAP_LISTED_PARAMS.abnormal3dPct && !(L.halt && L.halt.untilDay >= day)) {
      L.lastAbnormalHaltDay = day;
      var from = capNextTradingDay(day), until = from;
      L.halt = { fromDay: from, untilDay: until, reason: '股票交易异常波动，停牌核查' };
      L.halts.push({ fromDay: from, untilDay: until, reason: L.halt.reason });
      capListedDisclose('停牌', '行无疆股票交易异常波动停牌公告',
        '公司股票连续三个交易日累计' + (cum >= 0 ? '涨' : '跌') + '幅偏离 ' + Math.abs(cum * 100).toFixed(1)
        + '%，属异常波动，自' + _capListedDateLabel(from) + '起停牌核查 1 个交易日。', { shock: 0, day: day });
    }
  }
  _capListedPledgeWarnCheck(st, day, closeC);
  return bar;
}
function capListedDaily(st, day) {
  st = st || capState();
  var L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return null;
  day = _capListedInt(day, capDay());
  if (day > capDay()) return null; // 未来的行情不提前生成
  if (day < L.listDay || !capIsTradingDay(day)) return null;
  for (var i = 0; i < L.bars.length; i++) if (L.bars[i].d === day) return L.bars[i]; // 同日重算一致
  /* 逐日补齐缺口（快进与逐日推进结果一致），有界防失控。
   * 每根K线生成前先把到期报告/已实施分红/复牌按其真实日期落公告，
   * 冲击进次一交易日——快进跳过这些日子也不会漏掉或错位。 */
  var d = L.bars.length ? capNextTradingDay(L.bars[L.bars.length - 1].d)
    : (capIsTradingDay(L.listDay) ? L.listDay : capNextTradingDay(L.listDay));
  var guard = 0, out = null;
  while (d <= day && guard++ < 4000) {
    if (L.halt && d > L.halt.untilDay) {
      var h = L.halt; L.halt = null;
      capListedDisclose('复牌', '行无疆股票复牌公告',
        '停牌事项已披露（' + h.reason + '），公司股票自' + _capListedDateLabel(d) + '起复牌交易。',
        { day: capPrevTradingDay(d) });
    }
    _capListedReportDue(st, d - 1);
    _capListedSyncDividends(st, d - 1);
    /* 送转除权在当日行情生成前实施：昨收已复权，当日涨跌停按除权
     * 参考价算；停牌撞上除权日则顺延到复牌日，不在停牌中除权。 */
    if (L.bonusPlan && d >= L.bonusPlan.exDay) {
      if (_capListedIsHalted(L, d)) {
        L.bonusPlan.exDay = capNextTradingDay(d);
        L.bonusPlan.recordDay = capPrevTradingDay(L.bonusPlan.exDay);
      } else _capListedBonusImplement(st, L, d);
    }
    if (!_capListedIsHalted(L, d)) out = _capListedGenBar(st, d);
    if (d === day) break;
    d = capNextTradingDay(d);
  }
  return out;
}
function capListedTick() { // 日推进入口：补齐到今天的日线、到期报告、分红公告与质押预警
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return null;
  var day = capDay();
  /* 定增批文到期未发行先终止公告；限售批次到期解禁进流通并公告。
   * 停牌/定期报告窗口期不披露终止，解禁等复牌（不在停牌中上市流通） */
  if (L.placementPlan && day > L.placementPlan.expireDay
      && !_capListedIsHalted(L, day) && !_capListedSensitivePeriod())
    _capListedPlacementExpire(st, L);
  _capListedPlacementUnlockDue(st, L, day);
  /* 回购期限届满先结案公告再生成到期后行情，冲击进次一交易日；
   * 停牌/定期报告窗口期不披露，结案公告顺延到窗口结束（期间不可再实施） */
  if (L.buybackPlan && day > L.buybackPlan.expireDay
      && !_capListedIsHalted(L, day) && !_capListedSensitivePeriod())
    _capListedBuybackExpire(st, L);
  /* 可转债：批文到期终止、付息、强赎登记日结算、到期兑付。
   * 付息与兑付是到期义务，不因停牌/窗口期停付；终止公告等窗口结束 */
  _capListedCbTick(st, L, day);
  /* 送转实施公告提前发：预案后约7个交易日、除权日前披露登记日与除权日 */
  if (L.bonusPlan && !L.bonusPlan.implAnnounced && day < L.bonusPlan.exDay
      && day >= capAddTradingDays(L.bonusPlan.day, 7)) {
    L.bonusPlan.implAnnounced = true;
    capListedDisclose('送转', '行无疆利润分配及资本公积转增股本实施公告',
      '股东大会已审议通过送转股方案：每10股转增 ' + L.bonusPlan.convPer10
      + ' 股、送红股 ' + L.bonusPlan.bonusPer10 + ' 股，股权登记日 '
      + _capListedDateLabel(L.bonusPlan.recordDay) + '，除权日 '
      + _capListedDateLabel(L.bonusPlan.exDay)
      + '，新增股份于除权日上市流通（限售股送转所得仍在限售期内）。',
      { shock: 0, day: day });
  }
  /* 除权日已过但行情早已生成到除权日之后（旧档/快进漏接）：当场补实施，
   * 历史K线整段前复权，市值与成本账仍对得上 */
  if (L.bonusPlan && day >= L.bonusPlan.exDay && L.lastBarDay >= L.bonusPlan.exDay
      && !_capListedIsHalted(L, L.bonusPlan.exDay))
    _capListedBonusImplement(st, L, L.bonusPlan.exDay);
  var target = capIsTradingDay(day) ? day : capPrevTradingDay(day);
  var bar = target >= L.listDay ? capListedDaily(st, target) : null;
  _capListedReportDue(st, day);
  _capListedSyncDividends(st, day);
  _capListedPledgeWarnCheck(st, day);
  _capListedCreditTick(st, day);
  return bar;
}

/* ================= 5. K线数据 / 分时 / 指标 ================= */
function _capListedMinutePoints(bar) { // 当日分时点由日线确定性派生，终点合收盘
  var rng = _capListedRng('min|' + bar.d);
  var mins = [];
  for (var m = 570; m <= 690; m++) mins.push(m);
  for (var m2 = 780; m2 <= 900; m2++) mins.push(m2);
  var steps = mins.length - 1, walk = [0], acc = 0;
  for (var i = 1; i <= steps; i++) { acc += (rng() - 0.5); walk.push(acc); }
  var weights = mins.map(function (min, idx) { return 0.6 + Math.abs(idx / steps - 0.5) * 1.6; }); // 量能两头大、中间小
  var wSum = weights.reduce(function (a, b) { return a + b; }, 0);
  var pts = [], amt = 0, vol = 0;
  mins.forEach(function (min, idx) {
    var t = idx / steps;
    var bridge = (walk[idx] - walk[steps] * t) / Math.sqrt(steps) * (bar.h - bar.l) * 0.55;
    var px = Math.round(_capClamp(bar.o + (bar.c - bar.o) * t + bridge, bar.l, bar.h));
    if (idx === steps) px = bar.c;
    /* 分时量能合计须等于日成交量，尾差落最后一分钟 */
    var v = idx === steps ? Math.max(0, bar.v - vol) : Math.round(bar.v * weights[idx] / wSum);
    vol += v; amt += v * px;
    pts.push({ min: min, priceC: px, avgC: vol > 0 ? Math.round(amt / vol) : px, v: v });
  });
  return pts;
}
function _capListedAggBars(bars, keyFn) {
  var out = [], cur = null, curKey = null;
  bars.forEach(function (b) {
    var k = keyFn(b.d);
    if (k !== curKey) { cur = { d: b.d, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v, amtC: b.amtC }; out.push(cur); curKey = k; }
    else { cur.d = b.d; cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.amtC += b.amtC; }
  });
  return out;
}
function capListedBars(period, n) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return [];
  capListedTick();
  period = period || 'day';
  var bars = L.bars.slice();
  if (!bars.length) return [];
  if (period === 'fenshi') return _capListedMinutePoints(bars[bars.length - 1]);
  if (period === '5day') {
    var out5 = [];
    bars.slice(-5).forEach(function (b) {
      _capListedMinutePoints(b).forEach(function (p) { out5.push({ d: b.d, min: p.min, priceC: p.priceC, avgC: p.avgC, v: p.v }); });
    });
    return out5;
  }
  if (period === '15m' || period === '30m' || period === '60m') {
    var span = parseInt(period, 10), outM = [];
    bars.slice(-10).forEach(function (b) {
      var pts = _capListedMinutePoints(b), bucket = null, bucketStart = null;
      pts.forEach(function (p) {
        var tradeIdx = p.min <= 690 ? p.min - 570 : 120 + (p.min - 780);
        var bk = Math.floor(tradeIdx / span);
        if (bk !== bucketStart) {
          bucket = { d: b.d, min: p.min, o: p.priceC, h: p.priceC, l: p.priceC, c: p.priceC, v: p.v };
          outM.push(bucket); bucketStart = bk;
        } else {
          bucket.h = Math.max(bucket.h, p.priceC); bucket.l = Math.min(bucket.l, p.priceC);
          bucket.c = p.priceC; bucket.v += p.v;
        }
      });
    });
    return n ? outM.slice(-n) : outM;
  }
  var agg = bars;
  if (period === 'week') agg = _capListedAggBars(bars, function (d) {
    var dt = capDate(d); var dow = (dt.getDay() + 6) % 7;
    return dt.getFullYear() + '-' + Math.floor((dt - new Date(dt.getFullYear(), 0, 1)) / 604800000) + '-' + (d - dow);
  });
  else if (period === 'month') agg = _capListedAggBars(bars, function (d) {
    var dt = capDate(d); return dt.getFullYear() + '-' + dt.getMonth();
  });
  else if (period === 'quarter') agg = _capListedAggBars(bars, function (d) {
    var dt = capDate(d); return dt.getFullYear() + 'Q' + Math.floor(dt.getMonth() / 3);
  });
  return n ? agg.slice(-n) : agg;
}
function _capListedCloses(input) {
  if (Array.isArray(input)) return input.map(function (x) { return typeof x === 'number' ? x : (x && x.c) || 0; });
  return capListedBars('day').map(function (b) { return b.c; });
}
function capListedMA(input, period) { // 返回与输入等长数组，不足周期为 null
  var closes = _capListedCloses(input);
  period = Math.max(1, _capListedInt(period, 5));
  var out = [], sum = 0;
  closes.forEach(function (c, i) {
    sum += c; if (i >= period) sum -= closes[i - period];
    out.push(i >= period - 1 ? Math.round(sum / period) : null);
  });
  return out;
}
function capListedMACD(input) { // EMA12/26，DEA 为 DIF 的 9 日 EMA，柱 = 2×(DIF-DEA)
  var closes = _capListedCloses(input);
  var dif = [], dea = [], bar = [], e12 = null, e26 = null, d9 = null;
  closes.forEach(function (c) {
    e12 = e12 == null ? c : e12 + (c - e12) * 2 / 13;
    e26 = e26 == null ? c : e26 + (c - e26) * 2 / 27;
    var d = e12 - e26;
    d9 = d9 == null ? d : d9 + (d - d9) * 2 / 10;
    dif.push(Math.round(d * 100) / 100); dea.push(Math.round(d9 * 100) / 100);
    bar.push(Math.round(2 * (d - d9) * 100) / 100);
  });
  return { dif: dif, dea: dea, bar: bar };
}

/* ================= 4. 行情报价（全部读真实账，缺数标暂缺） ================= */
function _capListedLastPriceC(st) {
  var L = st.listed;
  if (!L.bars.length) return _capListedAdjIssueC(L);
  var bar = L.bars[L.bars.length - 1], day = capDay();
  if (bar.d === day && capIsTradingDay(day) && typeof capIsMarketOpen === 'function'
      && capIsMarketOpen(day, capMin()) && !_capListedIsHalted(L, day)) {
    var pts = _capListedMinutePoints(bar);
    var min = capMin(), px = bar.o;
    pts.forEach(function (p) { if (p.min <= min) px = p.priceC; });
    return px;
  }
  return bar.c;
}
function _capListedIndices() { // 指数读现有标的池真实行情，不编数
  var out = [], st = capState();
  [['000300.SH', '沪深300'], ['000001.SH', '上证指数'], ['399001.SZ', '深证成指'], ['399006.SZ', '创业板指']].forEach(function (x) {
    var inst = st.inst && st.inst[x[0]];
    if (inst && inst.lastCloseC) out.push({ name: x[1], val: Math.round(inst.lastCloseC) / 100,
      chgPct: inst.prevCloseC ? Math.round((inst.lastCloseC / inst.prevCloseC - 1) * 10000) / 100 : 0 });
  });
  return out;
}
function capListedQuote() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { listed: false, note: capListedStatus().note };
  capListedTick();
  var bar = L.bars.length ? L.bars[L.bars.length - 1] : null;
  var prevCloseC = bar ? bar.prevCloseC : _capListedAdjIssueC(L);
  var priceC = _capListedLastPriceC(st);
  var fin = _capListedFin();
  var missing = [];
  var epsC = L.sharesTotal > 0 ? fin.net12C / L.sharesTotal : 0;
  var pe = (fin.net12C > 0 && epsC > 0) ? Math.round(priceC / epsC * 100) / 100 : null;
  if (pe == null) missing.push('市盈率（近12月净利润未转正）');
  var ps = fin.rev12C > 0 ? Math.round(priceC * L.sharesTotal / fin.rev12C * 100) / 100 : null;
  if (ps == null) missing.push('市销率（近12月营收暂缺）');
  /* 每股净资产/净资产收益率/资产负债率：现有账目无完整资产负债表口径，标暂缺不编 */
  var bvpsC = null, pb = null, roe = null, debtRatio = null;
  try {
    if (GAME.sel && typeof GAME.sel.finNetAssetsC === 'function') {
      var na = GAME.sel.finNetAssetsC();
      if (na > 0) { bvpsC = Math.round(na / L.sharesTotal); pb = Math.round(priceC / bvpsC * 100) / 100;
        roe = fin.net12C ? Math.round(fin.net12C / na * 10000) / 100 : null; }
    }
    if (GAME.sel && typeof GAME.sel.finDebtRatio === 'function') debtRatio = GAME.sel.finDebtRatio();
  } catch (e) {}
  if (pb == null) missing.push('市净率/每股净资产（净资产账目暂缺）');
  if (roe == null) missing.push('净资产收益率（净资产账目暂缺）');
  if (debtRatio == null) missing.push('资产负债率（负债总账暂缺）');
  var knownLiabC = ((st.accounts.corp && st.accounts.corp.bondLiabC) || 0)
    + (st.payablesC || 0) + (st.taxPayableC || 0);
  var dps12C = 0;
  L.divHist.forEach(function (x) { var age = capDay() - x.day; if (age >= 0 && age <= 365) dps12C += x.dpsC; });
  var prev5 = L.bars.slice(-6, -1);
  var avgV5 = prev5.length ? prev5.reduce(function (s, b) { return s + b.v; }, 0) / prev5.length : 0;
  var founderShares = _capListedFounderShares(st);
  var halted = _capListedIsHalted(L, capDay());
  var tradingState = capDay() < L.listDay ? '待挂牌（' + _capListedDateLabel(L.listDay) + '起交易）'
    : halted ? '停牌中'
    : !capIsTradingDay(capDay()) ? '休市'
    : (typeof capIsMarketOpen === 'function' && capIsMarketOpen(capDay(), capMin())) ? '交易中'
    : capMin() < 570 ? '未开盘' : capMin() < 780 ? '午间休市' : '已收盘';
  return {
    listed: true, code: L.code, name: L.name, board: CAP_LISTED_PARAMS.boardName,
    day: bar ? bar.d : L.listDay, dateLabel: _capListedDateLabel(bar ? bar.d : L.listDay),
    halted: halted, haltReason: halted ? L.halt.reason : '', tradingState: tradingState,
    priceC: priceC, prevCloseC: prevCloseC,
    changeC: priceC - prevCloseC,
    changePct: prevCloseC > 0 ? Math.round((priceC / prevCloseC - 1) * 10000) / 100 : 0,
    openC: bar ? bar.o : _capListedAdjIssueC(L), highC: bar ? bar.h : _capListedAdjIssueC(L), lowC: bar ? bar.l : _capListedAdjIssueC(L),
    avgC: bar && bar.v > 0 ? Math.round(bar.amtC / bar.v) : priceC,
    limitUpC: bar ? bar.limitUpC : Math.round(prevCloseC * (1 + CAP_LISTED_PARAMS.firstDayUpPct)),
    limitDownC: bar ? bar.limitDownC : Math.round(prevCloseC * (1 + CAP_LISTED_PARAMS.firstDayDownPct)),
    nextLimitUpC: Math.round((bar ? bar.c : prevCloseC) * (1 + (bar ? CAP_LISTED_PARAMS.limitPct : CAP_LISTED_PARAMS.firstDayUpPct))),
    nextLimitDownC: Math.round((bar ? bar.c : prevCloseC) * (1 + (bar ? -CAP_LISTED_PARAMS.limitPct : CAP_LISTED_PARAMS.firstDayDownPct))),
    volume: bar ? bar.v : 0, amountC: bar ? bar.amtC : 0,
    turnoverPct: bar ? Math.round(bar.turnover * 10000) / 100 : 0,
    amplitudePct: bar && prevCloseC > 0 ? Math.round((bar.h - bar.l) / prevCloseC * 10000) / 100 : 0,
    volumeRatio: (bar && avgV5 > 0) ? Math.round(bar.v / avgV5 * 100) / 100 : null,
    sharesTotal: L.sharesTotal, sharesFloat: L.sharesFloat,
    marketCapC: priceC * L.sharesTotal, floatMarketCapC: priceC * L.sharesFloat,
    issuePriceC: L.issuePriceC, adjIssuePriceC: _capListedAdjIssueC(L), listDay: L.listDay,
    epsC: Math.round(epsC), peTTM: pe, pb: pb, bvpsC: bvpsC, psTTM: ps, roePct: roe,
    divYieldPct: priceC > 0 ? Math.round(dps12C / priceC * 10000) / 100 : 0,
    dps12C: dps12C, debtRatioPct: debtRatio, knownLiabC: knownLiabC,
    cashC: (typeof capCompanyCashYuan === 'function' ? capCompanyCashYuan() : 0) * 100,
    rev12C: fin.rev12C, net12C: fin.net12C, finMonths: fin.months,
    pledgePctOfTotal: L.sharesTotal > 0 ? Math.round(L.pledge.shares / L.sharesTotal * 10000) / 100 : 0,
    pledgePctOfFounder: founderShares > 0 ? Math.round(L.pledge.shares / founderShares * 10000) / 100 : 0,
    anchorC: _capListedAnchorC(st), missing: missing,
    /* 界面口径别名（与 listed-ui.js 契约一致，同一批数不另算） */
    chgC: priceC - prevCloseC, chgPct: prevCloseC > 0 ? Math.round((priceC / prevCloseC - 1) * 10000) / 100 : 0,
    volShares: bar ? bar.v : 0, amtC: bar ? bar.amtC : 0,
    ampPct: bar && prevCloseC > 0 ? Math.round((bar.h - bar.l) / prevCloseC * 10000) / 100 : 0,
    volRatio: (bar && avgV5 > 0) ? Math.round(bar.v / avgV5 * 100) / 100 : null,
    mktCapC: priceC * L.sharesTotal, floatCapC: priceC * L.sharesFloat,
    pe: pe, ps: ps,
    pledgePct: L.sharesTotal > 0 ? Math.round(L.pledge.shares / L.sharesTotal * 10000) / 100 : 0,
    indices: _capListedIndices(),
    ruleNote: '主板每日涨跌幅 ±10%（上市首日 +44%/-36%，盘中临停简化为全日封顶），当日买入次日才可卖出',
  };
}

/* ================= 6. 前十大股东 ================= */
function _capListedInstShares(inst, day, listDay) { // 机构持仓随日小幅演算，有界
  var span = Math.max(0, Math.floor((day - listDay) / 30));
  var rng = _capListedRng('inst|' + inst.name + '|' + span);
  var factor = _capClamp(1 + (rng() - 0.52) * 0.35, 0.45, 1.30);
  return Math.round(inst.shares0 * factor);
}
function capListedTopHolders() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return [];
  var day = capDay(), total = L.sharesTotal;
  var rows = [];
  var labels = { founderPct: '创始人（控股股东）', familyPct: '家族持股', platformPct: '员工持股平台',
    investorPct: '早期投资人', employeePct: '员工行权持股', esop2Pct: '二期员工持股',
    bondholderPct: '可转债转股股东', treasuryPct: '库存股',
    placementPct: '定向增发认购股东' };
  Object.keys(labels).forEach(function (k) {
    var pct = _capClamp(_capListedNum(st.equityStruct[k], 0), 0, 100);
    if (pct > 0) rows.push({ name: labels[k], shares: Math.round(total * pct / 100), pct: Math.round(pct * 100) / 100,
      changeShares: 0, kind: '上市前股东',
      lockNote: k === 'founderPct' || k === 'familyPct' ? '限售36个月'
        : k === 'platformPct' || k === 'esop2Pct' ? '限售12个月' : k === 'investorPct' ? '限售12个月'
        : k === 'placementPct' && (L.placementLocks || []).some(function (x) {
            return !x.released && x.holder !== '创始人'; }) ? '认购股份限售中' : '' });
  });
  var instTotal = 0;
  L.institutions.forEach(function (inst) {
    var now = _capListedInstShares(inst, day, L.listDay);
    var before = _capListedInstShares(inst, Math.max(L.listDay, day - 90), L.listDay);
    instTotal += now;
    rows.push({ name: inst.name, shares: now, pct: Math.round(now / total * 10000) / 100,
      changeShares: now - before, kind: '机构股东', lockNote: '' });
  });
  var publicShares = Math.max(0, L.sharesFloat - instTotal);
  rows.push({ name: '公众股东（散户合计）', shares: publicShares,
    pct: Math.round(publicShares / total * 10000) / 100, changeShares: 0, kind: '流通股', lockNote: '' });
  rows.sort(function (a, b) { return b.shares - a.shares; });
  return rows.slice(0, 10).map(function (r, i) { r.rank = i + 1; return r; });
}

/* ================= 8. 大宗交易与主力资金 ================= */
function capListedBlockTrades(days) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return [];
  capListedTick();
  var out = [];
  L.bars.slice(-(days || 10)).forEach(function (b) {
    var rng = _capListedRng('block|' + b.d);
    var n = b.v > L.sharesFloat * 0.03 ? 1 + Math.floor(rng() * 3) : (rng() < 0.35 ? 1 : 0);
    for (var i = 0; i < n; i++) {
      var prem = _capClamp((rng() - 0.55) * 0.24, -CAP_LISTED_PARAMS.blockTradeBandPct / 100, CAP_LISTED_PARAMS.blockTradeBandPct / 100);
      var priceC = Math.max(1, Math.round(b.prevCloseC * (1 + prem)));
      var qty = Math.max(10000, Math.round(b.v * (0.04 + rng() * 0.10) / 100) * 100);
      out.push({ day: b.d, dateLabel: _capListedDateLabel(b.d), priceC: priceC,
        premiumPct: Math.round(prem * 10000) / 100, qty: qty, amountC: priceC * qty,
        buyer: ['机构专用席位', '基金公司席位', '证券营业部'][Math.floor(rng() * 3)],
        seller: ['机构专用席位', '证券营业部', '大宗交易专用席位'][Math.floor(rng() * 3)] });
    }
  });
  return out.reverse();
}
function capListedFundFlow() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return null;
  capListedTick();
  var bar = L.bars.length ? L.bars[L.bars.length - 1] : null;
  if (!bar) return null;
  var ret = bar.prevCloseC > 0 ? bar.c / bar.prevCloseC - 1 : 0;
  var rng = _capListedRng('flow|' + bar.d);
  var netRatio = _capClamp(ret * 6 + (rng() - 0.5) * 0.06, -0.35, 0.35);
  var mainNetC = Math.round(bar.amtC * netRatio);
  var xl = Math.round(mainNetC * 0.62), lg = mainNetC - xl;
  var md = Math.round(-mainNetC * 0.55), sm = -mainNetC - md;
  return { day: bar.d, dateLabel: _capListedDateLabel(bar.d), amountC: bar.amtC,
    mainNetC: mainNetC, mainNetPct: Math.round(netRatio * 10000) / 100,
    superLargeNetC: xl, largeNetC: lg, mediumNetC: md, smallNetC: sm,
    note: '主力资金按当日成交结构与涨跌方向估算，超大单+大单为主力，中单+小单为散户' };
}

/* ================= 9. IR / 合规日程 ================= */
function capListedCalendar() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return [];
  var day = capDay(), dt = capDate(day), y = dt.getFullYear();
  var out = [];
  function push(d, kind, title, note) {
    if (d == null) return;
    out.push({ day: d, dateLabel: _capListedDateLabel(d), kind: kind, title: title,
      note: note || '', daysLeft: d - day, past: d < day });
  }
  function dayOf(year, m, d) {
    return day + Math.round((new Date(year, m - 1, d) - new Date(dt.getFullYear(), dt.getMonth(), dt.getDate())) / 86400000);
  }
  [y, y + 1].forEach(function (yy) {
    push(dayOf(yy, 4, 30), '定期报告', (yy - 1) + '年年度报告披露截止', '年报与一季报最迟4月30日披露');
    push(dayOf(yy, 4, 30), '定期报告', yy + '年第一季度报告披露截止', '');
    push(dayOf(yy, 6, 30), '股东大会', yy + '年年度股东大会召开截止', '年度股东大会在上一会计年度结束后6个月内召开');
    push(dayOf(yy, 8, 31), '定期报告', yy + '年半年度报告披露截止', '半年报最迟8月31日披露');
    push(dayOf(yy, 10, 31), '定期报告', yy + '年第三季度报告披露截止', '三季报最迟10月31日披露');
  });
  push(L.listDay + CAP_LISTED_PARAMS.platformLockDays, '解禁', '员工持股平台限售股解禁', '上市满12个月，平台持股可上市流通');
  push(L.listDay + CAP_LISTED_PARAMS.investorLockDays, '解禁', '早期投资人限售股解禁', '上市满12个月');
  push(L.listDay + CAP_LISTED_PARAMS.founderLockDays, '解禁', '创始人限售股解禁', '控股股东限售36个月，解禁后减持仍须预披露并受额度限制');
  L.divHist.forEach(function (x) {
    if (x.exDay >= day - 30) push(x.exDay, '分红除权', '现金分红除权除息日', '每股派 ' + capPriceC(x.dpsC) + ' 元');
  });
  if (L.bonusPlan) {
    push(L.bonusPlan.recordDay, '送转', '送转股股权登记日',
      '每10股转增 ' + L.bonusPlan.convPer10 + ' 股、送红股 ' + L.bonusPlan.bonusPer10 + ' 股，登记日在册股东得股');
    push(L.bonusPlan.exDay, '送转', '送转股除权日', '新增股份上市流通，股价按送转比例除权');
  }
  (L.bonusHist || []).forEach(function (x) {
    if (x.exDay >= day - 30) push(x.exDay, '送转', '送转股已除权',
      '每10股转增 ' + x.convPer10 + ' 股、送红股 ' + x.bonusPer10 + ' 股，总股本增至 '
      + x.sharesAfter.toLocaleString() + ' 股');
  });
  if (L.buybackPlan) push(L.buybackPlan.expireDay, '回购', '股份回购期限届满',
    '回购金额 ' + capMoneyC(L.buybackPlan.amountLowC) + '–' + capMoneyC(L.buybackPlan.amountHighC)
    + '，已回购注销 ' + (L.buybackPlan.cumShares || 0).toLocaleString() + ' 股、'
    + capMoneyC(L.buybackPlan.cumGrossC || 0) + '，回购股份用于注销');
  if (L.placementPlan) {
    push(L.placementPlan.issueFromDay, '定增', '定向增发可发行缴款',
      '发行 ' + L.placementPlan.shares.toLocaleString() + ' 股×'
      + capPriceC(L.placementPlan.priceC) + ' 元，募资用于' + L.placementPlan.purpose);
    push(L.placementPlan.expireDay, '定增', '定向增发批文到期',
      '逾期未发行，方案终止并公告');
  }
  (L.placementLocks || []).forEach(function (x) {
    if (!x.released) push(x.unlockDay, '解禁', '定向增发限售股解禁',
      x.holder + '认购的 ' + x.shares.toLocaleString() + ' 股上市流通');
  });
  if (L.halt) push(L.halt.untilDay, '停牌', '停牌预计结束', L.halt.reason);
  return out.filter(function (x) { return x.day >= day - 30; })
    .sort(function (a, b) { return a.day - b.day; }).slice(0, 24);
}

/* ================= 10. 创始人私人银行 / 质押 ================= */
function _capListedFounderShares(st) {
  var L = st.listed;
  if (!_capListedIsListed(st)) return 0;
  /* 持股比例越界（坏数据写成 200% 或负数）钳回 0–100：
   * 持股不超过总股本，市值与授信额度不虚增 */
  return Math.round(L.sharesTotal
    * _capClamp(_capListedNum(st.equityStruct.founderPct, 0), 0, 100) / 100);
}
/* 创始人定增认购限售股（18个月）：限售期内不能卖，减持可卖股数
 * 单一出口在这里——总持股扣质押、再扣未解禁的定增认购股，
 * 预披露、成交、质押给减持计划留股共用这一处。 */
function _capListedFounderPlacementLockedShares(L) {
  return (L.placementLocks || []).reduce(function (s, x) {
    return s + (x && x.holder === '创始人' && !x.released ? (x.shares || 0) : 0);
  }, 0);
}
function _capListedFounderSellableShares(st, L) {
  return Math.max(0, _capListedFounderShares(st) - (L.pledge.shares || 0)
    - _capListedFounderPlacementLockedShares(L));
}
function _capListedTrustC() {
  try { return Math.max(0, _capListedInt(GAME.state.founderLife.legacy.trust.balanceC, 0)); } catch (e) { return 0; }
}
function _capListedPersonalAssetsC() { // 私人资产与欠款：已售/租入的不算自己的，欠款要扣
  try {
    var fl = GAME.state.founderLife;
    if (fl && Array.isArray(fl.assets)) {
      var assetsC = fl.assets.reduce(function (sum, a) {
        if (!a || (a.status !== '持有' && a.status !== '出售中')) return sum;
        return sum + Math.max(0, _capListedInt(a.valueC != null ? a.valueC : a.priceC, 0));
      }, 0);
      var debtC = Array.isArray(fl.debts) ? fl.debts.reduce(function (sum, d) {
        return sum + Math.max(0, _capListedInt(d && d.balanceC, 0));
      }, 0) : 0;
      return { assetsC: assetsC, debtC: debtC };
    }
  } catch (e) {}
  try { // 个人生活账还没落键时读种子视图（自住房/车/房贷），与个人财务页同一口径
    if (typeof fdrOverview === 'function') {
      var ov = fdrOverview();
      if (ov && typeof ov.assetsValueYuan === 'number')
        return { assetsC: Math.round(ov.assetsValueYuan * 100), debtC: Math.round((ov.debtYuan || 0) * 100) };
    }
  } catch (e) {}
  return { assetsC: null, debtC: 0 };
}
function _capListedSensitivePeriod() { // 定期报告披露前窗口期（年报/半年报前30日、季报前10日不得买卖本公司股票）
  var day = capDay(), dt = capDate(day), y = dt.getFullYear();
  var wins = [];
  [y, y + 1].forEach(function (yy) {
    [[4, 30, 30, '年报/一季报'], [8, 31, 30, '半年报'], [10, 31, 10, '三季报']].forEach(function (w) {
      var end = day + Math.round((new Date(yy, w[0] - 1, w[1]) - new Date(dt.getFullYear(), dt.getMonth(), dt.getDate())) / 86400000);
      wins.push({ from: end - w[2], to: end, label: w[3] });
    });
  });
  for (var i = 0; i < wins.length; i++)
    if (day >= wins[i].from && day <= wins[i].to) return wins[i];
  return null;
}
function capFounderBank() {
  var st = capState(), L = capListedNormalize(st);
  var nw = (typeof capFounderNetWorthC === 'function') ? capFounderNetWorthC(st)
    : { bankC: st.accounts.founder.bankC, secCashC: 0, posValueC: 0, equityValueC: 0, netC: st.accounts.founder.bankC };
  var listed = _capListedIsListed(st);
  var priceC = listed ? _capListedLastPriceC(st) : 0;
  var founderShares = _capListedFounderShares(st);
  var equityMktC = listed ? founderShares * priceC : nw.equityValueC; // 上市后按市值，未上市按估值口径，不双计
  var trustC = _capListedTrustC();
  var personal = _capListedPersonalAssetsC();
  var otherC = personal.assetsC, personalDebtC = personal.debtC;
  /* 身家只读派生：股权按市值、现金/证券/信托/私人资产相加，
   * 质押融资与个人欠款是负债必须扣——借来的钱进账不等于身家涨了。 */
  var creditDrawnC = _capListedCreditOutstanding(L);
  var creditAccruedC = (L.creditLoans || []).reduce(function (sum, x) { return sum + (x.accruedC || 0); }, 0);
  var totalC = nw.netC - nw.equityValueC + equityMktC + trustC + (otherC || 0)
    - L.pledge.loanC - personalDebtC - creditDrawnC; // creditDrawnC 已含已计利息，不双扣
  var day = capDay();
  var founderUnlockDay = listed ? L.listDay + CAP_LISTED_PARAMS.founderLockDays : null;
  var platformShares = listed ? Math.round(L.sharesTotal * _capClamp(_capListedNum(st.equityStruct.platformPct, 0), 0, 100) / 100) : 0;
  var optionShares = listed ? Math.round(L.sharesTotal * _capClamp(_capListedNum(st.equityStruct.optionPoolPct, 0), 0, 100) / 100) : 0;
  var sens = listed ? _capListedSensitivePeriod() : null;
  var locked = listed && day < founderUnlockDay;
  var placementLockedShares = listed
    ? Math.min(founderShares, _capListedFounderPlacementLockedShares(L)) : 0;
  var restrictedShares = locked ? founderShares : placementLockedShares;
  var sold90 = 0, soldAuction90 = 0, soldBlock90 = 0;
  L.reductions.forEach(function (r) {
    var age = day - r.day;
    if (age < 0 || age >= 90) return; // 任意连续90日窗口
    sold90 += r.shares || 0;
    if (r.method !== 'block') soldAuction90 += r.shares || 0;
    if (r.method !== 'auction') soldBlock90 += r.shares || 0;
  });
  var soldYear = 0, thisYear = capDate(day).getFullYear();
  L.reductions.forEach(function (r) {
    if (capDate(r.day).getFullYear() === thisYear) soldYear += r.shares || 0;
  });
  var annualQuotaShares = Math.floor((founderShares + soldYear)
    * CAP_LISTED_PARAMS.reduceExecAnnualPct / 100);
  var annualRemainingShares = Math.max(0, annualQuotaShares - soldYear);
  var planCanSell = !!(L.reducePlan && day >= L.reducePlan.sellFromDay
    && day <= (L.reducePlan.expireDay || L.reducePlan.sellFromDay + CAP_LISTED_PARAMS.reducePlanValidDays)
    && !locked && !sens && !_capListedIsHalted(L, day) && day >= L.listDay);
  var divByYear = {};
  (st.accounts.founder.divTaxHist || []).forEach(function (x) {
    var yy = capDate(x.day || day).getFullYear();
    if (!divByYear[yy]) divByYear[yy] = { year: yy, grossC: 0, taxC: 0, netC: 0, count: 0 };
    divByYear[yy].grossC += x.grossC || 0; divByYear[yy].taxC += x.taxC || 0;
    divByYear[yy].netC += (x.grossC || 0) - (x.taxC || 0); divByYear[yy].count++;
  });
  var alloc = [
    { label: listed ? '行无疆股权（市值）' : '行无疆股权（估值）', amountC: equityMktC },
    { label: '活期存款（个人银行账户）', amountC: nw.bankC },
    { label: '证券账户现金与持仓', amountC: (nw.secCashC || 0) + (nw.posValueC || 0) },
    { label: '家族信托', amountC: trustC },
    { label: '大额存单/国债', amountC: 0, note: '尚未开立' },
    { label: '其他私人资产', amountC: otherC, note: otherC == null ? '暂缺' : '' },
    { label: '股权质押融资（负债）', amountC: -L.pledge.loanC },
    { label: '私人银行提款（负债）', amountC: -creditDrawnC },
    { label: '个人欠款（负债）', amountC: -personalDebtC },
  ];
  alloc.forEach(function (a) { a.pct = (a.amountC != null && totalC > 0) ? Math.round(a.amountC / totalC * 10000) / 100 : null; });
  var creditCapC = listed ? Math.round(equityMktC * CAP_LISTED_PARAMS.creditLinePct / 100) : 0;
  var creditApproved = !!(listed && L.creditApp && L.creditApp.expireDay >= day);
  var creditLimitC = creditApproved ? Math.min(L.creditApp.limitC, creditCapC) : null;
  /* 因果联动（v2.93）：质押跌破预警线，银行先收紧授信可用额一半；
   * 跌破平仓线，可用额冻结为零。只在 creditLineC 一处出口收紧，
   * 额度批复与质押占用照旧，不另记账、不双计；股价回升自动恢复。 */
  var _pledgeRiskNow = _capListedPledgeRisk(st);
  var creditRiskFactor = _pledgeRiskNow.level === 'liquid' ? 0
    : _pledgeRiskNow.level === 'warn' ? 0.5 : 1;
  var creditUsedC = L.pledge.loanC + creditDrawnC;
  var creditRate = listed ? _capListedCreditRate(st) : null;
  var creditPledgeOverdueC = L.pledge.overdueC || 0;
  var creditOverdueC = (L.creditLoans || []).reduce(function (sum, x) { return sum + (x.dueC || 0); }, 0)
    + creditPledgeOverdueC;
  /* 追加担保超额与催告读数走单一出口；逾期未补足或已有逾期款时
   * 新提款冻结，可用额明示为零（补押抵超额不增加可提款额度）。 */
  var creditMargin = _capListedCreditMarginState(st, day);
  var creditMarginCallC = creditMargin.excessC;
  var creditFrozen = creditOverdueC > 0 || creditMargin.frozen;
  var creditLineC = (creditApproved && !creditFrozen)
    ? _capListedCreditAvailableC(creditLimitC, L.pledge.loanC, creditDrawnC, creditRiskFactor) : 0;
  var creditMarginCall = creditMargin.call ? {
    sinceDay: creditMargin.call.sinceDay,
    sinceDateLabel: _capListedDateLabel(creditMargin.call.sinceDay),
    dueDay: creditMargin.call.dueDay,
    dueDateLabel: _capListedDateLabel(creditMargin.call.dueDay),
    cureTradingDays: CAP_LISTED_PARAMS.creditMarginCureTradingDays,
    amountC: creditMarginCallC, noticeC: creditMargin.call.noticeC,
    enforcedDay: creditMargin.call.enforcedDay || null,
    enforcedDateLabel: creditMargin.call.enforcedDay
      ? _capListedDateLabel(creditMargin.call.enforcedDay) : '',
    paidC: creditMargin.call.paidC || 0,
    shortfallC: creditMargin.call.shortfallC || 0,
    frozenNewDraws: creditFrozen,
    note: creditMarginCallC <= 0
      ? '占用已回到额度内，催告待银行解除'
      : creditMargin.call.shortfallC > 0
        ? '催告' + _capListedDateLabel(creditMargin.call.dueDay)
          + '到期未补足，银行已冻结新提款并按超额强制提前还款；个人账户不够，还差 '
          + capMoneyC(Math.max(creditMarginCallC, creditMargin.call.shortfallC))
          + ' 已转逾期，罚息按原利率上浮 50% 计，信用等级降到 D 级；'
          + '还款从个人账户出，绝不直接扣公司现金'
        : '占用超过随市值浮动的额度 ' + capMoneyC(creditMarginCallC)
          + '，请在' + _capListedDateLabel(creditMargin.call.dueDay)
          + '前补足（催告后 ' + CAP_LISTED_PARAMS.creditMarginCureTradingDays
          + ' 个交易日）：可以提前还款、追加担保质押，或等股价回升；'
          + '逾期未补足将冻结新提款，并按超额从个人账户强制提前还款'
          + '（不扣公司现金），个人账户不够的部分转逾期计罚息、信用等级降到 D 级',
  } : null;
  var _unpledgeFig = _capListedUnpledgeFigures(st, L, null);
  return {
    listed: listed, code: L.code || '', totalNetWorthC: totalC,
    pledge: { shares: _unpledgeFig.pledgedShares,
      collateralShares: _unpledgeFig.collateralShares,
      financingShares: _unpledgeFig.financingShares,
      loanC: _unpledgeFig.pledgeLoanC, overdueC: _unpledgeFig.pledgeOverdueC,
      priceC: _unpledgeFig.priceC, pledgedValueC: _unpledgeFig.pledgedValueC,
      coverageRatio: _unpledgeFig.coverageRatio,
      requiredShares: _unpledgeFig.requiredShares,
      maxUnpledgeShares: _unpledgeFig.maxUnpledgeShares,
      maxUnpledgeRawShares: _unpledgeFig.maxUnpledgeRawShares,
      repayableC: _unpledgeFig.pledgeLoanC,
      capacityC: Math.floor(_unpledgeFig.pledgedValueC * CAP_LISTED_PARAMS.pledgeRate),
      coverageHeadroomC: Math.floor(_unpledgeFig.pledgedValueC
        * CAP_LISTED_PARAMS.pledgeRate) - _unpledgeFig.pledgeLoanC,
      note: !listed ? '挂牌上市后才能质押股份'
        : _unpledgeFig.pledgedShares <= 0 ? '眼下没有质押股份'
        : '已质押 ' + _unpledgeFig.pledgedShares.toLocaleString() + ' 股'
          + (_unpledgeFig.collateralShares > 0
            ? '（含追加担保 ' + _unpledgeFig.collateralShares.toLocaleString() + ' 股）' : '')
          + '，眼下最多可解押 ' + _unpledgeFig.maxUnpledgeShares.toLocaleString() + ' 股'
          + (_unpledgeFig.pledgeLoanC > 0
            ? '；剩余质押市值按质押率 ' + (CAP_LISTED_PARAMS.pledgeRate * 100)
              + '% 须盖住质押融资 ' + capMoneyC(_unpledgeFig.pledgeLoanC)
            : '；质押融资已结清') },
    equityValueC: equityMktC, bankC: nw.bankC, secCashC: nw.secCashC, secPosValueC: nw.posValueC,
    trustC: trustC, otherAssetsC: otherC, personalDebtC: personalDebtC, pledgeLoanC: L.pledge.loanC,
    pledgeRisk: _pledgeRiskNow,
    holding: listed ? {
      shares: founderShares, pct: Math.round(_capClamp(_capListedNum(st.equityStruct.founderPct, 0), 0, 100) * 100) / 100,
      priceC: priceC, marketValueC: equityMktC,
      restrictedShares: restrictedShares,
      placementLockedShares: placementLockedShares,
      sellableShares: _capListedFounderSellableShares(st, L),
      floatShares: founderShares - restrictedShares,
      unlockDay: founderUnlockDay, unlockDateLabel: _capListedDateLabel(founderUnlockDay),
      lockNote: locked ? '发起人股限售36个月，' + _capListedDateLabel(founderUnlockDay) + '解禁'
        : placementLockedShares > 0 ? '发起人股限售已解除，定向增发认购的 '
          + placementLockedShares.toLocaleString() + ' 股还在18个月限售期内，不能卖'
        : '限售已解除',
      platformShares: platformShares,
      platformUnlockDateLabel: _capListedDateLabel(L.listDay + CAP_LISTED_PARAMS.platformLockDays),
      optionPoolShares: optionShares,
      pledgedShares: L.pledge.shares, pledgeLoanC: L.pledge.loanC,
    } : null,
    costBasis: listed ? _capListedCostSummary(st, L) : null, // 未上市没有成本账，不假装有
    allocation: alloc,
    divTaxByYear: Object.keys(divByYear).sort().map(function (k) { return divByYear[k]; }),
    reduction: listed ? {
      canReduce: day >= L.listDay && !locked && !sens && !_capListedIsHalted(L, day),
      reason: day < L.listDay ? '还没到挂牌交易日'
        : locked ? '限售期内不能减持，' + _capListedDateLabel(founderUnlockDay) + '解禁'
        : sens ? '正处' + sens.label + '披露前窗口期，窗口期内不能买卖本公司股票'
        : _capListedIsHalted(L, day) ? '股票停牌中' : '窗口开放',
      sensitivePeriod: sens ? sens.label : '',
      auctionQuota90dShares: Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceAuction90dPct / 100),
      blockQuota90dShares: Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceBlock90dPct / 100),
      sold90dShares: sold90, soldAuction90dShares: soldAuction90, soldBlock90dShares: soldBlock90,
      soldYearShares: soldYear, annualQuotaShares: annualQuotaShares,
      annualRemainingShares: annualRemainingShares,
      placementLockedShares: placementLockedShares,
      sellableShares: _capListedFounderSellableShares(st, L),
      remainingAuctionShares: Math.max(0, Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceAuction90dPct / 100) - soldAuction90),
      remainingBlockShares: Math.max(0, Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceBlock90dPct / 100) - soldBlock90),
      plan: L.reducePlan ? { shares: L.reducePlan.shares, method: L.reducePlan.method,
        day: L.reducePlan.day, dateLabel: _capListedDateLabel(L.reducePlan.day),
        sellFromDay: L.reducePlan.sellFromDay, sellFromDateLabel: _capListedDateLabel(L.reducePlan.sellFromDay),
        expireDay: L.reducePlan.expireDay, expireDateLabel: _capListedDateLabel(L.reducePlan.expireDay),
        soldShares: L.reducePlan.soldShares || 0,
        remainingShares: Math.max(0, L.reducePlan.shares - (L.reducePlan.soldShares || 0)),
        canSellNow: planCanSell } : null,
      execNote: '成交按当日股价，扣佣金、印花税、过户费；先卖最早取得的股份、成本逐批核销，限售股转让所得按 20% 缴个人所得税，税后净额进个人账户；大宗交易受让方 6 个月内不得转让',
      preDiscloseNote: '减持计划须提前 ' + CAP_LISTED_PARAMS.reducePreDiscloseTradingDays
        + ' 个交易日预披露；集中竞价任意连续90日不超过总股本1%，大宗交易不超过2%',
    } : { canReduce: false, reason: '公司还没挂牌上市，股份不能在二级市场减持' },
    credit: {
      approved: creditApproved, creditLineC: creditLineC, availableC: creditLineC,
      riskFactor: creditRiskFactor,
      limitC: creditLimitC, approvedLimitC: L.creditApp ? L.creditApp.limitC : null, usedC: creditUsedC,
      pledgeUsedC: L.pledge.loanC, drawnC: creditDrawnC, accruedC: creditAccruedC,
      overdueC: creditOverdueC, pledgeOverdueC: creditPledgeOverdueC,
      marginCallC: creditMarginCallC, marginCall: creditMarginCall,
      collateralShares: creditMargin.collateralShares,
      collateralCreditC: creditMargin.collateralCreditC,
      frozenNewDraws: creditFrozen, rateQuote: creditRate,
      loans: (L.creditLoans || []).map(function (x) {
        return { id: x.id, day: x.day, dateLabel: _capListedDateLabel(x.day),
          principalC: x.principalC, balanceC: x.balanceC, accruedC: x.accruedC, dueC: x.dueC,
          owedC: x.balanceC + x.accruedC + x.dueC, paidC: x.paidC || 0,
          ratePct: Math.round(x.rateAnnual * 10000) / 100, grade: x.grade,
          termMonths: x.termMonths, maturityDay: x.maturityDay,
          maturityDateLabel: _capListedDateLabel(x.maturityDay),
          nextInterestDay: x.nextInterestDay,
          nextInterestDateLabel: _capListedDateLabel(x.nextInterestDay),
          monthlyInterestC: Math.round(x.balanceC * x.rateAnnual * 30 / 365),
          status: x.status };
      }),
      capC: creditCapC,
      appliedDay: L.creditApp ? L.creditApp.day : null,
      expireDay: L.creditApp ? L.creditApp.expireDay : null,
      expireDateLabel: L.creditApp ? _capListedDateLabel(L.creditApp.expireDay) : '',
      note: !listed ? '挂牌上市后按持股市值核定授信额度'
        : creditApproved ? '授信额度按持股市值 ' + CAP_LISTED_PARAMS.creditLinePct + '% 核定并随市值浮动，已扣质押融资 ' + capMoneyC(L.pledge.loanC)
          + (creditDrawnC > 0 ? ' 与已提款 ' + capMoneyC(creditDrawnC) : '')
          + (creditMarginCallC > 0 ? '；占用已超过随市值浮动的额度，银行催告追加担保或提前还款 '
            + capMoneyC(creditMarginCallC)
            + (creditMarginCall ? '，请在' + creditMarginCall.dueDateLabel + '前补足' : '')
            + '，逾期未补足冻结新提款并按超额从个人账户强制提前还款（不扣公司现金）' : '')
          + (creditOverdueC > 0 ? '；有 ' + capMoneyC(creditOverdueC) + ' 已逾期，罚息按原利率上浮 50% 计，信用等级降到 D 级' : '')
          + (creditRiskFactor === 0 ? '；质押已跌破平仓线，银行把授信可用额冻结为零，补押或还款、股价回升后恢复'
            : creditRiskFactor < 1 ? '；质押已跌破预警线，银行先把授信可用额收紧一半，股价回升后恢复' : '')
          + '；额度用到 ' + _capListedDateLabel(L.creditApp.expireDay)
        : '还没批授信额度，申请后银行按持股市值 ' + CAP_LISTED_PARAMS.creditLinePct + '% 核定（当前市值可核约 ' + capMoneyC(Math.max(0, creditCapC - L.pledge.loanC)) + '）',
      familyOffice: trustC > 0 ? '家族信托已设立，家族办公室可统筹信托、税务与传承安排'
        : '家族信托尚未设立，设立后由家族办公室统筹资产与传承',
    },
    /* 界面口径别名（同一批数） */
    netWorthC: totalC, cashC: nw.bankC + (nw.secCashC || 0),
    pledgePct: founderShares > 0 ? Math.round(L.pledge.shares / founderShares * 10000) / 100 : 0,
    holdings: listed ? [
      { kind: '发起人股（限售）', shares: restrictedShares, valueC: restrictedShares * priceC, unlockDay: founderUnlockDay, status: restrictedShares > 0 ? '限售中' : '已解禁' },
      { kind: '流通股', shares: founderShares - restrictedShares, valueC: (founderShares - restrictedShares) * priceC, unlockDay: null, status: '可交易' },
      { kind: '员工持股平台', shares: platformShares, valueC: platformShares * priceC, unlockDay: L.listDay + CAP_LISTED_PARAMS.platformLockDays, status: day < L.listDay + CAP_LISTED_PARAMS.platformLockDays ? '限售中' : '已解禁' },
      { kind: '期权激励预留', shares: optionShares, valueC: optionShares * priceC, unlockDay: null, status: '分期归属中' },
    ] : [],
    dividends: (st.accounts.founder.divTaxHist || []).slice(-12).map(function (x) {
      var grossC = _capListedInt(x.grossC, 0), taxC = _capListedInt(x.taxC, 0);
      return { day: x.day, amtC: grossC - taxC, grossC: grossC, taxC: taxC, kind: x.kind || '公司分红', note: x.note || ((x.kind === '股息' ? '持股分红' : '公司分红') + '到账（税后）') };
    }),
    reduceWindow: listed ? { open: day >= L.listDay && !locked && !sens && !_capListedIsHalted(L, day),
      reason: locked ? '限售期内不能减持' : sens ? '披露前窗口期不能买卖' : '窗口开放',
      quotaShares: Math.max(0, Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceAuction90dPct / 100) - soldAuction90),
      blockQuotaShares: Math.max(0, Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceBlock90dPct / 100) - soldBlock90),
      annualRemainingShares: annualRemainingShares, soldYearShares: soldYear,
      plan: L.reducePlan ? { shares: L.reducePlan.shares, method: L.reducePlan.method,
        sellFromDay: L.reducePlan.sellFromDay, sellFromDateLabel: _capListedDateLabel(L.reducePlan.sellFromDay),
        expireDay: L.reducePlan.expireDay, expireDateLabel: _capListedDateLabel(L.reducePlan.expireDay),
        soldShares: L.reducePlan.soldShares || 0,
        remainingShares: Math.max(0, L.reducePlan.shares - (L.reducePlan.soldShares || 0)),
        canSellNow: planCanSell } : null }
      : { open: false, reason: '还没挂牌上市', quotaShares: 0, plan: null },
    familyOffice: { trustC: trustC, note: trustC > 0 ? '家族信托已设立' : '家族信托尚未设立' },
    note: '个人资金与公司账户严格分开：分红、薪酬、股权交易所得才进个人账户',
  };
}
function capFounderPledge(pct) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '公司还没挂牌上市，股份质押融资要等挂牌后' };
  pct = _capListedInputNum(pct);
  if (capDay() < L.listDay) return { ok: false, reason: '还没到挂牌交易日（' + _capListedDateLabel(L.listDay) + '），股份没有市价，质押融资办不了' };
  if (!(pct > 0 && pct <= 100)) return { ok: false, reason: '质押比例要在 0–100% 之间（按创始人持股计）' };
  if (_capListedIsHalted(L, capDay())) return { ok: false, reason: '股票停牌中，质押登记先等复牌' };
  var founderShares = _capListedFounderShares(st);
  var shares = Math.round(founderShares * pct / 100);
  var maxShares = Math.round(founderShares * CAP_LISTED_PARAMS.pledgeMaxOfHoldingPct / 100);
  if (L.pledge.shares + shares > maxShares)
    return { ok: false, reason: '累计质押不能超过创始人持股的 ' + CAP_LISTED_PARAMS.pledgeMaxOfHoldingPct
      + '%（已质押 ' + L.pledge.shares.toLocaleString() + ' 股，本次最多再质押 '
      + Math.max(0, maxShares - L.pledge.shares).toLocaleString() + ' 股）' };
  if (L.reducePlan && _capListedFounderSellableShares(st, L) - shares < L.reducePlan.shares - (L.reducePlan.soldShares || 0))
    return { ok: false, reason: '已预披露的减持计划还要留 ' + L.reducePlan.shares.toLocaleString() + ' 股没押出去的股份，这次质押会把计划的股份押掉' };
  var priceC = _capListedLastPriceC(st);
  var loanC = Math.round(shares * priceC * CAP_LISTED_PARAMS.pledgeRate);
  if (!(loanC > 0)) return { ok: false, reason: '按当前股价算不出融资额，先等行情恢复' };
  /* 已批授信时质押融资占用同一额度：先提款再质押也不能把占用顶穿额度 */
  if (L.creditApp && L.creditApp.expireDay >= capDay()) {
    var creditLimitC = Math.min(L.creditApp.limitC,
      Math.round(founderShares * priceC * CAP_LISTED_PARAMS.creditLinePct / 100));
    var creditUsedC = L.pledge.loanC + _capListedCreditOutstanding(L);
    if (creditUsedC + loanC > creditLimitC)
      return { ok: false, reason: '私人银行授信额度 ' + capMoneyC(creditLimitC)
        + ' 已被质押融资与提款占用 ' + capMoneyC(creditUsedC)
        + '，这次质押融资 ' + capMoneyC(loanC) + ' 会顶穿授信额度；先还一部分提款，或少押一些' };
  }
  st.accounts.founder.bankC += loanC; // 资金进个人账户，不进公司
  L.pledge.shares += shares; L.pledge.loanC += loanC; L.pledge.day = capDay();
  L.pledge.hist.push({ day: capDay(), shares: shares, loanC: loanC, priceC: priceC });
  if (L.pledge.hist.length > 60) L.pledge.hist.splice(0, L.pledge.hist.length - 60);
  try { _capLedger(st, 'founderBank', '质押融资', loanC,
    '质押 ' + shares.toLocaleString() + ' 股（质押率 ' + (CAP_LISTED_PARAMS.pledgeRate * 100) + '%），融资进个人账户', L.code); } catch (e) {}
  var totalPledgePct = Math.round(L.pledge.shares / founderShares * 10000) / 100;
  capListedDisclose('质押', '行无疆控股股东股份质押公告',
    '创始人本次质押 ' + shares.toLocaleString() + ' 股，累计质押占其持股 ' + totalPledgePct
    + '%、占公司总股本 ' + Math.round(L.pledge.shares / L.sharesTotal * 10000) / 100 + '%，融资 ' + capMoneyC(loanC) + '。');
  capEmit('pledge');
  var warnPriceC = L.pledge.shares > 0 ? Math.round(L.pledge.loanC * CAP_LISTED_PARAMS.pledgeWarnLine / L.pledge.shares) : 0;
  var liqPriceC = L.pledge.shares > 0 ? Math.round(L.pledge.loanC * CAP_LISTED_PARAMS.pledgeLiquidLine / L.pledge.shares) : 0;
  return { ok: true, shares: shares, loanC: loanC, priceC: priceC,
    totalPledgedShares: L.pledge.shares, totalPledgePctOfHolding: totalPledgePct,
    warnPriceC: warnPriceC, liquidPriceC: liqPriceC, founderBankC: st.accounts.founder.bankC,
    note: '融资 ' + capMoneyC(loanC) + ' 已进个人账户；股价跌破 ' + capPriceC(warnPriceC)
      + ' 元触发预警、跌破 ' + capPriceC(liqPriceC) + ' 元触及平仓线，须追加担保或提前还款' };
}

/* 追加担保质押（v2.98）：催告期内只押股、不提款——押入股份按
 * 质押率抵超额，个人账户不进钱、质押融资不增加、身家不动；
 * 累计质押仍不超过持股一半，已预披露减持计划的股份照样留着。
 * 抵满超额催告当场解除；抵不满的，催告与截止日照旧。 */
function capFounderPledgeCollateral(pct) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '公司还没挂牌上市，没有追加担保一说' };
  pct = _capListedInputNum(pct);
  var day = capDay();
  if (day < L.listDay) return { ok: false, reason: '还没到挂牌交易日（' + _capListedDateLabel(L.listDay) + '），股份没有市价，追加担保办不了' };
  if (!(pct > 0 && pct <= 100)) return { ok: false, reason: '追加担保的比例要在 0–100% 之间（按创始人持股计）' };
  if (_capListedIsHalted(L, day)) return { ok: false, reason: '股票停牌中，追加担保登记先等复牌' };
  var ms0 = _capListedCreditMarginState(st, day);
  if (!ms0.approved)
    return { ok: false, reason: '还没有生效的授信批复，眼下没有追加担保催告要补' };
  if (!(ms0.excessC > 0))
    return { ok: false, reason: '占用没超过随市值浮动的额度，眼下不用追加担保' };
  var founderShares = _capListedFounderShares(st);
  var shares = Math.round(founderShares * pct / 100);
  if (!(shares > 0)) return { ok: false, reason: '这个比例折算下来不到一股，先填大一点' };
  var maxShares = Math.round(founderShares * CAP_LISTED_PARAMS.pledgeMaxOfHoldingPct / 100);
  if (L.pledge.shares + shares > maxShares)
    return { ok: false, reason: '累计质押不能超过创始人持股的 ' + CAP_LISTED_PARAMS.pledgeMaxOfHoldingPct
      + '%（已质押 ' + L.pledge.shares.toLocaleString() + ' 股，本次最多再押 '
      + Math.max(0, maxShares - L.pledge.shares).toLocaleString() + ' 股）；押满了还补不足，就提前还款' };
  if (L.reducePlan && _capListedFounderSellableShares(st, L) - shares < L.reducePlan.shares - (L.reducePlan.soldShares || 0))
    return { ok: false, reason: '已预披露的减持计划还要留 ' + L.reducePlan.shares.toLocaleString() + ' 股没押出去的股份，这次追加担保会把计划的股份押掉' };
  var priceC = _capListedLastPriceC(st);
  if (!(priceC > 0)) return { ok: false, reason: '按当前股价算不出担保价值，先等行情恢复' };
  var creditC = Math.round(shares * priceC * CAP_LISTED_PARAMS.pledgeRate);
  L.pledge.shares += shares;
  L.pledge.collateralShares = (L.pledge.collateralShares || 0) + shares;
  L.pledge.hist.push({ day: day, shares: shares, loanC: 0, priceC: priceC, collateral: true });
  if (L.pledge.hist.length > 60) L.pledge.hist.splice(0, L.pledge.hist.length - 60);
  try { _capLedger(st, 'founderBank', '追加担保质押', 0,
    '追加质押 ' + shares.toLocaleString() + ' 股作担保（不提款、个人账户不进钱），按质押率 '
    + (CAP_LISTED_PARAMS.pledgeRate * 100) + '% 抵超额 ' + capMoneyC(creditC), L.code); } catch (e) {}
  capListedDisclose('质押', '行无疆控股股东追加担保质押公告',
    '创始人追加质押 ' + shares.toLocaleString() + ' 股作担保，累计质押占其持股 '
    + Math.round(L.pledge.shares / founderShares * 10000) / 100
    + '%；本次追加担保不新增融资。');
  _capListedCreditMarginSync(st, day);
  var ms1 = _capListedCreditMarginState(st, day);
  capEmit('pledge-collateral');
  return { ok: true, shares: shares, collateralCreditC: creditC,
    totalPledgedShares: L.pledge.shares, collateralShares: L.pledge.collateralShares,
    excessAfterC: ms1.excessC, cured: ms1.excessC <= 0,
    dueDateLabel: ms1.call ? _capListedDateLabel(ms1.call.dueDay) : '',
    founderBankC: st.accounts.founder.bankC,
    reason: '追加担保质押办好了：押入 ' + shares.toLocaleString() + ' 股（不提款、个人账户不进钱），按质押率抵超额 '
      + capMoneyC(creditC)
      + (ms1.excessC <= 0 ? '，超额已补足，银行解除追加担保催告'
        : '，还差 ' + capMoneyC(ms1.excessC) + '，请在'
          + _capListedDateLabel(ms1.call.dueDay) + '前还款或再追加担保') };
}

/* 股权解押（v2.99）：处置/还款后质押股份不自动解押，这里补办理入口。
 * 解押只减少质押股数（先释放融资质押股，追加担保股最后动，免得把
 * 抵超额的担保先抽走），不动持股、成本批次与个人/公司现金，质押
 * 融资欠款一分不减——解押不是免债。授信占用（质押融资+提款）与
 * 可用额仍走原单一出口按解押后的质押状态重算，不另记一本账。
 * 覆盖口径与质押放款一致：剩余质押市值×质押率 50% 须盖住未结清
 * 质押融资（即质押市值至少是融资的两倍，高于 160% 预警线，解押
 * 成功不会把质押推进预警/平仓区）；盖不住拒绝，明说市值还差多少、
 * 先还款至少多少。追加担保催告未解除时解押不得使超额扩大；催告
 * 已解除但靠追加担保才压住超额的，抽走担保会重新超额，同样拒绝
 * （免得刚解除就被重新催告）。停牌/窗口期与现有质押一致：停牌
 * 等复牌，定期报告窗口期不拦质押登记、也不拦解押登记。
 * 按 100 股整数倍办，全部解押可一次解清零股。拒绝零副作用。 */
function _capListedUnpledgeFigures(st, L, shares) {
  var day = capDay();
  var listed = _capListedIsListed(st);
  var pledged = listed ? L.pledge.shares : 0;
  var collateral = listed ? Math.min(pledged, L.pledge.collateralShares || 0) : 0;
  var loanC = listed ? L.pledge.loanC : 0;
  var priceC = listed ? _capListedLastPriceC(st) : 0;
  var founderShares = listed ? _capListedFounderShares(st) : 0;
  var ms = listed ? _capListedCreditMarginState(st, day)
    : { approved: false, limitC: null, usedC: 0, drawnC: 0, excessC: 0, call: null, frozen: false };
  var overdueC = listed ? (L.creditLoans || []).reduce(function (s, x) {
    return s + (x.dueC || 0); }, 0) + (L.pledge.overdueC || 0) : 0;
  var riskLevel = function (sh) {
    if (!(sh > 0 && loanC > 0 && priceC > 0)) return 'none';
    var ratio = sh * priceC / loanC;
    return ratio <= CAP_LISTED_PARAMS.pledgeLiquidLine ? 'liquid'
      : ratio <= CAP_LISTED_PARAMS.pledgeWarnLine ? 'warn' : 'safe';
  };
  var available = function (sh, excessC) {
    if (!ms.approved) return 0;
    var frozen = overdueC > 0 || (excessC > 0 && !!ms.call
      && (day > ms.call.dueDay || ms.call.shortfallC > 0));
    if (frozen) return 0;
    var lvl = riskLevel(sh);
    return _capListedCreditAvailableC(ms.limitC, loanC, ms.drawnC,
      lvl === 'liquid' ? 0 : lvl === 'warn' ? 0.5 : 1);
  };
  /* 可解押上限：覆盖与超额两道约束取小，再落到 100 股整数倍
   * （上限正好是全部质押时可一次解清，不受整数倍限制） */
  var requiredShares = (loanC > 0 && priceC > 0)
    ? Math.ceil(loanC / (priceC * CAP_LISTED_PARAMS.pledgeRate)) : 0;
  var maxByCoverage = loanC <= 0 ? pledged
    : priceC > 0 ? Math.max(0, pledged - requiredShares) : 0;
  var maxByMargin = pledged;
  if (ms.approved && priceC > 0) {
    var needCreditC = ms.usedC - ms.limitC - ms.excessC;
    var minCollateral = 0;
    if (needCreditC > 0) {
      minCollateral = Math.ceil(needCreditC / (priceC * CAP_LISTED_PARAMS.pledgeRate));
      while (minCollateral > 0 && Math.round((minCollateral - 1) * priceC
          * CAP_LISTED_PARAMS.pledgeRate) >= needCreditC) minCollateral--;
      while (Math.round(minCollateral * priceC
          * CAP_LISTED_PARAMS.pledgeRate) < needCreditC) minCollateral++;
    }
    maxByMargin = (pledged - collateral) + Math.max(0, collateral - minCollateral);
  }
  var maxRaw = Math.min(pledged, maxByCoverage, maxByMargin);
  var maxShares = maxRaw >= pledged ? pledged : Math.floor(maxRaw / 100) * 100;
  var valid = typeof shares === 'number' && isFinite(shares)
    && Math.floor(shares) === shares && shares > 0;
  var remaining = valid ? Math.max(0, pledged - shares) : pledged;
  var releasedCollateral = valid
    ? Math.max(0, shares - (pledged - collateral)) : 0;
  releasedCollateral = Math.min(collateral, releasedCollateral);
  var collateralAfter = collateral - releasedCollateral;
  var collateralCreditAfterC = ms.approved
    ? Math.round(collateralAfter * priceC * CAP_LISTED_PARAMS.pledgeRate) : 0;
  var excessAfterC = ms.approved
    ? Math.max(0, ms.usedC - ms.limitC - collateralCreditAfterC) : 0;
  var remainingValueC = remaining * priceC;
  var coverageShortfallValueC = loanC > 0
    ? Math.max(0, Math.ceil(loanC / CAP_LISTED_PARAMS.pledgeRate) - remainingValueC) : 0;
  var repayNeededC = loanC > 0
    ? Math.max(0, loanC - Math.floor(remainingValueC * CAP_LISTED_PARAMS.pledgeRate)) : 0;
  var fig = {
    listed: listed, day: day, priceC: priceC, founderShares: founderShares,
    pledgedShares: pledged, collateralShares: collateral,
    financingShares: pledged - collateral, pledgeLoanC: loanC,
    pledgeOverdueC: listed ? (L.pledge.overdueC || 0) : 0,
    pledgedValueC: pledged * priceC,
    coverageRatio: loanC > 0 && pledged > 0 && priceC > 0
      ? Math.round(pledged * priceC / loanC * 10000) / 10000 : null,
    requiredShares: requiredShares,
    maxUnpledgeRawShares: maxRaw, maxUnpledgeShares: maxShares,
    shares: valid ? shares : 0,
    remainingPledgedShares: remaining,
    collateralSharesAfter: collateralAfter,
    releasedCollateralShares: releasedCollateral,
    remainingValueC: remainingValueC,
    coverageRatioAfter: loanC > 0 && remaining > 0 && priceC > 0
      ? Math.round(remainingValueC / loanC * 10000) / 10000 : null,
    coverageShortfallValueC: coverageShortfallValueC,
    repayNeededC: repayNeededC,
    creditApproved: !!ms.approved, creditLimitC: ms.limitC,
    usedC: ms.usedC, drawnC: ms.drawnC,
    collateralCreditC: ms.approved
      ? Math.round(collateral * priceC * CAP_LISTED_PARAMS.pledgeRate) : 0,
    collateralCreditAfterC: collateralCreditAfterC,
    excessC: ms.excessC, excessAfterC: excessAfterC,
    marginCall: ms.call ? { dueDay: ms.call.dueDay,
      dueDateLabel: _capListedDateLabel(ms.call.dueDay),
      shortfallC: ms.call.shortfallC || 0 } : null,
    availableC: available(pledged, ms.excessC),
    availableAfterC: available(remaining, excessAfterC),
    riskLevel: riskLevel(pledged), riskLevelAfter: riskLevel(remaining),
    pledgePctAfter: founderShares > 0
      ? Math.round(remaining / founderShares * 10000) / 100 : 0,
    warnPriceAfterC: remaining > 0 && loanC > 0
      ? Math.round(loanC * CAP_LISTED_PARAMS.pledgeWarnLine / remaining) : 0,
    liquidPriceAfterC: remaining > 0 && loanC > 0
      ? Math.round(loanC * CAP_LISTED_PARAMS.pledgeLiquidLine / remaining) : 0,
  };
  fig.blockers = [];
  if (!listed) fig.blockers.push('公司还没挂牌上市，没有质押股份可解押');
  else if (day < L.listDay) fig.blockers.push('还没到挂牌交易日（'
    + _capListedDateLabel(L.listDay) + '），股份没有市价，解押办不了');
  else if (_capListedIsHalted(L, day)) fig.blockers.push('股票停牌中，解押登记先等复牌');
  else if (!valid) fig.blockers.push('先填这次打算解押多少股（100 股整数倍，全部解押可填已质押的全部股数）');
  else if (pledged <= 0) fig.blockers.push('眼下没有质押股份，没什么可解押的');
  else if (shares > pledged) fig.blockers.push('已质押只有 '
    + pledged.toLocaleString() + ' 股，这次最多解押这么多');
  else if (shares % 100 !== 0 && shares !== pledged) fig.blockers.push(
    '解押按 100 股整数倍办（全部解押 ' + pledged.toLocaleString() + ' 股可一次解清零股）');
  else if (loanC > 0 && !(priceC > 0)) fig.blockers.push(
    '股价读不到，银行算不清解押后还盖不盖得住质押融资，先等行情恢复');
  else if (repayNeededC > 0) fig.blockers.push('解押后只剩 '
    + remaining.toLocaleString() + ' 股质押，按现价 ' + capPriceC(priceC)
    + ' 元市值 ' + capMoneyC(remainingValueC) + '，质押率 '
    + (CAP_LISTED_PARAMS.pledgeRate * 100) + '% 只能盖住融资 '
    + capMoneyC(Math.floor(remainingValueC * CAP_LISTED_PARAMS.pledgeRate))
    + '，质押市值还差 ' + capMoneyC(coverageShortfallValueC)
    + ' 才盖得住未结清的质押融资 ' + capMoneyC(loanC)
    + '；先还款至少 ' + capMoneyC(repayNeededC) + '，或少解押（眼下'
    + (maxShares > 0 ? '最多解押 ' + maxShares.toLocaleString() + ' 股' : '解押不了') + '）');
  else if (excessAfterC > ms.excessC) fig.blockers.push(ms.call
    ? '追加担保催告还没解除（请在' + _capListedDateLabel(ms.call.dueDay)
      + '前补足）：这次解押会把超额从 ' + capMoneyC(ms.excessC) + ' 扩大到 '
      + capMoneyC(excessAfterC) + '，银行不答应；先还款或追加担保把超额补足，再解押（眼下'
      + (maxShares > 0 ? '最多解押 ' + maxShares.toLocaleString() + ' 股' : '解押不了') + '）'
    : '这次解押会让占用超过随市值浮动的额度 ' + capMoneyC(excessAfterC)
      + '（眼下超额 ' + capMoneyC(ms.excessC) + '），银行会催告追加担保；'
      + '先还款把占用降下来，再解押（眼下'
      + (maxShares > 0 ? '最多解押 ' + maxShares.toLocaleString() + ' 股' : '解押不了') + '）');
  fig.ok = fig.blockers.length === 0;
  fig.reason = fig.ok ? '' : fig.blockers[0];
  return fig;
}
/* 解押预计（界面实时预览）：填股数当场算解押后还押多少、覆盖够不够、
 * 占用与还能用多少；只测算，质押股数与账户一分不动。 */
function capFounderUnpledgePreview(shares) {
  var st = capState(), L = capListedNormalize(st);
  var fig = _capListedUnpledgeFigures(st, L, _capListedInputNum(shares));
  if (fig.ok) fig.note = '解押 ' + fig.shares.toLocaleString() + ' 股后还押着 '
    + fig.remainingPledgedShares.toLocaleString() + ' 股（占你的持股 '
    + fig.pledgePctAfter + '%）'
    + (fig.pledgeLoanC > 0
      ? '，剩余质押市值 ' + capMoneyC(fig.remainingValueC) + '，按质押率 '
        + (CAP_LISTED_PARAMS.pledgeRate * 100) + '% 盖得住质押融资 '
        + capMoneyC(fig.pledgeLoanC) + '；股价跌破 ' + capPriceC(fig.warnPriceAfterC)
        + ' 元触发预警、跌破 ' + capPriceC(fig.liquidPriceAfterC) + ' 元触及平仓线'
      : '，质押融资已结清')
    + (fig.creditApproved
      ? '；授信占用 ' + capMoneyC(fig.usedC) + ' 不变（解押不减少欠款），还能用 '
        + capMoneyC(fig.availableAfterC)
      : '')
    + '。持股、成本与个人账户的钱都不动，解押的股份回到你手里'
    + '（限售期内的仍按限售规矩卖不了）。';
  return fig;
}
function capFounderUnpledge(shares) {
  var st = capState(), L = capListedNormalize(st);
  var fig = _capListedUnpledgeFigures(st, L, _capListedInputNum(shares));
  if (!fig.ok) return fig; // 拒绝零副作用：上面只读数，没动任何账
  var day = fig.day;
  L.pledge.shares = fig.remainingPledgedShares;
  L.pledge.collateralShares = fig.collateralSharesAfter;
  if (L.pledge.shares <= 0) L.pledge.day = 0;
  var riskAfter = _capListedPledgeRisk(st);
  L.pledgeWarnLevel = riskAfter.level === 'liquid' ? 2
    : riskAfter.level === 'warn' ? 1 : 0;
  L.pledge.hist.push({ day: day, shares: fig.shares, loanC: 0,
    priceC: fig.priceC, unpledge: true,
    collateralReleasedShares: fig.releasedCollateralShares });
  if (L.pledge.hist.length > 60) L.pledge.hist.splice(0, L.pledge.hist.length - 60);
  try { _capLedger(st, 'founderBank', '股权解押', 0,
    '解除质押 ' + fig.shares.toLocaleString() + ' 股，还押着 '
    + fig.remainingPledgedShares.toLocaleString() + ' 股；解押不减少质押融资欠款'
    + (fig.pledgeLoanC > 0 ? '（还欠 ' + capMoneyC(fig.pledgeLoanC) + '）' : '（融资已结清）')
    + '，持股与个人账户的钱都没动', L.code); } catch (e) {}
  capListedDisclose('解押', '行无疆控股股东股份解除质押公告',
    '创始人本次解除质押 ' + fig.shares.toLocaleString() + ' 股，累计质押占其持股 '
    + fig.pledgePctAfter + '%、占公司总股本 '
    + (L.sharesTotal > 0 ? Math.round(fig.remainingPledgedShares / L.sharesTotal * 10000) / 100 : 0)
    + '%'
    + (fig.pledgeLoanC > 0 ? '；质押融资余额 ' + capMoneyC(fig.pledgeLoanC)
      + '，剩余质押股份按质押率仍盖得住这笔融资。' : '；质押融资已结清。'));
  capEmit('unpledge');
  fig.reason = '解押办好了：' + fig.shares.toLocaleString() + ' 股已解除质押，还押着 '
    + fig.remainingPledgedShares.toLocaleString() + ' 股；持股和个人账户的钱都没动'
    + (fig.pledgeLoanC > 0
      ? '，质押融资 ' + capMoneyC(fig.pledgeLoanC) + ' 还欠着，剩余质押市值 '
        + capMoneyC(fig.remainingValueC) + ' 按质押率 '
        + (CAP_LISTED_PARAMS.pledgeRate * 100) + '% 盖得住'
      : '，质押融资已结清')
    + (fig.creditApproved
      ? '；授信占用 ' + capMoneyC(fig.usedC) + '、还能用 ' + capMoneyC(fig.availableAfterC)
      : '')
    + (fig.remainingPledgedShares <= 0
      ? '，股份全部解押（限售期内的仍按限售规矩）' : '');
  fig.note = fig.reason;
  fig.founderBankC = st.accounts.founder.bankC;
  return fig;
}

/* 质押融资主动提前还款（v3.00）：补上质押融资本身的还款入口，
 * 可还部分或全部（不填金额即全部还清，与提款还款同口径）。
 * 利息口径沿用现有质押账：质押融资不另计正常利息、没有提前
 * 还款违约金，界面明说；只有追加担保处置转出的逾期子账按原
 * 利率上浮 50% 计罚息（日推进里计入融资余额），还款先冲逾期
 * 子账、再冲其余本金——与强制处置里提款「逾期款→已计利息→
 * 本金」的顺序同理，逾期子账是融资余额的一部分，只扣一次、
 * 不双计。只扣创始人个人账户，绝不扣公司现金；个人账户不够
 * 拒绝明说还差多少。还款不自动解押（股份仍押着，另办解押），
 * 但覆盖余量随欠款变小而变大：可解押股数与授信可用额都按
 * 还款后的欠款走原单一出口重算（解押上限口径与 v2.99 一致、
 * 可用额走 _capListedCreditAvailableC），不另记一本账。
 * 催告期内还款使超额归零当场解除催告；还差着的催告与截止日
 * 照旧、超额数更新为还款后的数，逾期未补足的强制处置仍由
 * 日推进按 v2.98 口径办，主动还款本身只扣填的这一笔。
 * 停牌/窗口期不拦还款（还钱给银行不需要股价，也不买卖股份）。
 * 未上市恒不触发；拒绝零副作用；公告/流水留痕。 */
function _capListedPledgeRepayFigures(st, L, amountC) {
  var day = capDay();
  var listed = _capListedIsListed(st);
  var pledged = listed ? L.pledge.shares : 0;
  var collateral = listed ? Math.min(pledged, L.pledge.collateralShares || 0) : 0;
  var loanC = listed ? L.pledge.loanC : 0;
  var overdueC = listed ? Math.min(loanC, L.pledge.overdueC || 0) : 0;
  var priceC = listed ? _capListedLastPriceC(st) : 0;
  var founderShares = listed ? _capListedFounderShares(st) : 0;
  var bankC = st.accounts.founder.bankC;
  var ms = listed ? _capListedCreditMarginState(st, day)
    : { approved: false, limitC: null, usedC: 0, drawnC: 0, excessC: 0, call: null, frozen: false };
  var otherOverdueC = listed ? (L.creditLoans || []).reduce(function (s, x) {
    return s + (x.dueC || 0); }, 0) : 0;
  var valid = typeof amountC === 'number' && isFinite(amountC)
    && Math.floor(amountC) === amountC && amountC > 0;
  var amt = valid ? amountC : 0;
  var loanAfterC = Math.max(0, loanC - amt);
  var overduePayC = Math.min(amt, overdueC);
  var principalPayC = amt - overduePayC;
  var overdueAfterC = overdueC - overduePayC;
  var pledgedValueC = pledged * priceC;
  var capacityC = Math.floor(pledgedValueC * CAP_LISTED_PARAMS.pledgeRate);
  var usedAfterC = ms.usedC - amt;
  var excessAfterC = ms.approved
    ? Math.max(0, usedAfterC - ms.limitC - ms.collateralCreditC) : 0;
  var riskLevel = function (loan) {
    if (!(pledged > 0 && loan > 0 && priceC > 0)) return 'none';
    var ratio = pledged * priceC / loan;
    return ratio <= CAP_LISTED_PARAMS.pledgeLiquidLine ? 'liquid'
      : ratio <= CAP_LISTED_PARAMS.pledgeWarnLine ? 'warn' : 'safe';
  };
  var available = function (loan, excessC, overdueTotalC) {
    if (!ms.approved) return 0;
    var frozen = overdueTotalC > 0 || (excessC > 0 && !!ms.call
      && (day > ms.call.dueDay || ms.call.shortfallC > 0));
    if (frozen) return 0;
    var lvl = riskLevel(loan);
    return _capListedCreditAvailableC(ms.limitC, loan, ms.drawnC,
      lvl === 'liquid' ? 0 : lvl === 'warn' ? 0.5 : 1);
  };
  /* 还款后可解押上限：覆盖与超额两道约束取小，与解押办理同一
   * 口径，只是欠款与占用换成还款后的数（质押股数本身不动）。 */
  var maxUnpledge = function (loan, usedC, excessC) {
    var required = (loan > 0 && priceC > 0)
      ? Math.ceil(loan / (priceC * CAP_LISTED_PARAMS.pledgeRate)) : 0;
    var byCoverage = loan <= 0 ? pledged
      : priceC > 0 ? Math.max(0, pledged - required) : 0;
    var byMargin = pledged;
    if (ms.approved && priceC > 0) {
      var needCreditC = usedC - ms.limitC - excessC;
      var minCollateral = 0;
      if (needCreditC > 0) {
        minCollateral = Math.ceil(needCreditC / (priceC * CAP_LISTED_PARAMS.pledgeRate));
        while (minCollateral > 0 && Math.round((minCollateral - 1) * priceC
            * CAP_LISTED_PARAMS.pledgeRate) >= needCreditC) minCollateral--;
        while (Math.round(minCollateral * priceC
            * CAP_LISTED_PARAMS.pledgeRate) < needCreditC) minCollateral++;
      }
      byMargin = (pledged - collateral) + Math.max(0, collateral - minCollateral);
    }
    var raw = Math.min(pledged, byCoverage, byMargin);
    return { raw: raw, shares: raw >= pledged ? pledged : Math.floor(raw / 100) * 100,
      requiredShares: required };
  };
  var maxNow = maxUnpledge(loanC, ms.usedC, ms.excessC);
  var maxAfter = maxUnpledge(loanAfterC, usedAfterC, excessAfterC);
  var fig = {
    listed: listed, day: day, priceC: priceC, founderShares: founderShares,
    pledgedShares: pledged, collateralShares: collateral,
    pledgeLoanC: loanC, pledgeOverdueC: overdueC, otherOverdueC: otherOverdueC,
    amountC: amt, overduePayC: overduePayC, principalPayC: principalPayC,
    loanAfterC: loanAfterC, overdueAfterC: overdueAfterC,
    remainC: loanAfterC, founderBankC: bankC, bankAfterC: bankC - amt,
    pledgedValueC: pledgedValueC, capacityC: capacityC,
    coverageHeadroomC: capacityC - loanC,
    coverageHeadroomAfterC: capacityC - loanAfterC,
    coverageRatio: loanC > 0 && pledged > 0 && priceC > 0
      ? Math.round(pledgedValueC / loanC * 10000) / 10000 : null,
    coverageRatioAfter: loanAfterC > 0 && pledged > 0 && priceC > 0
      ? Math.round(pledgedValueC / loanAfterC * 10000) / 10000 : null,
    requiredShares: maxNow.requiredShares,
    requiredSharesAfter: maxAfter.requiredShares,
    maxUnpledgeShares: maxNow.shares,
    maxUnpledgeAfterShares: maxAfter.shares,
    maxUnpledgeAfterRawShares: maxAfter.raw,
    creditApproved: !!ms.approved, creditLimitC: ms.limitC,
    usedC: ms.usedC, usedAfterC: usedAfterC, drawnC: ms.drawnC,
    excessC: ms.excessC, excessAfterC: excessAfterC,
    marginCall: ms.call ? { dueDay: ms.call.dueDay,
      dueDateLabel: _capListedDateLabel(ms.call.dueDay),
      shortfallC: ms.call.shortfallC || 0 } : null,
    availableC: available(loanC, ms.excessC, otherOverdueC + overdueC),
    availableAfterC: available(loanAfterC, excessAfterC, otherOverdueC + overdueAfterC),
    riskLevel: riskLevel(loanC), riskLevelAfter: riskLevel(loanAfterC),
    warnPriceAfterC: pledged > 0 && loanAfterC > 0
      ? Math.round(loanAfterC * CAP_LISTED_PARAMS.pledgeWarnLine / pledged) : 0,
    liquidPriceAfterC: pledged > 0 && loanAfterC > 0
      ? Math.round(loanAfterC * CAP_LISTED_PARAMS.pledgeLiquidLine / pledged) : 0,
    penaltyC: 0, // 现有质押账没有提前还款违约金，不编造
  };
  fig.blockers = [];
  if (!listed) fig.blockers.push('公司还没挂牌上市，没有质押融资要还');
  else if (!(loanC > 0)) fig.blockers.push(pledged > 0
    ? '质押融资已经结清，眼下没什么可还的；押着的股份可以另办解押'
    : '眼下没有质押融资，没什么可还的');
  else if (!valid) fig.blockers.push('先填这次打算还多少（填全部欠款 '
    + capMoneyC(loanC) + ' 就是一次还清）');
  else if (amt > loanC) fig.blockers.push('质押融资连逾期款一共还欠 '
    + capMoneyC(loanC) + '，不用还这么多；这次最多还这么多');
  else if (amt > bankC) fig.blockers.push('个人账户只有 '
    + capMoneyC(Math.max(0, bankC)) + '，不够还 ' + capMoneyC(amt)
    + '，还差 ' + capMoneyC(amt - Math.max(0, bankC))
    + '；公司的钱不能直接拿来还，先走分红、薪酬这些正路，或先少还一点');
  fig.ok = fig.blockers.length === 0;
  fig.reason = fig.ok ? '' : fig.blockers[0];
  return fig;
}
function _capListedPledgeRepayNote(fig) {
  var parts = [];
  if (fig.overduePayC > 0) parts.push('先冲质押逾期款 ' + capMoneyC(fig.overduePayC));
  if (fig.principalPayC > 0) parts.push((parts.length ? '再冲' : '冲')
    + '质押融资本金 ' + capMoneyC(fig.principalPayC));
  return '从个人账户还 ' + capMoneyC(fig.amountC) + '（' + parts.join('、')
    + '），没有提前还款违约金，公司现金不动；还完质押融资还欠 '
    + (fig.loanAfterC > 0 ? capMoneyC(fig.loanAfterC) : '零，融资结清')
    + (fig.overdueAfterC > 0 ? '，其中逾期款还剩 ' + capMoneyC(fig.overdueAfterC)
        + '，罚息照旧按原利率上浮 50% 计' : '')
    + '，个人账户还剩 ' + capMoneyC(fig.bankAfterC)
    + '。押着的 ' + fig.pledgedShares.toLocaleString() + ' 股不动（还款不自动解押）'
    + (fig.priceC > 0
      ? '，质押市值 ' + capMoneyC(fig.pledgedValueC) + ' 按质押率 '
        + (CAP_LISTED_PARAMS.pledgeRate * 100) + '% 能盖住融资 '
        + capMoneyC(fig.capacityC) + '，覆盖余量从 '
        + capMoneyC(fig.coverageHeadroomC) + ' 变成 '
        + capMoneyC(fig.coverageHeadroomAfterC)
        + '，眼下最多可解押从 ' + fig.maxUnpledgeShares.toLocaleString()
        + ' 股变成 ' + fig.maxUnpledgeAfterShares.toLocaleString() + ' 股'
        + (fig.loanAfterC > 0
          ? '；股价跌破 ' + capPriceC(fig.warnPriceAfterC) + ' 元触发预警、跌破 '
            + capPriceC(fig.liquidPriceAfterC) + ' 元触及平仓线' : '')
      : '')
    + (fig.creditApproved
      ? '；授信占用从 ' + capMoneyC(fig.usedC) + ' 降到 ' + capMoneyC(fig.usedAfterC)
        + '，还能用 ' + capMoneyC(fig.availableAfterC)
        + (fig.excessAfterC > 0
          ? '，占用仍超过额度 ' + capMoneyC(fig.excessAfterC)
            + (fig.marginCall ? '，请在' + fig.marginCall.dueDateLabel
              + '前补足，逾期未补足银行将冻结新提款并按超额从个人账户强制提前还款（不扣公司现金）' : '')
          : fig.marginCall ? '，占用回到额度内，银行解除追加担保催告' : '')
      : '')
    + (fig.otherOverdueC > 0
      ? '；私人银行提款另有 ' + capMoneyC(fig.otherOverdueC)
        + ' 逾期没还，新提款仍冻结，那笔要在提款还款里还' : '')
    + '。';
}
/* 还款预计（界面实时预览）：填金额当场算还后欠款、覆盖余量、
 * 可解押与还能用多少；只测算，账户与欠款一分不动。 */
function capFounderPledgeRepayPreview(amountC) {
  var st = capState(), L = capListedNormalize(st);
  var fig = _capListedPledgeRepayFigures(st, L, _capListedInputNum(amountC));
  if (fig.ok) fig.note = _capListedPledgeRepayNote(fig);
  return fig;
}
function capFounderPledgeRepay(amountC) {
  var st = capState(), L = capListedNormalize(st);
  /* 不填金额即全部还清（与提款还款同口径）；填了就只认真数字 */
  var amt = amountC == null ? (L.pledge ? L.pledge.loanC : 0)
    : _capListedInputNum(amountC);
  var fig = _capListedPledgeRepayFigures(st, L, amt);
  if (!fig.ok) return fig; // 拒绝零副作用：上面只读数，没动任何账
  var day = fig.day, hadCall = !!L.creditMarginCall;
  st.accounts.founder.bankC -= fig.amountC; // 只扣个人账户，公司现金一分不动
  L.pledge.loanC -= fig.amountC;
  L.pledge.overdueC = fig.overdueAfterC; // 逾期子账先冲，余额只扣一次
  if (L.pledge.overdueC <= 0) {
    L.pledge.overdueC = 0; L.pledge.overdueSinceDay = 0;
    L.pledge.overdueLastAccrueDay = 0;
  }
  var riskAfter = _capListedPledgeRisk(st);
  L.pledgeWarnLevel = riskAfter.level === 'liquid' ? 2
    : riskAfter.level === 'warn' ? 1 : 0;
  L.pledge.hist.push({ day: day, shares: 0, loanC: -fig.amountC,
    priceC: fig.priceC, repay: true, overduePayC: fig.overduePayC,
    loanAfterC: fig.loanAfterC });
  if (L.pledge.hist.length > 60) L.pledge.hist.splice(0, L.pledge.hist.length - 60);
  try { _capLedger(st, 'founderBank', '质押还款', -fig.amountC,
    '提前偿还质押融资 ' + capMoneyC(fig.amountC)
    + (fig.overduePayC > 0 ? '（先冲质押逾期款 ' + capMoneyC(fig.overduePayC)
      + (fig.principalPayC > 0 ? '，再冲本金 ' + capMoneyC(fig.principalPayC) : '') + '）' : '')
    + '，从个人账户扣除（公司现金不动），没有提前还款违约金；还后质押融资还欠 '
    + (fig.loanAfterC > 0 ? capMoneyC(fig.loanAfterC) : '零，融资结清')
    + '，押着的 ' + fig.pledgedShares.toLocaleString()
    + ' 股不动，可另办解押（眼下最多可解押 '
    + fig.maxUnpledgeAfterShares.toLocaleString() + ' 股）', L.code); } catch (e) {}
  capListedDisclose('其他',
    fig.loanAfterC > 0 ? '行无疆控股股东质押融资提前还款公告'
      : '行无疆控股股东质押融资结清公告',
    '创始人提前偿还质押融资 ' + capMoneyC(fig.amountC)
    + (fig.overduePayC > 0 ? '（含质押逾期款 ' + capMoneyC(fig.overduePayC) + '）' : '')
    + '，质押融资余额由 ' + capMoneyC(fig.pledgeLoanC) + ' 降至 '
    + capMoneyC(fig.loanAfterC)
    + (fig.loanAfterC > 0 ? '' : '，融资已结清')
    + '；累计质押 ' + fig.pledgedShares.toLocaleString() + ' 股，占其持股 '
    + (fig.founderShares > 0
      ? Math.round(fig.pledgedShares / fig.founderShares * 10000) / 100 : 0)
    + '%、占公司总股本 '
    + (L.sharesTotal > 0 ? Math.round(fig.pledgedShares / L.sharesTotal * 10000) / 100 : 0)
    + '%，还款不解除质押，解押另行办理并公告。',
    { shock: 0 });
  /* 催告对账：超额归零解除重置；还差着的催告照旧，只把超额数
   * 更新成还款后的数（强制处置仍由日推进按原口径办）。 */
  fig.cured = false;
  if (hadCall && fig.excessAfterC <= 0 && fig.creditApproved)
    fig.cured = _capListedCreditMarginClear(st, day,
      '创始人提前偿还质押融资 ' + capMoneyC(fig.amountC)
      + '，占用已回到随市值浮动的授信额度内，银行解除追加担保催告'
      + (fig.overdueAfterC > 0 || fig.otherOverdueC > 0
        ? '；逾期的款仍按逾期账还清，罚息与信用等级照逾期口径' : ''));
  else if (L.creditMarginCall && fig.excessAfterC > 0)
    L.creditMarginCall.amountC = fig.excessAfterC;
  capEmit('pledge-repay');
  fig.reason = '还款办好了：' + _capListedPledgeRepayNote(fig);
  fig.note = fig.reason;
  fig.founderBankC = st.accounts.founder.bankC;
  return fig;
}

/* v2.92 减持预披露 / 授信申请接真单：只落计划与批复，不卖股、不提款
 * （成交与提款另版）；预披露公告照常触发股价冲击，授信额度随持股市值浮动。 */
function capFounderReducePreclose(shares, method) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '公司还没挂牌上市，股份不能在二级市场减持' };
  var day = capDay();
  if (day < L.listDay + CAP_LISTED_PARAMS.founderLockDays)
    return { ok: false, reason: '限售期内不能减持，' + _capListedDateLabel(L.listDay + CAP_LISTED_PARAMS.founderLockDays) + '解禁后再说' };
  var sens = _capListedSensitivePeriod();
  if (sens) return { ok: false, reason: '正处' + sens.label + '披露前窗口期，窗口期内不能买卖本公司股票' };
  if (_capListedIsHalted(L, day)) return { ok: false, reason: '股票停牌中，预披露等复牌再发' };
  if (L.reducePlan)
    return { ok: false, reason: '上一份减持计划已在' + _capListedDateLabel(L.reducePlan.day) + '预披露，'
      + _capListedDateLabel(L.reducePlan.sellFromDay) + '起可以开始卖，计划到'
      + _capListedDateLabel(L.reducePlan.expireDay) + '才结束；这一份没走完，不能再发新计划' };
  if (method == null) method = 'auction';
  if (method !== 'block' && method !== 'auction')
    return { ok: false, reason: '减持方式只能是集中竞价或大宗交易' };
  shares = Math.floor(_capListedInputNum(shares));
  if (!(shares > 0)) return { ok: false, reason: '先填这一轮打算减多少股' };
  var sold90 = 0, soldYear = 0, thisYear = capDate(day).getFullYear();
  L.reductions.forEach(function (r) {
    var age = day - r.day;
    if (age >= 0 && age < 90
        && (method === 'block' ? r.method !== 'auction' : r.method !== 'block')) sold90 += r.shares || 0;
    if (capDate(r.day).getFullYear() === thisYear) soldYear += r.shares || 0;
  });
  var quotaPct = method === 'block' ? CAP_LISTED_PARAMS.reduceBlock90dPct : CAP_LISTED_PARAMS.reduceAuction90dPct;
  var remain = Math.round(L.sharesTotal * quotaPct / 100) - sold90;
  if (shares > remain)
    return { ok: false, reason: (method === 'block' ? '大宗交易' : '集中竞价') + '任意连续90日最多减总股本 ' + quotaPct + '%，这一轮最多还能减 ' + Math.max(0, remain).toLocaleString() + ' 股' };
  var founderShares = _capListedFounderShares(st);
  var annualRemaining = Math.floor((founderShares + soldYear)
    * CAP_LISTED_PARAMS.reduceExecAnnualPct / 100) - soldYear;
  if (shares > annualRemaining)
    return { ok: false, reason: '董监高任职期间每年转让不超过持股总数的 ' + CAP_LISTED_PARAMS.reduceExecAnnualPct + '%，今年已减 ' + soldYear.toLocaleString() + ' 股，这一轮最多还能减 ' + Math.max(0, annualRemaining).toLocaleString() + ' 股' };
  var freeShares = _capListedFounderSellableShares(st, L);
  if (shares > freeShares)
    return { ok: false, reason: '能减的只有没押出去、也不在限售期内的股份，你现在能卖的是 ' + Math.max(0, freeShares).toLocaleString() + ' 股'
      + (_capListedFounderPlacementLockedShares(L) > 0
        ? '（定向增发认购的 ' + _capListedFounderPlacementLockedShares(L).toLocaleString() + ' 股还在18个月限售期内）' : '') };
  if (L.pledge.shares > 0 && (founderShares - shares) * CAP_LISTED_PARAMS.pledgeMaxOfHoldingPct / 100 < L.pledge.shares)
    return { ok: false, reason: '卖完之后质押股份会超过你剩余持股的一半，银行不答应；先还一部分质押融资解押，再减持' };
  var sellFromDay = capAddTradingDays(day, CAP_LISTED_PARAMS.reducePreDiscloseTradingDays);
  L.reducePlan = { shares: shares, method: method, day: day, sellFromDay: sellFromDay,
    expireDay: sellFromDay + CAP_LISTED_PARAMS.reducePlanValidDays };
  capListedDisclose('减持', '行无疆控股股东减持股份预披露公告',
    '创始人计划自' + _capListedDateLabel(sellFromDay) + '起以' + (method === 'block' ? '大宗交易' : '集中竞价')
    + '方式减持不超过 ' + shares.toLocaleString() + ' 股（占总股本 '
    + Math.round(shares / L.sharesTotal * 10000) / 100 + '%），减持所得用于个人资金安排。');
  capEmit('reduce-plan');
  return { ok: true, shares: shares, method: method, sellFromDay: sellFromDay, expireDay: L.reducePlan.expireDay,
    reason: '减持计划已预披露：' + _capListedDateLabel(sellFromDay) + '起可以开始卖，最多减 ' + shares.toLocaleString() + ' 股；公告一出，股价先承压' };
}
function capFounderCreditApply() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '公司还没挂牌上市，股份没有市价，银行没法按股价授信' };
  var day = capDay();
  if (day < L.listDay) return { ok: false, reason: '还没到挂牌交易日（' + _capListedDateLabel(L.listDay) + '），股份没有市价，银行没法按股价授信' };
  if (_capListedIsHalted(L, day)) return { ok: false, reason: '股票停牌中，银行先等复牌看清股价再核额度' };
  if (L.creditApp && L.creditApp.expireDay >= day)
    return { ok: false, reason: '授信额度已经批了：' + capMoneyC(L.creditApp.limitC) + '，用到 ' + _capListedDateLabel(L.creditApp.expireDay) + '，到期再续' };
  var mktC = _capListedFounderShares(st) * _capListedLastPriceC(st);
  var limitC = Math.round(mktC * CAP_LISTED_PARAMS.creditLinePct / 100);
  if (!(limitC > 0)) return { ok: false, reason: '按当前股价算不出额度，先等行情恢复' };
  if (limitC - L.pledge.loanC - _capListedCreditOutstanding(L) <= 0)
    return { ok: false, reason: '按持股市值 ' + CAP_LISTED_PARAMS.creditLinePct + '% 核定的额度 ' + capMoneyC(limitC)
      + ' 已被质押融资与提款占满，眼下批下来也用不了，先还一部分或等市值回升' };
  L.creditApp = { day: day, limitC: limitC, expireDay: day + 365 };
  try { _capLedger(st, 'founderBank', '授信批复', 0,
    '私人银行批复授信额度 ' + capMoneyC(limitC) + '（按持股市值 ' + CAP_LISTED_PARAMS.creditLinePct + '% 核定），用到 ' + _capListedDateLabel(day + 365), L.code); } catch (e) {}
  capEmit('credit');
  return { ok: true, limitC: limitC, expireDay: day + 365,
    reason: '授信批下来了：额度 ' + capMoneyC(limitC) + '，按持股市值 ' + CAP_LISTED_PARAMS.creditLinePct + '% 核定、随市值浮动，用到 ' + _capListedDateLabel(day + 365) + '；已质押融资会占用额度' };
}

/* 减持税费测算单一出口（v2.95）：预览与成交共用，保证预计与成交
 * 一致。成本按批次先进先出核销测算，个税 =（成交额 − 核销成本
 * − 交易费用）× 20%，亏损不退税。纯读数，不动批次、不动钱。 */
function _capListedReduceCalc(st, L, shares, method) {
  var lastPriceC = _capListedLastPriceC(st);
  var discountPct = method === 'block'
    ? Math.min(8, 2 + shares / L.sharesTotal * 100 * 1.5) : 0;
  var priceC = Math.max(1, Math.round(lastPriceC * (1 - discountPct / 100)));
  var grossC = priceC * shares;
  var rules = (typeof CAP_PARAMS !== 'undefined' && CAP_PARAMS.rulesA) || {};
  var commissionC = Math.max(_capListedInt(rules.commissionMinC, 500),
    Math.round(grossC * _capListedNum(rules.commissionRate, 0.00025)));
  var stampC = Math.round(grossC * _capListedNum(rules.stampRate, 0.0005));
  var transferC = Math.round(grossC * _capListedNum(rules.transferRate, 0.00001));
  var feeC = commissionC + stampC + transferC;
  var fifo = _capListedCostFifoQuote(L.costLots || [], shares);
  var gainC = Math.max(0, grossC - fifo.costC - feeC);
  var taxC = Math.round(gainC * CAP_LISTED_PARAMS.reduceIncomeTaxRate);
  return { shares: shares, method: method, lastPriceC: lastPriceC,
    discountPct: Math.round(discountPct * 100) / 100, priceC: priceC, grossC: grossC,
    commissionC: commissionC, stampC: stampC, transferC: transferC, feeC: feeC,
    costC: fifo.costC, costDetail: fifo.detail, avgCostC: fifo.avgCostC,
    gainC: gainC, taxC: taxC, netC: grossC - feeC - taxC,
    remainingShares: fifo.remainingShares, remainingCostC: fifo.remainingCostC,
    remainingAvgCostC: fifo.remainingShares > 0
      ? Math.round(fifo.remainingCostC / fifo.remainingShares * 100) / 100 : 0 };
}
/* 减持预计（界面实时预览）：填股数、切换竞价/大宗即算预计成交额、
 * 税费与税后净额；只测算不成交，批次与账户一分不动。 */
function capFounderReducePreview(shares, method) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，股份没有市价，也没有成本账可算', costBasis: null };
  shares = Math.floor(_capListedInputNum(shares));
  if (method !== 'block' && method !== 'auction')
    method = L.reducePlan ? L.reducePlan.method : 'auction'; // 已披露计划的成交方式为准
  var summary = _capListedCostSummary(st, L);
  if (!(shares > 0))
    return { ok: false, reason: '先填打算卖多少股，这里会算预计成交额、税费与税后净额',
      method: method, costBasis: summary };
  var calc = _capListedReduceCalc(st, L, shares, method);
  calc.ok = true;
  calc.costBasis = summary;
  calc.exceedsHolding = shares > summary.shares;
  calc.note = '按当前股价预计：成交额 ' + capMoneyC(calc.grossC) + '，佣金 ' + capMoneyC(calc.commissionC)
    + '、印花税 ' + capMoneyC(calc.stampC) + '、过户费 ' + capMoneyC(calc.transferC)
    + '，先卖最早取得的股份核销成本 ' + capMoneyC(calc.costC)
    + '（平均 ' + capPriceC(calc.avgCostC) + ' 元/股），限售股个人所得税 ' + capMoneyC(calc.taxC)
    + '（转让所得 20%），税后净额 ' + capMoneyC(calc.netC) + ' 进个人账户'
    + (method === 'block' ? '；大宗交易按规模折价 ' + calc.discountPct + '%，受让方 6 个月内不得转让' : '')
    + (calc.exceedsHolding ? '；注意：填的股数超过你的全部持股，成交时会被拦下' : '');
  return calc;
}

/* v2.94 减持成交接真单：预披露计划窗口内真正卖出——90 日额度
 * （集中竞价 1% / 大宗 2%）、董监高年减持 25%、限售与窗口期、
 * 质押占比上限逐项拦；成交价按当日股价（大宗按规模折价、受让方
 * 锁定 6 个月），扣佣金/印花税/过户费与限售股个税后进个人账户，
 * 持股真扣、流通股真增，进展公告让股价承压。拒绝零副作用。 */
function capFounderReduceExecute(shares, method) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '公司还没挂牌上市，股份不能在二级市场减持' };
  var day = capDay();
  if (day < L.listDay + CAP_LISTED_PARAMS.founderLockDays)
    return { ok: false, reason: '限售期内不能减持，' + _capListedDateLabel(L.listDay + CAP_LISTED_PARAMS.founderLockDays) + '解禁后再说' };
  if (!L.reducePlan)
    return { ok: false, reason: '还没有生效的减持计划：先提前 ' + CAP_LISTED_PARAMS.reducePreDiscloseTradingDays + ' 个交易日预披露，披露期满才能卖' };
  var plan = L.reducePlan;
  if (method && method !== plan.method)
    return { ok: false, reason: '预披露的计划是' + (plan.method === 'block' ? '大宗交易' : '集中竞价') + '，成交方式要和公告一致，不能临时换' };
  if (day < plan.sellFromDay)
    return { ok: false, reason: '预披露期还没满，' + _capListedDateLabel(plan.sellFromDay) + '起才能开始卖' };
  var sens = _capListedSensitivePeriod();
  if (sens) return { ok: false, reason: '正处' + sens.label + '披露前窗口期，窗口期内不能买卖本公司股票' };
  if (_capListedIsHalted(L, day)) return { ok: false, reason: '股票停牌中，成交等复牌再办' };
  if (!capIsTradingDay(day)) return { ok: false, reason: '今天休市，成交要等下一个交易日' };
  shares = Math.floor(_capListedInputNum(shares));
  if (!(shares > 0)) return { ok: false, reason: '先填这次打算卖多少股' };
  var planRemaining = plan.shares - (plan.soldShares || 0);
  /* 零股例外只给计划剩余不足100股时一次卖清：计划本身写成150股，
   * 也不能一笔150股绕过100股整数倍下单规则 */
  if (shares % 100 !== 0 && !(shares === planRemaining && planRemaining < 100))
    return { ok: false, reason: '卖出按 100 股整数倍下单（计划剩余不足 100 股时可一次卖清零股）' };
  if (shares > planRemaining)
    return { ok: false, reason: '这一轮计划还剩 ' + planRemaining.toLocaleString() + ' 股没卖，这次最多卖这么多' };
  var sold90 = 0, soldYear = 0, thisYear = capDate(day).getFullYear();
  L.reductions.forEach(function (r) {
    var age = day - r.day;
    if (age >= 0 && age < 90
        && (plan.method === 'block' ? r.method !== 'auction' : r.method !== 'block'))
      sold90 += r.shares || 0;
    if (capDate(r.day).getFullYear() === thisYear) soldYear += r.shares || 0;
  });
  var quotaPct = plan.method === 'block' ? CAP_LISTED_PARAMS.reduceBlock90dPct : CAP_LISTED_PARAMS.reduceAuction90dPct;
  var quotaRemaining = Math.round(L.sharesTotal * quotaPct / 100) - sold90;
  if (shares > quotaRemaining)
    return { ok: false, reason: (plan.method === 'block' ? '大宗交易' : '集中竞价') + '任意连续90日最多减总股本 ' + quotaPct + '%，近90日已减 ' + sold90.toLocaleString() + ' 股，这次最多还能减 ' + Math.max(0, quotaRemaining).toLocaleString() + ' 股' };
  var founderShares = _capListedFounderShares(st);
  var annualRemaining = Math.floor((founderShares + soldYear) * CAP_LISTED_PARAMS.reduceExecAnnualPct / 100) - soldYear;
  if (shares > annualRemaining)
    return { ok: false, reason: '董监高任职期间每年转让不超过持股总数的 ' + CAP_LISTED_PARAMS.reduceExecAnnualPct + '%，今年已减 ' + soldYear.toLocaleString() + ' 股，这次最多还能减 ' + Math.max(0, annualRemaining).toLocaleString() + ' 股' };
  var freeShares = _capListedFounderSellableShares(st, L);
  if (shares > freeShares)
    return { ok: false, reason: '能卖的只有没押出去、也不在限售期内的股份，你现在能卖的是 ' + Math.max(0, freeShares).toLocaleString() + ' 股'
      + (_capListedFounderPlacementLockedShares(L) > 0
        ? '（定向增发认购的 ' + _capListedFounderPlacementLockedShares(L).toLocaleString() + ' 股还在18个月限售期内）' : '') };
  if (L.pledge.shares > 0 && (founderShares - shares) * CAP_LISTED_PARAMS.pledgeMaxOfHoldingPct / 100 < L.pledge.shares)
    return { ok: false, reason: '卖完之后质押股份会超过你剩余持股的一半，银行不答应；先还一部分质押融资解押，再减持' };
  var lastPriceC = _capListedLastPriceC(st);
  if (!(lastPriceC > 0)) return { ok: false, reason: '按当前股价算不出成交价，先等行情恢复' };
  var calc = _capListedReduceCalc(st, L, shares, plan.method);
  var discountPct = calc.discountPct, priceC = calc.priceC, grossC = calc.grossC;
  var commissionC = calc.commissionC, stampC = calc.stampC, transferC = calc.transferC;
  var feeC = calc.feeC, costC = calc.costC, taxC = calc.taxC, netC = calc.netC;
  if (!(netC > 0)) return { ok: false, reason: '扣完税费到手不是正数，这笔先不卖' };

  var pctBefore = _capListedNum(st.equityStruct.founderPct, 0);
  var founderAfter = founderShares - shares;
  /* 比例留 6 位小数：总股本上千万时 4 位小数的取整差有十几股，
   * 会把刚卖掉的股份又算回持股与成本批次里 */
  var pctAfter = Math.round(founderAfter / L.sharesTotal * 100000000) / 1000000;
  st.equityStruct.founderPct = pctAfter;
  st.equityStruct.publicPct = Math.round((_capListedNum(st.equityStruct.publicPct, 0)
    + shares / L.sharesTotal * 100) * 1000000) / 1000000;
  L.sharesFloat = Math.min(L.sharesTotal, L.sharesFloat + shares);
  if (!Array.isArray(st.equityStruct.history)) st.equityStruct.history = [];
  st.equityStruct.history.push({ day: day, kind: '减持成交',
    note: (plan.method === 'block' ? '大宗交易' : '集中竞价') + '减持 ' + shares.toLocaleString()
      + ' 股，创始人持股 ' + pctBefore + '%→' + pctAfter + '%' });
  if (st.equityStruct.history.length > 200) st.equityStruct.history.splice(0, st.equityStruct.history.length - 200);
  plan.soldShares = (plan.soldShares || 0) + shares;
  var planDone = plan.soldShares >= plan.shares;
  var planSoldTotal = plan.soldShares, planTotal = plan.shares;
  _capListedCostConsume(L, shares); // 成交成功才核销成本批次（先进先出），拒绝路径不碰账
  L.reductions.push({ day: day, shares: shares, method: plan.method, priceC: priceC,
    grossC: grossC, feeC: feeC, costC: costC, taxC: taxC, netC: netC });
  if (L.reductions.length > CAP_LISTED_PARAMS.reductionsCap) L.reductions.splice(0, L.reductions.length - CAP_LISTED_PARAMS.reductionsCap);
  st.accounts.founder.bankC += netC; // 所得进个人账户，不进公司
  try { _capLedger(st, 'founderBank', '减持成交', netC,
    (plan.method === 'block' ? '大宗交易' : '集中竞价') + '卖出 ' + shares.toLocaleString() + ' 股×'
    + capPriceC(priceC) + ' 元，成交额 ' + capMoneyC(grossC) + '，扣佣金 ' + capMoneyC(commissionC)
    + '、印花税 ' + capMoneyC(stampC) + '、过户费 ' + capMoneyC(transferC)
    + ' 与限售股个税 ' + capMoneyC(taxC) + ' 后到账（先卖最早取得的股份，核销成本 '
    + capMoneyC(costC) + '）', L.code); } catch (e) {}
  if (planDone) L.reducePlan = null;
  var shock = -_capClamp(0.01 + shares / L.sharesTotal * 1.5, 0.01, 0.06)
    * (plan.method === 'block' ? 0.5 : 1);
  capListedDisclose('减持',
    planDone ? '行无疆控股股东减持计划实施完毕公告' : '行无疆控股股东减持股份进展公告',
    '创始人以' + (plan.method === 'block' ? '大宗交易' : '集中竞价') + '方式减持 '
    + shares.toLocaleString() + ' 股，成交价 ' + capPriceC(priceC) + ' 元/股，成交额 '
    + capMoneyC(grossC) + '；本轮计划累计减持 ' + planSoldTotal.toLocaleString() + '/'
    + planTotal.toLocaleString() + ' 股' + (planDone ? '，计划实施完毕' : '')
    + '。减持后创始人持股 ' + pctAfter + '%（减持前 ' + pctBefore + '%）。'
    + (plan.method === 'block' ? '受让方自成交之日起 6 个月内不得转让所受让股份。' : ''),
    { shock: shock });
  /* 减持后持股变少、随市值浮动的额度跟着变小：占用超额当场催告，
   * 截止日明说，不等到第二天才发现。 */
  _capListedCreditMarginSync(st, day);
  var marginAfterReduce = _capListedCreditMarginState(st, day);
  capEmit('reduce-execute');
  var controlNote = pctBefore >= 50 && pctAfter < 50 ? '；持股跌破 50%，绝对控股地位没了，重大事项表决要看其他股东脸色'
    : pctBefore >= 30 && pctAfter < 30 ? '；持股跌破 30%，控制权明显松动' : '';
  return { ok: true, shares: shares, method: plan.method, priceC: priceC,
    discountPct: Math.round(discountPct * 100) / 100, grossC: grossC,
    commissionC: commissionC, stampC: stampC, transferC: transferC, feeC: feeC,
    costC: costC, avgCostC: calc.avgCostC, costDetail: calc.costDetail,
    remainingCostC: calc.remainingCostC, remainingAvgCostC: calc.remainingAvgCostC,
    taxC: taxC, netC: netC, founderSharesAfter: founderAfter,
    founderPctBefore: pctBefore, founderPctAfter: pctAfter,
    pledgePctOfHolding: founderAfter > 0 ? Math.round(L.pledge.shares / founderAfter * 10000) / 100 : 0,
    planSoldShares: planSoldTotal, planRemainingShares: planTotal - planSoldTotal,
    planDone: planDone, founderBankC: st.accounts.founder.bankC,
    buyerLockDays: plan.method === 'block' ? CAP_LISTED_PARAMS.blockBuyerLockDays : 0,
    marginCallC: marginAfterReduce.excessC,
    marginDueDateLabel: marginAfterReduce.call
      ? _capListedDateLabel(marginAfterReduce.call.dueDay) : '',
    reason: '成交了：卖出 ' + shares.toLocaleString() + ' 股×' + capPriceC(priceC) + ' 元，成交额 '
      + capMoneyC(grossC) + '，扣佣金 ' + capMoneyC(commissionC) + '、印花税 ' + capMoneyC(stampC)
      + '、过户费 ' + capMoneyC(transferC) + '、限售股个人所得税 ' + capMoneyC(taxC)
      + '（转让所得 20%；先卖最早取得的股份，核销成本 ' + capMoneyC(costC)
      + '，平均 ' + capPriceC(calc.avgCostC) + ' 元/股），净额 ' + capMoneyC(netC)
      + ' 已进个人账户；持股降到 ' + pctAfter + '%' + controlNote
      + (plan.method === 'block' ? '；受让方 6 个月内不得转让' : '')
      + (marginAfterReduce.excessC > 0 && marginAfterReduce.call
        ? '。减持后持股市值降了，质押融资与提款占用超过随市值浮动的额度 '
          + capMoneyC(marginAfterReduce.excessC) + '，银行催告追加担保或提前还款，请在'
          + _capListedDateLabel(marginAfterReduce.call.dueDay)
          + '前补足；逾期未补足将冻结新提款，并按超额从个人账户强制提前还款（不扣公司现金）'
        : '')
      + '。进展公告一出，股价先承压' };
}
/* v2.94 授信提款接真单：批复额度内真正提款——可用额扣质押融资
 * 与已提款、质押预警/平仓收紧照旧；利率按 LPR+信用等级加点，
 * 每月付息、到期还本，利息真扣个人账户，逾期罚息并降信用等级。
 * 还款先还逾期与利息、再还本金。拒绝零副作用。 */
function capFounderCreditDraw(amountC, termMonths) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '公司还没挂牌上市，股份没有市价，银行没法按股价授信' };
  var day = capDay();
  if (day < L.listDay) return { ok: false, reason: '还没到挂牌交易日（' + _capListedDateLabel(L.listDay) + '），股份没有市价，银行没法按股价授信' };
  if (_capListedIsHalted(L, day)) return { ok: false, reason: '股票停牌中，银行先等复牌看清股价再放款' };
  if (!L.creditApp || L.creditApp.expireDay < day)
    return { ok: false, reason: '还没有生效的授信批复，先申请授信，批下来才能提款' };
  amountC = Math.floor(_capListedInputNum(amountC));
  if (!(amountC > 0)) return { ok: false, reason: '先填这次打算提多少' };
  if (termMonths == null) termMonths = 12;
  termMonths = _capListedInputNum(termMonths);
  if (!(termMonths >= 1 && termMonths <= 24) || Math.floor(termMonths) !== termMonths)
    return { ok: false, reason: '提款期限要在 1–24 个月之间' };
  var maturityDay = day + termMonths * 30;
  if (maturityDay > L.creditApp.expireDay)
    return { ok: false, reason: '这笔提款到期日（' + _capListedDateLabel(maturityDay) + '）晚于授信额度到期日（'
      + _capListedDateLabel(L.creditApp.expireDay) + '），选短一点的期限，或等额度续批' };
  var overdueC = (L.creditLoans || []).reduce(function (s, x) { return s + (x.dueC || 0); }, 0)
    + (L.pledge.overdueC || 0);
  if (overdueC > 0)
    return { ok: false, reason: '还有 ' + capMoneyC(overdueC) + ' 逾期没还，银行冻结新提款，先把逾期的还清' };
  var marginDraw = _capListedCreditMarginState(st, day);
  if (marginDraw.excessC > 0 && marginDraw.call)
    return { ok: false, reason: marginDraw.frozen
      ? '追加担保催告' + _capListedDateLabel(marginDraw.call.dueDay)
        + '到期未补足，银行已冻结新提款；先还款或追加担保把超额 '
        + capMoneyC(marginDraw.excessC) + ' 补足'
      : '占用已超过随市值浮动的额度 ' + capMoneyC(marginDraw.excessC)
        + '，追加担保催告未补足前银行不放新款；请在'
        + _capListedDateLabel(marginDraw.call.dueDay) + '前还款或追加担保' };
  var activeLoans = (L.creditLoans || []).filter(function (x) {
    return x.balanceC + x.dueC + x.accruedC > 0;
  }).length;
  if (activeLoans >= CAP_LISTED_PARAMS.creditLoansCap)
    return { ok: false, reason: '未还清的提款已经有 ' + activeLoans + ' 笔，银行先不受理新提款，还清一笔再提' };
  var mktC = _capListedFounderShares(st) * _capListedLastPriceC(st);
  var limitC = Math.min(L.creditApp.limitC, Math.round(mktC * CAP_LISTED_PARAMS.creditLinePct / 100));
  var drawnC = _capListedCreditOutstanding(L);
  var usedC = L.pledge.loanC + drawnC;
  var risk = _capListedPledgeRisk(st);
  var factor = risk.level === 'liquid' ? 0 : risk.level === 'warn' ? 0.5 : 1;
  var availableC = _capListedCreditAvailableC(limitC, L.pledge.loanC, drawnC, factor);
  if (amountC > availableC)
    return { ok: false, reason: factor === 0
      ? '质押已跌破平仓线，银行把授信可用额冻结为零，眼下提不了款；补押或还款、股价回升后恢复'
      : '可用额度只有 ' + capMoneyC(availableC) + '（额度 ' + capMoneyC(limitC)
        + ' 扣质押融资与已提款 ' + capMoneyC(usedC)
        + (factor < 1 ? '，质押跌破预警线再收紧一半' : '') + '），这次最多提这么多' };
  var rate = _capListedCreditRate(st);
  var loan = { id: 'CL' + (++L.seq), day: day, principalC: amountC, balanceC: amountC,
    accruedC: 0, dueC: 0, paidC: 0, rateAnnual: rate.rateAnnual, grade: rate.grade,
    termMonths: termMonths, maturityDay: maturityDay, nextInterestDay: day + 30,
    lastAccrueDay: day, overdueSinceDay: 0, status: '正常' };
  L.creditLoans.push(loan);
  /* 只清已还清的旧笔腾位置，未还清债务一笔不挤掉 */
  while (L.creditLoans.length > CAP_LISTED_PARAMS.creditLoansCap) {
    var paidIdx = -1;
    for (var li = 0; li < L.creditLoans.length; li++)
      if (L.creditLoans[li].status === '已还清') { paidIdx = li; break; }
    if (paidIdx < 0) break;
    L.creditLoans.splice(paidIdx, 1);
  }
  st.accounts.founder.bankC += amountC; // 提款进个人账户，不进公司
  try { _capLedger(st, 'founderBank', '授信提款', amountC,
    '私人银行授信提款 ' + capMoneyC(amountC) + '，年利率 ' + rate.ratePct.toFixed(2)
    + '%（' + rate.note + '），每月付息、' + _capListedDateLabel(maturityDay) + '到期还本', loan.id); } catch (e) {}
  capEmit('credit-draw');
  var monthlyInterestC = Math.round(amountC * rate.rateAnnual * 30 / 365);
  return { ok: true, loanId: loan.id, amountC: amountC, termMonths: termMonths,
    ratePct: rate.ratePct, lprPct: rate.lprPct, spreadPct: rate.spreadPct, grade: rate.grade,
    monthlyInterestC: monthlyInterestC, maturityDay: maturityDay,
    maturityDateLabel: _capListedDateLabel(maturityDay),
    nextInterestDay: loan.nextInterestDay,
    nextInterestDateLabel: _capListedDateLabel(loan.nextInterestDay),
    availableAfterC: availableC - amountC, founderBankC: st.accounts.founder.bankC,
    reason: '提款到账：' + capMoneyC(amountC) + ' 已进个人账户，年利率 ' + rate.ratePct.toFixed(2)
      + '%（' + rate.note + '），每月付息约 ' + capMoneyC(monthlyInterestC)
      + '、从个人账户真扣，' + _capListedDateLabel(maturityDay) + '到期还本；逾期罚息按原利率上浮 50%，信用等级会降' };
}
function capFounderCreditRepay(loanId, amountC) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '公司还没挂牌上市，没有私人银行提款要还' };
  var loan = null;
  (L.creditLoans || []).forEach(function (x) {
    if (loan) return;
    if (loanId ? x.id === loanId : (x.balanceC + x.accruedC + x.dueC) > 0) loan = x;
  });
  /* 不指定笔数时先还质押逾期款（追加担保处置转逾期的那部分），
   * 再还最先一笔提款；指定笔数只还那笔，口径照旧。 */
  var pledgeOverdueC = loanId ? 0 : (L.pledge.overdueC || 0);
  if (!loan && !(pledgeOverdueC > 0))
    return { ok: false, reason: loanId ? '找不到这笔提款' : '眼下没有没还清的提款' };
  var loanOwedC = loan ? loan.balanceC + loan.accruedC + loan.dueC : 0;
  var owedC = pledgeOverdueC + loanOwedC;
  if (!(owedC > 0)) return { ok: false, reason: '这笔提款已经还清了' };
  amountC = amountC == null ? owedC : Math.floor(_capListedInputNum(amountC));
  if (!(amountC > 0)) return { ok: false, reason: '先填这次打算还多少' };
  if (amountC > owedC)
    return { ok: false, reason: '连本带息还欠 ' + capMoneyC(owedC) + '，不用还这么多' };
  if (amountC > st.accounts.founder.bankC)
    return { ok: false, reason: '个人账户只有 ' + capMoneyC(Math.max(0, st.accounts.founder.bankC))
      + '，不够还 ' + capMoneyC(amountC) + '；公司的钱不能直接拿来还，先走分红、薪酬这些正路' };
  var left = amountC, parts = [], loanPaidC = 0;
  if (pledgeOverdueC > 0 && left > 0) {
    var pPay = Math.min(left, pledgeOverdueC);
    L.pledge.loanC -= pPay; L.pledge.overdueC -= pPay; left -= pPay;
    parts.push('质押逾期款 ' + capMoneyC(pPay));
    if (L.pledge.overdueC <= 0) {
      L.pledge.overdueC = 0; L.pledge.overdueSinceDay = 0;
      L.pledge.overdueLastAccrueDay = 0;
    }
  }
  if (loan && left > 0) {
    [['dueC', '逾期款'], ['accruedC', '已计利息'], ['balanceC', '本金']].forEach(function (kv) {
      var pay = Math.min(left, loan[kv[0]]);
      if (pay > 0) {
        loan[kv[0]] -= pay; left -= pay; loanPaidC += pay;
        parts.push(kv[1] + ' ' + capMoneyC(pay));
      }
    });
    loan.paidC = (loan.paidC || 0) + loanPaidC;
    if (loan.dueC <= 0) loan.overdueSinceDay = 0;
    loan.status = (loan.balanceC <= 0 && loan.dueC <= 0 && loan.accruedC <= 0) ? '已还清'
      : loan.dueC > 0 ? '逾期' : '正常';
  }
  st.accounts.founder.bankC -= amountC;
  try { _capLedger(st, 'founderBank', '授信还款', -amountC,
    '私人银行还款（' + parts.join('、') + '），从个人账户扣除',
    loan ? loan.id : L.code); } catch (e) {}
  /* 还款后当场对催告：超额归零解除重置，还差着的明说截止日 */
  var hadCall = !!L.creditMarginCall;
  _capListedCreditMarginSync(st, capDay());
  var marginAfterRepay = _capListedCreditMarginState(st, capDay());
  capEmit('credit-repay');
  var remainC = (L.pledge.overdueC || 0)
    + (loan ? loan.balanceC + loan.accruedC + loan.dueC : 0);
  return { ok: true, loanId: loan ? loan.id : null, amountC: amountC, remainC: remainC,
    status: loan ? loan.status : (remainC > 0 ? '逾期' : '已还清'),
    marginCallC: marginAfterRepay.excessC,
    founderBankC: st.accounts.founder.bankC,
    reason: '还了 ' + capMoneyC(amountC) + '（' + parts.join('、') + '）'
      + (remainC > 0 ? '，还欠 ' + capMoneyC(remainC) : '，这笔还清了')
      + (hadCall && marginAfterRepay.excessC <= 0
        ? '；占用回到额度内，银行解除追加担保催告'
        : marginAfterRepay.excessC > 0 && marginAfterRepay.call
          ? '；占用仍超过额度 ' + capMoneyC(marginAfterRepay.excessC)
            + '，请在' + _capListedDateLabel(marginAfterRepay.call.dueDay) + '前补足'
          : '') };
}

/* ================= 12. 送转股：资本公积转增 + 未分配利润送红股（v2.96） =================
 * 真实规则：转增股本的钱从资本公积出、送红股的钱从未分配利润出，
 * 每新增一股按面值 ¥1 转入股本，公司净资产一分不增；全体股东同
 * 比例得股，持股比例不变；除权参考价 = 除权前收盘价 ÷（1＋每股
 * 送转比例），市值不虚增。预案披露后经股东大会审议，股权登记日
 * 次一交易日除权；限售股送转所得股份仍在限售期内，质押股份同
 * 比例增加、融资本金不变。
 * 账目口径（读真实账，缺数明说不编）：资本公积只认发行溢价
 * （募资净额扣新股面值，懒种子见 capListedNormalize）；未分配利润
 * 没有单独台账，用备考净资产倒算：净资产 − 股本（注册资本）−
 * 资本公积，净资产账读不到时送红股不可用、明说暂缺，转增不受
 * 影响。倒算为负就是没有可送的利润，不许透支送股。
 * 除权同步点一处不漏：总股本/流通股/发行构成、创始人与公众持股
 * （比例不变）、成本批次（股数同比例增、总成本不变）、质押股数、
 * 减持计划与近90日已减股数、机构持股、历史K线与每股派息前复权、
 * 注册资本。股价锚（净利润×PE÷总股本）与授信额度（持股市值
 * 比例）都是派生读数，股数与价格同比例反向变化后自动不变，
 * 身家不虚增、不双计。 */
function _capListedNetAssetsC() { // 备考净资产（与行情页每股净资产同一本账）
  try {
    if (typeof valBuildBS === 'function') {
      var bs = valBuildBS();
      if (bs && isFinite(bs.netAssetsC)) return Math.round(bs.netAssetsC);
    }
  } catch (e) {}
  try {
    if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.finNetAssetsC === 'function') {
      var na = GAME.sel.finNetAssetsC();
      if (na != null && isFinite(na)) return Math.round(na);
    }
  } catch (e) {}
  return null;
}
function _capListedEquityAcct(st, L) {
  var shareCapitalC = Math.max(0, _capListedInt(st.equityStruct && st.equityStruct.regCapitalC, 0))
    || L.sharesTotal * CAP_LISTED_PARAMS.faceValueC;
  var netAssetsC = _capListedNetAssetsC();
  var retainedC = netAssetsC == null ? null
    : netAssetsC - shareCapitalC - (L.capitalReserveC || 0);
  var maxPer10 = function (amtC) {
    if (!(amtC > 0) || !(L.sharesTotal > 0)) return 0;
    return Math.floor(amtC / CAP_LISTED_PARAMS.faceValueC / L.sharesTotal * 1000) / 100;
  };
  return { shareCapitalC: shareCapitalC, capitalReserveC: L.capitalReserveC || 0,
    netAssetsC: netAssetsC, retainedC: retainedC,
    maxConvPer10: Math.min(CAP_LISTED_PARAMS.bonusMaxPer10, maxPer10(L.capitalReserveC || 0)),
    maxBonusPer10: retainedC == null ? null
      : Math.min(CAP_LISTED_PARAMS.bonusMaxPer10, maxPer10(retainedC)),
    note: '资本公积按发行溢价核定（募资净额扣新股面值入股本的部分）；'
      + (retainedC == null
        ? '未分配利润的账眼下读不到，送红股先办不了，转增不受影响'
        : '未分配利润按净资产扣股本与资本公积倒算，账上没有的利润不编造') };
}
function _capListedBonusCalc(st, L, convPer10, bonusPer10) {
  convPer10 = Math.round(_capListedInputNum(convPer10) * 100) / 100;
  bonusPer10 = Math.round(_capListedInputNum(bonusPer10) * 100) / 100;
  if (!isFinite(convPer10) || !isFinite(bonusPer10)
      || convPer10 < 0 || bonusPer10 < 0
      || convPer10 > CAP_LISTED_PARAMS.bonusMaxPer10
      || bonusPer10 > CAP_LISTED_PARAMS.bonusMaxPer10)
    return { valid: false, reason: '每10股转增、送股各填 0–' + CAP_LISTED_PARAMS.bonusMaxPer10 + ' 股' };
  if (!(convPer10 + bonusPer10 > 0))
    return { valid: false, reason: '先填每10股转增几股、送几股，两样都是零就没有方案' };
  if (convPer10 + bonusPer10 > CAP_LISTED_PARAMS.bonusMaxPer10)
    return { valid: false, reason: '每10股转增加送股合计最多 ' + CAP_LISTED_PARAMS.bonusMaxPer10 + ' 股，这套方案超了' };
  var acct = _capListedEquityAcct(st, L);
  var total = L.sharesTotal;
  var addedConvShares = Math.floor(total * convPer10 / 10);
  var addedBonusShares = Math.floor(total * bonusPer10 / 10);
  var addedShares = addedConvShares + addedBonusShares;
  if (!(addedShares > 0))
    return { valid: false, reason: '按这个比例算下来新增股份还不到 1 股，比例填大一点' };
  var newTotal = total + addedShares;
  var needReserveC = addedConvShares * CAP_LISTED_PARAMS.faceValueC;
  var needRetainedC = addedBonusShares * CAP_LISTED_PARAMS.faceValueC;
  var blockers = [];
  if (needReserveC > acct.capitalReserveC)
    blockers.push('资本公积只有 ' + capMoneyC(acct.capitalReserveC) + '，每10股最多转增 '
      + acct.maxConvPer10 + ' 股，这套方案要转 ' + capMoneyC(needReserveC) + '，不够');
  if (addedBonusShares > 0 && acct.retainedC == null)
    blockers.push('未分配利润的账眼下读不到，送红股先办不了；只做转增不受影响');
  else if (needRetainedC > Math.max(0, acct.retainedC || 0))
    blockers.push('未分配利润只有 ' + capMoneyC(Math.max(0, acct.retainedC || 0))
      + '，每10股最多送 ' + acct.maxBonusPer10 + ' 股，这套方案要送 '
      + capMoneyC(needRetainedC) + '，不够');
  var priceC = _capListedLastPriceC(st);
  var exPriceC = priceC > 0 ? Math.max(1, Math.round(priceC * total / newTotal)) : 0;
  var founderPct = _capListedNum(st.equityStruct.founderPct, 0);
  var founderBefore = _capListedFounderShares(st);
  var founderAfter = Math.round(newTotal * founderPct / 100);
  var cost = _capListedCostSummary(st, L);
  var fin = _capListedFin();
  var epsBeforeC = Math.round(fin.net12C / total * 100) / 100;
  var epsAfterC = Math.round(fin.net12C / newTotal * 100) / 100;
  var bvpsBeforeC = acct.netAssetsC > 0 ? Math.round(acct.netAssetsC / total * 100) / 100 : null;
  var bvpsAfterC = acct.netAssetsC > 0 ? Math.round(acct.netAssetsC / newTotal * 100) / 100 : null;
  return { valid: true, feasible: blockers.length === 0, blockers: blockers,
    convPer10: convPer10, bonusPer10: bonusPer10,
    sharesTotalBefore: total, sharesTotalAfter: newTotal,
    addedConvShares: addedConvShares, addedBonusShares: addedBonusShares,
    addedShares: addedShares, needReserveC: needReserveC, needRetainedC: needRetainedC,
    capitalReserveC: acct.capitalReserveC, retainedC: acct.retainedC,
    netAssetsC: acct.netAssetsC, shareCapitalC: acct.shareCapitalC,
    maxConvPer10: acct.maxConvPer10, maxBonusPer10: acct.maxBonusPer10,
    priceC: priceC, exPriceC: exPriceC,
    marketCapBeforeC: priceC * total, marketCapAfterC: exPriceC * newTotal,
    founderSharesBefore: founderBefore, founderSharesAfter: founderAfter,
    founderPct: Math.round(founderPct * 100) / 100,
    floatSharesBefore: L.sharesFloat,
    floatSharesAfter: Math.min(newTotal, Math.round(L.sharesFloat * newTotal / total)),
    avgCostBeforeC: cost.avgCostC,
    avgCostAfterC: founderAfter > 0 ? Math.round(cost.totalCostC / founderAfter * 100) / 100 : 0,
    totalCostC: cost.totalCostC,
    epsBeforeC: epsBeforeC, epsAfterC: epsAfterC,
    bvpsBeforeC: bvpsBeforeC, bvpsAfterC: bvpsAfterC,
    acctNote: acct.note };
}
function _capListedBonusBlockReason(st, L) {
  if (!_capListedIsListed(st)) return '公司还没挂牌上市，送转股要等上市之后';
  if (capDay() < L.listDay) return '还没到挂牌交易日（' + _capListedDateLabel(L.listDay) + '），送转股先等挂牌';
  if (!L.bars.length) return '挂牌后还没有成交价，除权参考价算不出来，先等第一个交易日';
  if (_capListedIsHalted(L, capDay())) return '股票停牌中，送转股方案等复牌再披露';
  var sens = _capListedSensitivePeriod();
  if (sens) return '正处' + sens.label + '披露前窗口期，送转股方案等定期报告披露后再发';
  if (L.bonusPlan) return '上一套送转股方案已在' + _capListedDateLabel(L.bonusPlan.day)
    + '披露，' + _capListedDateLabel(L.bonusPlan.exDay) + '除权；这一套没走完，不能再发新方案';
  return '';
}
function _capListedBonusPlanView(plan) {
  if (!plan) return null;
  return { convPer10: plan.convPer10, bonusPer10: plan.bonusPer10,
    day: plan.day, dateLabel: _capListedDateLabel(plan.day),
    recordDay: plan.recordDay, recordDateLabel: _capListedDateLabel(plan.recordDay),
    exDay: plan.exDay, exDateLabel: _capListedDateLabel(plan.exDay),
    implAnnounced: !!plan.implAnnounced };
}
function capListedBonusInfo() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { listed: false, plan: null, hist: [],
      reason: '公司还没挂牌上市，送转股要等上市之后',
      note: '上市之后才能用资本公积转增股本、用未分配利润送红股' };
  var acct = _capListedEquityAcct(st, L);
  var block = _capListedBonusBlockReason(st, L);
  return { listed: true, code: L.code, sharesTotal: L.sharesTotal,
    shareCapitalC: acct.shareCapitalC, capitalReserveC: acct.capitalReserveC,
    retainedC: acct.retainedC, netAssetsC: acct.netAssetsC,
    maxConvPer10: acct.maxConvPer10, maxBonusPer10: acct.maxBonusPer10,
    plan: _capListedBonusPlanView(L.bonusPlan),
    hist: (L.bonusHist || []).slice().reverse().map(function (x) {
      return { day: x.day, exDay: x.exDay, exDateLabel: _capListedDateLabel(x.exDay),
        convPer10: x.convPer10, bonusPer10: x.bonusPer10,
        sharesBefore: x.sharesBefore, sharesAfter: x.sharesAfter,
        addedShares: x.addedShares, prevCloseC: x.prevCloseC, exPriceC: x.exPriceC };
    }),
    canPropose: !block, blockReason: block,
    note: acct.note + '。送转只是把净资产在股本与公积、利润之间挪一挪，'
      + '公司净资产不增，全体股东同比例得股、持股比例不变；股数变多，'
      + '每股收益与每股净资产同比例摊薄，除权价按比例下调，总市值不虚增。' };
}
function _capListedBonusNote(c) {
  return '每10股' + (c.convPer10 > 0 ? '转增 ' + c.convPer10 + ' 股' : '')
    + (c.convPer10 > 0 && c.bonusPer10 > 0 ? '、' : '')
    + (c.bonusPer10 > 0 ? '送红股 ' + c.bonusPer10 + ' 股' : '')
    + '：总股本 ' + c.sharesTotalBefore.toLocaleString() + ' 股→'
    + c.sharesTotalAfter.toLocaleString() + ' 股，你的持股 '
    + c.founderSharesBefore.toLocaleString() + ' 股→' + c.founderSharesAfter.toLocaleString()
    + ' 股（占比 ' + c.founderPct + '% 不变），除权参考价约 ' + capPriceC(c.exPriceC)
    + ' 元（现价 ' + capPriceC(c.priceC) + ' 元），你的平均成本 '
    + capPriceC(c.avgCostBeforeC) + ' 元/股→' + capPriceC(c.avgCostAfterC)
    + ' 元/股（成本合计不变）；每股收益 ' + capPriceC(c.epsBeforeC) + ' 元→'
    + capPriceC(c.epsAfterC) + ' 元'
    + (c.bvpsBeforeC != null ? '，每股净资产 ' + capPriceC(c.bvpsBeforeC) + ' 元→'
      + capPriceC(c.bvpsAfterC) + ' 元' : '，每股净资产的账暂缺')
    + '，都是股数变多摊薄的，公司净资产与总市值不因此增加';
}
/* 方案实时预览：只测算不落账，填数即算新总股本/你的持股/除权价/摊薄成本 */
function capListedBonusPreview(convPer10, bonusPer10) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，送转股要等上市之后' };
  var c = _capListedBonusCalc(st, L, convPer10, bonusPer10);
  if (!c.valid) return { ok: false, reason: c.reason };
  c.ok = true;
  c.blockReason = _capListedBonusBlockReason(st, L);
  c.note = _capListedBonusNote(c)
    + (c.blockers.length ? '；办不了：' + c.blockers.join('；') : '')
    + (c.blockReason ? '；眼下也不能披露：' + c.blockReason : '');
  return c;
}
function capListedBonusPropose(convPer10, bonusPer10) {
  var st = capState(), L = capListedNormalize(st);
  var block = _capListedBonusBlockReason(st, L);
  if (block) return { ok: false, reason: block };
  var c = _capListedBonusCalc(st, L, convPer10, bonusPer10);
  if (!c.valid) return { ok: false, reason: c.reason };
  if (!c.feasible) return { ok: false, reason: c.blockers.join('；') };
  var day = capDay();
  var exDay = capAddTradingDays(day, CAP_LISTED_PARAMS.bonusLeadTradingDays);
  var recordDay = capPrevTradingDay(exDay);
  L.bonusPlan = { convPer10: c.convPer10, bonusPer10: c.bonusPer10, day: day,
    recordDay: recordDay, exDay: exDay, implAnnounced: false };
  capListedDisclose('送转', '行无疆利润分配及资本公积转增股本预案公告',
    '董事会审议通过利润分配预案：以总股本 ' + c.sharesTotalBefore.toLocaleString() + ' 股为基数，'
    + '每10股' + (c.convPer10 > 0 ? '以资本公积转增 ' + c.convPer10 + ' 股' : '')
    + (c.convPer10 > 0 && c.bonusPer10 > 0 ? '、' : '')
    + (c.bonusPer10 > 0 ? '以未分配利润送红股 ' + c.bonusPer10 + ' 股' : '')
    + '，合计新增 ' + c.addedShares.toLocaleString() + ' 股，实施后总股本 '
    + c.sharesTotalAfter.toLocaleString() + ' 股。转增需资本公积 ' + capMoneyC(c.needReserveC)
    + '（现有 ' + capMoneyC(c.capitalReserveC) + '）'
    + (c.addedBonusShares > 0 ? '，送股需未分配利润 ' + capMoneyC(c.needRetainedC)
      + '（现有 ' + capMoneyC(Math.max(0, c.retainedC || 0)) + '）' : '')
    + '。送转后公司净资产不变，每股收益由 ' + capPriceC(c.epsBeforeC) + ' 元摊薄到 '
    + capPriceC(c.epsAfterC) + ' 元'
    + (c.bvpsBeforeC != null ? '，每股净资产由 ' + capPriceC(c.bvpsBeforeC) + ' 元摊薄到 '
      + capPriceC(c.bvpsAfterC) + ' 元' : '')
    + '；全体股东持股比例不变，限售股送转所得股份仍在限售期内。预案尚需股东大会审议，'
    + '股权登记日 ' + _capListedDateLabel(recordDay) + '，除权日 ' + _capListedDateLabel(exDay) + '。');
  capEmit('bonus-plan');
  return { ok: true, convPer10: c.convPer10, bonusPer10: c.bonusPer10,
    day: day, recordDay: recordDay, exDay: exDay,
    recordDateLabel: _capListedDateLabel(recordDay),
    exDateLabel: _capListedDateLabel(exDay), preview: c,
    reason: '预案已披露：' + _capListedBonusNote(c) + '。股权登记日 '
      + _capListedDateLabel(recordDay) + '，' + _capListedDateLabel(exDay)
      + '除权；股东大会审议期间资本公积与未分配利润若不够，方案会终止并公告' };
}
/* 除权日实施：全套同步一次落账，落完才发公告（公告里的清洗对账
 * 读到的已是新股本）。账不够则终止方案，不做一半。 */
function _capListedBonusImplement(st, L, exDay) {
  var plan = L.bonusPlan;
  if (!plan) return null;
  var c = _capListedBonusCalc(st, L, plan.convPer10, plan.bonusPer10);
  if (!c.valid || !c.feasible) {
    L.bonusPlan = null;
    capListedDisclose('送转', '行无疆送转股方案终止公告',
      '原定' + _capListedDateLabel(exDay) + '实施的送转股方案（每10股转增 ' + plan.convPer10
      + ' 股、送红股 ' + plan.bonusPer10 + ' 股）因'
      + (c.valid ? c.blockers.join('；') : c.reason)
      + '，经董事会审议终止实施，总股本与各股东持股不变。',
      { shock: -0.02, day: exDay });
    capEmit('bonus-cancel');
    return { ok: false, cancelled: true, reason: c.valid ? c.blockers.join('；') : c.reason };
  }
  var factor = c.sharesTotalAfter / c.sharesTotalBefore;
  var prevCloseC = L.bars.length ? L.bars[L.bars.length - 1].c : c.priceC;
  var exPriceC = Math.max(1, Math.round(prevCloseC * c.sharesTotalBefore / c.sharesTotalAfter));
  var scale = function (n) { return Math.round(n * factor); };
  var adjPx = function (n) { return n > 0 ? Math.max(1, Math.round(n / factor)) : n; };
  /* 历史K线前复权：价同比例下调、量同比例上调，成交额与涨跌幅不变 */
  L.bars.forEach(function (b) {
    b.o = adjPx(b.o); b.h = adjPx(b.h); b.l = adjPx(b.l); b.c = adjPx(b.c);
    b.prevCloseC = adjPx(b.prevCloseC);
    b.limitUpC = adjPx(b.limitUpC); b.limitDownC = adjPx(b.limitDownC);
    b.v = scale(b.v);
  });
  L.priceAdjFactor = _capClamp((L.priceAdjFactor || 1) * factor, 1, 1000);
  (L.divHist || []).forEach(function (x) { x.dpsC = Math.round(x.dpsC / factor * 100) / 100; });
  (L.reductions || []).forEach(function (r) {
    r.shares = scale(r.shares); r.priceC = adjPx(r.priceC);
  });
  if (L.pledge) {
    L.pledge.shares = Math.min(c.founderSharesAfter, scale(L.pledge.shares));
    /* 追加担保押入股数同比例增加，抵超额的担保价值除权前后不变 */
    L.pledge.collateralShares = Math.min(L.pledge.shares,
      scale(L.pledge.collateralShares || 0));
    (L.pledge.hist || []).forEach(function (x) {
      x.shares = scale(x.shares); x.priceC = adjPx(x.priceC);
    });
  }
  if (L.reducePlan) {
    L.reducePlan.shares = scale(L.reducePlan.shares);
    L.reducePlan.soldShares = scale(L.reducePlan.soldShares || 0);
  }
  /* 回购方案同比例调整：价格上限/均价除权下调，股数上限与已回购
   * 股数同比例增加，金额区间与已花金额不变（成交总额不因送转改变） */
  if (L.buybackPlan) {
    var bb = L.buybackPlan;
    bb.priceCapC = adjPx(bb.priceCapC); bb.avg30C = adjPx(bb.avg30C);
    bb.sharesCap = Math.max(100, Math.round(scale(bb.sharesCap) / 100) * 100);
    (bb.execs || []).forEach(function (x) {
      x.shares = scale(x.shares); x.priceC = adjPx(x.priceC);
    });
    bb.cumShares = scale(bb.cumShares || 0);
  }
  (L.buybackHist || []).forEach(function (x) {
    x.priceCapC = adjPx(x.priceCapC); x.avgPriceC = adjPx(x.avgPriceC || 0);
    x.sharesCap = Math.max(100, Math.round(scale(x.sharesCap) / 100) * 100);
    x.cumShares = scale(x.cumShares || 0); x.avg30C = adjPx(x.avg30C || 0);
  });
  /* 定增在途方案同比例调整：发行股数/创始人认购股数同比例增，
   * 发行价/均价/底价除权下调，募资总额不变（按新股数×新价重算，
   * 取整差在元级）；已发行历史与限售批次同样调整，解锁日不变 */
  if (L.placementPlan) {
    var pp = L.placementPlan;
    pp.shares = scale(pp.shares);
    pp.founderShares = Math.min(pp.shares, scale(pp.founderShares || 0));
    pp.priceC = adjPx(pp.priceC); pp.avg20C = adjPx(pp.avg20C);
    pp.floorPriceC = Math.ceil(pp.avg20C * CAP_LISTED_PARAMS.placementFloorPct / 100);
    if (pp.priceC < pp.floorPriceC) pp.priceC = pp.floorPriceC;
    pp.grossC = pp.shares * pp.priceC;
    pp.feeC = Math.round(pp.grossC * CAP_LISTED_PARAMS.placementFeePct / 100);
    pp.netC = pp.grossC - pp.feeC;
  }
  (L.placementHist || []).forEach(function (x) {
    x.shares = scale(x.shares);
    x.founderShares = Math.min(x.shares, scale(x.founderShares || 0));
    x.priceC = adjPx(x.priceC); x.avg20C = adjPx(x.avg20C || 0);
    x.floorPriceC = adjPx(x.floorPriceC || 0);
    x.sharesBefore = scale(x.sharesBefore || 0);
    x.sharesAfter = scale(x.sharesAfter || 0);
  });
  (L.placementLocks || []).forEach(function (x) {
    x.shares = scale(x.shares); x.priceC = adjPx(x.priceC || 0);
  });
  /* 可转债转股价同比例除权下调：预案/存续债券/历史一处不漏，
   * 债券面值与募资规模不变，转股可得股数同比例增加 */
  if (L.cbPlan) {
    L.cbPlan.convPriceC = adjPx(L.cbPlan.convPriceC);
    L.cbPlan.avg20C = adjPx(L.cbPlan.avg20C || 0);
    L.cbPlan.avg1C = adjPx(L.cbPlan.avg1C || 0);
    L.cbPlan.floorC = Math.max(L.cbPlan.avg20C, L.cbPlan.avg1C);
    if (L.cbPlan.convPriceC < L.cbPlan.floorC) L.cbPlan.convPriceC = L.cbPlan.floorC;
  }
  (L.cbBonds || []).concat(L.cbHist || []).forEach(function (x) {
    x.convPriceC = adjPx(x.convPriceC);
    x.avg20C = adjPx(x.avg20C || 0); x.avg1C = adjPx(x.avg1C || 0);
    x.floorC = Math.max(x.avg20C, x.avg1C);
    x.convertedShares = scale(x.convertedShares || 0); // 已转股股数同比例增，面值账不变
  });
  (L.institutions || []).forEach(function (x) { x.shares0 = scale(x.shares0); });
  /* 成本批次摊薄：每批股数同比例增、总成本不变，取整差落最大一批，
   * 合计恒等于除权后的创始人持股 */
  var lots = L.costLots || [];
  lots.forEach(function (lot) { lot.shares = scale(lot.shares); });
  var lotSum = lots.reduce(function (s, x) { return s + x.shares; }, 0);
  if (lots.length && lotSum !== c.founderSharesAfter) {
    var big = lots[0];
    lots.forEach(function (lot) { if (lot.shares > big.shares) big = lot; });
    big.shares = Math.max(1, big.shares + (c.founderSharesAfter - lotSum));
  }
  L.sharesTotal = c.sharesTotalAfter;
  L.sharesFloat = c.floatSharesAfter;
  L.newShares = Math.min(c.sharesTotalAfter, scale(L.newShares));
  L.sharesOld = c.sharesTotalAfter - L.newShares;
  L.capitalReserveC = Math.max(0, (L.capitalReserveC || 0) - c.needReserveC);
  var eq = st.equityStruct;
  eq.regCapitalC = (eq.regCapitalC || 0) + c.addedShares * CAP_LISTED_PARAMS.faceValueC;
  if (eq.shares && typeof eq.shares === 'object' && !Array.isArray(eq.shares))
    Object.keys(eq.shares).forEach(function (k) {
      if (typeof eq.shares[k] === 'number') eq.shares[k] = scale(eq.shares[k]);
    });
  if (typeof eq.totalShares === 'number') eq.totalShares = c.sharesTotalAfter;
  if (!Array.isArray(eq.history)) eq.history = [];
  eq.history.push({ day: exDay, kind: '送转股',
    note: '每10股转增 ' + c.convPer10 + ' 股、送红股 ' + c.bonusPer10 + ' 股，总股本 '
      + c.sharesTotalBefore.toLocaleString() + ' 股→' + c.sharesTotalAfter.toLocaleString()
      + ' 股，各股东持股比例不变，创始人仍占 ' + c.founderPct + '%' });
  if (eq.history.length > 200) eq.history.splice(0, eq.history.length - 200);
  var rec = { day: plan.day, exDay: exDay, convPer10: c.convPer10, bonusPer10: c.bonusPer10,
    sharesBefore: c.sharesTotalBefore, sharesAfter: c.sharesTotalAfter,
    addedShares: c.addedShares, prevCloseC: prevCloseC, exPriceC: exPriceC };
  if (!Array.isArray(L.bonusHist)) L.bonusHist = [];
  L.bonusHist.push(rec);
  if (L.bonusHist.length > CAP_LISTED_PARAMS.bonusHistCap)
    L.bonusHist.splice(0, L.bonusHist.length - CAP_LISTED_PARAMS.bonusHistCap);
  var implAnnounced = plan.implAnnounced;
  var recordDay = plan.recordDay;
  L.bonusPlan = null;
  if (!implAnnounced)
    capListedDisclose('送转', '行无疆利润分配及资本公积转增股本实施公告',
      '股东大会已审议通过送转股方案：每10股转增 ' + c.convPer10 + ' 股、送红股 '
      + c.bonusPer10 + ' 股，股权登记日 ' + _capListedDateLabel(recordDay)
      + '，除权日 ' + _capListedDateLabel(exDay) + '，新增股份于除权日上市流通'
      + '（限售股送转所得仍在限售期内）。',
      { shock: 0, day: Math.min(capPrevTradingDay(exDay), capDay()) });
  capListedDisclose('送转', '行无疆送转股除权公告',
    '今日除权：每10股转增 ' + c.convPer10 + ' 股、送红股 ' + c.bonusPer10 + ' 股已到账，'
    + '总股本由 ' + c.sharesTotalBefore.toLocaleString() + ' 股增至 '
    + c.sharesTotalAfter.toLocaleString() + ' 股，流通股增至 '
    + c.floatSharesAfter.toLocaleString() + ' 股；除权参考价 ' + capPriceC(exPriceC)
    + ' 元（除权前收盘 ' + capPriceC(prevCloseC) + ' 元按送转比例下调），总市值不因送转增加。'
    + '每股收益摊薄到 ' + capPriceC(c.epsAfterC) + ' 元'
    + (c.bvpsAfterC != null ? '，每股净资产摊薄到 ' + capPriceC(c.bvpsAfterC) + ' 元' : '')
    + '；全体股东持股比例不变，质押股份同比例增加、融资本金不变。'
    + '送红股的个人所得税递延到股份转让时按持股期限差别化计征，转增股本不征个人所得税。',
    { shock: 0, day: exDay });
  capEmit('bonus-ex');
  return { ok: true, exDay: exDay, exPriceC: exPriceC, prevCloseC: prevCloseC,
    sharesTotalBefore: c.sharesTotalBefore, sharesTotalAfter: c.sharesTotalAfter,
    addedShares: c.addedShares, founderSharesAfter: c.founderSharesAfter,
    reason: '除权完成：总股本 ' + c.sharesTotalAfter.toLocaleString() + ' 股，除权参考价 '
      + capPriceC(exPriceC) + ' 元，你的持股 ' + c.founderSharesAfter.toLocaleString()
      + ' 股（占比 ' + c.founderPct + '% 不变），平均成本摊薄到 '
      + capPriceC(c.avgCostAfterC) + ' 元/股' };
}

/* ================= 股份回购注销（v3.02） =================
 * 按真实 A 股回购规则：董事会审议通过后披露回购方案（金额区间、
 * 股数上限、价格上限、期限、用途），价格上限不高于董事会决议前
 * 30 个交易日交易均价（成交总额/成交总量）的 150%，期限自审议
 * 通过起不超过 12 个月，回购股份用于注销并减少注册资本。
 * 实施走集中竞价：每日回购量不超过当日成交量 25%，成交价不超
 * 价格上限与当日涨停价，按 100 股整数倍下单；停牌与定期报告
 * 披露前窗口期不得披露方案、不得实施。回购款真扣公司现金
 * （含佣金/过户费，现金按整元划出），现金不足整笔拒绝。
 * 注销逐笔分批办：回购股先入库存股随即注销，总股本与流通股
 * 同步真减，注册资本按面值减，超出面值的回购成本先冲资本公积
 * （发行溢价账）、不足部分由未分配利润承担（净资产倒算自动
 * 对上，不双计）。创始人股数与成本批次不动，占比被动上升。
 * 每股收益/每股净资产/股价基本面锚都读注销后的总股本这一处，
 * 不另加一笔「回购溢价」；实施进展公告对次一交易日的冲击只
 * 是市场情绪，封顶计入公告冲击，与基本面锚分开不双计。
 * 现金出口过大事门：方案披露按金额上限过股权变动大事门
 * （董事会表决/退居二线拍板/同类聚合），逐笔实施再过创始人
 * 聚合门；被拦或现金划出失败整笔零副作用、过门账回滚。 */
function _capListedBuybackAvg30C(L, beforeDay) {
  var bars = (L.bars || []).filter(function (b) { return b.d < beforeDay; })
    .slice(-CAP_LISTED_PARAMS.buybackAvgDays);
  var amtC = 0, vol = 0;
  bars.forEach(function (b) {
    vol += b.v || 0;
    amtC += (b.amtC > 0 ? b.amtC : (b.v || 0) * (b.c || 0));
  });
  return { bars: bars.length, vol: vol, amtC: amtC,
    avgC: (bars.length >= CAP_LISTED_PARAMS.buybackAvgDays && vol > 0)
      ? Math.round(amtC / vol) : 0 };
}
function _capListedBuybackMaxPriceCapC(avg30C) {
  return avg30C > 0 ? Math.floor(avg30C * CAP_LISTED_PARAMS.buybackPriceCapMult) : 0;
}
function _capListedBuybackFeesC(grossC) { // 买入只付佣金与过户费，印花税由卖方承担
  var rules = (typeof CAP_PARAMS !== 'undefined' && CAP_PARAMS.rulesA) || {};
  var commissionC = Math.max(_capListedInt(rules.commissionMinC, 500),
    Math.round(grossC * _capListedNum(rules.commissionRate, 0.00025)));
  var transferC = Math.round(grossC * _capListedNum(rules.transferRate, 0.00001));
  return { commissionC: commissionC, transferC: transferC, feeC: commissionC + transferC };
}
function _capListedBuybackCleanExecs(plan, today) {
  var execs = (Array.isArray(plan.execs) ? plan.execs : [])
    .filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); })
    .map(function (x) {
      var day = _capListedStrictInt(x.day);
      var shares = _capListedStrictInt(x.shares);
      var priceC = _capListedStrictInt(x.priceC);
      if (!(day >= plan.day && day <= plan.expireDay && !(today > 0 && day > today)
          && shares > 0 && shares <= plan.sharesCap /* 送转后已回购股数同比例增，不必再是100整数倍 */
          && priceC > 0 && priceC <= plan.priceCapC)) return null;
      var grossCalcC = priceC * shares;
      var grossStoredC = _capListedStrictInt(x.grossC);
      /* 送转后股数/价格同比例调整，成交总额以原账为准（小幅取整差内认原账） */
      var grossC = (grossStoredC > 0
        && Math.abs(grossStoredC - grossCalcC) <= Math.max(100, grossCalcC * 0.01))
        ? grossStoredC : grossCalcC;
      var feeC = Math.min(grossC, Math.max(0, _capListedStrictInt(x.feeC) || 0));
      var totalC = Math.ceil((grossC + feeC) / 100) * 100;
      return { day: day, shares: shares, priceC: priceC, grossC: grossC,
        feeC: feeC, totalC: totalC, roundingC: totalC - grossC - feeC };
    }).filter(function (x) { return !!x; })
    .sort(function (a, b) { return a.day - b.day; });
  /* 记录超上限时把最早几笔折成一笔汇总，累计股数/金额一分不丢：
   * 直接截断会让累计账变小，金额与股数上限被绕过去再买一轮。 */
  if (execs.length > CAP_LISTED_PARAMS.buybackExecCap) {
    var foldN = execs.length - CAP_LISTED_PARAMS.buybackExecCap + 1;
    var folded = execs.slice(0, foldN);
    var fShares = folded.reduce(function (s, x) { return s + x.shares; }, 0);
    var fGrossC = folded.reduce(function (s, x) { return s + x.grossC; }, 0);
    var fFeeC = folded.reduce(function (s, x) { return s + x.feeC; }, 0);
    var fTotalC = Math.ceil((fGrossC + fFeeC) / 100) * 100;
    execs = [{ day: folded[folded.length - 1].day, shares: fShares,
      priceC: fShares > 0 ? Math.round(fGrossC / fShares) : 0,
      grossC: fGrossC, feeC: fFeeC, totalC: fTotalC,
      roundingC: fTotalC - fGrossC - fFeeC }].concat(execs.slice(foldN));
  }
  plan.execs = execs;
  plan.cumShares = execs.reduce(function (s, x) { return s + x.shares; }, 0);
  plan.cumGrossC = execs.reduce(function (s, x) { return s + x.grossC; }, 0);
  plan.cumTotalC = execs.reduce(function (s, x) { return s + x.totalC; }, 0);
}
function _capListedBuybackClean(st, L, today) {
  if (!_capListedIsListed(st)) { // 未上市恒不触发、开局零变化
    delete L.buybackPlan; delete L.buybackHist;
    return;
  }
  var amtCap = 1000000000000000;
  var cleanPlan = function (raw, isHist) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var day = _capListedStrictInt(raw.day);
    var amountLowC = _capListedStrictInt(raw.amountLowC);
    var amountHighC = _capListedStrictInt(raw.amountHighC);
    var priceCapC = _capListedStrictInt(raw.priceCapC);
    var sharesCap = _capListedStrictInt(raw.sharesCap);
    var termMonths = _capListedStrictInt(raw.termMonths);
    var expireDay = _capListedStrictInt(raw.expireDay);
    if (!(day >= L.listDay && !(today > 0 && day > today)
        && amountLowC > 0 && amountLowC <= amtCap
        && amountHighC >= amountLowC && amountHighC <= amtCap
        && priceCapC > 0 && priceCapC <= 10000000
        && sharesCap > 0 && sharesCap % 100 === 0)) return null;
    if (!(termMonths >= 1 && termMonths <= CAP_LISTED_PARAMS.buybackMaxTermMonths)) {
      termMonths = (expireDay > day) ? Math.ceil((expireDay - day) / 30) : 0;
      if (!(termMonths >= 1 && termMonths <= CAP_LISTED_PARAMS.buybackMaxTermMonths))
        return null;
    }
    expireDay = day + termMonths * 30; // 期限以审议日起算，坏日期按期限修复
    /* 价格上限拿决议前30个交易日均价复核：坏数据把上限写高了钳回来 */
    var avg = _capListedBuybackAvg30C(L, day);
    var avg30C = avg.avgC > 0 ? avg.avgC
      : Math.max(0, _capListedStrictInt(raw.avg30C) || 0);
    if (!(avg30C > 0)) return null; // 均价核不出来，方案不认
    priceCapC = Math.min(priceCapC, _capListedBuybackMaxPriceCapC(avg30C));
    if (!(priceCapC > 0)) return null;
    var plan = { day: day, expireDay: expireDay, termMonths: termMonths,
      amountLowC: amountLowC, amountHighC: amountHighC,
      priceCapC: priceCapC, avg30C: avg30C, sharesCap: sharesCap,
      purpose: '注销', execs: raw.execs };
    if (isHist) {
      var endDay = _capListedStrictInt(raw.endDay);
      if (!(endDay >= day && !(today > 0 && endDay > today))) return null;
      plan.endDay = endDay;
      plan.status = ['实施完毕', '期限届满', '期限届满未达下限'].indexOf(raw.status) >= 0
        ? raw.status : '实施完毕';
      plan.cumShares = Math.max(0, _capListedStrictInt(raw.cumShares) || 0);
      plan.cumGrossC = Math.min(amtCap, Math.max(0, _capListedStrictInt(raw.cumGrossC) || 0));
      plan.cumTotalC = Math.min(amtCap, Math.max(plan.cumGrossC,
        _capListedStrictInt(raw.cumTotalC) || 0));
      plan.avgPriceC = plan.cumShares > 0
        ? Math.round(plan.cumGrossC / plan.cumShares) : 0;
      delete plan.execs;
      return plan;
    }
    _capListedBuybackCleanExecs(plan, today);
    return plan;
  };
  L.buybackPlan = cleanPlan(L.buybackPlan, false);
  L.buybackHist = (Array.isArray(L.buybackHist) ? L.buybackHist : [])
    .map(function (x) { return cleanPlan(x, true); })
    .filter(function (x) { return !!x; })
    .slice(-CAP_LISTED_PARAMS.buybackHistCap);
}
function _capListedBuybackPlanView(plan) {
  if (!plan) return null;
  var cumGrossC = plan.cumGrossC || 0, cumShares = plan.cumShares || 0;
  return { day: plan.day, dateLabel: _capListedDateLabel(plan.day),
    expireDay: plan.expireDay, expireDateLabel: _capListedDateLabel(plan.expireDay),
    termMonths: plan.termMonths, amountLowC: plan.amountLowC,
    amountHighC: plan.amountHighC, priceCapC: plan.priceCapC,
    avg30C: plan.avg30C, sharesCap: plan.sharesCap, purpose: '注销',
    cumShares: cumShares, cumGrossC: cumGrossC, cumTotalC: plan.cumTotalC || 0,
    avgPriceC: cumShares > 0 ? Math.round(cumGrossC / cumShares) : 0,
    remainAmountC: Math.max(0, plan.amountHighC - cumGrossC),
    remainShares: Math.max(0, plan.sharesCap - cumShares),
    progressPct: plan.amountHighC > 0
      ? Math.round(cumGrossC / plan.amountHighC * 10000) / 100 : 0,
    lowProgressPct: plan.amountLowC > 0
      ? Math.round(cumGrossC / plan.amountLowC * 10000) / 100 : 0,
    reachedLow: cumGrossC >= plan.amountLowC,
    execs: (plan.execs || []).slice().reverse().map(function (x) {
      return { day: x.day, dateLabel: _capListedDateLabel(x.day),
        shares: x.shares, priceC: x.priceC, grossC: x.grossC,
        feeC: x.feeC, totalC: x.totalC };
    }) };
}
function _capListedBuybackHistView(hist) {
  return (hist || []).slice().reverse().map(function (x) {
    var v = _capListedBuybackPlanView(x);
    v.endDay = x.endDay; v.endDateLabel = _capListedDateLabel(x.endDay);
    v.status = x.status; v.avgPriceC = x.avgPriceC || v.avgPriceC;
    return v;
  });
}
function _capListedBuybackTodayCapShares(L, day) {
  var bar = null;
  (L.bars || []).forEach(function (b) { if (b.d === day) bar = b; });
  if (!bar) return { bar: null, volume: 0, capShares: 0, boughtToday: 0, remainShares: 0 };
  /* 当日成交量按流通股封顶：假成交量顶不穿每日25%上限 */
  var volume = Math.min(bar.v, L.sharesFloat);
  var capShares = Math.floor(volume * CAP_LISTED_PARAMS.buybackDailyVolPct / 100 / 100) * 100;
  var boughtToday = 0;
  if (L.buybackPlan) (L.buybackPlan.execs || []).forEach(function (x) {
    if (x.day === day) boughtToday += x.shares;
  });
  return { bar: bar, volume: volume, capShares: capShares, boughtToday: boughtToday,
    remainShares: Math.max(0, capShares - boughtToday) };
}
function _capListedBuybackBlockReason(st, L, mode) {
  if (!_capListedIsListed(st)) return '公司还没挂牌上市，股份回购要等上市之后';
  var day = capDay();
  if (day < L.listDay) return '还没到挂牌交易日（' + _capListedDateLabel(L.listDay) + '），回购先等挂牌';
  if (_capListedIsHalted(L, day)) return '股票停牌中，回购方案与实施都等复牌再办';
  var sens = _capListedSensitivePeriod();
  if (sens) return '正处' + sens.label + '披露前窗口期，窗口期内不能披露回购方案、也不能实施回购';
  if (mode === 'propose') {
    if (L.buybackPlan) return '上一套回购方案已在' + _capListedDateLabel(L.buybackPlan.day)
      + '披露，期限到' + _capListedDateLabel(L.buybackPlan.expireDay)
      + '；这一套没走完，不能再发新方案';
    var avg = _capListedBuybackAvg30C(L, day);
    if (!(avg.avgC > 0)) return '挂牌后交易日还不够30个，董事会决议前30个交易日均价算不出来，价格上限没法核定，先等交易满30个交易日';
  }
  if (mode === 'execute') {
    if (!L.buybackPlan) return '还没有生效的回购方案：先经董事会审议并披露方案，才能在市场上回购';
    if (day > L.buybackPlan.expireDay) return '回购期限已在'
      + _capListedDateLabel(L.buybackPlan.expireDay) + '届满，不能再实施';
    if (!capIsTradingDay(day)) return '今天休市，回购要等下一个交易日';
  }
  return '';
}
function _capListedBuybackAfterFigures(st, L, cancelShares, costC) {
  var totalBefore = L.sharesTotal, floatBefore = L.sharesFloat;
  var totalAfter = Math.max(1, totalBefore - cancelShares);
  var founderShares = _capListedFounderShares(st);
  var fin = _capListedFin();
  var netAssetsC = _capListedNetAssetsC();
  var epsBeforeC = Math.round(fin.net12C / totalBefore * 100) / 100;
  var epsAfterC = Math.round(fin.net12C / totalAfter * 100) / 100;
  var bvpsBeforeC = netAssetsC != null
    ? Math.round(netAssetsC / totalBefore * 100) / 100 : null;
  var bvpsAfterC = netAssetsC != null
    ? Math.round((netAssetsC - costC) / totalAfter * 100) / 100 : null;
  var anchorBeforeC = _capListedAnchorC(st);
  var anchorAfterC = fin.net12C > 0
    ? Math.max(1, Math.round(fin.net12C * CAP_LISTED_PARAMS.anchorPE / totalAfter))
    : anchorBeforeC;
  return { sharesTotalBefore: totalBefore, sharesTotalAfter: totalAfter,
    floatBefore: floatBefore, floatAfter: Math.max(0, floatBefore - cancelShares),
    cancelShares: cancelShares,
    cancelPct: Math.round(cancelShares / totalBefore * 10000) / 100,
    founderShares: founderShares,
    founderPctBefore: Math.round(_capListedNum(st.equityStruct.founderPct, 0) * 100) / 100,
    founderPctAfter: Math.round(founderShares / totalAfter * 10000) / 100,
    epsBeforeC: epsBeforeC, epsAfterC: epsAfterC,
    bvpsBeforeC: bvpsBeforeC, bvpsAfterC: bvpsAfterC,
    netAssetsC: netAssetsC, anchorBeforeC: anchorBeforeC, anchorAfterC: anchorAfterC,
    net12C: fin.net12C };
}
function _capListedBuybackCalc(st, L, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return { valid: false, reason: '先填回购金额区间、价格上限与期限' };
  var day = capDay();
  var avg = _capListedBuybackAvg30C(L, day);
  var maxPriceCapC = _capListedBuybackMaxPriceCapC(avg.avgC);
  var amountHighC = _capListedInputNum(input.amountHighC);
  var amountLowC = input.amountLowC == null
    ? (isFinite(amountHighC) ? Math.ceil(amountHighC / 2) : NaN)
    : _capListedInputNum(input.amountLowC);
  var priceCapC = input.priceCapC == null ? maxPriceCapC
    : _capListedInputNum(input.priceCapC);
  var termMonths = input.termMonths == null
    ? CAP_LISTED_PARAMS.buybackMaxTermMonths : _capListedInputNum(input.termMonths);
  var sharesCap = input.sharesCap == null ? null : _capListedInputNum(input.sharesCap);
  if (!isFinite(amountHighC) || !isFinite(amountLowC)
      || Math.floor(amountHighC) !== amountHighC
      || Math.floor(amountLowC) !== amountLowC
      || !(amountLowC > 0) || !(amountHighC >= amountLowC))
    return { valid: false, reason: '回购金额区间要填正数，金额下限不能高于上限' };
  if (!isFinite(priceCapC) || Math.floor(priceCapC) !== priceCapC || !(priceCapC > 0))
    return { valid: false, reason: '回购价格上限要填正数（每股多少元）' };
  if (maxPriceCapC > 0 && priceCapC > maxPriceCapC)
    return { valid: false, reason: '价格上限不能高于董事会决议前30个交易日均价 '
      + capPriceC(avg.avgC) + ' 元的150%，即每股不超过 ' + capPriceC(maxPriceCapC) + ' 元' };
  if (!isFinite(termMonths) || Math.floor(termMonths) !== termMonths
      || termMonths < 1 || termMonths > CAP_LISTED_PARAMS.buybackMaxTermMonths)
    return { valid: false, reason: '回购期限要在 1–12 个月之间，自董事会审议通过起算' };
  if (sharesCap == null)
    sharesCap = Math.floor(amountHighC / priceCapC / 100) * 100;
  if (!isFinite(sharesCap) || Math.floor(sharesCap) !== sharesCap
      || !(sharesCap > 0) || sharesCap % 100 !== 0)
    return { valid: false, reason: '回购股数上限要填 100 股整数倍的正数' };
  var priceC = _capListedLastPriceC(st);
  var cashC = (typeof capCompanyCashYuan === 'function' ? capCompanyCashYuan() : 0) * 100;
  var blockers = [], warnings = [];
  if (amountLowC < 100 * priceCapC)
    blockers.push('金额下限连按价格上限买 100 股都不够，区间填大一点');
  if (sharesCap > L.sharesFloat)
    blockers.push('股数上限超过全部流通股 ' + L.sharesFloat.toLocaleString()
      + ' 股，市场上没有这么多能买的股份');
  if (amountHighC >= (sharesCap + 100) * priceCapC) // 不足100股的取整余数不算花不完
    blockers.push('按价格上限与股数上限最多花 ' + capMoneyC(sharesCap * priceCapC)
      + '，金额上限填得比这还高，花不完，要么调高股数上限要么调低金额上限');
  if (amountLowC > cashC)
    blockers.push('公司现金只有 ' + capMoneyC(cashC) + '，连回购金额下限 '
      + capMoneyC(amountLowC) + ' 都付不起；回购款要用公司自有资金，不能拿创始人个人钱垫');
  else if (amountHighC > cashC)
    warnings.push('金额上限超过公司现有现金 ' + capMoneyC(cashC)
      + '，实施中现金不够的那一笔会被拦下，要等经营回款补上');
  var pctSum = _capListedNum(st.equityStruct.publicPct, 0);
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    pctSum += Math.max(0, _capListedNum(st.equityStruct[kv[0]], 0));
  });
  if (pctSum > 100.01)
    blockers.push('股权登记对不上（各方持股合计超过 100%），先把股权账核清再回购');
  if (priceC > 0 && priceCapC < priceC)
    warnings.push('价格上限 ' + capPriceC(priceCapC) + ' 元低于现价 ' + capPriceC(priceC)
      + ' 元，股价不跌到上限以下就买不到');
  var estShares = priceC > 0
    ? Math.min(sharesCap, Math.floor(amountHighC / priceC / 100) * 100) : 0;
  var estAtCapShares = Math.min(sharesCap,
    Math.floor(amountHighC / priceCapC / 100) * 100);
  var estGrossC = estShares * priceC;
  var estFees = _capListedBuybackFeesC(estGrossC);
  var estTotalC = Math.ceil((estGrossC + estFees.feeC) / 100) * 100;
  var after = _capListedBuybackAfterFigures(st, L, estShares, estTotalC);
  return { valid: true, feasible: blockers.length === 0, blockers: blockers,
    warnings: warnings, amountLowC: amountLowC, amountHighC: amountHighC,
    priceCapC: priceCapC, maxPriceCapC: maxPriceCapC, avg30C: avg.avgC,
    avg30Bars: avg.bars, termMonths: termMonths,
    expireDay: day + termMonths * 30,
    expireDateLabel: _capListedDateLabel(day + termMonths * 30),
    sharesCap: sharesCap,
    sharesCapPct: Math.round(sharesCap / L.sharesTotal * 10000) / 100,
    priceC: priceC, cashC: cashC, estShares: estShares,
    estAtCapShares: estAtCapShares, estGrossC: estGrossC,
    estFeeC: estFees.feeC, estTotalC: estTotalC, after: after };
}
function _capListedBuybackNote(c) {
  var a = c.after;
  return '金额区间 ' + capMoneyC(c.amountLowC) + '–' + capMoneyC(c.amountHighC)
    + '，股数上限 ' + c.sharesCap.toLocaleString() + ' 股（占总股本 '
    + c.sharesCapPct + '%），价格上限 ' + capPriceC(c.priceCapC)
    + ' 元/股（决议前30个交易日均价 ' + capPriceC(c.avg30C) + ' 元，150% 为 '
    + capPriceC(c.maxPriceCapC) + ' 元），期限 ' + c.termMonths + ' 个月到'
    + c.expireDateLabel + '，回购股份全部注销。按现价 '
    + capPriceC(c.priceC) + ' 元与金额上限估算，预计注销约 '
    + c.estShares.toLocaleString() + ' 股（占总股本 ' + a.cancelPct
    + '%），总股本 ' + a.sharesTotalBefore.toLocaleString() + ' 股→'
    + a.sharesTotalAfter.toLocaleString() + ' 股，流通股 '
    + a.floatBefore.toLocaleString() + ' 股→' + a.floatAfter.toLocaleString()
    + ' 股；你的持股 ' + a.founderShares.toLocaleString() + ' 股不变，占比 '
    + a.founderPctBefore + '%→' + a.founderPctAfter + '%（被动上升）；每股收益 '
    + capPriceC(a.epsBeforeC) + ' 元→' + capPriceC(a.epsAfterC) + ' 元'
    + (a.net12C > 0 ? '（股本减少摊厚）' : a.net12C < 0 ? '（近12月亏损，每股亏损随股本减少扩大）' : '')
    + (a.bvpsBeforeC != null
      ? '，每股净资产 ' + capPriceC(a.bvpsBeforeC) + ' 元→' + capPriceC(a.bvpsAfterC)
        + ' 元（回购款真出公司账，买价高于每股净资产时这项反而摊薄）'
      : '，每股净资产的账暂缺')
    + '。实际注销股数以成交价为准，成交价越低注销越多';
}
function capListedBuybackInfo() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { listed: false, plan: null, hist: [],
      reason: '公司还没挂牌上市，股份回购要等上市之后',
      note: '上市之后公司才能拿自有资金在市场上回购股份并注销' };
  capListedTick(); L = capListedNormalize(st);
  var day = capDay();
  var avg = _capListedBuybackAvg30C(L, day);
  var block = _capListedBuybackBlockReason(st, L, 'propose');
  var execBlock = _capListedBuybackBlockReason(st, L, 'execute');
  var todayCap = _capListedBuybackTodayCapShares(L, day);
  var priceC = _capListedLastPriceC(st);
  var cashC = (typeof capCompanyCashYuan === 'function' ? capCompanyCashYuan() : 0) * 100;
  var suggestHighC = Math.floor(Math.min(cashC * 0.1, L.sharesFloat * priceC * 0.05)
    / 1000000) * 1000000; // 按万元取整的建议上限（现金一成与流通市值5%孰低）
  return { listed: true, code: L.code, sharesTotal: L.sharesTotal,
    sharesFloat: L.sharesFloat, priceC: priceC, cashC: cashC,
    founderShares: _capListedFounderShares(st),
    founderPct: Math.round(_capListedNum(st.equityStruct.founderPct, 0) * 100) / 100,
    avg30C: avg.avgC, avg30Bars: avg.bars,
    maxPriceCapC: _capListedBuybackMaxPriceCapC(avg.avgC),
    plan: _capListedBuybackPlanView(L.buybackPlan),
    hist: _capListedBuybackHistView(L.buybackHist),
    canPropose: !block, blockReason: block,
    canExecute: !execBlock, execBlockReason: execBlock,
    todayVolume: todayCap.volume || 0,
    todayCapShares: todayCap.capShares,
    todayBoughtShares: todayCap.boughtToday,
    todayRemainShares: todayCap.remainShares,
    suggest: { amountLowC: Math.ceil(suggestHighC / 2),
      amountHighC: suggestHighC,
      priceCapC: _capListedBuybackMaxPriceCapC(avg.avgC), termMonths: 12 },
    note: '回购要用公司自有资金，买回来的股份注销、总股本真减；'
      + '价格上限不高于董事会决议前30个交易日均价的150%，期限不超过12个月，'
      + '集中竞价每日回购不超过当日成交量25%，停牌与定期报告披露前窗口期不披露、不实施。'
      + '你的股数与成本不动，占比随股本减少被动上升' };
}
function capListedBuybackPreview(input) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，股份回购要等上市之后' };
  capListedTick(); L = capListedNormalize(st);
  var c = _capListedBuybackCalc(st, L, input);
  if (!c.valid) return { ok: false, reason: c.reason };
  c.ok = true;
  c.blockReason = _capListedBuybackBlockReason(st, L, 'propose');
  /* 大事门只探不记账：预览就把办不了的原因说清 */
  c.gateReason = '';
  if (typeof _capMajorGate === 'function') {
    var gate = _capMajorGate('equity', Math.ceil(c.amountHighC / 100), { probe: true });
    if (gate) c.gateReason = gate.reason;
  }
  c.note = _capListedBuybackNote(c)
    + (c.warnings.length ? '；注意：' + c.warnings.join('；') : '')
    + (c.blockers.length ? '；办不了：' + c.blockers.join('；') : '')
    + (c.blockReason ? '；眼下也不能披露：' + c.blockReason : '')
    + (c.gateReason ? '；大事那边还没过：' + c.gateReason : '');
  return c;
}
function capListedBuybackPropose(input, opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这套方案先不披露' };
  opts = opts || {};
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，股份回购要等上市之后' };
  capListedTick(); L = capListedNormalize(st);
  var block = _capListedBuybackBlockReason(st, L, 'propose');
  if (block) return { ok: false, reason: block };
  var c = _capListedBuybackCalc(st, L, input);
  if (!c.valid) return { ok: false, reason: c.reason };
  if (!c.feasible) return { ok: false, reason: c.blockers.join('；') };
  var gateYuan = Math.ceil(c.amountHighC / 100);
  if (typeof _capMajorGate === 'function') {
    var gate = _capMajorGate('equity', gateYuan, opts);
    if (gate) return gate; // 被拦零副作用：方案不落、公告不发
  }
  var day = capDay();
  L.buybackPlan = { day: day, expireDay: c.expireDay, termMonths: c.termMonths,
    amountLowC: c.amountLowC, amountHighC: c.amountHighC,
    priceCapC: c.priceCapC, avg30C: c.avg30C, sharesCap: c.sharesCap,
    purpose: '注销', execs: [], cumShares: 0, cumGrossC: 0, cumTotalC: 0 };
  if (typeof _capConsumeMajor === 'function') _capConsumeMajor('equity', gateYuan);
  capListedDisclose('回购', '行无疆回购公司股份方案公告',
    '董事会审议通过回购公司股份方案：回购金额 ' + capMoneyC(c.amountLowC)
    + '–' + capMoneyC(c.amountHighC) + '，回购股数上限 '
    + c.sharesCap.toLocaleString() + ' 股（占总股本 ' + c.sharesCapPct
    + '%），回购价格上限 ' + capPriceC(c.priceCapC)
    + ' 元/股（不高于董事会决议前30个交易日交易均价 ' + capPriceC(c.avg30C)
    + ' 元的150%），回购期限自董事会审议通过起 ' + c.termMonths + ' 个月，至'
    + c.expireDateLabel + '。回购方式为集中竞价交易，每日回购量不超过当日成交量25%，'
    + '资金来源为公司自有资金，回购股份将依法注销并减少注册资本。'
    + '停牌与定期报告披露前窗口期不实施回购。按现价与金额上限估算预计注销约 '
    + c.estShares.toLocaleString() + ' 股，每股收益由 '
    + capPriceC(c.after.epsBeforeC) + ' 元变为 ' + capPriceC(c.after.epsAfterC)
    + ' 元，创始人持股股数不变、占比由 ' + c.after.founderPctBefore + '% 被动升至约 '
    + c.after.founderPctAfter + '%。');
  capEmit('buyback-plan');
  return { ok: true, plan: _capListedBuybackPlanView(L.buybackPlan), preview: c,
    reason: '回购方案已披露：' + _capListedBuybackNote(c)
      + '。方案一披露，市场先按注销摊厚每股收益定价；实施时逐笔在市场上买、逐笔注销' };
}
function _capListedBuybackExecCalc(st, L, shares) {
  var plan = L.buybackPlan, day = capDay();
  var todayCap = _capListedBuybackTodayCapShares(L, day);
  var bar = todayCap.bar;
  var blockers = [];
  if (!bar) blockers.push('今天还没有成交行情，回购等行情出来再办');
  var avgPriceC = bar && bar.v > 0 ? Math.round(bar.amtC / bar.v) : 0;
  var priceC = bar ? Math.min(avgPriceC || bar.c, plan.priceCapC, bar.limitUpC) : 0;
  if (bar && plan.priceCapC < bar.l)
    blockers.push('今日股价最低 ' + capPriceC(bar.l) + ' 元，全天都在价格上限 '
      + capPriceC(plan.priceCapC) + ' 元之上，一股也买不到，等股价跌到上限以下');
  if (shares > todayCap.remainShares)
    blockers.push('集中竞价每日回购不超过当日成交量25%：今日成交量 '
      + todayCap.volume.toLocaleString() + ' 股，今日最多回购 '
      + todayCap.capShares.toLocaleString() + ' 股，已回购 '
      + todayCap.boughtToday.toLocaleString() + ' 股，还能买 '
      + todayCap.remainShares.toLocaleString() + ' 股');
  var remainShares = plan.sharesCap - (plan.cumShares || 0);
  if (shares > remainShares)
    blockers.push('方案股数上限还剩 ' + Math.max(0, remainShares).toLocaleString()
      + ' 股，这次最多买这么多');
  if (shares > L.sharesFloat - 100)
    blockers.push('流通股只剩 ' + L.sharesFloat.toLocaleString()
      + ' 股，不能把流通股买空，至少留 100 股在市场上交易');
  var grossC = priceC * shares;
  var remainAmountC = plan.amountHighC - (plan.cumGrossC || 0);
  if (grossC > remainAmountC)
    blockers.push('方案金额上限还剩 ' + capMoneyC(Math.max(0, remainAmountC))
      + '（不含交易费用），这次成交额 ' + capMoneyC(grossC) + ' 超了');
  var fees = _capListedBuybackFeesC(grossC);
  var totalC = Math.ceil((grossC + fees.feeC) / 100) * 100;
  var cashC = (typeof capCompanyCashYuan === 'function' ? capCompanyCashYuan() : 0) * 100;
  if (totalC > cashC)
    blockers.push('公司现金只有 ' + capMoneyC(cashC) + '，这次回购含费用要 '
      + capMoneyC(totalC) + '，付不起；少买一点或等经营回款');
  var after = _capListedBuybackAfterFigures(st, L, shares, totalC);
  return { valid: true, feasible: blockers.length === 0, blockers: blockers,
    shares: shares, priceC: priceC, avgPriceC: avgPriceC,
    limitUpC: bar ? bar.limitUpC : 0, dayLowC: bar ? bar.l : 0,
    todayVolume: todayCap.volume || 0, todayCapShares: todayCap.capShares,
    todayBoughtShares: todayCap.boughtToday,
    todayRemainShares: todayCap.remainShares,
    grossC: grossC, commissionC: fees.commissionC, transferC: fees.transferC,
    feeC: fees.feeC, totalC: totalC, spendYuan: totalC / 100, cashC: cashC,
    remainAmountC: remainAmountC, remainShares: remainShares, after: after };
}
function capListedBuybackExecPreview(shares) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，股份回购要等上市之后' };
  capListedTick(); L = capListedNormalize(st);
  shares = Math.floor(_capListedInputNum(shares));
  if (!(shares > 0) || shares % 100 !== 0)
    return { ok: false, reason: '先填这次打算回购多少股，按 100 股整数倍下单' };
  var block = _capListedBuybackBlockReason(st, L, 'execute');
  if (block) return { ok: false, reason: block };
  var c = _capListedBuybackExecCalc(st, L, shares);
  c.ok = true;
  c.gateReason = '';
  if (typeof _capFounderGate === 'function') {
    var gate = _capFounderGate('equity', c.spendYuan, { probe: true });
    if (gate) c.gateReason = gate.reason;
  }
  var a = c.after;
  c.note = '预计按今日成交均价 ' + capPriceC(c.priceC) + ' 元/股回购 '
    + shares.toLocaleString() + ' 股（不超价格上限 '
    + capPriceC(L.buybackPlan.priceCapC) + ' 元与今日涨停价 '
    + capPriceC(c.limitUpC) + ' 元），成交额 ' + capMoneyC(c.grossC)
    + '，佣金 ' + capMoneyC(c.commissionC) + '、过户费 '
    + capMoneyC(c.transferC) + '，公司现金共划出 ' + capMoneyC(c.totalC)
    + '；今日成交量 ' + c.todayVolume.toLocaleString() + ' 股，25% 上限 '
    + c.todayCapShares.toLocaleString() + ' 股，今日已回购 '
    + c.todayBoughtShares.toLocaleString() + ' 股。注销后总股本 '
    + a.sharesTotalBefore.toLocaleString() + ' 股→'
    + a.sharesTotalAfter.toLocaleString() + ' 股，你的占比 '
    + a.founderPctBefore + '%→' + a.founderPctAfter + '%，每股收益 '
    + capPriceC(a.epsBeforeC) + ' 元→' + capPriceC(a.epsAfterC) + ' 元'
    + (c.blockers.length ? '；办不了：' + c.blockers.join('；') : '')
    + (c.gateReason ? '；大事那边还没过：' + c.gateReason : '');
  return c;
}
function _capListedBuybackFinalize(st, L, status, endDay, shock) {
  var plan = L.buybackPlan;
  if (!plan) return null;
  var rec = { day: plan.day, expireDay: plan.expireDay,
    termMonths: plan.termMonths, amountLowC: plan.amountLowC,
    amountHighC: plan.amountHighC, priceCapC: plan.priceCapC,
    avg30C: plan.avg30C, sharesCap: plan.sharesCap, purpose: '注销',
    endDay: endDay, status: status, cumShares: plan.cumShares || 0,
    cumGrossC: plan.cumGrossC || 0, cumTotalC: plan.cumTotalC || 0,
    avgPriceC: plan.cumShares > 0
      ? Math.round(plan.cumGrossC / plan.cumShares) : 0 };
  if (!Array.isArray(L.buybackHist)) L.buybackHist = [];
  L.buybackHist.push(rec);
  if (L.buybackHist.length > CAP_LISTED_PARAMS.buybackHistCap)
    L.buybackHist.splice(0, L.buybackHist.length - CAP_LISTED_PARAMS.buybackHistCap);
  L.buybackPlan = null;
  var founderPct = Math.round(_capListedNum(st.equityStruct.founderPct, 0) * 100) / 100;
  capListedDisclose('回购',
    status === '实施完毕' ? '行无疆回购股份实施完毕暨股份注销公告'
      : '行无疆回购股份期限届满暨股份注销公告',
    '回购方案' + (status === '实施完毕' ? '实施完毕' : '期限届满')
    + '：累计回购 ' + rec.cumShares.toLocaleString() + ' 股，成交额 '
    + capMoneyC(rec.cumGrossC) + '（不含交易费用），含费用共划出公司现金 '
    + capMoneyC(rec.cumTotalC) + '，回购均价 ' + capPriceC(rec.avgPriceC)
    + ' 元/股；回购股份已全部注销，总股本现为 '
    + L.sharesTotal.toLocaleString() + ' 股，流通股 '
    + L.sharesFloat.toLocaleString() + ' 股，注册资本相应减少。'
    + (rec.cumGrossC >= rec.amountLowC
      ? '累计回购金额达到方案下限 ' + capMoneyC(rec.amountLowC) + '。'
      : '累计回购金额未达到方案下限 ' + capMoneyC(rec.amountLowC)
        + '，差 ' + capMoneyC(rec.amountLowC - rec.cumGrossC) + '。')
    + '创始人持股股数不变，占比现为 ' + founderPct + '%。',
    { shock: shock, day: Math.min(endDay, capDay()) });
  capEmit('buyback-finish');
  return rec;
}
function _capListedBuybackExpire(st, L) {
  var plan = L.buybackPlan;
  if (!plan) return null;
  var reached = (plan.cumGrossC || 0) >= plan.amountLowC;
  return _capListedBuybackFinalize(st, L,
    reached ? '期限届满' : '期限届满未达下限', plan.expireDay,
    reached ? 0.005 : -0.02);
}
function capListedBuybackFinish(opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，回购先不结案' };
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，没有回购方案可结案' };
  capListedTick(); L = capListedNormalize(st);
  if (!L.buybackPlan) return { ok: false, reason: '眼下没有实施中的回购方案' };
  /* 结案是披露不是实施：休市可公告，停牌/窗口期仍不披露 */
  if (_capListedIsHalted(L, capDay()))
    return { ok: false, reason: '股票停牌中，回购结案公告等复牌再发' };
  var sens = _capListedSensitivePeriod();
  if (sens) return { ok: false, reason: '正处' + sens.label
    + '披露前窗口期，回购结案公告等定期报告披露后再发' };
  var plan = L.buybackPlan;
  if ((plan.cumGrossC || 0) < plan.amountLowC)
    return { ok: false, reason: '累计回购 ' + capMoneyC(plan.cumGrossC || 0)
      + ' 还没到方案下限 ' + capMoneyC(plan.amountLowC) + '，差 '
      + capMoneyC(plan.amountLowC - (plan.cumGrossC || 0))
      + '；方案披露了不能随意提前终止，继续实施或到期结案公告' };
  var rec = _capListedBuybackFinalize(st, L, '实施完毕', capDay(), 0.01);
  return { ok: true, hist: _capListedBuybackHistView([rec])[0],
    reason: '回购实施完毕并结案：累计注销 ' + rec.cumShares.toLocaleString()
      + ' 股，成交额 ' + capMoneyC(rec.cumGrossC) + '，总股本现为 '
      + L.sharesTotal.toLocaleString() + ' 股' };
}
function capListedBuybackExecute(shares, opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这笔回购先不办' };
  opts = opts || {};
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，股份不能在市场上回购' };
  capListedTick(); L = capListedNormalize(st);
  var block = _capListedBuybackBlockReason(st, L, 'execute');
  if (block) return { ok: false, reason: block };
  shares = Math.floor(_capListedInputNum(shares));
  if (!(shares > 0)) return { ok: false, reason: '先填这次打算回购多少股' };
  if (shares % 100 !== 0)
    return { ok: false, reason: '集中竞价回购按 100 股整数倍下单' };
  var c = _capListedBuybackExecCalc(st, L, shares);
  if (!c.feasible) return { ok: false, reason: c.blockers.join('；') };
  /* 公众股够不够卖：回购只能买流通在外的公众股份 */
  var eq = st.equityStruct, totalBefore = L.sharesTotal, floatBefore = L.sharesFloat;
  var holderShares = {}, othersShares = 0;
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    holderShares[kv[0]] = Math.round(totalBefore
      * _capClamp(_capListedNum(eq[kv[0]], 0), 0, 100) / 100);
    othersShares += holderShares[kv[0]];
  });
  var publicSharesBefore = totalBefore - othersShares;
  if (shares > publicSharesBefore)
    return { ok: false, reason: '公众股东手里只有约 '
      + Math.max(0, publicSharesBefore).toLocaleString()
      + ' 股能卖，这次买不了这么多' };
  /* 大事聚合门：逐笔现金出口与分红/注资同一道创始人聚合核对 */
  if (typeof _capFounderGate === 'function') {
    var gate = _capFounderGate('equity', c.spendYuan, opts);
    if (gate) return gate;
  }
  var spent = false;
  try {
    spent = (typeof _capCompanySpendYuan === 'function')
      ? _capCompanySpendYuan(c.spendYuan, '股份回购注销')
      : !!(GAME.mut.money.spend(c.spendYuan, '股份回购注销'));
  } catch (e) { spent = false; }
  if (!spent) {
    if (typeof governanceMajorGateRollback === 'function')
      governanceMajorGateRollback(opts);
    return { ok: false, reason: '公司现金划出失败，这笔回购整笔停下，股本与方案一分不动' };
  }
  if (typeof governanceMajorGateCommit === 'function')
    governanceMajorGateCommit(opts);
  var day = capDay(), plan = L.buybackPlan, a = c.after;
  var totalAfter = totalBefore - shares, floatAfter = floatBefore - shares;
  /* 注销落账：总股本/流通股真减，注册资本按面值减，超出面值的
   * 成本冲资本公积、不足由未分配利润承担；各股东股数不变，
   * 占比按新股本重算（公众股扣掉卖出的这部分），成本批次不动 */
  L.sharesTotal = totalAfter;
  L.sharesFloat = floatAfter;
  L.newShares = Math.max(0, Math.min(totalAfter, L.newShares - shares));
  L.sharesOld = totalAfter - L.newShares;
  eq.regCapitalC = Math.max(0, _capListedInt(eq.regCapitalC, 0)
    - shares * CAP_LISTED_PARAMS.faceValueC);
  var excessC = c.totalC - shares * CAP_LISTED_PARAMS.faceValueC;
  var reserveBeforeC = L.capitalReserveC || 0;
  L.capitalReserveC = Math.max(0, reserveBeforeC - excessC);
  var pctSumAfter = 0;
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    eq[kv[0]] = Math.round(holderShares[kv[0]] / totalAfter * 10000000000) / 100000000;
    pctSumAfter += eq[kv[0]];
  });
  eq.publicPct = Math.round((100 - pctSumAfter) * 100000000) / 100000000;
  if (floatBefore > 0) (L.institutions || []).forEach(function (inst) {
    inst.shares0 = Math.round(inst.shares0 * floatAfter / floatBefore);
  });
  plan.execs.push({ day: day, shares: shares, priceC: c.priceC,
    grossC: c.grossC, feeC: c.feeC, totalC: c.totalC,
    roundingC: c.totalC - c.grossC - c.feeC });
  plan.cumShares = (plan.cumShares || 0) + shares;
  plan.cumGrossC = (plan.cumGrossC || 0) + c.grossC;
  plan.cumTotalC = (plan.cumTotalC || 0) + c.totalC;
  var cumShares = plan.cumShares, cumGrossC = plan.cumGrossC;
  var planView = _capListedBuybackPlanView(plan);
  if (!Array.isArray(eq.history)) eq.history = [];
  eq.history.push({ day: day, kind: '股份回购注销',
    note: '集中竞价回购 ' + shares.toLocaleString() + ' 股×' + capPriceC(c.priceC)
      + ' 元并注销，总股本 ' + totalBefore.toLocaleString() + ' 股→'
      + totalAfter.toLocaleString() + ' 股，创始人股数不变、占比 '
      + a.founderPctBefore + '%→' + a.founderPctAfter + '%' });
  if (eq.history.length > 200) eq.history.splice(0, eq.history.length - 200);
  try { _capLedger(st, 'company', '股份回购注销', -c.totalC,
    '集中竞价回购 ' + shares.toLocaleString() + ' 股×' + capPriceC(c.priceC)
    + ' 元，成交额 ' + capMoneyC(c.grossC) + '，佣金 ' + capMoneyC(c.commissionC)
    + '、过户费 ' + capMoneyC(c.transferC) + '，回购股份注销、总股本减至 '
    + totalAfter.toLocaleString() + ' 股', L.code); } catch (e) {}
  var shock = _capClamp(0.01 + (c.todayVolume > 0 ? shares / c.todayVolume : 0) * 0.04,
    0.01, 0.02);
  capListedDisclose('回购', '行无疆回购股份进展暨股份注销公告',
    '公司以集中竞价方式回购 ' + shares.toLocaleString() + ' 股，成交均价 '
    + capPriceC(c.priceC) + ' 元/股（不超价格上限 ' + capPriceC(plan.priceCapC)
    + ' 元与今日涨停价 ' + capPriceC(c.limitUpC) + ' 元），成交额 '
    + capMoneyC(c.grossC) + '，含佣金与过户费共划出公司现金 '
    + capMoneyC(c.totalC) + '。今日回购量占当日成交量 '
    + (c.todayVolume > 0 ? Math.round(shares / c.todayVolume * 10000) / 100 : 0)
    + '%，未超过25%。回购股份已注销：总股本由 ' + totalBefore.toLocaleString()
    + ' 股减至 ' + totalAfter.toLocaleString() + ' 股，流通股减至 '
    + floatAfter.toLocaleString() + ' 股，注册资本相应减少。累计回购注销 '
    + cumShares.toLocaleString() + ' 股、' + capMoneyC(cumGrossC)
    + '，占方案金额上限 ' + planView.progressPct + '%。每股收益由 '
    + capPriceC(a.epsBeforeC) + ' 元变为 ' + capPriceC(a.epsAfterC) + ' 元'
    + (a.bvpsBeforeC != null ? '，每股净资产由 ' + capPriceC(a.bvpsBeforeC)
      + ' 元变为 ' + capPriceC(a.bvpsAfterC) + ' 元' : '')
    + '；创始人持股股数不变，占比由 ' + a.founderPctBefore + '% 被动升至 '
    + a.founderPctAfter + '%。',
    { shock: shock });
  var planDone = cumGrossC >= plan.amountHighC || cumShares >= plan.sharesCap;
  var finished = null;
  if (planDone) finished = _capListedBuybackFinalize(st, L, '实施完毕', day, 0);
  capEmit('buyback-execute');
  var controlNote = a.founderPctBefore < 50 && a.founderPctAfter >= 50
    ? '；占比回到 50% 以上，绝对控股地位恢复'
    : a.founderPctBefore < 30 && a.founderPctAfter >= 30
      ? '；占比回到 30% 以上，控制权明显稳固' : '';
  return { ok: true, shares: shares, priceC: c.priceC, grossC: c.grossC,
    commissionC: c.commissionC, transferC: c.transferC, feeC: c.feeC,
    totalC: c.totalC, cashYuan: (typeof capCompanyCashYuan === 'function')
      ? capCompanyCashYuan() : null,
    sharesTotalBefore: totalBefore, sharesTotalAfter: totalAfter,
    floatBefore: floatBefore, floatAfter: floatAfter,
    founderShares: a.founderShares,
    founderPctBefore: a.founderPctBefore, founderPctAfter: a.founderPctAfter,
    epsBeforeC: a.epsBeforeC, epsAfterC: a.epsAfterC,
    bvpsBeforeC: a.bvpsBeforeC, bvpsAfterC: a.bvpsAfterC,
    anchorBeforeC: a.anchorBeforeC, anchorAfterC: _capListedAnchorC(st),
    capitalReserveBeforeC: reserveBeforeC,
    capitalReserveAfterC: L.capitalReserveC,
    cumShares: cumShares, cumGrossC: cumGrossC,
    progressPct: planView.progressPct, planDone: planDone,
    plan: planDone ? null : _capListedBuybackPlanView(L.buybackPlan),
    reason: '回购并注销了 ' + shares.toLocaleString() + ' 股×'
      + capPriceC(c.priceC) + ' 元，公司现金划出 ' + capMoneyC(c.totalC)
      + '（含佣金 ' + capMoneyC(c.commissionC) + '、过户费 '
      + capMoneyC(c.transferC) + '）；总股本减至 ' + totalAfter.toLocaleString()
      + ' 股，流通股减至 ' + floatAfter.toLocaleString() + ' 股，你的股数不变、占比 '
      + a.founderPctBefore + '%→' + a.founderPctAfter + '%' + controlNote
      + '，每股收益 ' + capPriceC(a.epsBeforeC) + ' 元→'
      + capPriceC(a.epsAfterC) + ' 元'
      + (a.bvpsBeforeC != null ? '，每股净资产 ' + capPriceC(a.bvpsBeforeC)
        + ' 元→' + capPriceC(a.bvpsAfterC) + ' 元' : '')
      + '。累计已注销 ' + cumShares.toLocaleString() + ' 股、'
      + capMoneyC(cumGrossC) + '（方案上限的 ' + planView.progressPct + '%）'
      + (planDone ? '，方案实施完毕并已公告结案' : '')
      + '。进展公告一出，股价先有支撑' };
}

/* ================= 定向增发（再融资）（v3.03） =================
 * 按真实 A 股向特定对象发行规则：董事会审议通过后披露预案，
 * 发行价不低于定价基准日（董事会决议公告日）前 20 个交易日
 * 交易均价（成交总额/成交总量）的 80%，发行股数不超过发行前
 * 总股本的 30%，募资用途须真实明确（扩店/中央厨房/偿债/补充
 * 流动资金）；预案尚需股东大会审议（创始人认购属关联交易，
 * 关联股东回避表决），审议通过后约 10 个交易日可发行缴款，
 * 批文有效期约 12 个月，逾期未发行终止并公告。停牌与定期
 * 报告披露前窗口期不披露预案、不实施发行；在途方案未走完
 * 不能再发新方案。
 * 认购方为机构/战略投资者，创始人可认购一部分：认购款只从
 * 个人账户出、与集团账严格隔离，个人钱不够整笔拒绝。限售期
 * 机构/战略投资者 6 个月、创始人 18 个月，限售批次逐批登记、
 * 到期解禁进流通并公告；限售期内新增股份不进流通股。
 * 发行落账：募资总额扣承销保荐费（约 2%）的净额真进公司
 * 现金（整元），总股本真增、流通股不动，注册资本按面值增，
 * 净额超面值部分进资本公积；各股东股数不变（创始人认购的
 * 另加），占比按新股本重算、摊薄明说，跨 50%/30% 警示。
 * 创始人认购股份按发行价进持股成本批次。募资进现金后扩店、
 * 偿债都读同一本现金账（预览明说现金与已知负债对照）。
 * 每股收益/每股净资产/股价基本面锚都读发行后总股本这一处
 * 同源重算，不另加一笔「定增溢价」；预案/发行/解禁三段公告
 * 的情绪冲击封顶计入公告冲击，与基本面锚分开不双计。
 * 现金出口过大事门：预案披露按募资总额过股权变动大事门
 * （董事会表决/退居二线拍板/同类聚合），发行缴款再过创始人
 * 聚合门；被拦、个人钱不够或公司入账失败整笔零副作用、
 * 过门账回滚。送转除权时在途方案同比例调整（见送转一节）。 */
var CAP_LISTED_PLACEMENT_PURPOSES = ['扩店', '中央厨房', '偿债', '补充流动资金'];
var CAP_LISTED_PLACEMENT_SUBSCRIBERS = ['机构投资者', '战略投资者'];
function _capListedPlacementAvg20C(L, beforeDay) {
  var bars = (L.bars || []).filter(function (b) { return b.d < beforeDay; })
    .slice(-CAP_LISTED_PARAMS.placementAvgDays);
  var amtC = 0, vol = 0;
  bars.forEach(function (b) {
    vol += b.v || 0;
    amtC += (b.amtC > 0 ? b.amtC : (b.v || 0) * (b.c || 0));
  });
  return { bars: bars.length, vol: vol, amtC: amtC,
    avgC: (bars.length >= CAP_LISTED_PARAMS.placementAvgDays && vol > 0)
      ? Math.round(amtC / vol) : 0 };
}
function _capListedPlacementFloorC(avg20C) {
  return avg20C > 0
    ? Math.ceil(avg20C * CAP_LISTED_PARAMS.placementFloorPct / 100) : 0;
}
function _capListedPlacementMaxPriceC(avg20C) {
  return avg20C > 0
    ? Math.ceil(avg20C * CAP_LISTED_PARAMS.placementMaxPricePct / 100) : 0;
}
function _capListedPlacementClean(st, L, today) {
  if (!_capListedIsListed(st)) { // 未上市恒不触发、开局零变化
    delete L.placementPlan; delete L.placementHist; delete L.placementLocks;
    return;
  }
  var amtCap = 1000000000000000;
  var cleanCommon = function (raw, isHist) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var day = _capListedStrictInt(raw.day);
    var shares = _capListedStrictInt(raw.shares);
    var priceC = _capListedStrictInt(raw.priceC);
    var avg20C = _capListedStrictInt(raw.avg20C);
    var founderShares = _capListedStrictInt(raw.founderShares);
    if (!(day >= L.listDay && !(today > 0 && day > today)
        && shares > 0 && shares <= 100000000000
        && priceC > CAP_LISTED_PARAMS.faceValueC && priceC <= 10000000
        && avg20C > 0 && founderShares >= 0 && founderShares <= shares))
      return null;
    /* 在途方案的定价基准按预案日前20个交易日K线复核，不认账上
     * 写高的均价（送转后K线与方案同比例复权，复核仍对得上）；
     * 历史方案年代久远、K线可能已滚出保留期，认原账。 */
    if (!isHist) {
      var reAvg = _capListedPlacementAvg20C(L, day);
      if (reAvg.avgC > 0) avg20C = reAvg.avgC;
    }
    var floorPriceC = _capListedPlacementFloorC(avg20C);
    /* 发行价拿定价基准日前20日均价复核：坏数据把发行价写低了不认
     * （送转除权取整差 1 分内认原账）；在途方案发行价写得远高于
     * 均价也不认，机构不会以天价认购。 */
    if (priceC < floorPriceC - 1) return null;
    if (!isHist && priceC > _capListedPlacementMaxPriceC(avg20C) + 1) return null;
    var grossC = shares * priceC;
    if (!(grossC > 0 && grossC <= amtCap)) return null;
    var feeC = Math.round(grossC * CAP_LISTED_PARAMS.placementFeePct / 100);
    return { day: day, shares: shares, priceC: priceC, avg20C: avg20C,
      floorPriceC: floorPriceC, founderShares: founderShares,
      purpose: CAP_LISTED_PLACEMENT_PURPOSES.indexOf(raw.purpose) >= 0
        ? raw.purpose : '补充流动资金',
      subscriberType: CAP_LISTED_PLACEMENT_SUBSCRIBERS.indexOf(raw.subscriberType) >= 0
        ? raw.subscriberType : '机构投资者',
      grossC: grossC, feeC: feeC, netC: grossC - feeC };
  };
  var plan = cleanCommon(L.placementPlan, false);
  if (plan) {
    var rawPlan = L.placementPlan;
    /* 可发行日与批文到期日按预案日重算：坏数据把批文写到天边、
     * 把股东大会审议期抹掉，都不认。 */
    plan.issueFromDay = (typeof capAddTradingDays === 'function')
      ? capAddTradingDays(plan.day, CAP_LISTED_PARAMS.placementLeadTradingDays)
      : plan.day + 14;
    plan.expireDay = plan.day + CAP_LISTED_PARAMS.placementValidDays;
    plan.sharesBefore = Math.max(0, _capListedStrictInt(rawPlan.sharesBefore) || 0);
  }
  L.placementPlan = plan;
  L.placementHist = (Array.isArray(L.placementHist) ? L.placementHist : [])
    .map(function (raw) {
      var h = cleanCommon(raw, true);
      if (!h) return null;
      var issueDay = _capListedStrictInt(raw.issueDay);
      if (raw.status === '期限届满未实施' || raw.status === '终止实施') {
        h.status = raw.status;
        h.endDay = _capListedStrictInt(raw.endDay);
        if (!(h.endDay >= h.day && !(today > 0 && h.endDay > today))) return null;
        h.issueDay = 0; h.netYuan = 0; h.reserveAddC = 0;
        h.sharesBefore = Math.max(0, _capListedStrictInt(raw.sharesBefore) || 0);
        h.sharesAfter = h.sharesBefore;
        return h;
      }
      if (!(issueDay >= h.day && !(today > 0 && issueDay > today))) return null;
      h.status = '发行完成';
      h.issueDay = issueDay; h.endDay = issueDay;
      h.netYuan = Math.round(h.netC / 100);
      h.reserveAddC = Math.max(0,
        h.netYuan * 100 - h.shares * CAP_LISTED_PARAMS.faceValueC);
      h.sharesBefore = Math.max(0, _capListedStrictInt(raw.sharesBefore) || 0);
      h.sharesAfter = h.sharesBefore > 0 ? h.sharesBefore + h.shares : 0;
      return h;
    }).filter(function (x) { return !!x; })
    .slice(-CAP_LISTED_PARAMS.placementHistCap);
  L.placementLocks = (Array.isArray(L.placementLocks) ? L.placementLocks : [])
    .map(function (raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
      var day = _capListedStrictInt(raw.day);
      var shares = _capListedStrictInt(raw.shares);
      var unlockDay = _capListedStrictInt(raw.unlockDay);
      var holder = ['机构投资者', '战略投资者', '创始人'].indexOf(raw.holder) >= 0
        ? raw.holder : null;
      if (!(holder && day >= L.listDay && !(today > 0 && day > today)
          && shares > 0 && shares <= L.sharesTotal
          && unlockDay > day)) return null;
      return { day: day, holder: holder, shares: shares,
        priceC: Math.max(0, _capListedStrictInt(raw.priceC) || 0),
        unlockDay: unlockDay, released: raw.released === true };
    }).filter(function (x) { return !!x; })
    .slice(-CAP_LISTED_PARAMS.placementLockCap);
  /* 未解禁限售股是非流通股的一部分，总量不能超过非流通股：
   * 坏批次把解禁时进流通的股数写天量，清洗时按先后顺序封顶。 */
  var lockRoom = Math.max(0, L.sharesTotal - L.sharesFloat);
  L.placementLocks = L.placementLocks.filter(function (x) {
    if (x.released) return true;
    if (lockRoom <= 0) return false;
    if (x.shares > lockRoom) x.shares = lockRoom;
    lockRoom -= x.shares;
    return x.shares > 0;
  });
}
function _capListedPlacementPlanView(plan) {
  if (!plan) return null;
  var day = capDay();
  return { day: plan.day, dateLabel: _capListedDateLabel(plan.day),
    issueFromDay: plan.issueFromDay,
    issueFromDateLabel: _capListedDateLabel(plan.issueFromDay),
    expireDay: plan.expireDay, expireDateLabel: _capListedDateLabel(plan.expireDay),
    shares: plan.shares, priceC: plan.priceC, avg20C: plan.avg20C,
    floorPriceC: plan.floorPriceC, founderShares: plan.founderShares,
    instShares: plan.shares - plan.founderShares,
    purpose: plan.purpose, subscriberType: plan.subscriberType,
    grossC: plan.grossC, feeC: plan.feeC, netC: plan.netC,
    sharesBefore: plan.sharesBefore || 0,
    stage: day < plan.issueFromDay ? '股东大会审议中'
      : day <= plan.expireDay ? '可发行缴款' : '批文已到期' };
}
function _capListedPlacementHistView(hist) {
  return (hist || []).slice().reverse().map(function (x) {
    var v = _capListedPlacementPlanView(x);
    v.status = x.status; v.issueDay = x.issueDay || 0;
    v.endDay = x.endDay || x.issueDay || 0;
    v.endDateLabel = _capListedDateLabel(v.endDay);
    v.netYuan = x.netYuan || 0; v.reserveAddC = x.reserveAddC || 0;
    v.sharesAfter = x.sharesAfter || 0;
    delete v.stage; delete v.issueFromDay; delete v.issueFromDateLabel;
    delete v.expireDay; delete v.expireDateLabel;
    return v;
  });
}
function _capListedPlacementLocksView(L) {
  return (L.placementLocks || []).map(function (x) {
    return { day: x.day, dateLabel: _capListedDateLabel(x.day),
      holder: x.holder, shares: x.shares, priceC: x.priceC,
      unlockDay: x.unlockDay, unlockDateLabel: _capListedDateLabel(x.unlockDay),
      released: !!x.released };
  }).sort(function (a, b) { return a.unlockDay - b.unlockDay; });
}
function _capListedPlacementBlockReason(st, L, mode) {
  if (!_capListedIsListed(st)) return '公司还没挂牌上市，定向增发要等上市之后';
  var day = capDay();
  if (day < L.listDay) return '还没到挂牌交易日（' + _capListedDateLabel(L.listDay) + '），定向增发先等挂牌';
  if (_capListedIsHalted(L, day)) return '股票停牌中，定向增发预案与发行都等复牌再办';
  var sens = _capListedSensitivePeriod();
  if (sens) return '正处' + sens.label + '披露前窗口期，窗口期内不能披露定向增发预案、也不能实施发行';
  if (mode === 'propose') {
    if (L.placementPlan) return '上一套定向增发方案已在' + _capListedDateLabel(L.placementPlan.day)
      + '披露，批文到' + _capListedDateLabel(L.placementPlan.expireDay)
      + '；这一套没走完，不能再发新方案';
    var avg = _capListedPlacementAvg20C(L, day);
    if (!(avg.avgC > 0)) return '挂牌后交易日还不够20个，定价基准日前20个交易日均价算不出来，发行价底线没法核定，先等交易满20个交易日';
  }
  if (mode === 'execute') {
    if (!L.placementPlan) return '还没有生效的定向增发方案：先经董事会审议并披露预案，才能发行缴款';
    if (day < L.placementPlan.issueFromDay) return '预案还在股东大会审议中，'
      + _capListedDateLabel(L.placementPlan.issueFromDay) + '起才能发行缴款';
    if (day > L.placementPlan.expireDay) return '批文已在'
      + _capListedDateLabel(L.placementPlan.expireDay) + '到期，不能再发行';
  }
  return '';
}
function _capListedPlacementAfterFigures(st, L, shares, founderShares, netYuan) {
  var totalBefore = L.sharesTotal, totalAfter = totalBefore + shares;
  var founderBefore = _capListedFounderShares(st);
  var founderAfter = founderBefore + founderShares;
  var fin = _capListedFin();
  var netAssetsC = _capListedNetAssetsC();
  var netInC = netYuan * 100;
  var epsBeforeC = Math.round(fin.net12C / totalBefore * 100) / 100;
  var epsAfterC = Math.round(fin.net12C / totalAfter * 100) / 100;
  var bvpsBeforeC = netAssetsC != null
    ? Math.round(netAssetsC / totalBefore * 100) / 100 : null;
  var bvpsAfterC = netAssetsC != null
    ? Math.round((netAssetsC + netInC) / totalAfter * 100) / 100 : null;
  var anchorBeforeC = _capListedAnchorC(st);
  var anchorAfterC = fin.net12C > 0
    ? Math.max(1, Math.round(fin.net12C * CAP_LISTED_PARAMS.anchorPE / totalAfter))
    : anchorBeforeC;
  var cashBeforeC = (typeof capCompanyCashYuan === 'function'
    ? capCompanyCashYuan() : 0) * 100;
  var knownLiabC = ((st.accounts.corp && st.accounts.corp.bondLiabC) || 0)
    + (st.payablesC || 0) + (st.taxPayableC || 0);
  return { sharesTotalBefore: totalBefore, sharesTotalAfter: totalAfter,
    floatBefore: L.sharesFloat, floatAfter: L.sharesFloat,
    newShares: shares, founderNewShares: founderShares,
    instNewShares: shares - founderShares,
    newSharesPct: Math.round(shares / totalBefore * 10000) / 100,
    founderSharesBefore: founderBefore, founderSharesAfter: founderAfter,
    founderPctBefore: Math.round(_capListedNum(st.equityStruct.founderPct, 0) * 100) / 100,
    founderPctAfter: Math.round(founderAfter / totalAfter * 10000) / 100,
    epsBeforeC: epsBeforeC, epsAfterC: epsAfterC,
    bvpsBeforeC: bvpsBeforeC, bvpsAfterC: bvpsAfterC,
    netAssetsC: netAssetsC, anchorBeforeC: anchorBeforeC,
    anchorAfterC: anchorAfterC, net12C: fin.net12C,
    cashBeforeC: cashBeforeC, cashAfterC: cashBeforeC + netInC,
    knownLiabC: knownLiabC };
}
function _capListedPlacementControlNote(a) {
  var notes = [];
  if (a.founderPctBefore >= 50 && a.founderPctAfter < 50)
    notes.push('你的占比跌破 50%，绝对控股地位没了，股东大会上不再一言九鼎');
  else if (a.founderPctBefore < 50 && a.founderPctAfter >= 50)
    notes.push('你的占比回到 50% 以上，绝对控股地位恢复');
  if (a.founderPctBefore >= 30 && a.founderPctAfter < 30)
    notes.push('你的占比跌破 30%，控制权明显松动，要防外人举牌抢话语权');
  else if (a.founderPctBefore < 30 && a.founderPctAfter >= 30)
    notes.push('你的占比回到 30% 以上，控制权明显稳固');
  return notes;
}
function _capListedPlacementCalc(st, L, input, calcOpts) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return { valid: false, reason: '先填发行股数、发行价与募资用途' };
  calcOpts = calcOpts || {};
  var day = capDay();
  /* 发行复核按定价基准日的均价与底线，不拿发行当日的均价重核
   * （底线在预案披露时已锁定）；送转调整后的股数不必再是100倍 */
  var avg = calcOpts.benchmarkAvg20C > 0
    ? { bars: CAP_LISTED_PARAMS.placementAvgDays, avgC: calcOpts.benchmarkAvg20C }
    : _capListedPlacementAvg20C(L, day);
  var floorPriceC = _capListedPlacementFloorC(avg.avgC);
  var shares = _capListedInputNum(input.shares);
  var priceC = input.priceC == null ? floorPriceC : _capListedInputNum(input.priceC);
  var founderShares = input.founderShares == null ? 0
    : _capListedInputNum(input.founderShares);
  var purpose = input.purpose == null ? '扩店' : input.purpose;
  var subscriberType = input.subscriberType == null ? '机构投资者'
    : input.subscriberType;
  if (!isFinite(shares) || Math.floor(shares) !== shares || !(shares > 0)
      || (!calcOpts.fromPlan && shares % 100 !== 0))
    return { valid: false, reason: '发行股数要填 100 股整数倍的正数' };
  if (!isFinite(priceC) || Math.floor(priceC) !== priceC || !(priceC > 0))
    return { valid: false, reason: '发行价要填正数（每股多少元）' };
  if (floorPriceC > 0 && priceC < floorPriceC)
    return { valid: false, reason: '发行价不能低于定价基准日前20个交易日均价 '
      + capPriceC(avg.avgC) + ' 元的80%，即每股不低于 ' + capPriceC(floorPriceC) + ' 元' };
  var maxPriceC = _capListedPlacementMaxPriceC(avg.avgC);
  if (maxPriceC > 0 && priceC > maxPriceC)
    return { valid: false, reason: '发行价不能高于定价基准日前20个交易日均价 '
      + capPriceC(avg.avgC) + ' 元的120%，即每股不高于 ' + capPriceC(maxPriceC)
      + ' 元；再高机构在市场上买更便宜，不会以天价认购' };
  if (!isFinite(founderShares) || Math.floor(founderShares) !== founderShares
      || founderShares < 0 || founderShares > shares
      || (!calcOpts.fromPlan && founderShares > 0 && founderShares % 100 !== 0))
    return { valid: false, reason: '你认购的股数要在零到发行股数之间，按 100 股整数倍填' };
  if (CAP_LISTED_PLACEMENT_PURPOSES.indexOf(purpose) < 0)
    return { valid: false, reason: '募资用途要选真实去向：扩店、中央厨房、偿债或补充流动资金' };
  if (CAP_LISTED_PLACEMENT_SUBSCRIBERS.indexOf(subscriberType) < 0)
    return { valid: false, reason: '发行对象要选机构投资者或战略投资者' };
  var maxShares = Math.floor(L.sharesTotal
    * CAP_LISTED_PARAMS.placementMaxSharesPct / 100 / 100) * 100;
  var grossC = shares * priceC;
  var feeC = Math.round(grossC * CAP_LISTED_PARAMS.placementFeePct / 100);
  var netC = grossC - feeC;
  var netYuan = Math.round(netC / 100);
  var founderPayC = founderShares * priceC;
  var bankC = Math.max(0, _capListedInt(
    st.accounts && st.accounts.founder && st.accounts.founder.bankC, 0));
  var priceNowC = _capListedLastPriceC(st);
  var blockers = [], warnings = [];
  if (shares > maxShares)
    blockers.push('发行股数不能超过发行前总股本的30%，即最多 '
      + maxShares.toLocaleString() + ' 股，这套方案超了');
  if (!(netYuan > 0) || netYuan * 100 <= shares * CAP_LISTED_PARAMS.faceValueC)
    blockers.push('扣掉承销保荐费后募资净额连新增股本面值都不够，发行价填高一点');
  if (founderPayC > bankC)
    blockers.push('你认购要从个人账户出 ' + capMoneyC(founderPayC)
      + '，个人账户只有 ' + capMoneyC(bankC)
      + '，不够；认购款不能拿公司钱垫，少认一点或先把个人钱备足');
  var pctSum = _capListedNum(st.equityStruct.publicPct, 0);
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    pctSum += Math.max(0, _capListedNum(st.equityStruct[kv[0]], 0));
  });
  if (pctSum > 100.01)
    blockers.push('股权登记对不上（各方持股合计超过 100%），先把股权账核清再定增');
  if (priceNowC > 0 && priceC > priceNowC)
    warnings.push('发行价 ' + capPriceC(priceC) + ' 元高于现价 ' + capPriceC(priceNowC)
      + ' 元，机构在市场上买更便宜，认购意愿要打折');
  var after = _capListedPlacementAfterFigures(st, L, shares, founderShares, netYuan);
  warnings = warnings.concat(_capListedPlacementControlNote(after));
  return { valid: true, feasible: blockers.length === 0, blockers: blockers,
    warnings: warnings, shares: shares, priceC: priceC,
    avg20C: avg.avgC, avg20Bars: avg.bars, floorPriceC: floorPriceC, maxPriceC: maxPriceC,
    maxShares: maxShares, founderShares: founderShares,
    instShares: shares - founderShares, purpose: purpose,
    subscriberType: subscriberType, grossC: grossC, feeC: feeC,
    netC: netC, netYuan: netYuan, founderPayC: founderPayC, bankC: bankC,
    reserveAddC: Math.max(0, netYuan * 100 - shares * CAP_LISTED_PARAMS.faceValueC),
    priceNowC: priceNowC, after: after,
    issueFromDay: capAddTradingDays(day, CAP_LISTED_PARAMS.placementLeadTradingDays),
    expireDay: day + CAP_LISTED_PARAMS.placementValidDays };
}
function _capListedPlacementNote(c) {
  var a = c.after;
  return '向' + c.subscriberType + '发行 ' + c.shares.toLocaleString() + ' 股（占发行前总股本 '
    + a.newSharesPct + '%，上限30%），发行价 ' + capPriceC(c.priceC)
    + ' 元/股（定价基准日前20个交易日均价 ' + capPriceC(c.avg20C)
    + ' 元，80% 底线 ' + capPriceC(c.floorPriceC) + ' 元），募资总额 '
    + capMoneyC(c.grossC) + '，扣承销保荐费 ' + capMoneyC(c.feeC)
    + '，净额 ' + capMoneyC(c.netYuan * 100) + ' 进公司现金（现金 '
    + capMoneyC(a.cashBeforeC) + '→' + capMoneyC(a.cashAfterC)
    + '），用途：' + c.purpose
    + (c.purpose === '偿债'
      ? '（账上已知负债 ' + capMoneyC(a.knownLiabC) + '，募资到账后偿债能力真增强）'
      : '（到账后扩店与日常周转都读这本现金账）')
    + '。总股本 ' + a.sharesTotalBefore.toLocaleString() + ' 股→'
    + a.sharesTotalAfter.toLocaleString() + ' 股，新增股份限售（'
    + c.subscriberType + '6个月'
    + (c.founderShares > 0 ? '、你认购的 ' + c.founderShares.toLocaleString()
        + ' 股限售18个月、认购款 ' + capMoneyC(c.founderPayC) + ' 从个人账户出' : '')
    + '），流通股暂不增；你的持股 ' + a.founderSharesBefore.toLocaleString()
    + ' 股→' + a.founderSharesAfter.toLocaleString() + ' 股，占比 '
    + a.founderPctBefore + '%→' + a.founderPctAfter + '%'
    + (c.founderShares > 0 ? '' : '（被摊薄）')
    + '；每股收益 ' + capPriceC(a.epsBeforeC) + ' 元→' + capPriceC(a.epsAfterC)
    + ' 元（股数变多摊薄）'
    + (a.bvpsBeforeC != null
      ? '，每股净资产 ' + capPriceC(a.bvpsBeforeC) + ' 元→' + capPriceC(a.bvpsAfterC)
        + ' 元（募资净额进了净资产）'
      : '，每股净资产的账暂缺');
}
function capListedPlacementInfo() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { listed: false, plan: null, hist: [], locks: [],
      reason: '公司还没挂牌上市，定向增发要等上市之后',
      note: '上市之后才能向机构与战略投资者定向增发股份募资' };
  capListedTick(); L = capListedNormalize(st);
  var day = capDay();
  var avg = _capListedPlacementAvg20C(L, day);
  var block = _capListedPlacementBlockReason(st, L, 'propose');
  var execBlock = _capListedPlacementBlockReason(st, L, 'execute');
  var cashC = (typeof capCompanyCashYuan === 'function' ? capCompanyCashYuan() : 0) * 100;
  var maxShares = Math.floor(L.sharesTotal
    * CAP_LISTED_PARAMS.placementMaxSharesPct / 100 / 100) * 100;
  var suggestShares = Math.floor(L.sharesTotal * 0.10 / 100) * 100;
  return { listed: true, code: L.code, sharesTotal: L.sharesTotal,
    sharesFloat: L.sharesFloat, priceC: _capListedLastPriceC(st), cashC: cashC,
    founderShares: _capListedFounderShares(st),
    founderPct: Math.round(_capListedNum(st.equityStruct.founderPct, 0) * 100) / 100,
    bankC: Math.max(0, _capListedInt(st.accounts.founder.bankC, 0)),
    avg20C: avg.avgC, avg20Bars: avg.bars,
    floorPriceC: _capListedPlacementFloorC(avg.avgC),
    maxPriceC: _capListedPlacementMaxPriceC(avg.avgC),
    maxShares: maxShares,
    purposes: CAP_LISTED_PLACEMENT_PURPOSES.slice(),
    subscribers: CAP_LISTED_PLACEMENT_SUBSCRIBERS.slice(),
    plan: _capListedPlacementPlanView(L.placementPlan),
    hist: _capListedPlacementHistView(L.placementHist),
    locks: _capListedPlacementLocksView(L),
    lockedShares: (L.placementLocks || []).reduce(function (s, x) {
      return s + (x.released ? 0 : x.shares);
    }, 0),
    canPropose: !block, blockReason: block,
    canExecute: !execBlock, execBlockReason: execBlock,
    suggest: { shares: suggestShares,
      priceC: _capListedPlacementFloorC(avg.avgC),
      founderShares: 0, purpose: '扩店', subscriberType: '机构投资者' },
    note: '发行价不低于定价基准日前20个交易日均价的80%、不高于均价的120%（再高机构不会认购），发行股数不超过发行前总股本30%，'
      + '募资扣承销保荐费后进公司现金，新增股份限售（机构6个月、你认购的18个月），'
      + '停牌与定期报告披露前窗口期不披露、不发行。你的占比会被摊薄，'
      + '认购一部分可稳住占比，认购款只从个人账户出' };
}
function capListedPlacementPreview(input) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，定向增发要等上市之后' };
  capListedTick(); L = capListedNormalize(st);
  var c = _capListedPlacementCalc(st, L, input);
  if (!c.valid) return { ok: false, reason: c.reason };
  c.ok = true;
  c.blockReason = _capListedPlacementBlockReason(st, L, 'propose');
  c.gateReason = '';
  if (typeof _capMajorGate === 'function') {
    var gate = _capMajorGate('equity', Math.ceil(c.grossC / 100), { probe: true });
    if (gate) c.gateReason = gate.reason;
  }
  c.note = _capListedPlacementNote(c)
    + (c.warnings.length ? '；注意：' + c.warnings.join('；') : '')
    + (c.blockers.length ? '；办不了：' + c.blockers.join('；') : '')
    + (c.blockReason ? '；眼下也不能披露：' + c.blockReason : '')
    + (c.gateReason ? '；大事那边还没过：' + c.gateReason : '');
  return c;
}
function capListedPlacementPropose(input, opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这套方案先不披露' };
  opts = opts || {};
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，定向增发要等上市之后' };
  capListedTick(); L = capListedNormalize(st);
  var block = _capListedPlacementBlockReason(st, L, 'propose');
  if (block) return { ok: false, reason: block };
  var c = _capListedPlacementCalc(st, L, input);
  if (!c.valid) return { ok: false, reason: c.reason };
  if (!c.feasible) return { ok: false, reason: c.blockers.join('；') };
  var gateYuan = Math.ceil(c.grossC / 100);
  if (typeof _capMajorGate === 'function') {
    var gate = _capMajorGate('equity', gateYuan, opts);
    if (gate) return gate; // 被拦零副作用：方案不落、公告不发
  }
  var day = capDay();
  L.placementPlan = { day: day, issueFromDay: c.issueFromDay,
    expireDay: c.expireDay, shares: c.shares, priceC: c.priceC,
    avg20C: c.avg20C, floorPriceC: c.floorPriceC,
    founderShares: c.founderShares, purpose: c.purpose,
    subscriberType: c.subscriberType, grossC: c.grossC, feeC: c.feeC,
    netC: c.netC, sharesBefore: L.sharesTotal };
  if (typeof _capConsumeMajor === 'function') _capConsumeMajor('equity', gateYuan);
  capListedDisclose('定增', '行无疆向特定对象发行股票预案公告',
    '董事会审议通过向特定对象发行股票预案：向' + c.subscriberType + '发行 '
    + c.shares.toLocaleString() + ' 股（不超过发行前总股本 '
    + L.sharesTotal.toLocaleString() + ' 股的30%），发行价 ' + capPriceC(c.priceC)
    + ' 元/股，不低于定价基准日前20个交易日交易均价 ' + capPriceC(c.avg20C)
    + ' 元的80%（底线 ' + capPriceC(c.floorPriceC) + ' 元）。募资总额 '
    + capMoneyC(c.grossC) + '，扣承销保荐费后净额约 ' + capMoneyC(c.netYuan * 100)
    + '，募资用途为' + c.purpose + '。'
    + (c.founderShares > 0
      ? '创始人拟以自有资金认购 ' + c.founderShares.toLocaleString()
        + ' 股（认购款 ' + capMoneyC(c.founderPayC)
        + ' 从个人账户出），属关联交易，股东大会审议时关联股东回避表决；'
        + '创始人认购股份限售18个月，其余认购股份限售6个月。'
      : c.subscriberType + '认购股份限售6个月。')
    + '发行后总股本增至 ' + c.after.sharesTotalAfter.toLocaleString()
    + ' 股，新增股份限售期内不上市流通；每股收益由 '
    + capPriceC(c.after.epsBeforeC) + ' 元摊薄到 ' + capPriceC(c.after.epsAfterC)
    + ' 元，创始人持股占比由 ' + c.after.founderPctBefore + '% 变为约 '
    + c.after.founderPctAfter + '%。预案尚需股东大会审议，批文有效期至'
    + _capListedDateLabel(c.expireDay) + '。');
  capEmit('placement-plan');
  return { ok: true, plan: _capListedPlacementPlanView(L.placementPlan),
    preview: c,
    reason: '定向增发预案已披露：' + _capListedPlacementNote(c)
      + '。股东大会审议后约10个交易日可发行缴款（'
      + _capListedDateLabel(c.issueFromDay) + '起），批文到'
      + _capListedDateLabel(c.expireDay) + '；预案一披露，市场先按摊薄定价' };
}
function capListedPlacementExecPreview() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，定向增发要等上市之后' };
  capListedTick(); L = capListedNormalize(st);
  var block = _capListedPlacementBlockReason(st, L, 'execute');
  if (block) return { ok: false, reason: block };
  var plan = L.placementPlan;
  var c = _capListedPlacementCalc(st, L, { shares: plan.shares,
    priceC: plan.priceC, founderShares: plan.founderShares,
    purpose: plan.purpose, subscriberType: plan.subscriberType },
    { fromPlan: true, benchmarkAvg20C: plan.avg20C });
  if (!c.valid) return { ok: false, reason: c.reason };
  c.ok = true;
  c.gateReason = '';
  if (typeof _capFounderGate === 'function') {
    var gate = _capFounderGate('equity', Math.ceil(c.grossC / 100), { probe: true });
    if (gate) c.gateReason = gate.reason;
  }
  c.note = '发行缴款预览：' + _capListedPlacementNote(c)
    + (c.warnings.length ? '；注意：' + c.warnings.join('；') : '')
    + (c.blockers.length ? '；办不了：' + c.blockers.join('；') : '')
    + (c.gateReason ? '；大事那边还没过：' + c.gateReason : '');
  return c;
}
function capListedPlacementExecute(opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这次发行先不办' };
  opts = opts || {};
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，不能定向增发' };
  capListedTick(); L = capListedNormalize(st);
  var block = _capListedPlacementBlockReason(st, L, 'execute');
  if (block) return { ok: false, reason: block };
  var plan = L.placementPlan, day = capDay();
  /* 发行时按当前股本/个人钱复核：方案披露后股本变过（回购注销
   * 让30%上限收紧、个人钱花掉）都整笔拒绝，不做一半 */
  var c = _capListedPlacementCalc(st, L, { shares: plan.shares,
    priceC: plan.priceC, founderShares: plan.founderShares,
    purpose: plan.purpose, subscriberType: plan.subscriberType },
    { fromPlan: true, benchmarkAvg20C: plan.avg20C });
  if (!c.valid) return { ok: false, reason: c.reason };
  if (plan.priceC < plan.floorPriceC - 1)
    return { ok: false, reason: '发行价低于定价基准日前20个交易日均价80%的底线 '
      + capPriceC(plan.floorPriceC) + ' 元，这次发行先停下' };
  if (!c.feasible) return { ok: false, reason: c.blockers.join('；') };
  var gateYuan = Math.ceil(c.grossC / 100);
  if (typeof _capFounderGate === 'function') {
    var gate = _capFounderGate('equity', gateYuan, opts);
    if (gate) return gate;
  }
  var eq = st.equityStruct, totalBefore = L.sharesTotal;
  var holderShares = {}, othersShares = 0;
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    holderShares[kv[0]] = Math.round(totalBefore
      * _capClamp(_capListedNum(eq[kv[0]], 0), 0, 100) / 100);
    othersShares += holderShares[kv[0]];
  });
  var publicSharesBefore = Math.max(0, totalBefore - othersShares);
  /* 先真进钱，成功后才改股权；入账失败整笔零副作用、过门账回滚。
   * 创始人认购款在入账成功后才从个人账户扣（余额已复核，不会扣穿） */
  var earned = false;
  try {
    earned = (typeof _capCompanyEarnYuan === 'function')
      ? _capCompanyEarnYuan(c.netYuan, '定向增发募资到账（已扣承销保荐费）')
      : !!(GAME.mut.money.earn(c.netYuan, '定向增发募资到账（已扣承销保荐费）'));
  } catch (e) { earned = false; }
  if (!earned) {
    if (typeof governanceMajorGateRollback === 'function')
      governanceMajorGateRollback(opts);
    return { ok: false, reason: '募资款没能进公司账户，这次发行整笔停下，股本与方案一分不动' };
  }
  if (typeof governanceMajorGateCommit === 'function')
    governanceMajorGateCommit(opts);
  if (c.founderPayC > 0) st.accounts.founder.bankC -= c.founderPayC;
  var a = c.after, totalAfter = a.sharesTotalAfter;
  var reserveBeforeC = L.capitalReserveC || 0;
  L.sharesTotal = totalAfter;
  L.sharesOld = totalAfter - L.newShares;
  eq.regCapitalC = _capListedInt(eq.regCapitalC, 0)
    + c.shares * CAP_LISTED_PARAMS.faceValueC;
  L.capitalReserveC = reserveBeforeC + c.reserveAddC;
  holderShares.founderPct += c.founderShares;
  holderShares.placementPct = (holderShares.placementPct || 0) + c.instShares;
  var pctSumAfter = 0;
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    eq[kv[0]] = Math.round(holderShares[kv[0]] / totalAfter * 10000000000) / 100000000;
    pctSumAfter += eq[kv[0]];
  });
  eq.publicPct = Math.round(publicSharesBefore / totalAfter * 10000000000) / 100000000;
  /* 限售批次逐批登记：机构/战略6个月、创始人18个月，到期解禁进流通 */
  if (!Array.isArray(L.placementLocks)) L.placementLocks = [];
  if (c.instShares > 0) L.placementLocks.push({ day: day,
    holder: c.subscriberType, shares: c.instShares, priceC: c.priceC,
    unlockDay: day + CAP_LISTED_PARAMS.placementInstLockDays, released: false });
  if (c.founderShares > 0) L.placementLocks.push({ day: day,
    holder: '创始人', shares: c.founderShares, priceC: c.priceC,
    unlockDay: day + CAP_LISTED_PARAMS.placementFounderLockDays, released: false });
  if (L.placementLocks.length > CAP_LISTED_PARAMS.placementLockCap)
    L.placementLocks.splice(0, L.placementLocks.length - CAP_LISTED_PARAMS.placementLockCap);
  /* 创始人认购股份按发行价进成本批次（公告清洗对账前先落账，
   * 合计与新持股对得上，不被对账按平均成本补记） */
  if (c.founderShares > 0) {
    if (!Array.isArray(L.costLots)) L.costLots = [];
    L.costLots.push({ day: day, source: '定向增发认购',
      shares: c.founderShares, costC: c.founderPayC });
    L.costLots = _capListedCostMergeCap(L.costLots);
  }
  var rec = { day: plan.day, issueDay: day, endDay: day, status: '发行完成',
    shares: c.shares, priceC: c.priceC, avg20C: plan.avg20C,
    floorPriceC: plan.floorPriceC, founderShares: c.founderShares,
    purpose: c.purpose, subscriberType: c.subscriberType,
    grossC: c.grossC, feeC: c.feeC, netC: c.netC, netYuan: c.netYuan,
    reserveAddC: c.reserveAddC, sharesBefore: totalBefore,
    sharesAfter: totalAfter };
  if (!Array.isArray(L.placementHist)) L.placementHist = [];
  L.placementHist.push(rec);
  if (L.placementHist.length > CAP_LISTED_PARAMS.placementHistCap)
    L.placementHist.splice(0, L.placementHist.length - CAP_LISTED_PARAMS.placementHistCap);
  L.placementPlan = null;
  if (!Array.isArray(eq.history)) eq.history = [];
  eq.history.push({ day: day, kind: '定向增发',
    note: '向' + c.subscriberType + '发行 ' + c.shares.toLocaleString() + ' 股×'
      + capPriceC(c.priceC) + ' 元，募资净额 ' + capMoneyC(c.netYuan * 100)
      + ' 用于' + c.purpose + '，总股本 ' + totalBefore.toLocaleString()
      + ' 股→' + totalAfter.toLocaleString() + ' 股，创始人占比 '
      + a.founderPctBefore + '%→' + a.founderPctAfter + '%' });
  if (eq.history.length > 200) eq.history.splice(0, eq.history.length - 200);
  try { _capLedger(st, 'company', '定向增发募资', c.netYuan * 100,
    '向' + c.subscriberType + '发行 ' + c.shares.toLocaleString() + ' 股×'
    + capPriceC(c.priceC) + ' 元，募资总额 ' + capMoneyC(c.grossC)
    + '，扣承销保荐费 ' + capMoneyC(c.feeC) + '，净额到账用于' + c.purpose,
    L.code); } catch (e) {}
  if (c.founderPayC > 0) try { _capLedger(st, 'founderBank', '定向增发认购',
    -c.founderPayC, '以自有资金认购定向增发 ' + c.founderShares.toLocaleString()
    + ' 股×' + capPriceC(c.priceC) + ' 元，限售18个月', L.code); } catch (e) {}
  var shock = _capClamp(-0.01 - a.newSharesPct / 100 * 0.05, -0.025, -0.01);
  capListedDisclose('定增', '行无疆向特定对象发行股票发行结果暨新增股份上市公告',
    '定向增发发行完成：向' + c.subscriberType + '发行 ' + c.shares.toLocaleString()
    + ' 股，发行价 ' + capPriceC(c.priceC) + ' 元/股（不低于定价基准日前20个交易日均价 '
    + capPriceC(plan.avg20C) + ' 元的80%），募资总额 ' + capMoneyC(c.grossC)
    + '，扣承销保荐费 ' + capMoneyC(c.feeC) + '，募资净额 '
    + capMoneyC(c.netYuan * 100) + ' 已进公司账户，用于' + c.purpose
    + '。总股本由 ' + totalBefore.toLocaleString() + ' 股增至 '
    + totalAfter.toLocaleString() + ' 股，注册资本相应增加，溢价部分计入资本公积；'
    + '新增股份限售（' + c.subscriberType + '6个月'
    + (c.founderShares > 0 ? '，创始人认购的 ' + c.founderShares.toLocaleString()
        + ' 股限售18个月' : '')
    + '），限售期内不上市流通，流通股仍为 ' + L.sharesFloat.toLocaleString() + ' 股。'
    + '每股收益由 ' + capPriceC(a.epsBeforeC) + ' 元摊薄到 ' + capPriceC(a.epsAfterC) + ' 元'
    + (a.bvpsBeforeC != null ? '，每股净资产由 ' + capPriceC(a.bvpsBeforeC)
        + ' 元变为 ' + capPriceC(a.bvpsAfterC) + ' 元' : '')
    + '；创始人持股 ' + a.founderSharesAfter.toLocaleString() + ' 股，占比由 '
    + a.founderPctBefore + '% 变为 ' + a.founderPctAfter + '%。',
    { shock: shock });
  capEmit('placement-issue');
  var control = _capListedPlacementControlNote(a);
  return { ok: true, shares: c.shares, priceC: c.priceC, grossC: c.grossC,
    feeC: c.feeC, netC: c.netC, netYuan: c.netYuan,
    founderShares: c.founderShares, founderPayC: c.founderPayC,
    instShares: c.instShares, purpose: c.purpose,
    subscriberType: c.subscriberType,
    cashYuan: (typeof capCompanyCashYuan === 'function') ? capCompanyCashYuan() : null,
    bankC: st.accounts.founder.bankC,
    sharesTotalBefore: totalBefore, sharesTotalAfter: totalAfter,
    floatBefore: a.floatBefore, floatAfter: L.sharesFloat,
    founderSharesBefore: a.founderSharesBefore,
    founderSharesAfter: a.founderSharesAfter,
    founderPctBefore: a.founderPctBefore, founderPctAfter: a.founderPctAfter,
    epsBeforeC: a.epsBeforeC, epsAfterC: a.epsAfterC,
    bvpsBeforeC: a.bvpsBeforeC, bvpsAfterC: a.bvpsAfterC,
    anchorBeforeC: a.anchorBeforeC, anchorAfterC: _capListedAnchorC(st),
    capitalReserveBeforeC: reserveBeforeC,
    capitalReserveAfterC: L.capitalReserveC,
    locks: _capListedPlacementLocksView(L),
    reason: '定向增发发行完成：' + c.shares.toLocaleString() + ' 股×'
      + capPriceC(c.priceC) + ' 元，募资净额 ' + capMoneyC(c.netYuan * 100)
      + ' 已进公司现金（承销保荐费 ' + capMoneyC(c.feeC) + ' 已扣除），用于'
      + c.purpose + '；总股本增至 ' + totalAfter.toLocaleString()
      + ' 股，新增股份限售、流通股暂不增，你的占比 ' + a.founderPctBefore
      + '%→' + a.founderPctAfter + '%'
      + (control.length ? '（' + control.join('；') + '）' : '')
      + '，每股收益 ' + capPriceC(a.epsBeforeC) + ' 元→' + capPriceC(a.epsAfterC)
      + ' 元。发行结果公告一出，股价先按摊薄定价' };
}
function _capListedPlacementFinalize(st, L, status, endDay, shock) {
  var plan = L.placementPlan;
  if (!plan) return null;
  var rec = { day: plan.day, issueDay: 0, endDay: endDay, status: status,
    shares: plan.shares, priceC: plan.priceC, avg20C: plan.avg20C,
    floorPriceC: plan.floorPriceC, founderShares: plan.founderShares,
    purpose: plan.purpose, subscriberType: plan.subscriberType,
    grossC: plan.grossC, feeC: plan.feeC, netC: plan.netC, netYuan: 0,
    reserveAddC: 0, sharesBefore: L.sharesTotal, sharesAfter: L.sharesTotal };
  if (!Array.isArray(L.placementHist)) L.placementHist = [];
  L.placementHist.push(rec);
  if (L.placementHist.length > CAP_LISTED_PARAMS.placementHistCap)
    L.placementHist.splice(0, L.placementHist.length - CAP_LISTED_PARAMS.placementHistCap);
  L.placementPlan = null;
  capListedDisclose('定增',
    status === '期限届满未实施' ? '行无疆向特定对象发行股票批文到期终止公告'
      : '行无疆向特定对象发行股票终止公告',
    '原定向增发方案（向' + plan.subscriberType + '发行 ' + plan.shares.toLocaleString()
    + ' 股×' + capPriceC(plan.priceC) + ' 元，募资用于' + plan.purpose + '）'
    + (status === '期限届满未实施'
      ? '批文已于' + _capListedDateLabel(plan.expireDay) + '到期仍未发行，经董事会审议终止实施'
      : '经董事会审议终止实施')
    + '，总股本与各股东持股不变，公司现金未受影响。之后可以再披露新方案。',
    { shock: shock, day: Math.min(endDay, capDay()) });
  capEmit('placement-cancel');
  return rec;
}
function _capListedPlacementExpire(st, L) {
  var plan = L.placementPlan;
  if (!plan) return null;
  return _capListedPlacementFinalize(st, L, '期限届满未实施',
    plan.expireDay, 0.005);
}
function capListedPlacementCancel(opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这套方案先不终止' };
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，没有定向增发方案可终止' };
  capListedTick(); L = capListedNormalize(st);
  if (!L.placementPlan) return { ok: false, reason: '眼下没有在途的定向增发方案' };
  if (_capListedIsHalted(L, capDay()))
    return { ok: false, reason: '股票停牌中，终止公告等复牌再发' };
  var sens = _capListedSensitivePeriod();
  if (sens) return { ok: false, reason: '正处' + sens.label
    + '披露前窗口期，终止公告等定期报告披露后再发' };
  var rec = _capListedPlacementFinalize(st, L, '终止实施', capDay(), 0.005);
  return { ok: true, hist: _capListedPlacementHistView([rec])[0],
    reason: '定向增发方案已终止并公告，总股本与现金一分不动，之后可以再披露新方案' };
}
function _capListedPlacementUnlockDue(st, L, day) {
  if (!_capListedIsListed(st) || !Array.isArray(L.placementLocks)) return;
  /* 快进越过解禁日：先把解禁日前的行情补齐（解禁前的成交量不该
   * 算上还没流通的股份，送转除权也先于解禁实施），再办解禁；
   * 披露日期记解禁日，冲击进解禁后次一交易日，与逐日推进一致。
   * 停牌撞上解禁日的，复牌日才流通，披露记复牌日。 */
  var due = L.placementLocks.filter(function (x) {
    return !x.released && day >= x.unlockDay;
  });
  if (due.length && day > due[0].unlockDay && L.lastBarDay < due[0].unlockDay
      && typeof capListedDaily === 'function'
      && typeof capPrevTradingDay === 'function') {
    try { capListedDaily(st, capPrevTradingDay(due[0].unlockDay)); } catch (e) {}
    L = capListedNormalize(st);
  }
  L.placementLocks.forEach(function (x) {
    if (x.released || day < x.unlockDay) return;
    if (_capListedIsHalted(L, day)) return; // 停牌中不上市流通，复牌后解禁
    var haltDelayed = (L.halts || []).some(function (h) {
      return x.unlockDay >= h.fromDay && x.unlockDay <= h.untilDay;
    });
    var effDay = haltDelayed ? day : x.unlockDay;
    x.released = true;
    L.sharesFloat = Math.min(L.sharesTotal, L.sharesFloat + x.shares);
    capListedDisclose('解禁', '行无疆定向增发限售股份上市流通公告',
      x.holder + '认购的定向增发限售股份 ' + x.shares.toLocaleString()
      + ' 股限售期已满，自' + _capListedDateLabel(effDay) + '起上市流通；'
      + '流通股增至 ' + L.sharesFloat.toLocaleString() + ' 股，总股本 '
      + L.sharesTotal.toLocaleString() + ' 股不变。解禁股份能不能卖、卖多少，'
      + '由持有人自己决定，集中抛售会对股价形成压力。',
      { shock: -0.005, day: effDay });
    capEmit('placement-unlock');
  });
}

/* ================= 可转换公司债券（v3.04） =================
 * 按真实 A 股向不特定对象发行可转债规则：董事会审议通过后披露
 * 发行预案，尚需股东大会审议，批文有效期约 12 个月；初始转股
 * 价格不低于募集说明书公告日前 20 个交易日交易均价（成交总额/
 * 成交总量）与前 1 个交易日交易均价中的较高者，发行实施时按
 * 当日下限复核、预案转股价低于下限的自动上调到下限。期限
 * 3–6 年，票面利率逐年递增（阶梯见 CAP_LISTED_CB_RATES），
 * 每年付息一次，到期按面值加最后一期利息兑付。发行规模上限
 * 为未转股余额不超过发行前总市值的 30%（董事会预案口径）。
 * 评级与担保在预案里明说：主体与债项信用等级 AA-，控股股东
 * 提供连带责任保证担保。停牌与定期报告披露前窗口期不披露
 * 预案、不实施发行、不发强赎公告；在途预案或存续债券未了结
 * 不能再发新一期（同时只存续一期，明说简化）。
 * 发行落账：募资总额扣承销保荐费（约 1.5%）的净额真进公司
 * 现金，债券面值记公司负债（accounts.corp.bondLiabC 单一出口，
 * 与行情页已知负债同一本账），净资产只因发行费用减少、不因
 * 募资虚增。存续期付息真扣公司现金，现金不够记欠息、宽裕后
 * 补付并公告。发行结束满 6 个月后进入转股期：持有人转股真增
 * 总股本与流通股，注册资本按面值增、转股面值超面值部分进
 * 资本公积，不足一股的面值现金兑付；创始人股数与成本批次不
 * 动，占比被摊薄明说、跨 50%/30% 警示。每股收益与股价基本面
 * 锚都读转股后总股本这一处同源重算，不另加溢价、不双计。
 * 强赎条款：转股期内股价连续 30 个交易日中至少 15 日收盘价
 * 不低于转股价 130%，公司可公告赎回，登记日股价高于转股价
 * 时持有人转股了结、否则按面值加应计利息赎回。回售条款：
 * 最后两个计息年度股价连续 30 个交易日收盘价低于转股价 70%，
 * 持有人可按面值加应计利息回售，每个计息年度一次。送转除权
 * 时转股价同比例下调（见送转一节）。大事门：预案按发行规模
 * 过股权变动大事门，发行与强赎公告过创始人聚合门；校验失败
 * 或入账失败整笔拒绝零副作用、过门账回滚。 */
var CAP_LISTED_CB_RATES = { // 票面利率阶梯（%/年，逐年递增）
  3: [0.30, 0.60, 1.00],
  4: [0.20, 0.40, 0.80, 1.20],
  5: [0.20, 0.40, 0.60, 1.00, 1.50],
  6: [0.20, 0.40, 0.60, 0.80, 1.20, 1.60],
};
function _capListedCbAvgC(L, beforeDay) {
  var bars = (L.bars || []).filter(function (b) { return b.d < beforeDay; });
  var avgOf = function (list) {
    var amtC = 0, vol = 0;
    list.forEach(function (b) {
      vol += b.v || 0;
      amtC += (b.amtC > 0 ? b.amtC : (b.v || 0) * (b.c || 0));
    });
    return vol > 0 ? Math.round(amtC / vol) : 0;
  };
  var last20 = bars.slice(-20), last1 = bars.slice(-1);
  var avg20C = last20.length >= 20 ? avgOf(last20) : 0;
  var avg1C = last1.length >= 1 ? avgOf(last1) : 0;
  return { bars: bars.length, avg20C: avg20C, avg1C: avg1C,
    floorC: Math.max(avg20C, avg1C) };
}
function _capListedCbRatesTxt(termYears) {
  return (CAP_LISTED_CB_RATES[termYears] || [])
    .map(function (r, i) { return '第' + (i + 1) + '年' + r.toFixed(2) + '%'; })
    .join('、');
}
function _capListedCbOutstandingC(L) {
  return (L.cbBonds || []).reduce(function (s, x) { return s + (x.faceC || 0); }, 0);
}
function _capListedCbSyncLiab(st, L) { // 负债单一出口：未转股面值就是债券负债
  if (!st.accounts) st.accounts = {};
  if (!st.accounts.corp) st.accounts.corp = {};
  st.accounts.corp.bondLiabC = _capListedCbOutstandingC(L);
}
function _capListedCbClean(st, L, today) {
  if (!_capListedIsListed(st)) { // 未上市恒不触发、开局零变化
    delete L.cbPlan; delete L.cbBonds; delete L.cbHist;
    return;
  }
  var amtCap = 1000000000000000;
  var cleanCommon = function (raw, isPlan) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var day = _capListedStrictInt(raw.day);
    var amountYuan = _capListedStrictInt(raw.amountYuan);
    var termYears = _capListedStrictInt(raw.termYears);
    var convPriceC = _capListedStrictInt(raw.convPriceC);
    var avg20C = _capListedStrictInt(raw.avg20C);
    var avg1C = _capListedStrictInt(raw.avg1C);
    if (!(day >= L.listDay && !(today > 0 && day > today)
        && amountYuan >= CAP_LISTED_PARAMS.cbMinYuan
        && amountYuan % 10000 === 0 && amountYuan * 100 <= amtCap
        && CAP_LISTED_CB_RATES[termYears]
        && convPriceC > CAP_LISTED_PARAMS.faceValueC && convPriceC <= 10000000
        && avg20C > 0 && avg1C > 0))
      return null;
    /* 在途预案的均价基准按预案日前K线复核，不认账上改过的均价；
     * 存续债券/历史认发行时原账（K线可能已滚出保留期）。 */
    if (isPlan) {
      var reAvg = _capListedCbAvgC(L, day);
      if (reAvg.avg20C > 0) { avg20C = reAvg.avg20C; avg1C = reAvg.avg1C; }
    }
    var floorC = Math.max(avg20C, avg1C);
    /* 转股价拿公告日前20/1日均价复核：坏数据把转股价写低了不认
     * （送转除权取整差 1 分内认原账）；已下修过的债券转股价本就
     * 低于发行时下限，认下修记录不误杀 */
    if (convPriceC < floorC - 1
        && !(_capListedStrictInt(raw.reviseCount) > 0)) return null;
    var grossC = amountYuan * 100;
    var feeC = Math.round(grossC * CAP_LISTED_PARAMS.cbFeePct / 100);
    return { day: day, amountYuan: amountYuan, termYears: termYears,
      convPriceC: convPriceC, avg20C: avg20C, avg1C: avg1C, floorC: floorC,
      purpose: CAP_LISTED_PLACEMENT_PURPOSES.indexOf(raw.purpose) >= 0
        ? raw.purpose : '补充流动资金',
      grossC: grossC, feeC: feeC, netC: grossC - feeC };
  };
  var plan = cleanCommon(L.cbPlan, true);
  if (plan) {
    /* 可发行日与批文到期日按预案日重算，坏日期不认。 */
    plan.issueFromDay = (typeof capAddTradingDays === 'function')
      ? capAddTradingDays(plan.day, CAP_LISTED_PARAMS.cbLeadTradingDays)
      : plan.day + 14;
    plan.expireDay = plan.day + CAP_LISTED_PARAMS.cbValidDays;
  }
  L.cbPlan = plan;
  var cleanBond = function (raw, isHist) {
    var b = cleanCommon(raw);
    if (!b) return null;
    var faceC = _capListedStrictInt(raw.faceC);
    if (!(faceC >= 0 && faceC <= b.grossC)) return null;
    if (!isHist && !(faceC > 0)) return null; // 已了结的只进历史
    b.id = (typeof raw.id === 'string' && raw.id) ? raw.id.slice(0, 40) : '';
    if (!b.id) return null;
    b.faceC = faceC;
    b.convertFromDay = b.day + CAP_LISTED_PARAMS.cbConvertFromDays;
    b.maturityDay = b.day + b.termYears * 365;
    b.couponIdx = _capClamp(_capListedStrictInt(raw.couponIdx) || 0, 0, b.termYears);
    b.convertedFaceC = Math.min(b.grossC,
      Math.max(0, _capListedStrictInt(raw.convertedFaceC) || 0));
    b.convertedShares = Math.max(0, _capListedStrictInt(raw.convertedShares) || 0);
    b.convertedReserveC = Math.min(amtCap,
      Math.max(0, _capListedStrictInt(raw.convertedReserveC) || 0));
    b.redeemedFaceC = Math.min(b.grossC,
      Math.max(0, _capListedStrictInt(raw.redeemedFaceC) || 0));
    /* 面值账互证：未转股+已转股+已赎回/回售恒等于发行面值，
     * 转入资本公积的部分不可能超过已转股面值。坏数据把三处都
     * 写满时，先保未转股负债，再依次削已转股、已赎回记录，
     * 公积上限不被假转股记录顶穿。 */
    var faceExcessC = b.faceC + b.convertedFaceC + b.redeemedFaceC - b.grossC;
    if (faceExcessC > 0) {
      var cutConvertedC = Math.min(faceExcessC, b.convertedFaceC);
      b.convertedFaceC -= cutConvertedC; faceExcessC -= cutConvertedC;
      if (faceExcessC > 0) b.redeemedFaceC -= Math.min(faceExcessC, b.redeemedFaceC);
    }
    b.convertedReserveC = Math.min(b.convertedReserveC, b.convertedFaceC);
    b.convertedShares = Math.min(b.convertedShares, Math.floor(
      b.convertedFaceC / CAP_LISTED_PARAMS.faceValueC
      * _capClamp(_capListedNum(L.priceAdjFactor, 1), 1, 1000)));
    b.paidCouponC = Math.min(amtCap,
      Math.max(0, _capListedStrictInt(raw.paidCouponC) || 0));
    b.owedCouponC = Math.min(amtCap,
      Math.max(0, _capListedStrictInt(raw.owedCouponC) || 0));
    b.netYuan = Math.round(b.netC / 100);
    b.redeemNoticeDay = Math.max(0, _capListedStrictInt(raw.redeemNoticeDay) || 0);
    b.redeemDay = Math.max(0, _capListedStrictInt(raw.redeemDay) || 0);
    if (!(b.redeemNoticeDay >= b.convertFromDay
        && !(today > 0 && b.redeemNoticeDay > today)
        && b.redeemDay > b.redeemNoticeDay
        && b.redeemDay - b.redeemNoticeDay <= 90)) {
      b.redeemNoticeDay = 0; b.redeemDay = 0;
    }
    b.putUsedYear = _capClamp(_capListedStrictInt(raw.putUsedYear) || 0, 0, b.termYears);
    /* 持有人结构/配售/评级/募资进度（旧档债券按发行日确定性补齐，
     * 不编造已发生的转股与付息，只补条款性字段） */
    var allotSeed = Math.abs((b.day * 37 + b.amountYuan / 10000) % 100);
    b.holderOrigPct = _capClamp(_capListedNum(raw.holderOrigPct, 35 + allotSeed % 25), 0, 90);
    b.holderInstPct = _capClamp(_capListedNum(raw.holderInstPct, 25 + allotSeed % 20), 0, 90);
    if (b.holderOrigPct + b.holderInstPct > 95) {
      b.holderOrigPct = 45; b.holderInstPct = 35;
    }
    b.holderPublicPct = Math.round((100 - b.holderOrigPct - b.holderInstPct) * 100) / 100;
    b.subscribeMultiple = _capClamp(_capListedNum(raw.subscribeMultiple, 8 + allotSeed % 40), 1, 500);
    b.rating = ['AA-', 'A+', 'A', 'A-'].indexOf(raw.rating) >= 0 ? raw.rating : 'AA-';
    b.ratingOutlook = ['稳定', '负面', '正面'].indexOf(raw.ratingOutlook) >= 0
      ? raw.ratingOutlook : '稳定';
    b.ratingReviewIdx = _capClamp(_capListedStrictInt(raw.ratingReviewIdx) || 0, 0, b.termYears);
    b.proceedsUsedPct = _capClamp(_capListedNum(raw.proceedsUsedPct, 0), 0, 100);
    b.lastUseReportDay = Math.max(0, _capListedStrictInt(raw.lastUseReportDay) || 0);
    b.reviseCount = Math.max(0, _capListedStrictInt(raw.reviseCount) || 0);
    b.lastReviseDay = Math.max(0, _capListedStrictInt(raw.lastReviseDay) || 0);
    b.redeemWarnDay = Math.max(0, _capListedStrictInt(raw.redeemWarnDay) || 0);
    b.putWarnDay = Math.max(0, _capListedStrictInt(raw.putWarnDay) || 0);
    b.lastAutoConvertDay = Math.max(b.convertFromDay,
      _capListedStrictInt(raw.lastAutoConvertDay) || 0);
    b.maturityOwed = raw.maturityOwed === true && !isHist;
    b.redeemOwed = raw.redeemOwed === true && !isHist && b.redeemDay > 0;
    if (isHist) {
      b.status = ['全部转股', '强赎转股', '强赎赎回', '回售了结', '到期兑付',
        '期限届满未实施', '终止实施'].indexOf(raw.status) >= 0
        ? raw.status : '到期兑付';
      b.endDay = _capListedStrictInt(raw.endDay);
      if (!(b.endDay >= b.day && !(today > 0 && b.endDay > today))) return null;
      if (b.status === '期限届满未实施' || b.status === '终止实施') {
        b.faceC = 0; b.netYuan = 0;
      }
    }
    return b;
  };
  L.cbBonds = (Array.isArray(L.cbBonds) ? L.cbBonds : [])
    .map(function (raw) { return cleanBond(raw, false); })
    .filter(function (x) { return !!x; }).slice(-4);
  L.cbHist = (Array.isArray(L.cbHist) ? L.cbHist : [])
    .map(function (raw) { return cleanBond(raw, true); })
    .filter(function (x) { return !!x; })
    .slice(-CAP_LISTED_PARAMS.cbHistCap);
  _capListedCbSyncLiab(st, L);
}
function _capListedCbTriggerStats(L, bond) {
  var bars = (L.bars || []).slice(-CAP_LISTED_PARAMS.cbRedeemWindowDays);
  var redeemCount = 0, putCount = 0, reviseCount = 0;
  bars.forEach(function (b) {
    if (bond && b.c * 100 >= bond.convPriceC * CAP_LISTED_PARAMS.cbRedeemPct)
      redeemCount++;
    if (bond && b.c * 100 < bond.convPriceC * CAP_LISTED_PARAMS.cbPutPct)
      putCount++;
    if (bond && b.c * 100 < bond.convPriceC * CAP_LISTED_PARAMS.cbRevisePct)
      reviseCount++;
  });
  return { bars: bars.length, redeemCount: redeemCount, putCount: putCount,
    reviseCount: reviseCount };
}
function _capListedCbYearIdx(bond, day) { // 当前计息年度（1起）
  return _capClamp(Math.floor((day - bond.day) / 365) + 1, 1, bond.termYears);
}
function _capListedCbAccruedC(bond, day) { // 本计息年度应计利息（面值×当年票面×天数/365）
  var year = _capListedCbYearIdx(bond, day);
  var rate = CAP_LISTED_CB_RATES[bond.termYears][year - 1];
  var days = _capClamp(day - (bond.day + (year - 1) * 365), 0, 365);
  return Math.round(bond.faceC * rate / 100 * days / 365);
}
/* 债券行情读数（每张面值¥100）：转股价值=100/转股价×正股价，
 * 纯债价值=剩余票息与本金按同评级普通公司债收益率折现，
 * 估算价格取两者较高者加剩余期限时间价值；溢价率与股债性
 * 随正股价联动，持有人转股意愿也读这一处。 */
function _capListedCbMarketFigures(st, bond, day) {
  var priceC = _capListedLastPriceC(st);
  var convValueC = bond.convPriceC > 0
    ? Math.round(10000 / bond.convPriceC * priceC) : 0;
  var rates = CAP_LISTED_CB_RATES[bond.termYears];
  var yieldPct = CAP_LISTED_PARAMS.cbPureBondYieldPct
    + (bond.rating === 'AA-' ? 0 : bond.rating === 'A+' ? 0.6
      : bond.rating === 'A' ? 1.2 : 2.0);
  var pureBondC = 0;
  for (var i = bond.couponIdx; i < bond.termYears; i++) {
    var payDay = bond.day + (i + 1) * 365;
    var years = Math.max(0, (payDay - day) / 365);
    var cfC = 10000 * rates[i] / 100 + (i === bond.termYears - 1 ? 10000 : 0);
    pureBondC += cfC / Math.pow(1 + yieldPct / 100, years);
  }
  pureBondC = Math.round(pureBondC);
  var yearsLeft = Math.max(0, (bond.maturityDay - day) / 365);
  var timeValuePct = Math.min(12, yearsLeft * 2.5);
  var cbPriceC = Math.round(Math.max(convValueC, pureBondC)
    * (1 + timeValuePct / 100));
  var premiumPct = convValueC > 0
    ? Math.round((cbPriceC / convValueC - 1) * 10000) / 100 : null;
  var parity = convValueC >= 13000 ? '股性强（转股价值已高出面值三成）'
    : convValueC >= 9000 ? '股债平衡'
    : '债性强（主要靠票息与到期兑付）';
  return { priceC: priceC, convValueC: convValueC, pureBondValueC: pureBondC,
    cbPriceC: cbPriceC, premiumPct: premiumPct, parity: parity,
    yearsLeft: Math.round(yearsLeft * 100) / 100 };
}
function _capListedCbReviseFloorC(st, L, day) {
  var avg = _capListedCbAvgC(L, day);
  var netAssetsC = _capListedNetAssetsC();
  var bvpsC = netAssetsC != null && L.sharesTotal > 0
    ? Math.ceil(netAssetsC / L.sharesTotal) : 0;
  return { avg20C: avg.avg20C, avg1C: avg.avg1C, bvpsC: bvpsC,
    floorC: Math.max(avg.avg20C, avg.avg1C, bvpsC, CAP_LISTED_PARAMS.faceValueC + 1) };
}
function _capListedCbBondView(st, L, bond) {
  if (!bond) return null;
  var day = capDay();
  var stats = _capListedCbTriggerStats(L, bond);
  var year = _capListedCbYearIdx(bond, day);
  var mkt = _capListedCbMarketFigures(st, bond, day);
  var reviseFloor = _capListedCbReviseFloorC(st, L, day);
  var reviseEligible = !bond.redeemNoticeDay && day < bond.maturityDay
    && stats.bars >= 30 && stats.reviseCount >= CAP_LISTED_PARAMS.cbReviseCountDays
    && reviseFloor.floorC < bond.convPriceC
    && (!bond.lastReviseDay
      || day - bond.lastReviseDay >= CAP_LISTED_PARAMS.cbReviseCooldownDays);
  var redeemEligible = day >= bond.convertFromDay && !bond.redeemNoticeDay
    && stats.bars >= CAP_LISTED_PARAMS.cbRedeemWindowDays
    && stats.redeemCount >= CAP_LISTED_PARAMS.cbRedeemCountDays;
  var putEligible = day >= bond.maturityDay - 730 && day < bond.maturityDay
    && stats.bars >= CAP_LISTED_PARAMS.cbPutWindowDays
    && stats.putCount >= CAP_LISTED_PARAMS.cbPutWindowDays
    && bond.putUsedYear !== year;
  var nextCouponDay = bond.couponIdx < bond.termYears
    ? bond.day + (bond.couponIdx + 1) * 365 : 0;
  return { id: bond.id, day: bond.day, dateLabel: _capListedDateLabel(bond.day),
    amountYuan: bond.amountYuan, faceC: bond.faceC,
    termYears: bond.termYears, ratesPct: CAP_LISTED_CB_RATES[bond.termYears].slice(),
    convPriceC: bond.convPriceC, avg20C: bond.avg20C, avg1C: bond.avg1C,
    floorC: bond.floorC, purpose: bond.purpose,
    grossC: bond.grossC, feeC: bond.feeC, netC: bond.netC, netYuan: bond.netYuan,
    convertFromDay: bond.convertFromDay,
    convertFromDateLabel: _capListedDateLabel(bond.convertFromDay),
    maturityDay: bond.maturityDay,
    maturityDateLabel: _capListedDateLabel(bond.maturityDay),
    nextCouponDay: nextCouponDay,
    nextCouponDateLabel: nextCouponDay ? _capListedDateLabel(nextCouponDay) : '',
    couponIdx: bond.couponIdx, paidCouponC: bond.paidCouponC,
    owedCouponC: bond.owedCouponC,
    convertedFaceC: bond.convertedFaceC, convertedShares: bond.convertedShares,
    redeemedFaceC: bond.redeemedFaceC,
    redeemNoticeDay: bond.redeemNoticeDay, redeemDay: bond.redeemDay,
    redeemDateLabel: bond.redeemDay ? _capListedDateLabel(bond.redeemDay) : '',
    putUsedYear: bond.putUsedYear, maturityOwed: !!bond.maturityOwed,
    redeemOwed: !!bond.redeemOwed,
    priceC: mkt.priceC, convValueC: mkt.convValueC,
    pureBondValueC: mkt.pureBondValueC, cbPriceC: mkt.cbPriceC,
    premiumPct: mkt.premiumPct, parity: mkt.parity, yearsLeft: mkt.yearsLeft,
    holderOrigPct: bond.holderOrigPct, holderInstPct: bond.holderInstPct,
    holderPublicPct: bond.holderPublicPct,
    subscribeMultiple: bond.subscribeMultiple,
    allotRatePct: Math.round(100 / bond.subscribeMultiple * 100) / 100,
    rating: bond.rating, ratingOutlook: bond.ratingOutlook,
    proceedsUsedPct: bond.proceedsUsedPct,
    reviseCount: stats.reviseCount, reviseTimes: bond.reviseCount,
    reviseFloorC: reviseFloor.floorC, reviseBvpsC: reviseFloor.bvpsC,
    reviseEligible: reviseEligible,
    convSharesIfAll: Math.floor(bond.faceC / bond.convPriceC),
    redeemCount: stats.redeemCount, redeemBars: stats.bars,
    putCount: stats.putCount,
    canConvert: day >= bond.convertFromDay && day <= bond.maturityDay,
    redeemEligible: redeemEligible, putEligible: putEligible,
    status: bond.maturityOwed ? '到期未兑付'
      : bond.redeemOwed ? '强赎待兑付'
      : bond.redeemNoticeDay ? '已公告强赎'
      : day < bond.convertFromDay ? '存续期（未到转股期）' : '转股期' };
}
function _capListedCbPlanView(plan) {
  if (!plan) return null;
  var day = capDay();
  return { day: plan.day, dateLabel: _capListedDateLabel(plan.day),
    issueFromDay: plan.issueFromDay,
    issueFromDateLabel: _capListedDateLabel(plan.issueFromDay),
    expireDay: plan.expireDay, expireDateLabel: _capListedDateLabel(plan.expireDay),
    amountYuan: plan.amountYuan, termYears: plan.termYears,
    ratesPct: CAP_LISTED_CB_RATES[plan.termYears].slice(),
    convPriceC: plan.convPriceC, avg20C: plan.avg20C, avg1C: plan.avg1C,
    floorC: plan.floorC, purpose: plan.purpose,
    grossC: plan.grossC, feeC: plan.feeC, netC: plan.netC,
    stage: day < plan.issueFromDay ? '股东大会审议中'
      : day <= plan.expireDay ? '可发行' : '批文已到期' };
}
function _capListedCbHistView(st, L) {
  return (L.cbHist || []).slice().reverse().map(function (x) {
    var v = _capListedCbBondView(st, L, x);
    v.status = x.status; v.endDay = x.endDay;
    v.endDateLabel = _capListedDateLabel(x.endDay);
    delete v.canConvert; delete v.redeemEligible; delete v.putEligible;
    return v;
  });
}
function _capListedCbBlockReason(st, L, mode) {
  if (!_capListedIsListed(st)) return '公司还没挂牌上市，可转债要等上市之后';
  var day = capDay();
  if (day < L.listDay) return '还没到挂牌交易日（' + _capListedDateLabel(L.listDay) + '），可转债先等挂牌';
  if (_capListedIsHalted(L, day)) return '股票停牌中，可转债预案、发行与强赎公告都等复牌再办';
  var sens = _capListedSensitivePeriod();
  if (sens) return '正处' + sens.label + '披露前窗口期，窗口期内不能披露可转债预案、也不能实施发行';
  if (mode === 'propose') {
    if (L.cbPlan) return '上一套可转债方案已在' + _capListedDateLabel(L.cbPlan.day)
      + '披露，批文到' + _capListedDateLabel(L.cbPlan.expireDay)
      + '；这一套没走完，不能再发新方案';
    if ((L.cbBonds || []).length) return '上一期可转债还在存续（未转股面值 '
      + capMoneyC(_capListedCbOutstandingC(L)) + '），了结之前不能再发新一期';
    var avg = _capListedCbAvgC(L, day);
    if (!(avg.avg20C > 0)) return '挂牌后交易日还不够20个，募集说明书公告日前20个交易日均价算不出来，转股价下限没法核定，先等交易满20个交易日';
  }
  if (mode === 'execute') {
    if (!L.cbPlan) return '还没有生效的可转债方案：先经董事会审议并披露预案，才能发行';
    if (day < L.cbPlan.issueFromDay) return '预案还在股东大会审议中，'
      + _capListedDateLabel(L.cbPlan.issueFromDay) + '起才能发行';
    if (day > L.cbPlan.expireDay) return '批文已在'
      + _capListedDateLabel(L.cbPlan.expireDay) + '到期，不能再发行';
  }
  return '';
}
function _capListedCbAfterFigures(st, L, amountYuan, convPriceC, netYuan) {
  var totalBefore = L.sharesTotal;
  var convShares = Math.floor(amountYuan * 100 / convPriceC);
  var totalAfter = totalBefore + convShares;
  var founderShares = _capListedFounderShares(st);
  var fin = _capListedFin();
  var netAssetsC = _capListedNetAssetsC();
  var feeC = amountYuan * 100 - netYuan * 100;
  var cashBeforeC = (typeof capCompanyCashYuan === 'function'
    ? capCompanyCashYuan() : 0) * 100;
  return { sharesTotalBefore: totalBefore, convSharesIfAll: convShares,
    sharesTotalAfterIfAll: totalAfter,
    floatBefore: L.sharesFloat, floatAfterIfAll: L.sharesFloat + convShares,
    founderShares: founderShares,
    founderPctBefore: Math.round(_capListedNum(st.equityStruct.founderPct, 0) * 100) / 100,
    founderPctAfterIfAll: Math.round(founderShares / totalAfter * 10000) / 100,
    epsBeforeC: Math.round(fin.net12C / totalBefore * 100) / 100,
    epsAfterIfAllC: Math.round(fin.net12C / totalAfter * 100) / 100,
    bvpsBeforeC: netAssetsC != null
      ? Math.round(netAssetsC / totalBefore * 100) / 100 : null,
    bvpsAfterIssueC: netAssetsC != null
      ? Math.round((netAssetsC - feeC) / totalBefore * 100) / 100 : null,
    netAssetsC: netAssetsC, net12C: fin.net12C,
    anchorBeforeC: _capListedAnchorC(st),
    anchorAfterIfAllC: fin.net12C > 0
      ? Math.max(1, Math.round(fin.net12C * CAP_LISTED_PARAMS.anchorPE / totalAfter))
      : _capListedAnchorC(st),
    cashBeforeC: cashBeforeC, cashAfterC: cashBeforeC + netYuan * 100,
    liabBeforeC: _capListedCbOutstandingC(L),
    liabAfterC: _capListedCbOutstandingC(L) + amountYuan * 100 };
}
function _capListedCbCalc(st, L, input, calcOpts) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return { valid: false, reason: '先填发行规模、期限、转股价格与募资用途' };
  calcOpts = calcOpts || {};
  var day = capDay();
  var avg = calcOpts.benchmark
    ? calcOpts.benchmark : _capListedCbAvgC(L, day);
  var floorC = avg.floorC;
  var amountYuan = _capListedInputNum(input.amountYuan);
  var termYears = input.termYears == null ? 6 : _capListedInputNum(input.termYears);
  var convPriceC = input.convPriceC == null ? floorC
    : _capListedInputNum(input.convPriceC);
  var purpose = input.purpose == null ? '扩店' : input.purpose;
  if (!isFinite(amountYuan) || Math.floor(amountYuan) !== amountYuan
      || amountYuan < CAP_LISTED_PARAMS.cbMinYuan || amountYuan % 10000 !== 0)
    return { valid: false, reason: '发行规模要填 ¥100万起、按 ¥1万整数倍的金额' };
  if (!isFinite(termYears) || !CAP_LISTED_CB_RATES[termYears])
    return { valid: false, reason: '期限选 3 年、4 年、5 年或 6 年' };
  if (!isFinite(convPriceC) || Math.floor(convPriceC) !== convPriceC
      || !(convPriceC > 0))
    return { valid: false, reason: '转股价格要填正数（每股多少元）' };
  if (convPriceC <= CAP_LISTED_PARAMS.faceValueC)
    return { valid: false, reason: '初始转股价格不能低于每股面值 '
      + capPriceC(CAP_LISTED_PARAMS.faceValueC) + ' 元；股价跌到面值附近时先等股价回升再发可转债' };
  if (floorC > 0 && convPriceC < floorC)
    return { valid: false, reason: '初始转股价格不能低于募集说明书公告日前20个交易日均价 '
      + capPriceC(avg.avg20C) + ' 元与前1个交易日均价 ' + capPriceC(avg.avg1C)
      + ' 元中的较高者，即每股不低于 ' + capPriceC(floorC) + ' 元' };
  if (CAP_LISTED_PLACEMENT_PURPOSES.indexOf(purpose) < 0)
    return { valid: false, reason: '募资用途要选真实去向：扩店、中央厨房、偿债或补充流动资金' };
  var priceNowC = _capListedLastPriceC(st);
  var mktCapC = priceNowC * L.sharesTotal;
  var maxAmountYuan = Math.floor((mktCapC * CAP_LISTED_PARAMS.cbMaxMktCapPct / 100
    - _capListedCbOutstandingC(L)) / 100 / 10000) * 10000;
  var grossC = amountYuan * 100;
  var feeC = Math.round(grossC * CAP_LISTED_PARAMS.cbFeePct / 100);
  var netC = grossC - feeC;
  var netYuan = Math.round(netC / 100);
  var blockers = [], warnings = [];
  if (amountYuan > maxAmountYuan)
    blockers.push('发行规模超过上限：未转股余额不能超过发行前总市值的30%，即最多再发 '
      + capMoneyC(Math.max(0, maxAmountYuan) * 100) + '，这套方案超了');
  var pctSum = _capListedNum(st.equityStruct.publicPct, 0);
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    pctSum += Math.max(0, _capListedNum(st.equityStruct[kv[0]], 0));
  });
  if (pctSum > 100.01)
    blockers.push('股权登记对不上（各方持股合计超过 100%），先把股权账核清再发可转债');
  if (priceNowC > 0 && convPriceC > priceNowC * 1.3)
    warnings.push('转股价 ' + capPriceC(convPriceC) + ' 元比现价 ' + capPriceC(priceNowC)
      + ' 元高出三成多，股价不涨上去持有人不会转股，到期要真金白银兑付');
  var after = _capListedCbAfterFigures(st, L, amountYuan, convPriceC, netYuan);
  warnings = warnings.concat(_capListedPlacementControlNote({
    founderPctBefore: after.founderPctBefore,
    founderPctAfter: after.founderPctAfterIfAll }));
  return { valid: true, feasible: blockers.length === 0, blockers: blockers,
    warnings: warnings, amountYuan: amountYuan, termYears: termYears,
    ratesPct: CAP_LISTED_CB_RATES[termYears].slice(),
    convPriceC: convPriceC, avg20C: avg.avg20C, avg1C: avg.avg1C,
    floorC: floorC, purpose: purpose, grossC: grossC, feeC: feeC,
    netC: netC, netYuan: netYuan, priceNowC: priceNowC,
    mktCapC: mktCapC, maxAmountYuan: maxAmountYuan, after: after,
    issueFromDay: capAddTradingDays(day, CAP_LISTED_PARAMS.cbLeadTradingDays),
    expireDay: day + CAP_LISTED_PARAMS.cbValidDays };
}
function _capListedCbNote(c) {
  var a = c.after;
  return '发行 ' + c.termYears + ' 年期可转换公司债券 ' + capMoneyC(c.grossC)
    + '（未转股余额上限为发行前总市值的30%，最多 ' + capMoneyC(Math.max(0, c.maxAmountYuan) * 100)
    + '），票面利率逐年递增：' + _capListedCbRatesTxt(c.termYears)
    + '，每年付息一次、到期按面值加最后一期利息兑付；初始转股价 '
    + capPriceC(c.convPriceC) + ' 元/股（不低于募集说明书公告日前20个交易日均价 '
    + capPriceC(c.avg20C) + ' 元与前1个交易日均价 ' + capPriceC(c.avg1C)
    + ' 元中的较高者 ' + capPriceC(c.floorC) + ' 元）。募资扣承销保荐费 '
    + capMoneyC(c.feeC) + ' 后净额 ' + capMoneyC(c.netYuan * 100)
    + ' 进公司现金（现金 ' + capMoneyC(a.cashBeforeC) + '→' + capMoneyC(a.cashAfterC)
    + '），用途：' + c.purpose + '；债券面值记公司负债（债券负债 '
    + capMoneyC(a.liabBeforeC) + '→' + capMoneyC(a.liabAfterC)
    + '），净资产不因募资虚增，只因发行费用减少'
    + (a.bvpsBeforeC != null ? '，每股净资产 ' + capPriceC(a.bvpsBeforeC)
        + ' 元→' + capPriceC(a.bvpsAfterIssueC) + ' 元' : '')
    + '。主体与债项信用等级 AA-，控股股东提供连带责任保证担保。'
    + '发行结束满6个月后进入转股期，全部转股将新增 ' + a.convSharesIfAll.toLocaleString()
    + ' 股上市流通，总股本 ' + a.sharesTotalBefore.toLocaleString() + ' 股→'
    + a.sharesTotalAfterIfAll.toLocaleString() + ' 股，你的持股 '
    + a.founderShares.toLocaleString() + ' 股不动、占比 ' + a.founderPctBefore
    + '%→' + a.founderPctAfterIfAll + '%（被摊薄），每股收益 '
    + capPriceC(a.epsBeforeC) + ' 元→' + capPriceC(a.epsAfterIfAllC)
    + ' 元。转股期内股价连续30个交易日中至少15日收盘价不低于转股价130%，'
    + '公司可公告强赎；最后两个计息年度股价连续30个交易日收盘价低于转股价70%，'
    + '持有人可按面值加应计利息回售';
}
function capListedCbInfo() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { listed: false, plan: null, bond: null, hist: [],
      reason: '公司还没挂牌上市，可转债要等上市之后',
      note: '上市之后公司才能发行可转换公司债券募资' };
  capListedTick(); L = capListedNormalize(st);
  var day = capDay();
  var avg = _capListedCbAvgC(L, day);
  var block = _capListedCbBlockReason(st, L, 'propose');
  var execBlock = _capListedCbBlockReason(st, L, 'execute');
  var priceC = _capListedLastPriceC(st);
  var maxAmountYuan = Math.floor((priceC * L.sharesTotal
    * CAP_LISTED_PARAMS.cbMaxMktCapPct / 100
    - _capListedCbOutstandingC(L)) / 100 / 10000) * 10000;
  var suggestYuan = Math.max(CAP_LISTED_PARAMS.cbMinYuan,
    Math.min(Math.floor(priceC * L.sharesTotal * 0.10 / 100 / 10000) * 10000,
      Math.max(0, maxAmountYuan)));
  return { listed: true, code: L.code, sharesTotal: L.sharesTotal,
    sharesFloat: L.sharesFloat, priceC: priceC,
    cashC: (typeof capCompanyCashYuan === 'function' ? capCompanyCashYuan() : 0) * 100,
    founderShares: _capListedFounderShares(st),
    founderPct: Math.round(_capListedNum(st.equityStruct.founderPct, 0) * 100) / 100,
    avg20C: avg.avg20C, avg1C: avg.avg1C, floorC: avg.floorC,
    maxAmountYuan: maxAmountYuan,
    outstandingC: _capListedCbOutstandingC(L),
    purposes: CAP_LISTED_PLACEMENT_PURPOSES.slice(),
    terms: [3, 4, 5, 6],
    plan: _capListedCbPlanView(L.cbPlan),
    bond: (L.cbBonds && L.cbBonds.length)
      ? _capListedCbBondView(st, L, L.cbBonds[0]) : null,
    hist: _capListedCbHistView(st, L),
    canPropose: !block, blockReason: block,
    canExecute: !execBlock, execBlockReason: execBlock,
    suggest: { amountYuan: suggestYuan, termYears: 6,
      convPriceC: Math.max(avg.floorC, CAP_LISTED_PARAMS.faceValueC + 1),
      purpose: '扩店' },
    note: '初始转股价不低于募集说明书公告日前20个交易日均价与前1个交易日均价中的较高者，'
      + '票面利率逐年递增、每年付息，发行结束满6个月后可转股；募资净额进公司现金、'
      + '面值记负债，净资产不虚增。主体与债项信用等级 AA-，控股股东连带责任保证担保。'
      + '停牌与定期报告披露前窗口期不披露预案、不实施发行。全部转股后你的占比会被摊薄' };
}
function capListedCbPreview(input) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，可转债要等上市之后' };
  capListedTick(); L = capListedNormalize(st);
  var c = _capListedCbCalc(st, L, input);
  if (!c.valid) return { ok: false, reason: c.reason };
  c.ok = true;
  c.blockReason = _capListedCbBlockReason(st, L, 'propose');
  c.gateReason = '';
  if (typeof _capMajorGate === 'function') {
    var gate = _capMajorGate('equity', c.amountYuan, { probe: true });
    if (gate) c.gateReason = gate.reason;
  }
  c.note = _capListedCbNote(c)
    + (c.warnings.length ? '；注意：' + c.warnings.join('；') : '')
    + (c.blockers.length ? '；办不了：' + c.blockers.join('；') : '')
    + (c.blockReason ? '；眼下也不能披露：' + c.blockReason : '')
    + (c.gateReason ? '；大事那边还没过：' + c.gateReason : '');
  return c;
}
function capListedCbPropose(input, opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这套方案先不披露' };
  opts = opts || {};
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，可转债要等上市之后' };
  capListedTick(); L = capListedNormalize(st);
  var block = _capListedCbBlockReason(st, L, 'propose');
  if (block) return { ok: false, reason: block };
  var c = _capListedCbCalc(st, L, input);
  if (!c.valid) return { ok: false, reason: c.reason };
  if (!c.feasible) return { ok: false, reason: c.blockers.join('；') };
  if (typeof _capMajorGate === 'function') {
    var gate = _capMajorGate('equity', c.amountYuan, opts);
    if (gate) return gate; // 被拦零副作用：方案不落、公告不发
  }
  var day = capDay();
  L.cbPlan = { day: day, issueFromDay: c.issueFromDay, expireDay: c.expireDay,
    amountYuan: c.amountYuan, termYears: c.termYears,
    convPriceC: c.convPriceC, avg20C: c.avg20C, avg1C: c.avg1C,
    floorC: c.floorC, purpose: c.purpose,
    grossC: c.grossC, feeC: c.feeC, netC: c.netC };
  if (typeof _capConsumeMajor === 'function') _capConsumeMajor('equity', c.amountYuan);
  capListedDisclose('可转债', '行无疆公开发行可转换公司债券预案公告',
    '董事会审议通过公开发行可转换公司债券预案：发行规模 ' + capMoneyC(c.grossC)
    + '（未转股余额不超过发行前总市值的30%），期限 ' + c.termYears
    + ' 年，票面利率逐年递增：' + _capListedCbRatesTxt(c.termYears)
    + '，每年付息一次，到期按面值加最后一期利息兑付。初始转股价格 '
    + capPriceC(c.convPriceC) + ' 元/股，不低于募集说明书公告日前20个交易日交易均价 '
    + capPriceC(c.avg20C) + ' 元与前1个交易日交易均价 ' + capPriceC(c.avg1C)
    + ' 元中的较高者；发行实施时按当日下限复核，低于下限的自动上调。'
    + '募资扣承销保荐费后净额约 ' + capMoneyC(c.netYuan * 100) + '，募资用途为'
    + c.purpose + '，债券面值记公司负债，净资产不因募资虚增。'
    + '主体与债项信用等级 AA-，控股股东提供连带责任保证担保。'
    + '发行结束满6个月后进入转股期，全部转股将新增 '
    + c.after.convSharesIfAll.toLocaleString() + ' 股，创始人持股占比由 '
    + c.after.founderPctBefore + '% 摊薄到约 ' + c.after.founderPctAfterIfAll
    + '%，每股收益由 ' + capPriceC(c.after.epsBeforeC) + ' 元摊薄到约 '
    + capPriceC(c.after.epsAfterIfAllC) + ' 元。转股期内股价连续30个交易日中'
    + '至少15日收盘价不低于转股价130%，公司有权公告赎回；最后两个计息年度'
    + '股价连续30个交易日收盘价低于转股价70%，持有人有权按面值加应计利息回售。'
    + '预案尚需股东大会审议，批文有效期至' + _capListedDateLabel(c.expireDay) + '。',
    { shock: -0.01 });
  capEmit('cb-plan');
  return { ok: true, plan: _capListedCbPlanView(L.cbPlan), preview: c,
    reason: '可转债预案已披露：' + _capListedCbNote(c)
      + '。股东大会审议后约10个交易日可发行（'
      + _capListedDateLabel(c.issueFromDay) + '起），批文到'
      + _capListedDateLabel(c.expireDay) + '；预案一披露，市场先按潜在摊薄定价' };
}
function _capListedCbExecCalc(st, L) {
  var plan = L.cbPlan, day = capDay();
  var avg = _capListedCbAvgC(L, day);
  var finalConvC = Math.max(plan.convPriceC, avg.floorC);
  var c = _capListedCbCalc(st, L, { amountYuan: plan.amountYuan,
    termYears: plan.termYears, convPriceC: finalConvC, purpose: plan.purpose },
    { benchmark: avg });
  if (c.valid) {
    c.planConvPriceC = plan.convPriceC;
    c.convAdjusted = finalConvC > plan.convPriceC;
  }
  return c;
}
function capListedCbExecPreview() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，可转债要等上市之后' };
  capListedTick(); L = capListedNormalize(st);
  var block = _capListedCbBlockReason(st, L, 'execute');
  if (block) return { ok: false, reason: block };
  var c = _capListedCbExecCalc(st, L);
  if (!c.valid) return { ok: false, reason: c.reason };
  c.ok = true;
  c.gateReason = '';
  if (typeof _capFounderGate === 'function') {
    var gate = _capFounderGate('equity', c.amountYuan, { probe: true });
    if (gate) c.gateReason = gate.reason;
  }
  c.note = '发行预览：' + _capListedCbNote(c)
    + (c.convAdjusted ? '；预案转股价 ' + capPriceC(c.planConvPriceC)
        + ' 元已低于发行时下限，初始转股价上调到 ' + capPriceC(c.convPriceC) + ' 元' : '')
    + (c.warnings.length ? '；注意：' + c.warnings.join('；') : '')
    + (c.blockers.length ? '；办不了：' + c.blockers.join('；') : '')
    + (c.gateReason ? '；大事那边还没过：' + c.gateReason : '');
  return c;
}
function capListedCbExecute(opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这次发行先不办' };
  opts = opts || {};
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，不能发行可转债' };
  capListedTick(); L = capListedNormalize(st);
  var block = _capListedCbBlockReason(st, L, 'execute');
  if (block) return { ok: false, reason: block };
  var plan = L.cbPlan, day = capDay();
  var c = _capListedCbExecCalc(st, L);
  if (!c.valid) return { ok: false, reason: c.reason };
  if (!c.feasible) return { ok: false, reason: c.blockers.join('；') };
  if (typeof _capFounderGate === 'function') {
    var gate = _capFounderGate('equity', c.amountYuan, opts);
    if (gate) return gate;
  }
  var earned = false;
  try {
    earned = (typeof _capCompanyEarnYuan === 'function')
      ? _capCompanyEarnYuan(c.netYuan, '可转债募资到账（已扣承销保荐费）')
      : !!(GAME.mut.money.earn(c.netYuan, '可转债募资到账（已扣承销保荐费）'));
  } catch (e) { earned = false; }
  if (!earned) {
    if (typeof governanceMajorGateRollback === 'function')
      governanceMajorGateRollback(opts);
    return { ok: false, reason: '募资款没能进公司账户，这次发行整笔停下，方案与负债一分不动' };
  }
  if (typeof governanceMajorGateCommit === 'function')
    governanceMajorGateCommit(opts);
  var bond = { id: 'CB' + day + '-' + (++L.seq), day: day,
    amountYuan: c.amountYuan, termYears: c.termYears,
    convPriceC: c.convPriceC, avg20C: c.avg20C, avg1C: c.avg1C,
    floorC: c.floorC, purpose: c.purpose, grossC: c.grossC, feeC: c.feeC,
    netC: c.netC, netYuan: c.netYuan, faceC: c.grossC,
    convertFromDay: day + CAP_LISTED_PARAMS.cbConvertFromDays,
    maturityDay: day + c.termYears * 365, couponIdx: 0,
    convertedFaceC: 0, convertedShares: 0, convertedReserveC: 0,
    redeemedFaceC: 0, paidCouponC: 0, owedCouponC: 0,
    redeemNoticeDay: 0, redeemDay: 0, putUsedYear: 0,
    maturityOwed: false, redeemOwed: false,
    /* 配售结构：转股价相对现价越低、规模相对市值越小，认购越踊跃；
     * 原股东优先配售占大头，余下机构与公众网上申购 */
    subscribeMultiple: _capClamp(Math.round(36
      * (c.priceNowC > 0 ? c.priceNowC / c.convPriceC : 1)
      * (c.maxAmountYuan > 0 ? Math.sqrt(c.maxAmountYuan / c.amountYuan) : 1)), 2, 220),
    holderOrigPct: 0, holderInstPct: 0, holderPublicPct: 0,
    rating: 'AA-', ratingOutlook: '稳定', ratingReviewIdx: 0,
    proceedsUsedPct: 0, lastUseReportDay: day,
    reviseCount: 0, lastReviseDay: 0, redeemWarnDay: 0, putWarnDay: 0,
    lastAutoConvertDay: day + CAP_LISTED_PARAMS.cbConvertFromDays };
  bond.holderOrigPct = _capClamp(Math.round(38 + 24 / Math.sqrt(bond.subscribeMultiple)), 30, 65);
  bond.holderInstPct = _capClamp(Math.round(34 - 10 / Math.sqrt(bond.subscribeMultiple)), 15, 45);
  bond.holderPublicPct = 100 - bond.holderOrigPct - bond.holderInstPct;
  if (!Array.isArray(L.cbBonds)) L.cbBonds = [];
  L.cbBonds.push(bond);
  L.cbPlan = null;
  _capListedCbSyncLiab(st, L);
  var eq = st.equityStruct;
  if (!Array.isArray(eq.history)) eq.history = [];
  eq.history.push({ day: day, kind: '可转债发行',
    note: '发行 ' + c.termYears + ' 年期可转债 ' + capMoneyC(c.grossC)
      + '，转股价 ' + capPriceC(c.convPriceC) + ' 元，募资净额 '
      + capMoneyC(c.netYuan * 100) + ' 用于' + c.purpose
      + '，面值记公司负债，' + _capListedDateLabel(bond.convertFromDay) + '起可转股' });
  if (eq.history.length > 200) eq.history.splice(0, eq.history.length - 200);
  try { _capLedger(st, 'company', '可转债募资', c.netYuan * 100,
    '发行 ' + c.termYears + ' 年期可转换公司债券 ' + capMoneyC(c.grossC)
    + '，扣承销保荐费 ' + capMoneyC(c.feeC) + '，净额到账用于' + c.purpose
    + '，面值记债券负债', L.code); } catch (e) {}
  capListedDisclose('可转债', '行无疆公开发行可转换公司债券发行公告',
    '可转债发行完成：发行规模 ' + capMoneyC(c.grossC) + '，期限 ' + c.termYears
    + ' 年，票面利率逐年递增：' + _capListedCbRatesTxt(c.termYears)
    + '，每年付息一次，到期日 ' + _capListedDateLabel(bond.maturityDay)
    + '按面值加最后一期利息兑付。初始转股价格 ' + capPriceC(c.convPriceC)
    + ' 元/股，不低于募集说明书公告日前20个交易日交易均价 ' + capPriceC(c.avg20C)
    + ' 元与前1个交易日交易均价 ' + capPriceC(c.avg1C) + ' 元中的较高者'
    + (c.convAdjusted ? '（预案转股价 ' + capPriceC(c.planConvPriceC)
        + ' 元低于发行时下限，已上调到下限）' : '')
    + '。募资总额 ' + capMoneyC(c.grossC) + '，扣承销保荐费 ' + capMoneyC(c.feeC)
    + '，募资净额 ' + capMoneyC(c.netYuan * 100) + ' 已进公司账户，用于'
    + c.purpose + '；债券面值记公司负债，净资产不因募资虚增。'
    + '主体与债项信用等级 AA-，控股股东提供连带责任保证担保。'
    + '本次发行认购倍数约 ' + bond.subscribeMultiple + ' 倍，网上中签率约 '
    + (Math.round(100 / bond.subscribeMultiple * 100) / 100)
    + '%；持有人结构：原股东优先配售 ' + bond.holderOrigPct + '%、机构投资者 '
    + bond.holderInstPct + '%、公众投资者 ' + bond.holderPublicPct
    + '%，募集资金进专户、按用途进度披露使用情况。转股期自'
    + _capListedDateLabel(bond.convertFromDay) + '起，全部转股将新增 '
    + c.after.convSharesIfAll.toLocaleString() + ' 股上市流通，创始人占比由 '
    + c.after.founderPctBefore + '% 摊薄到约 ' + c.after.founderPctAfterIfAll + '%。',
    { shock: -0.005 });
  capEmit('cb-issue');
  return { ok: true, bond: _capListedCbBondView(st, L, bond),
    amountYuan: c.amountYuan, termYears: c.termYears,
    convPriceC: c.convPriceC, planConvPriceC: c.planConvPriceC,
    convAdjusted: c.convAdjusted, grossC: c.grossC, feeC: c.feeC,
    netC: c.netC, netYuan: c.netYuan, purpose: c.purpose,
    cashYuan: (typeof capCompanyCashYuan === 'function') ? capCompanyCashYuan() : null,
    bondLiabC: st.accounts.corp.bondLiabC,
    sharesTotal: L.sharesTotal, sharesFloat: L.sharesFloat,
    founderPct: c.after.founderPctBefore,
    reason: '可转债发行完成：' + capMoneyC(c.grossC) + '、' + c.termYears
      + ' 年期，转股价 ' + capPriceC(c.convPriceC) + ' 元，募资净额 '
      + capMoneyC(c.netYuan * 100) + ' 已进公司现金（承销保荐费 '
      + capMoneyC(c.feeC) + ' 已扣除），用于' + c.purpose
      + '；面值记公司负债，净资产不虚增。'
      + _capListedDateLabel(bond.convertFromDay) + '起持有人可转股，全部转股你的占比 '
      + c.after.founderPctBefore + '%→' + c.after.founderPctAfterIfAll + '%' };
}
function _capListedCbFinalizePlan(st, L, status, endDay, shock) {
  var plan = L.cbPlan;
  if (!plan) return null;
  var rec = { id: 'CBP' + plan.day + '-' + (++L.seq), day: plan.day,
    endDay: endDay, status: status, amountYuan: plan.amountYuan,
    termYears: plan.termYears, convPriceC: plan.convPriceC,
    avg20C: plan.avg20C, avg1C: plan.avg1C, floorC: plan.floorC,
    purpose: plan.purpose, grossC: plan.grossC, feeC: plan.feeC,
    netC: plan.netC, netYuan: 0, faceC: 0, couponIdx: 0,
    convertedFaceC: 0, convertedShares: 0, convertedReserveC: 0,
    redeemedFaceC: 0, paidCouponC: 0, owedCouponC: 0,
    redeemNoticeDay: 0, redeemDay: 0, putUsedYear: 0 };
  if (!Array.isArray(L.cbHist)) L.cbHist = [];
  L.cbHist.push(rec);
  if (L.cbHist.length > CAP_LISTED_PARAMS.cbHistCap)
    L.cbHist.splice(0, L.cbHist.length - CAP_LISTED_PARAMS.cbHistCap);
  L.cbPlan = null;
  capListedDisclose('可转债',
    status === '期限届满未实施' ? '行无疆可转换公司债券批文到期终止公告'
      : '行无疆可转换公司债券终止公告',
    '原可转债方案（发行 ' + capMoneyC(plan.grossC) + '、' + plan.termYears
    + ' 年期，转股价 ' + capPriceC(plan.convPriceC) + ' 元，募资用于' + plan.purpose + '）'
    + (status === '期限届满未实施'
      ? '批文已于' + _capListedDateLabel(plan.expireDay) + '到期仍未发行，经董事会审议终止实施'
      : '经董事会审议终止实施')
    + '，总股本、公司现金与负债一分不动。之后可以再披露新方案。',
    { shock: shock, day: Math.min(endDay, capDay()) });
  capEmit('cb-cancel');
  return rec;
}
function capListedCbCancel(opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这套方案先不终止' };
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，没有可转债方案可终止' };
  capListedTick(); L = capListedNormalize(st);
  if (!L.cbPlan) return { ok: false, reason: '眼下没有在途的可转债方案' };
  if (_capListedIsHalted(L, capDay()))
    return { ok: false, reason: '股票停牌中，终止公告等复牌再发' };
  var sens = _capListedSensitivePeriod();
  if (sens) return { ok: false, reason: '正处' + sens.label
    + '披露前窗口期，终止公告等定期报告披露后再发' };
  var rec = _capListedCbFinalizePlan(st, L, '终止实施', capDay(), 0.005);
  return { ok: true, hist: _capListedCbHistView(st, L)[0],
    reason: '可转债方案已终止并公告，总股本、现金与负债一分不动，之后可以再披露新方案' };
}
function _capListedCbSpendYuan(yuan, why) {
  try {
    return (typeof _capCompanySpendYuan === 'function')
      ? _capCompanySpendYuan(yuan, why)
      : !!(GAME.mut.money.spend(yuan, why));
  } catch (e) { return false; }
}
function _capListedCbCashYuan() {
  return (typeof capCompanyCashYuan === 'function') ? capCompanyCashYuan() : 0;
}
/* 转股落账单一出口：总股本/流通/注册资本/公积/各方占比一次改完，
 * EPS 与基本面锚随后都读新总股本，不另算一笔。创始人股数与
 * 成本批次不动。调用前须已把不足一股的现金兑付处理完。 */
function _capListedCbApplyConversion(st, L, bond, amountC, shares, residualC) {
  var eq = st.equityStruct, totalBefore = L.sharesTotal;
  var holderShares = {}, othersShares = 0;
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    holderShares[kv[0]] = Math.round(totalBefore
      * _capClamp(_capListedNum(eq[kv[0]], 0), 0, 100) / 100);
    othersShares += holderShares[kv[0]];
  });
  var publicSharesBefore = Math.max(0, totalBefore - othersShares);
  var founderBefore = _capListedFounderShares(st);
  var founderPctBefore = Math.round(_capListedNum(eq.founderPct, 0) * 100) / 100;
  var fin = _capListedFin();
  var epsBeforeC = Math.round(fin.net12C / totalBefore * 100) / 100;
  var anchorBeforeC = _capListedAnchorC(st);
  var reserveBeforeC = L.capitalReserveC || 0;
  var reserveAddC = Math.max(0, amountC - residualC
    - shares * CAP_LISTED_PARAMS.faceValueC);
  var totalAfter = totalBefore + shares;
  L.sharesTotal = totalAfter;
  L.sharesFloat = Math.min(totalAfter, L.sharesFloat + shares);
  L.sharesOld = totalAfter - L.newShares;
  eq.regCapitalC = _capListedInt(eq.regCapitalC, 0)
    + shares * CAP_LISTED_PARAMS.faceValueC;
  L.capitalReserveC = reserveBeforeC + reserveAddC;
  holderShares.bondholderPct = (holderShares.bondholderPct || 0) + shares;
  CAP_LISTED_EQUITY_KEYS.forEach(function (kv) {
    eq[kv[0]] = Math.round(holderShares[kv[0]] / totalAfter * 10000000000) / 100000000;
  });
  eq.publicPct = Math.round(publicSharesBefore / totalAfter * 10000000000) / 100000000;
  bond.faceC -= amountC;
  bond.convertedFaceC += amountC;
  bond.convertedShares += shares;
  bond.convertedReserveC += reserveAddC;
  _capListedCbSyncLiab(st, L);
  return { sharesTotalBefore: totalBefore, sharesTotalAfter: totalAfter,
    floatAfter: L.sharesFloat, founderShares: founderBefore,
    founderPctBefore: founderPctBefore,
    founderPctAfter: Math.round(founderBefore / totalAfter * 10000) / 100,
    epsBeforeC: epsBeforeC,
    epsAfterC: Math.round(fin.net12C / totalAfter * 100) / 100,
    anchorBeforeC: anchorBeforeC, anchorAfterC: _capListedAnchorC(st),
    reserveBeforeC: reserveBeforeC, reserveAfterC: L.capitalReserveC,
    reserveAddC: reserveAddC };
}
function _capListedCbFinalizeBond(st, L, bond, status, endDay) {
  L.cbBonds = (L.cbBonds || []).filter(function (x) { return x !== bond; });
  var rec = { id: bond.id, day: bond.day, endDay: endDay, status: status,
    amountYuan: bond.amountYuan, termYears: bond.termYears,
    convPriceC: bond.convPriceC, avg20C: bond.avg20C, avg1C: bond.avg1C,
    floorC: bond.floorC, purpose: bond.purpose, grossC: bond.grossC,
    feeC: bond.feeC, netC: bond.netC, netYuan: bond.netYuan, faceC: 0,
    couponIdx: bond.couponIdx, convertedFaceC: bond.convertedFaceC,
    convertedShares: bond.convertedShares,
    convertedReserveC: bond.convertedReserveC,
    redeemedFaceC: bond.redeemedFaceC, paidCouponC: bond.paidCouponC,
    owedCouponC: bond.owedCouponC, redeemNoticeDay: bond.redeemNoticeDay,
    redeemDay: bond.redeemDay, putUsedYear: bond.putUsedYear,
    holderOrigPct: bond.holderOrigPct, holderInstPct: bond.holderInstPct,
    holderPublicPct: bond.holderPublicPct,
    subscribeMultiple: bond.subscribeMultiple,
    rating: bond.rating, ratingOutlook: bond.ratingOutlook,
    ratingReviewIdx: bond.ratingReviewIdx,
    proceedsUsedPct: bond.proceedsUsedPct,
    lastUseReportDay: bond.lastUseReportDay,
    reviseCount: bond.reviseCount, lastReviseDay: bond.lastReviseDay,
    redeemWarnDay: bond.redeemWarnDay, putWarnDay: bond.putWarnDay,
    lastAutoConvertDay: bond.lastAutoConvertDay };
  if (!Array.isArray(L.cbHist)) L.cbHist = [];
  L.cbHist.push(rec);
  if (L.cbHist.length > CAP_LISTED_PARAMS.cbHistCap)
    L.cbHist.splice(0, L.cbHist.length - CAP_LISTED_PARAMS.cbHistCap);
  _capListedCbSyncLiab(st, L);
  return rec;
}
function capListedCbConvert(amountYuan, opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这次转股先不办' };
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，没有可转债可转股' };
  capListedTick(); L = capListedNormalize(st);
  var bond = (L.cbBonds || [])[0];
  if (!bond) return { ok: false, reason: '眼下没有存续的可转债' };
  var day = capDay();
  if (_capListedIsHalted(L, day))
    return { ok: false, reason: '股票停牌中，转股股份没法上市流通，等复牌再转' };
  if (day < bond.convertFromDay)
    return { ok: false, reason: '还没到转股期：发行结束满6个月后（'
      + _capListedDateLabel(bond.convertFromDay) + '起）持有人才能转股' };
  if (day > bond.maturityDay)
    return { ok: false, reason: '可转债已在' + _capListedDateLabel(bond.maturityDay)
      + '到期，不能再转股，等到期兑付' };
  amountYuan = _capListedInputNum(amountYuan);
  if (!isFinite(amountYuan) || Math.floor(amountYuan) !== amountYuan
      || amountYuan < 100 || amountYuan % 100 !== 0)
    return { ok: false, reason: '转股面值要填 ¥100 整数倍的正数' };
  var amountC = amountYuan * 100;
  if (amountC > bond.faceC)
    return { ok: false, reason: '未转股面值只剩 ' + capMoneyC(bond.faceC)
      + '，转股面值不能超过这个数' };
  var shares = Math.floor(amountC / bond.convPriceC);
  if (!(shares > 0))
    return { ok: false, reason: '按转股价 ' + capPriceC(bond.convPriceC)
      + ' 元算，这点面值还换不到 1 股，多转一点' };
  var residualC = amountC - shares * bond.convPriceC;
  var residualYuan = Math.round(residualC / 100);
  if (residualYuan > 0) {
    if (_capListedCbCashYuan() < residualYuan)
      return { ok: false, reason: '不足一股的面值要现金兑付 '
        + capMoneyC(residualYuan * 100) + '，公司现金不够，这次转股整笔停下' };
    if (!_capListedCbSpendYuan(residualYuan, '可转债转股不足一股面值现金兑付'))
      return { ok: false, reason: '现金兑付没划出去，这次转股整笔停下，股本与债券一分不动' };
  }
  var lotsBefore = JSON.stringify(L.costLots || []);
  var a = _capListedCbApplyConversion(st, L, bond, amountC, shares, residualYuan * 100);
  var done = bond.faceC <= 0;
  if (done) _capListedCbFinalizeBond(st, L, bond, '全部转股', day);
  var eq = st.equityStruct;
  if (!Array.isArray(eq.history)) eq.history = [];
  eq.history.push({ day: day, kind: '可转债转股',
    note: '面值 ' + capMoneyC(amountC) + ' 按转股价 ' + capPriceC(bond.convPriceC)
      + ' 元转成 ' + shares.toLocaleString() + ' 股上市流通，总股本 '
      + a.sharesTotalBefore.toLocaleString() + ' 股→' + a.sharesTotalAfter.toLocaleString()
      + ' 股，创始人占比 ' + a.founderPctBefore + '%→' + a.founderPctAfter + '%' });
  if (eq.history.length > 200) eq.history.splice(0, eq.history.length - 200);
  capListedDisclose('可转债', '行无疆可转换公司债券转股公告',
    '持有人将面值 ' + capMoneyC(amountC) + ' 的可转债按转股价格 '
    + capPriceC(bond.convPriceC) + ' 元/股转成 ' + shares.toLocaleString()
    + ' 股，新增股份上市流通'
    + (residualYuan > 0 ? '，不足一股的面值 ' + capMoneyC(residualYuan * 100)
        + ' 已现金兑付' : '')
    + '。总股本由 ' + a.sharesTotalBefore.toLocaleString() + ' 股增至 '
    + a.sharesTotalAfter.toLocaleString() + ' 股，流通股增至 '
    + a.floatAfter.toLocaleString() + ' 股，注册资本相应增加，溢价部分计入资本公积；'
    + '未转股面值剩 ' + capMoneyC(Math.max(0, bond.faceC)) + '，债券负债同步减少。'
    + '每股收益由 ' + capPriceC(a.epsBeforeC) + ' 元摊薄到 ' + capPriceC(a.epsAfterC)
    + ' 元；创始人持股 ' + a.founderShares.toLocaleString() + ' 股不动，占比由 '
    + a.founderPctBefore + '% 变为 ' + a.founderPctAfter + '%。',
    { shock: -0.005 });
  capEmit('cb-convert');
  var control = _capListedPlacementControlNote(a);
  return { ok: true, amountYuan: amountYuan, shares: shares,
    convPriceC: bond.convPriceC, residualYuan: residualYuan,
    faceAfterC: Math.max(0, bond.faceC), done: done,
    sharesTotalBefore: a.sharesTotalBefore, sharesTotalAfter: a.sharesTotalAfter,
    floatAfter: a.floatAfter, founderShares: a.founderShares,
    founderPctBefore: a.founderPctBefore, founderPctAfter: a.founderPctAfter,
    epsBeforeC: a.epsBeforeC, epsAfterC: a.epsAfterC,
    anchorBeforeC: a.anchorBeforeC, anchorAfterC: a.anchorAfterC,
    capitalReserveBeforeC: a.reserveBeforeC,
    capitalReserveAfterC: a.reserveAfterC,
    bondLiabC: st.accounts.corp.bondLiabC,
    costLotsUnchanged: JSON.stringify(L.costLots || []) === lotsBefore,
    reason: '转股完成：面值 ' + capMoneyC(amountC) + ' 转成 ' + shares.toLocaleString()
      + ' 股上市流通，总股本增至 ' + a.sharesTotalAfter.toLocaleString()
      + ' 股，你的持股不动、占比 ' + a.founderPctBefore + '%→' + a.founderPctAfter + '%'
      + (control.length ? '（' + control.join('；') + '）' : '')
      + '，每股收益 ' + capPriceC(a.epsBeforeC) + ' 元→' + capPriceC(a.epsAfterC)
      + ' 元，未转股面值剩 ' + capMoneyC(Math.max(0, bond.faceC)) };
}
function capListedCbRedeemNotice(opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，强赎公告先不发' };
  opts = opts || {};
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，没有可转债可强赎' };
  capListedTick(); L = capListedNormalize(st);
  var bond = (L.cbBonds || [])[0];
  if (!bond) return { ok: false, reason: '眼下没有存续的可转债' };
  var day = capDay();
  if (_capListedIsHalted(L, day))
    return { ok: false, reason: '股票停牌中，强赎公告等复牌再发' };
  var sens = _capListedSensitivePeriod();
  if (sens) return { ok: false, reason: '正处' + sens.label
    + '披露前窗口期，强赎公告等定期报告披露后再发' };
  if (bond.redeemNoticeDay)
    return { ok: false, reason: '强赎公告已在' + _capListedDateLabel(bond.redeemNoticeDay)
      + '披露，赎回登记日 ' + _capListedDateLabel(bond.redeemDay) + '，不用重复公告' };
  var view = _capListedCbBondView(st, L, bond);
  if (!view.redeemEligible)
    return { ok: false, reason: '还没触发强赎条款：转股期内股价连续30个交易日中至少15日'
      + '收盘价不低于转股价130%（' + capPriceC(Math.round(bond.convPriceC * 1.3))
      + ' 元）才能公告赎回，眼下近30个交易日里达标 ' + view.redeemCount + ' 日' };
  if (typeof _capFounderGate === 'function') {
    var gate = _capFounderGate('equity', Math.ceil(bond.faceC / 100), opts);
    if (gate) return gate;
  }
  bond.redeemNoticeDay = day;
  bond.redeemDay = capAddTradingDays(day, CAP_LISTED_PARAMS.cbRedeemNoticeTradingDays);
  capListedDisclose('可转债', '行无疆提前赎回可转换公司债券公告',
    '公司股票在转股期内连续30个交易日中已有 ' + view.redeemCount
    + ' 个交易日收盘价不低于转股价格 ' + capPriceC(bond.convPriceC)
    + ' 元的130%（' + capPriceC(Math.round(bond.convPriceC * 1.3))
    + ' 元），触发有条件赎回条款。董事会决定行使提前赎回权：赎回登记日 '
    + _capListedDateLabel(bond.redeemDay) + '，未转股面值 ' + capMoneyC(bond.faceC)
    + '；登记日收盘价高于转股价的，持有人转股了结，登记日仍未转股的按面值加'
    + '应计利息赎回。持有人请在登记日前决定转股还是等赎回。',
    { shock: -0.01 });
  capEmit('cb-redeem-notice');
  return { ok: true, redeemCount: view.redeemCount,
    redeemDay: bond.redeemDay,
    redeemDateLabel: _capListedDateLabel(bond.redeemDay),
    faceC: bond.faceC, convPriceC: bond.convPriceC,
    reason: '强赎公告已披露：近30个交易日达标 ' + view.redeemCount
      + ' 日，赎回登记日 ' + _capListedDateLabel(bond.redeemDay)
      + '；登记日股价高于转股价 ' + capPriceC(bond.convPriceC)
      + ' 元持有人就转股了结（你的占比会被摊薄），否则公司按面值加应计利息赎回 '
      + capMoneyC(bond.faceC) };
}
/* 下修转股价格：股价连续30个交易日中至少15日收盘价低于转股价
 * 85%，董事会可提议下修、股东大会审议通过后生效；下修后的转股
 * 价格不低于股东大会前20/1个交易日均价与最近一期每股净资产
 * 中的最高者。下修让转股更容易、回售压力减轻，但全部转股新增
 * 股数变多、创始人摊薄加重，明说。两次下修至少间隔6个月。 */
function capListedCbReviseDown(newPriceC, opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，下修先不办' };
  opts = opts || {};
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，没有可转债可下修' };
  capListedTick(); L = capListedNormalize(st);
  var bond = (L.cbBonds || [])[0];
  if (!bond) return { ok: false, reason: '眼下没有存续的可转债' };
  var day = capDay();
  if (_capListedIsHalted(L, day))
    return { ok: false, reason: '股票停牌中，下修公告等复牌再发' };
  var sens = _capListedSensitivePeriod();
  if (sens) return { ok: false, reason: '正处' + sens.label
    + '披露前窗口期，下修公告等定期报告披露后再发' };
  var view = _capListedCbBondView(st, L, bond);
  if (!view.reviseEligible)
    return { ok: false, reason: '还没触发下修条款：股价连续30个交易日中至少15日'
      + '收盘价低于转股价85%（' + capPriceC(Math.round(bond.convPriceC * 0.85))
      + ' 元）董事会才能提议下修，眼下近30个交易日里达标 ' + view.reviseCount + ' 日'
      + (bond.lastReviseDay && day - bond.lastReviseDay < CAP_LISTED_PARAMS.cbReviseCooldownDays
        ? '，且距上次下修还不到6个月' : '')
      + (view.reviseFloorC >= bond.convPriceC
        ? '，且下修底线 ' + capPriceC(view.reviseFloorC) + ' 元已不低于现转股价，下修空间没了' : '') };
  var floor = _capListedCbReviseFloorC(st, L, day);
  var targetC = newPriceC == null ? floor.floorC : _capListedInputNum(newPriceC);
  if (!isFinite(targetC) || Math.floor(targetC) !== targetC || !(targetC > 0))
    return { ok: false, reason: '下修后的转股价格要填正数（每股多少元）' };
  if (targetC >= bond.convPriceC)
    return { ok: false, reason: '下修后的转股价格要低于现转股价 '
      + capPriceC(bond.convPriceC) + ' 元' };
  if (targetC < floor.floorC)
    return { ok: false, reason: '下修后的转股价格不能低于股东大会前20个交易日均价 '
      + capPriceC(floor.avg20C) + ' 元、前1个交易日均价 ' + capPriceC(floor.avg1C)
      + ' 元与最近一期每股净资产 ' + capPriceC(floor.bvpsC)
      + ' 元中的最高者，即每股不低于 ' + capPriceC(floor.floorC) + ' 元' };
  if (typeof _capFounderGate === 'function') {
    var gate = _capFounderGate('equity', Math.ceil(bond.faceC / 100), opts);
    if (gate) return gate;
  }
  var oldC = bond.convPriceC;
  var sharesBefore = Math.floor(bond.faceC / oldC);
  bond.convPriceC = targetC;
  bond.reviseCount = (bond.reviseCount || 0) + 1;
  bond.lastReviseDay = day;
  bond.putWarnDay = 0; // 下修后回售触发重新计数提示
  var sharesAfter = Math.floor(bond.faceC / targetC);
  var founderShares = _capListedFounderShares(st);
  var founderPctAfter = Math.round(founderShares
    / (L.sharesTotal + sharesAfter) * 10000) / 100;
  capListedDisclose('可转债', '行无疆向下修正可转换公司债券转股价格公告',
    '公司股票连续30个交易日中已有 ' + view.reviseCount
    + ' 个交易日收盘价低于转股价格 ' + capPriceC(oldC) + ' 元的85%，触发转股价格'
    + '向下修正条款。董事会提议、股东大会审议通过：转股价格由 ' + capPriceC(oldC)
    + ' 元/股下修为 ' + capPriceC(targetC) + ' 元/股，不低于股东大会前20个交易日均价 '
    + capPriceC(floor.avg20C) + ' 元、前1个交易日均价 ' + capPriceC(floor.avg1C)
    + ' 元与最近一期每股净资产 ' + capPriceC(floor.bvpsC) + ' 元中的最高者。'
    + '下修后未转股面值 ' + capMoneyC(bond.faceC) + ' 全部转股将新增 '
    + sharesAfter.toLocaleString() + ' 股（下修前 ' + sharesBefore.toLocaleString()
    + ' 股），创始人占比全部转股后约摊薄到 ' + founderPctAfter
    + '%；持有人转股意愿增强，回售压力减轻。这是本期可转债第 '
    + bond.reviseCount + ' 次下修。',
    { shock: -0.005 });
  capEmit('cb-revise');
  return { ok: true, oldConvPriceC: oldC, convPriceC: targetC,
    floorC: floor.floorC, reviseCount: view.reviseCount,
    reviseTimes: bond.reviseCount, sharesIfAllBefore: sharesBefore,
    sharesIfAllAfter: sharesAfter, founderPctAfterIfAll: founderPctAfter,
    reason: '转股价已下修：' + capPriceC(oldC) + ' 元→' + capPriceC(targetC)
      + ' 元，全部转股新增股份 ' + sharesBefore.toLocaleString() + ' 股→'
      + sharesAfter.toLocaleString() + ' 股，你的占比全部转股后约 '
      + founderPctAfter + '%；持有人转股意愿增强、回售压力减轻' };
}
function capListedCbPut(amountYuan, opts) {
  var st = capState(), L = capListedNormalize(st);
  if (opts != null && (typeof opts !== 'object' || Array.isArray(opts)))
    return { ok: false, reason: '确认方式不对，这次回售先不办' };
  if (!_capListedIsListed(st))
    return { ok: false, reason: '公司还没挂牌上市，没有可转债可回售' };
  capListedTick(); L = capListedNormalize(st);
  var bond = (L.cbBonds || [])[0];
  if (!bond) return { ok: false, reason: '眼下没有存续的可转债' };
  var day = capDay();
  var view = _capListedCbBondView(st, L, bond);
  if (!view.putEligible)
    return { ok: false, reason: '还没触发回售条款：最后两个计息年度股价连续30个交易日'
      + '收盘价低于转股价70%（' + capPriceC(Math.round(bond.convPriceC * 0.7))
      + ' 元），持有人才能按面值加应计利息回售，眼下近30个交易日里低于该价 '
      + view.putCount + ' 日' + (bond.putUsedYear === _capListedCbYearIdx(bond, day)
        ? '，且本计息年度回售权已用过' : '') };
  amountYuan = _capListedInputNum(amountYuan);
  if (!isFinite(amountYuan) || Math.floor(amountYuan) !== amountYuan
      || amountYuan < 100 || amountYuan % 100 !== 0)
    return { ok: false, reason: '回售面值要填 ¥100 整数倍的正数' };
  var amountC = amountYuan * 100;
  if (amountC > bond.faceC)
    return { ok: false, reason: '未转股面值只剩 ' + capMoneyC(bond.faceC)
      + '，回售面值不能超过这个数' };
  var accruedC = Math.round(_capListedCbAccruedC(bond, day) * amountC / bond.faceC);
  var payYuan = Math.round((amountC + accruedC) / 100);
  if (_capListedCbCashYuan() < payYuan)
    return { ok: false, reason: '回售要付面值加应计利息 ' + capMoneyC(payYuan * 100)
      + '，公司现金只有 ' + capMoneyC(_capListedCbCashYuan() * 100)
      + '，不够，这次回售整笔停下' };
  if (!_capListedCbSpendYuan(payYuan, '可转债回售兑付（面值加应计利息）'))
    return { ok: false, reason: '回售款没划出去，这次回售整笔停下，债券与现金一分不动' };
  bond.faceC -= amountC;
  bond.redeemedFaceC += amountC;
  bond.putUsedYear = _capListedCbYearIdx(bond, day);
  _capListedCbSyncLiab(st, L);
  var done = bond.faceC <= 0;
  if (done) _capListedCbFinalizeBond(st, L, bond, '回售了结', day);
  try { _capLedger(st, 'company', '可转债回售', -payYuan * 100,
    '持有人回售面值 ' + capMoneyC(amountC) + '，付应计利息 '
    + capMoneyC(accruedC), L.code); } catch (e) {}
  capListedDisclose('可转债', '行无疆可转换公司债券回售公告',
    '公司股票在最后两个计息年度连续30个交易日收盘价低于转股价格 '
    + capPriceC(bond.convPriceC) + ' 元的70%，触发回售条款。持有人回售面值 '
    + capMoneyC(amountC) + '，公司按面值加应计利息 ' + capMoneyC(accruedC)
    + ' 兑付 ' + capMoneyC(payYuan * 100) + '，款项已从公司账户划出；未转股面值剩 '
    + capMoneyC(Math.max(0, bond.faceC)) + '，总股本不变。',
    { shock: -0.01 });
  capEmit('cb-put');
  return { ok: true, amountYuan: amountYuan, accruedC: accruedC,
    payYuan: payYuan, faceAfterC: Math.max(0, bond.faceC), done: done,
    bondLiabC: st.accounts.corp.bondLiabC,
    reason: '回售兑付完成：面值 ' + capMoneyC(amountC) + ' 加应计利息 '
      + capMoneyC(accruedC) + '，共付 ' + capMoneyC(payYuan * 100)
      + '，未转股面值剩 ' + capMoneyC(Math.max(0, bond.faceC)) + '，总股本不变' };
}
/* 存续期生活事件：预计触发强赎/回售提示公告、年度跟踪评级、
 * 募集资金使用进度、强赎临近时持有人自发转股。提示与评级是
 * 披露事项，停牌/窗口期顺延；付息兑付不受影响（见日推进）。 */
function _capListedCbLifeEvents(st, L, bond, day) {
  var stats = _capListedCbTriggerStats(L, bond);
  var canDisclose = !_capListedIsHalted(L, day) && !_capListedSensitivePeriod();
  if (canDisclose && !bond.redeemNoticeDay && day >= bond.convertFromDay
      && stats.redeemCount >= 10
      && day - (bond.redeemWarnDay || 0) >= 30) {
    bond.redeemWarnDay = day;
    capListedDisclose('可转债', '行无疆预计触发可转换公司债券赎回条款提示公告',
      '公司股票近30个交易日中已有 ' + stats.redeemCount
      + ' 个交易日收盘价不低于转股价格 ' + capPriceC(bond.convPriceC)
      + ' 元的130%（' + capPriceC(Math.round(bond.convPriceC * 1.3))
      + ' 元），预计将触发有条件赎回条款（连续30个交易日中至少15日达标）。'
      + '触发后董事会将决定是否行使提前赎回权，持有人请留意转股与赎回安排；'
      + '未转股面值 ' + capMoneyC(bond.faceC) + '，转股价值每张约 '
      + capMoneyC(_capListedCbMarketFigures(st, bond, day).convValueC) + '。',
      { shock: -0.005, day: day });
    capEmit('cb-redeem-warn');
  }
  if (canDisclose && day >= bond.maturityDay - 730 && day < bond.maturityDay
      && stats.putCount >= 20 && day - (bond.putWarnDay || 0) >= 30) {
    bond.putWarnDay = day;
    capListedDisclose('可转债', '行无疆预计触发可转换公司债券回售条款提示公告',
      '公司股票近30个交易日中已有 ' + stats.putCount
      + ' 个交易日收盘价低于转股价格 ' + capPriceC(bond.convPriceC)
      + ' 元的70%（' + capPriceC(Math.round(bond.convPriceC * 0.7))
      + ' 元），本期可转债已进入最后两个计息年度，预计将触发回售条款'
      + '（连续30个交易日均低于该价）。触发后持有人有权按面值加应计利息回售，'
      + '公司已按未转股面值 ' + capMoneyC(bond.faceC) + ' 预备兑付资金安排。',
      { shock: -0.005, day: day });
    capEmit('cb-put-warn');
  }
  var yearIdx = Math.floor((day - bond.day) / 365);
  if (canDisclose && yearIdx > (bond.ratingReviewIdx || 0)
      && yearIdx < bond.termYears && day < bond.maturityDay) {
    bond.ratingReviewIdx = yearIdx;
    var fin = _capListedFin();
    var nextCouponC = Math.round(bond.faceC
      * CAP_LISTED_CB_RATES[bond.termYears][Math.min(yearIdx, bond.termYears - 1)] / 100);
    var coverage = nextCouponC > 0 ? fin.net12C / nextCouponC : 0;
    var oldRating = bond.rating;
    if (bond.owedCouponC > 0 || bond.maturityOwed) {
      bond.rating = oldRating === 'AA-' ? 'A+' : oldRating === 'A+' ? 'A' : 'A-';
      bond.ratingOutlook = '负面';
    } else if (coverage >= 3) {
      bond.rating = 'AA-'; bond.ratingOutlook = '稳定';
    } else {
      bond.ratingOutlook = '负面';
    }
    capListedDisclose('可转债', '行无疆可转换公司债券跟踪评级公告',
      '评级机构完成本期可转债年度跟踪评级：主体与债项信用等级维持/调整为 '
      + bond.rating + '，评级展望' + bond.ratingOutlook
      + '（上次 ' + oldRating + '）。近12个月净利润 ' + capMoneyC(fin.net12C)
      + '，对下一期票息 ' + capMoneyC(nextCouponC) + ' 的覆盖倍数约 '
      + (Math.round(coverage * 10) / 10) + ' 倍'
      + (bond.owedCouponC > 0 ? '，且有欠息 ' + capMoneyC(bond.owedCouponC) + ' 未付' : '')
      + '；控股股东连带责任保证担保继续有效，未转股面值 '
      + capMoneyC(bond.faceC) + '。',
      { shock: bond.ratingOutlook === '负面' ? -0.01 : 0, day: day });
    capEmit('cb-rating');
  }
  if (canDisclose && day - (bond.lastUseReportDay || bond.day) >= 180
      && bond.proceedsUsedPct < 100 && day < bond.maturityDay) {
    bond.lastUseReportDay = day;
    var elapsed = day - bond.day;
    bond.proceedsUsedPct = Math.min(100,
      Math.max(bond.proceedsUsedPct, Math.round(elapsed / 540 * 100)));
    capListedDisclose('可转债', '行无疆募集资金使用进度公告',
      '本期可转债募集资金净额 ' + capMoneyC(bond.netYuan * 100) + ' 用于'
      + bond.purpose + '，截至' + _capListedDateLabel(day) + '已使用约 '
      + bond.proceedsUsedPct + '%（约 '
      + capMoneyC(Math.round(bond.netYuan * bond.proceedsUsedPct / 100) * 100)
      + '），剩余资金在募集资金专户存放；项目进度与预案披露一致，'
      + '不存在变更募集资金用途的情形。',
      { shock: 0, day: day });
    capEmit('cb-proceeds');
  }
}
/* 强赎临近时持有人自发转股：股价站上转股价130%且近30日达标
 * 满15日后，机构与原股东持有人每月约转掉未转股面值的3%，
 * 真增股本流通、创始人摊薄，公告明说。停牌中不转。 */
function _capListedCbAutoConvert(st, L, bond, day) {
  if (day < bond.convertFromDay || day > bond.maturityDay) return;
  if (bond.redeemNoticeDay) return; // 已公告强赎的登记日统一结算
  if (_capListedIsHalted(L, day)) return;
  if (day - (bond.lastAutoConvertDay || bond.convertFromDay) < 30) return;
  var stats = _capListedCbTriggerStats(L, bond);
  var priceC = _capListedLastPriceC(st);
  if (stats.redeemCount < CAP_LISTED_PARAMS.cbRedeemCountDays
      || priceC * 100 < bond.convPriceC * CAP_LISTED_PARAMS.cbRedeemPct) return;
  var amountYuan = Math.floor(bond.faceC / 100
    * CAP_LISTED_PARAMS.cbAutoConvertPct / 100 / 100) * 100;
  if (amountYuan < 100) return;
  bond.lastAutoConvertDay = day;
  var amountC = amountYuan * 100;
  var shares = Math.floor(amountC / bond.convPriceC);
  if (!(shares > 0)) return;
  var residualC = amountC - shares * bond.convPriceC;
  var residualYuan = Math.round(residualC / 100);
  /* 不足一股的面值现金兑付：现金不够记欠息账宽裕后补付，
   * 不把这截面值悄悄并进资本公积让持有人白丢。 */
  if (residualYuan > 0 && !(_capListedCbCashYuan() >= residualYuan
      && _capListedCbSpendYuan(residualYuan, '可转债持有人自发转股不足一股现金兑付')))
    bond.owedCouponC += residualYuan * 100;
  var a = _capListedCbApplyConversion(st, L, bond, amountC, shares,
    residualYuan * 100);
  var done = bond.faceC <= 0;
  if (done) _capListedCbFinalizeBond(st, L, bond, '全部转股', day);
  capListedDisclose('可转债', '行无疆可转换公司债券转股公告',
    '股价已站上转股价格 ' + capPriceC(bond.convPriceC) + ' 元的130%（现价 '
    + capPriceC(priceC) + ' 元），机构与原股东持有人自发转股：面值 '
    + capMoneyC(amountC) + ' 转成 ' + shares.toLocaleString()
    + ' 股上市流通，总股本增至 ' + a.sharesTotalAfter.toLocaleString()
    + ' 股，流通股增至 ' + a.floatAfter.toLocaleString()
    + ' 股；未转股面值剩 ' + capMoneyC(Math.max(0, bond.faceC))
    + '。创始人持股不动、占比由 ' + a.founderPctBefore + '% 变为 '
    + a.founderPctAfter + '%，每股收益摊薄到 ' + capPriceC(a.epsAfterC) + ' 元。',
    { shock: -0.005, day: day });
  capEmit('cb-auto-convert');
}
/* 日推进：批文到期终止、欠息补付、到期付息、强赎登记日结算、
 * 到期兑付。付息与兑付是到期义务，停牌/窗口期照付；现金不够
 * 记欠账、宽裕后自动补付，同一笔不重复扣。 */
function _capListedCbTick(st, L, day) {
  if (!_capListedIsListed(st)) return;
  if (L.cbPlan && day > L.cbPlan.expireDay
      && !_capListedIsHalted(L, day) && !_capListedSensitivePeriod())
    _capListedCbFinalizePlan(st, L, '期限届满未实施', L.cbPlan.expireDay, 0.005);
  var bond = (L.cbBonds || [])[0];
  if (!bond) return;
  _capListedCbLifeEvents(st, L, bond, day);
  bond = (L.cbBonds || [])[0];
  if (!bond) return;
  var rates = CAP_LISTED_CB_RATES[bond.termYears];
  var payCash = function (payYuan, why) {
    if (!(payYuan > 0)) return true;
    if (_capListedCbCashYuan() < payYuan) return false;
    return _capListedCbSpendYuan(payYuan, why);
  };
  /* 欠息补付（强赎/到期结算会把欠息一并算，先处理那两条） */
  var settleDay = bond.redeemDay && day >= bond.redeemDay;
  var matured = day >= bond.maturityDay;
  if (bond.owedCouponC > 0 && !settleDay && !matured) {
    var owedYuan = Math.round(bond.owedCouponC / 100);
    if (payCash(owedYuan, '可转债补付欠息')) {
      bond.paidCouponC += bond.owedCouponC;
      var owedC = bond.owedCouponC;
      bond.owedCouponC = 0;
      capListedDisclose('可转债', '行无疆可转换公司债券付息公告',
        '此前欠付的可转债利息 ' + capMoneyC(owedC)
        + ' 已补付，款项已从公司账户划出；未转股面值 ' + capMoneyC(bond.faceC) + '。',
        { shock: 0, day: day });
      capEmit('cb-coupon');
    }
  }
  if (settleDay) {
    var priceC = _capListedLastPriceC(st);
    if (priceC > bond.convPriceC && !bond.redeemOwed) {
      /* 登记日股价高于转股价：持有人转股了结，不拿现金赎回 */
      var amountC = bond.faceC;
      var shares = Math.floor(amountC / bond.convPriceC);
      var residualC = amountC - shares * bond.convPriceC;
      var residualYuan = Math.round(residualC / 100);
      if (residualYuan > 0 && !payCash(residualYuan, '可转债强赎转股不足一股现金兑付')) {
        /* 债券随即了结进历史，欠付的零股面值转公司应付账，不蒸发 */
        bond.owedCouponC += residualYuan * 100;
        st.payablesC = Math.max(0, _capListedInt(st.payablesC, 0)) + residualYuan * 100;
      }
      var a = _capListedCbApplyConversion(st, L, bond, amountC, shares,
        residualYuan * 100);
      _capListedCbFinalizeBond(st, L, bond, '强赎转股', bond.redeemDay);
      capListedDisclose('可转债', '行无疆可转换公司债券赎回结果公告',
        '赎回登记日收盘价 ' + capPriceC(priceC) + ' 元高于转股价格 '
        + capPriceC(bond.convPriceC) + ' 元，持有人将未转股面值 ' + capMoneyC(amountC)
        + ' 全部转成 ' + shares.toLocaleString() + ' 股上市流通，公司无需现金赎回。'
        + '总股本增至 ' + a.sharesTotalAfter.toLocaleString() + ' 股，流通股增至 '
        + a.floatAfter.toLocaleString() + ' 股，债券负债清零；每股收益由 '
        + capPriceC(a.epsBeforeC) + ' 元摊薄到 ' + capPriceC(a.epsAfterC)
        + ' 元，创始人持股不动、占比由 ' + a.founderPctBefore + '% 变为 '
        + a.founderPctAfter + '%。本期可转债了结。',
        { shock: -0.005, day: bond.redeemDay });
      capEmit('cb-redeem-convert');
      return;
    }
    /* 快进越过付息日与登记日时，登记日前已到期的整年票息一并
     * 结算（逐日推进时它们已逐年付清或记欠息，couponIdx 已推进，
     * 这里只补没推进的那几期，不双计）；应计利息算到登记日，
     * 不因快进多算、也不漏算。 */
    var dueCouponC = bond.owedCouponC;
    for (var ci = bond.couponIdx; ci < bond.termYears - 1; ci++) {
      if (bond.day + (ci + 1) * 365 <= bond.redeemDay)
        dueCouponC += Math.round(bond.faceC * rates[ci] / 100);
    }
    var redeemPayC = bond.faceC + _capListedCbAccruedC(bond, bond.redeemDay)
      + dueCouponC;
    var redeemYuan = Math.round(redeemPayC / 100);
    if (payCash(redeemYuan, '可转债强赎赎回兑付（面值加应计利息）')) {
      var faceC0 = bond.faceC, owed0 = dueCouponC;
      bond.redeemedFaceC += bond.faceC;
      bond.paidCouponC += redeemPayC - bond.faceC;
      bond.owedCouponC = 0;
      bond.faceC = 0;
      _capListedCbFinalizeBond(st, L, bond, '强赎赎回', bond.redeemDay);
      try { _capLedger(st, 'company', '可转债强赎', -redeemYuan * 100,
        '赎回面值 ' + capMoneyC(faceC0) + ' 加应计利息与欠息', L.code); } catch (e) {}
      capListedDisclose('可转债', '行无疆可转换公司债券赎回结果公告',
        '赎回登记日仍未转股的面值 ' + capMoneyC(faceC0)
        + ' 已按面值加应计利息' + (owed0 > 0 ? '及欠息 ' + capMoneyC(owed0) : '')
        + '赎回，共付 ' + capMoneyC(redeemYuan * 100)
        + '，款项已从公司账户划出，债券负债清零，总股本不变。本期可转债了结。',
        { shock: 0, day: bond.redeemDay });
      capEmit('cb-redeem-pay');
    } else if (!bond.redeemOwed) {
      bond.redeemOwed = true;
      capListedDisclose('可转债', '行无疆可转换公司债券赎回兑付提示公告',
        '赎回登记日已到，应付赎回款 ' + capMoneyC(redeemYuan * 100)
        + '，公司现金眼下不够，赎回款欠付中；现金宽裕后立即兑付，'
        + '控股股东连带责任保证担保继续有效。',
        { shock: -0.03, day: bond.redeemDay });
      capEmit('cb-redeem-owed');
    }
    return;
  }
  if (matured) {
    var dueCouponC = bond.owedCouponC;
    for (var i = bond.couponIdx; i < bond.termYears; i++)
      dueCouponC += Math.round(bond.faceC * rates[i] / 100);
    var payC = bond.faceC + dueCouponC;
    var payYuan = Math.round(payC / 100);
    if (payCash(payYuan, '可转债到期兑付（面值加最后一期利息）')) {
      var faceC1 = bond.faceC;
      bond.redeemedFaceC += bond.faceC;
      bond.paidCouponC += dueCouponC;
      bond.owedCouponC = 0;
      bond.couponIdx = bond.termYears;
      bond.faceC = 0;
      _capListedCbFinalizeBond(st, L, bond, '到期兑付', bond.maturityDay);
      try { _capLedger(st, 'company', '可转债到期兑付', -payYuan * 100,
        '兑付面值 ' + capMoneyC(faceC1) + ' 加利息 ' + capMoneyC(dueCouponC),
        L.code); } catch (e) {}
      capListedDisclose('可转债', '行无疆可转换公司债券到期兑付公告',
        '本期可转债已到期：未转股面值 ' + capMoneyC(faceC1)
        + ' 加最后一期利息等共 ' + capMoneyC(dueCouponC) + '，合计兑付 '
        + capMoneyC(payYuan * 100) + '，款项已从公司账户划出，债券负债清零，'
        + '总股本不变。本期可转债了结。',
        { shock: 0, day: bond.maturityDay });
      capEmit('cb-maturity');
    } else if (!bond.maturityOwed) {
      bond.maturityOwed = true;
      capListedDisclose('可转债', '行无疆可转换公司债券到期兑付提示公告',
        '本期可转债已到期，应付面值加利息 ' + capMoneyC(payYuan * 100)
        + '，公司现金眼下不够，到期兑付欠付中；现金宽裕后立即兑付，'
        + '控股股东连带责任保证担保继续有效。',
        { shock: -0.03, day: bond.maturityDay });
      capEmit('cb-maturity-owed');
    }
    return;
  }
  /* 存续期付息：每个计息年度末付当年票面利息（最后一期随到期兑付） */
  while (bond.couponIdx < bond.termYears - 1
      && day >= bond.day + (bond.couponIdx + 1) * 365) {
    var idx = bond.couponIdx;
    var couponC = Math.round(bond.faceC * rates[idx] / 100);
    var couponYuan = Math.round(couponC / 100);
    bond.couponIdx = idx + 1;
    if (payCash(couponYuan, '可转债付息')) {
      bond.paidCouponC += couponC;
      capListedDisclose('可转债', '行无疆可转换公司债券付息公告',
        '本期可转债第' + (idx + 1) + '个计息年度利息到期：未转股面值 '
        + capMoneyC(bond.faceC) + ' 按票面利率 ' + rates[idx].toFixed(2)
        + '% 付息 ' + capMoneyC(couponYuan * 100)
        + '，款项已从公司账户划出。',
        { shock: 0, day: Math.min(bond.day + (idx + 1) * 365, day) });
      capEmit('cb-coupon');
    } else {
      bond.owedCouponC += couponC;
      capListedDisclose('可转债', '行无疆可转换公司债券付息提示公告',
        '本期可转债第' + (idx + 1) + '个计息年度利息 ' + capMoneyC(couponC)
        + ' 到期，公司现金眼下不够，利息欠付中；现金宽裕后补付，'
        + '控股股东连带责任保证担保继续有效。',
        { shock: -0.02, day: Math.min(bond.day + (idx + 1) * 365, day) });
      capEmit('cb-coupon-owed');
    }
  }
  _capListedCbAutoConvert(st, L, bond, day);
}

/* ================= 注册入口（集成组拼接后自动生效，守卫式） ================= */
function capListedInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.capListedQuote) {
      GAME.sel.capListedStatus = capListedStatus;
      GAME.sel.capListedQuote = capListedQuote;
      GAME.sel.capListedBars = capListedBars;
      GAME.sel.capListedTopHolders = capListedTopHolders;
      GAME.sel.capListedDisclosures = capListedDisclosures;
      GAME.sel.capListedBlockTrades = capListedBlockTrades;
      GAME.sel.capListedFundFlow = capListedFundFlow;
      GAME.sel.capListedCalendar = capListedCalendar;
      GAME.sel.capFounderBank = capFounderBank;
      /* 净资产/资产负债率读备考资产负债表真实账（finance/statements.js valBuildBS），缺席标暂缺 */
      GAME.sel.finNetAssetsC = function () { try { var bs = (typeof valBuildBS === 'function') ? valBuildBS() : null; return bs && bs.netAssetsC > 0 ? bs.netAssetsC : null; } catch (e) { return null; } };
      GAME.sel.finDebtRatio = function () { try { var bs = (typeof valBuildBS === 'function') ? valBuildBS() : null; return bs && bs.assetsC > 0 ? Math.round(bs.liabC / bs.assetsC * 10000) / 100 : null; } catch (e) { return null; } };
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.goListed) {
      GAME.mut.capital.goListed = capIpoGoListed;
      GAME.mut.capital.listedHalt = capListedHalt;
      GAME.mut.capital.listedDisclose = capListedDisclose;
      GAME.mut.capital.founderPledge = capFounderPledge;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.founderReducePreclose) {
      GAME.mut.capital.founderReducePreclose = capFounderReducePreclose;
      GAME.mut.capital.founderCreditApply = capFounderCreditApply;
    }
    if (GAME.sel && !GAME.sel.capFounderReducePreview) {
      GAME.sel.capFounderReducePreview = capFounderReducePreview;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.founderReduceExecute) {
      GAME.mut.capital.founderReduceExecute = capFounderReduceExecute;
      GAME.mut.capital.founderCreditDraw = capFounderCreditDraw;
      GAME.mut.capital.founderCreditRepay = capFounderCreditRepay;
    }
    if (GAME.sel && !GAME.sel.capListedBonusInfo) {
      GAME.sel.capListedBonusInfo = capListedBonusInfo;
      GAME.sel.capListedBonusPreview = capListedBonusPreview;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.founderPledgeCollateral) {
      GAME.mut.capital.founderPledgeCollateral = capFounderPledgeCollateral;
    }
    if (GAME.sel && !GAME.sel.capFounderUnpledgePreview) {
      GAME.sel.capFounderUnpledgePreview = capFounderUnpledgePreview;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.founderUnpledge) {
      GAME.mut.capital.founderUnpledge = capFounderUnpledge;
    }
    if (GAME.sel && !GAME.sel.capFounderPledgeRepayPreview) {
      GAME.sel.capFounderPledgeRepayPreview = capFounderPledgeRepayPreview;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.founderPledgeRepay) {
      GAME.mut.capital.founderPledgeRepay = capFounderPledgeRepay;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.listedBonusPropose) {
      GAME.mut.capital.listedBonusPropose = capListedBonusPropose;
    }
    if (GAME.sel && !GAME.sel.capListedBuybackInfo) {
      GAME.sel.capListedBuybackInfo = capListedBuybackInfo;
      GAME.sel.capListedBuybackPreview = capListedBuybackPreview;
      GAME.sel.capListedBuybackExecPreview = capListedBuybackExecPreview;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.listedBuybackPropose) {
      GAME.mut.capital.listedBuybackPropose = capListedBuybackPropose;
      GAME.mut.capital.listedBuybackExecute = capListedBuybackExecute;
      GAME.mut.capital.listedBuybackFinish = capListedBuybackFinish;
    }
    if (GAME.sel && !GAME.sel.capListedPlacementInfo) {
      GAME.sel.capListedPlacementInfo = capListedPlacementInfo;
      GAME.sel.capListedPlacementPreview = capListedPlacementPreview;
      GAME.sel.capListedPlacementExecPreview = capListedPlacementExecPreview;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.listedPlacementPropose) {
      GAME.mut.capital.listedPlacementPropose = capListedPlacementPropose;
      GAME.mut.capital.listedPlacementExecute = capListedPlacementExecute;
      GAME.mut.capital.listedPlacementCancel = capListedPlacementCancel;
    }
    if (GAME.sel && !GAME.sel.capListedCbInfo) {
      GAME.sel.capListedCbInfo = capListedCbInfo;
      GAME.sel.capListedCbPreview = capListedCbPreview;
      GAME.sel.capListedCbExecPreview = capListedCbExecPreview;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.listedCbPropose) {
      GAME.mut.capital.listedCbPropose = capListedCbPropose;
      GAME.mut.capital.listedCbExecute = capListedCbExecute;
      GAME.mut.capital.listedCbCancel = capListedCbCancel;
      GAME.mut.capital.listedCbConvert = capListedCbConvert;
      GAME.mut.capital.listedCbRedeemNotice = capListedCbRedeemNotice;
      GAME.mut.capital.listedCbPut = capListedCbPut;
      GAME.mut.capital.listedCbReviseDown = capListedCbReviseDown;
    }
    if (typeof GAME.on === 'function' && !GAME._capListedHook) {
      GAME._capListedHook = true;
      GAME.on('time', function () { try { capListedTick(); } catch (e) {} });
    }
    return true;
  } catch (e) { return false; }
}
try { capListedInstall(); } catch (e) {}
