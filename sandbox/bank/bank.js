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

  /* v2.53 门店收单（数值全集中于此）：签约后各店每日营收按收款方式拆分，
   * 现金不收费，扫码 / 刷卡按签约行费率按日扣手续费。占比为全公司统一
   * 口径（现金 15% / 扫码 60% / 刷卡 25%）；费率按各行定位定：零售与
   * 本地行扫码便宜，大行居中。没签约不扣一分钱，开局零变化。 */
  acquire: {
    mix: { cash: 0.15, scan: 0.60, card: 0.25 },
    rates: { // {scan: 扫码费率, card: 刷卡费率}（小数）
      icbc:  { scan: 0.0030, card: 0.0050 }, ccb:   { scan: 0.0030, card: 0.0050 },
      boc:   { scan: 0.0032, card: 0.0052 }, abc:   { scan: 0.0028, card: 0.0048 },
      cmb:   { scan: 0.0025, card: 0.0045 }, bcom:  { scan: 0.0030, card: 0.0050 },
      cib:   { scan: 0.0028, card: 0.0048 }, spdb:  { scan: 0.0029, card: 0.0049 },
      citic: { scan: 0.0031, card: 0.0051 }, cmbc:  { scan: 0.0027, card: 0.0047 },
      pab:   { scan: 0.0026, card: 0.0046 }, ceb:   { scan: 0.0029, card: 0.0049 },
      psbc:  { scan: 0.0024, card: 0.0044 }, gzcb:  { scan: 0.0025, card: 0.0045 },
      gzrcb: { scan: 0.0023, card: 0.0043 },
    },
    historyCap: 90,            // 收单日结留痕上限（天）
    revHistoryCap: 90,         // v2.54 各店逐日营收历史上限（天），随收单账一起存档
  },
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
    acquire: null,             // v2.53 收单签约：签约后才建（见 bankSignAcquire），没签恒 null、不扣费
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
  /* v2.53 收单旧档懒补齐：只有真签过（acquireBankId 在）才补结算账，
   * 结算基线对齐到今天不回放历史；没签过保持 null，零变化、防串档。 */
  if (st.acquire && (typeof st.acquire !== 'object' || !bankById(st.acquire.bankId))) st.acquire = null;
  if (!st.acquire && st.acquireBankId && bankById(st.acquireBankId)) {
    st.acquire = { bankId: st.acquireBankId, sinceDay: day, lastSettleDay: day, feeDue: 0, totalFee: 0, totalVolume: 0, history: [], revHistory: [] };
  }
  if (st.acquire) {
    st.acquireBankId = st.acquire.bankId;
    if (typeof st.acquire.lastSettleDay !== 'number') st.acquire.lastSettleDay = day;
    if (typeof st.acquire.sinceDay !== 'number') st.acquire.sinceDay = st.acquire.lastSettleDay;
    if (typeof st.acquire.feeDue !== 'number') st.acquire.feeDue = 0;
    if (typeof st.acquire.totalFee !== 'number') st.acquire.totalFee = 0;
    if (typeof st.acquire.totalVolume !== 'number') st.acquire.totalVolume = 0;
    if (!Array.isArray(st.acquire.history)) st.acquire.history = [];
    /* v2.54 逐日营收历史懒补齐/自愈：旧档没有就从空开始（旧日子营收
     * 暂无、绝不回填编数）；残缺条目剔掉、同一天只留头一条、按天
     * 排序、封顶 90 天，防串档把别的日子算进来。 */
    if (!Array.isArray(st.acquire.revHistory)) st.acquire.revHistory = [];
    var seenRevDay = {};
    st.acquire.revHistory = st.acquire.revHistory.filter(function (r) {
      if (!r || typeof r !== 'object' || typeof r.day !== 'number' || !isFinite(r.day)) return false;
      if (typeof r.revenue !== 'number' || !isFinite(r.revenue) || r.revenue < 0) return false;
      var d = Math.round(r.day);
      if (seenRevDay[d]) return false;
      seenRevDay[d] = true; r.day = d; r.revenue = Math.round(r.revenue);
      if (!Array.isArray(r.stores)) r.stores = [];
      return true;
    }).sort(function (a, b) { return a.day - b.day; });
    if (st.acquire.revHistory.length > BANK_PARAMS.acquire.revHistoryCap)
      st.acquire.revHistory.splice(0, st.acquire.revHistory.length - BANK_PARAMS.acquire.revHistoryCap);
  } else st.acquireBankId = null;
  if (typeof _bankDeepHeal === 'function') _bankDeepHeal(st);
  if (typeof _bankV249Heal === 'function') _bankV249Heal(st);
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
  var loans = (st.bankLoans || []).reduce(function (n, ln) { return n + ((ln.status === 'active' || ln.status === 'overdue') ? (ln.balance || 0) : 0); }, 0);
  /* 公司债券也是公司要还的钱，与贷款一并计入债务总额（v2.33 银团与债券） */
  return loans + (typeof bankBondBalance === 'function' ? bankBondBalance() : 0);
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
  (st.bankLoans || []).forEach(function (ln) {
    if (ln.status !== 'active' && ln.status !== 'overdue') return;
    if (ln.kind === 'synd' && Array.isArray(ln.members)) {
      /* 银团贷款按各行份额占用各自额度，牵头行不独占整笔 */
      ln.members.forEach(function (m) { if (m.bankId === bankId) used += m.balance || 0; });
    } else if (ln.bankId === bankId) used += ln.balance || 0;
  });
  (st.applications || []).forEach(function (a) { if (a.bankId === bankId && a.status === '审批中') used += a.amount || 0; });
  /* 有追索保理的预付金额占用该行授信（v2.49）；无追索的债权已卖断，不占用 */
  if (st.v249 && Array.isArray(st.v249.factors)) st.v249.factors.forEach(function (f) {
    if (f && f.bankId === bankId && f.recourse && f.status === '待收') used += f.advance || 0;
  });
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
/* 银行收紧（城里的动静，v2.38）：收紧期间新贷款利率上浮、额度打折。
 * 只读 wevLoanPenalty()，事件过去即恢复平常；世界事件未拼入时恒为平常值，
 * 开局数字不变。已签合同的利率不回头改，只管新申请。 */
function bankTighteningPenalty() {
  var out = { active: false, rateAddBp: 0, limitMul: 1, reserveYuan: 0, note: '' };
  try {
    if (typeof wevLoanPenalty === 'function') {
      var p = wevLoanPenalty();
      if (p && p.active && (p.rateAddBp > 0 || (typeof p.limitMul === 'number' && p.limitMul < 1))) {
        out.active = true;
        out.rateAddBp = Math.max(0, Math.round(p.rateAddBp || 0));
        out.limitMul = (typeof p.limitMul === 'number' && p.limitMul > 0 && p.limitMul < 1) ? p.limitMul : 1;
        out.reserveYuan = Math.max(0, Math.round(p.reserveYuan || 0));
        out.note = p.note || '';
      }
    }
  } catch (e) {}
  return out;
}
/* v2.42 创始人个人声誉进银行条件：报价与额度各消费一次（financingBp 只进
 * bankRefreshQuotes 的新贷款报价，lineFactor 只进这里的可借额度），有界封顶
 * （报价 ∓30 个基点、额度 ±6%）；抵押贷款看抵押物，报价不吃这一条。
 * 创始人域未拼入时恒为平常值，银行数字与旧版逐位一致。已签合同不回头改。 */
function bankFounderRep() {
  var out = { score: null, rateBp: 0, lineFactor: 1, note: '' };
  try {
    if (typeof fdr2ReputationImpact === 'function') {
      var r = fdr2ReputationImpact();
      if (r && typeof r.financingBp === 'number' && isFinite(r.financingBp)) {
        out.rateBp = Math.max(-30, Math.min(30, Math.round(r.financingBp)));
      }
      if (r && typeof r.lineFactor === 'number' && isFinite(r.lineFactor) && r.lineFactor > 0) {
        out.lineFactor = Math.max(0.94, Math.min(1.06, r.lineFactor));
      }
      if (r && typeof r.score === 'number') out.score = r.score;
      if (r && r.bankText) out.note = r.bankText;
    }
  } catch (e) {}
  return out;
}
/* v2.51 公司治理进银行报价：只读 governanceFinanceEffect() 的 rateBp
 * 一截（出口已封顶 -30~+20），只进 bankRefreshQuotes 的新贷款报价
 * 一次；估值倍率那截归估值报告，不在这里重复。没立董事会/监事会
 * 或治理域未拼入时恒 0，开局报价逐位不变。已签合同不回头改，
 * 抵押贷款看抵押物、报价不吃这一条（同老板名声口径）。 */
function bankGovernanceBp() {
  var out = { started: false, score: 0, rateBp: 0, note: '' };
  try {
    if (typeof governanceFinanceEffect === 'function') {
      var r = governanceFinanceEffect() || {};
      if (r.started && typeof r.rateBp === 'number' && isFinite(r.rateBp)) {
        out.started = true;
        out.rateBp = Math.max(-30, Math.min(20, Math.round(r.rateBp)));
        if (typeof r.score === 'number' && isFinite(r.score)) out.score = r.score;
        if (r.text) out.note = r.text;
      }
    }
  } catch (e) {}
  return out;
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
  var founderRep = bankFounderRep();
  var lineBeforeFounderRep = line;
  if (founderRep.lineFactor !== 1) line = Math.round(line * founderRep.lineFactor);
  var tighten = bankTighteningPenalty();
  var lineBeforeTighten = line;
  if (tighten.active && tighten.limitMul < 1) line = Math.round(line * tighten.limitMul);
  /* v2.49 授信组合调整（银行已批复的增减额）与绿色评级额度倾斜：
   * 没申请过调整、没参加绿色评级时两项恒为 0 / 1，开局额度逐位不变。 */
  var lineAdj = (typeof _bankLineAdjYuan === 'function') ? _bankLineAdjYuan(st, bankId) : 0;
  if (lineAdj) line = Math.max(0, line + lineAdj);
  var esgTilt = (typeof _bankEsgLineTilt === 'function') ? _bankEsgLineTilt(bankId) : 1;
  if (esgTilt !== 1) line = Math.round(line * esgTilt);
  /* v3.28 银行家底：坏账与资本决定放款松紧，只乘新授信额度
   * 这一处（地板与豁免已在 bank-bs-ops 内算好）；没接上恒 1，
   * 已签合同不回头改。 */
  try {
    if (typeof bankCreditFactor === 'function') {
      var _bsF = bankCreditFactor();
      if (typeof _bsF === 'number' && isFinite(_bsF) && _bsF > 0 && _bsF !== 1) line = Math.round(line * _bsF);
      /* v3.31 自家负债率过高时新授信再打一截折（0.90–1.00，
       * 只认负债率，与银行家底各管一截防双计；开局恒 1）。 */
      if (typeof fin3CreditFactor === 'function') { var _f3F = fin3CreditFactor(); if (typeof _f3F === 'number' && isFinite(_f3F) && _f3F > 0 && _f3F !== 1) line = Math.round(line * _f3F); }
    }
  } catch (e) {}
  var used = bankUsedLine(bankId);
  return { line: line, used: used, left: Math.max(0, line - used), coeff: tier.coeff, relCoeff: relCoeff, quotaFactor: quotaFactor,
    lineAdj: lineAdj, esgLineTilt: esgTilt,
    founderRepScore: founderRep.score, founderRepLineFactor: founderRep.lineFactor,
    lineBeforeFounderRep: lineBeforeFounderRep,
    tightenActive: tighten.active, tightenLimitMul: tighten.limitMul, lineBeforeTighten: lineBeforeTighten };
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
  var tighten = bankTighteningPenalty();
  var founderRep = bankFounderRep();
  var govBp = bankGovernanceBp();
  /* 同日缓存也要看收紧与老板名声有没有变：捐款、审查落定当天报价就得跟上 */
  var esgBpNow = (typeof _bankEsgQuoteBp === 'function') ? _bankEsgQuoteBp(st.mainBankId) : 0;
  /* v3.27 宏观形势：基准利率高低决定新贷款利息贵贱，系数进
   * 每日报价合成这一处（显示与申请同价）；形势变了同日缓存
   * 也要重算。开局形势平稳恒 1。 */
  var macroLoanF = 1;
  try {
    if (typeof macroLoanCostFactor === 'function') {
      var _mlf = macroLoanCostFactor();
      if (typeof _mlf === 'number' && isFinite(_mlf) && _mlf > 0) macroLoanF = _mlf;
    }
  } catch (e) {}
  if (!force && st.market.day === day && st.market.quotes && st.market.quotes[st.mainBankId]
    && (st.market.tightenBp || 0) === tighten.rateAddBp
    && (st.market.founderRepBp || 0) === founderRep.rateBp
    && (st.market.govBp || 0) === govBp.rateBp
    && (st.market.macroLoanF || 1) === macroLoanF
    && (st.market.esgBp || 0) === esgBpNow) return st.market.quotes;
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
    /* 银行收紧期间（v2.38）：各行新贷款报价一律上浮，不走日变动钳制，
     * 事件过去即恢复；额度折扣在 bankCreditLine 里另算。 */
    if (tighten.active && tighten.rateAddBp > 0) {
      ['loanCredit', 'loanOp', 'loanMortgage', 'loanAcq'].forEach(function (f) {
        raw[f] = Math.round((raw[f] + tighten.rateAddBp / 10000) * 10000) / 10000;
        if (pq && typeof pq[f] === 'number') raw.dir[f] = Math.round((raw[f] - pq[f]) * 10000);
      });
      raw.tightenBp = tighten.rateAddBp;
      raw.tightenLimitMul = tighten.limitMul;
      raw.quotaLabel = '额度偏紧';
    }
    /* 老板名声（v2.42）：信用/经营/并购新贷款报价按名声便宜或贵一截，
     * 不走日变动钳制、名声一变当天跟上；抵押贷款看抵押物，不动。
     * 下限照旧不压穿贷款市场报价利率，已签合同不回头改。 */
    if (founderRep.rateBp !== 0) {
      ['loanCredit', 'loanOp', 'loanAcq'].forEach(function (f) {
        raw[f] = Math.round((raw[f] + founderRep.rateBp / 10000) * 10000) / 10000;
        if (f === 'loanCredit') raw[f] = Math.max(raw[f], st.lpr.y1);
        if (f === 'loanOp') raw[f] = Math.max(raw[f], st.lpr.y1 + 0.001);
        if (f === 'loanAcq') raw[f] = Math.max(raw[f], st.lpr.y5);
        if (pq && typeof pq[f] === 'number') raw.dir[f] = Math.round((raw[f] - pq[f]) * 10000);
      });
    }
    raw.founderRepBp = founderRep.rateBp;
    raw.founderRepScore = founderRep.score;
    /* 绿色评级（v2.49）：参加评级后，部分银行的新贷款报价按评级便宜或贵一截，
     * 封顶 ±20 个基点，只进新报价、已签合同不回改；没参加评级恒为 0。 */
    var esgBp = (typeof _bankEsgQuoteBp === 'function') ? _bankEsgQuoteBp(prof.id) : 0;
    if (esgBp !== 0) {
      ['loanCredit', 'loanOp', 'loanAcq'].forEach(function (f) {
        raw[f] = Math.round((raw[f] + esgBp / 10000) * 10000) / 10000;
        if (f === 'loanCredit') raw[f] = Math.max(raw[f], st.lpr.y1);
        if (f === 'loanOp') raw[f] = Math.max(raw[f], st.lpr.y1 + 0.001);
        if (f === 'loanAcq') raw[f] = Math.max(raw[f], st.lpr.y5);
        if (pq && typeof pq[f] === 'number') raw.dir[f] = Math.round((raw[f] - pq[f]) * 10000);
      });
    }
    raw.esgBp = esgBp;
    /* 公司治理（v2.51）：董事会/监事会齐整与否进新贷款报价一截，
     * 封顶 -30~+20 个基点，不走日变动钳制、治理一变当天跟上；
     * 抵押贷款看抵押物，不动。没立起来恒 0。 */
    if (govBp.rateBp !== 0) {
      ['loanCredit', 'loanOp', 'loanAcq'].forEach(function (f) {
        raw[f] = Math.round((raw[f] + govBp.rateBp / 10000) * 10000) / 10000;
        if (f === 'loanCredit') raw[f] = Math.max(raw[f], st.lpr.y1);
        if (f === 'loanOp') raw[f] = Math.max(raw[f], st.lpr.y1 + 0.001);
        if (f === 'loanAcq') raw[f] = Math.max(raw[f], st.lpr.y5);
        if (pq && typeof pq[f] === 'number') raw.dir[f] = Math.round((raw[f] - pq[f]) * 10000);
      });
    }
    raw.govBp = govBp.rateBp;
    raw.govScore = govBp.started ? govBp.score : null;
    /* v3.27 宏观形势：新贷款报价利率乘宏观系数一处（四类贷款
     * 同口径，下限照旧不压穿贷款市场报价利率；存款报价不动，
     * 已签合同读合同自己的 rate，不回头改）。 */
    if (macroLoanF !== 1) {
      ['loanCredit', 'loanOp', 'loanMortgage', 'loanAcq'].forEach(function (f) {
        raw[f] = Math.round(raw[f] * macroLoanF * 10000) / 10000;
        if (f === 'loanCredit' || f === 'loanMortgage') raw[f] = Math.max(raw[f], st.lpr.y1);
        if (f === 'loanOp') raw[f] = Math.max(raw[f], st.lpr.y1 + 0.001);
        if (f === 'loanAcq') raw[f] = Math.max(raw[f], st.lpr.y5);
        if (pq && typeof pq[f] === 'number') raw.dir[f] = Math.round((raw[f] - pq[f]) * 10000);
      });
    }
    raw.macroLoanF = macroLoanF;
    quotes[prof.id] = raw;
  });
  if (st.market.day !== day) st.market.prevQuotes = st.market.quotes || {};
  st.market.quotes = quotes;
  st.market.tightenBp = tighten.rateAddBp;
  st.market.founderRepBp = founderRep.rateBp;
  st.market.govBp = govBp.rateBp;
  st.market.macroLoanF = macroLoanF;
  st.market.esgBp = esgBpNow;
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
  if (typeof _bankCovenantFrozen === 'function' && _bankCovenantFrozen()) return { ok: false, reason: '公司触碰了与银行的借款约定，新借款已被冻结，先把约定事项处理好' };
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
  if (typeof _bankCovenantFrozen === 'function' && _bankCovenantFrozen()) return { ok: false, reason: '公司触碰了与银行的借款约定，新借款已被冻结，先把约定事项处理好' };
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
  if (app.kind === 'green') {
    ln.purpose = app.purpose || '绿色项目'; ln.projectType = app.projectType || null;
    if (typeof _bankGreenProjectStart === 'function') _bankGreenProjectStart(ln, app);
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
      if (ln.kind === 'synd' && typeof _bankSyndSyncMembers === 'function') _bankSyndSyncMembers(ln);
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
    _bankLedger(bankStateData(), '还款', (ln.kind === 'synd' ? '银团贷款' : (ln.kind === 'payfin' ? '供应商付款融资' : (ln.kind === 'factor' ? '保理追索款' : '并购贷款'))) + '逾期期次已补齐，利率恢复为 ' + _bankPct(ln.rate));
  }
}
function _bankAcqInstallments(day) {
  var st = bankStateData();
  (st.bankLoans || []).forEach(function (ln) {
    if (!ln || (ln.kind !== 'acq' && ln.kind !== 'synd' && ln.kind !== 'payfin' && ln.kind !== 'factor') || !Array.isArray(ln.schedule)) return;
    if (ln.status !== 'active' && ln.status !== 'overdue') return;
    ln.schedule.forEach(function (inst) {
      if ((inst.status !== '待付' && inst.status !== '逾期') || !inst.dueDay || day < inst.dueDay || inst.amt <= 0) return;
      var prof = bankById(ln.bankId);
      var paid = false;
      try { paid = GAME.mut.money.spend(inst.amt, (ln.kind === 'synd' ? '银团贷款' : (ln.kind === 'payfin' ? '供应商付款融资' : (ln.kind === 'factor' ? '保理追索款' : '并购贷款'))) + '第 ' + inst.n + ' 期还款'); } catch (e) { paid = false; }
      if (paid) {
        var wasOverdue = inst.status === '逾期';
        ln.balance = Math.max(0, ln.balance - inst.amt);
        try { GAME.state.money.loan -= inst.amt; } catch (e) {}
        if (ln.kind === 'synd' && typeof _bankSyndSyncMembers === 'function') _bankSyndSyncMembers(ln);
        inst.status = '已付'; inst.paidDay = day; inst.amt = 0;
        _bankLedger(st, '还款', (prof ? prof.name : '') + (ln.kind === 'synd' ? '牵头的银团贷款' : (ln.kind === 'payfin' ? '供应商付款融资' : (ln.kind === 'factor' ? '保理追索款' : '并购贷款'))) + '第 ' + inst.n + ' 期本金已还' + (wasOverdue ? '（逾期补付）' : ''), inst.origAmt);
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
              GAME.mut.credit.record('信贷', '逾期', ln.id, { amount: inst.amt, level: '不良', note: (ln.kind === 'synd' ? '银团贷款' : (ln.kind === 'payfin' ? '供应商付款融资' : (ln.kind === 'factor' ? '保理追索款' : '并购贷款'))) + '第 ' + inst.n + ' 期到期未还' });
          } catch (e) {}
          st.credit.events.push({ day: day, delta: -BANK_PARAMS.overdueScoreHit, why: (ln.kind === 'synd' ? '银团贷款' : (ln.kind === 'payfin' ? '供应商付款融资' : (ln.kind === 'factor' ? '保理追索款' : '并购贷款'))) + '到期未还' });
        }
        _bankLedger(st, '逾期', (prof ? prof.name : '') + (ln.kind === 'synd' ? '牵头的银团贷款' : (ln.kind === 'payfin' ? '供应商付款融资' : (ln.kind === 'factor' ? '保理追索款' : '并购贷款'))) + '第 ' + inst.n + ' 期到期未还，已按约定上浮利率计息');
        try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', (prof ? prof.name : '银行') + (ln.kind === 'synd' ? '牵头的银团贷款' : (ln.kind === 'payfin' ? '供应商付款融资' : (ln.kind === 'factor' ? '保理追索款' : '并购贷款'))) + '第 ' + inst.n + ' 期到期了，账上现金不够没还上，逾期后利率已上浮，尽快补上。', '经营'); } catch (e) {}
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
  if ((ln.kind === 'mortgage' || ln.kind === 'synd') && day - ln.takenDay < 365) fee = Math.round(amount * BANK_PARAMS.mortgageEarlyFeeRate);
  var totalPay = amount + fee;
  if (bankCash() < totalPay) return { ok: false, reason: '可用现金不足' };
  var paid = false;
  try { paid = GAME.mut.money.spend(totalPay, '偿还银行贷款'); } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: '付款失败' };
  ln.balance -= amount;
  try { GAME.state.money.loan -= amount; } catch (e) {}
  if (ln.kind === 'synd' && typeof _bankSyndSyncMembers === 'function') _bankSyndSyncMembers(ln);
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
  if (ln.kind === 'synd' && Array.isArray(ln.members)) ln.members.forEach(function (m) { if (m.bankId !== ln.bankId) _bankRel(st, m.bankId).volume += Math.round(amount * (m.share || 0)); });
  var prof = bankById(ln.bankId);
  _bankLedger(st, '还款', '偿还' + (prof ? prof.name : '') + (ln.kind === 'synd' ? '牵头的银团' : '') + '贷款 ' + _bankMoney(amount) + (fee ? '，提前还款费用 ' + _bankMoney(fee) : '') + (closed ? '，已结清' : ''), totalPay);
  _bankEmit('repayBankLoan');
  return { ok: true, paid: amount, fee: fee, closed: closed };
}
/* 早付折扣（v2.53 落地）：经银行把一笔还没到期的供应商货款提前付清，
 * 用的是公司自己的现金（不是借款）：折扣按与供应商谈下的条款算（供应
 * 链那边谈，见 kitchenNegotiateEarlyPay），现金只出折后额、应付整笔
 * 销账。须先在付款行有户。与供应商付款融资分清：那是银行先垫钱、
 * 公司欠银行一笔贷款；这里付完不欠银行任何钱，绝不双扣。
 * opts: { payableId, bankId }（bankId 缺省基本户行）。 */
function bankPaySupplierEarly(opts) {
  opts = (opts && typeof opts === 'object') ? opts : { payableId: opts };
  var st = bankStateData();
  var bankId = opts.bankId || st.mainBankId;
  var prof = bankById(bankId);
  if (!prof) return { ok: false, reason: '没有这家银行' };
  var hasAcct = st.accounts.some(function (a) { return a.bankId === bankId; });
  if (!hasAcct) return { ok: false, reason: '公司在' + prof.name + '还没有户，先开立一般户再经这家行付款' };
  if (!opts.payableId) return { ok: false, reason: '先选一笔还没付的货款，银行才知道把钱付给哪家供应商' };
  var payFn = null;
  try {
    if (typeof kitchenPayPayableEarly === 'function') payFn = kitchenPayPayableEarly;
    else if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.kitchen && typeof GAME.mut.kitchen.payPayableEarly === 'function')
      payFn = function (id, o) { return GAME.mut.kitchen.payPayableEarly(id, o); };
  } catch (e) {}
  if (!payFn) return { ok: false, reason: '这笔货款先到供应链中心去付，那边账上才对得上' };
  var res = payFn(opts.payableId, { viaBankName: prof.name });
  if (!res || !res.ok) return res || { ok: false, reason: '这笔货款没付成' };
  var rel = _bankRel(st, bankId); rel.volume += res.paid; rel.deals++;
  _bankLedger(st, '早付货款', '经' + prof.name + '提前付清' + res.supName + '货款 ' + _bankMoney(res.paid) +
    (res.discount ? '，早付折扣省 ' + _bankMoney(res.discount) : '') + '，用的是公司自己的钱，不欠银行', res.paid);
  _bankEmit('paySupplierEarly');
  res.bankId = bankId; res.bankName = prof.name;
  return res;
}
function bankAskBankPay(opts) { return (typeof bankSupplierPayFinance === 'function') ? bankSupplierPayFinance(opts || {}) : { ok: false, reason: '这项业务这家银行还没对公司开放' }; }
/* 工资代发签约（v2.51 补入口）：工资改由签约行逐月代发到员工卡上。
 * 须先在这家行有户（基本户或一般户）；签约本身不收费、不动现金，
 * 往后银行看公司往来时，代发走基本户的那份流水沉淀照常算（见信用分
 * 账户往来项）。换行签约即改走新行，旧约自动作废。 */
function bankSignPayroll(bankId) {
  var st = bankStateData();
  bankId = bankId || st.mainBankId;
  var prof = bankById(bankId); if (!prof) return { ok: false, reason: '没有这家银行' };
  if (st.payrollBankId === bankId) return { ok: true, reason: '工资已经由' + prof.name + '代发', payrollBankId: bankId };
  var hasAcct = st.accounts.some(function (a) { return a.bankId === bankId; });
  if (!hasAcct) return { ok: false, reason: '公司在' + prof.name + '还没有户，先开立一般户再签代发' };
  var old = st.payrollBankId ? bankById(st.payrollBankId) : null;
  st.payrollBankId = bankId;
  _bankRel(st, bankId);
  _bankLedger(st, '代发工资', (old ? '工资代发由' + old.name + '改到' + prof.name : '与' + prof.name + '签下工资代发，往后工资由这家行发到员工卡上'));
  _bankEmit('signPayroll');
  return { ok: true, payrollBankId: bankId };
}
/* 门店收单签约（v2.53 落地）：各店收款改走签约行结算。须先在这家行
 * 有户（仿工资代发）；签约本身不收费，往后按日扣手续费：各店当日
 * 营收按现金 15% / 扫码 60% / 刷卡 25% 拆分，现金不收费，扫码与
 * 刷卡按这家行的费率（BANK_PARAMS.acquire.rates）算。换行改签旧约
 * 作废、从新行费率起算；没签约不扣一分钱。 */
function bankAcquireRate(bankId) {
  return BANK_PARAMS.acquire.rates[bankId] || null;
}
function bankSignAcquire(bankId) {
  var st = bankStateData();
  bankId = bankId || st.mainBankId;
  var prof = bankById(bankId); if (!prof) return { ok: false, reason: '没有这家银行' };
  var rate = bankAcquireRate(bankId);
  if (!rate) return { ok: false, reason: prof.name + '还没给公司报收单费率' };
  if (st.acquire && st.acquire.bankId === bankId) {
    return { ok: true, reason: '门店收单已经签在' + prof.name, acquireBankId: bankId, rate: rate };
  }
  var hasAcct = st.accounts.some(function (a) { return a.bankId === bankId; });
  if (!hasAcct) return { ok: false, reason: '公司在' + prof.name + '还没有户，先开立一般户再签收单' };
  var old = st.acquire ? bankById(st.acquire.bankId) : null;
  var day = _bankDay();
  /* 换行改签前先把旧约没结清的日子按逐日营收历史结清（旧行费率），
   * 逐日营收历史随新约带走、不丢也不重算。 */
  if (st.acquire) bankAcquireSettle(day);
  st.acquire = { bankId: bankId, sinceDay: day, lastSettleDay: day,
    feeDue: st.acquire ? (st.acquire.feeDue || 0) : 0,
    totalFee: st.acquire ? (st.acquire.totalFee || 0) : 0,
    totalVolume: st.acquire ? (st.acquire.totalVolume || 0) : 0,
    history: st.acquire ? (st.acquire.history || []) : [],
    revHistory: st.acquire ? (st.acquire.revHistory || []) : [] };
  st.acquireBankId = bankId;
  _bankRel(st, bankId);
  _bankLedger(st, '收单签约', (old ? '门店收单由' + old.name + '改签到' + prof.name + '，旧约作废' :
    '与' + prof.name + '签下门店收单，往后各店扫码刷卡的钱经这家行结算') +
    '：扫码费率 ' + _bankPct(rate.scan) + '、刷卡费率 ' + _bankPct(rate.card) + '，手续费按日扣');
  _bankEmit('signAcquire');
  return { ok: true, acquireBankId: bankId, rate: rate };
}
/* 各店当日营收合计（真实读数：门店今日营收之和，读不到为 0 不编数） */
function _bankStoreRevenueToday() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeRevenueTotal === 'function') {
      var t = +GAME.sel.storeRevenueTotal();
      if (t > 0) return Math.round(t);
    }
  } catch (e) {}
  try {
    var list = (GAME.state.stores && GAME.state.stores.list) || [];
    return Math.round(list.reduce(function (n, s) { return n + Math.max(0, (s && s.revenue) || 0); }, 0));
  } catch (e) { return 0; }
}
/* 眼下真实的日子（不受补跑处理日影响）：用来分清「今天」与
 * 快进补跑的旧日子。读不到返回 null。 */
