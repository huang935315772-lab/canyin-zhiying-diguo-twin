/* ================= 风险管理深化（sandbox/riskmgmt.js）v2.55 起 =================
 * 老板亲手开的三件事，只读与渲染不落键、不动现金；没出事时
 * 开局零变化（GAME.state.riskmgmt 不落键），真出事才登记：
 *
 *  1) 全面风险地图：只读现算、不落键、不留档。按眼下真实状态逐项
 *     算敞口——现金流（账上现金与门店数）、负债（借款与现金之比）、
 *     食安（门店档案里的健康/评分读数）、供应链（供应商名册家数与
 *     关系）、舆情（顾客口碑读数）、对手竞争（对手品牌/门店家数）、
 *     保障缺口（还没投保的险种）。哪项读不到就标「暂无」，不编数；
 *     每项都写明依据的真实数字，分低/中/高三档。
 *
 *  2) 保险组合：财产险 / 公众责任险 / 营业中断险三类，逐类投保。
 *     保费按门店数真扣（每店每年一口价，门店数读不到就拒绝投保，
 *     不猜规模），保额与每次出险的免赔额明示，一年期（365 天）；
 *     到期前 30 天提醒续保，到期未续保单失效。出险理赔按事件登记：
 *     同一事件只赔一次（留痕防重复），赔付 = 损失减免赔额、封顶
 *     保额（保期内累计赔付不超过保额），真进公司现金；没投保或
 *     保单已到期零赔付。现金不够付保费整笔拒绝、零副作用。
 *
 *  3) 应急预案演练：食安事件 / 断供 / 舆情 / 收银点单故障四类预案，
 *     花钱演练、真扣真耗时（2–3 天，演练没结束不算数）。演练完成
 *     后对应处置能力提升，单一出口 riskmgmtMitigation(kind) 给出
 *     出险损失可打折的比例（封顶三成），供别处消费；能力随时间
 *     衰减（每满 30 天降一截），要复演才补得回来。演练记录留档。
 *
 *  4) 出险自动登记（v2.56）：事件侧真金损失结算处守卫式一行调用
 *     riskmgmtAutoClaim(...)，先按演练本事把损失打折（单一出口
 *     riskmgmtMitigation，封顶七折，同一事件只打一次），再按打折后
 *     损失自动登记理赔单（类别、日期、来源事件都记下）。投了保的
 *     进「待审」，赔付 = 损失 − 免赔、保额封顶（待审金额先占保额），
 *     审核 7 天后在日界真进现金；没投保 / 保单到期 / 没过免赔 /
 *     保额赔满 / 不在保障里的，登记为「拒赔」并写明缘由，只登记
 *     不赔付。同一事件编号防重复登记、防重复打折。手动 fileClaim
 *     自 v2.57 起与自动登记同一口径：登记待审、审核 7 天、到期
 *     日界真进现金，界面明示预计到账日；旧档已赔记录不受影响。
 *     理赔台账分待审 / 已赔 / 拒赔三列，逐笔写依据。没出事就
 *     不登记，开局零变化照旧。
 *
 *  5) 门店真出事（v2.57）：火灾 / 停水停电 / 设备故障三类，日界
 *     当天按门店逐家确定性演算（同日同店结果固定、可复现；概率
 *     低、集中在 RISK_PARAMS.incidents，乘 paceEventFactor 守卫
 *     读取、缺失恒 1、标准档零变化）。只算日界当天，跳天不补算
 *     中间日，免得离线回来一堆事故。真出事：财产损失（修缮、
 *     报废）与停业损失（受影响天数 × 门店日营收折算）分开记、
 *     合计真扣现金，现金不够的部分记欠账明示、可手动补付，不
 *     藏账；财产类走财产险、停业类走营业中断险，自动登记理赔，
 *     同一事件防重复。受影响天数如实记录并明示，但不假装停了
 *     客流——停业损失以真扣现金的方式结算。没出事不落键。
 *
 *  6) 保费与赔付校准（v2.58）：v2.57 的出险概率太高，按每店每年
 *     测算财产险期望赔付约为保费的七倍。校准后财产险保费每店每年
 *     ¥2,100、营业中断险 ¥700 且免赔额降到 ¥3,000，三类出险概率
 *     大幅下调；按日营收 ¥6,000 的门店测算，两份保单各自的期望
 *     赔付约为保费的六到七成（riskmgmtExpectedPayout 可复算，
 *     参数全在顶部 RISK_PARAMS）。界面逐份明示每店保费、每店保额、
 *     免赔额与保障范围。
 *
 *  7) 出险停客流（v2.58）：单一出口
 *     riskmgmtStoreTrafficFactor(storeId, day)——停业期内返回小于 1
 *     的来客比例（火灾最重、停水停电次之、设备故障最轻，同一类里
 *     损失越大来客越少），无出险恒 1，只读不落键。分工防双计：
 *     出事当下真扣的停业损失只算停业期间照付的房租、人工等固定
 *     开支；来客变少而少卖的钱由客流出口体现在那家店的营业额里，
 *     本文件不再另扣一遍。营业中断险赔的也是这笔固定开支（扣免赔）。
 *
 *  8) 没逐店记账的门店抽查（v2.58）：没逐店记账的门店名册只读守卫读取
 *     GAME.state.sim2.aggStores（sim.js 维护，含城市），名册不在
 *     就不抽查、不编店。每家没逐店记账的店每周轮到抽查一次，抽查那天按
 *     七天累计的出险机会演算，折回每天与逐店记账的店同一口径；出事
 *     真扣、按城市逐笔列示、理赔走既有台账，客流出口对没逐店记账的店
 *     同样有效。跳天不补抽查，同一天逐店记账的店与没逐店记账的店合计出事
 *     不超过 incidentMaxPerDay 家。
 *
 *  9) 保费按店分档（v2.59）：财产险与营业中断险的保费按每家
 *     店的日营收分低 / 中 / 高三档逐店算、再加总（公众责任险
 *     照旧每店一口价）。日营收读不到的店先按中档算并在界面
 *     明示家数，不藏着。界面逐份明示三档各几家、每档每店
 *     保费与这份一年共多少；投保时把档位构成记在保单上，
 *     保期内就按投保时保费走，店里营收变了也不回头改旧单，
 *     续保时才按眼下营收重新分档。各档期望赔付率大致均衡，
 *     测算见顶部参数注释，riskmgmtExpectedPayout().tiers 可复算。
 *
 * 10) 没逐店记账的店估算分档（v2.60）：没逐店记账的店没有日营收账时，不再
 *     一律按中档——按所在城市与店面规模（座位、面积、员工）
 *     估算日营收再分档，估算家数在报价、投保记录与界面明示；
 *     没逐店记账的店若有真实日营收就按真实数分档、不算估算。逐店记账的店
 *     日营收读不到仍按中档并明示。已投保旧保单保费与档位
 *     构成不回改，续保时才按眼下（含估算）重新分档。
 *
 * 11) 没逐店记账的店估算校准（v2.61）：估算不再只靠城市系数与规模——
 *     先拿同城逐店记账的店的真实日营收均值回锚（同城没有就用全部
 *     逐店记账的店均值，再读不到才维持 v2.60 的城市与规模估算并
 *     明示），这些店以往出险理赔记录够三起时再参一截实际
 *     停业损失折回的日营收。估算值与依据逐家记在报价里、
 *     汇总随投保记进保单，界面明示；已投保旧保单不回改，
 *     续保才按眼下真实数重算。这些店真出事时停业损失也按
 *     同一份校准估算日营收折算，保费档位与赔付基数对齐：
 *     校准前各档期望赔付率约 89% / 68% / 47%，校准后约
 *     75% / 68% / 64%，都在 55%–85% 里大致均衡
 *     （riskmgmtExpectedPayout().aggregateTiers 复算）。
 *
 * 12) 保险旧记录参算迁移（v2.62）：v2.61 前没逐店记账的店停业损失
 *     一律按 ¥6,000 日营收折算的旧记录，不再与按真实/校准
 *     日营收折算的记录同等参算。记录字段能还原真实停业
 *     损失的（记着当时日营收、理赔单损失与天数对得上、或
 *     折回日营收明显不是 ¥6,000）按真实数全额参算；还原
 *     不了的在台账里记作早先按 ¥6,000 折算，往后每多一
 *     起按真实数折算的记录，每起旧记录参算时减半，真实
 *     记录满三起后旧记录退出参算。参算构成（几起、各自
 *     占多少）在报价与界面明示。迁移只给记录添记号，绝不
 *     改历史损失与已赔金额、不追溯已赔款；降权按眼下记录
 *     现算、不落账，重复读档不重复迁移、不重复降权。旧档
 *     没记号的记录按早先折算处理并明示。
 *
 * 13) 理赔记录来历记号补全（v2.63）：每起没逐店记账的店停业理赔
 *     除参算记号 claimBasis 外再带 claimBasisSource，写清
 *     这笔的折算来历是怎么定下的——出事当时就记下的
 *     （recorded）、按台账上留下的数判读补记的（ledger）、
 *     此前已记下折算来历的（prior-mark）、台账上没留下
 *     能判读的记号、来历不明的（unknown）。新出事出生就
 *     记 recorded，当时日营收正好 ¥6,000 也与旧记录分得
 *     开；旧记录迁移时按能判读的台账字段补 ledger，折回
 *     正好 ¥6,000 又没别的记号的明示来历不明、仍按旧
 *     记录逐步降权，不冒充真实数。台账逐笔写清来历记号，
 *     迁移幂等，只读查看不改档，已赔的钱不回头改。
 *
 * 现金进出全走公司总账（GAME.mut.money.spend / earn），整笔办、
 * 办不动整笔拒绝、零副作用。日界推进走 riskmgmtV255Tick(day)，
 * 幂等（保单到期与续保提醒、演练完成、能力衰减）；没这个键时
 * 直接返回、零变化。旧档残缺字段由 riskmgmtRestore() 自愈。
 * 界面文案只写游戏世界里的事。加载位置建议：store.js 之后即可，
 * 其余全守卫。
 */

/* ---- 数值集中于此 ---- */
var RISK_PARAMS = {
  /* 保费分档（v2.59，数值集中于此可调）：财产险与营业中断险
   * 按每家店日营收分三档——低档日营收不到 ¥4,000，中档
   * ¥4,000 到不到 ¥8,000，高档 ¥8,000 起；premiumPerStoreYuan
   * 是中档价（与 v2.58 一口价相同，基准店保费不变）。
   * 期望赔付测算（每店每年，代表日营收低 ¥3,000 / 中 ¥6,000 /
   * 高 ¥12,000，按下方出险概率与损失区间、免赔后逐类加总，
   * riskmgmtExpectedPayout().tiers 复算）：
   *   财产险期望赔付三档同为约 ¥1,456（修缮报废的损失不随
   *   营收走），保费只轻微拉开 ¥1,900 / ¥2,100 / ¥2,300，
   *   赔付率约 77% / 69% / 63%；
   *   营业中断险期望赔付约 ¥134 / ¥440 / ¥1,089（停业损失随
   *   日营收走），保费 ¥220 / ¥700 / ¥1,700，赔付率约
   *   61% / 63% / 64%；
   *   两份合算期望约 ¥1,591 / ¥1,896 / ¥2,546，保费
   *   ¥2,120 / ¥2,800 / ¥4,000，赔付率约 75% / 68% / 64%。
   * 三档大致均衡，没有哪一档明显占便宜或吃亏。 */
  premiumTierThresholdsYuan: { lowBelowDailyRevenueYuan: 4000, highFromDailyRevenueYuan: 8000 },
  premiumTierRepresentativeDailyRevenueYuan: { low: 3000, mid: 6000, high: 12000 },
  premiumTierLabels: { low: '低档', mid: '中档', high: '高档' },
  /* 没逐店记账的店日营收估算（v2.60，数值集中于此可调）：没逐店记账的店没有
   * 日营收账，按所在城市与店面规模估算——基准日营收取中档
   * 代表值 ¥6,000，乘城市系数，再乘规模系数。规模系数按
   * 座位（权重五成）、面积（三成）、员工（两成）与参照店
   * （50 座、180 平、12 人）的比值加权，缺哪项哪项按参照
   * 店算，整体封顶在 0.45 到 1.9 之间。例：成都小店（20 座、
   * 60 平、5 人）估算约 ¥2,430 落低档；上海大店（120 座、
   * 240 平、14 人）估算约 ¥12,650 落高档；广州参照店估算
   * ¥6,000 落中档。没列出的城市按 0.92 算。估算只用来分档
   * 定保费，界面明示估算家数，不冒充真实营收。 */
  aggregatePremiumEstimate: {
    baseDailyRevenueYuan: 6000,
    cityFactor: { '北京': 1.15, '上海': 1.15, '深圳': 1.10,
      '广州': 1.00, '杭州': 0.95, '成都': 0.90 },
    defaultCityFactor: 0.92,
    seatsRef: 50, areaRef: 180, staffRef: 12,
    seatsWeight: 0.5, areaWeight: 0.3, staffWeight: 0.2,
    scaleMin: 0.45, scaleMax: 1.9,
    /* 校准（v2.61，数值集中于此可调）：同城逐店记账的店真实日营收
     * 均值优先回锚，没有同城用全部逐店记账的店均值，都读不到维持
     * 上面的城市与规模估算。锚点封顶在基准的 0.5–2 倍，免得
     * 一两家逐店记账的店的极端营收把估算带飞。这些店以往出险满
     * claimMinIncidents 起时，按实际停业损失折回的日营收
     * 参 claimBlendWeight 一截。各档期望赔付率测算落在
     * payoutRatioBand 里算大致均衡。
     * 旧记录迁移（v2.62）：v2.61 前按 ¥6,000 折算、又还原
     * 不出真实停业损失的旧记录，每多一起按真实/校准日营收
     * 折算的记录就减半参算（legacyClaimDecayPerTrueIncident），
     * 真实记录满 legacyClaimRetireAfterTrueIncidents 起后旧
     * 记录退出参算；真实记录本身恒全额。降权现算不落账。 */
    calibration: {
      anchorRatioMin: 0.5, anchorRatioMax: 2,
      claimMinIncidents: 3, claimBlendWeight: 0.3,
      legacyClaimDecayPerTrueIncident: 0.5,
      legacyClaimRetireAfterTrueIncidents: 3,
      payoutRatioBand: [0.55, 0.85]
    }
  },
  insurance: {
    property:    { name: '财产险',     premiumPerStoreYuan: 2100, premiumTiersYuan: { low: 1900, mid: 2100, high: 2300 },
                   coverPerStoreYuan: 500000, deductibleYuan: 5000,
                   covers: ['火灾', '水损', '设备损坏', '盗抢'], desc: '店里着火、漏水、设备坏了、东西被盗，修缮与重置的钱走这份保单。' },
    public:      { name: '公众责任险', premiumPerStoreYuan: 1200, coverPerStoreYuan: 300000, deductibleYuan: 3000,
                   covers: ['食安', '顾客受伤', '顾客财产损失'], desc: '顾客吃出问题、店里摔伤、财物受损，要赔给顾客的钱走这份保单。' },
    interruption:{ name: '营业中断险', premiumPerStoreYuan: 700, premiumTiersYuan: { low: 220, mid: 700, high: 1700 },
                   coverPerStoreYuan: 200000, deductibleYuan: 3000,
                   covers: ['停业', '断供停业', '封路停业', '断供'], desc: '被迫关门停业期间少赚的钱与固定开支、断供时多花的钱，走这份保单补一截。' }
  },
  policyTermDays: 365,         // 一年期
  renewRemindDays: 30,         // 到期前多少天提醒续保
  claimReviewDays: 7,          // 理赔审核期（自动登记与手动登记同一口径）：登记后 7 天赔款进账
  /* 门店真出事（v2.57，v2.58 校准）：概率为每店每天，乘
   * paceEventFactor。校准前后（每店每年、日营收 ¥6,000 测算）：
   * 财产险期望赔付 ¥12,496→¥1,456，保费 ¥1,800→¥2,100，赔付
   * 约为保费的 694%→69%；营业中断险期望赔付 ¥987→¥440，保费
   * ¥1,500→¥700、免赔 ¥10,000→¥3,000，赔付约为保费的
   * 66%→63%。两份合算约为保费的 68%。复算见
   * riskmgmtExpectedPayout。propertyLoss 为修缮/报废的财产损失
   * 区间（元）；affectedDays 为受影响天数区间；停业损失只算
   * 停业期间照付的固定开支 = 受影响天数 × 门店日营收（读不到
   * 日营收时用 fallbackDailyRevenueYuan）× interruptionRevenueRate
   * （固定开支占日营收的比例）；来客变少而少卖的钱走客流出口
   * riskmgmtStoreTrafficFactor，不在这里重复扣。trafficFactor
   * 为停业期来客比例区间（损失越大越靠下限）。
   * propertyCover / interruptionCover 是两笔理赔各自走的保障名。 */
  incidents: {
    fire:      { label: '火灾',     dailyProbPerStore: 0.000012, trafficFactorMin: 0, trafficFactorMax: 0.15,
                 propertyLossMinYuan: 40000, propertyLossMaxYuan: 160000,
                 affectedDaysMin: 3, affectedDaysMax: 10, interruptionRevenueRate: 0.65,
                 propertyCover: '火灾', interruptionCover: '停业',
                 desc: '后厨起火，灶台、排烟与装修烧坏一片，店里要停下来修缮。' },
    utility:   { label: '停水停电', dailyProbPerStore: 0.00008, trafficFactorMin: 0, trafficFactorMax: 0.3,
                 propertyLossMinYuan: 5000, propertyLossMaxYuan: 20000,
                 affectedDaysMin: 1, affectedDaysMax: 2, interruptionRevenueRate: 0.8,
                 propertyCover: '设备损坏', interruptionCover: '停业',
                 desc: '停水又停电，冷柜里的食材报废一批，店里只能关门等恢复。' },
    equipment: { label: '设备故障', dailyProbPerStore: 0.0001, trafficFactorMin: 0.35, trafficFactorMax: 0.7,
                 propertyLossMinYuan: 10000, propertyLossMaxYuan: 45000,
                 affectedDaysMin: 1, affectedDaysMax: 4, interruptionRevenueRate: 0.6,
                 propertyCover: '设备损坏', interruptionCover: '停业',
                 desc: '主力设备突然趴窝，维修与换件都要花钱，出餐也跟着受影响。' }
  },
  incidentFallbackDailyRevenueYuan: 6000, // 门店日营收读不到时停业损失的折算基数，也是期望赔付测算的基准日营收
  aggregateCheckIntervalDays: 7, // 没逐店记账的门店抽查轮次：每家每周轮到一次，抽查日按七天累计机会演算
  incidentMaxPerDay: 3,        // 同一天最多几家店出事，免得一天塌一片
  incidentLogCap: 60,          // 出事记录留最近多少笔
  drills: {
    foodsafety: { name: '食安事件预案',   baseYuan: 20000, perStoreYuan: 500, days: 3,
                  desc: '一批食材查出问题时怎么封存、召回、对外说明，整套走一遍。' },
    supply:     { name: '断供预案',       baseYuan: 15000, perStoreYuan: 400, days: 2,
                  desc: '主力供应商突然断货时怎么切换备选、调菜单、保住出餐。' },
    public:     { name: '舆情预案',       baseYuan: 15000, perStoreYuan: 400, days: 2,
                  desc: '差评与投诉一下子涌上来时谁出面、怎么回应、怎么补救。' },
    system:     { name: '收银点单故障预案', baseYuan: 12000, perStoreYuan: 300, days: 3,
                  desc: '收银与点单出故障时怎么手工记账、照常出餐、不让顾客久等。' }
  },
  drillScoreGain: 25,          // 一次演练完成，处置能力 +25（满分 100）
  drillScoreCap: 100,
  drillDecayPer30Days: 5,      // 每满 30 天没复演，能力降 5
  mitigationCap: 0.30,         // 出险损失最多打七折（减三成）
  logCap: 60
};
/* 演练类别与出险类别的对应：mitigation 出口认两边的叫法。 */
var RISK_KIND_ALIAS = {
  foodsafety: 'foodsafety', '食安': 'foodsafety', '食安事件': 'foodsafety', public: 'public',
  supply: 'supply', '断供': 'supply', '断供停业': 'supply', interruption: 'supply',
  opinion: 'public', '舆情': 'public',
  system: 'system', '收银点单故障': 'system', '系统故障': 'system',
  property: 'property', '火灾': 'property', '水损': 'property', '设备损坏': 'property'
};
/* 出险事件 → 走哪份保单、记哪个保障名、吃哪套演练的本事。
 * insurance 为 null 的（舆情、收银点单故障）只吃演练打折，
 * 理赔登记为拒赔并写明不在保障里；罚款由调用方传 claim:false。 */
var RISK_EVENT_MAP = {
  '食安':       { insurance: 'public',       cover: '食安',         drill: 'foodsafety' },
  '顾客受伤':   { insurance: 'public',       cover: '顾客受伤',     drill: null },
  '顾客财产损失': { insurance: 'public',     cover: '顾客财产损失', drill: null },
  '火灾':       { insurance: 'property',     cover: '火灾',         drill: null },
  '水损':       { insurance: 'property',     cover: '水损',         drill: null },
  '设备损坏':   { insurance: 'property',     cover: '设备损坏',     drill: null },
  '盗抢':       { insurance: 'property',     cover: '盗抢',         drill: null },
  '停业':       { insurance: 'interruption', cover: '停业',         drill: null },
  '断供停业':   { insurance: 'interruption', cover: '断供停业',     drill: 'supply' },
  '断供':       { insurance: 'interruption', cover: '断供',         drill: 'supply' },
  '封路停业':   { insurance: 'interruption', cover: '封路停业',     drill: null },
  '舆情':       { insurance: null,           cover: '舆情',         drill: 'public' },
  '投诉发酵':   { insurance: null,           cover: '舆情',         drill: 'public' },
  '抹黑':       { insurance: null,           cover: '舆情',         drill: 'public' },
  '收银点单故障': { insurance: null,         cover: '收银点单故障', drill: 'system' },
  '系统故障':   { insurance: null,           cover: '收银点单故障', drill: 'system' },
  foodsafety:   { insurance: 'public',       cover: '食安',         drill: 'foodsafety' },
  supply:       { insurance: 'interruption', cover: '断供',         drill: 'supply' },
  opinion:      { insurance: null,           cover: '舆情',         drill: 'public' },
  system:       { insurance: null,           cover: '收银点单故障', drill: 'system' },
  property:     { insurance: 'property',     cover: '设备损坏',     drill: null }
};

