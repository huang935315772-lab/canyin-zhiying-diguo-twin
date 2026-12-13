/* ================= 银行与金融体系 · 一期（sandbox/bank/bank.js） =================
 * 依据：sandbox/BANK-DESIGN.md（含开头动态利率修订说明），选择题一律用稿中推荐值；
 * 信用事实层接口依据 sandbox/CREDIT-DESIGN.md §13（换源不换公式）。
 *
 * 一期范围（BANK 稿 §12）：15 家银行画像与每日动态报价、基本户选行/换行、
 * 活期计息 + 定期/通知存款、三产品（信用/经营/抵押）选行报价贷款（审批天数、
 * 按日计息、提前还款、固定/浮动签约锁定）、并购贷款（v2.26：额度≤对价 50%、
 * 3–5 年、5 年期 LPR + 信用/抵押加点、签约锁定、按季还本进同一贷款台账）、
 * 信用分雏形（展示 + 影响报价与额度）、
 * 财务中心「银行与融资」渲染函数。LPR 一期保持开局值（宏观评估引擎二期）；
 * 供应链金融、工资代发联动、收单结算、理财均不在一期，只留 typeof 守卫接口。
 *
 * 红线（BANK 稿 §1/§2.3）：现有 op385 经营贷与 ¥180 万旧贷的金额、利率、计息、
 * 借还入口一行不碰；本模块从不调用 borrowOp385 / accrueOp385Interest，
 * 也不改 money.loans。GAME_LOAN 恒等式按 §2.2 扩展：
 *   GAME_LOAN = 1,800,000 + Σ op385.balance + Σ bankLoans.balance(active/overdue)
 *   公司总资金 = money.cash + Σ deposits.principal(active)
 * 新银行贷款计息只读合同自己的 rate 字段，与 op385 同构、只动一次（§2.2/§6.5）。
 *
 * 数据：唯一来源 GAME.state.bank（懒种子，模式同 delivery.js 的 delivState）；
 * 存档由 save.js 整仓序列化自动带上，恢复行见 BANK-SPLICE.md。
 * 日推进：本模块自订 GAME.on('time')，内部按 day 去重（不改 SIM，见契约第 4 条）。
 * 写钱：现金进出走 GAME.mut.money.spend/earn；放款走 GAME.mut.money.borrow
 * （与 op385 同规矩：债务与现金同额同动、只动一次，金额按万元口径）；
 * 银行贷款余额与债务总额的同步增减在本模块 mut.bank.* 内与现金同一步完成。
 * 界面文案只写游戏世界里的事；玩家可见文案不用行话（利率只写「今日报价/较昨日」）。
 * 参数区位置：本文件头注释之后即 BANK_PARAMS 参数区，可调数值集中于此。
 */
var BANK_READY = false;

/* ================= 参数区 BANK_PARAMS（函数内不散写魔法数） =================
 * 每项注释设计稿出处。bp = 万分之一（1bp = 0.01%），利率内部一律用小数。 */
var BANK_PARAMS = {
  /* LPR 开局初始值（BANK 稿 §13 拍板 5 推荐值 / §6.1）：1 年期 3.00%、5 年期 3.50%，
   * 只是开局值；一期不做季度宏观评估（二期），故一期 LPR 保持此值。 */
  lprY1: 0.0300, lprY5: 0.0350,
  startDay: 214,               // 开局锚点天（BANK 稿 §2.1 lpr.sinceDay / CREDIT 稿保护期起点）
  defaultMainBankId: 'icbc',   // 开局基本户默认行（BANK 稿 §13 拍板 1 推荐：工商银行）
  creditInitScore: 72,         // 信用初始分（BANK 稿 §5.1 / §13 拍板 4 推荐：72 分 A 级）
  oldLoanAmount: 1800000,      // 开局旧贷（BANK 稿 §1/§2.2：不在 op385 台账内，只读不改）

  /* 15 家银行画像（BANK 稿 §3）：只定加点风格与波动性格，不定死价。
   * cap=综合授信上限（元，§3/§4.4：工行 ¥2,000 万、中行 ¥1,200 万、交行 ¥1,000 万、
   * 邮储单笔 ¥200 万、农商行 ¥300 万为稿中明示；其余为一期参数化取值，集中于此可调）。
   * approveDays=审批天数（§3 各行区间取中值，实际按区间下限+信用绿色通道调整）。
   * loanAdjBp=该行贷款报价的风格偏移（bp，正贵负便宜）；depAdjBp=存款牌价风格偏移。
   * hungerSens/quotaSens=对揽储压力/额度松紧的敏感度（§3 波动性格、§6.2）；
   * noticeSpreadBp=通知存款相对活期的利差（§4.2：开局参考 +35~65bp，按行风格取值）。
   * term1yBaseBp/wealthBaseBp=该行 1 年定期与理财预期年化的风格基准（相对引擎基准的偏移）。
   * penaltyMult=逾期罚息倍数（§5.3：一般 ×1.5，平安 ×1.8）。minCredit=信用贷门槛（§3/§4.3）。 */
  banks: [
    { id: 'icbc',  name: '工商银行',     cap: 20000000, approveDays: 4, loanAdjBp: 20,  depAdjBp: 0,   hungerSens: 0.15, quotaSens: 0.6, noticeSpreadBp: 40, term1yAdjBp: 0,   wealthAdjBp: -10, demandBaseBp: 15, penaltyMult: 1.5, minCredit: 60, trait: '额度大，价格稳，审批偏慢' },
    { id: 'ccb',   name: '建设银行',     cap: 15000000, approveDays: 4, loanAdjBp: 10,  depAdjBp: 0,   hungerSens: 0.3,  quotaSens: 0.7, noticeSpreadBp: 42, term1yAdjBp: 0,   wealthAdjBp: -5,  demandBaseBp: 15, penaltyMult: 1.5, minCredit: 65, mortgageAdjBp: -25, trait: '抵押类便宜，信用类门槛高' },
    { id: 'boc',   name: '中国银行',     cap: 12000000, approveDays: 3, loanAdjBp: 5,   depAdjBp: 0,   hungerSens: 0.2,  quotaSens: 0.5, noticeSpreadBp: 40, term1yAdjBp: 0,   wealthAdjBp: 0,   demandBaseBp: 14, penaltyMult: 1.5, minCredit: 60, trait: '价格稳，进口结汇费率低' },
    { id: 'abc',   name: '农业银行',     cap: 10000000, approveDays: 3, loanAdjBp: 5,   depAdjBp: 2,   hungerSens: 0.5,  quotaSens: 0.7, noticeSpreadBp: 45, term1yAdjBp: 2,   wealthAdjBp: -10, demandBaseBp: 15, penaltyMult: 1.5, minCredit: 58, trait: '食材供应链往来更积极' },
    { id: 'cmb',   name: '招商银行',     cap: 9000000,  approveDays: 2, loanAdjBp: 35,  depAdjBp: 12,  hungerSens: 0.7,  quotaSens: 0.9, noticeSpreadBp: 55, term1yAdjBp: 10,  wealthAdjBp: 25,  demandBaseBp: 18, penaltyMult: 1.5, minCredit: 70, trait: '存款与理财给价大方，贷款贵且挑客户' },
    { id: 'bcom',  name: '交通银行',     cap: 10000000, approveDays: 2, loanAdjBp: 10,  depAdjBp: 2,   hungerSens: 0.5,  quotaSens: 0.7, noticeSpreadBp: 45, term1yAdjBp: 2,   wealthAdjBp: 0,   demandBaseBp: 15, penaltyMult: 1.5, minCredit: 60, trait: '各项居中，没有明显短板' },
    { id: 'cib',   name: '兴业银行',     cap: 9000000,  approveDays: 2, loanAdjBp: 15,  depAdjBp: 10,  hungerSens: 0.9,  quotaSens: 0.8, noticeSpreadBp: 55, term1yAdjBp: 12,  wealthAdjBp: 30,  demandBaseBp: 17, penaltyMult: 1.5, minCredit: 60, trait: '理财给价积极，季末揽储明显' },
    { id: 'spdb',  name: '浦发银行',     cap: 9000000,  approveDays: 2, loanAdjBp: 18,  depAdjBp: 4,   hungerSens: 0.6,  quotaSens: 0.7, noticeSpreadBp: 48, term1yAdjBp: 4,   wealthAdjBp: 5,   demandBaseBp: 16, penaltyMult: 1.5, minCredit: 58, trait: '对成长型企业友好，给量不压价' },
    { id: 'citic', name: '中信银行',     cap: 10000000, approveDays: 2, loanAdjBp: 22,  depAdjBp: 2,   hungerSens: 0.35, quotaSens: 0.6, noticeSpreadBp: 44, term1yAdjBp: 2,   wealthAdjBp: 0,   demandBaseBp: 15, penaltyMult: 1.5, minCredit: 60, trait: '大额流贷可靠，不随短期行情改口' },
    { id: 'cmbc',  name: '民生银行',     cap: 8000000,  approveDays: 1, loanAdjBp: 45,  depAdjBp: 6,   hungerSens: 0.8,  quotaSens: 1.0, noticeSpreadBp: 52, term1yAdjBp: 6,   wealthAdjBp: 10,  demandBaseBp: 16, penaltyMult: 1.5, minCredit: 55, trait: '门槛低，批得快，价格贵' },
    { id: 'pab',   name: '平安银行',     cap: 8000000,  approveDays: 1, loanAdjBp: 70,  depAdjBp: 4,   hungerSens: 1.0,  quotaSens: 1.2, noticeSpreadBp: 50, term1yAdjBp: 4,   wealthAdjBp: 8,   demandBaseBp: 16, penaltyMult: 1.8, minCredit: 55, trait: '放款快，价格偏高' },
    { id: 'ceb',   name: '光大银行',     cap: 8000000,  approveDays: 2, loanAdjBp: 15,  depAdjBp: 6,   hungerSens: 0.4,  quotaSens: 0.6, noticeSpreadBp: 50, term1yAdjBp: 8,   wealthAdjBp: 15,  demandBaseBp: 16, penaltyMult: 1.5, minCredit: 60, trait: '理财稳健，贷款产品线较薄' },
    { id: 'psbc',  name: '邮储银行',     cap: 5000000,  approveDays: 2, loanAdjBp: -10, depAdjBp: 0,   hungerSens: 0.25, quotaSens: 0.5, noticeSpreadBp: 38, term1yAdjBp: -2,  wealthAdjBp: -8,  demandBaseBp: 13, penaltyMult: 1.5, minCredit: 55, singleCap: 2000000, trait: '普惠小微价格低，单笔上限 ¥200 万' },
    { id: 'gzcb',  name: '广州银行',     cap: 6000000,  approveDays: 1, loanAdjBp: -12, depAdjBp: 6,   hungerSens: 0.7,  quotaSens: 0.8, noticeSpreadBp: 52, term1yAdjBp: 6,   wealthAdjBp: 5,   demandBaseBp: 17, penaltyMult: 1.5, minCredit: 55, trait: '本地餐饮专项价格低，批得快' },
    { id: 'gzrcb', name: '广州农商行',   cap: 3000000,  approveDays: 1, loanAdjBp: -8,  depAdjBp: 16,  hungerSens: 1.2,  quotaSens: 1.0, noticeSpreadBp: 65, term1yAdjBp: 18,  wealthAdjBp: 12,  demandBaseBp: 20, penaltyMult: 1.5, minCredit: 50, trait: '存款给价高，额度上限小' },
  ],

  /* 贷款产品（BANK 稿 §4.3）：baseSpreadBp=产品基准（相对 1 年期 LPR）；
   * lineRatio=占授信比例；maxDays=最长期限。抵押贷另有抵押率（§4.3：评估值 ×60%）。 */
  products: {
    credit:   { name: '信用贷款', baseSpreadBp: 150, lineRatio: 0.30, maxDays: 365 },
    op:       { name: '经营贷款', baseSpreadBp: 60,  lineRatio: 0.60, maxDays: 730 },
    mortgage: { name: '抵押贷款', baseSpreadBp: 25,  lineRatio: 1.00, maxDays: 1095, collateralRatio: 0.60 },
    /* 并购贷款（ACQUIRE-DESIGN §7，v2.26）：额度 ≤ 对价 50%（监管六成取五成）、
     * 期限 3–5 年；报价 = 5 年期 LPR + 产品基准 85bp + 银行状态 + 信用调整，
     * 有足额抵押（评估值 ×60% 覆盖贷款额）再减 15bp；签约锁定，浮动按季跟
     * 5 年期 LPR 重定价。还款按季等额还本，利息照台账按日计息口径。 */
    acq:      { name: '并购贷款', baseSpreadBp: 85,  lineRatio: 1.00, maxDays: 1825, minYears: 3, maxYears: 5,
                priceCapRatio: 0.50, collateralRatio: 0.60, collateralAdjBp: -15, instIntervalDays: 90 },
  },
  lowCreditChannels: ['cmbc', 'pab', 'gzrcb'], // 信用 <55 时仍可申请的行（§4.3/§5.2）

  /* 信用变现档位（BANK 稿 §5.2）：利率调整 bp + 授信系数，四档 */
  creditTiers: [
    { min: 85, adjBp: -30, coeff: 1.5, label: 'AAA' },
    { min: 75, adjBp: 0,   coeff: 1.0, label: 'AA' },
    { min: 65, adjBp: 0,   coeff: 1.0, label: 'A' },
    { min: 55, adjBp: 60,  coeff: 0.6, label: 'BBB' },
    { min: 45, adjBp: 120, coeff: 0.3, label: 'BB' },
    { min: 0,  adjBp: 120, coeff: 0.3, label: 'B' },
  ],
  gradeBands: [[85, 'AAA'], [75, 'AA'], [65, 'A'], [55, 'BBB'], [45, 'BB'], [0, 'B']], // §5.1 评级带
  /* 信用分因子权重（§5.1）：还款 40% / 纳税 25% / 流水沉淀 20% / 经营规模 15% */
  creditWeights: { repay: 0.40, tax: 0.25, flow: 0.20, scale: 0.15 },
  creditRiseCapPer30d: 2,      // 信用慢涨：月均涨幅封顶 +2（§5.2/§10）
  overdueScoreHit: 8,          // 单次逾期扣分（§5.3：−8）
  rollScoreHit: 2,             // 每次利息滚本扣分（§5.1：−2，与 credit 事实口径一致）
  taxOverdueHit: 4,            // 纳税逾期每期扣分量级（§5.1：逾期 −4、滞纳金再 −2，雏形合并计）
  inquiryTightenCount: 3,      // 近 30 天硬查询 ≥3 次起收紧（CREDIT 稿 §3.5/§16-⑤ 推荐值）
  inquiryAdjBp: 20,            // 硬查询扎堆时报价上浮一档（CREDIT 稿 §3.5：一档，一期参数化 20bp）
  inquiryApproveAddDays: 1,    // 硬查询扎堆时审批 +1 天（CREDIT 稿 §3.5）

  /* 存款（BANK 稿 §4.1/§4.2）：活期牌价量级 0.10%–0.20%（demandBaseBp 按行在画像里）；
   * 定期期限利差（相对该行 1 年期牌价，bp）与 1 年期引擎基准。 */
  term1yBaseBp: 105,           // 1 年定期引擎基准（开局参考 0.90%–1.25% 的中枢，§4.2）
  termTenorAdjBp: { 90: -35, 180: -18, 365: 0, 730: 22, 1095: 50 }, // 3月/6月/1年/2年/3年（§4.2：3 年约 1.25%–1.70%）
  wealthBaseBp: 195,           // 理财预期年化引擎基准（开局参考 1.60%–2.30%，§4.2；一期只报价不售卖，三期启用）
  noticeDays: 7,               // 7 天通知存款滚动周期（§4.2）
  demandSettleDays: 30,        // 活期每 30 天结息一次（§4.1）

  /* 利率引擎闸门（BANK 稿 §6.3/§10）：状态偏移与揽储上浮硬上限、单日变动钳制 */
  spreadAdjMinBp: -40, spreadAdjMaxBp: 80,
  hungerDepUpMaxBp: 40,        // 揽储存款上浮 ≤ +40bp
  dailyMoveMaxBp: 8,           // 单行单产品单日变动 ≤ ±8bp（LPR 生效日除外，一期 LPR 不动）
  relDiscountMaxBp: 20,        // 关系优惠最高 −20bp（§6.2）
  stateSmooth: 0.25,           // 状态量按日向目标靠拢的平滑系数（§6.3，定死）
  noiseBp: 3,                  // 每日报价的确定性微扰幅度（种子现算，同日同值，§6.3/§6.6）

  debtRatioMax: 0.65,          // 全公司负债率 >65% 停止新增贷款（§4.4/§10）
  storeAssetBookYuan: 250000,  // 负债率闸门的门店资产代理值（元/店）：游戏无资产负债表（VALUATION 稿审查），一期仅作闸门代理、非估值口径，待协调员确认
  mortgageEarlyFeeRate: 0.005, // 抵押贷 1 年内提前还款收 0.5%（§4.3）
  repriceCycleDays: 90,        // 浮动合同按季重定价（§6.5：签约日所在季度对应日滚动，一期以 90 天近似）
  greenChannelMinScore: 85,    // 信用 ≥85 审批 −1 天（§5.2）
  fundStaffDepositBonusBp: 5,  // 资金专员满编：存款牌价 +5bp（§8.1；一期以员工名册守卫判定）
  eventsCap: 100,              // 信用事件流水上限（§2.1）
  ledgerCap: 300,              // 银行流水上限（一期参数化）
  marketSeedBase: 20261204,    // 行情种子基数（§6.6：与 SIM 同源的确定性口径，一期以固定种子+天数现算）
};