function _bankTodayRaw() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time &&
        typeof GAME.state.time.day === 'number' && isFinite(GAME.state.time.day))
      return Math.round(GAME.state.time.day);
  } catch (e) {}
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number' && isFinite(SIM.day))
      return Math.round(SIM.day);
  } catch (e) {}
  return null;
}
/* 某一天各店营收的真实记录（v2.55 快进补跑用）：每日结算留下的
 * 记录里查那一天的营收总额（SIM.cashHistory 的 {day, rev}，结算
 * 时逐日写入、与各店当日营收合计同一口径），最近一次结算
 * （SIM.lastSettle 的 {day, rev, perStore}）对得上那天时把各店
 * 明细一并带上。查不到返回 null——绝不拿推进当刻的读数顶替
 * 旧日子，也不用估算数。 */
function _bankRealRevenueOfDay(day) {
  var stores = null, revenue = null;
  try {
    if (typeof SIM !== 'undefined' && SIM) {
      var ls = SIM.lastSettle;
      if (ls && ls.day === day && typeof ls.rev === 'number' && isFinite(ls.rev) && ls.rev >= 0) {
        revenue = Math.round(ls.rev);
        if (Array.isArray(ls.perStore)) {
          stores = ls.perStore.filter(function (x) { return x && typeof x === 'object'; }).map(function (x) {
            return { id: x.id != null ? x.id : null, name: String(x.store || x.name || ''),
              revenue: Math.max(0, Math.round(+x.rev || 0)) };
          });
        }
      }
      if (Array.isArray(SIM.cashHistory)) {
        for (var i = SIM.cashHistory.length - 1; i >= 0; i--) {
          var h = SIM.cashHistory[i];
          if (h && h.day === day && typeof h.rev === 'number' && isFinite(h.rev) && h.rev >= 0) {
            revenue = Math.round(h.rev);
            break;
          }
        }
      }
    }
  } catch (e) { return null; }
  if (revenue == null) return null;
  return { revenue: revenue, stores: stores || [] };
}
/* v2.54 逐日营收历史：日界把各店当日营收记进收单账（封顶 90 天，
 * 随档保存）。没签收单不记、不落任何新东西，开局零变化；同一天
 * 只记头一回，记过的不改，免得结算过的日子被后来的读数改掉。
 * v2.55 快进修正：补跑旧日子（day 早于今天）时只读那一天的真实
 * 营收记录（_bankRealRevenueOfDay），读不到就不记、结算时标暂无
 * 不收费，绝不把推进当刻的读数填进旧日子；正常逐日推进记今天
 * 的读数，口径不变。 */
function bankRecordStoreRevenue(day) {
  var st = bankStateData();
  var acq = st.acquire;
  if (!acq) return { ok: true, skipped: true, recorded: false };
  day = (typeof day === 'number' && isFinite(day)) ? Math.round(day) : _bankDay();
  /* 签约当天及以前不记：手续费从签约次日起算，那些日子不进历史 */
  if (typeof acq.sinceDay === 'number' && day <= acq.sinceDay && !_bankRevHistoryOf(acq, day))
    return { ok: true, skipped: true, recorded: false, day: day };
  if (!Array.isArray(acq.revHistory)) acq.revHistory = [];
  for (var i = 0; i < acq.revHistory.length; i++) {
    if (acq.revHistory[i] && acq.revHistory[i].day === day)
      return { ok: true, recorded: false, already: true, day: day, revenue: acq.revHistory[i].revenue };
  }
  var stores = [], revenue = null, fromDailyRecord = false;
  var todayRaw = _bankTodayRaw();
  if (todayRaw != null && day < todayRaw) {
    /* 快进补跑的旧日子：只认那一天的真实营收记录，读不到就不记，
     * 结算时如实标暂无、不收费，不拿当刻读数顶替。 */
    var real = _bankRealRevenueOfDay(day);
    if (!real) return { ok: true, skipped: true, recorded: false, missing: true, day: day, revenue: null };
    revenue = real.revenue;
    stores = real.stores;
    fromDailyRecord = true;
  } else {
    try {
      var list = (GAME.state.stores && Array.isArray(GAME.state.stores.list)) ? GAME.state.stores.list : [];
      stores = list.filter(function (s) { return s && typeof s === 'object'; }).map(function (s) {
        return { id: s.id || null, name: s.name || '', revenue: Math.max(0, Math.round(+s.revenue || 0)) };
      });
    } catch (e) { stores = []; }
    revenue = _bankStoreRevenueToday();
  }
  acq.revHistory.push({ day: day, revenue: revenue, stores: stores });
  acq.revHistory.sort(function (a, b) { return a.day - b.day; });
  if (acq.revHistory.length > BANK_PARAMS.acquire.revHistoryCap)
    acq.revHistory.splice(0, acq.revHistory.length - BANK_PARAMS.acquire.revHistoryCap);
  return { ok: true, recorded: true, day: day, revenue: revenue, fromDailyRecord: fromDailyRecord };
}
function _bankRevHistoryOf(acq, day) {
  var list = (acq && Array.isArray(acq.revHistory)) ? acq.revHistory : [];
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].day === day) return list[i];
  return null;
}
/* 收单按日结算（v2.54 改按逐日营收历史逐日结）：只在签约后的日子
 * 扣；漏结的日子逐日补结，每一天按那天记下的各店营收算，不拿今天
 * 的读数顶替旧日子。旧日子营收没记下（签约前/旧档）的如实标
 * 「暂无」、不收手续费、不编数。现金不够扣时手续费先记欠着，
 * 往后日子连同新手续费一起扣，不丢账也不重复扣。 */
function bankAcquireSettle(day) {
  var st = bankStateData();
  var acq = st.acquire;
  if (!acq) return { ok: true, skipped: true, fee: 0 };
  day = (typeof day === 'number' && isFinite(day)) ? Math.round(day) : _bankDay();
  if (day <= acq.lastSettleDay) return { ok: true, skipped: true, fee: 0 };
  var rate = bankAcquireRate(acq.bankId);
  var prof = bankById(acq.bankId);
  var mix = BANK_PARAMS.acquire.mix;
  var totalRevenue = 0, totalScan = 0, totalCard = 0, totalFee = 0, totalPaid = 0;
  var settledDays = 0, missingDays = [];
  /* 单次最多补结 400 天，防异常日子把循环拖死；没结完的留待下回 */
  var upto = Math.min(day, acq.lastSettleDay + 400);
  for (var d = acq.lastSettleDay + 1; d <= upto; d++) {
    var rec = _bankRevHistoryOf(acq, d);
    /* 结到今天这一天时，今天的营收还没记就当场记下再结。更早的
     * 日子（快进补跑）先去每日结算记录里找那天的真实营收，找得
     * 到按真数结，找不到就是暂无、不收费，不拿今天的数顶替。 */
    if (!rec && d === day) { bankRecordStoreRevenue(d); rec = _bankRevHistoryOf(acq, d); }
    else if (!rec && d < day) {
      var todayRaw2 = _bankTodayRaw();
      if (todayRaw2 != null && d < todayRaw2) { bankRecordStoreRevenue(d); rec = _bankRevHistoryOf(acq, d); }
    }
    acq.lastSettleDay = d;
    settledDays++;
    if (!rec || typeof rec.revenue !== 'number') {
      missingDays.push(d);
      acq.history.push({ day: d, bankId: acq.bankId, revenue: null, missing: true,
        cashAmt: null, scanAmt: null, cardAmt: null, fee: 0, paidFee: 0, feeDue: acq.feeDue || 0,
        note: '这一天的各店营收暂无记录，未收手续费' });
      continue;
    }
    var revenue = Math.max(0, Math.round(rec.revenue));
    var scanAmt = Math.round(revenue * mix.scan);
    var cardAmt = Math.round(revenue * mix.card);
    var fee = rate ? Math.round(scanAmt * rate.scan + cardAmt * rate.card) : 0;
    acq.totalVolume += scanAmt + cardAmt;
    var due = (acq.feeDue || 0) + fee;
    var paidFee = 0;
    if (due > 0) {
      var ok = false;
      try { ok = GAME.mut.money.spend(due, '门店收单手续费 · ' + (prof ? prof.name : '')); } catch (e) { ok = false; }
      if (ok) { paidFee = due; acq.feeDue = 0; acq.totalFee += due; }
      else acq.feeDue = due;
    }
    totalRevenue += revenue; totalScan += scanAmt; totalCard += cardAmt;
    totalFee += fee; totalPaid += paidFee;
    acq.history.push({ day: d, bankId: acq.bankId, revenue: revenue,
      cashAmt: Math.round(revenue * mix.cash), scanAmt: scanAmt, cardAmt: cardAmt,
      fee: fee, paidFee: paidFee, feeDue: acq.feeDue });
    if (fee > 0) {
      var rel = _bankRel(st, acq.bankId); rel.volume += scanAmt + cardAmt;
      _bankLedger(st, '收单手续费', (prof ? prof.name : '') + '收单结算（' + _bankDateTxt(d) + '）：各店营收 ' + _bankMoney(revenue) +
        '（扫码 ' + _bankMoney(scanAmt) + '、刷卡 ' + _bankMoney(cardAmt) + '、现金不收费），手续费 ' + _bankMoney(fee) +
        (paidFee >= due ? '已扣' : '账上现金不够，先记欠着，往后一起扣'), fee);
    }
  }
  if (acq.history.length > BANK_PARAMS.acquire.historyCap)
    acq.history.splice(0, acq.history.length - BANK_PARAMS.acquire.historyCap);
  return { ok: true, day: acq.lastSettleDay, revenue: totalRevenue, scanAmt: totalScan,
    cardAmt: totalCard, fee: totalFee, paidFee: totalPaid, feeDue: acq.feeDue || 0,
    settledDays: settledDays, missingDays: missingDays,
    pendingDays: Math.max(0, day - acq.lastSettleDay) };
}
function bankAcquireView() {
  var st = bankStateData();
  var acq = st.acquire;
  return {
    signed: !!acq,
    bankId: acq ? acq.bankId : null,
    bankName: acq ? (bankById(acq.bankId) || {}).name : null,
    sinceDay: acq ? acq.sinceDay : null,
    rate: acq ? bankAcquireRate(acq.bankId) : null,
    mix: BANK_PARAMS.acquire.mix,
    feeDue: acq ? (acq.feeDue || 0) : 0,
    totalFee: acq ? (acq.totalFee || 0) : 0,
    totalVolume: acq ? (acq.totalVolume || 0) : 0,
    last: acq && acq.history.length ? acq.history[acq.history.length - 1] : null,
    lastSettleDay: acq ? acq.lastSettleDay : null,
    /* v2.54 逐日营收历史（只读副本）：没记下的日子不在里面，界面标暂无 */
    revHistory: acq && Array.isArray(acq.revHistory)
      ? acq.revHistory.map(function (r) { return { day: r.day, revenue: r.revenue, stores: (r.stores || []).slice() }; }) : [],
    rates: BANK_PARAMS.banks.map(function (p) {
      var r = bankAcquireRate(p.id);
      return { bankId: p.id, bankName: p.name, scan: r ? r.scan : null, card: r ? r.card : null,
        hasAccount: st.accounts.some(function (a) { return a.bankId === p.id; }) };
    }),
  };
}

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
  /* 债券付息到期、借款约定定期复核（v2.33 银团与债券） */
  if (typeof _bankDeepProcessDay === 'function') _bankDeepProcessDay(day);
  bankAccrueDemand(day);
  /* 门店收单（v2.54）：日界先把各店当日营收记进逐日历史，再按
   * 历史逐日结算；没签约两步都直接跳过，不记不扣、零变化。
   * 快进补跑旧日子时记的是那天的真实营收记录，读不到标暂无
   * 不收费，不拿推进当刻的读数填旧日子（v2.55）。 */
  bankRecordStoreRevenue(day);
  bankAcquireSettle(day);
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
      /* v3.29 B 组：算术跳到下一重定价日，毒档日子一万天前不逐季磨 */
      if (ln.nextRepriceDay <= day) {
        ln.nextRepriceDay += (Math.floor((day - ln.nextRepriceDay) / BANK_PARAMS.repriceCycleDays) + 1) * BANK_PARAMS.repriceCycleDays;
      }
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
          signAcquire: bankSignAcquire,
        };
      }
      if (GAME.mut && GAME.mut.bank && !GAME.mut.bank.applyAcqLoan) GAME.mut.bank.applyAcqLoan = bankApplyAcqLoan;
      /* v2.53 收单 / 早付入口补挂（老存档恢复后 mut.bank 已在时也补齐） */
      if (GAME.mut && GAME.mut.bank && !GAME.mut.bank.signAcquire) GAME.mut.bank.signAcquire = bankSignAcquire;
      if (GAME.sel && !GAME.sel.bankAcquire) GAME.sel.bankAcquire = function () { return bankAcquireView(); };
      if (GAME.sel && !GAME.sel.bankBondBalance) {
        GAME.sel.bankBondBalance = function () { return bankBondBalance(); };
        GAME.sel.bankCovenant = function () { return bankCovenantView(); };
        GAME.sel.bankDeepView = function () { return bankDeepView(); };
      }
      if (GAME.mut && GAME.mut.bank && !GAME.mut.bank.signSyndicate) {
        GAME.mut.bank.syndicatePlan = bankSyndicatePlan;
        GAME.mut.bank.signSyndicate = bankSyndicateSign;
        GAME.mut.bank.bondQuote = bankBondQuote;
        GAME.mut.bank.issueBond = bankBondIssue;
        GAME.mut.bank.redeemBond = bankBondRedeem;
        GAME.mut.bank.covenantCheck = bankCovenantCheck;
        GAME.mut.bank.covenantWaiver = bankCovenantWaiver;
        GAME.mut.bank.covenantAccelerate = bankCovenantAccelerate;
      }
      if (GAME.sel && !GAME.sel.bankLinePortfolio) {
        GAME.sel.bankLinePortfolio = function () { return bankLinePortfolio(); };
        GAME.sel.bankFactorable = function () { return bankFactorableReceivables(); };
        GAME.sel.bankEsgRating = function () { return bankEsgRating(); };
        GAME.sel.bankV249View = function () { return bankV249View(); };
      }
      if (GAME.mut && GAME.mut.bank && !GAME.mut.bank.lineAdjustApply) {
        GAME.mut.bank.lineAdjustApply = bankLineAdjustApply;
        GAME.mut.bank.factorQuote = bankFactorQuote;
        GAME.mut.bank.factorSell = bankFactorSell;
        GAME.mut.bank.supplierPayFinance = bankSupplierPayFinance;
        GAME.mut.bank.esgEnroll = bankEsgEnroll;
        GAME.mut.bank.greenQuote = bankGreenQuote;
        GAME.mut.bank.applyGreenLoan = bankApplyGreenLoan;
      }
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
    tightening: bankTighteningPenalty(),
    founderRep: bankFounderRep(),
    rows: rows, accounts: st.accounts, deposits: st.deposits, loans: st.bankLoans, applications: st.applications,
    bonds: (st.deep && st.deep.bonds) || [], covenant: (typeof bankCovenantView === 'function') ? bankCovenantView() : null,
    v249: (typeof bankV249View === 'function') ? bankV249View() : null,
    ledger: st.ledger.slice(-20),
  };
}
function bankKpis() {
  var r = bankReport();
  return [
    ['可用现金', _bankMoney(r.cash)],
    ['存款合计', _bankMoney(r.depositsTotal)],
    ['贷款及债券余额', _bankMoney(r.bankLoanBalance)],
    ['全部贷款余额', _bankMoney(r.totalLoan)],
    ['信用评级', r.credit.score + ' 分 · ' + r.credit.grade + ' 级'],
    ['基本户', r.mainBank ? r.mainBank.name : '—'],
  ];
}

