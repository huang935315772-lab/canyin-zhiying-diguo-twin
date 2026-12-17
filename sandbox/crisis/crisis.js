/* ================= 危机事件与公关战 · crisis.js（v1.5 一期） =================
 * 依据：sandbox/CRISIS-DESIGN.md 一期范围（稿 §15 一期行）：
 *   · crisis 域懒种子（GAME.state.crisis，store.js 占位见 CRISIS-SPLICE.md）；
 *   · 苗头机制：omens 池 + XRISK 挂载（cross.js 的 XWARN 通道，挂载补丁见
 *     CRISIS-SPLICE.md；本模块 raiseOmen 时守卫直推同形状条目，未挂载时
 *     crisisXriskEntries() 供风险页现算读）；
 *   · 三类信号源日推进现算（稿 §4.1）：门店 health 分段倍率、未处理投诉
 *     7 天攒积打开、computeIntent ≥70 员工占比打开；判定用「日 + 事件 id」
 *     种子随机，快进与逐日推进结果一致；
 *   · 食安 / 投诉发酵 / 劳资三类事件全链：苗头 → 2 级 → 3 级 → 4 级，
 *     时间窗照稿 §13（苗头 5 天 / L2 2 天 / L3 1 天 / 官方 7–15 天种子定），
 *     日界逐日判定、不跳窗；
 *   · 稿 §6 四中心处置动作表全量（品牌营销 / 法务合规 / 客户服务 / 审计风控
 *     + 质量安全一票封店 + 苗头期预防动作），统一走 mut.crisis.act；
 *     每级最低动作组合为达标线（稿 §6.4），窗内达标必止升（硬承诺）；
 *   · 冲击只走 GAME.mut.customers.addImpulse（稿 §7.1 矩阵一期三类行）与
 *     GAME.mut.money（罚款照稿 §13 量级）；不新增客流系数、不另起账本；
 *   · 保护期（214–243 只出苗头、244 起 2 级、251 起 3–4 级）+ 读档 7 天
 *     宽限 + 封顶（并发 ≤2、重大 60 天 ≤1、一般 30 天 ≤2、单店单层 ≤−12、
 *     同城连带 ≤−3/层）全部落 CRISIS_PARAMS 与判定；
 *   · crisisDayTick 订阅 GAME 'time' 按 _day 幂等自跑，不改 SIM。
 * 二期预留（本轮不做，字段/接口按契约留口）：监管全量与 credit.record 落账、
 *   批次污染（sourceRef 只留批次 id 引用口，不自造批次）、对手抹黑全线与
 *   counterClaim 反制索赔（桩，恒 false）、已上市股价冲击。
 * v2.3 二期（本轮）：① 声明反噬——调查结论出时，若此前已发声明且结论证实
 *   自家真有问题，热度 +20、该事件客层信任冲击加倍（封顶 −12 不变）；② 行政
 *   处罚结案调 GAME.mut.credit.record('公共', …) 落一笔公共记录（kind 按信用稿
 *   §5.1 表，公示期与梯度归信用稿；v2.5 改调 addPublic 双写，见 crisisFileCreditRecord）；③ 股价冲击——已上市时升 3 级 −4%、升 4 级
 *   再追加 −9%（每级一次，平息不回补），资本域无市场事件口时先占位；未上市改
 *   两处只读咬合：估值报告「风险提示」列进行中/近 180 天重大危机、银行新增借款
 *   报价在重大危机进行中加点；④ 抹黑反制全线——对手花钱发起（aggr ≥60 且账上
 *   有钱，目标营收最高店）、客服核查揭晓种子定性、属实解锁固定证据 → 律师函 →
 *   平台下架（热度 −40）→ 向对手索赔（花费 1.5–2 倍，走竞争域外部扣款写口，
 *   对手贴身门店压力 14 天减半走竞争域压力重算），不实则链关闭转常规处置。
 *   本批不做监管类全量与批次污染（留待以后版本）。本轮只改本文件 + 竞争域
 *   写口（rivals.js）+ 银行报价加点（bank.js）+ 估值风险提示（valuation-report.js），
 *   不碰 twin.html、不碰 store.js / citystats.js / citypanel-render.js。
 * v2.5（本轮，规格见 sandbox/v25-scope.md）：① 监管类全量（市监突击检查 /
 *   消防检查 / 环保油烟 / 职业打假）：kind='监管'，四 sub，权重读信用公示 /
 *   纳税等级 / 食安 3 级联动 / 投诉阈值 / 消防验收临近；处置走法务合规中心
 *   （监管沟通 / 律师函 / 打假私了 / 打假应诉）与既有四中心动作；处罚落账
 *   改调 credit.addPublic（双写 public + ledger），kind 名按 CREDIT §5.1 统一；
 *   ② 批次污染（kind='食安'、sub='批次污染'）：只读 kitchen 台账
 *   （kitchenBadBatch / kitchenBatchTrace），封存与召回走 kitchen 写口；
 *   ③ 打假私了/应诉启用（去「二期启用」标注）。本轮只改本文件 + kitchen.js +
 *   credit.js（一行注册 + _noTier 透传）+ customers.js（两类投诉产生条件），
 *   不碰 twin.html、不碰 save.js / build-twin.mjs（准备组已完成）、不碰 store.js /
 *   capital/* / finance/* / bank/* / SIM / 手机游戏仓库。
 * 三期预留：舆情全量、转机正向传播、危机复盘页（log 已全程留痕可读）。
 * v2.2 入口线（本轮）：① 追责线落地——内部调查 2 天出结论（结论种子预定，
 *   与 testResult 同机制），结论出后解锁「追究责任」，追责后该店同类信号
 *   30 天权重减半（防复发）；② 统一处置详情入口——crisisDetailHTML 一条
 *   危机全貌（出了什么事、还剩几天、已做了什么、还差什么、已花多少钱、
 *   结案小结），工作台「待处置」条、门店状态条、风险预警条目、顶栏横条
 *   均可一点直达；③ 平时入口——crisisOverviewHTML（审计风控工作台常驻：
 *   进行中/苗头/最近结案/大事记/风险店提示，无事也不留白）；④ 结案小结
 *   crisisOutcome（罚款 + 处置花费 + 分客层口碑冲击汇总）。
 *   本轮只改本文件，不碰任何共享文件；宿主挂点见 CRISIS-SPLICE.md P8–P11。
 * v2.28 危机公关深水区（本轮，只改本文件）：① 舆情监测——每案记议论走势
 *   （heatCurve 逐日落点）、议论档位与波及门店/客层、照现状推后三天的走势，
 *   详情页以柱形走势呈现（不贴数值）；② 媒体关系——记者来访事件（接受采访 /
 *   婉拒 / 安排探店三选，过期不答复报道照发），媒体关系值（st.media.relation）
 *   影响报道倾向与议论涨落；③ 声明三档——强硬澄清 / 诚恳致歉整改 / 低调冷处理，
 *   各档真实成本、时效与后果，选错档反噬（强硬而自家真有问题、致歉而实为抹黑、
 *   冷处理压不住已传开的事态）；④ 对手落井下石——危机期间对手趁机抢客（走竞争域
 *   startPromo）/ 散播（走 externalSpend，议论升温 + 客层冲击）/ 挖角（走
 *   poachStart），只读对手状态、只经竞争域写口，不直改 rivals。
 * v2.40 品牌营销联动（本轮，只改本文件 + marketing/abtest.js 品牌节）：
 * ① 代言人出事成案 crisisBrandScandal（投诉发酵·代言人风波，保护期只出
 * 苗头、闸门放行即成案）；② 风波期间推广不停议论放大、暂停推广降温，
 * 读 abtest.brand 现况进 crisisHeatDailyDelta（没做品牌活动恒 0，
 * 既有数值不变）；③ 灭火 crisisMarketingDampen（营销侧付钱后调用：
 * 议论降温 + 三天持续降温 + 媒体关系回暖 + 口碑小额回补同一本账）。
 * 界面文案红线：渲染函数只写店里出了什么事、还剩几天、要花多少钱；
 *   不出现热度数值、权重、系数、质量分等实现表述（稿 §12）。
 * 就绪旗 CRISIS_READY：函数声明会提升、var 不会，守卫只认它。
 */
var CRISIS_READY = false;

/* ================= 参数区（稿 §13，可调数值集中于此，函数内不散写） ================= */
var CRISIS_PARAMS = {
  openDay: 214,                 // 开局锚定日（与 COMPETITION 观察期同窗）
  protectOmenOnlyUntil: 243,    // 214–243 只出苗头不成案
  protectLevel2Until: 250,      // 244–250 最高 2 级；251 起开放 3–4 级
  readGraceDays: 7,             // 读档宽限：自当前天起 7 天只出苗头（稿 §10/§14）
  maxActive: 2,                 // 并发封顶：同时进行中 ≤2（稿 §10/§13）
  majorGapDays: 60,             // 重大（≥3 级）任意 60 天至多 1 次
  minorWindowDays: 30,          // 一般危机（成案）任意 30 天至多 2 次
  minorMaxInWindow: 2,
  omenWindowDays: 5,            // 苗头窗（稿 §13）
  windowL2: 2,                  // 发酵窗（稿 §13）
  windowL3: 1,                  // 爆发窗（稿 §13）
  officialMinDays: 7,           // 官方节奏 7–15 天（稿 §13），按危机 id 种子定
  officialMaxDays: 15,
  observeDays: 3,               // 2 级达标压回 1 级观察天数（稿 §5.1）
  heatMax: 100,                 // 内部计量上限（不进界面）
  heatDailyRise: 4,             // 无处置时每日升温（内部）
  heatHotline: 85,              // 媒体跟进线（内部，二期舆情用）
  logCap: 200,                  // 大事记上限（稿 §2.1）
  /* 信号源（稿 §4.1） */
  baseWeight: { '食安': 0.03, '投诉发酵': 0.20, '劳资': 0.20, '监管': 0.01 }, // v2.5：市监日常抽查低频基线（单店单日）
  /* v2.5 监管类新增参数（规格 §3.2：只改参数不动函数） */
  regPublicMult: 3,             // 有公示中食安记录 → 市监权重 ×3（CRISIS §4.1）
  regTaxDMult: 2,               // 纳税 D 级 → 市监权重 ×2
  regFoodL3Mult: 3,             // 食安类危机升到 3 级后 30 天内 → 市监权重 ×3（CRISIS §3.3）
  regComplaintThreshold: 3,     // 环保 / 打假投诉 7 天内未处理攒够 3 起 → 权重打开为 1（必亮）
  regComplaintWindowDays: 7,
  regFakeSettleYearLimit: 3,    // 一年内私了 ≥3 次，打假人权重 ×2（CRISIS §6.2）
  regFakeSettleWeightMult: 2,
  fakeLetterDropRate: 0.5,      // 律师函 50% 概率打假人撤索赔（种子判定，CRISIS §6.2）
  fakeLitigateWinRate: 0.5,     // 打假应诉胜率（种子判定，按 case id 定，与律师函同口径）
  fineRangeReg: {               // 监管类按 sub 分表（CRISIS §13；打假不走罚款，走 fakeClaimRange）
    '市监突击检查': [20000, 100000],
    '消防检查': [5000, 30000],
    '环保油烟': [5000, 30000],
  },
  fakeClaimRange: [10000, 30000], // 职业打假索赔定额 ¥1–3 万/轮（种子定额，CRISIS §13）
  /* 处罚落账公示等级（CREDIT §5.2：严重 180 天 / 一般 90 天；梯度只数条数） */
  creditPublicLevel: {
    '食品安全处罚': '严重', '用工处罚': '一般', '消防/安全处罚': '一般',
    '环保处罚': '一般', '广告处罚': '一般', '经营异常': '一般',
  },
  healthMult: [                 // health 分段倍率（稿 §4.1/§13）：[下限, 倍率]
    [85, 0.2], [65, 1], [50, 3], [0, 6],
  ],
  qaFailMult: 2,                // 近 30 天 QA 巡检不合格再 ×2（数据源未接时不生效，见 SPLICE 遗留）
  expiredBatchMult: 3,          // 有过期批次未处置再 ×3（只读厨房域守卫口，见 crisisKitchenExpired）
  complaintOpenCount: 3,        // 未处理投诉 7 天内 ≥3 起同源 → 投诉发酵打开（此前为 0）
  complaintWindowDays: 7,
  hygieneComplaintCount: 3,     // 单店 7 天「异物/卫生」类投诉 ≥3 → 食安「吃出异物」
  laborIntentLine: 70,          // computeIntent ≥70 视为高意愿（稿 §3.5）
  laborRatioOpen: 0.30,         // 高意愿占比 ≥30% → 劳资打开
  laborRatioSure: 0.50,         // 占比 ≥50% → 当日必亮苗头（种子判定上限）
  laborArrearsMult: 3,          // 有欠薪事实 ×3（信用域未接时读 SIM 欠薪守卫口）
  /* 罚款量级（稿 §13，结案时按危机 id 种子在区间内定额，走 money 总账） */
  fineRange: {
    '食安': [20000, 100000],    // CRISIS_FINE_FOOD ¥2–10 万
    '劳资': [5000, 30000],      // 消防/环保同量级 ¥0.5–3 万借用（劳动监察量级）
    '投诉发酵': [5000, 30000],
  },
  /* 口碑冲击矩阵一期三类行（稿 §7.1；顺序 office/student/family/tourist）。
   * 食安两行与劳资行照稿原值；投诉发酵稿未单列行，按食安发酵行与劳资行
   * 之间量级暂定（标注待统一测试阶段复核），只改本表不动函数。 */
  impulse: {
    '食安': {
      l2: { office: -1, student: -2, family: -4, tourist: -2 },
      l3: { office: -4, student: -5, family: -10, tourist: -7 },
      linked: -2,               // 食安爆发同城他店连带各层 −2（封顶 −3/层）
    },
    '投诉发酵': {
      l2: { office: -1, student: -2, family: -3, tourist: -2 },
      l3: { office: -3, student: -4, family: -6, tourist: -4 },
      linked: 0,
    },
    '劳资': {
      l2: { office: -2, student: -2, family: -2, tourist: -1 },
      l3: { office: -3, student: -4, family: -3, tourist: -1 },
      linked: 0,
    },
    /* 二期 · 抹黑行（稿 §7.1 价格谣言/抹黑未查证前行；L3 同行，同一级别只落一次；
     * 学生层对价格与谣言最敏感） */
    '抹黑': {
      l2: { office: -2, student: -6, family: -3, tourist: -2 },
      l3: { office: -2, student: -6, family: -3, tourist: -2 },
      linked: 0,
    },
    /* v2.5 · 监管行（规格 §1.6 定案值：监管不是吃出问题，不伤家庭层如食安；
     * 市监/打假主要伤信任，取食安发酵行与劳资行之间的量级；连带 0，单店事） */
    '监管': {
      l2: { office: -1, student: -2, family: -3, tourist: -2 },
      l3: { office: -2, student: -3, family: -5, tourist: -3 },
      linked: 0,
    },
  },
  segLag: { office: 2, student: 1, family: 3, tourist: 2 }, // 与 customers 域时滞同值（稿 §7.1）
  capPerStoreSeg: -12,          // 单事件对单店单层总冲击封顶（稿 §10）
  capLinkedPerSeg: -3,          // 同城他店连带封顶/层（稿 §10）
  reopenRow: { office: -1, student: 0, family: 3, tourist: 1 }, // 停业整顿后复业（正面行，与 CUSTOMER §4.4 同值，复业时由宿主调 addImpulse 'reopen'，本模块不重复落）
  /* 处置达标质量线（内部累计，稿 §5.1「质量分累计过线」；组合要求见 crisisComboMet） */
  qualityLine: { 2: 30, 3: 60, 4: 50 },
  compensatePerPerson: 1000,    // 安抚赔偿单价（稿 §6.3 ¥200–2,000/人，取中值；人数按涉事未处理投诉数，1–5 人）
  compensateMaxPeople: 5,
  /* v2.2 追责线（稿 §6.4「结论决定责任认定与后续动作解锁」）：调查 2 天出
   * 结论（稿 §6.4 调查 2–3 天取 2）；结论种子预定，与 testResult 同机制 */
  investigationDays: 2,         // 内部调查立项后出结论的天数
  accountabilityQuality: 25,    // 追究责任的质量分（内部，不进界面）
  accountabilityHeat: -10,      // 追究责任的热度变化（内部，不进界面）
  accountabilityPreventDays: 30, // 追责后该店同类信号权重减半的天数（防复发）
  accountabilityWeightMult: 0.5, // 追责后防复发期的信号权重倍率
  /* 调查结论池（按 kind；种子预定，生成时定性、调查只是揭晓） */
  findings: {
    '食安': ['后厨操作失误', '店长巡检失职', '供应商批次有问题', '流程有漏洞'],
    '投诉发酵': ['客服跟进不到位', '门店服务流程有漏洞'],
    '劳资': ['排班与加班安排不合理', '薪酬发放拖延'],
    '抹黑': ['水军账号集中刷差评', '谣言贴系对手投放', '差评与对手促销时间重合'],
    '抹黑真差评': ['门店服务流程有漏洞', '客服跟进不到位'],
    /* v2.5 · 监管行（规格 §1.3：种子预定，调查 2 天后揭晓，复用 v2.2 追责线机制） */
    '监管': ['证照过期未续', '后厨整改不到位', '消防通道被占用', '油烟净化设备故障', '广告文案用了极限词'],
  },
  /* 二期 · 声明反噬（稿 §6.1：声明与审计调查结论矛盾） */
  backlashHeat: 20,             // 声明与查明事实矛盾：热度 +20（内部，不进界面）
  backlashMult: 2,              // 该事件客层信任冲击加倍（单店单层封顶 −12 不变，§10）
  /* 二期 · 股价冲击（稿 §7.3/§13：已上市时经资本市场事件口一次性；平息不回补） */
  shareShockL3: -0.04,          // 升 3 级 −4%
  shareShockL4: -0.09,          // 升 4 级再追加 −9%
  /* 二期 · 未上市咬合（稿 §7.3）：银行新增借款报价加点（危机进行中，平息即解除） */
  bankCrisisSurchargeBp: 50,    // 重大危机进行中，新增借款报价 +50bp
  /* 二期 · 抹黑反制（稿 §3.4/§8.1/§13） */
  smearCostMin: 20000,          // 对手一轮水军成本下限 ¥2 万
  smearCostMax: 50000,          // 上限 ¥5 万（谣言贴比水军差评高一档）
  smearDailyChance: 0.03,       // 单日单对手抹黑苗头概率（种子判定）
  smearFireChanceMult: 1.5,     // 我方正有其他危机在身，对手趁火打劫权重 ×1.5
  smearRealRate: 0.8,           // 生成时定性：80% 是真水军，20% 是真差评（种子预定，查证只是揭晓）
  smearAggrMin: 60,             // 发起抹黑的对手 aggr 下限
  smearClaimMultMin: 1.5,       // 索赔倍数下限（对手花费 ×1.5）
  smearClaimMultMax: 2.0,       // 上限 ×2
  smearBacklashDays: 14,        // 对手反噬：贴身门店竞争压力减半天数
  smearBacklashMult: 0.5,       // 压力减半倍率（走竞争域压力重算）
  /* v2.28 · 舆情监测：议论档位线（内部计量分档，界面只出档位说法不贴数值） */
  sentimentLines: [25, 45, 65, 85], // <25 平稳 / <45 有人议论 / <65 传得挺开 / <85 闹得很大 / ≥85 全网都在说
  sentimentSpillHeat: 60,       // 议论到这个程度开始波及同城其他店（与食安连带口径呼应）
  sentimentViralHeat: 85,       // 上热搜线（同 heatHotline）：此后每日议论额外升温
  /* v2.28 · 媒体关系 */
  mediaRelationStart: 50,       // 与本地媒体的关系起点（0–100，内部计量，界面只出说法）
  mediaVisitHeat: 65,           // 议论到这个程度（或事态已传开）记者会上门
  mediaVisitChance: 0.55,       // 合条件时单日记者来访概率（种子判定）
  mediaVisitWindowDays: 2,      // 记者等答复的天数，过期报道照发
  mediaVisitCooldownDays: 7,    // 同一案子两次来访最小间隔
  mediaAcceptCost: 5000,        // 接受采访的筹备接待费
  mediaTourCost: 30000,         // 安排记者探店的接待与备餐费
  mediaOutlets: ['本地晚报', '城市生活号', '餐饮观察', '民生频道'],
  /* v2.28 · 对手落井下石（只读对手状态、只经竞争域写口） */
  rivalPileChance: 0.16,        // 单日单对手趁机出手的基础概率（种子判定，按事态放大）
  rivalPileAggrMin: 60,         // 只有进攻性够的对手才会落井下石
  rivalPileCooldownDays: 3,     // 同一案子两次落井下石最小间隔
  rivalPileMaxMoves: 3,         // 同一案子最多被落井下石的次数
  rivalSpreadCostMin: 15000,    // 对手散播一轮的花费下限
  rivalSpreadCostMax: 30000,    // 上限
  /* v2.40 · 品牌营销联动（内部计量，不进界面） */
  mktAmplifyHeat: 2,            // 风波期间推广不停：每日议论额外升温
  mktPausedHeat: -1,            // 暂停推广止损：每日议论额外降温
  mktDampenHeat: { brief: -10, full: -18 }, // 灭火当下议论降温（请媒体说清/开说明会）
  mktDampenDaily: -3,           // 灭火后持续降温（每日）
  mktDampenDays: 3,             // 灭火持续降温天数
  mktDampenRelation: { brief: 2, full: 4 }, // 灭火后媒体关系回暖
  scandalHeat: 60,              // 代言人风波成案时议论起点
};
/* v2.28 · 声明三档（成本/时效/后果照真实公关口径；quality/heat 为内部结算不进界面）。
 * 强硬澄清：律师审稿费，见效快，但自家真有问题时结论一出反噬加倍；
 * 诚恳致歉整改：拿出整改与补偿的真金白银，议论降温最稳，实为抹黑时白认错；
 * 低调冷处理：不花钱、慢慢拖，议论不大时能拖过去，已传开时压不住。 */
var CRISIS_STATEMENT_TIERS = {
  hard:    { label: '强硬澄清', cost: 8000, quality: 30, heat: -10, hint: '请律师审稿后公开澄清，见效快；自家真有问题的话，查清后会被人抓住不放' },
  apology: { label: '诚恳致歉整改', cost: 20000, quality: 35, heat: -12, hint: '公开致歉并拿出整改和补偿，议论降温最稳；若本是对手抹黑，等于白认错' },
  lowkey:  { label: '低调冷处理', cost: 0, quality: 15, heat: 0, hint: '不公开回应，慢慢拖；议论不大能拖过去，已经传开的压不住' },
};
var CRISIS_SEGS = ['office', 'student', 'family', 'tourist'];
var CRISIS_SEG_NAME = { office: '上班族', student: '学生', family: '家庭', tourist: '游客' };
var CRISIS_KINDS_V1 = ['食安', '投诉发酵', '劳资'];
var CRISIS_KINDS_ALL = ['食安', '投诉发酵', '劳资', '抹黑', '监管']; // v2.5 开监管
var CRISIS_LEVEL_LABEL = { 1: '苗头', 2: '正在传开', 3: '已经传开', 4: '主管部门处理中' };
var CRISIS_XRISK_CAT = { '食安': '食品安全', '投诉发酵': '经营', '劳资': '经营', '抹黑': '经营', '监管': '法律' }; // 苗头挂 XRISK 的类别（稿 §2 苗头挂载：食安→食安、劳资→经营、监管→法律）
var CRISIS_DEPT = { '食安': '质量安全中心', '投诉发酵': '客户服务中心', '劳资': '人力资源中心', '抹黑': '客户服务中心', '监管': '法务合规中心' };
/* 抹黑案由的信用落账口径（CREDIT 稿 §5.1 公共记录 kind 表）：食安罚单记食品安全处罚、
 * 劳资记用工处罚，其余行政处罚记经营异常；公示期与梯度后果归信用稿 */