/* ================= 小工具（确定性、守卫） ================= */
function _bankClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _bankHash(s) { s = String(s == null ? '' : s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h | 0); }
function _bankRng(seed) { var a = (seed >>> 0) || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function _bankDay() {
  /* 日推进补跑期间（bankDailyTick 逐日循环）以正在处理的那一天为准：
   * 否则快进时放款/结息会记到最终日而非各自的发生日，快进与逐日推进结果不一致。 */
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.bank && typeof GAME.state.bank._processingDay === 'number') return GAME.state.bank._processingDay; } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number') return SIM.day; } catch (e) {}
  return BANK_PARAMS.startDay;
}
function _bankDate(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 11, 3 + (day - 214));
}
function _bankMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function _bankPct(rate, digits) { return (rate * 100).toFixed(digits == null ? 2 : digits) + '%'; }
function _bankEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function bankById(bankId) {
  for (var i = 0; i < BANK_PARAMS.banks.length; i++) if (BANK_PARAMS.banks[i].id === bankId) return BANK_PARAMS.banks[i];
  return null;
}
function bankProduct(kind) { return BANK_PARAMS.products[kind] || null; }

/* ================= 状态：GAME.state.bank 懒种子（同 delivery 模式） ================= */
function bankSeedState() {
  var day = _bankDay();
  var st = {
    lpr: { y1: BANK_PARAMS.lprY1, y5: BANK_PARAMS.lprY5, sinceDay: day, signal: null },
    market: { day: 0, seed: 0, quotes: {}, prevQuotes: {} },
    bankState: {},
    credit: { score: BANK_PARAMS.creditInitScore, grade: 'A', lastCalcDay: 0, events: [], _riseAnchorDay: day, _riseGranted: 0 },
    mainBankId: BANK_PARAMS.defaultMainBankId,
    accounts: [{ id: 'acct-basic-' + BANK_PARAMS.defaultMainBankId, bankId: BANK_PARAMS.defaultMainBankId, type: 'basic', openDay: day }],
    deposits: [],
    bankLoans: [],
    applications: [],          // 贷款申请（一期补充字段）：{id,bankId,kind,amount,rateType,termDays,collateralValue,rate,spread,applyDay,approveDay,status}
    payrollBankId: null,
    acquireBankId: null,
    rel: {},
    ledger: [],                // 银行流水：{day,kind,text,amount?}（计息/结息/到期/重定价/逾期，只追加）
    demand: { lastDay: day, lastSettleDay: day, accrued: 0 }, // 活期计息进度（§4.1 按日计息、30 天结息）
    seq: 0,
    _lastDailyDay: day - 1,    // 日推进去重（本模块自订阅口径，见 BANK-SPLICE.md）
  };
  st.rel[st.mainBankId] = { sinceDay: day, volume: 0, deals: 0 };
  return st;
}
function bankStateData() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.bank : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object') {
    st = bankSeedState();
    try { GAME.state.bank = st; } catch (e) {}
  }
  /* 旧档缺省补齐（BANK 稿 §11）：逐字段兜底，不覆盖已有数据 */
  var day = _bankDay();
  if (!st.lpr) st.lpr = { y1: BANK_PARAMS.lprY1, y5: BANK_PARAMS.lprY5, sinceDay: day, signal: null };
  if (!st.market) st.market = { day: 0, seed: 0, quotes: {}, prevQuotes: {} };
  if (!st.market.quotes) st.market.quotes = {};
  if (!st.market.prevQuotes) st.market.prevQuotes = {};
  if (!st.bankState) st.bankState = {};
  if (!st.credit) st.credit = { score: BANK_PARAMS.creditInitScore, grade: 'A', lastCalcDay: 0, events: [] };
  if (!st.accounts) st.accounts = [];
  if (!st.deposits) st.deposits = [];
  if (!st.bankLoans) st.bankLoans = [];
  if (!st.applications) st.applications = [];
  if (!st.rel) st.rel = {};
  if (!st.ledger) st.ledger = [];
  if (!st.demand) st.demand = { lastDay: day, lastSettleDay: day, accrued: 0 };
  if (typeof st.seq !== 'number') st.seq = 0;
  if (!st.mainBankId || !bankById(st.mainBankId)) st.mainBankId = BANK_PARAMS.defaultMainBankId;
  if (!st.accounts.length) st.accounts.push({ id: 'acct-basic-' + st.mainBankId, bankId: st.mainBankId, type: 'basic', openDay: day });
  if (!st.rel[st.mainBankId]) st.rel[st.mainBankId] = { sinceDay: day, volume: 0, deals: 0 };
  if (typeof st._lastDailyDay !== 'number') st._lastDailyDay = day - 1;
  return st;
}
/* 兼容命名：任务书与稿中称 bstate()/bankState 域，此为同一懒种子的别名入口 */
function bankSeed() { return bankStateData(); }
function _bankLedger(st, kind, text, amount) {
  st.ledger.push({ day: _bankDay(), kind: kind, text: text, amount: (typeof amount === 'number') ? amount : null });
  if (st.ledger.length > BANK_PARAMS.ledgerCap) st.ledger.splice(0, st.ledger.length - BANK_PARAMS.ledgerCap);
}
function _bankRel(st, bankId) {
  if (!st.rel[bankId]) st.rel[bankId] = { sinceDay: _bankDay(), volume: 0, deals: 0 };
  return st.rel[bankId];
}
function _bankEmit(type) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('bank', { type: type || 'update' }); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('money', { type: 'bank', cash: GAME.state.money.cash, loan: GAME.state.money.loan }); } catch (e) {}
}

/* ================= 信用：按 CREDIT 稿 §13 改读事实层（全部 typeof 守卫） =================
 * 消费清单（§13 为准）：GAME.sel.creditBankFeed() / GAME.sel.creditTaxGrade() /
 * GAME.mut.credit.noteInquiry(by, reason, hard)。
 * credit 模块缺席时降级：按 BANK 稿 §5.1 直读本地台账与 SIM.tax（守卫读取），
 * 再缺则只有开局初始分 72 的存量形象，不报错。银行分公式与权重不变（§5.1/§5.2）。 */
function bankCreditFeed() {
  var feed = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.creditBankFeed === 'function') feed = GAME.sel.creditBankFeed();
  } catch (e) { feed = null; }
  return feed;
}
function bankTaxGrade() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.creditTaxGrade === 'function') {
      var g = GAME.sel.creditTaxGrade();
      if (g) return String(g);
    }
  } catch (e) {}
  return null; // 缺席时纳税因子按本地 SIM.tax 历史推算，等级展示回 B（CREDIT 稿 §4.2 初始 B）
}
function bankNoteInquiry(bankId, hard) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.noteInquiry === 'function') {
      GAME.mut.credit.noteInquiry(bankId, '贷款审批', hard !== false);
      return true;
    }
  } catch (e) {}
  return false;
}
function _bankInquiries30d(feed) {
  if (!feed) return 0;
  var v = feed.inquiries30d;
  if (typeof v === 'number') return v;
  if (Array.isArray(v)) return v.length;
  if (v && typeof v === 'object') return v.count || v.hard || 0;
  return 0;
}
/* 四因子现算（§5.1）：repay/tax 优先读 creditBankFeed，缺席降级本地台账；
 * flow/scale 是银行自家经营数据（§13：留在银行侧，不动）。 */