/* ================= 财务中心「银行与融资」渲染（照 delivery-center 面板风格） =================
 * 入口：bankFinanceHome(el, B, dept) —— 财务中心工作台 sp='bankfin' 分支调用（见 BANK-SPLICE.md）。
 * 全部读真实状态（bankReport/bankQuotes），无占位假数；DOM 缺席（测试沙箱）时只走纯函数。
 * 玩家可见文案只写银行、产品、利率、额度、日子，不用行话，不写功能清单式副标题。 */
var bankFinTab = 'market'; // market | deposits | loans | deep | credit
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
  var tighten = r.tightening || bankTighteningPenalty();
  var founderRep = r.founderRep || bankFounderRep();
  return '<h4>今日行情 · ' + _bankDateTxt(r.day) + '</h4>' +
    (founderRep.rateBp !== 0 && founderRep.note
      ? '<div class="kvR"><span>老板的名声</span><b>' + _bankEsc(founderRep.note) + '</b></div>'
      : '') +
    (tighten.active
      ? '<div class="kvR"><span style="color:#FF9D9D">银行正收紧贷款</span><b style="color:#FF9D9D">新贷款利率已上浮约 ' + (tighten.rateAddBp / 100) + ' 个百分点，可借额度打 ' + Math.round(tighten.limitMul * 10) + ' 折，账上要留足 ' + _bankMoney(tighten.reserveYuan) + ' 现金储备；这阵子过去就恢复平常。</b></div>'
      : '') +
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
      _bankDateTxt(d.maturityDay),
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
    if ((ln.kind === 'acq' || ln.kind === 'synd') && Array.isArray(ln.schedule)) {
      var unpaid = ln.schedule.filter(function (i) { return i.status === '待付' || i.status === '逾期'; });
      var next = unpaid[0];
      schedNote = '<br><small style="color:var(--mut)">' + _bankEsc(ln.purpose || (ln.kind === 'synd' ? '大额融资' : '收购门店')) + ' · 还剩 ' + unpaid.length + ' 期' +
        (next ? '，下一期 ' + _bankMoney(next.amt) + ' ' + _bankDateTxt(next.dueDay) + ' 到期' + (next.status === '逾期' ? '（已逾期）' : '') : '') + '</small>';
    }
    return _bankRow([
      prof ? _bankEsc(prof.name) : ln.bankId, (bankProduct(ln.kind) ? bankProduct(ln.kind).name : ln.kind) + schedNote,
      _bankMoney(ln.balance), _bankPct(ln.rate) + (ln.rateType === 'float' ? '（浮动）' : '（固定）'),
      _bankDateTxt(ln.dueDay),
      ln.status === 'overdue' ? '<span style="color:#FF9D9D">已逾期</span>' : '正常',
      '<span style="display:flex;gap:6px"><input type="number" min="0" step="1000" placeholder="还款金额" id="bkRepayAmt-' + ln.id + '" style="width:110px;min-height:32px"><button class="actBtn" data-bank-repay="' + ln.id + '">还款</button></span>',
    ]);
  }).join('');
  var appRows = (r.applications || []).filter(function (a) { return a.status === '审批中'; }).map(function (a) {
    var prof = bankById(a.bankId);
    return '<div class="kvR"><span>' + (prof ? _bankEsc(prof.name) : a.bankId) + ' · ' + (bankProduct(a.kind) ? bankProduct(a.kind).name : a.kind) + ' ' + _bankMoney(a.amount) + '</span><b>预计 ' + _bankDateTxt(a.approveDay) + ' 放款</b></div>';
  }).join('');
  return '<h4>贷款</h4>' +
    '<div class="kvR"><span>贷款及债券余额</span><b>' + _bankMoney(r.bankLoanBalance) + '</b></div>' +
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
    return '<div class="kvR"><span>' + _bankDateTxt(e.day) + ' · ' + _bankEsc(e.why || '') + '</span><b style="color:' + (e.delta >= 0 ? '#7BC98F' : '#FF9D9D') + '">' + (e.delta >= 0 ? '+' : '') + e.delta + ' 分</b></div>';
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
  var tabs = [['market', '今日行情'], ['deposits', '存款'], ['loans', '贷款'], ['lines', '授信组合'], ['supply', '供应链金融'], ['esg', '绿色评级'], ['deep', '银团与债券'], ['credit', '企业信用']];
  var body = '';
  if (bankFinTab === 'deposits') body = bankFinanceDepositsHtml(r);
  else if (bankFinTab === 'loans') body = bankFinanceLoansHtml(r);
  else if (bankFinTab === 'lines') body = bankFinanceLinesHtml(r);
  else if (bankFinTab === 'supply') body = bankFinanceSupplyHtml(r);
  else if (bankFinTab === 'esg') body = bankFinanceEsgHtml(r);
  else if (bankFinTab === 'deep') body = bankFinanceDeepHtml(r);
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
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">工资、税款和新贷款都走基本户。换行后，原来签下的贷款还留在原行，不跟着走。</div>' +
    '<h4 style="margin-top:14px">公司在各家行的户</h4>' +
    (st.accounts || []).map(function (a) {
      var p = bankById(a.bankId);
      return '<div class="kvR"><span>' + _bankEsc(p ? p.name : a.bankId) + ' · ' + (a.type === 'basic' ? '基本户' : '一般户') + '</span><b>' +
        _bankDateTxt(a.openDay) + ' 开户</b></div>';
    }).join('') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px"><label style="font-size:12px;color:var(--mut);font-weight:700">在哪家行开一般户<br><select id="bkAcctBank" style="min-height:36px">' + bankOpts + '</select></label>' +
    '<button class="actBtn" id="bkAcctGo">开立一般户</button></div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">一般户用来和别家行打交道：存钱、借钱、请银行代付货款之前，先在这家行有个户，往来多了银行也更认公司。</div>' +
    '<h4 style="margin-top:14px">工资代发</h4>' +
    '<div class="kvR"><span>现在由哪家行代发</span><b>' + (st.payrollBankId ? _bankEsc((bankById(st.payrollBankId) || {}).name || '') : '还没签，工资由公司自己发') + '</b></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px"><label style="font-size:12px;color:var(--mut);font-weight:700">签约银行<br><select id="bkPayrollBank" style="min-height:36px">' + bankOpts + '</select></label>' +
    '<button class="actBtn" id="bkPayrollGo">签工资代发</button></div>' +
    '<div id="bkAcctMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">签了之后每月工资由这家行直接发到员工卡上，财务少跑一趟；代发走基本户的银行，往来流水也沉淀在那儿，往后借钱时银行更看好公司。</div>' +
    (function () {
      var acq = bankAcquireView();
      var acqOpts = acq.rates.map(function (x) {
        return '<option value="' + x.bankId + '"' + (x.bankId === (acq.bankId || r.mainBankId) ? ' selected' : '') + '>' +
          _bankEsc(x.bankName) + '（扫码 ' + _bankPct(x.scan) + ' · 刷卡 ' + _bankPct(x.card) + (x.hasAccount ? '' : ' · 还没户') + '）</option>';
      }).join('');
      return '<h4 style="margin-top:14px">门店收单</h4>' +
        '<div class="kvR"><span>现在签在哪家行</span><b>' + (acq.signed
          ? _bankEsc(acq.bankName) + '（扫码 ' + _bankPct(acq.rate.scan) + ' · 刷卡 ' + _bankPct(acq.rate.card) + '）'
          : '还没签，各店收款不走银行结算') + '</b></div>' +
        (acq.signed && acq.last ? '<div class="kvR"><span>上次结算</span><b>' +
          (acq.last.missing || acq.last.revenue == null
            ? _bankDateTxt(acq.last.day) + '各店营收暂无记录，未收手续费'
            : '各店营收 ' + _bankMoney(acq.last.revenue) + '，手续费 ' + _bankMoney(acq.last.fee)) +
          (acq.feeDue ? '（还欠着 ' + _bankMoney(acq.feeDue) + ' 没扣）' : '') +
          ' · 累计手续费 ' + _bankMoney(acq.totalFee) + '</b></div>' : '') +
        (acq.signed ? '<div class="kvR"><span>逐日营收记录</span><b>' +
          (acq.revHistory && acq.revHistory.length
            ? '已记 ' + acq.revHistory.length + ' 天，最近一天各店营收 ' +
              _bankMoney(acq.revHistory[acq.revHistory.length - 1].revenue)
            : '暂无，往后每天日界记一笔') + '</b></div>' : '') +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px"><label style="font-size:12px;color:var(--mut);font-weight:700">签约银行<br><select id="bkAcquireBank" style="min-height:36px">' + acqOpts + '</select></label>' +
        '<button class="actBtn" id="bkAcquireGo">签门店收单</button></div>' +
        '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">签了之后各店扫码、刷卡的钱经这家行结算：营收里现金约占 15% 不收费，扫码约 60%、刷卡约 25% 按这家行的费率按日扣手续费。先在这家行有户才能签；换行改签旧约作废。本地行和零售强的行费率便宜些，签之前比一比。</div>';
    })() + '</div>' +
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
    var acctGo = el.querySelector('#bkAcctGo');
    if (acctGo) acctGo.addEventListener('click', function () {
      var sel = el.querySelector('#bkAcctBank'); var msg = el.querySelector('#bkAcctMsg');
      var res = bankOpenAccount(sel ? sel.value : r.mainBankId, 'general');
      if (res.ok && !res.reason) { bankFinanceHome(el, B, dept); var m2 = el.querySelector('#bkAcctMsg'); if (m2) { m2.textContent = '✔ 一般户开好了，往后和这家行的往来都记在这个户上。'; m2.style.color = '#7BC98F'; } }
      else if (msg) { msg.textContent = res.ok ? '这家行已经有一般户了，不用再开。' : res.reason; msg.style.color = res.ok ? '#7BC98F' : '#FF9D9D'; }
    });
    var payrollGo = el.querySelector('#bkPayrollGo');
    if (payrollGo) payrollGo.addEventListener('click', function () {
      var sel = el.querySelector('#bkPayrollBank'); var msg = el.querySelector('#bkAcctMsg');
      var res = bankSignPayroll(sel ? sel.value : r.mainBankId);
      if (res.ok && !res.reason) { bankFinanceHome(el, B, dept); var m2 = el.querySelector('#bkAcctMsg'); if (m2) { m2.textContent = '✔ 签好了，往后工资由' + ((bankById(st.payrollBankId) || {}).name || '') + '发到员工卡上。'; m2.style.color = '#7BC98F'; } }
      else if (msg) { msg.textContent = res.reason; msg.style.color = res.ok ? '#7BC98F' : '#FF9D9D'; }
    });
    var acquireGo = el.querySelector('#bkAcquireGo');
    if (acquireGo) acquireGo.addEventListener('click', function () {
      var sel = el.querySelector('#bkAcquireBank'); var msg = el.querySelector('#bkAcctMsg');
      var res = bankSignAcquire(sel ? sel.value : r.mainBankId);
      if (res.ok && !res.reason) { bankFinanceHome(el, B, dept); var m2 = el.querySelector('#bkAcctMsg'); if (m2) { m2.textContent = '✔ 签好了，往后各店扫码刷卡的钱经' + ((bankById(st.acquireBankId) || {}).name || '') + '结算，手续费按日扣。'; m2.style.color = '#7BC98F'; } }
      else if (msg) { msg.textContent = res.reason; msg.style.color = res.ok ? '#7BC98F' : '#FF9D9D'; }
    });
    var depGo = el.querySelector('#bkDepGo');
    if (depGo) depGo.addEventListener('click', function () {
      var g = function (id) { var n = el.querySelector(id); return n ? n.value : null; };
      var res = bankPlaceDeposit(g('#bkDepKind'), g('#bkDepBank'), +g('#bkDepAmt') || 0, +g('#bkDepTerm') || 365);
      var msg = el.querySelector('#bkDepMsg');
      if (msg) { msg.textContent = res.ok ? '✔ 已存入，年利率 ' + _bankPct(res.deposit.rate) + '，到期日 ' + _bankDateTxt(res.deposit.maturityDay) + '。' : res.reason; msg.style.color = res.ok ? '#7BC98F' : '#FF9D9D'; }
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
    if (typeof _bankDeepBind === 'function') _bankDeepBind(el, B, dept);
    if (typeof _bankV249Bind === 'function') _bankV249Bind(el, B, dept);
  } catch (e) {}
  return el;
}
/* 兼容入口名：财务中心 sp 分支与外部调用都可用 */
function renderBankFinance(el, B, dept) { return bankFinanceHome(el, B, dept); }

try { bankInstall(); } catch (e) {}

/* ================= 银团贷款与债券发行（v2.33 银行深水区） =================
 * 大额融资两条路，与既有银行体系、信用评价接同一本账：
 *  - 银团贷款：多家银行按份额组团、牵头行牵头，统一签约放款。整笔进既有
 *    bankLoans 台账（kind='synd'，bankId=牵头行），利息照台账按日计、按季
 *    等额还本、提前还款与逾期罚息都走既有还款/计息/逾期口径；各行份额
 *    记在合同 members 里，随余额同步增减，并按份额占用各行额度。
 *  - 公司债券：票面利率按公司信用评分定价（评分越高利率越低），承销费
 *    真扣，按年付息、到期还本。债券台账挂 state.bank.deep.bonds，余额
 *    并入 bankLoanBalance()，与贷款、早年经营贷一起构成债务总额。
 *  - 借款约定：签下银团或债券时与银行/持有人约定的两条线——资产负债率
 *    不越线、赚的钱要够付利息。每季复核一次；越线则利率上浮、新借款
 *    冻结、银行有权要求提前到期，并落一笔信用记录。复核通过后恢复。
 * 状态挂 GAME.state.bank.deep（随存档整仓序列化），旧档缺省自愈。
 * 界面文案只写游戏世界里的事。 */
var BANK_DEEP_PARAMS = {
  syndMinAmount: 3000000,        // 银团起步金额：小钱走普通贷款，不必组团
  syndMinMembers: 3, syndMaxMembers: 6,
  syndMinYears: 2, syndMaxYears: 5,
  syndLeadWeight: 1.6,           // 分份额时牵头行多担一些
  syndFeeRate: 0.002,            // 组团费（按放款额，签约放款时付给牵头行）
  bondMinAmount: 2000000,        // 债券起步规模
  bondMinYears: 2, bondMaxYears: 5,
  bondUnderwriteFeeRate: 0.008,  // 承销费（按发行规模，发行到账时扣）
  bondRedeemPremiumRate: 0.01,   // 距到期一年以上提前赎回的溢价
  minScore: 55,                  // 银团与债券的信用门槛（BBB 级起）
  covenantDebtRatioMax: 0.60,    // 约定一：资产负债率不越过六成
  covenantCoverageMin: 1.5,      // 约定二：赚的钱至少是利息的一倍半
  covenantCheckDays: 90,         // 每季复核一次
  covenantRateUpBp: 50,          // 越线后利率上浮 0.50 个百分点
  covenantWaiverFeeRate: 0.002,  // 申请银行宽限一季的费用（按银团+债券余额）
  covenantAccelGraceDays: 30,    // 提前到期给 30 天筹钱
  bondPenaltyMult: 1.5,          // 债券到期未付的罚息倍数
};
if (!BANK_PARAMS.products.synd) {
  BANK_PARAMS.products.synd = { name: '银团贷款', baseSpreadBp: 85, lineRatio: 1.00, maxDays: 1825 };
}

/* ---- 状态自愈：旧档没有 deep 域、或记录损坏时补齐/修掉，不动已有好数据 ---- */
function _bankDeepHeal(st) {
  if (!st.deep || typeof st.deep !== 'object' || Array.isArray(st.deep)) st.deep = {};
  var d = st.deep;
  if (!Array.isArray(d.bonds)) d.bonds = [];
  d.bonds = d.bonds.filter(function (b) {
    return b && typeof b === 'object' && b.id && typeof b.balance === 'number' && b.balance >= 0
      && typeof b.principal === 'number' && typeof b.couponRate === 'number' && typeof b.dueDay === 'number';
  });
  d.bonds.forEach(function (b) {
    if (b.status !== 'active' && b.status !== 'overdue' && b.status !== 'closed') b.status = b.balance > 0 ? 'active' : 'closed';
    if (typeof b.nextCouponDay !== 'number') b.nextCouponDay = b.dueDay;
    if (typeof b.couponPaid !== 'number') b.couponPaid = 0;
    if (typeof b._rolls !== 'number') b._rolls = 0;
    if (typeof b.lastPenaltyDay !== 'number') b.lastPenaltyDay = b.dueDay;
    if (typeof b.lastCouponDay !== 'number') b.lastCouponDay = Math.max(0, b.nextCouponDay - 365);
  });
  if (!d.covenant || typeof d.covenant !== 'object') d.covenant = {};
  var c = d.covenant;
  if (c.status !== '正常' && c.status !== '违约' && c.status !== '豁免中') c.status = '正常';
  if (typeof c.frozen !== 'boolean') c.frozen = c.status === '违约';
  if (typeof c.lastCheckDay !== 'number') c.lastCheckDay = 0;
  if (typeof c.nextCheckDay !== 'number') c.nextCheckDay = 0;
  if (!Array.isArray(c.checks)) c.checks = [];
  if (typeof c.breachCount !== 'number') c.breachCount = 0;
  if (typeof c.rateUpApplied !== 'boolean') c.rateUpApplied = false;
  if (typeof c.accelAvailable !== 'boolean') c.accelAvailable = false;
  if (typeof c.acceleratedDay !== 'number') c.acceleratedDay = 0;
  /* 银团合同的份额表损坏时按牵头行独担修复，余额本身不动 */
  (st.bankLoans || []).forEach(function (ln) {
    if (!ln || ln.kind !== 'synd') return;
    if (!Array.isArray(ln.members) || !ln.members.length) {
      ln.members = [{ bankId: ln.bankId, share: 1, amount: ln.principal || ln.balance || 0, balance: ln.balance || 0 }];
    }
  });
  return d;
}
function bankDeepState() { return _bankDeepHeal(bankStateData()); }
function _bankCovenantFrozen() {
  try { var c = bankDeepState().covenant; return !!(c.frozen && c.status === '违约'); } catch (e) { return false; }
}
function _bankDeepOutstanding() {
  var st = bankStateData();
  var synd = (st.bankLoans || []).reduce(function (n, ln) {
    return n + (ln.kind === 'synd' && (ln.status === 'active' || ln.status === 'overdue') ? (ln.balance || 0) : 0);
  }, 0);
  return { synd: synd, bond: bankBondBalance(), total: synd + bankBondBalance() };
}
function bankBondBalance() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.bank : null; } catch (e) {}
  if (!st || !st.deep || !Array.isArray(st.deep.bonds)) return 0;
  return st.deep.bonds.reduce(function (n, b) {
    return n + ((b.status === 'active' || b.status === 'overdue') ? (b.balance || 0) : 0);
  }, 0);
}
/* 各行份额随整笔余额同步：按签约份额分，尾差落牵头行，合计恒等于余额 */
function _bankSyndSyncMembers(ln) {
  if (!ln || !Array.isArray(ln.members) || !ln.members.length) return;
  var bal = Math.max(0, Math.round(ln.balance || 0));
  var assigned = 0;
  ln.members.forEach(function (m, i) {
    if (i === ln.members.length - 1) m.balance = bal - assigned;
    else { m.balance = Math.round(bal * (m.share || 0)); assigned += m.balance; }
  });
}
function _bankDeepArmCovenant(st, day) {
  var c = bankDeepState().covenant;
  if (!c.nextCheckDay || c.nextCheckDay < day) c.nextCheckDay = day + BANK_DEEP_PARAMS.covenantCheckDays;
}
function _bankDeepCreditRecord(kind, ref, amount, note) {
  try {
    if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function')
      GAME.mut.credit.record('信贷', kind, ref, { amount: amount, level: '不良', note: note });
  } catch (e) {}
}