var CRISIS_CREDIT_KIND = { '食安': '食品安全处罚', '劳资': '用工处罚' }; // v2.5：'食安处罚' 改名统一为 CREDIT §5.1 表述
/* v2.5 · 监管四 sub 的信用落账 kind（规格 §1.5 表；梯度只数公示中的条数，不认 kind） */
var CRISIS_CREDIT_KIND_REG = { '市监突击检查': '食品安全处罚', '消防检查': '消防/安全处罚', '环保油烟': '环保处罚', '职业打假': '广告处罚' };
/* 落账 kind 取法：监管类按 sub 查表，其余按 kind 查表，缺省经营异常 */
function crisisCreditKindFor(c) {
  if (!c) return '经营异常';
  if (c.kind === '监管') return CRISIS_CREDIT_KIND_REG[c.sub] || '经营异常';
  return CRISIS_CREDIT_KIND[c.kind] || '经营异常';
}

/* ================= 处置动作表（稿 §6 全量；价目与效果照稿，范围取定值见注） =================
 * cost 为定值（稿给区间者取中值/整值，标注原区间）；quality/heat 为内部结算，
 * 不进界面。note 虽不上屏也只写老板能看懂的话（v2.61 孤儿清理）。center 为挂靠工作台：brand 品牌营销 / legal 法务合规 /
 * service 客户服务 / audit 审计风控 / qa 质量安全 / ops 运营（苗头预防） / hr 人力（苗头预防）。 */
var CRISIS_ACTIONS = {
  /* —— 苗头期预防（稿 §4.2，任一达标即消解苗头） —— */
  qaInspect:      { label: '派巡检并整改', center: 'qa', cost: 3000, quality: 30, heat: -10, note: '苗头刚冒头时派人去店里查一遍、该改的当场改，事情多半就压下去了' },
  diagnosis:      { label: '经营诊断派单', center: 'ops', cost: 2000, quality: 25, heat: -5, note: '请运营的人去店里把毛病找出来，苗头期办妥就不往大里闹' },
  batchDispose:   { label: '处理临期批次', center: 'qa', cost: 5000, quality: 30, heat: -10, note: '把快到期的那批货先处理掉，免得真端上桌惹出事' },
  staffTalk:      { label: '找员工谈话并调薪', center: 'hr', cost: 0, quality: 30, heat: -10, note: '找涉事员工坐下来谈，该调的工资调到位，人心稳了苗头就散' },
  /* —— 品牌营销中心（稿 §6.1） —— */
  statement:      { label: '发布公开声明', center: 'brand', cost: 0, quality: 30, heat: -5, note: '事情闹到第 3 级必须公开表态；强硬澄清、诚恳致歉、低调冷处理三档，价钱和后果各不一样' },
  /* v2.28 · 记者来访三选（只在有记者等答复时出现，见 crisisActAvailable） */
  mediaAccept:    { label: '接受记者采访', center: 'brand', cost: 5000, quality: 15, heat: -5, note: '当面把话说清楚；报道写得好不好，看平时和媒体处得怎么样、处置实不实在' },
  mediaDecline:   { label: '婉拒记者采访', center: 'brand', cost: 0, quality: 0, heat: 10, note: '不见记者，报道照样发，还容易写得难听' },
  mediaTour:      { label: '安排记者探店', center: 'brand', cost: 30000, quality: 20, heat: -10, note: '请记者进店里看；店里真干净是加分，卫生不过关当场翻车' },
  mediaMeeting:   { label: '媒体沟通会', center: 'brand', cost: 50000, quality: 20, heat: -25, note: '把各家媒体请到一块儿说明情况；得先发过公开声明' },
  revisit:        { label: '探店达人复访', center: 'brand', cost: 40000, quality: 10, heat: 0, note: '请探店达人再来吃一回、替我们说句公道话；只在事情平息后能请，闹得正凶时请不动' },
  /* —— 法务合规中心（稿 §6.2） —— */
  lawyerLetter:   { label: '发律师函', center: 'legal', cost: 10000, quality: 15, heat: -20, note: '每封函 ¥1 万；要是冲着真投诉的客人发函，反而会把事情闹大' },
  /* —— 二期 · 抹黑反制链（稿 §8.1）：固定证据 → 律师函 → 平台投诉下架 → 向对手索赔 —— */
  notarize:       { label: '固定证据', center: 'legal', cost: 5000, quality: 15, heat: 0, note: '先把证据公证固定下来，公证费 ¥5,000；得先核查确认是有人雇水军抹黑' },
  takedown:       { label: '投诉平台下架', center: 'legal', cost: 0, quality: 20, heat: -40, note: '拿着律师函去平台投诉，把抹黑的帖子下架，议论一下子就降下来；得先发过律师函' },
  counterClaim:   { label: '向对手索赔', center: 'legal', cost: 0, quality: 20, heat: 0, note: '向抹黑的对手索赔，按他这轮花的钱一倍半到两倍要' },
  regulatorComm:  { label: '监管沟通与整改报备', center: 'legal', cost: 0, quality: 30, heat: -5, note: '事情闹到第 4 级，先跟监管把整改情况报备清楚，才谈得上降档结案' },
  lawsuitSettle:  { label: '应诉或和解', center: 'legal', cost: 30000, quality: 20, heat: -5, note: '和解金按涉案金额算，谈妥了就此了结' },
  fakeSettle:     { label: '打假人私了', center: 'legal', cost: 20000, quality: 15, heat: -10, note: '花 ¥2 万跟打假人私了，事情了结得快；只是这笔「被打假成功」会记在公司头上' },
  fakeLitigate:   { label: '打假人应诉', center: 'legal', cost: 20000, quality: 15, heat: -10, note: '花 ¥2 万应诉，7 天后见分晓；赢了不用赔，输了按索赔额扣款' },
  /* —— 客户服务中心（稿 §6.3） —— */
  compensate:     { label: '涉事顾客安抚赔偿', center: 'service', cost: 0, quality: 30, heat: -10, note: '按涉事顾客人数现算赔多少，人越多花得越多' },
  backlogClear:   { label: '投诉积压清零专项', center: 'service', cost: 5000, quality: 20, heat: -10, note: '加班把积压的投诉一条条回完、处理完，¥5,000 加班费' },
  verify:         { label: '差评核查', center: 'service', cost: 0, quality: 15, heat: 0, note: '派人核查差评是真是假，是客人真不满意还是有人刷的' },
  /* —— 审计风控中心 + 质量安全否决（稿 §6.4） —— */
  investigation:  { label: '内部调查立项', center: 'audit', cost: 20000, quality: 30, heat: -5, note: '事情闹到第 3 级必须查清来龙去脉，调查费 ¥2 万' },
  thirdTest:      { label: '第三方检测', center: 'audit', cost: 35000, quality: 25, heat: -30, note: '请第三方机构检测涉事批次，每批 ¥3.5 万；查出问题还是没问题，报告说了算' },
  holdAccountable: { label: '追究责任', center: 'audit', cost: 0, quality: 25, heat: -10, note: '内部调查出了结论才能追责，按结论定怎么处置；追责之后，这家店同类毛病 30 天内不容易再犯' },
  closureSuggest: { label: '门店停业整顿', center: 'audit', cost: 0, quality: 35, heat: -20, note: '先关门整顿几天（默认 5 天）；关不够 3 天，整顿效果打折' },
  qaVeto:         { label: '质量安全封店整顿', center: 'qa', cost: 0, quality: 40, heat: -25, note: '质量安全这边有权直接封店整顿，马上生效，至少停满 3 天' },
  rectify:        { label: '按整改单逐项整改', center: 'audit', cost: 0, quality: 30, heat: -5, note: '事情闹到第 4 级，整改单上的每一条都得办完，有人盯着进度' },
  /* —— v2.5 · 批次污染处置（质量安全中心；只对 kind='食安'、sub='批次污染' 的案子出现） —— */
  batchSeal:      { label: '封存批次', center: 'qa', cost: 0, quality: 25, heat: -15, note: '把涉事那批货封存起来，用到这批货的菜先停售' },
  batchRecall:    { label: '发起召回', center: 'qa', cost: 0, quality: 30, heat: -10, note: '把涉事那批货召回来报废，损失是这批货的钱再加退回来的运费，当场扣账' },
};
/* 每级最低动作组合（稿 §6.4 达标线）：omen 任一预防动作；其余见 crisisComboMet。 */
var CRISIS_PREVENT_ACTS = ['qaInspect', 'diagnosis', 'batchDispose', 'staffTalk', 'backlogClear'];

/* ================= 小工具（种子随机与宿主同源风格：customers 的 hash/rng） ================= */
function _crisisClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _crisisHash(s) { s = String(s == null ? '' : s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _crisisRng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* 按「日 + 事件 id」定种子取 [0,1)（稿 §3 判定口径） */
function crisisSeedRand(day, eventId) { return _crisisRng(_crisisHash(day + '|' + eventId))(); }
function crisisDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return CRISIS_PARAMS.openDay;
}
function crisisFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + ((Math.floor(day) || 214) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function crisisMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function crisisStoreList() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { return (GAME.state.stores.list) || []; } catch (e) {}
  return [];
}
function crisisStoreById(id) {
  var l = crisisStoreList();
  for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return l[i];
  return null;
}
function crisisBumpEmit(type, payload) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) { var p = payload || {}; p.type = type; GAME.emit('crisis', p); } } catch (e) {}
}
function crisisFeed(text, kind) {
  try { if (typeof feedAdd === 'function') feedAdd('审计风控中心', '风险预警', text, kind || '预警'); } catch (e) {}
}

/* ================= 状态：GAME.state.crisis 懒种子（稿 §2.1） ================= */
function crisisState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.crisis : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    var day = crisisDay();
    st = {
      active: [], omens: [], log: [],
      counters: { total: 0, major: 0, lastMajorDay: -999 },
      seq: 0, _day: day,
      openedDays: [],        // 近 30 天成案日（一般危机频率闸门现算用）
      graceUntil: day + CRISIS_PARAMS.readGraceDays, // 新档/老档首次建域同样给宽限（与信用稿同口径）
      lastTurnDay: -999,     // 转机冷却（二期/三期预留，稿 §8.2）
      media: { relation: CRISIS_PARAMS.mediaRelationStart, visits: 0, lastVisitDay: -999 }, // v2.28 媒体关系（挂已持久化的 crisis 域，旧档补缺省）
      _seedDay: day,
    };
    try { GAME.state.crisis = st; } catch (e) {}
  }
  if (!Array.isArray(st.active)) st.active = [];
  if (!Array.isArray(st.omens)) st.omens = [];
  if (!Array.isArray(st.log)) st.log = [];
  if (!st.counters) st.counters = { total: 0, major: 0, lastMajorDay: -999 };
  if (!Array.isArray(st.counters.fakeSettleDays)) st.counters.fakeSettleDays = []; // v2.5：每次 fakeSettle 成功记当日 day（一年内私了 ≥3 次，打假人权重 ×2）
  if (typeof st.counters.total !== 'number') st.counters.total = 0;
  if (typeof st.counters.major !== 'number') st.counters.major = 0;
  if (typeof st.counters.lastMajorDay !== 'number') st.counters.lastMajorDay = -999;
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._day !== 'number') st._day = crisisDay();
  if (!Array.isArray(st.openedDays)) st.openedDays = [];
  if (typeof st.graceUntil !== 'number') st.graceUntil = 0;
  if (typeof st.lastTurnDay !== 'number') st.lastTurnDay = -999;
  /* v2.28 媒体关系补齐（旧档无此字段时按起点补，不凭空造来访历史） */
  if (!st.media || typeof st.media !== 'object') st.media = { relation: CRISIS_PARAMS.mediaRelationStart, visits: 0, lastVisitDay: -999 };
  if (typeof st.media.relation !== 'number') st.media.relation = CRISIS_PARAMS.mediaRelationStart;
  if (typeof st.media.visits !== 'number') st.media.visits = 0;
  if (typeof st.media.lastVisitDay !== 'number') st.media.lastVisitDay = -999;
  /* v2.2 追责线字段补齐（v2.1 老档的 case 没有这些字段，读入时按缺省补，
   * 结论按 id 种子现算、与新档同值，不凭空造历史）： */
  st.active.forEach(function (c) {
    if (!c || typeof c !== 'object') return;
    /* 二期 · 抹黑种子字段先补（生成时已定性，结论池按定性选，顺序不能反） */
    if (c.kind === '抹黑') {
      if (typeof c.smearReal !== 'boolean') c.smearReal = crisisSeedRand(0, 'smear|' + c.id) < CRISIS_PARAMS.smearRealRate;
      if (typeof c.rivalSpend !== 'number') c.rivalSpend = crisisSmearSpendFor(c.id, '水军假差评');
      if (typeof c.smearClues !== 'string') c.smearClues = crisisSmearClues(c.smearReal);
    }
    if (typeof c.finding !== 'string') c.finding = crisisFindingFor(c.kind, c.id, c.smearReal);
    if (typeof c.findingReady !== 'boolean') c.findingReady = false;
    if (typeof c.investigationDay !== 'number') c.investigationDay = -1;
    if (c.actions && c.actions.some(function (x) { return x && x.actId === 'investigation'; }) && c.investigationDay < 0) c.investigationDay = (typeof c.levelDay === 'number' ? c.levelDay : crisisDay()); // v2.1 老档：调查已立项但无立项日，按进入当级那天补，结论 2 天后出
    if (typeof c.accountabilityDone !== 'boolean') c.accountabilityDone = false;
    if (typeof c.maxLevel !== 'number') c.maxLevel = c.level || 2;
    /* 二期字段补齐（老档无这些字段时按缺省补，不凭空造历史） */
    if (typeof c.backlash !== 'boolean') c.backlash = false;
    if (typeof c.creditFiled !== 'boolean') c.creditFiled = false;
    if (!c.shareShock || typeof c.shareShock !== 'object') c.shareShock = {};
    if (!c.outcome && c.state !== '进行中') c.outcome = crisisOutcome(c);
    /* v2.5 标记位补齐（老档缺字段补缺省） */
    if (typeof c.batchSealed !== 'boolean') c.batchSealed = false;   // 批次污染案：涉事批次已封存
    if (typeof c.recallDone !== 'boolean') c.recallDone = false;     // 批次污染案：召回已完成
    if (typeof c.litigateUntil !== 'number') c.litigateUntil = 0;     // 打假应诉等待期满日（0 = 未应诉）
    if (typeof c.fakeSettled !== 'boolean') c.fakeSettled = false;    // 打假人私了成功
    if (typeof c.litigateWon !== 'boolean') c.litigateWon = false;    // 打假应诉胜诉
    if (typeof c.litigateLost !== 'boolean') c.litigateLost = false;  // 打假应诉败诉
    if (typeof c.fakeDropped !== 'boolean') c.fakeDropped = false;   // 律师函吓退打假人（撤索赔）
    if (typeof c.litigateResolved !== 'boolean') c.litigateResolved = false; // 应诉期满已结算胜负
    if (typeof c.concealEscalated !== 'boolean') c.concealEscalated = false; // 检出隐瞒已升 4 级（只触发一次）
    if (typeof c.testDay !== 'number') c.testDay = -1;                // 第三方检测当日（批次检出隐瞒规则用）
    /* v2.28 深水区字段补齐（旧档按缺省补：走势只记当前一笔，不凭空造历史曲线） */
    if (!Array.isArray(c.heatCurve)) c.heatCurve = [{ day: (typeof c.startDay === 'number' ? c.startDay : crisisDay()), heat: (typeof c.heat === 'number' ? c.heat : 45) }];
    if (typeof c.statementTier !== 'string') c.statementTier = '';
    if (typeof c.statementDay !== 'number') c.statementDay = -1;
    if (typeof c.statementUntil !== 'number') c.statementUntil = -1;
    if (!c.mediaVisit || typeof c.mediaVisit !== 'object') c.mediaVisit = null;
    if (typeof c.lastMediaDay !== 'number') c.lastMediaDay = -999;
    if (!Array.isArray(c.rivalMoves)) c.rivalMoves = [];
    if (typeof c.lastRivalMoveDay !== 'number') c.lastRivalMoveDay = -999;
    /* v2.40 品牌联动字段补齐（旧档按缺省补，不凭空造灭火历史） */
    if (typeof c.mktDampenUntil !== 'number') c.mktDampenUntil = -1;
    if (typeof c.mktDampenCount !== 'number') c.mktDampenCount = 0;
    if (typeof c.brandRef !== 'string') c.brandRef = '';
  });
  return st;
}
/* 调查结论种子预定（v2.2 追责线）：生成时按危机 id 定性，调查只是揭晓，
 * 存档读回结论一致（与 testResult 同机制，稿 §8.1 定性方式）。
 * 抹黑案多一个定性维度：smearReal 为真走水军池、为假走真差评池（结论不能
 * 与核查结论打架），smearReal 未给时按水军池。 */
function crisisFindingFor(kind, caseId, smearReal) {
  var poolKey = kind;
  if (kind === '抹黑' && smearReal === false) poolKey = '抹黑真差评';
  var pool = (CRISIS_PARAMS.findings && CRISIS_PARAMS.findings[poolKey]) || CRISIS_PARAMS.findings['投诉发酵'];
  return pool[Math.floor(crisisSeedRand(0, 'finding|' + caseId) * pool.length) % pool.length];
}
/* 二期 · 抹黑种子工具：对手一轮花费（水军 ¥2–4 万、谣言贴 ¥3–5 万，稿 §13
 * ¥2–5 万量级内分档）与客服能看到的差评特征（生成时已定性，查证只是揭晓）。 */
function crisisSmearSpendFor(caseId, sub) {
  var lo = CRISIS_PARAMS.smearCostMin, hi = CRISIS_PARAMS.smearCostMax;
  if (sub === '谣言贴') lo = 30000; else hi = 40000;
  return Math.round(lo + crisisSeedRand(0, 'smearSpend|' + caseId) * (hi - lo));
}
function crisisSmearClues(smearReal) {
  return smearReal
    ? '这批差评的账号大多是新号，文案高度雷同，还集中在半夜出现。'
    : '差评账号比较分散，文案各不相同，看着像真顾客的抱怨。';
}
/* 追责动作的具体做法文案（按结论定，游戏世界语言）： */
function crisisAccountabilityLabel(c) {
  var f = (c && c.finding) || '';
  if (f.indexOf('店长') >= 0) return '撤换涉事店长';
  if (f.indexOf('供应商') >= 0) return '追责供应商并索赔';
  if (f.indexOf('客服') >= 0) return '追究客服跟进责任';
  if (f.indexOf('薪酬') >= 0) return '补发并追究拖延责任';
  if (f.indexOf('排班') >= 0) return '调整排班并追究安排责任';
  return '追究责任并整改流程';
}
function crisisLog(st, day, text, ref) {
  st.log.unshift({ day: day, text: text, ref: ref || '' });
  if (st.log.length > CRISIS_PARAMS.logCap) st.log.length = CRISIS_PARAMS.logCap;
}
/* 存档恢复（save.js 恢复行调用，规格见 CRISIS-SPLICE.md）：
 * 进行中危机按剩余天数恢复——deadlineDay 为绝对日不重置；若读档时已过
 * 截止日，只顺延到次日，绝不在恢复当天判到期；另给 7 天宽限（只出苗头）。 */
function crisisRestore() {
  var st = crisisState();
  var day = crisisDay();
  st.graceUntil = Math.max(st.graceUntil || 0, day + CRISIS_PARAMS.readGraceDays);
  st._day = day;
  st.active.forEach(function (c) {
    if (c && c.state === '进行中' && typeof c.deadlineDay === 'number' && c.deadlineDay <= day) c.deadlineDay = day + 1;
  });
  st.omens.forEach(function (o) {
    if (o && !o.resolved && typeof o.deadlineDay === 'number' && o.deadlineDay <= day) o.deadlineDay = day + 1;
  });
  return st;
}

/* ================= 信号源现算（稿 §4.1，只读现有域，全部守卫） ================= */
function crisisHealthMult(health) {
  var rows = CRISIS_PARAMS.healthMult;
  for (var i = 0; i < rows.length; i++) if (health >= rows[i][0]) return rows[i][1];
  return 6;
}
/* 厨房域过期批次守卫口：厨房模块未加载/无此读口时恒 0（批次口径归 KITCHEN 稿，本模块不自造） */
function crisisKitchenExpired(storeId) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenExpiredCount === 'function') return GAME.sel.kitchenExpiredCount(storeId) || 0;
  } catch (e) {}
  return 0;
}
/* QA 近 30 天不合格守卫口：现行 QA 无可读数据源时恒 false（遗留见 SPLICE） */
function crisisQaFailed(storeId) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.qaRecentFail === 'function') return !!GAME.sel.qaRecentFail(storeId);
  } catch (e) {}
  return false;
}
/* 未处理投诉（customers 域）：近 N 天、指定门店，可按关键词过滤 */
function crisisUnhandledComplaints(storeId, days, day, keyHit) {
  var out = [];
  try {
    var cs = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.customers : null;
    if (!cs || !Array.isArray(cs.complaints)) return out;
    for (var i = 0; i < cs.complaints.length; i++) {
      var c = cs.complaints[i];
      if (!c || c.handled || c.storeId !== storeId) continue;
      if ((day - c.day) >= days || c.day > day) continue;
      if (keyHit && !keyHit(c.kind || '')) continue;
      out.push(c);
    }
  } catch (e) {}
  return out;
}
/* 员工高意愿占比（全员现算；门店员工未建个体档案，一期以全员为口径——
 * 稿 §3.5 的「单店/部门」在现行花名册上只有部门维度，见 SPLICE 遗留） */
function crisisLaborRatio() {
  var list = [];
  try { list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.employees && GAME.state.employees.list) || []; } catch (e) { list = []; }
  if (!list.length) return { ratio: 0, total: 0, high: 0, arrears: false };
  var high = 0;
  for (var i = 0; i < list.length; i++) {
    var e = list[i]; if (!e) continue;
    var intent = null;
    try { if (typeof computeIntent === 'function') intent = computeIntent(e); } catch (err) { intent = null; }
    if (typeof intent !== 'number' || isNaN(intent)) intent = Math.max(0, Math.min(100, Math.round((100 - (typeof e.satisfaction === 'number' ? e.satisfaction : 70)) * 0.9 + (typeof e.stress === 'number' ? e.stress : 0) * 0.5))); // 花名册原始档案无满意度/压力字段时 computeIntent 出 NaN，按同公式兜底
    if (intent >= CRISIS_PARAMS.laborIntentLine) high++;
  }
  var arrears = false;
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.payroll && Array.isArray(SIM.payroll.arrears) && SIM.payroll.arrears.length) arrears = true;
  } catch (e) {}
  return { ratio: high / list.length, total: list.length, high: high, arrears: arrears };
}
/* v2.5 · 监管信号读口（只读现有域，全部守卫）
 * 消防「验收临近」读口（总协调员定案：退化方案可接受，先核对现有验收字段）：
 *   ① proj.js 项目任务：任务名含「验收」（开业筹备与验收 / 验收交付 / 食安许可验收等），
 *      用任务 end 日（绝对游戏日），未完成（pr < 100）且 7 天内到期；
 *   ② expand.js 扩张计划：末站「开业准备与验收」，验收日 = createdDay + 累计 effDays
 *      （各站 effDays 之和，无单独验收日字段，故按累计工期推算），计划进行中且 7 天内；
 *   ③ kitchen.js 在建厨房：buildEndDay（投产即验收完成）7 天内。
 *   三处皆无可读验收日时退化为纯基线 + 食安 3 级后联动，不另造项目状态。 */
