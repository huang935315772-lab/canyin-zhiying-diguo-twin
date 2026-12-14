/* ================= 收购并购 · acquire.js（v1.5 一期框架） =================
 * 依据 ACQUIRE-DESIGN.md §16 一期范围实现：
 *   · acquire 域懒种子（GAME.state.acquire，模式同 delivery/credit）；
 *   · 独立转让市场：标的按种子确定性生成（成因三类：房租到期涨租 / 老板
 *     转行退休 / 持续亏损出清；规模 1–6 店；公开信息只给粗层——营收/利润
 *     只给 ±30% 宽区间并标「转让方自报」）；14 天刷新一批、在架 4–7 条、
 *     在架期 30–45 天、watch 关注标的过期只顺延；
 *   · 参考估值区间 GAME.sel.acqRefRange：EV/EBITDA 4–8 倍与年租金
 *     2.5–4 倍交叉校验出区间，置信等级强制标注（无尽调=低、基础尽调=中、
 *     永不到高），界面数字同屏带「基于公开信息估算」；
 *   · 基础版尽调：走 proj.js 项目系统立项（类型「尽职调查」，补丁规格见
 *     ACQUIRE-SPLICE.md）；费用/周期照 §5 基础档；隐藏问题池按成因加权
 *     种子埋 0–3 项，基础档查出率：表面问题必查、深层约三成；查出的必是
 *     真埋的（无假阳性）；
 *   · 多轮还价（v2.25）：mut.makeOffer/counterOffer 最多 5 轮，卖方
 *     底线与让步节奏按成因定（参数区），第 3 轮起对手可能竞价截胡；
 *     谈崩冷处理 20 天、谈崩两次下架、还价 3 天不答复超时谈崩；
 *   · 签约条款（v2.25）：定金 5%–10%（罚则照 §6.3）+ 一次付清或
 *     首付 40%–70% 分期（2–4 期/90 天一期、到期自动扣款、逾期罚息
 *     与信用记录）+ 对赌（留尾款、观察期真实营收结算、未达标扣尾款、
 *     超额奖励封顶）；
 *   · 付款只走公司账户通道（见 acqCompanyPayC 说明），钱不够 mut 层拒绝
 *     并给世界内原因；创始人个人账户在本模块没有任何入口；
 *   · 交割并店三选：换牌（rep 初值 ×0.82 按客层亲和钳制 0.70–0.92、mix
 *     向我方同商圈靠拢 50%，只走初值映射与 addImpulse，不直改后续口碑）/
 *     关店（设备回收 0.3–0.5、遣散 N/N+1、租约违约金，逐项走 money 总账）/
 *     留牌（v2.24 接通：原招牌与口碑零迁移损耗、整合期 90 天，交接对象
 *     调 GAME.mut.brands.acceptHandover 进多品牌矩阵，之后复制开店与
 *     关差店回炉走 brands 同一条链路）；
 *   · 成交回写 GAME.state.valuation.compTx（只追加，字段照 §9）；
 *   · §11 对账口 acqReconcile：定金+交割款+尾款+对赌扣减−退款 = 对价，
 *     逐分成立且尾款付清才 ok（奖励/罚息另计）；
 *   · acqDayTick 订阅 GAME 'time' 按 _day 幂等（市场刷新/在架过期/
 *     尽调到期/还价超时/尾款到期扣款/对赌到期结算）；
 *   · 开局 30 天保护：一期市场只挂独立池标的（对手接洽与反收购在三期），
 *     保护期口径记在 state.openDay / protectUntil 上，二三期沿用。
 *   · 对手上门收购我方门店（v2.26，§10）：困境/低谷闸门 + 90 天间隔 +
 *     360 天至多 2 次 + 开局 30 天保护，30 天过期作废，永不强制成交；
 *     接受则门店真实退出、员工部分转同品牌其他店其余协商解除付安置费、
 *     对价真入公司账户、对手在该商圈落点；还价至多 3 轮；拒绝后对方
 *     180 天不再来，并可能贴身开店或挖角（走 rivals 既有动作）；
 *   · 并购贷入口（v2.26，§7）：签约/交割时对着交易申请，额度与报价
 *     读 bank 域（≤对价 50%、3–5 年、签约锁定），放款与按季还款进
 *     bank 贷款台账，本模块只编排不落第二本账。
 *   · 完整版尽调（v2.27，§5）：财务/法务/运营三线核查、报告分级、
 *     置信可达「高」；下单先经法务合规中心审批、报告回来法务复核才
 *     生效（复用 appr「合同审批」链，同 v2.25 加盟细查口径）；查实
 *     问题修复成本压卖方底价，重大风险另留风险预留、对赌加码并下调
 *     出价上限，玩家可要求卖方整改或降价（卖方反应进还价）；
 *   · 对手品牌整体收购（v2.27，§3.2）：对对手品牌全部门店+牌子发起
 *     收购，与单店共用账本/分期/对赌/并购贷，还价至多 3 轮，竞价
 *     截胡可发生；交割后门店批量并入（留牌/换牌/关店），对手品牌
 *     退出竞争、竞争压力重算；30–60 天整合期真扣整合成本、营收爬坡、
 *     员工流失，期满出整合报告。同时只挂一笔整体收购，估值远超承受
 *     直接拒绝，现金与并购贷覆盖不足不能签约。
 * 对手抢我方在谈标的已由竞价截胡做实。
 * 金额一律整数分（字段带 C）；凡经公司账户进出的款项按整元划转（要价、
 *   定金、费用、补偿在生成/签约时即取整到元），分位只出现在估值与台账字段。
 * 就绪旗 ACQUIRE_READY：函数声明会提升、var 初始化不会，守卫只认它。
 */
var ACQUIRE_READY = false;

/* ================= 参数区（可调数值集中于此，函数内不散写） ================= */
var ACQ_PARAMS = {
  openDay: 214,               // 开局锚定日（store.js 日历锚点同日）
  protectDays: 30,            // 开局保护期（§14）：期内只挂独立池
  refreshDays: 14,            // 市场刷新间隔（§13）
  listMin: 4, listMax: 7,     // 每批在架条数（§13）
  shelfMin: 30, shelfMax: 45, // 单条在架期（§13）
  reportBand: 0.30,           // 自报营收/利润公开区间 ±30%（§3.3）
  evEbitdaLo: 4, evEbitdaHi: 8,   // EV/EBITDA 带（§13）
  rentMultLo: 2.5, rentMultHi: 4, // 年租金交叉校验带（§13）
  lossRentLo: 0.5, lossRentHi: 1.5, // 亏损标的按转让费/年租金口径
  ddFeeSingleYuan: [30000, 50000],  // 基础尽调费：单店 ¥3–5 万（§5）
  ddFeeChainYuan: [80000, 120000],  // 基础尽调费：小连锁 ¥8–12 万（§5）
  ddDays: [5, 7],             // 基础尽调周期（§5）
  ddDeepFindRate: 0.3,        // 基础档深层问题查出率约三成（§5）
  ddRepeatFeeRate: 0.3,       // 同标的二次尽调只收三成费用（§5）
  ddRepeatDaysRate: 0.5,      // 二次尽调周期减半（§5）
  /* 完整版尽调（v2.27，§5）：单店 ¥8–15 万 / 小连锁 ¥20–35 万 /
   * 品牌整体 ¥40–60 万，周期 10–14 天；深层问题查出率约八成，仍留
   * 两成盲区。基础版查过再升级完整版，表面项已核、费用按七折、
   * 周期按八折（不低于 10 天）。下单与报告复核各经法务核 1 天
   * （同 v2.25 加盟细查），批下来才扣费下单，复核过结论才生效。 */
  ddFullFeeSingleYuan: [80000, 150000],
  ddFullFeeChainYuan: [200000, 350000],
  ddFullFeeBrandYuan: [400000, 600000],
  ddFullDays: [10, 14],
  ddFullDeepFindRate: 0.8,
  ddUpgradeFeeRate: 0.7, ddUpgradeDaysRate: 0.8,
  ddLegalDays: 1,             // 法务核材料 / 复核报告各 1 天
  /* 重大风险处置（v2.27）：每个重大问题在修复成本之外再压一截
   * 风险预留（要价 4%/项、封顶要价 12%），卖方底价与我方出价
   * 上限一并下调；对赌承诺比例 90%→95%、观察期拉长（留牌
   * 360→450 天、换牌 60→90 天）。要求整改时卖方按成因决定接不接
   * （亏损出清手头紧多半接不了），整改期 7–14 天、期间不能签约；
   * 要求降价时卖方按成因让出修复成本的四至八成并计一轮还价。 */
  ddMajorReserveRate: 0.04, ddMajorReserveCapRate: 0.12,
  ddMajorEarnoutPromiseRate: 0.95, ddMajorEarnoutDaysKeep: 450, ddMajorEarnoutDaysRebrand: 90,
  ddRemediateAcceptRate: { 'loss-exit': 0.3, 'lease-expiry': 0.5, 'owner-exit': 0.7 },
  ddRemediateDays: [7, 14],
  ddDiscountShareRate: { 'loss-exit': 0.8, 'lease-expiry': 0.6, 'owner-exit': 0.4 },
  /* 对手品牌整体收购（v2.27，§3.2/§6/§8.4）：估值按品牌全部门店
   * 年营收/利润汇总（单店营收照对手日结口径：座位×翻台×价格指数
   * ×品质×客单价年化），要价在利润 5.5–7 倍带内按品质定，另含
   * 牌子溢价一成。还价至多 3 轮、让步比独立标的慢两成（股东
   * 阻力）。同时只挂一笔；要价超过「现金×2（并购贷最多贷一半）」
   * 的 1.5 倍视为远超承受、直接拒绝。整合期 30–60 天（留牌按
   * 店数 30+2/店封顶 60，换牌 30+1/店封顶 45），整合成本
   * ¥18,000/店真扣，营收从七成爬回全额，员工流失留牌约 5%、
   * 换牌约 12%（店长是亲属等查实问题再加）。 */
  brandMaxRounds: 3, brandConcedeRate: 0.8,
  brandEvMult: [5.5, 7], brandNamePremiumRate: 0.10,
  brandTooStrongMult: 1.5, brandCoolDays: 30,
  brandIntegCostPerStoreYuan: 18000,
  brandIntegRampStart: 0.7,
  brandChurnRateKeep: 0.05, brandChurnRateRebrand: 0.12,
  /* 被收购品牌员工逐人进花名册（v2.28）：岗位配比与门店在岗个体
   * 同口径（店长 1、厨师约三成、收银约一成半、其余服务员）；
   * 月薪带以遣散月工资基数 severWageYuan（门店员工月均）为锚，
   * 按岗位拉开，全店均值落在基数附近，不另编一套工资数。 */
  staffSalaryYuan: { manager: [8000, 10000], chef: [5000, 6500], cashier: [4000, 4700], server: [3800, 4500] },
  depositPctMin: 5, depositPctMax: 10, depositPctDefault: 8, // 定金比例（§6.3/§13）
  exclusiveDays: 20,          // 排他期（§6.3 取 15–30 天中值）
  closeDueDays: 3,            // 签约后交割准备天数（证照过户任务）
  acceptBand: 0.90,           // 报价 ≥ 卖方底价（要价−已查实问题修复成本）×0.90 直接接受
  rejectBand: 0.75,           // 报价 < 底价 ×0.75 直接回绝；中间带卖方还价到底价
  rebrandBase: 0.82,          // 换牌口碑保留系数（§8.2/§13）
  rebrandClampLo: 0.70, rebrandClampHi: 0.92, // 客层钳制带（§8.2）
  rebrandMixPull: 0.5,        // mix 向我方同商圈靠拢 50%（§8.2）
  rebrandCostRate: 0.7,       // 翻牌装修 = PER_STORE 装修部分 ×0.7（§8.2）
  renovYuanPerStore: 86000,   // PER_STORE 中装修部分（expand.js：¥116,000 = 装修 86,000 + 设备 30,000）
  equipBookYuanPerStore: 116000, // 关店设备/装修折旧净值锚 = PER_STORE（§3.1/§8.3）
  equipBookYearDep: 0.10, equipBookFloor: 0.3, // 净值按店龄年折 10%、下限三成
  recoveryLo: 0.3, recoveryHi: 0.5,  // 设备回收率带（§8.3/§13）
  severWageYuan: 4800,        // 遣散月工资基数（门店员工月均，暂定随人才口径）
  leasePenaltyMonths: [2, 3], // 租约违约金 = 月租 × 2–3 个月（§8.3/§13）
  maxOpenDeals: 3,            // 同时进行中谈判上限（§14）
  taxReserveRate: 0.01,       // 交易税费一揽子预留 1%（§18，一期只记字段不单列）
  /* 多轮还价（v2.25，§6.1/§6.2）：卖方底线 = 底价（要价−已查实问题
   * 修复成本）× 成因系数——亏损出清急着脱手底线最低，老板转行不缺钱
   * 底线最高；每轮让步 = 与我方报价差距 × 成因让步率，越谈越 firm
   * （每多一轮让步率打九二折）；尽调查实问题在手时让步率再加 0.05。
   * 最多 5 轮、每轮对方还价 3 天内要答复，超时或报价太低谈崩：
   * 标的冷处理 20 天，同一标的谈崩两次老板直接不卖了下架。 */
  negoMaxRounds: 5, negoReplyDays: 3, negoCoolDays: 20,
  negoBottomRate: { 'loss-exit': 0.80, 'lease-expiry': 0.85, 'owner-exit': 0.88 },
  negoConcedeRate: { 'loss-exit': 0.50, 'lease-expiry': 0.40, 'owner-exit': 0.30 },
  negoConcedeDecay: 0.92, negoDdConcedeBonus: 0.05,
  /* 竞价截胡（v2.25，§6.2）：谈到第 3 轮起，现金最宽裕的对手可能
   * 入场出价（种子确定性判定），卖方还价不会低于对手出价；我方放弃
   * 或超时，对手就把标的买走下架。 */
  rivalBidFromRound: 3, rivalBidChance: 0.45, rivalBidPremium: [1.03, 1.08],
  /* 分期付款（v2.25，§6.3/§13）：首付占对价 40%–70%（定金计入首付，
   * 交割时补足），余款 2–4 期、每 90 天一期自动扣款（最长 12 个月）。
   * 逾期罚息 = 对价 × 万分之五/日，逾期超 60 天卖方起诉、超期部分
   * 罚息翻倍，单期罚息封顶该期金额两成；逾期同时落一笔合同履约
   * 信用记录（起诉再落一笔更重的）。证照已过户，卖方不自力收回
   * 门店，走罚息 + 信用 + 起诉这条现实路径。 */
  downPctMin: 40, downPctMax: 70, downPctDefault: 50,
  instPeriodsMin: 2, instPeriodsMax: 4, instPeriodsDefault: 3, instIntervalDays: 90,
  overduePenaltyRate: 0.0005, overduePenaltyCapRate: 0.20, overdueSueDays: 60,
  /* 对赌（v2.25，§6.3/§17 定案）：只保尾款、必须留分期尾款才成立。
   * 留牌观察 360 天（12 个月）、换牌只保第一个整合期 60 天、关店
   * 作废（关不关是买方的事，卖方不背锅）。承诺营收 = 转让方自报
   * 年营收 × 观察天数/365 × 九成；实际营收读被收购店真实累计营收
   * （revTotal 交割时快照、结算时取差）。未达标按差额比例扣尾款
   * （扣减 = 尾款总额 ×（1−达成率），从最后一期往前扣，上限未付
   * 尾款，不倒追已付）；达成率 ≥110% 给超额奖励 = 超出承诺部分
   * 的一成，封顶对价 5%。 */
  earnoutDaysKeep: 360, earnoutDaysRebrand: 60, earnoutPromiseRate: 0.90,
  earnoutBonusTrigger: 1.10, earnoutBonusRate: 0.10, earnoutBonusCapRate: 0.05,
  /* 对手上门收购我方门店（v2.26，§10 反收购闸门）：开局保护期不触发；
   * 困境 = 现金低于 30 天经营支出或贷款/尾款逾期在案；低谷 = 最新估值
   * 中枢较历史峰值跌逾 35%（读不到估值报告则只用现金/逾期口径）；
   * 次要触发 = 现金低于 60 天支出且有对手正在扩张筹备新店。频率硬闸：
   * 距上次试探 ≥90 天、任意 360 天至多 2 次、同时只挂一条待回应；
   * 30 天不理自动作废；拒绝后 180 天不再来；还价谈崩冷却 90 天。
   * 报价：按门店日营收/日利润年化估参考价（盈利店利润×5 年并钳在
   * 年营收 35%–90%，亏损店按年营收三成计点位价值，再按健康修正），
   * 对手首报压到参考价六成上下（越困境压得越狠），其出价上限为
   * 参考价 1.05 倍（底线藏在谈判里，界面不展示）；还价让步率逐轮
   * 0.45/0.35/0.25 按对手性格微调，至多 3 轮，要价超上限 1.5 倍
   * 对方直接退场。接受后员工一半转同品牌其他店（向上取整），其余
   * 协商解除，安置费 = 解除人数 × 月工资基数 × 2 个月。 */
  inboundGapDays: 90, inboundWindowDays: 360, inboundMaxPerWindow: 2,
  inboundExpireDays: 30, inboundMaxRounds: 3,
  inboundRejectCoolDays: 180, inboundBreakCoolDays: 90,
  inboundDistressCashDays: 30, inboundTightCashDays: 60, inboundValDropRate: 0.35,
  inboundOfferRateDistress: 0.60, inboundOfferRateTight: 0.68, inboundCeilingRate: 1.05,
  inboundWalkAwayMult: 1.5, inboundConcedeRates: [0.45, 0.35, 0.25],
  inboundSeverMonths: 2, inboundOfferFloorYuan: 150000,
  /* 并购贷（v2.26，§7）：额度/期限/利率口径在 bank 域定死，本处只记
   * 申请窗口——成交价定下后（已接受/已签约/待并店/已交割）可申请，
   * 一笔交易只批一笔。 */
  acqLoanStages: ['已接受', '已签约', '待并店', '已交割'],
};
/* 成因（§3.3，只写现实三类） */
var ACQ_REASONS = {
  'lease-expiry': { label: '房租到期，房东要涨租', blurb: '店本身经营不差，卡在续租条件上' },
  'owner-exit':   { label: '老板转行，安心退出', blurb: '老板另有打算，想把店交给能继续做的人' },
  'loss-exit':    { label: '持续亏损，止损出清', blurb: '已经连亏几个月，老板不想再撑' },
};
/* 隐藏问题池（§5）：surface=表面问题（租约/证照，基础档必查）；deep=深层（基础档约三成）。
 * w=按成因的埋点权重（lease/owner/loss 三列）。fixBaseYuan=单店修复/结清成本量级（暂定）。 */
var ACQ_ISSUE_POOL = [
  { key: 'lease-short',   label: '租约只剩不到一年，房东已口头要涨租三成', surface: true,  w: { 'lease-expiry': 10, 'owner-exit': 2, 'loss-exit': 3 }, fixBaseYuan: 0 },
  { key: 'cert-expired',  label: '食品经营许可证临期，主体与现经营者不一致', surface: true, w: { 'lease-expiry': 2, 'owner-exit': 3, 'loss-exit': 4 }, fixBaseYuan: 6000 },
  { key: 'wage-arrears',  label: '欠薪 1–3 个月，员工私下在找下家', surface: false, w: { 'lease-expiry': 1, 'owner-exit': 2, 'loss-exit': 9 }, fixBaseYuan: 45000 },
  { key: 'social-arrears', label: '社保长期欠缴，金额不小', surface: false, w: { 'lease-expiry': 1, 'owner-exit': 3, 'loss-exit': 8 }, fixBaseYuan: 60000 },
  { key: 'supplier-debt', label: '拖欠供应商货款，对方已停供一次', surface: false, w: { 'lease-expiry': 1, 'owner-exit': 2, 'loss-exit': 9 }, fixBaseYuan: 38000 },
  { key: 'food-penalty',  label: '去年有一次食安处罚，没有对外公示', surface: false, w: { 'lease-expiry': 1, 'owner-exit': 2, 'loss-exit': 6 }, fixBaseYuan: 20000 },
  { key: 'equip-old',     label: '后厨设备老化，冷柜和灶台都要大修', surface: false, w: { 'lease-expiry': 3, 'owner-exit': 6, 'loss-exit': 5 }, fixBaseYuan: 52000 },
  { key: 'mgr-relative',  label: '现任店长是转让方的亲属，留任意愿不明', surface: false, w: { 'lease-expiry': 2, 'owner-exit': 7, 'loss-exit': 2 }, fixBaseYuan: 0 },
];
/* 完整版尽调三线归属与重大判定（v2.27）：财务线看账面与真实流水、
 * 隐性负债与应收应付；法务线看证照、租约、劳动与食安处罚；运营线
 * 看客流复购、员工留存、设备与商圈。重大 = 修复成本 ≥¥8 万，或
 * 租约/欠薪/社保/供应商欠款这类交割后立刻要掏钱的项。 */
var ACQ_DD_LINES = [
  { key: 'finance', label: '财务线' },
  { key: 'legal', label: '法务线' },
  { key: 'ops', label: '运营线' },
];
var ACQ_ISSUE_LINE = {
  'lease-short': 'legal', 'cert-expired': 'legal', 'wage-arrears': 'legal',
  'social-arrears': 'legal', 'supplier-debt': 'finance', 'food-penalty': 'legal',
  'equip-old': 'ops', 'mgr-relative': 'ops',
  'rev-overstated': 'finance', 'hidden-debt': 'finance', 'prepaid-liability': 'finance',
  'lease-penalty-clause': 'legal', 'labor-dispute': 'legal',
  'traffic-weak': 'ops', 'staff-turnover': 'ops', 'zone-decline': 'ops',
};
var ACQ_ISSUE_MAJOR_KEYS = { 'lease-short': 1, 'wage-arrears': 1, 'social-arrears': 1, 'supplier-debt': 1, 'hidden-debt': 1 };
function acqIssueLine(key) { return ACQ_ISSUE_LINE[key] || 'ops'; }
function acqIssueSeverity(f, storeCount) {
  if (!f) return '一般';
  if (f.severity) return f.severity;
  /* 重大门槛随规模放大：单店修复 ≥¥8 万算重大，多店按店数折算 */
  return (ACQ_ISSUE_MAJOR_KEYS[f.key] || (f.fixCostC || 0) >= 8000000 * Math.max(1, storeCount || 1)) ? '重大' : '一般';
}
function acqFindingOf(iss, storeCount) {
  var f = { key: iss.key, label: iss.label, surface: !!iss.surface, fixCostC: iss.fixCostC || 0, line: acqIssueLine(iss.key) };
  f.severity = acqIssueSeverity(f, storeCount);
  return f;
}
var ACQ_NAME_A = ['阿婆', '老街', '巷子口', '南风', '青禾', '半岛', '邻里', '初见', '山外', '拾味', '晚归', '小满'];
var ACQ_NAME_B = ['食铺', '饭堂', '小馆', '面档', '茶档', '食坊', '厨房', '饭馆'];
var ACQ_ZONES = [
  { city: '广州', zone: '客村' }, { city: '广州', zone: '江南西' }, { city: '广州', zone: '北京路' },
  { city: '广州', zone: '上下九' }, { city: '广州', zone: '员村' }, { city: '广州', zone: '赤岗' },
  { city: '广州', zone: '大学城' }, { city: '广州', zone: '西关' }, { city: '深圳', zone: '海岸城' },
  { city: '佛山', zone: '祖庙' },
];
var ACQ_KIND_FALLBACK = ['粉面', '快餐', '米线', '茶饮', '烧烤', '面馆', '烘焙', '酒馆'];
/* 客层亲和推导用的商圈构成基准（与 customers 的 CUST_ZONE_MIX 同数；customers
 * 在场时优先读它的 segMix，本表只作缺席兜底与标的侧推估）。 */
var ACQ_ZONE_MIX = {
  '写字楼区域': { office: 0.55, student: 0.10, family: 0.20, tourist: 0.15 },
  '大学城': { office: 0.10, student: 0.60, family: 0.15, tourist: 0.15 },
  '居民区': { office: 0.30, student: 0.10, family: 0.45, tourist: 0.15 },
  '交通枢纽': { office: 0.35, student: 0.10, family: 0.20, tourist: 0.35 },
  '老城商圈': { office: 0.20, student: 0.10, family: 0.35, tourist: 0.35 },
  '商业综合体': { office: 0.30, student: 0.20, family: 0.30, tourist: 0.20 },
};
var ACQ_SEGS = ['office', 'student', 'family', 'tourist'];
var ACQ_SEG_LABEL = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' };

/* ================= 交接字段规范（组长定案①，BRANDS 接纳侧对齐） =================
 * 规范交接对象 = 设计稿 §8.1 字段 + kind（原业态）+ storeCount + recentPL。
 * chooseIntegMode('keep') 按此形状生成交接对象调 brands.acceptHandover；
 * 换牌/关店交割时也会按此形状生成 brandHandover 存进 holding，供核对。 */
var ACQ_HANDOVER_FIELDS = [
  'brandId',     // 品牌 id（独立标的为其 market id；对手品牌为 rivals 品牌 id）
  'name',        // 品牌/标的名称
  'kind',        // 原业态（BRANDS §10.1 必需，收购稿漏列，以接纳侧为准补入）
  'positioning', // 原定位一句话
  'priceIdx',    // 价格指数（对手口径；独立标的按要价与客单推估）
  'quality',     // 出品质量分（推估）
  'segAffinity', // 四客层亲和向量 {office,student,family,tourist}，合计 1
  'storeIds',    // 交割门店 id 清单
  'storeCount',  // 门店数（定级用，BRANDS §10.1）
  'recentPL',    // 近 3 月盈亏符号：1 盈利 / 0 持平 / -1 亏损（定级用）
  'keyPeople',   // [原店长/主厨 empId 或姓名]，约定首位为品牌负责人
  'menuKeep',    // 保留菜品 id 清单
  'reviewNote',  // 尽调与对赌摘要（世界内文字）
  'earnoutRef',  // 对赌条款引用（二期，一期为 null）
];

/* ================= 工具：时间 / 种子随机 / 金额 ================= */
function acqDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return ACQ_PARAMS.openDay;
}
function acqHash(s) { s = String(s == null ? '' : s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function acqRng(seed) { var a = (seed >>> 0) || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function acqClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function acqRoundYuanC(c) { return Math.round((+c || 0) / 100) * 100; }        // 取整到元（仍以分计）
function acqRoundThousandYuanC(c) { return Math.round((+c || 0) / 100000) * 100000; } // 取整到千元
function acqMoneyC(c) { return '¥' + (((+c || 0) / 100)).toLocaleString('zh-CN', { maximumFractionDigits: 0 }); }
function acqMoneyWanC(c) { var w = (+c || 0) / 1000000; return '¥' + (Math.round(w * 10) / 10) + ' 万'; }
function acqFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function acqEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function acqKinds() { try { if (typeof STORE_KINDS !== 'undefined' && Array.isArray(STORE_KINDS) && STORE_KINDS.length) return STORE_KINDS; } catch (e) {} return ACQ_KIND_FALLBACK; }
function acqZoneCat(zone) {
  var z = String(zone || '');
  if (/大学|高校/.test(z)) return '大学城';
  if (/枢纽|火车站|高铁|机场|客运站/.test(z)) return '交通枢纽';
  if (/珠江新城|写字楼|CBD|金融城|天河城/.test(z)) return '写字楼区域';
  if (/老城|上下九|北京路|西关|荔湾/.test(z)) return '老城商圈';
  if (/居民|社区|江南西|客村|赤岗|员村|祖庙/.test(z)) return '居民区';
  return '商业综合体';
}
function acqZoneMix(zone) { var m = ACQ_ZONE_MIX[acqZoneCat(zone)] || ACQ_ZONE_MIX['商业综合体']; return { office: m.office, student: m.student, family: m.family, tourist: m.tourist }; }
function acqEmit(type, payload) { try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('acquire', Object.assign({ type: type }, payload || {})); if (GAME && GAME._bump) GAME._bump(); } catch (e) {} }

/* ================= 状态：GAME.state.acquire 懒种子 ================= */
function acqState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.acquire : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    st = {
      market: [], deals: [], bids: [], holdings: [], inbound: [],
      watch: {}, seq: 0, _day: -1,
      openDay: acqDay(), protectUntil: 0, lastBatchDay: 0, batchSeq: 0,
    };
    st.protectUntil = st.openDay + ACQ_PARAMS.protectDays - 1;
    try { GAME.state.acquire = st; } catch (e) {}
    acqGenBatch(st, st.openDay, true);
    st._day = st.openDay;
  }
  if (!Array.isArray(st.market)) st.market = [];
  if (!Array.isArray(st.deals)) st.deals = [];
  if (!Array.isArray(st.bids)) st.bids = [];
  if (!Array.isArray(st.holdings)) st.holdings = [];
  if (!Array.isArray(st.inbound)) st.inbound = [];
  if (!st.watch) st.watch = {};
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._day !== 'number') st._day = -1;
  if (typeof st.inboundCoolUntil !== 'number') st.inboundCoolUntil = 0;
  if (!st.brandCoolUntil || typeof st.brandCoolUntil !== 'object') st.brandCoolUntil = {}; // v2.27 品牌整体谈崩冷却（brandId→日）
  /* v2.27 旧档交易缺新字段按缺省补齐（完整版尽调/品牌整体），已有值不动 */
  st.deals.forEach(function (d) {
    if (!d || typeof d !== 'object') return;
    if (typeof d.ddState !== 'string') d.ddState = d.ddTier ? '已生效' : '';
    if (typeof d.ddMajorCount !== 'number') d.ddMajorCount = 0;
    if (typeof d.ddOfferCapC !== 'number') d.ddOfferCapC = 0;
    if (typeof d.maxRounds !== 'number' || !d.maxRounds) d.maxRounds = d.targetKind === 'rival-brand' ? ACQ_PARAMS.brandMaxRounds : ACQ_PARAMS.negoMaxRounds;
  });
  if (typeof st.openDay !== 'number') st.openDay = ACQ_PARAMS.openDay;
  if (typeof st.protectUntil !== 'number' || !st.protectUntil) st.protectUntil = st.openDay + ACQ_PARAMS.protectDays - 1;
  /* 旧档 inbound 字段兼容（v2.26 前只有桩字段 {id,fromBrandId,targetKind,amtC,day,state}）：
   * 缺的按缺省补齐，已有值一律不动；过期判定交给日推进与回应入口。 */
  st.inbound.forEach(function (x, i) {
    if (!x || typeof x !== 'object') return;
    if (!x.id) x.id = 'ACQI-old-' + i;
    if (!x.fromBrandId && x.brandId) x.fromBrandId = x.brandId;
    if (!x.brandName) x.brandName = '';
    if (x.targetStoreId == null && x.storeId != null) x.targetStoreId = x.storeId;
    if (!x.targetKind) x.targetKind = 'store';
    if (typeof x.amtC !== 'number') x.amtC = Math.round(+x.amountC || 0);
    if (typeof x.day !== 'number') x.day = (typeof x.createdDay === 'number' ? x.createdDay : acqDay());
    if (typeof x.expireDay !== 'number') x.expireDay = x.day + ACQ_PARAMS.inboundExpireDays;
    if (!x.state) x.state = '待回应';
    if (typeof x.round !== 'number') x.round = 0;
    if (!Array.isArray(x.log)) x.log = [];
  });
  return st;
}
/* 存档恢复后调用（save.js 恢复行，规格见 SPLICE）：补齐缺省字段、日推进基线对齐今天，不重放历史。 */
function acqRestore() {
  var st = acqState();
  st._day = acqDay();
  return st;
}
function acqTargetById(id) {
  var st = acqState();
  for (var i = 0; i < st.market.length; i++) if (st.market[i].id === id) return st.market[i];
  /* v2.27 品牌整体标的快照挂在交易上（不进转让市场、不被刷新冲掉），
   * 形状与独立标的一致，谈判/签约/并店全链路共用同一套逻辑。 */
  for (var j = st.deals.length - 1; j >= 0; j--) {
    var d = st.deals[j];
    if (d && d.brandSnapshot && (d.targetRef === id || d.brandSnapshot.id === id)) return d.brandSnapshot;
  }
  return null;
}
function acqDealTarget(deal) { return deal ? (deal.brandSnapshot || acqTargetById(deal.targetRef)) : null; }
function acqIsBrandDeal(deal) { return !!(deal && deal.targetKind === 'rival-brand'); }
function acqMaxRounds(deal) { return (deal && deal.maxRounds) || ACQ_PARAMS.negoMaxRounds; }
function acqDealById(id) { var st = acqState(); for (var i = 0; i < st.deals.length; i++) if (st.deals[i].id === id) return st.deals[i]; return null; }
function acqOpenDealFor(targetId) {
  var st = acqState();
  for (var i = 0; i < st.deals.length; i++) {
    var d = st.deals[i];
    if (d.targetRef === targetId && ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(d.stage) >= 0) return d;
  }
  return null;
}