/* ================= 银团贷款：组团份额测算 =================
 * 份额按各行当前可借额度分，牵头行多担；任何一家担的份额不超过它
 * 当前可借额度，超出的部分转给还有额度的行。金额按万元取整，
 * 各行份额合计恒等于申请金额。利率是各行当日长期贷款报价按份额
 * 折算的统一利率，签约后固定。 */
function bankSyndicatePlan(amount, leadId, memberIds) {
  var st = bankStateData();
  var P = BANK_DEEP_PARAMS;
  amount = Math.floor((+amount || 0) / 10000) * 10000;
  if (amount < P.syndMinAmount) return { ok: false, reason: '银团贷款至少 ' + _bankMoney(P.syndMinAmount) + ' 起，小额借款走普通贷款更划算' };
  var lead = bankById(leadId || st.mainBankId);
  if (!lead) return { ok: false, reason: '没有这家银行' };
  var credit = bankRecalcCredit(false);
  if (credit.score < P.minScore) return { ok: false, reason: '当前信用评级下，各行不愿组团放款，先把信用养回来' };
  var ids = [];
  if (Array.isArray(memberIds) && memberIds.length) {
    memberIds.forEach(function (id) { if (bankById(id) && ids.indexOf(id) < 0) ids.push(id); });
    if (ids.indexOf(lead.id) < 0) ids.unshift(lead.id);
  } else {
    ids = [lead.id];
    BANK_PARAMS.banks.slice()
      .filter(function (p) { return p.id !== lead.id; })
      .sort(function (a, b) { return bankCreditLine(b.id).left - bankCreditLine(a.id).left; })
      .forEach(function (p) { if (ids.length < 5) ids.push(p.id); });
  }
  if (ids.length < P.syndMinMembers) return { ok: false, reason: '银团至少要有 ' + P.syndMinMembers + ' 家银行一起放款' };
  if (ids.length > P.syndMaxMembers) ids = ids.slice(0, P.syndMaxMembers);
  if (ids.indexOf(lead.id) < 0) return { ok: false, reason: '牵头行必须在银团里' };
  var caps = {}, totalCap = 0;
  ids.forEach(function (id) {
    var prof = bankById(id);
    var cap = Math.floor(bankCreditLine(id).left / 10000) * 10000;
    if (prof.singleCap) cap = Math.min(cap, prof.singleCap);
    caps[id] = Math.max(0, cap); totalCap += caps[id];
  });
  if (totalCap < amount) return { ok: false, reason: '这几家银行当前可借额度加起来只有约 ' + _bankMoney(totalCap) + '，组不起这个金额，换几家行或把金额降下来' };
  /* 按可借额度分份额（牵头行加重），触到某行上限就把余下转给其他行 */
  var alloc = {}, remaining = amount, pool = ids.slice();
  ids.forEach(function (id) { alloc[id] = 0; });
  while (remaining > 0 && pool.length) {
    var wsum = pool.reduce(function (n, id) { return n + caps[id] * (id === lead.id ? P.syndLeadWeight : 1); }, 0);
    if (wsum <= 0) break;
    var progressed = false;
    var nextPool = [];
    pool.forEach(function (id) {
      var want = remaining * (caps[id] * (id === lead.id ? P.syndLeadWeight : 1)) / wsum;
      var room = caps[id] - alloc[id];
      var give = Math.min(room, want);
      if (give > 0) { alloc[id] += give; progressed = true; }
      if (alloc[id] < caps[id] - 0.5) nextPool.push(id);
    });
    remaining = amount - ids.reduce(function (n, id) { return n + alloc[id]; }, 0);
    if (!progressed) break;
    pool = nextPool;
    if (remaining < 1) break;
  }
  /* 按万元取整，尾差逐万补给还有额度的行（牵头行优先） */
  var members = ids.map(function (id) {
    return { bankId: id, bankName: bankById(id).name, amount: Math.floor(alloc[id] / 10000) * 10000, cap: caps[id] };
  });
  var assigned = members.reduce(function (n, m) { return n + m.amount; }, 0);
  var order = members.slice().sort(function (a, b) {
    if (a.bankId === lead.id) return -1; if (b.bankId === lead.id) return 1;
    return (b.cap - b.amount) - (a.cap - a.amount);
  });
  var guard = 0;
  while (assigned < amount && guard++ < 10000) {
    var moved = false;
    for (var i = 0; i < order.length && assigned < amount; i++) {
      if (order[i].amount + 10000 <= order[i].cap) { order[i].amount += 10000; assigned += 10000; moved = true; }
    }
    if (!moved) break;
  }
  if (assigned !== amount) return { ok: false, reason: '这几家银行的额度凑不齐这个金额，换几家行或把金额降下来' };
  members = members.filter(function (m) { return m.amount > 0; });
  if (members.length < P.syndMinMembers) return { ok: false, reason: '实际出资的银行太少，组不成银团' };
  var leadMember = null;
  members.forEach(function (m) { if (m.bankId === lead.id) leadMember = m; });
  if (!leadMember) return { ok: false, reason: '牵头行额度不足，担不起牵头的份额' };
  var rate = 0;
  members.forEach(function (m) {
    m.share = m.amount / amount;
    m.rate = bankLoanQuote(m.bankId, 'acq') || st.lpr.y5;
    rate += m.share * m.rate;
  });
  rate = Math.round(rate * 10000) / 10000;
  return {
    ok: true, amount: amount, leadId: lead.id, leadName: lead.name, rate: rate,
    fee: Math.round(amount * P.syndFeeRate), members: members,
    creditScore: credit.score, creditGrade: credit.grade,
  };
}

/* 统一签约放款：整笔一次到账进现金、债务同额增加，组团费随即付给
 * 牵头行；还款按季等额还本（与并购贷款同一张还款表口径），利息按日计。 */
function bankSyndicateSign(opts) {
  opts = opts || {};
  var st = bankStateData();
  var P = BANK_DEEP_PARAMS;
  if (_bankCovenantFrozen()) return { ok: false, reason: '公司触碰了与银行的借款约定，新借款已被冻结，先把约定事项处理好' };
  var years = Math.round(+opts.years || 3);
  if (years < P.syndMinYears || years > P.syndMaxYears) return { ok: false, reason: '银团贷款期限只能选 ' + P.syndMinYears + '–' + P.syndMaxYears + ' 年' };
  if (bankDebtRatio() > BANK_PARAMS.debtRatioMax) return { ok: false, reason: '公司负债已偏高，各行暂停新增贷款' };
  var plan = bankSyndicatePlan(opts.amount, opts.leadId, opts.memberIds);
  if (!plan.ok) return plan;
  var day = _bankDay();
  var got = 0;
  try { got = GAME.mut.money.borrow(plan.amount); } catch (e) { got = 0; }
  if (!got || got !== plan.amount) return { ok: false, reason: '放款没有成功，请稍后再试' };
  var feePaid = false;
  try { feePaid = GAME.mut.money.spend(plan.fee, '银团贷款组团费'); } catch (e) { feePaid = false; }
  st.seq++;
  var periods = years * 4, each = Math.floor(got / periods), left = got, schedule = [];
  for (var pi = 1; pi <= periods; pi++) {
    var amt = pi === periods ? left : each;
    left -= amt;
    schedule.push({ n: pi, amt: amt, origAmt: amt, dueDay: day + 90 * pi, paidDay: 0, status: '待付', creditRecorded: false });
  }
  var ln = {
    id: 'bl-' + st.seq, bankId: plan.leadId, kind: 'synd', principal: got, balance: got,
    rateType: 'fixed', spread: Math.round((plan.rate - st.lpr.y5) * 10000), rate: plan.rate,
    takenDay: day, dueDay: schedule[periods - 1].dueDay, lastInterestDay: day,
    nextRepriceDay: null, collateral: null, status: 'active', _rolls: 0,
    years: years, purpose: opts.purpose || '大额融资', fee: feePaid ? plan.fee : 0,
    members: plan.members.map(function (m) {
      return { bankId: m.bankId, share: m.share, amount: m.amount, balance: m.amount, rate: m.rate };
    }),
    schedule: schedule,
  };
  st.bankLoans.push(ln);
  ln.members.forEach(function (m) {
    var rel = _bankRel(st, m.bankId); rel.volume += m.amount; rel.deals++;
    bankNoteInquiry(m.bankId, true);
  });
  _bankDeepArmCovenant(st, day);
  _bankLedger(st, '贷款', plan.leadName + '牵头、共 ' + ln.members.length + ' 家银行的银团贷款已统一放款 ' + _bankMoney(got)
    + '，年利率 ' + _bankPct(plan.rate) + '，组团费 ' + _bankMoney(ln.fee) + '，按季还本、' + years + ' 年到期', got);
  _bankEmit('signSyndicate');
  return { ok: true, loan: ln, plan: plan, fee: ln.fee, netCash: got - ln.fee };
}

/* ================= 公司债券：按信用定价 =================
 * 票面利率 = 长期市场报价 + 信用价差 + 期限价差。信用评分越高价差
 * 越小，利率单调走低；期限越长价差略高。行情与危机状态都会进价。
 * 银行收紧（v2.39）：收紧期间新发/续发债券的票面随收紧程度同幅上浮
 * （与新贷款报价同一上浮基点，bankTighteningPenalty 只读）；已发行
 * 债券的票面在发行时就定死了，收紧不回头改存量——只是市场上旧债券
 * 的价格会因新发利率走高而跌（bankBondPrice 按新发利率折现）。 */
function bankBondQuote(amount, years, opts) {
  opts = opts || {};
  var st = bankStateData();
  var P = BANK_DEEP_PARAMS;
  amount = Math.floor((+amount || 0) / 10000) * 10000;
  years = Math.round(+years || 3);
  var credit = bankRecalcCredit(false);
  var score = (typeof opts.score === 'number') ? opts.score : credit.score;
  var grade = bankGradeOf(score);
  var spreadBp = Math.round(_bankClamp(300 - (score - 40) * 4.5, 55, 420));
  var termBp = Math.max(0, years - 1) * 8;
  var crisisBp = bankCrisisSurchargeBp();
  var tighten = bankTighteningPenalty();
  var tightenBp = tighten.active ? tighten.rateAddBp : 0;
  /* 公司治理（v2.51）：新发债券票面吃同一截治理基点（与新贷款报价
   * 同源同封顶，只加这一次）；已发行债券票面不回头改。 */
  var govBp = bankGovernanceBp().rateBp;
  var base = years >= 3 ? st.lpr.y5 : st.lpr.y1;
  var couponRate = Math.max(base, Math.round((base + (spreadBp + termBp + crisisBp + tightenBp + govBp) / 10000) * 10000) / 10000);
  return {
    amount: amount, years: years, score: score, grade: grade,
    baseRate: base, spreadBp: spreadBp, termBp: termBp, crisisBp: crisisBp,
    tightenBp: tightenBp, tightenActive: tighten.active, govBp: govBp,
    couponRate: couponRate, annualCoupon: Math.round(amount * couponRate),
    fee: Math.round(amount * P.bondUnderwriteFeeRate),
    eligible: score >= P.minScore && amount >= P.bondMinAmount && years >= P.bondMinYears && years <= P.bondMaxYears,
  };
}
function bankBondIssue(opts) {
  opts = opts || {};
  var st = bankStateData();
  var P = BANK_DEEP_PARAMS;
  if (_bankCovenantFrozen()) return { ok: false, reason: '公司触碰了与银行的借款约定，新借款已被冻结，先把约定事项处理好' };
  var years = Math.round(+opts.years || 3);
  if (years < P.bondMinYears || years > P.bondMaxYears) return { ok: false, reason: '公司债券期限只能选 ' + P.bondMinYears + '–' + P.bondMaxYears + ' 年' };
  var amount = Math.floor((+opts.amount || 0) / 10000) * 10000;
  if (amount < P.bondMinAmount) return { ok: false, reason: '公司债券至少发行 ' + _bankMoney(P.bondMinAmount) + '，规模太小没人承销' };
  var underwriter = bankById(opts.underwriterId || st.mainBankId);
  if (!underwriter) return { ok: false, reason: '没有这家银行' };
  var quote = bankBondQuote(amount, years);
  if (quote.score < P.minScore) return { ok: false, reason: '当前信用评级下，债券卖不出去，先把信用养回来' };
  if (bankDebtRatio() > BANK_PARAMS.debtRatioMax) return { ok: false, reason: '公司负债已偏高，先把负债降下来再发债' };
  var overdue = (st.bankLoans || []).some(function (ln) { return ln.status === 'overdue'; })
    || bankDeepState().bonds.some(function (b) { return b.status === 'overdue'; });
  if (overdue) return { ok: false, reason: '公司还有逾期未还的借款，先处理干净再发债' };
  var day = _bankDay();
  var got = 0;
  try { got = GAME.mut.money.borrow(amount); } catch (e) { got = 0; }
  if (!got || got !== amount) return { ok: false, reason: '发行没有成功，请稍后再试' };
  var feePaid = false;
  try { feePaid = GAME.mut.money.spend(quote.fee, '债券承销费'); } catch (e) { feePaid = false; }
  st.seq++;
  var bond = {
    id: 'bond-' + st.seq, name: '行无疆 ' + years + ' 年期公司债券',
    underwriterId: underwriter.id, principal: amount, balance: amount,
    couponRate: quote.couponRate, issueDay: day, dueDay: day + years * 365,
    nextCouponDay: day + 365, lastCouponDay: day, years: years, status: 'active',
    fee: feePaid ? quote.fee : 0, couponPaid: 0, _rolls: 0, lastPenaltyDay: day + years * 365,
    scoreAtIssue: quote.score, gradeAtIssue: quote.grade,
    tightenBpAtIssue: quote.tightenBp || 0, // 发行时银行收紧的上浮，票面自此定死（v2.39）
  };
  bankDeepState().bonds.push(bond);
  var rel = _bankRel(st, underwriter.id); rel.volume += amount; rel.deals++;
  _bankDeepArmCovenant(st, day);
  _bankLedger(st, '债券', '发行' + bond.name + ' ' + _bankMoney(amount) + '，票面利率 ' + _bankPct(bond.couponRate)
    + (quote.tightenBp > 0 ? '（银行正收紧贷款，这期新发债券的票面已上浮约 ' + (quote.tightenBp / 100) + ' 个百分点；先前发行的债券票面不变）' : '')
    + '，' + underwriter.name + '承销，承销费 ' + _bankMoney(bond.fee) + '，每年付息一次、到期还本', amount);
  _bankEmit('issueBond');
  return { ok: true, bond: bond, quote: quote, fee: bond.fee, netCash: amount - bond.fee };
}
/* 二级价格（每百元面值）：剩下的利息与本金按今天新发同类债券的
 * 利率折回今天。公司信用变差或市场利率走高，价格就跌；逾期则大跌。 */
function bankBondPrice(bond, day) {
  if (!bond || bond.status === 'closed' || !(bond.principal > 0)) return 0;
  day = (typeof day === 'number') ? day : _bankDay();
  var remainYears = Math.max(0.05, (bond.dueDay - day) / 365);
  var quote = bankBondQuote(bond.principal, Math.max(1, Math.ceil(remainYears)));
  var y = Math.max(0.001, quote.couponRate);
  var price = 0, t = Math.max(0, (bond.nextCouponDay - day) / 365);
  var guard = 0;
  while (t <= remainYears + 0.001 && guard++ < 12) {
    price += (bond.couponRate * 100) / Math.pow(1 + y, Math.max(t, 0.01));
    t += 1;
  }
  price += 100 / Math.pow(1 + y, remainYears);
  if (bond.status === 'overdue') price = Math.min(price, Math.max(35, 72 - Math.max(0, day - bond.dueDay) * 0.2));
  return Math.round(price * 100) / 100;
}
/* 提前赎回 / 逾期补还：现金真扣，余额与债务总额同额减少。
 * 距到期一年以上提前赎回要付溢价；逾期补还不收溢价。 */
function bankBondRedeem(bondId, amount) {
  var st = bankStateData();
  var bond = null;
  bankDeepState().bonds.forEach(function (b) { if (b.id === bondId) bond = b; });
  if (!bond || (bond.status !== 'active' && bond.status !== 'overdue') || !(bond.balance > 0)) return { ok: false, reason: '这期债券不存在或已还清' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) amount = bond.balance;
  amount = Math.min(amount, bond.balance);
  var day = _bankDay();
  var premium = (bond.status === 'active' && bond.dueDay - day > 365)
    ? Math.round(amount * BANK_DEEP_PARAMS.bondRedeemPremiumRate) : 0;
  var totalPay = amount + premium;
  if (bankCash() < totalPay) return { ok: false, reason: '可用现金不足' };
  var paid = false;
  try { paid = GAME.mut.money.spend(totalPay, '赎回公司债券'); } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: '付款失败' };
  var rolled = Math.max(0, bond.balance - bond.principal);
  var cutRolled = Math.min(rolled, amount);
  bond.principal = Math.max(0, bond.principal - (amount - cutRolled));
  bond.balance -= amount;
  try { GAME.state.money.loan -= amount; } catch (e) {}
  var closed = false;
  if (bond.balance <= 0) { bond.balance = 0; bond.principal = 0; bond.status = 'closed'; bond.closedDay = day; closed = true; }
  else if (bond.status === 'overdue' && day <= bond.dueDay) bond.status = 'active';
  _bankLedger(st, '债券', '赎回' + bond.name + ' ' + _bankMoney(amount) + (premium ? '，提前赎回溢价 ' + _bankMoney(premium) : '') + (closed ? '，已全部还清' : ''), totalPay);
  _bankEmit('redeemBond');
  return { ok: true, paid: amount, premium: premium, closed: closed };
}