function crisisCreditPublicKinds() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.creditPublicActive === 'function') {
      var list = GAME.sel.creditPublicActive() || [];
      return list.map(function (p) { return p && p.kind; }).filter(Boolean);
    }
  } catch (e) {}
  return [];
}
function crisisTaxGradeNow() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.creditTaxGrade === 'function') return GAME.sel.creditTaxGrade();
  } catch (e) {}
  return null;
}
/* 任一食安类危机升到 3 级后 30 天内（CRISIS §3.3 市监/消防联动检查） */
function crisisFoodL3Recent(day) {
  var st = crisisState();
  for (var i = 0; i < st.active.length; i++) {
    var c = st.active[i];
    if (!c || c.kind !== '食安' || (c.maxLevel || c.level || 0) < 3) continue;
    var refDay = (c.state !== '进行中' && typeof c.closedDay === 'number') ? c.closedDay
      : (typeof c.l3Day === 'number' ? c.l3Day : (typeof c.levelDay === 'number' ? c.levelDay : c.startDay));
    if (typeof refDay === 'number' && (day - refDay) <= 30 && (day - refDay) >= 0) return true;
  }
  return false;
}
function crisisFireAcceptanceNear(day) {
  var horizon = 7;
  try {
    var plist = null;
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.projects && Array.isArray(GAME.state.projects.list)) plist = GAME.state.projects.list;
    else if (typeof XPROJ2 !== 'undefined' && Array.isArray(XPROJ2)) plist = XPROJ2;
    if (plist) {
      for (var i = 0; i < plist.length; i++) {
        var p = plist[i];
        if (!p || p.status === '已验收' || p.status === '已结项' || !Array.isArray(p.tasks)) continue;
        for (var j = 0; j < p.tasks.length; j++) {
          var t = p.tasks[j];
          if (!t || typeof t.name !== 'string' || t.name.indexOf('验收') < 0) continue;
          if ((t.pr || 0) >= 100) continue;
          if (typeof t.end === 'number' && t.end >= day && (t.end - day) <= horizon) return true;
        }
      }
    }
  } catch (e) {}
  try {
    var plans = null;
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.plans) plans = GAME.state.plans;
    else if (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) plans = PLANS;
    if (Array.isArray(plans)) {
      for (var k = 0; k < plans.length; k++) {
        var pl = plans[k];
        if (!pl || pl.status !== 'active' || !Array.isArray(pl.stages)) continue;
        var acc = pl.createdDay || 0;
        for (var m = 0; m < pl.stages.length; m++) {
          var s = pl.stages[m];
          acc += (s && typeof s.effDays === 'number') ? s.effDays : 0;
          if (s && typeof s.name === 'string' && s.name.indexOf('验收') >= 0 && s.status !== 'done' && acc >= day && (acc - day) <= horizon) return true;
        }
      }
    }
  } catch (e) {}
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.kitchen && Array.isArray(GAME.state.kitchen.kitchens)) {
      var ks = GAME.state.kitchen.kitchens;
      for (var n = 0; n < ks.length; n++) {
        var kk = ks[n];
        if (kk && kk.state === '建设中' && typeof kk.buildEndDay === 'number' && kk.buildEndDay >= day && (kk.buildEndDay - day) <= horizon) return true;
      }
    }
  } catch (e) {}
  return false;
}
/* 监管四 sub 中权重最高者为本次苗头的 sub（并列时按 市监 > 消防 > 环保 > 打假 的固定顺序取首个） */
function crisisPickRegSub(reg) {
  if (!reg) return null;
  var order = [['市监突击检查', reg.market], ['消防检查', reg.fire], ['环保油烟', reg.env], ['职业打假', reg.fake]];
  var best = null, bestW = 0;
  for (var i = 0; i < order.length; i++) if (order[i][1] > bestW) { bestW = order[i][1]; best = order[i][0]; }
  return best;
}
/* 单店三类信号现算（权重只决定苗头亮不亮，稿 §4.1） */
function crisisPreventActive(store, kind, day) {
  /* v2.2 追责防复发：该店被追过责且在 30 天内，同类信号权重减半。
   * 只压概率权重，不掩盖红线事实（health<50 必亮、投诉攒够必亮仍在下文生效）。 */
  return !!(store && store.crisisPreventKind === kind && typeof store.crisisPreventUntil === 'number' && day < store.crisisPreventUntil);
}
function crisisSignalWeights(store, day) {
  var P = CRISIS_PARAMS;
  var health = (store && typeof store.health === 'number') ? store.health : 80;
  var food = P.baseWeight['食安'] * crisisHealthMult(health);
  if (crisisPreventActive(store, '食安', day)) food *= P.accountabilityWeightMult;
  if (health < 50) food = 1; // 卫生已到红线：苗头必亮（稿 §3.1「health <65 持续」的最重一档，玩家先看到才谈处置）
  if (crisisQaFailed(store.id)) food *= P.qaFailMult;
  if (crisisKitchenExpired(store.id) > 0) food *= P.expiredBatchMult;
  var hygieneN = crisisUnhandledComplaints(store.id, P.complaintWindowDays, day, function (k) { return k.indexOf('卫生') >= 0 || k.indexOf('异物') >= 0 || k.indexOf('食安') >= 0; }).length;
  if (hygieneN >= P.hygieneComplaintCount) food = Math.max(food, 1); // 打开即必亮（攒够阈值是事实不是概率）
  var complaintN = crisisUnhandledComplaints(store.id, P.complaintWindowDays, day, null).length;
  var complaint = complaintN >= P.complaintOpenCount ? 1 : 0;         // 未攒够此前为 0（稿 §4.1）
  var lab = crisisLaborRatio();
  var labor = 0;
  if (lab.ratio >= P.laborRatioOpen) {
    labor = lab.ratio >= P.laborRatioSure ? 1 : P.baseWeight['劳资'] * (lab.arrears ? P.laborArrearsMult : 1) * 2;
    if (labor < 1 && crisisPreventActive(store, '劳资', day)) labor *= P.accountabilityWeightMult;
  }
  /* v2.5 · 监管一路（规格 §1.2）：四 sub 各算各的权重，kind 权重取最大者；
   * 苗头 sub 由 crisisPickRegSub 按最高权重定。 */
  var pubKinds = crisisCreditPublicKinds();
  var hasFoodPub = pubKinds.indexOf('食品安全处罚') >= 0 || pubKinds.indexOf('食安处罚') >= 0; // 后者为老档既有 kind 名
  var foodL3 = crisisFoodL3Recent(day);
  var taxD = crisisTaxGradeNow() === 'D';
  var market = P.baseWeight['监管'];
  if (hasFoodPub) market *= P.regPublicMult;
  if (foodL3) market *= P.regFoodL3Mult;
  if (taxD) market *= P.regTaxDMult;
  if (health < 65) market *= 2;
  var fire = P.baseWeight['监管'];
  var fireNear = crisisFireAcceptanceNear(day);
  if (fireNear) fire *= 3;
  if (foodL3) fire *= 2;
  var envN = crisisUnhandledComplaints(store.id, P.regComplaintWindowDays, day, function (k) { return k.indexOf('油烟') >= 0 || k.indexOf('噪音') >= 0; }).length;
  var env = envN >= P.regComplaintThreshold ? 1 : 0; // 未攒够为 0；攒够权重打开为 1（必亮）
  var fakeN = crisisUnhandledComplaints(store.id, P.regComplaintWindowDays, day, function (k) { return k.indexOf('宣传') >= 0 || k.indexOf('广告') >= 0 || k.indexOf('不符') >= 0; }).length;
  var fake = fakeN >= P.regComplaintThreshold ? 1 : 0;
  var fakeSettleCount = 0;
  try {
    var _cs = crisisState();
    var _fd = (_cs.counters && _cs.counters.fakeSettleDays) || [];
    for (var _fi = 0; _fi < _fd.length; _fi++) if (typeof _fd[_fi] === 'number' && (day - _fd[_fi]) < 365 && (day - _fd[_fi]) >= 0) fakeSettleCount++;
  } catch (e) {}
  if (fake > 0 && fakeSettleCount >= P.regFakeSettleYearLimit) fake = Math.min(1, fake * P.regFakeSettleWeightMult); // 一年内私了 ≥3 次 ×2（阈值权重已为 1，钳制后仍必亮，见实现笔记）
  var regDetail = { market: _crisisClamp(market, 0, 1), fire: _crisisClamp(fire, 0, 1), env: env, fake: fake, envN: envN, fakeN: fakeN, hasFoodPub: hasFoodPub, foodL3: foodL3, taxD: taxD, fireNear: fireNear, fakeSettleCount: fakeSettleCount };
  var reg = Math.max(regDetail.market, regDetail.fire, regDetail.env, regDetail.fake);
  return {
    '食安': _crisisClamp(food, 0, 1), '投诉发酵': complaint, '劳资': _crisisClamp(labor, 0, 1),
    '监管': _crisisClamp(reg, 0, 1),
    _detail: { health: health, hygieneN: hygieneN, complaintN: complaintN, laborRatio: lab.ratio, laborArrears: lab.arrears, reg: regDetail },
  };
}
/* 单店危机风险评级（稿 §2.2 sel，供门店详情与 QA 巡检排序读）：只给档位与事实，不给数值条 */
function crisisStoreRisk(storeId) {
  var store = crisisStoreById(storeId);
  if (!store) return { level: '低', facts: [] };
  var day = crisisDay();
  var w = crisisSignalWeights(store, day);
  var facts = [];
  if (w._detail.health < 65) facts.push('卫生状况不太好');
  if (w._detail.complaintN > 0) facts.push('有 ' + w._detail.complaintN + ' 条投诉还没跟进');
  if (w._detail.laborRatio >= CRISIS_PARAMS.laborRatioOpen) facts.push('不少员工去意已决');
  if (w._detail.reg && (w._detail.reg.hasFoodPub || w._detail.reg.taxD)) facts.push('信用记录里还有公示中的处罚');
  var worst = Math.max(w['食安'], w['投诉发酵'], w['劳资'], w['监管'] || 0);
  var st = crisisState();
  var inCase = st.active.some(function (c) { return c.storeId === storeId && c.state === '进行中'; });
  var level = inCase ? '高' : worst >= 0.6 ? '高' : worst >= 0.25 ? '中' : '低';
  return { level: level, facts: facts, inCase: inCase };
}

/* ================= 苗头（稿 §4.2）：登记 / 消解 / XRISK 挂载 ================= */
function crisisFindOmen(id) {
  var st = crisisState();
  for (var i = 0; i < st.omens.length; i++) if (st.omens[i].id === id) return st.omens[i];
  return null;
}
function crisisFindCase(id) {
  var st = crisisState();
  for (var i = 0; i < st.active.length; i++) if (st.active[i].id === id) return st.active[i];
  return null;
}
/* XRISK 条目形状（稿 §12）：与 cross.js 的 XWARN 条目同形
 * { name, cat, lv, dept, when } + 危机直达字段 crisisOmenId/crisisCaseId/storeId。 */
function crisisWarnEntry(omenOrCase, isCase) {
  var s = crisisStoreById(omenOrCase.storeId);
  var sname = s ? s.name : '门店';
  return {
    name: sname + '：' + (omenOrCase.sub || omenOrCase.kind) + (isCase ? '（' + (CRISIS_LEVEL_LABEL[omenOrCase.level] || '') + '）' : ' 有苗头'),
    cat: CRISIS_XRISK_CAT[omenOrCase.kind] || '经营',
    lv: isCase ? Math.min(4, omenOrCase.level + 1) : 2,
    dept: CRISIS_DEPT[omenOrCase.kind] || '审计风控中心',
    when: '今日',
    crisisOmenId: isCase ? '' : omenOrCase.id,
    crisisCaseId: isCase ? omenOrCase.id : '',
    storeId: omenOrCase.storeId,
  };
}
function crisisPushWarn(entry) {
  try { if (typeof seedCross === 'function') seedCross(); } catch (e) {}
  try {
    if (typeof XWARN !== 'undefined' && Array.isArray(XWARN)) {
      for (var i = 0; i < XWARN.length; i++) if (XWARN[i] && (XWARN[i].crisisOmenId === entry.crisisOmenId && entry.crisisOmenId || XWARN[i].crisisCaseId === entry.crisisCaseId && entry.crisisCaseId)) return XWARN[i];
      XWARN.push(entry);
      return entry;
    }
  } catch (e) {}
  return entry;
}
/* mut.crisis.raiseOmen：苗头登记（日推进与各信号源调用；也可由宿主动作直调）。
 * 同店同类未消解苗头不重复登记。返回 omen 或 null。
 * v2.6 · 批次污染苗头按批次去重（CRISIS §3.1 同一 LOT 只成案一次；KITCHEN §7.2
 * 批次有独立台账与封存/召回处置）：同 sourceRef 只亮一条，但不被同店通用食安
 * 苗头挡住——通用食安苗头按（kind, storeId）去重时跳过批次苗头，两条并行亮起；
 * 进行中案的拦截也只看同 sourceRef（反向同理：批次案在办不挡通用食安苗头）。
 * 5 天苗头窗口与 L3 止升口径不动。 */
function crisisRaiseOmen(kind, opts) {
  opts = opts || {};
  if (CRISIS_KINDS_ALL.indexOf(kind) < 0 && !opts.force) return null; // 二期开抹黑；其他 kind 仍须 force 由拼接方放行
  var st = crisisState();
  var day = crisisDay();
  var storeId = (opts.storeId != null) ? opts.storeId : null;
  var isBatch = (kind === '食安' && opts.sub === '批次污染');
  for (var i = 0; i < st.omens.length; i++) {
    var o = st.omens[i];
    if (o.resolved) continue;
    if (isBatch) {
      if (opts.sourceRef) { if (o.sourceRef === opts.sourceRef) return o; }
      else if (o.kind === kind && o.sub === opts.sub && o.storeId === storeId) return o;
    } else if (o.kind === kind && o.storeId === storeId) {
      if (o.kind === '食安' && o.sub === '批次污染' && o.sourceRef) continue; // 批次苗头不挡通用食安苗头
      return o;
    }
  }
  /* 已有同店同类进行中危机时不再叠苗头（批次污染除外：只看同 sourceRef 的案子，
   * 通用食安案在办不影响涉事批次亮苗头；同一 LOT 的进行中案仍挡；
   * v2.6 反向同理：批次案在办不挡通用食安苗头，两轨双向并行） */
  for (var j = 0; j < st.active.length; j++) {
    var c = st.active[j];
    if (c.state !== '进行中' || c.storeId !== storeId) continue;
    if (isBatch) { if (opts.sourceRef ? (c.sourceRef === opts.sourceRef) : (c.kind === kind)) return null; }
    else if (c.kind === kind) {
      if (c.sub === '批次污染' && c.sourceRef) continue; // v2.6：批次案不挡通用食安苗头
      return null;
    }
  }
  st.seq++;
  var omen = {
    id: 'OM' + st.seq, kind: kind, sub: opts.sub || kind, storeId: storeId,
    day: day, deadlineDay: day + CRISIS_PARAMS.omenWindowDays,
    sourceRef: opts.sourceRef || '', resolved: false, warnRef: '',
  };
  /* 二期 · 抹黑苗头生成时即定性（稿 §16-5）：对手品牌、本轮花费、真伪与
   * 差评特征字段一次定死，查证只是揭晓，存档读回结论一致。 */
  if (kind === '抹黑') {
    omen.rivalBrandId = opts.rivalBrandId || null;
    omen.rivalSpend = (typeof opts.rivalSpend === 'number') ? opts.rivalSpend : crisisSmearSpendFor(omen.id, omen.sub);
    omen.smearReal = crisisSeedRand(0, 'smear|' + omen.id) < CRISIS_PARAMS.smearRealRate;
    omen.smearClues = crisisSmearClues(omen.smearReal);
    omen.sourceRef = omen.rivalBrandId || omen.sourceRef;
  }
  var entry = crisisWarnEntry(omen, false);
  omen.warnRef = entry.name;
  crisisPushWarn(entry);
  st.omens.push(omen);
  crisisLog(st, day, '苗头：' + entry.name, omen.id);
  crisisFeed(entry.name + '，请在 ' + CRISIS_PARAMS.omenWindowDays + ' 天内处理。', '预警');
  crisisBumpEmit('omen', { id: omen.id, kind: kind, storeId: storeId });
  // v1.6 沉浸感 #6：苗头出现时危机总监当面递急报（只入队，不改危机逻辑）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immCrisisAlert === 'function') immCrisisAlert(omen.id); } catch (e) {}
  return omen;
}
function crisisResolveOmen(omen, day, how) {
  omen.resolved = true;
  omen.resolvedDay = day;
  omen.resolvedHow = how || '预防处置';
  var st = crisisState();
  crisisLog(st, day, '苗头消解：' + (omen.sub || omen.kind) + '（' + omen.resolvedHow + '）', omen.id);
  try {
    if (typeof XWARN !== 'undefined' && Array.isArray(XWARN)) {
      for (var i = 0; i < XWARN.length; i++) if (XWARN[i] && XWARN[i].crisisOmenId === omen.id) XWARN[i].resolved = true;
    }
  } catch (e) {}
  crisisBumpEmit('omenResolved', { id: omen.id });
}

/* ================= 成案 / 升级 / 冲击 / 罚款（稿 §5、§7） ================= */
function crisisProtectionCap(day) {
  /* 返回当日允许的最高级别：保护期/宽限内 1，244–250 为 2，251 起 4 */
  var st = crisisState();
  if (day <= CRISIS_PARAMS.protectOmenOnlyUntil) return 1;
  if (day <= (st.graceUntil || 0)) return 1;
  if (day <= CRISIS_PARAMS.protectLevel2Until) return 2;
  return 4;
}
function crisisOfficialDays(caseId) {
  var span = CRISIS_PARAMS.officialMaxDays - CRISIS_PARAMS.officialMinDays + 1;
  return CRISIS_PARAMS.officialMinDays + Math.floor(crisisSeedRand(0, 'official|' + caseId) * span);
}
function crisisWindowFor(level, caseId, day) {
  if (level === 2) return day + CRISIS_PARAMS.windowL2;
  if (level === 3) return day + CRISIS_PARAMS.windowL3;
  if (level === 4) return day + crisisOfficialDays(caseId);
  return day + CRISIS_PARAMS.observeDays;
}
/* 冲击落账（稿 §7.1）：只走 customers.addImpulse；同案同店同层累计钳制。
 * mult：二期声明反噬时该事件冲击加倍（backlash 时为 2，封顶钳制不变）；
 * 未给时按 c.backlash 自动取（反噬成立后才落账的行直接按加倍计）。 */