/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _riskDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _riskState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _riskDay() { var st = _riskState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _riskNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _riskMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _riskEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* 拼进按钮 onclick 单引号里的编号：引号与反斜杠先躲开。 */
function _riskJsStr(s) {
  return _riskEsc(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
}
/* v2.81 文案：旧档里存下的记录正文若还带着店面记账方式的说法，
 * 上屏前换成店里的话（只换说法，不改损失与赔付的数）。 */
function _riskWorldText(s) {
  return String(s == null ? '' : s)
    .replace(/聚合店/g, '没逐店记账的店')
    .replace(/详细店/g, '逐店记账的店')
    .replace(/双计/g, '重复算一遍');
}
function _riskCash() { var st = _riskState(); return st && st.money ? _riskNum(st.money.cash) : null; }
function _riskSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'riskmgmt' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _riskEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'riskmgmt' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _riskBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function _riskFeed(title, body) {
  try { if (typeof feedAdd === 'function') feedAdd('质量安全中心', '风险岗', title + '：' + body, '经营'); } catch (e) {}
}

/* ---- 守卫读取真实状态：读不到返回 null，调用方标暂无/拒绝，不编数 ---- */
function _riskStoreCount() {
  var st = _riskState();
  if (!st || !st.stores) return null;
  var total = _riskNum(st.stores.total);
  if (total != null && total > 0) return Math.round(total);
  if (Array.isArray(st.stores.list) && st.stores.list.length) return st.stores.list.length;
  return null;
}
function _riskLoanYuan() {
  var st = _riskState();
  if (!st || !st.money) return null;
  var loan = _riskNum(st.money.loan);
  if (loan != null) return Math.max(0, loan);
  if (Array.isArray(st.money.loans)) {
    return st.money.loans.reduce(function (sum, l) {
      return sum + (l && _riskNum(l.balance) != null ? Math.max(0, l.balance) : 0);
    }, 0);
  }
  return null;
}
function _riskStoreList() {
  var st = _riskState();
  return (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : null;
}
/* 食安读数：先窥视公示档案 kitchen.v248.stars[店id].stars（1–5 星），
 * 不调 kitchenFoodSafetyStars()——那支会懒种子落键，只读地图不该
 * 顺手改开局样子。星还没公示时退回门店健康/评分，并在 source 里
 * 如实标明读的是哪一种，不拿健康冒充星级（同 databoard 读法）。 */
function _riskFoodSafety() {
  var st = _riskState();
  var starsMap = (st && st.kitchen && st.kitchen.v248 &&
    st.kitchen.v248.stars && typeof st.kitchen.v248.stars === 'object')
    ? st.kitchen.v248.stars : null;
  if (starsMap) {
    var starVals = Object.keys(starsMap).map(function (k) {
      var rec = starsMap[k];
      return rec ? _riskNum(rec.stars) : null;
    }).filter(function (v) { return v != null && v >= 1 && v <= 5; });
    if (starVals.length) {
      return { avg: starVals.reduce(function (a, b) { return a + b; }, 0) / starVals.length,
        min: Math.min.apply(null, starVals), count: starVals.length, scale: 5, source: 'stars' };
    }
  }
  var list = _riskStoreList();
  if (!list || !list.length) return null;
  var healthVals = list.map(function (x) { return x ? _riskNum(x.health) : null; })
    .filter(function (v) { return v != null; });
  if (healthVals.length) {
    return { avg: healthVals.reduce(function (a, b) { return a + b; }, 0) / healthVals.length,
      min: Math.min.apply(null, healthVals), count: healthVals.length, scale: 100, source: 'health' };
  }
  var ratingVals = list.map(function (x) { return x ? _riskNum(x.rating) : null; })
    .filter(function (v) { return v != null; });
  if (ratingVals.length) {
    return { avg: ratingVals.reduce(function (a, b) { return a + b; }, 0) / ratingVals.length,
      min: Math.min.apply(null, ratingVals), count: ratingVals.length, scale: 5, source: 'rating' };
  }
  return null;
}
function _riskSuppliers() {
  /* 只窥视已有名册，不调 kitchenState() 摆名册（那会懒种子落键）。 */
  var st = _riskState();
  var list = (st && st.kitchen && Array.isArray(st.kitchen.suppliers)) ? st.kitchen.suppliers : null;
  if (!list || !list.length) return null;
  var rels = list.map(function (x) { return x ? _riskNum(x.rel) : null; }).filter(function (v) { return v != null; });
  return { count: list.length,
    avgRel: rels.length ? rels.reduce(function (a, b) { return a + b; }, 0) / rels.length : null,
    minRel: rels.length ? Math.min.apply(null, rels) : null };
}
/* 口碑读数：customers.rep[店id][客层] 每店每层一个数。customers 还没
 * 种子（开局为 null）时如实 null，不调 custState() 触发懒种子。 */
function _riskReputation() {
  var st = _riskState();
  var cust = (st && st.customers && typeof st.customers === 'object') ? st.customers : null;
  if (!cust || !cust.rep || typeof cust.rep !== 'object') return null;
  var vals = [], repStores = 0;
  Object.keys(cust.rep).forEach(function (storeId) {
    var per = cust.rep[storeId], got = 0;
    if (_riskNum(per) != null) { vals.push(per); got = 1; }
    else if (per && typeof per === 'object') {
      Object.keys(per).forEach(function (seg) {
        if (_riskNum(per[seg]) != null) { vals.push(per[seg]); got += 1; }
      });
    }
    if (got) repStores += 1;
  });
  if (!vals.length) return null;
  var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
  return { avg: avg, min: Math.min.apply(null, vals), count: vals.length,
    storeCount: repStores, scale: avg <= 5 ? 5 : 100, source: 'customers.rep' };
}
function _riskRivals() {
  var st = _riskState();
  var r = st ? st.rivals : null;
  if (!r || typeof r !== 'object') return null;
  var brands = Array.isArray(r.brands) ? r.brands.length : null;
  var stores = Array.isArray(r.stores) ? r.stores.length : null;
  if (brands == null && stores == null) return null;
  return { brands: brands, stores: stores };
}

/* ---- 状态落键/自愈：动手才 _riskEnsure，只读走 _riskPeek ---- */
function _riskPeek() {
  var st = _riskState();
  return (st && st.riskmgmt && typeof st.riskmgmt === 'object' && !Array.isArray(st.riskmgmt)) ? st.riskmgmt : null;
}
function _riskEnsure() {
  var st = _riskState();
  if (!st) return null;
  if (!st.riskmgmt || typeof st.riskmgmt !== 'object' || Array.isArray(st.riskmgmt)) {
    st.riskmgmt = { policies: {}, claims: [], drills: {}, log: [],
      incidents: [], incidentArrears: [],
      lastDay: _riskDay(), lastTickDay: _riskDay(), seq: 0 };
  }
  _riskHeal(st.riskmgmt);
  return st.riskmgmt;
}
function _riskHealPolicy(p) {
  if (!p || typeof p !== 'object' || !RISK_PARAMS.insurance[p.kind]) return null;
  if (_riskNum(p.premiumYuan) == null || p.premiumYuan < 0) p.premiumYuan = 0;
  if (_riskNum(p.coverYuan) == null || p.coverYuan <= 0) return null;
  if (_riskNum(p.deductibleYuan) == null || p.deductibleYuan < 0) {
    p.deductibleYuan = RISK_PARAMS.insurance[p.kind].deductibleYuan;
  }
  if (_riskNum(p.startDay) == null) p.startDay = _riskDay();
  if (_riskNum(p.endDay) == null) p.endDay = p.startDay + RISK_PARAMS.policyTermDays;
  if (_riskNum(p.paidTotalYuan) == null || p.paidTotalYuan < 0) p.paidTotalYuan = 0;
  if (_riskNum(p.storeCount) == null) p.storeCount = null;
  if (['生效中', '已到期'].indexOf(p.status) < 0) p.status = _riskDay() <= p.endDay ? '生效中' : '已到期';
  p.reminded = !!p.reminded;
  ['premiumYuan', 'coverYuan', 'deductibleYuan', 'paidTotalYuan'].forEach(function (k) { p[k] = Math.round(p[k]); });
  /* 投保时记下的档位构成原样留着；旧保单没有这份构成就留空，
   * 保费仍按投保时记下的 premiumYuan 走，绝不按眼下营收回改。 */
  p.premiumTierBreakdown = _riskCleanTierBreakdown(p.premiumTierBreakdown);
  p.unknownRevenueCount = (_riskNum(p.unknownRevenueCount) != null && p.unknownRevenueCount >= 0)
    ? Math.round(p.unknownRevenueCount) : null;
  /* 旧保单没有估算家数这笔记录就留暂无（null），保费不回改。 */
  p.estimatedRevenueCount = (_riskNum(p.estimatedRevenueCount) != null &&
      p.estimatedRevenueCount >= 0)
    ? Math.round(p.estimatedRevenueCount) : null;
  /* 投保时记下的估算依据原样留着；旧保单没有这份记录留暂无，
   * 保费不回改，续保时才按眼下真实数重算。 */
  p.estimatedRevenueBasis = _riskCleanEstimateBasis(p.estimatedRevenueBasis);
  return p;
}
function _riskHealClaim(c) {
  if (!c || typeof c !== 'object' || typeof c.eventId !== 'string' || !c.eventId) return null;
  /* kind 可以是 null（舆情、罚款这类不在保障里的登记，拒赔留痕）；
   * 认不出的险种名也收回 null，记录本身留着防重复登记。 */
  if (!RISK_PARAMS.insurance[c.kind]) c.kind = null;
  if (typeof c.eventKind !== 'string') c.eventKind = '';
  if (_riskNum(c.lossYuan) == null || c.lossYuan < 0) c.lossYuan = 0;
  if (_riskNum(c.payoutYuan) == null || c.payoutYuan < 0) c.payoutYuan = 0;
  if (_riskNum(c.day) == null) c.day = _riskDay();
  c.lossYuan = Math.round(c.lossYuan); c.payoutYuan = Math.round(c.payoutYuan);
  if (_riskNum(c.rawLossYuan) == null || c.rawLossYuan < c.lossYuan) c.rawLossYuan = c.lossYuan;
  c.rawLossYuan = Math.round(c.rawLossYuan);
  if (_riskNum(c.savedYuan) == null || c.savedYuan < 0) c.savedYuan = c.rawLossYuan - c.lossYuan;
  c.savedYuan = Math.round(c.savedYuan);
  if (_riskNum(c.mitigationRate) == null || c.mitigationRate < 0) c.mitigationRate = 0;
  if (c.mitigationRate > RISK_PARAMS.mitigationCap) c.mitigationRate = RISK_PARAMS.mitigationCap;
  c.auto = !!c.auto;
  if (typeof c.source !== 'string' || !c.source) c.source = c.auto ? '出事登记' : '手动登记';
  if (['待审', '已赔', '拒赔'].indexOf(c.status) < 0) {
    /* 旧档记录没有状态：赔过的算已赔，没赔的算拒赔。 */
    c.status = c.payoutYuan > 0 ? '已赔' : '拒赔';
  }
  if (c.status === '拒赔') c.payoutYuan = 0;
  if (_riskNum(c.dueDay) == null) {
    c.dueDay = c.status === '待审' ? c.day + RISK_PARAMS.claimReviewDays : c.day;
  }
  if (_riskNum(c.paidDay) == null) c.paidDay = c.status === '已赔' ? c.day : null;
  if (_riskNum(c.deductibleYuan) == null || c.deductibleYuan < 0) {
    c.deductibleYuan = c.kind ? RISK_PARAMS.insurance[c.kind].deductibleYuan : 0;
  }
  c.deductibleYuan = Math.round(c.deductibleYuan);
  if (_riskNum(c.policyEndDay) == null) c.policyEndDay = null;
  if (typeof c.reason !== 'string' || !c.reason) {
    c.reason = c.status === '已赔' ? '赔款已进账。'
      : (c.status === '待审' ? '保险公司审核中，赔款到' + _riskDateTxt(c.dueDay) + '进账。'
        : '这次没有赔付。');
  }
  /* 门店出事登记的理赔多带这几项（旧档没有就补空，不影响原记录）。 */
  if (typeof c.storeName !== 'string') c.storeName = '';
  if (typeof c.city !== 'string') c.city = '';
  if (typeof c.incidentType !== 'string') c.incidentType = '';
  if (_riskNum(c.affectedDays) == null || c.affectedDays < 0) c.affectedDays = null;
  /* 没逐店记账的店停业理赔的参算记号（v2.62）与来历记号（v2.63）：
   * 只留认得出的记号，没记号的旧单由迁移按字段判读后补记，
   * 不在这里乱添键；来历不明只配旧记录，配错了清掉重判。 */
  if (['current', 'restored', 'legacy'].indexOf(c.claimBasis) < 0) delete c.claimBasis;
  if (!_riskClaimBasisSourceOk(c.claimBasisSource, c.claimBasis)) {
    delete c.claimBasisSource;
  }
  if (_riskNum(c.dailyRevenueYuan) != null && c.dailyRevenueYuan > 0) {
    c.dailyRevenueYuan = Math.round(c.dailyRevenueYuan);
  } else delete c.dailyRevenueYuan;
  return c;
}
function _riskHealIncident(x) {
  if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !x.id) return null;
  if (!RISK_PARAMS.incidents[x.type]) return null;
  if (typeof x.storeName !== 'string' || !x.storeName) return null;
  ['propertyLossYuan', 'interruptionLossYuan', 'totalLossYuan', 'paidYuan', 'arrearsYuan']
    .forEach(function (k) {
      if (_riskNum(x[k]) == null || x[k] < 0) x[k] = 0;
      x[k] = Math.round(x[k]);
    });
  if (_riskNum(x.day) == null) x.day = _riskDay();
  if (_riskNum(x.affectedDays) == null || x.affectedDays < 0) x.affectedDays = 0;
  x.affectedDays = Math.round(x.affectedDays);
  if (_riskNum(x.untilDay) == null) x.untilDay = x.day + x.affectedDays;
  if (_riskNum(x.arrearsLeftYuan) == null || x.arrearsLeftYuan < 0 ||
      x.arrearsLeftYuan > x.arrearsYuan) x.arrearsLeftYuan = x.arrearsYuan;
  x.arrearsLeftYuan = Math.round(x.arrearsLeftYuan);
  if (typeof x.storeKey !== 'string') x.storeKey = '';
  if (typeof x.city !== 'string') x.city = '';
  if (_riskNum(x.dailyRevenueYuan) == null || x.dailyRevenueYuan <= 0) {
    x.dailyRevenueYuan = null;
  } else x.dailyRevenueYuan = Math.round(x.dailyRevenueYuan);
  x.dailyRevenueEstimated = !!x.dailyRevenueEstimated;
  x.aggregate = !!x.aggregate;
  /* 参算记号只挂没逐店记账的店记录；逐店记账的店不参这份估算，记号清掉
   * 免得串档。没记号的旧聚合记录由迁移补记（见下）。 */
  if (!x.aggregate || ['current', 'restored', 'legacy'].indexOf(x.claimBasis) < 0) {
    delete x.claimBasis;
  }
  if (!x.aggregate ||
      !_riskClaimBasisSourceOk(x.claimBasisSource, x.claimBasis)) {
    delete x.claimBasisSource;
  }
  var tfCfg = RISK_PARAMS.incidents[x.type];
  if (_riskNum(x.trafficFactor) == null || x.trafficFactor < 0 || x.trafficFactor > 1) {
    x.trafficFactor = (tfCfg.trafficFactorMin + tfCfg.trafficFactorMax) / 2;
  }
  if (!Array.isArray(x.claimEventIds)) x.claimEventIds = [];
  x.claimEventIds = x.claimEventIds.filter(function (v) { return typeof v === 'string' && v; });
  if (typeof x.text !== 'string') x.text = '';
  return x;
}
function _riskHealArrear(a) {
  if (!a || typeof a !== 'object' || typeof a.id !== 'string' || !a.id) return null;
  if (_riskNum(a.amountYuan) == null || a.amountYuan <= 0) return null;
  a.amountYuan = Math.round(a.amountYuan);
  if (_riskNum(a.day) == null) a.day = _riskDay();
  if (typeof a.storeName !== 'string') a.storeName = '';
  if (typeof a.why !== 'string' || !a.why) a.why = '门店出事欠下的钱';
  return a;
}
function _riskHealDrill(d, kind) {
  if (!d || typeof d !== 'object' || !RISK_PARAMS.drills[kind]) return null;
  if (_riskNum(d.score) == null || d.score < 0) d.score = 0;
  if (d.score > RISK_PARAMS.drillScoreCap) d.score = RISK_PARAMS.drillScoreCap;
  if (_riskNum(d.count) == null || d.count < 0) d.count = 0;
  if (_riskNum(d.lastDoneDay) == null) d.lastDoneDay = null;
  if (_riskNum(d.lastDecayDay) == null) d.lastDecayDay = d.lastDoneDay != null ? d.lastDoneDay : _riskDay();
  if (d.active && typeof d.active === 'object') {
    if (_riskNum(d.active.startDay) == null) d.active.startDay = _riskDay();
    if (_riskNum(d.active.finishDay) == null) {
      d.active.finishDay = d.active.startDay + RISK_PARAMS.drills[kind].days;
    }
    if (_riskNum(d.active.costYuan) == null || d.active.costYuan < 0) d.active.costYuan = 0;
  } else d.active = null;
  d.score = Math.round(d.score); d.count = Math.round(d.count);
  return d;
}
function _riskHeal(s) {
  if (!s.policies || typeof s.policies !== 'object' || Array.isArray(s.policies)) s.policies = {};
  Object.keys(s.policies).forEach(function (k) {
    var p = _riskHealPolicy(s.policies[k]);
    if (p && p.kind === k) s.policies[k] = p; else delete s.policies[k];
  });
  if (!Array.isArray(s.claims)) s.claims = [];
  var seenClaim = {};
  s.claims = s.claims.map(_riskHealClaim).filter(function (c) {
    if (!c || seenClaim[c.eventId]) return false; /* 同一事件只留第一笔 */
    seenClaim[c.eventId] = true;
    return true;
  });
  if (!s.drills || typeof s.drills !== 'object' || Array.isArray(s.drills)) s.drills = {};
  Object.keys(s.drills).forEach(function (k) {
    var d = _riskHealDrill(s.drills[k], k);
    if (d) s.drills[k] = d; else delete s.drills[k];
  });
  if (!Array.isArray(s.log)) s.log = [];
  s.log = s.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (s.log.length > RISK_PARAMS.logCap) s.log = s.log.slice(s.log.length - RISK_PARAMS.logCap);
  if (!Array.isArray(s.incidents)) s.incidents = [];
  var seenIncident = {};
  s.incidents = s.incidents.map(_riskHealIncident).filter(function (x) {
    if (!x || seenIncident[x.id]) return false; /* 同一件事只留第一笔 */
    seenIncident[x.id] = true;
    return true;
  });
  if (s.incidents.length > RISK_PARAMS.incidentLogCap) {
    s.incidents = s.incidents.slice(s.incidents.length - RISK_PARAMS.incidentLogCap);
  }
  if (!Array.isArray(s.incidentArrears)) s.incidentArrears = [];
  s.incidentArrears = s.incidentArrears.map(_riskHealArrear).filter(Boolean);
  if (_riskNum(s.lastDay) == null) s.lastDay = _riskDay();
  if (_riskNum(s.lastTickDay) == null) s.lastTickDay = _riskDay();
  if (_riskNum(s.seq) == null) s.seq = 0;
  /* 旧记录参算迁移：只给没逐店记账的店记录补记号，幂等（有记号的
   * 原样留着），不改损失与赔付。函数在下方定义（声明提升）。 */
  _riskMigrateAggregateClaimBasis(s);
  return s;
}
function riskmgmtRestore() {
  var s = _riskPeek();
  if (!s) return false; /* 没这个键就不落键，开局样子照旧 */
  _riskHeal(s);
  return true;
}
function _riskLog(s, day, text, amount) {
  s.seq += 1;
  s.log.push({ id: 'risk' + s.seq, day: day, text: text, amount: Math.round(+amount || 0) });
  if (s.log.length > RISK_PARAMS.logCap) s.log.splice(0, s.log.length - RISK_PARAMS.logCap);
}
/* 待审理赔先占着保额：新理赔算剩余保额时要把它们扣掉，免得超赔。
 * 只占登记时那份保单的保额（policyEndDay 对得上才算），续保后的
 * 新保单不被旧单的待审拖住。 */
function _riskPendingReserved(s, kind, policyEndDay) {
  if (!s || !Array.isArray(s.claims)) return 0;
  return s.claims.reduce(function (sum, c) {
    if (!c || c.status !== '待审' || c.kind !== kind) return sum;
    if (policyEndDay != null && c.policyEndDay !== policyEndDay) return sum;
    return sum + Math.max(0, Math.round(+c.payoutYuan || 0));
  }, 0);
}

/* ================= 1) 全面风险地图（只读现算，不落键） ================= */
function _riskLevel(score) { return score >= 2 ? '高' : (score === 1 ? '中' : '低'); }
function riskmgmtMap() {
  var cash = _riskCash(), stores = _riskStoreCount(), loan = _riskLoanYuan();
  var food = _riskFoodSafety(), sup = _riskSuppliers(), rep = _riskReputation(), riv = _riskRivals();
  var peek = _riskPeek();
  var items = [];

  if (cash == null) {
    items.push({ key: 'cashflow', name: '现金流', level: '暂无', basis: '账上现金眼下读不到，这项先标暂无。' });
  } else {
    var perStore = stores ? cash / stores : null;
    var lv = (cash < 100000 || (perStore != null && perStore < 3000)) ? 2
      : ((cash < 500000 || (perStore != null && perStore < 10000)) ? 1 : 0);
    items.push({ key: 'cashflow', name: '现金流', level: _riskLevel(lv),
      basis: '账上现金 ' + _riskMoney(cash) + (stores ? '，' + stores + ' 家店摊下来每店约 ' + _riskMoney(perStore) : '，门店数暂无') +
        '。现金越薄，一次大额支出或一轮停业就越容易把账掏空。' });
  }

  if (loan == null || cash == null) {
    items.push({ key: 'debt', name: '负债', level: '暂无', basis: '借款或现金眼下读不到，这项先标暂无。' });
  } else {
    var ratio = cash > 0 ? loan / cash : (loan > 0 ? 99 : 0);
    var lv2 = ratio > 3 ? 2 : (ratio > 1 ? 1 : 0);
    items.push({ key: 'debt', name: '负债', level: _riskLevel(lv2),
      basis: '借款合计 ' + _riskMoney(loan) + '，是账上现金 ' + _riskMoney(cash) + ' 的 ' +
        (cash > 0 ? ratio.toFixed(1) : '—') + ' 倍。倍数越高，每月还本付息压得越重。' });
  }

  if (!food) {
    items.push({ key: 'foodsafety', name: '食安', level: '暂无', basis: '门店档案里眼下没有食安方面的读数，这项先标暂无。' });
  } else {
    var pct = food.avg / food.scale * 100, minPct = food.min / food.scale * 100;
    var lv3 = (pct < 70 || minPct < 60) ? 2 : ((pct < 85 || minPct < 75) ? 1 : 0);
    var foodBasis = food.source === 'stars'
      ? '食安公示平均 ' + food.avg.toFixed(1) + ' 星（' + food.count + ' 家店），最低一家 ' +
        food.min.toFixed(1) + ' 星。最低的那家就是最容易出事的那家。'
      : (food.source === 'health'
        ? '门店健康平均 ' + food.avg.toFixed(1) + ' 分（' + food.count + ' 家店，满分 100），最低一家 ' +
          food.min.toFixed(1) + ' 分。食安星还没公示，先按健康看，最低的那家就是最容易出事的那家。'
        : '门店评分平均 ' + food.avg.toFixed(1) + '（' + food.count + ' 家店，满分 5），最低一家 ' +
          food.min.toFixed(1) + '。食安星还没公示，先按评分看，最低的那家就是最容易出事的那家。');
    items.push({ key: 'foodsafety', name: '食安', level: _riskLevel(lv3), basis: foodBasis });
  }

  if (!sup) {
    items.push({ key: 'supply', name: '供应链', level: '暂无', basis: '供应商名册眼下读不到，这项先标暂无。' });
  } else {
    var lv4 = (sup.count < 3 || (sup.minRel != null && sup.minRel < 40)) ? 2
      : ((sup.count < 6 || (sup.avgRel != null && sup.avgRel < 60)) ? 1 : 0);
    items.push({ key: 'supply', name: '供应链', level: _riskLevel(lv4),
      basis: '名册里 ' + sup.count + ' 家供应商' +
        (sup.avgRel != null ? '，关系平均 ' + Math.round(sup.avgRel) + '、最低 ' + Math.round(sup.minRel) : '，关系读数暂无') +
        '。家数越少、关系越淡，一家断供就越没得换。' });
  }

  if (!rep) {
    items.push({ key: 'reputation', name: '舆情', level: '暂无', basis: '顾客口碑读数眼下读不到，这项先标暂无。' });
  } else {
    var rpct = rep.avg / rep.scale * 100;
    var lv5 = rpct < 60 ? 2 : (rpct < 75 ? 1 : 0);
    items.push({ key: 'reputation', name: '舆情', level: _riskLevel(lv5),
      basis: '顾客口碑平均 ' + rep.avg.toFixed(1) + '（满分 ' + rep.scale + '，' +
        (rep.storeCount ? rep.storeCount + ' 家店、' : '') + '读到 ' + rep.count +
        ' 处），最低 ' + rep.min.toFixed(1) + '。口碑越低，一次投诉越容易发酵成一波差评。' });
  }

  if (!riv) {
    items.push({ key: 'competition', name: '对手竞争', level: '暂无', basis: '对手那边的家数眼下读不到，这项先标暂无。' });
  } else {
    var rivStores = riv.stores || 0, rivBrands = riv.brands || 0;
    var lv6 = (rivStores >= 8 || rivBrands >= 6) ? 2 : ((rivStores >= 3 || rivBrands >= 3) ? 1 : 0);
    items.push({ key: 'competition', name: '对手竞争', level: _riskLevel(lv6),
      basis: '对手品牌 ' + (riv.brands == null ? '暂无' : riv.brands + ' 个') + '、对手门店 ' +
        (riv.stores == null ? '暂无' : riv.stores + ' 家') + '。贴身开店与打价格战的对手越多，客流被分走得越快。' });
  }

  var kinds = Object.keys(RISK_PARAMS.insurance);
  var covered = kinds.filter(function (k) {
    var p = peek && peek.policies ? peek.policies[k] : null;
    return p && p.status === '生效中' && _riskDay() <= p.endDay;
  });
  var lv7 = covered.length === 0 ? 2 : (covered.length < kinds.length ? 1 : 0);
  items.push({ key: 'coverage', name: '保障缺口', level: _riskLevel(lv7),
    basis: '三类保险眼下生效 ' + covered.length + ' 类' +
      (covered.length ? '（' + covered.map(function (k) { return RISK_PARAMS.insurance[k].name; }).join('、') + '）' : '') +
      '。没投保的那类真出事，损失全得自己扛。' });

  var worst = null;
  items.forEach(function (it) {
    if (it.level === '暂无') return;
    var sc = it.level === '高' ? 2 : (it.level === '中' ? 1 : 0);
    if (worst == null || sc > worst) worst = sc;
  });
  return { day: _riskDay(), items: items,
    overall: worst == null ? '暂无' : _riskLevel(worst),
    storeCount: stores, cashYuan: cash, loanYuan: loan };
}

/* ================= 2) 保险组合 ================= */
/* 一家店日营收落哪一档：读不到或不是正数返回 null。逐店记账的店
 * 读不到时调用方按中档算并明示家数；没逐店记账的店读不到时先按
 * 城市与规模估算（见 _riskAggregateEstimatedRevenueYuan）。 */
function _riskPremiumTierOf(dailyRevenueYuan) {
  var rev = _riskNum(dailyRevenueYuan);
  if (rev == null || rev <= 0) return null;
  var th = RISK_PARAMS.premiumTierThresholdsYuan;
  if (rev < th.lowBelowDailyRevenueYuan) return 'low';
  if (rev < th.highFromDailyRevenueYuan) return 'mid';
  return 'high';
}
function _riskCleanTierBreakdown(list) {
  if (!Array.isArray(list) || !list.length) return null;
  var byTier = {};
  list.forEach(function (e) {
    if (!e || typeof e !== 'object' || !RISK_PARAMS.premiumTierLabels[e.tier]) return;
    if (_riskNum(e.storeCount) == null || e.storeCount < 0) return;
    if (_riskNum(e.premiumPerStoreYuan) == null || e.premiumPerStoreYuan < 0) return;
    byTier[e.tier] = { tier: e.tier, label: RISK_PARAMS.premiumTierLabels[e.tier],
      storeCount: Math.round(e.storeCount),
      premiumPerStoreYuan: Math.round(e.premiumPerStoreYuan),
      premiumYuan: Math.round(e.storeCount) * Math.round(e.premiumPerStoreYuan) };
  });
  var out = ['low', 'mid', 'high'].filter(function (t) { return byTier[t]; })
    .map(function (t) { return byTier[t]; });
  return out.length ? out : null;
}
function _riskCleanEstimateBasis(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  if (_riskNum(b.count) == null || b.count < 0) return null;
  var numOrNull = function (v) {
    return (_riskNum(v) != null && v >= 0) ? Math.round(v) : null;
  };
  var shareOrNull = function (v) {
    return (_riskNum(v) != null && v >= 0 && v <= 1) ? v : null;
  };
  return { count: Math.round(b.count),
    estimatedAvgDailyRevenueYuan: numOrNull(b.estimatedAvgDailyRevenueYuan),
    previousAvgDailyRevenueYuan: numOrNull(b.previousAvgDailyRevenueYuan),
    detailedStoreCount: numOrNull(b.detailedStoreCount),
    claimsIncidentCount: numOrNull(b.claimsIncidentCount),
    claimsPayoutYuan: numOrNull(b.claimsPayoutYuan),
    /* 参算构成（v2.62）：投保时记下的新旧几起与各自占多少
     * 原样留着，旧保单没有这几项读作暂无，保费不回改。 */
    claimsCurrentCount: numOrNull(b.claimsCurrentCount),
    claimsRestoredCount: numOrNull(b.claimsRestoredCount),
    claimsLegacyCount: numOrNull(b.claimsLegacyCount),
    /* 来历不明的旧记录几起（v2.63）：投保时记下，旧保单没有
     * 这一项读作暂无，保费不回改。 */
    claimsUnknownCount: numOrNull(b.claimsUnknownCount),
    claimsNewShare: shareOrNull(b.claimsNewShare),
    claimsLegacyShare: shareOrNull(b.claimsLegacyShare),
    claimsBlendWeight: shareOrNull(b.claimsBlendWeight),
    text: typeof b.text === 'string' ? b.text.slice(0, 900) : '' };
}
function _riskAggregateScaleFactor(store) {
  var cfg = RISK_PARAMS.aggregatePremiumEstimate;
  function ratio(v, ref) {
    return (_riskNum(v) != null && v > 0 && ref > 0) ? v / ref : 1;
  }
  var scale = cfg.seatsWeight * ratio(store && store.seats, cfg.seatsRef) +
    cfg.areaWeight * ratio(store && store.area, cfg.areaRef) +
    cfg.staffWeight * ratio(store && store.staff, cfg.staffRef);
  return Math.max(cfg.scaleMin, Math.min(cfg.scaleMax, scale));
}
function _riskAggregateCityFactor(store) {
  var cfg = RISK_PARAMS.aggregatePremiumEstimate;
  return (store && typeof store.city === 'string' &&
      _riskNum(cfg.cityFactor[store.city]) != null)
    ? cfg.cityFactor[store.city] : cfg.defaultCityFactor;
}
/* 校准前的估算（v2.60 口径）：基准日营收乘城市系数乘规模系数。 */
function _riskAggregatePreviousEstimatedRevenueYuan(store) {
  var cfg = RISK_PARAMS.aggregatePremiumEstimate;
  return Math.round(cfg.baseDailyRevenueYuan *
    _riskAggregateCityFactor(store) * _riskAggregateScaleFactor(store));
}
/* 逐店记账的店真实日营收锚点：守卫读取门店档案，读不到就是没有，
 * 不编数。同城均值与全部均值都备着，调用方优先用同城。 */
function _riskDetailedRevenueAnchors() {
  var list = _riskStoreList() || [];
  var byCity = {}, totalCount = 0, totalSum = 0;
  list.forEach(function (st) {
    if (!st || typeof st !== 'object') return;
    if (st.status === '已关闭' || st.status === '关闭') return;
    var rev = _riskNum(st.revenue);
    if (rev == null || rev <= 0) return;
    totalCount += 1;
    totalSum += rev;
    var city = typeof st.city === 'string' && st.city ? st.city : '';
    if (city) {
      if (!byCity[city]) byCity[city] = { city: city, count: 0, sumYuan: 0 };
      byCity[city].count += 1;
      byCity[city].sumYuan += rev;
    }
  });
  Object.keys(byCity).forEach(function (city) {
    byCity[city].meanDailyRevenueYuan =
      Math.round(byCity[city].sumYuan / byCity[city].count);
    delete byCity[city].sumYuan;
  });
  return { detailedStoreCount: totalCount, byCity: byCity,
    overallMeanDailyRevenueYuan: totalCount
      ? Math.round(totalSum / totalCount) : null };
}
/* 这些店以往出险理赔记录的参算判读（v2.62 旧记录迁移）：
 * 每起记录分三类——
 *  current：出事时就按真实日营收或校准估算日营收折算
 *    （记录里记着当时日营收，或文案里写着校准估算日营收）；
 *  restored：旧记录，但台账字段能算回真实停业损失——记着
 *    当时日营收而损失还是按 ¥6,000 折的、理赔单损失与天数
 *    对得上、或折回日营收明显不是 ¥6,000（按 ¥6,000 折的
 *    只会折回 ¥6,000），按真实数全额参算；
 *  legacy：还原不了的旧记录（没记号、折回正好 ¥6,000，
 *    或损失/天数记不清），记作早先按 ¥6,000 折算，逐步
 *    降权、真实记录满三起后退出参算。
 * 判读只读字段、不改历史损失与赔付；记号由迁移补记，
 * 降权按眼下记录现算，重复读档不重复降。
 * 来历记号（v2.63，claimBasisSource）再写清这笔的折算
 * 来历是怎么定下的：recorded 出事当时就记下的（当时日
 * 营收正好 ¥6,000 也是真实数，与旧记录分得开）；ledger
 * 按台账上留下的数判读补记的（记着当时日营收、文案写着
 * 校准估算日营收、损失与天数折回的不是 ¥6,000，或文案
 * 明写早先按 ¥6,000 折的）；prior-mark 此前已记下这笔
 * 的折算来历、这次只是把来历记号补齐；unknown 台账上
 * 没留下能判读的记号、来历不明（折回正好 ¥6,000 又没
 * 别的记号，或损失天数记不清），仍按旧记录降权。 */
function _riskClaimBasisSourceOk(source, basis) {
  if (['recorded', 'ledger', 'prior-mark'].indexOf(source) >= 0) {
    return ['current', 'restored', 'legacy'].indexOf(basis) >= 0;
  }
  return source === 'unknown' && basis === 'legacy';
}
function _riskClaimBasisSourceLabel(source) {
  if (source === 'recorded') return '出事当时就记下了这笔的折算来历';
  if (source === 'ledger') return '按台账上留下的数判读补记的';
  if (source === 'prior-mark') return '此前已记下这笔的折算来历';
  if (source === 'unknown') return '台账上没留下能判读的记号，来历不明';
  return '';
}
function _riskClaimBasisLabel(basis, source) {
  if (basis === 'current') return '按当时真实或校准估算日营收折算';
  if (basis === 'restored') return '旧记录，已按台账记下的真实停业损失算回';
  if (basis === 'legacy') {
    return '早先按 ¥6,000 日营收折算的旧记录' +
      (source === 'unknown'
        ? '，来历不明（台账上没留下能判读的记号，分不清当时' +
          '日营收是不是正好 ¥6,000）'
        : '');
  }
  return '';
}
function _riskPctText(share) {
  var pct = Math.round((+share || 0) * 1000) / 10;
  return (pct % 1 === 0 ? String(Math.round(pct)) : pct.toFixed(1)) + '%';
}
function _riskClassifyAggregateRecord(src, linkedClaim) {
  var baseline = RISK_PARAMS.incidentFallbackDailyRevenueYuan;
  var type = RISK_PARAMS.incidents[src.type] ? src.type
    : (linkedClaim && RISK_PARAMS.incidents[linkedClaim.incidentType]
      ? linkedClaim.incidentType : null);
  var cfg = type ? RISK_PARAMS.incidents[type] : null;
  var rate = cfg ? cfg.interruptionRevenueRate : 0;
  var days = (_riskNum(src.affectedDays) != null && src.affectedDays > 0)
    ? src.affectedDays
    : (linkedClaim && _riskNum(linkedClaim.affectedDays) != null &&
        linkedClaim.affectedDays > 0 ? linkedClaim.affectedDays
      : ((_riskNum(src.untilDay) != null && _riskNum(src.day) != null &&
          src.untilDay > src.day) ? src.untilDay - src.day : null));
  var loss = (_riskNum(src.interruptionLossYuan) != null &&
      src.interruptionLossYuan > 0) ? src.interruptionLossYuan
    : (linkedClaim && _riskNum(linkedClaim.lossYuan) != null &&
        linkedClaim.lossYuan > 0 ? linkedClaim.lossYuan : null);
  var daily = (_riskNum(src.dailyRevenueYuan) != null && src.dailyRevenueYuan > 0)
    ? src.dailyRevenueYuan
    : (linkedClaim && _riskNum(linkedClaim.dailyRevenueYuan) != null &&
        linkedClaim.dailyRevenueYuan > 0 ? linkedClaim.dailyRevenueYuan : null);
  var textDaily = null;
  var textSaysBaseline = false;
  if (typeof src.text === 'string') {
    var m = src.text.match(/校准估算日营收\s*¥\s*([\d,]+)/);
    if (m) textDaily = parseInt(m[1].replace(/,/g, ''), 10) || null;
    /* 文案明写早先一律按 ¥6,000 折的，是能判读的记号；
     * 写着校准估算日营收的不算这一类（那是按估算折的）。 */
    textSaysBaseline = !m &&
      /(?:早先|一律|按)\s*¥?\s*6,?000\s*(?:元)?\s*(?:日营收)?\s*折算/.test(src.text);
  }
  var marked = ['current', 'restored', 'legacy'].indexOf(src.claimBasis) >= 0
    ? src.claimBasis
    : (linkedClaim &&
        ['current', 'restored', 'legacy'].indexOf(linkedClaim.claimBasis) >= 0
        ? linkedClaim.claimBasis : null);
  var markedSource = _riskClaimBasisSourceOk(src.claimBasisSource, marked)
    ? src.claimBasisSource
    : (linkedClaim &&
        _riskClaimBasisSourceOk(linkedClaim.claimBasisSource, marked)
        ? linkedClaim.claimBasisSource : null);
  var impliedFromLoss = (loss != null && days != null && rate > 0)
    ? loss / (days * rate) : null;
  /* 损失按百元取整，折回日营收的容差随天数与比例放宽。 */
  var tol = (days != null && rate > 0) ? 50 / (days * rate) + 0.5 : 0.5;
  var isBaselineLoss = impliedFromLoss != null &&
    Math.abs(impliedFromLoss - baseline) <= tol;
  var basis, implied;
  if (marked) {
    basis = marked;
    if (basis === 'legacy') {
      implied = impliedFromLoss != null ? baseline : null;
    } else if (daily != null && (loss == null || isBaselineLoss)) {
      implied = daily;
    } else if (impliedFromLoss != null) {
      implied = impliedFromLoss;
    } else {
      implied = daily != null ? daily : textDaily;
    }
  } else if (daily != null) {
    /* 记着当时日营收：损失与它对得上是当时就按这个数折的；
     * 损失还是 ¥6,000 折的、或与日营收对不上但真实损失在
     * 台账里，都按真实数算回。 */
    var matchesDaily = (loss != null && days != null && rate > 0)
      ? Math.abs(loss - Math.round(days * daily * rate / 100) * 100) <= 50
      : false;
    if (loss == null || matchesDaily) {
      basis = 'current'; implied = daily;
    } else {
      basis = 'restored';
      implied = isBaselineLoss ? daily : impliedFromLoss;
    }
  } else if (textDaily != null) {
    if (loss != null && !isBaselineLoss) {
      basis = 'current'; implied = impliedFromLoss;
    } else if (isBaselineLoss && Math.abs(textDaily - baseline) > tol) {
      basis = 'restored'; implied = textDaily;
    } else {
      basis = 'current'; implied = textDaily;
    }
  } else if (impliedFromLoss != null) {
    if (isBaselineLoss) {
      basis = 'legacy'; implied = baseline;
    } else {
      basis = 'restored'; implied = impliedFromLoss;
    }
  } else {
    basis = 'legacy'; implied = null;
  }
  /* 来历记号：已记下的原样认；没记下的按能判读的台账字段
   * 补，判不了的明示来历不明。参算与降权只看 basis，
   * 来历记号不改变任何一笔的份量。 */
  var source, evidence;
  if (markedSource) {
    source = markedSource;
  } else if (basis === 'legacy') {
    source = textSaysBaseline ? 'ledger' : 'unknown';
  } else if (marked && basis === 'current') {
    source = 'prior-mark';
  } else {
    source = 'ledger';
  }
  if (source === 'recorded') evidence = 'at-incident';
  else if (source === 'prior-mark') evidence = 'prior-mark';
  else if (source === 'unknown') evidence = 'none';
  else if (daily != null) evidence = 'daily-revenue';
  else if (textDaily != null) evidence = 'ledger-text';
  else if (textSaysBaseline) evidence = 'baseline-text';
  else if (impliedFromLoss != null) evidence = 'loss-and-days';
  else evidence = 'none';
  return { type: type, basis: basis, marked: !!marked,
    claimBasisSource: source, claimBasisEvidence: evidence,
    sourceMarked: !!markedSource,
    impliedDailyRevenueYuan: implied != null && implied > 0
      ? Math.round(implied) : null,
    interruptionLossYuan: loss != null ? Math.round(loss) : null,
    affectedDays: days != null ? Math.round(days) : null,
    eligible: implied != null && implied > 0 };
}
/* 逐起没逐店记账的店出险记录（含出事记录已滚出留存、只剩理赔单的
 * 孤单：按理赔单的损失与天数判读，不与出事记录重复算）。 */
function _riskAggregateClaimRecords(state) {
  var incidents = state && Array.isArray(state.incidents) ? state.incidents : [];
  var claims = state && Array.isArray(state.claims) ? state.claims : [];
  var claimById = {};
  claims.forEach(function (c) {
    if (c && typeof c.eventId === 'string') claimById[c.eventId] = c;
  });
  var linkedIds = {};
  var records = [];
  incidents.filter(function (x) {
    return x && x.aggregate && RISK_PARAMS.incidents[x.type];
  }).forEach(function (x) {
    var ids = Array.isArray(x.claimEventIds) ? x.claimEventIds.slice() : [];
    ids.push(x.id + '-interruption');
    ids.forEach(function (id) { linkedIds[id] = true; });
    var linked = null;
    ids.forEach(function (id) {
      var c = claimById[id];
      if (!linked && c && (c.kind === 'interruption' ||
          (typeof id === 'string' && /-interruption$/.test(id)))) linked = c;
    });
    var judged = _riskClassifyAggregateRecord(x, linked);
    /* 记号齐全才算迁移过：出事记录与停业理赔单都要有记号；
     * 来历记号同理，两边都记下了才算补齐。 */
    judged.marked = ['current', 'restored', 'legacy'].indexOf(x.claimBasis) >= 0 &&
      (!linked ||
        ['current', 'restored', 'legacy'].indexOf(linked.claimBasis) >= 0);
    judged.sourceMarked =
      _riskClaimBasisSourceOk(x.claimBasisSource, judged.basis) &&
      (!linked ||
        _riskClaimBasisSourceOk(linked.claimBasisSource, judged.basis));
    records.push({ id: x.id, incidentId: x.id,
      claimEventId: linked ? linked.eventId : null,
      day: _riskNum(x.day) != null ? x.day : null,
      storeName: typeof x.storeName === 'string' ? x.storeName : '',
      city: typeof x.city === 'string' ? x.city : '',
      type: judged.type, basis: judged.basis, marked: judged.marked,
      claimBasisSource: judged.claimBasisSource,
      claimBasisSourceLabel: _riskClaimBasisSourceLabel(judged.claimBasisSource),
      claimBasisEvidence: judged.claimBasisEvidence,
      sourceMarked: judged.sourceMarked,
      basisLabel: _riskClaimBasisLabel(judged.basis, judged.claimBasisSource),
      impliedDailyRevenueYuan: judged.impliedDailyRevenueYuan,
      interruptionLossYuan: judged.interruptionLossYuan,
      affectedDays: judged.affectedDays, eligible: judged.eligible,
      totalLossYuan: Math.max(0, Math.round(+x.totalLossYuan || 0)) });
  });
  claims.forEach(function (c) {
    if (!c || typeof c.eventId !== 'string' || linkedIds[c.eventId]) return;
    if (c.eventId.indexOf('INCAGG-') !== 0 ||
        !/-interruption$/.test(c.eventId)) return;
    if (c.kind !== 'interruption' && c.eventKind !== '停业') return;
    var judged = _riskClassifyAggregateRecord({
      type: c.incidentType, day: c.day, affectedDays: c.affectedDays,
      interruptionLossYuan: c.lossYuan,
      dailyRevenueYuan: c.dailyRevenueYuan, claimBasis: c.claimBasis,
      claimBasisSource: c.claimBasisSource }, c);
    records.push({ id: c.eventId, incidentId: null,
      claimEventId: c.eventId,
      day: _riskNum(c.day) != null ? c.day : null,
      storeName: typeof c.storeName === 'string' ? c.storeName : '',
      city: typeof c.city === 'string' ? c.city : '',
      type: judged.type, basis: judged.basis, marked: judged.marked,
      claimBasisSource: judged.claimBasisSource,
      claimBasisSourceLabel: _riskClaimBasisSourceLabel(judged.claimBasisSource),
      claimBasisEvidence: judged.claimBasisEvidence,
      sourceMarked: judged.sourceMarked,
      basisLabel: _riskClaimBasisLabel(judged.basis, judged.claimBasisSource),
      impliedDailyRevenueYuan: judged.impliedDailyRevenueYuan,
      interruptionLossYuan: judged.interruptionLossYuan,
      affectedDays: judged.affectedDays, eligible: judged.eligible,
      totalLossYuan: Math.max(0, Math.round(+c.lossYuan || 0)) });
  });
  var payoutYuan = claims.reduce(function (sum, c) {
    if (!c || c.status === '拒赔') return sum;
    if (!linkedIds[c.eventId] &&
        !(typeof c.eventId === 'string' && c.eventId.indexOf('INCAGG-') === 0)) {
      return sum;
    }
    return sum + Math.max(0, Math.round(+c.payoutYuan || 0));
  }, 0);
  return { records: records, payoutYuan: payoutYuan };
}
function _riskAggregateClaimCompositionText(a) {
  if (!a || !a.incidentCount) return '';
  var text = '参算构成：能折算的 ' + a.eligibleCount + ' 起里，按真实停业损失折算的 ' +
    a.newCount + ' 起占 ' + _riskPctText(a.newShare) +
    (a.blended ? '（占估算 ' + _riskPctText(a.blendWeight * a.newShare) + '）' : '') +
    '，早先按 ¥6,000 日营收折算的 ' + a.legacyCount + ' 起占 ' +
    _riskPctText(a.legacyShare) +
    (a.blended ? '（占估算 ' + _riskPctText(a.blendWeight * a.legacyShare) + '）' : '');
  if (a.restoredCount > 0) {
    text += '；按真实数算的里面有 ' + a.restoredCount +
      ' 起是旧记录，台账记下的真实停业损失还在，按真实数算回来了';
  }
  if (a.legacyCount > 0) {
    if (a.legacyRetired) {
      text += '；按真实数折算的记录已经满 ' +
        RISK_PARAMS.aggregatePremiumEstimate.calibration
          .legacyClaimRetireAfterTrueIncidents +
        ' 起，早先按 ¥6,000 折算的旧记录已经退出参算，台账与已赔的钱都不回头改';
    } else if (a.newCount > 0) {
      text += '；每起旧记录眼下按 ' + _riskPctText(a.legacyWeightPerIncident) +
        ' 参算，往后每多一起按真实数折算的记录再减半，满 ' +
        RISK_PARAMS.aggregatePremiumEstimate.calibration
          .legacyClaimRetireAfterTrueIncidents + ' 起后旧记录退出参算';
    } else {
      text += '；眼下还没有按真实数折算的记录，旧记录先全额参算，往后每多一起' +
        '按真实数折算的记录，旧记录参算就减半，满 ' +
        RISK_PARAMS.aggregatePremiumEstimate.calibration
          .legacyClaimRetireAfterTrueIncidents + ' 起后退出参算';
    }
  }
  if (a.unknownCount > 0) {
    text += '；旧记录里有 ' + a.unknownCount +
      ' 起台账上没留下能判读的记号，来历不明，分不清当时日营收' +
      '是不是正好 ¥6,000，眼下仍按旧记录参算、往后逐步退下去，' +
      '不拿它冒充真实数';
  }
  if (a.unusableCount > 0) {
    text += '；另有 ' + a.unusableCount +
      ' 起旧记录记不清停业损失或天数，算不回真实数，不拿来参算';
  }
  return text;
}
/* 这些店以往出险理赔实际记录：停业损失按受影响天数与固定
 * 开支比例折回日营收，理赔金额照台账加。记录不够三起只
 * 明示、不拿来改估算，免得一两起事故带偏整份报价。旧记录
 * 按上方判读分新旧加权：真实记录全额，旧记录逐步降权，
 * 参算总截数仍封顶 claimBlendWeight。只读，不落键。 */
function _riskAggregateClaimAnchor() {
  var cal = RISK_PARAMS.aggregatePremiumEstimate.calibration;
  var found = _riskAggregateClaimRecords(_riskPeek());
  var records = found.records;
  var eligible = records.filter(function (r) { return r.eligible; });
  var currentCount = eligible.filter(function (r) {
    return r.basis === 'current';
  }).length;
  var restoredCount = eligible.filter(function (r) {
    return r.basis === 'restored';
  }).length;
  var legacyCount = eligible.filter(function (r) {
    return r.basis === 'legacy';
  }).length;
  var newCount = currentCount + restoredCount;
  /* 来历记号构成（v2.63，只数能折算参算的）：出事当时记下
   * 的、按台账判读补记的、此前已记下的、来历不明的。 */
  var sourceCount = function (source) {
    return eligible.filter(function (r) {
      return r.claimBasisSource === source;
    }).length;
  };
  var recordedCount = sourceCount('recorded');
  var ledgerCount = sourceCount('ledger');
  var priorMarkCount = sourceCount('prior-mark');
  var unknownCount = sourceCount('unknown');
  var legacyRetired = legacyCount > 0 &&
    newCount >= cal.legacyClaimRetireAfterTrueIncidents;
  var legacyWeightPerIncident = legacyRetired ? 0
    : Math.pow(cal.legacyClaimDecayPerTrueIncident, newCount);
  var newWeight = newCount;
  var legacyWeight = legacyCount * legacyWeightPerIncident;
  var totalWeight = newWeight + legacyWeight;
  var blended = eligible.length >= cal.claimMinIncidents && totalWeight > 0;
  var blendWeight = blended ? cal.claimBlendWeight : 0;
  var weightedSum = 0, newSum = 0, legacySum = 0;
  eligible.forEach(function (r) {
    r.weight = r.basis === 'legacy' ? legacyWeightPerIncident : 1;
    r.shareOfClaims = totalWeight > 0 ? r.weight / totalWeight : 0;
    r.shareOfEstimate = blendWeight * r.shareOfClaims;
    weightedSum += r.weight * r.impliedDailyRevenueYuan;
    if (r.basis === 'legacy') legacySum += r.impliedDailyRevenueYuan;
    else newSum += r.impliedDailyRevenueYuan;
  });
  records.forEach(function (r) {
    if (!r.eligible) {
      r.weight = 0; r.shareOfClaims = 0; r.shareOfEstimate = 0;
    }
  });
  var anchor = { incidentCount: records.length,
    eligibleCount: eligible.length,
    unusableCount: records.length - eligible.length,
    currentCount: currentCount, restoredCount: restoredCount,
    legacyCount: legacyCount, newCount: newCount,
    recordedCount: recordedCount, ledgerCount: ledgerCount,
    priorMarkCount: priorMarkCount, unknownCount: unknownCount,
    newWeight: newWeight, legacyWeight: legacyWeight,
    totalWeight: totalWeight,
    legacyWeightPerIncident: legacyWeightPerIncident,
    legacyRetired: legacyRetired,
    newShare: totalWeight > 0 ? newWeight / totalWeight : 0,
    legacyShare: totalWeight > 0 ? legacyWeight / totalWeight : 0,
    blendWeight: blendWeight,
    totalLossYuan: records.reduce(function (sum, r) {
      return sum + r.totalLossYuan;
    }, 0),
    payoutYuan: found.payoutYuan,
    impliedDailyRevenueMeanYuan: totalWeight > 0
      ? Math.round(weightedSum / totalWeight) : null,
    newImpliedDailyRevenueMeanYuan: newCount
      ? Math.round(newSum / newCount) : null,
    legacyImpliedDailyRevenueMeanYuan: legacyCount
      ? Math.round(legacySum / legacyCount) : null,
    blended: blended,
    records: records };
  anchor.compositionText = _riskAggregateClaimCompositionText(anchor);
  return anchor;
}
/* 参算构成只读出口：新旧几起、各自占多少、旧记录降到几成。
 * 只读不落键不动现金，没投保没理赔就是全零。 */
function riskmgmtAggregateClaimComposition() {
  return _riskAggregateClaimAnchor();
}
/* 旧记录迁移落记号：只给还没记号的没逐店记账的店出事记录与停业
 * 理赔单补参算记号与来历记号（v2.63），有记号的原样留着
 * （幂等）；不改任何损失、赔付与日期。降权不落账、按眼下
 * 记录现算，重复迁移不会重复降权。返回这次新补了几起的
 * 参算记号（来历记号补了几起由调用方按 sourceMarked 数）。 */
function _riskMigrateAggregateClaimBasis(s) {
  if (!s || typeof s !== 'object') return 0;
  var found = _riskAggregateClaimRecords(s);
  var incidentById = {}, claimById = {};
  (Array.isArray(s.incidents) ? s.incidents : []).forEach(function (x) {
    if (x && x.id) incidentById[x.id] = x;
  });
  (Array.isArray(s.claims) ? s.claims : []).forEach(function (c) {
    if (c && c.eventId) claimById[c.eventId] = c;
  });
  var migrated = 0;
  found.records.forEach(function (r) {
    var stamped = false;
    var inc = r.incidentId ? incidentById[r.incidentId] : null;
    if (inc && inc.aggregate &&
        ['current', 'restored', 'legacy'].indexOf(inc.claimBasis) < 0) {
      inc.claimBasis = r.basis; stamped = true;
    }
    var claim = r.claimEventId ? claimById[r.claimEventId] : null;
    if (claim &&
        ['current', 'restored', 'legacy'].indexOf(claim.claimBasis) < 0) {
      claim.claimBasis = r.basis; stamped = true;
    }
    /* 来历记号补齐：已记下的原样留着，缺的按这次判读补；
     * 出事记录与理赔单写同一份，往后不用再猜。 */
    if (inc && inc.aggregate &&
        !_riskClaimBasisSourceOk(inc.claimBasisSource, r.basis)) {
      inc.claimBasisSource = r.claimBasisSource;
    }
    if (claim &&
        !_riskClaimBasisSourceOk(claim.claimBasisSource, r.basis)) {
      claim.claimBasisSource = r.claimBasisSource;
    }
    if (stamped) migrated += 1;
  });
  return migrated;
}
function riskmgmtMigrateAggregateClaims() {
  var s = _riskPeek();
  if (!s) {
    return { ok: true, changed: false, migratedCount: 0,
      sourceMarkedCount: 0,
      composition: _riskAggregateClaimAnchor(),
      text: '还没有这类店的出险理赔记录，没有旧记录要对。' };
  }
  var before = _riskAggregateClaimRecords(s).records;
  var unstamped = before.filter(function (r) { return !r.marked; }).length;
  var sourceUnstamped = before
    .filter(function (r) { return !r.sourceMarked; }).length;
  _riskHeal(s);
  var composition = _riskAggregateClaimAnchor();
  var changed = unstamped > 0 || sourceUnstamped > 0;
  return { ok: true, changed: changed, migratedCount: unstamped,
    sourceMarkedCount: sourceUnstamped,
    composition: composition,
    text: changed
      ? '旧记录已经逐笔对过台账、补齐了来历：' +
        composition.compositionText +
        '。历史损失与已赔的钱都没有改。'
      : '旧记录此前已经迁移过了，这次没有重复迁移，保费也没有重复降。' +
        (composition.compositionText
          ? composition.compositionText + '。' : '') };
}
/* 一家没逐店记账的店的校准估算明细：估算值、校准前估算值、依据都
 * 明示。锚点优先同城逐店记账的店真实日营收均值（城市影响已经在
 * 均值里，不再乘城市系数），没有同城用全部逐店记账的店均值再乘
 * 城市系数，都读不到维持校准前估算。 */
function _riskAggregateEstimateDetail(store, anchors, claimAnchor) {
  var cfg = RISK_PARAMS.aggregatePremiumEstimate;
  var cal = cfg.calibration;
  anchors = anchors || _riskDetailedRevenueAnchors();
  claimAnchor = claimAnchor || _riskAggregateClaimAnchor();
  var city = store && typeof store.city === 'string' ? store.city : '';
  var scale = _riskAggregateScaleFactor(store);
  var cityFactor = _riskAggregateCityFactor(store);
  var sameCity = city ? anchors.byCity[city] : null;
  var basis, anchorRaw, anchorCount, cityApplied, basisLabel;
  if (sameCity) {
    basis = 'same-city';
    anchorRaw = sameCity.meanDailyRevenueYuan;
    anchorCount = sameCity.count;
    cityApplied = 1;
    basisLabel = '按' + city + ' ' + sameCity.count +
      ' 家逐店记账门店的真实日营收均值 ' + _riskMoney(anchorRaw) +
      ' 对照，再按这家店的座位、面积与员工规模估算';
  } else if (anchors.overallMeanDailyRevenueYuan != null) {
    basis = 'overall';
    anchorRaw = anchors.overallMeanDailyRevenueYuan;
    anchorCount = anchors.detailedStoreCount;
    cityApplied = cityFactor;
    basisLabel = (city ? city + '没有逐店记账门店的真实日营收可对照，' : '') +
      '按全部 ' + anchors.detailedStoreCount + ' 家逐店记账门店的真实日营收均值 ' +
      _riskMoney(anchorRaw) + ' 对照，再按所在城市与这家店规模估算';
  } else {
    basis = 'fallback';
    anchorRaw = cfg.baseDailyRevenueYuan;
    anchorCount = 0;
    cityApplied = cityFactor;
    basisLabel = '读不到逐店记账门店的真实日营收，维持按所在城市与店面规模估算' +
      '（基准日营收 ' + _riskMoney(cfg.baseDailyRevenueYuan) + '）';
  }
  if (claimAnchor.blended && claimAnchor.impliedDailyRevenueMeanYuan != null) {
    anchorRaw = anchorRaw * (1 - claimAnchor.blendWeight) +
      claimAnchor.impliedDailyRevenueMeanYuan * claimAnchor.blendWeight;
    basisLabel += '，并参了这些店以往 ' + claimAnchor.incidentCount +
      ' 起出险理赔记录（停业损失折回日营收约 ' +
      _riskMoney(claimAnchor.impliedDailyRevenueMeanYuan) + '；' +
      claimAnchor.compositionText + '）';
    if (basis === 'fallback') basis = 'claims';
  } else if (claimAnchor.incidentCount > 0) {
    basisLabel += '；这些店以往出险理赔记录还少，先不拿来改估算（' +
      claimAnchor.compositionText + '）';
  }
  var anchorYuan = Math.round(Math.max(
    cfg.baseDailyRevenueYuan * cal.anchorRatioMin,
    Math.min(cfg.baseDailyRevenueYuan * cal.anchorRatioMax, anchorRaw)));
  var estimated = Math.round(anchorYuan * cityApplied * scale);
  var previous = _riskAggregatePreviousEstimatedRevenueYuan(store);
  return { storeId: store && store.id != null ? String(store.id) : null,
    storeName: store && typeof store.name === 'string' ? store.name : '',
    city: city,
    estimatedDailyRevenueYuan: estimated,
    previousEstimatedDailyRevenueYuan: previous,
    tier: _riskPremiumTierOf(estimated),
    previousTier: _riskPremiumTierOf(previous),
    basis: basis, basisLabel: basisLabel,
    anchorYuan: anchorYuan, anchorStoreCount: anchorCount,
    scaleFactor: Math.round(scale * 10000) / 10000,
    cityFactor: cityApplied,
    claimsIncidentCount: claimAnchor.incidentCount,
    claimsCurrentCount: claimAnchor.currentCount,
    claimsRestoredCount: claimAnchor.restoredCount,
    claimsLegacyCount: claimAnchor.legacyCount,
    claimsUnknownCount: claimAnchor.unknownCount,
    claimsNewCount: claimAnchor.newCount,
    claimsNewShare: claimAnchor.newShare,
    claimsLegacyShare: claimAnchor.legacyShare,
    claimsBlendWeight: claimAnchor.blendWeight,
    claimsLegacyWeightPerIncident: claimAnchor.legacyWeightPerIncident,
    claimsLegacyRetired: claimAnchor.legacyRetired,
    claimsCompositionText: claimAnchor.compositionText,
    claimsBlended: !!claimAnchor.blended };
}
function _riskAggregateEstimateSummary(details, anchors, claimAnchor) {
  if (!details || !details.length) return null;
  anchors = anchors || _riskDetailedRevenueAnchors();
  claimAnchor = claimAnchor || _riskAggregateClaimAnchor();
  var count = details.length;
  var estAvg = Math.round(details.reduce(function (a, d) {
    return a + d.estimatedDailyRevenueYuan;
  }, 0) / count);
  var prevAvg = Math.round(details.reduce(function (a, d) {
    return a + d.previousEstimatedDailyRevenueYuan;
  }, 0) / count);
  var byBasis = {};
  details.forEach(function (d) { byBasis[d.basis] = (byBasis[d.basis] || 0) + 1; });
  var parts = [];
  if (byBasis['same-city']) {
    parts.push(byBasis['same-city'] + ' 家按同城逐店记账门店的真实日营收均值对照估算');
  }
  if (byBasis.overall) {
    parts.push(byBasis.overall + ' 家同城没有逐店记账的店可对照，按全部逐店记账门店的真实日营收均值与城市规模估算');
  }
  if (byBasis.claims) {
    parts.push(byBasis.claims + ' 家按这些店以往出险理赔记录与城市规模估算');
  }
  if (byBasis.fallback) {
    parts.push(byBasis.fallback + ' 家读不到逐店记账门店的真实日营收，维持按所在城市与店面规模估算');
  }
  var text = count + ' 家没逐店记账的店估算日营收平均 ' + _riskMoney(estAvg) +
    '（校准前平均 ' + _riskMoney(prevAvg) + '）：' + parts.join('，') +
    '，再按各家座位、面积与员工规模分档';
  if (claimAnchor.incidentCount > 0 && !claimAnchor.blended) {
    text += '；这些店以往出险 ' + claimAnchor.incidentCount +
      ' 起、理赔预计与已赔一共 ' + _riskMoney(claimAnchor.payoutYuan) +
      '，记录还少，先不拿来改估算；' + claimAnchor.compositionText;
  } else if (claimAnchor.blended) {
    text += '；这些店以往出险 ' + claimAnchor.incidentCount +
      ' 起、理赔预计与已赔一共 ' + _riskMoney(claimAnchor.payoutYuan) +
      '，已经参进估算；' + claimAnchor.compositionText;
  }
  return { count: count,
    estimatedAvgDailyRevenueYuan: estAvg,
    previousAvgDailyRevenueYuan: prevAvg,
    detailedStoreCount: anchors.detailedStoreCount,
    claimsIncidentCount: claimAnchor.incidentCount,
    claimsPayoutYuan: claimAnchor.payoutYuan,
    claimsCurrentCount: claimAnchor.currentCount,
    claimsRestoredCount: claimAnchor.restoredCount,
    claimsLegacyCount: claimAnchor.legacyCount,
    claimsUnknownCount: claimAnchor.unknownCount,
    claimsNewShare: claimAnchor.newShare,
    claimsLegacyShare: claimAnchor.legacyShare,
    claimsBlendWeight: claimAnchor.blendWeight,
    basisCounts: byBasis, text: text };
}
/* 没逐店记账的店估算日营收（校准后）：同城逐店记账的店真实日营收均值回锚
 * 优先，依据见 _riskAggregateEstimateDetail。只用来分档定
 * 保费与折算停业损失，不冒充真实营收。 */
function _riskAggregateEstimatedRevenueYuan(store) {
  return _riskAggregateEstimateDetail(store).estimatedDailyRevenueYuan;
}
/* 档位构成一句话：低档几家、中档几家、高档几家，各档每店
 * 多少钱；没逐店记账的店按城市与规模估算分档的家数、日营收读不到
 * 按中档算的家数都一并明示。 */
function _riskTierBreakdownText(breakdown, unknownRevenueCount, estimatedRevenueCount, estimateBasis) {
  var clean = _riskCleanTierBreakdown(breakdown);
  if (!clean) return '';
  var text = clean.map(function (e) {
    return e.label + ' ' + e.storeCount + ' 家（每店每年 ' +
      _riskMoney(e.premiumPerStoreYuan) + '）';
  }).join('、');
  if (estimatedRevenueCount > 0) {
    text += '，其中 ' + estimatedRevenueCount +
      ' 家店没逐店记日营收账，按所在城市与店面规模估算分档';
  }
  if (unknownRevenueCount > 0) {
    text += (estimatedRevenueCount > 0 ? '，另有 ' : '，其中 ') +
      unknownRevenueCount + ' 家店的日营收读不到，先按中档算';
  }
  if (estimatedRevenueCount > 0 && estimateBasis && estimateBasis.text) {
    text += '；' + _riskWorldText(estimateBasis.text);
  }
  return text;
}
function _riskQuote(kind) {
  var cfg = RISK_PARAMS.insurance[kind];
  if (!cfg) return null;
  var stores = _riskStoreCount();
  if (stores == null) return { kind: kind, name: cfg.name, storeCount: null,
    premiumYuan: null, coverYuan: null, deductibleYuan: cfg.deductibleYuan,
    covers: cfg.covers.slice(), tierBreakdown: null, unknownRevenueCount: null,
    estimatedRevenueCount: null, estimatedRevenueDetails: null,
    estimatedRevenueBasis: null,
    premiumTiersYuan: cfg.premiumTiersYuan ? Object.assign({}, cfg.premiumTiersYuan) : null };
  var base = { kind: kind, name: cfg.name, storeCount: stores,
    coverYuan: cfg.coverPerStoreYuan * stores,
    deductibleYuan: cfg.deductibleYuan, covers: cfg.covers.slice(),
    tierBreakdown: null, unknownRevenueCount: null, estimatedRevenueCount: null,
    estimatedRevenueDetails: null, estimatedRevenueBasis: null,
    premiumTiersYuan: cfg.premiumTiersYuan ? Object.assign({}, cfg.premiumTiersYuan) : null };
  if (!cfg.premiumTiersYuan) {
    base.premiumYuan = cfg.premiumPerStoreYuan * stores;
    return base;
  }
  /* 分档险种逐店看日营收：逐店记账的店读得到的按真实日营收分档；
   * 没逐店记账的店有真实日营收的同样按真实数，没有的按所在城市与
   * 店面规模估算分档并记下估算家数；余下读不到的（含名册
   * 之外的店）按中档算并记下家数，界面都明示。三边合计
   * 不超过门店总数，不重复算同一家。 */
  var counts = { low: 0, mid: 0, high: 0 }, unknown = 0, classified = 0;
  var estimated = 0;
  var list = _riskStoreList() || [];
  for (var i = 0; i < list.length && classified < stores; i++) {
    var tier = list[i] && typeof list[i] === 'object'
      ? _riskPremiumTierOf(list[i].revenue) : null;
    if (tier) { counts[tier] += 1; classified += 1; }
  }
  /* 没逐店记账的店只占总数减去逐店记账的店名册家数的名额：逐店记账的店里日营收
   * 读不到的那几家仍占着自己的名额按中档算，不被没逐店记账的店挤掉。 */
  var aggSlots = Math.max(0, stores - Math.min(list.length, stores));
  var aggClassified = 0;
  var aggList = _riskAggregateStores() || [];
  var anchors = _riskDetailedRevenueAnchors();
  var claimAnchor = _riskAggregateClaimAnchor();
  var estimateDetails = [];
  for (var j = 0; j < aggList.length && aggClassified < aggSlots; j++) {
    var agg = aggList[j];
    if (!agg || typeof agg !== 'object') continue;
    if (agg.status === '已关闭' || agg.status === '关闭') continue;
    var aggTier = _riskPremiumTierOf(agg.revenue);
    if (!aggTier) {
      var detail = _riskAggregateEstimateDetail(agg, anchors, claimAnchor);
      aggTier = detail.tier;
      estimateDetails.push(detail);
      estimated += 1;
    }
    counts[aggTier] += 1; classified += 1; aggClassified += 1;
  }
  unknown = stores - classified;
  counts.mid += unknown;
  base.tierBreakdown = ['low', 'mid', 'high'].map(function (t) {
    return { tier: t, label: RISK_PARAMS.premiumTierLabels[t],
      storeCount: counts[t], premiumPerStoreYuan: cfg.premiumTiersYuan[t],
      premiumYuan: counts[t] * cfg.premiumTiersYuan[t] };
  });
  base.unknownRevenueCount = unknown;
  base.estimatedRevenueCount = estimated;
  base.estimatedRevenueDetails = estimateDetails;
  base.estimatedRevenueBasis =
    _riskAggregateEstimateSummary(estimateDetails, anchors, claimAnchor);
  base.premiumYuan = base.tierBreakdown.reduce(function (a, e) { return a + e.premiumYuan; }, 0);
  return base;
}
function riskBuyInsurance(kind) {
  var cfg = RISK_PARAMS.insurance[kind];
  if (!cfg) return { ok: false, reason: '没有这一类保险。能投的是财产险、公众责任险、营业中断险。' };
  var quote = _riskQuote(kind);
  if (quote.storeCount == null) {
    return { ok: false, reason: '门店数眼下读不到（暂无），保费没法按规模算，这份' + cfg.name + '先不投。' };
  }
  var day = _riskDay();
  var peek = _riskPeek();
  var old = peek && peek.policies ? peek.policies[kind] : null;
  var renewing = !!(old && old.status === '生效中' && day <= old.endDay);
  if (renewing && old.endDay - day > RISK_PARAMS.renewRemindDays) {
    return { ok: false, reason: cfg.name + '还在保，到' + _riskDateTxt(old.endDay) + '才到期。到期前 ' +
      RISK_PARAMS.renewRemindDays + ' 天内再续，不用重复投。' };
  }
  var tierText = _riskTierBreakdownText(quote.tierBreakdown, quote.unknownRevenueCount,
    quote.estimatedRevenueCount, quote.estimatedRevenueBasis);
  var cash = _riskCash();
  if (cash == null || cash < quote.premiumYuan) {
    return { ok: false, reason: cfg.name + '一年保费要 ' + _riskMoney(quote.premiumYuan) + '（' +
      quote.storeCount + ' 家店' +
      (tierText ? '，按日营收分档：' + tierText : '，每店 ' + _riskMoney(cfg.premiumPerStoreYuan)) +
      '），账上现金不够，整笔先不投，一分没动。' };
  }
  if (!_riskSpend(quote.premiumYuan, cfg.name + (renewing ? '续保保费' : '保费'))) {
    return { ok: false, reason: '保费没付出去，这份' + cfg.name + '先不投。' };
  }
  var s = _riskEnsure();
  if (!s) return { ok: false, reason: '眼下还投不了保。' };
  /* 续保不断保：起保日沿用旧单，到期日顺延一年，保额重新算满。
   * 保费与档位构成按这次投保/续保时记下，保期内不回头改。 */
  var startDay = renewing ? old.startDay : day;
  var policy = { kind: kind, premiumYuan: quote.premiumYuan, coverYuan: quote.coverYuan,
    deductibleYuan: cfg.deductibleYuan, storeCount: quote.storeCount,
    premiumTierBreakdown: quote.tierBreakdown
      ? quote.tierBreakdown.map(function (e) { return Object.assign({}, e); }) : null,
    unknownRevenueCount: quote.unknownRevenueCount,
    estimatedRevenueCount: quote.estimatedRevenueCount,
    estimatedRevenueBasis: quote.estimatedRevenueBasis
      ? Object.assign({}, quote.estimatedRevenueBasis) : null,
    startDay: startDay,
    endDay: renewing ? old.endDay + RISK_PARAMS.policyTermDays : day + RISK_PARAMS.policyTermDays - 1,
    status: '生效中', paidTotalYuan: 0, reminded: false };
  s.policies[kind] = policy;
  s.lastDay = day;
  _riskLog(s, day, (renewing ? '续保了' : '投保了') + cfg.name + '：保费 ' + _riskMoney(quote.premiumYuan) +
    ' 已付（' + quote.storeCount + ' 家店' +
    (tierText ? '，按日营收分档：' + tierText : '') +
    '），保额 ' + _riskMoney(quote.coverYuan) + '，每次出险先自己承担免赔额 ' +
    _riskMoney(cfg.deductibleYuan) + '，保到' + _riskDateTxt(policy.endDay) + '。保的是' + cfg.covers.join('、') + '。',
    -quote.premiumYuan);
  _riskBump();
  return { ok: true, policy: policy, renewed: renewing, quote: quote,
    text: cfg.name + (renewing ? '续上了' : '投上了') + '：保费 ' + _riskMoney(quote.premiumYuan) +
      (tierText ? '（按日营收分档：' + tierText + '）' : '') +
      '，保额 ' + _riskMoney(quote.coverYuan) + '，免赔额 ' + _riskMoney(cfg.deductibleYuan) +
      '，保到' + _riskDateTxt(policy.endDay) + '。' };
}
/* 出险理赔补登记（v2.81 绑真实出事记录）：店里真出事时理赔本会
 * 自己登记；这颗口只补登记漏掉的那笔——出事记录行上哪类理赔
 * 缺了，就按那笔记录的损失补报哪类，老板一个数都不用填。硬校验：
 * 事件编号必须对得上出事记录里的财产/停业那一笔，险种与保障名
 * 必须与那笔对得上，报的损失不得超过记录里的真实损失，出事日
 * 必须落在保单保期内（出事后才投保的补报不赔），同一事件只赔
 * 一次。对不上任何一笔真实出事记录的，一律不登记、不赔付。
 * 赔付 = 损失 − 免赔额，保期内累计封顶保额（待审先占保额）；
 * 登记待审、审核 7 天，到期日界赔款真进现金。 */
function riskFileClaim(kind, eventId, lossYuan, eventKind) {
  var cfg = RISK_PARAMS.insurance[kind];
  if (!cfg) return { ok: false, payoutYuan: 0, reason: '没有这一类保险，理赔先不登记。' };
  if (typeof eventId !== 'string' || !eventId) {
    return { ok: false, payoutYuan: 0, reason: '先把这次出事的事件编号填上，同一件事只能赔一次，得对得上号。' };
  }
  var loss = Math.round(+lossYuan || 0);
  if (loss <= 0) return { ok: false, payoutYuan: 0, reason: '先把这次的实际损失填上，理赔按损失算。' };
  var ek = typeof eventKind === 'string' && eventKind ? eventKind : cfg.covers[0];
  if (cfg.covers.indexOf(ek) < 0) {
    return { ok: false, payoutYuan: 0,
      reason: '「' + ek + '」不在' + cfg.name + '的保障里（保的是' + cfg.covers.join('、') + '），这笔赔不了。' };
  }
  var peek = _riskPeek();
  var policy = peek && peek.policies ? peek.policies[kind] : null;
  var day = _riskDay();
  /* v2.81 防套保：先对真实出事记录，再看保单。编号须是某笔出事
   * 记录的财产笔（-property）或停业笔（-interruption），险种与
   * 保障名须与那笔对得上，损失封顶到记录里的真实损失。 */
  var inc281 = null, part281 = null;
  var m281 = /^(.*)-(property|interruption)$/.exec(eventId);
  if (m281 && peek && Array.isArray(peek.incidents)) {
    part281 = m281[2];
    for (var i281 = 0; i281 < peek.incidents.length; i281++) {
      if (peek.incidents[i281] && peek.incidents[i281].id === m281[1]) {
        inc281 = peek.incidents[i281]; break;
      }
    }
  }
  if (!inc281) {
    return { ok: false, payoutYuan: 0,
      reason: '这笔理赔对不上店里任何一笔真实出事记录，先不登记。店里真出事的记录都在下面，缺了哪笔理赔就在那一行补报。' };
  }
  var incCfg281 = RISK_PARAMS.incidents[inc281.type] || {};
  var wantKind281 = part281 === 'property' ? 'property' : 'interruption';
  var wantCover281 = part281 === 'property'
    ? incCfg281.propertyCover : incCfg281.interruptionCover;
  var realLoss281 = Math.round(+(part281 === 'property'
    ? inc281.propertyLossYuan : inc281.interruptionLossYuan) || 0);
  if (kind !== wantKind281 || (wantCover281 && ek !== wantCover281)) {
    return { ok: false, payoutYuan: 0,
      reason: '这笔是' + inc281.storeName + _riskDateTxt(inc281.day) + '出事的' +
        (part281 === 'property' ? '财产' : '停业') + '损失，走' +
        RISK_PARAMS.insurance[wantKind281].name + '（' + (wantCover281 || '') +
        '），不能报到' + cfg.name + '头上。' };
  }
  if (loss > realLoss281) {
    return { ok: false, payoutYuan: 0,
      reason: '报的损失 ' + _riskMoney(loss) + ' 超过了出事记录里的真实损失 ' +
        _riskMoney(realLoss281) + '，理赔只能按真实损失报，先不登记。' };
  }
  if (!policy || policy.status !== '生效中' || day > policy.endDay || day < policy.startDay) {
    return { ok: false, payoutYuan: 0,
      reason: cfg.name + (policy ? '已经到期了' : '还没投保') + '，这次「' + ek + '」的损失 ' +
        _riskMoney(loss) + ' 没有赔付，只能自己扛。' };
  }
  if (inc281.day < policy.startDay || inc281.day > policy.endDay) {
    return { ok: false, payoutYuan: 0,
      reason: '这件事出在' + _riskDateTxt(inc281.day) + '，不在' + cfg.name +
        '保期内（' + _riskDateTxt(policy.startDay) + '到' + _riskDateTxt(policy.endDay) + '），出事之后才投的保不能回头赔这笔。' };
  }
  var dup = (Array.isArray(peek.claims) ? peek.claims : [])
    .some(function (c) { return c && c.eventId === eventId; });
  if (dup) {
    return { ok: false, payoutYuan: 0, reason: '事件 ' + eventId + ' 已经登记理赔过了，同一件事不能赔两遍。' };
  }
  var remaining = Math.max(0, policy.coverYuan - policy.paidTotalYuan -
    _riskPendingReserved(peek, kind, policy.endDay));
  var payout = Math.min(remaining, Math.max(0, loss - policy.deductibleYuan));
  var dueDay = payout > 0 ? day + RISK_PARAMS.claimReviewDays : day;
  var s = _riskEnsure();
  if (!s) return { ok: false, payoutYuan: 0, reason: '理赔先不登记，回头再办。' };
  var claim = { eventId: eventId, kind: kind, eventKind: ek, lossYuan: loss,
    rawLossYuan: loss, savedYuan: 0, mitigationRate: 0,
    payoutYuan: payout, day: day, auto: false,
    source: inc281.storeName + (inc281.label || '') +
      (part281 === 'property' ? '财产损失' : '停业损失') + '（补登记）',
    storeName: inc281.storeName, city: inc281.city || '',
    incidentType: inc281.type, affectedDays: inc281.affectedDays,
    status: payout > 0 ? '待审' : '拒赔',
    reason: payout > 0
      ? '损失 ' + _riskMoney(loss) + ' 扣免赔额 ' + _riskMoney(policy.deductibleYuan) +
        '，预计赔 ' + _riskMoney(payout) +
        (payout < loss - policy.deductibleYuan
          ? '（保额只剩 ' + _riskMoney(remaining) + '，赔付封顶到这个数）' : '') +
        '。保险公司审核到' + _riskDateTxt(dueDay) + '，赔款那天进账。'
      : (loss <= policy.deductibleYuan
        ? '损失 ' + _riskMoney(loss) + ' 没过免赔额 ' + _riskMoney(policy.deductibleYuan) + '，这次不赔。'
        : '保额已经赔满，这次不赔。'),
    dueDay: dueDay, paidDay: null,
    deductibleYuan: policy.deductibleYuan, policyEndDay: policy.endDay };
  s.claims.push(claim);
  s.lastDay = day;
  _riskLog(s, day, '出险理赔登记：' + ek + '损失 ' + _riskMoney(loss) + '，' + cfg.name +
    '扣掉免赔额 ' + _riskMoney(policy.deductibleYuan) + ' 后' +
    (payout > 0
      ? '预计赔付 ' + _riskMoney(payout) + '，保险公司审核到' + _riskDateTxt(dueDay) + '进账，这几天账上先按没这笔钱算'
      : '赔付 ' + _riskMoney(0) + '（' + claim.reason + '）') +
    '。保期内已累计赔付 ' + _riskMoney(s.policies[kind].paidTotalYuan) +
    '，保额还剩 ' + _riskMoney(Math.max(0, policy.coverYuan -
      s.policies[kind].paidTotalYuan - _riskPendingReserved(s, kind, policy.endDay))) + '。', 0);
  if (payout > 0) _riskFeed(cfg.name + '理赔已登记', ek + '损失 ' + _riskMoney(loss) +
    '，预计赔 ' + _riskMoney(payout) + '，' + _riskDateTxt(dueDay) + '进账。');
  _riskBump();
  return { ok: true, claim: claim, payoutYuan: payout, status: claim.status,
    dueDay: payout > 0 ? dueDay : null,
    text: payout > 0
      ? cfg.name + '理赔已登记：预计赔 ' + _riskMoney(payout) + '（损失 ' + _riskMoney(loss) +
        ' 减免赔额 ' + _riskMoney(policy.deductibleYuan) + '），保险公司审核 ' +
        RISK_PARAMS.claimReviewDays + ' 天，预计' + _riskDateTxt(dueDay) + '进账。'
      : claim.reason + '已登记留痕。' };
}

/* ================= 出险自动登记（v2.56） =================
 * 事件侧在真金损失结算处守卫式一行调用，两种用法：
 *  1) 扣钱前（默认）：lossYuan 传原始损失，返回值 lossYuan 是演练
 *     打折后实际要付的钱，调用方按它扣款。账上现金连打折后的钱都
 *     不够时不登记、原样返回原始损失，调用方照旧扣不动、回头还能
 *     再来，不会留下一笔没真发生的理赔。guardCashBaseYuan 是这笔
 *     扣款里不算损失的那部分（如应急采购的货款），一并算进现金门槛。
 *  2) 钱已扣掉（opts.settled）：少花的钱当场退回账上，理赔按打折
 *     后的实际损失登记。
 * 登记结果：投了保进待审（审核 claimReviewDays 天，日界到账）；
 * 没投保 / 到期 / 没过免赔 / 保额赔满 / 不在保障里进拒赔并写明
 * 缘由。同一 eventId 只登记一次、只打一次折，重复调用原样返回
 * 原始损失、不再少花钱。认不出的事件类别不登记、原样返回，
 * 不给事件侧添乱。opts 可覆盖 insuranceKind / drillKind / coverKind，
 * claim:false 表示只吃演练打折、不走保险（如罚款）。
 *     opts.day 可指定登记日（门店出事按出事日登记），缺省当天；
 *     opts.storeName / incidentType / affectedDays 随单留痕。 */
function _riskAutoClaimFail(raw, reason) {
  return { ok: false, registered: false, duplicate: false, status: null,
    rawLossYuan: raw, lossYuan: raw, savedYuan: 0, mitigationRate: 0,
    payoutYuan: 0, dueDay: null, claim: null, reason: reason, text: reason };
}
function _riskAutoClaimInner(opts) {
  var raw = Math.round(+(opts.lossYuan != null ? opts.lossYuan
    : (opts.rawLossYuan != null ? opts.rawLossYuan : opts.amount)) || 0);
  var eventId = typeof opts.eventId === 'string' && opts.eventId ? opts.eventId
    : (typeof opts.id === 'string' && opts.id ? opts.id : '');
  var eventKind = typeof opts.eventKind === 'string' && opts.eventKind ? opts.eventKind
    : (typeof opts.kind === 'string' && opts.kind ? opts.kind : '');
  if (!eventId || raw <= 0 || !eventKind) {
    return _riskAutoClaimFail(Math.max(0, raw), '这次损失没登记理赔。');
  }
  var info = RISK_EVENT_MAP[eventKind] || null;
  var insuranceKind = opts.claim === false ? null
    : (RISK_PARAMS.insurance[opts.insuranceKind] ? opts.insuranceKind
      : (info ? info.insurance : null));
  var coverKind = typeof opts.coverKind === 'string' && opts.coverKind ? opts.coverKind
    : (info ? info.cover : eventKind);
  var drillKind = RISK_PARAMS.drills[opts.drillKind] ? opts.drillKind
    : (info ? info.drill : null);
  if (!info && !insuranceKind && !drillKind) {
    return _riskAutoClaimFail(raw, '这类事不在保险保障里，也没有对应的演练预案。');
  }
  var peek = _riskPeek();
  var dup = peek && Array.isArray(peek.claims)
    ? peek.claims.filter(function (c) { return c && c.eventId === eventId; })[0] : null;
  if (dup) {
    return { ok: true, registered: false, duplicate: true, status: dup.status,
      rawLossYuan: raw, lossYuan: raw, savedYuan: 0, mitigationRate: 0,
      payoutYuan: dup.payoutYuan || 0, dueDay: dup.dueDay != null ? dup.dueDay : null,
      claim: dup, reason: '这件事已经登记过理赔了，同一件事只登记一次、只打一次折。',
      text: '这件事已经登记过理赔了，同一件事只登记一次、只打一次折。' };
  }
  var rate = drillKind ? riskmgmtMitigation(drillKind) : 0;
  if (!(rate > 0)) rate = 0;
  if (rate > RISK_PARAMS.mitigationCap) rate = RISK_PARAMS.mitigationCap;
  var saved = Math.round(raw * rate);
  var net = raw - saved;
  if (!opts.settled && opts.requireCash !== false) {
    var cash = _riskCash();
    var need = Math.max(0, Math.round(+opts.guardCashBaseYuan || 0)) + net;
    if (cash != null && cash < need) {
      return _riskAutoClaimFail(raw, '账上现金不够付这笔损失，理赔先不登记，等真付出去再说。');
    }
  }
  if (opts.settled && saved > 0 &&
      !_riskEarn(saved, coverKind + '处置得当少花的钱')) {
    saved = 0; net = raw; rate = 0; /* 退不回来就不算打过折，账要对得上 */
  }
  var day = _riskNum(opts.day) != null ? Math.floor(opts.day) : _riskDay();
  var source = typeof opts.source === 'string' && opts.source ? opts.source
    : (typeof opts.title === 'string' && opts.title ? opts.title : coverKind + '出事');
  var status = '拒赔', payout = 0, reason = '', dueDay = day;
  var deductible = 0, policyEndDay = null, uninsured = false;
  if (!insuranceKind) {
    reason = typeof opts.rejectReason === 'string' && opts.rejectReason ? opts.rejectReason
      : '这类损失不在财产险、公众责任险、营业中断险的保障里，这笔只能自己扛。';
  } else {
    var cfg = RISK_PARAMS.insurance[insuranceKind];
    deductible = cfg.deductibleYuan;
    var policy = peek && peek.policies ? peek.policies[insuranceKind] : null;
    if (cfg.covers.indexOf(coverKind) < 0) {
      reason = '「' + coverKind + '」不在' + cfg.name + '的保障里（保的是' +
        cfg.covers.join('、') + '），这笔赔不了。';
    } else if (!policy) {
      uninsured = true;
      reason = '还没投保' + cfg.name + '，这次只登记、没有赔付，损失 ' +
        _riskMoney(net) + ' 只能自己扛。';
    } else if (policy.status !== '生效中' || day > policy.endDay) {
      uninsured = true;
      reason = cfg.name + '已经到期了，这次只登记、没有赔付，损失 ' +
        _riskMoney(net) + ' 只能自己扛。';
    } else if (day < policy.startDay) {
      uninsured = true;
      reason = cfg.name + '还没生效，这次只登记、没有赔付，损失 ' +
        _riskMoney(net) + ' 只能自己扛。';
    } else {
      deductible = policy.deductibleYuan;
      policyEndDay = policy.endDay;
      var remaining = Math.max(0, policy.coverYuan - policy.paidTotalYuan -
        _riskPendingReserved(peek, insuranceKind, policy.endDay));
      if (net <= deductible) {
        reason = '损失 ' + _riskMoney(net) + ' 没过免赔额 ' + _riskMoney(deductible) +
          '，这次不赔。';
      } else if (remaining <= 0) {
        reason = cfg.name + '的保额已经赔满，这次不赔，损失 ' + _riskMoney(net) +
          ' 只能自己扛。';
      } else {
        payout = Math.min(remaining, net - deductible);
        status = '待审';
        dueDay = day + RISK_PARAMS.claimReviewDays;
        reason = '损失 ' + _riskMoney(net) + ' 扣免赔额 ' + _riskMoney(deductible) +
          '，预计赔 ' + _riskMoney(payout) +
          (payout < net - deductible
            ? '（保额只剩 ' + _riskMoney(remaining) + '，赔付封顶到这个数）' : '') +
          '。保险公司审核到' + _riskDateTxt(dueDay) + '，赔款那天进账。';
      }
    }
  }
  var s = _riskEnsure();
  if (!s) return _riskAutoClaimFail(raw, '这次损失没登记理赔。');
  var claim = { eventId: eventId, kind: insuranceKind, eventKind: coverKind,
    lossYuan: net, rawLossYuan: raw, savedYuan: saved, mitigationRate: rate,
    payoutYuan: payout, day: day, auto: true, source: source,
    status: status, reason: reason, dueDay: dueDay, paidDay: null,
    deductibleYuan: deductible, policyEndDay: policyEndDay,
    storeName: typeof opts.storeName === 'string' ? opts.storeName : '',
    city: typeof opts.city === 'string' ? opts.city : '',
    incidentType: typeof opts.incidentType === 'string' ? opts.incidentType : '',
    affectedDays: _riskNum(opts.affectedDays) != null ? Math.round(opts.affectedDays) : null };
  /* 没逐店记账的店停业理赔带参算记号、来历记号与当时日营收，往后
   * 参算不用再猜这笔是按真实数还是按 ¥6,000 折的。 */
  if (['current', 'restored', 'legacy'].indexOf(opts.claimBasis) >= 0) {
    claim.claimBasis = opts.claimBasis;
    if (_riskClaimBasisSourceOk(opts.claimBasisSource, opts.claimBasis)) {
      claim.claimBasisSource = opts.claimBasisSource;
    }
  }
  if (_riskNum(opts.dailyRevenueYuan) != null && opts.dailyRevenueYuan > 0) {
    claim.dailyRevenueYuan = Math.round(opts.dailyRevenueYuan);
  }
  s.claims.push(claim);
  s.lastDay = Math.max(s.lastDay || day, day);
  var drillText = saved > 0
    ? RISK_PARAMS.drills[drillKind].name + '演练过，处置顺手，这笔损失少了 ' +
      _riskMoney(saved) + '（原 ' + _riskMoney(raw) + '，实际 ' + _riskMoney(net) + '）。'
    : '';
  var claimText = status === '待审'
    ? '理赔已登记：' + RISK_PARAMS.insurance[insuranceKind].name + '预计赔 ' +
      _riskMoney(payout) + '，审核到' + _riskDateTxt(dueDay) + '进账，这几天账上先按没这笔钱算。'
    : '理赔已登记为拒赔：' + reason;
  _riskLog(s, day, source + '：' + coverKind + '损失 ' + _riskMoney(net) +
    (saved > 0 ? '（原 ' + _riskMoney(raw) + '，演练处置少花 ' + _riskMoney(saved) + '）' : '') +
    '。' + claimText, opts.settled ? saved : 0);
  if (status === '待审') {
    _riskFeed('理赔已登记', source + '损失 ' + _riskMoney(net) + '，预计赔 ' +
      _riskMoney(payout) + '，' + _riskDateTxt(dueDay) + '进账。');
  } else if (uninsured) {
    _riskFeed('这次出事没有赔付', source + '损失 ' + _riskMoney(net) + '。' + reason);
  }
  _riskBump();
  return { ok: true, registered: true, duplicate: false, status: status,
    rawLossYuan: raw, lossYuan: net, savedYuan: saved, mitigationRate: rate,
    payoutYuan: payout, dueDay: status === '待审' ? dueDay : null,
    claim: claim, reason: reason, text: drillText + claimText };
}
function riskmgmtAutoClaim(a, b, c, d) {
  var opts = (a && typeof a === 'object' && !Array.isArray(a)) ? a
    : { eventKind: a, eventId: b, lossYuan: c, source: d };
  try { return _riskAutoClaimInner(opts); } catch (e) {
    var raw = Math.max(0, Math.round(+(opts.lossYuan != null ? opts.lossYuan
      : (opts.rawLossYuan != null ? opts.rawLossYuan : opts.amount)) || 0));
    return _riskAutoClaimFail(raw, '这次损失没登记理赔。');
  }
}

/* ================= 3) 应急预案演练 ================= */
function _riskDrillCost(kind) {
  var cfg = RISK_PARAMS.drills[kind];
  if (!cfg) return null;
  var stores = _riskStoreCount();
  if (stores == null) return null;
  return cfg.baseYuan + cfg.perStoreYuan * stores;
}
/* 处置能力现算（含衰减，只读不落键）：满分 100。 */
function _riskDrillScore(kind, day) {
  var peek = _riskPeek();
  var d = peek && peek.drills ? peek.drills[kind] : null;
  if (!d) return 0;
  var at = _riskNum(day) != null ? day : _riskDay();
  var decaySteps = Math.max(0, Math.floor((at - d.lastDecayDay) / 30));
  return Math.max(0, Math.min(RISK_PARAMS.drillScoreCap,
    d.score - decaySteps * RISK_PARAMS.drillDecayPer30Days));
}
/* 单一出口：出险损失可打折的比例（0 到三成），别处消费。
 * kind 认演练类别，也认出险/险种类别（食安→食安预案，断供→断供
 * 预案，舆情→舆情预案，收银点单故障→对应预案；财产险那类没有
 * 对应演练，恒 0）。没演练过恒 0，不落键、不动现金。 */
function riskmgmtMitigation(kind) {
  var drillKind = RISK_KIND_ALIAS[kind];
  if (!drillKind || !RISK_PARAMS.drills[drillKind]) return 0;
  var score = _riskDrillScore(drillKind, _riskDay());
  return Math.min(RISK_PARAMS.mitigationCap, score / RISK_PARAMS.drillScoreCap * RISK_PARAMS.mitigationCap);
}
function riskStartDrill(kind) {
  var cfg = RISK_PARAMS.drills[kind];
  if (!cfg) return { ok: false, reason: '没有这一类预案。能演练的是食安事件、断供、舆情、收银点单故障。' };
  var cost = _riskDrillCost(kind);
  if (cost == null) {
    return { ok: false, reason: '门店数眼下读不到（暂无），演练花费没法按规模算，这场先不开。' };
  }
  var peek = _riskPeek();
  var cur = peek && peek.drills ? peek.drills[kind] : null;
  if (cur && cur.active) {
    return { ok: false, reason: cfg.name + '正在演练，' + _riskDateTxt(cur.active.finishDay) + '才结束，等这场走完再开下一场。' };
  }
  var cash = _riskCash();
  if (cash == null || cash < cost) {
    return { ok: false, reason: cfg.name + '演练一场要 ' + _riskMoney(cost) + '（场地、物料、加班费），账上现金不够，整场先不开，一分没动。' };
  }
  if (!_riskSpend(cost, cfg.name + '演练')) {
    return { ok: false, reason: '演练的钱没付出去，这场先不开。' };
  }
  var s = _riskEnsure();
  if (!s) return { ok: false, reason: '眼下还开不了演练。' };
  var day = _riskDay();
  if (!s.drills[kind]) s.drills[kind] = { score: 0, count: 0, lastDoneDay: null, lastDecayDay: day, active: null };
  /* 开演前先把衰减结清，免得旧能力与新演练叠着算两遍。 */
  s.drills[kind].score = _riskDrillScore(kind, day);
  s.drills[kind].lastDecayDay = day;
  s.drills[kind].active = { startDay: day, finishDay: day + cfg.days, costYuan: cost };
  s.lastDay = day;
  _riskLog(s, day, cfg.name + '演练开场，花费 ' + _riskMoney(cost) + ' 已付，' + cfg.desc +
    '演练要 ' + cfg.days + ' 天，' + _riskDateTxt((day + cfg.days)) + '结束，结束了处置能力才算数。', -cost);
  _riskBump();
  return { ok: true, kind: kind, costYuan: cost, finishDay: day + cfg.days,
    text: cfg.name + '演练开场了，花费 ' + _riskMoney(cost) + '，' + _riskDateTxt((day + cfg.days)) + '结束。' };
}

/* 待审理赔到期结算：审核期满赔款真进现金，状态转已赔。
 * 出事时保单在保就赔，哪怕审核期间保单到期；赔款只记回登记时
 * 那份保单的累计（续保后的新单不背旧账）。进账失败就留在待审，
 * 下个日界再试，不假装到账。 */
function _riskSettleDueClaims(s, upToDay) {
  var changed = false;
  s.claims.forEach(function (c) {
    if (!c || c.status !== '待审' || c.dueDay > upToDay) return;
    var cfg = c.kind ? RISK_PARAMS.insurance[c.kind] : null;
    if (!cfg || !(c.payoutYuan > 0)) return;
    if (!_riskEarn(c.payoutYuan, cfg.name + '理赔 · ' + c.eventKind)) return;
    c.status = '已赔';
    c.paidDay = c.dueDay;
    c.reason = '损失 ' + _riskMoney(c.lossYuan) + ' 扣免赔额 ' +
      _riskMoney(c.deductibleYuan) + '，审核通过，赔款 ' +
      _riskMoney(c.payoutYuan) + ' 已进账。';
    var p = s.policies[c.kind];
    if (p && p.endDay === c.policyEndDay) p.paidTotalYuan += c.payoutYuan;
    _riskLog(s, c.dueDay, cfg.name + '理赔到账：' + c.source + '损失 ' +
      _riskMoney(c.lossYuan) + '，赔款 ' + _riskMoney(c.payoutYuan) +
      ' 已进公司账上。', c.payoutYuan);
    _riskFeed(cfg.name + '理赔到账', c.source + '的赔款 ' +
      _riskMoney(c.payoutYuan) + ' 已进账。');
    changed = true;
  });
  return changed;
}

/* ================= 门店真出事（v2.57） =================
 * 火灾 / 停水停电 / 设备故障，日界当天逐店确定性演算：同日同店
 * 结果固定、可复现，不掷骰子。概率乘 paceEventFactor（守卫读取，
 * 读不到恒 1，标准档也是 1）。只算日界当天，跳天不补中间日。
 * riskmgmtIncidentsForDay(day) 是纯演算、不落键不动现金（供日界
 * 与测试核对，不在界面上预告未来）；真结算在 _riskApplyIncidents，
 * 由 riskmgmtV255Tick 在日界调用。没出事就不落键。 */
function _riskHash01(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function _riskHashHex(str) {
  return Math.floor(_riskHash01(str) * 4294967296).toString(16);
}
function _riskPaceEventFactor() {
  try {
    if (typeof paceEventFactor === 'function') {
      var f = +paceEventFactor();
      if (isFinite(f) && f >= 0) return f;
    }
  } catch (e) {}
  return 1;
}
function _riskStoreKey(store, index) {
  if (store && store.id != null && store.id !== '') return 'id' + store.id;
  if (store && typeof store.name === 'string' && store.name) return store.name;
  return 'store' + index;
}
function riskmgmtIncidentsForDay(day) {
  var at = _riskNum(day) != null ? Math.floor(day) : _riskDay();
  var list = _riskStoreList();
  if (!list || !list.length) return [];
  var factor = _riskPaceEventFactor();
  var out = [];
  var types = Object.keys(RISK_PARAMS.incidents);
  for (var i = 0; i < list.length && out.length < RISK_PARAMS.incidentMaxPerDay; i++) {
    var store = list[i];
    if (!store || typeof store.name !== 'string' || !store.name) continue;
    if (store.status === '已关闭' || store.status === '关闭') continue;
    var key = _riskStoreKey(store, i);
    for (var t = 0; t < types.length; t++) {
      var type = types[t], cfg = RISK_PARAMS.incidents[type];
      var roll = _riskHash01('risk257|' + at + '|' + key + '|' + type);
      if (!(roll < cfg.dailyProbPerStore * factor)) continue;
      var sev = _riskHash01('risk257-sev|' + at + '|' + key + '|' + type);
      var propertyLoss = Math.round((cfg.propertyLossMinYuan +
        sev * (cfg.propertyLossMaxYuan - cfg.propertyLossMinYuan)) / 100) * 100;
      var daysRoll = _riskHash01('risk257-days|' + at + '|' + key + '|' + type);
      var affectedDays = cfg.affectedDaysMin + Math.floor(daysRoll *
        (cfg.affectedDaysMax - cfg.affectedDaysMin + 1));
      var dailyRevenue = (_riskNum(store.revenue) != null && store.revenue > 0)
        ? store.revenue : RISK_PARAMS.incidentFallbackDailyRevenueYuan;
      var interruptionLoss = Math.round(affectedDays * dailyRevenue *
        cfg.interruptionRevenueRate / 100) * 100;
      out.push({ id: 'INC-' + at + '-' + type + '-' + _riskHashHex(key),
        day: at, type: type, label: cfg.label, desc: cfg.desc,
        storeKey: key, storeName: store.name,
        city: typeof store.city === 'string' ? store.city : '', aggregate: false,
        trafficFactor: _riskTrafficFactorFor(cfg, sev),
        propertyLossYuan: propertyLoss, interruptionLossYuan: interruptionLoss,
        totalLossYuan: propertyLoss + interruptionLoss,
        affectedDays: affectedDays, untilDay: at + affectedDays,
        dailyRevenueYuan: Math.round(dailyRevenue) });
      break; /* 一家店一天最多出一件事 */
    }
  }
  return out;
}
/* 停业期来客比例：同一类事里损失越大（sev 越高）来客越少。 */
function _riskTrafficFactorFor(cfg, sev) {
  var f = cfg.trafficFactorMax - sev * (cfg.trafficFactorMax - cfg.trafficFactorMin);
  return Math.round(Math.max(0, Math.min(1, f)) * 100) / 100;
}
function _riskTrafficText(factor) {
  if (!(factor > 0)) return '几乎没有来客';
  return '来客大约只剩平时的 ' + (Math.round(factor * 100) / 10) + ' 成';
}
/* 没逐店记账的门店名册：只读守卫读取 sim.js 维护的 sim2.aggStores
 * （每家含 id / name / city）。名册不在或为空就不抽查——没逐店记账的店
 * 的城市与名单以那份名册为准，这里不另编一份。 */
function _riskAggregateStores() {
  var st = _riskState();
  var list = (st && st.sim2 && Array.isArray(st.sim2.aggStores)) ? st.sim2.aggStores : null;
  if (!list || !list.length) return null;
  return list;
}
/* 没逐店记账的门店抽查纯演算（不落键不动现金）：每家没逐店记账的店按名册次序
 * 每 aggregateCheckIntervalDays 天轮到抽查一次，抽查日按这段
 * 时间累计的出险机会演算（1-(1-每日机会)^天数，乘难度倍率），
 * 折回每天与逐店记账的店同一口径，不双计也不漏算。只算当天轮到的
 * 店，跳天不补抽。同一天最多 incidentMaxPerDay 家。 */
function riskmgmtAggregateIncidentsForDay(day) {
  var at = _riskNum(day) != null ? Math.floor(day) : _riskDay();
  var list = _riskAggregateStores();
  if (!list) return [];
  var interval = Math.max(1, Math.round(RISK_PARAMS.aggregateCheckIntervalDays) || 7);
  var slot = ((at % interval) + interval) % interval;
  var factor = _riskPaceEventFactor();
  var out = [];
  var types = Object.keys(RISK_PARAMS.incidents);
  for (var i = 0; i < list.length && out.length < RISK_PARAMS.incidentMaxPerDay; i++) {
    if (i % interval !== slot) continue;
    var store = list[i];
    if (!store || typeof store.name !== 'string' || !store.name) continue;
    if (store.status === '已关闭' || store.status === '关闭') continue;
    var key = _riskStoreKey(store, i);
    for (var t = 0; t < types.length; t++) {
      var type = types[t], cfg = RISK_PARAMS.incidents[type];
      var daily = Math.min(1, cfg.dailyProbPerStore * factor);
      var checkProb = 1 - Math.pow(1 - daily, interval);
      var roll = _riskHash01('risk258-agg|' + at + '|' + key + '|' + type);
      if (!(roll < checkProb)) continue;
      var sev = _riskHash01('risk258-agg-sev|' + at + '|' + key + '|' + type);
      var propertyLoss = Math.round((cfg.propertyLossMinYuan +
        sev * (cfg.propertyLossMaxYuan - cfg.propertyLossMinYuan)) / 100) * 100;
      var daysRoll = _riskHash01('risk258-agg-days|' + at + '|' + key + '|' + type);
      var affectedDays = cfg.affectedDaysMin + Math.floor(daysRoll *
        (cfg.affectedDaysMax - cfg.affectedDaysMin + 1));
      /* 没逐店记账的店没有真实日营收时，停业损失按与保费分档同一份
       * 校准估算日营收折算，档位与赔付基数对齐。 */
      var hasRealRevenue = _riskNum(store.revenue) != null && store.revenue > 0;
      var dailyRevenue = hasRealRevenue
        ? store.revenue : _riskAggregateEstimatedRevenueYuan(store);
      var interruptionLoss = Math.round(affectedDays * dailyRevenue *
        cfg.interruptionRevenueRate / 100) * 100;
      out.push({ id: 'INCAGG-' + at + '-' + type + '-' + _riskHashHex(key),
        day: at, type: type, label: cfg.label, desc: cfg.desc,
        storeKey: key, storeName: store.name,
        city: typeof store.city === 'string' ? store.city : '', aggregate: true,
        trafficFactor: _riskTrafficFactorFor(cfg, sev),
        propertyLossYuan: propertyLoss, interruptionLossYuan: interruptionLoss,
        totalLossYuan: propertyLoss + interruptionLoss,
        affectedDays: affectedDays, untilDay: at + affectedDays,
        dailyRevenueYuan: Math.round(dailyRevenue),
        dailyRevenueEstimated: !hasRealRevenue,
        claimBasis: 'current', claimBasisSource: 'recorded' });
      break; /* 一家店一次抽查最多出一件事 */
    }
  }
  return out;
}
/* 单一出口：某家店某天的来客比例。停业期内（出事日到恢复日
 * 前一天，共 affectedDays 天）返回小于 1 的比例，严重程度分档
 * 见 RISK_PARAMS.incidents 的 trafficFactor 区间；无出险、查无
 * 此店、没出过事恒 1。storeId 认逐店记账的店 id、没逐店记账的店 id（如
 * agg_3）或店名；day 省略为当天。只读，不落键不动现金。
 * 分工防双计：出事真扣的停业损失只算照付的固定开支，来客变少
 * 而少卖的钱由调用方把本出口乘进客流后体现在营业额里。 */
function riskmgmtStoreTrafficFactor(storeId, day) {
  var peek = _riskPeek();
  if (!peek || !Array.isArray(peek.incidents) || !peek.incidents.length) return 1;
  if (storeId == null || storeId === '') return 1;
  var at = _riskNum(day) != null ? Math.floor(day) : _riskDay();
  var wanted = String(storeId);
  var wantedName = null;
  var list = _riskStoreList();
  if (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id != null && String(list[i].id) === wanted) {
        wantedName = list[i].name;
        break;
      }
    }
  }
  var factor = 1;
  peek.incidents.forEach(function (x) {
    if (!x || !(at >= x.day && at < x.untilDay)) return;
    var match = (x.storeKey && (x.storeKey === wanted || x.storeKey === 'id' + wanted)) ||
      x.storeName === wanted || (wantedName && x.storeName === wantedName);
    if (!match) return;
    var f = _riskNum(x.trafficFactor);
    if (f == null) {
      var cfg = RISK_PARAMS.incidents[x.type];
      f = cfg ? (cfg.trafficFactorMin + cfg.trafficFactorMax) / 2 : 1;
    }
    if (f < factor) factor = Math.max(0, Math.min(1, f));
  });
  return factor;
}
/* 期望赔付测算（纯演算，不落键）：按顶部参数算每店每年财产险与
 * 营业中断险的期望赔付与保费之比，供校准复算。损失在区间内
 * 均匀、受影响天数在区间内等可能、一家店一天最多出一件事
 * （按火灾→停水停电→设备故障的先后折算机会）；保额封顶只在
 * 一年赔很多次时才碰得到，测算里不计。dailyRevenueYuan 省略时
 * 用基准日营收 incidentFallbackDailyRevenueYuan。没逐店记账的店抽查
 * 折回每天与逐店记账的店同口径，测算同样适用。 */
function _riskExpectedAt(rev) {
  var propCfg = RISK_PARAMS.insurance.property;
  var intCfg = RISK_PARAMS.insurance.interruption;
  var survive = 1, propYear = 0, intYear = 0, byType = [];
  Object.keys(RISK_PARAMS.incidents).forEach(function (type) {
    var cfg = RISK_PARAMS.incidents[type];
    var annualProb = 365 * cfg.dailyProbPerStore * survive;
    survive *= (1 - cfg.dailyProbPerStore);
    var lo = cfg.propertyLossMinYuan, hi = cfg.propertyLossMaxYuan;
    var ded = propCfg.deductibleYuan, propPerEvent;
    if (hi <= ded) propPerEvent = 0;
    else if (lo >= ded) propPerEvent = (lo + hi) / 2 - ded;
    else propPerEvent = Math.pow(hi - ded, 2) / (2 * (hi - lo));
    var intPerEvent = 0, dayCount = cfg.affectedDaysMax - cfg.affectedDaysMin + 1;
    for (var d = cfg.affectedDaysMin; d <= cfg.affectedDaysMax; d++) {
      intPerEvent += Math.max(0, d * rev * cfg.interruptionRevenueRate -
        intCfg.deductibleYuan) / dayCount;
    }
    propYear += annualProb * propPerEvent;
    intYear += annualProb * intPerEvent;
    byType.push({ type: type, label: cfg.label,
      annualProbPerStore: annualProb,
      propertyExpectedYuan: annualProb * propPerEvent,
      interruptionExpectedYuan: annualProb * intPerEvent });
  });
  return { byType: byType, propertyExpectedYuan: propYear,
    interruptionExpectedYuan: intYear };
}
function riskmgmtExpectedPayout(dailyRevenueYuan) {
  var rev = (_riskNum(dailyRevenueYuan) != null && dailyRevenueYuan > 0)
    ? dailyRevenueYuan : RISK_PARAMS.incidentFallbackDailyRevenueYuan;
  var propCfg = RISK_PARAMS.insurance.property;
  var intCfg = RISK_PARAMS.insurance.interruption;
  var at = _riskExpectedAt(rev);
  var propYear = at.propertyExpectedYuan, intYear = at.interruptionExpectedYuan;
  /* 三档各自的期望赔付率：代表日营收与各档保费都在顶部参数，
   * 测算数写在参数注释里，这里逐档复算供校准。 */
  var tiers = ['low', 'mid', 'high'].map(function (t) {
    var repRev = RISK_PARAMS.premiumTierRepresentativeDailyRevenueYuan[t];
    var tAt = _riskExpectedAt(repRev);
    var propPrem = propCfg.premiumTiersYuan[t];
    var intPrem = intCfg.premiumTiersYuan[t];
    return { tier: t, label: RISK_PARAMS.premiumTierLabels[t],
      representativeDailyRevenueYuan: repRev,
      property: { premiumPerStoreYuan: propPrem,
        deductibleYuan: propCfg.deductibleYuan,
        expectedPayoutPerStoreYuan: tAt.propertyExpectedYuan,
        payoutRatio: tAt.propertyExpectedYuan / propPrem },
      interruption: { premiumPerStoreYuan: intPrem,
        deductibleYuan: intCfg.deductibleYuan,
        expectedPayoutPerStoreYuan: tAt.interruptionExpectedYuan,
        payoutRatio: tAt.interruptionExpectedYuan / intPrem },
      combined: { premiumPerStoreYuan: propPrem + intPrem,
        expectedPayoutPerStoreYuan: tAt.propertyExpectedYuan + tAt.interruptionExpectedYuan,
        payoutRatio: (tAt.propertyExpectedYuan + tAt.interruptionExpectedYuan) /
          (propPrem + intPrem) } };
  });
  /* 没逐店记账的店校准前后各档测算：校准前保费按估算分档、停业损失
   * 却一律按基准日营收折算，低档赔付率冲高、高档明显偏低；
   * 校准后停业损失按同一份校准估算折算，各档代表日营收下
   * 期望赔付率回到大致均衡（参数 payoutRatioBand）。 */
  var fallbackRev = RISK_PARAMS.incidentFallbackDailyRevenueYuan;
  var beforeAt = _riskExpectedAt(fallbackRev);
  var aggregateTiers = tiers.map(function (t) {
    var premium = t.combined.premiumPerStoreYuan;
    var beforeExpected = beforeAt.propertyExpectedYuan +
      beforeAt.interruptionExpectedYuan;
    return { tier: t.tier, label: t.label,
      representativeDailyRevenueYuan: t.representativeDailyRevenueYuan,
      premiumPerStoreYuan: premium,
      before: { dailyRevenueBasisYuan: fallbackRev,
        expectedPayoutPerStoreYuan: beforeExpected,
        payoutRatio: beforeExpected / premium },
      after: { dailyRevenueBasisYuan: t.representativeDailyRevenueYuan,
        expectedPayoutPerStoreYuan: t.combined.expectedPayoutPerStoreYuan,
        payoutRatio: t.combined.payoutRatio } };
  });
  return { dailyRevenueYuan: rev, byType: at.byType, tiers: tiers,
    aggregateTiers: aggregateTiers,
    payoutRatioBand: RISK_PARAMS.aggregatePremiumEstimate.calibration
      .payoutRatioBand.slice(),
    property: { premiumPerStoreYuan: propCfg.premiumPerStoreYuan,
      deductibleYuan: propCfg.deductibleYuan,
      expectedPayoutPerStoreYuan: propYear,
      payoutRatio: propYear / propCfg.premiumPerStoreYuan },
    interruption: { premiumPerStoreYuan: intCfg.premiumPerStoreYuan,
      deductibleYuan: intCfg.deductibleYuan,
      expectedPayoutPerStoreYuan: intYear,
      payoutRatio: intYear / intCfg.premiumPerStoreYuan },
    combined: { premiumPerStoreYuan: propCfg.premiumPerStoreYuan + intCfg.premiumPerStoreYuan,
      expectedPayoutPerStoreYuan: propYear + intYear,
      payoutRatio: (propYear + intYear) /
        (propCfg.premiumPerStoreYuan + intCfg.premiumPerStoreYuan) } };
}
/* 没逐店记账的店估算校准只读出口：眼下锚点（同城/全部逐店记账的店真实
 * 日营收均值）、这些店以往出险理赔记录、逐家估算值与依据、
 * 校准前后各档期望赔付率。只读不落键不动现金。 */
function riskmgmtAggregateCalibration() {
  var anchors = _riskDetailedRevenueAnchors();
  var claimAnchor = _riskAggregateClaimAnchor();
  var aggList = (_riskAggregateStores() || []).filter(function (st) {
    return st && typeof st === 'object' &&
      st.status !== '已关闭' && st.status !== '关闭' &&
      !_riskPremiumTierOf(st.revenue);
  });
  var details = aggList.map(function (st) {
    return _riskAggregateEstimateDetail(st, anchors, claimAnchor);
  });
  var expected = riskmgmtExpectedPayout();
  return { anchors: { detailedStoreCount: anchors.detailedStoreCount,
      overallMeanDailyRevenueYuan: anchors.overallMeanDailyRevenueYuan,
      byCity: Object.keys(anchors.byCity).map(function (city) {
        return anchors.byCity[city];
      }) },
    claims: claimAnchor,
    estimate: { count: details.length, details: details,
      summary: _riskAggregateEstimateSummary(details, anchors, claimAnchor) },
    aggregateTiers: expected.aggregateTiers,
    payoutRatioBand: expected.payoutRatioBand,
    note: details.length
      ? '没逐店记日营收账的店，保费先对照同城逐店记账门店的真实日营收估算分档，' +
        '同城没有用全部逐店记账门店的均值，都读不到维持按城市与规模估算；' +
        '出险理赔记录够三起时再参一截停业损失。' +
        (claimAnchor.compositionText
          ? claimAnchor.compositionText + '。' : '') +
        '已投保的保单不回改，续保时才按眼下真实数重算。'
      : '眼下没有需要估算日营收的店。' +
        (claimAnchor.compositionText
          ? claimAnchor.compositionText + '。' : '') };
}
function _riskIncidentClaimText(name, r) {
  if (!r || !r.registered) return name + '这次没有登记上理赔。';
  if (r.status === '待审') {
    return name + '预计赔 ' + _riskMoney(r.payoutYuan) + '，审核到' + _riskDateTxt(r.dueDay) + '进账。';
  }
  return name + '拒赔：' + r.reason;
}
function _riskApplyIncidents(day) {
  /* 逐店记账的店逐家演算 + 没逐店记账的店轮抽，同一天合计不超过上限，
   * 逐店记账的店优先；只算日界当天，跳天不补中间日也不补抽查。 */
  var planned = riskmgmtIncidentsForDay(day)
    .concat(riskmgmtAggregateIncidentsForDay(day));
  if (!planned.length) return [];
  var peek = _riskPeek();
  var known = {};
  if (peek) {
    (Array.isArray(peek.incidents) ? peek.incidents : []).forEach(function (x) {
      if (x && x.id) known[x.id] = true;
    });
    (Array.isArray(peek.claims) ? peek.claims : []).forEach(function (c) {
      if (c && c.eventId) known[c.eventId] = true;
    });
  }
  var fresh = planned.filter(function (x) {
    return !known[x.id] && !known[x.id + '-property'] && !known[x.id + '-interruption'];
  }).slice(0, RISK_PARAMS.incidentMaxPerDay);
  if (!fresh.length) return []; /* 同一件事只结算一次 */
  var applied = [];
  fresh.forEach(function (x) {
    var cfg = RISK_PARAMS.incidents[x.type];
    /* 先登记两笔理赔（财产类走财产险、停业类走营业中断险），
     * 再真扣现金；现金不够的部分记欠账，不藏账。登记不以账上
     * 现金够不够为前提，损失已经真实发生了。 */
    var propClaim = riskmgmtAutoClaim({ eventKind: cfg.propertyCover,
      eventId: x.id + '-property', lossYuan: x.propertyLossYuan,
      source: x.storeName + x.label + '财产损失', day: x.day,
      requireCash: false, storeName: x.storeName, city: x.city || '',
      incidentType: x.type,
      affectedDays: x.affectedDays });
    var intClaim = riskmgmtAutoClaim({ eventKind: cfg.interruptionCover,
      eventId: x.id + '-interruption', lossYuan: x.interruptionLossYuan,
      source: x.storeName + x.label + '停业损失', day: x.day,
      requireCash: false, storeName: x.storeName, city: x.city || '',
      incidentType: x.type,
      affectedDays: x.affectedDays,
      claimBasis: x.aggregate ? 'current' : null,
      claimBasisSource: x.aggregate ? 'recorded' : null,
      dailyRevenueYuan: x.aggregate ? x.dailyRevenueYuan : null });
    var s = _riskEnsure();
    if (!s) return;
    var cash = _riskCash();
    var pay = cash == null ? 0 : Math.min(Math.max(0, Math.floor(cash)), x.totalLossYuan);
    if (pay > 0 && !_riskSpend(pay, x.storeName + x.label + '损失')) pay = 0;
    var arrears = x.totalLossYuan - pay;
    if (arrears > 0) {
      s.incidentArrears.push({ id: x.id + '-arrears', amountYuan: arrears,
        day: x.day, storeName: x.storeName,
        why: x.storeName + x.label + '损失欠款' });
    }
    var text = _riskDateTxt(x.day) + '，' + (x.city ? x.city + '的' : '') +
      x.storeName + '出了' + x.label + '：' + cfg.desc +
      '财产损失 ' + _riskMoney(x.propertyLossYuan) + '，停业损失 ' +
      _riskMoney(x.interruptionLossYuan) + '（这家店受影响 ' + x.affectedDays +
      ' 天，到' + _riskDateTxt(x.untilDay) + '；这几天' + _riskTrafficText(x.trafficFactor) +
      '，少卖的钱体现在这家店的营业额里，这里扣的停业损失是房租、人工这些' +
      '照付的开支，两笔不重复算' +
      (x.dailyRevenueEstimated
        ? '；这家店没逐店记日营收账，停业损失按校准估算日营收 ' +
          _riskMoney(x.dailyRevenueYuan) + ' 折算' : '') +
      '），合计 ' + _riskMoney(x.totalLossYuan) + '，' +
      (pay > 0 ? '已从公司账上扣 ' + _riskMoney(pay) : '账上现金一分没扣动') +
      (arrears > 0 ? '，还欠 ' + _riskMoney(arrears) + ' 没付，记在欠账里，账上有钱了记得补付' : '') +
      '。' + _riskIncidentClaimText('财产险', propClaim) +
      _riskIncidentClaimText('营业中断险', intClaim);
    var rec = { id: x.id, day: x.day, type: x.type, label: x.label,
      storeKey: x.storeKey || '', storeName: x.storeName,
      city: x.city || '', aggregate: !!x.aggregate,
      trafficFactor: _riskNum(x.trafficFactor) != null ? x.trafficFactor : 1,
      propertyLossYuan: x.propertyLossYuan,
      interruptionLossYuan: x.interruptionLossYuan, totalLossYuan: x.totalLossYuan,
      paidYuan: pay, arrearsYuan: arrears, arrearsLeftYuan: arrears,
      affectedDays: x.affectedDays,
      untilDay: x.untilDay,
      dailyRevenueYuan: _riskNum(x.dailyRevenueYuan) != null
        ? Math.round(x.dailyRevenueYuan) : null,
      dailyRevenueEstimated: !!x.dailyRevenueEstimated,
      claimEventIds: [x.id + '-property', x.id + '-interruption'], text: text };
    if (x.aggregate) {
      rec.claimBasis = 'current';
      rec.claimBasisSource = 'recorded';
    }
    s.incidents.push(rec);
    if (s.incidents.length > RISK_PARAMS.incidentLogCap) {
      s.incidents.splice(0, s.incidents.length - RISK_PARAMS.incidentLogCap);
    }
    s.lastDay = Math.max(s.lastDay || x.day, x.day);
    _riskLog(s, x.day, text, -pay);
    _riskFeed((x.city ? x.city + '的' : '') + x.storeName + x.label,
      '财产损失 ' + _riskMoney(x.propertyLossYuan) +
      '，停业损失 ' + _riskMoney(x.interruptionLossYuan) + '，受影响 ' +
      x.affectedDays + ' 天。' +
      (arrears > 0 ? '账上现金不够，还欠 ' + _riskMoney(arrears) + '。' : ''));
    applied.push(rec);
  });
  if (applied.length) _riskBump();
  return applied;
}
/* 补付门店出事欠下的钱：账上有多少先付多少，付清为止。 */
function riskPayIncidentArrears() {
  var peek = _riskPeek();
  var list = peek && Array.isArray(peek.incidentArrears) ? peek.incidentArrears : [];
  var total = list.reduce(function (sum, a) {
    return sum + Math.max(0, Math.round(+(a && a.amountYuan) || 0));
  }, 0);
  if (!total) return { ok: false, paidYuan: 0, remainingYuan: 0,
    reason: '眼下没有欠着的出事账。' };
  var cash = _riskCash();
  var pay = cash == null ? 0 : Math.min(Math.max(0, Math.floor(cash)), total);
  if (pay <= 0) {
    return { ok: false, paidYuan: 0, remainingYuan: total,
      reason: '还欠着 ' + _riskMoney(total) + ' 出事账，账上现金不够补付，先记在欠账里。' };
  }
  if (!_riskSpend(pay, '补付门店出事欠款')) {
    return { ok: false, paidYuan: 0, remainingYuan: total,
      reason: '补付没付出去，欠账 ' + _riskMoney(total) + ' 还记在账上。' };
  }
  var s = _riskEnsure();
  var left = pay;
  s.incidentArrears = s.incidentArrears.filter(function (a) {
    var take = Math.min(left, a.amountYuan);
    if (take > 0) {
      left -= take;
      a.amountYuan -= take;
      /* 出事记录里还欠多少跟着变，免得补清了还写着欠账。 */
      var recId = a.id.replace(/-arrears$/, '');
      (s.incidents || []).forEach(function (x) {
        if (x && x.id === recId) {
          x.arrearsLeftYuan = Math.max(0, (x.arrearsLeftYuan || 0) - take);
        }
      });
    }
    return a.amountYuan > 0;
  });
  var remaining = total - pay;
  _riskLog(s, _riskDay(), '补付了门店出事欠款 ' + _riskMoney(pay) +
    (remaining > 0 ? '，还欠 ' + _riskMoney(remaining) + '。' : '，欠账清了。'), -pay);
  _riskBump();
  return { ok: true, paidYuan: pay, remainingYuan: remaining,
    text: '补付了 ' + _riskMoney(pay) + ' 出事欠款' +
      (remaining > 0 ? '，还欠 ' + _riskMoney(remaining) + '。' : '，欠账清了。') };
}

/* ================= 日界推进（幂等） ================= */
function riskmgmtV255Tick(day) {
  var target = _riskNum(day) != null ? Math.floor(day) : _riskDay();
  /* v3.41 B 组：补跑封顶（与 pace/overseas 同口径）——目标日
   * 不越存档上限 36500，补跑窗至多 370 天，毒档负天文基线
   * 不逐日磨到挂死。 */
  target = Math.min(36500, target);
  var s = _riskPeek();
  if (!s) {
    /* 没动过保险也照常过日子：只看日界当天有没有店出事，
     * 没出事不落键、零变化；真出事才登记损失与理赔。 */
    var appliedFirst = _riskApplyIncidents(target);
    if (!appliedFirst.length) return { ok: true, changed: false, incidents: [] };
    var ns = _riskPeek();
    if (ns) {
      ns.lastTickDay = target;
      ns.lastDay = Math.max(ns.lastDay || target, target);
    }
    return { ok: true, changed: true, incidents: appliedFirst };
  }
  _riskHeal(s);
  if (target - s.lastTickDay > 370) s.lastTickDay = target - 370;
  if (target <= s.lastTickDay) {
    /* 日子没往前走也把到期的待审结了（旧档待审可能已经过期），
     * 结过就转已赔，重复调用零变化；出事不重复结算。 */
    var settledOnly = _riskSettleDueClaims(s, target);
    if (settledOnly) _riskBump();
    return { ok: true, changed: settledOnly, incidents: [] };
  }
  var changed = false;
  while (s.lastTickDay < target) {
    var d = s.lastTickDay + 1;
    Object.keys(s.policies).forEach(function (k) {
      var p = s.policies[k], cfg = RISK_PARAMS.insurance[k];
      if (p.status !== '生效中') return;
      if (!p.reminded && d >= p.endDay - RISK_PARAMS.renewRemindDays && d <= p.endDay) {
        p.reminded = true;
        _riskLog(s, d, cfg.name + '到' + _riskDateTxt(p.endDay) + '到期，记得在到期前续保，断了保再出事就没得赔了。', 0);
        _riskFeed(cfg.name + '快到期了', '保到' + _riskDateTxt(p.endDay) + '，记得续保。');
        changed = true;
      }
      if (d > p.endDay) {
        p.status = '已到期';
        _riskLog(s, d, cfg.name + '到期了，保单失效。保期内一共赔付 ' + _riskMoney(p.paidTotalYuan) +
          '。要继续保就重新投保，断保期间出事没有赔付。', 0);
        _riskFeed(cfg.name + '已到期', '保单失效，要继续保请重新投保。');
        changed = true;
      }
    });
    Object.keys(s.drills).forEach(function (k) {
      var dr = s.drills[k], cfg = RISK_PARAMS.drills[k];
      if (dr.active && d >= dr.active.finishDay) {
        dr.active = null;
        dr.count += 1;
        dr.lastDoneDay = d;
        dr.score = Math.min(RISK_PARAMS.drillScoreCap, dr.score + RISK_PARAMS.drillScoreGain);
        dr.lastDecayDay = d;
        _riskLog(s, d, cfg.name + '演练结束（第 ' + dr.count + ' 场）。真出事时处置更顺手，损失最多能少三成，' +
          '眼下这份本事约能少 ' + Math.round(riskmgmtMitigation(k) * 100) +
          '%。本事会随时间生疏，每满 30 天降一截，记得复演。', 0);
        changed = true;
      } else if (!dr.active && dr.score > 0) {
        var steps = Math.floor((d - dr.lastDecayDay) / 30);
        if (steps > 0) {
          dr.score = Math.max(0, dr.score - steps * RISK_PARAMS.drillDecayPer30Days);
          dr.lastDecayDay += steps * 30;
          _riskLog(s, d, cfg.name + '许久没复演，处置本事生疏了些（眼下 ' + dr.score +
            ' 分），真出事能少损失的成数也跟着降。再演练一场能补回来。', 0);
          changed = true;
        }
      }
    });
    if (_riskSettleDueClaims(s, d)) changed = true;
    s.lastTickDay = d;
  }
  s.lastDay = Math.max(s.lastDay, target);
  /* 门店出事只算日界当天（跳天不补中间日），同一件事防重复。 */
  var applied = _riskApplyIncidents(target);
  if (applied.length) changed = true;
  if (changed) _riskBump();
  return { ok: true, changed: changed, incidents: applied };
}

/* ================= 只读总览（不落键） ================= */
function riskmgmtOverview() {
  var s = _riskPeek();
  var day = _riskDay();
  var ov = {
    started: !!s, day: day, map: riskmgmtMap(),
    policies: {}, claims: [], drills: {}, log: [],
    incidents: [], incidentArrears: [], incidentArrearsYuan: 0,
    claimSummary: { pendingCount: 0, pendingYuan: 0, paidCount: 0,
      paidYuan: 0, rejectedCount: 0, nextDueDay: null },
    expectedPayout: riskmgmtExpectedPayout(),
    aggregateCalibration: riskmgmtAggregateCalibration()
  };
  Object.keys(RISK_PARAMS.insurance).forEach(function (k) {
    var cfg = RISK_PARAMS.insurance[k];
    var p = s && s.policies ? s.policies[k] : null;
    ov.policies[k] = { kind: k, name: cfg.name, desc: cfg.desc, covers: cfg.covers.slice(),
      quote: _riskQuote(k),
      policy: p ? { premiumYuan: p.premiumYuan, coverYuan: p.coverYuan,
        deductibleYuan: p.deductibleYuan, storeCount: p.storeCount,
        premiumTierBreakdown: _riskCleanTierBreakdown(p.premiumTierBreakdown),
        unknownRevenueCount: (_riskNum(p.unknownRevenueCount) != null &&
          p.unknownRevenueCount >= 0) ? Math.round(p.unknownRevenueCount) : null,
        estimatedRevenueCount: (_riskNum(p.estimatedRevenueCount) != null &&
          p.estimatedRevenueCount >= 0) ? Math.round(p.estimatedRevenueCount) : null,
        estimatedRevenueBasis: _riskCleanEstimateBasis(p.estimatedRevenueBasis),
        startDay: p.startDay, endDay: p.endDay, status: p.status,
        paidTotalYuan: p.paidTotalYuan,
        pendingYuan: _riskPendingReserved(s, k, p.endDay),
        coverLeftYuan: Math.max(0, p.coverYuan - p.paidTotalYuan -
          _riskPendingReserved(s, k, p.endDay)),
        daysLeft: p.endDay - day } : null };
  });
  Object.keys(RISK_PARAMS.drills).forEach(function (k) {
    var cfg = RISK_PARAMS.drills[k];
    var d = s && s.drills ? s.drills[k] : null;
    ov.drills[k] = { kind: k, name: cfg.name, desc: cfg.desc, days: cfg.days,
      costYuan: _riskDrillCost(k),
      score: _riskDrillScore(k, day),
      mitigation: riskmgmtMitigation(k),
      count: d ? d.count : 0,
      lastDoneDay: d ? d.lastDoneDay : null,
      active: d && d.active ? { startDay: d.active.startDay, finishDay: d.active.finishDay,
        costYuan: d.active.costYuan } : null };
  });
  if (s && Array.isArray(s.claims)) {
    /* 参算判读现算明示：旧档还没补记号也照样写清新旧，
     * 只读总览不顺手改档（补记号走读档自愈）。 */
    var basisByClaim = {}, basisByIncident = {};
    (ov.aggregateCalibration.claims.records || []).forEach(function (r) {
      if (r.claimEventId) basisByClaim[r.claimEventId] = r;
      if (r.incidentId) basisByIncident[r.incidentId] = r;
    });
    ov.claims = s.claims.map(function (c) {
      var status = ['待审', '已赔', '拒赔'].indexOf(c.status) >= 0 ? c.status
        : (c.payoutYuan > 0 ? '已赔' : '拒赔');
      return { eventId: c.eventId, kind: c.kind || null,
        insuranceName: c.kind && RISK_PARAMS.insurance[c.kind]
          ? RISK_PARAMS.insurance[c.kind].name : '',
        eventKind: c.eventKind || '', lossYuan: c.lossYuan,
        rawLossYuan: _riskNum(c.rawLossYuan) != null ? c.rawLossYuan : c.lossYuan,
        savedYuan: _riskNum(c.savedYuan) != null ? c.savedYuan : 0,
        mitigationRate: _riskNum(c.mitigationRate) != null ? c.mitigationRate : 0,
        payoutYuan: status === '拒赔' ? 0 : c.payoutYuan, day: c.day,
        auto: !!c.auto, source: _riskWorldText(c.source || (c.auto ? '出事登记' : '补登记')),
        status: status, reason: _riskWorldText(c.reason || ''),
        dueDay: _riskNum(c.dueDay) != null ? c.dueDay : null,
        paidDay: _riskNum(c.paidDay) != null ? c.paidDay : null,
        deductibleYuan: _riskNum(c.deductibleYuan) != null ? c.deductibleYuan : 0,
        storeName: typeof c.storeName === 'string' ? c.storeName : '',
        city: typeof c.city === 'string' ? c.city : '',
        incidentType: typeof c.incidentType === 'string' ? c.incidentType : '',
        affectedDays: _riskNum(c.affectedDays) != null ? c.affectedDays : null,
        claimBasis: basisByClaim[c.eventId] ? basisByClaim[c.eventId].basis : null,
        claimBasisLabel: basisByClaim[c.eventId]
          ? basisByClaim[c.eventId].basisLabel : '',
        claimBasisSource: basisByClaim[c.eventId]
          ? basisByClaim[c.eventId].claimBasisSource : null,
        claimBasisSourceLabel: basisByClaim[c.eventId]
          ? basisByClaim[c.eventId].claimBasisSourceLabel : '',
        claimWeight: basisByClaim[c.eventId] ? basisByClaim[c.eventId].weight : null };
    });
    ov.claims.forEach(function (c) {
      if (c.status === '待审') {
        ov.claimSummary.pendingCount += 1;
        ov.claimSummary.pendingYuan += c.payoutYuan;
        if (c.dueDay != null && (ov.claimSummary.nextDueDay == null ||
            c.dueDay < ov.claimSummary.nextDueDay)) {
          ov.claimSummary.nextDueDay = c.dueDay;
        }
      } else if (c.status === '已赔') {
        ov.claimSummary.paidCount += 1;
        ov.claimSummary.paidYuan += c.payoutYuan;
      } else ov.claimSummary.rejectedCount += 1;
    });
    ov.log = Array.isArray(s.log) ? s.log.map(function (e) {
      return { id: e.id, day: e.day, text: _riskWorldText(e.text), amount: e.amount };
    }) : [];
    var claimById = {};
    ov.claims.forEach(function (c) { claimById[c.eventId] = c; });
    ov.incidents = (Array.isArray(s.incidents) ? s.incidents : []).map(function (x) {
      return { id: x.id, day: x.day, type: x.type,
        label: RISK_PARAMS.incidents[x.type] ? RISK_PARAMS.incidents[x.type].label : x.type,
        storeKey: typeof x.storeKey === 'string' ? x.storeKey : '',
        storeName: x.storeName,
        city: typeof x.city === 'string' ? x.city : '',
        aggregate: !!x.aggregate,
        trafficFactor: _riskNum(x.trafficFactor) != null ? x.trafficFactor : 1,
        propertyLossYuan: x.propertyLossYuan,
        interruptionLossYuan: x.interruptionLossYuan,
        totalLossYuan: x.totalLossYuan, paidYuan: x.paidYuan,
        arrearsYuan: x.arrearsYuan,
        arrearsLeftYuan: _riskNum(x.arrearsLeftYuan) != null ? x.arrearsLeftYuan : x.arrearsYuan,
        affectedDays: x.affectedDays,
        untilDay: x.untilDay,
        dailyRevenueYuan: _riskNum(x.dailyRevenueYuan) != null
          ? Math.round(x.dailyRevenueYuan) : null,
        dailyRevenueEstimated: !!x.dailyRevenueEstimated,
        claimBasis: basisByIncident[x.id] ? basisByIncident[x.id].basis : null,
        claimBasisLabel: basisByIncident[x.id]
          ? basisByIncident[x.id].basisLabel : '',
        claimBasisSource: basisByIncident[x.id]
          ? basisByIncident[x.id].claimBasisSource : null,
        claimBasisSourceLabel: basisByIncident[x.id]
          ? basisByIncident[x.id].claimBasisSourceLabel : '',
        claimWeight: basisByIncident[x.id] ? basisByIncident[x.id].weight : null,
        text: _riskWorldText(x.text || ''),
        /* v2.81 只读现算：这笔出事哪类理赔还没登记（补登记钮的数据，
         * 数全来自出事记录本身，玩家不用填）。 */
        missingClaims: (function () {
          var cfg281 = RISK_PARAMS.incidents[x.type] || {};
          var out281 = [];
          [['property', x.propertyLossYuan, cfg281.propertyCover],
           ['interruption', x.interruptionLossYuan, cfg281.interruptionCover]
          ].forEach(function (part) {
            var eid281 = x.id + '-' + part[0];
            if (part[1] > 0 && !claimById[eid281]) {
              out281.push({ kind: part[0], eventId: eid281,
                lossYuan: part[1], eventKind: part[2] || '',
                insuranceName: RISK_PARAMS.insurance[part[0]].name });
            }
          });
          return out281;
        })(),
        claims: (x.claimEventIds || []).map(function (id) {
          var c = claimById[id];
          return c ? { eventId: id, insuranceName: c.insuranceName,
            eventKind: c.eventKind, lossYuan: c.lossYuan, status: c.status,
            payoutYuan: c.payoutYuan, dueDay: c.dueDay, paidDay: c.paidDay,
            reason: c.reason } : { eventId: id, status: '暂无' };
        }) };
    });
    ov.incidentArrears = (Array.isArray(s.incidentArrears) ? s.incidentArrears : [])
      .map(function (a) {
        return { id: a.id, amountYuan: a.amountYuan, day: a.day,
          storeName: a.storeName, why: a.why };
      });
    ov.incidentArrearsYuan = ov.incidentArrears.reduce(function (sum, a) {
      return sum + a.amountYuan;
    }, 0);
  }
  return ov;
}

/* ================= 界面 ================= */
function riskmgmtHTML() {
  var ov = riskmgmtOverview();
  var h = '<div class="riskmgmt-card">';
  h += '<h3>风险地图、保险与应急演练</h3>';
  h += '<p>先看清眼下哪几处最容易出事，再决定投哪份保、演哪套预案。地图只是看，不花钱；投保与演练由你亲手开，店里真出事时损失与理赔会记在这里。</p>';

  h += '<h4>全面风险地图（眼下整体：' + _riskEsc(ov.map.overall) + '）</h4>';
  h += '<ul>';
  ov.map.items.forEach(function (it) {
    h += '<li>' + _riskEsc(it.name) + '：<b>' + _riskEsc(it.level) + '</b>。' + _riskEsc(it.basis) + '</li>';
  });
  h += '</ul>';

  h += '<h4>保险组合</h4>';
  Object.keys(ov.policies).forEach(function (k) {
    var e = ov.policies[k], q = e.quote, p = e.policy;
    var cfg = RISK_PARAMS.insurance[k];
    h += '<div><b>' + _riskEsc(e.name) + '</b>：' + _riskEsc(e.desc) + '保的是' + _riskEsc(e.covers.join('、')) + '。';
    if (cfg.premiumTiersYuan) {
      var th = RISK_PARAMS.premiumTierThresholdsYuan;
      h += '保费按每家店的日营收分三档：日营收不到 ' + _riskMoney(th.lowBelowDailyRevenueYuan) +
        ' 的低档每店每年保费 ' + _riskMoney(cfg.premiumTiersYuan.low) + '，' +
        _riskMoney(th.lowBelowDailyRevenueYuan) + ' 到不到 ' + _riskMoney(th.highFromDailyRevenueYuan) +
        ' 的中档每店每年保费 ' + _riskMoney(cfg.premiumTiersYuan.mid) + '，' +
        _riskMoney(th.highFromDailyRevenueYuan) + ' 起的高档每店每年保费 ' +
        _riskMoney(cfg.premiumTiersYuan.high) +
        '。没逐店记日营收账的店，保费先对照同城逐店记账门店的真实日营收估算分档' +
        '（同城没有用全部逐店记账门店的均值，都读不到才按所在城市与店面规模估算分档），' +
        '估算值与依据在下面明示。';
    } else {
      h += '每店每年保费 ' + _riskMoney(cfg.premiumPerStoreYuan) + '。';
    }
    h += '每店保额 ' + _riskMoney(cfg.coverPerStoreYuan) +
      '，每次出险先自己承担免赔额 ' + _riskMoney(cfg.deductibleYuan) + '。';
    if (p && p.status === '生效中') {
      var policyTierText = _riskTierBreakdownText(p.premiumTierBreakdown, p.unknownRevenueCount,
        p.estimatedRevenueCount, p.estimatedRevenueBasis);
      h += '眼下在保：这份保单投保时保费 ' + _riskMoney(p.premiumYuan) +
        (policyTierText ? '（按当时日营收分档：' + policyTierText + '）' : '') +
        '，保期内就按这个数走，店里营收变了也不回头改。保额 ' + _riskMoney(p.coverYuan) +
        '（还剩 ' + _riskMoney(p.coverLeftYuan) +
        (p.pendingYuan > 0 ? '，其中 ' + _riskMoney(p.pendingYuan) + ' 已留给待审理赔' : '') +
        '），免赔额 ' + _riskMoney(p.deductibleYuan) + '，保到' + _riskDateTxt(p.endDay) + '（还剩 ' + p.daysLeft + ' 天）。';
      if (p.daysLeft <= RISK_PARAMS.renewRemindDays) {
        var renewTierText = _riskTierBreakdownText(q.tierBreakdown, q.unknownRevenueCount,
          q.estimatedRevenueCount, q.estimatedRevenueBasis);
        h += ' 快到期了，记得续保' +
          (q.premiumYuan != null ? '：按眼下营收续保一年保费 ' + _riskMoney(q.premiumYuan) +
            (renewTierText ? '（' + renewTierText + '）' : '') : '') +
          '。 <button onclick="GAME.mut.riskmgmt.buyInsurance(\'' + k + '\')">续保一年' +
          (q.premiumYuan != null ? ' · ' + _riskMoney(q.premiumYuan) : '') + '</button>';
      }
    } else {
      if (p) h += '上一份已到期失效，断保期间出事没有赔付。';
      if (q.premiumYuan == null) {
        h += '门店数眼下暂无，保费没法按规模算，先投不了。';
      } else {
        var quoteTierText = _riskTierBreakdownText(q.tierBreakdown, q.unknownRevenueCount,
          q.estimatedRevenueCount, q.estimatedRevenueBasis);
        h += '一年保费 ' + _riskMoney(q.premiumYuan) + '（' + q.storeCount + ' 家店' +
          (quoteTierText ? '，按日营收分档：' + quoteTierText : '') + '），保额 ' +
          _riskMoney(q.coverYuan) + '，每次出险先自己承担免赔额 ' + _riskMoney(q.deductibleYuan) + '。 ' +
          '<button onclick="GAME.mut.riskmgmt.buyInsurance(\'' + k + '\')">投保' + _riskEsc(e.name) + '一年</button>';
      }
    }
    h += '</div>';
  });
  var cal = ov.aggregateCalibration;
  if (cal && cal.estimate && cal.estimate.count > 0) {
    var pct = function (r) { return Math.round(r * 100) + '%'; };
    h += '<p>没逐店记账门店的估算日营收：' +
      _riskEsc(_riskWorldText(cal.estimate.summary ? cal.estimate.summary.text : '')) +
      '。这些店真出事时，停业损失也按这份估算日营收折算，' +
      '保费档位与赔付对得上。按各档代表日营收估算，校准前低、中、高三档' +
      '往后一年大约能赔回保费的 ' +
      cal.aggregateTiers.map(function (t) { return pct(t.before.payoutRatio); }).join('、') +
      '，校准后大约能赔回 ' +
      cal.aggregateTiers.map(function (t) { return pct(t.after.payoutRatio); }).join('、') +
      '，三档大致均衡。已投保的保单不回改，续保时才按眼下真实数重算。</p>';
  }
  h += '<p>真出事时理赔会自己登记下来：投了保的先待审，损失减免赔额、封顶保额，审核 ' +
    RISK_PARAMS.claimReviewDays + ' 天后赔款进公司账上。哪笔出事漏登记了理赔，就在下面出事记录那一行按真实损失补报，不用自己填数；补报的也先待审、审核 ' +
    RISK_PARAMS.claimReviewDays + ' 天，出事那天不在保期内的补报了也不赔。同一件事只赔一次。没投保的那类只登记、没有赔付，缘由都写在台账里。</p>';
  h += '<h4>理赔台账</h4>';
  if (!ov.claims.length) {
    h += '<p>还没有理赔记录。食安、财产、停业这类事真造成损失时，这里会记下每一笔：损失多少、赔不赔、为什么。</p>';
  } else {
    var cs = ov.claimSummary;
    h += '<p>待审 ' + cs.pendingCount + ' 笔' +
      (cs.pendingCount ? '（预计到账 ' + _riskMoney(cs.pendingYuan) +
        (cs.nextDueDay != null ? '，最近一笔' + _riskDateTxt(cs.nextDueDay) + '进账' : '') + '）' : '') +
      '，已赔 ' + cs.paidCount + ' 笔（共 ' + _riskMoney(cs.paidYuan) +
      '），拒赔 ' + cs.rejectedCount + ' 笔。</p>';
    ['待审', '已赔', '拒赔'].forEach(function (status) {
      var rows = ov.claims.filter(function (c) { return c.status === status; });
      if (!rows.length) return;
      h += '<div><b>' + status + '</b>' +
        (rows.length > 8 ? '（最近 8 笔）' : '') + '</div><ul>';
      rows.slice(-8).reverse().forEach(function (c) {
        h += '<li>' + _riskDateTxt(c.day) + ' · ' + (c.city ? _riskEsc(c.city) + ' · ' : '') +
          _riskEsc(c.source) + '（' + _riskEsc(c.eventKind) +
          (c.affectedDays != null ? '，受影响 ' + c.affectedDays + ' 天' : '') +
          '）损失 ' + _riskMoney(c.lossYuan) +
          (c.savedYuan > 0 ? '（原 ' + _riskMoney(c.rawLossYuan) + '，演练处置少花 ' +
            _riskMoney(c.savedYuan) + '）' : '') + '。';
        if (status === '待审') {
          h += _riskEsc(c.insuranceName) + '预计赔 ' + _riskMoney(c.payoutYuan) +
            '，审核到' + _riskDateTxt(c.dueDay) + '进账。' + _riskEsc(c.reason);
        } else if (status === '已赔') {
          h += _riskEsc(c.insuranceName) + '赔付 ' + _riskMoney(c.payoutYuan) +
            (c.paidDay != null ? '，' + _riskDateTxt(c.paidDay) + '已进账' : '，已进账') +
            '。' + _riskEsc(c.reason);
        } else {
          h += '拒赔：' + _riskEsc(c.reason);
        }
        if (c.claimBasisLabel) {
          h += '这笔停业损失是' + _riskEsc(c.claimBasisLabel) +
            (c.claimBasisSourceLabel
              ? '（' + _riskEsc(c.claimBasisSourceLabel) + '）' : '') +
            (c.claimBasis === 'legacy'
              ? '，往后参算估算时会逐步退下去；已经赔的钱不回头改。'
              : '，参算估算时按真实数算。');
        }
        h += '</li>';
      });
      h += '</ul>';
    });
  }

  h += '<h4>门店出事记录</h4>';
  h += '<p>店里出事停业的几天，来客会明显变少，少卖的钱体现在那家店的营业额里；' +
    '记录里扣的停业损失是房租、人工这些照付的开支，两笔不重复算。' +
    '财产损失是修缮与报废的钱。各地门店出事都会记在这里，写清城市与损失。</p>';
  if (!ov.incidents.length) {
    h += '<p>还没有门店出事的记录。店里真着火、停水停电或设备坏了，这里会记下损失与理赔的下文。</p>';
  } else {
    h += '<ul>';
    ov.incidents.slice(-8).reverse().forEach(function (x) {
      h += '<li>' + _riskEsc(x.text) +
        (x.claimBasisLabel
          ? ' 这笔停业损失是' + _riskEsc(x.claimBasisLabel) +
            (x.claimBasisSourceLabel
              ? '（' + _riskEsc(x.claimBasisSourceLabel) + '）。' : '。')
          : '') +
        (x.arrearsYuan > 0 && x.arrearsLeftYuan === 0 ? ' 这笔欠账后来已经补清了。' : '');
      x.claims.forEach(function (c) {
        if (c.status === '已赔') {
          h += ' ' + _riskEsc(c.insuranceName) + '赔款 ' + _riskMoney(c.payoutYuan) +
            (c.paidDay != null ? '已在' + _riskDateTxt(c.paidDay) + '进账' : '已进账') + '。';
        }
      });
      (x.missingClaims || []).forEach(function (mc) {
        h += ' 这笔' + _riskEsc(mc.insuranceName) + '还没登记理赔。 ' +
          '<button onclick="riskFileClaimUI(\'' + mc.kind + '\',\'' +
          _riskJsStr(mc.eventId) + '\',' + mc.lossYuan + ',\'' +
          _riskJsStr(mc.eventKind) + '\')">按这笔损失报' +
          _riskEsc(mc.insuranceName) + ' · ' + _riskMoney(mc.lossYuan) + '</button>';
      });
      h += '</li>';
    });
    h += '</ul>';
  }
  if (ov.incidentArrearsYuan > 0) {
    h += '<p>还有 ' + _riskMoney(ov.incidentArrearsYuan) + ' 出事账欠着没付（' +
      ov.incidentArrears.map(function (a) {
        return _riskEsc(a.why) + ' ' + _riskMoney(a.amountYuan);
      }).join('；') + '）。账上有钱了就补上，别让修缮与供货的人久等。 ' +
      '<button onclick="GAME.mut.riskmgmt.payIncidentArrears()">补付欠账</button></p>';
  }

  h += '<h4>应急预案演练</h4>';
  h += '<p>演练要花钱也要花几天，结束了才算数。练得越熟，真出事时损失越少（最多少三成）；久不复演本事会生疏。</p>';
  Object.keys(ov.drills).forEach(function (k) {
    var d = ov.drills[k];
    h += '<div><b>' + _riskEsc(d.name) + '</b>：' + _riskEsc(d.desc);
    if (d.active) {
      h += '正在演练，' + _riskDateTxt(d.active.finishDay) + '结束。';
    } else if (d.costYuan == null) {
      h += '门店数眼下暂无，花费没法按规模算，先开不了。';
    } else {
      h += '一场 ' + _riskMoney(d.costYuan) + '、' + d.days + ' 天。眼下处置本事 ' + d.score +
        ' 分，真出事约能少损失 ' + Math.round(d.mitigation * 100) + '%（已演练 ' + d.count + ' 场）。 ' +
        '<button onclick="GAME.mut.riskmgmt.startDrill(\'' + k + '\')">演练一场</button>';
    }
    h += '</div>';
  });

  h += '<h4>往来记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。投保、理赔、演练的每一笔进出都会记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (e) {
      h += '<li>' + _riskDateTxt(e.day) + '：' + _riskEsc(e.text) + '</li>';
    });
    h += '</ul>';
  }
  h += '</div>';
  return h;
}

