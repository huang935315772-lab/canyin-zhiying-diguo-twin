/* ================= 资本市场中心 · 一期（sandbox/capital/capital.js） =================
 * 依据：sandbox/CAPITAL-DESIGN.md 全文，选择题一律用稿中推荐值。
 * 一期范围（稿 §16）：capital 域 + 双账户骨架 + §3 三条通道全通（分红/薪酬/注资，
 * 含审批衔接与个税）+ 公司内部调拨 + A股全套规则（日历/T+1/涨跌停/费用分项）+
 * 日线行情引擎与撮合清算（§6/§7）+ 场内 ETF + 行情总览与个股页（日线 K 线、
 * 盘口展示、财报三表）+ 自选与提醒 + 银行与资产管理只读衔接（§12.1）。
 * 二期起（港股/美股/场外基金）、三期（期货/期权/两融）、四期（IPO 等）不在一期，
 * 界面按稿 §15 呈现为「尚无可交易合约/暂无发行安排」等世界内说法，见文末清单。
 *
 * 隔离（稿 §3.1）：GAME.mut.capital.* 是两套账户唯一写入口；不存在公司现金→
 * 个人账户的直达函数，transfer 只认 §3.2 四种 kind。公司现金进出只走
 * GAME.mut.money（元），资本域内部一律整数分（字段带 C 后缀，稿 §2.3）。
 * 账务铁律见稿 §7.3 的 12 条不变量（11 条为三期，一期落 1–10 与 12）。
 * 行情：日线是唯一价格真相（§5.2/§6）；分钟线由日线推演、只做展示。
 * 所有可交易行情一律标注「模拟行情」；个股一律虚构名（稿 §13.1）。
 * 本文件不改 SIM：日推进自订 GAME.on('time')，按 day 去重、逐日补齐（稿 §2.1
 * 的日界挂接按共享契约译为 time 事件订阅，与 delivery/bank 同款）。
 * 红线：3.85% 存量贷款（op385）与 ¥180 万旧贷一行不碰；不读不写 money.loans。
 * 参数区位置：本文件头注释之后即 CAP_PARAMS 参数区，可调数值集中于此。
 */
var CAP_READY = false;

/* ================= 参数区 CAP_PARAMS（稿：数值集中放置） ================= */
var CAP_PARAMS = {
  seedBase: 20261204,          // 引擎种子基数（稿 §6.2：由 SIM.seed 派生，见 capSeed）
  startDay: 214,               // 开局锚点天（稿 §2.2 regime.sinceDay 示例 / store.js 锚点）
  /* 创始人开局（稿 §17 拍板 2/3/4 推荐值） */
  founderBankC: 150000000,     // 个人银行账户开局 ¥150 万（分）
  founderSalaryMonthlyC: 6000000, // 创始人月薪 ¥6 万/月（分，通道二）
  equity: { founderPct: 78, platformPct: 12, investorPct: 10 }, // 持股 78/12/10
  regCapitalC: 1000000000,     // 注册资本 ¥1,000 万（分）：注资稀释按注册资本口径重算（稿 §3.2 通道三）
  preferredBoard: 'SH',        // 上市首选 A股主板（稿 §17 拍板 5 推荐，四期用）
  /* A股规则表（稿 §4.1）：撮合/清算/界面只读此表 */
  rulesA: {
    mkt: 'A', lot: 100, tPlusShares: 1, settleDays: 1, tickC: 1,
    limitPct: 0.10, limitPctST: 0.05,
    commissionRate: 0.00025, commissionMinC: 500,   // 佣金 0.025% 双边、最低 ¥5
    stampRate: 0.0005,                              // 印花税 0.05% 仅卖出（稿 §4.1 / 任务书）
    transferRate: 0.00001,                          // 过户费 0.001% 双边
    sessions: [[570, 690], [780, 900]],             // 9:30–11:30、13:00–15:00（游戏分钟）
  },
  rulesETF: { // 场内 ETF（稿 §4.4）：同 A股时段/T+1/佣金，无印花税、无过户费
    mkt: 'ETF', lot: 100, tPlusShares: 1, settleDays: 1, tickC: 1,
    limitPct: 0.10, commissionRate: 0.00025, commissionMinC: 500,
    stampRate: 0, transferRate: 0, premiumBand: 0.003, // 市价围绕净值 ±0.3%
    sessions: [[570, 690], [780, 900]],
  },
  /* 薪酬个税简化月度预扣表（稿 §11.3）：[上限(分), 税率, 速算扣除(分)] */
  salaryTaxBrackets: [[300000, 0.03, 0], [1200000, 0.10, 21000], [2500000, 0.20, 141000], [3500000, 0.25, 266000], [Infinity, 0.30, 441000]],
  dividendTaxRatePreIPO: 0.20, // 未上市分红个税 20%（稿 §3.2 通道一）
  /* 持股期差别化股息税（稿 §11.3，A股）：>1年免 / 1月–1年 10% / <1月 20% */
  divTaxBands: [{ minDays: 365, rate: 0 }, { minDays: 30, rate: 0.10 }, { minDays: 0, rate: 0.20 }],
  /* 市场状态机（稿 §8.1）：阈值与驻留 */
  regime: {
    bullRet60: 0.12, bullExitRet60: 0.03, bearRet60: -0.12, bearExitRet60: -0.03,
    crisisDrawdown20: 0.15, crisisNeed: 2, crisisExitRatio: 0.60, crisisExitDays: 10,
    minStayTradingDays: 20,                       // 最短驻留（稿 §8.1 迟滞）
    drift: { '牛市': 0.0010, '熊市': -0.0010, '震荡': 0, '危机': -0.0020 }, // 日漂移中枢（稿 §8.1 区间中值）
    volMult: { '牛市': 0.9, '熊市': 1.3, '震荡': 1.0, '危机': 2.2 },
    volMultIndustry: { '繁荣': 1.0, '平稳': 1.0, '寒冬': 1.15 },
  },
  industryCycle: { hot: 0.02, cold: -0.02 },      // 餐饮周期判定：全市餐饮消费增速（稿 §8.1，读 citystats 守卫）
  corpSecGuardPct: 50,         // 集团证券仓位护栏：>50% 总资金禁止（稿 §8.3 / 任务书契约 9）
  corpSecApprPct: 30,          // 仓位 >30% 或单笔 >¥50 万，任一满足即需审批（稿 §8.3 / §3.2「或」口径，2026-12-04 定案；一期以 opts.approved 承接审批结果）
  slippage: [[0.001, 0.0005], [0.01, 0.005], [0.05, 0.015]], // 市价滑点档（稿 §6.3：金额/日均成交额 → 滑点）
  shockBands: { finBad: [-0.15, -0.08], finGood: [0.05, 0.10], news: [-0.03, 0.03], rivalOpen: [0.02, 0.05], rivalOpenDone: [0.01, 0.03], rivalPromo: [-0.06, -0.03], rivalStance: [-0.05, -0.02], rivalPoach: [0.01, 0.03], rivalSite: [0.02, 0.04], rivalFinance: [0.03, 0.06], rivalDish: [0.01, 0.04] }, // 事件冲击幅度表（稿 §6.1；rival* 为 v2.10 对手大动作；rivalPoach/rivalSite/rivalFinance/rivalDish 为 v2.11 新增）
  event: { // 事件口参数（v2.9，稿 §6.1/§8.1/§8.2）：幅度走 shockBands，触发阈值与冷却集中于此
    finGoodYoY: 0.50,          // 财报利好阈值：净利润同比 > +50% 或由亏转盈（暴雷 −50% 对称，§10 业绩预告 ±50%）
    industryCooldownDays: 10,  // 行业动向事件冷却（交易日，防周期档位横跳刷屏）
    creditCooldownDays: 10,    // 信贷松紧事件冷却（交易日）
    indexDropPct: 0.05,        // 大盘单日暴跌阈值：沪深300 单日跌幅 >5%（稿 §8.2）
    indexDropCooldownDays: 5,  // 大盘暴跌新闻冷却（交易日）
    rivalCooldownDays: 5,      // 对手大动作冷却（交易日，按品牌 + kind 计，v2.10）
    creditQuotaTight: -0.2,    // 信贷收紧阈值：银行 quota < −0.2 计收紧（capEvalRegime 与事件口 ② 共用，v2.10）
    creditTightShare: 0.5,     // 信贷收紧占比阈值：收紧银行占比 > 50% 计收紧（同上，v2.10）
  },
  ledgerCap: 2000, tradesCap: 2000,               // 流水/成交保留（稿 §14）
  barsRing: 250, fxRing: 250,                     // 对手股日线/汇率环形缓冲（稿 §14）
  finQuartersKeep: 8,                             // 财报快照保留季数（稿 §9.3/§14）
  newsCap: 120,                                   // 市场新闻上限（稿 §2.2）
  showRealPanel: false,                           // 真实数据只读面板默认不启用（稿 §13.1 / §17 拍板 1 推荐）
  fxInit: { HKD: 92, USD: 718 },                  // 汇率初值：100 外币 = 人民币（分）（稿 §2.2）
};
/* 交易日历假日表（稿 §4.5）：2026–2028 中国法定节假日（月-日，近似交易所口径，
 * 补班日不开市）；2029 年起由 capHolidayApprox 按固定公历假日近似生成。 */
var CAP_HOLIDAYS_CN = {
  2026: ['01-01', '02-16', '02-17', '02-18', '02-19', '02-20', '02-21', '02-22', '04-04', '04-05', '04-06', '05-01', '05-02', '05-03', '05-04', '05-05', '06-19', '06-20', '06-21', '09-25', '09-26', '09-27', '10-01', '10-02', '10-03', '10-04', '10-05', '10-06', '10-07'],
  2027: ['01-01', '02-05', '02-06', '02-07', '02-08', '02-09', '02-10', '02-11', '04-03', '04-04', '04-05', '05-01', '05-02', '05-03', '06-09', '06-10', '06-11', '09-15', '09-16', '09-17', '10-01', '10-02', '10-03', '10-04', '10-05', '10-06', '10-07'],
  2028: ['01-01', '01-26', '01-27', '01-28', '01-29', '01-30', '01-31', '02-01', '04-04', '04-05', '04-06', '05-01', '05-02', '05-03', '06-27', '06-28', '06-29', '10-01', '10-02', '10-03', '10-04', '10-05', '10-06', '10-07'],
};
/* ================= 一期标的池（稿 §9.1：24 只 A股 + 4 指数 + 3 ETF） =================
 * 字段：sym 代码 / name 虚构名 / ind 行业 / kind stock|index|etf / anchorC 初始锚(分)
 * sharesOut 总股本(股) / growth 年增速参数 / vol 日波动 / quality 经营质量 0–100 /
 * divRate 分红率区间中值 / peBand 行业估值带 / rival rivals 品牌 id（对手股）/ st */
var CAP_POOL = [
  /* 指数（不可直接交易，稿 §9.1） */
  { sym: '000001.SH', name: '上证指数', ind: '指数', kind: 'index', anchorC: 384200, basePts: 3842 },
  { sym: '399001.SZ', name: '深证成指', ind: '指数', kind: 'index', anchorC: 1398500, basePts: 13985 },
  { sym: '399006.SZ', name: '创业板指', ind: '指数', kind: 'index', anchorC: 321600, basePts: 3216 },
  { sym: '000300.SH', name: '沪深300', ind: '指数', kind: 'index', anchorC: 465800, basePts: 4658 },
  /* ETF（稿 §4.4/§9.1） */
  { sym: '510300.SH', name: '沪深300ETF', ind: 'ETF', kind: 'etf', track: '000300.SH', anchorC: 468, sharesOut: 8200000000, growth: 0.06, vol: 0.011, quality: 80, divRate: 0.012 },
  { sym: '159915.SZ', name: '创业板ETF', ind: 'ETF', kind: 'etf', track: '399006.SZ', anchorC: 214, sharesOut: 5600000000, growth: 0.09, vol: 0.016, quality: 78, divRate: 0.002 },
  { sym: '510880.SH', name: '红利ETF', ind: 'ETF', kind: 'etf', track: '000300.SH', anchorC: 312, sharesOut: 3900000000, growth: 0.04, vol: 0.009, quality: 82, divRate: 0.045 },
  /* 餐饮同行（稿 §9.2：读 rivals 域，缺席降级自有参数） */
  { sym: '603901.SH', name: '粤陈记', ind: '餐饮', kind: 'stock', rival: 'yuechen', anchorC: 2860, sharesOut: 420000000, growth: 0.10, vol: 0.020, quality: 88, divRate: 0.018, peBand: [18, 30] },
  { sym: '002902.SZ', name: '味先生', ind: '餐饮', kind: 'stock', rival: 'weixiansheng', anchorC: 1240, sharesOut: 680000000, growth: 0.14, vol: 0.026, quality: 62, divRate: 0.004, peBand: [14, 24] },
  { sym: '603902.SH', name: '老广记', ind: '餐饮', kind: 'stock', rival: 'laoguang', anchorC: 1980, sharesOut: 560000000, growth: 0.12, vol: 0.022, quality: 70, divRate: 0.010, peBand: [16, 26] },
  { sym: '002903.SZ', name: '点都德式茶楼', ind: '餐饮', kind: 'stock', rival: 'diandou', anchorC: 1675, sharesOut: 380000000, growth: 0.08, vol: 0.019, quality: 78, divRate: 0.015, peBand: [17, 28] },
  /* 白酒 */
  { sym: '600101.SH', name: '江南春酒业', ind: '白酒', kind: 'stock', anchorC: 8640, sharesOut: 260000000, growth: 0.07, vol: 0.017, quality: 90, divRate: 0.028, peBand: [20, 32] },
  { sym: '600102.SH', name: '岭南窖藏', ind: '白酒', kind: 'stock', anchorC: 4320, sharesOut: 310000000, growth: 0.05, vol: 0.018, quality: 84, divRate: 0.024, peBand: [18, 30] },
  /* 银行（虚构名，稿 §9.1） */
  { sym: '601101.SH', name: '江南银行', ind: '银行', kind: 'stock', anchorC: 685, sharesOut: 9800000000, growth: 0.04, vol: 0.010, quality: 86, divRate: 0.042, peBand: [5, 8] },
  { sym: '601102.SH', name: '南粤银行', ind: '银行', kind: 'stock', anchorC: 542, sharesOut: 7200000000, growth: 0.05, vol: 0.011, quality: 80, divRate: 0.038, peBand: [5, 9] },
  /* 医药 */
  { sym: '600201.SH', name: '康和药业', ind: '医药', kind: 'stock', anchorC: 2340, sharesOut: 890000000, growth: 0.09, vol: 0.021, quality: 82, divRate: 0.011, peBand: [22, 36] },
  { sym: '002201.SZ', name: '安济生物', ind: '医药', kind: 'stock', anchorC: 3180, sharesOut: 460000000, growth: 0.13, vol: 0.027, quality: 76, divRate: 0.003, peBand: [30, 50] },
  /* 新能源 */
  { sym: '300101.SZ', name: '晴川光伏', ind: '新能源', kind: 'stock', anchorC: 1890, sharesOut: 1250000000, growth: 0.16, vol: 0.030, quality: 72, divRate: 0.002, peBand: [16, 28] },
  { sym: '300102.SZ', name: '澜江锂电', ind: '新能源', kind: 'stock', anchorC: 4260, sharesOut: 980000000, growth: 0.15, vol: 0.029, quality: 74, divRate: 0.004, peBand: [18, 30] },
  { sym: '300103.SZ', name: '逐风新能源', ind: '新能源', kind: 'stock', anchorC: 1470, sharesOut: 760000000, growth: 0.11, vol: 0.026, quality: 68, divRate: 0.006, peBand: [15, 26] },
  /* 科技 */
  { sym: '002301.SZ', name: '星图半导体', ind: '科技', kind: 'stock', anchorC: 5820, sharesOut: 640000000, growth: 0.18, vol: 0.031, quality: 79, divRate: 0.001, peBand: [32, 55] },
  { sym: '002302.SZ', name: '明衡软件', ind: '科技', kind: 'stock', anchorC: 3640, sharesOut: 520000000, growth: 0.14, vol: 0.027, quality: 81, divRate: 0.005, peBand: [28, 45] },
  { sym: '300201.SZ', name: '澜芯科技', ind: '科技', kind: 'stock', anchorC: 2980, sharesOut: 710000000, growth: 0.17, vol: 0.030, quality: 75, divRate: 0.002, peBand: [30, 52] },
  /* 地产 */
  { sym: '600301.SH', name: '江湾置业', ind: '地产', kind: 'stock', anchorC: 860, sharesOut: 2100000000, growth: 0.01, vol: 0.020, quality: 58, divRate: 0.020, peBand: [6, 12] },
  { sym: '000901.SZ', name: '南城地产', ind: '地产', kind: 'stock', anchorC: 645, sharesOut: 1800000000, growth: 0.00, vol: 0.021, quality: 55, divRate: 0.016, peBand: [6, 11] },
  /* 消费 */
  { sym: '603401.SH', name: '清源食品', ind: '消费', kind: 'stock', anchorC: 2760, sharesOut: 430000000, growth: 0.08, vol: 0.018, quality: 85, divRate: 0.019, peBand: [18, 28] },
  { sym: '603402.SH', name: '美庭家居', ind: '消费', kind: 'stock', anchorC: 2130, sharesOut: 390000000, growth: 0.06, vol: 0.019, quality: 77, divRate: 0.013, peBand: [14, 24] },
  { sym: '002401.SZ', name: '乐活零售', ind: '消费', kind: 'stock', anchorC: 1180, sharesOut: 860000000, growth: 0.07, vol: 0.020, quality: 73, divRate: 0.009, peBand: [15, 25] },
  /* 物流 */
  { sym: '603501.SH', name: '顺岭物流', ind: '物流', kind: 'stock', anchorC: 1540, sharesOut: 920000000, growth: 0.09, vol: 0.019, quality: 80, divRate: 0.012, peBand: [16, 26] },
  { sym: '603502.SH', name: '粤通供应链', ind: '物流', kind: 'stock', anchorC: 1320, sharesOut: 680000000, growth: 0.10, vol: 0.020, quality: 78, divRate: 0.010, peBand: [15, 25] },
  /* 农业（含 1 只 ST 风险股，稿 §4.1/§9.1） */
  { sym: '600701.SH', name: '*ST丰禾', ind: '农业', kind: 'stock', st: true, anchorC: 385, sharesOut: 540000000, growth: -0.04, vol: 0.034, quality: 34, divRate: 0, peBand: [10, 20] },
];
var CAP_INDUSTRIES = ['餐饮', '白酒', '银行', '医药', '新能源', '科技', '地产', '消费', '物流', '农业'];

/* ================= 小工具 ================= */
function _capClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _capHash(s) { s = String(s == null ? '' : s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h | 0); }
function _capRng(seed) { var a = (seed >>> 0) || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function capSeed() { // 稿 §6.2：随机流由 SIM.seed 派生；SIM 缺席时用参数基数
  var s = CAP_PARAMS.seedBase;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.seed === 'number') s = (SIM.seed * 7919 + 104729) >>> 0; } catch (e) {}
  return s || CAP_PARAMS.seedBase;
}
function capDay() { try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {} return CAP_PARAMS.startDay; }
function capMin() { try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.min || 0; } catch (e) {} return 630; }
function capDate(day) { try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {} return new Date(2026, 11, 3 + (day - 214)); }
function capDateTxt(day) { try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {} var dt = capDate(Math.floor(day) || 214); return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日'; }
function capMoneyC(c) { return '¥' + ((c || 0) / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function capPriceC(c) { return ((c || 0) / 100).toFixed(2); }
function capEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function capEmit(type) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('capital', { type: type || 'update' }); } catch (e) {}
}
function capPoolOf(sym) { for (var i = 0; i < CAP_POOL.length; i++) if (CAP_POOL[i].sym === sym) return CAP_POOL[i]; return null; }
function capRulesFor(inst) { return (inst && inst.kind === 'etf') ? CAP_PARAMS.rulesETF : CAP_PARAMS.rulesA; }

/* ================= 状态：GAME.state.capital 懒种子（稿 §2.2，照 delivery.js delivState 写法） ================= */
function capSeedState() {
  var day = capDay();
  var st = {
    regime: { state: '震荡', sinceDay: day, minUntil: day + CAP_PARAMS.regime.minStayTradingDays, timeline: [{ fromDay: day, state: '震荡' }], stress: 0, stayDays: 0, crisisCalmDays: 0 },
    industryCycle: '平稳',           // 餐饮行业周期：繁荣/平稳/寒冬（稿 §8.1）
    fx: { HKD: CAP_PARAMS.fxInit.HKD, USD: CAP_PARAMS.fxInit.USD },
    fxHist: [],                      // 汇率 250 日环形（稿 §14 实存例外）
    inst: {},                        // 标的主数据+动态状态（稿 §2.2）
    bars: {},                        // 仅对手股日线环形缓冲实存（稿 §14）；其余标的日线按种子重演（capBar）
    accounts: {
      founder: { bankC: CAP_PARAMS.founderBankC, sec: { availC: 0, frozenC: 0, unsettledC: 0, lots: [] }, fut: null, pos: {}, salaryMonthlyC: CAP_PARAMS.founderSalaryMonthlyC, divTaxHist: [], lastSalaryKey: '' },
      corp: { sec: { availC: 0, frozenC: 0, unsettledC: 0, lots: [] }, fut: null, pos: {}, bonds: [], equity: [], subs: [], bondLiabC: 0 },
      /* 家族持股分红单独走账（v2.38）：家族那份不进创始人个人账户、也不混进
       * 其他股东应付；设了家族信托就进信托，没设先进这个家族账户单独留存。 */
      family: { bankC: 0, divTaxHist: [], divTotalC: 0 },
    },
    equityStruct: { founderPct: CAP_PARAMS.equity.founderPct, familyPct: 0, platformPct: CAP_PARAMS.equity.platformPct, investorPct: CAP_PARAMS.equity.investorPct, optionPoolPct: 0, employeePct: 0, bondholderPct: 0, treasuryPct: 0, esop2Pct: 0, regCapitalC: CAP_PARAMS.regCapitalC, history: [{ day: day, kind: '开局', note: '创始人 78% · 员工持股平台 12% · 早期投资人 10%' }] },
    listingPrep: null,               // v2.43 上市后市值管理预备（投资者关系/股权激励/并购基金），capListingPrepNormalize 懒补齐；开局全零、不动任何既有数字
    payablesC: 0,                    // 分红时其他股东应付份额（稿 §3.2 通道一：不进任何个人账户）
    taxPayableC: 0,                  // 公司代扣个税待缴（分红/薪酬代扣，备忘）
    orders: [], trades: [], ledger: [],
    ledgerArchive: [], tradesArchive: [], // 超过保留条数的年度汇总（稿 §14）
    corpActions: [], watch: [], alerts: [],
    ipo: null,                       // 上市筹备进程（v2.31，稿 §10，只到定价）；未启动恒 null，定价完成也不算上市
    marketNews: [],
    pendingChannels: [],             // 待审批执行的通道单（分红/注资的发起记录，稿 §12.2 衔接）
    seq: 0, tradeSeq: 0, orderSeq: 0, ledgerSeq: 0,
    seedDay: day, _day: day - 1, _min: -1, _genDay: day - 1, _evtRivalDay: day - 1, // v2.10：对手大动作消费水位（只消费 day < 当日的 rivals 大事记条目）
  };
  CAP_POOL.forEach(function (p) {
    st.inst[p.sym] = {
      sym: p.sym, mkt: p.sym.slice(-2), name: p.name, ind: p.ind, kind: p.kind, lot: 100,
      sharesOut: p.sharesOut || 0, anchorC: p.anchorC, lastCloseC: p.anchorC, prevCloseC: p.anchorC,
      fin: { quarters: [] }, status: '上市', st: !!p.st, rival: p.rival || null, track: p.track || null,
      openC: p.anchorC, highC: p.anchorC, lowC: p.anchorC, volShares: 0,
    };
  });
  return st;
}
function capState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.capital : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object') {
    st = capSeedState();
    try { GAME.state.capital = st; } catch (e) {}
    _capLedger(st, 'founderBank', '开局', CAP_PARAMS.founderBankC, '个人银行账户开局资产', 'seed');
    if (typeof capListingPrepNormalize === 'function') capListingPrepNormalize(st); // v2.43 预备域全零种子
    capEnsureFinAll(st);
    return st;
  }
  /* 旧档缺省补齐（稿 §14：旧档无此域保持 null 懒种子；有域缺字段逐项兜底） */
  if (!st.regime) st.regime = capSeedState().regime;
  if (!st.fx) st.fx = { HKD: CAP_PARAMS.fxInit.HKD, USD: CAP_PARAMS.fxInit.USD };
  if (!st.fxHist) st.fxHist = [];
  if (typeof st._evtPrevCycle !== 'string') st._evtPrevCycle = st.industryCycle || '平稳'; // v2.9 事件口：上一日餐饮周期档位
  if (typeof st._evtPrevCreditTight !== 'boolean') st._evtPrevCreditTight = null;          // v2.9 事件口：上一日信贷是否收紧
  if (!st._evtLast || typeof st._evtLast !== 'object') st._evtLast = {};                    // v2.9 事件口：各类事件上次触发日
  if (typeof st._evtRivalDay !== 'number') st._evtRivalDay = capDay() - 1;                 // v2.10：对手大动作消费水位，老档只消费此后新条目、不回放历史大事记
  if (!st.inst) st.inst = {};
  if (!st.bars) st.bars = {};
  if (!st.accounts) st.accounts = capSeedState().accounts;
  if (!st.accounts.founder.sec) st.accounts.founder.sec = { availC: 0, frozenC: 0, unsettledC: 0, lots: [] };
  if (!st.accounts.corp.sec) st.accounts.corp.sec = { availC: 0, frozenC: 0, unsettledC: 0, lots: [] };
  if (!st.accounts.founder.pos) st.accounts.founder.pos = {};
  if (!st.accounts.corp.pos) st.accounts.corp.pos = {};
  if (!st.accounts.family || typeof st.accounts.family !== 'object') st.accounts.family = { bankC: 0, divTaxHist: [], divTotalC: 0 }; // v2.38 旧档补家族分红账户
  if (typeof st.accounts.family.bankC !== 'number' || !isFinite(st.accounts.family.bankC)) st.accounts.family.bankC = 0;
  if (!Array.isArray(st.accounts.family.divTaxHist)) st.accounts.family.divTaxHist = [];
  if (typeof st.accounts.family.divTotalC !== 'number' || !isFinite(st.accounts.family.divTotalC)) st.accounts.family.divTotalC = 0;
  if (!st.equityStruct) st.equityStruct = capSeedState().equityStruct;
  if (typeof st.equityStruct.familyPct !== 'number' || !isFinite(st.equityStruct.familyPct)) st.equityStruct.familyPct = 0; // v2.38 旧档无家族持股按 0
  if (typeof st.equityStruct.optionPoolPct !== 'number' || !isFinite(st.equityStruct.optionPoolPct)) st.equityStruct.optionPoolPct = 0; // v2.43 旧档无期权池按 0
  if (typeof st.equityStruct.employeePct !== 'number' || !isFinite(st.equityStruct.employeePct)) st.equityStruct.employeePct = 0; // v2.43 旧档无员工行权持股按 0
  ['bondholderPct', 'treasuryPct', 'esop2Pct'].forEach(function (k) { // 持股回写新增三类股东，旧档按 0
    if (typeof st.equityStruct[k] !== 'number' || !isFinite(st.equityStruct[k])) st.equityStruct[k] = 0;
  });
  if (typeof capListingPrepNormalize === 'function') capListingPrepNormalize(st); // v2.43 旧档补预备域（全零，不改既有数字）
  if (!Array.isArray(st.orders)) st.orders = [];
  if (!Array.isArray(st.trades)) st.trades = [];
  if (!Array.isArray(st.ledger)) st.ledger = [];
  if (!Array.isArray(st.ledgerArchive)) st.ledgerArchive = [];
  if (!Array.isArray(st.tradesArchive)) st.tradesArchive = [];
  if (!Array.isArray(st.corpActions)) st.corpActions = [];
  if (!Array.isArray(st.watch)) st.watch = [];
  if (!Array.isArray(st.alerts)) st.alerts = [];
  if (!Array.isArray(st.marketNews)) st.marketNews = [];
  if (!Array.isArray(st.pendingChannels)) st.pendingChannels = [];
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st.tradeSeq !== 'number') st.tradeSeq = st.trades.length;
  if (typeof st.orderSeq !== 'number') st.orderSeq = 0;
  if (typeof st.ledgerSeq !== 'number') st.ledgerSeq = st.ledger.length;
  if (typeof st._day !== 'number') st._day = capDay() - 1;
  if (typeof st._genDay !== 'number') st._genDay = st.seedDay ? st.seedDay - 1 : capDay() - 1;
  CAP_POOL.forEach(function (p) { if (!st.inst[p.sym]) st.inst[p.sym] = capSeedState().inst[p.sym]; });
  if (st.ipo === undefined) st.ipo = null; // v2.31：旧档无筹备进程
  if (typeof capIpoNormalize === 'function') capIpoNormalize(st); // 旧档筹备对象缺字段补齐
  return st;
}
function capAcct(st, acct) { return acct === 'corp' ? st.accounts.corp : st.accounts.founder; }
function capSec(st, acct) { return capAcct(st, acct).sec; }
/* 流水只追加（不变量 8）：唯一写入口，条目写入后从不修改；超限按年归档汇总（稿 §14）。
 * acct 取值：founderBank / founderSec / corpSec / company（公司现金侧备忘，金额为分换算）。
 * deltaC = 该账户现金类合计（银行余额，或证券三桶之和）的变化；桶内挪动 deltaC=0 并以 bucket 记对子。 */
function _capLedger(st, acct, kind, deltaC, note, ref, bucket) {
  st.ledgerSeq++;
  var bal = 0;
  if (acct === 'founderBank') bal = st.accounts.founder.bankC;
  else if (acct === 'familyBank') bal = (st.accounts.family && st.accounts.family.bankC) || 0;
  else if (acct === 'familyTrust') { try { bal = GAME.state.founderLife.legacy.trust.balanceC || 0; } catch (e) { bal = 0; } }
  else if (acct === 'founderSec' || acct === 'corpSec') { var s = capSec(st, acct === 'corpSec' ? 'corp' : 'founder'); bal = s.availC + s.frozenC + s.unsettledC; }
  else if (acct === 'company') { try { bal = (GAME.state.money.cash || 0) * 100; } catch (e) { bal = 0; } }
  else if (acct === 'mafund') { try { var _mf = st.listingPrep && st.listingPrep.mafund; bal = (_mf && _mf.active) ? (_mf.active.cashC || 0) : 0; } catch (e) { bal = 0; } } // v2.43 并购基金现金（基金的钱，不是公司现金）
  var e = { lid: 'L' + st.ledgerSeq, day: capDay(), min: capMin(), acct: acct, kind: kind, deltaC: Math.round(deltaC || 0), balAfterC: bal, ref: ref || '', note: note || '', bucket: bucket || null };
  st.ledger.push(e);
  if (st.ledger.length > CAP_PARAMS.ledgerCap) _capArchiveOld(st, 'ledger');
  return e;
}
function _capArchiveOld(st, which) {
  var arr = which === 'ledger' ? st.ledger : st.trades;
  var capN = which === 'ledger' ? CAP_PARAMS.ledgerCap : CAP_PARAMS.tradesCap;
  if (arr.length <= capN) return;
  var cut = arr.splice(0, arr.length - capN);
  var byYear = {};
  cut.forEach(function (x) {
    var y = capDate(x.day || capDay()).getFullYear();
    var a = byYear[y] || (byYear[y] = { year: y, count: 0, deltaSumC: 0, amtSumC: 0, feeSumC: 0 });
    a.count++;
    if (which === 'ledger') a.deltaSumC += x.deltaC || 0;
    else { a.amtSumC += x.amtC || 0; a.feeSumC += x.fees ? (x.fees.totalC || 0) : 0; }
  });
  Object.keys(byYear).forEach(function (y) {
    var ex = null;
    (which === 'ledger' ? st.ledgerArchive : st.tradesArchive).forEach(function (a) { if (a.year === byYear[y].year) ex = a; });
    if (ex) { ex.count += byYear[y].count; ex.deltaSumC += byYear[y].deltaSumC; ex.amtSumC += byYear[y].amtSumC; ex.feeSumC += byYear[y].feeSumC; }
    else (which === 'ledger' ? st.ledgerArchive : st.tradesArchive).push(byYear[y]);
  });
}
function capNews(st, text, sym) {
  st.marketNews.unshift({ day: capDay(), text: text, sym: sym || '' });
  if (st.marketNews.length > CAP_PARAMS.newsCap) st.marketNews.length = CAP_PARAMS.newsCap;
}

/* ================= 交易日历（稿 §4.5，A股） ================= */
function capHolidaySet(year) {
  if (CAP_HOLIDAYS_CN[year]) return CAP_HOLIDAYS_CN[year];
  /* 2029 年起近似表（稿 §4.5）：固定公历假日 + 春节/中秋按年漂移的粗近似，代码注释标明近似口径 */
  return ['01-01', '02-14', '02-15', '02-16', '02-17', '02-18', '02-19', '04-04', '04-05', '04-06', '05-01', '05-02', '05-03', '06-19', '06-20', '09-24', '09-25', '09-26', '10-01', '10-02', '10-03', '10-04', '10-05', '10-06', '10-07'];
}
function capIsTradingDay(day) {
  var dt = capDate(day);
  var wd = dt.getDay();
  if (wd === 0 || wd === 6) return false;
  var key = String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  return capHolidaySet(dt.getFullYear()).indexOf(key) < 0;
}
function capNextTradingDay(day) { var d = day + 1, guard = 0; while (!capIsTradingDay(d) && guard++ < 15) d++; return d; }
function capPrevTradingDay(day) { var d = day - 1, guard = 0; while (!capIsTradingDay(d) && guard++ < 15) d--; return d; }
function capAddTradingDays(day, n) { var d = day; while (n > 0) { d = capNextTradingDay(d); n--; } while (n < 0) { d = capPrevTradingDay(d); n++; } return d; }
function capIsMarketOpen(day, min) {
  if (!capIsTradingDay(day)) return false;
  var ss = CAP_PARAMS.rulesA.sessions;
  for (var i = 0; i < ss.length; i++) if (min >= ss[i][0] && min < ss[i][1]) return true;
  return false;
}