function crisisApplyImpulse(c, rowKey, mult) {
  var P = CRISIS_PARAMS;
  var table = P.impulse[c.kind];
  if (!table) return;
  var row = table[rowKey];
  if (!row || c.storeId == null) return;
  if (typeof mult !== 'number') mult = c.backlash ? P.backlashMult : 1;
  if (!c.impulseBy) c.impulseBy = {};
  function push(storeId, seg, delta, cap) {
    if (!delta) return;
    var key = storeId + '|' + seg;
    var already = c.impulseBy[key] || 0;
    var total = Math.max(cap, already + delta);
    var eff = total - already;
    if (!eff) return;
    c.impulseBy[key] = total;
    /* v2.2：记一笔宽容垫后的实际落账值（customers 域在 addImpulse 内按该层
     * 会员占比打折，结案小结按实际值展示，与 pending 逐条对得上；customers
     * 未加载时无此字段，小结回退读 impulseBy 矩阵原值）。 */
    var pendBefore = -1;
    try { pendBefore = ((GAME.state.customers && GAME.state.customers.pending) || []).length; } catch (e) {}
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers && typeof GAME.mut.customers.addImpulse === 'function') {
        GAME.mut.customers.addImpulse(storeId, seg, eff, P.segLag[seg], 'crisis');
      }
    } catch (e) {}
    if (pendBefore >= 0) {
      try {
        var _pend = (GAME.state.customers && GAME.state.customers.pending) || [];
        var got = 0;
        for (var i = pendBefore; i < _pend.length; i++) { if (_pend[i] && _pend[i].storeId === storeId && _pend[i].seg === seg) got += _pend[i].delta; }
        if (got) { if (!c.impulseActualBy) c.impulseActualBy = {}; c.impulseActualBy[key] = Math.round(((c.impulseActualBy[key] || 0) + got) * 100) / 100; }
      } catch (e) {}
    }
  }
  for (var i = 0; i < CRISIS_SEGS.length; i++) push(c.storeId, CRISIS_SEGS[i], row[CRISIS_SEGS[i]] * mult, P.capPerStoreSeg);
  /* 同城连带（食安爆发）：同城其他详细店各层连带，单独钳制 −3/层 */
  if (table.linked) {
    var me = crisisStoreById(c.storeId);
    if (me && me.city) {
      var list = crisisStoreList();
      for (var j = 0; j < list.length; j++) {
        var s = list[j];
        if (!s || s.id === c.storeId || s.city !== me.city) continue;
        for (var k = 0; k < CRISIS_SEGS.length; k++) push(s.id, CRISIS_SEGS[k], table.linked * mult, P.capLinkedPerSeg);
      }
    }
  }
  c['impulse' + rowKey.toUpperCase()] = true;
}
/* 罚款定额（稿 §13 区间内按危机 id 种子定，结案时走 money） */
function crisisFineAmount(c) {
  if (c.kind === '监管') {
    if (c.sub === '职业打假') { // 打假不走罚款，走索赔定额 ¥1–3 万/轮（种子定额）
      var fr = CRISIS_PARAMS.fakeClaimRange;
      return Math.round(fr[0] + crisisSeedRand(0, 'fine|' + c.id) * (fr[1] - fr[0]));
    }
    var range = (CRISIS_PARAMS.fineRangeReg && CRISIS_PARAMS.fineRangeReg[c.sub]) || [5000, 30000];
    return Math.round(range[0] + crisisSeedRand(0, 'fine|' + c.id) * (range[1] - range[0]));
  }
  var range0 = CRISIS_PARAMS.fineRange[c.kind] || [5000, 30000];
  return Math.round(range0[0] + crisisSeedRand(0, 'fine|' + c.id) * (range0[1] - range0[0]));
}
/* mut.crisis.openCase：苗头发酵成案（进 2 级）。闸门不过返回 null，苗头保留。 */
function crisisOpenCase(omenId) {
  var st = crisisState();
  var omen = crisisFindOmen(omenId);
  if (!omen || omen.resolved) return null;
  var day = crisisDay();
  if (crisisProtectionCap(day) < 2) return null;                       // 保护期/宽限：只出苗头
  if (st.active.filter(function (x) { return x.state === '进行中'; }).length >= CRISIS_PARAMS.maxActive) return null; // 并发封顶
  var recent = st.openedDays.filter(function (d) { return (day - d) < CRISIS_PARAMS.minorWindowDays; });
  if (recent.length >= CRISIS_PARAMS.minorMaxInWindow) return null;    // 一般危机 30 天 ≤2
  st.seq++;
  var c = {
    id: 'CX' + st.seq, kind: omen.kind, sub: omen.sub, storeId: omen.storeId,
    level: 2, maxLevel: 2, startDay: day, levelDay: day, deadlineDay: crisisWindowFor(2, null, day),
    heat: 45, sourceRef: omen.sourceRef || '', actions: [], quality: 0,
    state: '进行中', impulseBy: {}, testResult: null, fineAmount: 0, finePaid: false,
    /* v2.2 追责线：结论种子预定（生成时定性），调查 2 天后揭晓 */
    finding: crisisFindingFor(omen.kind, 'CX' + st.seq, omen.smearReal), findingReady: false,
    investigationDay: -1, accountabilityDone: false, outcome: null,
    /* 二期字段：反噬 / 信用落账 / 股价冲击占位 */
    backlash: false, creditFiled: false, shareShock: {},
    /* v2.5 标记位：批次封存 / 召回 / 打假应诉等待期 */
    batchSealed: false, recallDone: false, litigateUntil: 0,
    fakeSettled: false, litigateWon: false, litigateLost: false, fakeDropped: false,
    testDay: -1,
    /* v2.28 深水区：议论走势 / 声明档位 / 记者来访 / 对手落井下石记录 */
    heatCurve: [{ day: day, heat: 45 }], statementTier: '', statementDay: -1, statementUntil: -1,
    mediaVisit: null, lastMediaDay: -999, rivalMoves: [], lastRivalMoveDay: -999,
  };
  /* 二期 · 抹黑案接苗头的定性（对手品牌、本轮花费、真伪、特征一次带过） */
  if (omen.kind === '抹黑') {
    c.rivalBrandId = omen.rivalBrandId || null;
    c.rivalSpend = (typeof omen.rivalSpend === 'number') ? omen.rivalSpend : crisisSmearSpendFor(c.id, c.sub);
    c.smearReal = (typeof omen.smearReal === 'boolean') ? omen.smearReal : (crisisSeedRand(0, 'smear|' + c.id) < CRISIS_PARAMS.smearRealRate);
    c.smearClues = omen.smearClues || crisisSmearClues(c.smearReal);
    c.verifyDone = false;
  }
  c.deadlineDay = crisisWindowFor(2, c.id, day);
  /* 第三方检测结论种子预定（稿 §8.1 同理：生成时定性，查证/检测只是揭晓） */
  c.testResult = crisisSeedRand(0, 'test|' + c.id) < 0.5 ? '未检出' : '检出';
  st.active.push(c);
  st.openedDays.push(day);
  st.counters.total++;
  omen.resolved = true; omen.resolvedHow = '已成案'; omen.caseId = c.id;
  crisisLog(st, day, '成案：' + (c.sub || c.kind) + ' 开始传开', c.id);
  crisisFeed('🚨 ' + ((crisisStoreById(c.storeId) || {}).name || '门店') + ' 的「' + (c.sub || c.kind) + '」开始传开了。', '预警');
  crisisBumpEmit('open', { id: c.id, kind: c.kind, storeId: c.storeId });
  // v1.6 沉浸感 #6：成案时危机总监当面递急报（只入队，不改危机逻辑）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immCrisisAlert === 'function') immCrisisAlert(c.id); } catch (e) {}
  return c;
}
/* mut.crisis.escalate：升级（只许日推进在窗口到期时调；宿主直调同样受闸门约束） */
function crisisEscalate(caseId) {
  var st = crisisState();
  var c = crisisFindCase(caseId);
  if (!c || c.state !== '进行中' || c.level >= 4) return null;
  var day = crisisDay();
  var next = c.level + 1;
  if (c.level === 1) return null; // 1 级观察只结案不回升（稿 §5.1）
  if (crisisProtectionCap(day) < next) return null;
  if (next === 3 && (day - (st.counters.lastMajorDay || -999)) < CRISIS_PARAMS.majorGapDays) return null; // 重大 60 天 ≤1（只拦新升到 3 级，不拦同一危机 3→4 的官方推进）
  c.level = next;
  c.maxLevel = Math.max(c.maxLevel || c.level, next);
  c.levelDay = day;
  if (next === 3) c.l3Day = day; // v2.5：食安升 3 级之日（监管市监/消防 30 天联动窗口用）
  c.deadlineDay = crisisWindowFor(next, c.id, day);
  c.heat = Math.min(CRISIS_PARAMS.heatMax, c.heat + (next === 3 ? 25 : 15));
  crisisRecordHeat(c, day); // v2.28：事态扩大当天的议论落点进走势
  if (next >= 3 && !c.countedMajor) {
    c.countedMajor = true;
    st.counters.major++;
    st.counters.lastMajorDay = day;
  }
  if (next === 3 && !c.impulseL3) crisisApplyImpulse(c, 'l3');
  if (next >= 3) crisisApplyShareShock(c, next, day); // 二期 · 已上市股价冲击（未上市不产生股价）
  crisisLog(st, day, '事态扩大：' + (c.sub || c.kind) + '（' + CRISIS_LEVEL_LABEL[next] + '）', c.id);
  crisisFeed('🚨 ' + ((crisisStoreById(c.storeId) || {}).name || '门店') + ' 的「' + (c.sub || c.kind) + '」事态扩大了。', '预警');
  crisisBumpEmit('escalate', { id: c.id, level: next });
  return c;
}
/* mut.crisis.close：平息/结案。4 级结案时罚款落账（money）+ log 留痕。 */
function crisisClose(caseId, how) {
  var st = crisisState();
  var c = crisisFindCase(caseId);
  if (!c || c.state !== '进行中') return null;
  var day = crisisDay();
  /* v2.5：打假私了成功或应诉胜诉，结案不再重复扣索赔、不落账（索赔已免除） */
  var fakeCleared = (c.kind === '监管' && c.sub === '职业打假' && (c.fakeSettled || c.litigateWon));
  if (c.level >= 4 && !c.finePaid && !fakeCleared) {
    c.fineAmount = crisisFineAmount(c);
    if (c.kind === '食安' || c.kind === '投诉发酵' || c.kind === '抹黑') c.fineAmount = globalThis.riskmgmtAutoClaim ? riskmgmtAutoClaim({ eventKind: c.kind, eventId: 'crisis-fine-' + c.id, lossYuan: c.fineAmount, source: (c.sub || c.kind) + '罚款', claim: false, requireCash: false, rejectReason: '罚款不在保险保障里，这笔只能自己扛。' }).lossYuan : c.fineAmount;
    var paid = false;
    try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) paid = GAME.mut.money.spend(c.fineAmount, '危机处理罚款：' + (c.sub || c.kind)); } catch (e) {}
    c.finePaid = !!paid;
    crisisLog(st, day, '罚款 ' + crisisMoney(c.fineAmount) + (paid ? ' 已缴纳' : ' 现金不足待缴') + '：' + (c.sub || c.kind), c.id);
  }
  /* 二期 · 行政处罚结案落信用账（稿 §7.2）：只调 credit.record 落一笔公共
   * 记录，公示期与失信梯度后果全归信用稿，本系统不重算梯度、不另设信用分 */
  if (c.level >= 4 && !fakeCleared) crisisFileCreditRecord(c, day);
  c.state = (how === '已结案' || c.level >= 4) ? '已结案' : '已平息';
  c.closedDay = day;
  c.closedHow = how || c.state;
  c.outcome = crisisOutcome(c); // v2.2 结案小结：罚款 + 处置花费 + 分客层口碑冲击
  crisisLog(st, day, c.state + '：' + (c.sub || c.kind), c.id);
  crisisBumpEmit('close', { id: c.id, state: c.state });
  return c;
}

/* ================= 二期 · 声明反噬 / 股价冲击 / 信用落账 / 抹黑反制（稿 §6.1/§7.2/§7.3/§8.1） ================= */

/* 公司是否已上市（读资本域 ipo 状态；一期资本域未建 IPO，恒为未上市） */
function crisisIsListed() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.capState === 'function') {
      var cs = GAME.sel.capState();
      return !!(cs && cs.ipo);
    }
  } catch (e) {}
  return false;
}
/* 股价冲击（稿 §7.3）：已上市时升 3 级 −4%、升 4 级再追加 −9%，每级只冲击一次，
 * 平息后不自动回补。资本域没有市场事件口时先占位（幅度参数在 CRISIS_PARAMS，
 * 占位记在 case.shareShockPending 上），不硬造股价。未上市时不产生股价，直接返回 false。 */
function crisisApplyShareShock(c, level, day) {
  if (!crisisIsListed()) return false;
  var pct = level === 3 ? CRISIS_PARAMS.shareShockL3 : CRISIS_PARAMS.shareShockL4;
  if (!c.shareShock) c.shareShock = {};
  if (c.shareShock['l' + level]) return false;
  c.shareShock['l' + level] = pct;
  var applied = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.capital && typeof GAME.mut.capital.marketEvent === 'function') {
      applied = !!GAME.mut.capital.marketEvent(c.id, pct, { level: level, kind: c.kind });
    }
  } catch (e) { applied = false; }
  c.shareShockApplied = applied;
  if (!applied) c.shareShockPending = true;
  crisisLog(crisisState(), day, '股价受冲击 ' + Math.round(pct * 100) + '%：' + (c.sub || c.kind), c.id);
  crisisBumpEmit('shareShock', { id: c.id, level: level, pct: pct, applied: applied });
  return applied;
}
/* 行政处罚结案落信用账（稿 §7.2）：v2.5 改调 GAME.mut.credit.addPublic 落一笔
 * 公共记录（双写 public + ledger），公示期与梯度后果全归信用稿。
 * v2.3 的 ledger-only 实现与稿子字面不符：梯度只读 st.public，ledger 里的公共
 * 条目不进梯度。现有三类（食安/劳资/投诉发酵）一并切到 addPublic；老档 ledger
 * 里已有的公共条目不追溯补 public 记录（不造历史）。
 * kind 按 CREDIT 稿 §5.1 表（食安处罚→食品安全处罚；监管四 sub 查表）；
 * 公示等级查 CRISIS_PARAMS.creditPublicLevel（食安类严重 180 天，其余一般 90 天）。
 * 信用域未加载或无 addPublic 时回退 record（老拼接兼容），不阻塞结案。 */
function crisisFileCreditRecord(c, day) {
  if (!c || c.creditFiled) return null;
  var kind = crisisCreditKindFor(c);
  var level = (CRISIS_PARAMS.creditPublicLevel && CRISIS_PARAMS.creditPublicLevel[kind]) || '一般';
  var title = (c.sub || c.kind) + '结案，罚款 ' + crisisMoney(c.fineAmount || 0) + (c.finePaid ? '已缴纳' : '待缴纳');
  var rec = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.credit) {
      if (typeof GAME.mut.credit.addPublic === 'function') {
        /* v2.5 修复 · 履行标记：罚款已缴（c.finePaid）时记 fulfilled，公示期满后
         * 凭此标记可走修复线；记录公示期内仍为「公示中」，梯度与公示可见性不变。
         * 罚款待缴时不记，修复线仍不可达，直至缴清。 */
        rec = GAME.mut.credit.addPublic(kind, title, { level: level, amount: c.fineAmount || 0, storeId: c.storeId, fulfilled: !!c.finePaid });
      } else if (typeof GAME.mut.credit.record === 'function') {
        rec = GAME.mut.credit.record('公共', kind, c.id, {
          amount: c.fineAmount || 0,
          level: level === '严重' ? '严重' : '不良',
          note: title,
        });
      }
    }
  } catch (e) { rec = null; }
  if (rec) {
    c.creditFiled = true;
    c.creditRef = rec.id || '';
    crisisLog(crisisState(), day, '处罚已记入信用记录：' + (c.sub || c.kind), c.id);
  }
  return rec;
}
/* 声明反噬（稿 §6.1）：声明发出在先、调查结论在后且结论证实自家真有问题，
 * 声明与事实矛盾——热度 +20，该事件客层信任冲击加倍（封顶 −12 不变）。
 * 已落账的行当场再补一行（钳制内）；未落的行在落账时按加倍计。
 * 抹黑案例外：结论证实是水军时，声明是被证实了，不反噬。 */
function crisisCheckStatementBacklash(c, day) {
  if (!c || c.backlash) return false;
  if (c.kind === '抹黑' && c.smearReal) return false;
  /* v2.28：低调冷处理没公开说过话，不存在与事实对不上；强硬澄清而自家真有问题，
   * 反噬更重（议论再 +10、与媒体的关系也伤） */
  var stated = (c.actions || []).some(function (x) { return x && x.actId === 'statement' && x.tier !== 'lowkey' && typeof x.day === 'number' && x.day < day; });
  if (!stated) return false;
  var st = crisisState();
  c.backlash = true;
  c.backlashDay = day;
  var hardline = (c.actions || []).some(function (x) { return x && x.actId === 'statement' && x.tier === 'hard'; });
  c.heat = Math.min(CRISIS_PARAMS.heatMax, c.heat + CRISIS_PARAMS.backlashHeat + (hardline ? 10 : 0));
  if (hardline) crisisMediaRelationDelta(-6);
  if (c.impulseL3) crisisApplyImpulse(c, 'l3', 1);
  else if (c.impulseL2) crisisApplyImpulse(c, 'l2', 1);
  crisisLog(st, day, '声明与查明的事实对不上，议论又热起来了：' + (c.sub || c.kind), c.id);
  crisisFeed('之前那份声明和查出来的情况对不上，' + ((crisisStoreById(c.storeId) || {}).name || '门店') + '的议论又热起来了。', '预警');
  crisisBumpEmit('backlash', { id: c.id });
  return true;
}
/* 估值报告「风险提示」清单（稿 §7.3，未上市咬合）：进行中的重大危机 + 近 N 天
 * 已结案的重大危机；只读危机状态，不改估值计算。 */
function crisisMajorRecent(days) {
  var st = crisisState();
  var day = crisisDay();
  var out = [];
  st.active.forEach(function (c) {
    if (!c) return;
    var major = (c.maxLevel || c.level || 0) >= 3;
    if (!major) return;
    if (c.state === '进行中') {
      out.push({ id: c.id, text: crisisCaseTitle(c) + '正在处理中（' + (CRISIS_LEVEL_LABEL[c.level] || '') + '）', day: c.startDay, level: c.level, state: c.state });
    } else if (typeof c.closedDay === 'number' && (day - c.closedDay) <= days) {
      out.push({ id: c.id, text: crisisCaseTitle(c) + '已于 ' + crisisFmtDate(c.closedDay) + ' ' + (c.state === '已平息' ? '平息' : '结案'), day: c.closedDay, level: c.maxLevel || c.level, state: c.state });
    }
  });
  return out;
}
/* 竞争域只读（守卫）：抹黑触发与索赔只经 RIVALS 命名空间与 GAME.mut.rivals 写口，
 * 绝不直改 rivals 状态。 */
function crisisRivalBrands() {
  try {
    if (typeof RIVALS !== 'undefined' && RIVALS && typeof RIVALS.state === 'function') {
      var st = RIVALS.state();
      return (st && st.brands) || [];
    }
  } catch (e) {}
  return [];
}
function crisisRivalBrandName(brandId) {
  var list = crisisRivalBrands();
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === brandId) return list[i].name || brandId;
  return brandId || '对手';
}
/* 二期 · 对手抹黑触发（稿 §3.4）：对手 aggr ≥60 且账上有钱才有水军/谣言；
 * 每天每家合资格对手种子判定一次，先中者发起；已有一条抹黑苗头/进行中时不再叠。
 * 目标店取营收最高的详细店；对手本轮花费当场从其 cash 扣（走竞争域外部支出写口，
 * 写口缺席或对手没钱则本次不发起）。 */
function crisisSmearStep(st, day) {
  try {
    if (typeof RIVALS === 'undefined' || !RIVALS || typeof RIVALS.state !== 'function') return;
  } catch (e) { return; }
  var hasSmear = st.active.some(function (x) { return x.kind === '抹黑' && x.state === '进行中'; })
    || st.omens.some(function (o) { return o.kind === '抹黑' && !o.resolved; });
  if (hasSmear) return;
  var brands = crisisRivalBrands();
  var target = null, bestRev = -1;
  crisisStoreList().forEach(function (s) {
    if (!s || s.id == null) return;
    var rev = (typeof s.revenue === 'number') ? s.revenue : 0;
    if (rev > bestRev || (rev === bestRev && target && s.id < target.id)) { bestRev = rev; target = s; }
  });
  if (!target) return;
  var otherCrisis = st.active.some(function (x) { return x.state === '进行中'; });
  var chance = CRISIS_PARAMS.smearDailyChance * (otherCrisis ? CRISIS_PARAMS.smearFireChanceMult : 1);
  for (var i = 0; i < brands.length; i++) {
    var b = brands[i];
    if (!b || (b.aggr || 0) < CRISIS_PARAMS.smearAggrMin) continue;
    if (crisisSeedRand(day, 'smear|' + b.id) >= chance) continue;
    var sub = crisisSeedRand(day, 'smearSub|' + b.id) < 0.5 ? '水军假差评' : '谣言贴';
    var spend = crisisSmearSpendFor('SM' + day + '|' + b.id, sub);
    if ((b.cash || 0) < spend) continue; // 对手账上没钱，抹黑自然停
    var paid = false;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.externalSpend === 'function') {
        paid = GAME.mut.rivals.externalSpend(b.id, spend, 'smear', b.name + '雇水军抹黑' + target.name);
      }
    } catch (e) { paid = false; }
    if (!paid) continue;
    crisisRaiseOmen('抹黑', { storeId: target.id, sub: sub, sourceRef: b.id, rivalBrandId: b.id, rivalSpend: spend });
    return;
  }
}
/* 二期 · 反制索赔结算（稿 §8.1）：对手按其本轮抹黑花费的 1.5–2 倍赔偿
 * （倍数按危机 id 种子定），从 rivals 对应品牌 cash 扣、进玩家总账，业务事件
 * 写明案由；对手账上不够时按实扣、玩家实收多少是多少。同时对手品牌口碑反噬——
 * 其贴身门店的竞争压力 14 天内减半（走竞争域写口，由竞争域压力重算）。
 * 扣款只经 GAME.mut.rivals.externalDebit 写口，绝不直改 rivals 状态。 */
function crisisCounterClaim(c, day) {
  if (!c || c.kind !== '抹黑') return { ok: false, reason: '这条不是抹黑，不能索赔' };
  if (!c.verifiedSmear) return { ok: false, reason: '先把差评核查一遍，确认是水军才能索赔' };
  if (!c.notarized) return { ok: false, reason: '先固定证据，再发律师函' };
  if (!crisisHasAct(c, 'lawyerLetter')) return { ok: false, reason: '先发律师函，再去平台投诉下架' };
  if (!c.takedownDone) return { ok: false, reason: '先投诉平台下架，再向对手索赔' };
  if (c.claimDone) return { ok: false, reason: '已经索赔过了' };
  var mult = CRISIS_PARAMS.smearClaimMultMin + crisisSeedRand(0, 'claim|' + c.id) * (CRISIS_PARAMS.smearClaimMultMax - CRISIS_PARAMS.smearClaimMultMin);
  var want = Math.round((c.rivalSpend || 0) * mult);
  var brandName = crisisRivalBrandName(c.rivalBrandId);
  var actual = 0;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.externalDebit === 'function') {
      actual = GAME.mut.rivals.externalDebit(c.rivalBrandId, want, 'claim', brandName + '抹黑索赔（' + (c.sub || '水军差评') + '）') || 0;
    } else {
      return { ok: false, reason: '暂时没法向对手追讨这笔钱' };
    }
  } catch (e) { return { ok: false, reason: '暂时没法向对手追讨这笔钱' }; }
  if (actual > 0) {
    try { GAME.mut.money.earn(actual, '向' + brandName + '索赔：' + (c.sub || '水军抹黑') + '（对方本轮抹黑花了 ' + crisisMoney(c.rivalSpend || 0) + '）'); } catch (e) {}
  }
  c.claimDone = true;
  c.claimAmount = actual;
  c.claimMult = Math.round(mult * 100) / 100;
  c.claimDay = day;
  var st = crisisState();
  crisisLog(st, day, '向' + brandName + '索赔 ' + crisisMoney(actual) + '（对方本轮抹黑花了 ' + crisisMoney(c.rivalSpend || 0) + (actual < want ? '，对方账上只剩这么多' : '') + '）· ' + (c.sub || c.kind), c.id);
  crisisFeed(brandName + '雇水军抹黑的事被坐实了，赔了 ' + crisisMoney(actual) + '，往后半个月它贴身那几家店抢客也没那么凶了。', '经营');
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.applyBacklash === 'function') {
      GAME.mut.rivals.applyBacklash(c.rivalBrandId, day + CRISIS_PARAMS.smearBacklashDays, CRISIS_PARAMS.smearBacklashMult);
    }
  } catch (e) {}
  crisisBumpEmit('counterClaim', { id: c.id, brandId: c.rivalBrandId, amount: actual });
  return { ok: true, amount: actual, want: want, mult: c.claimMult, brandName: brandName };
}
/* 反制链动作在界面上的可见性（与 crisisAct 内的顺序守卫同口径）：未核查出水军前
 * 不给链上动作；链上顺序固定证据 → 律师函 → 平台下架 → 索赔。 */
function crisisActAvailable(c, actId) {
  /* v2.5 · 动作适用范围：封存/召回只对批次污染案；私了/应诉只对职业打假案 */
  if (c && (actId === 'batchSeal' || actId === 'batchRecall') && !(c.kind === '食安' && c.sub === '批次污染')) return false;
  if (c && (actId === 'fakeSettle' || actId === 'fakeLitigate') && !(c.kind === '监管' && c.sub === '职业打假')) return false;
  /* v2.28：记者答复三选只在有记者等答复时出现 */
  if (actId === 'mediaAccept' || actId === 'mediaDecline' || actId === 'mediaTour') return !!(c && c.mediaVisit && c.mediaVisit.state === '待答复');
  if (!c || c.kind !== '抹黑') return true;
  if ((actId === 'notarize' || actId === 'takedown' || actId === 'counterClaim') && !c.verifiedSmear) return false;
  if (actId === 'lawyerLetter' && !c.notarized) return false;
  if (actId === 'takedown' && !crisisHasAct(c, 'lawyerLetter')) return false;
  if (actId === 'counterClaim' && !c.takedownDone) return false;
  if (actId === 'verify' && c.verifyDone) return false;
  return true;
}
/* v2.5 · 厨房封存写口（守卫）：调 GAME.mut.kitchen.sealBatch（qa 口径）；
 * 厨房域未加载时返回失败，动作不记账。 */
function crisisKitchenSeal(batchId) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.kitchen && typeof GAME.mut.kitchen.sealBatch === 'function') {
      return GAME.mut.kitchen.sealBatch(batchId, { by: 'qa' });
    }
  } catch (e) {}
  return { ok: false, reason: '这批货找不到了，没法封存' };
}
/* v2.5 · 打假应诉期满结算（稿 §6.2）：胜率 fakeLitigateWinRate（种子判定，按 case id 定）。
 * 胜 → 公示澄清（feedAdd + log），索赔免除，案件收尾（结案时不重复扣索赔、不落账）；
 * 败 → 按索赔定额扣款并落账（kind 广告处罚，一般，90 天），案件继续走达标线。 */
function crisisLitigateSettle(c, day) {
  var st = crisisState();
  var win = crisisSeedRand(0, 'fakeLitigate|' + c.id) < CRISIS_PARAMS.fakeLitigateWinRate;
  c.litigateResolved = true;
  if (win) {
    c.litigateWon = true;
    crisisLog(st, day, '打假的官司打赢了，对方索赔作废：' + (c.sub || c.kind), c.id);
    crisisFeed('打假的官司打赢了：对方的索赔站不住脚，已经澄清了。', '经营');
    crisisBumpEmit('litigateWin', { id: c.id });
    crisisClose(c.id, c.level >= 4 ? '已结案' : '已平息');
    return { win: true };
  }
  c.litigateLost = true;
  var claim = crisisFineAmount(c);
  var paid = false;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) paid = GAME.mut.money.spend(claim, '职业打假索赔：' + (c.sub || c.kind)); } catch (e) {}
  c.fineAmount = claim;
  c.finePaid = !!paid;
  crisisFileCreditRecord(c, day);
  crisisLog(st, day, '打假的官司打输了，赔了 ' + crisisMoney(claim) + (paid ? '' : '（现金不足待缴）') + '：' + (c.sub || c.kind), c.id);
  crisisBumpEmit('litigateLose', { id: c.id, claim: claim });
  return { win: false, claim: claim };
}