/* ================= 转让市场：种子确定性生成（§3.3） ================= */
function acqGenTarget(st, batchNo, idx, day) {
  var rng = acqRng(acqHash('acq|' + batchNo + '|' + idx + '|' + st.seq));
  var kinds = acqKinds();
  var reasonKeys = Object.keys(ACQ_REASONS);
  var reason = reasonKeys[Math.floor(rng() * reasonKeys.length)];
  var storeCount = rng() < 0.35 ? 1 : 2 + Math.floor(rng() * 5); // 1 或 2–6
  var z0 = ACQ_ZONES[Math.floor(rng() * ACQ_ZONES.length)];
  var kind = kinds[Math.floor(rng() * kinds.length)];
  var name = ACQ_NAME_A[Math.floor(rng() * ACQ_NAME_A.length)] + ACQ_NAME_B[Math.floor(rng() * ACQ_NAME_B.length)];
  if (storeCount > 1) name += '（' + storeCount + ' 家店）';
  var stores = [], trueRevC = 0, trueEbitdaC = 0, rentC = 0;
  for (var i = 0; i < storeCount; i++) {
    var z = i === 0 ? z0 : ACQ_ZONES[Math.floor(rng() * ACQ_ZONES.length)];
    var area = 80 + Math.floor(rng() * 140);                    // 80–219 ㎡
    var seats = 30 + Math.floor(rng() * 60);                    // 30–89 座
    var rentMoC = acqRoundYuanC(area * (180 + rng() * 140) * 100); // 月租：面积 × ¥180–320/㎡
    rentMoC = Math.max(1200000, Math.min(9000000, rentMoC));
    var ageDays = 200 + Math.floor(rng() * 1600);
    var revYrC = acqRoundYuanC(seats * (95 + rng() * 85) * 365 * 100); // 年营收真实值（藏，公开层只给自报区间）
    var margin = reason === 'loss-exit' ? (-0.05 + rng() * 0.11) : reason === 'lease-expiry' ? (0.10 + rng() * 0.06) : (0.08 + rng() * 0.06);
    var ebitdaYrC = Math.round(revYrC * margin);
    stores.push({
      zone: z.zone, city: z.city, kind: kind, area: area, seats: seats,
      openDay: day - ageDays, ageDays: ageDays, rentC: rentMoC,
      staff: 8 + Math.floor(rng() * 10), staffYears: 1 + Math.floor(rng() * 5),
      revYrC: revYrC, ebitdaYrC: ebitdaYrC,
    });
    trueRevC += revYrC; trueEbitdaC += ebitdaYrC; rentC += rentMoC;
  }
  /* 自报数：真实值 ±30% 内偏移（种子定），公开层只给再扩 ±30% 的宽区间 */
  var repRevC = acqRoundYuanC(trueRevC * (1 + (rng() * 2 - 1) * ACQ_PARAMS.reportBand));
  var repEbitdaC = acqRoundYuanC(trueEbitdaC * (1 + (rng() * 2 - 1) * ACQ_PARAMS.reportBand)) + (reason === 'loss-exit' ? acqRoundYuanC(trueRevC * 0.02) : 0);
  var annualRentC = rentC * 12;
  /* 要价：盈利标的按 EBITDA 倍数与租金倍数取中，亏损标的按转让费口径 */
  var askC;
  if (trueEbitdaC > 0) askC = (trueEbitdaC * (5 + rng() * 2) + annualRentC * (2.8 + rng() * 0.9)) / 2;
  else askC = annualRentC * (0.8 + rng() * 0.7);
  askC = acqRoundThousandYuanC(askC);
  /* 隐藏问题：按成因加权埋 0–3 项；房租到期必带租约问题、亏损出清必带一项深层 */
  var issues = acqGenIssues(rng, reason, storeCount);
  var shelf = ACQ_PARAMS.shelfMin + Math.floor(rng() * (ACQ_PARAMS.shelfMax - ACQ_PARAMS.shelfMin + 1));
  var repEst = Math.round(acqClamp(58 + (trueEbitdaC / Math.max(1, trueRevC)) * 160 + (rng() * 10 - 5), 38, 84));
  st.seq++;
  return {
    id: 'ACQM' + st.seq, kind: storeCount > 1 ? 'indie-chain' : 'indie-single',
    name: name, city: z0.city, zone: z0.zone, stores: stores, storeCount: storeCount,
    reason: reason, listedDay: day, expireDay: day + shelf,
    askC: askC, infoLevel: 'public', seed: Math.floor(rng() * 1e9),
    trueRevC: trueRevC, trueEbitdaC: trueEbitdaC, annualRentC: annualRentC,
    reportedRevC: repRevC, reportedEbitdaC: repEbitdaC,
    segAffinity: acqZoneMix(z0.zone), repEst: repEst, issues: issues, ddCount: 0,
  };
}
function acqGenIssues(rng, reason, storeCount) {
  var n = rng() < 0.25 ? 0 : rng() < 0.62 ? 1 : rng() < 0.86 ? 2 : 3;
  var picked = [];
  function has(key) { return picked.some(function (p) { return p.key === key; }); }
  function addByKey(key) {
    for (var i = 0; i < ACQ_ISSUE_POOL.length; i++) if (ACQ_ISSUE_POOL[i].key === key && !has(key)) { picked.push(acqIssueInstance(ACQ_ISSUE_POOL[i], rng, storeCount)); return; }
  }
  if (reason === 'lease-expiry' && n === 0) n = 1;
  if (reason === 'lease-expiry') addByKey('lease-short');
  if (reason === 'loss-exit' && n === 0) n = 1;
  var guard = 0;
  while (picked.length < n && guard++ < 40) {
    var totalW = 0, j;
    for (j = 0; j < ACQ_ISSUE_POOL.length; j++) if (!has(ACQ_ISSUE_POOL[j].key)) totalW += ACQ_ISSUE_POOL[j].w[reason] || 1;
    var roll = rng() * totalW, acc = 0;
    for (j = 0; j < ACQ_ISSUE_POOL.length; j++) {
      if (has(ACQ_ISSUE_POOL[j].key)) continue;
      acc += ACQ_ISSUE_POOL[j].w[reason] || 1;
      if (roll <= acc) { picked.push(acqIssueInstance(ACQ_ISSUE_POOL[j], rng, storeCount)); break; }
    }
  }
  if (reason === 'loss-exit' && !picked.some(function (p) { return !p.surface; })) addByKey('wage-arrears');
  return picked.slice(0, 3);
}
function acqIssueInstance(def, rng, storeCount) {
  var fixC = def.key === 'lease-short' ? 0 : acqRoundYuanC(def.fixBaseYuan * (0.7 + rng() * 0.6) * Math.max(1, storeCount * 0.7) * 100);
  return { key: def.key, label: def.label, surface: !!def.surface, found: false, fixCostC: fixC };
}
/* 生成一批：先清过期未关注的，再补到 4–7 条（关注的只顺延，不冲掉） */
function acqGenBatch(st, day, first) {
  st.batchSeq++;
  var rng = acqRng(acqHash('acqbatch|' + st.batchSeq + '|' + day));
  var targetN = ACQ_PARAMS.listMin + Math.floor(rng() * (ACQ_PARAMS.listMax - ACQ_PARAMS.listMin + 1));
  st.market = st.market.filter(function (t) {
    if (day <= t.expireDay) return true;
    if (acqOpenDealFor(t.id)) { t.expireDay = day + ACQ_PARAMS.shelfMin; return true; } // 谈判/尽调中的标的不下架
    if (st.watch[t.id]) { t.expireDay = day + ACQ_PARAMS.shelfMin + Math.floor(rng() * (ACQ_PARAMS.shelfMax - ACQ_PARAMS.shelfMin + 1)); t.extended = true; return true; }
    return false;
  });
  var idx = 0;
  while (st.market.length < targetN && idx < 12) { st.market.push(acqGenTarget(st, st.batchSeq, idx, day)); idx++; }
  st.lastBatchDay = day;
  return st.market.length;
}
function acqListRefresh() {
  var st = acqState();
  acqGenBatch(st, acqDay(), false);
  acqEmit('market', { count: st.market.length });
  return st.market.length;
}

/* ================= 参考估值区间（§4，估算账 + 置信强制标注） ================= */
/* target 可传 market 标的对象或 deal。置信：无尽调「低」、基础版「中」、
 * 完整版报告经法务复核生效后「高」（v2.27）。 */
function acqRefRange(target) {
  if (!target) return null;
  var t = target.stores ? target : acqDealTarget(target);
  if (!t) return null;
  var estRevC = t.reportedRevC || 0, estEbitdaC = t.reportedEbitdaC || 0, annualRentC = t.annualRentC || 0;
  var evLoC = 0, evHiC = 0, rentLoC = Math.round(annualRentC * ACQ_PARAMS.rentMultLo), rentHiC = Math.round(annualRentC * ACQ_PARAMS.rentMultHi);
  var loC, hiC;
  if (estEbitdaC > 0) {
    evLoC = Math.round(estEbitdaC * ACQ_PARAMS.evEbitdaLo); evHiC = Math.round(estEbitdaC * ACQ_PARAMS.evEbitdaHi);
    loC = acqRoundThousandYuanC((evLoC + rentLoC) / 2); hiC = acqRoundThousandYuanC((evHiC + rentHiC) / 2);
    if (loC > hiC) { var mid = (loC + hiC) / 2; loC = acqRoundThousandYuanC(mid * 0.9); hiC = acqRoundThousandYuanC(mid * 1.1); }
  } else {
    loC = acqRoundThousandYuanC(annualRentC * ACQ_PARAMS.lossRentLo); hiC = acqRoundThousandYuanC(annualRentC * ACQ_PARAMS.lossRentHi);
  }
  var deal = target.stores ? acqOpenDealFor(t.id) : target;
  var effTier = deal ? (deal.ddEffectiveTier || (deal.ddState === '已生效' ? deal.ddTier : null)) : null;
  var conf = (effTier === 'full' && deal.ddReport) ? '高' : effTier ? '中' : '低';
  /* 重大风险压低参考区间上限（报价上限下调的估值侧落点） */
  if (deal && deal.ddOfferCapC > 0 && hiC > deal.ddOfferCapC) hiC = Math.max(loC, deal.ddOfferCapC);
  return {
    loC: loC, hiC: hiC, confidence: conf,
    basis: conf === '高' ? '账目与门店核查后估算' : conf === '中' ? '尽职调查后估算' : '基于公开信息估算',
    estRevC: estRevC, estEbitdaC: estEbitdaC, annualRentC: annualRentC,
    evLoC: evLoC, evHiC: evHiC, rentLoC: rentLoC, rentHiC: rentHiC,
  };
}
/* 公开信息层（界面用）：营收/利润只给 ±30% 宽区间，标「转让方自报」 */
function acqPublicInfo(t) {
  if (!t) return null;
  var b = ACQ_PARAMS.reportBand;
  return {
    id: t.id, name: t.name, city: t.city, zone: t.zone, kind: t.stores[0] ? t.stores[0].kind : '',
    storeCount: t.storeCount, reason: t.reason, reasonLabel: (ACQ_REASONS[t.reason] || {}).label || '',
    reasonBlurb: (ACQ_REASONS[t.reason] || {}).blurb || '',
    askC: t.askC, listedDay: t.listedDay, expireDay: t.expireDay, daysLeft: t.expireDay - acqDay(),
    revRangeC: [acqRoundYuanC(t.reportedRevC * (1 - b)), acqRoundYuanC(t.reportedRevC * (1 + b))],
    profitRangeC: [acqRoundYuanC(t.reportedEbitdaC * (1 - b)), acqRoundYuanC(t.reportedEbitdaC * (1 + b))],
    reportedNote: '转让方自报',
    stores: t.stores.map(function (s) { return { zone: s.zone, city: s.city, kind: s.kind, area: s.area, seats: s.seats, ageDays: s.ageDays, rentC: s.rentC }; }),
  };
}
function acqMarketList() {
  var st = acqState();
  return st.market.map(function (t) { var p = acqPublicInfo(t); p.refRange = acqRefRange(t); p.watched = !!st.watch[t.id]; return p; });
}

/* ================= 公司账户付款通道（§7 红线） =================
 * 公司账户的现金进出由资本域定规矩：公司现金只走 GAME.mut.money 的 spend/earn
 * （capital.js 的 _capCompanySpendYuan 同款落点），本模块在此之上做分→元换算、
 * 余额预检与业务留痕。创始人个人账户在本模块没有入口、没有任何函数读写它；
 * 钱不够时 mut.money.spend 返回 false，本层原样拒绝并给出世界内原因，不直改现金。 */
function acqCompanyPayC(amountC, memo, dealId) {
  amountC = Math.round(+amountC || 0);
  if (amountC <= 0) return { ok: false, reason: '金额不对，这笔钱付不出去' };
  if (amountC % 100 !== 0) return { ok: false, reason: '公司账户按整元划款，这笔金额对不上' };
  var yuan = amountC / 100;
  var cash = 0;
  try { cash = (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) {}
  if (cash < yuan) return { ok: false, reason: '公司账户余额不足，还差 ' + acqMoneyC((yuan - cash) * 100) };
  var ok = false;
  try { ok = !!(GAME.mut && GAME.mut.money && GAME.mut.money.spend(yuan, memo || '收购付款', { bizRef: { type: 'acquire', id: dealId || '' } })); } catch (e) { ok = false; }
  if (!ok) return { ok: false, reason: '公司账户余额不足，这笔钱付不出去' };
  return { ok: true, paidC: amountC };
}
function acqCompanyEarnC(amountC, memo, dealId) {
  amountC = Math.round(+amountC || 0);
  if (amountC <= 0 || amountC % 100 !== 0) return { ok: false, reason: '金额不对' };
  var ok = false;
  try { ok = !!(GAME.mut && GAME.mut.money && GAME.mut.money.earn(amountC / 100, memo || '收购回收', { bizRef: { type: 'acquire', id: dealId || '' } })); } catch (e) { ok = false; }
  return ok ? { ok: true, paidC: amountC } : { ok: false, reason: '公司账户入账失败' };
}
function acqDealLedger(deal, kind, amtC, note, day) {
  deal.ledger = deal.ledger || [];
  deal.ledger.push({ kind: kind, amtC: Math.round(amtC || 0), day: (typeof day === 'number' ? day : acqDay()), note: note || '' });
}
function acqFeed(text) { try { if (typeof feedAdd === 'function') feedAdd('战略数据中心', '并购岗', text, '经营'); } catch (e) {} }
function acqCreditRecord(kind, deal, amountYuan, level, note) {
  try {
    if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function')
      GAME.mut.credit.record('合同', kind, deal.id, { amount: Math.round(amountYuan || 0), level: level || '提示', note: note || '' });
  } catch (e) {}
}
function acqCashYuan() { try { return (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) { return 0; } }

/* ================= 尽职调查（§5 两档，走项目系统立项） =================
 * 基础版：立项即扣费、5–7 天出结论（口径不动）。
 * 完整版（v2.27）：三线核查（财务/法务/运营），下单先送法务合规
 * 中心审批（appr「合同审批」链，法务核材料 1 天，批下来才扣费
 * 立项，驳回零扣费），10–14 天出报告，报告先送法务复核（1 天），
 * 复核批过结论才生效（置信升「高」、查实问题进压价），复核驳回
 * 报告不采纳、尽调费不退。审批/查证/复核期间不能报价签约。 */
function acqDDQuote(t, tier, deal) {
  tier = tier === 'full' ? 'full' : 'basic';
  var isBrand = !!(t && t.isRivalBrand);
  var rng = acqRng(acqHash('acqdd|' + t.id + '|' + (t.ddCount || 0) + (tier === 'full' ? '|full' : '')));
  var band = tier === 'full'
    ? (isBrand ? ACQ_PARAMS.ddFullFeeBrandYuan : t.storeCount > 1 ? ACQ_PARAMS.ddFullFeeChainYuan : ACQ_PARAMS.ddFullFeeSingleYuan)
    : (t.storeCount > 1 ? ACQ_PARAMS.ddFeeChainYuan : ACQ_PARAMS.ddFeeSingleYuan);
  var dayBand = tier === 'full' ? ACQ_PARAMS.ddFullDays : ACQ_PARAMS.ddDays;
  var feeYuan = Math.round(band[0] + rng() * (band[1] - band[0])); // 先费用后周期，与基础版旧种子顺序一致
  var days = dayBand[0] + Math.floor(rng() * (dayBand[1] - dayBand[0] + 1));
  var upgrade = tier === 'full' && deal && deal.ddEffectiveTier === 'basic';
  if (upgrade) {
    feeYuan = Math.round(feeYuan * ACQ_PARAMS.ddUpgradeFeeRate);
    days = Math.max(ACQ_PARAMS.ddFullDays[0], Math.round(days * ACQ_PARAMS.ddUpgradeDaysRate));
  } else if (t.ddCount > 0 && tier === 'basic') {
    feeYuan = Math.round(feeYuan * ACQ_PARAMS.ddRepeatFeeRate);
    days = Math.max(2, Math.round(days * ACQ_PARAMS.ddRepeatDaysRate));
  }
  return { tier: tier, feeYuan: feeYuan, feeC: feeYuan * 100, days: days, upgrade: !!upgrade };
}
function acqCreateDDProject(deal, t, feeYuan, days, tier) {
  /* 项目创建接口（补丁规格见 ACQUIRE-SPLICE.md §3）：proj.js 新增类型「尽职调查」
   * 与任务模板后走宿主立项；宿主未拼补丁时按同一项目形状在本模块内落一条，
   * 字段与 proj.js 项目对象完全一致（id/name/type/dept/pm/members/budget/start/
   * due/status/tasks/expenses/changes/summary），集成后两条路径产出同形。
   * 完整版任务按三线派：财务核流水与负债、法务核证照租约与纠纷、
   * 运营核客流员工与设备。 */
  var day = acqDay();
  var tasks = tier === 'full' ? [
    { name: '账面营收与真实流水核对', dept: '财务管理中心', owner: '', start: day, end: day + days, pr: 0 },
    { name: '隐性负债与应收应付核查', dept: '财务管理中心', owner: '', start: day, end: day + days, pr: 0 },
    { name: '证照与租赁合同核查', dept: '法务合规中心', owner: '', start: day, end: day + days, pr: 0 },
    { name: '劳动纠纷与食安处罚记录核查', dept: '法务合规中心', owner: '', start: day, end: Math.max(day + 1, day + days - 1), pr: 0 },
    { name: '真实客流与复购走访', dept: '运营管理中心', owner: '', start: day, end: Math.max(day + 1, day + days - 2), pr: 0 },
    { name: '员工留存与设备状况检查', dept: '质量安全中心', owner: '', start: day, end: Math.max(day + 1, day + days - 1), pr: 0 },
  ] : [
    { name: '租约与证照核查', dept: '法务合规中心', owner: '', start: day, end: day + days, pr: 0 },
    { name: '账目核对', dept: '财务管理中心', owner: '', start: day, end: day + days, pr: 0 },
    { name: '后厨与食安检查', dept: '质量安全中心', owner: '', start: day, end: Math.max(day + 1, day + days - 1), pr: 0 },
    { name: '员工与欠薪核查', dept: '人力资源中心', owner: '', start: day, end: day + days, pr: 0 },
  ];
  try {
    tasks.forEach(function (tk) {
      try { if (typeof deptByName === 'function' && typeof leadName === 'function') tk.owner = leadName(deptByName(tk.dept)) || ''; } catch (e) {}
    });
  } catch (e) {}
  var list = null;
  try { if (typeof GAME !== 'undefined' && GAME.state && GAME.state.projects) { if (!Array.isArray(GAME.state.projects.list)) GAME.state.projects.list = []; list = GAME.state.projects.list; } } catch (e) {}
  if (!list) return null;
  var maxId = 0;
  list.forEach(function (p) { if (p && typeof p.id === 'number' && p.id > maxId) maxId = p.id; });
  var proj = {
    id: maxId + 1, name: '尽职调查：' + t.name, type: '尽职调查', dept: '财务管理中心',
    pm: tasks[0].owner || '', members: tasks.map(function (x) { return x.owner; }).filter(Boolean),
    budget: feeYuan, start: day, due: day + days, status: '进行中',
    tasks: tasks,
    expenses: [{ id: 1, name: '尽职调查费（' + (tier === 'full' ? '完整版' : '基础版') + '）', dept: '财务管理中心', amount: feeYuan, day: day, status: '已付款' }],
    changes: [], summary: '', acqDealId: deal.id, acqTargetId: t.id,
  };
  list.unshift(proj);
  try { if (GAME.emit) GAME.emit('projects', { type: 'add', project: proj }); } catch (e) {}
  return proj;
}
/* ---- 法务审批链小件（复用 appr 现行「合同审批」链，同 v2.25 加盟
 * 细查：法务负责人发起、本级回避，老板终批；金额超 ¥50 万另加
 * 董事会一级，批的时候一并走完。appr 不在场时审批单为空，流程
 * 照走、收购界面按钮直接批/驳，真实宿主不走此路）。 ---- */
function acqLawLeadName() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS) && typeof leadName === 'function') {
      var d = DEPTS.find(function (x) { return x.id === 'law'; });
      if (d) return leadName(d);
    }
  } catch (e) {}
  return '吴律师';
}
function acqApprById(id) {
  if (id == null) return null;
  try {
    if (typeof APPR !== 'undefined' && Array.isArray(APPR)) {
      for (var i = 0; i < APPR.length; i++) if (APPR[i].id === id) return APPR[i];
    }
  } catch (e) {}
  return null;
}
function acqDDApprCreate(deal, t, kind) {
  try {
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof newAppr !== 'function') return null;
    var feeYuan = Math.round((deal.ddQuoteFeeC || 0) / 100);
    var a = (kind === '报告复核')
      ? newAppr('合同审批', '法务合规中心', acqLawLeadName(), 0,
        '「' + t.name + '」完整版尽调报告复核',
        '完整版尽调结论「' + (deal.ddPendingReport ? deal.ddPendingReport.overallGrade : '') + '」，查实问题 ' +
        (deal.ddPendingReport ? deal.ddPendingReport.findings.length : 0) + ' 项、修复成本约 ' +
        acqMoneyC(deal.ddPendingReport ? deal.ddPendingReport.fixTotalC : 0) +
        '。法务复核批过，结论才算数、才能拿去压价；驳回则报告不采纳，尽调费退不回来。')
      : newAppr('合同审批', '法务合规中心', acqLawLeadName(), feeYuan,
        '请对「' + t.name + '」做完整版尽职调查',
        '收购标的「' + t.name + '」（' + t.storeCount + ' 家店，要价 ' + acqMoneyC(t.askC) +
        '）申请完整版尽职调查：财务、法务、运营三线核查，费用 ' + acqMoneyC(deal.ddQuoteFeeC || 0) +
        '，批下来才扣费立项，预计 ' + (deal.ddQuoteDays || ACQ_PARAMS.ddFullDays[0]) +
        ' 天出报告，报告还要法务复核才算数。');
    if (a) { a.acqDealId = deal.id; a.acqDDKind = kind; return a.id; }
  } catch (e) {}
  return null;
}
/* 法务批下来才真正下单：此刻才扣完整版尽调费并立项。现金不够则
 * 留在审批中待补付，零扣费。 */
function acqPlaceFullDDOrder(deal, t, day) {
  day = (typeof day === 'number') ? day : acqDay();
  var feeYuan = Math.round((deal.ddQuoteFeeC || 0) / 100);
  var days = deal.ddQuoteDays || ACQ_PARAMS.ddFullDays[0];
  var pay = acqCompanyPayC(feeYuan * 100, '完整版尽职调查费：' + t.name, deal.id);
  if (!pay.ok) {
    deal.ddNote = '法务已经批了，但公司账户余额不够付完整版尽调费 ' + acqMoneyC(feeYuan * 100) + '，还没下单、没扣钱；现金凑齐后在这里点下单';
    return false;
  }
  var proj = acqCreateDDProject(deal, t, feeYuan, days, 'full');
  deal.ddId = proj ? proj.id : ('acq-dd-' + deal.id);
  deal.ddTier = 'full'; deal.ddFeeC = feeYuan * 100;
  deal.ddStartDay = day; deal.ddDoneDay = day + days;
  deal.ddState = '查证中'; deal.ddNote = ''; deal.stage = '尽调中';
  acqDealLedger(deal, 'ddFee', feeYuan * 100, '完整版尽职调查费（不退）', day);
  t.ddCount = (t.ddCount || 0) + 1;
  acqFeed('法务批了，「' + t.name + '」完整版尽职调查已立项，预计 ' + acqFmtDate(deal.ddDoneDay) + ' 出报告，报告到后还要法务复核。');
  acqEmit('dd', { dealId: deal.id, ddId: deal.ddId, tier: 'full' });
  return true;
}
function acqDDOrderRejected(deal) {
  deal.ddState = deal.ddEffectiveTier ? '已生效' : '';
  deal.ddApprId = null;
  deal.stage = deal.ddEffectiveTier ? '已尽调' : '接洽中';
  deal.ddNote = '法务把完整版尽调申请驳回了，没下单、没扣钱；可以重新申请，也可以先做基础版或直接谈价（风险自己担）';
  acqFeed('「' + (deal.targetName || deal.targetRef) + '」完整版尽调申请被法务驳回了，没扣钱。');
  acqEmit('ddApprRejected', { dealId: deal.id });
}
function acqDDReviewRejected(deal) {
  var grade = deal.ddPendingReport ? deal.ddPendingReport.overallGrade : '';
  deal.ddPendingReport = null;
  deal.ddReviewApprId = null;
  deal.ddState = deal.ddEffectiveTier ? '已生效' : '';
  deal.stage = deal.ddEffectiveTier ? '已尽调' : '接洽中';
  deal.ddNote = '法务复核没过' + (grade ? '（报告结论「' + grade + '」不采纳）' : '') + '，完整版尽调费已付退不回来；可以重新申请，也可以按现有情况谈价';
  acqFeed('「' + (deal.targetName || deal.targetRef) + '」完整版尽调报告法务复核没过，报告不采纳。');
  acqEmit('ddReviewRejected', { dealId: deal.id });
}
/* 同步审批单状态到交易（老板在审批中心批/驳时靠这里落地；日推进、
 * 报价/签约/界面渲染前都先跑一遍，幂等）。 */
function acqPollLegalDD(deal, day) {
  if (!deal) return deal;
  day = (typeof day === 'number') ? day : acqDay();
  var t = acqDealTarget(deal);
  if (deal.ddState === '法务审批中' && t) {
    var a = acqApprById(deal.ddApprId);
    if (a) {
      if (a.status === '已驳回') acqDDOrderRejected(deal);
      else if (a.status === '退回修改') deal.ddNote = '法务把完整版尽调申请退回来了，补好材料后在审批中心重新提交；还没扣钱';
      else if ((a.status === '已批准' || a.status === '已执行' || a.status === '已付款') && day >= (deal.ddApprReadyDay || 0)) acqPlaceFullDDOrder(deal, t, day);
    }
  } else if (deal.ddState === '待法务复核') {
    var r = acqApprById(deal.ddReviewApprId);
    if (r) {
      if (r.status === '已驳回') acqDDReviewRejected(deal);
      else if (r.status === '退回修改') deal.ddNote = '法务把复核单退回来了，补好材料后在审批中心重新提交；结论还没生效';
      else if ((r.status === '已批准' || r.status === '已执行' || r.status === '已付款') && day >= (deal.ddReviewReadyDay || 0)) acqApplyFullDDReport(deal, day);
    }
  }
  return deal;
}
/* 老板批：审批中→下单扣费立项；待复核→结论生效。法务没核完批不了。 */
function acqApproveDD(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  var prev = deal.ddState;
  acqPollLegalDD(deal);
  if (deal.stage === '尽调中' && deal.ddState === '查证中' && deal.ddDoneDay && acqDay() >= deal.ddDoneDay) acqFinishDD(deal);
  acqPollLegalDD(deal);
  if (prev === '法务审批中' && deal.ddState === '查证中')
    return { ok: true, dealId: deal.id, stage: '查证中', doneDay: deal.ddDoneDay, note: '批了，完整版尽调费 ' + acqMoneyC(deal.ddFeeC) + ' 已付，预计 ' + acqFmtDate(deal.ddDoneDay) + ' 出报告' };
  if (prev === '待法务复核' && deal.ddState === '已生效' && deal.ddReport)
    return { ok: true, dealId: deal.id, stage: '已生效', report: deal.ddReport, note: '复核批了，完整版尽调结论「' + deal.ddReport.overallGrade + '」生效，置信升到高' };
  if (deal.ddState === '法务审批中') {
    if (acqDay() < (deal.ddApprReadyDay || 0)) return { ok: false, reason: '法务还在核材料，预计 ' + acqFmtDate(deal.ddApprReadyDay) + ' 能批，先等一天' };
    var a = acqApprById(deal.ddApprId);
    var t = acqDealTarget(deal);
    if (a && a.status === '待审批' && typeof apprAct === 'function') {
      for (var i = 0; i < 3 && a.status === '待审批'; i++) apprAct(a.id, 'approve', '法务核过材料，同意做完整版尽职调查');
    }
    if (!a && t) acqPlaceFullDDOrder(deal, t, acqDay()); // appr 不在场兜底
    else acqPollLegalDD(deal);
    if (deal.ddState === '查证中') return { ok: true, dealId: deal.id, stage: '查证中', doneDay: deal.ddDoneDay, note: '批了，完整版尽调费 ' + acqMoneyC(deal.ddFeeC) + ' 已付，预计 ' + acqFmtDate(deal.ddDoneDay) + ' 出报告' };
    return { ok: false, dealId: deal.id, reason: deal.ddNote || '这单还没批完，去审批中心看看卡在哪一级' };
  }
  if (deal.ddState === '待法务复核') {
    if (acqDay() < (deal.ddReviewReadyDay || 0)) return { ok: false, reason: '法务正在复核报告，预计 ' + acqFmtDate(deal.ddReviewReadyDay) + ' 能批，先等一天' };
    var r = acqApprById(deal.ddReviewApprId);
    if (r && r.status === '待审批' && typeof apprAct === 'function') {
      for (var j = 0; j < 3 && r.status === '待审批'; j++) apprAct(r.id, 'approve', '法务复核通过，完整版尽调结论可以采纳');
    }
    if (!r) acqApplyFullDDReport(deal, acqDay());
    else acqPollLegalDD(deal);
    if (deal.ddState === '已生效' && deal.ddReport) return { ok: true, dealId: deal.id, stage: '已生效', report: deal.ddReport, note: '复核批了，完整版尽调结论「' + deal.ddReport.overallGrade + '」生效，置信升到高' };
    return { ok: false, dealId: deal.id, reason: deal.ddNote || '复核单还没批完，去审批中心看看卡在哪一级' };
  }
  return { ok: false, reason: '这笔交易眼下没有等着批的完整版尽调单' };
}
function acqRejectDD(dealId, opinion) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  acqPollLegalDD(deal);
  if (deal.ddState === '法务审批中') {
    var a = acqApprById(deal.ddApprId);
    if (a && a.status === '待审批' && typeof apprAct === 'function') apprAct(a.id, 'reject', opinion || '先不做完整版尽调了，省下这笔钱');
    acqPollLegalDD(deal);
    if (deal.ddState === '法务审批中') acqDDOrderRejected(deal);
    return { ok: true, dealId: deal.id, note: '完整版尽调申请驳回了，没下单、没扣钱' };
  }
  if (deal.ddState === '待法务复核') {
    var r = acqApprById(deal.ddReviewApprId);
    if (r && r.status === '待审批' && typeof apprAct === 'function') apprAct(r.id, 'reject', opinion || '这份报告先不采纳');
    acqPollLegalDD(deal);
    if (deal.ddState === '待法务复核') acqDDReviewRejected(deal);
    return { ok: true, dealId: deal.id, note: '复核驳回了，报告不采纳，完整版尽调费已付退不回来' };
  }
  return { ok: false, reason: '这笔交易眼下没有等着批的完整版尽调单' };
}
/* 法务工作台待审清单（v2.28，同 v2.25 加盟细查口径）：完整版尽调
 * 下单审批 + 报告复核都在这里列出，界面与只读口共用；批/驳走
 * acqApproveDD / acqRejectDD（法务没核完批不了、批下来才扣费
 * 下单、复核过结论才生效），不走通用审批按钮绕开日子闸门。
 * 查证中的单子一并列出进度，等报告到了自动进待复核。 */
function acqLegalPending() {
  var st = acqState();
  var out = [];
  st.deals.forEach(function (deal) {
    if (!deal) return;
    acqPollLegalDD(deal);
    if (deal.stage === '尽调中' && deal.ddState === '查证中' && deal.ddDoneDay && acqDay() >= deal.ddDoneDay) {
      acqFinishDD(deal);
      acqPollLegalDD(deal);
    }
    var t = acqDealTarget(deal);
    var name = deal.targetName || (t && t.name) || deal.targetRef || '';
    if (deal.ddState === '法务审批中') {
      out.push({
        dealId: deal.id, targetName: name, kind: '下单审批',
        readyDay: deal.ddApprReadyDay || 0, approvalId: deal.ddApprId || null,
        amountYuan: Math.round((deal.ddQuoteFeeC || 0) / 100),
        days: deal.ddQuoteDays || 0, storeCount: t ? t.storeCount : 0,
        note: deal.ddNote || '',
      });
    } else if (deal.ddState === '待法务复核') {
      var rep = deal.ddPendingReport || null;
      out.push({
        dealId: deal.id, targetName: name, kind: '报告复核',
        readyDay: deal.ddReviewReadyDay || 0, approvalId: deal.ddReviewApprId || null,
        amountYuan: 0, grade: rep ? rep.overallGrade : '',
        findings: rep ? rep.findings.length : 0,
        fixC: rep ? rep.fixTotalC : 0,
        storeCount: t ? t.storeCount : 0, note: deal.ddNote || '',
      });
    }
  });
  return out;
}
function acqLegalChecking() {
  var st = acqState();
  var out = [];
  st.deals.forEach(function (deal) {
    if (deal && deal.stage === '尽调中' && deal.ddState === '查证中' && deal.ddTier === 'full') {
      var t = acqDealTarget(deal);
      out.push({
        dealId: deal.id, targetName: deal.targetName || (t && t.name) || deal.targetRef || '',
        doneDay: deal.ddDoneDay || 0,
      });
    }
  });
  return out;
}
function acqLegalPendingHTML() {
  var pend = acqLegalPending();
  var checking = acqLegalChecking();
  var html = '<h4>等着批的完整版尽调单</h4>';
  if (pend.length) {
    html += pend.map(function (x) {
      var ready = acqDay() >= x.readyDay;
      var line = x.kind === '下单审批'
        ? '「' + acqEsc(x.targetName) + '」' + (x.storeCount ? '（' + x.storeCount + ' 家店）' : '') +
          '· 请做完整版尽职调查，尽调费 ' + acqMoneyC(x.amountYuan * 100) + '，批下来才下单扣费，预计 ' + x.days + ' 天出报告'
        : '「' + acqEsc(x.targetName) + '」· 完整版尽调报告复核，结论「' + acqEsc(x.grade) + '」，查实问题 ' +
          x.findings + ' 项、修复成本约 ' + acqMoneyC(x.fixC) + '；批过结论才算数，驳回报告不采纳、尽调费退不回来';
      var when = ready ? '法务已经看完，可以批了' : '法务正在看，预计 ' + acqFmtDate(x.readyDay) + ' 起能批';
      return '<div class="kvR"><span>' + line + '</span><b>' + when + (x.note ? ' · ' + acqEsc(x.note) : '') + '</b></div><div>' +
        '<button class="actBtn" data-acq-legal-ok="' + acqEsc(x.dealId) + '" style="margin:4px 6px 0 0;min-height:44px">' +
        (x.kind === '下单审批' ? '批了，做完整版尽调' : '复核通过，结论生效') + '</button>' +
        '<button class="actBtn red" data-acq-legal-no="' + acqEsc(x.dealId) + '" style="margin:4px 6px 0 0;min-height:44px">' +
        (x.kind === '下单审批' ? '驳回，不查了（不扣钱）' : '复核驳回，报告不采纳') + '</button></div>';
    }).join('');
  } else {
    html += '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有等着批的完整版尽调单。</div>';
  }
  if (checking.length) {
    html += checking.map(function (x) {
      return '<div class="kvR"><span>「' + acqEsc(x.targetName) + '」· 完整版尽调进行中</span><b>预计 ' +
        acqFmtDate(x.doneDay) + ' 出报告，报告到后还要法务复核</b></div>';
    }).join('');
  }
  return html;
}
function acqBindLegalPending(el, redraw) {
  if (!el || typeof el.querySelectorAll !== 'function') return false;
  function done(r) {
    try { if (typeof toastMsg === 'function') toastMsg(r && r.ok ? r.note : ((r && r.reason) || '这单还没办成')); } catch (e) {}
    if (typeof redraw === 'function') redraw();
    else {
      el.innerHTML = acqLegalPendingHTML();
      acqBindLegalPending(el, redraw);
    }
  }
  el.querySelectorAll('[data-acq-legal-ok]').forEach(function (b) {
    b.addEventListener('click', function () { done(acqApproveDD(b.getAttribute('data-acq-legal-ok'))); });
  });
  el.querySelectorAll('[data-acq-legal-no]').forEach(function (b) {
    b.addEventListener('click', function () { done(acqRejectDD(b.getAttribute('data-acq-legal-no'))); });
  });
  return true;
}
function acqStartDD(targetId, tierOrOpts) {
  var tier = 'basic';
  if (typeof tierOrOpts === 'string') tier = tierOrOpts === 'full' ? 'full' : 'basic';
  else if (tierOrOpts && tierOrOpts.tier === 'full') tier = 'full';
  var st = acqState();
  /* 入口兼容：市场标的 id / 交易 id / rival:品牌id（品牌整体先建交易） */
  var deal = acqDealById(targetId);
  var t = deal ? acqDealTarget(deal) : acqTargetById(targetId);
  if (!t && typeof targetId === 'string' && targetId.indexOf('rival:') === 0) {
    var started = acqStartBrandDeal(targetId.slice(6));
    if (!started.ok) return started;
    deal = acqDealById(started.dealId);
    t = acqDealTarget(deal);
  }
  if (!t) return { ok: false, reason: '这个标的已经下架了' };
  if (!deal) deal = acqOpenDealFor(t.id);
  if (deal) acqPollLegalDD(deal);
  if (t.coolUntilDay && acqDay() < t.coolUntilDay) return { ok: false, reason: '上回谈崩了，对方还在气头上，' + acqFmtDate(t.coolUntilDay) + ' 之前不接洽' };
  if (deal && (deal.ddState === '法务审批中' || deal.ddState === '待法务复核'))
    return { ok: false, reason: deal.ddState === '法务审批中' ? '完整版尽调申请已经送法务合规中心审批了，还没扣钱；批下来才下单' : '完整版尽调报告已经到了，法务正在复核，先等结论生效' };
  if (deal && deal.stage === '尽调中') return { ok: false, reason: '尽职调查正在进行中' };
  if (deal && ['报价待确认', '已接受', '已签约', '待并店', '已交割'].indexOf(deal.stage) >= 0)
    return { ok: false, reason: '已经谈到报价签约这一步了，尽调要在报价前做' };
  if (deal && tier === 'full' && deal.ddEffectiveTier === 'full')
    return { ok: false, reason: '完整版尽调已经做过、结论也生效了，不用重复花钱' };
  if (deal && tier === 'basic' && deal.ddEffectiveTier === 'full')
    return { ok: false, reason: '完整版尽调都做完了，不用再做基础版' };
  if (!deal) {
    if (st.deals.filter(function (d) { return ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(d.stage) >= 0; }).length >= ACQ_PARAMS.maxOpenDeals)
      return { ok: false, reason: '手头同时谈的交易太多，先收尾一笔再接新的' };
    deal = acqNewDeal(st, t);
  }
  deal.targetName = t.name;
  var quote = acqDDQuote(t, tier, deal);
  if (tier === 'full') {
    if (acqCashYuan() * 100 < quote.feeC)
      return { ok: false, reason: '公司账户余额不足，完整版尽调费 ' + acqMoneyC(quote.feeC) + ' 付不出，先不送审' };
    deal.ddQuoteFeeC = quote.feeC; deal.ddQuoteDays = quote.days;
    deal.ddState = '法务审批中';
    deal.ddApprDay = acqDay();
    deal.ddApprReadyDay = acqDay() + ACQ_PARAMS.ddLegalDays;
    deal.ddNote = '';
    deal.stage = '尽调中';
    deal.ddApprId = acqDDApprCreate(deal, t, '下单审批');
    acqFeed('「' + t.name + '」完整版尽调申请已送法务合规中心审批，法务核材料 ' + ACQ_PARAMS.ddLegalDays + ' 天，批下来才扣 ' + acqMoneyC(quote.feeC) + ' 立项。');
    acqEmit('ddSubmit', { dealId: deal.id, tier: 'full', approvalId: deal.ddApprId, readyDay: deal.ddApprReadyDay });
    return {
      ok: true, dealId: deal.id, tier: 'full', stage: '法务审批中', approvalId: deal.ddApprId,
      feeC: quote.feeC, days: quote.days, readyDay: deal.ddApprReadyDay,
      note: '已送法务合规中心审批，法务核材料 ' + ACQ_PARAMS.ddLegalDays + ' 天，预计 ' + acqFmtDate(deal.ddApprReadyDay) +
        ' 起能批；批下来才扣 ' + acqMoneyC(quote.feeC) + ' 立项，' + quote.days + ' 天出报告，报告还要法务复核才算数。这期间先不报价签约。',
    };
  }
  var pay = acqCompanyPayC(quote.feeC, '尽职调查费：' + t.name, deal.id);
  if (!pay.ok) return pay;
  var proj = acqCreateDDProject(deal, t, quote.feeYuan, quote.days, 'basic');
  deal.ddId = proj ? proj.id : ('acq-dd-' + deal.id);
  deal.ddTier = 'basic'; deal.ddFeeC = quote.feeC; deal.ddStartDay = acqDay(); deal.ddDoneDay = acqDay() + quote.days;
  deal.ddState = '查证中';
  deal.stage = '尽调中';
  acqDealLedger(deal, 'ddFee', quote.feeC, '尽职调查费（基础版，不退）');
  t.ddCount = (t.ddCount || 0) + 1;
  acqEmit('dd', { dealId: deal.id, ddId: deal.ddId, tier: 'basic' });
  return { ok: true, dealId: deal.id, ddId: deal.ddId, tier: 'basic', feeC: quote.feeC, doneDay: deal.ddDoneDay };
}
/* 完整版三线核查报告（种子确定：同一标的查多少次结论一致）。
 * 查实来源三类，都是真账/真埋点，无假阳性：
 * ① 标的隐藏问题池（表面必查、深层八成）；
 * ② 账面与真实流水的实际偏差（转让方自报 vs 核实数）；
 * ③ 按标的种子定格的隐性项（隐性负债、预付未兑付、租约违约条款、
 *    员工流失、商圈变化等），成因越差概率越高。 */