/* ================= 借款约定：定期复核与违约后果 ================= */
function bankCovenantMetrics() {
  var st = bankStateData();
  var day = _bankDay();
  var annualInterest = 0;
  (st.bankLoans || []).forEach(function (ln) {
    if (ln.status === 'active' || ln.status === 'overdue') annualInterest += (ln.balance || 0) * (ln.rate || 0);
  });
  bankDeepState().bonds.forEach(function (b) {
    if (b.status === 'active' || b.status === 'overdue') annualInterest += (b.principal || 0) * (b.couponRate || 0);
  });
  try {
    if (GAME.sel && typeof GAME.sel.op385Balance === 'function') annualInterest += GAME.sel.op385Balance() * 0.0385;
  } catch (e) {}
  /* 赚的钱够不够付利息：读当月损益（唯一口径），折成年数并把利息加回；
   * 当月还没有账目时这一条暂不复核，不编数。 */
  var coverage = null, monthlyNet = null;
  try {
    if (typeof finMonthPL === 'function') {
      var dt = _bankDate(day);
      var ym = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
      var pl = finMonthPL(dt.getFullYear(), ym);
      if (pl && typeof pl.netC === 'number') {
        var days = (typeof pl.days === 'number' && pl.days > 0) ? pl.days : 30;
        monthlyNet = Math.round(pl.netC / 100 / days * 30);
        if (annualInterest > 0) coverage = (monthlyNet * 12 + annualInterest) / annualInterest;
      }
    }
  } catch (e) {}
  return {
    day: day, debtRatio: bankDebtRatio(), debtRatioMax: BANK_DEEP_PARAMS.covenantDebtRatioMax,
    annualInterest: Math.round(annualInterest), monthlyNet: monthlyNet,
    coverage: coverage, coverageMin: BANK_DEEP_PARAMS.covenantCoverageMin,
    outstanding: _bankDeepOutstanding(),
  };
}
function _bankCovenantApplyRateUp(st, up) {
  var delta = BANK_DEEP_PARAMS.covenantRateUpBp / 10000 * (up ? 1 : -1);
  (st.bankLoans || []).forEach(function (ln) {
    if (ln.kind !== 'synd' || (ln.status !== 'active' && ln.status !== 'overdue')) return;
    if (up && !ln._covenantUp) { ln.rate = Math.round((ln.rate + delta) * 10000) / 10000; ln._covenantUp = true; }
    if (!up && ln._covenantUp) { ln.rate = Math.round((ln.rate + delta) * 10000) / 10000; ln._covenantUp = false; }
  });
  bankDeepState().bonds.forEach(function (b) {
    if (b.status !== 'active' && b.status !== 'overdue') return;
    if (up && !b._covenantUp) { b.couponRate = Math.round((b.couponRate + delta) * 10000) / 10000; b._covenantUp = true; }
    if (!up && b._covenantUp) { b.couponRate = Math.round((b.couponRate + delta) * 10000) / 10000; b._covenantUp = false; }
  });
}
function bankCovenantCheck(day, opts) {
  opts = opts || {};
  var st = bankStateData();
  var c = bankDeepState().covenant;
  day = (typeof day === 'number') ? day : _bankDay();
  var out = _bankDeepOutstanding();
  if (out.total <= 0) return { ok: true, skipped: true, reason: '没有银团贷款和债券在身，不必复核约定', status: c.status };
  if (!opts.force && c.nextCheckDay && day < c.nextCheckDay) return { ok: true, skipped: true, reason: '还没到复核的日子', status: c.status, nextCheckDay: c.nextCheckDay };
  var m = bankCovenantMetrics();
  var breaches = [];
  if (m.debtRatio > m.debtRatioMax) breaches.push('资产负债率 ' + Math.round(m.debtRatio * 100) + '%，越过了约定的 ' + Math.round(m.debtRatioMax * 100) + '%');
  if (m.coverage != null && m.coverage < m.coverageMin) breaches.push('赚的钱只够付利息的 ' + m.coverage.toFixed(2) + ' 倍，低于约定的 ' + m.coverageMin + ' 倍');
  c.lastCheckDay = day;
  c.nextCheckDay = day + BANK_DEEP_PARAMS.covenantCheckDays;
  c.checks.push({ day: day, debtRatio: Math.round(m.debtRatio * 10000) / 10000, coverage: m.coverage == null ? null : Math.round(m.coverage * 100) / 100, breaches: breaches.slice() });
  if (c.checks.length > 40) c.checks.splice(0, c.checks.length - 40);
  if (breaches.length) {
    var wasBreach = c.status === '违约';
    c.status = '违约'; c.frozen = true; c.accelAvailable = true;
    if (!wasBreach) {
      c.breachCount++;
      if (!c.rateUpApplied) { _bankCovenantApplyRateUp(st, true); c.rateUpApplied = true; }
      st.credit.events.push({ day: day, delta: -4, why: '触碰了与银行的借款约定' });
      _bankDeepCreditRecord('契约违约', 'covenant-' + day, out.total, '借款约定复核未通过：' + breaches.join('；'));
      _bankLedger(st, '约定', '借款约定复核未通过（' + breaches.join('；') + '）。银团与债券利率上浮 '
        + (BANK_DEEP_PARAMS.covenantRateUpBp / 100) + ' 个百分点，新借款冻结，银行有权要求提前到期');
      try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', '借款约定复核没通过：' + breaches.join('；') + '。利率已经上浮，新借款被冻结，尽快把负债降下来或向银行申请宽限。', '经营'); } catch (e) {}
    } else {
      _bankLedger(st, '约定', '借款约定复核仍未通过（' + breaches.join('；') + '），新借款继续冻结');
    }
    _bankEmit('covenantBreach');
    return { ok: false, breach: true, breaches: breaches, metrics: m, status: c.status };
  }
  var wasBad = c.status !== '正常';
  c.status = '正常'; c.frozen = false; c.accelAvailable = false;
  if (c.rateUpApplied) { _bankCovenantApplyRateUp(st, false); c.rateUpApplied = false; }
  _bankLedger(st, '约定', '借款约定复核通过：资产负债率 ' + Math.round(m.debtRatio * 100) + '%'
    + (m.coverage != null ? '，赚的钱够付利息的 ' + m.coverage.toFixed(2) + ' 倍' : '')
    + (wasBad ? '。利率恢复原样，新借款解冻' : ''));
  _bankEmit('covenantOk');
  return { ok: true, breach: false, breaches: [], metrics: m, status: c.status };
}
/* 申请宽限：付一笔费用，银行同意这一季先不冻结、不提前到期；
 * 利率上浮保留，下次复核再看。 */
function bankCovenantWaiver() {
  var st = bankStateData();
  var c = bankDeepState().covenant;
  if (c.status !== '违约') return { ok: false, reason: '现在没有触碰约定，不必申请宽限' };
  var out = _bankDeepOutstanding();
  var fee = Math.max(10000, Math.round(out.total * BANK_DEEP_PARAMS.covenantWaiverFeeRate));
  if (bankCash() < fee) return { ok: false, reason: '可用现金不足，宽限费用要 ' + _bankMoney(fee) };
  var paid = false;
  try { paid = GAME.mut.money.spend(fee, '借款约定宽限费用'); } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: '付款失败' };
  var day = _bankDay();
  c.status = '豁免中'; c.frozen = false; c.accelAvailable = false;
  c.nextCheckDay = day + BANK_DEEP_PARAMS.covenantCheckDays;
  _bankLedger(st, '约定', '银行同意宽限一季，费用 ' + _bankMoney(fee) + '。新借款暂时解冻，利率上浮保留，下次复核再看', fee);
  _bankEmit('covenantWaiver');
  return { ok: true, fee: fee, nextCheckDay: c.nextCheckDay };
}
/* 提前到期：违约后银行行使权利，银团与债券改为 30 天后到期，
 * 到期还不上照逾期罚息走。 */
function bankCovenantAccelerate() {
  var st = bankStateData();
  var c = bankDeepState().covenant;
  if (c.status !== '违约' || !c.accelAvailable) return { ok: false, reason: '银行现在没有要求提前到期' };
  var day = _bankDay();
  var due = day + BANK_DEEP_PARAMS.covenantAccelGraceDays;
  var touched = 0;
  (st.bankLoans || []).forEach(function (ln) {
    if (ln.kind !== 'synd' || (ln.status !== 'active' && ln.status !== 'overdue')) return;
    ln.dueDay = Math.min(ln.dueDay, due);
    (ln.schedule || []).forEach(function (inst) {
      if (inst.status === '待付') inst.dueDay = Math.min(inst.dueDay, due);
    });
    touched++;
  });
  bankDeepState().bonds.forEach(function (b) {
    if (b.status !== 'active' && b.status !== 'overdue') return;
    b.dueDay = Math.min(b.dueDay, due);
    b.nextCouponDay = Math.min(b.nextCouponDay, b.dueDay);
    b.lastPenaltyDay = Math.max(b.lastPenaltyDay || 0, b.dueDay);
    touched++;
  });
  c.accelAvailable = false; c.acceleratedDay = day;
  _bankLedger(st, '约定', '银行行使提前到期权利：银团贷款与债券改为 ' + BANK_DEEP_PARAMS.covenantAccelGraceDays + ' 天后到期，先把现金筹好');
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', '银行要求银团贷款和债券提前到期，30 天内要把钱还上，逾期会按罚息计。', '经营'); } catch (e) {}
  _bankEmit('covenantAccelerate');
  return { ok: true, dueDay: due, touched: touched };
}
function bankCovenantView() {
  var c = bankDeepState().covenant;
  var m = bankCovenantMetrics();
  return {
    status: c.status, frozen: _bankCovenantFrozen(), lastCheckDay: c.lastCheckDay,
    nextCheckDay: c.nextCheckDay, breachCount: c.breachCount, accelAvailable: c.accelAvailable,
    checks: c.checks.slice(-8), metrics: m,
  };
}
function bankDeepView() {
  var st = bankStateData();
  var day = _bankDay();
  return {
    syndLoans: (st.bankLoans || []).filter(function (ln) { return ln.kind === 'synd'; }),
    bonds: bankDeepState().bonds.map(function (b) {
      return Object.assign({}, b, { price: bankBondPrice(b, day), annualCoupon: Math.round(b.principal * b.couponRate) });
    }),
    covenant: bankCovenantView(), outstanding: _bankDeepOutstanding(),
  };
}

/* ---- 日推进：债券付息/到期/逾期罚息 + 约定定期复核 ---- */
function _bankBondProcessDay(day) {
  var st = bankStateData();
  bankDeepState().bonds.forEach(function (b) {
    if (b.status !== 'active' && b.status !== 'overdue') return;
    /* 到期前每年的付息日（快进多日逐期处理，不漏期、不重复） */
    var guard = 0;
    while (b.nextCouponDay <= day && b.nextCouponDay < b.dueDay && guard++ < 12) {
      var coupon = Math.round(b.principal * b.couponRate);
      var paid = false;
      try { paid = GAME.mut.money.spend(coupon, '公司债券付息'); } catch (e) { paid = false; }
      if (paid) {
        b.couponPaid += coupon;
        _bankLedger(st, '债券', b.name + '付息 ' + _bankMoney(coupon) + '，已付给持有人', coupon);
      } else {
        /* 付不出的利息滚入要还的总额，债务同步增加，并落信用记录 */
        b.balance += coupon; b._rolls++;
        try { GAME.state.money.loan += coupon; } catch (e) {}
        if (b.status !== 'overdue') {
          b.status = 'overdue';
          st.credit.events.push({ day: day, delta: -BANK_PARAMS.overdueScoreHit, why: '公司债券利息到期未付' });
          _bankDeepCreditRecord('逾期', b.id, coupon, b.name + '利息到期未付');
        }
        _bankLedger(st, '逾期', b.name + '利息 ' + _bankMoney(coupon) + ' 到期没付上，已滚入要还的总额');
      }
      b.lastCouponDay = b.nextCouponDay;
      b.nextCouponDay += 365;
    }
    /* 到期还本付息 */
    if (day >= b.dueDay && b.balance > 0 && !b._maturityTried) {
      b._maturityTried = true;
      /* 最后一期利息按距上次付息的天数算：正常到期正好一年，提前到期只算到到期日 */
      var accruedDays = Math.max(0, Math.min(365, b.dueDay - (typeof b.lastCouponDay === 'number' ? b.lastCouponDay : b.dueDay - 365)));
      var finalCoupon = Math.round(b.principal * b.couponRate * accruedDays / 365);
      var totalDue = b.balance + finalCoupon;
      var paidAll = false;
      try { paidAll = GAME.mut.money.spend(totalDue, '公司债券到期还本付息'); } catch (e) { paidAll = false; }
      if (paidAll) {
        try { GAME.state.money.loan -= b.balance; } catch (e) {}
        b.couponPaid += finalCoupon;
        b.balance = 0; b.principal = 0; b.status = 'closed'; b.closedDay = day;
        _bankLedger(st, '债券', b.name + '到期还本付息 ' + _bankMoney(totalDue) + '，已全部还清', totalDue);
        return;
      }
      /* 到期还不上：最后一期利息滚入总额，转逾期按罚息计 */
      b.balance += finalCoupon; b._rolls++;
      try { GAME.state.money.loan += finalCoupon; } catch (e) {}
      if (b.status !== 'overdue') {
        st.credit.events.push({ day: day, delta: -BANK_PARAMS.overdueScoreHit, why: '公司债券到期未还' });
        _bankDeepCreditRecord('逾期', b.id, totalDue, b.name + '到期未还');
      }
      b.status = 'overdue'; b.overdueDay = day; b.lastPenaltyDay = day;
      _bankLedger(st, '逾期', b.name + '到期要还 ' + _bankMoney(totalDue) + '，账上现金不够没还上，已转逾期按罚息计息');
      try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', b.name + '到期了，账上现金不够没还上，逾期后按罚息计，尽快筹钱补上。', '经营'); } catch (e) {}
      return;
    }
    /* 逾期罚息按日计：现金够付从现金扣，不够滚入总额（与贷款同一口径） */
    if (b.status === 'overdue' && day > b.dueDay && b.balance > 0) {
      var last = (typeof b.lastPenaltyDay === 'number') ? b.lastPenaltyDay : b.dueDay;
      var days = day - last;
      if (days > 0) {
        b.lastPenaltyDay = day;
        var penalty = Math.round(b.balance * b.couponRate * BANK_DEEP_PARAMS.bondPenaltyMult * days / 365);
        if (penalty > 0) {
          var cash = Math.max(0, bankCash());
          var pay = Math.min(penalty, cash);
          if (pay > 0) { try { GAME.mut.money.spend(pay, '公司债券逾期罚息'); } catch (e) {} }
          if (pay < penalty) {
            b.balance += (penalty - pay); b._rolls++;
            try { GAME.state.money.loan += (penalty - pay); } catch (e) {}
          }
          _bankLedger(st, '计息', b.name + '逾期罚息 ' + _bankMoney(penalty), penalty);
        }
      }
    }
  });
}
function _bankDeepProcessDay(day) {
  _bankBondProcessDay(day);
  var c = bankDeepState().covenant;
  if (c.nextCheckDay && day >= c.nextCheckDay && _bankDeepOutstanding().total > 0) bankCovenantCheck(day, {});
}