/* ================= 财报生成（稿 §9.2/§9.3） =================
 * 非餐饮：轻量经营模型（行业周期 + 质量 + 种子噪声），按季生成三表关键行，发布后只追加。
 * 餐饮同行：守卫读 rivals 域（品牌门店数/quality/priceIdx/cash）；rivals 缺席时降级
 * 为本模块自有参数（CAP_POOL 的 growth/quality），并在 inst.fin.source 注明 '自有参数'。 */
function capRivalBrand(rivalId) {
  try {
    var rv = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null;
    if (rv && Array.isArray(rv.brands)) for (var i = 0; i < rv.brands.length; i++) if (rv.brands[i].id === rivalId) return rv.brands[i];
  } catch (e) {}
  return null;
}
function capQuarterOf(day) { var dt = capDate(day); return { year: dt.getFullYear(), q: Math.floor(dt.getMonth() / 3) + 1 }; }
function capFinQuarter(st, inst, year, q) {
  var p = capPoolOf(inst.sym); if (!p) return null;
  var label = year + 'Q' + q;
  var rng = _capRng(capSeed() + _capHash(inst.sym + '|' + label));
  var growth = (p.growth || 0.05) / 4, quality = p.quality || 70, source = '经营测算';
  var stores = 0;
  if (p.rival) {
    var b = capRivalBrand(p.rival);
    if (b) { // 稿 §9.2：营收代理 = 门店数 × 单店营收基数（quality 与 priceIdx 推）
      stores = (b.storesGZ || 10) * 4; // 广州店数外推全国量级（代理口径，注释明示）
      growth = ((b.quality || quality) - 70) / 400 + (p.growth || 0.08) / 4;
      quality = b.quality || quality;
      source = '同行经营';
    } else source = '自家账目'; // rivals 缺席降级（任务书契约 6）
  }
  var baseRev = (p.sharesOut || 500000000) * (p.anchorC / 100) * 0.055; // 营收基数与市值量级挂钩（轻量模型）
  if (stores) baseRev = stores * 920000 * (0.8 + quality / 250);
  var season = 1 + (q === 4 ? 0.12 : q === 1 ? -0.06 : 0);
  var rev = baseRev * season * (1 + growth * ((year - 2026) * 4 + q)) * (0.94 + rng() * 0.12);
  var marginBand = inst.ind === '银行' ? [0.28, 0.38] : inst.ind === '白酒' ? [0.24, 0.34] : inst.ind === '地产' ? [0.02, 0.10] : inst.ind === '科技' || inst.ind === '新能源' ? [0.06, 0.16] : [0.05, 0.13];
  var margin = marginBand[0] + (marginBand[1] - marginBand[0]) * (quality / 100) + (rng() - 0.5) * 0.03;
  var badEvent = rng() < (100 - quality) / 900; // 治理风险：质量越低越易暴雷（稿 §9.1 经营质量参数）
  var net = rev * margin;
  if (badEvent) net = -rev * (0.02 + rng() * 0.05);
  var equity = (p.sharesOut || 500000000) * (p.anchorC / 100) * (0.32 + quality / 500);
  var assets = equity * (inst.ind === '银行' ? 9.5 : 1.9);
  return {
    label: label, year: year, q: q, source: source,
    revC: Math.round(rev * 100), netC: Math.round(net * 100),
    opCashC: Math.round(net * (0.85 + rng() * 0.5) * 100),
    assetsC: Math.round(assets * 100), liabC: Math.round((assets - equity) * 100), equityC: Math.round(equity * 100),
    epsC: Math.round(net * 100 / Math.max(1, p.sharesOut || 1) * 100) / 100,
    bad: !!badEvent, publishDay: 0,
  };
}
function capEnsureFinAll(st) {
  Object.keys(st.inst).forEach(function (sym) {
    var inst = st.inst[sym];
    if (inst.kind === 'index') return;
    if (!inst.fin.quarters.length) {
      var cur = capQuarterOf(st.seedDay || capDay());
      for (var back = 4; back >= 1; back--) {
        var y = cur.year, q = cur.q - back;
        while (q < 1) { q += 4; y--; }
        var f = capFinQuarter(st, inst, y, q);
        if (f) { f.publishDay = (st.seedDay || capDay()) - back * 20; inst.fin.quarters.push(f); }
      }
      _capRecomputeAnchor(st, inst);
    }
  });
}
/* 锚的财报口径（稿 §6.1）：锚以标的池初始锚为基准，由近四季盈利相对自身均值的
 * 偏离驱动（最新季盈利走强则锚上移、转亏则下移），钳制在 ±35% 内防单季噪声把锚
 * 带离市价量级；暴雷的跳变另走 finShock（稿 §8.2），不靠锚突变。 */
function _capAnchorFromFin(p, qs) {
  if (!qs.length) return p.anchorC;
  var avg = qs.reduce(function (n, f) { return n + (f.netC || 0); }, 0) / qs.length;
  var last = qs[qs.length - 1].netC || 0;
  if (avg <= 0) return Math.round(p.anchorC * (last > 0 ? 1.05 : 0.78));
  var ratio = last / avg;
  return Math.max(30, Math.round(p.anchorC * _capClamp(1 + (ratio - 1) * 0.35, 0.7, 1.35)));
}
function _capRecomputeAnchor(st, inst) {
  var p = capPoolOf(inst.sym); if (!p || inst.kind === 'index') return;
  if (inst.kind === 'etf') { inst.anchorC = p.anchorC; return; } // ETF 锚跟指数，不走财报（稿 §4.4）
  var qs = inst.fin.quarters.slice(-4);
  if (!qs.length) return;
  inst.anchorC = _capAnchorFromFin(p, qs);
}
/* 事件冲击统一通道（v2.9）：同标的同日多源冲击取和（先定叠加规则再写代码）。
 * finShock 单字段只能存一个冲击——同一目标日多次写入改为累加，目标日不同则
 * 替换（旧日冲击已过期）；写入后仍由 capDailyReturn 相加、受涨跌停钳制。 */
function _capAddShock(inst, day, ret) {
  if (!inst) return;
  if (inst.finShock && inst.finShock.day === day) inst.finShock.ret = (inst.finShock.ret || 0) + ret;
  else inst.finShock = { day: day, ret: ret };
}
/* 上年同期净利（财报利好判定用）：优先读已发布序列（存档事实），缺失时按种子
 * 重算（纯函数，稿 §6.2；餐饮同行重算读 rivals 当前态，只在发布日当场判定一次）。 */
function _capFinYoYNetC(st, inst, y, q) {
  var py = y - 1;
  for (var i = 0; i < inst.fin.quarters.length; i++) {
    var f = inst.fin.quarters[i];
    if (f.year === py && f.q === q) return f.netC;
  }
  var pf = capFinQuarter(st, inst, py, q);
  return pf ? pf.netC : null;
}
function capFinPublishDue(st, day) {
  /* 季后第 10 个交易日发布（稿 §9.3）：每季首个交易日后约 10 个交易日触发新季报 */
  var dt = capDate(day);
  var qStartMonth = Math.floor(dt.getMonth() / 3) * 3;
  var qStart = new Date(dt.getFullYear(), qStartMonth, 1);
  var startDay = day - Math.round((dt - qStart) / 86400000);
  if (day !== capAddTradingDays(startDay, 10)) return;
  Object.keys(st.inst).forEach(function (sym) {
    var inst = st.inst[sym];
    if (inst.kind === 'index') return;
    var pq = capQuarterOf(capAddTradingDays(day, -1));
    var y = pq.year, q = pq.q - 1; if (q < 1) { q = 4; y--; }
    if (inst.fin.quarters.some(function (f) { return f.year === y && f.q === q; })) return;
    var f = capFinQuarter(st, inst, y, q);
    if (!f) return;
    f.publishDay = day;
    inst.fin.quarters.push(f);
    if (inst.fin.quarters.length > CAP_PARAMS.finQuartersKeep) inst.fin.quarters.splice(0, inst.fin.quarters.length - CAP_PARAMS.finQuartersKeep);
    _capRecomputeAnchor(st, inst);
    if (f.bad) { // 财报暴雷（稿 §8.2）：发布在日界（当日日线已生成），冲击写入下一交易日
      var bandBad = CAP_PARAMS.shockBands.finBad; // 数值与旧字面量一致，只做参数集中化
      _capAddShock(inst, capNextTradingDay(day), bandBad[0] + _capRng(capSeed() + _capHash(sym + 'bad' + day))() * (bandBad[1] - bandBad[0]));
      capNews(st, inst.name + ' 季度业绩大幅下滑，净利润转亏', sym);
    } else {
      /* 财报利好（v2.9，暴雷对称侧）：净利润同比 > +50% 或由亏转盈（阈值按稿 §8.2
       * 暴雷 −50% 与 §10 业绩预告 ±50% 反推），冲击走同一通道、同一目标日。 */
      var prevNet = _capFinYoYNetC(st, inst, y, q), good = false, why = '';
      if (prevNet != null) {
        if (prevNet <= 0 && f.netC > 0) { good = true; why = '扭亏为盈'; }
        else if (prevNet > 0 && f.netC > prevNet * (1 + CAP_PARAMS.event.finGoodYoY)) { good = true; why = '同比大幅增长'; }
      }
      if (good) {
        var bandGood = CAP_PARAMS.shockBands.finGood;
        _capAddShock(inst, capNextTradingDay(day), bandGood[0] + _capRng(capSeed() + _capHash(sym + 'good' + day))() * (bandGood[1] - bandGood[0]));
        capNews(st, inst.name + ' 发布 ' + f.label + ' 财报，净利润' + why + '，营收 ' + capMoneyC(f.revC), sym);
      } else capNews(st, inst.name + ' 发布 ' + f.label + ' 财报，营收 ' + capMoneyC(f.revC), sym);
    }
  });
}

/* ================= 行情引擎（稿 §5/§6）：日线是唯一价格真相 =================
 * 三层模型：市场层（状态漂移+当日市场因子）+ 行业层（行业/餐饮周期因子）+
 * 个股层（锚回归 + 事件冲击 + 种子噪声）。按（种子，标的，交易日）分片取流：
 * 同一存档同一天，无论逐日还是快进，生成的日线完全一致（稿 §6.2）。
 * 非对手股日线不进存档、按此纯函数重演；对手股日线另存 250 日环形（稿 §14）。 */
var _capBarCache = {};   // 运行时缓存（不进存档）
var _capMktFactor = {};  // day -> 市场因子（种子现算）
function capMarketFactor(day) {
  if (_capMktFactor[day] == null) _capMktFactor[day] = (_capRng(capSeed() + _capHash('mkt|' + day))() - 0.5) * 0.006;
  return _capMktFactor[day];
}
function capIndustryFactor(st, ind, day) {
  var base = (_capRng(capSeed() + _capHash('ind|' + ind + '|' + Math.floor(day / 20)))() - 0.5) * 0.0012;
  if (ind === '餐饮') { // 餐饮读行业周期（稿 §8.1：与 citystats 景气同向，日界评估写入 st.industryCycle）
    if (st.industryCycle === '繁荣') base += 0.0009; else if (st.industryCycle === '寒冬') base -= 0.0009;
  }
  return base;
}
function capRegimeAt(st, day) {
  var s = st.regime.timeline.length ? st.regime.timeline[0].state : '震荡', tl = st.regime.timeline;
  for (var i = 0; i < tl.length; i++) { if (tl[i].fromDay <= day) s = tl[i].state; else break; }
  return s;
}
/* 某日生效的内在价值锚：只用该日前已发布的财报算（稿 §6.1/§6.2）——
 * 保证日线是（种子，标的，交易日，财报序列）的纯函数，重演不随当前状态漂移。 */
function _capAnchorAt(st, inst, day) {
  var p = capPoolOf(inst.sym); if (!p) return inst.anchorC || 0;
  if (inst.kind !== 'stock') return p.anchorC;
  var qs = inst.fin.quarters.filter(function (f) { return (f.publishDay || 0) <= day; }).slice(-4);
  if (!qs.length) return p.anchorC;
  return _capAnchorFromFin(p, qs);
}
function capDailyReturn(st, inst, day, prevCloseC) {
  var p = capPoolOf(inst.sym); if (!p) return 0;
  var regime = capRegimeAt(st, day);
  var rng = _capRng(capSeed() + _capHash(inst.sym + '|' + day));
  var drift = CAP_PARAMS.regime.drift[regime] || 0;
  var mkt = drift + capMarketFactor(day);
  var ind = capIndustryFactor(st, inst.ind, day);
  var anchorEff = _capAnchorAt(st, inst, day);
  var anchorPull = anchorEff > 0 ? _capClamp((anchorEff - prevCloseC) / prevCloseC, -0.3, 0.3) * 0.045 : 0; // 锚回归：偏离越大回归越强（稿 §6.1）
  var vol = (p.vol || 0.02) * (CAP_PARAMS.regime.volMult[regime] || 1);
  var noise = (rng() + rng() + rng() - 1.5) / 1.5 * vol;
  var shock = 0;
  if (inst.finShock && inst.finShock.day === day) shock = inst.finShock.ret;
  return mkt + ind + anchorPull + noise + shock;
}
function capLimitPrice(prevCloseC, inst, up) {
  var pct = inst.st ? CAP_PARAMS.rulesA.limitPctST : CAP_PARAMS.rulesA.limitPct;
  return Math.max(1, Math.round(prevCloseC * (up ? (1 + pct) : (1 - pct))));
}
function _capGenStockBar(st, inst, day, prevCloseC) {
  var ret = capDailyReturn(st, inst, day, prevCloseC);
  var closeC = Math.max(1, Math.round(prevCloseC * (1 + ret)));
  closeC = _capClamp(closeC, capLimitPrice(prevCloseC, inst, false), capLimitPrice(prevCloseC, inst, true)); // 涨跌停钳制（稿 §6.1）
  var rng = _capRng(capSeed() + _capHash(inst.sym + '|hl|' + day));
  var openC = Math.max(1, Math.round(prevCloseC * (1 + ret * (0.25 + rng() * 0.4))));
  openC = _capClamp(openC, capLimitPrice(prevCloseC, inst, false), capLimitPrice(prevCloseC, inst, true));
  var hi = Math.max(openC, closeC), lo = Math.min(openC, closeC);
  var spread = Math.abs(ret) * 0.55 + (capPoolOf(inst.sym).vol || 0.02) * 0.35;
  var highC = Math.min(capLimitPrice(prevCloseC, inst, true), Math.round(hi * (1 + rng() * spread)));
  var lowC = Math.max(capLimitPrice(prevCloseC, inst, false), Math.round(lo * (1 - rng() * spread)));
  var volShares = Math.round((inst.sharesOut || 100000000) * (0.004 + Math.abs(ret) * 0.55 + rng() * 0.004) * ((capRegimeAt(st, day) === '牛市') ? 1.4 : (capRegimeAt(st, day) === '熊市') ? 0.7 : 1));
  return { d: day, o: openC, h: highC, l: lowC, c: closeC, v: volShares };
}
function _capIndexBar(st, inst, day, prevCloseC) {
  /* 指数 = 成分股总市值加权（稿 §5.3：与个股永远同源，不另编线） */
  var num = 0, den = 0;
  CAP_POOL.forEach(function (p) {
    if (p.kind !== 'stock') return;
    var b = _capBarCache[p.sym + '|' + day], pb = _capBarCache[p.sym + '|' + capPrevTradingDay(day)];
    if (!b) return;
    var prev = pb ? pb.c : (st.inst[p.sym] ? st.inst[p.sym].anchorC : p.anchorC);
    var w = (p.sharesOut || 1) * prev;
    num += w * (b.c / prev - 1); den += w;
  });
  var ret = den > 0 ? num / den : capMarketFactor(day);
  var closeC = Math.max(1, Math.round(prevCloseC * (1 + ret)));
  var rng = _capRng(capSeed() + _capHash(inst.sym + '|hl|' + day));
  var openC = Math.round(prevCloseC * (1 + ret * (0.3 + rng() * 0.3)));
  return { d: day, o: openC, h: Math.max(openC, closeC), l: Math.min(openC, closeC), c: closeC, v: 0 };
}
function _capEtfBar(st, inst, day, prevCloseC) {
  var trackBar = capBar(st, inst.track, day);
  var trackPrev = capBar(st, inst.track, capPrevTradingDay(day));
  var p = capPoolOf(inst.sym);
  var navRet = (trackBar && trackPrev && trackPrev.c) ? (trackBar.c / trackPrev.c - 1) : 0;
  var rng = _capRng(capSeed() + _capHash(inst.sym + '|prem|' + day));
  var prem = (rng() - 0.5) * 2 * CAP_PARAMS.rulesETF.premiumBand; // ±0.3% 折溢价（稿 §4.4）
  var closeC = Math.max(1, Math.round(prevCloseC * (1 + navRet) * (1 + prem)));
  closeC = _capClamp(closeC, capLimitPrice(prevCloseC, inst, false), capLimitPrice(prevCloseC, inst, true));
  var openC = Math.round(prevCloseC * (1 + navRet * 0.4));
  return { d: day, o: openC, h: Math.max(openC, closeC), l: Math.min(openC, closeC), c: closeC, v: Math.round((inst.sharesOut || 1) * 0.01 * (0.5 + rng())) };
}
/* 取某标的某交易日日线：纯函数重演（从种子日逐日推到目标日，结果与实盘推进一致） */
function capBar(st, sym, day) {
  st = st || capState();
  var inst = st.inst[sym]; if (!inst) return null;
  if (!capIsTradingDay(day)) return null;
  var key = sym + '|' + day;
  if (_capBarCache[key]) return _capBarCache[key];
  if (inst.rival && st.bars[sym]) { // 对手股优先读实存环形（稿 §14 例外）
    for (var i = 0; i < st.bars[sym].length; i++) if (st.bars[sym][i].d === day) { _capBarCache[key] = st.bars[sym][i]; return st.bars[sym][i]; }
  }
  var seedDay = st.seedDay || CAP_PARAMS.startDay;
  var first = capIsTradingDay(seedDay) ? seedDay : capNextTradingDay(seedDay);
  if (day < first) return null;
  /* 从种子日逐日重演到目标日（个股先行，指数随后，ETF 跟指数） */
  var d = first, prevC = {};
  CAP_POOL.forEach(function (p) { prevC[p.sym] = p.anchorC; });
  while (d <= day) {
    CAP_POOL.forEach(function (p) {
      if (p.kind !== 'stock') return;
      var k2 = p.sym + '|' + d;
      if (!_capBarCache[k2]) _capBarCache[k2] = _capGenStockBar(st, st.inst[p.sym], d, prevC[p.sym]);
      prevC[p.sym] = _capBarCache[k2].c;
    });
    CAP_POOL.forEach(function (p) {
      if (p.kind !== 'index') return;
      var k2 = p.sym + '|' + d;
      if (!_capBarCache[k2]) _capBarCache[k2] = _capIndexBar(st, st.inst[p.sym], d, prevC[p.sym]);
      prevC[p.sym] = _capBarCache[k2].c;
    });
    CAP_POOL.forEach(function (p) {
      if (p.kind !== 'etf') return;
      var k2 = p.sym + '|' + d;
      if (!_capBarCache[k2]) _capBarCache[k2] = _capEtfBar(st, st.inst[p.sym], d, prevC[p.sym]);
      prevC[p.sym] = _capBarCache[k2].c;
    });
    if (d === day) break;
    d = capNextTradingDay(d);
  }
  return _capBarCache[key] || null;
}
function capBars(st, sym, n, endDay) {
  st = st || capState();
  var out = [], d = endDay || capDay();
  if (!capIsTradingDay(d)) d = capPrevTradingDay(d);
  var guard = 0;
  while (out.length < (n || 60) && guard++ < 400) { var b = capBar(st, sym, d); if (b) out.unshift(b); d = capPrevTradingDay(d); if (d < (st.seedDay || CAP_PARAMS.startDay)) break; }
  return out;
}
/* 分钟线：由当日日线 +（标的，交易日）种子推演，只做展示与盘中成交价背景（稿 §5.2）。
 * 路径被钉在当日高低与收盘之间，收盘必合。界面须标注「盘中走势由当日行情推演」。 */
function capMinutePrice(st, sym, day, min) {
  var bar = capBar(st, sym, day); if (!bar) return null;
  var tradeMin = _capClamp(min, 570, 900);
  var t = (tradeMin - 570) / 330; // 0–1 全日进度（午休并入，展示口径）
  var rng = _capRng(capSeed() + _capHash(sym + '|min|' + day));
  var bridge = 0, steps = 24;
  var k = Math.floor(t * steps);
  var acc = 0;
  for (var i = 1; i <= k; i++) acc += (rng() - 0.5);
  bridge = acc / steps * (bar.h - bar.l) * 1.4;
  var px = bar.o + (bar.c - bar.o) * t + bridge * (1 - t); // 终点桥归零，收盘必合
  return Math.round(_capClamp(px, bar.l, bar.h));
}
function capMinuteBars(st, sym, day, interval) {
  interval = interval || 5;
  var out = [];
  for (var m = 570; m <= 900; m += interval) {
    if (m > 690 && m < 780) continue;
    var px = capMinutePrice(st, sym, day, m); if (px == null) continue;
    out.push({ min: m, c: px });
  }
  return out;
}
function capNowPriceC(st, sym) {
  st = st || capState();
  var inst = st.inst[sym]; if (!inst) return 0;
  var day = capDay();
  if (capIsTradingDay(day) && capIsMarketOpen(day, capMin())) { var px = capMinutePrice(st, sym, day, capMin()); if (px) return px; }
  return inst.lastCloseC || inst.anchorC;
}
/* 五档盘口（展示级，稿 §5.1）：深度与当日成交量同源，买卖各五档 */
function capOrderBook(st, sym) {
  st = st || capState();
  var inst = st.inst[sym]; if (!inst) return { bids: [], asks: [] };
  var px = capNowPriceC(st, sym);
  var bar = capBar(st, sym, capIsTradingDay(capDay()) ? capDay() : capPrevTradingDay(capDay()));
  var depth = Math.max(100, Math.round(((bar ? bar.v : 100000) || 100000) * 0.002));
  var rng = _capRng(capSeed() + _capHash(sym + '|book|' + capDay() + '|' + Math.floor(capMin() / 5)));
  var bids = [], asks = [];
  for (var i = 1; i <= 5; i++) {
    bids.push({ priceC: px - i, qty: Math.round(depth * (0.6 + rng())) });
    asks.push({ priceC: px + i, qty: Math.round(depth * (0.6 + rng())) });
  }
  return { bids: bids, asks: asks };
}

/* ================= 交易生命周期与账务（稿 §7） =================
 * 六步：资金检查 → 提交委托（买入冻结/卖出冻结股数）→ 撮合（不动钱）→
 * 成交结算（幂等，钱只在这里动）→ 持仓管理（移动加权成本）→ 公司行动（§7.4）。 */
function capFeesFor(inst, side, amtC) {
  var r = capRulesFor(inst);
  var commissionC = Math.max(r.commissionMinC, Math.round(amtC * r.commissionRate));
  var stampC = (side === 'sell' && r.stampRate) ? Math.round(amtC * r.stampRate) : 0; // 印花税仅卖出（稿 §4.1）
  var transferC = r.transferRate ? Math.round(amtC * r.transferRate) : 0;
  return { commissionC: commissionC, stampC: stampC, transferC: transferC, totalC: commissionC + stampC + transferC };
}
function capPosValueC(st, acct) {
  var pos = capAcct(st, acct).pos, sum = 0;
  Object.keys(pos).forEach(function (sym) { sum += (pos[sym].qty || 0) * capNowPriceC(st, sym); });
  return sum;
}
function capSecCashC(sec) { return (sec.availC || 0) + (sec.frozenC || 0) + (sec.unsettledC || 0); }
/* 可下单资金：可用 + 未交收可再买部分（稿 §7.1）；可转出只认 availC（不变量 4） */
function capUsableC(sec) { return (sec.availC || 0) + (sec.unsettledC || 0); }
function _capFreezeCash(st, acct, order, amtC) {
  var sec = capSec(st, acct);
  var fromUnsettled = Math.max(0, amtC - sec.availC);
  var fromAvail = amtC - fromUnsettled;
  sec.availC -= fromAvail;
  if (fromUnsettled > 0) { // 优先扣最近到期 lot（稿 §7.1）
    var rest = fromUnsettled;
    var lots = sec.lots.slice().sort(function (a, b) { return a.day - b.day; });
    lots.forEach(function (lot) { if (rest <= 0) return; var cut = Math.min(lot.amtC, rest); lot.amtC -= cut; rest -= cut; });
    sec.lots = sec.lots.filter(function (l) { return l.amtC > 0; });
    sec.unsettledC -= fromUnsettled;
  }
  sec.frozenC += amtC;
  order.frozenFrom = { availC: fromAvail, unsettledC: fromUnsettled, totalC: amtC };
  _capLedger(st, acct === 'corp' ? 'corpSec' : 'founderSec', '冻结', 0, '买入委托冻结 ' + order.oid, order.oid, 'avail->frozen');
}
function _capUnfreezeCash(st, acct, order, amtC) {
  var sec = capSec(st, acct);
  amtC = Math.min(amtC, sec.frozenC);
  if (amtC <= 0) return;
  sec.frozenC -= amtC;
  /* 冻结来源按比例还原（简化为先还 unsettled 来源、余还 avail，桶总额守恒） */
  var ff = order.frozenFrom || { availC: amtC, unsettledC: 0 };
  var ratio = order.frozenFrom && order.frozenFrom.totalC > 0 ? amtC / order.frozenFrom.totalC : 1;
  var backU = Math.round((ff.unsettledC || 0) * ratio), backA = amtC - backU;
  if (backU > 0) { sec.unsettledC += backU; sec.lots.push({ day: capAddTradingDays(capDay(), 1), amtC: backU }); }
  sec.availC += backA;
  _capLedger(st, acct === 'corp' ? 'corpSec' : 'founderSec', '解冻', 0, '委托撤销/成交找平解冻 ' + order.oid, order.oid, 'frozen->avail');
}
/* 第 1–2 步：资金检查 + 提交委托。opts:{type:'market'|'limit', priceC, tif:'limit-rest'(市价余量转限价)} */
function capPlaceOrder(acct, sym, side, qty, opts) {
  opts = opts || {};
  var st = capState();
  var inst = st.inst[sym];
  if (!inst) return { ok: false, reason: '没有这个标的' };
  if (inst.kind === 'index') return { ok: false, reason: '指数不能直接买卖，可买对应的 ETF' };
  if (inst.status !== '上市') return { ok: false, reason: '该股今日已停牌' };
  var day = capDay(), min = capMin();
  if (!capIsTradingDay(day)) return { ok: false, reason: '今日休市' };
  if (!capIsMarketOpen(day, min) && opts.type !== 'preopen') return { ok: false, reason: '现在不在交易时间' };
  qty = Math.floor(+qty || 0);
  if (qty <= 0) return { ok: false, reason: '数量不对' };
  var rules = capRulesFor(inst);
  var sec = capSec(st, acct), pos = capAcct(st, acct).pos[sym];
  var refPriceC = opts.type === 'limit' ? Math.round(+opts.priceC || 0) : capNowPriceC(st, sym);
  if (refPriceC <= 0) return { ok: false, reason: '价格不对' };
  if (side === 'buy' && qty % rules.lot !== 0) return { ok: false, reason: '买入要按 ' + rules.lot + ' 股一手来' };
  st.orderSeq++;
  var order = {
    oid: 'O' + day + '-' + st.orderSeq, acct: acct, sym: sym, side: side, qty: qty, filledQty: 0,
    type: opts.type === 'limit' ? 'limit' : 'market', limitC: opts.type === 'limit' ? refPriceC : 0,
    tif: opts.tif || 'limit-rest', day: day, min: min, status: '已提交', frozenFrom: null, frozenQty: 0,
  };
  if (side === 'buy') {
    var estAmt = refPriceC * qty;
    var estFees = capFeesFor(inst, 'buy', estAmt);
    var need = estAmt + estFees.totalC;
    if (capUsableC(sec) < need) return { ok: false, reason: '资金不足' };
    _capFreezeCash(st, acct, order, need);
    order.frozenEstC = need;
  } else {
    if (!pos || (pos.availQty || 0) < qty) return { ok: false, reason: '可卖股数不足' };
    if (qty < (pos.qty || 0) && qty % rules.lot !== 0 && qty !== pos.availQty) return { ok: false, reason: '不足一手的零股要一次卖完' };
    pos.availQty -= qty; order.frozenQty = qty; // 卖出提交即冻结股数（稿 §7.2 第 2 步）
  }
  st.orders.push(order);
  capEmit('order');
  return { ok: true, order: order };
}
function capCancelOrder(oid) {
  var st = capState();
  for (var i = 0; i < st.orders.length; i++) {
    var o = st.orders[i];
    if (o.oid !== oid || o.status === '已成交' || o.status === '已撤销') continue;
    if (o.side === 'buy') { var rest = (o.frozenEstC || 0) - _capOrderSettledFrozen(o); if (rest > 0) _capUnfreezeCash(st, o.acct, o, rest); }
    else { var pos = capAcct(st, o.acct).pos[o.sym]; if (pos) pos.availQty += (o.frozenQty || 0); o.frozenQty = 0; }
    o.status = '已撤销';
    st.orders.splice(i, 1);
    capEmit('order');
    return { ok: true };
  }
  return { ok: false, reason: '委托不在了' };
}
function _capOrderSettledFrozen(order) { return order._settledFrozenC || 0; }
function _capSlippageRate(st, inst, amtC) {
  var bar = capBar(st, inst.sym, capPrevTradingDay(capDay()));
  var avgAmt = bar ? bar.v * bar.c : 100000000;
  var ratio = avgAmt > 0 ? amtC / avgAmt : 0;
  var bands = CAP_PARAMS.slippage;
  if (ratio < bands[0][0]) return bands[0][1];
  if (ratio < bands[1][0]) return bands[1][1];
  return bands[2][1];
}
/* 第 3 步：撮合（不动钱）。市价按盘中价±滑点；限价价格穿越才成交；涨跌停排队可零成交（稿 §6.3）。 */
function capMatchOrder(order) {
  var st = capState();
  var inst = st.inst[order.sym]; if (!inst) return null;
  var day = capDay();
  var px = capMinutePrice(st, order.sym, day, capMin()) || inst.lastCloseC;
  var prevBar = capBar(st, order.sym, capPrevTradingDay(day));
  var prevClose = prevBar ? prevBar.c : inst.anchorC;
  if (order.type === 'limit') {
    if (order.side === 'buy' && px > order.limitC) return null;
    if (order.side === 'sell' && px < order.limitC) return null;
    px = order.side === 'buy' ? Math.min(px, order.limitC) : Math.max(px, order.limitC); // 价格优先：穿越后按更优的盘中价成交
  } else {
    var amtC = px * (order.qty - order.filledQty);
    var slip = _capSlippageRate(st, inst, amtC);
    px = Math.round(px * (order.side === 'buy' ? (1 + slip) : (1 - slip)));
  }
  px = _capClamp(px, capLimitPrice(prevClose, inst, false), capLimitPrice(prevClose, inst, true));
  /* 触及涨停买不进 / 跌停卖不出（稿 §6.3 排队模型，一期以零成交表达） */
  if (order.side === 'buy' && px >= capLimitPrice(prevClose, inst, true)) { order.status = '排队中'; return null; }
  if (order.side === 'sell' && px <= capLimitPrice(prevClose, inst, false)) { order.status = '排队中'; return null; }
  var fillQty = order.qty - order.filledQty;
  /* 大单超过日均成交额 5%：部分成交，余量按 tif 处理（稿 §6.3） */
  var bar = capBar(st, order.sym, day);
  if (bar && fillQty > bar.v * 0.05) fillQty = Math.max(capRulesFor(inst).lot, Math.floor(bar.v * 0.05 / capRulesFor(inst).lot) * capRulesFor(inst).lot);
  fillQty = Math.min(fillQty, order.qty - order.filledQty);
  if (fillQty <= 0) return null;
  st.tradeSeq++;
  var trade = {
    tid: 'T' + day + '-' + st.tradeSeq, oid: order.oid, day: day, min: capMin(), acct: order.acct, sym: order.sym,
    side: order.side, qty: fillQty, priceC: px, amtC: px * fillQty,
    fees: capFeesFor(inst, order.side, px * fillQty),
    settleDay: capAddTradingDays(day, capRulesFor(inst).settleDays), settled: false, fx: { HKD: st.fx.HKD, USD: st.fx.USD },
  };
  st.trades.push(trade);
  if (st.trades.length > CAP_PARAMS.tradesCap) _capArchiveOld(st, 'trades');
  order.filledQty += fillQty;
  if (order.filledQty >= order.qty) order.status = '已成交';
  else order.status = '部分成交';
  capSettleTrade(trade.tid); // 撮合后立即进入第 4 步清算（钱只在清算动）
  if (order.filledQty >= order.qty) {
    var idx = st.orders.indexOf(order); if (idx >= 0) st.orders.splice(idx, 1);
  }
  return trade;
}
function capProcessOrders() {
  var st = capState(), made = [];
  st.orders.slice().forEach(function (o) { var t = capMatchOrder(o); if (t) made.push(t); });
  return made;
}
/* 第 4 步：成交结算（幂等：先查 settled 标记，不变量 2/3）。 */
function capSettleTrade(tid) {
  var st = capState();
  var trade = null;
  for (var i = 0; i < st.trades.length; i++) if (st.trades[i].tid === tid) { trade = st.trades[i]; break; }
  if (!trade) return { ok: false, reason: '成交不在了' };
  if (trade.settled) return { ok: true, already: true }; // 重复结算直接返回，状态不变
  var acct = trade.acct, sec = capSec(st, acct), acctPos = capAcct(st, acct).pos;
  var order = null;
  for (var j = 0; j < st.orders.length; j++) if (st.orders[j].oid === trade.oid) order = st.orders[j];
  var totalFeeC = trade.fees.totalC;
  if (trade.side === 'buy') {
    var need = trade.amtC + totalFeeC;
    if (order) { // 冻结找平：预估冻结扣本次需要，差额随订单终结/后续成交处理
      var consume = Math.min(need, (order.frozenEstC || 0) - _capOrderSettledFrozen(order));
      sec.frozenC -= consume;
      order._settledFrozenC = _capOrderSettledFrozen(order) + consume;
      if (consume < need) { // 预估不足（价格滑点超预估）：差额从可用扣（多退少补，稿 §7.2）
        var diff = need - consume;
        if (sec.availC >= diff) sec.availC -= diff;
        else { var du = Math.min(sec.unsettledC, diff - sec.availC); sec.availC = 0; sec.unsettledC -= du; _capConsumeLots(sec, du); }
      }
      if (order.filledQty >= order.qty) { var restF = (order.frozenEstC || 0) - _capOrderSettledFrozen(order); if (restF > 0) { order._settledFrozenC += restF; _capUnfreezeCash(st, acct, order, restF); } }
    } else sec.frozenC = Math.max(0, sec.frozenC - need);
    var pos = acctPos[trade.sym] || (acctPos[trade.sym] = { qty: 0, availQty: 0, costC: 0, realizedC: 0, buyDayLast: 0, lotsBuy: [] });
    pos.qty += trade.qty;
    pos.costC += need; // 成本含买入费用（稿 §7.2 第 5 步）
    pos.buyDayLast = trade.day;
    pos.lotsBuy = pos.lotsBuy || []; pos.lotsBuy.push({ day: trade.day, qty: trade.qty }); // 股息税持股期 FIFO（稿 §11.3）
    _capLedger(st, acct === 'corp' ? 'corpSec' : 'founderSec', '成交', -need, (trade.side === 'buy' ? '买入 ' : '卖出 ') + trade.sym + ' ' + trade.qty + ' 股', trade.tid);
    _capLedger(st, acct === 'corp' ? 'corpSec' : 'founderSec', '费用', 0, '佣金/印花/过户合计 ' + capMoneyC(totalFeeC) + '（已含在成交扣款内）', trade.tid);
  } else {
    var pos2 = acctPos[trade.sym];
    if (!pos2 || pos2.qty < trade.qty) return { ok: false, reason: '持仓不足，结算中止' };
    var unitCost = pos2.qty > 0 ? pos2.costC / pos2.qty : 0;
    var costOut = Math.round(unitCost * trade.qty);
    pos2.qty -= trade.qty; pos2.costC -= costOut;
    pos2.realizedC = (pos2.realizedC || 0) + (trade.amtC - totalFeeC - costOut);
    /* FIFO 消耗买入批次（股息税持股期用） */
    var restQ = trade.qty; pos2.lotsBuy = pos2.lotsBuy || [];
    while (restQ > 0 && pos2.lotsBuy.length) { var lot0 = pos2.lotsBuy[0]; var cut0 = Math.min(lot0.qty, restQ); lot0.qty -= cut0; restQ -= cut0; if (lot0.qty <= 0) pos2.lotsBuy.shift(); }
    if (order) order.frozenQty = Math.max(0, (order.frozenQty || 0) - trade.qty);
    var proceeds = trade.amtC - totalFeeC;
    sec.unsettledC += proceeds; // 卖出所得先进待交收（稿 §7.1.1），可再买、不可转出
    sec.lots.push({ day: trade.settleDay, amtC: proceeds });
    _capLedger(st, acct === 'corp' ? 'corpSec' : 'founderSec', '成交', proceeds, '卖出 ' + trade.sym + ' ' + trade.qty + ' 股，款项待交收', trade.tid, 'unsettled');
    if (pos2.qty <= 0) { var realized = pos2.realizedC; delete acctPos[trade.sym]; if (realized) { /* 已实现盈亏随持仓清零后仍记在流水里 */ } }
  }
  trade.settled = true;
  capEmit('trade');
  return { ok: true, trade: trade };
}
function _capConsumeLots(sec, amtC) {
  var rest = amtC;
  sec.lots.slice().sort(function (a, b) { return a.day - b.day; }).forEach(function (lot) { if (rest <= 0) return; var cut = Math.min(lot.amtC, rest); lot.amtC -= cut; rest -= cut; });
  sec.lots = sec.lots.filter(function (l) { return l.amtC > 0; });
}
/* 交收日挪桶（稿 §7.1.1）：lot 到期 unsettled -> avail，流水记 delta=0 的交收备忘 */
function capSettleLots(st, day) {
  ['founder', 'corp'].forEach(function (acct) {
    var sec = capSec(st, acct), moved = 0;
    sec.lots = sec.lots.filter(function (lot) {
      if (lot.day <= day) { moved += lot.amtC; return false; }
      return true;
    });
    if (moved > 0) {
      sec.unsettledC = Math.max(0, sec.unsettledC - moved);
      sec.availC += moved;
      _capLedger(st, acct === 'corp' ? 'corpSec' : 'founderSec', '交收', 0, '卖出款项交收可转出 ' + capMoneyC(moved), '', 'unsettled->avail');
    }
  });
}
/* T+1 解冻（稿 §4.1）：买入次一交易日起 availQty 与 qty 对齐（扣卖出冻结） */
function capUnlockShares(st, day) {
  ['founder', 'corp'].forEach(function (acct) {
    var pos = capAcct(st, acct).pos;
    Object.keys(pos).forEach(function (sym) {
      var p = pos[sym];
      var frozenSell = 0;
      st.orders.forEach(function (o) { if (o.acct === acct && o.sym === sym && o.side === 'sell') frozenSell += o.frozenQty || 0; });
      if (p.buyDayLast < day) p.availQty = Math.max(0, p.qty - frozenSell);
    });
  });
}