function acqBuildFullDDReport(deal, t, day) {
  var findings = [];
  var rng = acqRng(acqHash('acqddfull|' + t.id + '|' + deal.ddId));
  (t.issues || []).forEach(function (iss) {
    if (iss.found) { findings.push(acqFindingOf(iss, t.storeCount)); return; }
    var hit = iss.surface ? true : rng() < ACQ_PARAMS.ddFullDeepFindRate;
    if (hit) { iss.found = true; findings.push(acqFindingOf(iss, t.storeCount)); }
  });
  function has(key) { return findings.some(function (f) { return f.key === key; }); }
  function add(key, label, fixC, severity) {
    if (has(key) || !(fixC > 0)) return;
    var f = { key: key, label: label, surface: false, fixCostC: acqRoundYuanC(fixC), line: acqIssueLine(key) };
    f.severity = severity || acqIssueSeverity(f, t.storeCount);
    findings.push(f);
  }
  /* 财务线：账面营收与真实流水偏差 */
  var revDev = t.trueRevC > 0 ? (t.reportedRevC - t.trueRevC) / t.trueRevC : 0;
  if (revDev > 0.08) {
    var overEbitdaC = Math.max(0, (t.reportedEbitdaC || 0) - (t.trueEbitdaC || 0));
    var fixRevC = overEbitdaC > 0 ? overEbitdaC * 3 : (t.reportedRevC - t.trueRevC) * 0.3;
    add('rev-overstated',
      '账面营收比真实流水高约 ' + Math.round(revDev * 100) + '%，自报年营收 ' + acqMoneyWanC(t.reportedRevC) +
      '、核实约 ' + acqMoneyWanC(t.trueRevC) + '，按自报数出价会买贵',
      fixRevC, revDev > 0.20 ? '重大' : '一般');
  }
  var seedRng = acqRng(acqHash('acqddseed|' + t.id + '|' + (t.seed || 0)));
  var badness = t.reason === 'loss-exit' ? 1 : t.reason === 'lease-expiry' ? 0.55 : 0.35;
  if (seedRng() < 0.55 * badness + 0.08)
    add('hidden-debt', '有一笔没入账的借款/欠款，交割后要我方接着还', t.askC * (0.03 + seedRng() * 0.05), '重大');
  if (seedRng() < 0.45 * badness + 0.06)
    add('prepaid-liability', '预付卡与团购券未兑付余额不小，老客拿着券来消费要我方买单', t.askC * (0.02 + seedRng() * 0.03));
  /* 法务线：租约违约条款 / 劳动纠纷 */
  if (seedRng() < 0.4 * badness + 0.08) {
    var rentMoC = (t.stores || []).reduce(function (n, s) { return n + (s.rentC || 0); }, 0);
    add('lease-penalty-clause', '租赁合同违约条款苛刻，提前退租或转租要赔两个月租金，房东还有单方解约权', rentMoC * 2);
  }
  if (!has('wage-arrears') && seedRng() < 0.3 * badness + 0.04)
    add('labor-dispute', '有一桩劳动纠纷还没了结，员工在走仲裁', 3000000 * Math.max(1, t.storeCount * 0.6));
  /* 运营线：客流复购 / 员工流失 / 商圈变化 */
  var margin = t.trueRevC > 0 ? t.trueEbitdaC / t.trueRevC : 0;
  if ((t.repEst || 60) < 55 || margin < 0.03)
    add('traffic-weak', '真实客流与复购比转让方说的弱，老客回头率低，接手后要重新养客', t.askC * 0.03);
  if (seedRng() < 0.45 * badness + 0.08) {
    var staffN = (t.stores || []).reduce(function (n, s) { return n + (s.staff || 10); }, 0);
    add('staff-turnover', '员工流失偏高，几个骨干已经在看下家，接手后要补人培训', staffN * 200000);
  }
  if (seedRng() < 0.25 * badness + 0.04)
    add('zone-decline', '商圈客流在往新开的综合体转移，这几家店的位置优势在变弱', t.askC * 0.02);
  /* 每项查实问题都带修复成本估算：租约短约按涨租三成折一年、
   * 店长亲属按补招店长成本折算（基础版口径不动，完整版补估算） */
  findings.forEach(function (f) {
    if (f.key === 'lease-short' && !(f.fixCostC > 0)) f.fixCostC = acqRoundYuanC((t.annualRentC || 0) * 0.3);
    if (f.key === 'mgr-relative' && !(f.fixCostC > 0)) f.fixCostC = 3000000 * Math.max(1, t.storeCount);
  });
  var lines = {};
  ACQ_DD_LINES.forEach(function (ln) {
    var fs = findings.filter(function (f) { return f.line === ln.key; });
    var major = fs.filter(function (f) { return f.severity === '重大'; }).length;
    lines[ln.key] = {
      key: ln.key, label: ln.label,
      grade: major ? '重大风险' : fs.length ? '有瑕疵' : '无重大问题',
      findings: fs,
      fixC: fs.reduce(function (n, f) { return n + (f.fixCostC || 0); }, 0),
    };
  });
  var majorCount = findings.filter(function (f) { return f.severity === '重大'; }).length;
  var fixTotalC = findings.reduce(function (n, f) { return n + (f.fixCostC || 0); }, 0);
  var reserveC = acqRoundYuanC(Math.min(t.askC * ACQ_PARAMS.ddMajorReserveCapRate, t.askC * ACQ_PARAMS.ddMajorReserveRate * majorCount));
  return {
    tier: 'full', day: day, lines: lines, findings: findings,
    overallGrade: majorCount ? '重大风险' : findings.length ? '有瑕疵' : '无重大问题',
    majorCount: majorCount, fixTotalC: fixTotalC, reserveC: reserveC,
    offerCapC: Math.max(acqRoundYuanC(t.askC * 0.1), t.askC - fixTotalC - reserveC),
    confidence: '高',
    verifiedRevC: t.trueRevC || 0, verifiedEbitdaC: t.trueEbitdaC || 0,
    reportedRevC: t.reportedRevC || 0, revDeviationPct: Math.round(revDev * 1000) / 10,
    blindNote: '三线都核过仍可能存在未发现事项，签约前把对赌与尾款留足。',
  };
}
/* 复核批过才生效：查实问题进 ddFindings 压底价，置信升「高」，
 * 重大风险定出价上限并触发对赌加码（签约时落条款）。 */
function acqApplyFullDDReport(deal, day) {
  var rep = deal.ddPendingReport;
  if (!rep) return false;
  day = (typeof day === 'number') ? day : acqDay();
  deal.ddReport = rep;
  deal.ddPendingReport = null;
  deal.ddReviewApprId = null;
  deal.ddFindings = rep.findings.slice();
  deal.ddKnownFixC = rep.fixTotalC;
  deal.ddMajorCount = rep.majorCount;
  deal.ddReserveC = rep.reserveC;
  deal.ddOfferCapC = rep.majorCount ? rep.offerCapC : 0;
  deal.ddEffectiveTier = 'full';
  deal.ddState = '已生效';
  deal.ddNote = '';
  deal.confidence = '高';
  deal.stage = '已尽调';
  var t = acqDealTarget(deal);
  if (t) {
    var rr = acqRefRange(deal);
    if (rr) deal.refRangeC = [rr.loC, rr.hiC];
  }
  acqFeed('「' + (t ? t.name : deal.targetRef) + '」完整版尽调结论生效：' + rep.overallGrade +
    (rep.findings.length ? '，查实 ' + rep.findings.length + ' 项问题、修复成本约 ' + acqMoneyC(rep.fixTotalC) : '，三线没查出大问题') + '。');
  acqEmit('ddDone', { dealId: deal.id, tier: 'full', findings: rep.findings.length, majorCount: rep.majorCount });
  return true;
}
function acqFinishDD(deal, dayOpt) {
  var t = acqDealTarget(deal);
  if (deal.ddTier === 'full') {
    /* 报告先送法务复核，结论暂不生效、查实问题暂不进压价 */
    var day = (typeof dayOpt === 'number') ? dayOpt : (deal.ddDoneDay && acqDay() < deal.ddDoneDay) ? deal.ddDoneDay : acqDay();
    deal.ddPendingReport = t ? acqBuildFullDDReport(deal, t, day) : null;
    deal.ddState = '待法务复核';
    deal.ddReviewReadyDay = day + ACQ_PARAMS.ddLegalDays;
    deal.ddReviewApprId = t ? acqDDApprCreate(deal, t, '报告复核') : null;
    deal.stage = '尽调中';
    var projF = null;
    try { (GAME.state.projects.list || []).forEach(function (p) { if (p && p.id === deal.ddId) projF = p; }); } catch (e) {}
    if (projF) {
      projF.status = '已验收'; projF.tasks.forEach(function (tk) { tk.pr = 100; });
      projF.summary = '完整版报告已出，结论「' + (deal.ddPendingReport ? deal.ddPendingReport.overallGrade : '') + '」，已送法务复核，复核过才算数。';
    }
    if (t) acqFeed('「' + t.name + '」完整版尽调报告到了，已送法务复核，复核过之前先不报价签约。');
    acqEmit('ddReportArrived', { dealId: deal.id, tier: 'full' });
    return deal.ddPendingReport ? deal.ddPendingReport.findings : [];
  }
  deal.stage = '已尽调';
  deal.ddFindings = [];
  if (t) {
    var rng = acqRng(acqHash('acqddfind|' + t.id + '|' + deal.ddId));
    t.issues.forEach(function (iss) {
      if (iss.found) { deal.ddFindings.push(acqFindingOf(iss, t.storeCount)); return; }
      var hit = iss.surface ? true : rng() < ACQ_PARAMS.ddDeepFindRate;
      if (hit) { iss.found = true; deal.ddFindings.push(acqFindingOf(iss, t.storeCount)); }
    });
  }
  deal.ddKnownFixC = deal.ddFindings.reduce(function (n, f) { return n + (f.fixCostC || 0); }, 0);
  deal.ddMajorCount = deal.ddFindings.filter(function (f) { return f.severity === '重大'; }).length;
  deal.ddEffectiveTier = 'basic';
  deal.ddState = '已生效';
  deal.confidence = '中';
  var proj = null;
  try { (GAME.state.projects.list || []).forEach(function (p) { if (p && p.id === deal.ddId) proj = p; }); } catch (e) {}
  if (proj) {
    proj.status = '已验收'; proj.tasks.forEach(function (tk) { tk.pr = 100; });
    proj.summary = deal.ddFindings.length ? ('查出 ' + deal.ddFindings.length + ' 项问题：' + deal.ddFindings.map(function (f) { return f.label; }).join('；')) : '租约、证照、账目与用工都核对过，没有查出问题。';
  }
  acqEmit('ddDone', { dealId: deal.id, findings: deal.ddFindings.length });
  return deal.ddFindings;
}
/* 凭完整版报告要求卖方整改或降价（v2.27）：整改 = 卖方交割前自费
 * 把查实问题结清（修复成本不再压底价，整改期不能签约）；降价 =
 * 卖方按成因让出修复成本的一部分、还价到新价并计一轮。卖方不接
 * 整改时，后续还价让步加码（手里有查实问题，底气足）。 */
function acqDemandRemediation(dealId, mode) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  acqPollLegalDD(deal);
  var t = acqDealTarget(deal);
  if (!t) return { ok: false, reason: '标的已经不在了' };
  if (!deal.ddReport || deal.ddEffectiveTier !== 'full')
    return { ok: false, reason: '先把完整版尽调做完、等法务复核生效，手里有查实问题才好跟卖方开口' };
  if (['已接受', '已签约', '待并店', '已交割', '已破裂', '已放弃'].indexOf(deal.stage) >= 0)
    return { ok: false, reason: '已经谈到签约这一步了，整改降价要在定价前谈' };
  var open = (deal.ddFindings || []).filter(function (f) { return !f.remediated; });
  if (!open.length) return { ok: false, reason: '报告里没有还没处理的问题，不用再要求整改降价' };
  if (mode === 'discount') {
    if ((deal.round || 0) >= acqMaxRounds(deal)) return { ok: false, reason: '还价轮次已经用完，只能接受对方最后一口价或放弃' };
    var share = ACQ_PARAMS.ddDiscountShareRate[t.reason] || 0.5;
    /* v2.43：卖方是对手品牌时，认账让价的痛快程度也看创始人性格 */
    var ddStyle = acqFounderStyle(deal.brandId || t.brandId || null, deal.theirAskC || t.askC, deal.myOfferC || 0, (deal.round || 0) + 1);
    if (ddStyle && ddStyle.concede != null) share = Math.min(0.95, share * (0.7 + 0.6 * ddStyle.concede));
    deal.sellerStyle = ddStyle || acqSellerStyle(deal, t);
    var cutC = acqRoundThousandYuanC(deal.ddKnownFixC * share);
    var newAskC = Math.max(acqSellerBottomC(deal, t), (deal.theirAskC || t.askC) - cutC);
    deal.round = (deal.round || 0) + 1;
    deal.sellerReply = 'counter'; deal.theirAskC = newAskC; deal.agreedC = newAskC;
    deal.stage = '报价待确认';
    deal.replyDeadlineDay = acqDay() + ACQ_PARAMS.negoReplyDays;
    deal.negoLog = deal.negoLog || [];
    deal.negoLog.push({ round: deal.round, who: '对方', amtC: newAskC, day: acqDay(), note: '凭完整版尽调报告要求降价，对方让出 ' + acqMoneyC(cutC) });
    acqState().bids.push({ dealId: deal.id, bidder: 'seller', amtC: newAskC, day: acqDay() });
    acqEmit('offer', { dealId: deal.id, reply: 'counter', round: deal.round });
    return {
      ok: true, dealId: deal.id, mode: 'discount', reply: 'counter', round: deal.round,
      cutC: cutC, counterC: newAskC, replyDeadlineDay: deal.replyDeadlineDay, sellerStyle: deal.sellerStyle || null,
      note: '把完整版报告摆上桌，对方认了查实问题，让价 ' + acqMoneyC(cutC) + '，新价 ' + acqMoneyC(newAskC) + '（第 ' + deal.round + ' 轮）。接受就能签，也可以再谈。',
    };
  }
  /* 整改：卖方接不接按成因与种子定，同一笔交易只问一次 */
  if (deal.ddRemediateAsked) return { ok: false, reason: '整改已经跟卖方谈过了，再谈就是降价或还价' };
  deal.ddRemediateAsked = true;
  var rng = acqRng(acqHash('acqremediate|' + deal.id));
  var acceptRate = ACQ_PARAMS.ddRemediateAcceptRate[t.reason] || 0.5;
  if (rng() < acceptRate) {
    var days = ACQ_PARAMS.ddRemediateDays[0] + Math.floor(rng() * (ACQ_PARAMS.ddRemediateDays[1] - ACQ_PARAMS.ddRemediateDays[0] + 1));
    var fixC = deal.ddKnownFixC || 0;
    open.forEach(function (f) { f.remediated = true; });
    if (deal.ddReport) deal.ddReport.findings.forEach(function (f) { f.remediated = true; });
    deal.ddKnownFixC = 0;
    deal.ddMajorCount = 0;
    deal.ddReserveC = 0;
    deal.ddOfferCapC = 0;
    deal.remediateUntilDay = acqDay() + days;
    deal.negoLog = deal.negoLog || [];
    deal.negoLog.push({ round: deal.round || 0, who: '对方', amtC: deal.theirAskC || t.askC, day: acqDay(), note: '卖方答应交割前自费整改查实问题（约 ' + acqMoneyC(fixC) + '），' + days + ' 天' });
    acqFeed('「' + t.name + '」卖方答应交割前把查实问题整改结清，约 ' + days + ' 天，整改完再签约。');
    return {
      ok: true, dealId: deal.id, mode: 'remediate', reply: 'accepted', fixC: fixC, days: days,
      remediateUntilDay: deal.remediateUntilDay,
      note: '卖方答应交割前自费把查实问题整改结清（约 ' + acqMoneyC(fixC) + '），需要 ' + days + ' 天，' + acqFmtDate(deal.remediateUntilDay) + ' 之前先不签约；价格按原要价谈，问题不再压价。',
    };
  }
  deal.ddConcedeBonus = (deal.ddConcedeBonus || 0) + ACQ_PARAMS.negoDdConcedeBonus;
  deal.negoLog = deal.negoLog || [];
  deal.negoLog.push({ round: deal.round || 0, who: '对方', amtC: deal.theirAskC || t.askC, day: acqDay(), note: '卖方不肯整改，愿意在价格上让步' });
  return {
    ok: true, dealId: deal.id, mode: 'remediate', reply: 'refused',
    note: '卖方不肯自己整改（手头紧/嫌麻烦），但认了报告里的问题，愿意在价格上让步——接下来报价还价时对方会让得更多，也可以直接要求降价。',
  };
}
function acqNewDeal(st, t) {
  st.seq++;
  var deal = {
    id: 'ACQD' + st.seq, targetKind: 'indie', targetRef: t.id, brandId: null, storeIds: [],
    stage: '接洽中', round: 0, myOfferC: 0, theirAskC: t.askC, priceC: 0,
    refRangeC: null, confidence: '低', depositC: 0, exclusiveUntilDay: 0,
    ddId: null, ddTier: null, ddFindings: [], ddKnownFixC: 0,
    ddState: '', ddEffectiveTier: null, ddReport: null, ddPendingReport: null,
    ddMajorCount: 0, ddReserveC: 0, ddOfferCapC: 0, ddNote: '',
    maxRounds: ACQ_PARAMS.negoMaxRounds,
    negoLog: [], replyDeadlineDay: 0, rivalBid: null, sellerBottomC: 0,
    terms: { depositPct: 0, exclusiveDays: ACQ_PARAMS.exclusiveDays, payPlan: 'full', downPct: 0, downC: 0, tailC: 0, periods: 0, schedule: [], earnout: null },
    ledger: [], createdDay: acqDay(), closedDay: 0, outcome: '',
    taxReserveC: 0, refundC: 0,
  };
  var rr = acqRefRange(t);
  if (rr) { deal.refRangeC = [rr.loC, rr.hiC]; deal.confidence = rr.confidence; }
  st.deals.push(deal);
  return deal;
}

/* ================= 谈判风格（v2.43：消费对手创始人性格） =================
 * 卖方/买方是对手品牌时，谈判桌对面坐的是那位创始人：强硬的让步
 * 慢、底线高，务实的让得干脆，保守的磨蹭，激进的想快点定下来。
 * 让步多少、底线多高直接读 rivals 的 rivalNegotiateConcession /
 * rivalFounderData（只读引用，不改对手的账），本域只把结果接进
 * 还价与界面文案。独立标的卖方不是对手创始人，不编造性格：风格
 * 按卖店成因说（成因本就决定让步节奏，再叠一层性格是双计），
 * 数值与以前一模一样。对手不在场（未加载竞争域）时同样回退旧数。 */
var ACQ_SELLER_STYLE = {
  'loss-exit':    { trait: '急着脱手', concedeLabel: '让价干脆，先把店出手再说', line: '价钱好商量，别拖太久' },
  'lease-expiry': { trait: '卡在租约上', concedeLabel: '有来有往，谈得拢就签', line: '续租谈不拢，店只能转出去' },
  'owner-exit':   { trait: '不缺钱', concedeLabel: '咬得紧，轻易不让价', line: '不急着卖，价钱到了再说' },
};
/* 对手创始人的谈判风格；askC/offerC 为分，带上时顺带算对方这轮
 * 会还到多少、底线在哪（rivalCounterC/rivalBottomC，单位分）。
 * concede 为让步意愿 0–1（由对方底线反推，与 rivals 同一口径）。 */
function acqFounderStyle(brandId, askC, offerC, round) {
  if (!brandId) return null;
  try {
    if (typeof rivalFounderData !== 'function') return null;
    var f = rivalFounderData(brandId);
    if (!f) return null;
    var out = {
      brandId: brandId, founderName: f.name || '', trait: f.trait || '',
      concedeLabel: f.concedeLabel || '', line: f.line || '',
      concede: null, rivalCounterC: null, rivalBottomC: null, text: '',
      styleText: (f.name ? f.name + '（' + f.trait + '）' : '对方老板') +
        '谈判风格：' + f.concedeLabel + (f.line ? '——「' + f.line + '」' : ''),
    };
    if (typeof rivalNegotiateConcession === 'function' && askC > 0) {
      var nc = rivalNegotiateConcession(brandId, askC / 100, (offerC || 0) / 100, round || 1);
      if (nc) {
        out.rivalCounterC = Math.round(nc.counter * 100);
        out.rivalBottomC = Math.round(nc.bottom * 100);
        out.text = nc.text || '';
        out.concede = acqClamp((1 - nc.bottom / (askC / 100)) / 0.28, 0, 1);
      }
    }
    return out;
  } catch (e) { return null; }
}
/* 一笔交易的卖方风格：对手品牌读创始人性格，独立标的按成因说。 */
function acqSellerStyle(deal, t) {
  var brandId = (deal && deal.brandId) || (t && t.brandId) || null;
  var fs = acqFounderStyle(brandId, t ? t.askC : 0, deal ? deal.myOfferC : 0, deal ? deal.round : 1);
  if (fs) return fs;
  var s = t && ACQ_SELLER_STYLE[t.reason];
  if (!s) return null;
  return {
    brandId: null, founderName: '', trait: s.trait, concedeLabel: s.concedeLabel, line: s.line,
    concede: null, rivalCounterC: null, rivalBottomC: null, text: '',
    styleText: '卖方谈判风格：' + s.concedeLabel + '——「' + s.line + '」',
  };
}

/* ================= 多轮还价（§6.1/§6.2，v2.25 做实） =================
 * 卖方底价 = 要价 − 已查实问题修复成本（尽调筹码直接压底价）；
 * 卖方底线 = 底价 × 成因系数（亏损急售最低、转行不缺钱最高），
 * 还价从要价出发逐轮向底线让步，永远不破底线。我方报价达到
 * 底价九成对方直接点头（与一期口径一致）；报到对方当前要价或
 * 以上按对方要价成交，不让玩家多付自己喊高的部分。报价低于
 * 底价七成五视为没诚意，当场谈崩。 */
function acqSellerFloorC(deal, t) {
  /* 查实修复成本压底价；完整版查出重大风险再压一截风险预留（v2.27）。
   * 底价下限为要价一成（问题再多卖方也不会白送）。 */
  return Math.max(acqRoundYuanC(t.askC * 0.1), t.askC - (deal.ddKnownFixC || 0) - (deal.ddReserveC || 0));
}
function acqSellerBottomC(deal, t) {
  var rate = ACQ_PARAMS.negoBottomRate[t.reason] || 0.85;
  var bottomC = acqRoundYuanC(acqSellerFloorC(deal, t) * rate);
  /* v2.43：卖方是对手品牌时，底线由创始人性格定——强硬的底线高、
   * 务实的底线低；钳在底价七成八到九成之间，与直接点头的价位
   * 不打架。独立标的没有创始人性格，底线照旧。 */
  var fs = acqFounderStyle((deal && deal.brandId) || (t && t.brandId) || null, t.askC, 0, 1);
  if (fs && fs.rivalBottomC != null) {
    var floorC = acqSellerFloorC(deal, t);
    bottomC = acqClamp(fs.rivalBottomC, Math.round(floorC * 0.78), Math.round(floorC * ACQ_PARAMS.acceptBand));
  }
  return bottomC;
}
function acqBreakDeal(st, deal, t, outcome, day) {
  day = (typeof day === 'number' ? day : acqDay());
  deal.stage = '已破裂'; deal.closedDay = day; deal.outcome = outcome; deal.replyDeadlineDay = 0;
  if (t && acqIsBrandDeal(deal)) {
    /* 品牌整体谈崩：对方股东收回意向，冷却期内不再接洽；有竞价者
     * 截胡则对方转头跟竞价者谈（品牌不消失，我方这笔落空）。 */
    st.brandCoolUntil = st.brandCoolUntil || {};
    st.brandCoolUntil[deal.brandId] = day + ACQ_PARAMS.brandCoolDays;
    deal.outcome = outcome + (deal.rivalBid && deal.rivalBid.amtC > 0
      ? '；' + deal.rivalBid.name + '顺势接手谈判，我方这笔整体收购落空'
      : '；对方股东收回出售意向，' + ACQ_PARAMS.brandCoolDays + ' 天内不再接洽');
    acqFeed('整体收购「' + t.name + '」谈崩了，对方 ' + ACQ_PARAMS.brandCoolDays + ' 天内不再接洽。');
  } else if (t) {
    t.breakCount = (t.breakCount || 0) + 1;
    if (deal.rivalBid && deal.rivalBid.amtC > 0) {
      /* 有对手在竞价时谈崩，对手直接把标的买走（§6.2 截胡） */
      st.market = st.market.filter(function (x) { return x.id !== t.id; });
      delete st.watch[t.id];
      deal.outcome = outcome + '；' + deal.rivalBid.name + ' 顺势把这家店买走了';
      acqFeed('「' + t.name + '」被' + deal.rivalBid.name + '买走了，我方这笔收购就此落空。');
    } else if (t.breakCount >= 2) {
      st.market = st.market.filter(function (x) { return x.id !== t.id; });
      delete st.watch[t.id];
      deal.outcome = outcome + '；谈崩两次，老板把店撤下不卖了';
      acqFeed('「' + t.name + '」的老板把转让撤了下来，这家店暂时不卖了。');
    } else {
      t.coolUntilDay = day + ACQ_PARAMS.negoCoolDays;
      acqFeed('「' + t.name + '」这笔收购谈崩了，对方 ' + ACQ_PARAMS.negoCoolDays + ' 天内不再接洽。');
    }
  }
  acqEmit('break', { dealId: deal.id, outcome: deal.outcome });
  return deal;
}
/* 竞价入场（§6.2）：第 3 轮起种子判定，现金最宽裕的对手出价；
 * 对手不在场（未加载竞争域）则不竞价，不编造买家。 */
function acqRivalBidMaybe(st, deal, t, offerC, round) {
  /* 品牌整体至多 3 轮，第 2 轮起就可能有人截胡；独立标的第 3 轮起 */
  var fromRound = acqIsBrandDeal(deal) ? 2 : ACQ_PARAMS.rivalBidFromRound;
  if (round < fromRound || deal.rivalBid) return null;
  var brands = null;
  try { if (typeof rivalState === 'function') brands = rivalState().brands; } catch (e) {}
  if (!brands) { try { brands = GAME.state.rivals && GAME.state.rivals.brands; } catch (e) {} }
  if (!Array.isArray(brands) || !brands.length) return null;
  var rng = acqRng(acqHash('acqrival|' + deal.id + '|' + round));
  if (rng() >= ACQ_PARAMS.rivalBidChance) return null;
  var best = null;
  brands.forEach(function (b) {
    if (!b || b.exited) return;
    if (deal.brandId && b.id === deal.brandId) return; // 卖方自己不竞价
    if (!best || (b.cash || 0) > (best.cash || 0)) best = b;
  });
  if (!best) return null;
  var prem = ACQ_PARAMS.rivalBidPremium[0] + rng() * (ACQ_PARAMS.rivalBidPremium[1] - ACQ_PARAMS.rivalBidPremium[0]);
  var amtC = Math.min(t.askC, acqRoundThousandYuanC(Math.max(offerC, acqSellerBottomC(deal, t)) * prem));
  if (amtC <= offerC) return null;
  deal.rivalBid = { name: best.name || '对手', brandId: best.id || '', amtC: amtC, day: acqDay(), round: round };
  st.bids.push({ dealId: deal.id, bidder: best.id || best.name, amtC: amtC, day: acqDay() });
  acqFeed(best.name + '也看上了「' + t.name + '」，已经出价 ' + acqMoneyC(amtC) + '。');
  return deal.rivalBid;
}
function acqMakeOffer(targetId, offerC, opts) {
  opts = opts || {};
  var st = acqState();
  /* 入口兼容：市场标的 id / 交易 id / rival:品牌id（品牌整体先建交易） */
  var deal = acqDealById(targetId);
  var t = deal ? acqDealTarget(deal) : acqTargetById(targetId);
  if (!t && typeof targetId === 'string' && targetId.indexOf('rival:') === 0) {
    var started = acqStartBrandDeal(targetId.slice(6));
    if (!started.ok) return started;
    deal = acqDealById(started.dealId);
    t = acqDealTarget(deal);
  }
  if (!t) return { ok: false, reason: '这个标的已经下架了' };
  if (t.coolUntilDay && acqDay() < t.coolUntilDay) return { ok: false, reason: '上回谈崩了，对方还在气头上，' + acqFmtDate(t.coolUntilDay) + ' 之前不接洽' };
  offerC = acqRoundYuanC(offerC);
  if (offerC <= 0) return { ok: false, reason: '报价不对' };
  if (!deal) deal = acqOpenDealFor(t.id);
  if (deal) acqPollLegalDD(deal);
  if (!deal) {
    if (st.deals.filter(function (d) { return ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(d.stage) >= 0; }).length >= ACQ_PARAMS.maxOpenDeals)
      return { ok: false, reason: '手头同时谈的交易太多，先收尾一笔再接新的' };
    deal = acqNewDeal(st, t);
  }
  if (deal.stage === '尽调中') return { ok: false, reason: deal.ddState === '法务审批中' ? '完整版尽调还在法务合规中心等批，批下来查完再报价'
    : deal.ddState === '待法务复核' ? '完整版尽调报告法务正在复核，结论生效后再报价'
    : '尽职调查还没出结论，等报告回来再报价' };
  /* 重大风险出价上限（v2.27）：报过上限要先确认是明知风险还要抢 */
  if (deal.ddOfferCapC > 0 && offerC > deal.ddOfferCapC && !opts.confirmOverCap)
    return { ok: false, overCap: true, offerCapC: deal.ddOfferCapC,
      reason: '完整版尽调查出重大风险，我方出价上限已下调到 ' + acqMoneyC(deal.ddOfferCapC) +
        '（要价扣查实修复成本与风险预留）。报 ' + acqMoneyC(offerC) + ' 是明知风险还要抢，确认后再报。' };
  if (deal.stage === '已签约' || deal.stage === '待并店') return { ok: false, reason: '这笔交易已经签约了' };
  if (deal.stage === '已接受') return { ok: false, reason: '成交价已经定下来了，接下来是签约付定金' };
  if (deal.stage === '报价待确认' && deal.sellerReply === 'accepted') return { ok: false, reason: '对方已经点头了，确认成交价就能签约；想改价先放弃这笔再谈' };
  if (deal.stage === '报价待确认' && deal.sellerReply === 'counter') {
    if ((deal.round || 0) >= acqMaxRounds(deal)) return { ok: false, reason: '对方把话说死了，这是最后一口价：接受 ' + acqMoneyC(deal.theirAskC) + ' 就签，不接受就只能放弃' };
    if (offerC <= (deal.myOfferC || 0)) return { ok: false, reason: '这一轮的报价比上一轮还低，对方不会接；要么加价，要么接受对方的还价' };
  }
  var round = (deal.round || 0) + 1;
  deal.round = round; deal.myOfferC = offerC;
  deal.negoLog = deal.negoLog || [];
  var rr = acqRefRange(t);
  if (rr) { deal.refRangeC = [rr.loC, rr.hiC]; deal.confidence = rr.confidence; }
  var floorC = acqSellerFloorC(deal, t);
  var bottomC = acqSellerBottomC(deal, t);
  deal.sellerFloorC = floorC; deal.sellerBottomC = bottomC;
  /* v2.43：对方谈判风格随交易留痕，界面与回话都读这一份 */
  var style = acqFounderStyle(deal.brandId || t.brandId || null, deal.theirAskC, offerC, round);
  deal.sellerStyle = style || acqSellerStyle(deal, t);
  st.bids.push({ dealId: deal.id, bidder: 'player', amtC: offerC, day: acqDay() });
  deal.negoLog.push({ round: round, who: '我方', amtC: offerC, day: acqDay(), note: '第 ' + round + ' 轮报价' });
  if (offerC < Math.round(floorC * ACQ_PARAMS.rejectBand)) {
    deal.sellerReply = 'rejected';
    acqBreakDeal(st, deal, t, '报价太低，对方觉得没诚意，不再谈');
    return { ok: true, dealId: deal.id, reply: 'rejected', round: round, sellerStyle: deal.sellerStyle || null, note: '对方觉得这个价没有诚意，谈崩了。' + (acqTargetById(t.id) ? ACQ_PARAMS.negoCoolDays + ' 天内对方不再接洽。' : '') };
  }
  if (offerC >= deal.theirAskC || offerC >= Math.round(floorC * ACQ_PARAMS.acceptBand)) {
    var agreedC = offerC >= deal.theirAskC ? deal.theirAskC : offerC;
    deal.sellerReply = 'accepted'; deal.agreedC = agreedC; deal.stage = '报价待确认'; deal.replyDeadlineDay = 0;
    deal.negoLog.push({ round: round, who: '对方', amtC: agreedC, day: acqDay(), note: '对方点头，这个价可以签' });
    acqEmit('offer', { dealId: deal.id, reply: 'accepted', round: round });
    return { ok: true, dealId: deal.id, reply: 'accepted', round: round, agreedC: agreedC, sellerStyle: deal.sellerStyle || null, note: '对方点了头，' + acqMoneyC(agreedC) + ' 可以签' };
  }
  /* 对方还价：从当前要价向底线让步一截，轮次越后让得越少。
   * v2.43：卖方是对手品牌时，创始人性格真实进让步——对方这轮
   * 会还到多少先按其性格算一遍（强硬还得高、务实还得低），与
   * 成因让步取中，底线已在 acqSellerBottomC 里按性格定过。 */
  var concede = (ACQ_PARAMS.negoConcedeRate[t.reason] || 0.35) * Math.pow(ACQ_PARAMS.negoConcedeDecay, round - 1);
  if (acqIsBrandDeal(deal)) concede *= ACQ_PARAMS.brandConcedeRate; // 品牌股东阻力，让步慢两成
  if ((deal.ddKnownFixC || 0) > 0) concede += ACQ_PARAMS.negoDdConcedeBonus;
  if (deal.ddConcedeBonus) concede += deal.ddConcedeBonus; // 卖方不肯整改，价格上多让一截
  var counterC = deal.theirAskC - (deal.theirAskC - Math.max(offerC, bottomC)) * concede;
  if (style && style.rivalCounterC != null) counterC = (counterC + style.rivalCounterC) / 2;
  counterC = Math.max(bottomC, acqRoundThousandYuanC(counterC));
  var rival = acqRivalBidMaybe(st, deal, t, offerC, round);
  if (deal.rivalBid && deal.rivalBid.amtC > counterC) counterC = Math.min(t.askC, deal.rivalBid.amtC);
  if (counterC <= offerC) { /* 让步后已经贴到我方报价，对方干脆点头 */
    deal.sellerReply = 'accepted'; deal.agreedC = offerC; deal.stage = '报价待确认'; deal.replyDeadlineDay = 0;
    deal.negoLog.push({ round: round, who: '对方', amtC: offerC, day: acqDay(), note: '对方想了想，按我方报价成交' });
    acqEmit('offer', { dealId: deal.id, reply: 'accepted', round: round });
    return { ok: true, dealId: deal.id, reply: 'accepted', round: round, agreedC: offerC, sellerStyle: deal.sellerStyle || null, note: '对方想了想，按我方报价 ' + acqMoneyC(offerC) + ' 成交' };
  }
  deal.sellerReply = 'counter'; deal.theirAskC = counterC; deal.agreedC = counterC; deal.stage = '报价待确认';
  deal.replyDeadlineDay = acqDay() + ACQ_PARAMS.negoReplyDays;
  st.bids.push({ dealId: deal.id, bidder: 'seller', amtC: counterC, day: acqDay() });
  var finalRound = round >= acqMaxRounds(deal);
  deal.negoLog.push({ round: round, who: '对方', amtC: counterC, day: acqDay(), note: (finalRound ? '对方最后一口价' : '对方还价') + (style ? '（' + (style.founderName || '对方') + '，' + style.trait + '，' + style.concedeLabel + '）' : '') });
  acqEmit('offer', { dealId: deal.id, reply: 'counter', round: round });
  var note = (style && style.text ? style.text + '，' : '') + '对方还价到 ' + acqMoneyC(counterC) + '（第 ' + round + ' 轮）';
  if (rival) note += '；' + rival.name + '也入场出价 ' + acqMoneyC(rival.amtC) + '，对方咬住不肯再降';
  else if (deal.rivalBid) note += '；' + deal.rivalBid.name + '的出价 ' + acqMoneyC(deal.rivalBid.amtC) + ' 还在桌上';
  note += finalRound ? '。这是最后一口价，' + acqFmtDate(deal.replyDeadlineDay) + ' 前接受就能签，过期谈崩。'
    : '。接受这个价就能签，也可以再加一轮（最多 ' + acqMaxRounds(deal) + ' 轮），' + acqFmtDate(deal.replyDeadlineDay) + ' 前要答复。';
  return { ok: true, dealId: deal.id, reply: 'counter', round: round, counterC: counterC, rivalBid: deal.rivalBid || null, replyDeadlineDay: deal.replyDeadlineDay, sellerStyle: deal.sellerStyle || null, note: note };
}
function acqCounterOffer(dealId, offerC, opts) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  return acqMakeOffer(deal.id, offerC, opts);
}
function acqAcceptDeal(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  if (deal.stage !== '报价待确认') return { ok: false, reason: '现在还不到确认成交这一步' };
  deal.priceC = deal.agreedC || deal.myOfferC;
  deal.taxReserveC = Math.round(deal.priceC * ACQ_PARAMS.taxReserveRate / 100) * 100;
  deal.stage = '已接受'; deal.replyDeadlineDay = 0;
  acqEmit('accept', { dealId: deal.id, priceC: deal.priceC });
  return { ok: true, dealId: deal.id, priceC: deal.priceC };
}
/* 签约条款（§6.3）：定金 5%–10% 换排他期；付款可一次付清，或首付
 * 40%–70%（定金计入首付、交割时补足）+ 余款分期；对赌必须留尾款，
 * 所以只能跟分期一起签。条款在签约时定死，之后不改。 */