function bankCreditFactors() {
  var st = bankStateData();
  var feed = bankCreditFeed();
  var day = _bankDay();
  /* 还款记录（40%）：滚本 −2/次的事件口径折算为 0–100 子分 */
  var rolls = 0, overdueCount = 0, overdueMaxDays = 0, closedCount = 0;
  if (feed && feed.repay) {
    var rp = feed.repay;
    rolls = rp.rolls || rp.rollCount || rp.capitalized || 0;
    overdueCount = rp.overdueCount || rp.overdues || 0;
    overdueMaxDays = rp.overdueMaxDays || rp.maxOverdueDays || 0;
    closedCount = rp.closedCount || rp.settled || 0;
  } else {
    (st.bankLoans || []).forEach(function (ln) {
      if (ln.status === 'overdue') { overdueCount++; overdueMaxDays = Math.max(overdueMaxDays, day - (ln.dueDay || day)); }
      if (ln.status === 'closed') closedCount++;
      rolls += ln._rolls || 0;
    });
  }
  /* 本模块自家贷款的逾期是银行眼皮底下的事实：credit 事实层在场时它只记自家台账，
   * 不含银行贷款，须与本地台账取大合并（不叠加，避免同一笔逾期双计），否则逾期不扣分。 */
  var localOverdue = 0, localOverdueMaxDays = 0;
  (st.bankLoans || []).forEach(function (ln) {
    if (ln.status === 'overdue') { localOverdue++; localOverdueMaxDays = Math.max(localOverdueMaxDays, day - (ln.dueDay || day)); }
  });
  overdueCount = Math.max(overdueCount, localOverdue);
  overdueMaxDays = Math.max(overdueMaxDays, localOverdueMaxDays);
  var repayScore = _bankClamp(100 - rolls * 6 - overdueCount * 18 - Math.min(20, overdueMaxDays * 0.5) + Math.min(9, closedCount * 3), 5, 100);
  /* 纳税记录（25%）：优先 feed.tax；缺席读 SIM.tax.history（守卫） */
  var taxOverdue = 0, taxLateFee = 0, taxPaid = 0;
  if (feed && feed.tax) {
    var tx = feed.tax;
    taxOverdue = tx.overdueCount || tx.overduePeriods || 0;
    taxLateFee = tx.lateFee || tx.lateFees || 0;
    taxPaid = tx.paidCount || tx.periods || 0;
  } else {
    try {
      if (typeof SIM !== 'undefined' && SIM && SIM.tax && Array.isArray(SIM.tax.history)) {
        SIM.tax.history.forEach(function (h) { taxPaid++; if ((h.lateFee || 0) > 0) { taxOverdue++; taxLateFee += h.lateFee || 0; } });
      }
      if (typeof SIM !== 'undefined' && SIM && SIM.tax && Array.isArray(SIM.tax.pendingReturns)) {
        SIM.tax.pendingReturns.forEach(function (r) { if (r.status === '逾期') taxOverdue++; });
      }
    } catch (e) {}
  }
  var taxScore = _bankClamp(92 - taxOverdue * 14 - Math.min(10, taxLateFee / 500) + Math.min(8, taxPaid * 1), 5, 100);
  if (!feed && !taxPaid && !taxOverdue) taxScore = 78; // 存量推定：已运营多年、无已知不良（CREDIT 稿 §10.3）
  /* 流水沉淀（20%）：基本户时长 + 存款沉淀 + 代发是否走基本户（银行自家数据） */
  var mainRel = st.rel[st.mainBankId] || { sinceDay: day, volume: 0 };
  var tenureDays = Math.max(0, day - (mainRel.sinceDay || day));
  var depositsTotal = bankTotalDeposits();
  var flowScore = _bankClamp(45 + Math.min(25, tenureDays * 0.15) + Math.min(20, depositsTotal / 20000) + (st.payrollBankId === st.mainBankId && st.payrollBankId ? 10 : 0) + Math.min(10, (mainRel.volume || 0) / 100000), 5, 100);
  /* 经营规模（15%）：门店数 + 开业天数（银行自家读数） */
  var storeTotal = 68;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeCount === 'function') storeTotal = GAME.sel.storeCount(); } catch (e) {}
  var scaleScore = _bankClamp(50 + Math.min(30, storeTotal * 0.35) + Math.min(20, (day - BANK_PARAMS.startDay) * 0.05 + 12), 5, 100);
  var w = BANK_PARAMS.creditWeights;
  var raw = Math.round(repayScore * w.repay + taxScore * w.tax + flowScore * w.flow + scaleScore * w.scale);
  return {
    raw: raw, repay: Math.round(repayScore), tax: Math.round(taxScore), flow: Math.round(flowScore), scale: Math.round(scaleScore),
    rolls: rolls, overdueCount: overdueCount, overdueMaxDays: overdueMaxDays, closedCount: closedCount,
    taxOverdue: taxOverdue, taxGrade: bankTaxGrade(), inquiries30d: _bankInquiries30d(feed), feedPresent: !!feed,
  };
}
function bankGradeOf(score) {
  for (var i = 0; i < BANK_PARAMS.gradeBands.length; i++) if (score >= BANK_PARAMS.gradeBands[i][0]) return BANK_PARAMS.gradeBands[i][1];
  return 'B';
}
function bankCreditTier(score) {
  for (var i = 0; i < BANK_PARAMS.creditTiers.length; i++) if (score >= BANK_PARAMS.creditTiers[i].min) return BANK_PARAMS.creditTiers[i];
  return BANK_PARAMS.creditTiers[BANK_PARAMS.creditTiers.length - 1];
}
/* 信用重算：慢涨急跌（§5.2/§10）——涨幅按 30 天 +2 封顶，跌幅即时生效；变化写 events */
function bankRecalcCredit(force) {
  var st = bankStateData();
  var day = _bankDay();
  if (!force && st.credit.lastCalcDay === day) return st.credit;
  var f = bankCreditFactors();
  var raw = f.raw;
  /* 逾期未结清的即时压分（§5.3 的分数后果归银行侧读数） */
  if (f.overdueCount > 0) raw -= BANK_PARAMS.overdueScoreHit;
  var prev = st.credit.score;
  var next = raw;
  if (raw > prev) {
    /* 慢涨口径：自锚点日起每满 30 天最多涨 2 分（累计额度，§5.2/§10），开局分不被首算冲高 */
    if (typeof st.credit._riseAnchorDay !== 'number') st.credit._riseAnchorDay = day;
    if (typeof st.credit._riseGranted !== 'number') st.credit._riseGranted = 0;
    var allowedTotal = Math.floor(Math.max(0, day - st.credit._riseAnchorDay) / 30) * BANK_PARAMS.creditRiseCapPer30d;
    var grant = Math.min(raw - prev, Math.max(0, allowedTotal - st.credit._riseGranted));
    next = prev + grant;
    st.credit._riseGranted += grant;
  }
  next = _bankClamp(Math.round(next), 0, 100);
  st.credit.score = next;
  st.credit.grade = bankGradeOf(next);
  st.credit.lastCalcDay = day;
  if (next !== prev) {
    st.credit.events.push({ day: day, delta: next - prev, why: next > prev ? '按期经营累积' : '银行下调了对公司的信用评价' });
    if (st.credit.events.length > BANK_PARAMS.eventsCap) st.credit.events.splice(0, st.credit.events.length - BANK_PARAMS.eventsCap);
  }
  st.credit.factors = f;
  return st.credit;
}
function bankCreditScore() { return bankRecalcCredit(false).score; }

/* ================= 派生总额（§2.2 恒等式 / §11 sel 口径，现算） ================= */
function bankCash() { try { return GAME.state.money.cash || 0; } catch (e) { return 0; } }
function bankTotalDeposits() {
  var st = bankStateData();
  return (st.deposits || []).reduce(function (n, d) { return n + (d.status === 'active' ? (d.principal || 0) : 0); }, 0);
}
function bankLoanBalance() {
  var st = bankStateData();
  return (st.bankLoans || []).reduce(function (n, ln) { return n + ((ln.status === 'active' || ln.status === 'overdue') ? (ln.balance || 0) : 0); }, 0);
}
function bankTotalFunds() { return bankCash() + bankTotalDeposits(); }
function bankDebtRatio() {
  var loan = 0;
  try { loan = GAME.state.money.loan || 0; } catch (e) { loan = BANK_PARAMS.oldLoanAmount + bankLoanBalance(); }
  var stores = 68;
  try { if (GAME.sel && typeof GAME.sel.storeCount === 'function') stores = GAME.sel.storeCount(); } catch (e) {}
  var assets = bankTotalFunds() + stores * BANK_PARAMS.storeAssetBookYuan;
  return assets > 0 ? loan / assets : 1;
}
function bankUsedLine(bankId) {
  var st = bankStateData();
  var used = 0;
  (st.bankLoans || []).forEach(function (ln) { if (ln.bankId === bankId && (ln.status === 'active' || ln.status === 'overdue')) used += ln.balance || 0; });
  (st.applications || []).forEach(function (a) { if (a.bankId === bankId && a.status === '审批中') used += a.amount || 0; });
  return used;
}
function bankFundSpecialistFull() {
  /* 资金专员满编判定（§8.1）：名册里「资金专员」在岗 ≥2 人（编制 2，见 wb.js fin 岗位表）。
   * 名册缺席或字段不符一律 false，不报错、不用假数。 */
  try {
    var list = (GAME.state.employees && GAME.state.employees.list) || null;
    if (!list) return false;
    var n = 0;
    list.forEach(function (e) { var p = e.pos || e.title || e.position || ''; if (String(p).indexOf('资金专员') >= 0) n++; });
    return n >= 2;
  } catch (e) { return false; }
}
function bankCreditLine(bankId) {
  var prof = bankById(bankId); if (!prof) return { line: 0, used: 0, left: 0, coeff: 0 };
  var st = bankStateData();
  var credit = bankRecalcCredit(false);
  var tier = bankCreditTier(credit.score);
  var rel = _bankRel(st, bankId);
  var relCoeff = 0.8 + Math.min(0.4, (rel.volume || 0) / 2500000); // 关系沉淀系数（§4.4，一期参数化）
  var bs = _bankBankState(st, bankId);
  var quotaFactor = 0.6 + 0.4 * (bs ? bs.quota : 0.5);
  var line = Math.round(prof.cap * tier.coeff * relCoeff * quotaFactor);
  if (prof.singleCap) line = Math.min(line, prof.singleCap * 4);
  var used = bankUsedLine(bankId);
  return { line: line, used: used, left: Math.max(0, line - used), coeff: tier.coeff, relCoeff: relCoeff, quotaFactor: quotaFactor };
}

/* ================= 利率引擎：银行状态（§6.2）+ 每日报价合成（§6.3） ================= */
function _bankBankState(st, bankId) {
  if (!st.bankState[bankId]) st.bankState[bankId] = { hunger: 0.3, quota: 0.6, spreadAdj: 0, lastSetDay: _bankDay() };
  return st.bankState[bankId];
}
/* 状态目标值：hunger 随季末/年末冲量与玩家存入回落；quota 随本行授信占用与 LPR 口径。
 * 敏感度按各行波动性格（§3/§6.2）。返回目标值，日推进时按平滑系数靠拢，不跳变。 */