/* ================= 界面：银团与债券页签 ================= */
var bankDeepUi = { syndAmount: 5000000, syndYears: 3, bondAmount: 3000000, bondYears: 3 };
function bankFinanceDeepHtml(r) {
  var st = bankStateData();
  var view = bankDeepView();
  var cov = view.covenant, m = cov.metrics;
  var leadOpts = BANK_PARAMS.banks.map(function (p) {
    return '<option value="' + p.id + '"' + (p.id === r.mainBankId ? ' selected' : '') + '>' + _bankEsc(p.name) + '</option>';
  }).join('');
  var plan = bankSyndicatePlan(bankDeepUi.syndAmount, r.mainBankId);
  var planHtml = '';
  if (plan.ok) {
    planHtml = _bankTable(['银行', '担的份额', '出资金额', '该行报价'],
      plan.members.map(function (mm) {
        return _bankRow([
          '<b>' + _bankEsc(mm.bankName) + '</b>' + (mm.bankId === plan.leadId ? ' <span class="pill">牵头行</span>' : ''),
          Math.round(mm.share * 1000) / 10 + '%', _bankMoney(mm.amount), _bankPct(mm.rate),
        ]);
      }).join(''))
      + '<div class="kvR"><span>统一年利率</span><b>' + _bankPct(plan.rate) + '</b></div>'
      + '<div class="kvR"><span>组团费（放款时付给牵头行）</span><b>' + _bankMoney(plan.fee) + '</b></div>';
  } else {
    planHtml = '<div style="font-size:12px;color:#FF9D9D;font-weight:700;margin:8px 0">' + _bankEsc(plan.reason) + '</div>';
  }
  var syndRows = view.syndLoans.filter(function (ln) { return ln.status === 'active' || ln.status === 'overdue'; }).map(function (ln) {
    var lead = bankById(ln.bankId);
    var memberTxt = (ln.members || []).map(function (mm) {
      var p = bankById(mm.bankId);
      return (p ? p.name : mm.bankId) + ' ' + Math.round(mm.share * 1000) / 10 + '%（余 ' + _bankMoney(mm.balance) + '）';
    }).join('、');
    var unpaid = (ln.schedule || []).filter(function (i) { return i.status === '待付' || i.status === '逾期'; });
    var next = unpaid[0];
    return '<div style="margin:8px 0"><div class="kvR"><span><b>' + _bankEsc(lead ? lead.name : '') + '牵头的银团贷款</b> · ' + _bankEsc(ln.purpose || '大额融资') + '</span><b>' + _bankMoney(ln.balance) + '</b></div>'
      + '<div style="font-size:12px;color:var(--mut);font-weight:700">年利率 ' + _bankPct(ln.rate) + '，' + _bankDateTxt(ln.dueDay) + ' 到期'
      + (next ? '，下一期本金 ' + _bankMoney(next.amt) + ' ' + _bankDateTxt(next.dueDay) + ' 到期' + (next.status === '逾期' ? '（已逾期）' : '') : '')
      + (ln.status === 'overdue' ? '，<span style="color:#FF9D9D">已逾期，利率已按约定上浮</span>' : '') + '<br>各行份额：' + _bankEsc(memberTxt) + '</div>'
      + '<span style="display:flex;gap:6px;margin-top:6px"><input type="number" min="0" step="10000" placeholder="提前还款金额，空着为还清" id="bkSyndRepayAmt-' + ln.id + '" style="width:210px;min-height:32px"><button class="actBtn" data-bank-synd-repay="' + ln.id + '">提前还款</button></span></div>';
  }).join('');
  var quote = bankBondQuote(bankDeepUi.bondAmount, bankDeepUi.bondYears);
  var bondRows = view.bonds.filter(function (b) { return b.status === 'active' || b.status === 'overdue'; }).map(function (b) {
    var uw = bankById(b.underwriterId);
    return '<div style="margin:8px 0"><div class="kvR"><span><b>' + _bankEsc(b.name) + '</b> · ' + _bankEsc(uw ? uw.name : '') + '承销</span><b>' + _bankMoney(b.balance) + '</b></div>'
      + '<div style="font-size:12px;color:var(--mut);font-weight:700">票面利率 ' + _bankPct(b.couponRate) + '，每年付息 ' + _bankMoney(b.annualCoupon)
      + '，' + _bankDateTxt(b.dueDay) + ' 到期还本'
      + '；现在市场上每百元面值约值 ' + b.price.toFixed(2) + ' 元'
      + (b.status === 'overdue' ? '，<span style="color:#FF9D9D">已逾期，按罚息计息</span>' : '') + '</div>'
      + '<span style="display:flex;gap:6px;margin-top:6px"><input type="number" min="0" step="10000" placeholder="赎回金额，空着为全部" id="bkBondRedeemAmt-' + b.id + '" style="width:210px;min-height:32px"><button class="actBtn" data-bank-bond-redeem="' + b.id + '">赎回</button></span></div>';
  }).join('');
  var covHtml = '<h4 style="margin-top:16px">与银行的借款约定</h4>'
    + '<div class="kvR"><span>资产负债率（约定不越过 ' + Math.round(m.debtRatioMax * 100) + '%）</span><b style="color:' + (m.debtRatio > m.debtRatioMax ? '#FF9D9D' : '#7BC98F') + '">' + Math.round(m.debtRatio * 100) + '%</b></div>'
    + '<div class="kvR"><span>赚的钱够付利息的倍数（约定至少 ' + m.coverageMin + ' 倍）</span><b>' + (m.coverage == null ? '本月账目还没出来，暂不复核这一条' : m.coverage.toFixed(2) + ' 倍') + '</b></div>'
    + '<div class="kvR"><span>一年要付的利息约</span><b>' + _bankMoney(m.annualInterest) + '</b></div>'
    + '<div class="kvR"><span>约定状态</span><b style="color:' + (cov.status === '违约' ? '#FF9D9D' : '#7BC98F') + '">' + _bankEsc(cov.status) + (cov.frozen ? '，新借款已冻结' : '') + '</b></div>'
    + (cov.nextCheckDay && view.outstanding.total > 0
      ? '<div class="kvR"><span>下次复核</span><b>' + _bankDateTxt(cov.nextCheckDay) + '</b></div>' : '')
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'
    + (view.outstanding.total > 0 ? '<button class="actBtn blue" id="bkCovCheck">请银行现在复核</button>' : '')
    + (cov.status === '违约' ? '<button class="actBtn" id="bkCovWaiver">向银行申请宽限一季</button>' : '')
    + (cov.accelAvailable ? '<button class="actBtn" id="bkCovAccel">确认提前到期安排</button>' : '')
    + '</div>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">签下银团贷款或发行债券时，公司和银行约好这两条线，每季复核一次。越了线，银团与债券的利率会上浮，新借款会被冻结，银行还有权要求提前把钱还上；复核通过后恢复原样。申请宽限要付一笔费用，银行同意这一季先不冻结。</div>';
  return '<h4>银团贷款</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:6px 0">金额太大、一家银行担不下时，由一家牵头、多家银行按份额一起放款，统一签约、一次到账，按季还本。公司现在信用 ' + r.credit.score + ' 分（' + _bankEsc(r.credit.grade) + ' 级）。</div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:8px 0">'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">牵头行<br><select id="bkSyndLead" style="min-height:36px">' + leadOpts + '</select></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">金额（元）<br><input id="bkSyndAmt" type="number" min="0" step="100000" value="' + bankDeepUi.syndAmount + '" style="min-height:36px;width:150px"></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">期限<br><select id="bkSyndYears" style="min-height:36px">'
    + [2, 3, 4, 5].map(function (y) { return '<option value="' + y + '"' + (y === bankDeepUi.syndYears ? ' selected' : '') + '>' + y + ' 年</option>'; }).join('') + '</select></label>'
    + '<button class="actBtn blue" id="bkSyndPlan">测算各行份额</button>'
    + '<button class="actBtn" id="bkSyndGo">统一签约放款</button></div>'
    + planHtml
    + (syndRows ? '<h4 style="margin-top:14px">正在还的银团贷款</h4>' + syndRows : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:8px 0">目前没有银团贷款。签约后一年内提前还款要收还款金额的 0.5%，满一年后不收。</div>')
    + '<h4 style="margin-top:16px">公司债券</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:6px 0">向市场借钱：利率看公司的信用，信用越好利率越低。每年付一次利息，到期把本金还上；发行时要付承销费。</div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:8px 0">'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">承销银行<br><select id="bkBondUw" style="min-height:36px">' + leadOpts + '</select></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">发行规模（元）<br><input id="bkBondAmt" type="number" min="0" step="100000" value="' + bankDeepUi.bondAmount + '" style="min-height:36px;width:150px"></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">期限<br><select id="bkBondYears" style="min-height:36px">'
    + [2, 3, 4, 5].map(function (y) { return '<option value="' + y + '"' + (y === bankDeepUi.bondYears ? ' selected' : '') + '>' + y + ' 年</option>'; }).join('') + '</select></label>'
    + '<button class="actBtn blue" id="bkBondQuoteBtn">看发行条件</button>'
    + '<button class="actBtn" id="bkBondGo">发行债券</button></div>'
    + '<div class="kvR"><span>按现在信用发 ' + _bankMoney(quote.amount) + '、' + quote.years + ' 年期的票面利率</span><b>' + _bankPct(quote.couponRate) + '</b></div>'
    + (quote.tightenBp > 0
      ? '<div class="kvR"><span style="color:#FF9D9D">银行正收紧贷款</span><b style="color:#FF9D9D">这阵子新发债券，票面已上浮约 ' + (quote.tightenBp / 100) + ' 个百分点；已经发行的债券票面不变，只是市场上旧债券的价格会跌一些。等收紧过去再发，每年能省一笔利息。</b></div>'
      : '')
    + '<div class="kvR"><span>每年要付的利息</span><b>' + _bankMoney(quote.annualCoupon) + '</b></div>'
    + '<div class="kvR"><span>承销费（发行到账时扣）</span><b>' + _bankMoney(quote.fee) + '</b></div>'
    + (bondRows ? '<h4 style="margin-top:14px">已发行的债券</h4>' + bondRows : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:8px 0">目前没有发行的债券。距到期一年以上提前赎回要付 1% 溢价。债券在市场上的价格会随公司信用和市场利率涨跌，信用变差时价格会跌。</div>')
    + covHtml
    + '<div id="bkDeepMsg" style="font-size:12.5px;font-weight:800;margin-top:10px"></div>';
}
function _bankDeepBind(el, B, dept) {
  var msg = function (text, ok) {
    var n = el.querySelector('#bkDeepMsg');
    if (n) { n.textContent = text; n.style.color = ok ? '#7BC98F' : '#FF9D9D'; }
  };
  var val = function (id) { var n = el.querySelector(id); return n ? n.value : null; };
  var planBtn = el.querySelector('#bkSyndPlan');
  if (planBtn) planBtn.addEventListener('click', function () {
    bankDeepUi.syndAmount = +val('#bkSyndAmt') || bankDeepUi.syndAmount;
    bankDeepUi.syndYears = +val('#bkSyndYears') || bankDeepUi.syndYears;
    bankFinanceHome(el, B, dept);
  });
  var syndGo = el.querySelector('#bkSyndGo');
  if (syndGo) syndGo.addEventListener('click', function () {
    var res = bankSyndicateSign({ amount: +val('#bkSyndAmt') || 0, leadId: val('#bkSyndLead'), years: +val('#bkSyndYears') || 3, purpose: '大额融资' });
    if (res.ok) bankFinanceHome(el, B, dept);
    msg(res.ok ? '✔ 银团贷款已统一放款，实际到账 ' + _bankMoney(res.netCash) + '（已扣组团费）。' : res.reason, res.ok);
  });
  el.querySelectorAll('[data-bank-synd-repay]').forEach(function (b) {
    b.addEventListener('click', function () {
      var inp = el.querySelector('#bkSyndRepayAmt-' + b.dataset.bankSyndRepay);
      var res = bankRepayLoan(b.dataset.bankSyndRepay, inp ? (+inp.value || 0) : 0);
      if (res.ok) bankFinanceHome(el, B, dept);
      msg(res.ok ? '✔ 已还款 ' + _bankMoney(res.paid) + (res.fee ? '，提前还款费用 ' + _bankMoney(res.fee) : '') + (res.closed ? '，这笔银团贷款已结清。' : '。') : res.reason, res.ok);
    });
  });
  var quoteBtn = el.querySelector('#bkBondQuoteBtn');
  if (quoteBtn) quoteBtn.addEventListener('click', function () {
    bankDeepUi.bondAmount = +val('#bkBondAmt') || bankDeepUi.bondAmount;
    bankDeepUi.bondYears = +val('#bkBondYears') || bankDeepUi.bondYears;
    bankFinanceHome(el, B, dept);
  });
  var bondGo = el.querySelector('#bkBondGo');
  if (bondGo) bondGo.addEventListener('click', function () {
    var res = bankBondIssue({ amount: +val('#bkBondAmt') || 0, years: +val('#bkBondYears') || 3, underwriterId: val('#bkBondUw') });
    if (res.ok) bankFinanceHome(el, B, dept);
    msg(res.ok ? '✔ 债券已发行，实际到账 ' + _bankMoney(res.netCash) + '（已扣承销费），票面利率 ' + _bankPct(res.bond.couponRate) + '。' : res.reason, res.ok);
  });
  el.querySelectorAll('[data-bank-bond-redeem]').forEach(function (b) {
    b.addEventListener('click', function () {
      var inp = el.querySelector('#bkBondRedeemAmt-' + b.dataset.bankBondRedeem);
      var res = bankBondRedeem(b.dataset.bankBondRedeem, inp ? (+inp.value || 0) : 0);
      if (res.ok) bankFinanceHome(el, B, dept);
      msg(res.ok ? '✔ 已赎回 ' + _bankMoney(res.paid) + (res.premium ? '，溢价 ' + _bankMoney(res.premium) : '') + (res.closed ? '，这期债券已全部还清。' : '。') : res.reason, res.ok);
    });
  });
  var covCheck = el.querySelector('#bkCovCheck');
  if (covCheck) covCheck.addEventListener('click', function () {
    var res = bankCovenantCheck(_bankDay(), { force: true });
    bankFinanceHome(el, B, dept);
    msg(res.skipped ? res.reason : (res.breach ? '复核未通过：' + res.breaches.join('；') + '。' : '✔ 复核通过，约定状态正常。'), !res.breach);
  });
  var covWaiver = el.querySelector('#bkCovWaiver');
  if (covWaiver) covWaiver.addEventListener('click', function () {
    var res = bankCovenantWaiver();
    if (res.ok) bankFinanceHome(el, B, dept);
    msg(res.ok ? '✔ 银行同意宽限一季，费用 ' + _bankMoney(res.fee) + '。' : res.reason, res.ok);
  });
  var covAccel = el.querySelector('#bkCovAccel');
  if (covAccel) covAccel.addEventListener('click', function () {
    var res = bankCovenantAccelerate();
    if (res.ok) bankFinanceHome(el, B, dept);
    msg(res.ok ? '已确认：银团贷款与债券改为 30 天后到期，先把现金筹好。' : res.reason, res.ok);
  });
}

/* ================= 银行深化二期（v2.49）：授信组合 / 供应链金融 / 绿色信贷与 ESG 评级 =================
 * 三件事，全部玩家亲手开启、全部真账：
 *  - 授信组合：各行额度、占用、到期分布一页看清；可向某行申请增额/减额/改期限，
 *    银行按信用与往来批复，批下来的增减额真实进 bankCreditLine 的可用额度，到期失效。
 *  - 供应链金融：应收账款保理只收真实应收（外卖平台待结批次、加盟店欠款），
 *    债权转让给银行后原批次不再向公司付款；预付折价与手续费当场扣清，
 *    到期银行向付款方收款，坏账按有无追索分别处理。供应商付款融资由银行
 *    先付供应商，公司到期连本带息还银行，进既有贷款台账按日计息。
 *  - 绿色信贷与 ESG 评级：评级按真实经营数据算（读不到的项标「暂无」，不编数），
 *    玩家申请参加评级后才影响部分银行的新贷款报价与额度（封顶、只算一次、
 *    已签合同不回改）；节能改造、新能源配送可申请绿色专项贷款，利率有优惠、
 *    额度有倾斜，项目建成投用后进评级的能耗项。
 * 状态挂 GAME.state.bank.v249（随存档整仓序列化），旧档懒补齐、防串档自愈；
 * 默认不参加评级、不申请调整、不做保理时，开局报价与额度与旧版逐位一致。
 * 日界推进：bankV249Tick(day) 需集成组挂载到日界（与 bankDailyTick 同日调用即可，
 * 函数内部按天去重、逐日补跑，重复调用不重复动钱）。 */
var BANK_V249_PARAMS = {
  /* 授信组合调整 */
  lineFeeRate: 0.001,            // 增额批复生效时收的授信安排费（按批复增额）
  lineMinTermDays: 90, lineMaxTermDays: 1095,
  lineCeilingMul: 1.6,           // 单行授信天花板 = 该行画像上限 × 1.6
  /* 保理：有追索预付高、价低；无追索预付低、价高，坏账银行自己担 */
  factorRecourseAdvance: 0.90, factorNonAdvance: 0.82,
  factorRecourseFeeRate: 0.003, factorNonFeeRate: 0.005,
  factorRecourseSpreadBp: 80, factorNonSpreadBp: 160,
  factorDefaultPct: { platform: 2, franchise: 8 },  // 付款方到期没付上的比例（按单号定，同一笔结果不变）
  factorRecoursePenaltyRate: 0.015,                  // 追索时在预付金额外加收的比例
  factorMinFace: 10000,
  /* 供应商付款融资 */
  payfinSpreadBp: 60, payfinFeeRate: 0.002,
  payfinMinDays: 30, payfinMaxDays: 180, payfinLineRatio: 0.5,
  /* ESG 评级：参加评级的银行、评级对新报价的影响（封顶 ±20bp）、额度倾斜 */
  esgBanks: ['icbc', 'ccb', 'boc', 'abc', 'cib', 'psbc', 'gzcb'],
  esgAdjBp: { AAA: -20, AA: -12, A: -6, BBB: 0, BB: 10, B: 15 },
  esgAdjCapBp: 20,
  esgLineTilt: { AAA: 1.08, AA: 1.05, A: 1.03 },
  esgWeights: { food: 0.30, staff: 0.25, energy: 0.25, charity: 0.10, compliance: 0.10 },
  /* 绿色专项贷款：评级越好优惠越多；与评级报价优惠合计封顶，同一份好评不重复算钱 */
  greenDiscountBp: { AAA: 45, AA: 35, A: 25, BBB: 15 },
  greenTotalDiscountCapBp: 65,
  greenLineRatio: 1.10,          // 额度倾斜：可批到可用额度的 110%
  greenMinAmount: 100000, greenMinTermDays: 365, greenMaxTermDays: 1095,
  greenProjects: {
    retrofit: { name: '门店节能改造', buildDays: 90 },
    evfleet: { name: '新能源配送车队', buildDays: 60 },
  },
};
if (!BANK_PARAMS.products.green) BANK_PARAMS.products.green = { name: '绿色专项贷款', baseSpreadBp: 60, lineRatio: 1.10, maxDays: 1095 };
if (!BANK_PARAMS.products.payfin) BANK_PARAMS.products.payfin = { name: '供应商付款融资', baseSpreadBp: 120, lineRatio: 0.50, maxDays: 180 };
if (!BANK_PARAMS.products.factor) BANK_PARAMS.products.factor = { name: '保理追索款', baseSpreadBp: 160, lineRatio: 1.00, maxDays: 365 };

/* ---- 状态自愈：旧档没有 v249 域、或记录损坏时补齐/修掉，不动已有好数据 ---- */
function _bankV249Heal(st) {
  if (!st.v249 || typeof st.v249 !== 'object' || Array.isArray(st.v249)) st.v249 = {};
  var v = st.v249;
  if (!v.lines || typeof v.lines !== 'object' || Array.isArray(v.lines)) v.lines = {};
  Object.keys(v.lines).forEach(function (id) {
    var L = v.lines[id];
    if (!L || typeof L !== 'object' || typeof L.adjYuan !== 'number' || !bankById(id)) delete v.lines[id];
  });
  if (!Array.isArray(v.lineApps)) v.lineApps = [];
  if (!Array.isArray(v.factors)) v.factors = [];
  v.factors = v.factors.filter(function (f) {
    return f && typeof f === 'object' && f.id && f.ref && typeof f.face === 'number' && f.face > 0
      && typeof f.advance === 'number' && typeof f.dueDay === 'number' && bankById(f.bankId);
  });
  v.factors.forEach(function (f) {
    if (['待收', '已收回', '坏账（银行承担）', '已追索', '已追索（转贷款）'].indexOf(f.status) < 0) f.status = '待收';
  });
  if (!Array.isArray(v.greenProjects)) v.greenProjects = [];
  v.greenProjects = v.greenProjects.filter(function (p) {
    return p && typeof p === 'object' && p.id && typeof p.doneDay === 'number';
  });
  if (!v.esg || typeof v.esg !== 'object' || Array.isArray(v.esg)) v.esg = {};
  if (typeof v.esg.enrolled !== 'boolean') v.esg.enrolled = false;
  if (typeof v.esg.enrollDay !== 'number') v.esg.enrollDay = 0;
  if (typeof v.esg.score !== 'number') v.esg.score = null;
  if (typeof v.esg.grade !== 'string') v.esg.grade = null;
  if (typeof v.esg.lastDay !== 'number') v.esg.lastDay = 0;
  if (typeof v._lastTickDay !== 'number' || v._lastTickDay <= 0) v._lastTickDay = _bankDay() - 1;
  return v;
}
function bankV249State() { return _bankV249Heal(bankStateData()); }
function _bankLineAdjYuan(st, bankId) {
  try {
    var L = st && st.v249 && st.v249.lines ? st.v249.lines[bankId] : null;
    if (!L || typeof L.adjYuan !== 'number') return 0;
    if (typeof L.expireDay === 'number' && _bankDay() > L.expireDay) return 0;
    return Math.round(L.adjYuan);
  } catch (e) { return 0; }
}

/* ================= 授信组合：总览与到期分布 ================= */
function bankLinePortfolio() {
  var st = bankStateData();
  var v = bankV249State();
  var day = _bankDay();
  var rows = BANK_PARAMS.banks.map(function (prof) {
    var line = bankCreditLine(prof.id);
    var adj = v.lines[prof.id] || null;
    var dueBuckets = { d90: 0, d365: 0, beyond: 0 };
    (st.bankLoans || []).forEach(function (ln) {
      if (ln.status !== 'active' && ln.status !== 'overdue') return;
      var bal = 0;
      if (ln.kind === 'synd' && Array.isArray(ln.members)) {
        ln.members.forEach(function (m) { if (m.bankId === prof.id) bal += m.balance || 0; });
      } else if (ln.bankId === prof.id) bal = ln.balance || 0;
      if (!bal) return;
      var left = (ln.dueDay || day) - day;
      if (left <= 90) dueBuckets.d90 += bal; else if (left <= 365) dueBuckets.d365 += bal; else dueBuckets.beyond += bal;
    });
    return {
      bankId: prof.id, bankName: prof.name, isMain: st.mainBankId === prof.id,
      line: line.line, used: line.used, left: line.left,
      usedRatio: line.line > 0 ? Math.round(line.used / line.line * 1000) / 1000 : 0,
      adjYuan: adj ? Math.round(adj.adjYuan) : 0,
      adjExpireDay: adj ? (adj.expireDay || null) : null,
      dueBuckets: dueBuckets,
    };
  });
  var totals = rows.reduce(function (t, r) {
    t.line += r.line; t.used += r.used; t.left += r.left;
    t.d90 += r.dueBuckets.d90; t.d365 += r.dueBuckets.d365; t.beyond += r.dueBuckets.beyond;
    return t;
  }, { line: 0, used: 0, left: 0, d90: 0, d365: 0, beyond: 0 });
  totals.usedRatio = totals.line > 0 ? Math.round(totals.used / totals.line * 1000) / 1000 : 0;
  var pendingApps = v.lineApps.filter(function (a) { return a.status === '审批中'; });
  return { day: day, rows: rows, totals: totals, pendingApps: pendingApps };
}

/* 申请调整某行授信：deltaYuan>0 增额、<0 减额、=0 只改期限。
 * 银行按信用与往来批复：信用越好、往来越多，增额批得越足；减额当场可批，
 * 但减不到已占用金额以下。批复在审批天数后生效，增额生效时收安排费。 */
function bankLineAdjustApply(bankId, deltaYuan, termDays) {
  var st = bankStateData();
  var v = bankV249State();
  var P = BANK_V249_PARAMS;
  var prof = bankById(bankId);
  if (!prof) return { ok: false, reason: '没有这家银行' };
  deltaYuan = Math.round(+deltaYuan || 0);
  termDays = Math.round(+termDays || 365);
  if (termDays < P.lineMinTermDays || termDays > P.lineMaxTermDays) {
    return { ok: false, reason: '授信期限只能选 ' + P.lineMinTermDays + '–' + P.lineMaxTermDays + ' 天' };
  }
  if (v.lineApps.some(function (a) { return a.bankId === bankId && a.status === '审批中'; })) {
    return { ok: false, reason: prof.name + '还有一笔授信调整在审批中，等结果出来再申请' };
  }
  var credit = bankRecalcCredit(false);
  var score = credit.score;
  var line = bankCreditLine(bankId);
  var rel = _bankRel(st, bankId);
  var approved = 0, note = '';
  if (deltaYuan > 0) {
    if (score < 55) return { ok: false, reason: '当前信用评级下，' + prof.name + '不愿再给公司增额，先把信用养回来' };
    var ratio = score >= 75 ? 1 : (score >= 65 ? 0.8 : 0.5);
    if ((rel.volume || 0) >= 2000000) ratio = Math.min(1, ratio + 0.1);
    var headroom = Math.max(0, Math.round(prof.cap * P.lineCeilingMul) - line.line);
    approved = Math.floor(Math.min(deltaYuan * ratio, headroom) / 10000) * 10000;
    if (approved < 10000) return { ok: false, reason: prof.name + '给公司的授信已经到顶了，这次增不了额' };
    note = approved >= deltaYuan ? '按申请金额批复' : '按公司现在的信用与往来，先批这么多';
  } else if (deltaYuan < 0) {
    approved = Math.max(deltaYuan, -(line.line - line.used));
    approved = Math.ceil(approved / 10000) * 10000;
    if (approved >= 0) return { ok: false, reason: '这家行的额度已经用满了，减额会压到正在用的钱，先把贷款还下来' };
    note = '减额不影响正在用的钱';
  } else {
    if (score < 55) return { ok: false, reason: '当前信用评级下，' + prof.name + '不愿续授信期限' };
    approved = 0;
    note = '只续期限，额度不变';
  }
  var days = Math.max(1, prof.approveDays - (score >= BANK_PARAMS.greenChannelMinScore ? 1 : 0));
  st.seq++;
  var app = {
    id: 'line-' + st.seq, bankId: bankId, deltaYuan: deltaYuan, approvedYuan: approved,
    termDays: termDays, applyDay: _bankDay(), decideDay: _bankDay() + days,
    fee: approved > 0 ? Math.round(approved * P.lineFeeRate) : 0,
    status: '审批中', note: note, scoreAtApply: score,
  };
  v.lineApps.push(app);
  _bankLedger(st, '授信', '向' + prof.name + '申请' + (deltaYuan > 0 ? '增额 ' + _bankMoney(deltaYuan) : (deltaYuan < 0 ? '减额 ' + _bankMoney(-deltaYuan) : '续授信期限'))
    + '，期限 ' + termDays + ' 天，预计 ' + days + ' 天出结果', deltaYuan);
  _bankEmit('lineAdjustApply');
  return { ok: true, application: app, approveDays: days };
}
function _bankLineAppSettle(st, v, app, day) {
  var prof = bankById(app.bankId);
  if (app.fee > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(app.fee, '授信安排费'); } catch (e) { paid = false; }
    if (!paid) {
      app.status = '未生效';
      _bankLedger(st, '授信', (prof ? prof.name : '') + '批复的增额因为账上现金不够付安排费 ' + _bankMoney(app.fee) + '，这次没有生效');
      return;
    }
  }
  var prev = v.lines[app.bankId];
  var prevAdj = prev && typeof prev.adjYuan === 'number' && !(typeof prev.expireDay === 'number' && day > prev.expireDay)
    ? Math.round(prev.adjYuan) : 0;
  v.lines[app.bankId] = {
    adjYuan: prevAdj + app.approvedYuan, termDays: app.termDays,
    sinceDay: day, expireDay: day + app.termDays,
  };
  app.status = '已生效'; app.effectiveDay = day;
  var rel = _bankRel(st, app.bankId); rel.deals++;
  _bankLedger(st, '授信', (prof ? prof.name : '') + '授信调整已生效：' + (app.approvedYuan > 0 ? '增额 ' + _bankMoney(app.approvedYuan) : (app.approvedYuan < 0 ? '减额 ' + _bankMoney(-app.approvedYuan) : '期限续到 ' + app.termDays + ' 天'))
    + (app.fee ? '，安排费 ' + _bankMoney(app.fee) + ' 已付' : '') + '，这份授信到 ' + _bankDateTxt(day + app.termDays) + ' 为止', app.approvedYuan);
}

/* ================= 应收账款保理 =================
 * 只收真实应收：外卖平台待结批次（GAME.state.platforms.settlements 里
 * status='待结' 的批次）、加盟店欠款（GAME.state.franchise.stores 的 arrears）。
 * 卖出后债权归银行：平台批次改记已转让、不再向公司结算，加盟欠款清零转走，
 * 同一笔钱不会进两次账。 */
function bankFactorableReceivables() {
  var out = [];
  var v = bankV249State();
  var soldRefs = {};
  v.factors.forEach(function (f) { if (f.status === '待收') soldRefs[f.ref] = true; });
  try {
    var plat = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.platforms : null;
    if (plat && Array.isArray(plat.settlements)) {
      var names = { meituan: '美团外卖', eleme: '饿了么' };
      plat.settlements.forEach(function (s) {
        if (!s || s.status !== '待结' || !(s.amount > 0)) return;
        var ref = 'plat:' + s.id;
        if (soldRefs[ref]) return;
        out.push({
          ref: ref, source: 'platform',
          payer: (names[s.platformId] || s.platformId || '外卖平台') + '待结款',
          face: Math.round(s.amount), dueDay: typeof s.dueDay === 'number' ? s.dueDay : null,
        });
      });
    }
  } catch (e) {}
  try {
    var fr = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.franchise : null;
    if (fr && Array.isArray(fr.stores)) {
      fr.stores.forEach(function (s, i) {
        if (!s || !(s.arrears > 0)) return;
        var ref = 'fran:' + (s.id != null ? s.id : i);
        if (soldRefs[ref]) return;
        out.push({
          ref: ref, source: 'franchise',
          payer: (s.name || '加盟店') + '欠款',
          face: Math.round(s.arrears), dueDay: null,
        });
      });
    }
  } catch (e) {}
  return out;
}
function bankFactorQuote(ref, bankId, recourse, termDays) {
  var P = BANK_V249_PARAMS;
  var prof = bankById(bankId);
  if (!prof) return { ok: false, reason: '没有这家银行' };
  var rec = null;
  bankFactorableReceivables().forEach(function (r) { if (r.ref === ref) rec = r; });
  if (!rec) return { ok: false, reason: '这笔应收不在账上，或者已经卖出去了' };
  if (rec.face < P.factorMinFace) return { ok: false, reason: '这笔应收太小，银行不做保理' };
  var day = _bankDay();
  var days;
  if (rec.dueDay != null) {
    days = rec.dueDay - day;
    if (days < 1) return { ok: false, reason: '这笔钱已经到期了，直接等付款方结清更划算' };
  } else {
    days = Math.round(+termDays || 60);
    if (days < 15 || days > 180) return { ok: false, reason: '加盟欠款的收款期限只能选 15–180 天' };
  }
  recourse = recourse !== false;
  var baseRate = bankLoanQuote(bankId, 'op') || bankStateData().lpr.y1;
  var rate = Math.round((baseRate + (recourse ? P.factorRecourseSpreadBp : P.factorNonSpreadBp) / 10000) * 10000) / 10000;
  var advance = Math.round(rec.face * (recourse ? P.factorRecourseAdvance : P.factorNonAdvance));
  var discount = Math.round(advance * rate * days / 365);
  var fee = Math.round(rec.face * (recourse ? P.factorRecourseFeeRate : P.factorNonFeeRate));
  return {
    ok: true, ref: rec.ref, source: rec.source, payer: rec.payer, bankId: bankId, bankName: prof.name,
    recourse: recourse, face: rec.face, days: days, dueDay: day + days, rate: rate,
    advance: advance, discount: discount, fee: fee, payout: advance - discount - fee,
  };
}
function bankFactorSell(ref, bankId, recourse, termDays) {
  var st = bankStateData();
  var v = bankV249State();
  var q = bankFactorQuote(ref, bankId, recourse, termDays);
  if (!q.ok) return q;
  if (q.recourse && bankCreditLine(bankId).left < q.advance) {
    return { ok: false, reason: '有追索保理要占用' + q.bankName + '的授信额度，现在剩下的额度不够预付这笔钱' };
  }
  /* 债权转让：原应收从公司账上转走，付款方到期直接付银行 */
  var transferred = false;
  try {
    if (q.source === 'platform') {
      var plat = GAME.state.platforms;
      (plat.settlements || []).forEach(function (s) {
        if ('plat:' + s.id === ref && s.status === '待结') { s.status = '已转让'; s.factoredBankId = bankId; transferred = true; }
      });
    } else if (q.source === 'franchise') {
      var fr = GAME.state.franchise;
      (fr.stores || []).forEach(function (s, i) {
        if ('fran:' + (s.id != null ? s.id : i) === ref && s.arrears > 0) { s.arrears = 0; s.arrearsSinceDay = 0; transferred = true; }
      });
    }
  } catch (e) {}
  if (!transferred) return { ok: false, reason: '这笔应收刚刚已经不在账上了' };
  var got = false;
  try { got = GAME.mut.money.earn(q.payout, '应收账款保理预付'); } catch (e) { got = false; }
  if (!got) return { ok: false, reason: '银行预付没有到账，请稍后再试' };
  st.seq++;
  var f = {
    id: 'factor-' + st.seq, ref: q.ref, source: q.source, payer: q.payer, bankId: bankId,
    recourse: q.recourse, face: q.face, advance: q.advance, discount: q.discount, fee: q.fee,
    payout: q.payout, rate: q.rate, sellDay: _bankDay(), dueDay: q.dueDay, status: '待收',
  };
  v.factors.push(f);
  var rel = _bankRel(st, bankId); rel.volume += q.face; rel.deals++;
  _bankLedger(st, '保理', '把' + q.payer + ' ' + _bankMoney(q.face) + ' 卖给' + q.bankName
    + '（' + (q.recourse ? '有追索' : '无追索') + '），预付到账 ' + _bankMoney(q.payout)
    + '，折价 ' + _bankMoney(q.discount) + '、手续费 ' + _bankMoney(q.fee) + ' 已扣清；到期银行直接向付款方收款', q.payout);
  _bankEmit('factorSell');
  return { ok: true, factor: f, quote: q };
}
/* 付款方到期没付上：按单号定结果，同一笔在任何一天查都一样，不随手气变 */
function _bankFactorWillDefault(f) {
  var pct = BANK_V249_PARAMS.factorDefaultPct[f.source];
  if (typeof pct !== 'number') pct = 5;
  return (_bankHash(f.ref + '@' + f.dueDay) % 100) < pct;
}
function _bankFactorSettle(st, v, f, day) {
  var prof = bankById(f.bankId);
  var bankName = prof ? prof.name : '银行';
  if (!_bankFactorWillDefault(f)) {
    f.status = '已收回'; f.settledDay = day;
    _bankLedger(st, '保理', bankName + '已向付款方收回' + f.payer + ' ' + _bankMoney(f.face) + '，这笔保理了结', f.face);
    return;
  }
  if (!f.recourse) {
    f.status = '坏账（银行承担）'; f.settledDay = day;
    _bankLedger(st, '保理', f.payer + '到期没付上 ' + _bankMoney(f.face) + '。这笔是无追索保理，坏账由' + bankName + '自己承担，公司预付的钱不用退');
    try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', f.payer + '到期没付上，幸好这笔保理是无追索的，坏账由' + bankName + '承担，公司不用退预付的钱。', '经营'); } catch (e) {}
    return;
  }
  var repay = f.advance + Math.round(f.advance * BANK_V249_PARAMS.factorRecoursePenaltyRate);
  var paid = false;
  try { paid = GAME.mut.money.spend(repay, '保理追索还款'); } catch (e) { paid = false; }
  f.settledDay = day; f.repayYuan = repay;
  st.credit.events.push({ day: day, delta: -4, why: '保理应收坏账被银行追索' });
  if (paid) {
    f.status = '已追索';
    _bankLedger(st, '保理', f.payer + '到期没付上，' + bankName + '按有追索条款追回预付 ' + _bankMoney(f.advance)
      + ' 并加收 ' + _bankMoney(repay - f.advance) + '，已从账上扣清', repay);
  } else {
    /* 现金不够：追索款转成一笔 30 天到期的贷款，进台账按日计息，债务同步增加 */
    st.seq++;
    var ln = {
      id: 'bl-' + st.seq, bankId: f.bankId, kind: 'factor', principal: repay, balance: repay,
      rateType: 'fixed', spread: Math.round((f.rate - st.lpr.y1) * 10000), rate: f.rate,
      takenDay: day, dueDay: day + 30, lastInterestDay: day, nextRepriceDay: null,
      collateral: null, status: 'active', _rolls: 0, purpose: '保理追索款',
      schedule: [{ n: 1, amt: repay, origAmt: repay, dueDay: day + 30, paidDay: 0, status: '待付', creditRecorded: false }],
    };
    st.bankLoans.push(ln);
    try { GAME.state.money.loan += repay; } catch (e) {}
    f.status = '已追索（转贷款）'; f.loanId = ln.id;
    _bankLedger(st, '保理', f.payer + '到期没付上，' + bankName + '追索 ' + _bankMoney(repay)
      + '，账上现金不够，已转成 30 天到期的贷款，先把现金筹好', repay);
  }
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', f.payer + '到期没付上，' + bankName + '已按有追索条款追回预付的钱。以后卖应收时可以想想无追索，虽然预付少一些，坏账不用公司担。', '经营'); } catch (e) {}
}

/* ================= 供应商付款融资 =================
 * 银行先把货款付给供应商，公司延期到期连本带息还银行。整笔进既有贷款
 * 台账（kind='payfin'）：按日计息、占用授信、到期自动扣款、逾期罚息，
 * 与普通贷款同一本账；现金不经过公司账户，债务在签约时同步增加。 */
function bankSupplierPayFinance(opts) {
  opts = opts || {};
  var st = bankStateData();
  var P = BANK_V249_PARAMS;
  if (typeof _bankCovenantFrozen === 'function' && _bankCovenantFrozen()) {
    return { ok: false, reason: '公司触碰了与银行的借款约定，新借款已被冻结，先把约定事项处理好' };
  }
  var bankId = opts.bankId || st.mainBankId;
  var prof = bankById(bankId);
  if (!prof) return { ok: false, reason: '没有这家银行' };
  var supplier = String(opts.supplierName || '').trim();
  if (!supplier) return { ok: false, reason: '先把供应商名字填上，银行才知道把钱付给谁' };
  var amount = Math.round(+opts.amount || 0);
  if (amount < 10000) return { ok: false, reason: '付款融资金额至少 ¥1 万' };
  var deferDays = Math.round(+opts.deferDays || 90);
  if (deferDays < P.payfinMinDays || deferDays > P.payfinMaxDays) {
    return { ok: false, reason: '延期天数只能选 ' + P.payfinMinDays + '–' + P.payfinMaxDays + ' 天' };
  }
  var credit = bankRecalcCredit(false);
  if (credit.score < 55 && BANK_PARAMS.lowCreditChannels.indexOf(bankId) < 0) {
    return { ok: false, reason: '当前信用评级下，该行暂不受理付款融资' };
  }
  if (bankDebtRatio() > BANK_PARAMS.debtRatioMax) return { ok: false, reason: '公司负债已偏高，各行暂停新增借款' };
  var cap = Math.floor(bankCreditLine(bankId).left * P.payfinLineRatio);
  if (amount > cap) return { ok: false, reason: '超过' + prof.name + '当前可批的付款融资额度（约 ' + _bankMoney(cap) + '）' };
  var baseRate = bankLoanQuote(bankId, 'op') || st.lpr.y1;
  var rate = Math.round((baseRate + P.payfinSpreadBp / 10000) * 10000) / 10000;
  var fee = Math.round(amount * P.payfinFeeRate);
  var feePaid = false;
  try { feePaid = GAME.mut.money.spend(fee, '供应商付款融资手续费'); } catch (e) { feePaid = false; }
  if (!feePaid) return { ok: false, reason: '账上现金不够付手续费 ' + _bankMoney(fee) };
  var day = _bankDay();
  st.seq++;
  var ln = {
    id: 'bl-' + st.seq, bankId: bankId, kind: 'payfin', principal: amount, balance: amount,
    rateType: 'fixed', spread: Math.round((rate - st.lpr.y1) * 10000), rate: rate,
    takenDay: day, dueDay: day + deferDays, lastInterestDay: day, nextRepriceDay: null,
    collateral: null, status: 'active', _rolls: 0,
    purpose: '付' + supplier + '货款', supplierName: supplier,
    invoiceRef: opts.invoiceRef ? String(opts.invoiceRef) : null, fee: fee,
    schedule: [{ n: 1, amt: amount, origAmt: amount, dueDay: day + deferDays, paidDay: 0, status: '待付', creditRecorded: false }],
  };
  st.bankLoans.push(ln);
  try { GAME.state.money.loan += amount; } catch (e) {}
  var rel = _bankRel(st, bankId); rel.volume += amount; rel.deals++;
  bankNoteInquiry(bankId, true);
  _bankLedger(st, '供应链', prof.name + '已先付' + supplier + '货款 ' + _bankMoney(amount)
    + '，公司延期 ' + deferDays + ' 天还银行，年利率 ' + _bankPct(rate) + '，手续费 ' + _bankMoney(fee) + ' 已付', amount);
  _bankEmit('supplierPayFinance');
  return { ok: true, loan: ln, fee: fee, rate: rate, dueDay: ln.dueDay };
}

/* ================= ESG 评级：按真实经营数据算，读不到标暂无 =================
 * 五项：食安与门店卫生 / 员工状态 / 能耗与配送 / 公益 / 纳税与合规。
 * 每项只读游戏里已有的数据；读不到就是「暂无」，不拿平均数充数，
 * 权重按有数据的项重新分配。至少两项有数据才出评级。 */
function _bankEsgParts() {
  var parts = [];
  /* 食安与门店卫生：优先门店食安星级，其次门店健康分 */
  var food = null, foodNote = '暂无门店食安记录';
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenFoodSafetyStars === 'function') {
      var stars = GAME.sel.kitchenFoodSafetyStars();
      if (Array.isArray(stars) && stars.length) {
        var avgStar = stars.reduce(function (n, x) { return n + (+x || 0); }, 0) / stars.length;
        if (avgStar > 0) { food = Math.round(avgStar / 5 * 100); foodNote = '门店食安平均 ' + avgStar.toFixed(1) + ' 星'; }
      }
    }
  } catch (e) {}
  if (food == null) {
    try {
      var list = (GAME.sel && typeof GAME.sel.storeList === 'function') ? (GAME.sel.storeList() || []) : [];
      var hs = list.filter(function (s) { return s && typeof s.health === 'number'; });
      if (hs.length) {
        food = Math.round(hs.reduce(function (n, s) { return n + s.health; }, 0) / hs.length);
        foodNote = hs.length + ' 家门店的卫生健康分平均 ' + food + ' 分';
      }
    } catch (e) {}
  }
  parts.push({ key: 'food', name: '食安与门店卫生', score: food, note: foodNote });
  /* 员工状态：花名册里的满意度/士气，读不到标暂无 */
  var staff = null, staffNote = '暂无员工状态记录';
  try {
    var emps = (GAME.state.employees && GAME.state.employees.list) || [];
    var vals = [];
    emps.forEach(function (e) {
      if (!e) return;
      var val = (typeof e.satisfaction === 'number') ? e.satisfaction
        : (typeof e.morale === 'number') ? e.morale
        : (typeof e.happy === 'number') ? e.happy : null;
      if (val != null) vals.push(val);
    });
    if (vals.length) {
      staff = Math.round(vals.reduce(function (n, x) { return n + x; }, 0) / vals.length);
      staffNote = vals.length + ' 名员工的平均满意度 ' + staff + ' 分';
    }
  } catch (e) {}
  parts.push({ key: 'staff', name: '员工状态', score: staff, note: staffNote });
  /* 能耗与配送：绿色专项贷款建成的项目是真凭据；没有项目就没有这项数据 */
  var energy = null, energyNote = '还没有节能改造或新能源配送项目，这项暂无';
  try {
    var projs = bankV249State().greenProjects;
    var done = projs.filter(function (p) { return p.status === '已投用'; }).length;
    var doing = projs.filter(function (p) { return p.status === '建设中'; }).length;
    if (done + doing > 0) {
      energy = Math.min(95, 60 + done * 10 + doing * 5);
      energyNote = '已投用绿色项目 ' + done + ' 个' + (doing ? '，在建 ' + doing + ' 个' : '');
    }
  } catch (e) {}
  parts.push({ key: 'energy', name: '能耗与配送', score: energy, note: energyNote });
  /* 公益：只认账上能查到的捐赠记录 */
  var charity = null, charityNote = '暂无公益捐赠记录';
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.fdrLifeOverview === 'function') {
      var ov = GAME.sel.fdrLifeOverview();
      var don = ov && ov.charity && Array.isArray(ov.charity.donations) ? ov.charity.donations : null;
      if (don && don.length) {
        var totalC = don.reduce(function (n, d) { return n + (+d.amountC || 0); }, 0);
        if (totalC > 0) {
          charity = Math.min(95, 60 + Math.round(Math.log10(totalC / 100 + 1) * 8));
          charityNote = '累计公益捐赠 ' + _bankMoney(Math.round(totalC / 100));
        }
      }
    }
  } catch (e) {}
  parts.push({ key: 'charity', name: '公益', score: charity, note: charityNote });
  /* 纳税与合规：与信用评价同一份纳税记录 */
  var comp = null, compNote = '暂无纳税记录';
  try {
    var f = bankCreditFactors();
    if (f && typeof f.tax === 'number') {
      comp = Math.round(f.tax);
      compNote = '纳税信用 ' + (f.taxGrade || 'B') + ' 级，纳税记录 ' + comp + ' 分';
    }
  } catch (e) {}
  parts.push({ key: 'compliance', name: '纳税与合规', score: comp, note: compNote });
  return parts;
}
function bankEsgRating() {
  var v = bankV249State();
  var parts = _bankEsgParts();
  var wsum = 0, total = 0, have = 0;
  parts.forEach(function (p) {
    if (typeof p.score === 'number') {
      var w = BANK_V249_PARAMS.esgWeights[p.key] || 0;
      wsum += w; total += w * p.score; have++;
    }
  });
  var score = (have >= 2 && wsum > 0) ? Math.round(total / wsum) : null;
  var grade = score == null ? null : bankGradeOf(score);
  return {
    enrolled: v.esg.enrolled, enrollDay: v.esg.enrollDay,
    score: score, grade: grade, parts: parts, partsWithData: have,
    snapshotScore: v.esg.score, snapshotGrade: v.esg.grade, snapshotDay: v.esg.lastDay,
  };
}
/* 参加评级：玩家亲手申请。参加之前评级不影响任何报价与额度；
 * 参加之后银行按评级快照给新贷款报价，评级随经营数据每日更新。 */