/* ================= 双账户隔离与合法通道（稿 §3） =================
 * transfer 只接受四种 kind：dividend / salary / inject / internal，其余一律拒绝（不变量 7）。
 * 个人银行↔个人证券是同一主体三方存管（稿 §3.2 末），用 capBankSecTransfer 单独走，
 * 不是跨界通道；不存在个人证券↔集团证券、公司现金→个人证券等任何接口。 */
var CAP_CHANNEL_KINDS = ['dividend', 'salary', 'inject', 'internal'];
function capSalaryTaxC(grossC) {
  var b = CAP_PARAMS.salaryTaxBrackets;
  for (var i = 0; i < b.length; i++) if (grossC <= b[i][0]) return Math.max(0, Math.round(grossC * b[i][1] - b[i][2]));
  return Math.round(grossC * 0.30 - 441000);
}
function capDividendTaxRate(holdDays, listed) {
  if (!listed) return CAP_PARAMS.dividendTaxRatePreIPO;
  var bands = CAP_PARAMS.divTaxBands;
  for (var i = 0; i < bands.length; i++) if (holdDays >= bands[i].minDays) return bands[i].rate;
  return 0.20;
}
function _capCompanySpendYuan(yuan, why) { // 公司现金只走 GAME.mut.money（元，稿 §2.3）
  try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) return GAME.mut.money.spend(yuan, why); } catch (e) {}
  return false;
}
function _capCompanyEarnYuan(yuan, why) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) return GAME.mut.money.earn(yuan, why); } catch (e) {}
  return false;
}
function capCompanyCashYuan() { try { return GAME.state.money.cash || 0; } catch (e) { return 0; } }
/* 可分配利润（稿 §3.2 通道一门槛）：优先读 SIM 近月结算/纳税口径（守卫），
 * 调用方（财务中心执行分红时）可传 opts.profitC 明确给出经审计的可分配利润。 */
function capDistributableProfitC(opts) {
  if (opts && typeof opts.profitC === 'number') return opts.profitC;
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && typeof SIM.lastSettle.profit === 'number') return Math.round(SIM.lastSettle.profit * 100) * 12;
  } catch (e) {}
  return 0;
}
/* 通道发起（审批衔接，稿 §12.2）：有 appr 体系时走 newAppr（类型借「重大投资」，
 * 标题注明资本事项）；appr 缺席时记 pendingChannels，由协调员在 SPLICE 的执行钩子接。
 * 返回 pending 记录；真正动钱只在 capTransfer 的执行函数里。 */
function capRequestChannel(kind, amountC, note) {
  var st = capState();
  var titles = { dividend: '公司分红', inject: '创始人注资', internal: '集团证券账户调拨' };
  var rec = { id: 'CH' + (++st.seq), kind: kind, amountC: Math.round(amountC || 0), day: capDay(), status: '待审批', apprId: null, note: note || '' };
  try {
    if (typeof newAppr === 'function' && typeof APPR !== 'undefined') {
      var a = newAppr('重大投资', '财务管理中心', '创始人', Math.round((amountC || 0) / 100), titles[kind] || kind, (note || '') + '（资本市场事项，批准后由资本账户执行）');
      if (a) { rec.apprId = a.id; a.capitalChannelId = rec.id;
        a.capitalChannelKind = rec.kind;
        a.capitalChannelAmountYuan = Math.round((amountC || 0) / 100); }
    }
  } catch (e) {}
  st.pendingChannels.push(rec);
  return rec;
}
/* v2.51 重大事项先过董事会：分红 / 股权变动执行前只读核对
 * governanceMajorGate，执行成功后 consumeMajor 销账（一事一议）。
 * 没立董事会时 gate 一律放行、零变化；治理域未拼入同样放行
 * （守卫降级不报错）。拦下时返回游戏世界说法，调用方须在动钱、
 * 改持股之前拦，零副作用。
 * v2.65 大事拦截接线：退居二线时收购/分红/股权变动不论金额、
 * 大额投资满 ¥500,000 都是大事，不由接班人代行，须创始人亲手
 * 拍板（判定口 GAME.sel.fdrBackstageMajorGate，只读）。执行处
 * 分不清调用来源，口径定为：退居二线且属大事时首次执行整笔
 * 拦下、零副作用，返回 needFounderConfirm 信号；玩家在界面上
 * 亲手点确认后带 { founderConfirmed: true } 再执行才放行——那
 * 一下确认就是创始人拍板。没退居二线、没到大事那条线、判定口
 * 未拼入，一律照旧放行零变化。与董事会那道门并排：两道都过
 * 才执行，两边都拦时两条原因都写明。 */
function _capFounderGate(kind, amountYuan, opts) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = kind;
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: kind === 'invest', boardConsume: kind === 'invest' }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + '这件大事' + '先放一放，核对完再办。' };
    }
  }
  if (opts && opts.founderConfirmed) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
    return null;
  }
  var fn = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.fdrBackstageMajorGate === 'function') fn = GAME.sel.fdrBackstageMajorGate;
  } catch (e) {}
  if (!fn && typeof fdr2BackstageMajorGate === 'function') fn = fdr2BackstageMajorGate;
  if (!fn) return null;
  var g = null;
  try { g = fn(_kind, _amt, (opts && opts.probe) ? { probe: true } : undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: _kind,
      amountYuan: _amt,
      reason: '老板那边还没核对清楚，' + '这件大事' + '先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: _kind, amountYuan: _amt,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan,
      totalYuan: g.totalYuan,
      reason: (g.reason || '这件大事须你亲手拍板') +
        '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
  }
  return null;
}
function _capMajorGate(kind, amountYuan, opts) {
  var blocks = [];
  try {
    if (typeof governanceMajorGate === 'function') {
      var g = governanceMajorGate(kind, Math.round(amountYuan || 0));
      if (g && !g.allowed) blocks.push({ by: 'board',
        reason: g.reason || '这件事是重大事项，须先上董事会表决通过才能执行：先提议案，再开董事会表决。' });
    }
  } catch (e) {
    blocks.push({ by: 'board', reason: '董事会那边还没核对清楚，这件事先放一放，核对完再办。' });
  }
  /* v2.59 新股东异议扩围：分红方案执行前并排核对，任一户提着
   * 异议就拦下、一分不动；没立董事会时董事会那边照旧放行，
   * 异议这边照旧拦。股权变动不在这次扩围内。 */
  if (kind === 'dividend') {
    try {
      if (typeof capopsHolderMajorGate === 'function') {
        var hg = capopsHolderMajorGate('dividend', Math.round(amountYuan || 0));
        if (hg && !hg.allowed && hg.blockedBy && hg.blockedBy.indexOf('holderObjection') >= 0) {
          /* 异议守卫的说法里可能已带董事会那条，这里只取异议那段，
           * 董事会原因由上面那道门单独写明，不重复念两遍。 */
          var hr = hg.reason || '新股东正提着异议，分红方案先停一停，把提异议那一户维护回来再办。';
          if (hg.blockedBy.indexOf('board') >= 0 && hr.indexOf('另外，') >= 0) hr = hr.split('另外，')[0];
          blocks.push({ by: 'holderObjection', reason: hr });
        }
      }
    } catch (e) {
      blocks.push({ by: 'holderObjection', reason: '新股东那边还没核对清楚，这件事先放一放，核对完再办。' });
    }
  }
  /* v2.65 退居二线大事门：与董事会、新股东异议并排核对 */
  var fg = _capFounderGate(kind, amountYuan, opts);
  if (fg) blocks.push({ by: 'founder', reason: fg.reason, gate: fg });
  if (!blocks.length) return null;
  var out = { ok: false, blockedBy: blocks.map(function (b) { return b.by; }),
    majorKind: kind, amountYuan: Math.round(amountYuan || 0),
    reason: blocks.map(function (b) { return b.reason; }).join('另外，') };
  if (fg && fg.needFounderConfirm) {
    out.needFounderConfirm = true;
    out.founderMustDecide = true;
  }
  return out;
}
function _capConsumeMajor(kind, amountYuan) {
  try {
    if (typeof gvConsumeMajor === 'function') return gvConsumeMajor(kind, Math.round(amountYuan || 0));
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.governance &&
        typeof GAME.mut.governance.consumeMajor === 'function') {
      return GAME.mut.governance.consumeMajor(kind, Math.round(amountYuan || 0));
    }
  } catch (e) {}
  return null;
}
function capTransfer(kind, amountC, opts) {
  opts = opts || {};
  var st = capState();
  if (CAP_CHANNEL_KINDS.indexOf(kind) < 0) return { ok: false, reason: '没有这条资金通道' }; // 不变量 7
  amountC = Math.round(+amountC || 0);
  if (kind !== 'salary' && amountC <= 0) return { ok: false, reason: '金额不对' }; // 薪酬金额由月薪参数定，不走入参
  if (kind === 'dividend') return _capExecDividend(st, amountC, opts);
  if (kind === 'salary') return _capExecSalary(st, opts);
  if (kind === 'inject') return _capExecInject(st, amountC, opts);
  return _capExecInternal(st, amountC, opts);
}
/* 通道一 · 分红：公司现金 → 创始人个人银行。需可分配利润 + 审批已通过（opts.approved
 * 或 pendingChannels 里对应记录已批准）；按 founderPct 分，个税 20% 公司代扣，
 * 其他股东份额进公司应付，不进任何个人账户（稿 §3.2）。金额以元划转（稿 §2.3）。 */
function _capExecDividend(st, totalC, opts) {
  if (!opts.approved && !opts.channelId) return { ok: false, reason: '分红要先走完审批' };
  if (opts.channelId) { var rec = null; st.pendingChannels.forEach(function (r) { if (r.id === opts.channelId) rec = r; }); if (!rec || rec.status !== '已批准') return { ok: false, reason: '分红审批还没通过' }; }
  var profitC = capDistributableProfitC(opts);
  if (profitC <= 0) return { ok: false, reason: '近一年没有可分配的利润' };
  if (totalC > profitC) return { ok: false, reason: '分红超过了可分配利润' };
  var yuan = Math.floor(totalC / 100);
  if (yuan <= 0 || capCompanyCashYuan() < yuan) return { ok: false, reason: '公司现金不足' };
  /* 重大事项（v2.51）：立了董事会，分红须先表决通过；拦下时一分不动。 */
  var _divGate = _capMajorGate('dividend', yuan, opts);
  if (_divGate) return _divGate;
  /* 新股东分红单独账户（v2.57）：转股股东/二期那份先计提不划现金，
   * 支付时再真扣；没有新股东时计划为 null。 */
  var _nhPlan = (typeof capopsNewHolderDividendPlan === 'function') ? capopsNewHolderDividendPlan(yuan * 100) : null;
  var totalPaidC = yuan * 100;
  var founderGrossC = Math.round(totalPaidC * st.equityStruct.founderPct / 100);
  /* 家族持股那份单独算、单独走账（v2.38）：按 familyPct 分，个税同口径代扣，
   * 税后进家族信托（设了信托时）或家族账户，绝不进创始人个人账户，
   * 也不再混进其他股东应付。家族持股为 0 时与从前完全一致。 */
  var familyPct = Math.max(0, Math.min(100, +st.equityStruct.familyPct || 0));
  var familyGrossC = Math.min(Math.max(0, totalPaidC - founderGrossC),
    Math.round(totalPaidC * familyPct / 100));
  /* v2.93 深查跨域修复：现金只划出这回真付出去的创始人+家族毛额；
   * 其余股东份额记应付、现金留账背着应付，支付时再真划——
   * 原先全额划出又记应付，净资产把其他股东那份扣了两遍。 */
  var _divSpendYuan = Math.round((founderGrossC + familyGrossC) / 100);
  if (_divSpendYuan > 0 && !_capCompanySpendYuan(_divSpendYuan, '公司分红')) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '公司现金划出失败' }; }
  var divRate = (st.ipo && st.ipo.stage === '已上市')
    ? capDividendTaxRate(9999, true) : CAP_PARAMS.dividendTaxRatePreIPO; // 公司层面持股期按长期计，未上市/筹备中 20%
  var taxC = Math.round(founderGrossC * divRate);
  var familyTaxC = Math.round(familyGrossC * divRate);
  var founderNetC = founderGrossC - taxC;
  var familyNetC = familyGrossC - familyTaxC;
  st.accounts.founder.bankC += founderNetC;
  st.accounts.founder.divTaxHist.push({ day: capDay(), grossC: founderGrossC, taxC: taxC, kind: '公司分红' });
  var familyToTrust = false;
  if (familyGrossC > 0) {
    if (!st.accounts.family) st.accounts.family = { bankC: 0, divTaxHist: [], divTotalC: 0 };
    st.accounts.family.divTaxHist.push({ day: capDay(), grossC: familyGrossC, taxC: familyTaxC, kind: '家族持股分红' });
    st.accounts.family.divTotalC = (st.accounts.family.divTotalC || 0) + familyNetC;
    var trust = null;
    try { trust = GAME.state.founderLife.legacy.trust; } catch (e) {}
    if (trust && typeof trust.balanceC === 'number') {
      trust.balanceC += familyNetC;
      trust.divInC = (typeof trust.divInC === 'number' ? trust.divInC : 0) + familyNetC;
      familyToTrust = true;
    } else {
      st.accounts.family.bankC = (st.accounts.family.bankC || 0) + familyNetC;
    }
    /* 创始人页流水也留一条单独可见的家族分红（金额 0：这笔钱没进个人账户） */
    try {
      var fl = GAME.state.founderLife;
      if (fl && Array.isArray(fl.ledger)) {
        fl.ledger.push({ day: capDay(), kind: 'family-dividend', amountC: 0,
          note: '公司分红里家族持股（' + familyPct + '%）那份单独到账 ' + capMoneyC(familyNetC)
            + '（已代扣个税 ' + capMoneyC(familyTaxC) + '），'
            + (familyToTrust ? '进了家族信托受保护着，没进你的个人账户。' : '进了家族账户单独留着，没进你的个人账户。') });
      }
    } catch (e) {}
  }
  st.payablesC += (totalPaidC - founderGrossC - familyGrossC); // 其余股东份额记公司应付
  /* 员工持股那份单独记一笔待发（v2.77）：冲应付发放只认
   * 这笔已定分红里员工那份、发一次销一次，应付里其他股
   * 东的钱不能拿去发给员工、更不能连点发空。 */
  var _esopPct = Math.max(0, Math.min(100, +st.equityStruct.employeePct || 0));
  var _esopGrossC = Math.min(totalPaidC - founderGrossC - familyGrossC,
    Math.round(totalPaidC * _esopPct / 100));
  if (_esopGrossC > 0) {
    if (!Array.isArray(st.esopDivPayable)) st.esopDivPayable = [];
    st.esopDivPayable = st.esopDivPayable.filter(function (x) {
      return x && x.remainingC > 0;
    }).slice(-99);
    st.esopDivPayable.push({ id: 'esopdiv-' + (st.ledgerSeq + 1) + '-' + capDay(),
      poolYuan: yuan, grossC: _esopGrossC, remainingC: _esopGrossC,
      day: capDay() });
  }
  var _nhDiv = (_nhPlan && typeof capopsRecordNewHolderDividend === 'function') ? capopsRecordNewHolderDividend(_nhPlan, st) : null; // 新股东那份摘进单独账户，不混其他股东应付
  st.taxPayableC += taxC + familyTaxC;
  /* 公司一侧账记分红总额（信托跟随等按总额读这条）；现金这回只划创始人/家族毛额，其余记应付留账 */
  _capLedger(st, 'company', '分红', -totalPaidC, '公司分红总额（创始人/家族那份已划出，其余股东记应付待付）', opts.channelId || 'dividend');
  _capLedger(st, 'founderBank', '分红', founderNetC, '公司分红到账（已代扣个税 ' + capMoneyC(taxC) + '）', opts.channelId || 'dividend');
  if (familyGrossC > 0) {
    _capLedger(st, familyToTrust ? 'familyTrust' : 'familyBank', '家族分红', familyNetC,
      '家族持股（' + familyPct + '%）分红单独到账（已代扣个税 ' + capMoneyC(familyTaxC) + '）'
        + (familyToTrust ? '，进家族信托' : '，进家族账户'),
      opts.channelId || 'dividend');
  }
  if (rec) rec.status = '已执行';
  _capConsumeMajor('dividend', yuan); // 董事会通过记录一事一议销账（没立董事会时无事发生）
  capEmit('channel');
  try { if (typeof histRecord === 'function') histRecord('分红', '公司分红 ¥' + yuan.toLocaleString(), '创始人按 ' + st.equityStruct.founderPct + '% 持股到账 ¥' + Math.round(founderNetC / 100).toLocaleString() + '（已代扣个税）' + (familyGrossC > 0 ? '；家族按 ' + familyPct + '% 持股单独到账 ¥' + Math.round(familyNetC / 100).toLocaleString() + (familyToTrust ? '，进了家族信托' : '，进了家族账户') : ''), yuan); } catch (e) {}
  return { ok: true, founderGrossC: founderGrossC, taxC: taxC, founderNetC: founderNetC,
    familyPct: familyPct, familyGrossC: familyGrossC, familyTaxC: familyTaxC,
    familyNetC: familyNetC, familyToTrust: familyToTrust,
    newHolderDividend: _nhDiv,
    othersPayableC: totalPaidC - founderGrossC - familyGrossC - (_nhDiv ? _nhDiv.amountC : 0) };
}
/* 通道二 · 薪酬：每月发薪日随公司发薪链发放（挂接点见 SPLICE）；月度去重，
 * 年度预算一次立规（opts 由发薪链/界面传入），个税月度预扣，公司代扣（稿 §3.2/§11.3）。 */
function _capExecSalary(st, opts) {
  var dt = capDate(capDay());
  var key = dt.getFullYear() + '-' + (dt.getMonth() + 1);
  var f = st.accounts.founder;
  if (f.lastSalaryKey === key && !opts.force) return { ok: false, reason: '本月工资已经发过了' };
  var grossC = f.salaryMonthlyC || CAP_PARAMS.founderSalaryMonthlyC;
  var yuan = Math.floor(grossC / 100);
  if (!_capCompanySpendYuan(yuan, '创始人薪酬')) return { ok: false, reason: '公司现金不足，工资发不出' };
  var taxC = capSalaryTaxC(yuan * 100);
  f.bankC += (yuan * 100 - taxC);
  f.lastSalaryKey = key;
  st.taxPayableC += taxC;
  _capLedger(st, 'company', '薪酬', -yuan * 100, '创始人月薪（计入公司人工成本）', 'salary-' + key);
  _capLedger(st, 'founderBank', '薪酬', yuan * 100 - taxC, '月薪到账（已预扣个税 ' + capMoneyC(taxC) + '）', 'salary-' + key);
  capEmit('channel');
  return { ok: true, grossC: yuan * 100, taxC: taxC, netC: yuan * 100 - taxC, monthKey: key };
}
function capPayFounderSalary(opts) { return capTransfer('salary', 0, opts || {}); } // 发薪链月度入账函数（SPLICE 挂接）
/* 通道三 · 注资：个人银行 → 公司现金。不可逆（无反向接口），按注册资本口径
 * 重算 founderPct 并在 equityStruct.history 留痕（稿 §3.2）。 */
function _capExecInject(st, amountC, opts) {
  /* 上市后创始人增持股份只能走定向增发认购（发行价不低于定价
   * 基准日前20个交易日均价80%、限售18个月、停牌与窗口期不办）：
   * 按每股面值¥1注资增发会绕过发行价底线与限售，等于低价拿股。 */
  if (st.listed && st.listed.listed && st.listed.code && st.listed.sharesTotal > 0)
    return { ok: false, reason: '公司已经挂牌上市，创始人增持股份要走定向增发认购（按发行价认购、限售18个月），不能再按面值注资增发；个人钱想支持公司，先在定向增发预案里认购一部分' };
  var f = st.accounts.founder;
  if (f.bankC < amountC) return { ok: false, reason: '个人账户余额不足' };
  var yuan = Math.floor(amountC / 100);
  if (yuan <= 0) return { ok: false, reason: '金额不对' };
  /* 重大事项（v2.51）：注资会改持股，立了董事会须先表决通过；
   * 拦下时个人账户与持股一分不动。 */
  var _injGate = _capMajorGate('equity', yuan, opts);
  if (_injGate) return _injGate;
  var paidC = yuan * 100;
  var eq = st.equityStruct;
  var founderCapitalC = Math.round(eq.regCapitalC * eq.founderPct / 100);
  f.bankC -= paidC;
  if (!_capCompanyEarnYuan(yuan, '创始人注资')) { f.bankC += paidC; if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '公司入账失败，已退回个人账户' }; }
  eq.regCapitalC += paidC;
  var _founderOldPct = eq.founderPct;
  eq.founderPct = Math.round((founderCapitalC + paidC) / eq.regCapitalC * 10000) / 100;
  /* v2.43：其余持股方（家族/平台/投资人/期权池/已行权员工）按原相对比例等比稀释，
   * 不再只重算平台与投资人——否则设了期权池或家族持股后注资会把总和算穿。
   * 开局口径（家族/期权池/员工皆 0）下与旧公式结果一致（平台:投资人仍 12:10）。 */
  var _othersOld = 100 - _founderOldPct, _scale = _othersOld > 0 ? (100 - eq.founderPct) / _othersOld : 0;
  /* v2.93 深查跨域修复：上市后公众股 publicPct 同样等比稀释并在
   * 投资人残差里扣除——原公式漏扣，公众股 25% 被投资人吞掉、
   * 持股合计穿 100%。总股本按面值 ¥1/股同步增发创始人新股。 */
  ['familyPct', 'platformPct', 'optionPoolPct', 'employeePct', 'bondholderPct', 'treasuryPct', 'esop2Pct', 'publicPct', 'placementPct'].forEach(function (k) {
    eq[k] = Math.round((+eq[k] || 0) * _scale * 10000) / 10000;
  });
  eq.investorPct = Math.round((100 - eq.founderPct - eq.familyPct - eq.platformPct - eq.optionPoolPct - eq.employeePct - (eq.bondholderPct || 0) - (eq.treasuryPct || 0) - (eq.esop2Pct || 0) - (eq.publicPct || 0) - (eq.placementPct || 0)) * 10000) / 10000;
  if (st.listed && st.listed.sharesTotal > 0) {
    st.listed.sharesTotal += Math.round(paidC / 100);
    if (st.listed.sharesFloat > 0) st.listed.floatPct = Math.round(st.listed.sharesFloat / st.listed.sharesTotal * 10000) / 100;
  }
  eq.history.push({ day: capDay(), kind: '注资', note: '创始人注资 ' + capMoneyC(paidC) + '，持股升至 ' + eq.founderPct + '%' });
  _capLedger(st, 'founderBank', '注资', -paidC, '注资行无疆餐饮管理有限公司（不可撤回）', 'inject');
  _capLedger(st, 'company', '注资', paidC, '创始人注资到账', 'inject');
  _capConsumeMajor('equity', yuan);
  capEmit('channel');
  return { ok: true, paidC: paidC, founderPct: eq.founderPct };
}
/* 内部调拨（非跨界）：公司现金 ↔ 集团证券账户，opts.dir='in'|'out'，以元划转、
 * 零头分留证券账户（稿 §2.3）；入券护栏：仓位 >50% 直接禁止；仓位 >30% 或单笔 >¥50 万
 * 任一满足即需 opts.approved（稿 §8.3 / §3.2「或」口径，2026-12-04 定案）。 */
function _capExecInternal(st, amountC, opts) {
  var sec = st.accounts.corp.sec;
  var yuan = Math.floor(amountC / 100);
  if (yuan <= 0) return { ok: false, reason: '金额不对' };
  if (opts.dir === 'out') {
    var outC = Math.min(yuan * 100, sec.availC); // 只认已交收可用（不变量 4）
    if (outC < yuan * 100) return { ok: false, reason: '证券账户可转出的钱不够（未交收款不能转出）' };
    sec.availC -= outC;
    if (!_capCompanyEarnYuan(yuan, '集团证券账户划回')) { sec.availC += outC; return { ok: false, reason: '公司入账失败' }; }
    _capLedger(st, 'corpSec', '划转', -outC, '划回公司现金', 'internal');
    _capLedger(st, 'company', '划转', outC, '集团证券账户划回', 'internal');
    capEmit('channel');
    return { ok: true, movedC: outC };
  }
  /* in：护栏按划转后口径验 */
  var totalFundsC = capCompanyCashYuan() * 100 + capSecCashC(sec) + capPosValueC(st, 'corp');
  var afterSecC = capSecCashC(sec) + yuan * 100 + capPosValueC(st, 'corp');
  var posPct = totalFundsC > 0 ? afterSecC / totalFundsC * 100 : 0;
  if (posPct > CAP_PARAMS.corpSecGuardPct) return { ok: false, reason: '主业资金占用过高，董事会未通过' };
  if (!opts.approved && (posPct > CAP_PARAMS.corpSecApprPct || yuan > 500000)) return { ok: false, reason: '调拨超过 ¥50 万或仓位超三成，要先走审批' };
  if (!_capCompanySpendYuan(yuan, '划入集团证券账户')) return { ok: false, reason: '公司现金不足' };
  sec.availC += yuan * 100;
  _capLedger(st, 'company', '划转', -yuan * 100, '划入集团证券账户', 'internal');
  _capLedger(st, 'corpSec', '划转', yuan * 100, '公司现金划入', 'internal');
  capEmit('channel');
  return { ok: true, movedC: yuan * 100 };
}
/* 个人银行 ↔ 个人证券（三方存管，同一主体，精确到分，稿 §3.2 末）：
 * 转出到银行只认 availC 中已交收部分（不变量 4）。 */
function capBankSecTransfer(dir, amountC) {
  var st = capState();
  var f = st.accounts.founder, sec = f.sec;
  amountC = Math.round(+amountC || 0);
  if (amountC <= 0) return { ok: false, reason: '金额不对' };
  if (dir === 'in') {
    if (f.bankC < amountC) return { ok: false, reason: '个人银行账户余额不足' };
    f.bankC -= amountC; sec.availC += amountC;
    _capLedger(st, 'founderBank', '划转', -amountC, '转入证券账户', 'banksec');
    _capLedger(st, 'founderSec', '划转', amountC, '银行转入', 'banksec');
  } else if (dir === 'out') {
    if (sec.availC < amountC) return { ok: false, reason: '可转出的钱不够（未交收款不能转出）' };
    sec.availC -= amountC; f.bankC += amountC;
    _capLedger(st, 'founderSec', '划转', -amountC, '转出到银行', 'banksec');
    _capLedger(st, 'founderBank', '划转', amountC, '证券账户转入', 'banksec');
  } else return { ok: false, reason: '方向不对' };
  capEmit('transfer');
  return { ok: true };
}
/* 个人资产负债（稿 §11.1/§11.2）：来源封闭集合可复算 */
function capFounderNetWorthC(st) {
  st = st || capState();
  var f = st.accounts.founder;
  var secCash = capSecCashC(f.sec);
  var posVal = capPosValueC(st, 'founder');
  var groupValC = capGroupValuationC(st);
  var equityValC = Math.round(groupValC * st.equityStruct.founderPct / 100);
  return { bankC: f.bankC, secCashC: secCash, posValueC: posVal, equityValueC: equityValC, liabC: 0, netC: f.bankC + secCash + posVal + equityValC };
}
/* 集团估值区间（稿 §10.6：一期参考数）：最近利润 × 板块 PE 带；无利润数据时以净现金口径回落并注明 */
function capGroupValuationC(st) {
  st = st || capState();
  var profitC = capDistributableProfitC({});
  if (profitC > 0) return Math.round(profitC * 15); // 餐饮板块 PE 带中枢（参考数，非交易价）
  return Math.max(0, capCompanyCashYuan() * 100 + capSecCashC(st.accounts.corp.sec) + capPosValueC(st, 'corp'));
}

