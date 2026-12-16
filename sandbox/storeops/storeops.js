/* ================= 门店装修升级 + 换店长 · v2.20（sandbox/storeops/storeops.js） =================
 * 老板在单店详情里能真办的两件事：
 *   · 装修升级：按面积报价、真扣现金、关门施工 10/14 天，到复业日自动完工，
 *     店面变大、座位变多、健康与评分往上走，熟客口碑跟着好一点；
 *   · 换店长：从运营管理中心与各部门的在职骨干里挑人接店，真扣交接费，
 *     新旧店长交接 7 天（照常营业，头几天难免生疏），交接完店里稳下来。
 * 状态挂门店对象本身（store.reno / store.mgrHistory / store.mgrHandover，
 * 随门店表进档）；办理台账在 GAME.state.storeops（懒种子 {seq, log, _day}），
 * 旧档没有这些字段也能读，storeOpsRestore 补字段、对齐日推进基线，不洗状态。
 * 钱只走 GAME.mut.money.spend；预检不过一分钱不动、店里什么都不改，
 * 连点也不会重复扣。日推进订阅 GAME 'time'，storeOpsDayTick 幂等：
 * 完工/交接完成都靠状态翻转只办一次，跳天、读档后补跑都不会重复结算。
 * 客流口径 storeOpsTrafficFactor 供经营结算乘入：装修中 0、交接期 0.96、
 * 完工后 30 天 1.06、其余 1。
 * 界面文案只写店里世界的事（谁接店、关门几天、花多少钱），不写实现口径。
 * v2.48 遗留收尾：详细档案之外的门店（开局 60 家）证照按城市
 * 抽查——派人花钱抽若干家，查出过期/缺证真罚款真补办，覆盖率
 * 与没查过的城市摆在明处；详细门店仍走法务证照日历，不双计。
 * 日界入口 legacyV248Tick(day) 幂等结算补办办结。
 * v3.16 单店排班定档（Gemini 顾问方向一调整落地）：精简/标准/
 * 充足三档，工时差额按天真进真出、来客只乘一处（周末差别更
 * 明显）、心气疲劳真落人头、排满两周结评分账；没定过档的店
 * 就是标准档，开局零变化。细节见参数区与排班一节注释。
 * 就绪旗 STOREOPS_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 STOREOPS_PARAMS 参数区，定案数值集中于此。
 */
var STOREOPS_READY = false;

/* ================= 参数区（v2.20 定案，函数内不散写） ================= */
var STOREOPS_PARAMS = {
  /* 装修报价：基础 ¥58,000 + 超出 160㎡ 部分每平 ¥180，向上取整到 ¥1,000，
   * 钳制 ¥68,000–¥128,000。例：180㎡→¥68,000（下限）、260㎡→¥76,000、
   * 360㎡→¥94,000、超大店封顶 ¥128,000。 */
  renoBaseCost: 58000, renoFreeArea: 160, renoPerSqm: 180,
  renoCostMin: 68000, renoCostMax: 128000, renoCostRound: 1000,
  renoDays: 10, renoDaysLarge: 14, renoLargeArea: 260, // 面积 >260㎡ 施工 14 天，其余 10 天
  renoCooldownDays: 90,                                // 距上次完工满 90 天才能再装
  renoAreaGain: 12, renoAreaCap: 360,                  // 完工面积 +12㎡（上限 360）
  renoSeatsGain: 8, renoSeatsCap: 120,                 // 完工座位 +8（上限 120）
  renoHealthGain: 14, renoHealthFloor: 88,             // 完工健康 +14 且不低于 88（上限 100）
  renoRatingGain: 0.2,                                // 完工评分 +0.2（上限 5）
  renoBoostDays: 30, renoBoostFactor: 1.06,            // 完工后 30 天客流 ×1.06
  /* 换店长：交接费 ¥6,000 真扣现金；交接 7 天照常营业，头几天健康 −3
   * （下限 40）、评分 −0.1（下限 2.5）、客流 ×0.96；交接完健康 +5
   * （上限 100）、评分 +0.1（上限 5）。新店长到任负荷至少 90（上限 115）。 */
  mgrChangeFee: 6000, handoverDays: 7,
  handoverHealthDelta: -3, handoverHealthFloor: 40,
  handoverRatingDelta: -0.1, handoverRatingFloor: 2.5,
  handoverRecoverHealth: 5, handoverRecoverRating: 0.1,
  handoverTrafficFactor: 0.96,
  mgrWorkloadMin: 90, mgrWorkloadCap: 115,
  /* 候选人：运营管理中心（dept='ops'）的区域经理/运营督导/店长教练/
   * 门店运营专员优先入围；其他部门能力与绩效都 ≥70 的骨干也可接店。
   * 排序 = 岗位权重 + 能力 + 绩效。 */
  candAbilityMin: 70, candPerfMin: 70,
  candPosWeight: { '区域经理': 30, '运营督导': 24, '店长教练': 22, '门店运营专员': 14 },
  candOpsOtherWeight: 8,
  logCap: 120, mgrHistoryCap: 20,
  /* ===== v2.38 门店自主经营与自由装修（设计店面）=====
   * 老板自己定：定位/风格/平面配比/家具/厨房设备/动线，报价按面积与档位
   * 真扣现金，停业或半停业施工，完工后座位、来客、每桌花费与客群构成
   * 跟着新样子走。没设计过的店一切照旧（来客与客单系数恒 1、客群不挪）。
   * 与装修升级互斥施工、共用 90 天冷却（renoCooldownDays）：店面刚动过工，
   * 熟客先看够新样子。完工同样进 30 天新店面招客（renoBoostFactor）。 */
  designBaseCost: 42000, designPerSqm: 160,
  designCostMin: 38000, designCostMax: 260000, designCostRound: 1000,
  designDaysBase: 8, designDaysLarge: 11,        // 面积 >260㎡ 11 天，其余 8 天（再加风格工期）
  designHalfDaysMul: 1.5,                        // 半停业施工工期 ×1.5（向上取整）
  designHalfTraffic: 0.55,                       // 半停业期间来客打五五折
  designHealthGain: 10, designHealthFloor: 85,   // 完工健康 +10 且不低于 85（上限 100）
  designSeatsMin: 20, designSeatsMax: 160,
  designTrafficMin: 0.85, designTrafficMax: 1.25,
  designTicketMin: 0.85, designTicketMax: 1.45,
  /* 平面配比基准（堂食/厨房/包间/外卖档口 %）：照基准摆，来客与客单不动；
   * 偏离基准才有得有失。各项可选范围见 designLayoutRange。 */
  designLayoutBase: { dine: 55, kitchen: 25, room: 10, take: 10 },
  designLayoutRange: { dine: [30, 70], kitchen: [15, 40], room: [0, 30], take: [0, 25] },
  designLayoutCostPerPt: 260,                    // 配比每偏离基准 1 个百分点，隔墙水电约 ¥260
  /* 定位：traffic=来客、ticket=每桌花费、mix=客群构成挪动（百分点，
   * office 上班族/student 学生/family 家庭/tourist 游客）。 */
  designPositions: {
    fast:    { name: '快餐快取', desc: '出餐快、翻台快，上班族和学生顺路就来', traffic: 1.08, ticket: 0.90, mix: { office: 6, student: 4, family: -4, tourist: -2 } },
    casual:  { name: '正餐家常', desc: '一家人坐下来好好吃顿饭', traffic: 1.00, ticket: 1.00, mix: { office: 2, student: -2, family: 4, tourist: 0 } },
    premium: { name: '高端精致', desc: '讲究摆盘和服务，请客谈事有面子', traffic: 0.94, ticket: 1.35, mix: { office: 5, student: -6, family: -2, tourist: 3 } },
    trendy:  { name: '网红打卡', desc: '好看好拍，年轻人排队也要来', traffic: 1.10, ticket: 1.12, mix: { office: -4, student: 7, family: -5, tourist: 6 } },
    family:  { name: '亲子家庭', desc: '儿童座椅和游乐角，带娃吃饭不费劲', traffic: 1.04, ticket: 1.05, mix: { office: -4, student: -3, family: 10, tourist: -1 } },
  },
  /* 装修风格档：costMul 乘基础报价，days 额外工期，rating 完工评分增减。 */
  designStyles: {
    simple: { name: '简约清爽', costMul: 0.80, days: 0, traffic: 1.00, ticket: 1.00, rating: 0 },
    warm:   { name: '温馨木质', costMul: 1.00, days: 1, traffic: 1.02, ticket: 1.00, rating: 0.1 },
    brand:  { name: '品牌主题', costMul: 1.25, days: 2, traffic: 1.04, ticket: 1.02, rating: 0.1 },
    luxury: { name: '轻奢精装', costMul: 1.60, days: 4, traffic: 1.05, ticket: 1.05, rating: 0.2 },
  },
  /* 家具摆放：density 座位疏密（乘堂食配比折算的座位），cost 平价加项。 */
  designFurniture: {
    sparse:   { name: '宽松舒适', desc: '桌距拉开，坐得舒坦', density: 0.85, cost: 6000, traffic: 0.98, ticket: 1.04, rating: 0.1 },
    standard: { name: '标准桌椅', desc: '照寻常店面摆', density: 1.00, cost: 0, traffic: 1.00, ticket: 1.00, rating: 0 },
    dense:    { name: '紧凑多座', desc: '小桌拼满，高峰多坐几桌', density: 1.18, cost: 4000, traffic: 1.03, ticket: 0.97, rating: -0.1 },
    booth:    { name: '卡座分区', desc: '一格一格坐，聊天不吵', density: 0.95, cost: 12000, traffic: 1.02, ticket: 1.06, rating: 0.1 },
    bar:      { name: '吧台长桌', desc: '一人食不占桌，上班族最爱', density: 1.05, cost: 9000, traffic: 1.03, ticket: 0.99, rating: 0 },
  },
  /* 厨房设备档位：cost 平价加项，出餐快慢进到来客里。 */
  designKitchenGear: {
    basic:    { name: '基础灶台', cost: 0, traffic: 1.00, ticket: 1.00 },
    standard: { name: '商用标准', cost: 18000, traffic: 1.01, ticket: 1.00 },
    pro:      { name: '专业明档', cost: 42000, traffic: 1.03, ticket: 1.02 },
    smart:    { name: '智能厨房', cost: 78000, traffic: 1.04, ticket: 1.02 },
  },
  /* 员工动线：传菜、收银、打包各走各的道，高峰不打架。 */
  designFlows: {
    current:   { name: '照旧动线', cost: 0, traffic: 1.00 },
    optimized: { name: '优化动线', desc: '传菜口与收银台分开', cost: 8000, traffic: 1.03 },
    dual:      { name: '双通道动线', desc: '堂食与外卖各一条道', cost: 20000, traffic: 1.05 },
  },
  designDefault: { position: 'casual', style: 'warm', furniture: 'standard', kitchenGear: 'basic', flow: 'current', mode: 'full',
    layout: { dine: 55, kitchen: 25, room: 10, take: 10 } },
  /* ===== v2.45 运营深化：门店分级 / 区域经理巡店 / 经营例会 =====
   * 没定过级、没设区域经理、没开过例会的店与开局完全一样：不收费、
   * 来客系数恒 1。定级后按月收运营投入，旗舰店资源倾斜来客略多，
   * 培育店投入少、来客略少；三项影响合并封顶，只乘一次，不叠着算。 */
  deepGrades: {
    flagship: { name: '旗舰店', traffic: 1.03, fee30: 9000 },
    standard: { name: '标准店', traffic: 1.00, fee30: 3000 },
    nurture:  { name: '培育店', traffic: 0.99, fee30: 1200 },
  },
  deepFlagshipScore: 80, deepStandardScore: 58,   // 综合分门槛（营收/评分/健康/店龄）
  deepManualFlagshipMin: 68,                      // 手动升旗舰的最低分，防硬抬
  deepAdjustFee: 4000, deepAdjustCooldown: 30, deepManualLockDays: 60,
  deepGradeCycleDays: 30, deepDowngradeGraceDays: 14, // 降级先预警、给整改期
  deepRegionAppointFee: 8000, deepRegionAllowance30: 3000, // 任命费 + 每月区域津贴
  deepRegionHireFee: 30000, deepRegionHireSalary30: 18000, // 新聘签约费 + 月薪
  deepRegionSeveranceHire: 20000, deepRegionSeveranceAppoint: 5000,
  deepInspectBaseCost: 800, deepInspectPerStore: 600, deepInspectMinGap: 3,
  deepRectifyPerIssue: 2500, deepRectifyDays: 7, deepRecheckDays: 3,
  deepMeeting: {
    week:  { name: '周例会', base: 3000, perStore: 500, gap: 6, dueDays: 7, bonus: 5000 },
    month: { name: '月例会', base: 8000, perStore: 1000, gap: 25, dueDays: 30, bonus: 15000 },
  },
  deepTrafficMin: 0.97, deepTrafficMax: 1.05,     // 分级+巡店+例会士气合并封顶
  deepMeetingCap: 24, deepInspectionCap: 200,
  /* v2.48 聚合门店证照抽查：派人一趟基础 ¥3,000 + 每家 ¥600；
   * 罚款与补办费与详细门店证照日历同口径（过期补办加收五成），
   * 三证价钱/天数/罚款见 SO_AGG_LICENSE_TYPES。默认一趟抽 5 家。 */
  aggLicenseInspectBase: 3000, aggLicenseInspectPerStore: 600,
  aggLicenseDefaultCount: 5, aggLicenseLateRate: 0.5,
  /* ===== v2.79 门店店庆日 =====
   * 老板给一家店办店庆：两档，价钱按座位数算（店越大摆得越开、
   * 花得越多），向上取整到 ¥500。热闹 3 天，来客只乘
   * storeOpsTrafficFactor 这一处、封顶 +8%；店里人这几天忙，
   * 在岗店员满意度（emp3 个体分，5–98 分同一口径）按天小幅承压，
   * 忙完靠日常漂移慢慢缓回来。办完按这几天真实营收比办之前
   * 涨了多少给口碑回馈（custAddImpulse，封顶 +2 分，生意没
   * 起来就不硬涨）——来客是当下的热闹、口碑是往后的记性，
   * 同一笔好处不算两遍。一家店 90 天才能再办，全公司同时
   * 至多 3 家在办，防全店齐开。没办过店庆的店一切照旧。 */
  annivTiers: {
    simple: { name: '简单办', desc: '门口挂横幅，熟客进门送一碟小菜',
      base: 3000, perSeat: 30, days: 3, traffic: 1.04, satDropPerDay: 0.5 },
    lively: { name: '热闹办', desc: '请舞狮、门口试吃、进门抽奖',
      base: 9000, perSeat: 60, days: 3, traffic: 1.08, satDropPerDay: 0.8 },
  },
  annivCostRound: 500,
  annivTrafficCap: 1.08,          // 店庆来客封顶 +8%，只乘一次
  annivCooldownDays: 90,          // 同一家店两次店庆至少隔 90 天（按开办日算）
  annivMaxConcurrent: 3,          // 全公司同时办店庆至多 3 家
  annivRepCap: 2,                 // 办完口碑回馈封顶 +2 分（四层客人同分）
  annivRepPerUplift: 12,          // 营收比办之前每涨 1%，口碑约 +0.12 分
  annivHistoryCap: 60,            // 办过的店庆至多留 60 条
  annivSatMin: 5, annivSatMax: 98, // 与店员满意度同一钳制口径
  /* ===== v2.80 企业团餐包场预订 =====
   * 老板给一家店接一单企业团餐：半场/整店两档，今天预订、
   * 后天办，备菜钱预订时真扣（按座位数算、取整 ¥500），
   * 团餐款按到场人数×每人餐标、办完次日到账。因果咬合：
   * 包场那天团餐客人占座，散客来得少一截（只乘
   * storeOpsTrafficFactor 一处、下限 ×0.80，界面明说占座
   * 压散客）；店里人那天忙，在岗店员满意度承压一次；办完
   * 口碑看店里状态——健康分高客人吃得满意往后记着好，
   * 状态差还接大单容易砸口碑（封顶 ±1 分）。团餐款是这单
   * 的进账、散客少是那天的代价，两边各算一次不双计。
   * 一家店 14 天接一单，全公司同时在订至多 4 单；与店庆
   * 撞期、施工、停业都接不了。没订过团餐的店一切照旧。 */
  banquetTiers: {
    half: { name: '半场包场', desc: '大厅一侧围起来给团餐客人，另一侧照常接散客',
      occupyPct: 40, base: 1000, perSeat: 20, perGuest: 168,
      walkin: 0.92, satDrop: 0.6, repScale: 0.6 },
    full: { name: '整店包场', desc: '大半个店留给团餐客人，散客只剩边上几桌',
      occupyPct: 75, base: 2500, perSeat: 40, perGuest: 188,
      walkin: 0.82, satDrop: 1.0, repScale: 1.0 },
  },
  banquetLeadDays: 2,             // 今天预订、后天办，留一天备菜排班
  banquetCostRound: 500,          // 备菜钱向上取整到 ¥500
  banquetWalkinFloor: 0.80,       // 占座压散客下限 ×0.80，再满也不压过头
  banquetCooldownDays: 14,        // 同一家店两单团餐至少隔 14 天（按预订日算）
  banquetMaxActive: 4,            // 全公司同时在订至多 4 单
  banquetRepCap: 1,               // 办完口碑封顶 ±1 分（四层客人同分）
  banquetHistoryCap: 60,          // 办过的团餐至多留 60 条
  banquetSatMin: 5, banquetSatMax: 98, // 与店员满意度同一钳制口径
  /* ===== v2.84 延长营业 · 宵夜档 =====
   * 老板给一家店开一周晚档：延到十一点/宵夜到凌晨一点两档，
   * 夜班补贴与备料钱按座位数算、真扣现金，开着的 7 天晚来
   * 的客人多一截（只乘 storeOpsTrafficFactor 一处、封顶 +6%）。
   * 因果双向咬合：店里人状态跟不上（在岗店员平均满意度低于
   * 55 分），深夜招呼不过来，来客增益只兑现一半，确认框先
   * 说清；开着的日子店员熬夜，满意度按天承压、疲劳按天往上
   * 走（疲劳高了出餐慢、满意度漂移目标也低，都是现成的链，
   * 忙完靠日常恢复缓回来）。收档那天看店里状态给评分回馈：
   * 健康与店员状态都好，夜里客人记着好、评分 +0.1；状态差
   * 还硬开宵夜，客人等得久吃得糙，评分 −0.1（封顶封底）。
   * 来客是当下的热闹、评分是往后的记性，不重复记同一笔。
   * 一家店 30 天开一轮、全公司同时至多 3 家；与店庆、团餐
   * 包场、施工撞期都开不了。没开过晚档的店一切照旧。 */
  nightTiers: {
    late:  { name: '延时到十一点', desc: '晚市多开两小时，下班晚的人顺路吃口热的',
      closeLabel: '晚上十一点', base: 2000, perSeat: 25, days: 7,
      traffic: 1.03, satDropPerDay: 0.3, fatiguePerDay: 3 },
    night: { name: '宵夜档到凌晨一点', desc: '支起宵夜档口，夜里的人有个落脚吃饭的地方',
      closeLabel: '凌晨一点', base: 4500, perSeat: 45, days: 7,
      traffic: 1.06, satDropPerDay: 0.5, fatiguePerDay: 5 },
  },
  nightCostRound: 500,            // 夜班补贴与备料钱向上取整到 ¥500
  nightTrafficCap: 1.06,          // 晚档来客封顶 +6%，只乘一次
  nightCooldownDays: 30,          // 同一家店两轮晚档至少隔 30 天（按开档日算）
  nightMaxConcurrent: 3,          // 全公司同时开晚档至多 3 家
  nightHistoryCap: 60,            // 开过的晚档至多留 60 条
  nightSatMin: 5, nightSatMax: 98, // 与店员满意度同一钳制口径
  nightWeakSatLine: 55,           // 店员平均满意度低于此线，深夜招呼不过来
  nightWeakGainMul: 0.5,          // 状态跟不上时来客增益只兑现一半
  nightRatingDelta: 0.1,          // 收档评分回馈 ±0.1（2.5–5 分封顶封底）
  nightGoodHealth: 80, nightGoodSat: 65,  // 健康与店员状态都好才涨评分
  nightBadHealth: 65, nightBadSat: 50,    // 任一太差，硬开宵夜要跌评分
  /* ===== v2.86 单店老客答谢周 =====
   * 老板给一家店办一周老客答谢：简单办/热闹办两档，价钱按
   * 座位数算（店越大招呼的老客越多、花得越多），向上取整到
   * ¥500，真扣现金。连办 7 天，老客人回访多一截（只乘
   * storeOpsTrafficFactor 这一处、封顶 +5%）；店里人这几天
   * 招呼老客忙，在岗店员满意度按天小幅承压，忙完慢慢缓
   * 回来。因果联动只走口碑一口：办完按这周真实营收比办
   * 之前涨了多少给口碑回馈（custAddImpulse，封顶 +1.5 分，
   * 生意没起来就不硬涨）——来客是这周的回访、口碑是往后
   * 的记性，同一笔好处不算两遍。一家店 60 天才能再办，
   * 全公司同时至多 3 家，防全店齐开。没办过的店一切照旧。 */
  thanksTiers: {
    simple: { name: '简单办', desc: '熟客进门送一碟小菜，店长亲自招呼老客人',
      base: 1500, perSeat: 20, days: 7, traffic: 1.03, satDropPerDay: 0.2 },
    lively: { name: '热闹办', desc: '老客专享价、进门抽奖、招牌菜免费试吃',
      base: 4000, perSeat: 40, days: 7, traffic: 1.05, satDropPerDay: 0.4 },
  },
  thanksCostRound: 500,           // 答谢花费向上取整到 ¥500
  thanksTrafficCap: 1.05,         // 答谢周来客封顶 +5%，只乘一次
  thanksCooldownDays: 60,         // 同一家店两次答谢周至少隔 60 天（按开办日算）
  thanksMaxConcurrent: 3,         // 全公司同时办答谢周至多 3 家
  thanksRepCap: 1.5,              // 办完口碑回馈封顶 +1.5 分（四层客人同分）
  thanksRepPerUplift: 10,         // 营收比办之前每涨 1%，口碑约 +0.1 分
  thanksHistoryCap: 60,           // 办过的答谢周至多留 60 条
  thanksSatMin: 5, thanksSatMax: 98, // 与店员满意度同一钳制口径
  thanksWeakSatLine: 55,          // 店员平均满意度低于此线，招呼老客不过来（v2.89 因果链）
  thanksWeakGainMul: 0.5,         // 心气低时来客增益只兑现一半，承压照旧
  /* ===== v2.87 单店员工家属日 =====
   * 老板请一家店的店员家属来店里坐坐：简单办/热闹办两档，
   * 价钱按座位数算（店越大来的人越多、花得越多），向上取整
   * 到 ¥500，真扣现金。当天家属来吃饭、看后厨，往后一周
   * 大家心气热着、招呼客人更勤，来客多一截（只乘
   * storeOpsTrafficFactor 这一处、封顶 +4%），到期回落。
   * 因果双向咬合：店里人眼下心气就低（在岗店员平均满意度
   * 低于 55 分），家属来了看见大家累，提振只兑现一半——
   * 来客增益与满意度回升都减半，确认框先说清；办着的这一
   * 周店员满意度按天真回升到人头上（5–98 分同一口径），
   * 心气好了往后留人、开晚档都跟着受益，都是现成的链。
   * 来客是这一周的热乎劲、满意度是往后的心气，不重复记
   * 同一笔。一家店 90 天办一次、全公司同时至多 3 家；与
   * 店庆、团餐包场、晚档、答谢周、施工撞期都办不了。
   * 没办过的店一切照旧。 */
  kinTiers: {
    simple: { name: '简单办', desc: '请家属来店里吃一顿，看看大家平时干活的地方',
      base: 1200, perSeat: 20, days: 7, traffic: 1.02, satGainPerDay: 0.2 },
    lively: { name: '热闹办', desc: '大厅摆开招待家属，孩子有小礼物，店长挨桌敬茶',
      base: 3000, perSeat: 35, days: 7, traffic: 1.04, satGainPerDay: 0.4 },
  },
  kinCostRound: 500,              // 家属日花费向上取整到 ¥500
  kinTrafficCap: 1.04,            // 家属日来客封顶 +4%，只乘一次
  kinCooldownDays: 90,            // 同一家店两次家属日至少隔 90 天（按开办日算）
  kinMaxConcurrent: 3,            // 全公司同时办家属日至多 3 家
  kinHistoryCap: 60,              // 办过的家属日至多留 60 条
  kinSatMin: 5, kinSatMax: 98,    // 与店员满意度同一钳制口径
  kinWeakSatLine: 55,             // 店员平均满意度低于此线，家属来了提振减半
  kinWeakGainMul: 0.5,            // 心气低时来客增益与满意度回升只兑现一半
  /* ===== v2.88 单店社区试吃日 =====
   * 老板给一家店办社区试吃：简单办/热闹办两档，价钱按座位
   * 数算（店越大请的街坊越多、花得越多），向上取整到 ¥500，
   * 真扣现金。连办 5 天，街坊邻居尝完顺路进店，来客多一截
   * （只乘 storeOpsTrafficFactor 这一处、封顶 +4%），到期
   * 回落；店里人这几天招呼街坊忙，在岗店员满意度按天小幅
   * 承压，忙完慢慢缓回来。因果联动只走口碑一口：办完按
   * 店里健康分与评分结口碑（custAddImpulse，封顶 ±1 分）
   * ——店况好街坊尝完记着好、往后口碑涨，店况差还请街坊
   * 来尝反而砸口碑，预检与确认框先把风险说清。来客是这
   * 几天尝鲜进店、口碑是往后的记性，同一笔好处不算两遍。
   * 一家店 60 天才能再办，全公司同时至多 3 家，防全店齐
   * 开。没办过的店一切照旧。 */
  tasteTiers: {
    simple: { name: '简单办', desc: '门口支个小摊，招牌菜切小份请街坊邻居尝',
      base: 1000, perSeat: 15, days: 5, traffic: 1.02, satDropPerDay: 0.2, repScale: 0.6 },
    lively: { name: '热闹办', desc: '大厅摆开试吃台，新菜老菜都上，街坊邻居边尝边聊',
      base: 2500, perSeat: 30, days: 5, traffic: 1.04, satDropPerDay: 0.4, repScale: 1.0 },
  },
  tasteCostRound: 500,            // 试吃花费向上取整到 ¥500
  tasteTrafficCap: 1.04,          // 试吃日来客封顶 +4%，只乘一次
  tasteCooldownDays: 60,          // 同一家店两次试吃日至少隔 60 天（按开办日算）
  tasteMaxConcurrent: 3,          // 全公司同时办试吃日至多 3 家
  tasteRepCap: 1,                 // 办完口碑封顶 ±1 分（四层客人同分）
  tasteHistoryCap: 60,            // 办过的试吃日至多留 60 条
  tasteSatMin: 5, tasteSatMax: 98, // 与店员满意度同一钳制口径
  tasteWeakSatLine: 55,           // 店员平均满意度低于此线，招呼街坊不过来（v2.89 因果链）
  tasteWeakGainMul: 0.5,          // 心气低时来客增益只兑现一半，承压照旧
  /* ===== v3.16 单店排班定档（Gemini 顾问方向一，调整落地）=====
   * 老板给一家店定排班松紧：精简/标准/充足三档，明天起生效，
   * 一直排到改档为止。钱按天真进真出（相对标准档的差额）：
   * 精简少排兼职工时、每天省一笔，充足多排兼职、每天多花
   * 一笔，都走公司总账 labor 科目；来客只乘
   * storeOpsTrafficFactor 一处，周末人多、松紧的差别更明显。
   * 店里人的心气与疲劳按天真落到人头上（5–98 分同一口径）；
   * 一档排满 14 天结一次账：充足排得客人顺心评分好一点，
   * 精简排得客人等得久评分受一点影响，店况硬撑得住的除外。
   * 没定过档的店就是标准档：不花钱、不省钱、来客恒 1，
   * 开局逐位不变。改档至少隔 7 天，防只挑周末临时加人；
   * 充足档的钱哪天发不出来，当天自动回标准档并明说，
   * 不欠着店员的工时钱。 */
  rosterModes: {
    lean:     { name: '精简排班', desc: '少排兼职工时，高峰人手紧一些、出餐慢一点',
      perSeatDay: -4, trafficWeekday: 0.97, trafficWeekend: 0.95,
      satPerDay: -0.15, fatiguePerDay: 1 },
    standard: { name: '标准排班', desc: '照平常的排法，早晚两班人手刚好',
      perSeatDay: 0, trafficWeekday: 1, trafficWeekend: 1,
      satPerDay: 0, fatiguePerDay: 0 },
    full:     { name: '充足排班', desc: '高峰多排兼职，出餐和招呼都跟得上',
      perSeatDay: 5, trafficWeekday: 1.03, trafficWeekend: 1.05,
      satPerDay: 0.1, fatiguePerDay: -1 },
  },
  rosterChangeCooldownDays: 7,    // 同一家店改档至少隔 7 天
  rosterReviewDays: 14,           // 一档排满 14 天结一次评分账
  rosterRatingDelta: 0.1,         // 结账评分 ±0.1（2.5–5 分封顶封底）
  rosterTrafficMin: 0.95, rosterTrafficMax: 1.05, // 来客封顶封底，只乘一次
  rosterSatMin: 5, rosterSatMax: 98, // 与店员满意度同一钳制口径
  rosterWeakSatLine: 55,          // 店员平均满意度低于此线，再精简要出事
  rosterLeanHoldHealth: 85, rosterLeanHoldSat: 70, // 店况与心气都硬，精简也撑得住
  rosterHistoryCap: 60,           // 改档记录至多留 60 条
};

/* ================= 工具 ================= */
function _soClamp(v, lo, hi) {
  /* NaN 兜底回中性/下限，绝不让 NaN 漏进客流系数与金额（v2.81 B8） */
  if (typeof v !== 'number' || v !== v) v = (lo <= 0 && hi >= 0) ? 0 : lo;
  return Math.max(lo, Math.min(hi, v));
}
function _soNum(v, dft) { return (typeof v === 'number' && isFinite(v)) ? v : dft; }
function _soIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* v2.85 B3 历史先截最近若干条再清洗，说明文字限长，不让超长
 * note 原样进档；序号封顶，1e308 不原样保留。 */
/* v2.89 B 组：历史只留办完记录的正经字段，未知大字段丢弃、
 * 数值封顶、日子在将来（串了别局的账）整条丢弃（同 v2.85 B3
 * 未来日期口径）；先截最近若干条再洗，超长历史不逐条洗。 */
function _soCleanHistory(hist, cap) {
  if (!Array.isArray(hist)) return [];
  var today = storeOpsDay();
  var money = { cost: 1, revenue: 1, refund: 1, baselineRev: 1, avgRev: 1 };
  var out = [];
  hist.slice(-cap).forEach(function (h) {
    if (!_soIsObj(h)) return;
    var bad = false;
    ['startDay', 'endDay', 'doneDay', 'bookDay', 'eventDay'].forEach(function (k) {
      /* 跳天结算的历史 doneDay 可以晚于眼下日子（快进先结算、
       * 日历后走），只丢离谱到串档量级的日子，不误删刚办完的 */
      if (h[k] != null && (typeof h[k] !== 'number' || !isFinite(h[k]) ||
          h[k] < 0 || h[k] > today + 3660)) bad = true;
    });
    if (bad) return;
    var clean = {};
    Object.keys(h).forEach(function (k) {
      var v = h[k];
      if (k === 'id') clean.id = _soSeqClean(v);
      else if (k === 'storeId') {
        if ((typeof v === 'number' && isFinite(v)) ||
            (typeof v === 'string' && v.length <= 64)) clean.storeId = v;
      } else if (k === 'tier' || k === 'status') {
        clean[k] = (typeof v === 'string') ? v.slice(0, 32) : '';
      } else if (k === 'startDay' || k === 'endDay' || k === 'doneDay' ||
                 k === 'bookDay' || k === 'eventDay') {
        clean[k] = Math.floor(v);
      } else if (money[k]) clean[k] = _soClamp(Math.max(0, _soNum(v, 0)), 0, 1e12);
      else if (k === 'repDelta' || k === 'ratingDelta') {
        clean[k] = _soClamp(_soNum(v, 0), -2, 2);
      } else if (k === 'satGainTotal' || k === 'satDropTotal') {
        clean[k] = _soClamp(Math.max(0, _soNum(v, 0)), 0, 10);
      } else if (k === 'traffic') clean[k] = _soClamp(_soNum(v, 1), 0, 1.2);
      else if (k === 'guests') clean[k] = _soClamp(Math.floor(_soNum(v, 0)), 0, 10000);
      else if (k === 'revDays') clean[k] = _soClamp(Math.floor(_soNum(v, 0)), 0, 366);
      else if (k === 'weak') clean[k] = !!v;
      else if (k === 'note' || k === 'label' || k === 'text') {
        if (typeof v === 'string') clean[k] = v.slice(0, 256);
      }
      /* 其余未知字段不进档：残缺档塞的大字段原样写回会把存档撑爆 */
    });
    out.push(clean);
  });
  return out;
}
/* 店号是 __proto__ 这类怪名字时，普通赋值会把记录挂到原型上、
 * 存档里消失（冷却也跟着没了）；一律用 defineProperty 落真键。 */
function _soSetKey(obj, k, v) {
  Object.defineProperty(obj, k, { value: v, writable: true,
    enumerable: true, configurable: true });
}
/* 当前门店表（读档恢复时防串档用）：无原型对象，constructor/
 * toString 这类假店号不会借原型链冒充真店。 */
function _soKnownStores(prune) {
  if (!prune) return null;
  var list = _soStoreList();
  if (!list.length) return null;
  var known = Object.create(null);
  for (var i = 0; i < list.length; i++) {
    if (list[i]) known[String(list[i].id)] = true;
  }
  return known;
}
/* 残缺档塞十万假键时先收界再逐条洗：有门店表只留表里的店，
 * 没有就只留最先一千个键，一次清洗不卡几百毫秒（同 v2.85 B6
 * 先截断后清洗口径）。正常档键数远不到这个量，不受影响。 */
function _soBoundKeys(obj, known) {
  var keys = Object.keys(obj);
  if (keys.length <= 1000) return obj;
  var out = {};
  if (known) {
    Object.keys(known).forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(obj, k)) _soSetKey(out, k, obj[k]);
    });
  } else {
    keys.slice(0, 1000).forEach(function (k) { _soSetKey(out, k, obj[k]); });
  }
  return out;
}
/* 同时在办有界，但过期未结算的另留一份等日推进收场：只按
 * 开办日截最早几家，会把刚付了钱的新活动当超额截掉、钱花了
 * 活动没了。正在办的留最早 max 家、过期的留最早 max 家。 */
function _soTrimActive(active, max, startKey, endKey) {
  var keys = Object.keys(active);
  if (keys.length <= max) return;
  var today = storeOpsDay(), live = [], done = [];
  keys.forEach(function (k) {
    (active[k][endKey] >= today ? live : done).push(k);
  });
  var byStart = function (x, y) { return active[x][startKey] - active[y][startKey]; };
  live.sort(byStart); done.sort(byStart);
  live.slice(max).concat(done.slice(max)).forEach(function (k) {
    delete active[k];
  });
}
/* 在办记录只留正经字段：未知大字段丢弃、序号与状态收界，
 * 残缺档塞的东西不原样进档。 */
function _soPickRec(rec, fields) {
  var out = {};
  fields.forEach(function (k) {
    if (rec[k] === undefined) return;
    if (k === 'id') out.id = _soSeqClean(rec.id);
    else if (k === 'status') {
      out.status = (typeof rec.status === 'string') ? rec.status.slice(0, 16) : '';
    } else out[k] = rec[k];
  });
  return out;
}
function _soSeqClean(v) {
  return (typeof v === 'number' && isFinite(v) && v > 0)
    ? Math.min(1000000, Math.floor(v)) : 0;
}
/* 档位白名单：原型键（__proto__/constructor/toString）不是档位（v2.81 B8） */
function _soAnnivTier(tier) { return (tier === 'simple' || tier === 'lively') ? tier : null; }
function _soBanquetTier(tier) { return (tier === 'half' || tier === 'full') ? tier : null; }
function _soNightTier(tier) { return (tier === 'late' || tier === 'night') ? tier : null; }
function _soThanksTier(tier) { return (tier === 'simple' || tier === 'lively') ? tier : null; }
function _soKinTier(tier) { return (tier === 'simple' || tier === 'lively') ? tier : null; }
function _soTasteTier(tier) { return (tier === 'simple' || tier === 'lively') ? tier : null; }
function _soRosterMode(mode) {
  return (mode === 'lean' || mode === 'standard' || mode === 'full') ? mode : null;
}
/* 参与金额计算的座位封顶到设计上限，座位写坏不放大报价（v2.81 A6） */
function _soSeatsCapped(store) {
  return _soClamp(Math.floor(_soNum(store && store.seats, 0)), 0, STOREOPS_PARAMS.designSeatsMax);
}
function _soR2(v) { return Math.round(v * 100) / 100; }
function storeOpsDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _soMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function _soDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _soEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _soCash() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.cash === 'function') return GAME.sel.cash() || 0; } catch (e) {}
  try { return (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) {}
  return 0;
}
function _soStoreList() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { return (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  return [];
}
function _soStoreById(id) {
  if (id == null) return null;
  var list = _soStoreList();
  for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === String(id)) return list[i];
  return null;
}
function _soResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') return storeOrId;
  return _soStoreById(storeOrId);
}
/* v2.89 A1：答谢周/家属日/试吃日认门店表里的真店——传进来的
 * 对象只认 id，座位/状态/营收一律读真店那份；表里没有这家店
 * 就当没找到，不给不存在的店真扣钱挂记录，也不让同 id 的
 * 零座位对象把价钱算便宜、已关店靠假对象冒充营业中。 */
function _soResolveListedStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') return _soStoreById(storeOrId.id);
  return _soStoreById(storeOrId);
}
/* v2.89 A5：开办防重入——扣钱会同步发 money 事件，事件里再
 * 点同一家店同一活动不能双扣双承压；记录挂上之后预检的
 * 「正办着」自然接管，守卫只罩住扣钱到挂记录这一段。 */
var _soStartGuard = {};
function _soStartEnter(kind, storeId) {
  var k = kind + ':' + String(storeId);
  if (_soStartGuard[k]) return false;
  _soStartGuard[k] = true;
  return true;
}
function _soStartLeave(kind, storeId) {
  delete _soStartGuard[kind + ':' + String(storeId)];
}
function _soStatus(store) { return (store && store.status) || '营业中'; }
function _soRenoing(store) {
  return !!(store && ((store.reno && store.reno.status === '施工中') || store.status === '装修中'));
}
function _soFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '门店', text, '经营'); } catch (e) {}
}
function _soEmit(type, store) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('storeops', { type: type, storeId: store && store.id }); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('stores', { type: type, storeId: store && store.id }); } catch (e) {}
}

/* ================= 状态：台账懒种子 + 旧档补字段 ================= */
function _soPeekState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? (GAME.state.storeops || null) : null; } catch (e) { return null; }
}
function storeOpsState() {
  var st = _soPeekState();
  if (!_soIsObj(st)) { // 整域坏类型自愈重建，不原样返回字符串（v2.81 B2 同类）
    st = { seq: 0, log: [], _day: storeOpsDay() };
    try { GAME.state.storeops = st; } catch (e) {}
  }
  if (typeof st.seq !== 'number' || !isFinite(st.seq) || st.seq < 0) st.seq = 0;
  if (!Array.isArray(st.log)) st.log = [];
  else if (st.log.some(function (l) { return !_soIsObj(l); })) {
    st.log = st.log.filter(function (l) { return _soIsObj(l); });
  }
  if (st.log.length > STOREOPS_PARAMS.logCap) st.log.splice(0, st.log.length - STOREOPS_PARAMS.logCap);
  if (typeof st._day !== 'number' || !isFinite(st._day)) st._day = storeOpsDay();
  return st;
}
/* dayOpt：跳天补结算时日志落在事情真正办完那天，不落快进终点（v2.81 B7） */
function _soLog(kind, store, note, dayOpt) {
  var st = storeOpsState();
  st.seq++;
  st.log.push({ id: st.seq, day: (typeof dayOpt === 'number' && isFinite(dayOpt)) ? dayOpt : storeOpsDay(),
    kind: kind, storeId: store ? store.id : null, note: note });
  if (st.log.length > STOREOPS_PARAMS.logCap) st.log.splice(0, st.log.length - STOREOPS_PARAMS.logCap); /* v2.81 超长一次截断，不逐条 shift */
}
/* 读档恢复后调用：补齐台账与每家店的装修/店长字段，日推进基线对齐今天。
 * 只补缺、不洗已有状态：施工中的店仍是施工中，交接中的仍在交接，
 * 到期结算由 storeOpsDayTick 按日期补办（状态翻转保证只办一次）。 */
function storeOpsRestore() {
  var st = storeOpsState();
  st._day = storeOpsDay();
  if (st.deep) _soDeepState(); // v2.45：旧档没有 deep 就不建，照旧经营；有则补齐缺字段
  if (st.aggLicense) _soAggLicenseState(); // v2.48：旧档没抽查过就不建，有则补齐缺字段
  if (st.anniv) _soAnnivClean(true); // v2.79：旧档没办过店庆就不建，有则洗净坏字段、防串档
  if (st.banquet) _soBanquetClean(true); // v2.80：旧档没订过团餐就不建，有则洗净坏字段、防串档
  if (st.night) _soNightClean(true); // v2.84：旧档没开过晚档就不建，有则洗净坏字段、防串档
  if (st.thanks) _soThanksClean(true); // v2.86：旧档没办过答谢周就不建，有则洗净坏字段、防串档
  if (st.kin) _soKinClean(true); // v2.87：旧档没办过家属日就不建，有则洗净坏字段、防串档
  if (st.taste) _soTasteClean(true); // v2.88：旧档没办过试吃日就不建，有则洗净坏字段、防串档
  if (st.roster) _soRosterClean(true); // v3.16：旧档没定过排班就不建，有则洗净坏字段、防串档
  var list = _soStoreList();
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s) continue;
    if (s.reno === undefined) s.reno = null;
    if (!Array.isArray(s.mgrHistory)) s.mgrHistory = [];
    if (s.mgrHandover === undefined) s.mgrHandover = null;
    if (s.design === undefined) s.design = null;              // v2.38：没设计过就是 null，照旧经营
    if (s.designProject === undefined) s.designProject = null;
    if (s.design) s.design = _soDesignClean(s.design);        // 坏字段自愈，不洗已完工的样子
    if (s.designProject && s.designProject.mode === 'full') s.status = '装修中'; // 停业施工牌子跟着挂
    if (s.reno && s.reno.status === '施工中') s.status = '装修中'; // 施工是实情，牌子跟着挂
    if (s.design) _soDesignRefreshMix(s);                     // 客群构成按新定位重算（旧档种子可能是旧样子）
  }
  return st;
}

/* ================= 装修升级 ================= */
function _soRenoCost(area) {
  var P = STOREOPS_PARAMS;
  var raw = P.renoBaseCost + Math.max(0, _soNum(area, 0) - P.renoFreeArea) * P.renoPerSqm;
  var rounded = Math.ceil(raw / P.renoCostRound) * P.renoCostRound;
  return _soClamp(rounded, P.renoCostMin, P.renoCostMax);
}
function _soRenoDays(area) {
  return _soNum(area, 0) > STOREOPS_PARAMS.renoLargeArea ? STOREOPS_PARAMS.renoDaysLarge : STOREOPS_PARAMS.renoDays;
}
/* 装修预检（纯读，不动钱不动店）：报价/工期/复业日/完工后样子一次算清，
 * 界面按钮、确认框与真办理共用同一份 plan。办不了时 ok=false 并说清原因。 */
function storeRenoPlan(storeOrId) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  var day = storeOpsDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day };
  var area = _soNum(store.area, 0), seats = _soNum(store.seats, 0);
  var health = _soNum(store.health, 0), rating = _soNum(store.rating, 0);
  var cost = _soRenoCost(area), days = _soRenoDays(area);
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    area: area, cost: cost, days: days,
    startDay: day, endDay: day + days - 1, reopenDay: day + days,
    areaBefore: area, areaAfter: Math.min(P.renoAreaCap, area + P.renoAreaGain),
    seatsBefore: seats, seatsAfter: Math.min(P.renoSeatsCap, seats + P.renoSeatsGain),
    healthBefore: health, healthAfter: Math.min(100, Math.max(health + P.renoHealthGain, P.renoHealthFloor)),
    ratingBefore: rating, ratingAfter: Math.min(5, _soR2(rating + P.renoRatingGain)),
    level: (_soNum(store.level, 0) || 0) + 1,
    cash: _soCash(), cashAfter: _soCash() - cost,
    lastDoneDay: (store.reno && typeof store.reno.lastDoneDay === 'number') ? store.reno.lastDoneDay : null,
    cooldownLeft: 0,
  };
  if (_soRenoing(store)) {
    var left = (store.reno && typeof store.reno.reopenDay === 'number') ? Math.max(0, store.reno.reopenDay - day) : 0;
    plan.ok = false; plan.remainDays = left;
    plan.reason = '这家店正在装修，还剩 ' + left + ' 天' +
      (store.reno && store.reno.reopenDay ? '，' + _soDate(store.reno.reopenDay) + '重新开业' : '') + '，先等工地收尾。';
    return plan;
  }
  if (store.designProject) { // v2.38：设计店面施工中（半停业也算），不叠第二摊工
    var dleft = (typeof store.designProject.reopenDay === 'number') ? Math.max(0, store.designProject.reopenDay - day) : 0;
    plan.ok = false; plan.remainDays = dleft;
    plan.reason = '这家店正按新样子施工，还剩 ' + dleft + ' 天，' +
      _soDate(store.designProject.reopenDay) + '完工，先等这一摊收尾再谈装修升级。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再谈装修升级。';
    return plan;
  }
  /* 订了团餐/办着店庆先办完再施工：包场那天散客受压的代价与客人
   * 真来吃的前提都得成立，不能订完就关门躲掉（v2.81 A3） */
  var banquetPending = _soBanquetPendingOf(store.id);
  if (banquetPending && banquetPending.eventDay >= day) { /* 过期未结算不拦（v2.89 A2） */
    plan.ok = false;
    plan.reason = '这家店' + _soDate(banquetPending.eventDay) + '订了团餐包场，座位都留给团餐客人了，' +
      '先把这单办完、结了款，再关门装修。';
    return plan;
  }
  var annivPending = _soAnnivPendingOf(store.id);
  if (annivPending && annivPending.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店正办着店庆，' + _soDate(annivPending.endDay) + '才热闹完，' +
      '先把这一场办好，再关门装修。';
    return plan;
  }
  var nightPending = _soNightPendingOf(store.id);
  if (nightPending && nightPending.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店正开着晚档到' + _soDate(nightPending.endDay) + '，夜里还有客人来，' +
      '先把这一轮晚档开完，再关门装修。';
    return plan;
  }
  var thanksPending = _soThanksPendingOf(store.id);
  if (thanksPending && thanksPending.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店正办着老客答谢周，' + _soDate(thanksPending.endDay) + '才答谢完，' +
      '老客人正往店里来，先把这一周办好，再关门装修。';
    return plan;
  }
  var kinPending = _soKinPendingOf(store.id);
  if (kinPending && kinPending.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店刚办完员工家属日，大家心气正热着，' + _soDate(kinPending.endDay) + '才过这一周，' +
      '先把这一周的热乎劲用在招呼客人上，再关门装修。';
    return plan;
  }
  var tastePending = _soTastePendingOf(store.id);
  if (tastePending && tastePending.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店正办着社区试吃日，' + _soDate(tastePending.endDay) + '才尝完，' +
      '街坊邻居正往店里来，先把这一场办好，再关门装修。';
    return plan;
  }
  if (plan.lastDoneDay != null && day - plan.lastDoneDay < P.renoCooldownDays) {
    plan.cooldownLeft = P.renoCooldownDays - (day - plan.lastDoneDay);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(plan.lastDoneDay) + '刚装修完重新开业，熟客还没看够新样子，再过 ' +
      plan.cooldownLeft + ' 天（满 ' + P.renoCooldownDays + ' 天）再装下一轮。';
    return plan;
  }
  if (plan.cash < cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，这次装修要 ' + _soMoney(cost) +
      '，还差 ' + _soMoney(cost - plan.cash) + '，等现金宽裕些再动工。';
    return plan;
  }
  return plan;
}
/* 开工：预检通过才真扣现金、挂施工牌。重复点击在预检就被拦下，不会重复扣。 */
function storeRenoStart(storeOrId) {
  var plan = storeRenoPlan(storeOrId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _soResolveStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '装修升级');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，这次装修要 ' + _soMoney(plan.cost) + '，没能动工。', plan: plan };
  }
  store.reno = {
    status: '施工中', startDay: plan.startDay, endDay: plan.endDay, reopenDay: plan.reopenDay,
    cost: plan.cost, areaBefore: plan.areaBefore, seatsBefore: plan.seatsBefore,
    healthBefore: plan.healthBefore, ratingBefore: plan.ratingBefore, level: plan.level,
    lastDoneDay: plan.lastDoneDay,
  };
  store.status = '装修中';
  var note = (store.name || '门店') + '关门装修升级，花了 ' + _soMoney(plan.cost) + '，施工 ' + plan.days +
    ' 天，' + _soDate(plan.reopenDay) + '重新开业。';
  _soLog('renoStart', store, note);
  _soFeed(note);
  _soEmit('renoStart', store);
  return { ok: true, plan: plan, reno: store.reno, note: note };
}
/* 施工中不许把牌子翻回营业：集成组在恢复营业按钮处先问这一句。 */
function storeOpsCanToggle(storeOrId) {
  var store = _soResolveStore(storeOrId);
  if (!store) return false;
  return !_soRenoing(store) && !store.designProject;
}

/* ================= v2.38 设计店面：定位/风格/配比/家具/设备/动线 =================
 * 状态挂门店对象（store.design 已完工的样子 / store.designProject 施工中
 * 的一摊工，随门店表进档）；旧档没有这两个字段就是没设计过，照旧经营。
 * 效果出口三处，全部现算不另记账：来客 storeDesignTrafficFactor（乘进
 * storeOpsTrafficFactor 与顾客需求基数）、每桌花费 storeDesignTicketFactor
 * （sim 结账处乘）、客群构成 storeDesignMixAdj（customers 构成里加百分点）。
 * 完工口碑走现成 custAddImpulse：'reno' 行 + 定位最招的那几层客人。 */
function _soDesignPick(table, key, dft) {
  return (key && table[key]) ? key : dft;
}
/* 把一份设计选择洗干净：不认识的档位回落默认，配比钳到可选范围并归一到
 * 100（差额补进堂食）。纯函数，不动店。 */
function _soDesignClean(sel) {
  var P = STOREOPS_PARAMS, D = P.designDefault;
  sel = (sel && typeof sel === 'object') ? sel : {};
  var layIn = (sel.layout && typeof sel.layout === 'object') ? sel.layout : {};
  var layout = {};
  var keys = ['dine', 'kitchen', 'room', 'take'];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i], r = P.designLayoutRange[k];
    var v = (typeof layIn[k] === 'number' && isFinite(layIn[k])) ? Math.round(layIn[k]) : D.layout[k];
    layout[k] = _soClamp(v, r[0], r[1]);
  }
  var sum = layout.dine + layout.kitchen + layout.room + layout.take;
  layout.dine = _soClamp(layout.dine + (100 - sum), P.designLayoutRange.dine[0], P.designLayoutRange.dine[1]);
  sum = layout.dine + layout.kitchen + layout.room + layout.take;
  if (sum !== 100) layout.kitchen = _soClamp(layout.kitchen + (100 - sum), P.designLayoutRange.kitchen[0], P.designLayoutRange.kitchen[1]);
  var out = {
    position: _soDesignPick(P.designPositions, sel.position, D.position),
    style: _soDesignPick(P.designStyles, sel.style, D.style),
    furniture: _soDesignPick(P.designFurniture, sel.furniture, D.furniture),
    kitchenGear: _soDesignPick(P.designKitchenGear, sel.kitchenGear, D.kitchenGear),
    flow: _soDesignPick(P.designFlows, sel.flow, D.flow),
    layout: layout,
  };
  if (typeof sel.doneDay === 'number') out.doneDay = sel.doneDay;
  if (typeof sel.cost === 'number') out.cost = sel.cost;
  return out;
}
function _soDesignLayoutSum(sel) {
  var l = (sel && sel.layout) || {};
  return ['dine', 'kitchen', 'room', 'take'].reduce(function (n, k) {
    return n + ((typeof l[k] === 'number' && isFinite(l[k])) ? l[k] : 0);
  }, 0);
}
/* 一份设计的来客/客单/座位/客群账（纯算）：配比偏离基准有得有失——
 * 厨房大出餐快、包间多每桌花费高但堂食座位少、外卖档口大顺路客多。 */
function _soDesignEffects(store, design) {
  var P = STOREOPS_PARAMS;
  var pos = P.designPositions[design.position], sty = P.designStyles[design.style];
  var fur = P.designFurniture[design.furniture], gear = P.designKitchenGear[design.kitchenGear];
  var flow = P.designFlows[design.flow], lay = design.layout, base = P.designLayoutBase;
  var layTraffic = 1
    + _soClamp((lay.kitchen - base.kitchen) * 0.002, -0.03, 0.03)
    + _soClamp((lay.take - base.take) * 0.003, -0.03, 0.045)
    - Math.max(0, lay.room - base.room) * 0.001;
  var layTicket = 1 + Math.max(0, lay.room - base.room) * 0.006
    - Math.max(0, lay.take - base.take) * 0.001;
  var traffic = _soClamp(pos.traffic * sty.traffic * fur.traffic * gear.traffic * flow.traffic * layTraffic,
    P.designTrafficMin, P.designTrafficMax);
  var ticket = _soClamp(pos.ticket * sty.ticket * fur.ticket * gear.ticket * layTicket,
    P.designTicketMin, P.designTicketMax);
  var seatsBefore = _soNum(store && store.seats, 0);
  var seatsAfter = _soClamp(Math.round(seatsBefore * (lay.dine / base.dine) * fur.density),
    P.designSeatsMin, P.designSeatsMax);
  return {
    traffic: Math.round(traffic * 10000) / 10000,
    ticket: Math.round(ticket * 10000) / 10000,
    seatsBefore: seatsBefore, seatsAfter: seatsAfter,
    mix: { office: pos.mix.office || 0, student: pos.mix.student || 0, family: pos.mix.family || 0, tourist: pos.mix.tourist || 0 },
  };
}
/* 已完工设计的来客系数：没设计过恒 1（开局数字与旧版一致）。施工中的
 * 停业/半停业不在这里算，由 storeOpsTrafficFactor 与需求基数统一处理。 */
function storeDesignTrafficFactor(storeOrId) {
  var store = _soResolveStore(storeOrId);
  if (!store || !store.design) return 1;
  return _soDesignEffects(store, _soDesignClean(store.design)).traffic;
}
function storeDesignTicketFactor(storeOrId) {
  var store = _soResolveStore(storeOrId);
  if (!store || !store.design) return 1;
  return _soDesignEffects(store, _soDesignClean(store.design)).ticket;
}
/* 定位挪动的客群构成（百分点）：没设计过返回 null，构成照旧。 */
function storeDesignMixAdj(storeOrId) {
  var store = _soResolveStore(storeOrId);
  if (!store || !store.design) return null;
  var pos = STOREOPS_PARAMS.designPositions[_soDesignClean(store.design).position];
  return pos ? pos.mix : null;
}
/* 客群构成种子按新定位重算：构成表里存的是种子值，定位一变就得跟着变，
 * 否则客人构成还停在旧样子。customers 未加载时跳过（构成现算时会带上）。 */
function _soDesignRefreshMix(store) {
  try {
    if (typeof custMixOf !== 'function') return;
    var cs = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.customers : null;
    if (cs && cs.mix && store && store.id != null && cs.mix[store.id]) cs.mix[store.id] = custMixOf(store);
  } catch (e) {}
}
function _soDesignCostDays(store, design, mode) {
  var P = STOREOPS_PARAMS;
  var area = _soNum(store && store.area, 0);
  var lay = design.layout, base = P.designLayoutBase;
  var dev = Math.abs(lay.dine - base.dine) + Math.abs(lay.kitchen - base.kitchen) +
    Math.abs(lay.room - base.room) + Math.abs(lay.take - base.take);
  var raw = (P.designBaseCost + area * P.designPerSqm) * P.designStyles[design.style].costMul
    + P.designFurniture[design.furniture].cost + P.designKitchenGear[design.kitchenGear].cost
    + P.designFlows[design.flow].cost + dev * P.designLayoutCostPerPt;
  var cost = _soClamp(Math.ceil(raw / P.designCostRound) * P.designCostRound, P.designCostMin, P.designCostMax);
  var days = (area > P.renoLargeArea ? P.designDaysLarge : P.designDaysBase) + P.designStyles[design.style].days;
  if (mode === 'half') days = Math.ceil(days * P.designHalfDaysMul);
  return { cost: cost, days: days, layoutDev: dev };
}
/* 设计预检（纯读）：选择、报价、工期、完工后座位/来客/每桌花费/客群
 * 一次算清，界面与真办理共用。配比四项必须凑满 100%，不凑满说清差多少。 */
function storeDesignPlan(storeOrId, sel) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  var day = storeOpsDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day };
  var mode = (sel && sel.mode === 'half') ? 'half' : 'full';
  var design = _soDesignClean(sel);
  var fx = _soDesignEffects(store, design);
  var cd = _soDesignCostDays(store, design, mode);
  var health = _soNum(store.health, 0), rating = _soNum(store.rating, 0);
  var ratingDelta = P.designStyles[design.style].rating + P.designFurniture[design.furniture].rating;
  var lastDoneDay = null;
  if (store.reno && typeof store.reno.lastDoneDay === 'number') lastDoneDay = store.reno.lastDoneDay;
  if (store.design && typeof store.design.doneDay === 'number') {
    lastDoneDay = (lastDoneDay == null) ? store.design.doneDay : Math.max(lastDoneDay, store.design.doneDay);
  }
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    design: design, mode: mode, cost: cd.cost, days: cd.days,
    startDay: day, endDay: day + cd.days - 1, reopenDay: day + cd.days,
    seatsBefore: fx.seatsBefore, seatsAfter: fx.seatsAfter,
    traffic: fx.traffic, ticket: fx.ticket, mix: fx.mix,
    /* v2.39 一套摆法：家具摆放定下后一桌坐多久，与客人那一趟同一张表 */
    mealMin: (typeof custJourneyFurnitureMealMin === 'function') ? custJourneyFurnitureMealMin(design.furniture) : null,
    healthBefore: health, healthAfter: Math.min(100, Math.max(health + P.designHealthGain, P.designHealthFloor)),
    ratingBefore: rating, ratingAfter: _soClamp(_soR2(rating + ratingDelta), 0, 5),
    cash: _soCash(), cashAfter: _soCash() - cd.cost,
    lastDoneDay: lastDoneDay, cooldownLeft: 0,
    current: store.design ? _soDesignClean(store.design) : null,
  };
  if (sel && sel.layout && _soDesignLayoutSum(sel) !== 100) {
    plan.ok = false;
    plan.reason = '堂食、厨房、包间、外卖档口四处加起来要正好占满整个店面（100%），现在是 ' +
      _soDesignLayoutSum(sel) + '%，调整一下再开工。';
    return plan;
  }
  if (store.designProject) {
    var left = Math.max(0, store.designProject.reopenDay - day);
    plan.ok = false; plan.remainDays = left;
    plan.reason = '这家店正按新样子施工，还剩 ' + left + ' 天，' + _soDate(store.designProject.reopenDay) +
      '完工，先等这一摊收尾。';
    return plan;
  }
  if (_soRenoing(store)) {
    plan.ok = false;
    plan.reason = '这家店正在装修升级，先等工地收尾、重新开业，再设计新样子。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再设计新样子。';
    return plan;
  }
  var banquetPending2 = _soBanquetPendingOf(store.id);
  if (banquetPending2 && banquetPending2.eventDay >= day) { /* 过期未结算不拦（v2.89 A2） */
    plan.ok = false;
    plan.reason = '这家店' + _soDate(banquetPending2.eventDay) + '订了团餐包场，座位都留给团餐客人了，' +
      '先把这单办完、结了款，再动工改样子。';
    return plan;
  }
  var annivPending2 = _soAnnivPendingOf(store.id);
  if (annivPending2 && annivPending2.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店正办着店庆，' + _soDate(annivPending2.endDay) + '才热闹完，' +
      '先把这一场办好，再动工改样子。';
    return plan;
  }
  var nightPending2 = _soNightPendingOf(store.id);
  if (nightPending2 && nightPending2.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店正开着晚档到' + _soDate(nightPending2.endDay) + '，夜里还有客人来，' +
      '先把这一轮晚档开完，再动工改样子。';
    return plan;
  }
  var thanksPending2 = _soThanksPendingOf(store.id);
  if (thanksPending2 && thanksPending2.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店正办着老客答谢周，' + _soDate(thanksPending2.endDay) + '才答谢完，' +
      '老客人正往店里来，先把这一周办好，再动工改样子。';
    return plan;
  }
  var kinPending2 = _soKinPendingOf(store.id);
  if (kinPending2 && kinPending2.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店刚办完员工家属日，大家心气正热着，' + _soDate(kinPending2.endDay) + '才过这一周，' +
      '先把这一周的热乎劲用在招呼客人上，再动工改样子。';
    return plan;
  }
  var tastePending2 = _soTastePendingOf(store.id);
  if (tastePending2 && tastePending2.endDay >= day) {
    plan.ok = false;
    plan.reason = '这家店正办着社区试吃日，' + _soDate(tastePending2.endDay) + '才尝完，' +
      '街坊邻居正往店里来，先把这一场办好，再动工改样子。';
    return plan;
  }
  if (lastDoneDay != null && day - lastDoneDay < P.renoCooldownDays) {
    plan.cooldownLeft = P.renoCooldownDays - (day - lastDoneDay);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(lastDoneDay) + '刚动完工重新开业，熟客还没看够新样子，再过 ' +
      plan.cooldownLeft + ' 天（满 ' + P.renoCooldownDays + ' 天）再改下一轮。';
    return plan;
  }
  if (plan.cash < cd.cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，这次设计施工要 ' + _soMoney(cd.cost) +
      '，还差 ' + _soMoney(cd.cost - plan.cash) + '，等现金宽裕些再动工。';
    return plan;
  }
  return plan;
}
/* 开工：预检通过才真扣现金、挂施工。停业施工关门（客人进不来），
 * 半停业施工照常开门、来客打五五折、工期拉长。重复点预检就拦下。 */
function storeDesignStart(storeOrId, sel) {
  var plan = storeDesignPlan(storeOrId, sel);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _soResolveStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '设计施工');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，这次设计施工要 ' + _soMoney(plan.cost) + '，没能动工。', plan: plan };
  }
  store.designProject = {
    design: plan.design, mode: plan.mode, status: '施工中',
    startDay: plan.startDay, endDay: plan.endDay, reopenDay: plan.reopenDay,
    cost: plan.cost, seatsBefore: plan.seatsBefore,
  };
  if (plan.mode === 'full') store.status = '装修中';
  var posName = STOREOPS_PARAMS.designPositions[plan.design.position].name;
  var note = (store.name || '门店') + '按「' + posName + '」的新样子动工了，花了 ' + _soMoney(plan.cost) +
    '，施工 ' + plan.days + ' 天，' + _soDate(plan.reopenDay) + '完工' +
    (plan.mode === 'half' ? '；施工期间照常开门，只是半边店面围着，来客少一截。' : '；施工期间关门停业，没有进账。');
  _soLog('designStart', store, note);
  _soFeed(note);
  _soEmit('designStart', store);
  return { ok: true, plan: plan, project: store.designProject, note: note };
}
function _soCompleteDesign(store, day) {
  var P = STOREOPS_PARAMS;
  var proj = store.designProject;
  var design = _soDesignClean(proj.design);
  var fx = _soDesignEffects(store, design);
  design.doneDay = proj.reopenDay;   // 复业日就是完工日，补跑不改日子
  design.cost = proj.cost;
  store.design = design;
  store.designProject = null;
  store.seats = fx.seatsAfter;
  store.health = Math.min(100, Math.max(_soNum(store.health, 0) + P.designHealthGain, P.designHealthFloor));
  var ratingDelta = P.designStyles[design.style].rating + P.designFurniture[design.furniture].rating;
  store.rating = _soClamp(_soR2(_soNum(store.rating, 0) + ratingDelta), 0, 5);
  store.cert = '齐全';
  store.status = '营业中';
  /* 与装修升级共用冷却与新店面招客：完工日子记进 reno 台账（保留旧字段）。 */
  if (!store.reno || typeof store.reno !== 'object') store.reno = {};
  store.reno.status = '已完工';
  store.reno.doneDay = proj.reopenDay;
  store.reno.lastDoneDay = proj.reopenDay;
  store.reno.cost = proj.cost;
  store.reno.kind = 'design';
  _soDesignRefreshMix(store);
  var posName = P.designPositions[design.position].name;
  var note = '按新样子完工重新开业了：「' + posName + '」，' + store.seats + ' 个座位，客人进门就看得出不一样。';
  _soLog('designDone', store, (store.name || '门店') + note);
  _soFeed((store.name || '门店') + note);
  /* 熟客口碑走现成影响表：新店面一行 + 定位最招的那几层客人多一份好感、
   * 不对路的那几层少一份（百分点折算，钳在 ±3）。 */
  try {
    var impulse = (typeof custAddImpulse === 'function') ? custAddImpulse
      : (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers &&
         typeof GAME.mut.customers.addImpulse === 'function') ? GAME.mut.customers.addImpulse : null;
    if (impulse) {
      impulse(store.id, null, null, null, 'reno');
      var segs = ['office', 'student', 'family', 'tourist'];
      for (var i = 0; i < segs.length; i++) {
        var d = _soClamp((fx.mix[segs[i]] || 0) * 0.3, -3, 3);
        if (d) impulse(store.id, segs[i], Math.round(d * 100) / 100, null, 'design');
      }
    }
  } catch (e) {}
  _soEmit('designDone', store);
}

/* ================= 换店长：候选人 ================= */
function _soEmpList() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.employees &&
        Array.isArray(GAME.state.employees.list)) return GAME.state.employees.list;
  } catch (e) {}
  try { if (typeof EMP !== 'undefined' && Array.isArray(EMP)) return EMP; } catch (e) {}
  return null; // 花名册还没备好：返回空，不编人
}
function _soEmpPos(e) { return (e && (e.pos || e.slot)) || ''; }
function _soEmpSlotPos(e) { return (e && (e.slot || e.pos)) || ''; }
function _soBrandHeadIds() {
  var ids = {};
  try {
    var brands = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.brands : null;
    var list = brands && Array.isArray(brands.list) ? brands.list : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].headEmpId != null) ids[String(list[i].headEmpId)] = true;
    }
  } catch (e) {}
  return ids;
}
function _soCandScore(e) {
  var P = STOREOPS_PARAMS;
  var w = P.candPosWeight[_soEmpPos(e)];
  if (typeof w !== 'number') w = P.candPosWeight[_soEmpSlotPos(e)];
  if (typeof w !== 'number') w = (e.dept === 'ops') ? P.candOpsOtherWeight : 0;
  return w + _soNum(e.ability, 0) + _soNum(e.perf, 0);
}
function _soCandEligible(e) {
  var P = STOREOPS_PARAMS;
  if (!e || e.id == null || !e.name) return false;
  if (e.status && e.status !== '在职') return false; // 离职/试用期不接店
  var opsPos = e.dept === 'ops' &&
    (typeof P.candPosWeight[_soEmpPos(e)] === 'number' || typeof P.candPosWeight[_soEmpSlotPos(e)] === 'number');
  var strong = _soNum(e.ability, 0) >= P.candAbilityMin && _soNum(e.perf, 0) >= P.candPerfMin;
  return opsPos || strong;
}
/* 能接这家店的人：运营管理中心的区域经理/运营督导/店长教练/门店运营专员
 * 优先，其他部门能力与绩效都 ≥70 的骨干也在列。现任其他店店长、品牌
 * 负责人、这家店现任店长不入围。花名册未备好时返回空数组（带 note 说明）。 */
function storeMgrCandidates(storeId, limit) {
  var store = _soResolveStore(storeId);
  var emps = _soEmpList();
  var out = [];
  if (!emps) { out.note = '花名册还没备好，暂时挑不出能接店的人。'; return out; }
  var mgrNames = {};
  var stores = _soStoreList();
  for (var i = 0; i < stores.length; i++) {
    if (stores[i] && stores[i].mgr) mgrNames[stores[i].mgr] = true;
  }
  var headIds = _soBrandHeadIds();
  for (var j = 0; j < emps.length; j++) {
    var e = emps[j];
    if (!_soCandEligible(e)) continue;
    if (mgrNames[e.name]) continue;                       // 现任店长（含这家店现任）
    if (headIds[String(e.id)]) continue;                  // 品牌负责人
    if (store && store.mgrEmpId != null && String(store.mgrEmpId) === String(e.id)) continue;
    out.push({
      id: e.id, name: e.name, pos: _soEmpPos(e), dept: e.dept || '',
      ability: _soNum(e.ability, 0), perf: _soNum(e.perf, 0),
      salary: _soNum(e.salary, 0), workload: _soNum(e.workload, 0),
      _score: _soCandScore(e),
    });
  }
  out.sort(function (a, b) {
    return (b._score - a._score) || (b.ability - a.ability) || (b.perf - a.perf) ||
      String(a.name).localeCompare(String(b.name));
  });
  var n = (typeof limit === 'number' && limit > 0) ? Math.floor(limit) : 12;
  out = out.slice(0, n);
  for (var k = 0; k < out.length; k++) delete out[k]._score;
  if (!out.length) out.note = '暂时没有能接店的人。先在人力那边培养几个储备店长，再来换。';
  return out;
}
function _soEmpById(id) {
  var emps = _soEmpList();
  if (!emps || id == null) return null;
  for (var i = 0; i < emps.length; i++) if (emps[i] && String(emps[i].id) === String(id)) return emps[i];
  return null;
}
function _soEmpByName(name) {
  var emps = _soEmpList();
  if (!emps || !name) return null;
  for (var i = 0; i < emps.length; i++) if (emps[i] && emps[i].name === name) return emps[i];
  return null;
}
/* 原店长去向（预检与办理共用同一句话）：花名册里有本人就回运营管理中心
 * 当运营督导；固定店长册姓名不在花名册的，回中心待命/支援新店筹备。 */
function _soOldMgrFate(store) {
  var from = (store && store.mgr) || '';
  if (!from) return { from: '', emp: null, fate: '这家店眼下没有店长，新人直接接手。' };
  var emp = null;
  if (store.mgrEmpId != null) { var byId = _soEmpById(store.mgrEmpId); if (byId && byId.name === from) emp = byId; }
  if (!emp) emp = _soEmpByName(from);
  if (emp) return { from: from, emp: emp, fate: from + '回运营管理中心当运营督导，巡店带新人。' };
  return { from: from, emp: null, fate: from + '回运营管理中心待命/支援新店筹备。' };
}

/* ================= 换店长：预检与办理 ================= */
function storeMgrChangePlan(storeId, empId) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeId);
  var day = storeOpsDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day, fee: P.mgrChangeFee };
  var fate = _soOldMgrFate(store);
  var plan = {
    ok: true, reason: '', warning: '', storeId: store.id, storeName: store.name || '', day: day,
    from: fate.from, fate: fate.fate, fee: P.mgrChangeFee, handoverDays: P.handoverDays,
    startDay: day, endDay: day + P.handoverDays - 1, recoverDay: day + P.handoverDays,
    cash: _soCash(), cashAfter: _soCash() - P.mgrChangeFee,
    healthBefore: _soNum(store.health, 0),
    healthAfter: Math.max(P.handoverHealthFloor, _soNum(store.health, 0) + P.handoverHealthDelta),
    ratingBefore: _soNum(store.rating, 0),
    ratingAfter: Math.max(P.handoverRatingFloor, _soR2(_soNum(store.rating, 0) + P.handoverRatingDelta)),
    to: null,
  };
  if (_soStatus(store) === '停业整顿') {
    plan.warning = '这家店正停业整顿，换店长可以办，新人正好接手整改；整顿没结束前店里还是不开门。';
  }
  if (_soRenoing(store)) {
    plan.ok = false;
    plan.reason = '这家店正在装修，工地里交接不清账目和钥匙，等重新开业后再换店长。';
    return plan;
  }
  if (_soStatus(store) !== '营业中' && _soStatus(store) !== '停业整顿') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店稳下来再换店长。';
    return plan;
  }
  var emps = _soEmpList();
  if (!emps) { plan.ok = false; plan.reason = '花名册还没备好，暂时挑不出能接店的人。'; return plan; }
  if (empId == null || empId === '') {
    plan.ok = false; plan.reason = '先挑一位接店的人，再办交接。'; return plan;
  }
  var emp = _soEmpById(empId);
  if (!emp) { plan.ok = false; plan.reason = '花名册里没找到这位接店的人，重新挑一位。'; return plan; }
  plan.to = {
    id: emp.id, name: emp.name, pos: _soEmpPos(emp), dept: emp.dept || '',
    ability: _soNum(emp.ability, 0), perf: _soNum(emp.perf, 0),
    salary: _soNum(emp.salary, 0), workload: _soNum(emp.workload, 0),
  };
  if (emp.name === fate.from || (store.mgrEmpId != null && String(store.mgrEmpId) === String(emp.id))) {
    plan.ok = false;
    plan.reason = emp.name + '就是这家店现任店长，不用再交接一遍。';
    return plan;
  }
  if (emp.status && emp.status !== '在职') {
    plan.ok = false;
    plan.reason = emp.name + '眼下是「' + emp.status + '」，接不了店，换一位在职的骨干。';
    return plan;
  }
  var stores = _soStoreList();
  for (var i = 0; i < stores.length; i++) {
    var s = stores[i];
    if (!s || String(s.id) === String(store.id)) continue;
    if (s.mgr === emp.name || (s.mgrEmpId != null && String(s.mgrEmpId) === String(emp.id))) {
      plan.ok = false;
      plan.reason = emp.name + '正管着' + (s.name || '另一家店') + '，一家店一个店长，先从没管店的人里挑。';
      return plan;
    }
  }
  if (_soBrandHeadIds()[String(emp.id)]) {
    plan.ok = false;
    plan.reason = emp.name + '正负责一个品牌，抽不开身接店，换一位。';
    return plan;
  }
  if (!_soCandEligible(emp)) {
    plan.ok = false;
    plan.reason = emp.name + '还没到能接店的时候（要运营管理中心的骨干，或能力与绩效都到 ' +
      P.candAbilityMin + ' 以上），先培养一阵再说。';
    return plan;
  }
  if (plan.cash < P.mgrChangeFee) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，交接费要 ' + _soMoney(P.mgrChangeFee) +
      '，还差 ' + _soMoney(P.mgrChangeFee - plan.cash) + '，等现金宽裕些再换。';
    return plan;
  }
  return plan;
}
/* 办理：预检通过才真扣交接费、换牌子、记交接。重复办同一个人预检就拦下。 */
function storeMgrChange(storeId, empId, opts) {
  var P = STOREOPS_PARAMS;
  var plan = storeMgrChangePlan(storeId, empId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _soResolveStore(storeId);
  var emp = _soEmpById(empId);
  var fate = _soOldMgrFate(store);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(P.mgrChangeFee, (store.name || '门店') + '店长交接');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，交接费要 ' + _soMoney(P.mgrChangeFee) + '，没能办成。', plan: plan };
  }
  var day = plan.day;
  /* 原店长去向落到人头上（花名册里有本人时）；不在册的只记去向，不编人。 */
  if (fate.emp) {
    fate.emp.storeId = null;
    fate.emp.storeName = null;
    fate.emp.pos = '运营督导';
    fate.emp.dept = 'ops';
    if (fate.emp.slot !== undefined) fate.emp.slot = '运营督导';
  }
  /* 新店长到任：保留原部门，岗位换成店长，负荷至少拉到 90。 */
  emp.storeId = store.id;
  emp.storeName = store.name || '';
  emp.pos = '店长';
  if (emp.slot !== undefined) emp.slot = '店长';
  emp.workload = Math.min(P.mgrWorkloadCap, Math.max(_soNum(emp.workload, 0), P.mgrWorkloadMin));
  if (!Array.isArray(store.mgrHistory)) store.mgrHistory = [];
  store.mgrHistory.push({
    day: day, from: fate.from, to: emp.name,
    fromEmpId: fate.emp ? fate.emp.id : null, toEmpId: emp.id,
    fee: P.mgrChangeFee, fate: fate.fate,
  });
  if (store.mgrHistory.length > P.mgrHistoryCap) store.mgrHistory.splice(0, store.mgrHistory.length - P.mgrHistoryCap); /* v2.81 超长一次截断，不逐条 shift */
  store.mgr = emp.name;
  store.mgrEmpId = emp.id;
  store.mgrSinceDay = day;
  store.mgrHandover = {
    from: fate.from, to: emp.name, startDay: day, endDay: plan.endDay,
    healthDelta: P.handoverHealthDelta, status: '交接中',
  };
  store.health = plan.healthAfter;
  store.rating = plan.ratingAfter;
  var note = fate.from
    ? (emp.name + '开始和' + fate.from + '交接了，' + P.handoverDays + '天后正式接' + (store.name || '这家店') + '。')
    : (emp.name + '接手' + (store.name || '这家店') + '了，先用 ' + P.handoverDays + ' 天把账目、钥匙和熟客摸清。');
  _soLog('mgrChange', store, note + fate.fate);
  _soFeed(note);
  _soEmit('mgrChange', store);
  return { ok: true, plan: plan, handover: store.mgrHandover, note: note };
}

/* ================= 客流口径 + 日推进 ================= */
/* v2.51 年度大会与公司做好事进经营结算（单一换算处，封顶防双计）：
 * 只读 annualEffect() / csrStoreEffect(storeId) 两个既有出口，模块
 * 不在场或没开启时恒为中性（来客 ×1、口碑 +0 分），开局零变化。
 * 换算口径：大会士气每 1 分来客 +0.3%（-3~5 分 → -0.9%~+1.5%，
 * 员工状态好、招呼客人更勤）；做好事的来客截 guestPct 照单全收
 * （出口已封顶 +6%）；两截合并封顶 -2%~+7.5%，只乘一次——sim 侧
 * 经 storeOpsTrafficFactor 乘入，顾客需求侧 custDemandBase 乘同一
 * guestFactor，两条路径互斥不叠乘（同 digital 出餐来客先例）。
 * 口碑截单独走口碑分：大会口碑分照单（-2~3 分）+ 做好事好感
 * trustPct 每 1% 折 0.3 分（封顶 +3 分），合并封顶 -2~+5 分；
 * sim 侧进 custRepFactor 的综合口碑、顾客选店侧进候选店口碑分，
 * 两边同值互斥。来客截与口碑截是出口里两个不同维度，各算一次，
 * 不把同一份好处在来客里再算一遍。 */
function v251StoreEffectParts(storeId) {
  var out = { guestFactor: 1, guestPct: 0, repDelta: 0,
    annualMorale: 0, annualReputation: 0, csrTrustPct: 0, csrGuestPct: 0 };
  var morale = 0, reputation = 0, trustPct = 0, guestPct = 0;
  try {
    if (typeof annualEffect === 'function') {
      var ae = annualEffect() || {};
      if (typeof ae.morale === 'number' && isFinite(ae.morale)) morale = _soClamp(ae.morale, -3, 5);
      if (typeof ae.reputation === 'number' && isFinite(ae.reputation)) reputation = _soClamp(ae.reputation, -2, 3);
    }
  } catch (e) {}
  try {
    if (typeof csrStoreEffect === 'function') {
      var ce = csrStoreEffect(storeId) || {};
      if (typeof ce.trustPct === 'number' && isFinite(ce.trustPct)) trustPct = _soClamp(ce.trustPct, 0, 10);
      if (typeof ce.guestPct === 'number' && isFinite(ce.guestPct)) guestPct = _soClamp(ce.guestPct, 0, 6);
    }
  } catch (e) {}
  out.annualMorale = morale;
  out.annualReputation = reputation;
  out.csrTrustPct = trustPct;
  out.csrGuestPct = guestPct;
  out.guestPct = Math.round(_soClamp(guestPct + morale * 0.3, -2, 7.5) * 100) / 100;
  out.guestFactor = Math.round((1 + out.guestPct / 100) * 10000) / 10000;
  out.repDelta = Math.round(_soClamp(reputation + trustPct * 0.3, -2, 5) * 10) / 10;
  return out;
}
/* 经营结算乘入的客流系数：装修中客人进不来（0）；店长交接期头几天
 * 生疏（×0.96）；装修完工后 30 天新店面招客（×1.06）；其余 1。
 * 交接与完工招客叠在一起时两个系数相乘。 */
function storeOpsTrafficFactor(storeOrId, day) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  if (!store) return 1;
  var d = (typeof day === 'number' && isFinite(day)) ? day : storeOpsDay();
  if (_soRenoing(store)) return 0;
  var f = 1;
  /* v2.38 设计店面：半停业施工来客打五五折；已完工的新样子按定位/配比/
   * 家具/设备/动线招客（没设计过恒 1）。施工中旧样子先不算，完工才生效。 */
  if (store.designProject) f *= (store.designProject.mode === 'half' ? P.designHalfTraffic : 0);
  else f *= storeDesignTrafficFactor(store);
  /* v2.40 物业：综合体带客流、搬迁关门、搬完头一个月熟客找不着门；
   * 没碰过物业的店恒 1（property.js 未拼入时同样恒 1）。 */
  try {
    if (typeof PROPERTY_READY !== 'undefined' && PROPERTY_READY && typeof propTrafficFactor === 'function') {
      var _propF = propTrafficFactor(store, d);
      if (typeof _propF === 'number' && isFinite(_propF) && _propF >= 0) f *= _propF;
    }
  } catch (e) {}
  var ho = store.mgrHandover;
  if (ho && ho.status === '交接中' && d >= ho.startDay && d <= ho.endDay) f *= P.handoverTrafficFactor;
  /* v2.45 运营深化：分级倾斜/巡店覆盖/例会士气合并封顶，只乘这一次；
   * 没定级、没设区域经理、没开例会时恒 1。 */
  try { f *= opsDeepTrafficFactor(store, d); } catch (e) {}
  /* v2.48 门店食安星级：公示星相对开局每差一星 ±2% 封顶 ±6%，只乘这一次；
   * 开局恒 1，kitchen 未拼入时同样恒 1。 */
  try {
    if (typeof kitchenStoreStarFactor === 'function') {
      var _starF = kitchenStoreStarFactor(store.id);
      if (typeof _starF === 'number' && isFinite(_starF) && _starF > 0) f *= _starF;
    }
  } catch (e) {}
  /* v2.51 大会士气 + 公司做好事的来客截：只乘这一次（换算与封顶见
   * v251StoreEffectParts）；顾客需求基数乘同一系数、两路径互斥。
   * 没开过大会、没做过这些事的店恒 1。 */
  try { f *= v251StoreEffectParts(store.id).guestFactor; } catch (e) {}
  /* v2.79 店庆日：办着的那几天来客多一截，只乘这一次并封顶；
   * 没办店庆恒 1。员工忙碌的代价走满意度那条链，不在这里另扣。 */
  f *= _soAnnivTrafficFactor(store, d);
  /* v2.80 团餐包场：包场那天团餐客人占座，散客少一截，只乘这一次
   * 并有下限；没订团餐/不是包场那天恒 1。团餐款走次日到账那条链，
   * 不在这里另算。 */
  f *= _soBanquetWalkinFactor(store, d);
  /* v2.84 延长营业·宵夜档：开着晚档的日子晚来的客人多一截，
   * 只乘这一次并封顶；店员熬夜的代价走满意度/疲劳那条链，
   * 不在这里另扣。没开晚档恒 1。 */
  f *= _soNightTrafficFactor(store, d);
  /* v2.86 老客答谢周：办着的那一周老客人回访多一截，只乘这
   * 一次并封顶；没办答谢周恒 1。口碑回馈办完才结，不在这里另算。 */
  f *= _soThanksTrafficFactor(store, d);
  /* v2.87 员工家属日：家属来过之后这一周大家心气热、招呼
   * 更勤，来客多一截，只乘这一次并封顶；没办家属日恒 1。
   * 满意度回升走店员那条链，不在这里另算。 */
  f *= _soKinTrafficFactor(store, d);
  /* v2.88 社区试吃日：办着的那几天街坊尝完顺路进店，来客
   * 多一截，只乘这一次并封顶；没办试吃日恒 1。口碑办完
   * 才结，不在这里另算。 */
  f *= _soTasteTrafficFactor(store, d);
  /* v3.16 排班定档：精简出餐慢、充足招呼跟得上，周末差别更
   * 明显，只乘这一次并封顶封底；没定过档（标准档）恒 1。 */
  f *= _soRosterTrafficFactor(store, d);
  /* v3.23 高峰跨店支援：受援多招呼、抽调店人手紧，只乘这一次；
   * 与排班档共用封顶已在支援模块内算好，这里不另叠封顶。 */
  try {
    if (typeof peakOpsTrafficFactor === 'function') {
      var _pkF = peakOpsTrafficFactor(store, d);
      if (typeof _pkF === 'number' && isFinite(_pkF) && _pkF > 0) f *= _pkF;
    }
  } catch (e) {}
  /* v3.22 工伤休养人手紧：真有人在家休养时招呼慢一截，只乘
   * 这一次并封顶；排班算松紧选择、这里算真缺人，不双扣。 */
  try {
    if (typeof insureOpsTrafficFactor === 'function') {
      var _insF = insureOpsTrafficFactor(store, d);
      if (typeof _insF === 'number' && isFinite(_insF) && _insF > 0) f *= _insF;
    }
  } catch (e) {}
  /* v3.24 设备故障停摆与宴会包场占座：各只乘这一次并封顶；
   * 没管过设备/没接宴会恒 1，开局零变化。 */
  try {
    if (typeof equipOpsTrafficFactor === 'function') {
      var _eqF = equipOpsTrafficFactor(store ? store.id : null, d);
      if (typeof _eqF === 'number' && isFinite(_eqF) && _eqF > 0) f *= _eqF;
    }
  } catch (e) {}
  try {
    if (typeof banquetOpsTrafficFactor === 'function') {
      var _bqF = banquetOpsTrafficFactor(store, d);
      if (typeof _bqF === 'number' && isFinite(_bqF) && _bqF > 0) f *= _bqF;
    }
  } catch (e) {}
  /* v3.25 等位安抚：排长队那天亲手安抚过，次日来客多一截，
   * 只乘这一次（封顶已在安抚模块内算好）；没安排恒 1。 */
  try {
    if (typeof queueCareTrafficFactor === 'function') {
      var _qcF = queueCareTrafficFactor(store, d);
      if (typeof _qcF === 'number' && isFinite(_qcF) && _qcF > 0) f *= _qcF;
    }
  } catch (e) {}
  /* v3.28 门店订单流：高峰加派打包台后次日来客多一截，只乘
   * 这一处（封顶已在订单模块内算好）；没加派恒 1。 */
  try {
    if (typeof storeOrderTrafficFactor === 'function') {
      var _soF = storeOrderTrafficFactor(store, d);
      if (typeof _soF === 'number' && isFinite(_soF) && _soF > 0) f *= _soF;
    }
    /* v3.31 厨房帮厨与打包台共用 +2% 总上限（模块内只补差额）。 */
    if (typeof kitchen331TrafficFactor === 'function') { var _kF = kitchen331TrafficFactor(store, d); if (typeof _kF === 'number' && isFinite(_kF) && _kF > 0) f *= _kF; }
    /* v3.36 逐单评价回访与打包台/帮厨/补货合算至多多 2%（模块内只补差额）。 */
    try { if (typeof orderReview336TrafficFactor === 'function') { var _orF = orderReview336TrafficFactor(store, d); if (typeof _orF === 'number' && isFinite(_orF) && _orF > 0) f *= _orF; } } catch (e) {}
    /* v3.39 设备大检修/食安自查多带的来客只乘这一处（与打包台帮厨补货回访合算封顶已在模块内算好）；没办恒 1。 */
    try { if (typeof equipSafe339TrafficFactor === 'function') { var _esF = equipSafe339TrafficFactor(store, d); if (typeof _esF === 'number' && isFinite(_esF) && _esF > 0) f *= _esF; } } catch (e) {}
    /* v3.42 加派骑手/专送小队多带的来客只乘这一处（与打包台帮厨补货回访设备食安合算封顶已在模块内算好）；没办恒 1。 */
    try { if (typeof delivery342TrafficFactor === 'function') { var _dvF = delivery342TrafficFactor(store, d); if (typeof _dvF === 'number' && isFinite(_dvF) && _dvF > 0) f *= _dvF; } } catch (e) {}
    /* v3.43 加派收银/自助结账多带的来客只乘这一处（合算封顶已在模块内算好）；没办恒 1。 */
    try { if (typeof storeCheckout343TrafficFactor === 'function') { var _scoF = storeCheckout343TrafficFactor(store, d); if (typeof _scoF === 'number' && isFinite(_scoF) && _scoF > 0) f *= _scoF; } } catch (e) {}
    /* v3.44 跨店借调/加派替班多带的来客只乘这一处（合算封顶已在模块内算好）；没办恒 1。 */
    try { if (typeof storeCrew344TrafficFactor === 'function') { var _scwF = storeCrew344TrafficFactor(store, d); if (typeof _scwF === 'number' && isFinite(_scwF) && _scwF > 0) f *= _scwF; } } catch (e) {}
    /* v3.47 委托经营分工多带的来客只乘这一处（排班组之后只补差额，合算封顶已在模块内算好）；没分过工恒 1。 */
    try { if (typeof delegate347Factor === 'function') { var _dlgF = delegate347Factor(store, d); if (typeof _dlgF === 'number' && isFinite(_dlgF) && _dlgF > 0) f *= _dlgF; } } catch (e) {}
  } catch (e) {}
  /* v3.30 结伴下馆子：来客只经 popSocialCombinedTrafficFactor
   * 一处出口（已含街坊环境那截与群体套餐增量、共用封顶
   * 0.94–1.06，不再另乘）；没推套餐原样是街坊系数，恒 1 开局。 */
  try {
    var _popF = null;
    /* v3.42 路口招呼：popRoute342TrafficFactor 内部已含人流合算
     * 与试吃截、共用 0.94–1.06 总封顶只补差额，整段认它一处，
     * 不再另加试吃截防双计；模块不在场退回旧合算。 */
    /* v3.44 社区便民日：popLife344TrafficFactor 内部已含路口招呼
     * 合算、共用 0.94–1.06 总封顶只补差额，整段认它一处。 */
    if (typeof popLife344TrafficFactor === 'function') _popF = popLife344TrafficFactor(store, d);
    else if (typeof popRoute342TrafficFactor === 'function') _popF = popRoute342TrafficFactor(store, d);
    else {
      if (typeof popFlowCombinedTrafficFactor === 'function') _popF = popFlowCombinedTrafficFactor(store, d);
      else if (typeof popSocialCombinedTrafficFactor === 'function') _popF = popSocialCombinedTrafficFactor(store, d);
      else if (typeof popEnvCombinedFactor === 'function') _popF = popEnvCombinedFactor(store, d);
      else if (typeof popTrafficFactor === 'function') _popF = popTrafficFactor(store, d);
      /* v3.35 街坊试吃/熟客招呼只补差额，与街坊/结伴/人流共用 0.94–1.06 总封顶。 */
      if (typeof _popF === 'number' && isFinite(_popF) && _popF > 0 && typeof popNearTrafficClaim === 'function') { var _pnC = +popNearTrafficClaim(store, d); if (isFinite(_pnC) && _pnC > 0) _popF = Math.max(0.94, Math.min(1.06, _popF + _pnC)); }
    }
    if (typeof _popF === 'number' && isFinite(_popF) && _popF > 0) f *= _popF;
  } catch (e) {}
  /* v3.27 宏观形势：消费信心与居民收入决定街坊下馆子的劲头，
   * 只乘来客这一处（封顶 0.92–1.08 已在宏观模块内算好）；
   * 开局形势平稳恒 1，旧档接上也从 1 起步。 */
  try {
    if (typeof macroDemandFactor === 'function') {
      var _macD = macroDemandFactor();
      if (typeof _macD === 'number' && isFinite(_macD) && _macD > 0) f *= _macD;
    }
  } catch (e) {}
  /* v3.26 创始人巡店：整改/表彰的好处与只看不办的拖延，只乘
   * 这一次（封顶 +2% / −1.5% 已在巡店模块内算好）；没巡过恒 1。 */
  try {
    if (typeof patrolTrafficFactor === 'function') {
      var _ptF = patrolTrafficFactor(store, d);
      if (typeof _ptF === 'number' && isFinite(_ptF) && _ptF > 0) f *= _ptF;
    }
  } catch (e) {}
  /* v2.90 3D装修布局：应用过的摆法按动线/座位/舒适度进来到客里，
   * 只乘这一次并封顶（decor3d.js 未拼入或没应用过恒 1，默认摆法
   * 校准约 1.00 不扰动开局）。 */
  try {
    if (typeof decor3dTrafficFactor === 'function') {
      var _d3F = decor3dTrafficFactor(store);
      if (typeof _d3F === 'number' && isFinite(_d3F) && _d3F > 0) f *= _d3F;
    }
  } catch (e) {}
  var reno = store.reno;
  if (reno && reno.status === '已完工' && typeof reno.doneDay === 'number' &&
      d >= reno.doneDay && d < reno.doneDay + P.renoBoostDays) f *= P.renoBoostFactor;
  var out = _soR2(f * 10000) / 10000;
  return (typeof out === 'number' && isFinite(out) && out >= 0) ? out : 1; // NaN 绝不进客流（v2.81 B8）
}
function _soCompleteReno(store, day) {
  var P = STOREOPS_PARAMS;
  var reno = store.reno;
  store.area = Math.min(P.renoAreaCap, _soNum(store.area, 0) + P.renoAreaGain);
  store.seats = Math.min(P.renoSeatsCap, _soNum(store.seats, 0) + P.renoSeatsGain);
  store.health = Math.min(100, Math.max(_soNum(store.health, 0) + P.renoHealthGain, P.renoHealthFloor));
  store.rating = Math.min(5, _soR2(_soNum(store.rating, 0) + P.renoRatingGain));
  store.cert = '齐全';
  store.level = reno.level || ((_soNum(store.level, 0) || 0) + 1);
  store.status = '营业中';
  reno.status = '已完工';
  reno.doneDay = reno.reopenDay;      // 复业日就是完工日，补跑不改日子
  reno.lastDoneDay = reno.reopenDay;
  var note = '装修完重新开业了：店面 ' + store.area + '㎡，' + store.seats + ' 个座位，看着亮堂多了。';
  _soLog('renoDone', store, (store.name || '门店') + note);
  _soFeed((store.name || '门店') + note);
  /* 熟客口碑：装修升级完成在口碑影响表里有现成一行（customers.js 的
   * custAddImpulse 'reno' 行：上班族+1/学生+2/家庭+4/游客+3），守卫调用。 */
  try {
    if (typeof custAddImpulse === 'function') custAddImpulse(store.id, null, null, null, 'reno');
    else if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers &&
             typeof GAME.mut.customers.addImpulse === 'function') {
      GAME.mut.customers.addImpulse(store.id, null, null, null, 'reno');
    }
  } catch (e) {}
  _soEmit('renoDone', store);
}
function _soCompleteHandover(store, day) {
  var P = STOREOPS_PARAMS;
  var ho = store.mgrHandover;
  store.health = Math.min(100, _soNum(store.health, 0) + P.handoverRecoverHealth);
  store.rating = Math.min(5, _soR2(_soNum(store.rating, 0) + P.handoverRecoverRating));
  ho.status = '已交接';
  ho.doneDay = day;
  var note = ho.to + '正式接手' + (store.name || '这家店') + '了。';
  _soLog('handoverDone', store, note);
  _soFeed(note);
  _soEmit('handoverDone', store);
}
/* 日推进：到复业日的店自动完工开业，交接满 7 天的店稳下来。
 * 幂等靠状态翻转（施工中→已完工、交接中→已交接只办一次），
 * 同一天重复调用、跳天、读档后补跑都不会重复结算；_day 只记水位。 */
function storeOpsDayTick(day) {
  var d = (typeof day === 'number') ? Math.floor(day) : storeOpsDay();
  var st = storeOpsState();
  var done = { reno: [], handover: [], design: [] };
  var list = _soStoreList();
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s) continue;
    if (s.designProject && typeof s.designProject.reopenDay === 'number' && d >= s.designProject.reopenDay) {
      _soCompleteDesign(s, d);
      done.design.push(s.id);
    }
    if (s.reno && s.reno.status === '施工中' && typeof s.reno.reopenDay === 'number' && d >= s.reno.reopenDay) {
      _soCompleteReno(s, d);
      done.reno.push(s.id);
    }
    if (s.mgrHandover && s.mgrHandover.status === '交接中' &&
        typeof s.mgrHandover.endDay === 'number' && d > s.mgrHandover.endDay) {
      _soCompleteHandover(s, d);
      done.handover.push(s.id);
    }
  }
  var deep = null;
  try { deep = opsDeepTick(d); } catch (e) {}
  var legacy = null;
  try { legacy = legacyV248Tick(d); } catch (e) {}
  var annivDone = [];
  try { annivDone = _soAnnivTick(d); } catch (e) {}
  var banquetDone = [];
  try { banquetDone = _soBanquetTick(d); } catch (e) {}
  var nightDone = [];
  try { nightDone = _soNightTick(d); } catch (e) {}
  var thanksDone = [];
  try { thanksDone = _soThanksTick(d); } catch (e) {}
  var kinDone = [];
  try { kinDone = _soKinTick(d); } catch (e) {}
  var tasteDone = [];
  try { tasteDone = _soTasteTick(d); } catch (e) {}
  var rosterDone = [];
  try { rosterDone = _soRosterTick(d); } catch (e) {}
  if (d > st._day) st._day = d;
  return { ok: true, day: d, renoDone: done.reno, handoverDone: done.handover, designDone: done.design, deep: deep, legacy: legacy, annivDone: annivDone, banquetDone: banquetDone, nightDone: nightDone, thanksDone: thanksDone, kinDone: kinDone, tasteDone: tasteDone, rosterDone: rosterDone };
}


/* ================= 聚合门店证照抽查（v2.48） =================
 * 详细档案的门店一家三证进法务那边的证照日历；其余门店（开局
 * 60 家）没有逐家档案，老板派人按城市抽查：抽哪几家花多少钱，
 * 查出过期/缺证当场交罚款、送补办（补办加收五成，与详细门店
 * 同口径），补办到日子办结。抽查覆盖率与没查过的城市摆在明
 * 处提醒。抽查状态挂 GAME.state.storeops.aggLicense 随档走；
 * 没抽查过就不建、不扣钱，开局零变化；详细门店不在抽查名单
 * 里，两边不双计。 */
var SO_AGG_LICENSE_TYPES = {
  food:   { label: '食品经营许可证', fee: 2500, days: 7, termDays: 1825, fine: 5000 },
  fire:   { label: '消防年检',       fee: 1800, days: 5, termDays: 365,  fine: 3000 },
  health: { label: '员工健康证',     fee: 600,  days: 3, termDays: 365,  fine: 1000 },
};
function _soAggHash(str) {
  var h = 2166136261; str = String(str);
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
  return h >>> 0;
}
/* 聚合门店名单：有现成名单就用现成的（城市/店名照旧）；没有就
 * 按总数减详细档案、城市照详细门店轮着分，与平时经营的口径
 * 一致，id 固定 agg_1…，同城抽查每次对得上同一批店。 */
function _soAggStores() {
  try {
    var agg = GAME && GAME.state && GAME.state.sim2 && GAME.state.sim2.aggStores;
    if (Array.isArray(agg) && agg.length) {
      return agg.filter(function (a) { return a && a.id != null; }).map(function (a) {
        return { id: String(a.id), city: a.city || '广州', name: a.name || ('行无疆·' + (a.city || '') + '门店') };
      });
    }
  } catch (e) {}
  var detailed = _soStoreList();
  var total = 0;
  try { total = (GAME.state.stores && typeof GAME.state.stores.total === 'number') ? GAME.state.stores.total : detailed.length; } catch (e) { total = detailed.length; }
  var n = Math.max(0, total - detailed.length);
  var cities = ['广州', '上海', '北京', '深圳', '杭州', '成都'];
  var out = [];
  for (var i = 0; i < n; i++) {
    var tpl = detailed.length ? detailed[i % detailed.length] : null;
    var city = tpl ? (tpl.city || cities[i % cities.length]) : cities[i % cities.length];
    out.push({ id: 'agg_' + (i + 1), city: city, name: '行无疆·' + city + '第' + (i + 1) + '家店' });
  }
  return out;
}
function _soAggLicensePeek() {
  var st = _soPeekState();
  return (st && st.aggLicense && typeof st.aggLicense === 'object') ? st.aggLicense : null;
}
function _soAggLicenseState() {
  var st = storeOpsState();
  if (!st.aggLicense || typeof st.aggLicense !== 'object') {
    st.aggLicense = { seq: 0, _day: storeOpsDay(), checked: {}, rounds: [],
      totals: { inspectCost: 0, finePaid: 0, renewPaid: 0, checkedTimes: 0, issueCount: 0 } };
  }
  var al = st.aggLicense;
  if (typeof al.seq !== 'number') al.seq = 0;
  if (typeof al._day !== 'number') al._day = storeOpsDay();
  if (!al.checked || typeof al.checked !== 'object') al.checked = {};
  if (!Array.isArray(al.rounds)) al.rounds = [];
  if (!al.totals || typeof al.totals !== 'object') al.totals = {};
  ['inspectCost', 'finePaid', 'renewPaid', 'checkedTimes', 'issueCount'].forEach(function (k) {
    if (typeof al.totals[k] !== 'number') al.totals[k] = 0;
  });
  return al;
}
/* 一家聚合店某张证眼下的真样子：补办办结过的认新到期日；没查
 * 过的按这家店的底子定格——多数齐全，少数过期或缺证，拖得越
 * 久过期越多。查之前不摆出来，抽查到了才见分晓。 */
function _soAggCertTruth(aggStore, type, checkedEntry, day) {
  var t = SO_AGG_LICENSE_TYPES[type];
  var saved = checkedEntry && checkedEntry.certs ? checkedEntry.certs[type] : null;
  if (saved && typeof saved.expiryDay === 'number') {
    if (saved.status === '补办中') {
      return { type: type, label: t.label, status: '补办中', expiryDay: saved.expiryDay, dueDay: saved.dueDay };
    }
    return { type: type, label: t.label, status: saved.expiryDay < day ? '已过期' : '有效', expiryDay: saved.expiryDay };
  }
  var h = _soAggHash(aggStore.id + ':' + type);
  var roll = h % 100;
  if (roll < 7) return { type: type, label: t.label, status: '缺证', expiryDay: null };
  if (roll < 15) return { type: type, label: t.label, status: '已过期', expiryDay: 214 - (h % 180) };
  var span = type === 'food' ? 660 : type === 'fire' ? 330 : 320;
  var base = type === 'food' ? 45 : type === 'fire' ? 12 : 8;
  var expiryDay = 214 + base + (h % span);
  return { type: type, label: t.label, status: expiryDay < day ? '已过期' : '有效', expiryDay: expiryDay };
}
function aggLicenseView() {
  var day = storeOpsDay();
  var agg = _soAggStores();
  var al = _soAggLicensePeek();
  var checked = (al && al.checked) || {};
  var byCityMap = {}, cityOrder = [];
  agg.forEach(function (a) {
    if (!byCityMap[a.city]) {
      byCityMap[a.city] = { city: a.city, total: 0, checked: 0, openIssues: 0, lastDay: 0 };
      cityOrder.push(a.city);
    }
    var row = byCityMap[a.city];
    row.total++;
    var entry = checked[a.id];
    if (entry) {
      row.checked++;
      if (entry.day > row.lastDay) row.lastDay = entry.day;
      Object.keys(entry.certs || {}).forEach(function (type) {
        if (entry.certs[type] && entry.certs[type].status === '补办中') row.openIssues++;
      });
    }
  });
  var byCity = cityOrder.map(function (city) {
    var row = byCityMap[city];
    row.coveragePct = row.total ? Math.round(row.checked / row.total * 100) : 0;
    row.unchecked = row.total - row.checked;
    row.risk = row.openIssues ? '有证照在补办'
      : row.checked === 0 ? '还没抽查过，证照齐不齐心里没底'
      : row.coveragePct < 50 ? '抽查还没过半，没查到的店可能有过期证照'
      : row.coveragePct < 100 ? '还有店没查到'
      : '都抽查过了';
    return row;
  });
  var checkedCount = byCity.reduce(function (n, r) { return n + r.checked; }, 0);
  var openIssues = byCity.reduce(function (n, r) { return n + r.openIssues; }, 0);
  var coveragePct = agg.length ? Math.round(checkedCount / agg.length * 100) : 0;
  var lines = [];
  if (!agg.length) lines.push('眼下没有需要抽查的门店，详细档案的门店证照在法务那边的日历里盯着。');
  else {
    lines.push('详细档案之外的 ' + agg.length + ' 家门店没有逐家证照档案，靠派人按城市抽查。已经抽查过 ' + checkedCount
      + ' 家，覆盖 ' + coveragePct + '%。');
    var neverCities = byCity.filter(function (r) { return r.checked === 0; }).map(function (r) { return r.city; });
    if (neverCities.length) lines.push(neverCities.join('、') + '的店还没抽查过，证照齐不齐心里没底，先派人去看看。');
    if (openIssues) lines.push('有 ' + openIssues + ' 张证照查出问题正在补办，办结了会在这里销掉。');
    if (al && al.totals && (al.totals.finePaid || al.totals.renewPaid)) {
      lines.push('抽查以来交罚款 ' + _soMoney(al.totals.finePaid) + '、补办花了 ' + _soMoney(al.totals.renewPaid) + '。');
    }
  }
  return {
    day: day, totalAgg: agg.length, detailedCount: _soStoreList().length,
    checkedCount: checkedCount, coveragePct: coveragePct, openIssues: openIssues,
    byCity: byCity, rounds: al ? al.rounds.slice(-8) : [],
    totals: al ? Object.assign({}, al.totals) : { inspectCost: 0, finePaid: 0, renewPaid: 0, checkedTimes: 0, issueCount: 0 },
    lines: lines,
  };
}
/* 派人抽查一个城市的若干家：先把这趟的账全算清（派人钱 + 查
 * 出问题的罚款与补办钱），现金够才出发；不够整趟不去、一分
 * 不动。先查没查过的，再查最久没查的。 */
function aggLicenseInspect(city, count, opts) {
  opts = opts || {};
  var P = STOREOPS_PARAMS;
  var day = storeOpsDay();
  var agg = _soAggStores().filter(function (a) { return a.city === city; });
  if (!agg.length) return { ok: false, reason: city + '没有需要抽查的门店，详细档案的门店证照在法务那边的日历里盯着。' };
  var want = (typeof count === 'number' && count > 0) ? Math.round(count) : P.aggLicenseDefaultCount;
  want = Math.max(1, Math.min(agg.length, want));
  var peek = _soAggLicensePeek();
  var checkedPeek = (peek && peek.checked) || {};
  var picked = agg.slice().sort(function (a, b) {
    var da = checkedPeek[a.id] ? checkedPeek[a.id].day : -1;
    var db = checkedPeek[b.id] ? checkedPeek[b.id].day : -1;
    return da - db || String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
  }).slice(0, want);
  var inspectCost = P.aggLicenseInspectBase + P.aggLicenseInspectPerStore * picked.length;
  var findings = picked.map(function (a) {
    var entry = checkedPeek[a.id] || null;
    var certs = Object.keys(SO_AGG_LICENSE_TYPES).map(function (type) {
      return _soAggCertTruth(a, type, entry, day);
    });
    var issues = certs.filter(function (c) { return c.status === '已过期' || c.status === '缺证'; }).map(function (c) {
      var t = SO_AGG_LICENSE_TYPES[c.type];
      return { type: c.type, label: c.label, status: c.status, expiryDay: c.expiryDay,
        fine: t.fine, renewFee: Math.round(t.fee * (1 + P.aggLicenseLateRate)), dueDay: day + t.days };
    });
    return { store: a, certs: certs, issues: issues };
  });
  var fineTotal = 0, renewTotal = 0;
  findings.forEach(function (f) { f.issues.forEach(function (x) { fineTotal += x.fine; renewTotal += x.renewFee; }); });
  var totalCost = inspectCost + fineTotal + renewTotal;
  if (_soCash() < totalCost) {
    return { ok: false, reason: '派人抽查' + city + ' ' + picked.length + ' 家要花 ' + _soMoney(inspectCost)
      + (fineTotal ? '，查出的问题罚款 ' + _soMoney(fineTotal) + '、补办 ' + _soMoney(renewTotal) : '')
      + '，一共 ' + _soMoney(totalCost) + '，账上现金只有 ' + _soMoney(_soCash()) + '。先凑齐钱，这趟还没出发，也没扣钱。',
      cost: totalCost, inspectCost: inspectCost, fineTotal: fineTotal, renewTotal: renewTotal };
  }
  var spend = function (amount, why) {
    if (amount <= 0) return true;
    try { return GAME.mut.money.spend(amount, why) !== false; } catch (e) { return false; }
  };
  if (!spend(inspectCost, '派人抽查' + city + '门店证照')) {
    return { ok: false, reason: '账上现金不够派人抽查，这趟没出发，也没扣钱。', cost: totalCost };
  }
  if (!spend(fineTotal, city + '门店证照过期罚款')) {
    return { ok: false, reason: '罚款没交出去，抽查先停一停。', cost: totalCost };
  }
  if (!spend(renewTotal, city + '门店证照补办')) {
    return { ok: false, reason: '补办的钱没付出去，抽查先停一停。', cost: totalCost };
  }
  var al = _soAggLicenseState();
  al.seq++;
  var issueCount = 0;
  var rows = findings.map(function (f) {
    var entry = al.checked[f.store.id] || { certs: {} };
    if (!entry.certs) entry.certs = {};
    f.certs.forEach(function (c) {
      var issue = null;
      f.issues.forEach(function (x) { if (x.type === c.type) issue = x; });
      if (issue) {
        issueCount++;
        entry.certs[c.type] = { status: '补办中', expiryDay: c.expiryDay, dueDay: issue.dueDay,
          finePaid: issue.fine, renewFee: issue.renewFee, foundDay: day };
      } else if (c.status === '有效') {
        entry.certs[c.type] = { status: '有效', expiryDay: c.expiryDay, dueDay: null };
      }
    });
    entry.day = day;
    entry.city = f.store.city;
    entry.name = f.store.name;
    entry.issueCount = f.issues.length;
    al.checked[f.store.id] = entry;
    return { storeId: f.store.id, name: f.store.name, city: f.store.city,
      issues: f.issues, ok: f.issues.length === 0 };
  });
  al.totals.inspectCost += inspectCost;
  al.totals.finePaid += fineTotal;
  al.totals.renewPaid += renewTotal;
  al.totals.checkedTimes += picked.length;
  al.totals.issueCount += issueCount;
  var round = { id: 'agglic-' + al.seq, day: day, city: city, count: picked.length,
    inspectCost: inspectCost, fineTotal: fineTotal, renewTotal: renewTotal, issueCount: issueCount };
  al.rounds.push(round);
  if (al.rounds.length > 60) al.rounds.splice(0, al.rounds.length - 60);
  _soLog('aggLicenseInspect', null, '抽查' + city + ' ' + picked.length + ' 家门店证照，花 ' + _soMoney(inspectCost)
    + (issueCount ? '，查出 ' + issueCount + ' 张过期/缺证，罚款 ' + _soMoney(fineTotal) + '、补办 ' + _soMoney(renewTotal) : '，证照都齐全'));
  var view = aggLicenseView();
  _soFeed('派人抽查了' + city + ' ' + picked.length + ' 家门店的证照，'
    + (issueCount ? '查出 ' + issueCount + ' 张过期或缺证，罚款 ' + _soMoney(fineTotal) + ' 已交、补办 ' + _soMoney(renewTotal) + ' 已送，办结了销掉。'
      : '证照都齐全。')
    + '抽查覆盖 ' + view.coveragePct + '%。');
  _soEmit('aggLicenseInspect', null);
  return { ok: true, city: city, count: picked.length, rows: rows, issueCount: issueCount,
    inspectCost: inspectCost, fineTotal: fineTotal, renewTotal: renewTotal, totalCost: totalCost,
    coveragePct: view.coveragePct, checkedCount: view.checkedCount, totalAgg: view.totalAgg, round: round };
}
/* 日界结算：补办到日子办结、换上新到期日。幂等——状态翻转只
 * 办一次，同日重复调、跳天补跑都不会重复办。没抽查过不建状态。 */
function legacyV248Tick(day) {
  var d = (typeof day === 'number') ? Math.floor(day) : storeOpsDay();
  var al = _soAggLicensePeek();
  if (!al) return { ok: true, day: d, fixed: [] };
  var fixed = [];
  Object.keys(al.checked || {}).forEach(function (storeId) {
    var entry = al.checked[storeId];
    Object.keys((entry && entry.certs) || {}).forEach(function (type) {
      var cert = entry.certs[type];
      if (!cert || cert.status !== '补办中' || typeof cert.dueDay !== 'number' || cert.dueDay > d) return;
      var t = SO_AGG_LICENSE_TYPES[type];
      cert.status = '有效';
      cert.expiryDay = Math.max(cert.expiryDay || 0, d) + t.termDays;
      cert.doneDay = d;
      cert.dueDay = null;
      fixed.push({ storeId: storeId, name: entry.name || storeId, type: type, label: t.label, expiryDay: cert.expiryDay });
    });
  });
  if (fixed.length) {
    _soLog('aggLicenseFixed', null, fixed.map(function (x) { return x.name + '的' + x.label; }).join('、') + '补办办结，证照齐全了');
    _soFeed(fixed.map(function (x) { return x.name + '的' + x.label; }).join('、') + '补办办结，证照齐全了。');
    _soEmit('aggLicenseFixed', null);
  }
  if (d > (al._day || 0)) al._day = d;
  return { ok: true, day: d, fixed: fixed };
}
function _soAggLicenseHTML() {
  var view = aggLicenseView();
  if (!view.totalAgg) return '';
  var P = STOREOPS_PARAMS;
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">其他门店的证照抽查</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">' + view.lines.map(_soEsc).join('<br>') + '</div>';
  html += view.byCity.map(function (r) {
    var n = Math.min(P.aggLicenseDefaultCount, r.total);
    var cost = P.aggLicenseInspectBase + P.aggLicenseInspectPerStore * n;
    return '<div style="margin-top:6px;font-size:12.5px;line-height:1.8">' + _soEsc(r.city) + ' ' + r.total
      + ' 家，已抽查 ' + r.checked + ' 家（覆盖 ' + r.coveragePct + '%）'
      + (r.lastDay ? '，上次抽查' + _soDate(r.lastDay) : '')
      + '。' + _soEsc(r.risk) + '。</div>'
      + '<div style="margin-top:4px"><button class="actBtn" data-so-agg-city="' + _soEsc(r.city)
      + '" data-so-agg-count="' + n + '" style="min-height:44px">派人抽查' + _soEsc(r.city) + ' ' + n
      + ' 家 · 派人花 ' + _soMoney(cost) + '，查出问题罚款补办另算</button></div>';
  }).join('');
  return html;
}

/* ================= 单店详情卡：装修 + 设计店面 + 换店长 ================= */
var _storeOpsMsg = null; // {storeId, ok, text}：办完重画后回话不丢
/* 设计选择的一句话样子（界面与确认框共用，只说店里的事）。 */
function _soDesignSummary(design) {
  var P = STOREOPS_PARAMS, d = _soDesignClean(design), lay = d.layout;
  return '「' + P.designPositions[d.position].name + '」· ' + P.designStyles[d.style].name +
    ' · 堂食 ' + lay.dine + '%、厨房 ' + lay.kitchen + '%、包间 ' + lay.room + '%、外卖档口 ' + lay.take + '%' +
    ' · ' + P.designFurniture[d.furniture].name + ' · ' + P.designKitchenGear[d.kitchenGear].name +
    ' · ' + P.designFlows[d.flow].name;
}
function _soDesignPctText(f) {
  var pct = Math.round((f - 1) * 100);
  if (pct > 0) return '约多 ' + pct + '%';
  if (pct < 0) return '约少 ' + (-pct) + '%';
  return '和现在差不多';
}
function _soDesignOptions(table, cur) {
  return Object.keys(table).map(function (k) {
    return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' +
      _soEsc(table[k].name) + (table[k].desc ? ' · ' + _soEsc(table[k].desc) : '') + '</option>';
  }).join('');
}
/* 设计店面一节：定位/风格/配比/家具/设备/动线/施工方式，报价随选择变。 */
function _soDesignHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">设计这家店</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (store.designProject) {
    var proj = store.designProject;
    var left = Math.max(0, proj.reopenDay - day);
    html += '<b>正按新样子施工 · 还剩 ' + left + ' 天</b>，' + _soDate(proj.reopenDay) + '完工。' +
      (proj.mode === 'half' ? '半边店面围着施工，照常开门，来客少一截。' : '关门停业，客人进不来。') +
      '<br>新样子：' + _soEsc(_soDesignSummary(proj.design)) + '。这次花了 ' + _soMoney(proj.cost || 0) + '。';
    html += '</div><div style="margin-top:8px"><button id="sdDesignBtn" class="actBtn" disabled ' +
      'style="min-height:44px;opacity:.6">施工中 · 还剩 ' + left + ' 天</button></div>';
    return html;
  }
  var cur = store.design ? _soDesignClean(store.design) : null;
  if (cur) {
    html += '现在的样子：' + _soEsc(_soDesignSummary(cur)) +
      (cur.doneDay ? '（' + _soDate(cur.doneDay) + '完工）' : '') + '。想换个样子，重新选一遍再开工。<br>';
  } else {
    html += '这家店还没专门设计过。定个定位、摆个样子，客人是谁、每桌花多少，都会跟着变。<br>';
  }
  var sel = cur || P.designDefault;
  var plan = storeDesignPlan(store, sel);
  var lay = sel.layout;
  function row(label, inner) {
    return '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<span style="min-width:64px">' + label + '</span>' + inner + '</div>';
  }
  function pick(id, table, val) {
    return '<select id="' + id + '" style="min-height:44px;max-width:100%">' + _soDesignOptions(table, val) + '</select>';
  }
  function pct(id, label, val, range) {
    return '<label>' + label + ' <input id="' + id + '" type="number" min="' + range[0] + '" max="' + range[1] +
      '" step="1" value="' + val + '" style="width:58px;min-height:44px">%</label>';
  }
  html += row('定位', pick('sdDesignPosition', P.designPositions, sel.position));
  html += row('装修风格', pick('sdDesignStyle', P.designStyles, sel.style));
  html += row('店面配比', pct('sdDesignDine', '堂食', lay.dine, P.designLayoutRange.dine) +
    pct('sdDesignKitchen', '厨房', lay.kitchen, P.designLayoutRange.kitchen) +
    pct('sdDesignRoom', '包间', lay.room, P.designLayoutRange.room) +
    pct('sdDesignTake', '外卖档口', lay.take, P.designLayoutRange.take) +
    '<span>四处加起来正好 100%</span>');
  html += row('家具摆放', pick('sdDesignFurniture', P.designFurniture, sel.furniture));
  html += row('厨房设备', pick('sdDesignGear', P.designKitchenGear, sel.kitchenGear));
  html += row('员工动线', pick('sdDesignFlow', P.designFlows, sel.flow));
  html += row('施工方式', '<select id="sdDesignMode" style="min-height:44px;max-width:100%">' +
    '<option value="full">关门停业施工 · 快</option>' +
    '<option value="half">半停业施工 · 照常开门、工期长些</option></select>');
  html += '</div>';
  html += '<div id="sdDesignQuote" style="margin-top:8px;font-size:12.5px;line-height:1.8">' +
    _soEsc(_soDesignQuoteText(store, plan)) + '</div>';
  html += '<div style="margin-top:8px"><button id="sdDesignBtn" class="actBtn" style="min-height:44px">' +
    '按这个样子开工 · ' + _soMoney(plan.cost) + ' · 施工 ' + plan.days + ' 天</button></div>';
  return html;
}
function _soDesignQuoteText(store, plan) {
  if (!plan.ok && plan.cooldownLeft > 0) return plan.reason;
  var ticketNow = 33;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.AVG_TICKET > 0) ticketNow = SIM.AVG_TICKET; } catch (e) {}
  var text = '完工后 ' + plan.seatsAfter + ' 个座位（现在 ' + plan.seatsBefore + ' 个），来客' +
    _soDesignPctText(plan.traffic) + '，每桌花费' + _soDesignPctText(plan.ticket) +
    '（寻常一桌约 ' + _soMoney(ticketNow) + '，新样子约 ' + _soMoney(Math.round(ticketNow * plan.ticket)) + '）' +
    (plan.mealMin ? '，桌椅这样摆，一桌大概坐 ' + plan.mealMin + ' 分钟' : '') + '。' +
    (plan.mode === 'half' ? '半停业施工 ' + plan.days + ' 天，期间照常开门、来客少一截。'
      : '关门施工 ' + plan.days + ' 天，期间没有进账。') +
    _soDate(plan.reopenDay) + '完工重新开业。';
  if (!plan.ok) text += plan.reason;
  return text;
}
/* ================= v2.79 门店店庆日 =================
 * 老板在单店详情里给一家店办店庆：简单办/热闹办两档，花费按座位
 * 数算、真扣现金（GAME.mut.money.spend），热闹 3 天来客多一截
 * （只乘 storeOpsTrafficFactor 一处、封顶 +8%）。因果双向咬合：
 * 办着的日子店里人忙，在岗店员满意度按天小幅承压（emp3 个体分，
 * 与巡店/排班看到的是同一个数，忙完靠日常漂移缓回来，满意度
 * 跌多了招呼慢、来客那条链自己会说话）；办完按这几天真实营收
 * 比开办前涨了多少给口碑回馈（custAddImpulse 封顶 +2 分），
 * 生意没起来就不硬涨，来客与口碑不重复记同一笔。
 * 状态挂 GAME.state.storeops.anniv（懒种子）：没办过就没有这个
 * 字段，预检/看详情/算来客都不替它建档，开局数字逐位不变；
 * 旧档缺字段自愈，坏记录洗掉，记录有界。90 天冷却 + 全公司
 * 同时至多 3 家，防连办刷来客、防全店齐开叠爆。 */
function _soAnnivPeek() {
  var st = _soPeekState();
  return (st && st.anniv && typeof st.anniv === 'object') ? st.anniv : null;
}
function _soAnnivRecOk(rec) {
  return !!(_soIsObj(rec) && rec.storeId != null && _soAnnivTier(rec.tier) &&
    typeof rec.startDay === 'number' && isFinite(rec.startDay) &&
    typeof rec.endDay === 'number' && isFinite(rec.endDay) && rec.endDay >= rec.startDay);
}
/* 未结算的店庆记录（装修/设计预检互斥用，只读不建档） */
function _soAnnivPendingOf(storeId) {
  var a = _soAnnivPeek();
  if (!a || !_soIsObj(a.active)) return null;
  var rec = a.active[String(storeId)];
  return (_soAnnivRecOk(rec) && rec.startDay <= storeOpsDay()) ? rec : null; /* v2.85 B3 未来在途不拦装修 */
}
/* 洗净店庆状态（会写回）：坏记录丢弃、数值钳制、历史有界；
 * prune=true（读档恢复时）再把不在当前门店表里的记录清掉防串档。 */
function _soAnnivClean(prune) {
  var P = STOREOPS_PARAMS;
  var st = storeOpsState();
  if (!_soIsObj(st.anniv)) {
    st.anniv = { seq: 0, active: {}, lastStart: {}, history: [] };
  }
  var a = st.anniv;
  a.seq = _soSeqClean(a.seq);
  if (!a.active || typeof a.active !== 'object' || Array.isArray(a.active)) a.active = {};
  if (!a.lastStart || typeof a.lastStart !== 'object' || Array.isArray(a.lastStart)) a.lastStart = {};
  if (!Array.isArray(a.history)) a.history = [];
  var known = _soKnownStores(prune);
  a.active = _soBoundKeys(a.active, known);
  a.lastStart = _soBoundKeys(a.lastStart, known);
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    if (!_soAnnivRecOk(rec) || String(rec.storeId) !== String(k) || (known && !known[k]) ||
        rec.startDay < 0 || rec.startDay > storeOpsDay()) { /* v2.85 B3 开始日在将来是串档 */
      delete a.active[k]; return;
    }
    var t = P.annivTiers[rec.tier];
    /* 时长与花费按档位/座位复算：改坏的 endDay 不能热闹十年、
     * 改坏的 cost 不能冒充真花过（v2.81 A6） */
    rec.startDay = Math.floor(rec.startDay);
    rec.endDay = rec.startDay + t.days - 1;
    rec.traffic = _soClamp(_soNum(rec.traffic, t.traffic), 1, P.annivTrafficCap);
    var store = _soStoreById(rec.storeId);
    rec.cost = store ? _soAnnivCost(store, rec.tier)
      : _soClamp(Math.max(0, _soNum(rec.cost, 0)), 0,
          Math.ceil((t.base + P.designSeatsMax * t.perSeat) / P.annivCostRound) * P.annivCostRound);
    rec.baselineRev = _soClamp(Math.max(0, _soNum(rec.baselineRev, 0)), 0, 1e9);
    rec.revDays = _soClamp(Math.floor(_soNum(rec.revDays, 0)), 0,
      Math.min(t.days, Math.max(0, storeOpsDay() - rec.startDay)));
    rec.revSum = rec.revDays > 0
      ? _soClamp(Math.max(0, _soNum(rec.revSum, 0)), 0,
          rec.revDays * (rec.baselineRev * 3 + 100000))
      : 0;
    if (typeof rec.lastRevDay !== 'number' || !isFinite(rec.lastRevDay)) {
      rec.lastRevDay = rec.startDay + rec.revDays;
    }
    rec.lastRevDay = _soClamp(Math.floor(rec.lastRevDay), rec.startDay, rec.endDay + 1);
    if (typeof rec.satThrough !== 'number' || !isFinite(rec.satThrough)) rec.satThrough = rec.startDay - 1;
    rec.satThrough = _soClamp(Math.floor(rec.satThrough), rec.startDay - 1, rec.endDay);
    a.active[k] = _soPickRec(rec, ['id', 'storeId', 'tier', 'status', 'startDay', 'endDay', 'cost', 'traffic', 'baselineRev', 'revSum', 'revDays', 'lastRevDay', 'satThrough']);
  });
  /* 同时在办的店数有界：残缺档塞再多也只留开办最早的几家 */
  _soTrimActive(a.active, P.annivMaxConcurrent, 'startDay', 'endDay');
  Object.keys(a.lastStart).forEach(function (k) {
    if (typeof a.lastStart[k] !== 'number' || !isFinite(a.lastStart[k]) || (known && !known[k]) ||
        a.lastStart[k] < 0 || a.lastStart[k] > storeOpsDay()) {
      delete a.lastStart[k]; /* v2.85 B3 冷却起点在将来是串档，不等 9.99 亿天 */
    } else a.lastStart[k] = Math.floor(a.lastStart[k]);
  });
  var lk = Object.keys(a.lastStart);
  if (lk.length > 200) {
    lk.sort(function (x, y) { return a.lastStart[x] - a.lastStart[y]; });
    lk.slice(0, lk.length - 200).forEach(function (k) { delete a.lastStart[k]; });
  }
  a.history = _soCleanHistory(a.history, P.annivHistoryCap);
  return a;
}
function _soAnnivState() { return _soAnnivClean(false); }
/* 在岗店员名单（emp3 个体满意度那一份）：读不到就返回空，不编人。 */
function _soAnnivCrew(storeId) {
  try {
    var emp3 = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.sim2)
      ? GAME.state.sim2.emp3 : null;
    var crew = (emp3 && emp3.staff && Array.isArray(emp3.staff[storeId])) ? emp3.staff[storeId] : null;
    if (!crew) return [];
    return crew.filter(function (e) {
      return e && typeof e.satisfaction === 'number' && isFinite(e.satisfaction);
    });
  } catch (e) { return []; }
}
/* 店庆这几天忙，店员满意度承压：同一口径（5–98 分）真扣到人头上。 */
function _soAnnivApplySat(storeId, drop) {
  if (!(drop > 0)) return 0;
  var P = STOREOPS_PARAMS, crew = _soAnnivCrew(storeId);
  crew.forEach(function (e) {
    e.satisfaction = _soClamp(Math.round((e.satisfaction - drop) * 10) / 10, P.annivSatMin, P.annivSatMax);
  });
  return crew.length;
}
function _soAnnivCost(store, tier) {
  var P = STOREOPS_PARAMS;
  if (!_soAnnivTier(tier)) return 0;
  var t = P.annivTiers[tier];
  return Math.ceil((t.base + _soSeatsCapped(store) * t.perSeat) / P.annivCostRound) * P.annivCostRound;
}
/* 眼下正办着店庆的店数（只读，不建档）：过期的记录不占名额。 */
function _soAnnivActiveCount(day) {
  var a = _soAnnivPeek();
  if (!a || !a.active || typeof a.active !== 'object') return 0;
  var n = 0;
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    if (_soAnnivRecOk(rec) && day >= rec.startDay && day <= rec.endDay) n++;
  });
  return n;
}
function _soAnnivActiveOf(storeId, day) {
  var a = _soAnnivPeek();
  if (!a || !a.active || typeof a.active !== 'object') return null;
  var rec = a.active[String(storeId)];
  return (_soAnnivRecOk(rec) && day >= rec.startDay && day <= rec.endDay) ? rec : null;
}
/* 店庆来客系数：只供 storeOpsTrafficFactor 乘入这一处，封顶 +8%；
 * 没办店庆/不在热闹日子里恒 1（只读，不建档）。 */
function _soAnnivTrafficFactor(store, day) {
  if (!store) return 1;
  if (_soStatus(store) !== '营业中') return 1; /* 店没开门热闹也用不上（v2.89 A3） */
  var rec = _soAnnivActiveOf(store.id, day);
  if (!rec) return 1;
  return _soClamp(_soNum(rec.traffic, STOREOPS_PARAMS.annivTiers[rec.tier].traffic),
    1, STOREOPS_PARAMS.annivTrafficCap);
}
/* 店庆预检（纯读，不动钱不动店不建档）：花费/热闹几天/预计来客/
 * 员工要忙到什么程度一次算清，界面与真办理共用同一份 plan。 */
function storeAnnivPlan(storeOrId, tier) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  var day = storeOpsDay();
  var t = _soAnnivTier(tier) ? P.annivTiers[tier] : null;
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day, tier: tier || '' };
  if (!t) {
    return { ok: false, reason: '先定个办法：简单办还是热闹办。', day: day,
      storeId: store.id, storeName: store.name || '', tier: tier || '' };
  }
  var cost = _soAnnivCost(store, tier);
  var a = _soAnnivPeek();
  var lastStart = (a && a.lastStart && typeof a.lastStart[String(store.id)] === 'number' &&
      isFinite(a.lastStart[String(store.id)]) && a.lastStart[String(store.id)] <= day)
    ? a.lastStart[String(store.id)] : null; /* v2.85 B3 未来冷却起点不认 */
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    tier: tier, tierName: t.name, tierDesc: t.desc, cost: cost, days: t.days,
    startDay: day, endDay: day + t.days - 1,
    traffic: t.traffic, trafficPct: Math.round((t.traffic - 1) * 100),
    satDropPerDay: t.satDropPerDay, satDropTotal: Math.round(t.satDropPerDay * t.days * 10) / 10,
    crewCount: _soAnnivCrew(store.id).length,
    cash: _soCash(), cashAfter: _soCash() - cost,
    lastStartDay: lastStart, cooldownLeft: 0,
    activeCount: _soAnnivActiveCount(day), maxConcurrent: P.annivMaxConcurrent,
    active: _soAnnivActiveOf(store.id, day),
  };
  if (plan.active) {
    plan.ok = false;
    plan.reason = '这家店正办着店庆（' + P.annivTiers[plan.active.tier].name + '），' +
      _soDate(plan.active.endDay) + '热闹完，先把这一场办好。';
    return plan;
  }
  var banquetClash = _soBanquetClashDay(store.id, day, plan.endDay);
  if (banquetClash != null) {
    plan.ok = false;
    plan.reason = '这家店' + _soDate(banquetClash) + '订了团餐包场，座位都留给团餐客人了，' +
      '店庆和团餐撞在一起两头都招呼不好，等这单办完再办店庆。';
    return plan;
  }
  /* 晚档互斥双向（v2.85 A5）：开着晚档再办店庆，来客两头叠
   * 乘、店里人两头熬，与开晚档时查店庆同一口径拦下。 */
  var nightClash = _soNightPendingOf(store.id);
  if (nightClash && nightClash.endDay >= day && nightClash.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正开着晚档到' + _soDate(nightClash.endDay) + '，店里人夜里已经够熬了，' +
      '店庆和晚档叠在一起两头都招呼不好，等晚档收档再办店庆。';
    return plan;
  }
  var thanksClash = _soThanksPendingOf(store.id);
  if (thanksClash && thanksClash.endDay >= day && thanksClash.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着老客答谢周到' + _soDate(thanksClash.endDay) + '，老客人正往店里来，' +
      '店庆和答谢周叠在一起两头都招呼不好，等答谢周办完再办店庆。';
    return plan;
  }
  var kinClash = _soKinPendingOf(store.id);
  if (kinClash && kinClash.endDay >= day && kinClash.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店刚办完员工家属日，大家心气正热着到' + _soDate(kinClash.endDay) + '，' +
      '店庆和家属日叠在一起店里人转不开身，等这一周过完再办店庆。';
    return plan;
  }
  var tasteClash = _soTastePendingOf(store.id);
  if (tasteClash && tasteClash.endDay >= day && tasteClash.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着社区试吃日到' + _soDate(tasteClash.endDay) + '，街坊邻居正往店里来，' +
      '店庆和试吃日叠在一起两头都招呼不好，等试吃办完再办店庆。';
    return plan;
  }
  if (_soRenoing(store) || store.designProject) {
    plan.ok = false;
    plan.reason = '这家店正施工，门口围着，办店庆客人也进不来，等重新开业稳下来再办。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再办店庆。';
    return plan;
  }
  if (lastStart != null && day - lastStart < P.annivCooldownDays) {
    plan.cooldownLeft = P.annivCooldownDays - (day - lastStart);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(lastStart) + '刚办过店庆，熟客的热闹劲还没散，再过 ' +
      plan.cooldownLeft + ' 天（满 ' + P.annivCooldownDays + ' 天）再办下一场。';
    return plan;
  }
  if (plan.activeCount >= P.annivMaxConcurrent) {
    plan.ok = false;
    plan.reason = '眼下已有 ' + plan.activeCount + ' 家店在办店庆，人手和场面都铺不开；' +
      '全公司同时至多办 ' + P.annivMaxConcurrent + ' 家，等一家热闹完再轮这家。';
    return plan;
  }
  if (plan.cash < cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，' + t.name + '要 ' + _soMoney(cost) +
      '，还差 ' + _soMoney(cost - plan.cash) + '，等现金宽裕些再办。';
    return plan;
  }
  return plan;
}
/* 开办：预检通过才真扣现金、挂上热闹日子；扣钱失败整笔拒绝、
 * 什么都不改（连店庆状态都不建）。重复点在预检就被拦下。 */
function storeAnnivStart(storeOrId, tier) {
  var plan = storeAnnivPlan(storeOrId, tier);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  if (!_soStartEnter('anniv', plan.storeId)) { /* 扣钱事件里重入不双扣（v2.89 A5） */
    return { ok: false, reason: '刚才那一下已经在办了，先等它办完，不重复收费。', plan: plan };
  }
  var store = _soResolveStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '店庆日（' + plan.tierName + '）');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    _soStartLeave('anniv', plan.storeId);
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，' + plan.tierName +
      '要 ' + _soMoney(plan.cost) + '，没能办成。', plan: plan };
  }
  var a = _soAnnivState();
  a.seq++;
  var rec = {
    id: a.seq, storeId: store.id, tier: plan.tier, status: '办着',
    startDay: plan.startDay, endDay: plan.endDay, cost: plan.cost,
    traffic: plan.traffic, baselineRev: Math.max(0, _soNum(store.revenue, 0)),
    revSum: 0, revDays: 0, lastRevDay: plan.startDay, satThrough: plan.startDay - 1,
  };
  _soSetKey(a.active, String(store.id), rec);
  _soSetKey(a.lastStart, String(store.id), plan.startDay);
  _soStartLeave('anniv', plan.storeId); /* 记录挂上，预检接管防重复 */
  /* 开办当天店里人就忙起来了：满意度先承压一天，余下日子日推进补 */
  _soAnnivApplySat(store.id, plan.satDropPerDay);
  rec.satThrough = plan.startDay;
  var note = (store.name || '门店') + '办起店庆了（' + plan.tierName + '：' + plan.tierDesc + '），花了 ' +
    _soMoney(plan.cost) + '，热闹 ' + plan.days + ' 天到' + _soDate(plan.endDay) +
    '，这几天来客预计多约 ' + plan.trafficPct + '%，店里人也忙一些。';
  _soLog('annivStart', store, note);
  _soFeed(note);
  _soEmit('annivStart', store);
  return { ok: true, plan: plan, anniv: rec, note: note };
}
/* 日推进结算店庆：忙碌日满意度按天承压（跳天补齐、封顶总天数）、
 * 真实营收按天记一笔，热闹完按营收涨幅给口碑回馈后收场。
 * 状态翻转保证只结算一次，重复 tick/读档补跑不重复扣分不重复涨口碑。 */
function _soAnnivTick(day) {
  var P = STOREOPS_PARAMS;
  var done = [];
  if (!_soAnnivPeek()) return done;
  var a = _soAnnivState();
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    var t = P.annivTiers[rec.tier];
    if (day < rec.startDay) return;
    var store = _soStoreById(rec.storeId);
    var open = !!(store && _soStatus(store) === '营业中');
    /* 忙碌承压：补齐 satThrough 之后、到今天或收场日为止的日子；
     * 店没在营业的日子不扣，日子照常走过不补扣（v2.89 A3，
     * 与答谢周/家属日/试吃日/晚档同一口径） */
    var satTo = Math.min(day, rec.endDay);
    if (satTo > rec.satThrough) {
      if (open) _soAnnivApplySat(rec.storeId, t.satDropPerDay * (satTo - rec.satThrough));
      rec.satThrough = satTo;
    }
    /* 真实营收：热闹日子里每天记一笔（至多记满天数）。跳天一次
     * 补齐缺的采样天数，revDays 与逐日一致，不因快进少采（v2.81 B7）；
     * 停业日子不采旧营收冒充热闹生意。 */
    var targetRevDays = _soClamp(day - rec.startDay, 0, t.days);
    var revThrough = _soClamp(Math.floor(_soNum(rec.lastRevDay, rec.startDay)) - rec.startDay, 0, t.days);
    if (store && targetRevDays > revThrough) {
      if (open) {
        rec.revSum += Math.max(0, _soNum(store.revenue, 0)) * (targetRevDays - revThrough);
        rec.revDays += targetRevDays - revThrough;
      }
      rec.lastRevDay = rec.startDay + targetRevDays;
    }
    if (day <= rec.endDay) return;
    /* 收场：先翻状态摘下在办记录，再给口碑，防重复结算。
     * 办完日固定为热闹完次日，跳天不落快进终点（v2.81 B7） */
    delete a.active[k];
    var doneDay = rec.endDay + 1;
    var avgRev = rec.revDays > 0 ? rec.revSum / rec.revDays : 0;
    var uplift = (rec.baselineRev > 0 && rec.revDays > 0) ? (avgRev / rec.baselineRev - 1) : 0;
    var repDelta = open
      ? Math.round(_soClamp(uplift * P.annivRepPerUplift, 0, P.annivRepCap) * 100) / 100
      : 0; /* 收场时店没开着，热闹没办成，口碑不硬涨（v2.89 A3） */
    var hist = {
      id: rec.id, storeId: rec.storeId, tier: rec.tier, status: '已办完',
      startDay: rec.startDay, endDay: rec.endDay, doneDay: doneDay, cost: rec.cost,
      baselineRev: rec.baselineRev, avgRev: Math.round(avgRev), revDays: rec.revDays,
      repDelta: repDelta,
    };
    a.history.push(hist);
    if (a.history.length > P.annivHistoryCap) a.history.splice(0, a.history.length - P.annivHistoryCap); /* v2.81 超长一次截断，不逐条 shift */
    if (repDelta > 0) {
      try {
        if (typeof custAddImpulse === 'function') custAddImpulse(rec.storeId, null, repDelta, null, 'anniv');
        else if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers &&
                 typeof GAME.mut.customers.addImpulse === 'function') {
          GAME.mut.customers.addImpulse(rec.storeId, null, repDelta, null, 'anniv');
        }
      } catch (e) {}
    }
    var name = (store && store.name) || '门店';
    var note = name + '的店庆热闹完了（' + t.name + '，花了 ' + _soMoney(rec.cost) + '）。' +
      (!open
        ? '这几天店里没怎么开门，热闹没办成，照常经营；先把店恢复营业稳下来，再办店庆。'
        : repDelta > 0
          ? '这几天生意比办之前旺，客人记着这份热闹，往后口碑好一点；店里人忙了几天，慢慢缓回来。'
          : '这几天生意没比平常旺多少，热闹过后照常经营；店里人忙了几天，慢慢缓回来。');
    _soLog('annivDone', store || { id: rec.storeId, name: name }, note, doneDay);
    _soFeed(note);
    _soEmit('annivDone', store || { id: rec.storeId });
    done.push(rec.storeId);
  });
  return done;
}
/* 单店详情里的店庆一节：办着/冷却/可办三种样子，价钱与预计好处摆明处。 */
function _soAnnivHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var simple = storeAnnivPlan(store, 'simple');
  var lively = storeAnnivPlan(store, 'lively');
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">给' +
    _soEsc(store.name || '这家店') + '办个店庆</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (simple.active) {
    var rec = simple.active, t = P.annivTiers[rec.tier];
    var left = Math.max(0, rec.endDay - day + 1);
    html += '<b>店庆正热闹着 · 还剩 ' + left + ' 天</b>（' + t.name + '：' + _soEsc(t.desc) +
      '），' + _soDate(rec.endDay) + '热闹完。这几天来客多约 ' +
      Math.round((rec.traffic - 1) * 100) + '%，店里人忙一些，大家满意度会小幅承压，忙完慢慢缓回来。' +
      '这次花了 ' + _soMoney(rec.cost) + '。';
  } else {
    html += '简单办 ' + _soMoney(simple.cost) + '（' + _soEsc(P.annivTiers.simple.desc) +
      '），热闹办 ' + _soMoney(lively.cost) + '（' + _soEsc(P.annivTiers.lively.desc) +
      '），都是热闹 ' + simple.days + ' 天。简单办来客预计多约 ' + simple.trafficPct +
      '%，热闹办多约 ' + lively.trafficPct + '%；店里人这几天会忙一些，满意度小幅承压。' +
      '办完看这几天真实生意，客人记着好，往后口碑会好一点。' +
      '一家店 ' + P.annivCooldownDays + ' 天办一场，全公司同时至多 ' + P.annivMaxConcurrent + ' 家。';
    if (!simple.ok && simple.reason) html += '<br>' + _soEsc(simple.reason);
  }
  html += '</div><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
    '<button id="sdAnnivSimpleBtn" class="actBtn" style="min-height:44px">简单办店庆 · 花 ' +
    _soMoney(simple.cost) + ' · 热闹 ' + simple.days + ' 天</button>' +
    '<button id="sdAnnivLivelyBtn" class="actBtn" style="min-height:44px">热闹办店庆 · 花 ' +
    _soMoney(lively.cost) + ' · 热闹 ' + lively.days + ' 天</button></div>';
  return html;
}

/* ================= v2.80 企业团餐包场预订 =================
 * 老板在单店详情里给一家店接一单企业团餐：半场/整店两档，
 * 今天预订、后天办。备菜钱预订时真扣现金（GAME.mut.money.spend，
 * 按座位数算），团餐款按占座人数×每人餐标，办完次日到账
 * （GAME.mut.money.earn）。因果咬合三条：包场那天团餐客人
 * 占座，散客来得少一截（只乘 storeOpsTrafficFactor 一处、
 * 下限 ×0.80）；店里人那天忙，在岗店员满意度承压一次
 * （emp3 个体分同一口径）；办完口碑看店里状态，健康分高
 * 客人记着好、状态差容易砸口碑（custAddImpulse 封顶 ±1）。
 * 团餐款是这单的进账，散客少与店员忙是那天的代价，各算
 * 一次不双计。状态挂 GAME.state.storeops.banquet（懒种子）：
 * 没订过就没有这个字段，预检/看详情/算来客都不替它建档，
 * 开局数字逐位不变；旧档缺字段自愈，坏记录洗掉，记录有界。
 * 14 天冷却 + 全公司在订至多 4 单，防天天包场刷进账。 */
function _soBanquetPeek() {
  var st = _soPeekState();
  return (st && st.banquet && typeof st.banquet === 'object') ? st.banquet : null;
}
function _soBanquetRecOk(rec) {
  return !!(_soIsObj(rec) && rec.storeId != null && _soBanquetTier(rec.tier) &&
    typeof rec.bookDay === 'number' && isFinite(rec.bookDay) &&
    typeof rec.eventDay === 'number' && isFinite(rec.eventDay) && rec.eventDay >= rec.bookDay);
}
/* 未结算的团餐记录（装修/设计预检互斥用，只读不建档） */
function _soBanquetPendingOf(storeId) {
  var b = _soBanquetPeek();
  if (!b || !_soIsObj(b.active)) return null;
  var rec = b.active[String(storeId)];
  return (_soBanquetRecOk(rec) && rec.bookDay <= storeOpsDay()) ? rec : null; /* v2.85 B3 未来在途不拦装修 */
}
/* 洗净团餐状态（会写回）：坏记录丢弃、数值钳制、历史有界；
 * prune=true（读档恢复时）再把不在当前门店表里的记录清掉防串档。 */
function _soBanquetClean(prune) {
  var P = STOREOPS_PARAMS;
  var st = storeOpsState();
  if (!_soIsObj(st.banquet)) {
    st.banquet = { seq: 0, active: {}, lastBook: {}, history: [] };
  }
  var b = st.banquet;
  b.seq = _soSeqClean(b.seq);
  if (!b.active || typeof b.active !== 'object' || Array.isArray(b.active)) b.active = {};
  if (!b.lastBook || typeof b.lastBook !== 'object' || Array.isArray(b.lastBook)) b.lastBook = {};
  if (!Array.isArray(b.history)) b.history = [];
  var known = _soKnownStores(prune);
  b.active = _soBoundKeys(b.active, known);
  b.lastBook = _soBoundKeys(b.lastBook, known);
  Object.keys(b.active).forEach(function (k) {
    var rec = b.active[k];
    if (!_soBanquetRecOk(rec) || String(rec.storeId) !== String(k) || (known && !known[k]) ||
        rec.bookDay < 0 || rec.bookDay > storeOpsDay()) { /* v2.85 B3 预订日在将来是串档 */
      delete b.active[k]; return;
    }
    var t = P.banquetTiers[rec.tier];
    /* 包场日、人数、团餐款、备菜钱按档位/座位复算：改坏的
     * revenue 不能直接变现金、eventDay 不能拖到十年后（v2.81 A6） */
    rec.bookDay = Math.floor(rec.bookDay);
    rec.eventDay = rec.bookDay + P.banquetLeadDays;
    rec.walkin = _soClamp(_soNum(rec.walkin, t.walkin), P.banquetWalkinFloor, 1);
    var store = _soStoreById(rec.storeId);
    if (store) {
      rec.guests = _soBanquetGuests(store, rec.tier);
      rec.revenue = rec.guests * t.perGuest;
      rec.cost = _soBanquetCost(store, rec.tier);
    } else {
      rec.guests = _soClamp(Math.floor(_soNum(rec.guests, 0)), 0,
        Math.floor(P.designSeatsMax * t.occupyPct / 100));
      rec.revenue = _soClamp(Math.max(0, _soNum(rec.revenue, 0)), 0, rec.guests * t.perGuest);
      rec.cost = _soClamp(Math.max(0, _soNum(rec.cost, 0)), 0,
        Math.ceil((t.base + P.designSeatsMax * t.perSeat) / P.banquetCostRound) * P.banquetCostRound);
    }
    rec.satApplied = !!rec.satApplied;
    /* 旧档记录没有 served 键：已过包场日处理过的按真办了算，不误取消 */
    rec.served = (rec.served === undefined && rec.satApplied && !rec.cancelled)
      ? true : !!rec.served;
    rec.cancelled = !!rec.cancelled;
    b.active[k] = _soPickRec(rec, ['id', 'storeId', 'tier', 'status', 'bookDay', 'eventDay', 'cost', 'guests', 'revenue', 'walkin', 'satApplied', 'served', 'cancelled']);
  });
  /* 同时在订的单数有界：残缺档塞再多也只留预订最早的几单 */
  _soTrimActive(b.active, P.banquetMaxActive, 'bookDay', 'eventDay');
  Object.keys(b.lastBook).forEach(function (k) {
    if (typeof b.lastBook[k] !== 'number' || !isFinite(b.lastBook[k]) || (known && !known[k]) ||
        b.lastBook[k] < 0 || b.lastBook[k] > storeOpsDay()) {
      delete b.lastBook[k]; /* v2.85 B3 冷却起点在将来是串档，不等 9.99 亿天 */
    } else b.lastBook[k] = Math.floor(b.lastBook[k]);
  });
  var lk = Object.keys(b.lastBook);
  if (lk.length > 200) {
    lk.sort(function (x, y) { return b.lastBook[x] - b.lastBook[y]; });
    lk.slice(0, lk.length - 200).forEach(function (k) { delete b.lastBook[k]; });
  }
  b.history = _soCleanHistory(b.history, P.banquetHistoryCap);
  return b;
}
function _soBanquetState() { return _soBanquetClean(false); }
function _soBanquetGuests(store, tier) {
  if (!_soBanquetTier(tier)) return 0;
  var t = STOREOPS_PARAMS.banquetTiers[tier];
  return Math.floor(_soSeatsCapped(store) * t.occupyPct / 100);
}
function _soBanquetCost(store, tier) {
  var P = STOREOPS_PARAMS;
  if (!_soBanquetTier(tier)) return 0;
  var t = P.banquetTiers[tier];
  return Math.ceil((t.base + _soSeatsCapped(store) * t.perSeat) / P.banquetCostRound) * P.banquetCostRound;
}
/* 办完口碑看店里状态：健康 75 分为界，高了客人记着好、低了
 * 容易砸口碑，整店包场记性更深，封顶 ±1 分。 */
function _soBanquetRepDelta(store, tier) {
  var P = STOREOPS_PARAMS;
  if (!_soBanquetTier(tier)) return 0;
  var t = P.banquetTiers[tier];
  var health = _soNum(store && store.health, 75);
  var raw = _soClamp((health - 75) / 25, -1, 1) * t.repScale;
  return Math.round(_soClamp(raw, -P.banquetRepCap, P.banquetRepCap) * 100) / 100;
}
/* 眼下在订的单数（只读，不建档）：包场日已过的记录不占名额。 */
function _soBanquetActiveCount(day) {
  var b = _soBanquetPeek();
  if (!b || !b.active || typeof b.active !== 'object') return 0;
  var n = 0;
  Object.keys(b.active).forEach(function (k) {
    var rec = b.active[k];
    if (_soBanquetRecOk(rec) && rec.eventDay >= day) n++;
  });
  return n;
}
function _soBanquetActiveOf(storeId, day) {
  var b = _soBanquetPeek();
  if (!b || !b.active || typeof b.active !== 'object') return null;
  var rec = b.active[String(storeId)];
  return (_soBanquetRecOk(rec) && rec.eventDay >= day) ? rec : null;
}
/* 这家店在某段日子里有没有团餐包场撞期（只读）：有则返回包场日。 */
function _soBanquetClashDay(storeId, fromDay, toDay) {
  var b = _soBanquetPeek();
  if (!b || !b.active || typeof b.active !== 'object') return null;
  var rec = b.active[String(storeId)];
  if (!_soBanquetRecOk(rec)) return null;
  return (rec.eventDay >= fromDay && rec.eventDay <= toDay) ? rec.eventDay : null;
}
/* 包场那天散客系数：只供 storeOpsTrafficFactor 乘入这一处，
 * 占座压散客有下限；没订团餐/不是包场那天恒 1（只读，不建档）。 */
function _soBanquetWalkinFactor(store, day) {
  if (!store) return 1;
  if (_soStatus(store) !== '营业中') return 1; /* 店没开门没有散客可压（v2.89 A3） */
  var b = _soBanquetPeek();
  if (!b || !b.active || typeof b.active !== 'object') return 1;
  var rec = b.active[String(store.id)];
  if (!_soBanquetRecOk(rec) || rec.eventDay !== day) return 1;
  return _soClamp(_soNum(rec.walkin, STOREOPS_PARAMS.banquetTiers[rec.tier].walkin),
    STOREOPS_PARAMS.banquetWalkinFloor, 1);
}
/* 团餐预检（纯读，不动钱不动店不建档）：备菜钱/团餐款/占座/
 * 散客受压/口碑风险一次算清，界面与真预订共用同一份 plan。 */
function storeBanquetPlan(storeOrId, tier) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  var day = storeOpsDay();
  var t = _soBanquetTier(tier) ? P.banquetTiers[tier] : null;
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day, tier: tier || '' };
  if (!t) {
    return { ok: false, reason: '先定个接法：半场包场还是整店包场。', day: day,
      storeId: store.id, storeName: store.name || '', tier: tier || '' };
  }
  var cost = _soBanquetCost(store, tier);
  var guests = _soBanquetGuests(store, tier);
  var revenue = guests * t.perGuest;
  var b = _soBanquetPeek();
  var lastBook = (b && b.lastBook && typeof b.lastBook[String(store.id)] === 'number' &&
      isFinite(b.lastBook[String(store.id)]) && b.lastBook[String(store.id)] <= day)
    ? b.lastBook[String(store.id)] : null; /* v2.85 B3 未来冷却起点不认 */
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    tier: tier, tierName: t.name, tierDesc: t.desc, cost: cost,
    guests: guests, occupySeats: guests, occupyPct: t.occupyPct,
    perGuest: t.perGuest, revenue: revenue,
    eventDay: day + P.banquetLeadDays, settleDay: day + P.banquetLeadDays + 1,
    walkin: t.walkin, walkinPct: Math.round((1 - t.walkin) * 100),
    satDrop: t.satDrop, crewCount: _soAnnivCrew(store.id).length,
    repEst: _soBanquetRepDelta(store, tier),
    cash: _soCash(), cashAfter: _soCash() - cost,
    lastBookDay: lastBook, cooldownLeft: 0,
    activeCount: _soBanquetActiveCount(day), maxActive: P.banquetMaxActive,
    active: _soBanquetActiveOf(store.id, day),
  };
  if (plan.active) {
    plan.ok = false;
    plan.reason = '这家店已订了团餐（' + P.banquetTiers[plan.active.tier].name + '），' +
      _soDate(plan.active.eventDay) + '包场，先把这一单办好。';
    return plan;
  }
  if (_soRenoing(store) || store.designProject) {
    plan.ok = false;
    plan.reason = '这家店正施工，座位都围起来了，团餐客人来了也没地方坐，等重新开业稳下来再接。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再接团餐。';
    return plan;
  }
  if (_soAnnivActiveOf(store.id, plan.eventDay)) {
    plan.ok = false;
    plan.reason = '这家店' + _soDate(plan.eventDay) + '正办店庆，店里热闹得转不开身，' +
      '团餐和店庆撞在一起两头都招呼不好，等店庆热闹完再接。';
    return plan;
  }
  /* 晚档互斥双向（v2.85 A5）：包场日落在晚档里，占座压散客
   * 的代价会被晚档增益抵掉，与开晚档时查团餐同一口径拦下。 */
  var nightClash = _soNightPendingOf(store.id);
  if (nightClash && plan.eventDay >= nightClash.startDay && plan.eventDay <= nightClash.endDay) {
    plan.ok = false;
    plan.reason = '这家店正开着晚档到' + _soDate(nightClash.endDay) + '，' + _soDate(plan.eventDay) +
      '包场那天夜里还要接着开档，团餐和晚档撞在一起招呼不过来，等晚档收档再接。';
    return plan;
  }
  var thanksClash = _soThanksPendingOf(store.id);
  if (thanksClash && plan.eventDay >= thanksClash.startDay && plan.eventDay <= thanksClash.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着老客答谢周到' + _soDate(thanksClash.endDay) + '，' + _soDate(plan.eventDay) +
      '包场那天老客人正往店里来，座位都留给团餐客人了对不住老客，等答谢周办完再接。';
    return plan;
  }
  var kinClash = _soKinPendingOf(store.id);
  if (kinClash && plan.eventDay >= kinClash.startDay && plan.eventDay <= kinClash.endDay) {
    plan.ok = false;
    plan.reason = '这家店刚办完员工家属日，大家心气正热着到' + _soDate(kinClash.endDay) + '，' +
      _soDate(plan.eventDay) + '包场那天店里人转不开身，等这一周过完再接。';
    return plan;
  }
  var tasteClash = _soTastePendingOf(store.id);
  if (tasteClash && plan.eventDay >= tasteClash.startDay && plan.eventDay <= tasteClash.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着社区试吃日到' + _soDate(tasteClash.endDay) + '，' +
      _soDate(plan.eventDay) + '包场那天街坊邻居正往店里来，座位都留给团餐客人了对不住街坊，等试吃办完再接。';
    return plan;
  }
  if (lastBook != null && day - lastBook < P.banquetCooldownDays) {
    plan.cooldownLeft = P.banquetCooldownDays - (day - lastBook);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(lastBook) + '刚接过团餐，店里人刚缓过来，再过 ' +
      plan.cooldownLeft + ' 天（满 ' + P.banquetCooldownDays + ' 天）再接下一单。';
    return plan;
  }
  if (plan.activeCount >= P.banquetMaxActive) {
    plan.ok = false;
    plan.reason = '眼下已有 ' + plan.activeCount + ' 单团餐在订，后厨和人手都排满了；' +
      '全公司同时至多订 ' + P.banquetMaxActive + ' 单，等一单办完再轮这家。';
    return plan;
  }
  if (plan.cash < cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，' + t.name + '备菜要 ' + _soMoney(cost) +
      '，还差 ' + _soMoney(cost - plan.cash) + '，等现金宽裕些再接。';
    return plan;
  }
  return plan;
}
/* 预订：预检通过才真扣备菜钱、挂上包场日；扣钱失败整笔拒绝、
 * 什么都不改（连团餐状态都不建）。重复点在预检就被拦下。 */
function storeBanquetStart(storeOrId, tier) {
  var plan = storeBanquetPlan(storeOrId, tier);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  if (!_soStartEnter('banquet', plan.storeId)) { /* 扣钱事件里重入不双扣（v2.89 A5） */
    return { ok: false, reason: '刚才那一下已经在办了，先等它办完，不重复收费。', plan: plan };
  }
  var store = _soResolveStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '团餐包场备菜（' + plan.tierName + '）');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    _soStartLeave('banquet', plan.storeId);
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，' + plan.tierName +
      '备菜要 ' + _soMoney(plan.cost) + '，没能订成。', plan: plan };
  }
  var b = _soBanquetState();
  b.seq++;
  var rec = {
    id: b.seq, storeId: store.id, tier: plan.tier, status: '已订',
    bookDay: plan.day, eventDay: plan.eventDay, cost: plan.cost,
    guests: plan.guests, revenue: plan.revenue, walkin: plan.walkin,
    satApplied: false, served: false, cancelled: false,
  };
  _soSetKey(b.active, String(store.id), rec);
  _soSetKey(b.lastBook, String(store.id), plan.day);
  _soStartLeave('banquet', plan.storeId); /* 记录挂上，预检接管防重复 */
  var note = (store.name || '门店') + '订下团餐包场了（' + plan.tierName + '：' + plan.tierDesc + '），' +
    _soDate(plan.eventDay) + '办，团餐客人占 ' + plan.occupySeats + ' 个座位，备菜花了 ' +
    _soMoney(plan.cost) + '，团餐款 ' + _soMoney(plan.revenue) + ' 办完次日到账。那天散客预计少约 ' +
    plan.walkinPct + '%，店里人也忙一些。';
  _soLog('banquetBook', store, note);
  _soFeed(note);
  _soEmit('banquetBook', store);
  return { ok: true, plan: plan, banquet: rec, note: note };
}
/* 日推进结算团餐：包场那天店员满意度承压一次（跳天补齐、不重复），
 * 办完次日团餐款到账、按店里状态给口碑后收场。状态翻转保证
 * 只结算一次，重复 tick/读档补跑不重复扣分不重复到账。 */
function _soBanquetTick(day) {
  var P = STOREOPS_PARAMS;
  var done = [];
  if (!_soBanquetPeek()) return done;
  var b = _soBanquetState();
  Object.keys(b.active).forEach(function (k) {
    var rec = b.active[k];
    var t = P.banquetTiers[rec.tier];
    if (day < rec.eventDay) return;
    var store = _soStoreById(rec.storeId);
    if (!rec.satApplied) {
      /* 包场日复核门店还在、还开着门接待：店没了/停业/施工中
       * 客人根本吃不上，这单取消、备菜钱退回，不全额到账（v2.81 A3） */
      var canServe = !!store && _soStatus(store) === '营业中' &&
        !_soRenoing(store) && !store.designProject;
      if (canServe) {
        rec.served = true;
        var crew = _soAnnivCrew(rec.storeId);
        crew.forEach(function (e) {
          e.satisfaction = _soClamp(Math.round((e.satisfaction - t.satDrop) * 10) / 10,
            P.banquetSatMin, P.banquetSatMax);
        });
      } else {
        rec.cancelled = true;
      }
      rec.satApplied = true;
    }
    if (day <= rec.eventDay) return;
    /* 收场：先翻状态摘下在订记录，再到账/退款给口碑，防重复结算。
     * 办完日固定为包场次日，跳天不落快进终点（v2.81 B7） */
    delete b.active[k];
    var doneDay = rec.eventDay + 1;
    var cancelled = !!rec.cancelled || !rec.served;
    var repDelta = (!cancelled && store) ? _soBanquetRepDelta(store, rec.tier) : 0;
    var hist = {
      id: rec.id, storeId: rec.storeId, tier: rec.tier,
      status: cancelled ? '已取消' : '已办完',
      bookDay: rec.bookDay, eventDay: rec.eventDay, doneDay: doneDay,
      cost: rec.cost, guests: rec.guests,
      revenue: cancelled ? 0 : rec.revenue,
      refund: cancelled ? rec.cost : 0, repDelta: repDelta,
    };
    b.history.push(hist);
    if (b.history.length > P.banquetHistoryCap) b.history.splice(0, b.history.length - P.banquetHistoryCap); /* v2.81 超长一次截断，不逐条 shift */
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money &&
          typeof GAME.mut.money.earn === 'function') {
        if (cancelled && rec.cost > 0) {
          GAME.mut.money.earn(rec.cost, ((store && store.name) || '门店') + '团餐包场取消退备菜钱（' + t.name + '）');
        } else if (!cancelled && rec.revenue > 0) {
          GAME.mut.money.earn(rec.revenue, ((store && store.name) || '门店') + '团餐包场款（' + t.name + '）');
        }
      }
    } catch (e) {}
    if (repDelta !== 0) {
      try {
        if (typeof custAddImpulse === 'function') custAddImpulse(rec.storeId, null, repDelta, null, 'banquet');
        else if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers &&
                 typeof GAME.mut.customers.addImpulse === 'function') {
          GAME.mut.customers.addImpulse(rec.storeId, null, repDelta, null, 'banquet');
        }
      } catch (e) {}
    }
    var name = (store && store.name) || '门店';
    var note = cancelled
      ? name + '的团餐包场没办成（' + t.name + '）：包场那天店里没开门接待客人，' +
        '团餐款不收，备菜钱 ' + _soMoney(rec.cost) + ' 已退回。'
      : name + '的团餐包场办完了（' + t.name + '，' + rec.guests + ' 位客人），团餐款 ' +
        _soMoney(rec.revenue) + ' 已到账，备菜花了 ' + _soMoney(rec.cost) + '。' +
        (repDelta > 0
          ? '客人吃得满意，往后口碑好一点；店里人忙了一天，慢慢缓回来。'
          : repDelta < 0
            ? '店里状态没跟上，客人有些不满意，往后口碑受一点影响；先把店里稳下来再接大单。'
            : '客人吃完照常散了；店里人忙了一天，慢慢缓回来。');
    _soLog('banquetDone', store || { id: rec.storeId, name: name }, note, doneDay);
    _soFeed(note);
    _soEmit('banquetDone', store || { id: rec.storeId });
    done.push(rec.storeId);
  });
  return done;
}
/* 单店详情里的团餐一节：订着/冷却/可订三种样子，备菜钱、团餐款
 * 与占座压散客的代价摆明处。 */
function _soBanquetHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var half = storeBanquetPlan(store, 'half');
  var full = storeBanquetPlan(store, 'full');
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">给' +
    _soEsc(store.name || '这家店') + '接一单企业团餐</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (half.active) {
    var rec = half.active, t = P.banquetTiers[rec.tier];
    html += '<b>团餐已订下</b>（' + t.name + '：' + _soEsc(t.desc) + '），' +
      _soDate(rec.eventDay) + '办，团餐客人占 ' + rec.guests + ' 个座位，备菜花了 ' +
      _soMoney(rec.cost) + '，团餐款 ' + _soMoney(rec.revenue) + ' 办完次日到账。' +
      '那天座位被团餐客人占着，散客预计少约 ' + Math.round((1 - rec.walkin) * 100) +
      '%，店里人也忙一些。';
  } else {
    html += '今天预订、' + _soDate(half.eventDay) + '办。半场包场备菜 ' + _soMoney(half.cost) +
      '、团餐客人占 ' + half.occupySeats + ' 个座位、团餐款 ' + _soMoney(half.revenue) +
      '；整店包场备菜 ' + _soMoney(full.cost) + '、占 ' + full.occupySeats +
      ' 个座位、团餐款 ' + _soMoney(full.revenue) + '，办完次日到账。' +
      '包场那天团餐客人占座，半场散客预计少约 ' + half.walkinPct +
      '%，整店散客预计少约 ' + full.walkinPct + '%，店里人那天也忙一些。' +
      '店里状态好，团餐客人吃得满意、往后口碑好一点；状态差还接大单，容易砸口碑。' +
      '一家店 ' + P.banquetCooldownDays + ' 天接一单，全公司同时至多订 ' + P.banquetMaxActive + ' 单。';
    if (!half.ok && half.reason) html += '<br>' + _soEsc(half.reason);
  }
  html += '</div><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
    '<button id="sdBanquetHalfBtn" class="actBtn" style="min-height:44px">半场包场 · 备菜花 ' +
    _soMoney(half.cost) + ' · 团餐款 ' + _soMoney(half.revenue) + '</button>' +
    '<button id="sdBanquetFullBtn" class="actBtn" style="min-height:44px">整店包场 · 备菜花 ' +
    _soMoney(full.cost) + ' · 团餐款 ' + _soMoney(full.revenue) + '</button></div>';
  return html;
}

/* ================= v2.84 延长营业 · 宵夜档 =================
 * 老板在单店详情里给一家店开一周晚档：延到十一点/宵夜到
 * 凌晨一点两档，夜班补贴与备料钱按座位数算、真扣现金
 * （GAME.mut.money.spend），开着的 7 天晚来的客人多一截
 * （只乘 storeOpsTrafficFactor 一处、封顶 +6%）。因果双向
 * 咬合：开档时店员平均满意度低于 55 分，深夜招呼不过来，
 * 来客增益只兑现一半；开着的日子店员熬夜，满意度按天承压、
 * 疲劳按天往上走（出餐慢、满意度漂移目标低都是现成的链）；
 * 收档看店里健康与店员状态给评分 ±0.1，状态差硬开要跌。
 * 状态挂 GAME.state.storeops.night（懒种子）：没开过就没有
 * 这个字段，预检/看详情/算来客都不替它建档，开局数字逐位
 * 不变；旧档缺字段自愈，坏记录洗掉，记录有界。30 天冷却 +
 * 全公司同时至多 3 家，防连开刷来客、防全店齐熬夜。 */
function _soNightPeek() {
  var st = _soPeekState();
  return (st && st.night && typeof st.night === 'object') ? st.night : null;
}
function _soNightRecOk(rec) {
  return !!(_soIsObj(rec) && rec.storeId != null && _soNightTier(rec.tier) &&
    typeof rec.startDay === 'number' && isFinite(rec.startDay) &&
    typeof rec.endDay === 'number' && isFinite(rec.endDay) && rec.endDay >= rec.startDay);
}
/* 未收档的晚档记录（装修/设计预检互斥用，只读不建档） */
function _soNightPendingOf(storeId) {
  var n = _soNightPeek();
  if (!n || !_soIsObj(n.active)) return null;
  var rec = n.active[String(storeId)];
  return (_soNightRecOk(rec) && rec.startDay <= storeOpsDay()) ? rec : null; /* v2.85 B3 未来在途不拦装修 */
}
function _soNightCost(store, tier) {
  var P = STOREOPS_PARAMS;
  if (!_soNightTier(tier)) return 0;
  var t = P.nightTiers[tier];
  return Math.ceil((t.base + _soSeatsCapped(store) * t.perSeat) / P.nightCostRound) * P.nightCostRound;
}
/* 洗净晚档状态（会写回）：坏记录丢弃、数值钳制、历史有界；
 * prune=true（读档恢复时）再把不在当前门店表里的记录清掉防串档。 */
function _soNightClean(prune) {
  var P = STOREOPS_PARAMS;
  var st = storeOpsState();
  if (!st.night || typeof st.night !== 'object' || Array.isArray(st.night)) {
    st.night = { seq: 0, active: {}, lastStart: {}, history: [] };
  }
  var n = st.night;
  n.seq = _soSeqClean(n.seq);
  if (!n.active || typeof n.active !== 'object' || Array.isArray(n.active)) n.active = {};
  if (!n.lastStart || typeof n.lastStart !== 'object' || Array.isArray(n.lastStart)) n.lastStart = {};
  if (!Array.isArray(n.history)) n.history = [];
  var known = _soKnownStores(prune);
  n.active = _soBoundKeys(n.active, known);
  n.lastStart = _soBoundKeys(n.lastStart, known);
  Object.keys(n.active).forEach(function (k) {
    var rec = n.active[k];
    if (!_soNightRecOk(rec) || String(rec.storeId) !== String(k) || (known && !known[k]) ||
        rec.startDay < 0 || rec.startDay > storeOpsDay()) { /* v2.85 B3 开档日在将来是串档 */
      delete n.active[k]; return;
    }
    var t = P.nightTiers[rec.tier];
    /* 时长与花费按档位/座位复算：改坏的 endDay 不能宵夜十年、
     * 改坏的 cost 不能冒充真花过、改坏的来客增益不能超档位 */
    rec.startDay = Math.floor(rec.startDay);
    rec.endDay = rec.startDay + t.days - 1;
    rec.weak = rec.weak === true;
    /* 弱状态减半清洗时落实：改坏记录不能 weak 标着、增益全额（v2.89 A4） */
    rec.traffic = _soClamp(_soNum(rec.traffic, t.traffic), 1,
      rec.weak ? 1 + (t.traffic - 1) * P.nightWeakGainMul : t.traffic);
    var store = _soStoreById(rec.storeId);
    rec.cost = store ? _soNightCost(store, rec.tier)
      : _soClamp(Math.max(0, _soNum(rec.cost, 0)), 0,
          Math.ceil((t.base + P.designSeatsMax * t.perSeat) / P.nightCostRound) * P.nightCostRound);
    if (typeof rec.satThrough !== 'number' || !isFinite(rec.satThrough)) rec.satThrough = rec.startDay - 1;
    rec.satThrough = _soClamp(Math.floor(rec.satThrough), rec.startDay - 1, rec.endDay);
    n.active[k] = _soPickRec(rec, ['id', 'storeId', 'tier', 'status', 'startDay', 'endDay', 'cost', 'traffic', 'weak', 'satThrough']);
  });
  /* 同时开着晚档的店数有界：残缺档塞再多也只留开档最早的几家 */
  _soTrimActive(n.active, P.nightMaxConcurrent, 'startDay', 'endDay');
  Object.keys(n.lastStart).forEach(function (k) {
    if (typeof n.lastStart[k] !== 'number' || !isFinite(n.lastStart[k]) || (known && !known[k]) ||
        n.lastStart[k] < 0 || n.lastStart[k] > storeOpsDay()) {
      delete n.lastStart[k]; /* v2.85 B3 冷却起点在将来是串档，不等 9.99 亿天 */
    } else n.lastStart[k] = Math.floor(n.lastStart[k]);
  });
  var lk = Object.keys(n.lastStart);
  if (lk.length > 200) {
    lk.sort(function (x, y) { return n.lastStart[x] - n.lastStart[y]; });
    lk.slice(0, lk.length - 200).forEach(function (k) { delete n.lastStart[k]; });
  }
  n.history = _soCleanHistory(n.history, P.nightHistoryCap);
  return n;
}
function _soNightState() { return _soNightClean(false); }
/* 在岗店员平均满意度（emp3 个体分那一份）：读不到返回 null，不编分。 */
function _soNightAvgSat(storeId) {
  var crew = _soAnnivCrew(storeId);
  if (!crew.length) return null;
  var sum = 0;
  crew.forEach(function (e) { sum += e.satisfaction; });
  return Math.round(sum / crew.length * 10) / 10;
}
/* 熬夜代价真落到人头上：满意度承压（5–98 分同一口径）、
 * 疲劳往上走（0–100，与出餐快慢、轮休线同一口径）。 */
function _soNightApplyCrew(storeId, satDrop, fatigueAdd) {
  var P = STOREOPS_PARAMS, crew = _soAnnivCrew(storeId);
  crew.forEach(function (e) {
    if (satDrop > 0) {
      e.satisfaction = _soClamp(Math.round((e.satisfaction - satDrop) * 10) / 10,
        P.nightSatMin, P.nightSatMax);
    }
    if (fatigueAdd > 0 && typeof e.fatigue === 'number' && isFinite(e.fatigue)) {
      e.fatigue = _soClamp(Math.round((e.fatigue + fatigueAdd) * 10) / 10, 0, 100);
    }
  });
  return crew.length;
}
/* 眼下正开着晚档的店数（只读，不建档）：过期的记录不占名额。 */
function _soNightActiveCount(day) {
  var n = _soNightPeek();
  if (!n || !n.active || typeof n.active !== 'object') return 0;
  var c = 0;
  Object.keys(n.active).forEach(function (k) {
    var rec = n.active[k];
    if (_soNightRecOk(rec) && day >= rec.startDay && day <= rec.endDay) c++;
  });
  return c;
}
function _soNightActiveOf(storeId, day) {
  var n = _soNightPeek();
  if (!n || !n.active || typeof n.active !== 'object') return null;
  var rec = n.active[String(storeId)];
  return (_soNightRecOk(rec) && day >= rec.startDay && day <= rec.endDay) ? rec : null;
}
/* 晚档来客系数：只供 storeOpsTrafficFactor 乘入这一处，封顶 +6%；
 * 没开晚档/不在开着的日子里恒 1（只读，不建档）。 */
function _soNightTrafficFactor(store, day) {
  if (!store) return 1;
  /* 店停业/关了门夜里没客人（v2.85 疑似4），晚档增益先停 */
  if (_soStatus(store) !== '营业中') return 1;
  var rec = _soNightActiveOf(store.id, day);
  if (!rec) return 1;
  return _soClamp(_soNum(rec.traffic, STOREOPS_PARAMS.nightTiers[rec.tier].traffic),
    1, STOREOPS_PARAMS.nightTrafficCap);
}
/* 收档评分回馈预估：健康与店员状态都好才涨，任一太差要跌，
 * 其余照常。avgSat 读不到时只看健康，不编店员状态。 */
function _soNightRatingEst(store, avgSat) {
  var P = STOREOPS_PARAMS;
  var health = _soNum(store && store.health, 0);
  if (health < P.nightBadHealth || (avgSat != null && avgSat < P.nightBadSat)) return -P.nightRatingDelta;
  if (health >= P.nightGoodHealth && (avgSat == null || avgSat >= P.nightGoodSat)) return P.nightRatingDelta;
  return 0;
}
/* 晚档预检（纯读，不动钱不动店不建档）：花费/开几天/预计来客/
 * 店员要熬到什么程度/收档评分说法一次算清，界面与真办理共用。 */
function storeNightPlan(storeOrId, tier) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  var day = storeOpsDay();
  var t = _soNightTier(tier) ? P.nightTiers[tier] : null;
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day, tier: tier || '' };
  if (!t) {
    return { ok: false, reason: '先定个开法：延时到十一点，还是宵夜档到凌晨一点。', day: day,
      storeId: store.id, storeName: store.name || '', tier: tier || '' };
  }
  var cost = _soNightCost(store, tier);
  var n = _soNightPeek();
  var lastStart = (n && n.lastStart && typeof n.lastStart[String(store.id)] === 'number' &&
      isFinite(n.lastStart[String(store.id)]) && n.lastStart[String(store.id)] <= day)
    ? n.lastStart[String(store.id)] : null; /* v2.85 B3 未来冷却起点不认 */
  var avgSat = _soNightAvgSat(store.id);
  var weak = avgSat != null && avgSat < P.nightWeakSatLine;
  var traffic = Math.round((1 + (t.traffic - 1) * (weak ? P.nightWeakGainMul : 1)) * 10000) / 10000;
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    tier: tier, tierName: t.name, tierDesc: t.desc, closeLabel: t.closeLabel,
    cost: cost, days: t.days, startDay: day, endDay: day + t.days - 1,
    traffic: traffic, trafficPct: Math.round((traffic - 1) * 100),
    satDropPerDay: t.satDropPerDay, satDropTotal: Math.round(t.satDropPerDay * t.days * 10) / 10,
    fatiguePerDay: t.fatiguePerDay,
    crewCount: _soAnnivCrew(store.id).length, avgSat: avgSat, weak: weak,
    health: _soNum(store.health, 0), rating: _soNum(store.rating, 0),
    ratingEst: _soNightRatingEst(store, avgSat),
    cash: _soCash(), cashAfter: _soCash() - cost,
    lastStartDay: lastStart, cooldownLeft: 0,
    activeCount: _soNightActiveCount(day), maxConcurrent: P.nightMaxConcurrent,
    active: _soNightActiveOf(store.id, day),
  };
  if (plan.active) {
    plan.ok = false;
    plan.reason = '这家店正开着晚档（' + P.nightTiers[plan.active.tier].name + '），' +
      _soDate(plan.active.endDay) + '收档，先把这一轮开好，不重复收费。';
    return plan;
  }
  var annivPending = _soAnnivPendingOf(store.id);
  if (annivPending && annivPending.endDay >= day && annivPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着店庆到' + _soDate(annivPending.endDay) + '，店里人已经够忙了，' +
      '店庆和晚档叠在一起两头都招呼不好，等店庆热闹完再开晚档。';
    return plan;
  }
  var banquetClash = _soBanquetClashDay(store.id, day, plan.endDay);
  if (banquetClash != null) {
    plan.ok = false;
    plan.reason = '这家店' + _soDate(banquetClash) + '订了团餐包场，那天座位都留给团餐客人了，' +
      '晚档和包场撞在一起招呼不过来，等这单办完再开晚档。';
    return plan;
  }
  var thanksClash = _soThanksPendingOf(store.id);
  if (thanksClash && thanksClash.endDay >= day && thanksClash.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着老客答谢周到' + _soDate(thanksClash.endDay) + '，店里人招呼老客已经够忙了，' +
      '答谢周和晚档叠在一起两头都招呼不好，等答谢周办完再开晚档。';
    return plan;
  }
  var kinClash = _soKinPendingOf(store.id);
  if (kinClash && kinClash.endDay >= day && kinClash.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店刚办完员工家属日，大家心气正热着到' + _soDate(kinClash.endDay) + '，' +
      '家属日和晚档叠在一起，夜里熬着反而把心气熬散了，等这一周过完再开晚档。';
    return plan;
  }
  var tasteClash = _soTastePendingOf(store.id);
  if (tasteClash && tasteClash.endDay >= day && tasteClash.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着社区试吃日到' + _soDate(tasteClash.endDay) + '，店里人招呼街坊已经够忙了，' +
      '试吃日和晚档叠在一起两头都招呼不好，等试吃办完再开晚档。';
    return plan;
  }
  if (_soRenoing(store) || store.designProject) {
    plan.ok = false;
    plan.reason = '这家店正施工，门口围着，夜里开档客人也进不来，等重新开业稳下来再开晚档。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再开晚档。';
    return plan;
  }
  if (lastStart != null && day - lastStart < P.nightCooldownDays) {
    plan.cooldownLeft = P.nightCooldownDays - (day - lastStart);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(lastStart) + '刚开过一轮晚档，店里人得缓一缓，' +
      '再过 ' + plan.cooldownLeft + ' 天（满 ' + P.nightCooldownDays + ' 天）再开下一轮。';
    return plan;
  }
  if (plan.activeCount >= P.nightMaxConcurrent) {
    plan.ok = false;
    plan.reason = '眼下已有 ' + plan.activeCount + ' 家店在开晚档，夜班人手铺不开；' +
      '全公司同时至多开 ' + P.nightMaxConcurrent + ' 家，等一家收档再轮这家。';
    return plan;
  }
  if (plan.cash < cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，' + t.name + '要 ' + _soMoney(cost) +
      '，还差 ' + _soMoney(cost - plan.cash) + '，等现金宽裕些再开。';
    return plan;
  }
  return plan;
}
/* 开档：预检通过才真扣现金、挂上晚档日子；扣钱失败整笔拒绝、
 * 什么都不改（连晚档状态都不建）。重复点在预检就被拦下。 */
function storeNightStart(storeOrId, tier) {
  var plan = storeNightPlan(storeOrId, tier);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  if (!_soStartEnter('night', plan.storeId)) { /* 扣钱事件里重入不双扣（v2.89 A5） */
    return { ok: false, reason: '刚才那一下已经在办了，先等它办完，不重复收费。', plan: plan };
  }
  var store = _soResolveStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '延长营业（' + plan.tierName + '）');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    _soStartLeave('night', plan.storeId);
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，' + plan.tierName +
      '要 ' + _soMoney(plan.cost) + '，没能开成。', plan: plan };
  }
  var n = _soNightState();
  n.seq++;
  var rec = {
    id: n.seq, storeId: store.id, tier: plan.tier, status: '开着',
    startDay: plan.startDay, endDay: plan.endDay, cost: plan.cost,
    traffic: plan.traffic, weak: plan.weak, satThrough: plan.startDay - 1,
  };
  _soSetKey(n.active, String(store.id), rec);
  _soSetKey(n.lastStart, String(store.id), plan.startDay);
  _soStartLeave('night', plan.storeId); /* 记录挂上，预检接管防重复 */
  /* 开档当天夜里就熬上了：满意度与疲劳先落一天，余下日子日推进补 */
  _soNightApplyCrew(store.id, plan.satDropPerDay, plan.fatiguePerDay);
  rec.satThrough = plan.startDay;
  var note = (store.name || '门店') + '开起晚档了（' + plan.tierName + '：' + plan.tierDesc + '），花了 ' +
    _soMoney(plan.cost) + '，连开 ' + plan.days + ' 天到' + _soDate(plan.endDay) +
    '，这几天晚来的客人预计多约 ' + plan.trafficPct + '%' +
    (plan.weak ? '（店里人状态没跟上，深夜招呼不过来，增益只兑现一半）' : '') +
    '，店里人夜里也辛苦一些。';
  _soLog('nightStart', store, note);
  _soFeed(note);
  _soEmit('nightStart', store);
  return { ok: true, plan: plan, night: rec, note: note };
}
/* 日推进结算晚档：熬夜代价按天落到人头上（跳天补齐、封顶总
 * 天数），开满收档时按店里健康与店员状态给评分回馈。状态
 * 翻转保证只结算一次，重复 tick/读档补跑不重复扣分不重复涨评分。 */
function _soNightTick(day) {
  var P = STOREOPS_PARAMS;
  var done = [];
  if (!_soNightPeek()) return done;
  var n = _soNightState();
  Object.keys(n.active).forEach(function (k) {
    var rec = n.active[k];
    var t = P.nightTiers[rec.tier];
    if (day < rec.startDay) return;
    var store = _soStoreById(rec.storeId);
    var satTo = Math.min(day, rec.endDay);
    if (satTo > rec.satThrough) {
      /* 店没在营业的日子夜里没开档（v2.85 疑似4），熬夜代价
       * 不往人头上扣；日子照常走过，复业后不补扣停业那截。 */
      if (store && _soStatus(store) === '营业中') {
        _soNightApplyCrew(rec.storeId,
          t.satDropPerDay * (satTo - rec.satThrough),
          t.fatiguePerDay * (satTo - rec.satThrough));
      }
      rec.satThrough = satTo;
    }
    if (day <= rec.endDay) return;
    /* 收档：先摘下在开记录，再给评分，防重复结算。收档日固定
     * 为开满次日，跳天不落快进终点。店没在营业就不涨评分。 */
    delete n.active[k];
    var doneDay = rec.endDay + 1;
    var avgSat = _soNightAvgSat(rec.storeId);
    var ratingDelta = (store && _soStatus(store) === '营业中')
      ? _soNightRatingEst(store, avgSat) : 0;
    if (store && ratingDelta !== 0) {
      store.rating = _soClamp(_soR2(_soNum(store.rating, 0) + ratingDelta), 2.5, 5);
    }
    var hist = {
      id: rec.id, storeId: rec.storeId, tier: rec.tier, status: '已收档',
      startDay: rec.startDay, endDay: rec.endDay, doneDay: doneDay, cost: rec.cost,
      traffic: rec.traffic, weak: rec.weak, ratingDelta: ratingDelta,
    };
    n.history.push(hist);
    if (n.history.length > P.nightHistoryCap) n.history.splice(0, n.history.length - P.nightHistoryCap);
    var name = (store && store.name) || '门店';
    var note = name + '的晚档收档了（' + t.name + '，花了 ' + _soMoney(rec.cost) + '）。' +
      (ratingDelta > 0
        ? '夜里客人吃得顺心，记着这家店开得晚，评分好了一点；店里人熬了几天，慢慢缓回来。'
        : ratingDelta < 0
          ? '店里状态没跟上，夜里客人等得久，评分受了一点影响；先把店里稳下来再开宵夜。'
          : '夜里照常散了；店里人熬了几天，慢慢缓回来。');
    _soLog('nightDone', store || { id: rec.storeId, name: name }, note, doneDay);
    _soFeed(note);
    _soEmit('nightDone', store || { id: rec.storeId });
    done.push(rec.storeId);
  });
  return done;
}
/* 单店详情里的晚档一节：开着/冷却/可开三种样子，价钱与预计
 * 好处、熬夜代价、状态跟不上的折扣都摆明处。 */
function _soNightHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var late = storeNightPlan(store, 'late');
  var night = storeNightPlan(store, 'night');
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">给' +
    _soEsc(store.name || '这家店') + '开一周晚档</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (late.active) {
    var rec = late.active, t = P.nightTiers[rec.tier];
    var left = Math.max(0, rec.endDay - day + 1);
    html += '<b>晚档正开着 · 还剩 ' + left + ' 天</b>（' + t.name + '：' + _soEsc(t.desc) +
      '），' + _soDate(rec.endDay) + '收档。这几天晚来的客人多约 ' +
      Math.round((rec.traffic - 1) * 100) + '%，店里人夜里辛苦一些，满意度会小幅承压、' +
      '人也累一些，收档后慢慢缓回来。这次花了 ' + _soMoney(rec.cost) + '。';
  } else {
    html += '延时到十一点 ' + _soMoney(late.cost) + '（' + _soEsc(P.nightTiers.late.desc) +
      '），宵夜档到凌晨一点 ' + _soMoney(night.cost) + '（' + _soEsc(P.nightTiers.night.desc) +
      '），都是连开 ' + late.days + ' 天。延时晚来的客人预计多约 ' + late.trafficPct +
      '%，宵夜档多约 ' + night.trafficPct + '%；店里人夜里辛苦一些，满意度小幅承压、人也累一些。' +
      (late.weak
        ? '眼下店里人状态没跟上（平均满意度 ' + late.avgSat + ' 分），深夜招呼不过来，' +
          '来客增益只兑现一半，先让大家缓缓再开更划算。'
        : '收档时店里状态好，夜里客人记着好，评分会好一点；状态差还硬开宵夜，评分要受影响。') +
      '一家店 ' + P.nightCooldownDays + ' 天开一轮，全公司同时至多 ' + P.nightMaxConcurrent + ' 家。';
    if (!late.ok && late.reason) html += '<br>' + _soEsc(late.reason);
  }
  html += '</div><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
    '<button id="sdNightLateBtn" class="actBtn" style="min-height:44px">延时到十一点 · 花 ' +
    _soMoney(late.cost) + ' · 连开 ' + late.days + ' 天</button>' +
    '<button id="sdNightNightBtn" class="actBtn" style="min-height:44px">宵夜档到凌晨一点 · 花 ' +
    _soMoney(night.cost) + ' · 连开 ' + night.days + ' 天</button></div>';
  return html;
}

/* ================= 单店排班定档（v3.16） =================
 * Gemini 顾问给了三个方向（排班人效/突击巡检/菜单毛利工程），
 * 巡检食安与菜单分级店里已有现成的，排班只有概览没人能定，
 * 所以采纳排班这条并按店里实情调整：不做逐时段手动排班
 * （老板定松紧、店长排班次），不压榨到违法的档位，精简只
 * 少排兼职工时。状态挂 GAME.state.storeops.roster（懒种子）：
 * 没定过档就没有这个字段，看详情/算来客/预检都不替它建档，
 * 开局数字逐位不变；旧档缺字段自愈，坏记录洗掉，记录有界。 */
function _soRosterPeek() {
  var st = _soPeekState();
  return (st && st.roster && typeof st.roster === 'object' && !Array.isArray(st.roster))
    ? st.roster : null;
}
function _soRosterRecOk(rec) {
  return !!(_soIsObj(rec) && rec.storeId != null && _soRosterMode(rec.mode) &&
    typeof rec.sinceDay === 'number' && isFinite(rec.sinceDay) &&
    typeof rec.lastSettleDay === 'number' && isFinite(rec.lastSettleDay));
}
function _soRosterClean(prune) {
  var P = STOREOPS_PARAMS;
  var st = storeOpsState();
  if (!_soIsObj(st.roster)) st.roster = { seq: 0, byStore: {}, history: [] };
  var r = st.roster;
  r.seq = _soSeqClean(r.seq);
  if (!_soIsObj(r.byStore)) r.byStore = {};
  if (!Array.isArray(r.history)) r.history = [];
  var known = _soKnownStores(prune);
  r.byStore = _soBoundKeys(r.byStore, known);
  Object.keys(r.byStore).forEach(function (k) {
    var rec = r.byStore[k];
    if (!_soRosterRecOk(rec) || String(rec.storeId) !== String(k) ||
        (known && !known[k]) || rec.sinceDay < 0 ||
        rec.sinceDay > storeOpsDay()) { /* 定档日在将来是串档 */
      delete r.byStore[k]; return;
    }
    rec.sinceDay = Math.floor(rec.sinceDay);
    /* 已结算日不许跑到将来、也不许早于定档日太多，免得补结
     * 一大笔没排过的日子；至多回补一年。 */
    rec.lastSettleDay = _soClamp(Math.floor(rec.lastSettleDay),
      Math.max(rec.sinceDay, storeOpsDay() - 366), storeOpsDay());
    rec.settledDays = _soClamp(Math.floor(_soNum(rec.settledDays, 0)), 0, 3660);
    rec.reviewed = rec.reviewed === true;
    r.byStore[k] = _soPickRec(rec,
      ['storeId', 'mode', 'sinceDay', 'lastSettleDay', 'settledDays', 'reviewed']);
  });
  r.history = r.history.slice(-P.rosterHistoryCap).filter(function (h) {
    return _soIsObj(h) && _soRosterMode(h.fromMode) && _soRosterMode(h.toMode) &&
      typeof h.day === 'number' && isFinite(h.day) && h.day >= 0 &&
      h.day <= storeOpsDay() + 3660;
  }).map(function (h) {
    return { storeId: h.storeId, fromMode: h.fromMode, toMode: h.toMode,
      day: Math.floor(h.day) };
  });
  return r;
}
function _soRosterState() { return _soRosterClean(false); }
/* 只读当前档（不建档）：没定过就是标准档。 */
function _soRosterRecOf(storeId) {
  var r = _soRosterPeek();
  if (!r || !_soIsObj(r.byStore)) return null;
  var rec = r.byStore[String(storeId)];
  return _soRosterRecOk(rec) ? rec : null;
}
function _soRosterDailyDelta(store, mode) {
  if (!_soRosterMode(mode)) return 0;
  return STOREOPS_PARAMS.rosterModes[mode].perSeatDay * _soSeatsCapped(store);
}
/* 第 1 天是周一（2026 年 5 月 4 日），周六周日算周末。 */
function _soRosterIsWeekend(day) {
  var d = Math.floor(_soNum(day, storeOpsDay()));
  return ((d - 1) % 7 + 7) % 7 >= 5;
}
function _soRosterTrafficFactor(store, day) {
  var P = STOREOPS_PARAMS;
  if (!store || _soStatus(store) !== '营业中') return 1;
  var rec = _soRosterRecOf(store.id);
  if (!rec || rec.mode === 'standard') return 1;
  var d = (typeof day === 'number' && isFinite(day)) ? Math.floor(day) : storeOpsDay();
  if (d <= rec.sinceDay) return 1; /* 定档明天起生效，今天照旧排 */
  var t = P.rosterModes[rec.mode];
  return _soClamp(_soRosterIsWeekend(d) ? t.trafficWeekend : t.trafficWeekday,
    P.rosterTrafficMin, P.rosterTrafficMax);
}
function storeRosterOf(storeOrId) {
  var store = _soResolveListedStore(storeOrId);
  if (!store) return null;
  var rec = _soRosterRecOf(store.id);
  var mode = rec ? rec.mode : 'standard';
  var t = STOREOPS_PARAMS.rosterModes[mode];
  return { storeId: store.id, mode: mode, modeName: t.name, modeDesc: t.desc,
    sinceDay: rec ? rec.sinceDay : null,
    effectiveDay: rec ? rec.sinceDay + 1 : null,
    settledDays: rec ? _soClamp(Math.floor(_soNum(rec.settledDays, 0)), 0, 3660) : 0,
    dailyDelta: _soRosterDailyDelta(store, mode) };
}
/* 定档预检（纯读，不动钱不动店不建档）：每天多花/省多少、平日
 * 与周末来客差多少、按眼下日营收粗算值不值、店里人心气如何，
 * 一次算清，界面与真定档共用。 */
function storeRosterPlan(storeOrId, mode) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveListedStore(storeOrId);
  var day = storeOpsDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day, mode: mode || '' };
  if (!_soRosterMode(mode)) {
    return { ok: false, reason: '先定个排法：精简、标准，还是充足。', day: day,
      storeId: store.id, storeName: store.name || '', mode: mode || '' };
  }
  var cur = storeRosterOf(store);
  var t = P.rosterModes[mode];
  var dailyDelta = _soRosterDailyDelta(store, mode);
  var revenue = Math.max(0, _soNum(store.revenue, 0));
  var seats = _soSeatsCapped(store);
  var avgSat = _soNightAvgSat(store.id);
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    mode: mode, modeName: t.name, modeDesc: t.desc,
    currentMode: cur.mode, currentModeName: cur.modeName, sinceDay: cur.sinceDay,
    effectiveDay: day + 1, seats: seats, dailyDelta: dailyDelta,
    weeklyDelta: dailyDelta * 7,
    trafficWeekday: t.trafficWeekday, trafficWeekend: t.trafficWeekend,
    trafficWeekdayPct: Math.round((t.trafficWeekday - 1) * 100),
    trafficWeekendPct: Math.round((t.trafficWeekend - 1) * 100),
    satPerDay: t.satPerDay, revenue: revenue,
    revenuePerSeat: seats > 0 ? Math.round(revenue / seats) : 0,
    /* 按眼下日营收粗算：来客差带来的营收差，减去工时差。
     * 是营收不是利润，界面明说粗算，不冒充净赚。 */
    estRevWeekday: Math.round(revenue * (t.trafficWeekday - 1)),
    estRevWeekend: Math.round(revenue * (t.trafficWeekend - 1)),
    crewCount: _soAnnivCrew(store.id).length, avgSat: avgSat,
    weak: avgSat != null && avgSat < P.rosterWeakSatLine,
    health: _soNum(store.health, 0), rating: _soNum(store.rating, 0),
    cash: _soCash(), cooldownLeft: 0,
    commitment14: Math.max(0, dailyDelta) * P.rosterReviewDays,
  };
  plan.estNetWeekday = plan.estRevWeekday - dailyDelta;
  plan.estNetWeekend = plan.estRevWeekend - dailyDelta;
  if (mode === cur.mode) {
    plan.ok = false;
    plan.reason = '这家店眼下就是' + cur.modeName + '，不用重复定。';
    return plan;
  }
  if (_soRenoing(store) || store.designProject) {
    plan.ok = false;
    plan.reason = '这家店正施工，客人进不来，等重新开业稳下来再定排班。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先恢复营业、稳下来，再定排班。';
    return plan;
  }
  if (cur.sinceDay != null && day - cur.sinceDay < P.rosterChangeCooldownDays) {
    plan.cooldownLeft = P.rosterChangeCooldownDays - (day - cur.sinceDay);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(cur.sinceDay) + '刚改过排班，店长刚把班次排顺，' +
      '再过 ' + plan.cooldownLeft + ' 天（满 ' + P.rosterChangeCooldownDays +
      ' 天）再改，免得班表天天变、店员没法安排日子。';
    return plan;
  }
  return plan;
}
/* 定档：预检通过才落档，明天起生效。充足档先过大事那道门
 * （按排满 14 天的工时钱算承诺），被拦整笔不动：不落档、
 * 不动钱。定档当天不扣不省，钱从生效那天起按天真走。 */
function storeRosterSet(storeOrId, mode, opts) {
  var plan = storeRosterPlan(storeOrId, mode);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  /* 改档前先把旧档未结的工时钱结清到今天，不白干也不白省 */
  try { _soRosterTick(plan.day); } catch (e) {}
  if (plan.commitment14 > 0) {
    var gate = _soActivityMajorGate(opts, plan.commitment14,
      '给' + plan.storeName + '定充足排班');
    if (gate) {
      return { ok: false, reason: gate.reason, plan: plan,
        needFounderConfirm: !!gate.needFounderConfirm,
        blockedBy: gate.blockedBy, majorKind: gate.majorKind,
        amountYuan: gate.amountYuan };
    }
  }
  var store = _soResolveListedStore(storeOrId);
  var r = _soRosterState();
  r.seq++;
  var rec = { storeId: store.id, mode: mode, sinceDay: plan.day,
    lastSettleDay: plan.day, settledDays: 0, reviewed: false };
  _soSetKey(r.byStore, String(store.id), rec);
  r.history.push({ storeId: store.id, fromMode: plan.currentMode,
    toMode: mode, day: plan.day });
  if (r.history.length > STOREOPS_PARAMS.rosterHistoryCap) {
    r.history.splice(0, r.history.length - STOREOPS_PARAMS.rosterHistoryCap);
  }
  var moneyText = plan.dailyDelta > 0
    ? '每天多花 ' + _soMoney(plan.dailyDelta) + ' 兼职工时钱'
    : plan.dailyDelta < 0
      ? '每天省 ' + _soMoney(-plan.dailyDelta) + ' 兼职工时钱'
      : '工时钱照旧';
  var note = (store.name || '门店') + '排班改成' + plan.modeName + '了（' +
    plan.modeDesc + '），' + _soDate(plan.effectiveDay) + '起生效，' + moneyText +
    '；平日来客预计' + (plan.trafficWeekdayPct === 0 ? '照旧'
      : (plan.trafficWeekdayPct > 0 ? '多约 ' : '少约 ') +
        Math.abs(plan.trafficWeekdayPct) + '%') +
    '，周末' + (plan.trafficWeekendPct === 0 ? '照旧'
      : (plan.trafficWeekendPct > 0 ? '多约 ' : '少约 ') +
        Math.abs(plan.trafficWeekendPct) + '%') + '。';
  _soLog('rosterSet', store, note);
  _soFeed(note);
  _soEmit('rosterSet', store);
  return { ok: true, plan: plan, roster: rec, note: note };
}
/* 店里人的心气与疲劳按天真落（充足人手足、大家松一口气；
 * 精简高峰紧、大家累一些），同一口径封顶封底。 */
function _soRosterApplyCrew(storeId, days, mode) {
  var P = STOREOPS_PARAMS, t = P.rosterModes[mode];
  if (!t || !(days > 0) || (t.satPerDay === 0 && t.fatiguePerDay === 0)) return 0;
  var crew = _soAnnivCrew(storeId);
  crew.forEach(function (e) {
    e.satisfaction = _soClamp(
      Math.round((e.satisfaction + t.satPerDay * days) * 10) / 10,
      P.rosterSatMin, P.rosterSatMax);
    if (typeof e.fatigue === 'number' && isFinite(e.fatigue)) {
      e.fatigue = _soClamp(Math.round((e.fatigue + t.fatiguePerDay * days) * 10) / 10, 0, 100);
    }
  });
  return crew.length;
}
function _soRosterMoney(amount, memo) {
  /* amount>0 多花（真扣），amount<0 省下（真回账）；扣不动返回 false */
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.mut || !GAME.mut.money) return false;
    if (amount > 0) {
      return !!GAME.mut.money.spend(amount, memo,
        { acct: 'labor', bizRef: { type: 'storeops' } });
    }
    if (amount < 0) {
      return !!GAME.mut.money.earn(-amount, memo,
        { acct: 'labor', bizRef: { type: 'storeops' } });
    }
  } catch (e) { return false; }
  return true;
}
/* 日推进结算排班：生效后每过一天，工时差额真进真出、心气
 * 疲劳真落；跳天逐天补齐（至多回补一年），重复 tick 靠
 * lastSettleDay 不重复结。充足档哪天钱发不出来，当天自动
 * 回标准档并明说，那天起不再多花。店没营业的日子不排班、
 * 不结钱，日子照常走过，复业不补扣停业那截。一档排满
 * 14 天结一次评分账，只结一次。 */
function _soRosterTick(day) {
  var P = STOREOPS_PARAMS;
  var done = [];
  if (!_soRosterPeek()) return done;
  var r = _soRosterState();
  Object.keys(r.byStore).forEach(function (k) {
    var rec = r.byStore[k];
    var store = _soStoreById(rec.storeId);
    if (!store) return;
    var from = Math.max(rec.lastSettleDay, rec.sinceDay);
    if (day <= from) return;
    var to = Math.min(day, from + 366);
    var open = _soStatus(store) === '营业中' && !_soRenoing(store);
    var settled = 0, downgraded = false, modeBefore = rec.mode;
    if (open && rec.mode !== 'standard') {
      var daily = _soRosterDailyDelta(store, rec.mode);
      for (var d = from + 1; d <= to; d++) {
        var memo = (store.name || '门店') + P.rosterModes[rec.mode].name +
          (daily > 0 ? '多排的兼职工时钱' : '少排兼职工时省下的钱');
        if (!_soRosterMoney(daily, memo)) {
          /* 工时钱发不出来：回标准档，明说，不欠店员的钱 */
          var backNote = (store.name || '门店') + '账上现金不够付充足排班的' +
            '兼职工时钱，排班先回标准档，店员的工时钱不欠着；' +
            '等现金宽裕了再加人手。';
          rec.mode = 'standard';
          rec.sinceDay = d - 1;
          rec.settledDays = 0;
          rec.reviewed = false;
          downgraded = true;
          _soLog('rosterBack', store, backNote, d);
          _soFeed(backNote);
          _soEmit('rosterBack', store);
          break;
        }
        settled++;
      }
      /* 心气按已付天数的档位落：中途回标准档也不吞已付那截 */
      if (settled > 0) _soRosterApplyCrew(rec.storeId, settled, modeBefore);
    } else if (open) {
      settled = to - from;
    }
    rec.settledDays = downgraded ? 0 : _soClamp(
      Math.floor(_soNum(rec.settledDays, 0)) + settled, 0, 3660);
    rec.lastSettleDay = to;
    /* 排满 14 天结评分账：只结一次，跳天也落在排满那天 */
    if (!rec.reviewed && rec.mode !== 'standard' &&
        rec.settledDays >= P.rosterReviewDays && open) {
      rec.reviewed = true;
      var avgSat = _soNightAvgSat(rec.storeId);
      var health = _soNum(store.health, 0);
      var delta = 0;
      if (rec.mode === 'full' && (avgSat == null || avgSat >= 50)) {
        delta = P.rosterRatingDelta;
      } else if (rec.mode === 'lean' &&
          !(health >= P.rosterLeanHoldHealth &&
            (avgSat == null || avgSat >= P.rosterLeanHoldSat))) {
        delta = -P.rosterRatingDelta;
      }
      if (delta !== 0) {
        store.rating = _soClamp(_soR2(_soNum(store.rating, 0) + delta), 2.5, 5);
      }
      var reviewDay = rec.sinceDay + P.rosterReviewDays;
      var note = (store.name || '门店') + P.rosterModes[rec.mode].name +
        '排满两周了。' + (delta > 0
          ? '高峰有人手招呼，客人等得少、吃得顺心，评分好了一点。'
          : delta < 0
            ? '高峰人手紧，客人等得久了些，评分受了一点影响；' +
              '省下的工时钱和丢掉的客人，哪头划算得掂量。'
            : '店里人硬是撑住了，客人没觉得慢，评分照旧。');
      _soLog('rosterReview', store, note, reviewDay);
      _soFeed(note);
      _soEmit('rosterReview', store);
      done.push(rec.storeId);
    }
  });
  return done;
}
/* 单店详情里的排班一节：三档分段选择 + 选中档的人效账预览。
 * 点档位先看账（每天钱、平日/周末来客、粗算净差），再点
 * 定档才真改；眼下这档标明，改不了的原因摆明处。 */
function _soRosterHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var cur = storeRosterOf(store);
  var plans = {
    lean: storeRosterPlan(store, 'lean'),
    standard: storeRosterPlan(store, 'standard'),
    full: storeRosterPlan(store, 'full'),
  };
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">这家店的排班松紧</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">眼下是<b>' +
    cur.modeName + '</b>' +
    (cur.sinceDay != null ? '（' + _soDate(cur.sinceDay + 1) + '起，已排 ' +
      cur.settledDays + ' 天）' : '，照平常的排法') +
    '。定档明天起生效，一直排到改档为止；改档至少隔 ' +
    P.rosterChangeCooldownDays + ' 天。</div>';
  html += '<div role="group" aria-label="排班档位" style="margin-top:8px;display:flex;' +
    'gap:0;flex-wrap:wrap;border:1px solid rgba(255,255,255,.18);border-radius:10px;' +
    'overflow:hidden;max-width:560px">';
  ['lean', 'standard', 'full'].forEach(function (mode, i) {
    var t = P.rosterModes[mode];
    var isCur = mode === cur.mode;
    html += '<button type="button" id="sdRoster' +
      (mode === 'lean' ? 'Lean' : mode === 'full' ? 'Full' : 'Standard') +
      'Btn" aria-pressed="' + (isCur ? 'true' : 'false') + '" ' +
      'style="flex:1 1 150px;min-height:52px;padding:8px 10px;cursor:pointer;' +
      'border:0;' + (i > 0 ? 'border-left:1px solid rgba(255,255,255,.14);' : '') +
      'background:' + (isCur ? 'rgba(201,162,75,.28)' : 'rgba(255,255,255,.04)') + ';' +
      'color:inherit;font:inherit;text-align:left">' +
      '<span style="display:block;font-size:13px;font-weight:900">' + t.name +
      (isCur ? ' · 眼下' : '') + '</span>' +
      '<span style="display:block;font-size:11.5px;opacity:.78;line-height:1.5">' +
      _soEsc(t.desc) + '</span></button>';
  });
  html += '</div>';
  html += '<div id="sdRosterPreview" aria-live="polite" style="margin-top:8px;' +
    'font-size:12.5px;line-height:1.8">' +
    _soRosterPreviewText(store, plans[cur.mode === 'standard' ? 'full' : cur.mode]) +
    '</div>';
  html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<button type="button" id="sdRosterSetBtn" class="actBtn" style="min-height:44px">' +
    '就按预览这档排 · 明天起生效</button>' +
    '<span style="font-size:11.5px;opacity:.75">先点档位看账，定档才真改；' +
    '充足档排满两周的工时钱满了大事那条线，会先请老板拍板。</span></div>';
  return html;
}
function _soRosterPreviewText(store, plan) {
  if (!plan) return '';
  var moneyText = plan.dailyDelta > 0
    ? '每天多花 ' + _soMoney(plan.dailyDelta)
    : plan.dailyDelta < 0
      ? '每天省 ' + _soMoney(-plan.dailyDelta)
      : '工时钱照旧';
  function pctText(p) {
    return p === 0 ? '照旧' : (p > 0 ? '多约 ' : '少约 ') + Math.abs(p) + '%';
  }
  function netText(n) {
    return (n >= 0 ? '约多 ' : '约少 ') + _soMoney(Math.abs(n));
  }
  var text = '<b>' + plan.modeName + '</b>：' + moneyText +
    '（一周 ' + (plan.weeklyDelta === 0 ? '照旧'
      : (plan.weeklyDelta > 0 ? '多花 ' : '省 ') +
        _soMoney(Math.abs(plan.weeklyDelta))) + '），平日来客' +
    pctText(plan.trafficWeekdayPct) + '、周末来客' +
    pctText(plan.trafficWeekendPct) + '。按眼下日营收 ' +
    _soMoney(plan.revenue) + ' 粗算，平日营收差减工时差' +
    netText(plan.estNetWeekday) + '、周末' + netText(plan.estNetWeekend) +
    '（营收不是利润，只作掂量）。';
  if (plan.mode === 'lean') {
    text += '店里人高峰更累，心气慢慢往下走；排满两周客人等得久，评分要受一点影响' +
      (plan.weak ? '。眼下店里人平均满意度只有 ' + plan.avgSat +
        ' 分，再精简怕是有人要走' : '') + '。';
  } else if (plan.mode === 'full') {
    text += '店里人松一口气，心气慢慢往上走；排满两周客人吃得顺心，评分会好一点。' +
      (plan.revenuePerSeat > 0 && plan.revenuePerSeat < 70
        ? '这家店每个座位一天营收约 ' + _soMoney(plan.revenuePerSeat) +
          '，不算高，加人手未必划算。' : '');
  } else {
    text += '回到平常排法，不多花也不省，客人照旧。';
  }
  if (!plan.ok && plan.reason) text += '<br>' + _soEsc(plan.reason);
  return text;
}

/* 三活动开办现金进大事聚合口径（v2.91，补 v2.89 遗留）：
 * 老客答谢周（v2.86）/员工家属日（v2.87）/社区试吃日
 * （v2.88）都是老板亲手拍板的投入，与品牌现金出口
 * （v2.82）、手动巡检费（v2.83）、迎检演练费（v2.84）
 * 同走 'invest' 一类——满线先上董事会表决、退居二线
 * 亲手拍板、近 30 天同类投入加起来满线也一样，拆到
 * 多家店一家一家办也累计，绕不过大事线。被拦整笔不
 * 动：不扣钱、不落活动记录、不动店员满意度。付款失
 * 败回滚凭据、成功 commit 进聚合账。办着的日子里日
 * 推进结算（满意度/营收采样/口碑收场）不花开办这笔
 * 钱，不在此门，不卡日推进。董事会那份不在场时退回
 * 只核创始人那道，与品牌/巡检那边同口径。what 只进
 * 被拦时的话里。 */
function _soActivityMajorGate(opts, cost, what) {
  what = what || '办这场活动';
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate('invest', cost, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: 'invest', amountYuan: cost,
        reason: '老板那边还没核对清楚，' + what + '这笔钱先放一放，核对完再办。' };
    }
  }
  if (opts && opts.founderConfirmed) {
    /* 只看不办的核对不记账（v2.85 疑似2），真办才记这一笔 */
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
function _soActivityGateRollback(opts) {
  if (typeof governanceMajorGateRollback === 'function') {
    try { governanceMajorGateRollback(opts); } catch (e) {}
  }
}
function _soActivityGateCommit(opts) {
  if (typeof governanceMajorGateCommit === 'function') {
    try { governanceMajorGateCommit(opts); } catch (e) {}
  }
}
/* 被拦的回话：大事门的说法原样带回（needFounderConfirm/
 * blockedBy/聚合数都在），再附上这场的 plan 与花费，界面
 * 据此决定是请老板亲手确认再办、还是先上会。 */
function _soActivityGateBlocked(gateBlock, plan) {
  var out = {};
  Object.keys(gateBlock).forEach(function (k) { out[k] = gateBlock[k]; });
  out.ok = false;
  out.plan = plan;
  out.cost = plan.cost;
  return out;
}

/* ================= v2.86 单店老客答谢周 =================
 * 老板在单店详情里给一家店办一周老客答谢：简单办/热闹办
 * 两档，花费按座位数算、真扣现金（GAME.mut.money.spend，
 * 与店庆/晚档同一现金出口），连办 7 天老客人回访多一截
 * （只乘 storeOpsTrafficFactor 一处、封顶 +5%）。因果联动
 * 只走口碑一口：办完按这周真实营收比办之前涨了多少给
 * 口碑回馈（custAddImpulse 封顶 +1.5 分），老客回来得
 * 热络、生意真旺起来客人才记着好，生意没起来不硬涨；
 * 来客是这周的回访、口碑是往后的记性，不重复记同一笔。
 * 办着的日子店里人招呼老客忙，满意度按天小幅承压。
 * 状态挂 GAME.state.storeops.thanks（懒种子）：没办过就
 * 没有这个字段，预检/看详情/算来客都不替它建档，开局
 * 数字逐位不变；旧档缺字段自愈，坏记录洗掉，记录有界。
 * 60 天冷却 + 全公司同时至多 3 家；与店庆、团餐包场、
 * 晚档、施工撞期都办不了。 */
function _soThanksPeek() {
  var st = _soPeekState();
  return (st && st.thanks && typeof st.thanks === 'object') ? st.thanks : null;
}
function _soThanksRecOk(rec) {
  return !!(_soIsObj(rec) && rec.storeId != null && _soThanksTier(rec.tier) &&
    typeof rec.startDay === 'number' && isFinite(rec.startDay) &&
    typeof rec.endDay === 'number' && isFinite(rec.endDay) && rec.endDay >= rec.startDay);
}
/* 未办完的答谢周记录（装修/设计/店庆/团餐/晚档预检互斥用，只读不建档） */
function _soThanksPendingOf(storeId) {
  var a = _soThanksPeek();
  if (!a || !_soIsObj(a.active)) return null;
  var rec = a.active[String(storeId)];
  return (_soThanksRecOk(rec) && rec.startDay <= storeOpsDay()) ? rec : null; /* 未来在途不拦装修（同 v2.85 B3） */
}
function _soThanksCost(store, tier) {
  var P = STOREOPS_PARAMS;
  if (!_soThanksTier(tier)) return 0;
  var t = P.thanksTiers[tier];
  return Math.ceil((t.base + _soSeatsCapped(store) * t.perSeat) / P.thanksCostRound) * P.thanksCostRound;
}
/* 洗净答谢周状态（会写回）：坏记录丢弃、数值钳制、历史有界；
 * prune=true（读档恢复时）再把不在当前门店表里的记录清掉防串档。 */
function _soThanksClean(prune) {
  var P = STOREOPS_PARAMS;
  var st = storeOpsState();
  if (!_soIsObj(st.thanks)) {
    st.thanks = { seq: 0, active: {}, lastStart: {}, history: [] };
  }
  var a = st.thanks;
  a.seq = _soSeqClean(a.seq);
  if (!a.active || typeof a.active !== 'object' || Array.isArray(a.active)) a.active = {};
  if (!a.lastStart || typeof a.lastStart !== 'object' || Array.isArray(a.lastStart)) a.lastStart = {};
  if (!Array.isArray(a.history)) a.history = [];
  var known = _soKnownStores(prune);
  a.active = _soBoundKeys(a.active, known);
  a.lastStart = _soBoundKeys(a.lastStart, known);
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    if (!_soThanksRecOk(rec) || String(rec.storeId) !== String(k) || (known && !known[k]) ||
        rec.startDay < 0 || rec.startDay > storeOpsDay()) { /* 开办日在将来是串档（同 v2.85 B3） */
      delete a.active[k]; return;
    }
    var t = P.thanksTiers[rec.tier];
    /* 时长与花费按档位/座位复算：改坏的 endDay 不能答谢十年、
     * 改坏的 cost 不能冒充真花过、改坏的来客增益不能超档位 */
    rec.startDay = Math.floor(rec.startDay);
    rec.endDay = rec.startDay + t.days - 1;
    rec.avgSat = (typeof rec.avgSat === 'number' && isFinite(rec.avgSat))
      ? _soClamp(rec.avgSat, 0, 100) : null;
    /* 弱状态以开办时平均满意度为准，减半清洗时落实（v2.89 A4） */
    rec.weak = rec.avgSat != null ? rec.avgSat < P.thanksWeakSatLine : !!rec.weak;
    rec.traffic = _soClamp(_soNum(rec.traffic, t.traffic), 1,
      rec.weak ? 1 + (t.traffic - 1) * P.thanksWeakGainMul : t.traffic);
    var store = _soStoreById(rec.storeId);
    rec.cost = store ? _soThanksCost(store, rec.tier)
      : _soClamp(Math.max(0, _soNum(rec.cost, 0)), 0,
          Math.ceil((t.base + P.designSeatsMax * t.perSeat) / P.thanksCostRound) * P.thanksCostRound);
    rec.baselineRev = _soClamp(Math.max(0, _soNum(rec.baselineRev, 0)), 0, 1e9);
    /* 营收采样水位与已采天数分开钳：水位不超已走过的日子，
     * 已采天数不超水位，改坏的 revSum 不能刷出口碑来 */
    rec.revThrough = _soClamp(Math.floor(_soNum(rec.revThrough, 0)), 0,
      Math.min(t.days, Math.max(0, storeOpsDay() - rec.startDay)));
    rec.revDays = _soClamp(Math.floor(_soNum(rec.revDays, 0)), 0, rec.revThrough);
    rec.revSum = rec.revDays > 0
      ? _soClamp(Math.max(0, _soNum(rec.revSum, 0)), 0,
          rec.revDays * Math.max(rec.baselineRev, 0) * 3 + rec.revDays * 100000)
      : 0;
    if (typeof rec.satThrough !== 'number' || !isFinite(rec.satThrough)) rec.satThrough = rec.startDay - 1;
    rec.satThrough = _soClamp(Math.floor(rec.satThrough), rec.startDay - 1, rec.endDay);
    a.active[k] = _soPickRec(rec, ['id', 'storeId', 'tier', 'status', 'startDay', 'endDay', 'cost', 'traffic', 'avgSat', 'weak', 'baselineRev', 'revSum', 'revDays', 'revThrough', 'satThrough']);
  });
  /* 同时在办的店数有界：残缺档塞再多也只留开办最早的几家 */
  _soTrimActive(a.active, P.thanksMaxConcurrent, 'startDay', 'endDay');
  Object.keys(a.lastStart).forEach(function (k) {
    if (typeof a.lastStart[k] !== 'number' || !isFinite(a.lastStart[k]) || (known && !known[k]) ||
        a.lastStart[k] < 0 || a.lastStart[k] > storeOpsDay()) {
      delete a.lastStart[k]; /* 冷却起点在将来是串档，不等 9.99 亿天（同 v2.85 B3） */
    } else a.lastStart[k] = Math.floor(a.lastStart[k]);
  });
  var lk = Object.keys(a.lastStart);
  if (lk.length > 200) {
    lk.sort(function (x, y) { return a.lastStart[x] - a.lastStart[y]; });
    lk.slice(0, lk.length - 200).forEach(function (k) { delete a.lastStart[k]; });
  }
  a.history = _soCleanHistory(a.history, P.thanksHistoryCap);
  return a;
}
function _soThanksState() { return _soThanksClean(false); }
/* 答谢周这几天忙，店员满意度承压：同一口径（5–98 分）真扣到人头上。 */
function _soThanksApplySat(storeId, drop) {
  if (!(drop > 0)) return 0;
  var P = STOREOPS_PARAMS, crew = _soAnnivCrew(storeId);
  crew.forEach(function (e) {
    e.satisfaction = _soClamp(Math.round((e.satisfaction - drop) * 10) / 10,
      P.thanksSatMin, P.thanksSatMax);
  });
  return crew.length;
}
/* 眼下正办着答谢周的店数（只读，不建档）：过期的记录不占名额。 */
function _soThanksActiveCount(day) {
  var a = _soThanksPeek();
  if (!a || !a.active || typeof a.active !== 'object') return 0;
  var n = 0;
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    if (_soThanksRecOk(rec) && day >= rec.startDay && day <= rec.endDay) n++;
  });
  return n;
}
function _soThanksActiveOf(storeId, day) {
  var a = _soThanksPeek();
  if (!a || !a.active || typeof a.active !== 'object') return null;
  var rec = a.active[String(storeId)];
  return (_soThanksRecOk(rec) && day >= rec.startDay && day <= rec.endDay) ? rec : null;
}
/* 答谢周来客系数：只供 storeOpsTrafficFactor 乘入这一处，封顶 +5%；
 * 没办/不在办着的日子里恒 1（只读，不建档）。店没在营业老客也进不来。 */
function _soThanksTrafficFactor(store, day) {
  if (!store) return 1;
  if (_soStatus(store) !== '营业中') return 1;
  var rec = _soThanksActiveOf(store.id, day);
  if (!rec) return 1;
  return _soClamp(_soNum(rec.traffic, STOREOPS_PARAMS.thanksTiers[rec.tier].traffic),
    1, STOREOPS_PARAMS.thanksTrafficCap);
}
/* 答谢周预检（纯读，不动钱不动店不建档）：花费/办几天/预计
 * 回访/店员要忙到什么程度/口碑说法一次算清，界面与真办理共用。 */
function storeThanksPlan(storeOrId, tier) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveListedStore(storeOrId); /* 认门店表真店（v2.89 A1） */
  var day = storeOpsDay();
  var t = _soThanksTier(tier) ? P.thanksTiers[tier] : null;
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day, tier: tier || '' };
  if (!t) {
    return { ok: false, reason: '先定个办法：简单办还是热闹办。', day: day,
      storeId: store.id, storeName: store.name || '', tier: tier || '' };
  }
  var cost = _soThanksCost(store, tier);
  var a = _soThanksPeek();
  var lastStart = (a && a.lastStart && typeof a.lastStart[String(store.id)] === 'number' &&
      isFinite(a.lastStart[String(store.id)]) && a.lastStart[String(store.id)] <= day)
    ? a.lastStart[String(store.id)] : null; /* 未来冷却起点不认（同 v2.85 B3） */
  /* 因果链（v2.89）：店里人眼下心气低，招呼老客不过来，来客
   * 增益只兑现一半（与家属日/晚档同一口径）；忙还是照样忙，
   * 满意度承压不打折。读不到店员名单不编心气，照旧足额。 */
  var avgSat = _soNightAvgSat(store.id);
  var weak = avgSat != null && avgSat < P.thanksWeakSatLine;
  var traffic = Math.round((1 + (t.traffic - 1) * (weak ? P.thanksWeakGainMul : 1)) * 10000) / 10000;
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    tier: tier, tierName: t.name, tierDesc: t.desc, cost: cost, days: t.days,
    startDay: day, endDay: day + t.days - 1,
    traffic: traffic, trafficPct: Math.round((traffic - 1) * 100),
    satDropPerDay: t.satDropPerDay, satDropTotal: Math.round(t.satDropPerDay * t.days * 10) / 10,
    crewCount: _soAnnivCrew(store.id).length, avgSat: avgSat, weak: weak,
    baselineRev: Math.max(0, _soNum(store.revenue, 0)), repMax: P.thanksRepCap,
    cash: _soCash(), cashAfter: _soCash() - cost,
    lastStartDay: lastStart, cooldownLeft: 0,
    activeCount: _soThanksActiveCount(day), maxConcurrent: P.thanksMaxConcurrent,
    active: _soThanksActiveOf(store.id, day),
  };
  if (plan.active) {
    plan.ok = false;
    plan.reason = '这家店正办着老客答谢周（' + P.thanksTiers[plan.active.tier].name + '），' +
      _soDate(plan.active.endDay) + '答谢完，先把这一周办好，不重复收费。';
    return plan;
  }
  var annivPending = _soAnnivPendingOf(store.id);
  if (annivPending && annivPending.endDay >= day && annivPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着店庆到' + _soDate(annivPending.endDay) + '，店里人已经够忙了，' +
      '店庆和答谢周叠在一起两头都招呼不好，等店庆热闹完再办答谢周。';
    return plan;
  }
  var banquetClash = _soBanquetClashDay(store.id, day, plan.endDay);
  if (banquetClash != null) {
    plan.ok = false;
    plan.reason = '这家店' + _soDate(banquetClash) + '订了团餐包场，那天座位都留给团餐客人了，' +
      '答谢周和包场撞在一起对不住老客，等这单办完再办答谢周。';
    return plan;
  }
  var nightPending = _soNightPendingOf(store.id);
  if (nightPending && nightPending.endDay >= day && nightPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正开着晚档到' + _soDate(nightPending.endDay) + '，店里人夜里已经够熬了，' +
      '答谢周和晚档叠在一起两头都招呼不好，等晚档收档再办答谢周。';
    return plan;
  }
  var kinClash = _soKinPendingOf(store.id);
  if (kinClash && kinClash.endDay >= day && kinClash.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店刚办完员工家属日，大家心气正热着到' + _soDate(kinClash.endDay) + '，' +
      '答谢周和家属日叠在一起两头都招呼不好，等这一周过完再办答谢周。';
    return plan;
  }
  var tasteClash = _soTastePendingOf(store.id);
  if (tasteClash && tasteClash.endDay >= day && tasteClash.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着社区试吃日到' + _soDate(tasteClash.endDay) + '，街坊邻居正往店里来，' +
      '答谢周和试吃日叠在一起两头都招呼不好，等试吃办完再办答谢周。';
    return plan;
  }
  if (_soRenoing(store) || store.designProject) {
    plan.ok = false;
    plan.reason = '这家店正施工，门口围着，办答谢周老客人也进不来，等重新开业稳下来再办。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再办答谢周。';
    return plan;
  }
  if (lastStart != null && day - lastStart < P.thanksCooldownDays) {
    plan.cooldownLeft = P.thanksCooldownDays - (day - lastStart);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(lastStart) + '刚办过老客答谢周，老客人的热乎劲还没散，再过 ' +
      plan.cooldownLeft + ' 天（满 ' + P.thanksCooldownDays + ' 天）再办下一周。';
    return plan;
  }
  if (plan.activeCount >= P.thanksMaxConcurrent) {
    plan.ok = false;
    plan.reason = '眼下已有 ' + plan.activeCount + ' 家店在办老客答谢周，人手和场面都铺不开；' +
      '全公司同时至多办 ' + P.thanksMaxConcurrent + ' 家，等一家答谢完再轮这家。';
    return plan;
  }
  if (plan.cash < cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，' + t.name + '要 ' + _soMoney(cost) +
      '，还差 ' + _soMoney(cost - plan.cash) + '，等现金宽裕些再办。';
    return plan;
  }
  return plan;
}
/* 开办：预检通过才真扣现金、挂上答谢日子；扣钱失败整笔拒绝、
 * 什么都不改（连答谢周状态都不建）。重复点在预检就被拦下。
 * 开办现金先过大事聚合门（v2.91，见 _soActivityMajorGate）：
 * 被拦整笔零副作用，opts.founderConfirmed 为老板亲手确认后再办。 */
function storeThanksStart(storeOrId, tier, opts) {
  opts = (opts && typeof opts === 'object') ? opts : {};
  var plan = storeThanksPlan(storeOrId, tier);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  if (!_soStartEnter('thanks', plan.storeId)) { /* 扣钱事件里重入不双扣（v2.89 A5） */
    return { ok: false, reason: '刚才那一下已经在办了，先等它办完，不重复收费。', plan: plan };
  }
  var gateBlock = _soActivityMajorGate(opts, plan.cost, '办老客答谢周');
  if (gateBlock) {
    _soStartLeave('thanks', plan.storeId);
    return _soActivityGateBlocked(gateBlock, plan);
  }
  var store = _soResolveListedStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '老客答谢周（' + plan.tierName + '）');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    _soActivityGateRollback(opts); /* 付款失败撤凭据，这笔不占聚合账 */
    _soStartLeave('thanks', plan.storeId);
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，' + plan.tierName +
      '要 ' + _soMoney(plan.cost) + '，没能办成。', plan: plan };
  }
  _soActivityGateCommit(opts); /* 钱付出去，聚合账这一笔销账落定 */
  var a = _soThanksState();
  a.seq++;
  var rec = {
    id: a.seq, storeId: store.id, tier: plan.tier, status: '办着',
    startDay: plan.startDay, endDay: plan.endDay, cost: plan.cost,
    traffic: plan.traffic, avgSat: plan.avgSat, weak: plan.weak,
    baselineRev: plan.baselineRev,
    revSum: 0, revDays: 0, revThrough: 0, satThrough: plan.startDay - 1,
  };
  _soSetKey(a.active, String(store.id), rec);
  _soSetKey(a.lastStart, String(store.id), plan.startDay);
  _soStartLeave('thanks', plan.storeId); /* 记录挂上，预检接管防重复 */
  /* 开办当天店里人就招呼起来了：满意度先承压一天，余下日子日推进补 */
  _soThanksApplySat(store.id, plan.satDropPerDay);
  rec.satThrough = plan.startDay;
  var note = (store.name || '门店') + '办起老客答谢周了（' + plan.tierName + '：' + plan.tierDesc + '），花了 ' +
    _soMoney(plan.cost) + '，连办 ' + plan.days + ' 天到' + _soDate(plan.endDay) +
    '，这几天老客人回访预计多约 ' + plan.trafficPct + '%，店里人招呼老客也忙一些。' +
    (plan.weak
      ? '店里人眼下心气低，招呼老客不过来，这次回访增益只兑现一半，先把大家的状态养回来。'
      : '') +
    '办完看这周真实生意：老客回来得热络，往后口碑好一点；生意没起来，口碑也不硬涨。';
  _soLog('thanksStart', store, note);
  _soFeed(note);
  _soEmit('thanksStart', store);
  return { ok: true, plan: plan, thanks: rec, note: note };
}
/* 日推进结算答谢周：忙碌日满意度按天承压（跳天补齐、封顶总
 * 天数）、真实营收按天记一笔，办完按营收涨幅给口碑回馈后
 * 收场。状态翻转保证只结算一次，重复 tick/读档补跑不重复
 * 扣分不重复涨口碑。店没在营业的日子不采营收、不扣满意度，
 * 日子照常走过，复业后不补记停业那截。 */
function _soThanksTick(day) {
  var P = STOREOPS_PARAMS;
  var done = [];
  if (!_soThanksPeek()) return done;
  var a = _soThanksState();
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    var t = P.thanksTiers[rec.tier];
    if (day < rec.startDay) return;
    var store = _soStoreById(rec.storeId);
    var open = !!(store && _soStatus(store) === '营业中');
    var satTo = Math.min(day, rec.endDay);
    if (satTo > rec.satThrough) {
      if (open) _soThanksApplySat(rec.storeId, t.satDropPerDay * (satTo - rec.satThrough));
      rec.satThrough = satTo;
    }
    /* 真实营收：办着的日子里每天记一笔（至多记满天数）。跳天
     * 一次补齐缺的采样天数，逐日推进与跳天结果一致（同店庆）。 */
    var targetThrough = _soClamp(day - rec.startDay, 0, t.days);
    if (targetThrough > rec.revThrough) {
      if (open) {
        rec.revSum += Math.max(0, _soNum(store.revenue, 0)) * (targetThrough - rec.revThrough);
        rec.revDays += targetThrough - rec.revThrough;
      }
      rec.revThrough = targetThrough;
    }
    if (day <= rec.endDay) return;
    /* 收场：先摘下在办记录，再给口碑，防重复结算。办完日固定
     * 为答谢完次日，跳天不落快进终点。店没在营业就不涨口碑。 */
    delete a.active[k];
    var doneDay = rec.endDay + 1;
    var avgRev = rec.revDays > 0 ? rec.revSum / rec.revDays : 0;
    var uplift = (rec.baselineRev > 0 && rec.revDays > 0) ? (avgRev / rec.baselineRev - 1) : 0;
    var repDelta = open
      ? Math.round(_soClamp(uplift * P.thanksRepPerUplift, 0, P.thanksRepCap) * 100) / 100
      : 0;
    var hist = {
      id: rec.id, storeId: rec.storeId, tier: rec.tier, status: '已办完',
      startDay: rec.startDay, endDay: rec.endDay, doneDay: doneDay, cost: rec.cost,
      baselineRev: rec.baselineRev, avgRev: Math.round(avgRev), revDays: rec.revDays,
      repDelta: repDelta,
    };
    a.history.push(hist);
    if (a.history.length > P.thanksHistoryCap) a.history.splice(0, a.history.length - P.thanksHistoryCap);
    if (repDelta > 0) {
      try {
        if (typeof custAddImpulse === 'function') custAddImpulse(rec.storeId, null, repDelta, null, 'thanksWeek');
        else if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers &&
                 typeof GAME.mut.customers.addImpulse === 'function') {
          GAME.mut.customers.addImpulse(rec.storeId, null, repDelta, null, 'thanksWeek');
        }
      } catch (e) {}
    }
    var name = (store && store.name) || '门店';
    var note = name + '的老客答谢周办完了（' + t.name + '，花了 ' + _soMoney(rec.cost) + '）。' +
      (repDelta > 0
        ? '老客人这周回来得热络，生意比办之前旺，客人记着这份惦记，往后口碑好一点；店里人忙了几天，慢慢缓回来。'
        : '这周生意没比平常旺多少，老客答谢过后照常经营；店里人忙了几天，慢慢缓回来。');
    _soLog('thanksDone', store || { id: rec.storeId, name: name }, note, doneDay);
    _soFeed(note);
    _soEmit('thanksDone', store || { id: rec.storeId });
    done.push(rec.storeId);
  });
  return done;
}
/* 单店详情里的答谢周一节：办着/冷却/可办三种样子，价钱与
 * 预计回访、口碑说法摆明处。 */
function _soThanksHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var simple = storeThanksPlan(store, 'simple');
  var lively = storeThanksPlan(store, 'lively');
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">给' +
    _soEsc(store.name || '这家店') + '办一周老客答谢</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (simple.active) {
    var rec = simple.active, t = P.thanksTiers[rec.tier];
    var left = Math.max(0, rec.endDay - day + 1);
    html += '<b>老客答谢周正办着 · 还剩 ' + left + ' 天</b>（' + t.name + '：' + _soEsc(t.desc) +
      '），' + _soDate(rec.endDay) + '答谢完。这几天老客人回访多约 ' +
      Math.round((rec.traffic - 1) * 100) + '%，店里人招呼老客忙一些，大家满意度会小幅承压，忙完慢慢缓回来。' +
      (rec.weak ? '开办时店里人眼下心气低，招呼老客不过来，这次回访增益只兑现一半。' : '') +
      '办完看这周真实生意：老客回来得热络，往后口碑好一点；生意没起来，口碑也不硬涨。' +
      '这次花了 ' + _soMoney(rec.cost) + '。';
  } else {
    html += '简单办 ' + _soMoney(simple.cost) + '（' + _soEsc(P.thanksTiers.simple.desc) +
      '），热闹办 ' + _soMoney(lively.cost) + '（' + _soEsc(P.thanksTiers.lively.desc) +
      '），都是连办 ' + simple.days + ' 天。简单办老客人回访预计多约 ' + simple.trafficPct +
      '%，热闹办多约 ' + lively.trafficPct + '%；店里人这几天招呼老客会忙一些，满意度小幅承压。' +
      (simple.weak
        ? '店里人眼下心气低（平均满意度 ' + simple.avgSat + ' 分），招呼老客不过来，这次回访增益只兑现一半，先把大家的状态养回来更划算。'
        : '') +
      '办完看这周真实生意：老客回来得热络、生意比办之前旺，往后口碑好一点；生意没起来，口碑也不硬涨。' +
      '一家店 ' + P.thanksCooldownDays + ' 天办一周，全公司同时至多 ' + P.thanksMaxConcurrent + ' 家。';
    if (!simple.ok && simple.reason) html += '<br>' + _soEsc(simple.reason);
  }
  html += '</div><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
    '<button id="sdThanksSimpleBtn" class="actBtn" style="min-height:44px">简单办答谢周 · 花 ' +
    _soMoney(simple.cost) + ' · 连办 ' + simple.days + ' 天</button>' +
    '<button id="sdThanksLivelyBtn" class="actBtn" style="min-height:44px">热闹办答谢周 · 花 ' +
    _soMoney(lively.cost) + ' · 连办 ' + lively.days + ' 天</button></div>';
  return html;
}

/* ================= v2.87 单店员工家属日 =================
 * 老板在单店详情里请一家店的店员家属来店里坐坐：简单办/
 * 热闹办两档，花费按座位数算、真扣现金（GAME.mut.money.spend，
 * 与店庆/答谢周同一现金出口）。当天家属来吃饭、看大家干活
 * 的地方，往后一周大家心气热着、招呼客人更勤，来客多一截
 * （只乘 storeOpsTrafficFactor 一处、封顶 +4%），到期回落。
 * 因果双向咬合：店里人眼下心气就低（在岗店员平均满意度
 * 低于 55 分），家属来了看见大家累，提振只兑现一半——
 * 来客增益与满意度回升都减半，界面先说清；办着的这一周
 * 店员满意度按天真回升到人头上，心气好了往后留人、开晚
 * 档都跟着受益。来客是这一周的热乎劲、满意度是往后的
 * 心气，不重复记同一笔。状态挂 GAME.state.storeops.kin
 * （懒种子）：没办过就没有这个字段，预检/看详情/算来客
 * 都不替它建档，开局数字逐位不变；旧档缺字段自愈，坏记录
 * 洗掉，记录有界。90 天冷却 + 全公司同时至多 3 家；与
 * 店庆、团餐包场、晚档、答谢周、施工撞期都办不了。 */
function _soKinPeek() {
  var st = _soPeekState();
  return (st && st.kin && typeof st.kin === 'object') ? st.kin : null;
}
function _soKinRecOk(rec) {
  return !!(_soIsObj(rec) && rec.storeId != null && _soKinTier(rec.tier) &&
    typeof rec.startDay === 'number' && isFinite(rec.startDay) &&
    typeof rec.endDay === 'number' && isFinite(rec.endDay) && rec.endDay >= rec.startDay);
}
/* 未过完这一周的家属日记录（装修/设计/店庆/团餐/晚档/答谢周预检互斥用，只读不建档） */
function _soKinPendingOf(storeId) {
  var a = _soKinPeek();
  if (!a || !_soIsObj(a.active)) return null;
  var rec = a.active[String(storeId)];
  return (_soKinRecOk(rec) && rec.startDay <= storeOpsDay()) ? rec : null; /* 未来在途不拦装修（同 v2.85 B3） */
}
function _soKinCost(store, tier) {
  var P = STOREOPS_PARAMS;
  if (!_soKinTier(tier)) return 0;
  var t = P.kinTiers[tier];
  return Math.ceil((t.base + _soSeatsCapped(store) * t.perSeat) / P.kinCostRound) * P.kinCostRound;
}
/* 洗净家属日状态（会写回）：坏记录丢弃、数值钳制、历史有界；
 * prune=true（读档恢复时）再把不在当前门店表里的记录清掉防串档。 */
function _soKinClean(prune) {
  var P = STOREOPS_PARAMS;
  var st = storeOpsState();
  if (!_soIsObj(st.kin)) {
    st.kin = { seq: 0, active: {}, lastStart: {}, history: [] };
  }
  var a = st.kin;
  a.seq = _soSeqClean(a.seq);
  if (!a.active || typeof a.active !== 'object' || Array.isArray(a.active)) a.active = {};
  if (!a.lastStart || typeof a.lastStart !== 'object' || Array.isArray(a.lastStart)) a.lastStart = {};
  if (!Array.isArray(a.history)) a.history = [];
  var known = _soKnownStores(prune);
  a.active = _soBoundKeys(a.active, known);
  a.lastStart = _soBoundKeys(a.lastStart, known);
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    if (!_soKinRecOk(rec) || String(rec.storeId) !== String(k) || (known && !known[k]) ||
        rec.startDay < 0 || rec.startDay > storeOpsDay()) { /* 开办日在将来是串档（同 v2.85 B3） */
      delete a.active[k]; return;
    }
    var t = P.kinTiers[rec.tier];
    /* 时长与花费按档位/座位复算：改坏的 endDay 不能热乎十年、
     * 改坏的 cost 不能冒充真花过、改坏的增益不能超档位 */
    rec.startDay = Math.floor(rec.startDay);
    rec.endDay = rec.startDay + t.days - 1;
    rec.avgSat = (typeof rec.avgSat === 'number' && isFinite(rec.avgSat))
      ? _soClamp(rec.avgSat, 0, 100) : null;
    /* 弱状态以开办时平均满意度为准（读不到才认记录标记），减半
     * 清洗时落实：改坏记录不能心气低还全额提振（v2.89 A4） */
    rec.weak = rec.avgSat != null ? rec.avgSat < P.kinWeakSatLine : !!rec.weak;
    rec.traffic = _soClamp(_soNum(rec.traffic, t.traffic), 1,
      rec.weak ? 1 + (t.traffic - 1) * P.kinWeakGainMul : t.traffic);
    rec.satGainPerDay = _soClamp(_soNum(rec.satGainPerDay, t.satGainPerDay), 0,
      rec.weak ? t.satGainPerDay * P.kinWeakGainMul : t.satGainPerDay);
    var store = _soStoreById(rec.storeId);
    rec.cost = store ? _soKinCost(store, rec.tier)
      : _soClamp(Math.max(0, _soNum(rec.cost, 0)), 0,
          Math.ceil((t.base + P.designSeatsMax * t.perSeat) / P.kinCostRound) * P.kinCostRound);
    if (typeof rec.satThrough !== 'number' || !isFinite(rec.satThrough)) rec.satThrough = rec.startDay - 1;
    rec.satThrough = _soClamp(Math.floor(rec.satThrough), rec.startDay - 1, rec.endDay);
    /* 已记的满意度天数不能超过已走到的日子，预填满格会让
     * 历史总量翻倍（v2.89 B 组） */
    rec.satDays = _soClamp(Math.floor(_soNum(rec.satDays, 0)), 0,
      Math.max(0, rec.satThrough - rec.startDay + 1));
    a.active[k] = _soPickRec(rec, ['id', 'storeId', 'tier', 'status', 'startDay', 'endDay', 'cost', 'traffic', 'satGainPerDay', 'avgSat', 'weak', 'satThrough', 'satDays']);
  });
  /* 同时在办的店数有界：残缺档塞再多也只留开办最早的几家 */
  _soTrimActive(a.active, P.kinMaxConcurrent, 'startDay', 'endDay');
  Object.keys(a.lastStart).forEach(function (k) {
    if (typeof a.lastStart[k] !== 'number' || !isFinite(a.lastStart[k]) || (known && !known[k]) ||
        a.lastStart[k] < 0 || a.lastStart[k] > storeOpsDay()) {
      delete a.lastStart[k]; /* 冷却起点在将来是串档，不等 9.99 亿天（同 v2.85 B3） */
    } else a.lastStart[k] = Math.floor(a.lastStart[k]);
  });
  var lk = Object.keys(a.lastStart);
  if (lk.length > 200) {
    lk.sort(function (x, y) { return a.lastStart[x] - a.lastStart[y]; });
    lk.slice(0, lk.length - 200).forEach(function (k) { delete a.lastStart[k]; });
  }
  a.history = _soCleanHistory(a.history, P.kinHistoryCap);
  return a;
}
function _soKinState() { return _soKinClean(false); }
/* 家属来过之后心气回升：同一口径（5–98 分）真涨到人头上。 */
function _soKinApplySat(storeId, gain) {
  if (!(gain > 0)) return 0;
  var P = STOREOPS_PARAMS, crew = _soAnnivCrew(storeId);
  crew.forEach(function (e) {
    e.satisfaction = _soClamp(Math.round((e.satisfaction + gain) * 10) / 10,
      P.kinSatMin, P.kinSatMax);
  });
  return crew.length;
}
/* 眼下正热乎着的店数（只读，不建档）：过期的记录不占名额。 */
function _soKinActiveCount(day) {
  var a = _soKinPeek();
  if (!a || !a.active || typeof a.active !== 'object') return 0;
  var n = 0;
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    if (_soKinRecOk(rec) && day >= rec.startDay && day <= rec.endDay) n++;
  });
  return n;
}
function _soKinActiveOf(storeId, day) {
  var a = _soKinPeek();
  if (!a || !a.active || typeof a.active !== 'object') return null;
  var rec = a.active[String(storeId)];
  return (_soKinRecOk(rec) && day >= rec.startDay && day <= rec.endDay) ? rec : null;
}
/* 家属日来客系数：只供 storeOpsTrafficFactor 乘入这一处，封顶 +4%；
 * 没办/不在这一周里恒 1（只读，不建档）。店没在营业热乎劲也用不上。 */
function _soKinTrafficFactor(store, day) {
  if (!store) return 1;
  if (_soStatus(store) !== '营业中') return 1;
  var rec = _soKinActiveOf(store.id, day);
  if (!rec) return 1;
  return _soClamp(_soNum(rec.traffic, STOREOPS_PARAMS.kinTiers[rec.tier].traffic),
    1, STOREOPS_PARAMS.kinTrafficCap);
}
/* 家属日预检（纯读，不动钱不动店不建档）：花费/热乎几天/预计
 * 来客/满意度回升多少/心气低时提振减半，一次算清，界面与
 * 真办理共用同一份 plan。 */
function storeKinPlan(storeOrId, tier) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveListedStore(storeOrId); /* 认门店表真店（v2.89 A1） */
  var day = storeOpsDay();
  var t = _soKinTier(tier) ? P.kinTiers[tier] : null;
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day, tier: tier || '' };
  if (!t) {
    return { ok: false, reason: '先定个办法：简单办还是热闹办。', day: day,
      storeId: store.id, storeName: store.name || '', tier: tier || '' };
  }
  var cost = _soKinCost(store, tier);
  var a = _soKinPeek();
  var lastStart = (a && a.lastStart && typeof a.lastStart[String(store.id)] === 'number' &&
      isFinite(a.lastStart[String(store.id)]) && a.lastStart[String(store.id)] <= day)
    ? a.lastStart[String(store.id)] : null; /* 未来冷却起点不认（同 v2.85 B3） */
  /* 因果一头：店里人眼下心气低，家属来了看见大家累，提振减半 */
  var avgSat = _soNightAvgSat(store.id);
  var weak = avgSat != null && avgSat < P.kinWeakSatLine;
  var mul = weak ? P.kinWeakGainMul : 1;
  var traffic = Math.round((1 + (t.traffic - 1) * mul) * 10000) / 10000;
  var satGainPerDay = Math.round(t.satGainPerDay * mul * 100) / 100;
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    tier: tier, tierName: t.name, tierDesc: t.desc, cost: cost, days: t.days,
    startDay: day, endDay: day + t.days - 1,
    traffic: traffic, trafficPct: Math.round((traffic - 1) * 100),
    satGainPerDay: satGainPerDay,
    satGainTotal: Math.round(satGainPerDay * t.days * 10) / 10,
    crewCount: _soAnnivCrew(store.id).length, avgSat: avgSat, weak: weak,
    cash: _soCash(), cashAfter: _soCash() - cost,
    lastStartDay: lastStart, cooldownLeft: 0,
    activeCount: _soKinActiveCount(day), maxConcurrent: P.kinMaxConcurrent,
    active: _soKinActiveOf(store.id, day),
  };
  if (plan.active) {
    plan.ok = false;
    plan.reason = '这家店刚办完员工家属日（' + P.kinTiers[plan.active.tier].name + '），大家心气正热着，' +
      _soDate(plan.active.endDay) + '才过这一周，先把热乎劲用在招呼客人上，不重复收费。';
    return plan;
  }
  var annivPending = _soAnnivPendingOf(store.id);
  if (annivPending && annivPending.endDay >= day && annivPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着店庆到' + _soDate(annivPending.endDay) + '，店里人已经够忙了，' +
      '家属日和店庆叠在一起两头都招呼不好，等店庆热闹完再请家属来。';
    return plan;
  }
  var banquetClash = _soBanquetClashDay(store.id, day, plan.endDay);
  if (banquetClash != null) {
    plan.ok = false;
    plan.reason = '这家店' + _soDate(banquetClash) + '订了团餐包场，那天座位都留给团餐客人了，' +
      '家属日和包场撞在一起没地方招待家里人，等这单办完再请家属来。';
    return plan;
  }
  var nightPending = _soNightPendingOf(store.id);
  if (nightPending && nightPending.endDay >= day && nightPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正开着晚档到' + _soDate(nightPending.endDay) + '，店里人夜里已经够熬了，' +
      '家属日和晚档叠在一起，家里人来了也说不上几句话，等晚档收档再请家属来。';
    return plan;
  }
  var thanksPending = _soThanksPendingOf(store.id);
  if (thanksPending && thanksPending.endDay >= day && thanksPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着老客答谢周到' + _soDate(thanksPending.endDay) + '，老客人正往店里来，' +
      '家属日和答谢周叠在一起两头都招呼不好，等答谢周办完再请家属来。';
    return plan;
  }
  var tastePending = _soTastePendingOf(store.id);
  if (tastePending && tastePending.endDay >= day && tastePending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着社区试吃日到' + _soDate(tastePending.endDay) + '，街坊邻居正往店里来，' +
      '家属日和试吃日叠在一起两头都招呼不好，等试吃办完再请家属来。';
    return plan;
  }
  if (_soRenoing(store) || store.designProject) {
    plan.ok = false;
    plan.reason = '这家店正施工，门口围着，请家属来也没地方坐，等重新开业稳下来再办。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再请家属来。';
    return plan;
  }
  if (lastStart != null && day - lastStart < P.kinCooldownDays) {
    plan.cooldownLeft = P.kinCooldownDays - (day - lastStart);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(lastStart) + '刚办过员工家属日，家里人的热乎劲还没散，再过 ' +
      plan.cooldownLeft + ' 天（满 ' + P.kinCooldownDays + ' 天）再办下一次。';
    return plan;
  }
  if (plan.activeCount >= P.kinMaxConcurrent) {
    plan.ok = false;
    plan.reason = '眼下已有 ' + plan.activeCount + ' 家店在办员工家属日，人手和场面都铺不开；' +
      '全公司同时至多办 ' + P.kinMaxConcurrent + ' 家，等一家过完这一周再轮这家。';
    return plan;
  }
  if (plan.cash < cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，' + t.name + '要 ' + _soMoney(cost) +
      '，还差 ' + _soMoney(cost - plan.cash) + '，等现金宽裕些再办。';
    return plan;
  }
  return plan;
}
/* 开办：预检通过才真扣现金、挂上这一周；扣钱失败整笔拒绝、
 * 什么都不改（连家属日状态都不建）。重复点在预检就被拦下。
 * 开办现金先过大事聚合门（v2.91，见 _soActivityMajorGate）：
 * 被拦整笔零副作用，opts.founderConfirmed 为老板亲手确认后再办。 */
function storeKinStart(storeOrId, tier, opts) {
  opts = (opts && typeof opts === 'object') ? opts : {};
  var plan = storeKinPlan(storeOrId, tier);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  if (!_soStartEnter('kin', plan.storeId)) { /* 扣钱事件里重入不双扣（v2.89 A5） */
    return { ok: false, reason: '刚才那一下已经在办了，先等它办完，不重复收费。', plan: plan };
  }
  var gateBlock = _soActivityMajorGate(opts, plan.cost, '办员工家属日');
  if (gateBlock) {
    _soStartLeave('kin', plan.storeId);
    return _soActivityGateBlocked(gateBlock, plan);
  }
  var store = _soResolveListedStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '员工家属日（' + plan.tierName + '）');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    _soActivityGateRollback(opts); /* 付款失败撤凭据，这笔不占聚合账 */
    _soStartLeave('kin', plan.storeId);
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，' + plan.tierName +
      '要 ' + _soMoney(plan.cost) + '，没能办成。', plan: plan };
  }
  _soActivityGateCommit(opts); /* 钱付出去，聚合账这一笔销账落定 */
  var a = _soKinState();
  a.seq++;
  var rec = {
    id: a.seq, storeId: store.id, tier: plan.tier, status: '热乎着',
    startDay: plan.startDay, endDay: plan.endDay, cost: plan.cost,
    traffic: plan.traffic, satGainPerDay: plan.satGainPerDay,
    avgSat: plan.avgSat, weak: plan.weak,
    satThrough: plan.startDay - 1, satDays: 0,
  };
  _soSetKey(a.active, String(store.id), rec);
  _soSetKey(a.lastStart, String(store.id), plan.startDay);
  _soStartLeave('kin', plan.storeId); /* 记录挂上，预检接管防重复 */
  /* 家属当天就来：心气先回升一天，余下日子日推进补 */
  _soKinApplySat(store.id, plan.satGainPerDay);
  rec.satThrough = plan.startDay;
  rec.satDays = 1;
  var note = (store.name || '门店') + '办起员工家属日了（' + plan.tierName + '：' + plan.tierDesc + '），花了 ' +
    _soMoney(plan.cost) + '。往后 ' + plan.days + ' 天到' + _soDate(plan.endDay) +
    '，大家心气热着、招呼客人更勤，来客预计多约 ' + plan.trafficPct + '%，' +
    '店员满意度合计约回升 ' + plan.satGainTotal + ' 分。' +
    (plan.weak
      ? '店里人眼下心气低，家属来了看见大家累，这次提振只兑现一半，先把大家的状态养回来。'
      : '家里人来过一趟，大家干起活来更有劲了。');
  _soLog('kinStart', store, note);
  _soFeed(note);
  _soEmit('kinStart', store);
  return { ok: true, plan: plan, kin: rec, note: note };
}
/* 日推进结算家属日：心气按天回升（跳天补齐、封顶总天数），
 * 这一周过完收场进历史。状态翻转保证只结算一次，重复
 * tick/读档补跑不重复涨满意度。店没在营业的日子不回升，
 * 日子照常走过，复业后不补记停业那截。 */
function _soKinTick(day) {
  var P = STOREOPS_PARAMS;
  var done = [];
  if (!_soKinPeek()) return done;
  var a = _soKinState();
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    var t = P.kinTiers[rec.tier];
    if (day < rec.startDay) return;
    var store = _soStoreById(rec.storeId);
    var open = !!(store && _soStatus(store) === '营业中');
    var satTo = Math.min(day, rec.endDay);
    if (satTo > rec.satThrough) {
      if (open) {
        _soKinApplySat(rec.storeId, rec.satGainPerDay * (satTo - rec.satThrough));
        rec.satDays += satTo - rec.satThrough;
      }
      rec.satThrough = satTo;
    }
    if (day <= rec.endDay) return;
    /* 收场：先摘下在办记录再记历史，防重复结算。办完日固定
     * 为这一周过完次日，跳天不落快进终点。 */
    delete a.active[k];
    var doneDay = rec.endDay + 1;
    var hist = {
      id: rec.id, storeId: rec.storeId, tier: rec.tier, status: '已办完',
      startDay: rec.startDay, endDay: rec.endDay, doneDay: doneDay, cost: rec.cost,
      weak: !!rec.weak,
      satGainTotal: Math.round(rec.satGainPerDay * rec.satDays * 10) / 10,
    };
    a.history.push(hist);
    if (a.history.length > P.kinHistoryCap) a.history.splice(0, a.history.length - P.kinHistoryCap);
    var name = (store && store.name) || '门店';
    var note = name + '的员工家属日这一周过完了（' + t.name + '，花了 ' + _soMoney(rec.cost) + '）。' +
      (hist.satGainTotal > 0
        ? '家里人来过一趟，大家心气回升了约 ' + hist.satGainTotal + ' 分，往后干活更踏实。'
        : '这一周店里没怎么开门，家属日的热乎劲没用上，照常经营。');
    _soLog('kinDone', store || { id: rec.storeId, name: name }, note, doneDay);
    _soFeed(note);
    _soEmit('kinDone', store || { id: rec.storeId });
    done.push(rec.storeId);
  });
  return done;
}
/* 单店详情里的家属日一节：热乎着/冷却/可办三种样子，价钱与
 * 预计来客、满意度回升、心气低提振减半的说法摆明处。 */
function _soKinHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var simple = storeKinPlan(store, 'simple');
  var lively = storeKinPlan(store, 'lively');
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">给' +
    _soEsc(store.name || '这家店') + '办员工家属日</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (simple.active) {
    var rec = simple.active, t = P.kinTiers[rec.tier];
    var left = Math.max(0, rec.endDay - day + 1);
    html += '<b>员工家属日刚办完 · 心气还热着，还剩 ' + left + ' 天</b>（' + t.name + '：' + _soEsc(t.desc) +
      '），' + _soDate(rec.endDay) + '过完这一周。这几天大家招呼客人更勤，来客多约 ' +
      Math.round((rec.traffic - 1) * 100) + '%，店员满意度按天回升。' +
      (rec.weak ? '店里人眼下心气低，这次提振只兑现一半，先把大家的状态养回来。' : '') +
      '这次花了 ' + _soMoney(rec.cost) + '。';
  } else {
    html += '简单办 ' + _soMoney(simple.cost) + '（' + _soEsc(P.kinTiers.simple.desc) +
      '），热闹办 ' + _soMoney(lively.cost) + '（' + _soEsc(P.kinTiers.lively.desc) +
      '）。家属当天来，往后 ' + simple.days + ' 天大家心气热着、招呼客人更勤：简单办来客预计多约 ' +
      simple.trafficPct + '%、店员满意度合计约回升 ' + simple.satGainTotal +
      ' 分，热闹办多约 ' + lively.trafficPct + '%、回升约 ' + lively.satGainTotal + ' 分。' +
      (simple.weak
        ? '店里人眼下心气低（平均满意度 ' + simple.avgSat + ' 分），家属来了看见大家累，这次提振只兑现一半，先把大家的状态养回来更划算。'
        : '店里人心气跟得上，家里人来一趟，提振能足额兑现。') +
      '一家店 ' + P.kinCooldownDays + ' 天办一次，全公司同时至多 ' + P.kinMaxConcurrent + ' 家。';
    if (!simple.ok && simple.reason) html += '<br>' + _soEsc(simple.reason);
  }
  html += '</div><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
    '<button id="sdKinSimpleBtn" class="actBtn" style="min-height:44px">简单办家属日 · 花 ' +
    _soMoney(simple.cost) + '</button>' +
    '<button id="sdKinLivelyBtn" class="actBtn" style="min-height:44px">热闹办家属日 · 花 ' +
    _soMoney(lively.cost) + '</button></div>';
  return html;
}

/* ================= v2.88 单店社区试吃日 =================
 * 老板在单店详情里给一家店办社区试吃：简单办/热闹办两档，
 * 花费按座位数算、真扣现金（GAME.mut.money.spend，与店庆/
 * 答谢周同一现金出口）。连办 5 天，街坊邻居尝完顺路进店，
 * 来客多一截（只乘 storeOpsTrafficFactor 一处、封顶 +4%），
 * 到期回落；店里人招呼街坊忙，满意度按天小幅承压。因果
 * 联动只走口碑一口：办完按店里健康分与评分结口碑（封顶
 * ±1 分）——店况好街坊记着好，店况差还请街坊来尝反而
 * 砸口碑，预检先把风险说清。来客是这几天尝鲜进店、口碑
 * 是往后的记性，不重复记同一笔。状态挂
 * GAME.state.storeops.taste（懒种子）：没办过就没有这个
 * 字段，预检/看详情/算来客都不替它建档，开局数字逐位
 * 不变；旧档缺字段自愈，坏记录洗掉，记录有界。60 天冷却
 * + 全公司同时至多 3 家；与店庆、团餐包场、晚档、答谢
 * 周、家属日、施工撞期都办不了（双向互斥）。 */
function _soTastePeek() {
  var st = _soPeekState();
  return (st && st.taste && typeof st.taste === 'object') ? st.taste : null;
}
function _soTasteRecOk(rec) {
  return !!(_soIsObj(rec) && rec.storeId != null && _soTasteTier(rec.tier) &&
    typeof rec.startDay === 'number' && isFinite(rec.startDay) &&
    typeof rec.endDay === 'number' && isFinite(rec.endDay) && rec.endDay >= rec.startDay);
}
/* 未尝完的试吃日记录（装修/设计/店庆/团餐/晚档/答谢周/家属日预检互斥用，只读不建档） */
function _soTastePendingOf(storeId) {
  var a = _soTastePeek();
  if (!a || !_soIsObj(a.active)) return null;
  var rec = a.active[String(storeId)];
  return (_soTasteRecOk(rec) && rec.startDay <= storeOpsDay()) ? rec : null; /* 未来在途不拦装修（同 v2.85 B3） */
}
function _soTasteCost(store, tier) {
  var P = STOREOPS_PARAMS;
  if (!_soTasteTier(tier)) return 0;
  var t = P.tasteTiers[tier];
  return Math.ceil((t.base + _soSeatsCapped(store) * t.perSeat) / P.tasteCostRound) * P.tasteCostRound;
}
/* 办完口碑看店里样子：健康分占六成、评分占四成，健康 72 分、
 * 评分 3.9 为不涨不跌的中间线；店况好热闹办封顶 +1 分、
 * 简单办记性浅一些（×0.6），店况差同样封顶 −1 分。读不到
 * 健康/评分时按中间线算，不编店况。 */
function _soTasteRepDelta(store, tier) {
  var P = STOREOPS_PARAMS;
  if (!_soTasteTier(tier)) return 0;
  var t = P.tasteTiers[tier];
  var health = _soClamp(_soNum(store && store.health, 72), 0, 100);
  var rating = _soClamp(_soNum(store && store.rating, 3.9), 0, 5);
  var raw = _soClamp((health - 72) / 18, -1, 1) * 0.6 +
    _soClamp((rating - 3.9) / 0.7, -1, 1) * 0.4;
  return Math.round(_soClamp(raw * t.repScale, -P.tasteRepCap, P.tasteRepCap) * 100) / 100;
}
function _soTasteRepText(repEst) {
  if (repEst > 0) return '涨约 ' + repEst + ' 分';
  if (repEst < 0) return '降约 ' + Math.abs(repEst) + ' 分';
  return '没什么变化';
}
/* 口碑说法摆明处：店况差时先说清风险，不等办完才知道砸了口碑 */
function _soTasteRepNote(repEst, health, rating) {
  var where = '按眼下店况（健康 ' + health + ' 分、评分 ' + rating + '）';
  if (repEst < 0) {
    return '先说清风险：' + where + '，店里状态没跟上还请街坊来尝，街坊尝完容易失望，' +
      '办完往后口碑预计' + _soTasteRepText(repEst) + '，先把店里稳下来再办更划算。';
  }
  if (repEst > 0) {
    return where + '，街坊尝完记着这份好，办完往后口碑预计' + _soTasteRepText(repEst) + '。';
  }
  return where + '，街坊尝完多半照常散了，办完口碑预计' + _soTasteRepText(repEst) + '。';
}
/* 洗净试吃日状态（会写回）：坏记录丢弃、数值钳制、历史有界；
 * prune=true（读档恢复时）再把不在当前门店表里的记录清掉防串档。 */
function _soTasteClean(prune) {
  var P = STOREOPS_PARAMS;
  var st = storeOpsState();
  if (!_soIsObj(st.taste)) {
    st.taste = { seq: 0, active: {}, lastStart: {}, history: [] };
  }
  var a = st.taste;
  a.seq = _soSeqClean(a.seq);
  if (!a.active || typeof a.active !== 'object' || Array.isArray(a.active)) a.active = {};
  if (!a.lastStart || typeof a.lastStart !== 'object' || Array.isArray(a.lastStart)) a.lastStart = {};
  if (!Array.isArray(a.history)) a.history = [];
  var known = _soKnownStores(prune);
  a.active = _soBoundKeys(a.active, known);
  a.lastStart = _soBoundKeys(a.lastStart, known);
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    if (!_soTasteRecOk(rec) || String(rec.storeId) !== String(k) || (known && !known[k]) ||
        rec.startDay < 0 || rec.startDay > storeOpsDay()) { /* 开办日在将来是串档（同 v2.85 B3） */
      delete a.active[k]; return;
    }
    var t = P.tasteTiers[rec.tier];
    /* 时长与花费按档位/座位复算：改坏的 endDay 不能尝十年、
     * 改坏的 cost 不能冒充真花过、改坏的增益不能超档位 */
    rec.startDay = Math.floor(rec.startDay);
    rec.endDay = rec.startDay + t.days - 1;
    rec.avgSat = (typeof rec.avgSat === 'number' && isFinite(rec.avgSat))
      ? _soClamp(rec.avgSat, 0, 100) : null;
    /* 弱状态以开办时平均满意度为准，减半清洗时落实（v2.89 A4） */
    rec.weak = rec.avgSat != null ? rec.avgSat < P.tasteWeakSatLine : !!rec.weak;
    rec.traffic = _soClamp(_soNum(rec.traffic, t.traffic), 1,
      rec.weak ? 1 + (t.traffic - 1) * P.tasteWeakGainMul : t.traffic);
    /* 口碑预估按档位封顶：简单办记性浅，洗不出热闹办的 ±1（v2.89 A4） */
    rec.repEst = _soClamp(_soNum(rec.repEst, 0),
      -P.tasteRepCap * t.repScale, P.tasteRepCap * t.repScale);
    var store = _soStoreById(rec.storeId);
    rec.cost = store ? _soTasteCost(store, rec.tier)
      : _soClamp(Math.max(0, _soNum(rec.cost, 0)), 0,
          Math.ceil((t.base + P.designSeatsMax * t.perSeat) / P.tasteCostRound) * P.tasteCostRound);
    if (typeof rec.satThrough !== 'number' || !isFinite(rec.satThrough)) rec.satThrough = rec.startDay - 1;
    rec.satThrough = _soClamp(Math.floor(rec.satThrough), rec.startDay - 1, rec.endDay);
    /* 已记的满意度天数不能超过已走到的日子，预填满格会让
     * 历史总量翻倍（v2.89 B 组） */
    rec.satDays = _soClamp(Math.floor(_soNum(rec.satDays, 0)), 0,
      Math.max(0, rec.satThrough - rec.startDay + 1));
    a.active[k] = _soPickRec(rec, ['id', 'storeId', 'tier', 'status', 'startDay', 'endDay', 'cost', 'traffic', 'avgSat', 'weak', 'repEst', 'satThrough', 'satDays']);
  });
  /* 同时在办的店数有界：残缺档塞再多也只留开办最早的几家 */
  _soTrimActive(a.active, P.tasteMaxConcurrent, 'startDay', 'endDay');
  Object.keys(a.lastStart).forEach(function (k) {
    if (typeof a.lastStart[k] !== 'number' || !isFinite(a.lastStart[k]) || (known && !known[k]) ||
        a.lastStart[k] < 0 || a.lastStart[k] > storeOpsDay()) {
      delete a.lastStart[k]; /* 冷却起点在将来是串档，不等 9.99 亿天（同 v2.85 B3） */
    } else a.lastStart[k] = Math.floor(a.lastStart[k]);
  });
  var lk = Object.keys(a.lastStart);
  if (lk.length > 200) {
    lk.sort(function (x, y) { return a.lastStart[x] - a.lastStart[y]; });
    lk.slice(0, lk.length - 200).forEach(function (k) { delete a.lastStart[k]; });
  }
  a.history = _soCleanHistory(a.history, P.tasteHistoryCap);
  return a;
}
function _soTasteState() { return _soTasteClean(false); }
/* 招呼街坊忙，店员满意度承压：同一口径（5–98 分）真扣到人头上。 */
function _soTasteApplySat(storeId, drop) {
  if (!(drop > 0)) return 0;
  var P = STOREOPS_PARAMS, crew = _soAnnivCrew(storeId);
  crew.forEach(function (e) {
    e.satisfaction = _soClamp(Math.round((e.satisfaction - drop) * 10) / 10,
      P.tasteSatMin, P.tasteSatMax);
  });
  return crew.length;
}
/* 眼下正办着试吃日的店数（只读，不建档）：过期的记录不占名额。 */
function _soTasteActiveCount(day) {
  var a = _soTastePeek();
  if (!a || !a.active || typeof a.active !== 'object') return 0;
  var n = 0;
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    if (_soTasteRecOk(rec) && day >= rec.startDay && day <= rec.endDay) n++;
  });
  return n;
}
function _soTasteActiveOf(storeId, day) {
  var a = _soTastePeek();
  if (!a || !a.active || typeof a.active !== 'object') return null;
  var rec = a.active[String(storeId)];
  return (_soTasteRecOk(rec) && day >= rec.startDay && day <= rec.endDay) ? rec : null;
}
/* 试吃日来客系数：只供 storeOpsTrafficFactor 乘入这一处，封顶 +4%；
 * 没办/不在办着的日子里恒 1（只读，不建档）。店没在营业街坊也进不来。 */
function _soTasteTrafficFactor(store, day) {
  if (!store) return 1;
  if (_soStatus(store) !== '营业中') return 1;
  var rec = _soTasteActiveOf(store.id, day);
  if (!rec) return 1;
  return _soClamp(_soNum(rec.traffic, STOREOPS_PARAMS.tasteTiers[rec.tier].traffic),
    1, STOREOPS_PARAMS.tasteTrafficCap);
}
/* 试吃日预检（纯读，不动钱不动店不建档）：花费/办几天/预计
 * 来客/店员要忙到什么程度/口碑涨跌与风险一次算清，界面与
 * 真办理共用同一份 plan。 */
function storeTastePlan(storeOrId, tier) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveListedStore(storeOrId); /* 认门店表真店（v2.89 A1） */
  var day = storeOpsDay();
  var t = _soTasteTier(tier) ? P.tasteTiers[tier] : null;
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day, tier: tier || '' };
  if (!t) {
    return { ok: false, reason: '先定个办法：简单办还是热闹办。', day: day,
      storeId: store.id, storeName: store.name || '', tier: tier || '' };
  }
  var cost = _soTasteCost(store, tier);
  var a = _soTastePeek();
  var lastStart = (a && a.lastStart && typeof a.lastStart[String(store.id)] === 'number' &&
      isFinite(a.lastStart[String(store.id)]) && a.lastStart[String(store.id)] <= day)
    ? a.lastStart[String(store.id)] : null; /* 未来冷却起点不认（同 v2.85 B3） */
  var health = _soClamp(_soNum(store.health, 72), 0, 100);
  var rating = _soClamp(_soNum(store.rating, 3.9), 0, 5);
  var repEst = _soTasteRepDelta(store, tier);
  /* 因果链（v2.89）：店里人眼下心气低，招呼街坊不过来，来客
   * 增益只兑现一半（与家属日/晚档同一口径）；忙还是照样忙，
   * 满意度承压不打折。读不到店员名单不编心气，照旧足额。 */
  var avgSat = _soNightAvgSat(store.id);
  var weak = avgSat != null && avgSat < P.tasteWeakSatLine;
  var traffic = Math.round((1 + (t.traffic - 1) * (weak ? P.tasteWeakGainMul : 1)) * 10000) / 10000;
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    tier: tier, tierName: t.name, tierDesc: t.desc, cost: cost, days: t.days,
    startDay: day, endDay: day + t.days - 1,
    traffic: traffic, trafficPct: Math.round((traffic - 1) * 100),
    satDropPerDay: t.satDropPerDay, satDropTotal: Math.round(t.satDropPerDay * t.days * 10) / 10,
    crewCount: _soAnnivCrew(store.id).length, avgSat: avgSat, weak: weak,
    health: health, rating: rating, repEst: repEst, repRisk: repEst < 0,
    repNote: _soTasteRepNote(repEst, health, rating),
    cash: _soCash(), cashAfter: _soCash() - cost,
    lastStartDay: lastStart, cooldownLeft: 0,
    activeCount: _soTasteActiveCount(day), maxConcurrent: P.tasteMaxConcurrent,
    active: _soTasteActiveOf(store.id, day),
  };
  if (plan.active) {
    plan.ok = false;
    plan.reason = '这家店正办着社区试吃日（' + P.tasteTiers[plan.active.tier].name + '），' +
      _soDate(plan.active.endDay) + '尝完，先把这一场办好，不重复收费。';
    return plan;
  }
  var annivPending = _soAnnivPendingOf(store.id);
  if (annivPending && annivPending.endDay >= day && annivPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着店庆到' + _soDate(annivPending.endDay) + '，店里人已经够忙了，' +
      '试吃日和店庆叠在一起两头都招呼不好，等店庆热闹完再请街坊来尝。';
    return plan;
  }
  var banquetClash = _soBanquetClashDay(store.id, day, plan.endDay);
  if (banquetClash != null) {
    plan.ok = false;
    plan.reason = '这家店' + _soDate(banquetClash) + '订了团餐包场，那天座位都留给团餐客人了，' +
      '试吃日和包场撞在一起对不住街坊，等这单办完再请街坊来尝。';
    return plan;
  }
  var nightPending = _soNightPendingOf(store.id);
  if (nightPending && nightPending.endDay >= day && nightPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正开着晚档到' + _soDate(nightPending.endDay) + '，店里人夜里已经够熬了，' +
      '试吃日和晚档叠在一起两头都招呼不好，等晚档收档再请街坊来尝。';
    return plan;
  }
  var thanksPending = _soThanksPendingOf(store.id);
  if (thanksPending && thanksPending.endDay >= day && thanksPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店正办着老客答谢周到' + _soDate(thanksPending.endDay) + '，老客人正往店里来，' +
      '试吃日和答谢周叠在一起两头都招呼不好，等答谢周办完再请街坊来尝。';
    return plan;
  }
  var kinPending = _soKinPendingOf(store.id);
  if (kinPending && kinPending.endDay >= day && kinPending.startDay <= plan.endDay) {
    plan.ok = false;
    plan.reason = '这家店刚办完员工家属日，大家心气正热着到' + _soDate(kinPending.endDay) + '，' +
      '试吃日和家属日叠在一起店里人转不开身，等这一周过完再请街坊来尝。';
    return plan;
  }
  if (_soRenoing(store) || store.designProject) {
    plan.ok = false;
    plan.reason = '这家店正施工，门口围着，请街坊来尝也没地方坐，等重新开业稳下来再办。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再请街坊来尝。';
    return plan;
  }
  if (lastStart != null && day - lastStart < P.tasteCooldownDays) {
    plan.cooldownLeft = P.tasteCooldownDays - (day - lastStart);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(lastStart) + '刚办过社区试吃日，街坊的尝鲜劲还没散，再过 ' +
      plan.cooldownLeft + ' 天（满 ' + P.tasteCooldownDays + ' 天）再办下一场。';
    return plan;
  }
  if (plan.activeCount >= P.tasteMaxConcurrent) {
    plan.ok = false;
    plan.reason = '眼下已有 ' + plan.activeCount + ' 家店在办社区试吃日，人手和场面都铺不开；' +
      '全公司同时至多办 ' + P.tasteMaxConcurrent + ' 家，等一家尝完再轮这家。';
    return plan;
  }
  if (plan.cash < cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，' + t.name + '要 ' + _soMoney(cost) +
      '，还差 ' + _soMoney(cost - plan.cash) + '，等现金宽裕些再办。';
    return plan;
  }
  return plan;
}
/* 开办：预检通过才真扣现金、挂上试吃日子；扣钱失败整笔拒绝、
 * 什么都不改（连试吃日状态都不建）。重复点在预检就被拦下。
 * 开办现金先过大事聚合门（v2.91，见 _soActivityMajorGate）：
 * 被拦整笔零副作用，opts.founderConfirmed 为老板亲手确认后再办。 */
function storeTasteStart(storeOrId, tier, opts) {
  opts = (opts && typeof opts === 'object') ? opts : {};
  var plan = storeTastePlan(storeOrId, tier);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  if (!_soStartEnter('taste', plan.storeId)) { /* 扣钱事件里重入不双扣（v2.89 A5） */
    return { ok: false, reason: '刚才那一下已经在办了，先等它办完，不重复收费。', plan: plan };
  }
  var gateBlock = _soActivityMajorGate(opts, plan.cost, '办社区试吃日');
  if (gateBlock) {
    _soStartLeave('taste', plan.storeId);
    return _soActivityGateBlocked(gateBlock, plan);
  }
  var store = _soResolveListedStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '社区试吃日（' + plan.tierName + '）');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    _soActivityGateRollback(opts); /* 付款失败撤凭据，这笔不占聚合账 */
    _soStartLeave('taste', plan.storeId);
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，' + plan.tierName +
      '要 ' + _soMoney(plan.cost) + '，没能办成。', plan: plan };
  }
  _soActivityGateCommit(opts); /* 钱付出去，聚合账这一笔销账落定 */
  var a = _soTasteState();
  a.seq++;
  var rec = {
    id: a.seq, storeId: store.id, tier: plan.tier, status: '办着',
    startDay: plan.startDay, endDay: plan.endDay, cost: plan.cost,
    traffic: plan.traffic, avgSat: plan.avgSat, weak: plan.weak, repEst: plan.repEst,
    satThrough: plan.startDay - 1, satDays: 0,
  };
  _soSetKey(a.active, String(store.id), rec);
  _soSetKey(a.lastStart, String(store.id), plan.startDay);
  _soStartLeave('taste', plan.storeId); /* 记录挂上，预检接管防重复 */
  /* 开办当天街坊就来了：满意度先承压一天，余下日子日推进补 */
  _soTasteApplySat(store.id, plan.satDropPerDay);
  rec.satThrough = plan.startDay;
  rec.satDays = 1;
  var note = (store.name || '门店') + '办起社区试吃日了（' + plan.tierName + '：' + plan.tierDesc + '），花了 ' +
    _soMoney(plan.cost) + '，连办 ' + plan.days + ' 天到' + _soDate(plan.endDay) +
    '，这几天街坊尝完顺路进店，来客预计多约 ' + plan.trafficPct + '%，店里人招呼街坊也忙一些。' +
    (plan.weak
      ? '店里人眼下心气低，招呼街坊不过来，这次来客增益只兑现一半，先把大家的状态养回来。'
      : '') +
    plan.repNote;
  _soLog('tasteStart', store, note);
  _soFeed(note);
  _soEmit('tasteStart', store);
  return { ok: true, plan: plan, taste: rec, note: note };
}
/* 日推进结算试吃日：忙碌日满意度按天承压（跳天补齐、封顶总
 * 天数），尝完按店里健康分与评分结口碑后收场。状态翻转保证
 * 只结算一次，重复 tick/读档补跑不重复扣分不重复结口碑。
 * 店没在营业的日子不扣满意度，日子照常走过，复业后不补记
 * 停业那截；收场时店没开着，街坊没尝上，口碑不涨也不跌。 */
function _soTasteTick(day) {
  var P = STOREOPS_PARAMS;
  var done = [];
  if (!_soTastePeek()) return done;
  var a = _soTasteState();
  Object.keys(a.active).forEach(function (k) {
    var rec = a.active[k];
    var t = P.tasteTiers[rec.tier];
    if (day < rec.startDay) return;
    var store = _soStoreById(rec.storeId);
    var open = !!(store && _soStatus(store) === '营业中');
    var satTo = Math.min(day, rec.endDay);
    if (satTo > rec.satThrough) {
      if (open) {
        _soTasteApplySat(rec.storeId, t.satDropPerDay * (satTo - rec.satThrough));
        rec.satDays += satTo - rec.satThrough;
      }
      rec.satThrough = satTo;
    }
    if (day <= rec.endDay) return;
    /* 收场：先摘下在办记录再结口碑，防重复结算。办完日固定
     * 为尝完次日，跳天不落快进终点。 */
    delete a.active[k];
    var doneDay = rec.endDay + 1;
    var repDelta = open ? _soTasteRepDelta(store, rec.tier) : 0;
    var hist = {
      id: rec.id, storeId: rec.storeId, tier: rec.tier, status: '已办完',
      startDay: rec.startDay, endDay: rec.endDay, doneDay: doneDay, cost: rec.cost,
      repDelta: repDelta,
      satDropTotal: Math.round(t.satDropPerDay * rec.satDays * 10) / 10,
    };
    a.history.push(hist);
    if (a.history.length > P.tasteHistoryCap) a.history.splice(0, a.history.length - P.tasteHistoryCap);
    if (repDelta !== 0) {
      try {
        if (typeof custAddImpulse === 'function') custAddImpulse(rec.storeId, null, repDelta, null, 'tasteDay');
        else if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers &&
                 typeof GAME.mut.customers.addImpulse === 'function') {
          GAME.mut.customers.addImpulse(rec.storeId, null, repDelta, null, 'tasteDay');
        }
      } catch (e) {}
    }
    var name = (store && store.name) || '门店';
    var note = name + '的社区试吃日办完了（' + t.name + '，花了 ' + _soMoney(rec.cost) + '）。' +
      (!open
        ? '这几天店里没怎么开门，街坊没尝上，照常经营；先把店恢复营业稳下来，再请街坊来尝。'
        : repDelta > 0
          ? '街坊尝完记着这份好，往后口碑好一点；店里人忙了几天，慢慢缓回来。'
          : repDelta < 0
            ? '店里状态没跟上，街坊尝完有些失望，往后口碑受一点影响；先把店里稳下来再请街坊来尝。'
            : '街坊尝完照常散了；店里人忙了几天，慢慢缓回来。');
    _soLog('tasteDone', store || { id: rec.storeId, name: name }, note, doneDay);
    _soFeed(note);
    _soEmit('tasteDone', store || { id: rec.storeId });
    done.push(rec.storeId);
  });
  return done;
}
/* 单店详情里的试吃日一节：办着/冷却/可办三种样子，价钱与
 * 预计来客、口碑涨跌和店况差的风险摆明处。 */
function _soTasteHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var simple = storeTastePlan(store, 'simple');
  var lively = storeTastePlan(store, 'lively');
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">给' +
    _soEsc(store.name || '这家店') + '办社区试吃日</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (simple.active) {
    var rec = simple.active, t = P.tasteTiers[rec.tier];
    var left = Math.max(0, rec.endDay - day + 1);
    html += '<b>社区试吃日正办着 · 还剩 ' + left + ' 天</b>（' + t.name + '：' + _soEsc(t.desc) +
      '），' + _soDate(rec.endDay) + '尝完。这几天街坊尝完顺路进店，来客多约 ' +
      Math.round((rec.traffic - 1) * 100) + '%，店里人招呼街坊忙一些，大家满意度会小幅承压，忙完慢慢缓回来。' +
      (rec.weak ? '开办时店里人眼下心气低，招呼街坊不过来，这次来客增益只兑现一半。' : '') +
      '办完按店里样子结口碑，开办时预计口碑' + _soTasteRepText(_soNum(rec.repEst, 0)) + '。' +
      '这次花了 ' + _soMoney(rec.cost) + '。';
  } else {
    html += '简单办 ' + _soMoney(simple.cost) + '（' + _soEsc(P.tasteTiers.simple.desc) +
      '），热闹办 ' + _soMoney(lively.cost) + '（' + _soEsc(P.tasteTiers.lively.desc) +
      '），都是连办 ' + simple.days + ' 天。简单办来客预计多约 ' + simple.trafficPct +
      '%，热闹办多约 ' + lively.trafficPct + '%；店里人这几天招呼街坊会忙一些，满意度小幅承压。' +
      (simple.weak
        ? '店里人眼下心气低（平均满意度 ' + simple.avgSat + ' 分），招呼街坊不过来，这次来客增益只兑现一半，先把大家的状态养回来更划算。'
        : '') +
      '办完按店里样子结口碑：按眼下店况（健康 ' + simple.health + ' 分、评分 ' + simple.rating +
      '），简单办口碑预计' + _soTasteRepText(simple.repEst) +
      '，热闹办预计' + _soTasteRepText(lively.repEst) + '。' +
      (lively.repRisk
        ? '店里状态没跟上还请街坊来尝，街坊尝完容易失望、反而砸口碑，先把店里稳下来再办更划算。'
        : '店况跟得上，街坊尝完记着好，往后还愿意常来。') +
      '一家店 ' + P.tasteCooldownDays + ' 天办一场，全公司同时至多 ' + P.tasteMaxConcurrent + ' 家。';
    if (!simple.ok && simple.reason) html += '<br>' + _soEsc(simple.reason);
  }
  html += '</div><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
    '<button id="sdTasteSimpleBtn" class="actBtn" style="min-height:44px">简单办试吃日 · 花 ' +
    _soMoney(simple.cost) + ' · 连办 ' + simple.days + ' 天</button>' +
    '<button id="sdTasteLivelyBtn" class="actBtn" style="min-height:44px">热闹办试吃日 · 花 ' +
    _soMoney(lively.cost) + ' · 连办 ' + lively.days + ' 天</button></div>';
  return html;
}

function _soSetMsg(store, ok, text) {
  _storeOpsMsg = { storeId: store ? store.id : null, ok: !!ok, text: text || '' };
}
function storeOpsDetailHTML(storeOrId) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  if (!store) return '';
  var day = storeOpsDay();
  var plan = storeRenoPlan(store);
  var reno = store.reno;
  var ho = store.mgrHandover;
  var name = _soEsc(store.name || '这家店');
  var html = '<div class="miniCard glass" style="margin-bottom:12px;padding:14px 16px">';
  html += '<div style="font-size:15px;font-weight:900">装修升级 · 换店长</div>';

  /* --- 装修 --- */
  html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">';
  if (_soRenoing(store)) {
    var left = (reno && typeof reno.reopenDay === 'number') ? Math.max(0, reno.reopenDay - day) : 0;
    html += '<b>装修中 · 还剩 ' + left + ' 天</b>' +
      (reno && reno.reopenDay ? '，' + _soDate(reno.reopenDay) + '重新开业' : '') +
      '。工地围起来了，客人进不来，这几天没有进账。';
    if (reno) {
      html += '<br>这次花了 ' + _soMoney(reno.cost || 0) + '，完工后店面 ' +
        Math.min(P.renoAreaCap, _soNum(reno.areaBefore, 0) + P.renoAreaGain) + '㎡、' +
        Math.min(P.renoSeatsCap, _soNum(reno.seatsBefore, 0) + P.renoSeatsGain) + ' 个座位，评价会更好。';
    }
    html += '</div><div style="margin-top:8px"><button id="sdRenoBtn" class="actBtn" disabled ' +
      'style="min-height:44px;opacity:.6">装修中 · 还剩 ' + left + ' 天</button></div>';
  } else {
    if (reno && reno.status === '已完工' && typeof reno.doneDay === 'number') {
      html += '上次装修' + _soDate(reno.doneDay) + '完工重新开业，店面 ' + _soNum(store.area, 0) +
        '㎡、' + _soNum(store.seats, 0) + ' 个座位。';
      if (!plan.ok && plan.cooldownLeft > 0) html += '再过 ' + plan.cooldownLeft + ' 天能装下一轮。';
      html += '<br>';
    }
    html += '现在店面 ' + plan.areaBefore + '㎡、' + plan.seatsBefore + ' 个座位，健康 ' + plan.healthBefore +
      ' 分、评分 ' + plan.ratingBefore + '。装修一轮要关门停业 ' + plan.days + ' 天，完工后面积 +' +
      P.renoAreaGain + '㎡、座位 +' + P.renoSeatsGain + '，评价更好。';
    html += '</div><div style="margin-top:8px"><button id="sdRenoBtn" class="actBtn" ' +
      'style="min-height:44px">停业装修，花 ' + _soMoney(plan.cost) + ' · 停业 ' + plan.days + ' 天</button></div>';
  }

  /* --- v2.38 设计店面 --- */
  html += _soDesignHTML(store, day);

  /* --- v2.79 门店店庆日 --- */
  html += _soAnnivHTML(store, day);

  /* --- v2.80 企业团餐包场 --- */
  html += _soBanquetHTML(store, day);

  /* --- v2.84 延长营业 · 宵夜档 --- */
  html += _soNightHTML(store, day);

  /* --- v2.86 单店老客答谢周 --- */
  html += _soThanksHTML(store, day);

  /* --- v2.87 单店员工家属日 --- */
  html += _soKinHTML(store, day);

  /* --- v2.88 单店社区试吃日 --- */
  html += _soTasteHTML(store, day);

  /* --- v3.16 排班定档 --- */
  html += _soRosterHTML(store, day);

  /* --- 换店长 --- */
  html += '<div style="margin-top:14px;font-size:13px;font-weight:800">谁来接' + name + '？</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (ho && ho.status === '交接中') {
    var hoLeft = Math.max(0, ho.endDay - day + 1);
    html += '店长交接中：' + _soEsc(ho.from || '原店长') + '带' + _soEsc(ho.to || '') +
      '熟悉店里，还剩 ' + hoLeft + ' 天。店里照常营业，头几天难免生疏。';
  } else {
    html += '现任店长' + (store.mgr ? '是' + _soEsc(store.mgr) : '还没定') +
      '。换人要交接 ' + P.handoverDays + ' 天，交接费 ' + _soMoney(P.mgrChangeFee) + '，店里照常营业。';
    if (_soStatus(store) === '停业整顿') html += '这家店正停业整顿，新人正好接手整改。';
  }
  html += '</div>';
  var cands = storeMgrCandidates(store.id, 12);
  if (cands.length) {
    html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<select id="sdMgrSelect" style="min-height:44px;max-width:100%">' +
      cands.map(function (c) {
        return '<option value="' + _soEsc(c.id) + '">' + _soEsc(c.name) + ' · ' + _soEsc(c.pos) +
          ' · 能力 ' + c.ability + ' · 绩效 ' + c.perf + '</option>';
      }).join('') +
      '</select>' +
      '<button id="sdMgrBtn" class="actBtn" style="min-height:44px">换店长 · 交接费 ' + _soMoney(P.mgrChangeFee) + '</button></div>';
  } else {
    html += '<div style="margin-top:8px;font-size:12.5px">暂时没有能接店的人。先在人力那边培养几个储备店长，再来换。</div>' +
      '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<select id="sdMgrSelect" disabled style="min-height:44px"><option value="">没有能接店的人</option></select>' +
      '<button id="sdMgrBtn" class="actBtn" style="min-height:44px">换店长 · 交接费 ' + _soMoney(P.mgrChangeFee) + '</button></div>';
  }

  /* v2.45 运营深化：等级 / 区域经理巡店 / 例会 */
  html += _soDeepHTML(store, day);

  /* v2.48 其他门店证照抽查 */
  html += _soAggLicenseHTML();

  /* v2.40 铺子与租金：续租谈判/签约/搬迁/买物业/进综合体（property.js 未拼入时不出现） */
  try {
    if (typeof PROPERTY_READY !== 'undefined' && PROPERTY_READY && typeof propDetailHTML === 'function') {
      html += '</div>' + propDetailHTML(store) + '<div class="miniCard glass" style="margin-bottom:12px;padding:14px 16px">';
    }
  } catch (e) {}

  var msg = (_storeOpsMsg && String(_storeOpsMsg.storeId) === String(store.id)) ? _storeOpsMsg : null;
  html += '<div id="sdOpsMsg" style="margin-top:10px;font-size:12.5px;font-weight:700;line-height:1.7;' +
    (msg ? ('color:' + (msg.ok ? '#7BC98F' : '#FF9D9D')) : '') + '">' +
    (msg ? _soEsc(msg.text) : '') + '</div>';
  html += '</div>';
  return html;
}
function _soFind(root, sel) {
  if (!root) return null;
  try { if (typeof root.querySelector === 'function') return root.querySelector(sel); } catch (e) {}
  try {
    if (typeof root.getElementById === 'function' && sel.charAt(0) === '#') return root.getElementById(sel.slice(1));
  } catch (e) {}
  return null;
}
function _soConfirm(text) {
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text);
  } catch (e) {}
  try { if (typeof confirm === 'function') return !!confirm(text); } catch (e) {}
  return true;
}
function storeOpsBindDetail(root, storeOrId, rerender) {
  var store = _soResolveStore(storeOrId);
  if (!root || !store) return;
  function say(ok, text) {
    _soSetMsg(store, ok, text);
    var el = _soFind(root, '#sdOpsMsg');
    if (el) {
      el.textContent = text;
      if (el.style) el.style.color = ok ? '#7BC98F' : '#FF9D9D';
    }
  }
  function refresh() {
    if (typeof rerender === 'function') { try { rerender(); } catch (e) {} }
    /* 重画后把回话再写回新卡片（详情 HTML 本身也带 session 回话，双保险） */
    if (_storeOpsMsg) {
      var el = _soFind(root, '#sdOpsMsg');
      if (el && !el.textContent) {
        el.textContent = _storeOpsMsg.text;
        if (el.style) el.style.color = _storeOpsMsg.ok ? '#7BC98F' : '#FF9D9D';
      }
    }
  }
  var renoBtn = _soFind(root, '#sdRenoBtn');
  if (renoBtn && typeof renoBtn.addEventListener === 'function') {
    renoBtn.addEventListener('click', function () {
      var plan = storeRenoPlan(store);
      if (!plan.ok) { say(false, plan.reason); return; }
      var P = STOREOPS_PARAMS;
      var sure = _soConfirm(
        '给' + (store.name || '这家店') + '装修升级？\n' +
        '现在店面 ' + plan.areaBefore + '㎡、' + plan.seatsBefore + ' 个座位，这次报价 ' + _soMoney(plan.cost) +
        '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' + _soMoney(plan.cashAfter) + '）。\n' +
        '施工 ' + plan.days + ' 天，关门停业、没有进账，' + _soDate(plan.reopenDay) + '重新开业。\n' +
        '完工后面积 +' + P.renoAreaGain + '㎡（到 ' + plan.areaAfter + '㎡）、座位 +' + P.renoSeatsGain +
        '（到 ' + plan.seatsAfter + ' 个），健康 ' + plan.healthBefore + ' → ' + plan.healthAfter +
        ' 分、评分 ' + plan.ratingBefore + ' → ' + plan.ratingAfter + '，评价更好，证照也一并补齐。');
      if (!sure) return;
      var r = storeRenoStart(store.id);
      if (!r.ok) { say(false, r.reason); return; }
      say(true, (store.name || '这家店') + '关门装修了，花了 ' + _soMoney(plan.cost) + '，还剩 ' + plan.days +
        ' 天，' + _soDate(plan.reopenDay) + '重新开业。工地围起来了，客人进不来。');
      refresh();
    });
  }
  /* v2.38 设计店面：选择一变报价跟着变，开工前确认写清花费/工期/新样子 */
  function readDesignSel() {
    function val(id) { var el = _soFind(root, id); return el ? el.value : ''; }
    function num(id) { var v = parseFloat(val(id)); return isFinite(v) ? v : 0; }
    return {
      position: val('#sdDesignPosition'), style: val('#sdDesignStyle'),
      furniture: val('#sdDesignFurniture'), kitchenGear: val('#sdDesignGear'),
      flow: val('#sdDesignFlow'), mode: val('#sdDesignMode') === 'half' ? 'half' : 'full',
      layout: {
        dine: num('#sdDesignDine'), kitchen: num('#sdDesignKitchen'),
        room: num('#sdDesignRoom'), take: num('#sdDesignTake'),
      },
    };
  }
  function refreshDesignQuote() {
    var q = _soFind(root, '#sdDesignQuote');
    var btn = _soFind(root, '#sdDesignBtn');
    if (!q && !btn) return;
    var plan = storeDesignPlan(store, readDesignSel());
    if (q) q.textContent = _soDesignQuoteText(store, plan);
    if (btn && !store.designProject) {
      btn.textContent = '按这个样子开工 · ' + _soMoney(plan.cost) + ' · 施工 ' + plan.days + ' 天';
    }
  }
  ['#sdDesignPosition', '#sdDesignStyle', '#sdDesignFurniture', '#sdDesignGear', '#sdDesignFlow',
   '#sdDesignMode', '#sdDesignDine', '#sdDesignKitchen', '#sdDesignRoom', '#sdDesignTake'].forEach(function (id) {
    var el = _soFind(root, id);
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', refreshDesignQuote);
      el.addEventListener('input', refreshDesignQuote);
    }
  });
  var designBtn = _soFind(root, '#sdDesignBtn');
  if (designBtn && typeof designBtn.addEventListener === 'function' && !store.designProject) {
    designBtn.addEventListener('click', function () {
      var sel = readDesignSel();
      var plan = storeDesignPlan(store, sel);
      if (!plan.ok) { say(false, plan.reason); return; }
      var sure = _soConfirm(
        '把' + (store.name || '这家店') + '设计成新样子？\n' +
        _soDesignSummary(plan.design) + '。\n' +
        '这次报价 ' + _soMoney(plan.cost) + '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' +
        _soMoney(plan.cashAfter) + '）。\n' +
        (plan.mode === 'half'
          ? '半停业施工 ' + plan.days + ' 天，照常开门，只是半边店面围着，来客少一截，'
          : '关门停业施工 ' + plan.days + ' 天，没有进账，') +
        _soDate(plan.reopenDay) + '完工重新开业。\n' +
        '完工后 ' + plan.seatsAfter + ' 个座位（现在 ' + plan.seatsBefore + ' 个），来客' +
        _soDesignPctText(plan.traffic) + '，每桌花费' + _soDesignPctText(plan.ticket) + '。');
      if (!sure) return;
      var r = storeDesignStart(store.id, sel);
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  }
  try {
    var aggBtns = (root && typeof root.querySelectorAll === 'function') ? root.querySelectorAll('[data-so-agg-city]') : [];
    aggBtns.forEach(function (btn) {
      if (!btn || typeof btn.addEventListener !== 'function') return;
      btn.addEventListener('click', function () {
        var city = btn.getAttribute ? btn.getAttribute('data-so-agg-city') : '';
        var cnt = btn.getAttribute ? Number(btn.getAttribute('data-so-agg-count')) : 5;
        var P2 = STOREOPS_PARAMS;
        var cost = P2.aggLicenseInspectBase + P2.aggLicenseInspectPerStore * cnt;
        var sure = _soConfirm('派人抽查' + city + ' ' + cnt + ' 家门店的证照？派人花 ' + _soMoney(cost)
          + '；查出过期或缺证，罚款和补办钱当场交清（补办加收五成）。');
        if (!sure) return;
        var r = aggLicenseInspect(city, cnt);
        if (!r.ok) { say(false, r.reason); return; }
        say(true, '抽查了' + city + ' ' + r.count + ' 家：'
          + (r.issueCount ? '查出 ' + r.issueCount + ' 张过期或缺证，罚款 ' + _soMoney(r.fineTotal)
            + '、补办 ' + _soMoney(r.renewTotal) + ' 已交，补办办结了销掉。' : '证照都齐全。')
          + '抽查覆盖 ' + r.coveragePct + '%。');
        refresh();
      });
    });
  } catch (e) {}
  /* v2.79 店庆日：两档按钮，确认前摆清花费、热闹几天、员工忙碌与口碑说法 */
  [['#sdAnnivSimpleBtn', 'simple'], ['#sdAnnivLivelyBtn', 'lively']].forEach(function (pair) {
    var btn = _soFind(root, pair[0]);
    if (!btn || typeof btn.addEventListener !== 'function') return;
    btn.addEventListener('click', function () {
      var plan = storeAnnivPlan(store, pair[1]);
      if (!plan.ok) { say(false, plan.reason); return; }
      var sure = _soConfirm(
        '给' + (store.name || '这家店') + '办店庆（' + plan.tierName + '）？\n' +
        plan.tierDesc + '，热闹 ' + plan.days + ' 天，到' + _soDate(plan.endDay) + '。\n' +
        '这次花 ' + _soMoney(plan.cost) + '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' +
        _soMoney(plan.cashAfter) + '）。\n' +
        '这几天来客预计多约 ' + plan.trafficPct + '%。店里人会忙一些' +
        (plan.crewCount ? '，大家满意度合计约降 ' + plan.satDropTotal + ' 分，忙完慢慢缓回来' : '') + '。\n' +
        '办完看这几天真实生意：客人记着好，往后口碑会好一点；生意没起来，口碑也不硬涨。');
      if (!sure) return;
      var r = storeAnnivStart(store.id, pair[1]);
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  });
  /* v2.80 团餐包场：两档按钮，确认前摆清备菜钱、团餐款、占座压散客与口碑说法 */
  [['#sdBanquetHalfBtn', 'half'], ['#sdBanquetFullBtn', 'full']].forEach(function (pair) {
    var btn = _soFind(root, pair[0]);
    if (!btn || typeof btn.addEventListener !== 'function') return;
    btn.addEventListener('click', function () {
      var plan = storeBanquetPlan(store, pair[1]);
      if (!plan.ok) { say(false, plan.reason); return; }
      var sure = _soConfirm(
        '给' + (store.name || '这家店') + '接团餐包场（' + plan.tierName + '）？\n' +
        plan.tierDesc + '，' + _soDate(plan.eventDay) + '办，团餐客人占 ' + plan.occupySeats + ' 个座位。\n' +
        '备菜先花 ' + _soMoney(plan.cost) + '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' +
        _soMoney(plan.cashAfter) + '），团餐款 ' + _soMoney(plan.revenue) + ' 办完次日到账。\n' +
        '包场那天座位被团餐客人占着，散客预计少约 ' + plan.walkinPct + '%。店里人那天会忙一些' +
        (plan.crewCount ? '，大家满意度约降 ' + plan.satDrop + ' 分，忙完慢慢缓回来' : '') + '。\n' +
        (plan.repEst > 0
          ? '店里状态不错，客人吃得满意，往后口碑会好一点。'
          : plan.repEst < 0
            ? '店里状态眼下一般，客人要是不满意，往后口碑会受一点影响。'
            : '办完看客人吃得怎么样，口碑照实走。'));
      if (!sure) return;
      var r = storeBanquetStart(store.id, pair[1]);
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  });
  /* v2.84 延长营业·宵夜档：两档按钮，确认前摆清花费、开几天、
   * 预计来客、熬夜代价与状态跟不上增益打折、收档评分说法 */
  [['#sdNightLateBtn', 'late'], ['#sdNightNightBtn', 'night']].forEach(function (pair) {
    var btn = _soFind(root, pair[0]);
    if (!btn || typeof btn.addEventListener !== 'function') return;
    btn.addEventListener('click', function () {
      var plan = storeNightPlan(store, pair[1]);
      if (!plan.ok) { say(false, plan.reason); return; }
      var sure = _soConfirm(
        '给' + (store.name || '这家店') + '开晚档（' + plan.tierName + '）？\n' +
        plan.tierDesc + '，连开 ' + plan.days + ' 天到' + _soDate(plan.endDay) +
        '，每天开到' + plan.closeLabel + '。\n' +
        '夜班补贴与备料先花 ' + _soMoney(plan.cost) + '（账上现金 ' + _soMoney(plan.cash) +
        '，付完还剩 ' + _soMoney(plan.cashAfter) + '）。\n' +
        '这几天晚来的客人预计多约 ' + plan.trafficPct + '%' +
        (plan.weak ? '（店里人状态没跟上，深夜招呼不过来，增益只兑现一半）' : '') + '。' +
        '店里人夜里辛苦一些' +
        (plan.crewCount ? '，大家满意度合计约降 ' + plan.satDropTotal + ' 分、人也累一些，收档后慢慢缓回来' : '') + '。\n' +
        (plan.ratingEst > 0
          ? '店里状态不错，夜里客人吃得顺心，收档后评分会好一点。'
          : plan.ratingEst < 0
            ? '店里状态眼下一般，夜里客人要是等得久，收档后评分会受一点影响。'
            : '收档看夜里客人吃得怎么样，评分照实走。'));
      if (!sure) return;
      var r = storeNightStart(store.id, pair[1]);
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  });
  /* v2.86 老客答谢周：两档按钮，确认前摆清花费、连办几天、
   * 预计回访、店员忙碌与口碑说法（生意没起来口碑不硬涨） */
  [['#sdThanksSimpleBtn', 'simple'], ['#sdThanksLivelyBtn', 'lively']].forEach(function (pair) {
    var btn = _soFind(root, pair[0]);
    if (!btn || typeof btn.addEventListener !== 'function') return;
    btn.addEventListener('click', function () {
      var plan = storeThanksPlan(store, pair[1]);
      if (!plan.ok) { say(false, plan.reason); return; }
      var sure = _soConfirm(
        '给' + (store.name || '这家店') + '办老客答谢周（' + plan.tierName + '）？\n' +
        plan.tierDesc + '，连办 ' + plan.days + ' 天，到' + _soDate(plan.endDay) + '。\n' +
        '这次花 ' + _soMoney(plan.cost) + '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' +
        _soMoney(plan.cashAfter) + '）。\n' +
        '这几天老客人回访预计多约 ' + plan.trafficPct + '%。店里人招呼老客会忙一些' +
        (plan.crewCount ? '，大家满意度合计约降 ' + plan.satDropTotal + ' 分，忙完慢慢缓回来' : '') + '。\n' +
        (plan.weak
          ? '店里人眼下心气低（平均满意度 ' + plan.avgSat + ' 分），招呼老客不过来，这次回访增益只兑现一半，先把大家的状态养回来更划算。\n'
          : '') +
        '办完看这周真实生意：老客回来得热络、生意比办之前旺，往后口碑会好一点；生意没起来，口碑也不硬涨。\n' +
        '规矩先说清：这笔钱和近 30 天同类投入加起来满大事线，要先上董事会表决通过才能办；' +
        '退居二线时得你亲手拍板。拆到多家店一家一家办也累计，绕不过去。');
      if (!sure) return;
      var r = storeThanksStart(store.id, pair[1]);
      if (r && !r.ok && r.needFounderConfirm &&
          _soConfirm(r.reason + '\n\n你确认亲手拍板办这场老客答谢周吗？'))
        r = storeThanksStart(store.id, pair[1], { founderConfirmed: true });
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  });
  /* v2.87 员工家属日：两档按钮，确认前摆清花费、热乎几天、
   * 预计来客、满意度回升与心气低时提振减半的说法 */
  [['#sdKinSimpleBtn', 'simple'], ['#sdKinLivelyBtn', 'lively']].forEach(function (pair) {
    var btn = _soFind(root, pair[0]);
    if (!btn || typeof btn.addEventListener !== 'function') return;
    btn.addEventListener('click', function () {
      var plan = storeKinPlan(store, pair[1]);
      if (!plan.ok) { say(false, plan.reason); return; }
      var sure = _soConfirm(
        '给' + (store.name || '这家店') + '办员工家属日（' + plan.tierName + '）？\n' +
        plan.tierDesc + '。家属当天来，往后 ' + plan.days + ' 天大家心气热着，到' + _soDate(plan.endDay) + '。\n' +
        '这次花 ' + _soMoney(plan.cost) + '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' +
        _soMoney(plan.cashAfter) + '）。\n' +
        '这几天大家招呼客人更勤，来客预计多约 ' + plan.trafficPct + '%。' +
        (plan.crewCount ? '店员满意度合计约回升 ' + plan.satGainTotal + ' 分，心气好了往后留人也更容易。' : '') + '\n' +
        (plan.weak
          ? '店里人眼下心气低（平均满意度 ' + plan.avgSat + ' 分），家属来了看见大家累，这次提振只兑现一半，先把大家的状态养回来更划算。'
          : '店里人心气跟得上，家里人来一趟，提振能足额兑现。') + '\n' +
        '规矩先说清：这笔钱和近 30 天同类投入加起来满大事线，要先上董事会表决通过才能办；' +
        '退居二线时得你亲手拍板。拆到多家店一家一家办也累计，绕不过去。');
      if (!sure) return;
      var r = storeKinStart(store.id, pair[1]);
      if (r && !r.ok && r.needFounderConfirm &&
          _soConfirm(r.reason + '\n\n你确认亲手拍板办这场员工家属日吗？'))
        r = storeKinStart(store.id, pair[1], { founderConfirmed: true });
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  });
  /* v2.88 社区试吃日：两档按钮，确认前摆清花费、连办几天、
   * 预计来客、店员忙碌与口碑涨跌（店况差先说清砸口碑的风险） */
  [['#sdTasteSimpleBtn', 'simple'], ['#sdTasteLivelyBtn', 'lively']].forEach(function (pair) {
    var btn = _soFind(root, pair[0]);
    if (!btn || typeof btn.addEventListener !== 'function') return;
    btn.addEventListener('click', function () {
      var plan = storeTastePlan(store, pair[1]);
      if (!plan.ok) { say(false, plan.reason); return; }
      var sure = _soConfirm(
        '给' + (store.name || '这家店') + '办社区试吃日（' + plan.tierName + '）？\n' +
        plan.tierDesc + '，连办 ' + plan.days + ' 天，到' + _soDate(plan.endDay) + '。\n' +
        '这次花 ' + _soMoney(plan.cost) + '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' +
        _soMoney(plan.cashAfter) + '）。\n' +
        '这几天街坊尝完顺路进店，来客预计多约 ' + plan.trafficPct + '%。店里人招呼街坊会忙一些' +
        (plan.crewCount ? '，大家满意度合计约降 ' + plan.satDropTotal + ' 分，忙完慢慢缓回来' : '') + '。\n' +
        (plan.weak
          ? '店里人眼下心气低（平均满意度 ' + plan.avgSat + ' 分），招呼街坊不过来，这次来客增益只兑现一半，先把大家的状态养回来更划算。\n'
          : '') +
        plan.repNote + '\n' +
        '规矩先说清：这笔钱和近 30 天同类投入加起来满大事线，要先上董事会表决通过才能办；' +
        '退居二线时得你亲手拍板。拆到多家店一家一家办也累计，绕不过去。');
      if (!sure) return;
      var r = storeTasteStart(store.id, pair[1]);
      if (r && !r.ok && r.needFounderConfirm &&
          _soConfirm(r.reason + '\n\n你确认亲手拍板办这场社区试吃日吗？'))
        r = storeTasteStart(store.id, pair[1], { founderConfirmed: true });
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  });
  /* v3.16 排班定档：点档位先看人效账预览，定档按钮才真改；
   * 选中态同步 aria-pressed 与底色，预览区 aria-live 播报。 */
  var rosterPick = (function () {
    var cur = storeRosterOf(store);
    return cur && cur.mode !== 'standard' ? cur.mode : 'full';
  })();
  [['#sdRosterLeanBtn', 'lean'], ['#sdRosterStandardBtn', 'standard'],
   ['#sdRosterFullBtn', 'full']].forEach(function (pair) {
    var btn = _soFind(root, pair[0]);
    if (!btn || typeof btn.addEventListener !== 'function') return;
    btn.addEventListener('click', function () {
      rosterPick = pair[1];
      [['#sdRosterLeanBtn', 'lean'], ['#sdRosterStandardBtn', 'standard'],
       ['#sdRosterFullBtn', 'full']].forEach(function (p2) {
        var b2 = _soFind(root, p2[0]);
        if (!b2) return;
        var on = p2[1] === rosterPick;
        if (typeof b2.setAttribute === 'function') {
          b2.setAttribute('aria-pressed', on ? 'true' : 'false');
        }
        if (b2.style) {
          b2.style.background = on ? 'rgba(201,162,75,.28)' : 'rgba(255,255,255,.04)';
        }
      });
      var prev = _soFind(root, '#sdRosterPreview');
      if (prev) prev.innerHTML = _soRosterPreviewText(store, storeRosterPlan(store, rosterPick));
    });
  });
  var rosterSetBtn = _soFind(root, '#sdRosterSetBtn');
  if (rosterSetBtn && typeof rosterSetBtn.addEventListener === 'function') {
    rosterSetBtn.addEventListener('click', function () {
      var plan = storeRosterPlan(store, rosterPick);
      if (!plan.ok) { say(false, plan.reason); return; }
      var sure = _soConfirm(
        '把' + (store.name || '这家店') + '的排班定成' + plan.modeName + '？\n' +
        plan.modeDesc + '，' + _soDate(plan.effectiveDay) + '起生效，一直排到改档为止' +
        '（改档至少隔 ' + STOREOPS_PARAMS.rosterChangeCooldownDays + ' 天）。\n' +
        (plan.dailyDelta > 0
          ? '每天多花 ' + _soMoney(plan.dailyDelta) + ' 兼职工时钱，从现金里按天扣' +
            '（账上现金 ' + _soMoney(plan.cash) + '）；哪天发不出来，排班自动回标准档，不欠店员的钱。\n'
          : plan.dailyDelta < 0
            ? '每天省 ' + _soMoney(-plan.dailyDelta) + ' 兼职工时钱，按天回账。\n'
            : '工时钱照旧。\n') +
        '平日来客预计' + (plan.trafficWeekdayPct === 0 ? '照旧'
          : (plan.trafficWeekdayPct > 0 ? '多约 ' : '少约 ') +
            Math.abs(plan.trafficWeekdayPct) + '%') +
        '，周末' + (plan.trafficWeekendPct === 0 ? '照旧'
          : (plan.trafficWeekendPct > 0 ? '多约 ' : '少约 ') +
            Math.abs(plan.trafficWeekendPct) + '%') + '。\n' +
        (plan.mode === 'lean'
          ? '店里人高峰更累、心气慢慢往下走；排满两周客人等得久，评分要受一点影响。'
          : plan.mode === 'full'
            ? '店里人松一口气、心气慢慢往上走；排满两周客人吃得顺心，评分会好一点。'
            : '回到平常排法，店里人和客人照旧。'));
      if (!sure) return;
      var r = storeRosterSet(store.id, rosterPick);
      if (r && !r.ok && r.needFounderConfirm &&
          _soConfirm(r.reason + '\n\n你确认亲手拍板定这个排班吗？')) {
        r = storeRosterSet(store.id, rosterPick, { founderConfirmed: true });
      }
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  }
  var mgrBtn = _soFind(root, '#sdMgrBtn');
  if (mgrBtn && typeof mgrBtn.addEventListener === 'function') {
    mgrBtn.addEventListener('click', function () {
      var sel = _soFind(root, '#sdMgrSelect');
      var empId = sel ? sel.value : '';
      var plan = storeMgrChangePlan(store.id, empId === '' ? null : empId);
      if (!plan.ok) { say(false, plan.reason); return; }
      var P = STOREOPS_PARAMS;
      var sure = _soConfirm(
        '让' + plan.to.name + '接' + (store.name || '这家店') + '？\n' +
        '新人' + plan.to.name + '（' + plan.to.pos + '，能力 ' + plan.to.ability + '、绩效 ' + plan.to.perf +
        '）来接店，现任' + (plan.from || '店长空缺') + '把账目、钥匙和熟客一样样交代清楚，交接 ' +
        P.handoverDays + ' 天，店里照常营业。\n' +
        plan.fate + '\n' +
        '交接费 ' + _soMoney(P.mgrChangeFee) + '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' +
        _soMoney(plan.cashAfter) + '）。头几天生疏，健康 ' + plan.healthBefore + ' → ' + plan.healthAfter +
        ' 分、评分 ' + plan.ratingBefore + ' → ' + plan.ratingAfter + '，交接完慢慢稳回来。' +
        (plan.warning ? ('\n' + plan.warning) : ''));
      if (!sure) return;
      var r = storeMgrChange(store.id, empId);
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  }
  _soDeepBind(root, store, say, refresh);
}

/* ================= v2.45 运营深化：分级 / 巡店 / 例会 =================
 * 状态在 GAME.state.storeops.deep（懒种子）：没办过任何一件事就没有
 * 这个字段，开局数字与旧档一模一样。钱只走 GAME.mut.money.spend；
 * 预检不过一分不动。到期事项（月费/月薪/巡店/复查/降级/决议复盘）
 * 全靠 dueDay + 状态翻转结算，opsDeepTick 重复调用不重复扣钱；
 * 读与动作入口先懒结算，集成组也可把 opsDeepTick 挂日界
 * （storeOpsDayTick 已顺带调用，time 事件订阅自动跑）。
 * 来客影响只有一个出口 opsDeepTrafficFactor，乘进
 * storeOpsTrafficFactor 一次并封顶，与装修/设计/物业各算各的、不重叠。 */
function _soDeepPeek() {
  var st = _soPeekState();
  return (st && st.deep && typeof st.deep === 'object') ? st.deep : null;
}
function _soDeepState() {
  var st = storeOpsState();
  if (!st.deep || typeof st.deep !== 'object') {
    st.deep = { seq: 0, grades: {}, regionMgrs: [], inspections: [], meetings: [],
      nextGradeDay: null, morale: null, lastMeetingDay: {} };
  }
  var d = st.deep;
  if (typeof d.seq !== 'number') d.seq = 0;
  if (!d.grades || typeof d.grades !== 'object') d.grades = {};
  if (!Array.isArray(d.regionMgrs)) d.regionMgrs = [];
  if (!Array.isArray(d.inspections)) d.inspections = [];
  if (!Array.isArray(d.meetings)) d.meetings = [];
  if (!d.lastMeetingDay || typeof d.lastMeetingDay !== 'object') d.lastMeetingDay = {};
  return d;
}
function _soDeepSpend(amount, why) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money &&
        typeof GAME.mut.money.spend === 'function') return !!GAME.mut.money.spend(amount, why);
  } catch (e) {}
  return false;
}
function _soDeepId(d, prefix) { d.seq++; return prefix + d.seq; }

/* ---------- 门店分级 ---------- */
/* 综合分只看店里真实近况：今日营收、评分、健康、店龄（没记开业日的
 * 老店按开满一年算，与扩张那边同一口径）。 */
function opsGradeScore(storeOrId) {
  var store = _soResolveStore(storeOrId);
  if (!store) return null;
  var rev = _soNum(store.revenue, 0), rating = _soNum(store.rating, 0), health = _soNum(store.health, 0);
  var age = (typeof store.openDay === 'number') ? Math.max(0, storeOpsDay() - store.openDay) : 365;
  var ageScore = age >= 365 ? 10 : age >= 180 ? 7 : age >= 90 ? 4 : 2;
  var score = _soClamp(rev / 9000, 0, 1) * 35 + _soClamp(rating / 5, 0, 1) * 25 +
    _soClamp(health / 100, 0, 1) * 25 + ageScore;
  return { score: Math.round(score * 10) / 10, revenue: rev, rating: rating, health: health, ageDays: age };
}
function _soGradeByScore(score) {
  var P = STOREOPS_PARAMS;
  return score >= P.deepFlagshipScore ? 'flagship' : score >= P.deepStandardScore ? 'standard' : 'nurture';
}
var _SO_GRADE_RANK = { nurture: 0, standard: 1, flagship: 2 };
function _soGradeName(g) { return (STOREOPS_PARAMS.deepGrades[g] || {}).name || g; }
function _soSetGrade(d, store, grade, day, via) {
  var rec = d.grades[String(store.id)];
  if (!rec) {
    rec = { storeId: store.id, grade: grade, sinceDay: day, lastChangeDay: day,
      manualUntil: 0, nextFeeDay: day + 30, warning: null, unpaid: false, history: [] };
    d.grades[String(store.id)] = rec;
  } else {
    rec.history.push({ day: day, from: rec.grade, to: grade, via: via });
    if (rec.history.length > 20) rec.history.splice(0, rec.history.length - 20); /* v2.81 超长一次截断，不逐条 shift */
    rec.grade = grade; rec.sinceDay = day; rec.lastChangeDay = day; rec.warning = null;
    /* 月费节奏不因换级重排：已排好的 nextFeeDay 照旧，到期按新等级收。 */
    if (typeof rec.nextFeeDay !== 'number') rec.nextFeeDay = day + 30;
  }
  return rec;
}
/* 按近况给所有营业中的店定级（第一次定级免费，之后每 30 天自动复评；
 * 手动定过的店在锁定期内不被自动改动。降级先预警、给整改期）。 */
function opsGradeEvaluateAll() {
  opsDeepTick();
  var d = _soDeepState(), day = storeOpsDay(), rows = [];
  var list = _soStoreList();
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s || _soStatus(s) === '停业整顿') continue;
    var sc = opsGradeScore(s), want = _soGradeByScore(sc.score);
    var rec = d.grades[String(s.id)];
    if (!rec) { rec = _soSetGrade(d, s, want, day, '定级'); rows.push({ storeId: s.id, grade: want, score: sc.score, changed: true }); continue; }
    if (rec.manualUntil > day) { rows.push({ storeId: s.id, grade: rec.grade, score: sc.score, changed: false, locked: true }); continue; }
    if (_SO_GRADE_RANK[want] > _SO_GRADE_RANK[rec.grade]) {
      _soSetGrade(d, s, want, day, '复评升级');
      rows.push({ storeId: s.id, grade: want, score: sc.score, changed: true });
    } else if (_SO_GRADE_RANK[want] < _SO_GRADE_RANK[rec.grade]) {
      if (!rec.warning) {
        rec.warning = { toGrade: want, sinceDay: day, dueDay: day + STOREOPS_PARAMS.deepDowngradeGraceDays, score: sc.score };
        _soFeed((s.name || '门店') + '近况撑不住' + _soGradeName(rec.grade) + '了，先预警：' +
          STOREOPS_PARAMS.deepDowngradeGraceDays + ' 天内把营收、评分和店面状态拉回来，不然降到' + _soGradeName(want) + '。');
      }
      rows.push({ storeId: s.id, grade: rec.grade, score: sc.score, changed: false, warning: rec.warning });
    } else {
      rec.warning = null;
      rows.push({ storeId: s.id, grade: rec.grade, score: sc.score, changed: false });
    }
  }
  d.nextGradeDay = day + STOREOPS_PARAMS.deepGradeCycleDays;
  _soLog('gradeEval', null, '给 ' + rows.length + ' 家店按近况定级/复评。');
  _soEmit('gradeEval', null);
  return { ok: true, day: day, rows: rows, nextGradeDay: d.nextGradeDay };
}
/* 手动调整等级：真扣调整费，30 天内只能调一次，定下后 60 天自动复评
 * 不改它；硬抬旗舰要综合分够格，防刷倾斜。 */
function opsGradeAdjust(storeOrId, grade) {
  opsDeepTick();
  var P = STOREOPS_PARAMS, store = _soResolveStore(storeOrId), day = storeOpsDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。' };
  if (!P.deepGrades[grade]) return { ok: false, reason: '等级只能选旗舰店、标准店或培育店。' };
  var d = _soDeepState(), rec = d.grades[String(store.id)];
  if (rec && rec.grade === grade) return { ok: false, reason: (store.name || '这家店') + '已经是' + _soGradeName(grade) + '了，不用再调。' };
  if (rec && day - rec.lastChangeDay < P.deepAdjustCooldown) {
    return { ok: false, reason: (store.name || '这家店') + _soDate(rec.lastChangeDay) + '刚调过级，店里先按这个等级跑满 ' +
      P.deepAdjustCooldown + ' 天，再过 ' + (P.deepAdjustCooldown - (day - rec.lastChangeDay)) + ' 天再调。' };
  }
  var sc = opsGradeScore(store);
  if (grade === 'flagship' && sc.score < P.deepManualFlagshipMin) {
    return { ok: false, reason: (store.name || '这家店') + '近况综合 ' + sc.score + ' 分，离旗舰店还差一截（至少 ' +
      P.deepManualFlagshipMin + ' 分），先把营收、评分和店面状态做上去再抬。' };
  }
  if (_soCash() < P.deepAdjustFee) {
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，调整等级要 ' + _soMoney(P.deepAdjustFee) + '，等现金宽裕些再调。' };
  }
  if (!_soDeepSpend(P.deepAdjustFee, (store.name || '门店') + '调整等级')) {
    return { ok: false, reason: '账上现金不够，没能调整等级。' };
  }
  var from = rec ? rec.grade : null;
  rec = _soSetGrade(d, store, grade, day, '手动调整');
  rec.manualUntil = day + P.deepManualLockDays;
  var note = (store.name || '门店') + (from ? ('从' + _soGradeName(from) + '调到') : '定为') + _soGradeName(grade) +
    '，调整费 ' + _soMoney(P.deepAdjustFee) + '；往后每月运营投入 ' + _soMoney(P.deepGrades[grade].fee30) + '。';
  _soLog('gradeAdjust', store, note); _soFeed(note); _soEmit('gradeAdjust', store);
  return { ok: true, storeId: store.id, from: from, grade: grade, fee: P.deepAdjustFee, note: note };
}
function opsGradeOf(storeOrId) {
  opsDeepTick();
  var store = _soResolveStore(storeOrId);
  if (!store) return null;
  var d = _soDeepPeek(), rec = d ? d.grades[String(store.id)] : null;
  var sc = opsGradeScore(store);
  if (!rec) return { storeId: store.id, grade: null, suggested: _soGradeByScore(sc.score), score: sc.score, detail: sc };
  return { storeId: store.id, grade: rec.grade, gradeName: _soGradeName(rec.grade),
    suggested: _soGradeByScore(sc.score), score: sc.score, detail: sc,
    sinceDay: rec.sinceDay, manualUntil: rec.manualUntil, nextFeeDay: rec.nextFeeDay,
    fee30: STOREOPS_PARAMS.deepGrades[rec.grade].fee30, warning: rec.warning || null,
    unpaid: !!rec.unpaid, history: rec.history || [] };
}

/* ---------- 区域经理巡店 ---------- */
function _soRegionMgrOf(city) {
  var d = _soDeepPeek();
  if (!d || !city) return null;
  for (var i = 0; i < d.regionMgrs.length; i++) if (d.regionMgrs[i].city === city) return d.regionMgrs[i];
  return null;
}
function _soCityStores(city) {
  return _soStoreList().filter(function (s) { return s && s.city === city; });
}
/* 能任区域经理的人：运营管理中心骨干，或能力与绩效都 ≥75；现任店长、
 * 已任区域经理的不入围。 */
function opsRegionMgrCandidates(city) {
  opsDeepTick();
  var emps = _soEmpList(), out = [];
  if (!emps) { out.note = '花名册还没备好，可以先新聘一位区域经理。'; return out; }
  var mgrNames = {}, taken = {};
  _soStoreList().forEach(function (s) { if (s && s.mgr) mgrNames[s.mgr] = true; });
  var d = _soDeepPeek();
  if (d) d.regionMgrs.forEach(function (r) { if (r.empId != null) taken[String(r.empId)] = true; });
  emps.forEach(function (e) {
    if (!e || e.id == null || !e.name) return;
    if (e.status && e.status !== '在职') return;
    if (mgrNames[e.name] || taken[String(e.id)]) return;
    var ok = (e.dept === 'ops' && _soNum(e.ability, 0) >= 70) ||
      (_soNum(e.ability, 0) >= 75 && _soNum(e.perf, 0) >= 75);
    if (!ok) return;
    out.push({ id: e.id, name: e.name, pos: _soEmpPos(e), dept: e.dept || '',
      ability: _soNum(e.ability, 0), perf: _soNum(e.perf, 0), salary: _soNum(e.salary, 0) });
  });
  out.sort(function (a, b) { return (b.ability + b.perf) - (a.ability + a.perf); });
  return out.slice(0, 12);
}
var _SO_HIRE_NAMES = ['周建军', '吴晓峰', '郑海涛', '孙丽华', '胡志强', '郭春梅', '何俊杰', '罗玉兰'];
/* 任命或新聘区域经理（opts: {empId} 任命现有骨干 / {hire:true, name?}
 * 新聘；cycleDays 巡店周期 7/14/30）。一座城市一位，真扣任命/签约费，
 * 往后每月津贴或月薪在到期日真扣。 */
function opsAppointRegionMgr(city, opts) {
  opsDeepTick();
  var P = STOREOPS_PARAMS, day = storeOpsDay();
  opts = opts || {};
  if (!city) return { ok: false, reason: '先选一座城市，再定谁管这一片。' };
  if (!_soCityStores(city).length) return { ok: false, reason: city + '还没有咱们的店，先开店再设区域经理。' };
  if (_soRegionMgrOf(city)) return { ok: false, reason: city + '已经有区域经理' + _soRegionMgrOf(city).name + '了，先撤换再任命新人。' };
  var cycle = [7, 14, 30].indexOf(opts.cycleDays) >= 0 ? opts.cycleDays : 14;
  var d = _soDeepState(), rec, fee, note;
  if (opts.hire) {
    fee = P.deepRegionHireFee;
    if (_soCash() < fee) return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，新聘区域经理签约费要 ' + _soMoney(fee) + '。' };
    if (!_soDeepSpend(fee, city + '区域经理签约费')) return { ok: false, reason: '账上现金不够，没能聘成。' };
    var name = opts.name || _SO_HIRE_NAMES[d.seq % _SO_HIRE_NAMES.length];
    rec = { id: _soDeepId(d, 'RM'), city: city, name: name, empId: null, hired: true,
      sinceDay: day, cycleDays: cycle, nextInspectDay: day + 3, lastInspectDay: null,
      nextPayDay: day + 30, pay30: P.deepRegionHireSalary30, unpaid: false, inspectCount: 0 };
    var emps = _soEmpList();
    if (emps) {
      var emp = { id: 'rm-' + rec.id, name: name, pos: '区域经理', slot: '区域经理', dept: 'ops',
        ability: 78, perf: 75, salary: P.deepRegionHireSalary30, workload: 85, status: '在职' };
      emps.push(emp); rec.empId = emp.id;
    }
    note = name + '新聘为' + city + '区域经理，签约费 ' + _soMoney(fee) + '，月薪 ' +
      _soMoney(P.deepRegionHireSalary30) + '，每 ' + cycle + ' 天巡一轮店。';
  } else {
    var emp2 = _soEmpById(opts.empId);
    if (!emp2) return { ok: false, reason: '先挑一位能管这一片的人，或直接新聘一位。' };
    var cands = opsRegionMgrCandidates(city);
    if (!cands.some(function (c) { return String(c.id) === String(emp2.id); })) {
      return { ok: false, reason: emp2.name + '眼下接不了这一片（要运营管理中心骨干，或能力与绩效都到 75 以上，且不能正管着一家店）。' };
    }
    fee = P.deepRegionAppointFee;
    if (_soCash() < fee) return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，任命费要 ' + _soMoney(fee) + '。' };
    if (!_soDeepSpend(fee, city + '区域经理任命费')) return { ok: false, reason: '账上现金不够，没能任命。' };
    rec = { id: _soDeepId(d, 'RM'), city: city, name: emp2.name, empId: emp2.id, hired: false,
      sinceDay: day, cycleDays: cycle, nextInspectDay: day + 3, lastInspectDay: null,
      nextPayDay: day + 30, pay30: P.deepRegionAllowance30, unpaid: false, inspectCount: 0,
      prevPos: _soEmpPos(emp2), prevDept: emp2.dept || '' };
    emp2.pos = '区域经理'; if (emp2.slot !== undefined) emp2.slot = '区域经理';
    emp2.dept = 'ops'; emp2.workload = Math.min(115, Math.max(_soNum(emp2.workload, 0), 90));
    note = emp2.name + '任' + city + '区域经理，任命费 ' + _soMoney(fee) + '，每月区域津贴 ' +
      _soMoney(P.deepRegionAllowance30) + '，每 ' + cycle + ' 天巡一轮店。';
  }
  d.regionMgrs.push(rec);
  _soLog('regionMgr', null, note); _soFeed(note); _soEmit('regionMgr', null);
  return { ok: true, mgr: rec, fee: fee, note: note };
}
function opsRemoveRegionMgr(city) {
  opsDeepTick();
  var P = STOREOPS_PARAMS, d = _soDeepPeek(), rec = _soRegionMgrOf(city);
  if (!rec) return { ok: false, reason: city + '还没有区域经理。' };
  var fee = rec.hired ? P.deepRegionSeveranceHire : P.deepRegionSeveranceAppoint;
  if (_soCash() < fee) return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，撤换要结清 ' + _soMoney(fee) + '，先缓一缓。' };
  if (!_soDeepSpend(fee, city + '区域经理撤换结清')) return { ok: false, reason: '账上现金不够，没能撤换。' };
  d.regionMgrs = d.regionMgrs.filter(function (r) { return r !== rec; });
  var emp = rec.empId != null ? _soEmpById(rec.empId) : null;
  if (emp && rec.hired) emp.status = '离职';
  else if (emp) { emp.pos = rec.prevPos || '运营督导'; if (emp.slot !== undefined) emp.slot = emp.pos; emp.dept = rec.prevDept || 'ops'; }
  var note = rec.name + '不再管' + city + '这一片，结清了 ' + _soMoney(fee) + '；没销项的整改还挂在店里，等新人接着盯。';
  _soLog('regionMgrRemove', null, note); _soFeed(note); _soEmit('regionMgrRemove', null);
  return { ok: true, fee: fee, note: note };
}
function _soInspectIssues(store) {
  var issues = [];
  if (_soNum(store.health, 0) < 75) issues.push('店面状态只有 ' + _soNum(store.health, 0) + ' 分，后厨和前厅都得收拾');
  if (_soNum(store.rating, 0) < 4.2) issues.push('评分 ' + _soNum(store.rating, 0) + '，客人抱怨得盯着改');
  if (_soNum(store.revenue, 0) < 4000) issues.push('今日营收 ' + _soMoney(_soNum(store.revenue, 0)) + '，进店的人太少');
  if (store.cert && store.cert !== '齐全') issues.push('证照是「' + store.cert + '」，得补齐');
  return issues;
}
/* 巡一轮：真扣差旅费，逐店看真实近况，有问题立整改（7 天期限），
 * 没问题记通过、店里状态略好。现金不够整轮顺延，不白巡。
 * v2.46 跳天补轮：day 是这一轮原定要巡的日子，补巡时逐轮按原定日子
 * 落记录、逐轮真扣差旅；同一家店上一条整改还没销项的，后面补的轮次
 * 只记跟进、不再立一条新的整改，免得同一件事重复花钱、重复受罚。 */
function _soRunInspection(d, rec, day, opts) {
  var P = STOREOPS_PARAMS;
  opts = opts || {};
  var stores = _soCityStores(rec.city).filter(function (s) { return _soStatus(s) === '营业中'; });
  if (!stores.length) { rec.nextInspectDay = day + rec.cycleDays; return { ok: false, skipped: true, reason: rec.city + '眼下没有营业中的店，这一轮先跳过。', records: [] }; }
  var cost = P.deepInspectBaseCost + P.deepInspectPerStore * stores.length;
  if (_soCash() < cost) {
    /* 补轮时原定日子不动，现金宽裕了从这一轮接着补，不跳过、不重排。 */
    rec.nextInspectDay = opts.catchUp ? day : day + 1; rec.pendingInspect = true;
    return { ok: false, pending: true, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，' + rec.name + '巡' + rec.city +
      '一轮差旅要 ' + _soMoney(cost) + '，顺延到明天再看。', cost: cost, records: [] };
  }
  if (!_soDeepSpend(cost, rec.city + '区域巡店差旅')) return { ok: false, reason: '账上现金不够，这一轮巡店没跑成。', cost: cost, records: [] };
  rec.pendingInspect = false;
  rec.lastInspectDay = day; rec.nextInspectDay = day + rec.cycleDays; rec.inspectCount++;
  var records = [];
  stores.forEach(function (s) {
    var issues = _soInspectIssues(s);
    /* 上一条整改还没销项：这一轮只跟进同一件事，不立新整改、不另定期限。 */
    var open = issues.length ? d.inspections.find(function (x) {
      return String(x.storeId) === String(s.id) && (x.status === '待整改' || x.status === '待复查');
    }) : null;
    var r = { id: _soDeepId(d, 'IN'), storeId: s.id, storeName: s.name || '', city: rec.city,
      mgrName: rec.name, day: day, issues: issues,
      status: !issues.length ? '已通过' : open ? '整改跟进' : '待整改',
      dueDay: (issues.length && !open) ? day + P.deepRectifyDays : null, recheckDay: null, failCount: 0,
      followOf: open ? open.id : null, travelCost: null };
    d.inspections.push(r); records.push(r);
    if (!issues.length) s.health = Math.min(100, _soNum(s.health, 0) + 1);
    else if (!open) _soFeed(rec.name + '巡到' + (s.name || '门店') + '，查出 ' + issues.length + ' 处要改：' + issues.join('；') +
      '。' + _soDate(r.dueDay) + '前整改完，区域经理再来复查。');
  });
  /* 差旅逐轮留账：整轮差旅记在这一轮的记录上，补几轮就有几笔。 */
  if (records.length) records[0].travelCost = cost;
  while (d.inspections.length > P.deepInspectionCap) {
    var idx = d.inspections.findIndex(function (r) { return r.status === '已通过' || r.status === '已销项' || r.status === '整改跟进'; });
    if (idx < 0) break;
    d.inspections.splice(idx, 1);
  }
  var bad = records.filter(function (r) { return r.status === '待整改'; }).length;
  var follow = records.filter(function (r) { return r.status === '整改跟进'; }).length;
  var note = (opts.catchUp ? ('补上' + _soDate(day) + '该巡的那一轮：') : '') +
    rec.name + '巡完' + rec.city + ' ' + stores.length + ' 家店，差旅 ' + _soMoney(cost) +
    (bad ? ('，' + bad + ' 家立了整改') : '，家家都过关') +
    (follow ? ('，' + follow + ' 家上一条整改还没销项，这一轮只跟进、不重复立') : '') + '。';
  _soLog('inspect', null, note); _soFeed(note); _soEmit('inspect', null);
  return { ok: true, cost: cost, day: day, records: records, note: note };
}
function opsInspectNow(city) {
  opsDeepTick();
  var rec = _soRegionMgrOf(city), day = storeOpsDay();
  if (!rec) return { ok: false, reason: city + '还没有区域经理，先任命或新聘一位再巡店。' };
  if (rec.lastInspectDay != null && day - rec.lastInspectDay < STOREOPS_PARAMS.deepInspectMinGap) {
    return { ok: false, reason: rec.name + _soDate(rec.lastInspectDay) + '刚巡过' + city + '，店里先改着，过 ' +
      (STOREOPS_PARAMS.deepInspectMinGap - (day - rec.lastInspectDay)) + ' 天再巡。' };
  }
  return _soRunInspection(_soDeepState(), rec, day);
}
/* 整改：按问题条数真花钱收拾，店面状态和评分跟着好一点，
 * 3 天后区域经理复查，过了才销项。 */
function opsRectify(inspectionId) {
  opsDeepTick();
  var P = STOREOPS_PARAMS, d = _soDeepPeek(), day = storeOpsDay();
  var r = d ? d.inspections.find(function (x) { return String(x.id) === String(inspectionId); }) : null;
  if (!r) return { ok: false, reason: '没找到这条整改记录，先刷新再看。' };
  if (r.status !== '待整改') return { ok: false, reason: '这条整改眼下是「' + r.status + '」，不用再办一遍。' };
  var store = _soStoreById(r.storeId);
  if (!store) return { ok: false, reason: '这家店已经不在门店表里了。' };
  var cost = P.deepRectifyPerIssue * Math.max(1, r.issues.length);
  if (_soCash() < cost) return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，整改这 ' + r.issues.length + ' 处要 ' + _soMoney(cost) + '。' };
  if (!_soDeepSpend(cost, (store.name || '门店') + '巡店整改')) return { ok: false, reason: '账上现金不够，整改没办成。' };
  store.health = Math.min(100, _soNum(store.health, 0) + 4 * r.issues.length);
  store.rating = Math.min(5, _soR2(_soNum(store.rating, 0) + 0.05 * r.issues.length));
  if (r.issues.some(function (t) { return t.indexOf('证照') >= 0; })) store.cert = '齐全';
  r.status = '待复查'; r.rectifyDay = day; r.rectifyCost = cost; r.recheckDay = day + P.deepRecheckDays;
  var note = (store.name || '门店') + '把巡店查出的 ' + r.issues.length + ' 处都收拾了，花了 ' + _soMoney(cost) +
    '，' + _soDate(r.recheckDay) + '等' + r.mgrName + '来复查。';
  _soLog('rectify', store, note); _soFeed(note); _soEmit('rectify', store);
  return { ok: true, cost: cost, inspection: r, note: note };
}
function opsInspections(storeOrId) {
  opsDeepTick();
  var d = _soDeepPeek();
  if (!d) return [];
  var store = storeOrId != null ? _soResolveStore(storeOrId) : null;
  return d.inspections.filter(function (r) { return !store || String(r.storeId) === String(store.id); }).slice();
}
/* 巡店覆盖：近 30 天被巡过的店占这一片几成；覆盖高店里更稳，
 * 有逾期没改的，客人也看得出店里乱。 */
function _soCoverage(city, day) {
  var d = _soDeepPeek(), stores = _soCityStores(city);
  if (!d || !stores.length) return { covered: 0, total: stores.length, rate: 0 };
  var seen = {};
  d.inspections.forEach(function (r) { if (r.city === city && day - r.day < 30) seen[String(r.storeId)] = true; });
  var covered = stores.filter(function (s) { return seen[String(s.id)]; }).length;
  return { covered: covered, total: stores.length, rate: covered / stores.length };
}

/* ---------- 经营例会与复盘 ---------- */
function _soMeetingAgenda(kind, day) {
  var stores = _soStoreList().filter(function (s) { return s && _soStatus(s) === '营业中'; });
  var agenda = [], resolutions = [];
  if (!stores.length) return { agenda: agenda, resolutions: resolutions, stores: stores };
  var byHealth = stores.slice().sort(function (a, b) { return _soNum(a.health, 0) - _soNum(b.health, 0); });
  var byRating = stores.slice().sort(function (a, b) { return _soNum(a.rating, 0) - _soNum(b.rating, 0); });
  var revTotal = stores.reduce(function (n, s) { return n + _soNum(s.revenue, 0); }, 0);
  var revAvg = Math.round(revTotal / stores.length);
  var weak = byHealth[0], lowRate = byRating[0];
  agenda.push('全公司 ' + stores.length + ' 家营业中的店，今日营收共 ' + _soMoney(revTotal) + '，平均一家 ' + _soMoney(revAvg) + '。');
  agenda.push('店面状态最弱的是' + (weak.name || '门店') + '（' + _soNum(weak.health, 0) + ' 分），评分最低的是' +
    (lowRate.name || '门店') + '（' + _soNum(lowRate.rating, 0) + '）。');
  var d = _soDeepPeek();
  var open = d ? d.inspections.filter(function (r) { return r.status === '待整改' || r.status === '待复查'; }) : [];
  if (open.length) agenda.push('巡店整改还有 ' + open.length + ' 条没销项，逐条对了期限。');
  var warns = [];
  if (d) Object.keys(d.grades).forEach(function (k) { if (d.grades[k].warning) warns.push(k); });
  if (warns.length) agenda.push('有 ' + warns.length + ' 家店挂着降级预警，整改期内得把近况拉回来。');
  var dueDays = STOREOPS_PARAMS.deepMeeting[kind].dueDays;
  /* v2.46 候选议题：照当期真实近况摆出来，玩家挑哪几条就议哪几条；
   * 每条都带一件到期能对着数复盘的事。没挑时照旧议前两条（有整改
   * 没销项的再加整改那条），与以前开的例会一模一样。 */
  var byRev = stores.slice().sort(function (a, b) { return _soNum(a.revenue, 0) - _soNum(b.revenue, 0); });
  var lowRev = byRev[0];
  var ratingTarget = Math.min(4.9, _soR2(_soNum(lowRate.rating, 0) + 0.1));
  var candidates = [
    { id: 'health', title: '把最弱的店拉起来',
      agenda: '店面状态最弱的是' + (weak.name || '门店') + '（' + _soNum(weak.health, 0) + ' 分），店长当场说了难处和打算。',
      resolution: { metric: 'health', storeId: weak.id, storeName: weak.name || '',
        text: '把' + (weak.name || '门店') + '的店面状态从 ' + _soNum(weak.health, 0) + ' 分提到 ' +
          Math.min(95, _soNum(weak.health, 0) + 5) + ' 分',
        baseline: _soNum(weak.health, 0), target: Math.min(95, _soNum(weak.health, 0) + 5),
        dueDay: day + dueDays, status: '待复盘' } },
    { id: 'revAvg', title: '全公司营收往上走',
      agenda: '全公司 ' + stores.length + ' 家营业中的店，今日营收共 ' + _soMoney(revTotal) + '，平均一家 ' + _soMoney(revAvg) + '。',
      resolution: { metric: 'revAvg', storeId: null, storeName: '',
        text: '全公司平均一家店的今日营收从 ' + _soMoney(revAvg) + ' 提到 ' + _soMoney(Math.round(revAvg * 1.05)),
        baseline: revAvg, target: Math.round(revAvg * 1.05), dueDay: day + dueDays, status: '待复盘' } },
    { id: 'rating', title: '评分最低的店怎么改',
      agenda: '评分最低的是' + (lowRate.name || '门店') + '（' + _soNum(lowRate.rating, 0) + '），客人抱怨最多的几处逐条过了。',
      resolution: { metric: 'rating', storeId: lowRate.id, storeName: lowRate.name || '',
        text: '把' + (lowRate.name || '门店') + '的评分从 ' + _soNum(lowRate.rating, 0) + ' 提到 ' + ratingTarget,
        baseline: _soNum(lowRate.rating, 0), target: ratingTarget, dueDay: day + dueDays, status: '待复盘' } },
    { id: 'lowRev', title: '营收垫底的店怎么带',
      agenda: '今日营收垫底的是' + (lowRev.name || '门店') + '（' + _soMoney(_soNum(lowRev.revenue, 0)) + '），进店的人少在哪儿，会上掰开了说。',
      resolution: { metric: 'storeRevenue', storeId: lowRev.id, storeName: lowRev.name || '',
        text: '把' + (lowRev.name || '门店') + '的今日营收从 ' + _soMoney(_soNum(lowRev.revenue, 0)) +
          ' 提到 ' + _soMoney(Math.round(_soNum(lowRev.revenue, 0) * 1.1)),
        baseline: _soNum(lowRev.revenue, 0), target: Math.round(_soNum(lowRev.revenue, 0) * 1.1),
        dueDay: day + dueDays, status: '待复盘' } },
  ];
  if (open.length) candidates.push({ id: 'rectify', title: '巡店整改逐条销项',
    agenda: '巡店整改还有 ' + open.length + ' 条没销项，逐条对了期限。',
    resolution: { metric: 'rectify', storeId: null, storeName: '',
      text: '巡店整改 ' + open.length + ' 条全部销项', baseline: open.length, target: 0,
      dueDay: day + dueDays, status: '待复盘' } });
  if (warns.length) candidates.push({ id: 'warning', title: '挂着降级预警的店',
    agenda: '有 ' + warns.length + ' 家店挂着降级预警，整改期内得把近况拉回来。',
    resolution: { metric: 'warning', storeId: null, storeName: '',
      text: '挂着降级预警的 ' + warns.length + ' 家店全部把近况拉回来、撤掉预警',
      baseline: warns.length, target: 0, dueDay: day + dueDays, status: '待复盘' } });
  resolutions.push(candidates[0].resolution, candidates[1].resolution);
  if (open.length) resolutions.push(candidates.filter(function (c) { return c.id === 'rectify'; })[0].resolution);
  return { agenda: agenda, resolutions: resolutions, stores: stores, candidates: candidates };
}
/* 这次例会能议的事：只看不花钱、不留状态，玩家挑完再开会。 */
function opsMeetingCandidates(kind) {
  opsDeepTick();
  kind = STOREOPS_PARAMS.deepMeeting[kind] ? kind : 'week';
  var built = _soMeetingAgenda(kind, storeOpsDay());
  return (built.candidates || []).map(function (c) {
    return { id: c.id, title: c.title, agenda: c.agenda,
      resolutionText: c.resolution.text, baseline: c.resolution.baseline,
      target: c.resolution.target, dueDay: c.resolution.dueDay };
  });
}
/* 开例会：真扣场地茶水与大家的时间成本。议题可以由玩家从候选里挑
 * （opts.topics 传议题 id 数组，最多三条），挑哪条议哪条、决议就定
 * 哪条；不挑照旧。决议定下目标和期限，纪要留档，到期逐条复盘结算。
 * 挑的议题眼下议不了（比如没有没销项的整改）整场不开、一分不扣。 */
function opsHoldMeeting(kind, opts) {
  opsDeepTick();
  var P = STOREOPS_PARAMS, day = storeOpsDay();
  kind = P.deepMeeting[kind] ? kind : 'week';
  var cfg = P.deepMeeting[kind], d = _soDeepState();
  var last = d.lastMeetingDay[kind];
  if (typeof last === 'number' && day - last < cfg.gap) {
    return { ok: false, reason: _soDate(last) + '刚开过' + cfg.name + '，决议还没到期复盘，再过 ' + (cfg.gap - (day - last)) + ' 天再开。' };
  }
  var built = _soMeetingAgenda(kind, day);
  if (!built.stores.length) return { ok: false, reason: '眼下没有营业中的店，例会先不开。' };
  var topics = null;
  if (opts && (Array.isArray(opts) || Array.isArray(opts.topics))) {
    var want = Array.isArray(opts) ? opts : opts.topics;
    var seen = {}, picked = [];
    want.forEach(function (id) {
      if (seen[id]) return; seen[id] = true;
      var c = (built.candidates || []).find(function (x) { return x.id === id; });
      if (c) picked.push(c);
    });
    if (!picked.length) return { ok: false, reason: '先挑至少一条这次要议的事，再开例会。' };
    if (picked.length > 3) return { ok: false, reason: '一次例会最多议三件事，挑最要紧的三条。' };
    topics = picked;
    built = { stores: built.stores,
      agenda: picked.map(function (c) { return c.agenda; }),
      resolutions: picked.map(function (c) { return c.resolution; }) };
  }
  var cost = cfg.base + cfg.perStore * built.stores.length;
  if (_soCash() < cost) return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，开这次' + cfg.name + '要 ' + _soMoney(cost) + '。' };
  if (!_soDeepSpend(cost, cfg.name + '费用')) return { ok: false, reason: '账上现金不够，例会没开成。' };
  var m = { id: _soDeepId(d, 'MT'), kind: kind, name: cfg.name, day: day, cost: cost,
    agenda: built.agenda, resolutions: built.resolutions, reviewedDay: null,
    topics: topics ? topics.map(function (c) { return c.id; }) : null,
    topicTitles: topics ? topics.map(function (c) { return c.title; }) : null };
  m.minutes = _soDate(day) + cfg.name + '纪要：' + built.agenda.join('') +
    '会上定了 ' + built.resolutions.length + ' 件事：' +
    built.resolutions.map(function (r) { return r.text + '（' + _soDate(r.dueDay) + '前）'; }).join('；') + '。';
  d.meetings.push(m);
  if (d.meetings.length > P.deepMeetingCap) d.meetings.splice(0, d.meetings.length - P.deepMeetingCap); /* v2.81 超长一次截断，不逐条 shift */
  d.lastMeetingDay[kind] = day;
  _soLog('meeting', null, m.minutes); _soFeed(m.minutes); _soEmit('meeting', null);
  return { ok: true, meeting: m, cost: cost, note: m.minutes };
}
function opsMeetings() {
  opsDeepTick();
  var d = _soDeepPeek();
  return d ? d.meetings.slice().reverse() : [];
}
function _soResolutionValue(r) {
  if (r.metric === 'health') {
    var s = _soStoreById(r.storeId);
    return s ? _soNum(s.health, 0) : 0;
  }
  if (r.metric === 'revAvg') {
    var stores = _soStoreList().filter(function (x) { return x && _soStatus(x) === '营业中'; });
    if (!stores.length) return 0;
    return Math.round(stores.reduce(function (n, x) { return n + _soNum(x.revenue, 0); }, 0) / stores.length);
  }
  if (r.metric === 'rectify') {
    var d = _soDeepPeek();
    return d ? d.inspections.filter(function (x) { return x.status === '待整改' || x.status === '待复查'; }).length : 0;
  }
  if (r.metric === 'rating') {
    var s2 = _soStoreById(r.storeId);
    return s2 ? _soNum(s2.rating, 0) : 0;
  }
  if (r.metric === 'storeRevenue') {
    var s3 = _soStoreById(r.storeId);
    return s3 ? _soNum(s3.revenue, 0) : 0;
  }
  if (r.metric === 'warning') {
    var d2 = _soDeepPeek(), n = 0;
    if (d2) Object.keys(d2.grades).forEach(function (k) { if (d2.grades[k].warning) n++; });
    return n;
  }
  return 0;
}

/* ---------- 来客影响（唯一出口，合并封顶） ---------- */
function opsDeepTrafficFactor(storeOrId, day) {
  var P = STOREOPS_PARAMS, store = _soResolveStore(storeOrId), d = _soDeepPeek();
  if (!store || !d) return 1;
  var dd = (typeof day === 'number') ? day : storeOpsDay();
  var f = 1, rec = d.grades[String(store.id)];
  if (rec && P.deepGrades[rec.grade] && !rec.unpaid) f *= P.deepGrades[rec.grade].traffic;
  if (_soRegionMgrOf(store.city)) {
    var cov = _soCoverage(store.city, dd);
    if (cov.rate >= 0.8) f *= 1.01; else if (cov.rate >= 0.5) f *= 1.005;
    var overdue = d.inspections.some(function (r) {
      return String(r.storeId) === String(store.id) && r.status === '待整改' && r.dueDay != null && dd > r.dueDay;
    });
    if (overdue) f *= 0.99;
  }
  if (d.morale && typeof d.morale.untilDay === 'number' && dd <= d.morale.untilDay) f *= d.morale.factor;
  return _soR2(_soClamp(f, P.deepTrafficMin, P.deepTrafficMax) * 10000) / 10000;
}

/* ---------- 到期结算（幂等） ---------- */
function opsDeepTick(day) {
  var d = _soDeepPeek();
  var dd = (typeof day === 'number') ? Math.floor(day) : storeOpsDay();
  var out = { ok: true, day: dd, fees: [], pays: [], inspected: [], rechecked: [],
    downgraded: [], warningsCleared: [], reviewed: [], overdue: [] };
  if (!d) return out;
  _soDeepState(); // 补齐旧档缺的字段，不洗已有状态
  var P = STOREOPS_PARAMS;
  /* 分级月费：到期按当前等级收，补跑几期收几期；现金不够停在这一期，
   * 倾斜先暂停，现金宽裕后下一次结算补上，只收一次。 */
  Object.keys(d.grades).forEach(function (k) {
    var rec = d.grades[k], store = _soStoreById(rec.storeId);
    var guard = 0;
    while (typeof rec.nextFeeDay === 'number' && rec.nextFeeDay <= dd && guard++ < 24) {
      var fee = P.deepGrades[rec.grade] ? P.deepGrades[rec.grade].fee30 : 0;
      if (fee > 0 && !_soDeepSpend(fee, ((store && store.name) || '门店') + _soGradeName(rec.grade) + '运营投入')) {
        rec.unpaid = true; break;
      }
      rec.unpaid = false; rec.nextFeeDay += 30; out.fees.push({ storeId: rec.storeId, fee: fee });
    }
    /* 降级预警到期：近况拉回来就撤预警，还撑不住才真降。 */
    if (rec.warning && dd >= rec.warning.dueDay && store) {
      var want = _soGradeByScore(opsGradeScore(store).score);
      if (_SO_GRADE_RANK[want] >= _SO_GRADE_RANK[rec.grade]) {
        rec.warning = null; out.warningsCleared.push(rec.storeId);
        _soFeed((store.name || '门店') + '把近况拉回来了，降级预警撤了，保住' + _soGradeName(rec.grade) + '。');
      } else {
        var from = rec.grade;
        _soSetGrade(d, store, want, dd, '预警到期降级');
        out.downgraded.push(rec.storeId);
        _soFeed((store.name || '门店') + '整改期过了近况还是没拉回来，从' + _soGradeName(from) + '降到' + _soGradeName(want) + '，资源倾斜跟着收。');
      }
    }
  });
  /* 满 30 天自动复评（手动锁定的店跳过，降级仍走预警）。 */
  if (typeof d.nextGradeDay === 'number' && dd >= d.nextGradeDay && Object.keys(d.grades).length) {
    d.nextGradeDay = dd + P.deepGradeCycleDays;
    _soStoreList().forEach(function (s) {
      if (!s) return;
      var rec = d.grades[String(s.id)];
      if (!rec) { _soSetGrade(d, s, _soGradeByScore(opsGradeScore(s).score), dd, '定级'); return; }
      if (rec.manualUntil > dd || rec.warning) return;
      var want = _soGradeByScore(opsGradeScore(s).score);
      if (_SO_GRADE_RANK[want] > _SO_GRADE_RANK[rec.grade]) _soSetGrade(d, s, want, dd, '复评升级');
      else if (_SO_GRADE_RANK[want] < _SO_GRADE_RANK[rec.grade]) {
        rec.warning = { toGrade: want, sinceDay: dd, dueDay: dd + P.deepDowngradeGraceDays, score: opsGradeScore(s).score };
        _soFeed((s.name || '门店') + '近况撑不住' + _soGradeName(rec.grade) + '了，先预警：' +
          P.deepDowngradeGraceDays + ' 天内拉回来，不然降到' + _soGradeName(want) + '。');
      }
    });
  }
  /* 区域经理月津贴/月薪与到期巡店。 */
  d.regionMgrs.forEach(function (rec) {
    var guard = 0;
    while (typeof rec.nextPayDay === 'number' && rec.nextPayDay <= dd && guard++ < 24) {
      if (!_soDeepSpend(rec.pay30, rec.city + '区域经理' + (rec.hired ? '月薪' : '区域津贴'))) { rec.unpaid = true; break; }
      rec.unpaid = false; rec.nextPayDay += 30; out.pays.push({ city: rec.city, fee: rec.pay30 });
    }
    /* 跳天补轮：快进跨过几轮就按原定日子逐轮补几轮，差旅逐轮真扣；
     * 现金不够停在没跑成的那一轮，下次结算从那一轮接着补。
     * 一次最多补 60 轮，剩下的下一次结算继续，不丢轮次。 */
    if (!rec.unpaid) {
      var guardI = 0;
      while (typeof rec.nextInspectDay === 'number' && dd >= rec.nextInspectDay && guardI++ < 60) {
        var dueDay = rec.nextInspectDay;
        var r = _soRunInspection(d, rec, dueDay, { catchUp: dueDay < dd });
        if (r.ok) { out.inspected.push({ city: rec.city, day: dueDay, cost: r.cost }); continue; }
        if (r.skipped) continue; /* 没营业中的店：这一轮跳过，接着看下一轮 */
        break; /* 现金不够：停在这一轮 */
      }
    }
  });
  /* 整改复查与逾期。 */
  d.inspections.forEach(function (r) {
    var store = _soStoreById(r.storeId);
    if (r.status === '待复查' && typeof r.recheckDay === 'number' && dd >= r.recheckDay && store) {
      if (_soNum(store.health, 0) >= 75 && _soNum(store.rating, 0) >= 4.2) {
        r.status = '已销项'; r.closedDay = dd;
        store.health = Math.min(100, _soNum(store.health, 0) + 2);
        _soFeed(r.mgrName + '复查' + (store.name || '门店') + '过关，这条整改销项了。');
      } else {
        r.status = '待整改'; r.failCount = (r.failCount || 0) + 1;
        r.dueDay = dd + P.deepRectifyDays; r.recheckDay = null;
        _soFeed(r.mgrName + '复查' + (store.name || '门店') + '没过关（店面状态 ' + _soNum(store.health, 0) +
          ' 分、评分 ' + _soNum(store.rating, 0) + '），退回再改，' + _soDate(r.dueDay) + '前交。');
      }
      out.rechecked.push(r.id);
    } else if (r.status === '待整改' && typeof r.dueDay === 'number' && dd > r.dueDay && store &&
               r.penalizedDueDay !== r.dueDay) {
      r.penalizedDueDay = r.dueDay;
      store.health = Math.max(0, _soNum(store.health, 0) - 2);
      out.overdue.push(r.id);
      _soFeed((store.name || '门店') + '的巡店整改过了期限还没改，店里越拖越乱，店面状态又差了。');
    }
  });
  /* 例会决议到期复盘：达成发奖金、大家士气好一阵；没达成不发，
   * 士气低一阵。奖金现金不够先挂账，宽裕后补发、只发一次。 */
  d.meetings.forEach(function (m) {
    var cfg = P.deepMeeting[m.kind] || P.deepMeeting.week;
    m.resolutions.forEach(function (r) {
      if (r.status === '待复盘' && dd >= r.dueDay) {
        var val = _soResolutionValue(r);
        var hit = (r.metric === 'rectify' || r.metric === 'warning') ? val <= r.target : val >= r.target;
        r.value = val; r.reviewedDay = dd;
        r.status = hit ? '已达成' : '未达成';
        if (hit) {
          r.bonus = cfg.bonus; r.bonusPaid = false;
          d.morale = { factor: 1.01, untilDay: dd + 14, note: m.name + '决议达成' };
          var s2 = r.storeId != null ? _soStoreById(r.storeId) : null;
          if (s2) s2.health = Math.min(100, _soNum(s2.health, 0) + 2);
        } else {
          d.morale = { factor: 0.995, untilDay: dd + 7, note: m.name + '决议未达成' };
        }
        out.reviewed.push({ meetingId: m.id, text: r.text, status: r.status, value: val });
        _soFeed(m.name + '决议复盘：「' + r.text + '」' + (hit ? '做到了，奖金 ' + _soMoney(cfg.bonus) + ' 发下去，大家干劲足。' :
          '没做到（实际 ' + val + '），奖金不发，这阵子士气有点低。'));
      }
      if (r.status === '已达成' && r.bonus && !r.bonusPaid) {
        if (_soDeepSpend(r.bonus, m.name + '决议达成奖金')) r.bonusPaid = true;
      }
    });
    if (!m.reviewedDay && m.resolutions.every(function (r) { return r.status !== '待复盘'; })) m.reviewedDay = dd;
  });
  return out;
}
function opsDeepOverview() {
  opsDeepTick();
  var day = storeOpsDay(), d = _soDeepPeek();
  var cities = {};
  _soStoreList().forEach(function (s) { if (s && s.city) cities[s.city] = true; });
  return {
    day: day,
    grades: _soStoreList().map(function (s) { return opsGradeOf(s); }),
    regionMgrs: (d ? d.regionMgrs : []).map(function (r) {
      var cov = _soCoverage(r.city, day);
      return { city: r.city, name: r.name, hired: r.hired, cycleDays: r.cycleDays,
        nextInspectDay: r.nextInspectDay, lastInspectDay: r.lastInspectDay,
        coverage: cov, unpaid: !!r.unpaid };
    }),
    citiesWithoutMgr: Object.keys(cities).filter(function (c) { return !_soRegionMgrOf(c); }),
    openInspections: d ? d.inspections.filter(function (r) { return r.status === '待整改' || r.status === '待复查'; }) : [],
    meetings: opsMeetings(),
    meetingCandidates: opsMeetingCandidates('week'),
    morale: d ? d.morale : null,
  };
}

/* ---------- 界面：接进单店详情卡 ---------- */
function _soDeepHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var g = opsGradeOf(store);
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">这家店的等级</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (g.grade) {
    html += '现在是<b>' + g.gradeName + '</b>（综合 ' + g.score + ' 分，看营收、评分、店面状态和开店年头），每月运营投入 ' +
      _soMoney(g.fee30) + (g.grade === 'flagship' ? '，资源往这家店倾斜，来客多一截。' :
        g.grade === 'nurture' ? '，先少投入、慢慢养，来客略少一点。' : '，照寻常节奏经营。');
    if (g.warning) html += '<br><b>降级预警中</b>：' + _soDate(g.warning.dueDay) + '前把近况拉回来，不然降到' +
      _soGradeName(g.warning.toGrade) + '。';
    if (g.unpaid) html += '<br>这个月的运营投入还没付上，倾斜先停着，现金宽裕了自动补上。';
  } else {
    html += '还没给这家店定级。照近况看能定<b>' + _soGradeName(g.suggested) + '</b>（综合 ' + g.score +
      ' 分）。定级后旗舰店每月投入 ' + _soMoney(P.deepGrades.flagship.fee30) + '、来客多一截，培育店每月 ' +
      _soMoney(P.deepGrades.nurture.fee30) + '、来客略少。';
  }
  html += '</div><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">';
  if (!g.grade) html += '<button id="sdGradeEvalBtn" class="actBtn" style="min-height:44px">给全公司门店定级</button>';
  html += '<select id="sdGradeSelect" style="min-height:44px">' +
    Object.keys(P.deepGrades).map(function (k) {
      return '<option value="' + k + '"' + (k === (g.grade || g.suggested) ? ' selected' : '') + '>' +
        P.deepGrades[k].name + ' · 每月 ' + _soMoney(P.deepGrades[k].fee30) + '</option>';
    }).join('') + '</select>' +
    '<button id="sdGradeBtn" class="actBtn" style="min-height:44px">调整等级 · ' + _soMoney(P.deepAdjustFee) + '</button></div>';
  /* 区域经理与巡店 */
  var city = store.city || '';
  var rec = _soRegionMgrOf(city);
  html += '<div style="margin-top:14px;font-size:13px;font-weight:800">' + _soEsc(city) + '这一片谁盯着</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (rec) {
    var cov = _soCoverage(city, day);
    html += '区域经理是<b>' + _soEsc(rec.name) + '</b>，每 ' + rec.cycleDays + ' 天巡一轮，' +
      (rec.lastInspectDay != null ? ('上次巡店' + _soDate(rec.lastInspectDay) + '，') : '') +
      '下次' + _soDate(rec.nextInspectDay) + '。近一个月巡过 ' + cov.covered + '/' + cov.total + ' 家店' +
      (cov.rate >= 0.8 ? '，这一片盯得紧，店里稳当。' : '。') +
      (rec.unpaid ? '这个月的' + (rec.hired ? '月薪' : '津贴') + '还没付上，巡店先停着。' : '');
  } else {
    html += _soEsc(city) + '还没有区域经理。设一位定期巡店，查出问题立整改、复查销项，店里不容易松劲。' +
      '任命现有骨干 ' + _soMoney(P.deepRegionAppointFee) + '、每月津贴 ' + _soMoney(P.deepRegionAllowance30) +
      '；新聘签约费 ' + _soMoney(P.deepRegionHireFee) + '、月薪 ' + _soMoney(P.deepRegionHireSalary30) + '。';
  }
  html += '</div>';
  if (!rec) {
    var cands = opsRegionMgrCandidates(city);
    html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<select id="sdRegionSelect" style="min-height:44px;max-width:100%">' +
      (cands.length ? cands.map(function (c) {
        return '<option value="' + _soEsc(c.id) + '">' + _soEsc(c.name) + ' · ' + _soEsc(c.pos) +
          ' · 能力 ' + c.ability + ' · 绩效 ' + c.perf + '</option>';
      }).join('') : '<option value="">没有能接这一片的人</option>') + '</select>' +
      '<button id="sdRegionBtn" class="actBtn" style="min-height:44px">任命区域经理</button>' +
      '<button id="sdRegionHireBtn" class="actBtn" style="min-height:44px">新聘一位 · ' + _soMoney(P.deepRegionHireFee) + '</button></div>';
  } else {
    html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<button id="sdInspectBtn" class="actBtn" style="min-height:44px">现在巡一轮' + _soEsc(city) + '</button>' +
      '<button id="sdRegionRemoveBtn" class="actBtn" style="min-height:44px">撤换区域经理</button></div>';
  }
  var mine = opsInspections(store).filter(function (r) { return r.status === '待整改' || r.status === '待复查'; });
  mine.forEach(function (r) {
    html += '<div style="margin-top:8px;font-size:12.5px;line-height:1.8"><b>巡店整改 · ' + r.status + '</b>：' +
      _soEsc(r.issues.join('；')) + '。' +
      (r.status === '待整改' ? (_soDate(r.dueDay) + '前改完，整改要 ' + _soMoney(P.deepRectifyPerIssue * r.issues.length) + '。') :
        (_soDate(r.recheckDay) + '等' + _soEsc(r.mgrName) + '复查。')) + '</div>';
    if (r.status === '待整改') {
      html += '<div style="margin-top:6px"><button class="actBtn" data-sd-rectify="' + _soEsc(r.id) +
        '" style="min-height:44px">现在整改 · ' + _soMoney(P.deepRectifyPerIssue * r.issues.length) + '</button></div>';
    }
  });
  /* 例会 */
  var meetings = opsMeetings();
  html += '<div style="margin-top:14px;font-size:13px;font-weight:800">经营例会</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">' +
    '把店长们叫到一起对近况、定下要做的事，到期逐条复盘：做到了发奖金，没做到不发。' +
    (meetings.length ? ('上次' + meetings[0].name + '是' + _soDate(meetings[0].day) + '开的。') : '还没开过例会。') + '</div>';
  /* 议题自选：勾哪条议哪条，最多三条；不勾就照旧议最要紧的。 */
  var cands = opsMeetingCandidates('week');
  if (cands.length) {
    html += '<div style="margin-top:6px;font-size:12.5px;line-height:1.8">这次议什么，你来挑（最多三条，不挑就照旧）：</div>' +
      cands.map(function (c) {
        return '<label style="display:flex;gap:8px;align-items:flex-start;margin-top:4px;font-size:12.5px;line-height:1.7;min-height:44px">' +
          '<input type="checkbox" data-sd-topic="' + _soEsc(c.id) + '"' +
          ((c.id === 'health' || c.id === 'revAvg') ? ' checked' : '') + ' style="margin-top:4px">' +
          '<span><b>' + _soEsc(c.title) + '</b>：' + _soEsc(c.resolutionText) + '</span></label>';
      }).join('');
  }
  html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<button id="sdMeetingWeekBtn" class="actBtn" style="min-height:44px">开周例会</button>' +
    '<button id="sdMeetingMonthBtn" class="actBtn" style="min-height:44px">开月例会</button></div>';
  meetings.slice(0, 3).forEach(function (m) {
    html += '<div style="margin-top:8px;font-size:12.5px;line-height:1.8">' + _soEsc(m.minutes) +
      m.resolutions.map(function (r) {
        return '<br>· ' + _soEsc(r.text) + ' —— ' + r.status +
          (r.status !== '待复盘' ? ('（实际 ' + r.value + '）') : ('（' + _soDate(r.dueDay) + '复盘）'));
      }).join('') + '</div>';
  });
  return html;
}
function _soDeepBind(root, store, say, refresh) {
  function on(id, fn) {
    var el = _soFind(root, id);
    if (el && typeof el.addEventListener === 'function') el.addEventListener('click', fn);
  }
  on('#sdGradeEvalBtn', function () {
    var r = opsGradeEvaluateAll();
    say(r.ok, '全公司门店按近况定完级了，下次复评' + _soDate(r.nextGradeDay) + '。');
    refresh();
  });
  on('#sdGradeBtn', function () {
    var sel = _soFind(root, '#sdGradeSelect');
    var grade = sel ? sel.value : '';
    if (!_soConfirm('把' + (store.name || '这家店') + '调成' + _soGradeName(grade) + '？调整费 ' +
      _soMoney(STOREOPS_PARAMS.deepAdjustFee) + '，定下后两个月内自动复评不改它。')) return;
    var r = opsGradeAdjust(store.id, grade);
    say(r.ok, r.ok ? r.note : r.reason);
    if (r.ok) refresh();
  });
  on('#sdRegionBtn', function () {
    var sel = _soFind(root, '#sdRegionSelect');
    var r = opsAppointRegionMgr(store.city, { empId: sel ? sel.value : null });
    say(r.ok, r.ok ? r.note : r.reason);
    if (r.ok) refresh();
  });
  on('#sdRegionHireBtn', function () {
    if (!_soConfirm('新聘一位区域经理管' + store.city + '这一片？签约费 ' +
      _soMoney(STOREOPS_PARAMS.deepRegionHireFee) + '，月薪 ' + _soMoney(STOREOPS_PARAMS.deepRegionHireSalary30) + '。')) return;
    var r = opsAppointRegionMgr(store.city, { hire: true });
    say(r.ok, r.ok ? r.note : r.reason);
    if (r.ok) refresh();
  });
  on('#sdInspectBtn', function () {
    var r = opsInspectNow(store.city);
    say(r.ok, r.ok ? r.note : r.reason);
    if (r.ok) refresh();
  });
  on('#sdRegionRemoveBtn', function () {
    if (!_soConfirm('撤换' + store.city + '的区域经理？要结清一笔钱，没销项的整改还挂在店里。')) return;
    var r = opsRemoveRegionMgr(store.city);
    say(r.ok, r.ok ? r.note : r.reason);
    if (r.ok) refresh();
  });
  function pickedTopics() {
    try {
      if (root && typeof root.querySelectorAll === 'function') {
        var boxes = root.querySelectorAll('[data-sd-topic]');
        if (boxes && boxes.length) {
          var out = [];
          for (var i = 0; i < boxes.length; i++) {
            if (boxes[i].checked) out.push(boxes[i].dataset ? boxes[i].dataset.sdTopic :
              (typeof boxes[i].getAttribute === 'function' ? boxes[i].getAttribute('data-sd-topic') : null));
          }
          return { topics: out.filter(Boolean) };
        }
      }
    } catch (e) {}
    return undefined;
  }
  on('#sdMeetingWeekBtn', function () {
    var r = opsHoldMeeting('week', pickedTopics());
    say(r.ok, r.ok ? r.note : r.reason);
    if (r.ok) refresh();
  });
  on('#sdMeetingMonthBtn', function () {
    var r = opsHoldMeeting('month', pickedTopics());
    say(r.ok, r.ok ? r.note : r.reason);
    if (r.ok) refresh();
  });
  try {
    if (root && typeof root.querySelectorAll === 'function') {
      var btns = root.querySelectorAll('[data-sd-rectify]');
      for (var i = 0; i < btns.length; i++) {
        (function (btn) {
          if (typeof btn.addEventListener !== 'function') return;
          btn.addEventListener('click', function () {
            var id = btn.dataset ? btn.dataset.sdRectify : null;
            if (!id && typeof btn.getAttribute === 'function') id = btn.getAttribute('data-sd-rectify');
            var r = opsRectify(id);
            say(r.ok, r.ok ? r.note : r.reason);
            if (r.ok) refresh();
          });
        })(btns[i]);
      }
    }
  } catch (e) {}
}

/* ================= 注册：GAME.mut.storeops / GAME.sel.storeOpsState ================= */
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.storeOpsState = function () { return storeOpsState(); };
    GAME.mut.storeops = {
      renoPlan: storeRenoPlan,
      startReno: storeRenoStart,
      designPlan: storeDesignPlan,
      startDesign: storeDesignStart,
      designTrafficFactor: storeDesignTrafficFactor,
      designTicketFactor: storeDesignTicketFactor,
      designMixAdj: storeDesignMixAdj,
      mgrCandidates: storeMgrCandidates,
      mgrChangePlan: storeMgrChangePlan,
      changeMgr: storeMgrChange,
      dayTick: storeOpsDayTick,
      trafficFactor: storeOpsTrafficFactor,
      restore: storeOpsRestore,
      canToggle: storeOpsCanToggle,
      detailHTML: storeOpsDetailHTML,
      bindDetail: storeOpsBindDetail,
      gradeEvaluateAll: opsGradeEvaluateAll,
      gradeAdjust: opsGradeAdjust,
      gradeOf: opsGradeOf,
      gradeScore: opsGradeScore,
      regionMgrCandidates: opsRegionMgrCandidates,
      appointRegionMgr: opsAppointRegionMgr,
      removeRegionMgr: opsRemoveRegionMgr,
      inspectNow: opsInspectNow,
      rectify: opsRectify,
      inspections: opsInspections,
      holdMeeting: opsHoldMeeting,
      meetingCandidates: opsMeetingCandidates,
      meetings: opsMeetings,
      deepOverview: opsDeepOverview,
      deepTrafficFactor: opsDeepTrafficFactor,
      deepTick: opsDeepTick,
      annivPlan: storeAnnivPlan,
      startAnniv: storeAnnivStart,
      annivTrafficFactor: _soAnnivTrafficFactor,
      banquetPlan: storeBanquetPlan,
      bookBanquet: storeBanquetStart,
      banquetWalkinFactor: _soBanquetWalkinFactor,
      nightPlan: storeNightPlan,
      startNight: storeNightStart,
      nightTrafficFactor: _soNightTrafficFactor,
      thanksPlan: storeThanksPlan,
      startThanks: storeThanksStart,
      thanksTrafficFactor: _soThanksTrafficFactor,
      kinPlan: storeKinPlan,
      startKin: storeKinStart,
      kinTrafficFactor: _soKinTrafficFactor,
      tastePlan: storeTastePlan,
      startTaste: storeTasteStart,
      tasteTrafficFactor: _soTasteTrafficFactor,
      aggLicenseView: aggLicenseView,
      inspectAggLicense: aggLicenseInspect,
      legacyV248Tick: legacyV248Tick,
      rosterOf: storeRosterOf,
      rosterPlan: storeRosterPlan,
      rosterSet: storeRosterSet,
      rosterTrafficFactor: _soRosterTrafficFactor,
      rosterTick: _soRosterTick,
    };
    GAME.sel.aggLicenseView = function () { return aggLicenseView(); };
    GAME.sel.opsDeepOverview = function () { return opsDeepOverview(); };
    GAME.sel.opsGradeOf = function (id) { return opsGradeOf(id); };
    GAME.sel.storeNightPlan = function (id, tier) { return storeNightPlan(id, tier); };
    GAME.sel.storeThanksPlan = function (id, tier) { return storeThanksPlan(id, tier); };
    GAME.sel.storeKinPlan = function (id, tier) { return storeKinPlan(id, tier); };
    GAME.sel.storeTastePlan = function (id, tier) { return storeTastePlan(id, tier); };
    GAME.sel.storeRosterOf = function (id) { return storeRosterOf(id); };
    GAME.sel.storeRosterPlan = function (id, mode) { return storeRosterPlan(id, mode); };
  }
} catch (e) {}
/* 日推进订阅：time 事件在推进天数/分钟时都会发，storeOpsDayTick 幂等自跑。 */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) {
      try { storeOpsDayTick(p && typeof p.day === 'number' ? p.day : storeOpsDay()); } catch (e) {}
    });
  }
} catch (e) {}
STOREOPS_READY = true;