function acqSignDeal(dealId, opts) {
  opts = opts || {};
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  acqPollLegalDD(deal);
  if (deal.stage !== '已接受') return { ok: false, reason: '先确认成交价，再签约付定金' };
  if (deal.remediateUntilDay && acqDay() < deal.remediateUntilDay)
    return { ok: false, reason: '卖方还在整改查实问题，' + acqFmtDate(deal.remediateUntilDay) + ' 整改完再签约' };
  var payPlan = opts.payPlan === 'installment' ? 'installment' : 'full';
  var wantEarnout = !!opts.earnout;
  if (wantEarnout && payPlan !== 'installment') return { ok: false, reason: '对赌要留一截尾款到观察期满再结，一次付清就没法对赌了；改成分期付款再签' };
  var pct = acqClamp(Math.round(opts.depositPct || ACQ_PARAMS.depositPctDefault), ACQ_PARAMS.depositPctMin, ACQ_PARAMS.depositPctMax);
  var depositC = acqRoundYuanC(deal.priceC * pct / 100);
  var downPct = 0, downC = deal.priceC, tailC = 0, periods = 0;
  if (payPlan === 'installment') {
    downPct = acqClamp(Math.round(opts.downPct || ACQ_PARAMS.downPctDefault), ACQ_PARAMS.downPctMin, ACQ_PARAMS.downPctMax);
    periods = acqClamp(Math.round(opts.periods || ACQ_PARAMS.instPeriodsDefault), ACQ_PARAMS.instPeriodsMin, ACQ_PARAMS.instPeriodsMax);
    downC = acqRoundYuanC(deal.priceC * downPct / 100);
    tailC = deal.priceC - downC;
    if (tailC <= 0) return { ok: false, reason: '首付已经覆盖全部对价，不用分期了' };
  }
  /* 品牌整体覆盖闸门（v2.27）：交割时要付的首付（一次付清为全价）
   * 必须被公司现金 + 已申请并购贷覆盖，覆盖不足不能签约——先去
   * 申请并购贷款（最多贷成交价一半）或改分期降首付。 */
  if (acqIsBrandDeal(deal)) {
    var loanC = deal.loan ? (deal.loan.amountC || 0) : 0;
    var coverC = acqCashYuan() * 100 + loanC;
    if (coverC < downC)
      return { ok: false, reason: '整体收购交割要付 ' + acqMoneyC(downC) + '，公司现金加已申请并购贷一共 ' +
        acqMoneyC(coverC) + '，还差 ' + acqMoneyC(downC - coverC) + '，覆盖不足不能签约。先申请并购贷款（最多贷成交价一半）或改成分期降首付。' };
  }
  var pay = acqCompanyPayC(depositC, '收购定金：' + deal.id, deal.id);
  if (!pay.ok) return pay; // 钱不够：mut 层拒绝，签约不成立（§7）
  deal.depositC = depositC;
  deal.terms = deal.terms || {};
  deal.terms.depositPct = pct;
  deal.terms.payPlan = payPlan; deal.terms.downPct = downPct; deal.terms.downC = downC;
  deal.terms.tailC = tailC; deal.terms.periods = periods;
  deal.terms.schedule = [];
  if (payPlan === 'installment') {
    var eachC = acqRoundYuanC(tailC / periods), leftC = tailC;
    for (var i = 1; i <= periods; i++) {
      var amtC = i === periods ? leftC : eachC;
      leftC -= amtC;
      deal.terms.schedule.push({ n: i, amtC: amtC, origAmtC: amtC, dueDay: 0, paidDay: 0, status: '待交割', penaltyC: 0, creditRecorded: false, sueRecorded: false });
    }
  }
  deal.terms.earnout = wantEarnout ? {
    status: '待交割', days: 0, baselineRevC: 0, actualRevC: 0, deductC: 0,
    bonusC: 0, bonusPendingC: 0, settleDay: 0, settledDay: 0, storeIds: [], revSnapshot: {}, note: '',
    /* 完整版查出重大风险：对赌加码（承诺比例与观察期，v2.27） */
    promiseRate: deal.ddMajorCount > 0 ? ACQ_PARAMS.ddMajorEarnoutPromiseRate : ACQ_PARAMS.earnoutPromiseRate,
    majorBoost: deal.ddMajorCount > 0,
  } : null;
  deal.exclusiveUntilDay = acqDay() + (deal.terms.exclusiveDays || ACQ_PARAMS.exclusiveDays);
  deal.closeDueDay = acqDay() + ACQ_PARAMS.closeDueDays;
  deal.stage = '已签约';
  acqDealLedger(deal, 'deposit', depositC, '定金 ' + pct + '%（买方毁约不退、卖方毁约双倍返还）');
  try {
    if (typeof histRecord === 'function') {
      var _t = acqDealTarget(deal);
      histRecord('收购', '签约收购' + ((_t && _t.name) || '一家门店'),
        '成交价 ' + acqMoneyC(deal.priceC) + '，定金 ' + acqMoneyC(depositC) + ' 已付，'
          + (payPlan === 'installment' ? '首付 ' + acqMoneyC(downC) + '、余款分 ' + periods + ' 期' : '交割时一次付清'),
        -Math.round(depositC / 100));
    }
  } catch (e) {}
  acqEmit('sign', { dealId: deal.id, depositC: depositC });
  return { ok: true, dealId: deal.id, depositC: depositC, exclusiveUntilDay: deal.exclusiveUntilDay, payPlan: payPlan, downC: downC, tailC: tailC, periods: periods, earnout: wantEarnout };
}
function acqWalkAway(dealId) {
  var st = acqState();
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  if (['已交割', '已破裂', '已放弃'].indexOf(deal.stage) >= 0) return { ok: false, reason: '这笔交易已经结束了' };
  var forfeitC = 0;
  if (deal.stage === '已签约' || deal.stage === '待并店') { forfeitC = deal.depositC || 0; deal.depositForfeitC = forfeitC; } // §6.3 定金罚则：买方毁约不退
  var t = acqDealTarget(deal);
  deal.stage = '已放弃'; deal.closedDay = acqDay(); deal.replyDeadlineDay = 0;
  if (acqIsBrandDeal(deal)) {
    st.brandCoolUntil = st.brandCoolUntil || {};
    st.brandCoolUntil[deal.brandId] = acqDay() + ACQ_PARAMS.brandCoolDays;
  }
  deal.outcome = forfeitC ? '签约后放弃，定金按约不退' : '未签约放弃，尽调费不退';
  if (!forfeitC && t && deal.rivalBid && deal.rivalBid.amtC > 0) {
    st.market = st.market.filter(function (x) { return x.id !== t.id; });
    delete st.watch[t.id];
    deal.outcome += '；' + deal.rivalBid.name + '顺势把这家店买走了';
    acqFeed('我方放弃了「' + t.name + '」，' + deal.rivalBid.name + '顺势把这家店买走了。');
  }
  acqEmit('walkAway', { dealId: deal.id, forfeitC: forfeitC });
  return { ok: true, dealId: deal.id, forfeitC: forfeitC };
}
function acqReserved(what) { return { ok: false, reserved: true, reason: what + '这条线还没开，先把手头的交易谈完' }; }

/* ================= 分期尾款（§6.3，v2.25 做实） ================= */
function acqSchedule(deal) { return (deal.terms && Array.isArray(deal.terms.schedule)) ? deal.terms.schedule : []; }
function acqUnpaidTailC(deal) {
  return acqSchedule(deal).reduce(function (n, s) { return n + ((s.status === '待付' || s.status === '逾期') ? s.amtC : 0); }, 0);
}
function acqInstPenaltyC(deal, inst, day) {
  if (!inst.dueDay || day <= inst.dueDay || inst.amtC <= 0) return 0;
  var overdue = day - inst.dueDay;
  var sue = ACQ_PARAMS.overdueSueDays;
  var weighted = Math.min(overdue, sue) + 2 * Math.max(0, overdue - sue); // 起诉后超期部分罚息翻倍
  var pen = Math.round(deal.priceC * ACQ_PARAMS.overduePenaltyRate * weighted / 100) * 100;
  return Math.min(pen, acqRoundYuanC(inst.origAmtC * ACQ_PARAMS.overduePenaltyCapRate));
}
function acqPayInst(deal, inst, day, auto) {
  var penaltyC = acqInstPenaltyC(deal, inst, day);
  var totalC = inst.amtC + penaltyC;
  var t = acqTargetById(deal.targetRef);
  var name = deal.targetName || (t ? t.name : deal.targetRef);
  var pay = acqCompanyPayC(totalC, '收购尾款第 ' + inst.n + ' 期：' + name, deal.id);
  if (!pay.ok) {
    if (day > inst.dueDay && inst.status !== '已付') {
      inst.status = '逾期';
      if (!inst.creditRecorded) {
        inst.creditRecorded = true;
        acqCreditRecord('收购尾款逾期', deal, totalC / 100, '不良', '「' + name + '」尾款第 ' + inst.n + ' 期到期未付');
        acqFeed('「' + name + '」的尾款第 ' + inst.n + ' 期到期了，公司账户余额不足没付出去，卖方已经来催，逾期罚息按天在走。');
      }
      if (day - inst.dueDay > ACQ_PARAMS.overdueSueDays && !inst.sueRecorded) {
        inst.sueRecorded = true;
        acqCreditRecord('收购尾款逾期被起诉', deal, totalC / 100, '严重', '「' + name + '」尾款第 ' + inst.n + ' 期逾期超过 ' + ACQ_PARAMS.overdueSueDays + ' 天，卖方起诉追讨');
        acqFeed('「' + name + '」的卖方把尾款欠款告到了法院，之后的罚息翻倍，尽快把钱补上。');
      }
    }
    return { ok: false, reason: pay.reason, penaltyC: penaltyC, totalC: totalC };
  }
  inst.status = '已付'; inst.paidDay = day; inst.penaltyC = penaltyC;
  acqDealLedger(deal, 'installment', inst.amtC, '尾款第 ' + inst.n + ' 期' + (auto ? '（到期自动扣款）' : ''), day);
  if (penaltyC > 0) acqDealLedger(deal, 'penalty', penaltyC, '尾款第 ' + inst.n + ' 期逾期罚息', day);
  if (auto) acqFeed('「' + name + '」尾款第 ' + inst.n + ' 期 ' + acqMoneyC(totalC) + ' 已到期自动付清' + (penaltyC > 0 ? '（含逾期罚息 ' + acqMoneyC(penaltyC) + '）' : '') + '。');
  acqEmit('installment', { dealId: deal.id, n: inst.n, amtC: inst.amtC, penaltyC: penaltyC });
  return { ok: true, dealId: deal.id, n: inst.n, amtC: inst.amtC, penaltyC: penaltyC, totalC: totalC };
}
function acqPayInstallment(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  var inst = null;
  acqSchedule(deal).forEach(function (s) { if (!inst && (s.status === '待付' || s.status === '逾期')) inst = s; });
  if (!inst) return { ok: false, reason: deal.terms && deal.terms.payPlan === 'installment' ? '尾款已经全部付清了' : '这笔交易没有分期尾款' };
  return acqPayInst(deal, inst, acqDay(), false);
}

/* ================= 对赌结算（§6.3，v2.25 做实） ================= */
function acqEarnoutActualC(deal) {
  var eo = deal.terms && deal.terms.earnout;
  if (!eo || !eo.storeIds || !eo.storeIds.length) return (eo && eo.actualRevC) || 0;
  var list = [];
  try { list = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var totalYuan = 0, seen = 0;
  eo.storeIds.forEach(function (sid) {
    var s = null;
    list.forEach(function (x) { if (String(x.id) === String(sid)) s = x; });
    if (s) { seen++; totalYuan += Math.max(0, (s.revTotal || 0) - ((eo.revSnapshot || {})[sid] || 0)); }
  });
  /* 店被关掉/移出后读不到累计营收：保留上次记下的实际数，不清零 */
  if (seen === 0) return eo.actualRevC || 0;
  return Math.round(totalYuan * 100);
}
function acqEarnoutPreview(deal) {
  var eo = deal.terms && deal.terms.earnout;
  if (!eo) return null;
  var actualC = eo.status === '观察中' ? acqEarnoutActualC(deal) : (eo.actualRevC || 0);
  return {
    status: eo.status, days: eo.days, settleDay: eo.settleDay,
    baselineRevC: eo.baselineRevC, actualRevC: actualC,
    ratio: eo.baselineRevC > 0 ? Math.round(actualC / eo.baselineRevC * 1000) / 1000 : 0,
    deductC: eo.deductC || 0, bonusC: eo.bonusC || 0, bonusPendingC: eo.bonusPendingC || 0, note: eo.note || '',
  };
}
function acqSettleEarnout(deal, day, auto) {
  var eo = deal.terms && deal.terms.earnout;
  if (!eo) return { ok: false, reason: '这笔交易没有对赌条款' };
  if (eo.status !== '观察中') return { ok: false, reason: '对赌' + (eo.status === '已结算' ? '已经结算过了' : eo.status === '已作废' ? '已经作废' : '还没开始观察') };
  if (day < eo.settleDay) return { ok: false, reason: '观察期还没满，' + acqFmtDate(eo.settleDay) + ' 才结算', preview: acqEarnoutPreview(deal) };
  var actualC = acqEarnoutActualC(deal);
  eo.actualRevC = actualC;
  var ratio = eo.baselineRevC > 0 ? actualC / eo.baselineRevC : 1;
  var name = deal.targetName || deal.targetRef;
  eo.status = '已结算'; eo.settledDay = day;
  if (ratio < 1) {
    var deductC = Math.min(acqUnpaidTailC(deal), acqRoundYuanC((deal.terms.tailC || 0) * (1 - ratio)));
    var leftC = deductC, sched = acqSchedule(deal);
    for (var i = sched.length - 1; i >= 0 && leftC > 0; i--) {
      var inst = sched[i];
      if (inst.status !== '待付' && inst.status !== '逾期') continue;
      var cut = Math.min(inst.amtC, leftC);
      inst.amtC -= cut; leftC -= cut;
      if (inst.amtC <= 0) { inst.amtC = 0; inst.status = '已扣减'; }
    }
    eo.deductC = deductC;
    if (deductC > 0) acqDealLedger(deal, 'earnoutDeduct', deductC, '对赌未达标扣减尾款（达成率 ' + Math.round(ratio * 100) + '%）', day);
    eo.note = '观察期营收 ' + acqMoneyC(actualC) + '，没到承诺的 ' + acqMoneyC(eo.baselineRevC) + '，按约扣减尾款 ' + acqMoneyC(deductC);
    acqFeed('「' + name + '」对赌结算：观察期营收没到承诺数，尾款按约扣减 ' + acqMoneyC(deductC) + '。');
  } else if (ratio >= ACQ_PARAMS.earnoutBonusTrigger) {
    var bonusC = Math.min(acqRoundYuanC(deal.priceC * ACQ_PARAMS.earnoutBonusCapRate), acqRoundYuanC((actualC - eo.baselineRevC) * ACQ_PARAMS.earnoutBonusRate));
    eo.bonusC = bonusC;
    var pay = bonusC > 0 ? acqCompanyPayC(bonusC, '收购对赌超额奖励：' + name, deal.id) : { ok: true };
    if (pay.ok && bonusC > 0) { acqDealLedger(deal, 'earnoutBonus', bonusC, '对赌超额奖励（达成率 ' + Math.round(ratio * 100) + '%）', day); eo.bonusPendingC = 0; }
    else eo.bonusPendingC = bonusC;
    eo.note = '观察期营收 ' + acqMoneyC(actualC) + '，超过承诺的 ' + acqMoneyC(eo.baselineRevC) + '，尾款照付，另付超额奖励 ' + acqMoneyC(bonusC) + (eo.bonusPendingC ? '（账户余额不足，待补付）' : '');
    acqFeed('「' + name + '」对赌结算：观察期营收超了承诺数，尾款照付，另付卖方超额奖励 ' + acqMoneyC(bonusC) + '。');
  } else {
    eo.note = '观察期营收 ' + acqMoneyC(actualC) + '，达到承诺的 ' + acqMoneyC(eo.baselineRevC) + '，尾款照付';
    acqFeed('「' + name + '」对赌结算：观察期营收达到承诺数，尾款照付。');
  }
  acqEmit('earnout', { dealId: deal.id, ratio: ratio, deductC: eo.deductC || 0, bonusC: eo.bonusC || 0 });
  return { ok: true, dealId: deal.id, ratio: Math.round(ratio * 1000) / 1000, actualRevC: actualC, baselineRevC: eo.baselineRevC, deductC: eo.deductC || 0, bonusC: eo.bonusC || 0, bonusPendingC: eo.bonusPendingC || 0, note: eo.note };
}
function acqSettleEarnoutMut(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  return acqSettleEarnout(deal, acqDay(), false);
}
/* 交割时应付：一次付清付余款；分期付首付补足（定金已计入首付） */
function acqClosingDueC(deal) {
  if (deal.terms && deal.terms.payPlan === 'installment') return Math.max(0, (deal.terms.downC || 0) - (deal.depositC || 0));
  return deal.priceC - (deal.depositC || 0);
}
function acqClosingLedgerNote(deal) {
  if (deal.terms && deal.terms.payPlan === 'installment')
    return '首付补足（首付 ' + acqMoneyC(deal.terms.downC) + '，定金已计入；余款 ' + acqMoneyC(deal.terms.tailC) + ' 分 ' + deal.terms.periods + ' 期）';
  return '交割款（对价余款）';
}
/* 交割后启动账期与对赌观察：尾款到期日从交割日起每 90 天一期；
 * 对赌按并店方式定观察期并快照被收购店累计营收。 */
function acqAfterClosing(deal, t, mode, storeIds) {
  var day = acqDay();
  deal.targetName = t.name;
  acqSchedule(deal).forEach(function (inst) {
    inst.dueDay = day + ACQ_PARAMS.instIntervalDays * inst.n;
    if (inst.status === '待交割') inst.status = '待付';
  });
  var eo = deal.terms && deal.terms.earnout;
  if (eo && eo.status === '待交割') {
    if (mode === 'close' || !storeIds || !storeIds.length) {
      eo.status = '已作废'; eo.note = '买下后关店处置，对赌作废，尾款照付';
    } else {
      eo.days = eo.majorBoost
        ? (mode === 'keep' ? ACQ_PARAMS.ddMajorEarnoutDaysKeep : ACQ_PARAMS.ddMajorEarnoutDaysRebrand)
        : (mode === 'keep' ? ACQ_PARAMS.earnoutDaysKeep : ACQ_PARAMS.earnoutDaysRebrand);
      /* 完整版核实过真实营收的，承诺基准按核实数算，不按自报数 */
      var baseRevC = (deal.ddEffectiveTier === 'full' && t.trueRevC) ? t.trueRevC : (t.reportedRevC || 0);
      eo.baselineRevC = acqRoundYuanC(baseRevC * eo.days / 365 * (eo.promiseRate || ACQ_PARAMS.earnoutPromiseRate));
      eo.settleDay = day + eo.days;
      eo.storeIds = storeIds.slice();
      eo.revSnapshot = {};
      var list = [];
      try { list = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
      storeIds.forEach(function (sid) {
        var s = null;
        list.forEach(function (x) { if (String(x.id) === String(sid)) s = x; });
        eo.revSnapshot[sid] = s ? (s.revTotal || 0) : 0;
      });
      eo.status = '观察中';
      eo.note = '承诺观察期营收不低于 ' + acqMoneyC(eo.baselineRevC) + '，' + acqFmtDate(eo.settleDay) + ' 结算';
    }
  }
}

/* ================= 交割并店（§8.2 换牌 / §8.3 关店） ================= */
function acqBuildHandover(deal, t, storeIds, recentPLC) {
  var h = {};
  var pos = t.reason === 'loss-exit' ? '商圈里的老店面，客流靠老顾客撑着' : t.reason === 'lease-expiry' ? '经营稳定的社区店，位置和口碑都不差' : '老板用心经营多年的店，出品有固定拥趸';
  h.brandId = t.brandId || t.id; /* 对手品牌用 rivals 品牌 id，独立标的用 market id */ h.name = String(t.name || '').replace(/（\d+ 家店）$/, ''); h.kind = t.stores[0] ? t.stores[0].kind : ''; /* 标的名带「（N 家店）」是市场展示后缀，招牌本身不带 */
  h.positioning = pos;
  h.priceIdx = Math.round((0.9 + (t.repEst - 55) / 200) * 100) / 100;
  h.quality = t.repEst;
  h.segAffinity = { office: t.segAffinity.office, student: t.segAffinity.student, family: t.segAffinity.family, tourist: t.segAffinity.tourist };
  h.storeIds = storeIds.slice(); h.storeCount = t.storeCount;
  h.recentPL = typeof recentPLC === 'number' ? (recentPLC > 0 ? 1 : recentPLC < 0 ? -1 : 0) : 0;
  h.keyPeople = t.stores.map(function (s, i) { return h.name + '·' + s.zone + '店店长'; });
  h.menuKeep = [];
  h.reviewNote = deal.ddFindings && deal.ddFindings.length ? ('尽调查出：' + deal.ddFindings.map(function (f) { return f.label; }).join('；')) : '尽调未查出问题';
  h.earnoutRef = (deal.terms && deal.terms.earnout) ? deal.id : null;
  return h;
}
function acqBrandMixFor(zone) {
  /* 我方同商圈口碑构成：customers 在场读真实品牌口碑构成近似（segMix 需门店对象，
   * 这里用同商圈我方门店的 mix 平均）；缺席时用商圈基准表。 */
  try {
    if (typeof GAME !== 'undefined' && GAME.sel && GAME.sel.storeList) {
      var list = GAME.sel.storeList().filter(function (s) { return s && s.zone === zone; });
      if (list.length && GAME.sel.segMix) {
        var acc = { office: 0, student: 0, family: 0, tourist: 0 };
        list.forEach(function (s) { var m = GAME.sel.segMix(s); ACQ_SEGS.forEach(function (sg) { acc[sg] += m[sg] || 0; }); });
        ACQ_SEGS.forEach(function (sg) { acc[sg] /= list.length; });
        return acc;
      }
    }
  } catch (e) {}
  return acqZoneMix(zone);
}
function acqCloseRebrand(deal, t) {
  var st = acqState();
  var day = acqDay();
  var restC = acqClosingDueC(deal);
  var pay = acqCompanyPayC(restC, '收购交割款：' + t.name, deal.id);
  if (!pay.ok) return pay;
  acqDealLedger(deal, 'closing', restC, acqClosingLedgerNote(deal));
  var rebrandPerStoreC = Math.round(ACQ_PARAMS.renovYuanPerStore * ACQ_PARAMS.rebrandCostRate) * 100;
  var rebrandTotalC = rebrandPerStoreC * t.storeCount;
  var rp = acqCompanyPayC(rebrandTotalC, '翻牌装修：' + t.name, deal.id);
  if (rp.ok) acqDealLedger(deal, 'rebrandCost', rebrandTotalC, '招牌与装修翻新（' + t.storeCount + ' 家）');
  var newIds = [], repInitByStore = {};
  var maxId = 0;
  try { (GAME.sel.storeList() || []).forEach(function (s) { if (s && typeof s.id === 'number' && s.id > maxId) maxId = s.id; }); } catch (e) {}
  var custSt = null;
  try { if (typeof custState === 'function') custSt = custState(); } catch (e) { custSt = null; }
  t.stores.forEach(function (s, i) {
    maxId++;
    var name = '行无疆·' + s.zone + '店';
    try { if (GAME.sel.storeById && (GAME.sel.storeList() || []).some(function (x) { return x.name === name; })) name = '行无疆·' + s.zone + (i + 1) + '店'; } catch (e) {}
    var store = {
      id: maxId, name: name, city: s.city, zone: s.zone, kind: s.kind,
      revenue: Math.round(s.revYrC / 12 / 100), profit: Math.round(s.ebitdaYrC / 12 / 100),
      rating: Math.round((3.2 + t.repEst / 60) * 10) / 10, staff: s.staff, status: '营业中',
      mgr: '', area: s.area, seats: s.seats, open: acqFmtDate(day), lease: '已过户', health: 78, cert: '过户中',
      acquiredFrom: t.name, acqDealId: deal.id,
    };
    var added = null;
    try { if (GAME.mut && GAME.mut.stores && GAME.mut.stores.add) added = GAME.mut.stores.add(store); } catch (e) {}
    if (!added) { try { GAME.state.stores.list.push(store); GAME.state.stores.total++; if (s.city === '广州') GAME.state.stores.gz++; else if (GAME.state.stores.byCity) GAME.state.stores.byCity[s.city] = (GAME.state.stores.byCity[s.city] || 0) + 1; } catch (e) {} } /* v2.4 兜底路径也同步按城分店数 */
    newIds.push(store.id);
    /* rep/mix 初值映射（§8.2）：rep = 原店推估口碑 × 客层因子（钳制 0.70–0.92，
     * 亲和越接近掉得越少）；mix = 原构成向我方同商圈构成靠拢 50%。
     * 这是初值落点，之后一切变化只走 customers 的 addImpulse 与日推进。 */
    var brandMix = acqBrandMixFor(s.zone);
    var repInit = {}, mixInit = {}, sum = 0;
    ACQ_SEGS.forEach(function (sg) {
      var diff = Math.abs((t.segAffinity[sg] || 0) - (brandMix[sg] || 0));
      var factor = acqClamp(ACQ_PARAMS.rebrandClampHi - diff * 0.8, ACQ_PARAMS.rebrandClampLo, ACQ_PARAMS.rebrandClampHi);
      repInit[sg] = Math.round(t.repEst * factor);
      mixInit[sg] = (t.segAffinity[sg] || 0) + ((brandMix[sg] || 0) - (t.segAffinity[sg] || 0)) * ACQ_PARAMS.rebrandMixPull;
      sum += mixInit[sg];
    });
    if (sum > 0) ACQ_SEGS.forEach(function (sg) { mixInit[sg] = Math.round(mixInit[sg] / sum * 1000) / 1000; });
    repInitByStore[store.id] = { rep: repInit, mix: mixInit, baseRep: t.repEst };
    if (custSt) { custSt.mix[store.id] = mixInit; custSt.rep[store.id] = repInit; }
  });
  deal.storeIds = newIds.slice();
  var handover = acqBuildHandover(deal, t, newIds, t.trueEbitdaC);
  var holding = {
    dealId: deal.id, storeIds: newIds.slice(), mode: 'rebrand',
    integStartDay: day, integEndDay: day + 60, synergy: 0,
    brandHandover: handover, repInit: repInitByStore,
  };
  st.holdings.push(holding);
  acqAfterClosing(deal, t, 'rebrand', newIds);
  acqFinishClosing(st, deal, t, '换牌并店');
  return { ok: true, dealId: deal.id, mode: 'rebrand', storeIds: newIds, holding: holding };
}
/* 留牌交割（v2.24）：原招牌保留、口碑与客群构成零迁移损耗（§8.1），
 * 不付翻牌装修钱，整合期 90 天（§8.4）。顺序刻意为：先让 brands 接纳
 * （牌子满员等拒绝发生在动钱之前），再付交割款（付不出则撤下刚接纳的
 * 牌子，一分不动、牌子不留），最后建店并把真实 storeIds 回写牌子与
 * holding.brandHandover。接纳时 storeIds 暂空、storeCount 用标的真实
 * 店数定级，建店后补齐。 */
function acqCloseKeep(deal, t) {
  var st = acqState();
  var day = acqDay();
  if (!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.brands && GAME.mut.brands.acceptHandover)) {
    return { ok: false, reason: '多品牌那边还没准备好接这个牌子，先换牌或关店处置。' };
  }
  var handover0 = acqBuildHandover(deal, t, [], t.trueEbitdaC);
  /* 同名牌子合并接纳时先留快照：交割款付不出要把合并痕迹原样退回，
   * 不能把人家原有的牌子删掉（v2.25 同名去重） */
  var sameSnap = null;
  try {
    var bl0 = (GAME.state.brands && GAME.state.brands.list) || [];
    /* 名字按 brands 同名合并的同一口径认（去空格/展示后缀），
     * 免得接纳认了同名、快照却没留，失败回滚无从退起 */
    var _norm = (typeof brandNormName === 'function')
      ? brandNormName
      : function (n) { return String(n || '').trim().replace(/\s+/g, '').replace(/（\d+\s*家店）$/, ''); };
    bl0.forEach(function (b) {
      if (b && b.id !== 'main' && _norm(b.name) === _norm(handover0.name))
        sameSnap = { brand: b, stage: b.stage, bornDay: b.bornDay, storeIds: (b.storeIds || []).slice(),
          /* 定位一并留快照（v2.81）：接纳时按店数摊薄，交割款
           * 付不出要整份退回，不然失败一次摊薄一次、反复侵蚀 */
          stance: b.stance ? JSON.parse(JSON.stringify(b.stance)) : null,
          hadHandover: !!b.handover,
          hStoreCount: b.handover ? b.handover.storeCount : null,
          hKeyPeople: b.handover && Array.isArray(b.handover.keyPeople) ? b.handover.keyPeople.slice() : null,
          hReviewNote: b.handover ? b.handover.reviewNote : null,
          hStoreIds: b.handover && Array.isArray(b.handover.storeIds) ? b.handover.storeIds.slice() : null };
    });
  } catch (e) {}
  var acc = null;
  try { acc = GAME.mut.brands.acceptHandover(handover0); } catch (e) { acc = null; }
  if (!acc || !acc.ok) return { ok: false, reason: (acc && acc.reason) || '这个牌子现在接不进来。' };
  var brand = acc.brand;
  var restC = acqClosingDueC(deal);
  var pay = acqCompanyPayC(restC, '收购交割款：' + t.name, deal.id);
  if (!pay.ok) {
    try {
      if (acc.merged && sameSnap && sameSnap.brand === brand) {
        brand.stage = sameSnap.stage; brand.bornDay = sameSnap.bornDay; brand.storeIds = sameSnap.storeIds;
        brand.stance = sameSnap.stance;
        if (!sameSnap.hadHandover) brand.handover = null;
        else if (brand.handover) {
          brand.handover.storeCount = sameSnap.hStoreCount;
          if (sameSnap.hKeyPeople) brand.handover.keyPeople = sameSnap.hKeyPeople;
          brand.handover.reviewNote = sameSnap.hReviewNote;
          if (sameSnap.hStoreIds) brand.handover.storeIds = sameSnap.hStoreIds;
        }
      } else {
        var bl = GAME.state.brands && GAME.state.brands.list;
        if (Array.isArray(bl)) for (var bi = bl.length - 1; bi >= 0; bi--) if (bl[bi] && bl[bi].id === brand.id) bl.splice(bi, 1);
      }
    } catch (e) {}
    if (acc.merged) acqFeed('「' + t.name + '」交割款没付出去，这回没买成，原有牌子照旧、店也没并进来。');
    return pay;
  }
  acqDealLedger(deal, 'closing', restC, acqClosingLedgerNote(deal));
  var newIds = [], repInitByStore = {};
  var maxId = 0;
  try { (GAME.sel.storeList() || []).forEach(function (s) { if (s && typeof s.id === 'number' && s.id > maxId) maxId = s.id; }); } catch (e) {}
  var custSt = null;
  try { if (typeof custState === 'function') custSt = custState(); } catch (e) { custSt = null; }
  t.stores.forEach(function (s, i) {
    maxId++;
    var name = brand.name + '·' + s.zone + '店';
    try { if (GAME.sel.storeById && (GAME.sel.storeList() || []).some(function (x) { return x.name === name; })) name = brand.name + '·' + s.zone + (i + 1) + '店'; } catch (e) {}
    var store = {
      id: maxId, name: name, city: s.city, zone: s.zone, kind: s.kind,
      revenue: Math.round(s.revYrC / 12 / 100), profit: Math.round(s.ebitdaYrC / 12 / 100),
      rating: Math.round((3.2 + t.repEst / 60) * 10) / 10, staff: s.staff, status: '营业中',
      mgr: '', area: s.area, seats: s.seats, open: acqFmtDate(day), lease: '已过户', health: 78, cert: '过户中',
      acquiredFrom: t.name, acqDealId: deal.id, brandId: brand.id,
    };
    var added = null;
    try { if (GAME.mut && GAME.mut.stores && GAME.mut.stores.add) added = GAME.mut.stores.add(store); } catch (e) {}
    if (!added) { try { GAME.state.stores.list.push(store); GAME.state.stores.total++; if (s.city === '广州') GAME.state.stores.gz++; else if (GAME.state.stores.byCity) GAME.state.stores.byCity[s.city] = (GAME.state.stores.byCity[s.city] || 0) + 1; } catch (e) {} }
    newIds.push(store.id);
    /* 留牌零损耗：rep 取原推估口碑原值、mix 取原客群构成原值，只作初值落点 */
    var repInit = {}, mixInit = {};
    ACQ_SEGS.forEach(function (sg) { repInit[sg] = t.repEst; mixInit[sg] = t.segAffinity[sg] || 0; });
    repInitByStore[store.id] = { rep: repInit, mix: mixInit, baseRep: t.repEst };
    if (custSt) { custSt.mix[store.id] = mixInit; custSt.rep[store.id] = repInit; }
  });
  deal.storeIds = newIds.slice();
  var handover = acqBuildHandover(deal, t, newIds, t.trueEbitdaC);
  /* 合并进已有同名牌子时名下门店取并集，不覆盖原有店（v2.25） */
  var unionIds = (brand.storeIds || []).slice();
  newIds.forEach(function (sid) { if (!unionIds.some(function (x) { return String(x) === String(sid); })) unionIds.push(sid); });
  brand.storeIds = unionIds;
  if (brand.handover) brand.handover.storeIds = unionIds.slice();
  var holding = {
    dealId: deal.id, storeIds: newIds.slice(), mode: 'keep',
    integStartDay: day, integEndDay: day + 90, synergy: 0,
    brandHandover: handover, repInit: repInitByStore, brandId: brand.id,
  };
  st.holdings.push(holding);
  acqAfterClosing(deal, t, 'keep', newIds);
  acqFinishClosing(st, deal, t, '留牌经营');
  return { ok: true, dealId: deal.id, mode: 'keep', storeIds: newIds, holding: holding, brand: brand, merged: !!acc.merged };
}
function acqCloseClose(deal, t, opts) {
  opts = opts || {};
  var st = acqState();
  var day = acqDay();
  var restC = acqClosingDueC(deal);
  var pay = acqCompanyPayC(restC, '收购交割款：' + t.name, deal.id);
  if (!pay.ok) return pay;
  acqDealLedger(deal, 'closing', restC, acqClosingLedgerNote(deal));
  var rng = acqRng(acqHash('acqclose|' + deal.id));
  /* 设备回收：折旧净值（PER_STORE 锚，店龄年折）× 回收率 0.3–0.5，逐店走公司账户入账 */
  var recoveryC = 0;
  t.stores.forEach(function (s) {
    var years = Math.max(0, Math.floor((s.ageDays || 0) / 365));
    var bookRate = Math.max(ACQ_PARAMS.equipBookFloor, 1 - years * ACQ_PARAMS.equipBookYearDep);
    var rate = ACQ_PARAMS.recoveryLo + rng() * (ACQ_PARAMS.recoveryHi - ACQ_PARAMS.recoveryLo);
    recoveryC += acqRoundYuanC(ACQ_PARAMS.equipBookYuanPerStore * bookRate * rate * 100);
  });
  if (recoveryC > 0) { var er = acqCompanyEarnC(recoveryC, '关店设备回收：' + t.name, deal.id); if (er.ok) acqDealLedger(deal, 'recovery', -recoveryC, '设备与装修残值回收'); }
  /* 遣散：默认协商解除 N+1（opts.placement='transfer' 转岗则不付）；逐店按年限×月工资 */
  var severC = 0;
  if (opts.placement !== 'transfer') {
    t.stores.forEach(function (s) { severC += acqRoundYuanC((s.staff || 0) * ACQ_PARAMS.severWageYuan * ((s.staffYears || 1) + 1) * 100); });
  }
  if (severC > 0) { var sv = acqCompanyPayC(severC, '关店遣散补偿（协商解除 N+1）：' + t.name, deal.id); if (sv.ok) acqDealLedger(deal, 'severance', severC, '遣散补偿 N+1'); else deal.closeNote = '遣散补偿未付清：' + sv.reason; }
  /* 租约违约金：月租 × 2–3 个月，逐店合计 */
  var penaltyMonths = ACQ_PARAMS.leasePenaltyMonths[0] + Math.floor(rng() * (ACQ_PARAMS.leasePenaltyMonths[1] - ACQ_PARAMS.leasePenaltyMonths[0] + 1));
  var penaltyC = 0;
  t.stores.forEach(function (s) { penaltyC += (s.rentC || 0) * penaltyMonths; });
  penaltyC = acqRoundYuanC(penaltyC);
  if (penaltyC > 0) { var pn = acqCompanyPayC(penaltyC, '关店租约违约金：' + t.name, deal.id); if (pn.ok) acqDealLedger(deal, 'leasePenalty', penaltyC, '提前解约违约金（' + penaltyMonths + ' 个月租金）'); }
  deal.storeIds = [];
  var holding2 = {
    dealId: deal.id, storeIds: [], mode: 'close',
    integStartDay: day, integEndDay: day, synergy: 1,
    brandHandover: acqBuildHandover(deal, t, [], t.trueEbitdaC),
    closeDetail: { recoveryC: recoveryC, severanceC: severC, leasePenaltyC: penaltyC },
  };
  st.holdings.push(holding2);
  acqAfterClosing(deal, t, 'close', []);
  acqFinishClosing(st, deal, t, '关店处置');
  return { ok: true, dealId: deal.id, mode: 'close', recoveryC: recoveryC, severanceC: severC, leasePenaltyC: penaltyC };
}
function acqFinishClosing(st, deal, t, outcome) {
  deal.stage = '已交割'; deal.closedDay = acqDay(); deal.outcome = outcome;
  st.market = st.market.filter(function (x) { return x.id !== t.id; });
  delete st.watch[t.id];
  acqWriteCompTx(deal, t);
  /* 决策历史续挂（v2.38）：交割完成记一笔收购，金额为成交价 */
  try {
    if (typeof histRecord === 'function') {
      var storeN = (t && t.stores && t.stores.length) || (t && t.storeCount) || null;
      histRecord('收购', '收购' + ((t && t.name) || '一家门店') + '交割完成',
        '成交价 ' + acqMoneyC(deal.priceC || 0) + (storeN ? '，共 ' + storeN + ' 家店' : '')
          + '，处置方式：' + outcome,
        -Math.round((deal.priceC || 0) / 100));
    }
  } catch (e) {}
  acqEmit('closed', { dealId: deal.id, outcome: outcome });
}
/* v2.51 重大事项先过董事会：收购交割前只读核对
 * governanceMajorGate('acquire', 成交价)，交割成功后销账。
 * 没立董事会时一律放行、零变化；治理域未拼入同样放行。
 * v2.65 大事拦截接线：收购不论金额都是大事，退居二线时不由
 * 接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次交割整笔拦下、
 * 零副作用并返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再交割才放行。没退居二线照旧。
 * 与董事会、新股东异议并排：都过才交割，都拦时原因都写明。 */
function _acqFounderGate(amountYuan, opts) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = 'acquire';
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: false, boardConsume: false }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + '这笔交割' + '先放一放，核对完再办。' };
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
      reason: '老板那边还没核对清楚，' + '这笔交割' + '先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: _kind, amountYuan: _amt,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan,
      totalYuan: g.totalYuan,
      reason: (g.reason || '收购须你亲手拍板') +
        '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
  }
  return null;
}
function _acqMajorGate(amountYuan, opts) {
  var blocks = [];
  try {
    if (typeof governanceMajorGate === 'function') {
      var g = governanceMajorGate('acquire', Math.round(amountYuan || 0));
      if (g && !g.allowed) blocks.push({ by: 'board',
        reason: g.reason || '收购是重大事项，须先上董事会表决通过才能交割：先提议案，再开董事会表决。' });
    }
  } catch (e) {
    blocks.push({ by: 'board', reason: '董事会那边还没核对清楚，这笔交割先放一放，核对完再办。' });
  }
  /* v2.59 新股东异议扩围：收购交割前并排核对，任一户提着异议
   * 就拦下、一分不动；没立董事会时董事会那边照旧放行。 */
  try {
    if (typeof capopsHolderMajorGate === 'function') {
      var hg = capopsHolderMajorGate('acquire', Math.round(amountYuan || 0));
      if (hg && !hg.allowed && hg.blockedBy && hg.blockedBy.indexOf('holderObjection') >= 0) {
        var hr = hg.reason || '新股东正提着异议，收购交割先停一停，把提异议那一户维护回来再办。';
        if (hg.blockedBy.indexOf('board') >= 0 && hr.indexOf('另外，') >= 0) hr = hr.split('另外，')[0];
        blocks.push({ by: 'holderObjection', reason: hr });
      }
    }
  } catch (e) {
    blocks.push({ by: 'holderObjection', reason: '新股东那边还没核对清楚，这笔交割先放一放，核对完再办。' });
  }
  var fg = _acqFounderGate(amountYuan, opts);
  if (fg) blocks.push({ by: 'founder', reason: fg.reason });
  if (!blocks.length) return null;
  var out = { ok: false, blockedBy: blocks.map(function (b) { return b.by; }),
    majorKind: 'acquire', amountYuan: Math.round(amountYuan || 0),
    reason: blocks.map(function (b) { return b.reason; }).join('另外，') };
  if (fg && fg.needFounderConfirm) {
    out.needFounderConfirm = true;
    out.founderMustDecide = true;
  }
  return out;
}
function _acqConsumeMajor(amountYuan) {
  try {
    if (typeof gvConsumeMajor === 'function') return gvConsumeMajor('acquire', Math.round(amountYuan || 0));
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.governance &&
        typeof GAME.mut.governance.consumeMajor === 'function') {
      return GAME.mut.governance.consumeMajor('acquire', Math.round(amountYuan || 0));
    }
  } catch (e) {}
  return null;
}
function acqChooseIntegMode(dealId, mode, opts) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  if (deal.stage !== '已签约' && deal.stage !== '待并店') return { ok: false, reason: '签约交割后才能定并店方式' };
  var t = acqDealTarget(deal);
  if (!t) return { ok: false, reason: '标的已经不在市场上了' };
  /* 重大事项（v2.51）：立了董事会，收购须先表决通过才能交割；
   * 拦在法务推进与一切动钱并店之前，零副作用。议案金额按成交价。 */
  var _acqAmtYuan = Math.round((deal.priceC || 0) / 100);
  var _acqGate = _acqMajorGate(_acqAmtYuan, opts);
  if (_acqGate) return _acqGate;
  acqPollLegalDD(deal);
  if (!acqIsBrandDeal(deal)) {
    var r0 = mode === 'keep' ? acqCloseKeep(deal, t) // v2.24：留牌进多品牌矩阵（acceptHandover）
      : mode === 'close' ? acqCloseClose(deal, t, opts || {})
      : acqCloseRebrand(deal, t);
    if (r0 && r0.ok) _acqConsumeMajor(_acqAmtYuan); // 交割成功才销账，失败议案留着
    else { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); }
    return r0;
  }
  /* 品牌整体交割（v2.27）：先预检交割款+整合成本（+换牌装修），
   * 钱不够一分不动；再复用单店并店逻辑批量并入，最后对手品牌
   * 退出竞争、整合期启动。 */
  var integCostC = mode === 'close' ? 0 : ACQ_PARAMS.brandIntegCostPerStoreYuan * t.storeCount * 100;
  var rebrandC = mode === 'rebrand' ? Math.round(ACQ_PARAMS.renovYuanPerStore * ACQ_PARAMS.rebrandCostRate) * 100 * t.storeCount : 0;
  var needC = acqClosingDueC(deal) + integCostC + rebrandC;
  if (acqCashYuan() * 100 < needC) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '交割要付 ' + acqMoneyC(acqClosingDueC(deal)) + '，整合成本 ' + acqMoneyC(integCostC) +
      (rebrandC ? '，换牌装修 ' + acqMoneyC(rebrandC) : '') + '，一共 ' + acqMoneyC(needC) +
      '，公司账户现有 ' + acqMoneyC(acqCashYuan() * 100) + '，不够交割。等并购贷放款或现金回笼再交割。' }; }
  var r = mode === 'keep' ? acqCloseKeep(deal, t)
    : mode === 'close' ? acqCloseClose(deal, t, opts || {})
    : acqCloseRebrand(deal, t);
  if (!r.ok) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return r; }
  _acqConsumeMajor(_acqAmtYuan); // 交割成功才销账
  var st = acqState();
  var holding = null;
  st.holdings.forEach(function (h) { if (h.dealId === deal.id) holding = h; });
  /* 交割后员工逐人进花名册（v2.28），再启动整合期流失计划 */
  r.staffRoster = acqSyncAcquiredStaff(deal, t, mode, r.storeIds || [], holding);
  if (holding) acqSetupBrandIntegration(deal, t, mode, r.storeIds || [], holding);
  var exit = acqBrandExitRival(deal, t, mode);
  /* 外卖/平台孤儿清理：对手实体店若在平台或配送里留有记录，一并摘除；
   * 并入的新店走我方正常开店口径，后续由外卖与配送按新店接单。 */
  try {
    var rivalIds = {};
    (t.stores || []).forEach(function (x) { if (x.rivalStoreId) rivalIds[x.rivalStoreId] = 1; });
    (t.prepStoreIds || []).forEach(function (id) { rivalIds[id] = 1; });
    var plats = GAME.state.platforms;
    if (plats && Array.isArray(plats.storefronts)) plats.storefronts.forEach(function (f) {
      if (f && rivalIds[f.storeId] && f.status === '营业中') { f.status = '已关店'; f.closedDay = acqDay(); }
    });
    var deliv = GAME.state.delivery;
    if (deliv) {
      if (Array.isArray(deliv.riders)) deliv.riders.forEach(function (rd) {
        if (rd && rivalIds[rd.storeId]) rd.storeId = (r.storeIds && r.storeIds[0]) || rd.storeId;
      });
      if (Array.isArray(deliv.zones)) deliv.zones = deliv.zones.filter(function (z) { return !(z && rivalIds[z.storeId]); });
    }
  } catch (e) {}
  r.brandExit = exit;
  r.integEndDay = holding ? holding.integEndDay : acqDay();
  r.integCostC = holding ? (holding.integCostPaidC || 0) : 0;
  return r;
}