function _bankStateTargets(st, bankId, day) {
  var prof = bankById(bankId);
  var dt = _bankDate(day);
  var month = dt.getMonth() + 1, dom = dt.getDate();
  var quarterEnd = (month % 3 === 0);
  var seasonPush = quarterEnd ? Math.max(0, (dom - 10) / 20) : (month === 12 ? Math.max(0, (dom - 10) / 20) * 0.8 : 0.08);
  var myDeposits = (st.deposits || []).reduce(function (n, d) { return n + (d.bankId === bankId && d.status === 'active' ? (d.principal || 0) : 0); }, 0);
  var hungerT = _bankClamp(0.25 + seasonPush * 0.75 * prof.hungerSens - Math.min(0.35, myDeposits / 3000000), 0, 1);
  var lineInfo = null;
  var usedRatio = 0;
  try { lineInfo = bankCreditLine(bankId); usedRatio = lineInfo.line > 0 ? lineInfo.used / lineInfo.line : 0; } catch (e) {}
  var quotaT = _bankClamp(0.85 - usedRatio * 0.9, 0.05, 1);
  return { hunger: hungerT, quota: quotaT };
}
function _bankEvolveState(st, day) {
  BANK_PARAMS.banks.forEach(function (prof) {
    var bs = _bankBankState(st, prof.id);
    var last = bs.lastSetDay || day;
    var steps = Math.min(31, Math.max(0, day - last));
    if (steps <= 0) { bs.lastSetDay = day; return; }
    var tg = _bankStateTargets(st, prof.id, day);
    for (var i = 0; i < steps; i++) {
      bs.hunger += (tg.hunger - bs.hunger) * BANK_PARAMS.stateSmooth;
      bs.quota += (tg.quota - bs.quota) * BANK_PARAMS.stateSmooth;
    }
    bs.lastSetDay = day;
    /* 状态加点偏移（§6.2 合成，§10 钳制 −40~+80bp）：揽储高→贷款收窄抢资产；
     * 额度紧→贷款上行；关系深→专属优惠（最高 −20bp，§6.2）。 */
    var rel = _bankRel(st, prof.id);
    var relBp = -Math.min(BANK_PARAMS.relDiscountMaxBp, (rel.volume || 0) / 125000);
    var adj = prof.loanAdjBp
      - bs.hunger * 22 * prof.hungerSens
      + (1 - bs.quota) * 42 * prof.quotaSens
      + relBp;
    bs.spreadAdj = Math.round(_bankClamp(adj, BANK_PARAMS.spreadAdjMinBp, BANK_PARAMS.spreadAdjMaxBp));
    bs.relBp = Math.round(relBp);
  });
}
/* 单行当日原始报价（未做日变动钳制）：报价 = LPR + 产品基准 + 银行状态 + 信用调整（§6） */
function _bankRawQuote(st, prof, day, credit) {
  var bs = _bankBankState(st, prof.id);
  var tier = bankCreditTier(credit.score);
  var feed = bankCreditFeed();
  var inq = _bankInquiries30d(feed);
  var inqBp = inq >= BANK_PARAMS.inquiryTightenCount ? BANK_PARAMS.inquiryAdjBp : 0;
  var spreadBp = bs.spreadAdj + tier.adjBp + inqBp;
  var lpr = st.lpr.y1;
  var hungerUp = Math.min(BANK_PARAMS.hungerDepUpMaxBp, bs.hunger * BANK_PARAMS.hungerDepUpMaxBp * prof.hungerSens);
  var staffBp = bankFundSpecialistFull() ? BANK_PARAMS.fundStaffDepositBonusBp : 0;
  var depDemandBp = Math.max(5, prof.demandBaseBp + prof.depAdjBp * 0.5 + hungerUp * 0.4 + staffBp);
  var term1yBp = BANK_PARAMS.term1yBaseBp + prof.term1yAdjBp + hungerUp + staffBp;
  var q = {
    bankId: prof.id, day: day,
    depDemand: depDemandBp / 10000,
    depNotice: (depDemandBp + prof.noticeSpreadBp + hungerUp * 0.3) / 10000,
    depTerm1y: term1yBp / 10000,
    wealth: (BANK_PARAMS.wealthBaseBp + prof.wealthAdjBp + hungerUp * 0.5) / 10000,
    loanCredit: lpr + (BANK_PARAMS.products.credit.baseSpreadBp + spreadBp + (prof.id === 'ccb' ? 25 : 0)) / 10000,
    loanOp: lpr + (BANK_PARAMS.products.op.baseSpreadBp + spreadBp) / 10000,
    loanMortgage: lpr + ((prof.mortgageAdjBp != null ? prof.mortgageAdjBp : BANK_PARAMS.products.mortgage.baseSpreadBp) + bs.spreadAdj * 0.7) / 10000,
    /* 并购贷挂 5 年期 LPR（期限 3–5 年，ACQUIRE 稿 §7）：基准 + 银行状态 + 信用调整 */
    loanAcq: st.lpr.y5 + (BANK_PARAMS.products.acq.baseSpreadBp + spreadBp) / 10000,
    quota: bs.quota, hunger: bs.hunger,
    quotaLabel: bs.quota >= 0.66 ? '额度充裕' : (bs.quota >= 0.38 ? '额度一般' : '额度偏紧'),
    dir: { depDemand: 0, depNotice: 0, depTerm1y: 0, wealth: 0, loanCredit: 0, loanOp: 0, loanMortgage: 0, loanAcq: 0 },
  };
  /* 抵押贷不吃信用调整（§4.3 表：抵押公式无信用调整项）；下限保护：不低于 LPR+0（§10 不压穿） */
  q.loanCredit = Math.max(lpr, q.loanCredit);
  q.loanOp = Math.max(lpr + 0.001, q.loanOp);
  q.loanMortgage = Math.max(lpr, q.loanMortgage);
  q.loanAcq = Math.max(st.lpr.y5, q.loanAcq);
  return q;
}
var _BANK_RATE_FIELDS = ['depDemand', 'depNotice', 'depTerm1y', 'wealth', 'loanCredit', 'loanOp', 'loanMortgage', 'loanAcq'];
/* 二期 · 危机加点（CRISIS-DESIGN §7.3，未上市咬合）：重大危机（3 级及以上）
 * 进行中时，新增借款报价加点；只读危机状态（GAME.sel.crisisActive 的重大标记），
 * 不改银行公式；加点不走日变动钳制，危机平息即解除。危机域未加载时为 0。 */
function bankCrisisSurchargeBp() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.crisisActive === 'function') {
      var list = GAME.sel.crisisActive() || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].level >= 3) {
          if (typeof GAME.sel.crisisBankSurchargeBp === 'function') return GAME.sel.crisisBankSurchargeBp();
          return 50;
        }
      }
    }
  } catch (e) {}
  return 0;
}
/* 每日行情重算（§6.3）：同日同值；对昨日快照做 ±8bp 钳制并算涨跌方向；只写 market，不碰合同 */
function bankRefreshQuotes(day, force) {
  var st = bankStateData();
  day = (typeof day === 'number') ? day : _bankDay();
  if (!force && st.market.day === day && st.market.quotes && st.market.quotes[st.mainBankId]) return st.market.quotes;
  _bankEvolveState(st, day);
  var credit = bankRecalcCredit(false);
  var prev = (st.market.day === day) ? st.market.prevQuotes : st.market.quotes;
  var quotes = {};
  BANK_PARAMS.banks.forEach(function (prof) {
    var raw = _bankRawQuote(st, prof, day, credit);
    var rng = _bankRng(BANK_PARAMS.marketSeedBase + day * 131 + _bankHash(prof.id));
    var noise = (rng() * 2 - 1) * BANK_PARAMS.noiseBp / 10000;
    var pq = prev && prev[prof.id] ? prev[prof.id] : null;
    _BANK_RATE_FIELDS.forEach(function (f) {
      var v = raw[f] + (f.indexOf('loan') === 0 ? noise : noise * 0.6);
      if (pq && typeof pq[f] === 'number') {
        var maxMove = BANK_PARAMS.dailyMoveMaxBp / 10000;
        v = _bankClamp(v, pq[f] - maxMove, pq[f] + maxMove);
      }
      /* 报价下限在噪声与日变动钳制之后再兜一次（§10：贷款报价不压穿 LPR 下限，
       * 与 _bankRawQuote 的下限口径一致），否则微扰能把抵押报价带到 LPR 之下 */
      if (f === 'loanCredit' || f === 'loanMortgage') v = Math.max(v, st.lpr.y1);
      if (f === 'loanOp') v = Math.max(v, st.lpr.y1 + 0.001);
      if (f === 'loanAcq') v = Math.max(v, st.lpr.y5);
      if (pq && typeof pq[f] === 'number') raw.dir[f] = Math.round((v - pq[f]) * 10000); // bp，较昨日
      raw[f] = Math.round(v * 10000) / 10000;
    });
    /* 危机进行中：新增借款（信用贷 / 经营贷 / 并购贷）报价加点，不走日变动钳制，危机平息即解除 */
    var _crisisBp = bankCrisisSurchargeBp();
    if (_crisisBp > 0) {
      ['loanCredit', 'loanOp', 'loanAcq'].forEach(function (f) {
        raw[f] = Math.round((raw[f] + _crisisBp / 10000) * 10000) / 10000;
        if (pq && typeof pq[f] === 'number') raw.dir[f] = Math.round((raw[f] - pq[f]) * 10000);
      });
      raw.crisisBp = _crisisBp;
    }
    quotes[prof.id] = raw;
  });
  if (st.market.day !== day) st.market.prevQuotes = st.market.quotes || {};
  st.market.quotes = quotes;
  st.market.day = day;
  st.market.seed = BANK_PARAMS.marketSeedBase + day;
  return quotes;
}
function bankQuotes() { return bankRefreshQuotes(_bankDay(), false); }
function bankQuoteOf(bankId) { var q = bankQuotes(); return q[bankId] || null; }
/* 某产品在某行的今日报价（贷款申请与比价共用） */
function bankLoanQuote(bankId, kind) {
  var q = bankQuoteOf(bankId); if (!q) return null;
  if (kind === 'credit') return q.loanCredit;
  if (kind === 'mortgage') return q.loanMortgage;
  if (kind === 'acq') return q.loanAcq;
  return q.loanOp;
}
/* 并购贷报价与可批额度（ACQUIRE 稿 §7）：额度顶 = 对价 50%（向下取整到万，
 * 与放款按万口径对齐，放款不会冲过顶）；有抵押物评估值时再受评估值 ×60%
 * 约束，足额抵押报价减 15bp。priceYuan 缺省时只给报价不给额度顶。 */
function bankAcqQuote(bankId, opts) {
  opts = opts || {};
  var prof = bankById(bankId); if (!prof) return null;
  var st = bankStateData();
  var prod = BANK_PARAMS.products.acq;
  var amount = Math.floor((+opts.amount || 0) / 10000) * 10000;
  var priceYuan = Math.round(+opts.priceYuan || 0);
  var collateralValue = Math.round(+opts.collateralValue || 0);
  var capByPrice = priceYuan > 0 ? Math.floor(priceYuan * prod.priceCapRatio / 10000) * 10000 : null;
  var capByCollateral = collateralValue > 0 ? Math.floor(collateralValue * prod.collateralRatio / 10000) * 10000 : null;
  var line = bankCreditLine(bankId);
  var cap = line.left;
  if (capByPrice != null) cap = Math.min(cap, capByPrice);
  if (capByCollateral != null) cap = Math.min(cap, capByCollateral);
  if (prof.singleCap) cap = Math.min(cap, prof.singleCap);
  var baseRate = bankLoanQuote(bankId, 'acq');
  var collateralCovered = collateralValue > 0 && amount > 0 && collateralValue * prod.collateralRatio >= amount;
  var rate = Math.round((baseRate + (collateralCovered ? prod.collateralAdjBp / 10000 : 0)) * 10000) / 10000;
  rate = Math.max(st.lpr.y5, rate);
  return {
    bankId: bankId, bankName: prof.name, rate: rate, baseRate: baseRate,
    lprY5: st.lpr.y5, spreadBp: Math.round((rate - st.lpr.y5) * 10000),
    collateralCovered: collateralCovered, cap: Math.max(0, Math.floor(cap / 10000) * 10000),
    capByPrice: capByPrice, capByCollateral: capByCollateral, lineLeft: line.left,
    approveDays: prof.approveDays,
  };
}
/* 定期牌价（按期限）：以该行 1 年期牌价 + 期限利差合成，存入日锁定（§4.2/§6.5） */
function bankTermRate(bankId, termDays) {
  var q = bankQuoteOf(bankId); if (!q) return 0;
  var adj = BANK_PARAMS.termTenorAdjBp[termDays];
  if (adj == null) { // 非标准期限：就近取档
    var keys = [90, 180, 365, 730, 1095], best = 365, bd = 1e9;
    keys.forEach(function (k) { var d = Math.abs(k - termDays); if (d < bd) { bd = d; best = k; } });
    adj = BANK_PARAMS.termTenorAdjBp[best];
  }
  return Math.max(0.001, q.depTerm1y + adj / 10000);
}

/* ================= 写操作 GAME.mut.bank.*（§11：校验 + 版本 + 事件） ================= */
function bankOpenAccount(bankId, type) {
  var st = bankStateData();
  var prof = bankById(bankId); if (!prof) return { ok: false, reason: '没有这家银行' };
  type = (type === 'basic') ? 'basic' : 'general';
  if (type === 'basic') return bankChangeMainBank(bankId);
  var exists = st.accounts.some(function (a) { return a.bankId === bankId && a.type === 'general'; });
  if (exists) return { ok: true, reason: '已开立一般户' };
  st.seq++;
  var acct = { id: 'acct-' + st.seq + '-' + bankId, bankId: bankId, type: 'general', openDay: _bankDay() };
  st.accounts.push(acct);
  _bankRel(st, bankId);
  _bankLedger(st, '开户', '在' + prof.name + '开立一般户');
  _bankEmit('openAccount');
  return { ok: true, account: acct };
}
/* 基本户选行/换行（§2.3/§7）：存量合同不跟走，新业务走新行；关系从新行重新沉淀 */
function bankChangeMainBank(bankId) {
  var st = bankStateData();
  var prof = bankById(bankId); if (!prof) return { ok: false, reason: '没有这家银行' };
  if (st.mainBankId === bankId) return { ok: true, reason: '已是基本户所在行' };
  var old = bankById(st.mainBankId);
  st.mainBankId = bankId;
  st.accounts.forEach(function (a) { if (a.type === 'basic') a.bankId = bankId; });
  if (!st.accounts.some(function (a) { return a.type === 'basic'; })) st.accounts.push({ id: 'acct-basic-' + bankId, bankId: bankId, type: 'basic', openDay: _bankDay() });
  _bankRel(st, bankId);
  /* 活期结息进度跟着基本户走：已累计未结利息先结清再换行，避免利息丢账 */
  bankSettleDemandInterest(true);
  st.demand.lastDay = _bankDay(); st.demand.lastSettleDay = _bankDay();
  _bankLedger(st, '换行', '基本户由' + (old ? old.name : '原行') + '迁至' + prof.name + '，原有贷款合同仍留在原行');
  _bankEmit('changeMainBank');
  return { ok: true, mainBankId: bankId };
}
/* 存款：存入（§4.2）。kind: 'notice7' | 'term'；termDays 仅 term 用。
 * 资金只在 cash 与 deposits 之间移动：走 money.spend 出账，总资金不变（§2.2）。 */