/* ================= 公司行动（稿 §7.2 第 6 步 / §7.4） =================
 * 现金分红：按持股数入对应账户 availC，创始人按持股期差别化扣税（稿 §11.3）；
 * 送股/拆股：股数按比例增、单位成本摊薄、总成本不变。行动由财报分红率生成、
 * 提前在 corpActions 里预告除权日，不当天突袭（稿 §7.2）。 */
function capScheduleCorpActions(st, day) {
  Object.keys(st.inst).forEach(function (sym) {
    var inst = st.inst[sym], p = capPoolOf(sym);
    if (!p || inst.kind === 'index' || !p.divRate) return;
    /* 每 180 天一次分红安排：除权日 = 财报发布后，提前 10 个交易日预告 */
    var cycle = Math.floor((day - (st.seedDay || CAP_PARAMS.startDay)) / 180);
    if (cycle < 1) return;
    var exDay = capAddTradingDays(st.seedDay || CAP_PARAMS.startDay, cycle * 120);
    if (day !== capAddTradingDays(exDay, -10)) return;
    if (st.corpActions.some(function (a) { return a.sym === sym && a.exDay === exDay; })) return;
    var lastFin = inst.fin.quarters[inst.fin.quarters.length - 1];
    if (!lastFin || lastFin.netC <= 0) return;
    var dpsC = Math.max(1, Math.round((lastFin.netC / Math.max(1, inst.sharesOut || 1)) * p.divRate * 4));
    st.corpActions.push({ sym: sym, kind: '分红', dpsC: dpsC, exDay: exDay, announcedDay: day, done: false });
    capNews(st, inst.name + ' 拟每股分红 ' + capMoneyC(dpsC) + '，除息日 ' + capDateTxt(exDay), sym);
  });
}
function capExecuteCorpActions(st, day) {
  st.corpActions.forEach(function (a) {
    if (a.done || a.exDay !== day) return;
    a.done = true;
    if (a.kind === '分红') {
      ['founder', 'corp'].forEach(function (acct) {
        var pos = capAcct(st, acct).pos[a.sym];
        if (!pos || !pos.qty) return;
        var grossC = a.dpsC * pos.qty;
        var taxC = 0;
        if (acct === 'founder') {
          var firstBuy = pos.lotsBuy && pos.lotsBuy.length ? pos.lotsBuy[0].day : day;
          taxC = Math.round(grossC * capDividendTaxRate(day - firstBuy, true));
          st.accounts.founder.divTaxHist.push({ day: day, grossC: grossC, taxC: taxC, kind: '股息', sym: a.sym });
        }
        capSec(st, acct).availC += (grossC - taxC);
        _capLedger(st, acct === 'corp' ? 'corpSec' : 'founderSec', '分红', grossC - taxC, a.sym + ' 现金分红' + (taxC ? '（扣股息税 ' + capMoneyC(taxC) + '）' : ''), 'corpact');
      });
      capNews(st, (st.inst[a.sym] ? st.inst[a.sym].name : a.sym) + ' 分红到账，除息参考价相应下调', a.sym);
    } else if (a.kind === '送股' || a.kind === '拆股') {
      var ratio = a.ratio || 0;
      if (ratio > 0) ['founder', 'corp'].forEach(function (acct) {
        var pos = capAcct(st, acct).pos[a.sym];
        if (!pos || !pos.qty) return;
        var add = Math.floor(pos.qty * ratio);
        pos.qty += add; pos.availQty += add; // 总成本不变，单位成本摊薄（稿 §7.4）
        if (pos.lotsBuy && pos.lotsBuy.length) pos.lotsBuy[pos.lotsBuy.length - 1].qty += add;
      });
    }
  });
}
/* 退市判定（稿 §8.2）：连续 6 季亏损且净资产为负 → ST 已有标记的走整理期；
 * 一期只做判定与新闻/停牌标记，整理期结算在后续（见文末未做清单中的说明）。 */
function capCheckDelist(st, day) {
  Object.keys(st.inst).forEach(function (sym) {
    var inst = st.inst[sym];
    if (inst.kind !== 'stock' || inst.status === '退市') return;
    var qs = inst.fin.quarters.slice(-6);
    if (qs.length < 6) return;
    var allLoss = qs.every(function (f) { return f.netC < 0; });
    var negEquity = qs[qs.length - 1].equityC < 0;
    if (allLoss && negEquity && inst.status === '上市') {
      inst.status = '停牌';
      capNews(st, inst.name + ' 因连续亏损且净资产为负停牌，后续将进入退市整理期', sym);
    }
  });
}

/* ================= 市场状态评估（稿 §8.1） ================= */
function capIndexReturn(st, sym, days, endDay) {
  var a = capBar(st, sym, endDay), b = null, d = endDay, n = days;
  while (n > 0) { d = capPrevTradingDay(d); n--; }
  b = capBar(st, sym, d);
  if (!a || !b || !b.c) return 0;
  return a.c / b.c - 1;
}
function capEvalIndustryCycle(st, day) {
  /* 餐饮周期读全市餐饮消费（citystats 守卫，稿 §8.1）；缺席时按种子因子回落 */
  var growth = null;
  try {
    if (typeof cityMarketDay === 'function') {
      var now = cityMarketDay(day), before = cityMarketDay(day - 30);
      if (before > 0) growth = now / before - 1;
    }
  } catch (e) {}
  if (growth == null) growth = capMarketFactor(day) * 4;
  st.industryCycle = growth > CAP_PARAMS.industryCycle.hot ? '繁荣' : growth < CAP_PARAMS.industryCycle.cold ? '寒冬' : '平稳';
}
function capEvalRegime(st, day) {
  var r = st.regime;
  r.stayDays++;
  var ret60 = capIndexReturn(st, '000300.SH', 60, day);
  var ret20 = capIndexReturn(st, '000300.SH', 20, day);
  /* 危机复合压力（稿 §8.1：三项至少两项）：20 日回撤 / 银行收紧（bank 域守卫）/ 信用事件（credit 域守卫） */
  var hits = 0;
  if (ret20 < -CAP_PARAMS.regime.crisisDrawdown20) hits++;
  try { var bk = GAME.state.bank; if (bk && bk.bankState) { var tight = 0, tot = 0; Object.keys(bk.bankState).forEach(function (k) { tot++; if ((bk.bankState[k].quota || 0) < CAP_PARAMS.event.creditQuotaTight) tight++; }); if (tot && tight / tot > CAP_PARAMS.event.creditTightShare) hits++; } } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.creditTier === 'function' && GAME.sel.creditTier() >= 2) hits++; } catch (e) {}
  r.stress = hits;
  var cur = r.state, next = cur;
  if (hits >= CAP_PARAMS.regime.crisisNeed) next = '危机';
  else if (cur === '危机') {
    if (hits === 0) r.crisisCalmDays++; else r.crisisCalmDays = 0;
    next = r.crisisCalmDays >= CAP_PARAMS.regime.crisisExitDays ? '熊市' : '危机'; // 危机退出先转熊市（稿 §8.1）
  } else if (ret60 > CAP_PARAMS.regime.bullRet60) next = '牛市';
  else if (ret60 < CAP_PARAMS.regime.bearRet60) next = '熊市';
  else if (cur === '牛市' && ret60 < CAP_PARAMS.regime.bullExitRet60) next = '震荡';
  else if (cur === '熊市' && ret60 > CAP_PARAMS.regime.bearExitRet60) next = '震荡';
  else if (cur === '危机') next = '熊市';
  if (next !== cur && day >= r.minUntil) { // 最短驻留防横跳（稿 §8.1）
    r.state = next; r.sinceDay = day; r.stayDays = 0;
    r.minUntil = day + CAP_PARAMS.regime.minStayTradingDays;
    r.timeline.push({ fromDay: day, state: next });
    /* 状态切换新闻（稿 §8.2：转入「危机」即市场暴跌触发之一；只留痕，漂移/
     * 波动/滑点沿用既有 regime 口径，不另加公式；单日跌幅 >5% 的新闻见 capEventDaily） */
    capNews(st, '大盘转入' + next + '，沪深300 近 60 个交易日' + (ret60 >= 0 ? '涨' : '跌') + ' ' + Math.abs(ret60 * 100).toFixed(1) + '%', '000300.SH');
  }
}
/* ================= 事件口（v2.9，稿 §6.1/§8.1/§8.2） =================
 * 挂接位置：capDailyDay 顺序链「财报发布之后、状态评估之前」。
 * 财报利好在 capFinPublishDue 内与暴雷对称处理（写同一冲击通道）；本函数只
 * 处理四类日界事件：行业周期档位切换、信贷松紧信号翻转、大盘单日暴跌、
 * 对手大动作（④，读 rivals 大事记）。
 * 冲击一律写次一交易日、经 _capAddShock 累加（同标的同日多源取和），再受涨跌停钳制。
 * 判定只用种子分片流或当日已结算状态；切换类事件以前一日已存状态为基准
 * （st._evtPrevCycle / st._evtPrevCreditTight，随存档走），快进与逐日同一天
 * 结果一致；bank/credit 只做「状态切换已发生」的新闻，不做逐日触发判据；
 * 对手大动作只读已持久化进存档的 rivals 大事记 st.log（day 已盖戳的事实），
 * 不用 rivals 当前态做历史重演输入。 */
function capEventDaily(st, day) {
  var evp = CAP_PARAMS.event, nextDay = capNextTradingDay(day);
  if (!st._evtLast || typeof st._evtLast !== 'object') st._evtLast = {};
  /* ① 行业/板块动向：餐饮周期档位切换（capEvalIndustryCycle 当日已评估） */
  var cyc = st.industryCycle;
  if (st._evtPrevCycle == null) st._evtPrevCycle = cyc;
  else if (cyc !== st._evtPrevCycle) {
    st._evtPrevCycle = cyc;
    if (day - (st._evtLast.industry || 0) >= evp.industryCooldownDays) {
      st._evtLast.industry = day;
      if (cyc === '繁荣' || cyc === '寒冬') {
        var band = CAP_PARAMS.shockBands.news, dir = cyc === '繁荣' ? 1 : -1;
        CAP_POOL.forEach(function (p) {
          if (p.ind !== '餐饮' || p.kind !== 'stock') return;
          var inst = st.inst[p.sym]; if (!inst) return;
          var rng = _capRng(capSeed() + _capHash(p.sym + '|evt-ind|' + day));
          _capAddShock(inst, nextDay, dir > 0 ? rng() * band[1] : band[0] + rng() * (0 - band[0]));
        });
        capNews(st, cyc === '繁荣' ? '全市餐饮消费转暖，同行门店客流回升' : '全市餐饮消费转冷，同行门店客流承压', '');
      } else {
        capNews(st, '全市餐饮消费回归平稳', '');
      }
    }
  }
  /* ② 信贷松紧事件：银行额度松紧信号翻转（与 capEvalRegime 危机判据同源同阈值，
   * 读 CAP_PARAMS.event.creditQuotaTight / creditTightShare）。只做新闻，不直接改个股价格——状态机
   * 已体现危机漂移 −0.20% / 波动 ×2.2，不另加冲击系数，避免双重计价。 */
  var tightNow = null;
  try {
    var bk = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.bank : null;
    if (bk && bk.bankState) {
      var tight = 0, tot = 0;
      Object.keys(bk.bankState).forEach(function (k) { tot++; if ((bk.bankState[k].quota || 0) < evp.creditQuotaTight) tight++; });
      if (tot) tightNow = tight / tot > evp.creditTightShare;
    }
  } catch (e) {}
  if (tightNow != null) {
    if (st._evtPrevCreditTight == null) st._evtPrevCreditTight = tightNow;
    else if (tightNow !== st._evtPrevCreditTight) {
      st._evtPrevCreditTight = tightNow;
      if (day - (st._evtLast.credit || 0) >= evp.creditCooldownDays) {
        st._evtLast.credit = day;
        capNews(st, tightNow ? '多家银行收紧信贷额度，企业融资环境趋紧' : '银行信贷额度有所松动，企业融资环境回暖', '');
      }
    }
  }
  /* ③ 大盘暴跌：单日指数跌幅 >5%（稿 §8.2 市场暴跌触发之一）；只对齐新闻，
   * 不新增公式（危机漂移/波动/滑点仍走 capEvalRegime 的既有口径）。 */
  if (day - (st._evtLast.indexDrop || 0) >= evp.indexDropCooldownDays) {
    var ret1 = capIndexReturn(st, '000300.SH', 1, day);
    if (ret1 < -evp.indexDropPct) {
      st._evtLast.indexDrop = day;
      capNews(st, '沪深300 单日大跌 ' + (Math.abs(ret1) * 100).toFixed(1) + '%，市场避险情绪升温', '000300.SH');
    }
  }
  /* ④ 对手大动作（v2.10；v2.11 扩展映射）：消费 rivals 域大事记 st.log（稿 §6.1/§8.2）。
   * 口径：只读已持久化进存档的条目（day 已盖戳的事实）；每轮只消费 day 在
   * (水位, 当日) 区间内的条目——滞后一日，不依赖 rivals 与 capital 的订阅顺序；
   * 消费后水位 st._evtRivalDay 前移（随 capital 域存档走），不重不漏。
   * 冲击只写该品牌自己的对手股（CAP_POOL p.rival === brandId），写次一交易日、
   * 经 _capAddShock 累加；随机数与行业事件同款分片流（sym + '|evt-rival|' + day）。
   * 新闻直接转发 log.text 原文（已是游戏世界内表述），传对手股代码；promo-end
   * 只发新闻、不给冲击；冷却只拦冲击（按品牌 + kind，5 个交易日），新闻每条
   * 仍转发一次；stance 只有 text 含「手头紧」（转守势）才给冲击；backlash 等
   * 其余 kind 资本市场不消费。
   * v2.11 新增：poach-done → rivalPoach、site-taken → rivalSite、finance → rivalFinance、
   * dish-launch / dish-imitate → rivalDish（共用同一带，kind 不同、冷却分开算）；
   * poach-start / poach-fail / poach-giveup / site-watch / site-lost 只发新闻、不给冲击；
   * site-locked 是玩家动作，不消费（既无冲击也无新闻）。 */
  var rlog = null;
  try {
    var rv = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null;
    if (rv && Array.isArray(rv.log)) rlog = rv.log;
  } catch (e) {}
  if (rlog) {
    if (typeof st._evtRivalDay !== 'number') st._evtRivalDay = day - 1;
    if (!st._evtLast.rival || typeof st._evtLast.rival !== 'object') st._evtLast.rival = {};
    var maxDay = st._evtRivalDay;
    for (var li = 0; li < rlog.length; li++) {
      var le = rlog[li];
      if (!le || typeof le.day !== 'number') continue;
      if (le.day <= st._evtRivalDay || le.day >= day) continue; // 只消费 (水位, 当日)
      if (le.day > maxDay) maxDay = le.day;
      var rband = null, isPromoEnd = false, newsOnly = false;
      if (le.kind === 'open-announce') rband = CAP_PARAMS.shockBands.rivalOpen;
      else if (le.kind === 'open') rband = CAP_PARAMS.shockBands.rivalOpenDone;
      else if (le.kind === 'promo-start') rband = CAP_PARAMS.shockBands.rivalPromo;
      else if (le.kind === 'stance' && String(le.text || '').indexOf('手头紧') >= 0) rband = CAP_PARAMS.shockBands.rivalStance;
      else if (le.kind === 'poach-done') rband = CAP_PARAMS.shockBands.rivalPoach; // v2.11：对手得了人，利好其股价
      else if (le.kind === 'site-taken') rband = CAP_PARAMS.shockBands.rivalSite; // v2.11：对手拿下好点位，利好其股价
      else if (le.kind === 'finance') rband = CAP_PARAMS.shockBands.rivalFinance; // v2.11：融到钱，利好其股价
      else if (le.kind === 'dish-launch' || le.kind === 'dish-imitate') rband = CAP_PARAMS.shockBands.rivalDish; // v2.11：新菜上市 / 仿品上市，利好其股价
      else if (le.kind === 'promo-end') isPromoEnd = true;
      else if (le.kind === 'poach-start' || le.kind === 'poach-fail' || le.kind === 'poach-giveup' || le.kind === 'site-watch' || le.kind === 'site-lost') newsOnly = true; // v2.11：只发新闻，不给冲击
      else continue; // site-locked（玩家动作）/ backlash / 其它 kind：资本市场不消费
      var rsym = null;
      for (var pi = 0; pi < CAP_POOL.length; pi++) if (CAP_POOL[pi].rival === le.brandId) { rsym = CAP_POOL[pi].sym; break; }
      if (!rsym) continue;
      var rinst = st.inst[rsym];
      if (!rinst) continue;
      if (rband) { // 冲击受冷却；新闻不受冷却，每条原文转发一次
        var rcd = (st._evtLast.rival[le.brandId] && st._evtLast.rival[le.brandId][le.kind]) || 0;
        if (le.day - rcd >= evp.rivalCooldownDays) {
          if (!st._evtLast.rival[le.brandId]) st._evtLast.rival[le.brandId] = {};
          st._evtLast.rival[le.brandId][le.kind] = le.day;
          var rrng = _capRng(capSeed() + _capHash(rsym + '|evt-rival|' + day));
          _capAddShock(rinst, nextDay, rband[0] + rrng() * (rband[1] - rband[0]));
        }
      }
      if (rband || isPromoEnd || newsOnly) capNews(st, le.text, rsym);
    }
    st._evtRivalDay = maxDay;
  }
}
function capFxDaily(st, day) {
  var rng = _capRng(capSeed() + _capHash('fx|' + day));
  var crisis = st.regime.state === '危机';
  var amp = crisis ? 0.008 : 0.0022;
  st.fx.USD = Math.max(500, Math.round(st.fx.USD * (1 + (rng() - 0.5) * 2 * amp)));
  st.fx.HKD = Math.max(60, Math.round(st.fx.HKD * (1 + (rng() - 0.5) * 2 * amp * 0.4))); // 港元联系汇率，波动小
  st.fxHist.push({ day: day, HKD: st.fx.HKD, USD: st.fx.USD });
  if (st.fxHist.length > CAP_PARAMS.fxRing) st.fxHist.splice(0, st.fxHist.length - CAP_PARAMS.fxRing);
}
function capCheckAlerts(st, day) {
  st.alerts = st.alerts.filter(function (al) {
    if (al.hit) return false;
    var px = capNowPriceC(st, al.sym);
    var hit = (al.cond === '涨破' && px >= al.priceC) || (al.cond === '跌破' && px <= al.priceC);
    if (hit) { al.hit = true; capNews(st, (st.inst[al.sym] ? st.inst[al.sym].name : al.sym) + ' ' + al.cond + ' ' + capPriceC(al.priceC) + ' 元', al.sym); }
    return !hit;
  });
}

/* ================= 日推进（稿 §2.1/§12.4：自订 time 事件，按 day 去重逐日补齐） ================= */
function capDailyDay(day) {
  var st = capState();
  capIpoDaily(st, day); // v2.31：筹备按自然日推进，休市日也走
  if (typeof capPrepDaily === 'function') capPrepDaily(st, day); // v2.43：投资者关系到点/期权离职回收/基金季度结算，休市日也走；不直接动公司现金
  if (!capIsTradingDay(day)) { // 休市日：只挪交收/解冻口径按交易日算，不生成 K 线（稿 §4.5）
    st._day = day;
    return st;
  }
  /* 顺序：先生成当日日线（读昨日已结算的经营与财报）→ 交收挪桶 → T+1 解冻 →
   * 公司行动预告/执行 → 财报发布 → 行业周期评估 → 事件口（capEventDaily）→
   * 状态评估 → 汇率 → 提醒/退市 */
  CAP_POOL.forEach(function (p) {
    var b = capBar(st, p.sym, day);
    var inst = st.inst[p.sym];
    if (b && inst) { inst.prevCloseC = inst.lastCloseC; inst.lastCloseC = b.c; inst.openC = b.o; inst.highC = b.h; inst.lowC = b.l; inst.volShares = b.v; }
    if (p.rival) { // 对手股日线实存环形（稿 §14）
      var ring = st.bars[p.sym] || (st.bars[p.sym] = []);
      if (b && !ring.some(function (x) { return x.d === day; })) { ring.push(b); if (ring.length > CAP_PARAMS.barsRing) ring.splice(0, ring.length - CAP_PARAMS.barsRing); }
    }
  });
  capSettleLots(st, day);
  capUnlockShares(st, day);
  capScheduleCorpActions(st, day);
  capExecuteCorpActions(st, day);
  capFinPublishDue(st, day);
  capEvalIndustryCycle(st, day);
  capEventDaily(st, day);
  capEvalRegime(st, day);
  capFxDaily(st, day);
  capCheckAlerts(st, day);
  capCheckDelist(st, day);
  /* 限价单当日有效：收盘未成交自动撤销并留痕（稿 §4.5）；市价单不跨日 */
  st.orders.slice().forEach(function (o) {
    if (o.day < day) {
      if (o.side === 'buy') { var rest = (o.frozenEstC || 0) - _capOrderSettledFrozen(o); if (rest > 0) _capUnfreezeCash(st, o.acct, o, rest); }
      else { var pos = capAcct(st, o.acct).pos[o.sym]; if (pos) pos.availQty += o.frozenQty || 0; }
      st.orders.splice(st.orders.indexOf(o), 1);
      _capLedger(st, o.acct === 'corp' ? 'corpSec' : 'founderSec', '解冻', 0, '委托到期自动撤销 ' + o.oid, o.oid);
    }
  });
  st._day = day; st._genDay = day;
  capEmit('daily');
  return st;
}
function capTick() {
  var st = capState();
  var day = capDay();
  if (st._day == null) st._day = day - 1;
  var guard = 0;
  while (st._day < day && guard++ < 370) capDailyDay(st._day + 1);
  /* 盘中：交易时段内撮合未终结委托（引擎随游戏时间推进，稿 §2.1） */
  if (capIsMarketOpen(day, capMin())) capProcessOrders();
}
/* 存档恢复后调用（SPLICE 的 save.js 恢复行）：清运行时缓存，持仓可卖数按 T+1 口径重对齐 */
function capRestore() {
  _capBarCache = {}; _capMktFactor = {};
  var st = capState();
  capUnlockShares(st, capDay());
  return st;
}

/* ================= 派生读数与写入口注册（稿 §2.1：GAME.sel.cap* / GAME.mut.capital.*） ================= */
function capAccountSummary(acct) {
  var st = capState();
  var a = capAcct(st, acct), sec = a.sec;
  var posVal = capPosValueC(st, acct);
  var cost = 0, realized = 0;
  Object.keys(a.pos).forEach(function (sym) { cost += a.pos[sym].costC || 0; realized += a.pos[sym].realizedC || 0; });
  var out = {
    acct: acct, secCashC: capSecCashC(sec), availC: sec.availC, frozenC: sec.frozenC, unsettledC: sec.unsettledC,
    posValueC: posVal, posCostC: cost, floatPnlC: posVal - cost, realizedC: realized,
    netAssetC: capSecCashC(sec) + posVal,
  };
  if (acct === 'founder') { out.bankC = a.bankC; out.netWorth = capFounderNetWorthC(st); out.netAssetC += a.bankC; }
  return out;
}
function capInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.capSummary) {
      GAME.sel.capSummary = capAccountSummary;
      GAME.sel.capState = function () { return capState(); };
      GAME.sel.capPrice = function (sym) { return capNowPriceC(capState(), sym); };
      GAME.sel.capBars = function (sym, n) { return capBars(capState(), sym, n || 60, capDay()); };
      GAME.sel.capRegime = function () { var st = capState(); return { state: st.regime.state, industryCycle: st.industryCycle, stress: st.regime.stress }; };
      GAME.sel.capFounderNetWorth = function () { return capFounderNetWorthC(capState()); };
    }
    if (GAME.mut && !GAME.mut.capital) {
      GAME.mut.capital = {
        transfer: function (kind, amountC, opts) { return capTransfer(kind, amountC, opts); },
        requestChannel: function (kind, amountC, note) { return capRequestChannel(kind, amountC, note); },
        bankSecTransfer: function (dir, amountC) { return capBankSecTransfer(dir, amountC); },
        payFounderSalary: function (opts) { return capPayFounderSalary(opts); },
        placeOrder: function (acct, sym, side, qty, opts) { return capPlaceOrder(acct, sym, side, qty, opts); },
        cancelOrder: function (oid) { return capCancelOrder(oid); },
        processOrders: function () { return capProcessOrders(); },
        settleTrade: function (tid) { return capSettleTrade(tid); },
        addWatch: function (sym) { var st = capState(); if (st.watch.indexOf(sym) < 0) st.watch.push(sym); capEmit('watch'); return st.watch; },
        addAlert: function (sym, cond, priceC) { var st = capState(); st.alerts.push({ sym: sym, cond: cond, priceC: Math.round(priceC || 0), hit: false }); capEmit('watch'); return st.alerts; },
      };
    }
    return true;
  } catch (e) { return false; }
}
capInstall();
/* v2.31 上市筹备入口注册（独立守卫：capSummary 已注册时也要补上） */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.capIpoOverview) {
      GAME.sel.capIpoOverview = capIpoOverview;
      GAME.sel.capIpoEligibility = capIpoEligibility;
      GAME.sel.capIpoPricing = capIpoPricing;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.ipoStart) {
      GAME.mut.capital.ipoStart = capIpoStart;
      GAME.mut.capital.ipoFixRectify = capIpoFixRectify;
      GAME.mut.capital.ipoCompleteCoach = capIpoCompleteCoach;
      GAME.mut.capital.ipoPrepareDoc = capIpoPrepareDoc;
      GAME.mut.capital.ipoSubmit = capIpoSubmit;
      GAME.mut.capital.ipoReply = capIpoReply;
      GAME.mut.capital.ipoSetPrice = capIpoSetPrice;
      GAME.mut.capital.ipoPause = capIpoPause;
      GAME.mut.capital.ipoResume = capIpoResume;
      GAME.mut.capital.ipoTerminate = capIpoTerminate;
    }
  }
} catch (e) {}
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { capTick(); } catch (e) {} });
    GAME.on('capital', function () {});
  }
} catch (e) {}

/* ================= 上市筹备（v2.31，稿 §10.2–10.4，只到发行定价） =================
 * 红线：本批不真正上市交易、不编假上市——定价完成即停，预估募资只记在
 * 筹备账上，募资未到账前绝不进公司现金；st.ipo 是筹备进程，不是上市
 * 标志（分红个税的上市判断只认 stage==='已上市'，本批永不出现）。
 * 门槛读真实经营数：近 12 个月账目（finLedgerMonths 唯一损益口径的月行）、
 * 门店总数、纳税等级与信用梯度（credit 读口）、大盘状态。费用一律走
 * GAME.mut.money.spend 真扣公司现金并落 capital 流水。 */