function bankEsgEnroll() {
  var st = bankStateData();
  var v = bankV249State();
  var rating = bankEsgRating();
  if (rating.score == null) return { ok: false, reason: '公司现在能查到的经营记录太少，银行还评不出级，先把门店和纳税记录做起来' };
  var first = !v.esg.enrolled;
  v.esg.enrolled = true;
  if (first) v.esg.enrollDay = _bankDay();
  v.esg.score = rating.score; v.esg.grade = rating.grade; v.esg.lastDay = _bankDay();
  _bankLedger(st, '绿色评级', (first ? '公司参加了银行的绿色评级（ESG），首评 ' : '绿色评级更新为 ')
    + rating.score + ' 分 · ' + rating.grade + ' 级。参加评级的银行会按这个等级给新贷款报价');
  _bankEmit('esgEnroll');
  return { ok: true, rating: bankEsgRating() };
}
/* 评级对某行新报价的影响（bp）：没参加评级、或这家行不参加，一律 0；
 * 只用评级快照、封顶 ±20bp、只进新报价，同一份评级只算一次。 */
function _bankEsgQuoteBp(bankId) {
  try {
    if (typeof BANK_V249_PARAMS === 'undefined') return 0;
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.bank : null;
    var esg = st && st.v249 ? st.v249.esg : null;
    if (!esg || !esg.enrolled || !esg.grade) return 0;
    if (BANK_V249_PARAMS.esgBanks.indexOf(bankId) < 0) return 0;
    var bp = BANK_V249_PARAMS.esgAdjBp[esg.grade];
    if (typeof bp !== 'number') return 0;
    return Math.max(-BANK_V249_PARAMS.esgAdjCapBp, Math.min(BANK_V249_PARAMS.esgAdjCapBp, bp));
  } catch (e) { return 0; }
}
function _bankEsgLineTilt(bankId) {
  try {
    if (typeof BANK_V249_PARAMS === 'undefined') return 1;
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.bank : null;
    var esg = st && st.v249 ? st.v249.esg : null;
    if (!esg || !esg.enrolled || !esg.grade) return 1;
    if (BANK_V249_PARAMS.esgBanks.indexOf(bankId) < 0) return 1;
    var tilt = BANK_V249_PARAMS.esgLineTilt[esg.grade];
    return (typeof tilt === 'number' && tilt > 0) ? tilt : 1;
  } catch (e) { return 1; }
}

/* ================= 绿色专项贷款 ================= */
function bankGreenQuote(bankId, projectType, amount, termDays) {
  var st = bankStateData();
  var v = bankV249State();
  var P = BANK_V249_PARAMS;
  var prof = bankById(bankId);
  if (!prof) return { ok: false, reason: '没有这家银行' };
  var proj = P.greenProjects[projectType];
  if (!proj) return { ok: false, reason: '绿色专项贷款只支持门店节能改造和新能源配送车队' };
  if (!v.esg.enrolled || !v.esg.grade) return { ok: false, reason: '先参加银行的绿色评级，评出等级才能申请绿色专项贷款' };
  var discountBp = P.greenDiscountBp[v.esg.grade];
  if (typeof discountBp !== 'number') return { ok: false, reason: '公司现在的绿色评级是 ' + v.esg.grade + ' 级，还够不上绿色专项贷款，先把评级做上去' };
  amount = Math.round(+amount || 0);
  termDays = Math.round(+termDays || 730);
  if (termDays < P.greenMinTermDays || termDays > P.greenMaxTermDays) {
    return { ok: false, reason: '绿色专项贷款期限只能选 ' + P.greenMinTermDays + '–' + P.greenMaxTermDays + ' 天' };
  }
  var line = bankCreditLine(bankId);
  var cap = Math.floor(line.left * P.greenLineRatio);
  if (prof.singleCap) cap = Math.min(cap, prof.singleCap);
  var quoted = bankLoanQuote(bankId, 'op') || st.lpr.y1;
  /* 报价里已经含了评级优惠；专项优惠再叠一层，但合计封顶，同一份好评不重复算钱 */
  var esgBp = _bankEsgQuoteBp(bankId);
  var extraBp = Math.min(discountBp, Math.max(0, P.greenTotalDiscountCapBp + esgBp));
  var rate = Math.max(st.lpr.y1, Math.round((quoted - extraBp / 10000) * 10000) / 10000);
  return {
    ok: true, bankId: bankId, bankName: prof.name, projectType: projectType, projectName: proj.name,
    amount: amount, termDays: termDays, grade: v.esg.grade, score: v.esg.score,
    quotedRate: quoted, rate: rate, discountBp: extraBp, esgBp: esgBp, cap: cap,
    approveDays: Math.max(1, prof.approveDays),
  };
}
function bankApplyGreenLoan(bankId, projectType, amount, termDays, opts) {
  opts = opts || {};
  var st = bankStateData();
  var P = BANK_V249_PARAMS;
  if (typeof _bankCovenantFrozen === 'function' && _bankCovenantFrozen()) {
    return { ok: false, reason: '公司触碰了与银行的借款约定，新借款已被冻结，先把约定事项处理好' };
  }
  amount = Math.round(+amount || 0);
  if (amount < P.greenMinAmount) return { ok: false, reason: '绿色专项贷款至少申请 ' + _bankMoney(P.greenMinAmount) };
  var q = bankGreenQuote(bankId, projectType, amount, termDays);
  if (!q.ok) return q;
  if (amount > q.cap) return { ok: false, reason: '超过' + q.bankName + '当前可批的绿色专项额度（约 ' + _bankMoney(q.cap) + '）' };
  var credit = bankRecalcCredit(false);
  if (credit.score < 55) return { ok: false, reason: '当前信用评级下，银行暂不受理绿色专项贷款' };
  if (bankDebtRatio() > BANK_PARAMS.debtRatioMax) return { ok: false, reason: '公司负债已偏高，各行暂停新增贷款' };
  bankNoteInquiry(bankId, true);
  var days = q.approveDays;
  if (credit.score >= BANK_PARAMS.greenChannelMinScore) days = Math.max(1, days - 1);
  st.seq++;
  var app = {
    id: 'app-' + st.seq, bankId: bankId, kind: 'green', amount: amount, rateType: 'fixed',
    termDays: q.termDays, collateral: null, rate: q.rate,
    spread: Math.round((q.rate - st.lpr.y1) * 10000),
    applyDay: _bankDay(), approveDay: _bankDay() + days, approveDays: days, status: '审批中',
    projectType: projectType, purpose: q.projectName,
  };
  st.applications.push(app);
  _bankLedger(st, '绿色贷款', '向' + q.bankName + '申请绿色专项贷款 ' + _bankMoney(amount) + '（' + q.projectName
    + '，绿色评级 ' + q.grade + ' 级），年利率 ' + _bankPct(q.rate) + '，预计 ' + days + ' 天出结果', amount);
  _bankEmit('applyGreenLoan');
  return { ok: true, application: app, approveDays: days, quote: q };
}
function _bankGreenProjectStart(ln, app) {
  var v = bankV249State();
  var proj = BANK_V249_PARAMS.greenProjects[app.projectType] || { name: app.purpose || '绿色项目', buildDays: 90 };
  var day = _bankDay();
  v.greenProjects.push({
    id: 'green-' + ln.id, loanId: ln.id, bankId: ln.bankId, projectType: app.projectType,
    name: proj.name, amount: ln.principal, startDay: day, doneDay: day + proj.buildDays, status: '建设中',
  });
}