function bankPlaceDeposit(kind, bankId, amount, termDays) {
  var st = bankStateData();
  var prof = bankById(bankId); if (!prof) return { ok: false, reason: '没有这家银行' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { ok: false, reason: '金额不正确' };
  if (kind !== 'notice7' && kind !== 'term') return { ok: false, reason: '本行目前只办通知存款与定期存款' };
  var day = _bankDay();
  var rate, maturity;
  if (kind === 'notice7') { var q = bankQuoteOf(bankId); rate = q ? q.depNotice : 0; maturity = day + BANK_PARAMS.noticeDays; termDays = BANK_PARAMS.noticeDays; }
  else { termDays = Math.round(+termDays || 365); rate = bankTermRate(bankId, termDays); maturity = day + termDays; }
  var paid = false;
  try { paid = GAME.mut.money.spend(amount, kind === 'notice7' ? '存入7天通知存款' : '存入定期存款'); } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: '可用现金不足' };
  st.seq++;
  var dep = { id: 'dep-' + st.seq, bankId: bankId, kind: kind, principal: amount, rate: rate, startDay: day, maturityDay: maturity, termDays: termDays, status: 'active' };
  st.deposits.push(dep);
  var rel = _bankRel(st, bankId); rel.volume += amount; rel.deals++;
  _bankLedger(st, '存款', '在' + prof.name + '存入' + (kind === 'notice7' ? '7天通知存款' : '定期存款') + ' ' + _bankMoney(amount) + '，年利率 ' + _bankPct(rate), amount);
  _bankEmit('placeDeposit');
  return { ok: true, deposit: dep };
}
/* 存款支取/到期赎回（§4.2）：到期按合同利率结息；定期提前支取按活期利率计息；
 * 通知存款未满 7 天同按活期计。本金与利息走 money.earn 入账，只动一次。 */
function bankRedeemDeposit(depId, opts) {
  opts = opts || {};
  var st = bankStateData();
  var dep = null;
  st.deposits.forEach(function (d) { if (d.id === depId) dep = d; });
  if (!dep || dep.status !== 'active') return { ok: false, reason: '存款单不存在或已支取' };
  var day = (typeof opts.day === 'number') ? opts.day : _bankDay();
  var matured = day >= (dep.maturityDay || day);
  var days = Math.max(0, (matured ? Math.min(day, dep.maturityDay || day) : day) - dep.startDay);
  var rate = dep.rate;
  if (!matured) { var q = bankQuoteOf(dep.bankId); rate = q ? q.depDemand : dep.rate; }
  var interest = Math.round(dep.principal * rate * days / 365);
  var total = dep.principal + interest;
  var earned = false;
  try { earned = GAME.mut.money.earn(total, matured ? '存款到期赎回' : '存款提前支取'); } catch (e) { earned = false; }
  if (!earned) return { ok: false, reason: '入账失败' };
  dep.status = 'closed'; dep.closedDay = day; dep.interestPaid = interest; dep.early = !matured;
  var prof = bankById(dep.bankId);
  _bankLedger(st, '存款', (prof ? prof.name : '') + '存款' + (matured ? '到期' : '提前支取') + '，本金 ' + _bankMoney(dep.principal) + '，利息 ' + _bankMoney(interest), total);
  _bankEmit('redeemDeposit');
  return { ok: true, principal: dep.principal, interest: interest, total: total, matured: matured };
}
/* 贷款申请（§4.3/§4.4）：先比价后申请；申请时按 §13 记一笔硬查询（credit 在场才记）。
 * 审批天数：行画像 − 信用绿色通道 − 资金专员满编 + 硬查询扎堆（§5.2/§8.1/CREDIT §3.5）。
 * 放款不在申请日：审批通过日由日推进发放（两段等待都是真实成本，§8.2 口径一期简化为银行审批一段）。 */