var CAP_IPO_PARAMS = {
  boards: {
    SH: { name: 'A股主板', revNeedC: 30000000000, storesNeed: 80, peCap: 23, coachMult: 1, inquiryRounds: 3, submitFeeYuan: 200000 },
    HK: { name: '港股主板', revNeedC: 20000000000, storesNeed: 80, peCap: 15, coachMult: 0.6, inquiryRounds: 2, submitFeeYuan: 150000 },
  },
  sponsors: [
    { id: 'huanan', name: '华南证券', feeYuan: 1800000, coachDays: 60, quality: 6, note: '餐饮连锁辅导经验多，节奏稳' },
    { id: 'jianghai', name: '江海证券', feeYuan: 1200000, coachDays: 75, quality: 2, note: '费用低，辅导期长一些' },
    { id: 'mingzhou', name: '明州证券', feeYuan: 2600000, coachDays: 45, quality: 10, note: '团队强、推进快，费用高' },
  ],
  signPct: 0.4,               // 签约付四成，辅导验收付余款
  rectify: [
    { id: 'share-reform', name: '股份制改造', costYuan: 300000, days: 15, note: '有限公司改股份公司，股权确权、净资产折股' },
    { id: 'fin-norm', name: '财务规范整改', costYuan: 250000, days: 20, note: '近三年账目梳理，门店现金与总账对齐' },
    { id: 'tax-check', name: '税务自查补正', costYuan: 150000, days: 10, note: '纳税申报逐项核对，该补的补齐' },
    { id: 'related-party', name: '关联交易清理', costYuan: 200000, days: 12, note: '与创始人及关联方的往来定价、合同补全' },
    { id: 'esop-norm', name: '员工持股平台规范', costYuan: 180000, days: 10, note: '持股平台份额确认、锁定承诺签署' },
  ],
  docs: [
    { id: 'prospectus', name: '招股说明书', costYuan: 400000, days: 20 },
    { id: 'audit', name: '审计报告', costYuan: 600000, days: 25 },
    { id: 'legal', name: '法律意见书', costYuan: 350000, days: 15 },
    { id: 'appraisal', name: '资产评估报告', costYuan: 200000, days: 10 },
    { id: 'use-of-proceeds', name: '募资用途说明', costYuan: 100000, days: 7 },
    { id: 'internal-control', name: '内部控制报告', costYuan: 250000, days: 15 },
  ],
  inquiryTopics: ['门店扩张速度与单店盈利是否匹配', '食材成本波动对毛利率的影响', '关联交易与创始人资金往来', '募资用途与现有门店回报'],
  stances: [
    { id: 'honest', name: '如实披露', costYuan: 80000, days: 10, score: 8, valPct: 0, note: '把账目与经营实情摆全，过会把握最高，定价不注水' },
    { id: 'explain', name: '补充说明', costYuan: 50000, days: 7, score: 4, valPct: 2, note: '补材料解释口径，把握与定价都略有提升' },
    { id: 'firm', name: '强硬回应', costYuan: 30000, days: 5, score: -6, valPct: 5, note: '坚持原口径，定价好看些，但审核印象受损' },
    { id: 'rosy', name: '乐观口径', costYuan: 30000, days: 5, score: -10, valPct: 8, note: '按最乐观情形回复，定价抬得高，过会风险大增' },
  ],
  acceptDays: 10,             // 申报到受理
  passScore: 60,              // 过会把握及格线
  newSharePct: 25,            // 新股占发行后总股本（稿 §10.2）
  underwritePct: 6,           // 承销保荐费约 6%（预估，发行时才付）
  cooldownTerminateDays: 90,  // 主动终止后冷却
  cooldownFailDays: 180,      // 撤回/被否后冷却（稿：6 个月内不得重启）
};
var CAP_IPO_ACTIVE = ['辅导', '材料', '已申报', '问询', '定价'];
function capIpoSponsor(id) { for (var i = 0; i < CAP_IPO_PARAMS.sponsors.length; i++) if (CAP_IPO_PARAMS.sponsors[i].id === id) return CAP_IPO_PARAMS.sponsors[i]; return null; }
function capIpoNormalize(st) {
  if (!st || st.ipo == null || typeof CAP_IPO_PARAMS === 'undefined') return null;
  var p = st.ipo;
  if (typeof p !== 'object') { st.ipo = null; return null; }
  if (!p.stage) p.stage = '辅导';
  if (!p.board || !CAP_IPO_PARAMS.boards[p.board]) p.board = 'SH';
  if (!Array.isArray(p.rectify)) p.rectify = CAP_IPO_PARAMS.rectify.map(function (r) { return { id: r.id, state: '待处理', readyDay: null, doneDay: null }; });
  if (!Array.isArray(p.docs)) p.docs = CAP_IPO_PARAMS.docs.map(function (r) { return { id: r.id, state: '待准备', readyDay: null, doneDay: null }; });
  if (!Array.isArray(p.fees)) p.fees = [];
  if (!Array.isArray(p.inquiries)) p.inquiries = [];
  if (!Array.isArray(p.log)) p.log = [];
  if (typeof p.spentC !== 'number') p.spentC = p.fees.reduce(function (n, f) { return n + (f.amtC || 0); }, 0);
  if (typeof p.score !== 'number') p.score = 55;
  if (typeof p.valAdjPct !== 'number') p.valAdjPct = 0;
  if (typeof p.paused !== 'boolean') p.paused = false;
  if (p.cooldownUntil == null) p.cooldownUntil = null;
  if (p.pricing === undefined) p.pricing = null;
  return p;
}
function capIpoFinancials() {
  var rows = [];
  try {
    if (typeof finLedgerMonths === 'function' && typeof finYmOfDay === 'function') {
      var ym = finYmOfDay(capDay()), y = +ym.split('-')[0];
      rows = finLedgerMonths(y - 1, ym).concat(finLedgerMonths(y, ym))
        .filter(function (r) { return r && r.revC != null && r.source !== 'empty'; })
        .sort(function (a, b) { return a.ym < b.ym ? -1 : 1; }).slice(-12);
    }
  } catch (e) { rows = []; }
  var revC = 0, netC = 0, net6C = 0;
  rows.forEach(function (r, i) { revC += r.revC || 0; netC += r.netC || 0; if (i >= rows.length - 6) net6C += r.netC || 0; });
  return { months: rows.length, rev12C: revC, net12C: netC, net6C: net6C };
}
function capIpoEligibility(board) {
  board = CAP_IPO_PARAMS.boards[board] ? board : 'SH';
  var B = CAP_IPO_PARAMS.boards[board], st = capState(), fin = capIpoFinancials();
  var stores = 0; try { stores = GAME.state.stores.total || 0; } catch (e) {}
  var grade = null, tier = null;
  try { if (GAME.sel && typeof GAME.sel.creditTaxGrade === 'function') grade = GAME.sel.creditTaxGrade(); } catch (e) {}
  try { if (GAME.sel && typeof GAME.sel.creditTier === 'function') tier = GAME.sel.creditTier(); } catch (e) {}
  var checks = [
    { key: 'rev', label: '近 12 个月营收', need: capMoneyC(B.revNeedC), actual: capMoneyC(fin.rev12C) + '（账目 ' + fin.months + ' 个月）', ok: fin.rev12C >= B.revNeedC,
      gap: fin.rev12C >= B.revNeedC ? '' : '还差 ' + capMoneyC(B.revNeedC - fin.rev12C) },
    { key: 'net', label: '近 12 个月净利润为正', need: '大于 ¥0', actual: capMoneyC(fin.net12C), ok: fin.net12C > 0,
      gap: fin.net12C > 0 ? '' : '还差 ' + capMoneyC(1 - fin.net12C) + ' 才转正' },
    { key: 'net6', label: '最近 6 个月净利润为正', need: '大于 ¥0', actual: capMoneyC(fin.net6C), ok: fin.net6C > 0,
      gap: fin.net6C > 0 ? '' : '还差 ' + capMoneyC(1 - fin.net6C) + ' 才转正' },
    { key: 'stores', label: '门店总数', need: B.storesNeed + ' 家', actual: stores + ' 家', ok: stores >= B.storesNeed,
      gap: stores >= B.storesNeed ? '' : '还差 ' + (B.storesNeed - stores) + ' 家' },
    { key: 'credit', label: '纳税信用与不良记录', need: '纳税等级 B 级以上、无严重不良记录',
      actual: grade ? ('纳税等级 ' + grade + ' 级' + (tier != null && tier >= 2 ? '，有严重不良记录未清' : '')) : '信用记录还没查到',
      ok: !!grade && 'AB'.indexOf(grade) >= 0 && (tier == null || tier < 2),
      gap: !grade ? '先等信用记录齐备' : ('AB'.indexOf(grade) < 0 ? '纳税等级要升到 B 级以上' : (tier >= 2 ? '先清掉严重不良记录' : '')) },
    { key: 'market', label: '市场窗口', need: '大盘不在危机中', actual: '大盘' + st.regime.state, ok: st.regime.state !== '危机',
      gap: st.regime.state === '危机' ? '等市场缓过来再启动' : '' },
  ];
  return { board: board, boardName: B.name, checks: checks, ok: checks.every(function (c) { return c.ok; }), fin: fin, stores: stores };
}
function _capIpoSpend(st, p, yuan, why) {
  yuan = Math.round(yuan);
  if (capCompanyCashYuan() < yuan) return { ok: false, reason: '公司现金不足，这笔 ' + capMoneyC(yuan * 100) + ' 付不出（现有 ' + capMoneyC(capCompanyCashYuan() * 100) + '）' };
  if (!_capCompanySpendYuan(yuan, why)) return { ok: false, reason: '公司现金划出失败' };
  p.spentC += yuan * 100;
  p.fees.push({ day: capDay(), amtC: yuan * 100, why: why });
  _capLedger(st, 'company', '上市筹备', -yuan * 100, why, 'ipo');
  return { ok: true, yuan: yuan };
}
function _capIpoLog(p, text) { p.log.push({ day: capDay(), text: text }); capNews(capState(), text); }
function capIpoStart(board, sponsorId) {
  var st = capState(), p = capIpoNormalize(st), day = capDay();
  if (p && CAP_IPO_ACTIVE.indexOf(p.stage) >= 0) return { ok: false, reason: '上市筹备已经在推进了（' + p.stage + '阶段）' };
  if (p && p.stage === '定价完成') return { ok: false, reason: '发行定价已经完成，募资到账前不能再启动一轮' };
  if (p && p.cooldownUntil && day < p.cooldownUntil) return { ok: false, reason: '上一轮筹备已了结，要等到 ' + capDateTxt(p.cooldownUntil) + '（还差 ' + (p.cooldownUntil - day) + ' 天）才能重新启动' };
  var sp = capIpoSponsor(sponsorId);
  if (!sp) return { ok: false, reason: '先选一家辅导机构' };
  var el = capIpoEligibility(board);
  if (!el.ok) {
    var gaps = el.checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.label + '：' + c.gap; }).join('；');
    return { ok: false, reason: '还没够' + el.boardName + '的门槛——' + gaps, eligibility: el };
  }
  var B = CAP_IPO_PARAMS.boards[el.board];
  var coachDays = Math.round(sp.coachDays * B.coachMult);
  var signYuan = Math.round(sp.feeYuan * CAP_IPO_PARAMS.signPct);
  var np = {
    stage: '辅导', board: el.board, sponsorId: sp.id, sponsorName: sp.name,
    startDay: day, coachDays: coachDays, coachEndDay: day + coachDays, coachFeeYuan: sp.feeYuan, coachPaidYuan: 0,
    rectify: CAP_IPO_PARAMS.rectify.map(function (r) { return { id: r.id, state: '待处理', readyDay: null, doneDay: null }; }),
    docs: CAP_IPO_PARAMS.docs.map(function (r) { return { id: r.id, state: '待准备', readyDay: null, doneDay: null }; }),
    fees: [], inquiries: [], log: [], spentC: 0, score: 55 + sp.quality, valAdjPct: 0,
    paused: false, pausedSince: null, acceptDay: null, inquiryRound: 0, replyReadyDay: null,
    pricing: null, cooldownUntil: null, endedDay: null, endReason: '',
  };
  var pay = _capIpoSpend(st, np, signYuan, '上市辅导签约费（' + sp.name + '）');
  if (!pay.ok) return pay;
  np.coachPaidYuan = signYuan;
  st.ipo = np;
  _capIpoLog(np, '行无疆启动' + B.name + '上市筹备，' + sp.name + '进场辅导，辅导期 ' + coachDays + ' 天');
  capEmit('ipo');
  return { ok: true, ipo: np, signYuan: signYuan, coachDays: coachDays };
}
function _capIpoActive() {
  var st = capState(), p = capIpoNormalize(st);
  if (!p || CAP_IPO_ACTIVE.indexOf(p.stage) < 0) return { st: st, p: null, err: { ok: false, reason: '现在没有推进中的上市筹备' } };
  if (p.paused) return { st: st, p: p, err: { ok: false, reason: '筹备正暂停着，先恢复再推进' } };
  return { st: st, p: p, err: null };
}
function capIpoFixRectify(id) {
  var a = _capIpoActive(); if (a.err) return a.err;
  if (a.p.stage !== '辅导') return { ok: false, reason: '规范整改要在辅导期里处理' };
  var def = null; CAP_IPO_PARAMS.rectify.forEach(function (r) { if (r.id === id) def = r; });
  var item = null; a.p.rectify.forEach(function (r) { if (r.id === id) item = r; });
  if (!def || !item) return { ok: false, reason: '没有这项整改事项' };
  if (item.state !== '待处理') return { ok: false, reason: def.name + '已经在处理或处理完了' };
  var pay = _capIpoSpend(a.st, a.p, def.costYuan, '上市规范整改：' + def.name);
  if (!pay.ok) return pay;
  item.state = '处理中'; item.readyDay = capDay() + def.days;
  _capIpoLog(a.p, def.name + '开始处理，预计 ' + capDateTxt(item.readyDay) + ' 完成');
  capEmit('ipo');
  return { ok: true, item: item, costYuan: def.costYuan, readyDay: item.readyDay };
}
function capIpoCompleteCoach() {
  var a = _capIpoActive(); if (a.err) return a.err;
  var p = a.p;
  if (p.stage !== '辅导') return { ok: false, reason: '现在不在辅导期' };
  var undone = p.rectify.filter(function (r) { return r.state !== '已完成'; });
  if (undone.length) return { ok: false, reason: '还有 ' + undone.length + ' 项规范整改没完成，辅导验收过不了' };
  if (capDay() < p.coachEndDay) return { ok: false, reason: '辅导期还没满，还差 ' + (p.coachEndDay - capDay()) + ' 天（到 ' + capDateTxt(p.coachEndDay) + '）' };
  var rest = p.coachFeeYuan - p.coachPaidYuan;
  if (rest > 0) { var pay = _capIpoSpend(a.st, p, rest, '上市辅导验收尾款（' + p.sponsorName + '）'); if (!pay.ok) return pay; p.coachPaidYuan += rest; }
  p.stage = '材料'; p.score += 5;
  _capIpoLog(p, p.sponsorName + '出具辅导验收意见，开始准备申报材料');
  capEmit('ipo');
  return { ok: true, stage: p.stage, paidYuan: rest };
}
function capIpoPrepareDoc(id) {
  var a = _capIpoActive(); if (a.err) return a.err;
  if (a.p.stage !== '材料') return { ok: false, reason: '申报材料要在辅导验收后准备' };
  var def = null; CAP_IPO_PARAMS.docs.forEach(function (r) { if (r.id === id) def = r; });
  var item = null; a.p.docs.forEach(function (r) { if (r.id === id) item = r; });
  if (!def || !item) return { ok: false, reason: '材料清单里没有这一项' };
  if (item.state !== '待准备') return { ok: false, reason: def.name + '已经在准备或准备好了' };
  var pay = _capIpoSpend(a.st, a.p, def.costYuan, '申报材料：' + def.name);
  if (!pay.ok) return pay;
  item.state = '准备中'; item.readyDay = capDay() + def.days;
  _capIpoLog(a.p, def.name + '开始编制，预计 ' + capDateTxt(item.readyDay) + ' 齐备');
  capEmit('ipo');
  return { ok: true, item: item, costYuan: def.costYuan, readyDay: item.readyDay };
}
function capIpoDocsReadyPct(p) {
  p = p || capIpoNormalize(capState());
  if (!p || !p.docs.length) return 0;
  return Math.round(p.docs.filter(function (d) { return d.state === '已齐备'; }).length / p.docs.length * 100);
}
function capIpoSubmit() {
  var a = _capIpoActive(); if (a.err) return a.err;
  var p = a.p;
  if (p.stage !== '材料') return { ok: false, reason: '现在还不到申报的时候' };
  var pct = capIpoDocsReadyPct(p);
  if (pct < 100) return { ok: false, reason: '申报材料只齐备了 ' + pct + '%，齐了才能申报' };
  var el = capIpoEligibility(p.board);
  if (!el.ok) return { ok: false, reason: '申报前复核没过——' + el.checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.label + '：' + c.gap; }).join('；'), eligibility: el };
  var fee = CAP_IPO_PARAMS.boards[p.board].submitFeeYuan;
  var pay = _capIpoSpend(a.st, p, fee, '上市申报费用');
  if (!pay.ok) return pay;
  p.stage = '已申报'; p.submitDay = capDay(); p.acceptDay = capDay() + CAP_IPO_PARAMS.acceptDays;
  _capIpoLog(p, '申报材料已递交，预计 ' + capDateTxt(p.acceptDay) + ' 受理');
  capEmit('ipo');
  return { ok: true, stage: p.stage, acceptDay: p.acceptDay, feeYuan: fee };
}
function capIpoReply(stanceId) {
  var a = _capIpoActive(); if (a.err) return a.err;
  var p = a.p;
  if (p.stage !== '问询') return { ok: false, reason: '现在没有待回复的问询' };
  if (p.replyReadyDay) return { ok: false, reason: '这一轮回复已经递上去了，等审核意见' };
  var stance = null; CAP_IPO_PARAMS.stances.forEach(function (s) { if (s.id === stanceId) stance = s; });
  if (!stance) return { ok: false, reason: '先定回复口径' };
  var pay = _capIpoSpend(a.st, p, stance.costYuan, '问询回复（第 ' + p.inquiryRound + ' 轮）');
  if (!pay.ok) return pay;
  p.score += stance.score; p.valAdjPct += stance.valPct;
  p.replyReadyDay = capDay() + stance.days;
  p.inquiries.push({ round: p.inquiryRound, topic: CAP_IPO_PARAMS.inquiryTopics[(p.inquiryRound - 1) % CAP_IPO_PARAMS.inquiryTopics.length],
    stance: stance.id, stanceName: stance.name, day: capDay(), readyDay: p.replyReadyDay });
  _capIpoLog(p, '第 ' + p.inquiryRound + ' 轮问询已按「' + stance.name + '」回复，预计 ' + capDateTxt(p.replyReadyDay) + ' 有意见');
  capEmit('ipo');
  return { ok: true, round: p.inquiryRound, score: capIpoPassPct(p), valAdjPct: p.valAdjPct, readyDay: p.replyReadyDay };
}
function capIpoPassPct(p) { return _capClamp(Math.round(p ? p.score : 0), 5, 95); }
function capIpoPricing() {
  var st = capState(), p = capIpoNormalize(st);
  if (!p) return { ok: false, reason: '还没有启动上市筹备' };
  var B = CAP_IPO_PARAMS.boards[p.board];
  if (st.regime.state === '危机') return { ok: false, reason: '大盘在危机中，发行窗口关着，先等市场缓过来' };
  var shares = Math.max(1, Math.round((st.equityStruct.regCapitalC || 0) / 100)); // 每股面值 ¥1
  var lowC = null, highC = null, source = '';
  try {
    if (typeof vstate === 'function') {
      var reps = vstate().reports || [];
      for (var i = reps.length - 1; i >= 0; i--) {
        var r = reps[i];
        if (r && !r.summaryOnly && r.synth && r.synth.lowC != null && r.synth.highC != null) {
          var lo = (r.bridge && r.bridge.equityC != null && r.synth.midC) ? r.synth.lowC + (r.bridge.equityC - r.synth.midC) : r.synth.lowC;
          var hi = (r.bridge && r.bridge.equityC != null && r.synth.midC) ? r.synth.highC + (r.bridge.equityC - r.synth.midC) : r.synth.highC;
          lowC = lo / shares; highC = hi / shares; source = '财务管理中心最近一份企业估值报告（' + (r.dateLabel || '') + '）';
          break;
        }
      }
    }
  } catch (e) {}
  if (lowC == null || !(highC > 0)) {
    var gv = capGroupValuationC(st);
    lowC = gv * 0.85 / shares; highC = gv * 1.15 / shares;
    source = '按最近利润与餐饮同行估值带估的参考区间，生成企业估值报告后会更准';
  }
  /* v2.43：机构关注度抬定价区间（关注度 100 封顶 +5%）；没做过投资者关系时为 0，区间与从前一致 */
  var irAttention = (typeof capIrAttention === 'function') ? capIrAttention(st) : 0;
  var irAdjPct = Math.min(5, irAttention * 0.05);
  var adj = 1 + (p.valAdjPct || 0) / 100 + irAdjPct / 100 + (st.regime.state === '牛市' ? 0.10 : st.regime.state === '熊市' ? -0.15 : 0);
  lowC = Math.max(100, Math.round(lowC * adj)); highC = Math.max(lowC + 1, Math.round(highC * adj));
  var fin = capIpoFinancials();
  var epsC = fin.net12C > 0 ? fin.net12C / shares : 0;
  var peCapC = epsC > 0 ? Math.round(epsC * B.peCap) : null;
  if (peCapC && highC > peCapC) { highC = peCapC; if (lowC > highC) lowC = Math.max(100, Math.round(highC * 0.9)); }
  var newShares = Math.round(shares * CAP_IPO_PARAMS.newSharePct / (100 - CAP_IPO_PARAMS.newSharePct));
  return { ok: true, lowC: lowC, highC: highC, source: source, shares: shares, newShares: newShares,
    epsC: Math.round(epsC), peCap: B.peCap, peCapC: peCapC, regime: st.regime.state, valAdjPct: p.valAdjPct || 0,
    irAttention: irAttention, irAdjPct: Math.round(irAdjPct * 100) / 100,
    raiseAtLowC: lowC * newShares, raiseAtHighC: highC * newShares };
}
function capIpoSetPrice(priceC) {
  var a = _capIpoActive(); if (a.err) return a.err;
  var p = a.p;
  if (p.stage !== '定价') return { ok: false, reason: '还没走到发行定价这一步' };
  var pr = capIpoPricing();
  if (!pr.ok) return pr;
  priceC = Math.round(+priceC || 0);
  if (priceC < pr.lowC || priceC > pr.highC)
    return { ok: false, reason: '发行价要在 ' + capPriceC(pr.lowC) + '–' + capPriceC(pr.highC) + ' 元之间定', pricing: pr };
  var raiseC = priceC * pr.newShares;
  var feeC = Math.round(raiseC * CAP_IPO_PARAMS.underwritePct / 100);
  p.pricing = { priceC: priceC, lowC: pr.lowC, highC: pr.highC, newShares: pr.newShares,
    raiseEstC: raiseC, underwriteFeeEstC: feeC, netRaiseEstC: raiseC - feeC, day: capDay(), source: pr.source };
  p.stage = '定价完成'; p.endedDay = capDay();
  _capIpoLog(p, '发行价定在每股 ' + capPriceC(priceC) + ' 元，预估募资 ' + capMoneyC(raiseC) + '（尚未到账，不计入公司现金）');
  capEmit('ipo');
  return { ok: true, pricing: p.pricing, cashYuan: capCompanyCashYuan() };
}
function capIpoPause() {
  var st = capState(), p = capIpoNormalize(st);
  if (!p || CAP_IPO_ACTIVE.indexOf(p.stage) < 0) return { ok: false, reason: '没有推进中的筹备可暂停' };
  if (p.paused) return { ok: false, reason: '已经暂停着了' };
  p.paused = true; p.pausedSince = capDay();
  _capIpoLog(p, '上市筹备暂停，各项期限顺延');
  capEmit('ipo');
  return { ok: true, paused: true };
}
function capIpoResume() {
  var st = capState(), p = capIpoNormalize(st);
  if (!p || !p.paused) return { ok: false, reason: '筹备没有暂停' };
  var shift = Math.max(0, capDay() - (p.pausedSince || capDay()));
  ['coachEndDay', 'acceptDay', 'replyReadyDay'].forEach(function (k) { if (p[k]) p[k] += shift; });
  p.rectify.concat(p.docs).forEach(function (r) { if (r.readyDay && r.state !== '已完成' && r.state !== '已齐备') r.readyDay += shift; });
  p.paused = false; p.pausedSince = null;
  _capIpoLog(p, '上市筹备恢复推进，期限顺延 ' + shift + ' 天');
  capEmit('ipo');
  return { ok: true, shiftDays: shift };
}
function capIpoTerminate() {
  var st = capState(), p = capIpoNormalize(st);
  if (!p || CAP_IPO_ACTIVE.indexOf(p.stage) < 0) return { ok: false, reason: '没有推进中的筹备可终止' };
  var withdrawn = ['已申报', '问询', '定价'].indexOf(p.stage) >= 0;
  p.stage = withdrawn ? '已撤回' : '已终止';
  p.paused = false; p.endedDay = capDay();
  p.cooldownUntil = capDay() + (withdrawn ? CAP_IPO_PARAMS.cooldownFailDays : CAP_IPO_PARAMS.cooldownTerminateDays);
  p.endReason = withdrawn ? '申报后主动撤回' : '主动终止筹备';
  _capIpoLog(p, '上市筹备' + (withdrawn ? '撤回' : '终止') + '，已花掉的 ' + capMoneyC(p.spentC) + ' 不退回；到 ' + capDateTxt(p.cooldownUntil) + ' 才能重新启动');
  capEmit('ipo');
  return { ok: true, stage: p.stage, sunkC: p.spentC, cooldownUntil: p.cooldownUntil };
}
function capIpoDaily(st, day) {
  var p = capIpoNormalize(st);
  if (!p || p.paused || CAP_IPO_ACTIVE.indexOf(p.stage) < 0) return;
  var changed = false;
  p.rectify.forEach(function (r) {
    if (r.state === '处理中' && r.readyDay != null && day >= r.readyDay) {
      r.state = '已完成'; r.doneDay = day; changed = true;
      var def = null; CAP_IPO_PARAMS.rectify.forEach(function (x) { if (x.id === r.id) def = x; });
      _capIpoLog(p, (def ? def.name : r.id) + '整改完成');
    }
  });
  p.docs.forEach(function (r) {
    if (r.state === '准备中' && r.readyDay != null && day >= r.readyDay) {
      r.state = '已齐备'; r.doneDay = day; changed = true;
      var def = null; CAP_IPO_PARAMS.docs.forEach(function (x) { if (x.id === r.id) def = x; });
      _capIpoLog(p, (def ? def.name : r.id) + '已齐备（材料齐备度 ' + capIpoDocsReadyPct(p) + '%）');
    }
  });
  if (p.stage === '已申报' && p.acceptDay != null && day >= p.acceptDay) {
    p.stage = '问询'; p.inquiryRound = 1; changed = true;
    _capIpoLog(p, '申报已受理，收到第 1 轮问询：' + CAP_IPO_PARAMS.inquiryTopics[0]);
  } else if (p.stage === '问询' && p.replyReadyDay != null && day >= p.replyReadyDay) {
    p.replyReadyDay = null; changed = true;
    var rounds = CAP_IPO_PARAMS.boards[p.board].inquiryRounds;
    if (p.inquiryRound < rounds) {
      p.inquiryRound++;
      _capIpoLog(p, '收到第 ' + p.inquiryRound + ' 轮问询：' + CAP_IPO_PARAMS.inquiryTopics[(p.inquiryRound - 1) % CAP_IPO_PARAMS.inquiryTopics.length]);
    } else if (capIpoPassPct(p) >= CAP_IPO_PARAMS.passScore) {
      p.stage = '定价';
      _capIpoLog(p, '审核通过，进入发行定价；募资到账前公司现金不变');
    } else {
      p.stage = '已否决'; p.endedDay = day;
      p.cooldownUntil = day + CAP_IPO_PARAMS.cooldownFailDays;
      p.endReason = '审核未通过';
      _capIpoLog(p, '审核未通过，本轮筹备结束，已花掉的 ' + capMoneyC(p.spentC) + ' 不退回；到 ' + capDateTxt(p.cooldownUntil) + ' 才能重新启动');
    }
  }
  if (changed) capEmit('ipo');
}
function capIpoOverview() {
  var st = capState(), p = capIpoNormalize(st);
  return {
    ipo: p, active: !!(p && CAP_IPO_ACTIVE.indexOf(p.stage) >= 0),
    eligibilitySH: capIpoEligibility('SH'), eligibilityHK: capIpoEligibility('HK'),
    sponsors: CAP_IPO_PARAMS.sponsors, rectifyDefs: CAP_IPO_PARAMS.rectify, docDefs: CAP_IPO_PARAMS.docs,
    stances: CAP_IPO_PARAMS.stances, docsReadyPct: p ? capIpoDocsReadyPct(p) : 0,
    passPct: p ? capIpoPassPct(p) : null, cashYuan: capCompanyCashYuan(),
  };
}

/* ================= 界面（稿 §15）：资本市场页 =================
 * 顶部集团/个人账户切换（防下错单）+ 市场状态条 + 页签：市场总览 / 股票市场 /
 * 基金市场 / 期货市场 / 衍生品市场 / 一级市场 / 银行与资产管理。
 * 一期开放：总览、股票（A股）、基金（场内 ETF）、银行与资产管理（只读衔接）。
 * 期货/衍生品/一级市场一期没有可交易合约与发行安排，页面如实写市场现状。
 * 行情区固定标注「模拟行情」；分钟线标注「盘中走势由当日行情推演」（稿 §15.2）。 */
var capUiAcct = 'founder';
var capUiTab = 'overview';
var capUiSym = '603901.SH';
/* v1.5.2 股票市场重做（只动股票页签）：排序/搜索/K 线周期三组界面状态，只在渲染层用 */
var capUiSortKey = 'chg';    // 默认按涨跌幅降序（拍板 3）
var capUiSortDir = -1;       // -1 降序 / 1 升序；点同一表头切换方向
var capUiSearch = '';        // 搜索框内容（名称/代码；不支持拼音首字母，拍板 7）
var capUiKPeriod = 'daily';  // K 线周期：daily 日K / min5 5分钟 / intraday 分时（拍板 8：仅三档）
var CAP_TABS = [['overview', '市场总览'], ['stocks', '股票市场'], ['funds', '基金市场'], ['futures', '期货市场'], ['derivatives', '衍生品市场'], ['primary', '一级市场'], ['listed', '上市公司'], ['founderbank', '私人银行'], ['bankassets', '银行与资产管理']];
function capFmtPct(v) { return (v >= 0 ? '+' : '') + (v * 100).toFixed(2) + '%'; }
function capChangeOf(st, sym) {
  var inst = st.inst[sym]; if (!inst || !inst.prevCloseC) return 0;
  return inst.lastCloseC / inst.prevCloseC - 1;
}
/* ---- v1.5.2 股票市场：涨跌色 / 当日行情快照 / 排序 / 搜索（只在渲染层算，不改池与存储） ---- */
function capChgColor(chg) { return chg > 0 ? '#e05252' : chg < 0 ? '#3fa66a' : '#8a97a8'; } // 涨红跌绿，平盘中性灰（拍板 5）
function capFmtChgC(chgC) { return (chgC >= 0 ? '+' : '') + (chgC / 100).toFixed(2); }
function capFmtVol(v) { // 成交量以手展示（A股一手 100 股，CAP_PARAMS.rulesA.lot）
  var hands = (v || 0) / 100;
  if (hands >= 10000) return (hands / 10000).toFixed(2) + '万手';
  return Math.round(hands).toLocaleString('zh-CN') + '手';
}
function capFmtAmtC(amtC) { // 成交额：量 × 收盘价（拍板 1），分转元后按万/亿展示
  var y = (amtC || 0) / 100;
  if (y >= 100000000) return (y / 100000000).toFixed(2) + '亿';
  if (y >= 10000) return (y / 10000).toFixed(2) + '万';
  return capMoneyC(amtC);
}
/* 当日行情快照：最新价取盘中推演价（已收盘时即收盘价）；涨跌额 = 最新价 − 昨收；
 * 成交额 = 成交量 × 收盘价；指数行成交量为 0，展示为 —（不编数）。 */