/* ================= 日界推进（集成组挂载：与 bankDailyTick 同日调用） =================
 * 逐日补跑、按天去重：授信调整批复生效与到期失效、保理到期收款/坏账处理、
 * 绿色项目建成投用、绿色评级快照刷新。没开启任何新业务时只刷新已参加的
 * 评级快照，不动一分钱。 */
function bankV249Tick(day) {
  var st = bankStateData();
  var v = bankV249State();
  day = (typeof day === 'number') ? day : _bankDay();
  if (day <= v._lastTickDay) return { ok: true, skipped: true, day: day };
  var from = Math.max(v._lastTickDay, day - 370);
  for (var d = from + 1; d <= day; d++) {
    v.lineApps.slice().forEach(function (app) {
      if (app.status === '审批中' && d >= app.decideDay) _bankLineAppSettle(st, v, app, d);
    });
    Object.keys(v.lines).forEach(function (id) {
      var L = v.lines[id];
      if (L && typeof L.expireDay === 'number' && d > L.expireDay) {
        delete v.lines[id];
        var prof = bankById(id);
        _bankLedger(st, '授信', (prof ? prof.name : '') + '的授信调整到期失效，额度回到平常水平；想续的话再申请一次');
      }
    });
    v.factors.slice().forEach(function (f) {
      if (f.status === '待收' && d >= f.dueDay) _bankFactorSettle(st, v, f, d);
    });
    v.greenProjects.forEach(function (p) {
      if (p.status === '建设中' && d >= p.doneDay) {
        p.status = '已投用';
        _bankLedger(st, '绿色贷款', p.name + '已经建成投用，绿色评级的能耗与配送一项从此有了凭据');
        try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', p.name + '建成投用了，银行绿色评级里能耗与配送这一项会跟着好看，往后借钱能便宜一些。', '经营'); } catch (e) {}
      }
    });
    if (v.esg.enrolled) {
      var rating = bankEsgRating();
      if (rating.score != null) {
        v.esg.score = rating.score; v.esg.grade = rating.grade; v.esg.lastDay = d;
      }
    }
    v._lastTickDay = d;
  }
  _bankEmit('v249Tick');
  return { ok: true, day: day };
}
function bankV249View() {
  var v = bankV249State();
  return {
    portfolio: bankLinePortfolio(),
    factors: v.factors.slice(-20),
    factorable: bankFactorableReceivables(),
    greenProjects: v.greenProjects.slice(),
    esg: bankEsgRating(),
  };
}

/* ================= 界面：授信组合 / 供应链金融 / 绿色评级页签 ================= */
function _bankDateTxt(day) {
  try { if (typeof fmtDate === 'function' && typeof day === 'number') return fmtDate(day); } catch (e) {}
  var dt = _bankDate(Math.floor(day) || 214);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function bankFinanceLinesHtml(r) {
  var pf = bankLinePortfolio();
  var rows = pf.rows.map(function (x) {
    return _bankRow([
      '<b>' + _bankEsc(x.bankName) + '</b>' + (x.isMain ? ' <span class="pill">基本户</span>' : ''),
      _bankMoney(x.line), _bankMoney(x.used),
      Math.round(x.usedRatio * 100) + '%', _bankMoney(x.left),
      x.adjYuan ? ((x.adjYuan > 0 ? '+' : '') + _bankMoney(x.adjYuan) + '<br><small style="color:var(--mut)">到 ' + _bankDateTxt(x.adjExpireDay) + '</small>') : '—',
      _bankMoney(x.dueBuckets.d90) + ' / ' + _bankMoney(x.dueBuckets.d365) + ' / ' + _bankMoney(x.dueBuckets.beyond),
    ]);
  }).join('');
  var bankOpts = BANK_PARAMS.banks.map(function (p) { return '<option value="' + p.id + '"' + (p.id === r.mainBankId ? ' selected' : '') + '>' + _bankEsc(p.name) + '</option>'; }).join('');
  var pending = pf.pendingApps.map(function (a) {
    var prof = bankById(a.bankId);
    return '<div class="kvR"><span>' + _bankEsc(prof ? prof.name : a.bankId) + ' · ' + (a.deltaYuan > 0 ? '申请增额 ' + _bankMoney(a.deltaYuan) : (a.deltaYuan < 0 ? '申请减额 ' + _bankMoney(-a.deltaYuan) : '申请续期限')) + '</span><b>预计 ' + _bankDateTxt(a.decideDay) + ' 出结果</b></div>';
  }).join('');
  return '<h4>授信组合</h4>'
    + '<div class="kvR"><span>各行授信合计</span><b>' + _bankMoney(pf.totals.line) + '</b></div>'
    + '<div class="kvR"><span>已经用掉</span><b>' + _bankMoney(pf.totals.used) + '（' + Math.round(pf.totals.usedRatio * 100) + '%）</b></div>'
    + '<div class="kvR"><span>还能借</span><b>' + _bankMoney(pf.totals.left) + '</b></div>'
    + '<div class="kvR"><span>要还的钱到期分布（90 天内 / 一年内 / 一年以上）</span><b>' + _bankMoney(pf.totals.d90) + ' / ' + _bankMoney(pf.totals.d365) + ' / ' + _bankMoney(pf.totals.beyond) + '</b></div>'
    + _bankTable(['银行', '授信额度', '已占用', '占用率', '还能借', '批复调整', '到期分布（90天/一年/一年以上）'], rows)
    + (pending ? '<h4 style="margin-top:14px">审批中的调整</h4>' + pending : '')
    + '<h4 style="margin-top:14px">申请调整授信</h4>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:8px">'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">银行<br><select id="bkLineBank" style="min-height:36px">' + bankOpts + '</select></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">增减金额（元，减额填负数，0 为只续期限）<br><input id="bkLineDelta" type="number" step="100000" value="1000000" style="min-height:36px;width:170px"></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">期限<br><select id="bkLineTerm" style="min-height:36px"><option value="180">半年</option><option value="365" selected>1 年</option><option value="730">2 年</option><option value="1095">3 年</option></select></label>'
    + '<button class="actBtn" id="bkLineGo">提交申请</button></div>'
    + '<div id="bkLineMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">增额批多少看公司的信用和与这家行的往来，批复生效时收批复金额 0.1% 的安排费；减额不会压到正在用的钱。调整到期后额度回到平常水平，想续再申请。</div>';
}
function bankFinanceSupplyHtml(r) {
  var v = bankV249State();
  var recs = bankFactorableReceivables();
  var bankOpts = BANK_PARAMS.banks.map(function (p) { return '<option value="' + p.id + '"' + (p.id === r.mainBankId ? ' selected' : '') + '>' + _bankEsc(p.name) + '</option>'; }).join('');
  var recRows = recs.map(function (x) {
    return _bankRow([
      _bankEsc(x.payer), _bankMoney(x.face),
      x.dueDay != null ? _bankDateTxt(x.dueDay) : '卖出时与银行约定期限',
      '<button class="actBtn" data-bank-factor="' + _bankEsc(x.ref) + '">卖给银行</button>',
    ]);
  }).join('');
  var factorRows = v.factors.filter(function (f) { return f.status === '待收'; }).map(function (f) {
    var prof = bankById(f.bankId);
    return '<div class="kvR"><span>' + _bankEsc(f.payer) + ' ' + _bankMoney(f.face) + ' · ' + _bankEsc(prof ? prof.name : '') + '（' + (f.recourse ? '有追索' : '无追索') + '）</span><b>银行 ' + _bankDateTxt(f.dueDay) + ' 向付款方收款</b></div>';
  }).join('');
  var payfinRows = (bankStateData().bankLoans || []).filter(function (ln) {
    return ln.kind === 'payfin' && (ln.status === 'active' || ln.status === 'overdue');
  }).map(function (ln) {
    var prof = bankById(ln.bankId);
    return '<div class="kvR"><span>' + _bankEsc(prof ? prof.name : '') + '先付了' + _bankEsc(ln.supplierName || '供应商') + '货款</span><b>还欠银行 ' + _bankMoney(ln.balance) + '，' + _bankDateTxt(ln.dueDay) + ' 到期' + (ln.status === 'overdue' ? '（已逾期）' : '') + '</b></div>';
  }).join('');
  return '<h4>应收账款保理</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:6px 0">把还没到账的应收卖给银行，钱提前到账，折价和手续费当场扣清；到期银行直接向付款方收款。有追索预付多、价低，但付款方没付上时银行会向公司追回；无追索预付少、价高，坏账银行自己担。</div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:8px 0">'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">卖给哪家银行<br><select id="bkFactorBank" style="min-height:36px">' + bankOpts + '</select></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">追索方式<br><select id="bkFactorRecourse" style="min-height:36px"><option value="1">有追索（预付九成）</option><option value="0">无追索（预付八成二，坏账银行担）</option></select></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">加盟欠款收款期限（天）<br><input id="bkFactorTerm" type="number" min="15" max="180" step="15" value="60" style="min-height:36px;width:110px"></label></div>'
    + (recRows ? _bankTable(['应收', '金额', '付款方到期日', ''], recRows)
      : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:8px 0">账上现在没有可卖的应收。外卖平台待结的钱、加盟店欠的钱出现在这里时，就能卖给银行提前回款。</div>')
    + (factorRows ? '<h4 style="margin-top:14px">已卖出、等银行收款的应收</h4>' + factorRows : '')
    + '<h4 style="margin-top:16px">供应商付款融资</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:6px 0">银行先把货款付给供应商，公司延期到期连本带息还银行，利息按天算。适合货款到期、账上现金想多留一阵的时候。</div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:8px 0">'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">银行<br><select id="bkPayfinBank" style="min-height:36px">' + bankOpts + '</select></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">供应商<br><input id="bkPayfinSupplier" type="text" placeholder="供应商名字" style="min-height:36px;width:150px"></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">货款金额（元）<br><input id="bkPayfinAmt" type="number" min="0" step="10000" value="200000" style="min-height:36px;width:140px"></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">延期<br><select id="bkPayfinDays" style="min-height:36px"><option value="30">30 天</option><option value="60">60 天</option><option value="90" selected>90 天</option><option value="180">180 天</option></select></label>'
    + '<button class="actBtn" id="bkPayfinGo">请银行先付</button></div>'
    + (payfinRows ? payfinRows : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:8px 0">目前没有请银行代付的货款。</div>')
    + '<h4 style="margin-top:16px">提前付供应商货款</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:6px 0">账上现金宽裕时，经银行把还没到期的货款提前付清，用的是公司自己的钱，不欠银行。跟供应商谈下早付折扣的，下单起 10 天内付清还能便宜一截，省下的直接少付。</div>'
    + (function () {
        var list = [];
        try { if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.kitchenPayables === 'function') list = GAME.sel.kitchenPayables() || []; } catch (e) {}
        var rows = list.filter(function (q) { return q && q.canPay; }).map(function (q) {
          return '<div class="kvR"><span>' + _bankEsc(q.supName) + ' · ' + _bankEsc(q.note) +
            '<br><small style="color:var(--mut)">' + _bankDateTxt(q.dueDay) + '到期' +
            (q.discount ? '，现在付赶得上早付折扣省 ' + _bankMoney(q.discount)
              : q.hasTerms ? '，早付折扣的窗口过了，现在付是全额' : '，还没跟这家谈早付折扣') + '</small></span>' +
            '<b>' + _bankMoney(q.amount) + '</b>' +
            '<button class="actBtn" data-bank-earlypay="' + _bankEsc(q.payableId) + '">经银行提前付（' + _bankMoney(q.payAmount) + '）</button></div>';
        }).join('');
        return '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:8px 0">'
          + '<label style="font-size:12px;color:var(--mut);font-weight:700">经哪家银行付<br><select id="bkEarlyBank" style="min-height:36px">' + bankOpts + '</select></label></div>'
          + (rows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:8px 0">眼下没有还没到期的供应商货款。到供应链中心下单订货、挂了账期，这里就能提前付。</div>');
      })()
    + '<div id="bkSupplyMsg" style="font-size:12.5px;font-weight:800;margin-top:10px"></div>';
}
function bankFinanceEsgHtml(r) {
  var rating = bankEsgRating();
  var v = bankV249State();
  var bankOpts = BANK_V249_PARAMS.esgBanks.map(function (id) {
    var p = bankById(id);
    return '<option value="' + id + '"' + (id === r.mainBankId ? ' selected' : '') + '>' + _bankEsc(p ? p.name : id) + '</option>';
  }).join('');
  var partRows = rating.parts.map(function (p) {
    return '<div class="kvR"><span>' + _bankEsc(p.name) + '<br><small style="color:var(--mut)">' + _bankEsc(p.note) + '</small></span><b>'
      + (typeof p.score === 'number' ? p.score + ' 分' : '暂无') + '</b></div>';
  }).join('');
  var projRows = v.greenProjects.map(function (p) {
    return '<div class="kvR"><span>' + _bankEsc(p.name) + ' · ' + _bankMoney(p.amount) + '</span><b>'
      + (p.status === '已投用' ? '已投用' : '建设中，预计 ' + _bankDateTxt(p.doneDay) + ' 投用') + '</b></div>';
  }).join('');
  var quoteHtml = '';
  if (rating.enrolled && rating.grade) {
    var q = bankGreenQuote(BANK_V249_PARAMS.esgBanks.indexOf(r.mainBankId) >= 0 ? r.mainBankId : BANK_V249_PARAMS.esgBanks[0], 'retrofit', 500000, 730);
    if (q.ok) {
      quoteHtml = '<div class="kvR"><span>以现在评级借绿色专项贷款（' + _bankEsc(q.bankName) + '）</span><b>年利率 ' + _bankPct(q.rate)
        + '，比平常经营贷款便宜约 ' + (q.discountBp / 100) + ' 个百分点，可批额度约 ' + _bankMoney(q.cap) + '</b></div>';
    } else {
      quoteHtml = '<div style="font-size:12px;color:#FF9D9D;font-weight:700;margin:8px 0">' + _bankEsc(q.reason) + '</div>';
    }
  }
  return '<h4>绿色评级（ESG）</h4>'
    + (rating.enrolled
      ? '<div class="kvR"><span>公司现在的绿色评级</span><b style="font-size:16px">' + rating.score + ' 分 · ' + _bankEsc(rating.grade) + ' 级</b></div>'
        + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:6px 0">参加评级的银行按这个等级给新贷款报价：评级越好借钱越便宜、额度越宽松；已经签下的贷款利率不变。评级随门店、员工和项目的真实情况更新。</div>'
      : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:6px 0">银行按公司的食安、员工、能耗、公益和纳税情况评一个绿色等级。参加之后，评级好的公司向参加评级的银行借钱更便宜、额度更宽松，还能申请节能改造和新能源配送的专项贷款。不参加的话，一切照旧。</div>'
        + '<button class="actBtn" id="bkEsgEnroll">参加绿色评级</button>')
    + partRows
    + quoteHtml
    + '<h4 style="margin-top:16px">绿色专项贷款</h4>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:8px 0">'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">银行<br><select id="bkGreenBank" style="min-height:36px">' + bankOpts + '</select></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">用在<br><select id="bkGreenProj" style="min-height:36px"><option value="retrofit">门店节能改造</option><option value="evfleet">新能源配送车队</option></select></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">金额（元）<br><input id="bkGreenAmt" type="number" min="0" step="50000" value="500000" style="min-height:36px;width:140px"></label>'
    + '<label style="font-size:12px;color:var(--mut);font-weight:700">期限<br><select id="bkGreenTerm" style="min-height:36px"><option value="365">1 年</option><option value="730" selected>2 年</option><option value="1095">3 年</option></select></label>'
    + '<button class="actBtn" id="bkGreenGo">申请绿色专项贷款</button></div>'
    + (projRows ? '<h4 style="margin-top:14px">绿色项目</h4>' + projRows
      : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin:8px 0">还没有绿色项目。节能改造和新能源配送建成投用后，评级里能耗与配送这一项就有了凭据。</div>')
    + '<div id="bkEsgMsg" style="font-size:12.5px;font-weight:800;margin-top:10px"></div>';
}
function _bankV249Bind(el, B, dept) {
  var val = function (id) { var n = el.querySelector(id); return n ? n.value : null; };
  var msg = function (id, text, ok) {
    var n = el.querySelector(id);
    if (n) { n.textContent = text; n.style.color = ok ? '#7BC98F' : '#FF9D9D'; }
  };
  var lineGo = el.querySelector('#bkLineGo');
  if (lineGo) lineGo.addEventListener('click', function () {
    var res = bankLineAdjustApply(val('#bkLineBank'), +val('#bkLineDelta') || 0, +val('#bkLineTerm') || 365);
    if (res.ok) bankFinanceHome(el, B, dept);
    msg('#bkLineMsg', res.ok ? '✔ 已提交，银行约 ' + res.approveDays + ' 天出结果。' : res.reason, res.ok);
  });
  el.querySelectorAll('[data-bank-factor]').forEach(function (b) {
    b.addEventListener('click', function () {
      var res = bankFactorSell(b.dataset.bankFactor, val('#bkFactorBank'), val('#bkFactorRecourse') !== '0', +val('#bkFactorTerm') || 60);
      if (res.ok) bankFinanceHome(el, B, dept);
      msg('#bkSupplyMsg', res.ok ? '✔ 已卖出，预付到账 ' + _bankMoney(res.factor.payout) + '，到期银行直接向付款方收款。' : res.reason, res.ok);
    });
  });
  var payfinGo = el.querySelector('#bkPayfinGo');
  if (payfinGo) payfinGo.addEventListener('click', function () {
    var res = bankSupplierPayFinance({
      bankId: val('#bkPayfinBank'), supplierName: val('#bkPayfinSupplier'),
      amount: +val('#bkPayfinAmt') || 0, deferDays: +val('#bkPayfinDays') || 90,
    });
    if (res.ok) bankFinanceHome(el, B, dept);
    msg('#bkSupplyMsg', res.ok ? '✔ 银行已先付货款，公司 ' + _bankDateTxt(res.dueDay) + ' 连本带息还银行。' : res.reason, res.ok);
  });
  el.querySelectorAll('[data-bank-earlypay]').forEach(function (b) {
    b.addEventListener('click', function () {
      var res = bankPaySupplierEarly({ payableId: b.dataset.bankEarlypay, bankId: val('#bkEarlyBank') });
      if (res.ok) bankFinanceHome(el, B, dept);
      msg('#bkSupplyMsg', res.ok ? '✔ 已提前付清' + res.supName + '货款 ' + _bankMoney(res.paid) +
        (res.discount ? '，早付折扣省了 ' + _bankMoney(res.discount) : '') + '。' : res.reason, res.ok);
    });
  });
  var enroll = el.querySelector('#bkEsgEnroll');
  if (enroll) enroll.addEventListener('click', function () {
    var res = bankEsgEnroll();
    if (res.ok) bankFinanceHome(el, B, dept);
    msg('#bkEsgMsg', res.ok ? '✔ 已参加绿色评级，首评 ' + res.rating.score + ' 分 · ' + res.rating.grade + ' 级。' : res.reason, res.ok);
  });
  var greenGo = el.querySelector('#bkGreenGo');
  if (greenGo) greenGo.addEventListener('click', function () {
    var res = bankApplyGreenLoan(val('#bkGreenBank'), val('#bkGreenProj'), +val('#bkGreenAmt') || 0, +val('#bkGreenTerm') || 730);
    if (res.ok) bankFinanceHome(el, B, dept);
    msg('#bkEsgMsg', res.ok ? '✔ 已提交，年利率 ' + _bankPct(res.quote.rate) + '，银行约 ' + res.approveDays + ' 天出结果。' : res.reason, res.ok);
  });
}