function bankApplyLoan(bankId, kind, amount, rateType, termDays, opts) {
  opts = opts || {};
  var st = bankStateData();
  var prof = bankById(bankId); var prod = bankProduct(kind);
  if (!prof || !prod) return { ok: false, reason: '银行或产品不正确' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { ok: false, reason: '金额不正确' };
  termDays = Math.round(+termDays || Math.min(365, prod.maxDays));
  if (termDays > prod.maxDays) termDays = prod.maxDays;
  if (termDays < 30) termDays = 30;
  rateType = (rateType === 'float') ? 'float' : 'fixed';
  var credit = bankRecalcCredit(false);
  var score = credit.score;
  /* 信用门槛（§4.3/§5.2）：<55 只剩高价通道；各行信用贷门槛；四大行 <55 直接拒 */
  if (score < 55 && BANK_PARAMS.lowCreditChannels.indexOf(bankId) < 0) return { ok: false, reason: '当前信用评级下，该行暂不受理新贷款' };
  if (kind === 'credit' && score < prof.minCredit && BANK_PARAMS.lowCreditChannels.indexOf(bankId) < 0) return { ok: false, reason: prof.name + '信用贷款需要更高的信用评级' };
  if (bankDebtRatio() > BANK_PARAMS.debtRatioMax) return { ok: false, reason: '公司负债已偏高，各行暂停新增贷款' };
  var line = bankCreditLine(bankId);
  /* 产品占用口径：产品上限 = 剩余额度 × 产品比例（抵押以抵押物为准，见下） */
  var prodCap = Math.floor(line.left * prod.lineRatio);
  if (kind === 'mortgage') {
    var cv = Math.round(+opts.collateralValue || 0);
    if (cv <= 0) return { ok: false, reason: '抵押贷款需要填写抵押物评估值' };
    prodCap = Math.min(line.left, Math.floor(cv * BANK_PARAMS.products.mortgage.collateralRatio));
  }
  if (prof.singleCap) prodCap = Math.min(prodCap, prof.singleCap);
  if (amount > prodCap) return { ok: false, reason: '超过该行当前可批额度（约 ' + _bankMoney(prodCap) + '）' };
  /* 硬查询（CREDIT 稿 §3.5/§13）：申请动作写入，缺席时静默跳过 */
  bankNoteInquiry(bankId, true);
  var feed = bankCreditFeed();
  var inq = _bankInquiries30d(feed);
  var days = prof.approveDays;
  if (score >= BANK_PARAMS.greenChannelMinScore) days -= 1;
  if (bankFundSpecialistFull()) days -= 1;
  if (inq >= BANK_PARAMS.inquiryTightenCount) days += BANK_PARAMS.inquiryApproveAddDays;
  days = Math.max(1, days);
  var rate = bankLoanQuote(bankId, kind);
  var spread = Math.round((rate - st.lpr.y1) * 10000); // bp，签约终身不变（浮动合同，§6.5）
  st.seq++;
  var app = {
    id: 'app-' + st.seq, bankId: bankId, kind: kind, amount: amount, rateType: rateType,
    termDays: termDays, collateral: (kind === 'mortgage') ? { type: opts.collateralType || 'equip', value: Math.round(+opts.collateralValue || 0) } : null,
    rate: rate, spread: spread, applyDay: _bankDay(), approveDay: _bankDay() + days, approveDays: days, status: '审批中',
  };
  st.applications.push(app);
  _bankLedger(st, '贷款', '向' + prof.name + '申请' + prod.name + ' ' + _bankMoney(amount) + '，预计 ' + days + ' 天出结果', amount);
  _bankEmit('applyLoan');
  return { ok: true, application: app, approveDays: days };
}
/* 并购贷款申请（ACQUIRE 稿 §7，v2.26）：收购签约/交割时向往来银行申请，
 * 额度 ≤ 对价 50%、期限 3–5 年、利率签约锁定（浮动按季跟 5 年期 LPR）。
 * 一笔收购只批一笔并购贷（opts.dealId 去重）；有未处理完的公共记录先处理
 * 再批（§7 信用联动）；纳税 A 级与无失信已含在信用调整加点里（最低档）。
 * 放款走既有审批→日推进放款链，还款计划（按季等额还本）在放款时生成。 */
function bankApplyAcqLoan(bankId, amount, years, opts) {
  opts = opts || {};
  var st = bankStateData();
  var prof = bankById(bankId); var prod = BANK_PARAMS.products.acq;
  if (!prof) return { ok: false, reason: '没有这家银行' };
  var priceYuan = Math.round(+opts.priceYuan || 0);
  if (priceYuan <= 0) return { ok: false, reason: '先把成交价定下来，银行才好核并购贷款额度' };
  years = Math.round(+years || 0);
  if (years < prod.minYears || years > prod.maxYears) return { ok: false, reason: '并购贷款期限只能选 ' + prod.minYears + '–' + prod.maxYears + ' 年' };
  amount = Math.floor((+amount || 0) / 10000) * 10000; // 按万申请，放款按万取整不冲额度顶
  if (amount < 10000) return { ok: false, reason: '并购贷款至少申请 ¥1 万' };
  var quote = bankAcqQuote(bankId, { amount: amount, priceYuan: priceYuan, collateralValue: opts.collateralValue });
  if (amount > quote.capByPrice) return { ok: false, reason: '并购贷款最多只能贷成交价的一半，这笔最多 ' + _bankMoney(quote.capByPrice) };
  if (quote.capByCollateral != null && amount > quote.capByCollateral) return { ok: false, reason: '抵押物评估值不够覆盖这个金额，最多 ' + _bankMoney(quote.capByCollateral) };
  if (amount > quote.cap) return { ok: false, reason: '超过' + prof.name + '当前可批额度（约 ' + _bankMoney(quote.cap) + '）' };
  if (opts.dealId) {
    var dup = (st.applications || []).some(function (a) { return a.kind === 'acq' && a.dealId === opts.dealId && a.status === '审批中'; })
      || (st.bankLoans || []).some(function (ln) { return ln.kind === 'acq' && ln.dealId === opts.dealId && (ln.status === 'active' || ln.status === 'overdue'); });
    if (dup) return { ok: false, reason: '这笔收购已经有一笔并购贷款了，不能重复申请' };
  }
  var credit = bankRecalcCredit(false);
  var score = credit.score;
  if (score < 55 && BANK_PARAMS.lowCreditChannels.indexOf(bankId) < 0) return { ok: false, reason: '当前信用评级下，该行暂不受理并购贷款' };
  var feed = bankCreditFeed();
  if (feed && (feed.publicActive || 0) > 0) return { ok: false, reason: '公司还有没处理完的公共记录，先处理好银行才批并购贷款' };
  if (bankDebtRatio() > BANK_PARAMS.debtRatioMax) return { ok: false, reason: '公司负债已偏高，各行暂停新增贷款' };
  bankNoteInquiry(bankId, true);
  var inq = _bankInquiries30d(bankCreditFeed());
  var days = prof.approveDays;
  if (score >= BANK_PARAMS.greenChannelMinScore) days -= 1;
  if (bankFundSpecialistFull()) days -= 1;
  if (inq >= BANK_PARAMS.inquiryTightenCount) days += BANK_PARAMS.inquiryApproveAddDays;
  days = Math.max(1, days);
  var rateType = (opts.rateType === 'float') ? 'float' : 'fixed';
  st.seq++;
  var app = {
    id: 'app-' + st.seq, bankId: bankId, kind: 'acq', amount: amount, rateType: rateType,
    termDays: years * 365, years: years, dealId: opts.dealId || null,
    priceYuan: priceYuan, purpose: opts.purpose || '收购门店',
    collateral: (+opts.collateralValue > 0) ? { type: opts.collateralType || 'store', value: Math.round(+opts.collateralValue) } : null,
    rate: quote.rate, spread: quote.spreadBp, applyDay: _bankDay(), approveDay: _bankDay() + days, approveDays: days, status: '审批中',
  };
  st.applications.push(app);
  _bankLedger(st, '贷款', '向' + prof.name + '申请并购贷款 ' + _bankMoney(amount) + '（' + years + ' 年），预计 ' + days + ' 天出结果', amount);
  _bankEmit('applyAcqLoan');
  return { ok: true, application: app, approveDays: days, rate: quote.rate, cap: quote.cap };
}
/* 放款（日推进内部调用）：金额按万元口径走 money.borrow（债务+现金同额、只动一次，§2.2）；
 * 合同 rate 以申请日签约价为准（§6.5），浮动合同记 spread 与下次重定价日。 */
function _bankDisburse(app) {
  var st = bankStateData();
  var got = 0;
  try { got = GAME.mut.money.borrow(app.amount); } catch (e) { got = 0; }
  if (!got) { app.status = '已取消'; return null; }
  st.seq++;
  var day = _bankDay();
  var ln = {
    id: 'bl-' + st.seq, bankId: app.bankId, kind: app.kind, principal: got, balance: got,
    rateType: app.rateType, spread: app.spread, rate: app.rate, takenDay: day,
    dueDay: day + app.termDays, lastInterestDay: day,
    nextRepriceDay: (app.rateType === 'float') ? day + BANK_PARAMS.repriceCycleDays : null,
    collateral: app.collateral || null, status: 'active', _rolls: 0,
  };
  if (app.kind === 'acq') {
    /* 并购贷进同一台账（与经营贷并列、逐笔可查）：记收购单号与对价，
     * 还款计划按季等额还本（每 90 天一期，最后一期补齐尾差），
     * 利息照台账按日计息从现金扣，不另设第二套计息。 */
    ln.dealId = app.dealId || null; ln.priceYuan = app.priceYuan || 0;
    ln.years = app.years || Math.round(app.termDays / 365); ln.purpose = app.purpose || '收购门店';
    var periods = ln.years * 4, each = Math.floor(got / periods), left = got;
    ln.schedule = [];
    for (var pi = 1; pi <= periods; pi++) {
      var amt = pi === periods ? left : each;
      left -= amt;
      ln.schedule.push({ n: pi, amt: amt, origAmt: amt, dueDay: day + BANK_PARAMS.products.acq.instIntervalDays * pi, paidDay: 0, status: '待付', creditRecorded: false });
    }
    ln.dueDay = ln.schedule[periods - 1].dueDay;
  }
  st.bankLoans.push(ln);
  app.status = '已放款'; app.loanId = ln.id; app.amount = got;
  var rel = _bankRel(st, app.bankId); rel.volume += got; rel.deals++;
  var prof = bankById(app.bankId);
  _bankLedger(st, '贷款', (prof ? prof.name : '') + bankProduct(app.kind).name + '已放款 ' + _bankMoney(got) + '，年利率 ' + _bankPct(ln.rate) + (ln.rateType === 'float' ? '（浮动）' : '（固定）'), got);
  return ln;
}
/* 银行贷款按日计息（§2.2：与 op385 同构、只读合同 rate、只动一次）：
 * 现金够付从现金扣；不够先扣光、差额滚入该笔余额并同步债务总额，记滚本数供信用读数。 */
function bankAccrueLoanInterest(uptoDay) {
  var st = bankStateData();
  var day = (typeof uptoDay === 'number') ? uptoDay : _bankDay();
  var total = 0, changed = false;
  (st.bankLoans || []).forEach(function (ln) {
    if (!ln || (ln.status !== 'active' && ln.status !== 'overdue') || !(ln.balance > 0)) return;
    var last = (ln.lastInterestDay != null) ? ln.lastInterestDay : ln.takenDay;
    var days = day - last;
    if (days <= 0) return;
    ln.lastInterestDay = day;
    var interest = Math.round(ln.balance * (ln.rate || 0) * days / 365);
    if (interest <= 0) return;
    var cash = 0; try { cash = GAME.state.money.cash; } catch (e) {}
    var pay = Math.min(interest, Math.max(0, cash));
    try { GAME.state.money.cash -= pay; } catch (e) {}
    if (pay < interest) {
      var cap = interest - pay;
      ln.balance += cap; ln._rolls = (ln._rolls || 0) + 1;
      try { GAME.state.money.loan += cap; } catch (e) {}
    }
    total += interest; changed = true;
  });
  if (changed) _bankLedger(st, '计息', '银行贷款利息 ' + _bankMoney(total), total);
  return total;
}
/* 活期计息（§4.1）：基本户现金按基本户行当日活期牌价按日累计，每 30 天结息入账 */
function bankAccrueDemand(day) {
  var st = bankStateData();
  day = (typeof day === 'number') ? day : _bankDay();
  var d = st.demand;
  if (day <= d.lastDay) return 0;
  var q = bankQuoteOf(st.mainBankId);
  var rate = q ? q.depDemand : 0.0015;
  var cash = Math.max(0, bankCash());
  var days = day - d.lastDay;
  d.accrued += cash * rate * days / 365;
  d.lastDay = day;
  if (day - d.lastSettleDay >= BANK_PARAMS.demandSettleDays) return bankSettleDemandInterest(false);
  return 0;
}
function bankSettleDemandInterest(force) {
  var st = bankStateData();
  var amt = Math.round(st.demand.accrued || 0);
  if (amt <= 0) { if (force) { st.demand.accrued = 0; st.demand.lastSettleDay = _bankDay(); } return 0; }
  var ok = false;
  try { ok = GAME.mut.money.earn(amt, '活期存款结息'); } catch (e) { ok = false; }
  if (!ok) return 0;
  st.demand.accrued = 0; st.demand.lastSettleDay = _bankDay();
  var prof = bankById(st.mainBankId);
  _bankLedger(st, '结息', (prof ? prof.name : '基本户') + '活期利息结息 ' + _bankMoney(amt), amt);
  return amt;
}
/* 并购贷按季本金到期处理（v2.26）：到期自动从现金扣本金（利息已按日计）；
 * 现金不够则该期转逾期：整笔贷款转 overdue、利率按合同罚息倍数上浮一次、
 * 落一笔信贷逾期信用记录；逾期期次补齐后恢复原利率与正常状态（到期日
 * 已过的整笔逾期不恢复，照既有到期逾期口径走）。 */
function _bankAcqCureCheck(ln, day) {
  if (!ln || !Array.isArray(ln.schedule)) return;
  var anyOverdue = ln.schedule.some(function (i) { return i.status === '逾期'; });
  if (!anyOverdue && ln.status === 'overdue' && day <= (ln.dueDay || Infinity)) {
    ln.status = 'active';
    if (ln._prePenaltyRate != null) { ln.rate = ln._prePenaltyRate; ln._prePenaltyRate = null; }
    _bankLedger(bankStateData(), '还款', '并购贷款逾期期次已补齐，利率恢复为 ' + _bankPct(ln.rate));
  }
}
function _bankAcqInstallments(day) {
  var st = bankStateData();
  (st.bankLoans || []).forEach(function (ln) {
    if (!ln || ln.kind !== 'acq' || !Array.isArray(ln.schedule)) return;
    if (ln.status !== 'active' && ln.status !== 'overdue') return;
    ln.schedule.forEach(function (inst) {
      if ((inst.status !== '待付' && inst.status !== '逾期') || !inst.dueDay || day < inst.dueDay || inst.amt <= 0) return;
      var prof = bankById(ln.bankId);
      var paid = false;
      try { paid = GAME.mut.money.spend(inst.amt, '并购贷款第 ' + inst.n + ' 期还款'); } catch (e) { paid = false; }
      if (paid) {
        var wasOverdue = inst.status === '逾期';
        ln.balance = Math.max(0, ln.balance - inst.amt);
        try { GAME.state.money.loan -= inst.amt; } catch (e) {}
        inst.status = '已付'; inst.paidDay = day; inst.amt = 0;
        _bankLedger(st, '还款', (prof ? prof.name : '') + '并购贷款第 ' + inst.n + ' 期本金已还' + (wasOverdue ? '（逾期补付）' : ''), inst.origAmt);
        if (ln.balance <= 0) { ln.balance = 0; ln.status = 'closed'; ln.closedDay = day; }
        else _bankAcqCureCheck(ln, day);
        return;
      }
      if (day > inst.dueDay && inst.status !== '逾期') {
        inst.status = '逾期';
        if (ln.status !== 'overdue') {
          ln.status = 'overdue'; ln.overdueDay = day;
          if (ln._prePenaltyRate == null) {
            ln._prePenaltyRate = ln.rate;
            ln.rate = Math.round(ln.rate * (prof ? prof.penaltyMult : 1.5) * 10000) / 10000;
          }
        }
        if (!inst.creditRecorded) {
          inst.creditRecorded = true;
          try {
            if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function')
              GAME.mut.credit.record('信贷', '逾期', ln.id, { amount: inst.amt, level: '不良', note: '并购贷款第 ' + inst.n + ' 期到期未还' });
          } catch (e) {}
          st.credit.events.push({ day: day, delta: -BANK_PARAMS.overdueScoreHit, why: '并购贷款到期未还' });
        }
        _bankLedger(st, '逾期', (prof ? prof.name : '') + '并购贷款第 ' + inst.n + ' 期到期未还，已按约定上浮利率计息');
        try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', (prof ? prof.name : '银行') + '并购贷款第 ' + inst.n + ' 期到期了，账上现金不够没还上，逾期后利率已上浮，尽快补上。', '经营'); } catch (e) {}
      }
    });
  });
}
/* 提前还款 / 到期还款（§4.3）：无违约金，抵押贷 1 年内提前还收 0.5%；
 * 现金走 money.spend 出账，本金同步减合同余额与债务总额，只动一次。 */
function bankRepayLoan(loanId, amount) {
  var st = bankStateData();
  var ln = null;
  st.bankLoans.forEach(function (x) { if (x.id === loanId) ln = x; });
  if (!ln || (ln.status !== 'active' && ln.status !== 'overdue') || !(ln.balance > 0)) return { ok: false, reason: '贷款不存在或已结清' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) amount = ln.balance;
  amount = Math.min(amount, ln.balance);
  var day = _bankDay();
  var fee = 0;
  if (ln.kind === 'mortgage' && day - ln.takenDay < 365) fee = Math.round(amount * BANK_PARAMS.mortgageEarlyFeeRate);
  var totalPay = amount + fee;
  if (bankCash() < totalPay) return { ok: false, reason: '可用现金不足' };
  var paid = false;
  try { paid = GAME.mut.money.spend(totalPay, '偿还银行贷款'); } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: '付款失败' };
  ln.balance -= amount;
  try { GAME.state.money.loan -= amount; } catch (e) {}
  /* 并购贷手动还款先冲最早未付的按季本金期次（逾期期次优先清掉） */
  if (Array.isArray(ln.schedule)) {
    var restAmt = amount;
    ln.schedule.forEach(function (inst) {
      if (restAmt <= 0 || (inst.status !== '待付' && inst.status !== '逾期')) return;
      var cut = Math.min(inst.amt, restAmt);
      inst.amt -= cut; restAmt -= cut;
      if (inst.amt <= 0) { inst.amt = 0; inst.status = '已付'; inst.paidDay = day; }
    });
    _bankAcqCureCheck(ln, day);
  }
  var closed = false;
  if (ln.balance <= 0) {
    ln.balance = 0; ln.status = 'closed'; ln.closedDay = day; closed = true;
    if (ln._prePenaltyRate != null) { /* 结清后罚息口径随合同关闭，不再恢复 */ }
  }
  var rel = _bankRel(st, ln.bankId); rel.volume += amount;
  var prof = bankById(ln.bankId);
  _bankLedger(st, '还款', '偿还' + (prof ? prof.name : '') + '贷款 ' + _bankMoney(amount) + (fee ? '，提前还款费用 ' + _bankMoney(fee) : '') + (closed ? '，已结清' : ''), totalPay);
  _bankEmit('repayBankLoan');
  return { ok: true, paid: amount, fee: fee, closed: closed };
}
/* 后期接口守卫（一期不做，§12 二/三期）：供应链代付、早付折扣、工资代发签约、收单签约。
 * 只留函数名与守卫，调用时明确返回未开通，不产生任何资金动作。 */
function bankPaySupplierEarly() { return { ok: false, reason: '这项业务这家银行还没对公司开放' }; }
function bankAskBankPay() { return { ok: false, reason: '这项业务这家银行还没对公司开放' }; }
function bankSignPayroll() { return { ok: false, reason: '这项业务这家银行还没对公司开放' }; }
function bankSignAcquire() { return { ok: false, reason: '这项业务这家银行还没对公司开放' }; }

/* ================= 日推进（自订阅 GAME.on('time')，按 day 去重） =================
 * 稿中「SIM 日界五步」翻译为本订阅（口径差异见 BANK-SPLICE.md）：
 * 逐日补跑：状态演化 → 行情重算 → 申请到期放款 → 贷款计息 → 活期计息/结息 →
 * 存款到期 → 浮动重定价 → 逾期判定 → 信用重算。每步各自带 lastDay 去重，金额只动一次。 */
