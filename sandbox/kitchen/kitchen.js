/* ================= 中央厨房与冷链供应链（sandbox/kitchen/kitchen.js） =================
 * 依据 KITCHEN-DESIGN.md 一期范围（§15 一期行）实现：
 *   · GAME.state.kitchen 域懒种子：无预置厨房；种子带 3 个候选园区
 *     （广州番禺 / 佛山顺德 / 东莞麻涌）与 6 个半成品 SKU 目录。
 *   · 选址立项（mut.kitchen.proposeSite）→ 审批（走现行 newAppr 多级审批，
 *     金额 ≥¥50 万自动多级）→ startBuild 建设（押三付一签约款 + 建设款按日
 *     摊付、进度由日推进推、到期投产，食安许可验收在任务模板内）。
 *   · 覆盖判定 sel.kitchenCoverage（冷链 4 小时圈：自营 120km / 第三方 150km，
 *     一店只归最近的一座主供厨房）。
 *   · 半成品目录与配方 pre 标记读取口：sel.kitchenPreShare（读 dishes 菜单
 *     配方 pre 段占比；dishes 未拼 pre 补丁时按参数 defaultPreShare 兜底）、
 *     sel.kitchenSemiCostRate（半成品口径单份成本，供 dishes 定价重算读）。
 *   · 出餐因子 sel.kitchenPrepFactor（§4.3：1 − 0.28 × 预处理段销量占比 ×
 *     在岗后厨充足率，下限 0.72；无覆盖恒 1）。唯一注入口是 delivery 制作
 *     时长（补丁规格见 KITCHEN-SPLICE.md），本模块不进客流公式、不改评分。
 *   · 冷链自营 / 第三方 / 混合（mut.kitchen.setFleetMode）与趟次成本日结：
 *     每日按覆盖店生成 routes、算趟次成本、走 GAME.mut.money.spend 落账，
 *     本域 ledger 留同额业务流水可查（§10.3 成本对账）。
 *   · 产能占用 sel.kitchenCapacityUse 与对账口 sel.kitchenReconcile
 *     （§10.3 简化版：产出 = Σ覆盖店半成品销量，差额只来自报废，台账可查）。
 *   · 节日备货弹性表 FEST_STOCK 与只读口 sel.kitchenFestStock
 *     （四项对齐定案④，源出 MEMBER §7.1 定性口径折算；一期只落参数与读口）。
 * 二期（行情 / 谈判 / 合同 / 评级）、三期（批次台账 / 召回 / 量产闸门）
 * 本轮不做；状态字段 batches / deals / suppliers / market / incidents
 * 已按 §2.1 契约预留，franchiseReservePct 与 franchiseHeadroom 只留口（§8.4）。
 * v2.30：供应商合作深水区（账期谈判 / 独家供应 / 原料锁价 / 断供应急替代，
 *   异常账期与独家安排进舞弊监控视野；名册沿用现有六家，账期锚 38 天，
 *   单价读 dishInvUnitPrice，全部真账走 GAME.mut.money food 科目）。
 * v2.40：供应商谈判深化（年框协议量价承诺与违约、竞价采购评标定标、
 *   战略合作联合研发 / 专供品类 / 优待随关系演算、原料涨价预警与囤货 /
 *   替代料 / 菜单调价、断供索赔、批次质量退货索赔 / 整改 / 淘汰替补；
 *   大额年框、竞标未选低价、质量索赔一并进舞弊监控。默认开局零变化：
 *   无年框 / 合作 / 竞标时到手价、账期、断供概率与 v2.30 一字不差）。
 * v2.43：全球采购与进口原料（海外供应商外币报价、关税配额内低税率 /
 *   超配额加征且配额按年刷新用量真实累计、清关耗时、汇率按日确定性演算、
 *   下单锁汇或敞口结算汇兑损益真入账、海外仓 / 保税仓租仓囤货提货损耗；
 *   进口到岸价与国内到手价同屏可比，国内断供抢舱波及在途进口单、国内
 *   涨价海外报价跟涨。默认开局零变化：不下进口单不租仓，价格与现金不变）。
 * v2.46 供应链深化二期：排产分配（均衡 / 重点门店优先，缺口可开门店自制
 *   补缺真扣加价、关则照旧缺货；扩产沿用 v2.28 报价审批施工不另造）、
 *   冷链温控（批次温度记录、超温报警与增量损耗真扣、批次去向查询、
 *   温控设备投入降损耗）、供应商 A/B/C 分级（按质量分/准时率/关系/记过
 *   评分，升降级改账期与排产先后、审核频率随级，C 级走既有整改/淘汰）。
 *   分级待遇以开局等级为基准只算升降差，默认开局价格账期现金零变化。
 * v2.47 遗留收尾：分级待遇改按当前等级算（A 级账期多 7 天、到货
 *   快 1 天，B 级照谈好的来，C 级账期少 7 天、到货慢 1 天），不再
 *   看开局是什么级；开局各家谈好的账期/到货天数预先扣掉等级
 *   加成打底，所以默认开局实际账期、到货、到手价、现金与 v2.46
 *   分毫不差。老档读入时按原开局等级折算打底数，实际待遇不变。
 * v2.48 质量深化二期：供应商质量审核（定期 / 突击派人到厂，问题分级
 *   整改复审，严重者暂停供货、记过攒够走既有淘汰换备选；审核只动质量分
 *   与记过，分级与来货合格率都从这两样往下算，不另设倍率）、门店食安
 *   星级（按飞检 / 投诉 / 温控报警 / 未结问题与门店卫生评 1–5 星公示，
 *   来客影响只走一个封顶读口且以开局星为基准，默认开局零变化；升星靠
 *   投入整改真扣钱，掉星先预警留整改期）、追溯扩到门店出品（哪批原料
 *   进了哪家店、做成什么菜、卖了多少，精准召回只收还没卖掉的那部分，
 *   投入分档真扣 + 日常维护费，档越高运回越便宜）。
 * v2.5（本轮）：只补批次台账最小可用集（§2.2–§2.5：字段子集 + 配送结算写入 +
 *   直采简易 LOT + trace/expired/badBatch 三读口 + 封存/解封/销毁/召回四写口），
 *   不做厨房三期全量（采购合同、行情、供应商评级、产能、逐单 FIFO、加盟供货）。
 * 红线：钱只走 GAME.mut.money（带业务原因）；不新造库存数（半成品消耗口径
 * 与 dishes stockUse 同源，见 SPLICE）；3.85% 存量经营贷一字不动；
 * 日推进订阅 GAME 'time' 事件按 _day 幂等自跑、快进按天循环，不改 SIM。
 * 就绪旗 KITCHEN_READY：函数声明会提升、var 初始化不会，守卫只认它。
 */
var KITCHEN_READY = false;

/* ================= 参数区（§14 全部数值集中于此，函数内不散写） ================= */
var KITCHEN_PARAMS = {
  baseCapacityPerDay: 6000,        // 首厂基准产能（单班，份/日）
  shiftMult: [1, 1.8, 2.4],        // 班次产能倍率：1 班 / 2 班 / 3 班
  shiftLaborUp: [0, 0.70, 1.25],   // 班次人力成本上浮（记账提示口径，一期只记不另扣）
  shiftSetupCost: 60000,           // 加班次的一次性排班与设备调整支出（元）
  radiusSelfKm: 120,               // 覆盖半径：自营车队（冷链 4 小时圈）
  radiusThirdKm: 150,              // 覆盖半径：第三方冷链
  radiusMixedKm: 150,              // 混合模式按第三方圈计
  backupFreightUp: 0.15,           // 主供停产切备用厨房运费上浮（字段预留，三期启用）
  rentEscalation: 0.03,            // 租金年递增
  depositMonths: 3, advanceMonths: 1, // 押三付一
  buildCostPerM2: 550,             // 建设预算单价（元/㎡，含洁净车间/蒸煮线/速冷库）
  buildBudgetLo: 1800000, buildBudgetHi: 4200000, // 建设预算带
  buildDaysBase: 45, buildDaysPer100M2: 1, buildDaysHi: 75, // 工期：45 天起，每多 100㎡ +1 天，封顶 75
  prepFactorFloor: 0.72,           // 出餐因子下限
  prepMaxCut: 0.28,                // 出餐时长最大缩短
  adequacyLo: 0.6, adequacyHi: 1,  // 在岗后厨充足率钳制
  defaultPreShare: 0.5,            // dishes 无 pre 数据时的预处理段占比兜底（拼上 pre 补丁后走真实配方）
  defaultStorePortionsPerDay: 650, // dishes 无销量时单店日均半成品需求兜底（8 店 ≈ 5,200 份，对 §3.3）
  portionKg: 0.35,                 // 一份半成品约重（kg，第三方按重计费与盈亏平衡口径用）
  processFeePerPortion: 1.2,       // 半成品加工费（元/份，§4.2 到店价 = 毛菜价÷出成率 + 加工费 + 冷链分摊）
  coldSharePerPortion: 0.5,        // 冷链分摊（元/份）
  rawLossRate: 0.10, semiLossRate: 0.025, // 毛菜自理损耗 / 半成品损耗（§4.2 对比展示口径）
  vehiclePrice: 260000,            // 冷藏车购置（4.2 米厢式，元/辆）
  defaultVehicles: 2,              // 切自营时默认购车数
  driverSalary: 7500,              // 司机月薪（元，展示口径；车队月成本在日结固定费里摊）
  selfVarPerKm: 2.1,               // 自营变动成本（元/km，油费 + 路桥）
  thirdPerKg: 1.6,                 // 第三方费率（元/kg）
  thirdDailyUp: 0.10,              // 第三方日配协议费率上浮（字段口径，日结已含在趟次价内不重复加）
  selfBreakEvenKgPerDay: 900,      // 自营盈亏平衡日量（kg/日，园区/车队卡展示）
  tripsPerStorePerDay: 1,          // 净菜 2 天保质期 → 覆盖店日配一趟（§5.2 下限）
  sameCityFallbackKm: 25,          // 门店无坐标且与厨房同城时的车程兜底（km）
  franchiseReserveCap: 0.30,       // 加盟预留产能上限（§8.4，只留口）
  incidentCap: 200,                // incidents 上限（§2.1 契约）
  ledgerCap: 800,                  // 本域业务流水上限（滚动）
  batchRecallReverseRate: 0.08,    // v2.5：召回逆向物流费 = 报废批值 × 8%（KITCHEN §7.2，只定此处）
  batchCap: 500,                   // v2.5：批次台账上限（超限丢最旧已用完批次，封存/在途批次永不滚动掉）
  usageKeepDays: 120,              // 产能对账日记录保留天数
  idleUseWarn: 0.5, idleDaysWarn: 30, // 闲置提示：占用 <50%（连续天数判定三期细化，一期按当日）
  approvalDept: '供应链中心',      // 立项发起部门
  approvalType: '重大投资',        // 建设金额 ≥¥50 万走现行多级审批（§3.2）
  /* v2.28 产能规划：负荷预警线 + 产线产能份额（净菜 / 调理包 / 酱料包三条线） */
  capWarnLoad: 0.85, capCritLoad: 0.95,       // 负荷到 85% 预警、95% 告急
  capLineWarnLoad: 0.90,                       // 单条产线负荷到 90% 即点名瓶颈
  capForecastDays: [7, 14, 30],                // 订货预计看往后 7 / 14 / 30 天
  capSlopeCapRate: 0.03,                       // 订货增速按日记录推算，每日变化封顶为当日订货的 3%
  lineShare: { '净菜': 0.45, '调理包': 0.40, '酱料包': 0.15 }, // 三条产线各占全厂产能的份额
  lineNames: { '净菜': '净菜线', '调理包': '调理包线', '酱料包': '酱料包线' },
  /* v2.28 扩产：加产线（§3.3 扩线 +50% / 20 天）/ 扩车间（多租 1000㎡）/ 新开厂走立项 */
  expandLinePct: 0.50, expandLineDays: 20, expandLineCostPerPortion: 300, // 加产线造价：每多出 1 份/日产能 ¥300 设备钱
  expandShopArea: 1000, expandShopPct: 0.80, expandShopDays: 35, expandShopEquipPerPortion: 150, // 扩车间：装修按 buildCostPerM2 + 设备
  expandUpfrontPct: 0.30,                      // 扩产开工先付三成，余款按工期摊付
  /* v2.28 送货排班：三档排法（出发时刻 / 一趟串几家店 / 车速 / 运费倍率 / 卸货分钟） */
  scheduleStrategies: {
    '时效优先': { departMin: 330, maxStops: 2, speedKmh: 42, costMult: 1.35, unloadMin: 10 },
    '均衡': { departMin: 360, maxStops: 4, speedKmh: 35, costMult: 1.00, unloadMin: 12 },
    '成本优先': { departMin: 405, maxStops: 8, speedKmh: 30, costMult: 0.82, unloadMin: 15 },
  },
  /* v2.30 供应商合作：账期 / 独家 / 原料锁价 / 断供应急（数值全集中于此）
   * 名册沿用现有六家（价格指数 / 准时率与供应链中心现有口径一致），
   * 平均账期 38 天为现有口径；原料单价读 dishInvUnitPrice 当日价，
   * dishes 未在场时用同值兜底表（与 DISH_MARKET_BASE / DISH_STD_COST 同数）。 */
  supply: {
    baseTermsDays: 38,          // 现有平均账期（天），价格增减以此为锚
    termsOptions: [0, 15, 30, 45, 60, 90], // 可谈的账期档位（0 = 现款现货）
    termsPricePerDay: 0.0008,   // 账期每多 1 天单价 +0.08%（90 天 +4.16%，现款 −3.04%）
    negoCooldownDays: 14,       // 同一家谈完账期隔 14 天才能再谈
    relRefuseLine: 35,          // 关系低于此线供应商不接单
    relExclusiveLine: 60,       // 关系到此线才肯签独家
    leadDays: 2, leadDaysExclusive: 1, // 下单到货天数（独家优先排产快 1 天）
    lateFeePerDay: 0.0005,      // 应付逾期罚息：每天万分之五
    /* v2.53 早付折扣：跟供应商谈下条款后，下单起 windowDays 天内付清
     * 享折扣（2/10 口径）；折扣档按供应商等级定，关系够铁再加一档，
     * 封顶 rateCap。没谈条款 / 过了窗口提前付只付全额、不打折。 */
    earlyPay: { windowDays: 10, rateByGrade: { A: 0.02, B: 0.015, C: 0.01 },
      relBonusLine: 80, relBonus: 0.005, rateCap: 0.025, relRefuseLine: 45,
      negoCooldownDays: 14, relGain: 2, coolDays: 7 },
    
    exclusive: { 90: { disc: 0.04, deposit: 20000 }, 180: { disc: 0.06, deposit: 30000 } }, // 独家折扣与保证金
    exclusiveBreakForfeit: 0.5, // 提前解约没收保证金一半
    lockDays: [30, 60, 90],     // 锁价期限档位
    lockCarryPer30: 0.004,      // 锁价比当日市价高 0.4% / 30 天（对方替你担涨价的价钱）
    lockMarginPct: 0.20,        // 锁价预付保证金 = 货值两成，到期退回
    lockFraudLine: 300000,      // 单笔锁价货值过 ¥30 万进舞弊监控视野
    emergencyPremium: 0.08, emergencyFastPremium: 0.15, // 备选供应商溢价：明天到 +8% / 今天到 +15%
    outageBaseP: 0.004, outageExclusiveP: 0.008, outageLowRelP: 0.004, outageLongTermsP: 0.002, // 每日断供概率构成
    fraudTermsLine: 75, fraudTermsHiLine: 90, // 账期到 75 天进舞弊监控视野，90 天高风险
    roster: [
      { id: 'sup-meat', name: '白云肉联食品', cat: '肉类', inv: '五花肉（冷鲜）', priceIdx: 1.02, onTime: 99, tier: '主力', alt: '顺德食材供应' },
      { id: 'sup-veg', name: '江南果菜批发', cat: '蔬菜', inv: '青菜（时令）', priceIdx: 0.98, onTime: 97, tier: '主力', alt: '江南果菜' },
      { id: 'sup-sea', name: '珠江水产', cat: '水产', inv: '冻品虾仁', priceIdx: 1.05, onTime: 96, tier: '合作', alt: '南沙水产' },
      { id: 'sup-grain', name: '南方面粉集团', cat: '粮油', inv: '面粉（高筋）', priceIdx: 1.00, onTime: 99, tier: '主力', alt: '穗粮油脂' },
      { id: 'sup-spice', name: '粤香调味', cat: '调味', inv: '辣椒（干）', priceIdx: 0.97, onTime: 98, tier: '合作', alt: '老广调味' },
      { id: 'sup-frozen', name: '大旺冻品', cat: '冻品', inv: '冻品虾仁', priceIdx: 1.01, onTime: 95, tier: '备选', alt: '粤冷冻品' },
    ],
    spotFallback: { '五花肉（冷鲜）': 17.5, '鸡蛋': 5.05, '食用油（大豆）': 9.7, '面粉（高筋）': 3.4, '大米（东北）': 3.2, '青菜（时令）': 4.5, '辣椒（干）': 18, '花椒': 32, '鸡精/调味包': 1.1, '冻品虾仁': 26 },
    /* v2.40 谈判深化数值（全集中于此） */
    framework: { days: 365, minQty: 3000, relLine: 55, depositPct: 0.02, depositCap: 50000,
      tiers: [[30000, 0.05], [15000, 0.035], [8000, 0.02], [3000, 0.01]], // 年承诺量 → 量价折扣
      fulfillFloor: 0.8, shortfallPenaltyPct: 0.05, rebatePct: 0.005, breakPenaltyPct: 0.03, fraudValueLine: 500000 },
    bid: { validDays: 3, scorePrice: 60, scoreTerms: 15, scoreOnTime: 15, scoreQuality: 10,
      outsiders: ['华南食材集采', '粤港澳供应链', '珠三角食品配送'], fraudOverPct: 0.05 },
    partner: { relLines: [0, 70, 85], discBase: [0, 0.015, 0.03], termsBonus: [0, 7, 14],
      jointRdCost: 40000, jointRdDays: 30, downgradeRel: 50 },
    priceWatch: { risePct: 0.08, lookbackDays: 7, keepDays: 30, warnCooldownDays: 7, stockpileFeePct: 0.015, stockpileCap: 5000 },
    quality: { claimMult: 1.2, keepDiscountPct: 0.3, rectifyDays: 30, rectifyAuditFee: 3000,
      eliminateStrikes: 2, eliminateQualityLine: 78, defectQualityLine: 88, fraudClaimLine: 20000 },
    outageClaim: { baseQty: 300, normalPct: 0.02, contractPct: 0.05, extendP: 0.15 },
    /* v2.43 全球采购数值（全集中于此）：进口品映射现有库存原料，到仓即可用；
     * 配额按自然年刷新、清关（或保税仓提货）时累计用量；汇率以 base 为锚
     * 按日确定性演算（同一天永远同一个价，旧档读入不漂移）。 */
    global: {
      currencies: {
        AUD: { name: '澳元', symbol: 'A$', base: 4.71, phase: 1.3 },
        USD: { name: '美元', symbol: '$', base: 7.18, phase: 4.1 },
        EUR: { name: '欧元', symbol: '€', base: 7.82, phase: 2.6 },
      },
      hedgeFeePct: 0.003,        // 锁汇手续费：货值的 0.3%，下单时付清，之后汇率涨跌与我无关
      openDepositPct: 0.20,      // 敞口定金两成，余下八成外币尾款到货清关时按当日汇率结
      priceRiseSurcharge: 0.04,  // 国内同类原料一周涨过 priceWatch 线，海外报价跟涨 4%
      outageDelayDays: 2,        // 国内同品类断供抢舱，在途进口单顺延天数
      handlingPerKg: 0.35,       // 仓库提货操作费（元/kg）
      shrinkPerMonth: 0.003,     // 仓里每月自然损耗 0.3%（冷冻干耗 / 破损）
      fraudOrderLine: 500000,    // 单笔进口货值过 ¥50 万进舞弊监控视野
      maxOrderQty: 20000,
      items: [
        { id: 'imp-beef', name: '进口牛腩', inv: '五花肉（冷鲜）', cat: '肉类', origin: '澳大利亚', supplier: '南十字肉业',
          currency: 'AUD', unitFx: 2.82, freightPerKg: 1.6, shipDays: 18, customsDays: 3,
          quotaPerYear: 6000, dutyInRate: 0.12, dutyOverRate: 0.45 },
        { id: 'imp-shrimp', name: '进口海虾', inv: '冻品虾仁', cat: '水产', origin: '厄瓜多尔', supplier: '瓜亚斯水产',
          currency: 'USD', unitFx: 3.10, freightPerKg: 1.9, shipDays: 16, customsDays: 2,
          quotaPerYear: 4000, dutyInRate: 0.08, dutyOverRate: 0.30 },
        { id: 'imp-spice', name: '进口香料', inv: '花椒', cat: '调味', origin: '西班牙', supplier: '地中海香料行',
          currency: 'EUR', unitFx: 3.32, freightPerKg: 1.2, shipDays: 12, customsDays: 2,
          quotaPerYear: 1500, dutyInRate: 0.06, dutyOverRate: 0.25 },
      ],
      warehouses: [
        { id: 'wh-bonded-gz', name: '南沙保税仓', kind: '保税仓', city: '广州南沙', rentMonthly: 18000, capacityKg: 20000, lossRate: 0.005,
          note: '货先进保税仓囤着，提货时才缴关税，现金压得少' },
        { id: 'wh-overseas-au', name: '悉尼海外仓', kind: '海外仓', city: '悉尼', rentMonthly: 26000, capacityKg: 15000, lossRate: 0.01,
          note: '在产地边上囤货，国内断供时整船发回，清关后入中央厨房' },
        { id: 'wh-overseas-eu', name: '鹿特丹海外仓', kind: '海外仓', city: '鹿特丹', rentMonthly: 30000, capacityKg: 15000, lossRate: 0.01,
          note: '欧洲货先囤在这里，凑满一船再发回，省运费' },
      ],
    },
  },
  truckCapacityPortions: 3000,                 // 一车最多装 3,000 份，装满就分下一趟
  deliveryDueMin: 540,                         // 门店 9:00 前要收到货备午市，晚于此算迟到
  deliveryStockoutMin: 600,                    // 10:00 后才到，午市已经开卖，算缺货
  lateLossPer10Min: 0.004, lateLossCap: 0.12,  // 迟到每 10 分钟损耗率 +0.4 个百分点，封顶 +12 个百分点
  transitFreeMin: 240, transitLossPerHour: 0.01, // 在路上超过 4 小时，每多 1 小时损耗率 +1 个百分点
  /* v2.46 供应链深化二期数值（全集中于此） */
  v246: {
    prodModes: ['均衡排产', '重点门店优先'],
    selfMakePremium: 0.35,        // 门店自制补缺：每份多花的钱 = 半成品份值 × 35%（自己洗切的人工与毛菜损耗）
    coldLimitC: 8,                // 冷藏上限（℃），超过算超温
    coldBaseC: 4,                 // 出厂车厢温度（℃）
    coldPerTransitHourC: 1.2,     // 在路超过 4 小时后每小时升温
    coldPerLateHourC: 0.8,        // 迟到每小时再升温
    coldLossPerDegree: 0.02, coldLossCap: 0.15, // 超温每高 1℃ 增量损耗率 +2 个百分点，封顶 15%
    coldEquip: [                  // 温控设备档位：投入真扣、每 30 天维护费、降温与降损耗
      { level: 0, name: '普通冷藏车', cost: 0, upkeepMonthly: 0, coolC: 0, lossCut: 0 },
      { level: 1, name: '车厢温度记录仪', cost: 80000, upkeepMonthly: 2000, coolC: 1.5, lossCut: 0.15 },
      { level: 2, name: '双温区冷藏车', cost: 150000, upkeepMonthly: 4000, coolC: 3, lossCut: 0.30 },
      { level: 3, name: '全程温控冷链', cost: 260000, upkeepMonthly: 7000, coolC: 4.5, lossCut: 0.45 },
    ],
    coldRecordCap: 500,
    grade: {
      scoreQuality: 0.45, scoreOnTime: 0.30, scoreRel: 0.25, strikePenalty: 5,
      lineA: 90, lineB: 75,       // 综合分 ≥90 为 A、≥75 为 B、以下 C
      termsOffset: { A: 7, B: 0, C: -7 },  // 按当前等级的账期增减（天）：A 多给一周、B 照谈好的、C 收紧一周
      leadOffset: { A: -1, B: 0, C: 1 },   // 按当前等级的到货天数增减（A 优先排产快 1 天、C 排后面慢 1 天）
      auditDays: { A: 90, B: 60, C: 30 },  // 审核间隔：A 级少查、C 级勤查
      reviewDays: 30,             // 每 30 天重评一次等级
      cAuditFee: 2000,            // C 级审核的第三方检验费（真扣；开局无 C 级，默认不触发）
    },
  },
  /* v2.48 质量深化二期数值（全集中于此） */
  v248: {
    audit: {
      feeRegular: 4000, feeSurprise: 6500,   // 派人到厂审核：定期 / 突击（突击多带抽样检验）
      manualGapDays: 30,                     // 老板亲手派人审核的最小间隔：刚审过隔 30 天再审才看得出变化（整改验收后的复审除外）
      scoreQuality: 0.7, scoreOnTime: 0.2, scoreRel: 0.1, strikePenalty: 5, openCasePenalty: 6,
      passLine: 78, minorLine: 70, majorLine: 58, // ≥78 合格 / ≥70 一般问题 / ≥58 较重 / 以下严重
      qualityDelta: { '合格': 2, '一般': -2, '较重': -5, '严重': -8 }, // 审核结论只落质量分与记过
      rectify: { '一般': { cost: 5000, days: 5, restore: 12 },
                 '较重': { cost: 12000, days: 7, restore: 14 },
                 '严重': { cost: 25000, days: 10, restore: 20 } }, // 整改投入真扣，验收后质量分回补、消一笔记过
      suspendDays: 14,                        // 严重问题暂停供货天数（整改验收过可提前恢复）
    },
    star: {
      lines: [90, 80, 70, 60],                // ≥90 五星 / ≥80 四星 / ≥70 三星 / ≥60 二星 / 以下一星
      factorPerStar: 0.02, factorCap: 0.06,   // 来客影响：相对开局星每差一星 ±2%，封顶 ±6%（单一出口）
      warnDays: 14,                           // 掉星预警整改期
      investBase: 8000, investDays: 7, healthGain: 10, // 升星整改投入 = 8000×现星级，工期 7 天，卫生真涨
      complaintEach: 3, complaintCap: 12, complaintDays: 30,
      tempEach: 4, tempCap: 12, tempDays: 30,
      issuePenalty: { '一般': 3, '较重': 6, '重大': 12 }, issueCap: 18,
      inspDays: 90,                           // 飞检 / 巡检记录在 90 天内计入
    },
    trace: {
      levels: [
        { level: 0, name: '冷链批次登记', cost: 0, upkeepMonthly: 0, reverseRate: 0.08 },
        { level: 1, name: '门店出品登记', cost: 60000, upkeepMonthly: 1500, reverseRate: 0.06 },
        { level: 2, name: '逐菜扫码留痕', cost: 120000, upkeepMonthly: 3000, reverseRate: 0.04 },
        { level: 3, name: '一物一码全程留痕', cost: 220000, upkeepMonthly: 5000, reverseRate: 0.025 },
      ],
      servingCap: 800,
    },
  },
  /* 候选园区（§3.1 / §14）：租金 / 车程锚点 / 可租面积上限三项真变量，不给推荐指数。
   * 坐标为园区锚点固定值（不用随机数）；area = 本次立项租用面积（㎡）。 */
  parks: [
    { id: 'panyu', name: '广州番禺食品产业园', city: '广州', rentPerM2: 28, area: 4000, maxArea: 9000, lat: 22.940, lng: 113.360, note: '离广州各店近，车程短' },
    { id: 'shunde', name: '佛山顺德食材产业园', city: '佛山', rentPerM2: 22, area: 4500, maxArea: 12000, lat: 22.800, lng: 113.290, note: '挨着食材产地，租金低，到广州店多半小时车程' },
    { id: 'mayong', name: '东莞麻涌仓储食品园', city: '东莞', rentPerM2: 19, area: 5000, maxArea: 15000, lat: 23.050, lng: 113.570, note: '仓储租金低，往深圳方向送货更顺' },
  ],
  /* 节日备货弹性（四项对齐定案④；源出 MEMBER §7.1 定性口径，组长折算为弹性系数）。
   * daysBefore = 提前备货天数；seg = 客层弹性（+35% 记 0.35）；'*' = 全层。 */
  FEST_STOCK: {
    '春节': { daysBefore: 14, seg: { '家庭': 0.35 } },
    '国庆': { daysBefore: 7, seg: { '游客': 0.30, '家庭': 0.30 } },
    '劳动节': { daysBefore: 7, seg: { '游客': 0.25 } },
    '中秋': { daysBefore: 7, seg: { '家庭': 0.25 } },
    '端午': { daysBefore: 3, seg: { '家庭': 0.15 } },
    '开学季': { daysBefore: 7, seg: { '学生': 0.20 } },
    '品牌日': { daysBefore: 21, seg: { '*': 0.30 } },
  },
};
/* 半成品目录种子（§4.1 六 SKU；原料只用现有 10 种，inv 名与 dishes 配方同名）。
 * inv = 主料；invs = 全部原料（多料 SKU）；dishLinks = 对应菜名（dishes 库同名）。 */
var KITCHEN_SEMI_SEED = [
  { id: 'semi-veg', name: '净菜包·时蔬', kind: '净菜', inv: '青菜（时令）', invs: ['青菜（时令）'], yieldRate: 0.72, shelfDays: 2, dishLinks: ['时令小炒拼盘', '手工米线（酸辣）'] },
  { id: 'semi-pork', name: '净切五花肉片', kind: '净菜', inv: '五花肉（冷鲜）', invs: ['五花肉（冷鲜）'], yieldRate: 0.88, shelfDays: 3, dishLinks: ['时令小炒拼盘'] },
  { id: 'semi-mala', name: '麻辣调理包', kind: '调理包', inv: '五花肉（冷鲜）', invs: ['五花肉（冷鲜）', '辣椒（干）', '花椒', '鸡精/调味包'], yieldRate: 0.95, shelfDays: 7, dishLinks: ['招牌麻辣烫（大份）'] },
  { id: 'semi-huiguo', name: '回锅肉调理包', kind: '调理包', inv: '五花肉（冷鲜）', invs: ['五花肉（冷鲜）', '鸡精/调味包'], yieldRate: 0.93, shelfDays: 7, dishLinks: ['现炒回锅肉饭'] },
  { id: 'semi-sauce', name: '秘制酱料包', kind: '酱料包', inv: '辣椒（干）', invs: ['辣椒（干）', '花椒', '食用油（大豆）', '鸡精/调味包'], yieldRate: 0.97, shelfDays: 30, dishLinks: ['炭火烤鱼（小份）'] },
  { id: 'semi-shrimp', name: '虾仁预处理包', kind: '净菜', inv: '冻品虾仁', invs: ['冻品虾仁'], yieldRate: 0.85, shelfDays: 2, dishLinks: [] },
];
/* 建设任务模板（§3.2：签约 → 洁净车间 → 设备 → 食安许可验收 → 试生产；
 * 验收不过不能投产——一期验收随工期完成判定，qa 处置抓手在三期批次台账） */
var KITCHEN_BUILD_TASKS = ['厂房签约', '装修与洁净车间', '设备进场（蒸煮线 / 真空包装 / 速冷库）', '食安许可验收', '试生产'];

/* ================= 工具 ================= */
function kitchenNow() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return { day: GAME.state.time.day, min: GAME.state.time.min || 0 }; } catch (e) {}
  try { if (typeof gDay === 'number') return { day: gDay, min: 630 }; } catch (e) {}
  return { day: 214, min: 630 };
}
function kitchenDay() { return kitchenNow().day; }
function kitchenFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function kitchenMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function kitchenEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function kitchenClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function kitchenDistKm(lat1, lng1, lat2, lng2) {
  var R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLng = (lng2 - lng1) * Math.PI / 180;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * R * Math.asin(Math.sqrt(a)) * 10) / 10;
}
function kitchenFeed(text) {
  var st = kitchenState();
  st.log.push({ day: kitchenDay(), text: text });
  if (st.log.length > 200) st.log.splice(0, st.log.length - 200);
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') { SIM.say('供应链中心', '中央厨房', text, '经营'); return; } } catch (e) {}
  try { if (typeof feedAdd === 'function') feedAdd('🚚 ' + text); } catch (e) {}
}
function kitchenSpend(amount, why, bizId, acct) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return GAME.mut.money.spend(amount, why, { acct: acct || 'capex', bizRef: { type: 'kitchen', id: bizId || '' }, memo: why });
    }
  } catch (e) {}
  return false;
}
/* v2.30 供应商合作的进账（保证金退回 / 锁价差额）：与 kitchenSpend 同账本 */
function kitchenEarn(amount, why, bizId, acct) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return GAME.mut.money.earn(amount, why, { acct: acct || 'food', bizRef: { type: 'kitchen', id: bizId || '' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function kitchenLedger(st, entry) {
  entry.day = (typeof entry.day === 'number') ? entry.day : kitchenDay();
  st.ledger.push(entry);
  if (st.ledger.length > KITCHEN_PARAMS.ledgerCap) st.ledger.splice(0, st.ledger.length - KITCHEN_PARAMS.ledgerCap); /* v2.81 超长一次截断 */
  return entry;
}

/* ================= 状态：GAME.state.kitchen 懒种子（§2.1 / §13） =================
 * 首次访问才建：无预置厨房，只有候选园区与半成品目录——老存档读入后
 * 首次访问同样只建这些，绝不凭空造建设 / 配送历史（ledger / usage 全空）。 */
function kitchenState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.kitchen : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    st = {
      kitchens: [],      // 中央厨房实体（§2.2）
      parks: JSON.parse(JSON.stringify(KITCHEN_PARAMS.parks)), // 候选园区（种子快照，存档自带）
      semis: [],         // 半成品目录（§4.1）
      batches: [],       // 批次台账（三期，字段预留）
      fleet: { mode: '第三方', vehicles: [], providerId: null, contractUntil: 0 },
      routes: [],        // {kitchenId, storeId, freqPerWeek, lastDay, nextDay, costPerTrip}
      market: {},        // 行情（二期，字段预留）
      deals: [],         // 采购合同（二期，字段预留）
      suppliers: [],     // 供应商评级镜像（二期，字段预留）
      incidents: [],     // 冷链 / 食安事件（三期，字段预留，上限 incidentCap）
      ledger: [],        // 本域业务流水：建设款 / 签约款 / 月租 / 趟次成本（与 GAME.mut.money 同额对应）
      usage: [],         // 产能对账日记录：{day, kitchenId, demand, output, waste, capacity}
      recalls: [],       // v2.5 召回流水：{day, batchId, kind, stores, dishes, scrappedValue, reverseFee}
      sealedDishes: {},  // v2.5 封存牵连菜品：{dishId: {batchId, day}}（封存留痕，供日推进重贴缺料标记）
      log: [],           // 域内大事记（界面动态读）
      expansions: [],    // v2.28 扩产单：加产线 / 扩车间（审批、工期、造价、完工后产能变化）
      schedule: { strategy: '均衡' }, // v2.28 送货排法：时效优先 / 均衡 / 成本优先
      supply: { payables: [], deliveries: [], outages: [], emergencies: [], fraudFiled: {},
        bids: [], qualityCases: [], priceAlerts: [], priceHist: {}, jointProjects: [], eliminated: [] }, // v2.30 应付/在途/断供/应急/立案；v2.40 竞标/质量案/涨价预警/行情留痕/联合研发/淘汰记录
      franchiseCommitted: {}, // 加盟已承诺量（份/日，§8.4 只留口）
      seq: 0, _day: -1,  // _day = 上次日推进的游戏日，日推进幂等
    };
    try { GAME.state.kitchen = st; } catch (e) {}
    kitchenSeed(st);
  }
  /* 有但缺字段 → 缺省补齐（§13 恢复口径） */
  if (!Array.isArray(st.kitchens)) st.kitchens = [];
  if (!Array.isArray(st.parks) || !st.parks.length) st.parks = JSON.parse(JSON.stringify(KITCHEN_PARAMS.parks));
  if (!Array.isArray(st.semis) || !st.semis.length) st.semis = JSON.parse(JSON.stringify(KITCHEN_SEMI_SEED));
  if (!Array.isArray(st.batches)) st.batches = [];
  if (!st.fleet || typeof st.fleet !== 'object') st.fleet = { mode: '第三方', vehicles: [], providerId: null, contractUntil: 0 };
  if (!Array.isArray(st.fleet.vehicles)) st.fleet.vehicles = [];
  if (!Array.isArray(st.routes)) st.routes = [];
  if (!st.market || typeof st.market !== 'object') st.market = {};
  if (!Array.isArray(st.deals)) st.deals = [];
  if (!Array.isArray(st.suppliers)) st.suppliers = [];
  if (!Array.isArray(st.incidents)) st.incidents = [];
  if (!Array.isArray(st.ledger)) st.ledger = [];
  if (!Array.isArray(st.usage)) st.usage = [];
  if (!Array.isArray(st.recalls)) st.recalls = []; // v2.5 召回流水（老档补空数组，不造历史）
  if (!st.sealedDishes || typeof st.sealedDishes !== 'object') st.sealedDishes = {}; // v2.5 封存牵连菜品留痕
  if (!Array.isArray(st.log)) st.log = [];
  if (!Array.isArray(st.expansions)) st.expansions = []; // v2.28 老档补空，不造扩产历史
  /* v2.30 供应商合作：老档 suppliers 为空时按现有六家名册种子（账期 38 天为
   * 现有平均口径，不造谈判 / 欠款历史）；supply 子字段逐项补空。 */
  if (!Array.isArray(st.suppliers) || !st.suppliers.length) {
    st.suppliers = KITCHEN_PARAMS.supply.roster.map(function (r) {
      return { id: r.id, name: r.name, cat: r.cat, inv: r.inv, priceIdx: r.priceIdx, onTime: r.onTime, tier: r.tier, alt: r.alt,
        termsDays: KITCHEN_PARAMS.supply.baseTermsDays, rel: r.tier === '主力' ? 75 : r.tier === '合作' ? 68 : 60,
        lastNegoDay: 0, exclusiveUntil: 0, totalOrdered: 0, totalPaid: 0 };
    });
  }
  if (!st.supply || typeof st.supply !== 'object') st.supply = { payables: [], deliveries: [], outages: [], emergencies: [], fraudFiled: {} };
  ['payables', 'deliveries', 'outages', 'emergencies', 'bids', 'qualityCases', 'priceAlerts', 'jointProjects', 'eliminated'].forEach(function (f) { if (!Array.isArray(st.supply[f])) st.supply[f] = []; });
  if (!st.supply.fraudFiled || typeof st.supply.fraudFiled !== 'object') st.supply.fraudFiled = {};
  if (!st.supply.priceHist || typeof st.supply.priceHist !== 'object') st.supply.priceHist = {};
  /* v2.43 全球采购：老档无此域 → 补空账（无进口单、无仓库、配额未用），不造历史 */
  kitchenGlobalEnsure(st);
  /* v2.40 老档供应商补字段：合作层级 / 质量分 / 记过 / 整改 / 专供，全是中性值，
   * 补完到手价与断供概率不变（质量分按准时率折，默认不触发到货不合格）。 */
  st.suppliers.forEach(function (sup) {
    if (!sup) return;
    if (typeof sup.partnerLevel !== 'number') sup.partnerLevel = 0;
    if (typeof sup.qualityScore !== 'number') sup.qualityScore = kitchenClamp((sup.onTime || 95) - 4, 60, 99);
    if (typeof sup.strikes !== 'number') sup.strikes = 0;
    if (typeof sup.jointDone !== 'number') sup.jointDone = 0;
    if (!sup.status) sup.status = '在供';
    if (typeof sup.rectifyUntil !== 'number') sup.rectifyUntil = 0;
    if (typeof sup.partnerCat !== 'boolean') sup.partnerCat = false;
    if (typeof sup.generation !== 'number') sup.generation = 1;
  });
  kitchenV246Ensure(st); // v2.46 排产 / 温控 / 分级懒补齐（老档补空与开局基准，不造历史、不动现金）
  kitchenV248Ensure(st); // v2.48 审核 / 星级 / 出品追溯懒补齐（老档补空与开局星基准，不造历史、不动现金）
  if (!st.schedule || typeof st.schedule !== 'object' || !KITCHEN_PARAMS.scheduleStrategies[st.schedule.strategy]) st.schedule = { strategy: '均衡' };
  if (!st.franchiseCommitted || typeof st.franchiseCommitted !== 'object') st.franchiseCommitted = {};
  if (typeof st.seq !== 'number') st.seq = st.kitchens.length;
  if (typeof st._day !== 'number') st._day = -1;
  return st;
}
function kitchenSeed(st) {
  st.semis = JSON.parse(JSON.stringify(KITCHEN_SEMI_SEED));
  st.parks = JSON.parse(JSON.stringify(KITCHEN_PARAMS.parks));
  st._day = kitchenDay(); // 种子日即对齐日：日推进不回放种子日之前的任何事
  return st;
}
/* 存档恢复后调用（save.js 恢复行见 SPLICE）：补齐字段 + 日推进基线对齐到今天，不重放历史。 */
function kitchenRestore() {
  var st = kitchenState();
  st._day = kitchenDay();
  return st;
}
function kitchenById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.kitchens.length; i++) if (st.kitchens[i].id === id) return st.kitchens[i];
  return null;
}
function kitchenParkById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.parks.length; i++) if (st.parks[i].id === id) return st.parks[i];
  return null;
}

/* ================= 批次台账 · 最小可用集（v2.5，KITCHEN §7.1/§7.2 子集） =================
 * 口径：全游戏唯一批次口径 LOT（原料到货）+ PROC（加工）两级，编号格式照稿定死。
 * 写入只挂既有流程：① 配送结算点（kitchenAdvanceOneDay §3）：当日有配送的厨房，
 *   按 SKU 生成 PROC，原料从在库 LOT 先进先出扣减；② 门店直采简易 LOT（无厨房
 *   覆盖的店）：无自采结算可读，懒补记 kitchenEnsureDirectLot（见下）。
 * 不做厨房三期全量：采购合同、行情、供应商评级、产能占用联动、逐单 FIFO、加盟供货。
 * 落点说明（开发组核对现状后定）：
 *   · 领用 LOT 不存在时按需补记：采购流入是二期才有的流程，本批没有 LOT 的
 *     入库点；为使「LOT 量 = 已加工量 + 在库量 + 报废量」对得上，领用时按短缺量
 *     补记一笔 LOT（qty = 当日领用量，qa '合格'），不追溯历史、不编供应商流水。
 *   · PROC 的 leftQty 即「尚未用完」的部分：消耗只记到配送到店量一级（稿 §2.3④），
 *     已售出量不逐单追踪；召回报废批值只计 leftQty， 已售出部分只进涉事门店清单。
 *   · 报废批值计价：LOT 按原料当日行情价（dishInvUnitPrice），PROC 按半成品到店价
 *     （行情价 ÷ 出成率 + 加工费 + 冷链分摊，与 kitchenSemiCostRate 同口径）；
 *     读不到价时批值为 0，不编价。 */
function kitchenDateStr(day) {
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1));
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return dt.getFullYear() + p(dt.getMonth() + 1) + p(dt.getDate());
}
function kitchenBatchById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.batches.length; i++) if (st.batches[i] && st.batches[i].id === id) return st.batches[i];
  return null;
}
function kitchenEnforceBatchCap(st) {
  while (st.batches.length > KITCHEN_PARAMS.batchCap) {
    var idx = -1;
    for (var i = 0; i < st.batches.length; i++) { if (st.batches[i] && st.batches[i].status === '用完') { idx = i; break; } }
    if (idx < 0) break; // 封存/在途/正常批次永不滚动掉；无可丢时允许暂超上限
    st.batches.splice(idx, 1);
  }
}
/* 供应商码（编号用短码，照稿例 LOT-日期-供应商码-序号） */
function kitchenSupplierCode(supplier) {
  if (supplier === '顺德食材供应') return '顺德01';
  if (supplier === '中央厨房采购') return '央厨01';
  if (supplier === '门店直采') return '直采01';
  return '供01';
}
/* 门店直采简易 LOT（KITCHEN §7.1 末句）：无厨房覆盖的店按「门店 + 到货日」生成，
 * 入同一台账，不留账外食材。无自采结算可读时只懒补记：该店已有在库简易 LOT
 * 则不再补；生成时即定性（qa '待检'，不追溯历史）。 */
function kitchenEnsureDirectLot(storeId, day) {
  var st = kitchenState();
  if (typeof day !== 'number') day = kitchenDay();
  for (var i = 0; i < st.batches.length; i++) {
    var b0 = st.batches[i];
    if (b0 && b0.kind === 'LOT' && b0.storeId === storeId && b0.status === '正常' && (b0.leftQty || 0) > 0) return b0;
  }
  st.seq++;
  var lot = {
    id: 'LOT-' + kitchenDateStr(day) + '-直采01-' + String(st.seq).padStart(3, '0'),
    kind: 'LOT', ingredient: '五花肉（冷鲜）', supplier: '门店直采',
    qty: 50, leftQty: 50, day: day, qa: '待检', expiresDay: day + 7, status: '正常', storeId: storeId,
  };
  st.batches.push(lot);
  kitchenEnforceBatchCap(st);
  return lot;
}
/* 双向追溯（KITCHEN §7.1 batchTrace）：LOT → 含该 LOT 的全部 PROC → 配送门店 → 菜；
 * PROC → 反查其 LOT 集合 → 同上。菜品映射读 dishes 菜单配方 pre 段，缺失时回退
 * 半成品目录 dishLinks，再缺失则圈定到门店级，菜品栏写「该批半成品涉及菜品」。 */
function kitchenTraceDishesForSku(sku) {
  var names = [], ids = [];
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    var lib = dst && Array.isArray(dst.library) ? dst.library : [];
    lib.forEach(function (d) {
      if (!d || !Array.isArray(d.recipe)) return;
      var hit = d.recipe.some(function (r) { return r && r.pre === sku; });
      if (hit) { names.push(d.name || d.id); ids.push(d.id); }
    });
  } catch (e) {}
  if (!names.length) {
    var semi = kitchenSemiById(sku);
    if (semi && Array.isArray(semi.dishLinks)) names = semi.dishLinks.slice();
  }
  return { names: names, ids: ids };
}
function kitchenBatchTrace(batchId) {
  var st = kitchenState();
  var b = kitchenBatchById(batchId);
  if (!b) return { lots: [], procs: [], stores: [], dishes: [] };
  var lots = [], procs = [], storeMap = {}, dishNames = [], dishIds = [];
  function addStores(dels) {
    (dels || []).forEach(function (d) { if (d && d.storeId != null) storeMap[d.storeId] = (storeMap[d.storeId] || 0) + (d.qty || 0); });
  }
  function addDishes(sku) {
    var t = kitchenTraceDishesForSku(sku);
    t.names.forEach(function (n) { if (dishNames.indexOf(n) < 0) dishNames.push(n); });
    t.ids.forEach(function (id) { if (dishIds.indexOf(id) < 0) dishIds.push(id); });
  }
  if (b.kind === 'PROC') {
    procs = [b.id];
    (b.lots || []).forEach(function (lid) { if (lots.indexOf(lid) < 0) lots.push(lid); });
    addStores(b.deliveries);
    addDishes(b.sku);
  } else {
    lots = [b.id];
    st.batches.forEach(function (p) {
      if (p && p.kind === 'PROC' && Array.isArray(p.lots) && p.lots.indexOf(b.id) >= 0) {
        procs.push(p.id); addStores(p.deliveries); addDishes(p.sku);
      }
    });
    if (b.storeId != null && !storeMap[b.storeId]) storeMap[b.storeId] = b.leftQty || 0; // 直采 LOT 未加工：锚店即涉事店
  }
  var stores = Object.keys(storeMap).map(function (k) { return { storeId: isNaN(+k) ? k : +k, qty: storeMap[k] }; });
  if (!dishNames.length && procs.length) dishNames = ['该批半成品涉及菜品'];
  return { lots: lots, procs: procs, stores: stores, dishes: dishNames, dishIds: dishIds };
}
/* 该店临期 / 过期未处置批次数（接通 crisisKitchenExpired 的食安 ×3 倍率）：
 * 状态正常、保质期至在 2 天内（含已过期）的 LOT（锚店）或 PROC（配送到该店）各计 1。 */
function kitchenExpiredCount(storeId) {
  var st = kitchenState();
  var day = kitchenDay();
  var n = 0;
  st.batches.forEach(function (b) {
    if (!b || b.status !== '正常') return;
    if (typeof b.expiresDay !== 'number' || b.expiresDay > day + 2) return;
    if (b.kind === 'LOT') { if (b.storeId === storeId) n++; }
    else if (b.kind === 'PROC') { if ((b.deliveries || []).some(function (d) { return d && d.storeId === storeId; })) n++; }
  });
  return n;
}
/* 检验不合格未处置的 LOT / PROC（供危机触发源读；无则返回 []）。
 * 已封存的批次不再重复触发（已在处置中）。 */
function kitchenBadBatch() {
  var st = kitchenState();
  return st.batches.filter(function (b) {
    return b && b.qa === '不合格' && b.status === '正常' && (b.leftQty == null || b.leftQty > 0);
  }).map(function (b) { return { id: b.id, kind: b.kind || 'LOT', qa: b.qa, storeId: b.storeId || null }; });
}
/* 批次单价（报废批值计价）：LOT 按原料当日行情价；PROC 按半成品到店价
 * （行情价 ÷ 出成率 + 加工费 + 冷链分摊）；读不到价返回 0，不编价。 */
function kitchenBatchUnitPrice(b, day) {
  try {
    if (typeof dishInvUnitPrice === 'function') {
      if (b.kind === 'PROC') {
        var semi = kitchenSemiById(b.sku);
        if (semi) return (dishInvUnitPrice(semi.inv, day) || 0) / (semi.yieldRate || 1) + KITCHEN_PARAMS.processFeePerPortion + KITCHEN_PARAMS.coldSharePerPortion;
        return 0;
      }
      return dishInvUnitPrice(b.ingredient, day) || 0;
    }
  } catch (e) {}
  return 0;
}
/* 封存牵连菜品按缺料口径处理（cause:'批次封存'，KITCHEN §8.2 三路成因之一）：
 * 写 dishes 域 _soldout / _soldoutCause（该域已预留 '批次封存' 成因值），并在
 * 本域 sealedDishes 留痕，供日推进重贴（dishes 每日重算限量会覆盖当日标记）。 */
function kitchenMarkDishSealed(dishId, batchId) {
  var st = kitchenState();
  if (!dishId) return;
  st.sealedDishes[dishId] = { batchId: batchId, day: kitchenDay() };
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst) {
      if (!dst._soldout) dst._soldout = {};
      if (!dst._soldoutCause) dst._soldoutCause = {};
      dst._soldout[dishId] = true;
      dst._soldoutCause[dishId] = '批次封存';
    }
  } catch (e) {}
}
function kitchenClearDishSealed(dishId, batchId) {
  var st = kitchenState();
  if (!dishId) return;
  var rec = st.sealedDishes[dishId];
  if (rec && batchId && rec.batchId !== batchId) return; // 另一批封存的菜，不动
  delete st.sealedDishes[dishId];
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && dst._soldoutCause && dst._soldoutCause[dishId] === '批次封存') {
      delete dst._soldout[dishId];
      delete dst._soldoutCause[dishId];
    }
  } catch (e) {}
}
/* 日推进重贴封存菜品标记（dishes 每日重算后仍保持封存菜停售，直到解封/销毁）。 */
function kitchenReapplySealedDishes(st) {
  st = st || kitchenState();
  Object.keys(st.sealedDishes || {}).forEach(function (dishId) {
    var rec = st.sealedDishes[dishId];
    if (!rec) return;
    try {
      var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
      if (dst) {
        if (!dst._soldout) dst._soldout = {};
        if (!dst._soldoutCause) dst._soldoutCause = {};
        dst._soldout[dishId] = true;
        dst._soldoutCause[dishId] = '批次封存';
      }
    } catch (e) {}
  });
}
/* qa 一键封存（KITCHEN §7.3）：该批次立即停配、门店停用；在店库存冻结、
 * 相关菜品按缺料口径处理。供应链无权解封——解封/销毁只认 qa（见下）。 */
function kitchenSealBatch(batchId, opts) {
  var st = kitchenState();
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  if (b.status === '封存') return { ok: true, already: true, batchId: b.id };
  if (b.status === '销毁' || b.status === '用完') return { ok: false, reason: '这批货已经处理过了' };
  b.status = '封存';
  var trace = kitchenBatchTrace(batchId);
  /* v2.5 修复 · 级联封存：封存 LOT 时一并封存含该 LOT 的全部 PROC（规格 R5 ②）；
   * 封存 PROC 时只封该 PROC。已销毁 / 已用完的批次不碰；召回后变「销毁」的行为不动。
   * 菜品标记走 LOT 的 trace.dishIds（已汇总全部关联 PROC 的菜品），无需重复贴。 */
  var cascaded = [];
  if (b.kind !== 'PROC') {
    (trace.procs || []).forEach(function (pid) {
      var p = kitchenBatchById(pid);
      if (p && p.status === '正常') {
        p.status = '封存';
        cascaded.push(pid);
        kitchenLedger(st, { kind: '封存', batchId: p.id, amount: 0, note: '随 LOT 封存级联封存 ' + p.id });
      }
    });
  }
  (trace.dishIds || []).forEach(function (did) { kitchenMarkDishSealed(did, batchId); });
  kitchenLedger(st, { kind: '封存', batchId: b.id, amount: 0, note: '质量安全中心封存 ' + b.id });
  kitchenFeed('质量安全中心把 ' + b.id + ' 封存了，这批货先别用，等复检结果。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'seal', batchId: b.id }); } catch (e) {}
  return { ok: true, batchId: b.id, stores: trace.stores, dishes: trace.dishes, cascaded: cascaded };
}
/* qa 复检后解封（供应链无权解封：opts.by 不是 'qa' 时返回失败）。 */
function kitchenUnsealBatch(batchId, opts) {
  opts = opts || {};
  if (opts.by !== 'qa') return { ok: false, reason: '只有质量安全中心能解封，供应链解不了' };
  var st = kitchenState();
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  if (b.status !== '封存') return { ok: false, reason: '这批货没在封存状态' };
  b.status = '正常';
  var trace = kitchenBatchTrace(batchId);
  (trace.dishIds || []).forEach(function (did) { kitchenClearDishSealed(did, batchId); });
  kitchenLedger(st, { kind: '解封', batchId: b.id, amount: 0, note: '质量安全中心复检后解封 ' + b.id });
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return { ok: true, batchId: b.id };
}
/* qa 复检后销毁（同样只认 qa）。 */
function kitchenDestroyBatch(batchId, opts) {
  opts = opts || {};
  if (opts.by !== 'qa') return { ok: false, reason: '只有质量安全中心能销毁，供应链销不了' };
  var st = kitchenState();
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  if (b.status === '销毁') return { ok: true, already: true, batchId: b.id };
  b.status = '销毁';
  b.leftQty = 0;
  var trace = kitchenBatchTrace(batchId);
  (trace.dishIds || []).forEach(function (did) { kitchenClearDishSealed(did, batchId); });
  kitchenLedger(st, { kind: '销毁', batchId: b.id, amount: 0, note: '质量安全中心销毁 ' + b.id });
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return { ok: true, batchId: b.id };
}
/* 第三方检测未检出：该批次 qa 结论回写 '合格'（解封仍由 qa 点，不自动解）。 */
function kitchenSetBatchQa(batchId, qa) {
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  b.qa = qa;
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return { ok: true, batchId: b.id, qa: qa };
}
/* 精确召回（KITCHEN §7.2）：范围 = 涉事 LOT 本身 + 含该 LOT 的全部 PROC 中尚未
 * 用完的部分（leftQty）；已售出部分不计入报废批值，只进涉事门店清单。
 * 召回损失 = 报废批值 + 逆向物流费（批值 × 8%），走 money 总账，台账记 recall 流水。
 * 供应商责任索赔只记意向，不自动到账（本批不做，由危机侧 log 留痕）。 */
function kitchenRecallBatch(batchId) {
  var st = kitchenState();
  var day = kitchenDay();
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  var trace = kitchenBatchTrace(batchId);
  var value = 0;
  var affected = [];
  function scrapOne(x) {
    if (!x || x.status === '销毁') return;
    var left = Math.max(0, x.leftQty || 0);
    if (left <= 0) return;
    value += Math.round(left * kitchenBatchUnitPrice(x, day));
    affected.push(x.id);
  }
  if (b.kind === 'PROC') scrapOne(b);
  else {
    scrapOne(b);
    trace.procs.forEach(function (pid) { scrapOne(kitchenBatchById(pid)); });
  }
  var reverseFee = Math.round(value * KITCHEN_PARAMS.batchRecallReverseRate);
  var loss = value + reverseFee;
  if (loss > 0) loss = globalThis.riskmgmtAutoClaim ? riskmgmtAutoClaim({ eventKind: '食安', eventId: 'kitchen-recall-' + batchId, lossYuan: loss, source: '批次召回·' + batchId }).lossYuan : loss;
  if (loss > 0 && !kitchenSpend(loss, '批次召回损失·' + batchId + '（报废 ' + value + ' + 运回 ' + reverseFee + '）', batchId)) {
    return { ok: false, reason: '现金不足，没法召回' };
  }
  affected.forEach(function (id) {
    var x = kitchenBatchById(id);
    if (x) { x.leftQty = 0; x.status = '销毁'; }
  });
  (trace.dishIds || []).forEach(function (did) { kitchenMarkDishSealed(did, batchId); });
  st.recalls.push({ day: day, batchId: batchId, kind: b.kind || 'LOT', stores: trace.stores, dishes: trace.dishes, scrappedValue: value, reverseFee: reverseFee });
  kitchenLedger(st, { kind: '召回', batchId: batchId, amount: loss, note: '报废批值 ' + value + ' + 逆向物流 ' + reverseFee, day: day });
  kitchenFeed('有问题的那批货已经召回了，' + trace.stores.length + ' 家店受影响，报废与运回一共花了 ' + kitchenMoney(loss) + '。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'recall', batchId: batchId, loss: loss }); } catch (e) {}
  return { ok: true, batchId: batchId, loss: loss, scrappedValue: value, reverseFee: reverseFee, stores: trace.stores, dishes: trace.dishes };
}
/* 配送结算点写入（v2.5 §2.3①）：当日有配送的厨房，按 SKU 生成 PROC；
 * 原料从在库 LOT 先进先出扣减 leftQty（只记量，不逐单）；PROC 的 deliveries
 * 按当日实际配送记 {storeId, qty, day}。当日无配送不生成。 */
function kitchenRecordBatches(st, k, day, coveredStores, totalDemand) {
  if (!k || totalDemand <= 0 || !coveredStores || !coveredStores.length) return;
  /* 当日在菜单上的半成品 SKU（配方 pre 段命中）；读不到菜单时用全部 SKU。 */
  var menuNames = [];
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && Array.isArray(dst.library) && Array.isArray(dst.menu)) {
      dst.library.forEach(function (d) { if (d && dst.menu.indexOf(d.id) >= 0) menuNames.push(d.name); });
    }
  } catch (e) {}
  var skus = st.semis.filter(function (s) {
    if (!s) return false;
    if (!menuNames.length) return true;
    return (s.dishLinks || []).some(function (n) { return menuNames.indexOf(n) >= 0; });
  });
  if (!skus.length) skus = st.semis.slice();
  if (!skus.length) return;
  var perSku = Math.max(1, Math.round(totalDemand / skus.length));
  var storeDemands = coveredStores.map(function (s) { return { store: s, qty: Math.max(0, kitchenStoreDemand(s)) }; });
  var storeTotal = storeDemands.reduce(function (n, x) { return n + x.qty; }, 0) || totalDemand;
  skus.forEach(function (semi) {
    /* 原料领用：按出成率折算毛料量，从在库 LOT 先进先出扣减；不够的按短缺量补记 LOT。 */
    var lotsUsed = [];
    (semi.invs || [semi.inv]).forEach(function (inv) {
      if (!inv) return;
      var need = Math.ceil(perSku / (semi.yieldRate || 1));
      var remain = need;
      var cands = st.batches.filter(function (x) {
        return x && x.kind === 'LOT' && x.ingredient === inv && x.status === '正常' && (x.leftQty || 0) > 0;
      }).sort(function (a, b) { return (a.day - b.day) || (a.id < b.id ? -1 : 1); });
      for (var i = 0; i < cands.length && remain > 0; i++) {
        var take = Math.min(remain, cands[i].leftQty);
        cands[i].leftQty -= take;
        if (cands[i].leftQty <= 0) cands[i].status = '用完';
        remain -= take;
        if (lotsUsed.indexOf(cands[i].id) < 0) lotsUsed.push(cands[i].id);
      }
      if (remain > 0) {
        st.seq++;
        var lot = {
          id: 'LOT-' + kitchenDateStr(day) + '-' + kitchenSupplierCode('中央厨房采购') + '-' + String(st.seq).padStart(3, '0'),
          kind: 'LOT', ingredient: inv, supplier: '中央厨房采购',
          qty: remain, leftQty: 0, day: day, qa: '合格', expiresDay: day + 30, status: '用完',
        };
        st.batches.push(lot);
        lotsUsed.push(lot.id);
      }
    });
    st.seq++;
    var proc = {
      id: 'PROC-' + kitchenDateStr(day) + '-' + k.id + '-' + String(st.seq).padStart(3, '0'),
      kind: 'PROC', lots: lotsUsed, sku: semi.id, qty: perSku, leftQty: perSku,
      day: day, expiresDay: day + (semi.shelfDays || 7), status: '正常',
      deliveries: storeDemands.map(function (x) {
        return { storeId: x.store.id, qty: Math.max(0, Math.round(perSku * x.qty / Math.max(1, storeTotal))), day: day };
      }).filter(function (d) { return d.qty > 0; }),
    };
    st.batches.push(proc);
  });
  kitchenEnforceBatchCap(st);
}

/* ================= 门店与距离 ================= */
function kitchenStoreById(storeId) {
  if (storeId && typeof storeId === 'object') return storeId;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeById === 'function') { var s = GAME.sel.storeById(storeId); if (s) return s; } } catch (e) {}
  try {
    var list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    for (var i = 0; i < list.length; i++) if (list[i] && (list[i].id === storeId || String(list[i].id) === String(storeId))) return list[i];
  } catch (e) {}
  return null;
}
function kitchenStoreCoord(store) {
  if (!store) return null;
  if (typeof store.lat === 'number' && typeof store.lng === 'number') return { lat: store.lat, lng: store.lng };
  try {
    if (typeof GEOBASE !== 'undefined' && GEOBASE && GEOBASE.STORE_COORDS && store.name && GEOBASE.STORE_COORDS[store.name]) {
      var c = GEOBASE.STORE_COORDS[store.name]; return { lng: c[0], lat: c[1] };
    }
  } catch (e) {}
  return null;
}
function kitchenStoreDistKm(k, store) {
  var c = kitchenStoreCoord(store);
  if (c) return kitchenDistKm(k.lat, k.lng, c.lat, c.lng);
  if (store && store.city && k.city && store.city === k.city) return KITCHEN_PARAMS.sameCityFallbackKm;
  /* 无坐标且异城：用城市中心距（geobase 在场时）；仍无据则判不可达 */
  try {
    if (typeof cityCenter === 'function' && store && store.city) {
      var cc = cityCenter(store.city);
      if (cc) return kitchenDistKm(k.lat, k.lng, cc[1], cc[0]);
    }
  } catch (e) {}
  return Infinity;
}
function kitchenFleetMode(k) {
  var st = kitchenState();
  if (k && k.fleetMode) return k.fleetMode;
  return (st.fleet && st.fleet.mode) || '第三方';
}
function kitchenRadiusKm(k) {
  var m = kitchenFleetMode(k);
  return m === '自营' ? KITCHEN_PARAMS.radiusSelfKm : m === '混合' ? KITCHEN_PARAMS.radiusMixedKm : KITCHEN_PARAMS.radiusThirdKm;
}

/* ================= 派生读数（GAME.sel.kitchen*） ================= */
/* 覆盖判定：一家店只归一座主供厨房（投产中最近者）；无覆盖返回 null。 */
function kitchenCoverage(storeId) {
  var st = kitchenState();
  var store = kitchenStoreById(storeId);
  if (!store) return null;
  var best = null;
  st.kitchens.forEach(function (k) {
    if (!k || k.state !== '投产') return;
    var d = kitchenStoreDistKm(k, store);
    if (d <= kitchenRadiusKm(k) && (!best || d < best.distKm)) best = { kitchenId: k.id, kitchen: k, distKm: d, mode: kitchenFleetMode(k) };
  });
  return best;
}
/* 单店当日半成品需求（份）：dishes 有真实销量时按菜单总销量 × 预处理占比
 * 在详细店间均分（门店级销量归属在 dishes 侧，本域不另造门店销量）；
 * 无 dishes 时按参数兜底。对账口径见 kitchenReconcile。 */
function kitchenStoreDemand(store) {
  var cov = kitchenCoverage(store && store.id != null ? store.id : store);
  if (!cov) return 0;
  var share = kitchenPreShare(store);
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && Array.isArray(dst.library) && dst.library.length) {
      var menuIds = Array.isArray(dst.menu) && dst.menu.length ? dst.menu : dst.library.map(function (d) { return d.id; });
      var total = 0;
      dst.library.forEach(function (d) { if (menuIds.indexOf(d.id) >= 0) total += (d.soldToday || 0); });
      var nStores = Math.max(1, ((GAME.state.stores && GAME.state.stores.list) || []).length || 1);
      if (total > 0) return Math.round(total * share / nStores);
    }
  } catch (e) {}
  return KITCHEN_PARAMS.defaultStorePortionsPerDay;
}
function kitchenEffectiveCapacity(k) {
  if (!k) return 0;
  var mult = KITCHEN_PARAMS.shiftMult[(k.shifts || 1) - 1] || 1;
  var reserve = kitchenClamp(k.franchiseReservePct || 0, 0, KITCHEN_PARAMS.franchiseReserveCap);
  return Math.round((k.capacityPerDay || 0) * mult * (1 - reserve));
}
/* 产能占用：给 day 且有日记录时读记录（对账口径），否则按当前需求现算。 */
function kitchenCapacityUse(kitchenId, day) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k) return 0;
  if (typeof day === 'number') {
    for (var i = st.usage.length - 1; i >= 0; i--) {
      if (st.usage[i].kitchenId === kitchenId && st.usage[i].day === day) {
        return st.usage[i].capacity > 0 ? kitchenClamp(st.usage[i].demand / st.usage[i].capacity, 0, 9) : 0;
      }
    }
  }
  var cap = kitchenEffectiveCapacity(k);
  if (cap <= 0) return 0;
  return kitchenClamp(kitchenKitchenDemand(k) / cap, 0, 9);
}
function kitchenKitchenDemand(k) {
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var sum = 0;
  list.forEach(function (s) { var c = kitchenCoverage(s.id); if (c && c.kitchenId === k.id) sum += kitchenStoreDemand(s); });
  return sum;
}
/* §10.3 对账（简化版）：某日产出 = Σ覆盖店半成品销量；报废在台账（waste）；
 * diff = 产出 −（销量 + 报废），恒应为 0，差额不为 0 即台账缺环。 */
function kitchenReconcile(kitchenId, day) {
  var st = kitchenState();
  var rec = null;
  st.usage.forEach(function (u) { if (u.kitchenId === kitchenId && u.day === day) rec = u; });
  if (!rec) return null;
  var sold = rec.output - (rec.waste || 0);
  return { day: day, kitchenId: kitchenId, output: rec.output, sold: sold, waste: rec.waste || 0, diff: rec.output - (sold + (rec.waste || 0)), ok: (rec.output - (sold + (rec.waste || 0))) === 0 };
}
/* 预处理段销量占比：优先读 dishes 菜单配方 pre 段（段数口径，销量加权）；
 * dishes 未加载 / 菜单无 pre 标记（宿主补丁未拼）时按参数兜底。 */
function kitchenPreShare(storeId) {
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && Array.isArray(dst.library) && dst.library.length) {
      var menuIds = Array.isArray(dst.menu) && dst.menu.length ? dst.menu : null;
      var preSeg = 0, totSeg = 0;
      dst.library.forEach(function (d) {
        if (!d || !Array.isArray(d.recipe) || !d.recipe.length) return;
        if (menuIds && menuIds.indexOf(d.id) < 0) return;
        var w = Math.max(0, d.soldToday || 0) || 0;
        if (w <= 0) w = 0; // 无当日销量时不计权（下方全零再退等权）
        var p = 0;
        d.recipe.forEach(function (r) { if (r && r.pre) p++; });
        preSeg += p * w; totSeg += d.recipe.length * w;
      });
      if (totSeg <= 0) { // 当日尚无销量：等权按段数算
        preSeg = 0; totSeg = 0;
        dst.library.forEach(function (d) {
          if (!d || !Array.isArray(d.recipe) || !d.recipe.length) return;
          if (menuIds && menuIds.indexOf(d.id) < 0) return;
          d.recipe.forEach(function (r) { if (r && r.pre) preSeg++; });
          totSeg += d.recipe.length;
        });
      }
      if (totSeg > 0 && preSeg > 0) return kitchenClamp(preSeg / totSeg, 0, 1);
    }
  } catch (e) {}
  return KITCHEN_PARAMS.defaultPreShare;
}
/* 在岗后厨充足率：门店带 cooks/cooksNeed 时按实算并钳制，无据默认 1（人手足）。 */
function kitchenAdequacy(store) {
  if (store && typeof store.cooks === 'number' && typeof store.cooksNeed === 'number' && store.cooksNeed > 0) {
    return kitchenClamp(store.cooks / store.cooksNeed, KITCHEN_PARAMS.adequacyLo, KITCHEN_PARAMS.adequacyHi);
  }
  return 1;
}
/* 出餐时长因子（§4.3）：无覆盖恒 1；覆盖店 1 − 0.28 × 占比 × 充足率，下限 0.72。 */
function kitchenPrepFactor(storeId) {
  var cov = kitchenCoverage(storeId);
  if (!cov) return 1;
  var store = kitchenStoreById(storeId);
  var share = kitchenPreShare(store);
  var f = 1 - KITCHEN_PARAMS.prepMaxCut * share * kitchenAdequacy(store);
  return kitchenClamp(f, KITCHEN_PARAMS.prepFactorFloor, 1);
}
/* 半成品口径单份成本率（供 dishes 定价重算读）：pre 段按「行情价 ÷ 出成率
 * + 加工费 + 冷链分摊」算，毛菜段按行情价算；价格源走 dishes 自己的单价口
 * （dishInvUnitPrice 在场时），不在场返回 0 表示读不到、不编价。 */
function kitchenSemiCostRate(dishId) {
  try {
    var d = null;
    if (typeof dishById === 'function') d = dishById(dishId);
    if (!d) {
      var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
      if (dst && Array.isArray(dst.library)) dst.library.forEach(function (x) { if (x && x.id === dishId) d = x; });
    }
    if (!d || !Array.isArray(d.recipe) || !(d.price > 0)) return 0;
    if (typeof dishInvUnitPrice !== 'function') return 0;
    var st = kitchenState();
    var semiById = {};
    st.semis.forEach(function (s) { semiById[s.id] = s; });
    var cost = 0;
    d.recipe.forEach(function (r) {
      if (!r) return;
      var unit = dishInvUnitPrice(r.inv, kitchenDay()) || 0;
      var semi = r.pre ? semiById[r.pre] : null;
      if (semi) cost += (r.qty || 0) * (unit / (semi.yieldRate || 1)) + KITCHEN_PARAMS.processFeePerPortion + KITCHEN_PARAMS.coldSharePerPortion;
      else cost += (r.qty || 0) * unit;
    });
    return Math.round(cost / d.price * 10000) / 10000;
  } catch (e) { return 0; }
}
/* 加盟预留余量（§8.4 只读口）：预留量 − 已承诺量（份/日）。 */
function kitchenFranchiseHeadroom(kitchenId) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k) return 0;
  var reserve = Math.round((k.capacityPerDay || 0) * kitchenClamp(k.franchiseReservePct || 0, 0, KITCHEN_PARAMS.franchiseReserveCap));
  return Math.max(0, reserve - (st.franchiseCommitted[kitchenId] || 0));
}
/* 节日备货弹性（对齐定案④）：无节点 / 无该客层返 0；品牌日全层走 '*'。 */
function kitchenFestStock(nodeKey, seg) {
  var node = KITCHEN_PARAMS.FEST_STOCK[nodeKey];
  if (!node || !node.seg) return 0;
  if (seg != null && seg !== '') {
    if (typeof node.seg[seg] === 'number') return node.seg[seg];
    if (typeof node.seg['*'] === 'number') return node.seg['*'];
    return 0;
  }
  var mx = 0;
  Object.keys(node.seg).forEach(function (k) { mx = Math.max(mx, node.seg[k] || 0); });
  return mx;
}
/* 半成品目录读口（界面与 dishes 侧读同一份）。 */
function kitchenSemis() { return kitchenState().semis; }
function kitchenSemiById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.semis.length; i++) if (st.semis[i].id === id) return st.semis[i];
  return null;
}

/* ================= v2.28 产能规划：负荷 / 订货预计 / 产线瓶颈 =================
 * 订货量只来自在供门店的真实需求（kitchenKitchenDemand，与销量同源）；
 * 往后预计按本厂 usage 日记录的实际走势推（记录不够就按今天的量平推，
 * 不编增速）。三条产线（净菜 / 调理包 / 酱料包）各占产能一份额，订货按
 * 菜单销量落到各半成品再归到产线，负荷最高的那条就是卡点。 */
function kitchenCoveredStores(k) {
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var out = [];
  list.forEach(function (s) {
    if (!s) return;
    var cov = kitchenCoverage(s.id);
    if (cov && cov.kitchenId === k.id) out.push({ store: s, distKm: cov.distKm, demand: kitchenStoreDemand(s) });
  });
  return out;
}
/* 各品类订货（份/日）：菜单有销量时按半成品对应菜的销量分，没有就均分到目录。 */
function kitchenCategoryDemand(k, totalDemand) {
  var st = kitchenState();
  var weights = {};
  var wTotal = 0;
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && Array.isArray(dst.library)) {
      st.semis.forEach(function (semi) {
        var w = 0;
        dst.library.forEach(function (d) {
          if (!d || !(d.soldToday > 0)) return;
          var hit = (Array.isArray(d.recipe) && d.recipe.some(function (r) { return r && r.pre === semi.id; })) ||
            (semi.dishLinks || []).indexOf(d.name) >= 0;
          if (hit) w += d.soldToday;
        });
        weights[semi.id] = w; wTotal += w;
      });
    }
  } catch (e) { wTotal = 0; }
  var byKind = {};
  Object.keys(KITCHEN_PARAMS.lineShare).forEach(function (kind) { byKind[kind] = 0; });
  st.semis.forEach(function (semi) {
    var share = wTotal > 0 ? (weights[semi.id] || 0) / wTotal : 1 / Math.max(1, st.semis.length);
    if (byKind[semi.kind] == null) byKind[semi.kind] = 0;
    byKind[semi.kind] += totalDemand * share;
  });
  Object.keys(byKind).forEach(function (kind) { byKind[kind] = Math.round(byKind[kind]); });
  return byKind;
}
/* 订货走势（份/日增减）：本厂最近的日记录做直线推算，变化封顶防一条记录带偏。 */
function kitchenDemandSlope(k, currentDemand) {
  var st = kitchenState();
  var recs = st.usage.filter(function (u) { return u && u.kitchenId === k.id; })
    .sort(function (a, b) { return a.day - b.day; }).slice(-14);
  if (recs.length < 3 || recs[recs.length - 1].day - recs[0].day < 2) return 0;
  var n = recs.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
  recs.forEach(function (u) { sx += u.day; sy += u.demand; sxx += u.day * u.day; sxy += u.day * u.demand; });
  var den = n * sxx - sx * sx;
  if (!den) return 0;
  var slope = (n * sxy - sx * sy) / den;
  var cap = Math.max(1, currentDemand * KITCHEN_PARAMS.capSlopeCapRate);
  return kitchenClamp(slope, -cap, cap);
}
function kitchenCapacityPlan(kitchenId) {
  var k = kitchenById(kitchenId);
  if (!k) return null;
  var covered = k.state === '投产' ? kitchenCoveredStores(k) : [];
  var demand = covered.reduce(function (n, x) { return n + x.demand; }, 0);
  var capacity = kitchenEffectiveCapacity(k);
  var load = capacity > 0 ? demand / capacity : 0;
  var slope = kitchenDemandSlope(k, demand);
  var forecast = KITCHEN_PARAMS.capForecastDays.map(function (days) {
    var d = Math.max(0, Math.round(demand + slope * days));
    return { days: days, demand: d, load: capacity > 0 ? d / capacity : 0 };
  });
  var byKind = kitchenCategoryDemand(k, demand);
  var lines = Object.keys(KITCHEN_PARAMS.lineShare).map(function (kind) {
    var lineCap = Math.round(capacity * KITCHEN_PARAMS.lineShare[kind]);
    var lineDemand = byKind[kind] || 0;
    return {
      kind: kind, name: KITCHEN_PARAMS.lineNames[kind] || kind,
      demand: lineDemand, capacity: lineCap,
      load: lineCap > 0 ? lineDemand / lineCap : 0,
    };
  }).sort(function (a, b) { return b.load - a.load; });
  var bottleneck = lines.length ? lines[0] : null;
  var f14 = forecast.filter(function (f) { return f.days === 14; })[0] || forecast[0];
  var level = 'ok';
  if (k.state === '投产' && capacity > 0) {
    if (load >= KITCHEN_PARAMS.capCritLoad || (bottleneck && bottleneck.load >= 1)) level = 'crit';
    else if (load >= KITCHEN_PARAMS.capWarnLoad || (bottleneck && bottleneck.load >= KITCHEN_PARAMS.capLineWarnLoad)) level = 'warn';
    else if (f14 && f14.load >= KITCHEN_PARAMS.capLineWarnLoad) level = 'watch';
  }
  var daysToWarn = null;
  if (slope > 0 && capacity > 0 && demand < capacity * KITCHEN_PARAMS.capLineWarnLoad) {
    daysToWarn = Math.ceil((capacity * KITCHEN_PARAMS.capLineWarnLoad - demand) / slope);
  }
  var warnText = '';
  if (level === 'crit') warnText = k.name + '订货已经排满了，' + (bottleneck ? bottleneck.name + '最紧（订了 ' + bottleneck.demand + ' 份，一天最多出 ' + bottleneck.capacity + ' 份）' : '') + '，再接店就得加班次、加产线或者新开一座厂。';
  else if (level === 'warn') warnText = k.name + '快忙不过来了，卡在' + (bottleneck ? bottleneck.name : '产线') + '上（订了 ' + (bottleneck ? bottleneck.demand : demand) + ' 份，一天最多出 ' + (bottleneck ? bottleneck.capacity : capacity) + ' 份），该考虑扩产了。';
  else if (level === 'watch') warnText = k.name + '照现在订货涨下去，约 ' + (daysToWarn == null ? '两周内' : daysToWarn + ' 天后') + '就排满了，先把扩产的事排上日程。';
  return {
    kitchenId: k.id, state: k.state, coveredStores: covered.length,
    demand: demand, capacity: capacity, load: load,
    demandPerStore: covered.length ? Math.round(demand / covered.length) : 0,
    slopePerDay: Math.round(slope * 10) / 10, forecast: forecast,
    lines: lines, bottleneck: bottleneck, level: level, warnText: warnText,
    daysToWarn: daysToWarn, headroom: Math.max(0, capacity - demand),
  };
}

/* ================= v2.28 扩产：加产线 / 扩车间 / 新开厂 =================
 * 加产线与扩车间走现行审批（同立项口径），批了才能开工；开工付三成、
 * 余款按工期摊付，钱断了当天停工顺延；完工当天产能（扩车间还有面积
 * 与月租）真实变化。新开厂就是候选园区立项那条现成路，报价一并摆出。 */
function kitchenExpandOptions(kitchenId) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k) return null;
  var park = kitchenParkById(k.parkId);
  var lineDelta = Math.round((k.capacityPerDay || 0) * KITCHEN_PARAMS.expandLinePct);
  var shopDelta = Math.round((k.capacityPerDay || 0) * KITCHEN_PARAMS.expandShopPct);
  var rentPerM2 = park ? park.rentPerM2 : (k.area > 0 ? k.rentMonthly / k.area : 0);
  var shopRentDelta = Math.round(rentPerM2 * KITCHEN_PARAMS.expandShopArea);
  var shopRoom = !park || (k.area + KITCHEN_PARAMS.expandShopArea) <= park.maxArea;
  function after(delta, rentDelta) {
    var capAfter = Math.round(((k.capacityPerDay || 0) + delta) * (KITCHEN_PARAMS.shiftMult[(k.shifts || 1) - 1] || 1));
    return {
      capacityAfter: capAfter,
      rentMonthlyAfter: k.rentMonthly + rentDelta,
      rentPerPortionBefore: kitchenEffectiveCapacity(k) > 0 ? Math.round(k.rentMonthly / kitchenEffectiveCapacity(k) * 100) / 100 : 0,
      rentPerPortionAfter: capAfter > 0 ? Math.round((k.rentMonthly + rentDelta) / capAfter * 100) / 100 : 0,
    };
  }
  return {
    kitchenId: k.id,
    line: Object.assign({
      kind: 'line', label: '加一条产线', cost: lineDelta * KITCHEN_PARAMS.expandLineCostPerPortion,
      days: KITCHEN_PARAMS.expandLineDays, capacityDelta: lineDelta, areaDelta: 0, rentDeltaMonthly: 0,
      available: k.state === '投产',
    }, after(lineDelta, 0)),
    workshop: Object.assign({
      kind: 'workshop', label: '扩车间', days: KITCHEN_PARAMS.expandShopDays,
      cost: KITCHEN_PARAMS.expandShopArea * KITCHEN_PARAMS.buildCostPerM2 + shopDelta * KITCHEN_PARAMS.expandShopEquipPerPortion,
      capacityDelta: shopDelta, areaDelta: KITCHEN_PARAMS.expandShopArea, rentDeltaMonthly: shopRentDelta,
      available: k.state === '投产' && shopRoom,
      unavailableReason: shopRoom ? '' : '园区里没有空厂房了，扩不了车间',
    }, after(shopDelta, shopRentDelta)),
    newKitchen: {
      kind: 'new', label: '新开一座中央厨房',
      parks: st.parks.map(function (p) {
        var budget = kitchenClamp(Math.round(p.area * KITCHEN_PARAMS.buildCostPerM2), KITCHEN_PARAMS.buildBudgetLo, KITCHEN_PARAMS.buildBudgetHi);
        return {
          parkId: p.id, parkName: p.name, buildBudget: budget,
          deposit: Math.round(p.rentPerM2 * p.area) * (KITCHEN_PARAMS.depositMonths + KITCHEN_PARAMS.advanceMonths),
          rentMonthly: Math.round(p.rentPerM2 * p.area), capacityPerDay: KITCHEN_PARAMS.baseCapacityPerDay,
        };
      }),
    },
  };
}
function kitchenExpansionById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.expansions.length; i++) if (st.expansions[i].id === id) return st.expansions[i];
  return null;
}
function kitchenActiveExpansion(kitchenId) {
  var st = kitchenState();
  for (var i = 0; i < st.expansions.length; i++) {
    var e = st.expansions[i];
    if (e.kitchenId === kitchenId && (e.state === '待审批' || e.state === '已批准' || e.state === '施工中')) return e;
  }
  return null;
}
function kitchenSyncExpansionApproval(e) {
  if (!e || e.approvalId == null) return e;
  try {
    if (typeof APPR === 'undefined' || !Array.isArray(APPR)) return e;
    var a = null;
    APPR.forEach(function (x) { if (x && x.id === e.approvalId) a = x; });
    if (!a) return e;
    if (a.status === '已驳回' && e.state === '待审批') { e.state = '已驳回'; e.approvalStatus = '已驳回'; kitchenFeed(e.label + '没批下来，先放一放。'); }
    else if ((a.status === '已批准' || a.status === '已执行' || a.status === '已付款') && e.state === '待审批') { e.state = '已批准'; e.approvalStatus = '已批准'; }
    else if (a.status) e.approvalStatus = a.status;
  } catch (err) {}
  return e;
}
function kitchenProposeExpansion(kitchenId, kind) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k) return { ok: false, reason: '找不到这座厂' };
  if (k.state !== '投产') return { ok: false, reason: '这座厂还没投产，先等它出货' };
  if (kind !== 'line' && kind !== 'workshop') return { ok: false, reason: '新开厂去候选园区立项' };
  if (kitchenActiveExpansion(kitchenId)) return { ok: false, reason: '这座厂已经有一件扩产的事在办了' };
  var opt = kitchenExpandOptions(kitchenId)[kind];
  if (!opt.available) return { ok: false, reason: opt.unavailableReason || '现在办不了' };
  st.seq++;
  var e = {
    id: 'exp' + st.seq, kitchenId: k.id, kind: kind,
    label: k.name + opt.label, cost: opt.cost, days: opt.days,
    capacityDelta: opt.capacityDelta, areaDelta: opt.areaDelta, rentDeltaMonthly: opt.rentDeltaMonthly,
    state: '待审批', approvalId: null, approvalStatus: '待审批',
    proposeDay: kitchenDay(), startDay: 0, daysDone: 0, paid: 0, doneDay: 0,
  };
  var appr = null;
  try {
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof newAppr === 'function' && typeof APPR !== 'undefined' && Array.isArray(APPR)) {
      var applicant = '供应链中心';
      try { if (typeof DEPTS !== 'undefined' && DEPTS) { var sd = DEPTS.filter(function (d) { return d.id === 'scm'; })[0]; if (sd && typeof leadName === 'function') applicant = leadName(sd); } } catch (err) {}
      appr = newAppr(KITCHEN_PARAMS.approvalType, KITCHEN_PARAMS.approvalDept, applicant, opt.cost,
        e.label, k.name + opt.label + '，花 ' + kitchenMoney(opt.cost) + '，工期约 ' + opt.days + ' 天，完工后一天能多出 ' + opt.capacityDelta + ' 份' +
        (opt.rentDeltaMonthly ? '，月租多 ' + kitchenMoney(opt.rentDeltaMonthly) : '') + '。');
    }
  } catch (err) { appr = null; }
  if (appr && appr.id != null) { e.approvalId = appr.id; e.approvalStatus = appr.status || '待审批'; }
  else { e.state = '已批准'; e.approvalStatus = '已批准'; } // 审批宿主不在场（沙箱）：内部放行，真实宿主不走此路
  st.expansions.unshift(e);
  kitchenLedger(st, { kind: '扩产立项', kitchenId: k.id, expansionId: e.id, amount: 0, note: opt.label + ' · 造价 ' + opt.cost + ' · 工期 ' + opt.days + ' 天' });
  kitchenFeed(e.label + '报上去了，花 ' + kitchenMoney(opt.cost) + '，' + opt.days + ' 天能完工，批了就能开工。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'expand-propose', expansion: e }); } catch (err) {}
  return e;
}
function kitchenStartExpansion(expansionId) {
  var st = kitchenState();
  var e = kitchenExpansionById(expansionId);
  if (!e) return { ok: false, reason: '找不到这件扩产的事' };
  kitchenSyncExpansionApproval(e);
  if (e.state !== '已批准') return { ok: false, reason: '还没批下来，开不了工' };
  var upfront = Math.round(e.cost * KITCHEN_PARAMS.expandUpfrontPct);
  if (!kitchenSpend(upfront, '中央厨房扩产首款·' + e.label, e.kitchenId)) return { ok: false, reason: '现金不够付首款' };
  e.state = '施工中'; e.startDay = kitchenDay(); e.daysDone = 0; e.paid = upfront;
  kitchenLedger(st, { kind: '扩产首款', kitchenId: e.kitchenId, expansionId: e.id, amount: upfront, note: e.label + '首款三成' });
  kitchenFeed(e.label + '开工了，' + e.days + ' 天后完工。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (err) {}
  return e;
}
function kitchenAdvanceExpansions(st, day) {
  st.expansions.forEach(function (e) {
    if (!e) return;
    if (e.state === '待审批') kitchenSyncExpansionApproval(e);
    if (e.state !== '施工中') return;
    var remain = e.cost - (e.paid || 0);
    var daysLeft = Math.max(1, e.days - (e.daysDone || 0));
    var due = Math.min(remain, Math.ceil(remain / daysLeft));
    if (due > 0) {
      if (!kitchenSpend(due, '中央厨房扩产款·' + e.label, e.kitchenId)) return; // 钱断了当天停工，工期顺延
      e.paid = (e.paid || 0) + due;
      kitchenLedger(st, { kind: '扩产款', kitchenId: e.kitchenId, expansionId: e.id, amount: due, note: '扩产进度 ' + (e.daysDone + 1) + '/' + e.days, day: day });
    }
    e.daysDone = (e.daysDone || 0) + 1;
    if (e.daysDone >= e.days) {
      var k = kitchenById(e.kitchenId);
      e.state = '已完工'; e.doneDay = day;
      if (k) {
        k.capacityPerDay = (k.capacityPerDay || 0) + e.capacityDelta;
        if (e.areaDelta) k.area = (k.area || 0) + e.areaDelta;
        if (e.rentDeltaMonthly) k.rentMonthly = (k.rentMonthly || 0) + e.rentDeltaMonthly;
        kitchenFeed(e.label + '完工了，' + k.name + '一天能出 ' + kitchenEffectiveCapacity(k) + ' 份了。');
      }
    }
  });
}

/* ================= v2.28 送货排班：分线路 / 分时段 / 迟到损耗 =================
 * 在供门店按方位和远近分线路，一趟串几家、几点出发由排法决定：赶早的
 * 排法车次多运费贵但到店早，省钱的排法拼车串线运费低但排在后面的店
 * 到得晚。迟到与在路太久都会抬高损耗，晚过午市开卖还缺货——日结时
 * 损耗钱与运费一起走现金账，迟到严重的店口碑受损。 */
function kitchenScheduleStrategy() { return kitchenState().schedule.strategy; }
function kitchenSetScheduleStrategy(strategy) {
  if (!KITCHEN_PARAMS.scheduleStrategies[strategy]) return false;
  var st = kitchenState();
  st.schedule.strategy = strategy;
  kitchenFeed(strategy === '时效优先' ? '送货改成赶早了：车次加多、远店先送，运费贵一些，货到得早。'
    : strategy === '成本优先' ? '送货改成省钱拼车了：一趟串好几家店，运费省下来，排在后面的店到得晚些。'
    : '送货照常排：不赶早也不拼车。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'schedule', strategy: strategy }); } catch (e) {}
  return true;
}
/* 一份半成品值多少钱（损耗计价）：原料行情价折算，读不到价时按加工费 + 冷链分摊。 */
function kitchenPortionValue() {
  var st = kitchenState();
  var sum = 0, n = 0;
  st.semis.forEach(function (semi) {
    var v = kitchenBatchUnitPrice({ kind: 'PROC', sku: semi.id }, kitchenDay());
    if (v > 0) { sum += v; n++; }
  });
  if (n > 0) return sum / n;
  return KITCHEN_PARAMS.processFeePerPortion + KITCHEN_PARAMS.coldSharePerPortion;
}
function kitchenLossRate(lateMin, transitMin) {
  var rate = KITCHEN_PARAMS.semiLossRate;
  if (lateMin > 0) rate += Math.min(KITCHEN_PARAMS.lateLossCap, lateMin / 10 * KITCHEN_PARAMS.lateLossPer10Min);
  if (transitMin > KITCHEN_PARAMS.transitFreeMin) rate += (transitMin - KITCHEN_PARAMS.transitFreeMin) / 60 * KITCHEN_PARAMS.transitLossPerHour;
  /* v2.46 温控设备降损耗：没投入（0 档）倍率恒 1，排班损耗与旧版一字不差 */
  try {
    var lvl = kitchenV246Ensure(kitchenState()).cold.level || 0;
    var cut = (KITCHEN_PARAMS.v246.coldEquip[lvl] || {}).lossCut || 0;
    if (cut > 0) rate *= (1 - cut);
  } catch (e) {}
  return Math.round(rate * 10000) / 10000;
}
function kitchenDeliveryPlan(kitchenId, strategy) {
  var k = kitchenById(kitchenId);
  if (!k) return null;
  strategy = KITCHEN_PARAMS.scheduleStrategies[strategy] ? strategy : kitchenScheduleStrategy();
  var cfg = KITCHEN_PARAMS.scheduleStrategies[strategy];
  var covered = k.state === '投产' ? kitchenCoveredStores(k) : [];
  /* 分线路：先按方位（东南西北）归堆，堆里按远近排，再按一趟几家 / 一车几份切分 */
  covered.forEach(function (x) {
    var c = kitchenStoreCoord(x.store);
    x.bearing = c ? Math.atan2(c.lng - k.lng, c.lat - k.lat) : 0;
    x.quadrant = Math.floor(((x.bearing + Math.PI) / (Math.PI / 2)) % 4);
  });
  covered.sort(function (a, b) { return (a.quadrant - b.quadrant) || (a.distKm - b.distKm); });
  var groups = [];
  var cur = [], curLoad = 0;
  covered.forEach(function (x) {
    if (cur.length && (cur.length >= cfg.maxStops || curLoad + x.demand > KITCHEN_PARAMS.truckCapacityPortions)) {
      groups.push(cur); cur = []; curLoad = 0;
    }
    cur.push(x); curLoad += x.demand;
  });
  if (cur.length) groups.push(cur);
  var mode = kitchenFleetMode(k);
  var portionValue = kitchenPortionValue();
  var routes = groups.map(function (group, gi) {
    /* 赶早的排法远店先送，省钱/照常顺路串（近的先卸） */
    var stops = group.slice().sort(function (a, b) {
      return strategy === '时效优先' ? b.distKm - a.distKm : a.distKm - b.distKm;
    });
    var clock = cfg.departMin, prev = null, routeKm = 0;
    var stopRows = stops.map(function (x, si) {
      var legKm;
      if (si === 0) legKm = x.distKm;
      else {
        var c1 = kitchenStoreCoord(prev.store), c2 = kitchenStoreCoord(x.store);
        legKm = (c1 && c2) ? kitchenDistKm(c1.lat, c1.lng, c2.lat, c2.lng) : Math.abs(x.distKm - prev.distKm) + 3;
      }
      routeKm += legKm;
      clock += legKm / cfg.speedKmh * 60;
      var arriveMin = Math.round(clock);
      var lateMin = Math.max(0, arriveMin - KITCHEN_PARAMS.deliveryDueMin);
      var transitMin = arriveMin - cfg.departMin;
      var lossRate = kitchenLossRate(lateMin, transitMin);
      var wastePortions = Math.round(x.demand * lossRate);
      var stockoutPortions = arriveMin > KITCHEN_PARAMS.deliveryStockoutMin
        ? Math.round(x.demand * Math.min(0.25, (arriveMin - KITCHEN_PARAMS.deliveryStockoutMin) / 480)) : 0;
      clock += cfg.unloadMin;
      prev = x;
      return {
        storeId: x.store.id, storeName: x.store.name || ('店 ' + x.store.id),
        distKm: x.distKm, demand: x.demand, arriveMin: arriveMin, lateMin: lateMin,
        transitMin: transitMin, lossRate: lossRate, wastePortions: wastePortions,
        wasteCost: Math.round(wastePortions * portionValue), stockoutPortions: stockoutPortions,
      };
    });
    routeKm += stops.length ? stops[stops.length - 1].distKm : 0; // 回厂
    var routeDemand = stopRows.reduce(function (n, s) { return n + s.demand; }, 0);
    var cost = mode === '自营'
      ? Math.round(routeKm * KITCHEN_PARAMS.selfVarPerKm * cfg.costMult)
      : Math.round(routeDemand * KITCHEN_PARAMS.portionKg * KITCHEN_PARAMS.thirdPerKg * cfg.costMult);
    return {
      routeNo: gi + 1, name: '第 ' + (gi + 1) + ' 线', departMin: cfg.departMin,
      stops: stopRows, demand: routeDemand, routeKm: Math.round(routeKm * 10) / 10, cost: cost,
      wastePortions: stopRows.reduce(function (n, s) { return n + s.wastePortions; }, 0),
      wasteCost: stopRows.reduce(function (n, s) { return n + s.wasteCost; }, 0),
      stockoutPortions: stopRows.reduce(function (n, s) { return n + s.stockoutPortions; }, 0),
      lateStores: stopRows.filter(function (s) { return s.lateMin > 0; }).length,
    };
  });
  var totals = {
    trips: routes.length,
    freight: routes.reduce(function (n, r) { return n + r.cost; }, 0),
    wastePortions: routes.reduce(function (n, r) { return n + r.wastePortions; }, 0),
    wasteCost: routes.reduce(function (n, r) { return n + r.wasteCost; }, 0),
    stockoutPortions: routes.reduce(function (n, r) { return n + r.stockoutPortions; }, 0),
    lateStores: routes.reduce(function (n, r) { return n + r.lateStores; }, 0),
    demand: routes.reduce(function (n, r) { return n + r.demand; }, 0),
  };
  totals.totalCost = totals.freight + totals.wasteCost;
  return { kitchenId: k.id, strategy: strategy, mode: mode, routes: routes, totals: totals };
}
function kitchenFmtMin(min) {
  var h = Math.floor(min / 60), m = Math.round(min % 60);
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}

/* ================= 写操作（GAME.mut.kitchen.*） ================= */
/* 立项：选园区 → 建厨房实体（状态 立项）+ 走现行审批（newAppr 在场时）。
 * 审批宿主不在场时内部记 approvalStatus='已批准' 兜底（沙箱自检路径），
 * 真实宿主里一律以 APPR 状态为准（kitchenSyncApproval 同步）。 */
function kitchenProposeSite(parkId, opts) {
  opts = opts || {};
  var st = kitchenState();
  var park = kitchenParkById(parkId);
  if (!park) return null;
  var day = kitchenDay();
  var area = Math.min(park.maxArea, Math.max(500, Math.round(opts.area || park.area)));
  var rentMonthly = Math.round(park.rentPerM2 * area);
  var budget = kitchenClamp(Math.round(area * KITCHEN_PARAMS.buildCostPerM2), KITCHEN_PARAMS.buildBudgetLo, KITCHEN_PARAMS.buildBudgetHi);
  var buildDays = kitchenClamp(KITCHEN_PARAMS.buildDaysBase + Math.max(0, Math.round((area - 3000) / 100)) * KITCHEN_PARAMS.buildDaysPer100M2, KITCHEN_PARAMS.buildDaysBase, KITCHEN_PARAMS.buildDaysHi);
  st.seq++;
  var k = {
    id: 'kitchen' + st.seq,
    name: '行无疆中央厨房·' + park.city + (park.id === 'panyu' ? '番禺' : park.id === 'shunde' ? '顺德' : '麻涌') + '厂',
    city: park.city, park: park.name, parkId: park.id,
    rentMonthly: rentMonthly, area: area,
    capacityPerDay: KITCHEN_PARAMS.baseCapacityPerDay,
    shifts: 1, radiusKm: kitchenRadiusKm(null),
    lat: park.lat, lng: park.lng,
    state: '立项', projectId: null, approvalId: null, approvalStatus: '待审批',
    proposeDay: day, buildStartDay: 0, buildEndDay: 0, buildDaysDone: 0, buildDays: buildDays,
    buildBudget: budget, buildPaid: 0, openDay: 0, lastRentDay: 0,
    fleetMode: null, franchiseReservePct: 0,
  };
  /* 审批：宿主 newAppr 在场走真审批（金额 ≥¥50 万自动多级，§3.2） */
  var appr = null;
  try {
    if (typeof seedAppr === 'function') seedAppr(); // APPR 懒种子（宿主 boot 同款），未种子时为 null
    if (typeof newAppr === 'function' && typeof APPR !== 'undefined' && Array.isArray(APPR)) {
      var applicant = '供应链中心';
      try { if (typeof DEPTS !== 'undefined' && DEPTS) { var sd = DEPTS.filter(function (d) { return d.id === 'scm'; })[0]; if (sd && typeof leadName === 'function') applicant = leadName(sd); } } catch (e) {}
      appr = newAppr(KITCHEN_PARAMS.approvalType, KITCHEN_PARAMS.approvalDept, applicant, budget + rentMonthly * (KITCHEN_PARAMS.depositMonths + KITCHEN_PARAMS.advanceMonths),
        k.name + '建设立项', '选址 ' + park.name + '，租用 ' + area + '㎡，月租 ' + kitchenMoney(rentMonthly) + '，建设预算 ' + kitchenMoney(budget) + '，工期约 ' + buildDays + ' 天。');
    }
  } catch (e) { appr = null; }
  if (appr && appr.id != null) { k.approvalId = appr.id; k.approvalStatus = appr.status || '待审批'; }
  else k.approvalStatus = '已批准'; // 审批宿主不在场（沙箱）：内部放行，真实宿主不走此路
  st.kitchens.unshift(k);
  kitchenLedger(st, { kind: '立项', kitchenId: k.id, amount: 0, note: park.name + ' · 预算 ' + budget });
  kitchenFeed(k.name + '立项了，选址在' + park.name + '，等审批通过就签约动工。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'propose', kitchen: k }); } catch (e) {}
  return k;
}
/* 审批状态同步：APPR 里被驳回 → 立项作废；已批准 → approvalStatus 落定。 */
function kitchenSyncApproval(k) {
  if (!k || k.approvalId == null) return k;
  try {
    if (typeof APPR === 'undefined' || !Array.isArray(APPR)) return k;
    var a = null;
    APPR.forEach(function (x) { if (x && x.id === k.approvalId) a = x; });
    if (!a) return k;
    if (a.status === '已驳回' && k.state === '立项') { k.state = '已驳回'; k.approvalStatus = '已驳回'; kitchenFeed(k.name + '的立项没批下来，先放一放。'); }
    else if ((a.status === '已批准' || a.status === '已执行' || a.status === '已付款') && k.approvalStatus !== '已批准') k.approvalStatus = '已批准';
    else if (a.status) k.approvalStatus = a.status;
  } catch (e) {}
  return k;
}
/* 开工建设：审批通过才可调；签约日押三付一一次走账，建「中央厨房建设」
 * 项目记录（GAME.state.projects.list 在场时挂真项目行，任务模板五段），
 * 建设款由日推进按工期摊付，进度到 100% 投产。 */
function kitchenStartBuild(kitchenId) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k || k.state !== '立项') return null;
  kitchenSyncApproval(k);
  if (k.approvalStatus !== '已批准') return null;
  var day = kitchenDay();
  var deposit = k.rentMonthly * (KITCHEN_PARAMS.depositMonths + KITCHEN_PARAMS.advanceMonths);
  if (!kitchenSpend(deposit, '中央厨房签约款（押三付一）·' + k.name, k.id)) {
    kitchenFeed(k.name + '签约款没凑齐，厂房先签不下来。');
    return null;
  }
  kitchenLedger(st, { kind: '签约款', kitchenId: k.id, amount: deposit, note: '押三付一 · 月租 ' + k.rentMonthly });
  k.state = '建设中';
  k.buildStartDay = day; k.buildEndDay = day + k.buildDays; k.buildDaysDone = 0; k.buildPaid = 0;
  /* 项目记录：宿主 proj 域在场时挂一行（结构同 XPROJ2 元素），不在场只记 id */
  try {
    var plist = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.projects) ? GAME.state.projects.list : null;
    if (!Array.isArray(plist) && typeof seedProj === 'function') { try { seedProj(); } catch (e) {} plist = (GAME && GAME.state && GAME.state.projects) ? GAME.state.projects.list : null; }
    if (Array.isArray(plist)) {
      var tasks = KITCHEN_BUILD_TASKS.map(function (nm, i) {
        var seg = Math.max(3, Math.round(k.buildDays / KITCHEN_BUILD_TASKS.length));
        return { name: nm, dept: i === 3 ? '质量安全中心' : KITCHEN_PARAMS.approvalDept, owner: '', start: day + i * seg, end: day + Math.min(k.buildDays, (i + 1) * seg), pr: 0 };
      });
      var pid = 'kitchen-proj-' + k.id;
      plist.unshift({ id: pid, name: k.name + '建设', type: '中央厨房建设', dept: KITCHEN_PARAMS.approvalDept, pm: '', members: [], budget: k.buildBudget, start: day, due: k.buildEndDay, status: '进行中', tasks: tasks, expenses: [], changes: [], summary: '' });
      k.projectId = pid;
    }
  } catch (e) {}
  kitchenFeed(k.name + '签约动工了，' + k.buildDays + ' 天后出第一批货。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'build', kitchen: k }); } catch (e) {}
  return k;
}
/* 车队模式：自营 / 第三方 / 混合，可按厨房分别选（kitchenId 省略 = 全网默认）。
 * 切自营且尚无车时按 defaultVehicles 购车走账，钱不够则不切换。 */
/* v2.66 大事拦截扩围、v2.67 或有承诺（年框承诺估算金额）：
 * 买冷藏车、大额采购与承诺敞口满 ¥500,000 是大额投资；退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次整笔拦下、零副作用，
 * 返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再办才放行。没退居二线、没到那条线、
 * 判定口未拼入，一律照旧。 */
function _kitchenFounderGate(kind, amountYuan, opts, what) {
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
function kitchenSetFleetMode(mode, kitchenId, opts) {
  if (['自营', '第三方', '混合'].indexOf(mode) < 0) return false;
  var st = kitchenState();
  var k = kitchenId ? kitchenById(kitchenId) : null;
  if (kitchenId && !k) return false;
  if (mode === '自营' && !st.fleet.vehicles.length) {
    var cost = KITCHEN_PARAMS.vehiclePrice * KITCHEN_PARAMS.defaultVehicles;
    var _fgFleet = _kitchenFounderGate('invest', cost, opts, '买这批冷藏车');
    if (_fgFleet) return _fgFleet;
    if (!kitchenSpend(cost, '购置冷藏车 ' + KITCHEN_PARAMS.defaultVehicles + ' 辆（中央厨房自营车队）', k ? k.id : 'fleet')) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return false; }
    for (var i = 0; i < KITCHEN_PARAMS.defaultVehicles; i++) {
      st.seq++;
      st.fleet.vehicles.push({ id: 'truck' + st.seq, boughtDay: kitchenDay(), price: KITCHEN_PARAMS.vehiclePrice });
    }
    kitchenLedger(st, { kind: '购车款', kitchenId: k ? k.id : '', amount: cost, note: '冷藏车 ' + KITCHEN_PARAMS.defaultVehicles + ' 辆' });
  }
  if (k) { k.fleetMode = mode; k.radiusKm = kitchenRadiusKm(k); }
  else { st.fleet.mode = mode; st.kitchens.forEach(function (x) { if (!x.fleetMode) x.radiusKm = kitchenRadiusKm(x); }); }
  kitchenFeed(mode === '自营' ? '冷链改成自家车队跑了，车和司机都归厂里管。' : mode === '第三方' ? '冷链交给外面的冷链公司跑，按重量结账。' : '冷链改成自家车和外面车一起跑，哪边顺手用哪边。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'fleet', mode: mode, kitchenId: kitchenId || null }); } catch (e) {}
  return true;
}
/* 加班次（运营动作，不走审批，§3.3）：1→2→3 班，产能 ×1.8 / ×2.4。 */
function kitchenExpandShift(kitchenId) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k || k.state !== '投产' || (k.shifts || 1) >= 3) return null;
  if (!kitchenSpend(KITCHEN_PARAMS.shiftSetupCost, '中央厨房加班次排班与设备调整·' + k.name, k.id)) return null;
  k.shifts = (k.shifts || 1) + 1;
  kitchenLedger(st, { kind: '加班次', kitchenId: k.id, amount: KITCHEN_PARAMS.shiftSetupCost, note: '班次 → ' + k.shifts + ' 班' });
  kitchenFeed(k.name + '加到 ' + k.shifts + ' 班了，一天能出 ' + kitchenEffectiveCapacity(k) + ' 份。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return k;
}
/* 加盟预留（§8.4 只留口）：设预留占比 0–30%，不展开任何加盟规则。 */
function kitchenReserveFranchise(kitchenId, pct) {
  var k = kitchenById(kitchenId);
  if (!k) return null;
  k.franchiseReservePct = kitchenClamp(+pct || 0, 0, KITCHEN_PARAMS.franchiseReserveCap);
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return k;
}

/* ================= 日推进（订阅 GAME 'time'，按 _day 幂等、快进按天循环） ================= */
function kitchenDayTick(day) {
  var st = kitchenState();
  if (typeof day !== 'number') day = kitchenDay();
  if (st._day < 0) st._day = day;
  if (day <= st._day) return st;
  var cursor = st._day;
  var guard = 0;
  while (cursor < day && guard < 400) { cursor++; guard++; kitchenAdvanceOneDay(st, cursor); }
  st._day = day;
  return st;
}
function kitchenAdvanceOneDay(st, day) {
  /* 1) 建设推进：建设款按工期摊付（付不出则当天停工顺延），到期投产 */
  st.kitchens.forEach(function (k) {
    if (!k) return;
    if (k.state === '立项') kitchenSyncApproval(k);
    if (k.state !== '建设中') return;
    var remain = k.buildBudget - (k.buildPaid || 0);
    var daysLeft = Math.max(1, k.buildDays - (k.buildDaysDone || 0));
    var due = Math.min(remain, Math.ceil(remain / daysLeft));
    if (due > 0) {
      if (!kitchenSpend(due, '中央厨房建设款·' + k.name, k.id)) return; // 钱断了当天停工，工期顺延
      k.buildPaid = (k.buildPaid || 0) + due;
      kitchenLedger(st, { kind: '建设款', kitchenId: k.id, amount: due, note: '建设进度 ' + (k.buildDaysDone + 1) + '/' + k.buildDays, day: day });
    }
    k.buildDaysDone = (k.buildDaysDone || 0) + 1;
    /* 项目任务进度同步（宿主项目行在场时） */
    try {
      var plist = (GAME && GAME.state && GAME.state.projects) ? GAME.state.projects.list : null;
      if (Array.isArray(plist) && k.projectId) plist.forEach(function (p) {
        if (p && p.id === k.projectId && Array.isArray(p.tasks)) p.tasks.forEach(function (t) { t.pr = day >= t.end ? 100 : day >= t.start ? Math.round((day - t.start) / Math.max(1, t.end - t.start) * 100) : 0; });
      });
    } catch (e) {}
    if (k.buildDaysDone >= k.buildDays) {
      k.state = '投产'; k.openDay = day; k.lastRentDay = day;
      try {
        var pl2 = (GAME && GAME.state && GAME.state.projects) ? GAME.state.projects.list : null;
        if (Array.isArray(pl2) && k.projectId) pl2.forEach(function (p) { if (p && p.id === k.projectId) { p.status = '已验收'; p.tasks.forEach(function (t) { t.pr = 100; }); } });
      } catch (e) {}
      kitchenFeed(k.name + '投产了，第一批净菜和调理包今天就能往店里送。');
    }
  });
  /* 2) 月租：投产后每 30 天一付，年递增 3% 按整年折算 */
  st.kitchens.forEach(function (k) {
    if (!k || k.state !== '投产') return;
    if (day - (k.lastRentDay || k.openDay || day) < 30) return;
    var years = Math.floor((day - (k.openDay || day)) / 365);
    var rent = Math.round(k.rentMonthly * Math.pow(1 + KITCHEN_PARAMS.rentEscalation, years));
    if (kitchenSpend(rent, '中央厨房月租·' + k.name, k.id)) {
      k.lastRentDay = day;
      kitchenLedger(st, { kind: '月租', kitchenId: k.id, amount: rent, note: '月租（第 ' + Math.round((day - (k.openDay || day)) / 30) + ' 期）', day: day });
    }
  });
  /* 2b) v2.28 扩产施工推进（审批同步 + 摊付 + 完工产能落地） */
  kitchenAdvanceExpansions(st, day);
  /* 2c) v2.30 供应商合作日结：到货 / 应付 / 独家到期 / 锁价结算 / 断供 */
  kitchenSupplyAdvance(st, day);
  /* 3) 配送排班 + 趟次与损耗日结 + 产能对账日记录（v2.28 排班结算）
   * 运费与迟到损耗钱同一笔走现金账、同一行台账（freight / wasteCost 分列），
   * 现金差与台账额恒等；产出封顶产能，超订部分记缺货，损耗进 usage.waste。 */
  st.routes = st.routes.filter(function (r) { return r && r.nextDay >= day - 1; });
  st.kitchens.forEach(function (k) {
    if (!k || k.state !== '投产') return;
    var plan = kitchenDeliveryPlan(k.id);
    var capPlan = kitchenCapacityPlan(k.id);
    var demand = plan.totals.demand;
    var cap = kitchenEffectiveCapacity(k);
    var output = Math.min(demand, cap);
    var fillRate = demand > 0 ? output / demand : 1; // 超订时各店按比例少送
    var waste = Math.min(output, Math.round(plan.totals.wastePortions * fillRate));
    var wasteCost = Math.round(plan.totals.wasteCost * fillRate);
    var stockout = Math.round(plan.totals.stockoutPortions * fillRate) + Math.max(0, demand - cap);
    var freight = plan.totals.freight;
    var dayCost = freight + wasteCost;
    plan.routes.forEach(function (r) {
      r.stops.forEach(function (s) {
        st.routes.push({
          kitchenId: k.id, storeId: s.storeId, routeNo: r.routeNo, strategy: plan.strategy,
          freqPerWeek: 7 * KITCHEN_PARAMS.tripsPerStorePerDay, lastDay: day, nextDay: day + 1,
          costPerTrip: r.cost, departMin: r.departMin, arriveMin: s.arriveMin, lateMin: s.lateMin,
          lossRate: s.lossRate, wastePortions: s.wastePortions, stockoutPortions: s.stockoutPortions,
        });
        /* 迟到严重伤口碑：顾客侧在场走口碑冲击，门店评分同步小降（下限 2.5） */
        if (s.lateMin >= 45 || s.stockoutPortions > 0) {
          try {
            if (typeof CUST !== 'undefined' && typeof CUST_READY !== 'undefined' && CUST_READY && typeof CUST.addImpulse === 'function') {
              CUST.addImpulse(s.storeId, null, s.stockoutPortions > 0 ? -2 : -1, null, 'lateDelivery');
            }
          } catch (e) {}
          var storeObj = kitchenStoreById(s.storeId);
          if (storeObj && typeof storeObj.rating === 'number' && s.lateMin >= 45) {
            storeObj.rating = Math.max(2.5, Math.round((storeObj.rating - 0.1) * 10) / 10);
          }
        }
      });
    });
    st.usage.push({ day: day, kitchenId: k.id, demand: demand, output: output, waste: waste, capacity: cap, stockout: stockout, strategy: plan.strategy });
    /* v2.5 最小批次台账（§2.3①）：当日有配送即按 SKU 生成 PROC（量按实际产出），
     * 原料从在库 LOT 先进先出扣减；当日无配送不生成。 */
    var _covered = kitchenCoveredStores(k).map(function (x) { return x.store; });
    kitchenRecordBatches(st, k, day, _covered, output);
    if (dayCost > 0) {
      var paid = kitchenSpend(dayCost, '中央厨房冷链配送·' + k.name + ' ' + kitchenFmtDate(day) + ' ' + plan.totals.trips + ' 趟（运费 ' + freight + ' + 损耗 ' + wasteCost + '）', k.id);
      kitchenLedger(st, {
        kind: '趟次成本', kitchenId: k.id, amount: dayCost, freight: freight, wasteCost: wasteCost,
        wastePortions: waste, stockoutPortions: stockout, lateStores: plan.totals.lateStores,
        trips: plan.totals.trips, mode: plan.mode, strategy: plan.strategy, paid: paid,
        note: '送 ' + _covered.length + ' 家店 · 运费 ' + freight + ' · 损耗 ' + waste + ' 份 ' + wasteCost + ' 元' +
          (plan.totals.lateStores ? ' · ' + plan.totals.lateStores + ' 家店迟到' : '') +
          (stockout ? ' · 缺货 ' + stockout + ' 份' : ''),
        day: day,
      });
    }
    if (plan.totals.lateStores > 0) {
      var worst = null;
      plan.routes.forEach(function (r) { r.stops.forEach(function (s) { if (!worst || s.lateMin > worst.lateMin) worst = s; }); });
      if (worst && worst.lateMin >= 60) {
        st.incidents.push({ id: 'ki' + (++st.seq), day: day, kind: '送货迟到', kitchenId: k.id, storeId: worst.storeId, state: '已记录', note: worst.storeName + '的货 ' + kitchenFmtMin(worst.arriveMin) + ' 才到，迟到 ' + worst.lateMin + ' 分钟，损耗 ' + worst.wastePortions + ' 份' });
        if (st.incidents.length > KITCHEN_PARAMS.incidentCap) st.incidents.splice(0, st.incidents.length - KITCHEN_PARAMS.incidentCap);
        kitchenFeed(worst.storeName + '的货今天迟到了 ' + worst.lateMin + ' 分钟，店里备午市手忙脚乱，损耗也上去了。');
      }
    }
    /* v2.28 产能预警：负荷或产线卡点到线、或照走势两周内排满，提前报一次
     * （同级 7 天内不重复喊，升级立刻报），点名卡在哪条产线。 */
    if (capPlan && capPlan.level !== 'ok') {
      var rank = { watch: 1, warn: 2, crit: 3 };
      var lastDay = k._capWarnDay || -999, lastRank = rank[k._capWarnLevel] || 0;
      if (day - lastDay >= 7 || (rank[capPlan.level] || 0) > lastRank) {
        k._capWarnDay = day; k._capWarnLevel = capPlan.level;
        st.incidents.push({
          id: 'ki' + (++st.seq), day: day, kind: '产能预警', kitchenId: k.id, state: '已记录',
          level: capPlan.level, bottleneck: capPlan.bottleneck ? capPlan.bottleneck.kind : '',
          note: capPlan.warnText,
        });
        if (st.incidents.length > KITCHEN_PARAMS.incidentCap) st.incidents.splice(0, st.incidents.length - KITCHEN_PARAMS.incidentCap);
        kitchenFeed(capPlan.warnText);
      }
    }
    if (cap > 0 && demand >= cap) {
      st.incidents.push({ id: 'ki' + (++st.seq), day: day, kind: '产能不足', kitchenId: k.id, state: '已记录', note: '当日订单 ' + demand + ' 份，超过能出的 ' + cap + ' 份，缺货 ' + Math.max(0, demand - cap) + ' 份' });
      if (st.incidents.length > KITCHEN_PARAMS.incidentCap) st.incidents.splice(0, st.incidents.length - KITCHEN_PARAMS.incidentCap);
    }
  });
  /* usage 滚动保留 */
  var cut = day - KITCHEN_PARAMS.usageKeepDays;
  if (st.usage.some(function (u) { return u.day <= cut; })) st.usage = st.usage.filter(function (u) { return u.day > cut; });
  /* v2.5：重贴封存菜品标记（dishes 每日重算限量会覆盖当日标记，封存菜须持续停售到解封/销毁） */
  kitchenReapplySealedDishes(st);
  /* v2.46：排产自制补缺 / 温控记录与超温损耗 / 分级重评审核（同日幂等，
   * 集成组在日界再调 kitchenV246Tick 也不会重复扣钱） */
  kitchenV246Tick(st, day);
  /* v2.48：审核整改验收 / 星级预警与掉星 / 出品登记与追溯维护（同日幂等） */
  qualityV248Tick(day);
}

/* ================= v2.30 供应商合作：账期 / 独家 / 锁价 / 断供应急 =================
 * 四件事都走真账：下单按账期挂应付（现款当场付），到期日推进自动付款、
 * 逾期罚息；独家先交保证金换折扣，解约退 / 没收；锁价预付两成保证金，
 * 到期按当日市价差额结算；断供时备选供应商溢价应急采购，现款到货。
 * 单价口径：当日市价（dishInvUnitPrice）× 供应商价格指数 × 账期系数
 * ×（独家折扣）。异常账期 / 独家安排 / 大额锁价进舞弊监控视野
 * （kitchenFraudFlags），可立案进审计督办（XTASK）。 */
function kitchenSupplierById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.suppliers.length; i++) if (st.suppliers[i] && st.suppliers[i].id === id) return st.suppliers[i];
  return null;
}
function kitchenSupplierByCat(cat) {
  var st = kitchenState();
  for (var i = 0; i < st.suppliers.length; i++) if (st.suppliers[i] && st.suppliers[i].cat === cat) return st.suppliers[i];
  return null;
}
function kitchenSupplySpot(inv, day) {
  try { if (typeof dishInvUnitPrice === 'function') { var p = dishInvUnitPrice(inv, day == null ? kitchenDay() : day); if (p > 0) return p; } } catch (e) {}
  return KITCHEN_PARAMS.supply.spotFallback[inv] || 0;
}
function kitchenTermsMult(termsDays) {
  return 1 + ((+termsDays || 0) - KITCHEN_PARAMS.supply.baseTermsDays) * KITCHEN_PARAMS.supply.termsPricePerDay;
}
function kitchenExclusiveDeal(supId) {
  var st = kitchenState();
  for (var i = 0; i < st.deals.length; i++) {
    var d = st.deals[i];
    if (d && d.kind === 'exclusive' && d.state === '生效' && (!supId || d.supId === supId)) return d;
  }
  return null;
}
function kitchenActiveOutage(supId) {
  var st = kitchenState();
  var day = kitchenDay();
  for (var i = 0; i < st.supply.outages.length; i++) {
    var o = st.supply.outages[i];
    if (o && o.state === '断供中' && o.endDay >= day && (!supId || o.supId === supId)) return o;
  }
  return null;
}
/* v2.40 生效中的年框（kind:'framework'，与独家 / 锁价同住 deals） */
function kitchenFrameworkDeal(supId) {
  var st = kitchenState();
  for (var i = 0; i < st.deals.length; i++) {
    var d = st.deals[i];
    if (d && d.kind === 'framework' && d.state === '生效' && (!supId || d.supId === supId)) return d;
  }
  return null;
}
/* v2.40 战略合作价格优待随关系演算：层级定上限，关系越铁给得越足；
 * 关系跌到 50 以下只剩四成（再跌就降级，见日推进）。无合作恒 0。 */
function kitchenPartnerDisc(sup) {
  if (!sup || !(sup.partnerLevel > 0)) return 0;
  var base = KITCHEN_PARAMS.supply.partner.discBase[sup.partnerLevel] || 0;
  var relFactor = kitchenClamp(((sup.rel || 0) - 50) / 50, 0.4, 1);
  return Math.round(base * relFactor * 10000) / 10000;
}
/* sup.termsDays 是眼下实际给的账期（等级增减已算在里面）；
 * 打底数 sup.termsBaseDays 预先扣掉等级加成（开局 A 级打底
 * 31 天 + 7 = 38 天），等级一变实际账期按打底数 + 新等级
 * 增减重算（v2.47 绝对待遇），开局实际账期不变。 */
function kitchenGradeTermsDays(sup) {
  if (!sup) return 0;
  return sup.termsDays || 0; // 现款现货为 0，等级不改
}
function kitchenApplyGradeTerms(sup) {
  if (!sup || sup.termsDays === 0) return;
  var base = (typeof sup.termsBaseDays === 'number') ? sup.termsBaseDays : sup.termsDays;
  sup.termsDays = Math.max(1, base + kitchenGradeTermsOffset(sup));
}
/* v2.40 合作账期优待：下单实际账期 = 等级账期 + 合作加天（加天不涨价） */
function kitchenEffectiveTerms(sup) {
  if (!sup) return 0;
  if (sup.termsDays === 0) return 0; // 现款现货是谈好的，不被合作改掉
  return Math.max(1, kitchenGradeTermsDays(sup) + (KITCHEN_PARAMS.supply.partner.termsBonus[sup.partnerLevel || 0] || 0));
}
/* 到货天数：打底天数 sup.leadBaseDays（开局 A 级 3 天、B 级
 * 2 天，扣掉等级加成后都是 2 天）+ 当前等级增减；独家/深度
 * 合作优先排产，打底压到 1 天再算等级。 */
function kitchenLeadDays(sup) {
  var P = KITCHEN_PARAMS.supply;
  if (!sup) return P.leadDays;
  var base = (typeof sup.leadBaseDays === 'number' && sup.leadBaseDays > 0) ? sup.leadBaseDays : P.leadDays;
  if (kitchenExclusiveDeal(sup.id) || sup.partnerLevel >= 2) base = Math.min(base, P.leadDaysExclusive);
  return kitchenClamp(base + kitchenGradeLeadOffset(sup), 1, 5);
}
/* 到手单价：市价 × 价格指数 × 账期系数，独家 / 年框量价 / 合作优待依次打折。
 * 无年框无合作时与 v2.30 一字不差（默认开局零变化）。 */
function kitchenSupplyUnitPrice(sup, day) {
  if (!sup) return 0;
  var deal = kitchenExclusiveDeal(sup.id);
  var disc = deal ? (1 - deal.disc) : 1;
  var fw = kitchenFrameworkDeal(sup.id);
  if (fw) disc *= (1 - fw.disc);
  disc *= (1 - kitchenPartnerDisc(sup));
  /* 到手价按实际给的账期算（等级账期，合作加天不涨价）：开局
   * 各家等级账期都是 38 天，价格与 v2.46 分毫不差。 */
  return Math.round(kitchenSupplySpot(sup.inv, day) * (sup.priceIdx || 1) * kitchenTermsMult(kitchenGradeTermsDays(sup)) * disc * 100) / 100;
}
function kitchenRelWord(rel) { return rel >= 80 ? '关系很铁' : rel >= 60 ? '关系还行' : rel >= 40 ? '有点僵' : '快翻脸了'; }
function kitchenSupplyBump() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
}
/* 账期谈判：想延到多少天由玩家提，谈的是实际给的账期（等级
 * 增减算在里面，合作加天另算）。对方能接受的上限随关系走
 * （上限 = 30 + 关系×0.6，封顶 90）；提过头对方只肯到上限、关系受损；
 * 主动缩短账期对方高兴、关系回升。价格随账期同涨同跌（termsPricePerDay）。
 * 谈妥后打底数 = 谈妥账期 − 当前等级增减，等级再变实际账期跟着变。 */
function kitchenNegotiateTerms(supId, wantDays) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  wantDays = Math.round(+wantDays || 0);
  if (KITCHEN_PARAMS.supply.termsOptions.indexOf(wantDays) < 0) return { ok: false, reason: '账期只能谈 ' + KITCHEN_PARAMS.supply.termsOptions.join(' / ') + ' 天这几档' };
  var day = kitchenDay();
  var curTerms = kitchenGradeTermsDays(sup);
  if (wantDays === curTerms) return { ok: false, reason: sup.name + '现在就是 ' + wantDays + ' 天账期，不用再谈' };
  if (sup.lastNegoDay && day - sup.lastNegoDay < KITCHEN_PARAMS.supply.negoCooldownDays) {
    return { ok: false, reason: '刚跟' + sup.name + '谈过账期，隔 ' + KITCHEN_PARAMS.supply.negoCooldownDays + ' 天再开口，催太紧伤关系' };
  }
  var cap = Math.min(90, Math.round(30 + (sup.rel || 0) * 0.6));
  var counter = false, agreed = wantDays;
  if (wantDays > cap) { agreed = cap; counter = true; }
  if (agreed === curTerms) {
    sup.rel = kitchenClamp((sup.rel || 0) - 3, 0, 100);
    sup.lastNegoDay = day;
    kitchenFeed(sup.name + '不肯再延账期了，说现在 ' + curTerms + ' 天已经是看在老交情上。');
    kitchenSupplyBump();
    return { ok: false, counter: curTerms, reason: sup.name + '最多肯给 ' + cap + ' 天，现在已经是 ' + curTerms + ' 天，没谈成，关系还僵了一点' };
  }
  var delta = agreed - curTerms;
  sup.termsDays = agreed;
  sup.termsBaseDays = agreed === 0 ? 0 : agreed - kitchenGradeTermsOffset(sup);
  sup.lastNegoDay = day;
  if (delta < 0) sup.rel = kitchenClamp((sup.rel || 0) + Math.min(8, Math.round(-delta / 15 * 4)), 0, 100);
  else sup.rel = kitchenClamp((sup.rel || 0) - Math.min(6, Math.round(delta / 15 * 2)) - (counter ? 3 : 0), 0, 100);
  kitchenLedger(st, { kind: '账期谈判', supplierId: sup.id, amount: 0, note: sup.name + '账期 → ' + agreed + ' 天' + (counter ? '（对方只肯到这里）' : '') });
  kitchenFeed('跟' + sup.name + '谈妥了：' + (agreed === 0 ? '现款现货' : '账期 ' + agreed + ' 天') + '，' + sup.inv + '到手价 ' + kitchenMoney(kitchenSupplyUnitPrice(sup)) + '。' + (counter ? '对方说再延就得涨价了。' : ''));
  kitchenSupplyBump();
  return { ok: true, termsDays: agreed, effectiveTerms: kitchenEffectiveTerms(sup), counter: counter, unitPrice: kitchenSupplyUnitPrice(sup), rel: sup.rel };
}
/* ================= v2.53 早付折扣：谈条款 + 应付提前付清 =================
 * 条款口径：跟供应商谈下后，下单起 10 天内付清享折扣，折扣档按这家
 * 现在的等级定（A 2% / B 1.5% / C 1%），关系到 80 再加 0.5 个百分点、
 * 封顶 2.5%；关系太僵（<45）对方不谈。谈下时把档位定死记在供应商
 * 身上（sup.earlyPay），之后等级关系变了不回改，想重谈隔 14 天。
 * 提前付清口径：到期前任何一天都能亲手付清；只有谈了条款、且在下单
 * 起 10 天内付的才打折，折扣直接少付（现金只出折后额、应付整笔销账，
 * 省下的钱不另进账，不双计）。已付的不能重复付；已逾期的走到期自动
 * 扣款与罚息口径，不从这里付。现金不够整笔拒绝，什么都不动。 */
function kitchenEarlyPayTerms(sup) {
  var t = sup && sup.earlyPay;
  if (!t || typeof t !== 'object' || !(t.rate > 0)) return null;
  return { rate: Math.min(t.rate, KITCHEN_PARAMS.supply.earlyPay.rateCap),
    windowDays: (typeof t.windowDays === 'number' && t.windowDays > 0) ? t.windowDays : KITCHEN_PARAMS.supply.earlyPay.windowDays,
    sinceDay: t.sinceDay || 0 };
}
function kitchenNegotiateEarlyPay(supId) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  var P = KITCHEN_PARAMS.supply.earlyPay;
  var day = kitchenDay();
  var cur = kitchenEarlyPayTerms(sup);
  if (cur && day - cur.sinceDay < P.negoCooldownDays) {
    return { ok: false, reason: '刚跟' + sup.name + '谈过早付折扣，现在是下单起 ' + cur.windowDays + ' 天内付清便宜 ' +
      Math.round(cur.rate * 1000) / 10 + '%，隔 ' + P.negoCooldownDays + ' 天再开口重谈' };
  }
  if ((sup.rel || 0) < P.relRefuseLine) {
    return { ok: false, reason: '跟' + sup.name + '关系太僵（' + kitchenRelWord(sup.rel) + '），对方不肯谈早付折扣，先把账期缩短、付款守时些' };
  }
  var grade = (kitchenGradeRec(sup) || {}).grade || 'B';
  var rate = P.rateByGrade[grade] || P.rateByGrade.B;
  if ((sup.rel || 0) >= P.relBonusLine) rate += P.relBonus;
  rate = Math.round(Math.min(rate, P.rateCap) * 10000) / 10000;
  sup.earlyPay = { rate: rate, windowDays: P.windowDays, sinceDay: day, grade: grade };
  kitchenLedger(st, { kind: '早付折扣谈判', supplierId: sup.id, amount: 0,
    note: sup.name + '早付折扣 → 下单起 ' + P.windowDays + ' 天内付清便宜 ' + Math.round(rate * 1000) / 10 + '%' });
  kitchenFeed('跟' + sup.name + '谈妥了早付折扣：往后下单起 ' + P.windowDays + ' 天内付清货款，便宜 ' +
    Math.round(rate * 1000) / 10 + '%（他是 ' + grade + ' 级' + ((sup.rel || 0) >= P.relBonusLine ? '，关系够铁又多让了半个点' : '') + '）。账上现金宽裕时提前付，省下的都是真金白银。');
  kitchenSupplyBump();
  return { ok: true, supId: sup.id, rate: rate, windowDays: P.windowDays, grade: grade };
}
function kitchenEndEarlyPay(supId) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  if (!kitchenEarlyPayTerms(sup)) return { ok: false, reason: sup.name + '还没谈下早付折扣，不用解' };
  sup.earlyPay = null;
  kitchenLedger(st, { kind: '早付折扣谈判', supplierId: sup.id, amount: 0, note: sup.name + '早付折扣条款解了' });
  kitchenFeed('跟' + sup.name + '的早付折扣条款解了，往后货款照账期付，不再有提前付的便宜。');
  kitchenSupplyBump();
  return { ok: true, supId: sup.id };
}
/* 同一家供应商上回提前付清是哪天：信用那张卡、银行入
 * 口与这里共用一个冷却，换个入口不能隔天再提前付一
 * 笔。认应付账里已付且确实提前的那几笔，台账里记的
 * 提前付也算（应付被清掉时还有台账作证）。 */
function kitchenEarlyPayLastDay(supId, day) {
  var last = 0;
  if (!supId) return last;
  try {
    var st = kitchenState();
    (st.supply.payables || []).forEach(function (x) {
      if (!x || String(x.supId) !== String(supId)) return;
      if (x.state !== '已付') return;
      var paidDay = Math.round(+x.paidDay || 0);
      if (!(paidDay >= 1) || paidDay > day) return;
      var early = (+x.earlyDays > 0) ||
        (typeof x.dueDay === 'number' && paidDay < x.dueDay);
      if (early && paidDay > last) last = paidDay;
    });
    (st.ledger || []).forEach(function (x) {
      if (!x || x.kind !== '提前付货款') return;
      if (String(x.supplierId) !== String(supId)) return;
      var d = Math.round(+x.day || 0);
      if (d >= 1 && d <= day && d > last) last = d;
    });
  } catch (e) {}
  return last;
}
/* 一笔应付现在提前付要出多少钱：只算账不动钱，界面与银行入口共用。
 * 老应付没有下单日时，按到期日倒推这家现在的账期估下单日。 */
function kitchenEarlyPayQuote(payableId) {
  var st = kitchenState();
  var p = null;
  st.supply.payables.forEach(function (x) { if (x && x.id === payableId) p = x; });
  if (!p) return { ok: false, reason: '没找到这笔欠款' };
  var day = kitchenDay();
  var sup = p.supId ? kitchenSupplierById(p.supId) : null;
  var terms = sup ? kitchenEarlyPayTerms(sup) : null;
  var createdDay = (typeof p.createdDay === 'number') ? p.createdDay
    : p.dueDay - (sup ? Math.max(1, kitchenEffectiveTerms(sup)) : KITCHEN_PARAMS.supply.baseTermsDays);
  var ageDays = day - createdDay;
  var inWindow = !!terms && ageDays <= terms.windowDays && day < p.dueDay;
  var rate = inWindow ? terms.rate : 0;
  var discount = Math.round(p.amount * rate);
  var lastEarlyDay = kitchenEarlyPayLastDay(p.supId, day);
  var coolUntilDay = lastEarlyDay
    ? lastEarlyDay + KITCHEN_PARAMS.supply.earlyPay.coolDays : 0;
  return { ok: true, payableId: p.id, supId: p.supId, supName: p.supName, note: p.note,
    amount: p.amount, lateFee: p.lateFee || 0, state: p.state, createdDay: createdDay,
    dueDay: p.dueDay, ageDays: ageDays, hasTerms: !!terms,
    windowDays: terms ? terms.windowDays : KITCHEN_PARAMS.supply.earlyPay.windowDays,
    termsRate: terms ? terms.rate : 0, inWindow: inWindow, rate: rate,
    discount: discount, payAmount: p.amount - discount,
    lastEarlyDay: lastEarlyDay, coolUntilDay: coolUntilDay,
    canPay: p.state === '待付' && day < p.dueDay &&
      !(coolUntilDay > day) };
}
/* 提前付清一笔应付：现金真扣折后额、应付整笔销账、折扣真省不双计。
 * opts.viaBankName 只是流水里记一句钱从哪家行出去，账还是同一本。 */
function kitchenPayPayableEarly(payableId, opts) {
  opts = opts || {};
  var st = kitchenState();
  var p = null;
  st.supply.payables.forEach(function (x) { if (x && x.id === payableId) p = x; });
  if (!p) return { ok: false, reason: '没找到这笔欠款' };
  if (typeof p.amount !== 'number' || !isFinite(p.amount) || p.amount <= 0) {
    return { ok: false, reason: '这笔货款的金额对不上，先核对清楚再付' };
  }
  if (p.state === '已付') return { ok: false, reason: '这笔货款已经付清了，不能重复付' };
  var day = kitchenDay();
  if (p.state === '逾期' || day >= p.dueDay) {
    return { ok: false, reason: '这笔货款已经到期' + (p.state === '逾期' ? '逾期' : '') + '，到期自动扣款、逾期罚息照原口径走，不再走提前付' };
  }
  /* 财务三单核对：发票没到或票面金额对不上的，票齐了才提前付
   * （hq.js finPayEarlyBlock；不在场时照旧，拒绝零副作用）。 */
  if (typeof finPayEarlyBlock === 'function') {
    var _finBlock = null;
    try { _finBlock = finPayEarlyBlock(p); } catch (e) { _finBlock = null; }
    if (_finBlock) return _finBlock;
  }
  var q = kitchenEarlyPayQuote(payableId);
  if (q.coolUntilDay > day) {
    return { ok: false, reason: '上回' + kitchenFmtDate(q.lastEarlyDay) +
      '刚给' + p.supName + '提前付清过一笔，' +
      kitchenFmtDate(q.coolUntilDay) +
      '之后再提前付下一笔，现金先留着周转，钱一分没动' };
  }
  if (!kitchenSpend(q.payAmount, '提前付供应商货款 · ' + p.supName + '（' + p.note +
      (q.discount ? '，早付折扣省 ' + q.discount : '') + '）', p.supId, 'food')) {
    return { ok: false, reason: '账上现金不够提前付这笔（要 ' + kitchenMoney(q.payAmount) + '），先留着到期再付' };
  }
  var sup = p.supId ? kitchenSupplierById(p.supId) : null;
  p.state = '已付'; p.paidDay = day; p.earlyDiscount = q.discount;
  p.paidAmount = q.payAmount; p.earlyDays = p.dueDay - day;
  if (sup) {
    sup.totalPaid = (sup.totalPaid || 0) + q.payAmount;
    sup.rel = kitchenClamp((sup.rel || 0) + KITCHEN_PARAMS.supply.earlyPay.relGain, 0, 100);
  }
  kitchenLedger(st, { kind: '提前付货款', supplierId: p.supId, amount: q.payAmount,
    note: p.supName + ' ' + p.note + ' 提前 ' + p.earlyDays + ' 天付清' +
      (opts.viaBankName ? '（经' + opts.viaBankName + '付）' : '') +
      (q.discount ? '，早付折扣省 ' + kitchenMoney(q.discount) : '，没赶上折扣窗口付的全额') });
  kitchenFeed('提前把欠' + p.supName + '的货款付清了：' + kitchenMoney(q.payAmount) +
    (q.discount ? '，赶上下单起 ' + q.windowDays + ' 天的早付折扣，省了 ' + kitchenMoney(q.discount) : '') +
    '，比账期早 ' + p.earlyDays + ' 天，对方很满意。');
  kitchenSupplyBump();
  return { ok: true, payableId: p.id, supName: p.supName, amount: p.amount,
    discount: q.discount, paid: q.payAmount, rate: q.rate, earlyDays: p.earlyDays };
}
/* 还没付的应付清单（带提前付报价）：银行页与供应链页共用一份读口 */
function kitchenPayablesView() {
  var st = kitchenState();
  return st.supply.payables.filter(function (p) { return p && p.state !== '已付'; })
    .map(function (p) { return kitchenEarlyPayQuote(p.id); });
}
/* 到货进库存：中央仓库存行 + 菜品影子库存（与到货事件同口径） */
function kitchenSupplyAddStock(inv, qty) {
  try {
    var items = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.inventory) ? GAME.state.inventory.items : null;
    if (Array.isArray(items)) {
      var row = null;
      for (var i = 0; i < items.length; i++) if (items[i] && items[i][0] === inv) { row = items[i]; break; }
      if (row) {
        var m = String(row[1] || '0').match(/[\d,]+/);
        var cur = m ? +m[0].replace(/,/g, '') : 0;
        var suffix = String(row[1] || '').replace(/^[\d,]+/, '');
        var dm = String(row[2] || '0').match(/[\d,]+/);
        var daily = dm ? +dm[0].replace(/,/g, '') : 0;
        var next = Math.round(cur + qty);
        row[1] = next.toLocaleString() + suffix;
        if (daily > 0) row[3] = Math.round(next / daily * 10) / 10;
        row[4] = row[3] < 2 ? '告急' : row[3] < 4 ? '偏低' : '正常';
      } else {
        items.push([inv, Math.round(qty).toLocaleString(), '0', 99, '正常']);
      }
    }
  } catch (e) {}
  try { if (typeof dishStockAdd === 'function') dishStockAdd(inv, qty); } catch (e) {}
}
/* 下单采购：按到手单价算货款。现款当场付；有账期挂应付、到期自动付。
 * 货按 leadDays 到（独家快 1 天）。断供中 / 关系太僵 / 该品类已独家给
 * 别人时下不了单，理由摆明。 */
function kitchenPlaceOrder(supId, qty, opts) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  qty = Math.round(+qty || 0);
  if (!(qty > 0)) return { ok: false, reason: '先填要订多少' };
  var day = kitchenDay();
  var outage = kitchenActiveOutage(sup.id);
  if (outage) return { ok: false, reason: sup.name + '正断供，' + kitchenFmtDate(outage.endDay) + '前发不了货——先走备选供应商应急' };
  /* 证照过期不下单（v3.05 B）：供应链中心那本证照账在场时
   * 先查，证没续下来货到了也收不了，不白订一车。 */
  if (typeof scmOpsCertBlock === 'function') {
    var _certBlock = scmOpsCertBlock(sup.id);
    if (_certBlock) return _certBlock;
  }
  var suspendedUntil = kitchenSupplierSuspendedUntil(sup.id);
  if (suspendedUntil >= day) return { ok: false, reason: sup.name + '审核查出严重问题，已暂停供货到' + kitchenFmtDate(suspendedUntil) + '——先找备选供应商应急，等他整改验收过了再订' };
  if ((sup.rel || 0) < KITCHEN_PARAMS.supply.relRefuseLine) return { ok: false, reason: '跟' + sup.name + '关系太僵，对方不接单了，先把账期缩短或把欠款结清再说' };
  var catDeal = null;
  st.deals.forEach(function (d) { if (d && d.kind === 'exclusive' && d.state === '生效' && d.cat === sup.cat && d.supId !== sup.id) catDeal = d; });
  if (catDeal) return { ok: false, reason: sup.cat + '已经独家给了' + catDeal.supName + '，合同期内不能再找' + sup.name + '订' };
  var partnerCatSup = null;
  st.suppliers.forEach(function (x) { if (x && x.partnerCat && x.cat === sup.cat && x.id !== sup.id) partnerCatSup = x; });
  if (partnerCatSup) return { ok: false, reason: sup.cat + '已经专供给了战略合作的' + partnerCatSup.name + '，不能再找' + sup.name + '订——先把专供解了' };
  var unit = kitchenSupplyUnitPrice(sup);
  if (!(unit > 0)) return { ok: false, reason: sup.inv + '今天没行情价，下不了单' };
  var amount = Math.round(unit * qty);
  var lead = kitchenLeadDays(sup); // 按当前等级排产：A 级优先、C 级靠后（开局都是 2 天）
  var effTerms = kitchenEffectiveTerms(sup);
  var _fgOrder = _kitchenFounderGate('invest', amount, opts, '这笔采购');
  if (_fgOrder) return _fgOrder;
  if (effTerms === 0) {
    if (!kitchenSpend(amount, '现款采购 ' + sup.inv + ' ' + qty + ' · ' + sup.name, sup.id, 'food')) {
      if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '账上现金不够付这笔现款（' + kitchenMoney(amount) + '）' };
    }
    sup.totalPaid = (sup.totalPaid || 0) + amount;
  }
  st.seq++;
  var fw = kitchenFrameworkDeal(sup.id);
  var order = { id: 'po' + st.seq, supId: sup.id, supName: sup.name, cat: sup.cat, inv: sup.inv, qty: qty, unitPrice: unit,
    amount: amount, orderDay: day, arriveDay: day + lead, state: '在途', termsDays: effTerms, frameworkId: fw ? fw.id : '' };
  st.supply.deliveries.push(order);
  sup.totalOrdered = (sup.totalOrdered || 0) + amount;
  if (effTerms > 0) {
    st.supply.payables.push({ id: 'pay' + st.seq, supId: sup.id, supName: sup.name, orderId: order.id, amount: amount,
      createdDay: day, dueDay: day + effTerms, state: '待付', lateFee: 0, note: sup.inv + ' ' + qty + ' 货款' });
  }
  kitchenLedger(st, { kind: '采购下单', supplierId: sup.id, amount: amount, note: sup.name + ' ' + sup.inv + ' ×' + qty + ' @' + unit + (effTerms ? '，' + effTerms + ' 天账期' : '，现款已付') });
  kitchenFeed('向' + sup.name + '订了 ' + qty + ' ' + sup.inv + '，货款 ' + kitchenMoney(amount) + (effTerms ? '，' + effTerms + ' 天后付' : '，现款已付') + '，' + kitchenFmtDate(order.arriveDay) + '到货。');
  kitchenSupplyBump();
  return { ok: true, order: order };
}
/* 独家供应：交保证金换折扣 + 优先排产；合同期内该品类只能找他一家，
 * 他一断供全品类跟着断（断供概率也更高）。提前解约没收一半保证金。 */
function kitchenSignExclusive(supId, days) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  days = Math.round(+days || 0);
  var term = KITCHEN_PARAMS.supply.exclusive[days];
  if (!term) return { ok: false, reason: '独家只能签 ' + Object.keys(KITCHEN_PARAMS.supply.exclusive).join(' / ') + ' 天' };
  if ((sup.rel || 0) < KITCHEN_PARAMS.supply.relExclusiveLine) return { ok: false, reason: '跟' + sup.name + '关系还没到能签独家的份上（' + kitchenRelWord(sup.rel) + '），先把账期缩短、付款守时些' };
  var exist = null;
  st.deals.forEach(function (d) { if (d && d.kind === 'exclusive' && d.state === '生效' && d.cat === sup.cat) exist = d; });
  if (exist) return { ok: false, reason: sup.cat + '已经独家给了' + exist.supName + '，到' + kitchenFmtDate(exist.endDay) + '才到期' };
  if (kitchenActiveOutage(sup.id)) return { ok: false, reason: sup.name + '正断供，这时候签独家等于把命交给他，等恢复了再谈' };
  if (!kitchenSpend(term.deposit, '独家供应保证金 · ' + sup.name + '（' + sup.cat + ' ' + days + ' 天）', sup.id, 'food')) {
    return { ok: false, reason: '账上现金不够交保证金（' + kitchenMoney(term.deposit) + '）' };
  }
  var day = kitchenDay();
  st.seq++;
  var deal = { id: 'deal' + st.seq, kind: 'exclusive', supId: sup.id, supName: sup.name, cat: sup.cat, inv: sup.inv,
    disc: term.disc, deposit: term.deposit, startDay: day, endDay: day + days, state: '生效' };
  st.deals.push(deal);
  sup.exclusiveUntil = deal.endDay;
  sup.rel = kitchenClamp((sup.rel || 0) + 5, 0, 100);
  kitchenLedger(st, { kind: '独家签约', supplierId: sup.id, amount: term.deposit, note: sup.name + ' ' + sup.cat + '独家 ' + days + ' 天，折扣 ' + Math.round(term.disc * 100) + '%' });
  kitchenFeed(sup.name + '签了' + sup.cat + '独家：' + days + ' 天里' + sup.inv + '便宜 ' + Math.round(term.disc * 100) + '%、优先排产，保证金 ' + kitchenMoney(term.deposit) + ' 已交。往后' + sup.cat + '只能找他一家，他断供就全断。');
  kitchenSupplyBump();
  return { ok: true, deal: deal };
}
function kitchenEndExclusive(dealId) {
  var st = kitchenState();
  var deal = null;
  st.deals.forEach(function (d) { if (d && d.id === dealId) deal = d; });
  if (!deal || deal.kind !== 'exclusive' || deal.state !== '生效') return { ok: false, reason: '这份独家合同不在生效中' };
  var day = kitchenDay();
  var early = day < deal.endDay;
  var refund = Math.round(deal.deposit * (early ? 1 - KITCHEN_PARAMS.supply.exclusiveBreakForfeit : 1));
  kitchenEarn(refund, '独家保证金退回 · ' + deal.supName + (early ? '（提前解约，没收一半）' : '（到期）'), deal.supId, 'food');
  deal.state = early ? '提前解约' : '已到期';
  deal.refund = refund;
  var sup = kitchenSupplierById(deal.supId);
  if (sup) { sup.exclusiveUntil = 0; if (early) sup.rel = kitchenClamp((sup.rel || 0) - 8, 0, 100); }
  kitchenLedger(st, { kind: '独家结束', supplierId: deal.supId, amount: refund, note: deal.supName + (early ? '提前解约，退保证金一半' : '独家到期，保证金全退') });
  kitchenFeed(deal.supName + '的' + deal.cat + '独家' + (early ? '提前解了，保证金退回一半 ' + kitchenMoney(refund) + '，对方脸色不太好看' : '到期了，保证金 ' + kitchenMoney(refund) + ' 全退') + '。');
  kitchenSupplyBump();
  return { ok: true, refund: refund, early: early };
}
/* 原料锁价：按今天市价上浮一点锁住，预付两成保证金；到期拿当日市价
 * 比锁价，涨了对方补差价、跌了我们补。保证金到期退回。 */
function kitchenLockPrice(inv, qty, days, opts) {
  var st = kitchenState();
  qty = Math.round(+qty || 0);
  days = Math.round(+days || 0);
  if (!(qty > 0)) return { ok: false, reason: '先填要锁多少' };
  if (KITCHEN_PARAMS.supply.lockDays.indexOf(days) < 0) return { ok: false, reason: '锁价只能锁 ' + KITCHEN_PARAMS.supply.lockDays.join(' / ') + ' 天' };
  var spot = kitchenSupplySpot(inv);
  if (!(spot > 0)) return { ok: false, reason: inv + '今天没行情价，锁不了' };
  var lock = Math.round(spot * (1 + KITCHEN_PARAMS.supply.lockCarryPer30 * days / 30) * 100) / 100;
  var margin = Math.round(qty * lock * KITCHEN_PARAMS.supply.lockMarginPct);
  var _fgLock = _kitchenFounderGate('invest', margin, opts, '这笔锁价保证金');
  if (_fgLock) return _fgLock;
  if (!kitchenSpend(margin, '原料锁价保证金 · ' + inv + ' ' + qty + ' 锁 ' + days + ' 天 @' + lock, 'lock-' + inv, 'food')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '账上现金不够交锁价保证金（' + kitchenMoney(margin) + '）' };
  }
  var day = kitchenDay();
  st.seq++;
  var deal = { id: 'deal' + st.seq, kind: 'lock', inv: inv, qty: qty, lockPrice: lock, spotAtSign: spot, margin: margin,
    startDay: day, endDay: day + days, state: '生效' };
  st.deals.push(deal);
  kitchenLedger(st, { kind: '锁价', amount: margin, note: inv + ' ×' + qty + ' @' + lock + ' 锁 ' + days + ' 天，保证金 ' + margin });
  kitchenFeed(inv + '锁价了：' + qty + ' 按 ' + lock + ' 元锁 ' + days + ' 天（今天市价 ' + spot + ' 元），保证金 ' + kitchenMoney(margin) + ' 已付，到期按市价差结算。');
  kitchenSupplyBump();
  return { ok: true, deal: deal };
}
/* 断供：供应商停供通知（日推进按概率触发，危机侧也可直接调用）。
 * 断供期内该家下不了单，只能走备选应急或等恢复。 */
function kitchenTriggerOutage(supId, days, why, opts) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return null;
  if (kitchenActiveOutage(sup.id)) return kitchenActiveOutage(sup.id);
  var day = kitchenDay();
  days = Math.max(1, Math.round(+days || 3));
  st.seq++;
  var o = { id: 'out' + st.seq, supId: sup.id, supName: sup.name, cat: sup.cat, inv: sup.inv,
    startDay: day, endDay: day + days - 1, state: '断供中', handled: false, why: why || '厂里停产检修',
    auto: !!(opts && opts.auto), claimed: false, extensions: 0 };
  st.supply.outages.push(o);
  var fwOut = kitchenFrameworkDeal(sup.id);
  if (fwOut) fwOut.outageDays = (fwOut.outageDays || 0) + days; // 年框期内断供记违约天数
  st.incidents.push({ id: 'ki' + (++st.seq), day: day, kind: '供应商断供', state: '已记录',
    note: sup.name + '断供 ' + days + ' 天（' + o.why + '），' + sup.inv + '发不了货' + (kitchenExclusiveDeal(sup.id) ? '，且签了独家、没有第二家' : '') });
  if (st.incidents.length > KITCHEN_PARAMS.incidentCap) st.incidents.splice(0, st.incidents.length - KITCHEN_PARAMS.incidentCap);
  kitchenFeed(sup.name + '来电话了：' + o.why + '，' + sup.inv + '要断 ' + days + ' 天，' + kitchenFmtDate(o.endDay) + '后恢复。' + (kitchenExclusiveDeal(sup.id) ? '偏偏签了独家，' + sup.cat + '没有第二家——赶紧找备选应急。' : '先找备选供应商顶上。'));
  kitchenSupplyBump();
  return o;
}
/* 断供应急替代：备选供应商现款供货，明天到溢价 8%、今天到溢价 15%。
 * 溢价部分单独记账，贵多少一目了然。 */
function kitchenEmergencyBuy(cat, qty, fast, opts) {
  var st = kitchenState();
  var sup = kitchenSupplierByCat(cat);
  if (!sup) return { ok: false, reason: '没找到' + cat + '的供应商' };
  qty = Math.round(+qty || 0);
  if (!(qty > 0)) return { ok: false, reason: '先填要应急订多少' };
  var spot = kitchenSupplySpot(sup.inv);
  if (!(spot > 0)) return { ok: false, reason: sup.inv + '今天没行情价，备选也报不了价' };
  var premium = fast ? KITCHEN_PARAMS.supply.emergencyFastPremium : KITCHEN_PARAMS.supply.emergencyPremium;
  if (sup.partnerLevel > 0) premium = Math.round(premium * 0.5 * 10000) / 10000; // v2.40 战略合作的备选渠道溢价减半
  var unit = Math.round(spot * (1 + premium) * 100) / 100;
  var amount = Math.round(unit * qty);
  var premiumAmt = Math.round(spot * premium * qty);
  var _fgEmg = _kitchenFounderGate('invest', amount, opts, '这笔应急采购');
  if (_fgEmg) return _fgEmg;
  if (premiumAmt > 0) amount -= globalThis.riskmgmtAutoClaim ? riskmgmtAutoClaim({ eventKind: '断供', eventId: 'kitchen-emg-' + (st.seq + 1) + '-' + kitchenDay(), lossYuan: premiumAmt, source: sup.name + '断供应急采购溢价', guardCashBaseYuan: amount - premiumAmt }).savedYuan : 0;
  if (!kitchenSpend(amount, '应急采购 ' + sup.inv + ' ' + qty + ' · 备选' + sup.alt + '（溢价 ' + Math.round(premium * 100) + '%）', sup.id, 'food')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '账上现金不够付应急货款（' + kitchenMoney(amount) + '，备选只收现款）' };
  }
  var day = kitchenDay();
  st.seq++;
  var rec = { id: 'emg' + st.seq, day: day, cat: cat, inv: sup.inv, qty: qty, unitPrice: unit, amount: amount,
    premium: premiumAmt, fast: !!fast, altName: sup.alt, arriveDay: fast ? day : day + 1 };
  st.supply.emergencies.push(rec);
  if (st.supply.emergencies.length > 200) st.supply.emergencies.splice(0, st.supply.emergencies.length - 200);
  var outage = kitchenActiveOutage(sup.id);
  if (outage) outage.handled = true;
  if (fast) kitchenSupplyAddStock(sup.inv, qty);
  else st.supply.deliveries.push({ id: 'po' + st.seq, supId: sup.id, supName: sup.alt, cat: cat, inv: sup.inv, qty: qty,
    unitPrice: unit, amount: amount, orderDay: day, arriveDay: day + 1, state: '在途', termsDays: 0, emergency: true });
  kitchenLedger(st, { kind: '应急采购', supplierId: sup.id, amount: amount, premium: premiumAmt,
    note: '备选' + sup.alt + ' ' + sup.inv + ' ×' + qty + ' @' + unit + '，比市价多付 ' + premiumAmt + (fast ? '，今天到' : '，明天到') });
  kitchenFeed('备选' + sup.alt + '接了应急单：' + qty + ' ' + sup.inv + ' ' + kitchenMoney(amount) + '（比市价多付 ' + kitchenMoney(premiumAmt) + '），' + (fast ? '今天就到' : '明天到') + '。');
  kitchenSupplyBump();
  return { ok: true, rec: rec };
}
/* ================= v2.40 供应商谈判深化 =================
 * 年框 / 竞价 / 战略合作 / 涨价应对 / 断供索赔 / 质量整改淘汰。
 * 钱全部走 kitchenSpend / kitchenEarn（food 科目），应付抵扣不重复进现金；
 * 每一笔在 ledger 留同额流水。无年框无合作时价格口径与 v2.30 相同。 */
function kitchenPayOrPayable(amount, why, sup, note) {
  var st = kitchenState();
  amount = Math.round(amount || 0);
  if (amount <= 0) return { paid: 0, payable: 0 };
  if (kitchenSpend(amount, why, sup ? sup.id : '', 'food')) return { paid: amount, payable: 0 };
  st.supply.payables.push({ id: 'pay' + (++st.seq), supId: sup ? sup.id : '', supName: sup ? sup.name : '供应商',
    orderId: '', amount: amount, createdDay: kitchenDay(), dueDay: kitchenDay(), state: '待付', lateFee: 0, note: note || why });
  return { paid: 0, payable: amount };
}
function kitchenFrameworkDisc(annualQty) {
  var tiers = KITCHEN_PARAMS.supply.framework.tiers;
  for (var i = 0; i < tiers.length; i++) if (annualQty >= tiers[i][0]) return tiers[i][1];
  return 0;
}
/* 年框协议：承诺一年订多少，换量价折扣；交两成以内的保证金（封顶五万）。
 * 到期订够量有返利，订不到八成按缺口赔违约金（先扣保证金）；提前解约
 * 按剩余承诺赔。对方断供天数记在合同上，索赔走断供索赔口。 */
function kitchenSignFramework(supId, annualQty, opts) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  annualQty = Math.round(+annualQty || 0);
  var F = KITCHEN_PARAMS.supply.framework;
  if (annualQty < F.minQty) return { ok: false, reason: '年框至少承诺一年订 ' + F.minQty + '，订得太少对方不给量价' };
  if ((sup.rel || 0) < F.relLine) return { ok: false, reason: '跟' + sup.name + '关系还没到能签年框的份上（' + kitchenRelWord(sup.rel) + '）' };
  if (kitchenFrameworkDeal(sup.id)) return { ok: false, reason: sup.name + '已经有一份年框在生效，到期了再续' };
  if (kitchenActiveOutage(sup.id)) return { ok: false, reason: sup.name + '正断供，这时候签年框不合适，等恢复了再谈' };
  var disc = kitchenFrameworkDisc(annualQty);
  var unitAtSign = kitchenSupplyUnitPrice(sup); // 签约时到手价（未含年框折扣）作违约计价锚
  /* 承诺敞口按一年订量 × 签约时到手价估算；今天没行情价就
   * 估算不出，这份年框先不签，不编一个数出来。 */
  if (!(unitAtSign > 0)) return { ok: false, reason: sup.inv + '今天没行情价，算不出这一年承诺值多少钱，年框先不签，免得编数' };
  var commitValue = Math.round(annualQty * unitAtSign);
  /* v2.67 或有承诺：年框当下只交保证金，但一年订量是实打实
   * 的承诺，订不到要赔；敞口按估算的年框承诺金额（一年订量
   * × 签约时到手价）算，满 ¥500,000 退居二线时须老板亲手
   * 拍板，拦在交保证金之前。 */
  var _fgFramework = _kitchenFounderGate('framework', commitValue, opts,
    '跟' + sup.name + '签这份年框');
  if (_fgFramework) {
    _fgFramework.exposureYuan = commitValue;
    _fgFramework.commitValue = commitValue;
    _fgFramework.annualQty = annualQty;
    _fgFramework.unitAtSign = unitAtSign;
    if (_fgFramework.needFounderConfirm) {
      _fgFramework.reason += '这份年框一年承诺订 ' + annualQty + ' ' + sup.inv +
        '，按今天到手价 ' + unitAtSign + ' 元估算，承诺一共约 ' +
        kitchenMoney(commitValue) + '。';
    }
    return _fgFramework;
  }
  var deposit = Math.min(F.depositCap, Math.round(commitValue * F.depositPct));
  if (!kitchenSpend(deposit, '年框保证金 · ' + sup.name + '（一年承诺 ' + annualQty + ' ' + sup.inv + '）', sup.id, 'food')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '账上现金不够交年框保证金（' + kitchenMoney(deposit) + '）' };
  }
  var day = kitchenDay();
  st.seq++;
  var deal = { id: 'deal' + st.seq, kind: 'framework', supId: sup.id, supName: sup.name, cat: sup.cat, inv: sup.inv,
    annualQty: annualQty, fulfilledQty: 0, disc: disc, deposit: deposit, unitAtSign: unitAtSign, commitValue: commitValue,
    startDay: day, endDay: day + F.days, state: '生效', outageDays: 0, lastCheckpoint: 0 };
  st.deals.push(deal);
  sup.rel = kitchenClamp((sup.rel || 0) + 4, 0, 100);
  kitchenLedger(st, { kind: '年框签约', supplierId: sup.id, amount: deposit, note: sup.name + '年框一年承诺 ' + annualQty + '，量价便宜 ' + Math.round(disc * 1000) / 10 + '%，保证金 ' + deposit });
  kitchenFeed('跟' + sup.name + '签了年框：一年承诺订 ' + annualQty + ' ' + sup.inv + '，到手价便宜 ' + Math.round(disc * 1000) / 10 + '%，保证金 ' + kitchenMoney(deposit) + ' 已交。订不到八成要赔违约金，订满了有返利。');
  kitchenSupplyBump();
  try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.founder && typeof GAME.mut.founder.recordMajorConfirm === 'function') GAME.mut.founder.recordMajorConfirm('framework', commitValue, '跟' + sup.name + '签年框', { alreadyCounted: true }); } catch (e) {}
  return { ok: true, deal: deal };
}
function kitchenSettleFramework(deal, early) {
  var st = kitchenState();
  var F = KITCHEN_PARAMS.supply.framework;
  var sup = kitchenSupplierById(deal.supId);
  var penalty = 0, rebate = 0;
  if (early) {
    var remain = Math.max(0, deal.annualQty - (deal.fulfilledQty || 0));
    penalty = Math.round(remain * deal.unitAtSign * F.breakPenaltyPct);
  } else if ((deal.fulfilledQty || 0) >= deal.annualQty) {
    rebate = Math.round(deal.commitValue * F.rebatePct);
  } else if ((deal.fulfilledQty || 0) < deal.annualQty * F.fulfillFloor) {
    penalty = Math.round((deal.annualQty * F.fulfillFloor - (deal.fulfilledQty || 0)) * deal.unitAtSign * F.shortfallPenaltyPct);
  }
  var fromDeposit = Math.min(deal.deposit, penalty);
  var refund = deal.deposit - fromDeposit;
  var extra = penalty - fromDeposit;
  if (refund > 0) kitchenEarn(refund, '年框保证金退回 · ' + deal.supName + (penalty ? '（扣违约金 ' + fromDeposit + '）' : ''), deal.supId, 'food');
  var extraRes = extra > 0 ? kitchenPayOrPayable(extra, '年框违约金 · ' + deal.supName, sup, '年框违约金') : { paid: 0, payable: 0 };
  if (rebate > 0) kitchenEarn(rebate, '年框量价返利 · ' + deal.supName + '（一年订满 ' + deal.annualQty + '）', deal.supId, 'food');
  deal.state = early ? '提前解约' : '已到期';
  deal.penalty = penalty; deal.rebate = rebate; deal.refund = refund; deal.settleDay = kitchenDay();
  if (sup && early) sup.rel = kitchenClamp((sup.rel || 0) - 6, 0, 100);
  kitchenLedger(st, { kind: '年框结算', supplierId: deal.supId, amount: refund + rebate - penalty,
    note: deal.supName + '年框' + (early ? '提前解约' : '到期') + '：订了 ' + (deal.fulfilledQty || 0) + '/' + deal.annualQty +
      (penalty ? '，违约金 ' + penalty : '') + (rebate ? '，返利 ' + rebate : '') + '，保证金退 ' + refund });
  kitchenFeed(deal.supName + '的年框' + (early ? '提前解了' : '到期了') + '：一年订了 ' + (deal.fulfilledQty || 0) + '，承诺 ' + deal.annualQty +
    (penalty ? '，违约金 ' + kitchenMoney(penalty) + '（保证金里扣了 ' + kitchenMoney(fromDeposit) + (extraRes.payable ? '，余下挂账' : '') + '）' : '') +
    (rebate ? '，订满了，返利 ' + kitchenMoney(rebate) + ' 到账' : '') + '，保证金退回 ' + kitchenMoney(refund) + '。');
  kitchenSupplyBump();
  return { ok: true, deal: deal, penalty: penalty, rebate: rebate, refund: refund };
}
function kitchenEndFramework(dealId) {
  var st = kitchenState();
  var deal = null;
  st.deals.forEach(function (d) { if (d && d.id === dealId) deal = d; });
  if (!deal || deal.kind !== 'framework' || deal.state !== '生效') return { ok: false, reason: '这份年框不在生效中' };
  return kitchenSettleFramework(deal, kitchenDay() < deal.endDay);
}
/* 战略合作：关系够铁才能升。价格优待随关系演算（kitchenPartnerDisc），
 * 账期加天不涨价，深度合作优先排产、备选应急溢价减半。关系跌破线降级。 */
function kitchenUpgradePartner(supId) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  var P = KITCHEN_PARAMS.supply.partner;
  var next = (sup.partnerLevel || 0) + 1;
  if (next > 2) return { ok: false, reason: sup.name + '已经是深度战略合作了' };
  if ((sup.rel || 0) < P.relLines[next]) return { ok: false, reason: '跟' + sup.name + '关系还没到' + (next === 1 ? '战略合作' : '深度战略合作') + '的份上（' + kitchenRelWord(sup.rel) + '），先把账期缩短、付款守时些' };
  if (next === 2 && !(sup.jointDone > 0)) return { ok: false, reason: '深度战略合作得先跟' + sup.name + '做完一次联合研发，摸清彼此的底再谈' };
  sup.partnerLevel = next;
  sup.partnerSince = kitchenDay();
  kitchenLedger(st, { kind: '战略合作', supplierId: sup.id, amount: 0, note: sup.name + '升为' + (next === 1 ? '战略合作' : '深度战略合作') });
  kitchenFeed(sup.name + '成了' + (next === 1 ? '战略合作' : '深度战略合作') + '伙伴：' + sup.inv + '到手价再便宜约 ' +
    Math.round(kitchenPartnerDisc(sup) * 1000) / 10 + '%，账期多给 ' + P.termsBonus[next] + ' 天不涨价' + (next === 2 ? '，下单优先排产' : '') + '。关系越铁，优待给得越足。');
  kitchenSupplyBump();
  return { ok: true, partnerLevel: next, disc: kitchenPartnerDisc(sup), termsBonus: P.termsBonus[next] };
}
/* 专供品类：战略伙伴包下整个品类（不交独家保证金，但解约伤关系；
 * 品类内不能再找别家订、也不能开竞标，应急备选不受限）。 */
function kitchenSetPartnerCategory(supId, on) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  if (on) {
    if (!(sup.partnerLevel > 0)) return { ok: false, reason: sup.name + '还不是战略合作伙伴，专供品类谈不下来' };
    var other = null;
    st.suppliers.forEach(function (x) { if (x && x.partnerCat && x.cat === sup.cat && x.id !== sup.id) other = x; });
    if (other) return { ok: false, reason: sup.cat + '已经专供给了' + other.name };
    sup.partnerCat = true;
    sup.rel = kitchenClamp((sup.rel || 0) + 3, 0, 100);
    kitchenFeed(sup.cat + '专供给了' + sup.name + '：往后' + sup.cat + '只找他一家，应急备选还留着。');
  } else {
    if (!sup.partnerCat) return { ok: false, reason: sup.name + '没包着' + sup.cat + '专供' };
    sup.partnerCat = false;
    sup.rel = kitchenClamp((sup.rel || 0) - 4, 0, 100);
    kitchenFeed(sup.cat + '专供解了，又能货比三家，' + sup.name + '有点不高兴。');
  }
  kitchenLedger(st, { kind: '专供品类', supplierId: sup.id, amount: 0, note: sup.name + (on ? '包下' : '解了') + sup.cat + '专供' });
  kitchenSupplyBump();
  return { ok: true, partnerCat: sup.partnerCat };
}
/* 联合研发：出钱跟伙伴一起改原料规格 / 半成品，工期到质量与准时都涨，
 * 也是升深度战略合作的门槛。钱一次付清，不重复扣。 */
function kitchenStartJointRd(supId) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  var P = KITCHEN_PARAMS.supply.partner;
  if (!(sup.partnerLevel > 0)) return { ok: false, reason: '联合研发得先跟' + sup.name + '成了战略合作伙伴' };
  var active = st.supply.jointProjects.filter(function (j) { return j && j.supId === sup.id && j.state === '进行中'; })[0];
  if (active) return { ok: false, reason: '跟' + sup.name + '的联合研发还在做，' + kitchenFmtDate(active.endDay) + '出结果' };
  if (!kitchenSpend(P.jointRdCost, '联合研发 · ' + sup.name + '（' + sup.inv + '规格与半成品改良）', sup.id, 'food')) {
    return { ok: false, reason: '账上现金不够付联合研发的钱（' + kitchenMoney(P.jointRdCost) + '）' };
  }
  var day = kitchenDay();
  st.seq++;
  var proj = { id: 'joint' + st.seq, supId: sup.id, supName: sup.name, inv: sup.inv, cost: P.jointRdCost,
    startDay: day, endDay: day + P.jointRdDays, state: '进行中' };
  st.supply.jointProjects.push(proj);
  kitchenLedger(st, { kind: '联合研发', supplierId: sup.id, amount: P.jointRdCost, note: '跟' + sup.name + '联合研发 ' + sup.inv + '，' + P.jointRdDays + ' 天出结果' });
  kitchenFeed('跟' + sup.name + '开了联合研发：一起改' + sup.inv + '的规格和半成品做法，花了 ' + kitchenMoney(P.jointRdCost) + '，' + P.jointRdDays + ' 天后看结果。');
  kitchenSupplyBump();
  return { ok: true, project: proj };
}

/* 竞价采购：一个品类一批货，多家报价。评标看价钱、账期、准时、质量四项，
 * 推荐分最高的一家；玩家可以不选推荐的，但贵太多会进舞弊监控视野。
 * 定标即下单：现款当场付、有账期挂应付，货按天到，只定一次不重复扣。 */
function kitchenBidHash01(s) {
  var h = 7; s = String(s);
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (Math.abs(h) % 10000) / 10000;
}
function kitchenOpenBid(cat, qty) {
  var st = kitchenState();
  var sup = kitchenSupplierByCat(cat);
  if (!sup) return { ok: false, reason: '没找到' + cat + '的供应商' };
  qty = Math.round(+qty || 0);
  if (!(qty > 0)) return { ok: false, reason: '先填这批货要订多少' };
  var excl = null;
  st.deals.forEach(function (d) { if (d && d.kind === 'exclusive' && d.state === '生效' && d.cat === cat) excl = d; });
  if (excl) return { ok: false, reason: cat + '正独家给' + excl.supName + '，合同期内开不了竞标' };
  var pc = null;
  st.suppliers.forEach(function (x) { if (x && x.partnerCat && x.cat === cat) pc = x; });
  if (pc) return { ok: false, reason: cat + '已经专供给了' + pc.name + '，开竞标等于拆台——先解专供' };
  var open = st.supply.bids.filter(function (b) { return b && b.cat === cat && b.state === '竞标中'; })[0];
  if (open) return { ok: false, reason: cat + '已经有一场竞标在等定标，先把那场定了' };
  var spot = kitchenSupplySpot(sup.inv);
  if (!(spot > 0)) return { ok: false, reason: sup.inv + '今天没行情价，竞标开不了' };
  var day = kitchenDay();
  st.seq++;
  var bidId = 'bid' + st.seq;
  var B = KITCHEN_PARAMS.supply.bid;
  var pool = [
    { name: sup.name, supId: sup.id, priceIdx: sup.priceIdx, termsDays: kitchenEffectiveTerms(sup), onTime: sup.onTime, quality: sup.qualityScore },
    { name: sup.alt, supId: '', priceIdx: Math.round((sup.priceIdx + 0.01) * 100) / 100, termsDays: 30, onTime: 95, quality: 88 },
  ];
  var outsiders = B.outsiders.slice();
  for (var k = 0; k < 2; k++) {
    var pick = outsiders.splice(Math.floor(kitchenBidHash01(bidId + k) * outsiders.length), 1)[0];
    pool.push({ name: pick, supId: '', priceIdx: 0, termsDays: [15, 30, 45, 60][Math.floor(kitchenBidHash01(bidId + 't' + k) * 4)],
      onTime: 93 + Math.floor(kitchenBidHash01(bidId + 'o' + k) * 7), quality: 85 + Math.floor(kitchenBidHash01(bidId + 'q' + k) * 12) });
  }
  var bidders = pool.map(function (b, i) {
    var idx = b.priceIdx || Math.round((0.96 + kitchenBidHash01(bidId + 'p' + i) * 0.07) * 1000) / 1000;
    var unit = Math.round(spot * idx * kitchenTermsMult(b.termsDays) * 100) / 100;
    if (b.supId === sup.id) unit = kitchenSupplyUnitPrice(sup); // 在供的这家按现行到手价报价
    return { name: b.name, supId: b.supId, unitPrice: unit, termsDays: b.termsDays, onTime: b.onTime, quality: b.quality, score: 0 };
  });
  var lowest = Math.min.apply(null, bidders.map(function (b) { return b.unitPrice; }));
  bidders.forEach(function (b) {
    b.score = Math.round((lowest / b.unitPrice * B.scorePrice + Math.min(b.termsDays, 60) / 60 * B.scoreTerms +
      b.onTime / 100 * B.scoreOnTime + b.quality / 100 * B.scoreQuality) * 10) / 10;
  });
  var best = 0;
  bidders.forEach(function (b, i) { if (b.score > bidders[best].score) best = i; });
  var tender = { id: bidId, cat: cat, inv: sup.inv, qty: qty, spot: spot, bidders: bidders, recommended: best,
    state: '竞标中', openDay: day, expiresDay: day + B.validDays, winner: -1 };
  st.supply.bids.push(tender);
  if (st.supply.bids.length > 100) st.supply.bids.splice(0, st.supply.bids.length - 100);
  kitchenLedger(st, { kind: '竞价采购', supplierId: sup.id, amount: 0, note: cat + ' ' + sup.inv + ' ×' + qty + ' 开竞标，' + bidders.length + ' 家报价，推荐' + bidders[best].name });
  kitchenFeed(cat + '开竞标了：' + qty + ' ' + sup.inv + '，' + bidders.length + ' 家报了价，' + bidders[best].name + '综合最划算（' + bidders[best].unitPrice + ' 元，' + bidders[best].termsDays + ' 天账期）。' + B.validDays + ' 天内定标，过期报价作废。');
  kitchenSupplyBump();
  return { ok: true, tender: tender };
}
function kitchenAwardBid(bidId, bidderIdx, opts) {
  var st = kitchenState();
  var tender = null;
  st.supply.bids.forEach(function (b) { if (b && b.id === bidId) tender = b; });
  if (!tender) return { ok: false, reason: '没找到这场竞标' };
  if (tender.state !== '竞标中') return { ok: false, reason: '这场竞标已经' + tender.state + '了，不能重复定标' };
  var day = kitchenDay();
  if (day > tender.expiresDay) { tender.state = '已过期'; return { ok: false, reason: '报价过期了，重新开一场竞标吧' }; }
  var idx = (bidderIdx == null) ? tender.recommended : Math.round(+bidderIdx);
  var winner = tender.bidders[idx];
  if (!winner) return { ok: false, reason: '没找到这家报价' };
  var amount = Math.round(winner.unitPrice * tender.qty);
  var _fgBid = _kitchenFounderGate('invest', amount, opts, '这笔竞标采购');
  if (_fgBid) return _fgBid;
  var sup = winner.supId ? kitchenSupplierById(winner.supId) : null;
  if (winner.termsDays === 0 && !kitchenSpend(amount, '竞标定标现款 ' + tender.inv + ' ' + tender.qty + ' · ' + winner.name, winner.supId || tender.id, 'food')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '账上现金不够付这笔现款（' + kitchenMoney(amount) + '）' };
  }
  st.seq++;
  var lead = sup ? kitchenLeadDays(sup) : KITCHEN_PARAMS.supply.leadDays;
  var fw = sup ? kitchenFrameworkDeal(sup.id) : null;
  var order = { id: 'po' + st.seq, supId: winner.supId || '', supName: winner.name, cat: tender.cat, inv: tender.inv,
    qty: tender.qty, unitPrice: winner.unitPrice, amount: amount, orderDay: day, arriveDay: day + lead,
    state: '在途', termsDays: winner.termsDays, frameworkId: fw ? fw.id : '', bidId: tender.id };
  st.supply.deliveries.push(order);
  if (winner.termsDays > 0) {
    st.supply.payables.push({ id: 'pay' + st.seq, supId: winner.supId || '', supName: winner.name, orderId: order.id,
      amount: amount, createdDay: day, dueDay: day + winner.termsDays, state: '待付', lateFee: 0, note: tender.inv + ' ' + tender.qty + ' 竞标货款' });
  } else if (sup) sup.totalPaid = (sup.totalPaid || 0) + amount;
  if (sup) sup.totalOrdered = (sup.totalOrdered || 0) + amount;
  tender.state = '已定标'; tender.winner = idx; tender.awardDay = day; tender.orderId = order.id;
  var rec = tender.bidders[tender.recommended];
  tender.overRecommendedPct = rec && rec.unitPrice > 0 ? Math.round((winner.unitPrice / rec.unitPrice - 1) * 10000) / 10000 : 0;
  kitchenLedger(st, { kind: '竞标定标', supplierId: winner.supId || '', amount: amount,
    note: tender.cat + '竞标定给' + winner.name + '：' + tender.inv + ' ×' + tender.qty + ' @' + winner.unitPrice + '，' + winner.termsDays + ' 天账期' });
  kitchenFeed(tender.cat + '竞标定了：' + winner.name + '中标，' + tender.qty + ' ' + tender.inv + ' 货款 ' + kitchenMoney(amount) + '，' +
    kitchenFmtDate(order.arriveDay) + '到货' + (idx !== tender.recommended ? '。没选推荐的' + rec.name + '，这笔账审计那边会多看一眼。' : '。'));
  kitchenSupplyBump();
  return { ok: true, tender: tender, order: order };
}
function kitchenCancelBid(bidId) {
  var st = kitchenState();
  var tender = null;
  st.supply.bids.forEach(function (b) { if (b && b.id === bidId) tender = b; });
  if (!tender || tender.state !== '竞标中') return { ok: false, reason: '这场竞标不在竞标中' };
  tender.state = '已取消';
  kitchenFeed(tender.cat + '这场竞标取消了，几家报价白忙活，关系多少受点影响。');
  kitchenSupplyBump();
  return { ok: true, tender: tender };
}

/* 原料涨价：日推进留行情，一周涨过线就预警（同一味料一周只喊一次）。
 * 应对三条路：囤货（先付仓储费再下单）、换替代料（走菜品侧配方）、
 * 菜单调价（走菜品侧改价）。预警本身不花钱。 */
function kitchenPriceRise(inv, day) {
  var st = kitchenState();
  var hist = st.supply.priceHist[inv] || [];
  var spot = kitchenSupplySpot(inv, day);
  var base = null;
  hist.forEach(function (h) { if (h && h.day <= day - 5 && (!base || h.day > base.day)) base = h; });
  if (!base && hist.length > 1 && hist[hist.length - 1].day - hist[0].day >= 5) base = hist[0]; // 快进后当前日还没跟上时，用留痕最早一天作基准
  if (!base || !(base.spot > 0) || !(spot > 0)) return null;
  return { inv: inv, spot: spot, baseSpot: base.spot, baseDay: base.day, risePct: Math.round((spot / base.spot - 1) * 10000) / 10000 };
}
function kitchenPriceWatchAdvance(st, day) {
  var W = KITCHEN_PARAMS.supply.priceWatch;
  var invs = {};
  st.suppliers.forEach(function (sup) { if (sup) invs[sup.inv] = true; });
  Object.keys(invs).forEach(function (inv) {
    var spot = kitchenSupplySpot(inv, day);
    if (!(spot > 0)) return;
    var hist = st.supply.priceHist[inv] || (st.supply.priceHist[inv] = []);
    if (!hist.some(function (h) { return h.day === day; })) hist.push({ day: day, spot: spot });
    st.supply.priceHist[inv] = hist.filter(function (h) { return h.day > day - W.keepDays; });
    var rise = kitchenPriceRise(inv, day);
    if (!rise || rise.risePct < W.risePct) return;
    var recent = st.supply.priceAlerts.filter(function (a) { return a && a.inv === inv && day - a.day < W.warnCooldownDays; })[0];
    if (recent) return;
    st.seq++;
    var alert = { id: 'price' + st.seq, inv: inv, day: day, spot: spot, baseSpot: rise.baseSpot, risePct: rise.risePct, state: '待应对', action: '' };
    st.supply.priceAlerts.push(alert);
    if (st.supply.priceAlerts.length > 100) st.supply.priceAlerts.splice(0, st.supply.priceAlerts.length - 100);
    kitchenFeed(inv + '涨价了：一周从 ' + rise.baseSpot + ' 元涨到 ' + spot + ' 元（+' + Math.round(rise.risePct * 100) + '%）。囤一批、换替代料、或者把菜单价往上调，得拿个主意。');
  });
}
function kitchenMarkPriceAlert(inv, action) {
  var st = kitchenState();
  for (var i = st.supply.priceAlerts.length - 1; i >= 0; i--) {
    var a = st.supply.priceAlerts[i];
    if (a && a.inv === inv && a.state === '待应对') { a.state = '已应对'; a.action = action; return a; }
  }
  return null;
}
/* 囤货：涨价前先把仓填上。仓储费先付，下单失败原样退回，不重复扣。 */
function kitchenStockpile(inv, qty) {
  var st = kitchenState();
  qty = Math.round(+qty || 0);
  var W = KITCHEN_PARAMS.supply.priceWatch;
  if (!(qty > 0)) return { ok: false, reason: '先填要囤多少' };
  if (qty > W.stockpileCap) return { ok: false, reason: '一次最多囤 ' + W.stockpileCap + '，仓里放不下更多' };
  var candidates = st.suppliers.filter(function (s) { return s && s.inv === inv && !kitchenActiveOutage(s.id); })
    .sort(function (a, b) { return kitchenSupplyUnitPrice(a) - kitchenSupplyUnitPrice(b); });
  if (!candidates.length) return { ok: false, reason: '没有能供' + inv + '的供应商在供货' };
  var sup = candidates[0];
  var fee = Math.round(kitchenSupplyUnitPrice(sup) * qty * W.stockpileFeePct);
  if (fee > 0 && !kitchenSpend(fee, '囤货仓储费 · ' + inv + ' ' + qty, sup.id, 'food')) {
    return { ok: false, reason: '账上现金不够付仓储费（' + kitchenMoney(fee) + '）' };
  }
  var r = kitchenPlaceOrder(sup.id, qty);
  if (!r.ok) {
    if (fee > 0) kitchenEarn(fee, '囤货没下成，仓储费退回 · ' + inv, sup.id, 'food');
    return r;
  }
  kitchenLedger(st, { kind: '囤货', supplierId: sup.id, amount: fee, note: '囤 ' + inv + ' ×' + qty + '，仓储费 ' + fee });
  kitchenMarkPriceAlert(inv, '囤货');
  kitchenFeed('囤了 ' + qty + ' ' + inv + '，仓储费 ' + kitchenMoney(fee) + '，货到仓里慢慢用，涨价先躲过去。');
  kitchenSupplyBump();
  return { ok: true, order: r.order, fee: fee };
}
/* 菜单上的菜（菜品侧在场才有），供替代料与调价联动读 */
function kitchenMenuDishesUsing(inv) {
  var out = [];
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (!dst || !Array.isArray(dst.library)) return out;
    var menu = Array.isArray(dst.menu) ? dst.menu : [];
    dst.library.forEach(function (d) {
      if (!d || (menu.length && menu.indexOf(d.id) < 0)) return;
      var seg = (d.recipe || []).filter(function (r) { return r && r.inv === inv && r.qty > 0; })[0];
      if (seg) out.push({ dish: d, recipeQty: seg.qty });
    });
  } catch (e) {}
  return out;
}
function kitchenSubstituteOptions(inv) {
  var out = [];
  kitchenMenuDishesUsing(inv).forEach(function (x) {
    try {
      var sugs = (typeof dishSubstituteSuggestions === 'function') ? dishSubstituteSuggestions(x.dish.id) : [];
      (sugs || []).filter(function (s) { return s.fromInv === inv; }).forEach(function (s) {
        out.push({ dishId: x.dish.id, dishName: x.dish.name, fromInv: s.fromInv, toInv: s.toInv,
          savePerServing: s.savePerServing, qualityDelta: s.qualityDelta, text: s.text });
      });
    } catch (e) {}
  });
  return out;
}
function kitchenApplySubstitute(dishId, fromInv, toInv) {
  var r = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.dishes && typeof GAME.mut.dishes.substituteApply === 'function') {
      r = GAME.mut.dishes.substituteApply(dishId, fromInv, toInv);
    } else if (typeof dishSubstituteApply === 'function') r = dishSubstituteApply(dishId, fromInv, toInv);
  } catch (e) {}
  if (!r) return { ok: false, reason: '菜品那边还没理顺，替代料换不了' };
  if (r.ok) { kitchenMarkPriceAlert(fromInv, '替代料'); kitchenSupplyBump(); }
  return r;
}
/* 菜单调价联动：涨价多花的食材钱逐道菜算清，建议价摆出来，拍板才改。 */
function kitchenMenuPriceAdvice(inv) {
  var rise = kitchenPriceRise(inv, kitchenDay());
  var spot = kitchenSupplySpot(inv);
  var base = rise ? rise.baseSpot : spot;
  return kitchenMenuDishesUsing(inv).map(function (x) {
    var costUp = Math.round(x.recipeQty * Math.max(0, spot - base) * 100) / 100;
    var suggested = Math.min(Math.round(x.dish.price * 1.1), x.dish.price + Math.max(1, Math.ceil(costUp)));
    return { dishId: x.dish.id, dishName: x.dish.name, price: x.dish.price, costUpPerServing: costUp, suggestedPrice: suggested };
  });
}
function kitchenApplyMenuPriceAdvice(inv) {
  var advice = kitchenMenuPriceAdvice(inv);
  if (!advice.length) return { ok: false, reason: '菜单上没有用' + inv + '的菜，调价无从调起' };
  var changed = [];
  advice.forEach(function (a) {
    if (a.suggestedPrice <= a.price) return;
    var ok = false;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.dishes && typeof GAME.mut.dishes.setPrice === 'function') ok = !!GAME.mut.dishes.setPrice(a.dishId, a.suggestedPrice);
      else if (typeof dishSetPrice === 'function') ok = !!dishSetPrice(a.dishId, a.suggestedPrice);
    } catch (e) {}
    if (ok) changed.push(a);
  });
  if (!changed.length) return { ok: false, reason: '这几道菜现在改不了价' };
  kitchenMarkPriceAlert(inv, '菜单调价');
  kitchenFeed(inv + '涨价，菜单跟着调了：' + changed.map(function (a) { return '「' + a.dishName + '」' + a.price + '→' + a.suggestedPrice + ' 元'; }).join('、') + '。');
  kitchenSupplyBump();
  return { ok: true, changed: changed };
}
/* 断供索赔：签了年框 / 独家 / 战略合作的按合同赔得多些，普通供货赔得少些。
 * 一次断供只赔一次，进账走 food 科目。 */
function kitchenClaimOutageCompensation(outageId) {
  var st = kitchenState();
  var o = null;
  st.supply.outages.forEach(function (x) { if (x && x.id === outageId) o = x; });
  if (!o) return { ok: false, reason: '没找到这次断供' };
  if (o.claimed) return { ok: false, reason: '这次断供已经索赔过了，不能重复要' };
  var sup = kitchenSupplierById(o.supId);
  var days = Math.max(1, o.endDay - o.startDay + 1);
  var hasContract = !!(sup && (kitchenFrameworkDeal(sup.id) || kitchenExclusiveDeal(sup.id) || sup.partnerLevel > 0));
  var pct = hasContract ? KITCHEN_PARAMS.supply.outageClaim.contractPct : KITCHEN_PARAMS.supply.outageClaim.normalPct;
  var amount = Math.round(KITCHEN_PARAMS.supply.outageClaim.baseQty * kitchenSupplySpot(o.inv) * days * pct);
  if (!(amount > 0)) return { ok: false, reason: o.inv + '没行情价，索赔算不出来' };
  kitchenEarn(amount, '断供索赔 · ' + o.supName + '（断供 ' + days + ' 天' + (hasContract ? '，按合同赔' : '') + '）', o.supId, 'food');
  o.claimed = true; o.claimAmount = amount;
  if (sup) sup.rel = kitchenClamp((sup.rel || 0) - 2, 0, 100);
  kitchenLedger(st, { kind: '断供索赔', supplierId: o.supId, amount: amount, note: o.supName + '断供 ' + days + ' 天索赔 ' + amount });
  kitchenFeed(o.supName + '断供的账算清了：赔了 ' + kitchenMoney(amount) + (hasContract ? '（合同里写好的）' : '') + '，到账。');
  kitchenSupplyBump();
  return { ok: true, amount: amount, days: days, hasContract: hasContract };
}
function kitchenOutageRisk(sup) {
  if (!sup) return 0;
  var p = KITCHEN_PARAMS.supply.outageBaseP
    + (kitchenExclusiveDeal(sup.id) ? KITCHEN_PARAMS.supply.outageExclusiveP : 0)
    + ((sup.rel || 0) < 50 ? KITCHEN_PARAMS.supply.outageLowRelP : 0)
    + (kitchenGradeTermsDays(sup) >= KITCHEN_PARAMS.supply.fraudTermsLine ? KITCHEN_PARAMS.supply.outageLongTermsP : 0)
    + ((sup.qualityScore || 90) < 85 ? 0.003 : 0)
    + (sup.rectifyUntil >= kitchenDay() ? 0.002 : 0)
    - (sup.partnerLevel > 0 ? 0.002 : 0);
  return Math.round(Math.max(0.0005, p) * 10000) / 10000;
}
/* 质量问题：批次不合格 / 到货检出 / 人工报案都进同一本账。
 * 退货索赔 = 货值 ×1.2，先抵还没付的货款、余下进现金，绝不双份；
 * 留用折价只赔三成不退货。记过攒够或质量分太低可以淘汰换替补。 */
function kitchenSupplyRemoveStock(inv, qty) {
  var removed = 0;
  try {
    var items = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.inventory) ? GAME.state.inventory.items : null;
    if (Array.isArray(items)) {
      for (var i = 0; i < items.length; i++) {
        if (items[i] && items[i][0] === inv) {
          var m = String(items[i][1] || '0').match(/[\d,]+/);
          var cur = m ? +m[0].replace(/,/g, '') : 0;
          removed = Math.min(cur, qty);
          var suffix = String(items[i][1] || '').replace(/^[\d,]+/, '');
          var next = Math.round(cur - removed);
          items[i][1] = next.toLocaleString() + suffix;
          var dm = String(items[i][2] || '0').match(/[\d,]+/);
          var daily = dm ? +dm[0].replace(/,/g, '') : 0;
          if (daily > 0) { items[i][3] = Math.round(next / daily * 10) / 10; items[i][4] = items[i][3] < 2 ? '告急' : items[i][3] < 4 ? '偏低' : '正常'; }
          break;
        }
      }
    }
  } catch (e) {}
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && dst.stock && dst.stock[inv]) dst.stock[inv].qty = Math.max(0, Math.round((dst.stock[inv].qty - qty) * 100) / 100);
  } catch (e) {}
  return removed;
}
function kitchenReportQualityIssue(supId, qty, opts) {
  opts = opts || {};
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  qty = Math.round(+qty || 0);
  if (!(qty > 0)) return { ok: false, reason: '先填不合格的有多少' };
  if (opts.batchId) {
    var dup = st.supply.qualityCases.filter(function (c) { return c && c.batchId === opts.batchId && c.state === '待处理'; })[0];
    if (dup) return { ok: false, reason: '这批货已经报过质量问题了，等处置' };
  }
  var unit = opts.unitPrice > 0 ? opts.unitPrice : kitchenSupplyUnitPrice(sup);
  var value = Math.round(unit * qty);
  st.seq++;
  var qc = { id: 'qc' + st.seq, supId: sup.id, supName: sup.name, cat: sup.cat, inv: sup.inv, qty: qty,
    unitPrice: unit, value: value, claim: Math.round(value * KITCHEN_PARAMS.supply.quality.claimMult),
    batchId: opts.batchId || '', reason: opts.reason || '到货检验不合格', day: opts.day || kitchenDay(), state: '待处理' };
  st.supply.qualityCases.push(qc);
  if (st.supply.qualityCases.length > 200) st.supply.qualityCases.splice(0, st.supply.qualityCases.length - 200);
  st.incidents.push({ id: 'ki' + (++st.seq), day: kitchenDay(), kind: '供应商质量问题', state: '已记录',
    note: sup.name + '的' + sup.inv + '不合格 ' + qty + '（' + qc.reason + '），货值 ' + kitchenMoney(value) });
  kitchenFeed(sup.name + '这批' + sup.inv + '出了质量问题：不合格 ' + qty + '，货值 ' + kitchenMoney(value) + '。退货索赔还是留用折价，得拿个主意。');
  kitchenSupplyBump();
  return { ok: true, qualityCase: qc };
}
function kitchenSettleQualityCase(caseId, mode) {
  var st = kitchenState();
  var qc = null;
  st.supply.qualityCases.forEach(function (c) { if (c && c.id === caseId) qc = c; });
  if (!qc) return { ok: false, reason: '没找到这桩质量问题' };
  if (qc.state !== '待处理') return { ok: false, reason: '这桩已经处置过了，不能重复索赔' };
  var sup = kitchenSupplierById(qc.supId);
  var Q = KITCHEN_PARAMS.supply.quality;
  var amount, offset = 0, cashIn = 0, removed = 0;
  if (mode === 'keep') {
    amount = Math.round(qc.value * Q.keepDiscountPct);
    kitchenEarn(amount, '质量折价赔偿 · ' + qc.supName + '（' + qc.inv + '留用）', qc.supId, 'food');
    cashIn = amount;
    qc.state = '已折价留用';
  } else {
    amount = qc.claim;
    removed = kitchenSupplyRemoveStock(qc.inv, qc.qty);
    var remain = amount;
    st.supply.payables.forEach(function (p) {
      if (remain <= 0 || !p || p.state === '已付' || p.supId !== qc.supId) return;
      var cut = Math.min(remain, p.amount);
      p.amount -= cut; remain -= cut; offset += cut;
      p.note += '（质量索赔抵扣 ' + cut + '）';
      if (p.amount <= 0) { p.state = '已付'; p.paidDay = kitchenDay(); }
    });
    if (remain > 0) { kitchenEarn(remain, '退货索赔 · ' + qc.supName + '（' + qc.inv + '不合格 ' + qc.qty + '）', qc.supId, 'food'); cashIn = remain; }
    qc.state = '已退货索赔';
    var fw = sup ? kitchenFrameworkDeal(sup.id) : null;
    if (fw) fw.fulfilledQty = Math.max(0, (fw.fulfilledQty || 0) - qc.qty); // 退掉的不算年框履约量
  }
  qc.settleAmount = amount; qc.offsetPayable = offset; qc.cashIn = cashIn; qc.removedQty = removed; qc.settleDay = kitchenDay();
  if (sup) {
    sup.strikes = (sup.strikes || 0) + 1;
    sup.qualityScore = kitchenClamp((sup.qualityScore || 90) - 3, 40, 99);
    sup.rel = kitchenClamp((sup.rel || 0) - 4, 0, 100);
    if (sup.rectifyUntil >= kitchenDay()) sup.rectifyFailed = true;
  }
  kitchenLedger(st, { kind: '质量索赔', supplierId: qc.supId, amount: amount,
    note: qc.supName + ' ' + qc.inv + '不合格 ' + qc.qty + '：' + qc.state + '，赔 ' + amount + (offset ? '（抵货款 ' + offset + '）' : '') });
  kitchenFeed(qc.supName + '的质量账算清了：' + qc.state + '，赔 ' + kitchenMoney(amount) +
    (offset ? '（先抵了还没付的货款 ' + kitchenMoney(offset) + (cashIn ? '，余下 ' + kitchenMoney(cashIn) + ' 进账' : '') + '）' : '，到账') +
    '。这家记了一过，质量分降到 ' + (sup ? sup.qualityScore : '—') + '。');
  kitchenSupplyBump();
  return { ok: true, qualityCase: qc, amount: amount, offsetPayable: offset, cashIn: cashIn, removedQty: removed };
}
function kitchenDemandRectification(supId) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  var Q = KITCHEN_PARAMS.supply.quality;
  var day = kitchenDay();
  if (sup.rectifyUntil >= day) return { ok: false, reason: sup.name + '正在整改，到' + kitchenFmtDate(sup.rectifyUntil) + '验收' };
  if (!kitchenSpend(Q.rectifyAuditFee, '供应商整改验收 · ' + sup.name, sup.id, 'food')) {
    return { ok: false, reason: '账上现金不够付整改验收的钱（' + kitchenMoney(Q.rectifyAuditFee) + '）' };
  }
  sup.rectifyUntil = day + Q.rectifyDays;
  sup.rectifyFailed = false;
  kitchenLedger(st, { kind: '供应商整改', supplierId: sup.id, amount: Q.rectifyAuditFee, note: sup.name + '限期整改 ' + Q.rectifyDays + ' 天' });
  kitchenFeed('给' + sup.name + '下了整改通知：' + Q.rectifyDays + ' 天里把质量管住，验收过了记过能消一笔，再出事就准备换人。');
  kitchenSupplyBump();
  return { ok: true, rectifyUntil: sup.rectifyUntil };
}
/* 淘汰替补：记过攒够 / 质量分太低 / 关系翻脸才能换。对方过错在先，
 * 年框独家保证金全退不赔违约；备选供应商顶上，价格略贵、关系从头处。 */
function kitchenEliminateSupplier(supId) {
  var st = kitchenState();
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  var Q = KITCHEN_PARAMS.supply.quality;
  var can = (sup.strikes || 0) >= Q.eliminateStrikes || (sup.qualityScore || 90) < Q.eliminateQualityLine || (sup.rel || 0) < KITCHEN_PARAMS.supply.relRefuseLine;
  if (!can) return { ok: false, reason: sup.name + '还没到淘汰的地步（记过 ' + (sup.strikes || 0) + ' 次，质量分 ' + sup.qualityScore + '）——先整改，实在不行再换' };
  var refunded = 0;
  st.deals.forEach(function (d) {
    if (!d || d.supId !== sup.id || d.state !== '生效') return;
    if (d.kind === 'exclusive' || d.kind === 'framework') {
      kitchenEarn(d.deposit, (d.kind === 'exclusive' ? '独家' : '年框') + '保证金退回 · ' + sup.name + '（供应商被淘汰）', sup.id, 'food');
      refunded += d.deposit; d.refund = d.deposit; d.state = '供应商淘汰终止';
    }
  });
  var oldName = sup.name, oldAlt = sup.alt;
  st.supply.eliminated.push({ day: kitchenDay(), name: oldName, cat: sup.cat, strikes: sup.strikes || 0, qualityScore: sup.qualityScore });
  st.supply.payables.forEach(function (p) { if (p && p.supId === sup.id && p.state !== '已付') p.supId = sup.id + '-old' + sup.generation; });
  sup.name = oldAlt; sup.alt = oldName;
  sup.priceIdx = Math.round((sup.priceIdx + 0.02) * 100) / 100;
  sup.termsDays = KITCHEN_PARAMS.supply.baseTermsDays;
  sup.rel = 60; sup.strikes = 0; sup.qualityScore = 90; sup.partnerLevel = 0; sup.partnerCat = false;
  sup.rectifyUntil = 0; sup.exclusiveUntil = 0; sup.lastNegoDay = 0; sup.generation = (sup.generation || 1) + 1;
  delete sup.leadBaseDays; delete sup.termsBaseDays; // 备选顶上按新名册重新定级、重新折算打底数
  sup.totalOrdered = 0; sup.totalPaid = 0;
  kitchenLedger(st, { kind: '供应商淘汰', supplierId: sup.id, amount: refunded, note: oldName + '被淘汰，' + sup.name + '顶上供' + sup.cat + '，保证金退回 ' + refunded });
  kitchenFeed(oldName + '被淘汰了，' + sup.name + '顶上来供' + sup.cat + '：价格略贵一点，账期回到 ' + KITCHEN_PARAMS.supply.baseTermsDays + ' 天，关系从头处。保证金退回 ' + kitchenMoney(refunded) + '。');
  kitchenSupplyBump();
  return { ok: true, eliminated: oldName, replacement: sup.name, refunded: refunded };
}

/* 舞弊监控视野：异常账期、独家安排、大额锁价、逾期欠款、频繁应急。
 * 只摆事实与风险档，立案与否由玩家在界面上拍板。 */
function kitchenFraudFlags() {
  var st = kitchenState();
  var day = kitchenDay();
  var flags = [];
  st.suppliers.forEach(function (sup) {
    if (!sup) return;
    if (kitchenGradeTermsDays(sup) >= KITCHEN_PARAMS.supply.fraudTermsLine) {
      flags.push({ key: 'terms-' + sup.id, kind: '异常账期', supplier: sup.name, level: kitchenGradeTermsDays(sup) >= KITCHEN_PARAMS.supply.fraudTermsHiLine ? '高' : '中',
        text: sup.name + '账期 ' + kitchenGradeTermsDays(sup) + ' 天，远超平均 ' + KITCHEN_PARAMS.supply.baseTermsDays + ' 天——账期拖这么长，价格里有没有猫腻要核' });
    }
    var deal = kitchenExclusiveDeal(sup.id);
    if (deal) {
      flags.push({ key: 'excl-' + deal.id, kind: '独家安排', supplier: sup.name, level: sup.priceIdx > 1.02 ? '高' : '中',
        text: sup.cat + '独家给了' + sup.name + '到' + kitchenFmtDate(deal.endDay) + '（价格指数 ' + Math.round(sup.priceIdx * 100) + '，保证金 ' + kitchenMoney(deal.deposit) + '）——独家期间没人比价，审计要盯' });
    }
  });
  st.deals.forEach(function (d) {
    if (d && d.kind === 'lock' && d.state === '生效' && d.qty * d.lockPrice >= KITCHEN_PARAMS.supply.lockFraudLine) {
      flags.push({ key: 'lock-' + d.id, kind: '大额锁价', supplier: d.inv, level: '中',
        text: d.inv + '锁价货值 ' + kitchenMoney(Math.round(d.qty * d.lockPrice)) + '（@' + d.lockPrice + '，到' + kitchenFmtDate(d.endDay) + '）——金额不小，锁价依据要留底' });
    }
  });
  st.supply.payables.forEach(function (p) {
    if (p && p.state === '逾期') {
      flags.push({ key: 'overdue-' + p.id, kind: '逾期欠款', supplier: p.supName, level: '中',
        text: '欠' + p.supName + '的 ' + kitchenMoney(p.amount + (p.lateFee || 0)) + ' 已逾期（原定' + kitchenFmtDate(p.dueDay) + '付），罚息在涨' });
    }
  });
  /* v2.40：大额年框承诺、竞标没选低价、专供安排、大额质量索赔 */
  st.deals.forEach(function (d) {
    if (d && d.kind === 'framework' && d.state === '生效' && d.commitValue >= KITCHEN_PARAMS.supply.framework.fraudValueLine) {
      flags.push({ key: 'fw-' + d.id, kind: '大额年框承诺', supplier: d.supName, level: '中',
        text: d.supName + '年框一年承诺 ' + d.annualQty + ' ' + d.inv + '，货值 ' + kitchenMoney(d.commitValue) + '——承诺量定得准不准、量价折扣合不合理，审计要核' });
    }
  });
  st.supply.bids.forEach(function (b) {
    if (b && b.state === '已定标' && (b.overRecommendedPct || 0) > KITCHEN_PARAMS.supply.bid.fraudOverPct) {
      flags.push({ key: 'bid-' + b.id, kind: '竞标未选低价', supplier: b.bidders[b.winner].name, level: '高',
        text: b.cat + '竞标没选推荐的' + b.bidders[b.recommended].name + '，定了贵 ' + Math.round(b.overRecommendedPct * 100) + '% 的' + b.bidders[b.winner].name + '——定标理由要留底' });
    }
  });
  st.suppliers.forEach(function (sup) {
    if (sup && sup.partnerCat) {
      flags.push({ key: 'pcat-' + sup.id + '-' + sup.generation, kind: '专供安排', supplier: sup.name, level: sup.priceIdx > 1.02 ? '高' : '中',
        text: sup.cat + '专供给了战略合作的' + sup.name + '（价格指数 ' + Math.round(sup.priceIdx * 100) + '）——专供期间开不了竞标，价格要盯' });
    }
  });
  st.supply.qualityCases.forEach(function (c) {
    if (c && c.state === '待处理' && c.claim >= KITCHEN_PARAMS.supply.quality.fraudClaimLine) {
      flags.push({ key: 'qc-' + c.id, kind: '大额质量索赔', supplier: c.supName, level: '中',
        text: c.supName + '的' + c.inv + '不合格 ' + c.qty + '，索赔 ' + kitchenMoney(c.claim) + ' 还没处置——索赔到没到账、货退没退，要核' });
    }
  });
  /* v2.43：大额进口订单、超配额进口（关税加征那部分要核） */
  kitchenGlobalEnsure(st).orders.forEach(function (o) {
    if (!o) return;
    if (o.state !== '已入库' && o.state !== '已入仓' && (o.goodsCnyAtOrder || 0) >= KITCHEN_PARAMS.supply.global.fraudOrderLine) {
      flags.push({ key: 'imp-' + o.id, kind: '大额进口订单', supplier: o.supplier, level: '中',
        text: '向' + o.supplier + '订了 ' + o.qty + ' ' + o.name + '，货值 ' + kitchenMoney(o.goodsCnyAtOrder) + '（' + o.fxMode + '）——海外报价、汇率与清关单据要留底' });
    }
    if ((o.overQty || 0) > 0 && day - (o.orderDay || 0) < 90) {
      flags.push({ key: 'impq-' + o.id, kind: '超配额进口', supplier: o.supplier, level: '中',
        text: o.name + '这批有 ' + o.overQty + ' 超出今年配额，关税按加征税率缴了 ' + kitchenMoney(o.duty || 0) + '——配额用量与申报要核' });
    }
  });
  var recentEmg = st.supply.emergencies.filter(function (e) { return e && day - e.day < 30; });
  if (recentEmg.length >= 3) {
    var prem = recentEmg.reduce(function (n, e) { return n + (e.premium || 0); }, 0);
    flags.push({ key: 'emg-' + Math.floor(day / 30), kind: '频繁应急采购', supplier: '备选供应商', level: '中',
      text: '近 30 天应急采购 ' + recentEmg.length + ' 次，溢价多付 ' + kitchenMoney(prem) + '——总在断供才买贵货，采购排期要查' });
  }
  flags.forEach(function (f) { f.filedDay = st.supply.fraudFiled[f.key] || 0; });
  return flags;
}
function kitchenFileFraud(key) {
  var st = kitchenState();
  var flag = null;
  kitchenFraudFlags().forEach(function (f) { if (f.key === key) flag = f; });
  if (!flag) return { ok: false, reason: '这条已经不在监控视野里了' };
  if (flag.filedDay) return { ok: false, reason: '已经立案过了，审计风控中心在查' };
  st.supply.fraudFiled[key] = kitchenDay();
  try {
    if (typeof seedCross === 'function') seedCross(); // 督办池懒种子（宿主同款），未种子时 XTASK 为空
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) {
      XTASK.unshift({ name: '采购核查：' + flag.kind + ' · ' + flag.supplier, dept: '审计风控中心', owner: '审计总监', due: kitchenDay() + 3, pr: 0 });
    }
  } catch (e) {}
  kitchenFeed('采购核查立案了：' + flag.kind + '（' + flag.supplier + '），审计风控中心接手。');
  kitchenSupplyBump();
  return { ok: true, flag: flag };
}
/* 界面与外部读口：一屏看清六家、欠款、锁价、断供与监控视野 */
function kitchenSupplyOverview() {
  var st = kitchenState();
  var day = kitchenDay();
  return {
    day: day,
    suppliers: st.suppliers.map(function (sup) {
      var deal = kitchenExclusiveDeal(sup.id);
      var fw = kitchenFrameworkDeal(sup.id);
      var outage = kitchenActiveOutage(sup.id);
      return { id: sup.id, name: sup.name, cat: sup.cat, inv: sup.inv, tier: sup.tier, alt: sup.alt,
        priceIdx: sup.priceIdx, onTime: sup.onTime, termsDays: kitchenGradeTermsDays(sup),
        baseTermsDays: sup.termsBaseDays, effectiveTerms: kitchenEffectiveTerms(sup), leadDays: kitchenLeadDays(sup),
        rel: sup.rel, relWord: kitchenRelWord(sup.rel),
        spot: kitchenSupplySpot(sup.inv), unitPrice: kitchenSupplyUnitPrice(sup),
        exclusive: deal ? { dealId: deal.id, disc: deal.disc, endDay: deal.endDay, deposit: deal.deposit } : null,
        framework: fw ? { dealId: fw.id, annualQty: fw.annualQty, fulfilledQty: fw.fulfilledQty || 0, disc: fw.disc, endDay: fw.endDay, deposit: fw.deposit, commitValue: fw.commitValue, outageDays: fw.outageDays || 0 } : null,
        partnerLevel: sup.partnerLevel || 0, partnerDisc: kitchenPartnerDisc(sup), partnerCat: !!sup.partnerCat,
        qualityScore: sup.qualityScore, strikes: sup.strikes || 0, rectifyUntil: sup.rectifyUntil || 0,
        grade: (kitchenGradeRec(sup) || {}).grade || '', gradeScore: kitchenGradeScore(sup),
        outageRisk: kitchenOutageRisk(sup),
        outage: outage ? { id: outage.id, endDay: outage.endDay, handled: outage.handled, why: outage.why, claimed: !!outage.claimed } : null,
        earlyPay: kitchenEarlyPayTerms(sup),
        totalOrdered: sup.totalOrdered || 0, totalPaid: sup.totalPaid || 0 };
    }),
    bids: st.supply.bids.filter(function (b) { return b && b.state === '竞标中'; }),
    qualityCases: st.supply.qualityCases.filter(function (c) { return c && c.state === '待处理'; }),
    priceAlerts: st.supply.priceAlerts.filter(function (a) { return a && a.state === '待应对'; }),
    jointProjects: st.supply.jointProjects.filter(function (j) { return j && j.state === '进行中'; }),
    frameworks: st.deals.filter(function (d) { return d && d.kind === 'framework' && d.state === '生效'; }),
    payables: st.supply.payables.filter(function (p) { return p && p.state !== '已付'; }),
    payableSum: st.supply.payables.filter(function (p) { return p && p.state !== '已付'; })
      .reduce(function (n, p) { return n + p.amount + (p.lateFee || 0); }, 0),
    deliveries: st.supply.deliveries.filter(function (d) { return d && d.state === '在途'; }),
    locks: st.deals.filter(function (d) { return d && d.kind === 'lock' && d.state === '生效'; }),
    outages: st.supply.outages.filter(function (o) { return o && o.state === '断供中' && o.endDay >= day; }),
    flags: kitchenFraudFlags(),
  };
}
/* 日推进结算：到货、应付到期付款 / 逾期罚息、独家到期退保证金、
 * 锁价到期差额结算、断供恢复与新断供触发。全部真账。 */
function kitchenSupplyHash01(n) { var x = Math.sin(n) * 10000; return x - Math.floor(x); }
function kitchenSupplyAdvance(st, day) {
  /* 到货（v2.40：年框履约量到货才算；质量分跌破线后到货可能检出不合格，
   * 默认质量分在线上，永不触发——开局行为与 v2.30 相同） */
  st.supply.deliveries.forEach(function (d) {
    if (!d || d.state !== '在途' || d.arriveDay > day) return;
    d.state = '已到货';
    var sup = d.supId ? kitchenSupplierById(d.supId) : null;
    var defectQty = 0;
    if (sup && !d.emergency && (sup.qualityScore || 90) < KITCHEN_PARAMS.supply.quality.defectQualityLine) {
      var pDefect = (KITCHEN_PARAMS.supply.quality.defectQualityLine - sup.qualityScore) * 0.01;
      if (kitchenSupplyHash01(day * 131 + d.qty * 17 + (sup.qualityScore || 0)) < pDefect) defectQty = Math.max(1, Math.round(d.qty * 0.1));
    }
    kitchenSupplyAddStock(d.inv, d.qty - defectQty);
    if (d.frameworkId) {
      var fw = null;
      st.deals.forEach(function (x) { if (x && x.id === d.frameworkId && x.state === '生效') fw = x; });
      if (fw) fw.fulfilledQty = (fw.fulfilledQty || 0) + d.qty - defectQty;
    }
    kitchenLedger(st, { kind: '采购到货', supplierId: d.supId, amount: d.amount, day: day, note: d.supName + ' ' + d.inv + ' ×' + d.qty + ' 已入库' + (defectQty ? '（检出不合格 ' + defectQty + '）' : '') });
    if (defectQty > 0 && sup) kitchenReportQualityIssue(sup.id, defectQty, { reason: '到货检验不合格', unitPrice: d.unitPrice, day: day, batchId: d.id });
  });
  if (st.supply.deliveries.length > 200) {
    /* 清理只清过了验收日子的到货单（v3.05 B）：还在验收
     * 窗口里的到货单删了就没法验、应付还挂着；在途的不动。 */
    var excess = st.supply.deliveries.length - 200;
    st.supply.deliveries = st.supply.deliveries.filter(function (d) {
      if (excess > 0 && d && d.state === '已到货' && d.arriveDay < day - 14) {
        excess -= 1;
        return false;
      }
      return true;
    });
  }
  /* 应付到期：付得出就付（守时关系 +1），付不出逾期罚息、关系受损。
   * 财务三单核对在场时，采购单/验收单/发票没对齐的先挂账顺延
   * （hq.js finPayDueHold）：缺票或票面不符是供应商票的问题，
   * 不算逾期、不罚息，票到齐次日照常付。 */
  st.supply.payables.forEach(function (p) {
    if (!p || p.state === '已付' || p.dueDay > day) return;
    if (typeof finPayDueHold === 'function') {
      var _finHold = null;
      try { _finHold = finPayDueHold(p, day); } catch (e) { _finHold = null; }
      if (_finHold && _finHold.hold) return;
    }
    /* 金额写坏（字符串/NaN/负数）不许零元销账，罚息写坏成
     * 负数不许冲减货款（v3.09 深查 B）；账先挂着等核对。 */
    if (typeof p.amount !== 'number' || !isFinite(p.amount) || p.amount <= 0) return;
    var sup = kitchenSupplierById(p.supId);
    var lateFee = (typeof p.lateFee === 'number' && isFinite(p.lateFee))
      ? Math.max(0, Math.round(p.lateFee)) : 0;
    p.lateFee = lateFee;
    var total = Math.round(p.amount) + lateFee;
    if (kitchenSpend(total, '付供应商货款 · ' + p.supName + '（' + p.note + (p.lateFee ? '，含逾期罚息 ' + p.lateFee : '') + '）', p.supId, 'food')) {
      var wasOverdue = p.state === '逾期';
      p.state = '已付'; p.paidDay = day;
      if (sup) {
        sup.totalPaid = (sup.totalPaid || 0) + total;
        if (!wasOverdue) sup.rel = kitchenClamp((sup.rel || 0) + 1, 0, 100);
      }
      kitchenLedger(st, { kind: '付货款', supplierId: p.supId, amount: total, day: day, note: p.supName + ' ' + p.note + (wasOverdue ? '（逾期后付清）' : '（按账期付清）') });
    } else {
      var firstOverdue = p.state !== '逾期';
      p.state = '逾期';
      p.lateFee = (p.lateFee || 0) + Math.max(1, Math.round(p.amount * KITCHEN_PARAMS.supply.lateFeePerDay));
      if (sup) sup.rel = kitchenClamp((sup.rel || 0) - 2, 0, 100);
      if (firstOverdue) kitchenFeed('欠' + p.supName + '的 ' + kitchenMoney(total) + ' 到期没付出来，开始算罚息了，对方催款电话也来了。');
    }
  });
  /* 独家到期：保证金全退 */
  st.deals.forEach(function (d) {
    if (d && d.kind === 'exclusive' && d.state === '生效' && day > d.endDay) {
      kitchenEarn(d.deposit, '独家保证金退回 · ' + d.supName + '（到期）', d.supId, 'food');
      d.state = '已到期'; d.refund = d.deposit;
      var sup = kitchenSupplierById(d.supId);
      if (sup) sup.exclusiveUntil = 0;
      kitchenLedger(st, { kind: '独家结束', supplierId: d.supId, amount: d.deposit, day: day, note: d.supName + '独家到期，保证金全退' });
      kitchenFeed(d.supName + '的' + d.cat + '独家到期了，保证金 ' + kitchenMoney(d.deposit) + ' 全退，往后' + d.cat + '又能货比三家。');
    }
  });
  /* 锁价到期：保证金退回 + 市价差结算（涨了对方补，跌了我们补） */
  st.deals.forEach(function (d) {
    if (!d || d.kind !== 'lock' || d.state !== '生效' || day < d.endDay) return;
    var spot = kitchenSupplySpot(d.inv, day);
    var diff = Math.round((spot - d.lockPrice) * d.qty);
    kitchenEarn(d.margin, '锁价保证金退回 · ' + d.inv, 'lock-' + d.inv, 'food');
    d.state = '已结算'; d.spotAtEnd = spot; d.settleDiff = diff; d.settleDay = day;
    if (diff > 0) {
      kitchenEarn(diff, '锁价差额结算 · ' + d.inv + ' 市价涨到 ' + spot + '，对方补差价', 'lock-' + d.inv, 'food');
      kitchenFeed(d.inv + '锁价到期：市价涨到 ' + spot + ' 元，比锁价 ' + d.lockPrice + ' 元高，对方补差价 ' + kitchenMoney(diff) + '，保证金也退了——这把锁对了。');
    } else if (diff < 0) {
      if (kitchenSpend(-diff, '锁价差额结算 · ' + d.inv + ' 市价跌到 ' + spot + '，补差价给对方', 'lock-' + d.inv, 'food')) {
        kitchenFeed(d.inv + '锁价到期：市价跌到 ' + spot + ' 元，比锁价 ' + d.lockPrice + ' 元低，补了 ' + kitchenMoney(-diff) + ' 差价，保证金退回——锁早了。');
      } else {
        st.supply.payables.push({ id: 'pay' + (++st.seq), supId: '', supName: '锁价结算', orderId: d.id, amount: -diff,
          dueDay: day, state: '待付', lateFee: 0, note: d.inv + '锁价差额' });
        kitchenFeed(d.inv + '锁价到期要补 ' + kitchenMoney(-diff) + ' 差价，账上现金不够，先挂账，明天起算罚息。');
      }
    } else {
      kitchenFeed(d.inv + '锁价到期：市价跟锁价一样，保证金退回，不赚不亏。');
    }
    kitchenLedger(st, { kind: '锁价结算', amount: diff, day: day, note: d.inv + ' ×' + d.qty + ' 锁价 ' + d.lockPrice + ' → 市价 ' + spot + '，差额 ' + diff });
  });
  /* v2.40 年框：季度进度提醒（订得太慢提前喊）+ 到期结算 */
  st.deals.slice().forEach(function (d) {
    if (!d || d.kind !== 'framework' || d.state !== '生效') return;
    if (day > d.endDay) { kitchenSettleFramework(d, false); return; }
    var checkpoint = Math.floor((day - d.startDay) / 90);
    if (checkpoint > (d.lastCheckpoint || 0) && checkpoint >= 1 && checkpoint <= 3) {
      d.lastCheckpoint = checkpoint;
      var expected = d.annualQty * (day - d.startDay) / KITCHEN_PARAMS.supply.framework.days;
      if ((d.fulfilledQty || 0) < expected * 0.5) {
        kitchenFeed(d.supName + '的年框进度慢了：承诺一年 ' + d.annualQty + '，到现在只订了 ' + (d.fulfilledQty || 0) + '，照这个速度到期要赔违约金。');
      }
    }
  });
  /* v2.40 竞标过期、联合研发出结果、整改验收、合作降级、涨价预警 */
  st.supply.bids.forEach(function (b) {
    if (b && b.state === '竞标中' && day > b.expiresDay) {
      b.state = '已过期';
      kitchenFeed(b.cat + '那场竞标过期了，报价作废，要订货重新开一场。');
    }
  });
  st.supply.jointProjects.forEach(function (j) {
    if (!j || j.state !== '进行中' || day < j.endDay) return;
    j.state = '已完成';
    var sup = kitchenSupplierById(j.supId);
    if (sup) {
      sup.jointDone = (sup.jointDone || 0) + 1;
      sup.qualityScore = kitchenClamp((sup.qualityScore || 90) + 5, 40, 99);
      sup.onTime = Math.min(99, (sup.onTime || 95) + 1);
      sup.rel = kitchenClamp((sup.rel || 0) + 4, 0, 100);
    }
    kitchenLedger(st, { kind: '联合研发完成', supplierId: j.supId, amount: 0, day: day, note: '跟' + j.supName + '联合研发出结果，质量分 ' + (sup ? sup.qualityScore : '—') });
    kitchenFeed('跟' + j.supName + '的联合研发出结果了：' + j.inv + '的规格改好了，质量分涨到 ' + (sup ? sup.qualityScore : '—') + '，送货也更准时。');
  });
  st.suppliers.forEach(function (sup) {
    if (!sup) return;
    if (sup.rectifyUntil && day > sup.rectifyUntil) {
      var failed = !!sup.rectifyFailed;
      sup.rectifyUntil = 0; sup.rectifyFailed = false;
      if (failed) {
        sup.qualityScore = kitchenClamp((sup.qualityScore || 90) - 2, 40, 99);
        kitchenFeed(sup.name + '整改验收没过：整改期里又出了质量问题，质量分降到 ' + sup.qualityScore + '，再攒一次记过就准备换人。');
      } else {
        sup.qualityScore = kitchenClamp((sup.qualityScore || 90) + 6, 40, 99);
        sup.strikes = Math.max(0, (sup.strikes || 0) - 1);
        kitchenFeed(sup.name + '整改验收过了：质量分回到 ' + sup.qualityScore + '，记过消了一笔。');
      }
    }
    if (sup.partnerLevel > 0 && (sup.rel || 0) < KITCHEN_PARAMS.supply.partner.downgradeRel) {
      sup.partnerLevel -= 1;
      if (sup.partnerLevel === 0) sup.partnerCat = false;
      kitchenFeed('跟' + sup.name + '关系凉了，战略合作降了一档，价格与账期优待跟着缩水。');
    }
  });
  kitchenPriceWatchAdvance(st, day);
  /* v2.40 批次不合格自动报案：质量安全中心判不合格的批次，按供应商名对上号，
   * 进质量账等退货索赔（同一批只报一次，不动批次本身的处置）。 */
  st.batches.forEach(function (b) {
    if (!b || b.qa !== '不合格' || b.status === '销毁' || !(b.leftQty > 0)) return;
    var sup = null;
    st.suppliers.forEach(function (x) { if (x && x.name === b.supplier) sup = x; });
    if (!sup) return;
    var dup = st.supply.qualityCases.filter(function (c) { return c && c.batchId === b.id; })[0];
    if (dup) return;
    kitchenReportQualityIssue(sup.id, Math.round(b.leftQty), { batchId: b.id, reason: '批次检验不合格', day: day });
  });
  /* 断供恢复（v2.40：自然发生的断供可能顺延一天，人工通知的照原日子恢复） */
  st.supply.outages.forEach(function (o) {
    if (!o || o.state !== '断供中') return;
    if (o.auto && day === o.endDay && (o.extensions || 0) < 2 &&
        kitchenSupplyHash01(day * 104729 + o.startDay * 31) < KITCHEN_PARAMS.supply.outageClaim.extendP) {
      o.endDay += 1; o.extensions = (o.extensions || 0) + 1;
      var fwExt = kitchenFrameworkDeal(o.supId);
      if (fwExt) fwExt.outageDays = (fwExt.outageDays || 0) + 1;
      kitchenFeed(o.supName + '的断供又顺延了一天，' + kitchenFmtDate(o.endDay) + '后恢复，备选那边先顶着。');
      return;
    }
    if (day > o.endDay) {
      o.state = '已恢复';
      kitchenFeed(o.supName + '恢复供货了，' + o.inv + '又能正常订了。' + (o.claimed ? '' : '这次断供的索赔还没要，记得去要。'));
    }
  });
  /* 新断供：独家 / 关系僵 / 账期拖太长 / 质量差 / 整改中，断供都更容易找上门；
   * 战略合作伙伴更稳。默认状态概率与 v2.30 相同。 */
  st.suppliers.forEach(function (sup, i) {
    if (!sup || kitchenActiveOutage(sup.id)) return;
    var p = kitchenOutageRisk(sup);
    if (kitchenSupplyHash01(day * 7919 + i * 104729) < p) {
      var days = 2 + Math.floor(kitchenSupplyHash01(day * 31 + i * 17) * 3);
      kitchenTriggerOutage(sup.id, days, '厂里停产检修', { auto: true });
    }
  });
  /* v2.43 全球采购日结：到港 / 清关缴税 / 尾款汇兑 / 提货到仓 / 仓租与损耗。
   * 无进口单无仓库时只做配额年份滚动，不动现金（默认开局零变化）。 */
  kitchenGlobalAdvance(st, day);
}

/* ================= v2.43 全球采购与进口原料 =================
 * 海外供应商外币报价 → 海运 → 清关缴税 → 入中央厨房库存（与国内采购同一
 * 本库存账）；也可先入保税仓（提货时缴税）或海外仓（回运清关后入仓）。
 * 钱全部真账：锁汇下单付清货款 + 0.3% 手续费；敞口付两成定金，八成尾款
 * 到货时按当日汇率结，汇兑损益 = 尾款外币 ×（下单汇率 − 结算汇率），
 * 已含在尾款现金里，只记账不另收付，绝不双计。关税按清关时配额剩余拆
 * 配额内 / 超配额两段计，配额用量清关时真实累计、按自然年刷新。
 * 国内联动：同品类独家 / 专供期内不能改走进口；国内断供抢舱波及在途
 * 进口单顺延；国内涨价过线海外报价跟涨。无进口单无仓库时日结不动现金。 */
function kitchenYearOfDay(day) {
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1));
  return dt.getFullYear();
}
function kitchenGlobalEnsure(st, day) {
  if (!st.supply || typeof st.supply !== 'object') st.supply = { payables: [], deliveries: [], outages: [], emergencies: [], fraudFiled: {} };
  var g = st.supply.global;
  if (!g || typeof g !== 'object') g = st.supply.global = { orders: [], warehouses: [], withdrawals: [], quota: null, fxPnl: 0, totalDuty: 0 };
  if (!Array.isArray(g.orders)) g.orders = [];
  if (!Array.isArray(g.warehouses)) g.warehouses = [];
  if (!Array.isArray(g.withdrawals)) g.withdrawals = [];
  if (typeof g.fxPnl !== 'number') g.fxPnl = 0;
  if (typeof g.totalDuty !== 'number') g.totalDuty = 0;
  if (!g.quota || typeof g.quota !== 'object' || typeof g.quota.year !== 'number') {
    g.quota = { year: kitchenYearOfDay(typeof day === 'number' ? day : kitchenDay()), used: {} };
  }
  if (!g.quota.used || typeof g.quota.used !== 'object') g.quota.used = {};
  /* 配额按年刷新：只往前滚（快进跨年清零；读旧档 / 回看不倒滚，防串档） */
  if (typeof day === 'number') {
    var y = kitchenYearOfDay(day);
    if (y > g.quota.year) { g.quota.year = y; g.quota.used = {}; }
  }
  return g;
}
function kitchenImportItem(itemId) {
  var items = KITCHEN_PARAMS.supply.global.items;
  for (var i = 0; i < items.length; i++) if (items[i].id === itemId) return items[i];
  return null;
}
/* 汇率按日演算：锚点价 ± 约 3% 内的确定性波动，同一天永远同一个价 */
function kitchenFxRate(code, day) {
  var c = KITCHEN_PARAMS.supply.global.currencies[code];
  if (!c) return 0;
  if (typeof day !== 'number') day = kitchenDay();
  var drift = 0.018 * Math.sin(day / 23 + c.phase)
    + 0.012 * Math.sin(day / 7.3 + c.phase * 2.7)
    + (kitchenSupplyHash01(day * 7919 + c.phase * 104729) - 0.5) * 0.006;
  return Math.round(c.base * (1 + drift) * 10000) / 10000;
}
/* 国内同类原料涨过预警线，海外供应商跟着涨价 */
function kitchenImportSurcharge(item, day) {
  var rise = kitchenPriceRise(item.inv, typeof day === 'number' ? day : kitchenDay());
  return (rise && rise.risePct >= KITCHEN_PARAMS.supply.priceWatch.risePct)
    ? KITCHEN_PARAMS.supply.global.priceRiseSurcharge : 0;
}
function kitchenQuotaRemaining(st, item) {
  var g = kitchenGlobalEnsure(st);
  return Math.max(0, item.quotaPerYear - (g.quota.used[item.id] || 0));
}
/* 关税拆段：配额内低税率、超出部分加征，按货值比例摊到两段量上 */
function kitchenDutyCalc(st, item, qty, dutyBase) {
  var inQty = Math.min(qty, kitchenQuotaRemaining(st, item));
  var overQty = qty - inQty;
  var duty = qty > 0 ? Math.round(dutyBase * (inQty * item.dutyInRate + overQty * item.dutyOverRate) / qty) : 0;
  return { inQty: inQty, overQty: overQty, duty: duty, dutyBase: Math.round(dutyBase) };
}
/* 缴关税（可与提货费同笔付清）：付不出不扣配额、不放货，调用方挂待缴税重试 */
function kitchenGlobalChargeDuty(st, item, qty, dutyBase, extraFee, why, bizId, day) {
  var g = kitchenGlobalEnsure(st, day);
  var calc = kitchenDutyCalc(st, item, qty, dutyBase);
  var total = calc.duty + Math.round(extraFee || 0);
  if (total > 0 && !kitchenSpend(total, why, bizId, 'food')) return null;
  g.quota.used[item.id] = (g.quota.used[item.id] || 0) + qty;
  g.totalDuty += calc.duty;
  kitchenLedger(st, { kind: '进口关税', amount: calc.duty, day: day,
    note: item.name + ' ×' + qty + ' 关税 ' + calc.duty + '（配额内 ' + calc.inQty + ' 按 ' + Math.round(item.dutyInRate * 100) +
      '%，超配额 ' + calc.overQty + ' 按 ' + Math.round(item.dutyOverRate * 100) + '%；今年配额已用 ' + g.quota.used[item.id] + '/' + item.quotaPerYear + '）' });
  return calc;
}
/* 进口报价与国内价同屏可比：外币报价、今日汇率、运费、预计关税、到岸单价 */
function kitchenImportQuote(itemId, qty, day) {
  var st = kitchenState();
  var item = kitchenImportItem(itemId);
  if (!item) return null;
  if (typeof day !== 'number') day = kitchenDay();
  qty = Math.max(1, Math.round(+qty || 300));
  var surcharge = kitchenImportSurcharge(item, day);
  var unitFx = Math.round(item.unitFx * (1 + surcharge) * 10000) / 10000;
  var rate = kitchenFxRate(item.currency, day);
  var goodsCny = Math.round(unitFx * qty * rate);
  var freight = Math.round(item.freightPerKg * qty);
  var dutyEst = kitchenDutyCalc(st, item, qty, goodsCny + freight);
  var landed = goodsCny + freight + dutyEst.duty;
  var sup = kitchenSupplierByCat(item.cat);
  var domestic = (sup && sup.inv === item.inv) ? kitchenSupplyUnitPrice(sup, day) : kitchenSupplySpot(item.inv, day);
  var g = kitchenGlobalEnsure(st);
  return { itemId: item.id, name: item.name, inv: item.inv, cat: item.cat, origin: item.origin, supplier: item.supplier,
    currency: item.currency, unitFx: unitFx, surcharge: surcharge, rate: rate, qty: qty,
    goodsCny: goodsCny, freight: freight, dutyEst: dutyEst.duty, inQty: dutyEst.inQty, overQty: dutyEst.overQty,
    landedTotal: landed, landedUnit: Math.round(landed / qty * 100) / 100,
    domesticUnit: domestic, domesticName: (sup && sup.inv === item.inv) ? sup.name + '到手价' : '国内市价',
    diffPct: domestic > 0 ? Math.round((landed / qty / domestic - 1) * 10000) / 10000 : 0,
    shipDays: item.shipDays, customsDays: item.customsDays,
    quotaYear: g.quota.year, quotaPerYear: item.quotaPerYear,
    quotaUsed: g.quota.used[item.id] || 0, quotaRemaining: kitchenQuotaRemaining(st, item),
    dutyInRate: item.dutyInRate, dutyOverRate: item.dutyOverRate };
}
function kitchenWarehouseById(whId) {
  var g = kitchenGlobalEnsure(kitchenState());
  for (var i = 0; i < g.warehouses.length; i++) if (g.warehouses[i] && g.warehouses[i].id === whId) return g.warehouses[i];
  return null;
}
function kitchenWarehouseStockTotal(wh) {
  var n = 0;
  Object.keys(wh.stock || {}).forEach(function (k) { n += wh.stock[k] || 0; });
  return n;
}
/* 下进口单：锁汇付清 / 敞口付定金，运费下单付；直达中央厨房或先进仓库 */
function kitchenPlaceImportOrder(itemId, qty, opts) {
  var st = kitchenState();
  var g = kitchenGlobalEnsure(st);
  var item = kitchenImportItem(itemId);
  if (!item) return { ok: false, reason: '没找到这种进口原料' };
  qty = Math.round(+qty || 0);
  if (!(qty > 0)) return { ok: false, reason: '先填要订多少' };
  if (qty > KITCHEN_PARAMS.supply.global.maxOrderQty) return { ok: false, reason: '一船最多订 ' + KITCHEN_PARAMS.supply.global.maxOrderQty + '，再多港口和仓都接不住' };
  opts = opts || {};
  var fxMode = opts.fxMode === '敞口' ? '敞口' : '锁汇';
  var wh = null;
  if (opts.warehouseId) {
    wh = kitchenWarehouseById(opts.warehouseId);
    if (!wh || wh.state !== '在租') return { ok: false, reason: '这个仓没在租，先把仓租下来' };
    var inbound = g.orders.filter(function (o) { return o && o.warehouseId === wh.id && o.state === '在途'; })
      .reduce(function (n, o) { return n + o.qty; }, 0);
    if (kitchenWarehouseStockTotal(wh) + inbound + qty > wh.capacityKg) {
      return { ok: false, reason: wh.name + '放不下：仓里已有 ' + kitchenWarehouseStockTotal(wh) + '、在途 ' + inbound + '，上限 ' + wh.capacityKg };
    }
  }
  var catDeal = null;
  st.deals.forEach(function (d) { if (d && d.kind === 'exclusive' && d.state === '生效' && d.cat === item.cat) catDeal = d; });
  if (catDeal) return { ok: false, reason: item.cat + '已经独家给了' + catDeal.supName + '，合同期内不能改走进口——先把独家解了' };
  var partnerCatSup = null;
  st.suppliers.forEach(function (x) { if (x && x.partnerCat && x.cat === item.cat) partnerCatSup = x; });
  if (partnerCatSup) return { ok: false, reason: item.cat + '已经专供给了战略合作的' + partnerCatSup.name + '，不能改走进口——先把专供解了' };
  var day = kitchenDay();
  var quote = kitchenImportQuote(itemId, qty, day);
  var G = KITCHEN_PARAMS.supply.global;
  var foreignTotal = Math.round(quote.unitFx * qty * 100) / 100;
  var goodsCny = Math.round(foreignTotal * quote.rate);
  var freight = quote.freight;
  var hedgeFee = fxMode === '锁汇' ? Math.round(goodsCny * G.hedgeFeePct) : 0;
  var deposit = fxMode === '敞口' ? Math.round(goodsCny * G.openDepositPct) : 0;
  var upfront = (fxMode === '锁汇' ? goodsCny + hedgeFee : deposit) + freight;
  var _fgImp = _kitchenFounderGate('invest', quote.landedTotal, opts, '这笔进口采购');
  if (_fgImp) return _fgImp;
  var why = '进口采购 ' + item.name + ' ' + qty + ' · ' + item.supplier + '（' +
    (fxMode === '锁汇' ? '锁汇付清货款' : '敞口付两成定金') + '，含运费 ' + freight + '）';
  if (!kitchenSpend(upfront, why, item.id, 'food')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '账上现金不够付这笔进口款（' + kitchenMoney(upfront) + '）' };
  }
  st.seq++;
  var leadToWh = Math.max(3, Math.round(item.shipDays / 4));
  var shipArriveDay = day + (wh && wh.kind === '海外仓' ? leadToWh : item.shipDays);
  var order = { id: 'imp' + st.seq, itemId: item.id, name: item.name, inv: item.inv, cat: item.cat,
    supplier: item.supplier, origin: item.origin, currency: item.currency, unitFx: quote.unitFx,
    surcharge: quote.surcharge, qty: qty, foreignTotal: foreignTotal,
    foreignTail: Math.round(foreignTotal * (1 - G.openDepositPct) * 100) / 100,
    rateAtOrder: quote.rate, fxMode: fxMode, goodsCnyAtOrder: goodsCny, freight: freight,
    hedgeFee: hedgeFee, depositPaid: deposit, upfrontPaid: upfront, costCny: upfront,
    tailPaid: 0, fxPnl: 0, fxSettled: fxMode === '锁汇', duty: 0, inQty: 0, overQty: 0,
    orderDay: day, shipArriveDay: shipArriveDay,
    clearDay: wh ? 0 : shipArriveDay + item.customsDays,
    warehouseId: wh ? wh.id : '', warehouseName: wh ? wh.name : '', destKind: wh ? wh.kind : '中央厨房',
    state: '在途', delayedBy: [] };
  g.orders.push(order);
  if (g.orders.length > 300) g.orders = g.orders.filter(function (o) { return o && (o.state === '在途' || o.state === '清关中' || o.state === '待缴税'); });
  kitchenLedger(st, { kind: '进口下单', amount: upfront, note: item.supplier + ' ' + item.name + ' ×' + qty + ' @' + quote.unitFx + ' ' + item.currency +
    '，汇率 ' + quote.rate + '，' + fxMode + (fxMode === '锁汇' ? '付清（含手续费 ' + hedgeFee + '）' : '定金 ' + deposit) +
    '，运费 ' + freight + '，' + (wh ? '先入' + wh.name : '直达中央厨房') });
  kitchenFeed('向' + item.origin + '的' + item.supplier + '订了 ' + qty + ' ' + item.name + '，' +
    (fxMode === '锁汇' ? '汇率锁在 ' + quote.rate + '，货款付清' : '付了两成定金，尾款到货时按那天汇率结') +
    '，' + kitchenFmtDate(shipArriveDay) + (wh ? '到' + wh.name : '到港清关') + '。' +
    (quote.surcharge ? '国内' + item.inv + '涨价，海外报价也跟涨了 ' + Math.round(quote.surcharge * 100) + '%。' : ''));
  kitchenSupplyBump();
  return { ok: true, order: order, quote: quote };
}
/* 敞口尾款结算：按结算日汇率付清，汇兑损益真入账（已含在尾款现金里） */
function kitchenGlobalSettleFx(st, order, day) {
  if (order.fxSettled) return 0;
  var g = kitchenGlobalEnsure(st, day);
  var rateNow = kitchenFxRate(order.currency, day);
  var tailCny = Math.round(order.foreignTail * rateNow);
  var pnl = Math.round(order.foreignTail * (order.rateAtOrder - rateNow));
  order.fxSettled = true; order.rateAtSettle = rateNow; order.fxPnl = pnl; order.tailPaid = tailCny;
  order.costCny = (order.costCny || 0) + tailCny;
  g.fxPnl += pnl;
  if (!kitchenSpend(tailCny, '进口尾款 ' + order.name + ' · ' + order.supplier + '（汇率 ' + order.rateAtOrder + ' → ' + rateNow + '）', order.itemId, 'food')) {
    st.supply.payables.push({ id: 'pay' + (++st.seq), supId: '', supName: order.supplier, orderId: order.id,
      amount: tailCny, dueDay: day, state: '待付', lateFee: 0, note: order.name + '进口尾款' });
    kitchenFeed(order.name + '的尾款 ' + kitchenMoney(tailCny) + ' 现金不够付，先挂账，' + order.supplier + '那边催着结。');
  }
  kitchenLedger(st, { kind: '汇兑损益', amount: pnl, day: day,
    note: order.name + '尾款 ' + order.foreignTail + ' ' + order.currency + '，汇率 ' + order.rateAtOrder + ' → ' + rateNow +
      '，汇兑' + (pnl >= 0 ? '赚' : '亏') + ' ' + Math.abs(pnl) + '（已含在尾款 ' + tailCny + ' 里，不另收付）' });
  if (pnl !== 0) kitchenFeed(order.name + '尾款结清：汇率从 ' + order.rateAtOrder + ' 走到 ' + rateNow + '，这笔汇兑' +
    (pnl > 0 ? '赚了 ' + kitchenMoney(pnl) : '亏了 ' + kitchenMoney(-pnl)) + '。');
  return tailCny;
}
/* 租仓：首月租金先付，之后每 30 天日结续付；退租要仓里没货、没在途单 */
function kitchenRentWarehouse(optionId) {
  var st = kitchenState();
  var g = kitchenGlobalEnsure(st);
  var opt = null;
  KITCHEN_PARAMS.supply.global.warehouses.forEach(function (w) { if (w.id === optionId) opt = w; });
  if (!opt) return { ok: false, reason: '没找到这个仓' };
  var exist = g.warehouses.filter(function (w) { return w && w.optionId === opt.id && w.state === '在租'; })[0];
  if (exist) return { ok: false, reason: opt.name + '已经在租了' };
  if (!kitchenSpend(opt.rentMonthly, '租仓首月租金 · ' + opt.name, opt.id, 'food')) {
    return { ok: false, reason: '账上现金不够付首月租金（' + kitchenMoney(opt.rentMonthly) + '）' };
  }
  var day = kitchenDay();
  st.seq++;
  var wh = { id: 'wh' + st.seq, optionId: opt.id, name: opt.name, kind: opt.kind, city: opt.city,
    rentMonthly: opt.rentMonthly, capacityKg: opt.capacityKg, lossRate: opt.lossRate,
    stock: {}, stockCost: {}, startDay: day, nextRentDay: day + 30, arrears: false, rentWarned: false, state: '在租' };
  g.warehouses.push(wh);
  kitchenLedger(st, { kind: '租仓', amount: opt.rentMonthly, note: opt.name + '（' + opt.kind + '，上限 ' + opt.capacityKg + '）首月租金' });
  kitchenFeed(opt.name + '租下来了：月租 ' + kitchenMoney(opt.rentMonthly) + '，能囤 ' + opt.capacityKg + '。' + opt.note + '。');
  kitchenSupplyBump();
  return { ok: true, warehouse: wh };
}
function kitchenEndWarehouse(whId) {
  var st = kitchenState();
  var g = kitchenGlobalEnsure(st);
  var wh = kitchenWarehouseById(whId);
  if (!wh || wh.state !== '在租') return { ok: false, reason: '这个仓没在租' };
  if (kitchenWarehouseStockTotal(wh) > 0) return { ok: false, reason: wh.name + '里还有货，先提完再退租' };
  if (g.orders.some(function (o) { return o && o.warehouseId === wh.id && o.state === '在途'; })) {
    return { ok: false, reason: '还有进口单在往' + wh.name + '的路上，先等货到' };
  }
  wh.state = '已退租'; wh.endDay = kitchenDay();
  kitchenLedger(st, { kind: '退仓', amount: 0, note: wh.name + '退租（当月租金不退）' });
  kitchenFeed(wh.name + '退租了，当月租金不退，往后不用再付。');
  kitchenSupplyBump();
  return { ok: true, warehouse: wh };
}
/* 提货入中央厨房：保税仓提货时缴关税、次日到仓；海外仓先付回运费，
 * 整船发回清关缴税后到仓。提货损耗真实扣量，占用资金随提货释放。 */
function kitchenWithdrawWarehouse(whId, itemId, qty) {
  var st = kitchenState();
  var g = kitchenGlobalEnsure(st);
  var wh = kitchenWarehouseById(whId);
  var item = kitchenImportItem(itemId);
  if (!wh || wh.state !== '在租') return { ok: false, reason: '这个仓没在租' };
  if (!item) return { ok: false, reason: '没找到这种进口原料' };
  qty = Math.round(+qty || 0);
  if (!(qty > 0)) return { ok: false, reason: '先填要提多少' };
  var have = (wh.stock && wh.stock[itemId]) || 0;
  if (qty > have) return { ok: false, reason: wh.name + '里只有 ' + have + ' ' + item.name + '，提不了 ' + qty };
  if (wh.arrears) return { ok: false, reason: wh.name + '租金欠着，仓方不放货，先把租金付上' };
  var day = kitchenDay();
  var portionCost = have > 0 ? Math.round(((wh.stockCost && wh.stockCost[itemId]) || 0) * qty / have) : 0;
  var handling = Math.round(qty * KITCHEN_PARAMS.supply.global.handlingPerKg);
  var lossQty = Math.round(qty * (wh.lossRate || 0));
  var netQty = qty - lossQty;
  var dutyCalc = null, freightHome = 0;
  if (wh.kind === '保税仓') {
    dutyCalc = kitchenGlobalChargeDuty(st, item, qty, portionCost, handling,
      '保税仓提货关税与操作费 · ' + item.name + ' ' + qty + '（' + wh.name + '）', item.id, day);
    if (!dutyCalc) return { ok: false, reason: '账上现金不够缴这批货的关税和操作费，货先留在保税仓' };
    kitchenLedger(st, { kind: '提货费', amount: handling, note: wh.name + '提 ' + item.name + ' ×' + qty + ' 操作费' });
  } else {
    freightHome = Math.round(qty * item.freightPerKg * 0.9);
    if (!kitchenSpend(freightHome + handling, '海外仓回运费与操作费 · ' + item.name + ' ' + qty + '（' + wh.name + '发回）', item.id, 'food')) {
      return { ok: false, reason: '账上现金不够付回运费（' + kitchenMoney(freightHome + handling) + '）' };
    }
    kitchenLedger(st, { kind: '回运费', amount: freightHome + handling, note: wh.name + '发回 ' + item.name + ' ×' + qty + '，运费 ' + freightHome + ' + 操作费 ' + handling });
  }
  wh.stock[itemId] = have - qty;
  wh.stockCost[itemId] = Math.max(0, ((wh.stockCost && wh.stockCost[itemId]) || 0) - portionCost);
  st.seq++;
  var wd = { id: 'wd' + st.seq, warehouseId: wh.id, warehouseName: wh.name, kind: wh.kind,
    itemId: item.id, name: item.name, inv: item.inv, qty: qty, lossQty: lossQty, netQty: netQty,
    portionCost: portionCost, handling: handling, freightHome: freightHome,
    duty: dutyCalc ? dutyCalc.duty : 0, inQty: dutyCalc ? dutyCalc.inQty : 0, overQty: dutyCalc ? dutyCalc.overQty : 0,
    withdrawDay: day,
    arriveDay: wh.kind === '保税仓' ? day + 1 : 0,
    clearDay: wh.kind === '海外仓' ? day + item.shipDays + item.customsDays : 0,
    state: wh.kind === '保税仓' ? '提货在途' : '回运清关中' };
  g.withdrawals.push(wd);
  kitchenLedger(st, { kind: '仓库提货', amount: 0, note: wh.name + '提 ' + item.name + ' ×' + qty + '，损耗 ' + lossQty + '，净 ' + netQty + ' 入中央厨房' });
  kitchenFeed('从' + wh.name + '提了 ' + qty + ' ' + item.name + (lossQty ? '，损耗 ' + lossQty : '') + '，净 ' + netQty + ' ' +
    (wh.kind === '保税仓' ? '明天入中央厨房，关税缴了 ' + kitchenMoney(wd.duty)
      : kitchenFmtDate(wd.clearDay) + '清关后入中央厨房，关税到时再缴') + '。');
  kitchenSupplyBump();
  return { ok: true, withdrawal: wd, duty: wd.duty, lossQty: lossQty, netQty: netQty, fee: handling + freightHome };
}
/* 全球采购日结：断供抢舱顺延 / 到仓 / 清关缴税入库 / 提货到仓 / 仓租损耗 */
function kitchenGlobalAdvance(st, day) {
  var g = kitchenGlobalEnsure(st, day);
  /* 国内同品类断供：大家抢舱抢港，在途进口单顺延（一次断供只顺延一次） */
  st.supply.outages.forEach(function (o) {
    if (!o || o.state !== '断供中' || o.endDay < day) return;
    g.orders.forEach(function (ord) {
      if (!ord || ord.state !== '在途' || ord.cat !== o.cat) return;
      if (!Array.isArray(ord.delayedBy)) ord.delayedBy = [];
      if (ord.delayedBy.indexOf(o.id) >= 0) return;
      ord.delayedBy.push(o.id);
      ord.shipArriveDay += KITCHEN_PARAMS.supply.global.outageDelayDays;
      if (ord.clearDay) ord.clearDay += KITCHEN_PARAMS.supply.global.outageDelayDays;
      kitchenFeed(o.supName + '断供，港口舱位一下紧了：' + ord.name + '这船顺延 ' +
        KITCHEN_PARAMS.supply.global.outageDelayDays + ' 天，' + kitchenFmtDate(ord.shipArriveDay) + '才到。');
    });
  });
  g.orders.forEach(function (ord) {
    if (!ord) return;
    var item = kitchenImportItem(ord.itemId);
    if (!item) return;
    if (ord.state === '在途' && day >= ord.shipArriveDay) {
      if (ord.warehouseId) {
        kitchenGlobalSettleFx(st, ord, day); // 入仓即结尾款；直达的等清关日再结
        var wh = kitchenWarehouseById(ord.warehouseId);
        if (wh && wh.state === '在租') {
          wh.stock[ord.itemId] = (wh.stock[ord.itemId] || 0) + ord.qty;
          wh.stockCost[ord.itemId] = (wh.stockCost[ord.itemId] || 0) + (ord.costCny || 0);
          ord.state = '已入仓'; ord.arriveDay = day;
          kitchenLedger(st, { kind: '进口入仓', amount: ord.costCny || 0, day: day,
            note: ord.name + ' ×' + ord.qty + ' 入' + wh.name + '，占用资金 ' + (ord.costCny || 0) + (wh.kind === '保税仓' ? '（关税提货时再缴）' : '') });
          kitchenFeed(ord.name + '到' + wh.name + '了：' + ord.qty + ' 囤进仓，压着 ' + kitchenMoney(ord.costCny) + ' 现金' +
            (wh.kind === '保税仓' ? '，关税等提货时再缴。' : '，要用时整船发回。'));
          return;
        }
        ord.warehouseId = ''; ord.destKind = '中央厨房'; ord.clearDay = day + item.customsDays; // 仓退了改直达清关
      }
      ord.state = '清关中';
      kitchenFeed(ord.name + '到港了，进海关查验，' + kitchenFmtDate(ord.clearDay) + '清关完入中央厨房。');
    }
    if ((ord.state === '清关中' || ord.state === '待缴税') && day >= ord.clearDay) {
      kitchenGlobalSettleFx(st, ord, day);
      if (!ord.dutyBase) ord.dutyBase = Math.round(ord.foreignTotal * kitchenFxRate(ord.currency, day) + ord.freight);
      var calc = kitchenGlobalChargeDuty(st, item, ord.qty, ord.dutyBase, 0,
        '进口关税 · ' + ord.name + ' ' + ord.qty + '（' + ord.supplier + '）', ord.itemId, day);
      if (!calc) {
        if (ord.state !== '待缴税') kitchenFeed(ord.name + '清关卡住了：关税现金不够缴，货扣在海关，先把钱凑上。');
        ord.state = '待缴税';
        return;
      }
      ord.duty = calc.duty; ord.inQty = calc.inQty; ord.overQty = calc.overQty;
      ord.state = '已入库'; ord.arriveDay = day;
      ord.landedUnit = Math.round(((ord.costCny || 0) + calc.duty) / ord.qty * 100) / 100;
      kitchenSupplyAddStock(ord.inv, ord.qty);
      kitchenLedger(st, { kind: '进口入库', amount: (ord.costCny || 0) + calc.duty, day: day,
        note: ord.name + ' ×' + ord.qty + ' 清关入中央厨房（按' + ord.inv + '入库），到岸单价 ' + ord.landedUnit + '，关税 ' + calc.duty });
      kitchenFeed(ord.name + '清关入库了：' + ord.qty + ' 按' + ord.inv + '入中央厨房，到岸单价 ' + ord.landedUnit + ' 元，关税缴了 ' + kitchenMoney(calc.duty) +
        (calc.overQty ? '（其中 ' + calc.overQty + ' 超配额按加征税率）' : '') + '。');
    }
  });
  g.withdrawals.forEach(function (wd) {
    if (!wd) return;
    var item = kitchenImportItem(wd.itemId);
    if (!item) return;
    if (wd.state === '提货在途' && day >= wd.arriveDay) {
      wd.state = '已入中央厨房';
      kitchenSupplyAddStock(wd.inv, wd.netQty);
      kitchenFeed(wd.warehouseName + '提的 ' + wd.netQty + ' ' + wd.name + '入中央厨房了，按' + wd.inv + '入库。');
    }
    if ((wd.state === '回运清关中' || wd.state === '待缴税') && day >= wd.clearDay) {
      if (!wd.dutyBase) wd.dutyBase = Math.round(wd.qty * item.unitFx * kitchenFxRate(item.currency, day) + wd.freightHome);
      var calc = kitchenGlobalChargeDuty(st, item, wd.qty, wd.dutyBase, 0,
        '进口关税 · ' + wd.name + ' ' + wd.qty + '（' + wd.warehouseName + '发回）', wd.itemId, day);
      if (!calc) {
        if (wd.state !== '待缴税') kitchenFeed(wd.name + '回运清关卡住了：关税现金不够缴，货扣在海关。');
        wd.state = '待缴税';
        return;
      }
      wd.duty = calc.duty; wd.inQty = calc.inQty; wd.overQty = calc.overQty;
      wd.state = '已入中央厨房';
      kitchenSupplyAddStock(wd.inv, wd.netQty);
      kitchenLedger(st, { kind: '进口入库', amount: wd.portionCost + wd.freightHome + calc.duty, day: day,
        note: wd.warehouseName + '发回 ' + wd.name + ' 净 ' + wd.netQty + ' 清关入中央厨房，关税 ' + calc.duty });
      kitchenFeed(wd.warehouseName + '发回的 ' + wd.netQty + ' ' + wd.name + '清关入库了，关税缴了 ' + kitchenMoney(calc.duty) + '。');
    }
  });
  /* 仓租每 30 天续付 + 仓储自然损耗；付不出欠租、仓方不放货 */
  g.warehouses.forEach(function (wh) {
    if (!wh || wh.state !== '在租') return;
    var guard = 0;
    while (day >= wh.nextRentDay && guard < 24) {
      guard++;
      if (!kitchenSpend(wh.rentMonthly, '仓租 · ' + wh.name, wh.optionId, 'food')) {
        wh.arrears = true;
        if (!wh.rentWarned) { wh.rentWarned = true; kitchenFeed(wh.name + '租金到期没付出来，仓方说再拖就不放货了。'); }
        break;
      }
      wh.arrears = false; wh.rentWarned = false;
      wh.nextRentDay += 30;
      kitchenLedger(st, { kind: '仓租', amount: wh.rentMonthly, day: day, note: wh.name + '月租续付' });
      Object.keys(wh.stock || {}).forEach(function (itemId) {
        var have = wh.stock[itemId] || 0;
        var loss = Math.floor(have * KITCHEN_PARAMS.supply.global.shrinkPerMonth);
        if (loss <= 0) return;
        var costLoss = have > 0 ? Math.round(((wh.stockCost && wh.stockCost[itemId]) || 0) * loss / have) : 0;
        wh.stock[itemId] = have - loss;
        wh.stockCost[itemId] = Math.max(0, ((wh.stockCost && wh.stockCost[itemId]) || 0) - costLoss);
        var it = kitchenImportItem(itemId);
        kitchenLedger(st, { kind: '仓储损耗', amount: costLoss, day: day,
          note: wh.name + '里' + (it ? it.name : itemId) + '自然损耗 ' + loss + '，货值少了 ' + costLoss + '（不另付现金）' });
        kitchenFeed(wh.name + '盘仓：' + (it ? it.name : itemId) + '干耗破损少了 ' + loss + '，囤货就是有损耗。');
      });
    }
  });
}
/* 界面与外部读口：汇率、进口报价与国内价、配额、在途单、仓库与占用资金 */
function kitchenGlobalOverview() {
  var st = kitchenState();
  var g = kitchenGlobalEnsure(st);
  var day = kitchenDay();
  var G = KITCHEN_PARAMS.supply.global;
  return {
    day: day,
    fx: Object.keys(G.currencies).map(function (code) {
      var rate = kitchenFxRate(code, day), rate7 = kitchenFxRate(code, day - 7);
      return { code: code, name: G.currencies[code].name, symbol: G.currencies[code].symbol,
        rate: rate, change7dPct: rate7 > 0 ? Math.round((rate / rate7 - 1) * 10000) / 10000 : 0 };
    }),
    items: G.items.map(function (item) { return kitchenImportQuote(item.id, 300, day); }),
    quotaYear: g.quota.year,
    orders: g.orders.filter(function (o) { return o && (o.state === '在途' || o.state === '清关中' || o.state === '待缴税'); }),
    withdrawals: g.withdrawals.filter(function (w) { return w && w.state !== '已入中央厨房'; }),
    warehouses: g.warehouses.filter(function (w) { return w && w.state === '在租'; }).map(function (wh) {
      var stock = Object.keys(wh.stock || {}).filter(function (k) { return wh.stock[k] > 0; }).map(function (itemId) {
        var it = kitchenImportItem(itemId);
        var qty = wh.stock[itemId], cost = (wh.stockCost && wh.stockCost[itemId]) || 0;
        return { itemId: itemId, name: it ? it.name : itemId, qty: qty, cost: cost,
          avgCost: qty > 0 ? Math.round(cost / qty * 100) / 100 : 0 };
      });
      return { id: wh.id, optionId: wh.optionId, name: wh.name, kind: wh.kind, city: wh.city,
        rentMonthly: wh.rentMonthly, capacityKg: wh.capacityKg, nextRentDay: wh.nextRentDay,
        arrears: !!wh.arrears, stock: stock, stockTotal: kitchenWarehouseStockTotal(wh),
        stockValue: stock.reduce(function (n, s) { return n + s.cost; }, 0) };
    }),
    warehouseOptions: G.warehouses.map(function (opt) {
      return { id: opt.id, name: opt.name, kind: opt.kind, city: opt.city, rentMonthly: opt.rentMonthly,
        capacityKg: opt.capacityKg, note: opt.note,
        rented: g.warehouses.some(function (w) { return w && w.optionId === opt.id && w.state === '在租'; }) };
    }),
    fxPnl: g.fxPnl, totalDuty: g.totalDuty,
  };
}

/* ================= v2.46 供应链深化二期 =================
 * ① 排产分配：产能上限 / 利用率沿用 kitchenCapacityPlan，扩产沿用 v2.28
 *    报价→审批→施工→产能落地，本期只加「产能不够时各店分多少」：均衡
 *    排产按订货比例分，重点门店优先保重点店、余下再按比例分；缺口默认
 *    照旧缺货，玩家开了门店自制补缺才按份真扣自制加价并消掉对应缺货。
 * ② 冷链温控：当日批次按在路 / 迟到时长记温度，超 8℃ 报警，超温增量
 *    损耗（排班损耗之外的那部分）按份值真扣、批次余量同步扣减，不双计；
 *    温控设备投入真扣 + 月维护，降车厢温度并降排班损耗率。
 * ③ 供应商分级：综合分 = 质量分×45% + 准时率×30% + 关系×25% − 记过×5，
 *    ≥90 A 级、≥75 B 级、以下 C 级。账期与到货先后按当前等级算
 *    （v2.47：A 账期多 7 天到货快 1 天、B 照谈好的、C 账期少 7 天
 *    到货慢 1 天），打底数预先扣掉等级加成，开局价格账期现金
 *    零变化；审核间隔 A 90 / B 60 / C 30 天，C 级审核收检验费
 *    并走既有整改 / 淘汰。升降级全留痕可查。
 * 日界入口 kitchenV246Tick(st, day)：同日幂等，已挂在 kitchenAdvanceOneDay
 * 末尾，集成组在 sim 日界再调一次也不会重复结算。 */
function kitchenGradeScore(sup) {
  var G = KITCHEN_PARAMS.v246.grade;
  if (!sup) return 0;
  var s = (sup.qualityScore || 90) * G.scoreQuality + (sup.onTime || 95) * G.scoreOnTime +
    (sup.rel || 0) * G.scoreRel - (sup.strikes || 0) * G.strikePenalty;
  return Math.round(kitchenClamp(s, 0, 100) * 10) / 10;
}
function kitchenGradeOf(score) {
  var G = KITCHEN_PARAMS.v246.grade;
  return score >= G.lineA ? 'A' : score >= G.lineB ? 'B' : 'C';
}
function kitchenV246Ensure(st) {
  if (!st.v246 || typeof st.v246 !== 'object') st.v246 = {};
  var v = st.v246;
  if (!v.prod || typeof v.prod !== 'object') v.prod = {};       // kitchenId -> {mode, priorityStoreIds, selfMake}
  if (!Array.isArray(v.prodRecords)) v.prodRecords = [];        // 每日排产分配与自制补缺留痕
  if (!v.cold || typeof v.cold !== 'object') v.cold = { level: 0, records: [], alarms: [], lastUpkeepDay: 0 };
  if (typeof v.cold.level !== 'number') v.cold.level = 0;
  if (!Array.isArray(v.cold.records)) v.cold.records = [];
  if (!Array.isArray(v.cold.alarms)) v.cold.alarms = [];
  if (typeof v.cold.lastUpkeepDay !== 'number') v.cold.lastUpkeepDay = 0;
  if (!v.grades || typeof v.grades !== 'object') v.grades = {}; // supId -> 分级档案
  if (typeof v._day !== 'number') v._day = -1;
  /* 分级档案懒补齐：首次见到这家（或淘汰换了备选）按当时等级
   * 定级，打底账期/到货天数预先扣掉等级加成，实际待遇与定级
   * 前分毫不差（开局零变化）；老档已有档案的按原开局等级折算
   * 一次打底数，实际账期/到货不变，之后待遇只看当前等级。
   * 现款现货不折算。折算只做一次（absV 标记），不回放历史。 */
  (st.suppliers || []).forEach(function (sup) {
    if (!sup || !sup.id) return;
    var rec = v.grades[sup.id];
    if (!rec || rec.generation !== (sup.generation || 1)) {
      var score = kitchenGradeScore(sup);
      var grade = kitchenGradeOf(score);
      var day = kitchenDay();
      /* 档案整个没了但打底数已折过（termsBaseDays 在）就不再折第二遍 */
      var alreadyFolded = !rec && typeof sup.termsBaseDays === 'number';
      if (!alreadyFolded) {
        if (typeof sup.termsDays !== 'number') sup.termsDays = KITCHEN_PARAMS.supply.baseTermsDays;
        sup.termsBaseDays = sup.termsDays === 0 ? 0
          : sup.termsDays - KITCHEN_PARAMS.v246.grade.termsOffset[grade];
        sup.leadBaseDays = KITCHEN_PARAMS.supply.leadDays - KITCHEN_PARAMS.v246.grade.leadOffset[grade];
      }
      v.grades[sup.id] = {
        supId: sup.id, generation: sup.generation || 1, grade: grade, baseGrade: grade, absV: 1,
        score: score, sinceDay: day, nextReviewDay: day + KITCHEN_PARAMS.v246.grade.reviewDays,
        nextAuditDay: day + KITCHEN_PARAMS.v246.grade.auditDays[grade],
        history: [{ day: day, from: '', to: grade, score: score, why: rec ? '备选供应商顶上，按新名册定级' : '按现有质量、准时与关系定级' }],
        audits: [],
      };
    } else if (!rec.absV) {
      var baseGrade = rec.baseGrade || rec.grade;
      /* 旧档 termsDays 是谈好的账期、实际账期另加升降差；折算后
       * termsDays 直接就是实际账期，数值与旧口径实际账期一致。 */
      if (typeof sup.termsDays !== 'number') sup.termsDays = KITCHEN_PARAMS.supply.baseTermsDays;
      sup.termsBaseDays = sup.termsDays === 0 ? 0
        : sup.termsDays - (KITCHEN_PARAMS.v246.grade.termsOffset[baseGrade] || 0);
      if (sup.termsDays !== 0) {
        sup.termsDays = Math.max(1, sup.termsBaseDays + (KITCHEN_PARAMS.v246.grade.termsOffset[rec.grade] || 0));
      }
      /* 打底到货天数是新字段，折算时按原开局等级定死，不认中途补的缺省值 */
      sup.leadBaseDays = KITCHEN_PARAMS.supply.leadDays - (KITCHEN_PARAMS.v246.grade.leadOffset[baseGrade] || 0);
      rec.absV = 1;
    }
    if (typeof sup.leadBaseDays !== 'number') sup.leadBaseDays = KITCHEN_PARAMS.supply.leadDays;
    if (typeof sup.termsBaseDays !== 'number') sup.termsBaseDays = sup.termsDays || 0;
  });
  return v;
}
function kitchenGradeRec(sup) {
  if (!sup) return null;
  return kitchenV246Ensure(kitchenState()).grades[sup.id] || null;
}
/* 当前等级的待遇增减（v2.47 绝对待遇）：只看现在是什么级，
 * 不看开局是什么级。两家同级、谈好的账期一样，待遇就一样。 */
function kitchenGradeTermsOffset(sup) {
  var rec = kitchenGradeRec(sup);
  if (!rec) return 0;
  return KITCHEN_PARAMS.v246.grade.termsOffset[rec.grade] || 0;
}
function kitchenGradeLeadOffset(sup) {
  var rec = kitchenGradeRec(sup);
  if (!rec) return 0;
  return KITCHEN_PARAMS.v246.grade.leadOffset[rec.grade] || 0;
}
/* 重评一家：分数变了才动等级，升降留痕并报信；新等级的待遇随即在账期 / 到货上生效 */
function kitchenRegradeSupplier(supId, why, day) {
  var st = kitchenState();
  var v = kitchenV246Ensure(st);
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  day = typeof day === 'number' ? day : kitchenDay();
  var rec = v.grades[sup.id];
  var score = kitchenGradeScore(sup);
  var grade = kitchenGradeOf(score);
  rec.score = score;
  rec.nextReviewDay = day + KITCHEN_PARAMS.v246.grade.reviewDays;
  if (grade === rec.grade) return { ok: true, changed: false, grade: grade, score: score };
  var from = rec.grade;
  rec.grade = grade; rec.sinceDay = day;
  kitchenApplyGradeTerms(sup); // 实际账期按新等级重算（现款不动）
  rec.nextAuditDay = Math.min(rec.nextAuditDay || (day + 999), day + KITCHEN_PARAMS.v246.grade.auditDays[grade]);
  var reason = why || ('质量分 ' + sup.qualityScore + '、准时率 ' + sup.onTime + '%、关系 ' + sup.rel + (sup.strikes ? '、记过 ' + sup.strikes + ' 次' : ''));
  rec.history.push({ day: day, from: from, to: grade, score: score, why: reason });
  if (rec.history.length > 50) rec.history.splice(0, rec.history.length - 50);
  kitchenLedger(st, { kind: '供应商定级', supplierId: sup.id, amount: 0, day: day,
    note: sup.name + '由 ' + from + ' 级变为 ' + grade + ' 级（综合 ' + score + ' 分：' + reason + '）' });
  kitchenFeed(sup.name + (grade < from ? '升到 ' : '降到 ') + grade + ' 级了（综合 ' + score + ' 分）。' +
    (grade === 'A' ? '往后账期更宽松、排产优先，审核也少查。'
      : grade === 'C' ? '账期收紧、排产靠后，审核勤查——先下整改通知，改不好就换备选。'
      : '账期与排产照常，审核按 B 级的节奏来。'));
  kitchenSupplyBump();
  return { ok: true, changed: true, from: from, grade: grade, score: score };
}
function kitchenSupplierGrades() {
  var st = kitchenState();
  var v = kitchenV246Ensure(st);
  return st.suppliers.filter(Boolean).map(function (sup) {
    var rec = v.grades[sup.id];
    var Q = KITCHEN_PARAMS.supply.quality;
    return {
      id: sup.id, name: sup.name, cat: sup.cat, grade: rec.grade, baseGrade: rec.baseGrade,
      score: kitchenGradeScore(sup), qualityScore: sup.qualityScore, onTime: sup.onTime,
      rel: sup.rel, strikes: sup.strikes || 0, sinceDay: rec.sinceDay,
      termsOffset: kitchenGradeTermsOffset(sup), leadOffset: kitchenGradeLeadOffset(sup),
      termsDelta: kitchenGradeTermsOffset(sup), leadDelta: kitchenGradeLeadOffset(sup), // 旧读口名保留，数值已是当前等级待遇
      gradeTerms: kitchenGradeTermsDays(sup), baseTermsDays: sup.termsBaseDays,
      leadDays: kitchenLeadDays(sup),
      effectiveTerms: kitchenEffectiveTerms(sup), nextAuditDay: rec.nextAuditDay,
      auditDays: KITCHEN_PARAMS.v246.grade.auditDays[rec.grade],
      rectifyUntil: sup.rectifyUntil || 0,
      canRectify: rec.grade === 'C' && !(sup.rectifyUntil >= kitchenDay()),
      canEliminate: (sup.strikes || 0) >= Q.eliminateStrikes || (sup.qualityScore || 90) < Q.eliminateQualityLine || (sup.rel || 0) < KITCHEN_PARAMS.supply.relRefuseLine,
      history: rec.history.slice(), audits: rec.audits.slice(),
    };
  });
}
/* C 级整改：走既有整改（验收费、30 天、验收消记过），只加分级门槛 */
function kitchenGradeRectify(supId) {
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  var rec = kitchenGradeRec(sup);
  if (!rec || rec.grade !== 'C') return { ok: false, reason: sup.name + '现在是 ' + (rec ? rec.grade : '—') + ' 级，没到限期整改的地步' };
  return kitchenDemandRectification(supId);
}
/* ---- 排产分配 ---- */
function kitchenProdCfg(kitchenId) {
  var v = kitchenV246Ensure(kitchenState());
  if (!v.prod[kitchenId]) v.prod[kitchenId] = { mode: '均衡排产', priorityStoreIds: [], selfMake: false };
  var c = v.prod[kitchenId];
  if (KITCHEN_PARAMS.v246.prodModes.indexOf(c.mode) < 0) c.mode = '均衡排产';
  if (!Array.isArray(c.priorityStoreIds)) c.priorityStoreIds = [];
  c.selfMake = !!c.selfMake;
  return c;
}
function kitchenSetProdPlan(kitchenId, mode, priorityStoreIds, selfMake) {
  var k = kitchenById(kitchenId);
  if (!k) return { ok: false, reason: '找不到这座厂' };
  if (mode != null && KITCHEN_PARAMS.v246.prodModes.indexOf(mode) < 0) return { ok: false, reason: '排产只能选' + KITCHEN_PARAMS.v246.prodModes.join(' / ') };
  var c = kitchenProdCfg(kitchenId);
  if (mode != null) c.mode = mode;
  if (Array.isArray(priorityStoreIds)) c.priorityStoreIds = priorityStoreIds.slice();
  if (typeof selfMake === 'boolean') c.selfMake = selfMake;
  kitchenFeed(k.name + '排产改了：' + c.mode + (c.mode === '重点门店优先' && c.priorityStoreIds.length ? '（重点保 ' + c.priorityStoreIds.length + ' 家店）' : '') +
    (c.selfMake ? '；产能不够的份数由门店自己补，多的成本算厂里的账。' : '；产能不够就缺货，不让门店自己补。'));
  kitchenSupplyBump();
  return { ok: true, plan: kitchenProdPlan(kitchenId) };
}
/* 当日排产：产能上限、利用率、各店分到多少、缺多少（分到总和恒 = min(订货, 产能)） */
function kitchenProdPlan(kitchenId) {
  var k = kitchenById(kitchenId);
  if (!k) return null;
  var cfg = kitchenProdCfg(kitchenId);
  var covered = k.state === '投产' ? kitchenCoveredStores(k) : [];
  var demand = covered.reduce(function (n, x) { return n + x.demand; }, 0);
  var capacity = kitchenEffectiveCapacity(k);
  var output = Math.min(demand, capacity);
  var alloc = {};
  covered.forEach(function (x) { alloc[x.store.id] = 0; });
  if (demand > 0 && output > 0) {
    if (cfg.mode === '重点门店优先' && cfg.priorityStoreIds.length) {
      var remain = output;
      covered.forEach(function (x) {
        if (cfg.priorityStoreIds.indexOf(x.store.id) >= 0 && remain > 0) {
          alloc[x.store.id] = Math.min(x.demand, remain); remain -= alloc[x.store.id];
        }
      });
      var restDemand = covered.reduce(function (n, x) { return n + (cfg.priorityStoreIds.indexOf(x.store.id) >= 0 ? 0 : x.demand); }, 0);
      if (remain > 0 && restDemand > 0) covered.forEach(function (x) {
        if (cfg.priorityStoreIds.indexOf(x.store.id) < 0) alloc[x.store.id] = Math.floor(remain * x.demand / restDemand);
      });
    } else {
      covered.forEach(function (x) { alloc[x.store.id] = Math.floor(output * x.demand / demand); });
    }
    /* 取整余数按订货大到小补齐，分到总和与产出分毫不差 */
    var given = covered.reduce(function (n, x) { return n + alloc[x.store.id]; }, 0);
    var sorted = covered.slice().sort(function (a, b) { return b.demand - a.demand; });
    for (var i = 0; given < output && sorted.length; i = (i + 1) % sorted.length) {
      var x2 = sorted[i];
      if (cfg.mode === '重点门店优先' && cfg.priorityStoreIds.length &&
          cfg.priorityStoreIds.indexOf(x2.store.id) < 0 &&
          sorted.some(function (y) { return cfg.priorityStoreIds.indexOf(y.store.id) >= 0 && alloc[y.store.id] < y.demand; })) continue;
      if (alloc[x2.store.id] < x2.demand) { alloc[x2.store.id]++; given++; }
      else if (sorted.every(function (y) { return alloc[y.store.id] >= y.demand; })) break;
    }
  }
  var stores = covered.map(function (x) {
    return { storeId: x.store.id, storeName: x.store.name || ('店 ' + x.store.id), demand: x.demand,
      allocated: alloc[x.store.id] || 0, shortfall: Math.max(0, x.demand - (alloc[x.store.id] || 0)),
      priority: cfg.priorityStoreIds.indexOf(x.store.id) >= 0 };
  });
  var shortfall = Math.max(0, demand - capacity);
  return {
    kitchenId: k.id, kitchenName: k.name, state: k.state, mode: cfg.mode, selfMake: cfg.selfMake,
    priorityStoreIds: cfg.priorityStoreIds.slice(), demand: demand, capacity: capacity,
    utilization: capacity > 0 ? Math.round(demand / capacity * 1000) / 1000 : 0,
    output: output, shortfall: shortfall, stores: stores,
    selfMakeUnitCost: Math.round(kitchenPortionValue() * KITCHEN_PARAMS.v246.selfMakePremium * 100) / 100,
    expand: kitchenExpandOptions(kitchenId),
  };
}
/* ---- 冷链温控 ---- */
function kitchenColdEquip() {
  var v = kitchenV246Ensure(kitchenState());
  var cur = KITCHEN_PARAMS.v246.coldEquip[v.cold.level] || KITCHEN_PARAMS.v246.coldEquip[0];
  var next = KITCHEN_PARAMS.v246.coldEquip[v.cold.level + 1] || null;
  return { level: v.cold.level, current: cur, next: next, limitC: KITCHEN_PARAMS.v246.coldLimitC,
    records: v.cold.records.slice(-30), alarms: v.cold.alarms.slice(-20) };
}
function kitchenInvestColdEquip() {
  var st = kitchenState();
  var v = kitchenV246Ensure(st);
  var next = KITCHEN_PARAMS.v246.coldEquip[v.cold.level + 1];
  if (!next) return { ok: false, reason: '温控已经是最高档了，全程温度都盯着' };
  if (!kitchenSpend(next.cost, '冷链温控投入·' + next.name, 'cold-chain', 'capex')) {
    return { ok: false, reason: '账上现金不够上' + next.name + '（' + kitchenMoney(next.cost) + '）' };
  }
  v.cold.level = next.level;
  v.cold.lastUpkeepDay = kitchenDay();
  kitchenLedger(st, { kind: '温控投入', amount: next.cost, note: next.name + '上车，车厢降温 ' + next.coolC + '℃，送货损耗降 ' + Math.round(next.lossCut * 100) + '%，维护 ' + kitchenMoney(next.upkeepMonthly) + '/月' });
  kitchenFeed('冷链温控升级了：' + next.name + '花了 ' + kitchenMoney(next.cost) + '，车厢更凉、损耗更低，每月维护 ' + kitchenMoney(next.upkeepMonthly) + '。');
  kitchenSupplyBump();
  return { ok: true, level: next.level, equip: next };
}
/* 记一笔批次温度：超温报警，增量损耗按份值真扣并扣批次余量；
 * 同一批同一天只扣一次（重复记录只留痕不重复扣钱）。 */
function kitchenRecordTemp(batchId, tempC, opts) {
  opts = opts || {};
  var st = kitchenState();
  var v = kitchenV246Ensure(st);
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '没找到这个批次' };
  var day = typeof opts.day === 'number' ? opts.day : kitchenDay();
  tempC = Math.round((+tempC || 0) * 10) / 10;
  var P = KITCHEN_PARAMS.v246;
  var over = tempC > P.coldLimitC;
  var dup = v.cold.records.some(function (r) { return r.batchId === batchId && r.day === day && r.charged; });
  var lossPortions = 0, lossCost = 0, charged = false;
  if (over && !dup && (b.leftQty || 0) > 0) {
    var rate = Math.min(P.coldLossCap, (tempC - P.coldLimitC) * P.coldLossPerDegree);
    lossPortions = Math.min(b.leftQty, Math.round((b.qty || b.leftQty) * rate));
    if (lossPortions > 0) {
      lossCost = Math.round(lossPortions * kitchenPortionValue());
      if (kitchenSpend(lossCost, '冷链超温损耗·' + batchId + ' 车厢 ' + tempC + '℃', batchId, 'food')) {
        charged = true;
        b.leftQty = Math.max(0, (b.leftQty || 0) - lossPortions);
        if (b.leftQty <= 0 && b.status === '正常') b.status = '用完';
        kitchenLedger(st, { kind: '超温损耗', amount: lossCost, day: day,
          note: batchId + ' 车厢 ' + tempC + '℃ 超过 ' + P.coldLimitC + '℃，坏了 ' + lossPortions + ' 份' });
      } else { lossPortions = 0; lossCost = 0; }
    }
  }
  var rec = { batchId: batchId, day: day, tempC: tempC, limitC: P.coldLimitC, over: over,
    lossPortions: lossPortions, lossCost: lossCost, charged: charged, source: opts.source || '随车记录' };
  v.cold.records.push(rec);
  if (v.cold.records.length > P.coldRecordCap) v.cold.records.splice(0, v.cold.records.length - P.coldRecordCap);
  if (over) {
    var alarm = { batchId: batchId, day: day, tempC: tempC, lossPortions: lossPortions, lossCost: lossCost,
      note: batchId + '车厢 ' + tempC + '℃，超过 ' + P.coldLimitC + '℃ 上限' + (lossPortions ? '，坏了 ' + lossPortions + ' 份、损耗 ' + kitchenMoney(lossCost) : '') };
    v.cold.alarms.push(alarm);
    if (v.cold.alarms.length > 200) v.cold.alarms.splice(0, v.cold.alarms.length - 200);
    st.incidents.push({ id: 'ki' + (++st.seq), day: day, kind: '冷链超温', state: '已记录', note: alarm.note });
    if (st.incidents.length > KITCHEN_PARAMS.incidentCap) st.incidents.splice(0, st.incidents.length - KITCHEN_PARAMS.incidentCap);
    if (!opts.quiet) kitchenFeed('冷链报警：' + alarm.note + '。' + (v.cold.level < 3 ? '温控设备再升一档，这种事就少了。' : ''));
  }
  kitchenSupplyBump();
  return { ok: true, record: rec };
}
/* 批次去向：这批货去了哪家店、温度如何（沿用既有批次追溯，不另造台账） */
function kitchenColdTrace(batchId) {
  var st = kitchenState();
  var v = kitchenV246Ensure(st);
  var trace = kitchenBatchTrace(batchId);
  if (!trace) return null;
  var b = kitchenBatchById(batchId);
  var semi = b && b.sku ? kitchenSemiById(b.sku) : null;
  return {
    batchId: batchId, kind: b ? b.kind : '', sku: b ? (b.sku || '') : '',
    semiName: semi ? semi.name : (b ? (b.ingredient || '') : ''),
    qty: b ? b.qty : 0, leftQty: b ? b.leftQty : 0, day: b ? b.day : 0, qa: b ? b.qa : '',
    stores: (trace.stores || []).map(function (s) {
      var store = kitchenStoreById(s.storeId);
      return { storeId: s.storeId, storeName: store ? (store.name || ('店 ' + s.storeId)) : ('店 ' + s.storeId), qty: s.qty };
    }),
    lots: trace.lots || [], procs: trace.procs || [], dishNames: trace.dishNames || [],
    temps: v.cold.records.filter(function (r) { return r.batchId === batchId; }),
    alarms: v.cold.alarms.filter(function (a) { return a.batchId === batchId; }),
  };
}
function kitchenColdTraceStore(storeId) {
  var st = kitchenState();
  var out = [];
  st.batches.forEach(function (b) {
    if (!b || b.kind !== 'PROC') return;
    (b.deliveries || []).forEach(function (d) {
      if (d && String(d.storeId) === String(storeId)) out.push({ batchId: b.id, sku: b.sku, qty: d.qty, day: d.day || b.day });
    });
  });
  return out.sort(function (a, b) { return b.day - a.day; }).slice(0, 50);
}
/* ---- 日界结算（同日幂等） ---- */
function kitchenV246Tick(st, day) {
  st = st || kitchenState();
  day = typeof day === 'number' ? day : kitchenDay();
  var v = kitchenV246Ensure(st);
  if (day <= v._day) return v;
  /* 快进多天：逐日补结算，守卫防死循环 */
  var cursor = v._day < 0 ? day - 1 : v._day;
  var guard = 0;
  while (cursor < day && guard < 400) { cursor++; guard++; kitchenV246AdvanceOneDay(st, v, cursor); }
  v._day = day;
  return v;
}
function kitchenV246AdvanceOneDay(st, v, day) {
  /* ① 排产缺口自制补缺：只在玩家开了自制、且当日确有缺口时真扣；
   *    缺货在 usage 里同步消掉对应份数，运费损耗已在配送日结里，不双计。 */
  st.kitchens.forEach(function (k) {
    if (!k || k.state !== '投产') return;
    var plan = kitchenProdPlan(k.id);
    if (!plan || plan.shortfall <= 0) return;
    var rec = { day: day, kitchenId: k.id, mode: plan.mode, demand: plan.demand, capacity: plan.capacity,
      shortfall: plan.shortfall, selfMade: 0, selfMakeCost: 0, stores: plan.stores };
    if (plan.selfMake) {
      var cost = Math.round(plan.shortfall * plan.selfMakeUnitCost);
      if (cost > 0 && kitchenSpend(cost, '门店自制补缺·' + k.name + ' 缺 ' + plan.shortfall + ' 份门店自己补', k.id, 'food')) {
        rec.selfMade = plan.shortfall; rec.selfMakeCost = cost;
        st.usage.forEach(function (u) {
          if (u && u.kitchenId === k.id && u.day === day) u.stockout = Math.max(0, (u.stockout || 0) - plan.shortfall);
        });
        kitchenLedger(st, { kind: '门店自制补缺', kitchenId: k.id, amount: cost, day: day,
          note: k.name + '订货 ' + plan.demand + ' 份、产能 ' + plan.capacity + ' 份，缺的 ' + plan.shortfall + ' 份门店自己洗切补上，多花 ' + cost + ' 元' });
        kitchenFeed(k.name + '今天产能不够，缺的 ' + plan.shortfall + ' 份门店自己补上了，多花 ' + kitchenMoney(cost) + '——扩产的事得排上日程。');
      }
    }
    v.prodRecords.push(rec);
    if (v.prodRecords.length > 200) v.prodRecords.splice(0, v.prodRecords.length - 200);
  });
  /* ② 温控：当日出厂批次按最晚一站的在路 / 迟到记温度；设备月维护真扣 */
  var equip = KITCHEN_PARAMS.v246.coldEquip[v.cold.level] || KITCHEN_PARAMS.v246.coldEquip[0];
  if (equip.upkeepMonthly > 0 && v.cold.lastUpkeepDay && day - v.cold.lastUpkeepDay >= 30) {
    if (kitchenSpend(equip.upkeepMonthly, '冷链温控维护·' + equip.name, 'cold-chain', 'food')) {
      v.cold.lastUpkeepDay = day;
      kitchenLedger(st, { kind: '温控维护', amount: equip.upkeepMonthly, day: day, note: equip.name + '月维护' });
    }
  }
  var worst = null;
  st.routes.forEach(function (r) {
    if (!r || r.lastDay !== day) return;
    var transit = Math.max(0, (r.arriveMin || 0) - (r.departMin || 0));
    if (!worst || transit + (r.lateMin || 0) > worst.transit + worst.late) worst = { transit: transit, late: r.lateMin || 0 };
  });
  if (worst) {
    var P = KITCHEN_PARAMS.v246;
    var temp = P.coldBaseC - equip.coolC +
      Math.max(0, worst.transit - KITCHEN_PARAMS.transitFreeMin) / 60 * P.coldPerTransitHourC +
      worst.late / 60 * P.coldPerLateHourC;
    st.batches.forEach(function (b) {
      if (!b || b.kind !== 'PROC' || b.day !== day) return;
      var jitter = kitchenSupplyHash01(day * 977 + String(b.id).length * 131 + (b.qty || 0)) * 0.8;
      kitchenRecordTemp(b.id, Math.round((temp + jitter) * 10) / 10, { day: day, source: '随车记录', quiet: true });
    });
    var alarmsToday = v.cold.alarms.filter(function (a) { return a.day === day; });
    if (alarmsToday.length) {
      var loss = alarmsToday.reduce(function (n, a) { return n + (a.lossCost || 0); }, 0);
      kitchenFeed('冷链报警：今天 ' + alarmsToday.length + ' 批货车厢超温' + (loss ? '，损耗 ' + kitchenMoney(loss) : '') + '。货去了哪家店、温度多少，在冷链车队页能查。');
    }
  }
  /* ③ 分级重评与审核：到期才动，C 级审核收检验费、勤查留痕 */
  (st.suppliers || []).forEach(function (sup) {
    if (!sup) return;
    var rec = v.grades[sup.id];
    if (!rec) return;
    var guard2 = 0;
    while (day >= rec.nextReviewDay && guard2 < 20) { guard2++; kitchenRegradeSupplier(sup.id, '', rec.nextReviewDay); }
    if (day >= rec.nextAuditDay) {
      var fee = rec.grade === 'C' ? KITCHEN_PARAMS.v246.grade.cAuditFee : 0;
      var paid = fee > 0 ? kitchenSpend(fee, 'C 级供应商审核检验·' + sup.name, sup.id, 'food') : true;
      rec.audits.push({ day: day, grade: rec.grade, score: kitchenGradeScore(sup), fee: paid ? fee : 0,
        note: rec.grade === 'C' ? 'C 级勤查：到厂检验' + (paid ? '，检验费 ' + fee + ' 元' : '，检验费没付出来') : rec.grade + ' 级例行审核，账目与质量记录齐全' });
      if (rec.audits.length > 30) rec.audits.splice(0, rec.audits.length - 30);
      rec.nextAuditDay = day + KITCHEN_PARAMS.v246.grade.auditDays[rec.grade];
      if (fee > 0 && paid) kitchenLedger(st, { kind: '供应商审核', supplierId: sup.id, amount: fee, day: day, note: sup.name + ' C 级审核检验费' });
      if (rec.grade === 'C') kitchenFeed(sup.name + '是 C 级，今天到厂审核检验花了 ' + kitchenMoney(fee) + '。整改改不好，就准备换备选。');
    }
  });
}
function kitchenV246Overview() {
  var st = kitchenState();
  var v = kitchenV246Ensure(st);
  return {
    prod: st.kitchens.filter(function (k) { return k.state === '投产'; }).map(function (k) { return kitchenProdPlan(k.id); }),
    prodRecords: v.prodRecords.slice(-20),
    cold: kitchenColdEquip(),
    grades: kitchenSupplierGrades(),
  };
}


/* ================= v2.48 质量深化二期 =================
 * ① 供应商质量审核：定期 / 突击派人到厂（真扣差旅与抽样检验费），按这家
 *    眼下的质量分、准时、关系、记过与未处置的质量问题判分分级。结论只
 *    落两处真账：质量分涨跌、较重以上记一过——供应商等级从来货合格率
 *    都从这两样往下算（分级读质量分与记过，到货不合格读质量分），不另
 *    设审核倍率，不双计。查出问题限期整改（投入真扣、工期真等），验收
 *    过了质量分回补、消一笔记过，再复审定级；严重问题当场暂停供货
 *    （下单真被挡，备选应急照常），记过攒够走既有淘汰换备选。定期审核
 *    到期先提醒，老板开了自动派人后到期才真扣费派人，默认不开、开局
 *    零变化。
 * ② 门店食安星级：按门店卫生、近 90 天飞检 / 巡检分、近 30 天投诉、
 *    近 30 天送到这家店的批次超温报警、还没结的问题单评 1–5 星公示。
 *    来客影响只走 kitchenStoreStarFactor 一个读口：相对开局公示星每差
 *    一星 ±2%、封顶 ±6%，开局恒 1。升星靠投入整改（真扣钱、等工期、
 *    卫生真涨，验收后重新公示）；评级跌破公示星先预警留 14 天整改期，
 *    期满还没改回来才真掉星。
 * ③ 追溯扩到门店出品：投入分档（真扣 + 每月维护费），档位到 1 档起
 *    每日登记哪批半成品进了哪家店、做成什么菜、卖了多少。精准召回按
 *    登记只收各店还没卖掉的那部分，运回费率随档位下降；没投入时照旧
 *    整批召回。维护费付不出则登记暂停、欠费留痕，补上才恢复。
 * 日界入口 qualityV248Tick(day)：同日幂等，已挂在 kitchenAdvanceOneDay
 * 末尾，集成组在 sim 日界再调一次也不会重复结算。状态挂
 * GAME.state.kitchen.v248，随存档走；老档懒补齐只补空与开局星基准。 */
function kitchenV248Ensure(st) {
  st = st || kitchenState();
  /* v2.85 B4 子域只认普通对象：数组形 v248/supAudit/stars/trace
   * 上挂字段 JSON 序列化全丢（开关开了存不进档），一律重建；
   * 数值逐项 isFinite+范围钳，残缺 finding 按等级参数复算，
   * 缺 nextDueDay 按等级间隔补排，audits/servings 一次截断。 */
  var plain = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
  var fin = function (x) { return (typeof x === 'number' && isFinite(x)) ? x : null; };
  var A = KITCHEN_PARAMS.v248.audit;
  if (!plain(st.v248)) st.v248 = {};
  var v = st.v248;
  /* 本域游标 _day 是它自己的时钟：tick 推进过的日子算「今天」，
   * 免得刚排的到期日/预警期被按游戏当天钳回去；游标写成天文
   * 数字时至多认到游戏当天往后 400 天（tick 单次上限），其余
   * 日期照样钳回有界窗，不让串档日期永久生效。 */
  var gameDay = kitchenDay();
  var today = Math.max(gameDay,
    Math.min(fin(v._day) == null ? gameDay : Math.floor(v._day), gameDay + 400));
  if (!plain(v.supAudit)) v.supAudit = {}; // supId -> 审核档案
  if (!Array.isArray(v.audits)) v.audits = [];                        // 审核流水
  else v.audits = v.audits.slice(-200).filter(plain);
  if (typeof v.autoAudit !== 'boolean') v.autoAudit = false;          // 定期审核到期自动派人（默认关）
  if (!plain(v.stars)) v.stars = {};          // storeId -> 星级档案
  if (!plain(v.trace)) v.trace = { level: 0, lastUpkeepDay: 0, arrears: false, servings: [] };
  v.trace.level = fin(v.trace.level) == null ? 0
    : Math.max(0, Math.min(KITCHEN_PARAMS.v248.trace.levels.length - 1,
        Math.floor(v.trace.level)));
  v.trace.lastUpkeepDay = fin(v.trace.lastUpkeepDay) == null ? 0
    : Math.max(0, Math.min(today, Math.floor(v.trace.lastUpkeepDay)));
  if (typeof v.trace.arrears !== 'boolean') v.trace.arrears = false;
  if (!Array.isArray(v.trace.servings)) v.trace.servings = [];
  else v.trace.servings = v.trace.servings
    .slice(-KITCHEN_PARAMS.v248.trace.servingCap).filter(plain);
  if (fin(v._day) == null) v._day = -1; /* NaN 不再吃掉一整天 tick */
  else if (v._day > today) v._day = today; /* 基线在将来对齐今天 */
  if (v._ensuring) return v; // 星级播种要读店况，防 kitchenState 互相套娃
  v._ensuring = true;
  /* 供应商换了备选（generation 变）审核档案重置；首次见到只补空档案，
   * 下次定期审核按当前等级的审核间隔排，不造审核历史。 */
  (st.suppliers || []).forEach(function (sup) {
    if (!sup || !sup.id) return;
    var rec = v.supAudit[sup.id];
    var auditDays = null;
    var getAuditDays = function () {
      if (auditDays != null) return auditDays;
      auditDays = 60;
      try {
        var gradeRec = kitchenV246Ensure(st).grades[sup.id];
        if (gradeRec && KITCHEN_PARAMS.v246.grade.auditDays[gradeRec.grade]) {
          auditDays = KITCHEN_PARAMS.v246.grade.auditDays[gradeRec.grade];
        }
      } catch (e) {}
      return auditDays;
    };
    if (!plain(rec) || rec.generation !== (sup.generation || 1)) {
      v.supAudit[sup.id] = { supId: sup.id, generation: sup.generation || 1, lastDay: 0, lastMode: '',
        lastScore: null, level: '', finding: null, suspendedUntil: 0,
        nextDueDay: today + getAuditDays(), dueWarnedDay: 0, history: [] };
      rec = v.supAudit[sup.id];
    }
    rec.supId = sup.id;
    rec.lastDay = fin(rec.lastDay) == null ? 0
      : Math.max(0, Math.min(today, Math.floor(rec.lastDay)));
    if (typeof rec.lastMode !== 'string') rec.lastMode = '';
    rec.lastScore = fin(rec.lastScore) == null ? null
      : kitchenClamp(rec.lastScore, 0, 100);
    if (['', '合格', '一般', '较重', '严重'].indexOf(rec.level) < 0) rec.level = '';
    rec.suspendedUntil = fin(rec.suspendedUntil) == null ? 0
      : Math.max(0, Math.min(today + A.suspendDays, Math.floor(rec.suspendedUntil)));
    /* 缺/坏 nextDueDay 按等级间隔补排：上次审核日+间隔，
     * 没审过从今天起排；排到将来天文日子钳回一个间隔内，
     * 自动审核开关开着就真会到期派人，不再永不触发。 */
    if (fin(rec.nextDueDay) == null || rec.nextDueDay <= 0) {
      rec.nextDueDay = (rec.lastDay > 0 ? rec.lastDay : today) + getAuditDays();
    } else {
      rec.nextDueDay = Math.min(today + 90, Math.floor(rec.nextDueDay));
    }
    rec.dueWarnedDay = fin(rec.dueWarnedDay) == null ? 0
      : Math.max(0, Math.floor(rec.dueWarnedDay));
    if (!Array.isArray(rec.history)) rec.history = [];
    else rec.history = rec.history.slice(-30).filter(plain);
    /* finding 残缺按等级参数表复算整改价/工期/回补：
     * 负价免费整改、天价回补、负工期都不成立。 */
    if (!plain(rec.finding) || !A.rectify[rec.finding.level]) {
      rec.finding = null;
    } else {
      var f = rec.finding, plan = A.rectify[f.level];
      f.score = fin(f.score) == null ? rec.lastScore : kitchenClamp(f.score, 0, 100);
      f.day = fin(f.day) == null ? rec.lastDay
        : Math.max(0, Math.min(today, Math.floor(f.day)));
      if (['待整改', '整改中', '待复审'].indexOf(f.state) < 0) f.state = '待整改';
      f.rectifyCost = plan.cost;
      f.rectifyDays = plan.days;
      f.restore = plan.restore;
      if (f.state === '整改中') {
        f.dueDay = (fin(f.dueDay) == null || f.dueDay <= 0 ||
            f.dueDay > today + plan.days)
          ? today + plan.days : Math.floor(f.dueDay);
      } else if (fin(f.dueDay) == null) {
        f.dueDay = 0;
      }
    }
  });
  /* 门店首次见到按当时店况公示星级并记为开局基准（来客因子相对基准算，
   * 开局恒 1）；老档已有档案的不动，星数写坏的钳回 1–5。 */
  kitchenAllStores().forEach(function (store) {
    if (!store || store.id == null) return;
    var rec = v.stars[store.id];
    if (!plain(rec) || fin(rec.stars) == null) {
      var score = kitchenStoreStarScore(store).score;
      var stars = kitchenStarsOf(score);
      v.stars[store.id] = { storeId: store.id, stars: stars, baseStars: stars, score: score,
        sinceDay: today, warnUntil: 0, invest: null, history: [{ day: today, from: 0, to: stars, score: score, why: '按眼下店况首次公示' }] };
      rec = v.stars[store.id];
    }
    rec.stars = Math.max(1, Math.min(5, Math.round(rec.stars)));
    rec.baseStars = fin(rec.baseStars) == null ? rec.stars
      : Math.max(1, Math.min(5, Math.round(rec.baseStars)));
    rec.score = fin(rec.score) == null ? kitchenStoreStarScore(store).score
      : kitchenClamp(rec.score, 0, 100);
    rec.sinceDay = fin(rec.sinceDay) == null ? today
      : Math.max(0, Math.min(today, Math.floor(rec.sinceDay)));
    rec.warnUntil = fin(rec.warnUntil) == null ? 0
      : Math.max(0, Math.min(today + KITCHEN_PARAMS.v248.star.warnDays,
          Math.floor(rec.warnUntil)));
    if (!plain(rec.invest)) rec.invest = null;
    else {
      var SP = KITCHEN_PARAMS.v248.star;
      rec.invest.cost = SP.investBase * rec.stars;
      rec.invest.startDay = fin(rec.invest.startDay) == null ? today
        : Math.max(0, Math.min(today, Math.floor(rec.invest.startDay)));
      rec.invest.dueDay = (fin(rec.invest.dueDay) == null ||
          rec.invest.dueDay <= 0 || rec.invest.dueDay > today + SP.investDays)
        ? today + SP.investDays : Math.floor(rec.invest.dueDay);
    }
    if (!Array.isArray(rec.history)) rec.history = [];
    else rec.history = rec.history.slice(-30).filter(plain);
  });
  delete v._ensuring;
  return v;
}
function kitchenAllStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    if (Array.isArray(list)) return list.filter(Boolean);
  } catch (e) {}
  return [];
}
/* ---- ① 供应商质量审核 ---- */
function kitchenSupplierOpenCases(supId) {
  var st = kitchenState();
  return (st.supply.qualityCases || []).filter(function (c) { return c && c.supId === supId && c.state === '待处理'; }).length;
}
function kitchenAuditScore(sup) {
  var A = KITCHEN_PARAMS.v248.audit;
  var s = (sup.qualityScore || 90) * A.scoreQuality + (sup.onTime || 95) * A.scoreOnTime +
    (sup.rel || 0) * A.scoreRel - (sup.strikes || 0) * A.strikePenalty -
    kitchenSupplierOpenCases(sup.id) * A.openCasePenalty;
  return Math.round(kitchenClamp(s, 0, 100) * 10) / 10;
}
function kitchenAuditLevel(score) {
  var A = KITCHEN_PARAMS.v248.audit;
  return score >= A.passLine ? '合格' : score >= A.minorLine ? '一般' : score >= A.majorLine ? '较重' : '严重';
}
function kitchenSupplierSuspendedUntil(supId) {
  try {
    var v = kitchenState().v248;
    var rec = v && v.supAudit ? v.supAudit[supId] : null;
    return rec && typeof rec.suspendedUntil === 'number' ? rec.suspendedUntil : 0;
  } catch (e) { return 0; }
}
/* 来货合格率：与到货检验同一口径（质量分跌破 88 后，每批有
 * (88−质量分)% 的机会检出 10% 不合格），审核改质量分、这里跟着变，
 * 不另设倍率。 */
function kitchenSupplierPassRate(supId) {
  var sup = kitchenSupplierById(supId);
  if (!sup) return null;
  var line = KITCHEN_PARAMS.supply.quality.defectQualityLine;
  var q = sup.qualityScore || 90;
  var defect = q < line ? (line - q) * 0.01 * 0.1 : 0;
  return Math.round((1 - defect) * 10000) / 10000;
}
function kitchenAuditSupplier(supId, mode, opts) {
  opts = opts || {};
  var st = kitchenState();
  var v = kitchenV248Ensure(st);
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  mode = mode === '突击' ? '突击' : '定期';
  var A = KITCHEN_PARAMS.v248.audit;
  var day = typeof opts.day === 'number' ? opts.day : kitchenDay();
  var rec = v.supAudit[sup.id];
  if (rec.finding && rec.finding.state === '整改中') {
    return { ok: false, reason: sup.name + '正在整改，到' + kitchenFmtDate(rec.finding.dueDay) + '验收，验收过了再复审' };
  }
  /* 老板亲手派人审核（v2.85 A3）：查出问题待整改的先整改、
   * 不许连审覆盖结论刷记过；没问题的刚审过隔 30 天再审才看
   * 得出变化，不许连点把质量分刷到顶（整改验收后的复审除外，
   * 那是等整改结果）。审核费与手动巡检同进大事聚合：满线先
   * 上会、退居二线亲手拍板、近 30 天同类投入加起来满线也一
   * 样；被拦整笔零副作用，付款失败撤凭据、成功销账。到期
   * 自动派人（opts.auto）照旧不入门、不受手动冷却挡。 */
  var manual = !opts.auto;
  var isReaudit = !!(rec.finding && rec.finding.state === '待复审');
  if (manual && rec.finding && rec.finding.state === '待整改') {
    return { ok: false, reason: sup.name + '上回审核查出' + rec.finding.level + '问题还没整改，先把问题改完、验收过了再复审' };
  }
  if (manual && !isReaudit && typeof rec.lastDay === 'number' && rec.lastDay > 0
      && day - rec.lastDay < A.manualGapDays) {
    return { ok: false, reason: sup.name + '刚审核过不久，隔 ' + A.manualGapDays + ' 天再去才看得出变化（下回最早' + kitchenFmtDate(rec.lastDay + A.manualGapDays) + '）' };
  }
  var fee = mode === '突击' ? A.feeSurprise : A.feeRegular;
  if (manual) {
    var _fgAudit = _kitchenFounderGate('invest', fee, opts, '派人审核' + sup.name + '这笔钱');
    if (_fgAudit) return _fgAudit;
  }
  if (!kitchenSpend(fee, '供应商质量审核·' + sup.name + '（' + mode + '派人到厂）', sup.id, 'food')) {
    if (manual && typeof governanceMajorGateRollback === 'function') {
      try { governanceMajorGateRollback(opts); } catch (e) {}
    }
    return { ok: false, reason: '账上现金不够派人去' + sup.name + '审核（' + kitchenMoney(fee) + '）' };
  }
  if (manual && typeof governanceMajorGateCommit === 'function') {
    try { governanceMajorGateCommit(opts); } catch (e) {}
  }
  var score = kitchenAuditScore(sup);
  var level = kitchenAuditLevel(score);
  sup.qualityScore = kitchenClamp((sup.qualityScore || 90) + (A.qualityDelta[level] || 0), 40, 99);
  if (level === '较重' || level === '严重') sup.strikes = (sup.strikes || 0) + 1;
  rec.lastDay = day; rec.lastMode = mode; rec.lastScore = score; rec.level = level; rec.dueWarnedDay = 0;
  var gradeRec = kitchenV246Ensure(st).grades[sup.id];
  rec.nextDueDay = day + (gradeRec ? KITCHEN_PARAMS.v246.grade.auditDays[gradeRec.grade] : 60);
  if (level === '合格') {
    rec.finding = null;
    if (rec.suspendedUntil >= day) rec.suspendedUntil = 0; // 复审合格，暂停供货提前解除
  } else {
    var plan = A.rectify[level];
    rec.finding = { level: level, score: score, day: day, state: '待整改',
      rectifyCost: plan.cost, rectifyDays: plan.days, restore: plan.restore, dueDay: 0 };
    if (level === '严重') rec.suspendedUntil = day + A.suspendDays;
  }
  var entry = { day: day, supId: sup.id, supName: sup.name, mode: mode, score: score, level: level,
    fee: fee, reaudit: isReaudit, qualityScore: sup.qualityScore, strikes: sup.strikes || 0,
    suspendedUntil: rec.suspendedUntil || 0 };
  v.audits.push(entry);
  if (v.audits.length > 200) v.audits.splice(0, v.audits.length - 200);
  rec.history.push(entry);
  if (rec.history.length > 30) rec.history.splice(0, rec.history.length - 30);
  kitchenLedger(st, { kind: '供应商质量审核', supplierId: sup.id, amount: fee, day: day,
    note: sup.name + mode + '审核 ' + score + ' 分（' + level + (level === '合格' ? '' : '问题') + '），质量分 ' + sup.qualityScore +
      (level === '严重' ? '，暂停供货到' + kitchenFmtDate(rec.suspendedUntil) : '') });
  kitchenFeed(mode + '审核' + sup.name + '：' + score + ' 分，' +
    (level === '合格' ? '厂里管得不错，质量分涨到 ' + sup.qualityScore + '。'
      : level === '严重' ? '查出严重问题，记一过、暂停供货到' + kitchenFmtDate(rec.suspendedUntil) + '——先找备选顶上，他整改验收不过就换人。'
      : '查出' + level + '问题' + (level === '较重' ? '，记一过' : '') + '，限期整改，改完复审。'));
  /* 审核结论随即进分级：质量分与记过变了，等级当场重评 */
  var regrade = kitchenRegradeSupplier(sup.id, mode + '审核 ' + score + ' 分（' + level + '）', day);
  kitchenSupplyBump();
  return { ok: true, audit: entry, level: level, score: score, fee: fee,
    suspendedUntil: rec.suspendedUntil || 0, grade: regrade.grade, passRate: kitchenSupplierPassRate(sup.id) };
}
/* 整改投入：按问题分级真扣钱、等工期，日界验收（见 tick） */
function kitchenRectifySupplierAudit(supId) {
  var st = kitchenState();
  var v = kitchenV248Ensure(st);
  var sup = kitchenSupplierById(supId);
  if (!sup) return { ok: false, reason: '没找到这家供应商' };
  var rec = v.supAudit[sup.id];
  if (!rec.finding) return { ok: false, reason: sup.name + '眼下没有审核查出的问题要整改' };
  if (rec.finding.state === '整改中') return { ok: false, reason: sup.name + '正在整改，到' + kitchenFmtDate(rec.finding.dueDay) + '验收' };
  if (rec.finding.state === '待复审') return { ok: false, reason: sup.name + '整改已经验收过了，派人复审看改得怎么样' };
  var cost = rec.finding.rectifyCost;
  if (!kitchenSpend(cost, '供应商审核整改·' + sup.name + '（' + rec.finding.level + '问题）', sup.id, 'food')) {
    return { ok: false, reason: '账上现金不够给' + sup.name + '整改（' + kitchenMoney(cost) + '）' };
  }
  rec.finding.state = '整改中';
  rec.finding.dueDay = kitchenDay() + rec.finding.rectifyDays;
  kitchenLedger(st, { kind: '供应商审核整改', supplierId: sup.id, amount: cost,
    note: sup.name + rec.finding.level + '问题整改投入，' + kitchenFmtDate(rec.finding.dueDay) + '验收' });
  kitchenFeed(sup.name + '开始整改了：投入 ' + kitchenMoney(cost) + '，' + rec.finding.rectifyDays + ' 天后验收，过了质量分能回补、记过消一笔。');
  kitchenSupplyBump();
  return { ok: true, cost: cost, dueDay: rec.finding.dueDay };
}
function kitchenSetSupplierAuditAuto(on) {
  var v = kitchenV248Ensure(kitchenState());
  v.autoAudit = !!on;
  kitchenFeed(v.autoAudit ? '定期审核到期就自动派人去查，费用照实扣，不用每次点。' : '定期审核到期只提醒，派不派人老板说了算。');
  kitchenSupplyBump();
  return { ok: true, autoAudit: v.autoAudit };
}
function kitchenSupplierAudits() {
  var st = kitchenState();
  var v = kitchenV248Ensure(st);
  return st.suppliers.filter(Boolean).map(function (sup) {
    var rec = v.supAudit[sup.id];
    return { id: sup.id, name: sup.name, cat: sup.cat, qualityScore: sup.qualityScore,
      strikes: sup.strikes || 0, passRate: kitchenSupplierPassRate(sup.id),
      lastDay: rec.lastDay, lastMode: rec.lastMode, lastScore: rec.lastScore, level: rec.level,
      finding: rec.finding ? JSON.parse(JSON.stringify(rec.finding)) : null,
      suspendedUntil: rec.suspendedUntil || 0, suspended: (rec.suspendedUntil || 0) >= kitchenDay(),
      nextDueDay: rec.nextDueDay, history: rec.history.slice() };
  });
}
/* ---- ② 门店食安星级 ---- */
function kitchenStarsOf(score) {
  var lines = KITCHEN_PARAMS.v248.star.lines;
  for (var i = 0; i < lines.length; i++) if (score >= lines[i]) return 5 - i;
  return 1;
}
function kitchenStoreStarScore(store) {
  var P = KITCHEN_PARAMS.v248.star;
  var day = kitchenDay();
  var health = (store && typeof store.health === 'number') ? store.health : 80;
  var score = health, parts = { health: health, inspection: null, complaints: 0, tempAlarms: 0, openIssues: 0 };
  try {
    var qa = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.cross) ? GAME.state.cross.qa : null;
    if (qa) {
      var insp = (qa.inspections || []).filter(function (x) {
        return x && String(x.storeId) === String(store.id) && day - x.day <= P.inspDays;
      }).sort(function (a, b) { return b.day - a.day; })[0];
      if (insp && typeof insp.score === 'number') {
        parts.inspection = insp.score;
        score = health * 0.5 + insp.score * 0.5;
      }
      var issueCut = 0;
      (qa.issues || []).forEach(function (x) {
        if (x && String(x.storeId) === String(store.id) && x.status !== '已关闭') {
          parts.openIssues++;
          issueCut += P.issuePenalty[x.level] || 3;
        }
      });
      score -= Math.min(P.issueCap, issueCut);
    }
  } catch (e) {}
  try {
    var complaints = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.customers)
      ? GAME.state.customers.complaints : null;
    if (Array.isArray(complaints)) {
      var n = complaints.filter(function (c) {
        return c && String(c.storeId) === String(store.id) && typeof c.day === 'number' && day - c.day <= P.complaintDays;
      }).length;
      parts.complaints = n;
      score -= Math.min(P.complaintCap, n * P.complaintEach);
    }
  } catch (e) {}
  try {
    var st = kitchenState();
    var alarms = (st.v246 && st.v246.cold && st.v246.cold.alarms) || [];
    var hot = 0;
    alarms.forEach(function (a) {
      if (!a || day - a.day > P.tempDays) return;
      var b = kitchenBatchById(a.batchId);
      if (b && (b.deliveries || []).some(function (d) { return d && String(d.storeId) === String(store.id); })) hot++;
    });
    parts.tempAlarms = hot;
    score -= Math.min(P.tempCap, hot * P.tempEach);
  } catch (e) {}
  return { score: Math.round(kitchenClamp(score, 0, 100) * 10) / 10, parts: parts };
}
function kitchenStoreStars() {
  var v = kitchenV248Ensure(kitchenState());
  return kitchenAllStores().map(function (store) {
    var rec = v.stars[store.id];
    var now = kitchenStoreStarScore(store);
    return { storeId: store.id, storeName: store.name || ('店 ' + store.id),
      stars: rec.stars, baseStars: rec.baseStars, score: now.score, parts: now.parts,
      targetStars: kitchenStarsOf(now.score), warnUntil: rec.warnUntil || 0,
      invest: rec.invest ? JSON.parse(JSON.stringify(rec.invest)) : null,
      factor: kitchenStoreStarFactor(store.id), history: rec.history.slice() };
  });
}
/* 来客影响的单一出口：相对开局公示星算，封顶 ±6%，开局恒 1。
 * 集成组只在客流公式里乘这一次，不与飞检 / 投诉各自的口碑冲击叠算
 * 星级本身（那些冲击照旧走各自的路，星级只认公示结果）。 */
function kitchenStoreStarFactor(storeId) {
  var v = kitchenV248Ensure(kitchenState());
  var rec = v.stars[storeId];
  if (!rec) return 1;
  var P = KITCHEN_PARAMS.v248.star;
  var f = 1 + kitchenClamp((rec.stars - rec.baseStars) * P.factorPerStar, -P.factorCap, P.factorCap);
  return Math.round(f * 10000) / 10000;
}
function kitchenInvestStoreStar(storeId) {
  var st = kitchenState();
  var v = kitchenV248Ensure(st);
  var store = kitchenStoreById(storeId);
  if (!store) return { ok: false, reason: '没找到这家店' };
  var rec = v.stars[store.id];
  if (!rec) return { ok: false, reason: '这家店还没公示星级' };
  if (rec.invest) return { ok: false, reason: (store.name || '这家店') + '正在整改升星，到' + kitchenFmtDate(rec.invest.dueDay) + '验收' };
  if (rec.stars >= 5 && kitchenStarsOf(kitchenStoreStarScore(store).score) >= 5) {
    return { ok: false, reason: (store.name || '这家店') + '已经是五星了，守住就行，不用再砸钱' };
  }
  var P = KITCHEN_PARAMS.v248.star;
  var cost = P.investBase * rec.stars;
  if (!kitchenSpend(cost, '门店食安整改升星·' + (store.name || store.id), String(store.id), 'food')) {
    return { ok: false, reason: '账上现金不够给' + (store.name || '这家店') + '整改升星（' + kitchenMoney(cost) + '）' };
  }
  rec.invest = { cost: cost, startDay: kitchenDay(), dueDay: kitchenDay() + P.investDays };
  kitchenLedger(st, { kind: '门店食安整改', amount: cost,
    note: (store.name || store.id) + '整改升星投入，' + kitchenFmtDate(rec.invest.dueDay) + '验收重新公示' });
  kitchenFeed((store.name || '门店') + '开始食安整改了：投入 ' + kitchenMoney(cost) + '，后厨分区、留样、温控记录一并收拾，' + P.investDays + ' 天后验收重新公示星级。');
  kitchenSupplyBump();
  return { ok: true, cost: cost, dueDay: rec.invest.dueDay };
}
/* ---- ③ 追溯扩到门店出品 ---- */
function kitchenTraceLevel() {
  var v = kitchenV248Ensure(kitchenState());
  var cur = KITCHEN_PARAMS.v248.trace.levels[v.trace.level] || KITCHEN_PARAMS.v248.trace.levels[0];
  var next = KITCHEN_PARAMS.v248.trace.levels[v.trace.level + 1] || null;
  return { level: v.trace.level, current: cur, next: next, arrears: v.trace.arrears,
    servings: v.trace.servings.slice(-30) };
}
function kitchenInvestTrace() {
  var st = kitchenState();
  var v = kitchenV248Ensure(st);
  var next = KITCHEN_PARAMS.v248.trace.levels[v.trace.level + 1];
  if (!next) return { ok: false, reason: '追溯已经是最高档了，每份菜用的哪批货都查得到' };
  if (!kitchenSpend(next.cost, '追溯体系升级·' + next.name, 'trace', 'capex')) {
    return { ok: false, reason: '账上现金不够上' + next.name + '（' + kitchenMoney(next.cost) + '）' };
  }
  v.trace.level = next.level;
  v.trace.lastUpkeepDay = kitchenDay();
  v.trace.arrears = false;
  kitchenLedger(st, { kind: '追溯升级', amount: next.cost,
    note: next.name + '上线，维护 ' + kitchenMoney(next.upkeepMonthly) + '/月，出事召回运回费率降到 ' + Math.round(next.reverseRate * 1000) / 10 + '%' });
  kitchenFeed('追溯升级了：' + next.name + '花了 ' + kitchenMoney(next.cost) + '，往后哪批货进了哪家店、做成什么菜、卖了多少都记着，出事只收还没卖掉的那部分。每月维护 ' + kitchenMoney(next.upkeepMonthly) + '。');
  kitchenSupplyBump();
  return { ok: true, level: next.level, tier: next };
}
/* 登记一笔出品：这批货到这家店做成了什么菜、卖了多少。
 * 日界自动登记走同一口，门店 / 集成组也可直接报数。 */
function kitchenRecordServing(batchId, storeId, dishName, qty, soldQty, opts) {
  opts = opts || {};
  var st = kitchenState();
  var v = kitchenV248Ensure(st);
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '没找到这个批次' };
  qty = Math.round(+qty || 0); soldQty = Math.round(+soldQty || 0);
  if (!(qty > 0)) return { ok: false, reason: '先填这批货到店做了多少份' };
  if (soldQty < 0 || soldQty > qty) return { ok: false, reason: '卖掉的份数不能比做出来的还多' };
  var day = typeof opts.day === 'number' ? opts.day : kitchenDay();
  var store = kitchenStoreById(storeId);
  var rec = { batchId: batchId, storeId: storeId, storeName: store ? (store.name || ('店 ' + storeId)) : ('店 ' + storeId),
    dishName: dishName || '该批半成品涉及菜品', qty: qty, soldQty: soldQty, leftQty: qty - soldQty, day: day };
  v.trace.servings.push(rec);
  if (v.trace.servings.length > KITCHEN_PARAMS.v248.trace.servingCap) {
    v.trace.servings.splice(0, v.trace.servings.length - KITCHEN_PARAMS.v248.trace.servingCap);
  }
  kitchenSupplyBump();
  return { ok: true, serving: rec };
}
/* 出品追溯查询：原料批 → 半成品批 → 哪家店 → 什么菜 → 卖了多少 */
function kitchenDishTrace(batchId) {
  var st = kitchenState();
  var v = kitchenV248Ensure(st);
  var trace = kitchenBatchTrace(batchId);
  var procIds = trace.procs && trace.procs.length ? trace.procs : [batchId];
  var servings = v.trace.servings.filter(function (r) { return procIds.indexOf(r.batchId) >= 0; });
  return { batchId: batchId, lots: trace.lots || [], procs: procIds,
    stores: trace.stores || [], dishes: trace.dishes || [],
    servings: servings,
    soldQty: servings.reduce(function (n, r) { return n + r.soldQty; }, 0),
    leftQty: servings.reduce(function (n, r) { return n + r.leftQty; }, 0),
    traceLevel: v.trace.level };
}
/* 精准召回：有出品登记时只收各店还没卖掉的那部分，运回费率随
 * 追溯档位下降；没登记 / 没投入时照旧整批召回（既有口径）。
 * 现金不够拒绝且零副作用（先算清再扣钱，扣成人才动批次）。 */
function kitchenPreciseRecall(batchId) {
  var st = kitchenState();
  var v = kitchenV248Ensure(st);
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  if (b.status === '销毁') return { ok: false, reason: '这批货已经处理过了' };
  var dish = kitchenDishTrace(batchId);
  if (v.trace.level < 1 || !dish.servings.length) {
    var old = kitchenRecallBatch(batchId);
    if (old.ok) old.precise = false;
    return old;
  }
  var day = kitchenDay();
  var tier = KITCHEN_PARAMS.v248.trace.levels[v.trace.level];
  var trace = kitchenBatchTrace(batchId);
  var value = 0, affected = [];
  dish.procs.forEach(function (pid) {
    var p = kitchenBatchById(pid);
    if (!p || p.status === '销毁') return;
    var left = dish.servings.filter(function (r) { return r.batchId === pid; })
      .reduce(function (n, r) { return n + r.leftQty; }, 0);
    left = Math.min(left, Math.max(0, p.leftQty || 0));
    if (left > 0) value += Math.round(left * kitchenBatchUnitPrice(p, day));
    affected.push(pid);
  });
  if (b.kind !== 'PROC' && affected.indexOf(b.id) < 0) affected.push(b.id);
  var reverseFee = Math.round(value * tier.reverseRate);
  var loss = value + reverseFee;
  if (loss > 0) loss = globalThis.riskmgmtAutoClaim ? riskmgmtAutoClaim({ eventKind: '食安', eventId: 'kitchen-recall-' + batchId, lossYuan: loss, source: '精准召回·' + batchId }).lossYuan : loss;
  if (loss > 0 && !kitchenSpend(loss, '精准召回损失·' + batchId + '（报废 ' + value + ' + 运回 ' + reverseFee + '）', batchId)) {
    return { ok: false, reason: '现金不足，没法召回' };
  }
  affected.forEach(function (id) {
    var x = kitchenBatchById(id);
    if (x) { x.leftQty = 0; x.status = '销毁'; }
  });
  (trace.dishIds || []).forEach(function (did) { kitchenMarkDishSealed(did, batchId); });
  st.recalls.push({ day: day, batchId: batchId, kind: b.kind || 'LOT', stores: trace.stores,
    dishes: trace.dishes, scrappedValue: value, reverseFee: reverseFee, precise: true,
    soldQty: dish.soldQty, leftQty: dish.leftQty });
  kitchenLedger(st, { kind: '精准召回', batchId: batchId, amount: loss, day: day,
    note: '按出品登记只收还没卖掉的 ' + dish.leftQty + ' 份，报废批值 ' + value + ' + 运回 ' + reverseFee +
      '（已卖出 ' + dish.soldQty + ' 份进涉事门店清单）' });
  kitchenFeed('有问题的那批货按登记精准召回了：' + trace.stores.length + ' 家店受影响，只收还没卖掉的 ' +
    dish.leftQty + ' 份，报废与运回一共花了 ' + kitchenMoney(loss) + '。');
  try { if (GAME && GAME._bump) GAME._bump(); if (GAME && GAME.emit) GAME.emit('kitchen', { type: 'recall', batchId: batchId, loss: loss }); } catch (e) {}
  return { ok: true, precise: true, batchId: batchId, loss: loss, scrappedValue: value,
    reverseFee: reverseFee, stores: trace.stores, dishes: trace.dishes,
    soldQty: dish.soldQty, leftQty: dish.leftQty };
}
function kitchenQualityOverview() {
  return { audits: kitchenSupplierAudits(), autoAudit: kitchenV248Ensure(kitchenState()).autoAudit,
    stars: kitchenStoreStars(), trace: kitchenTraceLevel() };
}
/* ---- 日界结算（同日幂等） ---- */
function qualityV248Tick(day) {
  var st = kitchenState();
  day = typeof day === 'number' ? day : kitchenDay();
  var v = kitchenV248Ensure(st);
  if (day <= v._day) return v;
  var cursor = v._day < 0 ? day - 1 : v._day;
  var guard = 0;
  /* 游标先走到这一天再结算：结算里排的到期日/预警期按这一天
   * 算，ensure 的日期钳制认游标为「今天」，不会把刚排好的日子
   * 按游戏当天钳回去。 */
  while (cursor < day && guard < 400) { cursor++; guard++; v._day = cursor; kitchenV248AdvanceOneDay(st, v, cursor); }
  v._day = day;
  return v;
}
function kitchenV248AdvanceOneDay(st, v, day) {
  var A = KITCHEN_PARAMS.v248.audit;
  /* ① 审核：整改到期验收；定期到期提醒或（开了自动派人时）真派人 */
  (st.suppliers || []).forEach(function (sup) {
    if (!sup) return;
    var rec = v.supAudit[sup.id];
    if (!rec) return;
    if (rec.finding && rec.finding.state === '整改中' && day >= rec.finding.dueDay) {
      var restore = rec.finding.restore;
      sup.qualityScore = kitchenClamp((sup.qualityScore || 90) + restore, 40, 99);
      sup.strikes = Math.max(0, (sup.strikes || 0) - 1);
      rec.finding.state = '待复审';
      rec.finding.rectifiedDay = day;
      if (rec.suspendedUntil >= day) rec.suspendedUntil = 0; // 验收过了恢复供货
      kitchenLedger(st, { kind: '供应商审核整改验收', supplierId: sup.id, amount: 0, day: day,
        note: sup.name + '整改验收通过，质量分回到 ' + sup.qualityScore + '，记过消一笔，等复审' });
      kitchenFeed(sup.name + '整改验收过了：质量分回到 ' + sup.qualityScore + '，记过消了一笔' +
        (rec.level === '严重' ? '，暂停供货解除' : '') + '。派人复审看改得扎不扎实。');
      kitchenRegradeSupplier(sup.id, '审核整改验收通过', day);
    }
    if (day >= rec.nextDueDay && !(rec.finding && rec.finding.state === '整改中')) {
      if (v.autoAudit) {
        kitchenAuditSupplier(sup.id, '定期', { day: day, auto: true });
      } else if (rec.dueWarnedDay !== rec.nextDueDay) {
        rec.dueWarnedDay = rec.nextDueDay;
        kitchenFeed(sup.name + '的定期审核到期了，派人去厂里看看，还是先放一放，老板拿主意。');
      }
    }
  });
  /* ② 星级：整改验收升星 / 预警与掉星 */
  var P = KITCHEN_PARAMS.v248.star;
  kitchenAllStores().forEach(function (store) {
    var rec = v.stars[store.id];
    if (!rec) return;
    if (rec.invest && day >= rec.invest.dueDay) {
      rec.invest = null;
      if (typeof store.health === 'number') store.health = Math.min(100, store.health + P.healthGain);
      var nowScore = kitchenStoreStarScore(store).score;
      var target = kitchenStarsOf(nowScore);
      rec.score = nowScore;
      if (target > rec.stars) {
        rec.history.push({ day: day, from: rec.stars, to: target, score: nowScore, why: '食安整改验收通过，重新公示' });
        rec.stars = target; rec.sinceDay = day; rec.warnUntil = 0;
        kitchenFeed((store.name || '门店') + '食安整改验收过了，公示升到 ' + target + ' 星，客人看着牌子更愿意进门。');
      } else {
        if (target >= rec.stars) rec.warnUntil = 0;
        kitchenFeed((store.name || '门店') + '食安整改验收过了，卫生涨了，星级先守住 ' + rec.stars + ' 星，再往上还得接着改。');
      }
      kitchenLedger(st, { kind: '门店食安整改验收', amount: 0, day: day,
        note: (store.name || store.id) + '整改验收，评 ' + nowScore + ' 分，公示 ' + rec.stars + ' 星' });
    }
    var score = kitchenStoreStarScore(store).score;
    var targetStars = kitchenStarsOf(score);
    rec.score = score;
    if (targetStars < rec.stars) {
      if (!rec.warnUntil) {
        rec.warnUntil = day + P.warnDays;
        kitchenFeed((store.name || '门店') + '食安评级跌到 ' + score + ' 分，公示 ' + rec.stars + ' 星要保不住了——' +
          P.warnDays + ' 天整改期，改不回来就掉到 ' + targetStars + ' 星，牌子一摘客人就少。');
      } else if (day >= rec.warnUntil) {
        rec.history.push({ day: day, from: rec.stars, to: targetStars, score: score, why: '预警整改期满还没改回来，掉星公示' });
        var from = rec.stars;
        rec.stars = targetStars; rec.sinceDay = day; rec.warnUntil = 0;
        kitchenFeed((store.name || '门店') + '掉星了：公示由 ' + from + ' 星降到 ' + targetStars + ' 星，门口牌子换了，进店的客人眼看着见少。');
      }
    } else if (rec.warnUntil && targetStars >= rec.stars) {
      rec.warnUntil = 0;
      kitchenFeed((store.name || '门店') + '食安评级回到 ' + score + ' 分，' + rec.stars + ' 星保住了，预警解除。');
    }
  });
  /* ③ 追溯：月维护真扣（付不出登记暂停）；当日出厂批次登记出品 */
  var tier = KITCHEN_PARAMS.v248.trace.levels[v.trace.level];
  if (tier && tier.upkeepMonthly > 0 && v.trace.lastUpkeepDay && day - v.trace.lastUpkeepDay >= 30) {
    if (kitchenSpend(tier.upkeepMonthly, '追溯体系维护·' + tier.name, 'trace', 'food')) {
      v.trace.lastUpkeepDay = day;
      v.trace.arrears = false;
      kitchenLedger(st, { kind: '追溯维护', amount: tier.upkeepMonthly, day: day, note: tier.name + '月维护' });
    } else if (!v.trace.arrears) {
      v.trace.arrears = true;
      kitchenFeed('追溯维护费 ' + kitchenMoney(tier.upkeepMonthly) + ' 没付出来，出品登记先暂停了——这阵子出事只能整批召回，赶紧把钱补上。');
    }
  }
  if (v.trace.level >= 1 && !v.trace.arrears) {
    st.batches.forEach(function (b) {
      if (!b || b.kind !== 'PROC' || b.day !== day) return;
      if (v.trace.servings.some(function (r) { return r.batchId === b.id; })) return;
      var dishes = kitchenTraceDishesForSku(b.sku).names;
      if (!dishes.length) dishes = ['该批半成品涉及菜品'];
      (b.deliveries || []).forEach(function (d) {
        if (!d || !(d.qty > 0)) return;
        var per = Math.floor(d.qty / dishes.length);
        dishes.forEach(function (name, i) {
          var qty = i === dishes.length - 1 ? d.qty - per * (dishes.length - 1) : per;
          if (!(qty > 0)) return;
          /* 卖了多少先读这道菜当日的真实销量（按收到这批货的店数均分、封顶到店份数），
           * 菜单销量读不到时才按批次确定性估算，不编账外销量。 */
          var sold = null;
          try {
            var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
            var lib = dst && Array.isArray(dst.library) ? dst.library : [];
            for (var di = 0; di < lib.length; di++) {
              if (lib[di] && lib[di].name === name && typeof lib[di].soldToday === 'number' && lib[di].soldToday > 0) {
                sold = Math.min(qty, Math.round(lib[di].soldToday / Math.max(1, (b.deliveries || []).length)));
                break;
              }
            }
          } catch (e) {}
          if (sold == null) {
            var sellRate = 0.7 + kitchenSupplyHash01(day * 613 + qty * 17 + i * 131) * 0.25;
            sold = Math.round(qty * sellRate);
          }
          kitchenRecordServing(b.id, d.storeId, name, qty, sold, { day: day });
        });
      });
    });
  }
}


/* ================= 注册 GAME.sel / GAME.mut ================= */
function kitchenInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.kitchenCoverage) {
      GAME.sel.kitchenCoverage = kitchenCoverage;
      GAME.sel.kitchenCapacityUse = kitchenCapacityUse;
      GAME.sel.kitchenPrepFactor = kitchenPrepFactor;
      GAME.sel.kitchenPreShare = kitchenPreShare;
      GAME.sel.kitchenSemiCostRate = kitchenSemiCostRate;
      GAME.sel.kitchenFestStock = kitchenFestStock;
      GAME.sel.kitchenFranchiseHeadroom = kitchenFranchiseHeadroom;
      GAME.sel.kitchenReconcile = kitchenReconcile;
      GAME.sel.kitchenSemis = kitchenSemis;
      GAME.sel.kitchenState = kitchenState;
      /* v2.5 最小批次台账读口（危机侧只读台账，不自造批次） */
      GAME.sel.kitchenBatchTrace = kitchenBatchTrace;
      GAME.sel.kitchenExpiredCount = kitchenExpiredCount;
      GAME.sel.kitchenBadBatch = kitchenBadBatch;
      /* v2.28 产能规划 / 扩产报价 / 送货排班读口 */
      GAME.sel.kitchenCapacityPlan = kitchenCapacityPlan;
      GAME.sel.kitchenExpandOptions = kitchenExpandOptions;
      GAME.sel.kitchenDeliveryPlan = kitchenDeliveryPlan;
      GAME.sel.kitchenScheduleStrategy = kitchenScheduleStrategy;
      /* v2.30 供应商合作读口（舞弊监控面板可直接读 kitchenFraudFlags） */
      GAME.sel.kitchenSupplyOverview = kitchenSupplyOverview;
      /* v2.53 早付折扣读口：应付清单带提前付报价，银行页共用 */
      GAME.sel.kitchenPayables = kitchenPayablesView;
      GAME.sel.kitchenEarlyPayQuote = kitchenEarlyPayQuote;
      GAME.sel.kitchenFraudFlags = kitchenFraudFlags;
      GAME.sel.kitchenSupplyUnitPrice = function (supId) { return kitchenSupplyUnitPrice(kitchenSupplierById(supId)); };
      /* v2.40 谈判深化读口：涨价幅度 / 替代料 / 菜单调价建议 / 断供风险 */
      GAME.sel.kitchenPriceRise = function (inv) { return kitchenPriceRise(inv, kitchenDay()); };
      GAME.sel.kitchenSubstituteOptions = kitchenSubstituteOptions;
      GAME.sel.kitchenMenuPriceAdvice = kitchenMenuPriceAdvice;
      GAME.sel.kitchenOutageRisk = function (supId) { return kitchenOutageRisk(kitchenSupplierById(supId)); };
      /* v2.43 全球采购读口：汇率 / 进口报价（与国内价可比）/ 配额仓库总览 */
      GAME.sel.kitchenFxRate = kitchenFxRate;
      GAME.sel.kitchenImportQuote = kitchenImportQuote;
      GAME.sel.kitchenGlobalOverview = kitchenGlobalOverview;
      /* v2.46 排产分配 / 温控追溯 / 供应商分级读口 */
      GAME.sel.kitchenProdPlan = kitchenProdPlan;
      GAME.sel.kitchenColdEquip = kitchenColdEquip;
      GAME.sel.kitchenColdTrace = kitchenColdTrace;
      GAME.sel.kitchenColdTraceStore = kitchenColdTraceStore;
      GAME.sel.kitchenSupplierGrades = kitchenSupplierGrades;
      GAME.sel.kitchenV246Overview = kitchenV246Overview;
      /* v2.50 自检接线：银行评级读门店食安星级、危机读近况不合格批次（此前守卫口无人注册恒降级） */
      GAME.sel.kitchenFoodSafetyStars = function () { return kitchenStoreStars().map(function (x) { return x.stars; }); };
      GAME.sel.qaRecentFail = function (storeId) { return kitchenBadBatch().some(function (b) { return b.storeId == null || String(b.storeId) === String(storeId); }); };
      /* v2.48 供应商审核 / 门店食安星级 / 出品追溯读口 */
      GAME.sel.kitchenQualityOverview = kitchenQualityOverview;
      GAME.sel.kitchenSupplierAudits = kitchenSupplierAudits;
      GAME.sel.kitchenSupplierPassRate = kitchenSupplierPassRate;
      GAME.sel.kitchenStoreStars = kitchenStoreStars;
      GAME.sel.kitchenStoreStarFactor = kitchenStoreStarFactor;
      GAME.sel.kitchenTraceLevel = kitchenTraceLevel;
      GAME.sel.kitchenDishTrace = kitchenDishTrace;
    }
    if (GAME.mut && !GAME.mut.kitchen) {
      GAME.mut.kitchen = {
        proposeSite: function (parkId, opts) { return kitchenProposeSite(parkId, opts); },
        startBuild: function (kitchenId) { return kitchenStartBuild(kitchenId); },
        expandShift: function (kitchenId) { return kitchenExpandShift(kitchenId); },
        setFleetMode: function (mode, kitchenId, opts) { return kitchenSetFleetMode(mode, kitchenId, opts); },
        reserveFranchise: function (kitchenId, pct) { return kitchenReserveFranchise(kitchenId, pct); },
        /* v2.5 批次写口：封存 / 解封 / 销毁只认 qa（供应链无权解封，见各函数） */
        sealBatch: function (batchId, opts) { return kitchenSealBatch(batchId, opts); },
        unsealBatch: function (batchId, opts) { return kitchenUnsealBatch(batchId, opts); },
        destroyBatch: function (batchId, opts) { return kitchenDestroyBatch(batchId, opts); },
        recallBatch: function (batchId) { return kitchenRecallBatch(batchId); },
        setBatchQa: function (batchId, qa) { return kitchenSetBatchQa(batchId, qa); },
        ensureDirectLot: function (storeId, day) { return kitchenEnsureDirectLot(storeId, day); },
        /* v2.28 扩产决策（加产线 / 扩车间走审批，新开厂走 proposeSite）与送货排法 */
        proposeExpansion: function (kitchenId, kind) { return kitchenProposeExpansion(kitchenId, kind); },
        startExpansion: function (expansionId) { return kitchenStartExpansion(expansionId); },
        setScheduleStrategy: function (strategy) { return kitchenSetScheduleStrategy(strategy); },
        /* v2.30 供应商合作：谈账期 / 下单 / 独家 / 锁价 / 断供应急 / 舞弊立案 */
        negotiateTerms: function (supId, days) { return kitchenNegotiateTerms(supId, days); },
        /* v2.53 早付折扣：谈条款 / 解条款 / 提前付清一笔应付 */
        negotiateEarlyPay: function (supId) { return kitchenNegotiateEarlyPay(supId); },
        endEarlyPay: function (supId) { return kitchenEndEarlyPay(supId); },
        payPayableEarly: function (payableId, opts) { return kitchenPayPayableEarly(payableId, opts); },
        placeOrder: function (supId, qty, opts) { return kitchenPlaceOrder(supId, qty, opts); },
        signExclusive: function (supId, days) { return kitchenSignExclusive(supId, days); },
        endExclusive: function (dealId) { return kitchenEndExclusive(dealId); },
        lockPrice: function (inv, qty, days, opts) { return kitchenLockPrice(inv, qty, days, opts); },
        emergencyBuy: function (cat, qty, fast, opts) { return kitchenEmergencyBuy(cat, qty, fast, opts); },
        triggerOutage: function (supId, days, why) { return kitchenTriggerOutage(supId, days, why); },
        fileFraud: function (key) { return kitchenFileFraud(key); },
        /* v2.40 谈判深化：年框 / 竞价 / 战略合作 / 涨价应对 / 断供索赔 / 质量处置 */
        signFramework: function (supId, annualQty, opts) { return kitchenSignFramework(supId, annualQty, opts); },
        endFramework: function (dealId) { return kitchenEndFramework(dealId); },
        openBid: function (cat, qty) { return kitchenOpenBid(cat, qty); },
        awardBid: function (bidId, bidderIdx, opts) { return kitchenAwardBid(bidId, bidderIdx, opts); },
        cancelBid: function (bidId) { return kitchenCancelBid(bidId); },
        upgradePartner: function (supId) { return kitchenUpgradePartner(supId); },
        setPartnerCategory: function (supId, on) { return kitchenSetPartnerCategory(supId, on); },
        startJointRd: function (supId) { return kitchenStartJointRd(supId); },
        stockpile: function (inv, qty) { return kitchenStockpile(inv, qty); },
        applySubstitute: function (dishId, fromInv, toInv) { return kitchenApplySubstitute(dishId, fromInv, toInv); },
        applyMenuPriceAdvice: function (inv) { return kitchenApplyMenuPriceAdvice(inv); },
        claimOutageCompensation: function (outageId) { return kitchenClaimOutageCompensation(outageId); },
        reportQualityIssue: function (supId, qty, opts) { return kitchenReportQualityIssue(supId, qty, opts); },
        settleQualityCase: function (caseId, mode) { return kitchenSettleQualityCase(caseId, mode); },
        demandRectification: function (supId) { return kitchenDemandRectification(supId); },
        eliminateSupplier: function (supId) { return kitchenEliminateSupplier(supId); },
        /* v2.43 全球采购：进口下单（锁汇 / 敞口，可直达或先进仓）/ 租仓退仓 / 提货 */
        placeImportOrder: function (itemId, qty, opts) { return kitchenPlaceImportOrder(itemId, qty, opts); },
        rentWarehouse: function (optionId) { return kitchenRentWarehouse(optionId); },
        endWarehouse: function (whId) { return kitchenEndWarehouse(whId); },
        withdrawWarehouse: function (whId, itemId, qty) { return kitchenWithdrawWarehouse(whId, itemId, qty); },
        /* v2.46 排产排法与自制补缺 / 温控投入与温度记录 / 分级重评与 C 级整改 */
        setProdPlan: function (kitchenId, mode, priorityStoreIds, selfMake) { return kitchenSetProdPlan(kitchenId, mode, priorityStoreIds, selfMake); },
        investColdEquip: function () { return kitchenInvestColdEquip(); },
        recordTemp: function (batchId, tempC, opts) { return kitchenRecordTemp(batchId, tempC, opts); },
        regradeSupplier: function (supId, why) { return kitchenRegradeSupplier(supId, why); },
        gradeRectify: function (supId) { return kitchenGradeRectify(supId); },
        /* v2.48 派人审核与整改复审 / 星级整改 / 追溯升级与精准召回 */
        auditSupplier: function (supId, mode, opts) { return kitchenAuditSupplier(supId, mode, opts); },
        rectifySupplierAudit: function (supId) { return kitchenRectifySupplierAudit(supId); },
        setSupplierAuditAuto: function (on) { return kitchenSetSupplierAuditAuto(on); },
        investStoreStar: function (storeId) { return kitchenInvestStoreStar(storeId); },
        investTrace: function () { return kitchenInvestTrace(); },
        recordServing: function (batchId, storeId, dishName, qty, soldQty) { return kitchenRecordServing(batchId, storeId, dishName, qty, soldQty); },
        preciseRecall: function (batchId) { return kitchenPreciseRecall(batchId); },
        /* 二期 signDeal / renewDeal / dropSupplier、三期 createBatch / dispatchBatch /
         * sealBatch / recallBatch：本轮不注册假动作，字段已预留，见 SPLICE 遗留项。 */
      };
    }
    return true;
  } catch (e) { return false; }
}
kitchenInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { kitchenDayTick(kitchenDay()); } catch (e) {} });
  }
} catch (e) {}
KITCHEN_READY = true;

/* ================= 界面：供应链中心「中央厨房」模块 =================
 * 挂靠方式见 KITCHEN-SPLICE.md（供应链中心 mods 加一项 sp:'kitchen'）。
 * 文案只写厂里店里的事：产能、产出、覆盖、月租、车程，不写实现原理。 */
var kitchenTab = 'plants';
function kitchenKpiRow(cards) {
  return '<div class="kpiRow">' + cards.map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
}
function kitchenCenterHome(el, B, d) {
  if (!el) return;
  var st = kitchenState();
  var day = kitchenDay();
  var running = st.kitchens.filter(function (k) { return k.state === '投产'; });
  var building = st.kitchens.filter(function (k) { return k.state === '建设中'; });
  var coveredStores = 0;
  try {
    var stores = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    stores.forEach(function (s) { if (kitchenCoverage(s.id)) coveredStores++; });
  } catch (e) {}
  var outToday = running.reduce(function (n, k) { return n + kitchenKitchenDemand(k); }, 0);
  el.innerHTML =
    kitchenKpiRow([
      ['已经投产的厂', running.length + ' 座', running.length ? running.map(function (k) { return kitchenEsc(k.name); }).join('、') : '还没有厂投产'],
      ['在建', building.length + ' 座', building.length ? building.map(function (k) { return kitchenEsc(k.name) + ' ' + (k.buildDaysDone || 0) + '/' + k.buildDays + ' 天'; }).join('；') : '没有在建的厂'],
      ['今天送半成品的店', coveredStores + ' 家', coveredStores ? '净菜当天送当天用' : '各店还是自己洗自己切'],
      ['今天要出的货', outToday + ' 份', running.length ? '按各店今天的菜单销量算' : '—'],
    ]) +
    '<div style="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap">' +
      [['plants', '厂房与园区'], ['semis', '半成品目录'], ['fleet', '冷链车队'], ['schedule', '送货排班'], ['supply', '供应商合作'], ['quality', '门店食安']].map(function (t) { return '<button class="actBtn' + (kitchenTab === t[0] ? '' : ' blue') + '" data-ktab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div id="kitchenBody"></div>';
  el.querySelectorAll('[data-ktab]').forEach(function (b) { b.addEventListener('click', function () { kitchenTab = b.dataset.ktab; kitchenCenterHome(el, B, d); }); });
  var body = el.querySelector('#kitchenBody');
  if (!body) return;
  if (kitchenTab === 'semis') return kitchenTabSemis(body, el, B, d);
  if (kitchenTab === 'fleet') return kitchenTabFleet(body, el, B, d);
  if (kitchenTab === 'schedule') return kitchenTabSchedule(body, el, B, d);
  if (kitchenTab === 'supply') return kitchenTabSupply(body, el, B, d);
  if (kitchenTab === 'quality') return kitchenTabQuality(body, el, B, d);
  return kitchenTabPlants(body, el, B, d);
}
/* v2.28 厂房卡里的订货与扩产一段：负荷、往后订货、三条产线、扩产报价与按钮 */
function kitchenPlanHtml(k) {
  var plan = kitchenCapacityPlan(k.id);
  var opts = kitchenExpandOptions(k.id);
  var active = kitchenActiveExpansion(k.id);
  if (active) kitchenSyncExpansionApproval(active);
  var f = {};
  plan.forecast.forEach(function (x) { f[x.days] = x; });
  var html = '<div class="kvR"><span>在供的店订货</span><b>' + plan.coveredStores + ' 家店 · 每家约 ' + plan.demandPerStore + ' 份 · 还能再接 ' + plan.headroom + ' 份</b></div>' +
    '<div class="kvR"><span>往后订货</span><b>7 天后约 ' + f[7].demand + ' 份 · 14 天后约 ' + f[14].demand + ' 份 · 30 天后约 ' + f[30].demand + ' 份</b></div>' +
    plan.lines.map(function (l) {
      var pct = Math.round(l.load * 100);
      return '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:6px">' + l.name + '订了 ' + l.demand + ' 份，一天最多出 ' + l.capacity + ' 份，占 ' + pct + '%' +
        (plan.bottleneck && l.kind === plan.bottleneck.kind && l.load >= KITCHEN_PARAMS.capLineWarnLoad ? '，这条线最紧' : '') +
        '</div><div class="bar2" style="margin-top:4px"><i style="width:' + Math.min(100, pct) + '%"></i></div>';
    }).join('') +
    (plan.warnText ? '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:6px">' + kitchenEsc(plan.warnText) + '</div>' : '');
  if (active) {
    html += '<div class="kvR"><span>正在办的扩产</span><b>' + kitchenEsc(active.label) + ' · ' +
      (active.state === '施工中' ? '施工中，第 ' + active.daysDone + ' / ' + active.days + ' 天'
        : active.state === '已批准' ? '已经批了，等你点头开工（先付首款 ' + kitchenMoney(Math.round(active.cost * KITCHEN_PARAMS.expandUpfrontPct)) + '）'
        : '等审批') + '</b></div>' +
      (active.state === '施工中' ? '<div class="bar2" style="margin-top:4px"><i style="width:' + Math.round(active.daysDone / Math.max(1, active.days) * 100) + '%"></i></div>' : '') +
      (active.state === '已批准' ? '<div style="display:flex;gap:8px;margin-top:8px"><button class="actBtn" data-kexpstart="' + active.id + '">付首款开工</button></div>' : '');
  } else {
    html += '<div class="kvR"><span>加一条产线</span><b>花 ' + kitchenMoney(opts.line.cost) + ' · ' + opts.line.days + ' 天完工 · 完工后一天能出 ' + opts.line.capacityAfter + ' 份 · 月租不变</b><button class="actBtn" data-kexp="' + k.id + ':line">报批加产线</button></div>' +
      '<div class="kvR"><span>扩车间</span><b>' + (opts.workshop.available
        ? '多租 ' + opts.workshop.areaDelta + '㎡ · 花 ' + kitchenMoney(opts.workshop.cost) + ' · ' + opts.workshop.days + ' 天完工 · 完工后一天能出 ' + opts.workshop.capacityAfter + ' 份 · 月租多 ' + kitchenMoney(opts.workshop.rentDeltaMonthly)
        : kitchenEsc(opts.workshop.unavailableReason)) + '</b>' +
      (opts.workshop.available ? '<button class="actBtn" data-kexp="' + k.id + ':workshop">报批扩车间</button>' : '') + '</div>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">想新开一座厂，去下面的候选园区立项，建设与月租都摆在园区卡上。</div>';
  }
  /* v2.46 排产：产能不够时各店怎么分、缺口谁来补 */
  var prod = kitchenProdPlan(k.id);
  html += '<div class="kvR"><span>排产排法</span><b>' + prod.mode + ' · 订货占产能 ' + Math.round(prod.utilization * 100) + '%' +
    (prod.shortfall ? '，还差 ' + prod.shortfall + ' 份' : '，产能够用') + '</b></div>' +
    '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">' +
    KITCHEN_PARAMS.v246.prodModes.map(function (m) {
      return '<button class="actBtn' + (prod.mode === m ? '' : ' blue') + '" data-kprodmode="' + k.id + ':' + m + '">' + m + '</button>';
    }).join('') +
    '<button class="actBtn' + (prod.selfMake ? '' : ' blue') + '" data-kprodself="' + k.id + '">' +
    (prod.selfMake ? '缺口门店自制补（在用，每份多花约 ' + prod.selfMakeUnitCost + ' 元）' : '缺口让门店自制补') + '</button></div>' +
    (prod.stores.length ? prod.stores.map(function (s) {
      return '<div class="kvR"><span>' + kitchenEsc(s.storeName) + (s.priority ? '（重点店）' : '') + '</span><b>订 ' + s.demand + ' 份，分到 ' + s.allocated + ' 份' +
        (s.shortfall ? '，差 ' + s.shortfall + ' 份' : '') + '</b>' +
        '<button class="actBtn blue" data-kprodprio="' + k.id + ':' + s.storeId + '">' + (s.priority ? '取消重点' : '设为重点店') + '</button></div>';
    }).join('') : '') +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">均衡排产各店按订货比例少分；重点门店优先先保重点店。缺口开自制补，门店自己洗切、多花的钱真扣；不开就缺货，午市少卖。</div>';
  return html;
}
/* v2.83 遗留收尾：此前只有账、没上屏的几笔真数挂回厂房页与供应商页。
 * 节日备货与出货对账此前完全没露面；排产 / 温控 / 分级、供应商审核 /
 * 门店星级 / 出品追溯都已在各页摆着，这里只补没露面的那部分——产能
 * 不够那几天的留痕、定期审核到期是自动派人还是只提醒——不重复摆。
 * 全部只读：看一眼不动现金、不动账。 */
/* 过节备货：提前几天备、哪路客人多备多少，数走 kitchenFestStock */
function kitchenFestStockHtml() {
  var nodes = Object.keys(KITCHEN_PARAMS.FEST_STOCK || {});
  var html = '<div class="miniCard glass" style="margin-bottom:12px"><h4>过节前多备多少货</h4>';
  if (!nodes.length) {
    return html + '<div style="font-size:12.5px;color:var(--mut);font-weight:700">还没排过节备货的打算，到了节前再提前备也来得及。</div></div>';
  }
  html += nodes.map(function (node) {
    var cfg = KITCHEN_PARAMS.FEST_STOCK[node] || {};
    var parts = Object.keys(cfg.seg || {}).map(function (seg) {
      var pct = Math.round(kitchenFestStock(node, seg) * 100);
      return (seg === '*' ? '各路客人都' : seg + '客人') + '多备 ' + pct + '%';
    });
    return '<div class="kvR"><span>' + kitchenEsc(node) + '</span><b>提前 ' + (cfg.daysBefore || 0) + ' 天备货'
      + (parts.length ? '，' + parts.join('、') : '') + '</b></div>';
  }).join('')
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">节前客人扎堆，厂里照这个数提前把半成品备足，店里午市才不至于断货。</div></div>';
  return html;
}
/* 出货对账：每座厂最近一次出货，出了多少、卖到店里多少、报废多少 */
function kitchenReconcileHtml() {
  var st = kitchenState();
  var html = '<div class="miniCard glass" style="margin-bottom:12px"><h4>出货对得上账吗</h4>';
  if (!st.kitchens.length) {
    return html + '<div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有中央厨房，没有出货的账可对。</div></div>';
  }
  var rows = st.kitchens.map(function (k) {
    var lastDay = null;
    (st.usage || []).forEach(function (u) {
      if (u && u.kitchenId === k.id && (lastDay == null || u.day > lastDay)) lastDay = u.day;
    });
    if (lastDay == null) {
      return '<div class="kvR"><span>' + kitchenEsc(k.name) + '</span><b>还没出过货，没账可对</b></div>';
    }
    var rec = kitchenReconcile(k.id, lastDay);
    if (!rec) return '<div class="kvR"><span>' + kitchenEsc(k.name) + '</span><b>最近一次出货的账没留全</b></div>';
    return '<div class="kvR"><span>' + kitchenEsc(k.name) + ' · ' + kitchenFmtDate(rec.day) + '</span><b>出了 '
      + rec.output + ' 份，卖到店里 ' + rec.sold + ' 份，报废 ' + rec.waste + ' 份，'
      + (rec.ok ? '对得上' : '差 ' + rec.diff + ' 份对不上') + '</b></div>';
  });
  return html + rows.join('') + '</div>';
}
/* 产能不够的那几天：订了多少、能出多少、缺口补没补上（排产留痕） */
function kitchenProdRecordsHtml() {
  var st = kitchenState();
  var ov = kitchenV246Overview();
  var html = '<div class="miniCard glass" style="margin-bottom:12px"><h4>产能不够的那几天</h4>';
  if (!ov.prod.length) {
    return html + '<div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有厂投产，谈不上产能够不够。</div></div>';
  }
  if (!ov.prodRecords.length) {
    return html + '<div style="font-size:12.5px;color:var(--mut);font-weight:700">最近产能都够用，没有哪天订货超过厂里能出的量。</div></div>';
  }
  html += ov.prodRecords.slice(-6).reverse().map(function (r) {
    var k = st.kitchens.filter(function (x) { return x.id === r.kitchenId; })[0];
    return '<div class="kvR"><span>' + kitchenFmtDate(r.day) + ' · ' + kitchenEsc(k ? k.name : '中央厨房') + '</span><b>订了 '
      + r.demand + ' 份，能出 ' + r.capacity + ' 份，差 ' + r.shortfall + ' 份，'
      + (r.selfMade ? '门店自己补了 ' + r.selfMade + ' 份，多花 ' + kitchenMoney(r.selfMakeCost)
        : '缺口没补上，店里那天少卖了') + '</b></div>';
  }).join('') + '</div>';
  return html;
}
/* 供应商审核眼下怎样：到期自动派人还是只提醒、几家在整改几家暂停供货。
 * 每家的细账在下面各供应商卡上，这里只说眼下要不要操心。 */
function kitchenQualitySummaryHtml() {
  var ov = kitchenQualityOverview();
  var fixing = ov.audits.filter(function (a) { return a.finding; }).length;
  var paused = ov.audits.filter(function (a) { return a.suspended; }).length;
  var html = '<div class="miniCard glass" style="margin-bottom:12px"><h4>供应商审核眼下怎样</h4>';
  if (!ov.audits.length) {
    return html + '<div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有供应商，没有审核要操心。</div></div>';
  }
  return html
    + '<div class="kvR"><span>定期审核到期</span><b>' + (ov.autoAudit
      ? '自动派人去厂里查，费用照实扣，不用每次点'
      : '只提醒你，派不派人你说了算') + '</b>'
    + '<button class="actBtn' + (ov.autoAudit ? ' blue' : '') + '" data-ksauditauto="' + (ov.autoAudit ? '0' : '1') + '">'
    + (ov.autoAudit ? '改成到期只提醒' : '改成到期自动派人去查') + '</button></div>'
    + '<div class="kvR"><span>眼下的麻烦</span><b>' + (fixing || paused
      ? fixing + ' 家在整改' + (paused ? '，' + paused + ' 家暂停供货' : '')
      : '没有供应商在整改，也没有暂停供货的') + '</b></div></div>';
}
function kitchenTabPlants(body, el, B, d) {
  var st = kitchenState();
  var html = '';
  if (!st.kitchens.length) {
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>还没有中央厨房</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有中央厨房，各店自己洗自己切——去看看候选园区，挑一块地把厂建起来。</div></div>';
  }
  st.kitchens.forEach(function (k) {
    var use = kitchenCapacityUse(k.id);
    var usePct = Math.round(use * 100);
    var covered = [];
    try { ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) { var c = kitchenCoverage(s.id); if (c && c.kitchenId === k.id) covered.push(s.name || ('店 ' + s.id)); }); } catch (e) {}
    var stateTxt = k.state === '投产' ? '已投产 · ' + kitchenFmtDate(k.openDay) + ' 起出货'
      : k.state === '建设中' ? '在建 · 第 ' + (k.buildDaysDone || 0) + ' / ' + k.buildDays + ' 天'
      : k.state === '立项' ? '已立项 · 审批' + (k.approvalStatus || '待审批')
      : k.state;
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>' + kitchenEsc(k.name) + '</h4>' +
      '<div class="kvR"><span>眼下的状态</span><b>' + stateTxt + '</b></div>' +
      '<div class="kvR"><span>厂房</span><b>' + kitchenEsc(k.park) + ' · ' + k.area + '㎡ · 月租 ' + kitchenMoney(k.rentMonthly) + '</b></div>' +
      (k.state === '投产' ? '<div class="kvR"><span>今天能出的货</span><b>' + kitchenEffectiveCapacity(k) + ' 份（' + (k.shifts || 1) + ' 班）</b></div>' +
        '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:6px">今天已经订了 ' + Math.round(use * kitchenEffectiveCapacity(k)) + ' 份，占 ' + usePct + '%</div><div class="bar2" style="margin-top:4px"><i style="width:' + Math.min(100, usePct) + '%"></i></div>' +
        (use >= 0.9 ? '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:6px">订货快排满了，再接新店得先加班次或者扩线。</div>' : '') +
        (use < KITCHEN_PARAMS.idleUseWarn ? '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:6px">活儿不满，月租 ' + kitchenMoney(k.rentMonthly) + ' 照付，闲着也是钱。</div>' : '') +
        '<div class="kvR"><span>在供的店</span><b>' + (covered.length ? kitchenEsc(covered.join('、')) : '还没有店归这座厂供') + '</b></div>' +
        kitchenPlanHtml(k) +
        '<div style="display:flex;gap:8px;margin-top:8px">' + ((k.shifts || 1) < 3 ? '<button class="actBtn" data-kshift="' + k.id + '">加一班</button>' : '') + '</div>'
      : k.state === '立项' && k.approvalStatus === '已批准' ? '<div style="display:flex;gap:8px;margin-top:8px"><button class="actBtn" data-kbuild="' + k.id + '">签约开工</button></div>'
      : k.state === '建设中' ? '<div class="bar2" style="margin-top:8px"><i style="width:' + Math.round((k.buildDaysDone || 0) / Math.max(1, k.buildDays) * 100) + '%"></i></div>'
      : '') +
      '</div>';
  });
  html += kitchenReconcileHtml() + kitchenProdRecordsHtml() + kitchenFestStockHtml();
  html += '<div class="miniCard glass"><h4>候选园区</h4>' +
    st.parks.map(function (p) {
      return '<div class="kvR"><span>' + kitchenEsc(p.name) + '<br><small style="color:var(--mut)">' + kitchenEsc(p.note) + ' · 还能租到 ' + p.maxArea + '㎡</small></span><b>月租 ¥' + p.rentPerM2 + '/㎡ · 租 ' + p.area + '㎡ 约 ' + kitchenMoney(p.rentPerM2 * p.area) + '/月</b><button class="actBtn" data-kpark="' + p.id + '">在这里立项</button></div>';
    }).join('') + '</div>';
  body.innerHTML = html;
  body.querySelectorAll('[data-kpark]').forEach(function (b) { b.addEventListener('click', function () { var k = kitchenProposeSite(b.dataset.kpark); if (k && typeof toastMsg === 'function') toastMsg('✔ ' + k.name + '已立项，审批通过后回来签约开工。'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kbuild]').forEach(function (b) { b.addEventListener('click', function () { var k = kitchenStartBuild(b.dataset.kbuild); if (k && typeof toastMsg === 'function') toastMsg('✔ 已签约动工，' + k.buildDays + ' 天后投产。'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kshift]').forEach(function (b) { b.addEventListener('click', function () { kitchenExpandShift(b.dataset.kshift); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kexp]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.kexp.split(':'); var r = kitchenProposeExpansion(p[0], p[1]); if (typeof toastMsg === 'function') toastMsg(r && r.ok === false ? r.reason : '✔ 已经报上去了，批了回来付首款开工。'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kexpstart]').forEach(function (b) { b.addEventListener('click', function () { var r = kitchenStartExpansion(b.dataset.kexpstart); if (typeof toastMsg === 'function') toastMsg(r && r.ok === false ? r.reason : '✔ 已开工，完工当天就能多出货。'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kprodmode]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.kprodmode.split(':'); kitchenSetProdPlan(p[0], p[1]); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kprodself]').forEach(function (b) { b.addEventListener('click', function () { var c = kitchenProdCfg(b.dataset.kprodself); kitchenSetProdPlan(b.dataset.kprodself, null, null, !c.selfMake); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kprodprio]').forEach(function (b) { b.addEventListener('click', function () {
    var p = b.dataset.kprodprio.split(':'); var c = kitchenProdCfg(p[0]);
    var sid = isNaN(+p[1]) ? p[1] : +p[1];
    var ids = c.priorityStoreIds.slice();
    var i = ids.indexOf(sid);
    if (i >= 0) ids.splice(i, 1); else ids.push(sid);
    kitchenSetProdPlan(p[0], ids.length ? '重点门店优先' : c.mode, ids);
    kitchenCenterHome(el, B, d);
  }); });
}
function kitchenTabSemis(body) {
  var semis = kitchenSemis();
  if (!semis.length) {
    body.innerHTML = '<div class="miniCard glass"><h4>厂里在做的半成品</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">厂里还没定下做哪些半成品，各店先自己洗自己切。</div></div>';
    return;
  }
  body.innerHTML = '<div class="miniCard glass"><h4>厂里在做的半成品</h4><table class="pl"><tr><th>半成品</th><th>类别</th><th>用的原料</th><th class="r">出成率</th><th class="r">能放几天</th><th>用在哪道菜上</th></tr>' +
    semis.map(function (s) {
      return '<tr><td>' + kitchenEsc(s.name) + '</td><td>' + kitchenEsc(s.kind) + '</td><td>' + kitchenEsc((s.invs || [s.inv]).join('、')) + '</td><td class="r">' + Math.round((s.yieldRate || 0) * 100) + '%</td><td class="r">' + s.shelfDays + ' 天</td><td>' + kitchenEsc((s.dishLinks || []).join('、') || '还没对上菜') + '</td></tr>';
    }).join('') + '</table><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">菜谱里标了由厂里先做好的段，店里领的就是这些半成品；没标的段还是毛菜到店、店里自己处理。</div></div>';
}
function kitchenTabFleet(body, el, B, d) {
  var st = kitchenState();
  var mode = st.fleet.mode || '第三方';
  var todayTrips = st.ledger.filter(function (e) { return e.kind === '趟次成本' && e.day >= kitchenDay() - 1; });
  var todayCost = todayTrips.reduce(function (n, e) { return n + (e.amount || 0); }, 0);
  body.innerHTML = '<div class="miniCard glass"><h4>货怎么送到店里</h4>' +
    '<div class="kvR"><span>现在用的法子</span><b>' + (mode === '自营' ? '自家车队（' + st.fleet.vehicles.length + ' 辆冷藏车）' : mode === '第三方' ? '外面的冷链公司' : '自家车和外面的车一起跑') + '</b></div>' +
    '<div class="kvR"><span>能送多远</span><b>' + (mode === '自营' ? KITCHEN_PARAMS.radiusSelfKm : KITCHEN_PARAMS.radiusThirdKm) + ' 公里内的店</b></div>' +
    '<div class="kvR"><span>最近一天送货花了</span><b>' + kitchenMoney(todayCost) + '</b></div>' +
    '<div class="kvR"><span>自家车划不划算</span><b>一天送货超过 ' + KITCHEN_PARAMS.selfBreakEvenKgPerDay + ' 公斤，自家车更便宜</b></div>' +
    '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' +
      ['自营', '第三方', '混合'].map(function (m) { return '<button class="actBtn' + (mode === m ? '' : ' blue') + '" data-kfleet="' + m + '">改成' + (m === '自营' ? '自家车队' : m === '第三方' ? '外面的冷链公司' : '两边一起跑') + '</button>'; }).join('') + '</div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">自家车队要先买车：一辆 ' + kitchenMoney(KITCHEN_PARAMS.vehiclePrice) + '，司机月薪 ' + kitchenMoney(KITCHEN_PARAMS.driverSalary) + '；外面的冷链公司按重量收钱，一公斤 ' + KITCHEN_PARAMS.thirdPerKg + ' 元。</div></div>' +
    kitchenColdHtml();
  body.querySelectorAll('[data-kfleet]').forEach(function (b) { b.addEventListener('click', function () { var r = kitchenSetFleetMode(b.dataset.kfleet); if (r && r.ok === false && r.needFounderConfirm && typeof confirm === 'function' && confirm(r.reason + '\n\n你确认亲手拍板买这批冷藏车吗？')) kitchenSetFleetMode(b.dataset.kfleet, null, { founderConfirmed: true }); else if (r && r.ok === false && typeof toastMsg === 'function') toastMsg(r.reason); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ktraceup]').forEach(function (b) { b.addEventListener('click', function () { var r = kitchenInvestTrace(); if (typeof toastMsg === 'function') toastMsg(r && r.ok === false ? r.reason : '✔ 追溯升级了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kcold]').forEach(function (b) { b.addEventListener('click', function () { var r = kitchenInvestColdEquip(); if (typeof toastMsg === 'function') toastMsg(r && r.ok === false ? r.reason : '✔ 温控设备上车了'); kitchenCenterHome(el, B, d); }); });
}
/* v2.46 冷链温控卡：设备档位、最近批次温度与去向、超温报警 */
function kitchenColdHtml() {
  var st = kitchenState();
  var cold = kitchenColdEquip();
  var recent = st.batches.filter(function (b) { return b && b.kind === 'PROC'; }).slice(-8).reverse();
  var html = '<div class="miniCard glass" style="margin-top:12px"><h4>车厢温度盯得紧不紧</h4>' +
    '<div class="kvR"><span>现在用的温控</span><b>' + kitchenEsc(cold.current.name) + ' · 车厢上限 ' + cold.limitC + '℃' +
    (cold.current.lossCut ? ' · 送货损耗降 ' + Math.round(cold.current.lossCut * 100) + '%' : '') + '</b></div>' +
    (cold.next ? '<div class="kvR"><span>再升一档</span><b>' + kitchenEsc(cold.next.name) + ' · 投入 ' + kitchenMoney(cold.next.cost) +
      ' · 维护 ' + kitchenMoney(cold.next.upkeepMonthly) + '/月 · 车厢再凉 ' + (cold.next.coolC - cold.current.coolC) + '℃</b>' +
      '<button class="actBtn" data-kcold="1">投入升档</button></div>'
      : '<div class="kvR"><span>温控档位</span><b>已经是最高档，全程温度都盯着</b></div>') +
    (cold.alarms.length ? cold.alarms.slice(-5).reverse().map(function (a) {
      return '<div style="font-size:12.5px;color:#F08A8A;font-weight:800;margin-top:6px">' + kitchenFmtDate(a.day) + ' 超温：' + kitchenEsc(a.note) + '</div>';
    }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:6px">最近没有超温的批次，车厢温度都在上限以内。</div>') +
    (recent.length ? recent.map(function (b) {
      var t = kitchenColdTrace(b.id);
      var temp = t.temps.length ? t.temps[t.temps.length - 1].tempC + '℃' : '还没记温度';
      return '<div class="kvR"><span>' + kitchenEsc(t.semiName) + ' · ' + kitchenEsc(b.id) + '<br><small style="color:var(--mut)">去了 ' +
        (t.stores.length ? t.stores.map(function (s) { return kitchenEsc(s.storeName) + ' ' + s.qty + ' 份'; }).join('、') : '还没分到店') +
        '</small></span><b>车厢 ' + temp + '</b></div>';
    }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:6px">还没有出厂的批次，厂投产送货后每批货的温度和去向都记在这里。</div>') +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">在路越久、到得越晚，车厢越热；超了上限坏掉的份数真扣钱。温控升档车厢更凉，损耗跟着降。</div></div>' +
    kitchenTraceHtml();
  return html;
}
/* v2.48 追溯卡：档位、维护、出品登记与精准召回的账摆明 */
function kitchenTraceHtml() {
  var t = kitchenTraceLevel();
  var html = '<div class="miniCard glass" style="margin-top:12px"><h4>这批货最后做成了什么菜</h4>' +
    '<div class="kvR"><span>现在记到哪一步</span><b>' + kitchenEsc(t.current.name) +
    (t.level >= 1 ? ' · 维护 ' + kitchenMoney(t.current.upkeepMonthly) + '/月' + (t.arrears ? '（维护费欠着，登记暂停）' : '') : ' · 只记批次去了哪家店') +
    ' · 出事运回费率 ' + Math.round(t.current.reverseRate * 1000) / 10 + '%</b></div>' +
    (t.next ? '<div class="kvR"><span>再升一档</span><b>' + kitchenEsc(t.next.name) + ' · 投入 ' + kitchenMoney(t.next.cost) +
      ' · 维护 ' + kitchenMoney(t.next.upkeepMonthly) + '/月 · 运回费率降到 ' + Math.round(t.next.reverseRate * 1000) / 10 + '%</b>' +
      '<button class="actBtn" data-ktraceup="1">投入升档</button></div>'
      : '<div class="kvR"><span>追溯档位</span><b>已经是最高档，每份菜用的哪批货都查得到</b></div>') +
    (t.servings.length ? t.servings.slice(-6).reverse().map(function (r) {
      return '<div class="kvR"><span>' + kitchenEsc(r.storeName) + ' · 「' + kitchenEsc(r.dishName) + '」<br><small style="color:var(--mut)">批次 ' + kitchenEsc(r.batchId) + '</small></span><b>做了 ' + r.qty + ' 份，卖了 ' + r.soldQty + ' 份，还剩 ' + r.leftQty + ' 份</b></div>';
    }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:6px">还没有出品登记。升到门店出品登记后，每批货到店做成什么菜、卖了多少都记着。</div>') +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">记得到菜、记得清卖了多少，出事就只收各店还没卖掉的那部分，报废和运回都省；记不清就只能整批召回。</div></div>';
  return html;
}
/* v2.48 门店食安页：各店公示星级、评级依据、预警与整改升星 */
function kitchenTabQuality(body, el, B, d) {
  var stars = kitchenStoreStars();
  var P = KITCHEN_PARAMS.v248.star;
  var html = '<div class="miniCard glass" style="margin-bottom:12px"><h4>各店门口挂几颗星</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700">星级按店里卫生、监管检查、客人投诉、送货超温和没结的问题单评，挂在门口给客人看。星比开局高，进店的人多；掉星先预警，' + P.warnDays + ' 天整改期改不回来才真摘星。</div></div>';
  if (!stars.length) {
    html += '<div class="miniCard glass"><h4>还没有门店</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有门店公示星级。</div></div>';
  }
  stars.forEach(function (x) {
    var starTxt = '';
    for (var i = 0; i < 5; i++) starTxt += i < x.stars ? '★' : '☆';
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>' + kitchenEsc(x.storeName) + ' · ' + starTxt + ' ' + x.stars + ' 星</h4>' +
      '<div class="kvR"><span>眼下评级</span><b>' + x.score + ' 分（卫生 ' + x.parts.health +
      (x.parts.inspection != null ? ' · 最近检查 ' + x.parts.inspection + ' 分' : ' · 还没被检查过') +
      ' · 近月投诉 ' + x.parts.complaints + ' 起 · 超温批次 ' + x.parts.tempAlarms + ' 批 · 没结的问题单 ' + x.parts.openIssues + ' 张）</b></div>' +
      (x.warnUntil ? '<div style="font-size:12.5px;color:#F08A8A;font-weight:800;margin-top:6px">掉星预警：' + kitchenFmtDate(x.warnUntil) + '前改不回来，公示就要掉到 ' + x.targetStars + ' 星。</div>' : '') +
      (x.invest ? '<div class="kvR"><span>整改升星</span><b>正在改，' + kitchenFmtDate(x.invest.dueDay) + '验收重新公示</b></div>'
        : x.stars >= 5 && x.targetStars >= 5 ? '<div class="kvR"><span>星级</span><b>五星守住了，不用再砸钱</b></div>'
        : '<div class="kvR"><span>整改升星</span><b>投入 ' + kitchenMoney(P.investBase * x.stars) + '，' + P.investDays + ' 天验收，卫生真涨、星级重新公示</b>' +
          '<button class="actBtn" data-kstar="' + x.storeId + '">投入整改</button></div>') +
      '</div>';
  });
  body.innerHTML = html;
  body.querySelectorAll('[data-kstar]').forEach(function (b) { b.addEventListener('click', function () {
    var sid = isNaN(+b.dataset.kstar) ? b.dataset.kstar : +b.dataset.kstar;
    var r = kitchenInvestStoreStar(sid);
    if (typeof toastMsg === 'function') toastMsg(r && r.ok === false ? r.reason : '✔ 整改开始了，验收后重新公示');
    kitchenCenterHome(el, B, d);
  }); });
}

/* v2.28 送货排班：三档排法同屏比运费、损耗与迟到，线路与到店时刻逐店摆出 */
function kitchenTabSchedule(body, el, B, d) {
  var st = kitchenState();
  var running = st.kitchens.filter(function (k) { return k.state === '投产'; });
  var strategy = kitchenScheduleStrategy();
  var labels = { '时效优先': '赶早送到', '均衡': '照常送', '成本优先': '省钱拼车' };
  var html = '<div class="miniCard glass" style="margin-bottom:12px"><h4>货怎么排着送</h4>' +
    '<div class="kvR"><span>现在用的排法</span><b>' + labels[strategy] + '</b></div>' +
    '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' +
    Object.keys(labels).map(function (s) { return '<button class="actBtn' + (strategy === s ? '' : ' blue') + '" data-ksched="' + s + '">' + labels[s] + '</button>'; }).join('') + '</div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">赶早送到：车次多、远店先送，运费贵，货到得早，损耗低。省钱拼车：一趟串好几家，运费省，排在后面的店到得晚，迟到损耗和缺货都跟着涨，店里口碑也受影响。门店 9:00 前要收到货备午市。</div></div>';
  if (!running.length) {
    html += '<div class="miniCard glass"><h4>还没有厂投产</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有厂投产，没有货要排着送——先去厂房与园区把厂建起来。</div></div>';
  }
  running.forEach(function (k) {
    var plans = Object.keys(labels).map(function (s) { return kitchenDeliveryPlan(k.id, s); });
    var cur = plans.filter(function (p) { return p.strategy === strategy; })[0];
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>' + kitchenEsc(k.name) + '今天的送货</h4>' +
      '<table class="pl"><tr><th>排法</th><th class="r">几趟车</th><th class="r">运费</th><th class="r">损耗</th><th class="r">迟到的店</th><th class="r">缺货</th><th class="r">一共花</th></tr>' +
      plans.map(function (p) {
        return '<tr><td>' + labels[p.strategy] + (p.strategy === strategy ? '（在用）' : '') + '</td><td class="r">' + p.totals.trips + ' 趟</td><td class="r">' + kitchenMoney(p.totals.freight) + '</td><td class="r">' + p.totals.wastePortions + ' 份 · ' + kitchenMoney(p.totals.wasteCost) + '</td><td class="r">' + p.totals.lateStores + ' 家</td><td class="r">' + p.totals.stockoutPortions + ' 份</td><td class="r">' + kitchenMoney(p.totals.totalCost) + '</td></tr>';
      }).join('') + '</table>' +
      (cur.routes.length ? cur.routes.map(function (r) {
        return '<div class="kvR"><span>' + r.name + ' · ' + kitchenFmtMin(r.departMin) + ' 出发 · ' + r.demand + ' 份</span><b>' +
          r.stops.map(function (s) {
            return kitchenEsc(s.storeName) + ' ' + kitchenFmtMin(s.arriveMin) + ' 到' +
              (s.lateMin ? '（迟到 ' + s.lateMin + ' 分钟，损耗 ' + s.wastePortions + ' 份' + (s.stockoutPortions ? '，缺货 ' + s.stockoutPortions + ' 份' : '') + '）' : '');
          }).join(' → ') + '</b></div>';
      }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这座厂还没有在供的店，今天没有货要送。</div>') +
      '</div>';
  });
  body.innerHTML = html;
  body.querySelectorAll('[data-ksched]').forEach(function (b) { b.addEventListener('click', function () { kitchenSetScheduleStrategy(b.dataset.ksched); kitchenCenterHome(el, B, d); }); });
}

/* v2.30 供应商合作页：谈账期、下单、签独家、锁价、断供应急、核查立案。
 * 文案只写买卖上的事：价钱、账期、关系、断供，不写实现原理。 */
function kitchenTabSupply(body, el, B, d) {
  var ov = kitchenSupplyOverview();
  var P = KITCHEN_PARAMS.supply;
  function toast(r, okText) {
    if (typeof toastMsg !== 'function') return;
    toastMsg(r && r.ok === false ? r.reason : okText);
  }
  /* v2.66：大额采购先拦下请老板确认，亲手点确认才下单 */
  function act(fn, okText) {
    var r = fn(null);
    if (r && r.ok === false && r.needFounderConfirm && typeof confirm === 'function' &&
        confirm(r.reason + '\n\n你确认亲手拍板办这件事吗？')) r = fn({ founderConfirmed: true });
    toast(r, okText);
  }
  var html = kitchenQualitySummaryHtml() +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>这阵子欠供应商的钱</h4>' +
    '<div class="kvR"><span>还没付的货款</span><b>' + kitchenMoney(ov.payableSum) + '（' + ov.payables.length + ' 笔）</b></div>' +
    (ov.payables.length ? ov.payables.map(function (p) {
      var q = kitchenEarlyPayQuote(p.id);
      return '<div class="kvR"><span>' + kitchenEsc(p.supName) + ' · ' + kitchenEsc(p.note) +
        (q.canPay && q.discount ? '<br><small style="color:#7BC98F">现在付赶得上早付折扣，省 ' + kitchenMoney(q.discount) + '</small>'
          : q.canPay && q.hasTerms ? '<br><small style="color:var(--mut)">早付折扣的 ' + q.windowDays + ' 天窗口过了，现在付是全额</small>' : '') +
        '</span><b>' + kitchenMoney(p.amount + (p.lateFee || 0)) + ' · ' +
        (p.state === '逾期' ? '已逾期，罚息 ' + kitchenMoney(p.lateFee || 0) : kitchenFmtDate(p.dueDay) + '付') + '</b>' +
        (q.canPay ? '<button class="actBtn" data-ksearlypay="' + p.id + '">现在付清（' + kitchenMoney(q.payAmount) + '）</button>' : '') + '</div>';
    }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">没有欠款，账面干净。</div>') +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">跟供应商谈下早付折扣后，下单起 10 天内付清能便宜一截；现金宽裕时提前付，省下的都是真钱，关系也更铁。</div>' +
    (ov.deliveries.length ? '<div class="kvR"><span>在路上的货</span><b>' + ov.deliveries.map(function (x) { return kitchenEsc(x.supName) + ' ' + kitchenEsc(x.inv) + ' ×' + x.qty + '（' + kitchenFmtDate(x.arriveDay) + '到）'; }).join('；') + '</b></div>' : '') +
    '<div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap"><span style="font-size:12.5px;font-weight:700;color:var(--mut)">每次订多少</span>' +
    '<input id="ksQty" type="number" value="300" min="1" style="width:90px;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#fff;padding:6px 8px;font:inherit">' +
    '<span style="font-size:12px;color:var(--mut);font-weight:700">下单、应急、锁价、竞标都按这个量算</span>' +
    '<span style="font-size:12.5px;font-weight:700;color:var(--mut)">年框一年承诺订多少</span>' +
    '<input id="ksAnnual" type="number" value="12000" min="3000" style="width:90px;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#fff;padding:6px 8px;font:inherit"></div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">年框承诺值多少钱，按一年订量乘今天的到手价估算；订不到八成要赔违约金。今天没行情价，就算不出承诺值多少钱，年框先不签。</div></div>';
  ov.suppliers.forEach(function (s) {
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>' + kitchenEsc(s.name) + ' · ' + s.cat + (s.exclusive ? '（独家到' + kitchenFmtDate(s.exclusive.endDay) + '）' : '') + '</h4>' +
      (s.outage ? '<div style="font-size:12.5px;color:#F08A8A;font-weight:800;margin-bottom:6px">正断供：' + kitchenEsc(s.outage.why) + '，' + kitchenFmtDate(s.outage.endDay) + '后恢复。' + (s.outage.handled ? '已经找备选顶上了。' : '还没处置，店里等米下锅。') + '</div>' : '') +
      '<div class="kvR"><span>' + kitchenEsc(s.inv) + '今天市价 / 到手价</span><b>' + s.spot + ' 元 / ' + s.unitPrice + ' 元</b></div>' +
      '<div class="kvR"><span>账期</span><b>' + (s.termsDays === 0 ? '现款现货' : s.termsDays + ' 天') + '（平均 ' + P.baseTermsDays + ' 天）</b></div>' +
      '<div class="kvR"><span>关系</span><b>' + s.relWord + ' · 准时率 ' + s.onTime + '%</b></div>' +
      '<div class="kvR"><span>早付折扣</span><b>' + (s.earlyPay
        ? '下单起 ' + s.earlyPay.windowDays + ' 天内付清便宜 ' + Math.round(s.earlyPay.rate * 1000) / 10 + '%'
        : '还没谈（等级越高、关系越铁，谈下的折扣越大）') + '</b></div>' +
      '<div class="kvR"><span>合作与质量</span><b>' + (s.partnerLevel === 2 ? '深度战略合作' : s.partnerLevel === 1 ? '战略合作' : '普通供货') +
        (s.partnerCat ? ' · ' + s.cat + '专供' : '') + ' · 质量分 ' + s.qualityScore + (s.strikes ? ' · 记过 ' + s.strikes + ' 次' : '') +
        (s.rectifyUntil ? ' · 整改到' + kitchenFmtDate(s.rectifyUntil) : '') + '</b></div>' +
      (function () {
        var g = kitchenSupplierGrades().filter(function (x) { return x.id === s.id; })[0];
        if (!g) return '';
        var last = g.history[g.history.length - 1];
        return '<div class="kvR"><span>供应商等级</span><b>' + g.grade + ' 级 · 综合 ' + g.score + ' 分（质量 ' + g.qualityScore + '、准时 ' + g.onTime + '%、关系 ' + g.rel + '）' +
          (g.grade === 'A' ? ' · 账期多给 7 天、到货优先快 1 天' : g.grade === 'C' ? ' · 账期少 7 天、到货排后面慢 1 天' : ' · 账期到货照谈好的来') +
          ' · 实际账期 ' + g.effectiveTerms + ' 天、' + g.leadDays + ' 天到货' +
          ' · 下次审核' + kitchenFmtDate(g.nextAuditDay) + '（每 ' + g.auditDays + ' 天查一次）</b></div>' +
          (last ? '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">' + kitchenFmtDate(last.day) + '定为 ' + last.to + ' 级：' + kitchenEsc(last.why) + '。升到 A 级账期更宽松、排产优先；降到 C 级账期收紧、勤查审核，先整改、改不好换备选。</div>' : '');
      })() +
      (function () {
        var a = kitchenSupplierAudits().filter(function (x) { return x.id === s.id; })[0];
        if (!a) return '';
        return '<div class="kvR"><span>到厂审核</span><b>' +
          (a.suspended ? '已暂停供货到' + kitchenFmtDate(a.suspendedUntil) + '，等整改验收'
            : a.finding ? (a.finding.state === '整改中' ? a.finding.level + '问题整改中，' + kitchenFmtDate(a.finding.dueDay) + '验收'
              : a.finding.state === '待复审' ? '整改验收过了，等派人复审'
              : '查出' + a.finding.level + '问题，等整改（投入 ' + kitchenMoney(a.finding.rectifyCost) + '）')
            : a.lastDay ? '上次' + a.lastMode + '审核 ' + a.lastScore + ' 分（' + a.level + '），下次定期' + kitchenFmtDate(a.nextDueDay)
            : '还没派人去查过，下次定期' + kitchenFmtDate(a.nextDueDay)) +
          ' · 来货合格率约 ' + Math.round(a.passRate * 1000) / 10 + '%</b></div>';
      })() +
      (s.framework ? '<div class="kvR"><span>年框</span><b>一年承诺 ' + s.framework.annualQty + '，已订 ' + s.framework.fulfilledQty + '，便宜 ' +
        Math.round(s.framework.disc * 1000) / 10 + '%，' + kitchenFmtDate(s.framework.endDay) + '到期</b></div>' : '') +
      '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;align-items:center"><span style="font-size:12px;font-weight:700;color:var(--mut)">谈账期</span>' +
      P.termsOptions.filter(function (t) { return t !== s.termsDays; }).map(function (t) {
        return '<button class="actBtn blue" data-ksnego="' + s.id + ':' + t + '">' + (t === 0 ? '现款' : t + ' 天') + '</button>';
      }).join('') +
      (s.earlyPay
        ? '<button class="actBtn blue" data-ksearlynego="' + s.id + '">重谈早付折扣</button><button class="actBtn blue" data-ksearlyend="' + s.id + '">解早付折扣</button>'
        : '<button class="actBtn" data-ksearlynego="' + s.id + '">谈早付折扣</button>') + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">' +
      (s.outage
        ? '<button class="actBtn" data-ksemg="' + s.cat + ':0">找备选' + kitchenEsc(s.alt) + '应急（明天到，贵 ' + Math.round(P.emergencyPremium * 100) + '%）</button>' +
          '<button class="actBtn red" data-ksemg="' + s.cat + ':1">加急今天到（贵 ' + Math.round(P.emergencyFastPremium * 100) + '%）</button>'
        : '<button class="actBtn" data-ksorder="' + s.id + '">下单订' + kitchenEsc(s.inv) + '</button>') +
      (s.exclusive
        ? '<button class="actBtn blue" data-ksexit="' + s.exclusive.dealId + '">提前解独家（保证金退一半）</button>'
        : '<button class="actBtn blue" data-ksexcl="' + s.id + ':90">签 90 天独家（便宜 ' + Math.round(P.exclusive[90].disc * 100) + '%，保证金 ' + kitchenMoney(P.exclusive[90].deposit) + '）</button>' +
          '<button class="actBtn blue" data-ksexcl="' + s.id + ':180">签 180 天独家（便宜 ' + Math.round(P.exclusive[180].disc * 100) + '%，保证金 ' + kitchenMoney(P.exclusive[180].deposit) + '）</button>') +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">' +
      (s.framework
        ? '<button class="actBtn blue" data-ksfwend="' + s.framework.dealId + '">提前解年框（按剩余承诺赔）</button>'
        : '<button class="actBtn blue" data-ksfw="' + s.id + '">签年框（量价便宜，订不到八成赔）</button>') +
      '<button class="actBtn blue" data-ksbid="' + s.cat + '">开竞标比价</button>' +
      (s.partnerLevel < 2 ? '<button class="actBtn blue" data-kspartner="' + s.id + '">' + (s.partnerLevel === 1 ? '升深度战略合作' : '升战略合作') + '</button>' : '') +
      (s.partnerLevel > 0 ? '<button class="actBtn blue" data-ksjoint="' + s.id + '">联合研发（' + kitchenMoney(P.partner.jointRdCost) + '）</button>' : '') +
      (s.partnerLevel > 0 ? (s.partnerCat
        ? '<button class="actBtn blue" data-kspcat="' + s.id + ':0">解' + s.cat + '专供</button>'
        : '<button class="actBtn blue" data-kspcat="' + s.id + ':1">把' + s.cat + '专供给他</button>') : '') +
      (s.outage && !s.outage.claimed ? '<button class="actBtn red" data-ksclaim="' + s.outage.id + '">断供索赔</button>' : '') +
      '<button class="actBtn blue" data-ksrectify="' + s.id + '">下整改通知</button>' +
      '<button class="actBtn blue" data-ksaudit="' + s.id + ':定期">派人定期审核（' + kitchenMoney(KITCHEN_PARAMS.v248.audit.feeRegular) + '）</button>' +
      '<button class="actBtn blue" data-ksaudit="' + s.id + ':突击">突击审核（' + kitchenMoney(KITCHEN_PARAMS.v248.audit.feeSurprise) + '）</button>' +
      '<button class="actBtn blue" data-ksauditrectify="' + s.id + '">审核问题整改</button>' +
      ((s.strikes >= P.quality.eliminateStrikes || s.qualityScore < P.quality.eliminateQualityLine)
        ? '<button class="actBtn red" data-kselim="' + s.id + '">淘汰换备选' + kitchenEsc(s.alt) + '</button>' : '') +
      '</div>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">账期拖得越长，到手价越贵，关系也越僵；主动缩短、付款守时，关系就回升。签了独家' + s.cat + '只能找他一家，他断供就全断。年框承诺量越大越便宜，战略合作的优待随关系走。</div></div>';
  });
  if (ov.bids.length) {
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>等着定标的竞标</h4>' + ov.bids.map(function (b) {
      return '<div class="kvR"><span>' + b.cat + ' · ' + kitchenEsc(b.inv) + ' ×' + b.qty + '（' + kitchenFmtDate(b.expiresDay) + '前定）</span></div>' +
        b.bidders.map(function (x, i) {
          return '<div class="kvR"><span>' + kitchenEsc(x.name) + (i === b.recommended ? '（推荐）' : '') + '<br><small style="color:var(--mut)">' +
            x.unitPrice + ' 元 · ' + x.termsDays + ' 天账期 · 准时 ' + x.onTime + '% · 质量 ' + x.quality + ' · 综合 ' + x.score + ' 分</small></span>' +
            '<button class="actBtn' + (i === b.recommended ? '' : ' blue') + '" data-ksaward="' + b.id + ':' + i + '">定给这家</button></div>';
        }).join('') +
        '<div style="display:flex;gap:6px;margin-top:6px"><button class="actBtn blue" data-ksbidcancel="' + b.id + '">取消这场竞标</button></div>';
    }).join('') + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">评标看价钱、账期、准时、质量四样。没选推荐的又贵太多，审计那边会盯。</div></div>';
  }
  if (ov.priceAlerts.length) {
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>原料涨价了</h4>' + ov.priceAlerts.map(function (a) {
      var subs = kitchenSubstituteOptions(a.inv);
      var advice = kitchenMenuPriceAdvice(a.inv);
      return '<div class="kvR"><span>' + kitchenEsc(a.inv) + '一周涨了 ' + Math.round(a.risePct * 100) + '%<br><small style="color:var(--mut)">' +
        a.baseSpot + ' 元 → ' + a.spot + ' 元</small></span></div>' +
        '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">' +
        '<button class="actBtn" data-ksstockpile="' + a.inv + '">囤一批躲涨价</button>' +
        (advice.length ? '<button class="actBtn blue" data-ksmenuprice="' + a.inv + '">菜单跟着调价</button>' : '') +
        subs.slice(0, 2).map(function (x) {
          return '<button class="actBtn blue" data-kssub="' + x.dishId + ':' + x.fromInv + ':' + x.toInv + '">「' + kitchenEsc(x.dishName) + '」换' + kitchenEsc(x.toInv) + '</button>';
        }).join('') + '</div>' +
        (advice.length ? '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">调价建议：' +
          advice.map(function (x) { return '「' + kitchenEsc(x.dishName) + '」' + x.price + '→' + x.suggestedPrice + ' 元'; }).join('、') + '</div>' : '');
    }).join('') + '</div>';
  }
  if (ov.qualityCases.length) {
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>质量问题等处置</h4>' + ov.qualityCases.map(function (c) {
      return '<div class="kvR"><span>' + kitchenEsc(c.supName) + ' · ' + kitchenEsc(c.inv) + '不合格 ' + c.qty + '<br><small style="color:var(--mut)">' +
        kitchenEsc(c.reason) + '，货值 ' + kitchenMoney(c.value) + '，退货索赔 ' + kitchenMoney(c.claim) + '</small></span></div>' +
        '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">' +
        '<button class="actBtn red" data-ksqreturn="' + c.id + '">退货索赔</button>' +
        '<button class="actBtn blue" data-ksqkeep="' + c.id + '">留用折价</button></div>';
    }).join('') + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">退货索赔先抵还没付的货款，余下进账，不会拿两份。</div></div>';
  }
  if (ov.jointProjects.length) {
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>在做的联合研发</h4>' + ov.jointProjects.map(function (j) {
      return '<div class="kvR"><span>跟' + kitchenEsc(j.supName) + '改' + kitchenEsc(j.inv) + '的规格</span><b>' + kitchenFmtDate(j.endDay) + '出结果</b></div>';
    }).join('') + '</div>';
  }
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>把原料价先锁住</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:8px">怕涨价就先锁：预付两成保证金，到期市价涨了对方补差价、跌了我们补，保证金退回。</div>' +
    ['五花肉（冷鲜）', '青菜（时令）', '冻品虾仁', '面粉（高筋）', '辣椒（干）'].map(function (inv) {
      return '<div class="kvR"><span>' + inv + ' · 今天 ' + kitchenSupplySpot(inv) + ' 元</span><b>' +
        P.lockDays.map(function (dd) { return '<button class="actBtn blue" data-kslock="' + inv + ':' + dd + '">锁 ' + dd + ' 天</button>'; }).join(' ') + '</b></div>';
    }).join('') +
    (ov.locks.length ? ov.locks.map(function (l) {
      return '<div class="kvR"><span>已锁 ' + kitchenEsc(l.inv) + ' ×' + l.qty + ' @' + l.lockPrice + ' 元</span><b>' + kitchenFmtDate(l.endDay) + '到期结算 · 保证金 ' + kitchenMoney(l.margin) + '</b></div>';
    }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:6px">眼下没有锁着的原料。</div>') + '</div>';
  /* v2.43 全球采购：海外报价与国内价同屏比，锁汇 / 敞口下单，仓与配额摆明 */
  var gov = kitchenGlobalOverview();
  var fxSymbol = {};
  gov.fx.forEach(function (f) { fxSymbol[f.code] = f.symbol; });
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>全球采购与进口原料</h4>' +
    '<div class="kvR"><span>今天汇率</span><b>' + gov.fx.map(function (f) {
      return f.name + ' ' + f.rate + '（一周' + (f.change7dPct >= 0 ? '涨' : '跌') + Math.abs(Math.round(f.change7dPct * 1000) / 10) + '%）';
    }).join(' · ') + '</b></div>' +
    '<div class="kvR"><span>汇兑与关税</span><b>汇兑' + (gov.fxPnl >= 0 ? '赚' : '亏') + ' ' + kitchenMoney(Math.abs(gov.fxPnl)) +
    ' · 累计缴关税 ' + kitchenMoney(gov.totalDuty) + ' · 配额按 ' + gov.quotaYear + ' 年算</b></div>' +
    '<div style="display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap"><span style="font-size:12.5px;font-weight:700;color:var(--mut)">货先送到</span>' +
    '<select id="ksDest" style="background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#fff;padding:6px 8px;font:inherit">' +
    '<option value="">直达中央厨房</option>' +
    gov.warehouses.map(function (w) { return '<option value="' + w.id + '">' + kitchenEsc(w.name) + '</option>'; }).join('') +
    '</select><span style="font-size:12px;color:var(--mut);font-weight:700">订多少按上面的「每次订多少」算</span></div>' +
    gov.items.map(function (q) {
      return '<div class="kvR"><span>' + kitchenEsc(q.name) + ' · ' + kitchenEsc(q.origin) + kitchenEsc(q.supplier) +
        '<br><small style="color:var(--mut)">报价 ' + fxSymbol[q.currency] + q.unitFx + '/' + q.currency + '，汇率 ' + q.rate +
        '，海运 ' + q.shipDays + ' 天 + 清关 ' + q.customsDays + ' 天；今年配额还剩 ' + q.quotaRemaining + '/' + q.quotaPerYear +
        '（配额内关税 ' + Math.round(q.dutyInRate * 100) + '%，超了 ' + Math.round(q.dutyOverRate * 100) + '%）' +
        (q.surcharge ? '；国内涨价，海外报价跟涨 ' + Math.round(q.surcharge * 100) + '%' : '') + '</small></span>' +
        '<b>到岸约 ' + q.landedUnit + ' 元 · ' + kitchenEsc(q.domesticName) + ' ' + q.domesticUnit + ' 元（' +
        (q.diffPct <= 0 ? '便宜 ' + Math.abs(Math.round(q.diffPct * 1000) / 10) + '%' : '贵 ' + Math.round(q.diffPct * 1000) / 10 + '%') + '）</b></div>' +
        '<div style="display:flex;gap:6px;margin:4px 0 8px;flex-wrap:wrap">' +
        '<button class="actBtn" data-ksimp="' + q.itemId + ':锁汇">锁汇下单订' + kitchenEsc(q.name) + '</button>' +
        '<button class="actBtn blue" data-ksimp="' + q.itemId + ':敞口">敞口下单（先付两成定金）</button></div>';
    }).join('') +
    (gov.orders.length ? gov.orders.map(function (o) {
      return '<div class="kvR"><span>在途 ' + kitchenEsc(o.name) + ' ×' + o.qty + ' · ' + kitchenEsc(o.supplier) + ' · ' + o.fxMode + '</span><b>' +
        (o.state === '待缴税' ? '货扣在海关，等缴关税' : o.state === '清关中' ? kitchenFmtDate(o.clearDay) + '清关完入库'
          : kitchenFmtDate(o.shipArriveDay) + (o.warehouseName ? '到' + kitchenEsc(o.warehouseName) : '到港')) + '</b></div>';
    }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">眼下没有在途的进口单。锁汇下单把汇率定死、货款付清；敞口只付两成定金，尾款到货时按那天汇率结，赚亏看汇率脸色。</div>') +
    (gov.withdrawals.length ? gov.withdrawals.map(function (w) {
      return '<div class="kvR"><span>提货 ' + kitchenEsc(w.name) + ' 净 ' + w.netQty + ' · ' + kitchenEsc(w.warehouseName) + '</span><b>' +
        (w.state === '待缴税' ? '货扣在海关，等缴关税' : w.kind === '保税仓' ? kitchenFmtDate(w.arriveDay) + '入中央厨房'
          : kitchenFmtDate(w.clearDay) + '清关后入中央厨房') + '</b></div>';
    }).join('') : '') +
    gov.warehouses.map(function (w) {
      return '<div class="kvR"><span>' + kitchenEsc(w.name) + ' · ' + w.kind + '<br><small style="color:var(--mut)">月租 ' + kitchenMoney(w.rentMonthly) +
        '，' + kitchenFmtDate(w.nextRentDay) + '续付' + (w.arrears ? '，租金欠着、仓方不放货' : '') +
        '；仓里 ' + w.stockTotal + '/' + w.capacityKg + '，压着现金 ' + kitchenMoney(w.stockValue) + '</small></span>' +
        '<button class="actBtn blue" data-kswhend="' + w.id + '">退租</button></div>' +
        (w.stock.length ? w.stock.map(function (s) {
          return '<div class="kvR"><span>仓里有 ' + kitchenEsc(s.name) + ' ×' + s.qty + '（均价 ' + s.avgCost + ' 元）</span>' +
            '<button class="actBtn" data-kswhwd="' + w.id + ':' + s.itemId + '">提货入中央厨房</button></div>';
        }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">仓里还空着，下进口单时把货先送到这里囤着。</div>');
    }).join('') +
    gov.warehouseOptions.filter(function (o) { return !o.rented; }).map(function (o) {
      return '<div class="kvR"><span>' + kitchenEsc(o.name) + ' · ' + o.kind + '<br><small style="color:var(--mut)">' + kitchenEsc(o.note) +
        '；能囤 ' + o.capacityKg + '</small></span><b>月租 ' + kitchenMoney(o.rentMonthly) + '</b>' +
        '<button class="actBtn blue" data-kswhrent="' + o.id + '">租' + kitchenEsc(o.name) + '</button></div>';
    }).join('') +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">进口货到仓按国内同类原料入库，店里照常用；配额用完再进口，关税按加征税率缴，到岸价一下就贵过国内。保税仓提货时才缴关税，海外仓要用时整船发回清关。</div></div>';
  html += '<div class="miniCard glass"><h4>采购那边要盯的事</h4>' +
    (ov.flags.length ? ov.flags.map(function (f) {
      return '<div class="kvR"><span>' + kitchenEsc(f.kind) + ' · ' + kitchenEsc(f.supplier) + '<br><small style="color:var(--mut)">' + kitchenEsc(f.text) + '</small></span><b>' + f.level + '风险</b>' +
        (f.filedDay ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已立案</span>' : '<button class="actBtn red" data-ksfraud="' + f.key + '">立案调查</button>') + '</div>';
    }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">账期、独家、锁价都摆在明面上，没什么要盯的。</div>') + '</div>';
  body.innerHTML = html;
  function qty() { var q = body.querySelector('#ksQty'); return q ? Math.max(1, Math.round(+q.value || 0)) : 300; }
  body.querySelectorAll('[data-ksnego]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.ksnego.split(':'); toast(kitchenNegotiateTerms(p[0], +p[1]), '✔ 账期谈妥了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksearlynego]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenNegotiateEarlyPay(b.dataset.ksearlynego), '✔ 早付折扣谈妥了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksearlyend]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenEndEarlyPay(b.dataset.ksearlyend), '✔ 早付折扣解了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksearlypay]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenPayPayableEarly(b.dataset.ksearlypay), '✔ 提前付清了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksorder]').forEach(function (b) { b.addEventListener('click', function () { act(function (o) { return kitchenPlaceOrder(b.dataset.ksorder, qty(), o); }, '✔ 单下好了，等到货'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksexcl]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.ksexcl.split(':'); toast(kitchenSignExclusive(p[0], +p[1]), '✔ 独家签好了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksexit]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenEndExclusive(b.dataset.ksexit), '✔ 独家解了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kslock]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.kslock.split(':'); act(function (o) { return kitchenLockPrice(p[0], qty(), +p[1], o); }, '✔ 价锁住了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksemg]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.ksemg.split(':'); act(function (o) { return kitchenEmergencyBuy(p[0], qty(), p[1] === '1', o); }, '✔ 应急单接了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksfraud]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenFileFraud(b.dataset.ksfraud), '✔ 已立案，审计风控中心接手'); kitchenCenterHome(el, B, d); }); });
  function annualQty() { var q = body.querySelector('#ksAnnual'); return q ? Math.max(1, Math.round(+q.value || 0)) : 12000; }
  body.querySelectorAll('[data-ksfw]').forEach(function (b) { b.addEventListener('click', function () { act(function (o) { return kitchenSignFramework(b.dataset.ksfw, annualQty(), o); }, '✔ 年框签好了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksfwend]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenEndFramework(b.dataset.ksfwend), '✔ 年框解了，账算清了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksbid]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenOpenBid(b.dataset.ksbid, qty()), '✔ 竞标开了，看报价定标'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksaward]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.ksaward.split(':'); act(function (o) { return kitchenAwardBid(p[0], +p[1], o); }, '✔ 定标了，等到货'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksbidcancel]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenCancelBid(b.dataset.ksbidcancel), '✔ 竞标取消了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kspartner]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenUpgradePartner(b.dataset.kspartner), '✔ 合作升档了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksjoint]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenStartJointRd(b.dataset.ksjoint), '✔ 联合研发开工了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kspcat]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.kspcat.split(':'); toast(kitchenSetPartnerCategory(p[0], p[1] === '1'), '✔ 专供安排好了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksclaim]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenClaimOutageCompensation(b.dataset.ksclaim), '✔ 索赔到账'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksaudit]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.ksaudit.split(':'); act(function (o) { return kitchenAuditSupplier(p[0], p[1], o); }, '✔ 审核完了，看结论'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksauditrectify]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenRectifySupplierAudit(b.dataset.ksauditrectify), '✔ 整改开始了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksauditauto]').forEach(function (b) { b.addEventListener('click', function () { var on = b.dataset.ksauditauto === '1'; toast(kitchenSetSupplierAuditAuto(on), on ? '✔ 定期审核到期就自动派人去查' : '✔ 定期审核到期只提醒，派不派人你说了算'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksrectify]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenDemandRectification(b.dataset.ksrectify), '✔ 整改通知下了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kselim]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenEliminateSupplier(b.dataset.kselim), '✔ 换上备选供应商了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksstockpile]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenStockpile(b.dataset.ksstockpile, qty()), '✔ 囤好了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksmenuprice]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenApplyMenuPriceAdvice(b.dataset.ksmenuprice), '✔ 菜单价调好了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kssub]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.kssub.split(':'); toast(kitchenApplySubstitute(p[0], p[1], p[2]), '✔ 替代料换上了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksqreturn]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenSettleQualityCase(b.dataset.ksqreturn, 'return'), '✔ 退货索赔算清了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksqkeep]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenSettleQualityCase(b.dataset.ksqkeep, 'keep'), '✔ 折价赔偿到账'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-ksimp]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.ksimp.split(':'); var dest = body.querySelector('#ksDest'); act(function (o) { return kitchenPlaceImportOrder(p[0], qty(), { fxMode: p[1], warehouseId: dest ? dest.value : '', founderConfirmed: !!(o && o.founderConfirmed) }); }, '✔ 进口单下好了，等船到'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kswhrent]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenRentWarehouse(b.dataset.kswhrent), '✔ 仓租下来了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kswhend]').forEach(function (b) { b.addEventListener('click', function () { toast(kitchenEndWarehouse(b.dataset.kswhend), '✔ 仓退了'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kswhwd]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.kswhwd.split(':'); toast(kitchenWithdrawWarehouse(p[0], p[1], qty()), '✔ 提货安排好了'); kitchenCenterHome(el, B, d); }); });
}