/* ================= 成交回写 compTx（§9，只追加） ================= */
function acqWriteCompTx(deal, t) {
  var vst = null;
  try { if (typeof vstate === 'function') vst = vstate(); } catch (e) {}
  if (!vst) {
    try {
      if (typeof GAME !== 'undefined' && GAME.state) {
        if (!GAME.state.valuation) GAME.state.valuation = { finHistory: [], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null };
        vst = GAME.state.valuation;
      }
    } catch (e) {}
  }
  if (!vst) return null;
  if (!Array.isArray(vst.compTx)) vst.compTx = [];
  var marketState = '震荡';
  try { if (GAME.sel && GAME.sel.capRegime) marketState = GAME.sel.capRegime().state || marketState; } catch (e) {}
  var rec = {
    day: acqDay(),
    ym: (function () { try { var d = gameDate(acqDay()); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); } catch (e) { return ''; } })(),
    target: t.name, targetDesc: t.name + '（' + t.storeCount + ' 家店 · ' + t.city + t.zone + '）',
    parties: '行无疆 ← ' + t.name, type: 'control', typeLabel: '控制权',
    priceC: deal.priceC, revC: t.trueRevC, ebitdaC: t.trueEbitdaC,
    evEbitdaBp: t.trueEbitdaC > 0 ? Math.round(deal.priceC / t.trueEbitdaC * 10000) : null,
    evRevBp: t.trueRevC > 0 ? Math.round(deal.priceC / t.trueRevC * 10000) : null,
    marketState: marketState, sourceEventId: 'ACQ-EV-' + deal.id, dealId: deal.id,
  };
  vst.compTx.push(rec);
  deal.compTxRef = rec.sourceEventId;
  return rec;
}

/* ================= §11 对账口 ================= */
/* 已交割交易：定金 + 交割款 − 退款 = 对价，逐分成立；未交割返回当前进度。 */
function acqReconcile(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  var dep = 0, close = 0, refund = 0, inst = 0, deduct = 0, bonus = 0, penalty = 0;
  (deal.ledger || []).forEach(function (e) {
    if (e.kind === 'deposit') dep += e.amtC;
    if (e.kind === 'closing') close += e.amtC;
    if (e.kind === 'installment') inst += e.amtC;
    if (e.kind === 'earnoutDeduct') deduct += e.amtC;
    if (e.kind === 'earnoutBonus') bonus += e.amtC;
    if (e.kind === 'penalty') penalty += e.amtC;
    if (e.kind === 'refund') refund += e.amtC;
  });
  refund += deal.refundC || 0;
  var paidC = dep + close + inst - refund;
  var owingC = acqUnpaidTailC(deal);
  var closed = deal.stage === '已交割';
  return {
    ok: closed ? (owingC === 0 && paidC + deduct === deal.priceC) : true,
    dealId: deal.id, stage: deal.stage, priceC: deal.priceC,
    depositC: dep, closingC: close, installmentC: inst, refundC: refund, paidC: paidC,
    deductC: deduct, bonusC: bonus, penaltyC: penalty, owingC: owingC,
    diffC: paidC + deduct - deal.priceC, closed: closed,
    formula: '定金+交割款+尾款+对赌扣减−退款=对价（奖励与罚息另计）',
  };
}
function acqExposure() {
  var st = acqState(), total = 0;
  st.deals.forEach(function (d) {
    if (d.stage === '已签约' || d.stage === '待并店') total += d.priceC || 0;
    else if (d.stage === '已接受') total += d.priceC || 0;
    else if (d.stage === '已交割') {
      total += acqUnpaidTailC(d);
      var eo = d.terms && d.terms.earnout;
      if (eo && eo.bonusPendingC) total += eo.bonusPendingC;
    }
  });
  return total;
}
/* 交易全貌（界面与核对用）：谈判轮次、对方要价、竞价、尾款账期、对赌进度 */
function acqDealView(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return null;
  acqPollLegalDD(deal);
  var t = acqDealTarget(deal);
  var holding = null;
  acqState().holdings.forEach(function (h) { if (h.dealId === deal.id) holding = h; });
  return {
    dealId: deal.id, stage: deal.stage, targetName: deal.targetName || (t ? t.name : deal.targetRef),
    targetKind: deal.targetKind || 'indie', brandId: deal.brandId || null,
    storeCount: t ? t.storeCount : 0, askC: t ? t.askC : 0,
    round: deal.round || 0, maxRounds: acqMaxRounds(deal),
    dd: {
      tier: deal.ddTier || null, effectiveTier: deal.ddEffectiveTier || null,
      state: deal.ddState || '', feeC: deal.ddFeeC || deal.ddQuoteFeeC || 0,
      doneDay: deal.ddDoneDay || 0, readyDay: deal.ddState === '法务审批中' ? (deal.ddApprReadyDay || 0)
        : deal.ddState === '待法务复核' ? (deal.ddReviewReadyDay || 0) : 0,
      approvalId: deal.ddState === '法务审批中' ? (deal.ddApprId || null)
        : deal.ddState === '待法务复核' ? (deal.ddReviewApprId || null) : null,
      findings: (deal.ddFindings || []).slice(), knownFixC: deal.ddKnownFixC || 0,
      majorCount: deal.ddMajorCount || 0, reserveC: deal.ddReserveC || 0,
      offerCapC: deal.ddOfferCapC || 0, confidence: deal.confidence || '低',
      report: deal.ddReport || null, note: deal.ddNote || '',
      remediateUntilDay: deal.remediateUntilDay || 0,
    },
    integ: holding ? {
      mode: holding.mode, startDay: holding.integStartDay, endDay: holding.integEndDay,
      costC: holding.integCostPaidC || 0, report: holding.integReport || deal.integReport || null,
    } : null,
    sellerStyle: deal.sellerStyle || acqSellerStyle(deal, t),
    myOfferC: deal.myOfferC || 0, theirAskC: deal.theirAskC || 0, agreedC: deal.agreedC || 0,
    priceC: deal.priceC || 0, depositC: deal.depositC || 0,
    replyDeadlineDay: deal.replyDeadlineDay || 0, rivalBid: deal.rivalBid || null,
    negoLog: (deal.negoLog || []).slice(),
    payPlan: (deal.terms && deal.terms.payPlan) || 'full',
    downC: (deal.terms && deal.terms.downC) || 0, tailC: (deal.terms && deal.terms.tailC) || 0,
    schedule: acqSchedule(deal).map(function (x) {
      return { n: x.n, amtC: x.amtC, dueDay: x.dueDay, paidDay: x.paidDay, status: x.status, penaltyC: x.penaltyC || 0 };
    }),
    owingC: acqUnpaidTailC(deal),
    earnout: acqEarnoutPreview(deal),
    loan: (function () {
      var dl = (typeof acqDealLoan === 'function') ? acqDealLoan(deal.id) : { application: null, loan: null };
      var ln = dl.loan, app = dl.application;
      if (!ln && !app && !deal.loan) return null;
      var next = null;
      if (ln && Array.isArray(ln.schedule)) {
        var unpaid = ln.schedule.filter(function (i) { return i.status === '待付' || i.status === '逾期'; });
        if (unpaid.length) next = { n: unpaid[0].n, amtYuan: unpaid[0].amt, dueDay: unpaid[0].dueDay, status: unpaid[0].status, leftPeriods: unpaid.length };
      }
      return {
        bankId: (ln && ln.bankId) || (app && app.bankId) || (deal.loan && deal.loan.bankId) || '',
        bankName: (deal.loan && deal.loan.bankName) || '',
        amountYuan: (ln && ln.principal) || (app && app.amount) || (deal.loan ? deal.loan.amountC / 100 : 0),
        balanceYuan: ln ? ln.balance : null,
        rate: (ln && ln.rate) || (app && app.rate) || (deal.loan && deal.loan.rate) || 0,
        years: (ln && ln.years) || (app && app.years) || (deal.loan && deal.loan.years) || 0,
        status: ln ? (ln.status === 'overdue' ? '已逾期' : '还款中') : app ? '审批中' : '已申请',
        approveDay: app ? app.approveDay : 0,
        next: next,
        schedule: ln && Array.isArray(ln.schedule) ? ln.schedule.map(function (i) { return { n: i.n, amtYuan: i.amt, origAmtYuan: i.origAmt, dueDay: i.dueDay, paidDay: i.paidDay, status: i.status }; }) : [],
      };
    })(),
    outcome: deal.outcome || '',
  };
}
function acqIntegProgress(holdingId) {
  var st = acqState();
  for (var i = 0; i < st.holdings.length; i++) {
    var h = st.holdings[i];
    if (h.dealId === holdingId || i === holdingId) {
      var span = Math.max(1, (h.integEndDay || 0) - (h.integStartDay || 0));
      var p = h.mode === 'close' ? 1 : acqClamp((acqDay() - h.integStartDay) / span, 0, 1);
      return { dealId: h.dealId, mode: h.mode, progress: Math.round(p * 100) / 100, synergy: Math.round(p * 100) / 100, storeIds: h.storeIds, integCostC: h.integCostPaidC || 0, integReport: h.integReport || null };
    }
  }
  return null;
}

/* ================= 日推进（订阅 time，_day 幂等，§11） ================= */
function acqDayTick(day) {
  var st = acqState();
  if (typeof day !== 'number') day = acqDay();
  if (st._day >= day) return st;
  for (var d = st._day + 1; d <= day; d++) acqDayStep(st, d);
  st._day = day;
  return st;
}
function acqDayStep(st, day) {
  /* 在架过期：关注的顺延一期，其余下架 */
  var rng = acqRng(acqHash('acqexpire|' + day));
  st.market = st.market.filter(function (t) {
    if (day <= t.expireDay) return true;
    if (acqOpenDealFor(t.id)) { t.expireDay = day + ACQ_PARAMS.shelfMin; return true; } // 完整版尽调周期长，查证中不下架
    if (st.watch[t.id]) { t.expireDay = day + ACQ_PARAMS.shelfMin + Math.floor(rng() * (ACQ_PARAMS.shelfMax - ACQ_PARAMS.shelfMin + 1)); t.extended = true; return true; }
    return false;
  });
  /* 14 天刷新一批 */
  if (day - (st.lastBatchDay || st.openDay) >= ACQ_PARAMS.refreshDays) acqGenBatch(st, day, false);
  /* 完整版尽调法务链同步（审批中心批/驳落地）+ 尽调到期出结论 */
  st.deals.forEach(function (deal) { acqPollLegalDD(deal, day); });
  st.deals.forEach(function (deal) {
    if (deal.stage === '尽调中' && deal.ddState === '查证中' && deal.ddDoneDay && day >= deal.ddDoneDay) acqFinishDD(deal, day);
    else if (deal.stage === '尽调中' && !deal.ddState && deal.ddDoneDay && day >= deal.ddDoneDay) acqFinishDD(deal, day);
    if (deal.stage === '已签约' && deal.closeDueDay && day >= deal.closeDueDay) { deal.stage = '待并店'; acqEmit('readyClose', { dealId: deal.id }); }
    /* 还价答复超时：谈崩，冷处理或被竞价对手截胡（§6.1） */
    if (deal.stage === '报价待确认' && deal.sellerReply === 'counter' && deal.replyDeadlineDay && day > deal.replyDeadlineDay) {
      acqBreakDeal(st, deal, acqTargetById(deal.targetRef), '对方还价后迟迟没答复，谈判凉了', day);
    }
  });
  /* 已交割交易的账期：对赌先结算（扣减赶在同日尾款到期前），
   * 再逐期到期自动扣款；对赌奖励欠付的每天重试补付 */
  st.deals.forEach(function (deal) {
    if (deal.stage !== '已交割') return;
    var eo = deal.terms && deal.terms.earnout;
    if (eo && eo.status === '观察中') {
      eo.actualRevC = acqEarnoutActualC(deal);
      if (day >= eo.settleDay) acqSettleEarnout(deal, day, true);
    }
    if (eo && eo.bonusPendingC > 0) {
      var bp = acqCompanyPayC(eo.bonusPendingC, '收购对赌超额奖励：' + (deal.targetName || deal.targetRef), deal.id);
      if (bp.ok) { acqDealLedger(deal, 'earnoutBonus', eo.bonusPendingC, '对赌超额奖励（补付）', day); eo.bonusPendingC = 0; }
    }
    acqSchedule(deal).forEach(function (inst) {
      if ((inst.status === '待付' || inst.status === '逾期') && inst.dueDay && day >= inst.dueDay) acqPayInst(deal, inst, day, true);
    });
  });
  /* 品牌整合期推进：营收爬坡、员工流失、期满出报告 */
  acqBrandIntegrationStep(st, day);
  /* 对手上门收购（§10）：先过期作废，再按闸门判定新试探 */
  acqExpireInbound(st, day);
  acqMaybeInbound(st, day);
}

/* ================= 对手上门收购我方门店（§10，v2.26 做实） =================
 * 闸门先行：保护期、间隔、频率、冷却任一不过就不触发；触发只进事件流
 * 与待回应列表，不扣钱、不冻结门店，玩家不点接受交易就不存在。 */