function _bankProcessDay(day) {
  var st = bankStateData();
  bankRefreshQuotes(day, true);
  /* 申请到期放款 */
  var disbursed = false;
  (st.applications || []).slice().forEach(function (app) {
    if (app.status === '审批中' && day >= app.approveDay) { if (_bankDisburse(app)) disbursed = true; }
  });
  /* 计息（合同自己的 rate；_bankDisburse 刚放的款 lastInterestDay=当日，不会重复计） */
  bankAccrueLoanInterest(day);
  /* 并购贷按季本金到期自动扣款 / 逾期处理（v2.26） */
  _bankAcqInstallments(day);
  bankAccrueDemand(day);
  /* 存款到期自动赎回（通知存款到期可续：默认赎回入账，玩家可再存） */
  (st.deposits || []).slice().forEach(function (dep) {
    if (dep.status === 'active' && day >= (dep.maturityDay || Infinity)) bankRedeemDeposit(dep.id, { day: day });
  });
  /* 浮动合同重定价（§6.5）：只在合同自己的重定价日改 rate，spread 终身不变，留流水 */
  (st.bankLoans || []).forEach(function (ln) {
    if (ln.status !== 'active' || ln.rateType !== 'float' || !ln.nextRepriceDay) return;
    if (day >= ln.nextRepriceDay) {
      var old = ln.rate;
      /* 并购贷浮动合同跟 5 年期 LPR，其余产品跟 1 年期（签约时 spread 口径一致） */
      var baseLpr = ln.kind === 'acq' ? st.lpr.y5 : st.lpr.y1;
      ln.rate = Math.round((baseLpr + (ln.spread || 0) / 10000) * 10000) / 10000;
      while (ln.nextRepriceDay <= day) ln.nextRepriceDay += BANK_PARAMS.repriceCycleDays;
      if (ln.rate !== old) _bankLedger(st, '重定价', '浮动利率贷款按季调整为 ' + _bankPct(ln.rate) + '（原 ' + _bankPct(old) + '）');
    }
  });
  /* 逾期判定（事实判定口径与 CREDIT 稿 §3.2 对齐：到期次日未结清转逾期；
   * 罚息倍数与分数后果是银行侧读数，见 §5.3；同一笔只转一次） */
  (st.bankLoans || []).forEach(function (ln) {
    if (ln.status === 'active' && ln.balance > 0 && day > (ln.dueDay || Infinity)) {
      ln.status = 'overdue';
      var prof = bankById(ln.bankId);
      /* 并购贷分期逾期已上浮过一次的，整笔到期不再重复乘罚息倍数 */
      if (ln._prePenaltyRate == null) {
        ln._prePenaltyRate = ln.rate;
        ln.rate = Math.round(ln.rate * (prof ? prof.penaltyMult : 1.5) * 10000) / 10000;
      }
      ln.overdueDay = day;
      st.credit.events.push({ day: day, delta: -BANK_PARAMS.overdueScoreHit, why: '贷款到期未还' });
      _bankLedger(st, '逾期', (prof ? prof.name : '') + '贷款到期未还，已按约定上浮利率计息');
    }
  });
  bankRecalcCredit(true);
  if (disbursed) _bankEmit('disburse');
}
function bankDailyTick() {
  var st = bankStateData();
  var today = _bankDay();
  if (today <= st._lastDailyDay) return;
  var from = st._lastDailyDay;
  /* 单次最多补跑 370 天，防异常时钟把循环拖死；正常快进远小于此 */
  for (var d = from + 1; d <= today && d <= from + 370; d++) {
    /* 逐日推进时 GAME 时钟仍停在 today：各子步都显式传 d，计息按 lastInterestDay→d 计算，
     * 活期按 d 累计；合同字段不依赖全局 day，保证金额只动一次 */
    st._processingDay = d;
    _bankProcessDay(d);
    st._lastDailyDay = d;
  }
  st._processingDay = null;
  _bankEmit('daily');
}
var _bankSubscribed = false;
function bankInstall() {
  var st = bankStateData();
  bankRefreshQuotes(_bankDay(), false);
  bankRecalcCredit(false);
  /* GAME.sel / GAME.mut 扩展（§11）：store.js 未预置 bank 键时在此挂接，不改 store.js */
  try {
    if (typeof GAME !== 'undefined' && GAME) {
      if (GAME.sel && !GAME.sel.bankCreditScore) {
        GAME.sel.bankCreditScore = function () { return bankCreditScore(); };
        GAME.sel.bankTotalDeposits = function () { return bankTotalDeposits(); };
        GAME.sel.bankLoanBalance = function () { return bankLoanBalance(); };
        GAME.sel.bankCreditLineLeft = function (bankId) { return bankCreditLine(bankId).left; };
        GAME.sel.bankDebtRatio = function () { return bankDebtRatio(); };
        GAME.sel.bankTotalFunds = function () { return bankTotalFunds(); };
      }
      if (GAME.sel && !GAME.sel.bankAcqQuote) {
        GAME.sel.bankAcqQuote = function (bankId, opts) { return bankAcqQuote(bankId, opts); };
        GAME.sel.bankAcqLoans = function () { return bankStateData().bankLoans.filter(function (ln) { return ln.kind === 'acq'; }); };
      }
      if (GAME.mut && !GAME.mut.bank) {
        GAME.mut.bank = {
          openAccount: bankOpenAccount, changeMainBank: bankChangeMainBank,
          placeDeposit: bankPlaceDeposit, redeemDeposit: bankRedeemDeposit,
          applyLoan: bankApplyLoan, repayBankLoan: bankRepayLoan,
          signPayroll: bankSignPayroll, paySupplierEarly: bankPaySupplierEarly, askBankPay: bankAskBankPay,
        };
      }
      if (GAME.mut && GAME.mut.bank && !GAME.mut.bank.applyAcqLoan) GAME.mut.bank.applyAcqLoan = bankApplyAcqLoan;
      if (!_bankSubscribed && typeof GAME.on === 'function') {
        GAME.on('time', function () { bankDailyTick(); });
        _bankSubscribed = true;
      }
    }
  } catch (e) {}
  BANK_READY = true;
  return st;
}

/* ================= 报告（自检 / 界面共用，全部现算） ================= */
function bankReport() {
  var st = bankStateData();
  var credit = bankRecalcCredit(false);
  var quotes = bankQuotes();
  var rows = BANK_PARAMS.banks.map(function (prof) {
    var line = bankCreditLine(prof.id);
    return { bank: prof, quote: quotes[prof.id] || null, line: line, isMain: st.mainBankId === prof.id };
  });
  var op385 = 0;
  try { if (GAME.sel && typeof GAME.sel.op385Balance === 'function') op385 = GAME.sel.op385Balance(); } catch (e) {}
  return {
    day: _bankDay(),
    lpr: { y1: st.lpr.y1, y5: st.lpr.y5, signal: st.lpr.signal },
    mainBankId: st.mainBankId, mainBank: bankById(st.mainBankId),
    credit: { score: credit.score, grade: credit.grade, factors: st.credit.factors || bankCreditFactors(), events: st.credit.events.slice(-10) },
    cash: bankCash(), depositsTotal: bankTotalDeposits(), totalFunds: bankTotalFunds(),
    bankLoanBalance: bankLoanBalance(), op385Balance: op385, oldLoan: BANK_PARAMS.oldLoanAmount,
    totalLoan: (function () { try { return GAME.state.money.loan; } catch (e) { return BANK_PARAMS.oldLoanAmount + op385 + bankLoanBalance(); } })(),
    debtRatio: bankDebtRatio(),
    rows: rows, accounts: st.accounts, deposits: st.deposits, loans: st.bankLoans, applications: st.applications,
    ledger: st.ledger.slice(-20),
  };
}
function bankKpis() {
  var r = bankReport();
  return [
    ['可用现金', _bankMoney(r.cash)],
    ['存款合计', _bankMoney(r.depositsTotal)],
    ['银行贷款余额', _bankMoney(r.bankLoanBalance)],
    ['全部贷款余额', _bankMoney(r.totalLoan)],
    ['信用评级', r.credit.score + ' 分 · ' + r.credit.grade + ' 级'],
    ['基本户', r.mainBank ? r.mainBank.name : '—'],
  ];
}

/* ================= 财务中心「银行与融资」渲染（照 delivery-center 面板风格） =================
 * 入口：bankFinanceHome(el, B, dept) —— 财务中心工作台 sp='bankfin' 分支调用（见 BANK-SPLICE.md）。
 * 全部读真实状态（bankReport/bankQuotes），无占位假数；DOM 缺席（测试沙箱）时只走纯函数。
 * 玩家可见文案只写银行、产品、利率、额度、日子，不用行话，不写功能清单式副标题。 */