/* v2.81 理赔补登记钮的回话：数全来自出事记录行，办完把结果说给
 * 老板听，办不成也明说原因（不在保期、损失对不上都在这里露面）。 */
function riskFileClaimUI(kind, eventId, lossYuan, eventKind) {
  var r = null;
  try { r = GAME.mut.riskmgmt.fileClaim(kind, eventId, lossYuan, eventKind); }
  catch (e) { r = null; }
  if (!r) r = { ok: false, reason: '这笔理赔眼下登记不了，回头再试。' };
  try {
    if (typeof toastMsg === 'function') {
      toastMsg(r.ok ? r.text : (r.reason || '这笔理赔先不登记。'));
    }
  } catch (e) {}
  return r;
}

/* ---------------- sel / mut 薄注册 ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.riskmgmtOverview) GAME.sel.riskmgmtOverview = riskmgmtOverview;
    if (GAME.sel && !GAME.sel.riskmgmtMap) GAME.sel.riskmgmtMap = riskmgmtMap;
    if (GAME.sel && !GAME.sel.riskmgmtStoreTrafficFactor) {
      GAME.sel.riskmgmtStoreTrafficFactor = riskmgmtStoreTrafficFactor;
    }
    if (GAME.sel && !GAME.sel.riskmgmtExpectedPayout) {
      GAME.sel.riskmgmtExpectedPayout = riskmgmtExpectedPayout;
    }
    if (GAME.sel && !GAME.sel.riskmgmtAggregateCalibration) {
      GAME.sel.riskmgmtAggregateCalibration = riskmgmtAggregateCalibration;
    }
    if (GAME.sel && !GAME.sel.riskmgmtAggregateClaimComposition) {
      GAME.sel.riskmgmtAggregateClaimComposition =
        riskmgmtAggregateClaimComposition;
    }
    if (GAME.mut && !GAME.mut.riskmgmt) {
      GAME.mut.riskmgmt = { buyInsurance: riskBuyInsurance, fileClaim: riskFileClaim,
        autoClaim: riskmgmtAutoClaim, payIncidentArrears: riskPayIncidentArrears,
        startDrill: riskStartDrill, mitigation: riskmgmtMitigation, tick: riskmgmtV255Tick,
        migrateAggregateClaims: riskmgmtMigrateAggregateClaims };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/riskmgmt.js，store.js 之后即可（全守卫）。
 *    全局名：RISK_PARAMS / RISK_KIND_ALIAS / risk* 函数 /
 *    riskmgmtV255Tick / riskmgmtRestore / riskmgmtHTML /
 *    riskmgmtOverview / riskmgmtMap / riskmgmtMitigation。
 * 2) 日界 tick：在日界推进处调 riskmgmtV255Tick(day)（幂等；玩家
 *    没动过时零变化）。保单续保提醒与到期、演练完成、处置能力
 *    衰减、待审理赔审核期满到账都在里面（sim.js 已接）。
 * 3) save.js 恢复段加一行（format 仍为 1）：
 *      if (g && g.riskmgmt) { try { GAME.state.riskmgmt = _saveClone(g.riskmgmt);
 *        if (typeof riskmgmtRestore === 'function') riskmgmtRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.riskmgmt 一个。
 * 4) 界面挂载：质量安全或总览拼 riskmgmtHTML()；按钮 onclick 直调
 *    GAME.mut.riskmgmt.*（buyInsurance / startDrill），宿主在调用后
 *    重渲染本卡片，失败时把返回的 reason 显示给老板。
 * 5) 事件侧接线（v2.56 已接）：真金损失结算处守卫式一行
 *      损失变量 = globalThis.riskmgmtAutoClaim
 *        ? riskmgmtAutoClaim({ eventKind, eventId, lossYuan, source }).lossYuan
 *        : 损失变量;
 *    打折（单一出口 riskmgmtMitigation，封顶七折）与理赔登记都在
 *    riskmgmtAutoClaim 里一次办完，同一 eventId 防重复。已接的点：
 *    crisis 安抚赔偿与结案罚款（罚款 claim:false 只打折）、kitchen
 *    批次召回 / 精准召回 / 断供应急采购溢价、cross 真实召回。
 *    水损等其余类别照上面一行接入即可。
 * 6) 门店真出事（v2.57）：火灾 / 停水停电 / 设备故障已在本文件
 *    日界内结算（riskmgmtV255Tick 当天逐店确定性演算，只算当天、
 *    跳天不补中间日；没出事不落键），集成组无需新增接线，拼版
 *    带上本文件即可。新增全局：riskmgmtIncidentsForDay（纯演算，
 *    不落键，勿在界面预告未来）、riskPayIncidentArrears（亦挂
 *    GAME.mut.riskmgmt.payIncidentArrears，界面按钮已接）。状态
 *    仍只有 GAME.state.riskmgmt 一个键（内含 incidents /
 *    incidentArrears），save.js 不用改。手动 fileClaim 自 v2.57
 *    起登记待审、审核 7 天到期进账（旧档已赔不受影响）；宿主若
 *    有「理赔已进账」类提示文案，须改成预计到账日口径。
 * 7) 守卫读取（只读，不改对方的账）：门店数与门店档案
 *    GAME.state.stores（total/list）、现金与借款 GAME.state.money
 *    （cash/loan/loans）、供应商 GAME.state.kitchen.suppliers
 *    （没有时请 kitchenState() 摆名册）、口碑 GAME.state.customers
 *    内的 rep/reputation 读数、对手 GAME.state.rivals 的
 *    brands/stores 家数。读不到逐项标暂无或拒绝动手，不编数。
 * 8) v2.58 校准：财产险保费每店每年 ¥1,800→¥2,100，营业中断险
 *    ¥1,500→¥700、免赔 ¥10,000→¥3,000，出险概率火灾
 *    0.0001→0.000012、停水停电 0.0006→0.00008、设备故障
 *    0.0009→0.0001（每店每天）。期望赔付约为保费的财产险 69%、
 *    营业中断险 63%、合算 68%（日营收 ¥6,000 基准，
 *    riskmgmtExpectedPayout() 复算，亦挂
 *    GAME.sel.riskmgmtExpectedPayout 与 riskmgmtOverview()
 *    .expectedPayout）。旧测试里写死的保费/免赔/现金断言
 *    （v255/v257）需按新数同步。已投保的旧保单保费与免赔按
 *    投保时记下的数走，不受校准影响。
 * 9) 停客流接线（集成组）：客流演算处乘单一出口
 *      客流 *= (typeof riskmgmtStoreTrafficFactor === 'function')
 *        ? riskmgmtStoreTrafficFactor(store.id, day) : 1;
 *    storeId 认逐店记账的店 id、没逐店记账的店 id（agg_N）或店名，day 省略为
 *    当天；停业期（出事日到恢复日前一天）返回 0–0.7 的来客
 *    比例（火灾 0–0.15、停水停电 0–0.3、设备故障 0.35–0.7，
 *    损失越大越低），无出险恒 1，只读不落键。分工防双计：
 *    riskmgmt 真扣的停业损失只算照付的固定开支，少卖的钱由
 *    本出口乘进客流后体现在营业额里，不要再另扣一笔停业损失。
 * 10) 聚合抽查（v2.58）：只读 GAME.state.sim2.aggStores 名册
 *    （sim.js 维护，含城市），每家每周轮抽一次、抽查日按七天
 *    累计机会演算，日界内自动结算，集成组无需新增接线；但须
 *    确保名册在日界 tick 前已被 sim 种子（SIM.aggStores() 已被
 *    调用过），名册不在时当天不抽查、不编店。纯演算出口
 *    riskmgmtAggregateIncidentsForDay(day) 不落键，勿在界面
 *    预告未来。出事记录新增 city / aggregate / storeKey /
 *    trafficFactor 字段，理赔单新增 city，均挂既有
 *    GAME.state.riskmgmt，save.js 不用改，存档格式仍为 1。
 * 11) 保费分档（v2.59）：财产险 / 营业中断险保费按门店日营收
 *    低 / 中 / 高三档逐店算（门槛与各档价在 RISK_PARAMS 顶部，
 *    中档价与 v2.58 一口价相同）；日营收读不到的店按中档算
 *    并在界面明示家数。保单新增 premiumTierBreakdown /
 *    unknownRevenueCount 两字段记投保时构成，旧保单没有这两
 *    字段照常读、保费不回改；状态仍只有 GAME.state.riskmgmt
 *    一键，save.js 不用改。riskmgmtExpectedPayout() 新增
 *    tiers 逐档复算，原有字段不变。
 * 12) 没逐店记账的店估算分档（v2.60）：报价时只读 sim2.aggStores
 *    名册，没逐店记账的店无日营收按城市与规模估算分档（参数在
 *    RISK_PARAMS.aggregatePremiumEstimate），估算家数记
 *    quote.estimatedRevenueCount 并随投保记进保单同名字段，
 *    界面明示；旧保单没有该字段读作暂无、保费不回改，续保
 *    才重算。集成组无需新增接线，save.js 不用改。
 * 13) 没逐店记账的店估算校准（v2.61）：估算先按同城逐店记账的店真实日
 *    营收均值回锚（没有同城用全部逐店记账的店均值，都读不到
 *    维持 v2.60 估算并明示），没逐店记账的店出险理赔记录满三起
 *    再参一截实际停业损失折回的日营收；参数在
 *    RISK_PARAMS.aggregatePremiumEstimate.calibration。
 *    quote 新增 estimatedRevenueDetails（逐家估算值与依据）
 *    与 estimatedRevenueBasis（汇总），随投保记进保单同名
 *    字段，旧保单读作暂无、保费不回改，续保才重算。
 *    没逐店记账的店出事停业损失改按校准估算日营收折算，出事记录
 *    新增 dailyRevenueYuan / dailyRevenueEstimated。
 *    riskmgmtExpectedPayout() 新增 aggregateTiers（校准
 *    前后各档期望赔付率）与 payoutRatioBand；新增只读
 *    riskmgmtAggregateCalibration()（亦挂
 *    GAME.sel.riskmgmtAggregateCalibration，overview 带
 *    aggregateCalibration）。状态仍只有
 *    GAME.state.riskmgmt 一键，save.js 不用改，存档格式
 *    仍为 1，集成组无需新增接线。
 * 14) 保险旧记录参算迁移（v2.62）：v2.61 前按 ¥6,000
 *    折算的没逐店记账的店旧记录，能从台账字段算回真实停业损失的
 *    按真实数全额参算，还原不了的记作旧记录逐步降权
 *    （每多一起真实记录减半，满三起退出），参数在
 *    calibration.legacyClaim*。迁移在 riskmgmtRestore()
 *    自愈里自动补记号（出事记录与停业理赔单新增
 *    claimBasis，理赔单另带 dailyRevenueYuan），幂等、
 *    不改历史损失与已赔金额，降权现算不落账；报价与
 *    界面明示参算构成。新增只读
 *    riskmgmtAggregateClaimComposition()（亦挂
 *    GAME.sel 同名）与 riskmgmtMigrateAggregateClaims()
 *    （亦挂 GAME.mut.riskmgmt.migrateAggregateClaims，
 *    无需界面按钮）。状态仍只有 GAME.state.riskmgmt
 *    一键，save.js 不用改，存档格式仍为 1，集成组无需
 *    新增接线。
 * 15) 理赔记录来历记号（v2.63）：出事记录与停业理赔单
 *    新增 claimBasisSource（recorded / ledger /
 *    prior-mark / unknown），新没逐店记账的店出事出生记 recorded，
 *    旧记录在 riskmgmtRestore() 自愈里按台账字段补记、
 *    判不了的记 unknown 并在台账逐笔明示来历不明，仍按
 *    旧记录降权。riskmgmtAggregateClaimComposition()
 *    新增 recordedCount / ledgerCount / priorMarkCount /
 *    unknownCount 与逐笔 claimBasisSource /
 *    claimBasisSourceLabel / claimBasisEvidence /
 *    sourceMarked；报价与保单构成新增 claimsUnknownCount；
 *    riskmgmtMigrateAggregateClaims() 新增
 *    sourceMarkedCount（migratedCount 仍只数参算记号）。
 *    状态仍只有 GAME.state.riskmgmt 一键，save.js 不用
 *    改，存档格式仍为 1，集成组无需新增接线。 */