function acqOwnStores() {
  try { return (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { return []; }
}
function acqOwnStoreById(id) {
  var list = acqOwnStores();
  for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
  return null;
}
/* 30 天经营支出（元）：优先读总账逐日汇总近 30 天经营科目出账（食材/人力/
 * 房租/水电/税费/其他/利息/退款，不含借款进出）；账目不足一周时按门店
 * 日营收−日利润推日成本、按全公司门店数放大；再没有就用人力月成本兜底。 */
function acqOpExpense30Yuan(day) {
  day = (typeof day === 'number') ? day : acqDay();
  try {
    var jd = GAME.state.money && GAME.state.money.journalDaily;
    if (jd) {
      var accts = ['food', 'labor', 'rent', 'util', 'tax', 'misc', 'interest', 'refund'];
      var totalC = 0, days = 0;
      for (var d = day - 29; d <= day; d++) {
        var rec = jd[d]; if (!rec) continue;
        days++;
        var ba = rec.byAcct || {};
        accts.forEach(function (a) {
          var v = ba[a]; if (v == null) return;
          var net = (typeof v === 'number') ? v : ((v.inC || 0) - (v.outC || 0));
          if (net < 0) totalC += -net;
        });
      }
      if (days >= 7 && totalC > 0) return Math.round(totalC * 30 / days / 100);
    }
  } catch (e) {}
  var list = acqOwnStores();
  if (list.length) {
    var dailyCost = list.reduce(function (n, s) { return n + Math.max(0, (s.revenue || 0) - (typeof s.profit === 'number' ? s.profit : 0)); }, 0);
    var total = list.length;
    try { total = Math.max(list.length, GAME.state.stores.total || list.length); } catch (e) {}
    if (dailyCost > 0) return Math.round(dailyCost * (total / list.length) * 30);
  }
  try { if (GAME.sel && GAME.sel.laborCost) return Math.round(GAME.sel.laborCost() || 0); } catch (e) {}
  return 0;
}
function acqHasOverdue() {
  try {
    var bank = GAME.state.bank;
    if (bank && Array.isArray(bank.bankLoans) && bank.bankLoans.some(function (ln) {
      return ln && (ln.status === 'overdue' || (Array.isArray(ln.schedule) && ln.schedule.some(function (i) { return i.status === '逾期'; })));
    })) return true;
  } catch (e) {}
  var st = acqState();
  if (st.deals.some(function (d) { return acqSchedule(d).some(function (i) { return i.status === '逾期'; }); })) return true;
  try {
    if (GAME.sel && typeof GAME.sel.creditBankFeed === 'function') {
      var feed = GAME.sel.creditBankFeed();
      if (feed && feed.repay && (feed.repay.openOverdue || 0) > 0) return true;
    }
  } catch (e) {}
  return false;
}
/* 估值低谷：最新一份估值报告中枢较历史峰值跌逾 35%；读不到报告返回 null，
 * 闸门只用现金/逾期口径（汇报里写明）。 */
function acqValDropRate() {
  try {
    var vs = (typeof vstate === 'function') ? vstate() : GAME.state.valuation;
    var reports = (vs && vs.reports) || [];
    var mids = reports.map(function (r) { return r && r.synth ? r.synth.midC : null; }).filter(function (v) { return typeof v === 'number' && v > 0; });
    if (mids.length < 2) return null;
    var peak = Math.max.apply(null, mids), latest = mids[mids.length - 1];
    return peak > 0 ? 1 - latest / peak : null;
  } catch (e) { return null; }
}
function acqRivalStateOrNull() {
  try { if (typeof rivalState === 'function') return rivalState(); } catch (e) {}
  try { return (GAME.state && GAME.state.rivals) || null; } catch (e) { return null; }
}
function acqInboundGate(day) {
  var st = acqState();
  day = (typeof day === 'number') ? day : acqDay();
  var out = { ok: false, why: '', trigger: null, day: day };
  if (day <= st.protectUntil) { out.why = 'protect'; return out; }
  if (st.inbound.some(function (x) { return x.state === '待回应'; })) { out.why = 'pending'; return out; }
  if (day < (st.inboundCoolUntil || 0)) { out.why = 'cool'; out.coolUntil = st.inboundCoolUntil; return out; }
  var lastDay = 0, windowCount = 0;
  st.inbound.forEach(function (x) {
    if (typeof x.day !== 'number') return;
    if (x.day > lastDay) lastDay = x.day;
    if (day - x.day < ACQ_PARAMS.inboundWindowDays && x.day <= day) windowCount++;
  });
  out.lastDay = lastDay; out.windowCount = windowCount;
  if (lastDay && day - lastDay < ACQ_PARAMS.inboundGapDays) { out.why = 'gap'; return out; }
  if (windowCount >= ACQ_PARAMS.inboundMaxPerWindow) { out.why = 'window'; return out; }
  var expense30 = acqOpExpense30Yuan(day);
  var cash = acqCashYuan();
  out.expense30Yuan = expense30; out.cashYuan = cash;
  out.cashDays = expense30 > 0 ? Math.round(cash / (expense30 / 30) * 10) / 10 : null;
  var overdue = acqHasOverdue();
  var valDrop = acqValDropRate();
  out.overdue = overdue; out.valDropRate = valDrop;
  var distress = overdue || (expense30 > 0 && cash < expense30);
  var lowVal = valDrop != null && valDrop > ACQ_PARAMS.inboundValDropRate;
  var tight = expense30 > 0 && cash < expense30 * (ACQ_PARAMS.inboundTightCashDays / 30);
  var expanding = false;
  var rst = acqRivalStateOrNull();
  if (rst && Array.isArray(rst.stores)) expanding = rst.stores.some(function (rs) { return rs.state === '筹备中'; });
  out.expanding = expanding;
  out.trigger = distress ? 'distress' : lowVal ? 'valuation' : (tight && expanding) ? 'expansion' : null;
  if (!out.trigger) { out.why = 'no-trigger'; return out; }
  out.ok = true;
  return out;
}
/* 我方门店参考价（分）：日营收/日利润年化；盈利店按年利润 5 倍并钳在
 * 年营收 35%–90%，亏损店按年营收三成计点位与租约价值；健康修正。 */
function acqStoreRefC(store) {
  var annualRevC = Math.max(0, (store.revenue || 0)) * 365 * 100;
  var annualProfitC = (typeof store.profit === 'number' ? store.profit : 0) * 365 * 100;
  var refC;
  if (annualProfitC > 0) refC = acqClamp(annualProfitC * 5, annualRevC * 0.35, annualRevC * 0.90);
  else refC = annualRevC * 0.30;
  var health = (typeof store.health === 'number') ? store.health : 80;
  refC = refC * (0.70 + health * 0.004);
  return acqRoundThousandYuanC(Math.max(refC, ACQ_PARAMS.inboundOfferFloorYuan * 100));
}
function acqPickInboundStore() {
  var list = acqOwnStores().filter(function (s) {
    return s && s.name && ['已关店', '已关闭', '停业', '关闭'].indexOf(s.status) < 0;
  });
  if (list.length <= 1) return null; // 至少留一家店，不把公司卖空
  var scored = list.map(function (s) {
    var margin = (s.revenue || 0) > 0 && typeof s.profit === 'number' ? s.profit / s.revenue : 0;
    var score = (typeof s.health === 'number' ? s.health : 80) + acqClamp(margin * 100, -30, 30);
    return { store: s, score: score };
  });
  scored.sort(function (a, b) { return a.score - b.score; });
  return scored[0].store;
}
function acqMaybeInbound(st, day) {
  var gate = acqInboundGate(day);
  if (!gate.ok) return null;
  var rst = acqRivalStateOrNull();
  if (!rst || !Array.isArray(rst.brands) || !rst.brands.length) return null; // 对手不在场不编造买家
  var store = acqPickInboundStore();
  if (!store) return null;
  var refC = acqStoreRefC(store);
  var rate = gate.trigger === 'distress' ? ACQ_PARAMS.inboundOfferRateDistress : ACQ_PARAMS.inboundOfferRateTight;
  var offerC = Math.max(ACQ_PARAMS.inboundOfferFloorYuan * 100, acqRoundThousandYuanC(refC * rate));
  var ceilingC = acqRoundThousandYuanC(refC * ACQ_PARAMS.inboundCeilingRate);
  /* 触发方：现金最健康的对手，且真付得起（上限不超其现金八成） */
  var brands = rst.brands.slice().sort(function (a, b) { return (b.cash || 0) - (a.cash || 0); });
  var brand = null;
  for (var i = 0; i < brands.length; i++) {
    if ((brands[i].cash || 0) * 100 >= ceilingC / 0.8) { brand = brands[i]; break; }
  }
  if (!brand) return null;
  st.seq++;
  var x = {
    id: 'ACQI' + st.seq, fromBrandId: brand.id, brandName: brand.name,
    targetKind: 'store', targetStoreId: store.id, storeName: store.name,
    city: store.city || '', zone: store.zone || '', kind: store.kind || '',
    amtC: offerC, firstOfferC: offerC, refC: refC, ceilingC: ceilingC,
    day: day, expireDay: day + ACQ_PARAMS.inboundExpireDays, state: '待回应',
    round: 0, myAskC: 0, trigger: gate.trigger,
    buyerStyle: acqFounderStyle(brand.id, ceilingC, offerC, 1),
    log: [{ round: 0, who: brand.name, amtC: offerC, day: day, note: '递来收购意向' }],
    outcome: '', consequence: null,
  };
  st.inbound.push(x);
  acqFeed(brand.name + '派人递了话：想出 ' + acqMoneyC(offerC) + ' 收购「' + store.name + '」，' + acqFmtDate(x.expireDay) + ' 前答复。卖不卖全看我方，不回话就当没这回事。去战略数据中心「对手来谈」里看。');
  acqEmit('inbound', { inboundId: x.id, brandId: brand.id, storeId: store.id, amtC: offerC });
  return x;
}
function acqInboundById(id) {
  var st = acqState();
  for (var i = 0; i < st.inbound.length; i++) if (String(st.inbound[i].id) === String(id)) return st.inbound[i];
  return null;
}
/* 界面/核对用视图：不带对方出价上限与参考价（谈判底线不外露） */
function acqInboundList() {
  return acqState().inbound.slice().reverse().map(function (x) {
    return {
      id: x.id, brandName: x.brandName || '', fromBrandId: x.fromBrandId || '',
      storeName: x.storeName || '', targetStoreId: x.targetStoreId, city: x.city || '', zone: x.zone || '',
      amtC: x.amtC, firstOfferC: x.firstOfferC || x.amtC, day: x.day, expireDay: x.expireDay,
      state: x.state, round: x.round || 0, maxRounds: ACQ_PARAMS.inboundMaxRounds,
      myAskC: x.myAskC || 0, outcome: x.outcome || '',
      buyerStyle: x.buyerStyle || acqFounderStyle(x.fromBrandId, x.ceilingC || x.amtC, x.amtC, (x.round || 0) + 1),
      consequence: x.consequence ? x.consequence.text : '',
      log: (x.log || []).slice(),
    };
  });
}
function acqExpireInbound(st, day) {
  st.inbound.forEach(function (x) {
    if (x.state === '待回应' && day > x.expireDay) {
      x.state = '已过期';
      x.outcome = '一直没答复，对方的收购意向过期作废';
      st.inboundCoolUntil = Math.max(st.inboundCoolUntil || 0, x.day + ACQ_PARAMS.inboundGapDays);
      acqFeed((x.brandName || '对方') + '收购「' + (x.storeName || '我方门店') + '」的意向到期了，没等到答复，这事就此作罢。');
      acqEmit('inboundExpire', { inboundId: x.id });
    }
  });
}
/* 拒绝后的真实后续：先试贴身开店、再试挖角（都走 rivals 既有动作与闸门），
 * 都落不了地就让对方把下一步动作提前、动态里写明在重新盘算。 */
function acqInboundConsequence(st, x, day) {
  var brandName = x.brandName || '对方';
  var store = acqOwnStoreById(x.targetStoreId);
  var rst = acqRivalStateOrNull();
  var brand = null;
  if (rst && Array.isArray(rst.brands)) rst.brands.forEach(function (b) { if (b.id === x.fromBrandId) brand = b; });
  var cons = null;
  try {
    if (typeof rivalOpenStore === 'function' && x.fromBrandId) {
      var rs = rivalOpenStore(x.fromBrandId, { anchorStoreId: x.targetStoreId });
      if (rs) cons = { type: '贴身开店', text: brandName + '转头要在「' + (x.storeName || '') + '」附近开新店，' + acqFmtDate(rs.openDay) + ' 开业' };
    }
  } catch (e) {}
  if (!cons) {
    try {
      if (typeof rivalPoachStart === 'function' && x.fromBrandId) {
        var p = rivalPoachStart(x.fromBrandId);
        if (p) cons = { type: '挖角', text: brandName + '转头找上了我方的人，开价挖角' };
      }
    } catch (e) {}
  }
  if (!cons) {
    if (brand) {
      brand.nextActDay = Math.min(brand.nextActDay || (day + 999), day + 7);
      brand.dynamic = '刚被行无疆回绝收购' + (x.storeName || '门店') + '，正在重新盘算下一步';
      try { if (typeof rivalLog === 'function') rivalLog(rst, brand.id, 'inbound-rejected', brandName + '收购' + (x.storeName || '') + '被回绝，接下来会换个打法', day); } catch (e) {}
    }
    cons = { type: '蓄势', text: brandName + '把话收了回去，接下来怕是会换个打法盯着' + (store ? '「' + store.name + '」一带' : '我方') };
  }
  x.consequence = cons;
  return cons;
}
function acqInboundAccept(st, x, priceC, day) {
  var store = acqOwnStoreById(x.targetStoreId);
  if (!store) { x.state = '已作废'; x.outcome = '这家店已经不在我方名下了，意向作废'; return { ok: false, reason: x.outcome }; }
  priceC = acqRoundYuanC(priceC);
  var brandName = x.brandName || '对方';
  /* 员工去向：一半转同品牌其他店（向上取整），其余协商解除付安置费 */
  var staffN = Math.max(0, Math.round(store.staff || 0));
  var others = acqOwnStores().filter(function (s) {
    return String(s.id) !== String(store.id) && String(s.brandId || '') === String(store.brandId || '');
  });
  var transferred = others.length ? Math.ceil(staffN / 2) : 0;
  var released = staffN - transferred;
  var severC = acqRoundYuanC(released * ACQ_PARAMS.severWageYuan * ACQ_PARAMS.inboundSeverMonths * 100);
  /* 对价先真入公司账户，再付安置费（钱不够付安置费时如实记欠付） */
  var earn = acqCompanyEarnC(priceC, '出售门店对价：' + store.name + '（' + brandName + '收购）', x.id);
  if (!earn.ok) return { ok: false, reason: '对价入账没办成，这笔交易先停下' };
  var severPaidC = 0, severUnpaidC = 0;
  if (severC > 0) {
    var sv = acqCompanyPayC(severC, '出售门店员工安置费：' + store.name, x.id);
    if (sv.ok) severPaidC = severC; else severUnpaidC = severC;
  }
  /* 岗位个体去向（emp3）与花名册（employees.list）：一半转店、其余离职 */
  try {
    var emp3 = GAME.state.sim2 && GAME.state.sim2.emp3;
    var staffList = (emp3 && emp3.staff && Array.isArray(emp3.staff[store.id])) ? emp3.staff[store.id] : null;
    if (staffList) {
      staffList.forEach(function (e, i) {
        if (i % 2 === 0 && others.length) {
          var dest = others[Math.floor(i / 2) % others.length];
          if (!Array.isArray(emp3.staff[dest.id])) emp3.staff[dest.id] = [];
          emp3.staff[dest.id].push(e);
        }
      });
      delete emp3.staff[store.id];
    }
  } catch (e) {}
  try {
    var emps = (GAME.state.employees && GAME.state.employees.list) || [];
    var seen = 0;
    emps.forEach(function (e) {
      if (!e) return;
      var mine = (e.storeId != null && String(e.storeId) === String(store.id)) || e.dept === store.name;
      if (!mine) return;
      seen++;
      if (seen % 2 === 1 && others.length) {
        e.storeId = others[0].id;
        if (e.dept === store.name) e.dept = others[0].name;
      } else e.status = '离职';
    });
  } catch (e) {}
  if (others.length && transferred > 0) others[0].staff = (others[0].staff || 0) + transferred;
  /* 门店真实退出：名单、总数、广州数、按城数一起减；牌子名下同步摘除 */
  try {
    var list = GAME.state.stores.list;
    for (var i = list.length - 1; i >= 0; i--) if (String(list[i].id) === String(store.id)) list.splice(i, 1);
    GAME.state.stores.total = Math.max(0, (GAME.state.stores.total || 0) - 1);
    if (store.city === '广州') GAME.state.stores.gz = Math.max(0, (GAME.state.stores.gz || 0) - 1);
    else if (GAME.state.stores.byCity && GAME.state.stores.byCity[store.city]) GAME.state.stores.byCity[store.city]--;
  } catch (e) {}
  try {
    var bl = (GAME.state.brands && GAME.state.brands.list) || [];
    bl.forEach(function (b) {
      if (!b) return;
      if (Array.isArray(b.storeIds)) b.storeIds = b.storeIds.filter(function (id) { return String(id) !== String(store.id); });
      if (b.handover && Array.isArray(b.handover.storeIds)) b.handover.storeIds = b.handover.storeIds.filter(function (id) { return String(id) !== String(store.id); });
    });
  } catch (e) {}
  st.holdings.forEach(function (h) {
    if (h && Array.isArray(h.storeIds)) h.storeIds = h.storeIds.filter(function (id) { return String(id) !== String(store.id); });
  });
  /* 孤儿引用清理（照 v2.24 关店回炉）：口碑构成、外卖店面、骑手、在途单、配送范围 */
  try {
    var cust = GAME.state.customers;
    if (cust) { if (cust.mix) delete cust.mix[store.id]; if (cust.rep) delete cust.rep[store.id]; }
  } catch (e) {}
  try {
    var plats = GAME.state.platforms;
    if (plats && Array.isArray(plats.storefronts)) plats.storefronts.forEach(function (f) {
      if (f && String(f.storeId) === String(store.id) && f.status === '营业中') { f.status = '已关店'; f.closedDay = day; }
    });
  } catch (e) {}
  try {
    var deliv = GAME.state.delivery;
    if (deliv) {
      if (Array.isArray(deliv.orders) && typeof delivCancelOrder === 'function') {
        deliv.orders.filter(function (o) {
          return o && String(o.storeId) === String(store.id)
            && ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0;
        }).forEach(function (o) { try { delivCancelOrder(o.id, 'refused'); } catch (e) {} });
      }
      if (Array.isArray(deliv.riders)) deliv.riders.forEach(function (r) {
        if (r && r.provider === 'self' && String(r.storeId) === String(store.id)) r.storeId = others.length ? others[0].id : null;
      });
      if (Array.isArray(deliv.zones)) deliv.zones = deliv.zones.filter(function (z) { return !z || String(z.storeId) !== String(store.id); });
      if (deliv._foodByStore) delete deliv._foodByStore[store.id];
    }
  } catch (e) {}
  /* 对手在该商圈落点：原址换牌营业，对手现金付对价，竞争压力当日重算 */
  var rivalStoreId = null;
  var rst = acqRivalStateOrNull();
  if (rst && Array.isArray(rst.brands) && Array.isArray(rst.stores)) {
    var brand = null;
    rst.brands.forEach(function (b) { if (b.id === x.fromBrandId) brand = b; });
    if (brand) {
      brand.cash = (brand.cash || 0) - priceC / 100;
      brand.storesGZ = (brand.storesGZ || 0) + 1;
      brand.dynamic = '刚买下行无疆的' + store.name + '，换牌营业';
      rst.seq = (rst.seq || 0) + 1;
      var zoneCore = String(store.zone || store.city || '广州').replace(/商圈$/, '');
      var rname = brandName + '·' + zoneCore + '店';
      if (rst.stores.some(function (rs) { return rs.name === rname; })) rname = brandName + '·' + zoneCore + '新店';
      var anchor = null;
      acqOwnStores().forEach(function (s) { if (!anchor && s.city === store.city) anchor = s; });
      var rsNew = {
        id: 'rs-' + brand.id + '-acq' + rst.seq, brandId: brand.id, name: rname,
        zone: store.zone || '', kind: brand.kind || store.kind || '',
        lat: (typeof store.lat === 'number') ? store.lat : null,
        lng: (typeof store.lng === 'number') ? store.lng : null,
        anchorStoreId: anchor ? anchor.id : null, distKm: 0.4,
        state: '营业中', openDay: day, promoUntil: 0, promoStartDay: 0,
        promoKind: '', promoChannel: 'dinein', seats: store.seats || 60,
        acquiredFromStoreId: store.id, acquiredDay: day,
      };
      rst.stores.push(rsNew);
      rivalStoreId = rsNew.id;
      try { if (typeof rivalLog === 'function') rivalLog(rst, brand.id, 'inbound-buy', brandName + '买下行无疆' + store.name + '，对价 ' + acqMoneyC(priceC), day); } catch (e) {}
      try { if (typeof rivalRecomputePressure === 'function') rivalRecomputePressure(rst, day); } catch (e) {}
      try { if (typeof rivalSyncBIZ === 'function') rivalSyncBIZ(); } catch (e) {}
    }
  }
  /* 成交回写可比交易库（§9，只追加；卖方是我方、买方是对手） */
  try {
    var vst = (typeof vstate === 'function') ? vstate() : GAME.state.valuation;
    if (vst) {
      if (!Array.isArray(vst.compTx)) vst.compTx = [];
      var annualRevC = Math.max(0, (store.revenue || 0)) * 365 * 100;
      var annualProfitC = (typeof store.profit === 'number' ? store.profit : 0) * 365 * 100;
      vst.compTx.push({
        day: day, target: store.name, targetDesc: store.name + '（1 家店 · ' + (store.city || '') + (store.zone || '') + '）',
        parties: brandName + ' ← 行无疆', type: 'control', typeLabel: '控制权',
        priceC: priceC, revC: annualRevC, ebitdaC: annualProfitC,
        evEbitdaBp: annualProfitC > 0 ? Math.round(priceC / annualProfitC * 10000) : null,
        evRevBp: annualRevC > 0 ? Math.round(priceC / annualRevC * 10000) : null,
        marketState: '震荡', sourceEventId: 'ACQ-EV-' + x.id, dealId: x.id,
      });
    }
  } catch (e) {}
  x.state = '已成交'; x.closedDay = day; x.finalPriceC = priceC;
  x.transferred = transferred; x.released = released;
  x.severanceC = severPaidC; x.severanceUnpaidC = severUnpaidC;
  x.rivalStoreId = rivalStoreId;
  x.outcome = '以 ' + acqMoneyC(priceC) + ' 卖给' + brandName + '，' + transferred + ' 名员工转到同品牌其他店、' + released + ' 名协商解除';
  x.log.push({ round: x.round || 0, who: '我方', amtC: priceC, day: day, note: '接受成交' });
  acqFeed('「' + store.name + '」以 ' + acqMoneyC(priceC) + ' 卖给了' + brandName + '，对价已进公司账户' + (severPaidC ? '，员工安置费付了 ' + acqMoneyC(severPaidC) : '') + '。' + transferred + ' 名员工转到其他店，' + released + ' 名协商解除。那家店换上' + brandName + '的招牌照常营业。');
  try { if (GAME.emit) GAME.emit('stores', { type: 'remove', store: store }); } catch (e) {}
  acqEmit('inboundAccept', { inboundId: x.id, priceC: priceC, storeId: store.id });
  return { ok: true, inboundId: x.id, reply: 'accepted', priceC: priceC, transferred: transferred, released: released, severanceC: severPaidC, severanceUnpaidC: severUnpaidC, rivalStoreId: rivalStoreId, note: x.outcome };
}
function acqRespondInbound(id, action, counterAmtC) {
  var st = acqState();
  var x = acqInboundById(id);
  if (!x) return { ok: false, reason: '没有这条收购意向' };
  var day = acqDay();
  if (x.state !== '待回应') return { ok: false, reason: '这条意向已经' + x.state + '了' };
  if (day > x.expireDay) {
    acqExpireInbound(st, day);
    return { ok: false, reason: '这条意向已经过期作废了' };
  }
  var act = { accept: 'accept', '接受': 'accept', counter: 'counter', '还价': 'counter', reject: 'reject', '拒绝': 'reject' }[action];
  if (!act) return { ok: false, reason: '只能接受、还价或拒绝' };
  if (act === 'accept') return acqInboundAccept(st, x, x.amtC, day);
  if (act === 'reject') {
    x.state = '已拒绝'; x.closedDay = day;
    x.outcome = '我方回绝了' + (x.brandName || '对方') + '的收购意向';
    st.inboundCoolUntil = Math.max(st.inboundCoolUntil || 0, day + ACQ_PARAMS.inboundRejectCoolDays);
    x.log.push({ round: x.round || 0, who: '我方', amtC: 0, day: day, note: '回绝' });
    var cons = acqInboundConsequence(st, x, day);
    acqFeed('回绝了' + (x.brandName || '对方') + '收购「' + (x.storeName || '') + '」的意向。' + cons.text + '。');
    acqEmit('inboundReject', { inboundId: x.id, consequence: cons.type });
    return { ok: true, inboundId: x.id, reply: 'rejected', consequence: cons, coolUntil: st.inboundCoolUntil, note: '已经回绝。' + cons.text + '。对方 ' + ACQ_PARAMS.inboundRejectCoolDays + ' 天内不会再来谈收购。' };
  }
  /* 还价：至多 3 轮，对方按让步节奏往其上限靠；要价太高对方退场 */
  var askC = acqRoundYuanC(counterAmtC);
  if (askC <= 0) return { ok: false, reason: '先填一个还价金额' };
  if (askC <= x.amtC) return acqInboundAccept(st, x, askC, day);
  if ((x.round || 0) >= ACQ_PARAMS.inboundMaxRounds) {
    x.state = '已谈崩'; x.closedDay = day;
    x.outcome = '谈了 ' + ACQ_PARAMS.inboundMaxRounds + ' 轮没谈拢，对方收回意向';
    st.inboundCoolUntil = Math.max(st.inboundCoolUntil || 0, day + ACQ_PARAMS.inboundBreakCoolDays);
    acqFeed('和' + (x.brandName || '对方') + '谈「' + (x.storeName || '') + '」谈了 ' + ACQ_PARAMS.inboundMaxRounds + ' 轮没谈拢，对方收回了收购意向。');
    acqEmit('inboundBreak', { inboundId: x.id });
    return { ok: true, inboundId: x.id, reply: 'broken', note: '已经谈满 ' + ACQ_PARAMS.inboundMaxRounds + ' 轮，对方收回意向，这事谈崩了。' };
  }
  x.round = (x.round || 0) + 1;
  x.myAskC = askC;
  x.log.push({ round: x.round, who: '我方', amtC: askC, day: day, note: '第 ' + x.round + ' 轮还价' });
  var ceilingC = x.ceilingC || Math.round((x.refC || x.amtC) * ACQ_PARAMS.inboundCeilingRate);
  if (askC > ceilingC * ACQ_PARAMS.inboundWalkAwayMult) {
    x.state = '已谈崩'; x.closedDay = day;
    x.outcome = '我方要价太高，' + (x.brandName || '对方') + '知难而退';
    st.inboundCoolUntil = Math.max(st.inboundCoolUntil || 0, day + ACQ_PARAMS.inboundRejectCoolDays);
    acqFeed('我方给「' + (x.storeName || '') + '」要价 ' + acqMoneyC(askC) + '，' + (x.brandName || '对方') + '觉得吃不下，收回了收购意向。');
    acqEmit('inboundBreak', { inboundId: x.id });
    return { ok: true, inboundId: x.id, reply: 'broken', round: x.round, note: '要价太高，对方知难而退，收回了意向。' };
  }
  if (askC <= ceilingC && askC <= x.amtC * 1.08) return acqInboundAccept(st, x, askC, day);
  var concede = ACQ_PARAMS.inboundConcedeRates[Math.min(x.round - 1, ACQ_PARAMS.inboundConcedeRates.length - 1)];
  /* v2.43：买方创始人性格定加价速度——务实肯让步、加价干脆，
   * 强硬保守咬得紧、每轮只挪一点。读不到性格时保留旧微调。 */
  var buyerStyle = acqFounderStyle(x.fromBrandId, ceilingC, x.amtC, x.round);
  if (buyerStyle) x.buyerStyle = buyerStyle;
  if (buyerStyle && buyerStyle.concede != null) {
    concede = acqClamp(concede * (0.55 + 0.9 * buyerStyle.concede), 0.12, 0.65);
  } else {
    try {
      var rst2 = acqRivalStateOrNull();
      var bb = null;
      if (rst2 && Array.isArray(rst2.brands)) rst2.brands.forEach(function (b) { if (b.id === x.fromBrandId) bb = b; });
      if (bb && typeof bb.aggr === 'number') concede = acqClamp(concede + (60 - bb.aggr) / 500, 0.15, 0.60);
    } catch (e) {}
  }
  var counterC = Math.min(ceilingC, acqRoundThousandYuanC(x.amtC + (Math.min(askC, ceilingC) - x.amtC) * concede));
  if (counterC <= x.amtC) counterC = Math.min(ceilingC, x.amtC + 100000);
  if (counterC >= askC) return acqInboundAccept(st, x, askC, day);
  x.amtC = counterC;
  x.log.push({ round: x.round, who: x.brandName || '对方', amtC: counterC, day: day, note: '对方加价' + (buyerStyle ? '（' + (buyerStyle.founderName || '对方') + '，' + buyerStyle.trait + '，' + buyerStyle.concedeLabel + '）' : '') });
  acqEmit('inboundCounter', { inboundId: x.id, amtC: counterC, round: x.round });
  var lastRound = x.round >= ACQ_PARAMS.inboundMaxRounds;
  return {
    ok: true, inboundId: x.id, reply: 'counter', amtC: counterC, round: x.round,
    buyerStyle: buyerStyle || null,
    note: (buyerStyle ? (buyerStyle.founderName || '对方') + '（' + buyerStyle.trait + '，' + buyerStyle.concedeLabel + '），' : '') + (x.brandName || '对方') + '加到 ' + acqMoneyC(counterC) + '（第 ' + x.round + ' 轮）' +
      (lastRound ? '，这是对方最后一口价：接受就成交，再还价就谈崩。' : '。接受这个价就成交，也可以再还一轮（最多 ' + ACQ_PARAMS.inboundMaxRounds + ' 轮）。') +
      acqFmtDate(x.expireDay) + ' 前答复，过期作废。',
  };
}

/* ================= 并购贷入口（§7，v2.26） =================
 * 额度、报价、审批、放款、还款全在 bank 域；这里只对着交易编排：
 * 成交价定下后可申请，默认以买下的店与股权作抵押，一笔交易只批一笔。 */
function acqLoanBankList() {
  try {
    if (typeof BANK_PARAMS !== 'undefined' && Array.isArray(BANK_PARAMS.banks))
      return BANK_PARAMS.banks.map(function (b) { return { id: b.id, name: b.name }; });
  } catch (e) {}
  try {
    var mainId = GAME.state.bank && GAME.state.bank.mainBankId;
    if (mainId) return [{ id: mainId, name: '基本户银行' }];
  } catch (e) {}
  return [];
}
function acqDealLoan(dealId) {
  var out = { application: null, loan: null };
  try {
    var bank = GAME.state.bank;
    if (!bank) return out;
    (bank.applications || []).forEach(function (a) { if (a.kind === 'acq' && a.dealId === dealId && a.status === '审批中') out.application = a; });
    (bank.bankLoans || []).forEach(function (ln) { if (ln.kind === 'acq' && ln.dealId === dealId && (ln.status === 'active' || ln.status === 'overdue')) out.loan = ln; });
  } catch (e) {}
  return out;
}
function acqLoanQuote(dealId, bankId, amountC, years) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  if (!deal.priceC) return { ok: false, reason: '先把成交价定下来，银行才好核并购贷款额度' };
  var banks = acqLoanBankList();
  if (!banks.length) return { ok: false, reason: '银行那边还没准备好，先把交易谈完' };
  if (!bankId) { try { bankId = GAME.state.bank && GAME.state.bank.mainBankId; } catch (e) {} }
  bankId = bankId || banks[0].id;
  years = acqClamp(Math.round(+years || 3), 3, 5);
  var priceYuan = Math.round(deal.priceC / 100);
  var amountYuan = amountC ? Math.floor(amountC / 100 / 10000) * 10000 : Math.floor(priceYuan * 0.5 / 10000) * 10000;
  var quote = null;
  try {
    if (typeof bankAcqQuote === 'function') quote = bankAcqQuote(bankId, { amount: amountYuan, priceYuan: priceYuan, collateralValue: priceYuan });
    else if (GAME.sel && GAME.sel.bankAcqQuote) quote = GAME.sel.bankAcqQuote(bankId, { amount: amountYuan, priceYuan: priceYuan, collateralValue: priceYuan });
  } catch (e) { quote = null; }
  if (!quote) return { ok: false, reason: '银行那边还没准备好，先把交易谈完' };
  var periods = years * 4;
  var eachYuan = amountYuan > 0 ? Math.floor(amountYuan / periods) : 0;
  return {
    ok: true, dealId: dealId, bankId: bankId, bankName: quote.bankName, years: years,
    priceC: deal.priceC, capC: (quote.capByPrice || 0) * 100, capYuan: quote.capByPrice || 0,
    amountYuan: amountYuan, rate: quote.rate, approveDays: quote.approveDays,
    periods: periods, eachPrincipalYuan: eachYuan,
    schedulePreview: '按季还本 ' + periods + ' 期，每期本金约 ' + acqMoneyC(eachYuan * 100) + '，利息按年利率 ' + (quote.rate * 100).toFixed(2) + '% 逐日算、随现金扣',
  };
}
function acqApplyLoan(dealId, amountC, years, bankId, opts) {
  opts = opts || {};
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  if (ACQ_PARAMS.acqLoanStages.indexOf(deal.stage) < 0) return { ok: false, reason: '成交价定下来、签约前后才能申请并购贷款' };
  if (Math.round(+years || 0) < 3 || Math.round(+years || 0) > 5) return { ok: false, reason: '并购贷款期限只能选 3–5 年' };
  var q = acqLoanQuote(dealId, bankId, amountC, years);
  if (!q.ok) return q;
  var amountYuan = Math.floor((+amountC || 0) / 100 / 10000) * 10000;
  if (amountYuan < 10000) return { ok: false, reason: '先填申请金额（至少 ¥1 万）' };
  var t = acqTargetById(deal.targetRef);
  var name = deal.targetName || (t ? t.name : deal.targetRef);
  var res = null;
  try {
    var applyFn = (GAME.mut && GAME.mut.bank && GAME.mut.bank.applyAcqLoan) || (typeof bankApplyAcqLoan === 'function' ? bankApplyAcqLoan : null);
    if (!applyFn) return { ok: false, reason: '银行那边还没准备好，先把交易谈完' };
    res = applyFn(q.bankId, amountYuan, q.years, {
      dealId: dealId, priceYuan: Math.round(deal.priceC / 100),
      collateralValue: Math.round(deal.priceC / 100), collateralType: 'store',
      purpose: '收购「' + name + '」', rateType: opts.rateType === 'float' ? 'float' : 'fixed',
    });
  } catch (e) { res = null; }
  if (!res) return { ok: false, reason: '银行申请没递上去，过会儿再试' };
  if (!res.ok) return res;
  deal.loan = {
    bankId: q.bankId, bankName: q.bankName, amountC: amountYuan * 100, years: q.years,
    rate: res.rate, appId: res.application ? res.application.id : null, day: acqDay(),
  };
  acqEmit('acqLoan', { dealId: dealId, amountYuan: amountYuan, years: q.years });
  return {
    ok: true, dealId: dealId, bankName: q.bankName, amountYuan: amountYuan, years: q.years,
    rate: res.rate, approveDays: res.approveDays,
    note: '已向' + q.bankName + '申请并购贷款 ' + acqMoneyC(amountYuan * 100) + '（' + q.years + ' 年，年利率 ' + (res.rate * 100).toFixed(2) + '%，签约锁定），约 ' + res.approveDays + ' 天出结果，放款直接进公司账户。' + q.schedulePreview + '。',
  };
}


/* ================= 对手品牌整体收购（§3.2，v2.27 做实） =================
 * 对某个对手品牌发起整体收购：全部门店 + 牌子一起谈。标的快照
 * 按独立标的同形状生成（stores/askC/reportedRevC/trueRevC/repEst/
 * segAffinity/issues/reason），挂在交易上不进转让市场，谈判（至多
 * 3 轮）、分期、对赌、并购贷、交割并店全共用单店链路。
 * 估值：单店年营收照对手日结口径年化（座位×翻台 4.5×价格指数
 * ×品质×客单价 ¥33），利润率按品质与价格指数定；品牌要价 =
 * 全部门店年利润 × 5.5–7 倍（品质越高倍数越高）+ 牌子溢价一成。
 * 已落地图的对手实体店原样进快照，其余广州店按商圈种子补齐到
 * 品牌广州店数，交割时全部门店真实并入。 */
var ACQ_BRAND_ZONES = ['珠江新城', '客村', '江南西', '北京路', '上下九', '员村', '赤岗', '大学城', '西关', '体育西', '天河城', '琶洲'];
function acqBrandMargin(brand) {
  return acqClamp(((brand.quality || 70) - 50) / 300 + ((brand.priceIdx || 1) - 1) * 0.1, 0.02, 0.20);
}
function acqBrandStoreRevYrC(brand, seats) {
  return acqRoundYuanC(seats * 4.5 * (brand.priceIdx || 1) * ((brand.quality || 70) / 100) * 33 * 365 * 100);
}
function acqRivalBrandById(brandId) {
  var rs = acqRivalStateOrNull();
  if (!rs || !Array.isArray(rs.brands)) return null;
  for (var i = 0; i < rs.brands.length; i++) if (rs.brands[i].id === brandId) return rs.brands[i];
  return null;
}
/* 品牌 30 天经营支出估算（困境判定）：全部门店月营收 × 成本率 */
function acqBrandExpense30Yuan(brand, storeCount, revYrC) {
  return Math.round((revYrC / 100) / 12 * (1 - acqBrandMargin(brand)));
}
function acqBuildBrandSnapshot(brand) {
  var rs = acqRivalStateOrNull();
  var day = acqDay();
  var rng = acqRng(acqHash('acqbrand|' + brand.id + '|' + day));
  var mapped = rs && Array.isArray(rs.stores)
    ? rs.stores.filter(function (s) { return s.brandId === brand.id && s.state === '营业中'; }) : [];
  var prep = rs && Array.isArray(rs.stores)
    ? rs.stores.filter(function (s) { return s.brandId === brand.id && s.state === '筹备中'; }) : [];
  var total = Math.max(mapped.length, brand.storesGZ || 0);
  var margin = acqBrandMargin(brand);
  var stores = [], trueRevC = 0, trueEbitdaC = 0, rentC = 0;
  function pushStore(zone, seats, rivalStoreId, lat, lng) {
    var area = Math.round(seats * (1.6 + rng() * 0.8));
    var rentMoC = acqRoundYuanC(area * (200 + rng() * 120) * 100);
    rentMoC = Math.max(1500000, Math.min(12000000, rentMoC));
    var revYrC = acqBrandStoreRevYrC(brand, seats);
    var ebitdaYrC = Math.round(revYrC * margin);
    stores.push({
      zone: zone, city: '广州', kind: brand.kind || '粤菜', area: area, seats: seats,
      openDay: day - (300 + Math.floor(rng() * 1200)), ageDays: 300 + Math.floor(rng() * 1200),
      rentC: rentMoC, staff: 9 + Math.floor(rng() * 8), staffYears: 1 + Math.floor(rng() * 5),
      revYrC: revYrC, ebitdaYrC: ebitdaYrC,
      rivalStoreId: rivalStoreId || null, lat: (typeof lat === 'number' ? lat : null), lng: (typeof lng === 'number' ? lng : null),
    });
    trueRevC += revYrC; trueEbitdaC += ebitdaYrC; rentC += rentMoC;
  }
  mapped.forEach(function (s) { pushStore(String(s.zone || '广州').replace(/商圈$/, ''), s.seats || 60, s.id, s.lat, s.lng); });
  for (var i = stores.length; i < total; i++) {
    pushStore(ACQ_BRAND_ZONES[Math.floor(rng() * ACQ_BRAND_ZONES.length)], 45 + Math.floor(rng() * 50), null, null, null);
  }
  /* 自报数：强势品牌水分小、困境品牌水分大（种子定格） */
  var distress = (brand.cash || 0) < acqBrandExpense30Yuan(brand, total, trueRevC);
  var bias = (distress ? 0.12 : 0.05) + rng() * 0.10;
  var repRevC = acqRoundYuanC(trueRevC * (1 + bias));
  var repEbitdaC = acqRoundYuanC(trueEbitdaC * (1 + bias));
  var mult = ACQ_PARAMS.brandEvMult[0] + acqClamp(((brand.quality || 70) - 55) / 45, 0, 1) * (ACQ_PARAMS.brandEvMult[1] - ACQ_PARAMS.brandEvMult[0]);
  var askC = acqRoundThousandYuanC(trueEbitdaC * mult * (1 + ACQ_PARAMS.brandNamePremiumRate));
  /* 卖方姿态映射到成因口径：困境急售底线低、现金宽裕不缺钱底线高 */
  var reason = distress ? 'loss-exit' : (brand.cash || 0) > acqBrandExpense30Yuan(brand, total, trueRevC) * 3 ? 'owner-exit' : 'lease-expiry';
  var seg = brand.kind === '快餐' ? { office: 0.45, student: 0.25, family: 0.20, tourist: 0.10 }
    : brand.kind === '茶楼' ? { office: 0.15, student: 0.10, family: 0.45, tourist: 0.30 }
    : { office: 0.25, student: 0.10, family: 0.40, tourist: 0.25 };
  var issues = acqGenIssues(rng, reason, total);
  return {
    id: 'rival:' + brand.id, kind: 'rival-brand', isRivalBrand: true, brandId: brand.id,
    name: brand.name, city: '广州', zone: stores[0] ? stores[0].zone : '广州',
    stores: stores, storeCount: total, mappedStoreCount: mapped.length,
    prepStoreIds: prep.map(function (s) { return s.id; }),
    reason: reason, listedDay: day, expireDay: day + 365,
    askC: askC, infoLevel: 'public', seed: acqHash('acqbrandseed|' + brand.id),
    trueRevC: trueRevC, trueEbitdaC: trueEbitdaC, annualRentC: rentC * 12,
    reportedRevC: repRevC, reportedEbitdaC: repEbitdaC,
    segAffinity: seg, repEst: Math.round(brand.quality || 70), issues: issues, ddCount: 0,
    brandCashYuan: brand.cash || 0, brandTrait: brand.trait || '', distress: distress,
  };
}
/* 可整体收购的对手品牌清单（界面与只读口）：估值、店数、卖方姿态、
 * 我方承受力与闸门结论。已退出/无店的品牌不列。 */
function acqBrandTargets() {
  var st = acqState();
  var rs = acqRivalStateOrNull();
  if (!rs || !Array.isArray(rs.brands)) return [];
  var cashC = acqCashYuan() * 100;
  var openBrandDeal = st.deals.filter(function (d) {
    return acqIsBrandDeal(d) && ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(d.stage) >= 0;
  })[0] || null;
  return rs.brands.filter(function (b) { return b && !b.exited && (b.storesGZ || 0) > 0; }).map(function (b) {
    var snap = (openBrandDeal && openBrandDeal.brandId === b.id && openBrandDeal.brandSnapshot)
      ? openBrandDeal.brandSnapshot : acqBuildBrandSnapshot(b);
    var coolUntil = (st.brandCoolUntil || {})[b.id] || 0;
    var affordableC = cashC * 2; // 并购贷最多贷一半，现金翻倍即承受上限
    var tooStrong = snap.askC > affordableC * ACQ_PARAMS.brandTooStrongMult;
    return {
      brandId: b.id, name: b.name, trait: b.trait || '', kind: b.kind || '',
      storeCount: snap.storeCount, mappedStoreCount: snap.mappedStoreCount,
      askC: snap.askC, reportedRevC: snap.reportedRevC, reportedEbitdaC: snap.reportedEbitdaC,
      distress: snap.distress,
      stanceNote: snap.distress ? '最近手头紧，愿意谈' : '现金还宽裕，要价不会松口',
      sellerStyle: acqFounderStyle(b.id, snap.askC, 0, 1),
      coolUntilDay: coolUntil > acqDay() ? coolUntil : 0,
      tooStrong: tooStrong, affordableC: affordableC,
      dealId: openBrandDeal && openBrandDeal.brandId === b.id ? openBrandDeal.id : null,
      blockedByOther: !!(openBrandDeal && openBrandDeal.brandId !== b.id),
    };
  });
}
function acqStartBrandDeal(brandId, opts) {
  opts = opts || {};
  var st = acqState();
  var brand = acqRivalBrandById(brandId);
  if (!brand) return { ok: false, reason: '这个品牌不在对手名单里了' };
  if (brand.exited || (brand.storesGZ || 0) <= 0)
    return { ok: false, reason: brand.name + '已经退出广州市场，没有店可整体收购了' };
  if (acqDay() <= (st.protectUntil || 0))
    return { ok: false, reason: '开局先把自家店经营稳，整体收购对手品牌过些日子再谈' };
  var existing = null, other = null;
  st.deals.forEach(function (d) {
    if (!acqIsBrandDeal(d)) return;
    if (['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(d.stage) < 0) return;
    if (d.brandId === brandId) existing = d; else other = d;
  });
  if (existing) return { ok: true, dealId: existing.id, brandId: brandId, askC: existing.brandSnapshot.askC, note: '已经在跟' + brand.name + '谈整体收购了' };
  if (other) return { ok: false, reason: '手头已经挂着一笔整体收购（' + (other.targetName || other.brandId) + '），同时只谈一家，先收尾那笔' };
  var coolUntil = (st.brandCoolUntil || {})[brandId] || 0;
  if (coolUntil > acqDay())
    return { ok: false, reason: '上回跟' + brand.name + '谈崩了，对方股东还在气头上，' + acqFmtDate(coolUntil) + ' 之前不接洽' };
  if (st.deals.filter(function (d) { return ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(d.stage) >= 0; }).length >= ACQ_PARAMS.maxOpenDeals)
    return { ok: false, reason: '手头同时谈的交易太多，先收尾一笔再接新的' };
  var snap = acqBuildBrandSnapshot(brand);
  var affordableC = acqCashYuan() * 100 * 2;
  if (snap.askC > affordableC * ACQ_PARAMS.brandTooStrongMult)
    return {
      ok: false, tooStrong: true, askC: snap.askC, affordableC: affordableC,
      reason: brand.name + '全盘要价约 ' + acqMoneyC(snap.askC) + '（' + snap.storeCount + ' 家店），我方现金加并购贷上限一共能承受约 ' +
        acqMoneyC(affordableC) + '，差得太远，对方也不会认真谈。先把现金做厚，或等对方手头紧了再来。',
    };
  var deal = acqNewDeal(st, snap);
  deal.targetKind = 'rival-brand';
  deal.targetRef = snap.id;
  deal.brandId = brandId;
  deal.brandSnapshot = snap;
  deal.targetName = brand.name;
  deal.maxRounds = ACQ_PARAMS.brandMaxRounds;
  deal.theirAskC = snap.askC;
  var rr = acqRefRange(deal);
  if (rr) { deal.refRangeC = [rr.loC, rr.hiC]; deal.confidence = rr.confidence; }
  acqFeed('开始跟' + brand.name + '谈整体收购：' + snap.storeCount + ' 家店加牌子，对方要价 ' + acqMoneyC(snap.askC) + '。');
  acqEmit('brandDeal', { dealId: deal.id, brandId: brandId, askC: snap.askC });
  return {
    ok: true, dealId: deal.id, brandId: brandId, askC: snap.askC, storeCount: snap.storeCount,
    refRangeC: deal.refRangeC, confidence: deal.confidence,
    note: '已跟' + brand.name + '接洽整体收购（' + snap.storeCount + ' 家店加牌子），对方要价 ' + acqMoneyC(snap.askC) +
      '。' + ((acqFounderStyle(brandId, snap.askC, 0, 1) || {}).styleText || '') +
      '。体量大，建议先做完整版尽调再报价；不做尽调直接报价也可以，风险自己担。还价最多谈 ' + ACQ_PARAMS.brandMaxRounds + ' 轮。',
  };
}
/* 交割后对手品牌退出竞争：实体店摘除（含筹备中取消）、广州店数清零、
 * 对价结算给原股东后品牌现金清零注销、挖角/盯点/新菜清掉，竞争
 * 压力重算。品牌对象保留一行历史（已并入），不再发起任何动作。 */
function acqBrandExitRival(deal, t, mode) {
  var rs = acqRivalStateOrNull();
  if (!rs) return null;
  var brand = acqRivalBrandById(deal.brandId);
  var removedStores = 0;
  if (Array.isArray(rs.stores)) {
    var before = rs.stores.length;
    rs.stores = rs.stores.filter(function (s) { return s.brandId !== deal.brandId; });
    removedStores = before - rs.stores.length;
  }
  if (Array.isArray(rs.poach)) rs.poach = rs.poach.filter(function (p) { return !(p && p.brandId === deal.brandId && p.state === '进行中'); });
  if (Array.isArray(rs.dishActive)) rs.dishActive = rs.dishActive.filter(function (d) { return !(d && d.brandId === deal.brandId); });
  if (rs.siteWatch) Object.keys(rs.siteWatch).forEach(function (k) {
    if (rs.siteWatch[k] && rs.siteWatch[k].brandId === deal.brandId) delete rs.siteWatch[k];
  });
  if (brand) {
    brand.exited = true;
    brand.exitedDay = acqDay();
    brand.storesGZ = 0;
    brand.cash = 0; // 对价已结算给原股东，品牌注销不再经营
    brand.stance = '已并入';
    brand.aggr = 0;
    brand.nextActDay = acqDay() + 36500;
    brand.dynamic = '已并入行无疆';
    try { if (typeof rivalLog === 'function') rivalLog(rs, brand.id, 'acquired', brand.name + '整体并入行无疆，退出广州市场竞争', acqDay()); } catch (e) {}
    if (Array.isArray(rs.settleLog)) rs.settleLog.push({ day: acqDay(), brandId: brand.id, kind: 'acquired', amount: deal.priceC / 100, text: brand.name + '整体出售对价结算' });
  }
  try { if (typeof rivalRecomputePressure === 'function') rivalRecomputePressure(rs, acqDay()); } catch (e) {}
  try { if (typeof rivalSyncBIZ === 'function') rivalSyncBIZ(); } catch (e) {}
  acqFeed(t.name + '整体并入行无疆，广州 ' + t.storeCount + ' 家店换了主人，这个牌子退出竞争。');
  return { brandId: deal.brandId, removedRivalStores: removedStores, mode: mode };
}
/* 被收购品牌员工逐人进花名册（v2.28）：交割并入的每家店，按店里
 * 真实人数逐人生成记录，两处同人同账——
 * ① 员工花名册（GAME.state.employees.list，与总部员工同字段：
 *    姓名/岗位/薪资/能力/绩效/风险等，另带门店与原品牌标记，
 *    部门归运营管理中心管辖，岗位槽位用门店岗位本身、不占总部
 *    编制槽位）；人才总览、员工档案、面谈挽留、加薪审批都能
 *    作用到这些人。
 * ② 门店在岗个体（GAME.state.sim2.emp3.staff[storeId]，与既有
 *    门店员工同形状：role/skill/shift 等，另带姓名/岗位/薪资），
 *    店里排班与出餐照常用这些人；岗位配比与既有补齐口径一致，
 *    之后 emp3EnsureStore 幂等补齐不会重复生成。
 * 人数以交割时门店 staff 计数为准逐店对齐；整合期流失时两处
 * 同步减人（见 acqChurnAcquiredStaff），计数与花名册始终一致。
 * 旧档（v2.27 已交割、只有计数）由整合推进时按当前人数补齐一次，
 * holding.staffRosterSynced 标记防重复。关店处置的人不进花名册
 * （遣散口径不变）。 */
var ACQ_STAFF_SURN = ['王', '李', '张', '刘', '陈', '杨', '黄', '周', '吴', '徐', '孙', '胡', '朱', '高', '林', '何', '郭', '马', '罗', '梁', '宋', '郑', '谢', '韩', '唐', '冯', '于', '董', '萧', '程', '曹', '袁', '邓', '许', '傅', '沈', '曾', '彭', '吕', '苏', '卢', '蒋', '蔡', '贾', '丁', '魏', '薛', '叶', '阎', '余'];
var ACQ_STAFF_GIVEN = ['伟', '芳', '娜', '敏', '静', '磊', '洋', '艳', '勇', '杰', '涛', '明', '超', '雪', '晨', '阳', '志强', '晓东', '丽华', '建国', '小红', '建军', '玉兰', '志远', '文博', '子涵', '雨泽', '思远', '一诺', '浩然', '欣怡', '嘉琪', '梓航', '天宇', '雨萱', '俊杰', '婉婷', '子豪', '诗涵', '宇轩', '梦琪', '天翔', '雪儿', '博文', '思琪', '嘉豪', '晓彤', '志豪', '丽娟', '建华', '晓峰', '丽丽', '海涛', '春梅', '文杰', '慧敏', '志刚', '玉梅', '立军', '晓燕'];
var ACQ_STAFF_ROLES = [
  { role: 'manager', pos: '店长', level: '经理', skillLo: 70, skillSpan: 26 },
  { role: 'chef', pos: '厨师', level: '主管', skillLo: 45, skillSpan: 46 },
  { role: 'cashier', pos: '收银员', level: '中级', skillLo: 40, skillSpan: 51 },
  { role: 'server', pos: '服务员', level: '中级', skillLo: 40, skillSpan: 51 },
];
function acqStaffRoleCounts(staffN) {
  var chefs = Math.max(1, Math.round(staffN * 0.3));
  var cashiers = Math.max(1, Math.round(staffN * 0.15));
  if (1 + chefs + cashiers > staffN) cashiers = Math.max(0, staffN - 1 - chefs);
  var servers = Math.max(0, staffN - 1 - chefs - cashiers);
  return { manager: staffN > 0 ? 1 : 0, chef: staffN > 0 ? chefs : 0, cashier: cashiers, server: servers };
}
function acqEmpRosterList() {
  try {
    if (typeof GAME === 'undefined' || !GAME.state || !GAME.state.employees) return null;
    if (!Array.isArray(GAME.state.employees.list)) {
      /* 花名册还没种子时先让总部花名册正常生成，再往里加人；
       * 直接把收购员工塞成第一批会挡住总部种子（seedTalent 见
       * list 非空就跳过）。种子函数不在场时宁可只同步门店个体。 */
      try { if (typeof seedTalent === 'function') seedTalent(); } catch (e) {}
    }
    return Array.isArray(GAME.state.employees.list) ? GAME.state.employees.list : null;
  } catch (e) { return null; }
}
function acqSyncAcquiredStaff(deal, t, mode, storeIds, holding) {
  var result = { people: 0, stores: 0, managers: [] };
  if (!deal || mode === 'close' || !storeIds || !storeIds.length) return result;
  if (holding && holding.staffRosterSynced) return result;
  var day = acqDay();
  var list = acqOwnStores();
  var roster = acqEmpRosterList();
  var usedNames = {};
  if (roster) roster.forEach(function (e) { if (e && e.name) usedNames[e.name] = 1; });
  var maxEmpId = 0;
  if (roster) roster.forEach(function (e) { if (e && typeof e.id === 'number' && e.id > maxEmpId) maxEmpId = e.id; });
  var emp3Staff = null;
  try {
    if (GAME.state.sim2) {
      if (!GAME.state.sim2.emp3 || typeof GAME.state.sim2.emp3 !== 'object') GAME.state.sim2.emp3 = { staff: {} };
      if (!GAME.state.sim2.emp3.staff || typeof GAME.state.sim2.emp3.staff !== 'object') GAME.state.sim2.emp3.staff = {};
      emp3Staff = GAME.state.sim2.emp3.staff;
    }
  } catch (e) { emp3Staff = null; }
  var brandName = String((t && t.name) || deal.targetName || '').replace(/（\d+ 家店）$/, '');
  storeIds.forEach(function (sid, storeIx) {
    var store = null;
    list.forEach(function (x) { if (String(x.id) === String(sid)) store = x; });
    if (!store) return;
    var src = (t && t.stores && t.stores[storeIx]) || {};
    var staffN = Math.max(0, Math.round(store.staff || 0));
    if (!staffN) return;
    /* 已有逐人记录（重复调用/旧档已补过）只对齐缺口，不重复生成 */
    var existing = roster ? roster.filter(function (e) {
      return e && e.acqDealId === deal.id && String(e.storeId) === String(sid) && e.status !== '离职';
    }).length : 0;
    var existing3 = (emp3Staff && Array.isArray(emp3Staff[sid])) ? emp3Staff[sid].length : 0;
    if (existing >= staffN && existing3 >= staffN) { result.stores++; return; }
    var counts = acqStaffRoleCounts(staffN);
    var rng = acqRng(acqHash('acqstaff|' + deal.id + '|' + sid));
    var seq = 0;
    var perRole = { manager: 0, chef: 0, cashier: 0, server: 0 };
    var shiftFlip = 0;
    ACQ_STAFF_ROLES.forEach(function (rd) {
      for (var k = 0; k < (counts[rd.role] || 0); k++) {
        perRole[rd.role]++;
        seq++;
        var name = '';
        for (var tries = 0; tries < 60; tries++) {
          name = ACQ_STAFF_SURN[Math.floor(rng() * ACQ_STAFF_SURN.length)] +
            ACQ_STAFF_GIVEN[Math.floor(rng() * ACQ_STAFF_GIVEN.length)];
          if (!usedNames[name]) break;
        }
        usedNames[name] = 1;
        var ability = rd.skillLo + Math.floor(rng() * rd.skillSpan);
        var band = ACQ_PARAMS.staffSalaryYuan[rd.role] || [4000, 5000];
        var salary = Math.round((band[0] + rng() * (band[1] - band[0])) / 100) * 100;
        var yrs = Math.max(0, (src.staffYears || 1) + Math.floor(rng() * 3) - 1);
        var perf = Math.max(45, Math.min(99, Math.round(ability * 0.68 + rng() * 24 + 6)));
        var workload = Math.max(55, Math.min(125, Math.round(80 + rng() * 35)));
        var risk = workload >= 112 ? '高' : workload >= 100 ? '中' : '低';
        var empId = null;
        if (roster && existing < staffN) {
          empId = ++maxEmpId;
          roster.push({
            id: empId, name: name, dept: 'ops', pos: rd.pos, slot: rd.pos,
            level: rd.level, ability: ability, yrs: yrs, salary: salary,
            workload: workload, perf: perf,
            skills: [rd.pos === '店长' ? '门店运营·熟练' : rd.pos === '厨师' ? '出品稳定·熟练' : '顾客服务·熟练'],
            risk: risk, potential: ability >= 80 && perf >= 85 ? '高' : ability >= 65 ? '中' : '一般',
            joinDay: day, status: '在职', succ: '',
            storeId: store.id, storeName: store.name,
            brandId: deal.brandId || store.brandId || null, brandName: brandName,
            acqDealId: deal.id, source: '收购并入',
          });
          existing++;
        }
        if (emp3Staff && existing3 < staffN) {
          if (!Array.isArray(emp3Staff[sid])) emp3Staff[sid] = [];
          var nn = (perRole[rd.role] < 10 ? '0' : '') + perRole[rd.role];
          emp3Staff[sid].push({
            id: 'emp3_' + sid + '_' + rd.role + nn, storeId: store.id, role: rd.role,
            name: name, pos: rd.pos, salary: salary, storeName: store.name,
            skill: ability, fatigue: 25 + Math.floor(rng() * 16), state: 'idle',
            activeOrders: 0, dishesDone: 0, seq: seq - 1, restAfter: false,
            shift: rd.role === 'manager' ? 'early' : ((shiftFlip++ % 2) ? 'late' : 'early'),
            empId: empId, acqDealId: deal.id,
          });
          existing3++;
        }
        if (rd.role === 'manager') {
          store.mgr = name;
          result.managers.push(name);
        }
        result.people++;
      }
    });
    result.stores++;
  });
  /* 花名册 id 序列同步抬高，后续招聘入职不撞 id */
  try {
    if (typeof empSeq === 'number' && empSeq < maxEmpId) empSeq = maxEmpId;
  } catch (e) {}
  try {
    var ops = (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS))
      ? DEPTS.find(function (d) { return d.id === 'ops'; }) : null;
    if (ops) ops._x = null;
  } catch (e) {}
  if (holding) {
    holding.staffRosterSynced = true;
    holding.staffRosterPeople = (holding.staffRosterPeople || 0) + result.people;
    if (result.managers.length && holding.brandHandover) {
      holding.brandHandover.keyPeople = result.managers.slice();
    }
  }
  if (result.people > 0) {
    acqFeed(brandName + '的 ' + result.people + ' 名员工已逐人登记进花名册，' +
      result.stores + ' 家店的店长与员工照常在岗。');
    acqEmit('staffRoster', { dealId: deal.id, people: result.people, stores: result.stores });
  }
  return result;
}
/* 整合期流失落到人：先走服务员/收银员（离职风险高、绩效低的先走），
 * 再厨师，店长不走。花名册与门店个体同步减，离职名单记在 holding
 * 上随存档走，整合报告的人数与名单对得上。 */
function acqChurnAcquiredStaff(holding, store, n, day) {
  var left = [];
  if (!store || !(n > 0)) return left;
  var roster = null;
  try { roster = (GAME.state.employees && GAME.state.employees.list) || null; } catch (e) {}
  var emp3List = null;
  try {
    var e3 = GAME.state.sim2 && GAME.state.sim2.emp3;
    emp3List = (e3 && e3.staff && Array.isArray(e3.staff[store.id])) ? e3.staff[store.id] : null;
  } catch (e) {}
  var roleRank = { server: 0, cashier: 1, chef: 2, manager: 3 };
  var posRank = { '服务员': 0, '收银员': 1, '厨师': 2, '店长': 3 };
  var candidates = [];
  if (roster) {
    roster.forEach(function (e) {
      if (e && String(e.storeId) === String(store.id) && e.acqDealId &&
        holding && e.acqDealId === holding.dealId && e.status !== '离职') candidates.push(e);
    });
  }
  candidates.sort(function (a, b) {
    var d = (posRank[a.pos] != null ? posRank[a.pos] : 1) - (posRank[b.pos] != null ? posRank[b.pos] : 1);
    if (d) return d;
    var ra = a.risk === '高' ? 0 : a.risk === '中' ? 1 : 2;
    var rb = b.risk === '高' ? 0 : b.risk === '中' ? 1 : 2;
    if (ra !== rb) return ra - rb;
    return (a.perf || 0) - (b.perf || 0);
  });
  var victims = candidates.slice(0, n);
  /* 花名册没同步到的旧档：按门店个体减人，名单照记 */
  if (!victims.length && emp3List && emp3List.length) {
    var sorted3 = emp3List.slice().sort(function (a, b) {
      var d = (roleRank[a.role] != null ? roleRank[a.role] : 1) - (roleRank[b.role] != null ? roleRank[b.role] : 1);
      if (d) return d;
      return (a.skill || 0) - (b.skill || 0);
    });
    victims = sorted3.slice(0, n).map(function (e) {
      return { id: e.empId, name: e.name, pos: e.pos || e.role, storeId: store.id, _emp3Id: e.id };
    });
  }
  victims.forEach(function (v) {
    if (roster && v.id != null) {
      for (var i = roster.length - 1; i >= 0; i--) {
        if (roster[i] && roster[i].id === v.id) roster.splice(i, 1);
      }
    }
    if (emp3List) {
      for (var j = emp3List.length - 1; j >= 0; j--) {
        var e3e = emp3List[j];
        if (e3e && ((v.id != null && e3e.empId === v.id) || (v._emp3Id && e3e.id === v._emp3Id) ||
          (!v.id && e3e.name === v.name))) emp3List.splice(j, 1);
      }
    }
    left.push({ name: v.name, pos: v.pos, storeId: store.id, storeName: store.name, day: day });
  });
  if (left.length && holding) {
    if (!Array.isArray(holding.churnedStaff)) holding.churnedStaff = [];
    holding.churnedStaff = holding.churnedStaff.concat(left);
  }
  return left;
}
/* 整合期（品牌整体）：整合成本真扣、营收从七成爬回全额、员工流失
 * 按计划逐步发生，期满出整合报告。状态全挂 holding，随存档走。 */
function acqSetupBrandIntegration(deal, t, mode, storeIds, holding) {
  var day = acqDay();
  var span = mode === 'close' ? 0
    : mode === 'keep' ? Math.min(60, 30 + t.storeCount * 2)
    : Math.min(45, 30 + t.storeCount);
  holding.integStartDay = day;
  holding.integEndDay = day + span;
  holding.integSpanDays = span;
  var costC = mode === 'close' ? 0 : ACQ_PARAMS.brandIntegCostPerStoreYuan * t.storeCount * 100;
  holding.integCostC = costC;
  holding.integCostPaidC = 0;
  if (costC > 0) {
    var pay = acqCompanyPayC(costC, '品牌整合成本：' + t.name + '（证照过户/供应链切换/人员培训）', deal.id);
    if (pay.ok) { holding.integCostPaidC = costC; acqDealLedger(deal, 'integCost', costC, '整合成本（' + t.storeCount + ' 家店）'); }
    else holding.integCostPendingC = costC;
  }
  var churnRate = mode === 'keep' ? ACQ_PARAMS.brandChurnRateKeep : ACQ_PARAMS.brandChurnRateRebrand;
  if ((deal.ddFindings || []).some(function (f) { return f.key === 'mgr-relative' || f.key === 'staff-turnover'; })) churnRate += 0.05;
  var list = acqOwnStores();
  holding.integStores = (storeIds || []).map(function (sid) {
    var s = null;
    list.forEach(function (x) { if (String(x.id) === String(sid)) s = x; });
    var fullRev = s ? (s.revenue || 0) : 0, fullProfit = s ? (s.profit || 0) : 0;
    var baseStaff = s ? (s.staff || 0) : 0;
    if (s && span > 0) {
      s.revenue = Math.round(fullRev * ACQ_PARAMS.brandIntegRampStart);
      s.profit = Math.round(fullProfit * ACQ_PARAMS.brandIntegRampStart);
      s.integUntilDay = holding.integEndDay;
    }
    return {
      storeId: sid, fullRevenue: fullRev, fullProfit: fullProfit, baseStaff: baseStaff,
      churnStaff: Math.round(baseStaff * churnRate), churnApplied: 0,
    };
  });
  holding.integReport = null;
  return holding;
}
function acqBrandIntegrationStep(st, day) {
  st.holdings.forEach(function (h) {
    if (!h || !Array.isArray(h.integStores)) return;
    var deal = acqDealById(h.dealId);
    /* 旧档补齐（v2.28）：v2.27 已交割的品牌只有 staff 计数、没逐人
     * 进花名册，按当前在岗人数补齐一次；整合已结束的也补。 */
    if (!h.staffRosterSynced && deal && acqIsBrandDeal(deal) && h.mode !== 'close') {
      try {
        acqSyncAcquiredStaff(deal, acqDealTarget(deal), h.mode || 'keep', h.storeIds || [], h);
      } catch (e) { h.staffRosterSynced = true; }
    }
    if (h.integReport) return;
    /* 整合成本欠付重试 */
    if (h.integCostPendingC > 0 && deal) {
      var pay = acqCompanyPayC(h.integCostPendingC, '品牌整合成本（补付）：' + (deal.targetName || ''), deal.id);
      if (pay.ok) {
        acqDealLedger(deal, 'integCost', h.integCostPendingC, '整合成本（补付）', day);
        h.integCostPaidC = (h.integCostPaidC || 0) + h.integCostPendingC;
        h.integCostPendingC = 0;
      }
    }
    var span = Math.max(1, h.integSpanDays || ((h.integEndDay || day) - (h.integStartDay || day)));
    var p = acqClamp((day - h.integStartDay) / span, 0, 1);
    var list = acqOwnStores();
    var churnTotal = 0;
    h.integStores.forEach(function (rec) {
      var s = null;
      list.forEach(function (x) { if (String(x.id) === String(rec.storeId)) s = x; });
      if (!s) return;
      var ramp = ACQ_PARAMS.brandIntegRampStart + (1 - ACQ_PARAMS.brandIntegRampStart) * p;
      s.revenue = Math.round(rec.fullRevenue * ramp);
      s.profit = Math.round(rec.fullProfit * ramp);
      var shouldChurn = Math.round(rec.churnStaff * p);
      if (shouldChurn > rec.churnApplied) {
        var churnDelta = shouldChurn - rec.churnApplied;
        s.staff = Math.max(1, (s.staff || 0) - churnDelta);
        /* 流失落到人（v2.28）：花名册与门店个体同步减，计数对齐 */
        acqChurnAcquiredStaff(h, s, churnDelta, day);
        rec.churnApplied = shouldChurn;
      }
      churnTotal += rec.churnApplied;
      if (p >= 1) delete s.integUntilDay;
    });
    if (day >= h.integEndDay) {
      var revNow = h.integStores.reduce(function (n, rec) {
        var s = null;
        list.forEach(function (x) { if (String(x.id) === String(rec.storeId)) s = x; });
        return n + (s ? (s.revenue || 0) : 0);
      }, 0);
      h.integReport = {
        day: day, storeCount: h.integStores.length, spanDays: span,
        integCostC: h.integCostPaidC || 0, churnStaff: churnTotal,
        churnedStaff: Array.isArray(h.churnedStaff) ? h.churnedStaff.slice() : [],
        monthlyRevenueYuan: revNow,
        note: '整合完成：' + h.integStores.length + ' 家店营收爬回全额（月营收约 ' + acqMoneyC(revNow * 100) +
          '），整合花了 ' + acqMoneyC(h.integCostPaidC || 0) + '，期间流失员工 ' + churnTotal + ' 人，剩下的团队稳定下来了。',
      };
      if (deal) deal.integReport = h.integReport;
      acqFeed((deal && deal.targetName ? deal.targetName : '收购品牌') + '整合完成，' + h.integStores.length + ' 家店营收爬回全额。');
      acqEmit('integDone', { dealId: h.dealId, report: h.integReport });
    }
  });
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function acqInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.acqMarketList) {
      GAME.sel.acqMarketList = acqMarketList;
      GAME.sel.acqRefRange = acqRefRange;
      GAME.sel.acqDealStage = function (dealId) { var d = acqDealById(dealId); return d ? d.stage : null; };
      GAME.sel.acqExposure = acqExposure;
      GAME.sel.acqIntegProgress = acqIntegProgress;
      GAME.sel.acqInboundThreat = function () { return acqState().inbound.some(function (x) { return x.state === '待回应'; }); };
      GAME.sel.acqReconcile = acqReconcile;
      GAME.sel.acqDealView = acqDealView;
      GAME.sel.acqState = function () { return acqState(); };
    }
    if (GAME.sel && !GAME.sel.acqInboundList) {
      GAME.sel.acqInboundList = acqInboundList;
      GAME.sel.acqInboundGate = function () { return acqInboundGate(acqDay()); };
      GAME.sel.acqLoanQuote = acqLoanQuote;
      GAME.sel.acqDealLoan = acqDealLoan;
    }
    if (GAME.sel && !GAME.sel.acqBrandTargets) {
      GAME.sel.acqBrandTargets = acqBrandTargets;
      GAME.sel.acqDDQuote = function (targetId, tier) {
        var deal = acqDealById(targetId);
        var t = deal ? acqDealTarget(deal) : acqTargetById(targetId);
        if (!t && typeof targetId === 'string' && targetId.indexOf('rival:') === 0) {
          var brand = acqRivalBrandById(targetId.slice(6));
          if (brand) t = acqBuildBrandSnapshot(brand);
        }
        return t ? acqDDQuote(t, tier, deal || acqOpenDealFor(t.id)) : null;
      };
    }
    if (GAME.sel && !GAME.sel.acqLegalPending) {
      GAME.sel.acqLegalPending = acqLegalPending;
    }
    if (GAME.mut && !GAME.mut.acquire) {
      GAME.mut.acquire = {
        listRefresh: function () { return acqListRefresh(); },
        watch: function (targetId, on) { var st = acqState(); if (on === false) delete st.watch[targetId]; else st.watch[targetId] = acqDay(); acqEmit('watch', { targetId: targetId }); return st.watch; },
        startDD: function (targetId, tier) { return acqStartDD(targetId, tier); },
        approveDD: function (dealId) { return acqApproveDD(dealId); },
        rejectDD: function (dealId, opinion) { return acqRejectDD(dealId, opinion); },
        demandRemediation: function (dealId, mode) { return acqDemandRemediation(dealId, mode); },
        startBrandDeal: function (brandId, opts) { return acqStartBrandDeal(brandId, opts); },
        finishDD: function (dealId) { var d = acqDealById(dealId); if (!d || d.stage !== '尽调中' || d.ddState !== '查证中') return { ok: false, reason: '没有进行中的尽职调查' }; var f = acqFinishDD(d); return { ok: true, dealId: d.id, findings: f, ddState: d.ddState, report: d.ddPendingReport || null }; },
        makeOffer: function (targetId, offerC, opts) { return acqMakeOffer(targetId, offerC, opts); },
        counterOffer: function (dealId, offerC, opts) { return acqCounterOffer(dealId, offerC, opts); },
        acceptDeal: function (dealId) { return acqAcceptDeal(dealId); },
        walkAway: function (dealId) { return acqWalkAway(dealId); },
        signDeal: function (dealId, opts) { return acqSignDeal(dealId, opts); },
        payInstallment: function (dealId) { return acqPayInstallment(dealId); },
        settleEarnout: function (dealId) { return acqSettleEarnoutMut(dealId); },
        chooseIntegMode: function (dealId, mode, opts) { return acqChooseIntegMode(dealId, mode, opts); },
        closeStoreDeal: function (dealId, opts) { return acqChooseIntegMode(dealId, 'close', opts); },
        respondInbound: function (id, action, counterAmtC) { return acqRespondInbound(id, action, counterAmtC); },
        applyLoan: function (dealId, amountC, years, bankId, opts) { return acqApplyLoan(dealId, amountC, years, bankId, opts); },
      };
    }
    if (GAME.mut && GAME.mut.acquire && GAME.mut.acquire.respondInbound && GAME.mut.acquire.respondInbound.length === 0) {
      /* 旧拼接残留的桩入口换成真实现（v2.26） */
      GAME.mut.acquire.respondInbound = function (id, action, counterAmtC) { return acqRespondInbound(id, action, counterAmtC); };
      GAME.mut.acquire.applyLoan = function (dealId, amountC, years, bankId, opts) { return acqApplyLoan(dealId, amountC, years, bankId, opts); };
    }
    if (GAME.mut && GAME.mut.acquire && !GAME.mut.acquire.startBrandDeal) {
      /* v2.27 新入口补挂（旧拼接残留的 mut 对象也能用上完整版尽调与品牌整体） */
      GAME.mut.acquire.startDD = function (targetId, tier) { return acqStartDD(targetId, tier); };
      GAME.mut.acquire.approveDD = function (dealId) { return acqApproveDD(dealId); };
      GAME.mut.acquire.rejectDD = function (dealId, opinion) { return acqRejectDD(dealId, opinion); };
      GAME.mut.acquire.demandRemediation = function (dealId, mode) { return acqDemandRemediation(dealId, mode); };
      GAME.mut.acquire.startBrandDeal = function (brandId, opts) { return acqStartBrandDeal(brandId, opts); };
    }
    return true;
  } catch (e) { return false; }
}
acqInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { acqDayTick(p && typeof p.day === 'number' ? p.day : acqDay()); } catch (e) {} });
  }
} catch (e) {}

