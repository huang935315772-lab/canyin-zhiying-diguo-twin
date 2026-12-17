/* ================= 多品牌 · 做新牌子、档口试点、首店筹备（sandbox/brands/brands.js） =================
 * v2.20 完整闭环：
 *   · GAME.state.brands 域懒种子：只建主品牌 main 一条（stage='mature'、
 *     source='main'），不回溯历史账；新牌子汇总量一律现算，不另存一份。
 *   · 门店 / dishes 的 brandId 缺省兼容读口：sel 侧缺省 'main'，不迁移存档。
 *   · 业态候选池四行（茶饮 / 烘焙 / 粉面小馆 / 预制菜零售）+ 每业态候选名
 *     6–8 名 + 商标查重 mut.brands.renameCheck。
 *   · 立项向导 + 审批 / 项目挂靠：审批执行已扣的钱经 approveSeed
 *     {fromApproval:true} 入品牌账，不双扣；驳回经 approvalRejected 落状态。
 *   · 品牌账真账：budget.funded（已从集团现金划入）+ ledger 流水；
 *     allocate 真扣现金入账，spend 先花品牌账、差额才补扣现金。
 *   · 档口试点真实日账：brandDayTick 按已结束日期逐日补记、按 sample.day
 *     幂等；单量读档口所在店当日 paid/paidBySeg，成本率与食安投诉都读
 *     真实状态确定性算出，每日食材钱从品牌账 spent 扣。
 *   · 裁决三分支：通过等玩家晋级；不达线再观察 7 天（最多 2 次）/
 *     换一家店再试（限 1 次）/ 牌子先收着。晋级首店筹备金 ¥180,000、
 *     筹备 14 天真扣现金入品牌账，到期转待选址开业（不假装已开店）。
 *   · v2.22 选址开业做实：待选址时给 3 个可选点位（档口所在城市的
 *     扩张商圈、业态面积基准、月租 = 面积 × ¥120 与日结算同口径），
 *     开业把 ¥180,000 筹备金真花掉记品牌账流水（装修 ¥86,000 +
 *     设备首批 ¥30,000 + 押金 2 个月租 + 余下首批物料/培训/开业
 *     活动），新店经 GAME.mut.stores.add 真实并入经营系统。
 *   · v2.23 复制开店做实：首店开满 30 天且各店健康/评分达线后可
 *     再开一家（2 个同城新商圈 + 1 个异城点位，筹备金复用首店
 *     ¥180,000 四笔构成，品牌账先出、差额现金补），之后每家间隔
 *     21 天、单牌最多 10 家，开到 5 家进 scale；等负责人（watch）
 *     时拦截新开店（首店是已批已筹备的执行，不拦；复制是新投入
 *     决策，要负责人到任再定）。
 *   · v2.24 收购品牌复制开店：接纳的牌子（无 firstStore）接同一
 *     复制链路——接手满 30 天（与首店观察同口径）后可再开，之后
 *     间隔 21 天，健康/评分平均线、3 点位、¥180,000 四笔构成与
 *     自有新牌子一致；接手门店按 storeIds 归属并补 brandId，
 *     keyPeople 是接手店长姓名不是花名册 id，不冒充负责人，
 *     集团负责人没定之前拦截新投入（与 watch 同口径）。
 *   · v2.24 复制店关差店回炉：各店达标（健康≥70、评分≥4.0、
 *     不亏损）率现算可见；连续不达标 14 天（或健康<55/评分<3.6
 *     的重症店）可关店回炉（违约金 2 个月租 + 员工安置
 *     ¥4,800/人 − 设备回收，员工一半转同牌子其他店、其余协商
 *     解除，门店真实退出）或整改再战（¥40,000/第二次 ¥60,000、
 *     14 天，健康 +12~18（负责人得力多回一点）、评分 +0.2~0.4，最多 2 次）。
 *   · 负责人任命校验在职与一人一牌，headHistory 记去向；候选人
 *     brandHeadCandidates 从真实花名册选运营/战略/品牌相关在职者。
 *   · 并购接纳 mut.brands.acceptHandover(h)（组长定案①）。
 *   · v2.29 多品牌深水区：每牌知名度/美誉度按日积累（门店数、城市、
 *     营收、评分与口碑、危机与差评、营销投入都进账，旧档按当下
 *     门店与评分补齐起点）；牌子攒下的名气真实影响再开一家的预计
 *     客流，并给出加盟吸引、来客、成交的只读读数供其他页面取用；
 *     跨牌子会员互通（总开关、每牌加入/退出、等级互认档位、积分
 *     互通比例，权益成本按各牌子营收分摊真付、积分真核销真发放、
 *     多回来的客人带来的增量营收与食材钱真进真出）；几个牌子摆
 *     在一起的互相帮衬与互相抢客（同城同类抢客、不同类顺带、
 *     共用中央厨房、会员互通）出组合近况与每牌净影响，选址时
 *     按点位所在城市再算一遍进预计客流。
 *   · v2.46 品牌深化二期：①招牌值多少钱——按这块招牌一年
 *     生意、知名度/美誉度、门店与加盟店规模折出招牌本身的
 *     价钱与走势，只读展示、不进公司整体价钱、不入账；
 *     ②子品牌一览——定位/价位带/门店归属摆齐，牌子之间
 *     抢客与顺带分开算清（与组合近况同账），关停子品牌
 *     （各店赔付安置、招牌收尾、授权赔偿真花钱）与合并子
 *     品牌（换招牌真花钱，店/账/家底并过去）都能办；
 *     ③把招牌授权给别人用——授权费与分成真到账、保证金
 *     押着不算收入、品控巡检真花钱、巡检再不过收回招牌，
 *     与加盟分开记账不双计。日推进入口 brandV246Tick(day)
 *     （已挂进 brandDayTick，集成组在日界再调一次也幂等）。
 *   · v2.47 遗留收尾：想借招牌的人不再是固定 8 家——名单每
 *     90 天换一批（池子扩到 24 家轮着来），有人签约或退出
 *     名单马上补上新的人，退出的人隔一批才可能再来谈；
 *     加盟店的品牌归属认领补齐（合同/店名招牌认领、旧档懒
 *     补齐），招牌价钱按加盟店真正挂的牌子算，不再一律
 *     算到行无疆头上；子品牌合并时加盟店跟着换招牌。
 *   · v2.48 遗留收尾：子品牌关停前，挂它招牌的加盟店（连同签了
 *     合同还没开业的）逐店定去处——换挂行无疆、换挂其他子品牌、
 *     协商解约赔付、转让给新加盟商（接手后换挂行无疆或其他子
 *     品牌可选，v2.49）；没处置完不许
 *     关停。换牌费、赔付、保证金、转让撮合费逐店真账，钱不够
 *     整笔拒绝、一分不动。合并时想加盟的人、招商期次、转让挂牌
 *     上的招牌也跟着换，不留在停用的牌子上。
 *   · v2.76 品牌定位调整：子品牌可在亲民走量 / 照旧 / 品质升级
 *     三种走法间拍板切换，看各店真实评分与健康定后果（品质升级
 *     评分撑得起才多来客、撑不起反而少来客掉美誉；亲民走量来客
 *     多但出餐赶、美誉慢慢掉），换菜单门头价签培训真花钱（品牌账
 *     先出、差额现金补，钱不够整笔拒绝零副作用），客人两周慢慢
 *     适应、调完四周内不再折腾。因果只走一处：定位的来客一项与
 *     家底来客在 brandDailyFlowFactor 里相乘、整体封顶，营收随
 *     来客进门店既有日结，本文件不另记一笔；美誉一项进家底的
 *     美誉走向，仍由家底一处换算来客。照旧为默认，开局零变化。
 *   · v2.83 手动巡检费进聚合口径：老板亲手派的授权品控
 *     巡检（¥6,000）与品牌现金出口同走大事门（满线先上会、
 *     退居二线亲手拍板、近 30 天同类投入聚合，拆着巡也
 *     累计），被拦整笔零副作用；按合同到期自动巡检照旧
 *     不入门、不卡日推进。
 * 红线：钱只走 GAME.mut.money.*；不新增总部部门；界面文案只写游戏世界的事。
 * 就绪旗 BRANDS_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 BRAND_PARAMS 参数区，可调数值集中于此。
 */
var BRANDS_READY = false;

/* ================= 参数区（§13，可调数值集中于此，函数内不散写） ================= */
var BRAND_PARAMS = {
  maxBrands: 5,               // 存续品牌数硬上限（含主品牌）
  pilotDays: 21,              // 档口试点先看多少天
  pilotOrderRatio: 0.08,      // 达标线：档口日均单量 ≥ 档口所在店当日单量 8%
  pilotRetries: 1,            // 不达线可换一家店再试的次数
  pilotWatchDays: 7,          // 不达线再观察多少天
  pilotWatchMax: 2,           // 再观察最多几回，之后只能换店再试或收牌子
  pilotRatioMin: 0.03,        // 档口单量占店里单量的下限（钳制）
  pilotRatioMax: 0.16,        // 档口单量占店里单量的上限（钳制）
  stageCaps: { pilot: 60000 }, // 档口试点批钱上限 ¥60,000
  freezeRatio: 1.10,          // 花的钱超批的上限一成，钱先停住等评审
  firstStoreBudget: 180000,   // 独立首店筹备金（定案 ¥180,000）
  firstStoreDays: 14,         // 首店筹备期（定案 14 天）
  firstStoreFitOut: 86000,    // 首店装修（expand 单店投资口径：装修 ¥86,000）
  firstStoreEquipment: 30000, // 首店设备首批（expand 单店投资口径：设备 ¥30,000）
  firstStoreDepositMonths: 2, // 首店押金 = 月租 × 2 个月（finance 租赁押金口径）
  rentPerSqm: 120,            // 月租 = 面积 × ¥120/㎡（sim 日租金 / finance 同口径）
  firstStoreSiteCount: 3,     // 待选址时给玩家看的可选点位数
  /* 首店面积基准：茶饮/烘焙/粉面小馆取 expand 业态面积基准（粉面 120），
   * 预制菜零售是小店面零售，取 80㎡（烘焙/粉面面积区间下限同值） */
  firstStoreAreaBase: { '茶饮': 60, '烘焙': 120, '粉面小馆': 120, '预制菜零售': 80 },
  /* 复制开店（v2.23）：首店开满 30 天、各店平均健康 ≥70 且评分 ≥4.0
   * 才准再开一家（设计稿首店观察 90 天的游戏内折算：试点 21 天 +
   * 筹备 14 天已先行验证，30 天够看首店站没站稳，又不让玩家干等）；
   * 之后每家间隔 21 天（与试点同节奏，防连开刷店）；一个牌子最多
   * 10 家（负责人盯得过来的上限）；开到 5 家进 scale（与收购接纳
   * ≥5 店定 scale 同口径）。筹备金与四笔构成复用首店口径。 */
  copyFirstWaitDays: 30,      // 首店开业后等多少天才能开第二家
  copyIntervalDays: 21,       // 之后每再开一家至少间隔多少天
  copyMinHealth: 70,          // 已开各店平均健康下限
  copyMinRating: 4.0,         // 已开各店平均评分下限
  copyMaxStores: 10,          // 一个新牌子最多开多少家
  copyScaleStores: 5,         // 开到几家算店面不少（scale）
  copySiteCount: 3,           // 再开一家时给玩家看的可选点位数
  copyBudget: 180000,         // 再开一家的筹备金（复用首店口径）
  acqCopyWaitDays: 30,        // 收购接手后等多少天才能再开一家（与首店观察同口径：先看接手的店在集团手里站不站得稳）
  /* 关差店回炉（v2.24）：达标线复用复制门槛健康 70 / 评分 4.0，另加不亏损；
   * 连续不达标 14 天算长期（两周够看清不是一时波动），健康<55 或评分<3.6
   * 是重症不用等。关店违约金 2 个月租（收购关店口径 2–3 个月，主动关店
   * 提前谈取下限，押金不退）；员工安置 ¥4,800/人（收购遣散月工资基数，
   * 复制店工龄无记录取 1 个月）；设备回收以设备首批 ¥30,000 的四成
   * ¥12,000 为基数按店龄折（每年少四分之一、下限三成）。 */
  closeBadDays: 14,           // 连续不达标多少天算长期差店
  closeSevereHealth: 55,      // 健康低于此数不用等满天数
  closeSevereRating: 3.6,     // 评分低于此数不用等满天数
  closePenaltyMonths: 2,      // 关店租约违约金 = 月租 × 2 个月
  closeSeverWage: 4800,       // 员工安置金基数（元/人）
  closeRecoveryBase: 12000,   // 设备回收基数（设备首批 ¥30,000 × 四成）
  /* 整改再战：¥40,000 约为装修 ¥86,000 的一半（局部翻新+换店长培训+拉客），
   * 第二次 ¥60,000（问题更深、花的更多），最多 2 次，之后只能关或留着；
   * 整改 14 天与首店筹备同节奏，改善幅度写进确认框让老板自己掂量。 */
  rectifyCost: 40000,         // 第一次整改花多少
  rectifyCost2: 60000,        // 第二次整改花多少
  rectifyDays: 14,            // 整改多少天见分晓
  rectifyMax: 2,              // 一家店最多整改几回
  tmMinDays: 30,              // 商标申请到批下来的天数下限（30–60 天）
  tmMaxDays: 60,              // 商标申请到批下来的天数上限
  menuSlots: { pilot: 4, store: 8, main: 12 }, // 菜单位预留
  mainBrandId: 'main',
  mainBrandName: '行无疆',
  /* 品牌资产（v2.29）：知名度/美誉度都是 0–100 的牌子家底，
   * 55 分算不功不过（各读数以此为中性点）。知名度看露脸多少：
   * 门店越多、城市越多、营收越大，知道这个牌子的人越多，但
   * 边际递减（第 8 家店新增的露脸远不如第 1 家）；收购来的牌子
   * 在当地本来就有名气，起点与天花板都高一截；档口试点还没
   * 独立门店，知道的人有限。美誉度看客人满不满意：评分 4.6
   * 大约对应 83 分、4.0 对应 60 分、3.6 对应 45 分，健康度
   * 高低再微调；有口碑读数时两者各占一半。危机闹起来时
   * 知名度反而涨一点（出名了）、美誉度天天往下掉，差评店
   * （评分不到 3.8）也拖美誉度。营销投入攒成一股劲（每
   * ¥4,000 攒 1 点、最多攒 36 点），每天散掉一成，散的时候
   * 把知名度往上推；店里口碑本来就好（评分 4.2 以上）时
   * 宣传顺带抬一点美誉度，口碑不行时光宣传抬不动美誉度。 */
  assetNeutral: 55,           // 不功不过的家底分
  assetAwareBase: 22,         // 有独立门店的牌子知名度底盘
  assetAwareStores: 34,       // 门店数带来的知名度上限（边际递减）
  assetAwareCity: 2.5,        // 每多进一座城市知名度天花板 +2.5（封顶 10）
  assetAwareCityCap: 10,
  assetAwareRevenueCap: 12,   // 日营收带来的知名度上限（约 ¥48,000/天封顶）
  assetAwareAcquired: 8,      // 收购牌子在当地原有的名气
  assetAwarePilot: 16,        // 档口试点知名度天花板
  assetAwareRate: 0.025,      // 知名度每天朝天花板挪的比例（慢工）
  assetRepRate: 0.035,        // 美誉度每天朝客人满意程度挪的比例
  assetCrisisRepPerLevel: 0.22, // 危机每级每天掉的美誉度（封顶 1.2/天）
  assetCrisisAwarePerLevel: 0.08, // 危机每级每天涨的知名度（封顶 0.5/天，出名但不好听）
  assetBadRating: 3.8,        // 评分低于此数算差评店，拖美誉度
  assetBadStoreRep: 0.06,     // 每家差评店每天拖的美誉度（封顶 0.3/天）
  assetMktPerYuan: 4000,      // 营销每花 ¥4,000 攒 1 点劲
  assetMktStockCap: 36,       // 营销劲头最多攒 36 点（约 ¥144,000 的量）
  assetMktDecay: 0.90,        // 营销劲头每天剩九成
  assetMktAwareGain: 0.035,   // 每点劲头每天推的知名度（封顶 0.9/天）
  assetMktRepGain: 0.006,     // 口碑好时每点劲头每天顺带抬的美誉度（封顶 0.15/天）
  assetMktMin: 1000,          // 一笔营销最少投 ¥1,000
  assetMktMax: 200000,        // 一笔营销最多投 ¥200,000（再多分几笔）
  assetHistoryCap: 120,       // 家底走势留最近 120 天
  assetCatchupCap: 120,       // 一次快进最多补算 120 天家底
  /* 家底换算成生意上的影响（中性 55 分为 1.00）：加盟商最看
   * 牌子（摆动最大，0.78–1.32），再开一家次之（0.85–1.20），
   * 日常来客与成交摆动最小，免得名气压过门店本身的经营。 */
  assetCopySlope: 0.0035, assetCopyMin: 0.85, assetCopyMax: 1.20,
  assetFranchiseSlope: 0.005, assetFranchiseMin: 0.78, assetFranchiseMax: 1.32,
  assetTrafficSlope: 0.0022, assetTrafficMin: 0.90, assetTrafficMax: 1.12,
  assetConvRepSlope: 0.0018, assetConvAwareSlope: 0.0008,
  assetConvMin: 0.92, assetConvMax: 1.10,
  /* 跨牌子会员互通（v2.29）：互通后会员生意里约 5% 是拿着
   * 这张卡去另一块招牌消费的（牌子家底越厚去得越多，0.7–1.25
   * 倍浮动）；会员生意占营收的比例读会员账（开局 45%）。
   * 权益成本 = 互通消费按互认等级折扣让掉的钱 + 用掉的积分
   * 值多少钱（100 分 = ¥1，与会员账同口径，单日用分不超过
   * 互通消费的一成、也不超过未用积分的 5%）；新攒的积分按
   * 互通比例入账（默认 1 分不打折，可调 0.5–1）。多回来的
   * 客人：互通让复购多 2% 起、每多一个牌子加入再多 1%
   * （封顶 6%），等级互认降一档时效果打七折，牌子美誉度
   * 越高客人越愿意多跑一趟。这部分增量营收真进现金、食材
   * 钱按三成二真出（与会员召回同口径），不跟门店日结重复：
   * 互通消费本身只是归属估算，不入账，入账的只有多回来的
   * 那一截。权益成本按各牌子营收分摊，副牌走自己的品牌账、
   * 行无疆与兜底走集团现金。 */
  memberLinkCrossRate: 0.05,  // 会员生意里跨牌子消费的占比
  memberLinkShareFallback: 0.45, // 会员账没接上时会员生意占比兜底
  memberLinkPointsValueCap: 0.10, // 单日用分价值不超过互通消费的一成
  memberLinkPointsOutCap: 0.05,   // 单日用分不超过未用积分的 5%
  memberLinkFoodRate: 0.32,   // 增量营收的食材钱占比（与会员召回同口径）
  memberLinkRepurchaseBase: 0.02, // 互通带来的复购增幅起步
  memberLinkRepurchaseEach: 0.01, // 每多一个牌子加入再多
  memberLinkRepurchaseCap: 0.06,  // 复购增幅封顶
  memberLinkDownTierEffect: 0.7,  // 等级降一档互认时复购效果打七折
  memberLinkPointsRateMin: 0.5, memberLinkPointsRateMax: 1,
  memberLinkSettleCap: 31,    // 一次快进最多补结 31 天互通账
  memberLinkLedgerCap: 365,   // 互通日账留最近 365 笔
  /* 牌子组合（v2.29）：同城同类直接抢客（一对店 -1%、封顶
   * -6%），同城不同类顺带帮衬（每座共同城市 +0.8%、封顶
   * +3%），两块招牌的店都吃中央厨房的货 +1%（真覆盖才算，
   * 厨房没接上不算），会员互通的两个牌子 +1.2%。每牌净
   * 影响钳在 0.88–1.10，选址时按点位城市再算：新店所在
   * 城市已有自家同类牌子 -2%、有不同类牌子 +1%。 */
  portfolioCannibalEach: 0.01, portfolioCannibalCap: 0.06,
  portfolioSynergyCity: 0.008, portfolioSynergyCap: 0.03,
  portfolioKitchenBonus: 0.01,
  portfolioMemberBonus: 0.012,
  portfolioMin: 0.88, portfolioMax: 1.10,
  portfolioSiteCannibal: 0.02, portfolioSiteSynergy: 0.01,
  /* 招牌值多少钱（v2.46）：外人借这块招牌开店，一年愿意付的
   * 钱大约是这块招牌一年生意的百分之几——家底越厚（知名度/
   * 美誉度越高）越肯多付，1%–5% 之间；再按这笔年钱乘一个
   * 年数折成招牌本身的价钱，店越多、加盟店越多、家底越厚，
   * 年数越长（4–12 年）。这只是看招牌本身值多少，只读展示，
   * 不进公司整体价钱、不入账，免得同一块招牌算两遍。试点
   * 还没独立门店时按档口单量估一天生意；停牌/收着的招牌只
   * 剩商标还值一点。走势留最近 180 天。 */
  valueRoyaltyBase: 0.01, valueRoyaltyPerScore: 0.0004, /* 家底 55 分约 3.2% */
  valueRoyaltyMin: 0.01, valueRoyaltyMax: 0.05,
  valueYearsBase: 6, valueYearsPerScore: 0.08,
  valueYearsPerStore: 0.05, valueYearsStoreCap: 20,
  valueYearsPerFranchise: 0.03, valueYearsFranchiseCap: 20,
  valueYearsMin: 4, valueYearsMax: 12,
  valueShelvedRatio: 0.15,    // 停牌/收着后招牌只剩商标的价钱
  valueHistoryCap: 180,
  /* 子品牌价位带：客人一单大约花多少。新牌子四业态用候选池
   * 的客单；收购来的按原业态给一档，再按接手材料里的价位
   * 高低（priceIdx）上下挪。 */
  priceBandByKind: {
    '茶饮': [15, 25], '烘焙': [25, 45], '粉面小馆': [18, 30], '预制菜零售': [40, 80],
    '粉面': [18, 30], '面馆': [18, 30], '快餐': [20, 35], '粤菜': [45, 80],
    '川菜': [40, 70], '湘菜': [40, 70], '正餐': [35, 65], '火锅': [60, 110], '烧烤': [50, 90],
  },
  /* 关停一个子品牌（v2.46）：各店按关差店同口径赔租约违约金
   * （2 个月租）+ 员工安置（¥4,800/人）− 设备回收；另外招牌
   * 收尾（商标/合同/供应商了结）¥30,000 + 每家店 ¥5,000。
   * 还在授权给别人用的招牌关停时要先赔对方：按授权费乘合同
   * 还剩的年数比例的一半赔，授权随之收回、保证金退还。 */
  shutdownWindDownBase: 30000, shutdownWindDownPerStore: 5000,
  shutdownLicenseCompRatio: 0.5,
  /* 把一个子品牌并进另一个牌子（v2.46）：每家店换招牌与门头
   * ¥25,000、菜单与培训换成新牌子的 ¥8,000，商标过户一笔
   * ¥10,000；授权合同跟着换招牌，每份 ¥5,000 手续。店、钱、
   * 家底都并过去，原招牌停用。 */
  mergeSignPerStore: 25000, mergeMenuPerStore: 8000,
  mergeTrademarkFee: 10000, mergeLicenseFee: 5000,
  /* 关停前处置挂牌加盟店（v2.48）：换挂招牌按合并同价（门头
   * ¥25,000 + 菜单培训 ¥8,000，公司出；还没开业的只改合同与
   * 菜单培训）。协商解约赔付按加盟费乘合同还剩的年数比例的
   * 一半（与授权关停赔偿同口径），保证金先抵欠款、余款退还。
   * 转让按加盟店月报数估值（与加盟转让同口径），公司收撮合费。 */
  shutdownFranchiseCompRatio: 0.5,
  shutdownFranchiseTransferRevK: 3.6,
  shutdownFranchiseTransferFeeRate: 0.03, shutdownFranchiseTransferFeeMin: 10000,
  /* 把招牌授权给别人用（v2.46）：对方自己出钱开店、自己担
   * 盈亏，集团收一笔授权费 + 按对方生意分成的钱，另收品控
   * 保证金先押着（不算收入，合同干净结束时退还）。这跟加盟
   * 不是一回事：加盟店按集团的店型开、进加盟的账；授权店
   * 是别人的店，只借招牌，不进加盟店数、分成不进加盟账。
   * 授权费按招牌价钱的 2% 起、随对方开店家数涨，6 万–30 万
   * 之间（加盟费一档 10 万–20 万，授权只借招牌、不带店型
   * 与培训，同一量级略低）；分成按家底 3%–5%（加盟权利金
   * 4%–5%，授权少了供货与督导，略低一截）；保证金为授权费
   * 的一半。合同 3 年，分成每 30 天结一次到账；每 90 天派人
   * 品控巡检一回（差旅人工 ¥6,000 真花），巡检不过先警告并
   * 从保证金扣 ¥10,000、给 30 天整改，再不过就收回招牌，
   * 保证金抵 ¥30,000 违约金后余款退还。 */
  licenseMinScore: 50,        // 家底到 50 分才有人愿意借这块招牌
  licenseMinStores: 2,        // 至少开出 2 家店（行无疆除外）才好授权
  licenseMaxPerBrand: 3, licenseMaxTotal: 6,
  licenseFeeRatio: 0.02, licenseFeeMin: 60000, licenseFeeMax: 300000,
  licenseRoyaltyMin: 0.03, licenseRoyaltyMax: 0.05,
  licenseDepositRatio: 0.5,
  licenseTermDays: 1095,      // 合同 3 年
  licenseSettleDays: 30,      // 分成每 30 天结一次
  licenseInspectDays: 90,     // 每 90 天品控巡检一回
  licenseInspectCost: 6000, licenseInspectMinGap: 30,
  licenseInspectPass: 60,     // 巡检 60 分算过
  licenseFine: 10000,         // 巡检不过从保证金扣多少
  licenseRectifyDays: 30,
  licenseBreachPenalty: 30000,
  licenseRenewFeeRatio: 0.5,  // 续约费 = 原授权费一半，再续 3 年
  licenseCatchupCap: 62,      // 一次快进最多补算 62 天授权生意
  licenseLedgerCap: 365,
  licenseCandShow: 8,         // 名单上同时摆几位想借招牌的人
  licenseCandRefreshDays: 90, // 名单每 90 天换一批；退出的人隔这么久才可能再来谈
  /* 品牌定位调整（v2.76）：三种走法——亲民走量（价钱往下挪
   * 一截、来客多、出餐赶美誉慢慢掉）、照旧（默认，开局零
   * 变化）、品质升级（价钱抬一截，评分撑得起来客与美誉都
   * 涨、撑不起来客少美誉掉）。换走法要重印菜单、换门头
   * 价签、再培训一轮：底子 ¥20,000 + 每家店 ¥12,000（约为
   * 合并换招牌 ¥25,000+¥8,000 的六成，招牌不换、只换打法），
   * 换回照旧少花一半。客人两周慢慢适应新价钱（来客一项
   * 线性爬坡，不一夜变脸），调完四周内不再折腾，免得来回
   * 横跳刷来客。定位的来客一项钳在 0.96–1.06，与家底来客
   * 相乘后整体钳在 0.88–1.14，名气与打法加起来也压不过
   * 门店本身的经营；美誉走向一项钳在 ±6 分。 */
  stanceRampDays: 14,         // 客人适应新走法多少天
  stanceCooldownDays: 28,     // 调完多少天内不能再调
  stanceBaseCost: 20000,      // 换走法的底子钱
  stancePerStoreCost: 12000,  // 每家店换菜单价签培训
  stanceTrafficMin: 0.96, stanceTrafficMax: 1.06,
  stanceDailyMin: 0.88, stanceDailyMax: 1.14,
  stanceRepDeltaCap: 6,
  stanceHistoryCap: 12,
};
/* 三种走法：ticketFactor 是客人一单大约花的钱往哪挪（只挪
 * 价位带的估算与客人预期，营收仍随来客进门店日结，不另
 * 记一笔）；来客与美誉的后果按拍板时各店真实评分/健康算，
 * 见 brandStancePreview。 */
var BRAND_STANCES = {
  value: { key: 'value', label: '亲民走量', ticketFactor: 0.88 },
  steady: { key: 'steady', label: '照旧', ticketFactor: 1 },
  premium: { key: 'premium', label: '品质升级', ticketFactor: 1.15 },
};
/* 能做的新牌子四种：哪类客人更买账、客单多少、食材成本率大概多少 */
var BRAND_KIND_POOL = [
  { kind: '茶饮', segMod: { '学生': 10, '上班族': 5 }, ticket: [15, 25], cost: [30, 35],
    synergy: '下午茶时段跟正餐错开，店里的人流能顺带带过来', conflict: '下午会跟正餐抢同一批学生，出杯和出餐还抢人手' },
  { kind: '烘焙', segMod: { '家庭': 10 }, ticket: [25, 45], cost: [32, 38],
    synergy: '早上能补上行无疆没开张的时段，中央厨房的半成品正好用得上', conflict: '放不久，卖不掉就得扔，报损容易高' },
  { kind: '粉面小馆', segMod: { '上班族': 8, '学生': 5 }, ticket: [18, 30], cost: [30, 36],
    synergy: '出餐快，开起来轻便，跟自家粉面的手艺相通', conflict: '同一个商圈里有自家粉面店的话，会直接抢客' },
  { kind: '预制菜零售', segMod: { '家庭': 12, '上班族': 3 }, ticket: [40, 80], cost: [45, 55],
    synergy: '中央厨房做好的菜直接在档口卖，不用另外开店', conflict: '靠渠道不靠堂食，名气传得慢；冷链一断就是食安风险' },
];
/* 候选名池（§3.2）：每业态 6–8 名，按业态气质拟，玩家从池中选名、不自由打字 */
var BRAND_NAME_POOL = {
  '茶饮': ['青禾茶饮', '半山茶事', '汀州茶铺', '云汀茶饮', '拾光茶站', '岚山茶集', '禾下茶坊'],
  '烘焙': ['麦田初醒', '晨光麦坊', '谷雨烘焙', '麦香里', '南风麦田', '初炉烘焙', '禾麦工坊'],
  '粉面小馆': ['一碗人间', '巷口粉面', '三鲜粉面', '南巷小面', '一筷粉面', '街坊面馆', '小满面馆'],
  '预制菜零售': ['灶下鲜', '一日三餐铺', '鲜禾到家', '禾鲜集', '半日鲜铺', '邻里鲜食', '厨房里'],
};
/* 想借招牌开店的人（v2.46 授权）：自己出钱开店、自己担盈亏，
 * diligence 是对方做事认不认真的底子（巡检时见分晓），
 * plannedStores 是对方打算先开几家。 */
var BRAND_LICENSE_POOL = [
  { name: '陈记餐饮管理有限公司', city: '佛山', plannedStores: 2, diligence: 82 },
  { name: '东莞市味来餐饮有限公司', city: '东莞', plannedStores: 3, diligence: 74 },
  { name: '中山好味坊餐饮有限公司', city: '中山', plannedStores: 1, diligence: 88 },
  { name: '惠州市丰年餐饮有限公司', city: '惠州', plannedStores: 2, diligence: 66 },
  { name: '珠海市海味轩餐饮有限公司', city: '珠海', plannedStores: 1, diligence: 79 },
  { name: '江门市侨乡餐饮有限公司', city: '江门', plannedStores: 2, diligence: 58 },
  { name: '汕头市潮味餐饮有限公司', city: '汕头', plannedStores: 2, diligence: 71 },
  { name: '湛江市海鲜大排档餐饮有限公司', city: '湛江', plannedStores: 1, diligence: 48 },
  /* 第二批（名单换批时轮上来，城市与第一批不重，免得同城撞车） */
  { name: '广州市穗香餐饮管理有限公司', city: '广州', plannedStores: 3, diligence: 84 },
  { name: '深圳市鹏城味业餐饮有限公司', city: '深圳', plannedStores: 2, diligence: 77 },
  { name: '清远市凤城餐饮有限公司', city: '清远', plannedStores: 1, diligence: 69 },
  { name: '韶关市丹霞餐饮有限公司', city: '韶关', plannedStores: 2, diligence: 62 },
  { name: '梅州市客都餐饮有限公司', city: '梅州', plannedStores: 1, diligence: 81 },
  { name: '阳江市海陵餐饮有限公司', city: '阳江', plannedStores: 2, diligence: 57 },
  { name: '茂名市油城餐饮有限公司', city: '茂名', plannedStores: 1, diligence: 73 },
  { name: '肇庆市端州餐饮有限公司', city: '肇庆', plannedStores: 2, diligence: 66 },
  /* 第三批 */
  { name: '南宁市邕江餐饮管理有限公司', city: '南宁', plannedStores: 2, diligence: 78 },
  { name: '长沙市湘江餐饮有限公司', city: '长沙', plannedStores: 3, diligence: 83 },
  { name: '厦门市鹭岛餐饮有限公司', city: '厦门', plannedStores: 2, diligence: 75 },
  { name: '南昌市赣江餐饮有限公司', city: '南昌', plannedStores: 1, diligence: 64 },
  { name: '海口市椰城餐饮有限公司', city: '海口', plannedStores: 2, diligence: 70 },
  { name: '桂林市漓江餐饮有限公司', city: '桂林', plannedStores: 1, diligence: 86 },
  { name: '泉州市刺桐餐饮有限公司', city: '泉州', plannedStores: 2, diligence: 59 },
  { name: '赣州市虔城餐饮有限公司', city: '赣州', plannedStores: 1, diligence: 52 },
];
/* 商标查重比对池兜底（§3.2）：rivals 域未就绪时用四家对手的既定名 */
var BRAND_RIVAL_NAMES_FALLBACK = ['粤陈记', '味先生', '老广记', '点都德式茶楼'];
/* 读音近似字组（§3.2）：同组字互换视为读音近似（如 陈/臣/辰/晨） */
var BRAND_SOUND_GROUPS = ['陈臣辰晨', '记纪继', '家加嘉', '味未卫', '广光', '德得', '都读', '茶察', '鲜先', '麦脉', '禾和河', '山汕', '州洲', '云芸', '光广', '田甜', '香乡', '里理', '坊方', '铺浦', '集吉'];
var BRAND_STAGE_NAMES = { pilot: '档口试点', first: '独立首店', replicate: '刚接手', scale: '店面不少', mature: '当家品牌', watch: '等负责人', closed: '已停牌', shelved: '牌子先收着' };

/* ================= 工具 ================= */
function brandDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function brandMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function brandMainName() {
  try { if (typeof BRAND !== 'undefined' && BRAND) return BRAND; } catch (e) {}
  return BRAND_PARAMS.mainBrandName;
}
function brandBump() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('brands', {}); } catch (e) {}
}
function brandFeed(text) {
  try { if (typeof feedAdd === 'function') { feedAdd(text); return; } } catch (e) {}
  try { if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.record === 'function') EVLOG.record({ day: brandDay(), kind: 'brand', text: text }); } catch (e) {}
}
function brandEmpById(id) {
  var list = null;
  try { list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.employees) ? GAME.state.employees.list : null; } catch (e) {}
  if (!list) { try { list = (typeof EMP !== 'undefined') ? EMP : null; } catch (e) { list = null; } }
  if (!list) return null;
  for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === String(id)) return list[i]; /* 下拉框给的是字符串 id */
  return null;
}
function brandStoreById(id) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.sel.storeById) return GAME.sel.storeById(id); } catch (e) {}
  try {
    var list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
  } catch (e) {}
  return null;
}
function brandCash() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.sel.cash) return GAME.sel.cash(); } catch (e) {}
  try { return GAME.state.money.cash; } catch (e) { return 0; }
}
function brandEmpList() {
  var list = null;
  try { list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.employees) ? GAME.state.employees.list : null; } catch (e) {}
  if (!list || !list.length) { try { list = (typeof EMP !== 'undefined') ? EMP : null; } catch (e) { list = null; } }
  return Array.isArray(list) ? list : [];
}
function brandDeptName(emp) {
  if (!emp) return '';
  try {
    if (typeof DEPTS !== 'undefined' && DEPTS) {
      for (var i = 0; i < DEPTS.length; i++) if (DEPTS[i].id === emp.dept) return DEPTS[i].name;
    }
  } catch (e) {}
  return emp.deptName || emp.dept || '';
}
/* 品牌账清洗（v2.77）：负数/NaN/天文数字一律收回界内——
 * 到账的钱不会超过批过的（旧账结转时至多与已花齐平），
 * 花掉的不会是负数，免得残缺档凭空变出能花的钱。 */
function _brandMoneyNum(v) {
  return (typeof v === 'number' && isFinite(v) && v > 0) ? v : 0;
}
function brandBudgetClean(bg) {
  var src = (bg && typeof bg === 'object' && !Array.isArray(bg)) ? bg : {};
  var approved = _brandMoneyNum(src.approved);
  var spent = _brandMoneyNum(src.spent);
  var funded = Math.min(_brandMoneyNum(src.funded), Math.max(approved, spent));
  return {
    approved: approved, funded: funded, spent: spent,
    stageCap: _brandMoneyNum(src.stageCap),
    ledger: Array.isArray(src.ledger) ? src.ledger : [],
  };
}
/* 品牌账一览：批了多少、到账多少、花了多少、还能花多少 */
function brandBudgetView(b) {
  if (!b) return null;
  var bg = brandBudgetClean(b.budget);
  return {
    approved: bg.approved, funded: bg.funded, spent: bg.spent,
    available: Math.max(0, bg.funded - bg.spent), stageCap: bg.stageCap,
    ledger: bg.ledger,
  };
}
function brandLedgerPush(b, entry) {
  if (!b.budget) b.budget = { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] };
  if (!Array.isArray(b.budget.ledger)) b.budget.ledger = [];
  entry.day = (typeof entry.day === 'number') ? entry.day : brandDay();
  entry.availableAfter = Math.max(0, (b.budget.funded || 0) - (b.budget.spent || 0));
  b.budget.ledger.push(entry);
  if (b.budget.ledger.length > 1000) b.budget.ledger.splice(0, b.budget.ledger.length - 1000);
  return entry;
}
/* 花的钱超批的上限一成：钱先停住，等评审。返回这次是不是刚停住 */
function brandFreezeCheck(b) {
  if (b && !b.frozen && b.budget && b.budget.stageCap > 0 && b.budget.spent > b.budget.stageCap * BRAND_PARAMS.freezeRatio) {
    b.frozen = true;
    b.reviewMark = '花的钱比批的上限多出一成，钱先停住，等大家坐下来评审';
    brandFeed('「' + b.name + '」花的钱超了批的上限，钱先停住，等评审结论。');
    return true;
  }
  return false;
}
/* 确定性小波动：同一个牌子同一天永远同一个数，不掷骰子 */
function brandHash01(str) {
  var h = 2166136261;
  var s = String(str || '');
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
function brandClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
/* 品牌定位（v2.76）：只读现算，不改状态（每日来客的热路径
 * 也走这里）。旧档没有 stance、或字段被改坏了，一律按照旧
 * 读，来客与开局一模一样；数值逐项钳住，改档也刷不出格。 */
/* 走法只认这三样（白名单，不走原型链：__proto__ 之类不算走法） */
function brandStanceKeyOk(k) {
  return k === 'value' || k === 'steady' || k === 'premium';
}
function brandStanceOf(b) {
  var s = (b && b.stance && typeof b.stance === 'object' && !Array.isArray(b.stance)) ? b.stance : null;
  var key = (s && brandStanceKeyOk(s.key)) ? s.key : 'steady';
  if (s && !brandStanceKeyOk(s.key)) s = null; /* 走法对不上，整套按照旧，不留半截红利 */
  var num = function (v, dflt, lo, hi) {
    return (typeof v === 'number' && isFinite(v)) ? brandClamp(v, lo, hi) : dflt;
  };
  var P = BRAND_PARAMS;
  /* 走法记了、后果没记下（残缺档）：整套按照旧读，不白抬价 */
  if (key !== 'steady' && !(typeof s.targetFactor === 'number' && isFinite(s.targetFactor))) {
    key = 'steady';
    s = null;
  }
  var sinceDay = (s && typeof s.sinceDay === 'number' && isFinite(s.sinceDay))
    ? brandClamp(Math.floor(s.sinceDay), 0, brandDay()) : null;
  /* 客人适应从哪天算、适应多少天（v2.78 合并保留定位）：
   * sinceDay 记上回换打法的日子（四周内不再换看它），适应
   * 进度另记 rampStartDay/rampDays——合并时两边适应到哪一步
   * 就从哪一步接着走，不跳变也不从头再来。旧档没有这两个
   * 字段，就按 sinceDay 起算两周，与改版前一模一样。 */
  var rampStartDay = (s && typeof s.rampStartDay === 'number' && isFinite(s.rampStartDay))
    ? brandClamp(Math.floor(s.rampStartDay), 0, brandDay()) : sinceDay;
  var rampDays = (s && typeof s.rampDays === 'number' && isFinite(s.rampDays))
    ? brandClamp(Math.round(s.rampDays), 1, P.stanceRampDays) : P.stanceRampDays;
  return {
    key: key, label: BRAND_STANCES[key].label,
    sinceDay: sinceDay, rampStartDay: rampStartDay, rampDays: rampDays,
    fromFactor: num(s && s.fromFactor, 1, P.stanceTrafficMin, P.stanceTrafficMax),
    targetFactor: key === 'steady' ? 1
      : num(s && s.targetFactor, 1, P.stanceTrafficMin, P.stanceTrafficMax),
    repDelta: key === 'steady' ? 0
      : num(s && s.repDelta, 0, -P.stanceRepDeltaCap, P.stanceRepDeltaCap),
    /* 客单因子：合并摊薄后记在 stance 上（v2.81），没记的
     * 按打法足份走；钳在亲民 0.88 与品质 1.15 之间，改档
     * 也刷不出格。照旧恒为 1，不留半截红利。 */
    ticketFactor: key === 'steady' ? 1
      : num(s && s.ticketFactor, BRAND_STANCES[key].ticketFactor, 0.88, 1.15),
    history: (s && Array.isArray(s.history)) ? s.history.filter(function (h) {
      return h && typeof h.day === 'number' && isFinite(h.day) && brandStanceKeyOk(h.to);
    }) : [],
  };
}
/* 眼下定位让来客多多少：拍板后两周从旧走法慢慢爬到新走法，
 * 到期就是新走法的数；照旧恒为 1。 */
function brandStanceFactor(b, day) {
  var s = brandStanceOf(b);
  /* 没换过打法（照旧默认）恒为 1；换回照旧也慢慢退干净 */
  if (s.rampStartDay == null) return s.targetFactor;
  if (typeof day !== 'number') day = brandDay();
  var t = brandClamp((day - s.rampStartDay) / s.rampDays, 0, 1);
  return Math.round((s.fromFactor + (s.targetFactor - s.fromFactor) * t) * 10000) / 10000;
}
/* 上回换打法后还要等多少天才能再换（四周内不再折腾） */
function brandStanceCooldownLeft(b, day) {
  var s = brandStanceOf(b);
  if (s.sinceDay == null) return 0;
  if (typeof day !== 'number') day = brandDay();
  return Math.max(0, s.sinceDay + BRAND_PARAMS.stanceCooldownDays - day);
}
/* 客人还要适应多少天，来客才走到新打法的数 */
function brandStanceAdaptLeft(b, day) {
  var s = brandStanceOf(b);
  if (s.rampStartDay == null) return 0;
  if (typeof day !== 'number') day = brandDay();
  return Math.max(0, s.rampStartDay + s.rampDays - day);
}
/* 合并后定位怎么留（v2.78 定案，同名去重、子品牌合并、
 * 同名收购并入三条路共用，只算不改，预检与拍板同一口径）：
 * 留下的招牌走什么打法，合并后还走什么打法；来客、美誉
 * 与价钱带的那份好处都按两边店数摊到全部
 * 店上——小牌子先花钱换了打法，再把大牌子的店并进来，新
 * 店只能分到摊薄后的一份，想让全部店足份走新打法，等能
 * 调整时按全部店数再花一回钱，免不了每店那份。反过来，
 * 并出去那边的打法不再带过去，它那份来客影响随客人适应
 * 慢慢退掉，不一夜跳变。等待期取两边更严的：哪边上回换
 * 打法更晚，合并后就从那天算满四周，借合并把等待抹掉或
 * 提前再换都不行。适应进度接着两边眼下的数走：合并当天
 * 来客与合并前按店数摊完的数一致，之后在两边剩下适应天
 * 数里较长的那段里走到摊完的数（两边都适应完了、但打法
 * 换了招牌的，给两周慢慢退/爬）。两边换打法的记录都留
 * 下，只留最近几回。旧档没有定位记录的一边按照旧算，
 * 不崩、不凭空生好处。 */
function brandMergeStanceCalc(keep, keepStores, dup, dupStores, day) {
  if (typeof day !== 'number') day = brandDay();
  var P = BRAND_PARAMS;
  var wk = Math.max(0, Math.floor(keepStores) || 0);
  var wd = Math.max(0, Math.floor(dupStores) || 0);
  if (wk + wd === 0) { wk = 1; wd = 1; }
  var ks = brandStanceOf(keep), ds = brandStanceOf(dup);
  var round4 = function (v) { return Math.round(v * 10000) / 10000; };
  var factorNow = round4((brandStanceFactor(keep, day) * wk
    + brandStanceFactor(dup, day) * wd) / (wk + wd));
  var key = ks.key;
  var targetFactor = key === 'steady' ? 1 : round4(brandClamp(
    (ks.targetFactor * wk + ds.targetFactor * wd) / (wk + wd),
    P.stanceTrafficMin, P.stanceTrafficMax));
  var repDelta = key === 'steady' ? 0 : Math.round(brandClamp(
    (ks.repDelta * wk + ds.repDelta * wd) / (wk + wd),
    -P.stanceRepDeltaCap, P.stanceRepDeltaCap) * 100) / 100;
  /* 客单因子同样按店数摊（v2.81）：9 家亲民走量并进 1 家
   * 品质升级，流量好处大部保留、价钱却按品质足份收，营
   * 收好处就超过足份品质了——好处总量不多不少，价钱带
   * 也摊到全部店上。照旧恒为 1，与来客/美誉同口径。 */
  var ticketFactor = key === 'steady' ? 1 : round4(brandClamp(
    (ks.ticketFactor * wk + ds.ticketFactor * wd) / (wk + wd), 0.88, 1.15));
  var sinceDay = null;
  [ks.sinceDay, ds.sinceDay].forEach(function (d) {
    if (d != null && (sinceDay == null || d > sinceDay)) sinceDay = d;
  });
  if (sinceDay == null && key !== 'steady') sinceDay = day - P.stanceRampDays;
  var rampStartDay, rampDays;
  if (Math.abs(factorNow - targetFactor) < 0.00005) {
    rampStartDay = sinceDay; rampDays = P.stanceRampDays;
  } else {
    var remain = Math.max(brandStanceAdaptLeft(keep, day), brandStanceAdaptLeft(dup, day));
    rampStartDay = day;
    rampDays = remain > 0 ? remain : P.stanceRampDays;
  }
  var history = ks.history.concat(ds.history)
    .sort(function (a, b2) { return a.day - b2.day; })
    .slice(-P.stanceHistoryCap);
  var stance = {
    key: key, sinceDay: sinceDay,
    rampStartDay: rampStartDay, rampDays: rampDays,
    fromFactor: factorNow, targetFactor: targetFactor,
    repDelta: repDelta, ticketFactor: ticketFactor, history: history,
  };
  return {
    stance: stance, key: key, label: BRAND_STANCES[key].label,
    ticketFactor: ticketFactor,
    keepKey: ks.key, keepLabel: ks.label, dupKey: ds.key, dupLabel: ds.label,
    keepTargetFactor: ks.targetFactor, dupTargetFactor: ds.targetFactor,
    factorNow: factorNow, targetFactor: targetFactor, repDelta: repDelta,
    cooldownLeft: sinceDay == null ? 0
      : Math.max(0, sinceDay + P.stanceCooldownDays - day),
    adaptDays: rampStartDay == null ? 0 : Math.max(0, rampStartDay + rampDays - day),
    diluted: key !== 'steady'
      && Math.abs(targetFactor - 1) < Math.abs(ks.targetFactor - 1) - 0.00005,
  };
}

/* ================= 状态：GAME.state.brands 懒种子（§2.1 / §12） ================= */
function brandMainSeed(day) {
  return {
    id: 'main', name: brandMainName(), kind: null,
    source: 'main', stage: 'mature', headEmpId: null, bornDay: day,
    pilot: null, pilotRetries: 0, canPromote: false, awaitingVerdict: false,
    budget: { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] }, frozen: false, reviewMark: '',
    headHistory: [], headSinceDay: null, firstStore: null, copyStores: [],
    subsidy: { totalIn: 0, months: 0 }, cashWatch: 0, repSeed: 0,
    tmStatus: 'registered', tmApplyDay: day, tmDueDays: 0,
    approvalStatus: '已批准', apprId: null, projId: null,
    storeIds: [], handover: null, subRef: null, ipoRef: null,
    asset: null, /* 知名度/美誉度家底，brandNormalize 按当下门店补齐起点 */
    memberLink: { joined: true, joinedDay: null }, /* 行无疆默认参加会员互通，总开关另算 */
    valueHistory: [], mergedInto: null, mergedDay: null, closedDay: null, /* v2.46 招牌价钱走势与合并/关停记录 */
    stance: { key: 'steady', sinceDay: null, rampStartDay: null, rampDays: 14, fromFactor: 1, targetFactor: 1, repDelta: 0, history: [] }, /* v2.76 定位走法，默认照旧 */
  };
}
function _brandFin(v) { return typeof v === 'number' && isFinite(v); }
function brandNormalize(b, day) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  if (b.kind === undefined) b.kind = null;
  if (!b.source) b.source = (b.id === 'main') ? 'main' : 'incubated';
  if (!b.stage) b.stage = (b.id === 'main') ? 'mature' : 'pilot';
  if (b.headEmpId === undefined) b.headEmpId = null;
  if (!_brandFin(b.bornDay)) b.bornDay = (b.source === 'acquired') ? day - BRAND_PARAMS.acqCopyWaitDays : day; /* 旧档收购牌子没记接手日：按已接手满观察期算，不为缺字段干等 */
  if (b.pilot === undefined) b.pilot = null;
  if (!_brandFin(b.pilotRetries) || b.pilotRetries < 0) b.pilotRetries = 0;
  if (typeof b.canPromote !== 'boolean') b.canPromote = false;
  if (typeof b.awaitingVerdict !== 'boolean') b.awaitingVerdict = false;
  if (!b.budget || typeof b.budget !== 'object' || Array.isArray(b.budget)) {
    b.budget = { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] };
  }
  b.budget.approved = _brandMoneyNum(b.budget.approved);
  b.budget.spent = _brandMoneyNum(b.budget.spent);
  b.budget.stageCap = _brandMoneyNum(b.budget.stageCap);
  if (!Array.isArray(b.budget.ledger)) b.budget.ledger = [];
  if (!_brandFin(b.budget.funded)) {
    /* 旧档没有品牌账：早先批的钱算已经到账，花掉的算已经花掉，
     * 还能花的就是批了没花完的那部分，不重复扣集团现金。 */
    b.budget.funded = Math.max(b.budget.approved, b.budget.spent);
    if (b.budget.funded > 0 && !b.budget.ledger.length) {
      b.budget.ledger.push({ day: day, type: '旧账结转', amount: b.budget.funded, why: '早先批的钱结转到这个牌子的账上', availableAfter: Math.max(0, b.budget.funded - b.budget.spent) });
    }
  }
  /* 存量旧账结转（v2.85 A2）：早先现金补款只记了花、没记到账，
   * spent 比 funded 多出的那截是集团现金已经真付过的钱，读档时
   * 把批额/到账补齐到 spent，免得新批的钱先填旧窟窿、可用额
   * 长期假性亏空。阶段上限与停钱状态不动：花的钱真超上限一成
   * 停钱等评审是既有口径，结转不替它放行。 */
  b.budget.funded = _brandMoneyNum(b.budget.funded);
  if (b.budget.spent > b.budget.funded) {
    var _hole = b.budget.spent - b.budget.funded;
    b.budget.approved += _hole;
    b.budget.funded = b.budget.spent;
    b.budget.ledger.push({ day: day, type: '补款结转', amount: _hole,
      why: '早先集团现金补付的那截补记到账，账上不再欠着这笔',
      availableAfter: Math.max(0, b.budget.funded - b.budget.spent) });
  }
  /* 到账的钱不超批过的（旧账结转至多与已花齐平），负数/天文数收回 */
  b.budget.funded = Math.min(_brandMoneyNum(b.budget.funded),
    Math.max(b.budget.approved, b.budget.spent));
  if (!Array.isArray(b.headHistory)) b.headHistory = [];
  if (!_brandFin(b.headSinceDay)) b.headSinceDay = null;
  if (b.firstStore === undefined) b.firstStore = null;
  if (b.firstStore && typeof b.firstStore === 'object') {
    /* 旧档停在待选址开业：缺的字段补齐，选址入口照常能用，不丢档 */
    if (!b.firstStore.status) b.firstStore.status = '待选址开业';
    if (!_brandFin(b.firstStore.budget) || b.firstStore.budget < 0) b.firstStore.budget = BRAND_PARAMS.firstStoreBudget;
    if (b.firstStore.hostStoreId === undefined) b.firstStore.hostStoreId = (b.pilot ? b.pilot.hostStoreId : (b.pilotHostStoreId || null));
    if (!_brandFin(b.firstStore.startDay)) b.firstStore.startDay = day;
    if (!_brandFin(b.firstStore.readyDay)) b.firstStore.readyDay = b.firstStore.startDay;
    /* 旧档首店已开业但没记开业日：按已经开满复制等待期算，
     * 加载后能接着走复制，不让玩家为缺字段再干等 30 天 */
    if (b.firstStore.status === '已开业' && !_brandFin(b.firstStore.openDay)) {
      b.firstStore.openDay = day - BRAND_PARAMS.copyFirstWaitDays;
    }
  }
  if (!Array.isArray(b.copyStores)) b.copyStores = [];
  if (!b.storeWatch || typeof b.storeWatch !== 'object' || Array.isArray(b.storeWatch)) b.storeWatch = {};
  if (!Array.isArray(b.closedStores)) b.closedStores = [];
  if (b.pilot && typeof b.pilot === 'object') {
    if (!Array.isArray(b.pilot.samples)) b.pilot.samples = [];
    if (typeof b.pilot.watchCount !== 'number') b.pilot.watchCount = 0;
    if (b.pilot.watchUntil === undefined) b.pilot.watchUntil = null;
    if (b.pilot.verdict === undefined) b.pilot.verdict = null;
  }
  if (typeof b.frozen !== 'boolean') b.frozen = false;
  if (!b.reviewMark) b.reviewMark = '';
  if (!b.subsidy) b.subsidy = { totalIn: 0, months: 0 };
  if (!_brandFin(b.cashWatch)) b.cashWatch = 0;
  if (!_brandFin(b.repSeed)) b.repSeed = 0;
  if (!b.tmStatus) b.tmStatus = (b.id === 'main') ? 'registered' : 'pending';
  if (!_brandFin(b.tmApplyDay)) b.tmApplyDay = day;
  if (!_brandFin(b.tmDueDays) || b.tmDueDays < 0) b.tmDueDays = 0;
  if (!b.approvalStatus) b.approvalStatus = '';
  if (b.apprId === undefined) b.apprId = null;
  if (b.projId === undefined) b.projId = null;
  if (!Array.isArray(b.storeIds)) b.storeIds = [];
  if (b.handover === undefined) b.handover = null;
  if (b.subRef === undefined) b.subRef = null;
  if (b.ipoRef === undefined) b.ipoRef = null;
  /* v2.29 旧档补齐：没有家底的牌子按当下门店数/评分/阶段补一个
   * 起点（不回溯造历史走势）；有家底的只修缺字段、不动已攒的数。
   * 会员互通参加标记同理：行无疆默认参加，副牌默认不参加。 */
  brandAssetEnsure(b, day);
  if (!b.memberLink || typeof b.memberLink !== 'object' || Array.isArray(b.memberLink)) {
    b.memberLink = { joined: b.id === 'main', joinedDay: null };
  }
  if (typeof b.memberLink.joined !== 'boolean') b.memberLink.joined = b.id === 'main';
  if (b.memberLink.joinedDay === undefined) b.memberLink.joinedDay = null;
  /* v2.46 旧档补齐：招牌价钱走势只补今天一个点，不造历史；
   * 合并/关停记录旧档没有就是没发生过。 */
  if (!Array.isArray(b.valueHistory)) b.valueHistory = [];
  b.valueHistory = b.valueHistory.filter(function (h) { return h && _brandFin(h.day) && _brandFin(h.value); });
  if (!b.valueHistory.length) {
    var _v = brandValueCalc(b);
    b.valueHistory.push({ day: day, value: _v.value, score: _v.score, storeCount: _v.storeCount, franchiseCount: _v.franchiseCount });
  }
  if (b.mergedInto === undefined) b.mergedInto = null;
  if (!_brandFin(b.mergedDay)) b.mergedDay = null;
  if (!_brandFin(b.closedDay)) b.closedDay = null;
  /* v2.76 旧档补齐：没有定位记录的牌子按照旧补（开局零
   * 变化）；有记录的逐项修好、数值钳住、历史只留最近几回，
   * 不串到别的牌子头上（每块招牌各记各的）。 */
  var _st = brandStanceOf(b);
  b.stance = {
    key: _st.key,
    sinceDay: _st.sinceDay != null ? _st.sinceDay
      : (_st.key === 'steady' ? null : day - BRAND_PARAMS.stanceRampDays),
    /* 适应进度原样保留（v2.78）：合并摊完的打法读档后接着
     * 适应，不因存读一轮跳变或从头再来；旧档没记就按上回
     * 换打法的日子起算。 */
    rampStartDay: _st.rampStartDay, rampDays: _st.rampDays,
    fromFactor: _st.fromFactor, targetFactor: _st.targetFactor,
    repDelta: _st.repDelta, ticketFactor: _st.ticketFactor,
    history: _st.history.slice(-BRAND_PARAMS.stanceHistoryCap),
  };
  return b;
}
/* 同名牌子去重（v2.25）：同一块招牌只留一个牌子。收购同名标的再
 * 留牌时合并进已有牌子（门店并集、账目相加），不再出两个同名牌子；
 * 旧档里已经存在的同名牌子在加载时按同一口径合并，门店归属改指
 * 留下的那个。主品牌行无疆不参与合并。 */
function brandNormName(n) { return String(n || '').trim().replace(/\s+/g, '').replace(/（\d+\s*家店）$/, ''); }
function brandMergeInto(keep, dup) {
  /* 定位先按合并前两边店数算好（v2.78）：留下的招牌走什么
   * 打法还走什么，来客与美誉的好处按店数摊到全部店，等待
   * 期取两边更严的——同名合并也不能把等待抹掉、不能让没
   * 花过换打法钱的店白占足份好处。店归属改完再数就数不
   * 准了，所以先算后并。 */
  var _stanceCalc = (keep.id !== 'main')
    ? brandMergeStanceCalc(keep,
        Math.max(brandStoresRaw(keep).length, (keep.storeIds || []).length),
        dup,
        Math.max(brandStoresRaw(dup).length, (dup.storeIds || []).length),
        brandDay())
    : null;
  (dup.storeIds || []).forEach(function (sid) {
    if (!keep.storeIds.some(function (x) { return String(x) === String(sid); })) keep.storeIds.push(sid);
  });
  try {
    ((GAME.state.stores && GAME.state.stores.list) || []).forEach(function (x) {
      if (x && x.brandId === dup.id) x.brandId = keep.id;
    });
  } catch (e) {}
  if (dup.budget) {
    keep.budget.approved = (keep.budget.approved || 0) + (dup.budget.approved || 0);
    keep.budget.funded = (keep.budget.funded || 0) + (dup.budget.funded || 0);
    keep.budget.spent = (keep.budget.spent || 0) + (dup.budget.spent || 0);
    keep.budget.ledger = (keep.budget.ledger || []).concat(dup.budget.ledger || []);
  }
  keep.copyStores = (keep.copyStores || []).concat(dup.copyStores || []);
  keep.closedStores = (keep.closedStores || []).concat(dup.closedStores || []);
  keep.headHistory = (keep.headHistory || []).concat(dup.headHistory || []);
  if (!keep.headEmpId && dup.headEmpId) { keep.headEmpId = dup.headEmpId; keep.headSinceDay = dup.headSinceDay; }
  /* 同名合并时家底取两边更厚的（同一块招牌的名气不因合并变薄），
   * 营销劲头与累计投入相加；会员互通任一边参加过就继续参加。 */
  if (dup.asset) {
    if (!keep.asset) keep.asset = dup.asset;
    else {
      keep.asset.awareness = Math.max(keep.asset.awareness || 0, dup.asset.awareness || 0);
      keep.asset.reputation = Math.max(keep.asset.reputation || 0, dup.asset.reputation || 0);
      keep.asset.mktStock = Math.min(BRAND_PARAMS.assetMktStockCap, (keep.asset.mktStock || 0) + (dup.asset.mktStock || 0));
      keep.asset.marketingTotal = (keep.asset.marketingTotal || 0) + (dup.asset.marketingTotal || 0);
    }
  }
  if (dup.memberLink && dup.memberLink.joined && keep.memberLink && !keep.memberLink.joined) {
    keep.memberLink.joined = true;
    keep.memberLink.joinedDay = dup.memberLink.joinedDay;
  }
  if (typeof dup.bornDay === 'number' && (typeof keep.bornDay !== 'number' || dup.bornDay < keep.bornDay)) keep.bornDay = dup.bornDay;
  var dead = function (b) { return b.stage === 'closed' || b.stage === 'shelved'; };
  if (dead(keep) && !dead(dup)) { keep.stage = dup.stage; }
  if (dup.handover) {
    if (!keep.handover) keep.handover = dup.handover;
    else {
      keep.handover.storeCount = (keep.handover.storeCount || 0) + (dup.handover.storeCount || 0);
      (dup.handover.keyPeople || []).forEach(function (k) {
        keep.handover.keyPeople = keep.handover.keyPeople || [];
        if (keep.handover.keyPeople.indexOf(k) < 0) keep.handover.keyPeople.push(k);
      });
      if (dup.handover.reviewNote) keep.handover.reviewNote = keep.handover.reviewNote ? keep.handover.reviewNote + '；' + dup.handover.reviewNote : dup.handover.reviewNote;
      keep.handover.storeIds = keep.storeIds.slice();
    }
  }
  if (_stanceCalc) keep.stance = _stanceCalc.stance;
  return keep;
}
function brandDedupList(st) {
  var seen = {}, out = [], merged = 0;
  st.list.forEach(function (b) {
    if (!b || b.id === 'main') { if (b) out.push(b); return; }
    var key = brandNormName(b.name);
    if (key && seen[key]) {
      brandMergeInto(seen[key], b); merged++;
      /* 同名合并时授权合同跟着招牌走，不留在已合并掉的牌子上 */
      (st.licenses || []).forEach(function (lic) { if (lic && lic.brandId === b.id) lic.brandId = seen[key].id; });
      /* 加盟店也跟着招牌走，归属不留在已合并掉的牌子上（v2.47） */
      brandFranchiseStoresRaw().forEach(function (fs) {
        if (fs && fs.brandId === b.id) { fs.brandId = seen[key].id; fs.brandName = seen[key].name; }
      });
    }
    else { if (key) seen[key] = b; out.push(b); }
  });
  if (merged) st.list = out;
  return merged;
}
function brandState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.brands : null; } catch (e) { st = null; }
  var day = brandDay();
  if (!st || typeof st !== 'object' || Array.isArray(st)) {
    /* 懒种子（整域残缺也一样重建）：只建主品牌一条，不回溯历史账、不凭空造新牌子 */
    st = { list: [brandMainSeed(day)], seq: 1, _day: -1 };
    try { GAME.state.brands = st; } catch (e) {}
  }
  if (!Array.isArray(st.list)) st.list = [];
  /* 名单里的空条目/残缺条目先清掉，免得后面读 id 撞墙 */
  st.list = st.list.filter(function (b) {
    return b && typeof b === 'object' && !Array.isArray(b) && b.id != null;
  });
  if (!_brandFin(st.seq) || st.seq < 0) st.seq = st.list.length;
  if (!_brandFin(st._day)) st._day = -1;
  /* v2.29 会员互通总账（旧档没有就补关着的，不凭空开互通） */
  if (!st.memberLink || typeof st.memberLink !== 'object' || Array.isArray(st.memberLink)) {
    st.memberLink = brandMemberLinkSeed();
  }
  brandMemberLinkRepair(st.memberLink);
  /* v2.46 授权账（旧档没有就补空账，不凭空造授权合同） */
  brandLicenseDomainRepair(st);
  var hasMain = false;
  st.list.forEach(function (b) { brandNormalize(b, day); if (b.id === 'main') hasMain = true; });
  if (!hasMain) st.list.unshift(brandMainSeed(day));
  brandDedupList(st); /* 旧档同名牌子加载即合并（v2.25），之后不再新增同名 */
  return st;
}
/* 存档恢复后调用（save.js 恢复行，规格见 BRANDS-SPLICE）：补齐字段、日推进基线对齐今天 */
function brandRestore() {
  var st = brandState();
  st._day = brandDay();
  return st;
}
function brandById(id) {
  var st = brandState();
  for (var i = 0; i < st.list.length; i++) if (st.list[i].id === id) return st.list[i];
  return null;
}
function brandActiveCount() {
  return brandState().list.filter(function (b) { return b.stage !== 'closed' && b.stage !== 'shelved'; }).length;
}
function brandKindRow(kind) {
  for (var i = 0; i < BRAND_KIND_POOL.length; i++) if (BRAND_KIND_POOL[i].kind === kind) return BRAND_KIND_POOL[i];
  return null;
}

/* ================= 派生读口（GAME.sel.brand*） ================= */
/* 门店 brandId 缺省兼容读口：老门店无 brandId 字段时按 'main' 读，不迁移存档（§12） */
function brandStoreBrandId(store) {
  if (!store) return BRAND_PARAMS.mainBrandId;
  return store.brandId || BRAND_PARAMS.mainBrandId;
}
function brandDishBrandId(dish) {
  if (!dish) return BRAND_PARAMS.mainBrandId;
  return dish.brandId || BRAND_PARAMS.mainBrandId;
}
function brandStores(brandId) {
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  var b = null;
  try { b = brandById(brandId); } catch (e) {}
  var ids = (b && Array.isArray(b.storeIds)) ? b.storeIds : [];
  return list.filter(function (s) {
    if (brandStoreBrandId(s) === brandId) return true;
    /* 收购接手的店翻牌时没打 brandId，按接纳清单 storeIds 归属（v2.24） */
    return ids.some(function (id) { return String(id) === String(s.id); });
  });
}
function brandStoreCount(brandId) {
  var b = brandById(brandId);
  var live = brandStores(brandId).length;
  if (live > 0) return live;
  /* 门店还没加载进来时按接纳清单计（§10.1）；关掉的店已从清单移除，不虚报 */
  if (b && Array.isArray(b.storeIds) && b.storeIds.length) return b.storeIds.length;
  return 0;
}
/* 试点达标判定明细（§4.1 阶段一）：哪项达线、哪项差多少，都给数 */
function brandPilotGate(brand) {
  var row = brand ? brandKindRow(brand.kind) : null;
  var p = brand ? brand.pilot : null;
  var gate = { ready: false, days: 0, orderRatio: 0, orderNeed: BRAND_PARAMS.pilotOrderRatio, costRate: null, costMax: row ? row.cost[1] : null, complaints: 0, pass: false, lines: [] };
  if (!p || !p.samples || !p.samples.length) { gate.lines.push('试点还没开始记账'); return gate; }
  var so = 0, sh = 0, sc = 0;
  p.samples.forEach(function (s) { so += s.orders || 0; sh += s.hostOrders || 0; sc += s.costRate || 0; gate.complaints += s.foodComplaints || 0; });
  gate.days = p.samples.length;
  gate.orderRatio = sh > 0 ? so / sh : 0;
  gate.costRate = +(sc / p.samples.length).toFixed(1);
  gate.ready = gate.days >= BRAND_PARAMS.pilotDays;
  var okOrder = gate.orderRatio >= gate.orderNeed;
  var okCost = gate.costMax == null || gate.costRate <= gate.costMax;
  var okSafe = gate.complaints === 0;
  gate.pass = gate.ready && okOrder && okCost && okSafe;
  gate.lines.push('单量：档口单量占店里单量的 ' + (gate.orderRatio * 100).toFixed(1) + '%（要到 ' + (gate.orderNeed * 100).toFixed(0) + '%）' + (okOrder ? ' · 达线' : ' · 还差一点'));
  gate.lines.push('食材成本率：' + gate.costRate + '%' + (gate.costMax != null ? '（' + brand.kind + '最高 ' + gate.costMax + '%）' : '') + (okCost ? ' · 达线' : ' · 超了'));
  gate.lines.push('食安投诉：' + gate.complaints + ' 起' + (okSafe ? ' · 干净' : ' · 有投诉，过不了评审'));
  if (!gate.ready) gate.lines.push('已经记了 ' + gate.days + ' 天账，还差 ' + (BRAND_PARAMS.pilotDays - gate.days) + ' 天才满 ' + BRAND_PARAMS.pilotDays + ' 天');
  return gate;
}
function brandStageGate(brandId) {
  var b = brandById(brandId);
  if (!b) return null;
  if (b.stage === 'pilot' || (b.pilot && !b.pilot.verdict)) return brandPilotGate(b);
  if ((b.stage === 'first' || b.stage === 'replicate' || b.stage === 'scale') && ((b.firstStore && (b.firstStore.status === '已开业' || b.firstStore.status === '已关店')) || b.source === 'acquired')) {
    var cg = brandCopyGate(brandId);
    return { ready: true, pass: cg.ok, lines: cg.lines };
  }
  var line = b.stage === 'mature' ? '行无疆照常经营'
    : b.stage === 'first' ? ((b.firstStore && b.firstStore.status === '待选址开业') ? '首店筹备好了，接下来选址开业' : '独立首店正在筹备')
    : b.stage === 'shelved' ? '牌子先收着，商标留着'
    : b.stage === 'closed' ? '这个牌子已经停了'
    : b.stage === 'watch' ? '等新负责人到任'
    : '照常经营';
  return { ready: true, pass: !!b.canPromote, lines: [line] };
}

/* ================= 商标查重（§3.2） ================= */
function brandSoundNorm(s) {
  var out = '';
  String(s || '').split('').forEach(function (ch) {
    var rep = ch;
    for (var i = 0; i < BRAND_SOUND_GROUPS.length; i++) { if (BRAND_SOUND_GROUPS[i].indexOf(ch) >= 0) { rep = BRAND_SOUND_GROUPS[i][0]; break; } }
    out += rep;
  });
  return out;
}
function brandCommonSubstr(a, b) {
  var best = '';
  for (var i = 0; i < a.length; i++) for (var j = i + 2; j <= a.length; j++) {
    var sub = a.slice(i, j);
    if (sub.length > best.length && b.indexOf(sub) >= 0) best = sub;
  }
  return best;
}
/* 业态通名（茶饮 / 粉面 / 面馆等）家家都带，不算品牌核心字，查重时剔除，
 * 否则同业态候选名彼此都会误撞（实测「云汀茶饮」对「青禾茶饮」只共享「茶饮」） */
var BRAND_GENERIC_WORDS = ['茶饮', '烘焙', '粉面', '小馆', '面馆', '零售', '餐饮', '美食', '小吃', '火锅', '烧烤', '茶楼', '快餐', '粤菜'];
function brandCommonCore(a, b) {
  var best = '';
  for (var i = 0; i < a.length; i++) for (var j = i + 2; j <= a.length; j++) {
    var sub = a.slice(i, j);
    if (sub.length > best.length && b.indexOf(sub) >= 0 && BRAND_GENERIC_WORDS.indexOf(sub) < 0) best = sub;
  }
  return best;
}
function brandTmPool(excludeId) {
  var pool = [{ name: brandMainName(), why: '集团当家品牌' }];
  try {
    var rv = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null;
    var names = [];
    if (rv && Array.isArray(rv.brands)) rv.brands.forEach(function (x) { if (x && x.name) names.push(x.name); });
    if (rv && Array.isArray(rv.list)) rv.list.forEach(function (x) { if (x && x.name) names.push(x.name); });
    if (!names.length) names = BRAND_RIVAL_NAMES_FALLBACK.slice();
    names.forEach(function (n) { pool.push({ name: n, why: '街上同行' }); });
  } catch (e) { BRAND_RIVAL_NAMES_FALLBACK.forEach(function (n) { pool.push({ name: n, why: '街上同行' }); }); }
  brandState().list.forEach(function (b) {
    if (b.id === 'main' || b.id === excludeId) return;
    pool.push({ name: b.name, why: b.stage === 'shelved' || b.stage === 'closed' ? '集团闲置商标' : '集团已有品牌' });
  });
  return pool;
}
/* renameCheck(name, brandId?)：完全重名驳回；共享 2 字核心字或读音近似驳回并给
 * 世界内原因；通过时若给了 brandId，落名并置 tmStatus='pending' 起商标周期。 */
function brandRenameCheck(name, brandId) {
  name = String(name == null ? '' : name).replace(/[\s·・]/g, '');
  if (!name) return { ok: false, name: name, reason: '先挑个名字再来报。' };
  var pool = brandTmPool(brandId || null);
  for (var i = 0; i < pool.length; i++) {
    var pn = String(pool[i].name || '').replace(/[\s·・]/g, '');
    if (!pn) continue;
    if (pn === name) return { ok: false, name: name, hit: pool[i].name, reason: '「' + name + '」跟' + pool[i].why + '「' + pool[i].name + '」一模一样，顾客分不清，换个名字再试。' };
    var shared = brandCommonCore(name, pn);
    if (shared.length >= 2) return { ok: false, name: name, hit: pool[i].name, reason: '「' + name + '」与「' + pool[i].name + '」太像了，都带着「' + shared + '」，容易让顾客认错，换个名字再试。' };
    var sn = brandSoundNorm(name), sp = brandSoundNorm(pn);
    if (sn === sp || brandCommonCore(sn, sp).length >= 2) return { ok: false, name: name, hit: pool[i].name, reason: '「' + name + '」念起来跟「' + pool[i].name + '」差不多，顾客听着容易混，换个名字再试。' };
  }
  var res = { ok: true, name: name, reason: '这个名字街上没人用，集团里也没撞上，可以报商标。' };
  if (brandId) {
    var b = brandById(brandId);
    if (b && b.id !== 'main') {
      b.name = name; b.tmStatus = 'pending'; b.tmApplyDay = brandDay();
      b.tmDueDays = brandTmDueDays(name);
      brandBump();
    }
  }
  return res;
}
function brandTmDueDays(name) {
  var h = 0;
  String(name || '').split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) % 997; });
  return BRAND_PARAMS.tmMinDays + (h % (BRAND_PARAMS.tmMaxDays - BRAND_PARAMS.tmMinDays + 1));
}

/* ================= 立项（§3.3）：向导数据流 + 审批 / 项目挂靠 ================= */
function brandCreateAppr(b, amount) {
  try {
    if (typeof newAppr !== 'function') return null;
    if (typeof seedAppr === 'function') seedAppr();
    var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
    var a = newAppr('重大投资', '战略数据中心', head ? head.name : '战略数据中心', amount,
      '做新牌子「' + b.name + '」（' + b.kind + '）',
      '先在自家门店里开档口试 ' + BRAND_PARAMS.pilotDays + ' 天，批 ' + brandMoney(amount) + '，试好了再谈开店。');
    if (a) { a.brandId = b.id; b.apprId = a.id; }
    return a;
  } catch (e) { return null; }
}
function brandCreateProj(b) {
  try {
    if (typeof seedProj === 'function') seedProj();
    if (typeof XPROJ2 === 'undefined' || !Array.isArray(XPROJ2)) return null;
    var day = brandDay();
    var taskDefs = [
      ['试点筹备', '战略数据中心', 5], ['试点运营', '运营管理中心', BRAND_PARAMS.pilotDays],
      ['试点评审', '战略数据中心', 3], ['首店选址', '拓展建设中心', 7],
    ];
    var off = 0;
    var tasks = taskDefs.map(function (t) {
      var owner = '';
      try { if (typeof deptByName === 'function' && typeof leadName === 'function') owner = leadName(deptByName(t[1])); } catch (e) {}
      var tk = { name: t[0], dept: t[1], owner: owner, start: day + off, end: day + off + t[2], pr: 0 };
      off += t[2];
      return tk;
    });
    var pid = null;
    try { if (typeof projSeq === 'number') pid = ++projSeq; } catch (e) {}
    if (pid == null) pid = day * 100 + brandState().seq;
    var p = { id: pid, name: '做新牌子 · ' + b.name, type: '品牌活动', dept: '战略数据中心', pm: tasks[0].owner || '', members: tasks.map(function (t) { return t.owner; }).filter(Boolean), budget: b.budget.approved || BRAND_PARAMS.stageCaps.pilot, start: day, due: day + off, status: '进行中', tasks: tasks, expenses: [], changes: [], summary: '', brandId: b.id };
    XPROJ2.unshift(p);
    b.projId = p.id;
    return p;
  } catch (e) { return null; }
}
/* propose(opts)：{ kind, name, hostStoreId, headEmpId, budget }
 * 校验顺序：业态在池 → 名字在该业态候选池 → 商标查重 → 品牌数上限。 */
function brandPropose(opts) {
  opts = opts || {};
  var st = brandState();
  var row = brandKindRow(opts.kind);
  if (!row) return { ok: false, reason: '这个业态现在还做不了，先从茶饮、烘焙、粉面小馆、预制菜零售里挑。' };
  var pool = BRAND_NAME_POOL[opts.kind] || [];
  if (pool.indexOf(opts.name) < 0) return { ok: false, reason: '名字要从能选的里面挑，「' + (opts.name || '') + '」不在' + opts.kind + '能选的名字里。' };
  var chk = brandRenameCheck(opts.name);
  if (!chk.ok) return { ok: false, reason: chk.reason, hit: chk.hit };
  if (brandActiveCount() >= BRAND_PARAMS.maxBrands) return { ok: false, reason: '集团同时在管的牌子已经满 ' + BRAND_PARAMS.maxBrands + ' 个了，再开新的，战略数据中心的人手盯不过来。' };
  if (opts.headEmpId != null && opts.headEmpId !== '') {
    var hc = brandHeadCheck(null, opts.headEmpId);
    if (!hc.ok) return { ok: false, reason: hc.reason };
  }
  var day = brandDay();
  st.seq++;
  var cap = BRAND_PARAMS.stageCaps.pilot;
  var want = Math.round(+opts.budget || cap);
  var b = brandNormalize({
    id: 'b' + st.seq, name: opts.name, kind: opts.kind, source: 'incubated', stage: 'pilot',
    headEmpId: opts.headEmpId || null, headSinceDay: opts.headEmpId ? day : null, bornDay: day, pilot: null,
    budget: { approved: 0, funded: 0, spent: 0, stageCap: cap, ledger: [] }, approvalStatus: '待审批',
    tmStatus: 'pending', tmApplyDay: day, tmDueDays: brandTmDueDays(opts.name),
    pilotHostStoreId: opts.hostStoreId || null,
  }, day);
  b._wantBudget = Math.min(want, cap);
  st.list.push(b);
  brandCreateAppr(b, b._wantBudget);
  brandBump();
  brandFeed('集团决定做个新牌子「' + b.name + '」（' + b.kind + '），先在自家店里开档口试试水。');
  return { ok: true, brand: b, apprId: b.apprId };
}
/* approveSeed(brandId, opts)：立项批下来 → 钱进这个牌子的账 + 建项目。
 * opts.fromApproval=true 表示审批执行时集团现金已经扣过，这里只入账不双扣；
 * 否则在这里真扣现金。幂等：批过、钱到过账就不再动。失败零副作用。 */
function brandApproveSeed(brandId, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.approvalStatus === '已驳回') return { ok: false, reason: '「' + b.name + '」的立项已经被驳回了，钱批不下来。' };
  if (b.approvalStatus === '已批准' && (b.budget.approved > 0 || b.budget.funded > 0)) {
    return { ok: true, brand: b, already: true, projId: b.projId };
  }
  var amount = Math.round(+opts.amount || 0) || b._wantBudget || b.budget.stageCap || BRAND_PARAMS.stageCaps.pilot;
  var r = brandAllocateBudget(brandId, amount, 'pilot', { fromApproval: !!opts.fromApproval, founderConfirmed: !!opts.founderConfirmed, why: '「' + b.name + '」立项批下来的钱' });
  if (!r.ok) return r;
  b.approvalStatus = '已批准';
  if (!b.projId) brandCreateProj(b);
  brandBump();
  brandFeed('「' + b.name + '」立项批下来了，' + brandMoney(amount) + '到了这个牌子的账上，可以开档口了。');
  return { ok: true, brand: b, projId: b.projId, funded: b.budget.funded, approved: b.budget.approved };
}
/* approvalRejected(brandId)：立项被驳回时落状态（审批中心驳回后调用） */
function brandApprovalRejected(brandId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.approvalStatus !== '待审批') return { ok: true, brand: b, changed: false };
  b.approvalStatus = '已驳回';
  brandBump();
  brandFeed('「' + b.name + '」的立项被驳回了，这个牌子先放着。');
  return { ok: true, brand: b, changed: true };
}

/* ================= 负责人 ================= */
/* 任命预检（不改任何状态）：人在花名册里、没离职、没在带别的牌子 */
function brandHeadCheck(brandId, empId) {
  var e = brandEmpById(empId);
  if (!e) return { ok: false, reason: '花名册里没找到这个人，先把人定下来再任命。' };
  if (e.status === '离职') return { ok: false, reason: e.name + '已经离职了，带不了这个牌子。' };
  var list = brandState().list;
  for (var i = 0; i < list.length; i++) {
    var o = list[i];
    if (o.id === 'main' || o.id === brandId) continue;
    if (o.stage === 'closed' || o.stage === 'shelved') continue;
    if (o.headEmpId != null && String(o.headEmpId) === String(empId)) {
      return { ok: false, reason: e.name + '已经在带「' + o.name + '」了，一个人带不了两个牌子。', conflictBrand: o };
    }
  }
  return { ok: true, head: e };
}
function brandSetHead(brandId, empId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '行无疆由集团直管，不设负责人。' };
  if (b.stage === 'closed' || b.stage === 'shelved') return { ok: false, reason: '「' + b.name + '」已经收起来了，不用再定负责人。' };
  var chk = brandHeadCheck(brandId, empId);
  if (!chk.ok) return chk;
  var e = chk.head;
  if (b.headEmpId != null && String(b.headEmpId) === String(empId)) {
    if (b.stage === 'watch' && b._watchFrom) { b.stage = b._watchFrom; b._watchFrom = null; brandBump(); }
    return { ok: true, brand: b, head: e, already: true };
  }
  var day = brandDay();
  if (b.headEmpId != null) {
    var old = brandEmpById(b.headEmpId);
    b.headHistory.push({
      empId: b.headEmpId, name: old ? old.name : (typeof b.headEmpId === 'string' ? b.headEmpId : ''), startDay: b.headSinceDay || null, endDay: day,
      note: '回到原部门/原岗位',
    });
  }
  b.headEmpId = e.id;
  b.headSinceDay = day;
  if (b.stage === 'watch' && b._watchFrom) { b.stage = b._watchFrom; b._watchFrom = null; }
  brandBump();
  brandFeed('「' + b.name + '」的负责人定了：' + e.name + '。');
  return { ok: true, brand: b, head: e };
}
function brandHeadActive(b) {
  if (!b || !b.headEmpId) return false;
  var e = brandEmpById(b.headEmpId);
  return !!e && e.status !== '离职';
}
/* 负责人候选人：花名册里运营/战略/品牌相关、还在职、没在带别的牌子的人，
 * 按能力与绩效排。forBrandId 给了的话，这个牌子现任负责人也留在名单里。 */
function brandHeadCandidates(limit, forBrandId) {
  var n = (typeof limit === 'number' && limit > 0) ? Math.round(limit) : 12;
  var busy = {};
  brandState().list.forEach(function (o) {
    if (o.id === 'main' || o.id === forBrandId) return;
    if (o.stage === 'closed' || o.stage === 'shelved') return;
    if (o.headEmpId != null) busy[String(o.headEmpId)] = true;
  });
  return brandEmpList().filter(function (e) {
    if (!e || e.status === '离职') return false;
    if (busy[String(e.id)]) return false;
    var deptOk = (e.dept === 'ops' || e.dept === 'str' || e.dept === 'mkt');
    var posOk = /运营|战略|品牌|市场/.test(String(e.pos || '') + String(e.slot || ''));
    return deptOk || posOk;
  }).sort(function (a, b2) {
    var sa = (a.ability || 0) * 0.6 + (a.perf || 0) * 0.4;
    var sb = (b2.ability || 0) * 0.6 + (b2.perf || 0) * 0.4;
    if (sb !== sa) return sb - sa;
    return (a.id || 0) - (b2.id || 0);
  }).slice(0, n);
}

/* ================= 档口试点 ================= */
function brandStartPilot(brandId, hostStoreId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.approvalStatus !== '已批准') return { ok: false, reason: '立项还没批下来，先走完审批再开档口。' };
  if (!b.headEmpId) return { ok: false, reason: '先定负责人，才能开档口。' };
  if (!brandHeadActive(b)) return { ok: false, reason: '负责人不在任，先把负责人定下来。' };
  var host = brandStoreById(hostStoreId || b.pilotHostStoreId);
  if (!host) return { ok: false, reason: '档口要开在自家一家店里，先选哪家店。' };
  var day = brandDay();
  b.pilot = { hostStoreId: host.id, startDay: day, endDay: day + BRAND_PARAMS.pilotDays - 1, verdict: null, samples: [], watchCount: 0, watchUntil: null };
  b.pilotHostStoreId = host.id;
  b.stage = 'pilot'; b.awaitingVerdict = false; b.canPromote = false;
  /* 档口记录挂在借档口的店上；换店再试时把旧店那条撤掉 */
  try {
    var stores = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    stores.forEach(function (s) {
      if (Array.isArray(s.pilotBrands)) s.pilotBrands = s.pilotBrands.filter(function (x) { return x.brandId !== b.id; });
    });
    if (!Array.isArray(host.pilotBrands)) host.pilotBrands = [];
    host.pilotBrands.push({ brandId: b.id, brandName: b.name, kind: b.kind, sinceDay: day });
  } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」在' + (host.name || '自家门店') + '开出档口，试 ' + BRAND_PARAMS.pilotDays + ' 天看看。');
  return { ok: true, brand: b, pilot: b.pilot };
}
/* pilotRecord(brandId, sample)：记一天档口账。
 * sample.day 给了就按那天记、同一天重复记是覆盖（幂等）；
 * 没给 day 沿用旧口径直接追加一天，兼容老调用。 */
function brandPilotRecord(brandId, sample) {
  var b = brandById(brandId);
  if (!b || !b.pilot) return { ok: false, reason: '档口还没开。' };
  sample = sample || {};
  var row = brandKindRow(b.kind);
  var ticketMid = row ? (row.ticket[0] + row.ticket[1]) / 2 : 0;
  var orders = Math.max(0, Math.round(+sample.orders || 0));
  var costRate = +(+sample.costRate || 0).toFixed(1);
  var revenue = (typeof sample.revenue === 'number') ? Math.round(sample.revenue) : Math.round(orders * ticketMid);
  var rec = {
    day: (typeof sample.day === 'number') ? sample.day : brandDay(),
    orders: orders,
    hostOrders: Math.max(0, Math.round(+sample.hostOrders || 0)),
    costRate: costRate,
    foodComplaints: Math.max(0, Math.round(+sample.foodComplaints || 0)),
    revenue: revenue,
    cost: (typeof sample.cost === 'number') ? Math.round(sample.cost) : Math.round(revenue * costRate / 100),
    source: sample.source || '手动记账',
  };
  if (typeof sample.ratio === 'number') rec.ratio = sample.ratio;
  if (typeof sample.paidCost === 'number') rec.paidCost = sample.paidCost;
  if (typeof sample.shortfall === 'number') rec.shortfall = sample.shortfall;
  if (typeof sample.day === 'number') {
    var found = -1;
    for (var i = 0; i < b.pilot.samples.length; i++) if (b.pilot.samples[i].day === rec.day) { found = i; break; }
    if (found >= 0) b.pilot.samples[found] = rec; else b.pilot.samples.push(rec);
    b.pilot.samples.sort(function (x, y) { return x.day - y.day; });
  } else {
    b.pilot.samples.push(rec);
  }
  brandBump();
  return { ok: true, sample: rec, gate: brandPilotGate(b) };
}
/* 算某一天的档口账（纯计算，不改状态）：
 * 店里单量优先读那天真实 paid，客层构成读 paidBySeg；没有那天的数据时
 * 按借档口的店的营收与客单中位推算，账上标清来路。
 * 档口单量由客层对不对路、店的健康与评分、负责人的能力绩效、
 * 品牌账还能花多少共同决定，比例钳在 3%–16%，不写死达标。 */
function brandPilotDaySample(b, day) {
  var row = brandKindRow(b.kind);
  var ticketMid = row ? (row.ticket[0] + row.ticket[1]) / 2 : 20;
  var host = brandStoreById(b.pilot.hostStoreId);
  var hostId = b.pilot.hostStoreId;
  var ds = null;
  try {
    var all = GAME && GAME.state && GAME.state.sim2 && GAME.state.sim2.cust && GAME.state.sim2.cust.dayStats;
    if (all && all[day]) ds = all[day][hostId] || null;
  } catch (e) {}
  var hostOrders, source, paidBySeg = null;
  if (ds && typeof ds.paid === 'number') {
    hostOrders = Math.max(0, Math.round(ds.paid));
    source = '借档口的店当日单量';
    if (ds.paidBySeg && typeof ds.paidBySeg === 'object') paidBySeg = ds.paidBySeg;
  } else {
    hostOrders = Math.max(0, Math.round(((host && host.revenue) || 0) / ticketMid));
    source = '按借档口的店营收推算';
  }
  var segMap = { office: '上班族', student: '学生', family: '家庭', tourist: '游客' };
  var segWeighted = 0;
  if (row) {
    if (paidBySeg && hostOrders > 0) {
      var segSum = 0;
      for (var k in segMap) segSum += (paidBySeg[k] || 0) * (row.segMod[segMap[k]] || 0);
      segWeighted = segSum / hostOrders;
    } else {
      /* 没有分层单量时用这家店平时的客层构成估 */
      var mix = null;
      try { mix = GAME && GAME.state && GAME.state.customers && GAME.state.customers.mix && GAME.state.customers.mix[hostId]; } catch (e) {}
      if (mix) {
        for (var k2 in segMap) segWeighted += (mix[k2] || 0) * (row.segMod[segMap[k2]] || 0);
      }
    }
  }
  var health = (host && typeof host.health === 'number') ? host.health : 80;
  var rating = (host && typeof host.rating === 'number') ? host.rating : 4.2;
  var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
  var ability = head && typeof head.ability === 'number' ? head.ability : 65;
  var perf = head && typeof head.perf === 'number' ? head.perf : 65;
  var available = brandBudgetView(b).available;
  var wave = (brandHash01(b.id + '|' + day + '|orders') - 0.5) * 0.012;
  var ratio = 0.045
    + segWeighted * 0.0022
    + (health - 80) * 0.0006
    + (rating - 4.2) * 0.008
    + (ability - 70) * 0.00035
    + (perf - 70) * 0.0002
    + (available > 0 ? Math.min(0.008, available / BRAND_PARAMS.stageCaps.pilot * 0.008) : -0.015)
    + wave;
  ratio = brandClamp(ratio, BRAND_PARAMS.pilotRatioMin, BRAND_PARAMS.pilotRatioMax);
  var orders = hostOrders > 0 ? Math.max(1, Math.round(hostOrders * ratio)) : 0;
  /* 食材成本率：业态区间打底，店不健康、负责人弱就往上走，带确定性日波动 */
  var costLo = row ? row.cost[0] : 30, costHi = row ? row.cost[1] : 38;
  var costWave = (brandHash01(b.id + '|' + day + '|cost') - 0.5) * 2.4;
  var costRate = (costLo + costHi) / 2 + (80 - health) * 0.06 + (70 - ability) * 0.03 + costWave;
  costRate = +brandClamp(costRate, costLo - 1, costHi + 2.5).toFixed(1);
  /* 食安投诉：那天这家店真实记下的食安类投诉 */
  var complaints = 0;
  try {
    var list = (GAME && GAME.state && GAME.state.customers && GAME.state.customers.complaints) || [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c && String(c.storeId) === String(hostId) && c.day === day && /食安|异物|变质|卫生|食物中毒|过期|发霉|虫/.test(String(c.kind || ''))) complaints++;
    }
  } catch (e) {}
  var revenue = Math.round(orders * ticketMid);
  return {
    day: day, orders: orders, hostOrders: hostOrders, costRate: costRate,
    foodComplaints: complaints, revenue: revenue,
    cost: Math.round(revenue * costRate / 100), source: source,
    ratio: +ratio.toFixed(4),
  };
}
/* 把已经结束、还没记账的试点日子逐日补上（快进多天也一笔不落，
 * 重复推进不重记）。每日食材钱从品牌账里出，不重复扣集团现金；
 * 账上不够就只记到能付的数，差额标在那天的账上。 */
function brandPilotBackfill(b, today) {
  if (!b.pilot || b.pilot.verdict) return 0;
  if (b.stage !== 'pilot' && b.stage !== 'watch') return 0;
  var last = Math.min(today - 1, b.pilot.endDay);
  var have = {};
  b.pilot.samples.forEach(function (s) { have[s.day] = true; });
  var added = 0;
  for (var d = b.pilot.startDay; d <= last; d++) {
    if (have[d]) continue;
    var sample = brandPilotDaySample(b, d);
    var available = brandBudgetView(b).available;
    var paidCost = b.frozen ? 0 : Math.min(sample.cost, available);
    sample.paidCost = paidCost;
    sample.shortfall = sample.cost - paidCost;
    if (paidCost > 0) {
      b.budget.spent += paidCost;
      brandLedgerPush(b, { day: d, type: '档口日账', amount: paidCost, why: '「' + b.name + '」档口那天的食材钱' });
      brandFreezeCheck(b);
    }
    if (sample.shortfall > 0) {
      var prev = b.pilot.samples.length ? b.pilot.samples[b.pilot.samples.length - 1] : null;
      if (!prev || !(prev.shortfall > 0)) {
        brandFeed('「' + b.name + '」档口的食材钱不够了，账上只够付一部分，先想想是再批钱还是停一停。');
      }
    }
    b.pilot.samples.push(sample);
    have[d] = true;
    added++;
  }
  if (added) b.pilot.samples.sort(function (x, y) { return x.day - y.day; });
  return added;
}
/* pilotVerdict(brandId, failAction?, opts)：到期评审。
 * 三条线都达线 → 通过，等玩家批钱筹备首店；
 * 不达线 → 'watch' 再观察 7 天（最多 2 次）/ 'retry' 换一家店再试
 * （限 1 次，需 retryHostStoreId）/ 'shelved' 牌子先收着。
 * 没到期、已经评过，都不让重复裁决，失败不改任何状态。 */
function brandPilotVerdict(brandId, failAction, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || !b.pilot) return { ok: false, reason: '档口还没开，评不了。' };
  if (b.pilot.verdict) return { ok: false, already: true, reason: '「' + b.name + '」这一轮已经评过了，不用再评一回。', gate: brandPilotGate(b) };
  var day = brandDay();
  if (b.pilot.watchUntil && day <= b.pilot.watchUntil) {
    return { ok: false, reason: '「' + b.name + '」还在多看的这几天里，到 ' + brandDateText(b.pilot.watchUntil + 1) + ' 再评。', gate: brandPilotGate(b) };
  }
  var gate = brandPilotGate(b);
  if (!gate.ready) return { ok: false, reason: '档口还没试满 ' + BRAND_PARAMS.pilotDays + ' 天，先让它多跑几天。', gate: gate };
  if (gate.pass) {
    b.pilot.verdict = '通过'; b.canPromote = true; b.awaitingVerdict = false;
    brandBump();
    brandFeed('「' + b.name + '」档口评审通过：单量、成本、食安都达线，可以批钱筹备独立首店了。');
    return { ok: true, pass: true, brand: b, gate: gate };
  }
  var action = failAction || 'shelved';
  if (action === 'watch') {
    if ((b.pilot.watchCount || 0) >= BRAND_PARAMS.pilotWatchMax) {
      return { ok: false, reason: '「' + b.name + '」已经多看了 ' + BRAND_PARAMS.pilotWatchMax + ' 回了，这回要么换一家店再试，要么先收起来。', gate: gate };
    }
    b.pilot.watchCount = (b.pilot.watchCount || 0) + 1;
    b.pilot.endDay += BRAND_PARAMS.pilotWatchDays;
    b.pilot.watchUntil = b.pilot.endDay;
    b.pilot.verdict = null;
    b.awaitingVerdict = false;
    brandBump();
    brandFeed('「' + b.name + '」还没达线，再多看 ' + BRAND_PARAMS.pilotWatchDays + ' 天，档口照常开。');
    return { ok: true, pass: false, watch: true, watchCount: b.pilot.watchCount, watchUntil: b.pilot.watchUntil, brand: b, gate: gate };
  }
  if (action === 'retry') {
    if (b.pilotRetries >= BRAND_PARAMS.pilotRetries) {
      return { ok: false, reason: '「' + b.name + '」已经换过一家店再试了，这回要么再多看几天，要么先收起来。', gate: gate };
    }
    var hostId = opts.retryHostStoreId || opts.hostStoreId || b.pilot.hostStoreId;
    var host = brandStoreById(hostId);
    if (!host) return { ok: false, reason: '先选换到哪家店再试。', gate: gate };
    if (!brandHeadActive(b)) return { ok: false, reason: '负责人不在任，先把负责人定下来再换店。', gate: gate };
    b.pilotRetries++;
    b.awaitingVerdict = false;
    var r = brandStartPilot(brandId, host.id);
    if (!r.ok) { b.pilotRetries--; return { ok: false, reason: r.reason, gate: gate }; }
    brandFeed('「' + b.name + '」档口没达线，换到' + (host.name || '另一家店') + '再试一回。');
    return { ok: true, pass: false, retried: true, brand: b, gate: gate };
  }
  if (action === 'shelved') {
    b.pilot.verdict = '不达线';
    b.stage = 'shelved'; b.tmStatus = 'shelved'; b.awaitingVerdict = false; b.canPromote = false;
    brandBump();
    brandFeed('「' + b.name + '」档口评审没过，牌子先收起来，商标留着以后再说。');
    return { ok: true, pass: false, shelved: true, brand: b, gate: gate };
  }
  return { ok: false, reason: '没达线的话，要么再多看几天，要么换一家店再试，要么先收起来。', gate: gate };
}
/* promoteStage(brandId, 'first', opts)：评审通过后批首店筹备金。
 * 定案 ¥180,000、筹备 14 天：真扣集团现金进品牌账，写 firstStore，
 * 项目里加「首店筹备」任务；店还没开，不新增门店。重复批不重复扣。 */
function brandPromoteStage(brandId, toStage, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (toStage !== 'first') return { ok: false, reason: '先把首店开稳，后面的事以后再说。' };
  if (b.stage === 'first' && b.firstStore) return { ok: true, brand: b, firstStore: b.firstStore, already: true };
  if (!b.canPromote) return { ok: false, reason: '档口还没评审通过，不能跳过这一步直接开店。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的钱先停住了，等评审结论再批首店的钱。' };
  var amount = BRAND_PARAMS.firstStoreBudget;
  if (brandCash() < amount) return { ok: false, reason: '集团账上现金不够，首店筹备金要 ' + brandMoney(amount) + '，账上只有 ' + brandMoney(brandCash()) + '。' };
  /* 首店筹备金全从集团现金出（v2.82）：与批钱同一道大事门，
   * 满线先上会、退居二线亲手拍板、近 30 天同类聚合，拆单
   * 绕不过去；被拦一分不动，付款失败凭据撤回、成功销账。 */
  var _fgPromote = _brandGateCash(opts, amount, '批「' + b.name + '」首店筹备金这笔钱');
  if (_fgPromote) return _fgPromote;
  var paid = false;
  try { paid = GAME.mut.money.spend(amount, '「' + b.name + '」首店筹备金'); } catch (e) { paid = false; }
  if (!paid) { _brandGateRollback(opts, amount); return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' }; }
  _brandGateCommit(opts, amount);
  var day = brandDay();
  b.budget.approved += amount;
  b.budget.funded += amount;
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved);
  brandLedgerPush(b, { type: '首店筹备金', amount: amount, stage: 'first', why: '批给「' + b.name + '」筹备独立首店' });
  b.stage = 'first'; b.canPromote = false; b.awaitingVerdict = false;
  b.firstStore = {
    status: '筹备中', startDay: day, readyDay: day + BRAND_PARAMS.firstStoreDays,
    budget: amount, hostStoreId: b.pilot ? b.pilot.hostStoreId : (b.pilotHostStoreId || null),
  };
  /* 项目里把首店筹备这件事记上（能接上项目就接，接不上也不挡批钱） */
  try {
    if (!b.projId) brandCreateProj(b);
    if (typeof seedProj === 'function') seedProj();
    if (typeof XPROJ2 !== 'undefined' && Array.isArray(XPROJ2) && b.projId) {
      var proj = null;
      for (var i = 0; i < XPROJ2.length; i++) if (String(XPROJ2[i].id) === String(b.projId)) { proj = XPROJ2[i]; break; }
      if (proj) {
        if (!Array.isArray(proj.tasks)) proj.tasks = [];
        var has = proj.tasks.some(function (t) { return t.name === '首店筹备' && t.start === day; });
        if (!has) {
          var owner = '';
          try { if (typeof deptByName === 'function' && typeof leadName === 'function') owner = leadName(deptByName('拓展建设中心')); } catch (e) {}
          proj.tasks.push({ name: '首店筹备', dept: '拓展建设中心', owner: owner, start: day, end: b.firstStore.readyDay, pr: 0, brandId: b.id });
        }
        proj.due = Math.max(proj.due || 0, b.firstStore.readyDay);
        proj.budget = Math.max(proj.budget || 0, b.budget.approved);
        proj.status = '进行中';
      }
    }
  } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」开始筹备独立首店，批了 ' + brandMoney(amount) + '，' + BRAND_PARAMS.firstStoreDays + ' 天后能定下来在哪儿开。');
  return { ok: true, brand: b, firstStore: b.firstStore, funded: b.budget.funded, approved: b.budget.approved };
}

/* ================= 首店选址开业（v2.22） =================
 * 点位口径全部接既有系统，不另编一套：
 *   · 商圈取 expand 的 PLAN_CITIES（档口所在城市的扩张商圈表）；
 *   · 面积取业态基准 ±10㎡（expand KIND_AREA_BASE 同值）；
 *   · 月租 = 面积 × ¥120/㎡，与 sim 日租金（area×120/30）和 finance
 *     月租口径一致，选址时看到的月租就是开业后真交的月租；
 *   · 预计客流按 sim 客流式子估（座位 × 4.5 × 健康系数），评分
 *     72–91 与既有候选铺位评分同区间，好点位开业状态也更好；
 *   · 开业总花销正好 ¥180,000 筹备金：装修 ¥86,000 + 设备首批
 *     ¥30,000（expand 单店投资口径）+ 押金 2 个月租（finance 租赁
 *     押金口径）+ 余下首批物料/招聘培训/开业活动。首月租不预付，
 *     开业后按月照常交（日结算已按天计租，预付会重复交）。
 * 点位按品牌 id 确定性生成：同一牌子每次打开看到同一组点位，
 * 旧档停在待选址开业加载后也能接着选。 */
var BRAND_SITE_CITIES_FALLBACK = { '广州': ['科学城', '番禺大学城', '白云嘉禾', '海珠客村', '荔湾上下九', '天河员村', '黄埔大沙地', '越秀东山口', '海珠江南西', '番禺市桥', '白云同和', '增城新塘'], '深圳': ['海岸城', '福田中心', '南山科技园', '宝安中心', '龙岗大运', '罗湖东门'], '上海': ['陆家嘴', '静安寺', '五角场', '徐家汇', '虹桥', '闵行'], '北京': ['三里屯', '中关村', '望京', '西单', '朝阳大悦城', '通州'], '杭州': ['湖滨', '滨江', '西湖', '下沙'], '成都': ['太古里', '春熙路', '高新', '金牛'] };
var BRAND_SITE_CENTER_FALLBACK = { '广州': [23.133, 113.330], '深圳': [22.543, 114.057], '上海': [31.230, 121.472], '北京': [39.904, 116.407], '杭州': [30.274, 120.155], '成都': [30.660, 104.066] };
var BRAND_MGR_POOL = ['赵明轩', '何丽娜', '马俊杰', '朱晓燕', '胡文斌', '郭雪梅', '林志鹏', '罗美玲'];
function brandSiteCities() {
  try { if (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES && PLAN_CITIES['广州']) return PLAN_CITIES; } catch (e) {}
  return BRAND_SITE_CITIES_FALLBACK;
}
function brandFirstStoreCity(b) {
  var hostId = (b.firstStore && b.firstStore.hostStoreId) || (b.pilot && b.pilot.hostStoreId) || b.pilotHostStoreId || null;
  var host = hostId != null ? brandStoreById(hostId) : null;
  var cities = brandSiteCities();
  if (host && host.city && cities[host.city]) return host.city;
  return '广州';
}
/* 首店店长：从既有店长名单里挑还没在带店的人，都在带店时按牌子轮一位 */
function brandFirstStoreMgr(b) {
  var busy = {};
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && s.mgr) busy[s.mgr] = true;
    });
  } catch (e) {}
  for (var i = 0; i < BRAND_MGR_POOL.length; i++) if (!busy[BRAND_MGR_POOL[i]]) return BRAND_MGR_POOL[i];
  return BRAND_MGR_POOL[Math.floor(brandHash01(b.id + '|mgr') * BRAND_MGR_POOL.length) % BRAND_MGR_POOL.length];
}
function brandFirstStoreSites(brandId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main' || !b.firstStore) return [];
  if (b.firstStore.status !== '待选址开业' && b.firstStore.status !== '筹备中') return [];
  var city = brandFirstStoreCity(b);
  var zones = (brandSiteCities()[city] || []).slice();
  var occupied = {};
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && s.city === city && s.zone) occupied[s.zone] = true;
    });
  } catch (e) {}
  zones.sort(function (x, y) {
    return brandHash01(b.id + '|' + city + '|' + x) - brandHash01(b.id + '|' + city + '|' + y);
  });
  var picked = zones.filter(function (z) { return !occupied[z]; }).slice(0, BRAND_PARAMS.firstStoreSiteCount);
  if (picked.length < BRAND_PARAMS.firstStoreSiteCount) {
    zones.forEach(function (z) {
      if (picked.length < BRAND_PARAMS.firstStoreSiteCount && picked.indexOf(z) < 0) picked.push(z);
    });
  }
  var areaBase = BRAND_PARAMS.firstStoreAreaBase[b.kind] || 120;
  var mgr = brandFirstStoreMgr(b);
  var sites = picked.map(function (zone) {
    var h1 = brandHash01(b.id + '|' + city + '|' + zone + '|area');
    var h2 = brandHash01(b.id + '|' + city + '|' + zone + '|score');
    var area = areaBase + (Math.floor(h1 * 3) - 1) * 10;
    var score = 72 + Math.floor(h2 * 20); /* 72–91，与既有候选铺位评分同区间 */
    var health = 82 + Math.round((score - 72) * 10 / 19);
    var seats = brandClamp(Math.round(area * 0.45), 24, 90);
    var staff = brandClamp(Math.round(area / 10), 8, 14);
    var rentMonthly = area * BRAND_PARAMS.rentPerSqm;
    var deposit = rentMonthly * BRAND_PARAMS.firstStoreDepositMonths;
    var prep = BRAND_PARAMS.firstStoreBudget - BRAND_PARAMS.firstStoreFitOut - BRAND_PARAMS.firstStoreEquipment - deposit;
    return {
      siteId: city + '|' + zone, city: city, zone: zone, area: area, seats: seats,
      staff: staff, mgr: mgr, score: score, health: health,
      rentMonthly: rentMonthly, deposit: deposit,
      fitOut: BRAND_PARAMS.firstStoreFitOut, equipment: BRAND_PARAMS.firstStoreEquipment,
      prep: prep, totalCost: BRAND_PARAMS.firstStoreBudget,
      /* 预计客流含牌子家底、会员互通复购与点位城市的组合影响（v2.29） */
      expectedFlow: Math.round(seats * 4.5 * (0.6 + health / 100 * 0.6)
        * brandAssetFactors(b.id).copyFactor
        * brandMemberRepurchaseFactor(b.id)
        * brandSitePortfolioFactor(b.id, city)),
      assetFactor: brandAssetFactors(b.id).copyFactor,
      memberFactor: brandMemberRepurchaseFactor(b.id),
      portfolioFactor: brandSitePortfolioFactor(b.id, city),
    };
  });
  sites.sort(function (x, y) { return y.score - x.score; });
  return sites;
}
function brandDateText(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + ((Math.floor(day) || 214) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function brandOpenDateText() {
  try { if (GAME && GAME.sel && GAME.sel.dateStr) return GAME.sel.dateStr(); } catch (e) {}
  try { if (typeof gameDateStr === 'function') return gameDateStr(); } catch (e) {}
  return brandDateText(brandDay());
}
function brandSiteCoord(city, seed) {
  try { if (typeof cityCoord === 'function') return cityCoord(city, seed); } catch (e) {}
  var c = BRAND_SITE_CENTER_FALLBACK[city] || BRAND_SITE_CENTER_FALLBACK['广州'];
  var jLa = (((seed * 37) % 81) - 40) / 1000, jLn = (((seed * 53) % 81) - 40) / 1000;
  return [+(c[0] + jLa).toFixed(4), +(c[1] + jLn).toFixed(4)];
}
/* openFirstStore(brandId, siteId)：待选址开业 → 选定点位真开业。
 * 钱：总花销 ¥180,000 先花品牌账、差额才补集团现金（与 spendBudget
 * 同口径），补不起一分不动；流水逐笔记品牌账。店：经
 * GAME.mut.stores.add 并入（总数/广州数/按城数由它统一维护），
 * 员工个体与口碑种子开业当天就补上。重复点不重复开店、不重复扣钱。 */
function brandOpenFirstStore(brandId, siteId, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.firstStore && b.firstStore.status === '已开业') {
    var opened = b.firstStore.storeId != null ? brandStoreById(b.firstStore.storeId) : null;
    return { ok: true, brand: b, firstStore: b.firstStore, store: opened, already: true };
  }
  if (!b.firstStore) return { ok: false, reason: '「' + b.name + '」还没批首店筹备金，先把筹备这一步走完。' };
  if (b.firstStore.status === '筹备中') {
    return { ok: false, reason: '「' + b.name + '」首店还在筹备，到 ' + brandDateText(b.firstStore.readyDay) + ' 才能定下来在哪儿开。' };
  }
  if (b.firstStore.status !== '待选址开业') return { ok: false, reason: '「' + b.name + '」首店现在还不能选址开业。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的钱先停住了，等评审结论再开首店。' };
  var sites = brandFirstStoreSites(brandId);
  var site = null;
  for (var i = 0; i < sites.length; i++) if (sites[i].siteId === siteId) { site = sites[i]; break; }
  if (!site && (siteId == null || siteId === '')) site = sites[0] || null;
  if (!site) return { ok: false, reason: '这个点位现在选不了，重新挑一个能选的点位。' };
  var total = site.totalCost;
  var available = brandBudgetView(b).available;
  var fromBrandAccount = Math.min(total, available);
  var fromCash = total - fromBrandAccount;
  if (fromCash > 0 && brandCash() < fromCash) {
    return { ok: false, reason: '开首店要花 ' + brandMoney(total) + '，这个牌子的账上还能花 ' + brandMoney(available) + '，差的 ' + brandMoney(fromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。先缓一缓，等账上有钱再开。' };
  }
  /* 首店开业补款过大事门（v2.82，与合并/定位同口径）：只按
   * 从集团现金补的那份过门，品牌账上筹备金批时已过过、不
   * 重复过；被拦店不开、钱不动。 */
  var _fgFirst = _brandGateCash(opts, fromCash, '开「' + b.name + '」首店补款这笔钱');
  if (_fgFirst) return _fgFirst;
  /* 先把新店对象备齐再动钱：任何一步不过，钱和店都不动 */
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  var maxId = 0;
  list.forEach(function (s) { if (s && typeof s.id === 'number' && s.id > maxId) maxId = s.id; });
  var storeId = maxId + 1;
  var storeName = b.name + '·' + site.zone + '店';
  if (list.some(function (s) { return s && s.name === storeName; })) storeName = b.name + '·' + site.zone + '2店';
  var coord = brandSiteCoord(site.city, storeId);
  var ticket = 33;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.AVG_TICKET) ticket = SIM.AVG_TICKET; } catch (e) {}
  var revenue = Math.round(site.expectedFlow * ticket);
  var day = brandDay();
  var store = {
    id: storeId, name: storeName, city: site.city, zone: site.zone, kind: b.kind,
    brandId: b.id, revenue: revenue, profit: Math.round(revenue * 0.1), rating: 4.3,
    staff: site.staff, status: '营业中', lat: coord[0], lng: coord[1],
    mgr: site.mgr, area: site.area, seats: site.seats, open: brandOpenDateText(),
    lease: '2030 年后', health: site.health, cert: '齐全',
    rentMonthly: site.rentMonthly, siteScore: site.score, openDay: day,
  };
  if (fromCash > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(fromCash, '「' + b.name + '」首店开业补款'); } catch (e) { paid = false; }
    if (!paid) { _brandGateRollback(opts, fromCash); return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' }; }
    _brandGateCommit(opts, fromCash);
    /* 现金补款先记批额到账再逐行记花（v2.85 A2），免得补的
     * 那份在品牌账上再扣一遍、新批的钱先填旧窟窿。 */
    b.budget.approved += fromCash;
    b.budget.funded += fromCash;
    brandLedgerPush(b, { type: '集团补款到账', amount: fromCash, fromCash: fromCash, why: '集团现金补给「' + b.name + '」首店开业' });
  }
  /* 逐笔记品牌账：装修 / 设备 / 押金 / 首批物料培训活动，合计 ¥180,000 */
  var lines = [
    { type: '首店装修', amount: site.fitOut, why: '「' + b.name + '」首店装修（' + site.city + '·' + site.zone + '）' },
    { type: '首店设备', amount: site.equipment, why: '「' + b.name + '」首店设备首批' },
    { type: '首店押金', amount: site.deposit, why: '「' + b.name + '」首店押金（月租 ' + brandMoney(site.rentMonthly) + ' × ' + BRAND_PARAMS.firstStoreDepositMonths + ' 个月）' },
    { type: '首店开业准备', amount: site.prep, why: '「' + b.name + '」首店首批物料、招聘培训与开业活动' },
  ];
  var brandLeft = fromBrandAccount;
  lines.forEach(function (ln) {
    var fb = Math.min(ln.amount, brandLeft);
    brandLeft -= fb;
    b.budget.spent += ln.amount;
    brandLedgerPush(b, { type: ln.type, amount: ln.amount, fromBrandAccount: fb, fromCash: ln.amount - fb, why: ln.why });
  });
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved, b.budget.spent);
  var frozenNow = brandFreezeCheck(b);
  /* 新店真实并入：总数/广州数/按城数走 mut.stores 统一维护 */
  var added = null;
  try { if (GAME && GAME.mut && GAME.mut.stores && GAME.mut.stores.add) added = GAME.mut.stores.add(store); } catch (e) { added = null; }
  if (!added) {
    try {
      GAME.state.stores.list.push(store);
      GAME.state.stores.total++;
      if (store.city === '广州') GAME.state.stores.gz++;
      else if (GAME.state.stores.byCity) GAME.state.stores.byCity[store.city] = (GAME.state.stores.byCity[store.city] || 0) + 1;
      added = store;
    } catch (e) { added = store; }
  }
  if (b.storeIds.indexOf(store.id) < 0) b.storeIds.push(store.id);
  b.firstStore = {
    status: '已开业', startDay: b.firstStore.startDay, readyDay: b.firstStore.readyDay,
    budget: b.firstStore.budget, hostStoreId: b.firstStore.hostStoreId,
    storeId: store.id, siteId: site.siteId, city: site.city, zone: site.zone,
    area: site.area, seats: site.seats, staff: site.staff, mgr: site.mgr,
    rentMonthly: site.rentMonthly, deposit: site.deposit, score: site.score,
    expectedFlow: site.expectedFlow, totalCost: total,
    fromBrandAccount: fromBrandAccount, fromCash: fromCash,
    openDay: day, openDate: store.open,
  };
  b.stage = 'first'; b.canPromote = false; b.awaitingVerdict = false;
  /* 档口搬进自己的店：借档口的店上那条档口记录撤掉 */
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && Array.isArray(s.pilotBrands)) s.pilotBrands = s.pilotBrands.filter(function (x) { return x.brandId !== b.id; });
    });
  } catch (e) {}
  /* 项目里首店筹备/选址两件事办完，进度记满 */
  try {
    if (typeof XPROJ2 !== 'undefined' && Array.isArray(XPROJ2) && b.projId) {
      for (var pi = 0; pi < XPROJ2.length; pi++) {
        if (String(XPROJ2[pi].id) === String(b.projId)) {
          (XPROJ2[pi].tasks || []).forEach(function (t) {
            if (t.name === '首店筹备' || t.name === '首店选址') t.pr = 100;
          });
          break;
        }
      }
    }
  } catch (e) {}
  /* 开业当天就补上这家店的员工个体与口碑，营收照常跑到这家店 */
  try { if (typeof emp3EnsureStore === 'function') emp3EnsureStore(store); } catch (e) {}
  try { if (typeof custSeedNewStores === 'function') custSeedNewStores(); } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」首店在' + site.city + '·' + site.zone + '开业了，店长' + site.mgr + '带 ' + site.staff + ' 个人，从今天起照常接客。');
  return {
    ok: true, brand: b, firstStore: b.firstStore, store: store, site: site,
    totalCost: total, fromBrandAccount: fromBrandAccount, fromCash: fromCash,
    available: brandBudgetView(b).available, frozen: frozenNow,
  };
}

/* ================= 复制开店（v2.23） =================
 * 首店站稳后照首店的样子再开：点位口径（商圈表 / 业态面积 /
 * 月租面积×¥120 / 评分 72–91）与筹备金四笔构成全部复用首店，
 * 不另编一套。2 个点位在首店所在城市的新商圈、1 个在集团已有
 * 门店的另一座城市（设计稿复制要跨商圈，异城点位让玩家自己选
 * 要不要迈出去）。钱先花品牌账、差额现金补，补的现金同步记
 * 批额到账，批额上限抬到盖住这笔已拍板的开店钱，不误触发停钱。
 * 等负责人（watch）时拦截：首店开业是钱已批、筹备已完的执行，
 * 不拦；再开一家是新投入决策，负责人不在任不拍板。 */
function brandCopyRecords(b) { return (b && Array.isArray(b.copyStores)) ? b.copyStores : []; }
function brandCopyLastOpenDay(b) {
  var last = null;
  if (b.firstStore && typeof b.firstStore.openDay === 'number') last = b.firstStore.openDay;
  brandCopyRecords(b).forEach(function (r) {
    if (r && typeof r.openDay === 'number' && (last == null || r.openDay > last)) last = r.openDay;
  });
  brandStores(b.id).forEach(function (s) {
    if (s && typeof s.openDay === 'number' && (last == null || s.openDay > last)) last = s.openDay;
  });
  return last;
}
/* copyGate(brandId)：能不能再开一家、差什么，都给数。纯读不改状态。 */
function brandCopyGate(brandId) {
  var b = brandById(brandId);
  var gate = { ok: false, storeCount: 0, daysLeft: 0, waitDays: 0, health: null, rating: null, shortfall: 0, lines: [] };
  if (!b || b.id === 'main') { gate.lines.push('没找到这个牌子。'); return gate; }
  var stores = brandStores(b.id);
  gate.storeCount = stores.length;
  gate.acquired = b.source === 'acquired';
  if (b.stage === 'closed' || b.stage === 'shelved') { gate.lines.push('这个牌子已经收起来了，不再开店。'); return gate; }
  /* 自有新牌子要首店开过（首店后来关了也不抹掉已经站稳过的事实）；
   * 收购接纳的牌子没有首店，接手的店还在经营就是根基（v2.24） */
  var baseOk = gate.acquired ? stores.length >= 1
    : (b.firstStore && (b.firstStore.status === '已开业' || b.firstStore.status === '已关店') && stores.length >= 1);
  if (!baseOk) {
    gate.lines.push(gate.acquired ? '接手的店都不在经营了，先把现有的店带好再谈开新店。' : '首店还没开起来，先把首店开稳再谈第二家。');
    return gate;
  }
  var blocked = false;
  if (b.stage === 'watch' || !brandHeadActive(b)) {
    blocked = true;
    gate.lines.push('负责人还没到任，再开一家是大事，等负责人定下来再拍板。');
  }
  if (b.frozen) {
    blocked = true;
    gate.lines.push('这个牌子的钱先停住了，等评审结论再开新店。');
  }
  /* 等待口径（v2.24 定案）：自有牌子首店满 30 天开第二家、之后隔 21 天；
   * 收购牌子接手满 30 天开接手后第一家（接手的店在原老板手里开多久
   * 不算，要看在集团手里站不站得稳），之后同样隔 21 天。 */
  var copies = brandCopyRecords(b);
  var firstUnderUs = copies.length === 0;
  var isSecond = !gate.acquired && stores.length < 2;
  var anchor, waitLabel;
  if (gate.acquired && firstUnderUs) {
    gate.waitDays = BRAND_PARAMS.acqCopyWaitDays;
    anchor = (typeof b.bornDay === 'number') ? b.bornDay : null;
    waitLabel = 'acq';
  } else if (isSecond) {
    gate.waitDays = BRAND_PARAMS.copyFirstWaitDays;
    anchor = brandCopyLastOpenDay(b);
    waitLabel = 'first';
  } else {
    gate.waitDays = BRAND_PARAMS.copyIntervalDays;
    anchor = null;
    copies.forEach(function (r) { if (r && typeof r.openDay === 'number' && (anchor == null || r.openDay > anchor)) anchor = r.openDay; });
    if (anchor == null) anchor = brandCopyLastOpenDay(b);
    waitLabel = 'interval';
  }
  var elapsed = (anchor == null) ? gate.waitDays : brandDay() - anchor;
  gate.daysLeft = Math.max(0, gate.waitDays - elapsed);
  if (gate.daysLeft > 0) {
    blocked = true;
    gate.lines.push(waitLabel === 'acq'
      ? '这个牌子接手了 ' + Math.max(0, elapsed) + ' 天，还差 ' + gate.daysLeft + ' 天，满 ' + gate.waitDays + ' 天看清接手的店站不站得稳，再开新店。'
      : waitLabel === 'first'
        ? '首店开了 ' + Math.max(0, elapsed) + ' 天，还差 ' + gate.daysLeft + ' 天，满 ' + gate.waitDays + ' 天站稳了再开第二家。'
        : '上一家刚开 ' + Math.max(0, elapsed) + ' 天，再等 ' + gate.daysLeft + ' 天，隔满 ' + gate.waitDays + ' 天再开下一家。');
  }
  var hs = 0, rs = 0;
  stores.forEach(function (s) {
    hs += (typeof s.health === 'number') ? s.health : 80;
    rs += (typeof s.rating === 'number') ? s.rating : 4.2;
  });
  gate.health = Math.round(hs / stores.length);
  gate.rating = +(rs / stores.length).toFixed(1);
  if (gate.health < BRAND_PARAMS.copyMinHealth || gate.rating < BRAND_PARAMS.copyMinRating) {
    blocked = true;
    gate.lines.push('已开的 ' + stores.length + ' 家店平均健康 ' + gate.health + '、评分 ' + gate.rating
      + '，健康到 ' + BRAND_PARAMS.copyMinHealth + '、评分到 ' + BRAND_PARAMS.copyMinRating.toFixed(1) + ' 再开新店，先把现有的店带好。');
  }
  if (stores.length >= BRAND_PARAMS.copyMaxStores) {
    blocked = true;
    gate.lines.push('这个牌子已经开了 ' + stores.length + ' 家，负责人盯不过来，先不开新的了。');
  }
  var available = brandBudgetView(b).available;
  var canPay = available + brandCash();
  gate.shortfall = Math.max(0, BRAND_PARAMS.copyBudget - canPay);
  if (gate.shortfall > 0) {
    blocked = true;
    gate.lines.push('再开一家要 ' + brandMoney(BRAND_PARAMS.copyBudget) + '，这个牌子的账上还能花 ' + brandMoney(available)
      + '、集团现金 ' + brandMoney(brandCash()) + '，还差 ' + brandMoney(gate.shortfall) + '，等账上有钱再开。');
  }
  /* 牌子家底对新店的影响写明（v2.29）：名气厚的新店开业客流
   * 预计多一些，家底薄的少一些，点位的预计客流已按此算。 */
  var assetF = brandAssetFactors(b.id);
  gate.asset = assetF;
  gate.lines.push('「' + b.name + '」现在知名度 ' + Math.round(assetF.awareness) + '、美誉度 ' + Math.round(assetF.reputation)
    + '，新店开业客流预计比寻常' + brandPctText(assetF.copyFactor) + '。');
  gate.fromCash = Math.max(0, BRAND_PARAMS.copyBudget - available);
  if (gate.shortfall <= 0 && gate.fromCash > 0) {
    gate.lines.push('再开一家要从集团现金补 ' + brandMoney(gate.fromCash)
      + '，这笔要是满了大事线要先上会定下来（老板退居二线时要他亲手拍板），近 30 天同类投入加起来满线也一样，定不下来一分不动。');
  }
  gate.ok = !blocked;
  if (gate.ok) {
    gate.lines.push('已开的 ' + stores.length + ' 家店站稳了（平均健康 ' + gate.health + '、评分 ' + gate.rating + '），可以再开一家。');
  }
  return gate;
}
function brandCopyMgr(b, seq) {
  var busy = {};
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && s.mgr) busy[s.mgr] = true;
    });
  } catch (e) {}
  for (var i = 0; i < BRAND_MGR_POOL.length; i++) if (!busy[BRAND_MGR_POOL[i]]) return BRAND_MGR_POOL[i];
  return BRAND_MGR_POOL[Math.floor(brandHash01(b.id + '|mgr|' + seq) * BRAND_MGR_POOL.length) % BRAND_MGR_POOL.length];
}
function brandCopyHomeCity(b, stores) {
  /* 自有牌子以首店城市为家；收购牌子以接手门店最多的城市为家（v2.24） */
  if (b.firstStore && b.firstStore.city && brandSiteCities()[b.firstStore.city]) return b.firstStore.city;
  var count = {}, best = null;
  (stores || []).forEach(function (s) {
    if (s.city && brandSiteCities()[s.city]) { count[s.city] = (count[s.city] || 0) + 1; if (!best || count[s.city] > count[best]) best = s.city; }
  });
  return best || brandFirstStoreCity(b);
}
function brandCopySites(brandId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return [];
  var stores0 = brandStores(b.id);
  var baseOk = b.source === 'acquired' ? stores0.length >= 1
    : (b.firstStore && (b.firstStore.status === '已开业' || b.firstStore.status === '已关店') && stores0.length >= 1);
  if (!baseOk) return [];
  var stores = stores0;
  var seq = stores.length + 1; /* 这是第几家，点位随之换一组，同一轮每次看同一组 */
  var homeCity = brandCopyHomeCity(b, stores);
  var cities = brandSiteCities();
  var otherCities = Object.keys(cities).filter(function (c) { return c !== homeCity; });
  otherCities.sort(function (x, y) {
    return brandHash01(b.id + '|copycity|' + seq + '|' + x) - brandHash01(b.id + '|copycity|' + seq + '|' + y);
  });
  var awayCity = otherCities[0] || homeCity;
  var brandZones = {};
  stores.forEach(function (s) { if (s.city && s.zone) brandZones[s.city + '|' + s.zone] = true; });
  var occupied = {};
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && s.city && s.zone) occupied[s.city + '|' + s.zone] = true;
    });
  } catch (e) {}
  function pickZones(city, n) {
    var zones = (cities[city] || []).slice();
    zones.sort(function (x, y) {
      return brandHash01(b.id + '|copy|' + seq + '|' + city + '|' + x) - brandHash01(b.id + '|copy|' + seq + '|' + city + '|' + y);
    });
    var picked = zones.filter(function (z) { return !brandZones[city + '|' + z] && !occupied[city + '|' + z]; }).slice(0, n);
    if (picked.length < n) {
      zones.forEach(function (z) {
        if (picked.length < n && !brandZones[city + '|' + z] && picked.indexOf(z) < 0) picked.push(z);
      });
    }
    return picked.map(function (z) { return { city: city, zone: z }; });
  }
  var spots = pickZones(homeCity, 2).concat(pickZones(awayCity, 1));
  if (spots.length < BRAND_PARAMS.copySiteCount) {
    pickZones(homeCity, BRAND_PARAMS.copySiteCount).forEach(function (s) {
      if (spots.length < BRAND_PARAMS.copySiteCount && !spots.some(function (x) { return x.city === s.city && x.zone === s.zone; })) spots.push(s);
    });
  }
  var areaBase = BRAND_PARAMS.firstStoreAreaBase[b.kind] || 120;
  var mgr = brandCopyMgr(b, seq);
  var sites = spots.slice(0, BRAND_PARAMS.copySiteCount).map(function (spot) {
    var h1 = brandHash01(b.id + '|copy|' + seq + '|' + spot.city + '|' + spot.zone + '|area');
    var h2 = brandHash01(b.id + '|copy|' + seq + '|' + spot.city + '|' + spot.zone + '|score');
    var area = areaBase + (Math.floor(h1 * 3) - 1) * 10;
    var score = 72 + Math.floor(h2 * 20);
    var health = 82 + Math.round((score - 72) * 10 / 19);
    var seats = brandClamp(Math.round(area * 0.45), 24, 90);
    var staff = brandClamp(Math.round(area / 10), 8, 14);
    var rentMonthly = area * BRAND_PARAMS.rentPerSqm;
    var deposit = rentMonthly * BRAND_PARAMS.firstStoreDepositMonths;
    var prep = BRAND_PARAMS.copyBudget - BRAND_PARAMS.firstStoreFitOut - BRAND_PARAMS.firstStoreEquipment - deposit;
    return {
      siteId: spot.city + '|' + spot.zone, city: spot.city, zone: spot.zone, area: area, seats: seats,
      staff: staff, mgr: mgr, score: score, health: health,
      rentMonthly: rentMonthly, deposit: deposit,
      fitOut: BRAND_PARAMS.firstStoreFitOut, equipment: BRAND_PARAMS.firstStoreEquipment,
      prep: prep, totalCost: BRAND_PARAMS.copyBudget, seq: seq,
      /* 预计客流含牌子家底、会员互通复购与点位城市的组合影响（v2.29） */
      expectedFlow: Math.round(seats * 4.5 * (0.6 + health / 100 * 0.6)
        * brandAssetFactors(b.id).copyFactor
        * brandMemberRepurchaseFactor(b.id)
        * brandSitePortfolioFactor(b.id, spot.city)),
      assetFactor: brandAssetFactors(b.id).copyFactor,
      memberFactor: brandMemberRepurchaseFactor(b.id),
      portfolioFactor: brandSitePortfolioFactor(b.id, spot.city),
    };
  });
  sites.sort(function (x, y) { return y.score - x.score; });
  return sites;
}
/* openCopyStore(brandId, siteId)：选定点位再开一家，真花钱真并入。
 * 同一个点位重复点返回 already 不重复开不重复扣；门槛没到、
 * 假点位、钱不够、等负责人、钱停住，全部拒绝且零副作用。 */
function brandOpenCopyStore(brandId, siteId, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (siteId) {
    var doneRec = null;
    brandCopyRecords(b).forEach(function (r) { if (r && r.siteId === siteId) doneRec = r; });
    if (doneRec) {
      return { ok: true, brand: b, copyStore: doneRec, store: brandStoreById(doneRec.storeId), already: true };
    }
  }
  var gate = brandCopyGate(brandId);
  if (!gate.ok) return { ok: false, reason: gate.lines.join(''), gate: gate };
  var sites = brandCopySites(brandId);
  var site = null;
  for (var i = 0; i < sites.length; i++) if (sites[i].siteId === siteId) { site = sites[i]; break; }
  if (!site && (siteId == null || siteId === '')) site = sites[0] || null;
  if (!site) return { ok: false, reason: '这个点位现在选不了，重新挑一个能选的点位。', gate: gate };
  var total = site.totalCost;
  var available = brandBudgetView(b).available;
  var fromBrandAccount = Math.min(total, available);
  var fromCash = total - fromBrandAccount;
  if (fromCash > 0 && brandCash() < fromCash) {
    return { ok: false, reason: '再开一家要花 ' + brandMoney(total) + '，这个牌子的账上还能花 ' + brandMoney(available) + '，差的 ' + brandMoney(fromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。先缓一缓，等账上有钱再开。', gate: gate };
  }
  /* 再开一家补款过大事门（v2.82，同首店口径）：只按集团
   * 现金补的那份过门，品牌账已到账部分不重复过；被拦
   * 店不开、钱不动，拆成一家一家开也进聚合账。 */
  var _fgCopy = _brandGateCash(opts, fromCash, '「' + b.name + '」再开一家补款这笔钱');
  if (_fgCopy) { _fgCopy.gate = gate; return _fgCopy; }
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  var maxId = 0;
  list.forEach(function (s) { if (s && typeof s.id === 'number' && s.id > maxId) maxId = s.id; });
  var storeId = maxId + 1;
  var storeName = b.name + '·' + site.zone + '店';
  var nameSeq = 2;
  while (list.some(function (s) { return s && s.name === storeName; })) {
    storeName = b.name + '·' + site.zone + nameSeq + '店';
    nameSeq++;
  }
  var coord = brandSiteCoord(site.city, storeId);
  var ticket = 33;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.AVG_TICKET) ticket = SIM.AVG_TICKET; } catch (e) {}
  var revenue = Math.round(site.expectedFlow * ticket);
  var day = brandDay();
  var store = {
    id: storeId, name: storeName, city: site.city, zone: site.zone, kind: b.kind,
    brandId: b.id, revenue: revenue, profit: Math.round(revenue * 0.1), rating: 4.3,
    staff: site.staff, status: '营业中', lat: coord[0], lng: coord[1],
    mgr: site.mgr, area: site.area, seats: site.seats, open: brandOpenDateText(),
    lease: '2030 年后', health: site.health, cert: '齐全',
    rentMonthly: site.rentMonthly, siteScore: site.score, openDay: day,
  };
  if (fromCash > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(fromCash, '「' + b.name + '」再开一家补款'); } catch (e) { paid = false; }
    if (!paid) { _brandGateRollback(opts, fromCash); return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。', gate: gate }; }
    _brandGateCommit(opts, fromCash);
    /* 现金补的这部分记批额到账，品牌账的账面跟真花的钱对得上 */
    b.budget.approved += fromCash;
    b.budget.funded += fromCash;
    brandLedgerPush(b, { type: '再开一家补款到账', amount: fromCash, fromCash: fromCash, why: '集团现金补给「' + b.name + '」再开一家' });
  }
  var lines = [
    { type: '再开一家装修', amount: site.fitOut, why: '「' + b.name + '」第 ' + site.seq + ' 家店装修（' + site.city + '·' + site.zone + '）' },
    { type: '再开一家设备', amount: site.equipment, why: '「' + b.name + '」第 ' + site.seq + ' 家店设备首批' },
    { type: '再开一家押金', amount: site.deposit, why: '「' + b.name + '」第 ' + site.seq + ' 家店押金（月租 ' + brandMoney(site.rentMonthly) + ' × ' + BRAND_PARAMS.firstStoreDepositMonths + ' 个月）' },
    { type: '再开一家开业准备', amount: site.prep, why: '「' + b.name + '」第 ' + site.seq + ' 家店首批物料、招聘培训与开业活动' },
  ];
  var brandLeft = fromBrandAccount;
  lines.forEach(function (ln) {
    var fb = Math.min(ln.amount, brandLeft);
    brandLeft -= fb;
    b.budget.spent += ln.amount;
    brandLedgerPush(b, { type: ln.type, amount: ln.amount, fromBrandAccount: fb, fromCash: ln.amount - fb, why: ln.why });
  });
  /* 这笔开店钱是老板拍板花的，批额上限抬到盖住它，不误触发停钱 */
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved, b.budget.spent);
  var frozenNow = brandFreezeCheck(b);
  var added = null;
  try { if (GAME && GAME.mut && GAME.mut.stores && GAME.mut.stores.add) added = GAME.mut.stores.add(store); } catch (e) { added = null; }
  if (!added) {
    try {
      GAME.state.stores.list.push(store);
      GAME.state.stores.total++;
      if (store.city === '广州') GAME.state.stores.gz++;
      else if (GAME.state.stores.byCity) GAME.state.stores.byCity[store.city] = (GAME.state.stores.byCity[store.city] || 0) + 1;
      added = store;
    } catch (e) { added = store; }
  }
  if (b.storeIds.indexOf(store.id) < 0) b.storeIds.push(store.id);
  if (!Array.isArray(b.copyStores)) b.copyStores = [];
  var rec = {
    seq: site.seq, storeId: store.id, siteId: site.siteId, city: site.city, zone: site.zone,
    area: site.area, seats: site.seats, staff: site.staff, mgr: site.mgr,
    rentMonthly: site.rentMonthly, deposit: site.deposit, score: site.score,
    expectedFlow: site.expectedFlow, totalCost: total,
    fromBrandAccount: fromBrandAccount, fromCash: fromCash,
    openDay: day, openDate: store.open,
  };
  b.copyStores.push(rec);
  var count = brandStores(b.id).length;
  b.stage = count >= BRAND_PARAMS.copyScaleStores ? 'scale' : 'replicate';
  b.canPromote = false; b.awaitingVerdict = false;
  try { if (typeof emp3EnsureStore === 'function') emp3EnsureStore(store); } catch (e) {}
  try { if (typeof custSeedNewStores === 'function') custSeedNewStores(); } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」第 ' + site.seq + ' 家店在' + site.city + '·' + site.zone + '开业了，店长' + site.mgr + '带 ' + site.staff + ' 个人，这个牌子现在 ' + count + ' 家店。');
  return {
    ok: true, brand: b, copyStore: rec, store: store, site: site, storeCount: count,
    totalCost: total, fromBrandAccount: fromBrandAccount, fromCash: fromCash,
    available: brandBudgetView(b).available, frozen: frozenNow,
  };
}


/* ================= 复制店达标 / 关差店回炉 / 整改再战（v2.24） =================
 * 达标口径与复制门槛同线：健康 ≥70、评分 ≥4.0，另加不亏损
 * （profit 有数时看 profit，没数时看日营收为正）。达标率现算，
 * 不另存一份。连续不达标天数记在品牌 storeWatch（随存档走），
 * 日推进逐日累计、达标了清零；快进多天按当下状态补齐天数。 */
function brandStoreOk(store) {
  if (!store) return false;
  var health = (typeof store.health === 'number') ? store.health : 80;
  var rating = (typeof store.rating === 'number') ? store.rating : 4.2;
  var moneyOk = (typeof store.profit === 'number') ? store.profit >= 0 : (store.revenue || 0) > 0;
  return health >= BRAND_PARAMS.copyMinHealth && rating >= BRAND_PARAMS.copyMinRating && moneyOk;
}
function brandStoreSevere(store) {
  var health = (store && typeof store.health === 'number') ? store.health : 80;
  var rating = (store && typeof store.rating === 'number') ? store.rating : 4.2;
  return health < BRAND_PARAMS.closeSevereHealth || rating < BRAND_PARAMS.closeSevereRating;
}
function brandWatchOf(b, storeId) {
  if (!b.storeWatch || typeof b.storeWatch !== 'object') b.storeWatch = {};
  return b.storeWatch[String(storeId)] || null;
}
function brandStoreReport(brandId) {
  var b = brandById(brandId);
  var rep = { brandId: brandId, total: 0, okCount: 0, rate: null, stores: [], lines: [] };
  if (!b || b.id === 'main') return rep;
  var stores = brandStores(b.id);
  rep.total = stores.length;
  stores.forEach(function (st) {
    var ok = brandStoreOk(st);
    if (ok) rep.okCount++;
    var w = brandWatchOf(b, st.id);
    var badDays = ok ? 0 : (w && typeof w.badDays === 'number' && w.badDays > 0 ? w.badDays : 1);
    var severe = !ok && brandStoreSevere(st);
    var rectifying = !!(w && w.rectify && typeof w.rectify.dueDay === 'number');
    rep.stores.push({
      storeId: st.id, name: st.name, city: st.city, zone: st.zone,
      health: (typeof st.health === 'number') ? st.health : 80,
      rating: (typeof st.rating === 'number') ? st.rating : 4.2,
      revenue: st.revenue || 0, profit: (typeof st.profit === 'number') ? st.profit : null,
      staff: st.staff || 0, ok: ok, badDays: badDays, severe: severe,
      rectifying: rectifying, rectifyDueDay: rectifying ? w.rectify.dueDay : null,
      rectifyCount: (w && w.rectifyCount) || 0,
      longBad: !ok && (badDays >= BRAND_PARAMS.closeBadDays || severe),
    });
  });
  rep.rate = rep.total ? Math.round(rep.okCount / rep.total * 100) : null;
  if (rep.total) rep.lines.push('已开的 ' + rep.total + ' 家店里达标 ' + rep.okCount + ' 家（' + rep.rate + '%，健康到 ' + BRAND_PARAMS.copyMinHealth + '、评分到 ' + BRAND_PARAMS.copyMinRating.toFixed(1) + '、不亏损算达标）。');
  rep.stores.forEach(function (r) {
    if (r.ok) return;
    rep.lines.push(r.name + '没达标：健康 ' + r.health + '、评分 ' + r.rating + (r.profit != null && r.profit < 0 ? '、还在亏损' : '')
      + (r.rectifying ? '，正在整改，到 ' + brandDateText(r.rectifyDueDay) + ' 见分晓。'
        : r.severe ? '，已经很差了，不用再等。'
        : r.longBad ? '，已经连续 ' + r.badDays + ' 天没达标。'
        : '，连续 ' + r.badDays + ' 天没达标，满 ' + BRAND_PARAMS.closeBadDays + ' 天还这样就能关店回炉。'));
  });
  return rep;
}
/* 日推进：整改到期落改善、连续不达标天数累计。同一天重复推进不重记。 */
function brandStoreDayTick(b, day) {
  if (!b || b.id === 'main' || b.stage === 'closed' || b.stage === 'shelved') return;
  if (!b.storeWatch || typeof b.storeWatch !== 'object') b.storeWatch = {};
  brandStores(b.id).forEach(function (st) {
    var key = String(st.id);
    var w = b.storeWatch[key];
    if (!w) { w = { badDays: 0, lastDay: null, rectify: null, rectifyCount: 0 }; b.storeWatch[key] = w; }
    if (w.rectify && day >= w.rectify.dueDay) {
      var gainH = w.rectify.gainHealth, gainR = w.rectify.gainRating;
      var newHealth = brandClamp(Math.round(((typeof st.health === 'number') ? st.health : 80) + gainH), 0, 95);
      try {
        if (GAME && GAME.mut && GAME.mut.stores && GAME.mut.stores.setHealth) GAME.mut.stores.setHealth(st.id, newHealth);
        else st.health = newHealth;
      } catch (e) { st.health = newHealth; }
      st.rating = Math.min(4.8, +(((typeof st.rating === 'number') ? st.rating : 4.2) + gainR).toFixed(1));
      var doneSeq = w.rectify.seq;
      w.rectify = null;
      brandFeed('「' + b.name + '」' + st.name + '整改完了：健康回到 ' + st.health + '、评分 ' + st.rating + (brandStoreOk(st) ? '，达标了，接着好好开。' : '，还是没达标，老板得再拿主意。'));
      w.lastRectifyDoneDay = day; w.lastRectifySeq = doneSeq;
    }
    if (w.lastDay == null) {
      w.badDays = brandStoreOk(st) ? 0 : 1;
      w.lastDay = day;
    } else if (day > w.lastDay) {
      if (brandStoreOk(st)) w.badDays = 0;
      else w.badDays = (w.badDays || 0) + (day - w.lastDay);
      w.lastDay = day;
    }
  });
}
/* 关店处置金额清洗（v2.85 A8）：人数钳到 0–200 取整、月租封顶
 * ¥200,000——负人数不能把安置费变负数抵掉违约金，天文数字也
 * 不能把处置费撑爆；正常门店人数/月租远在界内，开局零变化。 */
function _brandStaffCapped(store) {
  var n = (store && typeof store.staff === 'number' && isFinite(store.staff)) ? store.staff : 0;
  return Math.max(0, Math.min(200, Math.floor(n)));
}
function brandStoreRentMonthly(store) {
  var rent = null;
  if (store && typeof store.rentMonthly === 'number' && isFinite(store.rentMonthly) && store.rentMonthly > 0) rent = store.rentMonthly;
  else if (store && typeof store.area === 'number' && isFinite(store.area) && store.area > 0) rent = store.area * BRAND_PARAMS.rentPerSqm;
  else rent = 120 * BRAND_PARAMS.rentPerSqm;
  return Math.min(200000, rent);
}
/* 关店预检（纯读）：能不能关、要花多少、员工去哪，都给数。 */
function brandClosePreview(brandId, storeId) {
  var b = brandById(brandId);
  var pv = { ok: false, reasons: [] };
  if (!b || b.id === 'main') { pv.reasons.push('没找到这个牌子。'); return pv; }
  var stores = brandStores(b.id);
  var store = null;
  stores.forEach(function (x) { if (String(x.id) === String(storeId)) store = x; });
  if (!store) { pv.reasons.push('这家店不在这个牌子名下，关不了。'); return pv; }
  pv.store = store; pv.storeCount = stores.length;
  var row = null;
  brandStoreReport(brandId).stores.forEach(function (r) { if (String(r.storeId) === String(storeId)) row = r; });
  pv.row = row;
  if (b.stage === 'closed' || b.stage === 'shelved') pv.reasons.push('这个牌子已经收起来了。');
  if (b.stage === 'watch' || !brandHeadActive(b)) pv.reasons.push('负责人还没到任，关店是大事，等负责人定下来再拍板。');
  if (b.frozen) pv.reasons.push('这个牌子的钱先停住了，等评审结论再关店。');
  if (stores.length < 2) pv.reasons.push('这是这个牌子唯一一家店，关了牌子就没店了；真不行先整改再战。');
  if (row && row.ok) pv.reasons.push(store.name + '现在是达标的，关达标的店不划算。');
  if (row && !row.ok && !row.longBad) pv.reasons.push(store.name + '连续 ' + row.badDays + ' 天没达标，还没满 ' + BRAND_PARAMS.closeBadDays + ' 天，先整改或再看几天。');
  if (row && row.rectifying) pv.reasons.push(store.name + '正在整改，到 ' + brandDateText(row.rectifyDueDay) + ' 见分晓，先等结果。');
  var rent = brandStoreRentMonthly(store);
  pv.rentMonthly = rent;
  pv.penalty = rent * BRAND_PARAMS.closePenaltyMonths;
  pv.staff = _brandStaffCapped(store);
  pv.severance = pv.staff * BRAND_PARAMS.closeSeverWage;
  var ageDays = (typeof store.openDay === 'number') ? Math.max(0, brandDay() - store.openDay)
    : (typeof b.bornDay === 'number' ? Math.max(0, brandDay() - b.bornDay) : 365);
  var factor = Math.max(0.3, 1 - Math.floor(ageDays / 365) * 0.25);
  pv.recovery = Math.round(BRAND_PARAMS.closeRecoveryBase * factor / 100) * 100;
  pv.gross = pv.penalty + pv.severance;
  pv.netCost = pv.gross - pv.recovery;
  pv.transferred = Math.ceil(pv.staff / 2);
  pv.released = pv.staff - pv.transferred;
  var available = brandBudgetView(b).available;
  pv.available = available;
  pv.fromBrandAccount = Math.min(pv.gross, available);
  pv.fromCash = pv.gross - pv.fromBrandAccount;
  pv.shortfall = Math.max(0, pv.fromCash - brandCash());
  if (pv.shortfall > 0) pv.reasons.push('关这家店要先付 ' + brandMoney(pv.gross) + '，这个牌子的账上还能花 ' + brandMoney(available) + '、集团现金 ' + brandMoney(brandCash()) + '，还差 ' + brandMoney(pv.shortfall) + '，等账上有钱再关。');
  pv.lines = pv.fromCash > 0
    ? ['关这家店要从集团现金补 ' + brandMoney(pv.fromCash) + '，这笔要是满了大事线要先上会定下来（老板退居二线时要他亲手拍板），近 30 天同类投入加起来满线也一样，定不下来一分不动。']
    : [];
  pv.ok = pv.reasons.length === 0;
  return pv;
}
/* closeStore(brandId, storeId)：关差店回炉。预检不过零副作用；
 * 钱品牌账先出、差额现金补并记批额到账，设备回收进品牌账；
 * 员工一半转同牌子其他店、其余协商解除；门店真实退出经营。 */
function brandCloseStore(brandId, storeId, opts) {
  opts = opts || {};
  var pv = brandClosePreview(brandId, storeId);
  if (!pv.ok) return { ok: false, reason: pv.reasons.join(''), preview: pv };
  var b = brandById(brandId);
  var store = pv.store;
  var day = brandDay();
  /* 关差店补款过大事门（v2.82）：只按集团现金补的那份，
   * 被拦店不关、钱不动。 */
  var _fgClose = _brandGateCash(opts, pv.fromCash, '关「' + b.name + '」' + store.name + '补款这笔钱');
  if (_fgClose) { _fgClose.preview = pv; return _fgClose; }
  if (pv.fromCash > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(pv.fromCash, '「' + b.name + '」关店处置补款'); } catch (e) { paid = false; }
    if (!paid) { _brandGateRollback(opts, pv.fromCash); return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。', preview: pv }; }
    _brandGateCommit(opts, pv.fromCash);
    b.budget.approved += pv.fromCash;
    b.budget.funded += pv.fromCash;
    brandLedgerPush(b, { type: '关店补款到账', amount: pv.fromCash, fromCash: pv.fromCash, why: '集团现金补给「' + b.name + '」关店处置' });
  }
  var brandLeft = pv.fromBrandAccount;
  [{ type: '关店违约金', amount: pv.penalty, why: store.name + '提前解约违约金（月租 ' + brandMoney(pv.rentMonthly) + ' × ' + BRAND_PARAMS.closePenaltyMonths + ' 个月，押金不退）' },
   { type: '关店员工安置', amount: pv.severance, why: store.name + pv.staff + ' 名员工安置（' + pv.transferred + ' 人转同牌子其他店、' + pv.released + ' 人协商解除）' }].forEach(function (ln) {
    var fb = Math.min(ln.amount, brandLeft);
    brandLeft -= fb;
    b.budget.spent += ln.amount;
    brandLedgerPush(b, { type: ln.type, amount: ln.amount, fromBrandAccount: fb, fromCash: ln.amount - fb, why: ln.why });
  });
  b.budget.spent -= pv.recovery;
  brandLedgerPush(b, { type: '关店设备回收', amount: -pv.recovery, why: store.name + '设备回收进这个牌子的账' });
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved, b.budget.spent);
  brandFreezeCheck(b);
  /* 员工去向：岗位个体一半转同牌子其他店，其余协商解除 */
  var others = brandStores(b.id).filter(function (x) { return String(x.id) !== String(store.id); });
  var transferred = 0, released = 0;
  try {
    var emp3 = GAME && GAME.state && GAME.state.sim2 && GAME.state.sim2.emp3;
    var staffList = (emp3 && emp3.staff && Array.isArray(emp3.staff[store.id])) ? emp3.staff[store.id] : null;
    if (staffList && others.length) {
      staffList.forEach(function (e, i) {
        if (i % 2 === 0) {
          var dest = others[transferred % others.length];
          if (!Array.isArray(emp3.staff[dest.id])) emp3.staff[dest.id] = [];
          emp3.staff[dest.id].push(e);
          dest.staff = Math.max(0, dest.staff || 0) + 1;
          transferred++;
        } else released++;
      });
      delete emp3.staff[store.id];
    }
  } catch (e) {}
  if (!transferred && !released) {
    transferred = pv.transferred; released = pv.released;
    if (others.length) others[0].staff = Math.max(0, others[0].staff || 0) + transferred;
  }
  try {
    var emps = brandEmpList();
    var seen = 0;
    emps.forEach(function (e) {
      if (e && e.storeId != null && String(e.storeId) === String(store.id)) {
        seen++;
        if (seen % 2 === 1 && others.length) e.storeId = others[0].id;
        else e.status = '离职';
      }
    });
  } catch (e) {}
  /* 门店真实退出：名单、总数、广州数、按城数一起减 */
  try {
    var list = GAME.state.stores.list;
    for (var i = list.length - 1; i >= 0; i--) if (String(list[i].id) === String(store.id)) list.splice(i, 1);
    GAME.state.stores.total = Math.max(0, (GAME.state.stores.total || 0) - 1);
    if (store.city === '广州') GAME.state.stores.gz = Math.max(0, (GAME.state.stores.gz || 0) - 1);
    else if (GAME.state.stores.byCity && GAME.state.stores.byCity[store.city]) GAME.state.stores.byCity[store.city]--;
  } catch (e) {}
  b.storeIds = (b.storeIds || []).filter(function (id) { return String(id) !== String(store.id); });
  brandCopyRecords(b).forEach(function (r) {
    if (r && String(r.storeId) === String(store.id)) { r.closedDay = day; r.closeNetCost = pv.netCost; }
  });
  if (b.firstStore && String(b.firstStore.storeId) === String(store.id)) {
    b.firstStore.status = '已关店'; b.firstStore.closedDay = day;
  }
  if (b.storeWatch) delete b.storeWatch[String(store.id)];
  if (!Array.isArray(b.closedStores)) b.closedStores = [];
  var rec = {
    storeId: store.id, name: store.name, city: store.city, zone: store.zone, closedDay: day,
    penalty: pv.penalty, severance: pv.severance, recovery: pv.recovery, netCost: pv.netCost,
    fromBrandAccount: pv.fromBrandAccount, fromCash: pv.fromCash,
    transferred: transferred, released: released,
  };
  b.closedStores.push(rec);
  var count = brandStores(b.id).length;
  if (count === 0) { b.stage = 'shelved'; b.tmStatus = 'shelved'; }
  else if (count >= BRAND_PARAMS.copyScaleStores) b.stage = 'scale';
  else if (count >= 2) b.stage = 'replicate';
  else b.stage = (b.source === 'acquired') ? 'replicate' : (b.firstStore && b.firstStore.status === '已开业' ? 'first' : 'replicate');
  try {
    var cust = GAME && GAME.state && GAME.state.customers;
    if (cust) { if (cust.mix) delete cust.mix[store.id]; if (cust.rep) delete cust.rep[store.id]; }
  } catch (e) {}
  /* 关店孤儿清理（v2.24 集成巡检）：外卖店面还挂着「营业中」会继续算曝光、
   * 配送自营骑手只跑本店会无店可跑、在途单没人做。店面下线、骑手转同
   * 牌子其他店（没有就进全市池）、配送范围撤下、在途单全额退款取消
   * （借配送取消的 refused 口径：退款+台账+释放骑手一次到位）。
   * 中央厨房路线每日按在营门店重生成，自愈，不在此处理。 */
  try {
    var plats = GAME && GAME.state && GAME.state.platforms;
    if (plats && Array.isArray(plats.storefronts)) plats.storefronts.forEach(function (f) {
      if (f && String(f.storeId) === String(store.id) && f.status === '营业中') { f.status = '已关店'; f.closedDay = day; }
    });
  } catch (e) {}
  try {
    var deliv = GAME && GAME.state && GAME.state.delivery;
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
  brandBump();
  brandFeed('「' + b.name + '」' + store.name + '关店回炉了：赔了违约金 ' + brandMoney(pv.penalty) + '、员工安置 ' + brandMoney(pv.severance)
    + '，设备回收 ' + brandMoney(pv.recovery) + '，' + transferred + ' 名员工转到同牌子其他店、' + released + ' 名协商解除。这个牌子现在 ' + count + ' 家店。');
  return { ok: true, brand: b, closed: rec, storeCount: count, netCost: pv.netCost, preview: pv };
}
/* 整改预检（纯读）：不达标就能整改（不用等满关店天数），达标店不花这钱。 */
function brandRectifyPreview(brandId, storeId) {
  var b = brandById(brandId);
  var pv = { ok: false, reasons: [], days: BRAND_PARAMS.rectifyDays };
  if (!b || b.id === 'main') { pv.reasons.push('没找到这个牌子。'); return pv; }
  var store = null;
  brandStores(b.id).forEach(function (x) { if (String(x.id) === String(storeId)) store = x; });
  if (!store) { pv.reasons.push('这家店不在这个牌子名下，整改不了。'); return pv; }
  pv.store = store;
  var row = null;
  brandStoreReport(brandId).stores.forEach(function (r) { if (String(r.storeId) === String(storeId)) row = r; });
  pv.row = row;
  if (b.stage === 'closed' || b.stage === 'shelved') pv.reasons.push('这个牌子已经收起来了。');
  if (b.stage === 'watch' || !brandHeadActive(b)) pv.reasons.push('负责人还没到任，整改是大事，等负责人定下来再拍板。');
  if (b.frozen) pv.reasons.push('这个牌子的钱先停住了，等评审结论再整改。');
  if (row && row.ok) pv.reasons.push(store.name + '现在是达标的，不用花整改的钱。');
  if (row && row.rectifying) pv.reasons.push(store.name + '正在整改，到 ' + brandDateText(row.rectifyDueDay) + ' 见分晓。');
  var count = row ? row.rectifyCount : 0;
  pv.seq = count + 1;
  if (count >= BRAND_PARAMS.rectifyMax) pv.reasons.push(store.name + '已经整改过 ' + count + ' 回了，再花钱也不见得好，要么关店回炉，要么留着慢慢带。');
  pv.cost = count >= 1 ? BRAND_PARAMS.rectifyCost2 : BRAND_PARAMS.rectifyCost;
  var available = brandBudgetView(b).available;
  pv.available = available;
  pv.fromBrandAccount = Math.min(pv.cost, available);
  pv.fromCash = pv.cost - pv.fromBrandAccount;
  pv.shortfall = Math.max(0, pv.fromCash - brandCash());
  if (pv.shortfall > 0) pv.reasons.push('整改要花 ' + brandMoney(pv.cost) + '，这个牌子的账上还能花 ' + brandMoney(available) + '、集团现金 ' + brandMoney(brandCash()) + '，还差 ' + brandMoney(pv.shortfall) + '。');
  pv.lines = pv.fromCash > 0
    ? ['整改要从集团现金补 ' + brandMoney(pv.fromCash) + '，这笔要是满了大事线要先上会定下来（老板退居二线时要他亲手拍板），近 30 天同类投入加起来满线也一样，定不下来一分不动。']
    : [];
  pv.ok = pv.reasons.length === 0;
  return pv;
}
/* rectifyStore(brandId, storeId)：真花钱、整改期 14 天、到期改善
 * 落点确定性算出（同一家店同一轮永远同一个数），负责人能力强
 * 的多回一点。预检不过零副作用，整改中重复点拒绝。 */
function brandRectifyStore(brandId, storeId, opts) {
  opts = opts || {};
  var pv = brandRectifyPreview(brandId, storeId);
  if (!pv.ok) return { ok: false, reason: pv.reasons.join(''), preview: pv };
  var b = brandById(brandId);
  var store = pv.store;
  var day = brandDay();
  /* 整改补款过大事门（v2.82）：只按集团现金补的那份，
   * 被拦不整改、钱不动。 */
  var _fgRectify = _brandGateCash(opts, pv.fromCash, '整改「' + b.name + '」' + store.name + '补款这笔钱');
  if (_fgRectify) { _fgRectify.preview = pv; return _fgRectify; }
  if (pv.fromCash > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(pv.fromCash, '「' + b.name + '」整改补款'); } catch (e) { paid = false; }
    if (!paid) { _brandGateRollback(opts, pv.fromCash); return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。', preview: pv }; }
    _brandGateCommit(opts, pv.fromCash);
    b.budget.approved += pv.fromCash;
    b.budget.funded += pv.fromCash;
    brandLedgerPush(b, { type: '整改补款到账', amount: pv.fromCash, fromCash: pv.fromCash, why: '集团现金补给「' + b.name + '」整改' });
  }
  b.budget.spent += pv.cost;
  brandLedgerPush(b, { type: '整改再战', amount: pv.cost, fromBrandAccount: pv.fromBrandAccount, fromCash: pv.fromCash, why: store.name + '第 ' + pv.seq + ' 回整改：局部翻新、培训、拉客' });
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved, b.budget.spent);
  brandFreezeCheck(b);
  if (!b.storeWatch || typeof b.storeWatch !== 'object') b.storeWatch = {};
  var key = String(store.id);
  var w = b.storeWatch[key] || { badDays: pv.row ? pv.row.badDays : 1, lastDay: day, rectify: null, rectifyCount: 0 };
  var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
  var ability = (head && typeof head.ability === 'number') ? head.ability : 65;
  var gainHealth = 12 + Math.floor(brandHash01(b.id + '|' + store.id + '|rectify|' + pv.seq) * 7) + (ability >= 75 ? 3 : 0);
  var gainRating = +(0.2 + brandHash01(b.id + '|' + store.id + '|rectifyR|' + pv.seq) * 0.2).toFixed(1);
  w.rectify = { startDay: day, dueDay: day + BRAND_PARAMS.rectifyDays, cost: pv.cost, seq: pv.seq, gainHealth: gainHealth, gainRating: gainRating };
  w.rectifyCount = pv.seq;
  if (w.lastDay == null) w.lastDay = day;
  b.storeWatch[key] = w;
  brandBump();
  brandFeed('「' + b.name + '」' + store.name + '开始整改，花了 ' + brandMoney(pv.cost) + '，' + BRAND_PARAMS.rectifyDays + ' 天后见分晓。');
  return { ok: true, brand: b, store: store, cost: pv.cost, seq: pv.seq, dueDay: w.rectify.dueDay, fromBrandAccount: pv.fromBrandAccount, fromCash: pv.fromCash, preview: pv };
}

/* ================= 批钱与花钱（品牌账真账） ================= */
/* allocateBudget(brandId, amount, stage, opts)：批一笔钱到这个牌子的账上。
 * 默认真扣集团现金；opts.fromApproval=true 时审批执行已经扣过现金，
 * 这里只入账不双扣。预检不过一分不动。 */
/* v2.66 大事拦截扩围：往新牌子批大笔钱满 ¥500,000 是大额投资；退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次整笔拦下、零副作用，
 * 返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再办才放行。没退居二线、没到那条线、
 * 判定口未拼入，一律照旧。 */
function _brandFounderGate(kind, amountYuan, opts, what) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = kind;
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
    }
  }
  if (opts && opts.founderConfirmed) {
    /* 只看不办的核对不记账（v2.85 疑似2），真办才记这一笔 */
    if (!opts.probe) {
      try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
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
  try { g = fn(_kind, _amt, (opts && opts.probe) ? { probe: true } : undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: _kind,
      amountYuan: _amt,
      reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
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
/* 现金补差额过大事门（v2.81 与换定位同口径，v2.82 扩到
 * 首店筹备金/首店开业补款/再开一家补款/关差店补款/整改
 * 补款/营销投入/手动收回授权退保证金）：只按从集团现金
 * 出的那份走 _brandFounderGate('invest')——董事会表决、
 * 退居二线亲手拍板、近 30 天同类聚合一并核；品牌账上已
 * 批到账的钱花时不再过一遍（批的时候已经过过）。被拦
 * 返回拦截结果、放行返回 null；付款失败回滚凭据、付款
 * 成功 commit，拆单也进聚合账、绕不过去。日结/到期退
 * 还/到期自动巡检这类按合同自动走的账不是拍板投入，不
 * 在此门；老板亲手派的手动巡检是拍板投入，走同一道门
 * （v2.83）。 */
function _brandGateCash(opts, fromCash, what) {
  if (!(fromCash > 0)) return null;
  return _brandFounderGate('invest', fromCash, opts, what);
}
function _brandGateRollback(opts, fromCash) {
  if (fromCash > 0 && typeof governanceMajorGateRollback === 'function') {
    try { governanceMajorGateRollback(opts); } catch (e) {}
  }
}
function _brandGateCommit(opts, fromCash) {
  if (fromCash > 0 && typeof governanceMajorGateCommit === 'function') {
    try { governanceMajorGateCommit(opts); } catch (e) {}
  }
}
function brandAllocateBudget(brandId, amount, stage, opts) {
  if (stage && typeof stage === 'object') { opts = stage; stage = null; }
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的钱先停住了，等评审结论再批。' };
  if (b.stage === 'closed' || b.stage === 'shelved') return { ok: false, reason: '「' + b.name + '」已经收起来了，不再批钱。' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { ok: false, reason: '批的金额不对，先填个正数。' };
  var stg = stage || b.stage;
  if (stg === 'watch') stg = b._watchFrom || 'pilot';
  if ((b.stage === 'pilot' || (b.stage === 'watch' && (!b._watchFrom || b._watchFrom === 'pilot'))) && stg !== 'pilot') {
    return { ok: false, reason: '「' + b.name + '」还在档口试点，首店的钱要等评审通过再批。' };
  }
  var cap = BRAND_PARAMS.stageCaps[stg];
  var newCap;
  if (typeof cap === 'number') {
    if (b.budget.approved + amount > cap) {
      return { ok: false, reason: '档口试点最多批 ' + brandMoney(cap) + '，已经批了 ' + brandMoney(b.budget.approved) + '，再批就超了。' };
    }
    newCap = Math.max(b.budget.stageCap || 0, cap);
  } else {
    newCap = Math.max(b.budget.stageCap || 0, b.budget.approved + amount);
  }
  if (!opts.fromApproval) {
    if (brandCash() < amount) return { ok: false, reason: '集团账上现金不够，要批 ' + brandMoney(amount) + '，账上只有 ' + brandMoney(brandCash()) + '。' };
    var _fgAlloc = _brandFounderGate('invest', amount, opts, '往「' + b.name + '」批这笔钱');
    if (_fgAlloc) return _fgAlloc;
    var paid = false;
    try { paid = GAME.mut.money.spend(amount, opts.why || ('批给「' + b.name + '」的钱')); } catch (e) { paid = false; }
    if (!paid) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' }; }
  }
  b.budget.approved += amount;
  b.budget.funded += amount;
  b.budget.stageCap = newCap;
  brandLedgerPush(b, { type: '批钱到账', amount: amount, stage: stg, fromApproval: !!opts.fromApproval, why: opts.why || ('批给「' + b.name + '」的钱') });
  brandBump();
  var view = brandBudgetView(b);
  return { ok: true, brand: b, approved: view.approved, funded: view.funded, available: view.available, stageCap: view.stageCap, fromCash: opts.fromApproval ? 0 : amount };
}
/* spendBudget(brandId, amount, why)：花这个牌子的钱。
 * 先花品牌账上已经到账的，不重复扣集团现金；账上不够的差额
 * 才从集团现金补付。现金不够补差额时一分不动。
 * 花的钱超批的上限一成，钱先停住等评审。 */
function brandSpendBudget(brandId, amount, why, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的钱先停住了，等评审结论再花。' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { ok: false, reason: '金额不对，先填个正数。' };
  var available = brandBudgetView(b).available;
  var fromBrandAccount = Math.min(amount, available);
  var fromCash = amount - fromBrandAccount;
  if (fromCash > 0) {
    var _fgSpend = _brandFounderGate('invest', fromCash, opts, '「' + b.name + '」这笔花费');
    if (_fgSpend) return _fgSpend;
    if (brandCash() < fromCash) {
      if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '这个牌子账上还能花 ' + brandMoney(available) + '，差的 ' + brandMoney(fromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。' };
    }
    var paid = false;
    try { paid = GAME.mut.money.spend(fromCash, why || ('「' + b.name + '」的花费')); } catch (e) { paid = false; }
    if (!paid) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' }; }
    /* 现金补的那份先记批额到账再记花（v2.85 A2，与再开一家/
     * 关差店/整改/付账单同口径），免得补款在品牌账上再扣一遍、
     * 可用额假性亏空。阶段上限不跟着抬：花的钱真超上限一成
     * 照旧停钱等评审，那是给超支留的闸，不能被补款绕掉。 */
    b.budget.approved += fromCash;
    b.budget.funded += fromCash;
    brandLedgerPush(b, { type: '集团补款到账', amount: fromCash, fromCash: fromCash, why: why || ('集团现金补给「' + b.name + '」') });
  }
  b.budget.spent += amount;
  brandLedgerPush(b, { type: opts.type || '花费', amount: amount, fromBrandAccount: fromBrandAccount, fromCash: fromCash, why: why || ('「' + b.name + '」的花费') });
  var frozenNow = brandFreezeCheck(b);
  brandBump();
  return { ok: true, brand: b, spent: b.budget.spent, available: brandBudgetView(b).available, fromBrandAccount: fromBrandAccount, fromCash: fromCash, frozen: frozenNow };
}

/* ================= 并购接纳（组长定案① / §10.1，一期只接纳） ================= */
function brandPLPositive(v) {
  if (typeof v === 'number') return v > 0;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return /盈|赢|正|profit/i.test(v) && !/亏|负|loss/i.test(v);
  if (v && typeof v === 'object') { var n = (v.net != null ? v.net : v.profit); return typeof n === 'number' ? n > 0 : false; }
  return false;
}
/* acceptHandover(h)：h = {brandId, name, kind, positioning, priceIdx, quality,
 * segAffinity, storeIds, storeCount, recentPL, keyPeople, menuKeep, reviewNote, earnoutRef} */
function brandAcceptHandover(h) {
  if (!h || !h.name || !h.kind) return { ok: false, reason: '交接材料不全：品牌名和原业态缺一不可。' };
  if (brandNormName(h.name) === brandNormName(brandMainName())) return { ok: false, reason: '这个招牌跟自家行无疆重名，接进来会把账和店都搅乱，换牌或关店处置吧。' };
  var st = brandState();
  var day = brandDay();
  /* 同名牌子已经在集团手里：新买的店合并进已有牌子，不再立第二个
   * 同名牌子，也不占新的牌子名额（满员时照样能合并）。停牌/收着的
   * 同名牌子借这次接手重新开张，接手观察期从今天算。 */
  var existing = null;
  st.list.forEach(function (b) { if (b && b.id !== 'main' && brandNormName(b.name) === brandNormName(h.name)) existing = b; });
  if (existing) {
    var addCount = (typeof h.storeCount === 'number') ? h.storeCount : (Array.isArray(h.storeIds) ? h.storeIds.length : 0);
    /* 同名新店并进来也按合并口径留定位（v2.78）：新店照这
     * 块招牌眼下的打法卖，但原先那份来客与美誉好处按店数
     * 摊到全部店，不让新店白占足份；等待期照原牌子的算，
     * 接新店不把等待抹掉。先按并入前店数算好再并店。 */
    var _existStance = brandStanceOf(existing);
    var _stanceCalc2 = addCount > 0
      ? brandMergeStanceCalc(existing,
          Math.max(brandStoresRaw(existing).length, (existing.storeIds || []).length),
          { stance: { key: 'steady', sinceDay: null, fromFactor: 1, targetFactor: 1, repDelta: 0, history: [] } },
          addCount, day)
      : null;
    (Array.isArray(h.storeIds) ? h.storeIds : []).forEach(function (sid) {
      if (!existing.storeIds.some(function (x) { return String(x) === String(sid); })) existing.storeIds.push(sid);
      var s0 = brandStoreById(sid);
      if (s0 && !s0.brandId) s0.brandId = existing.id;
    });
    if (!existing.handover) existing.handover = { storeCount: 0, keyPeople: [], reviewNote: null, storeIds: [] };
    existing.handover.storeCount = (existing.handover.storeCount || 0) + addCount;
    existing.handover.storeIds = existing.storeIds.slice();
    (Array.isArray(h.keyPeople) ? h.keyPeople : []).forEach(function (k) {
      existing.handover.keyPeople = existing.handover.keyPeople || [];
      if (existing.handover.keyPeople.indexOf(k) < 0) existing.handover.keyPeople.push(k);
    });
    if (h.reviewNote) existing.handover.reviewNote = existing.handover.reviewNote ? existing.handover.reviewNote + '；' + h.reviewNote : h.reviewNote;
    if (existing.stage === 'closed' || existing.stage === 'shelved') { existing.stage = 'replicate'; existing.bornDay = day; }
    else if (existing.stage === 'replicate' && existing.storeIds.length + addCount >= 5 && brandPLPositive(h.recentPL)) existing.stage = 'scale';
    if (_stanceCalc2) existing.stance = _stanceCalc2.stance;
    brandBump();
    brandFeed('又买下「' + existing.name + '」的 ' + addCount + ' 家店，并进原有牌子一起管，名下共 ' + Math.max(existing.storeIds.length, existing.handover.storeCount) + ' 家。'
      + (_existStance.key !== 'steady'
        ? '新店也照「' + existing.name + '」眼下走的' + _existStance.label + '打法卖，原先那份来客好处摊到全部店上，每家店分到的比原来少一点。'
        : ''));
    return { ok: true, brand: existing, merged: true };
  }
  if (brandActiveCount() >= BRAND_PARAMS.maxBrands) return { ok: false, reason: '集团同时在管的牌子已经满 ' + BRAND_PARAMS.maxBrands + ' 个了，这个牌子先接不进来。' };
  var id = (typeof h.brandId === 'string' && h.brandId && !brandById(h.brandId)) ? h.brandId : null;
  if (!id) { st.seq++; id = 'b' + st.seq; }
  var storeCount = (typeof h.storeCount === 'number') ? h.storeCount : (Array.isArray(h.storeIds) ? h.storeIds.length : 0);
  var stage = (storeCount >= 5 && brandPLPositive(h.recentPL)) ? 'scale' : 'replicate';
  var b = brandNormalize({
    id: id, name: h.name, kind: h.kind, source: 'acquired', stage: stage,
    headEmpId: (Array.isArray(h.keyPeople) && h.keyPeople.length) ? h.keyPeople[0] : null,
    headSinceDay: null, /* keyPeople 是接手店长姓名、不是花名册 id：不算集团负责人到任，定负责人后才有任期（v2.24） */
    bornDay: day, pilot: null, approvalStatus: '已批准', tmStatus: 'registered', tmApplyDay: day, tmDueDays: 0,
    storeIds: Array.isArray(h.storeIds) ? h.storeIds.slice() : [],
    handover: {
      positioning: (h.positioning !== undefined ? h.positioning : null),
      priceIdx: (h.priceIdx !== undefined ? h.priceIdx : null),
      quality: (h.quality !== undefined ? h.quality : null),
      segAffinity: (h.segAffinity !== undefined ? h.segAffinity : null),
      storeIds: Array.isArray(h.storeIds) ? h.storeIds.slice() : [],
      storeCount: storeCount,
      recentPL: (h.recentPL !== undefined ? h.recentPL : null),
      keyPeople: Array.isArray(h.keyPeople) ? h.keyPeople.slice() : [],
      menuKeep: (h.menuKeep !== undefined ? h.menuKeep : null),
      reviewNote: (h.reviewNote !== undefined ? h.reviewNote : null),
      earnoutRef: (h.earnoutRef !== undefined ? h.earnoutRef : null),
      srcBrandId: (h.brandId !== undefined ? h.brandId : null),
    },
  }, day);
  st.list.push(b);
  /* 接手时交接材料里的成色算进美誉度起点（v2.29）：材料说成色
   * 好，客人原先的印象就好；没给成色就按接手店评分补的起点走。 */
  if (typeof h.quality === 'number' && b.asset) {
    b.asset.reputation = brandClamp(Math.round((b.asset.reputation + brandClamp(h.quality, 35, 90)) / 2 * 10) / 10, 0, 100);
    if (b.asset.history.length) b.asset.history[b.asset.history.length - 1].reputation = b.asset.reputation;
  }
  /* 接手的店补上品牌归属（翻牌时没打 brandId 的），之后健康/评分/达标都按这个牌子算 */
  b.storeIds.forEach(function (sid) {
    var s = brandStoreById(sid);
    if (s && !s.brandId) s.brandId = b.id;
  });
  brandBump();
  brandFeed('收购来的「' + b.name + '」正式归集团管，名下 ' + storeCount + ' 家店，照集团的规矩一起管。');
  return { ok: true, brand: b };
}

/* ================= 品牌家底：知名度 / 美誉度（v2.29） =================
 * 每块招牌攒自己的家底：知道的人多不多（知名度）、知道的人
 * 觉得好不好（美誉度），各 0–100。按日积累：门店与城市越多、
 * 营收越大，知名度天花板越高；评分与口碑决定美誉度往哪走；
 * 危机闹起来知名度涨、美誉度掉；差评店拖美誉度；营销投入
 * 攒成一股劲慢慢推知名度。旧档没有家底时按当下门店与评分
 * 补一个起点，不回溯造历史。家底换算成生意影响的读数见
 * brandAssetFactors，再开一家/首店的预计客流已真实乘上。 */
function brandStoresRaw(b) {
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  var ids = (b && Array.isArray(b.storeIds)) ? b.storeIds : [];
  return list.filter(function (s) {
    if (!s) return false;
    if (brandStoreBrandId(s) === b.id) return true;
    return ids.some(function (id) { return String(id) === String(s.id); });
  });
}
function brandPctText(factor) {
  var pct = Math.round((factor - 1) * 1000) / 10;
  if (Math.abs(pct) < 0.05) return '差不多';
  return (pct > 0 ? '多约 ' : '少约 ') + Math.abs(pct) + '%';
}
function brandAssetInputs(b) {
  var stores = brandStoresRaw(b);
  var cities = {}, revenue = 0, ratingSum = 0, healthSum = 0, badStores = 0, repSum = 0, repCount = 0;
  stores.forEach(function (s) {
    if (s.city) cities[s.city] = true;
    revenue += (typeof s.revenue === 'number' ? s.revenue : 0);
    var rating = (typeof s.rating === 'number' ? s.rating : 4.2);
    ratingSum += rating;
    healthSum += (typeof s.health === 'number' ? s.health : 80);
    if (rating < BRAND_PARAMS.assetBadRating) badStores++;
    try {
      if (GAME && GAME.sel && typeof GAME.sel.storeRep === 'function') {
        var r = GAME.sel.storeRep(s);
        if (typeof r === 'number' && r > 0) { repSum += r; repCount++; }
      }
    } catch (e) {}
  });
  var n = stores.length;
  var storeIds = {};
  stores.forEach(function (s) { storeIds[String(s.id)] = true; });
  var crisisLevel = 0, crisisCount = 0;
  try {
    var cases = null;
    if (GAME && GAME.sel && typeof GAME.sel.crisisActive === 'function') cases = GAME.sel.crisisActive();
    if (!Array.isArray(cases) && GAME && GAME.state && GAME.state.crisis && Array.isArray(GAME.state.crisis.active)) {
      cases = GAME.state.crisis.active.filter(function (c) { return c && c.state === '进行中'; });
    }
    (cases || []).forEach(function (c) {
      if (!c) return;
      if (c.brandId === b.id || (c.storeId != null && storeIds[String(c.storeId)])) {
        crisisCount++;
        crisisLevel += (typeof c.level === 'number' ? c.level : 2);
      }
    });
  } catch (e) {}
  var pilotComplaints = 0, pilotOrders = 0;
  if (b.pilot && Array.isArray(b.pilot.samples) && b.pilot.samples.length) {
    b.pilot.samples.slice(-7).forEach(function (s) { pilotComplaints += s.foodComplaints || 0; });
    pilotOrders = b.pilot.samples[b.pilot.samples.length - 1].orders || 0;
  }
  return {
    stores: stores, storeCount: n, cityCount: Object.keys(cities).length,
    revenue: revenue,
    avgRating: n ? ratingSum / n : null,
    avgHealth: n ? healthSum / n : null,
    repRead: repCount ? repSum / repCount : null,
    badStores: badStores, crisisLevel: crisisLevel, crisisCount: crisisCount,
    pilotComplaints: pilotComplaints, pilotOrders: pilotOrders,
  };
}
function brandAssetTargets(b, inp) {
  var P = BRAND_PARAMS;
  var awareTarget;
  if (b.stage === 'closed' || b.stage === 'shelved') {
    awareTarget = 10;
  } else if (inp.storeCount > 0) {
    awareTarget = P.assetAwareBase
      + P.assetAwareStores * (1 - Math.exp(-inp.storeCount / 5))
      + Math.min(P.assetAwareCityCap, inp.cityCount * P.assetAwareCity)
      + Math.min(P.assetAwareRevenueCap, inp.revenue / 4000)
      + (b.source === 'acquired' ? P.assetAwareAcquired : 0);
  } else if (b.pilot) {
    awareTarget = P.assetAwarePilot + Math.min(6, inp.pilotOrders / 20);
  } else {
    awareTarget = 14;
  }
  var repTarget;
  if (b.stage === 'closed' || b.stage === 'shelved') {
    repTarget = 40;
  } else if (inp.storeCount > 0) {
    var byRating = 30 + ((inp.avgRating || 4.2) - 3.2) * 38;
    repTarget = (inp.repRead != null) ? (byRating + inp.repRead) / 2 : byRating;
    repTarget += ((inp.avgHealth || 80) - 80) * 0.15;
    /* v2.76 定位的打法进美誉走向：亲民走量出餐赶、满意程度
     * 慢慢往下掉；品质升级评分撑得起则慢慢涨、撑不起掉得
     * 更快（拍板时按各店真实评分定下这一项，之后仍由家底
     * 一处换算成来客，不另起一笔）。照旧为 0。 */
    repTarget += brandStanceOf(b).repDelta;
  } else if (b.pilot) {
    repTarget = 56 - inp.pilotComplaints * 4;
  } else {
    repTarget = 55;
  }
  return {
    awareTarget: brandClamp(awareTarget, 5, 95),
    repTarget: brandClamp(repTarget, 20, 95),
  };
}
function brandAssetSeed(b, day) {
  var inp = brandAssetInputs(b);
  var t = brandAssetTargets(b, inp);
  var awareness;
  if (b.id === 'main') awareness = 62 + Math.min(10, inp.storeCount);
  else if (b.source === 'acquired') awareness = Math.min(58, 34 + inp.storeCount * 4);
  else if (inp.storeCount > 0) awareness = Math.min(60, 24 + inp.storeCount * 5);
  else awareness = 14;
  if (b.stage === 'closed' || b.stage === 'shelved') awareness = Math.min(awareness, 20);
  /* 起点贴着当下近况：知名度取种子与天花板的中间，美誉度取
   * 评分/口碑算出的满意程度，之后按日慢慢挪，不一夜变脸。 */
  awareness = Math.round((awareness + t.awareTarget) / 2 * 10) / 10;
  var reputation = Math.round(t.repTarget * 10) / 10;
  return {
    awareness: brandClamp(awareness, 0, 100),
    reputation: brandClamp(reputation, 0, 100),
    lastDay: day, mktStock: 0, marketingTotal: 0, lastMarketingDay: null,
    history: [{ day: day, awareness: brandClamp(awareness, 0, 100), reputation: brandClamp(reputation, 0, 100) }],
  };
}
function brandAssetEnsure(b, day) {
  if (!b) return null;
  if (typeof day !== 'number') day = brandDay();
  if (!b.asset || typeof b.asset !== 'object' || Array.isArray(b.asset)) {
    b.asset = brandAssetSeed(b, day);
    return b.asset;
  }
  var a = b.asset;
  if (!_brandFin(a.awareness)) a.awareness = brandAssetSeed(b, day).awareness;
  if (!_brandFin(a.reputation)) a.reputation = brandAssetSeed(b, day).reputation;
  a.awareness = brandClamp(a.awareness, 0, 100);
  a.reputation = brandClamp(a.reputation, 0, 100);
  if (!_brandFin(a.lastDay)) a.lastDay = day;
  if (!_brandFin(a.mktStock) || a.mktStock < 0) a.mktStock = 0;
  a.mktStock = Math.min(BRAND_PARAMS.assetMktStockCap, a.mktStock);
  if (!_brandFin(a.marketingTotal) || a.marketingTotal < 0) a.marketingTotal = 0;
  if (!_brandFin(a.lastMarketingDay)) a.lastMarketingDay = null;
  if (!Array.isArray(a.history)) a.history = [];
  a.history = a.history.filter(function (h) {
    return h && _brandFin(h.day) && _brandFin(h.awareness) && _brandFin(h.reputation);
  });
  if (!a.history.length) {
    a.history = [{ day: a.lastDay, awareness: a.awareness, reputation: a.reputation }];
  }
  return a;
}
function brandAssetEvolveDay(b, day, inp) {
  var P = BRAND_PARAMS;
  var a = b.asset;
  var t = brandAssetTargets(b, inp);
  var aware = a.awareness + (t.awareTarget - a.awareness) * P.assetAwareRate;
  aware += Math.min(0.9, a.mktStock * P.assetMktAwareGain) * (1 - a.awareness / 140);
  aware += Math.min(0.5, inp.crisisLevel * P.assetCrisisAwarePerLevel);
  var rep = a.reputation + (t.repTarget - a.reputation) * P.assetRepRate;
  rep -= Math.min(1.2, inp.crisisLevel * P.assetCrisisRepPerLevel);
  rep -= Math.min(0.3, inp.badStores * P.assetBadStoreRep);
  if (inp.avgRating != null && inp.avgRating >= 4.2) {
    rep += Math.min(0.15, a.mktStock * P.assetMktRepGain);
  }
  a.awareness = Math.round(brandClamp(aware, 0, 100) * 100) / 100;
  a.reputation = Math.round(brandClamp(rep, 0, 100) * 100) / 100;
  a.mktStock = Math.round(a.mktStock * P.assetMktDecay * 1000) / 1000;
  if (a.mktStock < 0.01) a.mktStock = 0;
  a.lastDay = day;
  a.history.push({ day: day, awareness: a.awareness, reputation: a.reputation });
  if (a.history.length > P.assetHistoryCap) a.history.splice(0, a.history.length - P.assetHistoryCap);
}
/* 按日积累：同一天重复推进不重算；一次快进很多天按当下近况
 * 逐日补算（与各店达标天数同口径），补算封顶防快进过大卡顿。 */
function brandAssetTick(b, day) {
  brandAssetEnsure(b, day);
  var a = b.asset;
  if (typeof day !== 'number' || day <= a.lastDay) return a;
  var inp = brandAssetInputs(b);
  var from = Math.max(a.lastDay + 1, day - BRAND_PARAMS.assetCatchupCap + 1);
  for (var d = from; d <= day; d++) brandAssetEvolveDay(b, d, inp);
  a.lastDay = day;
  return a;
}
function brandAssetScore(b) {
  var a = brandAssetEnsure(b, brandDay());
  return Math.round((a.awareness * 0.45 + a.reputation * 0.55) * 10) / 10;
}
function brandAssetView(brandId) {
  var b = brandById(brandId);
  if (!b) return null;
  var a = brandAssetEnsure(b, brandDay());
  var inp = brandAssetInputs(b);
  var score = brandAssetScore(b);
  var weekAgo = null;
  a.history.forEach(function (h) { if (h.day <= brandDay() - 7) weekAgo = h; });
  var label = score >= 75 ? '家喻户晓' : score >= 62 ? '小有名气' : score >= 50 ? '有人认得' : score >= 38 ? '刚露脸' : '还没什么人知道';
  var lines = [
    '「' + b.name + '」知名度 ' + Math.round(a.awareness) + '、美誉度 ' + Math.round(a.reputation) + '（' + label + '），'
      + inp.storeCount + ' 家店' + (inp.cityCount ? '、在 ' + inp.cityCount + ' 座城市' : '') + '。',
  ];
  if (weekAgo) {
    var da = Math.round((a.awareness - weekAgo.awareness) * 10) / 10;
    var dr = Math.round((a.reputation - weekAgo.reputation) * 10) / 10;
    lines.push('近一周知名度' + (da >= 0 ? '涨了 ' : '跌了 ') + Math.abs(da) + '、美誉度' + (dr >= 0 ? '涨了 ' : '跌了 ') + Math.abs(dr) + '。');
  }
  if (inp.crisisCount) lines.push('眼下有 ' + inp.crisisCount + ' 件事闹着，知道这个牌子的人多了，可美誉度天天往下掉，先把事平了。');
  if (inp.badStores) lines.push('有 ' + inp.badStores + ' 家店评分不到 ' + BRAND_PARAMS.assetBadRating + '，差评拖着美誉度。');
  if (a.mktStock > 0) lines.push('最近投的营销还在使劲，知名度还会接着涨几天。');
  return {
    brandId: b.id, name: b.name, awareness: a.awareness, reputation: a.reputation,
    score: score, label: label, storeCount: inp.storeCount, cityCount: inp.cityCount,
    revenue: inp.revenue, avgRating: inp.avgRating, crisisCount: inp.crisisCount,
    badStores: inp.badStores, mktStock: a.mktStock, marketingTotal: a.marketingTotal,
    history: a.history.slice(), lines: lines,
  };
}
/* 家底换算成生意影响（只读）：再开一家客流、加盟吸引、日常
 * 来客、成交、会员复购、组合净影响都在这里查；选址预计客流
 * 用 copyFactor × 复购 × 点位城市组合影响，不与组合净影响叠加。 */
function brandAssetFactors(brandId) {
  var b = brandById(brandId);
  var P = BRAND_PARAMS;
  if (!b) {
    return { brandId: brandId, awareness: P.assetNeutral, reputation: P.assetNeutral, score: P.assetNeutral,
      copyFactor: 1, franchiseFactor: 1, trafficFactor: 1, conversionFactor: 1,
      repurchaseFactor: 1, portfolioFactor: 1, combinedFlowFactor: 1,
      stanceKey: 'steady', stanceLabel: '照旧', stanceFactor: 1, dailyFlowFactor: 1, lines: [] };
  }
  var a = brandAssetEnsure(b, brandDay());
  var score = brandAssetScore(b);
  var d = score - P.assetNeutral;
  var copyFactor = brandClamp(1 + d * P.assetCopySlope, P.assetCopyMin, P.assetCopyMax);
  var franchiseFactor = brandClamp(1 + d * P.assetFranchiseSlope, P.assetFranchiseMin, P.assetFranchiseMax);
  var trafficFactor = brandClamp(1 + d * P.assetTrafficSlope, P.assetTrafficMin, P.assetTrafficMax);
  var conversionFactor = brandClamp(
    1 + (a.reputation - P.assetNeutral) * P.assetConvRepSlope + (a.awareness - P.assetNeutral) * P.assetConvAwareSlope,
    P.assetConvMin, P.assetConvMax);
  var repurchaseFactor = brandMemberRepurchaseFactor(b.id);
  var portfolioFactor = brandPortfolioFactor(b.id);
  var lines = [
    '再开一家店，开业客流预计比寻常' + brandPctText(copyFactor) + '。',
    '想加盟的人对这个牌子的兴趣比寻常' + brandPctText(franchiseFactor) + '。',
    '日常来客比寻常' + brandPctText(trafficFactor) + '，进店的人掏钱的意愿比寻常' + brandPctText(conversionFactor) + '。',
  ];
  if (repurchaseFactor > 1) lines.push('会员互通让老客人多回来约 ' + Math.round((repurchaseFactor - 1) * 1000) / 10 + '%，');
  if (Math.abs(portfolioFactor - 1) >= 0.0005) lines.push('几个牌子摆在一起互相影响，这个牌子来客比寻常' + brandPctText(portfolioFactor) + '。');
  /* v2.76 定位的来客一项：与家底来客相乘、整体封顶，只在
   * 每日来客这一处算，营收随来客进门店日结、不另记一笔。 */
  var stance = brandStanceOf(b);
  var stanceFactor = brandStanceFactor(b, brandDay());
  var dailyFlowFactor = Math.round(brandClamp(trafficFactor * stanceFactor,
    P.stanceDailyMin, P.stanceDailyMax) * 10000) / 10000;
  if (stance.key !== 'steady' || Math.abs(stanceFactor - 1) >= 0.0005) {
    lines.push('眼下走' + stance.label + '，日常来客比寻常' + brandPctText(dailyFlowFactor) + '。');
  }
  return {
    brandId: b.id, name: b.name, awareness: a.awareness, reputation: a.reputation, score: score,
    copyFactor: Math.round(copyFactor * 10000) / 10000,
    franchiseFactor: Math.round(franchiseFactor * 10000) / 10000,
    trafficFactor: Math.round(trafficFactor * 10000) / 10000,
    conversionFactor: Math.round(conversionFactor * 10000) / 10000,
    repurchaseFactor: repurchaseFactor, portfolioFactor: portfolioFactor,
    /* v2.30：每日客流乘家底来客这一项；v2.76 再乘定位打法的
     * 来客一项、整体封顶（照旧时与 v2.30 一模一样）。会员互通
     * 多回来的客人那截增量只在互通日结里入账一次，日常客流
     * 不再乘 repurchaseFactor，免得同一截客人算两遍。combinedFlowFactor
     * 仍是选址预计口径（开业客流×复购×组合），只是预计、不入账。 */
    stanceKey: stance.key, stanceLabel: stance.label,
    stanceFactor: stanceFactor,
    dailyFlowFactor: dailyFlowFactor,
    memberIncrementInDaily: false,
    combinedFlowFactor: Math.round(copyFactor * repurchaseFactor * portfolioFactor * 10000) / 10000,
    lines: lines,
  };
}
/* ================= 家底进每日客流（v2.30） =================
 * 店里每天来多少客人，乘上这块招牌的家底来客一项：家底厚
 * （知名度/美誉度高）来客多一些，家底薄来客少一些，中性
 * 55 分不多不少，钳在 0.90–1.12，免得名气压过门店本身。
 * 对账口径（同一增量只计一次）：
 *   · 家底来客增量 → 进每日客流（sim 预计客流与顾客需求基数
 *     两条互斥路径各乘一次，见 sim.js / customer/cust2.js 钩子）；
 *   · 会员互通多回来的客人增量 → 只在互通日结入账
 *     （incrementalRevenue 真进现金、食材钱真出），每日客流
 *     不乘复购一项；
 *   · 几个牌子摆在一起的组合影响与再开一家预计 → 只作选址
 *     预计，不进每日客流、不入账。
 * 本函数在客流热路径上被逐店逐切片调用，只读已持久化的
 * 品牌家底现算，不跑组合报表、不做全量补齐；品牌域还没
 * 建起来或牌子已收起来时返回 1，客流照旧。 */
function brandDailyFlowBrandOf(storeOrBrandId) {
  var list = null;
  try { list = (GAME && GAME.state && GAME.state.brands && GAME.state.brands.list) || null; } catch (e) { list = null; }
  if (!Array.isArray(list) || !list.length) return null;
  var i, b;
  if (typeof storeOrBrandId === 'string') {
    for (i = 0; i < list.length; i++) if (list[i] && list[i].id === storeOrBrandId) return list[i];
    return null;
  }
  var store = storeOrBrandId;
  if (store && store.brandId) {
    for (i = 0; i < list.length; i++) if (list[i] && list[i].id === store.brandId) return list[i];
    return null;
  }
  if (store && store.id != null) {
    /* 收购接手的店翻牌时没打 brandId，按接纳清单 storeIds 归属 */
    for (i = 0; i < list.length; i++) {
      b = list[i];
      if (b && Array.isArray(b.storeIds) && b.storeIds.some(function (id) { return String(id) === String(store.id); })) return b;
    }
  }
  for (i = 0; i < list.length; i++) if (list[i] && list[i].id === BRAND_PARAMS.mainBrandId) return list[i];
  return null;
}
function brandDailyFlowFactor(storeOrBrandId) {
  var b = brandDailyFlowBrandOf(storeOrBrandId);
  if (!b || b.stage === 'closed' || b.stage === 'shelved') return 1;
  var a = brandAssetEnsure(b, brandDay());
  if (!a) return 1;
  var score = Math.round((a.awareness * 0.45 + a.reputation * 0.55) * 10) / 10;
  var f = brandClamp(1 + (score - BRAND_PARAMS.assetNeutral) * BRAND_PARAMS.assetTrafficSlope,
    BRAND_PARAMS.assetTrafficMin, BRAND_PARAMS.assetTrafficMax);
  /* v2.76 定位打法的来客一项只在这里与家底相乘、整体封顶：
   * sim 预计客流与顾客需求两条互斥路径都读这一个数，营收
   * 随来客进门店既有日结，本文件不另记一笔，防双计。照旧
   * 时这一项为 1，与改版前一模一样。 */
  f = brandClamp(f * brandStanceFactor(b, brandDay()),
    BRAND_PARAMS.stanceDailyMin, BRAND_PARAMS.stanceDailyMax);
  return isFinite(f) ? Math.round(f * 10000) / 10000 : 1;
}
/* 每日客流拆开看（只读）：家底、会员互通、组合各占多少，
 * 哪一截进了日常来客、哪一截在互通账里结，写明不含糊。 */
function brandDailyFlowBreakdown(storeOrBrandId) {
  var b = brandDailyFlowBrandOf(storeOrBrandId);
  if (!b) {
    return { brandId: null, name: '', assetFactor: 1, dailyFlowFactor: 1, stanceFactor: 1,
      memberRepurchaseFactor: 1, portfolioFactor: 1, memberIncrementInDaily: false,
      lines: ['这家店还没挂上牌子，日常来客照寻常。'] };
  }
  var f = brandAssetFactors(b.id);
  var lines = ['「' + b.name + '」家底让店里日常来客比寻常' + brandPctText(f.trafficFactor) + '。'];
  if (f.stanceKey !== 'steady' || Math.abs(f.stanceFactor - 1) >= 0.0005) {
    lines.push('眼下走' + f.stanceLabel + '，日常来客比寻常' + brandPctText(f.dailyFlowFactor) + '。');
  } else {
    lines.push('打法照旧，日常来客比寻常' + brandPctText(f.dailyFlowFactor) + '。');
  }
  if (f.repurchaseFactor > 1) {
    lines.push('会员互通让老客人多回来约 ' + Math.round((f.repurchaseFactor - 1) * 1000) / 10
      + '%，这截只在互通账里结一次，日常来客不重复算。');
  }
  if (Math.abs(f.portfolioFactor - 1) >= 0.0005) {
    lines.push('几个牌子摆在一起互相影响，这个牌子来客比寻常' + brandPctText(f.portfolioFactor) + '。');
  }
  return {
    brandId: b.id, name: b.name,
    assetFactor: f.trafficFactor, dailyFlowFactor: f.dailyFlowFactor,
    stanceKey: f.stanceKey, stanceFactor: f.stanceFactor,
    memberRepurchaseFactor: f.repurchaseFactor, portfolioFactor: f.portfolioFactor,
    memberIncrementInDaily: false, lines: lines,
  };
}
/* 对账断言（只读）：逐项核对同一增量只计一次，任一项对不上
 * ok=false 并写明哪项。供测试与集成自检调用，不改任何状态。 */
function brandFlowReconcile(storeOrBrandId) {
  var bd = brandDailyFlowBreakdown(storeOrBrandId);
  var checks = [];
  function check(name, ok, detail) { checks.push({ name: name, ok: !!ok, detail: detail }); }
  var _expectDaily = Math.round(brandClamp(bd.assetFactor * (bd.stanceFactor || 1),
    BRAND_PARAMS.stanceDailyMin, BRAND_PARAMS.stanceDailyMax) * 10000) / 10000;
  check('每日客流只乘家底与定位两项、整体封顶',
    Math.abs(bd.dailyFlowFactor - _expectDaily) < 0.00015
      && Math.abs(brandDailyFlowFactor(storeOrBrandId) - bd.dailyFlowFactor) < 0.00015
      && bd.dailyFlowFactor >= BRAND_PARAMS.stanceDailyMin
      && bd.dailyFlowFactor <= BRAND_PARAMS.stanceDailyMax,
    '日常来客 ×' + bd.dailyFlowFactor + '，家底来客 ×' + bd.assetFactor
      + '，定位打法 ×' + (bd.stanceFactor || 1));
  check('会员互通增量不进每日客流',
    bd.memberIncrementInDaily === false
      && (bd.memberRepurchaseFactor <= 1
        || bd.dailyFlowFactor < bd.assetFactor * (bd.stanceFactor || 1) * bd.memberRepurchaseFactor - 0.00005
        || bd.dailyFlowFactor >= BRAND_PARAMS.stanceDailyMax - 0.00005),
    '复购 ×' + bd.memberRepurchaseFactor + ' 不乘进日常来客，只在互通日结入账');
  var plan = brandMemberLinkPlan();
  if (plan.effective) {
    check('互通增量只在日结入账一次',
      plan.incrementalRevenue === Math.round(plan.crossRevenue * (plan.repurchaseFactor - 1)),
      '增量营收 ' + brandMoney(plan.incrementalRevenue) + ' = 互通消费 ' + brandMoney(plan.crossRevenue)
        + ' × 多回来约 ' + Math.round((plan.repurchaseFactor - 1) * 1000) / 10 + '%');
  } else {
    check('互通增量只在日结入账一次', true, '会员互通没开起来，没有互通增量入账');
  }
  var seenDays = {}, dupDay = false;
  brandMemberLinkState().ledger.forEach(function (e) {
    if (e.type !== '互通日结') return;
    if (seenDays[e.day]) dupDay = true;
    seenDays[e.day] = true;
  });
  check('同一天互通账只结一次', !dupDay, dupDay ? '有同一天结了两笔互通账' : '互通日账没有同日重复');
  return {
    ok: checks.every(function (c) { return c.ok; }),
    brandId: bd.brandId, dailyFlowFactor: bd.dailyFlowFactor,
    assetFactor: bd.assetFactor, memberRepurchaseFactor: bd.memberRepurchaseFactor,
    checks: checks, lines: bd.lines,
  };
}
/* 投一笔营销：副牌走自己的品牌账（账上先出、差额现金补，与
 * 其他花费同口径，不重复扣），行无疆走集团现金。钱真花掉，
 * 劲头攒进家底，当天先涨一点、之后几天接着涨。 */
function brandInvestMarketing(brandId, amount, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b) return { ok: false, reason: '没找到这个牌子。' };
  if (b.stage === 'closed' || b.stage === 'shelved') return { ok: false, reason: '「' + b.name + '」已经收起来了，不再投营销。' };
  amount = Math.round(+amount || 0);
  if (amount < BRAND_PARAMS.assetMktMin) return { ok: false, reason: '一笔营销最少投 ' + brandMoney(BRAND_PARAMS.assetMktMin) + '，太少了没人看得见。' };
  if (amount > BRAND_PARAMS.assetMktMax) return { ok: false, reason: '一笔营销最多投 ' + brandMoney(BRAND_PARAMS.assetMktMax) + '，再多就分几笔慢慢投。' };
  var paid;
  if (b.id === 'main') {
    if (brandCash() < amount) return { ok: false, reason: '集团账上现金不够，要投 ' + brandMoney(amount) + '，账上只有 ' + brandMoney(brandCash()) + '。' };
    /* 行无疆营销全从集团现金出（v2.82）：过同一道大事门，
     * 一笔笔投也进近 30 天同类聚合，拆小绕不过去。战略组合
     * 品牌方向那笔已随整月总额过过门（opts.preGated，v2.85
     * A1），这里只真扣钱涨声量，不再重复过门双计聚合。 */
    var _fgMkt = opts.preGated ? null
      : _brandGateCash(opts, amount, '给「' + b.name + '」投营销这笔钱');
    if (_fgMkt) return _fgMkt;
    var okCash = false;
    try { okCash = GAME.mut.money.spend(amount, '「' + b.name + '」营销投入'); } catch (e) { okCash = false; }
    if (!okCash) { if (!opts.preGated) _brandGateRollback(opts, amount); return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' }; }
    if (!opts.preGated) _brandGateCommit(opts, amount);
    paid = { ok: true, fromBrandAccount: 0, fromCash: amount };
  } else {
    /* 子品牌差额走 brandSpendBudget 里同一道门，亲手确认
     * 口径透传过去，被拦后确认再投才放行（v2.82 补透传）。 */
    paid = brandSpendBudget(b.id, amount, '「' + b.name + '」营销投入',
      { type: '营销投入', founderConfirmed: !!opts.founderConfirmed });
    if (!paid.ok) return paid;
  }
  var a = brandAssetEnsure(b, brandDay());
  a.mktStock = Math.min(BRAND_PARAMS.assetMktStockCap, a.mktStock + amount / BRAND_PARAMS.assetMktPerYuan);
  a.marketingTotal += amount;
  a.lastMarketingDay = brandDay();
  var bump = Math.min(2.5, amount / 30000) * (1 - a.awareness / 140);
  a.awareness = Math.round(brandClamp(a.awareness + bump, 0, 100) * 100) / 100;
  var lastH = a.history[a.history.length - 1];
  if (lastH && lastH.day === brandDay()) lastH.awareness = a.awareness;
  brandBump();
  brandFeed('给「' + b.name + '」投了 ' + brandMoney(amount) + ' 做营销，接下来几天知道这个牌子的人会多起来。');
  return {
    ok: true, brand: b, amount: amount, fromBrandAccount: paid.fromBrandAccount, fromCash: paid.fromCash,
    awareness: a.awareness, reputation: a.reputation, mktStock: a.mktStock,
    factors: brandAssetFactors(b.id),
  };
}

/* ================= 跨牌子会员互通（v2.29） =================
 * 一张卡几个牌子通用：总开关 + 每牌参加/退出 + 等级互认档位
 * （同级互认 / 到副牌降一档认 / 自定义）+ 积分互通比例。
 * 每日结账：互通消费按会员账的人数等级与折扣算权益成本，
 * 按各牌子营收分摊真付（副牌走品牌账、行无疆走现金）；积分
 * 真核销真发放（会员账接上时）；多回来的客人那截增量营收
 * 真进现金、食材钱真出。互通消费本身只是归属估算不入账，
 * 免得跟门店日结重复。 */
var BRAND_MEMBER_TIERS = ['normal', 'silver', 'gold', 'black'];
var BRAND_MEMBER_TIER_NAMES = { normal: '注册会员', silver: '银卡', gold: '金卡', black: '黑金' };
var BRAND_MEMBER_TIER_MAPS = {
  same: { normal: 'normal', silver: 'silver', gold: 'gold', black: 'black' },
  down1: { normal: 'normal', silver: 'normal', gold: 'silver', black: 'gold' },
};
function brandMemberLinkSeed() {
  return {
    enabled: false, sinceDay: null, tierMapMode: 'same',
    tierMap: { normal: 'normal', silver: 'silver', gold: 'gold', black: 'black' },
    pointsRate: 1, lastDay: -1, ledger: [],
    totals: { crossRevenue: 0, benefitCost: 0, pointsIssued: 0, pointsRedeemed: 0, incrementalRevenue: 0, settleDays: 0 },
  };
}
function brandMemberLinkRepair(ml) {
  var seed = brandMemberLinkSeed();
  if (typeof ml.enabled !== 'boolean') ml.enabled = false;
  if (!_brandFin(ml.sinceDay)) ml.sinceDay = null;
  if (!ml.tierMap || typeof ml.tierMap !== 'object') ml.tierMap = seed.tierMap;
  BRAND_MEMBER_TIERS.forEach(function (t) {
    if (BRAND_MEMBER_TIERS.indexOf(ml.tierMap[t]) < 0) ml.tierMap[t] = t;
  });
  if (!ml.tierMapMode) ml.tierMapMode = 'same';
  if (!_brandFin(ml.pointsRate)) ml.pointsRate = 1;
  ml.pointsRate = brandClamp(ml.pointsRate, BRAND_PARAMS.memberLinkPointsRateMin, BRAND_PARAMS.memberLinkPointsRateMax);
  if (!_brandFin(ml.lastDay)) ml.lastDay = -1;
  if (!Array.isArray(ml.ledger)) ml.ledger = [];
  if (!ml.totals || typeof ml.totals !== 'object') ml.totals = seed.totals;
  ['crossRevenue', 'benefitCost', 'pointsIssued', 'pointsRedeemed', 'incrementalRevenue', 'settleDays'].forEach(function (k) {
    if (!_brandFin(ml.totals[k])) ml.totals[k] = 0;
  });
  return ml;
}
function brandMemberLinkState() { return brandState().memberLink; }
function brandMemberJoinedBrands() {
  return brandState().list.filter(function (b) {
    return b.memberLink && b.memberLink.joined
      && b.stage !== 'closed' && b.stage !== 'shelved'
      && brandStoresRaw(b).length > 0;
  });
}
function brandMemberLinkEffective() {
  var ml = brandMemberLinkState();
  return !!(ml.enabled && brandMemberJoinedBrands().length >= 2);
}
function brandMemberTierDiscounts() {
  var out = { normal: 1, silver: 0.95, gold: 0.92, black: 0.88 };
  try {
    var tiers = GAME && GAME.state && GAME.state.member && GAME.state.member.tiers;
    if (Array.isArray(tiers)) tiers.forEach(function (t) {
      if (t && typeof t.discount === 'number' && out[t.id] !== undefined) out[t.id] = t.discount;
    });
  } catch (e) {}
  return out;
}
function brandMemberTierMix() {
  var byTier = null;
  try {
    if (GAME && GAME.sel && typeof GAME.sel.memberByTier === 'function') byTier = GAME.sel.memberByTier();
  } catch (e) {}
  if (!byTier) {
    try { byTier = (GAME && GAME.state && GAME.state.member) ? GAME.state.member.byTier : null; } catch (e) {}
  }
  if (!byTier) return { mix: { normal: 0.62, silver: 0.24, gold: 0.11, black: 0.03 }, total: 0, fromMemberLedger: false };
  var total = 0;
  BRAND_MEMBER_TIERS.forEach(function (t) { total += (byTier[t] || 0); });
  if (!(total > 0)) return { mix: { normal: 0.62, silver: 0.24, gold: 0.11, black: 0.03 }, total: 0, fromMemberLedger: false };
  var mix = {};
  BRAND_MEMBER_TIERS.forEach(function (t) { mix[t] = (byTier[t] || 0) / total; });
  return { mix: mix, total: total, fromMemberLedger: true };
}
function brandMemberShareOfRevenue() {
  try {
    if (GAME && GAME.sel && typeof GAME.sel.memberFreqGap === 'function') {
      var v = GAME.sel.memberFreqGap();
      if (v && typeof v.salesShare === 'number' && v.salesShare > 0) return v.salesShare;
    }
  } catch (e) {}
  return BRAND_PARAMS.memberLinkShareFallback;
}
function brandMemberPointsOutstanding() {
  try {
    if (GAME && GAME.sel && typeof GAME.sel.pointsLiability === 'function') {
      return Math.floor(GAME.sel.pointsLiability() * 100);
    }
  } catch (e) {}
  try {
    var p = GAME && GAME.state && GAME.state.member && GAME.state.member.points;
    if (p) return Math.max(0, (p.issued || 0) - (p.redeemed || 0) - (p.expired || 0));
  } catch (e) {}
  return null;
}
function brandMemberLinkGenerosity() {
  var ml = brandMemberLinkState();
  if (ml.tierMapMode === 'down1') return BRAND_PARAMS.memberLinkDownTierEffect;
  var diff = 0, n = 0;
  ['silver', 'gold', 'black'].forEach(function (t) {
    diff += BRAND_MEMBER_TIERS.indexOf(ml.tierMap[t]) - BRAND_MEMBER_TIERS.indexOf(t);
    n++;
  });
  return brandClamp(1 + (diff / n) * 0.15, 0.7, 1.15);
}
/* 互通让老客人多回来的程度（只读）：没开互通或这个牌子没
 * 参加就是 1，不多不少。 */
function brandMemberRepurchaseGain(joined) {
  var P = BRAND_PARAMS;
  var gain = Math.min(P.memberLinkRepurchaseCap,
    P.memberLinkRepurchaseBase + P.memberLinkRepurchaseEach * Math.max(0, joined.length - 2));
  var avgRep = 0;
  joined.forEach(function (x) { avgRep += brandAssetEnsure(x, brandDay()).reputation; });
  avgRep /= joined.length;
  gain *= brandClamp(avgRep / 70, 0.6, 1.2) * brandMemberLinkGenerosity();
  return Math.round((1 + gain) * 10000) / 10000;
}
function brandMemberRepurchaseFactor(brandId) {
  var b = brandById(brandId);
  if (!b || !brandMemberLinkEffective()) return 1;
  if (!b.memberLink || !b.memberLink.joined) return 1;
  var joined = brandMemberJoinedBrands();
  if (!joined.some(function (x) { return x.id === b.id; })) return 1;
  return brandMemberRepurchaseGain(joined);
}
/* 互通一天的账先算出来看（纯读不花钱）：确认框与每日结账
 * 共用同一份数，看到多少结多少。 */
function brandMemberLinkPlan() {
  var ml = brandMemberLinkState();
  var joined = brandMemberJoinedBrands();
  var plan = {
    enabled: ml.enabled, effective: brandMemberLinkEffective(),
    joined: joined.map(function (b) { return b.id; }),
    tierMapMode: ml.tierMapMode, tierMap: Object.assign({}, ml.tierMap),
    pointsRate: ml.pointsRate, crossRevenue: 0, benefitCost: 0,
    discountCost: 0, pointsRedeemed: 0, pointsValue: 0, pointsIssued: 0,
    incrementalRevenue: 0, foodCost: 0, repurchaseFactor: 1,
    perBrand: [], lines: [],
  };
  if (!joined.length) { plan.lines.push('还没有牌子参加会员互通。'); return plan; }
  var revenues = joined.map(function (b) { return brandAssetInputs(b).revenue; });
  var totalRevenue = revenues.reduce(function (s, v) { return s + v; }, 0);
  var avgScore = 0;
  joined.forEach(function (b) { avgScore += brandAssetScore(b); });
  avgScore /= joined.length;
  var share = brandMemberShareOfRevenue();
  var cross = totalRevenue * share * BRAND_PARAMS.memberLinkCrossRate
    * brandClamp(avgScore / BRAND_PARAMS.assetNeutral, 0.7, 1.25);
  plan.crossRevenue = Math.round(cross);
  var tierInfo = brandMemberTierMix();
  plan.memberTotal = tierInfo.total;
  plan.fromMemberLedger = tierInfo.fromMemberLedger;
  var discounts = brandMemberTierDiscounts();
  var concessionRate = 0;
  BRAND_MEMBER_TIERS.forEach(function (t) {
    concessionRate += tierInfo.mix[t] * (1 - (discounts[ml.tierMap[t]] || 1));
  });
  plan.concessionRate = Math.round(concessionRate * 10000) / 10000;
  plan.discountCost = Math.round(plan.crossRevenue * concessionRate);
  var outstanding = brandMemberPointsOutstanding();
  if (outstanding != null && plan.crossRevenue > 0) {
    var byValue = Math.floor(plan.crossRevenue * BRAND_PARAMS.memberLinkPointsValueCap * 100);
    var byOut = Math.floor(outstanding * BRAND_PARAMS.memberLinkPointsOutCap);
    plan.pointsRedeemed = Math.max(0, Math.min(byValue, byOut));
    plan.pointsValue = Math.round(plan.pointsRedeemed) / 100;
  }
  plan.benefitCost = Math.round(plan.discountCost + plan.pointsValue);
  plan.pointsIssued = Math.floor(plan.crossRevenue * ml.pointsRate);
  /* 预览按开起来之后估（确认框里要看得见增量），结账时开关已开、数一致 */
  plan.repurchaseFactor = joined.length >= 2 ? brandMemberRepurchaseGain(joined) : 1;
  plan.incrementalRevenue = Math.round(plan.crossRevenue * (plan.repurchaseFactor - 1));
  plan.foodCost = Math.round(plan.incrementalRevenue * BRAND_PARAMS.memberLinkFoodRate);
  plan.perBrand = joined.map(function (b, i) {
    var w = totalRevenue > 0 ? revenues[i] / totalRevenue : 1 / joined.length;
    return {
      brandId: b.id, name: b.name, revenue: revenues[i],
      share: Math.round(w * 10000) / 10000,
      benefitShare: Math.round(plan.benefitCost * w),
    };
  });
  /* 分摊取整差归营收最大的牌子，合计与权益成本对得上 */
  var shareSum = plan.perBrand.reduce(function (s, x) { return s + x.benefitShare; }, 0);
  if (plan.perBrand.length && shareSum !== plan.benefitCost) {
    var big = plan.perBrand.slice().sort(function (x, y) { return y.revenue - x.revenue; })[0];
    big.benefitShare += plan.benefitCost - shareSum;
  }
  var names = joined.map(function (b) { return '「' + b.name + '」'; }).join('、');
  plan.lines.push(names + (ml.enabled ? '的会员卡互通' : '开起会员互通后')
    + '，每天大约有 ' + brandMoney(plan.crossRevenue) + ' 的消费是拿着卡去另一块招牌花的。');
  plan.lines.push('权益成本每天大约 ' + brandMoney(plan.benefitCost) + '（等级折扣让掉 ' + brandMoney(plan.discountCost)
    + (plan.pointsRedeemed ? '、用掉的积分值 ' + brandMoney(plan.pointsValue) : '') + '），按各牌子营收分摊。');
  if (plan.incrementalRevenue > 0) {
    plan.lines.push('老客人多回来带来的增量营收每天大约 ' + brandMoney(plan.incrementalRevenue)
      + '，食材钱约 ' + brandMoney(plan.foodCost) + '。这截只在这笔互通账里算一次，店里日常来客不重复算。');
  }
  if (!tierInfo.fromMemberLedger) plan.lines.push('会员人数等级先按开局的构成估，积分先不算，等会员账记细了再算准。');
  return plan;
}
function brandMemberLinkView() {
  var ml = brandMemberLinkState();
  var plan = brandMemberLinkPlan();
  return {
    enabled: ml.enabled, effective: plan.effective, sinceDay: ml.sinceDay,
    tierMapMode: ml.tierMapMode, tierMap: Object.assign({}, ml.tierMap),
    pointsRate: ml.pointsRate, joined: plan.joined,
    brands: brandState().list.map(function (b) {
      return {
        brandId: b.id, name: b.name, joined: !!(b.memberLink && b.memberLink.joined),
        storeCount: brandStoresRaw(b).length, stage: b.stage,
        repurchaseFactor: brandMemberRepurchaseFactor(b.id),
      };
    }),
    plan: plan, totals: Object.assign({}, ml.totals),
    ledger: ml.ledger.slice(-10).reverse(),
    lines: plan.lines,
  };
}
function brandSetBrandMemberLink(brandId, joined) {
  var b = brandById(brandId);
  if (!b) return { ok: false, reason: '没找到这个牌子。' };
  joined = !!joined;
  if (joined) {
    if (b.stage === 'closed' || b.stage === 'shelved') return { ok: false, reason: '「' + b.name + '」已经收起来了，会员没处去，先不参加互通。' };
    if (!brandStoresRaw(b).length) return { ok: false, reason: '「' + b.name + '」还没开店，会员拿着卡没处消费，等开店了再参加互通。' };
    if (b.memberLink.joined) return { ok: true, brand: b, already: true, view: brandMemberLinkView() };
    b.memberLink.joined = true;
    b.memberLink.joinedDay = brandDay();
    brandBump();
    brandFeed('「' + b.name + '」加入会员互通，几个牌子的会员卡能通用了。');
    return { ok: true, brand: b, view: brandMemberLinkView() };
  }
  if (!b.memberLink.joined) return { ok: true, brand: b, already: true, view: brandMemberLinkView() };
  b.memberLink.joined = false;
  b.memberLink.joinedDay = null;
  brandBump();
  brandFeed('「' + b.name + '」退出会员互通，这个牌子不再认其他牌子的会员卡。');
  return { ok: true, brand: b, view: brandMemberLinkView() };
}
/* 总开关与互认档位：opts = {enabled, tierMapMode|tierMap, pointsRate}
 * 全部先验后改，任一项不对整笔不动。 */
function brandSetMemberLink(opts) {
  opts = opts || {};
  var ml = brandMemberLinkState();
  var nextMap = null, nextMode = null;
  if (opts.tierMapMode != null) {
    if (!BRAND_MEMBER_TIER_MAPS[opts.tierMapMode]) return { ok: false, reason: '等级互认只能选同级互认或降一档认。' };
    nextMode = opts.tierMapMode;
    nextMap = Object.assign({}, BRAND_MEMBER_TIER_MAPS[nextMode]);
  }
  if (opts.tierMap != null) {
    nextMap = {};
    for (var i = 0; i < BRAND_MEMBER_TIERS.length; i++) {
      var t = BRAND_MEMBER_TIERS[i];
      if (BRAND_MEMBER_TIERS.indexOf(opts.tierMap[t]) < 0) {
        return { ok: false, reason: BRAND_MEMBER_TIER_NAMES[t] + '到其他牌子按哪一级认还没定好。' };
      }
      nextMap[t] = opts.tierMap[t];
    }
    nextMode = 'custom';
    BRAND_MEMBER_TIERS.forEach(function (k) {
      if (BRAND_MEMBER_TIER_MAPS.same[k] === nextMap[k]) { /* 与同级一致的项不影响判定 */ }
    });
    if (BRAND_MEMBER_TIERS.every(function (k) { return nextMap[k] === k; })) nextMode = 'same';
    else if (BRAND_MEMBER_TIERS.every(function (k) { return nextMap[k] === BRAND_MEMBER_TIER_MAPS.down1[k]; })) nextMode = 'down1';
  }
  var nextRate = null;
  if (opts.pointsRate != null) {
    nextRate = +opts.pointsRate;
    if (!(nextRate >= BRAND_PARAMS.memberLinkPointsRateMin && nextRate <= BRAND_PARAMS.memberLinkPointsRateMax)) {
      return { ok: false, reason: '积分互通比例要在 ' + BRAND_PARAMS.memberLinkPointsRateMin + ' 到 ' + BRAND_PARAMS.memberLinkPointsRateMax + ' 之间。' };
    }
  }
  var wantEnabled = (opts.enabled != null) ? !!opts.enabled : ml.enabled;
  if (wantEnabled && !ml.enabled && brandMemberJoinedBrands().length < 2) {
    return { ok: false, reason: '会员互通至少要有两个开了店的牌子参加，先让另一个牌子加入再开。' };
  }
  if (nextMap) { ml.tierMap = nextMap; ml.tierMapMode = nextMode; }
  if (nextRate != null) ml.pointsRate = nextRate;
  var changed = false;
  if (wantEnabled !== ml.enabled) {
    ml.enabled = wantEnabled;
    changed = true;
    if (wantEnabled) {
      ml.sinceDay = brandDay();
      ml.lastDay = brandDay(); /* 从明天起按日结账，今天先让客人知道 */
      brandFeed('会员互通开起来了，参加的几个牌子会员卡通用、积分通用。');
    } else {
      brandFeed('会员互通先停了，各牌子的会员卡回到各认各的。');
    }
  }
  brandBump();
  return { ok: true, changed: changed, view: brandMemberLinkView() };
}
/* 结一天互通账：钱与积分都真动，同一天只结一次。现金不够
 * 付权益成本与食材钱时整天不结、记一笔没结成的账，不半结。 */
function brandMemberLinkSettleDay(day) {
  var ml = brandMemberLinkState();
  if (typeof day !== 'number') day = brandDay();
  if (!ml.enabled) return { ok: false, reason: '会员互通没开。' };
  if (day <= ml.lastDay) return { ok: true, already: true, day: day };
  if (!brandMemberLinkEffective()) { ml.lastDay = day; return { ok: false, reason: '参加互通的牌子不够两个，这天先不结。' }; }
  var plan = brandMemberLinkPlan();
  if (!(plan.crossRevenue > 0)) { ml.lastDay = day; return { ok: true, day: day, plan: plan, settled: false }; }
  /* 先算清每份从哪出、现金一共要出多少，不够就整天不结 */
  var pays = plan.perBrand.map(function (x) {
    var b = brandById(x.brandId);
    var viaBrand = false;
    if (b && b.id !== 'main' && !b.frozen && x.benefitShare > 0) {
      var cap = b.budget.stageCap || 0;
      var wouldFreeze = cap > 0 && (b.budget.spent + x.benefitShare) > cap * BRAND_PARAMS.freezeRatio;
      viaBrand = !wouldFreeze;
    }
    var cashPart = 0;
    if (x.benefitShare > 0) {
      cashPart = viaBrand ? Math.max(0, x.benefitShare - brandBudgetView(b).available) : x.benefitShare;
    }
    return { brandId: x.brandId, name: x.name, amount: x.benefitShare, viaBrand: viaBrand, cashPart: cashPart };
  });
  var cashOut = pays.reduce(function (s, x) { return s + x.cashPart; }, 0) + plan.foodCost;
  if (brandCash() + plan.incrementalRevenue < cashOut) {
    ml.lastDay = day;
    ml.ledger.push({ day: day, type: '没结成', crossRevenue: plan.crossRevenue, benefitCost: plan.benefitCost,
      why: '集团现金不够付这天的权益成本与食材钱，互通账先欠着一天' });
    if (ml.ledger.length > BRAND_PARAMS.memberLinkLedgerCap) ml.ledger.splice(0, ml.ledger.length - BRAND_PARAMS.memberLinkLedgerCap);
    brandFeed('会员互通这天的账没结成，集团现金不够付权益成本，先欠着。');
    return { ok: false, reason: '集团现金不够付这天的权益成本与食材钱。', plan: plan };
  }
  /* 积分真核销真发放（会员账接上时）；核销不成则这笔不算成本 */
  var pointsRedeemed = 0, pointsValue = 0, pointsIssued = 0;
  try {
    if (plan.pointsRedeemed > 0 && GAME && GAME.mut && GAME.mut.member && typeof GAME.mut.member.pointsRedeem === 'function') {
      var rd = GAME.mut.member.pointsRedeem(plan.pointsRedeemed, { billYuan: plan.crossRevenue });
      if (rd && rd.ok) { pointsRedeemed = plan.pointsRedeemed; pointsValue = plan.pointsValue; }
    }
  } catch (e) {}
  var benefitCost = Math.round(plan.discountCost + pointsValue);
  /* 积分没核销成时分摊按实际成本等比缩，合计对得上 */
  if (benefitCost !== plan.benefitCost && plan.benefitCost > 0) {
    var scaled = 0;
    pays.forEach(function (x) { x.amount = Math.round(x.amount * benefitCost / plan.benefitCost); scaled += x.amount; });
    if (pays.length && scaled !== benefitCost) pays[0].amount += benefitCost - scaled;
  }
  if (plan.incrementalRevenue > 0) {
    try { GAME.mut.money.earn(plan.incrementalRevenue, '会员互通多回来的客人消费'); } catch (e) {}
  }
  if (plan.foodCost > 0) {
    try { GAME.mut.money.spend(plan.foodCost, '会员互通增量消费的食材钱'); } catch (e) {}
  }
  var fromBrandAccounts = 0, fromCash = 0, paidTotal = 0;
  pays.forEach(function (x) {
    if (!(x.amount > 0)) { x.paid = 0; return; }
    if (x.viaBrand) {
      var r = brandSpendBudget(x.brandId, x.amount, '会员互通权益分摊', { type: '会员互通权益分摊' });
      if (r.ok) {
        x.paid = x.amount;
        fromBrandAccounts += r.fromBrandAccount;
        fromCash += r.fromCash;
        paidTotal += x.amount;
        return;
      }
    }
    var okCash = false;
    try { okCash = GAME.mut.money.spend(x.amount, '会员互通权益分摊（' + x.name + '）'); } catch (e) { okCash = false; }
    x.paid = okCash ? x.amount : 0;
    if (okCash) { fromCash += x.amount; paidTotal += x.amount; }
  });
  try {
    if (plan.pointsIssued > 0 && GAME && GAME.mut && GAME.mut.member && typeof GAME.mut.member.pointsIssue === 'function') {
      if (GAME.mut.member.pointsIssue(plan.pointsIssued, {})) pointsIssued = plan.pointsIssued;
    }
  } catch (e) {}
  ml.lastDay = day;
  var entry = {
    day: day, type: '互通日结', crossRevenue: plan.crossRevenue,
    discountCost: plan.discountCost, pointsRedeemed: pointsRedeemed, pointsValue: pointsValue,
    pointsIssued: pointsIssued, benefitCost: benefitCost, paidTotal: paidTotal,
    fromBrandAccounts: fromBrandAccounts, fromCash: fromCash,
    incrementalRevenue: plan.incrementalRevenue, foodCost: plan.foodCost,
    repurchaseFactor: plan.repurchaseFactor,
    /* v2.30 对账标记：多回来的客人这截只在这笔账入账，
     * 每日客流只乘家底来客、不乘复购，同一增量不计两次。 */
    flowReconcile: { dailyIncludesRepurchase: false, incrementalBookedHere: true },
    perBrand: pays.map(function (x) { return { brandId: x.brandId, amount: x.amount, paid: x.paid || 0, viaBrand: x.viaBrand }; }),
  };
  ml.ledger.push(entry);
  if (ml.ledger.length > BRAND_PARAMS.memberLinkLedgerCap) ml.ledger.splice(0, ml.ledger.length - BRAND_PARAMS.memberLinkLedgerCap);
  ml.totals.crossRevenue += plan.crossRevenue;
  ml.totals.benefitCost += paidTotal;
  ml.totals.pointsIssued += pointsIssued;
  ml.totals.pointsRedeemed += pointsRedeemed;
  ml.totals.incrementalRevenue += plan.incrementalRevenue;
  ml.totals.settleDays += 1;
  brandBump();
  return { ok: true, day: day, settled: true, entry: entry, plan: plan };
}
function brandMemberLinkTick(day) {
  var ml = brandMemberLinkState();
  if (!ml.enabled || typeof day !== 'number' || day <= ml.lastDay) return null;
  var from = Math.max(ml.lastDay + 1, day - BRAND_PARAMS.memberLinkSettleCap + 1);
  var last = null;
  for (var d = from; d <= day; d++) last = brandMemberLinkSettleDay(d);
  return last;
}

/* ================= 牌子组合：互相帮衬与互相抢客（v2.29） =================
 * 几个牌子摆在一起不是各干各的：同城同类直接抢客，同城
 * 不同类逛街顺带帮衬，都吃中央厨房的货省事，会员互通的
 * 牌子客人串着来。每牌一个净影响，组合一份近况。 */
function brandCategoryOf(kind) {
  if (!kind) return '正餐';
  if (kind === '粉面小馆' || kind === '粉面' || kind === '面馆') return '粉面';
  if (kind === '快餐' || kind === '粤菜' || kind === '川菜' || kind === '湘菜' || kind === '正餐') return '正餐';
  return kind;
}
function brandKitchenCoveredStores(b) {
  var covered = 0, known = false;
  try {
    if (GAME && GAME.sel && typeof GAME.sel.kitchenCoverage === 'function') {
      known = true;
      brandStoresRaw(b).forEach(function (s) { if (GAME.sel.kitchenCoverage(s.id)) covered++; });
    }
  } catch (e) {}
  return { covered: covered, known: known };
}
function brandPortfolioReport() {
  var P = BRAND_PARAMS;
  var brands = brandState().list.filter(function (b) {
    return b.stage !== 'closed' && b.stage !== 'shelved' && brandStoresRaw(b).length > 0;
  });
  var info = brands.map(function (b) {
    var stores = brandStoresRaw(b);
    var byCity = {}, revenue = 0;
    stores.forEach(function (s) {
      if (s.city) byCity[s.city] = (byCity[s.city] || 0) + 1;
      revenue += (typeof s.revenue === 'number' ? s.revenue : 0);
    });
    return {
      brandId: b.id, name: b.name, kind: b.kind || '正餐', category: brandCategoryOf(b.kind),
      storeCount: stores.length, cities: Object.keys(byCity), byCity: byCity,
      revenue: revenue, effect: 0, lines: [],
      kitchenCovered: brandKitchenCoveredStores(b).covered,
      joined: !!(b.memberLink && b.memberLink.joined),
    };
  });
  var pairs = [];
  var linkOn = brandMemberLinkState().enabled;
  for (var i = 0; i < info.length; i++) {
    for (var j = i + 1; j < info.length; j++) {
      var A = info[i], B = info[j];
      var sharedCities = A.cities.filter(function (c) { return B.byCity[c]; });
      var pair = { a: A.brandId, b: B.brandId, aName: A.name, bName: B.name, effect: 0, lines: [] };
      if (A.category === B.category) {
        var overlap = 0;
        sharedCities.forEach(function (c) { overlap += Math.min(A.byCity[c], B.byCity[c]); });
        if (overlap > 0) {
          var cannibal = Math.min(P.portfolioCannibalCap, overlap * P.portfolioCannibalEach);
          pair.effect -= cannibal;
          pair.lines.push('「' + A.name + '」和「' + B.name + '」都是' + A.category + '，在' + sharedCities.join('、')
            + '同城抢客，来客各少约 ' + Math.round(cannibal * 1000) / 10 + '%。');
        } else {
          pair.lines.push('「' + A.name + '」和「' + B.name + '」都是' + A.category + '，但不在同一座城市，暂时不抢客。');
        }
      } else if (sharedCities.length) {
        var synergy = Math.min(P.portfolioSynergyCap, sharedCities.length * P.portfolioSynergyCity);
        pair.effect += synergy;
        pair.lines.push('「' + A.name + '」和「' + B.name + '」在' + sharedCities.join('、')
          + '同城又不重样，客人逛着顺带两边都去，来客各多约 ' + Math.round(synergy * 1000) / 10 + '%。');
      }
      if (A.kitchenCovered > 0 && B.kitchenCovered > 0) {
        pair.effect += P.portfolioKitchenBonus;
        pair.lines.push('「' + A.name + '」和「' + B.name + '」的店都吃中央厨房的货，备货省事，来客各多约 '
          + Math.round(P.portfolioKitchenBonus * 1000) / 10 + '%。');
      }
      if (linkOn && A.joined && B.joined) {
        pair.effect += P.portfolioMemberBonus;
        pair.lines.push('「' + A.name + '」和「' + B.name + '」会员卡互通，客人串着来，来客各多约 '
          + Math.round(P.portfolioMemberBonus * 1000) / 10 + '%。');
      }
      pair.effect = Math.round(pair.effect * 10000) / 10000;
      A.effect += pair.effect;
      B.effect += pair.effect;
      pair.lines.forEach(function (l) { A.lines.push(l); B.lines.push(l); });
      pairs.push(pair);
    }
  }
  var totalRevenue = info.reduce(function (s, x) { return s + x.revenue; }, 0);
  var groupEffect = 0;
  info.forEach(function (x) {
    x.factor = Math.round(brandClamp(1 + x.effect, P.portfolioMin, P.portfolioMax) * 10000) / 10000;
    x.effect = Math.round(x.effect * 10000) / 10000;
    var w = totalRevenue > 0 ? x.revenue / totalRevenue : (info.length ? 1 / info.length : 0);
    groupEffect += (x.factor - 1) * w;
    delete x.byCity;
  });
  var groupFactor = Math.round(brandClamp(1 + groupEffect, P.portfolioMin, P.portfolioMax) * 10000) / 10000;
  var lines = [];
  if (info.length < 2) lines.push('眼下只有一个牌子在开店，还谈不上几个牌子互相帮衬或抢客。');
  else {
    lines.push(info.length + ' 个牌子摆在一起，整体来客比各干各的' + brandPctText(groupFactor) + '。');
    pairs.forEach(function (p) { p.lines.forEach(function (l) { lines.push(l); }); });
  }
  return { brands: info, pairs: pairs, groupFactor: groupFactor, lines: lines };
}
function brandPortfolioFactor(brandId) {
  var rep = brandPortfolioReport();
  for (var i = 0; i < rep.brands.length; i++) {
    if (rep.brands[i].brandId === brandId) return rep.brands[i].factor;
  }
  return 1;
}
/* 新店点位所在城市的组合影响（选址时用）：同城已有自家同类
 * 牌子抢客，有不同类牌子顺带帮衬。 */
function brandSitePortfolioFactor(brandId, city) {
  var b = brandById(brandId);
  if (!b || !city) return 1;
  var cat = brandCategoryOf(b.kind);
  var sameCat = false, diffCat = false;
  brandState().list.forEach(function (o) {
    if (o.id === b.id || o.stage === 'closed' || o.stage === 'shelved') return;
    var inCity = brandStoresRaw(o).some(function (s) { return s.city === city; });
    if (!inCity) return;
    if (brandCategoryOf(o.kind) === cat) sameCat = true;
    else diffCat = true;
  });
  var f = 1 + (diffCat ? BRAND_PARAMS.portfolioSiteSynergy : 0) - (sameCat ? BRAND_PARAMS.portfolioSiteCannibal : 0);
  return Math.round(brandClamp(f, 0.95, 1.03) * 10000) / 10000;
}

/* ================= 招牌值多少钱（v2.46） =================
 * 这块招牌本身值多少：先看它一年能做多少生意，外人借这块
 * 招牌开店一年大约愿意付多少（家底越厚越肯多付），再按这
 * 笔年钱乘一个年数折成招牌的价钱（店越多、加盟店越多、
 * 家底越厚，年数越长）。只读展示：不入账、不进公司整体
 * 价钱——公司整体值多少在财务那边看，招牌的价钱已经含在
 * 生意里了，这里再叠一遍就是同一块招牌算两遍。授权给别
 * 人用的店是别人的店，不算加盟店，单独列。 */
function brandFranchiseStoresRaw() {
  try {
    var fr = GAME && GAME.state && GAME.state.franchise;
    return (fr && Array.isArray(fr.stores)) ? fr.stores : [];
  } catch (e) { return []; }
}
function brandListRaw() {
  try {
    var st = GAME && GAME.state && GAME.state.brands;
    return (st && Array.isArray(st.list)) ? st.list : [];
  } catch (e) { return []; }
}
/* 加盟店挂的是哪块招牌（v2.47）：先认店上记的归属，再认合同
 * 上记的，最后按店名开头的招牌认领；都认不出来才是行无疆
 * 的老加盟店。认领结果顺手写回店上，旧档读一次就补齐，
 * 之后招牌价钱按真正挂的牌子算，不再一律算行无疆。 */
function brandFranchiseStoreBrandId(s) {
  if (!s) return BRAND_PARAMS.mainBrandId;
  var brands = brandListRaw();
  var nameOf = function (id) {
    for (var i = 0; i < brands.length; i++) if (brands[i] && brands[i].id === id) return brands[i].name;
    return id === BRAND_PARAMS.mainBrandId ? brandMainName() : (s.brandName || '');
  };
  var resolved = s.brandId || null;
  if (!resolved && s.partnerId) {
    try {
      var partners = (GAME.state.franchise && GAME.state.franchise.partners) || [];
      for (var i = 0; i < partners.length; i++) {
        if (partners[i] && partners[i].id === s.partnerId && partners[i].brandId) { resolved = partners[i].brandId; break; }
      }
    } catch (e) {}
  }
  if (!resolved && s.name) {
    var sign = String(s.name).split('·')[0];
    for (var j = 0; j < brands.length; j++) {
      if (brands[j] && brands[j].name === sign) { resolved = brands[j].id; break; }
    }
    if (!resolved && sign === brandMainName()) resolved = BRAND_PARAMS.mainBrandId;
  }
  if (!resolved) resolved = BRAND_PARAMS.mainBrandId;
  if (!s.brandId) s.brandId = resolved;            // 旧档懒补齐：认领完写回去
  if (!s.brandName) s.brandName = nameOf(resolved);
  return resolved;
}
function brandFranchiseCountFor(brandId) {
  return brandFranchiseStoresRaw().filter(function (s) {
    if (!s || s.state === '已摘牌' || s.state === '已关店' || s.terminatedDay) return false;
    return brandFranchiseStoreBrandId(s) === brandId;
  }).length;
}
function brandLicenseListRaw() {
  try {
    var st = GAME && GAME.state && GAME.state.brands;
    return (st && Array.isArray(st.licenses)) ? st.licenses : [];
  } catch (e) { return []; }
}
function brandActiveLicenses(brandId) {
  return brandLicenseListRaw().filter(function (lic) {
    if (!lic || (lic.state !== '营业中' && lic.state !== '整改中')) return false;
    return !brandId || lic.brandId === brandId;
  });
}
function brandValueCalc(b) {
  var P = BRAND_PARAMS;
  var inp = brandAssetInputs(b);
  var score = brandAssetScore(b);
  var dailyRevenue = inp.revenue;
  if (!(dailyRevenue > 0) && b.pilot && Array.isArray(b.pilot.samples) && b.pilot.samples.length) {
    /* 档口试点还没独立门店：按最近档口单量乘客单估一天生意 */
    var recent = b.pilot.samples.slice(-7);
    var orders = recent.reduce(function (s, x) { return s + (x.orders || 0); }, 0) / recent.length;
    var band = brandPriceBand(b);
    dailyRevenue = orders * ((band.low + band.high) / 2);
  }
  var franchiseCount = brandFranchiseCountFor(b.id);
  var licenseCount = brandActiveLicenses(b.id).length;
  var annualRevenue = Math.round(dailyRevenue * 365);
  var royaltyRate = Math.round(brandClamp(P.valueRoyaltyBase + score * P.valueRoyaltyPerScore,
    P.valueRoyaltyMin, P.valueRoyaltyMax) * 10000) / 10000;
  var years = brandClamp(P.valueYearsBase + (score - P.assetNeutral) * P.valueYearsPerScore
    + Math.min(inp.storeCount, P.valueYearsStoreCap) * P.valueYearsPerStore
    + Math.min(franchiseCount, P.valueYearsFranchiseCap) * P.valueYearsPerFranchise,
    P.valueYearsMin, P.valueYearsMax);
  years = Math.round(years * 100) / 100;
  var yearlyWorth = Math.round(annualRevenue * royaltyRate);
  var value = annualRevenue > 0 ? yearlyWorth * years : score * 600;
  var shelved = (b.stage === 'closed' || b.stage === 'shelved');
  if (shelved) value *= P.valueShelvedRatio;
  value = Math.max(0, Math.round(value / 100) * 100);
  return {
    brandId: b.id, name: b.name, value: value,
    dailyRevenue: Math.round(dailyRevenue), annualRevenue: annualRevenue,
    royaltyRate: royaltyRate, yearlyWorth: yearlyWorth, years: years,
    score: score, awareness: b.asset ? b.asset.awareness : null,
    reputation: b.asset ? b.asset.reputation : null,
    storeCount: inp.storeCount, cityCount: inp.cityCount,
    franchiseCount: franchiseCount, licenseCount: licenseCount,
    avgRating: inp.avgRating, shelved: shelved,
    displayOnly: true, countedInEnterpriseValue: false,
  };
}
function brandValueView(brandId) {
  var b = brandById(brandId);
  if (!b) return null;
  var v = brandValueCalc(b);
  var day = brandDay();
  var history = (b.valueHistory || []).slice();
  if (!history.length || history[history.length - 1].day < day) {
    history.push({ day: day, value: v.value, score: v.score, storeCount: v.storeCount, franchiseCount: v.franchiseCount });
  }
  var monthAgo = null;
  history.forEach(function (h) { if (h.day <= day - 30) monthAgo = h; });
  var lines = [];
  if (v.shelved) {
    lines.push('「' + b.name + '」已经' + (b.stage === 'closed' ? '停牌' : '收着') + '，招牌只剩商标还值一点，现在约值 ' + brandMoney(v.value) + '。');
  } else if (v.annualRevenue > 0) {
    lines.push('「' + b.name + '」' + v.storeCount + ' 家直营店' + (v.franchiseCount ? '、' + v.franchiseCount + ' 家加盟店' : '')
      + (v.licenseCount ? '，另有 ' + v.licenseCount + ' 份授权在别人手里用' : '')
      + '，一年生意约 ' + brandMoney(v.annualRevenue) + '；知名度 ' + Math.round(v.awareness) + '、美誉度 ' + Math.round(v.reputation) + '。');
    lines.push('外人想借这块招牌开店，一年大约愿意付 ' + brandMoney(v.yearlyWorth)
      + '（约占这块招牌一年生意的 ' + Math.round(v.royaltyRate * 1000) / 10 + '%）；照这个数，这块招牌现在约值 ' + brandMoney(v.value) + '。');
  } else {
    lines.push('「' + b.name + '」还没开出店来，招牌现在约值 ' + brandMoney(v.value) + '，等店开起来、客人认了，价钱才会往上走。');
  }
  if (monthAgo && monthAgo.value > 0) {
    var dv = v.value - monthAgo.value;
    lines.push('跟一个月前比，这块招牌' + (dv >= 0 ? '涨了 ' : '跌了 ') + brandMoney(Math.abs(dv)) + '。');
  }
  lines.push('这个数只是看招牌本身值多少，不入账；公司整体值多少在财务那边看，两边不叠加，同一块招牌不算两遍。');
  v.history = history;
  v.lines = lines;
  return v;
}
function brandValueReport() {
  var rows = brandState().list.map(function (b) { return brandValueView(b.id); });
  var total = rows.reduce(function (s, x) { return s + x.value; }, 0);
  return {
    brands: rows, total: total, displayOnly: true, countedInEnterpriseValue: false,
    lines: ['集团几块招牌加起来约值 ' + brandMoney(total) + '。这个数只是看招牌本身，不入账，也不叠加到公司整体价钱上。'],
  };
}
/* 走势按日记一个点：同一天重复推进只更新今天这个点，不重记 */
function brandValueTickDay(b, day) {
  if (!Array.isArray(b.valueHistory)) b.valueHistory = [];
  var v = brandValueCalc(b);
  var point = { day: day, value: v.value, score: v.score, storeCount: v.storeCount, franchiseCount: v.franchiseCount };
  var last = b.valueHistory[b.valueHistory.length - 1];
  if (last && last.day === day) b.valueHistory[b.valueHistory.length - 1] = point;
  else if (!last || last.day < day) {
    /* 一次快进很多天：中间的日子在上个点与今天之间平滑补齐，
     * 走势不断线（与家底逐日补算同口径，不凭空造涨跌） */
    if (last && day - last.day > 1) {
      var gap = day - last.day;
      for (var d = last.day + 1; d < day; d++) {
        var t = (d - last.day) / gap;
        b.valueHistory.push({
          day: d, value: Math.round((last.value + (v.value - last.value) * t) / 100) * 100,
          score: v.score, storeCount: v.storeCount, franchiseCount: v.franchiseCount,
        });
      }
    }
    b.valueHistory.push(point);
  }
  if (b.valueHistory.length > BRAND_PARAMS.valueHistoryCap) {
    b.valueHistory.splice(0, b.valueHistory.length - BRAND_PARAMS.valueHistoryCap);
  }
  return v;
}

/* ================= 子品牌一览（v2.46） =================
 * 每个牌子做什么、客人一单花多少、店都在哪儿，摆在一张
 * 表上；牌子之间互相抢客多少、顺带帮衬多少分开算清——
 * 与「几个牌子摆在一起」的组合近况是同一笔账，净影响对
 * 得上，不另起一套数。 */
function brandPriceBand(b) {
  var P = BRAND_PARAMS;
  var base = P.priceBandByKind[b.kind] || null;
  if (!base) {
    var row = brandKindRow(b.kind);
    base = row ? row.ticket : [30, 60];
  }
  var idx = (b.handover && typeof b.handover.priceIdx === 'number' && b.handover.priceIdx > 0)
    ? b.handover.priceIdx : 1;
  /* v2.76 定位走法挪价位带：亲民走量往下、品质升级往上，
   * 照旧不动（客人一单大约花的钱随打法走）。 */
  idx = idx * brandStanceOf(b).ticketFactor;
  var low = Math.round(base[0] * idx), high = Math.round(base[1] * idx);
  var label = high <= 30 ? '平价' : high <= 50 ? '大众' : high <= 85 ? '中档' : '偏高端';
  return { low: low, high: high, label: label, text: label + '（客人一单约 ' + low + '–' + high + ' 元）' };
}
function brandPositioning(b) {
  var stance = brandStanceOf(b);
  var tail = (b.id !== 'main' && stance.key !== 'steady') ? '，眼下走' + stance.label : '';
  if (b.id === 'main') return '集团当家招牌，正餐为主';
  if (b.handover && b.handover.positioning) return b.handover.positioning + tail;
  var row = brandKindRow(b.kind);
  if (row) return row.kind + '，' + row.synergy + tail;
  return (b.kind || '餐饮') + '，' + brandsStageLabel(b) + tail;
}
function brandMatrixReport() {
  var P = BRAND_PARAMS;
  var st = brandState();
  var portfolio = brandPortfolioReport();
  var factorOf = {};
  portfolio.brands.forEach(function (x) { factorOf[x.brandId] = x.factor; });
  /* 抢客与顺带分开：同城同类是抢客，其余帮衬（不同类顺带、
   * 共用中央厨房、会员互通）是顺带；与组合近况同一套数。 */
  var split = {};
  st.list.forEach(function (b) { split[b.id] = { cannibal: 0, synergy: 0 }; });
  var live = st.list.filter(function (b) {
    return b.stage !== 'closed' && b.stage !== 'shelved' && brandStoresRaw(b).length > 0;
  });
  var linkOn = brandMemberLinkState().enabled;
  for (var i = 0; i < live.length; i++) {
    for (var j = i + 1; j < live.length; j++) {
      var A = live[i], B = live[j];
      var aStores = brandStoresRaw(A), bStores = brandStoresRaw(B);
      var aByCity = {}, bByCity = {};
      aStores.forEach(function (s) { if (s.city) aByCity[s.city] = (aByCity[s.city] || 0) + 1; });
      bStores.forEach(function (s) { if (s.city) bByCity[s.city] = (bByCity[s.city] || 0) + 1; });
      var shared = Object.keys(aByCity).filter(function (c) { return bByCity[c]; });
      var cannibal = 0, synergy = 0;
      if (brandCategoryOf(A.kind) === brandCategoryOf(B.kind)) {
        var overlap = 0;
        shared.forEach(function (c) { overlap += Math.min(aByCity[c], bByCity[c]); });
        cannibal = Math.min(P.portfolioCannibalCap, overlap * P.portfolioCannibalEach);
      } else if (shared.length) {
        synergy += Math.min(P.portfolioSynergyCap, shared.length * P.portfolioSynergyCity);
      }
      if (brandKitchenCoveredStores(A).covered > 0 && brandKitchenCoveredStores(B).covered > 0) synergy += P.portfolioKitchenBonus;
      if (linkOn && A.memberLink && A.memberLink.joined && B.memberLink && B.memberLink.joined) synergy += P.portfolioMemberBonus;
      [A.id, B.id].forEach(function (id) {
        split[id].cannibal = Math.round((split[id].cannibal - cannibal) * 10000) / 10000;
        split[id].synergy = Math.round((split[id].synergy + synergy) * 10000) / 10000;
      });
    }
  }
  var rows = st.list.map(function (b) {
    var stores = brandStoresRaw(b);
    var cities = {};
    var revenue = 0;
    stores.forEach(function (s) { if (s.city) cities[s.city] = true; revenue += (typeof s.revenue === 'number' ? s.revenue : 0); });
    var sp = split[b.id] || { cannibal: 0, synergy: 0 };
    var factor = (factorOf[b.id] != null) ? factorOf[b.id]
      : Math.round(brandClamp(1 + sp.cannibal + sp.synergy, P.portfolioMin, P.portfolioMax) * 10000) / 10000;
    var band = brandPriceBand(b);
    return {
      brandId: b.id, name: b.name, kind: b.kind || '正餐', stage: b.stage,
      stageLabel: brandsStageLabel(b), positioning: brandPositioning(b),
      priceBand: band, storeCount: stores.length,
      stores: stores.map(function (s) { return { storeId: s.id, name: s.name, city: s.city, zone: s.zone }; }),
      cities: Object.keys(cities), dailyRevenue: revenue,
      score: brandAssetScore(b), value: brandValueCalc(b).value,
      cannibalEffect: sp.cannibal, synergyEffect: sp.synergy, factor: factor,
      stanceKey: brandStanceOf(b).key, stanceLabel: brandStanceOf(b).label,
      stanceFactor: brandStanceFactor(b, brandDay()),
      franchiseCount: brandFranchiseCountFor(b.id),
      licenseCount: brandActiveLicenses(b.id).length,
      lines: [
        '「' + b.name + '」' + brandPositioning(b) + '，' + band.text + '，' + stores.length + ' 家店'
          + (Object.keys(cities).length ? '在' + Object.keys(cities).join('、') : '') + '。',
        (sp.cannibal < 0 ? '跟自家其他牌子同城同类，来客被抢走约 ' + Math.round(-sp.cannibal * 1000) / 10 + '%；' : '跟自家其他牌子不抢客；')
          + (sp.synergy > 0 ? '互相顺带，来客多约 ' + Math.round(sp.synergy * 1000) / 10 + '%；' : '暂时没什么顺带帮衬；')
          + '合起来看，来客比寻常' + brandPctText(factor) + '。',
      ],
    };
  });
  return {
    brands: rows, pairs: portfolio.pairs, groupFactor: portfolio.groupFactor,
    lines: portfolio.lines.slice(),
  };
}

/* ================= 品牌定位调整（v2.76） =================
 * 子品牌换打法：亲民走量 / 照旧 / 品质升级，看各店眼下真实
 * 评分与健康拍板。后果定在拍板这一刻、持续数周：来客一项
 * 两周慢慢爬到新数（只进每日来客一处、与家底相乘整体封
 * 顶），美誉走向一项进家底、慢慢传导；价位带随打法挪。
 * 换菜单门头价签培训真花钱，品牌账先出、差额现金补（与合
 * 并换招牌同一出口 brandPayBill），钱不够整笔拒绝。预检只
 * 看不改；拒绝与取消都零副作用。 */
function brandStancePreview(brandId, toKey) {
  var b = brandById(brandId);
  var day = brandDay();
  var out = { ok: false, reasons: [], brandId: brandId, toKey: toKey, day: day, lines: [] };
  if (!b) { out.reasons.push('没找到这个牌子。'); return out; }
  out.name = b.name;
  var cur = brandStanceOf(b);
  out.fromKey = cur.key; out.fromLabel = cur.label;
  out.trafficNow = brandStanceFactor(b, day);
  if (!brandStanceKeyOk(toKey)) { out.reasons.push('这个走法没听过，先在亲民走量、照旧、品质升级里挑一个。'); return out; }
  out.toLabel = BRAND_STANCES[toKey].label;
  if (b.id === 'main') { out.reasons.push('行无疆是集团当家招牌，打法不动；要试新打法，拿子品牌试。'); return out; }
  if (b.stage === 'closed' || b.stage === 'shelved') { out.reasons.push('「' + b.name + '」已经收起来了，不再换打法。'); return out; }
  if (b.frozen) { out.reasons.push('「' + b.name + '」的钱先停住了，等评审结论再换打法。'); return out; }
  var stores = brandStoresRaw(b);
  out.storeCount = stores.length;
  if (!stores.length) {
    out.reasons.push('「' + b.name + '」还没开店，没有真实生意可看，等开店站稳了再定打法。');
    return out;
  }
  if (toKey === cur.key) {
    out.reasons.push('「' + b.name + '」眼下就是' + cur.label + '，不用再换，什么都不改、一分钱不动。');
    return out;
  }
  var cooldownLeft = brandStanceCooldownLeft(b, day);
  out.cooldownLeft = cooldownLeft;
  if (cooldownLeft > 0) {
    out.reasons.push('「' + b.name + '」上回换打法还没满四周，客人刚适应，再等 ' + cooldownLeft + ' 天再说。这回什么都不改、一分钱不动。');
    return out;
  }
  var ratingSum = 0, healthSum = 0, revenue = 0;
  stores.forEach(function (s) {
    ratingSum += (typeof s.rating === 'number' ? s.rating : 4.2);
    healthSum += (typeof s.health === 'number' ? s.health : 80);
    revenue += (typeof s.revenue === 'number' ? s.revenue : 0);
  });
  out.avgRating = Math.round(ratingSum / stores.length * 100) / 100;
  out.avgHealth = Math.round(healthSum / stores.length * 10) / 10;
  out.dailyRevenue = revenue;
  /* 后果按眼下真实近况定：品质升级要评分撑得起，亲民走量
   * 要店里忙得过来（健康太差出餐跟不上，来客涨得少）。 */
  var target = 1, repDelta = 0;
  if (toKey === 'value') {
    target = out.avgHealth >= 60 ? 1.05 : 1.02;
    repDelta = out.avgHealth >= 75 ? -2 : -4;
  } else if (toKey === 'premium') {
    if (out.avgRating >= 4.3) { target = 1.03; repDelta = 5; }
    else if (out.avgRating >= 4.0) { target = 1.00; repDelta = 2; }
    else { target = 0.97; repDelta = -3; }
  }
  out.trafficTarget = brandClamp(target, BRAND_PARAMS.stanceTrafficMin, BRAND_PARAMS.stanceTrafficMax);
  out.repDelta = brandClamp(repDelta, -BRAND_PARAMS.stanceRepDeltaCap, BRAND_PARAMS.stanceRepDeltaCap);
  out.ticketFactor = BRAND_STANCES[toKey].ticketFactor;
  out.priceBandNow = brandPriceBand(b);
  out.priceBandAfter = brandPriceBand(Object.assign({}, b, { stance: { key: toKey, targetFactor: out.trafficTarget } }));
  var fullCost = BRAND_PARAMS.stanceBaseCost + BRAND_PARAMS.stancePerStoreCost * stores.length;
  out.cost = toKey === 'steady' ? Math.round(fullCost / 2) : fullCost;
  var available = brandBudgetView(b).available;
  out.fromBrandAccount = Math.min(out.cost, available);
  out.fromCash = out.cost - out.fromBrandAccount;
  out.cashNow = brandCash();
  if (out.fromCash > out.cashNow) {
    out.reasons.push('换打法要花 ' + brandMoney(out.cost) + '，这个牌子账上还能花 ' + brandMoney(available)
      + '，差的 ' + brandMoney(out.fromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(out.cashNow)
      + '。钱不够，这回什么都不改、一分钱不动。');
    return out;
  }
  out.rampDays = BRAND_PARAMS.stanceRampDays;
  out.cooldownDays = BRAND_PARAMS.stanceCooldownDays;
  var lines = [];
  lines.push('「' + b.name + '」' + stores.length + ' 家店，平均评分 ' + out.avgRating
    + '、平均健康 ' + out.avgHealth + '，一天生意约 ' + brandMoney(revenue) + '。眼下走' + cur.label
    + '，客人一单约 ' + out.priceBandNow.low + '–' + out.priceBandNow.high + ' 元。');
  if (toKey === 'value') {
    lines.push('改走亲民走量：价钱往下挪一截，客人一单约 ' + out.priceBandAfter.low + '–' + out.priceBandAfter.high
      + ' 元；来客慢慢多约 ' + Math.round((out.trafficTarget - 1) * 100) + '%，两周左右到位，营收随来客走。'
      + (out.avgHealth < 60 ? '店里健康偏低、出餐怕跟不上，来客涨得有限。' : '')
      + '出餐赶了，客人满意程度会慢慢往下掉，美誉度跟着掉一点，日常来客的涨幅会被吃掉一部分。');
  } else if (toKey === 'premium') {
    if (out.avgRating >= 4.3) {
      lines.push('改走品质升级：价钱抬一截，客人一单约 ' + out.priceBandAfter.low + '–' + out.priceBandAfter.high
        + ' 元。评分 ' + out.avgRating + ' 撑得起这个价，来客慢慢多约 3%，美誉度慢慢涨，日常来客跟着多。');
    } else if (out.avgRating >= 4.0) {
      lines.push('改走品质升级：价钱抬一截，客人一单约 ' + out.priceBandAfter.low + '–' + out.priceBandAfter.high
        + ' 元。评分 ' + out.avgRating + ' 勉强撑得起，来客大体不变，美誉度慢慢涨一点。');
    } else {
      lines.push('改走品质升级要小心：价钱抬一截，客人一单约 ' + out.priceBandAfter.low + '–' + out.priceBandAfter.high
        + ' 元，可评分只有 ' + out.avgRating + '，客人会觉得不值，来客慢慢少约 3%，美誉度还会往下掉。先把评分做上去再升级更稳。');
    }
  } else {
    lines.push('换回照旧：价钱回到客人一单约 ' + out.priceBandAfter.low + '–' + out.priceBandAfter.high
      + ' 元，来客与美誉慢慢回到寻常样子，之前打法的涨跌两周左右退干净。');
  }
  lines.push('换菜单、门头价签、再培训一轮，一共花 ' + brandMoney(out.cost)
    + '（这个牌子的账上出 ' + brandMoney(out.fromBrandAccount)
    + (out.fromCash > 0 ? '，差的 ' + brandMoney(out.fromCash) + ' 从集团现金补' : '，不动集团现金')
    + '）。客人两周慢慢适应，调完四周内不再换打法。没拍板之前什么都不改、一分钱不动。');
  if (out.fromCash >= 500000) {
    lines.push('从集团现金补的这笔不小，要先上会定下来（老板退居二线时要他亲手拍板），定不下来一分不动。');
  }
  out.lines = lines;
  out.ok = true;
  return out;
}
function brandSetStance(brandId, toKey, opts) {
  opts = opts || {};
  var pv = brandStancePreview(brandId, toKey);
  if (!pv.ok) return { ok: false, reason: pv.reasons.join(''), reasons: pv.reasons, preview: pv };
  var b = brandById(brandId);
  var day = brandDay();
  /* 现金补差额与批钱/花钱同一道大事门：满线先上会、退居
   * 二线亲手拍板、近 30 天同类事一起算；品牌账上已批到账
   * 的钱花时不再过一遍（批的时候已经过过）。 */
  if (pv.fromCash > 0) {
    var _fgStance = _brandFounderGate('invest', pv.fromCash, opts,
      '「' + b.name + '」改走' + pv.toLabel + '这笔花费');
    if (_fgStance) {
      _fgStance.preview = pv;
      return _fgStance;
    }
  }
  var paid = brandPayBill(b, [{
    type: '定位调整', amount: pv.cost,
    why: '「' + b.name + '」改走' + pv.toLabel + '：换菜单、门头价签、再培训（' + pv.storeCount + ' 家店）',
  }], '「' + b.name + '」改走' + pv.toLabel);
  if (!paid.ok) {
    /* 钱付不出去：打法不换、账不动，大事门凭据一并撤回 */
    if (typeof governanceMajorGateRollback === 'function') {
      try { governanceMajorGateRollback(opts); } catch (e) {}
    }
    return { ok: false, reason: paid.reason + '这回什么都不改、一分钱不动。', preview: pv };
  }
  if (pv.fromCash > 0 && typeof governanceMajorGateCommit === 'function') {
    try { governanceMajorGateCommit(opts); } catch (e) {}
  }
  var cur = brandStanceOf(b);
  var history = cur.history.slice(-(BRAND_PARAMS.stanceHistoryCap - 1));
  history.push({ day: day, from: cur.key, to: toKey, cost: pv.cost });
  b.stance = {
    key: toKey, sinceDay: day, rampStartDay: day,
    rampDays: BRAND_PARAMS.stanceRampDays,
    fromFactor: pv.trafficNow, targetFactor: pv.trafficTarget,
    repDelta: pv.repDelta, history: history,
  };
  brandBump();
  brandFeed('「' + b.name + '」改走' + pv.toLabel + '了，换菜单价签培训花了 ' + brandMoney(pv.cost)
    + '，客人两周慢慢适应，日常来客与美誉会跟着慢慢变。');
  return {
    ok: true, brand: b, stance: brandStanceOf(b), cost: pv.cost,
    fromBrandAccount: paid.fromBrandAccount, fromCash: paid.fromCash,
    trafficNow: pv.trafficNow, trafficTarget: pv.trafficTarget, repDelta: pv.repDelta,
    priceBandAfter: pv.priceBandAfter, preview: pv, lines: pv.lines,
  };
}

/* ================= 关停 / 合并子品牌（v2.46） =================
 * 关停：各店赔租约违约金与员工安置、设备回收，招牌收尾
 * 另花一笔，还在授权的要赔对方并收回授权；店真实退出，
 * 员工一半转到集团其他店、其余协商解除。合并：店换上新
 * 招牌接着开，换招牌与菜单培训真花钱，品牌账与家底并过
 * 去，原招牌停用。预检不过一分不动。 */
function brandStoreCloseCost(b, store) {
  var rent = brandStoreRentMonthly(store);
  var ageDays = (typeof store.openDay === 'number') ? Math.max(0, brandDay() - store.openDay)
    : (typeof b.bornDay === 'number' ? Math.max(0, brandDay() - b.bornDay) : 365);
  var factor = Math.max(0.3, 1 - Math.floor(ageDays / 365) * 0.25);
  return {
    storeId: store.id, name: store.name, rentMonthly: rent,
    penalty: rent * BRAND_PARAMS.closePenaltyMonths,
    staff: _brandStaffCapped(store),
    severance: _brandStaffCapped(store) * BRAND_PARAMS.closeSeverWage,
    recovery: Math.round(BRAND_PARAMS.closeRecoveryBase * factor / 100) * 100,
  };
}
/* 付一笔多行账：品牌账先出、差额现金补；现金不够整笔不动 */
function brandPayBill(b, lines, cashWhy) {
  if (!b || !Array.isArray(lines) || !lines.length ||
      lines.some(function (x) { return !x || !_brandFin(x.amount) || x.amount < 0; })) {
    return { ok: false, total: 0, fromBrandAccount: 0, fromCash: 0,
      reason: '这笔账的数对不上，先不付。' };
  }
  /* 账先清洗再付：残缺账不凭空变出能花的钱 */
  b.budget = brandBudgetClean(b.budget);
  var total = lines.reduce(function (s, x) { return s + x.amount; }, 0);
  var available = brandBudgetView(b).available;
  var fromBrandAccount = Math.min(total, available);
  var fromCash = total - fromBrandAccount;
  if (fromCash > 0) {
    if (brandCash() < fromCash) {
      return { ok: false, total: total, fromBrandAccount: fromBrandAccount, fromCash: fromCash,
        reason: '这个牌子账上还能花 ' + brandMoney(available) + '，差的 ' + brandMoney(fromCash)
          + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。' };
    }
    var paid = false;
    try { paid = GAME.mut.money.spend(fromCash, cashWhy); } catch (e) { paid = false; }
    if (!paid) return { ok: false, total: total, fromBrandAccount: fromBrandAccount, fromCash: fromCash, reason: '集团账上现金不够，这笔钱付不出去。' };
    b.budget.approved += fromCash;
    b.budget.funded += fromCash;
    brandLedgerPush(b, { type: '集团补款到账', amount: fromCash, fromCash: fromCash, why: cashWhy });
  }
  var brandLeft = fromBrandAccount;
  lines.forEach(function (ln) {
    var fb = Math.min(ln.amount, brandLeft);
    brandLeft -= fb;
    b.budget.spent += ln.amount;
    brandLedgerPush(b, { type: ln.type, amount: ln.amount, fromBrandAccount: fb, fromCash: ln.amount - fb, why: ln.why });
  });
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved, b.budget.spent);
  return { ok: true, total: total, fromBrandAccount: fromBrandAccount, fromCash: fromCash };
}
/* 一家店真实退出：名单/总数/按城数一起减，店面下线、骑手
 * 转走、在途单退款取消（与关差店回炉同口径）；员工一半转
 * 到集团其他店、其余协商解除。 */
function brandRemoveStoreFromGroup(store, destStores) {
  var day = brandDay();
  var staffCount = _brandStaffCapped(store);
  var transferred = 0, released = 0;
  try {
    var emp3 = GAME && GAME.state && GAME.state.sim2 && GAME.state.sim2.emp3;
    var staffList = (emp3 && emp3.staff && Array.isArray(emp3.staff[store.id])) ? emp3.staff[store.id] : null;
    if (staffList) {
      staffList.forEach(function (e, i) {
        if (destStores.length && i % 2 === 0) {
          var dest = destStores[transferred % destStores.length];
          if (!Array.isArray(emp3.staff[dest.id])) emp3.staff[dest.id] = [];
          emp3.staff[dest.id].push(e);
          dest.staff = Math.max(0, dest.staff || 0) + 1;
          transferred++;
        } else released++;
      });
      delete emp3.staff[store.id];
    }
  } catch (e) {}
  if (!transferred && !released) {
    transferred = destStores.length ? Math.ceil(staffCount / 2) : 0;
    released = staffCount - transferred;
    if (transferred && destStores.length) destStores[0].staff = (destStores[0].staff || 0) + transferred;
  }
  try {
    var seen = 0;
    brandEmpList().forEach(function (e) {
      if (e && e.storeId != null && String(e.storeId) === String(store.id)) {
        seen++;
        if (destStores.length && seen % 2 === 1) e.storeId = destStores[0].id;
        else e.status = '离职';
      }
    });
  } catch (e) {}
  try {
    var list = GAME.state.stores.list;
    for (var i = list.length - 1; i >= 0; i--) if (String(list[i].id) === String(store.id)) list.splice(i, 1);
    GAME.state.stores.total = Math.max(0, (GAME.state.stores.total || 0) - 1);
    if (store.city === '广州') GAME.state.stores.gz = Math.max(0, (GAME.state.stores.gz || 0) - 1);
    else if (GAME.state.stores.byCity && GAME.state.stores.byCity[store.city]) GAME.state.stores.byCity[store.city]--;
  } catch (e) {}
  try {
    var cust = GAME && GAME.state && GAME.state.customers;
    if (cust) { if (cust.mix) delete cust.mix[store.id]; if (cust.rep) delete cust.rep[store.id]; }
  } catch (e) {}
  try {
    var plats = GAME && GAME.state && GAME.state.platforms;
    if (plats && Array.isArray(plats.storefronts)) plats.storefronts.forEach(function (f) {
      if (f && String(f.storeId) === String(store.id) && f.status === '营业中') { f.status = '已关店'; f.closedDay = day; }
    });
  } catch (e) {}
  try {
    var deliv = GAME && GAME.state && GAME.state.delivery;
    if (deliv) {
      if (Array.isArray(deliv.orders) && typeof delivCancelOrder === 'function') {
        deliv.orders.filter(function (o) {
          return o && String(o.storeId) === String(store.id)
            && ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0;
        }).forEach(function (o) { try { delivCancelOrder(o.id, 'refused'); } catch (e) {} });
      }
      if (Array.isArray(deliv.riders)) deliv.riders.forEach(function (r) {
        if (r && r.provider === 'self' && String(r.storeId) === String(store.id)) r.storeId = destStores.length ? destStores[0].id : null;
      });
      if (Array.isArray(deliv.zones)) deliv.zones = deliv.zones.filter(function (z) { return !z || String(z.storeId) !== String(store.id); });
      if (deliv._foodByStore) delete deliv._foodByStore[store.id];
    }
  } catch (e) {}
  return { transferred: transferred, released: released };
}
/* ================= 关停前处置加盟店（v2.48） =================
 * 挂这个牌子招牌的加盟店不能跟着招牌一起没了下文：关停前逐店
 * 定去处。换挂行无疆/其他子品牌，公司出换牌费，合同与保证金
 * 照旧；协商解约，公司按合同剩余年数赔一笔，保证金抵欠款后
 * 退还，店摘牌；转让给新加盟商接手，接手后换挂哪块招牌可选
 * （行无疆或任一其他子品牌，默认行无疆，v2.49），转让价归卖
 * 家、欠款从转让价里结清，公司收撮合费，保证金转到新加盟商
 * 名下。签了合同还没开业的也算在内，免得招牌停了合同还挂着。
 * 钱不够整笔拒绝，店、合同、保证金一分不动。 */
function brandFranchiseRawState() {
  try {
    var fr = GAME && GAME.state && GAME.state.franchise;
    return (fr && typeof fr === 'object') ? fr : null;
  } catch (e) { return null; }
}
function brandShutdownFranchiseItems(brandId) {
  var fr = brandFranchiseRawState();
  if (!fr) return [];
  var day = brandDay();
  var partners = Array.isArray(fr.partners) ? fr.partners : [];
  var partnerById = {};
  partners.forEach(function (pt) { if (pt && pt.id) partnerById[pt.id] = pt; });
  var depositOf = function (pt) {
    if (!pt) return 0;
    if (fr.deposits && typeof fr.deposits[pt.id] === 'number') return fr.deposits[pt.id];
    return (typeof pt.deposit === 'number') ? pt.deposit : 0;
  };
  var mkItem = function (store, pt) {
    var fee = pt && typeof pt.fee === 'number' ? pt.fee : 0;
    var termDays = Math.max(365, ((pt && pt.termYears) || 5) * 365);
    var remainRatio = (pt && typeof pt.contractEndDay === 'number' && pt.contractEndDay > 0)
      ? Math.max(0, Math.min(1, (pt.contractEndDay - day) / termDays)) : 0.5;
    var depositHeld = depositOf(pt);
    var arrears = store && typeof store.arrears === 'number' ? store.arrears : 0;
    var rev = store ? (store.lastRev || store.estRev || 0) : 0;
    var transferValue = store
      ? Math.max(50000, Math.round(rev * BRAND_PARAMS.shutdownFranchiseTransferRevK / 10000) * 10000 - arrears) : 0;
    return {
      key: store ? store.id : (pt && pt.id),
      storeId: store ? store.id : null,
      partnerId: pt ? pt.id : (store ? store.partnerId : null),
      name: store ? (store.name || '加盟店')
        : ((pt.city || '') + (pt.zone || '') + '的加盟合同（还没开业）'),
      city: (store && store.city) || (pt && pt.city) || '',
      zone: (store && store.zone) || (pt && pt.zone) || '',
      partnerName: (store && store.partnerName) || '',
      opened: !!store,
      state: store ? (store.state || '营业中') : (pt.stage || '还没开业'),
      fee: fee, depositHeld: depositHeld, arrears: arrears,
      contractEndDay: pt ? (pt.contractEndDay || 0) : 0,
      rebrandCost: store
        ? BRAND_PARAMS.mergeSignPerStore + BRAND_PARAMS.mergeMenuPerStore
        : BRAND_PARAMS.mergeMenuPerStore,
      terminateComp: Math.round(fee * remainRatio * BRAND_PARAMS.shutdownFranchiseCompRatio / 100) * 100,
      depositRefund: Math.max(0, depositHeld - arrears),
      arrearsLeftAfterDeposit: Math.max(0, arrears - depositHeld),
      transferValue: transferValue,
      transferFee: store ? Math.max(BRAND_PARAMS.shutdownFranchiseTransferFeeMin,
        Math.round(transferValue * BRAND_PARAMS.shutdownFranchiseTransferFeeRate)) : 0,
      _store: store, _partner: pt,
    };
  };
  var items = [], coveredPartners = {};
  brandFranchiseStoresRaw().forEach(function (fs) {
    if (!fs || fs.state === '已摘牌' || fs.state === '已关店' || fs.terminatedDay) return;
    if (brandFranchiseStoreBrandId(fs) !== brandId) return;
    var pt = partnerById[fs.partnerId] || null;
    if (pt) coveredPartners[pt.id] = true;
    items.push(mkItem(fs, pt));
  });
  partners.forEach(function (pt) {
    if (!pt || coveredPartners[pt.id]) return;
    if (pt.state === '已解约' || pt.state === '已转让' || pt.stage === '已终止' || pt.terminatedDay) return;
    var ptBrand = pt.brandId || null;
    if (!ptBrand && pt.storeId) {
      var fs0 = null;
      brandFranchiseStoresRaw().forEach(function (x) { if (x && x.id === pt.storeId) fs0 = x; });
      if (fs0) ptBrand = brandFranchiseStoreBrandId(fs0);
    }
    if (ptBrand !== brandId) return;
    items.push(mkItem(null, pt));
  });
  return items;
}
function brandShutdownFranchisePlan(brandId) {
  var b = brandById(brandId);
  if (!b) return { ok: false, reason: '没找到这个牌子。', items: [], count: 0, lines: [] };
  var items = brandShutdownFranchiseItems(brandId).map(function (x) {
    var copy = {}; Object.keys(x).forEach(function (k) { if (k !== '_store' && k !== '_partner') copy[k] = x[k]; });
    return copy;
  });
  var targets = brandState().list.filter(function (t) {
    return t.id !== brandId && t.stage !== 'closed' && t.stage !== 'shelved';
  }).map(function (t) { return { brandId: t.id, name: t.name }; });
  var lines = items.length
    ? ['「' + b.name + '」招牌下还有 ' + items.length + ' 家加盟店（签了合同还没开业的也算）。关停之前逐店定好去处：换挂行无疆、换挂其他子品牌、协商解约赔付，或者转让给新加盟商接手（接手后换挂行无疆或其他子品牌都行）。没处置完，这个牌子关停不了。']
    : ['「' + b.name + '」招牌下没有加盟店，不用先处置加盟店。'];
  items.forEach(function (x) {
    lines.push(x.name + '（' + x.city + x.zone + (x.partnerName ? '，' + x.partnerName : '') + '）：换挂招牌花 ' + brandMoney(x.rebrandCost)
      + '；协商解约赔 ' + brandMoney(x.terminateComp) + '、退保证金 ' + brandMoney(x.depositRefund)
      + (x.arrears ? '（欠款 ' + brandMoney(x.arrears) + ' 先从保证金里抵）' : '')
      + (x.opened ? '；转让约值 ' + brandMoney(x.transferValue) + '，公司收撮合费 ' + brandMoney(x.transferFee) + '。' : '；还没开业，转让不了。'));
  });
  return { ok: true, brandId: brandId, brandName: b.name, items: items, count: items.length, targets: targets, lines: lines };
}
function brandShutdownFranchiseDispose(brandId, key, action, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b) return { ok: false, reason: '没找到这个牌子。' };
  if (b.id === 'main') return { ok: false, reason: '行无疆是集团当家招牌，不用处置它名下的加盟店。' };
  if (b.stage === 'closed' || b.stage === 'shelved') return { ok: false, reason: '「' + b.name + '」已经收起来了。' };
  if (b.frozen) return { ok: false, reason: '这个牌子的钱先停住了，等评审结论再处置加盟店。' };
  var act = { main: 'main', '换挂行无疆': 'main', rebrand: 'rebrand', '换挂其他子品牌': 'rebrand',
    terminate: 'terminate', '协商解约': 'terminate', '协商解约赔付': 'terminate',
    transfer: 'transfer', '转让': 'transfer' }[action];
  if (!act) return { ok: false, reason: '去处只能选换挂行无疆、换挂其他子品牌、协商解约赔付或转让。' };
  var items = brandShutdownFranchiseItems(brandId);
  var item = null;
  items.forEach(function (x) { if (String(x.key) === String(key) || String(x.storeId) === String(key) || String(x.partnerId) === String(key)) item = x; });
  if (!item) return { ok: false, reason: '这家店不在「' + b.name + '」招牌下了，不用再处置。' };
  var fr = brandFranchiseRawState();
  var store = item._store, pt = item._partner, day = brandDay();
  var available = brandBudgetView(b).available;
  var renameStore = function (targetName) {
    if (!store || !store.name) return;
    if (store.name.indexOf(b.name) === 0) store.name = targetName + store.name.slice(b.name.length);
    else if (store.name.indexOf(targetName) !== 0) store.name = targetName + '·' + store.name;
  };
  var finish = function (out) {
    out.remaining = brandShutdownFranchiseItems(brandId).length;
    brandBump();
    return out;
  };
  if (act === 'main' || act === 'rebrand') {
    var targetId = act === 'main' ? 'main' : (opts.targetBrandId || opts.brandId || '');
    if (!targetId || targetId === brandId) return { ok: false, reason: '先选换挂到哪块招牌，不能还挂「' + b.name + '」。' };
    var target = brandById(targetId);
    if (!target) return { ok: false, reason: '没找到要换挂的那块招牌，先确认牌子还在不在。' };
    if (target.stage === 'closed' || target.stage === 'shelved') return { ok: false, reason: '「' + target.name + '」已经收起来了，不能把加盟店换挂过去。' };
    var cost = item.rebrandCost;
    var cashNeeded = Math.max(0, cost - available);
    if (brandCash() < cashNeeded) {
      return { ok: false, reason: '给' + item.name + '换挂「' + target.name + '」招牌要花 ' + brandMoney(cost)
        + '，这个牌子的账上还能花 ' + brandMoney(available) + '，差的 ' + brandMoney(cashNeeded)
        + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。先凑齐钱，店和合同都没动。', cost: cost };
    }
    var _fgRebrand = _brandGateCash(opts, cashNeeded,
      '给' + item.name + '换挂「' + target.name + '」招牌这笔花费');
    if (_fgRebrand) return _fgRebrand;
    var paid = brandPayBill(b, [{ type: '加盟店换挂招牌', amount: cost,
      why: item.name + '从「' + b.name + '」换挂「' + target.name + '」（门头、菜单与培训）' }],
      '加盟店换挂「' + target.name + '」补款');
    if (!paid.ok) { _brandGateRollback(opts, cashNeeded); return { ok: false, reason: paid.reason, cost: cost }; }
    _brandGateCommit(opts, cashNeeded);
    if (store) {
      store.brandId = target.id; store.brandName = target.name; renameStore(target.name);
      if (!Array.isArray(store.brandHistory)) store.brandHistory = [];
      store.brandHistory.push({ day: day, fromBrandId: brandId, toBrandId: target.id, why: '原招牌关停前换挂' });
    }
    if (pt) {
      pt.brandId = target.id; pt.brandName = target.name;
      pt.shutdownDisposition = '换挂「' + target.name + '」';
      (fr.candidates || []).forEach(function (c) {
        if (c && c.id === pt.candId) { c.brandId = target.id; c.brandName = target.name; }
      });
    }
    brandFeed(item.name + '换挂「' + target.name + '」招牌了，合同和保证金照旧，换牌花了 ' + brandMoney(cost) + '。');
    return finish({ ok: true, action: act, store: store, partner: pt, targetBrandId: target.id,
      targetBrandName: target.name, cost: cost, fromBrandAccount: paid.fromBrandAccount, fromCash: paid.fromCash,
      depositHeld: item.depositHeld });
  }
  if (act === 'terminate') {
    if (!pt) return { ok: false, reason: item.name + '找不到对应的加盟合同，先把合同找回来再谈解约。' };
    var comp = item.terminateComp, refund = item.depositRefund;
    var cashNeed2 = Math.max(0, comp - available) + refund;
    if (brandCash() < cashNeed2) {
      return { ok: false, reason: '跟' + item.name + '协商解约要赔 ' + brandMoney(comp) + '、退保证金 ' + brandMoney(refund)
        + '，这个牌子的账上还能花 ' + brandMoney(available) + '，集团现金要出 ' + brandMoney(cashNeed2)
        + '，可账上只有 ' + brandMoney(brandCash()) + '。先凑齐钱，店和合同都没动。', compensation: comp, depositRefund: refund };
    }
    /* 解约现金出口 = 赔付现金差额 + 退保证金，一并过大事门 */
    var _fgTerm = _brandGateCash(opts, cashNeed2,
      '跟' + item.name + '协商解约赔付退保证金这笔花费');
    if (_fgTerm) return _fgTerm;
    var paid2 = comp > 0
      ? brandPayBill(b, [{ type: '加盟解约赔付', amount: comp, why: '「' + b.name + '」关停前跟' + item.name + '协商解约赔付' }],
          '加盟解约赔付补款')
      : { ok: true, fromBrandAccount: 0, fromCash: 0 };
    if (!paid2.ok) { _brandGateRollback(opts, cashNeed2); return { ok: false, reason: paid2.reason, compensation: comp, depositRefund: refund }; }
    _brandGateCommit(opts, cashNeed2);
    var refundPaid = 0, refundPending = 0;
    if (refund > 0) {
      var okRefund = false;
      try { okRefund = GAME.mut.money.spend(refund, '退还加盟保证金（' + item.name + '）') !== false; } catch (e) { okRefund = false; }
      if (okRefund) refundPaid = refund; else refundPending = refund;
    }
    if (store) {
      store.state = '已摘牌'; store.disposition = '协商解约'; store.terminatedDay = day; store.suspendUntil = 0;
      store.arrears = item.arrearsLeftAfterDeposit;
      if (!store.arrears) store.arrearsSinceDay = 0;
      if (store.coach && store.coach.state === '进行中') store.coach.state = '已终止';
      (store.rectifyTasks || []).forEach(function (t) { if (t.state === '待整改' || t.state === '已逾期') t.state = '已取消'; });
    }
    pt.state = '已解约'; pt.stage = '已终止'; pt.terminatedDay = day;
    pt.shutdownDisposition = '协商解约';
    if (fr.deposits) fr.deposits[pt.id] = refundPending;
    (fr.disputes || []).forEach(function (x) {
      if (store && x.storeId === store.id && x.state === '催收中' && !item.arrearsLeftAfterDeposit) x.state = '已结清';
    });
    (fr.regionConflicts || []).forEach(function (x) {
      if (x.state === '待协商' && (x.incomingPartnerId === pt.id || x.existingPartnerId === pt.id)) {
        x.state = '门店已退出'; x.resolvedDay = day;
      }
    });
    if (Array.isArray(fr.ledger)) {
      fr.ledger.push({ day: day, kind: '关停协商解约', amount: -(comp + refundPaid), partnerId: pt.id,
        storeId: store ? store.id : null, ref: '「' + b.name + '」关停前协商解约：赔付' + brandMoney(comp) + '、保证金退还' + brandMoney(refundPaid) });
    }
    brandFeed(item.name + '协商解约了：赔付 ' + brandMoney(comp) + '、保证金退还 ' + brandMoney(refundPaid)
      + (item.arrears ? '（欠款 ' + brandMoney(Math.min(item.arrears, item.depositHeld)) + ' 已从保证金里抵）' : '') + '，招牌摘下。');
    return finish({ ok: true, action: act, store: store, partner: pt, compensation: comp,
      depositHeld: item.depositHeld, depositRefund: refundPaid, refundPending: refundPending,
      arrearsOffset: Math.min(item.arrears, item.depositHeld), arrearsLeft: item.arrearsLeftAfterDeposit,
      fromBrandAccount: paid2.fromBrandAccount, fromCash: paid2.fromCash + refundPaid });
  }
  /* 转让：新加盟商接手，接手后换挂哪块招牌可选（行无疆或任一
   * 其他子品牌，默认行无疆），店照常营业。招牌先验明再动钱，
   * 选错了整笔拒绝，店、合同、保证金一分不动。 */
  if (!store || !pt) return { ok: false, reason: item.name + '还没开业，转让不了；换挂招牌或者协商解约。' };
  if (store.state !== '营业中') return { ok: false, reason: item.name + '眼下不在营业，转让先停一停；换挂招牌或者协商解约。' };
  var transferTargetId = opts.targetBrandId || opts.brandId || 'main';
  if (transferTargetId === brandId) {
    return { ok: false, reason: '转让接手后不能还挂「' + b.name + '」，这个牌子正要关停；选行无疆或其他子品牌。' };
  }
  var transferTarget = brandById(transferTargetId);
  if (!transferTarget) return { ok: false, reason: '没找到转让后要换挂的那块招牌，先确认牌子还在不在，店和合同都没动。' };
  if (transferTarget.stage === 'closed' || transferTarget.stage === 'shelved') {
    return { ok: false, reason: '「' + transferTarget.name + '」已经收起来了，转让接手后不能换挂过去，店和合同都没动。' };
  }
  var buyerNames = ['陈国强', '刘建军', '张秀英', '王志明', '李春花', '黄伟杰', '吴美玲', '郑文斌'];
  var hash = 0; String(store.id).split('').forEach(function (ch) { hash = (hash * 31 + ch.charCodeAt(0)) | 0; });
  var buyerName = opts.buyerName || buyerNames[Math.abs(hash) % buyerNames.length];
  /* 转让价钳在约值的三倍内（v2.85 疑似6）：界面不传价，内部口
   * 传个天文数字也不能把撮合费撑成一笔横财。 */
  var price = (typeof opts.price === 'number' && isFinite(opts.price) && opts.price > 0)
    ? Math.min(Math.round(opts.price), Math.max(item.transferValue, 1) * 3) : item.transferValue;
  var serviceFee = Math.max(BRAND_PARAMS.shutdownFranchiseTransferFeeMin,
    Math.round(price * BRAND_PARAMS.shutdownFranchiseTransferFeeRate));
  var arrearsSettled = Math.min(item.arrears, price);
  if (arrearsSettled > 0) {
    try { GAME.mut.money.earn(arrearsSettled, '加盟店转让欠款结清'); } catch (e) {}
  }
  try { GAME.mut.money.earn(serviceFee, '加盟店转让撮合费收入'); } catch (e) {}
  fr.seq = (typeof fr.seq === 'number' ? fr.seq : 0) + 1;
  var buyerCandId = 'FRC' + fr.seq;
  if (Array.isArray(fr.candidates)) {
    fr.candidates.push({ id: buyerCandId, name: buyerName, city: store.city, zone: store.zone,
      state: '已签约', source: '加盟店转让', brandId: transferTarget.id, brandName: transferTarget.name });
  }
  fr.seq += 1;
  var newPt = {};
  Object.keys(pt).forEach(function (k) { newPt[k] = pt[k]; });
  newPt.id = 'FRP' + fr.seq; newPt.candId = buyerCandId;
  newPt.contractId = 'FR-HT-' + fr.seq; newPt.signedDay = day;
  newPt.brandId = transferTarget.id; newPt.brandName = transferTarget.name;
  newPt.state = '履约中'; newPt.stage = '已开业'; newPt.storeId = store.id;
  newPt.terminatedDay = 0; newPt.transferFrom = pt.id;
  newPt.shutdownDisposition = '转让接手并换挂「' + transferTarget.name + '」';
  if (!Array.isArray(fr.partners)) fr.partners = [];
  fr.partners.push(newPt);
  if (!fr.deposits) fr.deposits = {};
  fr.deposits[newPt.id] = item.depositHeld;
  fr.deposits[pt.id] = 0;
  pt.state = '已转让'; pt.stage = '已终止'; pt.terminatedDay = day;
  pt.shutdownDisposition = '转让给' + buyerName;
  store.partnerId = newPt.id; store.partnerName = buyerName;
  store.brandId = transferTarget.id; store.brandName = transferTarget.name; renameStore(transferTarget.name);
  store.arrears = Math.max(0, item.arrears - arrearsSettled);
  if (!store.arrears) store.arrearsSinceDay = 0;
  if (!Array.isArray(store.brandHistory)) store.brandHistory = [];
  store.brandHistory.push({ day: day, fromBrandId: brandId, toBrandId: transferTarget.id, why: '原招牌关停前转让并换挂' });
  /* 转让挂牌上记的店名与招牌跟着换，免得挂牌还挂着旧招牌 */
  (fr.transfers || []).forEach(function (x) {
    if (x && String(x.storeId) === String(store.id) && x.state === '挂牌中') {
      x.storeName = store.name;
      if ('brandId' in x) x.brandId = transferTarget.id;
      if ('brandName' in x) x.brandName = transferTarget.name;
    }
  });
  (fr.disputes || []).forEach(function (x) {
    if (x.storeId === store.id && x.state === '催收中' && !store.arrears) x.state = '已结清';
  });
  if (Array.isArray(fr.ledger)) {
    if (arrearsSettled > 0) fr.ledger.push({ day: day, kind: '转让欠款结清', amount: arrearsSettled, partnerId: pt.id, storeId: store.id, ref: store.name + '转让前欠款结清' });
    fr.ledger.push({ day: day, kind: '转让撮合费', amount: serviceFee, partnerId: pt.id, storeId: store.id, ref: store.name + '转让给' + buyerName + '·转让价' + brandMoney(price) });
  }
  brandFeed(store.name + '转让给' + buyerName + '接手了，换挂「' + transferTarget.name + '」招牌照常营业；转让价 ' + brandMoney(price)
    + ' 归原加盟商，公司收撮合费 ' + brandMoney(serviceFee)
    + (arrearsSettled ? '，欠款 ' + brandMoney(arrearsSettled) + ' 已从转让价里结清' : '') + '，保证金转到新加盟商名下。');
  return finish({ ok: true, action: act, store: store, partner: newPt, oldPartner: pt, buyerName: buyerName,
    price: price, serviceFee: serviceFee, arrearsSettled: arrearsSettled, depositHeld: item.depositHeld,
    targetBrandId: transferTarget.id, targetBrandName: transferTarget.name });
}
function brandShutdownPreview(brandId) {
  var P = BRAND_PARAMS;
  var b = brandById(brandId);
  var pv = { ok: false, reasons: [], brandId: brandId };
  if (!b) { pv.reasons.push('没找到这个牌子。'); return pv; }
  if (b.id === 'main') { pv.reasons.push('行无疆是集团当家招牌，不能关停。'); return pv; }
  pv.brand = b;
  if (b.stage === 'closed') pv.reasons.push('「' + b.name + '」已经停牌了。');
  if (b.stage === 'shelved') pv.reasons.push('「' + b.name + '」已经收着了，没有店在开，不用再关停。');
  if (b.frozen) pv.reasons.push('这个牌子的钱先停住了，等评审结论再谈关停。');
  if (b.approvalStatus === '待审批') pv.reasons.push('立项还在审批中，先等审批结论。');
  var stores = brandStoresRaw(b);
  pv.stores = stores.map(function (s) { return brandStoreCloseCost(b, s); });
  pv.storeCount = stores.length;
  pv.penalty = pv.stores.reduce(function (s, x) { return s + x.penalty; }, 0);
  pv.severance = pv.stores.reduce(function (s, x) { return s + x.severance; }, 0);
  pv.recovery = pv.stores.reduce(function (s, x) { return s + x.recovery; }, 0);
  pv.staff = pv.stores.reduce(function (s, x) { return s + x.staff; }, 0);
  pv.windDown = P.shutdownWindDownBase + P.shutdownWindDownPerStore * stores.length;
  var day = brandDay();
  pv.licenses = brandActiveLicenses(b.id).map(function (lic) {
    var remainRatio = Math.max(0, (lic.endDay - day)) / P.licenseTermDays;
    return {
      licenseId: lic.id, licensee: lic.licensee, city: lic.city,
      compensation: Math.round(lic.upfrontFee * remainRatio * P.shutdownLicenseCompRatio),
      depositRefund: lic.depositHeld || 0,
    };
  });
  pv.licenseCompensation = pv.licenses.reduce(function (s, x) { return s + x.compensation; }, 0);
  pv.depositRefunds = pv.licenses.reduce(function (s, x) { return s + x.depositRefund; }, 0);
  var frPlan = brandShutdownFranchisePlan(b.id);
  pv.franchiseStores = frPlan.items;
  pv.franchiseCount = frPlan.count;
  if (frPlan.count > 0) {
    pv.reasons.push('「' + b.name + '」招牌下还有 ' + frPlan.count + ' 家加盟店没定去处（'
      + frPlan.items.map(function (x) { return x.name; }).join('、')
      + '）。先逐店定好换挂行无疆、换挂其他子品牌、协商解约赔付还是转让，处置完才能关停。');
  }
  pv.gross = pv.penalty + pv.severance + pv.windDown + pv.licenseCompensation;
  pv.netCost = pv.gross - pv.recovery + pv.depositRefunds;
  var available = brandBudgetView(b).available;
  pv.available = available;
  pv.fromBrandAccount = Math.min(pv.gross, available);
  pv.fromCash = pv.gross - pv.fromBrandAccount;
  pv.cashNeeded = pv.fromCash + pv.depositRefunds;
  pv.shortfall = Math.max(0, pv.cashNeeded - brandCash());
  if (pv.shortfall > 0) {
    pv.reasons.push('关停「' + b.name + '」要先付 ' + brandMoney(pv.gross)
      + (pv.depositRefunds ? '、退授权保证金 ' + brandMoney(pv.depositRefunds) : '')
      + '，这个牌子的账上还能花 ' + brandMoney(available) + '、集团现金 ' + brandMoney(brandCash())
      + '，还差 ' + brandMoney(pv.shortfall) + '，等账上有钱再关停。');
  }
  pv.lines = [
    '关停「' + b.name + '」：' + pv.storeCount + ' 家店全部关门，赔租约违约金 ' + brandMoney(pv.penalty)
      + '、员工安置 ' + brandMoney(pv.severance) + '（' + pv.staff + ' 人，一半转到集团其他店、其余协商解除），招牌收尾花 ' + brandMoney(pv.windDown)
      + '，设备回收 ' + brandMoney(pv.recovery) + ' 进这个牌子的账。',
  ];
  if (pv.licenses.length) {
    pv.lines.push('这个招牌还授权给 ' + pv.licenses.length + ' 家在用，关停要赔对方共 ' + brandMoney(pv.licenseCompensation)
      + ' 并退还保证金 ' + brandMoney(pv.depositRefunds) + '，授权随之收回。');
  }
  if (pv.franchiseCount) pv.lines.push('招牌下 ' + pv.franchiseCount + ' 家加盟店还没定去处，处置完才能关停。');
  pv.lines.push('钱先花这个牌子账上的（还能花 ' + brandMoney(available) + '），差的 ' + brandMoney(pv.fromCash) + ' 从集团现金补；净花约 ' + brandMoney(pv.netCost) + '。商标留着，以后想再做这个招牌还在。');
  if (pv.cashNeeded >= 500000) {
    pv.lines.push('从集团现金出的这笔不小，要先上会定下来（老板退居二线时要他亲手拍板），定不下来一分不动。');
  }
  pv.ok = pv.reasons.length === 0;
  return pv;
}
function brandShutdownBrand(brandId, opts) {
  opts = opts || {};
  var pv = brandShutdownPreview(brandId);
  if (!pv.ok) return { ok: false, reason: pv.reasons.join(''), preview: pv };
  var b = pv.brand;
  var day = brandDay();
  var stores = brandStoresRaw(b).slice();
  var bill = [
    { type: '关停租约违约金', amount: pv.penalty, why: '「' + b.name + '」' + pv.storeCount + ' 家店提前解约违约金（押金不退）' },
    { type: '关停员工安置', amount: pv.severance, why: '「' + b.name + '」' + pv.staff + ' 名员工安置' },
    { type: '招牌收尾', amount: pv.windDown, why: '「' + b.name + '」商标、合同与供应商了结' },
  ].filter(function (x) { return x.amount > 0; });
  if (pv.licenseCompensation > 0) {
    bill.push({ type: '授权赔偿', amount: pv.licenseCompensation, why: '关停「' + b.name + '」，赔借招牌开店的对方' });
  }
  /* 关停现金出口 = 补款差额 + 退授权保证金，一并过大事门（v2.81） */
  var _fgShut = _brandGateCash(opts, pv.cashNeeded, '关停「' + b.name + '」这笔花费');
  if (_fgShut) { _fgShut.preview = pv; return _fgShut; }
  var paid = brandPayBill(b, bill, '关停「' + b.name + '」补款');
  if (!paid.ok) { _brandGateRollback(opts, pv.cashNeeded); return { ok: false, reason: paid.reason, preview: pv }; }
  _brandGateCommit(opts, pv.cashNeeded);
  if (pv.recovery > 0) {
    b.budget.spent -= pv.recovery;
    brandLedgerPush(b, { type: '关停设备回收', amount: -pv.recovery, why: '「' + b.name + '」各店设备回收进这个牌子的账' });
  }
  /* 授权了结：保证金退还、授权收回 */
  pv.licenses.forEach(function (x) {
    var lic = null;
    brandLicenseListRaw().forEach(function (l) { if (l.id === x.licenseId) lic = l; });
    if (!lic) return;
    if (x.depositRefund > 0) {
      var okRefund = false;
      try { okRefund = GAME.mut.money.spend(x.depositRefund, '退还「' + b.name + '」授权保证金（' + lic.licensee + '）'); } catch (e) { okRefund = false; }
      if (!okRefund) lic.refundDue = (lic.refundDue || 0) + x.depositRefund;
    }
    lic.depositHeld = 0;
    lic.state = '随招牌关停了结';
    lic.endedDay = day;
    brandLicenseCandCooldown(lic.licensee, day);
    brandLicenseLedgerPush(lic, '关停了结', -x.compensation, '招牌关停，赔 ' + brandMoney(x.compensation) + '、保证金退还，授权收回');
  });
  var destStores = [];
  try {
    destStores = ((GAME.state.stores && GAME.state.stores.list) || []).filter(function (s) {
      return s && brandStoreBrandId(s) !== b.id
        && !stores.some(function (x) { return String(x.id) === String(s.id); });
    });
  } catch (e) { destStores = []; }
  var transferred = 0, released = 0;
  stores.forEach(function (s) {
    var r = brandRemoveStoreFromGroup(s, destStores);
    transferred += r.transferred; released += r.released;
    if (!Array.isArray(b.closedStores)) b.closedStores = [];
    var cost = brandStoreCloseCost(b, s);
    b.closedStores.push({
      storeId: s.id, name: s.name, city: s.city, zone: s.zone, closedDay: day,
      penalty: cost.penalty, severance: cost.severance, recovery: cost.recovery,
      netCost: cost.penalty + cost.severance - cost.recovery, transferred: r.transferred, released: r.released,
      why: '牌子关停',
    });
    if (b.storeWatch) delete b.storeWatch[String(s.id)];
  });
  brandCopyRecords(b).forEach(function (r) { if (r && !r.closedDay) r.closedDay = day; });
  if (b.firstStore && b.firstStore.status === '已开业') { b.firstStore.status = '已关店'; b.firstStore.closedDay = day; }
  if (b.headEmpId) {
    var head = brandEmpById(b.headEmpId);
    b.headHistory.push({ empId: b.headEmpId, name: head ? head.name : String(b.headEmpId), fromDay: b.headSinceDay, toDay: day, why: '牌子关停' });
    b.headEmpId = null; b.headSinceDay = null;
  }
  b.storeIds = [];
  b.stage = 'closed';
  b.closedDay = day;
  b.tmStatus = 'shelved';
  if (b.memberLink) b.memberLink.joined = false;
  brandValueTickDay(b, day);
  brandBump();
  brandFeed('「' + b.name + '」关停了：' + pv.storeCount + ' 家店关门，净花 ' + brandMoney(pv.netCost)
    + '，' + transferred + ' 名员工转到集团其他店、' + released + ' 名协商解除。商标留着。');
  return {
    ok: true, brand: b, preview: pv, netCost: pv.netCost, gross: pv.gross, recovery: pv.recovery,
    fromBrandAccount: paid.fromBrandAccount, fromCash: paid.fromCash,
    depositRefunds: pv.depositRefunds, transferred: transferred, released: released, storeCount: 0,
  };
}
function brandMergePreview(fromId, toId) {
  var P = BRAND_PARAMS;
  var from = brandById(fromId), to = brandById(toId);
  var pv = { ok: false, reasons: [], fromId: fromId, toId: toId };
  if (!from || !to) { pv.reasons.push('没找到要合并的牌子。'); return pv; }
  pv.from = from; pv.to = to;
  if (from.id === 'main') pv.reasons.push('行无疆是集团当家招牌，不能并进别的牌子。');
  if (from.id === to.id) pv.reasons.push('同一个牌子不用合并。');
  if (from.stage === 'closed' || from.stage === 'shelved') pv.reasons.push('「' + from.name + '」已经收起来了，没什么可并的。');
  if (to.stage === 'closed' || to.stage === 'shelved') pv.reasons.push('「' + to.name + '」已经收起来了，店并过去也没人管。');
  if (from.frozen) pv.reasons.push('「' + from.name + '」的钱先停住了，等评审结论再谈合并。');
  if (to.frozen) pv.reasons.push('「' + to.name + '」的钱先停住了，等评审结论再谈合并，不能借合并把店并过去长大。');
  var fromStores = brandStoresRaw(from), toStores = brandStoresRaw(to);
  if (to.id !== 'main' && !toStores.length) pv.reasons.push('「' + to.name + '」还没开出店来，先让它站稳再接店。');
  pv.fromStoreCount = fromStores.length;
  pv.toStoreCount = toStores.length;
  pv.stores = fromStores.map(function (s) { return { storeId: s.id, name: s.name, city: s.city, zone: s.zone }; });
  pv.signCost = P.mergeSignPerStore * fromStores.length;
  pv.menuCost = P.mergeMenuPerStore * fromStores.length;
  pv.trademarkFee = P.mergeTrademarkFee;
  pv.licenses = brandActiveLicenses(from.id).map(function (lic) {
    return { licenseId: lic.id, licensee: lic.licensee, city: lic.city };
  });
  pv.licenseFee = P.mergeLicenseFee * pv.licenses.length;
  pv.franchiseCount = brandFranchiseCountFor(from.id); // 加盟店跟着换招牌，不另收费（合同照旧）
  pv.totalCost = pv.signCost + pv.menuCost + pv.trademarkFee + pv.licenseFee;
  var available = brandBudgetView(from).available;
  pv.available = available;
  pv.fromBrandAccount = Math.min(pv.totalCost, available);
  pv.fromCash = pv.totalCost - pv.fromBrandAccount;
  pv.shortfall = Math.max(0, pv.fromCash - brandCash());
  if (pv.shortfall > 0) {
    pv.reasons.push('把「' + from.name + '」并进「' + to.name + '」要花 ' + brandMoney(pv.totalCost)
      + '，「' + from.name + '」账上还能花 ' + brandMoney(available) + '、集团现金 ' + brandMoney(brandCash())
      + '，还差 ' + brandMoney(pv.shortfall) + '。');
  }
  /* 合并后定位如何，拍板前明说（v2.78）：按留下的招牌的
   * 打法走，好处按店数摊，等待期取两边更严的。 */
  var _ms = (to.id !== 'main')
    ? brandMergeStanceCalc(to, pv.toStoreCount, from, pv.fromStoreCount, brandDay())
    : null;
  pv.stanceKey = _ms ? _ms.key : 'steady';
  pv.stanceLabel = _ms ? _ms.label : '照旧';
  pv.stanceFactorNow = _ms ? _ms.factorNow : 1;
  pv.stanceTargetFactor = _ms ? _ms.targetFactor : 1;
  pv.stanceRepDelta = _ms ? _ms.repDelta : 0;
  pv.stanceCooldownLeft = _ms ? _ms.cooldownLeft : 0;
  pv.stanceAdaptDays = _ms ? _ms.adaptDays : 0;
  pv.stanceDiluted = _ms ? _ms.diluted : false;
  pv.stanceTicketFactor = _ms ? _ms.ticketFactor : 1;
  var _stanceLine;
  if (!_ms) {
    var _fromStance = brandStanceOf(from);
    _stanceLine = '合并后店按行无疆照旧打法走，行无疆的打法不动'
      + (_fromStance.key !== 'steady'
        ? '；「' + from.name + '」原先走' + _fromStance.label + '的那份来客好处不再带过去。'
        : '。');
  } else if (_ms.key === 'steady' && Math.abs(_ms.factorNow - 1) < 0.0005
      && _ms.dupKey === 'steady') {
    _stanceLine = '合并后「' + to.name + '」还是照旧打法，客人一单的价钱不变'
      + (_ms.cooldownLeft > 0
        ? '；两边上回换打法还没满四周，合并后还要等 ' + _ms.cooldownLeft + ' 天才能再调整打法，合并不会把这段等待抹掉。'
        : '；合并完想调整打法不用再等。');
  } else {
    _stanceLine = '合并后按「' + to.name + '」眼下走的' + _ms.label + '打法走，「' + from.name
      + '」的店换招牌后也照这个打法卖'
      + (_ms.dupKey !== _ms.key
        ? '，「' + from.name + '」原先走' + _ms.dupLabel + '的那份好处随客人适应慢慢退掉'
        : '')
      + '。来客、美誉与客人一单价钱的好处都按两边店数摊到全部店上：眼下日常来客比寻常' + brandPctText(_ms.factorNow)
      + (Math.abs(_ms.targetFactor - _ms.factorNow) >= 0.0005
        ? '，客人适应 ' + _ms.adaptDays + ' 天后走到比寻常' + brandPctText(_ms.targetFactor)
        : '，之后大体就这个数')
      + (_ms.repDelta > 0 ? '，美誉度慢慢往上涨' : _ms.repDelta < 0 ? '，美誉度慢慢往下掉' : '')
      + '。'
      + (_ms.diluted
        ? '「' + to.name + '」原先那份好处摊到更多店上，每家店分到的比原来少；想让全部店都按足份打法走，等能调整时按全部店数再花一回换菜单价签培训的钱。'
        : '')
      + (_ms.cooldownLeft > 0
        ? '两边上回换打法还没满四周，合并后还要等 ' + _ms.cooldownLeft + ' 天才能再调整打法，合并不会把这段等待抹掉。'
        : '合并完想调整打法不用再等。');
  }
  pv.lines = [
    '把「' + from.name + '」并进「' + to.name + '」：' + pv.fromStoreCount + ' 家店换上「' + to.name + '」的招牌接着开，'
      + '换招牌门头 ' + brandMoney(pv.signCost) + '、菜单与培训换过来 ' + brandMoney(pv.menuCost)
      + '、商标过户 ' + brandMoney(pv.trademarkFee)
      + (pv.licenses.length ? '、' + pv.licenses.length + ' 份授权合同跟着换招牌花 ' + brandMoney(pv.licenseFee) : '')
      + '，一共 ' + brandMoney(pv.totalCost) + '。'
      + (pv.franchiseCount ? '挂「' + from.name + '」招牌的 ' + pv.franchiseCount + ' 家加盟店也跟着换上「' + to.name + '」的招牌，合同照旧。' : ''),
    '「' + from.name + '」账上的钱、攒下的名气都并到「' + to.name + '」名下，原招牌停用；钱先花「' + from.name + '」账上的，差的 '
      + brandMoney(pv.fromCash) + ' 从集团现金补。',
    _stanceLine,
  ];
  if (pv.fromCash >= 500000) {
    pv.lines.push('从集团现金补的这笔不小，要先上会定下来（老板退居二线时要他亲手拍板），定不下来一分不动。');
  }
  pv.ok = pv.reasons.length === 0;
  return pv;
}
function brandMergeBrand(fromId, toId, opts) {
  opts = opts || {};
  var pv = brandMergePreview(fromId, toId);
  if (!pv.ok) return { ok: false, reason: pv.reasons.join(''), preview: pv };
  var from = pv.from, to = pv.to;
  var day = brandDay();
  var fromStores = brandStoresRaw(from).slice();
  var toStoreCountBefore = brandStoresRaw(to).length;
  var bill = [
    { type: '合并换招牌', amount: pv.signCost, why: '「' + from.name + '」' + pv.fromStoreCount + ' 家店换上「' + to.name + '」招牌门头' },
    { type: '合并菜单培训', amount: pv.menuCost, why: '「' + from.name + '」各店菜单与培训换成「' + to.name + '」的' },
    { type: '商标过户', amount: pv.trademarkFee, why: '「' + from.name + '」商标过户到「' + to.name + '」名下' },
  ].filter(function (x) { return x.amount > 0; });
  if (pv.licenseFee > 0) bill.push({ type: '授权合同换招牌', amount: pv.licenseFee, why: '「' + from.name + '」授权合同跟着换成「' + to.name + '」' });
  /* 合并现金差额过大事门（v2.81，同定位口径）：满线先上会、
   * 退居二线亲手拍板、近 30 天同类聚合，拆单绕不过去 */
  var _fgMerge = _brandGateCash(opts, pv.fromCash,
    '把「' + from.name + '」并进「' + to.name + '」这笔花费');
  if (_fgMerge) { _fgMerge.preview = pv; return _fgMerge; }
  var paid = brandPayBill(from, bill, '把「' + from.name + '」并进「' + to.name + '」补款');
  if (!paid.ok) { _brandGateRollback(opts, pv.fromCash); return { ok: false, reason: paid.reason, preview: pv }; }
  _brandGateCommit(opts, pv.fromCash);
  /* 定位按预检同一口径留（v2.78），店换招牌前先算好：
   * 按「to」的打法走、好处按店数摊、等待取更严的。并进
   * 行无疆则按行无疆照旧走，原打法不带过去。 */
  var _mergeStance = (to.id !== 'main')
    ? brandMergeStanceCalc(to, pv.toStoreCount, from, pv.fromStoreCount, day)
    : null;
  if (_mergeStance) to.stance = _mergeStance.stance;
  /* 店换招牌接着开 */
  fromStores.forEach(function (s) {
    s.brandId = to.id;
    if (s.name && s.name.indexOf(from.name) === 0) s.name = to.name + s.name.slice(from.name.length);
    else if (s.name && s.name.indexOf(to.name) !== 0) s.name = to.name + '·' + s.name;
    if (!to.storeIds.some(function (id) { return String(id) === String(s.id); })) to.storeIds.push(s.id);
  });
  /* 家底按店数加权并过去，营销劲头与累计投入相加 */
  var fa = brandAssetEnsure(from, day), ta = brandAssetEnsure(to, day);
  var wFrom = Math.max(1, pv.fromStoreCount), wTo = Math.max(1, toStoreCountBefore);
  ta.awareness = Math.round(brandClamp((ta.awareness * wTo + fa.awareness * wFrom) / (wTo + wFrom), 0, 100) * 100) / 100;
  ta.reputation = Math.round(brandClamp((ta.reputation * wTo + fa.reputation * wFrom) / (wTo + wFrom), 0, 100) * 100) / 100;
  ta.mktStock = Math.min(BRAND_PARAMS.assetMktStockCap, (ta.mktStock || 0) + (fa.mktStock || 0));
  ta.marketingTotal = (ta.marketingTotal || 0) + (fa.marketingTotal || 0);
  var lastH = ta.history[ta.history.length - 1];
  if (lastH && lastH.day === day) { lastH.awareness = ta.awareness; lastH.reputation = ta.reputation; }
  /* 品牌账并过去：批额/到账/已花与流水都走，原牌子账清零留痕 */
  if (to.id !== 'main') {
    to.budget.approved += from.budget.approved;
    to.budget.funded += from.budget.funded;
    to.budget.spent += from.budget.spent;
    to.budget.stageCap = Math.max(to.budget.stageCap || 0, to.budget.approved, to.budget.spent);
    to.budget.ledger = (to.budget.ledger || []).concat(from.budget.ledger || []);
    brandLedgerPush(to, { type: '合并并入', amount: 0, why: '「' + from.name + '」并进「' + to.name + '」，账目一并过来' });
  } else {
    /* 并进集团当家招牌：账上还没花完的钱回到集团现金，已花的留痕 */
    var back = brandBudgetView(from).available;
    if (back > 0) {
      try { GAME.mut.money.earn(back, '「' + from.name + '」并进行无疆，账上余钱回集团'); } catch (e) {}
    }
    pv.cashBack = back;
  }
  brandLedgerPush(from, { type: '合并并出', amount: 0, why: '「' + from.name + '」并进「' + to.name + '」，账目一并过去' });
  var fromLedger = from.budget.ledger;
  from.budget = { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: fromLedger };
  /* 加盟店跟着换招牌：归属与店名一起改，合同与账照旧（v2.47） */
  brandFranchiseStoresRaw().forEach(function (fs) {
    if (!fs || brandFranchiseStoreBrandId(fs) !== from.id) return;
    fs.brandId = to.id; fs.brandName = to.name;
    if (fs.name && fs.name.indexOf(from.name) === 0) fs.name = to.name + fs.name.slice(from.name.length);
  });
  try {
    var frMerge = GAME.state.franchise || {};
    (frMerge.partners || []).forEach(function (pt) {
      if (pt && pt.brandId === from.id) { pt.brandId = to.id; pt.brandName = to.name; }
    });
    /* v2.48 合并补齐：想加盟的人、招商期次、转让挂牌上的招牌
     * 也跟着换，不留在停用的牌子上，之后签约/成交都认新招牌 */
    (frMerge.candidates || []).forEach(function (c) {
      if (c && c.brandId === from.id && c.state !== '已签约' && c.state !== '已淘汰') {
        c.brandId = to.id; c.brandName = to.name;
      }
    });
    (frMerge.quota || []).forEach(function (q) {
      if (q && q.brandId === from.id) { q.brandId = to.id; q.brandName = to.name; }
    });
    (frMerge.transfers || []).forEach(function (tr) {
      if (tr && tr.state === '挂牌中' && tr.storeName && tr.storeName.indexOf(from.name) === 0) {
        tr.storeName = to.name + tr.storeName.slice(from.name.length);
      }
    });
  } catch (e) {}
  /* 授权合同跟着换招牌 */
  pv.licenses.forEach(function (x) {
    brandLicenseListRaw().forEach(function (lic) {
      if (lic.id === x.licenseId) {
        lic.brandId = to.id;
        brandLicenseLedgerPush(lic, '换招牌', 0, '「' + from.name + '」并进「' + to.name + '」，授权招牌跟着换');
      }
    });
  });
  if (from.headEmpId) {
    var head = brandEmpById(from.headEmpId);
    from.headHistory.push({ empId: from.headEmpId, name: head ? head.name : String(from.headEmpId), fromDay: from.headSinceDay, toDay: day, why: '牌子合并' });
    from.headEmpId = null; from.headSinceDay = null;
  }
  if (from.memberLink && from.memberLink.joined && to.memberLink && !to.memberLink.joined) {
    to.memberLink.joined = true;
    to.memberLink.joinedDay = from.memberLink.joinedDay;
  }
  if (from.memberLink) from.memberLink.joined = false;
  from.storeIds = [];
  from.stage = 'closed';
  from.closedDay = day;
  from.mergedInto = to.id;
  from.mergedDay = day;
  from.tmStatus = 'shelved';
  var toCount = brandStoresRaw(to).length;
  if (to.id !== 'main' && toCount >= BRAND_PARAMS.copyScaleStores && to.stage === 'replicate') to.stage = 'scale';
  brandValueTickDay(from, day);
  brandValueTickDay(to, day);
  brandBump();
  brandFeed('「' + from.name + '」并进「' + to.name + '」了：' + pv.fromStoreCount + ' 家店换上新招牌接着开，一共花了 '
    + brandMoney(pv.totalCost) + '，「' + to.name + '」现在 ' + toCount + ' 家店。'
    + (_mergeStance && _mergeStance.key !== 'steady'
      ? '合并后按「' + to.name + '」走的' + _mergeStance.label + '打法卖，来客好处摊到全部店上。'
      : _mergeStance && _mergeStance.cooldownLeft > 0
        ? '合并后还要等 ' + _mergeStance.cooldownLeft + ' 天才能再调整打法。'
        : ''));
  return {
    ok: true, from: from, to: to, preview: pv, totalCost: pv.totalCost,
    fromBrandAccount: paid.fromBrandAccount, fromCash: paid.fromCash,
    cashBack: pv.cashBack || 0, storeCount: toCount,
    stanceKey: pv.stanceKey, stanceLabel: pv.stanceLabel,
    stanceFactorNow: pv.stanceFactorNow, stanceTargetFactor: pv.stanceTargetFactor,
    stanceCooldownLeft: pv.stanceCooldownLeft, stanceAdaptDays: pv.stanceAdaptDays,
  };
}

/* ================= 把招牌授权给别人用（v2.46） =================
 * 对方自己出钱开店、自己担盈亏，只借这块招牌：签约收一
 * 笔授权费真到账，另收品控保证金先押着（不算收入，合同
 * 干净结束时退还）；对方生意按比例分成，每 30 天结一次
 * 真到账；每 90 天派人品控巡检（真花钱），不过先警告并
 * 从保证金扣钱、给 30 天整改，再不过收回招牌，保证金抵
 * 违约金后余款退还。这跟加盟不是一回事：加盟店按集团的
 * 店型开、进加盟的账；授权店是别人的店，不进加盟店数、
 * 分成不进加盟账，两边不双计。 */
function brandLicenseDomainRepair(st) {
  if (!Array.isArray(st.licenses)) st.licenses = [];
  st.licenses = st.licenses.filter(function (lic) {
    return lic && typeof lic === 'object' && !Array.isArray(lic);
  });
  if (!_brandFin(st.licenseSeq) || st.licenseSeq < 0) st.licenseSeq = st.licenses.length;
  if (!Array.isArray(st.licenseLedger)) st.licenseLedger = [];
  /* v2.47 名单换批：旧档从读档这天起算一批，眼下这批人不变，
   * 90 天后换下一批；退出过的人记个日子，隔一批才再来谈。 */
  if (!_brandFin(st.licenseCandGen) || st.licenseCandGen < 0) st.licenseCandGen = 0;
  if (!_brandFin(st.licenseCandRefreshDay)) {
    st.licenseCandRefreshDay = brandDay() + BRAND_PARAMS.licenseCandRefreshDays;
  }
  if (!st.licenseCandCooldown || typeof st.licenseCandCooldown !== 'object' || Array.isArray(st.licenseCandCooldown)) {
    st.licenseCandCooldown = {};
  }
  st.licenses.forEach(function (lic) {
    if (!lic || typeof lic !== 'object') return;
    if (!lic.state) lic.state = '营业中';
    if (!_brandFin(lic.depositHeld)) lic.depositHeld = 0;
    if (!_brandFin(lic.accruedRoyalty)) lic.accruedRoyalty = 0;
    if (!_brandFin(lic.accruedRevenue)) lic.accruedRevenue = 0;
    if (!_brandFin(lic.quality)) lic.quality = 70;
    if (!_brandFin(lic.diligence)) lic.diligence = 70;
    if (!_brandFin(lic.warnings)) lic.warnings = 0;
    if (!_brandFin(lic.lastDay)) lic.lastDay = (_brandFin(lic.startDay) ? lic.startDay : brandDay());
    if (!_brandFin(lic.nextSettleDay)) lic.nextSettleDay = lic.lastDay + BRAND_PARAMS.licenseSettleDays;
    if (!_brandFin(lic.nextInspectDay)) lic.nextInspectDay = lic.lastDay + BRAND_PARAMS.licenseInspectDays;
    if (!_brandFin(lic.lastInspectDay)) lic.lastInspectDay = null;
    if (!Array.isArray(lic.inspectHistory)) lic.inspectHistory = [];
    if (!Array.isArray(lic.ledger)) lic.ledger = [];
    if (!lic.totals || typeof lic.totals !== 'object') {
      lic.totals = { fee: lic.upfrontFee || 0, royalty: 0, fines: 0, penalties: 0, revenue: 0 };
    }
    if (!_brandFin(lic.refundDue)) lic.refundDue = 0;
  });
  return st;
}
function brandLicenseLedgerPush(lic, type, amount, why) {
  var day = brandDay();
  var entry = { day: day, licenseId: lic.id, brandId: lic.brandId, type: type, amount: Math.round(amount || 0), why: why || '' };
  if (!Array.isArray(lic.ledger)) lic.ledger = [];
  lic.ledger.push(entry);
  try {
    var st = GAME.state.brands;
    if (st && Array.isArray(st.licenseLedger)) {
      st.licenseLedger.push(entry);
      if (st.licenseLedger.length > BRAND_PARAMS.licenseLedgerCap) {
        st.licenseLedger.splice(0, st.licenseLedger.length - BRAND_PARAMS.licenseLedgerCap);
      }
    }
  } catch (e) {}
  return entry;
}
function brandLicenseById(id) {
  var found = null;
  brandLicenseListRaw().forEach(function (lic) { if (lic && lic.id === id) found = lic; });
  return found;
}
function brandLicenseEligible(b) {
  var P = BRAND_PARAMS;
  var reasons = [];
  if (!b) return { ok: false, reasons: ['没找到这个牌子。'] };
  if (b.stage === 'closed' || b.stage === 'shelved') reasons.push('「' + b.name + '」已经收起来了，招牌借不出去。');
  if (b.frozen) reasons.push('这个牌子的钱先停住了，等评审结论再谈授权。');
  if (b.tmStatus !== 'registered') reasons.push('「' + b.name + '」的商标还没批下来，批下来才能把招牌借给别人用。');
  var stores = brandStoresRaw(b).length;
  if (b.id !== 'main' && stores < P.licenseMinStores) {
    reasons.push('「' + b.name + '」才开出 ' + stores + ' 家店，先开到 ' + P.licenseMinStores + ' 家、站稳了，才有人愿意借这块招牌。');
  }
  var score = brandAssetScore(b);
  if (score < P.licenseMinScore) {
    reasons.push('「' + b.name + '」知名度/美誉度还不够厚（家底 ' + Math.round(score) + ' 分），先把名气做起来，才有人愿意借这块招牌。');
  }
  if (brandActiveLicenses(b.id).length >= P.licenseMaxPerBrand) {
    reasons.push('「' + b.name + '」已经授权给 ' + P.licenseMaxPerBrand + ' 家在用了，再借出去品控盯不过来。');
  }
  if (brandActiveLicenses().length >= P.licenseMaxTotal) {
    reasons.push('集团已经有 ' + P.licenseMaxTotal + ' 份授权在外面用了，品控的人手就这么多，先把手里的盯好。');
  }
  return { ok: reasons.length === 0, reasons: reasons, score: score, storeCount: stores };
}
function brandLicenseTerms(b, cand) {
  var P = BRAND_PARAMS;
  var v = brandValueCalc(b);
  var fee = Math.round(v.value * P.licenseFeeRatio * Math.pow(cand.plannedStores, 0.7) / 1000) * 1000;
  fee = brandClamp(fee, P.licenseFeeMin, P.licenseFeeMax);
  var royaltyRate = Math.round(brandClamp(
    P.licenseRoyaltyMin + Math.max(0, v.score - P.licenseMinScore) * 0.0004,
    P.licenseRoyaltyMin, P.licenseRoyaltyMax) * 10000) / 10000;
  var stores = brandStoresRaw(b);
  var avgDaily = stores.length
    ? stores.reduce(function (s, x) { return s + (typeof x.revenue === 'number' ? x.revenue : 0); }, 0) / stores.length
    : 4000;
  return {
    upfrontFee: fee, royaltyRate: royaltyRate,
    deposit: Math.round(fee * P.licenseDepositRatio),
    termDays: P.licenseTermDays,
    estDailyPerStore: Math.max(800, Math.round(avgDaily * 0.8)),
  };
}
/* 名单换批（v2.47）：到日子整批换人，快进很多天也只按批数
 * 推进、只报一次信；同一天重复调用不重复换。 */
function brandLicenseCandRefresh(st, day) {
  if (typeof day !== 'number') day = brandDay();
  var changed = 0;
  while (day >= st.licenseCandRefreshDay) {
    st.licenseCandGen++;
    st.licenseCandRefreshDay += BRAND_PARAMS.licenseCandRefreshDays;
    changed++;
  }
  if (changed) {
    brandFeed('想借招牌开店的人换了一批，上一批没谈成的先散了，新来的人在品牌页里能看到。');
  }
  return changed;
}
function brandLicenseCandidateInfo() {
  var st = brandState();
  brandLicenseCandRefresh(st, brandDay());
  return {
    generation: st.licenseCandGen, refreshDay: st.licenseCandRefreshDay,
    refreshDays: BRAND_PARAMS.licenseCandRefreshDays, showCount: BRAND_PARAMS.licenseCandShow,
    lines: ['想借招牌的人每 ' + BRAND_PARAMS.licenseCandRefreshDays + ' 天换一批，下一批'
      + brandDateText(st.licenseCandRefreshDay) + '来；名单上有人签了约或退出了，马上补上新的人。'],
  };
}
/* 这一批摆在名单上的人：按批次轮着取，正在用招牌的、同城已
 * 有人在用的、刚退出还没隔够日子的不摆；摆满一名单为止——
 * 有人签约或退出，空位当场由后面的人补上。 */
function brandLicenseOffered(b) {
  var st = brandState();
  var day = brandDay();
  brandLicenseCandRefresh(st, day);
  var active = brandActiveLicenses(b.id);
  var start = (st.licenseCandGen * BRAND_PARAMS.licenseCandShow) % BRAND_LICENSE_POOL.length;
  var out = [];
  for (var k = 0; k < BRAND_LICENSE_POOL.length && out.length < BRAND_PARAMS.licenseCandShow; k++) {
    var i = (start + k) % BRAND_LICENSE_POOL.length;
    var cand = BRAND_LICENSE_POOL[i];
    if (active.some(function (lic) { return lic.licensee === cand.name; })) continue;
    if (active.some(function (lic) { return lic.city === cand.city; })) continue;
    if ((st.licenseCandCooldown[cand.name] || 0) > day) continue;
    out.push({ cand: cand, idx: i });
  }
  return out;
}
function brandLicenseCandidates(brandId) {
  var b = brandById(brandId);
  if (!b) return [];
  var info = brandLicenseCandidateInfo();
  return brandLicenseOffered(b).map(function (row) {
    var cand = row.cand;
    var terms = brandLicenseTerms(b, cand);
    return {
      candidateId: 'cand-' + row.idx, licensee: cand.name, city: cand.city,
      plannedStores: cand.plannedStores,
      reputationLabel: cand.diligence >= 80 ? '做事认真的老餐饮' : cand.diligence >= 65 ? '做事还算踏实' : '做事有点毛糙，要盯紧',
      upfrontFee: terms.upfrontFee, royaltyRate: terms.royaltyRate, deposit: terms.deposit,
      termDays: terms.termDays, estDailyPerStore: terms.estDailyPerStore,
      estMonthlyRoyalty: Math.round(terms.estDailyPerStore * cand.plannedStores * 30 * terms.royaltyRate),
      generation: info.generation, refreshDay: info.refreshDay,
      lines: [cand.name + '想在' + cand.city + '借「' + b.name + '」的招牌开 ' + cand.plannedStores + ' 家店：授权费 '
        + brandMoney(terms.upfrontFee) + '、品控保证金 ' + brandMoney(terms.deposit) + ' 先押着，生意分成 '
        + Math.round(terms.royaltyRate * 1000) / 10 + '%，一个月大约分 ' + brandMoney(Math.round(terms.estDailyPerStore * cand.plannedStores * 30 * terms.royaltyRate))
        + '，合同 ' + Math.round(terms.termDays / 365) + ' 年。'],
    };
  });
}
function brandLicenseSign(brandId, candidateId) {
  var b = brandById(brandId);
  if (!b) return { ok: false, reason: '没找到这个牌子。' };
  var elig = brandLicenseEligible(b);
  if (!elig.ok) return { ok: false, reason: elig.reasons.join('') };
  var cand = null, candIdx = -1;
  BRAND_LICENSE_POOL.forEach(function (c, i) { if ('cand-' + i === candidateId) { cand = c; candIdx = i; } });
  if (!cand) return { ok: false, reason: '没找到这个想借招牌的人，刷新名单再看。' };
  var active = brandActiveLicenses(b.id);
  if (active.some(function (lic) { return lic.licensee === cand.name; })) {
    return { ok: false, reason: cand.name + '已经在用「' + b.name + '」的招牌了。' };
  }
  if (active.some(function (lic) { return lic.city === cand.city; })) {
    return { ok: false, reason: cand.city + '已经有一家在用「' + b.name + '」的招牌了，同一座城市不再借第二家，免得自己跟自己抢客。' };
  }
  if (!brandLicenseOffered(b).some(function (row) { return row.idx === candIdx; })) {
    return { ok: false, reason: cand.name + '已经不在这一批名单上了，等下一批人来再看。' };
  }
  var terms = brandLicenseTerms(b, cand);
  var st = brandState();
  var day = brandDay();
  st.licenseSeq = (st.licenseSeq || 0) + 1;
  var lic = {
    id: 'LIC' + st.licenseSeq, brandId: b.id, licensee: cand.name, city: cand.city,
    storesOpened: cand.plannedStores, plannedStores: cand.plannedStores,
    startDay: day, endDay: day + terms.termDays, state: '营业中',
    upfrontFee: terms.upfrontFee, royaltyRate: terms.royaltyRate,
    deposit: terms.deposit, depositHeld: terms.deposit,
    estDailyPerStore: terms.estDailyPerStore,
    quality: Math.round(brandClamp(55 + cand.diligence * 0.35, 40, 95)),
    diligence: cand.diligence, warnings: 0,
    accruedRoyalty: 0, accruedRevenue: 0,
    lastDay: day, nextSettleDay: day + BRAND_PARAMS.licenseSettleDays,
    nextInspectDay: day + BRAND_PARAMS.licenseInspectDays, lastInspectDay: null,
    inspectHistory: [], ledger: [], refundDue: 0, renewCount: 0,
    totals: { fee: terms.upfrontFee, royalty: 0, fines: 0, penalties: 0, revenue: 0 },
  };
  var earned = false;
  try {
    earned = GAME.mut.money.earn(terms.upfrontFee, '「' + b.name + '」授权费（' + cand.name + '）');
    GAME.mut.money.earn(terms.deposit, '「' + b.name + '」授权品控保证金（' + cand.name + '，押着不算收入）');
  } catch (e) { earned = false; }
  if (!earned) return { ok: false, reason: '授权费没能到账，这份合同先不签。' };
  st.licenses.push(lic);
  brandLicenseLedgerPush(lic, '授权费到账', terms.upfrontFee, cand.name + '借「' + b.name + '」招牌在' + cand.city + '开 ' + cand.plannedStores + ' 家店，授权费到账');
  brandLicenseLedgerPush(lic, '保证金押着', terms.deposit, '品控保证金先押着，不算收入，合同干净结束时退还');
  brandBump();
  brandFeed(cand.name + '借「' + b.name + '」的招牌在' + cand.city + '开 ' + cand.plannedStores + ' 家店：授权费 '
    + brandMoney(terms.upfrontFee) + ' 到账，保证金 ' + brandMoney(terms.deposit) + ' 押着，生意分成 '
    + Math.round(terms.royaltyRate * 1000) / 10 + '%。店是对方自己开的，不算加盟店。');
  return { ok: true, license: lic, brand: b, upfrontFee: terms.upfrontFee, deposit: terms.deposit, royaltyRate: terms.royaltyRate };
}
/* 分成结账：攒下的分成真到账，攒的数清零 */
function brandLicenseSettle(lic, day) {
  var amount = Math.round(lic.accruedRoyalty || 0);
  var revenue = Math.round(lic.accruedRevenue || 0);
  lic.totals.revenue += revenue;
  lic.accruedRevenue = 0;
  lic.accruedRoyalty = 0;
  if (amount > 0) {
    var b = brandById(lic.brandId);
    try { GAME.mut.money.earn(amount, '「' + (b ? b.name : lic.brandId) + '」授权分成（' + lic.licensee + '）'); } catch (e) {}
    lic.totals.royalty += amount;
    brandLicenseLedgerPush(lic, '分成到账', amount, lic.licensee + '这段时间生意约 ' + brandMoney(revenue) + '，分成 ' + brandMoney(amount) + ' 到账');
  }
  return amount;
}
function brandLicenseCandCooldown(licensee, day) {
  try {
    var st = brandState();
    st.licenseCandCooldown[licensee] = day + BRAND_PARAMS.licenseCandRefreshDays;
  } catch (e) {}
}
function brandLicenseRevokeInternal(lic, day, why) {
  var b = brandById(lic.brandId);
  var settled = brandLicenseSettle(lic, day);
  var penaltyTaken = Math.min(lic.depositHeld || 0, BRAND_PARAMS.licenseBreachPenalty);
  var refund = Math.max(0, (lic.depositHeld || 0) - penaltyTaken);
  lic.totals.penalties += penaltyTaken;
  lic.depositHeld = 0;
  var refunded = 0;
  if (refund > 0) {
    var okRefund = false;
    try { okRefund = GAME.mut.money.spend(refund, '退还「' + (b ? b.name : '') + '」授权保证金余款（' + lic.licensee + '）'); } catch (e) { okRefund = false; }
    if (okRefund) refunded = refund;
    else lic.refundDue = (lic.refundDue || 0) + refund;
  }
  lic.state = '已收回';
  lic.revokedDay = day;
  brandLicenseCandCooldown(lic.licensee, day); // 退出的人隔一批才可能再来谈，空位马上补新的人
  lic.revokeWhy = why || '';
  if (b && b.asset) {
    /* 招牌在外面被做砸了又收回来，客人多少会念叨，美誉度掉一点 */
    b.asset.reputation = Math.round(brandClamp(b.asset.reputation - 1, 0, 100) * 100) / 100;
  }
  brandLicenseLedgerPush(lic, '收回招牌', penaltyTaken, why + '保证金抵违约金 ' + brandMoney(penaltyTaken)
    + (refund ? '，余款 ' + brandMoney(refund) + (refunded ? ' 退还' : ' 待退') : '') + '，招牌收回');
  brandFeed('「' + (b ? b.name : '') + '」的招牌从' + lic.licensee + '手里收回来了：' + why
    + '保证金抵违约金 ' + brandMoney(penaltyTaken) + (refund ? '，余款 ' + brandMoney(refund) + ' 退还' : '') + '。');
  return { settledRoyalty: settled, penaltyTaken: penaltyTaken, refund: refund, refunded: refunded };
}
function brandLicenseInspectInternal(lic, day, manual, opts) {
  var P = BRAND_PARAMS;
  if (brandCash() < P.licenseInspectCost) {
    if (!manual) {
      lic.nextInspectDay = day + 7;
      brandLicenseLedgerPush(lic, '巡检推迟', 0, '集团现金紧，品控巡检推迟一周');
    }
    return { ok: false, postponed: !manual, reason: '集团账上现金不够派人巡检（要 ' + brandMoney(P.licenseInspectCost) + '，账上只有 ' + brandMoney(brandCash()) + '）。' };
  }
  /* 手动巡检费进聚合口径（v2.83）：老板亲手派人巡检是
   * 拍板投入，与品牌现金出口同走 'invest' 一类大事门
   * ——满线先上会、退居二线亲手拍板、近 30 天同类投入
   * 加起来满线也一样，拆着一家一家巡也累计。被拦整笔
   * 零副作用：不扣钱、不落巡检记录、不改下次巡检日与
   * 警告。按合同到期自动巡检（manual=false）照旧不入
   * 门，现金紧推迟一周的路子不变，不卡日推进。付款失
   * 败回滚凭据、成功 commit 进聚合账。 */
  var gateOpts = { founderConfirmed: !!(opts && opts.founderConfirmed) };
  /* 已警告过一回的手动巡检（v2.85 A4）：这次再不过就要收回
   * 招牌退保证金余款，退款是老板亲手派人触发的现金出口，与
   * 手动收回同过一道门——先按退款额过门、再过巡检费，被拦
   * 整笔零副作用（不巡、不扣、不改警告）；巡检过了没收回，
   * 退款那笔凭据撤回不占聚合。自动巡检收回按合同走不入门。 */
  var refundGateOpts = { founderConfirmed: !!(opts && opts.founderConfirmed) };
  var refundAtRisk = 0;
  if (manual && (lic.warnings || 0) >= 1) {
    refundAtRisk = Math.max(0, (lic.depositHeld || 0)
      - Math.min(lic.depositHeld || 0, P.licenseBreachPenalty));
    if (refundAtRisk > 0) {
      var _fgRefund = _brandGateCash(refundGateOpts, refundAtRisk,
        '这次巡检再不过就要收回招牌、退保证金余款 ' + brandMoney(refundAtRisk) + ' 这笔钱');
      if (_fgRefund) return _fgRefund;
    }
  }
  if (manual) {
    var _fgInspect = _brandGateCash(gateOpts, P.licenseInspectCost, '派人巡检这笔钱');
    if (_fgInspect) {
      if (refundAtRisk > 0) _brandGateRollback(refundGateOpts, refundAtRisk);
      return _fgInspect;
    }
  }
  var paid = false;
  var b = brandById(lic.brandId);
  try { paid = GAME.mut.money.spend(P.licenseInspectCost, '「' + (b ? b.name : '') + '」授权品控巡检（' + lic.licensee + '）'); } catch (e) { paid = false; }
  if (!paid) {
    if (manual) {
      _brandGateRollback(gateOpts, P.licenseInspectCost);
      if (refundAtRisk > 0) _brandGateRollback(refundGateOpts, refundAtRisk);
    }
    return { ok: false, reason: '集团账上现金不够派人巡检。' };
  }
  if (manual) _brandGateCommit(gateOpts, P.licenseInspectCost);
  var score = Math.round(brandClamp(lic.quality + (brandHash01(lic.id + '|inspect|' + day) - 0.5) * 16, 5, 99));
  var pass = score >= P.licenseInspectPass;
  lic.lastInspectDay = day;
  lic.inspectHistory.push({ day: day, score: score, pass: pass, manual: !!manual });
  var result = { ok: true, score: score, pass: pass, cost: P.licenseInspectCost, revoked: false, fine: 0 };
  if (pass) {
    if (refundAtRisk > 0) _brandGateRollback(refundGateOpts, refundAtRisk);
    lic.warnings = 0;
    if (lic.state === '整改中') lic.state = '营业中';
    lic.nextInspectDay = day + P.licenseInspectDays;
    brandLicenseLedgerPush(lic, '品控巡检', -P.licenseInspectCost, '巡检 ' + score + ' 分，店里做得还算像样，接着借招牌');
    brandFeed('派人去' + lic.licensee + '借「' + (b ? b.name : '') + '」招牌开的店巡检了一回，' + score + ' 分，做得还算像样。');
  } else {
    lic.warnings = (lic.warnings || 0) + 1;
    result.warnings = lic.warnings;
    if (lic.warnings >= 2) {
      /* 再不过直接收回招牌，保证金抵违约金，不再另扣一笔罚款免得双扣 */
      brandLicenseLedgerPush(lic, '品控巡检', -P.licenseInspectCost, '巡检 ' + score + ' 分，又没过，招牌收回');
      var rv = brandLicenseRevokeInternal(lic, day, '巡检 ' + score + ' 分，整改了还是没过。');
      if (refundAtRisk > 0) _brandGateCommit(refundGateOpts, refundAtRisk);
      result.revoked = true;
      result.penaltyTaken = rv.penaltyTaken;
      result.refund = rv.refund;
    } else {
      var fine = Math.min(lic.depositHeld || 0, P.licenseFine);
      lic.depositHeld -= fine;
      lic.totals.fines += fine;
      result.fine = fine;
      lic.state = '整改中';
      lic.rectifyDueDay = day + P.licenseRectifyDays;
      lic.nextInspectDay = lic.rectifyDueDay;
      brandLicenseLedgerPush(lic, '品控巡检', -P.licenseInspectCost, '巡检 ' + score + ' 分，没过：警告一回，从保证金扣 '
        + brandMoney(fine) + '，给 ' + P.licenseRectifyDays + ' 天整改，到期复检，再不过就收回招牌');
      brandFeed(lic.licensee + '借「' + (b ? b.name : '') + '」招牌开的店巡检没过（' + score + ' 分）：警告一回、从保证金扣 '
        + brandMoney(fine) + '，给 ' + P.licenseRectifyDays + ' 天整改，再不过就收回招牌。');
    }
  }
  brandBump();
  return result;
}
function brandLicenseInspect(licenseId, opts) {
  var lic = brandLicenseById(licenseId);
  if (!lic) return { ok: false, reason: '没找到这份授权合同。' };
  if (lic.state !== '营业中' && lic.state !== '整改中') return { ok: false, reason: '这份授权已经结束了，不用再巡检。' };
  var day = brandDay();
  var since = lic.lastInspectDay != null ? day - lic.lastInspectDay : day - lic.startDay;
  if (since < BRAND_PARAMS.licenseInspectMinGap) {
    return { ok: false, reason: '刚巡检过不久，隔 ' + BRAND_PARAMS.licenseInspectMinGap + ' 天再去才看得出变化。' };
  }
  var r = brandLicenseInspectInternal(lic, day, true, opts || {});
  r.license = lic;
  return r;
}
function brandLicenseRevoke(licenseId, opts) {
  opts = opts || {};
  var lic = brandLicenseById(licenseId);
  if (!lic) return { ok: false, reason: '没找到这份授权合同。' };
  if (lic.state !== '营业中' && lic.state !== '整改中') return { ok: false, reason: '这份授权已经结束了。' };
  if (!((lic.warnings || 0) >= 1 || lic.state === '整改中' || lic.quality < 50)) {
    return { ok: false, reason: lic.licensee + '做得好好的、巡检也没出过问题，单方面收回招牌要赔对方，先盯着巡检结果再说。' };
  }
  /* 手动收回招牌退的保证金余款从集团现金出（v2.82）：过
   * 同一道大事门，被拦合同与钱都不动；巡检自动收回、合同
   * 到期退还按合同走，不在此门。退不出去记待退的，决定
   * 已经拍板，凭据照常销账，待退那笔不再重复过门。 */
  var _refund = Math.max(0, (lic.depositHeld || 0)
    - Math.min(lic.depositHeld || 0, BRAND_PARAMS.licenseBreachPenalty));
  var _fgRevoke = _brandGateCash(opts, _refund, '收回招牌退保证金这笔钱');
  if (_fgRevoke) return _fgRevoke;
  var r = brandLicenseRevokeInternal(lic, brandDay(), '品控实在盯不住，老板决定提前收回招牌。');
  _brandGateCommit(opts, _refund);
  brandBump();
  return { ok: true, license: lic, penaltyTaken: r.penaltyTaken, refund: r.refund, settledRoyalty: r.settledRoyalty };
}
function brandLicenseRenew(licenseId) {
  var lic = brandLicenseById(licenseId);
  if (!lic) return { ok: false, reason: '没找到这份授权合同。' };
  var day = brandDay();
  var active = (lic.state === '营业中' || lic.state === '整改中');
  if (!active && !(lic.state === '已到期' && day - (lic.expiredDay || day) <= 90)) {
    return { ok: false, reason: '这份授权已经结束了，要再借招牌得重新签一份。' };
  }
  if (active && lic.endDay - day > 180) {
    return { ok: false, reason: '合同还剩 ' + Math.round((lic.endDay - day) / 30) + ' 个月，到期前半年再谈续约不迟。' };
  }
  var b = brandById(lic.brandId);
  if (!b || b.stage === 'closed' || b.stage === 'shelved') return { ok: false, reason: '这块招牌已经收起来了，续不了约。' };
  var fee = Math.round(lic.upfrontFee * BRAND_PARAMS.licenseRenewFeeRatio);
  var depositAgain = active ? 0 : lic.deposit;
  try {
    GAME.mut.money.earn(fee, '「' + b.name + '」授权续约费（' + lic.licensee + '）');
    if (depositAgain > 0) GAME.mut.money.earn(depositAgain, '「' + b.name + '」授权品控保证金（' + lic.licensee + '，押着不算收入）');
  } catch (e) { return { ok: false, reason: '续约费没能到账，先不续。' }; }
  lic.totals.fee += fee;
  lic.renewCount = (lic.renewCount || 0) + 1;
  lic.endDay = Math.max(lic.endDay, day) + BRAND_PARAMS.licenseTermDays;
  if (!active) {
    lic.state = '营业中';
    lic.depositHeld = depositAgain;
    lic.lastDay = day;
    lic.nextSettleDay = day + BRAND_PARAMS.licenseSettleDays;
    lic.nextInspectDay = day + BRAND_PARAMS.licenseInspectDays;
    lic.warnings = 0;
  }
  brandLicenseLedgerPush(lic, '续约', fee, '续约 ' + Math.round(BRAND_PARAMS.licenseTermDays / 365) + ' 年，续约费 ' + brandMoney(fee) + ' 到账'
    + (depositAgain ? '，保证金重新押 ' + brandMoney(depositAgain) : ''));
  brandFeed(lic.licensee + '借「' + b.name + '」招牌的合同续了 ' + Math.round(BRAND_PARAMS.licenseTermDays / 365)
    + ' 年，续约费 ' + brandMoney(fee) + ' 到账。');
  brandBump();
  return { ok: true, license: lic, fee: fee, endDay: lic.endDay };
}
function brandLicenseExpire(lic, day) {
  var b = brandById(lic.brandId);
  var settled = brandLicenseSettle(lic, day);
  var refund = lic.depositHeld || 0;
  lic.depositHeld = 0;
  var refunded = 0;
  if (refund > 0) {
    var okRefund = false;
    try { okRefund = GAME.mut.money.spend(refund, '退还「' + (b ? b.name : '') + '」授权保证金（' + lic.licensee + '）'); } catch (e) { okRefund = false; }
    if (okRefund) refunded = refund;
    else lic.refundDue = (lic.refundDue || 0) + refund;
  }
  lic.state = '已到期';
  lic.expiredDay = day;
  brandLicenseCandCooldown(lic.licensee, day);
  brandLicenseLedgerPush(lic, '合同到期', -refund, '合同到期，保证金 ' + brandMoney(refund) + (refunded || !refund ? ' 退还' : ' 待退') + '，招牌收回');
  brandFeed(lic.licensee + '借「' + (b ? b.name : '') + '」招牌的合同到期了，保证金 ' + brandMoney(refund) + ' 退还，招牌收回。');
  return { settledRoyalty: settled, refund: refund, refunded: refunded };
}
/* 授权店一天的生意：对方店的营收不进集团门店账，只按分成
 * 攒钱；做得认不认真慢慢显出来，品控巡检时见分晓。 */
function brandLicenseDayAccrue(lic, day) {
  var wave = 0.85 + 0.3 * brandHash01(lic.id + '|rev|' + day);
  var qualityK = 0.75 + lic.quality / 200;
  var revenue = lic.estDailyPerStore * lic.storesOpened * wave * qualityK;
  lic.accruedRevenue += revenue;
  lic.accruedRoyalty += revenue * lic.royaltyRate;
  lic.quality = Math.round(brandClamp(lic.quality + (lic.diligence - lic.quality) * 0.01, 20, 98) * 100) / 100;
}
function brandLicenseView() {
  var st = brandState();
  var rows = st.licenses.map(function (lic) {
    var b = brandById(lic.brandId);
    return {
      licenseId: lic.id, brandId: lic.brandId, brandName: b ? b.name : lic.brandId,
      licensee: lic.licensee, city: lic.city, storesOpened: lic.storesOpened,
      state: lic.state, startDay: lic.startDay, endDay: lic.endDay,
      upfrontFee: lic.upfrontFee, royaltyRate: lic.royaltyRate,
      depositHeld: lic.depositHeld, accruedRoyalty: Math.round(lic.accruedRoyalty || 0),
      quality: lic.quality, warnings: lic.warnings,
      lastInspectDay: lic.lastInspectDay, nextInspectDay: lic.nextInspectDay,
      nextSettleDay: lic.nextSettleDay, totals: lic.totals, refundDue: lic.refundDue || 0,
      inspectHistory: (lic.inspectHistory || []).slice(),
      lines: ['「' + (b ? b.name : '') + '」授权给' + lic.licensee + '在' + lic.city + '开 ' + lic.storesOpened + ' 家店（'
        + lic.state + '），授权费 ' + brandMoney(lic.upfrontFee) + ' 已到账，保证金 ' + brandMoney(lic.depositHeld)
        + ' 押着，分成 ' + Math.round(lic.royaltyRate * 1000) / 10 + '%，已分到 ' + brandMoney(lic.totals.royalty)
        + '，下次分成结账在 ' + brandDateText(lic.nextSettleDay) + '，下次品控巡检在 ' + brandDateText(lic.nextInspectDay) + '。'],
    };
  });
  var totals = { fee: 0, royalty: 0, fines: 0, penalties: 0, depositHeld: 0, active: 0 };
  st.licenses.forEach(function (lic) {
    totals.fee += lic.totals.fee || 0;
    totals.royalty += lic.totals.royalty || 0;
    totals.fines += lic.totals.fines || 0;
    totals.penalties += lic.totals.penalties || 0;
    totals.depositHeld += lic.depositHeld || 0;
    if (lic.state === '营业中' || lic.state === '整改中') totals.active++;
  });
  var candInfo = brandLicenseCandidateInfo();
  return {
    licenses: rows, totals: totals,
    candidateGeneration: candInfo.generation, candidateRefreshDay: candInfo.refreshDay,
    lines: ['授权是把招牌借给别人用，店是对方自己开的、盈亏对方自己担，不算加盟店，分成也不进加盟的账；加盟是别人按集团的店型开店，两边分开记，不混在一本账里。']
      .concat(candInfo.lines),
  };
}

/* ================= v2.46 日推进 =================
 * 招牌价钱走势记一个点；授权店逐日攒分成、到日子结账到
 * 账、品控巡检到期派人、合同到期退保证金。同一天重复调
 * 用不重记（走势同日只更新、授权按 lastDay 推进），集成
 * 组在日界再调一次也安全。 */
function brandV246Tick(day) {
  var st = brandState();
  if (typeof day !== 'number') day = brandDay();
  var summary = { day: day, settled: 0, inspected: 0, revoked: 0, expired: 0, refunded: 0, candRefreshed: 0 };
  summary.candRefreshed = brandLicenseCandRefresh(st, day); // 名单到日子换一批（v2.47）
  st.list.forEach(function (b) { brandValueTickDay(b, day); });
  st.licenses.forEach(function (lic) {
    if (lic.refundDue > 0 && brandCash() >= lic.refundDue) {
      var due = lic.refundDue;
      var okDue = false;
      try { okDue = GAME.mut.money.spend(due, '退还授权保证金余款（' + lic.licensee + '）'); } catch (e) { okDue = false; }
      if (okDue) {
        lic.refundDue = 0;
        summary.refunded += due;
        brandLicenseLedgerPush(lic, '保证金余款退还', -due, '之前欠退的保证金余款 ' + brandMoney(due) + ' 退还');
      }
    }
    if (lic.state !== '营业中' && lic.state !== '整改中') return;
    if (day <= lic.lastDay) return;
    var from = Math.max(lic.lastDay + 1, day - BRAND_PARAMS.licenseCatchupCap + 1);
    for (var d = from; d <= day; d++) {
      brandLicenseDayAccrue(lic, d);
      lic.lastDay = d;
      if (d >= lic.nextSettleDay) {
        summary.settled += brandLicenseSettle(lic, d);
        /* v3.29 B 组：算术跳到下一结算日，毒档日子一万天前不逐月磨 */
        if (lic.nextSettleDay <= d) {
          lic.nextSettleDay += (Math.floor((d - lic.nextSettleDay) / BRAND_PARAMS.licenseSettleDays) + 1) * BRAND_PARAMS.licenseSettleDays;
        }
      }
      if ((lic.state === '营业中' || lic.state === '整改中') && d >= lic.nextInspectDay) {
        var r = brandLicenseInspectInternal(lic, d, false);
        if (r.ok) summary.inspected++;
        if (r.revoked) { summary.revoked++; break; }
      }
      if ((lic.state === '营业中' || lic.state === '整改中') && d >= lic.endDay) {
        brandLicenseExpire(lic, d);
        summary.expired++;
        break;
      }
    }
    lic.lastDay = Math.max(lic.lastDay, day);
  });
  return summary;
}

/* ================= 日推进：订阅 GAME 'time' =================
 * 每项都按状态本身幂等：试点日账按 sample.day 去重、商标只转一次、
 * 首店只在筹备中转待选址。同一天重复推进、一次快进很多天都不重记。 */
function brandDayTick(day) {
  var st = brandState();
  if (typeof day !== 'number') day = brandDay();
  st._day = day;
  st.list.forEach(function (b) {
    /* 家底按日积累，行无疆也攒（v2.29） */
    brandAssetTick(b, day);
    if (b.id === 'main') return;
    /* 商标：申请满 30–60 天批下来 */
    if (b.tmStatus === 'pending' && b.tmDueDays > 0 && day - (b.tmApplyDay || day) >= b.tmDueDays) {
      b.tmStatus = 'registered';
      brandFeed('「' + b.name + '」的商标批下来了。');
    }
    /* 档口日账：已经结束的日子逐日补记 */
    brandPilotBackfill(b, day);
    /* 各店达标天数与整改到期（v2.24） */
    brandStoreDayTick(b, day);
    /* 试满了还没评 → 等评审 */
    if ((b.stage === 'pilot' || b.stage === 'watch') && b.pilot && !b.pilot.verdict && day > b.pilot.endDay) b.awaitingVerdict = true;
    /* 首店筹备到期 → 待选址开业（不自动开店） */
    if (b.firstStore && b.firstStore.status === '筹备中' && day >= b.firstStore.readyDay) {
      b.firstStore.status = '待选址开业';
      brandFeed('「' + b.name + '」首店筹备得差不多了，接下来选址开业。');
    }
    /* 负责人离任（被移出花名册 / 状态离职）→ 等新负责人到任 */
    if (b.headEmpId && b.headSinceDay != null && b.stage !== 'watch' && b.stage !== 'shelved' && b.stage !== 'closed' && !brandHeadActive(b)) {
      b._watchFrom = b.stage; b.stage = 'watch';
      brandFeed('「' + b.name + '」的负责人离任了，牌子先停一停，等新负责人到任。');
    }
  });
  /* 会员互通按日结账（v2.29，同一天只结一次） */
  brandMemberLinkTick(day);
  /* v2.46 招牌走势与授权结账/巡检/到期（幂等，日界再调也安全） */
  brandV246Tick(day);
  brandBump();
  return st;
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function brandsInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel) {
      GAME.sel.brandList = function () { return brandState().list; };
      GAME.sel.brandById = brandById;
      GAME.sel.brandStores = brandStores;
      GAME.sel.brandStoreCount = brandStoreCount;
      GAME.sel.brandStoreBrandId = brandStoreBrandId;
      GAME.sel.brandDishBrandId = brandDishBrandId;
      GAME.sel.brandStageGate = brandStageGate;
      GAME.sel.brandActiveCount = brandActiveCount;
      GAME.sel.brandShutdownFranchisePlan = brandShutdownFranchisePlan;
      GAME.sel.brandKindPool = function () { return BRAND_KIND_POOL; };
      GAME.sel.brandNamePool = function (kind) { return (BRAND_NAME_POOL[kind] || []).slice(); };
      GAME.sel.brandBudget = function (brandId) { var b = brandById(brandId); return b ? brandBudgetView(b) : null; };
      GAME.sel.brandHeadCandidates = brandHeadCandidates;
      GAME.sel.brandFirstStoreSites = brandFirstStoreSites;
      GAME.sel.brandCopySites = brandCopySites;
      GAME.sel.brandCopyGate = brandCopyGate;
      GAME.sel.brandStoreReport = brandStoreReport;
      GAME.sel.brandClosePreview = brandClosePreview;
      GAME.sel.brandRectifyPreview = brandRectifyPreview;
      /* v2.29 家底 / 会员互通 / 组合只读读数 */
      GAME.sel.brandAsset = brandAssetView;
      GAME.sel.brandAssetFactors = brandAssetFactors;
      GAME.sel.brandFranchiseFactor = function (brandId) { return brandAssetFactors(brandId).franchiseFactor; };
      GAME.sel.brandTrafficFactor = function (brandIdOrStore) {
        var id = (brandIdOrStore && typeof brandIdOrStore === 'object')
          ? brandStoreBrandId(brandIdOrStore) : brandIdOrStore;
        return brandAssetFactors(id).trafficFactor;
      };
      GAME.sel.brandConversionFactor = function (brandId) { return brandAssetFactors(brandId).conversionFactor; };
      GAME.sel.brandMemberLink = brandMemberLinkView;
      GAME.sel.brandMemberLinkPreview = brandMemberLinkPlan;
      GAME.sel.brandMemberRepurchaseFactor = brandMemberRepurchaseFactor;
      GAME.sel.brandPortfolio = brandPortfolioReport;
      GAME.sel.brandPortfolioFactor = brandPortfolioFactor;
      /* v2.30 家底进每日客流与对账（只读） */
      GAME.sel.brandDailyFlowFactor = brandDailyFlowFactor;
      GAME.sel.brandDailyFlowBreakdown = brandDailyFlowBreakdown;
      GAME.sel.brandFlowReconcile = brandFlowReconcile;
      /* v2.46 招牌价钱 / 子品牌一览 / 授权只读读数 */
      GAME.sel.brandValue = brandValueView;
      GAME.sel.brandValueReport = brandValueReport;
      GAME.sel.brandMatrix = brandMatrixReport;
      GAME.sel.brandShutdownPreview = brandShutdownPreview;
      GAME.sel.brandMergePreview = brandMergePreview;
      GAME.sel.brandLicenseCandidates = brandLicenseCandidates;
      GAME.sel.brandLicenseCandidateInfo = brandLicenseCandidateInfo;
      GAME.sel.brandFranchiseCount = brandFranchiseCountFor;
      GAME.sel.brandLicenses = brandLicenseView;
      /* v2.76 定位调整只读预检 */
      GAME.sel.brandStancePreview = brandStancePreview;
      GAME.sel.brandStance = function (brandId) {
        var b = brandById(brandId);
        if (!b) return null;
        var s = brandStanceOf(b);
        s.factorNow = brandStanceFactor(b, brandDay());
        s.priceBand = brandPriceBand(b);
        return s;
      };
    }
    if (GAME.mut) {
      if (!GAME.mut.brands) GAME.mut.brands = {};
      GAME.mut.brands.propose = brandPropose;
      GAME.mut.brands.approveSeed = brandApproveSeed;
      GAME.mut.brands.approvalRejected = brandApprovalRejected;
      GAME.mut.brands.renameCheck = brandRenameCheck;
      GAME.mut.brands.setHead = brandSetHead;
      GAME.mut.brands.headCandidates = brandHeadCandidates;
      GAME.mut.brands.startPilot = brandStartPilot;
      GAME.mut.brands.pilotRecord = brandPilotRecord;
      GAME.mut.brands.pilotVerdict = brandPilotVerdict;
      GAME.mut.brands.promoteStage = brandPromoteStage;
      GAME.mut.brands.firstStoreSites = brandFirstStoreSites;
      GAME.mut.brands.openFirstStore = brandOpenFirstStore;
      GAME.mut.brands.copySites = brandCopySites;
      GAME.mut.brands.copyGate = brandCopyGate;
      GAME.mut.brands.openCopyStore = brandOpenCopyStore;
      GAME.mut.brands.storeReport = brandStoreReport;
      GAME.mut.brands.closePreview = brandClosePreview;
      GAME.mut.brands.closeStore = brandCloseStore;
      GAME.mut.brands.rectifyPreview = brandRectifyPreview;
      GAME.mut.brands.rectifyStore = brandRectifyStore;
      GAME.mut.brands.allocateBudget = brandAllocateBudget;
      GAME.mut.brands.spendBudget = brandSpendBudget;
      GAME.mut.brands.acceptHandover = brandAcceptHandover;
      GAME.mut.brands.dayTick = brandDayTick;
      /* v2.29 家底 / 会员互通 / 组合动作与读数 */
      GAME.mut.brands.assetView = brandAssetView;
      GAME.mut.brands.assetFactors = brandAssetFactors;
      GAME.mut.brands.investMarketing = brandInvestMarketing;
      GAME.mut.brands.memberLinkView = brandMemberLinkView;
      GAME.mut.brands.memberLinkPreview = brandMemberLinkPlan;
      GAME.mut.brands.setMemberLink = brandSetMemberLink;
      GAME.mut.brands.setBrandMemberLink = brandSetBrandMemberLink;
      GAME.mut.brands.settleMemberLink = brandMemberLinkSettleDay;
      GAME.mut.brands.portfolioReport = brandPortfolioReport;
      GAME.mut.brands.dailyFlowBreakdown = brandDailyFlowBreakdown;
      GAME.mut.brands.flowReconcile = brandFlowReconcile;
      /* v2.46 关停/合并子品牌与品牌授权动作 */
      GAME.mut.brands.valueView = brandValueView;
      GAME.mut.brands.valueReport = brandValueReport;
      GAME.mut.brands.matrixReport = brandMatrixReport;
      GAME.mut.brands.shutdownPreview = brandShutdownPreview;
      GAME.mut.brands.shutdownFranchisePlan = brandShutdownFranchisePlan;
      GAME.mut.brands.shutdownFranchiseDispose = brandShutdownFranchiseDispose;
      GAME.mut.brands.shutdownBrand = brandShutdownBrand;
      GAME.mut.brands.mergePreview = brandMergePreview;
      GAME.mut.brands.mergeBrand = brandMergeBrand;
      GAME.mut.brands.licenseCandidates = brandLicenseCandidates;
      GAME.mut.brands.licenseCandidateInfo = brandLicenseCandidateInfo;
      GAME.mut.brands.licenseSign = brandLicenseSign;
      GAME.mut.brands.licenseInspect = brandLicenseInspect;
      GAME.mut.brands.licenseRevoke = brandLicenseRevoke;
      GAME.mut.brands.licenseRenew = brandLicenseRenew;
      GAME.mut.brands.licensesView = brandLicenseView;
      GAME.mut.brands.v246Tick = brandV246Tick;
      /* v2.76 品牌定位调整 */
      GAME.mut.brands.stancePreview = brandStancePreview;
      GAME.mut.brands.setStance = brandSetStance;
    }
    return true;
  } catch (e) { return false; }
}
brandsInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { brandDayTick(brandDay()); } catch (e) {} });
  }
} catch (e) {}

/* ================= 界面：集团的品牌 + 品牌近况 + 做一个新牌子 =================
 * 文案只写牌子叫什么、档口在哪家店、试得怎么样、钱批了多少花了多少。 */
var brandsWizard = { kind: '茶饮', name: '', hostStoreId: null, headEmpId: null, msg: '' };
var brandsCardMsg = {}; /* 每张近况卡最近一句话，办完事重画后还留着 */
function brandsStageLabel(b) {
  /* 收购接手的牌子叫刚接手，自家开出第二家的叫多开几家 */
  if (b.stage === 'replicate' && b.source !== 'acquired') return '多开几家';
  return BRAND_STAGE_NAMES[b.stage] || b.stage;
}
function brandsToast(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
function brandsConfirm(text) {
  try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return window.confirm(text); } catch (e) {}
  try { if (typeof confirm === 'function') return confirm(text); } catch (e) {}
  return true;
}
/* 从集团现金出的钱先把大事规矩说清（v2.82）：满线先上会、
 * 老板退居二线时亲手拍板，近 30 天同类投入加起来满线也
 * 一样；没定下来一分不动。 */
function brandsMajorLineText(cashAmt) {
  return cashAmt > 0
    ? '从集团现金出的这笔要是满了大事线要先上会定下来（老板退居二线时要他亲手拍板），近 30 天同类投入加起来满线也一样，定不下来一分不动。'
    : '';
}
function brandsStoreOptions(selectedId) {
  var stores = [];
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  return stores.map(function (s) {
    return '<option value="' + s.id + '"' + (String(selectedId) === String(s.id) ? ' selected' : '') + '>' + (s.name || ('门店 ' + s.id)) + '</option>';
  }).join('');
}
function brandsHeadOptions(b) {
  var cands = brandHeadCandidates(20, b ? b.id : null);
  var cur = b && b.headEmpId ? brandEmpById(b.headEmpId) : null;
  if (cur && !cands.some(function (e) { return String(e.id) === String(cur.id); })) cands.unshift(cur);
  if (!cands.length) return '<option value="">花名册里暂时没合适的人</option>';
  return cands.map(function (e) {
    var dept = brandDeptName(e);
    return '<option value="' + e.id + '"' + (b && String(b.headEmpId) === String(e.id) ? ' selected' : '') + '>' + e.name + ' · ' + (e.pos || '') + (dept ? ' · ' + dept : '') + '</option>';
  }).join('');
}
function brandsMatrixHTML() {
  var st = brandState();
  var rows = st.list.map(function (b) {
    var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
    var gate = ((b.stage === 'pilot' || b.stage === 'watch') && b.pilot) ? brandPilotGate(b) : null;
    var status = brandsStageLabel(b)
      + (b.approvalStatus === '待审批' ? ' · 等审批批' : '')
      + (b.approvalStatus === '已驳回' ? ' · 立项被驳回' : '')
      + (b.awaitingVerdict ? ' · 等评审' : '')
      + (b.frozen ? ' · 钱停住了' : '');
    var host = b.pilot ? brandStoreById(b.pilot.hostStoreId) : null;
    var storeCell = brandStoreCount(b.id) > 0 ? brandStoreCount(b.id) + ' 家'
      : host ? ('档口在' + (host.name || '自家门店')) : '还没开店';
    var moneyCell = b.budget.approved > 0 ? (brandMoney(b.budget.spent) + ' / ' + brandMoney(b.budget.approved)) : '还没批钱';
    var asset = brandAssetView(b.id);
    return '<tr' + (b.awaitingVerdict || b.frozen ? ' style="color:#FF9D9D"' : '') + '><td>' + b.name + '</td><td>' + (b.kind || '—') + '</td><td>' + status + '</td>' +
      '<td class="r">' + storeCell + '</td>' +
      '<td class="r">' + Math.round(asset.awareness) + ' / ' + Math.round(asset.reputation) + '</td>' +
      '<td>' + (b.id === 'main' ? '集团直管' : (head ? head.name : '还没定')) + '</td>' +
      '<td>' + (b.id === 'main' ? '—' : (b.tmStatus === 'registered' ? '商标批下来了' : b.tmStatus === 'shelved' ? '商标留着' : '商标申请中')) + '</td>' +
      '<td class="r">' + moneyCell + '</td>' +
      '<td style="font-size:12px">' + (gate ? gate.lines.join('<br>') : (b.reviewMark || '')) + '</td></tr>';
  }).join('');
  var onlyMain = st.list.length <= 1;
  return '<h4>集团的品牌</h4>' +
    (onlyMain ? '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:8px">集团现在只有行无疆一个牌子，想做新牌子，从下面开始。</div>' : '') +
    '<table class="pl"><tr><th>品牌</th><th>做什么</th><th>现在到哪一步了</th><th class="r">门店</th><th class="r">知名度 / 美誉度</th><th>谁负责</th><th>商标</th><th class="r">花了多少 / 批了多少</th><th>近况</th></tr>' + rows + '</table>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">集团同时能管的牌子最多 ' + BRAND_PARAMS.maxBrands + ' 个（含行无疆），战略数据中心的人手就这么多。</div>';
}
/* 每个新牌子一张近况卡：到哪一步了、谁负责、档口在哪、钱还剩多少，
 * 该办的事就在卡上办（开档口 / 再批一笔钱 / 定负责人 / 评审 / 筹备首店）。 */
function brandsCardHTML(b) {
  var day = brandDay();
  var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
  var view = brandBudgetView(b);
  var host = b.pilot ? brandStoreById(b.pilot.hostStoreId) : null;
  var gate = b.pilot ? brandPilotGate(b) : null;
  var lines = [];
  lines.push('谁负责：' + (head ? (head.name + (head.pos ? ' · ' + head.pos : ''))
    : (b.source === 'acquired' && typeof b.headEmpId === 'string' && b.headEmpId)
      ? (b.headEmpId + '是接手时的店长，集团负责人还没定')
      : '还没定'));
  var firstOpened = !!(b.firstStore && b.firstStore.status === '已开业');
  if (!firstOpened) lines.push(host ? ('档口在' + (host.name || '自家门店')) : '档口还没开');
  if (b.pilot) {
    lines.push('档口已经记了 ' + gate.days + ' 天账' + (b.pilot.watchUntil && day <= b.pilot.watchUntil
      ? '，多看的这几天到 ' + brandDateText(b.pilot.watchUntil)
      : (gate.ready ? '' : '，还差 ' + Math.max(0, BRAND_PARAMS.pilotDays - gate.days) + ' 天试满')));
    gate.lines.forEach(function (l) { lines.push(l); });
    var shortDays = b.pilot.samples.filter(function (s) { return s.shortfall > 0; }).length;
    if (shortDays) lines.push('有 ' + shortDays + ' 天食材钱没付够，账上钱紧。');
  }
  lines.push('钱：批了 ' + brandMoney(view.approved) + '，到账 ' + brandMoney(view.funded) + '，花了 ' + brandMoney(view.spent) + '，还能花 ' + brandMoney(view.available));
  /* 家底近况（v2.29）：知名度/美誉度、走势、对生意的影响 */
  brandAssetView(b.id).lines.forEach(function (l) { lines.push(l); });
  brandAssetFactors(b.id).lines.forEach(function (l) { lines.push(l); });
  lines.push(b.memberLink && b.memberLink.joined
    ? '会员互通：这个牌子参加了，几个牌子的会员卡通用。'
    : '会员互通：这个牌子还没参加，会员卡只认自己家。');
  /* 定位走法近况（v2.76）：眼下怎么打、价位在哪、来客与
   * 美誉被这个打法带到哪儿，都写在卡上。 */
  var _stance = brandStanceOf(b);
  var _band = brandPriceBand(b);
  var _stanceFactor = brandStanceFactor(b, day);
  if (_stance.key === 'steady' && Math.abs(_stanceFactor - 1) < 0.0005) {
    lines.push('打法照旧，客人一单约 ' + _band.low + '–' + _band.high + ' 元。开了店站稳后，可以改走亲民走量或品质升级。');
  } else {
    var _adaptLeft = brandStanceAdaptLeft(b, day);
    lines.push('眼下走' + _stance.label + '，客人一单约 ' + _band.low + '–' + _band.high + ' 元；这个打法让日常来客比寻常'
      + brandPctText(_stanceFactor)
      + (_adaptLeft > 0 ? '，客人还在适应，再过 ' + _adaptLeft + ' 天到位' : '')
      + (_stance.repDelta > 0 ? '，美誉度慢慢往上涨。' : _stance.repDelta < 0 ? '，美誉度慢慢往下掉。' : '。'));
  }
  if (b.firstStore) {
    if (b.firstStore.status === '已开业') {
      var fs = b.firstStore;
      lines.push('首店在' + fs.city + '·' + fs.zone + '，' + brandDateText(fs.openDay) + '开业，' + fs.area + '㎡ / ' + fs.seats + ' 个座位，月租 ' + brandMoney(fs.rentMonthly) + '，店长' + fs.mgr + '带 ' + fs.staff + ' 个人。');
    } else if (b.firstStore.status === '待选址开业') {
      lines.push('首店筹备好了，接下来选址开业。筹备金 ' + brandMoney(b.firstStore.budget) + ' 已经在这个牌子的账上，开业时花在这家店上。');
      brandFirstStoreSites(b.id).forEach(function (s) {
        lines.push('能选的点位：' + s.city + '·' + s.zone + '，' + s.area + '㎡，月租 ' + brandMoney(s.rentMonthly) + '，评分 ' + s.score + '，预计一天约 ' + s.expectedFlow + ' 位客人，店里 ' + s.staff + ' 个人。');
      });
    } else {
      lines.push('首店筹备中，批了 ' + brandMoney(b.firstStore.budget) + '，到 ' + brandDateText(b.firstStore.readyDay) + ' 能定下来在哪儿开。');
    }
  } else if (b.stage === 'first') {
    lines.push('独立首店正在筹备。');
  }
  var isAcquired = b.source === 'acquired';
  var copyGate = (firstOpened || isAcquired) ? brandCopyGate(b.id) : null;
  if (isAcquired && b.handover) {
    lines.push('收购接手的牌子，接手时 ' + (b.handover.storeCount || 0) + ' 家店' + (b.handover.positioning ? '，' + b.handover.positioning : '') + '。');
  }
  if (firstOpened || isAcquired) {
    brandCopyRecords(b).forEach(function (r) {
      lines.push('第 ' + r.seq + ' 家店在' + r.city + '·' + r.zone + '，' + brandDateText(r.openDay) + '开业，' + r.area + '㎡ / ' + r.seats + ' 个座位，月租 ' + brandMoney(r.rentMonthly) + '，店长' + r.mgr + '带 ' + r.staff + ' 个人。');
    });
    lines.push('这个牌子现在 ' + copyGate.storeCount + ' 家店。');
    var report = brandStoreReport(b.id);
    report.lines.forEach(function (l) { lines.push(l); });
    (b.closedStores || []).forEach(function (r) {
      lines.push(r.name + '已经关店回炉，净花了 ' + brandMoney(r.netCost) + '，' + r.transferred + ' 名员工转到同牌子其他店、' + r.released + ' 名协商解除。');
    });
    copyGate.lines.forEach(function (l) { lines.push(l); });
    if (copyGate.ok) {
      brandCopySites(b.id).forEach(function (s) {
        lines.push('能选的点位：' + s.city + '·' + s.zone + '，' + s.area + '㎡，月租 ' + brandMoney(s.rentMonthly) + '，评分 ' + s.score + '，预计一天约 ' + s.expectedFlow + ' 位客人，店里 ' + s.staff + ' 个人。');
      });
    }
  }
  if (b.frozen) lines.push(b.reviewMark || '花的钱超了批的上限，钱先停住了，等评审。');
  var controls = '';
  var dead = (b.stage === 'shelved' || b.stage === 'closed');
  if (b.approvalStatus === '待审批') {
    controls += '<div style="font-size:12.5px;font-weight:800;color:#F5C86B">立项已经报上去了，去审批中心批。批下来执行付款后，钱就到这个牌子的账上。</div>';
  } else if (b.approvalStatus === '已驳回') {
    controls += '<div style="font-size:12.5px;font-weight:800;color:#FF9D9D">立项被驳回了，这个牌子先放着。</div>';
  } else if (dead) {
    controls += '<div style="font-size:12.5px;font-weight:800;color:var(--mut)">' + (b.stage === 'closed' ? '这个牌子已经停了。' : '牌子先收着，商标留着，以后想做再说。') + '</div>';
  } else {
    var btn = function (act, label, red) {
      return '<button class="actBtn' + (red ? ' red' : '') + '" data-brand-act="' + act + '" data-brand-id="' + b.id + '">' + label + '</button>';
    };
    if (!b.pilot && b.stage === 'pilot') {
      controls += '<span style="font-size:12.5px;font-weight:800">档口开在哪家店</span><select data-brand-host="' + b.id + '">' + brandsStoreOptions(b.pilotHostStoreId) + '</select>' + btn('start', '开档口');
    }
    var readyVerdict = b.pilot && !b.pilot.verdict && gate && gate.ready && !(b.pilot.watchUntil && day <= b.pilot.watchUntil);
    if (readyVerdict && gate.pass) {
      controls += btn('verdict-pass', '开独立首店');
    } else if (readyVerdict && !gate.pass) {
      if ((b.pilot.watchCount || 0) < BRAND_PARAMS.pilotWatchMax) controls += btn('verdict-watch', '再观察' + BRAND_PARAMS.pilotWatchDays + '天');
      if (b.pilotRetries < BRAND_PARAMS.pilotRetries) {
        controls += '<select data-brand-host="' + b.id + '">' + brandsStoreOptions(b.pilot.hostStoreId) + '</select>' + btn('verdict-retry', '换一家店再试');
      }
      controls += btn('verdict-shelve', '牌子先收着', true);
    }
    if (b.canPromote) {
      controls += btn('promote', '批 ' + brandMoney(BRAND_PARAMS.firstStoreBudget) + ' 筹备首店');
    }
    if (b.firstStore && b.firstStore.status === '待选址开业') {
      var siteOpts = brandFirstStoreSites(b.id).map(function (s) {
        return '<option value="' + s.siteId + '">' + s.city + '·' + s.zone + ' · ' + s.area + '㎡ · 月租 ' + brandMoney(s.rentMonthly) + ' · 评分 ' + s.score + '</option>';
      }).join('');
      controls += '<span style="font-size:12.5px;font-weight:800">首店开在哪儿</span><select data-brand-site="' + b.id + '">' + siteOpts + '</select>' + btn('open-first', '选址开业');
    }
    if (copyGate && copyGate.ok) {
      var copyOpts = brandCopySites(b.id).map(function (s) {
        return '<option value="' + s.siteId + '">' + s.city + '·' + s.zone + ' · ' + s.area + '㎡ · 月租 ' + brandMoney(s.rentMonthly) + ' · 评分 ' + s.score + '</option>';
      }).join('');
      controls += '<span style="font-size:12.5px;font-weight:800">第 ' + (copyGate.storeCount + 1) + ' 家开在哪儿</span>'
        + '<select data-brand-copy-site="' + b.id + '" style="min-height:44px">' + copyOpts + '</select>'
        + '<button class="actBtn" data-brand-act="open-copy" data-brand-id="' + b.id + '" style="min-height:44px;padding:10px 18px">再开一家</button>';
    }
    if (firstOpened || isAcquired) {
      brandStoreReport(b.id).stores.forEach(function (r) {
        if (r.ok || r.rectifying) return;
        var rp = brandRectifyPreview(b.id, r.storeId);
        if (rp.ok) controls += '<button class="actBtn" data-brand-act="rectify-store" data-brand-id="' + b.id + '" data-brand-store="' + r.storeId + '" style="min-height:44px;padding:10px 18px">整改' + r.name + '</button>';
        var cp = brandClosePreview(b.id, r.storeId);
        if (cp.ok) controls += '<button class="actBtn red" data-brand-act="close-store" data-brand-id="' + b.id + '" data-brand-store="' + r.storeId + '" style="min-height:44px;padding:10px 18px">关店回炉' + r.name + '</button>';
      });
    }
    /* 投营销与会员互通参加/退出（v2.29） */
    if (!b.frozen) {
      controls += '<input type="number" min="' + BRAND_PARAMS.assetMktMin + '" step="5000" value="20000" data-brand-mkt="' + b.id + '" style="width:110px;min-height:44px">'
        + '<button class="actBtn" data-brand-act="invest-mkt" data-brand-id="' + b.id + '" style="min-height:44px;padding:10px 18px">投一笔营销</button>';
    }
    if (brandStoresRaw(b).length > 0) {
      controls += (b.memberLink && b.memberLink.joined)
        ? '<button class="actBtn" data-brand-act="link-leave" data-brand-id="' + b.id + '" style="min-height:44px;padding:10px 18px">退出会员互通</button>'
        : '<button class="actBtn" data-brand-act="link-join" data-brand-id="' + b.id + '" style="min-height:44px;padding:10px 18px">加入会员互通</button>';
    }
    /* 换打法（v2.76）：挑走法、点调整，先看清花多少钱、
     * 来客与美誉怎么变再拍板；取消什么都不改。 */
    if (brandStoresRaw(b).length > 0 && !b.frozen) {
      var _curStance = brandStanceOf(b).key;
      var _stanceOpts = ['value', 'steady', 'premium'].map(function (k) {
        return '<option value="' + k + '"' + (k === _curStance ? ' selected' : '') + '>'
          + BRAND_STANCES[k].label + (k === _curStance ? '（眼下）' : '') + '</option>';
      }).join('');
      controls += '<span style="font-size:12.5px;font-weight:800">这个牌子怎么打</span>'
        + '<select data-brand-stance="' + b.id + '" style="min-height:44px">' + _stanceOpts + '</select>'
        + '<button class="actBtn" data-brand-act="set-stance" data-brand-id="' + b.id + '" style="min-height:44px;padding:10px 18px">调整定位</button>';
    }
    if (!b.frozen) {
      var remainCap = (b.stage === 'pilot' || (b.stage === 'watch' && (!b._watchFrom || b._watchFrom === 'pilot'))) ? Math.max(0, BRAND_PARAMS.stageCaps.pilot - view.approved) : 50000;
      controls += '<input type="number" min="1" step="1000" value="' + (remainCap > 0 ? remainCap : 10000) + '" data-brand-amount="' + b.id + '" style="width:110px">' + btn('allocate', '再批一笔钱');
      if (remainCap <= 0) controls += '<span style="font-size:12px;color:var(--mut);font-weight:800">档口试点最多批 ' + brandMoney(BRAND_PARAMS.stageCaps.pilot) + '，已经批满了</span>';
    }
    controls += '<select data-brand-head="' + b.id + '">' + brandsHeadOptions(b) + '</select>' + btn('head', head ? '换负责人' : '定负责人');
  }
  var msg = brandsCardMsg[b.id] || '';
  return '<div class="miniCard glass" style="margin-top:10px"><h4>' + b.name + ' · ' + (b.kind || '') + ' · ' + brandsStageLabel(b)
    + (b.awaitingVerdict ? ' · 等评审' : '') + (b.frozen ? ' · 钱停住了' : '') + '</h4>'
    + '<div style="font-size:12.5px;font-weight:700;line-height:1.8">' + lines.join('<br>') + '</div>'
    + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">' + controls + '</div>'
    + '<div style="font-size:12.5px;font-weight:800;margin-top:6px">' + msg + '</div></div>';
}
function brandsCardsHTML() {
  var list = brandState().list.filter(function (b) { return b.id !== 'main'; });
  if (!list.length) return '';
  return '<h4 style="margin-top:14px">品牌近况</h4>' + list.map(brandsCardHTML).join('');
}
function brandsWizardHTML() {
  var kinds = BRAND_KIND_POOL.map(function (r) { return '<option' + (brandsWizard.kind === r.kind ? ' selected' : '') + '>' + r.kind + '</option>'; }).join('');
  var names = (BRAND_NAME_POOL[brandsWizard.kind] || []).map(function (n) { return '<option' + (brandsWizard.name === n ? ' selected' : '') + '>' + n + '</option>'; }).join('');
  var hosts = brandsStoreOptions(brandsWizard.hostStoreId);
  var cands = brandHeadCandidates(20);
  var heads = cands.length ? cands.map(function (e) {
    var dept = brandDeptName(e);
    return '<option value="' + e.id + '"' + (String(brandsWizard.headEmpId) === String(e.id) ? ' selected' : '') + '>' + e.name + ' · ' + (e.pos || '') + (dept ? ' · ' + dept : '') + '</option>';
  }).join('') : '<option value="">花名册里暂时没合适的人</option>';
  var row = brandKindRow(brandsWizard.kind);
  return '<h4 style="margin-top:14px">做一个新牌子</h4>' +
    '<div class="formGrid"><div><label>先选做什么</label><select id="bwKind">' + kinds + '</select></div>' +
    '<div><label>挑个名字（选完当场查商标）</label><select id="bwName">' + names + '</select></div>' +
    '<div><label>档口开在哪家店</label><select id="bwHost">' + hosts + '</select></div>' +
    '<div><label>谁来带这个牌子</label><select id="bwHead">' + heads + '</select></div></div>' +
    (row ? '<div style="font-size:12px;color:var(--mut);font-weight:700">' + row.kind + '：客人一单大约花 ' + row.ticket[0] + '–' + row.ticket[1] + ' 元，食材钱大约占 ' + row.cost[0] + '%–' + row.cost[1] + '%。好处：' + row.synergy + '；要小心：' + row.conflict + '。先批最多 ' + brandMoney(BRAND_PARAMS.stageCaps.pilot) + '，在店里开档口试 ' + BRAND_PARAMS.pilotDays + ' 天，试好了再谈开店。</div>' : '') +
    '<div style="display:flex;gap:10px;align-items:center;margin-top:8px"><button class="actBtn" id="bwCheck">查这个名字能不能用</button><button class="actBtn" id="bwGo">提交立项</button><span id="bwMsg" style="font-size:12.5px;font-weight:800">' + (brandsWizard.msg || '') + '</span></div>';
}
/* 几个牌子摆在一起的近况 + 会员互通总开关（v2.29） */
function brandsPortfolioHTML() {
  var rep = brandPortfolioReport();
  var rows = rep.brands.map(function (x) {
    return '<tr><td>' + x.name + '</td><td>' + x.kind + '</td><td class="r">' + x.storeCount + ' 家</td>'
      + '<td>' + (x.cities.join('、') || '—') + '</td>'
      + '<td class="r">来客' + brandPctText(x.factor) + '</td></tr>';
  }).join('');
  return '<h4 style="margin-top:14px">几个牌子摆在一起</h4>'
    + (rows ? '<table class="pl"><tr><th>品牌</th><th>做什么</th><th class="r">门店</th><th>在哪些城市</th><th class="r">互相影响后</th></tr>' + rows + '</table>' : '')
    + '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:6px">' + rep.lines.join('<br>') + '</div>';
}
function brandsMemberLinkHTML() {
  var view = brandMemberLinkView();
  var main = brandById('main');
  var mainAsset = brandAssetView('main');
  var tierOpts = [['same', '同级互认（黑金到哪家都是黑金）'], ['down1', '到副牌降一档认（黑金按金卡认）']].map(function (o) {
    return '<option value="' + o[0] + '"' + (view.tierMapMode === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
  }).join('');
  var rateOpts = [1, 0.9, 0.8, 0.5].map(function (r) {
    return '<option value="' + r + '"' + (Math.abs(view.pointsRate - r) < 0.001 ? ' selected' : '') + '>积分按 ' + r + ' 入账</option>';
  }).join('');
  var brandRows = view.brands.map(function (x) {
    return '<div style="font-size:12.5px;font-weight:700;padding:3px 0">「' + x.name + '」' + x.storeCount + ' 家店 · '
      + (x.joined ? '参加互通' : '没参加')
      + (x.repurchaseFactor > 1 ? ' · 老客人多回来约 ' + Math.round((x.repurchaseFactor - 1) * 1000) / 10 + '%' : '')
      + '</div>';
  }).join('');
  var recent = view.ledger.slice(0, 5).map(function (e) {
    return '<div style="font-size:12px;padding:3px 0;border-bottom:1px dashed var(--line,#2a3444)">'
      + brandDateText(e.day) + ' · ' + (e.type === '没结成'
        ? '互通账没结成：' + (e.why || '')
        : '互通消费 ' + brandMoney(e.crossRevenue) + '，权益成本 ' + brandMoney(e.paidTotal)
          + '，增量营收 ' + brandMoney(e.incrementalRevenue)) + '</div>';
  }).join('');
  var btn = function (act, label) {
    return '<button class="actBtn" data-brand-act="' + act + '" data-brand-id="main" style="min-height:44px;padding:10px 18px">' + label + '</button>';
  };
  return '<h4 style="margin-top:14px">会员卡几个牌子通用</h4>'
    + '<div style="font-size:12.5px;font-weight:700;line-height:1.8">'
    + '行无疆知名度 ' + Math.round(mainAsset.awareness) + '、美誉度 ' + Math.round(mainAsset.reputation) + '。'
    + brandAssetFactors('main').lines.join('') + '<br>'
    + (view.enabled
      ? (view.effective ? '互通开着，参加的牌子会员卡通用、积分通用，每天结一笔账。' : '互通开关开着，但参加的牌子还不够两个，先让另一个开了店的牌子加入。')
      : '互通还没开，各牌子的会员卡各认各的。开起来后老客人会多跑几家，权益成本按各牌子营收分摊。')
    + '</div>' + brandRows
    + '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:6px">' + view.plan.lines.join('<br>') + '</div>'
    + (view.totals.settleDays ? '<div style="font-size:12.5px;font-weight:700;line-height:1.8">互通以来结了 ' + view.totals.settleDays
      + ' 天账：互通消费共 ' + brandMoney(view.totals.crossRevenue) + '，权益成本共 ' + brandMoney(view.totals.benefitCost)
      + '，增量营收共 ' + brandMoney(view.totals.incrementalRevenue) + '。</div>' : '')
    + recent
    + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">'
    + (view.enabled ? btn('link-off', '停掉会员互通') : btn('link-on', '开会员互通'))
    + '<select id="bwTierMap" style="min-height:44px">' + tierOpts + '</select>'
    + '<select id="bwPointsRate" style="min-height:44px">' + rateOpts + '</select>'
    + btn('link-rules', '就按这个认')
    + (main && main.memberLink && main.memberLink.joined ? btn('link-leave', '行无疆退出互通') : btn('link-join', '行无疆加入互通'))
    + '<input type="number" min="' + BRAND_PARAMS.assetMktMin + '" step="10000" value="50000" data-brand-mkt="main" style="width:110px;min-height:44px">'
    + btn('invest-mkt', '给行无疆投一笔营销')
    + '</div>'
    + '<div style="font-size:12.5px;font-weight:800;margin-top:6px">' + (brandsCardMsg.main || '') + '</div>';
}
/* 招牌值多少钱 + 子品牌一览 + 把招牌授权给别人用（v2.46） */
function brandsValueHTML() {
  var rep = brandValueReport();
  var rows = rep.brands.map(function (v) {
    var trend = v.history.slice(-6).map(function (h) { return brandMoney(h.value); }).join(' → ');
    return '<tr><td>' + v.name + '</td><td class="r">' + brandMoney(v.value) + '</td>'
      + '<td class="r">' + v.storeCount + ' 家直营' + (v.franchiseCount ? ' · ' + v.franchiseCount + ' 家加盟' : '')
      + (v.licenseCount ? ' · ' + v.licenseCount + ' 份授权' : '') + '</td>'
      + '<td class="r">' + brandMoney(v.annualRevenue) + '</td>'
      + '<td style="font-size:12px">' + trend + '</td></tr>';
  }).join('');
  var lines = rep.brands.map(function (v) { return v.lines.slice(0, 2).join(''); }).join('<br>');
  return '<h4 style="margin-top:14px">招牌值多少钱</h4>'
    + '<table class="pl"><tr><th>品牌</th><th class="r">招牌约值</th><th class="r">店面</th><th class="r">一年生意约</th><th>近来走势</th></tr>' + rows + '</table>'
    + '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:6px">' + lines + '<br>' + rep.lines.join('') + '</div>';
}
function brandsSubMatrixHTML() {
  var rep = brandMatrixReport();
  var rows = rep.brands.map(function (x) {
    return '<tr><td>' + x.name + '</td><td>' + x.positioning + '</td><td>' + x.priceBand.text + '</td>'
      + '<td class="r">' + x.storeCount + ' 家</td><td>' + (x.cities.join('、') || '—') + '</td>'
      + '<td class="r">' + (x.cannibalEffect < 0 ? '抢客约 ' + Math.round(-x.cannibalEffect * 1000) / 10 + '%' : '不抢客') + '</td>'
      + '<td class="r">' + (x.synergyEffect > 0 ? '顺带约 ' + Math.round(x.synergyEffect * 1000) / 10 + '%' : '—') + '</td>'
      + '<td class="r">来客' + brandPctText(x.factor) + '</td></tr>';
  }).join('');
  var storeLines = rep.brands.filter(function (x) { return x.stores.length; }).map(function (x) {
    return '「' + x.name + '」的店：' + x.stores.map(function (s) { return s.name; }).join('、') + '。';
  }).join('<br>');
  var controls = rep.brands.filter(function (x) {
    return x.brandId !== 'main' && x.stage !== 'closed' && x.stage !== 'shelved';
  }).map(function (x) {
    var targets = rep.brands.filter(function (t) {
      return t.brandId !== x.brandId && t.stage !== 'closed' && t.stage !== 'shelved';
    }).map(function (t) { return '<option value="' + t.brandId + '">' + t.name + '</option>'; }).join('');
    var frPlan = brandShutdownFranchisePlan(x.brandId);
    var frRows = frPlan.count ? '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:6px">'
      + frPlan.lines.join('<br>') + '</div>' + frPlan.items.map(function (it) {
        var otherTargets = frPlan.targets.filter(function (t) { return t.brandId !== 'main'; })
          .map(function (t) { return '<option value="' + t.brandId + '">' + t.name + '</option>'; }).join('');
        return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px">'
          + '<span style="font-size:12.5px;font-weight:800">' + it.name + '</span>'
          + '<button class="actBtn" data-brand-act="shutdown-fr-main" data-brand-id="' + x.brandId + '" data-fr-key="' + it.key + '" style="min-height:44px;padding:10px 18px">换挂行无疆（花 ' + brandMoney(it.rebrandCost) + '）</button>'
          + (otherTargets ? '<select data-fr-target="' + it.key + '" style="min-height:44px">' + otherTargets + '</select>'
            + '<button class="actBtn" data-brand-act="shutdown-fr-rebrand" data-brand-id="' + x.brandId + '" data-fr-key="' + it.key + '" style="min-height:44px;padding:10px 18px">换挂这个子品牌</button>' : '')
          + '<button class="actBtn" data-brand-act="shutdown-fr-terminate" data-brand-id="' + x.brandId + '" data-fr-key="' + it.key + '" style="min-height:44px;padding:10px 18px">协商解约（赔 ' + brandMoney(it.terminateComp) + '、退保证金 ' + brandMoney(it.depositRefund) + '）</button>'
          + (it.opened ? '<span style="font-size:12.5px;font-weight:700">转让后换挂</span>'
            + '<select data-fr-transfer-target="' + it.key + '" style="min-height:44px">'
            + frPlan.targets.map(function (t) {
                return '<option value="' + t.brandId + '"' + (t.brandId === 'main' ? ' selected' : '') + '>' + t.name + '</option>';
              }).join('') + '</select>'
            + '<button class="actBtn" data-brand-act="shutdown-fr-transfer" data-brand-id="' + x.brandId + '" data-fr-key="' + it.key + '" style="min-height:44px;padding:10px 18px">转让给新加盟商并换挂所选招牌（约值 ' + brandMoney(it.transferValue) + '）</button>' : '')
          + '</div>';
      }).join('') : '';
    return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">'
      + '<span style="font-size:12.5px;font-weight:800">「' + x.name + '」</span>'
      + '<select data-merge-target="' + x.brandId + '" style="min-height:44px">' + targets + '</select>'
      + '<button class="actBtn" data-brand-act="merge-brand" data-brand-id="' + x.brandId + '" style="min-height:44px;padding:10px 18px">并进这个牌子</button>'
      + '<button class="actBtn red" data-brand-act="shutdown-brand" data-brand-id="' + x.brandId + '" style="min-height:44px;padding:10px 18px">关停这个牌子</button>'
      + '</div>' + frRows;
  }).join('');
  return '<h4 style="margin-top:14px">子品牌一览</h4>'
    + '<table class="pl"><tr><th>品牌</th><th>定位</th><th>价位</th><th class="r">门店</th><th>在哪些城市</th><th class="r">互相抢客</th><th class="r">互相顺带</th><th class="r">合起来</th></tr>' + rows + '</table>'
    + (storeLines ? '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:6px">' + storeLines + '</div>' : '')
    + controls;
}
function brandsLicenseHTML() {
  var view = brandLicenseView();
  var html = '<h4 style="margin-top:14px">把招牌授权给别人用</h4>'
    + '<div style="font-size:12.5px;font-weight:700;line-height:1.8">' + view.lines.join('')
    + '签约收授权费，生意分成每 ' + BRAND_PARAMS.licenseSettleDays + ' 天结一次到账；品控保证金先押着不算收入；每 '
    + BRAND_PARAMS.licenseInspectDays + ' 天派人巡检一回，不过先警告扣保证金，再不过收回招牌。</div>';
  if (view.licenses.length) {
    html += view.licenses.map(function (lic) {
      var active = lic.state === '营业中' || lic.state === '整改中';
      var btns = '';
      if (active) {
        btns += '<button class="actBtn" data-brand-act="license-inspect" data-brand-id="' + lic.brandId + '" data-license-id="' + lic.licenseId + '" style="min-height:44px;padding:10px 18px">派人巡检</button>'
          + '<button class="actBtn" data-brand-act="license-renew" data-brand-id="' + lic.brandId + '" data-license-id="' + lic.licenseId + '" style="min-height:44px;padding:10px 18px">谈续约</button>'
          + '<button class="actBtn red" data-brand-act="license-revoke" data-brand-id="' + lic.brandId + '" data-license-id="' + lic.licenseId + '" style="min-height:44px;padding:10px 18px">收回招牌</button>';
      } else if (lic.state === '已到期') {
        btns += '<button class="actBtn" data-brand-act="license-renew" data-brand-id="' + lic.brandId + '" data-license-id="' + lic.licenseId + '" style="min-height:44px;padding:10px 18px">谈续约</button>';
      }
      return '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:6px">' + lic.lines.join('')
        + (lic.warnings ? '已经警告过 ' + lic.warnings + ' 回，再巡检不过就收回招牌。' : '')
        + '</div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px">' + btns + '</div>';
    }).join('');
    html += '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:6px">授权以来：授权费共 '
      + brandMoney(view.totals.fee) + '、分成共 ' + brandMoney(view.totals.royalty)
      + '，保证金还押着 ' + brandMoney(view.totals.depositHeld) + '（不算收入）。</div>';
  } else {
    html += '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:6px">眼下还没有把招牌借给别人用。</div>';
  }
  brandState().list.forEach(function (b) {
    if (b.stage === 'closed' || b.stage === 'shelved') return;
    var elig = brandLicenseEligible(b);
    if (!elig.ok) {
      html += '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:6px">「' + b.name + '」还借不出去：' + elig.reasons.join('') + '</div>';
      return;
    }
    var cands = brandLicenseCandidates(b.id).slice(0, 3);
    html += '<div style="font-size:12.5px;font-weight:800;margin-top:8px">想借「' + b.name + '」招牌的人</div>'
      + cands.map(function (c) {
        return '<div style="font-size:12.5px;font-weight:700;line-height:1.8;margin-top:4px">' + c.lines.join('')
          + '对方' + c.reputationLabel + '。</div>'
          + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px">'
          + '<button class="actBtn" data-brand-act="license-sign" data-brand-id="' + b.id + '" data-candidate-id="' + c.candidateId + '" style="min-height:44px;padding:10px 18px">把招牌借给' + c.licensee + '</button></div>';
      }).join('');
  });
  return html;
}
function brandsCenterHome(el, B, d) {
  if (!el) return;
  el.innerHTML = brandsMatrixHTML() + brandsCardsHTML()
    + '<div class="miniCard glass" style="margin-top:10px">' + brandsValueHTML() + brandsSubMatrixHTML() + brandsLicenseHTML() + '</div>'
    + '<div class="miniCard glass" style="margin-top:10px">' + brandsPortfolioHTML() + brandsMemberLinkHTML() + '</div>'
    + '<div class="miniCard glass" style="margin-top:10px">' + brandsWizardHTML() + '</div>';
  /* 近况卡上的事：先看能不能办，再把金额和后果说清请老板点头，
   * 办成办不成都有回话，办完重画本页看新账。 */
  try {
    if (typeof el.querySelectorAll === 'function') {
      el.querySelectorAll('[data-brand-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var act = btn.dataset.brandAct, id = btn.dataset.brandId;
          var b = brandById(id);
          if (!b) return;
          function pick(sel) { try { return el.querySelector(sel); } catch (e) { return null; } }
          function say(msg) { brandsCardMsg[id] = msg; brandsToast(msg); }
          function done(r, okMsg) {
            say(r && r.ok ? okMsg : ((r && r.reason) || '没能办成。'));
            brandsCenterHome(el, B, d);
          }
          var view = brandBudgetView(b);
          if (act === 'start') {
            var hostSel = pick('[data-brand-host="' + id + '"]');
            var host = brandStoreById(hostSel ? hostSel.value : b.pilotHostStoreId);
            if (b.approvalStatus !== '已批准') { say('立项还没批下来，先去审批中心批。'); return; }
            if (!b.headEmpId || !brandHeadActive(b)) { say('先定负责人，才能开档口。'); return; }
            if (!host) { say('先选档口开在哪家店。'); return; }
            if (!brandsConfirm('在' + (host.name || '这家店') + '给「' + b.name + '」开档口，试 ' + BRAND_PARAMS.pilotDays + ' 天。档口每天的食材钱从这个牌子的账上出，账上现在还能花 ' + brandMoney(view.available) + '。开吗？')) return;
            done(brandStartPilot(id, host.id), '✔ 「' + b.name + '」档口开起来了，试 ' + BRAND_PARAMS.pilotDays + ' 天。');
          } else if (act === 'allocate') {
            var amtEl = pick('[data-brand-amount="' + id + '"]');
            var amount = Math.round(+((amtEl && amtEl.value) || 0));
            if (b.frozen) { say('这个牌子的钱先停住了，等评审结论再批。'); return; }
            if (amount <= 0) { say('先填要批多少钱。'); return; }
            if ((b.stage === 'pilot' || b.stage === 'watch') && view.approved + amount > BRAND_PARAMS.stageCaps.pilot) {
              say('档口试点最多批 ' + brandMoney(BRAND_PARAMS.stageCaps.pilot) + '，已经批了 ' + brandMoney(view.approved) + '，再批就超了。'); return;
            }
            if (brandCash() < amount) { say('集团账上现金不够，要批 ' + brandMoney(amount) + '，账上只有 ' + brandMoney(brandCash()) + '。'); return; }
            if (!brandsConfirm('从集团现金里再批 ' + brandMoney(amount) + ' 给「' + b.name + '」，钱到账后这个牌子的账上能花 ' + brandMoney(view.available + amount) + '。批吗？')) return;
            var _allocR = brandAllocateBudget(id, amount, b.stage);
            if (_allocR && !_allocR.ok && _allocR.needFounderConfirm && brandsConfirm(_allocR.reason + '\n\n你确认亲手拍板批这笔钱吗？'))
              _allocR = brandAllocateBudget(id, amount, b.stage, { founderConfirmed: true });
            done(_allocR, '✔ ' + brandMoney(amount) + ' 已经到「' + b.name + '」的账上。');
          } else if (act === 'head') {
            var headSel2 = pick('[data-brand-head="' + id + '"]');
            var empId = headSel2 ? headSel2.value : null;
            var chk = brandHeadCheck(id, empId);
            if (!chk.ok) { say(chk.reason); return; }
            var old = b.headEmpId ? brandEmpById(b.headEmpId) : null;
            if (old && String(old.id) === String(empId)) { say(chk.head.name + '已经在带这个牌子了。'); return; }
            if (!brandsConfirm('让' + chk.head.name + '来带「' + b.name + '」' + (old ? '，' + old.name + '回到原部门/原岗位' : '') + '。定吗？')) return;
            done(brandSetHead(id, empId), '✔ 「' + b.name + '」的负责人定了：' + chk.head.name + '。');
          } else if (act === 'verdict-pass') {
            var gate1 = brandPilotGate(b);
            if (!gate1.pass) { say('三条线还没都达线，评不了通过。'); return; }
            if (!brandsConfirm('「' + b.name + '」档口三条线都达线了。评通过后，就能批 ' + brandMoney(BRAND_PARAMS.firstStoreBudget) + ' 筹备独立首店。定吗？')) return;
            done(brandPilotVerdict(id), '✔ 「' + b.name + '」评审通过，可以批钱筹备首店了。');
          } else if (act === 'verdict-watch') {
            if ((b.pilot.watchCount || 0) >= BRAND_PARAMS.pilotWatchMax) { say('已经多看了 ' + BRAND_PARAMS.pilotWatchMax + ' 回了，这回要么换一家店再试，要么先收起来。'); return; }
            if (!brandsConfirm('「' + b.name + '」还没达线，再多看 ' + BRAND_PARAMS.pilotWatchDays + ' 天，档口照常开，食材钱照常从这个牌子的账上出。已经多看过 ' + (b.pilot.watchCount || 0) + ' 回，最多 ' + BRAND_PARAMS.pilotWatchMax + ' 回。定吗？')) return;
            done(brandPilotVerdict(id, 'watch'), '✔ 「' + b.name + '」再多看 ' + BRAND_PARAMS.pilotWatchDays + ' 天。');
          } else if (act === 'verdict-retry') {
            var hostSel2 = pick('[data-brand-host="' + id + '"]');
            var host2 = brandStoreById(hostSel2 ? hostSel2.value : null);
            if (b.pilotRetries >= BRAND_PARAMS.pilotRetries) { say('已经换过一家店再试了，这回要么再多看几天，要么先收起来。'); return; }
            if (!host2) { say('先选换到哪家店再试。'); return; }
            if (!brandsConfirm('把「' + b.name + '」的档口换到' + (host2.name || '另一家店') + '再试 ' + BRAND_PARAMS.pilotDays + ' 天。之前花的钱不退，这个牌子的账上还能花 ' + brandMoney(view.available) + '。只能换这一回。定吗？')) return;
            done(brandPilotVerdict(id, 'retry', { retryHostStoreId: host2.id }), '✔ 「' + b.name + '」换到' + (host2.name || '另一家店') + '再试一回。');
          } else if (act === 'verdict-shelve') {
            if (!brandsConfirm('把「' + b.name + '」先收起来，档口停掉，商标留着。已经花了的 ' + brandMoney(view.spent) + ' 收不回来。定吗？')) return;
            done(brandPilotVerdict(id, 'shelved'), '「' + b.name + '」先收起来了，商标留着。');
          } else if (act === 'promote') {
            if (!b.canPromote) { say('档口还没评审通过，不能批首店的钱。'); return; }
            if (b.frozen) { say('这个牌子的钱先停住了，等评审结论再批首店的钱。'); return; }
            if (brandCash() < BRAND_PARAMS.firstStoreBudget) { say('集团账上现金不够，首店筹备金要 ' + brandMoney(BRAND_PARAMS.firstStoreBudget) + '，账上只有 ' + brandMoney(brandCash()) + '。'); return; }
            if (!brandsConfirm('批 ' + brandMoney(BRAND_PARAMS.firstStoreBudget) + ' 给「' + b.name + '」筹备独立首店，从集团现金里出，筹备 ' + BRAND_PARAMS.firstStoreDays + ' 天。店还没开，选址开业是后面的事。'
              + brandsMajorLineText(BRAND_PARAMS.firstStoreBudget) + '批吗？')) return;
            var promoteR = brandPromoteStage(id, 'first');
            if (promoteR && !promoteR.ok && promoteR.needFounderConfirm
                && brandsConfirm(promoteR.reason + '\n\n你确认亲手拍板批首店筹备金吗？'))
              promoteR = brandPromoteStage(id, 'first', { founderConfirmed: true });
            done(promoteR, '✔ 「' + b.name + '」开始筹备首店，' + BRAND_PARAMS.firstStoreDays + ' 天后能定下来在哪儿开。');
          } else if (act === 'open-first') {
            if (!b.firstStore || b.firstStore.status !== '待选址开业') { say('首店还没到选址开业这一步。'); return; }
            if (b.frozen) { say('这个牌子的钱先停住了，等评审结论再开首店。'); return; }
            var siteSel = pick('[data-brand-site="' + id + '"]');
            var sites = brandFirstStoreSites(id);
            var site = null;
            for (var si = 0; si < sites.length; si++) if (sites[si].siteId === (siteSel ? siteSel.value : '')) { site = sites[si]; break; }
            if (!site) site = sites[0] || null;
            if (!site) { say('先挑一个能选的点位。'); return; }
            var fromBrand = Math.min(site.totalCost, view.available);
            var fromCash = site.totalCost - fromBrand;
            if (fromCash > 0 && brandCash() < fromCash) {
              say('开首店要花 ' + brandMoney(site.totalCost) + '，这个牌子的账上还能花 ' + brandMoney(view.available) + '，差的 ' + brandMoney(fromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。');
              return;
            }
            var confirmText = '「' + b.name + '」首店开在' + site.city + '·' + site.zone + '，' + site.area + '㎡ / ' + site.seats + ' 个座位，评分 ' + site.score + '，预计一天约 ' + site.expectedFlow + ' 位客人。'
              + brandDateText(brandDay()) + '开业，店长' + site.mgr + '带 ' + site.staff + ' 个人。'
              + '筹备金 ' + brandMoney(site.totalCost) + ' 这次花掉：装修 ' + brandMoney(site.fitOut) + '、设备首批 ' + brandMoney(site.equipment)
              + '、押金 ' + brandMoney(site.deposit) + '（月租 ' + brandMoney(site.rentMonthly) + ' × ' + BRAND_PARAMS.firstStoreDepositMonths + ' 个月）'
              + '、首批物料/招聘培训/开业活动 ' + brandMoney(site.prep) + '。'
              + (fromCash > 0
                ? '这个牌子的账上出 ' + brandMoney(fromBrand) + '，差的 ' + brandMoney(fromCash) + ' 从集团现金补。'
                : '钱从这个牌子的账上出，不再动集团现金；开完账上还剩 ' + brandMoney(view.available - site.totalCost) + '。')
              + '月租 ' + brandMoney(site.rentMonthly) + ' 开业后照常交。' + brandsMajorLineText(fromCash) + '定吗？';
            if (!brandsConfirm(confirmText)) return;
            var opened = brandOpenFirstStore(id, site.siteId);
            if (opened && !opened.ok && opened.needFounderConfirm
                && brandsConfirm(opened.reason + '\n\n你确认亲手拍板开首店吗？'))
              opened = brandOpenFirstStore(id, site.siteId, { founderConfirmed: true });
            done(opened, opened.ok && opened.store
              ? '✔ 「' + b.name + '」首店在' + opened.store.city + '·' + opened.store.zone + '开业了，店长' + opened.store.mgr + '带 ' + opened.store.staff + ' 个人。'
              : '✔ 「' + b.name + '」首店开业了。');
          } else if (act === 'open-copy') {
            var cg2 = brandCopyGate(id);
            if (!cg2.ok) { say(cg2.lines.join('')); return; }
            var copySel = pick('[data-brand-copy-site="' + id + '"]');
            var copySites = brandCopySites(id);
            var csite = null;
            for (var ci = 0; ci < copySites.length; ci++) if (copySites[ci].siteId === (copySel ? copySel.value : '')) { csite = copySites[ci]; break; }
            if (!csite) csite = copySites[0] || null;
            if (!csite) { say('先挑一个能选的点位。'); return; }
            var cFromBrand = Math.min(csite.totalCost, view.available);
            var cFromCash = csite.totalCost - cFromBrand;
            if (cFromCash > 0 && brandCash() < cFromCash) {
              say('再开一家要花 ' + brandMoney(csite.totalCost) + '，这个牌子的账上还能花 ' + brandMoney(view.available) + '，差的 ' + brandMoney(cFromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。');
              return;
            }
            var copyConfirm = '「' + b.name + '」第 ' + csite.seq + ' 家店开在' + csite.city + '·' + csite.zone + '，' + csite.area + '㎡ / ' + csite.seats + ' 个座位，评分 ' + csite.score + '，预计一天约 ' + csite.expectedFlow + ' 位客人。'
              + brandDateText(brandDay()) + '开业，店长' + csite.mgr + '带 ' + csite.staff + ' 个人。'
              + '一共花 ' + brandMoney(csite.totalCost) + '：装修 ' + brandMoney(csite.fitOut) + '、设备首批 ' + brandMoney(csite.equipment)
              + '、押金 ' + brandMoney(csite.deposit) + '（月租 ' + brandMoney(csite.rentMonthly) + ' × ' + BRAND_PARAMS.firstStoreDepositMonths + ' 个月）'
              + '、首批物料/招聘培训/开业活动 ' + brandMoney(csite.prep) + '。'
              + (cFromCash > 0
                ? '这个牌子的账上出 ' + brandMoney(cFromBrand) + '，差的 ' + brandMoney(cFromCash) + ' 从集团现金补。'
                : '钱从这个牌子的账上出，不再动集团现金；开完账上还剩 ' + brandMoney(view.available - csite.totalCost) + '。')
              + '月租 ' + brandMoney(csite.rentMonthly) + ' 开业后照常交。' + brandsMajorLineText(cFromCash) + '定吗？';
            if (!brandsConfirm(copyConfirm)) return;
            var copyOpened = brandOpenCopyStore(id, csite.siteId);
            if (copyOpened && !copyOpened.ok && copyOpened.needFounderConfirm
                && brandsConfirm(copyOpened.reason + '\n\n你确认亲手拍板再开一家吗？'))
              copyOpened = brandOpenCopyStore(id, csite.siteId, { founderConfirmed: true });
            done(copyOpened, copyOpened.ok && copyOpened.store
              ? '✔ 「' + b.name + '」第 ' + csite.seq + ' 家店在' + copyOpened.store.city + '·' + copyOpened.store.zone + '开业了，店长' + copyOpened.store.mgr + '带 ' + copyOpened.store.staff + ' 个人，这个牌子现在 ' + copyOpened.storeCount + ' 家店。'
              : '✔ 「' + b.name + '」新店开业了。');
          } else if (act === 'rectify-store') {
            var rStoreId = btn.dataset.brandStore;
            var rp2 = brandRectifyPreview(id, rStoreId);
            if (!rp2.ok) { say(rp2.reasons.join('')); return; }
            var rectifyConfirm = '整改' + rp2.store.name + '（健康 ' + rp2.row.health + '、评分 ' + rp2.row.rating + '），第 ' + rp2.seq + ' 回，花 ' + brandMoney(rp2.cost)
              + '（这个牌子的账上出 ' + brandMoney(rp2.fromBrandAccount) + (rp2.fromCash > 0 ? '，差的 ' + brandMoney(rp2.fromCash) + ' 从集团现金补' : '') + '）。'
              + '整改 ' + rp2.days + ' 天，店照常开；到期健康大约回 12–18 点、评分回 0.2–0.4，负责人得力还能多回一点。'
              + '整改完还不达标，就得在关店回炉和再整改一回之间拿主意（一家店最多整改 ' + BRAND_PARAMS.rectifyMax + ' 回）。'
              + brandsMajorLineText(rp2.fromCash) + '定吗？';
            if (!brandsConfirm(rectifyConfirm)) return;
            var rectified = brandRectifyStore(id, rStoreId);
            if (rectified && !rectified.ok && rectified.needFounderConfirm
                && brandsConfirm(rectified.reason + '\n\n你确认亲手拍板整改这家店吗？'))
              rectified = brandRectifyStore(id, rStoreId, { founderConfirmed: true });
            done(rectified, rectified.ok ? '✔ ' + rp2.store.name + '开始整改，' + BRAND_PARAMS.rectifyDays + ' 天后见分晓。' : '没能办成。');
          } else if (act === 'close-store') {
            var cStoreId = btn.dataset.brandStore;
            var cp2 = brandClosePreview(id, cStoreId);
            if (!cp2.ok) { say(cp2.reasons.join('')); return; }
            var closeConfirm = '关掉' + cp2.store.name + '回炉（健康 ' + cp2.row.health + '、评分 ' + cp2.row.rating + '，连续 ' + cp2.row.badDays + ' 天没达标）。'
              + '先付 ' + brandMoney(cp2.gross) + '：提前解约违约金 ' + brandMoney(cp2.penalty) + '（月租 ' + brandMoney(cp2.rentMonthly) + ' × ' + BRAND_PARAMS.closePenaltyMonths + ' 个月，押金不退）、员工安置 ' + brandMoney(cp2.severance) + '（' + cp2.staff + ' 人）。'
              + '设备回收 ' + brandMoney(cp2.recovery) + ' 进这个牌子的账，净花 ' + brandMoney(cp2.netCost) + '。'
              + '这个牌子的账上出 ' + brandMoney(cp2.fromBrandAccount) + (cp2.fromCash > 0 ? '，差的 ' + brandMoney(cp2.fromCash) + ' 从集团现金补' : '') + '。'
              + cp2.transferred + ' 名员工转到同牌子其他店、' + cp2.released + ' 名协商解除。这家店关了就不再接客，这个牌子剩 ' + (cp2.storeCount - 1) + ' 家店。'
              + brandsMajorLineText(cp2.fromCash) + '定吗？';
            if (!brandsConfirm(closeConfirm)) return;
            var closedR = brandCloseStore(id, cStoreId);
            if (closedR && !closedR.ok && closedR.needFounderConfirm
                && brandsConfirm(closedR.reason + '\n\n你确认亲手拍板关这家店吗？'))
              closedR = brandCloseStore(id, cStoreId, { founderConfirmed: true });
            done(closedR, closedR.ok ? '✔ ' + cp2.store.name + '关店回炉了，这个牌子现在 ' + closedR.storeCount + ' 家店。' : '没能办成。');
          } else if (act === 'invest-mkt') {
            var mktEl = pick('[data-brand-mkt="' + id + '"]');
            var mktAmt = Math.round(+((mktEl && mktEl.value) || 0));
            if (mktAmt < BRAND_PARAMS.assetMktMin || mktAmt > BRAND_PARAMS.assetMktMax) {
              say('一笔营销要在 ' + brandMoney(BRAND_PARAMS.assetMktMin) + ' 到 ' + brandMoney(BRAND_PARAMS.assetMktMax) + ' 之间。'); return;
            }
            var mktFrom = id === 'main'
              ? '从集团现金里出'
              : '先花这个牌子账上的钱（还能花 ' + brandMoney(view.available) + '），差额从集团现金补';
            if (!brandsConfirm('给「' + b.name + '」投 ' + brandMoney(mktAmt) + ' 做营销，' + mktFrom
              + '。接下来几天知道这个牌子的人会多起来，知名度慢慢涨；店里口碑本来就好时，美誉度也顺带涨一点。'
              + brandsMajorLineText(id === 'main' ? mktAmt : Math.max(0, mktAmt - view.available)) + '投吗？')) return;
            var mktR = brandInvestMarketing(id, mktAmt);
            if (mktR && !mktR.ok && mktR.needFounderConfirm
                && brandsConfirm(mktR.reason + '\n\n你确认亲手拍板投这笔营销吗？'))
              mktR = brandInvestMarketing(id, mktAmt, { founderConfirmed: true });
            done(mktR, mktR.ok ? '✔ ' + brandMoney(mktAmt) + ' 已经投给「' + b.name + '」做营销，知名度现在 ' + Math.round(mktR.awareness) + '。' : '没能办成。');
          } else if (act === 'link-join' || act === 'link-leave') {
            var joining = act === 'link-join';
            if (!brandsConfirm(joining
              ? '让「' + b.name + '」加入会员互通：其他牌子的会员卡在这个牌子也能用，权益成本按营收分摊，老客人会多回来。定吗？'
              : '让「' + b.name + '」退出会员互通：这个牌子不再认其他牌子的会员卡。定吗？')) return;
            var linkR = brandSetBrandMemberLink(id, joining);
            done(linkR, linkR.ok ? (joining ? '✔ 「' + b.name + '」加入会员互通了。' : '「' + b.name + '」退出会员互通了。') : '没能办成。');
          } else if (act === 'link-on' || act === 'link-off') {
            var plan0 = brandMemberLinkPlan();
            if (act === 'link-on') {
              if (plan0.joined.length < 2) { say('会员互通至少要有两个开了店的牌子参加，先让另一个牌子加入再开。'); return; }
              if (!brandsConfirm('开会员互通：' + plan0.lines.join('') + '从明天起每天结一笔账。开吗？')) return;
            } else if (!brandsConfirm('停掉会员互通，各牌子的会员卡回到各认各的。已经结过的账不动。停吗？')) return;
            var swR = brandSetMemberLink({ enabled: act === 'link-on' });
            done(swR, swR.ok ? (act === 'link-on' ? '✔ 会员互通开起来了，从明天起每天结账。' : '会员互通停了。') : '没能办成。');
          } else if (act === 'link-rules') {
            var tmSel = pick('#bwTierMap'), prSel = pick('#bwPointsRate');
            var rulesR = brandSetMemberLink({
              tierMapMode: tmSel ? tmSel.value : 'same',
              pointsRate: prSel ? +prSel.value : 1,
            });
            done(rulesR, rulesR.ok ? '✔ 等级互认与积分比例就按这个办。' : '没能办成。');
          } else if (act === 'shutdown-fr-main' || act === 'shutdown-fr-rebrand'
              || act === 'shutdown-fr-terminate' || act === 'shutdown-fr-transfer') {
            var frKey = btn.dataset.frKey;
            var frPlan2 = brandShutdownFranchisePlan(id);
            var frItem = null;
            frPlan2.items.forEach(function (x2) { if (String(x2.key) === String(frKey)) frItem = x2; });
            if (!frItem) { say('这家店不在「' + b.name + '」招牌下了。'); return; }
            var frAct = act === 'shutdown-fr-main' ? 'main' : act === 'shutdown-fr-rebrand' ? 'rebrand'
              : act === 'shutdown-fr-terminate' ? 'terminate' : 'transfer';
            var frTargetSel = pick('[data-fr-target="' + frKey + '"]');
            var frTargetId = frTargetSel ? frTargetSel.value : null;
            var frTarget = frTargetId ? brandById(frTargetId) : null;
            var frTransferSel = pick('[data-fr-transfer-target="' + frKey + '"]');
            var frTransferId = frTransferSel ? frTransferSel.value : 'main';
            var frTransferTarget = brandById(frTransferId);
            var frConfirm = frAct === 'main'
              ? '把' + frItem.name + '换挂行无疆招牌，公司出换牌费 ' + brandMoney(frItem.rebrandCost) + '，合同和保证金 ' + brandMoney(frItem.depositHeld) + ' 照旧。定吗？'
              : frAct === 'rebrand'
                ? '把' + frItem.name + '换挂「' + (frTarget ? frTarget.name : '') + '」招牌，公司出换牌费 ' + brandMoney(frItem.rebrandCost) + '，合同和保证金照旧。定吗？'
                : frAct === 'terminate'
                  ? '跟' + frItem.name + '协商解约：赔付 ' + brandMoney(frItem.terminateComp) + '、退保证金 ' + brandMoney(frItem.depositRefund)
                    + (frItem.arrears ? '（欠款 ' + brandMoney(frItem.arrears) + ' 先从保证金里抵）' : '') + '，店摘牌。定吗？'
                  : '把' + frItem.name + '转让给新加盟商接手并换挂「' + (frTransferTarget ? frTransferTarget.name : '行无疆') + '」招牌：转让价约 ' + brandMoney(frItem.transferValue)
                    + ' 归原加盟商，公司收撮合费 ' + brandMoney(frItem.transferFee) + '，保证金转到新加盟商名下，店照常营业。定吗？';
            if (!brandsConfirm(frConfirm)) return;
            var frR = brandShutdownFranchiseDispose(id, frKey, frAct,
              { targetBrandId: frAct === 'transfer' ? frTransferId : frTargetId });
            if (frR && !frR.ok && frR.needFounderConfirm
                && brandsConfirm(frR.reason + '\n\n你确认亲手拍板处置这家加盟店吗？')) {
              frR = brandShutdownFranchiseDispose(id, frKey, frAct,
                { targetBrandId: frAct === 'transfer' ? frTransferId : frTargetId, founderConfirmed: true });
            }
            done(frR, frR.ok ? '✔ ' + frItem.name + '的去处定好了' + (frR.remaining ? '，还剩 ' + frR.remaining + ' 家加盟店没处置。' : '，加盟店都处置完了，可以关停这个牌子了。') : '没能办成。');
          } else if (act === 'shutdown-brand') {
            var shutPv = brandShutdownPreview(id);
            if (!shutPv.ok) { say(shutPv.reasons.join('')); return; }
            if (!brandsConfirm(shutPv.lines.join('') + '关停了店就全关了，招牌停用。定吗？')) return;
            var shutR = brandShutdownBrand(id);
            if (shutR && !shutR.ok && shutR.needFounderConfirm
                && brandsConfirm(shutR.reason + '\n\n你确认亲手拍板关停这个牌子吗？')) {
              shutR = brandShutdownBrand(id, { founderConfirmed: true });
            }
            done(shutR, shutR.ok ? '「' + b.name + '」关停了，净花 ' + brandMoney(shutR.netCost) + '，商标留着。' : '没能办成。');
          } else if (act === 'merge-brand') {
            var targetSel = pick('[data-merge-target="' + id + '"]');
            var targetId = targetSel ? targetSel.value : null;
            if (!targetId) { say('先选并进哪个牌子。'); return; }
            var mergePv = brandMergePreview(id, targetId);
            if (!mergePv.ok) { say(mergePv.reasons.join('')); return; }
            if (!brandsConfirm(mergePv.lines.join('') + '定吗？')) return;
            var mergeR = brandMergeBrand(id, targetId);
            if (mergeR && !mergeR.ok && mergeR.needFounderConfirm
                && brandsConfirm(mergeR.reason + '\n\n你确认亲手拍板把这个牌子并过去吗？')) {
              mergeR = brandMergeBrand(id, targetId, { founderConfirmed: true });
            }
            done(mergeR, mergeR.ok ? '✔ 「' + b.name + '」并进「' + mergeR.to.name + '」了，现在 ' + mergeR.storeCount + ' 家店。' : '没能办成。');
          } else if (act === 'set-stance') {
            var stanceSel = pick('[data-brand-stance="' + id + '"]');
            var toKey = stanceSel ? stanceSel.value : 'steady';
            var stancePv = brandStancePreview(id, toKey);
            if (!stancePv.ok) { say(stancePv.reasons.join('')); return; }
            if (!brandsConfirm(stancePv.lines.join('') + '点取消什么都不改、一分钱不动。定吗？')) {
              say('没改，「' + b.name + '」还是' + stancePv.fromLabel + '，一分钱没动。');
              return;
            }
            var stanceR = brandSetStance(id, toKey);
            if (stanceR && !stanceR.ok && stanceR.needFounderConfirm
                && brandsConfirm(stanceR.reason + '\n\n你确认亲手拍板改这个打法吗？')) {
              stanceR = brandSetStance(id, toKey, { founderConfirmed: true });
            }
            done(stanceR, stanceR.ok
              ? '✔ 「' + b.name + '」改走' + stancePv.toLabel + '了，花了 ' + brandMoney(stanceR.cost)
                + '，客人两周慢慢适应，日常来客与美誉会跟着慢慢变。'
              : '没能办成。');
          } else if (act === 'license-sign') {
            var candId = btn.dataset.candidateId;
            var cand = null;
            brandLicenseCandidates(id).forEach(function (c) { if (c.candidateId === candId) cand = c; });
            if (!cand) { say('这个想借招牌的人已经不在名单上了，刷新再看。'); return; }
            if (!brandsConfirm(cand.lines.join('') + '店是对方自己开的、盈亏对方自己担，不算加盟店；巡检不过先警告扣保证金，再不过收回招牌。借吗？')) return;
            var signR = brandLicenseSign(id, candId);
            done(signR, signR.ok ? '✔ 招牌借给' + cand.licensee + '了，授权费 ' + brandMoney(signR.upfrontFee) + ' 到账。' : '没能办成。');
          } else if (act === 'license-inspect') {
            var licId1 = btn.dataset.licenseId;
            if (!brandsConfirm('派人去巡检一回，花 ' + brandMoney(BRAND_PARAMS.licenseInspectCost) + '。巡检不过先警告并从保证金扣 '
              + brandMoney(BRAND_PARAMS.licenseFine) + '，再不过就收回招牌。'
              + brandsMajorLineText(BRAND_PARAMS.licenseInspectCost) + '去吗？')) return;
            var inspR = brandLicenseInspect(licId1);
            if (inspR && !inspR.ok && inspR.needFounderConfirm
                && brandsConfirm(inspR.reason + '\n\n你确认亲手拍板派人巡检吗？'))
              inspR = brandLicenseInspect(licId1, { founderConfirmed: true });
            done(inspR, inspR.ok ? (inspR.revoked ? '巡检 ' + inspR.score + ' 分，又没过，招牌已经收回来了。'
              : inspR.pass ? '✔ 巡检 ' + inspR.score + ' 分，做得还算像样。'
              : '巡检 ' + inspR.score + ' 分，没过：警告一回、扣保证金 ' + brandMoney(inspR.fine) + '，给 ' + BRAND_PARAMS.licenseRectifyDays + ' 天整改。') : '没能办成。');
          } else if (act === 'license-revoke') {
            var licId2 = btn.dataset.licenseId;
            var lic2 = brandLicenseById(licId2);
            var revokeRefund = lic2 ? Math.max(0, (lic2.depositHeld || 0)
              - Math.min(lic2.depositHeld || 0, BRAND_PARAMS.licenseBreachPenalty)) : 0;
            if (!brandsConfirm('提前收回「' + b.name + '」的招牌：保证金抵违约金 ' + brandMoney(BRAND_PARAMS.licenseBreachPenalty)
              + '，余款 ' + brandMoney(revokeRefund) + ' 从集团现金退还对方，攒下的分成结清到账。'
              + brandsMajorLineText(revokeRefund) + '定吗？')) return;
            var revokeR = brandLicenseRevoke(licId2);
            if (revokeR && !revokeR.ok && revokeR.needFounderConfirm
                && brandsConfirm(revokeR.reason + '\n\n你确认亲手拍板收回招牌吗？'))
              revokeR = brandLicenseRevoke(licId2, { founderConfirmed: true });
            done(revokeR, revokeR.ok ? '招牌收回来了，保证金抵违约金 ' + brandMoney(revokeR.penaltyTaken) + '。' : '没能办成。');
          } else if (act === 'license-renew') {
            var licId3 = btn.dataset.licenseId;
            var lic3 = brandLicenseById(licId3);
            if (!lic3) { say('没找到这份授权合同。'); return; }
            if (!brandsConfirm('跟' + lic3.licensee + '续约 ' + Math.round(BRAND_PARAMS.licenseTermDays / 365) + ' 年，续约费 '
              + brandMoney(Math.round(lic3.upfrontFee * BRAND_PARAMS.licenseRenewFeeRatio)) + ' 到账。续吗？')) return;
            var renewR = brandLicenseRenew(licId3);
            done(renewR, renewR.ok ? '✔ 续约了，续约费 ' + brandMoney(renewR.fee) + ' 到账。' : '没能办成。');
          }
        });
      });
    }
  } catch (e) {}
  try {
    var kindSel = el.querySelector('#bwKind'), nameSel = el.querySelector('#bwName'), hostSel = el.querySelector('#bwHost'), headSel = el.querySelector('#bwHead');
    if (kindSel) kindSel.addEventListener('change', function () { brandsWizard.kind = kindSel.value; brandsWizard.name = ''; brandsCenterHome(el, B, d); });
    var checkBtn = el.querySelector('#bwCheck');
    if (checkBtn) checkBtn.addEventListener('click', function () {
      var r = brandRenameCheck(nameSel ? nameSel.value : brandsWizard.name);
      brandsWizard.msg = r.reason;
      var m = el.querySelector('#bwMsg'); if (m) m.textContent = r.reason;
    });
    var goBtn = el.querySelector('#bwGo');
    if (goBtn) goBtn.addEventListener('click', function () {
      var headId = headSel && headSel.value ? +headSel.value : null;
      var headEmp = headId ? brandEmpById(headId) : null;
      var hostStore = hostSel ? brandStoreById(hostSel.value) : null;
      var r = brandPropose({ kind: kindSel ? kindSel.value : brandsWizard.kind, name: nameSel ? nameSel.value : brandsWizard.name, hostStoreId: hostSel ? (isNaN(+hostSel.value) ? hostSel.value : +hostSel.value) : null, headEmpId: headId, budget: BRAND_PARAMS.stageCaps.pilot });
      if (r.ok) {
        brandsWizard.msg = '「' + r.brand.name + '」已经报上去了，去审批中心批。批下来执行付款后，'
          + (headEmp ? ('就能让' + headEmp.name + '带队') : '先定负责人，再')
          + '在' + (hostStore ? hostStore.name : '选好的店') + '开档口。';
      } else {
        brandsWizard.msg = r.reason;
      }
      brandsCenterHome(el, B, d);
    });
  } catch (e) {}
}

BRANDS_READY = true;