function capNowQuote(st, sym) {
  var inst = st.inst[sym]; if (!inst) return null;
  var day = capIsTradingDay(capDay()) ? capDay() : capPrevTradingDay(capDay());
  var bar = capBar(st, sym, day);
  var prevC = inst.prevCloseC || inst.anchorC;
  var nowC = capNowPriceC(st, sym);
  var closeC = (bar && bar.c) || inst.lastCloseC;
  var vol = (bar && bar.v) || inst.volShares || 0;
  var pe = null;
  var qs = inst.fin.quarters.slice(-4);
  if (qs.length) { var eps = qs.reduce(function (n, f) { return n + f.netC; }, 0) / Math.max(1, inst.sharesOut || 1); if (eps > 0) pe = closeC / eps; }
  return { sym: sym, inst: inst, prevC: prevC, nowC: nowC, closeC: closeC, chgC: nowC - prevC, chg: prevC ? nowC / prevC - 1 : 0, vol: vol, amtC: vol * closeC, mktCapC: closeC * (inst.sharesOut || 0), pe: pe };
}
function capStockMatches(p, q) { // 按名称/代码搜；代码支持 603901 与 603901.SH 两种写法
  if (!q) return true;
  var s = String(q).trim(); if (!s) return true;
  if (p.name.indexOf(s) >= 0) return true;
  var qu = s.toUpperCase();
  if (p.sym.toUpperCase().indexOf(qu) >= 0) return true;
  var qDigits = qu.replace(/\.SH$/, '').replace(/\.SZ$/, '');
  if (!qDigits || !/^[0-9]+$/.test(qDigits)) return false;
  var symDigits = p.sym.split('.')[0];
  return symDigits === qDigits || symDigits.indexOf(qDigits) === 0;
}
function capSortStocks(rows, key, dir) { // 只排渲染用的副本，不动 CAP_POOL 与 inst 顺序
  var arr = rows.slice();
  function val(r, k) {
    if (k === 'price') return r.nowC;
    if (k === 'chg') return r.chg;
    if (k === 'chgAmt') return r.chgC;
    if (k === 'vol') return r.vol;
    if (k === 'amt') return r.amtC;
    if (k === 'pe') return r.pe;
    if (k === 'mktCap') return r.mktCapC;
    return 0;
  }
  arr.sort(function (a, b) {
    var va = val(a, key), vb = val(b, key);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;   // 市盈率算不出的（每股收益 ≤0）永远排最后
    if (vb == null) return -1;
    return (va - vb) * dir;
  });
  return arr;
}
function capMinLabel(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
function capMaSeries(closes, n) { // 简单均线（收盘价序列，元）；不足 n 根处为空
  var out = [];
  for (var i = 0; i < closes.length; i++) {
    if (i < n - 1) { out.push(null); continue; }
    var s = 0;
    for (var j = i - n + 1; j <= i; j++) s += closes[j];
    out.push(Math.round(s / n * 100) / 100);
  }
  return out;
}
function capMinuteKlineBars(st, sym, day) { // 1 分钟点列按 5 分钟成组拼 OHLC（复用 capMinuteBars，不另起生成器）
  var pts = capMinuteBars(st, sym, day, 1);
  var buckets = {}, order = [];
  pts.forEach(function (p) {
    var k = Math.floor(p.min / 5);
    if (!buckets[k]) { buckets[k] = []; order.push(k); }
    buckets[k].push(p.c);
  });
  return order.map(function (k) {
    var cs = buckets[k];
    return { min: k * 5, o: cs[0], h: Math.max.apply(null, cs), l: Math.min.apply(null, cs), c: cs[cs.length - 1] };
  });
}
function capKpiRow(cards) {
  return '<div class="kpiRow">' + cards.map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
}
function capDrawKline(el, sym) { capDrawKlinePeriod(el, sym, 'daily', false); } // 旧调用口径：日线、无均线（基金页签沿用，不动）
/* K 线区（v1.5.2）：日 K（最近 60 根，股票加 MA5/MA10，量柱按涨跌着色）/
 * 5 分钟（1 分钟点列成组拼 OHLC，分钟量不另造、不画量柱）/ 分时（5 分钟点列连线）。
 * 分时与 5 分钟复用 capMinuteBars / 布朗桥推演，旁标「盘中走势由当日行情推演」。 */
function capDrawKlinePeriod(el, sym, period, withMA) {
  if (!el) return;
  var st = capState();
  var day = capIsTradingDay(capDay()) ? capDay() : capPrevTradingDay(capDay());
  var noEcharts = (typeof echarts === 'undefined' || !echarts || typeof echarts.init !== 'function');
  if (period === 'intraday' || period === 'min5') {
    if (period === 'intraday') {
      var pts = capMinuteBars(st, sym, day, 5);
      if (!pts.length) { el.innerHTML = '<div style="font-size:12px;color:var(--mut);padding:20px 0">今天休市，盘中没有走势。</div>'; return; }
      if (noEcharts) {
        el.innerHTML = '<table class="tbl"><tr><th>时间</th><th>价格</th></tr>' + pts.map(function (p) { return '<tr><td>' + capMinLabel(p.min) + '</td><td>' + capPriceC(p.c) + '</td></tr>'; }).join('') + '</table>';
        return;
      }
      var bar0 = capBar(st, sym, day);
      var prevC = st.inst[sym] ? (st.inst[sym].prevCloseC || 0) : 0;
      var chart0 = echarts.init(el);
      chart0.setOption({
        animation: false, tooltip: { trigger: 'axis' },
        grid: [{ left: 48, right: 16, top: 18, bottom: 24 }],
        xAxis: [{ type: 'category', data: pts.map(function (p) { return capMinLabel(p.min); }), axisLabel: { color: '#8fa3bf' } }],
        yAxis: [{ scale: true, axisLabel: { color: '#8fa3bf' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.08)' } } }],
        series: [{ type: 'line', data: pts.map(function (p) { return p.c / 100; }), symbol: 'none', lineStyle: { width: 2, color: (bar0 && bar0.c >= bar0.o) ? '#e05252' : '#3fa66a' },
          markLine: { silent: true, symbol: 'none', lineStyle: { color: '#8a97a8', type: 'dashed' }, label: { color: '#8a97a8', formatter: '昨收 ' + capPriceC(prevC) }, data: [{ yAxis: prevC / 100 }] } }],
      });
      return;
    }
    var bars5 = capMinuteKlineBars(st, sym, day);
    if (!bars5.length) { el.innerHTML = '<div style="font-size:12px;color:var(--mut);padding:20px 0">今天休市，盘中没有走势。</div>'; return; }
    if (noEcharts) {
      el.innerHTML = '<table class="tbl"><tr><th>时间</th><th>开</th><th>高</th><th>低</th><th>收</th></tr>' +
        bars5.slice(-12).reverse().map(function (b) { return '<tr><td>' + capMinLabel(b.min) + '</td><td>' + capPriceC(b.o) + '</td><td>' + capPriceC(b.h) + '</td><td>' + capPriceC(b.l) + '</td><td>' + capPriceC(b.c) + '</td></tr>'; }).join('') + '</table>';
      return;
    }
    var closes5 = bars5.map(function (b) { return b.c / 100; });
    var series5 = [{ type: 'candlestick', data: bars5.map(function (b) { return [b.o / 100, b.c / 100, b.l / 100, b.h / 100]; }), itemStyle: { color: '#e05252', color0: '#3fa66a', borderColor: '#e05252', borderColor0: '#3fa66a' } }];
    if (withMA) {
      series5.push({ name: 'MA5', type: 'line', data: capMaSeries(closes5, 5), smooth: true, symbol: 'none', lineStyle: { width: 1, color: '#c9a227' } });
      series5.push({ name: 'MA10', type: 'line', data: capMaSeries(closes5, 10), smooth: true, symbol: 'none', lineStyle: { width: 1, color: '#7fb3d5' } });
    }
    var chart5 = echarts.init(el);
    chart5.setOption({
      animation: false, tooltip: { trigger: 'axis' },
      legend: withMA ? { data: ['MA5', 'MA10'], textStyle: { color: '#8fa3bf' }, top: 0 } : undefined,
      grid: [{ left: 48, right: 16, top: withMA ? 32 : 18, bottom: 24 }],
      xAxis: [{ type: 'category', data: bars5.map(function (b) { return capMinLabel(b.min); }), axisLabel: { color: '#8fa3bf' } }],
      yAxis: [{ scale: true, axisLabel: { color: '#8fa3bf' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.08)' } } }],
      series: series5,
    });
    return;
  }
  var bars = capBars(st, sym, 60, capDay());
  if (noEcharts) {
    el.innerHTML = '<table class="tbl"><tr><th>日期</th><th>开</th><th>高</th><th>低</th><th>收</th><th>成交量</th></tr>' +
      bars.slice(-12).reverse().map(function (b) { return '<tr><td>' + capDateTxt(b.d) + '</td><td>' + capPriceC(b.o) + '</td><td>' + capPriceC(b.h) + '</td><td>' + capPriceC(b.l) + '</td><td>' + capPriceC(b.c) + '</td><td>' + (b.v || 0).toLocaleString() + '</td></tr>'; }).join('') + '</table>';
    return;
  }
  var closes = bars.map(function (b) { return b.c / 100; });
  var series = [{ name: '日 K', type: 'candlestick', data: bars.map(function (b) { return [b.o / 100, b.c / 100, b.l / 100, b.h / 100]; }), itemStyle: { color: '#e05252', color0: '#3fa66a', borderColor: '#e05252', borderColor0: '#3fa66a' } }];
  if (withMA) {
    series.push({ name: 'MA5', type: 'line', data: capMaSeries(closes, 5), smooth: true, symbol: 'none', lineStyle: { width: 1, color: '#c9a227' } });
    series.push({ name: 'MA10', type: 'line', data: capMaSeries(closes, 10), smooth: true, symbol: 'none', lineStyle: { width: 1, color: '#7fb3d5' } });
  }
  series.push({ name: '成交量', type: 'bar', xAxisIndex: 1, yAxisIndex: 1, data: bars.map(function (b) { return b.v || 0; }),
    itemStyle: withMA ? { color: function (p) { var b = bars[p.dataIndex]; return b.c >= b.o ? '#e05252' : '#3fa66a'; } } : { color: 'rgba(140,160,190,.55)' } });
  var chart = echarts.init(el);
  chart.setOption({
    animation: false, tooltip: { trigger: 'axis' },
    legend: withMA ? { data: ['MA5', 'MA10'], textStyle: { color: '#8fa3bf' }, top: 0 } : undefined,
    grid: [{ left: 48, right: 16, top: withMA ? 32 : 18, height: '58%' }, { left: 48, right: 16, top: '76%', height: '16%' }],
    xAxis: [{ type: 'category', data: bars.map(function (b) { return typeof fmtDateShort === 'function' ? fmtDateShort(b.d) : String(b.d); }), axisLabel: { color: '#8fa3bf' } }, { type: 'category', gridIndex: 1, data: bars.map(function (b) { return b.d; }), axisLabel: { show: false } }],
    yAxis: [{ scale: true, axisLabel: { color: '#8fa3bf' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.08)' } } }, { scale: true, gridIndex: 1, axisLabel: { show: false }, splitLine: { show: false } }],
    series: series,
  });
}
function capStockTable(st, kindWanted) {
  var rows = CAP_POOL.filter(function (p) { return p.kind === kindWanted; }).map(function (p) {
    var inst = st.inst[p.sym];
    var chg = capChangeOf(st, p.sym);
    var pe = '—';
    var qs = inst.fin.quarters.slice(-4);
    if (qs.length) { var eps = qs.reduce(function (n, f) { return n + f.netC; }, 0) / Math.max(1, inst.sharesOut || 1); if (eps > 0) pe = (inst.lastCloseC / eps).toFixed(1); }
    return '<tr data-capsym="' + p.sym + '" style="cursor:pointer"><td>' + capEsc(p.name) + '</td><td>' + p.sym + '</td><td>' + capPriceC(inst.lastCloseC) + '</td>' +
      '<td style="color:' + (chg >= 0 ? '#e05252' : '#3fa66a') + '">' + capFmtPct(chg) + '</td><td>' + pe + '</td><td>' + capEsc(p.ind) + '</td></tr>';
  }).join('');
  return '<table class="tbl"><tr><th>名称</th><th>代码</th><th>最新价</th><th>涨跌幅</th><th>市盈率</th><th>行业</th></tr>' + rows + '</table>';
}
/* ---- v1.5.2 股票市场：指数条 / 九列表 / 搜索接线（只用于股票页签；基金页签仍走上面旧表） ---- */
function capIndexBarHtml(st) { // 上证 / 深证 / 创业板三只模拟指数：成分加权口径不变（_capIndexBar），只展示点位与涨跌幅
  var cards = ['000001.SH', '399001.SZ', '399006.SZ'].map(function (sym) {
    var q = capNowQuote(st, sym);
    if (!q) return '';
    return '<div class="kpiS glass"><div class="l">' + capEsc(q.inst.name) + '</div><div class="v">' + (q.nowC / 100).toFixed(2) + ' 点</div><div class="d" style="color:' + capChgColor(q.chg) + '">' + capFmtPct(q.chg) + '</div></div>';
  }).join('');
  return '<div style="font-size:11px;color:var(--mut);margin-bottom:6px">模拟行情 · 游戏内模拟指数</div><div class="kpiRow">' + cards + '</div>';
}
function capStocksTableHtml(st) { // 九列：名称/代码/最新价/涨跌幅/涨跌额/成交量/成交额/市盈率/行业；横滑容器防裁切
  var rows = capSortStocks(CAP_POOL.filter(function (p) { return p.kind === 'stock' && capStockMatches(p, capUiSearch); }).map(function (p) { return capNowQuote(st, p.sym); }).filter(function (q) { return !!q; }), capUiSortKey, capUiSortDir);
  var keys = [['name', '名称'], ['sym', '代码'], ['price', '最新价'], ['chg', '涨跌幅'], ['chgAmt', '涨跌额'], ['vol', '成交量'], ['amt', '成交额'], ['pe', '市盈率'], ['ind', '行业']];
  var head = '<tr>' + keys.map(function (k) {
    var sortable = ['price', 'chg', 'chgAmt', 'vol', 'amt', 'pe'].indexOf(k[0]) >= 0;
    var arrow = (capUiSortKey === k[0]) ? (capUiSortDir < 0 ? ' ▼' : ' ▲') : '';
    return '<th' + (sortable ? ' data-capsort="' + k[0] + '" style="cursor:pointer"' : '') + '>' + k[1] + arrow + '</th>';
  }).join('') + '</tr>';
  var body = rows.map(function (q) {
    return '<tr data-capsym="' + q.sym + '" style="cursor:pointer"><td>' + capEsc(q.inst.name) + '</td><td>' + q.sym + '</td><td>' + capPriceC(q.nowC) + '</td>' +
      '<td style="color:' + capChgColor(q.chg) + '">' + capFmtPct(q.chg) + '</td>' +
      '<td style="color:' + capChgColor(q.chg) + '">' + capFmtChgC(q.chgC) + '</td>' +
      '<td>' + capFmtVol(q.vol) + '</td><td>' + capFmtAmtC(q.amtC) + '</td>' +
      '<td>' + (q.pe == null ? '—' : q.pe.toFixed(1)) + '</td><td>' + capEsc(q.inst.ind) + '</td></tr>';
  }).join('');
  if (!rows.length) body = '<tr><td colspan="9">没有找到「' + capEsc(capUiSearch) + '」，换个名称或代码试试。</td></tr>';
  return '<div class="cap-table-wrap" style="overflow-x:auto;-webkit-overflow-scrolling:touch"><table class="tbl cap-stocks" style="min-width:760px">' + head + body + '</table></div>';
}
function capWireStocksTable(body, st, el, B, d) {
  body.querySelectorAll('[data-capsort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var k = th.dataset.capsort;
      if (capUiSortKey === k) capUiSortDir = -capUiSortDir;
      else { capUiSortKey = k; capUiSortDir = -1; }
      capCapitalHome(el, B, d);
    });
  });
  body.querySelectorAll('[data-capsym]').forEach(function (tr) { tr.addEventListener('click', function () { capUiSym = tr.dataset.capsym; capCapitalHome(el, B, d); }); });
}
function capRenderStocksTab(body, st, el, B, d) {
  var open = capIsMarketOpen(capDay(), capMin());
  body.innerHTML = capIndexBarHtml(st) +
    '<div style="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap;align-items:center">' +
    '<style>#capSearch::placeholder{color:var(--mut)}</style><input id="capSearch" type="search" placeholder="搜名称或代码，如 粤陈记 / 603901" value="' + capEsc(capUiSearch) + '" style="flex:1;min-width:180px;min-height:44px;padding:0 12px;background:rgba(255,255,255,.08);color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px;outline:none">' +
    '<span style="font-size:12px;color:var(--mut)">' + (open ? '交易中，最新价为盘中价' : '已收盘，最新价为收盘价') + ' · 模拟行情</span></div>' +
    '<div id="capStockWrap">' + capStocksTableHtml(st) + '</div>' +
    '<div class="miniCard glass" id="capDetail" style="margin-top:10px"></div>';
  var inp = body.querySelector('#capSearch');
  if (inp && inp.addEventListener) inp.addEventListener('input', function () { // 只重绘表，不整页重绘，输入不丢焦点
    capUiSearch = inp.value || '';
    var w = body.querySelector('#capStockWrap');
    if (w) { w.innerHTML = capStocksTableHtml(st); capWireStocksTable(body, st, el, B, d); }
  });
  capWireStocksTable(body, st, el, B, d);
  capRenderStockDetail(body.querySelector('#capDetail'), st);
}
/* 供集成组复用：弹层是否正开着（#sheetWrap.on）。pushEvent / firePlanToast 的暂停判断优先用它。 */
function capSheetOpen() {
  try {
    var w = (typeof document !== 'undefined' && document.querySelector) ? document.querySelector('#sheetWrap') : null;
    return !!(w && w.classList && w.classList.contains('on'));
  } catch (e) { return false; }
}
function capRenderStockDetail(el, st) {
  var inst = st.inst[capUiSym]; if (!inst) { el.innerHTML = ''; return; }
  var pos = capAcct(st, capUiAcct).pos[capUiSym];
  var book = capOrderBook(st, capUiSym);
  var fin = inst.fin.quarters[inst.fin.quarters.length - 1];
  /* K 线周期切换只给股票（基金沿用旧日线图，不动）；按钮 ≥44px */
  var klineCtl = '';
  if (inst.kind === 'stock') {
    klineCtl = '<div style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap;align-items:center">' +
      [['daily', '日 K'], ['min5', '5 分钟'], ['intraday', '分时']].map(function (pr) { return '<button class="actBtn' + (capUiKPeriod === pr[0] ? '' : ' blue') + '" data-capkperiod="' + pr[0] + '" style="min-height:44px">' + pr[1] + '</button>'; }).join('') +
      '<span style="font-size:11px;color:var(--mut)">' + (capUiKPeriod === 'daily' ? '最近 60 根日线 · 含 MA5 / MA10' : '盘中走势由当日行情推演') + '</span></div>';
  }
  el.innerHTML =
    '<h4>' + capEsc(inst.name) + ' ' + capUiSym + ' <span style="font-size:11px;color:var(--mut)">模拟行情</span></h4>' +
    capKpiRow([
      ['最新价', capPriceC(capNowPriceC(st, capUiSym)) + ' 元', '昨收 ' + capPriceC(inst.prevCloseC) + ' 元'],
      ['我的持仓', pos ? (pos.qty + ' 股') : '没有持仓', pos ? ('可卖 ' + pos.availQty + ' 股 · 成本 ' + capPriceC(Math.round(pos.costC / Math.max(1, pos.qty))) + ' 元') : ''],
      ['市值', capMoneyC(inst.lastCloseC * (inst.sharesOut || 0)), '总股本 ' + ((inst.sharesOut || 0) / 100000000).toFixed(2) + ' 亿股'],
      ['最近一季净利润', fin ? capMoneyC(fin.netC) : '—', fin ? (fin.label + ' · 模拟公司财报') : ''],
    ]) +
    '<div id="capKline" style="height:300px;margin:8px 0"></div>' + klineCtl +
    '<div style="font-size:11px;color:var(--mut)">盘中走势由当日行情推演 · 五档盘口：买 ' + book.bids.map(function (b) { return capPriceC(b.priceC) + '×' + b.qty; }).join(' / ') + '；卖 ' + book.asks.map(function (b) { return capPriceC(b.priceC) + '×' + b.qty; }).join(' / ') + '</div>' +
    '<div style="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap;align-items:center">' +
    '<span style="font-size:12px">当前账户：<b>' + (capUiAcct === 'corp' ? '集团账户' : '创始人个人账户') + '</b></span>' +
    '<input id="capQty" type="number" value="100" step="100" min="100" style="width:90px">' +
    '<input id="capLimitPx" type="number" step="0.01" placeholder="限价(元)" style="width:90px">' +
    '<button class="actBtn" data-capbuy="1">买入</button><button class="actBtn blue" data-capsell="1">卖出</button>' +
    '<button class="actBtn blue" data-capwatch="1">' + (st.watch.indexOf(capUiSym) >= 0 ? '已在自选' : '加自选') + '</button></div>' +
    (fin ? '<h4 style="margin-top:12px">' + fin.label + ' 财报（模拟公司财报）</h4><table class="tbl"><tr><th>营收</th><th>净利润</th><th>经营现金流</th><th>总资产</th><th>总负债</th><th>净资产</th></tr><tr><td>' + capMoneyC(fin.revC) + '</td><td>' + capMoneyC(fin.netC) + '</td><td>' + capMoneyC(fin.opCashC) + '</td><td>' + capMoneyC(fin.assetsC) + '</td><td>' + capMoneyC(fin.liabC) + '</td><td>' + capMoneyC(fin.equityC) + '</td></tr></table>' : '');
  /* 个股详情在 #capBody 里的 #capDetail 中：重绘要回到最外层容器（#capBody 的父级），
   * 不是只重绘 #capBody，否则页头会嵌套进 #capBody 里。 */
  function capHomeRoot() { try { var b = el && el.parentNode; var r = b && b.parentNode; return (r && r.querySelector) ? r : (b || el); } catch (e) { return el; } }
  capDrawKlinePeriod(el.querySelector('#capKline'), capUiSym, inst.kind === 'stock' ? capUiKPeriod : 'daily', inst.kind === 'stock');
  el.querySelectorAll('[data-capkperiod]').forEach(function (b) { b.addEventListener('click', function () { capUiKPeriod = b.dataset.capkperiod; capCapitalHome(capHomeRoot()); }); });
  var buyB = el.querySelector('[data-capbuy]'), sellB = el.querySelector('[data-capsell]'), watchB = el.querySelector('[data-capwatch]');
  function doOrder(side) {
    var qty = parseInt((el.querySelector('#capQty') || {}).value || '0', 10);
    var lp = parseFloat((el.querySelector('#capLimitPx') || {}).value || '0');
    var r = capPlaceOrder(capUiAcct, capUiSym, side, qty, lp > 0 ? { type: 'limit', priceC: Math.round(lp * 100) } : { type: 'market' });
    if (typeof toastMsg === 'function') toastMsg(r.ok ? '委托已提交' : ('下单没成：' + r.reason));
    if (r.ok) capProcessOrders();
    capCapitalHome(capHomeRoot());
  }
  if (buyB) buyB.addEventListener('click', function () { doOrder('buy'); });
  if (sellB) sellB.addEventListener('click', function () { doOrder('sell'); });
  if (watchB) watchB.addEventListener('click', function () { if (GAME.mut && GAME.mut.capital) GAME.mut.capital.addWatch(capUiSym); capCapitalHome(capHomeRoot()); });
}
function capRenderPositions(el, st) {
  var a = capAcct(st, capUiAcct);
  var syms = Object.keys(a.pos);
  var html = '<h4>' + (capUiAcct === 'corp' ? '集团账户' : '创始人个人账户') + '持仓</h4>';
  if (!syms.length) html += '<div style="font-size:12px;color:var(--mut)">还没有持仓。先在股票市场挑一只看看。</div>';
  else html += '<table class="tbl"><tr><th>名称</th><th>股数</th><th>可卖</th><th>成本价</th><th>现价</th><th>浮动盈亏</th><th>已实现盈亏</th></tr>' + syms.map(function (sym) {
    var p = a.pos[sym], px = capNowPriceC(st, sym);
    var floatC = p.qty * px - p.costC;
    return '<tr><td>' + capEsc(st.inst[sym] ? st.inst[sym].name : sym) + '</td><td>' + p.qty + '</td><td>' + p.availQty + '</td><td>' + capPriceC(Math.round(p.costC / Math.max(1, p.qty))) + '</td><td>' + capPriceC(px) + '</td><td style="color:' + (floatC >= 0 ? '#e05252' : '#3fa66a') + '">' + capMoneyC(floatC) + '</td><td>' + capMoneyC(p.realizedC || 0) + '</td></tr>';
  }).join('') + '</table>';
  var recent = st.ledger.slice(-10).reverse();
  html += '<h4 style="margin-top:12px">最近流水</h4>' + (recent.length ? '<table class="tbl"><tr><th>日期</th><th>事项</th><th>金额</th><th>说明</th></tr>' + recent.map(function (e) { return '<tr><td>' + capDateTxt(e.day) + '</td><td>' + capEsc(e.kind) + '</td><td>' + capMoneyC(e.deltaC) + '</td><td>' + capEsc(e.note) + '</td></tr>'; }).join('') + '</table>' : '<div style="font-size:12px;color:var(--mut)">还没有流水。</div>');
  el.innerHTML = html;
}
/* 银行与资产管理（稿 §12.1）：只读引用 bank 域与既有读口，一行不改 bank 状态；
 * 现金管理建议只给对照表，建议不执行，办理回银行模块。 */
function capRenderBankAssets(el, st) {
  var bankHtml = '<div style="font-size:12px;color:var(--mut)">银行账户、存款与贷款请在财务管理中心的银行与融资里办理，这里只看汇总。</div>';
  try {
    if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.bankTotalDeposits === 'function') {
      bankHtml = capKpiRow([
        ['公司现金', capMoneyC(capCompanyCashYuan() * 100), '行无疆餐饮管理有限公司'],
        ['银行存款', capMoneyC((GAME.sel.bankTotalDeposits() || 0) * 100), '财务管理中心 · 银行与融资'],
        ['银行贷款余额', capMoneyC((typeof GAME.sel.bankLoanBalance === 'function' ? (GAME.sel.bankLoanBalance() || 0) : 0) * 100), '不含公司原有贷款'],
        ['集团证券账户', capMoneyC(capSecCashC(st.accounts.corp.sec) + capPosValueC(st, 'corp')), '现金与持仓市值'],
      ]);
    }
  } catch (e) {}
  var idle = Math.max(0, capCompanyCashYuan());
  el.innerHTML = '<h4>银行与资产管理</h4>' + bankHtml +
    '<h4 style="margin-top:12px">闲置现金可以放哪儿</h4>' +
    '<table class="tbl"><tr><th>去处</th><th>眼下情形</th><th>风险</th></tr>' +
    '<tr><td>银行活期</td><td>公司现金 ' + capMoneyC(idle * 100) + ' 随时可用</td><td>低</td></tr>' +
    '<tr><td>银行定期 / 通知存款</td><td>到财务管理中心 · 银行与融资查看今日牌价</td><td>低</td></tr>' +
    '<tr><td>红利ETF（510880.SH）</td><td>最新价 ' + capPriceC(capNowPriceC(st, '510880.SH')) + ' 元 · 模拟行情</td><td>中</td></tr>' +
    '<tr><td>沪深300ETF（510300.SH）</td><td>最新价 ' + capPriceC(capNowPriceC(st, '510300.SH')) + ' 元 · 模拟行情</td><td>中</td></tr></table>' +
    '<div style="font-size:12px;color:var(--mut);margin-top:8px">集团证券账户的钱始终是公司的钱，盈亏记在公司账上，不进创始人个人账户。</div>';
}
/* ---- v2.31 上市筹备（ 一级市场页签内）：阶段进度与每步操作 ---- */
var capUiIpoBoard = 'SH';
function capRenderIpo(body, st, el, B, d) {
  var ov = capIpoOverview(), p = ov.ipo;
  var stages = ['辅导', '材料', '已申报', '问询', '定价'];
  var stageIdx = p ? stages.indexOf(p.stage) : -1;
  var h = '<h4>一级市场</h4>';
  h += '<div style="font-size:12px;color:var(--mut);font-weight:700">行无疆餐饮管理有限公司尚未上市，公司股份不在市场上交易。' +
    (p && p.stage === '定价完成' ? '发行价已经定好，募资尚未到账，不计入公司现金。' : '想上市，先把筹备一步步走完。') + '</div>';
  h += '<div class="miniCard glass" style="margin-top:10px"><h4>上市筹备</h4>';
  if (p) {
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">' + stages.map(function (s2, i) {
      var done = p.stage === '定价完成' || i < stageIdx, cur = i === stageIdx;
      return '<span style="padding:4px 10px;border-radius:99px;font-size:12px;font-weight:800;' +
        (cur ? 'background:#c9a227;color:#1a1405' : done ? 'background:rgba(123,201,143,.25);color:#7BC98F' : 'background:rgba(255,255,255,.08);color:var(--mut)') + '">' + s2 + '</span>';
    }).join('<span style="color:var(--mut)">→</span>') + '</div>';
    h += '<div style="font-size:12.5px;line-height:1.8">' +
      CAP_IPO_PARAMS.boards[p.board].name + ' · 辅导机构 ' + capEsc(p.sponsorName || '—') +
      ' · 已花 ' + capMoneyC(p.spentC) + ' · 公司现金 ' + capMoneyC(ov.cashYuan * 100) +
      (p.paused ? ' · <b style="color:#F5C86B">已暂停</b>' : '') + '</div>';
    if (['已终止', '已撤回', '已否决'].indexOf(p.stage) >= 0)
      h += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800">上一轮筹备' + p.stage + '（' + capEsc(p.endReason || '') + '），花掉的 ' + capMoneyC(p.spentC) + ' 不退回。到 ' + capDateTxt(p.cooldownUntil) + ' 才能重新启动。</div>';
    if (p.stage === '定价完成' && p.pricing)
      h += '<div style="font-size:12.5px;line-height:1.8">发行价每股 <b>' + capPriceC(p.pricing.priceC) + ' 元</b>，拟发行 ' +
        (p.pricing.newShares / 10000).toFixed(0) + ' 万股，预估募资 ' + capMoneyC(p.pricing.raiseEstC) +
        '，扣承销保荐费后约 ' + capMoneyC(p.pricing.netRaiseEstC) + '。钱还没到账，公司现金不含这笔。</div>';
  }
  var btn = function (act, arg, label, dis) {
    return '<button class="actBtn blue" data-ipoact="' + act + '" data-ipoarg="' + (arg || '') + '" style="min-height:44px"' + (dis ? ' disabled' : '') + '>' + label + '</button>';
  };
  if (!ov.active && !(p && p.stage === '定价完成')) {
    var elg = capUiIpoBoard === 'HK' ? ov.eligibilityHK : ov.eligibilitySH;
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">' +
      '<button class="actBtn' + (capUiIpoBoard === 'SH' ? '' : ' blue') + '" data-ipoboard="SH" style="min-height:44px">A股主板</button>' +
      '<button class="actBtn' + (capUiIpoBoard === 'HK' ? '' : ' blue') + '" data-ipoboard="HK" style="min-height:44px">港股主板</button></div>';
    h += '<table class="tbl"><tr><th>门槛</th><th>要求</th><th>公司现状</th><th></th></tr>' + elg.checks.map(function (c) {
      return '<tr><td>' + c.label + '</td><td>' + c.need + '</td><td>' + c.actual + '</td><td>' +
        (c.ok ? '<span style="color:#7BC98F;font-weight:800">够了</span>' : '<span style="color:#FF9D9D;font-weight:800">' + c.gap + '</span>') + '</td></tr>';
    }).join('') + '</table>';
    h += '<h4 style="margin-top:12px">选辅导机构</h4>' + ov.sponsors.map(function (sp) {
      var days = Math.round(sp.coachDays * CAP_IPO_PARAMS.boards[capUiIpoBoard].coachMult);
      return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.07)">' +
        '<span style="flex:1;min-width:220px;font-size:12.5px"><b>' + sp.name + '</b> · 辅导费 ' + capMoneyC(sp.feeYuan * 100) +
        '（签约先付四成）· 辅导期 ' + days + ' 天<br><small style="color:var(--mut)">' + sp.note + '</small></span>' +
        btn('start', sp.id, '请' + sp.name + '辅导', !elg.ok) + '</div>';
    }).join('');
    if (!elg.ok) h += '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:6px">门槛还没够，先把上面差的补上，辅导机构请了也过不了。</div>';
  } else if (ov.active) {
    if (p.stage === '辅导') {
      h += '<div style="font-size:12.5px">辅导期到 ' + capDateTxt(p.coachEndDay) + '（还差 ' + Math.max(0, p.coachEndDay - capDay()) + ' 天）。规范整改逐项处理：</div>';
      h += p.rectify.map(function (r) {
        var def = null; ov.rectifyDefs.forEach(function (x) { if (x.id === r.id) def = x; });
        return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.07)">' +
          '<span style="flex:1;min-width:220px;font-size:12.5px"><b>' + def.name + '</b> · ' + capMoneyC(def.costYuan * 100) + ' · ' + def.days + ' 天<br><small style="color:var(--mut)">' + def.note + '</small></span>' +
          (r.state === '待处理' ? btn('fix', r.id, '处理' + def.name) : '<span style="font-size:12px;font-weight:800;color:' + (r.state === '已完成' ? '#7BC98F' : '#F5C86B') + '">' + r.state + (r.state === '处理中' ? '，' + capDateTxt(r.readyDay) + ' 完成' : '') + '</span>') + '</div>';
      }).join('');
      h += '<div style="margin-top:10px">' + btn('coach', '', '辅导验收（付尾款 ' + capMoneyC((p.coachFeeYuan - p.coachPaidYuan) * 100) + '）') + '</div>';
    } else if (p.stage === '材料') {
      h += '<div style="font-size:12.5px">申报材料齐备度 <b>' + ov.docsReadyPct + '%</b>，逐项编制：</div>';
      h += p.docs.map(function (r) {
        var def = null; ov.docDefs.forEach(function (x) { if (x.id === r.id) def = x; });
        return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.07)">' +
          '<span style="flex:1;min-width:220px;font-size:12.5px"><b>' + def.name + '</b> · ' + capMoneyC(def.costYuan * 100) + ' · ' + def.days + ' 天</span>' +
          (r.state === '待准备' ? btn('doc', r.id, '编制' + def.name) : '<span style="font-size:12px;font-weight:800;color:' + (r.state === '已齐备' ? '#7BC98F' : '#F5C86B') + '">' + r.state + (r.state === '准备中' ? '，' + capDateTxt(r.readyDay) + ' 齐备' : '') + '</span>') + '</div>';
      }).join('');
      h += '<div style="margin-top:10px">' + btn('submit', '', '递交申报（费用 ' + capMoneyC(CAP_IPO_PARAMS.boards[p.board].submitFeeYuan * 100) + '）', ov.docsReadyPct < 100) + '</div>';
    } else if (p.stage === '已申报') {
      h += '<div style="font-size:12.5px">申报材料已递交，预计 ' + capDateTxt(p.acceptDay) + ' 受理，受理后会收到问询。</div>';
    } else if (p.stage === '问询') {
      var topic = CAP_IPO_PARAMS.inquiryTopics[(p.inquiryRound - 1) % CAP_IPO_PARAMS.inquiryTopics.length];
      h += '<div style="font-size:12.5px;line-height:1.8">第 ' + p.inquiryRound + ' 轮问询：<b>' + topic + '</b><br>眼下过会把握约 ' + ov.passPct + '%。回复口径会影响把握，也会影响后面能定的发行价。</div>';
      if (p.replyReadyDay) h += '<div style="font-size:12.5px;color:#F5C86B;font-weight:800">回复已递上去，预计 ' + capDateTxt(p.replyReadyDay) + ' 有意见。</div>';
      else h += ov.stances.map(function (s2) {
        return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.07)">' +
          '<span style="flex:1;min-width:220px;font-size:12.5px"><b>' + s2.name + '</b> · ' + capMoneyC(s2.costYuan * 100) + ' · ' + s2.days + ' 天<br><small style="color:var(--mut)">' + s2.note + '</small></span>' +
          btn('reply', s2.id, '按「' + s2.name + '」回复') + '</div>';
      }).join('');
    } else if (p.stage === '定价') {
      var pr = capIpoPricing();
      if (!pr.ok) h += '<div style="font-size:12.5px;color:#F5C86B;font-weight:800">' + pr.reason + '</div>';
      else {
        h += '<div style="font-size:12.5px;line-height:1.8">审核已通过。发行价可以在 <b>' + capPriceC(pr.lowC) + '–' + capPriceC(pr.highC) + ' 元</b>之间定' +
          '（' + pr.source + '；大盘' + pr.regime + '）。拟发行 ' + (pr.newShares / 10000).toFixed(0) + ' 万股，' +
          '按区间预估募资 ' + capMoneyC(pr.raiseAtLowC) + '–' + capMoneyC(pr.raiseAtHighC) + '，定得越高募得越多。募资到账前不计入公司现金。</div>' +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">' +
          '<input id="capIpoPrice" type="number" step="0.01" min="' + capPriceC(pr.lowC) + '" max="' + capPriceC(pr.highC) + '" value="' + capPriceC(Math.round((pr.lowC + pr.highC) / 2)) + '" style="width:130px;min-height:44px;padding:0 10px;background:rgba(255,255,255,.08);color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px"> 元/股 ' +
          btn('price', '', '就按这个价发行') + '</div>';
      }
    }
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
      (p.paused ? btn('resume', '', '恢复筹备') : btn('pause', '', '暂停筹备')) +
      btn('terminate', '', ['已申报', '问询', '定价'].indexOf(p.stage) >= 0 ? '撤回申报' : '终止筹备') +
      '<span style="font-size:12px;color:var(--mut);align-self:center">停下来已花的钱不退回，之后一段时间不能重新启动。</span></div>';
  }
  if (p && p.log.length) h += '<h4 style="margin-top:12px">筹备记事</h4>' + p.log.slice(-8).reverse().map(function (l) {
    return '<div style="font-size:12px;padding:3px 0">' + capDateTxt(l.day) + ' · ' + capEsc(l.text) + '</div>';
  }).join('');
  h += '<div id="capIpoMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  if (typeof capListingPrepHtml === 'function') h += capListingPrepHtml(st); // v2.43 上市后的准备（投资者关系/股权激励/并购基金）
  body.innerHTML = h;
  body.querySelectorAll('[data-ipoboard]').forEach(function (b) {
    b.addEventListener('click', function () { capUiIpoBoard = b.dataset.ipoboard; capCapitalHome(el, B, d); });
  });
  body.querySelectorAll('[data-ipoact]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.dataset.ipoact, arg = b.dataset.ipoarg, r = null;
      if (act === 'start') r = capIpoStart(capUiIpoBoard, arg);
      else if (act === 'fix') r = capIpoFixRectify(arg);
      else if (act === 'coach') r = capIpoCompleteCoach();
      else if (act === 'doc') r = capIpoPrepareDoc(arg);
      else if (act === 'submit') r = capIpoSubmit();
      else if (act === 'reply') r = capIpoReply(arg);
      else if (act === 'price') { var inp = body.querySelector('#capIpoPrice'); r = capIpoSetPrice(Math.round(parseFloat((inp && inp.value) || '0') * 100)); }
      else if (act === 'pause') r = capIpoPause();
      else if (act === 'resume') r = capIpoResume();
      else if (act === 'terminate') r = capIpoTerminate();
      if (r && !r.ok) {
        var msg = body.querySelector('#capIpoMsg');
        if (msg) { msg.textContent = r.reason || '这一步没走成'; msg.style.color = '#FF9D9D'; }
        if (typeof toastMsg === 'function') toastMsg(r.reason || '这一步没走成');
        return;
      }
      capCapitalHome(el, B, d);
    });
  });
  if (typeof capWireListingPrep === 'function') capWireListingPrep(body, el, B, d); // v2.43
}
function capCapitalHome(el, B, d) {
  if (!el) return;
  var st = capState();
  /* 资本面板打开时，正在显示的事件推送先收起来（#toast 在 twin.html 里，z-index 高于弹层；
   * 推送本身的暂停逻辑见 team-prep/v152/splice-notes.md，由集成组在 pushEvent / firePlanToast 里加）。 */
  try { var _tst = (typeof document !== 'undefined' && document.querySelector) ? document.querySelector('#toast') : null; if (_tst && _tst.classList) _tst.classList.remove('on'); } catch (e) {}
  var hs = st.inst['000300.SH'];
  var open = capIsMarketOpen(capDay(), capMin());
  var head =
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
    '<button class="actBtn' + (capUiAcct === 'corp' ? '' : ' blue') + '" data-capacct="corp">集团账户</button>' +
    '<button class="actBtn' + (capUiAcct === 'founder' ? '' : ' blue') + '" data-capacct="founder">创始人个人</button>' +
    '<span style="font-size:12px;color:var(--mut)">' + (open ? '沪深两市交易中' : '沪深两市已收盘') + ' · 沪深300 ' + (hs ? (hs.lastCloseC / 100).toFixed(2) : '—') + ' 点 · 大盘' + st.regime.state + ' · 餐饮板块' + st.industryCycle + '</span></div>' +
    '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' +
    CAP_TABS.map(function (t) { return '<button class="actBtn' + (capUiTab === t[0] ? '' : ' blue') + '" data-captab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div id="capBody"></div>';
  el.innerHTML = head;
  el.querySelectorAll('[data-capacct]').forEach(function (b) { b.addEventListener('click', function () { capUiAcct = b.dataset.capacct; capCapitalHome(el, B, d); }); });
  el.querySelectorAll('[data-captab]').forEach(function (b) { b.addEventListener('click', function () { capUiTab = b.dataset.captab; capCapitalHome(el, B, d); }); });
  var body = el.querySelector('#capBody');
  var sum = capAccountSummary(capUiAcct);
  if (capUiTab === 'overview') {
    var _bsCard = '';
    if (capUiAcct === 'founder') {
      _bsCard = '<div class="miniCard glass" style="margin-top:10px"><h4>银行与证券账户之间转钱</h4>' +
        '<div style="font-size:12px;color:var(--mut);font-weight:700">个人银行账户 ' + capMoneyC(sum.bankC || 0) + ' · 证券账户可用 ' + capMoneyC(sum.availC) + '。转出只认已经交收的钱，当天卖出股票的钱要下一个交易日才能转出。</div>' +
        '<div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap"><input id="capBankSecAmt" type="number" min="0" step="0.01" placeholder="金额（¥）" style="width:140px"><button class="actBtn" id="capBankSecIn">转入证券账户</button><button class="actBtn blue" id="capBankSecOut">转回银行账户</button><span id="capBankSecMsg" style="font-size:12px;font-weight:800"></span></div></div>';
    }
    body.innerHTML = capKpiRow([
      [capUiAcct === 'corp' ? '集团证券账户资产' : '个人证券账户资产', capMoneyC(sum.netAssetC - (capUiAcct === 'founder' ? sum.bankC || 0 : 0)), '可用 ' + capMoneyC(sum.availC) + ' · 冻结 ' + capMoneyC(sum.frozenC) + ' · 待交收 ' + capMoneyC(sum.unsettledC)],
      ['持仓市值', capMoneyC(sum.posValueC), '浮动盈亏 ' + capMoneyC(sum.floatPnlC)],
      capUiAcct === 'founder' ? ['个人银行账户', capMoneyC(sum.bankC || 0), '个人净资产 ' + capMoneyC(sum.netWorth ? sum.netWorth.netC : 0)] : ['公司现金', capMoneyC(capCompanyCashYuan() * 100), '与证券账户之间只能走调拨'],
      ['大盘', st.regime.state, '沪深300 ' + capFmtPct(capChangeOf(st, '000300.SH')) + ' · 模拟行情'],
    ]) + _bsCard + '<div class="miniCard glass" id="capPos" style="margin-top:10px"></div>' +
      '<h4 style="margin-top:12px">市场消息</h4>' + (st.marketNews.length ? st.marketNews.slice(0, 8).map(function (n) { return '<div style="font-size:12px;padding:3px 0">' + capDateTxt(n.day) + ' · ' + capEsc(n.text) + '</div>'; }).join('') : '<div style="font-size:12px;color:var(--mut)">今天还没有新消息。</div>') +
      (st.watch.length ? '<h4 style="margin-top:12px">自选股</h4>' + st.watch.map(function (sym) { return '<div style="font-size:12px">' + capEsc(st.inst[sym] ? st.inst[sym].name : sym) + ' ' + capPriceC(capNowPriceC(st, sym)) + ' 元 ' + capFmtPct(capChangeOf(st, sym)) + '</div>'; }).join('') : '');
    capRenderPositions(body.querySelector('#capPos'), st);
    /* v3.27 宏观形势与七行业指数摆在资本总览眼前：宏观卡看城里
     * 大气候对来客、利息、租金、食材的影响，行业卡看七个行业
     * 景不景气与同业公司底子。两张卡都只看不落账。 */
    try {
      if (typeof sectorCardHTML === 'function' && body.insertAdjacentHTML) {
        body.insertAdjacentHTML('afterbegin', sectorCardHTML());
      }
    } catch (e) {}
    try {
      if (typeof macroOpsMount === 'function') macroOpsMount(body);
      if (typeof bankBsMount === 'function') bankBsMount(body);
      if (typeof sectorInvMount === 'function') sectorInvMount(body);
      if (typeof orderBookMount === 'function') orderBookMount(body);
      if (typeof fundMount === 'function') fundMount(body);
      if (typeof takeoverMount === 'function') takeoverMount(body);
      if (typeof marginMount === 'function') marginMount(body);
      if (typeof founderViewMount === 'function') founderViewMount(body);
      if (typeof maIntegMount === 'function') maIntegMount(body);
      if (typeof finLedger342Mount === 'function') finLedger342Mount(body);
    } catch (e) {}
    if (capUiAcct === 'founder') {
      /* 银证转账入口（稿 §3.2 末）：只调 GAME.mut.capital.bankSecTransfer（唯一写入口），
       * 金额按元输、分算；成功重绘刷新余额并留确认，失败原样显示函数返回的 reason。 */
      var _bsDo = function (dir) {
        var _amtEl = body.querySelector('#capBankSecAmt'), _msgEl = body.querySelector('#capBankSecMsg');
        var _yuan = parseFloat((_amtEl && _amtEl.value) || '0');
        var _c = Math.round(_yuan * 100);
        var _r = (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.capital && typeof GAME.mut.capital.bankSecTransfer === 'function') ? GAME.mut.capital.bankSecTransfer(dir, _c) : capBankSecTransfer(dir, _c);
        if (!_r.ok) { if (_msgEl) { _msgEl.textContent = '转不出去：' + (_r.reason || ''); _msgEl.style.color = '#FF9D9D'; } return; }
        var _okMsg = dir === 'in' ? '✔ 已转入证券账户 ' + capMoneyC(_c) : '✔ 已转回银行账户 ' + capMoneyC(_c);
        capCapitalHome(el, B, d);
        var _m2 = el.querySelector('#capBankSecMsg'); if (_m2) { _m2.textContent = _okMsg; _m2.style.color = '#7BC98F'; }
      };
      var _bsIn = body.querySelector('#capBankSecIn'), _bsOut = body.querySelector('#capBankSecOut');
      if (_bsIn) _bsIn.addEventListener('click', function () { _bsDo('in'); });
      if (_bsOut) _bsOut.addEventListener('click', function () { _bsDo('out'); });
    }
  } else if (capUiTab === 'stocks') {
    capRenderStocksTab(body, st, el, B, d);
  } else if (capUiTab === 'funds') {
    body.innerHTML = '<div style="font-size:11px;color:var(--mut);margin-bottom:6px">模拟行情 · 场内基金按股票时段交易</div>' + capStockTable(st, 'etf') + '<div class="miniCard glass" id="capDetail" style="margin-top:10px"></div>';
    body.querySelectorAll('[data-capsym]').forEach(function (tr) { tr.addEventListener('click', function () { capUiSym = tr.dataset.capsym; capCapitalHome(el, B, d); }); });
    capRenderStockDetail(body.querySelector('#capDetail'), st);
  } else if (capUiTab === 'futures') {
    body.innerHTML = '<h4>期货市场</h4><div style="font-size:12px;color:var(--mut)">交易所尚未向公司与创始人个人开放股指及商品期货合约，暂无可交易合约。食材价格起伏，仍由采购合同与银行的产品来安排。</div>';
  } else if (capUiTab === 'derivatives') {
    body.innerHTML = '<h4>衍生品市场</h4><div style="font-size:12px;color:var(--mut)">沪深300ETF 期权尚未对公司与个人开放交易权限，暂无可交易合约。</div>';
  } else if (capUiTab === 'primary') {
    capRenderIpo(body, st, el, B, d); // v2.31：上市筹备区块
  } else if (capUiTab === 'listed') {
    /* v3.27 上市后先摆专业行情终端（周期切换、悬停读数，数值读
     * 真实行情账），终端上方摆七行业指数条，下方保留估值、股东、
     * 送转、回购、定增、可转债等旧区块；未上市走旧筹备屏，
     * 上市按钮照旧，不画假行情。终端只看不写，不反向改经营账。 */
    var _lstSt327 = null;
    try { if (typeof capListedStatus === 'function') _lstSt327 = capListedStatus(); } catch (e) {}
    if (_lstSt327 && _lstSt327.listed &&
        typeof capRenderKlineTerminal === 'function' &&
        typeof KLINE_TERMINAL_READY !== 'undefined' && KLINE_TERMINAL_READY) {
      body.innerHTML = '<div id="capSectorBar327"></div>' +
        '<div id="capKlineBox327"></div><div id="capListedOld327"></div>';
      try {
        var _secBar = body.querySelector('#capSectorBar327');
        if (_secBar && typeof sectorIndexBarHTML === 'function') {
          _secBar.innerHTML = sectorIndexBarHTML();
        }
      } catch (e) {}
      capRenderKlineTerminal(body.querySelector('#capKlineBox327'));
      var _oldBox = body.querySelector('#capListedOld327');
      if (_oldBox && typeof capRenderListedMarket === 'function') {
        capRenderListedMarket(_oldBox, st, el, B, d, { withTerminal: true });
      }
    } else if (typeof capRenderListedMarket === 'function') capRenderListedMarket(body, st, el, B, d, { withTerminal: false });
    else body.innerHTML = '<div style="font-size:12px;color:var(--mut)">上市公司行情正在准备。</div>';
  } else if (capUiTab === 'founderbank') {
    if (typeof capRenderFounderBank === 'function') capRenderFounderBank(body, st, el, B, d);
    else body.innerHTML = '<div style="font-size:12px;color:var(--mut)">私人银行正在准备。</div>';
  } else if (capUiTab === 'bankassets') {
    capRenderBankAssets(body, st);
  }
}
/* ================= 上市后市值管理预备（v2.43） =================
 * 公司尚未上市，本批只为上市后做准备，不编假上市、不产生募资到账：
 * ① 投资者关系：路演/调研接待/业绩说明会预演，花公司真钱、耗真实天数，
 *    攒机构关注度；关注度抬 IPO 定价区间（capIpoPricing，封顶 +5%），
 *    并压低后续合设并购基金时外部资本收的管理费（签约时锁定）。
 * ② 股权激励：期权池按占股比例设立，全体原股东等比稀释（创始人/家族/
 *    平台/投资人同口径，总和恒 100，不双计）；授予花名册真实核心员工，
 *    行权价、归属期、离职回收（未归属收回、已归属留 90 天行权窗）齐全；
 *    行权款真进公司现金，行权份额从期权池转到员工持股，不再二次稀释。
 * ③ 并购基金：与外部资本合设，我们出资真扣公司现金进基金账户（外部
 *    出资是基金的钱，绝不进公司现金）；管理费按季从基金现金扣；标的先
 *    筛选摸底再投，投出的是基金的钱（不重复扣公司现金）；持有期收益/
 *    亏损按季结算进基金净值，退出与分配走瀑布分成（先回本、门槛收益内
 *    按出资比例、超额部分外部管理人抽成），我们那份才回公司现金，
 *    亏了也按出资比例真承担。
 * 状态挂 GAME.state.capital.listingPrep（随存档持久化），旧档缺字段由
 * capListingPrepNormalize 补齐；开局全零，没动手时与 v2.42 数字一致。 */
var CAP_PREP_PARAMS = {
  ir: {
    activities: [
      { id: 'roadshow', name: '机构路演', costYuan: 120000, days: 14, gain: 18, note: '带管理层跑一圈机构，讲清门店模型与扩张节奏' },
      { id: 'research', name: '调研接待', costYuan: 40000, days: 7, gain: 10, note: '请机构到店里看后厨与客流，账目当面答疑' },
      { id: 'rehearsal', name: '业绩说明会预演', costYuan: 60000, days: 10, gain: 12, note: '按上市后说明会的规格彩排，问题先过一遍' },
    ],
    attentionCap: 100, decayPer30d: 3, pricingAdjCapPct: 5, // 定价区间抬升封顶（关注度×0.05%）
    feeDiscountCapPct: 0.5,                                  // 基金管理费最多压低 0.5 个百分点（关注度×0.005）
  },
  esop: {
    setupCostYuan: 80000, expandCostYuan: 40000, poolCapPct: 20,
    grantMaxPct: 3, grantMinPct: 0.05, leaveWindowDays: 90,
    defaultVestMonths: 48, defaultCliffMonths: 12,
  },
  mafund: {
    partners: [
      { id: 'jianghai', name: '江海资本', feePct: 2.0, carryPct: 20, hurdlePct: 8, needAttention: 0, note: '出资爽快，管理费按行规收' },
      { id: 'mingzhou', name: '明州产业基金', feePct: 1.8, carryPct: 20, hurdlePct: 7, needAttention: 20, note: '条件最好，但先得让机构圈子认识行无疆（关注度 20）' },
      { id: 'lingnan', name: '岭南创投', feePct: 2.2, carryPct: 15, hurdlePct: 8, needAttention: 0, note: '管理费贵些，超额收益抽成低' },
    ],
    sizeMinYuan: 5000000, sizeMaxYuan: 200000000, ourPctMin: 10, ourPctMax: 49,
    setupCostPct: 0.2, setupCostMinYuan: 50000, screenCostYuan: 60000, screenDays: 7,
    investMinYuan: 500000, minHoldDays: 90, quarterDays: 90,
    candidates: [
      { id: 'xiangzikou', name: '巷子口面馆', kind: '面馆', city: '广州', stores: 14, askYuan: 6000000, yieldPct: 14, risk: '中', note: '社区店复购稳，老板想套现退休' },
      { id: 'qinghe', name: '青禾轻食', kind: '轻食', city: '深圳', stores: 9, askYuan: 4500000, yieldPct: 9, risk: '低', note: '写字楼午餐盘子稳，增速慢' },
      { id: 'shancheng', name: '山城老火锅', kind: '火锅', city: '成都', stores: 6, askYuan: 8000000, yieldPct: -6, risk: '高', note: '网红店热度退了，租金还锁在高位' },
      { id: 'aofeng', name: '澳丰茶餐厅', kind: '茶餐厅', city: '广州', stores: 11, askYuan: 5200000, yieldPct: 18, risk: '中', note: '老字号口碑好，供应链能跟行无疆共用' },
    ],
  },
};
function _capPrepNum(v, dflt) { return (typeof v === 'number' && isFinite(v)) ? v : dflt; }
function capListingPrepNormalize(st) {
  if (!st || typeof CAP_PREP_PARAMS === 'undefined') return null;
  var p = st.listingPrep;
  if (!p || typeof p !== 'object') p = st.listingPrep = {};
  if (!p.ir || typeof p.ir !== 'object') p.ir = {};
  p.ir.attention = _capClamp(_capPrepNum(p.ir.attention, 0), 0, CAP_PREP_PARAMS.ir.attentionCap);
  if (!Array.isArray(p.ir.activities)) p.ir.activities = [];
  p.ir.spentC = _capPrepNum(p.ir.spentC, 0);
  if (typeof p.ir.lastDecayDay !== 'number') p.ir.lastDecayDay = capDay();
  if (typeof p.ir.seq !== 'number') p.ir.seq = p.ir.activities.length;
  if (!p.esop || typeof p.esop !== 'object') p.esop = {};
  if (!Array.isArray(p.esop.grants)) p.esop.grants = [];
  p.esop.spentC = _capPrepNum(p.esop.spentC, 0);
  if (p.esop.poolSetupDay === undefined) p.esop.poolSetupDay = null;
  if (typeof p.esop.seq !== 'number') p.esop.seq = p.esop.grants.length;
  if (!p.mafund || typeof p.mafund !== 'object') p.mafund = {};
  if (p.mafund.active === undefined) p.mafund.active = null;
  if (!Array.isArray(p.mafund.history)) p.mafund.history = [];
  if (typeof p.mafund.seq !== 'number') p.mafund.seq = p.mafund.history.length + (p.mafund.active ? 1 : 0);
  var f = p.mafund.active;
  if (f && typeof f === 'object') {
    ['sizeC', 'ourContribC', 'extContribC', 'cashC', 'feePayableC', 'feePaidC', 'screenSpentC',
     'distributedOurC', 'distributedTotalC', 'realizedPnlOurC'].forEach(function (k) { f[k] = _capPrepNum(f[k], 0); });
    if (!Array.isArray(f.candidates)) f.candidates = [];
    if (!Array.isArray(f.holdings)) f.holdings = [];
    if (!Array.isArray(f.ledger)) f.ledger = [];
    if (typeof f.nextFeeDay !== 'number') f.nextFeeDay = capDay() + CAP_PREP_PARAMS.mafund.quarterDays;
  } else if (f != null) p.mafund.active = null;
  return p;
}
function capPrepState() { var st = capState(); return capListingPrepNormalize(st); }
function _capPrepSpend(st, yuan, why, bucket) {
  yuan = Math.round(yuan);
  if (yuan <= 0) return { ok: false, reason: '金额不对' };
  if (capCompanyCashYuan() < yuan)
    return { ok: false, reason: '公司现金不足，这笔 ' + capMoneyC(yuan * 100) + ' 付不出（现有 ' + capMoneyC(capCompanyCashYuan() * 100) + '）' };
  if (!_capCompanySpendYuan(yuan, why)) return { ok: false, reason: '公司现金划出失败' };
  if (bucket) bucket.spentC = (bucket.spentC || 0) + yuan * 100;
  _capLedger(st, 'company', '上市预备', -yuan * 100, why, 'listing-prep');
  return { ok: true, yuan: yuan };
}
function _capPrepEarn(st, yuan, why) {
  yuan = Math.round(yuan);
  if (yuan <= 0) return { ok: false, reason: '金额不对' };
  if (!_capCompanyEarnYuan(yuan, why)) return { ok: false, reason: '公司入账失败' };
  _capLedger(st, 'company', '上市预备', yuan * 100, why, 'listing-prep');
  return { ok: true, yuan: yuan };
}
function capIrAttention(st) {
  try {
    var p = st && st.listingPrep;
    return p && p.ir ? _capClamp(_capPrepNum(p.ir.attention, 0), 0, 100) : 0;
  } catch (e) { return 0; }
}
function capIrFinancingTerms(st) {
  var att = capIrAttention(st || capState());
  return {
    attention: att,
    pricingAdjPct: Math.round(Math.min(CAP_PREP_PARAMS.ir.pricingAdjCapPct, att * 0.05) * 100) / 100,
    feeDiscountPct: Math.round(Math.min(CAP_PREP_PARAMS.ir.feeDiscountCapPct, att * 0.005) * 1000) / 1000,
    spreadAdjBps: -Math.round(Math.min(50, att * 0.5)),
  };
}
function capIrStart(activityId) {
  var st = capState(), prep = capListingPrepNormalize(st), ir = prep.ir;
  capPrepDaily(st, capDay());
  var def = null;
  CAP_PREP_PARAMS.ir.activities.forEach(function (a) { if (a.id === activityId) def = a; });
  if (!def) return { ok: false, reason: '没有这项安排' };
  if (ir.activities.some(function (a) { return a.id === def.id && a.state === '进行中'; }))
    return { ok: false, reason: def.name + '已经在安排中了，办完再办下一轮' };
  var pay = _capPrepSpend(st, def.costYuan, '投资者关系：' + def.name, ir);
  if (!pay.ok) return pay;
  var rec = { seq: ++ir.seq, id: def.id, name: def.name, state: '进行中', startDay: capDay(),
    readyDay: capDay() + def.days, costYuan: def.costYuan, gain: def.gain, doneDay: null, gained: 0 };
  ir.activities.push(rec);
  capNews(st, '行无疆为上市后做准备，开始' + def.name + '，预计 ' + capDateTxt(rec.readyDay) + ' 办完');
  capEmit('listing-prep');
  return { ok: true, activity: rec, attention: ir.attention, cashYuan: capCompanyCashYuan() };
}
function capIrOverview() {
  var st = capState(), prep = capListingPrepNormalize(st);
  capPrepDaily(st, capDay());
  return { attention: prep.ir.attention, activities: prep.ir.activities, spentC: prep.ir.spentC,
    defs: CAP_PREP_PARAMS.ir.activities, terms: capIrFinancingTerms(st), cashYuan: capCompanyCashYuan() };
}
/* ---- 股权激励（期权池/授予/归属/行权/离职回收） ---- */
function _capEsopRoster() {
  try {
    var list = GAME.state.employees && GAME.state.employees.list;
    if ((!list || !list.length) && typeof seedTalent === 'function') { seedTalent(); list = GAME.state.employees.list; }
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}
function _capEsopGrantedUnexercisedPct(esop) {
  return esop.grants.reduce(function (n, g) {
    if (!g.shares) return n;
    var left = Math.max(0, g.shares - (g.exercisedShares || 0) - (g.forfeitedShares || 0));
    return n + (g.pct || 0) * left / g.shares;
  }, 0);
}
function capEsopOverview() {
  var st = capState(), prep = capListingPrepNormalize(st), eq = st.equityStruct;
  capPrepDaily(st, capDay());
  var poolPct = _capPrepNum(eq.optionPoolPct, 0);
  var grantedPct = Math.round(_capEsopGrantedUnexercisedPct(prep.esop) * 10000) / 10000;
  var breakdown = {
    founderPct: eq.founderPct, familyPct: _capPrepNum(eq.familyPct, 0),
    platformPct: eq.platformPct, investorPct: eq.investorPct,
    optionPoolPct: poolPct, employeePct: _capPrepNum(eq.employeePct, 0),
    bondholderPct: _capPrepNum(eq.bondholderPct, 0),
    treasuryPct: _capPrepNum(eq.treasuryPct, 0),
    esop2Pct: _capPrepNum(eq.esop2Pct, 0),
    publicPct: _capPrepNum(eq.publicPct, 0),
    placementPct: _capPrepNum(eq.placementPct, 0),
  };
  breakdown.totalPct = Math.round((breakdown.founderPct + breakdown.familyPct + breakdown.platformPct +
    breakdown.investorPct + breakdown.optionPoolPct + breakdown.employeePct +
    breakdown.bondholderPct + breakdown.treasuryPct + breakdown.esop2Pct + breakdown.publicPct + breakdown.placementPct) * 10000) / 10000;
  return { poolPct: poolPct, grantedPct: grantedPct,
    availablePct: Math.round(Math.max(0, poolPct - grantedPct) * 10000) / 10000,
    grants: prep.esop.grants, spentC: prep.esop.spentC, poolSetupDay: prep.esop.poolSetupDay,
    breakdown: breakdown, cashYuan: capCompanyCashYuan() };
}
function capEsopSetupPool(addPct, opts) {
  var st = capState(), prep = capListingPrepNormalize(st), eq = st.equityStruct;
  addPct = Math.round((+addPct || 0) * 100) / 100;
  if (addPct < 0.5 || addPct > 15) return { ok: false, reason: '期权池一次设立 0.5%–15% 之间' };
  var poolNow = _capPrepNum(eq.optionPoolPct, 0);
  var scale = (100 - addPct) / 100;
  var poolAfter = poolNow * scale + addPct;
  if (poolAfter > CAP_PREP_PARAMS.esop.poolCapPct)
    return { ok: false, reason: '期权池总共不能超过 ' + CAP_PREP_PARAMS.esop.poolCapPct + '%，眼下已占 ' + poolNow.toFixed(2) + '%' };
  /* 重大事项（v2.51）：设立/扩充期权池会稀释全体原股东，立了
   * 董事会须先表决通过；议案金额按注册资本的相应份额计，拦下时
   * 不扣手续、持股一分不动。 */
  var _poolAmtYuan = Math.round(((eq.regCapitalC || 0) / 100) * addPct / 100);
  var _poolGate = _capMajorGate('equity', _poolAmtYuan, opts);
  if (_poolGate) return _poolGate;
  var first = !prep.esop.poolSetupDay;
  var cost = first ? CAP_PREP_PARAMS.esop.setupCostYuan : CAP_PREP_PARAMS.esop.expandCostYuan;
  var pay = _capPrepSpend(st, cost, first ? '设立股权激励期权池（律师与持股平台手续）' : '扩充股权激励期权池（手续）', prep.esop);
  if (!pay.ok) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return pay; }
  var founderBefore = eq.founderPct, familyBefore = _capPrepNum(eq.familyPct, 0);
  ['founderPct', 'familyPct', 'platformPct', 'investorPct', 'employeePct', 'bondholderPct', 'treasuryPct', 'esop2Pct', 'publicPct', 'placementPct'].forEach(function (k) {
    eq[k] = Math.round(_capPrepNum(eq[k], 0) * scale * 10000) / 10000;
  });
  eq.optionPoolPct = Math.round(poolAfter * 10000) / 10000;
  /* 尾差归投资人，保证总和恒 100（对账不双计）；公众股同样扣除（v2.93） */
  eq.investorPct = Math.round((100 - eq.founderPct - eq.familyPct - eq.platformPct - eq.optionPoolPct - eq.employeePct - _capPrepNum(eq.bondholderPct, 0) - _capPrepNum(eq.treasuryPct, 0) - _capPrepNum(eq.esop2Pct, 0) - _capPrepNum(eq.publicPct, 0) - _capPrepNum(eq.placementPct, 0)) * 10000) / 10000;
  if (first) prep.esop.poolSetupDay = capDay();
  if (!Array.isArray(eq.history)) eq.history = [];
  eq.history.push({ day: capDay(), kind: '期权池', note: '期权池' + (first ? '设立' : '扩充') + '至 ' + eq.optionPoolPct + '%，创始人持股 ' + founderBefore + '% → ' + eq.founderPct + '%' });
  capNews(st, '行无疆为上市后做准备，' + (first ? '设立' : '扩充') + '股权激励期权池至 ' + eq.optionPoolPct + '%，原股东等比稀释');
  _capConsumeMajor('equity', _poolAmtYuan);
  capEmit('listing-prep');
  return { ok: true, poolPct: eq.optionPoolPct, founderBefore: founderBefore, founderPct: eq.founderPct,
    familyBefore: familyBefore, familyPct: eq.familyPct, costYuan: cost, breakdown: capEsopOverview().breakdown };
}
function _capEsopRefStrikeC(st) {
  var shares = Math.max(1, Math.round((st.equityStruct.regCapitalC || 0) / 100));
  return Math.max(100, Math.round(capGroupValuationC(st) / shares));
}
function capEsopGrant(empId, pct, opts) {
  opts = opts || {};
  var st = capState(), prep = capListingPrepNormalize(st), eq = st.equityStruct;
  capPrepDaily(st, capDay());
  pct = Math.round((+pct || 0) * 100) / 100;
  if (!eq.optionPoolPct) return { ok: false, reason: '先设立期权池，才能授予' };
  if (pct < CAP_PREP_PARAMS.esop.grantMinPct || pct > CAP_PREP_PARAMS.esop.grantMaxPct)
    return { ok: false, reason: '每人一次授予 ' + CAP_PREP_PARAMS.esop.grantMinPct + '%–' + CAP_PREP_PARAMS.esop.grantMaxPct + '% 之间' };
  var ov = capEsopOverview();
  if (pct > ov.availablePct) return { ok: false, reason: '期权池只剩 ' + ov.availablePct + '% 可授，这次要 ' + pct + '%' };
  var emp = null;
  _capEsopRoster().forEach(function (e) { if (String(e.id) === String(empId)) emp = e; });
  if (!emp) return { ok: false, reason: '花名册里没有这个人' };
  if (prep.esop.grants.some(function (g) { return String(g.empId) === String(emp.id) && g.status === '在职' &&
      (g.shares - (g.exercisedShares || 0) - (g.forfeitedShares || 0)) > 0; }))
    return { ok: false, reason: emp.name + '已经有一份没行权完的期权了' };
  var vestMonths = _capClamp(Math.round(opts.vestMonths || CAP_PREP_PARAMS.esop.defaultVestMonths), 1, 60);
  var cliffMonths = _capClamp(Math.round(opts.cliffMonths == null ? CAP_PREP_PARAMS.esop.defaultCliffMonths : opts.cliffMonths), 0, vestMonths);
  var strikeC = opts.strikeC ? Math.max(100, Math.round(opts.strikeC)) : _capEsopRefStrikeC(st);
  var existingShares = Math.max(1, Math.round((eq.regCapitalC || 0) / 100));
  var fdShares = Math.round(existingShares * 100 / Math.max(1, 100 - eq.optionPoolPct));
  var grant = { id: 'ESOP' + (++prep.esop.seq), empId: emp.id, empName: emp.name, pos: emp.pos || '', dept: emp.dept || '',
    pct: pct, shares: Math.max(1, Math.round(pct / 100 * fdShares)), strikeC: strikeC,
    grantDay: capDay(), vestMonths: vestMonths, cliffMonths: cliffMonths,
    exercisedShares: 0, exercisedPct: 0, forfeitedShares: 0, status: '在职', leaveDay: null, exerciseDeadlineDay: null };
  prep.esop.grants.push(grant);
  capNews(st, '行无疆授予' + emp.name + '（' + grant.pos + '）' + pct + '% 期权，行权价每股 ' + capPriceC(strikeC) + ' 元，' + vestMonths + ' 个月归属');
  capEmit('listing-prep');
  return { ok: true, grant: grant, availablePct: capEsopOverview().availablePct };
}
function _capEsopVestedShares(g, day) {
  var elapsed = Math.max(0, (day == null ? capDay() : day) - g.grantDay);
  if (elapsed < g.cliffMonths * 30) return 0;
  var frac = Math.min(1, elapsed / Math.max(1, g.vestMonths * 30));
  return Math.floor(g.shares * frac);
}
function capEsopExercise(grantId, sharesWanted) {
  var st = capState(), prep = capListingPrepNormalize(st), eq = st.equityStruct;
  capPrepDaily(st, capDay());
  var g = null;
  prep.esop.grants.forEach(function (x) { if (x.id === grantId) g = x; });
  if (!g) return { ok: false, reason: '没有这份期权' };
  if (g.status === '已了结') return { ok: false, reason: g.empName + '这份期权已经了结了' };
  if (g.exerciseDeadlineDay != null && capDay() > g.exerciseDeadlineDay)
    return { ok: false, reason: '离职后的行权窗已经过了，剩下的期权已收回池里' };
  var vested = _capEsopVestedShares(g, g.leaveDay != null ? g.leaveDay : capDay());
  var exercisable = Math.max(0, vested - (g.exercisedShares || 0));
  if (exercisable <= 0)
    return { ok: false, reason: '还没到能行权的时候（' + g.cliffMonths + ' 个月悬崖、' + g.vestMonths + ' 个月归属）' };
  var shares = sharesWanted ? Math.min(exercisable, Math.round(sharesWanted)) : exercisable;
  if (shares <= 0) return { ok: false, reason: '行权股数不对' };
  var yuan = Math.floor(shares * g.strikeC / 100);
  if (yuan <= 0) return { ok: false, reason: '行权款太小，凑不满一元' };
  var earn = _capPrepEarn(st, yuan, '股权激励行权款（' + g.empName + '）');
  if (!earn.ok) return earn;
  var pctPoints = Math.round(g.pct * shares / g.shares * 10000) / 10000;
  g.exercisedShares += shares;
  g.exercisedPct = Math.round(((g.exercisedPct || 0) + pctPoints) * 10000) / 10000;
  eq.optionPoolPct = Math.round(Math.max(0, _capPrepNum(eq.optionPoolPct, 0) - pctPoints) * 10000) / 10000;
  eq.employeePct = Math.round((_capPrepNum(eq.employeePct, 0) + pctPoints) * 10000) / 10000;
  if (g.shares - g.exercisedShares - (g.forfeitedShares || 0) <= 0) g.status = '已了结';
  capNews(st, g.empName + '行权 ' + shares.toLocaleString() + ' 股，行权款 ' + capMoneyC(yuan * 100) + ' 进了公司现金');
  capEmit('listing-prep');
  return { ok: true, grant: g, shares: shares, paidYuan: yuan, pctPoints: pctPoints,
    employeePct: eq.employeePct, optionPoolPct: eq.optionPoolPct, cashYuan: capCompanyCashYuan() };
}
function capEsopReclaimLeavers(day) {
  var st = capState(), prep = capListingPrepNormalize(st);
  day = day == null ? capDay() : day;
  var rosterIds = {};
  _capEsopRoster().forEach(function (e) { rosterIds[String(e.id)] = true; });
  var reclaimed = [];
  prep.esop.grants.forEach(function (g) {
    var leftShares = g.shares - (g.exercisedShares || 0) - (g.forfeitedShares || 0);
    if (leftShares <= 0) { if (g.status !== '已了结') g.status = '已了结'; return; }
    if (g.status === '在职' && !rosterIds[String(g.empId)]) {
      var vested = _capEsopVestedShares(g, day);
      var unvestedLeft = Math.max(0, g.shares - vested - (g.forfeitedShares || 0));
      var forfeit = Math.min(leftShares, unvestedLeft);
      g.forfeitedShares = (g.forfeitedShares || 0) + forfeit;
      g.status = '已离职'; g.leaveDay = day;
      g.exerciseDeadlineDay = day + CAP_PREP_PARAMS.esop.leaveWindowDays;
      reclaimed.push({ grantId: g.id, empName: g.empName, forfeitedShares: forfeit,
        forfeitedPct: Math.round(g.pct * forfeit / g.shares * 10000) / 10000, deadlineDay: g.exerciseDeadlineDay });
      capNews(st, g.empName + '已离职，未归属的期权收回池里，已归属的可在 ' + capDateTxt(g.exerciseDeadlineDay) + ' 前行权');
    } else if (g.status === '已离职' && g.exerciseDeadlineDay != null && day > g.exerciseDeadlineDay) {
      var rest = g.shares - (g.exercisedShares || 0) - (g.forfeitedShares || 0);
      if (rest > 0) {
        g.forfeitedShares = (g.forfeitedShares || 0) + rest;
        reclaimed.push({ grantId: g.id, empName: g.empName, forfeitedShares: rest,
          forfeitedPct: Math.round(g.pct * rest / g.shares * 10000) / 10000, deadlineDay: g.exerciseDeadlineDay });
        capNews(st, g.empName + '离职行权窗已过，剩下的期权收回池里');
      }
      g.status = '已了结';
    }
  });
  if (reclaimed.length) capEmit('listing-prep');
  return { ok: true, reclaimed: reclaimed, availablePct: capEsopOverview().availablePct };
}
/* ---- 并购基金（合设/筛选/投资/季度结算/退出/瀑布分配） ---- */
function _capFundLedger(st, f, kind, deltaC, note) {
  f.ledger.push({ day: capDay(), kind: kind, deltaC: Math.round(deltaC || 0), cashAfterC: f.cashC, note: note || '' });
  _capLedger(st, 'mafund', kind, deltaC, note, f.id);
}
function _capFundNavC(f) {
  if (!f) return 0;
  return f.cashC + f.holdings.reduce(function (n, h) { return n + (h.valueC || 0); }, 0) - (f.feePayableC || 0);
}
function capMafundOverview() {
  var st = capState(), prep = capListingPrepNormalize(st);
  capPrepDaily(st, capDay());
  var f = prep.mafund.active;
  return { fund: f, history: prep.mafund.history, partners: CAP_PREP_PARAMS.mafund.partners,
    terms: capIrFinancingTerms(st), navC: f ? _capFundNavC(f) : 0,
    ourNavC: f ? Math.round(_capFundNavC(f) * f.ourPct / 100) : 0, cashYuan: capCompanyCashYuan() };
}
function capMafundSetup(partnerId, sizeYuan, ourPct, opts) {
  opts = opts || {};
  var st = capState(), prep = capListingPrepNormalize(st);
  capPrepDaily(st, capDay());
  if (prep.mafund.active) return { ok: false, reason: '已经有一支并购基金在运作了，先清算完再设新的' };
  var partner = null;
  CAP_PREP_PARAMS.mafund.partners.forEach(function (p) { if (p.id === partnerId) partner = p; });
  if (!partner) return { ok: false, reason: '先选一家外部资本' };
  var att = capIrAttention(st);
  if (att < partner.needAttention)
    return { ok: false, reason: partner.name + '还不认识行无疆——机构关注度要先到 ' + partner.needAttention + '（眼下 ' + att + '），先做几轮路演和调研接待' };
  sizeYuan = Math.round(+sizeYuan || 0);
  ourPct = Math.round((+ourPct || 0) * 10) / 10;
  if (sizeYuan < CAP_PREP_PARAMS.mafund.sizeMinYuan || sizeYuan > CAP_PREP_PARAMS.mafund.sizeMaxYuan)
    return { ok: false, reason: '基金规模在 ' + capMoneyC(CAP_PREP_PARAMS.mafund.sizeMinYuan * 100) + '–' + capMoneyC(CAP_PREP_PARAMS.mafund.sizeMaxYuan * 100) + ' 之间' };
  if (ourPct < CAP_PREP_PARAMS.mafund.ourPctMin || ourPct > CAP_PREP_PARAMS.mafund.ourPctMax)
    return { ok: false, reason: '我们出资占 ' + CAP_PREP_PARAMS.mafund.ourPctMin + '%–' + CAP_PREP_PARAMS.mafund.ourPctMax + '% 之间，外部资本拿大头' };
  var ourYuan = Math.round(sizeYuan * ourPct / 100);
  var setupYuan = Math.max(CAP_PREP_PARAMS.mafund.setupCostMinYuan, Math.round(sizeYuan * CAP_PREP_PARAMS.mafund.setupCostPct / 100));
  if (capCompanyCashYuan() < ourYuan + setupYuan)
    return { ok: false, reason: '公司现金不足：我们出资 ' + capMoneyC(ourYuan * 100) + ' 加设立费用 ' + capMoneyC(setupYuan * 100) + '，现有 ' + capMoneyC(capCompanyCashYuan() * 100) };
  /* v2.65 大事拦截：我们出资满 ¥500,000 是大额投资，退居二线时
   * 须创始人亲手拍板；拦下时设立费与出资一分不动。 */
  var _fundGate = _capFounderGate('invest', ourYuan, opts);
  if (_fundGate) return _fundGate;
  var feePct = Math.round(Math.max(0.5, partner.feePct - capIrFinancingTerms(st).feeDiscountPct) * 1000) / 1000;
  var f = { id: 'MAF' + (++prep.mafund.seq), partnerId: partner.id, partnerName: partner.name,
    sizeC: sizeYuan * 100, ourPct: ourPct, extPct: Math.round((100 - ourPct) * 10) / 10,
    ourContribC: ourYuan * 100, extContribC: sizeYuan * 100 - ourYuan * 100,
    cashC: sizeYuan * 100, feePct: feePct, carryPct: partner.carryPct, hurdlePct: partner.hurdlePct,
    feePayableC: 0, feePaidC: 0, screenSpentC: 0, screened: false, screenReadyDay: null,
    candidates: CAP_PREP_PARAMS.mafund.candidates.map(function (c) {
      return { id: c.id, name: c.name, kind: c.kind, city: c.city, stores: c.stores, askC: c.askYuan * 100,
        yieldPct: c.yieldPct, risk: c.risk, note: c.note, screened: false, investedC: 0 };
    }),
    holdings: [], ledger: [], setupDay: capDay(), setupCostYuan: setupYuan,
    nextFeeDay: capDay() + CAP_PREP_PARAMS.mafund.quarterDays,
    distributedOurC: 0, distributedTotalC: 0, realizedPnlOurC: 0, status: '运作中', closedDay: null };
  var paySetup = _capPrepSpend(st, setupYuan, '合设并购基金设立费用（' + partner.name + '）', null);
  if (!paySetup.ok) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return paySetup; }
  var payOur = _capPrepSpend(st, ourYuan, '并购基金出资（我们占 ' + ourPct + '%，与' + partner.name + '合设）', null);
  if (!payOur.ok) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return payOur; } // 现金已预检，正常不会走到
  prep.mafund.active = f;
  if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts);
  _capFundLedger(st, f, '基金成立', f.cashC, '我们出资 ' + capMoneyC(f.ourContribC) + '，' + partner.name + '出资 ' + capMoneyC(f.extContribC) + '（外部出资进基金账户，不进公司现金）');
  capNews(st, '行无疆与' + partner.name + '合设并购基金，规模 ' + capMoneyC(f.sizeC) + '，我们占 ' + ourPct + '%，为上市后并购做准备');
  capEmit('listing-prep');
  return { ok: true, fund: f, ourYuan: ourYuan, setupYuan: setupYuan, feePct: feePct, cashYuan: capCompanyCashYuan() };
}
function capMafundScreen() {
  var st = capState(), prep = capListingPrepNormalize(st), f = prep.mafund.active;
  capPrepDaily(st, capDay());
  if (!f) return { ok: false, reason: '还没有并购基金，先合设一支' };
  if (f.screened) return { ok: false, reason: '这一批标的已经摸过底了' };
  if (f.screenReadyDay != null) return { ok: false, reason: '标的筛选正在做，预计 ' + capDateTxt(f.screenReadyDay) + ' 出结果' };
  var costC = CAP_PREP_PARAMS.mafund.screenCostYuan * 100;
  if (f.cashC < costC) return { ok: false, reason: '基金现金不够付筛选费用' };
  f.cashC -= costC; f.screenSpentC += costC;
  f.screenReadyDay = capDay() + CAP_PREP_PARAMS.mafund.screenDays;
  _capFundLedger(st, f, '标的筛选', -costC, '请人摸底候选标的的真实盈利与风险');
  capEmit('listing-prep');
  return { ok: true, costYuan: CAP_PREP_PARAMS.mafund.screenCostYuan, readyDay: f.screenReadyDay, fundCashC: f.cashC };
}
function capMafundInvest(candidateId, amountYuan, opts) {
  var st = capState(), prep = capListingPrepNormalize(st), f = prep.mafund.active;
  capPrepDaily(st, capDay());
  if (!f) return { ok: false, reason: '还没有并购基金，先合设一支' };
  if (!f.screened) return { ok: false, reason: '标的还没摸过底，先做筛选再投，免得买错' };
  var c = null;
  f.candidates.forEach(function (x) { if (x.id === candidateId) c = x; });
  if (!c) return { ok: false, reason: '候选名单里没有这个标的' };
  amountYuan = Math.round(+amountYuan || 0);
  if (amountYuan < CAP_PREP_PARAMS.mafund.investMinYuan)
    return { ok: false, reason: '单笔至少投 ' + capMoneyC(CAP_PREP_PARAMS.mafund.investMinYuan * 100) };
  if (amountYuan * 100 > c.askC - (c.investedC || 0))
    return { ok: false, reason: c.name + '总共只要价 ' + capMoneyC(c.askC) + '，已经投了 ' + capMoneyC(c.investedC || 0) + '，投不了这么多' };
  if (amountYuan * 100 > f.cashC)
    return { ok: false, reason: '基金现金只剩 ' + capMoneyC(f.cashC) + '，投不出 ' + capMoneyC(amountYuan * 100) };
  /* v2.65 大事拦截：基金单笔投资满 ¥500,000 是大额投资（单笔
   * 下限本就是这条线），退居二线时须创始人亲手拍板；拦下时
   * 基金现金与标的已投额一分不动。 */
  var _fundInvGate = _capFounderGate('invest', amountYuan, opts);
  if (_fundInvGate) return _fundInvGate;
  f.cashC -= amountYuan * 100;
  c.investedC = (c.investedC || 0) + amountYuan * 100;
  var h = { id: f.id + '-' + c.id + '-' + (f.holdings.length + 1), candidateId: c.id, name: c.name,
    costC: amountYuan * 100, valueC: amountYuan * 100, yieldPct: c.yieldPct, risk: c.risk,
    investDay: capDay(), nextSettleDay: capDay() + CAP_PREP_PARAMS.mafund.quarterDays,
    quarters: 0, profitC: 0, distributionsC: 0, status: '持有中', exitDay: null, exitProceedsC: 0 };
  f.holdings.push(h);
  _capFundLedger(st, f, '投资标的', -amountYuan * 100, '基金投' + c.name + '（' + c.city + ' · ' + c.stores + ' 家店）');
  capNews(st, '并购基金投了' + c.name + ' ' + capMoneyC(amountYuan * 100) + '，为上市后整合先占个位置');
  capEmit('listing-prep');
  return { ok: true, holding: h, fundCashC: f.cashC, cashYuan: capCompanyCashYuan() };
}
function _capFundQuarter(st, f, h) {
  var rng = _capRng(capSeed() + _capHash(f.id + '|' + h.id + '|' + h.quarters));
  var factor = 0.7 + rng() * 0.6; // 季度波动只改幅度，盈亏方向由标的真实年化收益定
  var profitC = Math.round(h.costC * h.yieldPct / 100 / 4 * factor);
  h.quarters++; h.profitC += profitC;
  if (profitC > 0) {
    var distC = Math.round(profitC * 0.6);
    f.cashC += distC; h.distributionsC += distC;
    h.valueC += profitC - distC;
    _capFundLedger(st, f, '标的分红', distC, h.name + '本季盈利 ' + capMoneyC(profitC) + '，六成进了基金现金');
  } else if (profitC < 0) {
    h.valueC = Math.max(Math.round(h.costC * 0.1), h.valueC + profitC);
    _capFundLedger(st, f, '标的亏损', 0, h.name + '本季亏 ' + capMoneyC(-profitC) + '，持有价值下调到 ' + capMoneyC(h.valueC));
  }
  h.nextSettleDay += CAP_PREP_PARAMS.mafund.quarterDays;
  return profitC;
}
function capMafundExit(holdingId) {
  var st = capState(), prep = capListingPrepNormalize(st), f = prep.mafund.active;
  capPrepDaily(st, capDay());
  if (!f) return { ok: false, reason: '还没有并购基金' };
  var h = null;
  f.holdings.forEach(function (x) { if (x.id === holdingId) h = x; });
  if (!h || h.status !== '持有中') return { ok: false, reason: '没有这笔持有中的投资' };
  if (capDay() - h.investDay < CAP_PREP_PARAMS.mafund.minHoldDays)
    return { ok: false, reason: '刚投进去没多久，至少持有 ' + CAP_PREP_PARAMS.mafund.minHoldDays + ' 天再谈退出（还差 ' + (CAP_PREP_PARAMS.mafund.minHoldDays - (capDay() - h.investDay)) + ' 天）' };
  var proceedsC = h.valueC;
  f.cashC += proceedsC;
  h.status = '已退出'; h.exitDay = capDay(); h.exitProceedsC = proceedsC;
  var pnlC = proceedsC + h.distributionsC - h.costC;
  _capFundLedger(st, f, '退出标的', proceedsC, '卖掉' + h.name + '的份额，' + (pnlC >= 0 ? '这笔赚了 ' : '这笔亏了 ') + capMoneyC(Math.abs(pnlC)));
  capNews(st, '并购基金退出' + h.name + '，回笼 ' + capMoneyC(proceedsC) + '，' + (pnlC >= 0 ? '赚了 ' : '亏了 ') + capMoneyC(Math.abs(pnlC)));
  capEmit('listing-prep');
  return { ok: true, holding: h, proceedsC: proceedsC, pnlC: pnlC, fundCashC: f.cashC };
}
/* 瀑布分成：累计分配先回本；利润在门槛收益内按出资比例分；超额部分
 * 外部管理人抽 carry，剩下再按出资比例分。返回累计应分给我们的总额。 */