/* ================= 处置动作（稿 §6）：mut.crisis.act ================= */
function crisisActCost(actId, c, opts) {
  var a = CRISIS_ACTIONS[actId];
  if (!a) return 0;
  if (actId === 'compensate') {
    var n = (opts && typeof opts.count === 'number') ? opts.count : Math.max(1, Math.min(CRISIS_PARAMS.compensateMaxPeople, crisisUnhandledComplaints(c ? c.storeId : (opts && opts.storeId), 30, crisisDay(), null).length || 1));
    return CRISIS_PARAMS.compensatePerPerson * n;
  }
  if (actId === 'lawsuitSettle' && opts && typeof opts.amount === 'number') return Math.round(opts.amount);
  if (actId === 'statement') { if (!(opts && opts.tier)) return 0; var tier = CRISIS_STATEMENT_TIERS[opts.tier] || CRISIS_STATEMENT_TIERS.apology; return tier.cost; } // v2.28 三档各有真实成本；未给档位的旧调用保持旧口径不收费
  return a.cost || 0;
}
function crisisHasAct(c, actId) { return c.actions.some(function (x) { return x.actId === actId; }); }
/* 每级最低动作组合（稿 §6.4） */
function crisisComboMet(c) {
  /* v2.5 · 监管分支（规格 §1.7）：监管类无「涉事顾客」，安抚赔偿不适用。
   * L2：(声明或律师函或私了或应诉) 且监管沟通；私了成功即视为 L2 达标。 */
  if (c.kind === '监管') {
    if (c.level === 2) return !!c.fakeSettled || ((crisisStatementCounts(c) || crisisHasAct(c, 'lawyerLetter') || crisisHasAct(c, 'fakeSettle') || crisisHasAct(c, 'fakeLitigate')) && crisisHasAct(c, 'regulatorComm'));
    if (c.level === 3) return crisisStatementCounts(c) && crisisHasAct(c, 'investigation') && crisisHasAct(c, 'regulatorComm');
    if (c.level === 4) return crisisHasAct(c, 'regulatorComm') && crisisHasAct(c, 'rectify') && (!c.hasSuit || crisisHasAct(c, 'lawsuitSettle'));
    return false;
  }
  /* v2.5 · 批次污染 sub 分支（规格 §2.5，kind='食安'、sub='批次污染'） */
  if (c.kind === '食安' && c.sub === '批次污染') {
    if (c.level === 2) return !!c.batchSealed || (crisisStatementCounts(c) && crisisHasAct(c, 'thirdTest'));
    if (c.level === 3) return crisisStatementCounts(c) && crisisHasAct(c, 'investigation') && !!c.batchSealed && !!c.recallDone;
    if (c.level === 4) return crisisHasAct(c, 'regulatorComm') && crisisHasAct(c, 'rectify') && (!c.hasSuit || crisisHasAct(c, 'lawsuitSettle')) && !!c.recallDone;
    return false;
  }
  if (c.level === 2) return crisisHasAct(c, 'compensate') && (crisisStatementCounts(c) || crisisHasAct(c, 'verify'));
  if (c.level === 3) return crisisStatementCounts(c) && crisisHasAct(c, 'investigation') && crisisHasAct(c, 'compensate');
  if (c.level === 4) return crisisHasAct(c, 'regulatorComm') && crisisHasAct(c, 'rectify') && (!c.hasSuit || crisisHasAct(c, 'lawsuitSettle'));
  return false;
}
function crisisQualityMet(c) {
  /* v2.5：打假私了成功即视为 L2 达标（快速了结路径），质量线不再拦 */
  if (c.kind === '监管' && c.sub === '职业打假' && c.fakeSettled && c.level === 2) return true;
  return c.quality >= (CRISIS_PARAMS.qualityLine[c.level] || 0);
}
/* 达标结算：组合 + 质量线都过才止升（稿 §5.1 硬承诺） */
function crisisTryResolve(c, day) {
  if (!crisisComboMet(c) || !crisisQualityMet(c)) return false;
  if (c.level === 2) {
    if (!c.impulseL2) crisisApplyImpulse(c, 'l2');       // 止步 2 级的小额冲击落账（稿 §7.1）
    c.level = 1;                                          // 压回 1 级观察（稿 §5.1）
    c.levelDay = day;
    c.observing = true;
    c.deadlineDay = day + CRISIS_PARAMS.observeDays;
    crisisLog(crisisState(), day, '处置见效，事态平息观察中：' + (c.sub || c.kind), c.id);
    return true;
  }
  if (c.level === 3) { crisisClose(c.id, '已平息'); return true; }  // 冲击已在升 3 级时落账，止升收尾
  if (c.level === 4) { crisisClose(c.id, '已结案'); return true; }  // 罚款在 close 内落账
  return false;
}
/* act(targetId, actId, opts)：targetId 可为 omen id（预防动作）或 case id。
 * 扣款只走 GAME.mut.money.spend；现金不足动作不生效、不记账。 */
function crisisAct(targetId, actId, opts) {
  opts = opts || {};
  var a = CRISIS_ACTIONS[actId];
  if (!a) return { ok: false, reason: '没有这个处置动作' };
  var st = crisisState();
  var day = crisisDay();
  /* —— 苗头期：预防动作 —— */
  var omen = crisisFindOmen(targetId);
  if (omen && !omen.resolved) {
    /* v2.5 · 批次污染苗头期封存即消解（KITCHEN §7.2 / 规格 §2.4） */
    if (actId === 'batchSeal' && omen.kind === '食安' && omen.sub === '批次污染') {
      var _oseal = crisisKitchenSeal(omen.sourceRef);
      if (!_oseal || !_oseal.ok) return { ok: false, reason: '这批货找不到了，没法封存' };
      crisisResolveOmen(omen, day, '封存批次');
      return { ok: true, resolved: 'omen', cost: 0 };
    }
    if (CRISIS_PREVENT_ACTS.indexOf(actId) < 0) return { ok: false, reason: '苗头阶段先做预防处置' };
    /* 二期 · 抹黑苗头：水军不是店里的问题，常规预防压不住；只有清投诉这一件
     * 能试——是真差评就压下去了，是水军则差评照涨、苗头留着等成案后核查反制 */
    if (omen.kind === '抹黑' && actId !== 'backlogClear') return { ok: false, reason: '这批差评看着不像店里的问题，先把投诉清一遍看看' };
    var oc = crisisActCost(actId, null, { storeId: omen.storeId });
    if (oc > 0) {
      var opaid = false;
      try { opaid = GAME.mut.money.spend(oc, '危机预防：' + a.label); } catch (e) {}
      if (!opaid) return { ok: false, reason: '现金不足' };
    }
    if (actId === 'backlogClear') crisisMarkComplaintsHandled(omen.storeId);
    if (omen.kind === '抹黑' && omen.smearReal) {
      crisisLog(st, day, '投诉清了一遍，差评还在涨——不像普通投诉：' + (omen.sub || omen.kind), omen.id);
      return { ok: true, resolved: '', cost: oc };
    }
    crisisResolveOmen(omen, day, a.label);
    return { ok: true, resolved: 'omen', cost: oc };
  }
  /* —— 进行中危机 —— */
  var c = crisisFindCase(targetId);
  if (!c || c.state !== '进行中') return { ok: false, reason: '没有进行中的这条危机' };
  /* v2.5 · 动作适用范围：打假私了/应诉只对职业打假管用；封存/召回只对批次污染案管用 */
  if ((actId === 'fakeSettle' || actId === 'fakeLitigate') && !(c.kind === '监管' && c.sub === '职业打假')) return { ok: false, reason: '这招只对职业打假管用' };
  if ((actId === 'batchSeal' || actId === 'batchRecall') && !(c.kind === '食安' && c.sub === '批次污染')) return { ok: false, reason: '这批货不在这起事件里' };
  if (actId === 'fakeSettle' && c.fakeSettled) return { ok: false, reason: '已经私了过了' };
  if (actId === 'fakeLitigate' && c.litigateUntil) return { ok: false, reason: '已经应诉了，等 7 天后的结果' };
  if (actId === 'batchSeal' && c.batchSealed) return { ok: false, reason: '这批货已经封存了' };
  if (actId === 'batchRecall' && c.recallDone) return { ok: false, reason: '已经召回过了' };
  if (actId === 'revisit' && c.level >= 3) return { ok: false, reason: '事态未平息前不能请达人复访' };
  if (actId === 'mediaMeeting' && !crisisStatementCounts(c)) return { ok: false, reason: '先发公开声明再开沟通会' };
  /* v2.28：记者答复须有记者在等；声明档位须是三档之一 */
  if ((actId === 'mediaAccept' || actId === 'mediaDecline' || actId === 'mediaTour') && !(c.mediaVisit && c.mediaVisit.state === '待答复')) return { ok: false, reason: '眼下没有记者在等答复' };
  if (actId === 'statement' && opts.tier && !CRISIS_STATEMENT_TIERS[opts.tier]) return { ok: false, reason: '声明只能选强硬澄清、诚恳致歉整改或低调冷处理' };
  /* v2.2 追责线前置：须内部调查已立项且结论已出；只追一次 */
  if (actId === 'holdAccountable') {
    if (!crisisHasAct(c, 'investigation') || !c.findingReady) return { ok: false, reason: '先立项调查，等查清楚了再追究责任' };
    if (c.accountabilityDone) return { ok: false, reason: '已经追究过责任了' };
  }
  /* 二期 · 抹黑反制链顺序守卫（与 crisisActAvailable 同口径，动作入口双重把关） */
  if (c.kind === '抹黑') {
    if (actId === 'verify' && c.verifyDone) return { ok: false, reason: '已经核查过了' };
    if ((actId === 'notarize' || actId === 'takedown' || actId === 'counterClaim') && !c.verifiedSmear) return { ok: false, reason: '先把差评核查一遍，确认是水军才能走这一步' };
    if (actId === 'notarize' && c.notarized) return { ok: false, reason: '证据已经固定过了' };
    if (actId === 'lawyerLetter' && !c.notarized) return { ok: false, reason: '先固定证据，再发律师函' };
    if (actId === 'lawyerLetter' && crisisHasAct(c, 'lawyerLetter')) return { ok: false, reason: '已经发过律师函了' };
    if (actId === 'takedown' && !crisisHasAct(c, 'lawyerLetter')) return { ok: false, reason: '先发律师函，再去平台投诉下架' };
    if (actId === 'takedown' && c.takedownDone) return { ok: false, reason: '已经投诉下架了' };
    if (actId === 'counterClaim' && c.claimDone) return { ok: false, reason: '已经索赔过了' };
  }
  var cost = crisisActCost(actId, c, opts);
  if (actId === 'compensate' && cost > 0 && (c.kind === '食安' || c.kind === '投诉发酵')) cost = globalThis.riskmgmtAutoClaim ? riskmgmtAutoClaim({ eventKind: c.kind, eventId: 'crisis-comp-' + c.id, lossYuan: cost, source: (c.sub || c.kind) + '安抚赔偿' }).lossYuan : cost;
  if (cost > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(cost, '危机处置：' + a.label + '（' + (c.sub || c.kind) + '）'); } catch (e) {}
    if (!paid) return { ok: false, reason: '现金不足' };
  }
  var quality = a.quality;
  var heatDelta = a.heat;
  if (actId === 'closureSuggest') {
    var days = (typeof opts.days === 'number') ? opts.days : 5;
    c.closureDays = days;
    if (days < 3) quality = Math.round(quality / 2);      // 停业太短被视为作秀，效果减半（稿 §6.4）
    crisisMarkStoreClosure(c, days, day);
  }
  if (actId === 'qaVeto') { c.closureDays = Math.max(3, c.closureDays || 0); crisisMarkStoreClosure(c, c.closureDays, day); }
  if (actId === 'investigation' && (typeof c.investigationDay !== 'number' || c.investigationDay < 0)) {
    c.investigationDay = day; // v2.2：调查立项日，2 天后出结论（日推进产出）
  }
  if (actId === 'holdAccountable') {
    /* v2.2 追责后果：该店同类信号 30 天权重减半（防复发），log 与动态留痕 */
    c.accountabilityDone = true;
    var _as = crisisStoreById(c.storeId);
    if (_as) { _as.crisisPreventKind = c.kind; _as.crisisPreventUntil = day + CRISIS_PARAMS.accountabilityPreventDays; }
    crisisLog(st, day, '追究责任：' + crisisAccountabilityLabel(c) + '（' + (c.finding || '') + '）· ' + (c.sub || c.kind), c.id);
    crisisFeed(((crisisStoreById(c.storeId) || {}).name || '门店') + '已' + crisisAccountabilityLabel(c) + '，接下来会盯紧这家店。', '经营');
  }
  if (actId === 'thirdTest') {
    if (c.testResult === '未检出') heatDelta = -30; else heatDelta = 5; // 检出须公开、先圈范围（稿 §6.4），止升靠封存/停业跟进
    c.testDone = true;
    c.testDay = day; // v2.5：检出后未在当日发声明或封存，次日日界直接升 4 级（隐瞒被查，稿 §6.4）
    /* v2.5 · 批次污染案未检出：该批次 qa 结论回写 '合格'（解封仍由 qa 点，不自动解） */
    if (c.kind === '食安' && c.sub === '批次污染' && c.testResult === '未检出') {
      try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.kitchen && typeof GAME.mut.kitchen.setBatchQa === 'function') GAME.mut.kitchen.setBatchQa(c.sourceRef, '合格'); } catch (e) {}
    }
  }
  /* v2.5 · 打假人私了（稿 §6.2）：快速了结，案件止升（计入 L2 达标）；
   * 留「被打假成功」事实（log 留痕 + counters.fakeSettleDays 记 1 次）；信用不落账。 */
  if (actId === 'fakeSettle' && c.kind === '监管' && c.sub === '职业打假') {
    c.fakeSettled = true;
    try {
      var _cs2 = crisisState();
      if (!_cs2.counters) _cs2.counters = { total: 0, major: 0, lastMajorDay: -999 };
      if (!Array.isArray(_cs2.counters.fakeSettleDays)) _cs2.counters.fakeSettleDays = [];
      _cs2.counters.fakeSettleDays.push(day);
    } catch (e) {}
    crisisLog(st, day, '跟打假人私了，花了 ' + crisisMoney(cost) + '，这次被打假成功了：' + (c.sub || c.kind), c.id);
  }
  /* v2.5 · 打假人应诉（稿 §6.2）：设 litigateUntil = day + 7；等待期内案件不升级
   * （日推进顺延窗口），期满按种子判定胜负（见 crisisDayStep）。 */
  if (actId === 'fakeLitigate' && c.kind === '监管' && c.sub === '职业打假') {
    c.litigateUntil = day + 7;
    c.litigateFiled = true;
    if (typeof c.deadlineDay === 'number' && c.deadlineDay < c.litigateUntil) c.deadlineDay = c.litigateUntil;
    crisisLog(st, day, '已经应诉，7 天后见分晓：' + (c.sub || c.kind), c.id);
  }
  /* v2.5 · 律师函吓退打假人（稿 §6.2）：50% 概率撤索赔（种子判定，按 case id 定）；
   * 撤索赔后案件按 L2 达标路径止升收尾（组合见 crisisComboMet）。 */
  if (actId === 'lawyerLetter' && c.kind === '监管' && c.sub === '职业打假' && !c.fakeDropped) {
    if (crisisSeedRand(0, 'fakeLetter|' + c.id) < CRISIS_PARAMS.fakeLetterDropRate) {
      c.fakeDropped = true;
      crisisLog(st, day, '律师函过去后，打假人撤回了索赔：' + (c.sub || c.kind), c.id);
      crisisFeed('打假人收到律师函，撤回了索赔，这事可以收尾了。', '经营');
    }
  }
  /* v2.5 · 批次封存（调 kitchen.sealBatch，qa 口径；封存失败动作不记账） */
  if (actId === 'batchSeal' && c.kind === '食安' && c.sub === '批次污染') {
    var _seal = crisisKitchenSeal(c.sourceRef);
    if (!_seal || !_seal.ok) return { ok: false, reason: '这批货找不到了，没法封存' };
    c.batchSealed = true;
    crisisLog(st, day, '已把有问题的那批货封存起来，相关菜品先停售：' + (c.sub || c.kind), c.id);
  }
  /* v2.5 · 发起召回（调 kitchen.recallBatch 精确召回，损失在厨房侧现算扣款；
   * 召回失败动作不记账、不重复扣款）。 */
  if (actId === 'batchRecall' && c.kind === '食安' && c.sub === '批次污染') {
    var _rc = null;
    try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.kitchen && typeof GAME.mut.kitchen.recallBatch === 'function') _rc = GAME.mut.kitchen.recallBatch(c.sourceRef); } catch (e) { _rc = null; }
    if (!_rc || !_rc.ok) return { ok: false, reason: (_rc && _rc.reason) || '这批货找不到了，没法召回' };
    c.recallDone = true;
    c.recallLoss = _rc.loss;
    cost = _rc.loss; // 召回损失已在厨房侧走 money 总账；记入本案处置花费，不重复扣款
    crisisLog(st, day, '已发起召回，报废与运回一共花了 ' + crisisMoney(_rc.loss) + '：' + (c.sub || c.kind), c.id);
  }
  if (actId === 'backlogClear') crisisMarkComplaintsHandled(c.storeId);
  if (actId === 'compensate') crisisMarkComplaintsHandled(c.storeId);
  /* 二期 · 差评核查揭晓（抹黑案）：结论生成时已定性，核查只是揭晓；
   * 属实解锁法务反制链，不实则链关闭、该案转常规处置（热度按规则照涨）。 */
  if (actId === 'verify' && c.kind === '抹黑') {
    c.verifyDone = true;
    c.verifiedSmear = !!c.smearReal;
    c.verifyDay = day;
    if (c.verifiedSmear) {
      crisisLog(st, day, '核查确认：这些差评是对手雇的水军，可以走法务反制：' + (c.sub || c.kind), c.id);
      crisisFeed('客服查清楚了：' + ((crisisStoreById(c.storeId) || {}).name || '门店') + '那批差评是对手雇的水军，证据链可以动手了。', '经营');
    } else {
      c.verifyFailed = true;
      crisisLog(st, day, '核查确认：这些是真实顾客的差评，不是水军，反制这条路走不通：' + (c.sub || c.kind), c.id);
      crisisFeed('客服查清楚了：' + ((crisisStoreById(c.storeId) || {}).name || '门店') + '那批差评是真顾客写的，不是水军，只能按常规办法处理。', '经营');
    }
    crisisBumpEmit('verify', { id: c.id, smearReal: c.smearReal });
  }
  /* 二期 · 反制链节点落旗（固定证据 / 平台下架）；索赔在这里结算
   * （扣对手 cash、进玩家总账、对手反噬），结算不成动作不记账。 */
  if (actId === 'notarize' && c.kind === '抹黑') c.notarized = true;
  if (actId === 'takedown' && c.kind === '抹黑') c.takedownDone = true;
  if (actId === 'counterClaim' && c.kind === '抹黑') {
    var _claim = crisisCounterClaim(c, day);
    if (!_claim.ok) return { ok: false, reason: _claim.reason || '没能索赔' };
  }
  /* v2.28 · 声明三档结算：选对档议论降温、选错档反噬（后果走口碑/现金/媒体关系真账） */
  if (actId === 'statement' && opts.tier) {
    var _tierId = opts.tier;
    var _tier = CRISIS_STATEMENT_TIERS[_tierId];
    var _firstStatement = !crisisHasAct(c, 'statement');
    quality = _firstStatement ? _tier.quality : 0; /* 改口重发不再重复计处置分量 */
    heatDelta = _tier.heat;
    var _truth = crisisCaseTruth(c);
    if (_tierId === 'hard') {
      if (_truth !== 'ours') { heatDelta = -15; quality = _firstStatement ? 35 : 0; crisisMediaRelationDelta(2); crisisLog(st, day, '强硬澄清站得住脚，议论明显降温：' + (c.sub || c.kind), c.id); }
      else if (c.findingReady && !c.backlash) { /* 结论已出还强硬：当场反噬 */
        c.backlash = true; c.backlashDay = day; heatDelta = 20; crisisMediaRelationDelta(-6);
        if (c.impulseL3) crisisApplyImpulse(c, 'l3', 1); else if (c.impulseL2) crisisApplyImpulse(c, 'l2', 1);
        crisisLog(st, day, '明明查清是自家的问题还强硬澄清，议论一下子炸了：' + (c.sub || c.kind), c.id);
        crisisFeed('强硬澄清和查清的事实对不上，' + ((crisisStoreById(c.storeId) || {}).name || '门店') + '的议论又热起来了。', '预警');
      } else crisisLog(st, day, '发了强硬澄清，话说得很满，就看查清后对不对得上：' + (c.sub || c.kind), c.id);
    } else if (_tierId === 'apology') {
      if (_truth === 'theirs') { /* 实为抹黑却公开认错：白认错，客人当真 */
        heatDelta = 8; quality = _firstStatement ? 15 : 0; crisisMediaRelationDelta(-2);
        crisisApplyImpulseDelta(c, { student: -1, family: -1 });
        crisisLog(st, day, '本是对手抹黑，却公开致歉认了错，不少客人当了真：' + (c.sub || c.kind), c.id);
      } else {
        crisisMediaRelationDelta(4);
        if (_firstStatement && c.level >= 3) crisisApplyImpulseDelta(c, { family: 1, office: 1 }); /* 致歉整改实在，老客愿意再给机会 */
        crisisLog(st, day, '公开致歉并拿出整改和补偿，议论开始降温：' + (c.sub || c.kind), c.id);
      }
    } else if (_tierId === 'lowkey') {
      if (c.level >= 3 || c.heat >= 55) { heatDelta = 10; crisisLog(st, day, '事态已经传开还低调冷处理，议论压不住，反而更热了：' + (c.sub || c.kind), c.id); }
      else { heatDelta = -6; quality = _firstStatement ? 20 : 0; crisisLog(st, day, '低调冷处理，议论不大，慢慢凉了下来：' + (c.sub || c.kind), c.id); }
    }
    c.statementTier = _tierId;
    c.statementDay = day;
    c.statementUntil = day + 3; /* 档位后续影响持续三天（见 crisisHeatDailyDelta） */
  }
  /* v2.28 · 记者答复结算：报道倾向看媒体关系与处置是否实在，后果落议论/口碑/关系 */
  if (actId === 'mediaAccept' || actId === 'mediaDecline' || actId === 'mediaTour') {
    var _visit = c.mediaVisit;
    var _tone = crisisMediaTone(c, actId);
    if (actId === 'mediaTour') {
      var _store = crisisStoreById(c.storeId);
      var _health = (_store && typeof _store.health === 'number') ? _store.health : 80;
      if (_health < 60 || c.backlash) _tone = '负面'; /* 店里不过关，请记者进来等于自曝 */
      else if (_health >= 75 && _tone !== '负面') _tone = '正面';
    }
    _visit.state = '已答复'; _visit.choice = actId; _visit.tone = _tone; _visit.reportDay = day;
    if (actId === 'mediaAccept') {
      crisisMediaRelationDelta(5);
      if (_tone === '正面') { heatDelta = -15; quality = 20; crisisApplyImpulseDelta(c, { office: 1, tourist: 1 }); }
      else if (_tone === '中性') { heatDelta = -5; quality = 15; }
      else { heatDelta = 12; quality = 5; crisisApplyImpulseDelta(c, { student: -1, tourist: -1 }); }
      crisisLog(st, day, '接受了' + _visit.outlet + '的采访，报道' + (_tone === '正面' ? '写得还算公道，帮着把话说清了' : _tone === '中性' ? '不偏不倚' : '写得很难听') + '：' + (c.sub || c.kind), c.id);
    } else if (actId === 'mediaDecline') {
      crisisMediaRelationDelta(-8);
      heatDelta = crisisMediaRelation() >= 65 ? 4 : 10; /* 关系够好，婉拒也不至于被写死 */
      quality = 0;
      crisisApplyImpulseDelta(c, { tourist: -1 });
      crisisLog(st, day, '婉拒了' + _visit.outlet + '的采访，报道照发，话说得不太好听：' + (c.sub || c.kind), c.id);
    } else {
      crisisMediaRelationDelta(8);
      if (_tone === '正面') { heatDelta = -18; quality = 25; crisisApplyImpulseDelta(c, { family: 1, tourist: 1 }); crisisLog(st, day, '请' + _visit.outlet + '的记者进店看了，店里干干净净，报道帮了大忙：' + (c.sub || c.kind), c.id); }
      else if (_tone === '中性') { heatDelta = -8; quality = 18; crisisLog(st, day, '请' + _visit.outlet + '的记者探了店，报道不偏不倚：' + (c.sub || c.kind), c.id); }
      else { heatDelta = 20; quality = 0; crisisApplyImpulseDelta(c, { family: -1, tourist: -1 }); crisisLog(st, day, '请' + _visit.outlet + '的记者探店，店里的问题被当场看见，报道更难看了：' + (c.sub || c.kind), c.id); }
    }
    crisisFeed(_visit.outlet + '关于' + ((crisisStoreById(c.storeId) || {}).name || '门店') + '的报道出来了。', _tone === '负面' ? '预警' : '经营');
    crisisBumpEmit('mediaReport', { id: c.id, choice: actId, tone: _tone });
  }
  if (actId === 'mediaMeeting') crisisMediaRelationDelta(6); /* v2.28：开沟通会也是在养媒体关系 */
  c.actions.push({ day: day, actId: actId, by: a.center, cost: cost, tier: actId === 'statement' ? (opts.tier || 'apology') : undefined });
  c.quality += quality;
  c.heat = _crisisClamp(c.heat + heatDelta, 0, CRISIS_PARAMS.heatMax);
  crisisRecordHeat(c, day); /* v2.28：处置当天的议论落点进走势 */
  crisisLog(st, day, '处置：' + a.label + (cost ? '（' + crisisMoney(cost) + '）' : '') + ' · ' + (c.sub || c.kind), c.id);
  crisisBumpEmit('act', { id: c.id, actId: actId, cost: cost });
  var resolved = crisisTryResolve(c, day);
  return { ok: true, resolved: resolved ? c.state !== '进行中' ? 'closed' : 'observing' : '', cost: cost, state: c.state, level: c.level };
}
function crisisMarkComplaintsHandled(storeId) {
  try {
    var cs = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.customers : null;
    if (!cs || !Array.isArray(cs.complaints)) return;
    var day = crisisDay();
    cs.complaints.forEach(function (x) { if (x && !x.handled && x.storeId === storeId) { x.handled = true; x.handledDay = day; x.action = 'crisis'; } });
  } catch (e) {}
}
/* 停业整顿标记：只写门店的停业到期日字段，客流归零走门店既有停业口径（稿 §9，拼接方接线见 SPLICE） */
function crisisMarkStoreClosure(c, days, day) {
  var s = crisisStoreById(c.storeId);
  if (!s) return;
  s.crisisClosedUntil = Math.max(s.crisisClosedUntil || 0, day + days);
  c.closureUntil = s.crisisClosedUntil;
}