/* ================= 界面：战略数据中心「并购与转让市场」 =================
 * 文案只写谁在卖店、为什么卖、查出了什么、谈到哪一步、还剩多少尾款；
 * 标的数字同屏带「转让方自报」/「基于公开信息估算」与置信等级（§4/§12）。 */
var acqTab = 'market';
function acqKpiRow(cards) {
  return '<div class="kpiRow">' + cards.map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
}
function acqMarketHome(el, B, d) {
  if (!el) return;
  var st = acqState();
  var list = acqMarketList();
  var openDeals = st.deals.filter(function (x) { return ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(x.stage) >= 0; });
  var pendingInbound = st.inbound.filter(function (x) { return x.state === '待回应'; });
  var html = '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' +
    [['market', '转让市场'], ['brands', '整体收购'], ['deals', '我方交易'], ['assets', '已收购的店'], ['inbound', '对手来谈' + (pendingInbound.length ? '（' + pendingInbound.length + ' 条待答复）' : '')]].map(function (t) {
      return '<button class="actBtn' + (acqTab === t[0] ? '' : ' blue') + '" data-acqtab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>' +
    acqKpiRow([
      ['在架转让标的', list.length + ' 条', list.length ? '最近一批到 ' + acqFmtDate(st.lastBatchDay + ACQ_PARAMS.refreshDays) + ' 前后更新' : '近期没有合适的转让标的'],
      ['我方进行中交易', openDeals.length + ' 笔', openDeals.length ? '含尽调、待签约与待并店' : '还没有正在谈的收购'],
      ['待付收购款', acqMoneyWanC(acqExposure()), '已签约未交割的定金与余款'],
      ['已买下的店', st.holdings.reduce(function (n, h) { return n + (h.storeIds ? h.storeIds.length : 0); }, 0) + ' 家', '留牌与换牌经营中，关店的不计'],
      ['对手来谈', pendingInbound.length ? pendingInbound.length + ' 条待答复' : '没人上门', pendingInbound.length ? pendingInbound[0].brandName + '想买「' + pendingInbound[0].storeName + '」，' + acqFmtDate(pendingInbound[0].expireDay) + ' 前答复' : '卖不卖全看我方，不答复也不会有事'],
    ]) + '<div class="miniCard glass" id="acqBody" style="margin-top:10px"></div>';
  el.innerHTML = html;
  el.querySelectorAll('[data-acqtab]').forEach(function (b) { b.addEventListener('click', function () { acqTab = b.dataset.acqtab; acqMarketHome(el, B, d); }); });
  var body = el.querySelector('#acqBody');
  if (!body) return;
  if (acqTab === 'brands') return acqTabBrands(body, el, B, d);
  if (acqTab === 'deals') return acqTabDeals(body, el, B, d);
  if (acqTab === 'assets') return acqTabAssets(body, el, B, d);
  if (acqTab === 'inbound') return acqTabInbound(body, el, B, d);
  return acqTabMarket(body, el, B, d);
}
function acqConfirm(text) {
  try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return window.confirm(text); } catch (e) {}
  try { if (typeof confirm === 'function') return confirm(text); } catch (e) {}
  return true;
}
function acqWanInput(body, id) {
  var inp = body.querySelector('#' + id);
  var wan = inp ? parseFloat(inp.value) : NaN;
  return isFinite(wan) && wan > 0 ? Math.round(wan * 1000000) : 0; /* 万元 → 分 */
}
function acqDDReportHtml(dl) {
var rep = dl.ddReport;
if (!rep) return '';
var lines = ACQ_DD_LINES.map(function (ln) {
var L = rep.lines[ln.key];
if (!L) return '';
var items = L.findings.length? L.findings.map(function (f) {
return acqEsc(f.label) + (f.remediated? '（卖方已答应整改）': '，修复约 ' + acqMoneyWanC(f.fixCostC)) +
(f.severity === '重大'? '': '');
}).join('；'): '没查出问题';
return '<div style="margin-top:3px"><b>' + L.label + ' · ' + L.grade + '</b>：' + items + '</div>';
}).join('');
return '<div style="margin-top:5px;font-size:11.5px;color:var(--mut)">完整版尽调结论「' + rep.overallGrade + '」，置信高。' +
'核实年营收约 ' + acqMoneyWanC(rep.verifiedRevC) + '（转让方自报 ' + acqMoneyWanC(rep.reportedRevC) + '）。' + lines +
(rep.fixTotalC > 0 &&!dl.remediateUntilDay? '<div style="margin-top:3px">查实问题修复成本约 ' + acqMoneyWanC(rep.fixTotalC) + '，已压进谈判底价' +
(rep.majorCount? '；有 ' + rep.majorCount + ' 项重大风险，出价上限下调到 ' + acqMoneyWanC(dl.ddOfferCapC || rep.offerCapC) + '，签对赌会加码': '') + '。</div>': '') +
'<div style="margin-top:3px">' + acqEsc(rep.blindNote) + '</div></div>';
}
function acqTabBrands(body, el, B, d) {
var list = acqBrandTargets();
if (!list.length) {
body.innerHTML = '<h4>整体收购</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">眼下没有可以整体谈的对手品牌。等对手手头紧了，或我方现金做厚了，再来看看。</div>';
return;
}
var rows = list.map(function (b) {
var act = '';
var note = '';
if (b.dealId) {
note = '已经在谈，去「我方交易」推进尽调与报价';
act = '<button class="actBtn" data-acq-godeals="1">去我方交易</button>';
} else if (b.coolUntilDay) {
note = '上回谈崩了，' + acqFmtDate(b.coolUntilDay) + ' 前对方不接洽';
} else if (b.blockedByOther) {
note = '手头已经挂着一笔整体收购，同时只谈一家';
} else if (b.tooStrong) {
note = '全盘要价远超我方现金加并购贷能承受的约 ' + acqMoneyWanC(b.affordableC) + '，现在谈也是白谈';
} else {
act = '<button class="actBtn" data-acq-brand="' + b.brandId + '">发起整体收购</button>' +
'<button class="actBtn" data-acq-brand-dd="' + b.brandId + '" style="margin-left:5px">先做完整版尽调</button>';
}
return '<tr><td><b>' + acqEsc(b.name) + '</b><br><span style="color:var(--mut);font-size:11.5px">' +
acqEsc(b.trait) + ' · ' + acqEsc(b.kind) + ' · 广州 ' + b.storeCount + ' 家店</span></td>' +
'<td>' + acqEsc(b.stanceNote) + (b.sellerStyle? '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(b.sellerStyle.styleText) + '</span>': '') + (note? '<br><span style="color:#FFD479;font-size:11.5px">' + acqEsc(note) + '</span>': '') + '</td>' +
'<td class="r">' + acqMoneyWanC(b.askC) + '<br><span style="color:var(--mut);font-size:11.5px">全盘要价</span></td>' +
'<td class="r">营收 ' + acqMoneyWanC(b.reportedRevC) + '<br><span style="color:var(--mut);font-size:11.5px">利润 ' + acqMoneyWanC(b.reportedEbitdaC) + ' · 对方自报</span></td>' +
'<td>' + act + '</td></tr>';
}).join('');
body.innerHTML = '<h4>整体收购对手品牌</h4><table class="pl"><tr><th>品牌</th><th>对方姿态</th><th class="r">要价</th><th class="r">年营收 / 利润（自报）</th><th></th></tr>' + rows + '</table>' +
'<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">整体收购是把对方全部门店和牌子一起买下，还价最多谈 ' + ACQ_PARAMS.brandMaxRounds +
' 轮，可以分期、对赌，也能申请并购贷款（最多贷成交价一半）。体量大，建议先做完整版尽调——财务、法务、运营三线查清再报价；不查直接报也可以，风险自己担。交割后留牌还是换牌由我方定，之后有一段整合期把营收爬回来。同时只谈一家。</div>';
body.querySelectorAll('[data-acq-brand]').forEach(function (btn) { btn.addEventListener('click', function () {
var r = GAME.mut.acquire.startBrandDeal(btn.dataset.acqBrand);
if (typeof toastMsg === 'function') toastMsg(r.ok? r.note: r.reason);
if (r.ok) acqTab = 'deals';
acqMarketHome(el, B, d);
});});
body.querySelectorAll('[data-acq-brand-dd]').forEach(function (btn) { btn.addEventListener('click', function () {
var rDD = GAME.mut.acquire.startDD('rival:' + btn.dataset.acqBrandDd, 'full');
if (typeof toastMsg === 'function') toastMsg(rDD.ok? rDD.note: rDD.reason);
if (rDD.ok) acqTab = 'deals';
acqMarketHome(el, B, d);
});});
body.querySelectorAll('[data-acq-godeals]').forEach(function (btn) { btn.addEventListener('click', function () {
acqTab = 'deals'; acqMarketHome(el, B, d);
});});
}
function acqTabMarket(body, el, B, d) {
  var st = acqState();
  var list = acqMarketList();
  if (!list.length) { body.innerHTML = '<h4>转让市场</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">近期没有合适的转让标的，过些日子再来看看。</div>'; return; }
  var rows = list.map(function (p) {
    var rr = p.refRange;
    var t = acqTargetById(p.id);
    var cooling = t && t.coolUntilDay && acqDay() < t.coolUntilDay;
    var deal = acqOpenDealFor(p.id);
    var nego = deal && deal.stage === '报价待确认' && deal.sellerReply === 'counter'
      ? '<br><span style="color:#FFD479;font-size:11.5px">谈判第 ' + deal.round + ' 轮，对方还价 ' + acqMoneyWanC(deal.theirAskC) + '，去「我方交易」答复</span>' : '';
    return '<tr><td><b>' + acqEsc(p.name) + '</b>' + (p.watched ? ' <span class="pill">已关注</span>' : '') + (cooling ? ' <span class="pill">对方冷处理中</span>' : '') + '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(p.city) + ' · ' + acqEsc(p.zone) + ' · ' + acqEsc(p.kind) + ' · ' + p.storeCount + ' 家店</span>' + nego + '</td>' +
      '<td>' + acqEsc(p.reasonLabel) + '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(p.reasonBlurb) + '</span>' +
      (function () { var sty = acqSellerStyle(deal, t); return sty ? '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(sty.styleText) + '</span>' : ''; })() + '</td>' +
      '<td class="r">' + acqMoneyWanC(p.askC) + '</td>' +
      '<td class="r">营收 ' + acqMoneyWanC(p.revRangeC[0]) + ' – ' + acqMoneyWanC(p.revRangeC[1]) + '<br><span style="color:var(--mut);font-size:11.5px">利润 ' + acqMoneyWanC(p.profitRangeC[0]) + ' – ' + acqMoneyWanC(p.profitRangeC[1]) + ' · 转让方自报</span></td>' +
      '<td class="r">' + (rr ? acqMoneyWanC(rr.loC) + ' – ' + acqMoneyWanC(rr.hiC) : '—') + '<br><span style="color:var(--mut);font-size:11.5px">基于公开信息估算 · 置信' + (rr ? rr.confidence : '低') + '</span></td>' +
      '<td class="r">还剩 ' + Math.max(0, p.daysLeft) + ' 天</td>' +
      '<td><button class="actBtn" data-acq-watch="' + p.id + '">' + (p.watched ? '取消关注' : '关注') + '</button>' +
      '<button class="actBtn" data-acq-dd="' + p.id + '" style="margin-left:5px">基础版尽调</button>' +
      '<button class="actBtn" data-acq-ddfull="' + p.id + '" style="margin-left:5px">完整版尽调</button>' +
      '<span style="margin-left:5px;white-space:nowrap">出价 <input id="acqOffer-' + p.id + '" type="number" min="1" step="1" value="' + Math.round(p.askC * 0.9 / 1000000) + '" style="width:64px"> 万' +
      '<button class="actBtn" data-acq-offer="' + p.id + '" style="margin-left:5px">报价谈判</button></span>' +
      (cooling ? '<br><span style="color:var(--mut);font-size:11.5px">' + acqFmtDate(t.coolUntilDay) + ' 前对方不接洽</span>' : '') + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>在架标的</h4><table class="pl"><tr><th>标的</th><th>为什么卖</th><th class="r">转让费要价</th><th class="r">年营收 / 利润（自报区间）</th><th class="r">参考估值区间</th><th class="r">在架剩余</th><th></th></tr>' + rows + '</table>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">营收与利润是转让方自报数，没核对过账本；参考估值基于公开信息估算，基础版尽调查表面问题，完整版三线查清、置信更高，但更贵更久，还要过法务审批与复核。报价可以多轮来回谈，最多谈 ' + ACQ_PARAMS.negoMaxRounds + ' 轮；报得太低对方会直接翻脸，' + ACQ_PARAMS.negoCoolDays + ' 天不再接洽。没查清就签约，风险自己担。</div>';
  body.querySelectorAll('[data-acq-watch]').forEach(function (b) { b.addEventListener('click', function () { GAME.mut.acquire.watch(b.dataset.acqWatch, !st.watch[b.dataset.acqWatch]); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-dd]').forEach(function (b) { b.addEventListener('click', function () {
    var q = GAME.sel.acqDDQuote ? GAME.sel.acqDDQuote(b.dataset.acqDd, 'basic') : null;
    if (q && !acqConfirm('做基础版尽职调查：花 ' + acqMoneyC(q.feeC) + '，' + q.days + ' 天出结论。查租约证照与自报账的明显矛盾，深层问题只能查出一部分。确认？')) return;
    var r = GAME.mut.acquire.startDD(b.dataset.acqDd, 'basic');
    if (typeof toastMsg === 'function') toastMsg(r.ok ? '基础版尽职调查已立项，' + acqFmtDate(r.doneDay) + ' 出结论。' : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-ddfull]').forEach(function (b) { b.addEventListener('click', function () {
    var q = GAME.sel.acqDDQuote ? GAME.sel.acqDDQuote(b.dataset.acqDdfull, 'full') : null;
    if (q && !acqConfirm('做完整版尽职调查：财务、法务、运营三线核查，花 ' + acqMoneyC(q.feeC) + '，' + q.days + ' 天出报告。先送法务合规中心审批，批下来才扣费立项；报告回来还要法务复核，复核过结论才算数，置信能到高。确认送审？')) return;
    var r = GAME.mut.acquire.startDD(b.dataset.acqDdfull, 'full');
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    if (r.ok) acqTab = 'deals';
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-offer]').forEach(function (b) { b.addEventListener('click', function () {
    var t = acqTargetById(b.dataset.acqOffer);
    var offerC = acqWanInput(body, 'acqOffer-' + t.id);
    if (!offerC) { if (typeof toastMsg === 'function') toastMsg('先填一个出价（万元）。'); return; }
    if (!acqConfirm('向「' + t.name + '」报价 ' + acqMoneyC(offerC) + '（对方要价 ' + acqMoneyC(t.askC) + '）。\n报价不花钱，对方可能点头、还价，也可能觉得没诚意直接不谈。继续？')) return;
    var r = GAME.mut.acquire.makeOffer(t.id, offerC);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
}
function acqSignConfirmText(dl, plan) {
  var pct = ACQ_PARAMS.depositPctDefault;
  var depositC = acqRoundYuanC(dl.priceC * pct / 100);
  var lines = ['成交价 ' + acqMoneyC(dl.priceC) + '，现在付定金 ' + acqMoneyC(depositC) + '（' + pct + '%），换 ' + ACQ_PARAMS.exclusiveDays + ' 天排他期。',
    '公司账户现有 ' + acqMoneyC(acqCashYuan() * 100) + '。签约后我方毁约，定金不退；卖方毁约，双倍返还。'];
  if (plan === 'full') lines.push('付款方式：交割时一次付清余款 ' + acqMoneyC(dl.priceC - depositC) + '。');
  else {
    var downC = acqRoundYuanC(dl.priceC * ACQ_PARAMS.downPctDefault / 100);
    var tailC = dl.priceC - downC;
    lines.push('付款方式：首付 ' + acqMoneyC(downC) + '（定金已计入，交割时再补 ' + acqMoneyC(downC - depositC) + '），余款 ' + acqMoneyC(tailC) + ' 分 ' + ACQ_PARAMS.instPeriodsDefault + ' 期，每 ' + ACQ_PARAMS.instIntervalDays + ' 天到期自动从公司账户扣款。');
    lines.push('尾款逾期按对价万分之五/日计罚息，并留一笔合同履约信用记录；逾期超过 ' + ACQ_PARAMS.overdueSueDays + ' 天卖方会起诉，之后的罚息翻倍。');
    if (plan === 'earnout') lines.push('对赌：卖方承诺交割后观察期营收达标（留牌看 ' + ACQ_PARAMS.earnoutDaysKeep + ' 天、换牌看 ' + ACQ_PARAMS.earnoutDaysRebrand + ' 天，关店则作废）。没达标按差额比例扣减尾款；超额达标尾款照付，另付超额奖励（封顶对价 5%）。');
  }
  lines.push('确认签约？');
  return lines.join('\n');
}
function acqTabDeals(body, el, B, d) {
  var st = acqState();
  st.deals.forEach(function (dl) { acqPollLegalDD(dl); });
  var rows = st.deals.slice().reverse().map(function (dl) {
    var t = acqDealTarget(dl);
    var name = dl.targetName || (t ? t.name : dl.targetRef);
    var find = dl.ddReport ? '' : dl.ddFindings && dl.ddFindings.length ? dl.ddFindings.map(function (f) { return f.label; }).join('；')
      : dl.ddState === '法务审批中' ? '完整版尽调在法务合规中心等批，还没扣钱'
      : dl.ddState === '待法务复核' ? '完整版报告法务正在复核，结论还没生效'
      : dl.ddState === '查证中' ? (dl.ddTier === 'full' ? '完整版尽调' : '基础版尽调') + '进行中，预计 ' + acqFmtDate(dl.ddDoneDay) + ' 出报告'
      : (dl.ddId ? '没查出问题' : '还没做尽职调查');
    if (dl.ddNote) find += (find ? '；' : '') + dl.ddNote;
    var view = acqDealView(dl.id);
    var extra = '';
    if (dl.stage === '报价待确认' && dl.sellerReply === 'counter') {
      extra = '<br><span style="color:#FFD479;font-size:11.5px">第 ' + dl.round + '/' + acqMaxRounds(dl) + ' 轮：我方出 ' + acqMoneyWanC(dl.myOfferC) + '，对方还 ' + acqMoneyWanC(dl.theirAskC) +
        (dl.rivalBid ? '；' + acqEsc(dl.rivalBid.name) + '已出价 ' + acqMoneyWanC(dl.rivalBid.amtC) : '') +
        '。' + acqFmtDate(dl.replyDeadlineDay) + ' 前答复，过期谈崩' + (dl.rivalBid ? '，店会被' + acqEsc(dl.rivalBid.name) + '买走' : '') + '</span>' +
        (view && view.sellerStyle ? '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(view.sellerStyle.styleText) + '</span>' : '');
    }
    if (view && view.schedule.length) {
      extra += '<br><span style="font-size:11.5px;color:var(--mut)">尾款 ' + acqMoneyWanC(view.tailC) + '：' + view.schedule.map(function (x) {
        return '第' + x.n + '期 ' + acqMoneyWanC(x.amtC) + (x.status === '已付' ? ' 已付' : x.status === '已扣减' ? ' 已扣减' : x.dueDay ? ' ' + acqFmtDate(x.dueDay) + '到期' + (x.status === '逾期' ? '（已逾期，罚息在走）' : '') : ' 待交割');
      }).join('；') + '</span>';
    }
    if (view && view.earnout) {
      var eo = view.earnout;
      extra += '<br><span style="font-size:11.5px;color:var(--mut)">对赌' + eo.status + (eo.status === '观察中'
        ? '：承诺营收 ' + acqMoneyWanC(eo.baselineRevC) + '，目前实际 ' + acqMoneyWanC(eo.actualRevC) + '，' + acqFmtDate(eo.settleDay) + ' 结算'
        : eo.note ? '：' + acqEsc(eo.note) : '') + '</span>';
    }
    if (view && view.loan) {
      var ln2 = view.loan;
      extra += '<br><span style="font-size:11.5px;color:var(--mut)">并购贷款 ' + acqMoneyWanC(ln2.amountYuan * 100) + '（' + acqEsc(ln2.bankName || '') + ' ' + ln2.years + ' 年，年利率 ' + (ln2.rate * 100).toFixed(2) + '%）· ' + ln2.status +
        (ln2.balanceYuan != null ? '，还欠 ' + acqMoneyWanC(ln2.balanceYuan * 100) : '') +
        (ln2.next ? '；下一期本金 ' + acqMoneyWanC(ln2.next.amtYuan * 100) + ' ' + acqFmtDate(ln2.next.dueDay) + ' 到期' + (ln2.next.status === '逾期' ? '（已逾期）' : '') + '，还剩 ' + ln2.next.leftPeriods + ' 期' : '') +
        (ln2.status === '审批中' && ln2.approveDay ? '，预计 ' + acqFmtDate(ln2.approveDay) + ' 放款' : '') + '</span>';
    }
    if (dl.outcome && (dl.stage === '已破裂' || dl.stage === '已放弃')) extra += '<br><span style="font-size:11.5px;color:var(--mut)">' + acqEsc(dl.outcome) + '</span>';
    var act = '';
    if (dl.ddState === '法务审批中' || dl.ddState === '待法务复核') {
      var readyDay = dl.ddState === '法务审批中' ? dl.ddApprReadyDay : dl.ddReviewReadyDay;
      act += '<button class="actBtn" data-acq-ddapprove="' + dl.id + '">' +
        (dl.ddState === '法务审批中' ? '批完整版尽调下单' : '批报告复核') + '</button>' +
        '<button class="actBtn red" data-acq-ddreject="' + dl.id + '" style="margin-left:5px">驳回</button>' +
        '<div style="font-size:11.5px;color:var(--mut);margin-top:4px">' +
        (dl.ddState === '法务审批中'
          ? '法务核材料中，预计 ' + acqFmtDate(readyDay) + ' 起能批；批下来才扣 ' + acqMoneyWanC(dl.ddQuoteFeeC || 0) + ' 立项，' + (dl.ddQuoteDays || '') + ' 天出报告'
          : '法务复核中，预计 ' + acqFmtDate(readyDay) + ' 起能批；复核过结论才算数') + '</div>';
    }
    if ((dl.stage === '接洽中' || dl.stage === '已尽调') && dl.ddEffectiveTier !== 'full') {
      if (!dl.ddEffectiveTier) act += '<button class="actBtn" data-acq-dealdd="' + dl.id + '">基础版尽调</button>';
      act += '<button class="actBtn" data-acq-dealddfull="' + dl.id + '" style="margin-left:5px">完整版尽调</button>';
    }
    if (dl.ddReport && dl.ddEffectiveTier === 'full' && (dl.ddKnownFixC || 0) > 0 &&
        ['接洽中', '已尽调', '报价待确认'].indexOf(dl.stage) >= 0) {
      act += '<button class="actBtn" data-acq-demand="' + dl.id + '" data-mode="remediate" style="margin-left:5px">要求卖方整改</button>' +
        '<button class="actBtn" data-acq-demand="' + dl.id + '" data-mode="discount" style="margin-left:5px">凭报告要求降价</button>';
    }
    if ((dl.stage === '接洽中' || dl.stage === '已尽调') && t) {
      var suggestWan = Math.round((dl.ddOfferCapC > 0 ? dl.ddOfferCapC : t.askC * 0.9) / 1000000);
      act += '<span style="margin-left:5px;white-space:nowrap">出价 <input id="acqDealOffer-' + dl.id + '" type="number" min="1" step="1" value="' + suggestWan + '" style="width:72px"> 万' +
        '<button class="actBtn" data-acq-dealoffer="' + dl.id + '" style="margin-left:5px">报价谈判</button></span>' +
        (acqIsBrandDeal(dl) && !dl.ddEffectiveTier
          ? '<div style="font-size:11.5px;color:#FFD479;margin-top:4px">还没做尽调就整体报价，账面和负债都没核实，风险自己担；建议先做完整版尽调。</div>' : '');
    }
    if (dl.stage === '报价待确认') {
      act = '<button class="actBtn" data-acq-accept="' + dl.id + '">接受 ' + acqMoneyWanC(dl.agreedC || dl.myOfferC) + '</button>';
      if (dl.sellerReply === 'counter' && (dl.round || 0) < acqMaxRounds(dl))
        act += '<span style="margin-left:5px;white-space:nowrap">加价到 <input id="acqCounter-' + dl.id + '" type="number" min="1" step="1" value="' + Math.round(((dl.myOfferC || 0) + (dl.theirAskC || 0)) / 2 / 1000000) + '" style="width:64px"> 万' +
          '<button class="actBtn" data-acq-counter="' + dl.id + '" style="margin-left:5px">再谈一轮</button></span>';
    }
    if (dl.stage === '已接受') act = '<button class="actBtn" data-acq-sign="' + dl.id + '" data-plan="full">签约·一次付清</button>' +
      '<button class="actBtn" data-acq-sign="' + dl.id + '" data-plan="installment" style="margin-left:5px">签约·分期付款</button>' +
      '<button class="actBtn" data-acq-sign="' + dl.id + '" data-plan="earnout" style="margin-left:5px">签约·分期+对赌</button>';
    if (dl.stage === '已签约' || dl.stage === '待并店') act = '<button class="actBtn" data-acq-keep="' + dl.id + '">留牌经营</button><button class="actBtn" data-acq-rebrand="' + dl.id + '" style="margin-left:5px">换牌行无疆</button><button class="actBtn red" data-acq-close="' + dl.id + '" style="margin-left:5px">关店处置</button>';
    if (dl.stage === '已交割' && view && view.owingC > 0) act += '<button class="actBtn" data-acq-payinst="' + dl.id + '">提前付下一期尾款</button>';
    if (ACQ_PARAMS.acqLoanStages.indexOf(dl.stage) >= 0 && dl.priceC > 0 && !(view && view.loan)) {
      var banks2 = acqLoanBankList();
      var capWan = Math.floor(dl.priceC * 0.5 / 1000000);
      if (banks2.length && capWan >= 1) {
        var q0 = acqLoanQuote(dl.id, null, capWan * 1000000, 3);
        act += '<div style="margin-top:6px;font-size:11.5px;color:var(--mut)">并购贷款：最多贷成交价一半（' + capWan + ' 万），三到五年，以买下的店和股权作抵押，按季还本' +
          (q0.ok ? '；' + acqEsc(q0.bankName) + '今日报价年利率 ' + (q0.rate * 100).toFixed(2) + '%' : '') + '</div>' +
          '<span style="white-space:nowrap"><select id="acqLoanBank-' + dl.id + '">' + banks2.map(function (b) { return '<option value="' + b.id + '"' + (q0.ok && b.id === q0.bankId ? ' selected' : '') + '>' + acqEsc(b.name) + '</option>'; }).join('') + '</select>' +
          ' <input id="acqLoanAmt-' + dl.id + '" type="number" min="1" step="1" value="' + capWan + '" style="width:64px"> 万' +
          ' <select id="acqLoanYears-' + dl.id + '"><option value="3">3 年</option><option value="4">4 年</option><option value="5">5 年</option></select>' +
          '<button class="actBtn" data-acq-loan="' + dl.id + '" style="margin-left:5px">申请并购贷款</button></span>';
      }
    }
    if (['接洽中', '尽调中', '已尽调', '报价待确认', '已接受'].indexOf(dl.stage) >= 0) act += '<button class="actBtn red" data-acq-walk="' + dl.id + '" style="margin-left:5px">放弃</button>';
    var rec = dl.stage === '已交割' ? acqReconcile(dl.id) : null;
    return '<tr><td><b>' + acqEsc(name) + '</b>' + (acqIsBrandDeal(dl) ? ' <span class="pill">整体收购 · ' + (t ? t.storeCount : 0) + ' 家店</span>' : '') +
      '<br><span style="color:var(--mut);font-size:11.5px">' + acqFmtDate(dl.createdDay) + ' 开始谈</span></td>' +
      '<td>' + dl.stage + extra + '</td><td style="max-width:340px">' + acqEsc(find) + acqDDReportHtml(dl) + '</td>' +
      '<td class="r">' + (dl.priceC ? acqMoneyWanC(dl.priceC) : dl.myOfferC ? '报价 ' + acqMoneyWanC(dl.myOfferC) : '—') + (dl.depositC ? '<br><span style="color:var(--mut);font-size:11.5px">定金 ' + acqMoneyWanC(dl.depositC) + '</span>' : '') + (view && view.owingC > 0 ? '<br><span style="color:#FFD479;font-size:11.5px">尾款还欠 ' + acqMoneyWanC(view.owingC) + '</span>' : '') + '</td>' +
      '<td class="r">' + (rec ? (rec.ok ? '账对得上' : rec.owingC > 0 ? '尾款未付清' : '差 ' + acqMoneyC(rec.diffC)) : '—') + '</td><td>' + act + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>我方交易</h4>' + (st.deals.length ? '<table class="pl"><tr><th>标的</th><th>谈到哪一步</th><th>尽调查出的情况</th><th class="r">成交价 / 定金</th><th class="r">对账</th><th></th></tr>' + rows + '</table>' : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有谈过收购，先去转让市场看看在架的店。</div>');
  body.querySelectorAll('[data-acq-accept]').forEach(function (b) { b.addEventListener('click', function () { GAME.mut.acquire.acceptDeal(b.dataset.acqAccept); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-ddapprove]').forEach(function (b) { b.addEventListener('click', function () {
    var r = GAME.mut.acquire.approveDD(b.dataset.acqDdapprove);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-ddreject]').forEach(function (b) { b.addEventListener('click', function () {
    if (!acqConfirm('驳回这单？下单审批驳回不扣钱；报告复核驳回则报告不采纳、尽调费退不回来。')) return;
    var r = GAME.mut.acquire.rejectDD(b.dataset.acqDdreject);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-dealdd]').forEach(function (b) { b.addEventListener('click', function () {
    var r = GAME.mut.acquire.startDD(b.dataset.acqDealdd, 'basic');
    if (typeof toastMsg === 'function') toastMsg(r.ok ? '基础版尽职调查已立项，' + acqFmtDate(r.doneDay) + ' 出结论。' : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-dealddfull]').forEach(function (b) { b.addEventListener('click', function () {
    var q = GAME.sel.acqDDQuote ? GAME.sel.acqDDQuote(b.dataset.acqDealddfull, 'full') : null;
    if (q && !acqConfirm('做完整版尽职调查：财务、法务、运营三线核查，花 ' + acqMoneyC(q.feeC) + '，' + q.days + ' 天出报告。先送法务合规中心审批，批下来才扣费立项；报告回来还要法务复核。确认送审？')) return;
    var r = GAME.mut.acquire.startDD(b.dataset.acqDealddfull, 'full');
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-demand]').forEach(function (b) { b.addEventListener('click', function () {
    var mode = b.dataset.mode;
    if (!acqConfirm(mode === 'remediate'
      ? '把完整版报告摆给卖方，要求交割前自费把查实问题整改结清？对方可能答应（要等整改完再签约），也可能不肯、改在价格上让步。'
      : '把完整版报告摆给卖方，要求按查实问题降价？对方让价后计一轮还价，接受新价就能签。')) return;
    var r = GAME.mut.acquire.demandRemediation(b.dataset.acqDemand, mode);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-dealoffer]').forEach(function (b) { b.addEventListener('click', function () {
    var dl = acqDealById(b.dataset.acqDealoffer);
    var t = acqDealTarget(dl);
    var offerC = acqWanInput(body, 'acqDealOffer-' + dl.id);
    if (!offerC) { if (typeof toastMsg === 'function') toastMsg('先填一个出价（万元）。'); return; }
    if (!acqConfirm('向「' + (t ? t.name : '') + '」报价 ' + acqMoneyC(offerC) + '（对方要价 ' + acqMoneyC(t ? t.askC : 0) + '）。\n报价不花钱，对方可能点头、还价，也可能觉得没诚意直接不谈。继续？')) return;
    var r = GAME.mut.acquire.makeOffer(dl.id, offerC);
    if (r && r.overCap) {
      if (!acqConfirm(r.reason + '\n确认明知重大风险仍按这个价报？')) { acqMarketHome(el, B, d); return; }
      r = GAME.mut.acquire.makeOffer(dl.id, offerC, { confirmOverCap: true });
    }
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-counter]').forEach(function (b) { b.addEventListener('click', function () {
    var offerC = acqWanInput(body, 'acqCounter-' + b.dataset.acqCounter);
    if (!offerC) { if (typeof toastMsg === 'function') toastMsg('先填一个加价后的出价（万元）。'); return; }
    var r = GAME.mut.acquire.counterOffer(b.dataset.acqCounter, offerC);
    if (r && r.overCap && acqConfirm(r.reason + '\n确认明知重大风险仍按这个价报？'))
      r = GAME.mut.acquire.counterOffer(b.dataset.acqCounter, offerC, { confirmOverCap: true });
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-sign]').forEach(function (b) { b.addEventListener('click', function () {
    var dl = acqDealById(b.dataset.acqSign);
    var plan = b.dataset.plan || 'full';
    if (!acqConfirm(acqSignConfirmText(dl, plan))) return;
    var opts = plan === 'full' ? {} : { payPlan: 'installment', downPct: ACQ_PARAMS.downPctDefault, periods: ACQ_PARAMS.instPeriodsDefault, earnout: plan === 'earnout' };
    var r = GAME.mut.acquire.signDeal(dl.id, opts);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? '签约了，定金 ' + acqMoneyC(r.depositC) + ' 已付，接下来定并店方式。' : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-payinst]').forEach(function (b) { b.addEventListener('click', function () {
    var view = acqDealView(b.dataset.acqPayinst);
    var next = view ? view.schedule.filter(function (x) { return x.status === '待付' || x.status === '逾期'; })[0] : null;
    if (next && !acqConfirm('提前付「' + view.targetName + '」尾款第 ' + next.n + ' 期 ' + acqMoneyC(next.amtC) + (next.status === '逾期' ? '（另有逾期罚息，到期日 ' + acqFmtDate(next.dueDay) + '）' : '（原定 ' + acqFmtDate(next.dueDay) + ' 到期）') + '。公司账户现有 ' + acqMoneyC(acqCashYuan() * 100) + '。确认付款？')) return;
    var r = GAME.mut.acquire.payInstallment(b.dataset.acqPayinst);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? '尾款第 ' + r.n + ' 期付清了' + (r.penaltyC ? '，含逾期罚息 ' + acqMoneyC(r.penaltyC) : '') + '。' : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-loan]').forEach(function (b) { b.addEventListener('click', function () {
    var dealId = b.dataset.acqLoan;
    var amtC = acqWanInput(body, 'acqLoanAmt-' + dealId);
    var bankSel = body.querySelector('#acqLoanBank-' + dealId);
    var yearsSel = body.querySelector('#acqLoanYears-' + dealId);
    var years = yearsSel ? (+yearsSel.value || 3) : 3;
    if (!amtC) { if (typeof toastMsg === 'function') toastMsg('先填申请金额（万元）。'); return; }
    var q = acqLoanQuote(dealId, bankSel ? bankSel.value : null, amtC, years);
    if (!q.ok) { if (typeof toastMsg === 'function') toastMsg(q.reason); return; }
    if (!acqConfirm('向' + q.bankName + '申请并购贷款 ' + acqMoneyC(amtC) + '（成交价 ' + acqMoneyC(q.priceC) + '，最多贷一半 ' + acqMoneyC(q.capC) + '）。\n期限 ' + years + ' 年，年利率 ' + (q.rate * 100).toFixed(2) + '%，签约后锁定；以买下的店和股权作抵押。' + q.schedulePreview + '。\n银行约 ' + q.approveDays + ' 天出结果，放款直接进公司账户。逾期未还利率会上浮，并留一笔信用记录。确认申请？')) return;
    var r = GAME.mut.acquire.applyLoan(dealId, amtC, years, bankSel ? bankSel.value : null);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  /* v2.65：退居二线时收购先拦下请老板确认，亲手点确认才交割 */
  var acqChoose = function (dealId, mode) {
    var r = GAME.mut.acquire.chooseIntegMode(dealId, mode);
    if (r && !r.ok && r.needFounderConfirm &&
        acqConfirm((r.reason || '这件大事得等老板亲自拍板。') + '\n\n你确认亲手拍板办这笔收购交割吗？'))
      r = GAME.mut.acquire.chooseIntegMode(dealId, mode, { founderConfirmed: true });
    return r;
  };
  body.querySelectorAll('[data-acq-keep]').forEach(function (b) { b.addEventListener('click', function () { var r = acqChoose(b.dataset.acqKeep, 'keep'); if (typeof toastMsg === 'function') toastMsg(r.ok ? (r.brand && r.merged ? '并进原有的同名牌子一起管了。' : '留牌经营定下来了，原招牌照常开；去多品牌那边给这个牌子定个负责人。') : r.reason); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-rebrand]').forEach(function (b) { b.addEventListener('click', function () { var r = acqChoose(b.dataset.acqRebrand, 'rebrand'); if (!r.ok && typeof toastMsg === 'function') toastMsg(r.reason); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-close]').forEach(function (b) { b.addEventListener('click', function () { var r = acqChoose(b.dataset.acqClose, 'close'); if (!r.ok && typeof toastMsg === 'function') toastMsg(r.reason); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-walk]').forEach(function (b) { b.addEventListener('click', function () { GAME.mut.acquire.walkAway(b.dataset.acqWalk); acqMarketHome(el, B, d); }); });
}
function acqTabInbound(body, el, B, d) {
  var list = acqInboundList();
  if (!list.length) {
    body.innerHTML = '<h4>对手来谈</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有对手上门谈收购我方的店。真有人递话过来，会出现在这里；卖不卖全看我方，不答复也不会有事。</div>';
    return;
  }
  var rows = list.map(function (x) {
    var act = '';
    var extra = '';
    if (x.state === '待回应') {
      var store = acqOwnStoreById(x.targetStoreId);
      extra = '<br><span style="color:#FFD479;font-size:11.5px">' + acqEsc(x.brandName) + '出价 ' + acqMoneyWanC(x.amtC) +
        (x.round ? '（谈到第 ' + x.round + '/' + x.maxRounds + ' 轮，我方要过 ' + acqMoneyWanC(x.myAskC) + '）' : '') +
        '，' + acqFmtDate(x.expireDay) + ' 前答复，过期作废</span>' +
        (x.buyerStyle ? '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(x.buyerStyle.styleText) + '</span>' : '') +
        (store ? '<br><span style="color:var(--mut);font-size:11.5px">这家店日营收约 ' + acqMoneyC((store.revenue || 0) * 100) + '，健康 ' + (store.health != null ? store.health : '—') + '，员工 ' + (store.staff || 0) + ' 人。接受后一半员工转到其他店，其余协商解除并付安置费，对价进公司账户，这家店换上' + acqEsc(x.brandName) + '的招牌。</span>' : '');
      act = '<button class="actBtn" data-acq-in-accept="' + x.id + '">接受 ' + acqMoneyWanC(x.amtC) + '</button>' +
        '<span style="margin-left:5px;white-space:nowrap">还价到 <input id="acqInAsk-' + x.id + '" type="number" min="1" step="1" value="' + Math.round(x.amtC * 1.25 / 1000000) + '" style="width:64px"> 万' +
        '<button class="actBtn" data-acq-in-counter="' + x.id + '" style="margin-left:5px">还价</button></span>' +
        '<button class="actBtn red" data-acq-in-reject="' + x.id + '" style="margin-left:5px">拒绝</button>';
    } else if (x.outcome) {
      extra = '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(x.outcome) + (x.consequence ? '。' + acqEsc(x.consequence) : '') + '</span>';
    }
    return '<tr><td><b>' + acqEsc(x.storeName) + '</b><br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(x.city) + (x.zone ? ' · ' + acqEsc(x.zone) : '') + ' · ' + acqFmtDate(x.day) + ' 递的话</span></td>' +
      '<td>' + acqEsc(x.brandName) + '想收购' + extra + '</td>' +
      '<td class="r">' + acqMoneyWanC(x.amtC) + '</td><td>' + x.state + '</td><td>' + act + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>对手来谈</h4><table class="pl"><tr><th>我方门店</th><th>谁想买</th><th class="r">对方出价</th><th>状态</th><th></th></tr>' + rows + '</table>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">不卖完全没关系：拒绝或不答复，店还是我方的。还价最多谈 ' + ACQ_PARAMS.inboundMaxRounds + ' 轮，要价太高对方会收回意向。</div>';
  body.querySelectorAll('[data-acq-in-accept]').forEach(function (b) { b.addEventListener('click', function () {
    var x = acqInboundById(b.dataset.acqInAccept);
    if (!x) return;
    if (!acqConfirm('把「' + x.storeName + '」以 ' + acqMoneyC(x.amtC) + ' 卖给' + x.brandName + '？\n对价进公司账户；一半员工转到同品牌其他店，其余协商解除并付安置费；这家店之后换上' + x.brandName + '的招牌营业，不再是我方的店。确认出售？')) return;
    var r = GAME.mut.acquire.respondInbound(x.id, 'accept');
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-in-counter]').forEach(function (b) { b.addEventListener('click', function () {
    var askC = acqWanInput(body, 'acqInAsk-' + b.dataset.acqInCounter);
    if (!askC) { if (typeof toastMsg === 'function') toastMsg('先填一个还价金额（万元）。'); return; }
    var r = GAME.mut.acquire.respondInbound(b.dataset.acqInCounter, 'counter', askC);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-in-reject]').forEach(function (b) { b.addEventListener('click', function () {
    var x = acqInboundById(b.dataset.acqInReject);
    if (!x) return;
    if (!acqConfirm('回绝' + x.brandName + '收购「' + x.storeName + '」的意向？店还是我方的，对方接下来可能换个打法。')) return;
    var r = GAME.mut.acquire.respondInbound(x.id, 'reject');
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
}
function acqTabAssets(body, el, B, d) {
  var st = acqState();
  if (!st.holdings.length) { body.innerHTML = '<h4>已收购的店</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有买下过店。谈成第一笔之后，买来的店会出现在这里。</div>'; return; }
  var rows = st.holdings.map(function (h) {
    var p = acqIntegProgress(h.dealId);
    var view = acqDealView(h.dealId);
    var tail = view && view.owingC > 0 ? '尾款还欠 ' + acqMoneyWanC(view.owingC) : '款项已结清';
    var eo = view && view.earnout ? '；对赌' + view.earnout.status + (view.earnout.status === '观察中' ? '，' + acqFmtDate(view.earnout.settleDay) + ' 结算' : '') : '';
    var integNote = h.integReport ? '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(h.integReport.note) + '</span>'
      : (h.integStores ? '<br><span style="color:var(--mut);font-size:11.5px">整合期到 ' + acqFmtDate(h.integEndDay) + '，营收从七成往全额爬，整合已花 ' + acqMoneyWanC(h.integCostPaidC || 0) + '</span>' : '');
    return '<tr><td>' + acqEsc(h.brandHandover ? h.brandHandover.name : '') + '</td><td>' + (h.mode === 'keep' ? '留牌经营' : h.mode === 'rebrand' ? '换牌行无疆' : '已关店处置') + '</td>' +
      '<td class="r">' + (h.storeIds || []).length + ' 家</td><td class="r">' + (p ? Math.round(p.progress * 100) + '%' : '—') + '</td>' +
      '<td>' + acqFmtDate(h.integStartDay) + ' 交割<br><span style="color:var(--mut);font-size:11.5px">' + tail + eo + '</span>' + integNote + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>已收购的店</h4><table class="pl"><tr><th>原来的招牌</th><th>怎么处理</th><th class="r">门店数</th><th class="r">融入进度</th><th>交割日</th></tr>' + rows + '</table>';
}
ACQUIRE_READY = true;