function _capFundOurEntitlementC(f, cumDistC, day) {
  var totalContribC = f.ourContribC + f.extContribC;
  if (cumDistC <= totalContribC) return Math.round(cumDistC * f.ourPct / 100);
  var years = Math.max(0, ((day == null ? capDay() : day) - f.setupDay) / 365);
  var hurdleC = totalContribC * f.hurdlePct / 100 * years;
  var profitC = cumDistC - totalContribC;
  var inHurdleC = Math.min(profitC, hurdleC), excessC = profitC - inHurdleC;
  return Math.round(f.ourContribC + inHurdleC * f.ourPct / 100 +
    excessC * (100 - f.carryPct) / 100 * f.ourPct / 100);
}
function capMafundDistribute() {
  var st = capState(), prep = capListingPrepNormalize(st), f = prep.mafund.active;
  capPrepDaily(st, capDay());
  if (!f) return { ok: false, reason: '还没有并购基金' };
  if (f.feePayableC > 0 && f.cashC > 0) {
    var payFeeC = Math.min(f.cashC, f.feePayableC);
    f.cashC -= payFeeC; f.feePayableC -= payFeeC; f.feePaidC += payFeeC;
    _capFundLedger(st, f, '管理费', -payFeeC, '补付欠下的管理费');
  }
  if (f.cashC < 100) return { ok: false, reason: '基金现金只剩 ' + capMoneyC(f.cashC) + '，没什么可分的' };
  var distC = f.cashC;
  var cumAfterC = f.distributedTotalC + distC;
  var ourTotalC = _capFundOurEntitlementC(f, cumAfterC, capDay());
  var ourC = Math.max(0, Math.min(distC, ourTotalC - f.distributedOurC));
  var ourYuan = Math.floor(ourC / 100);
  if (ourYuan > 0) { // 先入公司账再动基金账，入账失败基金现金原样保留、不丢钱
    var earn = _capPrepEarn(st, ourYuan, '并购基金分配（我们那份）');
    if (!earn.ok) return earn;
  }
  f.cashC = 0;
  f.distributedTotalC = cumAfterC;
  f.distributedOurC += ourYuan * 100;
  f.realizedPnlOurC = f.distributedOurC - f.ourContribC;
  _capFundLedger(st, f, '收益分配', -distC, '分配 ' + capMoneyC(distC) + '，我们那份 ' + capMoneyC(ourYuan * 100) + ' 回公司现金，其余归' + f.partnerName);
  capEmit('listing-prep');
  return { ok: true, distC: distC, ourC: ourYuan * 100, extC: distC - ourYuan * 100,
    distributedOurC: f.distributedOurC, pnlOurC: f.distributedOurC - f.ourContribC, cashYuan: capCompanyCashYuan() };
}
function capMafundLiquidate() {
  var st = capState(), prep = capListingPrepNormalize(st), f = prep.mafund.active;
  capPrepDaily(st, capDay());
  if (!f) return { ok: false, reason: '还没有并购基金' };
  var holding = f.holdings.filter(function (h) { return h.status === '持有中'; });
  if (holding.length) return { ok: false, reason: '还有 ' + holding.length + ' 笔投资没退出，先退完再清算' };
  var dist = null;
  if (f.cashC >= 100 || f.feePayableC > 0) dist = capMafundDistribute();
  f.status = '已清算'; f.closedDay = capDay();
  prep.mafund.history.push(f);
  prep.mafund.active = null;
  capNews(st, '并购基金清算完毕，我们出资 ' + capMoneyC(f.ourContribC) + '，共分回 ' + capMoneyC(f.distributedOurC) +
    '，' + (f.distributedOurC >= f.ourContribC ? '赚了 ' : '亏了 ') + capMoneyC(Math.abs(f.distributedOurC - f.ourContribC)));
  capEmit('listing-prep');
  return { ok: true, fund: f, dist: dist, pnlOurC: f.distributedOurC - f.ourContribC, cashYuan: capCompanyCashYuan() };
}
/* ---- 日推进：到点结算，幂等；不直接动公司现金（分配/行权才动） ---- */
var _capPrepDailyBusy = false;
function capPrepDaily(st, day) {
  if (_capPrepDailyBusy || typeof CAP_PREP_PARAMS === 'undefined') return;
  st = st || capState(); day = day == null ? capDay() : day;
  var prep = capListingPrepNormalize(st);
  if (!prep) return;
  _capPrepDailyBusy = true;
  try {
    var ir = prep.ir;
    ir.activities.forEach(function (a) {
      if (a.state === '进行中' && day >= a.readyDay) {
        a.state = '已办完'; a.doneDay = day;
        a.gained = Math.max(0, Math.round(a.gain * (1 - ir.attention / 150)));
        ir.attention = Math.min(CAP_PREP_PARAMS.ir.attentionCap, ir.attention + a.gained);
        capNews(st, a.name + '办完了，机构关注度升到 ' + ir.attention);
      }
    });
    while (day - ir.lastDecayDay >= 30) {
      ir.lastDecayDay += 30;
      if (ir.attention > 0) ir.attention = Math.max(0, ir.attention - CAP_PREP_PARAMS.ir.decayPer30d);
    }
    if (prep.esop.grants.length) capEsopReclaimLeavers(day);
    var f = prep.mafund.active;
    if (f) {
      if (f.screenReadyDay != null && day >= f.screenReadyDay) {
        f.screenReadyDay = null; f.screened = true;
        f.candidates.forEach(function (c) { c.screened = true; });
        capNews(st, '并购基金标的筛选出结果了，候选标的的真实盈利与风险已经摸清');
      }
      var guard = 0;
      while (f.nextFeeDay <= day && guard++ < 40) {
        var feeC = Math.round(f.sizeC * f.feePct / 100 / 4);
        var paidC = Math.min(f.cashC, feeC);
        f.cashC -= paidC; f.feePaidC += paidC; f.feePayableC += feeC - paidC;
        _capFundLedger(st, f, '管理费', -paidC, '本季管理费 ' + capMoneyC(feeC) + (feeC > paidC ? '，基金现金不够，欠 ' + capMoneyC(feeC - paidC) : ''));
        f.nextFeeDay += CAP_PREP_PARAMS.mafund.quarterDays;
      }
      f.holdings.forEach(function (h) {
        var g2 = 0;
        while (h.status === '持有中' && h.nextSettleDay <= day && g2++ < 40) _capFundQuarter(st, f, h);
      });
    }
  } catch (e) {}
  _capPrepDailyBusy = false;
}
function capListingPrepOverview() {
  return { ir: capIrOverview(), esop: capEsopOverview(), mafund: capMafundOverview() };
}
/* ---- 界面：一级市场页签内「上市后的准备」 ---- */
function _capPrepBtn(act, arg, label, dis) {
  return '<button class="actBtn blue" data-prepact="' + act + '" data-preparg="' + (arg || '') + '" style="min-height:44px"' + (dis ? ' disabled' : '') + '>' + label + '</button>';
}
function _capPrepRow(left, right) {
  return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.07)">' +
    '<span style="flex:1;min-width:220px;font-size:12.5px;line-height:1.7">' + left + '</span>' + right + '</div>';
}
var _capPrepInputStyle = 'width:110px;min-height:44px;padding:0 10px;background:rgba(255,255,255,.08);color:var(--ink);border:1px solid rgba(255,255,255,.14);border-radius:8px';
function capListingPrepHtml(st) {
  var ov = capListingPrepOverview(), ir = ov.ir, es = ov.esop, mf = ov.mafund, f = mf.fund;
  var h = '<div class="miniCard glass" style="margin-top:10px"><h4>上市后的准备</h4>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700">行无疆还没上市。下面这些事都是为上市后做准备：先让机构认识公司、先把核心员工绑在一起、先跟外部资本合设一支并购基金。花的都是真钱，募资一天没到账，公司现金就一天不含募资。</div>';
  /* 投资者关系 */
  h += '<h4 style="margin-top:12px">让机构先认识行无疆</h4>' +
    '<div style="font-size:12.5px;line-height:1.8">机构关注度 <b>' + ir.attention + '</b> / 100。关注度越高，将来发行定价能定的区间越靠上（眼下抬升约 ' +
    ir.terms.pricingAdjPct + '%），合设并购基金时外部资本收的管理费也越低（眼下可压低 ' + ir.terms.feeDiscountPct + ' 个百分点）。不维护，关注度会慢慢凉下去。</div>';
  h += ir.defs.map(function (def) {
    var running = null;
    ir.activities.forEach(function (a) { if (a.id === def.id && a.state === '进行中') running = a; });
    return _capPrepRow('<b>' + def.name + '</b> · ' + capMoneyC(def.costYuan * 100) + ' · ' + def.days + ' 天<br><small style="color:var(--mut)">' + def.note + '</small>',
      running ? '<span style="font-size:12px;font-weight:800;color:#F5C86B">进行中，' + capDateTxt(running.readyDay) + ' 办完</span>'
        : _capPrepBtn('ir', def.id, '办' + def.name));
  }).join('');
  /* 股权激励 */
  var bd = es.breakdown;
  h += '<h4 style="margin-top:12px">把核心员工绑在一起</h4>' +
    '<div style="font-size:12.5px;line-height:1.8">眼下持股：创始人 ' + bd.founderPct + '% · 家族 ' + bd.familyPct + '% · 员工持股平台 ' + bd.platformPct +
    '% · 早期投资人 ' + bd.investorPct + '% · 期权池 ' + bd.optionPoolPct + '% · 员工已行权 ' + bd.employeePct + '%' +
    (bd.bondholderPct ? ' · 可转债转股股东 ' + bd.bondholderPct + '%' : '') +
    (bd.treasuryPct ? ' · 库存股 ' + bd.treasuryPct + '%' : '') +
    (bd.esop2Pct ? ' · 员工持股计划二期 ' + bd.esop2Pct + '%' : '') +
    '，合计 ' + bd.totalPct + '%。' +
    (es.poolPct ? '期权池里还剩 ' + es.availablePct + '% 没授出去。' : '还没有期权池，设立时全体原股东等比稀释，创始人也一样。') + '</div>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0">' +
    '<input id="capEsopPoolPct" type="number" step="0.5" min="0.5" max="15" value="8" style="' + _capPrepInputStyle + '"> % ' +
    _capPrepBtn('pool', '', es.poolPct ? '扩充期权池' : '设立期权池') +
    '<span style="font-size:12px;color:var(--mut)">手续 ' + capMoneyC((es.poolPct ? CAP_PREP_PARAMS.esop.expandCostYuan : CAP_PREP_PARAMS.esop.setupCostYuan) * 100) + '</span></div>';
  var roster = [];
  try { roster = (GAME.state.employees && GAME.state.employees.list) || []; } catch (e) {}
  var core = roster.filter(function (e) { return /总监|经理/.test(e.level || '') || (e.perf || 0) >= 85; })
    .sort(function (a, b) { return (b.perf || 0) - (a.perf || 0); }).slice(0, 30);
  if (es.poolPct && core.length) {
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0">' +
      '<select id="capEsopEmp" style="' + _capPrepInputStyle + ';width:220px">' +
      core.map(function (e) { return '<option value="' + e.id + '">' + capEsc(e.name) + ' · ' + capEsc(e.pos || '') + ' · 绩效 ' + (e.perf || '—') + '</option>'; }).join('') + '</select>' +
      '<input id="capEsopGrantPct" type="number" step="0.05" min="0.05" max="3" value="0.5" style="' + _capPrepInputStyle + '"> % ' +
      _capPrepBtn('grant', '', '授予期权') +
      '<span style="font-size:12px;color:var(--mut)">4 年归属，满 1 年才开始能行权</span></div>';
  }
  if (es.grants.length) {
    h += es.grants.slice(-10).reverse().map(function (g) {
      var vested = _capEsopVestedShares(g, g.leaveDay != null ? g.leaveDay : capDay());
      var can = Math.max(0, vested - (g.exercisedShares || 0));
      return _capPrepRow('<b>' + capEsc(g.empName) + '</b>（' + capEsc(g.pos) + '）· ' + g.pct + '% · ' + g.shares.toLocaleString() +
        ' 股 · 行权价 ' + capPriceC(g.strikeC) + ' 元 · 已归属 ' + vested.toLocaleString() + ' 股 · 已行权 ' + (g.exercisedShares || 0).toLocaleString() +
        ' 股 · 已收回 ' + (g.forfeitedShares || 0).toLocaleString() + ' 股 · ' + g.status +
        (g.status === '已离职' && g.exerciseDeadlineDay ? '（' + capDateTxt(g.exerciseDeadlineDay) + ' 前还能行权）' : ''),
        can > 0 && g.status !== '已了结' ? _capPrepBtn('exercise', g.id, '行权 ' + can.toLocaleString() + ' 股') : '');
    }).join('');
  }
  /* 并购基金 */
  h += '<h4 style="margin-top:12px">跟外部资本合设并购基金</h4>';
  if (!f) {
    h += '<div style="font-size:12.5px;line-height:1.8">我们出小头、外部资本出大头，先把想买的餐饮标的摸底再投。赚了按约定分成，亏了按出资比例一起承担。' +
      (mf.history.length ? '上一支基金已清算，我们共分回 ' + capMoneyC(mf.history[mf.history.length - 1].distributedOurC) + '。' : '') + '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0">' +
      '<select id="capFundPartner" style="' + _capPrepInputStyle + ';width:260px">' +
      mf.partners.map(function (p) {
        return '<option value="' + p.id + '">' + p.name + ' · 管理费 ' + p.feePct + '% · 超额抽成 ' + p.carryPct + '%' +
          (p.needAttention ? ' · 需关注度 ' + p.needAttention : '') + '</option>';
      }).join('') + '</select>' +
      '<input id="capFundSizeWan" type="number" step="100" min="500" value="2000" style="' + _capPrepInputStyle + '"> 万元规模 ' +
      '<input id="capFundOurPct" type="number" step="1" min="10" max="49" value="30" style="' + _capPrepInputStyle + '"> % 我们出 ' +
      _capPrepBtn('fundSetup', '', '合设基金') + '</div>' +
      mf.partners.map(function (p) { return '<div style="font-size:12px;color:var(--mut)">' + p.name + '：' + p.note + '</div>'; }).join('');
  } else {
    h += '<div style="font-size:12.5px;line-height:1.8">与<b>' + capEsc(f.partnerName) + '</b>合设，规模 ' + capMoneyC(f.sizeC) + '，我们占 ' + f.ourPct +
      '%（出资 ' + capMoneyC(f.ourContribC) + '）。基金现金 ' + capMoneyC(f.cashC) + '，眼下净值 ' + capMoneyC(mf.navC) +
      '，我们那份约 ' + capMoneyC(mf.ourNavC) + '。管理费每年 ' + f.feePct + '% 按季从基金现金扣，已付 ' + capMoneyC(f.feePaidC) +
      (f.feePayableC ? '，还欠 ' + capMoneyC(f.feePayableC) : '') + '。已分回公司 ' + capMoneyC(f.distributedOurC) + '。</div>';
    if (!f.screened) {
      h += _capPrepRow(f.screenReadyDay != null ? '标的筛选正在做，预计 ' + capDateTxt(f.screenReadyDay) + ' 出结果。'
        : '候选标的还没摸底，真实盈利和风险都不清楚，先筛选再投。筛选费 ' + capMoneyC(CAP_PREP_PARAMS.mafund.screenCostYuan * 100) + ' 从基金现金出，' + CAP_PREP_PARAMS.mafund.screenDays + ' 天出结果。',
        f.screenReadyDay != null ? '' : _capPrepBtn('fundScreen', '', '筛选标的'));
    }
    h += f.candidates.map(function (c) {
      var left = c.askC - (c.investedC || 0);
      return _capPrepRow('<b>' + capEsc(c.name) + '</b> · ' + capEsc(c.city) + ' · ' + c.kind + ' · ' + c.stores + ' 家店 · 要价 ' + capMoneyC(c.askC) +
        (c.investedC ? ' · 已投 ' + capMoneyC(c.investedC) : '') + '<br><small style="color:var(--mut)">' +
        (f.screened ? '摸底结果：年化收益约 ' + c.yieldPct + '%，风险' + c.risk + '。' + c.note : '还没摸底，只知道要价。') + '</small>',
        f.screened && left > 0 ? '<input id="capFundAmt-' + c.id + '" type="number" step="10" min="50" value="' + Math.min(200, Math.floor(left / 1000000)) + '" style="' + _capPrepInputStyle + '"> 万元 ' + _capPrepBtn('fundInvest', c.id, '投' + c.name) : '');
    }).join('');
    if (f.holdings.length) {
      h += f.holdings.map(function (hd) {
        return _capPrepRow('<b>' + capEsc(hd.name) + '</b> · 投了 ' + capMoneyC(hd.costC) + ' · 眼下值 ' + capMoneyC(hd.valueC) +
          ' · 已分红进基金 ' + capMoneyC(hd.distributionsC) + ' · 累计盈亏 ' + capMoneyC(hd.profitC) + ' · ' + hd.status,
          hd.status === '持有中' ? _capPrepBtn('fundExit', hd.id, '退出' + hd.name) : '');
      }).join('');
    }
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
      _capPrepBtn('fundDistribute', '', '把基金现金分了') + _capPrepBtn('fundLiquidate', '', '清算基金') +
      '<span style="font-size:12px;color:var(--mut);align-self:center">分配先回本，赚过门槛收益的部分' + capEsc(f.partnerName) + '抽 ' + f.carryPct + '%，其余按出资比例分。</span></div>';
  }
  h += '<div id="capPrepMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}
/* v2.65：退居二线时大事先拦下请老板确认，玩家亲手点确认才
 * 带 founderConfirmed 再办；点取消就什么都不办。 */
function _capFounderConfirmAsk(reason) {
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function')
      return !!window.confirm(reason + '\n\n你确认亲手拍板办这件事吗？');
    if (typeof confirm === 'function') return !!confirm(reason + '\n\n你确认亲手拍板办这件事吗？');
  } catch (e) {}
  return false;
}
function capWireListingPrep(body, el, B, d) {
  if (!body || !body.querySelectorAll) return;
  body.querySelectorAll('[data-prepact]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.dataset.prepact, arg = b.dataset.preparg, r = null;
      var val = function (id) { var n = body.querySelector('#' + id); return n ? n.value : ''; };
      var run = function (opts) {
        if (act === 'pool') return capEsopSetupPool(parseFloat(val('capEsopPoolPct')), opts);
        if (act === 'fundSetup') return capMafundSetup(val('capFundPartner'), Math.round(parseFloat(val('capFundSizeWan')) * 10000), parseFloat(val('capFundOurPct')), opts);
        if (act === 'fundInvest') return capMafundInvest(arg, Math.round(parseFloat(val('capFundAmt-' + arg)) * 10000), opts);
        return null;
      };
      if (act === 'ir') r = capIrStart(arg);
      else if (act === 'pool' || act === 'fundSetup' || act === 'fundInvest') {
        r = run(null);
        if (r && !r.ok && r.needFounderConfirm && _capFounderConfirmAsk(r.reason || '这件大事得等老板亲自拍板。'))
          r = run({ founderConfirmed: true });
      }
      else if (act === 'grant') r = capEsopGrant(val('capEsopEmp'), parseFloat(val('capEsopGrantPct')));
      else if (act === 'exercise') r = capEsopExercise(arg);
      else if (act === 'fundScreen') r = capMafundScreen();
      else if (act === 'fundExit') r = capMafundExit(arg);
      else if (act === 'fundDistribute') r = capMafundDistribute();
      else if (act === 'fundLiquidate') r = capMafundLiquidate();
      if (r && !r.ok) {
        var msg = body.querySelector('#capPrepMsg');
        if (msg) { msg.textContent = r.reason || '这一步没走成'; msg.style.color = '#FF9D9D'; }
        if (typeof toastMsg === 'function') toastMsg(r.reason || '这一步没走成');
        return;
      }
      if (el) capCapitalHome(el, B, d);
    });
  });
}
/* v2.43 入口注册（独立守卫，同 v2.31 上市筹备注册写法） */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.capIrOverview) {
      GAME.sel.capIrOverview = capIrOverview;
      GAME.sel.capEsopOverview = capEsopOverview;
      GAME.sel.capMafundOverview = capMafundOverview;
      GAME.sel.capListingPrepOverview = capListingPrepOverview;
    }
    if (GAME.mut && GAME.mut.capital && !GAME.mut.capital.irStart) {
      GAME.mut.capital.irStart = capIrStart;
      GAME.mut.capital.esopSetupPool = capEsopSetupPool;
      GAME.mut.capital.esopGrant = capEsopGrant;
      GAME.mut.capital.esopExercise = capEsopExercise;
      GAME.mut.capital.esopReclaimLeavers = capEsopReclaimLeavers;
      GAME.mut.capital.mafundSetup = capMafundSetup;
      GAME.mut.capital.mafundScreen = capMafundScreen;
      GAME.mut.capital.mafundInvest = capMafundInvest;
      GAME.mut.capital.mafundExit = capMafundExit;
      GAME.mut.capital.mafundDistribute = capMafundDistribute;
      GAME.mut.capital.mafundLiquidate = capMafundLiquidate;
    }
  }
} catch (e) {}
CAP_READY = true; // 本文件全部执行完（常量与函数都已赋值），守卫只认它（同 DELIV_READY 教训）