/* ================= v2.28 危机公关深水区：舆情监测 / 媒体关系 / 声明三档 / 对手落井下石 =================
 * 全部挂在已持久化的 crisis 域与案子对象上，存档格式不变、旧档补缺省可读；
 * 后果只走真实账本：现金走 money、口碑走 customers.addImpulse、抢客/挖角走竞争域写口。 */

/* —— 舆情监测 —— */
var CRISIS_SENTIMENT_LABEL = ['还算平稳', '有人在议论', '传得挺开', '闹得很大', '全网都在说'];
function crisisSentimentLevel(heat) {
  var lines = CRISIS_PARAMS.sentimentLines;
  for (var i = 0; i < lines.length; i++) if (heat < lines[i]) return i;
  return lines.length;
}
function crisisRecordHeat(c, day) {
  if (!c) return;
  if (!Array.isArray(c.heatCurve)) c.heatCurve = [];
  var heat = Math.round(_crisisClamp(c.heat || 0, 0, CRISIS_PARAMS.heatMax));
  var last = c.heatCurve[c.heatCurve.length - 1];
  if (last && last.day === day) last.heat = heat;
  else c.heatCurve.push({ day: day, heat: heat });
  if (c.heatCurve.length > 60) c.heatCurve.splice(0, c.heatCurve.length - 60);
}
/* 波及范围：涉事店必在内；议论够热时同城其他店也被带上。客层按冲击矩阵
 * 当前级别行从重到轻排（只列真受影响的层）。 */
function crisisSentimentScope(c) {
  var stores = [];
  var me = crisisStoreById(c.storeId);
  if (me) stores.push(me);
  if ((c.heat || 0) >= CRISIS_PARAMS.sentimentSpillHeat && me && me.city) {
    crisisStoreList().forEach(function (s) { if (s && s.id !== c.storeId && s.city === me.city) stores.push(s); });
  }
  var table = CRISIS_PARAMS.impulse[c.kind];
  var row = table ? (c.level >= 3 ? table.l3 : table.l2) : null;
  var segs = row ? CRISIS_SEGS.filter(function (sg) { return row[sg] < 0; }).sort(function (a, b) { return row[a] - row[b]; }) : [];
  return { stores: stores, segs: segs };
}
/* 每日议论涨落（内部计量）：无处置时基础升温照旧（heatDailyRise）；议论上热搜
 * 后发酵更快，主管部门处理中慢慢降温；与媒体关系好报道口径缓、关系差更苛刻；
 * 声明档位的后续影响在这里兑现（致歉持续降温、冷处理压不住已传开的事态、
 * 强硬而自家有问题议论不降反升）。当天有处置则不再升温，组合已齐时开始降温。 */
function crisisHeatDailyDelta(c, day, actedToday) {
  var P = CRISIS_PARAMS;
  if (actedToday) return crisisComboMet(c) ? -3 : 0;
  var delta = P.heatDailyRise;
  if ((c.heat || 0) >= P.sentimentViralHeat) delta += 3 + Math.floor(crisisSeedRand(day, 'heat|' + c.id) * 3);
  if (c.level >= 4) delta -= 2;
  var rel = crisisMediaRelation();
  if (rel >= 65) delta -= 1;
  else if (rel <= 35) delta += 2;
  if (c.statementTier && day <= (c.statementUntil || -1)) {
    if (c.statementTier === 'apology') delta -= 3;
    else if (c.statementTier === 'lowkey') delta += (c.level >= 3 || (c.heat || 0) >= 55) ? 6 : -4;
    else if (c.statementTier === 'hard') delta += crisisCaseTruth(c) === 'ours' ? 2 : -2;
  }
  /* v2.40 营销放大或灭火：风波期间推广照跑，更多人盯着看、议论更热；
   * 暂停推广止损则慢慢凉；花钱灭火后三天持续降温。没做品牌活动
   * （abtest.brand 不存在）时这一截恒为 0，既有数值不变。 */
  delta += crisisMarketingHeatDelta(c, day);
  return delta;
}
/* 品牌推广现况（只读 abtest.brand，与 marketing 侧 brandCampaignRunning
 * 同口径：暂停中不算在跑；代言人已出事的曝光不算推广） */
function crisisBrandCampaignState(day) {
  try {
    var ab = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.abtest : null;
    var b = ab && ab.brand;
    if (!b) return null;
    if (typeof day !== 'number') day = crisisDay();
    function running(list, skipScandal) {
      return (Array.isArray(list) ? list : []).some(function (x) {
        return x && x.status === '进行中' && day >= x.startDay && day <= x.endDay &&
          !(skipScandal && x.scandal && !x.scandalResolved);
      });
    }
    return {
      paused: !!b.pausedAll,
      running: !b.pausedAll && (running(b.promos) || running(b.collabs) ||
        running(b.media) || running(b.endorsers, true)),
    };
  } catch (e) { return null; }
}
function crisisMarketingHeatDelta(c, day) {
  if (!c) return 0;
  var delta = 0;
  if (typeof c.mktDampenUntil === 'number' && day <= c.mktDampenUntil) {
    delta += CRISIS_PARAMS.mktDampenDaily;
  }
  var mkt = crisisBrandCampaignState(day);
  if (mkt) {
    if (mkt.running && (c.kind === '食安' || c.kind === '投诉发酵' || c.kind === '抹黑')) {
      delta += CRISIS_PARAMS.mktAmplifyHeat;
    } else if (mkt.paused) {
      delta += CRISIS_PARAMS.mktPausedHeat;
    }
  }
  return delta;
}
/* v2.40 代言人出事成案：营销侧判定出事后调用。锚营收最高的一家店，
 * 苗头先亮、闸门放行即成案（保护期/并发封顶照既有规则，不硬开）；
 * 成案后议论起点抬高，处置走既有四中心动作与声明三档。 */
function crisisBrandScandal(name, opts) {
  opts = opts || {};
  var stores = crisisStoreList().filter(function (s) { return s && s.id != null; })
    .sort(function (a, b) { return (+b.revenue || 0) - (+a.revenue || 0); });
  var storeId = opts.storeId != null ? opts.storeId : (stores.length ? stores[0].id : null);
  var omen = crisisRaiseOmen('投诉发酵', { storeId: storeId, sub: '代言人风波' });
  if (!omen) {
    var existing = crisisState().active.filter(function (x) {
      return x && x.state === '进行中' && x.sub === '代言人风波';
    })[0];
    return existing ? { caseId: existing.id, omenId: '' } : null;
  }
  omen.brandRef = name || '';
  var c = crisisOpenCase(omen.id);
  if (c) {
    c.brandRef = name || '';
    c.heat = Math.max(c.heat || 0, CRISIS_PARAMS.scandalHeat);
    crisisRecordHeat(c, crisisDay());
    crisisLog(crisisState(), crisisDay(),
      '代言人「' + (name || '') + '」出事，议论传开了，牌子跟着蒙尘', c.id);
    return { caseId: c.id, omenId: omen.id };
  }
  crisisLog(crisisState(), crisisDay(),
    '代言人「' + (name || '') + '」出事，先亮了苗头，议论在攒', omen.id);
  return { caseId: '', omenId: omen.id };
}
/* v2.40 灭火：营销侧已真扣钱后调用。议论当下降温、随后三天持续
 * 降温（crisisMarketingHeatDelta），媒体关系回暖，口碑小额回补走
 * crisisApplyImpulseDelta 同一本账（封顶不变，不另起账）。 */
function crisisMarketingDampen(caseId, tier) {
  var c = crisisFindCase(caseId);
  if (!c || c.state !== '进行中') return null;
  var key = tier === 'full' ? 'full' : 'brief';
  var day = crisisDay();
  c.heat = _crisisClamp((c.heat || 0) + CRISIS_PARAMS.mktDampenHeat[key], 0, CRISIS_PARAMS.heatMax);
  c.mktDampenUntil = day + CRISIS_PARAMS.mktDampenDays;
  c.mktDampenCount = (c.mktDampenCount || 0) + 1;
  crisisRecordHeat(c, day);
  crisisMediaRelationDelta(CRISIS_PARAMS.mktDampenRelation[key]);
  crisisApplyImpulseDelta(c, key === 'full'
    ? { office: 1, student: 1, family: 2, tourist: 1 }
    : { office: 0, student: 0, family: 1, tourist: 0 });
  crisisLog(crisisState(), day,
    (key === 'full' ? '开了说明会请媒体进后厨看' : '请媒体把整改说清楚了') +
    '，议论开始降温：' + (c.sub || c.kind), c.id);
  crisisFeed('媒体把整改说清楚了，' + ((crisisStoreById(c.storeId) || {}).name || '门店') +
    '这件事的议论在降温。', '经营');
  crisisBumpEmit('mktDampen', { id: c.id, tier: key });
  return { ok: true, caseId: c.id, heat: Math.round(c.heat), dampenUntil: c.mktDampenUntil };
}
/* 照现状推后三天（玩家提前干预的依据）：假定不再处置、级别不变 */
function crisisSentimentForecast(c, day) {
  var heat = c.heat || 0;
  var probe = { id: c.id, kind: c.kind, level: c.level, heat: heat, statementTier: c.statementTier, statementUntil: c.statementUntil, actions: c.actions || [], smearReal: c.smearReal, sub: c.sub, testDone: c.testDone, testResult: c.testResult, mktDampenUntil: c.mktDampenUntil };
  var out = [];
  for (var i = 1; i <= 3; i++) {
    probe.heat = heat;
    heat = _crisisClamp(heat + crisisHeatDailyDelta(probe, day + i, false), 0, CRISIS_PARAMS.heatMax);
    out.push({ day: day + i, heat: Math.round(heat), level: crisisSentimentLevel(heat) });
  }
  return out;
}
function crisisSentiment(c) {
  if (!c) return null;
  var day = crisisDay();
  var lv = crisisSentimentLevel(c.heat || 0);
  var scope = crisisSentimentScope(c);
  var fc = crisisSentimentForecast(c, day);
  var trend = fc[2].heat > (c.heat || 0) + 3 ? '照这样下去，议论还会更热' : fc[2].heat < (c.heat || 0) - 3 ? '议论在慢慢凉下来' : '议论大体稳住了';
  return {
    level: lv, label: CRISIS_SENTIMENT_LABEL[lv], heat: Math.round(c.heat || 0),
    curve: (c.heatCurve || []).slice(), forecast: fc, trend: trend,
    stores: scope.stores.map(function (s) { return s.name; }),
    segs: scope.segs.map(function (sg) { return CRISIS_SEG_NAME[sg]; }),
  };
}

/* —— 媒体关系 —— */
function crisisMediaRelation() {
  var st = crisisState();
  return _crisisClamp(Math.round(st.media.relation), 0, 100);
}
function crisisMediaRelationDelta(n) {
  var st = crisisState();
  st.media.relation = _crisisClamp(st.media.relation + n, 0, 100);
  return st.media.relation;
}
function crisisMediaRelationLabel() {
  var rel = crisisMediaRelation();
  return rel >= 65 ? '和本地媒体处得不错' : rel >= 45 ? '和本地媒体关系平平' : rel >= 30 ? '和本地媒体有点生疏' : '和本地媒体关系紧张';
}
/* 这件事到底是谁的问题（生成时已定性，处置只是揭晓）：ours 自家问题 /
 * theirs 对手抹黑 / notours 查过没问题。声明选档对不对、报道倾向都看它。 */
function crisisCaseTruth(c) {
  if (!c) return 'ours';
  if (c.kind === '抹黑') return c.smearReal ? 'theirs' : 'ours';
  if (c.kind === '食安' && c.sub === '批次污染' && c.testDone && c.testResult === '未检出') return 'notours';
  return 'ours';
}
/* 报道倾向：关系越好、处置越实在，报道越留情面；反噬与婉拒最伤 */
function crisisMediaTone(c, choice) {
  var score = crisisMediaRelation();
  if (c.statementTier === 'apology') score += 15;
  if (c.statementTier === 'hard') score += crisisCaseTruth(c) === 'ours' ? -15 : 10;
  if (crisisHasAct(c, 'compensate')) score += 10;
  if (c.backlash) score -= 25;
  if (choice === 'mediaTour') score += 10;
  if (choice === 'mediaDecline') score -= 20;
  return score >= 70 ? '正面' : score >= 45 ? '中性' : '负面';
}
/* 记者来访触发：事态已传开或议论够热时，本地媒体会上门；同一案子有间隔 */
function crisisMediaVisitStep(st, day) {
  st.active.forEach(function (c) {
    if (!c || c.state !== '进行中' || c.observing) return;
    if (c.mediaVisit && c.mediaVisit.state === '待答复') return;
    if (c.level < 3 && (c.heat || 0) < CRISIS_PARAMS.mediaVisitHeat) return;
    if (day - (c.lastMediaDay || -999) < CRISIS_PARAMS.mediaVisitCooldownDays) return;
    if (crisisSeedRand(day, 'media|' + c.id) >= CRISIS_PARAMS.mediaVisitChance) return;
    var outlets = CRISIS_PARAMS.mediaOutlets;
    var outlet = outlets[Math.floor(crisisSeedRand(0, 'outlet|' + c.id + '|' + day) * outlets.length) % outlets.length];
    c.mediaVisit = { state: '待答复', day: day, deadlineDay: day + CRISIS_PARAMS.mediaVisitWindowDays, outlet: outlet, choice: '', tone: '' };
    c.lastMediaDay = day;
    st.media.visits++;
    st.media.lastVisitDay = day;
    crisisLog(st, day, outlet + '的记者找上门来，想就「' + (c.sub || c.kind) + '」做个采访，' + CRISIS_PARAMS.mediaVisitWindowDays + ' 天内要答复', c.id);
    crisisFeed(outlet + '的记者想采访' + ((crisisStoreById(c.storeId) || {}).name || '门店') + '这件事，答不答应、怎么答，都得尽快拿主意。', '预警');
    crisisBumpEmit('mediaVisit', { id: c.id, outlet: outlet });
  });
}
/* 记者等不到答复：报道照发，关系也伤 */
function crisisMediaExpireStep(st, day) {
  st.active.forEach(function (c) {
    if (!c || c.state !== '进行中' || !c.mediaVisit || c.mediaVisit.state !== '待答复') return;
    if (day < c.mediaVisit.deadlineDay) return;
    c.mediaVisit.state = '已过期';
    c.mediaVisit.tone = '负面';
    crisisMediaRelationDelta(-5);
    c.heat = _crisisClamp(c.heat + 8, 0, CRISIS_PARAMS.heatMax);
    crisisLog(st, day, c.mediaVisit.outlet + '等不到答复，报道照发了，话说得不太好听：' + (c.sub || c.kind), c.id);
    crisisFeed(c.mediaVisit.outlet + '没等到我们的答复，报道已经发出来了。', '预警');
    crisisBumpEmit('mediaExpire', { id: c.id });
  });
}

/* —— 声明三档：算不算公开回应（低调冷处理在事态已传开时不算数） —— */
function crisisStatementCounts(c) {
  return (c.actions || []).some(function (x) {
    if (!x || x.actId !== 'statement') return false;
    if (x.tier === 'lowkey' && c.level >= 3) return false;
    return true;
  });
}
/* 客层冲击小额落账（媒体报道 / 声明选错档 / 对手散播用）：走 addImpulse，
 * 与矩阵冲击同一本账（impulseBy 累计、单层封顶 −12；回补最多把净冲击拉回 +2） */
function crisisApplyImpulseDelta(c, segMap) {
  if (!c || c.storeId == null) return;
  if (!c.impulseBy) c.impulseBy = {};
  CRISIS_SEGS.forEach(function (seg) {
    var delta = segMap[seg];
    if (!delta) return;
    var key = c.storeId + '|' + seg;
    var already = c.impulseBy[key] || 0;
    var total = _crisisClamp(already + delta, CRISIS_PARAMS.capPerStoreSeg, 2);
    var eff = Math.round((total - already) * 100) / 100;
    if (!eff) return;
    c.impulseBy[key] = total;
    var pendBefore = -1;
    try { pendBefore = ((GAME.state.customers && GAME.state.customers.pending) || []).length; } catch (e) {}
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers && typeof GAME.mut.customers.addImpulse === 'function') {
        GAME.mut.customers.addImpulse(c.storeId, seg, eff, CRISIS_PARAMS.segLag[seg], 'crisis');
      }
    } catch (e) {}
    if (pendBefore >= 0) {
      try {
        var pend = (GAME.state.customers && GAME.state.customers.pending) || [];
        var got = 0;
        for (var i = pendBefore; i < pend.length; i++) if (pend[i] && pend[i].storeId === c.storeId && pend[i].seg === seg) got += pend[i].delta;
        if (got) { if (!c.impulseActualBy) c.impulseActualBy = {}; c.impulseActualBy[key] = Math.round(((c.impulseActualBy[key] || 0) + got) * 100) / 100; }
      } catch (e) {}
    }
  });
}

/* —— 对手落井下石：危机期间趁机抢客 / 散播 / 挖角（只经竞争域写口） —— */
function crisisRivalMove(c, brand, kind, day) {
  var st = crisisState();
  var storeName = (crisisStoreById(c.storeId) || {}).name || '门店';
  var move = null;
  if (kind === 'promo') {
    var rs = null;
    try { if (GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.startPromo === 'function') rs = GAME.mut.rivals.startPromo(brand.id, { days: 4, kind: '限时活动' }); } catch (e) {}
    if (rs) move = { day: day, brandId: brand.id, kind: 'promo', text: brand.name + '趁这阵子议论，在附近门店推了限时活动，摆明了抢' + storeName + '的客人' };
  } else if (kind === 'poach') {
    var entry = null;
    try { if (GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.poachStart === 'function') entry = GAME.mut.rivals.poachStart(brand.id); } catch (e) {}
    if (entry) move = { day: day, brandId: brand.id, kind: 'poach', text: brand.name + '趁乱找上了我们的员工，开价挖人' };
  }
  if (!move) { /* 抢客/挖角没成（对手自有闸门），退到散播：花钱把议论再炒热 */
    var spend = Math.round(CRISIS_PARAMS.rivalSpreadCostMin + crisisSeedRand(day, 'spread|' + c.id + '|' + brand.id) * (CRISIS_PARAMS.rivalSpreadCostMax - CRISIS_PARAMS.rivalSpreadCostMin));
    var paid = false;
    try { if (GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.externalSpend === 'function') paid = GAME.mut.rivals.externalSpend(brand.id, spend, 'crisis-spread', brand.name + '趁机散播' + storeName + '的负面说法'); } catch (e) {}
    if (!paid) return null;
    var softened = crisisMediaRelation() >= 65; /* 与媒体关系好，散播的话有人帮着澄清 */
    c.heat = _crisisClamp(c.heat + (softened ? 6 : 12), 0, CRISIS_PARAMS.heatMax);
    if (!softened) crisisApplyImpulseDelta(c, { student: -1, tourist: -1 });
    move = { day: day, brandId: brand.id, kind: 'spread', spend: spend, text: brand.name + '花了 ' + crisisMoney(spend) + ' 趁机散播' + storeName + '的负面说法，议论又热了' };
  }
  if (!Array.isArray(c.rivalMoves)) c.rivalMoves = [];
  c.rivalMoves.push(move);
  c.lastRivalMoveDay = day;
  crisisLog(st, day, '对手落井下石：' + move.text, c.id);
  crisisFeed(move.text + '。', '预警');
  crisisBumpEmit('rivalPile', { id: c.id, brandId: brand.id, kind: move.kind });
  return move;
}
function crisisRivalPileStep(st, day) {
  var brands = crisisRivalBrands().filter(function (b) { return b && (b.aggr || 0) >= CRISIS_PARAMS.rivalPileAggrMin && (b.cash || 0) >= CRISIS_PARAMS.rivalSpreadCostMin; })
    .sort(function (a, b) { return (b.aggr || 0) - (a.aggr || 0); });
  if (!brands.length) return;
  st.active.forEach(function (c) {
    if (!c || c.state !== '进行中' || c.observing || c.level < 2) return;
    if ((c.rivalMoves || []).length >= CRISIS_PARAMS.rivalPileMaxMoves) return;
    if (day - (c.lastRivalMoveDay || -999) < CRISIS_PARAMS.rivalPileCooldownDays) return;
    var chance = CRISIS_PARAMS.rivalPileChance * (c.level >= 3 ? 1.6 : 1) * ((c.heat || 0) >= 65 ? 1.4 : 1);
    if (c.statementTier === 'apology' && crisisHasAct(c, 'compensate')) chance *= 0.5; /* 处置得实在，对手无从下手 */
    for (var i = 0; i < brands.length; i++) {
      var b = brands[i];
      if (c.kind === '抹黑' && b.id === c.rivalBrandId) continue; /* 抹黑的正主已经在出手，不重复叠 */
      if (crisisSeedRand(day, 'pile|' + c.id + '|' + b.id) >= chance) continue;
      var kinds = ['promo', 'spread', 'poach'];
      var kind = kinds[Math.floor(crisisSeedRand(day, 'pileKind|' + c.id + '|' + b.id) * kinds.length) % kinds.length];
      if (crisisRivalMove(c, b, kind, day)) return; /* 一天至多一家落井下石 */
    }
  });
}

