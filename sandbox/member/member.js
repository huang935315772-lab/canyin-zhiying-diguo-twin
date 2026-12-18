/* ================= 会员与私域 · 真账台账（sandbox/member/member.js） =================
 * 依据 MEMBER-DESIGN.md 一期范围（稿 §15 一期行）实现：
 *   · member 域懒种子与接管迁移：首次访问读 customers.members 的
 *     total / stored / bySeg 作初值，此后 member 域是唯一来源；
 *     customers.members 改为派生展示（本模块回填，补丁规格见 MEMBER-SPLICE.md）。
 *   · 四级体系（注册 / 银卡 / 金卡 / 黑金）：成长值只认实付（赠额不计、
 *     积分抵现部分不计、退款回扣）；升级即时；降级走年检（70% 保级线 +
 *     90 天补量期 + 一次最多降一级）。
 *   · 积分三笔账（发放 / 核销 / 过期）：100 积分 = ¥1，抵现单笔 ≤ 应付 20%，
 *     24 个月滚动过期；负债台账 liabilityYuan 恒等（未用积分 ÷ 100）。
 *   · 储值三段账：充值（现金只进本金、负债 += 本金 + 赠额）/ 消费（按本金
 *     占比转收入、赠额核销单列）/ 退款（本金退、赠额废、5 日到账）；
 *     单卡限额 ¥5,000；存管备付 30%（sel.storedEscrowFrozen 只约束储值池
 *     自身出账——退款走 spend 的 fromStoredPool 标记，不拦普通经营支出，
 *     v1.5.1 修复）；§5.5 三条红线硬拦。
 *   · 会员让利日结：memberDayTick 订阅 GAME 'time' 按天幂等自跑，按渗透率
 *     45% 种子口径推导会员消费，汇总各级让利（收入抵减口径，只记台账，
 *     不动 SIM 已结算营收）；接管后 30 天宽限期只演化不惩罚（不触发降级
 *     年检与流失预警）。
 *   · finance 快照三行只读口：sel.storedLiability / sel.pointsLiability /
 *     sel.memberConcessionMonth（快照侧补丁规格见 SPLICE）。
 *   · §10 对账四条的自检函数 membReconcile()（让利 / 储值两式 / 积分台账 /
 *     关域回归由自检脚本验）。
 * 会员价口径（对齐定案③，组长台账四项对齐第 3 条）：会员折扣价 / 会员
 * 专享价属「会员权益价」，不是自有渠道公开促销，不受平台独家价格条款
 * 锁定。本模块所有折扣均按权益价处理。
 * 二期（v2.23 落地沉睡召回 + 店群运营）：沉睡池按客层 × 等级聚合批次
 * 盘出（90 天没来记沉睡、180 天记流失先不打扰），召回发券真花钱、
 * 14 天窗口内回店的人真消费记账；店群按城市分组，新品预告 / 群专享价 /
 * 接龙订餐三件事真花钱、真进各店账，口碑只走 addImpulse campaign 口。
 * v2.24 流失预警工单 + 节日日历做实：30–89 天没来的银卡以上会员进
 *   预警池、生成回访工单（90 天以上归沉睡召回、180 天以上先不打扰，
 *   边界不重叠）；节日按真实日期提前排期活动、到期结算。
 * v2.25 会员专享位做实：按店在午晚高峰给银卡以上会员留座（金卡黑金
 *   优先），会员多回来花钱进真账，散客等位走掉的少收也进真账，
 *   两边口碑每周按客层落一笔；留多少由玩家按店定，留太多净账为负。
 * v2.26 会员专属菜专享位（稿 §8.4）：全网两个位子、金卡黑金可点、
 *   不占十二个菜单位；专享菜是 dishes 域真菜品，销量只从金卡黑金
 *   那份结账客流里分，营收与食材成本走既有结账归属真账（口径与
 *   定案数值见参数区 exclusiveDish*）。
 * v2.27 黑金新品优先试吃 + 试卖分层（稿 §8.4 遗留做实）：新菜定型
 *   后、正式上市前可先给黑金会员试吃 3–7 天（试吃价可选档），销量
 *   只从黑金那份结账客流里分；试吃结束出反馈（好评率/想再来吃），
 *   反响热烈上市首周卖得更旺并落一笔口碑，反响平平首周卖得慢一
 *   些、也可降价上市或回炉改配方；正式上市可先给金卡黑金卖一周
 *   再全员开卖，试卖这一周的账进上市评估。试吃菜不占专享位两道
 *   名额，试吃/试卖后可转入专享位候选（口径见参数区 tasting*）。
 * v2.78 积分快作废时给个说法：放满两年要作废的积分，提前两个月
 *   摆到台面上，玩家可花钱提醒会员回来用掉（回来的人真消费、用掉
 *   的分真冲账，三周后约三成多还会再来一趟），也可花钱给这批分
 *   延期三个月（欠账还在，只是晚点作废）；都不办就照旧作废。
 *   同一批分只提醒一次、只延期一次，办一回歇 14 天。
 * v2.79 积分作废快进对齐：多日快进时每批分在各自到期那天作废、
 *   日志落在到期日，提醒回来用分的结算赶在作废前按结算日结，
 *   与一天一天推进逐位一致；都不办作废总额不变。
 * v2.80 会员快进日子统一：召回/流失工单/节日/留座/深化四件事/
 *   升降级/日结推导等逐日结算，快进时都在事情真正发生的那天
 *   结账——新发积分批次日、让利月份、日志天数各落各天，
 *   与一天一天推进逐位一致；玩家当场办的事仍按今天记。
 * v3.10 会员分层与礼券闭环：按来得勤不勤、花得多不多、多久没来
 *   把会员分成新客/常客/高价值/沉睡四层摆到台面上（人数只从
 *   在册、沉睡池与近 30 天入会账派生，合计恒等于会员总数，不
 *   虚增）；沉睡唤醒可选券面大小，券越大回来的人越多、睡得越
 *   久越难请，与召回/认真请共用同一沉睡池和 45 天不打扰的规
 *   矩，同一批人不重复找；生日礼按未来 7 天过生日的人发、升
 *   级礼按刚升上来的人发，券发出去记账、真回来核销了才算回
 *   店消费，没核销的到期作废不花券钱。活动花费先过大事聚合
 *   门（满 ¥10,000 口径与全公司一致），被拦或拒绝一分不动。
 *   积分快作废仍走 v2.78 那一处处置，本版只在分层卡上报数，
 *   不另开提醒/作废通道，防双计。默认没办过任何一期，开局
 *   现金与人数零变化。
 * v2.83 积分白攒伤感情：没提醒过就整批作废的积分够一笔时，
 *   攒分的人心里不痛快，口碑落一笔、接下来一阵子来得少些；
 *   提醒过没回来的不算（人家知道，是自己没来），延期过的
 *   不作废自然不算。处置与不处置从此真有差别，见参数区。
 * 红线：现金只走 GAME.mut.money；口碑只走 GAME.mut.customers.addImpulse
 * （一期不调用）；不新造需求系数——会员对客流的影响只经宽容垫数据源
 * sel.memberShare 与既有营销活动两条既有路；不存 12 万会员个体，一律
 * 客层 × 等级聚合批次记账。
 * v2.19 会员运营台：入会活动 / 储值充值日 / 积分兑换周 / 处理退卡退款
 * 四个入口进会员运营页（membOpPlan / membOpPreview / membOpRun），
 * 人数金额确定性推导、带冷却，账全走上面既有真函数；二期桩不动。
 * v2.44 会员深化：分等级定规矩自己招呼（何时招呼/隔几天/每月
 *   最多花多少，可暂停）、按门店或商圈建会员群（群里专属券与
 *   拼团）、每月固定会员日（多打折/双倍积分/专属菜，排期结算）、
 *   久没来的老会员认真请一回（分档预算/招呼法子/话术，回来多少
 *   按睡了多久演算，结完出复盘）。四件事默认全关、不建群、不排期，
 *   开局零变化；只算增量——会员本来就会花的钱仍走门店结算，本
 *   模块只记多回来的人多花的钱，券只按真回来的人算，会员日当天
 *   分等级招呼与群里日常拉动停一停，同一批人不重复算。
 * 就绪旗 MEMBER_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 MEMB_PARAMS 参数区，可调数值集中于此。
 */
var MEMBER_READY = false;

/* ================= 参数区（稿 §14，可调数值集中于此，函数内不散写） ================= */
var MEMB_PARAMS = {
  growthPerYuan: 1,                 // MEMB_GROWTH_PER_YUAN：1 成长 / ¥1 实付
  tierThreshold: { silver: 2000, gold: 8000, black: 20000 }, // MEMB_TIER_*：滚动 12 月成长门槛
  tierSeedMix: { normal: 0.62, silver: 0.24, gold: 0.11, black: 0.03 }, // MEMB_TIER_SEED_MIX
  discount: { normal: 1, silver: 0.95, gold: 0.92, black: 0.88 },       // MEMB_DISCOUNT
  pointsMult: { normal: 1.0, silver: 1.2, gold: 1.5, black: 2.0 },      // MEMB_POINTS_MULT
  pointsPerYuan: 1,                 // MEMB_POINTS_PER_YUAN：1 积分 / ¥1 实付
  pointsPerYuanValue: 100,          // MEMB_POINTS_VALUE：100 积分 = ¥1
  pointsCashCap: 0.20,              // MEMB_POINTS_CASH_CAP：单笔抵现 ≤ 应付 20%
  pointsExpireMonths: 24,           // MEMB_POINTS_EXPIRE_MONTHS：24 个月滚动过期
  pointsExpireDays: 730,            // 过期天数口径（24 个月按 730 天落账，提前 60 天提醒见 expireWarnDays）
  /* v2.85 B7 积分封顶：单批是一天全网发放量级、总量对应负债
   * ¥100 亿封顶、累计计数再放宽十倍，坏档天文数洗回界内。 */
  pointsLotMax: 100000000, pointsTotalMax: 1000000000000,
  pointsCounterMax: 10000000000000,
  expireWarnDays: 60,
  storedTiers: [                    // MEMB_STORED_TIERS：充值档 → 赠额
    { pay: 100, gift: 8 }, { pay: 300, gift: 30 }, { pay: 500, gift: 60 }, { pay: 1000, gift: 150 },
  ],
  storedGiftCap: 0.20,              // MEMB_STORED_GIFT_CAP：合并赠送率 ≤ 20%（硬拦）
  cardLimit: 5000,                  // MEMB_CARD_LIMIT：单账户余额上限 ¥5,000
  storedEscrowRate: 0.30,           // MEMB_STORED_ESCROW_RATE：储值余额 30% 存管冻结
  storedRevenueCap: 0.40,           // MEMB_STORED_REVENUE_CAP：余额 ÷ 近 12 月营收 ≤ 40% 才可办充返
  storedCoverMin: 0.8,              // MEMB_STORED_COVER_MIN：覆盖倍数 < 0.8 暂停新充值
  refundDays: 5,                    // MEMB_REFUND_DAYS：退卡 5 个游戏日内到账
  demoteFloor: 0.70,                // MEMB_DEMOTE_FLOOR：年检达门槛 70% 保级
  demoteProbationDays: 90,          // 补量期 90 天，一次最多降一级
  salesShareSeed: 0.45,             // MEMB_SALES_SHARE_SEED：会员销售渗透开局 45%
  freqGap: [2.2, 3.0],              // MEMB_FREQ_GAP：会员频次为非会员的倍数（校准区间，展示用）
  ticketGap: [0.15, 0.30],          // MEMB_TICKET_GAP：会员客单高出幅度（校准区间，展示用）
  sleepDays: 90, lostDays: 180,     // MEMB_SLEEP_DAYS / MEMB_LOST_DAYS：90 天没来记沉睡、180 天记流失
  recallRate: [0.05, 0.12],         // MEMB_RECALL_RATE：召回响应率行业区间 5%–12%（稿 §8.2）
  recallCoupon: { normal: 10, silver: 15, gold: 25, black: 40 }, // MEMB_RECALL_COUPON：银/金/黑金同稿 §8.2，注册补 ¥10（与生日券同量级）
  churnDrop: 0.40,                  // MEMB_CHURN_DROP（流失预警未做，先落参数）
  groupJoinRate: 0.35,              // MEMB_GROUP_JOIN_RATE：入群率种子（稿 §6.1）
  groupDead: 30,                    // MEMB_GROUP_DEAD：群里太冷清时动作效果减半（稿 §6.2）
  /* v2.23 沉睡召回 + 店群运营定案数值（依据写在此处，函数内不散写）：
   * 沉睡池盘点——会员没有个体到店记录（聚合记账，稿 §2.1），开局沉睡
   *   人数只能按等级人数盘：等级越高、来得越勤，沉睡占比越低
   *   （注册 15% / 银卡 10% / 金卡 7% / 黑金 4%），其中三成已超过
   *   180 天记流失、先不打扰，其余是能请回来的人。此后逐日演化：
   *   活跃会员按日沉下去（各等级日率约等于沉睡池 90 天自然流出量，
   *   池子大体稳住）、沉睡满 180 天的人逐日转流失（每日约九十分之一，
   *   对应 90–180 天均匀分布）。召回后回来的人离开沉睡池。
   * 召回一期最多找 4,000 人（客服与店员一天能认真招呼的量级，防一口
   *   吃掉全池）；触达费 ¥0.8/人（短信 + 公众号推送 + 店员跟进）；
   *   券面按等级（上行 recallCoupon），只按预计回来的人预提、真扣现金，
   *   没回来的人不花券钱（稿 §8.2 成本按核销计）。响应率按等级取
   *   5%/7%/9%/12%（稿区间内，等级越高越认这家店），睡得越久越低
   *   （90 天起每多睡 240 天打到四成五封底），同一批人每被找一次
   *   下次响应再打六五折，且 45 天内不再找同一批人；全网两期召回
   *   至少歇 10 天。回店客单按等级 ¥42/55/68/85（行无疆客单 ¥33–80
   *   区间内，等级越高带的人越多、点得越贵，黑金略出上限因包间单），
   *   食材成本按回店消费的三成二真出账，不让营收白进现金。
   * 店群按城市分组（一城的店共用一个群阵地，单店城市也成群）；
   *   三件事的价钱按每店算：新品预告 ¥2,500/店（拍摄试吃 + 群里
   *   红包）、群专享价 ¥5,000/店（专享菜让利预提）、接龙订餐
   *   ¥1,500/店（打包与加班人力）。歇期对齐稿 §6.2 频率上限：
   *   预告 7 天、专享价 14 天、接龙 3 天；同一群 30 天内重办同一件
   *   事效果打七折、60 天内打八五折。群热闹程度 0–100，开局 55，
   *   没人张罗每天凉 0.25、凉到 18 封底，办一件事回暖 8–12；
   *   效果随热闹程度走（0.6 + 0.4×热闹/100），冷清到 30 以下减半。
   *   新入会与回店消费的基数见 communityKinds：专享价与接龙的回店
   *   消费基数按每店日营收量级定（专享价约一天营收、接龙约半天），
   *   食材三成二同召回口径，净账大体打平，赚的是人气与新会员。 */
  sleepSeedRate: { normal: 0.15, silver: 0.10, gold: 0.07, black: 0.04 },
  sleepLostShare: 0.30,
  sleepInflowRate: { normal: 0.00137, silver: 0.00086, gold: 0.00059, black: 0.00032 },
  recallCap: 4000, recallTouchCost: 0.8, recallWindowDays: 14,
  recallCooldownDays: 10, recallBatchLockDays: 45, recallDecay: 0.65,
  recallBaseRate: { normal: 0.05, silver: 0.07, gold: 0.09, black: 0.12 },
  recallTicket: { normal: 42, silver: 55, gold: 68, black: 85 },
  foodCostRate: 0.32,
  groupActivitySeed: 55, groupActivityDecayPerDay: 0.25, groupActivityFloor: 18,
  communityKinds: {
    preview:    { name: '新品预告', costPerStore: 2500, cooldownDays: 7,  enrollPerStore: 25, spendPerStore: 0,    concessionPerStore: 0,   activityGain: 10, impulse: [{ seg: 'student', delta: 1.2, lag: 1 }, { seg: 'tourist', delta: 0.8, lag: 2 }] },
    groupPrice: { name: '群专享价', costPerStore: 5000, cooldownDays: 14, enrollPerStore: 15, spendPerStore: 9000, concessionPerStore: 900, activityGain: 12, impulse: [{ seg: 'family', delta: 1.5, lag: 3 }], spendSeg: 'family' },
    chain:      { name: '接龙订餐', costPerStore: 1500, cooldownDays: 3,  enrollPerStore: 8,  spendPerStore: 3200, concessionPerStore: 0,   activityGain: 8,  impulse: [{ seg: 'office', delta: 1.0, lag: 1 }], spendSeg: 'office' },
  },
  exclusiveSlots: 2,                // MEMB_EXCLUSIVE_SLOTS：会员专属菜位（稿 §8.4，与下面留座不是一回事）
  /* v2.26 会员专属菜专享位定案数值（稿 §8.4，依据写在此处）：
   * 位子——全网 2 道、不占 12 个菜单位，金卡及以上可点（权益表
   *   §3.4）；黑金的新品优先试吃是另一件事，本版不做。玩家从已
   *   经定型的菜里挑（在售的或下架过的都行，研发中/试卖中的没
   *   定型不许进）；在售菜放进来就从菜单上撤下、把菜位空出来，
   *   普通客人从此点不到这道；撤下专享后这道菜先停卖，想让所
   *   有人都能点再走菜单上架（占菜位）。设/换/撤不花现金——菜
   *   本来就有配方有库存，代价是普通客人少一道菜、金卡黑金多
   *   一道，账在销量里见分晓，不再收一笔上新费。
   * 谁在点（消费口径）——结账客流没有逐客的会员等级，聚合口径
   *   同会员日结：会员生意约占全店 45%（salesShareSeed），其中
   *   金卡黑金按在册人数占比算（开局 11%+3%=14%），即全店结账
   *   客里约 6.3% 是能点专享菜的人。专享菜只跟菜单菜抢这 6.3%
   *   的人，其余 93.7% 的人一份都分不到——低等级与非会员点不
   *   到是结构上保证的，不是事后打折。金卡黑金人数涨跌，这份
   *   客流跟着真实涨跌。
   * 抢人劲头——专享菜在这 6.3% 的人里权重 ×1.5（限定款、只给
   *   老会员，专程来吃的人多）；一道专享菜大约吃掉能点人群的
   *   两成上下，两道约三成多，菜单菜仍是金卡黑金的主食，不会
   *   把菜单掏空。来客上每道专享菜 +0.8%、两道封顶 +1.6%（金
   *   卡黑金为这道菜多跑一趟），对普通客人无负面——菜单没少
   *   位子，少的那道菜是玩家自己换的。
   * 口碑——放满一周落一笔，每道每周家庭客 +0.5、上班族 +0.35、
   *   学生 +0.2、游客 +0.15（两道翻倍，家庭客最认老会员待遇，
   *   游客多半不是金卡黑金、感受最弱），只走 addImpulse 既有
   *   口；没放满一周就换掉的不落，防天天换菜刷口碑。
   * 真账——专享菜的份数从真实结账人数里分，卖一份记一份：销
   *   量归这道菜、进账按售价、食材按配方真扣库存，配方成本与
   *   38% 计提的差额走 dishes 既有并账（_foodDelta）。这笔进账
   *   已在门店结算的现金里，不重复进现金；成长积分让利已含在
   *   会员日结的 45% 推导里，不重复记。会员页上的累计卖出/进
   *   账/食材钱是这道菜的归属账，可与菜品库销量对上。 */
  exclusiveDishMinTier: 'gold',     // 金卡及以上可点（稿 §3.4 权益表）
  exclusiveDishAttraction: 1.5,     // 专享菜在金卡黑金客流里的权重倍数
  exclusiveDishTrafficEach: 0.008,  // 每道专享菜来客 +0.8%
  exclusiveDishTrafficCap: 0.016,   // 两道封顶 +1.6%
  exclusiveDishRepWeekly: { office: 0.35, student: 0.2, family: 0.5, tourist: 0.15 }, // 每道每周口碑
  /* v2.27 黑金新品优先试吃 + 试卖分层定案数值（稿 §8.4，依据写在此处）：
   * 试吃——新菜定型后、上市前先给黑金会员尝 3–7 天（玩家选天数与
   *   试吃价档位：原价/9 折/8 折/7 折，默认 5 天 8 折）。只有黑金能
   *   点：结账客里能点的人 = 会员生意 45% × 黑金人数占比（开局
   *   45%×3%≈1.35%，与专享菜同口径、只把金卡黑金换成黑金一档），
   *   试吃菜只跟菜单菜抢这份人，不串池、不重复进现金。同时最多
   *   2 道在试吃（厨房与黑金会员的注意力都有限）；没有黑金会员时
   *   开不了，界面明说。试吃菜在黑金客流里抢人劲头 ×1.5（同专享
   *   菜限定款口径）。试吃不占专享位 2 道名额，也不占菜单位。
   * 反馈——试吃结束按菜品品质与定价演算好评率与想再来吃的比例：
   *   品质越高越讨喜，定价高于菜单均价越多越招怨，试吃打折让好
   *   评略升、但想按原价再来吃的意愿略降；尝过的人打分也算进去。
   *   带一小点按菜+轮次+开试日定的抖动（同菜同轮可复现，不掷随
   *   机流，与菜品打分同口径）。好评率 ≥68% 反响热烈、≥50% 中规
   *   中矩、其余反响平平。
   * 上市——热烈：全员上市首周这道菜卖得旺两成半（×1.25），各店
   *   按客层落一笔好口碑（家庭客最认）；中规中矩正常卖；平平：
   *   首周慢两成（×0.8）并落一小笔怨言，玩家也可降一成价上市
   *   （首周只慢一成）或回炉改配方再来。加成/打折封顶 ×1.3/×0.75，
   *   只管上市首周 7 天，之后照常。
   * 试卖分层——正式上市可先给金卡黑金卖一周（占一个菜位、只从
   *   金卡黑金那份客流分，抢人劲头 ×1.3），一周后自动全员开卖；
   *   也可直接全员上市。试卖周的销量/进账/打分记进上市评估：打
   *   分 ≥4.4 首周再旺一点（+0.05）、<3.8 再慢一点（−0.05），
   *   封顶同上。同时最多 2 道在分层试卖。 */
  tastingMaxConcurrent: 2,          // 同时最多 2 道菜在黑金试吃
  tastingDaysMin: 3, tastingDaysMax: 7, tastingDaysDefault: 5,
  tastingDiscounts: [1, 0.9, 0.8, 0.7], tastingDiscountDefault: 0.8, // 试吃价档位
  tastingAttraction: 1.5,           // 试吃菜在黑金客流里的抢人劲头
  tastingHotPraise: 0.68, tastingMidPraise: 0.50, // 反馈分档线（好评率）
  launchBoostHot: 1.25, launchBoostMid: 1, launchBoostFlat: 0.8, // 上市首周销量
  launchBoostDays: 7, launchBoostCap: 1.3, launchBoostFloor: 0.75,
  discountLaunchRate: 0.9,          // 反响平平降一成价上市
  discountLaunchBoostFlat: 0.9,     // 降价后首周只慢一成
  tastingRepHot: { office: 0.4, student: 0.3, family: 0.6, tourist: 0.2 },
  tastingRepFlat: { office: -0.15, student: -0.1, family: -0.2, tourist: -0.05 },
  presaleDays: 7,                   // 先给金卡黑金卖一周
  presaleMaxConcurrent: 2,
  presaleAttraction: 1.3,
  presaleAssessAdj: 0.05,           // 试卖周打分好/差对首周的再调整
  presaleAssessGoodRating: 4.4, presaleAssessBadRating: 3.8,
  /* v2.25 会员专享位（高峰留座）定案数值（依据写在此处，函数内不散写）：
   * 按店不定全网——各店座位数与客流差得多，全网一刀切会把小店的
   *   散客挤没、大店又留不够；玩家逐店选留几桌，账也逐店算。
   * 只在午市 11:30–13:30、晚市 17:30–20:30 留位，非高峰座位全
   *   放给所有客人；高峰约占全天生意的 55%（餐饮午晚两市的常态
   *   占比），银卡以上能订、金卡黑金优先（稿 §3.4 优先留位权益）。
   * 三档留座占全店座位约 8% / 15% / 22%，封顶四分之一：会员生意
   *   约占全店 45%（salesShareSeed），留座超过两成时空等会员的桌
   *   子明显多于真坐满的，散客在门口看着空桌等位最伤人气。
   * 会员多花的钱：高峰会员生意最多多出 14%，留座越少、每桌越
   *   抢手（饱和曲线 1−e^(−留座占比/0.10)），留到 22% 也只多
   *   约 12.4%，边际递减；散客少收：被留走的座位里约 45% 的散客
   *   等不及走掉（其余愿意等或错峰），按非会员高峰生意同比例扣。
   *   以 60 座、日营收约 ¥8,900 的店算：留 8% 每日净约 +¥30、
   *   留 15% 约 +¥19、留 22% 约 −¥16（已扣食材三成二、散客少收
   *   的毛利与每日 ¥20 迎宾留位人力）——留几桌划算、留一大片
   *   亏钱，玩家自己权衡。日营收读门店昨日结算数（store.revenue），
   *   没结算数时按座位×4.5 翻台×客单 ¥33 估（与客流既有口径同源）。
   * 开办 ¥1,200/店（留位牌、桌卡、订位本与迎宾培训），改档
   *   ¥600/店，取消不花钱；同店两次改动至少隔 14 天（取消随时
   *   可办，取消后 14 天内不能重开，防朝令夕改耍会员与散客）。
   * 口碑每周落一笔：会员满意随留座饱和上升、散客不满随留座占比
   *   线性上升，按客层性子加权（家庭客最吃留位、上班族与游客等
   *   位最没耐心、学生来得少影响小），只走 addImpulse 既有口。 */
  seatLevels: {
    off:  { name: '不留位', share: 0,    minSeats: 0 },
    few:  { name: '留几桌', share: 0.08, minSeats: 2 },
    some: { name: '留一排', share: 0.15, minSeats: 4 },
    many: { name: '留一大片', share: 0.22, minSeats: 6 },
  },
  seatShareCap: 0.25,               // 留座最多占全店四分之一
  seatMinStoreSeats: 12,            // 全店不足 12 座不留位，留了散客没地方坐
  seatPeakShare: 0.55,              // 午晚高峰约占全天生意 55%
  seatUpliftMax: 0.14,              // 高峰会员生意最多多出 14%
  seatSatK: 0.10,                   // 留座饱和尺度：占比 10% 时吃到约六成好处
  seatWalkinLeaveRate: 0.45,        // 被留走座位的散客约 45% 等不及走掉
  seatSetupCost: 1200, seatAdjustCost: 600, seatOpsCostPerDay: 20,
  seatChangeCooldownDays: 14,
  seatTicketFallback: 33,           // 无结算数时客单估算（行无疆客单下限口径）
  seatRepGainMax: 2.6, seatRepPainK: 10, // 每周口碑：会员满意上限 / 散客不满斜率
  seatRepGainSeg: { office: 1.1, student: 0.6, family: 1.2, tourist: 0.5 },
  seatRepPainSeg: { office: 1.2, student: 0.8, family: 0.9, tourist: 1.3 },
  birthdayCoupon: { normal: 10, silver: 20, gold: 30, black: 50 }, // MEMB_BIRTHDAY_COUPON
  /* v2.19 会员运营台四动词定案数值（依据写在此处，函数内不散写）：
   * 入会活动 ¥30,000/期——8 家详细店门口地推 + 首单礼约 ¥3,750/店
   *   （v4.15 现金量级后占开局现金 ¥12,665,700 约 0.24%，约束靠
   *   14 天冷却与获客成本口径，不靠现金稀缺）；预计新入会 1,200 人，
   *   获客成本约 ¥25/人，人数按现有客层构成拆分；14 天冷却防连点刷人。
   * 储值充值日——沿用既有充值档「充 500 送 60」（赠送率 12%，在两成红线内），
   *   预计现有会员的 0.2% 来充（种子态约 248 人、收现金约 ¥12.4 万、储值
   *   负债多 ¥13.9 万），人数随会员总数走、确定性口径；30 天冷却，
   *   防把会员的钱当提款机月月抽。覆盖倍数等红线仍由既有校验硬拦。
   * 积分兑换周——预计会员用掉未用积分的 25%，让利按 100 分 = ¥1 记让利账、
   *   积分负债同额减少；未用积分不足 10,000 分（¥100）时不值得办；14 天冷却。
   * 退卡退款——把一期退卡申请汇总办掉，退本金 = 本金池的 0.5%，
   *   下限 ¥5,000、上限 ¥50,000；7 天一期，退款仍走既有 5 日到账与备付口径。 */
  opsEnrollCost: 30000, opsEnrollMembers: 1200, opsEnrollCooldownDays: 14,
  opsStoredPay: 500, opsStoredGift: 60, opsStoredJoinRate: 0.002, opsStoredCooldownDays: 30,
  opsPointsRedeemRate: 0.25, opsPointsMinOutstanding: 10000, opsPointsCooldownDays: 14,
  opsRefundRate: 0.005, opsRefundMin: 5000, opsRefundMax: 50000, opsRefundCooldownDays: 7,
  /* v2.24 流失预警定案数值（依据写在此处，函数内不散写）：
   * 边界——30–89 天没来记「快要不来」进预警池，90 天起归沉睡召回
   *   （v2.23），180 天起先不打扰；只给银卡以上建单（稿 §8.3 金/黑金
   *   为主，扩到银卡因其已是付费常客；注册会员滑入沉睡后由召回覆盖，
   *   不为低价值批次占客服人力）。预警池存量按稳态推导：每天滑向
   *   沉睡的人数 = 活跃人数 × sleepInflowRate，这些人穿过 30–89 天
   *   窗口要 60 天，故池存量 = 日流入 × 60，与沉睡池同源同口径；
   *   逐日流入同率、流出为池的六十分之一（窗口均匀分布），池子稳住。
   * 工单——每 7 天扫一轮，池里满 40 人的批次建一张单，一单最多
   *   600 人（客服一周认真回访的量级），同批次同时只有一张未结单，
   *   结单后歇 21 天才再建；待处理 7 天没人派单就真沉下去（人进
   *   沉睡池）；同一天最多派 3 单（客服人力上限）。
   * 挽回——人还没睡着，挽回率远高于沉睡召回的 5%–12%：发专属券
   *   银/金/黑金 38%/46%/55%（等级越高越认店），电话回访便宜但
   *   只有券的六成五效果，请来试吃最贵、效果一点二倍（封顶 75%）；
   *   同一批人每挽回过一次，下次效果打八折。触达费电话 ¥1.2/人、
   *   发券 ¥0.8/人（同召回）、试吃 ¥3/人招呼 + 回来的人每人 ¥35
   *   试吃食材；券面同召回（银 15/金 25/黑金 40）只按回来的人
   *   预提。回来的人 7 天窗口内消费同召回客单，食材三成二。
   *   工单结论：回来的人过半记「已挽回」，否则记「没挽回」，人数
   *   都写在单上；没回来的人进沉睡池，回来的人离开预警池。 */
  churnWindowDays: 60,              // 30–89 天预警窗口长度
  churnTiers: ['silver', 'gold', 'black'],
  churnScanDays: 7, churnMinTicket: 40, churnTicketCap: 600,
  churnDueDays: 7, churnSettleDays: 7, churnBatchRestDays: 21,
  churnDispatchPerDay: 3, churnDecay: 0.8,
  churnBaseRate: { silver: 0.38, gold: 0.46, black: 0.55 },
  churnKinds: {
    call:    { name: '电话回访', touchEach: 1.2, rateMult: 0.65, coupon: false, tastingEach: 0 },
    coupon:  { name: '发专属券', touchEach: 0.8, rateMult: 1,    coupon: true,  tastingEach: 0 },
    tasting: { name: '请来试吃', touchEach: 3,   rateMult: 1.2,  coupon: false, tastingEach: 35 },
  },
  /* v2.24 节日日历定案数值：
   * 日期——store.js 只有日期锚点（第 1 天 = 2026-05-04），没有节日
   *   表；节点日期按 MEMBER 稿 §7.1 节点表落，农历三节与 capital
   *   假日表同口径（2027 春节 2/6、端午 6/9、中秋 9/15），全部经
   *   membDateOf 锚点换算成游戏天，不另造一套日期。2029 年起农历
   *   节沿用 2028 年月日近似（注释标明，与 capital 近似口径同例）。
   * 排期窗口——提前 3–90 天可排（太近来不及备货排班，太远菜单与
   *   人手都定不下来）；同一节点只排一场；两个节日相隔不到 7 天
   *   不能同时排（备货人手撞期，如劳动节与品牌日只能选一个）；
   *   同时最多排 3 场未办的活动。排期即付钱（物料与宣传预付），
   *   节日当天结算；取消：提前 7 天以上全额退，提前 3–6 天退一半
   *   （物料已备），3 天内不能取消。
   * 档位——热闹一下 ¥12,000 / 认真办 ¥30,000（同入会活动一期）/
   *   大办一场 ¥60,000；效果按节点热度缩放（春节/国庆/品牌日 1.3，
   *   元旦/劳动节/中秋 1.15，清明 0.8，其余 1.0）：新会员
   *   300/700/1,400 人，会员节日消费 ¥18,000/42,000/90,000
   *   （食材三成二），让利 ¥2,000/5,000/12,000 记让利账，沉睡
   *   老会员顺带回来 40/100/220 人（按结算时沉睡池封顶）。
   *   净现金大体打平，赚的是新会员与人气，不做印钞机。
   * 叠加口径——节日活动与召回/店群/运营台可叠加（找的人不同）；
   *   沉睡回店人数结算时按当时池子封顶，与召回不重复算人。 */
  festPlanMinDays: 3, festPlanMaxDays: 90, festMaxPlanned: 3, festGapDays: 7,
  festCancelFullDays: 7,
  festTiers: {
    light:    { name: '热闹一下', cost: 12000, enroll: 300,  spend: 18000, concession: 2000,  sleepBack: 40,  impulse: 0.8 },
    standard: { name: '认真办',   cost: 30000, enroll: 700,  spend: 42000, concession: 5000,  sleepBack: 100, impulse: 1.5 },
    grand:    { name: '大办一场', cost: 60000, enroll: 1400, spend: 90000, concession: 12000, sleepBack: 220, impulse: 2.5 },
  },
  /* v2.44 会员深化定案数值（依据写在此处，函数内不散写）：
   * 分等级招呼——规矩按等级各定一份：什么时候招呼（一个多月没来/
   *   生日临近/积分攒着没用/平常问候）、至少隔几天、每月最多花
   *   多少（含招呼、券与食材）。回来的人占招呼人数的比例：一个
   *   多月没来的人最值得招呼（注册 8% 到黑金 20%，等级越高越认
   *   店），生日 12%–26% 最高，平常问候只有 3%–9%——天天问候
   *   没人理。券面同召回（生日用生日券），只按真回来的人算；
   *   一次最多招呼注册 800/银卡 500/金卡 300/黑金 150 人，客服
   *   一天认真招呼的量级。招呼费 ¥0.8/人同召回，生日 ¥1.2（要
   *   备小礼）。每月预算默认注册 ¥6,000/银卡 ¥6,000/金卡 ¥5,000/
   *   黑金 ¥4,000，够跑两三轮，不够就自动少找人，绝不超支。
   * 门店会员群——按一家店或一个商圈建群，群里人数按门店营收占
   *   比分会员再乘入群率，一家店的群封顶 2,500 人（再多就不是
   *   群、是广播了）。建群 ¥2,500 起（拉人、群规、店长培训），
   *   商圈群每多一家店加 ¥1,000。日常维护每天 ¥30 起、按人数
   *   添，封顶 ¥90（群主与客服的人力）；群里热闹时每天约千分之
   *   一二的人多来一趟，专属券抵掉消费的 3%。群专属券一期运营
   *   ¥400、约 1.2% 的群友多来一趟、每人券 ¥6；拼团运营 ¥700、
   *   约 1.8% 的人拼一单、拼团价让一成记让利账。热闹程度开局
   *   45，没人张罗每天凉 0.35，办一件事回暖 10–12，冷清时效果
   *   打折。歇期：专属券 7 天、拼团 10 天。
   * 会员日——每月固定一天（默认 18 日，可改 1–28 日避开月末
   *   大小月）。只算增量：当天多回来的会员约占活跃会员注册
   *   0.15%/银卡 0.22%/金卡 0.3%/黑金 0.4%，多打折、双倍积分、
   *   专属菜各把人再多拉来一些；本来就会来的人照常走门店结算，
   *   不在这儿重复记。多打的折（5% 或 10%）只记增量这部分的
   *   让利，双倍积分多发的那一份真进积分负债，专属菜不另卖钱、
   *   只把金卡黑金多拉来一些。备货宣传 ¥6,000 起、每家店加
   *   ¥300，封顶 ¥12,000。
   * 认真请老会员回来——预算三档 ¥5,000/¥15,000/¥40,000（也可
   *   自填），招呼法子三档：短信提醒 ¥0.8/人效果打八五折、电话
   *   邀约 ¥2.5/人效果一点二五倍、店长亲邀 ¥5/人效果一点六倍；
   *   话术三档：温和问候券面减半效果九折、回店礼券面照旧效果
   *   一点一倍、老友专享券面一点五倍效果一点二五倍（券面封顶
   *   客单一半，免得回来一趟倒贴）。回来比例以召回基率起步，
   *   睡得越久越低（90 天起每多睡约 120 天打到三成七，封底三成
   *   五），同一批人每被认真请一次下次打七折，封顶 22%。找过
   *   的批次与普通召回共用 45 天不打扰的规矩；14 天窗口结账，
   *   券只按真回来的人在结账时出，池里人已被别的活动请走的，
   *   这边按剩下的人同比少算，不重复记消费。 */
  autoCap: { normal: 800, silver: 500, gold: 300, black: 150 },
  autoBudgetDefault: { normal: 6000, silver: 6000, gold: 5000, black: 4000 },
  autoFreqDefault: { normal: 14, silver: 7, gold: 7, black: 7 },
  autoMinTargeted: 20,
  autoTriggers: {
    quiet:    { name: '一个多月没来时招呼', touchEach: 0.8, slice: 0.5,  rate: { normal: 0.08, silver: 0.12, gold: 0.16, black: 0.20 } },
    birthday: { name: '生日临近时招呼',     touchEach: 1.2, slice: 1,    rate: { normal: 0.12, silver: 0.16, gold: 0.21, black: 0.26 } },
    points:   { name: '积分攒着没用时招呼', touchEach: 0.8, slice: 0.34, rate: { normal: 0.05, silver: 0.08, gold: 0.11, black: 0.14 } },
    regular:  { name: '平常问候一声',       touchEach: 0.8, slice: 0.34, rate: { normal: 0.03, silver: 0.05, gold: 0.07, black: 0.09 } },
  },
  privGroupCapPerStore: 2500, privGroupCreateBase: 2500, privGroupCreatePerStore: 1000,
  privGroupActivitySeed: 45, privGroupDecayPerDay: 0.35, privGroupActivityFloor: 15,
  privGroupUpkeepBase: 30, privGroupUpkeepPerMember: 0.012, privGroupUpkeepCap: 90,
  privGroupDailyRate: 0.0012, privGroupDailyCouponRate: 0.03,
  privGroupKinds: {
    coupon:   { name: '群里专属券', opsCost: 400, orderRate: 0.012, ticket: 46, couponEach: 6, concessionRate: 0,    cooldownDays: 7,  activityGain: 10 },
    groupBuy: { name: '群里拼一单', opsCost: 700, orderRate: 0.018, ticket: 52, couponEach: 0, concessionRate: 0.10, cooldownDays: 10, activityGain: 12 },
  },
  memberDayDefault: 18, memberDayPrepBase: 6000, memberDayPrepPerStore: 300, memberDayPrepCap: 12000,
  memberDayRate: { normal: 0.0015, silver: 0.0022, gold: 0.003, black: 0.004 },
  winbackBudgets: [5000, 15000, 40000], winbackCap: 6000, winbackMinTargeted: 100,
  winbackWindowDays: 14, winbackDecay: 0.7, winbackRateCap: 0.22,
  winbackChannels: {
    sms:   { name: '短信提醒', touchEach: 0.8, rateMult: 0.85 },
    call:  { name: '电话邀约', touchEach: 2.5, rateMult: 1.25 },
    host:  { name: '店长亲邀', touchEach: 5,   rateMult: 1.6 },
  },
  winbackTones: {
    gentle: { name: '温和问候', couponMult: 0.5, rateMult: 0.9 },
    gift:   { name: '回店礼',   couponMult: 1,   rateMult: 1.1 },
    friend: { name: '老友专享', couponMult: 1.5, rateMult: 1.25 },
  },
  /* v2.78 积分快作废处置定案数值（依据写在此处，函数内不散写）：
   * 提醒窗口用既有 expireWarnDays 60 天——早于此会员不急、晚于此
   *   来不及。快作废的不足 5 万分（值 ¥500）不值得专门招呼，台面
   *   上只报数不给按钮。积分是全网聚合账、没有逐人余额，攒着这批
   *   分的人数按人均 600 分估（值 ¥6，约一顿饭攒分的量级，封顶
   *   不超过会员总数）；招呼费 ¥0.8/人同召回。回来比例 12% 起、
   *   越临近作废越急、最高 20%（比沉睡召回高——分是自己的钱，
   *   提醒一句比发券更管用；比流失挽回低——这批人未必久没来）。
   *   回来的人客单 ¥52（同群拼单量级），用掉自己那份分的八成半
   *   （总有点零头凑不整），且不超过一单抵两成的老规矩；现金只
   *   进实付部分，积分抵掉的记让利、冲积分账，食材三成二同召回。
   *   14 天内回来结账（作废日更近就赶在作废前一天结）；回来的人
   *   约 35% 三周内再来一趟、客单 ¥47 略低——用分那趟是被提醒
   *   来的，再来这趟才是真把人拉回来了，只记这一趟、不连环算。
   * 延期三个月：花这批分面值的 5%、最少 ¥1,500（逐人改账与客服
   *   说明的开销），欠会员的账一分不少、只是晚三个月作废；同一
   *   批分只延一次，免得年年延期把作废规矩延没了。延期后这批分
   *   重新进 60 天窗口时仍可提醒回来用掉。
   * 口碑：提醒回来用掉最讨喜（家庭客 1.0、上班族 0.7、学生 0.4、
   *   游客 0.2，按回来人数缩放、600 人封顶），延期只有一半——
   *   人没回来，只是没生气。两种处置共用 14 天歇期防连办刷好感。 */
  pointsDueMinPoints: 50000, pointsDueHolderPoints: 600, pointsDueTouchEach: 0.8,
  pointsDueReturnBase: 0.12, pointsDueReturnUrgency: 0.08, pointsDueTicket: 52,
  pointsDueUseRate: 0.85, pointsDueWindowDays: 14,
  pointsDueRepeatRate: 0.35, pointsDueRepeatTicket: 47, pointsDueRepeatDays: 21,
  pointsDueExtendDays: 90, pointsDueExtendRate: 0.05, pointsDueExtendMinCost: 1500,
  pointsDueCooldownDays: 14,
  pointsDueRepRemind: { office: 0.7, student: 0.4, family: 1.0, tourist: 0.2 },
  pointsDueRepExtend: { office: 0.35, student: 0.2, family: 0.5, tourist: 0.1 },
  /* v2.83 积分白攒伤感情定案数值：没提醒过就作废的积分攒够
   * 5 万分（同处置门槛，值 ¥500）才伤感情——零头作废没人
   * 惦记。伤的程度略低于提醒回来用掉的讨喜（家庭客 -0.8 对
   * +1.0）：白攒两年是真失望，但分本来就是白送的，不至于
   * 翻脸。按攒分人数缩放、3,000 人封顶（同延期口径）；一个
   * 月最多伤一回，免得几批分连着作废把口碑砸穿。接管/读档
   * 宽限期内不伤（只演化不惩罚的老规矩）。口碑只走既有
   * addImpulse 一口，来客多少由口碑那条既有链算，本处不另
   * 补营收、不另扣钱，防双计。 */
  pointsExpireHurtMin: 50000, pointsExpireHurtCooldownDays: 30,
  pointsExpireRepHurt: { office: -0.55, student: -0.3, family: -0.8, tourist: -0.15 },
  /* v3.10 分层/唤醒/生日礼/升级礼定案数值（依据写在此处）：
   * 分层——新客 = 近 30 天入会还活跃的人（入会账逐日记，种子态
   *   按会员总数 0.8% 估近一月入会、落半月前，与沉睡池种子同为
   *   盘点估数，之后只认真实入会）；高价值 = 活跃金卡黑金（近
   *   一年花满 ¥8,000 起、来得最勤的那批）；沉睡 = 90 天没来
   *   的人（含半年多没来先不打扰的，单列）；常客 = 其余活跃。
   *   四层合计恒等于在册总数，只派生不另存人数，防虚增。
   * 唤醒——一期最多找 3,000 人（比召回 4,000 略少：唤醒券面可
   *   选大档，客服与预算都更吃紧），招呼费 ¥0.8/人同召回，券面
   *   三档为回店券的 0.7/1/1.5 倍；回来比例以召回基率起步，
   *   睡得越久越低（同召回睡时折减）、找过几次越低（同召回衰
   *   减），券面越大越高（0.75 + 0.25×倍数：小券打九折上下、
   *   大券多一成多，边际递减不让大券变成印钞机），封顶 18%。
   *   与召回/认真请共用沉睡池与 45 天批次锁，结算按池里还剩
   *   多少人同比封顶，同一批人不重复算回店。14 天核销窗口，
   *   两期唤醒至少歇 10 天（同召回歇期）。
   * 生日礼——未来 7 天过生日的人（活跃人数 ÷ 365 × 7，与分
   *   等级招呼的生日口径同一份），券面用 birthdayCoupon，招呼
   *   费 ¥1.2/人（备小礼，同生日招呼），回来比例同生日招呼
   *   12%–26%；一期最多发 3,000 人，7 天一期正好一周一批不
   *   重复给同一批寿星发。某等级已定下「生日临近时招呼」的
   *   规矩时，那个等级不在这边重复发，免得同一位寿星收两份。
   * 升级礼——刚升上银/金/黑金的人记一笔待发，券面同回店券，
   *   招呼费 ¥0.8/人；刚升级正热乎，核销比例 35%/45%/55%
   *   （高于生日礼、低于流失挽回的专属券——人本来就常来，
   *   这张券多半是锦上添花）；待发不足 20 人不值得专门发，
   *   一期最多发 2,000 人、剩下的留待下一期。
   * 三件事共同口径——招呼费先真扣，券钱与食材在核销结算时
   *   按真回来的人真扣（没核销的券到期作废、不花券钱），回店
   *   消费真进现金、成长积分按扣掉券的实付记，只经这一处影
   *   响营收，不另开来客加成。活动花费（招呼 + 预计券钱）先
   *   过大事聚合门，满 ¥10,000 的口径与全公司一致（聚合门自
   *   己算窗口合计，本处不另设线绕开它）。 */
  layerNewDays: 30, layerNewSeedRate: 0.008,
  wakeCap: 3000, wakeCooldownDays: 10, wakeWindowDays: 14, wakeRateCap: 0.18,
  wakeCoupons: [
    { key: 'small', name: '小券', mult: 0.7 },
    { key: 'mid', name: '照常券', mult: 1 },
    { key: 'big', name: '大券', mult: 1.5 },
  ],
  giftWindowDays: 14, giftCap: 3000,
  birthdayDays: 7, birthdayCooldownDays: 7, birthdayTouchEach: 1.2,
  upgradeTouchEach: 0.8, upgradeMinPending: 20, upgradeCap: 2000,
  upgradeRedeemRate: { silver: 0.35, gold: 0.45, black: 0.55 },
  layerMajorGateYuan: 10000, // 大事聚合门满 ¥10,000 口径（门内聚合，本处只报花费）
  graceDays: 30,                    // 稿 §11：接管 / 读档后 30 天只演化不惩罚
  storedPayShareSeed: 0.25,         // 日结推导口径：会员消费中经储值支付的种子占比（推导用，集中于此）
  logCap: 120,                      // 会员大事记上限（稿 §2.1）
  /* CUST_MEMBER_PAD_K = 0.5：CUSTOMER 稿已定案（2026-12-04），本模块只
   * 引用不重定——宽容垫公式在 customers.js 内一字不改，本模块只提供其
   * 数据来源 sel.memberShare（补丁规格见 MEMBER-SPLICE.md）。 */
};
var MEMB_TIERS = ['normal', 'silver', 'gold', 'black'];
var MEMB_TIER_NAMES = { normal: '注册会员', silver: '银卡会员', gold: '金卡会员', black: '黑金会员' };
var MEMB_SEGS = ['office', 'student', 'family', 'tourist'];
var MEMB_SEG_NAMES = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' };

/* ================= 工具：时间 / 金额 ================= */
function membNow() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return { day: GAME.state.time.day, min: GAME.state.time.min || 0 }; } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number') return { day: SIM.day, min: SIM.min || 0 }; } catch (e) {}
  return { day: 214, min: 630 };
}
function membDay() { return membNow().day; }
function membDateOf(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1)); return dt; // 第 1 天 = 2026-05-04（store.js 日历锚点）
}
function membFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = membDateOf(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function membMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function membR2(n) { return Math.round((+n || 0) * 100) / 100; } // 元 → 分位取整（对账容差 0 的前提）
function membCash() {
  try { if (GAME && GAME.sel && typeof GAME.sel.cash === 'function') return GAME.sel.cash() || 0; } catch (e) {}
  try { return (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) {}
  return 0;
}
/* dayOpt：快进补跑中间日子时传事情真正发生的那天，日志落在那天；
 * 不传按今天记，旧调用一字不变。 */
function membLog(st, kind, note, dayOpt) {
  var logDay = (typeof dayOpt === 'number' && isFinite(dayOpt)) ? dayOpt : membDay();
  if (typeof st.seq !== 'number' || !isFinite(st.seq) || st.seq < 0) st.seq = 0;
  if (!Array.isArray(st.log)) st.log = [];
  st.seq++;
  st.log.push({ day: logDay, kind: kind, note: note });
  if (st.log.length > MEMB_PARAMS.logCap) st.log.splice(0, st.log.length - MEMB_PARAMS.logCap); /* v2.81 超长一次截断，不逐条 shift */
  try { if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.record === 'function') EVLOG.record({ day: logDay, type: 'member', kind: kind, note: note }); } catch (e) {}
  try { if (typeof feedAdd === 'function') feedAdd('会员', note); } catch (e) {}
}
function membCreditSignal(note) {
  /* §5.5 轻量口：红线触线只在 credit 记一条风险信号，不直接扣分（守卫降级） */
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function') {
      GAME.mut.credit.record('公共', '预付资金风险', 'member', { level: '提示', note: note });
    }
  } catch (e) {}
}

/* ================= 状态：GAME.state.member 懒种子与接管迁移（稿 §2.1） ================= */
function membSeedCells(total, bySeg) {
  /* 客层 × 等级聚合批次：先按客层拆人数，再按等级种子占比拆，余数归最大格，
   * 保证 Σcells == total、ΣbyTier 与种子占比一致（取整误差 ≤ 3 人归注册格）。 */
  var cells = {};
  var tierCounts = { normal: 0, silver: 0, gold: 0, black: 0 };
  var segCounts = {}, assigned = 0;
  MEMB_SEGS.forEach(function (sg) { segCounts[sg] = Math.round(total * (bySeg[sg] || 0)); assigned += segCounts[sg]; });
  segCounts.office += (total - assigned); // 客层取整余数归上班族（最大层）
  MEMB_SEGS.forEach(function (sg) {
    var n = segCounts[sg], used = 0;
    MEMB_TIERS.forEach(function (t, i) {
      var c = (i === MEMB_TIERS.length - 1) ? (n - used) : Math.round(n * MEMB_PARAMS.tierSeedMix[t]);
      if (c < 0) c = 0;
      cells[sg + '|' + t] = { seg: sg, tier: t, n: c, growth12: 0, probationSince: 0 };
      used += c; tierCounts[t] += c;
    });
  });
  return { cells: cells, tierCounts: tierCounts };
}
/* ================= 子表清洗（v2.81 A7/B2） =================
 * 残缺/改坏的存档子表统一在此收回：null 条目丢弃、NaN/负数钳制、
 * 金额按各自计划公式封顶、账目恒等复算。清洗不抛错，日推进不被
 * 一条坏记录冻结。memberState 用签名缓存避免每次全表扫描，
 * memberRestore/memberDayTick 强制清洗一遍。 */
function _membIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _membFin(v, dft) { return (typeof v === 'number' && isFinite(v)) ? v : dft; }
function _membNonNeg(v, dft) { return Math.max(0, _membFin(v, dft || 0)); }
function _membClampNum(v, lo, hi, dft) {
  v = _membFin(v, dft);
  return Math.max(lo, Math.min(hi, v));
}
function _membFilterTable(arr, keep) {
  if (!Array.isArray(arr)) return [];
  var bad = false;
  for (var i = 0; i < arr.length; i++) if (!keep(arr[i])) { bad = true; break; }
  return bad ? arr.filter(keep) : arr;
}
var _membCleanCache = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
function _membCleanSig(st) {
  /* 只认引用不认长度：合法 push（发分/日志/活动）不触发全表清洗，
   * 整表替换才重洗；原地塞坏条目由日结/读档强制清洗兜底 */
  return {
    lots: st.pointsLots, sleep: st.sleep, churnWatch: st.churnWatch,
    calendar: st.calendar, recall: st.recallCampaigns, log: st.log,
    stored: st.stored, cells: st.cells, concession: st.concession,
    points: st.points, pointsDue: st.pointsDue,
    pdCamp: _membIsObj(st.pointsDue) ? st.pointsDue.campaigns : null,
    deep: st.deep, layer: st.layer,
  };
}
function _membSigSame(a, b) {
  if (!a || !b) return false;
  for (var k in a) if (a[k] !== b[k]) return false;
  return true;
}
function _membScalarBad(st) {
  if (!(typeof st.total === 'number' && isFinite(st.total) && st.total >= 0)) return true;
  if (!(typeof st.seq === 'number' && isFinite(st.seq) && st.seq >= 0)) return true;
  var bal = _membIsObj(st.stored) ? st.stored.balance : null;
  if (!(typeof bal === 'number' && isFinite(bal) && bal >= 0)) return true;
  var con = _membIsObj(st.concession) ? st.concession.totalYuan : null;
  if (!(typeof con === 'number' && isFinite(con) && con >= 0)) return true;
  var iss = _membIsObj(st.points) ? st.points.issued : null;
  if (!(typeof iss === 'number' && isFinite(iss) && iss >= 0 &&
      iss <= MEMB_PARAMS.pointsCounterMax)) return true;
  return false;
}
function _membMaybeClean(st, force, dayRef) {
  if (!force && _membCleanCache && !_membScalarBad(st) &&
      _membSigSame(_membCleanCache.get(st), _membCleanSig(st))) return st;
  _membCleanState(st, dayRef);
  if (_membCleanCache) _membCleanCache.set(st, _membCleanSig(st));
  return st;
}
function _membCleanState(st, dayRef) {
  var P = MEMB_PARAMS;
  /* 日期参考取今天与日结水位较晚者：快进 tick 到未来日后，
   * 普通 memberState 清洗不能把 _day 钳回去导致重复结算 */
  var today = (typeof dayRef === 'number' && isFinite(dayRef)) ? Math.floor(dayRef)
    : Math.max(membDay(), Math.floor(_membFin(st._day, -1)));
  var seedShare = { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 };
  var totalHint = Math.floor(_membNonNeg(st.total, 0));
  ['bySeg', 'shareBySeg'].forEach(function (key) {
    if (!_membIsObj(st[key])) st[key] = { office: seedShare.office, student: seedShare.student, family: seedShare.family, tourist: seedShare.tourist };
    var sum = 0;
    MEMB_SEGS.forEach(function (sg) {
      st[key][sg] = _membClampNum(st[key][sg], 0, 1, seedShare[sg]);
      sum += st[key][sg];
    });
    if (!(sum > 0)) { MEMB_SEGS.forEach(function (sg) { st[key][sg] = seedShare[sg]; }); }
    else if (Math.abs(sum - 1) > 0.01) {
      MEMB_SEGS.forEach(function (sg) { st[key][sg] = Math.round(st[key][sg] / sum * 10000) / 10000; });
    }
  });
  if (!_membIsObj(st.cells)) {
    var tot0 = Math.floor(_membNonNeg(st.total, 124380)) || 124380;
    st.cells = membSeedCells(tot0, st.bySeg).cells;
  }
  Object.keys(st.cells).forEach(function (k) {
    var okKey = MEMB_SEGS.some(function (sg) {
      return MEMB_TIERS.some(function (t) { return k === sg + '|' + t; });
    });
    if (!okKey) delete st.cells[k];
  });
  MEMB_SEGS.forEach(function (sg) {
    MEMB_TIERS.forEach(function (t) {
      var k = sg + '|' + t, c = st.cells[k];
      if (!_membIsObj(c)) c = st.cells[k] = { seg: sg, tier: t, n: 0, growth12: 0, probationSince: 0 };
      c.seg = sg; c.tier = t;
      c.n = Math.floor(_membNonNeg(c.n, 0));
      c.growth12 = _membNonNeg(c.growth12, 0);
      c.probationSince = Math.floor(_membNonNeg(c.probationSince, 0));
    });
  });
  membRecountTiers(st);
  if (st.total === 0 && totalHint > 0) { // 旧档只有总人数、格子全空：按总数重种
    st.cells = membSeedCells(totalHint, st.bySeg).cells;
    membRecountTiers(st);
  }
  if (!_membIsObj(st.growth)) st.growth = { issuedTotal: 0, refundClaw: 0 };
  st.growth.issuedTotal = _membNonNeg(st.growth.issuedTotal, 0);
  st.growth.refundClaw = _membNonNeg(st.growth.refundClaw, 0);
  /* 积分批次：坏批次丢弃、未来日钳回今天、已作废空批次回收（B3） */
  if (!_membIsObj(st.points)) st.points = { issued: 0, redeemed: 0, expired: 0, liabilityYuan: 0 };
  st.pointsLots = _membFilterTable(st.pointsLots, function (l) {
    return _membIsObj(l) && typeof l.day === 'number' && isFinite(l.day);
  });
  st.pointsLots.forEach(function (l) {
    l.day = Math.min(Math.floor(l.day), today + P.pointsDueExtendDays);
    l.left = Math.min(P.pointsLotMax, Math.floor(_membNonNeg(l.left, 0)));
    l.points = Math.min(P.pointsLotMax,
      Math.max(l.left, Math.floor(_membNonNeg(l.points, l.left))));
    if (typeof l.dueRemindedDay !== 'number' || !isFinite(l.dueRemindedDay)) delete l.dueRemindedDay;
    if (l.dueExtended !== true) delete l.dueExtended; // 不新增字段，免快进/逐日状态形状不一致
    if (typeof l.dueExtendedDay !== 'number' || !isFinite(l.dueExtendedDay)) delete l.dueExtendedDay;
  });
  if (st.pointsLots.length > 1000) { // 超量才回收已作废空批次，小量保留原形状
    st.pointsLots = _membFilterTable(st.pointsLots, function (l) {
      return !(l.left === 0 && today - l.day >= P.pointsExpireDays);
    });
  }
  if (st.pointsLots.length > 12000) {
    /* v2.85 B7 截断留最新批次，丢掉的最旧余量由下面恒等
     * 折进 expired，不静默丢最新发放。 */
    st.pointsLots = st.pointsLots.slice()
      .sort(function (a, b) { return a.day - b.day; }).slice(-12000);
  }
  var lotsSum = st.pointsLots.reduce(function (n, l) { return n + l.left; }, 0);
  if (lotsSum > P.pointsTotalMax) {
    var excessPts = lotsSum - P.pointsTotalMax;
    var oldestFirst = st.pointsLots.slice()
      .sort(function (a, b) { return a.day - b.day; });
    for (var li = 0; li < oldestFirst.length && excessPts > 0; li++) {
      var cut = Math.min(oldestFirst[li].left, excessPts);
      oldestFirst[li].left -= cut;
      excessPts -= cut;
    }
  }
  ['issued', 'redeemed', 'expired'].forEach(function (k) {
    st.points[k] = Math.min(P.pointsCounterMax,
      Math.floor(_membNonNeg(st.points[k], 0)));
  });
  var lotsLeft = st.pointsLots.reduce(function (n, l) { return n + l.left; }, 0);
  if (st.points.issued - st.points.redeemed - st.points.expired !== lotsLeft) {
    st.points.expired = st.points.issued - st.points.redeemed - lotsLeft;
    if (st.points.expired < 0) {
      st.points.expired = 0;
      st.points.issued = st.points.redeemed + lotsLeft;
    }
  }
  membPointsSyncLiability(st);
  /* 储值账：坏表按种子基线重建，余额按构成复算，流水恒等收回 */
  if (!_membIsObj(st.stored)) {
    var seedBal = membR2(_membNonNeg(st._seedStored, 0));
    st.stored = { balance: seedBal, principal: 0, gift: 0, seedEstimated: seedBal,
      historyEstimated: true, cards: 0, maxCard: 0,
      dayFlow: { day: today, chargedPrincipal: 0, chargedGift: 0, consumed: 0, refundPrincipal: 0, refundGiftVoid: 0 },
      flowTotal: { chargedPrincipal: 0, chargedGift: 0, consumed: 0, consumedRevenue: 0, giftWrittenOff: 0, refundPrincipal: 0, refundGiftVoid: 0 },
      pendingRefunds: [] };
  }
  var so = st.stored;
  ['principal', 'gift', 'seedEstimated', 'maxCard'].forEach(function (k) { so[k] = membR2(_membNonNeg(so[k], 0)); });
  so.cards = Math.floor(_membNonNeg(so.cards, 0));
  so.historyEstimated = !!so.historyEstimated;
  if (!_membIsObj(so.dayFlow)) so.dayFlow = { day: today, chargedPrincipal: 0, chargedGift: 0, consumed: 0, refundPrincipal: 0, refundGiftVoid: 0 };
  if (!_membIsObj(so.flowTotal)) so.flowTotal = { chargedPrincipal: 0, chargedGift: 0, consumed: 0, consumedRevenue: 0, giftWrittenOff: 0, refundPrincipal: 0, refundGiftVoid: 0 };
  ['chargedPrincipal', 'chargedGift', 'consumed', 'refundPrincipal', 'refundGiftVoid'].forEach(function (k) {
    so.dayFlow[k] = membR2(_membNonNeg(so.dayFlow[k], 0));
  });
  so.dayFlow.day = Math.floor(_membFin(so.dayFlow.day, today));
  ['chargedPrincipal', 'chargedGift', 'consumed', 'consumedRevenue', 'giftWrittenOff', 'refundPrincipal', 'refundGiftVoid'].forEach(function (k) {
    so.flowTotal[k] = membR2(_membNonNeg(so.flowTotal[k], 0));
  });
  var ft = so.flowTotal;
  if (membR2(ft.consumedRevenue + ft.giftWrittenOff) !== membR2(ft.consumed)) {
    ft.giftWrittenOff = membR2(ft.consumed - ft.consumedRevenue);
    if (ft.giftWrittenOff < 0) { ft.giftWrittenOff = 0; ft.consumed = ft.consumedRevenue; }
  }
  if (so.seedEstimated + so.principal + so.gift === 0 &&
      typeof so.balance === 'number' && isFinite(so.balance) && so.balance > 0) {
    so.seedEstimated = membR2(so.balance); // 旧档只有余额：按估算剩余认，不清零负债
  }
  so.balance = membR2(so.seedEstimated + so.principal + so.gift);
  st._seedStored = membR2(_membNonNeg(st._seedStored, so.balance));
  var expectBal = membR2(st._seedStored + ft.chargedPrincipal + ft.chargedGift -
    ft.consumed - ft.refundPrincipal - ft.refundGiftVoid);
  if (expectBal !== so.balance) {
    st._seedStored = membR2(so.balance - ft.chargedPrincipal - ft.chargedGift +
      ft.consumed + ft.refundPrincipal + ft.refundGiftVoid);
    if (st._seedStored < 0) {
      ft.chargedPrincipal = membR2(ft.chargedPrincipal - st._seedStored);
      st._seedStored = 0;
    }
  }
  so.pendingRefunds = _membFilterTable(so.pendingRefunds, function (r) {
    return _membIsObj(r) && typeof r.dueDay === 'number' && isFinite(r.dueDay) &&
      _membNonNeg(r.principal, 0) > 0;
  });
  so.pendingRefunds.forEach(function (r) {
    r.dueDay = Math.floor(r.dueDay);
    r.principal = membR2(_membNonNeg(r.principal, 0));
    r.giftVoid = membR2(_membNonNeg(r.giftVoid, 0));
  });
  if (so.pendingRefunds.length > 500) so.pendingRefunds = so.pendingRefunds.slice(-500);
  /* 让利账：累计按等级复算 */
  if (!_membIsObj(st.concession)) {
    st.concession = { monthKey: '', monthYuan: 0, totalYuan: 0,
      byTier: { normal: 0, silver: 0, gold: 0, black: 0 }, lastDayYuan: 0 };
  }
  var co = st.concession;
  if (typeof co.monthKey !== 'string') co.monthKey = '';
  if (!_membIsObj(co.byTier)) co.byTier = { normal: 0, silver: 0, gold: 0, black: 0 };
  MEMB_TIERS.forEach(function (t) { co.byTier[t] = membR2(_membNonNeg(co.byTier[t], 0)); });
  var tierConSum = MEMB_TIERS.reduce(function (n, t) { return n + co.byTier[t]; }, 0);
  if (tierConSum === 0 && typeof co.totalYuan === 'number' && isFinite(co.totalYuan) && co.totalYuan > 0) {
    co.byTier.normal = membR2(co.totalYuan); tierConSum = co.byTier.normal;
  }
  co.totalYuan = membR2(tierConSum);
  co.monthYuan = Math.min(co.totalYuan, membR2(_membNonNeg(co.monthYuan, 0)));
  co.lastDayYuan = Math.min(co.totalYuan, membR2(_membNonNeg(co.lastDayYuan, 0)));
  st.rev12mYuan = (typeof st.rev12mYuan === 'number' && isFinite(st.rev12mYuan) && st.rev12mYuan > 0)
    ? st.rev12mYuan : null;
  if (!_membIsObj(st.community)) st.community = {};
  Object.keys(st.community).forEach(function (k) {
    if (!_membIsObj(st.community[k])) delete st.community[k];
  });
  /* 沉睡池：只认客层×等级批次，人数不超该格在册 */
  st.sleep = _membFilterTable(st.sleep, function (b) {
    return _membIsObj(b) && MEMB_SEGS.indexOf(b.seg) >= 0 && MEMB_TIERS.indexOf(b.tier) >= 0;
  });
  var sleepSeen = {};
  st.sleep = st.sleep.filter(function (b) {
    var id = b.seg + '|' + b.tier;
    if (sleepSeen[id]) return false;
    sleepSeen[id] = true; b.id = id; return true;
  });
  st.sleep.forEach(function (b) {
    /* 上限只认会员总数：该格人数会因升降级缩水，按格钳会让
     * 逐日清洗与快进清洗结果不一致 */
    b.count = Math.min(st.total, Math.floor(_membNonNeg(b.count, 0)));
    b.lost = Math.min(st.total, Math.floor(_membNonNeg(b.lost, 0)));
    b.sleepDays = _membClampNum(b.sleepDays, 0, P.lostDays, P.sleepDays);
    b.lastRecallDay = Math.floor(_membFin(b.lastRecallDay, -10000));
    b.recalls = Math.floor(_membNonNeg(b.recalls, 0));
    b.returnedTotal = Math.floor(_membNonNeg(b.returnedTotal, 0));
    if (typeof b.winbackAttempts !== 'number' || !isFinite(b.winbackAttempts) || b.winbackAttempts < 0) {
      delete b.winbackAttempts;
    }
  });
  /* 流失工单 */
  st.churnWatch = _membFilterTable(st.churnWatch, function (t) {
    return _membIsObj(t) && MEMB_SEGS.indexOf(t.seg) >= 0 && MEMB_TIERS.indexOf(t.tier) >= 0;
  });
  st.churnWatch.forEach(function (t) {
    t.batchId = t.seg + '|' + t.tier;
    if (['待处理', '处理中', '已挽回', '没挽回'].indexOf(t.state) < 0) t.state = '没挽回';
    t.count = Math.min(P.churnTicketCap, Math.floor(_membNonNeg(t.count, 0)));
    t.createdDay = Math.floor(_membFin(t.createdDay, today));
    t.dueDay = Math.floor(_membFin(t.dueDay, t.createdDay + P.churnDueDays));
    ['dispatchDay', 'settleDay', 'settledDay'].forEach(function (k) {
      t[k] = (typeof t[k] === 'number' && isFinite(t[k])) ? Math.floor(t[k]) : null;
    });
    if (t.state === '处理中' && t.settleDay == null) t.settleDay = t.dueDay;
    t.targeted = Math.min(t.count, Math.floor(_membNonNeg(t.targeted, 0)));
    t.rescued = Math.min(t.targeted || t.count, Math.floor(_membNonNeg(t.rescued, 0)));
    t.unrescued = Math.min(t.count, Math.floor(_membNonNeg(t.unrescued, 0)));
    t.spend = Math.min(t.rescued * (P.recallTicket[t.tier] || 42), _membNonNeg(t.spend, 0));
    t.food = Math.min(Math.round(t.spend * P.foodCostRate), _membNonNeg(t.food, 0));
    t.coupon = Math.min(t.rescued * (P.recallCoupon[t.tier] || 15), _membNonNeg(t.coupon, 0));
    t.cost = Math.min((t.targeted || t.count) * 3, _membNonNeg(t.cost, 0));
  });
  while (st.churnWatch.length > 60) {
    var ci = -1;
    for (var i = 0; i < st.churnWatch.length; i++) {
      if (st.churnWatch[i].state !== '待处理' && st.churnWatch[i].state !== '处理中') { ci = i; break; }
    }
    st.churnWatch.splice(ci >= 0 ? ci : 0, 1);
  }
  /* 节日排期 */
  st.calendar = _membFilterTable(st.calendar, function (e) { return _membIsObj(e); });
  st.calendar.forEach(function (e) {
    if (['已排期', '已办完', '已取消'].indexOf(e.planState) < 0) e.planState = '已取消';
    if (typeof e.festDay !== 'number' || !isFinite(e.festDay)) {
      e.festDay = today; if (e.planState === '已排期') e.planState = '已取消';
    }
    e.festDay = Math.floor(e.festDay);
    if (['light', 'standard', 'grand'].indexOf(e.tier) < 0) e.tier = 'standard';
    var def = P.festTiers[e.tier], heatCap = 1.3;
    e.budget = Math.min(def.cost, _membNonNeg(e.budget, 0));
    e.enroll = Math.min(Math.ceil(def.enroll * heatCap), Math.floor(_membNonNeg(e.enroll, 0)));
    e.spend = Math.min(Math.ceil(def.spend * heatCap), _membNonNeg(e.spend, 0));
    e.food = Math.min(Math.round(e.spend * P.foodCostRate), _membNonNeg(e.food, 0));
    e.concession = Math.min(Math.ceil(def.concession * heatCap), _membNonNeg(e.concession, 0));
    e.sleepBack = Math.min(Math.ceil(def.sleepBack * heatCap), Math.floor(_membNonNeg(e.sleepBack, 0)));
    e.refund = Math.min(e.budget, _membNonNeg(e.refund, 0));
  });
  while (st.calendar.length > 48) {
    var fi = -1;
    for (var j = 0; j < st.calendar.length; j++) {
      if (st.calendar[j].planState !== '已排期') { fi = j; break; }
    }
    st.calendar.splice(fi >= 0 ? fi : 0, 1);
  }
  /* 召回活动 */
  st.recallCampaigns = _membFilterTable(st.recallCampaigns, function (c) {
    return _membIsObj(c) && typeof c.settleDay === 'number' && isFinite(c.settleDay);
  });
  st.recallCampaigns.forEach(function (c) {
    if (c.state !== 'open' && c.state !== 'settled') c.state = 'settled';
    c.startDay = Math.floor(_membFin(c.startDay, c.settleDay));
    c.settleDay = Math.floor(c.settleDay);
    c.targeted = Math.min(P.recallCap, Math.floor(_membNonNeg(c.targeted, 0)));
    c.returned = Math.min(Math.ceil(c.targeted * 0.2), Math.floor(_membNonNeg(c.returned, 0)));
    c.touch = Math.min(Math.round(c.targeted * P.recallTouchCost), _membNonNeg(c.touch, 0));
    c.coupon = Math.min(c.returned * 40, _membNonNeg(c.coupon, 0));
    c.spend = Math.min(c.returned * 85, _membNonNeg(c.spend, 0));
    c.food = Math.min(Math.round(c.spend * P.foodCostRate), _membNonNeg(c.food, 0));
    c.rows = _membFilterTable(c.rows, function (r) {
      return _membIsObj(r) && MEMB_SEGS.indexOf(r.seg) >= 0 && MEMB_TIERS.indexOf(r.tier) >= 0;
    });
    c.rows.forEach(function (r) {
      r.batchId = r.seg + '|' + r.tier;
      r.targeted = Math.min(P.recallCap, Math.floor(_membNonNeg(r.targeted, 0)));
      r.returned = Math.min(Math.ceil(r.targeted * 0.2), Math.floor(_membNonNeg(r.returned, 0)));
      r.spend = Math.min(r.returned * (P.recallTicket[r.tier] || 42), _membNonNeg(r.spend, 0));
      r.coupon = Math.min(r.returned * (P.recallCoupon[r.tier] || 15), _membNonNeg(r.coupon, 0));
    });
    if (typeof c.scopeName !== 'string') c.scopeName = '老会员';
  });
  if (st.recallCampaigns.length > 24) st.recallCampaigns = st.recallCampaigns.slice(-24);
  /* 大事记与标量 */
  st.log = _membFilterTable(st.log, function (l) { return _membIsObj(l); });
  st.log.forEach(function (l) {
    l.day = Math.floor(_membFin(l.day, today));
    if (typeof l.kind !== 'string') l.kind = '';
    if (typeof l.note !== 'string') l.note = '';
  });
  if (st.log.length > P.logCap) st.log.splice(0, st.log.length - P.logCap);
  st.seq = Math.floor(_membNonNeg(st.seq, 0));
  st.calSeq = Math.floor(_membNonNeg(st.calSeq, st.calendar.length));
  st._day = Math.floor(_membFin(st._day, -1));
  if (st._day > today) st._day = today;
  st._seedDay = Math.floor(_membFin(st._seedDay, today));
  st.graceUntil = Math.floor(_membFin(st.graceUntil, 0));
  st._lastDemoteYear = Math.floor(_membNonNeg(st._lastDemoteYear, 0));
  if (_membIsObj(st.ops)) {
    ['enroll', 'stored', 'points', 'refund'].forEach(function (k) {
      st.ops[k + 'LastDay'] = Math.floor(_membFin(st.ops[k + 'LastDay'], -10000));
      st.ops[k + 'Runs'] = Math.floor(_membNonNeg(st.ops[k + 'Runs'], 0));
    });
  }
  if (_membIsObj(st.recall)) {
    st.recall.lastDay = Math.floor(_membFin(st.recall.lastDay, -10000));
    ['runs', 'seq', 'returnedTotal', 'spendTotal', 'couponTotal'].forEach(function (k) {
      st.recall[k] = _membNonNeg(st.recall[k], 0);
    });
  }
  if (_membIsObj(st.churn)) {
    ['seq', 'runs', 'rescuedTotal', 'lostTotal', 'spendTotal', 'dispatchCount'].forEach(function (k) {
      st.churn[k] = _membNonNeg(st.churn[k], 0);
    });
    ['lastScanDay', 'dispatchDay'].forEach(function (k) {
      st.churn[k] = Math.floor(_membFin(st.churn[k], -10000));
    });
    if (!_membIsObj(st.churn.pool)) st.churn.pool = {};
    Object.keys(st.churn.pool).forEach(function (k) {
      var p = st.churn.pool[k];
      if (!_membIsObj(p)) { delete st.churn.pool[k]; return; }
      p.count = Math.floor(_membNonNeg(p.count, 0));
      p.attempts = Math.floor(_membNonNeg(p.attempts, 0));
      p.lastSettledDay = Math.floor(_membFin(p.lastSettledDay, -10000));
    });
  }
  if (typeof membPointsDueClean === 'function') membPointsDueClean(st);
  if (typeof membLayerClean === 'function') membLayerClean(st); // v3.10 分层/礼券账清洗（旧档无此字段在此补种子）
  if (_membIsObj(st.deep) && _membIsObj(st.deep.winback)) {
    var wb = st.deep.winback;
    wb.campaigns = _membFilterTable(wb.campaigns, function (c) {
      return _membIsObj(c) && typeof c.settleDay === 'number' && isFinite(c.settleDay);
    });
    wb.campaigns.forEach(function (c) {
      if (c.state !== 'open' && c.state !== 'settled') c.state = 'settled';
      c.startDay = Math.floor(_membFin(c.startDay, c.settleDay));
      c.settleDay = Math.floor(c.settleDay);
      c.budget = Math.min(40000, _membNonNeg(c.budget, 0));
      c.targeted = Math.min(P.winbackCap, Math.floor(_membNonNeg(c.targeted, 0)));
      c.touch = Math.min(c.budget, _membNonNeg(c.touch, 0));
      ['estReturned', 'estCoupon', 'estSpend', 'estFood'].forEach(function (k) {
        c[k] = _membNonNeg(c[k], 0);
      });
      c.estRate = _membClampNum(c.estRate, 0, 1, 0);
      c.rows = _membFilterTable(c.rows, function (r) {
        return _membIsObj(r) && MEMB_SEGS.indexOf(r.seg) >= 0 && MEMB_TIERS.indexOf(r.tier) >= 0;
      });
      c.rows.forEach(function (r) {
        r.batchId = r.seg + '|' + r.tier;
        r.targeted = Math.min(P.winbackCap, Math.floor(_membNonNeg(r.targeted, 0)));
        r.returned = Math.min(Math.ceil(r.targeted * P.winbackRateCap), Math.floor(_membNonNeg(r.returned, 0)));
        r.couponEach = Math.min(40, _membNonNeg(r.couponEach, 0));
      });
    });
    if (wb.campaigns.length > 24) wb.campaigns = wb.campaigns.slice(-24);
    wb.seq = Math.floor(_membNonNeg(wb.seq, wb.campaigns.length));
    wb.lastDay = Math.floor(_membFin(wb.lastDay, -10000));
  }
  if (_membIsObj(st.deep) && _membIsObj(st.deep.memberDay) &&
      Array.isArray(st.deep.memberDay.history)) {
    st.deep.memberDay.history = _membFilterTable(st.deep.memberDay.history, function (h) {
      return _membIsObj(h);
    });
  }
  return st;
}
function memberState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.member : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    /* 接管迁移：首次访问读一次 customers.members 作初值（稿 §2.1）。
     * customers 域不存在时用稿内种子常量同值兜底（124380 / 3860000 / 同 bySeg）。 */
    var src = { total: 124380, stored: 3860000, bySeg: { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 } };
    try {
      var cm = (GAME.state.customers && GAME.state.customers.members) || null;
      if (cm) {
        if (typeof cm.total === 'number') src.total = cm.total;
        if (typeof cm.stored === 'number') src.stored = cm.stored;
        if (cm.bySeg) MEMB_SEGS.forEach(function (sg) { if (typeof cm.bySeg[sg] === 'number') src.bySeg[sg] = cm.bySeg[sg]; });
      }
    } catch (e) {}
    var day = membDay();
    var seed = membSeedCells(src.total, src.bySeg);
    st = {
      total: src.total,
      byTier: seed.tierCounts,             // 四级人数（由 cells 汇总维护，合计 = total）
      bySeg: { office: src.bySeg.office, student: src.bySeg.student, family: src.bySeg.family, tourist: src.bySeg.tourist },
      cells: seed.cells,                   // 客层 × 等级聚合批次：{ seg, tier, n, growth12, probationSince }
      shareBySeg: { office: src.bySeg.office, student: src.bySeg.student, family: src.bySeg.family, tourist: src.bySeg.tourist },
      /* shareBySeg：宽容垫数据源（sel.memberShare）。开局以客层构成作占比
       * 代理——与接管前 customers.members.bySeg 同值同口径，宽容垫数值
       * 接管前后不变；日推进后按真实沉淀更新（二期细化按店口径）。 */
      growth: { issuedTotal: 0, refundClaw: 0 },   // 成长流水计数（聚合口径）
      points: { issued: 0, redeemed: 0, expired: 0, liabilityYuan: 0 }, // 积分台账（稿 §4.3）
      pointsLots: [],                      // 发放批次：{ day, points, left }（24 个月滚动过期按批次）
      stored: {
        balance: src.stored,               // 预收负债余额（唯一来源）
        principal: 0, gift: 0,             // 接管日起新账的本金 / 赠额拆分
        seedEstimated: src.stored,         // 接管前估算余额剩余（耗减按先进先出，见 storedConsume）
        historyEstimated: true,            // 种子 stored 整体标「估算」（稿 §5.1）
        cards: 0, maxCard: 0,              // 发卡张数与单卡最高余额（合规口）
        dayFlow: { day: day, chargedPrincipal: 0, chargedGift: 0, consumed: 0, refundPrincipal: 0, refundGiftVoid: 0 },
        flowTotal: { chargedPrincipal: 0, chargedGift: 0, consumed: 0, consumedRevenue: 0, giftWrittenOff: 0, refundPrincipal: 0, refundGiftVoid: 0 },
        pendingRefunds: [],                // { dueDay, principal, giftVoid }（5 日到账）
      },
      tiers: MEMB_TIERS.map(function (t) {
        return { id: t, name: MEMB_TIER_NAMES[t], threshold: MEMB_PARAMS.tierThreshold[t] || 0, discount: MEMB_PARAMS.discount[t], pointsMult: MEMB_PARAMS.pointsMult[t] };
      }),
      concession: { monthKey: '', monthYuan: 0, totalYuan: 0, byTier: { normal: 0, silver: 0, gold: 0, black: 0 }, lastDayYuan: 0 },
      rev12mYuan: null,                    // 近 12 月营收（红线②的分母；null = 尚无实账来源，不拦）
      community: {},                       // 二期预留：storeId -> { members, activity, lastActionDay, keeperEmpId }
      sleep: [],                           // 二期预留：沉睡批次
      churnWatch: [],                      // 二期预留：流失预警批次
      calendar: [],                        // 二期预留：节日节点排期
      ops: membOpsSeed(),                  // v2.19 运营台：四动词上次办理日与办理次数（冷却与存档）
      exclusive: membSeatSeed(),           // v2.25 高峰留座：按店档位与累计账（随存档走）
      exclusiveDishes: membExclusiveDishSeed(), // v2.26 专属菜专享位：两个位子与归属账（随存档走）
      dishTastings: membTastingSeed(), // v2.27 黑金试吃/试卖分层/上市反馈账（随存档走）
      deep: membDeepSeed(),            // v2.44 会员深化：四件事默认全关（随存档走）
      pointsDue: membPointsDueSeed(),  // v2.78 积分快作废处置账（随存档走，默认没办过）
      layer: membLayerSeed(src.total, day), // v3.10 分层/唤醒/礼券账（随存档走，默认没办过）
      log: [],
      seq: 0, _day: -1, _seedDay: day, _seedStored: src.stored,
      graceUntil: day + MEMB_PARAMS.graceDays - 1, // 接管宽限期（含首尾 30 天）：只演化不惩罚
      _lastDemoteYear: 0,
    };
    try { GAME.state.member = st; } catch (e) {}
    membSyncCustomers(st);
  }
  _membMaybeClean(st, false); // v2.81 A7/B2：子表 null/NaN/负数清洗（签名缓存，见上）
  /* 读档 / 旧档缺字段补齐（不覆盖已有台账，稿 §13） */
  if (!st.cells) { var sd = membSeedCells(st.total || 0, st.bySeg || { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 }); st.cells = sd.cells; st.byTier = sd.tierCounts; }
  if (!st.byTier) st.byTier = { normal: 0, silver: 0, gold: 0, black: 0 };
  if (!st.bySeg) st.bySeg = { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 };
  if (!st.shareBySeg) st.shareBySeg = { office: st.bySeg.office, student: st.bySeg.student, family: st.bySeg.family, tourist: st.bySeg.tourist };
  if (!st.growth) st.growth = { issuedTotal: 0, refundClaw: 0 };
  if (!st.points) st.points = { issued: 0, redeemed: 0, expired: 0, liabilityYuan: 0 };
  if (!Array.isArray(st.pointsLots)) st.pointsLots = [];
  if (!st.stored) st.stored = { balance: 0, principal: 0, gift: 0, seedEstimated: 0, historyEstimated: false, cards: 0, maxCard: 0, dayFlow: { day: membDay(), chargedPrincipal: 0, chargedGift: 0, consumed: 0, refundPrincipal: 0, refundGiftVoid: 0 }, flowTotal: { chargedPrincipal: 0, chargedGift: 0, consumed: 0, consumedRevenue: 0, giftWrittenOff: 0, refundPrincipal: 0, refundGiftVoid: 0 }, pendingRefunds: [] };
  if (!Array.isArray(st.stored.pendingRefunds)) st.stored.pendingRefunds = [];
  if (!st.concession) st.concession = { monthKey: '', monthYuan: 0, totalYuan: 0, byTier: { normal: 0, silver: 0, gold: 0, black: 0 }, lastDayYuan: 0 };
  if (!st.community) st.community = {};
  if (!Array.isArray(st.sleep)) st.sleep = [];
  if (!Array.isArray(st.churnWatch)) st.churnWatch = [];
  if (!Array.isArray(st.calendar)) st.calendar = [];
  if (!Array.isArray(st.log)) st.log = [];
  /* v2.19 运营台字段：旧档没有 ops 时补齐默认值，不覆盖已有台账；
   * lastDay 用远古哨兵表示「从没办过」，免得开局头几天被冷却误拦。 */
  if (!st.ops || typeof st.ops !== 'object') st.ops = membOpsSeed();
  ['enroll', 'stored', 'points', 'refund'].forEach(function (k) {
    if (typeof st.ops[k + 'LastDay'] !== 'number' || !isFinite(st.ops[k + 'LastDay'])) st.ops[k + 'LastDay'] = -10000;
    if (typeof st.ops[k + 'Runs'] !== 'number' || !isFinite(st.ops[k + 'Runs']) || st.ops[k + 'Runs'] < 0) st.ops[k + 'Runs'] = 0;
  });
  if (typeof st.seq !== 'number' || !isFinite(st.seq) || st.seq < 0) st.seq = 0;
  if (typeof st.graceUntil !== 'number' || !isFinite(st.graceUntil)) st.graceUntil = 0;
  membPhase2Ensure(st); // v2.23：沉睡池 / 召回 / 店群字段懒补齐（旧档可读）
  membChurnCalEnsure(st); // v2.24：预警池 / 工单 / 节日排期懒补齐（旧档可读）
  membSeatEnsure(st); // v2.25：高峰留座字段懒补齐（旧档可读）
  membExclusiveDishEnsure(st); // v2.26：专属菜位子懒补齐（旧档无此字段 = 两个空位）
  membTastingEnsure(st); // v2.27：试吃账懒补齐（旧档无此字段 = 没试吃过）
  membDeepEnsure(st); // v2.44：会员深化字段懒补齐（旧档无此字段 = 四件事全关）
  membPointsDueEnsure(st); // v2.78：积分快作废处置账懒补齐（旧档无此字段 = 没办过）
  membLayerEnsure(st);     // v3.10：分层/唤醒/礼券账懒补齐（旧档无此字段 = 没办过）
  return st;
}
/* v2.23 沉睡池盘点与字段补齐。沉睡人数是会员总数的子集（人还在册上，
 * 只是久没来），不增减 total。旧档没有 recall 字段时按现有等级人数
 * 盘一次；已有沉睡批次只修字段、不重盘。 */
function membPhase2Ensure(st) {
  if (!Array.isArray(st.recallCampaigns)) st.recallCampaigns = [];
  if (!st.communityGroups || typeof st.communityGroups !== 'object') st.communityGroups = {};
  var fresh = !st.recall || typeof st.recall !== 'object';
  if (fresh) {
    st.recall = { lastDay: -10000, runs: 0, seq: 0, returnedTotal: 0, spendTotal: 0, couponTotal: 0 };
    if (!st.sleep.length) {
      MEMB_SEGS.forEach(function (sg) {
        MEMB_TIERS.forEach(function (t) {
          var cell = membCell(st, sg, t);
          var pool = Math.round(cell.n * (MEMB_PARAMS.sleepSeedRate[t] || 0));
          var lost = Math.round(pool * MEMB_PARAMS.sleepLostShare);
          st.sleep.push({
            id: sg + '|' + t, seg: sg, tier: t,
            count: pool - lost, lost: lost,
            sleepDays: (MEMB_PARAMS.sleepDays + MEMB_PARAMS.lostDays) / 2, // 90–180 天中段
            lastRecallDay: -10000, recalls: 0, returnedTotal: 0,
          });
        });
      });
    }
  }
  ['lastDay', 'runs', 'seq', 'returnedTotal', 'spendTotal', 'couponTotal'].forEach(function (k) {
    if (typeof st.recall[k] !== 'number' || !isFinite(st.recall[k])) st.recall[k] = (k === 'lastDay') ? -10000 : 0;
  });
  st.sleep.forEach(function (b) {
    if (!b.id) b.id = (b.seg || 'office') + '|' + (b.tier || 'normal');
    if (typeof b.count !== 'number' || !isFinite(b.count) || b.count < 0) b.count = 0;
    if (typeof b.lost !== 'number' || !isFinite(b.lost) || b.lost < 0) b.lost = 0;
    if (typeof b.sleepDays !== 'number' || !isFinite(b.sleepDays)) b.sleepDays = MEMB_PARAMS.sleepDays;
    if (typeof b.lastRecallDay !== 'number' || !isFinite(b.lastRecallDay)) b.lastRecallDay = -10000;
    if (typeof b.recalls !== 'number' || !isFinite(b.recalls) || b.recalls < 0) b.recalls = 0;
    if (typeof b.returnedTotal !== 'number' || !isFinite(b.returnedTotal) || b.returnedTotal < 0) b.returnedTotal = 0;
  });
  return st;
}
/* customers.members 派生回填：接管后展示形状以 member 域为准（稿 §2.1）。
 * 只在 customers 域已存在时回填，不替口碑域建域、不动其余字段。 */
function membSyncCustomers(st) {
  st = st || memberState();
  try {
    var cs = GAME.state.customers;
    if (cs) {
      cs.members = {
        total: st.total, stored: membR2(st.stored.balance),
        bySeg: { office: st.bySeg.office, student: st.bySeg.student, family: st.bySeg.family, tourist: st.bySeg.tourist },
      };
    }
  } catch (e) {}
  return st;
}
/* 存档恢复后调用（save.js 恢复行，规格见 SPLICE）：以 member 域为准回填
 * customers.members，并给 30 天读档宽限（稿 §11），日推进基线对齐到今天。 */
function memberRestore() {
  var st = memberState();
  _membMaybeClean(st, true); // 读档后子表强制清洗一遍（v2.81 B2）
  var day = membDay();
  st.graceUntil = Math.max(st.graceUntil || 0, day + MEMB_PARAMS.graceDays - 1);
  st._day = day;
  membSyncCustomers(st);
  return st;
}

/* ================= 派生（GAME.sel，只读） ================= */
function membTotal() { return memberState().total; }
function membByTier() { var st = memberState(); return { normal: st.byTier.normal, silver: st.byTier.silver, gold: st.byTier.gold, black: st.byTier.black }; }
function membBySeg() { var st = memberState(); return { office: st.bySeg.office, student: st.bySeg.student, family: st.bySeg.family, tourist: st.bySeg.tourist }; }
/* 该店该客层的会员占比——宽容垫（customers.js _custPad）与社群效果的输入。
 * 一期为全网按层口径（开局 = 接管种子同值）；按店细化随二期社群沉淀接入，
 * 签名先按稿 §2.2 定死（storeId 可空）。 */
function membShare(storeId, seg) {
  var st = memberState();
  var v = st.shareBySeg[seg];
  return (typeof v === 'number') ? v : 0;
}
function membFreqGap() {
  return { freq: MEMB_PARAMS.freqGap.slice(), ticket: MEMB_PARAMS.ticketGap.slice(), salesShare: MEMB_PARAMS.salesShareSeed };
}
function membStoredLiability() { return membR2(memberState().stored.balance); }
function membPointsLiability() { var st = memberState(); return membR2(st.points.liabilityYuan); }
function membStoredEscrowFrozen() { /* 存管冻结（备付）：储值余额 × 30%，只约束储值池出账（spend 带 fromStoredPool 标记时读此数），不拦普通经营支出 */
  return membR2(memberState().stored.balance * MEMB_PARAMS.storedEscrowRate);
}
function membStoredCoverage() { /* 覆盖倍数 = 现金 ÷ 储值余额 */
  var bal = memberState().stored.balance;
  if (!(bal > 0)) return 99;
  return membCash() / bal;
}
function membConcessionMonth() { return membR2(memberState().concession.monthYuan); }
function membSleepCount() { return memberState().sleep.reduce(function (n, b) { return n + (b.count || 0); }, 0); }
function membChurnCount() { /* 未结工单上的人数（待处理 + 处理中） */
  return memberState().churnWatch.reduce(function (n, t) {
    return n + ((t.state === '待处理' || t.state === '处理中') ? (t.count || 0) : 0);
  }, 0);
}
/* 沉睡分档（只读）：能请回来的人按等级拆 + 太久没来先不打扰的人 */
function membSleepBands() {
  var st = memberState();
  var byTier = { normal: 0, silver: 0, gold: 0, black: 0 }, lost = 0;
  st.sleep.forEach(function (b) { byTier[b.tier] = (byTier[b.tier] || 0) + (b.count || 0); lost += (b.lost || 0); });
  return { byTier: byTier, recallable: byTier.normal + byTier.silver + byTier.gold + byTier.black, lost: lost };
}

/* ================= 等级：成长 / 升降级（稿 §3） ================= */
function membCell(st, seg, tier) {
  var k = seg + '|' + tier;
  if (!st.cells[k]) st.cells[k] = { seg: seg, tier: tier, n: 0, growth12: 0, probationSince: 0 };
  return st.cells[k];
}
function membRecountTiers(st) {
  var t = { normal: 0, silver: 0, gold: 0, black: 0 }, tot = 0;
  for (var k in st.cells) { var c = st.cells[k]; t[c.tier] = (t[c.tier] || 0) + c.n; tot += c.n; }
  st.byTier = t; st.total = tot;
  return st;
}
/* 新入会：进注册级对应客层批次 */
function membEnroll(n, seg, tier, dayOpt) { /* dayOpt：日结补跑时入会落发生日，不传按今天 */
  n = Math.floor(+n || 0);
  if (n <= 0 || MEMB_SEGS.indexOf(seg) < 0) return false;
  var st = memberState();
  var c = membCell(st, seg, tier || 'normal');
  c.n += n;
  membRecountTiers(st);
  membLayerNoteEnroll(st, n, dayOpt); // v3.10：近 30 天入会账（新客层只认这本账）
  membSyncCustomers(st);
  return true;
}
/* 消费折算成长（日结批量入口）：只认实付——调用方须传实付额（已剔除赠额
 * 消费与积分抵现部分，见 membSettleSpend 的拆分)；退款回扣走负数。 */
function membAddGrowth(seg, tier, yuan) {
  yuan = +yuan || 0;
  if (!yuan || MEMB_SEGS.indexOf(seg) < 0) return false;
  var st = memberState();
  var c = membCell(st, seg, tier);
  var add = yuan * MEMB_PARAMS.growthPerYuan;
  c.growth12 = Math.max(0, c.growth12 + add);
  if (add > 0) st.growth.issuedTotal += add; else st.growth.refundClaw += -add;
  return true;
}
/* 升降级批次移动：只动批次人数与 log（稿 §3.3） */
function membTierMove(seg, from, to, n, dayOpt) { /* dayOpt：日结补跑中间日子时日志落发生日，不传按今天 */
  n = Math.floor(+n || 0);
  if (n <= 0 || MEMB_TIERS.indexOf(from) < 0 || MEMB_TIERS.indexOf(to) < 0 || from === to) return false;
  var st = memberState();
  var cf = membCell(st, seg, from), ct = membCell(st, seg, to);
  n = Math.min(n, cf.n);
  if (n <= 0) return false;
  /* 成长池按人头比例随迁，保持人均成长口径连续 */
  var gMove = cf.n > 0 ? cf.growth12 * (n / cf.n) : 0;
  cf.n -= n; cf.growth12 = Math.max(0, cf.growth12 - gMove);
  ct.n += n; ct.growth12 += gMove;
  if (MEMB_TIERS.indexOf(to) > MEMB_TIERS.indexOf(from)) {
    ct.probationSince = 0;
    membLayerNoteUpgrade(st, to, n); // v3.10：刚升上来的人记一笔升级礼待发
  }
  membRecountTiers(st);
  membLog(st, '升降级', MEMB_SEG_NAMES[seg] + ' ' + n + ' 人由' + MEMB_TIER_NAMES[from] + (MEMB_TIERS.indexOf(to) > MEMB_TIERS.indexOf(from) ? '升为' : '降为') + MEMB_TIER_NAMES[to], dayOpt);
  membSyncCustomers(st);
  return true;
}
/* 升降级判定（日结调用）：升级即时——人均成长跨门槛的批次按超出比例迁人；
 * 降级只在 1 月年检触发（宽限期内不触发）：未达门槛 70% 起 90 天补量期，
 * 期满仍未达才降一级；达 70% 未满门槛同样进补量观察，补量达标即解除。 */
function membEvalTiers(st, day) {
  MEMB_SEGS.forEach(function (sg) {
    for (var i = 0; i < MEMB_TIERS.length - 1; i++) {
      var c = membCell(st, sg, MEMB_TIERS[i]);
      if (c.n <= 0) continue;
      var thr = MEMB_PARAMS.tierThreshold[MEMB_TIERS[i + 1]] || 0;
      var per = c.growth12 / c.n;
      if (thr > 0 && per >= thr) {
        var movers = Math.max(1, Math.floor(c.n * Math.min(1, (per - thr) / thr)));
        membTierMove(sg, MEMB_TIERS[i], MEMB_TIERS[i + 1], movers, day);
      }
    }
  });
  var dt = membDateOf(day);
  var inGrace = day <= (st.graceUntil || 0);
  if (!inGrace && dt.getMonth() === 0 && st._lastDemoteYear !== dt.getFullYear()) {
    st._lastDemoteYear = dt.getFullYear(); // 年检标记：补量期从年检日起算
    MEMB_SEGS.forEach(function (sg) {
      for (var i = 1; i < MEMB_TIERS.length; i++) {
        var c = membCell(st, sg, MEMB_TIERS[i]);
        if (c.n <= 0) continue;
        var thr = MEMB_PARAMS.tierThreshold[MEMB_TIERS[i]] || 0;
        var per = c.growth12 / c.n;
        if (thr > 0 && per < thr && !c.probationSince) c.probationSince = day;
      }
    });
  }
  if (!inGrace) {
    MEMB_SEGS.forEach(function (sg) {
      for (var i = 1; i < MEMB_TIERS.length; i++) {
        var c = membCell(st, sg, MEMB_TIERS[i]);
        if (c.n <= 0 || !c.probationSince) continue;
        var thr = MEMB_PARAMS.tierThreshold[MEMB_TIERS[i]] || 0;
        var per = c.growth12 / c.n;
        if (per >= thr) { c.probationSince = 0; continue; }         // 补量达标，解除观察
        if (day - c.probationSince >= MEMB_PARAMS.demoteProbationDays && per < thr) {
          /* 期满未达标降一级（一次最多一级：迁出批次 probation 清零，
           * 落入低一级后要再过一轮年检才会再降） */
          var movers = Math.max(1, Math.floor(c.n * 0.1));
          c.probationSince = 0;
          membTierMove(sg, MEMB_TIERS[i], MEMB_TIERS[i - 1], movers, day);
          var left = membCell(st, sg, MEMB_TIERS[i]);
          if (left.n > 0) left.probationSince = day; // 剩余批次重新进观察，不连降
        }
      }
    });
  }
  return st;
}

/* ================= 积分三笔账（稿 §4） ================= */
function membPointsOutstanding(st) { return st.points.issued - st.points.redeemed - st.points.expired; }
function membPointsSyncLiability(st) {
  st.points.liabilityYuan = membR2(membPointsOutstanding(st) / MEMB_PARAMS.pointsPerYuanValue);
  return st.points.liabilityYuan;
}
function membPointsIssue(points, opts) {
  opts = opts || {};
  points = Math.floor(+points || 0);
  if (points <= 0) return false;
  var st = memberState();
  st.points.issued += points;
  /* 批次发放日决定它哪天作废：快进补跑时传 opts.day 落在消费那天。
   * 同日新发的分并进同日未标记批次，批次数量按天有界、不按
   * 客层×等级笔数线性膨胀（v2.81 B3） */
  var issueDay = (typeof opts.day === 'number' && isFinite(opts.day)) ? Math.floor(opts.day) : membDay();
  var last = st.pointsLots[st.pointsLots.length - 1];
  if (last && last.day === issueDay && !last.dueExtended &&
      typeof last.dueRemindedDay !== 'number' &&
      typeof last.left === 'number' && isFinite(last.left) && last.left >= 0) {
    last.points = _membNonNeg(last.points, last.left) + points;
    last.left += points;
  } else {
    st.pointsLots.push({ day: issueDay, points: points, left: points });
  }
  membPointsSyncLiability(st);
  return true;
}
/* 核销：抵现须传 opts.billYuan 校验单笔 ≤ 应付 20%（稿 §4.2）；
 * 兑菜 / 兑券由 opts.kind 标明，不受抵现上限约束。按发放先后扣批次。 */
function membPointsRedeem(points, opts) {
  opts = opts || {};
  points = Math.floor(+points || 0);
  if (points <= 0) return { ok: false, reason: '积分数量不对' };
  var st = memberState();
  if (points > membPointsOutstanding(st)) return { ok: false, reason: '积分不够' };
  var value = points / MEMB_PARAMS.pointsPerYuanValue;
  if (opts.kind !== 'dish' && opts.kind !== 'coupon') {
    if (typeof opts.billYuan === 'number' && value > opts.billYuan * MEMB_PARAMS.pointsCashCap + 1e-9) {
      return { ok: false, reason: '一单最多抵应付的两成' };
    }
  }
  var left = points;
  for (var i = 0; i < st.pointsLots.length && left > 0; i++) {
    var lot = st.pointsLots[i];
    if (!_membIsObj(lot) || typeof lot.left !== 'number' || !isFinite(lot.left) || lot.left <= 0) continue;
    var take = Math.min(lot.left, left);
    lot.left -= take; left -= take;
  }
  st.points.redeemed += points;
  membPointsSyncLiability(st);
  return { ok: true, valueYuan: membR2(value) };
}
/* 过期：发放满 24 个月（730 天）的批次余量失效，冲减负债（稿 §4.3）。
 * dayTick 逐日传 d 调用——快进多日时每批分在各自到期那天作废，
 * 不提前、不合并到终点日；不传日子时按今天算，外部直接调用
 * （GAME.mut.member.pointsExpire）行为照旧。延期过的批次 lot.day
 * 已往后挪，跨过原作废日自然不作废。 */
function membPointsExpire(dayOpt) {
  var st = memberState();
  var day = (typeof dayOpt === 'number' && isFinite(dayOpt)) ? dayOpt : membDay(), n = 0, unreminded = 0;
  st.pointsLots.forEach(function (lot) {
    if (_membIsObj(lot) && typeof lot.day === 'number' && isFinite(lot.day) &&
        typeof lot.left === 'number' && isFinite(lot.left) && lot.left > 0 &&
        day - lot.day >= MEMB_PARAMS.pointsExpireDays) {
      n += lot.left;
      /* v2.83：没提醒过就作废的分单独记——提醒过没回来的是
       * 人家自己没来，不算白攒的账（防与提醒那笔好感双计）。 */
      if (!(typeof lot.dueRemindedDay === 'number' && isFinite(lot.dueRemindedDay))) unreminded += lot.left;
      lot.left = 0;
    }
  });
  /* 已作废且余量为 0 的批次超量回收，批次表有界、存档不线性膨胀（v2.81 B3） */
  if (st.pointsLots.length > 1000) {
    st.pointsLots = _membFilterTable(st.pointsLots, function (lot) {
      return _membIsObj(lot) && typeof lot.day === 'number' && isFinite(lot.day) &&
        !(lot.left === 0 && day - lot.day >= MEMB_PARAMS.pointsExpireDays);
    });
  }
  if (n > 0) {
    st.points.expired += n;
    membPointsSyncLiability(st);
    membLog(st, '积分过期', '有 ' + n.toLocaleString() + ' 积分放满两年没用，已失效', day);
    membPointsExpireHurt(st, unreminded, day); /* v2.83 白攒伤感情，口径见参数区 */
  }
  return n;
}
/* 消费结算拆分（成长 / 积分 / 让利的共同入口，日结与单笔共用）：
 * paidYuan 为顾客实付（折后）；giftYuan 为其中赠额支付部分（不计成长、
 * 不发积分）；pointsPaidYuan 为积分抵现部分（不计成长、不再发积分）。 */
function membSettleSpend(seg, tier, paidYuan, opts) {
  opts = opts || {};
  paidYuan = membR2(paidYuan);
  if (!(paidYuan > 0) || MEMB_SEGS.indexOf(seg) < 0 || MEMB_TIERS.indexOf(tier) < 0) return null;
  var giftPart = Math.min(paidYuan, membR2(opts.giftYuan || 0));
  var pointsPart = Math.min(paidYuan - giftPart, membR2(opts.pointsYuan || 0));
  var realPaid = membR2(paidYuan - giftPart - pointsPart);   // 只认实付（稿 §3.2）
  var st = memberState();
  /* opts.day：快进补跑中间日子时，消费发生在哪天就记哪天——新发
   * 积分的作废日与让利的月份都跟着走；不传按今天，旧调用不变。 */
  var spendDay = (typeof opts.day === 'number') ? opts.day : membDay();
  if (realPaid > 0) {
    membAddGrowth(seg, tier, realPaid);
    membPointsIssue(Math.floor(realPaid * MEMB_PARAMS.pointsPerYuan * MEMB_PARAMS.pointsMult[tier]), { day: spendDay });
  }
  /* 让利：按折前应收还原——实付 ÷ 折扣 = 应收，让利 = 应收 − 实付（稿 §3.4） */
  var disc = MEMB_PARAMS.discount[tier] || 1;
  var concession = disc < 1 ? membR2((paidYuan / disc) - paidYuan) : 0;
  if (concession > 0) {
    var mk = membMonthKey(spendDay);
    if (st.concession.monthKey !== mk) { st.concession.monthKey = mk; st.concession.monthYuan = 0; }
    st.concession.monthYuan = membR2(st.concession.monthYuan + concession);
    st.concession.totalYuan = membR2(st.concession.totalYuan + concession);
    st.concession.byTier[tier] = membR2((st.concession.byTier[tier] || 0) + concession);
  }
  return { realPaid: realPaid, giftPart: giftPart, pointsPart: pointsPart, concession: concession };
}
function membMonthKey(day) { var dt = membDateOf(day); return dt.getFullYear() + '-' + (dt.getMonth() + 1); }

/* ================= 储值三段账（稿 §5） ================= */
function membFlowTouch(st, day) {
  var f = st.stored.dayFlow;
  if (f.day !== day) st.stored.dayFlow = { day: day, chargedPrincipal: 0, chargedGift: 0, consumed: 0, refundPrincipal: 0, refundGiftVoid: 0 };
  return st.stored.dayFlow;
}
/* 红线校验（稿 §5.5，三条硬拦）：
 * ① 合并赠送率 > 20% 不可立项；② 储值余额 ÷ 近 12 月营收 > 40% 不可办
 * 充返（rev12m 无实账来源时此条不拦，立账后生效）；③ 覆盖倍数 < 0.8
 * 暂停新充值。返回 { ok, reason }，触线记 credit 风险信号一条。 */
function membStoredCampaignCheck(giftRate, opts) {
  opts = opts || {};
  var st = memberState();
  giftRate = +giftRate || 0;
  if (giftRate > MEMB_PARAMS.storedGiftCap + 1e-9) {
    membCreditSignal('充返赠送率超过两成，已拦下');
    return { ok: false, code: 'giftCap', reason: '赠得太多，充返送礼最多送到两成' };
  }
  if (!opts.consumeOnly) {
    var cover = membStoredCoverage();
    if (cover < MEMB_PARAMS.storedCoverMin) {
      membCreditSignal('现金盖不住储值余额，新充值已暂停');
      return { ok: false, code: 'coverage', reason: '手里的现金盖不住会员储值，先停一停新充值' };
    }
    if (typeof st.rev12mYuan === 'number' && st.rev12mYuan > 0 && st.stored.balance / st.rev12mYuan > MEMB_PARAMS.storedRevenueCap) {
      membCreditSignal('储值余额超过近一年营收四成，充返已拦下');
      return { ok: false, code: 'revenueCap', reason: '会员储值已经攒得太多，暂时不能再办充返' };
    }
  }
  return { ok: true };
}
/* 充值：现金只进本金（走 money.earn），负债 += 本金 + 赠额（稿 §5.4）。
 * 单卡限额：本次充值视为一张记名卡入账，卡面 = 本金 + 赠额 > ¥5,000 拦。
 * v2.19 批量口径：opts.batchCards = 本次汇总的卡张数（充值日活动多人
 * 同档充值汇总一笔入账），限额按每张卡面算、发卡数按张数记；不传时
 * 与旧行为完全一致（一笔一张）。 */
function membStoredCharge(yuan, giftYuan, opts) {
  opts = opts || {};
  yuan = membR2(yuan); giftYuan = membR2(giftYuan || 0);
  if (!(yuan > 0) || giftYuan < 0) return { ok: false, reason: '充值金额不对' };
  var st = memberState();
  var batchCards = Math.max(1, Math.floor(+opts.batchCards || 1));
  var perCard = (yuan + giftYuan) / batchCards;
  if (perCard > MEMB_PARAMS.cardLimit) {
    membCreditSignal('单张记名卡超过 ¥5,000 上限，已拦下');
    return { ok: false, code: 'cardLimit', reason: '单张记名卡最多存 ¥5,000' };
  }
  var chk = membStoredCampaignCheck(yuan > 0 ? giftYuan / yuan : 0, opts);
  if (!chk.ok) return chk;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      var okEarn = GAME.mut.money.earn(yuan, '会员储值充值本金');
      if (okEarn === false) return { ok: false, reason: '现金入账没成' };
    }
  } catch (e) {}
  st.stored.principal = membR2(st.stored.principal + yuan);
  st.stored.gift = membR2(st.stored.gift + giftYuan);
  st.stored.balance = membR2(st.stored.balance + yuan + giftYuan);
  st.stored.cards += batchCards;
  st.stored.maxCard = Math.max(st.stored.maxCard, membR2(perCard));
  var f = membFlowTouch(st, membDay());
  f.chargedPrincipal = membR2(f.chargedPrincipal + yuan);
  f.chargedGift = membR2(f.chargedGift + giftYuan);
  st.stored.flowTotal.chargedPrincipal = membR2(st.stored.flowTotal.chargedPrincipal + yuan);
  st.stored.flowTotal.chargedGift = membR2(st.stored.flowTotal.chargedGift + giftYuan);
  membLog(st, '储值充值', '会员充值 ' + membMoney(yuan) + (giftYuan > 0 ? '，送 ' + membMoney(giftYuan) : ''));
  membSyncCustomers(st);
  return { ok: true, balance: st.stored.balance };
}
/* 本金占比：本金池（接管后新本金 + 估算余额——估算部分构成不可考，按
 * 先进先出口径视同本金池管理，报表单独披露估算剩余，稿 §5.1 / §5.4） */
function membPrincipalShare(st) {
  var bal = st.stored.balance;
  if (!(bal > 0)) return 1;
  return Math.min(1, Math.max(0, (st.stored.principal + st.stored.seedEstimated) / bal));
}
/* 消费转收入：负债 − 消费额；收入 = 消费额 × 本金占比；赠额分摊单列
 * 「赠额核销」不计现金收入（稿 §5.4）。耗减按先进先出：估算余额先耗，
 * 再按本金 / 赠额比例耗新账。现金已在门店结算时入账，本函数只动台账。 */
function membStoredConsume(yuan, dayOpt) { /* dayOpt：日结推导补跑时流水落消费那天，不传按今天 */
  yuan = membR2(yuan);
  if (!(yuan > 0)) return { ok: false, reason: '消费金额不对' };
  var st = memberState();
  yuan = Math.min(yuan, st.stored.balance);
  if (!(yuan > 0)) return { ok: false, reason: '储值余额不足' };
  var share = membPrincipalShare(st);
  var revenue = membR2(yuan * share);
  var giftOff = membR2(yuan - revenue);
  var seedOut = Math.min(st.stored.seedEstimated, yuan);
  var rest = yuan - seedOut;
  var newPool = st.stored.principal + st.stored.gift;
  var prinOut = newPool > 0 ? membR2(rest * (st.stored.principal / newPool)) : 0;
  var giftOut = membR2(rest - prinOut);
  st.stored.seedEstimated = membR2(st.stored.seedEstimated - seedOut);
  st.stored.principal = membR2(st.stored.principal - prinOut);
  st.stored.gift = membR2(st.stored.gift - giftOut);
  st.stored.balance = membR2(st.stored.balance - yuan);
  if (st.stored.balance - (st.stored.seedEstimated + st.stored.principal + st.stored.gift) !== 0) {
    st.stored.balance = membR2(st.stored.seedEstimated + st.stored.principal + st.stored.gift); // 分位残差归正，恒等优先
  }
  var f = membFlowTouch(st, (typeof dayOpt === 'number') ? dayOpt : membDay());
  f.consumed = membR2(f.consumed + yuan);
  st.stored.flowTotal.consumed = membR2(st.stored.flowTotal.consumed + yuan);
  st.stored.flowTotal.consumedRevenue = membR2(st.stored.flowTotal.consumedRevenue + revenue);
  st.stored.flowTotal.giftWrittenOff = membR2(st.stored.flowTotal.giftWrittenOff + giftOff);
  membSyncCustomers(st);
  return { ok: true, consumed: yuan, revenue: revenue, giftWrittenOff: giftOff };
}
/* 退款：本金退、赠额废（稿 §5.3）。入参 yuan = 要退的本金；对应赠额按
 * 当前赠额 / 本金池比例注销。负债即时减少（本金 + 注销赠额），现金在
 * 5 个游戏日后经 money.spend 真出账（pendingRefunds，dayTick 到期处理）。 */
function membStoredRefund(yuan) {
  yuan = membR2(yuan);
  if (!(yuan > 0)) return { ok: false, reason: '退款金额不对' };
  var st = memberState();
  var prinPool = st.stored.principal + st.stored.seedEstimated;
  if (yuan > prinPool) return { ok: false, reason: '能退的本金没这么多' };
  var giftVoid = prinPool > 0 ? membR2(yuan * (st.stored.gift / prinPool)) : 0;
  giftVoid = Math.min(giftVoid, st.stored.gift);
  /* 耗减按先进先出：估算先耗 */
  var seedOut = Math.min(st.stored.seedEstimated, yuan);
  st.stored.seedEstimated = membR2(st.stored.seedEstimated - seedOut);
  st.stored.principal = membR2(st.stored.principal - (yuan - seedOut));
  st.stored.gift = membR2(st.stored.gift - giftVoid);
  st.stored.balance = membR2(st.stored.seedEstimated + st.stored.principal + st.stored.gift);
  st.stored.pendingRefunds.push({ dueDay: membDay() + MEMB_PARAMS.refundDays, principal: yuan, giftVoid: giftVoid });
  var f = membFlowTouch(st, membDay());
  f.refundPrincipal = membR2(f.refundPrincipal + yuan);
  f.refundGiftVoid = membR2(f.refundGiftVoid + giftVoid);
  st.stored.flowTotal.refundPrincipal = membR2(st.stored.flowTotal.refundPrincipal + yuan);
  st.stored.flowTotal.refundGiftVoid = membR2(st.stored.flowTotal.refundGiftVoid + giftVoid);
  membLog(st, '储值退款', '有会员退卡，本金 ' + membMoney(yuan) + ' 将在 5 天内到账' + (giftVoid > 0 ? '，赠送的 ' + membMoney(giftVoid) + ' 一并作废' : ''));
  membSyncCustomers(st);
  return { ok: true, principal: yuan, giftVoid: giftVoid, dueDay: membDay() + MEMB_PARAMS.refundDays };
}
function membProcessRefunds(st, day) {
  var keep = [], n = 0;
  st.stored.pendingRefunds.forEach(function (r) {
    if (r.dueDay <= day) {
      try {
        if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
          GAME.mut.money.spend(r.principal, '会员退卡退款', { fromStoredPool: true });
        }
      } catch (e) {}
      n++;
    } else keep.push(r);
  });
  st.stored.pendingRefunds = keep;
  return n;
}
/* 近 12 月营收回填口：finance 快照 / SIM 年营收有实账后由集成侧回填，
 * 红线②在此之前不拦（rev12mYuan = null）。 */
function membSetRev12m(yuan) {
  var st = memberState();
  st.rev12mYuan = (typeof yuan === 'number' && yuan > 0) ? yuan : null;
  return st.rev12mYuan;
}

/* ================= 日结（稿 §10-2，订阅 GAME time 按天幂等） ================= */
/* 按当日全网营收推导会员消费：渗透率 45% 种子口径 × 客层构成 × 等级构成。
 * 营收来源只读 SIM.lastSettle（宿主已结算数）；无结算数时当日推导为 0，
 * 本模块缺省不改变任何存量数字（稿 §10 对账④）。 */
function membDeriveDaySpend(st, day) {
  var rev = 0;
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && SIM.lastSettle.day === day - 1 && typeof SIM.lastSettle.rev === 'number') rev = SIM.lastSettle.rev;
  } catch (e) { rev = 0; }
  if (!(rev > 0)) return 0;
  var memberSpend = rev * MEMB_PARAMS.salesShareSeed;
  var concessionBefore = st.concession.totalYuan;
  MEMB_SEGS.forEach(function (sg) {
    MEMB_TIERS.forEach(function (t) {
      var cell = membCell(st, sg, t);
      if (st.total <= 0 || cell.n <= 0) return;
      var spend = memberSpend * (cell.n / st.total);
      if (!(spend > 0)) return;
      membSettleSpend(sg, t, membR2(spend), { day: day }); // 新发积分批次日落在消费那天，作废日才对得上
    });
  });
  /* 会员消费中经储值支付的部分：只动储值台账转收入，不动现金（现金已随
   * 门店结算入账），占比口径集中在 MEMB_PARAMS.storedPayShareSeed。 */
  if (memberSpend > 0 && st.stored.balance > 0) membStoredConsume(membR2(memberSpend * MEMB_PARAMS.storedPayShareSeed), day);
  st.concession.lastDayYuan = membR2(st.concession.totalYuan - concessionBefore);
  return memberSpend;
}
function memberDayTick(day) {
  var st = memberState();
  if (typeof day !== 'number' || !isFinite(day)) day = membDay();
  day = Math.floor(day);
  if (st._day === day) { _membMaybeClean(st, false, day); return st; }
  _membMaybeClean(st, true, day); // 日结前强制清洗，坏记录不冻结推进（v2.81 A7/B2）
  /* 逐日补跑：快进多日时按天循环，与单步推进结果一致（稿 §10-2） */
  var from = (st._day >= 0 && st._day < day) ? st._day + 1 : day;
  for (var d = from; d <= day; d++) {
    membFlowTouch(st, d);
    membDeriveDaySpend(st, d);
    membPointsExpire(d); // 按补跑的这一天作废，快进与逐日一致（v2.79）
    membProcessRefunds(st, d);
    membEvalTiers(st, d);
    membSleepDayTick(st, d);   // v2.23：沉睡池逐日演化 + 召回窗口到期结算 + 店群凉热
    membChurnCalDayTick(st, d); // v2.24：预警池演化/建单/工单到期 + 节日活动结算
    membSeatDayTick(st, d);    // v2.25：高峰留座逐日结账（只算留了位的店）
    membExclusiveDishDayTick(st, d); // v2.26：专属菜放满一周落一笔口碑
    membTastingDayTick(st, d);       // v2.27：试吃出反馈 / 分层试卖到期全员上市（只认已结完账的日子）
    membDeepDayTick(st, d);          // v2.44：会员日结算 / 分等级招呼 / 群日常 / 认真请老会员到期复盘
    membPointsDueDayTick(st, d);     // v2.78：提醒回来用分与再来一趟的到期结算
    membLayerDayTick(st, d);         // v3.10：唤醒/生日礼/升级礼到期核销结算 + 新客账过期
    st._day = d;
  }
  membSyncCustomers(st);
  return st;
}

/* ================= 对账自检（稿 §10 四条中的台账三条，关域回归在自检脚本） ================= */
function membReconcile() {
  var st = memberState();
  var out = { ok: true, checks: [] };
  function chk(name, cond, detail) { out.checks.push({ name: name, ok: !!cond, detail: detail || '' }); if (!cond) out.ok = false; }
  /* ① 让利对账：累计让利 = 各级让利之和（分位恒等） */
  var tierSum = membR2(MEMB_TIERS.reduce(function (n, t) { return n + (st.concession.byTier[t] || 0); }, 0));
  chk('会员让利按等级拆分合计 = 累计让利', tierSum === membR2(st.concession.totalYuan), tierSum + ' vs ' + st.concession.totalYuan);
  /* ② 储值两式：余额恒等（余额 = 估算剩余 + 本金 + 赠额）＋ 日增减式
   * （当日余额增减 = 当日充值 − 当日消费转出 − 当日退款负债减少）由
   * dayFlow 与 flowTotal 累计交叉验证 */
  var parts = membR2(st.stored.seedEstimated + st.stored.principal + st.stored.gift);
  chk('储值余额 = 估算剩余 + 本金 + 赠额', parts === membR2(st.stored.balance), parts + ' vs ' + st.stored.balance);
  var ft = st.stored.flowTotal;
  var seed0 = (typeof st._seedStored === 'number') ? st._seedStored : 0; /* 接管种子基线 */
  var expectBal = membR2(seed0 + ft.chargedPrincipal + ft.chargedGift - ft.consumed - ft.refundPrincipal - ft.refundGiftVoid);
  chk('储值余额 = 种子 + 充值 − 消费 − 退款（退款负债在申请时即扣，现金 5 日后出账）', expectBal === membR2(st.stored.balance), expectBal + ' vs ' + st.stored.balance);
  var revGift = membR2(ft.consumedRevenue + ft.giftWrittenOff);
  chk('储值消费 = 转收入 + 赠额核销', revGift === membR2(ft.consumed), revGift + ' vs ' + ft.consumed);
  /* ③ 积分台账：期末未用 = 发放 − 核销 − 过期；负债 = 未用 ÷ 100 */
  var outstanding = membPointsOutstanding(st);
  var lotsLeft = (Array.isArray(st.pointsLots) ? st.pointsLots : []).reduce(function (n, l) {
    return n + ((_membIsObj(l) && typeof l.left === 'number' && isFinite(l.left)) ? l.left : 0);
  }, 0);
  chk('积分未用 = 发放 − 核销 − 过期 = 批次余量合计', outstanding === lotsLeft, outstanding + ' vs ' + lotsLeft);
  chk('积分负债 = 未用积分 ÷ 100', membR2(outstanding / MEMB_PARAMS.pointsPerYuanValue) === membR2(st.points.liabilityYuan), st.points.liabilityYuan + '');
  /* 等级人数恒等 */
  var tierSumN = MEMB_TIERS.reduce(function (n, t) { return n + (st.byTier[t] || 0); }, 0);
  chk('四级人数合计 = 会员总数', tierSumN === st.total, tierSumN + ' vs ' + st.total);
  /* v2.44 会员深化四本账：总账 = 分等级招呼 + 会员群 + 会员日 +
   * 认真请老会员四处之和，净现金 = 多花的钱 − 运营 − 券 − 食材
   * （多打折的让利只记让利账，不进现金式，免得重复扣）。 */
  var dp = st.deep, dt2 = dp.totals;
  ['spend', 'cost', 'coupon', 'food', 'concession'].forEach(function (k) {
    var sum = dp.auto.totals[k] + dp.groups.totals[k] + dp.memberDay.totals[k] + dp.winback.totals[k];
    chk('会员深化' + k + '总账 = 四处之和', Math.abs(sum - dt2[k]) < 0.01, sum + ' vs ' + dt2[k]);
  });
  chk('会员深化净现金 = 消费 − 运营 − 券 − 食材',
    Math.abs((dt2.spend - dt2.cost - dt2.coupon - dt2.food) - dt2.netCash) < 0.01, dt2.netCash + '');
  /* v3.10 分层四层合计 = 在册总数；礼券账净现金恒等、发出的券
   * 不少于已核销 + 已作废（差额是还在有效期里的）。 */
  var lv = membLayerView();
  var layerSum = lv.layers.reduce(function (n, l) { return n + l.people; }, 0);
  chk('会员分层四层合计 = 会员总数', layerSum === st.total, layerSum + ' vs ' + st.total);
  var lt = st.layer.totals;
  chk('唤醒礼券净现金 = 消费 − 招呼 − 券 − 食材',
    Math.abs((lt.spend - lt.cost - lt.coupon - lt.food) - lt.netCash) < 0.01, lt.netCash + '');
  chk('发出的券 ≥ 已核销 + 已作废', lt.issued >= lt.redeemed + lt.expiredCoupons,
    lt.issued + ' vs ' + (lt.redeemed + lt.expiredCoupons));
  return out;
}

/* ================= v2.19 会员运营台：四个可办的动词 =================
 * 入会活动 / 储值充值日 / 积分兑换周 / 处理退卡退款。此前这四件事只有
 * 账、没有入口；现在老板能在会员运营页亲手办，账仍走既有真函数：
 * 现金只走 GAME.mut.money，入会走 membEnroll，充值走
 * membStoredCampaignCheck + membStoredCharge，积分走 membPointsRedeem，
 * 退卡走 membStoredRefund（5 日到账与备付口径不绕过）。
 * 人数与金额一律确定性口径：挂现有会员总数 / 客层构成 / 积分未用 /
 * 本金池推导，不掷骰子；同状态同结果，确认框里写的就是办成的。
 * membOpPlan 只读算账（渲染与确认共用一份数）；membOpPreview 只读
 * 预检（不调用会记风险信号的校验，免得看一眼就留痕）；membOpRun
 * 才真办，冷却与办理次数记进 st.ops 随存档走。 */
var MEMB_OPS = {
  enroll: { name: '入会活动', btn: '办一期入会活动', cooldown: function () { return MEMB_PARAMS.opsEnrollCooldownDays; } },
  stored: { name: '储值充值日', btn: '办储值充值日', cooldown: function () { return MEMB_PARAMS.opsStoredCooldownDays; } },
  points: { name: '积分兑换周', btn: '办积分兑换周', cooldown: function () { return MEMB_PARAMS.opsPointsCooldownDays; } },
  refund: { name: '退卡退款', btn: '处理退卡退款', cooldown: function () { return MEMB_PARAMS.opsRefundCooldownDays; } },
};
function membOpsSeed() {
  return {
    enrollLastDay: -10000, enrollRuns: 0,
    storedLastDay: -10000, storedRuns: 0,
    pointsLastDay: -10000, pointsRuns: 0,
    refundLastDay: -10000, refundRuns: 0,
  };
}
function membOpCooldownLeft(kind) {
  var st = memberState();
  var cd = MEMB_OPS[kind].cooldown();
  var left = cd - (membDay() - st.ops[kind + 'LastDay']);
  return left > 0 ? left : 0;
}
function membOpPlan(kind) {
  var st = memberState();
  var P = MEMB_PARAMS;
  if (kind === 'enroll') {
    /* 新会员按现有客层构成拆，余数归上班族（与种子拆分同口径） */
    var bySeg = {}, assigned = 0;
    MEMB_SEGS.forEach(function (sg) { bySeg[sg] = Math.round(P.opsEnrollMembers * (st.bySeg[sg] || 0)); assigned += bySeg[sg]; });
    bySeg.office += (P.opsEnrollMembers - assigned);
    return { kind: kind, cost: P.opsEnrollCost, members: P.opsEnrollMembers, bySeg: bySeg };
  }
  if (kind === 'stored') {
    var people = Math.max(1, Math.floor(st.total * P.opsStoredJoinRate));
    return {
      kind: kind, people: people, payEach: P.opsStoredPay, giftEach: P.opsStoredGift,
      principal: people * P.opsStoredPay, gift: people * P.opsStoredGift,
      giftRate: P.opsStoredGift / P.opsStoredPay,
    };
  }
  if (kind === 'points') {
    var outstanding = membPointsOutstanding(st);
    var redeem = Math.floor(outstanding * P.opsPointsRedeemRate);
    return { kind: kind, outstanding: outstanding, redeem: redeem, valueYuan: membR2(redeem / P.pointsPerYuanValue) };
  }
  if (kind === 'refund') {
    var pool = membR2(st.stored.principal + st.stored.seedEstimated);
    var amount = Math.round(pool * P.opsRefundRate);
    amount = Math.max(P.opsRefundMin, Math.min(P.opsRefundMax, amount));
    amount = Math.min(amount, Math.floor(pool));
    return { kind: kind, pool: pool, amount: amount };
  }
  return null;
}
/* 只读预检：冷却 / 现金 / 红线镜像。红线三条与 membStoredCampaignCheck
 * 同口径只读复述，真正办时仍由既有校验把关并留痕。 */
function membOpPreview(kind) {
  if (!MEMB_OPS[kind]) return { ok: false, reason: '没这件事' };
  var st = memberState();
  var plan = membOpPlan(kind);
  var left = membOpCooldownLeft(kind);
  if (left > 0) {
    return { ok: false, plan: plan, cooldownLeft: left, reason: '上一期' + MEMB_OPS[kind].name + '刚办过，歇 ' + left + ' 天再办，免得会员看腻了' };
  }
  if (kind === 'enroll' && membCash() < plan.cost) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，办一期入会活动要 ' + membMoney(plan.cost) + '，先等现金回上来' };
  }
  if (kind === 'stored') {
    if (plan.giftRate > MEMB_PARAMS.storedGiftCap + 1e-9) return { ok: false, plan: plan, reason: '赠得太多，充返送礼最多送到两成' };
    if (membStoredCoverage() < MEMB_PARAMS.storedCoverMin) {
      return { ok: false, plan: plan, reason: '手里的现金盖不住会员储值，先停一停新充值，等会员慢慢花掉或现金回上来再办' };
    }
    if (typeof st.rev12mYuan === 'number' && st.rev12mYuan > 0 && st.stored.balance / st.rev12mYuan > MEMB_PARAMS.storedRevenueCap) {
      return { ok: false, plan: plan, reason: '会员储值已经攒得太多，暂时不能再办充返' };
    }
  }
  if (kind === 'points' && plan.outstanding < MEMB_PARAMS.opsPointsMinOutstanding) {
    return { ok: false, plan: plan, reason: '会员攒着的积分还太少（' + plan.outstanding.toLocaleString() + ' 分），等大家多攒一阵再办兑换周' };
  }
  if (kind === 'refund' && !(plan.amount > 0)) {
    return { ok: false, plan: plan, reason: '卡里已经没有能退的本金了' };
  }
  return { ok: true, plan: plan };
}
function membOpDone(st, kind) {
  st.ops[kind + 'LastDay'] = membDay();
  st.ops[kind + 'Runs'] += 1;
}
function membOpRun(kind) {
  var pre = membOpPreview(kind);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  if (kind === 'enroll') {
    var paid = false;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
        paid = GAME.mut.money.spend(plan.cost, '会员入会活动');
      }
    } catch (e) { paid = false; }
    if (!paid) return { ok: false, plan: plan, reason: '现金没付出去，活动先不办了' };
    MEMB_SEGS.forEach(function (sg) { if (plan.bySeg[sg] > 0) membEnroll(plan.bySeg[sg], sg, 'normal'); });
    membOpDone(st, kind);
    var segTxt = MEMB_SEGS.filter(function (sg) { return plan.bySeg[sg] > 0; })
      .map(function (sg) { return MEMB_SEG_NAMES[sg] + ' ' + plan.bySeg[sg].toLocaleString() + ' 人'; }).join('、');
    membLog(st, '入会活动', '办了一期入会活动，花了 ' + membMoney(plan.cost) + '，新来 ' + plan.members.toLocaleString() + ' 位注册会员（' + segTxt + '）');
    return { ok: true, plan: plan, note: '新来 ' + plan.members.toLocaleString() + ' 位注册会员，会员总数到了 ' + st.total.toLocaleString() + ' 人' };
  }
  if (kind === 'stored') {
    var chk = membStoredCampaignCheck(plan.giftRate, {});
    if (!chk.ok) return { ok: false, plan: plan, reason: chk.reason };
    var ch = membStoredCharge(plan.principal, plan.gift, { batchCards: plan.people });
    if (!ch.ok) return { ok: false, plan: plan, reason: ch.reason };
    membOpDone(st, kind);
    membLog(st, '储值充值日', '办了储值充值日，充 ' + membMoney(plan.payEach) + ' 送 ' + membMoney(plan.giftEach) + '，' + plan.people.toLocaleString() + ' 位会员来充，公司收进现金 ' + membMoney(plan.principal) + '，卡里多欠会员 ' + membMoney(plan.principal + plan.gift));
    return { ok: true, plan: plan, note: plan.people.toLocaleString() + ' 位会员充了卡，收进现金 ' + membMoney(plan.principal) + '，会员卡里还没花的钱到了 ' + membMoney(st.stored.balance) };
  }
  if (kind === 'points') {
    var rd = membPointsRedeem(plan.redeem, { kind: 'dish' }); // 换菜换券，不受一单抵两成的限
    if (!rd.ok) return { ok: false, plan: plan, reason: rd.reason };
    /* 让利成本记既有让利账（收入抵减口径）：本月 / 累计 / 按等级人口拆，
     * 分位余数归注册会员，保证各级之和 = 本次让利（对账恒等不破）。 */
    var mk = membMonthKey(membDay());
    if (st.concession.monthKey !== mk) { st.concession.monthKey = mk; st.concession.monthYuan = 0; }
    st.concession.monthYuan = membR2(st.concession.monthYuan + rd.valueYuan);
    st.concession.totalYuan = membR2(st.concession.totalYuan + rd.valueYuan);
    var splitLeft = rd.valueYuan;
    MEMB_TIERS.slice(1).forEach(function (t) {
      var share = st.total > 0 ? membR2(rd.valueYuan * ((st.byTier[t] || 0) / st.total)) : 0;
      st.concession.byTier[t] = membR2((st.concession.byTier[t] || 0) + share);
      splitLeft = membR2(splitLeft - share);
    });
    st.concession.byTier.normal = membR2((st.concession.byTier.normal || 0) + splitLeft);
    membOpDone(st, kind);
    membLog(st, '积分兑换周', '办了积分兑换周，会员用掉 ' + plan.redeem.toLocaleString() + ' 积分换菜换券，让利 ' + membMoney(rd.valueYuan) + '，还欠会员的积分账少了这么多');
    return { ok: true, plan: plan, note: '会员用掉 ' + plan.redeem.toLocaleString() + ' 积分，让利 ' + membMoney(rd.valueYuan) + '，还欠着会员 ' + membMoney(st.points.liabilityYuan) + ' 的积分' };
  }
  if (kind === 'refund') {
    var rf = membStoredRefund(plan.amount); // 本金退、赠额废、5 日到账、备付口径全走既有路
    if (!rf.ok) return { ok: false, plan: plan, reason: rf.reason };
    membOpDone(st, kind);
    return { ok: true, plan: plan, note: '退卡办好了，本金 ' + membMoney(rf.principal) + ' 将在 5 天内到账' + (rf.giftVoid > 0 ? '，送的 ' + membMoney(rf.giftVoid) + ' 一并作废' : '') };
  }
  return { ok: false, reason: '没这件事' };
}
/* 确认框文案：金额与后果写清，数与 membOpPlan 同一份 */
function membOpConfirmText(kind) {
  var plan = membOpPlan(kind);
  if (!plan) return '';
  if (kind === 'enroll') return '办一期入会活动？\n各店门口和商圈里招新，要花 ' + membMoney(plan.cost) + ' 现金，预计新来约 ' + plan.members.toLocaleString() + ' 位注册会员。\n办完要歇 ' + MEMB_PARAMS.opsEnrollCooldownDays + ' 天才能再办下一期。';
  if (kind === 'stored') return '办储值充值日？\n充 ' + membMoney(plan.payEach) + ' 送 ' + membMoney(plan.giftEach) + '，预计约 ' + plan.people.toLocaleString() + ' 位会员来充。\n公司先收进现金 ' + membMoney(plan.principal) + '，但会员卡里会多欠 ' + membMoney(plan.principal + plan.gift) + '，以后他们来吃饭花掉、或退卡时都要认。\n办完要歇 ' + MEMB_PARAMS.opsStoredCooldownDays + ' 天才能再办。';
  if (kind === 'points') return '办积分兑换周？\n让会员拿攒着的积分换菜换券，预计用掉 ' + plan.redeem.toLocaleString() + ' 分，等于让利 ' + membMoney(plan.valueYuan) + '。\n还欠会员的积分账会同额减少。办完要歇 ' + MEMB_PARAMS.opsPointsCooldownDays + ' 天才能再办。';
  if (kind === 'refund') return '处理退卡退款？\n把这阵子申请退卡的会员办了：退本金 ' + membMoney(plan.amount) + '，当初送的部分一并作废。\n钱在 5 天内从公司现金里出账到会员手里。';
  return '';
}

/* ================= v2.23 沉睡召回 =================
 * 沉睡池逐日演化（日结调用）：活跃会员按等级日率沉下去（新沉睡的人
 * 记 90 天，与池里老人按人头加权平均睡了多久）；沉睡的人每日约
 * 九十分之一睡满 180 天转流失。回来的人在召回结算时离开池子。
 * 人数确定性推导、不掷骰子，同状态同结果。 */
function membSleepDayTick(st, day) {
  var P = MEMB_PARAMS;
  st.sleep.forEach(function (b) {
    var cell = membCell(st, b.seg, b.tier);
    var active = Math.max(0, cell.n - b.count - b.lost);
    var inflow = Math.round(active * (P.sleepInflowRate[b.tier] || 0));
    var toLost = Math.round(b.count / (P.lostDays - P.sleepDays));
    toLost = Math.min(toLost, b.count);
    var stay = b.count - toLost;
    var days = Math.min(P.lostDays, (b.sleepDays || P.sleepDays) + 1);
    b.sleepDays = (stay + inflow) > 0
      ? Math.round(((stay * days + inflow * P.sleepDays) / (stay + inflow)) * 10) / 10
      : P.sleepDays;
    b.count = stay + inflow;
    b.lost += toLost;
  });
  /* 召回窗口走完的自动结算（快进多日也逐日对齐） */
  st.recallCampaigns.forEach(function (c) {
    if (c.state === 'open' && day >= c.settleDay) membRecallSettleCampaign(st, c, day);
  });
  /* 店群没人张罗会慢慢凉下来 */
  for (var k in st.communityGroups) {
    var g = st.communityGroups[k];
    if (typeof g.activity === 'number') {
      g.activity = Math.max(P.groupActivityFloor, Math.round((g.activity - P.groupActivityDecayPerDay) * 100) / 100);
    }
  }
  return st;
}
var MEMB_RECALL_SCOPES = {
  gold:   { name: '金卡和黑金老会员', tiers: ['black', 'gold'] },
  silver: { name: '银卡以上的老会员', tiers: ['black', 'gold', 'silver'] },
  all:    { name: '久没来的老会员', tiers: ['black', 'gold', 'silver', 'normal'] },
};
function membRecallBatchRate(b) {
  var P = MEMB_PARAMS;
  var sleepFactor = Math.max(0.45, Math.min(1, 1 - ((b.sleepDays || P.sleepDays) - P.sleepDays) / 240));
  var decay = Math.pow(P.recallDecay, b.recalls || 0);
  return (P.recallBaseRate[b.tier] || 0.05) * sleepFactor * decay;
}
/* 只读算账：这一期找谁、找多少人、花多少钱、预计回来多少人花多少。
 * scope 为 gold/silver/all；也可传单个沉睡批次 id（seg|tier）只找那一批。
 * 选人顺序：等级高的先找，同等级睡得短的先找；45 天内刚找过的批次
 * 跳过（同一批人短期内不反复打扰）；一期最多找 recallCap 人。 */
function membRecallPlan(scope) {
  var st = memberState();
  var P = MEMB_PARAMS;
  var day = membDay();
  var tiers = null, onlyBatch = null, scopeName = '';
  if (MEMB_RECALL_SCOPES[scope]) { tiers = MEMB_RECALL_SCOPES[scope].tiers; scopeName = MEMB_RECALL_SCOPES[scope].name; }
  else {
    var hit = st.sleep.filter(function (b) { return b.id === scope; })[0];
    if (!hit) return null;
    onlyBatch = hit; tiers = [hit.tier];
    scopeName = MEMB_SEG_NAMES[hit.seg] + '里的' + MEMB_TIER_NAMES[hit.tier];
  }
  var locked = 0, lockedLeft = 0;
  var cands = st.sleep.filter(function (b) {
    if (tiers.indexOf(b.tier) < 0 || (onlyBatch && b.id !== onlyBatch.id) || !(b.count > 0)) return false;
    var left = P.recallBatchLockDays - (day - b.lastRecallDay);
    if (left > 0) { locked += b.count; lockedLeft = Math.max(lockedLeft, left); return false; }
    return true;
  }).sort(function (a, b2) {
    var ta = MEMB_TIERS.indexOf(a.tier), tb = MEMB_TIERS.indexOf(b2.tier);
    if (ta !== tb) return tb - ta;
    return (a.sleepDays || 0) - (b2.sleepDays || 0);
  });
  var rows = [], capLeft = P.recallCap;
  cands.forEach(function (b) {
    if (capLeft <= 0) return;
    var targeted = Math.min(b.count, capLeft);
    capLeft -= targeted;
    var rate = membRecallBatchRate(b);
    var returned = Math.floor(targeted * rate);
    rows.push({
      batchId: b.id, seg: b.seg, tier: b.tier, targeted: targeted,
      rate: Math.round(rate * 10000) / 10000, returned: returned,
      couponEach: P.recallCoupon[b.tier] || 10,
      coupon: returned * (P.recallCoupon[b.tier] || 10),
      spend: returned * (P.recallTicket[b.tier] || 42),
    });
  });
  var targeted = rows.reduce(function (n, r) { return n + r.targeted; }, 0);
  var returned = rows.reduce(function (n, r) { return n + r.returned; }, 0);
  var coupon = rows.reduce(function (n, r) { return n + r.coupon; }, 0);
  var spend = rows.reduce(function (n, r) { return n + r.spend; }, 0);
  var touch = Math.round(targeted * P.recallTouchCost);
  return {
    scope: scope, scopeName: scopeName, rows: rows,
    targeted: targeted, returned: returned, coupon: coupon, spend: spend,
    touch: touch, upfront: touch + coupon,
    food: Math.round(spend * P.foodCostRate),
    windowDays: P.recallWindowDays, locked: locked, lockedLeft: lockedLeft,
  };
}
function membRecallCooldownLeft() {
  var st = memberState();
  var left = MEMB_PARAMS.recallCooldownDays - (membDay() - st.recall.lastDay);
  return left > 0 ? left : 0;
}
/* 只读预检：冷却 / 没人可找 / 现金 */
function membRecallPreview(scope) {
  var plan = membRecallPlan(scope);
  if (!plan) return { ok: false, reason: '没这批老会员' };
  var left = membRecallCooldownLeft();
  if (left > 0) return { ok: false, plan: plan, cooldownLeft: left, reason: '上一期刚找过老会员，歇 ' + left + ' 天再找，免得人家嫌烦' };
  if (!(plan.targeted > 0)) {
    if (plan.locked > 0) return { ok: false, plan: plan, reason: '这批老会员刚被找过，歇 ' + plan.lockedLeft + ' 天再找他们，先别反复打扰' };
    return { ok: false, plan: plan, reason: '眼下没有久没来的' + plan.scopeName + '，大家都还常来' };
  }
  if (membCash() < plan.upfront) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，找这一批老会员要先花 ' + membMoney(plan.upfront) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membRecallConfirmText(scope) {
  var plan = membRecallPlan(scope);
  if (!plan) return '';
  return '请' + plan.scopeName + '回来吃一顿？\n' +
    '这一期找 ' + plan.targeted.toLocaleString() + ' 位久没来的老会员，发回店券、店员挨个招呼，先花 ' + membMoney(plan.upfront) + ' 现金（招呼人的开销 ' + membMoney(plan.touch) + '，回店券只算真回来的人 ' + membMoney(plan.coupon) + '）。\n' +
    '预计 ' + plan.windowDays + ' 天里约 ' + plan.returned.toLocaleString() + ' 人回来，回来的人大约花 ' + membMoney(plan.spend) + '，食材约 ' + membMoney(plan.food) + '。\n' +
    '找过的人 45 天内不再打扰，下一期召回至少歇 ' + MEMB_PARAMS.recallCooldownDays + ' 天。';
}
/* 真办：先扣触达 + 券预提，记一期召回，窗口走完结算回店消费。
 * couponYuan 为旧签名保留位，券面按等级定（稿 §8.2），不接受外来改价。 */
function membRecallStart(scope, couponYuan) {
  var pre = membRecallPreview(scope);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  var paid = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      paid = GAME.mut.money.spend(plan.upfront, '请老会员回来（招呼与回店券）');
    }
  } catch (e) { paid = false; }
  if (!paid) return { ok: false, plan: plan, reason: '现金没付出去，这一期先不找了' };
  var day = membDay();
  plan.rows.forEach(function (r) {
    var b = st.sleep.filter(function (x) { return x.id === r.batchId; })[0];
    if (b) { b.lastRecallDay = day; b.recalls += 1; }
  });
  st.recall.seq += 1;
  var camp = {
    id: 'recall-' + st.recall.seq, scope: scope, scopeName: plan.scopeName,
    startDay: day, settleDay: day + plan.windowDays, state: 'open',
    targeted: plan.targeted, returned: plan.returned,
    touch: plan.touch, coupon: plan.coupon, spend: plan.spend, food: plan.food,
    rows: plan.rows,
  };
  st.recallCampaigns.push(camp);
  if (st.recallCampaigns.length > 24) st.recallCampaigns.splice(0, st.recallCampaigns.length - 24); /* v2.81 超长一次截断，不逐条 shift */
  st.recall.lastDay = day;
  st.recall.runs += 1;
  membLog(st, '请老会员回来', '找了 ' + plan.targeted.toLocaleString() + ' 位' + plan.scopeName + '，发了回店券，先花 ' + membMoney(plan.upfront) + '，等他们这 ' + plan.windowDays + ' 天回来');
  return {
    ok: true, plan: plan, campaignId: camp.id,
    note: '已经招呼了 ' + plan.targeted.toLocaleString() + ' 位老会员，预计 ' + plan.windowDays + ' 天里约 ' + plan.returned.toLocaleString() + ' 人回来',
  };
}
/* 结算一期：回来的人离开沉睡池，回店消费进现金、食材真出账，
 * 成长与积分按实付（扣掉券的部分）记进会员账。幂等：结过的不再结。 */
function membRecallSettleCampaign(st, camp, day) {
  if (!camp || camp.state !== 'open') return null;
  camp.state = 'settled';
  camp.settledDay = day;
  camp.rows.forEach(function (r) {
    var b = st.sleep.filter(function (x) { return x.id === r.batchId; })[0];
    if (b) {
      var back = Math.min(r.returned, b.count);
      b.count -= back;
      b.returnedTotal += back;
    }
    var realPaid = Math.max(0, r.spend - r.coupon); // 券抵掉的部分不攒成长、不发积分
    if (realPaid > 0) membSettleSpend(r.seg, r.tier, realPaid, { day: day }); // 批次日与让利月落结算日，快进不落终点
  });
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) {
      if (camp.spend > 0) GAME.mut.money.earn(camp.spend, '老会员回店消费');
      if (camp.food > 0) GAME.mut.money.spend(camp.food, '老会员回店食材');
    }
  } catch (e) {}
  st.recall.returnedTotal += camp.returned;
  st.recall.spendTotal += camp.spend;
  st.recall.couponTotal += camp.coupon;
  membLog(st, '老会员回来', '这一期找的' + camp.scopeName + '里，' + camp.returned.toLocaleString() + ' 人真回来了，一共花了 ' + membMoney(camp.spend) + '，人又热乎起来了', day);
  membSyncCustomers(st);
  return camp;
}
function membRecallSettle(campaignId) {
  var st = memberState();
  var day = membDay();
  if (!campaignId) {
    var due = st.recallCampaigns.filter(function (c) { return c.state === 'open' && day >= c.settleDay; });
    if (!due.length) return { ok: false, reason: '没有到期的召回，老会员还在路上' };
    due.forEach(function (c) { membRecallSettleCampaign(st, c, day); });
    return { ok: true, settled: due.length };
  }
  var camp = st.recallCampaigns.filter(function (c) { return c.id === campaignId; })[0];
  if (!camp) return { ok: false, reason: '没这一期召回' };
  if (camp.state !== 'open') return { ok: false, reason: '这一期已经结过了' };
  if (day < camp.settleDay) return { ok: false, reason: '回店券还没到期，老会员还有 ' + (camp.settleDay - day) + ' 天可以回来，先等等' };
  membRecallSettleCampaign(st, camp, day);
  return { ok: true, campaign: camp, note: camp.returned.toLocaleString() + ' 位老会员回来了，花了 ' + membMoney(camp.spend) };
}

/* ================= v2.23 店群运营 =================
 * 按城市分组：一城的门店共用一个店群阵地。群里有多少人按门店营收
 * 占比分会员总数再乘入群率推导（营收没数时按店数分）。三件事真花钱，
 * 后果进各店账（st.community[storeId]）与会员账，口碑只走
 * addImpulse 的 campaign 口（稿 §6.3），不新造来客路子。 */
function membStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    return list.filter(function (s) { return s && s.id != null; });
  } catch (e) { return []; }
}
function membStoreGroups() {
  var st = memberState();
  var stores = membStores();
  var byCity = {}, order = [];
  stores.forEach(function (s) {
    var city = s.city || '本地';
    if (!byCity[city]) { byCity[city] = []; order.push(city); }
    byCity[city].push(s);
  });
  var totalRev = stores.reduce(function (n, s) { return n + (s.revenue || 0); }, 0);
  return order.map(function (city) {
    var list = byCity[city];
    var rev = list.reduce(function (n, s) { return n + (s.revenue || 0); }, 0);
    var share = totalRev > 0 ? rev / totalRev : (stores.length ? list.length / stores.length : 0);
    var saved = st.communityGroups[city] || {};
    return {
      key: city, city: city, stores: list,
      members: Math.round(st.total * share * MEMB_PARAMS.groupJoinRate),
      activity: (typeof saved.activity === 'number') ? saved.activity : MEMB_PARAMS.groupActivitySeed,
      lastDay: (typeof saved.lastDay === 'number') ? saved.lastDay : -10000,
      runs: saved.runs || 0,
    };
  }).sort(function (a, b) { return b.stores.length - a.stores.length; });
}
function membGroupOf(storeIdOrCity) {
  var groups = membStoreGroups();
  for (var i = 0; i < groups.length; i++) {
    if (groups[i].key === storeIdOrCity) return groups[i];
    for (var j = 0; j < groups[i].stores.length; j++) {
      if (String(groups[i].stores[j].id) === String(storeIdOrCity)) return groups[i];
    }
  }
  return null;
}
function membCommunityPlan(storeIdOrCity, kind) {
  var def = MEMB_PARAMS.communityKinds[kind];
  if (!def) return null;
  var group = membGroupOf(storeIdOrCity);
  if (!group) return null;
  var st = memberState();
  var saved = st.communityGroups[group.key] || {};
  var day = membDay();
  var kindLast = (saved.kindLastDay && typeof saved.kindLastDay[kind] === 'number') ? saved.kindLastDay[kind] : -10000;
  var sinceLast = day - kindLast;
  var repeatFactor = sinceLast < 30 ? 0.7 : (sinceLast < 60 ? 0.85 : 1);
  var activityFactor = group.activity < MEMB_PARAMS.groupDead ? 0.5 : (0.6 + 0.4 * group.activity / 100);
  var factor = Math.round(activityFactor * repeatFactor * 10000) / 10000;
  var n = group.stores.length;
  var spend = Math.round(def.spendPerStore * n * factor);
  return {
    kind: kind, name: def.name, groupKey: group.key, city: group.city,
    storeIds: group.stores.map(function (s) { return s.id; }),
    storeNames: group.stores.map(function (s) { return s.name || ('门店' + s.id); }),
    storeCount: n, members: group.members, activity: group.activity,
    factor: factor, cost: def.costPerStore * n,
    enroll: Math.round(def.enrollPerStore * n * factor),
    spend: spend, food: Math.round(spend * MEMB_PARAMS.foodCostRate),
    concession: Math.round(def.concessionPerStore * n * factor),
    cooldownDays: def.cooldownDays,
    cooldownLeft: Math.max(0, def.cooldownDays - sinceLast),
  };
}
function membCommunityPreview(storeIdOrCity, kind) {
  if (!MEMB_PARAMS.communityKinds[kind]) return { ok: false, reason: '没这件事' };
  var plan = membCommunityPlan(storeIdOrCity, kind);
  if (!plan) return { ok: false, reason: '还没有门店，先开店再张罗店群' };
  if (plan.cooldownLeft > 0) {
    return { ok: false, plan: plan, cooldownLeft: plan.cooldownLeft, reason: plan.city + '店群刚办过' + plan.name + '，歇 ' + plan.cooldownLeft + ' 天再办，群里的人也需要缓一缓' };
  }
  if (membCash() < plan.cost) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，在' + plan.city + '办' + plan.name + '要 ' + membMoney(plan.cost) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membCommunityConfirmText(storeIdOrCity, kind) {
  var plan = membCommunityPlan(storeIdOrCity, kind);
  if (!plan) return '';
  var txt = '在' + plan.city + '店群办' + plan.name + '？\n' +
    '影响' + plan.city + '的 ' + plan.storeCount + ' 家店（' + plan.storeNames.join('、') + '），群里约 ' + plan.members.toLocaleString() + ' 位会员，要花 ' + membMoney(plan.cost) + ' 现金。\n' +
    '预计新来约 ' + plan.enroll.toLocaleString() + ' 位会员';
  if (plan.spend > 0) txt += '，群里的人回来吃饭约花 ' + membMoney(plan.spend) + '，食材约 ' + membMoney(plan.food);
  if (plan.concession > 0) txt += '，专享价让利约 ' + membMoney(plan.concession) + ' 记在会员让利账上';
  txt += '。\n办完要歇 ' + plan.cooldownDays + ' 天才能在' + plan.city + '再办' + plan.name + '。';
  return txt;
}
function membImpulse(storeId, seg, delta, lag, kind) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers && typeof GAME.mut.customers.addImpulse === 'function') {
      GAME.mut.customers.addImpulse(storeId, seg, Math.round(delta * 100) / 100, lag, kind || 'campaign');
    }
  } catch (e) {}
}
function membAddConcession(st, amount, dayOpt) {
  if (!(amount > 0)) return;
  var mk = membMonthKey((typeof dayOpt === 'number') ? dayOpt : membDay()); // 快进结算时让利记在结算那个月
  if (st.concession.monthKey !== mk) { st.concession.monthKey = mk; st.concession.monthYuan = 0; }
  st.concession.monthYuan = membR2(st.concession.monthYuan + amount);
  st.concession.totalYuan = membR2(st.concession.totalYuan + amount);
  var left = amount;
  MEMB_TIERS.slice(1).forEach(function (t) {
    var share = st.total > 0 ? membR2(amount * ((st.byTier[t] || 0) / st.total)) : 0;
    st.concession.byTier[t] = membR2((st.concession.byTier[t] || 0) + share);
    left = membR2(left - share);
  });
  st.concession.byTier.normal = membR2((st.concession.byTier.normal || 0) + left);
}
function membEnrollBySeg(st, n, dayOpt) {
  if (!(n > 0)) return;
  var assigned = 0, bySeg = {};
  MEMB_SEGS.forEach(function (sg) { bySeg[sg] = Math.round(n * (st.bySeg[sg] || 0)); assigned += bySeg[sg]; });
  bySeg.office += (n - assigned);
  MEMB_SEGS.forEach(function (sg) { if (bySeg[sg] > 0) membEnroll(bySeg[sg], sg, 'normal', dayOpt); });
}
function membCommunityAction(storeIdOrCity, kind) {
  var pre = membCommunityPreview(storeIdOrCity, kind);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  var def = MEMB_PARAMS.communityKinds[kind];
  var paid = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      paid = GAME.mut.money.spend(plan.cost, plan.city + '店群' + plan.name);
    }
  } catch (e) { paid = false; }
  if (!paid) return { ok: false, plan: plan, reason: '现金没付出去，这件事先不办了' };
  var day = membDay();
  /* 回店消费：现金进账、食材出账、成长积分按等级人口拆记 */
  if (plan.spend > 0) {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) {
        GAME.mut.money.earn(plan.spend, plan.city + '店群' + plan.name + '回店消费');
        if (plan.food > 0) GAME.mut.money.spend(plan.food, plan.city + '店群' + plan.name + '食材');
      }
    } catch (e) {}
    var seg = def.spendSeg || 'family';
    MEMB_TIERS.forEach(function (t) {
      var share = st.total > 0 ? Math.round(plan.spend * ((st.byTier[t] || 0) / st.total)) : 0;
      if (share > 0) membSettleSpend(seg, t, share, {});
    });
  }
  if (plan.concession > 0) membAddConcession(st, plan.concession);
  membEnrollBySeg(st, plan.enroll);
  /* 口碑与各店账 */
  var perStoreSpend = plan.storeCount ? Math.round(plan.spend / plan.storeCount) : 0;
  var perStoreCost = plan.storeCount ? Math.round(plan.cost / plan.storeCount) : 0;
  var perStoreMembers = plan.storeCount ? Math.round(plan.members / plan.storeCount) : 0;
  var group = membGroupOf(plan.groupKey);
  var newActivity = Math.min(100, Math.round((group.activity + def.activityGain) * 100) / 100);
  plan.storeIds.forEach(function (sid) {
    def.impulse.forEach(function (im) { membImpulse(sid, im.seg, im.delta * plan.factor, im.lag); });
    var rec = st.community[sid] || { members: 0, activity: MEMB_PARAMS.groupActivitySeed, lastActionDay: -10000, keeperEmpId: null, runs: 0, revYuan: 0, costYuan: 0 };
    rec.members = perStoreMembers;
    rec.activity = newActivity;
    rec.lastActionDay = day;
    rec.runs = (rec.runs || 0) + 1;
    rec.revYuan = (rec.revYuan || 0) + perStoreSpend;
    rec.costYuan = (rec.costYuan || 0) + perStoreCost;
    st.community[sid] = rec;
  });
  var saved = st.communityGroups[plan.groupKey] || { activity: MEMB_PARAMS.groupActivitySeed, lastDay: -10000, runs: 0, kindLastDay: {} };
  saved.activity = newActivity;
  saved.lastDay = day;
  saved.runs = (saved.runs || 0) + 1;
  if (!saved.kindLastDay) saved.kindLastDay = {};
  saved.kindLastDay[kind] = day;
  st.communityGroups[plan.groupKey] = saved;
  membLog(st, plan.city + '店群', '在' + plan.city + '的 ' + plan.storeCount + ' 家店群里办了' + plan.name + '，花了 ' + membMoney(plan.cost) +
    '，新来约 ' + plan.enroll.toLocaleString() + ' 位会员' + (plan.spend > 0 ? '，群里的人回来花了 ' + membMoney(plan.spend) : '') + '，群里热闹了些');
  membSyncCustomers(st);
  return {
    ok: true, plan: plan,
    note: plan.city + '店群办了' + plan.name + '，新来约 ' + plan.enroll.toLocaleString() + ' 位会员' +
      (plan.spend > 0 ? '，回来吃饭花了 ' + membMoney(plan.spend) : ''),
  };
}
/* ================= v2.24 流失预警工单 =================
 * 边界：30–89 天没来的银卡以上会员进预警池（快要不来的人），90 天起
 * 归 v2.23 沉睡召回，180 天起先不打扰，两边不重复找人。预警池逐日
 * 演化、每周扫一轮建回访工单；派单真花钱，7 天后结算：回来的人
 * 离开预警池并真消费，没回来的人进沉睡池。人数确定性推导。 */
function membActiveCount(st, seg, tier) {
  var cell = membCell(st, seg, tier);
  var b = st.sleep.filter(function (x) { return x.id === seg + '|' + tier; })[0];
  return Math.max(0, cell.n - (b ? (b.count || 0) + (b.lost || 0) : 0));
}
function membChurnPoolSeedCount(st, seg, tier) {
  return Math.round(membActiveCount(st, seg, tier) * (MEMB_PARAMS.sleepInflowRate[tier] || 0) * MEMB_PARAMS.churnWindowDays);
}
function membChurnCalEnsure(st) {
  if (!Array.isArray(st.churnWatch)) st.churnWatch = [];
  if (!Array.isArray(st.calendar)) st.calendar = [];
  /* 旧桩排期没有节日日期、没花过钱，作废处理，不冒充已排活动 */
  st.calendar.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    if ((typeof e.festDay !== 'number' || !isFinite(e.festDay)) && e.planState === '已排期') { e.planState = '已取消'; e.legacy = true; }
    if (typeof e.budget !== 'number' || !isFinite(e.budget) || e.budget < 0) e.budget = 0;
  });
  if (typeof st.calSeq !== 'number' || !isFinite(st.calSeq) || st.calSeq < 0) st.calSeq = st.calendar.length;
  var fresh = !st.churn || typeof st.churn !== 'object';
  if (fresh) {
    st.churn = {
      seq: 0, lastScanDay: -10000, dispatchDay: -10000, dispatchCount: 0,
      runs: 0, rescuedTotal: 0, lostTotal: 0, spendTotal: 0, pool: {},
    };
    MEMB_SEGS.forEach(function (sg) {
      MEMB_PARAMS.churnTiers.forEach(function (t) {
        st.churn.pool[sg + '|' + t] = {
          seg: sg, tier: t, count: membChurnPoolSeedCount(st, sg, t),
          attempts: 0, lastSettledDay: -10000,
        };
      });
    });
    membChurnScan(st, membDay()); // 开局盘点：已有快要不来的人先建单
  }
  ['seq', 'runs', 'rescuedTotal', 'lostTotal', 'spendTotal', 'dispatchCount'].forEach(function (k) {
    if (typeof st.churn[k] !== 'number' || !isFinite(st.churn[k]) || st.churn[k] < 0) st.churn[k] = 0;
  });
  ['lastScanDay', 'dispatchDay'].forEach(function (k) {
    if (typeof st.churn[k] !== 'number' || !isFinite(st.churn[k])) st.churn[k] = -10000;
  });
  if (!st.churn.pool || typeof st.churn.pool !== 'object') st.churn.pool = {};
  MEMB_SEGS.forEach(function (sg) {
    MEMB_PARAMS.churnTiers.forEach(function (t) {
      var p = st.churn.pool[sg + '|' + t];
      if (!p) { st.churn.pool[sg + '|' + t] = { seg: sg, tier: t, count: 0, attempts: 0, lastSettledDay: -10000 }; return; }
      if (typeof p.count !== 'number' || !isFinite(p.count) || p.count < 0) p.count = 0;
      if (typeof p.attempts !== 'number' || !isFinite(p.attempts) || p.attempts < 0) p.attempts = 0;
      if (typeof p.lastSettledDay !== 'number' || !isFinite(p.lastSettledDay)) p.lastSettledDay = -10000;
    });
  });
  st.churnWatch.forEach(function (t) {
    if (!t || typeof t !== 'object') return;
    if (!t.state) t.state = '待处理';
    if (typeof t.count !== 'number' || !isFinite(t.count) || t.count < 0) t.count = 0;
    if (typeof t.createdDay !== 'number' || !isFinite(t.createdDay)) t.createdDay = membDay();
    if (typeof t.dueDay !== 'number' || !isFinite(t.dueDay)) t.dueDay = t.createdDay + MEMB_PARAMS.churnDueDays;
  });
  return st;
}
function membChurnOpenTicket(st, batchId) {
  return st.churnWatch.filter(function (t) {
    return t.batchId === batchId && (t.state === '待处理' || t.state === '处理中');
  })[0] || null;
}
function membChurnScan(st, day) {
  var P = MEMB_PARAMS;
  st.churn.lastScanDay = day;
  var created = [];
  ['black', 'gold', 'silver'].forEach(function (tier) {
    MEMB_SEGS.forEach(function (sg) {
      var batchId = sg + '|' + tier;
      var pool = st.churn.pool[batchId];
      if (!pool || pool.count < P.churnMinTicket) return;
      if (membChurnOpenTicket(st, batchId)) return;
      if (day - pool.lastSettledDay < P.churnBatchRestDays) return;
      st.churn.seq += 1;
      var ticket = {
        id: 'churn-' + st.churn.seq, batchId: batchId, seg: sg, tier: tier,
        count: Math.min(pool.count, P.churnTicketCap),
        createdDay: day, dueDay: day + P.churnDueDays, state: '待处理',
        kind: null, dispatchDay: null, settleDay: null, settledDay: null,
        targeted: 0, rescued: 0, unrescued: 0, cost: 0, coupon: 0, spend: 0, food: 0,
      };
      st.churnWatch.push(ticket);
      created.push(ticket);
    });
  });
  /* 工单只留最近 60 张，未结的永不丢 */
  while (st.churnWatch.length > 60) {
    var idx = -1;
    for (var i = 0; i < st.churnWatch.length; i++) {
      if (st.churnWatch[i].state !== '待处理' && st.churnWatch[i].state !== '处理中') { idx = i; break; }
    }
    if (idx < 0) break;
    st.churnWatch.splice(idx, 1);
  }
  return created;
}
function membChurnTickets() {
  var st = memberState();
  return st.churnWatch.slice().sort(function (a, b) {
    var open = function (t) { return (t.state === '待处理' || t.state === '处理中') ? 0 : 1; };
    if (open(a) !== open(b)) return open(a) - open(b);
    return (b.createdDay || 0) - (a.createdDay || 0);
  });
}
function membChurnFind(idOrBatch) {
  var st = memberState();
  var byId = st.churnWatch.filter(function (t) { return t.id === idOrBatch; })[0];
  if (byId) return byId;
  return membChurnOpenTicket(st, idOrBatch);
}
function membChurnPlan(idOrBatch, kind) {
  kind = kind || 'coupon';
  var def = MEMB_PARAMS.churnKinds[kind];
  if (!def) return null;
  var st = memberState();
  var t = membChurnFind(idOrBatch);
  if (!t) return null;
  var pool = st.churn.pool[t.batchId] || { count: t.count, attempts: 0 };
  var targeted = Math.min(t.count, pool.count);
  var rate = Math.min(0.75, (MEMB_PARAMS.churnBaseRate[t.tier] || 0.38) * def.rateMult *
    Math.pow(MEMB_PARAMS.churnDecay, pool.attempts || 0));
  var rescued = Math.floor(targeted * rate);
  var touch = Math.round(targeted * def.touchEach);
  var coupon = def.coupon ? rescued * (MEMB_PARAMS.recallCoupon[t.tier] || 15) : 0;
  var tasting = rescued * (def.tastingEach || 0);
  var spend = rescued * (MEMB_PARAMS.recallTicket[t.tier] || 55);
  return {
    ticketId: t.id, batchId: t.batchId, seg: t.seg, tier: t.tier,
    segName: MEMB_SEG_NAMES[t.seg], tierName: MEMB_TIER_NAMES[t.tier],
    kind: kind, kindName: def.name, state: t.state, dueDay: t.dueDay,
    targeted: targeted, rate: Math.round(rate * 10000) / 10000,
    rescued: rescued, unrescued: targeted - rescued,
    touch: touch, coupon: coupon, tasting: tasting, upfront: touch + coupon + tasting,
    spend: spend, food: Math.round(spend * MEMB_PARAMS.foodCostRate),
    settleDays: MEMB_PARAMS.churnSettleDays,
  };
}
function membChurnPreview(idOrBatch, kind) {
  kind = kind || 'coupon';
  if (!MEMB_PARAMS.churnKinds[kind]) return { ok: false, reason: '没这种招呼法子' };
  var plan = membChurnPlan(idOrBatch, kind);
  if (!plan) return { ok: false, reason: '没这张回访单' };
  var st = memberState();
  if (plan.state === '处理中') return { ok: false, plan: plan, reason: '这张单已经派下去了，客服正在招呼，等结果就行' };
  if (plan.state !== '待处理') return { ok: false, plan: plan, reason: '这张单已经结了' };
  if (!(plan.targeted > 0)) return { ok: false, plan: plan, reason: '这批人已经自己回来或沉下去了，这张单不用再派' };
  var day = membDay();
  if (st.churn.dispatchDay === day && st.churn.dispatchCount >= MEMB_PARAMS.churnDispatchPerDay) {
    return { ok: false, plan: plan, reason: '客服今天已经派了 ' + MEMB_PARAMS.churnDispatchPerDay + ' 张单，忙不过来了，明天再派' };
  }
  if (membCash() < plan.upfront) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，招呼这批人要先花 ' + membMoney(plan.upfront) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membChurnConfirmText(idOrBatch, kind) {
  var plan = membChurnPlan(idOrBatch, kind);
  if (!plan) return '';
  var how = plan.kind === 'call' ? '挨个打电话问候、听听人家为啥不来了'
    : (plan.kind === 'tasting' ? '请人家来尝新菜，店长亲自招呼' : '发一张专属回店券，再让店员招呼一声');
  return '派客服招呼' + plan.segName + '里的' + plan.tierName + '？\n' +
    '这批 ' + plan.targeted.toLocaleString() + ' 人一个多月没来了，' + how + '，先花 ' + membMoney(plan.upfront) + ' 现金' +
    (plan.coupon > 0 ? '（招呼人的开销 ' + membMoney(plan.touch) + '，券只算真回来的人 ' + membMoney(plan.coupon) + '）' : '') +
    (plan.tasting > 0 ? '（招呼人的开销 ' + membMoney(plan.touch) + '，试吃只算真回来的人 ' + membMoney(plan.tasting) + '）' : '') + '。\n' +
    '预计 ' + plan.settleDays + ' 天里约 ' + plan.rescued.toLocaleString() + ' 人回来，回来的人大约花 ' + membMoney(plan.spend) + '，食材约 ' + membMoney(plan.food) + '。\n' +
    '没回来的约 ' + plan.unrescued.toLocaleString() + ' 人就真成了久没来的老会员，之后只能发回店券慢慢请。';
}
function membChurnTask(idOrBatch, kind) {
  var pre = membChurnPreview(idOrBatch, kind);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  var t = membChurnFind(plan.ticketId);
  var paid = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      paid = GAME.mut.money.spend(plan.upfront, '回访快要不来的老会员（' + plan.kindName + '）');
    }
  } catch (e) { paid = false; }
  if (!paid) return { ok: false, plan: plan, reason: '现金没付出去，这张单先不派了' };
  var day = membDay();
  t.state = '处理中';
  t.kind = plan.kind; t.dispatchDay = day; t.settleDay = day + plan.settleDays;
  t.targeted = plan.targeted; t.rescued = plan.rescued; t.unrescued = plan.unrescued;
  t.cost = plan.upfront; t.coupon = plan.coupon; t.spend = plan.spend; t.food = plan.food;
  var pool = st.churn.pool[t.batchId];
  if (pool) pool.attempts += 1;
  if (st.churn.dispatchDay !== day) { st.churn.dispatchDay = day; st.churn.dispatchCount = 0; }
  st.churn.dispatchCount += 1;
  st.churn.runs += 1;
  st.churn.spendTotal += plan.upfront;
  membLog(st, '回访老会员', '派客服' + plan.kindName + '招呼' + plan.segName + '里 ' + plan.targeted.toLocaleString() + ' 位' + plan.tierName + '，先花 ' + membMoney(plan.upfront) + '，等这 ' + plan.settleDays + ' 天看回来多少');
  return {
    ok: true, plan: plan, ticketId: t.id,
    note: '已经派下去了，预计 ' + plan.settleDays + ' 天里约 ' + plan.rescued.toLocaleString() + ' 人回来',
  };
}
/* 没回来的人进沉睡池（之后归召回找），回来的人离开预警池 */
function membChurnCloseTicket(st, t, day, rescued, spend, food, coupon) {
  var pool = st.churn.pool[t.batchId];
  var targeted = t.targeted > 0 ? t.targeted : t.count;
  var unrescued = Math.max(0, targeted - rescued);
  if (pool) {
    pool.count = Math.max(0, pool.count - targeted);
    pool.lastSettledDay = day;
  }
  if (unrescued > 0) {
    var b = st.sleep.filter(function (x) { return x.id === t.batchId; })[0];
    if (b) b.count += unrescued;
  }
  t.rescued = rescued; t.unrescued = unrescued;
  t.state = (targeted > 0 && rescued * 2 >= targeted) ? '已挽回' : '没挽回';
  t.settledDay = day;
  st.churn.rescuedTotal += rescued;
  st.churn.lostTotal += unrescued;
  if (spend > 0) {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) {
        GAME.mut.money.earn(spend, '老会员被招呼回来消费');
        if (food > 0) GAME.mut.money.spend(food, '老会员回来消费食材');
      }
    } catch (e) {}
    var realPaid = Math.max(0, spend - (coupon || 0));
    if (realPaid > 0) membSettleSpend(t.seg, t.tier, realPaid, { day: day });
  }
  membSyncCustomers(st);
  return t;
}
function membChurnSettleTicket(st, t, day) {
  if (!t || t.state !== '处理中') return null;
  membChurnCloseTicket(st, t, day, t.rescued || 0, t.spend || 0, t.food || 0, t.coupon || 0);
  membLog(st, '回访老会员', MEMB_SEG_NAMES[t.seg] + '里那批' + MEMB_TIER_NAMES[t.tier] + '招呼完了，' +
    t.rescued.toLocaleString() + ' 人回来了' + (t.spend > 0 ? '，花了 ' + membMoney(t.spend) : '') +
    (t.unrescued > 0 ? '，另有 ' + t.unrescued.toLocaleString() + ' 人没回来，成了久没来的老会员' : ''), day);
  return t;
}
function membChurnExpireTicket(st, t, day) {
  if (!t || t.state !== '待处理') return null;
  t.targeted = t.count;
  membChurnCloseTicket(st, t, day, 0, 0, 0, 0);
  membLog(st, '回访老会员', MEMB_SEG_NAMES[t.seg] + '里 ' + t.unrescued.toLocaleString() + ' 位' + MEMB_TIER_NAMES[t.tier] +
    '一个多月没来、又没人招呼，真成了久没来的老会员', day);
  return t;
}

/* ================= v2.24 节日日历 =================
 * 节点日期按稿 §7.1 落、经 membDateOf 锚点换算（store.js 只有锚点，
 * 农历三节与 capital 假日表同口径）；排期即付钱，节日当天结算新会员、
 * 会员消费、让利与沉睡回店，取消按提前天数退钱。 */
var MEMB_LUNAR = {
  spring:    { 2026: '02-17', 2027: '02-06', 2028: '01-26' },
  duanwu:    { 2026: '06-19', 2027: '06-09', 2028: '05-28' },
  midautumn: { 2026: '09-25', 2027: '09-15', 2028: '10-03' },
};
var MEMB_FEST_NODES = [
  { key: 'newyear', name: '元旦', md: '01-01', heat: 1.15, segs: ['family'], blurb: '跨年套餐，家里人出来吃一顿好的' },
  { key: 'spring', name: '春节', lunar: 'spring', heat: 1.3, segs: ['family'], blurb: '年夜饭和年货礼盒，提前把桌订出去' },
  { key: 'lantern', name: '元宵', lunar: 'spring', plus: 14, heat: 1, segs: ['family'], blurb: '汤圆甜品，哄家里人再来一趟' },
  { key: 'qingming', name: '清明', md: '04-05', heat: 0.8, segs: ['family'], blurb: '青团时令菜，小量备、别压货' },
  { key: 'labor', name: '劳动节', md: '05-01', heat: 1.15, segs: ['tourist', 'family'], blurb: '游客多，招牌菜摆到前面' },
  { key: 'brand', name: '品牌日', md: '05-04', heat: 1.3, segs: ['family', 'office'], blurb: '行无疆店庆，老会员答谢' },
  { key: 'duanwu', name: '端午', lunar: 'duanwu', heat: 1, segs: ['family'], blurb: '粽子礼盒和家庭套餐' },
  { key: 'school', name: '开学季', md: '09-01', heat: 1, segs: ['student'], blurb: '学生回来了，小额储值和接龙订餐' },
  { key: 'midautumn', name: '中秋', lunar: 'midautumn', heat: 1.15, segs: ['family'], blurb: '月饼和团圆宴，包间先留给老会员' },
  { key: 'national', name: '国庆', md: '10-01', heat: 1.3, segs: ['tourist', 'family'], blurb: '游客和家里人一起涌进来，全年最忙的几天' },
  { key: 'newyeargoods', name: '年货节', md: '12-20', heat: 1, segs: ['family'], blurb: '礼盒与年夜饭预订，接力春节' },
];
function membFestDayOf(node, year) {
  var md = node.md;
  if (node.lunar) md = MEMB_LUNAR[node.lunar][year] || MEMB_LUNAR[node.lunar][2028]; // 2029 年起沿用 2028 年月日近似
  var parts = md.split('-');
  var utc = Date.UTC(year, (+parts[0]) - 1, +parts[1]);
  var base = Date.UTC(2026, 4, 4); // 第 1 天 = 2026-05-04（store.js 锚点）
  return 1 + Math.round((utc - base) / 86400000) + (node.plus || 0);
}
function membFestNodeById(nodeId) {
  if (typeof nodeId !== 'string') return null;
  var i = nodeId.lastIndexOf('-');
  if (i < 0) return null;
  var key = nodeId.slice(0, i), year = +nodeId.slice(i + 1);
  if (!(year > 2000)) return null;
  var node = MEMB_FEST_NODES.filter(function (n) { return n.key === key; })[0];
  if (!node) return null;
  return { node: node, year: year, nodeId: nodeId, festDay: membFestDayOf(node, year) };
}
function membFestNodes(count) {
  var st = memberState();
  var day = membDay();
  var year = membDateOf(day).getFullYear();
  var out = [];
  [year - 1, year, year + 1, year + 2].forEach(function (y) {
    MEMB_FEST_NODES.forEach(function (node) {
      var festDay = membFestDayOf(node, y);
      if (festDay < day) return;
      var nodeId = node.key + '-' + y;
      var entry = st.calendar.filter(function (e) {
        return e.nodeId === nodeId && (e.planState === '已排期' || e.planState === '已办完');
      })[0] || null;
      out.push({
        nodeId: nodeId, key: node.key, name: node.name, year: y,
        festDay: festDay, daysLeft: festDay - day, heat: node.heat,
        segs: node.segs.slice(), blurb: node.blurb,
        planState: entry ? entry.planState : '未排期',
        tier: entry ? entry.tier : null, entryId: entry ? entry.id : null,
      });
    });
  });
  out.sort(function (a, b) { return a.festDay - b.festDay; });
  return out.slice(0, count || 5);
}
function membFestTierOf(tierOrBudget) {
  if (typeof tierOrBudget === 'string' && MEMB_PARAMS.festTiers[tierOrBudget]) return tierOrBudget;
  if (typeof tierOrBudget === 'number') { // 旧签名 budget：按预算能办的最高一档
    if (tierOrBudget >= MEMB_PARAMS.festTiers.grand.cost) return 'grand';
    if (tierOrBudget >= MEMB_PARAMS.festTiers.standard.cost) return 'standard';
    return 'light';
  }
  return 'standard';
}
function membFestPlan(nodeId, tierOrBudget) {
  var hit = membFestNodeById(nodeId);
  if (!hit) return null;
  var tier = membFestTierOf(tierOrBudget);
  var def = MEMB_PARAMS.festTiers[tier];
  var heat = hit.node.heat;
  var spend = Math.round(def.spend * heat);
  return {
    nodeId: nodeId, name: hit.node.name, year: hit.year, festDay: hit.festDay,
    daysLeft: hit.festDay - membDay(), blurb: hit.node.blurb, segs: hit.node.segs.slice(),
    tier: tier, tierName: def.name, cost: def.cost,
    enroll: Math.round(def.enroll * heat), spend: spend,
    food: Math.round(spend * MEMB_PARAMS.foodCostRate),
    concession: Math.round(def.concession * heat),
    sleepBack: Math.round(def.sleepBack * heat), impulse: def.impulse,
  };
}
function membFestPreview(nodeId, tierOrBudget) {
  if (typeof tierOrBudget === 'string' && !MEMB_PARAMS.festTiers[tierOrBudget]) {
    return { ok: false, reason: '没这一档办法' };
  }
  var plan = membFestPlan(nodeId, tierOrBudget);
  if (!plan) return { ok: false, reason: '没这个节日' };
  var st = memberState();
  var P = MEMB_PARAMS;
  if (plan.daysLeft < 0) return { ok: false, plan: plan, reason: plan.name + '已经过了' };
  if (plan.daysLeft < P.festPlanMinDays) {
    return { ok: false, plan: plan, reason: '离' + plan.name + '只有 ' + plan.daysLeft + ' 天，来不及备货排班了' };
  }
  if (plan.daysLeft > P.festPlanMaxDays) {
    return { ok: false, plan: plan, reason: '离' + plan.name + '还有 ' + plan.daysLeft + ' 天，提前 ' + P.festPlanMaxDays + ' 天内再排，菜单和人手那时才定得下来' };
  }
  var planned = st.calendar.filter(function (e) { return e.planState === '已排期'; });
  if (planned.some(function (e) { return e.nodeId === nodeId; })) {
    return { ok: false, plan: plan, reason: plan.name + '已经排过活动了，一场就够，别重复花钱' };
  }
  if (planned.length >= P.festMaxPlanned) {
    return { ok: false, plan: plan, reason: '已经排了 ' + P.festMaxPlanned + ' 场还没办的活动，先办完一场再排' };
  }
  var clash = planned.filter(function (e) { return Math.abs(e.festDay - plan.festDay) < P.festGapDays; })[0];
  if (clash) {
    return { ok: false, plan: plan, reason: clash.name + '和' + plan.name + '挨得太近，备货人手撞期，只能选一个办' };
  }
  if (membCash() < plan.cost) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，' + plan.name + plan.tierName + '要先花 ' + membMoney(plan.cost) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membFestConfirmText(nodeId, tierOrBudget) {
  var plan = membFestPlan(nodeId, tierOrBudget);
  if (!plan) return '';
  return plan.name + '活动' + plan.tierName + '？\n' +
    membFmtDate(plan.festDay) + '就是' + plan.name + '（还有 ' + plan.daysLeft + ' 天），' + plan.blurb + '。\n' +
    '现在先花 ' + membMoney(plan.cost) + ' 现金备货和宣传；到那天预计新来约 ' + plan.enroll.toLocaleString() + ' 位会员，' +
    '会员节日消费约 ' + membMoney(plan.spend) + '（食材约 ' + membMoney(plan.food) + '），让利约 ' + membMoney(plan.concession) + '，' +
    '久没来的老会员约 ' + plan.sleepBack.toLocaleString() + ' 人顺带回来。\n' +
    '想改主意：提前 ' + MEMB_PARAMS.festCancelFullDays + ' 天以上取消全额退，提前 3–6 天退一半，3 天内退不了。';
}
function membCalendarPlan(nodeId, tierOrBudget) {
  var pre = membFestPreview(nodeId, tierOrBudget);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  var paid = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      paid = GAME.mut.money.spend(plan.cost, plan.name + '会员活动备货与宣传');
    }
  } catch (e) { paid = false; }
  if (!paid) return { ok: false, plan: plan, reason: '现金没付出去，这场活动先不排了' };
  st.calSeq += 1;
  var entry = {
    id: 'cal-' + st.calSeq, nodeId: plan.nodeId, name: plan.name, year: plan.year,
    day: membDay(), festDay: plan.festDay, planState: '已排期',
    budget: plan.cost, tier: plan.tier, activityId: 'cal-' + st.calSeq,
    enroll: plan.enroll, spend: plan.spend, food: plan.food,
    concession: plan.concession, sleepBack: plan.sleepBack,
    settledDay: null, refund: 0, result: null,
  };
  st.calendar.push(entry);
  while (st.calendar.length > 48) {
    var idx = -1;
    for (var i = 0; i < st.calendar.length; i++) {
      if (st.calendar[i].planState !== '已排期') { idx = i; break; }
    }
    if (idx < 0) break;
    st.calendar.splice(idx, 1);
  }
  membLog(st, '节日活动', plan.name + '活动排好了（' + plan.tierName + '），先花 ' + membMoney(plan.cost) + ' 备货宣传，等' + membFmtDate(plan.festDay) + '那天热闹');
  return {
    ok: true, plan: plan, entryId: entry.id,
    note: plan.name + '活动排好了，' + membFmtDate(plan.festDay) + '那天办',
  };
}
function membCalendarFind(idOrNodeId) {
  var st = memberState();
  var byId = st.calendar.filter(function (e) { return e.id === idOrNodeId; })[0];
  if (byId) return byId;
  return st.calendar.filter(function (e) { return e.nodeId === idOrNodeId && e.planState === '已排期'; })[0] || null;
}
function membCalendarCancelPreview(idOrNodeId) {
  var entry = membCalendarFind(idOrNodeId);
  if (!entry) return { ok: false, reason: '没这场排好的活动' };
  if (entry.planState !== '已排期') return { ok: false, entry: entry, reason: '这场活动已经' + entry.planState + '了' };
  var daysLeft = entry.festDay - membDay();
  if (daysLeft < MEMB_PARAMS.festPlanMinDays) {
    return { ok: false, entry: entry, daysLeft: daysLeft, reason: '离' + entry.name + '只有 ' + daysLeft + ' 天，物料都备好了，退不了了' };
  }
  var refund = daysLeft >= MEMB_PARAMS.festCancelFullDays ? entry.budget : Math.round(entry.budget / 2);
  return { ok: true, entry: entry, daysLeft: daysLeft, refund: refund };
}
function membCalendarCancelConfirmText(idOrNodeId) {
  var pre = membCalendarCancelPreview(idOrNodeId);
  if (!pre.ok) return '';
  return '取消' + pre.entry.name + '活动？\n' +
    '离' + pre.entry.name + '还有 ' + pre.daysLeft + ' 天，当初花了 ' + membMoney(pre.entry.budget) + '，取消能退回 ' + membMoney(pre.refund) +
    (pre.refund < pre.entry.budget ? '（物料已经备了一部分，另一半退不回来了）' : '（全额退回）') + '。\n' +
    '取消后那天就不办活动了，新会员和节日消费也都没了。';
}
function membCalendarCancel(idOrNodeId) {
  var pre = membCalendarCancelPreview(idOrNodeId);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var st = memberState();
  var entry = pre.entry;
  entry.planState = '已取消';
  entry.refund = pre.refund;
  if (pre.refund > 0) {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
        GAME.mut.money.earn(pre.refund, '取消' + entry.name + '会员活动退回');
      }
    } catch (e) {}
  }
  membLog(st, '节日活动', entry.name + '活动取消了，退回 ' + membMoney(pre.refund));
  return { ok: true, entryId: entry.id, refund: pre.refund, note: entry.name + '活动取消了，退回 ' + membMoney(pre.refund) };
}
function membFestSettle(st, entry, day) {
  if (!entry || entry.planState !== '已排期') return null;
  entry.planState = '已办完';
  entry.settledDay = day;
  var def = MEMB_PARAMS.festTiers[entry.tier] || MEMB_PARAMS.festTiers.standard;
  var node = MEMB_FEST_NODES.filter(function (n) { return n.key + '-' + entry.year === entry.nodeId; })[0];
  var segs = node ? node.segs : ['family'];
  /* 久没来的老会员顺带回来：按结算时沉睡池封顶，注册/银卡先回来 */
  var backLeft = entry.sleepBack || 0, back = 0;
  st.sleep.slice().sort(function (a, b) {
    return MEMB_TIERS.indexOf(a.tier) - MEMB_TIERS.indexOf(b.tier) || b.count - a.count;
  }).forEach(function (b) {
    if (backLeft <= 0) return;
    var take = Math.min(b.count, backLeft);
    b.count -= take; b.returnedTotal += take; back += take; backLeft -= take;
  });
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) {
      if (entry.spend > 0) GAME.mut.money.earn(entry.spend, entry.name + '会员节日消费');
      if (entry.food > 0) GAME.mut.money.spend(entry.food, entry.name + '节日食材');
    }
  } catch (e) {}
  if (entry.spend > 0) {
    MEMB_TIERS.forEach(function (t) {
      var share = st.total > 0 ? Math.round(entry.spend * ((st.byTier[t] || 0) / st.total)) : 0;
      if (share > 0) membSettleSpend(segs[0], t, share, { day: day });
    });
  }
  if (entry.concession > 0) membAddConcession(st, entry.concession, day);
  membEnrollBySeg(st, entry.enroll || 0, day); // 节日新入会落节日那天，快进不落终点
  membStores().forEach(function (s) {
    segs.forEach(function (sg) { membImpulse(s.id, sg, def.impulse, 1); });
  });
  entry.result = {
    enroll: entry.enroll || 0, spend: entry.spend || 0, food: entry.food || 0,
    concession: entry.concession || 0, sleepBack: back,
  };
  membLog(st, '节日活动', entry.name + '活动办完了，新来约 ' + (entry.enroll || 0).toLocaleString() + ' 位会员，' +
    '会员节日消费 ' + membMoney(entry.spend || 0) + (back > 0 ? '，久没来的老会员回来 ' + back.toLocaleString() + ' 人' : ''), day);
  membSyncCustomers(st);
  return entry;
}
/* 日结钩子：预警池演化、工单过期/结算、每周建单、节日到期结算。
 * 快进逐日调用（memberDayTick 循环），不丢结算。 */
function membChurnCalDayTick(st, day) {
  membChurnCalEnsure(st);
  MEMB_SEGS.forEach(function (sg) {
    MEMB_PARAMS.churnTiers.forEach(function (tier) {
      var pool = st.churn.pool[sg + '|' + tier];
      var active = membActiveCount(st, sg, tier);
      var inflow = Math.round(active * (MEMB_PARAMS.sleepInflowRate[tier] || 0));
      var outflow = Math.round(pool.count / MEMB_PARAMS.churnWindowDays);
      pool.count = Math.max(0, Math.min(active, pool.count + inflow - outflow));
    });
  });
  st.churnWatch.slice().forEach(function (t) {
    if (t.state === '处理中' && day >= t.settleDay) membChurnSettleTicket(st, t, day);
    else if (t.state === '待处理' && day > t.dueDay && day > (st.graceUntil || 0)) membChurnExpireTicket(st, t, day);
  });
  if (day - st.churn.lastScanDay >= MEMB_PARAMS.churnScanDays) membChurnScan(st, day);
  st.calendar.slice().forEach(function (e) {
    if (e.planState === '已排期' && day >= e.festDay) membFestSettle(st, e, day);
  });
  return st;
}

/* ================= v2.25 会员专享位：高峰留座 =================
 * 按店留座、只在午晚高峰、银卡以上能订（金卡黑金优先）。会员因
 * 不用等位多回来花的钱真进现金、真扣食材、真攒成长积分；散客
 * 因座位被留走等不及走掉的少收，按毛利真扣现金（门店结算已按
 * 全座位收过钱，这笔是把没做成的生意退回去）；迎宾留位人力
 * 每日真扣。口碑每周按客层落一笔 addImpulse，经口碑进客流的
 * 既有路传导，不新造来客路子。人数金额确定性推导、不掷骰子。 */
function membSeatSeed() {
  return {
    byStore: {}, runs: 0, unpaidYuan: 0,
    benefitTotal: 0, lostTotal: 0, opsTotal: 0, netTotal: 0,
  };
}
function membSeatEnsure(st) {
  if (!st.exclusive || typeof st.exclusive !== 'object') st.exclusive = membSeatSeed();
  var ex = st.exclusive;
  if (!ex.byStore || typeof ex.byStore !== 'object') ex.byStore = {};
  ['runs', 'unpaidYuan', 'benefitTotal', 'lostTotal', 'opsTotal', 'netTotal'].forEach(function (k) {
    if (typeof ex[k] !== 'number' || !isFinite(ex[k])) ex[k] = 0;
  });
  Object.keys(ex.byStore).forEach(function (sid) {
    var r = ex.byStore[sid];
    if (!r || typeof r !== 'object' || !MEMB_PARAMS.seatLevels[r.level]) { delete ex.byStore[sid]; return; }
    ['seats', 'sinceDay', 'lastChangeDay', 'days', 'benefitYuan', 'lostYuan', 'opsYuan', 'netYuan'].forEach(function (k) {
      if (typeof r[k] !== 'number' || !isFinite(r[k])) r[k] = (k === 'lastChangeDay' || k === 'sinceDay') ? -10000 : 0;
    });
  });
  return st;
}
function membSeatStore(storeId) {
  var list = membStores();
  for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(storeId)) return list[i];
  return null;
}
function membSeatCount(store, level) {
  var def = MEMB_PARAMS.seatLevels[level];
  var total = Math.max(0, Math.floor((store && store.seats) || 40));
  if (!def || level === 'off' || total <= 0) return 0;
  var cap = Math.floor(total * MEMB_PARAMS.seatShareCap);
  return Math.max(0, Math.min(cap, Math.max(def.minSeats, Math.round(total * def.share))));
}
/* 单店单日账目估算（计划与日结共用同一份数）：营收基数读门店
 * 昨日结算数，没数时按座位×4.5 翻台×客单估。 */
function membSeatDaily(store, level) {
  var P = MEMB_PARAMS;
  var total = Math.max(0, Math.floor((store && store.seats) || 40));
  var seats = membSeatCount(store, level);
  var share = total > 0 ? seats / total : 0;
  var revBase = (store && typeof store.revenue === 'number' && store.revenue > 0)
    ? store.revenue : total * 4.5 * P.seatTicketFallback;
  var sat = share > 0 ? (1 - Math.exp(-share / P.seatSatK)) : 0;
  var benefit = Math.round(revBase * P.salesShareSeed * P.seatPeakShare * P.seatUpliftMax * sat);
  var lost = Math.round(revBase * (1 - P.salesShareSeed) * P.seatPeakShare * share * P.seatWalkinLeaveRate);
  var food = Math.round(benefit * P.foodCostRate);
  var lostMargin = Math.round(lost * (1 - P.foodCostRate));
  var ops = seats > 0 ? P.seatOpsCostPerDay : 0;
  return {
    seatsTotal: total, seats: seats, share: Math.round(share * 10000) / 10000,
    revBase: Math.round(revBase), benefit: benefit, lost: lost,
    food: food, lostMargin: lostMargin, ops: ops,
    net: benefit - food - lostMargin - ops,
  };
}
/* 每周口碑一笔的各客层数值（正负同店同周一起落，净值进 pending） */
function membSeatRepWeekly(store, level) {
  var P = MEMB_PARAMS;
  var d = membSeatDaily(store, level);
  var sat = d.share > 0 ? (1 - Math.exp(-d.share / P.seatSatK)) : 0;
  var out = {};
  MEMB_SEGS.forEach(function (sg) {
    var gain = P.seatRepGainMax * sat * P.salesShareSeed * (P.seatRepGainSeg[sg] || 1);
    var pain = P.seatRepPainK * d.share * (1 - P.salesShareSeed) * (P.seatRepPainSeg[sg] || 1);
    out[sg] = Math.round((gain - pain) * 100) / 100;
  });
  return out;
}
function membSeatPlan(storeId, level) {
  var def = MEMB_PARAMS.seatLevels[level];
  if (!def) return null;
  var store = membSeatStore(storeId);
  if (!store) return null;
  var st = memberState();
  var rec = st.exclusive.byStore[String(store.id)] || null;
  var curLevel = rec ? rec.level : 'off';
  var daily = membSeatDaily(store, level);
  var cost = level === 'off' ? 0
    : (curLevel === 'off' ? MEMB_PARAMS.seatSetupCost : MEMB_PARAMS.seatAdjustCost);
  var lastChange = rec ? rec.lastChangeDay : -10000;
  return {
    storeId: store.id, storeName: store.name || ('门店' + store.id),
    city: store.city || '', level: level, levelName: def.name,
    currentLevel: curLevel,
    currentLevelName: MEMB_PARAMS.seatLevels[curLevel].name,
    currentSeats: membSeatCount(store, curLevel),
    seats: daily.seats, seatsTotal: daily.seatsTotal, share: daily.share,
    cost: cost, daily: daily,
    cooldownLeft: Math.max(0, MEMB_PARAMS.seatChangeCooldownDays - (membDay() - lastChange)),
    closed: (typeof store.crisisClosedUntil === 'number' && membDay() <= store.crisisClosedUntil),
  };
}
/* 只读预检：同档 / 冷却 / 现金 / 店太小 / 停业，拒绝零副作用 */
function membSeatPreview(storeId, level) {
  if (!MEMB_PARAMS.seatLevels[level]) return { ok: false, reason: '没这个留法' };
  var plan = membSeatPlan(storeId, level);
  if (!plan) return { ok: false, reason: '找不到这家店，先看看门店名单' };
  if (plan.level === plan.currentLevel) {
    return { ok: false, plan: plan, reason: plan.storeName + '现在就是「' + plan.levelName + '」，不用再改' };
  }
  if (level !== 'off' && (plan.seats <= 0 || plan.seatsTotal < MEMB_PARAMS.seatMinStoreSeats)) {
    return { ok: false, plan: plan, reason: plan.storeName + '只有 ' + plan.seatsTotal + ' 个座位，太小了，留位会把散客挤没，先不留' };
  }
  if (level !== 'off' && plan.closed) {
    return { ok: false, plan: plan, reason: plan.storeName + '眼下停业，等重新开门再谈留位' };
  }
  if (level !== 'off' && plan.cooldownLeft > 0) {
    return { ok: false, plan: plan, cooldownLeft: plan.cooldownLeft, reason: plan.storeName + '的留位刚改过，歇 ' + plan.cooldownLeft + ' 天再改，免得会员和散客都摸不着头脑（取消留位随时可以）' };
  }
  if (plan.cost > 0 && membCash() < plan.cost) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，给' + plan.storeName + '办留位要 ' + membMoney(plan.cost) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membSeatConfirmText(storeId, level) {
  var plan = membSeatPlan(storeId, level);
  if (!plan) return '';
  if (level === 'off') {
    return '取消' + plan.storeName + '的会员留位？\n' +
      '现在高峰时段留着 ' + plan.currentSeats + ' 个座位给银卡以上会员，取消后所有座位都先到先得，会员高峰来也要跟散客一起等位。\n' +
      '取消不花钱，但取消后 ' + MEMB_PARAMS.seatChangeCooldownDays + ' 天内不能重新留位。';
  }
  var d = plan.daily;
  return '给' + plan.storeName + '「' + plan.levelName + '」？\n' +
    '午市 11:30–13:30、晚市 17:30–20:30 留 ' + plan.seats + ' 个座位（全店 ' + plan.seatsTotal + ' 个）给银卡以上会员，金卡黑金优先；非高峰座位全放开。' +
    (plan.currentLevel !== 'off' ? '现在是「' + plan.currentLevelName + '」留 ' + plan.currentSeats + ' 个。' : '') + '\n' +
    '开办要花 ' + membMoney(plan.cost) + ' 现金，之后迎宾留位每天约 ' + membMoney(d.ops) + '。\n' +
    '按这家店眼下的生意估：会员不用等位、回来更勤，每天多花约 ' + membMoney(d.benefit) + '；散客看着留座等位、走掉一些，每天少收约 ' + membMoney(d.lost) + '；扣掉食材和少收的毛利，每天净约 ' +
    (d.net >= 0 ? '多赚 ' + membMoney(d.net) : '亏 ' + membMoney(-d.net)) + '。' +
    (d.net < 0 ? '留得太多了，这档多半不划算。' : '') + '\n' +
    '改完要歇 ' + MEMB_PARAMS.seatChangeCooldownDays + ' 天才能再改档（取消随时可以）。';
}
function membSeatSet(storeId, level) {
  var pre = membSeatPreview(storeId, level);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  if (plan.cost > 0) {
    var paid = false;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
        paid = GAME.mut.money.spend(plan.cost, plan.storeName + '会员留位开办');
      }
    } catch (e) { paid = false; }
    if (!paid) return { ok: false, plan: plan, reason: '现金没付出去，留位先不办了' };
  }
  var day = membDay();
  var key = String(plan.storeId);
  var rec = st.exclusive.byStore[key] || {
    level: 'off', seats: 0, sinceDay: -10000, lastChangeDay: -10000,
    days: 0, benefitYuan: 0, lostYuan: 0, opsYuan: 0, netYuan: 0,
  };
  if (level !== 'off' && rec.level === 'off') rec.sinceDay = day;
  rec.level = level;
  rec.seats = plan.seats;
  rec.lastChangeDay = day;
  st.exclusive.byStore[key] = rec;
  st.exclusive.runs += 1;
  if (level === 'off') {
    membLog(st, '会员留位', plan.storeName + '取消了高峰会员留位，座位全放开先到先得');
    return { ok: true, plan: plan, note: plan.storeName + '的留位取消了，座位全放开' };
  }
  membLog(st, '会员留位', plan.storeName + '高峰时段给银卡以上会员留 ' + plan.seats + ' 个座位（' + plan.levelName + '），花了 ' + membMoney(plan.cost));
  return {
    ok: true, plan: plan,
    note: plan.storeName + '高峰留 ' + plan.seats + ' 个座位给会员，预计每天净约 ' +
      (plan.daily.net >= 0 ? '多赚 ' + membMoney(plan.daily.net) : '亏 ' + membMoney(-plan.daily.net)),
  };
}
/* 各店留位一览（界面与派生共用，只读） */
function membSeatList() {
  var st = memberState();
  return membStores().map(function (store) {
    var rec = st.exclusive.byStore[String(store.id)] || null;
    var level = rec ? rec.level : 'off';
    return {
      storeId: store.id, storeName: store.name || ('门店' + store.id),
      city: store.city || '', seatsTotal: Math.max(0, Math.floor(store.seats || 40)),
      level: level, levelName: MEMB_PARAMS.seatLevels[level].name,
      seats: membSeatCount(store, level),
      sinceDay: rec ? rec.sinceDay : -10000,
      days: rec ? rec.days : 0,
      benefitYuan: rec ? rec.benefitYuan : 0, lostYuan: rec ? rec.lostYuan : 0,
      netYuan: rec ? rec.netYuan : 0,
      daily: membSeatDaily(store, level),
    };
  });
}
/* 日结：只算留了位的店，全网汇总成一进一出两笔账；现金不够扣时
 * 没扣掉的记进 unpaidYuan 次日再扣，不让账悄悄消失。会员多花
 * 的钱按客层构成 × 银卡以上等级构成拆记成长积分与让利。 */
function membSeatDayTick(st, day) {
  membSeatEnsure(st);
  var ex = st.exclusive;
  var keys = Object.keys(ex.byStore);
  if (!keys.length) return st;
  var benefit = 0, lost = 0, food = 0, lostMargin = 0, ops = 0, active = 0;
  keys.forEach(function (key) {
    var rec = ex.byStore[key];
    if (!rec || rec.level === 'off') return;
    var store = membSeatStore(key);
    if (!store) return; // 店不在名单里了，留位账停在这里
    if (typeof store.crisisClosedUntil === 'number' && day <= store.crisisClosedUntil) return; // 停业不留位、不花钱
    var d = membSeatDaily(store, rec.level);
    if (d.seats <= 0) return;
    rec.seats = d.seats; // 店面座位变了，留座跟着档位占比走
    rec.days += 1;
    rec.benefitYuan += d.benefit; rec.lostYuan += d.lost;
    rec.opsYuan += d.ops; rec.netYuan += d.net;
    rec.lastDay = day; rec.lastBenefit = d.benefit; rec.lastLost = d.lost; rec.lastNet = d.net;
    benefit += d.benefit; lost += d.lost; food += d.food;
    lostMargin += d.lostMargin; ops += d.ops; active += 1;
    /* 口碑每周一笔：留满整周的那天落，客层性子不同、涨跌不同 */
    if (rec.sinceDay > 0 && day > rec.sinceDay && (day - rec.sinceDay) % 7 === 0) {
      var rep = membSeatRepWeekly(store, rec.level);
      MEMB_SEGS.forEach(function (sg, i) {
        if (rep[sg]) membImpulse(store.id, sg, rep[sg], [2, 1, 3, 2][i], 'memberSeat');
      });
    }
  });
  if (!active) {
    /* 全取消了也要把欠下的账还清，现金够了就扣 */
    if (ex.unpaidYuan > 0) {
      try {
        if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money &&
            GAME.mut.money.spend(ex.unpaidYuan, '会员留位食材、迎宾与散客少收')) ex.unpaidYuan = 0;
      } catch (e) {}
    }
    return st;
  }
  ex.benefitTotal += benefit; ex.lostTotal += lost; ex.opsTotal += ops;
  ex.netTotal += benefit - food - lostMargin - ops;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) {
      if (benefit > 0) GAME.mut.money.earn(benefit, '会员留位多回来的消费');
      var due = food + lostMargin + ops + (ex.unpaidYuan || 0);
      if (due > 0) {
        var paidOut = GAME.mut.money.spend(due, '会员留位食材、迎宾与散客少收');
        ex.unpaidYuan = paidOut ? 0 : due;
      }
    }
  } catch (e) {}
  if (benefit > 0) {
    var silverUp = (st.byTier.silver || 0) + (st.byTier.gold || 0) + (st.byTier.black || 0);
    MEMB_SEGS.forEach(function (sg) {
      ['silver', 'gold', 'black'].forEach(function (t) {
        var share = silverUp > 0
          ? Math.round(benefit * (st.bySeg[sg] || 0) * ((st.byTier[t] || 0) / silverUp)) : 0;
        if (share > 0) membSettleSpend(sg, t, share, { day: day }); // 每天多花的钱批次各落各天
      });
    });
  }
  return st;
}

/* ================= v2.26 会员专属菜专享位（稿 §8.4） =================
 * 全网两个位子、金卡黑金可点、不占十二个菜单位。位子与归属账
 * 记在 member 域（st.exclusiveDishes，随存档走）；菜本身仍是
 * dishes 域的真菜品（配方、库存、销量都在那边），只多一个
 * memberOnly 标记。放进位子的菜从菜单撤下（菜位空出来），销量
 * 由 dishes 归属时只从金卡黑金那份结账客流里分（口径见参数区
 * exclusiveDish*），卖一份在 stats 里记一份：份数、进账、食材
 * 钱。撤下后这道菜先停卖，想让所有人都能点再走菜单上架。
 * dishes 域缺席时（只加载 member 的场合）本节全部降级：位子照
 * 常记账，挑菜与卖菜等菜品就绪再说，不报错。 */
function membEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function membExclusiveDishSeed() {
  return { slots: [], stats: {}, runs: 0, soldTotal: 0, revTotal: 0, costTotal: 0 };
}
function membExclusiveDishEnsure(st) {
  if (!st.exclusiveDishes || typeof st.exclusiveDishes !== 'object') st.exclusiveDishes = membExclusiveDishSeed();
  var ex = st.exclusiveDishes;
  if (!Array.isArray(ex.slots)) ex.slots = [];
  var seen = {}, slots = [];
  ex.slots.forEach(function (s) {
    if (!s || typeof s.dishId !== 'string' || !s.dishId || seen[s.dishId]) return;
    if (slots.length >= MEMB_PARAMS.exclusiveSlots) return; // 上限 2 道，坏档多出来的不认
    seen[s.dishId] = true;
    slots.push({ dishId: s.dishId, sinceDay: (typeof s.sinceDay === 'number' && s.sinceDay > 0) ? s.sinceDay : membDay() });
  });
  ex.slots = slots;
  if (!ex.stats || typeof ex.stats !== 'object') ex.stats = {};
  Object.keys(ex.stats).forEach(function (id) {
    var r = ex.stats[id];
    if (!r || typeof r !== 'object') { delete ex.stats[id]; return; }
    ['sold', 'rev', 'cost', 'lastSold', 'lastRev', 'lastDay'].forEach(function (k) {
      if (typeof r[k] !== 'number' || !isFinite(r[k]) || r[k] < 0) r[k] = 0;
    });
  });
  ['runs', 'soldTotal', 'revTotal', 'costTotal'].forEach(function (k) {
    if (typeof ex[k] !== 'number' || !isFinite(ex[k]) || ex[k] < 0) {
      ex[k] = (k === 'runs') ? 0 : Object.keys(ex.stats).reduce(function (n, id) {
        return n + (ex.stats[id][k === 'soldTotal' ? 'sold' : k === 'revTotal' ? 'rev' : 'cost'] || 0);
      }, 0);
    }
  });
  return st;
}
/* 菜品域读取：已有状态直接读；create 时才允许懒种子（玩家打开
 * 会员页挑菜是正当访问）；dishes 未加载返回 null 降级。 */
function membDishDomain(create) {
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && Array.isArray(dst.library)) return dst;
    if (create && typeof dishState === 'function') return dishState();
  } catch (e) {}
  return null;
}
function membDishFind(dst, dishId) {
  if (!dst) return null;
  for (var i = 0; i < dst.library.length; i++) if (dst.library[i].id === dishId) return dst.library[i];
  return null;
}
var MEMB_EXCLUSIVE_DISH_STAGES = ['新品', '爆款', '稳定', '衰退']; // 已定型、在卖的阶段
/* 位子与菜品标记对齐：位子是准绳。菜没了/回到研发试卖的位子收
 * 回；标记在、位子空着的菜收进位子（旧档两边只存了一边时不丢
 * 菜）；位子上的菜保证不在菜单里占位。只在菜品域已就绪时跑，
 * 不替菜品域建域。 */
function membExclusiveDishSync(st) {
  membExclusiveDishEnsure(st);
  var dst = membDishDomain(false);
  if (!dst) return st;
  var ex = st.exclusiveDishes;
  ex.slots = ex.slots.filter(function (s) {
    var d = membDishFind(dst, s.dishId);
    return d && MEMB_EXCLUSIVE_DISH_STAGES.indexOf(d.stage) >= 0;
  });
  var inSlot = {};
  ex.slots.forEach(function (s) { inSlot[s.dishId] = true; });
  dst.library.forEach(function (d) {
    if (d.memberOnly && !inSlot[d.id] && ex.slots.length < MEMB_PARAMS.exclusiveSlots &&
        MEMB_EXCLUSIVE_DISH_STAGES.indexOf(d.stage) >= 0) {
      ex.slots.push({ dishId: d.id, sinceDay: membDay() });
      inSlot[d.id] = true;
    }
  });
  var menuChanged = false;
  dst.library.forEach(function (d) {
    if (!!d.memberOnly !== !!inSlot[d.id]) d.memberOnly = !!inSlot[d.id]; // 只改不一致的，预检零副作用
    if (inSlot[d.id]) {
      var i = dst.menu.indexOf(d.id);
      if (i >= 0) { dst.menu.splice(i, 1); menuChanged = true; }
    }
  });
  if (menuChanged) dst.menuVer = (dst.menuVer || 0) + 1;
  return st;
}
function membExclusiveDishCanOrder(tier) {
  return MEMB_TIERS.indexOf(tier) >= MEMB_TIERS.indexOf(MEMB_PARAMS.exclusiveDishMinTier);
}
/* 能点专享菜的人占全店结账客的比例：会员生意占比 × 金卡黑金在
 * 会员里的人数占比（开局 45% × 14% ≈ 6.3%，口径见参数区）。 */
function membExclusiveDishEligibleShare(st) {
  st = st || memberState();
  var goldBlack = (st.byTier.gold || 0) + (st.byTier.black || 0);
  var share = st.total > 0
    ? MEMB_PARAMS.salesShareSeed * goldBlack / st.total
    : MEMB_PARAMS.salesShareSeed * (MEMB_PARAMS.tierSeedMix.gold + MEMB_PARAMS.tierSeedMix.black);
  return Math.max(0, Math.min(MEMB_PARAMS.salesShareSeed, share));
}
function membExclusiveDishEligible(st, dst, dish) {
  if (!dish) return { ok: false, reason: '找不到这道菜，先看看菜品名单' };
  var inSlot = st.exclusiveDishes.slots.some(function (s) { return s.dishId === dish.id; });
  if (inSlot || dish.memberOnly) return { ok: false, reason: '「' + dish.name + '」已经在专享菜位子上了' };
  var tasteRec = membTastingRecord(st, dish.id);
  if (tasteRec && tasteRec.phase === 'tasting') return { ok: false, reason: '「' + dish.name + '」正在给黑金会员试吃，试吃完看反馈再挑' };
  if (tasteRec && tasteRec.phase === 'presale') return { ok: false, reason: '「' + dish.name + '」正在先给金卡黑金卖，卖满一周就全员开卖了' };
  /* v2.27：试吃出反馈的菜可转入专享位候选（还没正式上市也行） */
  var tasteDone = !!(tasteRec && tasteRec.phase === 'feedback' && tasteRec.feedback);
  if (dish.stage === '研发中' && !tasteDone) return { ok: false, reason: '「' + dish.name + '」还在研发、没定型，等它卖稳了再挑' };
  if (dish.stage === '试卖中') return { ok: false, reason: '「' + dish.name + '」还在试卖，等试卖有了结果再挑' };
  if (dish.rd && dish.rd.qaVerdict === '否决') return { ok: false, reason: '「' + dish.name + '」食品安全没过审，不能拿来当专享菜' };
  if (dish.rd && dish.rd.result === '研发失败') return { ok: false, reason: '「' + dish.name + '」研发没成，不能拿来当专享菜' };
  if (dish.stage === '已下架' && dish.onDay == null && !tasteDone) return { ok: false, reason: '「' + dish.name + '」还没真正卖过，先上菜单卖一阵再说' };
  if (MEMB_EXCLUSIVE_DISH_STAGES.indexOf(dish.stage) < 0 && dish.stage !== '已下架' && !tasteDone) {
    return { ok: false, reason: '「' + dish.name + '」眼下还不能挑' };
  }
  if (!(dish.price > 0)) return { ok: false, reason: '「' + dish.name + '」还没定价，先把价定下来' };
  return { ok: true };
}
function membExclusiveDishCandidates() {
  var st = memberState();
  membExclusiveDishSync(st);
  var dst = membDishDomain(true);
  if (!dst) return [];
  return dst.library.filter(function (d) { return membExclusiveDishEligible(st, dst, d).ok; })
    .map(function (d) {
      return {
        dishId: d.id, name: d.name, cat: d.cat, price: d.price, stage: d.stage,
        onMenu: dst.menu.indexOf(d.id) >= 0, soldToday: d.soldToday || 0,
        soldTotal: d.soldTotal || 0, rating: d.ratingCnt ? d.rating : 0,
      };
    })
    .sort(function (a, b) { return (a.onMenu === b.onMenu) ? (b.soldTotal - a.soldTotal) : (a.onMenu ? -1 : 1); });
}
/* 专享位一览（界面与派生共用，只读）：两个位子摆满格，空位是
 * null；每道菜带累计卖出/进账/食材钱与最近一天的数。 */
function membExclusiveDishView() {
  var st = memberState();
  membExclusiveDishSync(st);
  var dst = membDishDomain(true);
  var ex = st.exclusiveDishes;
  var slots = [];
  for (var i = 0; i < MEMB_PARAMS.exclusiveSlots; i++) {
    var s = ex.slots[i] || null;
    if (!s) { slots.push(null); continue; }
    var d = membDishFind(dst, s.dishId);
    var r = ex.stats[s.dishId] || { sold: 0, rev: 0, cost: 0, lastSold: 0, lastRev: 0, lastDay: 0 };
    slots.push({
      dishId: s.dishId, name: d ? d.name : s.dishId, cat: d ? d.cat : '',
      price: d ? d.price : 0, sinceDay: s.sinceDay,
      days: Math.max(0, membDay() - s.sinceDay),
      sold: r.sold, rev: r.rev, cost: r.cost,
      lastSold: r.lastSold, lastRev: r.lastRev, lastDay: r.lastDay,
      limited: !!(d && d.limited), soldout: !!(dst && dst._soldout && dst._soldout[s.dishId]),
    });
  }
  return {
    cap: MEMB_PARAMS.exclusiveSlots, used: ex.slots.length, slots: slots,
    candidates: membExclusiveDishCandidates(),
    goldBlack: (st.byTier.gold || 0) + (st.byTier.black || 0),
    eligibleShare: membExclusiveDishEligibleShare(st),
    soldTotal: ex.soldTotal, revTotal: ex.revTotal, costTotal: ex.costTotal,
  };
}
/* 只读预检：查无此菜 / 没定型 / 位子满了，拒绝零副作用。
 * replaceDishId 给了就是轮换：新菜顶替位子上那道，位子数不变。 */
function membExclusiveDishPreview(dishId, replaceDishId) {
  var st = memberState();
  membExclusiveDishSync(st);
  var dst = membDishDomain(true);
  if (!dst) return { ok: false, reason: '菜品还没就绪，等菜单出来再挑专享菜' };
  var dish = membDishFind(dst, dishId);
  var elig = membExclusiveDishEligible(st, dst, dish);
  if (!elig.ok) return { ok: false, reason: elig.reason };
  var ex = st.exclusiveDishes;
  var replace = null;
  if (replaceDishId) {
    replace = ex.slots.filter(function (s) { return s.dishId === replaceDishId; })[0] || null;
    if (!replace) return { ok: false, reason: '要换下的那道菜不在专享菜位子上' };
    if (replaceDishId === dishId) return { ok: false, reason: '「' + dish.name + '」已经在位子上了，不用换' };
  } else if (ex.slots.length >= MEMB_PARAMS.exclusiveSlots) {
    return { ok: false, reason: '专享菜只有两个位子，都满了。先撤下一道，或者直接换掉其中一道' };
  }
  var oldDish = replace ? membDishFind(dst, replace.dishId) : null;
  /* 预计每天卖多少份：各店昨日营收 ÷ 客单估结账人数，取金卡
   * 黑金那份，再按这道菜在那群人里的抢人劲头分（菜单菜按一道
   * 一份劲头粗算）。只是确认框里的约数，真账按每天结账算。 */
  var paidEst = membStores().reduce(function (n, s) { return n + ((s.revenue || 0) / MEMB_PARAMS.seatTicketFallback); }, 0);
  var menuAfter = dst.menu.length - (dst.menu.indexOf(dish.id) >= 0 ? 1 : 0);
  var slotsAfter = ex.slots.length + (replace ? 0 : 1);
  var denom = menuAfter + MEMB_PARAMS.exclusiveDishAttraction * slotsAfter;
  var estSold = (paidEst > 0 && denom > 0)
    ? Math.round(paidEst * membExclusiveDishEligibleShare(st) * MEMB_PARAMS.exclusiveDishAttraction / denom) : 0;
  return {
    ok: true,
    plan: {
      dishId: dish.id, name: dish.name, cat: dish.cat, price: dish.price,
      onMenu: dst.menu.indexOf(dish.id) >= 0,
      replaceDishId: replace ? replace.dishId : null,
      replaceName: oldDish ? oldDish.name : null,
      used: ex.slots.length, cap: MEMB_PARAMS.exclusiveSlots,
      eligibleShare: membExclusiveDishEligibleShare(st), estSoldPerDay: estSold,
    },
  };
}
function membExclusiveDishConfirmText(dishId, replaceDishId) {
  var pre = membExclusiveDishPreview(dishId, replaceDishId);
  if (!pre.ok) return pre.reason;
  var p = pre.plan;
  var txt = (p.replaceName ? '把专享菜位子上的「' + p.replaceName + '」换成「' + p.name + '」？\n'
    : '把「' + p.name + '」放进金卡黑金专享菜的位子？\n') +
    '只有金卡和黑金会员能点，普通客人和银卡会员点不到；这道菜不占菜单的十二个位子。' +
    (p.onMenu ? '它现在在菜单上，放进来后就从菜单撤下，空出的位子可以上别的菜。'
      : '它现在停卖，放进来后只在各店卖给金卡黑金会员。') +
    (p.replaceName ? '「' + p.replaceName + '」撤下来先停卖，想让所有人都能点再去菜单上架。' : '') + '\n' +
    '售价还是 ' + membMoney(p.price) + '，卖一份记一份账，食材照配方扣。' +
    (p.estSoldPerDay > 0 ? '按眼下的生意估，全网每天约卖 ' + p.estSoldPerDay + ' 份。' : '') +
    '放满一周，老会员会念这份好；撤下随时可以。';
  return txt;
}
function membExclusiveDishCancelConfirmText(dishId) {
  var st = memberState();
  membExclusiveDishSync(st);
  var dst = membDishDomain(true);
  var dish = membDishFind(dst, dishId);
  var name = dish ? dish.name : dishId;
  return '把「' + name + '」从专享菜位子上撤下来？\n' +
    '撤下后这道菜先停卖，金卡黑金也点不到了；想让所有人都能点，再去菜单里上架，那会占一个菜位。已经卖出的账都留着。';
}
/* 放进位子 / 轮换：新菜从菜单撤下（或从停卖回来）只卖给金卡
 * 黑金，被换下的菜先停卖。位子顺序不变，轮换顶替原格。 */
function membExclusiveDishSet(dishId, replaceDishId) {
  var pre = membExclusiveDishPreview(dishId, replaceDishId);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var st = memberState();
  var dst = membDishDomain(true);
  var dish = membDishFind(dst, dishId);
  var ex = st.exclusiveDishes;
  var day = membDay();
  if (replaceDishId) {
    var idx = -1;
    ex.slots.forEach(function (s, i) { if (s.dishId === replaceDishId) idx = i; });
    var oldDish = membDishFind(dst, replaceDishId);
    if (oldDish) { oldDish.memberOnly = false; oldDish.stage = '已下架'; oldDish.limited = false; }
    var oldRec = membTastingRecord(st, replaceDishId);
    if (oldRec && oldRec.phase === 'exclusive') oldRec.phase = 'closed';
    ex.slots[idx] = { dishId: dish.id, sinceDay: day };
  } else {
    ex.slots.push({ dishId: dish.id, sinceDay: day });
  }
  var mi = dst.menu.indexOf(dish.id);
  if (mi >= 0) dst.menu.splice(mi, 1); // 不占菜单位：从菜单撤下，位子空出来
  dish.memberOnly = true;
  if (dish.stage === '已下架' || dish.stage === '研发中') dish.stage = '稳定'; // 停卖/试吃完的菜进来，只卖给金卡黑金
  if (dish.onDay == null) dish.onDay = day;
  if (dish.rd && dish.rd.result !== '已上架') dish.rd.result = '已上架';
  var tasteRec2 = membTastingRecord(st, dish.id);
  if (tasteRec2 && tasteRec2.phase === 'feedback') {
    tasteRec2.phase = 'exclusive';
    membTastingApplyLaunchEffects(st, tasteRec2, dish, day, 'exclusive');
  }
  if (!ex.stats[dish.id]) ex.stats[dish.id] = { sold: 0, rev: 0, cost: 0, lastSold: 0, lastRev: 0, lastDay: 0 };
  dst.menuVer = (dst.menuVer || 0) + 1;
  ex.runs += 1;
  membLog(st, '会员专享菜', pre.plan.replaceName
    ? '专享菜换了：「' + pre.plan.replaceName + '」撤下先停卖，「' + dish.name + '」放进来只给金卡黑金会员点'
    : '「' + dish.name + '」放进专享菜位子，只给金卡黑金会员点，不占菜单位子');
  return {
    ok: true, plan: pre.plan,
    note: '「' + dish.name + '」已经是金卡黑金专享菜了' +
      (pre.plan.estSoldPerDay > 0 ? '，预计全网每天约卖 ' + pre.plan.estSoldPerDay + ' 份' : ''),
  };
}
function membExclusiveDishRotate(oldDishId, newDishId) {
  return membExclusiveDishSet(newDishId, oldDishId);
}
function membExclusiveDishCancel(dishId) {
  var st = memberState();
  membExclusiveDishSync(st);
  var ex = st.exclusiveDishes;
  var idx = -1;
  ex.slots.forEach(function (s, i) { if (s.dishId === dishId) idx = i; });
  if (idx < 0) return { ok: false, reason: '这道菜不在专享菜位子上' };
  var dst = membDishDomain(true);
  var dish = membDishFind(dst, dishId);
  ex.slots.splice(idx, 1);
  if (dish) { dish.memberOnly = false; dish.stage = '已下架'; dish.limited = false; }
  var cancelRec = membTastingRecord(st, dishId);
  if (cancelRec && cancelRec.phase === 'exclusive') cancelRec.phase = 'closed';
  if (dst) dst.menuVer = (dst.menuVer || 0) + 1;
  ex.runs += 1;
  membLog(st, '会员专享菜', '「' + (dish ? dish.name : dishId) + '」从专享菜位子上撤下来，先停卖');
  return { ok: true, note: '「' + (dish ? dish.name : dishId) + '」撤下来了，位子空出来了' };
}
/* 日结钩子：专享菜放满整周的那天，各店按客层落一笔口碑（数值
 * 见参数区）；没放满一周就换掉的不落。停业的店不落。 */
function membExclusiveDishDayTick(st, day) {
  membExclusiveDishSync(st);
  var ex = st.exclusiveDishes;
  if (!ex.slots.length) return st;
  var due = ex.slots.filter(function (s) {
    return s.sinceDay > 0 && day > s.sinceDay && (day - s.sinceDay) % 7 === 0;
  });
  if (!due.length) return st;
  var rep = MEMB_PARAMS.exclusiveDishRepWeekly;
  membStores().forEach(function (store) {
    if (typeof store.crisisClosedUntil === 'number' && day <= store.crisisClosedUntil) return;
    due.forEach(function () {
      MEMB_SEGS.forEach(function (sg, i) {
        if (rep[sg]) membImpulse(store.id, sg, rep[sg], [2, 1, 3, 2][i], 'memberDish');
      });
    });
  });
  return st;
}

/* ================= v2.27 黑金新品优先试吃 + 试卖分层（稿 §8.4） =================
 * 新菜定型后、正式上市前，玩家可先给黑金会员试吃几天：只有黑金
 * 能点，销量由 dishes 归属时只从黑金那份结账客流里分（会员生意
 * 45% × 黑金人数占比），进账按试吃价、食材按配方真扣，账记在
 * st.dishTastings.records[dishId]（随存档走，旧档无此字段 = 没试
 * 吃过）。试吃结束出反馈（好评率/想再来吃，按品质与定价演算）；
 * 反响热烈上市首周卖得更旺并落一笔口碑，平平首周慢一些、也可
 * 降价上市或回炉改配方。正式上市可先给金卡黑金卖一周再全员开
 * 卖，试卖周的账进上市评估。试吃菜不占专享位名额、不占菜单位；
 * 试吃/试卖后可转入专享位候选（membExclusiveDishEligible 放行）。 */
function membTastingSeed() {
  return { records: {}, runs: 0, soldTotal: 0, revTotal: 0, costTotal: 0 };
}
var MEMB_TASTING_PHASES = ['tasting', 'feedback', 'presale', 'launched', 'exclusive', 'rework', 'dropped', 'stopped', 'closed'];
function membTastingEnsure(st) {
  if (!st.dishTastings || typeof st.dishTastings !== 'object') st.dishTastings = membTastingSeed();
  var t = st.dishTastings;
  if (!t.records || typeof t.records !== 'object') t.records = {};
  Object.keys(t.records).forEach(function (id) {
    var r = t.records[id];
    if (!r || typeof r !== 'object') { delete t.records[id]; return; }
    if (MEMB_TASTING_PHASES.indexOf(r.phase) < 0) r.phase = 'closed';
    ['round', 'startDay', 'endDay', 'days', 'tastePrice', 'sold', 'rev', 'cost',
     'lastSold', 'lastRev', 'lastDay', 'ratingSum', 'ratingCnt', 'launchDay'].forEach(function (k) {
      if (typeof r[k] !== 'number' || !isFinite(r[k]) || r[k] < 0) r[k] = 0;
    });
    if (typeof r.discount !== 'number' || !(r.discount > 0) || r.discount > 1) r.discount = MEMB_PARAMS.tastingDiscountDefault;
    if (!Array.isArray(r.bookedDays)) r.bookedDays = [];
    if (r.feedback != null && typeof r.feedback !== 'object') r.feedback = null;
    if (r.presale != null && typeof r.presale !== 'object') r.presale = null;
    if (r.boost != null && typeof r.boost !== 'object') r.boost = null;
    if (!Array.isArray(r.history)) r.history = [];
  });
  ['runs', 'soldTotal', 'revTotal', 'costTotal'].forEach(function (k) {
    if (typeof t[k] !== 'number' || !isFinite(t[k]) || t[k] < 0) t[k] = 0;
  });
  return st;
}
function membTastingRecord(st, dishId) {
  membTastingEnsure(st);
  return st.dishTastings.records[dishId] || null;
}
/* 能点试吃菜的人占全店结账客的比例：会员生意 × 黑金人数占比
 * （开局 45% × 3% ≈ 1.35%，与专享菜同口径、只算黑金一档）。 */
function membTastingEligibleShare(st) {
  st = st || memberState();
  var black = st.byTier.black || 0;
  var share = st.total > 0
    ? MEMB_PARAMS.salesShareSeed * black / st.total
    : MEMB_PARAMS.salesShareSeed * MEMB_PARAMS.tierSeedMix.black;
  return Math.max(0, Math.min(MEMB_PARAMS.salesShareSeed, share));
}
function membTastingCanOrder(tier) { return tier === 'black'; }
function membHash(s) {
  s = String(s == null ? '' : s);
  var h = 7;
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
/* 这道菜定型了没有、能不能走试吃/分层试卖这条上市路。定型 =
 * 品质已定格、食品安全过审、还没正式上市（在研可试卖/口味不稳/
 * 试卖待裁决，或试卖没通过留在库里没卖过的菜）。 */
function membNewDishReady(st, dst, dish) {
  if (!dish) return { ok: false, reason: '找不到这道菜，先看看菜品名单' };
  var rec = membTastingRecord(st, dish.id);
  if (rec && rec.phase === 'tasting') return { ok: false, reason: '「' + dish.name + '」正在给黑金会员试吃，试吃完看反馈再定' };
  if (rec && rec.phase === 'presale') return { ok: false, reason: '「' + dish.name + '」正在先给金卡黑金卖，卖满一周就全员开卖了' };
  if (rec && rec.phase === 'feedback') return { ok: false, reason: '「' + dish.name + '」试吃反馈已经出来了，先定怎么上市' };
  var inSlot = st.exclusiveDishes.slots.some(function (s) { return s.dishId === dish.id; });
  if (inSlot || dish.memberOnly) return { ok: false, reason: '「' + dish.name + '」已经是金卡黑金专享菜了' };
  if (dish.rd && dish.rd.qaVerdict === '否决') return { ok: false, reason: '「' + dish.name + '」食品安全没过审，不能拿出来卖' };
  if (dish.rd && dish.rd.result === '研发失败') return { ok: false, reason: '「' + dish.name + '」研发没成，不能上市' };
  if (!(dish.price > 0)) return { ok: false, reason: '「' + dish.name + '」还没定价，先把价定下来' };
  if (!(dish.quality > 0)) return { ok: false, reason: '「' + dish.name + '」还没做出来、没定型，等研发完成再说' };
  if (dish.stage === '试卖中') return { ok: false, reason: '「' + dish.name + '」正在店里试卖，等试卖有了结果再定' };
  if (MEMB_EXCLUSIVE_DISH_STAGES.indexOf(dish.stage) >= 0) {
    return { ok: false, reason: '「' + dish.name + '」已经上市在卖了，不是新菜' };
  }
  if (dish.stage === '研发中') {
    var res = dish.rd ? dish.rd.result : '';
    if (['可试卖', '口味不稳', '试卖待裁决'].indexOf(res) >= 0) return { ok: true, unstable: res === '口味不稳' };
    return { ok: false, reason: '「' + dish.name + '」还在研发、没定型，等它做出来再说' };
  }
  if (dish.stage === '已下架') {
    if (dish.onDay != null) return { ok: false, reason: '「' + dish.name + '」以前卖过、现在停卖，想卖回去菜单重新上架' };
    return { ok: true, unstable: !!(dish.rd && dish.rd.result === '口味不稳') };
  }
  return { ok: false, reason: '「' + dish.name + '」眼下还不能走这条上市路' };
}
/* 记录与菜品现状对齐：菜没了、试吃中被直接上市/下架、反馈待定
 * 时被上市的，记录跟着收口，不留两头账。只改不一致的。 */
function membTastingSync(st) {
  membTastingEnsure(st);
  membExclusiveDishSync(st);
  var dst = membDishDomain(false);
  if (!dst) return st;
  Object.keys(st.dishTastings.records).forEach(function (id) {
    var rec = st.dishTastings.records[id];
    var dish = membDishFind(dst, id);
    if (!dish) {
      if (['tasting', 'feedback', 'presale'].indexOf(rec.phase) >= 0) rec.phase = 'stopped';
      return;
    }
    var inSlot = st.exclusiveDishes.slots.some(function (s) { return s.dishId === id; });
    if (inSlot && rec.phase !== 'exclusive' && ['tasting', 'feedback', 'presale'].indexOf(rec.phase) >= 0) {
      rec.phase = 'exclusive';
      return;
    }
    if (rec.phase === 'exclusive' && !inSlot) { rec.phase = 'closed'; return; }
    if (rec.phase === 'tasting' && (dst.menu.indexOf(id) >= 0 || dish.stage === '已下架')) {
      rec.phase = dst.menu.indexOf(id) >= 0 ? 'launched' : 'stopped';
      return;
    }
    if (rec.phase === 'feedback' && dst.menu.indexOf(id) >= 0) { rec.phase = 'launched'; return; }
    if (rec.phase === 'presale' && dst.menu.indexOf(id) < 0) { rec.phase = 'stopped'; return; }
  });
  return st;
}
function membTastingActiveCount(st, phase) {
  return Object.keys(st.dishTastings.records).filter(function (id) {
    return st.dishTastings.records[id].phase === phase;
  }).length;
}
function membTastingCandidates() {
  var st = memberState();
  membTastingSync(st);
  var dst = membDishDomain(true);
  if (!dst) return [];
  return dst.library.filter(function (d) { return membNewDishReady(st, dst, d).ok; })
    .map(function (d) {
      var rec = membTastingRecord(st, d.id);
      var tr = dst.trials[d.id];
      return {
        dishId: d.id, name: d.name, cat: d.cat, price: d.price, quality: d.quality,
        stage: d.stage, unstable: !!(d.rd && d.rd.result === '口味不稳'),
        trialDone: !!(tr && (tr.status === '待裁决' || tr.status === '已上架')),
        rounds: rec ? (rec.round || 0) : 0,
        lastGrade: rec && rec.feedback ? rec.feedback.grade : null,
      };
    })
    .sort(function (a, b) { return b.quality - a.quality; });
}
/* 试吃一览（界面与派生共用）：在试吃的、等拍板的、正在分层试
 * 卖的、刚上市首周的都摆出来，账与记录同一份。 */
function membTastingView() {
  var st = memberState();
  membTastingSync(st);
  membTastingSettleDue(st, membDay());
  var dst = membDishDomain(true);
  var day = membDay();
  function row(rec) {
    var d = membDishFind(dst, rec.dishId);
    return {
      dishId: rec.dishId, name: d ? d.name : rec.dishId, cat: d ? d.cat : '',
      price: d ? d.price : 0, quality: d ? d.quality : 0, phase: rec.phase,
      round: rec.round || 0, startDay: rec.startDay, endDay: rec.endDay,
      days: rec.days, daysLeft: Math.max(0, rec.endDay - day + 1),
      discount: rec.discount, tastePrice: rec.tastePrice,
      sold: rec.sold, rev: rec.rev, cost: rec.cost,
      lastSold: rec.lastSold, lastRev: rec.lastRev, lastDay: rec.lastDay,
      ratingAvg: rec.ratingCnt > 0 ? Math.round(rec.ratingSum / rec.ratingCnt * 100) / 100 : 0,
      feedback: rec.feedback || null,
      presale: rec.presale ? {
        startDay: rec.presale.startDay, endDay: rec.presale.endDay,
        daysLeft: Math.max(0, rec.presale.endDay - day + 1),
        sold: rec.presale.sold, rev: rec.presale.rev, cost: rec.presale.cost,
        ratingAvg: rec.presale.ratingCnt > 0 ? Math.round(rec.presale.ratingSum / rec.presale.ratingCnt * 100) / 100 : 0,
        assessment: rec.presale.assessment || null,
      } : null,
      boost: rec.boost || null, launchDay: rec.launchDay || 0, launchMode: rec.launchMode || '',
    };
  }
  var recs = Object.keys(st.dishTastings.records).map(function (id) { return st.dishTastings.records[id]; });
  return {
    black: st.byTier.black || 0, goldBlack: (st.byTier.gold || 0) + (st.byTier.black || 0),
    eligibleShare: membTastingEligibleShare(st),
    cap: MEMB_PARAMS.tastingMaxConcurrent,
    active: recs.filter(function (r) { return r.phase === 'tasting'; }).map(row),
    feedback: recs.filter(function (r) { return r.phase === 'feedback'; }).map(row),
    presale: recs.filter(function (r) { return r.phase === 'presale'; }).map(row),
    launched: recs.filter(function (r) {
      return (r.phase === 'launched' || r.phase === 'exclusive') && r.boost && day <= r.boost.untilDay;
    }).map(row),
    candidates: membTastingCandidates(),
    soldTotal: st.dishTastings.soldTotal, revTotal: st.dishTastings.revTotal,
    costTotal: st.dishTastings.costTotal,
  };
}
/* 只读预检：没定型 / 没黑金会员 / 同时试吃满了 / 天数折扣不对，
 * 拒绝零副作用。opts: {days, discount} */
function membTastingPreview(dishId, opts) {
  opts = opts || {};
  var st = memberState();
  membTastingSync(st);
  var dst = membDishDomain(true);
  if (!dst) return { ok: false, reason: '菜品还没就绪，等新菜做出来再试吃' };
  var dish = membDishFind(dst, dishId);
  var ready = membNewDishReady(st, dst, dish);
  if (!ready.ok) return { ok: false, reason: ready.reason };
  if (!((st.byTier.black || 0) > 0)) {
    return { ok: false, reason: '眼下还没有黑金会员，没人能先尝这道菜。等有了黑金会员再开启试吃' };
  }
  if (membTastingActiveCount(st, 'tasting') >= MEMB_PARAMS.tastingMaxConcurrent) {
    return { ok: false, reason: '同时最多给黑金会员试吃两道新菜，都排满了。等一道试吃完再开启下一道' };
  }
  var days = opts.days == null ? MEMB_PARAMS.tastingDaysDefault : Math.round(opts.days);
  if (!(days >= MEMB_PARAMS.tastingDaysMin && days <= MEMB_PARAMS.tastingDaysMax)) {
    return { ok: false, reason: '试吃天数选 ' + MEMB_PARAMS.tastingDaysMin + ' 到 ' + MEMB_PARAMS.tastingDaysMax + ' 天' };
  }
  var discount = opts.discount == null ? MEMB_PARAMS.tastingDiscountDefault : +opts.discount;
  if (MEMB_PARAMS.tastingDiscounts.indexOf(discount) < 0) {
    return { ok: false, reason: '试吃价选原价、9 折、8 折或 7 折' };
  }
  var tastePrice = Math.max(1, Math.round(dish.price * discount));
  var paidEst = membStores().reduce(function (n, s) { return n + ((s.revenue || 0) / MEMB_PARAMS.seatTicketFallback); }, 0);
  var denom = Math.max(1, dst.menu.length) + MEMB_PARAMS.tastingAttraction;
  var estSold = paidEst > 0
    ? Math.round(paidEst * membTastingEligibleShare(st) * MEMB_PARAMS.tastingAttraction / denom) : 0;
  return {
    ok: true,
    plan: {
      dishId: dish.id, name: dish.name, cat: dish.cat, price: dish.price,
      quality: dish.quality, unstable: !!ready.unstable,
      days: days, discount: discount, tastePrice: tastePrice,
      startDay: membDay(), endDay: membDay() + days - 1,
      black: st.byTier.black || 0, eligibleShare: membTastingEligibleShare(st),
      estSoldPerDay: estSold,
      active: membTastingActiveCount(st, 'tasting'), cap: MEMB_PARAMS.tastingMaxConcurrent,
    },
  };
}
function membDiscountLabel(discount) {
  if (discount >= 1) return '原价';
  return Math.round(discount * 10) + ' 折';
}
function membTastingConfirmText(dishId, opts) {
  var pre = membTastingPreview(dishId, opts);
  if (!pre.ok) return pre.reason;
  var p = pre.plan;
  return '让黑金会员先尝「' + p.name + '」？\n' +
    '试吃 ' + p.days + ' 天（到' + membFmtDate(p.endDay) + '），只有黑金会员能点，金卡和普通客人点不到；' +
    '试吃价 ' + membDiscountLabel(p.discount) + ' ' + membMoney(p.tastePrice) + '（正式价 ' + membMoney(p.price) + '），卖一份记一份账，食材照配方扣。' +
    '这道菜不占菜单的十二个位子，也不占金卡黑金专享菜的两个位子。' +
    (p.unstable ? '这道菜口味还不稳，黑金会员尝了可能会挑毛病。' : '') +
    (p.estSoldPerDay > 0 ? '按眼下的生意估，全网每天约卖 ' + p.estSoldPerDay + ' 份。' : '') +
    '\n试吃完会出反馈：反响热烈上市首周卖得更旺，反响平平可以降价上市或回炉改配方。';
}
/* 开启试吃：记录落 member 域，菜本身不动阶段、不进菜单，销量
 * 由 dishes 归属只从黑金客流里分（见 dishes.js）。 */
function membTastingStart(dishId, opts) {
  var pre = membTastingPreview(dishId, opts);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var st = memberState();
  var dst = membDishDomain(true);
  var dish = membDishFind(dst, dishId);
  var p = pre.plan;
  var old = membTastingRecord(st, dishId);
  var rec = {
    dishId: dish.id, phase: 'tasting', round: (old ? (old.round || 0) : 0) + 1,
    startDay: p.startDay, endDay: p.endDay, days: p.days,
    discount: p.discount, tastePrice: p.tastePrice, formalPrice: dish.price,
    sold: 0, rev: 0, cost: 0, lastSold: 0, lastRev: 0, lastDay: 0,
    ratingSum: 0, ratingCnt: 0, bookedDays: [],
    feedback: null, presale: null, boost: null,
    launchDay: 0, launchMode: '', effectsApplied: false,
    history: old ? (old.history || []).concat([{ day: p.startDay, note: '第 ' + (((old.round || 0)) + 1) + ' 轮试吃开启' }]) : [],
  };
  st.dishTastings.records[dish.id] = rec;
  st.dishTastings.runs += 1;
  if (dst) dst.menuVer = (dst.menuVer || 0) + 1;
  membLog(st, '黑金试吃', '「' + dish.name + '」开启黑金会员优先试吃，' + p.days + ' 天、试吃价 ' +
    membMoney(p.tastePrice) + '，只有黑金会员能点');
  return {
    ok: true, plan: p, record: rec,
    note: '「' + dish.name + '」开始给黑金会员试吃了，' + p.days + ' 天后看反馈',
  };
}
/* 反馈演算：好评率与想再来吃的比例，按品质与定价算，尝过的人
 * 打分算进去，抖动按菜+轮次+开试日定（可复现）。纯算不落账。 */
function membTastingFeedbackCalc(dish, rec, dst) {
  var q = dish.quality || 0;
  var menu = dst ? dst.menu.map(function (mid) { return membDishFind(dst, mid); }).filter(Boolean) : [];
  var avgPrice = menu.length
    ? menu.reduce(function (s, d) { return s + d.price; }, 0) / menu.length : dish.price;
  var valueAdj = Math.max(-0.12, Math.min(0.12, (avgPrice / Math.max(1, dish.price) - 1) * 0.12));
  var ratingAvg = rec.ratingCnt > 0 ? rec.ratingSum / rec.ratingCnt : 0;
  var ratingAdj = rec.ratingCnt > 0 ? Math.max(-0.08, Math.min(0.08, (ratingAvg - 4.0) * 0.08)) : 0;
  var discountAdj = (1 - rec.discount) * 0.15;
  var jitter = ((membHash(dish.id + ':' + (rec.round || 1) + ':' + rec.startDay) % 41) - 20) / 1000;
  var praise = 0.18 + q / 100 * 0.62 + valueAdj + ratingAdj + discountAdj + jitter;
  praise = Math.max(0.05, Math.min(0.97, praise));
  var repurchase = praise * 0.85 + (q - 60) * 0.002 - (1 - rec.discount) * 0.1
    + Math.max(-0.05, Math.min(0.05, valueAdj * 0.5));
  repurchase = Math.max(0.03, Math.min(0.95, repurchase));
  var grade = praise >= MEMB_PARAMS.tastingHotPraise ? 'hot'
    : praise >= MEMB_PARAMS.tastingMidPraise ? 'mid' : 'flat';
  return {
    grade: grade,
    gradeLabel: grade === 'hot' ? '反响热烈' : grade === 'mid' ? '中规中矩' : '反响平平',
    praise: Math.round(praise * 1000) / 1000,
    repurchase: Math.round(repurchase * 1000) / 1000,
    ratingAvg: ratingAvg ? Math.round(ratingAvg * 100) / 100 : 0,
    sampled: rec.sold || 0, sold: rec.sold || 0, rev: rec.rev || 0, cost: rec.cost || 0,
    quality: q, price: dish.price, tastePrice: rec.tastePrice, discount: rec.discount,
  };
}
function membTastingFinalize(st, rec, day) {
  var dst = membDishDomain(false);
  var dish = membDishFind(dst, rec.dishId);
  if (!dish || rec.phase !== 'tasting') return null;
  var fb = membTastingFeedbackCalc(dish, rec, dst);
  fb.day = day;
  rec.feedback = fb;
  rec.phase = 'feedback';
  rec.history = (rec.history || []).concat([{ day: day, note: '试吃反馈：' + fb.gradeLabel }]);
  membLog(st, '黑金试吃', '「' + dish.name + '」试吃反馈出来了：' + fb.gradeLabel +
    '，尝过的黑金会员里约 ' + Math.round(fb.praise * 100) + '% 说好、约 ' +
    Math.round(fb.repurchase * 100) + '% 想再来吃', day);
  return fb;
}
/* 上市首周的旺慢与口碑落账（只落一次）：热烈旺、平平慢，中规
 * 中矩照常；分层试卖的评估在全员开卖时再微调一档。 */
function membTastingApplyLaunchEffects(st, rec, dish, day, mode, boostMult) {
  if (rec.effectsApplied) return rec.boost;
  var grade = rec.feedback ? rec.feedback.grade : 'mid';
  var mult = typeof boostMult === 'number' ? boostMult
    : grade === 'hot' ? MEMB_PARAMS.launchBoostHot
    : grade === 'flat' ? MEMB_PARAMS.launchBoostFlat : MEMB_PARAMS.launchBoostMid;
  mult = Math.max(MEMB_PARAMS.launchBoostFloor, Math.min(MEMB_PARAMS.launchBoostCap, mult));
  rec.boost = {
    mult: Math.round(mult * 1000) / 1000, grade: grade,
    fromDay: day, untilDay: day + MEMB_PARAMS.launchBoostDays - 1,
  };
  rec.launchDay = day;
  rec.launchMode = mode;
  rec.effectsApplied = true;
  var rep = grade === 'hot' ? MEMB_PARAMS.tastingRepHot
    : grade === 'flat' ? MEMB_PARAMS.tastingRepFlat : null;
  if (rep) {
    membStores().forEach(function (store) {
      if (typeof store.crisisClosedUntil === 'number' && day <= store.crisisClosedUntil) return;
      MEMB_SEGS.forEach(function (sg, i) {
        if (rep[sg]) membImpulse(store.id, sg, rep[sg], [2, 1, 3, 2][i], 'memberTasting');
      });
    });
  }
  return rec.boost;
}
/* 分层试卖到期：全员开卖，试卖周账进上市评估并微调首周旺慢。 */
function membPresaleSettle(st, rec, day) {
  var dst = membDishDomain(false);
  var dish = membDishFind(dst, rec.dishId);
  if (!dish || rec.phase !== 'presale' || !rec.presale) return null;
  var ps = rec.presale;
  var ratingAvg = ps.ratingCnt > 0 ? ps.ratingSum / ps.ratingCnt : 0;
  var grade = rec.feedback ? rec.feedback.grade : 'mid';
  var mult = grade === 'hot' ? MEMB_PARAMS.launchBoostHot
    : grade === 'flat' ? MEMB_PARAMS.launchBoostFlat : MEMB_PARAMS.launchBoostMid;
  var adj = 0, label = '金卡黑金这一周卖得中规中矩';
  if (ps.sold > 0 && ratingAvg >= MEMB_PARAMS.presaleAssessGoodRating) {
    adj = MEMB_PARAMS.presaleAssessAdj; label = '金卡黑金这一周吃得很满意';
  } else if (ps.sold > 0 && ratingAvg > 0 && ratingAvg < MEMB_PARAMS.presaleAssessBadRating) {
    adj = -MEMB_PARAMS.presaleAssessAdj; label = '金卡黑金这一周评价一般';
  } else if (!(ps.sold > 0)) {
    label = '金卡黑金这一周没卖出几份';
  }
  ps.assessment = {
    day: day, label: label, sold: ps.sold, rev: ps.rev, cost: ps.cost,
    ratingAvg: ratingAvg ? Math.round(ratingAvg * 100) / 100 : 0, adj: adj,
  };
  rec.phase = 'launched';
  membTastingApplyLaunchEffects(st, rec, dish, ps.endDay + 1, 'presale', mult + adj);
  rec.history = (rec.history || []).concat([{ day: day, note: '分层试卖结束，全员开卖：' + label }]);
  membLog(st, '新菜上市', '「' + dish.name + '」先给金卡黑金卖了一周，' + label +
    '，现在全员都能点了', day);
  if (dst) dst.menuVer = (dst.menuVer || 0) + 1;
  return ps.assessment;
}
/* 到期收口：只认菜品那边已经结完账的日子（dishState()._day 已
 * 越过结束日），免得最后一晚的销量还没记进来就出了反馈。 */
function membTastingSettleDue(st, day) {
  membTastingEnsure(st);
  var dst = membDishDomain(false);
  if (!dst) return st;
  var bookedThrough = (typeof dst._day === 'number' ? dst._day - 1 : -1);
  Object.keys(st.dishTastings.records).forEach(function (id) {
    var rec = st.dishTastings.records[id];
    if (rec.phase === 'tasting' && rec.endDay <= bookedThrough && rec.endDay < day) {
      membTastingFinalize(st, rec, rec.endDay + 1);
    } else if (rec.phase === 'presale' && rec.presale && rec.presale.endDay <= bookedThrough && rec.presale.endDay < day) {
      membPresaleSettle(st, rec, rec.presale.endDay + 1);
    }
  });
  return st;
}
function membTastingDayTick(st, day) {
  membTastingSync(st);
  membTastingSettleDue(st, day);
  return st;
}
/* 新菜上市拍板：direct 直接全员上市 / presale 先金卡黑金一周 /
 * discount 降一成价上市 / rework 回炉改配方 / exclusive 放进专享
 * 位 / drop 先不上。反馈出来后六条路都可选；还没试吃过的定型菜
 * 可选 presale（直接上市要先有试卖或试吃结果，不跳步）。 */
var MEMB_NEW_DISH_ACTIONS = {
  direct: '直接全员上市', presale: '先给金卡黑金卖一周', discount: '降一成价上市',
  rework: '回炉改配方', exclusive: '放进金卡黑金专享位', drop: '先不上这道菜',
};
function membNewDishDecidePreview(dishId, action, opts) {
  opts = opts || {};
  var st = memberState();
  membTastingSync(st);
  membTastingSettleDue(st, membDay());
  var dst = membDishDomain(true);
  if (!dst) return { ok: false, reason: '菜品还没就绪，等新菜做出来再定' };
  var dish = membDishFind(dst, dishId);
  if (!dish) return { ok: false, reason: '找不到这道菜，先看看菜品名单' };
  if (!MEMB_NEW_DISH_ACTIONS[action]) return { ok: false, reason: '没这条上市路子' };
  var rec = membTastingRecord(st, dishId);
  var hasFeedback = !!(rec && rec.phase === 'feedback' && rec.feedback);
  var tr = dst.trials[dishId];
  var trialDone = !!(tr && (tr.status === '待裁决' || tr.status === '已上架'));
  if (rec && (rec.phase === 'tasting' || rec.phase === 'presale')) {
    return { ok: false, reason: rec.phase === 'tasting'
      ? '「' + dish.name + '」还在试吃，试吃完看反馈再定'
      : '「' + dish.name + '」正在先给金卡黑金卖，卖满一周自动全员开卖' };
  }
  if (action === 'exclusive') {
    var pre = membExclusiveDishPreview(dishId);
    if (!pre.ok) return { ok: false, reason: pre.reason };
    return { ok: true, plan: { dishId: dish.id, name: dish.name, action: action, price: dish.price, feedback: hasFeedback ? rec.feedback : null } };
  }
  if (action === 'rework' || action === 'drop') {
    if (!hasFeedback) return { ok: false, reason: '「' + dish.name + '」还没试吃出反馈，先试吃或试卖再定' };
    return { ok: true, plan: { dishId: dish.id, name: dish.name, action: action, price: dish.price, feedback: rec.feedback } };
  }
  /* direct / presale / discount */
  if (!hasFeedback) {
    var ready = membNewDishReady(st, dst, dish);
    if (!ready.ok) return { ok: false, reason: ready.reason };
    if (action !== 'presale' && !trialDone) {
      return { ok: false, reason: '「' + dish.name + '」还没试吃或试卖过，先让黑金会员尝尝、或先给金卡黑金卖一周，再全员上市' };
    }
  }
  if (action === 'presale') {
    if (!((st.byTier.gold || 0) + (st.byTier.black || 0) > 0)) {
      return { ok: false, reason: '眼下还没有金卡黑金会员，先给他们卖也卖不动。等有了再分层上市' };
    }
    if (membTastingActiveCount(st, 'presale') >= MEMB_PARAMS.presaleMaxConcurrent) {
      return { ok: false, reason: '同时最多两道新菜先给金卡黑金卖，都排满了' };
    }
  }
  if (dst.menu.indexOf(dish.id) < 0) {
    if (dst.menu.length >= 12) {
      return { ok: false, reason: '菜单的十二个位子都满了，先撤下一道菜再上「' + dish.name + '」' };
    }
    var catN = dst.menu.filter(function (mid) {
      var d = membDishFind(dst, mid); return d && d.cat === dish.cat;
    }).length;
    if (catN >= 4) {
      return { ok: false, reason: '菜单上' + dish.cat + '已经有四道了，先撤下一道同品类的菜' };
    }
  }
  var newPrice = action === 'discount'
    ? Math.max(1, Math.round(dish.price * MEMB_PARAMS.discountLaunchRate)) : dish.price;
  return {
    ok: true,
    plan: {
      dishId: dish.id, name: dish.name, cat: dish.cat, action: action,
      price: dish.price, newPrice: newPrice, feedback: hasFeedback ? rec.feedback : null,
      trialDone: trialDone,
    },
  };
}
function membNewDishDecideConfirmText(dishId, action, opts) {
  var pre = membNewDishDecidePreview(dishId, action, opts);
  if (!pre.ok) return pre.reason;
  var p = pre.plan;
  var fbTxt = p.feedback
    ? '黑金会员试吃反馈：' + p.feedback.gradeLabel + '，约 ' + Math.round(p.feedback.praise * 100) +
      '% 说好、约 ' + Math.round(p.feedback.repurchase * 100) + '% 想再来吃。'
    : '';
  if (action === 'direct') {
    return '「' + p.name + '」直接全员上市？\n' + fbTxt +
      '占菜单一个位子，定价 ' + membMoney(p.price) + '，所有客人都能点。' +
      (p.feedback && p.feedback.grade === 'hot' ? '反响热烈，上市首周会卖得更旺，老会员也会念这份好。'
        : p.feedback && p.feedback.grade === 'flat' ? '反响平平，上市首周会慢一些，口碑也会受点影响。' : '');
  }
  if (action === 'presale') {
    return '「' + p.name + '」先给金卡黑金卖一周？\n' + fbTxt +
      '这一周占菜单一个位子、定价 ' + membMoney(p.price) + '，只有金卡和黑金会员能点；' +
      '卖满一周自动全员开卖，这一周卖得怎么样会算进上市评估。';
  }
  if (action === 'discount') {
    return '「' + p.name + '」降一成价上市？\n' + fbTxt +
      '定价从 ' + membMoney(p.price) + ' 降到 ' + membMoney(p.newPrice) +
      '，占菜单一个位子，所有客人都能点。价降下来，首周慢得少一些，毛利也薄一些。';
  }
  if (action === 'rework') {
    return '「' + p.name + '」回炉改配方？\n' + fbTxt +
      '研发组再做 3 天、花一笔试制钱，品质能提一截；改完可以再给黑金会员试吃一轮。';
  }
  if (action === 'exclusive') return membExclusiveDishConfirmText(dishId);
  return '「' + p.name + '」先不上？\n' + fbTxt + '配方留在菜品库里，以后改了主意还能再拿出来。';
}
function membNewDishLaunchDish(dst, dish) {
  /* 走菜品自己的上架（占菜位/品类上限在预检已查，这里再兜底）；
   * viaMember 表示已走完试吃/分层这条上市路，不再卡试卖裁决。 */
  try {
    if (typeof dishLaunch === 'function') return !!dishLaunch(dish.id, { viaMember: true });
  } catch (e) {}
  if (dst.menu.indexOf(dish.id) < 0) dst.menu.push(dish.id);
  dst.menuVer = (dst.menuVer || 0) + 1;
  dish.onDay = membDay();
  dish.stage = dish.source === '跟学' ? '稳定' : '新品';
  if (dish.rd) dish.rd.result = '已上架';
  return true;
}
function membNewDishDecide(dishId, action, opts) {
  var pre = membNewDishDecidePreview(dishId, action, opts);
  if (!pre.ok) return { ok: false, reason: pre.reason };
  var st = memberState();
  var dst = membDishDomain(true);
  var dish = membDishFind(dst, dishId);
  var day = membDay();
  var rec = membTastingRecord(st, dishId);
  if (!rec) {
    rec = {
      dishId: dish.id, phase: 'feedback', round: 0, startDay: 0, endDay: 0, days: 0,
      discount: 1, tastePrice: dish.price, formalPrice: dish.price,
      sold: 0, rev: 0, cost: 0, lastSold: 0, lastRev: 0, lastDay: 0,
      ratingSum: 0, ratingCnt: 0, bookedDays: [], feedback: null, presale: null,
      boost: null, launchDay: 0, launchMode: '', effectsApplied: false, history: [],
    };
    st.dishTastings.records[dish.id] = rec;
  }
  if (action === 'exclusive') {
    var r = membExclusiveDishSet(dishId);
    if (!r.ok) return r;
    rec.phase = 'exclusive';
    membTastingApplyLaunchEffects(st, rec, dish, day, 'exclusive');
    return { ok: true, plan: pre.plan, note: '「' + dish.name + '」放进金卡黑金专享位了，只给金卡黑金会员点' };
  }
  if (action === 'drop') {
    rec.phase = 'dropped';
    dish.stage = '已下架'; dish.limited = false;
    if (dish.rd) dish.rd.result = '试吃未上市';
    rec.history = (rec.history || []).concat([{ day: day, note: '试吃后先不上' }]);
    membLog(st, '黑金试吃', '「' + dish.name + '」试吃后先不上，配方留在菜品库里');
    return { ok: true, plan: pre.plan, note: '「' + dish.name + '」先不上了，配方留在菜品库里' };
  }
  if (action === 'rework') {
    var done = false;
    try { if (typeof dishTastingRework === 'function') done = dishTastingRework(dishId); } catch (e) {}
    if (!done) return { ok: false, reason: '回炉没办成，看看现金够不够、这道菜还能不能再改' };
    rec.phase = 'rework';
    rec.history = (rec.history || []).concat([{ day: day, note: '回炉改配方' }]);
    membLog(st, '黑金试吃', '「' + dish.name + '」回炉改配方，研发组再做 3 天');
    return { ok: true, plan: pre.plan, note: '「' + dish.name + '」回炉改配方了，3 天后看新成品' };
  }
  if (action === 'discount') {
    var newPrice = pre.plan.newPrice;
    try {
      if (typeof dishSetPrice === 'function') dishSetPrice(dish.id, newPrice);
      else dish.price = newPrice;
    } catch (e) { dish.price = newPrice; }
  }
  if (!membNewDishLaunchDish(dst, dish)) {
    return { ok: false, reason: '「' + dish.name + '」没能上市，看看菜单位子是不是满了' };
  }
  if (action === 'presale') {
    rec.phase = 'presale';
    rec.presale = {
      startDay: day, endDay: day + MEMB_PARAMS.presaleDays - 1,
      sold: 0, rev: 0, cost: 0, lastSold: 0, lastRev: 0, lastDay: 0,
      ratingSum: 0, ratingCnt: 0, bookedDays: [], assessment: null,
    };
    rec.history = (rec.history || []).concat([{ day: day, note: '先给金卡黑金卖一周' }]);
    membLog(st, '新菜上市', '「' + dish.name + '」先给金卡黑金会员卖一周，卖满后全员开卖');
    return { ok: true, plan: pre.plan, note: '「' + dish.name + '」先给金卡黑金卖一周，之后全员开卖' };
  }
  rec.phase = 'launched';
  var grade = rec.feedback ? rec.feedback.grade : 'mid';
  var mult = grade === 'hot' ? MEMB_PARAMS.launchBoostHot
    : grade === 'flat'
      ? (action === 'discount' ? MEMB_PARAMS.discountLaunchBoostFlat : MEMB_PARAMS.launchBoostFlat)
      : MEMB_PARAMS.launchBoostMid;
  membTastingApplyLaunchEffects(st, rec, dish, day, action, mult);
  rec.history = (rec.history || []).concat([{ day: day, note: action === 'discount' ? '降价上市' : '直接全员上市' }]);
  membLog(st, '新菜上市', '「' + dish.name + '」全员上市，定价 ' + membMoney(dish.price) +
    (grade === 'hot' ? '，黑金会员试吃反响热烈，首周正旺' : grade === 'flat' ? '，试吃反响平平，首周先慢一些' : ''));
  return {
    ok: true, plan: pre.plan,
    note: '「' + dish.name + '」上市了，定价 ' + membMoney(dish.price) + '，所有客人都能点',
  };
}
/* 菜品侧动作同步收口（dishes.js 上架/下架时回调）：试吃中被直接
 * 上市的按已上市记、被下架的停掉，反馈待定时上市的补首周账。 */
function membNewDishOnDishAction(dishId, kind) {
  var st = memberState();
  var rec = membTastingRecord(st, dishId);
  if (!rec) return;
  var dst = membDishDomain(false);
  var dish = membDishFind(dst, dishId);
  if (kind === 'launch' && (rec.phase === 'tasting' || rec.phase === 'feedback')) {
    rec.phase = 'launched';
    if (dish) membTastingApplyLaunchEffects(st, rec, dish, membDay(), 'direct');
  } else if (kind === 'retire' && ['tasting', 'presale', 'feedback'].indexOf(rec.phase) >= 0) {
    rec.phase = 'stopped';
  }
}

/* ================= v2.44 会员深化 =================
 * 四件事共用一本增量账（st.deep，随会员存档走）：多回来的人多花
 * 的钱真进现金、食材真出账、成长积分按扣掉券的实付记；运营费与
 * 券真扣现金；多打折的让利只记让利账、不再从现金里扣第二遍。
 * 默认全关：没定规矩不招呼、没建群不花钱、会员日没开不办、没
 * 认真请过老会员就没有这一期，旧档缺字段补默认值即可。 */
function membDeepTotals() { return { spend: 0, cost: 0, coupon: 0, food: 0, concession: 0, netCash: 0, returned: 0, runs: 0 }; }
function membDeepSeed() {
  var rules = {};
  MEMB_TIERS.forEach(function (t) {
    rules[t] = {
      enabled: false, trigger: 'quiet',
      freqDays: MEMB_PARAMS.autoFreqDefault[t], budgetCap: MEMB_PARAMS.autoBudgetDefault[t],
      monthKey: '', spentMonth: 0, lastRunDay: -10000, lastSkipDay: -10000, lastSkipReason: '',
      runs: 0, targeted: 0, returned: 0,
    };
  });
  return {
    auto: { rules: rules, totals: membDeepTotals() },
    groups: { byKey: {}, seq: 0, totals: membDeepTotals() },
    memberDay: {
      enabled: false, dayOfMonth: MEMB_PARAMS.memberDayDefault,
      extraDiscount: 0.05, doublePoints: true, exclusiveDish: true,
      enabledDay: -10000, lastSettledMonthKey: '', history: [], totals: membDeepTotals(),
    },
    winback: { campaigns: [], seq: 0, lastDay: -10000, totals: membDeepTotals() },
    totals: membDeepTotals(),
  };
}
function membDeepFixTotals(t) {
  if (!t || typeof t !== 'object') return membDeepTotals();
  ['spend', 'cost', 'coupon', 'food', 'concession', 'netCash', 'returned', 'runs'].forEach(function (k) {
    if (typeof t[k] !== 'number' || !isFinite(t[k])) t[k] = 0;
  });
  return t;
}
function membDeepEnsure(st) {
  if (!st.deep || typeof st.deep !== 'object') st.deep = membDeepSeed();
  var dp = st.deep, seed = membDeepSeed();
  if (!dp.auto || typeof dp.auto !== 'object') dp.auto = seed.auto;
  if (!dp.auto.rules || typeof dp.auto.rules !== 'object') dp.auto.rules = {};
  MEMB_TIERS.forEach(function (t) {
    var r = dp.auto.rules[t];
    if (!r || typeof r !== 'object') { dp.auto.rules[t] = seed.auto.rules[t]; return; }
    if (typeof r.enabled !== 'boolean') r.enabled = false;
    if (!MEMB_PARAMS.autoTriggers[r.trigger]) r.trigger = 'quiet';
    if (!(r.freqDays >= 1 && r.freqDays <= 30)) r.freqDays = MEMB_PARAMS.autoFreqDefault[t];
    if (!(r.budgetCap >= 0)) r.budgetCap = MEMB_PARAMS.autoBudgetDefault[t];
    if (typeof r.monthKey !== 'string') r.monthKey = '';
    ['spentMonth', 'runs', 'targeted', 'returned'].forEach(function (k) { if (typeof r[k] !== 'number' || !isFinite(r[k]) || r[k] < 0) r[k] = 0; });
    ['lastRunDay', 'lastSkipDay'].forEach(function (k) { if (typeof r[k] !== 'number' || !isFinite(r[k])) r[k] = -10000; });
    if (typeof r.lastSkipReason !== 'string') r.lastSkipReason = '';
  });
  dp.auto.totals = membDeepFixTotals(dp.auto.totals);
  if (!dp.groups || typeof dp.groups !== 'object') dp.groups = seed.groups;
  if (!dp.groups.byKey || typeof dp.groups.byKey !== 'object') dp.groups.byKey = {};
  if (typeof dp.groups.seq !== 'number' || !isFinite(dp.groups.seq) || dp.groups.seq < 0) dp.groups.seq = Object.keys(dp.groups.byKey).length;
  dp.groups.totals = membDeepFixTotals(dp.groups.totals);
  Object.keys(dp.groups.byKey).forEach(function (k) {
    var g = dp.groups.byKey[k];
    if (!g || typeof g !== 'object') { delete dp.groups.byKey[k]; return; }
    if (!Array.isArray(g.storeIds)) g.storeIds = [];
    if (!Array.isArray(g.storeNames)) g.storeNames = [];
    ['members', 'runs', 'ordersTotal', 'unpaidYuan'].forEach(function (f) { if (typeof g[f] !== 'number' || !isFinite(g[f]) || g[f] < 0) g[f] = 0; });
    if (typeof g.activity !== 'number' || !isFinite(g.activity)) g.activity = MEMB_PARAMS.privGroupActivitySeed;
    g.activity = Math.max(MEMB_PARAMS.privGroupActivityFloor, Math.min(100, g.activity));
    ['createdDay', 'lastActionDay', 'lastDailyDay'].forEach(function (f) { if (typeof g[f] !== 'number' || !isFinite(g[f])) g[f] = -10000; });
    if (!g.kindLastDay || typeof g.kindLastDay !== 'object') g.kindLastDay = {};
  });
  if (!dp.memberDay || typeof dp.memberDay !== 'object') dp.memberDay = seed.memberDay;
  var md = dp.memberDay;
  if (typeof md.enabled !== 'boolean') md.enabled = false;
  if (!(md.dayOfMonth >= 1 && md.dayOfMonth <= 28)) md.dayOfMonth = MEMB_PARAMS.memberDayDefault;
  if ([0, 0.05, 0.10].indexOf(md.extraDiscount) < 0) md.extraDiscount = 0.05;
  if (typeof md.doublePoints !== 'boolean') md.doublePoints = true;
  if (typeof md.exclusiveDish !== 'boolean') md.exclusiveDish = true;
  if (typeof md.enabledDay !== 'number' || !isFinite(md.enabledDay)) md.enabledDay = -10000;
  if (typeof md.lastSettledMonthKey !== 'string') md.lastSettledMonthKey = '';
  if (!Array.isArray(md.history)) md.history = [];
  md.totals = membDeepFixTotals(md.totals);
  if (!dp.winback || typeof dp.winback !== 'object') dp.winback = seed.winback;
  if (!Array.isArray(dp.winback.campaigns)) dp.winback.campaigns = [];
  if (typeof dp.winback.seq !== 'number' || !isFinite(dp.winback.seq) || dp.winback.seq < 0) dp.winback.seq = dp.winback.campaigns.length;
  if (typeof dp.winback.lastDay !== 'number' || !isFinite(dp.winback.lastDay)) dp.winback.lastDay = -10000;
  dp.winback.totals = membDeepFixTotals(dp.winback.totals);
  dp.totals = membDeepFixTotals(dp.totals);
  return st;
}
function membDeepPay(amount, why) {
  amount = Math.round(amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why);
    }
  } catch (e) {}
  return false;
}
function membDeepEarn(amount, why) {
  amount = Math.round(amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return GAME.mut.money.earn(amount, why) !== false;
    }
  } catch (e) {}
  return false;
}
/* 记一笔增量账：分账与总账同加，净现金只认现金四项（消费/运营/
 * 券/食材），让利单列不进净现金，免得打折的钱扣两遍。 */
function membDeepAdd(st, sub, d) {
  [st.deep[sub].totals, st.deep.totals].forEach(function (t) {
    t.spend += d.spend || 0; t.cost += d.cost || 0; t.coupon += d.coupon || 0;
    t.food += d.food || 0; t.concession += d.concession || 0;
    t.returned += d.returned || 0; t.runs += d.runs || 0;
    t.netCash = t.spend - t.cost - t.coupon - t.food;
  });
}
function membDeepActiveTier(st, tier) {
  return MEMB_SEGS.reduce(function (n, sg) { return n + membActiveCount(st, sg, tier); }, 0);
}
/* 多花的钱按等级内各批活跃人数拆开记成长积分（扣掉券的实付），
 * 余数归人数最多的一批，合计与进现金的数对得上。 */
function membDeepBookSpendTier(st, tier, spend, coupon, dayOpt) {
  var real = Math.max(0, Math.round(spend || 0) - Math.round(coupon || 0));
  if (!(real > 0)) return 0;
  var weights = MEMB_SEGS.map(function (sg) { return { sg: sg, n: membActiveCount(st, sg, tier) }; });
  var tot = weights.reduce(function (n, w) { return n + w.n; }, 0);
  if (!(tot > 0)) { membSettleSpend('family', tier, real, { day: dayOpt }); return real; }
  var left = real;
  weights.slice().sort(function (a, b) { return b.n - a.n; }).forEach(function (w, i, arr) {
    var share = (i === arr.length - 1) ? left : Math.round(real * w.n / tot);
    share = Math.max(0, Math.min(left, share));
    if (share > 0) membSettleSpend(w.sg, tier, share, { day: dayOpt });
    left -= share;
  });
  return real;
}
function membDeepBookSpendAll(st, spend, coupon, dayOpt) {
  var real = Math.max(0, Math.round(spend || 0) - Math.round(coupon || 0));
  if (!(real > 0)) return 0;
  var left = real;
  MEMB_TIERS.slice().sort(function (a, b) { return (st.byTier[b] || 0) - (st.byTier[a] || 0); })
    .forEach(function (t, i, arr) {
      var share = (i === arr.length - 1) ? left
        : Math.round(real * ((st.byTier[t] || 0) / Math.max(1, st.total)));
      share = Math.max(0, Math.min(left, share));
      if (share > 0) membDeepBookSpendTier(st, t, share, 0, dayOpt);
      left -= share;
    });
  return real;
}
function membDeepAddConcessionTier(st, amount, tier, dayOpt) { /* dayOpt：会员日补跑时让利落会员日那个月 */
  amount = Math.round(amount || 0);
  if (!(amount > 0)) return;
  var mk = membMonthKey((typeof dayOpt === 'number') ? dayOpt : membDay());
  if (st.concession.monthKey !== mk) { st.concession.monthKey = mk; st.concession.monthYuan = 0; }
  st.concession.monthYuan = membR2(st.concession.monthYuan + amount);
  st.concession.totalYuan = membR2(st.concession.totalYuan + amount);
  st.concession.byTier[tier] = membR2((st.concession.byTier[tier] || 0) + amount);
}

/* ---- 分等级定规矩自己招呼 ---- */
function membAutoEligible(st, tier, trigger, freqDays) {
  var active = membDeepActiveTier(st, tier);
  if (trigger === 'quiet') {
    if (tier === 'normal') return Math.round(active * MEMB_PARAMS.sleepInflowRate.normal * 30);
    /* 银卡以上招呼「快要不来」那批人；已经派下去正在招呼的单
     * 占住的人不重复找，还没派的单可以由这轮招呼接手（跑完把
     * 单上的人数同步减掉，见 membAutoRunDay）。 */
    return MEMB_SEGS.reduce(function (n, sg) {
      var pool = st.churn && st.churn.pool[sg + '|' + tier];
      var busy = st.churnWatch.filter(function (t) {
        return t.batchId === sg + '|' + tier && t.state === '处理中';
      }).reduce(function (m, t) { return m + (t.count || 0); }, 0);
      return n + Math.max(0, (pool ? pool.count : 0) - busy);
    }, 0);
  }
  if (trigger === 'birthday') return Math.round(active / 365 * freqDays);
  if (trigger === 'points') {
    var out = membPointsOutstanding(st);
    if (!(out > 0) || !(st.total > 0)) return 0;
    return Math.round(active * Math.min(0.10, (out / st.total) / 500));
  }
  return Math.round(active * 0.01); // regular：平常问候只找一小批
}
function membAutoPlan(tier, dayOverride) {
  if (MEMB_TIERS.indexOf(tier) < 0) return null;
  var st = memberState();
  var rule = st.deep.auto.rules[tier];
  var day = (typeof dayOverride === 'number') ? dayOverride : membDay();
  var def = MEMB_PARAMS.autoTriggers[rule.trigger];
  var mk = membMonthKey(day);
  var spentMonth = (rule.monthKey === mk) ? rule.spentMonth : 0;
  var budgetLeft = Math.max(0, rule.budgetCap - spentMonth);
  var eligible = membAutoEligible(st, tier, rule.trigger, rule.freqDays);
  var rate = def.rate[tier];
  var couponEach = (rule.trigger === 'birthday' ? MEMB_PARAMS.birthdayCoupon[tier] : MEMB_PARAMS.recallCoupon[tier]);
  var ticket = MEMB_PARAMS.recallTicket[tier];
  /* 每招呼一人的全成本：招呼费 + 回来的人的券与食材，预算按全成本卡 */
  var perCost = def.touchEach + rate * (couponEach + ticket * MEMB_PARAMS.foodCostRate);
  var targeted = Math.min(eligible, MEMB_PARAMS.autoCap[tier], Math.round(eligible * def.slice));
  if (perCost > 0) targeted = Math.min(targeted, Math.floor(budgetLeft / perCost));
  targeted = Math.max(0, targeted);
  var returned = Math.floor(targeted * rate);
  var touch = Math.round(targeted * def.touchEach);
  var coupon = returned * couponEach;
  var spend = returned * ticket;
  var food = Math.round(spend * MEMB_PARAMS.foodCostRate);
  return {
    tier: tier, tierName: MEMB_TIER_NAMES[tier], enabled: rule.enabled,
    trigger: rule.trigger, triggerName: def.name, freqDays: rule.freqDays,
    budgetCap: rule.budgetCap, budgetLeft: budgetLeft, spentMonth: spentMonth,
    eligible: eligible, targeted: targeted, rate: rate, returned: returned,
    touch: touch, coupon: coupon, upfront: touch + coupon,
    spend: spend, food: food, totalCost: touch + coupon + food,
    net: spend - touch - coupon - food,
    nextDay: rule.lastRunDay + rule.freqDays, lastRunDay: rule.lastRunDay,
    runs: rule.runs, returnedTotal: rule.returned,
  };
}
function membAutoPreview(tier, opts) {
  if (MEMB_TIERS.indexOf(tier) < 0) return { ok: false, reason: '没这个等级' };
  opts = opts || {};
  if (opts.trigger != null && !MEMB_PARAMS.autoTriggers[opts.trigger]) return { ok: false, reason: '没这种招呼时机' };
  if (opts.freqDays != null && !(opts.freqDays >= 1 && opts.freqDays <= 30)) return { ok: false, reason: '至少隔 1 天、最多隔 30 天招呼一轮' };
  if (opts.budgetCap != null && !(opts.budgetCap >= 0 && opts.budgetCap <= 200000)) return { ok: false, reason: '每月最多花的钱要在 ¥0 到 ¥200,000 之间' };
  return { ok: true, plan: membAutoPlan(tier) };
}
function membAutoSet(tier, opts) {
  var pre = membAutoPreview(tier, opts);
  if (!pre.ok) return pre;
  opts = opts || {};
  var st = memberState();
  var rule = st.deep.auto.rules[tier];
  if (opts.trigger != null) rule.trigger = opts.trigger;
  if (opts.freqDays != null) rule.freqDays = Math.round(opts.freqDays);
  if (opts.budgetCap != null) rule.budgetCap = Math.round(opts.budgetCap);
  if (typeof opts.enabled === 'boolean') {
    if (opts.enabled && !rule.enabled) rule.lastRunDay = membDay() - rule.freqDays; // 开了明天起按规矩跑，今天不抢跑
    rule.enabled = opts.enabled;
  }
  var plan = membAutoPlan(tier);
  membLog(st, '会员招呼规矩', MEMB_TIER_NAMES[tier] + (rule.enabled
    ? '定下规矩：' + plan.triggerName + '，至少隔 ' + rule.freqDays + ' 天一轮，每月最多花 ' + membMoney(rule.budgetCap)
    : '先停一停，不再自己招呼'));
  return { ok: true, plan: plan, note: MEMB_TIER_NAMES[tier] + (rule.enabled ? '的招呼规矩定好了' : '的招呼先停了') };
}
function membAutoConfirmText(tier, opts) {
  opts = opts || {};
  var st = memberState();
  var rule = st.deep.auto.rules[tier];
  if (opts.enabled === false) return '先停一停' + MEMB_TIER_NAMES[tier] + '的招呼？\n停了之后客服不再按规矩招呼他们，已经花出去的钱不退，想招呼时再开就行。';
  var trigger = opts.trigger || rule.trigger;
  var freq = opts.freqDays || rule.freqDays;
  var budget = (opts.budgetCap != null) ? opts.budgetCap : rule.budgetCap;
  return '给' + MEMB_TIER_NAMES[tier] + '定招呼规矩？\n' +
    MEMB_PARAMS.autoTriggers[trigger].name + '，至少隔 ' + freq + ' 天招呼一轮，每月最多花 ' + membMoney(budget) +
    '（招呼、回店券和食材都算在内，到了上限就少找人或停一停，绝不超支）。\n' +
    '回来的人多花的钱真进账，券只按真回来的人算。随时能暂停。';
}
function membAutoRunDay(st, day) {
  var ran = [];
  MEMB_TIERS.forEach(function (tier) {
    var rule = st.deep.auto.rules[tier];
    if (!rule.enabled) return;
    if (day - rule.lastRunDay < rule.freqDays) return;
    var mk = membMonthKey(day);
    if (rule.monthKey !== mk) { rule.monthKey = mk; rule.spentMonth = 0; }
    var plan = membAutoPlan(tier, day);
    if (plan.targeted < MEMB_PARAMS.autoMinTargeted || plan.returned <= 0) {
      rule.lastSkipDay = day;
      rule.lastSkipReason = plan.budgetLeft <= 0 ? '这个月的钱花到上限了' : '眼下没多少人需要招呼';
      return;
    }
    if (membCash() < plan.upfront) {
      rule.lastSkipDay = day; rule.lastSkipReason = '手头现金不够，这一轮先不招呼';
      return;
    }
    if (!membDeepPay(plan.upfront, MEMB_TIER_NAMES[tier] + '招呼与回店券')) {
      rule.lastSkipDay = day; rule.lastSkipReason = '现金没付出去，这一轮先不招呼';
      return;
    }
    membDeepEarn(plan.spend, MEMB_TIER_NAMES[tier] + '被招呼回来消费');
    membDeepPay(plan.food, MEMB_TIER_NAMES[tier] + '回来消费食材');
    membDeepBookSpendTier(st, tier, plan.spend, plan.coupon, day);
    if (rule.trigger === 'quiet' && tier !== 'normal') {
      /* 回来的人离开「快要不来」那批；招呼过的人从还没派的回访
       * 单上同步减掉，同一批人不两头招呼。按各批人数占比分摊。 */
      var poolTot = MEMB_SEGS.reduce(function (n, sg) {
        var p = st.churn && st.churn.pool[sg + '|' + tier];
        return n + (p ? p.count : 0);
      }, 0);
      var leftBack = plan.returned, leftTouch = plan.targeted;
      MEMB_SEGS.forEach(function (sg, i) {
        var pool = st.churn && st.churn.pool[sg + '|' + tier];
        if (!pool || poolTot <= 0) return;
        var last = i === MEMB_SEGS.length - 1;
        var backShare = last ? leftBack : Math.round(plan.returned * pool.count / poolTot);
        var touchShare = last ? leftTouch : Math.round(plan.targeted * pool.count / poolTot);
        backShare = Math.max(0, Math.min(leftBack, pool.count, backShare));
        pool.count -= backShare; leftBack -= backShare;
        touchShare = Math.max(0, Math.min(leftTouch, touchShare));
        leftTouch -= touchShare;
        st.churnWatch.forEach(function (t) {
          if (touchShare <= 0) return;
          if (t.batchId === sg + '|' + tier && t.state === '待处理') {
            var cut = Math.min(t.count, touchShare);
            t.count -= cut; touchShare -= cut;
          }
        });
      });
    }
    rule.lastRunDay = day; rule.runs += 1;
    rule.targeted += plan.targeted; rule.returned += plan.returned;
    rule.spentMonth += plan.totalCost;
    membDeepAdd(st, 'auto', { spend: plan.spend, cost: plan.touch, coupon: plan.coupon, food: plan.food, returned: plan.returned, runs: 1 });
    ran.push(plan);
  });
  if (ran.length) {
    var tN = ran.reduce(function (n, p) { return n + p.targeted; }, 0);
    var rN = ran.reduce(function (n, p) { return n + p.returned; }, 0);
    var sN = ran.reduce(function (n, p) { return n + p.spend; }, 0);
    membLog(st, '会员招呼', '按规矩招呼了 ' + tN.toLocaleString() + ' 位会员，' + rN.toLocaleString() + ' 人回来花了 ' + membMoney(sN), day);
  }
  return ran;
}
/* ---- 按门店 / 商圈建会员群 ---- */
function membPrivGroupOptions() {
  var st = memberState();
  var stores = membStores();
  var totalRev = stores.reduce(function (n, s) { return n + (s.revenue || 0); }, 0);
  function membersOf(list) {
    var rev = list.reduce(function (n, s) { return n + (s.revenue || 0); }, 0);
    var share = totalRev > 0 ? rev / totalRev : (stores.length ? list.length / stores.length : 0);
    return Math.max(200, Math.min(MEMB_PARAMS.privGroupCapPerStore * list.length,
      Math.round(st.total * share * MEMB_PARAMS.groupJoinRate)));
  }
  var out = stores.map(function (s) {
    return {
      key: 'store:' + s.id, scope: 'store', name: (s.name || ('门店' + s.id)) + '会员群',
      storeIds: [s.id], storeNames: [s.name || ('门店' + s.id)],
      members: membersOf([s]), createCost: MEMB_PARAMS.privGroupCreateBase,
      exists: !!st.deep.groups.byKey['store:' + s.id],
    };
  });
  var zones = {}, order = [];
  stores.forEach(function (s) {
    var zk = (s.city || '本地') + '|' + (s.zone || s.city || '本地');
    if (!zones[zk]) { zones[zk] = []; order.push(zk); }
    zones[zk].push(s);
  });
  order.forEach(function (zk) {
    var list = zones[zk];
    if (list.length < 2) return;
    var zoneName = list[0].zone || list[0].city || '本地';
    out.push({
      key: 'zone:' + zk, scope: 'zone', name: zoneName + '会员群',
      storeIds: list.map(function (s) { return s.id; }),
      storeNames: list.map(function (s) { return s.name || ('门店' + s.id); }),
      members: membersOf(list),
      createCost: MEMB_PARAMS.privGroupCreateBase + MEMB_PARAMS.privGroupCreatePerStore * (list.length - 1),
      exists: !!st.deep.groups.byKey['zone:' + zk],
    });
  });
  return out;
}
function membPrivGroupPreview(key) {
  var opt = membPrivGroupOptions().filter(function (o) { return o.key === key; })[0];
  if (!opt) return { ok: false, reason: '还没有这家店，先开店再建群' };
  if (opt.exists) return { ok: false, plan: opt, reason: opt.name + '已经建好了，去群里张罗就行' };
  if (membCash() < opt.createCost) {
    return { ok: false, plan: opt, reason: '手头现金只有 ' + membMoney(membCash()) + '，建这个群要先花 ' + membMoney(opt.createCost) + '，先等现金回上来' };
  }
  return { ok: true, plan: opt };
}
function membPrivGroupConfirmText(key) {
  var pre = membPrivGroupPreview(key);
  if (!pre.plan) return '';
  var p = pre.plan;
  return '建' + p.name + '？\n' +
    '把' + p.storeNames.join('、') + '的常客拉进群，预计群里约 ' + p.members.toLocaleString() + ' 位会员，建群先花 ' +
    membMoney(p.createCost) + ' 现金（拉人、定群规、店长培训）。\n' +
    '之后每天维护群也要花一点钱，群里热闹时常客会多来，冷清了就得张罗专属券或拼一单把人气带回来。';
}
function membPrivGroupCreate(key) {
  var pre = membPrivGroupPreview(key);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var p = pre.plan;
  if (!membDeepPay(p.createCost, '建' + p.name)) return { ok: false, plan: p, reason: '现金没付出去，这个群先不建了' };
  var day = membDay();
  st.deep.groups.seq += 1;
  var g = {
    id: 'pgrp-' + st.deep.groups.seq, key: p.key, scope: p.scope, name: p.name,
    storeIds: p.storeIds.slice(), storeNames: p.storeNames.slice(),
    members: p.members, activity: MEMB_PARAMS.privGroupActivitySeed,
    createdDay: day, lastActionDay: -10000, lastDailyDay: day, kindLastDay: {},
    runs: 0, ordersTotal: 0, unpaidYuan: 0,
    costTotal: p.createCost, spendTotal: 0, foodTotal: 0, couponTotal: 0, concessionTotal: 0,
  };
  st.deep.groups.byKey[p.key] = g;
  membDeepAdd(st, 'groups', { cost: p.createCost, runs: 1 });
  membLog(st, '会员群', p.name + '建好了，群里约 ' + p.members.toLocaleString() + ' 位会员，花了 ' + membMoney(p.createCost));
  return { ok: true, plan: p, group: g, note: p.name + '建好了，群里约 ' + p.members.toLocaleString() + ' 位会员' };
}
function membPrivGroupList() {
  var st = memberState();
  return Object.keys(st.deep.groups.byKey).map(function (k) { return st.deep.groups.byKey[k]; })
    .sort(function (a, b) { return a.createdDay - b.createdDay; });
}
function membPrivGroupPlan(key, kind) {
  var def = MEMB_PARAMS.privGroupKinds[kind];
  if (!def) return null;
  var st = memberState();
  var g = st.deep.groups.byKey[key];
  if (!g) return null;
  var day = membDay();
  var last = (typeof g.kindLastDay[kind] === 'number') ? g.kindLastDay[kind] : -10000;
  var since = day - last;
  var repeat = since < 30 ? 0.7 : (since < 60 ? 0.85 : 1);
  var warm = g.activity < MEMB_PARAMS.groupDead ? 0.5 : (0.5 + g.activity / 100);
  var orders = Math.round(g.members * def.orderRate * warm * repeat);
  var gross = orders * def.ticket;
  var concession = Math.round(gross * def.concessionRate);
  var spend = gross - concession; // 拼团价让掉的那部分不进现金，只记让利
  var coupon = orders * def.couponEach;
  var food = Math.round(gross * MEMB_PARAMS.foodCostRate);
  return {
    key: key, groupName: g.name, kind: kind, kindName: def.name,
    members: g.members, activity: g.activity, orders: orders,
    gross: gross, spend: spend, concession: concession, coupon: coupon,
    opsCost: def.opsCost, food: food,
    upfront: def.opsCost + coupon,
    net: spend - def.opsCost - coupon - food,
    cooldownDays: def.cooldownDays,
    cooldownLeft: Math.max(0, def.cooldownDays - since),
  };
}
function membPrivGroupActionPreview(key, kind) {
  if (!MEMB_PARAMS.privGroupKinds[kind]) return { ok: false, reason: '没这件事' };
  var plan = membPrivGroupPlan(key, kind);
  if (!plan) return { ok: false, reason: '这个群还没建，先建群再张罗' };
  if (plan.cooldownLeft > 0) {
    return { ok: false, plan: plan, cooldownLeft: plan.cooldownLeft, reason: plan.groupName + '刚办过' + plan.kindName + '，歇 ' + plan.cooldownLeft + ' 天再办，群友也需要缓一缓' };
  }
  if (membCash() < plan.upfront) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，办' + plan.kindName + '要先花 ' + membMoney(plan.upfront) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membPrivGroupActionConfirmText(key, kind) {
  var plan = membPrivGroupPlan(key, kind);
  if (!plan) return '';
  return '在' + plan.groupName + '办' + plan.kindName + '？\n' +
    '群里约 ' + plan.members.toLocaleString() + ' 位会员，先花 ' + membMoney(plan.upfront) + ' 现金' +
    (plan.coupon > 0 ? '（张罗 ' + membMoney(plan.opsCost) + '，专属券只算真来的人 ' + membMoney(plan.coupon) + '）' : '') +
    '，预计约 ' + plan.orders.toLocaleString() + ' 位群友多来一趟，花约 ' + membMoney(plan.gross) +
    (plan.concession > 0 ? '，拼团价让掉约 ' + membMoney(plan.concession) : '') +
    '，食材约 ' + membMoney(plan.food) + '。\n办完歇 ' + plan.cooldownDays + ' 天才能再办同一件。';
}
function membPrivGroupAction(key, kind) {
  var pre = membPrivGroupActionPreview(key, kind);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  var g = st.deep.groups.byKey[key];
  var def = MEMB_PARAMS.privGroupKinds[kind];
  if (!membDeepPay(plan.upfront, plan.groupName + plan.kindName)) {
    return { ok: false, plan: plan, reason: '现金没付出去，这件事先不办了' };
  }
  membDeepEarn(plan.spend, plan.groupName + plan.kindName + '回店消费');
  membDeepPay(plan.food, plan.groupName + plan.kindName + '食材');
  membDeepBookSpendAll(st, plan.spend, plan.coupon);
  if (plan.concession > 0) membAddConcession(st, plan.concession);
  var day = membDay();
  g.activity = Math.min(100, Math.round((g.activity + def.activityGain) * 100) / 100);
  g.lastActionDay = day; g.kindLastDay[kind] = day; g.runs += 1;
  g.ordersTotal += plan.orders;
  g.costTotal += plan.opsCost; g.spendTotal += plan.spend; g.foodTotal += plan.food;
  g.couponTotal += plan.coupon; g.concessionTotal += plan.concession;
  membDeepAdd(st, 'groups', { spend: plan.spend, cost: plan.opsCost, coupon: plan.coupon, food: plan.food, concession: plan.concession, returned: plan.orders, runs: 1 });
  g.storeIds.forEach(function (sid) {
    membImpulse(sid, kind === 'groupBuy' ? 'family' : 'office', 0.6, 1);
  });
  membLog(st, '会员群', plan.groupName + '办了' + plan.kindName + '，约 ' + plan.orders.toLocaleString() + ' 位群友多来一趟，花了 ' + membMoney(plan.gross) + '，群里热闹了些');
  return { ok: true, plan: plan, note: plan.groupName + '办了' + plan.kindName + '，约 ' + plan.orders.toLocaleString() + ' 位群友多来一趟' };
}
function membPrivGroupDaily(st, day, skipOrganic) {
  Object.keys(st.deep.groups.byKey).forEach(function (k) {
    var g = st.deep.groups.byKey[k];
    if (day <= g.createdDay || g.lastDailyDay >= day) return;
    g.lastDailyDay = day;
    g.activity = Math.max(MEMB_PARAMS.privGroupActivityFloor,
      Math.round((g.activity - MEMB_PARAMS.privGroupDecayPerDay) * 100) / 100);
    var upkeep = Math.min(MEMB_PARAMS.privGroupUpkeepCap,
      Math.round(MEMB_PARAMS.privGroupUpkeepBase + g.members * MEMB_PARAMS.privGroupUpkeepPerMember));
    var orders = 0, spend = 0, coupon = 0, food = 0;
    if (!skipOrganic) {
      var warm = g.activity < MEMB_PARAMS.groupDead ? 0.5 : (0.5 + g.activity / 100);
      orders = Math.floor(g.members * MEMB_PARAMS.privGroupDailyRate * warm);
      spend = orders * 46;
      coupon = Math.round(spend * MEMB_PARAMS.privGroupDailyCouponRate);
      food = Math.round(spend * MEMB_PARAMS.foodCostRate);
    }
    if (spend > 0) membDeepEarn(spend, g.name + '群友回店消费');
    var due = upkeep + coupon + food + (g.unpaidYuan || 0);
    var paid = 0;
    if (due > 0 && membCash() >= due) { if (membDeepPay(due, g.name + '日常维护与群友消费食材')) paid = due; }
    else if (due > 0 && membCash() > 0) {
      var part = Math.floor(membCash());
      if (part > 0 && membDeepPay(part, g.name + '日常维护与群友消费食材')) paid = part;
    }
    g.unpaidYuan = due - paid;
    /* 账按应付记（欠下的记在群上，明天先还），现金没付足时净现金
     * 与现金差额就是 unpaidYuan，不藏账。 */
    if (spend > 0) membDeepBookSpendAll(st, spend, coupon, day);
    g.ordersTotal += orders;
    g.costTotal += upkeep; g.spendTotal += spend; g.foodTotal += food; g.couponTotal += coupon;
    membDeepAdd(st, 'groups', { spend: spend, cost: upkeep, coupon: coupon, food: food, returned: orders, runs: 0 });
  });
}

/* ---- 每月固定会员日 ---- */
function membMemberDayNextDay(dayOfMonth, fromDay) {
  var dt = membDateOf(fromDay);
  var y = dt.getFullYear(), m = dt.getMonth();
  for (var i = 0; i < 3; i++) {
    var cand = new Date(y, m + i, dayOfMonth);
    var base = new Date(2026, 4, 4);
    var candDay = 1 + Math.round((Date.UTC(cand.getFullYear(), cand.getMonth(), cand.getDate()) - Date.UTC(2026, 4, 4)) / 86400000);
    if (candDay > fromDay) return candDay;
  }
  return fromDay + 30;
}
function membMemberDayPlan(opts) {
  var st = memberState();
  var md = st.deep.memberDay;
  opts = opts || {};
  var cfg = {
    dayOfMonth: (opts.dayOfMonth != null) ? opts.dayOfMonth : md.dayOfMonth,
    extraDiscount: (opts.extraDiscount != null) ? opts.extraDiscount : md.extraDiscount,
    doublePoints: (opts.doublePoints != null) ? !!opts.doublePoints : md.doublePoints,
    exclusiveDish: (opts.exclusiveDish != null) ? !!opts.exclusiveDish : md.exclusiveDish,
  };
  var rows = MEMB_TIERS.map(function (t) {
    var active = membDeepActiveTier(st, t);
    var perk = 1 + cfg.extraDiscount * 2 + (cfg.doublePoints ? 0.12 : 0) +
      (cfg.exclusiveDish ? ((t === 'gold' || t === 'black') ? 0.15 : 0.03) : 0);
    var people = Math.round(active * MEMB_PARAMS.memberDayRate[t] * perk);
    var gross = people * MEMB_PARAMS.recallTicket[t];
    var concession = Math.round(gross * cfg.extraDiscount);
    var paid = gross - concession;
    var extraPoints = cfg.doublePoints ? Math.floor(paid * MEMB_PARAMS.pointsPerYuan * MEMB_PARAMS.pointsMult[t]) : 0;
    return { tier: t, tierName: MEMB_TIER_NAMES[t], active: active, people: people, gross: gross, concession: concession, paid: paid, extraPoints: extraPoints };
  });
  var gross = rows.reduce(function (n, r) { return n + r.gross; }, 0);
  var concession = rows.reduce(function (n, r) { return n + r.concession; }, 0);
  var paid = rows.reduce(function (n, r) { return n + r.paid; }, 0);
  var people = rows.reduce(function (n, r) { return n + r.people; }, 0);
  var extraPoints = rows.reduce(function (n, r) { return n + r.extraPoints; }, 0);
  var prep = Math.min(MEMB_PARAMS.memberDayPrepCap,
    MEMB_PARAMS.memberDayPrepBase + MEMB_PARAMS.memberDayPrepPerStore * membStores().length);
  var food = Math.round(gross * MEMB_PARAMS.foodCostRate);
  return {
    enabled: md.enabled, dayOfMonth: cfg.dayOfMonth,
    extraDiscount: cfg.extraDiscount, doublePoints: cfg.doublePoints, exclusiveDish: cfg.exclusiveDish,
    nextDay: membMemberDayNextDay(cfg.dayOfMonth, membDay()),
    rows: rows, people: people, gross: gross, concession: concession, paid: paid,
    extraPoints: extraPoints, prep: prep, food: food,
    net: paid - prep - food,
    last: md.history.length ? md.history[md.history.length - 1] : null,
  };
}
function membMemberDayPreview(opts) {
  opts = opts || {};
  if (opts.dayOfMonth != null && !(opts.dayOfMonth >= 1 && opts.dayOfMonth <= 28)) {
    return { ok: false, reason: '会员日定在每月 1 到 28 日之间，避开月末大小月' };
  }
  if (opts.extraDiscount != null && [0, 0.05, 0.10].indexOf(opts.extraDiscount) < 0) {
    return { ok: false, reason: '会员日多打折只有不多打、多打九五折、多打九折三档' };
  }
  return { ok: true, plan: membMemberDayPlan(opts) };
}
function membMemberDaySet(opts) {
  var pre = membMemberDayPreview(opts);
  if (!pre.ok) return pre;
  opts = opts || {};
  var st = memberState();
  var md = st.deep.memberDay;
  if (opts.dayOfMonth != null) md.dayOfMonth = Math.round(opts.dayOfMonth);
  if (opts.extraDiscount != null) md.extraDiscount = opts.extraDiscount;
  if (opts.doublePoints != null) md.doublePoints = !!opts.doublePoints;
  if (opts.exclusiveDish != null) md.exclusiveDish = !!opts.exclusiveDish;
  if (typeof opts.enabled === 'boolean') {
    if (opts.enabled && !md.enabled) md.enabledDay = membDay();
    md.enabled = opts.enabled;
  }
  var plan = membMemberDayPlan();
  membLog(st, '会员日', md.enabled
    ? '会员日定在每月 ' + md.dayOfMonth + ' 日，下一次是' + membFmtDate(plan.nextDay)
    : '会员日先停一停');
  return { ok: true, plan: plan, note: md.enabled ? '会员日定好了，下一次是' + membFmtDate(plan.nextDay) : '会员日先停了' };
}
function membMemberDayConfirmText(opts) {
  opts = opts || {};
  var plan = membMemberDayPlan(opts);
  if (opts.enabled === false) return '先停一停会员日？\n停了之后每月那天不再多打折、双倍积分和专属菜，已经办过的账不变，想办时再开就行。';
  var perks = [];
  if (plan.extraDiscount > 0) perks.push('多打' + (plan.extraDiscount === 0.10 ? '九折' : '九五折'));
  if (plan.doublePoints) perks.push('双倍积分');
  if (plan.exclusiveDish) perks.push('金卡黑金专属菜');
  return '每月 ' + plan.dayOfMonth + ' 日办会员日？\n' +
    '下一次是' + membFmtDate(plan.nextDay) + (perks.length ? '，那天' + perks.join('、') : '，那天照常') +
    '。预计多回来约 ' + plan.people.toLocaleString() + ' 位会员、多花约 ' + membMoney(plan.gross) +
    (plan.concession > 0 ? '，多打折让掉约 ' + membMoney(plan.concession) : '') +
    (plan.extraPoints > 0 ? '，多发约 ' + plan.extraPoints.toLocaleString() + ' 积分' : '') +
    '；备货宣传约 ' + membMoney(plan.prep) + '，食材约 ' + membMoney(plan.food) + '。\n' +
    '本来就会来的会员照常算门店的账，这里只算多回来的。会员日当天其他招呼停一停，不重复打扰。随时能暂停。';
}
function membMemberDaySettle(st, day) {
  var md = st.deep.memberDay;
  if (!md.enabled) return null;
  var dt = membDateOf(day);
  if (dt.getDate() !== md.dayOfMonth) return null;
  var mk = membMonthKey(day);
  if (md.lastSettledMonthKey === mk || day <= md.enabledDay) return null;
  md.lastSettledMonthKey = mk;
  var plan = membMemberDayPlan();
  if (membCash() < plan.prep || !membDeepPay(plan.prep, '会员日备货与宣传')) {
    var skipped = { day: day, monthKey: mk, skipped: true, people: 0, gross: 0, paid: 0, prep: 0, food: 0, concession: 0, extraPoints: 0, net: 0 };
    md.history.push(skipped);
    if (md.history.length > 24) md.history.splice(0, md.history.length - 24); /* v2.81 超长一次截断，不逐条 shift */
    membLog(st, '会员日', '这个月会员日手头现金不够备货，先不办了', day);
    return skipped;
  }
  membDeepEarn(plan.paid, '会员日多回来的会员消费');
  membDeepPay(plan.food, '会员日食材');
  plan.rows.forEach(function (r) {
    if (r.paid > 0) membDeepBookSpendTier(st, r.tier, r.paid, 0, day);
    if (r.concession > 0) membDeepAddConcessionTier(st, r.concession, r.tier, day);
  });
  if (plan.extraPoints > 0) membPointsIssue(plan.extraPoints, { day: day }); // 双倍积分批次落会员日那天
  var entry = {
    day: day, monthKey: mk, skipped: false, people: plan.people,
    gross: plan.gross, paid: plan.paid, prep: plan.prep, food: plan.food,
    concession: plan.concession, extraPoints: plan.extraPoints, net: plan.net,
    rows: plan.rows,
  };
  md.history.push(entry);
  if (md.history.length > 24) md.history.splice(0, md.history.length - 24); /* v2.81 超长一次截断，不逐条 shift */
  membDeepAdd(st, 'memberDay', { spend: plan.paid, cost: plan.prep, food: plan.food, concession: plan.concession, returned: plan.people, runs: 1 });
  membStores().forEach(function (s) { membImpulse(s.id, 'family', 0.8, 1); });
  membLog(st, '会员日', '会员日办完了，多回来约 ' + plan.people.toLocaleString() + ' 位会员，多花约 ' + membMoney(plan.gross) +
    (plan.concession > 0 ? '，多打折让掉 ' + membMoney(plan.concession) : '') +
    (plan.extraPoints > 0 ? '，多发了 ' + plan.extraPoints.toLocaleString() + ' 积分' : ''), day);
  return entry;
}
/* ---- 久没来的老会员，认真请一回 ---- */
function membWinbackRate(b, channel, tone) {
  var P = MEMB_PARAMS;
  var sleepFactor = Math.max(0.35, Math.exp(-Math.max(0, (b.sleepDays || P.sleepDays) - P.sleepDays) / 120));
  var decay = Math.pow(P.winbackDecay, b.winbackAttempts || 0);
  var rate = (P.recallBaseRate[b.tier] || 0.05) * sleepFactor * decay *
    P.winbackChannels[channel].rateMult * P.winbackTones[tone].rateMult;
  return Math.min(P.winbackRateCap, rate);
}
function membWinbackPlan(opts) {
  opts = opts || {};
  var budget = Math.round(+opts.budget || MEMB_PARAMS.winbackBudgets[1]);
  var channel = MEMB_PARAMS.winbackChannels[opts.channel] ? opts.channel : 'call';
  var tone = MEMB_PARAMS.winbackTones[opts.tone] ? opts.tone : 'gift';
  var st = memberState();
  var P = MEMB_PARAMS;
  var day = membDay();
  var ch = P.winbackChannels[channel], tn = P.winbackTones[tone];
  var locked = 0, lockedLeft = 0;
  var cands = st.sleep.filter(function (b) {
    if (!(b.count > 0)) return false;
    var left = P.recallBatchLockDays - (day - b.lastRecallDay);
    if (left > 0) { locked += b.count; lockedLeft = Math.max(lockedLeft, left); return false; }
    return true;
  }).sort(function (a, b2) {
    var ta = MEMB_TIERS.indexOf(a.tier), tb = MEMB_TIERS.indexOf(b2.tier);
    if (ta !== tb) return tb - ta;
    return (a.sleepDays || 0) - (b2.sleepDays || 0);
  });
  var rows = [], budgetLeft = budget, capLeft = P.winbackCap;
  cands.forEach(function (b) {
    if (budgetLeft <= 0 || capLeft <= 0) return;
    var rate = membWinbackRate(b, channel, tone);
    var ticket = P.recallTicket[b.tier];
    var couponEach = Math.min(Math.round((P.recallCoupon[b.tier] || 10) * tn.couponMult), Math.floor(ticket / 2));
    var perCost = ch.touchEach + rate * couponEach; // 预算含预计券钱，结账只按真回来的人出
    var targeted = Math.min(b.count, capLeft, Math.floor(budgetLeft / perCost));
    if (targeted <= 0) return;
    var returned = Math.floor(targeted * rate);
    var touch = Math.round(targeted * ch.touchEach);
    var coupon = returned * couponEach;
    rows.push({
      batchId: b.id, seg: b.seg, tier: b.tier, sleepDays: Math.round(b.sleepDays || P.sleepDays),
      targeted: targeted, rate: Math.round(rate * 10000) / 10000, returned: returned,
      couponEach: couponEach, coupon: coupon, touch: touch,
      spend: returned * ticket, food: Math.round(returned * ticket * P.foodCostRate),
    });
    budgetLeft -= (touch + coupon);
    capLeft -= targeted;
  });
  var sum = function (k) { return rows.reduce(function (n, r) { return n + r[k]; }, 0); };
  var targeted = sum('targeted'), returned = sum('returned');
  return {
    budget: budget, channel: channel, channelName: ch.name, tone: tone, toneName: tn.name,
    rows: rows, targeted: targeted, returned: returned,
    rate: targeted > 0 ? Math.round(returned / targeted * 10000) / 10000 : 0,
    touch: sum('touch'), coupon: sum('coupon'), spend: sum('spend'), food: sum('food'),
    estCost: sum('touch') + sum('coupon'),
    net: sum('spend') - sum('touch') - sum('coupon') - sum('food'),
    windowDays: P.winbackWindowDays, locked: locked, lockedLeft: lockedLeft,
  };
}
function membWinbackPreview(opts) {
  opts = opts || {};
  if (opts.channel != null && !MEMB_PARAMS.winbackChannels[opts.channel]) return { ok: false, reason: '没这种招呼法子' };
  if (opts.tone != null && !MEMB_PARAMS.winbackTones[opts.tone]) return { ok: false, reason: '没这种说法' };
  if (opts.budget != null && !(+opts.budget >= 1000 && +opts.budget <= 500000)) {
    return { ok: false, reason: '这一期的钱要在 ¥1,000 到 ¥500,000 之间' };
  }
  var plan = membWinbackPlan(opts);
  var st = memberState();
  var open = st.deep.winback.campaigns.filter(function (c) { return c.state === 'open'; })[0];
  if (open) return { ok: false, plan: plan, reason: '上一期认真请的老会员还在回店券有效期里，到' + membFmtDate(open.settleDay) + '结账看回来多少' };
  if (plan.targeted < MEMB_PARAMS.winbackMinTargeted) {
    if (plan.locked > 0 && plan.targeted <= 0) {
      return { ok: false, plan: plan, reason: '久没来的老会员刚被找过，歇 ' + plan.lockedLeft + ' 天再找他们，先别反复打扰' };
    }
    return { ok: false, plan: plan, reason: '这点钱只够找 ' + plan.targeted.toLocaleString() + ' 人，太少了不值得认真办一期，把预算添一点' };
  }
  if (membCash() < plan.touch) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，招呼这一批人要先花 ' + membMoney(plan.touch) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membWinbackConfirmText(opts) {
  var plan = membWinbackPlan(opts);
  return '认真请久没来的老会员回来一回？\n' +
    '这一期最多花 ' + membMoney(plan.budget) + '，用' + plan.channelName + '、' + plan.toneName + '的说法，找 ' +
    plan.targeted.toLocaleString() + ' 位久没来的老会员，先花招呼钱 ' + membMoney(plan.touch) +
    '，回店券预计 ' + membMoney(plan.coupon) + '（只按真回来的人在结账时出）。\n' +
    '预计 ' + plan.windowDays + ' 天里约 ' + plan.returned.toLocaleString() + ' 人回来（约 ' +
    Math.round(plan.rate * 1000) / 10 + '%），回来的人大约花 ' + membMoney(plan.spend) + '，食材约 ' + membMoney(plan.food) +
    '。睡得越久的人越难请回来。\n找过的人 45 天内不再打扰，结完账会出一份复盘看值不值。';
}
function membWinbackStart(opts) {
  var pre = membWinbackPreview(opts);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  if (!membDeepPay(plan.touch, '认真请老会员回来（' + plan.channelName + '）')) {
    return { ok: false, plan: plan, reason: '现金没付出去，这一期先不办了' };
  }
  var day = membDay();
  plan.rows.forEach(function (r) {
    var b = st.sleep.filter(function (x) { return x.id === r.batchId; })[0];
    if (b) { b.lastRecallDay = day; b.recalls += 1; b.winbackAttempts = (b.winbackAttempts || 0) + 1; }
  });
  st.deep.winback.seq += 1;
  var camp = {
    id: 'winback-' + st.deep.winback.seq, state: 'open',
    startDay: day, settleDay: day + plan.windowDays, settledDay: null,
    budget: plan.budget, channel: plan.channel, channelName: plan.channelName,
    tone: plan.tone, toneName: plan.toneName,
    targeted: plan.targeted, estReturned: plan.returned, estRate: plan.rate,
    touch: plan.touch, estCoupon: plan.coupon, estSpend: plan.spend, estFood: plan.food,
    rows: plan.rows, report: null,
  };
  st.deep.winback.campaigns.push(camp);
  while (st.deep.winback.campaigns.length > 24) {
    var idx = -1;
    for (var i = 0; i < st.deep.winback.campaigns.length; i++) {
      if (st.deep.winback.campaigns[i].state !== 'open') { idx = i; break; }
    }
    if (idx < 0) break;
    st.deep.winback.campaigns.splice(idx, 1);
  }
  st.deep.winback.lastDay = day;
  membDeepAdd(st, 'winback', { cost: plan.touch, runs: 1 });
  membLog(st, '请老会员回来', '认真请了 ' + plan.targeted.toLocaleString() + ' 位久没来的老会员（' + plan.channelName + '、' +
    plan.toneName + '），先花招呼钱 ' + membMoney(plan.touch) + '，等他们这 ' + plan.windowDays + ' 天回来');
  return {
    ok: true, plan: plan, campaignId: camp.id,
    note: '已经认真招呼了 ' + plan.targeted.toLocaleString() + ' 位老会员，预计约 ' + plan.returned.toLocaleString() + ' 人回来',
  };
}
function membWinbackSettleCampaign(st, camp, day) {
  if (!camp || camp.state !== 'open') return null;
  camp.state = 'settled';
  camp.settledDay = day;
  var returned = 0, spend = 0, coupon = 0, food = 0;
  camp.rows.forEach(function (r) {
    var b = st.sleep.filter(function (x) { return x.id === r.batchId; })[0];
    var stillThere = b ? Math.min(1, b.count / Math.max(1, r.targeted)) : 0;
    /* 池里的人已被别的活动请走的，这边同比少算，消费不重复记 */
    var back = Math.min(b ? b.count : 0, Math.floor(r.returned * stillThere));
    if (b && back > 0) { b.count -= back; b.returnedTotal += back; }
    var rowSpend = back * MEMB_PARAMS.recallTicket[r.tier];
    var rowCoupon = back * r.couponEach;
    var rowFood = Math.round(rowSpend * MEMB_PARAMS.foodCostRate);
    if (rowSpend > 0) membDeepBookSpendTier(st, r.tier, rowSpend, rowCoupon, day);
    returned += back; spend += rowSpend; coupon += rowCoupon; food += rowFood;
    r.actualReturned = back; r.actualSpend = rowSpend; r.actualCoupon = rowCoupon; r.actualFood = rowFood;
  });
  if (spend > 0) membDeepEarn(spend, '认真请回来的老会员消费');
  if (coupon + food > 0) membDeepPay(coupon + food, '认真请老会员回来的回店券与食材');
  var net = spend - camp.touch - coupon - food;
  var rate = camp.targeted > 0 ? returned / camp.targeted : 0;
  camp.report = {
    targeted: camp.targeted, returned: returned,
    rate: Math.round(rate * 10000) / 10000,
    estReturned: camp.estReturned, estRate: camp.estRate,
    touch: camp.touch, coupon: coupon, food: food, spend: spend, net: net,
    costPerReturned: returned > 0 ? Math.round((camp.touch + coupon + food) / returned) : 0,
    verdict: returned <= 0 ? '这一期没请回来人，钱白花了，下次换个说法或等新一批人沉下来再请'
      : net >= 0 ? '这一期值：回来的人花的钱盖住了招呼、券和食材'
      : '这一期没盖住成本，但回来的人又热乎起来了，往后还会来',
    settledDay: day,
  };
  membDeepAdd(st, 'winback', { spend: spend, coupon: coupon, food: food, returned: returned, runs: 0 });
  membLog(st, '请老会员回来', '这一期认真请的老会员里，' + returned.toLocaleString() + ' 人真回来了，一共花了 ' +
    membMoney(spend) + '，净约 ' + (net >= 0 ? '多赚 ' + membMoney(net) : '亏 ' + membMoney(-net)), day);
  membSyncCustomers(st);
  return camp;
}
function membWinbackList() {
  return memberState().deep.winback.campaigns.slice().reverse();
}
function membDeepView() {
  var st = memberState();
  return {
    auto: MEMB_TIERS.map(function (t) { return membAutoPlan(t); }),
    groupOptions: membPrivGroupOptions(),
    groups: membPrivGroupList(),
    memberDay: membMemberDayPlan(),
    winback: membWinbackList(),
    totals: st.deep.totals,
  };
}
/* 日结：会员日先结（当天其他招呼停一停），再分等级招呼、群日常、
 * 认真请老会员到期复盘。快进逐日调用，不丢结算。 */
function membDeepDayTick(st, day) {
  membDeepEnsure(st);
  st.deep.winback.campaigns.slice().forEach(function (c) {
    if (c.state === 'open' && day >= c.settleDay) membWinbackSettleCampaign(st, c, day);
  });
  var mdEntry = membMemberDaySettle(st, day);
  var isMemberDay = !!(mdEntry && !mdEntry.skipped);
  if (!isMemberDay) membAutoRunDay(st, day);
  membPrivGroupDaily(st, day, isMemberDay);
  return st;
}
/* ================= v2.78 积分快作废处置 =================
 * 放满两年（pointsExpireDays）的积分此前只会悄悄作废，expireWarnDays
 * 的 60 天提醒一直没接上。现在这批分提前摆到台面上，玩家二选一：
 * 提醒会员回来用掉，或给这批分延期三个月；都不办照旧作废、数字
 * 与从前逐位一致。账只认增量：回来的人多花的钱真进现金、食材真
 * 出账，用掉的分只从这批快作废的分里扣（不吃还早的分），积分账
 * 与让利账同额动；同一批分只提醒一次、只延期一次，防重复算。 */
function membPointsDueTotals() {
  return { runs: 0, cost: 0, spend: 0, cashIn: 0, food: 0, redeemedPoints: 0, concession: 0, returned: 0, repeatReturned: 0, extendedPoints: 0, expireHurtRuns: 0, expireHurtPoints: 0, netCash: 0 };
}
function membPointsDueSeed() {
  return { lastDay: -10000, lastExpireHurtDay: -10000, seq: 0, campaigns: [], totals: membPointsDueTotals() };
}
/* 积分处置账清洗（v2.81 A7）：活动逐字段按计划公式封顶——
 * 负数核销不反增积分、超大 spend 不直变现金、null 活动丢弃。 */
function membPointsDueClean(st) {
  var P = MEMB_PARAMS;
  if (!_membIsObj(st.pointsDue)) st.pointsDue = membPointsDueSeed();
  var pd = st.pointsDue;
  pd.lastDay = Math.floor(_membFin(pd.lastDay, -10000));
  pd.lastExpireHurtDay = Math.floor(_membFin(pd.lastExpireHurtDay, -10000)); /* v2.83 旧档无此字段 = 没伤过 */
  pd.campaigns = _membFilterTable(pd.campaigns, function (c) {
    return _membIsObj(c) && (c.kind === 'remind' || c.kind === 'repeat') &&
      typeof c.startDay === 'number' && isFinite(c.startDay) &&
      typeof c.settleDay === 'number' && isFinite(c.settleDay);
  });
  if (pd.campaigns.length > 24) pd.campaigns = pd.campaigns.slice(-24);
  pd.seq = Math.floor(_membNonNeg(pd.seq, pd.campaigns.length));
  if (!_membIsObj(pd.totals)) pd.totals = membPointsDueTotals();
  Object.keys(membPointsDueTotals()).forEach(function (k) {
    if (k === 'netCash') return;
    pd.totals[k] = _membNonNeg(pd.totals[k], 0);
  });
  pd.totals.concession = membR2(pd.totals.concession);
  pd.totals.netCash = pd.totals.cashIn - pd.totals.cost - pd.totals.food;
  var totalMembers = Math.max(0, Math.floor(_membNonNeg(st.total, 0)));
  pd.campaigns.forEach(function (c) {
    if (c.state !== 'open' && c.state !== 'settled') c.state = 'settled';
    c.startDay = Math.floor(c.startDay);
    var maxWindow = (c.kind === 'repeat') ? P.pointsDueRepeatDays : P.pointsDueWindowDays;
    c.settleDay = _membClampNum(Math.floor(c.settleDay), c.startDay, c.startDay + maxWindow, c.startDay);
    if (c.kind === 'remind') {
      c.points = Math.floor(_membNonNeg(c.points, 0));
      c.holders = Math.min(totalMembers, Math.floor(_membNonNeg(c.holders, 0)));
      var maxRate = P.pointsDueReturnBase + P.pointsDueReturnUrgency;
      c.returned = Math.min(Math.ceil(c.holders * maxRate), Math.floor(_membNonNeg(c.returned, 0)));
      c.spend = Math.min(c.returned * P.pointsDueTicket, _membNonNeg(c.spend, 0));
      c.redeemPoints = Math.min(c.points,
        Math.floor(c.returned * P.pointsDueHolderPoints * P.pointsDueUseRate),
        Math.floor(c.spend * P.pointsCashCap * P.pointsPerYuanValue),
        Math.floor(_membNonNeg(c.redeemPoints, 0)));
      c.food = Math.min(Math.round(c.spend * P.foodCostRate), _membNonNeg(c.food, 0));
      c.touch = Math.min(Math.round(c.holders * P.pointsDueTouchEach), _membNonNeg(c.touch, 0));
      c.repeatPeople = Math.min(Math.ceil(c.returned * P.pointsDueRepeatRate),
        Math.floor(_membNonNeg(c.repeatPeople, 0)));
      c.repeatSpend = Math.min(c.repeatPeople * P.pointsDueRepeatTicket, _membNonNeg(c.repeatSpend, 0));
      c.repeatFood = Math.min(Math.round(c.repeatSpend * P.foodCostRate), _membNonNeg(c.repeatFood, 0));
    } else {
      /* 再来一趟人数上限 = 会员总数 × 最高回来率 × 再来率（计划量级） */
      var maxPeople = Math.ceil(totalMembers *
        (P.pointsDueReturnBase + P.pointsDueReturnUrgency) * P.pointsDueRepeatRate);
      c.people = Math.min(maxPeople, Math.floor(_membNonNeg(c.people, 0)));
      c.spend = Math.min(c.people * P.pointsDueRepeatTicket, _membNonNeg(c.spend, 0));
      c.food = Math.min(Math.round(c.spend * P.foodCostRate), _membNonNeg(c.food, 0));
    }
  });
  return st;
}
function membPointsDueEnsure(st) {
  return membPointsDueClean(st);
}
/* 快作废的批次：60 天内作废、还有余量；提醒过的不能再提醒，
 * 延期过的不能再延期（两种处置各认各的标记，互不挡路）。 */
function membPointsDueLots(st, kind, day) {
  return (Array.isArray(st.pointsLots) ? st.pointsLots : []).filter(function (lot) {
    /* NaN 批次两比较皆 false 会被误放行，必须先验有限数（v2.81 A7） */
    if (!_membIsObj(lot) || typeof lot.day !== 'number' || !isFinite(lot.day) ||
        typeof lot.left !== 'number' || !isFinite(lot.left) || !(lot.left > 0)) return false;
    var daysLeft = lot.day + MEMB_PARAMS.pointsExpireDays - day;
    if (daysLeft < 0 || daysLeft > MEMB_PARAMS.expireWarnDays) return false;
    if (kind === 'remind' && typeof lot.dueRemindedDay === 'number' && isFinite(lot.dueRemindedDay)) return false;
    if (kind === 'extend' && lot.dueExtended) return false;
    return true;
  }).sort(function (a, b) { return a.day - b.day; });
}
function membPointsDuePlan(kind) {
  if (kind !== 'remind' && kind !== 'extend') return null;
  var st = memberState();
  var P = MEMB_PARAMS, day = membDay();
  var lots = membPointsDueLots(st, kind, day);
  var points = lots.reduce(function (n, l) { return n + l.left; }, 0);
  var valueYuan = membR2(points / P.pointsPerYuanValue);
  var holders = points > 0 ? Math.max(1, Math.min(st.total || 1, Math.round(points / P.pointsDueHolderPoints))) : 0;
  var minDaysLeft = lots.length ? lots[0].day + P.pointsExpireDays - day : null;
  var maxDaysLeft = lots.length ? lots[lots.length - 1].day + P.pointsExpireDays - day : null;
  var plan = {
    kind: kind, points: points, valueYuan: valueYuan, holders: holders,
    minDaysLeft: minDaysLeft, maxDaysLeft: maxDaysLeft,
    lots: lots.length, cooldownLeft: membPointsDueCooldownLeft(),
  };
  if (kind === 'remind') {
    var urgency = minDaysLeft == null ? 0 : 1 - minDaysLeft / P.expireWarnDays;
    plan.rate = Math.round((P.pointsDueReturnBase + P.pointsDueReturnUrgency * urgency) * 10000) / 10000;
    plan.returned = Math.floor(holders * plan.rate);
    plan.spend = plan.returned * P.pointsDueTicket;
    plan.redeemPoints = Math.min(points,
      Math.floor(plan.returned * P.pointsDueHolderPoints * P.pointsDueUseRate),
      Math.floor(plan.spend * P.pointsCashCap * P.pointsPerYuanValue));
    plan.redeemYuan = membR2(plan.redeemPoints / P.pointsPerYuanValue);
    plan.touch = Math.round(holders * P.pointsDueTouchEach);
    plan.upfront = plan.touch;
    plan.food = Math.round(plan.spend * P.foodCostRate);
    plan.cashIn = Math.round(plan.spend - plan.redeemYuan);
    plan.repeatPeople = Math.floor(plan.returned * P.pointsDueRepeatRate);
    plan.repeatSpend = plan.repeatPeople * P.pointsDueRepeatTicket;
    plan.repeatFood = Math.round(plan.repeatSpend * P.foodCostRate);
    plan.settleDay = lots.length ? Math.min(day + P.pointsDueWindowDays, lots[0].day + P.pointsExpireDays - 1) : day;
    plan.netCash = plan.cashIn + plan.repeatSpend - plan.touch - plan.food - plan.repeatFood;
  } else {
    plan.extendDays = P.pointsDueExtendDays;
    plan.cost = points > 0 ? Math.max(P.pointsDueExtendMinCost, Math.round(valueYuan * P.pointsDueExtendRate)) : 0;
    plan.upfront = plan.cost;
    plan.netCash = -plan.cost;
  }
  return plan;
}
function membPointsDueCooldownLeft() {
  var st = memberState();
  var left = MEMB_PARAMS.pointsDueCooldownDays - (membDay() - st.pointsDue.lastDay);
  return left > 0 ? left : 0;
}
/* 只读预检：没这回事 / 太少不值得 / 歇期 / 太赶 / 现金。拒绝零副作用。 */
function membPointsDuePreview(kind) {
  var plan = membPointsDuePlan(kind);
  if (!plan) return { ok: false, reason: '没这件事' };
  if (!(plan.points > 0)) {
    return { ok: false, plan: plan, reason: kind === 'extend'
      ? '眼下没有能延期的积分，要么还早，要么已经延过一次了'
      : '眼下没有快作废的积分，大家攒的分都还早' };
  }
  if (plan.points < MEMB_PARAMS.pointsDueMinPoints) {
    return { ok: false, plan: plan, reason: '快作废的只有 ' + plan.points.toLocaleString() + ' 分（值 ' + membMoney(plan.valueYuan) + '），还不值得专门招呼，等攒成一笔再说' };
  }
  if (plan.cooldownLeft > 0) {
    return { ok: false, plan: plan, cooldownLeft: plan.cooldownLeft, reason: '上一回刚为积分招呼过会员，歇 ' + plan.cooldownLeft + ' 天再办，免得人家嫌烦' };
  }
  if (kind === 'remind' && plan.minDaysLeft < 2) {
    return { ok: false, plan: plan, reason: '这批分明后天就作废了，现在提醒也来不及回来用；想留住就给它延期' };
  }
  if (membCash() < plan.upfront) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，办这件事要先花 ' + membMoney(plan.upfront) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membPointsDueConfirmText(kind) {
  var plan = membPointsDuePlan(kind);
  if (!plan) return '';
  if (kind === 'remind') {
    return '提醒会员回来把快作废的积分用掉？\n' +
      '有 ' + plan.points.toLocaleString() + ' 分（值 ' + membMoney(plan.valueYuan) + '）' + plan.minDaysLeft + ' 天内就要作废，约 ' + plan.holders.toLocaleString() + ' 位会员攒着。挨个提醒要先花 ' + membMoney(plan.touch) + '。\n' +
      '预计约 ' + plan.returned.toLocaleString() + ' 人回来吃一顿、一共花约 ' + membMoney(plan.spend) + '，用掉约 ' + plan.redeemPoints.toLocaleString() + ' 分抵账；回来的人里约 ' + plan.repeatPeople.toLocaleString() + ' 人三周内还会再来一趟。\n' +
      '没回来的人，他们的分到日子照样作废。';
  }
  return '给这批快作废的积分延期三个月？\n' +
    '有 ' + plan.points.toLocaleString() + ' 分（值 ' + membMoney(plan.valueYuan) + '）' + plan.minDaysLeft + ' 天内就要作废，约 ' + plan.holders.toLocaleString() + ' 位会员攒着。逐人改账、客服说明要花 ' + membMoney(plan.cost) + '。\n' +
    '延完这批分晚三个月作废，欠会员的账一分不少，日后真用掉时让利照记。同一批分只能延这一次。';
}
function membPointsDueImpulse(repMap, scale) {
  if (!(scale > 0)) return;
  membStores().forEach(function (s) {
    MEMB_SEGS.forEach(function (sg, i) {
      var d = (repMap[sg] || 0) * scale;
      if (d > 0) membImpulse(s.id, sg, d, [2, 1, 3, 2][i], 'campaign');
    });
  });
}
/* v2.83 积分白攒伤感情：没提醒过就整批作废、够一笔时才落。
 * 单一出口——只走 membImpulse（addImpulse）一口，客层轻重与
 * 封顶见参数区；一个月最多一回；宽限期内不伤；没门店时不
 * 记冷却（等开店了再说，不白白把这一回用掉）。返回约摸伤了
 * 多少位会员的心，没落返回 0。 */
function membPointsExpireHurt(st, points, day) {
  var P = MEMB_PARAMS;
  if (!(typeof points === 'number' && isFinite(points) && points >= P.pointsExpireHurtMin)) return 0;
  if (typeof day !== 'number' || !isFinite(day)) return 0;
  if (day <= (typeof st.graceUntil === 'number' && isFinite(st.graceUntil) ? st.graceUntil : 0)) return 0;
  membPointsDueEnsure(st);
  if (day - st.pointsDue.lastExpireHurtDay < P.pointsExpireHurtCooldownDays) return 0;
  var stores = membStores();
  if (!stores.length) return 0;
  var holders = Math.max(1, Math.min(st.total || 1, Math.round(points / P.pointsDueHolderPoints)));
  var scale = Math.min(1, holders / 3000);
  st.pointsDue.lastExpireHurtDay = day;
  stores.forEach(function (s) {
    MEMB_SEGS.forEach(function (sg, i) {
      var d = (P.pointsExpireRepHurt[sg] || 0) * scale;
      if (d < 0) membImpulse(s.id, sg, d, [2, 1, 3, 2][i], 'campaign');
    });
  });
  membPointsDueAddTotals(st, { expireHurtRuns: 1, expireHurtPoints: points });
  membLog(st, '积分白攒了', '有 ' + points.toLocaleString() + ' 分没等到一句提醒就作废了，约 ' + holders.toLocaleString() +
    ' 位会员白攒了两年，心里不痛快，接下来一阵子来得会少些。下回积分快作废时提醒一句、或给它延期，就不至于这样', day);
  return holders;
}
function membPointsDueAddTotals(st, d) {
  var t = st.pointsDue.totals;
  ['runs', 'cost', 'spend', 'cashIn', 'food', 'redeemedPoints', 'concession', 'returned', 'repeatReturned', 'extendedPoints', 'expireHurtRuns', 'expireHurtPoints'].forEach(function (k) {
    t[k] = _membNonNeg(t[k], 0) + _membNonNeg(d[k], 0);
  });
  t.concession = membR2(t.concession);
  t.netCash = t.cashIn - t.cost - t.food;
}
/* 真办：先付钱、付不出去就什么都不动；付成再落标记与账。 */
function membPointsDueRun(kind) {
  var pre = membPointsDuePreview(kind);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan, day = membDay();
  var lots = membPointsDueLots(st, kind, day);
  if (!membDeepPay(plan.upfront, kind === 'remind' ? '提醒会员回来用积分' : '给快作废的积分延期')) {
    return { ok: false, plan: plan, reason: '现金没付出去，这件事先不办了' };
  }
  st.pointsDue.lastDay = day;
  if (kind === 'extend') {
    lots.forEach(function (lot) { lot.day += MEMB_PARAMS.pointsDueExtendDays; lot.dueExtended = true; lot.dueExtendedDay = day; });
    membPointsDueImpulse(MEMB_PARAMS.pointsDueRepExtend, Math.min(1, plan.holders / 3000));
    membPointsDueAddTotals(st, { runs: 1, cost: plan.cost, extendedPoints: plan.points });
    membLog(st, '积分延期', '给 ' + plan.points.toLocaleString() + ' 分快作废的积分延了三个月，花了 ' + membMoney(plan.cost) + '，约 ' + plan.holders.toLocaleString() + ' 位会员不用白攒了');
    return { ok: true, plan: plan, note: plan.points.toLocaleString() + ' 分已经延期三个月，约 ' + plan.holders.toLocaleString() + ' 位会员的分保住了' };
  }
  lots.forEach(function (lot) { lot.dueRemindedDay = day; });
  st.pointsDue.seq += 1;
  var camp = {
    id: 'pdue-' + st.pointsDue.seq, kind: 'remind', state: 'open',
    startDay: day, settleDay: plan.settleDay,
    points: plan.points, holders: plan.holders, returned: plan.returned,
    spend: plan.spend, redeemPoints: plan.redeemPoints, food: plan.food, touch: plan.touch,
    repeatPeople: plan.repeatPeople, repeatSpend: plan.repeatSpend, repeatFood: plan.repeatFood,
  };
  st.pointsDue.campaigns.push(camp);
  if (st.pointsDue.campaigns.length > 24) st.pointsDue.campaigns.splice(0, st.pointsDue.campaigns.length - 24); /* v2.81 超长一次截断，不逐条 shift */
  membPointsDueAddTotals(st, { runs: 1, cost: plan.touch });
  membLog(st, '提醒用积分', '提醒了约 ' + plan.holders.toLocaleString() + ' 位会员：' + plan.points.toLocaleString() + ' 分快作废了，回来吃一顿能抵账，先花 ' + membMoney(plan.touch));
  return { ok: true, plan: plan, campaignId: camp.id, note: '已经提醒约 ' + plan.holders.toLocaleString() + ' 位会员，预计约 ' + plan.returned.toLocaleString() + ' 人回来把分用掉' };
}
/* 提醒结账：用掉的分只扣被提醒的这批（期间已被别的活动用掉的
 * 不重复算），现金只进实付，积分账与让利账同额；结完约三成多
 * 的人三周后再来一趟，另记一笔到期结。幂等：结过的不再结。 */
function membPointsDueSettleRemind(st, camp, day) {
  if (!_membIsObj(camp) || camp.state !== 'open') return null;
  membPointsDueClean(st); // 结算入口再清洗，负数/超大字段 fail-closed 封顶
  if (camp.state !== 'open' || st.pointsDue.campaigns.indexOf(camp) < 0) return null;
  camp.state = 'settled';
  camp.settledDay = day;
  var lots = (Array.isArray(st.pointsLots) ? st.pointsLots : []).filter(function (l) {
    return _membIsObj(l) && l.dueRemindedDay === camp.startDay &&
      typeof l.left === 'number' && isFinite(l.left) && l.left > 0 &&
      typeof l.day === 'number' && isFinite(l.day);
  }).sort(function (a, b) { return a.day - b.day; });
  var alive = lots.reduce(function (n, l) { return n + l.left; }, 0);
  var redeem = Math.max(0, Math.min(Math.floor(_membNonNeg(camp.redeemPoints, 0)), alive));
  var left = redeem;
  lots.forEach(function (l) { var take = Math.min(l.left, left); l.left -= take; left -= take; });
  var redeemYuan = membR2(redeem / MEMB_PARAMS.pointsPerYuanValue);
  if (redeem > 0) {
    st.points.redeemed += redeem;
    membPointsSyncLiability(st);
    membAddConcession(st, redeemYuan, day);
  }
  var cashIn = Math.max(0, Math.round(camp.spend - redeemYuan));
  membDeepEarn(cashIn, '会员回来用积分消费');
  if (camp.food > 0) membDeepPay(camp.food, '会员回来用积分的食材');
  if (camp.spend > 0) membDeepBookSpendAll(st, camp.spend, redeemYuan, day);
  membPointsDueImpulse(MEMB_PARAMS.pointsDueRepRemind, Math.min(1, camp.returned / 600));
  camp.redeemedPoints = redeem;
  camp.cashIn = cashIn;
  membPointsDueAddTotals(st, {
    spend: camp.spend, cashIn: cashIn, food: camp.food,
    redeemedPoints: redeem, concession: redeemYuan, returned: camp.returned,
  });
  if (camp.repeatPeople > 0) {
    st.pointsDue.seq += 1;
    st.pointsDue.campaigns.push({
      id: 'pdue-' + st.pointsDue.seq, kind: 'repeat', state: 'open',
      startDay: day, settleDay: day + MEMB_PARAMS.pointsDueRepeatDays,
      people: camp.repeatPeople, spend: camp.repeatSpend, food: camp.repeatFood,
    });
    if (st.pointsDue.campaigns.length > 24) st.pointsDue.campaigns.splice(0, st.pointsDue.campaigns.length - 24); /* v2.81 超长一次截断，不逐条 shift */
  }
  membLog(st, '会员回来用积分', '被提醒的会员里约 ' + camp.returned.toLocaleString() + ' 人回来了，一共花了 ' + membMoney(camp.spend) + '，用掉 ' + redeem.toLocaleString() + ' 分抵账，没白攒', day);
  membSyncCustomers(st);
  return camp;
}
/* 再来一趟结账：真进现金、食材真出账、成长积分按实付记。 */
function membPointsDueSettleRepeat(st, camp, day) {
  if (!_membIsObj(camp) || camp.state !== 'open') return null;
  membPointsDueClean(st);
  if (camp.state !== 'open' || st.pointsDue.campaigns.indexOf(camp) < 0) return null;
  camp.state = 'settled';
  camp.settledDay = day;
  membDeepEarn(camp.spend, '用积分的会员又来了一趟');
  if (camp.food > 0) membDeepPay(camp.food, '用积分的会员再来一趟的食材');
  if (camp.spend > 0) membDeepBookSpendAll(st, camp.spend, 0, day);
  membPointsDueAddTotals(st, { spend: camp.spend, cashIn: camp.spend, food: camp.food, repeatReturned: camp.people });
  membLog(st, '会员又来了一趟', '上回回来用积分的会员里约 ' + camp.people.toLocaleString() + ' 人又来了一趟，一共花了 ' + membMoney(camp.spend), day);
  membSyncCustomers(st);
  return camp;
}
function membPointsDueDayTick(st, day) {
  membPointsDueEnsure(st);
  st.pointsDue.campaigns.slice().forEach(function (c) {
    if (!_membIsObj(c) || c.state !== 'open' || day < c.settleDay) return;
    /* 单条活动异常不拖死整日水位（v2.81 A7） */
    try {
      if (c.kind === 'repeat') membPointsDueSettleRepeat(st, c, day);
      else membPointsDueSettleRemind(st, c, day);
    } catch (e) { c.state = 'settled'; }
  });
  return st;
}
function membPointsDueView() {
  var st = memberState();
  return {
    remind: membPointsDuePlan('remind'),
    extend: membPointsDuePlan('extend'),
    cooldownLeft: membPointsDueCooldownLeft(),
    open: st.pointsDue.campaigns.filter(function (c) { return c.state === 'open'; }),
    totals: st.pointsDue.totals,
  };
}

/* ================= v3.10 会员分层 / 沉睡唤醒 / 生日礼 / 升级礼 =================
 * 分层只派生不另存人数：新客认近 30 天入会账、高价值认活跃
 * 金卡黑金、沉睡认沉睡池、常客是其余活跃，四层合计恒等于在册
 * 总数。唤醒与召回/认真请共用沉睡池和 45 天批次锁；生日礼与
 * 分等级招呼的生日规矩不重复发同一等级；升级礼认刚升上来的
 * 待发账。三件事都是招呼费先真扣、券真发出去记账、真回来核
 * 销了才算回店消费（现金/食材/成长积分只经结算这一处），没
 * 核销的券到期作废不花券钱，不另开来客加成通道。活动花费先
 * 过大事聚合门（满 ¥10,000 口径与全公司一致），被拦或拒绝
 * 零副作用。积分快作废仍走 v2.78 一处，本节只报数不处置。 */
function membLayerTotals() {
  return { runs: 0, cost: 0, coupon: 0, food: 0, spend: 0, returned: 0,
    issued: 0, redeemed: 0, expiredCoupons: 0, netCash: 0 };
}
function membLayerSeed(total, day) {
  total = Math.max(0, Math.floor(_membNonNeg(total, 0)));
  var est = Math.round(total * MEMB_PARAMS.layerNewSeedRate);
  return {
    seq: 0, wakeLastDay: -10000, birthdayLastDay: -10000,
    /* 种子盘点：近一月入会按总数估、落半月前，之后只认真实入会账 */
    newLots: est > 0 ? [{ day: (typeof day === 'number' && isFinite(day) ? Math.floor(day) : membDay()) - 15, n: est }] : [],
    upgradePending: { silver: 0, gold: 0, black: 0 },
    campaigns: [], totals: membLayerTotals(),
  };
}
/* 清洗：只认已知字段重建（原型键/未知字段一律丢弃），活动逐字段
 * 按计划公式封顶——负数核销不反增、超大消费不直变现金。未来日
 * 的入会批次不钳不丢（到了那天才算新客），免得快进与逐日清洗
 * 结果不一致。 */
function membLayerClean(st) {
  var P = MEMB_PARAMS;
  var total = Math.max(0, Math.floor(_membNonNeg(st.total, 0)));
  if (!_membIsObj(st.layer)) { st.layer = membLayerSeed(total, membDay()); return st; }
  var ly = st.layer;
  var out = {
    seq: Math.floor(_membNonNeg(ly.seq, 0)),
    wakeLastDay: Math.floor(_membFin(ly.wakeLastDay, -10000)),
    birthdayLastDay: Math.floor(_membFin(ly.birthdayLastDay, -10000)),
    newLots: _membFilterTable(ly.newLots, function (l) {
      return _membIsObj(l) && typeof l.day === 'number' && isFinite(l.day) && _membNonNeg(l.n, 0) > 0;
    }).map(function (l) {
      return { day: Math.floor(l.day), n: Math.min(total, Math.floor(_membNonNeg(l.n, 0))) };
    }),
    upgradePending: { silver: 0, gold: 0, black: 0 },
    campaigns: [], totals: membLayerTotals(),
  };
  if (out.newLots.length > 90) out.newLots = out.newLots.slice(-90);
  if (_membIsObj(ly.upgradePending)) {
    ['silver', 'gold', 'black'].forEach(function (t) {
      out.upgradePending[t] = Math.min(total, Math.floor(_membNonNeg(ly.upgradePending[t], 0)));
    });
  }
  var rateCap = { wake: P.wakeRateCap, birthday: 0.26, upgrade: 0.55 };
  out.campaigns = _membFilterTable(ly.campaigns, function (c) {
    return _membIsObj(c) && ['wake', 'birthday', 'upgrade'].indexOf(c.kind) >= 0 &&
      typeof c.startDay === 'number' && isFinite(c.startDay) &&
      typeof c.settleDay === 'number' && isFinite(c.settleDay);
  });
  if (out.campaigns.length > 24) out.campaigns = out.campaigns.slice(-24);
  out.campaigns.forEach(function (c) {
    if (c.state !== 'open' && c.state !== 'settled') c.state = 'settled';
    if (typeof c.id !== 'string' || !c.id) c.id = 'layer-' + (++out.seq);
    c.startDay = Math.floor(c.startDay);
    var win = c.kind === 'wake' ? P.wakeWindowDays : P.giftWindowDays;
    c.settleDay = _membClampNum(Math.floor(c.settleDay), c.startDay, c.startDay + win, c.startDay);
    if (typeof c.settledDay !== 'number' || !isFinite(c.settledDay)) delete c.settledDay;
    else c.settledDay = Math.floor(c.settledDay);
    var cap = c.kind === 'upgrade' ? P.upgradeCap : (c.kind === 'wake' ? P.wakeCap : P.giftCap);
    c.targeted = Math.min(cap, Math.floor(_membNonNeg(c.targeted, 0)));
    c.returned = Math.min(Math.ceil(c.targeted * (rateCap[c.kind] || 0.2)),
      Math.floor(_membNonNeg(c.returned, 0)));
    c.touch = Math.min(Math.round(c.targeted * P.birthdayTouchEach), _membNonNeg(c.touch, 0));
    if (c.kind === 'wake') {
      if (!membWakeCouponDef(c.couponKey)) c.couponKey = 'mid';
    } else delete c.couponKey;
    c.rows = _membFilterTable(c.rows, function (r) {
      return _membIsObj(r) && MEMB_TIERS.indexOf(r.tier) >= 0 &&
        (c.kind !== 'wake' || MEMB_SEGS.indexOf(r.seg) >= 0);
    });
    /* v3.13 深查：同一批人只留一行，行合计不许超过活动总额——
     * 坏档塞二十行同等级，结算也不能把核销人数放大二十倍。 */
    var seenRow = {};
    c.rows = c.rows.filter(function (r) {
      var key = c.kind === 'wake' ? r.seg + '|' + r.tier : r.tier;
      if (seenRow[key]) return false;
      seenRow[key] = true;
      return true;
    });
    var leftTargeted = c.targeted, leftReturned = c.returned;
    c.rows.forEach(function (r) {
      if (c.kind === 'wake') r.batchId = r.seg + '|' + r.tier; else delete r.batchId;
      if (c.kind !== 'wake') delete r.seg;
      r.targeted = Math.min(cap, leftTargeted, Math.floor(_membNonNeg(r.targeted, 0)));
      leftTargeted -= r.targeted;
      if (c.kind === 'wake') r.pool = Math.min(total, Math.max(r.targeted, Math.floor(_membNonNeg(r.pool, r.targeted))));
      else delete r.pool;
      r.returned = Math.min(leftReturned, Math.ceil(r.targeted * (rateCap[c.kind] || 0.2)),
        Math.floor(_membNonNeg(r.returned, 0)));
      leftReturned -= r.returned;
      var couponCap = c.kind === 'birthday' ? (P.birthdayCoupon[r.tier] || 10)
        : c.kind === 'wake' ? Math.round((P.recallCoupon[r.tier] || 10) * 1.5)
        : (P.recallCoupon[r.tier] || 10);
      r.couponEach = Math.min(couponCap, _membNonNeg(r.couponEach, 0));
      r.spend = Math.min(r.returned * (P.recallTicket[r.tier] || 42), _membNonNeg(r.spend, 0));
    });
    ['actualReturned', 'actualSpend', 'actualCoupon', 'actualFood'].forEach(function (k) {
      if (typeof c[k] !== 'number' || !isFinite(c[k]) || c[k] < 0) delete c[k];
    });
    if (typeof c.actualReturned === 'number') {
      c.actualReturned = Math.min(c.returned, Math.floor(c.actualReturned));
      c.actualSpend = Math.min(c.actualReturned * 85, _membNonNeg(c.actualSpend, 0));
      c.actualCoupon = Math.min(c.actualReturned * 60, _membNonNeg(c.actualCoupon, 0));
      c.actualFood = Math.min(Math.round(c.actualSpend * P.foodCostRate), _membNonNeg(c.actualFood, 0));
    }
  });
  if (_membIsObj(ly.totals)) {
    Object.keys(membLayerTotals()).forEach(function (k) {
      if (k === 'netCash') return;
      out.totals[k] = _membNonNeg(ly.totals[k], 0);
    });
    ['runs', 'returned', 'issued', 'redeemed', 'expiredCoupons'].forEach(function (k) {
      out.totals[k] = Math.floor(out.totals[k]);
    });
    ['cost', 'coupon', 'food', 'spend'].forEach(function (k) { out.totals[k] = membR2(out.totals[k]); });
  }
  /* 发券账恒等收回：发出的不少于已核销 + 已作废 + 还在有效期
   * 里的，坏档把 issued 改小也不能让结算后账对不上 */
  var openTargeted = out.campaigns.reduce(function (n, c) {
    return n + (c.state === 'open' ? c.targeted : 0);
  }, 0);
  out.totals.issued = Math.max(out.totals.issued,
    out.totals.redeemed + out.totals.expiredCoupons + openTargeted);
  out.totals.netCash = membR2(out.totals.spend - out.totals.cost - out.totals.coupon - out.totals.food);
  st.layer = out;
  return st;
}
/* 懒补齐只查形状：整表清洗走 _membCleanState 的签名缓存与日结，
 * 免得每次读状态都重建一遍。形状坏了才在这里洗。 */
function membLayerEnsure(st) {
  var ly = st.layer;
  if (_membIsObj(ly) && Array.isArray(ly.newLots) && _membIsObj(ly.upgradePending) &&
      Array.isArray(ly.campaigns) && _membIsObj(ly.totals)) return st;
  return membLayerClean(st);
}
function membLayerNoteEnroll(st, n, dayOpt) {
  if (!_membIsObj(st.layer)) membLayerClean(st);
  var day = (typeof dayOpt === 'number' && isFinite(dayOpt)) ? Math.floor(dayOpt) : membDay();
  var lots = st.layer.newLots;
  var last = lots[lots.length - 1];
  if (last && last.day === day) last.n += n;
  else lots.push({ day: day, n: n });
  if (lots.length > 90) lots.splice(0, lots.length - 90);
}
function membLayerNoteUpgrade(st, tier, n) {
  if (['silver', 'gold', 'black'].indexOf(tier) < 0) return;
  if (!_membIsObj(st.layer)) membLayerClean(st);
  var cap = Math.max(0, Math.floor(_membNonNeg(st.total, 0)));
  st.layer.upgradePending[tier] = Math.min(cap, (st.layer.upgradePending[tier] || 0) + n);
}
/* 分层一览（只读派生）：人数四层合计 = 在册总数；人均近一年
 * 花销按各批成长池（实付口径）分摊到活跃/沉睡，估算年到店
 * 次数 = 人均花销 ÷ 该层客单。积分快作废只报数，处置走上面
 * 快作废积分那一处，不在这里另开通道。 */
function membLayerView() {
  var st = memberState();
  var P = MEMB_PARAMS, day = membDay();
  var recallable = 0, lost = 0;
  st.sleep.forEach(function (b) { recallable += (b.count || 0); lost += (b.lost || 0); });
  var sleeping = Math.min(st.total, recallable + lost);
  var activeTotal = Math.max(0, st.total - sleeping);
  var activeByTier = {}, activeGrowthByTier = {}, totalGrowth = 0, activeGrowth = 0;
  MEMB_TIERS.forEach(function (t) {
    activeByTier[t] = 0; activeGrowthByTier[t] = 0;
    MEMB_SEGS.forEach(function (sg) {
      var cell = membCell(st, sg, t);
      var act = membActiveCount(st, sg, t);
      activeByTier[t] += act;
      totalGrowth += (cell.growth12 || 0);
      var g = cell.n > 0 ? (cell.growth12 || 0) * (act / cell.n) : 0;
      activeGrowthByTier[t] += g; activeGrowth += g;
    });
  });
  var high = Math.min(activeTotal, activeByTier.gold + activeByTier.black);
  var newRaw = st.layer.newLots.reduce(function (n, l) {
    if (!_membIsObj(l) || typeof l.day !== 'number' || !isFinite(l.day)) return n;
    return n + ((l.day <= day && day - l.day < P.layerNewDays) ? Math.floor(_membNonNeg(l.n, 0)) : 0);
  }, 0);
  var newPeople = Math.max(0, Math.min(newRaw, activeByTier.normal + activeByTier.silver, activeTotal - high));
  var regular = Math.max(0, activeTotal - high - newPeople);
  function avgOf(growth, people) { return people > 0 ? Math.round(growth / people) : 0; }
  function visitsOf(avgSpend, ticket) {
    return ticket > 0 ? Math.round(avgSpend / ticket * 10) / 10 : 0;
  }
  var highAvg = avgOf(activeGrowthByTier.gold + activeGrowthByTier.black, high);
  var midAvg = avgOf(activeGrowthByTier.normal + activeGrowthByTier.silver, regular + newPeople);
  var sleepAvg = avgOf(Math.max(0, totalGrowth - activeGrowth), sleeping);
  function layer(key, name, people, avgSpend, ticket, desc) {
    return {
      key: key, name: name, people: people,
      share: st.total > 0 ? Math.round(people / st.total * 1000) / 10 : 0,
      avgSpend12: avgSpend, estVisitsYear: visitsOf(avgSpend, ticket), desc: desc,
    };
  }
  var pdRemind = membPointsDuePlan('remind'), pdExtend = membPointsDuePlan('extend');
  var pending = {
    silver: Math.floor(_membNonNeg(st.layer.upgradePending.silver, 0)),
    gold: Math.floor(_membNonNeg(st.layer.upgradePending.gold, 0)),
    black: Math.floor(_membNonNeg(st.layer.upgradePending.black, 0)),
  };
  return {
    total: st.total, active: activeTotal, recallable: recallable, lost: lost,
    layers: [
      layer('new', '新客', newPeople, midAvg, P.recallTicket.normal, '近一个月刚入会的人，先把人留住、吃顺口'),
      layer('regular', '常客', regular, midAvg, P.recallTicket.silver, '常来常往的熟客，生意的底盘'),
      layer('high', '高价值', high, highAvg, P.recallTicket.gold, '金卡黑金老会员，近一年花满 ¥8,000 起、来得最勤'),
      layer('sleep', '沉睡', sleeping, sleepAvg, P.recallTicket.normal,
        '三个月没来了' + (lost > 0 ? '，其中 ' + lost.toLocaleString() + ' 人半年多没来、先不打扰' : '')),
    ],
    pendingUpgrade: {
      silver: pending.silver, gold: pending.gold, black: pending.black,
      total: pending.silver + pending.gold + pending.black,
    },
    open: st.layer.campaigns.filter(function (c) { return c.state === 'open'; }),
    totals: st.layer.totals,
    pointsDue: {
      points: Math.max(pdRemind.points, pdExtend.points),
      holders: Math.max(pdRemind.holders, pdExtend.holders),
      minDaysLeft: pdRemind.minDaysLeft != null ? pdRemind.minDaysLeft : pdExtend.minDaysLeft,
    },
  };
}
/* 大事聚合门：与门店活动同一口径——花费报给全公司那道门，
 * 满 ¥10,000（连同窗口里已花的）须老板亲手拍板；被拦整笔
 * 零副作用，opts.founderConfirmed 为老板确认后再办。 */
function membLayerMajorGate(opts, cost, what) {
  what = what || '办这场会员活动';
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate('invest', cost, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: 'invest', amountYuan: cost,
        reason: '老板那边还没核对清楚，' + what + '这笔钱先放一放，核对完再办。' };
    }
  }
  if (opts && opts.founderConfirmed) {
    if (!opts.probe) {
      try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend('invest', cost); } catch (e) {}
    }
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
  try { g = fn('invest', cost, (opts && opts.probe) ? { probe: true } : undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: 'invest', amountYuan: cost,
      reason: '老板那边还没核对清楚，' + what + '这笔钱先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: 'invest', amountYuan: cost,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan, totalYuan: g.totalYuan,
      reason: (g.reason || '这件大事须你亲手拍板') +
        '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend('invest', cost); } catch (e) {}
  }
  return null;
}
function membLayerGateRollback(opts) {
  if (typeof governanceMajorGateRollback === 'function') {
    try { governanceMajorGateRollback(opts); } catch (e) {}
  }
}
function membLayerGateCommit(opts) {
  if (typeof governanceMajorGateCommit === 'function') {
    try { governanceMajorGateCommit(opts); } catch (e) {}
  }
}
function membLayerGateBlocked(gateBlock, plan) {
  var out = {};
  Object.keys(gateBlock).forEach(function (k) { out[k] = gateBlock[k]; });
  out.ok = false;
  out.plan = plan;
  out.cost = plan.gateCost;
  return out;
}
function membWakeCouponDef(key) {
  var hit = MEMB_PARAMS.wakeCoupons.filter(function (c) { return c.key === key; })[0];
  return hit || null;
}
/* 唤醒只读算账：找谁、券多大、预计回来多少、花多少。选人同
 * 召回（等级高先找、睡得短先找、45 天内找过的批次跳过）。 */
function membWakePlan(couponKey) {
  var def = membWakeCouponDef(couponKey);
  if (!def) return null;
  var st = memberState();
  var P = MEMB_PARAMS, day = membDay();
  var locked = 0, lockedLeft = 0;
  var cands = st.sleep.filter(function (b) {
    if (!(b.count > 0)) return false;
    var left = P.recallBatchLockDays - (day - b.lastRecallDay);
    if (left > 0) { locked += b.count; lockedLeft = Math.max(lockedLeft, left); return false; }
    return true;
  }).sort(function (a, b2) {
    var ta = MEMB_TIERS.indexOf(a.tier), tb = MEMB_TIERS.indexOf(b2.tier);
    if (ta !== tb) return tb - ta;
    return (a.sleepDays || 0) - (b2.sleepDays || 0);
  });
  var couponFactor = 0.75 + 0.25 * def.mult;
  var rows = [], capLeft = P.wakeCap;
  cands.forEach(function (b) {
    if (capLeft <= 0) return;
    var targeted = Math.min(b.count, capLeft);
    capLeft -= targeted;
    var rate = Math.min(P.wakeRateCap, membRecallBatchRate(b) * couponFactor);
    var returned = Math.floor(targeted * rate);
    var couponEach = Math.round((P.recallCoupon[b.tier] || 10) * def.mult);
    rows.push({
      batchId: b.id, seg: b.seg, tier: b.tier, targeted: targeted, pool: b.count,
      rate: Math.round(rate * 10000) / 10000, returned: returned,
      couponEach: couponEach, coupon: returned * couponEach,
      spend: returned * (P.recallTicket[b.tier] || 42),
    });
  });
  var targeted = rows.reduce(function (n, r) { return n + r.targeted; }, 0);
  var returned = rows.reduce(function (n, r) { return n + r.returned; }, 0);
  var coupon = rows.reduce(function (n, r) { return n + r.coupon; }, 0);
  var spend = rows.reduce(function (n, r) { return n + r.spend; }, 0);
  var touch = Math.round(targeted * P.recallTouchCost);
  var food = Math.round(spend * P.foodCostRate);
  return {
    kind: 'wake', couponKey: def.key, couponName: def.name, rows: rows,
    targeted: targeted, returned: returned, coupon: coupon, spend: spend,
    touch: touch, upfront: touch, gateCost: touch + coupon,
    food: food, expectedCost: touch + coupon + food,
    net: spend - touch - coupon - food,
    windowDays: P.wakeWindowDays, settleDay: day + P.wakeWindowDays,
    locked: locked, lockedLeft: lockedLeft,
    cooldownLeft: Math.max(0, P.wakeCooldownDays - (day - st.layer.wakeLastDay)),
  };
}
function membWakePreview(couponKey) {
  var plan = membWakePlan(couponKey);
  if (!plan) return { ok: false, reason: '没这种券，挑小券、照常券或大券' };
  if (plan.cooldownLeft > 0) {
    return { ok: false, plan: plan, cooldownLeft: plan.cooldownLeft,
      reason: '上一期刚唤醒过沉睡会员，歇 ' + plan.cooldownLeft + ' 天再办，免得人家嫌烦' };
  }
  if (!(plan.targeted > 0)) {
    if (plan.locked > 0) return { ok: false, plan: plan, reason: '沉睡的老会员刚被找过，歇 ' + plan.lockedLeft + ' 天再找他们，先别反复打扰' };
    return { ok: false, plan: plan, reason: '眼下没有沉睡的会员，大家都还常来' };
  }
  if (membCash() < plan.gateCost) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，这一期招呼和回店券要 ' + membMoney(plan.gateCost) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membWakeConfirmText(couponKey) {
  var plan = membWakePlan(couponKey);
  if (!plan) return '';
  return '唤醒沉睡会员（' + plan.couponName + '）？\n' +
    '这一期找 ' + plan.targeted.toLocaleString() + ' 位三个月没来的老会员，发' + plan.couponName +
    '、店员挨个招呼，先花招呼钱 ' + membMoney(plan.touch) + '。\n' +
    '预计到' + membFmtDate(plan.settleDay) + '约 ' + plan.returned.toLocaleString() + ' 人回来核销、花约 ' +
    membMoney(plan.spend) + '，券钱约 ' + membMoney(plan.coupon) + '、食材约 ' + membMoney(plan.food) +
    '，都按真回来的人算；没回来的人券到期作废，不花券钱。\n' +
    '找过的人 45 天内不再打扰，下一期唤醒至少歇 ' + MEMB_PARAMS.wakeCooldownDays + ' 天。';
}
function membWakeStart(couponKey, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var pre = membWakePreview(couponKey);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var plan = pre.plan;
  var gateBlock = membLayerMajorGate(opts, plan.gateCost, '唤醒沉睡会员');
  if (gateBlock) return membLayerGateBlocked(gateBlock, plan);
  if (!membDeepPay(plan.touch, '唤醒沉睡会员招呼')) {
    membLayerGateRollback(opts);
    return { ok: false, plan: plan, reason: '现金没付出去，这一期先不办了' };
  }
  membLayerGateCommit(opts);
  var st = memberState();
  var day = membDay();
  plan.rows.forEach(function (r) {
    var b = st.sleep.filter(function (x) { return x.id === r.batchId; })[0];
    if (b) { b.lastRecallDay = day; b.recalls += 1; }
  });
  st.layer.seq += 1;
  var camp = {
    id: 'layer-' + st.layer.seq, kind: 'wake', couponKey: plan.couponKey, state: 'open',
    startDay: day, settleDay: plan.settleDay, targeted: plan.targeted,
    returned: plan.returned, touch: plan.touch,
    rows: plan.rows.map(function (r) {
      return { batchId: r.batchId, seg: r.seg, tier: r.tier, targeted: r.targeted, pool: r.pool,
        returned: r.returned, couponEach: r.couponEach, spend: r.spend };
    }),
  };
  st.layer.campaigns.push(camp);
  if (st.layer.campaigns.length > 24) st.layer.campaigns.splice(0, st.layer.campaigns.length - 24);
  st.layer.wakeLastDay = day;
  st.layer.totals.runs += 1;
  st.layer.totals.cost = membR2(st.layer.totals.cost + plan.touch);
  st.layer.totals.issued += plan.targeted;
  st.layer.totals.netCash = membR2(st.layer.totals.spend - st.layer.totals.cost -
    st.layer.totals.coupon - st.layer.totals.food);
  membLog(st, '唤醒沉睡会员', '找了 ' + plan.targeted.toLocaleString() + ' 位沉睡的老会员，发了' + plan.couponName +
    '，先花招呼钱 ' + membMoney(plan.touch) + '，等他们到' + membFmtDate(plan.settleDay) + '前回来核销');
  return { ok: true, plan: plan, campaignId: camp.id,
    note: '已经招呼了 ' + plan.targeted.toLocaleString() + ' 位沉睡老会员，预计约 ' + plan.returned.toLocaleString() + ' 人回来核销' };
}
/* 生日礼 / 升级礼只读算账：发给谁、预计多少人回来核销、花多少。 */
function membGiftPlan(kind) {
  if (kind !== 'birthday' && kind !== 'upgrade') return null;
  var st = memberState();
  var P = MEMB_PARAMS, day = membDay();
  var rows = [], excludedTiers = [];
  var capLeft = kind === 'birthday' ? P.giftCap : P.upgradeCap;
  ['black', 'gold', 'silver', 'normal'].forEach(function (tier) {
    if (capLeft <= 0) return;
    var people = 0, rate = 0, couponEach = 0;
    if (kind === 'birthday') {
      var rule = st.deep.auto.rules[tier];
      if (rule && rule.enabled && rule.trigger === 'birthday') { excludedTiers.push(tier); return; }
      people = Math.floor(membDeepActiveTier(st, tier) / 365 * P.birthdayDays);
      rate = P.autoTriggers.birthday.rate[tier];
      couponEach = P.birthdayCoupon[tier];
    } else {
      if (tier === 'normal') return;
      people = st.layer.upgradePending[tier] || 0;
      rate = P.upgradeRedeemRate[tier];
      couponEach = P.recallCoupon[tier];
    }
    var targeted = Math.min(people, capLeft);
    if (!(targeted > 0)) return;
    capLeft -= targeted;
    var redeemed = Math.floor(targeted * rate);
    rows.push({
      tier: tier, targeted: targeted, rate: rate, returned: redeemed,
      couponEach: couponEach, coupon: redeemed * couponEach,
      spend: redeemed * (P.recallTicket[tier] || 42),
    });
  });
  var targeted = rows.reduce(function (n, r) { return n + r.targeted; }, 0);
  var returned = rows.reduce(function (n, r) { return n + r.returned; }, 0);
  var coupon = rows.reduce(function (n, r) { return n + r.coupon; }, 0);
  var spend = rows.reduce(function (n, r) { return n + r.spend; }, 0);
  var touchEach = kind === 'birthday' ? P.birthdayTouchEach : P.upgradeTouchEach;
  var touch = Math.round(targeted * touchEach);
  var food = Math.round(spend * P.foodCostRate);
  var pending = st.layer.upgradePending;
  return {
    kind: kind, rows: rows, targeted: targeted, returned: returned,
    coupon: coupon, spend: spend, touch: touch, upfront: touch,
    gateCost: touch + coupon, food: food, expectedCost: touch + coupon + food,
    net: spend - touch - coupon - food,
    windowDays: P.giftWindowDays, settleDay: day + P.giftWindowDays,
    excludedTiers: excludedTiers,
    pendingTotal: pending.silver + pending.gold + pending.black,
    cooldownLeft: kind === 'birthday'
      ? Math.max(0, P.birthdayCooldownDays - (day - st.layer.birthdayLastDay)) : 0,
  };
}
function membGiftPreview(kind) {
  var plan = membGiftPlan(kind);
  if (!plan) return { ok: false, reason: '没这种礼' };
  if (kind === 'birthday' && plan.cooldownLeft > 0) {
    return { ok: false, plan: plan, cooldownLeft: plan.cooldownLeft,
      reason: '这一周的生日礼刚发过，歇 ' + plan.cooldownLeft + ' 天再发下一批寿星的' };
  }
  if (kind === 'upgrade' && plan.pendingTotal < MEMB_PARAMS.upgradeMinPending) {
    return { ok: false, plan: plan,
      reason: '刚升上来的会员才 ' + plan.pendingTotal + ' 人，还不值得专门发一期升级礼，等攒够 ' +
        MEMB_PARAMS.upgradeMinPending + ' 人再说' };
  }
  if (!(plan.targeted > 0)) {
    if (kind === 'birthday' && plan.excludedTiers.length) {
      return { ok: false, plan: plan,
        reason: '各等级都定下了生日临近时自己招呼的规矩，客服会按规矩招呼寿星，这边就不重复发了' };
    }
    return { ok: false, plan: plan, reason: kind === 'birthday'
      ? '未来一周没有会员过生日，等有寿星了再发'
      : '眼下没有刚升上来的会员等着升级礼' };
  }
  if (membCash() < plan.gateCost) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，这一期招呼和礼券要 ' + membMoney(plan.gateCost) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membGiftConfirmText(kind) {
  var plan = membGiftPlan(kind);
  if (!plan) return '';
  var who = kind === 'birthday'
    ? '未来一周过生日的 ' + plan.targeted.toLocaleString() + ' 位会员'
    : '刚升上来的 ' + plan.targeted.toLocaleString() + ' 位会员';
  return (kind === 'birthday' ? '发一期生日礼？\n' : '发一期升级礼？\n') +
    '给' + who + '发礼券，先花招呼钱 ' + membMoney(plan.touch) + '。\n' +
    '预计到' + membFmtDate(plan.settleDay) + '约 ' + plan.returned.toLocaleString() + ' 人回来核销、花约 ' +
    membMoney(plan.spend) + '，券钱约 ' + membMoney(plan.coupon) + '、食材约 ' + membMoney(plan.food) +
    '，都按真回来的人算；没核销的券到期作废，不花券钱。' +
    (kind === 'birthday' && plan.excludedTiers.length
      ? '\n' + plan.excludedTiers.map(function (t) { return MEMB_TIER_NAMES[t]; }).join('、') +
        '已定下生日自己招呼的规矩，这次不重复发。' : '');
}
function membGiftStart(kind, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var pre = membGiftPreview(kind);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var plan = pre.plan;
  var gateBlock = membLayerMajorGate(opts, plan.gateCost, kind === 'birthday' ? '发会员生日礼' : '发会员升级礼');
  if (gateBlock) return membLayerGateBlocked(gateBlock, plan);
  if (!membDeepPay(plan.touch, kind === 'birthday' ? '会员生日礼招呼' : '会员升级礼招呼')) {
    membLayerGateRollback(opts);
    return { ok: false, plan: plan, reason: '现金没付出去，这一期先不发了' };
  }
  membLayerGateCommit(opts);
  var st = memberState();
  var day = membDay();
  if (kind === 'upgrade') {
    plan.rows.forEach(function (r) {
      st.layer.upgradePending[r.tier] = Math.max(0, (st.layer.upgradePending[r.tier] || 0) - r.targeted);
    });
  } else st.layer.birthdayLastDay = day;
  st.layer.seq += 1;
  var camp = {
    id: 'layer-' + st.layer.seq, kind: kind, state: 'open',
    startDay: day, settleDay: plan.settleDay, targeted: plan.targeted,
    returned: plan.returned, touch: plan.touch,
    rows: plan.rows.map(function (r) {
      return { tier: r.tier, targeted: r.targeted, returned: r.returned,
        couponEach: r.couponEach, spend: r.spend };
    }),
  };
  st.layer.campaigns.push(camp);
  if (st.layer.campaigns.length > 24) st.layer.campaigns.splice(0, st.layer.campaigns.length - 24);
  st.layer.totals.runs += 1;
  st.layer.totals.cost = membR2(st.layer.totals.cost + plan.touch);
  st.layer.totals.issued += plan.targeted;
  st.layer.totals.netCash = membR2(st.layer.totals.spend - st.layer.totals.cost -
    st.layer.totals.coupon - st.layer.totals.food);
  membLog(st, kind === 'birthday' ? '生日礼' : '升级礼',
    '给 ' + plan.targeted.toLocaleString() + ' 位会员发了' + (kind === 'birthday' ? '生日礼券' : '升级礼券') +
    '，先花招呼钱 ' + membMoney(plan.touch) + '，等他们到' + membFmtDate(plan.settleDay) + '前回来核销');
  return { ok: true, plan: plan, campaignId: camp.id,
    note: '礼券已经发给 ' + plan.targeted.toLocaleString() + ' 位会员，预计约 ' + plan.returned.toLocaleString() + ' 人回来核销' };
}
/* 到期核销结算：真回来的人才算——唤醒按沉睡池还剩多少人同比
 * 封顶（已被召回/认真请请走的不重复算），礼券按该等级活跃人
 * 数封顶。消费真进现金、券与食材真出账、成长积分按扣掉券的
 * 实付记；没核销的券作废记账。幂等：结过的不再结。 */
function membLayerSettleCampaign(st, camp, day) {
  if (!_membIsObj(camp) || camp.state !== 'open') return null;
  membLayerClean(st);
  camp = st.layer.campaigns.filter(function (c) { return c.id === camp.id; })[0];
  if (!camp || camp.state !== 'open') return null;
  camp.state = 'settled';
  camp.settledDay = day;
  var returned = 0, spend = 0, coupon = 0, food = 0;
  camp.rows.forEach(function (r) {
    var back = 0;
    if (camp.kind === 'wake') {
      var b = st.sleep.filter(function (x) { return x.id === r.batchId; })[0];
      /* 同比封顶认开办时池子人数：小批次被新沉睡的人填满，
       * 也不冒充这期券核销的人 */
      var stillThere = b ? Math.min(1, b.count / Math.max(1, r.pool || r.targeted)) : 0;
      back = Math.min(b ? b.count : 0, Math.floor(r.returned * stillThere));
      if (b && back > 0) { b.count -= back; b.returnedTotal += back; }
    } else {
      back = Math.min(r.returned, membDeepActiveTier(st, r.tier));
    }
    var rowSpend = back * (MEMB_PARAMS.recallTicket[r.tier] || 42);
    var rowCoupon = back * r.couponEach;
    var rowFood = Math.round(rowSpend * MEMB_PARAMS.foodCostRate);
    if (rowSpend > 0) {
      if (camp.kind === 'wake') {
        var realPaid = Math.max(0, rowSpend - rowCoupon);
        if (realPaid > 0) membSettleSpend(r.seg, r.tier, realPaid, { day: day });
      } else membDeepBookSpendTier(st, r.tier, rowSpend, rowCoupon, day);
    }
    returned += back; spend += rowSpend; coupon += rowCoupon; food += rowFood;
  });
  /* v3.13：消费进账与券/食材出账同日净额落现金——现金见底时
   * 不许只进消费、不出券钱，账面净现金与真实现金一分不差。 */
  var netSettle = spend - coupon - food;
  var settleLabel = camp.kind === 'wake' ? '唤醒回来的老会员消费'
    : (camp.kind === 'birthday' ? '生日礼核销消费' : '升级礼核销消费');
  if (netSettle > 0) membDeepEarn(netSettle, settleLabel + '（扣券与食材后）');
  else if (netSettle < 0) membDeepPay(-netSettle, settleLabel + '券与食材超出消费那一截');
  camp.actualReturned = returned;
  camp.actualSpend = spend;
  camp.actualCoupon = coupon;
  camp.actualFood = food;
  var t = st.layer.totals;
  t.spend = membR2(t.spend + spend);
  t.coupon = membR2(t.coupon + coupon);
  t.food = membR2(t.food + food);
  t.returned += returned;
  t.redeemed += returned;
  t.expiredCoupons += Math.max(0, camp.targeted - returned);
  t.netCash = membR2(t.spend - t.cost - t.coupon - t.food);
  var label = camp.kind === 'wake' ? '唤醒沉睡会员' : (camp.kind === 'birthday' ? '生日礼' : '升级礼');
  membLog(st, label, returned > 0
    ? '这一期发出去的券里，' + returned.toLocaleString() + ' 人真回来核销了，一共花了 ' + membMoney(spend) +
      '，其余 ' + Math.max(0, camp.targeted - returned).toLocaleString() + ' 张券到期作废'
    : '这一期发出去的券没人回来核销，' + camp.targeted.toLocaleString() + ' 张券到期作废，招呼钱白花了', day);
  membSyncCustomers(st);
  return camp;
}
function membLayerDayTick(st, day) {
  membLayerClean(st);
  /* 新客账过期：入会满 30 天的人转入常客口径，批次回收有界 */
  st.layer.newLots = st.layer.newLots.filter(function (l) {
    return l.day > day || day - l.day < MEMB_PARAMS.layerNewDays;
  });
  st.layer.campaigns.slice().forEach(function (c) {
    if (!_membIsObj(c) || c.state !== 'open' || day < c.settleDay) return;
    try { membLayerSettleCampaign(st, c, day); } catch (e) { c.state = 'settled'; }
  });
  return st;
}

/* ================= 注册 GAME.sel / GAME.mut（不改 store.js） ================= */
function memberInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.memberTotal) {
      GAME.sel.memberTotal = membTotal;
      GAME.sel.memberByTier = membByTier;
      GAME.sel.memberBySeg = membBySeg;
      GAME.sel.memberShare = membShare;
      GAME.sel.memberFreqGap = membFreqGap;
      GAME.sel.memberState = memberState;
      GAME.sel.storedLiability = membStoredLiability;
      GAME.sel.pointsLiability = membPointsLiability;
      GAME.sel.storedEscrowFrozen = membStoredEscrowFrozen;
      GAME.sel.storedCoverage = membStoredCoverage;
      GAME.sel.memberConcessionMonth = membConcessionMonth;
      GAME.sel.sleepCount = membSleepCount;
      GAME.sel.churnCount = membChurnCount;
      GAME.sel.memberSleepBands = membSleepBands;
      GAME.sel.memberStoreGroups = membStoreGroups;
      GAME.sel.memberChurnTickets = membChurnTickets;
      GAME.sel.memberFestNodes = membFestNodes;
      GAME.sel.memberSeats = membSeatList;
      GAME.sel.memberSeatPlan = membSeatPlan;
      GAME.sel.memberExclusiveDishes = membExclusiveDishView;
      GAME.sel.memberDishTastings = membTastingView;
      GAME.sel.memberDeep = membDeepView;
      GAME.sel.memberAutoPlan = membAutoPlan;
      GAME.sel.memberPrivGroups = membPrivGroupList;
      GAME.sel.memberDayPlan = membMemberDayPlan;
      GAME.sel.memberWinback = membWinbackList;
      GAME.sel.memberPointsDue = membPointsDueView;
      GAME.sel.memberLayers = membLayerView;
      GAME.sel.memberWakePlan = membWakePlan;
      GAME.sel.memberGiftPlan = membGiftPlan;
    }
    if (GAME.mut && !GAME.mut.member) {
      GAME.mut.member = {
        enroll: function (n, seg, tier) { return membEnroll(n, seg, tier); },
        addGrowth: function (seg, tier, yuan) { return membAddGrowth(seg, tier, yuan); },
        tierMove: function (seg, from, to, n) { return membTierMove(seg, from, to, n); },
        pointsIssue: function (points, opts) { return membPointsIssue(points, opts); },
        pointsRedeem: function (points, opts) { return membPointsRedeem(points, opts); },
        pointsExpire: function () { return membPointsExpire(); },
        settleSpend: function (seg, tier, paidYuan, opts) { return membSettleSpend(seg, tier, paidYuan, opts); },
        storedCharge: function (yuan, giftYuan, opts) { return membStoredCharge(yuan, giftYuan, opts); },
        storedConsume: function (yuan, dayOpt) { return membStoredConsume(yuan, dayOpt); },
        storedRefund: function (yuan) { return membStoredRefund(yuan); },
        storedCampaignCheck: function (giftRate, opts) { return membStoredCampaignCheck(giftRate, opts); },
        opsPreview: function (kind) { return membOpPreview(kind); },
        opsRun: function (kind) { return membOpRun(kind); },
        setRev12m: function (yuan) { return membSetRev12m(yuan); },
        communityAction: function (storeIdOrCity, kind) { return membCommunityAction(storeIdOrCity, kind); },
        communityPreview: function (storeIdOrCity, kind) { return membCommunityPreview(storeIdOrCity, kind); },
        recallStart: function (scope, couponYuan) { return membRecallStart(scope, couponYuan); },
        recallPreview: function (scope) { return membRecallPreview(scope); },
        recallSettle: function (campaignId) { return membRecallSettle(campaignId); },
        churnTask: function (idOrBatch, kind) { return membChurnTask(idOrBatch, kind); },
        churnPreview: function (idOrBatch, kind) { return membChurnPreview(idOrBatch, kind); },
        calendarPlan: function (nodeId, tierOrBudget) { return membCalendarPlan(nodeId, tierOrBudget); },
        calendarPreview: function (nodeId, tierOrBudget) { return membFestPreview(nodeId, tierOrBudget); },
        calendarCancel: function (idOrNodeId) { return membCalendarCancel(idOrNodeId); },
        seatPreview: function (storeId, level) { return membSeatPreview(storeId, level); },
        seatSet: function (storeId, level) { return membSeatSet(storeId, level); },
        exclusiveDishPreview: function (dishId, replaceDishId) { return membExclusiveDishPreview(dishId, replaceDishId); },
        exclusiveDishSet: function (dishId, replaceDishId) { return membExclusiveDishSet(dishId, replaceDishId); },
        exclusiveDishRotate: function (oldDishId, newDishId) { return membExclusiveDishRotate(oldDishId, newDishId); },
        exclusiveDishCancel: function (dishId) { return membExclusiveDishCancel(dishId); },
        tastingPreview: function (dishId, opts) { return membTastingPreview(dishId, opts); },
        tastingStart: function (dishId, opts) { return membTastingStart(dishId, opts); },
        newDishDecidePreview: function (dishId, action, opts) { return membNewDishDecidePreview(dishId, action, opts); },
        newDishDecide: function (dishId, action, opts) { return membNewDishDecide(dishId, action, opts); },
        autoSet: function (tier, opts) { return membAutoSet(tier, opts); },
        autoPreview: function (tier, opts) { return membAutoPreview(tier, opts); },
        privGroupCreate: function (key) { return membPrivGroupCreate(key); },
        privGroupAction: function (key, kind) { return membPrivGroupAction(key, kind); },
        privGroupPreview: function (key, kind) { return kind ? membPrivGroupActionPreview(key, kind) : membPrivGroupPreview(key); },
        memberDaySet: function (opts) { return membMemberDaySet(opts); },
        memberDayPreview: function (opts) { return membMemberDayPreview(opts); },
        winbackStart: function (opts) { return membWinbackStart(opts); },
        winbackPreview: function (opts) { return membWinbackPreview(opts); },
        pointsDuePreview: function (kind) { return membPointsDuePreview(kind); },
        pointsDueRun: function (kind) { return membPointsDueRun(kind); },
        wakePreview: function (couponKey) { return membWakePreview(couponKey); },
        wakeStart: function (couponKey, opts) { return membWakeStart(couponKey, opts); },
        giftPreview: function (kind) { return membGiftPreview(kind); },
        giftStart: function (kind, opts) { return membGiftStart(kind, opts); },
      };
    }
    /* 旧会话里 member 已注册时，补上 v2.44 的口，不覆盖已有 */
    if (GAME.sel && !GAME.sel.memberDeep) {
      GAME.sel.memberDeep = membDeepView;
      GAME.sel.memberAutoPlan = membAutoPlan;
      GAME.sel.memberPrivGroups = membPrivGroupList;
      GAME.sel.memberDayPlan = membMemberDayPlan;
      GAME.sel.memberWinback = membWinbackList;
    }
    if (GAME.mut && GAME.mut.member && !GAME.mut.member.autoSet) {
      GAME.mut.member.autoSet = function (tier, opts) { return membAutoSet(tier, opts); };
      GAME.mut.member.autoPreview = function (tier, opts) { return membAutoPreview(tier, opts); };
      GAME.mut.member.privGroupCreate = function (key) { return membPrivGroupCreate(key); };
      GAME.mut.member.privGroupAction = function (key, kind) { return membPrivGroupAction(key, kind); };
      GAME.mut.member.privGroupPreview = function (key, kind) { return kind ? membPrivGroupActionPreview(key, kind) : membPrivGroupPreview(key); };
      GAME.mut.member.memberDaySet = function (opts) { return membMemberDaySet(opts); };
      GAME.mut.member.memberDayPreview = function (opts) { return membMemberDayPreview(opts); };
      GAME.mut.member.winbackStart = function (opts) { return membWinbackStart(opts); };
      GAME.mut.member.winbackPreview = function (opts) { return membWinbackPreview(opts); };
    }
    /* 旧会话里 member 已注册时，补上 v2.78 的口，不覆盖已有 */
    if (GAME.sel && !GAME.sel.memberPointsDue) GAME.sel.memberPointsDue = membPointsDueView;
    if (GAME.mut && GAME.mut.member && !GAME.mut.member.pointsDueRun) {
      GAME.mut.member.pointsDuePreview = function (kind) { return membPointsDuePreview(kind); };
      GAME.mut.member.pointsDueRun = function (kind) { return membPointsDueRun(kind); };
    }
    /* 旧会话里 member 已注册时，补上 v3.10 的口，不覆盖已有 */
    if (GAME.sel && !GAME.sel.memberLayers) {
      GAME.sel.memberLayers = membLayerView;
      GAME.sel.memberWakePlan = membWakePlan;
      GAME.sel.memberGiftPlan = membGiftPlan;
    }
    if (GAME.mut && GAME.mut.member && !GAME.mut.member.wakeStart) {
      GAME.mut.member.wakePreview = function (couponKey) { return membWakePreview(couponKey); };
      GAME.mut.member.wakeStart = function (couponKey, opts) { return membWakeStart(couponKey, opts); };
      GAME.mut.member.giftPreview = function (kind) { return membGiftPreview(kind); };
      GAME.mut.member.giftStart = function (kind, opts) { return membGiftStart(kind, opts); };
    }
    return true;
  } catch (e) { return false; }
}
memberInstall();
/* 日推进：订阅 GAME 'time'，按天去重自跑（不改 SIM） */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { memberDayTick(membDay()); } catch (e) {} });
  }
} catch (e) {}

/* ================= 界面：品牌营销中心「会员运营」页签深化（稿 §12） =================
 * 等级分布 / 储值与存管冻结 / 覆盖倍数 / 积分负债三本账同屏。
 * 文案只写店里世界的事；储值提示写人话，不写条文号。 */
var memberTab = 'home';
var membGroupCity = ''; // 店群卡当前选中的城市（重画时不丢）
var membSeatStoreId = ''; // 留位卡当前选中的门店（重画时不丢）
var membWakeCouponChoice = 'mid'; // 唤醒卡当前选中的券面（重画时不丢）
function memberCenterHome(el, B, d) {
  if (!el) return;
  var st = memberState();
  var bal = st.stored.balance;
  var frozen = membStoredEscrowFrozen();
  var cash = membCash();
  var cover = membStoredCoverage();
  var coverTxt = bal > 0 ? (Math.round(cover * 100) / 100) + ' 倍' : '—';
  var coverWarn = bal > 0 && cover < 1;
  var pts = st.points;
  var tierRows = MEMB_TIERS.map(function (t) {
    var n = st.byTier[t] || 0;
    var pct = st.total > 0 ? Math.round(n / st.total * 1000) / 10 : 0;
    var def = st.tiers.filter(function (x) { return x.id === t; })[0] || {};
    var right = t === 'normal' ? '攒积分，1 分当 1 分钱攒着' : ('消费 ' + Math.round((def.discount || 1) * 100) / 10 + ' 折 · 积分 ×' + (def.pointsMult || 1));
    return '<tr><td>' + MEMB_TIER_NAMES[t] + '</td><td style="text-align:right">' + n.toLocaleString() + ' 人</td><td style="text-align:right">' + pct + '%</td><td>' + right + '</td></tr>';
  }).join('');
  var recentLog = st.log.slice(-6).reverse().map(function (l) {
    return '<div style="font-size:12px;padding:3px 0;border-bottom:1px dashed var(--line,#2a3444)">' + membFmtDate(l.day) + ' · ' + l.note + '</div>';
  }).join('');
  /* v2.19 运营台：四件事的说明与按钮，数与确认框、真账同一份 plan */
  var pEnroll = membOpPlan('enroll'), pStored = membOpPlan('stored'), pPoints = membOpPlan('points'), pRefund = membOpPlan('refund');
  function opRow(kind, title, desc) {
    var left = membOpCooldownLeft(kind);
    var btn = left > 0
      ? '<button class="actBtn" disabled style="opacity:.55">歇一歇 · ' + left + ' 天后再办</button>'
      : '<button class="actBtn" data-memb-act="' + kind + '">' + MEMB_OPS[kind].btn + '</button>';
    return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">' + title + '</b><br><span style="color:var(--mut)">' + desc + '</span></div>' +
      '<div>' + btn + '</div></div>';
  }
  var opsCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>这阵子办点什么</span></div>' +
    opRow('enroll', '入会活动', '在各店门口和商圈里招新，花 ' + membMoney(pEnroll.cost) + ' 现金，预计新来约 ' + pEnroll.members.toLocaleString() + ' 位注册会员。') +
    opRow('stored', '储值充值日', '充 ' + membMoney(pStored.payEach) + ' 送 ' + membMoney(pStored.giftEach) + '，预计约 ' + pStored.people.toLocaleString() + ' 位会员来充，先收进现金 ' + membMoney(pStored.principal) + '，卡里多欠会员 ' + membMoney(pStored.principal + pStored.gift) + '。' +
      (membStoredCoverage() < MEMB_PARAMS.storedCoverMin ? '眼下现金盖不住会员储值，这件事先办不了。' : '')) +
    opRow('points', '积分兑换周', pPoints.outstanding > 0
      ? '让会员拿攒着的积分换菜换券，预计用掉 ' + pPoints.redeem.toLocaleString() + ' 分，等于让利 ' + membMoney(pPoints.valueYuan) + '，欠会员的积分账同额减少。'
      : '会员还没攒下多少积分，等大家多来吃几顿、积分攒起来了再办。') +
    opRow('refund', '退卡退款', '把这阵子申请退卡的会员办了，退本金约 ' + membMoney(pRefund.amount) + '，送的部分作废，5 天内到账。') +
    '</div>';
  /* v2.23 老会员与店群：久没来的人按等级摆出来，能请回来多少写清；
   * 店群按城市选，办什么、花多少钱、影响哪几家店都写在按钮旁。 */
  var bands = membSleepBands();
  var btnStyle = 'min-height:44px;padding:10px 14px';
  function recallRow(scope, title) {
    var plan = membRecallPlan(scope);
    var pre = membRecallPreview(scope);
    var desc = plan && plan.targeted > 0
      ? '找 ' + plan.targeted.toLocaleString() + ' 人，先花 ' + membMoney(plan.upfront) + '，预计 ' + plan.windowDays + ' 天里约 ' + plan.returned.toLocaleString() + ' 人回来花 ' + membMoney(plan.spend) + '。'
      : (pre.reason || '');
    if (!pre.ok && plan && plan.targeted > 0) desc += pre.reason + '。';
    return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">' + title + '</b><br><span style="color:var(--mut)">' + desc + '</span></div>' +
      '<div><button class="actBtn" style="' + btnStyle + '" data-memb-recall="' + scope + '">请他们回来</button></div></div>';
  }
  var openCamp = st.recallCampaigns.filter(function (c) { return c.state === 'open'; })[0];
  var recallCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>久没来的老会员</span></div>' +
    '<div style="font-size:12px;line-height:1.7;color:var(--mut)">有 ' + bands.recallable.toLocaleString() + ' 位会员三个月没来了（注册 ' + bands.byTier.normal.toLocaleString() +
    ' 人、银卡 ' + bands.byTier.silver.toLocaleString() + ' 人、金卡 ' + bands.byTier.gold.toLocaleString() + ' 人、黑金 ' + bands.byTier.black.toLocaleString() + ' 人），发张回店券、让店员招呼一声，能请回来一部分。' +
    (bands.lost > 0 ? '另有 ' + bands.lost.toLocaleString() + ' 人半年多没来，先不打扰了。' : '') +
    (openCamp ? '上一期找的 ' + openCamp.targeted.toLocaleString() + ' 人还在回店券有效期里，到' + membFmtDate(openCamp.settleDay) + '结账看回来多少。' : '') + '</div>' +
    recallRow('gold', '请金卡和黑金老会员回来') +
    recallRow('silver', '请银卡以上的老会员回来') +
    recallRow('all', '请久没来的老会员回来') +
    '</div>';
  var groups = membStoreGroups();
  var curGroup = groups.filter(function (g) { return g.key === membGroupCity; })[0] || groups[0] || null;
  var groupCard;
  if (!curGroup) {
    groupCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>各店的会员群</span></div>' +
      '<div style="font-size:12px;color:var(--mut);line-height:1.7">还没有门店，等店开起来，店长会把常客拉进群里。</div></div>';
  } else {
    membGroupCity = curGroup.key;
    var warmTxt = curGroup.activity < MEMB_PARAMS.groupDead ? '群里有点冷清，先张罗一次把人气带回来。'
      : (curGroup.activity >= 70 ? '群里正热闹。' : '群里还算有人说话。');
    var cityOpts = groups.map(function (g) {
      return '<option value="' + g.key + '"' + (g.key === curGroup.key ? ' selected' : '') + '>' + g.city + '（' + g.stores.length + ' 家店）</option>';
    }).join('');
    function groupRow(kind, desc) {
      var plan = membCommunityPlan(curGroup.key, kind);
      var pre = membCommunityPreview(curGroup.key, kind);
      var extra = plan ? ('花 ' + membMoney(plan.cost) + '，预计新来约 ' + plan.enroll.toLocaleString() + ' 位会员' +
        (plan.spend > 0 ? '，群里的人回来花约 ' + membMoney(plan.spend) : '') + '。') : '';
      if (!pre.ok && pre.reason) extra += pre.reason + '。';
      return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
        '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">' + MEMB_PARAMS.communityKinds[kind].name + '</b><br><span style="color:var(--mut)">' + desc + extra + '</span></div>' +
        '<div><button class="actBtn" style="' + btnStyle + '" data-memb-group-act="' + kind + '">在' + curGroup.city + '办</button></div></div>';
    }
    groupCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>各店的会员群</span></div>' +
      '<div style="display:flex;align-items:center;gap:12px;padding:4px 0 8px">' +
      '<label style="font-size:12px">选一座城市的店群</label>' +
      '<select data-memb-group-city style="min-height:44px;padding:8px 10px;font-size:13px">' + cityOpts + '</select></div>' +
      '<div style="font-size:12px;line-height:1.7;color:var(--mut)">' + curGroup.city + '有 ' + curGroup.stores.length + ' 家店（' +
      curGroup.stores.map(function (s) { return s.name || ('门店' + s.id); }).join('、') + '），群里约 ' + curGroup.members.toLocaleString() + ' 位会员。' + warmTxt + '</div>' +
      groupRow('preview', '新菜先在群里露个脸，尝鲜的人会先来。') +
      groupRow('groupPrice', '群里的人到店有专享价，家里人最吃这一套。') +
      groupRow('chain', '群里接龙订餐，午市晚市一起备餐。') +
      '</div>';
  }
  /* v2.24 快要不来的老会员：回访单摆出来，派谁、怎么招呼、花多少、
   * 拖下去会怎样都写清；三个月没来的归上面请老会员回来那张卡。 */
  var churnTickets = membChurnTickets();
  var churnOpen = churnTickets.filter(function (t) { return t.state === '待处理' || t.state === '处理中'; });
  var churnClosed = churnTickets.filter(function (t) { return t.state === '已挽回' || t.state === '没挽回'; })[0];
  function churnRow(t) {
    var head = '<b style="font-size:13px">' + MEMB_SEG_NAMES[t.seg] + '里的' + MEMB_TIER_NAMES[t.tier] + ' · ' + t.count.toLocaleString() + ' 人</b><br>';
    if (t.state === '处理中') {
      return '<div style="padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)"><div style="font-size:12px;line-height:1.7">' + head +
        '<span style="color:var(--mut)">客服正在招呼（' + (MEMB_PARAMS.churnKinds[t.kind] ? MEMB_PARAMS.churnKinds[t.kind].name : '') + '），花了 ' + membMoney(t.cost) +
        '，到' + membFmtDate(t.settleDay) + '看回来多少。</span></div></div>';
    }
    var plan = membChurnPlan(t.id, 'coupon');
    var desc = '一个多月没来了，再拖下去就真成了久没来的老会员。' +
      (plan ? '发专属券招呼要先花 ' + membMoney(plan.upfront) + '，预计约 ' + plan.rescued.toLocaleString() + ' 人回来。' : '') +
      '这张单到' + membFmtDate(t.dueDay) + '还没人招呼，他们就沉下去了。';
    var btns = ['call', 'coupon', 'tasting'].map(function (k) {
      return '<button class="actBtn" style="' + btnStyle + '" data-memb-churn="' + t.id + '" data-memb-churn-kind="' + k + '">' + MEMB_PARAMS.churnKinds[k].name + '</button>';
    }).join(' ');
    return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="flex:1;font-size:12px;line-height:1.7">' + head + '<span style="color:var(--mut)">' + desc + '</span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">' + btns + '</div></div>';
  }
  var churnCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>快要不来的老会员</span></div>' +
    (churnOpen.length
      ? churnOpen.map(churnRow).join('')
      : '<div style="font-size:12px;color:var(--mut);line-height:1.7">眼下没有快要不来的老会员，大家都还常来。</div>') +
    (churnClosed
      ? '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding-top:6px">上一张单：' + MEMB_SEG_NAMES[churnClosed.seg] + '里的' + MEMB_TIER_NAMES[churnClosed.tier] +
        '回来 ' + (churnClosed.rescued || 0).toLocaleString() + ' 人' +
        ((churnClosed.unrescued || 0) > 0 ? '，' + churnClosed.unrescued.toLocaleString() + ' 人没回来' : '') + '。</div>'
      : '') +
    '</div>';
  /* v2.24 接下来几个节日：日期、还有几天、排没排活动都摆出来，
   * 能排的给三档按钮，排好的能取消。 */
  var festNodes = membFestNodes(5);
  function festRow(n) {
    var head = '<b style="font-size:13px">' + n.name + '</b> · ' + membFmtDate(n.festDay) + '（还有 ' + n.daysLeft + ' 天）<br>';
    var desc = n.blurb + '。';
    var btns = '';
    if (n.planState === '已排期') {
      desc += '已经排了活动（' + (MEMB_PARAMS.festTiers[n.tier] ? MEMB_PARAMS.festTiers[n.tier].name : '') + '），到那天办。';
      btns = '<button class="actBtn" style="' + btnStyle + '" data-memb-fest-cancel="' + n.entryId + '">取消活动</button>';
    } else if (n.planState === '已办完') {
      desc += '活动已经办完了。';
    } else if (n.daysLeft < MEMB_PARAMS.festPlanMinDays) {
      desc += '太近了，来不及备货排班，这回先不办。';
    } else if (n.daysLeft > MEMB_PARAMS.festPlanMaxDays) {
      desc += '还早，提前 ' + MEMB_PARAMS.festPlanMaxDays + ' 天内再排。';
    } else {
      btns = ['light', 'standard', 'grand'].map(function (k) {
        var d2 = MEMB_PARAMS.festTiers[k];
        return '<button class="actBtn" style="' + btnStyle + '" data-memb-fest="' + n.nodeId + '" data-memb-fest-tier="' + k + '">' +
          d2.name + ' ' + membMoney(d2.cost) + '</button>';
      }).join(' ');
    }
    return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="flex:1;font-size:12px;line-height:1.7">' + head + '<span style="color:var(--mut)">' + desc + '</span></div>' +
      (btns ? '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">' + btns + '</div>' : '') + '</div>';
  }
  var festCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>接下来几个节日</span></div>' +
    festNodes.map(festRow).join('') + '</div>';
  /* v2.25 高峰留位：选一家店，四档留法摆出来，每档留几桌、开办
   * 花多少、每天净赚净亏多少都写在按钮旁；留太多会亏，写明。 */
  var seatList = membSeatList();
  var curSeat = seatList.filter(function (x) { return String(x.storeId) === String(membSeatStoreId); })[0] || seatList[0] || null;
  var seatCard;
  if (!curSeat) {
    seatCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>高峰给会员留位</span></div>' +
      '<div style="font-size:12px;color:var(--mut);line-height:1.7">还没有门店，等店开起来，高峰时段能给老会员留几桌。</div></div>';
  } else {
    membSeatStoreId = String(curSeat.storeId);
    var seatOpts = seatList.map(function (x) {
      return '<option value="' + x.storeId + '"' + (String(x.storeId) === String(curSeat.storeId) ? ' selected' : '') + '>' +
        x.storeName + '（' + x.seatsTotal + ' 个座位' + (x.level !== 'off' ? ' · 已留 ' + x.seats + ' 个' : '') + '）</option>';
    }).join('');
    function seatRow(level, desc) {
      var plan = membSeatPlan(curSeat.storeId, level);
      var isCur = plan && plan.currentLevel === level;
      var extra = '';
      if (plan && level !== 'off') {
        extra = '留 ' + plan.seats + ' 个座位，开办 ' + membMoney(plan.cost) + '，预计每天净约 ' +
          (plan.daily.net >= 0 ? '多赚 ' + membMoney(plan.daily.net) : '亏 ' + membMoney(-plan.daily.net)) + '。';
        if (plan.cooldownLeft > 0 && !isCur) extra += '刚改过，歇 ' + plan.cooldownLeft + ' 天再改。';
      }
      var btn = isCur
        ? '<button class="actBtn" disabled style="' + btnStyle + ';opacity:.55">现在就是这样</button>'
        : '<button class="actBtn" style="' + btnStyle + '" data-memb-seat="' + level + '">' +
          (level === 'off' ? '取消留位' : MEMB_PARAMS.seatLevels[level].name) + '</button>';
      return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
        '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">' + MEMB_PARAMS.seatLevels[level].name + '</b><br>' +
        '<span style="color:var(--mut)">' + desc + extra + '</span></div><div>' + btn + '</div></div>';
    }
    var seatTotals = st.exclusive;
    seatCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>高峰给会员留位</span></div>' +
      '<div style="display:flex;align-items:center;gap:12px;padding:4px 0 8px;flex-wrap:wrap">' +
      '<label style="font-size:12px">选一家店</label>' +
      '<select data-memb-seat-store style="min-height:44px;padding:8px 10px;font-size:13px;max-width:100%">' + seatOpts + '</select></div>' +
      '<div style="font-size:12px;line-height:1.7;color:var(--mut)">午市 11:30–13:30、晚市 17:30–20:30 给银卡以上会员留座，金卡黑金优先，非高峰全放开。' +
      '会员不用等位会回来更勤，散客看着留座等位会走掉一些，留几桌划算、留一大片多半亏。' +
      (curSeat.level !== 'off'
        ? curSeat.storeName + '现在' + curSeat.levelName + '，高峰留 ' + curSeat.seats + ' 个座位，已留 ' + curSeat.days + ' 天，会员多花约 ' +
          membMoney(curSeat.benefitYuan) + '、散客少收约 ' + membMoney(curSeat.lostYuan) + '，净约 ' +
          (curSeat.netYuan >= 0 ? '多赚 ' + membMoney(curSeat.netYuan) : '亏 ' + membMoney(-curSeat.netYuan)) + '。'
        : curSeat.storeName + '现在不留位，高峰会员和散客一起等。') +
      (seatTotals.benefitTotal > 0
        ? '全网留位至今会员多花约 ' + membMoney(seatTotals.benefitTotal) + '、散客少收约 ' + membMoney(seatTotals.lostTotal) + '。'
        : '') + '</div>' +
      seatRow('few', '高峰留一小片，老会员基本不用等，散客也不太挤。') +
      seatRow('some', '高峰留一排，会员更稳当，散客等位开始变长。') +
      seatRow('many', '高峰留一大片，会员随到随坐，散客看着空桌等位最伤人气。') +
      (curSeat.level !== 'off' ? seatRow('off', '座位全放开先到先得，会员高峰也要一起等。') : '') +
      '</div>';
  }
  /* v2.26 金卡黑金专享菜：两个位子摆出来，每格写清放的是哪道、
   * 卖了多少、进了多少钱；空位能挑菜放进来，满格能换一道或
   * 撤下来。挑菜的名单只给已经定型的菜。 */
  var dishView = membExclusiveDishView();
  function dishOpts() {
    if (!dishView.candidates.length) return '<option value="">眼下没有能挑的菜</option>';
    return dishView.candidates.map(function (c) {
      return '<option value="' + membEsc(c.dishId) + '">' + membEsc(c.name) + ' · ' + membMoney(c.price) +
        (c.onMenu ? ' · 现在所有人都能点' : ' · 现在停卖') + '</option>';
    }).join('');
  }
  function dishSlotRow(slot, idx) {
    var pick = '<select data-memb-dish-pick="' + idx + '" style="min-height:44px;padding:8px 10px;font-size:13px;max-width:100%">' + dishOpts() + '</select>';
    if (!slot) {
      return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444);flex-wrap:wrap">' +
        '<div style="flex:1;min-width:200px;font-size:12px;line-height:1.7"><b style="font-size:13px">位子' + (idx === 0 ? '一' : '二') + ' · 还空着</b><br>' +
        '<span style="color:var(--mut)">挑一道菜放进来，只给金卡和黑金会员点。</span></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + pick +
        '<button class="actBtn" style="' + btnStyle + '" data-memb-dish-set="' + idx + '">放进这个位子</button></div></div>';
    }
    var lastTxt = slot.lastDay > 0
      ? '最近一天卖了 ' + slot.lastSold.toLocaleString() + ' 份、进账 ' + membMoney(slot.lastRev) + '。'
      : '还没开卖，等金卡黑金会员来点。';
    var stateTxt = slot.soldout ? '今天食材不够，这道菜卖完了。' : (slot.limited ? '食材有点紧，这道菜今天限量。' : '');
    return '<div style="padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="font-size:12px;line-height:1.7"><b style="font-size:13px">位子' + (idx === 0 ? '一' : '二') + ' · ' + membEsc(slot.name) + '</b> · ' + membMoney(slot.price) + '<br>' +
      '<span style="color:var(--mut)">放进来 ' + slot.days + ' 天，累计卖出 ' + slot.sold.toLocaleString() + ' 份、进账 ' +
      membMoney(slot.rev) + '、食材花了 ' + membMoney(slot.cost) + '。' + lastTxt + stateTxt + '</span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:4px">' + pick +
      '<button class="actBtn" style="' + btnStyle + '" data-memb-dish-set="' + idx + '">换成这道</button>' +
      '<button class="actBtn" style="' + btnStyle + '" data-memb-dish-cancel="' + membEsc(slot.dishId) + '">撤下来</button></div></div>';
  }
  var dishCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>金卡黑金专享菜</span></div>' +
    '<div style="font-size:12px;line-height:1.7;color:var(--mut)">全网留两个位子，只给金卡和黑金会员点，不占菜单的十二个位子。' +
    '金卡黑金会员有 ' + dishView.goldBlack.toLocaleString() + ' 人，专享菜就是给他们留的念想：放得对，他们来得更勤；' +
    '普通客人点不到这道菜，菜单上的其他菜照常卖。' +
    (dishView.used > 0
      ? '两个位子至今一共卖出 ' + dishView.soldTotal.toLocaleString() + ' 份、进账 ' + membMoney(dishView.revTotal) +
        '、食材花了 ' + membMoney(dishView.costTotal) + '。'
      : '位子还空着，挑一道拿手的菜放进来试试。') + '</div>' +
    dishView.slots.map(dishSlotRow).join('') +
    '</div>';
  /* v2.27 黑金新品优先试吃：定型的新菜先给黑金会员尝，试吃中/
   * 反馈待拍板/先给金卡黑金卖一周/刚上市首周都摆出来，拍板按
   * 钮与确认框同一份预检。 */
  var tasteView = membTastingView();
  function tasteOpts() {
    if (!tasteView.candidates.length) return '<option value="">眼下没有定型待上市的新菜</option>';
    return tasteView.candidates.map(function (c) {
      return '<option value="' + membEsc(c.dishId) + '">' + membEsc(c.name) + ' · ' + membMoney(c.price) +
        ' · 品质 ' + c.quality + ' 分' + (c.unstable ? ' · 口味还不稳' : '') + '</option>';
    }).join('');
  }
  function tasteFeedbackTxt(fb) {
    if (!fb) return '';
    return '黑金会员试吃反馈：<b>' + fb.gradeLabel + '</b>，尝过的约 ' + Math.round(fb.praise * 100) +
      '% 说好、约 ' + Math.round(fb.repurchase * 100) + '% 想再来吃' +
      (fb.sampled > 0 ? '（试吃卖出 ' + fb.sampled.toLocaleString() + ' 份）' : '') + '。';
  }
  function tasteDecideBtns(dishId) {
    return [['direct', '直接全员上市'], ['presale', '先给金卡黑金卖一周'], ['discount', '降一成价上市'],
      ['exclusive', '放进专享位'], ['rework', '回炉改配方'], ['drop', '先不上']]
      .map(function (a) {
        return '<button class="actBtn" style="' + btnStyle + '" data-memb-taste-decide="' + membEsc(dishId) +
          '" data-memb-taste-action="' + a[0] + '">' + a[1] + '</button>';
      }).join(' ');
  }
  var tasteRows = '';
  tasteView.active.forEach(function (r) {
    tasteRows += '<div style="padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="font-size:12px;line-height:1.7"><b style="font-size:13px">正在试吃 · ' + membEsc(r.name) + '</b> · 试吃价 ' +
      membMoney(r.tastePrice) + '（正式价 ' + membMoney(r.price) + '）<br>' +
      '<span style="color:var(--mut)">只有黑金会员能点，还剩 ' + r.daysLeft + ' 天。已卖出 ' + r.sold.toLocaleString() +
      ' 份、进账 ' + membMoney(r.rev) + '、食材花了 ' + membMoney(r.cost) +
      (r.ratingAvg > 0 ? '，尝过的人平均打 ' + r.ratingAvg + ' 分' : '') + '。试吃完出反馈，再定怎么上市。</span></div></div>';
  });
  tasteView.feedback.forEach(function (r) {
    tasteRows += '<div style="padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="font-size:12px;line-height:1.7"><b style="font-size:13px">等你拍板 · ' + membEsc(r.name) + '</b> · ' +
      membMoney(r.price) + '<br><span style="color:var(--mut)">' + tasteFeedbackTxt(r.feedback) +
      '试吃进账 ' + membMoney(r.rev) + '、食材花了 ' + membMoney(r.cost) + '。</span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' + tasteDecideBtns(r.dishId) + '</div></div>';
  });
  tasteView.presale.forEach(function (r) {
    var ps = r.presale || {};
    tasteRows += '<div style="padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="font-size:12px;line-height:1.7"><b style="font-size:13px">先给金卡黑金卖 · ' + membEsc(r.name) + '</b> · ' +
      membMoney(r.price) + '<br><span style="color:var(--mut)">只有金卡和黑金会员能点，还剩 ' + (ps.daysLeft || 0) +
      ' 天，卖满一周自动全员开卖。已卖出 ' + (ps.sold || 0).toLocaleString() + ' 份、进账 ' + membMoney(ps.rev || 0) +
      (ps.ratingAvg > 0 ? '，平均打 ' + ps.ratingAvg + ' 分' : '') + '。这一周卖得怎么样，会算进上市评估。</span></div></div>';
  });
  tasteView.launched.forEach(function (r) {
    var b = r.boost || {};
    var assess = r.presale && r.presale.assessment ? r.presale.assessment.label + '。' : '';
    tasteRows += '<div style="padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="font-size:12px;line-height:1.7"><b style="font-size:13px">刚上市 · ' + membEsc(r.name) + '</b><br>' +
      '<span style="color:var(--mut)">' + tasteFeedbackTxt(r.feedback) + assess +
      (b.mult > 1 ? '上市首周正旺，卖得比平常快。' : b.mult < 1 ? '上市首周慢一些，客人还在慢慢认这道菜。' : '上市首周照常卖。') +
      '</span></div></div>';
  });
  var tasteStartRow = tasteView.black > 0
    ? '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 0">' +
      '<select data-memb-taste-pick style="min-height:44px;padding:8px 10px;font-size:13px;max-width:100%">' + tasteOpts() + '</select>' +
      '<select data-memb-taste-days style="min-height:44px;padding:8px 10px;font-size:13px">' +
      [3, 4, 5, 6, 7].map(function (n) {
        return '<option value="' + n + '"' + (n === MEMB_PARAMS.tastingDaysDefault ? ' selected' : '') + '>试吃 ' + n + ' 天</option>';
      }).join('') + '</select>' +
      '<select data-memb-taste-discount style="min-height:44px;padding:8px 10px;font-size:13px">' +
      MEMB_PARAMS.tastingDiscounts.map(function (dc) {
        return '<option value="' + dc + '"' + (dc === MEMB_PARAMS.tastingDiscountDefault ? ' selected' : '') +
          '>试吃价' + membDiscountLabel(dc) + '</option>';
      }).join('') + '</select>' +
      '<button class="actBtn" style="' + btnStyle + '" data-memb-taste-start>开启黑金试吃</button>' +
      (tasteView.candidates.length
        ? '<span style="font-size:12px;color:var(--mut)">也可以不试吃：先给金卡黑金卖一周再全员上市。</span>' +
          tasteView.candidates.slice(0, 3).map(function (c) {
            return '<button class="actBtn" style="' + btnStyle + '" data-memb-taste-decide="' + membEsc(c.dishId) +
              '" data-memb-taste-action="presale">「' + membEsc(c.name) + '」先给金卡黑金卖一周</button>';
          }).join(' ')
        : '') +
      '</div>'
    : '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding:8px 0">眼下还没有黑金会员，没人能先尝新菜。等有了黑金会员，再开启试吃。</div>';
  var tasteCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>黑金新品优先试吃</span></div>' +
    '<div style="font-size:12px;line-height:1.7;color:var(--mut)">新菜定型后、正式上市前，先给黑金会员尝几天：只有黑金能点，' +
    '不占菜单的十二个位子，也不占专享菜的两个位子。黑金会员有 ' + tasteView.black.toLocaleString() + ' 人。' +
    '试吃反响热烈，上市首周卖得更旺；反响平平，可以降价上市或回炉改配方。' +
    (tasteView.soldTotal > 0
      ? '试吃至今一共卖出 ' + tasteView.soldTotal.toLocaleString() + ' 份、进账 ' + membMoney(tasteView.revTotal) +
        '、食材花了 ' + membMoney(tasteView.costTotal) + '。'
      : '还没开启过试吃，挑一道定型的新菜让黑金会员先尝尝。') + '</div>' +
    tasteRows + tasteStartRow + '</div>';
  /* v2.44 会员日子与老朋友：分等级招呼规矩、门店会员群、每月
   * 会员日、认真请久没来的老会员回来，四件事都摆在卡片区，
   * 花多少钱、回来多少人写在按钮旁。 */
  var deepView = membDeepView();
  function deepSel(attr, options, cur) {
    return '<select ' + attr + ' style="min-height:44px;padding:8px 10px;font-size:13px;max-width:100%">' +
      options.map(function (o) {
        return '<option value="' + o[0] + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select>';
  }
  var autoRows = deepView.auto.map(function (p) {
    var rule = st.deep.auto.rules[p.tier];
    var status = p.enabled
      ? '正按规矩招呼，这个月已花 ' + membMoney(p.spentMonth) + '，还剩 ' + membMoney(p.budgetLeft) +
        '。下一轮预计招呼 ' + p.targeted.toLocaleString() + ' 人、约 ' + p.returned.toLocaleString() + ' 人回来花 ' + membMoney(p.spend) + '。'
      : '还没定规矩。开了之后' + p.triggerName + '，预计一轮招呼 ' + p.targeted.toLocaleString() +
        ' 人、约 ' + p.returned.toLocaleString() + ' 人回来花 ' + membMoney(p.spend) + '。';
    if (rule.lastSkipReason && p.enabled) status += '上一轮没跑：' + rule.lastSkipReason + '。';
    return '<div style="padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="font-size:12px;line-height:1.7"><b style="font-size:13px">' + p.tierName + '</b> · ' +
      (st.byTier[p.tier] || 0).toLocaleString() + ' 人<br><span style="color:var(--mut)">' + status + '</span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:4px">' +
      deepSel('data-memb-auto-trigger="' + p.tier + '"',
        Object.keys(MEMB_PARAMS.autoTriggers).map(function (k) { return [k, MEMB_PARAMS.autoTriggers[k].name]; }), p.trigger) +
      deepSel('data-memb-auto-freq="' + p.tier + '"',
        [[3, '至少隔 3 天'], [7, '至少隔 7 天'], [14, '至少隔 14 天'], [30, '至少隔 30 天']], p.freqDays) +
      deepSel('data-memb-auto-budget="' + p.tier + '"',
        [[3000, '每月最多花 ¥3,000'], [4000, '每月最多花 ¥4,000'], [5000, '每月最多花 ¥5,000'], [6000, '每月最多花 ¥6,000'], [12000, '每月最多花 ¥12,000'], [30000, '每月最多花 ¥30,000']], p.budgetCap) +
      '<button class="actBtn" style="' + btnStyle + '" data-memb-auto-set="' + p.tier + '">' + (p.enabled ? '按新规矩办' : '定下规矩') + '</button>' +
      (p.enabled ? '<button class="actBtn" style="' + btnStyle + '" data-memb-auto-pause="' + p.tier + '">先停一停</button>' : '') +
      '</div></div>';
  }).join('');
  var groupOptsHtml = deepView.groupOptions.filter(function (o) { return !o.exists; }).map(function (o) {
    return [o.key, o.name + '（约 ' + o.members.toLocaleString() + ' 人 · 建群 ' + membMoney(o.createCost) + '）'];
  });
  var privGroupRows = deepView.groups.map(function (g) {
    var warm = g.activity < MEMB_PARAMS.groupDead ? '群里有点冷清，先张罗一次。'
      : (g.activity >= 70 ? '群里正热闹。' : '群里还算有人说话。');
    var btns = ['coupon', 'groupBuy'].map(function (k) {
      var plan = membPrivGroupPlan(g.key, k);
      return '<button class="actBtn" style="' + btnStyle + '" data-memb-pgroup-act="' + g.key + '" data-memb-pgroup-kind="' + k + '">' +
        MEMB_PARAMS.privGroupKinds[k].name + (plan && plan.cooldownLeft > 0 ? ' · 歇 ' + plan.cooldownLeft + ' 天' : '') + '</button>';
    }).join(' ');
    return '<div style="padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="font-size:12px;line-height:1.7"><b style="font-size:13px">' + membEsc(g.name) + '</b> · 群里约 ' +
      g.members.toLocaleString() + ' 位会员<br><span style="color:var(--mut)">' + warm +
      '群友多来一趟累计约 ' + g.ordersTotal.toLocaleString() + ' 人次、花约 ' + membMoney(g.spendTotal) +
      (g.unpaidYuan > 0 ? '，还欠着维护钱 ' + membMoney(g.unpaidYuan) : '') + '。</span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' + btns + '</div></div>';
  }).join('');
  var privGroupCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>门店会员群</span></div>' +
    '<div style="font-size:12px;line-height:1.7;color:var(--mut)">按一家店或一个商圈把常客拉进群，群里发专属券、拼一单，常客会多来；' +
    '没人张罗群会慢慢冷清，维护群每天也要花一点钱。</div>' +
    (privGroupRows || '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding:6px 0">还没建群，挑一家店或一个商圈先建一个。</div>') +
    (groupOptsHtml.length
      ? '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 0">' +
        deepSel('data-memb-pgroup-pick', groupOptsHtml, groupOptsHtml[0][0]) +
        '<button class="actBtn" style="' + btnStyle + '" data-memb-pgroup-create>建这个群</button></div>'
      : (membStores().length ? '<div style="font-size:12px;color:var(--mut);padding:6px 0">能建的群都建好了。</div>'
        : '<div style="font-size:12px;color:var(--mut);padding:6px 0">还没有门店，等店开起来再建群。</div>')) +
    '</div>';
  var mdPlan = deepView.memberDay;
  var mdLastTxt = mdPlan.last
    ? (mdPlan.last.skipped ? '上个月会员日现金不够备货，没办成。'
      : '上次会员日多回来约 ' + mdPlan.last.people.toLocaleString() + ' 位会员、多花约 ' + membMoney(mdPlan.last.gross) +
        '，净约 ' + (mdPlan.last.net >= 0 ? '多赚 ' + membMoney(mdPlan.last.net) : '亏 ' + membMoney(-mdPlan.last.net)) + '。')
    : '还没办过会员日。';
  var memberDayCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>每月会员日</span></div>' +
    '<div style="font-size:12px;line-height:1.7;color:var(--mut)">' +
    (mdPlan.enabled
      ? '每月 ' + mdPlan.dayOfMonth + ' 日是会员日，下一次是' + membFmtDate(mdPlan.nextDay) +
        '，预计多回来约 ' + mdPlan.people.toLocaleString() + ' 位会员、多花约 ' + membMoney(mdPlan.gross) + '。'
      : '定一个固定日子，每月那天会员多打折、双倍积分，还有金卡黑金专属菜，预计多回来约 ' +
        mdPlan.people.toLocaleString() + ' 位会员。') + mdLastTxt + '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 0">' +
    deepSel('data-memb-mday-day', [8, 15, 18, 22, 28].map(function (n) { return [n, '每月 ' + n + ' 日']; }), mdPlan.dayOfMonth) +
    deepSel('data-memb-mday-disc', [[0, '不多打折'], [0.05, '多打九五折'], [0.10, '多打九折']], mdPlan.extraDiscount) +
    deepSel('data-memb-mday-points', [[1, '双倍积分'], [0, '积分照常']], mdPlan.doublePoints ? 1 : 0) +
    deepSel('data-memb-mday-dish', [[1, '有专属菜'], [0, '没有专属菜']], mdPlan.exclusiveDish ? 1 : 0) +
    '<button class="actBtn" style="' + btnStyle + '" data-memb-mday-set>' + (mdPlan.enabled ? '按新日子办' : '定下会员日') + '</button>' +
    (mdPlan.enabled ? '<button class="actBtn" style="' + btnStyle + '" data-memb-mday-pause>先停一停</button>' : '') +
    '</div></div>';
  var wbOpen = deepView.winback.filter(function (c) { return c.state === 'open'; })[0];
  var wbLast = deepView.winback.filter(function (c) { return c.state === 'settled' && c.report; })[0];
  var wbPlan = membWinbackPlan({});
  var winbackCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>久没来的老会员 · 认真请一回</span></div>' +
    '<div style="font-size:12px;line-height:1.7;color:var(--mut)">' +
    (wbOpen
      ? '这一期找了 ' + wbOpen.targeted.toLocaleString() + ' 位老会员（' + wbOpen.channelName + '、' + wbOpen.toneName +
        '），到' + membFmtDate(wbOpen.settleDay) + '结账看回来多少。'
      : '挑一笔钱、一种招呼法子、一种说法，认真请一批久没来的老会员回来。按眼下这样办，预计找 ' +
        wbPlan.targeted.toLocaleString() + ' 人、约 ' + wbPlan.returned.toLocaleString() + ' 人回来花 ' + membMoney(wbPlan.spend) + '。') +
    (wbLast ? '上一期复盘：找了 ' + wbLast.report.targeted.toLocaleString() + ' 人，回来 ' +
      wbLast.report.returned.toLocaleString() + ' 人（约 ' + Math.round(wbLast.report.rate * 1000) / 10 + '%），花了 ' +
      membMoney(wbLast.report.spend) + '，净约 ' + (wbLast.report.net >= 0 ? '多赚 ' + membMoney(wbLast.report.net) : '亏 ' + membMoney(-wbLast.report.net)) +
      '。' + wbLast.report.verdict + '。' : '') + '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 0">' +
    deepSel('data-memb-winback-budget', MEMB_PARAMS.winbackBudgets.map(function (n) { return [n, '这一期最多花 ' + membMoney(n)]; }), MEMB_PARAMS.winbackBudgets[1]) +
    deepSel('data-memb-winback-channel', Object.keys(MEMB_PARAMS.winbackChannels).map(function (k) { return [k, MEMB_PARAMS.winbackChannels[k].name]; }), 'call') +
    deepSel('data-memb-winback-tone', Object.keys(MEMB_PARAMS.winbackTones).map(function (k) { return [k, MEMB_PARAMS.winbackTones[k].name]; }), 'gift') +
    '<button class="actBtn" style="' + btnStyle + '" data-memb-winback-start>认真请一回</button>' +
    '</div></div>';
  var deepCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>分等级招呼老会员</span></div>' +
    '<div style="font-size:12px;line-height:1.7;color:var(--mut)">给每个等级定下规矩，客服就照着招呼：什么时候招呼、至少隔几天、每月最多花多少。' +
    '回来的人多花的钱真进账，券只按真回来的人算，到了每月上限就停一停。</div>' + autoRows + '</div>' +
    privGroupCard + memberDayCard + winbackCard;
  /* v2.78 快作废的积分：多少、值多少钱、还有几天、两种处置各花
   * 多少、办了会怎样、不办会怎样，都写在按钮旁。 */
  var pdView = membPointsDueView();
  var pdRemind = pdView.remind, pdExtend = pdView.extend;
  var pdOpen = pdView.open.filter(function (c) { return c.kind === 'remind'; })[0];
  var pdRepeat = pdView.open.filter(function (c) { return c.kind === 'repeat'; })[0];
  var pdDuePoints = Math.max(pdRemind.points, pdExtend.points);
  var pdMinDays = pdRemind.minDaysLeft != null ? pdRemind.minDaysLeft : pdExtend.minDaysLeft;
  var pdBody;
  if (!(pdDuePoints > 0)) {
    pdBody = '<div style="font-size:12px;color:var(--mut);line-height:1.7">眼下没有快作废的积分，大家攒的分都还早。积分放满两年没用会作废，快到日子时这里会提醒你处置。</div>';
  } else if (pdDuePoints < MEMB_PARAMS.pointsDueMinPoints) {
    pdBody = '<div style="font-size:12px;color:var(--mut);line-height:1.7">有 ' + pdDuePoints.toLocaleString() + ' 分' + pdMinDays + ' 天内就要作废，还不值得专门招呼，等攒成一笔再说。</div>';
  } else {
    pdBody = '<div style="font-size:12px;color:var(--mut);line-height:1.7">有 <b>' + pdDuePoints.toLocaleString() + ' 分</b>（值 ' + membMoney(Math.max(pdRemind.valueYuan, pdExtend.valueYuan)) + '）' +
      pdMinDays + ' 天内就要作废，约 ' + Math.max(pdRemind.holders, pdExtend.holders).toLocaleString() + ' 位会员攒着。不管它，到日子就作废，会员白攒了两年、心里不痛快，接下来一阵子来得会少些；提醒或延期就能避开。</div>' +
      '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">提醒他们回来用掉</b><br><span style="color:var(--mut)">挨个提醒先花 ' + membMoney(pdRemind.touch) +
      '，预计约 ' + pdRemind.returned.toLocaleString() + ' 人回来吃一顿、花约 ' + membMoney(pdRemind.spend) + '，用掉约 ' + pdRemind.redeemPoints.toLocaleString() +
      ' 分抵账；回来的人里约 ' + pdRemind.repeatPeople.toLocaleString() + ' 人三周内还会再来一趟。没回来的人，分照样作废。</span></div>' +
      '<div><button class="actBtn" style="' + btnStyle + '" data-memb-pdue="remind">提醒回来用分</button></div></div>' +
      '<div style="display:flex;align-items:center;gap:12px;padding:8px 0">' +
      '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">给这批分延期三个月</b><br><span style="color:var(--mut)">逐人改账、客服说明花 ' + membMoney(pdExtend.cost) +
      '，这批分晚三个月作废，会员不用白攒；欠会员的账一分不少，日后真用掉时让利照记。同一批分只能延一次。</span></div>' +
      '<div><button class="actBtn" style="' + btnStyle + '" data-memb-pdue="extend">延期三个月</button></div></div>' +
      (pdView.cooldownLeft > 0 ? '<div style="font-size:12px;color:var(--mut);line-height:1.7">上一回刚为积分招呼过会员，歇 ' + pdView.cooldownLeft + ' 天再办，免得人家嫌烦。</div>' : '');
  }
  if (pdOpen) {
    pdBody += '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding-top:6px">已经提醒了约 ' + pdOpen.holders.toLocaleString() + ' 位会员，到' + membFmtDate(pdOpen.settleDay) + '看回来多少、用掉多少分。</div>';
  }
  if (pdRepeat) {
    pdBody += '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding-top:6px">上回回来用分的会员里，约 ' + pdRepeat.people.toLocaleString() + ' 人这阵子还会再来一趟。</div>';
  }
  if (pdView.totals.expireHurtRuns > 0) {
    pdBody += '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding-top:6px">此前有 ' + pdView.totals.expireHurtPoints.toLocaleString() +
      ' 分没等到提醒就作废了，会员心里不痛快过一阵子。</div>';
  }
  if (pdView.totals.runs > 0) {
    pdBody += '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding-top:6px">到现在办过 ' + pdView.totals.runs + ' 回：回来用分约 ' + pdView.totals.returned.toLocaleString() +
      ' 人、用掉 ' + pdView.totals.redeemedPoints.toLocaleString() + ' 分，延期保住 ' + pdView.totals.extendedPoints.toLocaleString() + ' 分。</div>';
  }
  var pointsDueCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>快作废的积分</span></div>' + pdBody + '</div>';
  /* v3.10 会员近况：四拨人各多少、沉睡的怎么唤醒、生日礼与
   * 升级礼发给谁、花多少、预计回来多少，都写在按钮旁；数与
   * 确认框、真账同一份 plan。快作废积分只报数，处置在上面
   * 「快作废的积分」那张卡，不在这里重复办。 */
  var layerView = membLayerView();
  var layerRows = layerView.layers.map(function (l) {
    return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">' + l.name + '</b> · ' +
      l.people.toLocaleString() + ' 人（占 ' + l.share + '%）<br><span style="color:var(--mut)">' + l.desc +
      (l.avgSpend12 > 0 ? '。近一年人均花约 ' + membMoney(l.avgSpend12) + '、约来 ' + l.estVisitsYear + ' 次' : '') +
      '。</span></div></div>';
  }).join('');
  function layerActRow(kind, title, desc, btnText, extraHtml) {
    return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">' + title + '</b><br>' +
      '<span style="color:var(--mut)">' + desc + '</span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:flex-end">' +
      (extraHtml || '') +
      '<button class="actBtn" style="' + btnStyle + '" data-memb-layer="' + kind + '">' + btnText + '</button></div></div>';
  }
  var wakePlan = membWakePlan(membWakeCouponChoice) || membWakePlan('mid');
  var wakePre = membWakePreview(wakePlan.couponKey);
  var wakeDesc = wakePlan.targeted > 0
    ? '这一期找 ' + wakePlan.targeted.toLocaleString() + ' 位沉睡老会员，先花招呼钱 ' + membMoney(wakePlan.touch) +
      '，预计到' + membFmtDate(wakePlan.settleDay) + '约 ' + wakePlan.returned.toLocaleString() + ' 人回来核销、花约 ' +
      membMoney(wakePlan.spend) + '，券钱约 ' + membMoney(wakePlan.coupon) + '按真回来的人算。券发得越大，回来的人越多。'
    : (wakePre.reason || '');
  if (!wakePre.ok && wakePlan.targeted > 0) wakeDesc += wakePre.reason + '。';
  var wakeSel = '<select data-memb-wake-coupon style="min-height:44px;padding:8px 10px;font-size:13px;max-width:100%">' +
    MEMB_PARAMS.wakeCoupons.map(function (c) {
      return '<option value="' + c.key + '"' + (c.key === wakePlan.couponKey ? ' selected' : '') + '>' + c.name + '</option>';
    }).join('') + '</select>';
  var bdayPlan = membGiftPlan('birthday'), bdayPre = membGiftPreview('birthday');
  var bdayDesc = bdayPlan.targeted > 0
    ? '未来一周约 ' + bdayPlan.targeted.toLocaleString() + ' 位会员过生日，先花招呼钱 ' + membMoney(bdayPlan.touch) +
      '，预计约 ' + bdayPlan.returned.toLocaleString() + ' 人回来核销、花约 ' + membMoney(bdayPlan.spend) +
      '，券钱约 ' + membMoney(bdayPlan.coupon) + '按真回来的人算。'
    : (bdayPre.reason || '');
  if (!bdayPre.ok && bdayPlan.targeted > 0) bdayDesc += bdayPre.reason + '。';
  if (bdayPlan.excludedTiers.length && bdayPlan.targeted > 0) {
    bdayDesc += bdayPlan.excludedTiers.map(function (t) { return MEMB_TIER_NAMES[t]; }).join('、') +
      '已定下生日自己招呼的规矩，这次不重复发。';
  }
  var upPlan = membGiftPlan('upgrade'), upPre = membGiftPreview('upgrade');
  var upDesc = upPlan.targeted > 0
    ? '刚升上来的会员有 ' + upPlan.pendingTotal.toLocaleString() + ' 人，这一期给 ' + upPlan.targeted.toLocaleString() +
      ' 人发升级礼，先花招呼钱 ' + membMoney(upPlan.touch) + '，预计约 ' + upPlan.returned.toLocaleString() +
      ' 人回来核销、花约 ' + membMoney(upPlan.spend) + '，券钱约 ' + membMoney(upPlan.coupon) + '按真回来的人算。'
    : (upPre.reason || '');
  if (!upPre.ok && upPlan.targeted > 0) upDesc += upPre.reason + '。';
  var layerOpenTxt = layerView.open.map(function (c) {
    var nm = c.kind === 'wake' ? '唤醒沉睡会员' : (c.kind === 'birthday' ? '生日礼' : '升级礼');
    return nm + '发出去的 ' + c.targeted.toLocaleString() + ' 张券，到' + membFmtDate(c.settleDay) + '看核销多少';
  }).join('；');
  var layerCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>会员近况</span></div>' +
    layerRows +
    (layerView.pointsDue.points > 0
      ? '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding:6px 0">另有 ' +
        layerView.pointsDue.points.toLocaleString() + ' 积分' + layerView.pointsDue.minDaysLeft +
        ' 天内就要作废，约 ' + layerView.pointsDue.holders.toLocaleString() +
        ' 位会员攒着——在上面「快作废的积分」里提醒他们回来用掉、或给这批分延期。</div>'
      : '') +
    layerActRow('wake', '唤醒沉睡会员', wakeDesc, '发唤醒券', wakeSel) +
    layerActRow('birthday', '给寿星发生日礼', bdayDesc, '发生日礼') +
    layerActRow('upgrade', '给刚升级的会员发礼', upDesc, '发升级礼') +
    (layerOpenTxt ? '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding-top:6px">' + layerOpenTxt + '。</div>' : '') +
    (layerView.totals.runs > 0
      ? '<div style="font-size:12px;color:var(--mut);line-height:1.7;padding-top:6px">到现在办过 ' + layerView.totals.runs +
        ' 期：发出 ' + layerView.totals.issued.toLocaleString() + ' 张券，回来核销 ' +
        layerView.totals.redeemed.toLocaleString() + ' 人、花约 ' + membMoney(layerView.totals.spend) +
        '，作废 ' + layerView.totals.expiredCoupons.toLocaleString() + ' 张。</div>'
      : '') +
    '</div>';
  el.innerHTML =
    '<h4>会员运营</h4>' +
    '<div style="font-size:12px;color:var(--mut);margin:2px 0 10px">共 ' + st.total.toLocaleString() + ' 位会员。会员花的钱约占全店生意的 45%，老会员回来的次数是非会员的两三倍。</div>' +
    opsCard + pointsDueCard + layerCard + deepCard + seatCard + dishCard + tasteCard + churnCard + festCard + recallCard + groupCard +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
    '<div class="revCard" style="margin:0"><div class="rh"><span>会员等级</span></div>' +
    '<table style="width:100%;font-size:12px;border-collapse:collapse">' + tierRows + '</table>' +
    '<div style="font-size:12px;color:var(--mut);margin-top:6px">升级看的是真金白银的花销：银卡要花满 ¥2,000，金卡 ¥8,000，黑金 ¥20,000。充卡送的钱不算数。</div></div>' +
    '<div class="revCard" style="margin:0"><div class="rh"><span>会员储值</span>' + (coverWarn ? '<span class="pill warn">现金盖不住储值</span>' : '<span class="pill">还稳当</span>') + '</div>' +
    '<div style="font-size:12px;line-height:1.9">' +
    '会员卡里还没花的钱：<b>' + membMoney(bal) + '</b>' + (st.stored.historyEstimated && st.stored.seedEstimated > 0 ? '（其中 ' + membMoney(st.stored.seedEstimated) + ' 是早先攒下的，账记得早，只能算个估数）' : '') + '<br>' +
    '这笔钱里有一部分要留作备付，专门留着给会员退卡和花卡用：<b>' + membMoney(frozen) + '</b><br>' +
    '公司手头的现金：<b>' + membMoney(cash) + '</b> · 现金盖储值的倍数：' + coverTxt + '<br>' +
    '单张记名卡最多存 ¥5,000。会员退卡时，本金全退，送的部分作废，5 天内到账。' +
    (cover < MEMB_PARAMS.storedCoverMin ? '<br><span style="color:#E8A33D">现金盖不住八成储值，新充值先停了，等会员慢慢花掉或现金回上来再说。</span>' : '') +
    '</div></div>' +
    '<div class="revCard" style="margin:0"><div class="rh"><span>积分账</span></div>' +
    '<div style="font-size:12px;line-height:1.9">' +
    '一共发出：' + pts.issued.toLocaleString() + ' 分<br>' +
    '会员已经用掉：' + pts.redeemed.toLocaleString() + ' 分<br>' +
    '放满两年没用、已经作废：' + pts.expired.toLocaleString() + ' 分<br>' +
    '还欠着会员的：<b>' + membMoney(pts.liabilityYuan) + '</b>（100 分抵 ¥1，一单最多抵两成）' +
    '</div></div>' +
    '<div class="revCard" style="margin:0"><div class="rh"><span>会员让利</span></div>' +
    '<div style="font-size:12px;line-height:1.9">' +
    '这个月给会员便宜掉的钱：<b>' + membMoney(st.concession.monthYuan) + '</b><br>' +
    '开业到现在累计：' + membMoney(st.concession.totalYuan) + '<br>' +
    '<span style="color:var(--mut)">折扣不是白送的，这笔钱每天都记在账上，月底能在报表里对上。</span>' +
    '</div></div>' +
    '</div>' +
    '<div style="margin-top:12px"><div style="font-size:13px;font-weight:700;margin-bottom:4px">最近的会员大事</div>' +
    (recentLog || '<div style="font-size:12px;color:var(--mut)">最近没什么动静，会员照常来、照常花。</div>') + '</div>';
  /* 运营台按钮：先预检（办不了直接说清原因），再确认金额与后果，
   * 办成或办不成都有回话，办完重画本页看新账。 */
  if (typeof el.querySelectorAll === 'function') {
    el.querySelectorAll('[data-memb-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var kind = b.dataset.membAct;
        function say(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
        var pre = membOpPreview(kind);
        if (!pre.ok) { say(pre.reason); return; }
        var sure = true;
        try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') sure = window.confirm(membOpConfirmText(kind)); } catch (e) { sure = true; }
        if (!sure) return;
        var r = membOpRun(kind);
        say(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    /* v2.23 召回与店群按钮：同范式——预检说清原因、确认写清金额人数
     * 天数、取消零副作用、办完重画本页。 */
    function say2(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
    function confirmed(text) {
      try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return window.confirm(text); } catch (e) {}
      return true;
    }
    el.querySelectorAll('[data-memb-recall]').forEach(function (b) {
      b.addEventListener('click', function () {
        var scope = b.dataset.membRecall;
        var pre = membRecallPreview(scope);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membRecallConfirmText(scope))) return;
        var r = membRecallStart(scope);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-group-city]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        membGroupCity = sel.value;
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-group-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var kind = b.dataset.membGroupAct;
        var city = membGroupCity;
        var pre = membCommunityPreview(city, kind);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membCommunityConfirmText(city, kind))) return;
        var r = membCommunityAction(city, kind);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    /* v2.24 回访派单与节日排期按钮：同范式——预检说清原因、确认写清
     * 金额人数天数、取消零副作用、办完重画本页。 */
    el.querySelectorAll('[data-memb-churn]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.membChurn, kind = b.dataset.membChurnKind;
        var pre = membChurnPreview(id, kind);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membChurnConfirmText(id, kind))) return;
        var r = membChurnTask(id, kind);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-fest]').forEach(function (b) {
      b.addEventListener('click', function () {
        var nodeId = b.dataset.membFest, tier = b.dataset.membFestTier;
        var pre = membFestPreview(nodeId, tier);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membFestConfirmText(nodeId, tier))) return;
        var r = membCalendarPlan(nodeId, tier);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    /* v2.25 留位选店与改档按钮：同范式——预检说清原因、确认写清
     * 座位数金额与每天净账、取消确认零副作用、办完重画本页。 */
    el.querySelectorAll('[data-memb-seat-store]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        membSeatStoreId = sel.value;
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-seat]').forEach(function (b) {
      b.addEventListener('click', function () {
        var level = b.dataset.membSeat;
        var pre = membSeatPreview(membSeatStoreId, level);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membSeatConfirmText(membSeatStoreId, level))) return;
        var r = membSeatSet(membSeatStoreId, level);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    /* v2.26 专享菜放进/换菜/撤下按钮：同范式——预检说清原因、
     * 确认写清谁能点与后果、取消确认零副作用、办完重画本页。 */
    el.querySelectorAll('[data-memb-dish-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = b.dataset.membDishSet;
        var pick = null;
        el.querySelectorAll('[data-memb-dish-pick]').forEach(function (sel) {
          if (String(sel.dataset.membDishPick) === String(idx)) pick = sel;
        });
        var dishId = pick ? pick.value : '';
        if (!dishId) { say2('眼下没有能挑的菜，等菜单上有定型的菜再来'); return; }
        var view = membExclusiveDishView();
        var cur = view.slots[Number(idx)] || null;
        var replaceId = cur ? cur.dishId : null;
        var pre = membExclusiveDishPreview(dishId, replaceId);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membExclusiveDishConfirmText(dishId, replaceId))) return;
        var r = membExclusiveDishSet(dishId, replaceId);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-dish-cancel]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dishId = b.dataset.membDishCancel;
        if (!confirmed(membExclusiveDishCancelConfirmText(dishId))) return;
        var r = membExclusiveDishCancel(dishId);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    /* v2.27 黑金试吃开启/上市拍板按钮：同范式——预检说清原因、
     * 确认写清谁能点与后果、取消确认零副作用、办完重画本页。 */
    el.querySelectorAll('[data-memb-taste-start]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pick = null, daysSel = null, discSel = null;
        el.querySelectorAll('[data-memb-taste-pick]').forEach(function (sel) { pick = sel; });
        el.querySelectorAll('[data-memb-taste-days]').forEach(function (sel) { daysSel = sel; });
        el.querySelectorAll('[data-memb-taste-discount]').forEach(function (sel) { discSel = sel; });
        var dishId = pick ? pick.value : '';
        if (!dishId) { say2('眼下没有定型待上市的新菜，等研发组做出新菜再来'); return; }
        var opts = {
          days: daysSel ? Number(daysSel.value) : MEMB_PARAMS.tastingDaysDefault,
          discount: discSel ? Number(discSel.value) : MEMB_PARAMS.tastingDiscountDefault,
        };
        var pre = membTastingPreview(dishId, opts);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membTastingConfirmText(dishId, opts))) return;
        var r = membTastingStart(dishId, opts);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-taste-decide]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dishId = b.dataset.membTasteDecide, action = b.dataset.membTasteAction;
        var pre = membNewDishDecidePreview(dishId, action);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membNewDishDecideConfirmText(dishId, action))) return;
        var r = membNewDishDecide(dishId, action);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    /* v2.44 会员深化按钮：同范式——预检说清原因、确认写清金额人数
     * 天数、取消确认零副作用、办完重画本页。 */
    function deepPick(attr, match) {
      var hit = null;
      el.querySelectorAll('[' + attr + ']').forEach(function (sel) {
        if (match == null || String(sel.dataset[attr.replace(/^data-/, '').replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); })]) === String(match)) hit = sel;
      });
      return hit ? hit.value : '';
    }
    el.querySelectorAll('[data-memb-auto-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tier = b.dataset.membAutoSet;
        var opts = {
          trigger: deepPick('data-memb-auto-trigger', tier),
          freqDays: Number(deepPick('data-memb-auto-freq', tier)),
          budgetCap: Number(deepPick('data-memb-auto-budget', tier)),
          enabled: true,
        };
        var pre = membAutoPreview(tier, opts);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membAutoConfirmText(tier, opts))) return;
        var r = membAutoSet(tier, opts);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-auto-pause]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tier = b.dataset.membAutoPause;
        if (!confirmed(membAutoConfirmText(tier, { enabled: false }))) return;
        var r = membAutoSet(tier, { enabled: false });
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-pgroup-create]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = deepPick('data-memb-pgroup-pick');
        if (!key) { say2('还没有门店，等店开起来再建群'); return; }
        var pre = membPrivGroupPreview(key);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membPrivGroupConfirmText(key))) return;
        var r = membPrivGroupCreate(key);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-pgroup-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.dataset.membPgroupAct, kind = b.dataset.membPgroupKind;
        var pre = membPrivGroupActionPreview(key, kind);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membPrivGroupActionConfirmText(key, kind))) return;
        var r = membPrivGroupAction(key, kind);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-mday-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        var opts = {
          dayOfMonth: Number(deepPick('data-memb-mday-day')),
          extraDiscount: Number(deepPick('data-memb-mday-disc')),
          doublePoints: deepPick('data-memb-mday-points') === '1',
          exclusiveDish: deepPick('data-memb-mday-dish') === '1',
          enabled: true,
        };
        var pre = membMemberDayPreview(opts);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membMemberDayConfirmText(opts))) return;
        var r = membMemberDaySet(opts);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-mday-pause]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirmed(membMemberDayConfirmText({ enabled: false }))) return;
        var r = membMemberDaySet({ enabled: false });
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-winback-start]').forEach(function (b) {
      b.addEventListener('click', function () {
        var opts = {
          budget: Number(deepPick('data-memb-winback-budget')),
          channel: deepPick('data-memb-winback-channel'),
          tone: deepPick('data-memb-winback-tone'),
        };
        var pre = membWinbackPreview(opts);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membWinbackConfirmText(opts))) return;
        var r = membWinbackStart(opts);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    /* v2.78 快作废积分按钮：同范式——预检说清原因、确认写清分数
     * 金额与后果、取消确认零副作用、办完重画本页。 */
    el.querySelectorAll('[data-memb-pdue]').forEach(function (b) {
      b.addEventListener('click', function () {
        var kind = b.dataset.membPdue;
        var pre = membPointsDuePreview(kind);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membPointsDueConfirmText(kind))) return;
        var r = membPointsDueRun(kind);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    /* v3.10 唤醒/生日礼/升级礼按钮：同范式——预检说清原因、确认
     * 写清人数金额与核销日子、取消零副作用；大事门拦下时请老板
     * 亲手确认，确认了才带 founderConfirmed 再办。 */
    el.querySelectorAll('[data-memb-wake-coupon]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        membWakeCouponChoice = sel.value;
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-layer]').forEach(function (b) {
      b.addEventListener('click', function () {
        var kind = b.dataset.membLayer;
        var pre = kind === 'wake' ? membWakePreview(membWakeCouponChoice) : membGiftPreview(kind);
        if (!pre.ok) { say2(pre.reason); return; }
        var text = kind === 'wake' ? membWakeConfirmText(membWakeCouponChoice) : membGiftConfirmText(kind);
        if (!confirmed(text)) return;
        var r = kind === 'wake' ? membWakeStart(membWakeCouponChoice, {}) : membGiftStart(kind, {});
        if (r && !r.ok && r.needFounderConfirm) {
          if (!confirmed(r.reason)) return;
          r = kind === 'wake'
            ? membWakeStart(membWakeCouponChoice, { founderConfirmed: true })
            : membGiftStart(kind, { founderConfirmed: true });
        }
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-fest-cancel]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.membFestCancel;
        var pre = membCalendarCancelPreview(id);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membCalendarCancelConfirmText(id))) return;
        var r = membCalendarCancel(id);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
  }
}

MEMBER_READY = true; // 本文件全部执行完，常量与函数都已就位