var bankFinTab = 'market'; // market | deposits | loans | credit
function _bankDirHtml(bp) {
  if (!bp) return '<span style="color:var(--mut)">—</span>';
  if (bp > 0) return '<span style="color:#FF9D9D">↑' + bp + '</span>';
  if (bp < 0) return '<span style="color:#7BC98F">↓' + Math.abs(bp) + '</span>';
  return '<span style="color:var(--mut)">→0</span>';
}
function _bankTable(headers, rowsHtml) {
  return '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;min-width:640px">' +
    '<tr>' + headers.map(function (h) { return '<th style="text-align:left;padding:6px 8px;color:var(--mut);border-bottom:1px solid rgba(125,195,255,.18);white-space:nowrap">' + h + '</th>'; }).join('') + '</tr>' +
    rowsHtml + '</table></div>';
}
function _bankRow(cells) {
  return '<tr>' + cells.map(function (c) { return '<td style="padding:6px 8px;border-bottom:1px solid rgba(125,195,255,.08);white-space:nowrap">' + c + '</td>'; }).join('') + '</tr>';
}
function bankFinanceMarketHtml(r) {
  var rows = r.rows.map(function (x) {
    var q = x.quote; if (!q) return '';
    return _bankRow([
      '<b>' + _bankEsc(x.bank.name) + '</b>' + (x.isMain ? ' <span class="pill">基本户</span>' : '') + '<br><small style="color:var(--mut)">' + _bankEsc(x.bank.trait) + '</small>',
      _bankPct(q.depDemand) + ' ' + _bankDirHtml(q.dir.depDemand),
      _bankPct(q.depTerm1y) + ' ' + _bankDirHtml(q.dir.depTerm1y),
      _bankPct(q.loanCredit) + ' ' + _bankDirHtml(q.dir.loanCredit),
      _bankPct(q.loanOp) + ' ' + _bankDirHtml(q.dir.loanOp),
      _bankPct(q.loanMortgage) + ' ' + _bankDirHtml(q.dir.loanMortgage),
      _bankPct(q.loanAcq || 0) + ' ' + _bankDirHtml(q.dir.loanAcq),
      q.quotaLabel,
      _bankMoney(x.line.left),
    ]);
  }).join('');
  var sig = r.lpr.signal;
  return '<h4>今日行情 · ' + (typeof fmtDate === 'function' ? fmtDate(r.day) : '第 ' + r.day + ' 天') + '</h4>' +
    '<div class="kvR"><span>1 年期贷款市场报价利率</span><b>' + _bankPct(r.lpr.y1) + '</b></div>' +
    '<div class="kvR"><span>5 年期贷款市场报价利率</span><b>' + _bankPct(r.lpr.y5) + '</b></div>' +
    (sig ? '<div class="kvR"><span>利率预告</span><b style="color:#F5C86B">' + _bankEsc(sig.text || '') + '</b></div>' : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:6px 0">近期没有利率调整预告。</div>') +
    _bankTable(['银行', '活期', '定期 1 年', '信用贷款', '经营贷款', '抵押贷款', '并购贷款', '额度', '可借额度'], rows) +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">利率一栏的小箭头是较昨日的变化，单位为万分之一。签约后的利率按合同约定执行，不随每日行情变动；浮动利率贷款按季调整一次。并购贷款在收购谈成签约时申请，最多贷成交价的一半，期限三到五年。</div>';
}
function bankFinanceDepositsHtml(r) {
  var st = bankStateData();
  var depRows = (r.deposits || []).filter(function (d) { return d.status === 'active'; }).map(function (d) {
    var prof = bankById(d.bankId);
    return _bankRow([
      prof ? _bankEsc(prof.name) : d.bankId,
      d.kind === 'notice7' ? '7 天通知存款' : '定期存款',
      _bankMoney(d.principal), _bankPct(d.rate),
      (typeof fmtDate === 'function' ? fmtDate(d.maturityDay) : '第 ' + d.maturityDay + ' 天'),
      '<button class="actBtn" data-bank-redeem="' + d.id + '">支取</button>',
    ]);
  }).join('');
  var bankOpts = BANK_PARAMS.banks.map(function (p) { return '<option value="' + p.id + '"' + (p.id === r.mainBankId ? ' selected' : '') + '>' + _bankEsc(p.name) + '</option>'; }).join('');
  return '<h4>存款</h4>' +
    '<div class="kvR"><span>可用现金（活期）</span><b>' + _bankMoney(r.cash) + '</b></div>' +
    '<div class="kvR"><span>基本户活期利率（' + _bankEsc(r.mainBank ? r.mainBank.name : '') + '）</span><b>' + _bankPct((bankQuoteOf(r.mainBankId) || {}).depDemand || 0) + '</b></div>' +
    '<div class="kvR"><span>存款合计</span><b>' + _bankMoney(r.depositsTotal) + '</b></div>' +
    (depRows ? _bankTable(['银行', '产品', '金额', '年利率', '到期日', ''], depRows) : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:8px 0">还没有存入的钱。闲钱存定期或通知存款能多拿些利息，但到期前取出来只能按活期利率算。</div>') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:end">' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">银行<br><select id="bkDepBank" style="min-height:36px">' + bankOpts + '</select></label>' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">产品<br><select id="bkDepKind" style="min-height:36px"><option value="notice7">7 天通知存款</option><option value="term">定期存款</option></select></label>' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">期限<br><select id="bkDepTerm" style="min-height:36px"><option value="90">3 个月</option><option value="180">6 个月</option><option value="365" selected>1 年</option><option value="730">2 年</option><option value="1095">3 年</option></select></label>' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">金额（元）<br><input id="bkDepAmt" type="number" min="0" step="1000" value="50000" style="min-height:36px;width:130px"></label>' +
    '<button class="actBtn" id="bkDepGo">存入</button></div>' +
    '<div id="bkDepMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">定期与通知存款的利率在存入当天定下，到期前不随行情变动。定期提前支取按活期利率计息。</div>';
}
function bankFinanceLoansHtml(r) {
  var st = bankStateData();
  var bankOpts = BANK_PARAMS.banks.map(function (p) { return '<option value="' + p.id + '"' + (p.id === r.mainBankId ? ' selected' : '') + '>' + _bankEsc(p.name) + '</option>'; }).join('');
  var cmpRows = r.rows.map(function (x) {
    var q = x.quote; if (!q) return '';
    return _bankRow(['<b>' + _bankEsc(x.bank.name) + '</b>', _bankPct(q.loanCredit), _bankPct(q.loanOp), _bankPct(q.loanMortgage), _bankPct(q.loanAcq || 0), x.bank.approveDays + ' 天', _bankMoney(x.line.left)]);
  }).join('');
  var loanRows = (r.loans || []).filter(function (ln) { return ln.status === 'active' || ln.status === 'overdue'; }).map(function (ln) {
    var prof = bankById(ln.bankId);
    var schedNote = '';
    if (ln.kind === 'acq' && Array.isArray(ln.schedule)) {
      var unpaid = ln.schedule.filter(function (i) { return i.status === '待付' || i.status === '逾期'; });
      var next = unpaid[0];
      schedNote = '<br><small style="color:var(--mut)">' + _bankEsc(ln.purpose || '收购门店') + ' · 还剩 ' + unpaid.length + ' 期' +
        (next ? '，下一期 ' + _bankMoney(next.amt) + ' ' + (typeof fmtDate === 'function' ? fmtDate(next.dueDay) : '第 ' + next.dueDay + ' 天') + ' 到期' + (next.status === '逾期' ? '（已逾期）' : '') : '') + '</small>';
    }
    return _bankRow([
      prof ? _bankEsc(prof.name) : ln.bankId, (bankProduct(ln.kind) ? bankProduct(ln.kind).name : ln.kind) + schedNote,
      _bankMoney(ln.balance), _bankPct(ln.rate) + (ln.rateType === 'float' ? '（浮动）' : '（固定）'),
      (typeof fmtDate === 'function' ? fmtDate(ln.dueDay) : '第 ' + ln.dueDay + ' 天'),
      ln.status === 'overdue' ? '<span style="color:#FF9D9D">已逾期</span>' : '正常',
      '<span style="display:flex;gap:6px"><input type="number" min="0" step="1000" placeholder="还款金额" id="bkRepayAmt-' + ln.id + '" style="width:110px;min-height:32px"><button class="actBtn" data-bank-repay="' + ln.id + '">还款</button></span>',
    ]);
  }).join('');
  var appRows = (r.applications || []).filter(function (a) { return a.status === '审批中'; }).map(function (a) {
    var prof = bankById(a.bankId);
    return '<div class="kvR"><span>' + (prof ? _bankEsc(prof.name) : a.bankId) + ' · ' + (bankProduct(a.kind) ? bankProduct(a.kind).name : a.kind) + ' ' + _bankMoney(a.amount) + '</span><b>预计 ' + (typeof fmtDate === 'function' ? fmtDate(a.approveDay) : '第 ' + a.approveDay + ' 天') + ' 放款</b></div>';
  }).join('');
  return '<h4>贷款</h4>' +
    '<div class="kvR"><span>银行贷款余额</span><b>' + _bankMoney(r.bankLoanBalance) + '</b></div>' +
    '<div class="kvR"><span>全部贷款余额（含早年经营贷）</span><b>' + _bankMoney(r.totalLoan) + '</b></div>' +
    '<div class="kvR"><span>公司负债占比</span><b>' + Math.round(r.debtRatio * 100) + '%</b></div>' +
    _bankTable(['银行', '信用贷款', '经营贷款', '抵押贷款', '并购贷款', '审批约需', '可借额度'], cmpRows) +
    (appRows ? '<h4 style="margin-top:14px">审批中的申请</h4>' + appRows : '') +
    (loanRows ? '<h4 style="margin-top:14px">我的贷款</h4>' + _bankTable(['银行', '产品', '余额', '年利率', '到期日', '状态', ''], loanRows) : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:10px 0">目前没有银行贷款。</div>') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:end">' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">银行<br><select id="bkLoanBank" style="min-height:36px">' + bankOpts + '</select></label>' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">产品<br><select id="bkLoanKind" style="min-height:36px"><option value="credit">信用贷款</option><option value="op" selected>经营贷款</option><option value="mortgage">抵押贷款</option></select></label>' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">利率方式<br><select id="bkLoanRateType" style="min-height:36px"><option value="fixed">固定利率</option><option value="float">浮动利率</option></select></label>' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">期限<br><select id="bkLoanTerm" style="min-height:36px"><option value="180">半年</option><option value="365" selected>1 年</option><option value="730">2 年</option><option value="1095">3 年</option></select></label>' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">金额（元）<br><input id="bkLoanAmt" type="number" min="0" step="10000" value="200000" style="min-height:36px;width:130px"></label>' +
    '<label style="font-size:12px;color:var(--mut);font-weight:700">抵押物评估值（抵押贷款填）<br><input id="bkLoanColl" type="number" min="0" step="10000" value="0" style="min-height:36px;width:150px"></label>' +
    '<button class="actBtn" id="bkLoanGo">申请贷款</button></div>' +
    '<div id="bkLoanMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">固定利率签约后一直不变；浮动利率每季随市场报价调整一次。贷款可以提前还，不收费用；抵押贷款一年内提前还要收还款金额的 0.5%。向银行正式申请前，建议先看行情比价——申请次数太密，银行会更谨慎。并购贷款不在这里申请：收购谈成签约后，在并购那边对着那笔交易申请，最多贷成交价的一半，按季还本。</div>';
}
function bankFinanceCreditHtml(r) {
  var f = r.credit.factors || {};
  var ev = (r.credit.events || []).map(function (e) {
    return '<div class="kvR"><span>' + (typeof fmtDate === 'function' ? fmtDate(e.day) : '第 ' + e.day + ' 天') + ' · ' + _bankEsc(e.why || '') + '</span><b style="color:' + (e.delta >= 0 ? '#7BC98F' : '#FF9D9D') + '">' + (e.delta >= 0 ? '+' : '') + e.delta + ' 分</b></div>';
  }).join('');
  return '<h4>企业信用</h4>' +
    '<div class="kvR"><span>信用评分</span><b style="font-size:16px">' + r.credit.score + ' 分</b></div>' +
    '<div class="kvR"><span>信用等级</span><b>' + _bankEsc(r.credit.grade) + ' 级</b></div>' +
    '<div class="kvR"><span>纳税信用等级</span><b>' + _bankEsc(f.taxGrade || 'B') + ' 级</b></div>' +
    '<div class="kvR"><span>还款记录</span><b>' + (f.repay != null ? f.repay : '—') + ' 分</b></div>' +
    '<div class="kvR"><span>纳税记录</span><b>' + (f.tax != null ? f.tax : '—') + ' 分</b></div>' +
    '<div class="kvR"><span>账户往来</span><b>' + (f.flow != null ? f.flow : '—') + ' 分</b></div>' +
    '<div class="kvR"><span>经营规模</span><b>' + (f.scale != null ? f.scale : '—') + ' 分</b></div>' +
    (ev ? '<h4 style="margin-top:12px">近期变化</h4>' + ev : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">信用评分近期没有变化。按时还款、按期纳税，评分会慢慢涨；逾期一次，掉得很快。</div>');
}
function bankFinanceHome(el, B, dept) {
  if (!el) return;
  var r = bankReport();
  var st = bankStateData();
  var tabs = [['market', '今日行情'], ['deposits', '存款'], ['loans', '贷款'], ['credit', '企业信用']];
  var body = '';
  if (bankFinTab === 'deposits') body = bankFinanceDepositsHtml(r);
  else if (bankFinTab === 'loans') body = bankFinanceLoansHtml(r);
  else if (bankFinTab === 'credit') body = bankFinanceCreditHtml(r);
  else body = bankFinanceMarketHtml(r);
  var bankOpts = BANK_PARAMS.banks.map(function (p) { return '<option value="' + p.id + '"' + (p.id === r.mainBankId ? ' selected' : '') + '>' + _bankEsc(p.name) + '</option>'; }).join('');
  el.innerHTML =
    '<div class="kpiRow">' + bankKpis().map(function (k) { return '<div class="kpiS glass"><div class="l">' + k[0] + '</div><div class="v" style="font-size:17px">' + k[1] + '</div></div>'; }).join('') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>基本户</h4>' +
    '<div class="kvR"><span>现在的基本户</span><b>' + _bankEsc(r.mainBank ? r.mainBank.name : '') + '</b></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px"><label style="font-size:12px;color:var(--mut);font-weight:700">迁到<br><select id="bkMainBank" style="min-height:36px">' + bankOpts + '</select></label>' +
    '<button class="actBtn" id="bkMainGo">更换基本户</button></div>' +
    '<div id="bkMainMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">工资、税款和新贷款都走基本户。换行后，原来签下的贷款还留在原行，不跟着走。</div></div>' +
    '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' + tabs.map(function (t) { return '<button class="actBtn' + (bankFinTab === t[0] ? '' : ' blue') + '" data-bank-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div class="miniCard glass">' + body + '</div>';
  /* 绑定（DOM 守卫：沙箱桩元素没有真实行为时静默跳过） */
  try {
    el.querySelectorAll('[data-bank-tab]').forEach(function (b) { b.addEventListener('click', function () { bankFinTab = b.dataset.bankTab; bankFinanceHome(el, B, dept); }); });
    var mainGo = el.querySelector('#bkMainGo');
    if (mainGo) mainGo.addEventListener('click', function () {
      var sel = el.querySelector('#bkMainBank'); var msg = el.querySelector('#bkMainMsg');
      var res = bankChangeMainBank(sel ? sel.value : r.mainBankId);
      if (msg) { msg.textContent = res.ok ? '✔ 基本户已迁至' + (bankById(st.mainBankId) || {}).name + '。' : res.reason; msg.style.color = res.ok ? '#7BC98F' : '#FF9D9D'; }
      if (res.ok) bankFinanceHome(el, B, dept);
    });
    var depGo = el.querySelector('#bkDepGo');
    if (depGo) depGo.addEventListener('click', function () {
      var g = function (id) { var n = el.querySelector(id); return n ? n.value : null; };
      var res = bankPlaceDeposit(g('#bkDepKind'), g('#bkDepBank'), +g('#bkDepAmt') || 0, +g('#bkDepTerm') || 365);
      var msg = el.querySelector('#bkDepMsg');
      if (msg) { msg.textContent = res.ok ? '✔ 已存入，年利率 ' + _bankPct(res.deposit.rate) + '，到期日 ' + (typeof fmtDate === 'function' ? fmtDate(res.deposit.maturityDay) : res.deposit.maturityDay) + '。' : res.reason; msg.style.color = res.ok ? '#7BC98F' : '#FF9D9D'; }
      if (res.ok) bankFinanceHome(el, B, dept);
    });
    el.querySelectorAll('[data-bank-redeem]').forEach(function (b) { b.addEventListener('click', function () { var res = bankRedeemDeposit(b.dataset.bankRedeem, {}); if (res.ok) bankFinanceHome(el, B, dept); }); });
    var loanGo = el.querySelector('#bkLoanGo');
    if (loanGo) loanGo.addEventListener('click', function () {
      var g = function (id) { var n = el.querySelector(id); return n ? n.value : null; };
      var res = bankApplyLoan(g('#bkLoanBank'), g('#bkLoanKind'), +g('#bkLoanAmt') || 0, g('#bkLoanRateType'), +g('#bkLoanTerm') || 365, { collateralValue: +g('#bkLoanColl') || 0, collateralType: 'equip' });
      var msg = el.querySelector('#bkLoanMsg');
      if (msg) { msg.textContent = res.ok ? '✔ 已提交，银行约 ' + res.approveDays + ' 天出结果，放款日以银行通知为准。' : res.reason; msg.style.color = res.ok ? '#7BC98F' : '#FF9D9D'; }
      if (res.ok) bankFinanceHome(el, B, dept);
    });
    el.querySelectorAll('[data-bank-repay]').forEach(function (b) { b.addEventListener('click', function () {
      var inp = el.querySelector('#bkRepayAmt-' + b.dataset.bankRepay);
      var res = bankRepayLoan(b.dataset.bankRepay, inp ? (+inp.value || 0) : 0);
      if (res.ok) bankFinanceHome(el, B, dept);
    }); });
  } catch (e) {}
  return el;
}
/* 兼容入口名：财务中心 sp 分支与外部调用都可用 */
function renderBankFinance(el, B, dept) { return bankFinanceHome(el, B, dept); }

try { bankInstall(); } catch (e) {}