/* ================= 日推进（稿 §9）：权重判定 → 苗头；窗口到期 → 升级 ================= */
function crisisSignalAlive(omen, day) {
  /* v2.5 修复 · 批次分支：批次污染苗头的信号存续只看台账——该 sourceRef 批次
   * 仍在 kitchenBadBatch() 里（检验不合格且未处置），信号就在，窗口到期即成案，
   * 不因无通用食安信号而自消；批次已封存 / qa 回写合格 / 已销毁用完，信号消，
   * 苗头按苗头期封存即消解的口径自行消解。放通用食安分支之前，且不依赖门店。 */
  if (omen.kind === '食安' && omen.sub === '批次污染' && omen.sourceRef) {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenBadBatch === 'function') {
        var _bad = GAME.sel.kitchenBadBatch() || [];
        return _bad.some(function (b) { return b && b.id === omen.sourceRef; });
      }
    } catch (e) {}
    return false;
  }
  var store = crisisStoreById(omen.storeId);
  if (!store) return false;
  var w = crisisSignalWeights(store, day);
  if (omen.kind === '食安') return w['食安'] >= 0.2 || w._detail.hygieneN >= CRISIS_PARAMS.hygieneComplaintCount;
  if (omen.kind === '投诉发酵') return w._detail.complaintN >= CRISIS_PARAMS.complaintOpenCount;
  if (omen.kind === '劳资') return w._detail.laborRatio >= CRISIS_PARAMS.laborRatioOpen;
  /* v2.5 · 监管分支：信号存续只看该 sub 的触发源是否还在（基线 0.01 不算信号，
   * 否则苗头永不自消）：环保/打假看未处理投诉是否仍 ≥ 阈值；市监看公示/纳税
   * 信号是否仍在；消防看验收是否仍临近或食安 3 级联动是否仍在。 */
  if (omen.kind === '监管') {
    var reg = (w._detail && w._detail.reg) || null;
    if (!reg) return false;
    if (omen.sub === '环保油烟') return reg.envN >= CRISIS_PARAMS.regComplaintThreshold;
    if (omen.sub === '职业打假') return reg.fakeN >= CRISIS_PARAMS.regComplaintThreshold;
    if (omen.sub === '市监突击检查') return !!(reg.hasFoodPub || reg.foodL3 || reg.taxD);
    if (omen.sub === '消防检查') return !!(reg.fireNear || reg.foodL3);
    return reg.market > CRISIS_PARAMS.baseWeight['监管'] || reg.fire > CRISIS_PARAMS.baseWeight['监管'];
  }
  if (omen.kind === '抹黑') return true; // 二期 · 水军不是店里的问题，不会自己好转；到期未处理即成案
  return false;
}
function crisisDayStep(st, day) {
  var P = CRISIS_PARAMS;
  /* ① 苗头到期：信号还在且闸门放行 → 成案；闸门拦住 → 顺延一天再判；信号已消 → 苗头自行消解 */
  st.omens.slice().forEach(function (o) {
    if (o.resolved || day < o.deadlineDay) return;
    if (!crisisSignalAlive(o, day)) { crisisResolveOmen(o, day, '情况已好转'); return; }
    var c = crisisOpenCase(o.id);
    if (!c) o.deadlineDay = day + 1;
  });
  /* ② 进行中：观察期满结案；窗口到期未达标升级（闸门拦住顺延一天，不跳窗不硬升） */
  st.active.slice().forEach(function (c) {
    if (c.state !== '进行中') return;
    /* v2.2 追责线：调查立项满 2 天出结论（结论种子已预定，这里只是揭晓） */
    if (!c.findingReady && typeof c.investigationDay === 'number' && c.investigationDay >= 0 && day >= c.investigationDay + CRISIS_PARAMS.investigationDays) {
      c.findingReady = true;
      c.findingReadyDay = day;
      crisisLog(st, day, '查清楚了：' + (c.finding || '') + ' · ' + (c.sub || c.kind), c.id);
      crisisFeed('调查有了结论：' + ((crisisStoreById(c.storeId) || {}).name || '门店') + '的「' + (c.sub || c.kind) + '」是' + (c.finding || '') + '，可以追究责任了。', '经营');
      crisisBumpEmit('finding', { id: c.id, finding: c.finding });
      crisisCheckStatementBacklash(c, day); // 二期 · 声明与结论矛盾时反噬（热度 +20、冲击加倍）
    }
    if (c.observing && c.level === 1) {
      crisisRecordHeat(c, day); /* v2.28：观察期议论走势照记，议论本身不再升温 */
      if (day >= c.deadlineDay) crisisClose(c.id, '已平息');
      return;
    }
    /* v2.5 · 打假应诉等待期：期内案件不升级（窗口顺延到 litigateUntil）；期满按种子判定胜负 */
    if (c.kind === '监管' && c.sub === '职业打假' && c.litigateUntil && !c.litigateResolved) {
      if (day >= c.litigateUntil) {
        if (c.level >= 2 && !c.observing) crisisLitigateSettle(c, day);
        if (c.state !== '进行中') return;
      } else {
        if (typeof c.deadlineDay === 'number' && c.deadlineDay < c.litigateUntil) c.deadlineDay = c.litigateUntil;
      }
    }
    /* v2.5 · 批次检出隐瞒规则（稿 §6.4）：检出后未在当日发声明或封存，次日日界直接升 4 级 */
    if (c.kind === '食安' && c.sub === '批次污染' && c.testDone && c.testResult === '检出' && !c.batchSealed && !c.concealEscalated && typeof c.testDay === 'number' && day > c.testDay) {
      var _stated = (c.actions || []).some(function (x) { return x && x.actId === 'statement' && x.tier !== 'lowkey' && typeof x.day === 'number' && x.day <= c.testDay; }); // v2.28：冷处理不算公开检出结果
      if (!_stated) {
        c.concealEscalated = true;
        while (c.level < 4 && c.state === '进行中') { var _up2 = crisisEscalate(c.id); if (!_up2) break; }
        if (c.level >= 4) crisisLog(st, day, '检出结果没及时公开，主管部门直接介入了：' + (c.sub || c.kind), c.id);
        else if (c.state === '进行中') c.deadlineDay = day + 1; // 保护期/频率闸门拦住：留在本级，明日再判
        if (c.state !== '进行中') return;
      }
    }
    var actedToday = c.actions.some(function (x) { return x.day === day; });
    /* v2.28：议论涨落按舆情监测口径（声明档位/媒体关系/发酵程度共同作用） */
    c.heat = _crisisClamp(c.heat + crisisHeatDailyDelta(c, day, actedToday), 0, P.heatMax);
    if (day >= c.deadlineDay) {
      if (crisisComboMet(c) && crisisQualityMet(c)) { crisisTryResolve(c, day); crisisRecordHeat(c, day); return; }
      var up = crisisEscalate(c.id);
      if (!up && c.state === '进行中') c.deadlineDay = day + 1; // 保护期/频率闸门：留在本级，明日再判
    }
    crisisRecordHeat(c, day); /* v2.28：逐日议论落点 */
  });
  /* ②·五 v2.28 深水区日推进：记者过期答复 → 对手落井下石 → 记者来访触发 */
  crisisMediaExpireStep(st, day);
  crisisRivalPileStep(st, day);
  crisisMediaVisitStep(st, day);
  /* ③ 信号现算 → 新苗头（种子确定性：按 日 + 事件 id 判定） */
  var list = crisisStoreList();
  var laborTarget = null, laborWorst = -1;
  list.forEach(function (s) { var w = crisisSignalWeights(s, day); if (w['劳资'] > laborWorst) { laborWorst = w['劳资']; laborTarget = s; } });
  list.forEach(function (s) {
    if (!s || s.id == null) return;
    var w = crisisSignalWeights(s, day);
    if (w['食安'] > 0 && crisisSeedRand(day, '食安|' + s.id) < w['食安']) {
      crisisRaiseOmen('食安', { storeId: s.id, sub: w._detail.hygieneN >= P.hygieneComplaintCount ? '吃出异物' : (s.health < 65 ? '后厨卫生被拍' : '食材过期') });
    }
    if (w['投诉发酵'] > 0 && crisisSeedRand(day, '投诉发酵|' + s.id) < w['投诉发酵']) {
      crisisRaiseOmen('投诉发酵', { storeId: s.id, sub: '投诉攒积发酵' });
    }
    /* v2.5 · 监管苗头分支：sub 按当日最高权重定（市监/消防/环保/打假，见 crisisPickRegSub） */
    if (w['监管'] > 0 && crisisSeedRand(day, '监管|' + s.id) < w['监管']) {
      var regSub = crisisPickRegSub(w._detail.reg);
      if (regSub) crisisRaiseOmen('监管', { storeId: s.id, sub: regSub });
    }
  });
  /* 劳资是全员信号：只锚风险最高的一家店亮一条，不逐店刷屏 */
  if (laborTarget && laborWorst > 0 && crisisSeedRand(day, '劳资|' + laborTarget.id) < laborWorst) {
    crisisRaiseOmen('劳资', { storeId: laborTarget.id, sub: crisisLaborRatio().arrears ? '欠薪传闻' : '员工维权爆料' });
  }
  /* ④ 二期 · 对手抹黑触发（稿 §3.4，见 crisisSmearStep） */
  crisisSmearStep(st, day);
  /* ⑤ v2.5 · 批次污染触发（CRISIS §3.1）：kitchenBadBatch() 非空 → 按「日 + 批次 id」
   * 种子判定亮苗头（kind='食安'，sub='批次污染'，sourceRef=批次 id，苗头挂 XRISK 食安类）。
   * 同一 LOT 只成案一次：已有同 sourceRef 进行中案、未消解苗头，或 30 天内已结案
   * 同批次案，不再触发。亮苗头概率取 1（确定性触发）：规格未给定批次污染亮苗头
   * 概率，种子判定只用于去重与确定性，不另掷概率（见实现笔记）。 */
  var badBatches = [];
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenBadBatch === 'function') badBatches = GAME.sel.kitchenBadBatch() || [];
  } catch (e) { badBatches = []; }
  badBatches.forEach(function (b) {
    var bid = b && (b.id || b.batchId);
    if (!bid) return;
    if (st.active.some(function (x) { return x.sourceRef === bid && x.state === '进行中'; })) return;
    if (st.omens.some(function (o) { return !o.resolved && o.sourceRef === bid; })) return;
    if (st.active.some(function (x) { return x.sourceRef === bid && x.state !== '进行中' && typeof x.closedDay === 'number' && (day - x.closedDay) <= 30; })) return;
    var trace = null;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenBatchTrace === 'function') trace = GAME.sel.kitchenBatchTrace(bid);
    } catch (e) { trace = null; }
    var storeId = (trace && trace.stores && trace.stores[0]) ? trace.stores[0].storeId : (b.storeId || null);
    crisisRaiseOmen('食安', { storeId: storeId, sub: '批次污染', sourceRef: bid });
  });
}
function crisisDayTick(day) {
  if (typeof day !== 'number') day = crisisDay();
  var st = crisisState();
  if (day <= st._day) return st;
  var from = st._day;
  st._day = day;
  for (var d = from + 1; d <= day; d++) crisisDayStep(st, d);
  crisisBumpEmit('day', { day: day });
  return st;
}

/* ================= 派生读口（稿 §2.2 sel） ================= */
function crisisActive() { return crisisState().active.filter(function (c) { return c.state === '进行中'; }); }
function crisisLevel(id) { var c = crisisFindCase(id); return c ? c.level : 0; }
function crisisOmenCount(kind) {
  return crisisState().omens.filter(function (o) { return !o.resolved && (!kind || o.kind === kind); }).length;
}
/* XRISK 汇总读口：未消解苗头 + 进行中危机的预警条目（形状同 XWARN） */
function crisisXriskEntries() {
  var st = crisisState();
  var out = [];
  st.omens.forEach(function (o) { if (!o.resolved) out.push(crisisWarnEntry(o, false)); });
  st.active.forEach(function (c) { if (c.state === '进行中') out.push(crisisWarnEntry(c, true)); });
  return out;
}

/* ================= 界面渲染（稿 §12；只写店里的事，不写内部计量） ================= */
function crisisDaysLeft(x, day) { return Math.max(0, (x.deadlineDay || day) - day); }
function crisisCaseTitle(c) {
  var s = crisisStoreById(c.storeId);
  return ((s && s.name) || '门店') + ' · ' + (c.sub || c.kind);
}
/* 四中心工作台「待处置」条目数据口：按中心给出该中心可用的动作 */
var CRISIS_CENTER_AUD = { brand: 'brand', legal: 'legal', service: 'service', audit: 'audit', qa: 'qa' };
function crisisCenterItems(center) {
  var day = crisisDay();
  var items = [];
  crisisActive().forEach(function (c) {
    var acts = Object.keys(CRISIS_ACTIONS).filter(function (id) {
      var a = CRISIS_ACTIONS[id];
      if (a.center !== center) return false;
      if (id === 'revisit') return false; // 进行中不推复访（稿 §6.1 禁用条件）
      if (!crisisActAvailable(c, id)) return false; // 二期 · 反制链只给当前可做的动作
      return !crisisHasAct(c, id) || id === 'compensate' || id === 'rectify';
    }).flatMap(function (id) {
      /* v2.28：声明在工作台直接给三档选择，不藏进详情 */
      if (id === 'statement') return Object.keys(CRISIS_STATEMENT_TIERS).map(function (tier) {
        return { actId: 'statement', tier: tier, label: '声明·' + CRISIS_STATEMENT_TIERS[tier].label, cost: CRISIS_STATEMENT_TIERS[tier].cost };
      });
      return [{ actId: id, label: CRISIS_ACTIONS[id].label, cost: crisisActCost(id, c, {}) }];
    });
    items.push({ caseId: c.id, title: crisisCaseTitle(c), levelLabel: CRISIS_LEVEL_LABEL[c.level], daysLeft: crisisDaysLeft(c, day), actions: acts, closedUntil: c.closureUntil || 0 });
  });
  crisisState().omens.forEach(function (o) {
    if (o.resolved) return;
    var acts = CRISIS_PREVENT_ACTS.filter(function (id) {
      if (o.kind === '抹黑' && id !== 'backlogClear') return false; // 二期 · 抹黑苗头只有清投诉能试
      return CRISIS_ACTIONS[id].center === center || (center === 'service' && id === 'backlogClear');
    })
      .map(function (id) { return { actId: id, label: CRISIS_ACTIONS[id].label, cost: CRISIS_ACTIONS[id].cost || 0 }; });
    /* v2.5：批次污染苗头在质量安全中心给「封存批次」入口（苗头期封存即消解） */
    if (o.kind === '食安' && o.sub === '批次污染' && center === 'qa') acts.push({ actId: 'batchSeal', label: CRISIS_ACTIONS.batchSeal.label, cost: 0 });
    if (!acts.length) return;
    var s = crisisStoreById(o.storeId);
    items.push({ omenId: o.id, title: ((s && s.name) || '门店') + ' · ' + (o.sub || o.kind) + ' 有苗头', levelLabel: '苗头', daysLeft: crisisDaysLeft(o, day), actions: acts, closedUntil: 0 });
  });
  return items;
}
function crisisWorkbenchHTML(center) {
  var items = crisisCenterItems(center);
  if (!items.length) return '<div style="font-size:12.5px;color:var(--mut);padding:8px 0">眼下没有需要处理的事，店里一切平稳。</div>';
  return items.map(function (it) {
    return '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">' + it.levelLabel + '</span><span>' + it.title + '</span>' +
      '<span style="color:var(--mut);font-weight:600">还剩 ' + it.daysLeft + ' 天</span>' +
      (it.closedUntil ? '<span class="pill">整顿中</span>' : '') +
      '<span style="margin-left:auto"><button class="actBtn" data-crisis-detail="' + (it.caseId || it.omenId) + '">看看详情</button>' + it.actions.map(function (a) {
        return '<button class="actBtn" data-crisis-act="' + a.actId + '" data-crisis-target="' + (it.caseId || it.omenId) + '"' + (a.tier ? ' data-crisis-tier="' + a.tier + '"' : '') + ' style="margin-left:6px">' + a.label + (a.cost ? ' ' + crisisMoney(a.cost) : '') + '</button>';
      }).join('') + '</span></div></div>';
  }).join('');
}
function crisisBindWorkbench(el, rerender) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  el.querySelectorAll('[data-crisis-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = crisisAct(b.dataset.crisisTarget, b.dataset.crisisAct, b.dataset.crisisTier ? { tier: b.dataset.crisisTier } : {});
      try { if (typeof toastMsg === 'function') toastMsg(r.ok ? '✔ 已处理。' : (r.reason || '没能处理')); } catch (e) {}
      if (typeof rerender === 'function') rerender();
    });
  });
  /* v2.2：详情按钮在同一容器内切到处置详情，返回回到工作台条目 */
  el.querySelectorAll('[data-crisis-detail]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.crisisDetail;
      var draw = function () { el.innerHTML = crisisDetailHTML(id); crisisBindDetail(el, draw, rerender); };
      draw();
    });
  });
}
/* 门店详情危机状态条数据口（稿 §12） */
function crisisStoreBar(storeId) {
  var day = crisisDay();
  var st = crisisState();
  var c = null;
  st.active.forEach(function (x) { if (x.storeId === storeId && x.state === '进行中') c = x; });
  if (c) return { active: true, text: (c.sub || c.kind) + ' · ' + CRISIS_LEVEL_LABEL[c.level] + ' · 还剩 ' + crisisDaysLeft(c, day) + ' 天', closedUntil: c.closureUntil || 0, caseId: c.id };
  var o = null;
  st.omens.forEach(function (x) { if (x.storeId === storeId && !x.resolved) o = x; });
  if (o) return { active: false, omen: true, text: (o.sub || o.kind) + ' 有苗头 · 还剩 ' + crisisDaysLeft(o, day) + ' 天', omenId: o.id };
  var risk = crisisStoreRisk(storeId);
  return { active: false, omen: false, text: risk.level === '低' ? '' : '这家店最近要多留意：' + risk.facts.join('；'), riskLevel: risk.level };
}
function crisisStoreBarHTML(storeId) {
  var bar = crisisStoreBar(storeId);
  if (!bar.text) return '';
  return '<div class="glass" style="padding:8px 12px;margin:8px 0;font-size:12.5px"><span class="pill warn">' + (bar.active ? CRISIS_LEVEL_LABEL[crisisLevel(bar.caseId)] : bar.omen ? '苗头' : '留意') + '</span> ' + bar.text + (bar.closedUntil ? ' · 正在停业整顿' : '') + ((bar.caseId || bar.omenId) ? ' <button class="actBtn" data-crisis-detail="' + (bar.caseId || bar.omenId) + '" style="margin-left:8px">去处理</button>' : '') + '</div>';
}

/* ================= v2.2 处置详情入口（统一入口：一条危机全貌 + 平时总览 + 顶栏提示） =================
 * 文案红线同稿 §12：只写店里出了什么事、还剩几天、要花多少钱、谁在处理；
 * 不出现热度数值、权重、系数、质量分等实现表述。 */

/* 还差什么才能把事态压回去（按级最低动作组合，稿 §6.4）：返回游戏语言的缺口清单 */
function crisisMissingActs(c) {
  var missing = [];
  if (!c || c.state !== '进行中') return missing;
  /* v2.5 · 监管 / 批次污染缺口（游戏语言：还差哪几件实事） */
  if (c.kind === '监管') {
    if (c.level === 2) {
      if (!c.fakeSettled) {
        if (!crisisStatementCounts(c) && !crisisHasAct(c, 'lawyerLetter') && !crisisHasAct(c, 'fakeSettle') && !crisisHasAct(c, 'fakeLitigate')) missing.push('发一份公开声明，或发律师函，或跟打假人了结');
        if (!crisisHasAct(c, 'regulatorComm')) missing.push('跟主管部门沟通并报备整改');
      }
    } else if (c.level === 3) {
      if (!crisisStatementCounts(c)) missing.push('发一份公开声明');
      if (!crisisHasAct(c, 'investigation')) missing.push('立项内部调查');
      if (!crisisHasAct(c, 'regulatorComm')) missing.push('跟主管部门沟通并报备整改');
    } else if (c.level === 4) {
      if (!crisisHasAct(c, 'regulatorComm')) missing.push('跟主管部门沟通并报备整改');
      if (!crisisHasAct(c, 'rectify')) missing.push('按整改单逐项整改');
      if (c.hasSuit && !crisisHasAct(c, 'lawsuitSettle')) missing.push('应诉或和解');
    }
    if (!missing.length && !crisisQualityMet(c)) missing.push('还得多做几件实事，光说不够');
    return missing;
  }
  if (c.kind === '食安' && c.sub === '批次污染') {
    if (c.level === 2) {
      if (!c.batchSealed && !(crisisStatementCounts(c) && crisisHasAct(c, 'thirdTest'))) missing.push('把有问题的那批货封存起来，或先发声明并做第三方检测');
    } else if (c.level === 3) {
      if (!crisisStatementCounts(c)) missing.push('发一份公开声明');
      if (!crisisHasAct(c, 'investigation')) missing.push('立项内部调查');
      if (!c.batchSealed) missing.push('把有问题的那批货封存起来');
      if (!c.recallDone) missing.push('发起召回，把涉事的货都收回来');
    } else if (c.level === 4) {
      if (!crisisHasAct(c, 'regulatorComm')) missing.push('跟主管部门沟通并报备整改');
      if (!crisisHasAct(c, 'rectify')) missing.push('按整改单逐项整改');
      if (c.hasSuit && !crisisHasAct(c, 'lawsuitSettle')) missing.push('应诉或和解');
      if (!c.recallDone) missing.push('发起召回，把涉事的货都收回来');
    }
    if (!missing.length && !crisisQualityMet(c)) missing.push('还得多做几件实事，光说不够');
    return missing;
  }
  if (c.level === 2) {
    if (!crisisHasAct(c, 'compensate')) missing.push('安抚涉事顾客');
    if (!crisisStatementCounts(c) && !crisisHasAct(c, 'verify')) missing.push('发一份公开声明，或先把差评核查一遍');
  } else if (c.level === 3) {
    if (!crisisStatementCounts(c)) missing.push('发一份公开声明');
    if (!crisisHasAct(c, 'investigation')) missing.push('立项内部调查');
    if (!crisisHasAct(c, 'compensate')) missing.push('安抚涉事顾客');
  } else if (c.level === 4) {
    if (!crisisHasAct(c, 'regulatorComm')) missing.push('跟主管部门沟通并报备整改');
    if (!crisisHasAct(c, 'rectify')) missing.push('按整改单逐项整改');
    if (c.hasSuit && !crisisHasAct(c, 'lawsuitSettle')) missing.push('应诉或和解');
  }
  if (!missing.length && !crisisQualityMet(c)) missing.push('还得多做几件实事，光说不够');
  return missing;
}
/* 这条危机到现在一共花了多少钱（处置花费 + 已缴罚款） */
function crisisSpent(c) {
  if (!c) return 0;
  var s = 0;
  (c.actions || []).forEach(function (x) { s += (x && x.cost) || 0; });
  if (c.finePaid) s += c.fineAmount || 0;
  return s;
}
/* 结案小结数据（v2.2 有后果·看得见）：罚款 + 处置花费 + 分客层口碑冲击汇总。
 * 冲击取宽容垫后的实际落账值 impulseActualBy（与 customers pending 逐条对得上）；
 * 老档无此字段时回退读 impulseBy 矩阵原值。 */
