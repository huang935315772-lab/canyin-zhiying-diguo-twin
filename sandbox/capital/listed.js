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
};
/* 发行时机构配售名册（虚构机构名，确定性分配；权重为占新股比例，余下为公众股东） */
var CAP_LISTED_INSTITUTIONS = [
  { name: '华南成长精选基金', w: 0.11 }, { name: '江海价值投资基金', w: 0.09 },
  { name: '明州消费主题基金', w: 0.08 }, { name: '岭南养老保险组合', w: 0.07 },
  { name: '珠江社保基金组合', w: 0.06 }, { name: '天河量化对冲基金', w: 0.05 },
  { name: '白云红利低波基金', w: 0.05 }, { name: '南粤产业升级基金', w: 0.04 },
];
var CAP_LISTED_SHOCK = { // 公告对次一交易日股价的冲击（因果通道，幅度封顶 ±9%）
  '分红': 0.015, '回购': 0.025, '质押': -0.010, '减持': -0.030, '增持': 0.025,
  '业绩预增': 0.050, '业绩预减': -0.050, '重大合同': 0.030, '处罚': -0.060,
  '定期报告': 0, '上市公告': 0, '停牌': 0, '复牌': 0.005, '股东大会': 0, '其他': 0,
};
var CAP_LISTED_EQUITY_KEYS = [
  ['founderPct', '创始人'], ['familyPct', '家族持股'], ['platformPct', '员工持股平台'],
  ['investorPct', '早期投资人'], ['employeePct', '员工行权持股'], ['esop2Pct', '二期员工持股'],
  ['bondholderPct', '可转债转股股东'], ['treasuryPct', '库存股'], ['optionPoolPct', '期权预留'],
];

/* ================= 小工具（守卫式读外部口径，缺席不崩） ================= */
function _capListedNum(v, dflt) { v = +v; return isFinite(v) ? v : (dflt || 0); }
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