function crisisOutcome(c) {
  if (!c) return null;
  if (c.outcome) return c.outcome;
  var imp = { office: 0, student: 0, family: 0, tourist: 0 };
  var linked = false;
  var by = (c.impulseActualBy && Object.keys(c.impulseActualBy).length) ? c.impulseActualBy : (c.impulseBy || {});
  Object.keys(by).forEach(function (k) {
    var parts = k.split('|');
    if (parts.length !== 2) return;
    if (+parts[0] === c.storeId) { if (imp[parts[1]] != null) imp[parts[1]] += by[k]; }
    else linked = true;
  });
  var worstSeg = 'office', worst = 0;
  CRISIS_SEGS.forEach(function (sg) { if (imp[sg] < worst) { worst = imp[sg]; worstSeg = sg; } });
  return {
    state: c.state, fine: c.fineAmount || 0, spent: crisisSpent(c),
    days: ((typeof c.closedDay === 'number' ? c.closedDay : crisisDay()) - (c.startDay || 0)),
    maxLevel: c.maxLevel || c.level || 2, impulse: imp, worstSeg: worstSeg, worstVal: Math.round(worst * 100) / 100, linked: linked,
  };
}
function crisisOutcomeHTML(caseId) {
  var c = crisisFindCase(caseId);
  if (!c) return '';
  var oc = crisisOutcome(c);
  var h = '<div style="font-size:12.5px;margin-top:6px">' + c.state + '，用了 ' + oc.days + ' 天，一共花了 ' + crisisMoney(oc.spent) + (oc.fine ? '（其中罚款 ' + crisisMoney(oc.fine) + '）' : '') + '。</div>';
  var segs = CRISIS_SEGS.filter(function (sg) { return oc.impulse[sg] !== 0; }).sort(function (a, b) { return oc.impulse[a] - oc.impulse[b]; });
  if (segs.length) {
    /* v2.6 · 口碑冲击只叙事不贴分：≤-5 明显少了、<0 少了一些、>0 反而多了（矩阵单级 -1…-10，累计封顶 -12）；segs 已按冲击从重到轻排，受影响最大的客层列在最前。 */
    h += '<div style="font-size:12.5px;margin-top:4px">客人那边的反响：' + segs.map(function (sg) { var v = oc.impulse[sg]; return CRISIS_SEG_NAME[sg] + (v <= -5 ? '明显少了' : v < 0 ? '少了一些' : '反而多了'); }).join('、') + '。' + (oc.linked ? '同城其他店也受了些影响。' : '') + '</div>';
  } else {
    h += '<div style="font-size:12.5px;margin-top:4px">客人那边没留下什么坏印象。</div>';
  }
  return h;
}
/* 详情页可做的动作（全中心，不分工作台）：排除苗头期预防动作与平息后复访 */
var CRISIS_DETAIL_EXCLUDE = ['qaInspect', 'diagnosis', 'batchDispose', 'staffTalk', 'revisit'];
function crisisDetailActs(c) {
  return Object.keys(CRISIS_ACTIONS).filter(function (id) {
    if (CRISIS_DETAIL_EXCLUDE.indexOf(id) >= 0) return false;
    if (!crisisActAvailable(c, id)) return false; // 二期 · 反制链只给当前可做的动作
    if (crisisHasAct(c, id) && id !== 'compensate' && id !== 'rectify') return false; // 做过的隐藏（赔偿与整改可重复）
    return true;
  }).flatMap(function (id) {
    var a = CRISIS_ACTIONS[id];
    if (id === 'holdAccountable' && !c.findingReady) return []; // 结论未出时不给按钮，调查行另作提示
    /* v2.28：声明三档并排给选，每档一句话说清代价与风险（游戏世界说法） */
    if (id === 'statement') return Object.keys(CRISIS_STATEMENT_TIERS).map(function (tier) {
      var t = CRISIS_STATEMENT_TIERS[tier];
      return { actId: 'statement', tier: tier, label: '声明·' + t.label, cost: t.cost, disabled: '', hint: '（' + t.hint + '）' };
    });
    var label = id === 'holdAccountable' ? crisisAccountabilityLabel(c) : a.label;
    var disabled = '', hint = '';
    if (id === 'mediaMeeting' && !crisisStatementCounts(c)) { disabled = ' disabled'; hint = '（先发公开声明）'; }
    return [{ actId: id, label: label, cost: crisisActCost(id, c, {}), disabled: disabled, hint: hint }];
  });
}
/* 一条危机/苗头的全貌（统一处置详情入口）：出了什么事、还剩几天、已做了什么、
 * 还差什么、已花多少钱；已结案的给结案小结。宿主挂点见 SPLICE P8–P11。 */
function crisisDetailHTML(targetId) {
  var day = crisisDay();
  var omen = crisisFindOmen(targetId);
  var c = omen ? null : crisisFindCase(targetId);
  if (!omen && !c) return '<div style="font-size:12.5px;color:var(--mut);padding:8px 0">这条已经处理完了，看看最近的记录吧。</div>';
  var h = '';
  if (omen) {
    var s = crisisStoreById(omen.storeId);
    if (omen.resolved) return '<div class="revCard glass" style="margin-bottom:8px"><div style="font-size:12.5px">这条苗头已经处理完了（' + (omen.resolvedHow || '') + '）。</div><div style="margin-top:8px"><button class="actBtn" data-crisis-back>返回</button></div></div>';
    h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">苗头</span><span>' + ((s && s.name) || '门店') + ' · ' + (omen.sub || omen.kind) + '</span><span style="color:var(--mut);font-weight:600">还剩 ' + crisisDaysLeft(omen, day) + ' 天</span></div>';
    if (omen.kind === '抹黑') {
      h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">这批差评来得蹊跷：' + (omen.smearClues || '') + '先把投诉清一遍，看看是不是真有问题；清不下去就等它传开再核查。</div>';
      h += '<div style="margin-top:8px"><button class="actBtn" data-crisis-act="backlogClear" data-crisis-target="' + omen.id + '" style="margin:0 6px 6px 0">投诉积压清零专项 ' + crisisMoney(CRISIS_ACTIONS.backlogClear.cost) + '</button></div>';
    } else {
      h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">苗头还在店里，没传开。现在处理，花小钱就能按下去；拖过这几天，就会传开。</div>';
      h += '<div style="margin-top:8px">' + CRISIS_PREVENT_ACTS.map(function (id) {
        var a = CRISIS_ACTIONS[id];
        return '<button class="actBtn" data-crisis-act="' + id + '" data-crisis-target="' + omen.id + '" style="margin:0 6px 6px 0">' + a.label + (a.cost ? ' ' + crisisMoney(a.cost) : '') + '</button>';
      }).join('') + (omen.sub === '批次污染' ? '<button class="actBtn" data-crisis-act="batchSeal" data-crisis-target="' + omen.id + '" style="margin:0 6px 6px 0">封存批次</button>' : '') + '</div>';
    }
    h += '<div style="margin-top:8px"><button class="actBtn" data-crisis-back>返回</button></div></div>';
    return h;
  }
  var s2 = crisisStoreById(c.storeId);
  var closed = c.state !== '进行中';
  h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">' + CRISIS_LEVEL_LABEL[c.level] + '</span><span>' + crisisCaseTitle(c) + '</span>' +
    (closed ? '<span style="color:var(--mut);font-weight:600">' + c.state + '</span>' : '<span style="color:var(--mut);font-weight:600">还剩 ' + crisisDaysLeft(c, day) + ' 天</span>') +
    (c.closureUntil ? '<span class="pill">整顿中</span>' : '') + '</div>';
  if (!closed) {
    if (c.actions.length) {
      h += '<div style="font-size:12.5px;margin-top:6px">已经做了：' + c.actions.map(function (x) {
        var a = CRISIS_ACTIONS[x.actId];
        var label = x.actId === 'holdAccountable' ? crisisAccountabilityLabel(c) : x.actId === 'statement' && x.tier && CRISIS_STATEMENT_TIERS[x.tier] ? '声明·' + CRISIS_STATEMENT_TIERS[x.tier].label : (a ? a.label : x.actId);
        return label + (x.cost ? ' ' + crisisMoney(x.cost) : '');
      }).join('、') + '。</div>';
    } else {
      h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">还没动手，越拖越难收拾。</div>';
    }
    if (crisisHasAct(c, 'investigation')) {
      if (c.findingReady) h += '<div style="font-size:12.5px;margin-top:6px">查清楚了：' + (c.finding || '') + '。</div>';
      else h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">内部调查进行中，' + Math.max(0, (c.investigationDay + CRISIS_PARAMS.investigationDays) - day) + ' 天后出结论，出了结论才能追究责任。</div>';
    }
    /* 二期 · 抹黑案核查状态与反制链进度（只写店里出了什么事，不写内部计量） */
    if (c.kind === '抹黑') {
      if (c.verifyDone) {
        if (c.verifiedSmear) {
          var _prog = [];
          if (c.notarized) _prog.push('证据已固定');
          if (crisisHasAct(c, 'lawyerLetter')) _prog.push('律师函已发');
          if (c.takedownDone) _prog.push('平台已下架');
          if (c.claimDone) _prog.push('已向对手索赔 ' + crisisMoney(c.claimAmount || 0));
          h += '<div style="font-size:12.5px;margin-top:6px">核查确认：这些差评是对手雇的水军。' + (_prog.length ? _prog.join('、') + '。' : '接下来：先把证据固定下来，再让律师出面，随后请平台把差评撤下来，最后向对手要个说法。') + '</div>';
        } else {
          h += '<div style="font-size:12.5px;margin-top:6px">核查确认：这些是真实顾客的差评，不是水军。反制这条路走不通，按常规办法处理。</div>';
        }
      } else {
        h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">客服的初步发现：' + (c.smearClues || '') + '核查一下就知道是不是水军。</div>';
      }
    }
    if (c.backlash) h += '<div style="font-size:12.5px;margin-top:6px">之前那份声明和查出来的情况对不上，议论又热起来了。</div>';
    /* v2.28 · 舆情监测：议论档位 + 最近走势（柱子越高议论越热，不贴数值）+ 波及门店/客层 + 照现状的走向 */
    var _sent = crisisSentiment(c);
    var _bars = _sent.curve.slice(-10).map(function (pt) {
      var bh = Math.max(4, Math.round(pt.heat * 0.4));
      return '<span title="' + crisisFmtDate(pt.day) + '" style="display:inline-block;width:10px;height:' + bh + 'px;margin-right:3px;vertical-align:bottom;background:var(--warn,#e0a030);border-radius:2px 2px 0 0"></span>';
    }).join('');
    h += '<div style="font-size:12.5px;margin-top:6px">外面的议论：' + _sent.label + '。' + _sent.trend + '，现在处置还来得及。</div>';
    h += '<div style="margin-top:4px">' + _bars + '<span style="font-size:11.5px;color:var(--mut);margin-left:6px">最近几天的议论走势，柱子越高议论越热</span></div>';
    h += '<div style="font-size:12.5px;margin-top:4px">波及的店：' + _sent.stores.join('、') + (_sent.segs.length ? '；最在意这事的客人是' + _sent.segs.slice(0, 2).join('和') : '') + '。</div>';
    /* v2.28 · 媒体关系与记者来访 */
    h += '<div style="font-size:12.5px;color:var(--mut);margin-top:4px">' + crisisMediaRelationLabel() + '。</div>';
    if (c.mediaVisit && c.mediaVisit.state === '待答复') {
      h += '<div style="font-size:12.5px;margin-top:6px">' + c.mediaVisit.outlet + '的记者找上门来想做采访，还剩 ' + Math.max(0, c.mediaVisit.deadlineDay - day) + ' 天要答复，拖着不答报道照发。</div>';
    } else if (c.mediaVisit && c.mediaVisit.state === '已答复') {
      h += '<div style="font-size:12.5px;margin-top:6px">' + c.mediaVisit.outlet + '的报道已经出来了，' + (c.mediaVisit.tone === '正面' ? '写得还算公道' : c.mediaVisit.tone === '中性' ? '不偏不倚' : '写得很难听') + '。</div>';
    }
    /* v2.28 · 对手落井下石记录 */
    (c.rivalMoves || []).forEach(function (mv) {
      h += '<div style="font-size:12.5px;margin-top:4px">' + crisisFmtDate(mv.day) + '，' + mv.text + '。</div>';
    });
    var missing = crisisMissingActs(c);
    h += '<div style="font-size:12.5px;margin-top:6px">' + (missing.length ? '要把事态压回去，还差：' + missing.join('、') + '。' : '该做的都做了，等事态平息。') + '</div>';
    var acts = crisisDetailActs(c);
    h += '<div style="margin-top:8px">' + acts.map(function (a) {
      return '<button class="actBtn" data-crisis-act="' + a.actId + '" data-crisis-target="' + c.id + '"' + (a.tier ? ' data-crisis-tier="' + a.tier + '"' : '') + a.disabled + ' style="margin:0 6px 6px 0">' + a.label + (a.cost ? ' ' + crisisMoney(a.cost) : '') + a.hint + '</button>';
    }).join('') + '</div>';
    h += '<div style="font-size:12.5px;color:var(--mut);margin-top:4px">到现在一共花了 ' + crisisMoney(crisisSpent(c)) + '。</div>';
  } else {
    h += crisisOutcomeHTML(c.id);
  }
  h += '<div style="margin-top:8px"><button class="actBtn" data-crisis-back>返回</button></div></div>';
  return h;
}
/* 平时入口（审计风控工作台常驻总览）：进行中 / 苗头 / 最近结案；无事时给最近
 * 大事记与风险店提示，不留白。宿主挂点见 SPLICE P11。 */
function crisisOverviewHTML() {
  var day = crisisDay();
  var st = crisisState();
  var h = '<div style="font-size:12.5px;color:var(--mut);padding:4px 0">' + crisisMediaRelationLabel() + '。</div>'; // v2.28 媒体关系常驻可见
  var act = crisisActive();
  act.slice().sort(function (a, b) { return (b.level - a.level) || (crisisDaysLeft(a, day) - crisisDaysLeft(b, day)); }).forEach(function (c) {
    h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">' + CRISIS_LEVEL_LABEL[c.level] + '</span><span>' + crisisCaseTitle(c) + '</span><span style="color:var(--mut);font-weight:600">还剩 ' + crisisDaysLeft(c, day) + ' 天</span><span style="margin-left:auto"><button class="actBtn" data-crisis-detail="' + c.id + '">去处理</button></span></div></div>';
  });
  var hasOmen = false;
  st.omens.forEach(function (o) {
    if (o.resolved) return;
    hasOmen = true;
    var s = crisisStoreById(o.storeId);
    h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">苗头</span><span>' + ((s && s.name) || '门店') + ' · ' + (o.sub || o.kind) + '</span><span style="color:var(--mut);font-weight:600">还剩 ' + crisisDaysLeft(o, day) + ' 天</span><span style="margin-left:auto"><button class="actBtn" data-crisis-detail="' + o.id + '">去处理</button></span></div></div>';
  });
  var closed = st.active.filter(function (x) { return x.state !== '进行中'; }).slice(0, 3);
  closed.forEach(function (c) {
    var oc = crisisOutcome(c);
    h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill">' + c.state + '</span><span>' + crisisCaseTitle(c) + '</span><span style="color:var(--mut);font-weight:600">一共花了 ' + crisisMoney(oc.spent) + '</span><span style="margin-left:auto"><button class="actBtn" data-crisis-detail="' + c.id + '">看看结果</button></span></div></div>';
  });
  if (!act.length && !hasOmen && !closed.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);padding:4px 0">最近店里一切平稳。</div>';
    var risky = [];
    crisisStoreList().forEach(function (s) {
      var r = crisisStoreRisk(s.id);
      if (r.level !== '低') risky.push({ s: s, r: r });
    });
    risky.slice(0, 3).forEach(function (x) {
      h += '<div style="font-size:12.5px;margin-top:6px">' + x.s.name + '要多留意：' + x.r.facts.join('；') + '。</div>';
    });
  } else if (!act.length && !hasOmen) {
    h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">最近处理过的事：</div>';
    st.log.slice(0, 5).forEach(function (l) {
      h += '<div style="font-size:12.5px;color:var(--mut)">' + crisisFmtDate(l.day) + ' · ' + l.text + '</div>';
    });
  }
  return h;
}
/* 顶栏醒目提示数据口（v2.2）：最紧急的一条（级别高优先、剩天少优先）；
 * 无进行中时退到最紧急的苗头；都没有返回 null。宿主挂点见 SPLICE P9。 */
function crisisTopAlert() {
  var day = crisisDay();
  var act = crisisActive();
  if (act.length) {
    var sorted = act.slice().sort(function (a, b) { return (b.level - a.level) || (crisisDaysLeft(a, day) - crisisDaysLeft(b, day)); });
    var c = sorted[0];
    var left = crisisDaysLeft(c, day);
    return { kind: 'case', targetId: c.id, caseId: c.id, title: crisisCaseTitle(c), levelLabel: CRISIS_LEVEL_LABEL[c.level], daysLeft: left, urgent: c.level >= 3 || left <= 1 };
  }
  var st = crisisState();
  var omens = st.omens.filter(function (o) { return !o.resolved; });
  if (omens.length) {
    omens.sort(function (a, b) { return crisisDaysLeft(a, day) - crisisDaysLeft(b, day); });
    var o = omens[0];
    var s = crisisStoreById(o.storeId);
    return { kind: 'omen', targetId: o.id, omenId: o.id, title: ((s && s.name) || '门店') + ' · ' + (o.sub || o.kind), levelLabel: '苗头', daysLeft: crisisDaysLeft(o, day), urgent: false };
  }
  return null;
}
function crisisTopAlertHTML() {
  var a = crisisTopAlert();
  if (!a) return '';
  return '<div class="glass" style="padding:8px 12px;margin:8px 0;font-size:12.5px"><span class="pill warn">' + (a.urgent ? '急 · ' : '') + a.levelLabel + '</span> ' + a.title + ' · 还剩 ' + a.daysLeft + ' 天 <button class="actBtn" data-crisis-detail="' + a.targetId + '" style="margin-left:8px">去处理</button></div>';
}
/* 详情绑定：动作按钮走 crisisAct（扣款/达标/止升全在模块内结算），返回按钮回
 * 上一级；详情按钮在同一容器内切到另一条的详情（总览/工作台/顶栏横条共用）。 */
function crisisBindDetail(el, rerender, onBack) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  el.querySelectorAll('[data-crisis-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = crisisAct(b.dataset.crisisTarget, b.dataset.crisisAct, b.dataset.crisisTier ? { tier: b.dataset.crisisTier } : {});
      try { if (typeof toastMsg === 'function') toastMsg(r.ok ? '✔ 已处理。' : (r.reason || '没能处理')); } catch (e) {}
      if (typeof rerender === 'function') rerender();
    });
  });
  el.querySelectorAll('[data-crisis-back]').forEach(function (b) {
    b.addEventListener('click', function () { var f = onBack || rerender; if (typeof f === 'function') f(); });
  });
  el.querySelectorAll('[data-crisis-detail]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.crisisDetail;
      var draw = function () { el.innerHTML = crisisDetailHTML(id); crisisBindDetail(el, draw, onBack || rerender); };
      draw();
    });
  });
}

/* ================= 注册 GAME.sel / GAME.mut + 日推进订阅 ================= */
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.crisisActive = crisisActive;
    GAME.sel.crisisLevel = crisisLevel;
    GAME.sel.crisisOmenCount = crisisOmenCount;
    GAME.sel.crisisStoreRisk = crisisStoreRisk;
    GAME.sel.crisisXriskEntries = crisisXriskEntries;
    GAME.sel.crisisCenterItems = crisisCenterItems;
    GAME.sel.crisisStoreBar = crisisStoreBar;
    GAME.sel.crisisTopAlert = crisisTopAlert;
    GAME.sel.crisisOutcome = function (caseId) { var c = crisisFindCase(caseId); return c ? crisisOutcome(c) : null; };
    /* 二期读口：估值报告风险提示清单 / 银行危机加点 / 上市状态 */
    /* v2.28 深水区读口：议论走势/波及/走向、媒体关系 */
    GAME.sel.crisisSentiment = function (caseId) { var c = crisisFindCase(caseId); return c ? crisisSentiment(c) : null; };
    GAME.sel.crisisMediaRelation = crisisMediaRelation;
    GAME.sel.crisisBrandCampaign = crisisBrandCampaignState;
    GAME.sel.crisisMajorRecent = crisisMajorRecent;
    GAME.sel.crisisBankSurchargeBp = function () { return CRISIS_PARAMS.bankCrisisSurchargeBp; };
    GAME.sel.crisisIsListed = crisisIsListed;
    GAME.mut.crisis = {
      raiseOmen: function (kind, opts) { return crisisRaiseOmen(kind, opts); },
      openCase: function (omenId) { return crisisOpenCase(omenId); },
      escalate: function (caseId) { return crisisEscalate(caseId); },
      act: function (targetId, actId, opts) { return crisisAct(targetId, actId, opts); },
      close: function (caseId, how) { return crisisClose(caseId, how); },
      /* 二期：抹黑查证属实后的反制索赔（稿 §8.1），走 crisisAct('counterClaim') 全流程 */
      counterClaim: function (caseId) { var r = crisisAct(caseId, 'counterClaim', {}); return r.ok ? r : false; },
      /* v2.28：声明三档与记者答复的直达口（与 act 同一结算） */
      statement: function (caseId, tier) { return crisisAct(caseId, 'statement', { tier: tier }); },
      mediaChoice: function (caseId, choice) { return crisisAct(caseId, choice, {}); },
      /* v2.40 品牌联动：代言人出事成案 / 营销灭火（营销侧付钱后调用） */
      brandScandal: function (name, opts) { return crisisBrandScandal(name, opts); },
      marketingDampen: function (caseId, tier) { return crisisMarketingDampen(caseId, tier); },
    };
  }
} catch (e) {}
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { crisisDayTick(p && typeof p.day === 'number' ? p.day : crisisDay()); } catch (e) {} });
  }
} catch (e) {}
var CRISIS = {
  state: crisisState, restore: crisisRestore, dayTick: crisisDayTick,
  active: crisisActive, level: crisisLevel, omenCount: crisisOmenCount,
  storeRisk: crisisStoreRisk, xriskEntries: crisisXriskEntries,
  centerItems: crisisCenterItems, workbenchHTML: crisisWorkbenchHTML, bindWorkbench: crisisBindWorkbench,
  storeBar: crisisStoreBar, storeBarHTML: crisisStoreBarHTML,
  actions: CRISIS_ACTIONS, signalWeights: crisisSignalWeights,
  /* v2.2 处置详情入口 */
  detailHTML: crisisDetailHTML, overviewHTML: crisisOverviewHTML, bindDetail: crisisBindDetail,
  topAlert: crisisTopAlert, topAlertHTML: crisisTopAlertHTML,
  outcome: crisisOutcome, outcomeHTML: crisisOutcomeHTML,
  missingActs: crisisMissingActs, spent: crisisSpent,
  accountabilityLabel: crisisAccountabilityLabel, findingFor: crisisFindingFor,
  /* 二期：反噬 / 股价冲击 / 估值风险清单 / 抹黑反制 */
  isListed: crisisIsListed, shareShock: crisisApplyShareShock,
  majorRecent: crisisMajorRecent, counterClaim: crisisCounterClaim,
  actAvailable: crisisActAvailable, smearStep: crisisSmearStep,
  /* v2.28 深水区 */
  sentiment: crisisSentiment, sentimentLevel: crisisSentimentLevel,
  mediaRelation: crisisMediaRelation, mediaRelationLabel: crisisMediaRelationLabel,
  mediaTone: crisisMediaTone, statementTiers: CRISIS_STATEMENT_TIERS,
  brandScandal: crisisBrandScandal, marketingDampen: crisisMarketingDampen,
  brandCampaignState: crisisBrandCampaignState, marketingHeatDelta: crisisMarketingHeatDelta,
  caseTruth: crisisCaseTruth, rivalMove: crisisRivalMove,
};
CRISIS_READY = true;