/* ================= 1. 状态懒补齐 / 坏数据清洗 ================= */
function capListedNormalize(st) {
  st = st || capState();
  if (!st.listed || typeof st.listed !== 'object' || Array.isArray(st.listed)) st.listed = {};
  var L = st.listed;
  L.listed = !!L.listed && typeof L.code === 'string' && !!L.code;
  if (typeof L.code !== 'string') L.code = '';
  if (typeof L.name !== 'string' || !L.name) L.name = '行无疆';
  ['listDay', 'issuePriceC', 'sharesTotal', 'sharesFloat', 'sharesOld', 'newShares',
   'raiseC', 'underwriteFeeC', 'netRaiseC', 'netRaiseYuan', 'lastBarDay', 'seq'].forEach(function (k) {
    L[k] = Math.max(0, _capListedInt(L[k], 0));
  });
  if (!Array.isArray(L.bars)) L.bars = [];
  var seen = {};
  L.bars = L.bars.filter(function (b) {
    if (!b || typeof b !== 'object') return false;
    b.d = _capListedInt(b.d, 0); b.o = _capListedInt(b.o, 0); b.h = _capListedInt(b.h, 0);
    b.l = _capListedInt(b.l, 0); b.c = _capListedInt(b.c, 0); b.v = Math.max(0, _capListedInt(b.v, 0));
    b.amtC = Math.max(0, _capListedInt(b.amtC, 0));
    b.turnover = Math.max(0, _capListedNum(b.turnover, 0));
    if (!(b.d > 0 && b.c > 0) || seen[b.d]) return false;
    seen[b.d] = 1;
    if (!(b.o > 0)) b.o = b.c;
    b.h = Math.max(b.h, b.o, b.c); b.l = b.l > 0 ? Math.min(b.l, b.o, b.c) : Math.min(b.o, b.c);
    return true;
  }).sort(function (a, b) { return a.d - b.d; });
  if (L.bars.length > CAP_LISTED_PARAMS.barsCap) L.bars.splice(0, L.bars.length - CAP_LISTED_PARAMS.barsCap);
  if (L.bars.length) L.lastBarDay = Math.max(L.lastBarDay, L.bars[L.bars.length - 1].d);
  if (!Array.isArray(L.disclosures)) L.disclosures = [];
  L.disclosures = L.disclosures.filter(function (x) { return x && typeof x === 'object' && x.title; })
    .slice(-CAP_LISTED_PARAMS.disclosuresCap);
  if (!Array.isArray(L.shocks)) L.shocks = [];
  L.shocks = L.shocks.filter(function (x) { return x && typeof x === 'object' && x.effDay > 0; })
    .slice(-CAP_LISTED_PARAMS.shocksCap);
  if (!Array.isArray(L.institutions)) L.institutions = [];
  L.institutions = L.institutions.filter(function (x) { return x && x.name && x.shares0 > 0; }).slice(0, 20);
  if (!L.halt || typeof L.halt !== 'object') L.halt = null;
  if (L.halt && !(_capListedInt(L.halt.untilDay, 0) >= _capListedInt(L.halt.fromDay, 0) && L.halt.fromDay > 0)) L.halt = null;
  if (!Array.isArray(L.halts)) L.halts = [];
  L.halts = L.halts.slice(-60);
  if (!L.pledge || typeof L.pledge !== 'object') L.pledge = { shares: 0, loanC: 0, day: 0, hist: [] };
  L.pledge.shares = Math.max(0, _capListedInt(L.pledge.shares, 0));
  L.pledge.loanC = Math.max(0, _capListedInt(L.pledge.loanC, 0));
  if (!Array.isArray(L.pledge.hist)) L.pledge.hist = [];
  L.pledge.hist = L.pledge.hist.slice(-60);
  if (!Array.isArray(L.divHist)) L.divHist = [];
  L.divHist = L.divHist.filter(function (x) { return x && x.dpsC > 0; }).slice(-40);
  if (!Array.isArray(L.reductions)) L.reductions = [];
  L.reductions = L.reductions.slice(-60);
  if (!L.reducePlan || typeof L.reducePlan !== 'object' || Array.isArray(L.reducePlan)) L.reducePlan = null;
  if (L.reducePlan) {
    L.reducePlan.shares = Math.max(0, _capListedInt(L.reducePlan.shares, 0));
    L.reducePlan.day = Math.max(0, _capListedInt(L.reducePlan.day, 0));
    L.reducePlan.sellFromDay = Math.max(0, _capListedInt(L.reducePlan.sellFromDay, 0));
    if (L.reducePlan.method !== 'block') L.reducePlan.method = 'auction';
    if (!(L.reducePlan.shares > 0 && L.reducePlan.day > 0)) L.reducePlan = null;
  }
  if (!L.creditApp || typeof L.creditApp !== 'object' || Array.isArray(L.creditApp)) L.creditApp = null;
  if (L.creditApp) {
    L.creditApp.day = Math.max(0, _capListedInt(L.creditApp.day, 0));
    L.creditApp.limitC = Math.max(0, _capListedInt(L.creditApp.limitC, 0));
    L.creditApp.expireDay = Math.max(0, _capListedInt(L.creditApp.expireDay, 0));
    if (!(L.creditApp.day > 0 && L.creditApp.limitC > 0)) L.creditApp = null;
  }
  if (!Array.isArray(L.reportedKeys)) L.reportedKeys = [];
  L.reportedKeys = L.reportedKeys.slice(-40);
  if (typeof L.lastAbnormalHaltDay !== 'number') L.lastAbnormalHaltDay = 0;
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
  return { listed: false, stage: stage, canGoListed: !!(p && p.stage === '定价完成' && p.pricing),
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
  if (_capListedIsListed(st) || (st.ipo && st.ipo.stage === '已上市'))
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
  st.equityStruct.publicPct = Math.round(newShares / sharesTotal * 10000) / 10000;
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
  opts = opts || {};
  kind = kind || '其他';
  var day = _capListedInt(opts.day, capDay());
  var rec = { id: 'D' + (++L.seq), day: day, dateLabel: _capListedDateLabel(day), kind: kind,
    title: String(title || kind), body: String(body || '') };
  L.disclosures.push(rec);
  if (L.disclosures.length > CAP_LISTED_PARAMS.disclosuresCap)
    L.disclosures.splice(0, L.disclosures.length - CAP_LISTED_PARAMS.disclosuresCap);
  var shock = (typeof opts.shock === 'number') ? opts.shock : (CAP_LISTED_SHOCK[kind] || 0);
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
  var out = L.disclosures.slice().reverse();
  return limit ? out.slice(0, limit) : out;
}
/* 定期报告到期自动生成（年报4月末前、一季报4月末前、半年报8月末前、三季报10月末前） */
function _capListedReportDue(st, day) {
  var L = st.listed;
  if (!_capListedIsListed(st)) return;
  var dt = capDate(day), y = dt.getFullYear();
  var dues = [
    { key: (y - 1) + '年报', m: 4, d: 30, label: (y - 1) + '年年度报告' },
    { key: y + '一季报', m: 4, d: 30, label: y + '年第一季度报告' },
    { key: y + '半年报', m: 8, d: 31, label: y + '年半年度报告' },
    { key: y + '三季报', m: 10, d: 31, label: y + '年第三季度报告' },
  ];
  dues.forEach(function (x) {
    if (L.reportedKeys.indexOf(x.key) >= 0) return;
    var dueDay = day + Math.round((new Date(y, x.m - 1, x.d) - new Date(dt.getFullYear(), dt.getMonth(), dt.getDate())) / 86400000);
    if (dueDay > day || dueDay < L.listDay) return;
    L.reportedKeys.push(x.key);
    var fin = _capListedFin();
    var shock = fin.net12C > 0 ? 0.02 : fin.net12C < 0 ? -0.04 : 0;
    capListedDisclose('定期报告', '行无疆' + x.label,
      '近12个月营收 ' + capMoneyC(fin.rev12C) + '，净利润 ' + capMoneyC(fin.net12C)
      + '（账目 ' + fin.months + ' 个月）。报告全文在公司投资者关系页面查阅。', { shock: shock, day: day });
  });
}

/* ================= 3. 行情：日线生成 / 停牌 ================= */
function capListedHalt(reason, days) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '还没挂牌上市，没有停牌一说' };
  days = _capClamp(_capListedInt(days, 1), 1, 20);
  var from = capNextTradingDay(Math.max(capDay(), L.lastBarDay || L.listDay - 1));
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
  return L.issuePriceC || 0;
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
  var prevCloseC = prev ? prev.c : L.issuePriceC;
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
    if (Math.abs(cum) >= CAP_LISTED_PARAMS.abnormal3dPct) {
      L.lastAbnormalHaltDay = day;
      var from = capNextTradingDay(day), until = from;
      L.halt = { fromDay: from, untilDay: until, reason: '股票交易异常波动，停牌核查' };
      L.halts.push({ fromDay: from, untilDay: until, reason: L.halt.reason });
      capListedDisclose('停牌', '行无疆股票交易异常波动停牌公告',
        '公司股票连续三个交易日累计' + (cum >= 0 ? '涨' : '跌') + '幅偏离 ' + Math.abs(cum * 100).toFixed(1)
        + '%，属异常波动，自' + _capListedDateLabel(from) + '起停牌核查 1 个交易日。', { shock: 0, day: day });
    }
  }
  return bar;
}
function capListedDaily(st, day) {
  st = st || capState();
  var L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return null;
  day = _capListedInt(day, capDay());
  if (day < L.listDay || !capIsTradingDay(day)) return null;
  for (var i = 0; i < L.bars.length; i++) if (L.bars[i].d === day) return L.bars[i]; // 同日重算一致
  if (_capListedIsHalted(L, day)) return null; // 停牌日无新线
  /* 逐日补齐缺口（快进与逐日推进结果一致），有界防失控 */
  var d = L.bars.length ? capNextTradingDay(L.bars[L.bars.length - 1].d)
    : (capIsTradingDay(L.listDay) ? L.listDay : capNextTradingDay(L.listDay));
  var guard = 0, out = null;
  while (d <= day && guard++ < 900) {
    if (!_capListedIsHalted(L, d)) out = _capListedGenBar(st, d);
    if (d === day) break;
    d = capNextTradingDay(d);
  }
  _capListedReportDue(st, day);
  return out;
}
function capListedTick() { // 日推进入口：补齐到今天的日线与到期定期报告
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return null;
  var day = capDay();
  if (L.halt && day > L.halt.untilDay) {
    var h = L.halt; L.halt = null;
    capListedDisclose('复牌', '行无疆股票复牌公告',
      '停牌核查事项已披露，公司股票自' + _capListedDateLabel(capNextTradingDay(h.untilDay)) + '起复牌交易。', { day: day });
  }
  var target = capIsTradingDay(day) ? day : capPrevTradingDay(day);
  var bar = target >= L.listDay ? capListedDaily(st, target) : null;
  _capListedReportDue(st, day);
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
  var pts = [], amt = 0, vol = 0;
  mins.forEach(function (min, idx) {
    var t = idx / steps;
    var bridge = (walk[idx] - walk[steps] * t) / Math.sqrt(steps) * (bar.h - bar.l) * 0.55;
    var px = Math.round(_capClamp(bar.o + (bar.c - bar.o) * t + bridge, bar.l, bar.h));
    if (idx === steps) px = bar.c;
    var w = 0.6 + Math.abs(t - 0.5) * 1.6; // 量能两头大、中间小
    var v = Math.round(bar.v * w / (steps * 1.0));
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
  if (!L.bars.length) return L.issuePriceC || 0;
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
  var prevCloseC = bar ? bar.prevCloseC : L.issuePriceC;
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
  L.divHist.forEach(function (x) { if (capDay() - x.day <= 365) dps12C += x.dpsC; });
  var prev5 = L.bars.slice(-6, -1);
  var avgV5 = prev5.length ? prev5.reduce(function (s, b) { return s + b.v; }, 0) / prev5.length : 0;
  var founderShares = Math.round(L.sharesTotal * _capListedNum(st.equityStruct.founderPct, 0) / 100);
  var halted = _capListedIsHalted(L, capDay());
  return {
    listed: true, code: L.code, name: L.name, board: CAP_LISTED_PARAMS.boardName,
    day: bar ? bar.d : L.listDay, dateLabel: _capListedDateLabel(bar ? bar.d : L.listDay),
    halted: halted, haltReason: halted ? L.halt.reason : '',
    priceC: priceC, prevCloseC: prevCloseC,
    changeC: priceC - prevCloseC,
    changePct: prevCloseC > 0 ? Math.round((priceC / prevCloseC - 1) * 10000) / 100 : 0,
    openC: bar ? bar.o : L.issuePriceC, highC: bar ? bar.h : L.issuePriceC, lowC: bar ? bar.l : L.issuePriceC,
    avgC: bar && bar.v > 0 ? Math.round(bar.amtC / bar.v) : priceC,
    limitUpC: bar ? bar.limitUpC : Math.round(prevCloseC * 1.10),
    limitDownC: bar ? bar.limitDownC : Math.round(prevCloseC * 0.90),
    volume: bar ? bar.v : 0, amountC: bar ? bar.amtC : 0,
    turnoverPct: bar ? Math.round(bar.turnover * 10000) / 100 : 0,
    amplitudePct: bar && prevCloseC > 0 ? Math.round((bar.h - bar.l) / prevCloseC * 10000) / 100 : 0,
    volumeRatio: (bar && avgV5 > 0) ? Math.round(bar.v / avgV5 * 100) / 100 : null,
    sharesTotal: L.sharesTotal, sharesFloat: L.sharesFloat,
    marketCapC: priceC * L.sharesTotal, floatMarketCapC: priceC * L.sharesFloat,
    issuePriceC: L.issuePriceC, listDay: L.listDay,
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
    bondholderPct: '可转债转股股东', treasuryPct: '库存股' };
  Object.keys(labels).forEach(function (k) {
    var pct = _capListedNum(st.equityStruct[k], 0);
    if (pct > 0) rows.push({ name: labels[k], shares: Math.round(total * pct / 100), pct: Math.round(pct * 100) / 100,
      changeShares: 0, kind: '上市前股东',
      lockNote: k === 'founderPct' || k === 'familyPct' ? '限售36个月'
        : k === 'platformPct' || k === 'esop2Pct' ? '限售12个月' : k === 'investorPct' ? '限售12个月' : '' });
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
  if (L.halt) push(L.halt.untilDay, '停牌', '停牌预计结束', L.halt.reason);
  return out.filter(function (x) { return x.day >= day - 30; })
    .sort(function (a, b) { return a.day - b.day; }).slice(0, 24);
}

/* ================= 10. 创始人私人银行 / 质押 ================= */
function _capListedFounderShares(st) {
  var L = st.listed;
  if (!_capListedIsListed(st)) return 0;
  return Math.round(L.sharesTotal * _capListedNum(st.equityStruct.founderPct, 0) / 100);
}
function _capListedTrustC() {
  try { return Math.max(0, _capListedInt(GAME.state.founderLife.legacy.trust.balanceC, 0)); } catch (e) { return 0; }
}
function _capListedOtherAssetsC() { // 私人资产（房产/车辆等）守卫式读取，缺席按暂缺
  try {
    var fl = GAME.state.founderLife;
    var arr = (fl && (fl.assets || (fl.wealth && fl.wealth.assets))) || null;
    if (Array.isArray(arr)) return arr.reduce(function (s, a) {
      return s + Math.max(0, _capListedInt(a && (a.valueC != null ? a.valueC : a.priceC), 0));
    }, 0);
  } catch (e) {}
  return null;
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
  var otherC = _capListedOtherAssetsC();
  var totalC = nw.netC - nw.equityValueC + equityMktC + trustC + (otherC || 0);
  var day = capDay();
  var founderUnlockDay = listed ? L.listDay + CAP_LISTED_PARAMS.founderLockDays : null;
  var platformShares = listed ? Math.round(L.sharesTotal * _capListedNum(st.equityStruct.platformPct, 0) / 100) : 0;
  var optionShares = listed ? Math.round(L.sharesTotal * _capListedNum(st.equityStruct.optionPoolPct, 0) / 100) : 0;
  var sens = listed ? _capListedSensitivePeriod() : null;
  var locked = listed && day < founderUnlockDay;
  var sold90 = 0;
  L.reductions.forEach(function (r) { if (day - r.day <= 90) sold90 += r.shares || 0; });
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
  ];
  alloc.forEach(function (a) { a.pct = (a.amountC != null && totalC > 0) ? Math.round(a.amountC / totalC * 10000) / 100 : null; });
  var creditCapC = listed ? Math.round(equityMktC * CAP_LISTED_PARAMS.creditLinePct / 100) : 0;
  var creditApproved = !!(listed && L.creditApp && L.creditApp.expireDay >= day);
  var creditLimitC = creditApproved ? Math.min(L.creditApp.limitC, creditCapC) : null;
  var creditLineC = creditApproved ? Math.max(0, creditLimitC - L.pledge.loanC) : 0;
  return {
    listed: listed, code: L.code || '', totalNetWorthC: totalC,
    equityValueC: equityMktC, bankC: nw.bankC, secCashC: nw.secCashC, secPosValueC: nw.posValueC,
    trustC: trustC, otherAssetsC: otherC,
    holding: listed ? {
      shares: founderShares, pct: Math.round(_capListedNum(st.equityStruct.founderPct, 0) * 100) / 100,
      priceC: priceC, marketValueC: equityMktC,
      restrictedShares: locked ? founderShares : 0,
      floatShares: locked ? 0 : founderShares,
      unlockDay: founderUnlockDay, unlockDateLabel: _capListedDateLabel(founderUnlockDay),
      lockNote: locked ? '发起人股限售36个月，' + _capListedDateLabel(founderUnlockDay) + '解禁' : '限售已解除',
      platformShares: platformShares,
      platformUnlockDateLabel: _capListedDateLabel(L.listDay + CAP_LISTED_PARAMS.platformLockDays),
      optionPoolShares: optionShares,
      pledgedShares: L.pledge.shares, pledgeLoanC: L.pledge.loanC,
    } : null,
    allocation: alloc,
    divTaxByYear: Object.keys(divByYear).sort().map(function (k) { return divByYear[k]; }),
    reduction: listed ? {
      canReduce: !locked && !sens && !_capListedIsHalted(L, day),
      reason: locked ? '限售期内不能减持，' + _capListedDateLabel(founderUnlockDay) + '解禁'
        : sens ? '正处' + sens.label + '披露前窗口期，窗口期内不能买卖本公司股票'
        : _capListedIsHalted(L, day) ? '股票停牌中' : '窗口开放',
      sensitivePeriod: sens ? sens.label : '',
      auctionQuota90dShares: Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceAuction90dPct / 100),
      blockQuota90dShares: Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceBlock90dPct / 100),
      sold90dShares: sold90,
      remainingAuctionShares: Math.max(0, Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceAuction90dPct / 100) - sold90),
      remainingBlockShares: Math.max(0, Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceBlock90dPct / 100) - sold90),
      plan: L.reducePlan ? { shares: L.reducePlan.shares, method: L.reducePlan.method,
        day: L.reducePlan.day, dateLabel: _capListedDateLabel(L.reducePlan.day),
        sellFromDay: L.reducePlan.sellFromDay, sellFromDateLabel: _capListedDateLabel(L.reducePlan.sellFromDay),
        canSellNow: day >= L.reducePlan.sellFromDay } : null,
      preDiscloseNote: '减持计划须提前 ' + CAP_LISTED_PARAMS.reducePreDiscloseTradingDays
        + ' 个交易日预披露；集中竞价任意连续90日不超过总股本1%，大宗交易不超过2%',
    } : { canReduce: false, reason: '公司还没挂牌上市，股份不能在二级市场减持' },
    credit: {
      approved: creditApproved, creditLineC: creditLineC,
      limitC: creditLimitC, usedC: L.pledge.loanC,
      capC: creditCapC,
      appliedDay: L.creditApp ? L.creditApp.day : null,
      expireDay: L.creditApp ? L.creditApp.expireDay : null,
      expireDateLabel: L.creditApp ? _capListedDateLabel(L.creditApp.expireDay) : '',
      note: !listed ? '挂牌上市后按持股市值核定授信额度'
        : creditApproved ? '授信额度按持股市值 ' + CAP_LISTED_PARAMS.creditLinePct + '% 核定并随市值浮动，已扣质押融资 ' + capMoneyC(L.pledge.loanC) + '；额度用到 ' + _capListedDateLabel(L.creditApp.expireDay)
        : '还没批授信额度，申请后银行按持股市值 ' + CAP_LISTED_PARAMS.creditLinePct + '% 核定（当前市值可核约 ' + capMoneyC(Math.max(0, creditCapC - L.pledge.loanC)) + '）',
      familyOffice: trustC > 0 ? '家族信托已设立，家族办公室可统筹信托、税务与传承安排'
        : '家族信托尚未设立，设立后由家族办公室统筹资产与传承',
    },
    /* 界面口径别名（同一批数） */
    netWorthC: totalC, cashC: nw.bankC + (nw.secCashC || 0),
    pledgePct: founderShares > 0 ? Math.round(L.pledge.shares / founderShares * 10000) / 100 : 0,
    holdings: listed ? [
      { kind: '发起人股（限售）', shares: locked ? founderShares : 0, valueC: (locked ? founderShares : 0) * priceC, unlockDay: founderUnlockDay, status: locked ? '限售中' : '已解禁' },
      { kind: '流通股', shares: locked ? 0 : founderShares, valueC: (locked ? 0 : founderShares) * priceC, unlockDay: null, status: '可交易' },
      { kind: '员工持股平台', shares: platformShares, valueC: platformShares * priceC, unlockDay: L.listDay + CAP_LISTED_PARAMS.platformLockDays, status: day < L.listDay + CAP_LISTED_PARAMS.platformLockDays ? '限售中' : '已解禁' },
      { kind: '期权激励预留', shares: optionShares, valueC: optionShares * priceC, unlockDay: null, status: '分期归属中' },
    ] : [],
    dividends: (st.accounts.founder.divTaxHist || []).slice(-12).map(function (x) {
      return { day: x.day, amtC: x.grossC || 0, taxC: x.taxC || 0, note: x.note || '分红到账' };
    }),
    reduceWindow: listed ? { open: !locked && !sens && !_capListedIsHalted(L, day),
      reason: locked ? '限售期内不能减持' : sens ? '披露前窗口期不能买卖' : '窗口开放',
      quotaShares: Math.max(0, Math.round(L.sharesTotal * CAP_LISTED_PARAMS.reduceAuction90dPct / 100) - sold90),
      plan: L.reducePlan ? { shares: L.reducePlan.shares, method: L.reducePlan.method,
        sellFromDay: L.reducePlan.sellFromDay, sellFromDateLabel: _capListedDateLabel(L.reducePlan.sellFromDay),
        canSellNow: day >= L.reducePlan.sellFromDay } : null }
      : { open: false, reason: '还没挂牌上市', quotaShares: 0, plan: null },
    familyOffice: { trustC: trustC, note: trustC > 0 ? '家族信托已设立' : '家族信托尚未设立' },
    note: '个人资金与公司账户严格分开：分红、薪酬、股权交易所得才进个人账户',
  };
}
function capFounderPledge(pct) {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '公司还没挂牌上市，股份质押融资要等挂牌后' };
  pct = _capListedNum(pct, 0);
  if (!(pct > 0 && pct <= 100)) return { ok: false, reason: '质押比例要在 0–100% 之间（按创始人持股计）' };
  if (_capListedIsHalted(L, capDay())) return { ok: false, reason: '股票停牌中，质押登记先等复牌' };
  var founderShares = _capListedFounderShares(st);
  var shares = Math.round(founderShares * pct / 100);
  var maxShares = Math.round(founderShares * CAP_LISTED_PARAMS.pledgeMaxOfHoldingPct / 100);
  if (L.pledge.shares + shares > maxShares)
    return { ok: false, reason: '累计质押不能超过创始人持股的 ' + CAP_LISTED_PARAMS.pledgeMaxOfHoldingPct
      + '%（已质押 ' + L.pledge.shares.toLocaleString() + ' 股，本次最多再质押 '
      + Math.max(0, maxShares - L.pledge.shares).toLocaleString() + ' 股）' };
  var priceC = _capListedLastPriceC(st);
  var loanC = Math.round(shares * priceC * CAP_LISTED_PARAMS.pledgeRate);
  if (!(loanC > 0)) return { ok: false, reason: '按当前股价算不出融资额，先等行情恢复' };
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
  if (L.reducePlan && day < L.reducePlan.sellFromDay)
    return { ok: false, reason: '上一份减持计划已在' + _capListedDateLabel(L.reducePlan.day) + '预披露，' + _capListedDateLabel(L.reducePlan.sellFromDay) + '起才能开始卖，这段时间不能再发新计划' };
  method = method === 'block' ? 'block' : 'auction';
  shares = Math.floor(_capListedNum(shares, 0));
  if (!(shares > 0)) return { ok: false, reason: '先填这一轮打算减多少股' };
  var sold90 = 0;
  L.reductions.forEach(function (r) { if (day - r.day <= 90) sold90 += r.shares || 0; });
  var quotaPct = method === 'block' ? CAP_LISTED_PARAMS.reduceBlock90dPct : CAP_LISTED_PARAMS.reduceAuction90dPct;
  var remain = Math.round(L.sharesTotal * quotaPct / 100) - sold90;
  if (shares > remain)
    return { ok: false, reason: (method === 'block' ? '大宗交易' : '集中竞价') + '任意连续90日最多减总股本 ' + quotaPct + '%，这一轮最多还能减 ' + Math.max(0, remain).toLocaleString() + ' 股' };
  var freeShares = _capListedFounderShares(st) - L.pledge.shares;
  if (shares > freeShares)
    return { ok: false, reason: '能减的只有没押出去的股份，你现在没质押的持股是 ' + Math.max(0, freeShares).toLocaleString() + ' 股' };
  var sellFromDay = capAddTradingDays(day, CAP_LISTED_PARAMS.reducePreDiscloseTradingDays);
  L.reducePlan = { shares: shares, method: method, day: day, sellFromDay: sellFromDay };
  capListedDisclose('减持', '行无疆控股股东减持股份预披露公告',
    '创始人计划自' + _capListedDateLabel(sellFromDay) + '起以' + (method === 'block' ? '大宗交易' : '集中竞价')
    + '方式减持不超过 ' + shares.toLocaleString() + ' 股（占总股本 '
    + Math.round(shares / L.sharesTotal * 10000) / 100 + '%），减持所得用于个人资金安排。');
  capEmit('reduce-plan');
  return { ok: true, shares: shares, method: method, sellFromDay: sellFromDay,
    reason: '减持计划已预披露：' + _capListedDateLabel(sellFromDay) + '起可以开始卖，最多减 ' + shares.toLocaleString() + ' 股；公告一出，股价先承压' };
}
function capFounderCreditApply() {
  var st = capState(), L = capListedNormalize(st);
  if (!_capListedIsListed(st)) return { ok: false, reason: '公司还没挂牌上市，股份没有市价，银行没法按股价授信' };
  var day = capDay();
  if (L.creditApp && L.creditApp.expireDay >= day)
    return { ok: false, reason: '授信额度已经批了：' + capMoneyC(L.creditApp.limitC) + '，用到 ' + _capListedDateLabel(L.creditApp.expireDay) + '，到期再续' };
  var mktC = _capListedFounderShares(st) * _capListedLastPriceC(st);
  var limitC = Math.round(mktC * CAP_LISTED_PARAMS.creditLinePct / 100);
  if (!(limitC > 0)) return { ok: false, reason: '按当前股价算不出额度，先等行情恢复' };
  L.creditApp = { day: day, limitC: limitC, expireDay: day + 365 };
  try { _capLedger(st, 'founderBank', '授信批复', 0,
    '私人银行批复授信额度 ' + capMoneyC(limitC) + '（按持股市值 ' + CAP_LISTED_PARAMS.creditLinePct + '% 核定），用到 ' + _capListedDateLabel(day + 365), L.code); } catch (e) {}
  capEmit('credit');
  return { ok: true, limitC: limitC, expireDay: day + 365,
    reason: '授信批下来了：额度 ' + capMoneyC(limitC) + '，按持股市值 ' + CAP_LISTED_PARAMS.creditLinePct + '% 核定、随市值浮动，用到 ' + _capListedDateLabel(day + 365) + '；已质押融资会占用额度' };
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
    if (typeof GAME.on === 'function' && !GAME._capListedHook) {
      GAME._capListedHook = true;
      GAME.on('time', function () { try { capListedTick(); } catch (e) {} });
    }
    return true;
  } catch (e) { return false; }
}
try { capListedInstall(); } catch (e) {}
