/* ================= 加盟体系 · 一期框架（sandbox/franchise/franchise.js） =================
 * 依据 FRANCHISE-DESIGN.md 一期范围（§17 一期行）实现：
 *   · franchise 域懒种子：未开放只建 enabled:false 空壳，零生成、零现金差；
 *   · 开放四门槛（直营 ≥10 家 / brandRep 加权 ≥65 且单层 ≥55 / 纳税 ≥B 且梯度 0 /
 *     目标城市有中央厨房覆盖）+ 立项走 appr 现行审批链 + 备案 15 天（备案前可洽谈不可签约）；
 *   · 费用结构照 §16 参数按城市档分档；加盟费与保证金签约走 GAME.mut.money，
 *     保证金专户记账（depositHeld）、不算收入；
 *   · 候选生成（种子确定性、四维可见 + 隐藏属性、基础背调 ¥2,000 给结论、
 *     如实披露一档；乐观/模糊档字段预留不开放）；
 *   · 深度背调（第三方细查 ¥12,000、5 天出报告，结论挂钩签约条件与开店后表现；
 *     v2.25 接法务审批链：下单先送法务合规中心审批、法务核材料 1 天后老板批/驳，
 *     批下来才扣费下单，驳回零扣费；报告到了再经法务复核 1 天、老板批过结论才生效，
 *     复核驳回则报告不采纳；审批/查证/复核期间可面谈披露、不可签约）；
 *   · 五站开店管线：签约 → 选址审核（≥70 通过）→ 装修验收 → 培训考核 → 开业（广州先行）；
 *   · 聚合月结 franchiseSettleMonth：权利金按 §7.1 估算营业额公式 + 供货款
 *     （一期供货款按聚合口径估算，ledger 索引标明口径；批次级汇总待 KITCHEN 三期）；
 *     每笔走 money 总账，franchise.ledger 只存索引；
 *   · sel.franchisePressure（同商圈单家 0.94、督导期 0.92）与合并口径
 *     franchiseCombinedFactor（与 rivalPressure 连乘后共享下限 0.72，SIM 注入口见 SPLICE）；
 *   · 巡店评分（100 分表）+ 整改 / 罚款处置；v2.19 补齐管线入口与三项处置：
 *     停业整顿（7 天，期满自动复业）/ 解约摘牌（保证金先抵欠款、再扣摘牌处置费、
 *     余款退还）/ 欠款催收（罚款与逾期未改的月结记欠款，催收回款走总账）；
 *   · 地图第三标记数据口 franchiseMapMarkers()（渲染补丁规格见 SPLICE）；
 *   · v2.29 深水区：经营辅导三档（公司出钱派人，辅导期内加盟店月报数与巡店
 *     表现真实变好，期满加盟商本事留一点下来）、巡店五维评分与历史、整改任务
 *     逐项到期/逾期罚金记欠款/逾期久了停业整顿、复检销项、合同到期窗口内
 *     续约（续约费+保证金补足）与到期不续的自然退出结算、区域保护冲突
 *     （新加盟/新直营撞上老加盟商的保护范围先协商：补偿、拒绝开店或缩小
 *     保护范围，协商完新店才能开业）；
 *   · v2.30 未开业合同到期自动了结：签约后一直没开业的合同，到期前
 *     180 天起提醒、到期后宽限 30 天，宽限过了还没开业就自动了结——
 *     保证金专户余额全额退还（现金不够记应退未退、专户保留）、加盟费
 *     不退（品牌授权与筹备支持已按合同期给了）、不扣摘牌处置费，
 *     区域保护协商一并了结，了结明细记在合同与台账上。
 * 换料查处/金牌店、跑路/抱团/外埠仍未做，相关字段按契约预留。
 * v2.44：加盟商大会（筹备花钱、到日子召开、满意度/续约意愿真涨、现场线索
 * 进候选名单可签约转化）、区域代理（代理费/独占/分成从加盟费与权利金出/
 * 考核警告/退出与到期）、加盟店转让（估值挂牌、买家接手门店延续、撮合费
 * 与欠款结清真账、到期下架）。默认开局零变化：没办大会满意度停在 60、
 * 没设代理不分成、没挂牌不收费。
 * v2.47 遗留收尾：加盟店品牌归属补齐——招商可选挂哪块招牌
 * （默认行无疆），候选人/合同/加盟店一路带 brandId 与招牌名，
 * 店名按所挂招牌起；旧档按合同与店名招牌认领懒补齐，招牌
 * 价钱按加盟店真正挂的牌子算。钱的口径一分不变。
 * v2.45 遗留收尾：大会筹备前玩家先选议程（四种议程偏重照旧真生效，
 * 选不了时界面说清缘由）；设区域代理前玩家先选城市（只限已开店且有
 * 中央厨房供货的城市，独占冲突照旧拦、代理费按城市档收）；转让挂牌后
 * 可请买家逐轮出价、卖家还价，谈成按谈定价走原成交账（撮合费与欠款
 * 结清只收一次），谈崩买家离场、挂牌还在。光选议程/城市不动钱。
 * v2.48 遗留收尾：大会与区域代理带来的线索也能选挂哪块招牌——
 * 筹备大会时选、设区域代理时选、线索登记后签约前还能改；归属
 * 一路带到合同与加盟店，与招商选牌同一口径，选了不存在或已收
 * 起来的招牌当场拦下、一分钱不动。
 * v3.14 加盟闭环深化：签约前资金实力/从业经验/选址三项审核（不过线
 * 不签、零扣费）；培训拆店长与厨师双人考核（有不及格记录就开不了业）；
 * 开业后可派督导驻店 14 天（公司出钱，与辅导/帮扶共用同一封顶）；
 * 巡店低分逐级发提醒与摘牌警告、高分逐级解除，警告未解除不能续约；
 * 巡检均分与警告数经单一出口 franchiseRecruitAppeal 封顶影响下一期
 * 招商来的人数与底子。加盟页顶部加近况卡汇总在营/待培训/待整改/
 * 续约到期与可办动作。钱仍只走既有加盟账（money 总账 + ledger 索引）。
 * v2.83 加盟店临时帮扶：公司花钱派临时人手并在周边发券带客
 * 10 天，帮扶期内加盟店月报数与巡店表现变好（与经营辅导共用
 * 同一封顶，不叠加刷数），期满加盟商满意度与续约意愿涨一点
 * 并留痕、月报数回落；每家店 75 天才能帮扶一回，全公司同时
 * 至多帮扶 2 家，现金不够整笔拒绝、一分钱不动。
 * 红线：钱只走 GAME.mut.money.*；信用事实只走 GAME.mut.credit.record（守卫）；
 * 口碑只读 GAME.sel.brandRep（customers 域派生，不另存品牌分）；
 * 厨房覆盖只读 GAME.sel.kitchenCoverage（KITCHEN 未就绪/无厨房时门槛不达标，守卫降级）；
 * 界面文案只写游戏世界的事，加盟店营业额一律称「加盟店月报数」。
 * 日推进：订阅 GAME 'time' 按 _day 幂等自跑；无月界事件，月结在 dayTick 内按月份变化触发。
 * 就绪旗 FRANCHISE_READY：函数声明会提升、var 初始化不会，守卫只认它。
 */
var FRANCHISE_READY = false;

/* ================= 参数区（§16 集中，函数内不散写数值） ================= */
var FR_PARAMS = {
  minDirectStores: 10,          // FR_MIN_DIRECT_STORES 开放直营门槛
  minBrandRepAvg: 65,           // FR_MIN_BRAND_REP 加权均值门槛
  minBrandRepSeg: 55,           // FR_MIN_BRAND_REP 任一客层下限
  minTaxGrade: 'B',             // 纳税信用等级门槛（≥B 且梯度 0）
  fileDays: 15,                 // 备案期（天）：备案完成前可洽谈不可签约
  fee: { T1: 200000, T2: 150000, T3: 100000 },        // FR_FEE_* 加盟费（元）
  royalty: { T1: 0.05, T2: 0.045, T3: 0.04 },         // FR_ROYALTY_* 权利金率
  deposit: { T1: 150000, T2: 100000, T3: 80000 },     // FR_DEPOSIT_* 保证金（元，专户不算收入）
  invest: { T1: 1100000, T2: 975000, T3: 825000 },    // 单店总投资披露口径中值（元，§4.1）
  baseRev: { T1: 230000, T2: 190000, T3: 150000 },    // 加盟店月营业额商圈基线（聚合口径，元/月）
  supplyRatio: 0.30,            // 供货款占加盟店月报数比例（聚合估算口径，一期）
  supplyMarkup: 0.12,           // FR_SUPPLY_MARKUP 供货加价率（供货款中差价占比口径注记用）
  termYears: 5,                 // FR_TERM_YEARS 合同期
  quotaPerCityMin: 2, quotaPerCityMax: 4,             // FR_QUOTA_PER_CITY 每期每城名额
  quotaGapDays: 45,             // FR_QUOTA_GAP_DAYS 期次间隔
  checkBasic: 2000,             // FR_CHECK_BASIC 基础背调费
  checkDeep: 12000,             // FR_CHECK_DEEP 深度背调费（§5.2，第三方细查）
  checkDeepDays: 5,             // 第三方细查耗时（天）：期间可面谈/披露，不可签约
  deepApprDays: 1,              // 法务核材料耗时（天）：送审次日老板才能批/驳，批下来才扣费下单
  deepReviewDays: 1,            // 法务复核报告耗时（天）：报告到后次日批复核，批过结论才生效
  deepDepositExtra: { '谨慎': 0.25, '高风险': 0.50 }, // 深调结论对应的保证金加收比例（按基础保证金）
  deepFeeDiscount: 0.10,        // 深调「优质」结论的加盟费优惠比例
  deepAbilityK: { '优质': 1.05, '稳健': 1.00, '谨慎': 0.97, '高风险': 0.90 }, // 结论对开店后经营表现的乘数
  deepLateChance: { '谨慎': 0.15, '高风险': 0.35 },   // 月结部分欠缴的月概率（种子确定性）
  deepLateRatio: { '谨慎': 0.20, '高风险': 0.30 },    // 欠缴占当月应缴比例
  deepInspectAdj: { '优质': 4, '谨慎': -4, '高风险': -8 }, // 巡店评分调整（无人工指定分时）
  fundsQualifyRatio: 1.2,       // 候选资金合格线：覆盖单店总投资的倍数（§5.1）
  sitePass: 70, siteCond: 60,   // 选址审核：≥70 通过 / 60–69 有条件通过 / <60 否决（§6）
  fitoutDays: { T1: 45, T2: 38, T3: 30 },             // 装修期（天，按城市档，§6）
  trainDays: 14,                // 培训期（天，§5.3）
  superviseDays: 90,            // 督导期（首 90 天，§6）
  pressurePerStore: 0.94,       // FR_PRESSURE_PER_STORE 单店分流
  pressureSupervise: 0.92,      // 督导期分流
  pressureFloor: 0.72,          // FR_PRESSURE_FLOOR 与 rival 共享下限
  maxRatio: 0.60,               // FR_MAX_RATIO 加盟/直营比上限
  fineRectify: 20000,           // 巡店 50–59 档罚款（元）
  fineSwitch: 50000,            // FR_FINE_SWITCH 换料罚款（二期用，一期参数先行）
  rectifyDays: 15,              // 整改限期（天，§9）
  suspendDays: 7,               // 停业整顿期（天，期满自动复业，v2.19）
  terminateCost: 30000,         // 解约摘牌处置费（元，从保证金扣，v2.19）
  /* v2.29 经营辅导三档：公司出钱派人带店，辅导期内月报数乘 revK、巡店加分，
   * 期满加盟商经营本事永久涨 abilityBonus（封顶 1.25，与签约时同一上限）。 */
  coach: {
    remote:   { label: '远程辅导',     days: 14, fee: 6000,  revK: 1.03, inspectAdj: 3,  abilityBonus: 0.01 },
    resident: { label: '驻店辅导',     days: 30, fee: 18000, revK: 1.06, inspectAdj: 6,  abilityBonus: 0.02 },
    special:  { label: '专项整改辅导', days: 45, fee: 30000, revK: 1.09, inspectAdj: 10, abilityBonus: 0.03 },
  },
  /* v2.83 临时帮扶：派临时人手+周边发券带客，短平快救急，不教本事
   * （与经营辅导分工：辅导涨本事，帮扶涨人气与加盟商的信心）。
   * 与辅导同时在店时，月报数加成与巡店加分共用同一封顶（单一出口，
   * 防叠加刷数）；期满满意度/续约意愿各涨一点（封顶 100）并留痕。 */
  help: {
    label: '临时帮扶', days: 10, fee: 5000, revK: 1.05, inspectAdj: 4,
    satGain: 3, renewGain: 2, cooldownDays: 75, maxActive: 2,
    combinedRevCap: 1.09, combinedInspectCap: 10, historyCap: 24,
  },
  rectifyTaskPassPct: 70,       // 巡店某一维低于此线就立一项整改任务
  rectifyOverdueFinePerTask: 5000, // 整改逾期每项罚金（记欠款待缴，不当场进现金）
  rectifyOverdueFineCap: 10000, // 同一家店同一轮逾期罚金封顶
  rectifyEscalateDays: 7,       // 逾期再拖满这些天，下令停业整顿
  inspectHistoryCap: 24,        // 每家店保留的巡店记录条数
  renewWindowDays: 180,         // 合同到期前这些天起可以谈续约（未开业合同同窗口起提醒了结）
  renewGraceDays: 30,           // 到期后宽限天数，宽限内还能续/还能开业，过了自然退出/未开业了结
  unopenedFeeRefundRatio: 0,    // 未开业到期了结加盟费退还比例（0=不退，授权与筹备支持已按合同期给了）
  renewFeeRatio: 0.5,           // 续约费 = 同档加盟费 × 此比例 ×（续约年数/5）
  renewYearsOptions: [3, 5],    // 可选续约年数
  regionCompensate: { '同商圈': 30000, '同城': 50000 }, // 区域保护协商补偿（按老加盟商保护范围）
  regionAdjustFeePerStep: 10000, // 缩小一档保护范围的协商费
  ledgerCap: 600,               // ledger 索引上限（§2.1）
  /* v2.44 加盟商大会：规模定筹备天数与基础花费，议程定偏重（满意/续约/招商） */
  conference: {
    small:  { label: '小型座谈会', prepDays: 14, baseCost: 30000,  perPartner: 2000, satGain: 4, renewGain: 5,  leads: 2 },
    medium: { label: '年度加盟商大会', prepDays: 30, baseCost: 80000, perPartner: 3500, satGain: 7, renewGain: 9, leads: 4 },
    large:  { label: '全国加盟商大会', prepDays: 45, baseCost: 180000, perPartner: 5000, satGain: 10, renewGain: 13, leads: 7 },
  },
  conferenceAgendas: {
    '经营分享': { sat: 2, renew: 2, leads: 0 }, '新品品鉴': { sat: 3, renew: 0, leads: 1 },
    '续约答疑': { sat: 0, renew: 5, leads: 0 }, '招商说明': { sat: 0, renew: 0, leads: 3 },
  },
  conferenceGapDays: 300,       // 年度大会，两届之间至少隔这么久
  /* v2.44 区域代理：代理费按城市档，分成从加盟费与权利金里出 */
  agentFee: { T1: 500000, T2: 350000, T3: 250000 },
  agentShareDefault: 0.30, agentShareMax: 0.50, agentTermYears: 3,
  agentTargetPerYear: 3,        // 考核：每年至少发展这么多家下级加盟店
  agentRecruitGapDays: 30,      // 代理每隔这么久能带来一批意向人
  /* v2.44 加盟店转让：估值按月报数与店况，撮合费成交才收 */
  transferFeeRate: 0.03, transferFeeMin: 10000, transferListDays: 90,
  transferValRevK: 3.6,         // 估值基数 = 加盟店月报数 × 此倍数（约两年经营收益）
  /* v2.45 转让议价：最多谈这么多轮出价；卖家底线藏在挂牌价的
   * floorMinRatio–floorMaxRatio 之间（按挂牌单定死，换买家不变），
   * 出价到估值一半以下卖家直接谈崩离场（与原直接接手的下限同口径）。 */
  transferNegotiateMaxRounds: 4,
  transferFloorMinRatio: 0.84, transferFloorMaxRatio: 0.92,
  phase1Cities: ['广州'],       // 一期先行城市（§19 外埠三期）
  /* v3.14 招募三项审核：资金实力/从业经验/选址加权，总分与单项都要过线 */
  recruitReview: { passTotal: 60, fundsFloor: 50, expFloor: 25, siteFloor: 50 },
  /* v3.14 双人培训：店长与厨师分别考核，都过线才能开业 */
  teamTrain: { managerPass: 70, chefPass: 70 },
  /* v3.14 开业督导驻店：开业头三个月内可派一次，公司出钱驻店带开业 */
  openingSupervision: { days: 14, fee: 12000, revK: 1.04, inspectAdj: 5 },
  /* v3.14 摘牌警告阶梯：巡店低分逐级升、高分逐级降，2 级起不能续约 */
  warn: { maxLevel: 3, lowScore: 60, clearScore: 85 },
  /* v3.14 招募吸引力：巡检均分偏离 70 分与警告店数共同决定，封顶 0.85–1.15 */
  appeal: { min: 0.85, max: 1.15, neutralAvg: 70, perPoint: 0.005, warnPenalty: 0.03 },
};
var FR_T1 = ['北京', '上海', '广州', '深圳'];
var FR_T2 = ['杭州', '成都', '武汉', '南京', '西安', '重庆', '天津', '苏州', '长沙', '郑州'];
var FR_SEGS = ['office', 'student', 'family', 'tourist'];
var FR_SEG_LABEL = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' };
var FR_ZONES_GZ = ['天河', '海珠', '越秀', '番禺', '白云', '黄埔'];
var FR_NAMES = ['陈国强', '刘建军', '张秀英', '王志明', '李春花', '黄伟杰', '吴美玲', '郑文斌', '林淑芬', '何俊豪', '罗建国', '梁玉珍', '谢志远', '唐丽华', '冯国栋', '于海燕', '董建平', '萧淑珍', '程文涛', '曹丽娟'];
var FR_DISPOSITIONS = ['优秀', '合格', '整改', '罚款整改', '停业整顿', '解约']; // 后两档 v2.19 已启用
/* v2.29 巡店五维（满分合计 100）：每一维单独打分、单独立整改任务。 */
var FR_INSPECT_DIMS = [
  { key: 'foodSafety', label: '食品安全', max: 30, task: '把食品安全这一项改到位：临期食材清掉、留样和进货台账补齐' },
  { key: 'standard', label: '出品标准', max: 25, task: '把出品标准这一项改到位：照着配方卡出餐，分量和火候别走样' },
  { key: 'service', label: '服务', max: 20, task: '把服务这一项改到位：迎客、点单、上菜的规矩重新练一遍' },
  { key: 'hygiene', label: '卫生', max: 15, task: '把卫生这一项改到位：后厨和堂食的死角清干净' },
  { key: 'records', label: '台账记录', max: 10, task: '把台账记录这一项改到位：进货、消毒、晨检的记录当天补齐' },
];
var FR_PROTECTION_SCOPES = ['本店周边', '同商圈', '同城']; // 保护范围由小到大

/* ================= 工具 ================= */
function frDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function frDateOf(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + ((day || 1) - 1)); return dt;
}
function frMonthKey(day) { var d = frDateOf(day); return d.getFullYear() * 100 + (d.getMonth() + 1); }
function frFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var d = frDateOf(day); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
}
function frMoney(n) { try { if (typeof fmt === 'function') return fmt(n); } catch (e) {} return '¥' + Math.round(n || 0).toLocaleString(); }
function frHash(str) { var h = 2166136261; str = String(str); for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; } return h >>> 0; }
function frRand(seedStr) { var h = frHash(seedStr); return function () { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; }; }
function frTierOf(city) { if (FR_T1.indexOf(city) >= 0) return 'T1'; if (FR_T2.indexOf(city) >= 0) return 'T2'; return 'T3'; }
function frBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function frEmit(type, payload) { try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('franchise', Object.assign({ type: type }, payload || {})); } catch (e) {} }
function frFeed(text, sub) {
  try { if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)) EVENTS.unshift({ ic: '🤝', tx: text, sub: sub || '加盟动态', fly: null }); } catch (e) {}
  try { if (typeof feedAdd === 'function') feedAdd('战略数据中心', '加盟事业', text, '经营'); } catch (e) {}
}

/* ================= 品牌归属（v2.47） =================
 * 加盟店挂哪块招牌：招商时选定（默认行无疆），候选人、合同、
 * 加盟店一路带下去。旧档没记的按合同、再按店名开头的招牌
 * 认领，认不出来是行无疆的老加盟店；认领完写回去。 */
function frKnownBrands() {
  try {
    var list = GAME && GAME.state && GAME.state.brands && GAME.state.brands.list;
    if (Array.isArray(list) && list.length) return list.filter(function (b) { return b && b.id && b.name; });
  } catch (e) {}
  return [{ id: 'main', name: '行无疆', stage: 'mature' }];
}
function frBrandNameOf(brandId) {
  var brands = frKnownBrands();
  for (var i = 0; i < brands.length; i++) if (brands[i].id === brandId) return brands[i].name;
  return brandId === 'main' ? '行无疆' : '';
}
function frBrandByName(name) {
  var brands = frKnownBrands();
  for (var i = 0; i < brands.length; i++) if (brands[i].name === name) return brands[i];
  return null;
}
/* 校验要挂的招牌：没给就是行无疆；给了就得是集团现有的、
 * 还在开的牌子（品牌域没加载时只认行无疆，不编造牌子）。 */
function frResolveBrandOpt(opts) {
  opts = opts || {};
  var brandId = opts.brandId || 'main';
  if (brandId === 'main') return { ok: true, brandId: 'main', brandName: frBrandNameOf('main') || '行无疆' };
  var brands = frKnownBrands();
  for (var i = 0; i < brands.length; i++) {
    if (brands[i].id === brandId) {
      if (brands[i].stage === 'closed' || brands[i].stage === 'shelved') {
        return { ok: false, reason: '「' + brands[i].name + '」已经收起来了，不能再挂它的招牌招加盟' };
      }
      return { ok: true, brandId: brandId, brandName: brands[i].name };
    }
  }
  return { ok: false, reason: '没找到这块招牌，先确认牌子还在不在' };
}
function frInferStoreBrand(st, s) {
  if (s.brandId) { if (!s.brandName) s.brandName = frBrandNameOf(s.brandId); return s.brandId; }
  var partner = null;
  (st.partners || []).forEach(function (pt) { if (pt && pt.id === s.partnerId) partner = pt; });
  if (partner && partner.brandId) {
    s.brandId = partner.brandId;
    s.brandName = partner.brandName || frBrandNameOf(partner.brandId);
    return s.brandId;
  }
  var sign = s.name ? String(s.name).split('·')[0] : '';
  var byName = sign ? frBrandByName(sign) : null;
  s.brandId = byName ? byName.id : 'main';
  s.brandName = byName ? byName.name : '行无疆';
  return s.brandId;
}

/* ================= 状态：GAME.state.franchise 懒种子（§2.1） ================= */
/* v2.85 B2 子表只认普通对象条目：null/字符串/数组条目滤掉，
 * 不让残缺档把 franchiseState 打抛、加盟页整域打不开。
 * 无坏条目时不换引用（与 member _membFilterTable 同口径）。 */
function frPlainObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function frCleanTable(st, key) {
  if (!Array.isArray(st[key])) { st[key] = []; return; }
  var bad = false;
  for (var i = 0; i < st[key].length; i++) {
    if (!frPlainObj(st[key][i])) { bad = true; break; }
  }
  if (bad) st[key] = st[key].filter(frPlainObj);
}
function franchiseState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.franchise : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    st = {
      enabled: false, openDay: 0, filed: false, filedDay: 0, paused: false, pauseNote: '',
      openApprovalId: null, openState: '', // '' | '审批中' | '已驳回'
      quota: [], candidates: [], partners: [], stores: [], ledger: [], disputes: [], regionConflicts: [], conferences: [], agents: [], transfers: [],
      settlements: {}, deposits: {}, // deposits: { [partnerId]: 专户余额 }（保证金，不算收入）
      seq: 0, _day: -1, _monthKey: 0,
    };
    try { GAME.state.franchise = st; } catch (e) {}
  }
  ['quota', 'candidates', 'partners', 'stores', 'ledger', 'disputes',
   'regionConflicts', 'conferences', 'agents', 'transfers'].forEach(function (k) {
    frCleanTable(st, k); // v2.85 B2 null/字符串条目先滤，懒补齐不再抛错
  });
  if (st.ledger.length > FR_PARAMS.ledgerCap) {
    st.ledger = st.ledger.slice(-FR_PARAMS.ledgerCap);
  }
  if (!frPlainObj(st.settlements)) st.settlements = {};
  else Object.keys(st.settlements).forEach(function (k) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype' || !frPlainObj(st.settlements[k])) delete st.settlements[k];
  });
  if (!frPlainObj(st.deposits)) st.deposits = {};
  else Object.keys(st.deposits).forEach(function (k) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') { delete st.deposits[k]; return; }
    var bal = st.deposits[k];
    if (typeof bal !== 'number' || !isFinite(bal) || bal < 0) delete st.deposits[k];
    else if (bal > 1e12) st.deposits[k] = 1e12;
  });
  if (typeof st.seq !== 'number' || !isFinite(st.seq) || st.seq < 0) st.seq = 0;
  else st.seq = Math.min(1000000000, Math.floor(st.seq));
  if (typeof st._day !== 'number' || !isFinite(st._day)) st._day = -1;
  else if (st._day > frDay()) st._day = frDay(); // 基线在将来会堵住日推进
  if (typeof st._monthKey !== 'number' || !isFinite(st._monthKey)) st._monthKey = 0;
  /* v2.19 新增字段旧档容忍：欠款/停业/解约字段缺失时补默认值，不丢存量店 */
  st.candidates.forEach(function (c) {
    if (typeof c.checked !== 'number') c.checked = 0;
    if (typeof c.interviewGrade !== 'string') c.interviewGrade = '';
    if (!c.disclose) c.disclose = '如实';
    /* 深度背调字段旧档懒补齐：没查过就是空，不影响原有候选人。
     * v2.23 旧档 deepState='已出报告' 的结论视为已生效，不补走复核；
     * '查证中' 的报告到了按新规走法务复核。 */
    if (typeof c.deepState !== 'string') c.deepState = ''; // '' | '法务审批中' | '查证中' | '待法务复核' | '已出报告'
    if (typeof c.deepStartDay !== 'number') c.deepStartDay = 0;
    if (typeof c.deepDueDay !== 'number') c.deepDueDay = 0;
    if (!frPlainObj(c.deepReport)) c.deepReport = null;
    if (typeof c.deepApprId !== 'number') c.deepApprId = null;
    if (typeof c.deepApprDay !== 'number') c.deepApprDay = 0;
    if (typeof c.deepApprReadyDay !== 'number') c.deepApprReadyDay = 0;
    if (typeof c.deepReviewApprId !== 'number') c.deepReviewApprId = null;
    if (typeof c.deepReviewReadyDay !== 'number') c.deepReviewReadyDay = 0;
    if (typeof c.deepNote !== 'string') c.deepNote = '';
    if (typeof c.brandId !== 'string' || !c.brandId) c.brandId = 'main'; // v2.47 想挂哪块招牌，旧候选人都是行无疆
    if (typeof c.brandName !== 'string' || !c.brandName) c.brandName = frBrandNameOf(c.brandId) || '行无疆';
    if (typeof c.source !== 'string') c.source = '';        // v2.44 来历：大会/区域代理/转让
    if (typeof c.agentId !== 'string') c.agentId = '';
    if (typeof c.conferenceId !== 'string') c.conferenceId = '';
    /* v3.14 三项审核记录懒补齐：没审过就是空；记坏了的洗掉，分数钳回 0–100 */
    if (!frPlainObj(c.review)) c.review = null;
    else {
      var rvOk = ['fundsScore', 'expScore', 'siteScore', 'total'].every(function (k) {
        return typeof c.review[k] === 'number' && isFinite(c.review[k]);
      });
      if (!rvOk) c.review = null;
      else {
        ['fundsScore', 'expScore', 'siteScore', 'total'].forEach(function (k) {
          c.review[k] = Math.max(0, Math.min(100, Math.round(c.review[k])));
        });
        c.review.pass = c.review.pass === true;
        if (typeof c.review.day !== 'number' || !isFinite(c.review.day) || c.review.day < 0 || c.review.day > frDay()) c.review.day = 0;
        if (!Array.isArray(c.review.reasons)) c.review.reasons = [];
        else c.review.reasons = c.review.reasons.filter(function (x) { return typeof x === 'string'; }).slice(0, 6);
      }
    }
    ['funds', 'exp', 'local', 'discipline', 'siteScore'].forEach(function (k) {
      if (typeof c[k] !== 'number' || !isFinite(c[k]) || c[k] < 0) c[k] = 0;
      else if (k !== 'funds' && c[k] > 100) c[k] = 100;
      else if (k === 'funds' && c[k] > 1e12) c[k] = 1e12;
    });
  });
  st.partners.forEach(function (p) {
    if (typeof p.terminatedDay !== 'number') p.terminatedDay = 0;
    if (typeof p.fitoutFails !== 'number') p.fitoutFails = 0;
    if (typeof p.trainFails !== 'number') p.trainFails = 0;
    if (typeof p.deepVerdict !== 'string') p.deepVerdict = ''; // 签约时带入的深调结论，旧合同为空
    /* v2.29 旧档懒补齐：合同到期日按签约日+合同期推算，保护范围默认同商圈 */
    if (typeof p.contractEndDay !== 'number' || !p.contractEndDay) {
      p.contractEndDay = (typeof p.signedDay === 'number' && p.signedDay ? p.signedDay : frDay()) + (p.termYears || FR_PARAMS.termYears) * 365;
    }
    if (typeof p.renewCount !== 'number') p.renewCount = 0;
    if (typeof p.lastRenewDay !== 'number') p.lastRenewDay = 0;
    if (typeof p.renewWarnedFor !== 'number') p.renewWarnedFor = 0;
    if (typeof p.contractState !== 'string') p.contractState = ''; // '' | '宽限期' | '已到期退出' | '未开业到期了结'
    /* v2.30 旧档懒补齐：未开业到期提醒与了结明细，旧合同为空 */
    if (typeof p.unopenedWarnedFor !== 'number') p.unopenedWarnedFor = 0;
    if (!frPlainObj(p.expirySettlement)) p.expirySettlement = null;
    if (FR_PROTECTION_SCOPES.indexOf(p.protectionScope) < 0) p.protectionScope = '同商圈';
    if (!Array.isArray(p.regionWaivers)) p.regionWaivers = []; // 已协商放行的新店名单，不重复拦
    if (typeof p.satisfaction !== 'number' || !isFinite(p.satisfaction)) p.satisfaction = 60; // v2.44 满意度（60 为寻常，开局零变化）
    else p.satisfaction = Math.max(0, Math.min(100, p.satisfaction));
    if (typeof p.renewIntent !== 'number' || !isFinite(p.renewIntent)) p.renewIntent = 50;   // v2.44 续约意愿
    else p.renewIntent = Math.max(0, Math.min(100, p.renewIntent));
    if (typeof p.agentId !== 'string') p.agentId = '';           // v2.44 发展这家店的区域代理
    if (typeof p.conferenceCount !== 'number') p.conferenceCount = 0;
    /* v3.14 双人培训记录懒补齐：旧合同没记就是还没分开考，分数钳回
     * 0–100、过没过按分数复算，不让坏档写个假「已通过」混开业。 */
    if (!frPlainObj(p.teamTrain)) p.teamTrain = null;
    else {
      ['manager', 'chef'].forEach(function (role) {
        var rec = p.teamTrain[role];
        if (!frPlainObj(rec) || typeof rec.score !== 'number' || !isFinite(rec.score)) { p.teamTrain[role] = null; return; }
        rec.score = Math.max(0, Math.min(100, Math.round(rec.score)));
        rec.pass = rec.score >= (role === 'manager' ? FR_PARAMS.teamTrain.managerPass : FR_PARAMS.teamTrain.chefPass);
        rec.attempts = (typeof rec.attempts === 'number' && isFinite(rec.attempts))
          ? Math.max(1, Math.min(99, Math.floor(rec.attempts))) : 1;
        if (typeof rec.day !== 'number' || !isFinite(rec.day) || rec.day < 0 || rec.day > frDay()) rec.day = 0;
      });
    }
    if (!frPlainObj(p.review)) p.review = null;
    /* v2.47 合同挂的招牌：旧合同按候选人认领，认不出来是行无疆 */
    if (typeof p.brandId !== 'string' || !p.brandId) {
      var cand0 = null;
      st.candidates.forEach(function (c) { if (c && c.id === p.candId) cand0 = c; });
      p.brandId = (cand0 && cand0.brandId) || 'main';
      p.brandName = (cand0 && cand0.brandName) || frBrandNameOf(p.brandId) || '行无疆';
    }
    if (typeof p.brandName !== 'string' || !p.brandName) p.brandName = frBrandNameOf(p.brandId) || '行无疆';
  });
  st.stores.forEach(function (s) {
    frInferStoreBrand(st, s); // v2.47 加盟店品牌归属懒补齐（合同/店名认领）
    var today = frDay();
    if (typeof s.arrears !== 'number' || !isFinite(s.arrears) || s.arrears < 0) s.arrears = 0;
    else if (s.arrears > 1e12) s.arrears = 1e12;
    if (typeof s.arrearsSinceDay !== 'number' || !isFinite(s.arrearsSinceDay) ||
        s.arrearsSinceDay < 0 || s.arrearsSinceDay > today) s.arrearsSinceDay = 0;
    if (typeof s.suspendUntil !== 'number' || !isFinite(s.suspendUntil) || s.suspendUntil < 0) s.suspendUntil = 0;
    else if (s.suspendUntil > today + FR_PARAMS.suspendDays) {
      s.suspendUntil = today + FR_PARAMS.suspendDays;
    }
    if (typeof s.suspendCount !== 'number' || !isFinite(s.suspendCount) || s.suspendCount < 0) s.suspendCount = 0;
    if (typeof s.terminatedDay !== 'number' || !isFinite(s.terminatedDay) ||
        s.terminatedDay < 0 || s.terminatedDay > today) s.terminatedDay = 0;
    if (!s.state) s.state = '营业中';
    /* v2.29 旧档懒补齐：辅导/巡店历史/整改任务缺失时补空，不丢存量店。
     * v2.85 B3 辅导与帮扶同口径清洗：开始日在将来（串档）整单丢弃，
     * 结束日不得晚于今天+本档时长+停业顺延宽限，加成按档位复算，
     * 不让坏档永久占辅导位/帮扶名额、加成永久生效。 */
    var frSlack = 90; /* 停业顺延宽限：顺延多次也不该越过这个量级 */
    if (!frPlainObj(s.coach)) s.coach = null;
    else {
      var coachKey = frCoachTierOf(s.coach.tier || s.coach.label);
      var coachCfg = coachKey ? FR_PARAMS.coach[coachKey] : null;
      var coachStart = (typeof s.coach.startDay === 'number' && isFinite(s.coach.startDay))
        ? Math.floor(s.coach.startDay) : null;
      var coachEnd = (typeof s.coach.endDay === 'number' && isFinite(s.coach.endDay))
        ? Math.floor(s.coach.endDay) : null;
      if (!coachCfg || coachStart == null || coachEnd == null ||
          coachStart < 0 || coachStart > today || coachEnd < coachStart ||
          coachEnd > today + coachCfg.days + frSlack ||
          coachEnd - coachStart > coachCfg.days + frSlack) {
        s.coach = null;
      } else {
        s.coach.tier = coachKey;
        s.coach.label = coachCfg.label;
        s.coach.fee = coachCfg.fee;
        s.coach.days = coachCfg.days;
        s.coach.startDay = coachStart;
        s.coach.endDay = coachEnd;
        s.coach.revK = coachCfg.revK;
        s.coach.inspectAdj = coachCfg.inspectAdj;
        s.coach.abilityBonus = coachCfg.abilityBonus;
        if (['进行中', '已完成', '已终止'].indexOf(s.coach.state) < 0) {
          s.coach.state = coachEnd > today ? '进行中' : '已完成';
        }
      }
    }
    if (!Array.isArray(s.coachHistory)) s.coachHistory = [];
    else s.coachHistory = s.coachHistory.slice(-FR_PARAMS.help.historyCap).filter(frPlainObj);
    if (!Array.isArray(s.inspectHistory)) s.inspectHistory = [];
    else s.inspectHistory = s.inspectHistory.slice(-FR_PARAMS.inspectHistoryCap).filter(frPlainObj);
    if (!Array.isArray(s.rectifyTasks)) s.rectifyTasks = [];
    else s.rectifyTasks = s.rectifyTasks.slice(-50).filter(frPlainObj);
    /* v2.83 旧档懒补齐：临时帮扶没记过就是没帮扶过，开局零变化；
     * 记坏了的帮扶单洗掉、加成钳回参数内，不让坏档刷出天价月报数。 */
    if (!frPlainObj(s.help)
      || typeof s.help.endDay !== 'number' || !isFinite(s.help.endDay)) s.help = null;
    else {
      var helpCfg = FR_PARAMS.help;
      var helpEnd = Math.floor(s.help.endDay);
      var helpStart = (typeof s.help.startDay === 'number' && isFinite(s.help.startDay))
        ? Math.floor(s.help.startDay)
        : Math.max(0, helpEnd - helpCfg.days);
      if (helpStart < 0 || helpStart > today || helpEnd < helpStart ||
          helpEnd > today + helpCfg.days + frSlack ||
          helpEnd - helpStart > helpCfg.days + frSlack) {
        s.help = null;
      } else {
        if (['进行中', '已完成', '已终止'].indexOf(s.help.state) < 0) {
          s.help.state = helpEnd > today ? '进行中' : '已完成';
        }
        s.help.startDay = helpStart;
        s.help.endDay = helpEnd;
        s.help.label = helpCfg.label;
        s.help.fee = helpCfg.fee;
        s.help.days = helpCfg.days;
        s.help.revK = helpCfg.revK;
        s.help.inspectAdj = helpCfg.inspectAdj;
        s.help.satGain = helpCfg.satGain;
        s.help.renewGain = helpCfg.renewGain;
      }
    }
    if (!Array.isArray(s.helpHistory)) s.helpHistory = [];
    else s.helpHistory = s.helpHistory.slice(-FR_PARAMS.help.historyCap).filter(frPlainObj);
    if (typeof s.lastHelpDay !== 'number' || !isFinite(s.lastHelpDay) ||
        s.lastHelpDay < 0 || s.lastHelpDay > today) {
      s.lastHelpDay = s.help ? (s.help.startDay || 0) : 0;
      s.helpHistory.forEach(function (x) {
        if (typeof x.startDay === 'number' && isFinite(x.startDay) &&
            x.startDay > s.lastHelpDay && x.startDay <= today) {
          s.lastHelpDay = Math.floor(x.startDay);
        }
      });
    } else {
      s.lastHelpDay = Math.floor(s.lastHelpDay);
    }
    /* v3.14 摘牌警告与开业督导懒补齐：旧店没记就是没警告、没派过督导；
     * 记坏了的洗掉，加成按参数复算，不让坏档永久占督导位刷加成。 */
    s.warnLevel = (typeof s.warnLevel === 'number' && isFinite(s.warnLevel))
      ? Math.max(0, Math.min(FR_PARAMS.warn.maxLevel, Math.floor(s.warnLevel))) : 0;
    if (typeof s.warnDay !== 'number' || !isFinite(s.warnDay) || s.warnDay < 0 || s.warnDay > today) s.warnDay = 0;
    else s.warnDay = Math.floor(s.warnDay);
    if (typeof s.warnNote !== 'string') s.warnNote = '';
    if (!frPlainObj(s.openingSupervision)) s.openingSupervision = null;
    else {
      var osCfg = FR_PARAMS.openingSupervision;
      var osStart = (typeof s.openingSupervision.startDay === 'number' && isFinite(s.openingSupervision.startDay))
        ? Math.floor(s.openingSupervision.startDay) : null;
      var osEnd = (typeof s.openingSupervision.endDay === 'number' && isFinite(s.openingSupervision.endDay))
        ? Math.floor(s.openingSupervision.endDay) : null;
      if (osStart == null || osEnd == null || osStart < 0 || osStart > today ||
          osEnd < osStart || osEnd - osStart > osCfg.days + frSlack || osEnd > today + osCfg.days + frSlack) {
        s.openingSupervision = null;
      } else {
        s.openingSupervision.startDay = osStart;
        s.openingSupervision.endDay = osEnd;
        s.openingSupervision.days = osCfg.days;
        s.openingSupervision.fee = osCfg.fee;
        s.openingSupervision.revK = osCfg.revK;
        s.openingSupervision.inspectAdj = osCfg.inspectAdj;
        if (['进行中', '已完成'].indexOf(s.openingSupervision.state) < 0) {
          s.openingSupervision.state = osEnd > today ? '进行中' : '已完成';
        }
      }
    }
    if (typeof s.rectifyOverdueCount !== 'number') s.rectifyOverdueCount = 0;
    if (typeof s.lastFineDay !== 'number') s.lastFineDay = 0;
    if (typeof s.rectifyEscalatedFor !== 'number') s.rectifyEscalatedFor = 0;
    /* 旧档只有整改期限、没有任务清单的，补一项总任务，逾期与复检照常走 */
    if (!s.rectifyTasks.length && s.state === '营业中' && (s.disposition === '整改' || s.disposition === '罚款整改')) {
      st.seq++;
      s.rectifyTasks.push({
        id: 'FRT' + st.seq, dim: 'standard', label: '出品标准',
        title: '把上次巡店指出的问题改完，等复检',
        dueDay: s.rectifyDue > 0 ? s.rectifyDue : frDay() + FR_PARAMS.rectifyDays,
        state: '待整改', doneDay: 0, overdueDay: 0, penaltyCharged: false,
      });
      if (!s.rectifyDue) s.rectifyDue = s.rectifyTasks[0].dueDay;
    }
  });
  /* v2.48 旧档懒补齐：大会/区域代理没记招牌的，都是行无疆 */
  st.conferences.forEach(function (conf) {
    if (typeof conf.brandId !== 'string' || !conf.brandId) conf.brandId = 'main';
    if (typeof conf.brandName !== 'string' || !conf.brandName) conf.brandName = frBrandNameOf(conf.brandId) || '行无疆';
  });
  st.agents.forEach(function (ag) {
    if (typeof ag.brandId !== 'string' || !ag.brandId) ag.brandId = 'main';
    if (typeof ag.brandName !== 'string' || !ag.brandName) ag.brandName = frBrandNameOf(ag.brandId) || '行无疆';
  });
  /* v2.45 旧档懒补齐：转让挂牌没有议价记录就是还没谈过，不动挂牌本身 */
  st.transfers.forEach(function (tr) {
    if (!frPlainObj(tr.negotiation)) tr.negotiation = null;
    else if (!Array.isArray(tr.negotiation.history)) tr.negotiation.history = [];
    if (typeof tr.negotiationCount !== 'number') tr.negotiationCount = 0;
  });
  return st;
}
/* 存档恢复（save.js 恢复行调用，规格见 SPLICE）：缺字段补齐 + 门槛复核——
 * 不达标只暂停招商、不动存量店（§15）。 */
function franchiseRestore() {
  var st = franchiseState();
  st._day = frDay();
  st._monthKey = frMonthKey(frDay());
  if (st.enabled) {
    var g = frGates(null);
    var bad = g.filter(function (x) { return (x.key === 'credit' || x.key === 'rep') && !x.ok; });
    if (bad.length) { st.paused = true; st.pauseNote = '读档复核：' + bad.map(function (x) { return x.label; }).join('、') + '暂未达标，先暂停招商，在营加盟店照常经营'; }
  }
  return st;
}

/* ================= 宿主读口（全部守卫降级） ================= */
/* 中央厨房覆盖：读 GAME.sel.kitchenCoverage（KITCHEN 稿 §2.3/§3.4，逐店判、返回主供厨房或 null）。
 * 城市级判定：先按城市名直查，再逐家该城直营店查，任一命中即覆盖；
 * kitchen 未就绪 / 无厨房 / 读口缺失 → 不达标（§18-②：品控抓手不在手里不许卖牌子）。 */
function frKitchenCovered(city) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.sel || typeof GAME.sel.kitchenCoverage !== 'function') return false;
    /* 集成联调（组长定案）：kitchenCoverage 真口是逐店签名（storeId），
     * 不再按城市名直查（那一路只是框架期桩），逐家该城直营店查、任一命中即覆盖。 */
    var list = (typeof GAME.sel.storeList === 'function') ? (GAME.sel.storeList() || []) : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].city === city && GAME.sel.kitchenCoverage(list[i].id)) return true;
    }
  } catch (e) {}
  return false;
}
function frBrandRep() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.brandRep === 'function') {
      var per = {}, sum = 0;
      FR_SEGS.forEach(function (s) { per[s] = GAME.sel.brandRep(s); sum += per[s]; });
      var avg = sum / FR_SEGS.length;
      var min = Math.min.apply(null, FR_SEGS.map(function (s) { return per[s]; }));
      return { avg: Math.round(avg * 10) / 10, min: Math.round(min * 10) / 10, per: per };
    }
  } catch (e) {}
  return null;
}
/* v2.73 客人评价 → 大会与代理带来的人（单一出口）：各方客人
 * 评价综合 60–74 分是寻常日子，大会现场与代理带来的人数照旧
 * （加盟刚开放时评价本就在这一段，开局与旧账不变）；75 分起
 * 牌子在客人嘴里传开了，多认识 1 位，85 分起多 2 位；跌破
 * 60 分，想加盟的人先观望，少 1 位，跌破 50 分少 2 位。招商
 * 期次那边看的是牌子响不响、来登记的人多不多，是另一批人，
 * 这里只管大会现场与代理带来的，不重复算。评价还没攒起来
 * 时增减为 0。 */
function frBrandLeadDelta() {
  var rep = frBrandRep();
  if (!rep || typeof rep.avg !== 'number' || !isFinite(rep.avg)) return { delta: 0, avg: null, text: '' };
  var avg = rep.avg;
  var delta = avg >= 85 ? 2 : avg >= 75 ? 1 : avg < 50 ? -2 : avg < 60 ? -1 : 0;
  var text = delta > 0
    ? '客人评价综合 ' + avg + ' 分，牌子在客人嘴里传开了，这回多认识了 ' + delta + ' 位想加盟的人'
    : delta < 0
      ? '客人评价综合只有 ' + avg + ' 分，想加盟的人先观望，这回少来了 ' + (-delta) + ' 位'
      : '';
  return { delta: delta, avg: avg, text: text };
}
function frCreditGate() {
  var grade = null, tier = null;
  try { if (GAME && GAME.sel && typeof GAME.sel.creditTaxGrade === 'function') grade = GAME.sel.creditTaxGrade(); } catch (e) {}
  try { if (GAME && GAME.sel && typeof GAME.sel.creditTier === 'function') tier = GAME.sel.creditTier(); } catch (e) {}
  if (grade == null && tier == null) return { grade: 'B', tier: 0, assumed: true }; // 信用域未加载：按存量推定 B / 正常（credit 种子同口径）
  var ladder = ['D', 'C', 'B', 'A', 'M'];
  var gOk = grade == null ? true : (grade === 'M' ? false : ladder.indexOf(grade) >= ladder.indexOf(FR_PARAMS.minTaxGrade));
  return { grade: grade || 'B', tier: tier || 0, ok: gOk && (tier || 0) === 0 };
}
function frDirectCount() {
  try { if (GAME && GAME.sel && typeof GAME.sel.storeCount === 'function') return GAME.sel.storeCount(); } catch (e) {}
  return 0;
}
/* 四门槛逐项判定（界面亮灯与立项校验共用）。city 省略时厨房项按一期先行城市广州判。 */
function frGates(city) {
  city = city || FR_PARAMS.phase1Cities[0];
  var dc = frDirectCount();
  var rep = frBrandRep();
  var cr = frCreditGate();
  var crOk = (typeof cr.ok === 'boolean') ? cr.ok : true;
  var kit = frKitchenCovered(city);
  return [
    { key: 'stores', label: '直营门店', ok: dc >= FR_PARAMS.minDirectStores, detail: '现有直营 ' + dc + ' 家，需满 ' + FR_PARAMS.minDirectStores + ' 家' },
    { key: 'rep', label: '品牌口碑', ok: !!rep && rep.avg >= FR_PARAMS.minBrandRepAvg && rep.min >= FR_PARAMS.minBrandRepSeg, detail: rep ? ('各方客人评价综合 ' + rep.avg + ' 分，最低一层 ' + rep.min + ' 分') : '客人评价还没攒起来' },
    { key: 'credit', label: '公司信用', ok: crOk, detail: '纳税信用 ' + cr.grade + ' 级' + ((cr.tier || 0) === 0 ? '，没有失信记录' : '，信用状况需要先处理') },
    { key: 'kitchen', label: city + '中央厨房供货', ok: kit, detail: kit ? city + '的加盟店能吃上中央厨房的半成品' : city + '还没有中央厨房供货，加盟店的出品没人兜底，先不开' },
  ];
}
function frGatesPass(city) { return frGates(city).every(function (g) { return g.ok; }); }

/* ================= ledger 索引（只存索引，金额以 money 总账为准，§2.1/§7.2） ================= */
function frLedger(st, kind, amount, partnerId, storeId, ref) {
  st.seq++;
  var e = { id: 'FR' + st.seq, day: frDay(), kind: kind, amount: Math.round(amount), partnerId: partnerId || null, storeId: storeId || null, ref: ref || '' };
  st.ledger.push(e);
  if (st.ledger.length > FR_PARAMS.ledgerCap) st.ledger.splice(0, st.ledger.length - FR_PARAMS.ledgerCap); /* v2.81 超长一次截断 */
  return e;
}

/* ================= 开放立项 / 审批 / 备案（§3） ================= */
function frPollApproval(st) {
  if (!st || st.enabled || !st.openApprovalId) return;
  try {
    if (typeof APPR === 'undefined' || !Array.isArray(APPR)) return;
    var a = null;
    for (var i = 0; i < APPR.length; i++) if (APPR[i].id === st.openApprovalId) a = APPR[i];
    if (!a) return;
    if (a.status === '已批准' || a.status === '已执行' || a.status === '已付款') frEnableOpen(st);
    else if (a.status === '已驳回') { st.openState = '已驳回'; st.openApprovalId = null; }
  } catch (e) {}
}
function frEnableOpen(st) {
  st.enabled = true; st.openDay = frDay(); st.openState = ''; st.openApprovalId = null;
  st._monthKey = frMonthKey(st.openDay);
  frFeed('加盟事业获批开放，法务正在办特许经营备案', '备案办好之前可以先谈，合同要等备案完成');
  frBump(); frEmit('open', { day: st.openDay });
}
function franchiseOpen(opts) {
  opts = opts || {};
  var st = franchiseState();
  var city = opts.city || FR_PARAMS.phase1Cities[0];
  if (st.enabled) return { ok: false, reason: '加盟已经开放，不能重复立项' };
  if (st.openState === '审批中') return { ok: false, reason: '开放加盟的立项正在审批中' };
  var gates = frGates(city);
  var bad = gates.filter(function (g) { return !g.ok; });
  if (bad.length) return { ok: false, reason: '门槛未达：' + bad.map(function (g) { return g.label; }).join('、'), gates: gates };
  /* 立项审批链挂靠 appr 现行链：战略数据中心发起「重大投资」类，
   * apprLevels 按金额/类型自动定级（部门总监 → 财务总监 → CEO，重大投资加董事会），
   * 法务复核备案材料在备案期落实（§3 三级口径的现行链映射，详见 SPLICE）。 */
  var apprId = null;
  try {
    if (typeof seedAppr === 'function') seedAppr(); // APPR 列表懒种子（appr.js 现行口径）
    if (typeof newAppr === 'function') {
      var a = newAppr('重大投资', '战略数据中心', '战略部', 0, '开放加盟立项', '直营根基、品牌口碑、公司信用与' + city + '中央厨房供货四项条件均已具备，申请开放加盟招商；备案材料由法务合规复核。');
      if (a) apprId = a.id;
    }
  } catch (e) { apprId = null; }
  st.openApprovalId = apprId;
  st.openState = '审批中';
  frBump(); frEmit('openSubmit', { approvalId: apprId });
  return { ok: true, approvalId: apprId, note: apprId ? '立项已提交审批，批下来当日开放，备案还需 ' + FR_PARAMS.fileDays + ' 天' : '审批链暂不可用，立项已登记（集成期接 appr 后生效）' };
}

/* ================= 招商期次与候选生成（§5） ================= */
function franchiseOpenQuota(city, slots, opts) {
  var st = franchiseState();
  city = city || FR_PARAMS.phase1Cities[0];
  var brandOpt = frResolveBrandOpt({ brandId: (opts || {}).brandId }); // 这一期挂哪块招牌招人，默认行无疆
  if (!brandOpt.ok) return { ok: false, reason: brandOpt.reason };
  if (!st.enabled) return { ok: false, reason: '加盟还没有开放' };
  if (st.paused) return { ok: false, reason: st.pauseNote || '招商已暂停' };
  if (FR_PARAMS.phase1Cities.indexOf(city) < 0) return { ok: false, reason: city + '暂未开放加盟，先把广州做扎实' };
  if (!frKitchenCovered(city)) return { ok: false, reason: city + '没有中央厨房供货，不能开放招商' };
  var day = frDay();
  var last = st.quota.length ? st.quota[st.quota.length - 1] : null;
  if (last && day - last.openedDay < FR_PARAMS.quotaGapDays) return { ok: false, reason: '上一期招商刚开不久，先把这一批带出来，下一期 ' + (FR_PARAMS.quotaGapDays - (day - last.openedDay)) + ' 天后开' };
  var direct = frDirectCount();
  if (st.stores.length + (slots || FR_PARAMS.quotaPerCityMin) > Math.floor(direct * FR_PARAMS.maxRatio)) return { ok: false, reason: '加盟店快赶上直营的六成了，先停一停' };
  slots = Math.max(FR_PARAMS.quotaPerCityMin, Math.min(FR_PARAMS.quotaPerCityMax, Math.round(slots || 3)));
  var brandFactor = 1;
  try {
    if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.brandFranchiseFactor === 'function') {
      brandFactor = Math.max(0.78, Math.min(1.32, +GAME.sel.brandFranchiseFactor(brandOpt.brandId) || 1));
    }
  } catch (e) { brandFactor = 1; }
  /* v3.14 因果单一出口：在营加盟店巡检均分与摘牌警告经
   * franchiseRecruitAppeal 封顶影响这一期来登记的人数与底子；
   * 还没巡过店时吸引力为 1，这一期与从前一模一样。 */
  var appeal = franchiseRecruitAppeal();
  var recruitFactor = Math.max(0.7, Math.min(1.45, brandFactor * appeal.factor));
  var candidateCount = Math.max(slots, Math.min(slots * 3, Math.round(slots * 2 * recruitFactor)));
  st.seq++;
  var q = { id: 'FRQ' + st.seq, city: city, slots: slots, openedDay: day, closedDay: null, brandFactor: brandFactor, candidateCount: candidateCount,
    recruitAppeal: appeal.factor, brandId: brandOpt.brandId, brandName: brandOpt.brandName };
  st.quota.push(q);
  var tier = frTierOf(city), made = [], qualityShift = Math.round((recruitFactor - 1) * 24);
  for (var i = 0; i < candidateCount; i++) { // 牌子越响，来登记和可挑选的人越多
    var rnd = frRand(q.id + '|' + i);
    st.seq++;
    var c = {
      id: 'FRC' + st.seq, quotaId: q.id, brandId: brandOpt.brandId, brandName: brandOpt.brandName,
      name: FR_NAMES[frHash(q.id + 'n' + i) % FR_NAMES.length] + (frHash(q.id + 's' + i) % 7 === 0 ? '·二店主' : ''),
      city: city, zone: FR_ZONES_GZ[Math.floor(rnd() * FR_ZONES_GZ.length)],
      funds: Math.round(FR_PARAMS.invest[tier] * (0.9 + rnd() * 1.5) * (0.92 + brandFactor * 0.08) / 10000) * 10000,
      exp: Math.max(5, Math.min(98, Math.round(25 + rnd() * 70 + qualityShift))), local: Math.round(25 + rnd() * 70), discipline: Math.max(5, Math.min(98, Math.round(30 + rnd() * 65 + qualityShift))),
      hidden: { riskAppetite: Math.round(rnd() * 100), honesty: Math.round(20 + rnd() * 80) }, // 玩家不可见（§5.1）
      checked: 0, checkNote: '', interviewGrade: '', disclose: '如实', discloseOptionsReserved: ['乐观', '模糊'], // 后两档二期开放（§5.3）
      deepState: '', deepStartDay: 0, deepDueDay: 0, deepReport: null,
      deepApprId: null, deepApprDay: 0, deepApprReadyDay: 0,
      deepReviewApprId: null, deepReviewReadyDay: 0, deepNote: '',
      state: '待面谈', siteScore: Math.round(55 + rnd() * 45), siteAttempts: 0,
    };
    st.candidates.push(c); made.push(c);
  }
  frFeed(city + '加盟招商新一期开始，共 ' + slots + ' 个名额' + (brandOpt.brandId !== 'main' ? '，这一期挂「' + brandOpt.brandName + '」的招牌' : ''),
    '已有 ' + made.length + ' 位有意向的加盟商登记' + (brandFactor > 1.05 ? '，牌子正响，来的人比寻常多' : brandFactor < 0.95 ? '，牌子还不够响，来的人偏少' : '') +
    (appeal.factor > 1.02 ? '；在营加盟店巡检分数好看，想跟着干的人更踊跃' : appeal.factor < 0.98 ? '；在营加盟店巡检分数不理想，想加盟的人先观望' : ''));
  frBump(); frEmit('quota', { quota: q });
  return { ok: true, quota: q, candidates: made };
}
function frCand(id) { var st = franchiseState(); for (var i = 0; i < st.candidates.length; i++) if (st.candidates[i].id === id) return st.candidates[i]; return null; }
function frPartner(id) { var st = franchiseState(); for (var i = 0; i < st.partners.length; i++) if (st.partners[i].id === id) return st.partners[i]; return null; }
function frStore(id) { var st = franchiseState(); for (var i = 0; i < st.stores.length; i++) if (st.stores[i].id === id) return st.stores[i]; return null; }
/* ================= 深度背调（§5.2）：第三方细查，只露区间不露真值 =================
 * 定案：基础背调之后才能发起；¥12,000 真扣、5 天出报告；查证期间可面谈/披露，
 * 不可签约（等报告落地再决定）。v2.25 法务审批链（设计稿「法务发起走审批」落地）：
 * ① 下单先送法务合规中心审批（appr 现行「合同审批」链，法务发起、老板终批），
 *    法务核材料 1 天，次日起老板在法务工作台（或审批中心）批/驳；批下来才扣
 *    ¥12,000 下单，驳回不下单、零扣费，可重新申请或不查直接签约（有意保留的绕开路）。
 * ② 报告到了先送法务复核（复核单同走合同审批链），法务看 1 天，次日起老板批/驳；
 *    批过结论才生效（checked=2、签约条件按结论走），复核驳回则报告不采纳、
 *    细查费已付第三方退不回来，候选人回到未深调状态。
 * ③ 审批/查证/复核期间一律不可签约（防在结论落地前抢签绕开），可面谈/披露；
 *    老板迟迟不批就一直等（与全公司审批同口径），驳回即可解开。
 * 报告由候选人既有隐藏属性与可见四维推导，
 * 资金核实比例另以候选人 id 为种子定格——同一人查多少次结论一致，不随机编造。
 * 结论四档真实挂钩签约与开店后表现：优质加盟费九折；谨慎保证金加收 25%；
 * 高风险保证金加收 50%；核实后的真实可投资金决定能否签约；开店后经营表现、
 * 月结欠缴与巡店评分按结论分档（参数见 FR_PARAMS.deep*）。 */
function frDeepReportFor(c) {
  var h = (c.hidden && typeof c.hidden.honesty === 'number') ? c.hidden.honesty : 50;
  var risk = (c.hidden && typeof c.hidden.riskAppetite === 'number') ? c.hidden.riskAppetite : 50;
  var frac = (frHash(c.id + '|deepfunds') % 1000) / 1000; // 种子定格的抽查落点
  var ratio = h >= 75 ? 0.97 + frac * 0.03
    : h >= 50 ? 0.88 + frac * 0.07
    : h >= 35 ? 0.75 + frac * 0.12
    : 0.55 + frac * 0.19;
  ratio = Math.round(ratio * 1000) / 1000;
  var verifiedFunds = Math.round(c.funds * ratio / 10000) * 10000;
  var honestyBand = h >= 75 ? '说话实在，报的数基本对得上'
    : h >= 60 ? '大体实在，个别数字略有出入'
    : h >= 45 ? '报数偏乐观，要打个折听'
    : h >= 35 ? '水分不小，关键数字对不上'
    : '多处对不上，不能只听他自己说';
  var riskBand = risk >= 80 ? '敢下重注，扩张心很急'
    : risk >= 60 ? '偏进取，愿意为好点位多投钱'
    : risk >= 35 ? '投钱节奏稳健，不冒进'
    : '很保守，遇事容易缩手';
  var pastNote = c.exp >= 70 && h >= 50 ? '以前开的店还在营业，口碑过得去'
    : c.exp >= 55 ? '开过店，有赚有亏，算是趟过水'
    : c.exp >= 40 ? '做过小生意，没真正管过一家店'
    : '没开过店，这一行是头一回下场';
  var disputeNote = h < 35 ? '名下企业有被执行记录，还有没了结的合同纠纷'
    : h < 50 ? '有过一桩合同纠纷，已经了结'
    : '没查到纠纷和被执行记录';
  var fundsNote = ratio >= 0.95 ? '他报的可投资金基本属实，抽查对得上'
    : ratio >= 0.88 ? '可投资金略有夸大，实际约 ' + frMoney(verifiedFunds)
    : ratio >= 0.75 ? '可投资金夸大了不少，实际约 ' + frMoney(verifiedFunds)
    : '可投资金严重夸大，实际约 ' + frMoney(verifiedFunds) + '，离他报的数差一大截';
  var verdict = (h < 35 || ratio < 0.75 || (h < 45 && risk >= 80)) ? '高风险'
    : (h >= 75 && ratio >= 0.95 && c.discipline >= 65 && risk <= 70) ? '优质'
    : (h < 55 || ratio < 0.88 || risk >= 85) ? '谨慎'
    : '稳健';
  var tier = frTierOf(c.city);
  var depositExtra = Math.round(FR_PARAMS.deposit[tier] * (FR_PARAMS.deepDepositExtra[verdict] || 0));
  var feeDiscount = verdict === '优质' ? Math.round(FR_PARAMS.fee[tier] * FR_PARAMS.deepFeeDiscount) : 0;
  var advice = verdict === '优质' ? '这样的人难得，可以给加盟费九折，把人留住'
    : verdict === '稳健' ? '底子干净，按正常条件签就行'
    : verdict === '谨慎' ? '能签，但保证金要加收 ' + frMoney(depositExtra) + '，把风险压住'
    : '风险摆在明面上：要么婉拒，要签保证金必须加收 ' + frMoney(depositExtra) + '，开店后也要盯紧';
  return {
    day: frDay(), verdict: verdict, verifiedFunds: verifiedFunds, fundsRatio: ratio,
    fundsNote: fundsNote, honestyBand: honestyBand, riskBand: riskBand,
    pastNote: pastNote, disputeNote: disputeNote, advice: advice,
    depositExtra: depositExtra, feeDiscount: feeDiscount,
    text: '第三方细查结论「' + verdict + '」：' + fundsNote + '；' + honestyBand + '；' + riskBand + '；' + pastNote + '；' + disputeNote + '。' + advice + '。',
  };
}
/* ---- 法务审批链小件：审批单走 appr 现行「合同审批」链（法务总监 → CEO，
 * ¥12,000 ≤ ¥5 万自动两级）；申请人为法务负责人（法务发起），本级回避自动通过，
 * 当前审批人即老板，在法务工作台或审批中心批/驳。appr 不在场时审批单为空，
 * 流程照走、法务工作台按钮直接批/驳（沙箱兜底，真实宿主不走此路）。 ---- */
function frLawLeadName() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS) && typeof leadName === 'function') {
      var d = DEPTS.find(function (x) { return x.id === 'law'; });
      if (d) return leadName(d);
    }
  } catch (e) {}
  return '吴律师';
}
function frApprById(id) {
  if (id == null) return null;
  try {
    if (typeof APPR !== 'undefined' && Array.isArray(APPR)) {
      for (var i = 0; i < APPR.length; i++) if (APPR[i].id === id) return APPR[i];
    }
  } catch (e) {}
  return null;
}
function frDeepApprCreate(c, kind) {
  try {
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof newAppr !== 'function') return null;
    var a = (kind === '报告复核')
      ? newAppr('合同审批', '法务合规中心', frLawLeadName(), 0,
        c.name + '的细查报告复核',
        '第三方细查结论「' + (c.deepReport ? c.deepReport.verdict : '') + '」。' + (c.deepReport ? c.deepReport.advice : '') + '。法务复核批过，结论才算数；驳回则报告不采纳。')
      : newAppr('合同审批', '法务合规中心', frLawLeadName(), FR_PARAMS.checkDeep,
        '请第三方细查' + c.name + '的底细',
        '加盟候选人' + c.name + '（' + c.city + c.zone + '）基础核验已做，申请请第三方细查资金真实性、过往经营与纠纷记录，细查费 ' + frMoney(FR_PARAMS.checkDeep) + '，批下来才下单扣费，' + FR_PARAMS.checkDeepDays + ' 天出报告，报告还要法务复核才算数。');
    if (a) { a.franchiseCandId = c.id; a.franchiseDeepKind = kind; return a.id; }
  } catch (e) {}
  return null;
}
function frCash() {
  try { if (GAME && GAME.sel && typeof GAME.sel.cash === 'function') return GAME.sel.cash(); } catch (e) {}
  try { if (typeof GAME_CASH === 'number') return GAME_CASH; } catch (e) {}
  return null;
}
/* 法务批下来才真正下单：此刻才扣 ¥12,000。现金不够则留在审批中待补付，零扣费。 */
function frPlaceDeepOrder(st, c, day) {
  day = (typeof day === 'number') ? day : frDay();
  if (c.state === '已签约' || c.state === '已淘汰') {
    c.deepState = ''; c.deepApprId = null;
    c.deepNote = '这位候选人已经不在洽谈中，细查单作废，没扣钱';
    return false;
  }
  try { if (!GAME.mut.money.spend(FR_PARAMS.checkDeep, '加盟商第三方细查')) throw new Error('cash'); }
  catch (e) {
    c.deepNote = '法务已经批了，但现金不够付细查费 ' + frMoney(FR_PARAMS.checkDeep) + '，还没下单、没扣钱；现金凑齐后到法务合规中心点下单';
    return false;
  }
  frLedger(st, '深度背调费', -FR_PARAMS.checkDeep, null, null, c.id);
  c.deepState = '查证中';
  c.deepStartDay = day;
  c.deepDueDay = day + FR_PARAMS.checkDeepDays;
  c.deepNote = '';
  frFeed('法务批了，已请第三方细查' + c.name + '的底细', '预计 ' + frFmtDate(c.deepDueDay) + ' 出报告，报告到后还要法务复核，复核过之前先不签约');
  frBump(); frEmit('deepCheckStart', { candId: c.id, dueDay: c.deepDueDay });
  return true;
}
function frDeepReviewPassed(c) {
  c.deepState = '已出报告';
  c.checked = 2;
  c.deepNote = '';
  frFeed(c.name + '的细查报告法务复核通过：结论「' + c.deepReport.verdict + '」', c.deepReport.advice);
  frBump(); frEmit('deepCheckDone', { candId: c.id, verdict: c.deepReport.verdict });
}
function frDeepReviewRejected(c) {
  var verdict = c.deepReport ? c.deepReport.verdict : '';
  c.deepReport = null;
  c.deepState = '';
  c.deepReviewApprId = null;
  c.deepNote = '法务复核没过' + (verdict ? '（报告结论「' + verdict + '」不采纳）' : '') + '，细查费已付第三方退不回来；可以重新申请细查，也可以不查直接谈签约';
  frFeed(c.name + '的细查报告法务复核没过，报告不采纳', '可以重新申请细查，也可以不查直接谈');
  frBump(); frEmit('deepReviewRejected', { candId: c.id });
}
function frDeepApprRejected(c) {
  c.deepState = '';
  c.deepApprId = null;
  c.deepNote = '法务把细查申请驳回了，没下单、没扣钱；可以重新申请，也可以不查直接谈签约';
  frFeed('请第三方细查' + c.name + '的申请被法务驳回了', '没扣钱，可以重新申请，也可以不查直接谈');
  frBump(); frEmit('deepApprRejected', { candId: c.id });
}
/* 同步审批单状态到候选人（老板在审批中心批/驳时靠这里落地；
 * 日推进、签约/发起/界面渲染前都先跑一遍，幂等）。 */
function frPollDeep(c, day) {
  if (!c) return c;
  day = (typeof day === 'number') ? day : frDay();
  var st = franchiseState();
  if (c.deepState === '法务审批中') {
    var a = frApprById(c.deepApprId);
    if (a) {
      if (a.status === '已驳回') frDeepApprRejected(c);
      else if (a.status === '退回修改') c.deepNote = '法务把细查申请退回来了，补好材料后在审批中心重新提交；还没扣钱';
      else if ((a.status === '已批准' || a.status === '已执行' || a.status === '已付款') && day >= c.deepApprReadyDay) frPlaceDeepOrder(st, c, day);
    }
  } else if (c.deepState === '待法务复核') {
    var r = frApprById(c.deepReviewApprId);
    if (r) {
      if (r.status === '已驳回') frDeepReviewRejected(c);
      else if (r.status === '退回修改') c.deepNote = '法务把复核单退回来了，补好材料后在审批中心重新提交；结论还没生效';
      else if ((r.status === '已批准' || r.status === '已执行' || r.status === '已付款') && day >= c.deepReviewReadyDay) frDeepReviewPassed(c);
    }
  }
  return c;
}
function frCompleteDeepIfDue(c, day) {
  if (!c || c.deepState !== '查证中') return false;
  if ((typeof day === 'number' ? day : frDay()) < c.deepDueDay) return false;
  c.deepReport = frDeepReportFor(c);
  c.deepReport.day = c.deepDueDay;
  c.deepState = '待法务复核';
  c.deepReviewReadyDay = c.deepDueDay + FR_PARAMS.deepReviewDays;
  c.deepReviewApprId = frDeepApprCreate(c, '报告复核');
  c.deepNote = '';
  frFeed(c.name + '的第三方细查报告到了，已送法务复核', '法务看 ' + FR_PARAMS.deepReviewDays + ' 天，预计 ' + frFmtDate(c.deepReviewReadyDay) + ' 起能在法务合规中心批复核，复核过之前先不签约');
  frBump(); frEmit('deepReportArrived', { candId: c.id, verdict: c.deepReport.verdict });
  return true;
}
/* 老板在法务工作台批：审批中→下单扣费；待复核→结论生效。核材料/复核没到日子批不了。 */
function franchiseDeepApprove(id) {
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  var prevState = c.deepState;
  frPollDeep(c); frCompleteDeepIfDue(c); frPollDeep(c);
  /* 单子早已批过、只是等日子/等现金的，这次同步落地也算批成（如补齐现金再点下单） */
  if (prevState === '法务审批中' && c.deepState === '查证中') return { ok: true, cand: c, stage: '查证中', dueDay: c.deepDueDay, note: '批了，细查费 ' + frMoney(FR_PARAMS.checkDeep) + ' 已付，第三方预计 ' + frFmtDate(c.deepDueDay) + ' 出报告' };
  if (prevState === '待法务复核' && c.deepState === '已出报告') return { ok: true, cand: c, stage: '已出报告', report: c.deepReport, note: '复核批了，结论「' + c.deepReport.verdict + '」生效：' + c.deepReport.advice };
  if (c.deepState === '法务审批中') {
    if (frDay() < c.deepApprReadyDay) return { ok: false, reason: '法务还在核' + c.name + '的材料，预计 ' + frFmtDate(c.deepApprReadyDay) + ' 能批，先等一天' };
    var a = frApprById(c.deepApprId);
    if (a && a.status === '待审批' && typeof apprAct === 'function') apprAct(a.id, 'approve', '法务核过材料，同意请第三方细查');
    if (!a) frPlaceDeepOrder(franchiseState(), c, frDay()); // appr 不在场兜底
    else frPollDeep(c);
    if (c.deepState === '查证中') return { ok: true, cand: c, stage: '查证中', dueDay: c.deepDueDay, note: '批了，细查费 ' + frMoney(FR_PARAMS.checkDeep) + ' 已付，第三方预计 ' + frFmtDate(c.deepDueDay) + ' 出报告' };
    return { ok: false, cand: c, reason: c.deepNote || '这单还没批完，去审批中心看看卡在哪一级' };
  }
  if (c.deepState === '待法务复核') {
    if (frDay() < c.deepReviewReadyDay) return { ok: false, reason: '法务正在复核' + c.name + '的细查报告，预计 ' + frFmtDate(c.deepReviewReadyDay) + ' 能批，先等一天' };
    var r = frApprById(c.deepReviewApprId);
    if (r && r.status === '待审批' && typeof apprAct === 'function') apprAct(r.id, 'approve', '法务复核通过，细查结论可以采纳');
    if (!r) frDeepReviewPassed(c);
    else frPollDeep(c);
    if (c.deepState === '已出报告') return { ok: true, cand: c, stage: '已出报告', report: c.deepReport, note: '复核批了，结论「' + c.deepReport.verdict + '」生效：' + c.deepReport.advice };
    return { ok: false, cand: c, reason: c.deepNote || '复核单还没批完，去审批中心看看卡在哪一级' };
  }
  return { ok: false, reason: c.name + '眼下没有等着批的细查单' };
}
/* 老板驳：审批中驳回零扣费；复核驳回报告不采纳、细查费不退。随时可驳，解开签约。 */
function franchiseDeepReject(id, opinion) {
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  frPollDeep(c); frCompleteDeepIfDue(c); frPollDeep(c);
  if (c.deepState === '法务审批中') {
    var a = frApprById(c.deepApprId);
    if (a && a.status === '待审批' && typeof apprAct === 'function') apprAct(a.id, 'reject', opinion || '先不查了，省下这笔细查费');
    frPollDeep(c);
    if (c.deepState === '法务审批中') frDeepApprRejected(c); // appr 不在场/单已不在待审批的兜底
    return { ok: true, cand: c, note: '细查申请驳回了，没下单、没扣钱' };
  }
  if (c.deepState === '待法务复核') {
    var r = frApprById(c.deepReviewApprId);
    if (r && r.status === '待审批' && typeof apprAct === 'function') apprAct(r.id, 'reject', opinion || '这份报告先不采纳');
    frPollDeep(c);
    if (c.deepState === '待法务复核') frDeepReviewRejected(c);
    return { ok: true, cand: c, note: '复核驳回了，报告不采纳，细查费已付第三方退不回来' };
  }
  return { ok: false, reason: c.name + '眼下没有等着批的细查单' };
}
/* 法务工作台待审清单（下单审批 + 报告复核），界面与只读口共用。 */
function franchiseDeepPending() {
  var st = franchiseState();
  var out = [];
  st.candidates.forEach(function (c) {
    frPollDeep(c); frCompleteDeepIfDue(c); frPollDeep(c);
    if (c.deepState === '法务审批中') out.push({ candId: c.id, name: c.name, city: c.city, zone: c.zone, kind: '下单审批', readyDay: c.deepApprReadyDay, approvalId: c.deepApprId, amount: FR_PARAMS.checkDeep, note: c.deepNote });
    else if (c.deepState === '待法务复核') out.push({ candId: c.id, name: c.name, city: c.city, zone: c.zone, kind: '报告复核', readyDay: c.deepReviewReadyDay, approvalId: c.deepReviewApprId, amount: 0, verdict: c.deepReport ? c.deepReport.verdict : '', advice: c.deepReport ? c.deepReport.advice : '', note: c.deepNote });
  });
  return out;
}
function franchiseCheckCandidate(id, level) {
  var st = franchiseState();
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  level = level || 1;
  if (level >= 2) {
    if (c.state === '已签约' || c.state === '已淘汰') return { ok: false, reason: '这位候选人已经不在洽谈中了，不用再查' };
    frPollDeep(c); frCompleteDeepIfDue(c); frPollDeep(c);
    if (c.deepState === '已出报告' && c.deepReport) return { ok: false, reason: '他的第三方细查报告已经出了：结论「' + c.deepReport.verdict + '」，不用重复花钱', cand: c, report: c.deepReport };
    if (c.deepState === '待法务复核') return { ok: false, reason: '细查报告已经到了，法务正在复核，预计 ' + frFmtDate(c.deepReviewReadyDay) + ' 起能在法务合规中心批复核，先等结论生效', cand: c, readyDay: c.deepReviewReadyDay };
    if (c.deepState === '查证中') return { ok: false, reason: '第三方正在细查，预计 ' + frFmtDate(c.deepDueDay) + ' 出报告，先等结果', cand: c, dueDay: c.deepDueDay };
    if (c.deepState === '法务审批中') return { ok: false, reason: '细查申请已经送法务合规中心审批了，预计 ' + frFmtDate(c.deepApprReadyDay) + ' 起能批，还没扣钱；到法务合规中心批下来才下单', cand: c, readyDay: c.deepApprReadyDay, approvalId: c.deepApprId };
    if (c.checked < 1) return { ok: false, reason: '先花 ' + frMoney(FR_PARAMS.checkBasic) + ' 做基础核验，有了底再请第三方细查' };
    var cash = frCash();
    if (cash != null && cash < FR_PARAMS.checkDeep) return { ok: false, reason: '现金不足，第三方细查的 ' + frMoney(FR_PARAMS.checkDeep) + ' 付不出，先不送审' };
    c.deepState = '法务审批中';
    c.deepApprDay = frDay();
    c.deepApprReadyDay = frDay() + FR_PARAMS.deepApprDays;
    c.deepNote = '';
    c.deepApprId = frDeepApprCreate(c, '下单审批');
    frFeed('请第三方细查' + c.name + '的申请已送法务合规中心审批', '法务核材料 ' + FR_PARAMS.deepApprDays + ' 天，预计 ' + frFmtDate(c.deepApprReadyDay) + ' 起能批，批下来才扣 ' + frMoney(FR_PARAMS.checkDeep) + ' 下单');
    frBump(); frEmit('deepCheckSubmit', { candId: id, approvalId: c.deepApprId, readyDay: c.deepApprReadyDay });
    return { ok: true, cand: c, stage: '法务审批中', approvalId: c.deepApprId, readyDay: c.deepApprReadyDay, note: '已送法务合规中心审批，法务核材料 ' + FR_PARAMS.deepApprDays + ' 天，预计 ' + frFmtDate(c.deepApprReadyDay) + ' 起能在法务合规中心批/驳；批下来才扣 ' + frMoney(FR_PARAMS.checkDeep) + ' 请第三方，' + FR_PARAMS.checkDeepDays + ' 天出报告，报告还要法务复核 ' + FR_PARAMS.deepReviewDays + ' 天才算数。这期间可以面谈、谈披露，合同先不签' };
  }
  if (c.checked >= 1) return { ok: true, cand: c, note: c.checkNote };
  try { if (!GAME.mut.money.spend(FR_PARAMS.checkBasic, '加盟商背景核验')) return { ok: false, reason: '现金不足，背调费付不出' }; } catch (e) { return { ok: false, reason: '现金不足，背调费付不出' }; }
  frLedger(st, '背调费', -FR_PARAMS.checkBasic, null, null, c.id);
  c.checked = 1;
  c.checkNote = c.hidden.honesty < 35 ? '名下企业有过被执行记录，建议谨慎，签约前多留个心眼'
    : c.hidden.honesty < 60 ? '身份与名下企业核验无异常，过往经营记录一般'
    : '身份与名下企业核验无异常，没有公开失信记录';
  frBump(); frEmit('check', { candId: id });
  return { ok: true, cand: c, note: c.checkNote };
}
/* 看完细查报告后婉拒：人退出洽谈，不再占名额谈判桌（签约与否终归老板定）。 */
function franchiseRejectCandidate(id) {
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  if (c.state === '已签约' || c.state === '已淘汰') return { ok: false, reason: '这位候选人的状态不对' };
  frPollDeep(c); frCompleteDeepIfDue(c); frPollDeep(c);
  if (c.deepState === '法务审批中') return { ok: false, reason: '细查申请还在法务合规中心等批，先到那边驳回了再婉拒也不迟' };
  if (c.deepState === '查证中') return { ok: false, reason: '第三方细查还没出报告，等结果到了再决定也不迟' };
  if (c.deepState === '待法务复核') return { ok: false, reason: '细查报告还在法务复核，等结论生效了再决定也不迟' };
  c.state = '已淘汰';
  frFeed('婉拒了' + c.name + '的加盟意向', (c.deepState === '已出报告' && c.deepReport) ? '细查结论「' + c.deepReport.verdict + '」，这个风险不接' : '谈不拢，先放一放');
  frBump(); frEmit('rejectCandidate', { candId: id });
  return { ok: true, cand: c };
}
function franchiseInterview(id) {
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  var total = c.exp + c.local + c.discipline;
  c.interviewGrade = total >= 240 ? 'A' : total >= 195 ? 'B' : 'C';
  if (c.state === '待面谈') c.state = '面谈中';
  frBump();
  return { ok: true, cand: c, grade: c.interviewGrade };
}
function franchiseSetDisclosure(id, mode) {
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  if (mode && mode !== '如实') return { ok: false, reason: '加盟披露只能照实说：把单店投资与回本周期照实说清' }; // 乐观/模糊二期（§5.3）
  c.disclose = '如实';
  return { ok: true, cand: c };
}

/* ================= v3.14 招募三项审核 =================
 * 真实加盟招募先看三件事：钱够不够（资金实力）、干没干过这行
 * （从业经验）、点位行不行（选址）。三项加权总分与单项下限都要
 * 过线才签约；细查结论生效后资金按核实数算。审核本身不收钱，
 * 没过线签约整笔拒绝、一分钱不动、人还留在洽谈名单里。 */
function frReviewScores(c, realFunds) {
  var tier = frTierOf(c.city);
  var invest = FR_PARAMS.invest[tier] || 1;
  var funds = (typeof realFunds === 'number' && isFinite(realFunds)) ? Math.max(0, realFunds)
    : ((typeof c.funds === 'number' && isFinite(c.funds)) ? Math.max(0, c.funds) : 0);
  var fundsScore = Math.max(0, Math.min(100, Math.round(funds / invest / 1.5 * 100)));
  var expScore = Math.max(0, Math.min(100, Math.round((typeof c.exp === 'number' && isFinite(c.exp)) ? c.exp : 0)));
  var siteScore = Math.max(0, Math.min(100, Math.round((typeof c.siteScore === 'number' && isFinite(c.siteScore)) ? c.siteScore : 0)));
  var total = Math.round(fundsScore * 0.4 + expScore * 0.3 + siteScore * 0.3);
  var cfg = FR_PARAMS.recruitReview;
  var reasons = [];
  if (fundsScore < cfg.fundsFloor) reasons.push('资金实力 ' + fundsScore + ' 分，没到 ' + cfg.fundsFloor + ' 分的线，能投的钱撑不起一家店');
  if (expScore < cfg.expFloor) reasons.push('从业经验 ' + expScore + ' 分，没到 ' + cfg.expFloor + ' 分的线，这一行还没趟过水');
  if (siteScore < cfg.siteFloor) reasons.push('选址 ' + siteScore + ' 分，没到 ' + cfg.siteFloor + ' 分的线，点位先换一个再谈');
  if (total < cfg.passTotal) reasons.push('三项合计 ' + total + ' 分，没到 ' + cfg.passTotal + ' 分的线');
  return {
    fundsScore: fundsScore, expScore: expScore, siteScore: siteScore, total: total,
    pass: reasons.length === 0, reasons: reasons, day: frDay(),
  };
}
function franchiseReviewCandidate(id) {
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  if (c.state === '已签约' || c.state === '已淘汰') return { ok: false, reason: '这位候选人的状态不对' };
  frPollDeep(c); frCompleteDeepIfDue(c); frPollDeep(c);
  var rep = (c.deepState === '已出报告' && c.deepReport) ? c.deepReport : null;
  var review = frReviewScores(c, rep && typeof rep.verifiedFunds === 'number' ? rep.verifiedFunds : null);
  c.review = review;
  frBump(); frEmit('reviewCandidate', { candId: id, pass: review.pass, total: review.total });
  if (!review.pass) {
    return { ok: false, cand: c, review: review, reason: c.name + '三项审核没过线：' + review.reasons.join('；') + '。先不签合同，也没收他一分钱' };
  }
  return {
    ok: true, cand: c, review: review,
    note: c.name + '三项审核过了：资金实力 ' + review.fundsScore + ' 分、从业经验 ' + review.expScore + ' 分、选址 ' + review.siteScore + ' 分，合计 ' + review.total + ' 分，可以谈签约了',
  };
}

/* ================= v3.14 店长与厨师双人培训 =================
 * 签约后店长管经营、厨师管出品，两人分别培训考核，都过 70 分
 * 才能开业；谁没过谁补考，补考成绩会随练习涨一点。旧入口
 * completeTraining(true) 整体通过时补齐双人成绩（老存档与旧
 * 操作习惯照常），但已有不及格记录时不许用整体通过蒙混过关。 */
function frTeamTrainBothPassed(p) {
  return !!(p && p.teamTrain && p.teamTrain.manager && p.teamTrain.manager.pass &&
    p.teamTrain.chef && p.teamTrain.chef.pass);
}
function frTeamTrainFailedRole(p) {
  if (!p || !p.teamTrain) return '';
  if (p.teamTrain.manager && !p.teamTrain.manager.pass) return '店长';
  if (p.teamTrain.chef && !p.teamTrain.chef.pass) return '厨师';
  return '';
}
function franchiseTrainTeam(partnerId, role, opts) {
  opts = opts || {};
  var p = frPartner(partnerId); if (!p) return { ok: false, reason: '合同不存在' };
  var key = (role === 'manager' || role === '店长') ? 'manager'
    : (role === 'chef' || role === '厨师') ? 'chef' : '';
  if (!key) return { ok: false, reason: '培训考核只有店长和厨师两项' };
  if (p.stage !== '培训考核') return { ok: false, reason: '还没到培训考核这一站，或已经过了' };
  if (!frPlainObj(p.teamTrain)) p.teamTrain = { manager: null, chef: null };
  var prev = p.teamTrain[key];
  if (prev && prev.pass) return { ok: false, partner: p, reason: (key === 'manager' ? '店长' : '厨师') + '已经考核通过了（' + prev.score + ' 分），不用重复考' };
  var attempts = (prev ? prev.attempts : 0) + 1;
  var score;
  if (typeof opts.score === 'number' && isFinite(opts.score)) {
    score = Math.max(0, Math.min(100, Math.round(opts.score)));
  } else {
    var c = frCand(p.candId);
    var exp = c && typeof c.exp === 'number' ? c.exp : 50;
    var disc = c && typeof c.discipline === 'number' ? c.discipline : 50;
    score = key === 'manager'
      ? Math.round(45 + exp * 0.35 + disc * 0.2 + (attempts - 1) * 6)
      : Math.round(40 + exp * 0.3 + disc * 0.25 + (attempts - 1) * 6);
    score = Math.max(0, Math.min(96, score));
  }
  var passLine = key === 'manager' ? FR_PARAMS.teamTrain.managerPass : FR_PARAMS.teamTrain.chefPass;
  var rec = { score: score, pass: score >= passLine, attempts: attempts, day: frDay() };
  p.teamTrain[key] = rec;
  var both = frTeamTrainBothPassed(p);
  if (both) {
    p.stage = '待开业';
    var c2 = frCand(p.candId);
    frFeed((c2 ? c2.name : '加盟商') + '的店长和厨师培训考核都过了', '店长 ' + p.teamTrain.manager.score + ' 分、厨师 ' + p.teamTrain.chef.score + ' 分，就等开业');
  }
  frBump(); frEmit('trainTeam', { partnerId: p.id, role: key, score: score, pass: rec.pass, bothPassed: both });
  return {
    ok: true, partner: p, role: key, score: score, passed: rec.pass, bothPassed: both,
    note: rec.pass
      ? (key === 'manager' ? '店长' : '厨师') + '考核 ' + score + ' 分，通过了' + (both ? '，两个人齐了，就等开业' : '，还差另一位')
      : (key === 'manager' ? '店长' : '厨师') + '考核 ' + score + ' 分，没到 ' + passLine + ' 分的线，补练后再考，考过之前不能开业',
  };
}

/* ================= 签约（§4 / §6 第一站） ================= */
function franchiseSignContract(candId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var c = frCand(candId); if (!c) return { ok: false, reason: '候选人不存在' };
  if (!st.enabled) return { ok: false, reason: '加盟还没有开放' };
  if (!st.filed) return { ok: false, reason: '特许经营备案还没办完，可以先谈，合同要等备案完成才能签' };
  if (st.paused) return { ok: false, reason: st.pauseNote || '招商已暂停' };
  if (c.state === '已签约' || c.state === '已淘汰') return { ok: false, reason: '这位候选人的状态不对' };
  frPollDeep(c); frCompleteDeepIfDue(c); frPollDeep(c);
  if (c.deepState === '法务审批中') return { ok: false, reason: '细查申请还在法务合规中心等批，预计 ' + frFmtDate(c.deepApprReadyDay) + ' 起能批；批了等报告、驳了再签，不想查了先去法务合规中心驳回' };
  if (c.deepState === '查证中') return { ok: false, reason: '第三方细查报告还没到，预计 ' + frFmtDate(c.deepDueDay) + ' 出，报告到了再决定签不签' };
  if (c.deepState === '待法务复核') return { ok: false, reason: '细查报告到了但法务还没复核完，结论还不算数；预计 ' + frFmtDate(c.deepReviewReadyDay) + ' 起能在法务合规中心批复核，批过再签' };
  if (!frKitchenCovered(c.city)) return { ok: false, reason: c.city + '的中央厨房供货断了，这份合同先签不了' };
  var tier = frTierOf(c.city);
  var invest = FR_PARAMS.invest[tier];
  /* 只有法务复核批过的细查结论才生效；没查过/复核被驳的按自报数判（有意保留的绕开路） */
  var rep = (c.deepState === '已出报告' && c.deepReport) ? c.deepReport : null;
  var realFunds = (rep && typeof rep.verifiedFunds === 'number') ? rep.verifiedFunds : c.funds;
  if (realFunds < Math.round(invest * FR_PARAMS.fundsQualifyRatio)) return { ok: false, reason: rep ? '细查核实他实际能投的约 ' + frMoney(realFunds) + '，不够覆盖单店投资，签了也开不起来' : '他的可投现金不够覆盖单店投资，签了也开不起来' };
  /* v3.14 签约前三项审核复核：资金/经验/选址不过线整笔拒绝，
   * 不建合同、不收加盟费与保证金，候选人留在洽谈名单里。 */
  var review = frReviewScores(c, realFunds);
  if (!review.pass) {
    return { ok: false, review: review, reason: c.name + '三项审核没过线：' + review.reasons.join('；') + '。合同先不签，也没收他一分钱' };
  }
  if (opts.disclose && opts.disclose !== '如实') return { ok: false, reason: '加盟披露只能照实说，不能往好里说' };
  /* 挂哪块招牌：签约时定的优先，没定就按候选人登记时想挂的 */
  var brandOpt = frResolveBrandOpt({ brandId: opts.brandId || c.brandId });
  if (!brandOpt.ok) return { ok: false, reason: brandOpt.reason };
  var fee = FR_PARAMS.fee[tier] - (rep ? (rep.feeDiscount || 0) : 0);
  var dep = FR_PARAMS.deposit[tier] + (rep ? (rep.depositExtra || 0) : 0);
  st.seq++;
  var p = {
    id: 'FRP' + st.seq, candId: c.id, contractId: 'FR-HT-' + st.seq, signedDay: frDay(), termYears: FR_PARAMS.termYears,
    brandId: brandOpt.brandId, brandName: brandOpt.brandName,
    city: c.city, zone: c.zone, tier: tier, fee: fee, deposit: dep, disclose: '如实',
    stage: '选址审核', siteScore: null, siteAttempts: 0, fitoutEndDay: 0, fitoutFails: 0, trainFails: 0,
    state: '履约中', storeId: null, abilityK: null, terminatedDay: 0,
    deepVerdict: rep ? rep.verdict : '',
    contractEndDay: frDay() + FR_PARAMS.termYears * 365, renewCount: 0, lastRenewDay: 0,
    renewWarnedFor: 0, contractState: '', protectionScope: '同商圈', regionWaivers: [],
    unopenedWarnedFor: 0, expirySettlement: null,
    review: review, teamTrain: null, // v3.14 三项审核成绩随合同留档；双人培训装修验收后开始记
  };
  var deepK = FR_PARAMS.deepAbilityK[p.deepVerdict] || 1;
  p.abilityK = Math.round(Math.max(0.75, Math.min(1.25, (0.75 + ((c.exp + c.discipline) / 200) * 0.5) * deepK)) * 100) / 100;
  /* 现金：加盟费确认收入；保证金同走总账进账，但记专户 depositHeld、不算收入（§4.2） */
  try { GAME.mut.money.earn(fee, '加盟费收入'); } catch (e) {}
  frLedger(st, '加盟费', fee, p.id, null, p.contractId);
  try { GAME.mut.money.earn(dep, '品牌保证金（专户）'); } catch (e) {}
  st.deposits[p.id] = dep;
  frLedger(st, '保证金', dep, p.id, null, p.contractId);
  st.partners.push(p);
  c.review = review;
  c.state = '已签约';
  /* v2.44：大会线索转化记账；区域代理带来的加盟商，分成从加盟费里当场付清 */
  if (c.conferenceId) {
    var conf0 = null; st.conferences.forEach(function (x) { if (x.id === c.conferenceId) conf0 = x; });
    if (conf0) conf0.leadsConverted = (conf0.leadsConverted || 0) + 1;
    p.conferenceId = c.conferenceId;
  }
  if (c.agentId) {
    var ag0 = frAgent(c.agentId);
    if (ag0 && ag0.state === '合作中') {
      p.agentId = ag0.id;
      var share0 = Math.round(fee * ag0.shareRate);
      var sharePaid = false;
      try { sharePaid = GAME.mut.money.spend(share0, '区域代理分成') !== false; } catch (e) { sharePaid = false; }
      if (sharePaid) {
        ag0.developed = (ag0.developed || 0) + 1; ag0.earnedShare = (ag0.earnedShare || 0) + share0;
        frLedger(st, '区域代理分成', -share0, p.id, null, ag0.name + '发展加盟店·加盟费分成' + frMoney(share0));
      } else { ag0.shareOwed = (ag0.shareOwed || 0) + share0; frLedger(st, '区域代理分成应付', 0, p.id, null, ag0.name + '分成应付未付' + frMoney(share0)); }
    }
  }
  /* v2.29 区域保护：签约当天就查有没有撞上老加盟商的保护范围。
   * 撞上了先记协商单、合同照签，但协商完之前这家店开不了业（开业那一站拦）。
   * 签约前已经查过、记在候选人名下的协商单，转到这份合同名下，不重复记。 */
  st.regionConflicts.forEach(function (x) {
    if (x.state === '待协商' && x.candidateId === c.id && !x.incomingPartnerId) {
      x.incomingPartnerId = p.id; x.incomingKey = 'partner:' + p.id;
    }
  });
  var regionConflicts = frCreateRegionConflicts({
    kind: '加盟', city: p.city, zone: p.zone, name: c.name + '的新店',
    candidateId: c.id, incomingPartnerId: p.id, incomingKey: 'partner:' + p.id,
  });
  try { if (GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function') GAME.mut.credit.record('合同', '特许经营签约', p.contractId, { amount: fee + dep, level: '良好', note: c.name + ' · ' + c.city + c.zone + ' · 如实披露' }); } catch (e) {}
  frFeed(c.name + '签下' + c.city + c.zone + '的加盟合同' + (brandOpt.brandId !== 'main' ? '，挂「' + brandOpt.brandName + '」的招牌' : ''), '加盟费 ' + frMoney(fee) + ' 已到账，保证金 ' + frMoney(dep) + ' 进专户' +
    (rep && rep.depositExtra ? '（含细查后加收的 ' + frMoney(rep.depositExtra) + '）' : '') +
    (rep && rep.feeDiscount ? '（细查结论优质，加盟费已优惠 ' + frMoney(rep.feeDiscount) + '）' : '') +
    (regionConflicts.length ? '。这家店的位置撞上了老加盟商的保护范围，开业前要先协商好' : ''));
  frBump(); frEmit('sign', { partner: p, regionConflicts: regionConflicts });
  return { ok: true, partner: p, regionConflicts: regionConflicts };
}

/* ================= 五站管线其余四站（§6） ================= */
function franchiseApproveSite(partnerId, scoreOverride) {
  var st = franchiseState();
  var p = frPartner(partnerId); if (!p) return { ok: false, reason: '合同不存在' };
  if (p.stage !== '选址审核') return { ok: false, reason: '还没到选址审核这一站，或已经过了' };
  var c = frCand(p.candId);
  var score = (typeof scoreOverride === 'number') ? Math.round(scoreOverride) : (c ? c.siteScore : 0);
  p.siteScore = score;
  if (score >= FR_PARAMS.sitePass) {
    p.stage = '装修验收'; p.fitoutEndDay = frDay() + FR_PARAMS.fitoutDays[p.tier];
    frBump(); return { ok: true, partner: p, score: score, verdict: '通过' };
  }
  if (score >= FR_PARAMS.siteCond) {
    p.stage = '装修验收'; p.fitoutEndDay = frDay() + FR_PARAMS.fitoutDays[p.tier]; p.siteNote = '有条件通过，限期补齐条件';
    frBump(); return { ok: true, partner: p, score: score, verdict: '有条件通过' };
  }
  p.siteAttempts++;
  if (p.siteAttempts >= 2) { p.state = '已解约'; p.stage = '已终止'; frFeed('一份加盟合同因选址两次没过审终止', '按合同约定处理退费'); }
  frBump();
  return { ok: false, partner: p, score: score, reason: score + ' 分没到 ' + FR_PARAMS.sitePass + ' 分的线' + (p.siteAttempts >= 2 ? '，两次不过，合同终止' : '，可以换一个点位再报一次') };
}
function franchiseAcceptFitout(partnerId, pass) {
  var p = frPartner(partnerId); if (!p) return { ok: false, reason: '合同不存在' };
  if (p.stage !== '装修验收') return { ok: false, reason: '还没到装修验收这一站' };
  if (pass === false) { p.fitoutFails++; frBump(); return { ok: false, partner: p, reason: p.fitoutFails >= 2 ? '二次验收仍不过，先暂停开业，整改后再报' : '验收没过，整改一次再报' }; }
  p.stage = '培训考核'; p.trainEndDay = frDay() + FR_PARAMS.trainDays;
  if (!frPlainObj(p.teamTrain)) p.teamTrain = { manager: null, chef: null }; // v3.14 店长与厨师分别考核
  frBump(); return { ok: true, partner: p };
}
function franchiseCompleteTraining(partnerId, pass) {
  var st = franchiseState();
  var p = frPartner(partnerId); if (!p) return { ok: false, reason: '合同不存在' };
  if (p.stage !== '培训考核') return { ok: false, reason: '还没到培训考核这一站' };
  if (pass === false) {
    p.trainFails++;
    if (p.trainFails >= 2) { // 两次不过：合同暂缓、加盟费退 80%（§5.3）
      var refund = Math.round(p.fee * 0.8);
      try { GAME.mut.money.spend(refund, '加盟培训考核未过退费'); } catch (e) {}
      frLedger(st, '退费', -refund, p.id, null, p.contractId);
      p.state = '已解约'; p.stage = '已终止';
      frBump(); return { ok: false, partner: p, reason: '两次考核没过，合同暂缓，加盟费退八成' };
    }
    frBump(); return { ok: false, partner: p, reason: '考核没过，还有一次机会' };
  }
  /* v3.14 已有不及格记录的，先补考过线再说开业，整体通过不能蒙混；
   * 没分开考过的旧路子整体通过时补齐双人成绩，照常准备开业。 */
  var failedRole = frTeamTrainFailedRole(p);
  if (failedRole) {
    return { ok: false, partner: p, reason: failedRole + '培训考核还没过线，先补练补考，两个人齐了才能开业' };
  }
  if (!frPlainObj(p.teamTrain)) p.teamTrain = { manager: null, chef: null };
  if (!p.teamTrain.manager) p.teamTrain.manager = { score: 75, pass: true, attempts: 1, day: frDay() };
  if (!p.teamTrain.chef) p.teamTrain.chef = { score: 75, pass: true, attempts: 1, day: frDay() };
  p.stage = '待开业';
  frBump(); return { ok: true, partner: p };
}
function frRepK() {
  var rep = frBrandRep();
  if (!rep) return 1;
  return Math.round(Math.max(0.85, Math.min(1.10, 0.85 + (rep.avg - 55) * (0.25 / 45))) * 1000) / 1000; // franchiseRepK（§7.1）
}
function frCoachActive(s, day) {
  if (!s || !s.coach || s.coach.state !== '进行中') return null;
  return (typeof day === 'number' ? day : frDay()) < s.coach.endDay ? s.coach : null;
}
function frHelpActive(s, day) {
  if (!s || !s.help || s.help.state !== '进行中') return null;
  return (typeof day === 'number' ? day : frDay()) < s.help.endDay ? s.help : null;
}
function frOpeningSupervisionActive(s, day) {
  if (!s || !s.openingSupervision || s.openingSupervision.state !== '进行中') return null;
  return (typeof day === 'number' ? day : frDay()) < s.openingSupervision.endDay ? s.openingSupervision : null;
}
function frEstRevFor(p, s) {
  var coach = frCoachActive(s);
  var help = frHelpActive(s);
  var openingSup = frOpeningSupervisionActive(s);
  /* 辅导、帮扶与开业督导同店时月报数加成共用一个封顶（单一出口，不叠加刷数） */
  var boostK = Math.min(FR_PARAMS.help.combinedRevCap, (coach ? coach.revK : 1) * (help ? help.revK : 1) * (openingSup ? openingSup.revK : 1));
  var satK = 1 + Math.max(-0.03, Math.min(0.04, (((typeof p.satisfaction === 'number' ? p.satisfaction : 60) - 60) * 0.001)));
  return Math.round(FR_PARAMS.baseRev[p.tier] * (p.abilityK || 1) * frRepK() * boostK * satK);
}
function franchiseOpenStore(partnerId) {
  var st = franchiseState();
  var p = frPartner(partnerId); if (!p) return { ok: false, reason: '合同不存在' };
  if (p.stage !== '待开业') return { ok: false, reason: '培训考核过了才能开业' };
  var failedRole0 = frTeamTrainFailedRole(p); // v3.14 店长/厨师有一人没过线，开不了业
  if (failedRole0) return { ok: false, reason: failedRole0 + '培训考核还没过线，先补练补考，两个人齐了才能开业' };
  /* v2.29 区域保护：开业前再查一遍（签约后老加盟商的保护范围可能变过），
   * 有没协商完的冲突，这家店先不能开业。 */
  var c0 = frCand(p.candId);
  frCreateRegionConflicts({
    kind: '加盟', city: p.city, zone: p.zone, name: (c0 ? c0.name : '加盟商') + '的新店',
    candidateId: p.candId, incomingPartnerId: p.id, incomingKey: 'partner:' + p.id,
  });
  var pendingRegion = st.regionConflicts.filter(function (x) { return x.state === '待协商' && x.incomingPartnerId === p.id; });
  if (pendingRegion.length) {
    return { ok: false, reason: '这家店的位置撞上了' + pendingRegion[0].existingName + '的保护范围（' + pendingRegion[0].scope + '），先在加盟事业里协商好——给补偿、缩小对方的保护范围，或者这家店就不开了——协商完才能开业', regionConflicts: pendingRegion };
  }
  st.seq++;
  var c = frCand(p.candId);
  var s = {
    id: 'FRS' + st.seq, partnerId: p.id, city: p.city, zone: p.zone,
    brandId: p.brandId || 'main', brandName: p.brandName || frBrandNameOf(p.brandId || 'main') || '行无疆',
    name: (p.brandName || '行无疆') + '·' + (p.zone || p.city) + '加盟店', openDay: frDay(), state: '营业中',
    estRev: 0, lastRev: 0, lastInspectDay: 0, inspectAvg: 0, inspectCount: 0,
    superviseUntil: frDay() + FR_PARAMS.superviseDays, rectifyDue: 0, disposition: '',
    partnerName: c ? c.name : '', tier: p.tier,
    arrears: 0, arrearsSinceDay: 0, suspendUntil: 0, suspendCount: 0, terminatedDay: 0,
    coach: null, coachHistory: [], help: null, helpHistory: [], lastHelpDay: 0,
    openingSupervision: null, warnLevel: 0, warnDay: 0, warnNote: '', // v3.14 开业督导与摘牌警告
    inspectHistory: [], rectifyTasks: [],
    rectifyOverdueCount: 0, lastFineDay: 0, rectifyEscalatedFor: 0,
  };
  s.estRev = frEstRevFor(p, s); s.lastRev = s.estRev;
  st.stores.push(s);
  p.storeId = s.id; p.stage = '已开业';
  frFeed(s.name + '开业了', '头三个月有督导驻店带着做');
  frBump(); frEmit('openStore', { store: s });
  return { ok: true, store: s };
}
/* ================= v3.14 开业督导驻店 =================
 * 新店开业头三个月（督导期）内可派一次督导驻店 14 天，公司出钱
 * 带着把开业头几周的出品、服务与台账立规矩。驻店期间月报数与
 * 巡店表现变好，与辅导/帮扶共用同一封顶；期满加盟商满意度涨
 * 一点。重复派、过期派、现金不够、大事门拦下都整笔拒绝零扣费。 */
function franchiseDispatchOpeningSupervision(storeId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var s = frStore(storeId); if (!s) return { ok: false, reason: '加盟店不存在' };
  if (s.state === '停业整顿') return { ok: false, reason: s.name + '停业整顿中，' + frFmtDate(s.suspendUntil) + '复业后再派督导' };
  if (s.state !== '营业中') return { ok: false, reason: s.name + '已经摘牌，不用再派督导了' };
  if (s.openingSupervision) {
    return { ok: false, reason: s.name + '已经派过开业督导了（' + frFmtDate(s.openingSupervision.startDay) + '进店、' + frFmtDate(s.openingSupervision.endDay) + '结束），不用重复花钱' };
  }
  if (frDay() > (s.superviseUntil || 0)) {
    return { ok: false, reason: s.name + '开业头三个月已经过了，开业督导这时候再派就晚了；日常带店可以派经营辅导' };
  }
  var cfg = FR_PARAMS.openingSupervision;
  var gate = _frFounderGate('invest', cfg.fee, opts, '派开业督导去' + s.name + '驻店');
  if (gate) return gate; // 大事门拦下：零副作用，没扣钱、没记督导单
  var paid = false;
  try { paid = GAME.mut.money.spend(cfg.fee, '加盟店开业督导驻店') !== false; } catch (e) { paid = false; }
  if (!paid) {
    try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
    return { ok: false, reason: '现金不够派开业督导（要 ' + frMoney(cfg.fee) + '），先不派，也没扣钱' };
  }
  s.openingSupervision = {
    startDay: frDay(), endDay: frDay() + cfg.days, days: cfg.days, fee: cfg.fee,
    revK: cfg.revK, inspectAdj: cfg.inspectAdj, state: '进行中',
  };
  frLedger(st, '开业督导驻店', -cfg.fee, s.partnerId, s.id, '督导驻店 ' + cfg.days + ' 天，到' + frFmtDate(s.openingSupervision.endDay));
  frFeed(s.name + '派了开业督导驻店', '督导在店里带 ' + cfg.days + ' 天，把出品、服务和台账的规矩立起来，到' + frFmtDate(s.openingSupervision.endDay) + '结束');
  frBump(); frEmit('openingSupervision', { storeId: s.id, endDay: s.openingSupervision.endDay, fee: cfg.fee });
  return {
    ok: true, store: s, fee: cfg.fee, endDay: s.openingSupervision.endDay,
    note: '开业督导进店了，驻店 ' + cfg.days + ' 天，到' + frFmtDate(s.openingSupervision.endDay) + '结束，这段时间有人盯着带开业',
  };
}
function frCompleteOpeningSupervisionIfDue(st, s, cursor) {
  if (!s.openingSupervision || s.openingSupervision.state !== '进行中') return false;
  if (cursor < s.openingSupervision.endDay) return false;
  s.openingSupervision.state = '已完成';
  var p = frPartner(s.partnerId);
  if (p) p.satisfaction = Math.min(100, (typeof p.satisfaction === 'number' ? p.satisfaction : 60) + 2);
  frFeed(s.name + '的开业督导驻店结束了', '规矩立起来了，加盟商心里也踏实些，接下来靠日常巡店盯着');
  frBump(); frEmit('openingSupervisionDone', { storeId: s.id });
  return true;
}

/* ================= v3.14 招募吸引力（因果单一出口） =================
 * 在营加盟店巡检均分越好看、摘牌警告越少，下一期招商来登记的
 * 人越多、底子越好；反之先观望。只从这里出一个封顶系数，
 * 招商人数与候选底子共用，不另开第二条因果。还没巡过店时为 1。 */
function franchiseRecruitAppeal() {
  var st = franchiseState();
  var inspected = st.stores.filter(function (s) {
    return s.state === '营业中' && (s.inspectCount || 0) > 0 && typeof s.inspectAvg === 'number' && isFinite(s.inspectAvg);
  });
  var warned = st.stores.filter(function (s) { return s.state === '营业中' && (s.warnLevel || 0) >= 2; }).length;
  if (!inspected.length) {
    return { factor: 1, avg: null, inspected: 0, warned: warned, note: '还没有巡过加盟店，想加盟的人先按寻常热度来登记' };
  }
  var avg = Math.round(inspected.reduce(function (n, s) { return n + s.inspectAvg; }, 0) / inspected.length);
  var cfg = FR_PARAMS.appeal;
  var factor = Math.max(cfg.min, Math.min(cfg.max,
    1 + (avg - cfg.neutralAvg) * cfg.perPoint - warned * cfg.warnPenalty));
  factor = Math.round(factor * 1000) / 1000;
  return {
    factor: factor, avg: avg, inspected: inspected.length, warned: warned,
    note: factor > 1.02 ? '在营加盟店巡检均分 ' + avg + ' 分，店开得像样，想跟着干的人更踊跃'
      : factor < 0.98 ? '在营加盟店巡检均分 ' + avg + ' 分' + (warned ? '，还有 ' + warned + ' 家店挂着摘牌警告' : '') + '，想加盟的人先观望'
      : '在营加盟店巡检均分 ' + avg + ' 分，想加盟的人按寻常热度来登记',
  };
}

/* ================= v3.14 加盟近况卡（只读汇总） ================= */
function franchiseNearCard() {
  var st = franchiseState();
  var day = frDay();
  var operating = st.stores.filter(function (s) { return s.state === '营业中'; });
  var training = st.partners.filter(function (p) { return p.stage === '培训考核'; });
  var rectify = operating.filter(function (s) { return frOpenRectifyTasks(s).length > 0; });
  var renewDue = st.partners.filter(function (p) {
    return p.stage === '已开业' && p.state !== '已解约' && p.contractEndDay &&
      p.contractEndDay - day <= FR_PARAMS.renewWindowDays &&
      day <= p.contractEndDay + FR_PARAMS.renewGraceDays;
  });
  var needSupervision = operating.filter(function (s) {
    return !s.openingSupervision && day <= (s.superviseUntil || 0);
  });
  return {
    operating: operating.length,
    operatingStores: operating.map(function (s) { return { id: s.id, name: s.name, warnLevel: s.warnLevel || 0, warnNote: s.warnNote || '' }; }),
    training: training.map(function (p) {
      var c = frCand(p.candId);
      return {
        partnerId: p.id, name: c ? c.name : '加盟商', city: p.city, zone: p.zone,
        manager: p.teamTrain && p.teamTrain.manager ? p.teamTrain.manager : null,
        chef: p.teamTrain && p.teamTrain.chef ? p.teamTrain.chef : null,
      };
    }),
    rectify: rectify.map(function (s) {
      return { storeId: s.id, name: s.name, openTasks: frOpenRectifyTasks(s).length, rectifyDue: s.rectifyDue || 0, warnLevel: s.warnLevel || 0 };
    }),
    renewDue: renewDue.map(function (p) {
      var c = frCand(p.candId);
      var s = p.storeId ? frStore(p.storeId) : null;
      return {
        partnerId: p.id, storeId: s ? s.id : null, name: s ? s.name : (c ? c.name + '的加盟店' : '加盟店'),
        contractEndDay: p.contractEndDay, arrears: s ? (s.arrears || 0) : 0, warnLevel: s ? (s.warnLevel || 0) : 0,
      };
    }),
    needSupervision: needSupervision.map(function (s) { return { storeId: s.id, name: s.name, superviseUntil: s.superviseUntil }; }),
    appeal: franchiseRecruitAppeal(),
  };
}

/* ================= 停业整顿 / 解约摘牌 / 欠款催收（v2.19 做实） =================
 * 定案规则：
 * · 停业整顿：营业中加盟店可下令停业 7 天，期间不月结、不分流直营生意，
 *   期满在日推进里自动复业；已停业/已摘牌的店不能重复下令。
 * · 欠款来源：① 罚款记欠款待缴（franchisePenalize）；② 整改逾期未改的店
 *   月结权利金+供货款记欠款（franchiseSettleMonth）。欠款登记只进台账索引
 *   （金额记 0、明细写 ref），不进现金；催收回款才走 money 总账。
 * · 解约摘牌：保证金先抵欠款、再扣摘牌处置费 ¥30,000，余款退还加盟商
 *   （现金不足时记应退未退、专户余额保留）；欠款超过保证金的余款留作追偿，
 *   解约后仍可催收。入参兼容加盟店 id 与合同（合伙人）id。 */
function frResolveStorePartner(id) {
  var s = id ? frStore(id) : null;
  var p = s ? frPartner(s.partnerId) : (id ? frPartner(id) : null);
  if (!s && p && p.storeId) s = frStore(p.storeId);
  return { store: s, partner: p };
}
function frAddArrears(st, s, amount, title) {
  amount = Math.round(amount || 0);
  if (!s || amount <= 0) return 0;
  if (!s.arrears) s.arrearsSinceDay = frDay();
  s.arrears = (s.arrears || 0) + amount;
  st.seq++;
  st.disputes.push({ id: 'FRD' + st.seq, day: frDay(), storeId: s.id, partnerId: s.partnerId, title: title, amount: amount, state: '催收中' });
  return s.arrears;
}
function frCloseDisputes(st, storeId) {
  st.disputes.forEach(function (x) { if (x.storeId === storeId && x.state === '催收中') x.state = '已结清'; });
}
function franchiseSuspendStore(storeId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var r = frResolveStorePartner(storeId);
  var s = r.store, p = r.partner;
  if (!s) return { ok: false, reason: '加盟店不存在' };
  if (s.state === '停业整顿') return { ok: false, reason: s.name + '已经在停业整顿了，' + frFmtDate(s.suspendUntil) + '复业' };
  if (s.state !== '营业中') return { ok: false, reason: s.name + '已经摘牌，不能再下停业整顿' };
  /* 停业天数钳在 90 天内（v2.85 疑似6）：界面不传天数，内部口
   * 传个天文数字也不能把帮扶/辅导顺延到天荒地老。 */
  var days = (typeof opts.days === 'number' && isFinite(opts.days) && opts.days > 0)
    ? Math.min(90, Math.round(opts.days)) : FR_PARAMS.suspendDays;
  s.state = '停业整顿';
  s.disposition = '停业整顿';
  s.suspendUntil = frDay() + days;
  if (frCoachActive(s)) s.coach.endDay += days; // 停业期间辅导顺延，不白花辅导费
  if (frHelpActive(s)) s.help.endDay += days; // 停业期间帮扶同样顺延，人手和券等复业再上
  s.suspendCount = (s.suspendCount || 0) + 1;
  if (p) p.state = '停业整顿';
  frFeed(s.name + '被下令停业整顿 ' + days + ' 天', '整顿期间不营业，' + frFmtDate(s.suspendUntil) + '复业');
  frBump(); frEmit('suspend', { storeId: s.id, until: s.suspendUntil });
  return { ok: true, store: s, suspendUntil: s.suspendUntil, days: days };
}
function franchiseTerminate(id, opts) {
  opts = opts || {};
  var st = franchiseState();
  var r = frResolveStorePartner(id);
  var s = r.store, p = r.partner;
  if (!p) return { ok: false, reason: '合同不存在' };
  if (p.state === '已解约' || p.stage === '已终止') return { ok: false, reason: '这份合同已经解除了' };
  var dep = (typeof st.deposits[p.id] === 'number') ? st.deposits[p.id] : 0;
  var arrears = s ? (s.arrears || 0) : 0;
  var offset = Math.min(dep, arrears);              // ① 保证金先抵欠款（现金已在专户，不另走账）
  var afterOffset = dep - offset;
  /* 合同到期自然退出不扣摘牌处置费；中途解约摘牌才扣（v2.29） */
  var cost = opts.naturalExpiry ? 0 : Math.min(afterOffset, FR_PARAMS.terminateCost); // ② 再扣摘牌处置费
  var refund = afterOffset - cost;                  // ③ 余款退还
  var arrearsLeft = arrears - offset;
  if (s) {
    s.arrears = arrearsLeft;
    if (!arrearsLeft) { s.arrearsSinceDay = 0; frCloseDisputes(st, s.id); }
    s.state = '已摘牌'; s.disposition = opts.naturalExpiry ? '合同到期' : '解约'; s.suspendUntil = 0; s.terminatedDay = frDay();
    if (s.coach && s.coach.state === '进行中') { s.coach.state = '已终止'; s.coachHistory.push(s.coach); }
    if (s.help && s.help.state === '进行中') { s.help.state = '已终止'; if (s.helpHistory.indexOf(s.help) < 0) s.helpHistory.push(s.help); }
    (s.rectifyTasks || []).forEach(function (t) { if (t.state === '待整改' || t.state === '已逾期') t.state = '已取消'; });
    s.rectifyDue = 0;
  }
  p.state = '已解约'; p.stage = '已终止'; p.terminatedDay = frDay();
  if (opts.naturalExpiry) p.contractState = '已到期退出';
  /* 门店退出后，牵扯这份合同的区域保护协商一并了结，不再拦人 */
  st.regionConflicts.forEach(function (x) {
    if (x.state === '待协商' && (x.incomingPartnerId === p.id || x.existingPartnerId === p.id)) {
      x.state = '门店已退出'; x.resolvedDay = frDay();
    }
  });
  if (offset > 0) frLedger(st, '保证金抵偿', 0, p.id, s ? s.id : null, '抵欠款' + frMoney(offset) + '·' + p.contractId);
  if (cost > 0) frLedger(st, '摘牌处置费', 0, p.id, s ? s.id : null, '从保证金扣' + frMoney(cost) + '·' + p.contractId);
  var refundPaid = 0, refundPending = 0;
  if (refund > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(refund, '加盟保证金退还') !== false; } catch (e) { paid = false; }
    if (paid) { refundPaid = refund; frLedger(st, '保证金退还', -refund, p.id, s ? s.id : null, p.contractId); }
    else { refundPending = refund; frLedger(st, '保证金应退', 0, p.id, s ? s.id : null, '应退未退' + frMoney(refund) + '·' + p.contractId); }
  }
  st.deposits[p.id] = refundPending; // 已抵偿/已扣/已退清零，应退未退保留专户余额
  if (arrearsLeft > 0) {
    try { if (GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function') GAME.mut.credit.record('合同', '加盟解约欠款追偿', p.contractId, { amount: arrearsLeft, level: '提示', note: (s ? s.name : p.city + p.zone) + '解约后仍欠' + frMoney(arrearsLeft) }); } catch (e) {}
  }
  frFeed((s ? s.name : p.city + p.zone + '的加盟合同') + (opts.naturalExpiry ? '合同到期，退出加盟' : '解约摘牌'), '保证金抵欠款 ' + frMoney(offset) + (cost ? '、扣摘牌处置费 ' + frMoney(cost) : '') + '、退还 ' + frMoney(refundPaid) + (refundPending ? '（现金不够，应退未退 ' + frMoney(refundPending) + ' 还在专户里）' : '') + (arrearsLeft > 0 ? '，还欠 ' + frMoney(arrearsLeft) + ' 继续追偿' : ''));
  frBump(); frEmit('terminate', { partnerId: p.id, storeId: s ? s.id : null, offset: offset, cost: cost, refund: refundPaid, arrearsLeft: arrearsLeft, naturalExpiry: !!opts.naturalExpiry });
  return { ok: true, partner: p, store: s, deposit: dep, offset: offset, cost: cost, refund: refundPaid, refundPending: refundPending, arrearsLeft: arrearsLeft };
}
function franchiseCollectArrears(id, opts) {
  opts = opts || {};
  var st = franchiseState();
  var r = frResolveStorePartner(id);
  var s = r.store, p = r.partner;
  if (!s) return { ok: false, reason: '加盟店不存在' };
  var owed = s.arrears || 0;
  if (owed <= 0) return { ok: false, reason: s.name + '没有欠款，不用催' };
  var amount = (typeof opts.amount === 'number' && opts.amount > 0) ? Math.min(owed, Math.round(opts.amount)) : owed;
  try { GAME.mut.money.earn(amount, '加盟欠款催收回款'); } catch (e) {}
  frLedger(st, '欠款催收', amount, s.partnerId, s.id, '催回欠款' + frMoney(amount));
  s.arrears = owed - amount;
  if (!s.arrears) { s.arrearsSinceDay = 0; frCloseDisputes(st, s.id); }
  frFeed(s.name + '的欠款催回 ' + frMoney(amount), s.arrears > 0 ? '还欠 ' + frMoney(s.arrears) : '欠款已经结清');
  frBump(); frEmit('collectArrears', { storeId: s.id, amount: amount, arrearsLeft: s.arrears });
  return { ok: true, store: s, partner: p, amount: amount, arrearsLeft: s.arrears };
}

/* ================= 月结（§7.2）：权利金 + 供货款，逐笔走总账 ================= */
function franchiseSettleMonth(monthKey) {
  var st = franchiseState();
  if (!st.enabled) return { ok: false, reason: '加盟还没有开放', total: 0 };
  monthKey = monthKey || frMonthKey(frDay());
  if (st.settlements[monthKey]) return { ok: true, already: true, total: st.settlements[monthKey].total, rows: st.settlements[monthKey].rows };
  var rows = [], total = 0;
  st.stores.forEach(function (s) {
    if (s.state !== '营业中') return;
    var p = frPartner(s.partnerId); if (!p) return;
    s.estRev = frEstRevFor(p, s); s.lastRev = s.estRev; // 辅导期内月报数带辅导的加成（v2.29）
    var royalty = Math.round(s.estRev * FR_PARAMS.royalty[s.tier]);
    var supply = Math.round(s.estRev * FR_PARAMS.supplyRatio);
    /* 整改逾期未改的店本月先记欠款、不进现金，催收后才回款（v2.19；
     * v2.29 整改任务逐项逾期同样算数，哪怕总分曾经合格） */
    var rectifyOverdue = (s.rectifyDue > 0 && s.rectifyDue < frDay() && (s.disposition === '整改' || s.disposition === '罚款整改'))
      || (s.rectifyTasks || []).some(function (t) { return t.state === '已逾期'; });
    if (rectifyOverdue) {
      var owed = royalty + supply;
      frAddArrears(st, s, owed, s.name + '月结欠缴');
      frLedger(st, '月结欠缴', 0, p.id, s.id, '月结' + monthKey + '权利金' + frMoney(royalty) + '+供货款' + frMoney(supply) + '未缴，整改逾期记欠款');
      rows.push({ storeId: s.id, rev: s.estRev, royalty: royalty, supply: supply, paid: 0, arrears: owed });
      return;
    }
    /* 深调结论挂钩回款：谨慎/高风险的店有些月份会拖欠一部分（种子按店+月份定格，
     * 快进与逐日推进结果一致）；拖欠部分记欠款待催收，实收部分照常进总账。 */
    var lateChance = FR_PARAMS.deepLateChance[p.deepVerdict] || 0;
    var late = 0;
    if (lateChance > 0 && frRand('late|' + s.id + '|' + monthKey)() < lateChance) {
      late = Math.round((royalty + supply) * (FR_PARAMS.deepLateRatio[p.deepVerdict] || 0));
    }
    var paidRoyalty = royalty - Math.round(late * royalty / Math.max(1, royalty + supply));
    var paidSupply = supply - (late - (royalty - paidRoyalty));
    try { GAME.mut.money.earn(paidRoyalty, '特许权使用费收入'); } catch (e) {}
    frLedger(st, '权利金', paidRoyalty, p.id, s.id, '月结' + monthKey);
    try { GAME.mut.money.earn(paidSupply, '供货收入'); } catch (e) {}
    frLedger(st, '供货款', paidSupply, p.id, s.id, '月结' + monthKey + '·聚合口径估算（批次汇总随后）');
    if (late > 0) {
      frAddArrears(st, s, late, s.name + '月结拖欠');
      frLedger(st, '月结欠缴', 0, p.id, s.id, '月结' + monthKey + '拖欠' + frMoney(late) + '记欠款待催收');
      frFeed(s.name + '这个月的钱没缴齐，拖欠 ' + frMoney(late), '当初细查就提示过这个风险，催收要跟紧');
    }
    var agentShare = 0;
    if (p.agentId) {
      var agS = frAgent(p.agentId);
      if (agS && agS.state === '合作中' && paidRoyalty > 0) {
        agentShare = Math.round(paidRoyalty * agS.shareRate);
        var agPaid = false;
        try { agPaid = GAME.mut.money.spend(agentShare, '区域代理权利金分成') !== false; } catch (e) { agPaid = false; }
        if (agPaid) { agS.earnedShare = (agS.earnedShare || 0) + agentShare; frLedger(st, '区域代理分成', -agentShare, p.id, s.id, agS.name + '·月结' + monthKey + '权利金分成'); }
        else { agS.shareOwed = (agS.shareOwed || 0) + agentShare; agentShare = 0; }
      }
    }
    rows.push({ storeId: s.id, rev: s.estRev, royalty: royalty, supply: supply, paid: paidRoyalty + paidSupply, arrears: late, agentShare: agentShare });
    total += paidRoyalty + paidSupply;
  });
  st.settlements[monthKey] = { day: frDay(), total: total, rows: rows };
  if (rows.length) frFeed('加盟店本月结清：权利金与供货款共 ' + frMoney(total), '按加盟店月报数结算');
  frBump(); frEmit('settle', { monthKey: monthKey, total: total });
  return { ok: true, total: total, rows: rows };
}

/* ================= 巡店评分与处置（§9；v2.29 五维细化） ================= */
/* v2.29 巡店五维细化：食品安全/出品标准/服务/卫生/台账记录逐维打分，
 * 低于 70 分线的一维立一项整改任务（限期 rectifyDays 天），改好了在下一次
 * 巡店/复检时销项；同一维已有没改完的任务不重复立。每次巡店留历史。
 * 入参：opts.dims 逐维百分制、opts.score 总分（旧口径）、都不给按店况抽分
 * （深调结论与辅导状态都会影响抽分）。同一轮整改复检没过不重复罚款。 */
function frOpenRectifyTasks(s) {
  return (s.rectifyTasks || []).filter(function (t) { return t.state === '待整改' || t.state === '已逾期'; });
}
function frSyncRectifyTasks(st, s, dimensions) {
  var day = frDay();
  dimensions.forEach(function (d) {
    var open = null;
    s.rectifyTasks.forEach(function (t) { if (t.dim === d.key && (t.state === '待整改' || t.state === '已逾期')) open = t; });
    if (d.pct < FR_PARAMS.rectifyTaskPassPct) {
      if (!open) {
        st.seq++;
        s.rectifyTasks.push({
          id: 'FRT' + st.seq, dim: d.key, label: d.label,
          title: FR_INSPECT_DIMS.filter(function (x) { return x.key === d.key; })[0].task,
          dueDay: day + FR_PARAMS.rectifyDays, state: '待整改', doneDay: 0, overdueDay: 0, penaltyCharged: false,
        });
      }
    } else if (open) {
      open.state = '已完成'; open.doneDay = day;
    }
  });
  var openTasks = frOpenRectifyTasks(s);
  s.rectifyDue = openTasks.length ? Math.min.apply(null, openTasks.map(function (t) { return t.dueDay; })) : 0;
  return openTasks;
}
function franchiseInspect(storeId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var s = frStore(storeId); if (!s) return { ok: false, reason: '加盟店不存在' };
  if (s.state === '停业整顿') return { ok: false, reason: s.name + '停业整顿中，' + frFmtDate(s.suspendUntil) + '复业后再巡' };
  if (s.state !== '营业中') return { ok: false, reason: s.name + '已经摘牌，不用再巡了' };
  var hadOpenTasks = frOpenRectifyTasks(s).length > 0;
  var parts = {}, dimensions = [], score;
  if (opts.dims && typeof opts.dims === 'object') {
    score = 0;
    FR_INSPECT_DIMS.forEach(function (d) {
      var pct = Math.max(0, Math.min(100, Math.round(typeof opts.dims[d.key] === 'number' ? opts.dims[d.key] : 70)));
      var pts = Math.round(d.max * pct / 100);
      parts[d.key] = pts; score += pts;
      dimensions.push({ key: d.key, label: d.label, score: pts, max: d.max, pct: pct });
    });
  } else {
    if (typeof opts.score === 'number') score = Math.max(0, Math.min(100, Math.round(opts.score)));
    else {
      var rnd = frRand('insp|' + frDay() + '|' + storeId); score = Math.round(52 + rnd() * 46);
      var ip = frPartner(s.partnerId); /* 深调结论挂钩日常守规矩程度：高风险的店巡店更容易查出问题 */
      if (ip && FR_PARAMS.deepInspectAdj[ip.deepVerdict]) score += FR_PARAMS.deepInspectAdj[ip.deepVerdict];
      var coach = frCoachActive(s); /* 辅导期内有人盯着带，巡店表现真实变好（v2.29） */
      var help = frHelpActive(s); /* 帮扶期店里人手足、客人多，巡店也看得出来（v2.83） */
      var openingSup = frOpeningSupervisionActive(s); /* 开业督导驻店期间规矩有人盯（v3.14） */
      /* 三样同店时巡店加分共用一个封顶，不叠加刷分 */
      score += Math.min(FR_PARAMS.help.combinedInspectCap, (coach ? coach.inspectAdj : 0) + (help ? help.inspectAdj : 0) + (openingSup ? openingSup.inspectAdj : 0));
      score = Math.max(0, Math.min(100, score));
    }
    var assigned = 0;
    FR_INSPECT_DIMS.forEach(function (d, i) {
      var pts = (i === FR_INSPECT_DIMS.length - 1) ? Math.max(0, score - assigned) : Math.round(d.max * score / 100);
      assigned += pts; parts[d.key] = pts;
      dimensions.push({ key: d.key, label: d.label, score: pts, max: d.max, pct: d.max ? Math.round(pts / d.max * 100) : 0 });
    });
  }
  /* 同一天重复巡店照常看整改，但均分只记当天第一趟，免得反复巡刷分 */
  var repeatSameDay = s.lastInspectDay === frDay() && (s.inspectCount || 0) > 0;
  s.lastInspectDay = frDay();
  if (!repeatSameDay) {
    s.inspectAvg = s.inspectCount ? Math.round(((s.inspectAvg * s.inspectCount) + score) / (s.inspectCount + 1)) : score;
    s.inspectCount++;
  }
  var openTasks = frSyncRectifyTasks(st, s, dimensions);
  var disp = '', fine = 0;
  if (score >= 70) disp = score >= 85 ? '优秀' : '合格';
  else if (score >= 60) disp = '整改';
  else if (score >= 50) {
    disp = '罚款整改';
    /* 同一轮整改复检没过不再罚，同一天重复巡也不重复罚（新一天查出问题照常罚） */
    if (!(opts.reinspect && hadOpenTasks) && s.lastFineDay !== frDay()) {
      fine = FR_PARAMS.fineRectify;
      try { GAME.mut.money.earn(fine, '加盟店巡店罚款'); } catch (e) {}
      frLedger(st, '罚款', fine, s.partnerId, s.id, '巡店' + score + '分');
      s.lastFineDay = frDay();
    }
  } else disp = '整改'; // <50 先按整改从严，要停业整顿由老板在加盟中心下令
  if (!openTasks.length) s.rectifyDue = 0;
  s.disposition = disp;
  /* v3.14 摘牌警告阶梯：巡店低分逐级升（同一天只升一级，不刷级），
   * 高分逐级解除；2 级起是正式摘牌警告，警告没解除不能续约，
   * 招商吸引力也跟着受影响。 */
  var warnChanged = '';
  if (s.warnDay !== frDay()) {
    if (score < FR_PARAMS.warn.lowScore && (s.warnLevel || 0) < FR_PARAMS.warn.maxLevel) {
      s.warnLevel = (s.warnLevel || 0) + 1; s.warnDay = frDay(); warnChanged = 'up';
    } else if (score >= FR_PARAMS.warn.clearScore && (s.warnLevel || 0) > 0) {
      s.warnLevel = s.warnLevel - 1; s.warnDay = frDay(); warnChanged = 'down';
    }
  }
  s.warnNote = s.warnLevel >= 3 ? '摘牌警告已到顶，再查出问题就该谈解约摘牌了'
    : s.warnLevel === 2 ? '已发摘牌警告，改不好、警告不解除，合同到期也续不了'
    : s.warnLevel === 1 ? '已提醒整改，再查出问题要发摘牌警告' : '';
  if (warnChanged === 'up') {
    frFeed(s.name + '巡店 ' + score + ' 分，' + (s.warnLevel >= 2 ? '收到摘牌警告' : '被提醒整改'), s.warnNote);
  } else if (warnChanged === 'down') {
    frFeed(s.name + '巡店 ' + score + ' 分，警告降了一级', s.warnNote || '警告已经解除，店里规矩回来了');
  }
  var p = frPartner(s.partnerId);
  if (p) {
    if (openTasks.length || disp === '整改' || disp === '罚款整改') p.state = '整改中';
    else if (p.state === '整改中') p.state = '履约中';
  }
  var entry = {
    day: frDay(), score: score, parts: Object.assign({}, parts), dimensions: dimensions,
    disposition: disp, fine: fine, reinspect: !!opts.reinspect,
    openTaskCount: openTasks.length, rectifyDue: s.rectifyDue,
  };
  s.inspectHistory.push(entry);
  if (s.inspectHistory.length > FR_PARAMS.inspectHistoryCap) s.inspectHistory.splice(0, s.inspectHistory.length - FR_PARAMS.inspectHistoryCap); /* v2.81 超长一次截断 */
  frBump(); frEmit('inspect', { storeId: storeId, score: score, disposition: disp, fine: fine, reinspect: !!opts.reinspect, warnLevel: s.warnLevel || 0 });
  return { ok: true, store: s, score: score, parts: parts, dimensions: dimensions, disposition: disp, fine: fine, tasks: openTasks, history: entry, warnLevel: s.warnLevel || 0, warnNote: s.warnNote || '' };
}
function franchisePenalize(storeId, amount, reason) {
  var st = franchiseState();
  var s = frStore(storeId); if (!s) return { ok: false, reason: '加盟店不存在' };
  if (s.state === '停业整顿') return { ok: false, reason: s.name + '停业整顿中，先整顿完再说罚款' };
  if (s.state !== '营业中') return { ok: false, reason: s.name + '已经摘牌，罚不了了' };
  amount = Math.round(amount || 0); if (amount <= 0) return { ok: false, reason: '罚款金额不对' };
  /* v2.19：罚款先记欠款待缴，催收回款时才进现金（巡店当场罚款口径不变） */
  frAddArrears(st, s, amount, s.name + '罚款待缴');
  frLedger(st, '罚款欠缴', 0, s.partnerId, s.id, (reason || '违规处置') + '·罚款' + frMoney(amount) + '记欠款待缴');
  frFeed(s.name + '被罚款 ' + frMoney(amount), '先记欠款，催收后到账');
  frBump(); frEmit('penalize', { storeId: s.id, amount: amount, arrears: s.arrears });
  return { ok: true, amount: amount, arrears: s.arrears, store: s };
}

/* ================= v2.29 深水区：经营辅导 / 复检 / 续约 / 区域保护 =================
 * 钱的口径与既有管线一致：辅导费、区域协商补偿是公司支出走 spend，
 * 续约费与保证金补足是加盟商缴的钱走 earn（保证金补足进专户、不算收入），
 * 整改逾期罚金先记欠款、催收才回款。每笔都留台账索引，重复点不重复收费。 */

/* ---- 经营辅导：三档可选，公司出钱派人带店 ---- */
function frCoachTierOf(tier) {
  if (FR_PARAMS.coach[tier]) return tier;
  var keys = Object.keys(FR_PARAMS.coach);
  for (var i = 0; i < keys.length; i++) if (FR_PARAMS.coach[keys[i]].label === tier) return keys[i];
  return null;
}
function franchiseCoachStore(storeId, tier) {
  var st = franchiseState();
  var r = frResolveStorePartner(storeId);
  var s = r.store, p = r.partner;
  if (!s) return { ok: false, reason: '加盟店不存在' };
  var key = frCoachTierOf(tier || 'resident');
  if (!key) return { ok: false, reason: '辅导只有三档：远程辅导、驻店辅导、专项整改辅导' };
  if (s.state === '停业整顿') return { ok: false, reason: s.name + '停业整顿中，' + frFmtDate(s.suspendUntil) + '复业后再派辅导' };
  if (s.state !== '营业中') return { ok: false, reason: s.name + '已经摘牌，不用再辅导了' };
  var active = frCoachActive(s);
  if (active) return { ok: false, reason: s.name + '正在做' + active.label + '，到' + frFmtDate(active.endDay) + '才结束，结束后再安排下一轮，不重复收费' };
  var cfg = FR_PARAMS.coach[key];
  var paid = false;
  try { paid = GAME.mut.money.spend(cfg.fee, '加盟店经营辅导') !== false; } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: '现金不够付' + cfg.label + '的 ' + frMoney(cfg.fee) + '，先不派人，也没扣钱' };
  frLedger(st, '经营辅导费', -cfg.fee, s.partnerId, s.id, cfg.label + ' ' + cfg.days + ' 天');
  if (s.coach && s.coach.state !== '进行中' && s.coachHistory.indexOf(s.coach) < 0) s.coachHistory.push(s.coach);
  s.coach = {
    tier: key, label: cfg.label, fee: cfg.fee, days: cfg.days,
    startDay: frDay(), endDay: frDay() + cfg.days,
    revK: cfg.revK, inspectAdj: cfg.inspectAdj, abilityBonus: cfg.abilityBonus, state: '进行中',
  };
  if (p) { s.estRev = frEstRevFor(p, s); s.lastRev = s.estRev; }
  frFeed('给' + s.name + '安排了' + cfg.label, '辅导 ' + cfg.days + ' 天，到' + frFmtDate(s.coach.endDay) + '结束；这段时间店里的生意和巡店表现都会有人盯着带');
  frBump(); frEmit('coach', { storeId: s.id, tier: key, endDay: s.coach.endDay, fee: cfg.fee });
  return { ok: true, store: s, coach: s.coach, fee: cfg.fee, endDay: s.coach.endDay };
}
/* 辅导到期结算（日推进里逐日跑）：本事留一点下来，月报数回到正常口径。 */
function frCompleteCoachIfDue(st, s, cursor) {
  if (!s.coach || s.coach.state !== '进行中' || cursor < s.coach.endDay) return false;
  s.coach.state = '已完成';
  s.coachHistory.push(s.coach);
  var p = frPartner(s.partnerId);
  if (p && typeof p.abilityK === 'number') {
    p.abilityK = Math.round(Math.min(1.25, p.abilityK + (s.coach.abilityBonus || 0)) * 100) / 100;
    if (s.state === '营业中') { s.estRev = frEstRevFor(p, s); s.lastRev = s.estRev; }
  }
  frFeed(s.name + '的' + s.coach.label + '结束了', '带店的人撤了，店长自己上手，学到的东西留在了店里');
  frEmit('coachDone', { storeId: s.id, tier: s.coach.tier });
  return true;
}

/* ---- v2.83 临时帮扶：派临时人手+周边发券，救急带客 ----
 * 与经营辅导分工：辅导教本事（期满本事留一点），帮扶涨人气与
 * 加盟商信心（期满满意度/续约意愿涨一点，不涨本事）。两样同店
 * 时月报数与巡店加分共用封顶（见 frEstRevFor / franchiseInspect），
 * 单一出口防叠加。预检只读、不动钱；执行先过预检再整笔扣费，
 * 现金不够整笔拒绝、零副作用；每家店 75 天一回、全公司同时
 * 至多 2 家防刷。 */
function franchiseHelpPlan(storeId) {
  var st = franchiseState();
  var r = frResolveStorePartner(storeId);
  var s = r.store, p = r.partner;
  var cfg = FR_PARAMS.help;
  var day = frDay();
  var activeCount = st.stores.filter(function (x) { return !!frHelpActive(x, day); }).length;
  var base = {
    fee: cfg.fee, days: cfg.days, endDay: day + cfg.days,
    satGain: cfg.satGain, renewGain: cfg.renewGain,
    cooldownDays: cfg.cooldownDays, cooldownLeft: 0,
    activeCount: activeCount, maxActive: cfg.maxActive,
    storeId: s ? s.id : null, storeName: s ? s.name : '',
  };
  if (!s) return Object.assign(base, { ok: false, reason: '加盟店不存在' });
  if (s.state === '停业整顿') return Object.assign(base, { ok: false, reason: s.name + '停业整顿中，' + frFmtDate(s.suspendUntil) + '复业后再派帮扶' });
  if (s.state !== '营业中') return Object.assign(base, { ok: false, reason: s.name + '已经摘牌，不用再帮扶了' });
  var active = frHelpActive(s, day);
  if (active) return Object.assign(base, { ok: false, endDay: active.endDay, reason: s.name + '正在临时帮扶中，到' + frFmtDate(active.endDay) + '才结束，结束后再说，不重复收费' });
  if (s.lastHelpDay && day - s.lastHelpDay < cfg.cooldownDays) {
    base.cooldownLeft = cfg.cooldownDays - (day - s.lastHelpDay);
    return Object.assign(base, { ok: false, reason: s.name + '上一回帮扶还没隔够日子，还要等 ' + base.cooldownLeft + ' 天（' + frFmtDate(s.lastHelpDay + cfg.cooldownDays) + '起）才能再派，不能靠帮扶把生意一直撑着' });
  }
  if (activeCount >= cfg.maxActive) return Object.assign(base, { ok: false, reason: '眼下已有 ' + activeCount + ' 家加盟店在帮扶中，公司同时至多帮扶 ' + cfg.maxActive + ' 家，等一家结束再派这家' });
  var cash = frCash();
  if (typeof cash === 'number' && cash < cfg.fee) {
    return Object.assign(base, { ok: false, reason: '现金不够付临时帮扶的 ' + frMoney(cfg.fee) + '（手头 ' + frMoney(cash) + '），先不派人，也没扣钱' });
  }
  var revBefore = p ? frEstRevFor(p, s) : (s.estRev || 0);
  var revDuring = revBefore;
  if (p) {
    var probe = Object.assign({}, s, { help: { state: '进行中', endDay: day + cfg.days, revK: cfg.revK, inspectAdj: cfg.inspectAdj } });
    revDuring = frEstRevFor(p, probe);
  }
  return Object.assign(base, {
    ok: true, revBefore: revBefore, revDuring: revDuring,
    inspectAdj: cfg.inspectAdj,
    note: '花 ' + frMoney(cfg.fee) + ' 给' + s.name + '派临时人手、周边发券带客 ' + cfg.days + ' 天（到' + frFmtDate(day + cfg.days) + '结束）：这段时间加盟店月报数预计从 ' + frMoney(revBefore) + ' 涨到约 ' + frMoney(revDuring) + '，巡店表现也会好一些；帮扶结束加盟商满意度涨 ' + cfg.satGain + ' 分、续约意愿涨 ' + cfg.renewGain + ' 分（最高 100 分），月报数回到平常。同一家店 ' + cfg.cooldownDays + ' 天才能帮扶一回，公司同时至多帮扶 ' + cfg.maxActive + ' 家。',
  });
}
function franchiseHelpStore(storeId) {
  var st = franchiseState();
  var r = frResolveStorePartner(storeId);
  var s = r.store, p = r.partner;
  /* 到期没结算的上一回先结算（满意度只涨一次），再谈新的一回 */
  if (s) frCompleteHelpIfDue(st, s, frDay());
  var plan = franchiseHelpPlan(storeId);
  if (!plan.ok) return plan;
  var cfg = FR_PARAMS.help;
  var paid = false;
  try { paid = GAME.mut.money.spend(cfg.fee, '加盟店临时帮扶') !== false; } catch (e) { paid = false; }
  if (!paid) return Object.assign(plan, { ok: false, reason: '现金不够付临时帮扶的 ' + frMoney(cfg.fee) + '，先不派人，也没扣钱' });
  frLedger(st, '临时帮扶费', -cfg.fee, s.partnerId, s.id, cfg.label + ' ' + cfg.days + ' 天');
  if (s.help && s.help.state !== '进行中' && s.helpHistory.indexOf(s.help) < 0) s.helpHistory.push(s.help);
  if (s.helpHistory.length > cfg.historyCap) s.helpHistory.splice(0, s.helpHistory.length - cfg.historyCap);
  s.help = {
    label: cfg.label, fee: cfg.fee, days: cfg.days,
    startDay: frDay(), endDay: frDay() + cfg.days,
    revK: cfg.revK, inspectAdj: cfg.inspectAdj,
    satGain: cfg.satGain, renewGain: cfg.renewGain, state: '进行中',
  };
  s.lastHelpDay = frDay();
  if (p) { s.estRev = frEstRevFor(p, s); s.lastRev = s.estRev; }
  frFeed('给' + s.name + '派了临时帮扶', '临时人手进店、周边发券带客 ' + cfg.days + ' 天，到' + frFmtDate(s.help.endDay) + '结束；这段时间店里客人会多一些，巡店也看得出来');
  frBump(); frEmit('help', { storeId: s.id, endDay: s.help.endDay, fee: cfg.fee });
  return Object.assign(plan, { ok: true, store: s, help: s.help, revDuring: s.estRev, note: plan.note });
}
/* 帮扶到期结算（日推进里逐日跑）：人手撤了、券发完了，月报数
 * 回落；加盟商记着公司的好，满意度与续约意愿各涨一点（封顶
 * 100，实际涨了多少留痕），只结算一次。 */
function frCompleteHelpIfDue(st, s, cursor) {
  if (!s.help || s.help.state !== '进行中' || cursor < s.help.endDay) return false;
  s.help.state = '已完成';
  s.help.doneDay = cursor;
  if (s.helpHistory.indexOf(s.help) < 0) s.helpHistory.push(s.help);
  if (s.helpHistory.length > FR_PARAMS.help.historyCap) s.helpHistory.splice(0, s.helpHistory.length - FR_PARAMS.help.historyCap);
  var p = frPartner(s.partnerId);
  var satApplied = 0, renewApplied = 0;
  if (p) {
    var sat0 = typeof p.satisfaction === 'number' ? p.satisfaction : 60;
    var renew0 = typeof p.renewIntent === 'number' ? p.renewIntent : 50;
    p.satisfaction = Math.min(100, sat0 + (s.help.satGain || FR_PARAMS.help.satGain));
    p.renewIntent = Math.min(100, renew0 + (s.help.renewGain || FR_PARAMS.help.renewGain));
    satApplied = p.satisfaction - sat0;
    renewApplied = p.renewIntent - renew0;
    if (s.state === '营业中') { s.estRev = frEstRevFor(p, s); s.lastRev = s.estRev; }
  }
  s.help.satGainApplied = satApplied;
  s.help.renewGainApplied = renewApplied;
  frFeed(s.name + '的临时帮扶结束了', '临时人手撤了、券也发完了，店里回到平常；加盟商记着这一回，往后更愿意跟着公司干');
  frEmit('helpDone', { storeId: s.id, satGain: satApplied, renewGain: renewApplied });
  return true;
}

/* ---- 复检：整改任务逐项销项 ---- */
function franchiseReinspect(storeId, opts) {
  opts = opts || {};
  var s = frStore(storeId) || frResolveStorePartner(storeId).store;
  if (!s) return { ok: false, reason: '加盟店不存在' };
  if (s.state === '停业整顿') return { ok: false, reason: s.name + '停业整顿中，' + frFmtDate(s.suspendUntil) + '复业后再复检' };
  if (s.state !== '营业中') return { ok: false, reason: s.name + '已经摘牌，不用复检了' };
  if (!frOpenRectifyTasks(s).length && s.disposition !== '整改' && s.disposition !== '罚款整改') {
    return { ok: false, reason: s.name + '眼下没有等着复检的整改，不用白跑一趟' };
  }
  var r = franchiseInspect(s.id, Object.assign({}, opts, { reinspect: true }));
  if (!r.ok) return r;
  r.passed = r.score >= 70 && !frOpenRectifyTasks(s).length;
  r.openTasks = frOpenRectifyTasks(s);
  if (r.passed) {
    s.rectifyDue = 0;
    var p = frPartner(s.partnerId);
    if (p && p.state === '整改中') p.state = '履约中';
    frFeed(s.name + '复检通过，整改销项', '巡店 ' + r.score + ' 分，之前指出的问题都改到位了');
  } else {
    frFeed(s.name + '复检还没过', '巡店 ' + r.score + ' 分，还有 ' + r.openTasks.length + ' 项整改没改到位，限期到' + frFmtDate(s.rectifyDue));
  }
  frBump(); frEmit('reinspect', { storeId: s.id, score: r.score, passed: r.passed });
  return r;
}
function franchiseInspectHistory(storeId) {
  var s = frStore(storeId) || frResolveStorePartner(storeId).store;
  if (!s) return [];
  return (s.inspectHistory || []).slice();
}

/* ---- 整改逾期后果（日推进里逐日跑）：
 * 到期没改完的任务逐项记逾期，罚金记欠款待缴（同一轮封顶、只收一次）；
 * 逾期再拖满 rectifyEscalateDays 天，下令停业整顿。月结欠缴口径见 settleMonth。 ---- */
function frRectifyDayTick(st, s, cursor) {
  if (s.state !== '营业中') return;
  var newly = [];
  (s.rectifyTasks || []).forEach(function (t) {
    if (t.state === '待整改' && cursor > t.dueDay) {
      t.state = '已逾期'; t.overdueDay = cursor; newly.push(t);
    }
  });
  if (newly.length) {
    var fine = Math.min(FR_PARAMS.rectifyOverdueFineCap, newly.length * FR_PARAMS.rectifyOverdueFinePerTask);
    newly.forEach(function (t) { t.penaltyCharged = true; });
    s.rectifyOverdueCount = (s.rectifyOverdueCount || 0) + newly.length;
    frAddArrears(st, s, fine, s.name + '整改逾期罚金');
    frLedger(st, '整改逾期罚金欠缴', 0, s.partnerId, s.id, newly.length + ' 项整改逾期，罚金' + frMoney(fine) + '记欠款待缴');
    var p = frPartner(s.partnerId); if (p) p.state = '整改中';
    frFeed(s.name + '有 ' + newly.length + ' 项整改逾期没改完', '罚金 ' + frMoney(fine) + ' 先记欠款；再拖 ' + FR_PARAMS.rectifyEscalateDays + ' 天还不改，就要停业整顿了');
    frEmit('rectifyOverdue', { storeId: s.id, tasks: newly.length, fine: fine });
  }
  var overdue = (s.rectifyTasks || []).filter(function (t) { return t.state === '已逾期'; });
  if (overdue.length) {
    var earliestDue = Math.min.apply(null, overdue.map(function (t) { return t.dueDay; }));
    if (cursor >= earliestDue + FR_PARAMS.rectifyEscalateDays && s.rectifyEscalatedFor !== earliestDue) {
      s.rectifyEscalatedFor = earliestDue;
      franchiseSuspendStore(s.id, {});
      frFeed(s.name + '整改逾期太久，被下令停业整顿', '整顿期间把没改完的 ' + overdue.length + ' 项整改改完，复业后马上复检');
    }
  }
}

/* ---- 合同续约：到期前窗口内谈，续约费+保证金补足 ---- */
function franchiseContractStatus(id) {
  var r = frResolveStorePartner(id);
  var p = r.partner;
  if (!p) return null;
  var day = frDay();
  var opened = p.stage === '已开业';
  return {
    partnerId: p.id, storeId: r.store ? r.store.id : null, contractId: p.contractId,
    signedDay: p.signedDay, contractEndDay: p.contractEndDay, termYears: p.termYears,
    daysLeft: p.contractEndDay - day, renewCount: p.renewCount || 0,
    opened: opened, stage: p.stage,
    inRenewWindow: opened && day >= p.contractEndDay - FR_PARAMS.renewWindowDays && day <= p.contractEndDay + FR_PARAMS.renewGraceDays,
    inGrace: day > p.contractEndDay && day <= p.contractEndDay + FR_PARAMS.renewGraceDays,
    /* 未开业合同宽限过了就自动了结，这天是了结日（宽限最后一天的次日） */
    unopenedSettleDay: opened ? null : p.contractEndDay + FR_PARAMS.renewGraceDays + 1,
    expirySettlement: p.expirySettlement || null,
    contractState: p.contractState || '', protectionScope: p.protectionScope,
  };
}
function franchiseRenewContract(id, opts) {
  opts = opts || {};
  var st = franchiseState();
  var r = frResolveStorePartner(id);
  var s = r.store, p = r.partner;
  if (!p) return { ok: false, reason: '合同不存在' };
  if (p.state === '已解约' || p.stage === '已终止') return { ok: false, reason: '这份合同已经解除了，续不了' };
  if (p.stage !== '已开业') return { ok: false, reason: '这份合同还没开业，续不了约；合同到' + frFmtDate(p.contractEndDay) + '到期，宽限 ' + FR_PARAMS.renewGraceDays + ' 天内还没开业就按未开业到期了结，保证金退还、加盟费不退' };
  var years = (typeof opts.years === 'number') ? Math.round(opts.years) : 5;
  if (FR_PARAMS.renewYearsOptions.indexOf(years) < 0) return { ok: false, reason: '续约只能续 ' + FR_PARAMS.renewYearsOptions.join(' 年或 ') + ' 年' };
  var day = frDay();
  if (day < p.contractEndDay - FR_PARAMS.renewWindowDays) {
    return { ok: false, reason: '合同到' + frFmtDate(p.contractEndDay) + '才到期，提前 ' + FR_PARAMS.renewWindowDays + ' 天起才能谈续约，现在谈还太早' };
  }
  if (day > p.contractEndDay + FR_PARAMS.renewGraceDays) {
    return { ok: false, reason: '合同已经到期超过宽限期了，这家店按到期退出处理，续不了' };
  }
  if (s && s.state === '停业整顿') return { ok: false, reason: s.name + '停业整顿中，整顿完、复检过了再谈续约' };
  if (s && s.state !== '营业中') return { ok: false, reason: '这家店已经摘牌，续不了' };
  if (s && (s.warnLevel || 0) >= 2) return { ok: false, reason: s.name + '还挂着摘牌警告，先把店改好、巡店分数拉回来把警告解除，再谈续约' };
  if (s && (s.arrears || 0) > 0) return { ok: false, reason: s.name + '还欠着 ' + frMoney(s.arrears) + '，先把欠款结清再谈续约' };
  if (s && (s.rectifyTasks || []).some(function (t) { return t.state === '已逾期'; })) {
    return { ok: false, reason: s.name + '还有整改逾期没改完，先改完复检过了再谈续约' };
  }
  if (typeof p.renewIntent === 'number' && p.renewIntent < 25) {
    return { ok: false, reason: '这位加盟商眼下不想续了，先把关系暖回来——开个加盟商大会当面聊聊，或把店里的问题解决掉，再谈续约' };
  }
  if (s && s.inspectCount && s.inspectAvg < 60) {
    return { ok: false, reason: s.name + '巡店均分才 ' + s.inspectAvg + ' 分，这样的店先把经营拉起来，再谈续约' };
  }
  var fee = Math.round(FR_PARAMS.fee[p.tier] * FR_PARAMS.renewFeeRatio * years / 5);
  var requiredDeposit = Math.max(p.deposit || 0, FR_PARAMS.deposit[p.tier] + Math.round(FR_PARAMS.deposit[p.tier] * (FR_PARAMS.deepDepositExtra[p.deepVerdict] || 0)));
  var held = (typeof st.deposits[p.id] === 'number') ? st.deposits[p.id] : 0;
  var topup = Math.max(0, requiredDeposit - held);
  try { GAME.mut.money.earn(fee, '加盟续约费收入'); } catch (e) {}
  frLedger(st, '续约费', fee, p.id, s ? s.id : null, p.contractId + '·续 ' + years + ' 年');
  if (topup > 0) {
    try { GAME.mut.money.earn(topup, '品牌保证金补足（专户）'); } catch (e) {}
    st.deposits[p.id] = held + topup;
    frLedger(st, '保证金补足', topup, p.id, s ? s.id : null, p.contractId + '·保证金补到' + frMoney(requiredDeposit));
  }
  p.contractEndDay = Math.max(p.contractEndDay, day) + years * 365;
  p.termYears = (p.termYears || FR_PARAMS.termYears) + years;
  p.renewCount = (p.renewCount || 0) + 1;
  p.lastRenewDay = day;
  p.contractState = '';
  p.renewWarnedFor = 0;
  if (p.state === '整改中' && !(s && frOpenRectifyTasks(s).length)) p.state = '履约中';
  var c = frCand(p.candId);
  frFeed((c ? c.name : '加盟商') + '续约了，' + p.city + p.zone + '这家店再干 ' + years + ' 年',
    '续约费 ' + frMoney(fee) + ' 已到账' + (topup ? '，保证金补足 ' + frMoney(topup) + ' 进专户' : '') + '，合同到' + frFmtDate(p.contractEndDay));
  frBump(); frEmit('renew', { partnerId: p.id, years: years, fee: fee, topup: topup, contractEndDay: p.contractEndDay });
  return { ok: true, partner: p, store: s, years: years, fee: fee, depositTopup: topup, depositHeld: st.deposits[p.id], contractEndDay: p.contractEndDay };
}
/* 未开业合同到期了结（v2.30）：签约后一直没开业、合同到期又过
 * 宽限的，自动了结。钱按合同口径真账处理：保证金专户余额全额
 * 退还（走 money 总账，现金不够记应退未退、专户余额保留，不半
 * 退）、加盟费不退（unopenedFeeRefundRatio）、不扣摘牌处置费；
 * 状态转已解约/已终止，牵扯的区域保护协商一并了结，明细记在
 * 合同 expirySettlement 与台账上，动态里通知。没到日子、已开业、
 * 已了结的都拒绝且零副作用，同一份合同只了结一次。 */
function franchiseSettleUnopenedExpiry(p, day) {
  var st = franchiseState();
  if (!p) return { ok: false, reason: '合同不存在' };
  if (typeof day !== 'number') day = frDay();
  if (p.state === '已解约' || p.stage === '已终止') return { ok: false, reason: '这份合同已经了结了' };
  if (p.stage === '已开业') return { ok: false, reason: '这家店已经开业了，按开业合同的到期口径走' };
  if (day <= p.contractEndDay + FR_PARAMS.renewGraceDays) {
    return { ok: false, reason: '合同到' + frFmtDate(p.contractEndDay) + '到期，宽限到' + frFmtDate(p.contractEndDay + FR_PARAMS.renewGraceDays) + '，宽限内开业还来得及' };
  }
  var stageAtExpiry = p.stage;
  var dep = (typeof st.deposits[p.id] === 'number') ? st.deposits[p.id] : 0;
  var feeRefund = Math.round((p.fee || 0) * FR_PARAMS.unopenedFeeRefundRatio);
  var feeKept = (p.fee || 0) - feeRefund;
  var refund = dep + feeRefund;
  var refundPaid = 0, refundPending = 0;
  if (refund > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(refund, '加盟合同未开业到期了结退还保证金') !== false; } catch (e) { paid = false; }
    if (paid) refundPaid = refund; else refundPending = refund;
  }
  st.deposits[p.id] = refundPending; // 已退清零，应退未退保留专户余额
  p.state = '已解约'; p.stage = '已终止'; p.terminatedDay = day;
  p.contractState = '未开业到期了结';
  p.expirySettlement = {
    day: day, stageAtExpiry: stageAtExpiry, depositHeld: dep,
    feeKept: feeKept, feeRefund: feeRefund,
    refundPaid: refundPaid, refundPending: refundPending,
  };
  st.regionConflicts.forEach(function (x) {
    if (x.state === '待协商' && (x.incomingPartnerId === p.id || x.existingPartnerId === p.id)) {
      x.state = '门店已退出'; x.resolvedDay = day;
    }
  });
  if (refundPaid > 0) {
    frLedger(st, '未开业到期了结', -refundPaid, p.id, null,
      '保证金退还' + frMoney(dep) + (feeRefund ? '·加盟费退' + frMoney(feeRefund) : '·加盟费不退') + '·' + p.contractId);
  } else if (refundPending > 0) {
    frLedger(st, '保证金应退', 0, p.id, null, '未开业到期了结应退未退' + frMoney(refundPending) + '·' + p.contractId);
  } else {
    frLedger(st, '未开业到期了结', 0, p.id, null, '专户已无余额·加盟费不退·' + p.contractId);
  }
  var c = frCand(p.candId);
  try { if (GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function') GAME.mut.credit.record('合同', '特许经营合同未开业到期了结', p.contractId, { amount: refund, level: '提示', note: (c ? c.name : '加盟商') + ' · ' + p.city + p.zone + '签约后一直没开业' }); } catch (e) {}
  frFeed((c ? c.name : '加盟商') + '在' + p.city + p.zone + '的加盟合同到期了结',
    '签约后一直没开业，合同到期又过宽限，保证金退还 ' + frMoney(refundPaid)
    + (refundPending ? '（现金不够，应退未退 ' + frMoney(refundPending) + ' 还在专户里）' : '')
    + '，加盟费 ' + frMoney(feeKept) + ' 按合同不退');
  frBump(); frEmit('unopenedExpiry', { partnerId: p.id, deposit: dep, feeKept: feeKept, refund: refundPaid, refundPending: refundPending });
  return { ok: true, partner: p, deposit: dep, feeKept: feeKept, feeRefund: feeRefund, refund: refundPaid, refundPending: refundPending };
}
/* 合同到期提醒与退出/了结（日推进里逐日跑）：已开业的窗口内
 * 提醒续约、宽限过了按到期退出结算（保证金抵欠款、余款退还、
 * 不扣处置费）；未开业的同窗口提醒抓紧开业、宽限过了自动了结。 */
function frContractDayTick(st, p, cursor) {
  if (!p || p.state === '已解约' || p.stage === '已终止') return;
  if (p.stage !== '已开业') {
    if (cursor >= p.contractEndDay - FR_PARAMS.renewWindowDays && cursor <= p.contractEndDay && p.unopenedWarnedFor !== p.contractEndDay) {
      p.unopenedWarnedFor = p.contractEndDay;
      var c0 = frCand(p.candId);
      frFeed((c0 ? c0.name : '加盟商') + '在' + p.city + p.zone + '的合同还没开业，' + frFmtDate(p.contractEndDay) + '到期',
        '到期后宽限 ' + FR_PARAMS.renewGraceDays + ' 天，宽限内还没开业合同就了结：保证金退还、加盟费不退，抓紧把店开起来');
      frEmit('unopenedExpiryWarn', { partnerId: p.id, contractEndDay: p.contractEndDay });
    }
    if (cursor > p.contractEndDay && cursor <= p.contractEndDay + FR_PARAMS.renewGraceDays) {
      if (p.contractState !== '宽限期') {
        p.contractState = '宽限期';
        frFeed(p.city + p.zone + '的加盟合同到期了还没开业，在宽限期里',
          '宽限到' + frFmtDate(p.contractEndDay + FR_PARAMS.renewGraceDays) + '，这期间开业还来得及，过了合同自动了结');
      }
    }
    if (cursor > p.contractEndDay + FR_PARAMS.renewGraceDays) {
      franchiseSettleUnopenedExpiry(p, cursor);
    }
    return;
  }
  if (cursor >= p.contractEndDay - FR_PARAMS.renewWindowDays && cursor <= p.contractEndDay && p.renewWarnedFor !== p.contractEndDay) {
    p.renewWarnedFor = p.contractEndDay;
    var c = frCand(p.candId);
    frFeed((c ? c.name : '加盟商') + '的合同到' + frFmtDate(p.contractEndDay) + '到期', '可以开始谈续约了：续 3 年或 5 年，欠款和逾期整改要先结清');
    frEmit('renewWindow', { partnerId: p.id, contractEndDay: p.contractEndDay });
  }
  if (cursor > p.contractEndDay && cursor <= p.contractEndDay + FR_PARAMS.renewGraceDays) {
    if (p.contractState !== '宽限期') {
      p.contractState = '宽限期';
      frFeed(p.city + p.zone + '的加盟合同到期了，还在宽限期里', '宽限到' + frFmtDate(p.contractEndDay + FR_PARAMS.renewGraceDays) + '，这期间续约还来得及');
    }
  }
  if (cursor > p.contractEndDay + FR_PARAMS.renewGraceDays) {
    franchiseTerminate(p.id, { naturalExpiry: true });
  }
}

/* ---- 区域保护冲突：新加盟/新直营撞上老加盟商的保护范围 ----
 * 保护范围三档：同城（同城任何商圈都不能再开）> 同商圈（同商圈不能再开）
 * > 本店周边（不拦新店）。协商三条路：给老加盟商补偿放行、拒绝新店开店、
 * 缩小老加盟商的保护范围。没协商完，新加盟店在开业那一站被拦。 */
function frScopeRank(scope) { return FR_PROTECTION_SCOPES.indexOf(scope); }
function frScopeCovers(scope, existing, incoming) {
  if (!existing || !incoming || existing.city !== incoming.city) return false;
  if (scope === '同城') return true;
  if (scope === '同商圈') return !!incoming.zone && existing.zone === incoming.zone;
  return false;
}
function frCreateRegionConflicts(incoming) {
  var st = franchiseState();
  var made = [];
  st.partners.forEach(function (p) {
    if (p.state === '已解约' || p.stage === '已终止') return;
    if (incoming.incomingPartnerId && p.id === incoming.incomingPartnerId) return;
    if ((p.regionWaivers || []).indexOf(incoming.incomingKey) >= 0) return;
    if (!frScopeCovers(p.protectionScope, p, incoming)) return;
    var dup = null;
    st.regionConflicts.forEach(function (x) {
      if (x.state === '待协商' && x.existingPartnerId === p.id && x.incomingKey === incoming.incomingKey) dup = x;
    });
    if (dup) { made.push(dup); return; }
    var c = frCand(p.candId);
    var store = p.storeId ? frStore(p.storeId) : null;
    st.seq++;
    var rec = {
      id: 'FRR' + st.seq, day: frDay(), kind: incoming.kind || '加盟',
      city: incoming.city, zone: incoming.zone || '', incomingName: incoming.name || '新店',
      incomingKey: incoming.incomingKey, candidateId: incoming.candidateId || null,
      incomingPartnerId: incoming.incomingPartnerId || null,
      existingPartnerId: p.id, existingStoreId: p.storeId || null,
      existingName: store ? store.name : ((c ? c.name : '加盟商') + '的店'),
      scope: p.protectionScope,
      compensation: FR_PARAMS.regionCompensate[p.protectionScope] || FR_PARAMS.regionCompensate['同商圈'],
      state: '待协商', resolvedDay: 0, resolvedAmount: 0, note: '',
    };
    st.regionConflicts.push(rec);
    made.push(rec);
    frFeed(incoming.name + '的位置撞上了' + rec.existingName + '的保护范围（' + p.protectionScope + '）',
      '开业前要协商好：给补偿放行、缩小对方的保护范围，或者这家新店就不开了');
    frEmit('regionConflict', { conflictId: rec.id, existingPartnerId: p.id, incomingKey: incoming.incomingKey });
  });
  return made;
}
function franchiseCheckRegionConflict(opts) {
  opts = opts || {};
  if (!opts.city) return { ok: false, reason: '要先说清新店开在哪个城市' };
  var kind = opts.kind === '直营' ? '直营' : '加盟';
  var name = opts.name || (kind === '直营' ? opts.city + (opts.zone || '') + '直营新店' : '新加盟店');
  var incomingKey = opts.incomingPartnerId ? 'partner:' + opts.incomingPartnerId
    : opts.candidateId ? 'candidate:' + opts.candidateId
    : kind + ':' + opts.city + ':' + (opts.zone || '') + ':' + name;
  var conflicts = frCreateRegionConflicts({
    kind: kind, city: opts.city, zone: opts.zone || '', name: name,
    candidateId: opts.candidateId || null, incomingPartnerId: opts.incomingPartnerId || null,
    incomingKey: incomingKey,
  });
  frBump();
  return {
    ok: true, hasConflict: conflicts.length > 0, conflicts: conflicts,
    note: conflicts.length ? '撞上了老加盟商的保护范围，开业前先协商' : '这个位置没撞上任何加盟商的保护范围，可以开',
  };
}
function franchiseRegionConflicts(onlyPending) {
  var st = franchiseState();
  return st.regionConflicts.filter(function (x) { return !onlyPending || x.state === '待协商'; }).slice();
}
function franchiseResolveRegionConflict(conflictId, action, opts) {
  opts = opts || {};
  var st = franchiseState();
  var rec = null;
  st.regionConflicts.forEach(function (x) { if (x.id === conflictId) rec = x; });
  if (!rec) return { ok: false, reason: '这单区域保护协商不存在' };
  if (rec.state !== '待协商') return { ok: false, reason: '这单已经协商完了（' + rec.state + '），不用重复处理，也不会重复收费' };
  var existing = frPartner(rec.existingPartnerId);
  var act = { '补偿': 'compensate', 'compensate': 'compensate', '拒绝开店': 'refuse', 'refuse': 'refuse', '调整保护范围': 'adjust', 'adjust': 'adjust' }[action];
  if (!act) return { ok: false, reason: '协商只有三条路：给补偿、拒绝开店、调整保护范围' };
  if (act === 'compensate') {
    var amount = rec.compensation;
    var paid = false;
    try { paid = GAME.mut.money.spend(amount, '区域保护协商补偿') !== false; } catch (e) { paid = false; }
    if (!paid) return { ok: false, reason: '现金不够付 ' + frMoney(amount) + ' 的补偿，协商还没谈成，也没扣钱' };
    frLedger(st, '区域保护补偿', -amount, rec.existingPartnerId, rec.existingStoreId, rec.incomingName + '·' + rec.scope + '保护范围补偿');
    if (existing && existing.regionWaivers.indexOf(rec.incomingKey) < 0) existing.regionWaivers.push(rec.incomingKey);
    rec.state = '已补偿放行'; rec.resolvedDay = frDay(); rec.resolvedAmount = amount;
    frFeed('给' + rec.existingName + '补偿 ' + frMoney(amount) + '，' + rec.incomingName + '可以开了', '老加盟商的保护范围不变，只是这一家新店放行');
    frBump(); frEmit('regionResolved', { conflictId: rec.id, action: act, amount: amount });
    return { ok: true, conflict: rec, action: act, amount: amount, resolved: true };
  }
  if (act === 'adjust') {
    if (!existing) return { ok: false, reason: '老加盟商的合同已经不在了，这单不用再协商' };
    var curRank = frScopeRank(existing.protectionScope);
    var target = opts.scope || FR_PROTECTION_SCOPES[Math.max(0, curRank - 1)];
    var targetRank = frScopeRank(target);
    if (targetRank < 0 || targetRank >= curRank) {
      return { ok: false, reason: rec.existingName + '现在的保护范围是「' + existing.protectionScope + '」，只能往小了调' };
    }
    var fee = FR_PARAMS.regionAdjustFeePerStep * (curRank - targetRank);
    var paid2 = false;
    try { paid2 = GAME.mut.money.spend(fee, '区域保护范围协商费') !== false; } catch (e) { paid2 = false; }
    if (!paid2) return { ok: false, reason: '现金不够付 ' + frMoney(fee) + ' 的协商费，保护范围还没调，也没扣钱' };
    frLedger(st, '区域保护协商费', -fee, rec.existingPartnerId, rec.existingStoreId, '保护范围' + existing.protectionScope + '调到' + target);
    existing.protectionScope = target;
    rec.scope = target;
    var stillCovers = frScopeCovers(target, existing, { city: rec.city, zone: rec.zone });
    if (!stillCovers) {
      rec.state = '已调整保护范围'; rec.resolvedDay = frDay(); rec.resolvedAmount = fee;
      frFeed(rec.existingName + '的保护范围缩小到「' + target + '」，' + rec.incomingName + '可以开了', '协商费 ' + frMoney(fee) + ' 已付');
    } else {
      rec.note = '保护范围已缩小到「' + target + '」，但还是罩着' + rec.incomingName + '的位置，还得再谈';
      frFeed(rec.existingName + '的保护范围缩小到「' + target + '」', '但还是罩着新店的位置，还得再谈一轮');
    }
    frBump(); frEmit('regionResolved', { conflictId: rec.id, action: act, amount: fee, resolved: !stillCovers });
    return { ok: true, conflict: rec, action: act, amount: fee, scope: target, resolved: !stillCovers };
  }
  /* 拒绝开店：新加盟店还没开业的，退加盟费和保证金、合同了结；
   * 还没签约的候选人退出洽谈；直营新店只是记下不开。 */
  var incomingPartner = rec.incomingPartnerId ? frPartner(rec.incomingPartnerId) : null;
  var refundFee = 0, refundDeposit = 0;
  if (incomingPartner) {
    if (incomingPartner.stage === '已开业') return { ok: false, reason: rec.incomingName + '已经开业了，不能再用拒绝开店了结，要谈只能走解约' };
    if (incomingPartner.state === '已解约' || incomingPartner.stage === '已终止') {
      rec.state = '门店已退出'; rec.resolvedDay = frDay();
      return { ok: true, conflict: rec, action: act, amount: 0, resolved: true };
    }
    refundFee = incomingPartner.fee || 0;
    refundDeposit = (typeof st.deposits[incomingPartner.id] === 'number') ? st.deposits[incomingPartner.id] : 0;
    var total = refundFee + refundDeposit;
    if (total > 0) {
      var paid3 = false;
      try { paid3 = GAME.mut.money.spend(total, '区域保护拒绝开店退费') !== false; } catch (e) { paid3 = false; }
      if (!paid3) return { ok: false, reason: '现金不够退加盟费和保证金共 ' + frMoney(total) + '，先凑齐钱再了结这单，也没扣钱' };
    }
    if (refundFee) frLedger(st, '拒绝开店退加盟费', -refundFee, incomingPartner.id, null, incomingPartner.contractId + '·区域保护冲突拒绝开店');
    if (refundDeposit) frLedger(st, '保证金退还', -refundDeposit, incomingPartner.id, null, incomingPartner.contractId + '·区域保护冲突拒绝开店');
    st.deposits[incomingPartner.id] = 0;
    incomingPartner.state = '已解约'; incomingPartner.stage = '已终止'; incomingPartner.terminatedDay = frDay();
    var ic = frCand(incomingPartner.candId);
    if (ic) ic.state = '已淘汰';
  } else if (rec.candidateId) {
    var cand = frCand(rec.candidateId);
    if (cand && cand.state !== '已签约') cand.state = '已淘汰';
  }
  rec.state = '已拒绝开店'; rec.resolvedDay = frDay(); rec.resolvedAmount = refundFee + refundDeposit;
  /* 同一家新店牵扯的其他协商单也一并了结 */
  st.regionConflicts.forEach(function (x) {
    if (x !== rec && x.state === '待协商' && x.incomingKey === rec.incomingKey) {
      x.state = '已拒绝开店'; x.resolvedDay = frDay();
    }
  });
  frFeed(rec.incomingName + '不开了，区域保护协商了结',
    refundFee + refundDeposit > 0 ? '加盟费和保证金共 ' + frMoney(refundFee + refundDeposit) + ' 已退还' : '老加盟商的保护范围保住了');
  frBump(); frEmit('regionResolved', { conflictId: rec.id, action: act, amount: refundFee + refundDeposit });
  return { ok: true, conflict: rec, action: act, amount: refundFee + refundDeposit, refundFee: refundFee, refundDeposit: refundDeposit, resolved: true };
}


/* ================= v2.44 加盟商大会 / 区域代理 / 加盟店转让 =================
 * 钱的口径：大会花费公司出（spend，取消按日子退一部分）；代理费代理缴（earn），
 * 分成公司付（spend，从加盟费与权利金里出）；转让价买家付卖家、不进公司账，
 * 公司只收撮合费（earn）与卖家欠款结清（earn）。状态全挂 franchise 域，旧档懒补齐。 */
/* v2.45 界面上的待选议程/城市：只记这一回打开页面时选了什么，
 * 不进存档、不动钱；真正筹备大会/设代理时才按选定的走。 */
var frConfAgendaSel = '经营分享';
var frAgentCitySel = '广州';
var frQuotaBrandSel = 'main'; // 这一期招商挂哪块招牌（界面上选的，不进存档）
var frConfBrandSel = 'main';  // 这届大会带来的线索挂哪块招牌（界面上选的，不进存档）
var frAgentBrandSel = 'main'; // 新设代理发展的加盟店挂哪块招牌（界面上选的，不进存档）
/* v2.48 线索选招牌：大会/区域代理带来的人，签约前能定挂哪块
 * 招牌。能选的只有集团现有的、还在开的牌子；选错了当场拦下，
 * 不扣钱、不改人。定好后签约、开业一路带下去，与招商选牌同口径。 */
function franchiseLeadBrandOptions(candId) {
  var c = candId ? frCand(candId) : null;
  return frKnownBrands().filter(function (b) { return b.stage !== 'closed' && b.stage !== 'shelved'; })
    .map(function (b) {
      return { brandId: b.id, brandName: b.name, selected: c ? c.brandId === b.id : b.id === 'main' };
    });
}
function franchiseSetLeadBrand(candId, brandId) {
  var c = frCand(candId);
  if (!c) return { ok: false, reason: '这位有意向的加盟商不存在' };
  if (c.state === '已签约') return { ok: false, reason: c.name + '已经签约了，挂哪块招牌合同里已经定了' };
  if (c.state === '已淘汰') return { ok: false, reason: c.name + '已经退出洽谈了' };
  var brandOpt = frResolveBrandOpt({ brandId: brandId || 'main' });
  if (!brandOpt.ok) return { ok: false, reason: brandOpt.reason + '，' + c.name + '想挂的招牌没改，也没扣钱' };
  c.brandId = brandOpt.brandId;
  c.brandName = brandOpt.brandName;
  frBump();
  return { ok: true, cand: c, brandId: c.brandId, brandName: c.brandName,
    note: c.name + '定好了挂「' + c.brandName + '」的招牌，签约开业都按这块招牌走' };
}
function frAgent(id) { var st = franchiseState(); for (var i = 0; i < st.agents.length; i++) if (st.agents[i].id === id) return st.agents[i]; return null; }
function frActivePartners(st) {
  return st.partners.filter(function (p) { return p.state !== '已解约' && p.stage !== '已终止'; });
}
function frMakeLead(st, city, source, extra) {
  var tier = frTierOf(city);
  st.seq++;
  var rnd = frRand('lead|' + st.seq + '|' + source);
  var c = {
    id: 'FRC' + st.seq, quotaId: '', name: FR_NAMES[frHash('lead' + st.seq) % FR_NAMES.length],
    /* 商圈名单只有广州的；外埠来的人先只记城市，选址时再定商圈 */
    city: city, zone: city === '广州' ? FR_ZONES_GZ[Math.floor(rnd() * FR_ZONES_GZ.length)] : '',
    funds: Math.round(FR_PARAMS.invest[tier] * (1.25 + rnd() * 0.9) / 10000) * 10000,
    exp: Math.round(35 + rnd() * 55), local: Math.round(35 + rnd() * 60), discipline: Math.round(45 + rnd() * 50),
    hidden: { riskAppetite: Math.round(rnd() * 100), honesty: Math.round(45 + rnd() * 55) },
    checked: 0, checkNote: '', interviewGrade: '', disclose: '如实', discloseOptionsReserved: ['乐观', '模糊'],
    deepState: '', deepStartDay: 0, deepDueDay: 0, deepReport: null,
    deepApprId: null, deepApprDay: 0, deepApprReadyDay: 0, deepReviewApprId: null, deepReviewReadyDay: 0, deepNote: '',
    state: '待面谈', siteScore: Math.round(60 + rnd() * 40), siteAttempts: 0,
    source: source, agentId: (extra && extra.agentId) || '', conferenceId: (extra && extra.conferenceId) || '',
    brandId: (extra && extra.brandId) || 'main',
    brandName: (extra && extra.brandName) || frBrandNameOf((extra && extra.brandId) || 'main') || '行无疆',
  };
  st.candidates.push(c);
  return c;
}
/* ---- 加盟商大会 ---- */
/* v2.45 议程清单：四种议程各偏重什么、眼下能不能选，界面与校验共用。
 * 选不了的缘由与筹备大会时拦下的缘由是同一套话。 */
function frConferenceBlocker(st) {
  if (!st.enabled) return '加盟还没有开放，先把加盟做起来再开大会';
  if (!frActivePartners(st).length) return '还没有加盟商，大会开给谁听？先招到第一批加盟商';
  var prep = null, last = null;
  st.conferences.forEach(function (x) {
    if (x.state === '筹备中') prep = x;
    if (x.state === '已召开' && (!last || x.heldDay > last.heldDay)) last = x;
  });
  if (prep) return '这届' + prep.label + '已经在筹备了，议程定了「' + prep.agenda + '」，' + frFmtDate(prep.holdDay) + '召开；想换议程先取消这届';
  if (last && frDay() - last.heldDay < FR_PARAMS.conferenceGapDays) {
    return '上一届大会' + frFmtDate(last.heldDay) + '刚开过，年度大会一年一届，下一届最早' + frFmtDate(last.heldDay + FR_PARAMS.conferenceGapDays) + '筹备';
  }
  return '';
}
function franchiseConferenceAgendaOptions() {
  var st = franchiseState();
  var blocker = frConferenceBlocker(st);
  var notes = {
    '经营分享': '各店聊聊生意怎么越做越顺，到场的人心里更踏实，也更愿意把合同续下去',
    '新品品鉴': '请加盟商先尝新品、提意见，人高兴了，现场还容易认识想加盟的新朋友',
    '续约答疑': '把续约的账和规矩当面说清，临近到期的加盟商更愿意接着干',
    '招商说明': '把加盟的账算给有意向的人听，现场留联系方式的人最多',
  };
  return Object.keys(FR_PARAMS.conferenceAgendas).map(function (agenda) {
    var ag = FR_PARAMS.conferenceAgendas[agenda];
    var gains = [];
    if (ag.sat) gains.push('满意度再多涨 ' + ag.sat + ' 分');
    if (ag.renew) gains.push('续约意愿再多涨 ' + ag.renew + ' 分');
    if (ag.leads) gains.push('多认识 ' + ag.leads + ' 位有意向的加盟商');
    return {
      agenda: agenda, sat: ag.sat, renew: ag.renew, leads: ag.leads,
      note: notes[agenda] + (gains.length ? '（' + gains.join('、') + '）' : ''),
      available: !blocker, reason: blocker, selected: frConfAgendaSel === agenda,
    };
  });
}
/* v2.66 大事拦截扩围：办加盟商大会这类大笔投入满 ¥500,000 是大额投资；退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次整笔拦下、零副作用，
 * 返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再办才放行。没退居二线、没到那条线、
 * 判定口未拼入，一律照旧。 */
function _frFounderGate(kind, amountYuan, opts, what) {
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
function franchisePlanConference(opts) {
  opts = opts || {};
  var st = franchiseState();
  if (!st.enabled) return { ok: false, reason: '加盟还没有开放，先把加盟做起来再开大会' };
  if (opts.scale != null && !FR_PARAMS.conference[opts.scale] && opts.scale !== '小型座谈会' && opts.scale !== '年度加盟商大会' && opts.scale !== '全国加盟商大会') {
    return { ok: false, reason: '大会只能办小型座谈会、年度加盟商大会或全国加盟商大会' };
  }
  var scale = FR_PARAMS.conference[opts.scale] ? opts.scale : (opts.scale === '小型座谈会' ? 'small' : opts.scale === '全国加盟商大会' ? 'large' : 'medium');
  var cfg = FR_PARAMS.conference[scale];
  if (opts.agenda != null && !FR_PARAMS.conferenceAgendas[opts.agenda]) {
    return { ok: false, reason: '议程只能选「' + Object.keys(FR_PARAMS.conferenceAgendas).join('」「') + '」里的一种，这届还没开始筹备，也没扣钱' };
  }
  var agenda = opts.agenda || '经营分享';
  var confBrand = frResolveBrandOpt({ brandId: opts.brandId });
  if (!confBrand.ok) return { ok: false, reason: confBrand.reason + '，这届大会还没开始筹备，也没扣钱' };
  var partners = frActivePartners(st);
  if (!partners.length) return { ok: false, reason: '还没有加盟商，大会开给谁听？先招到第一批加盟商' };
  var day = frDay();
  var last = null;
  st.conferences.forEach(function (x) { if (x.state === '已召开' && (!last || x.heldDay > last.heldDay)) last = x; });
  if (last && day - last.heldDay < FR_PARAMS.conferenceGapDays) {
    return { ok: false, reason: '上一届大会' + frFmtDate(last.heldDay) + '刚开过，年度大会一年一届，下一届最早' + frFmtDate(last.heldDay + FR_PARAMS.conferenceGapDays) + '筹备' };
  }
  if (st.conferences.some(function (x) { return x.state === '筹备中'; })) return { ok: false, reason: '已经有一届大会在筹备了，先把这届开完' };
  var cost = cfg.baseCost + cfg.perPartner * partners.length;
  var budget = (typeof opts.budget === 'number' && opts.budget > 0) ? Math.round(opts.budget) : cost;
  if (budget < cost) return { ok: false, reason: cfg.label + '至少要花 ' + frMoney(cost) + '（场地、物料、招待 ' + partners.length + ' 位加盟商），预算 ' + frMoney(budget) + ' 不够' };
  var _fgConf = _frFounderGate('invest', budget, opts, '办这届加盟商大会');
  if (_fgConf) return _fgConf;
  var paid = false;
  try { paid = GAME.mut.money.spend(budget, '加盟商大会筹备') !== false; } catch (e) { paid = false; }
  if (!paid) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '现金不够办这届大会（要 ' + frMoney(budget) + '），先不筹备，也没扣钱' }; }
  st.seq++;
  var conf = {
    id: 'FRCONF' + st.seq, scale: scale, label: cfg.label, agenda: agenda,
    planDay: day, holdDay: day + cfg.prepDays, heldDay: 0, budget: budget, cost: cost,
    invited: partners.length, attendees: 0, leads: 0, leadsConverted: 0, state: '筹备中', note: '',
    brandId: confBrand.brandId, brandName: confBrand.brandName,
  };
  st.conferences.push(conf);
  frLedger(st, '加盟商大会', -budget, null, null, cfg.label + '·' + agenda + '·邀 ' + partners.length + ' 位加盟商');
  frFeed(cfg.label + '开始筹备，定在' + frFmtDate(conf.holdDay), '议程主打「' + agenda + '」，预算 ' + frMoney(budget) + ' 已花出去订场地和物料'
    + (confBrand.brandId !== 'main' ? '；现场认识的新朋友，挂「' + confBrand.brandName + '」的招牌谈加盟' : ''));
  frBump(); frEmit('conferencePlan', { conference: conf });
  return { ok: true, conference: conf, budget: budget, holdDay: conf.holdDay };
}
function franchiseCancelConference(id) {
  var st = franchiseState();
  var conf = null; st.conferences.forEach(function (x) { if (x.id === id) conf = x; });
  if (!conf) return { ok: false, reason: '这届大会不存在' };
  if (conf.state !== '筹备中') return { ok: false, reason: '这届大会' + conf.state + '，取消不了' };
  var daysLeft = conf.holdDay - frDay();
  var refund = Math.round(conf.budget * (daysLeft > 7 ? 0.7 : 0.3));
  try { GAME.mut.money.earn(refund, '加盟商大会取消退回'); } catch (e) {}
  frLedger(st, '加盟商大会退回', refund, null, null, conf.label + '取消，退回' + frMoney(refund));
  conf.state = '已取消'; conf.note = '取消退回 ' + frMoney(refund) + '，订金和已做的物料折了 ' + frMoney(conf.budget - refund);
  frFeed(conf.label + '取消了', conf.note + '；加盟商那边要挨个打招呼说明');
  frBump(); frEmit('conferenceCancel', { conference: conf, refund: refund });
  return { ok: true, conference: conf, refund: refund, lost: conf.budget - refund };
}
function frHoldConference(st, conf, day) {
  var cfg = FR_PARAMS.conference[conf.scale];
  var ag = FR_PARAMS.conferenceAgendas[conf.agenda] || { sat: 0, renew: 0, leads: 0 };
  var extra = Math.max(0, conf.budget - conf.cost);
  var extraK = Math.min(0.5, extra / Math.max(1, conf.cost)); // 多花的预算办得更体面，效果最多再加一半
  var satGain = Math.round((cfg.satGain + ag.sat) * (1 + extraK));
  var renewGain = Math.round((cfg.renewGain + ag.renew) * (1 + extraK));
  var attendees = 0;
  frActivePartners(st).forEach(function (p) {
    attendees++;
    p.satisfaction = Math.max(0, Math.min(100, (typeof p.satisfaction === 'number' ? p.satisfaction : 60) + satGain));
    p.renewIntent = Math.max(0, Math.min(100, (typeof p.renewIntent === 'number' ? p.renewIntent : 50) + renewGain));
    p.conferenceCount = (p.conferenceCount || 0) + 1;
    var s = p.storeId ? frStore(p.storeId) : null;
    if (s && s.state === '营业中') { s.estRev = frEstRevFor(p, s); s.lastRev = s.estRev; }
  });
  var leadDelta = frBrandLeadDelta();
  var leadCount = Math.max(1, cfg.leads + ag.leads + Math.round(extraK * 4) + leadDelta.delta);
  var made = [];
  for (var i = 0; i < leadCount; i++) made.push(frMakeLead(st, FR_PARAMS.phase1Cities[0], '加盟商大会', { conferenceId: conf.id, brandId: conf.brandId || 'main', brandName: conf.brandName || '行无疆' }));
  conf.state = '已召开'; conf.heldDay = day; conf.attendees = attendees; conf.leads = made.length;
  conf.satGain = satGain; conf.renewGain = renewGain;
  conf.note = attendees + ' 位加盟商到场，满意度人均涨 ' + satGain + ' 分、续约意愿涨 ' + renewGain + ' 分；现场有 ' + made.length + ' 位有意向的人留了联系方式' + (leadDelta.text ? '（' + leadDelta.text + '）' : '');
  frFeed(conf.label + '开完了', conf.note);
  frEmit('conferenceHeld', { conference: conf, leads: made.length });
  return conf;
}
function franchiseConferenceStatus() {
  var st = franchiseState();
  var partners = frActivePartners(st);
  var avg = function (k, dft) { return partners.length ? Math.round(partners.reduce(function (n, p) { return n + (typeof p[k] === 'number' ? p[k] : dft); }, 0) / partners.length) : null; };
  return { conferences: st.conferences.slice(), partners: partners.length, avgSatisfaction: avg('satisfaction', 60), avgRenewIntent: avg('renewIntent', 50) };
}
/* ---- 区域代理 ---- */
/* v2.45 能设代理的城市：已经开店（直营或加盟）且有中央厨房供货的城市，
 * 代理谈成的店才签得了合同、吃得上半成品。代理费按城市档定死。 */
function frAgentCityOption(st, city, exclusive, zone) {
  var direct = 0;
  try {
    var list = (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') ? (GAME.sel.storeList() || []) : [];
    list.forEach(function (s) { if (s && s.city === city) direct++; });
    /* 广州有聚合店、详细档案只记一部分，按城计数口径更全，取两者大者 */
    if (GAME && GAME.sel && typeof GAME.sel.ourStoreCounts === 'function') {
      var counts = GAME.sel.ourStoreCounts() || {};
      if (typeof counts[city] === 'number') direct = Math.max(direct, counts[city]);
    }
  } catch (e) {}
  var frStores = st.stores.filter(function (s) { return s.city === city && s.state === '营业中'; }).length;
  var opened = direct > 0 || frStores > 0 || FR_PARAMS.phase1Cities.indexOf(city) >= 0;
  var kitchen = frKitchenCovered(city);
  var clash = st.agents.filter(function (a) {
    return a.state === '合作中' && a.city === city && (a.exclusive || exclusive) && (!a.zone || !zone || a.zone === zone);
  });
  var tier = frTierOf(city);
  var reason = '';
  if (!st.enabled || !st.filed) reason = '加盟备案办完、能正式签约了，再设区域代理';
  else if (!opened) reason = '还没在' + city + '开店，先把店开过去再设代理';
  else if (!kitchen) reason = city + '还没有中央厨房供货，代理谈成的加盟店签不了合同，先把供货跟上';
  else if (clash.length) reason = city + (zone || '') + '已经有区域代理「' + clash[0].name + '」' + (clash[0].exclusive ? '（独占）' : '') + '，同一片地方不能再设一个';
  return {
    city: city, tier: tier, fee: FR_PARAMS.agentFee[tier], shareRate: FR_PARAMS.agentShareDefault,
    directStores: direct, franchiseStores: frStores, kitchenCovered: kitchen,
    available: !reason, reason: reason, clash: clash.length ? clash[0] : null,
    selected: frAgentCitySel === city,
  };
}
function franchiseAgentCityOptions(opts) {
  opts = opts || {};
  var st = franchiseState();
  var exclusive = opts.exclusive !== false;
  var cities = [];
  var add = function (c) { if (c && cities.indexOf(c) < 0) cities.push(c); };
  FR_PARAMS.phase1Cities.forEach(add);
  try { if (typeof STORE_CITIES !== 'undefined' && Array.isArray(STORE_CITIES)) STORE_CITIES.forEach(add); } catch (e) {}
  try {
    var list = (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') ? (GAME.sel.storeList() || []) : [];
    list.forEach(function (s) { if (s) add(s.city); });
  } catch (e) {}
  st.stores.forEach(function (s) { add(s.city); });
  return cities.map(function (city) { return frAgentCityOption(st, city, exclusive, opts.zone || ''); });
}
function franchiseAppointAgent(opts) {
  opts = opts || {};
  var st = franchiseState();
  if (!st.enabled || !st.filed) return { ok: false, reason: '加盟备案办完、能正式签约了，再设区域代理' };
  var city = opts.city || FR_PARAMS.phase1Cities[0];
  var zone = opts.zone || '';
  var exclusive = opts.exclusive !== false;
  var shareRate = (typeof opts.shareRate === 'number') ? opts.shareRate : FR_PARAMS.agentShareDefault;
  if (shareRate <= 0 || shareRate > FR_PARAMS.agentShareMax) return { ok: false, reason: '分成比例要在 0 到 ' + Math.round(FR_PARAMS.agentShareMax * 100) + '% 之间' };
  var agentBrand = frResolveBrandOpt({ brandId: opts.brandId });
  if (!agentBrand.ok) return { ok: false, reason: agentBrand.reason + '，代理还没设，也没收代理费' };
  var cityOpt = frAgentCityOption(st, city, exclusive, zone);
  if (!cityOpt.available) return { ok: false, reason: cityOpt.reason };
  var fee = cityOpt.fee;
  var years = (typeof opts.termYears === 'number' && opts.termYears > 0) ? Math.round(opts.termYears) : FR_PARAMS.agentTermYears;
  st.seq++;
  var agent = {
    id: 'FRAG' + st.seq, name: opts.name || ('区域代理·' + city + (zone || '')),
    city: city, zone: zone, exclusive: exclusive, fee: fee, shareRate: shareRate,
    termYears: years, startDay: frDay(), endDay: frDay() + years * 365,
    state: '合作中', developed: 0, recruited: 0, earnedShare: 0, shareOwed: 0,
    brandId: agentBrand.brandId, brandName: agentBrand.brandName,
    lastRecruitDay: 0, assessCount: 0, warnCount: 0, lastAssessDay: 0, lastScore: null, exitDay: 0, exitNote: '',
  };
  try { GAME.mut.money.earn(fee, '区域代理费收入'); } catch (e) {}
  frLedger(st, '区域代理费', fee, null, null, agent.name + '·' + city + zone + (exclusive ? '独占' : '非独占') + '·分成' + Math.round(shareRate * 100) + '%');
  st.agents.push(agent);
  frFeed('设了区域代理：' + agent.name, city + zone + (exclusive ? '独占' : '') + '，代理费 ' + frMoney(fee) + ' 已到账；他发展的加盟店'
    + (agentBrand.brandId !== 'main' ? '挂「' + agentBrand.brandName + '」的招牌，' : '') + '加盟费和权利金分他 ' + Math.round(shareRate * 100) + '%');
  frBump(); frEmit('agentAppoint', { agent: agent });
  return { ok: true, agent: agent, fee: fee };
}
function franchiseAgentRecruit(agentId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var agent = frAgent(agentId);
  if (!agent) return { ok: false, reason: '这位区域代理不存在' };
  if (agent.state !== '合作中') return { ok: false, reason: agent.name + '已经' + agent.state + '，不能再发展加盟店了' };
  if (st.paused) return { ok: false, reason: st.pauseNote || '招商已暂停' };
  var recruitBrand = frResolveBrandOpt({ brandId: opts.brandId || agent.brandId || 'main' });
  if (!recruitBrand.ok) return { ok: false, reason: recruitBrand.reason + '，这批人还没带来，也没扣钱' };
  var day = frDay();
  if (agent.lastRecruitDay && day - agent.lastRecruitDay < FR_PARAMS.agentRecruitGapDays) {
    return { ok: false, reason: agent.name + '刚带来一批人，先把这批谈完，' + (FR_PARAMS.agentRecruitGapDays - (day - agent.lastRecruitDay)) + ' 天后再带来下一批' };
  }
  var leadDelta = frBrandLeadDelta();
  var count = Math.max(1, 2 + (frHash(agent.id + '|' + day) % 2) + leadDelta.delta);
  var made = [];
  for (var i = 0; i < count; i++) {
    var c = frMakeLead(st, agent.city, '区域代理', { agentId: agent.id, brandId: recruitBrand.brandId, brandName: recruitBrand.brandName });
    if (agent.zone) c.zone = agent.zone;
    made.push(c);
  }
  agent.lastRecruitDay = day; agent.recruited = (agent.recruited || 0) + made.length;
  frFeed(agent.name + '带来了 ' + made.length + ' 位有意向的加盟商', (leadDelta.text ? leadDelta.text + '；' : '') + '谈成签约的'
    + (recruitBrand.brandId !== 'main' ? '挂「' + recruitBrand.brandName + '」的招牌，' : '') + '加盟费分他 ' + Math.round(agent.shareRate * 100) + '%');
  frBump(); frEmit('agentRecruit', { agent: agent, candidates: made });
  return { ok: true, agent: agent, candidates: made };
}
function franchiseAssessAgent(agentId) {
  var agent = frAgent(agentId);
  if (!agent) return { ok: false, reason: '这位区域代理不存在' };
  if (agent.state !== '合作中') return { ok: false, reason: agent.name + '已经' + agent.state + '，不用考核了' };
  var day = frDay();
  var elapsedYears = Math.max(0.25, (day - agent.startDay) / 365);
  var target = Math.max(1, Math.round(FR_PARAMS.agentTargetPerYear * elapsedYears));
  var st = franchiseState();
  var subStores = st.stores.filter(function (s) { var p = frPartner(s.partnerId); return p && p.agentId === agent.id && s.state === '营业中'; });
  var arrearsStores = subStores.filter(function (s) { return (s.arrears || 0) > 0; }).length;
  var score = Math.round(Math.min(70, (agent.developed || 0) / target * 70) + (subStores.length ? Math.max(0, 30 - arrearsStores * 15) : 10));
  var grade = score >= 80 ? '优秀' : score >= 60 ? '合格' : score >= 40 ? '待改进' : '不合格';
  agent.assessCount = (agent.assessCount || 0) + 1; agent.lastAssessDay = day; agent.lastScore = score;
  var warned = false;
  if (grade === '不合格' && day - agent.startDay >= 180) { agent.warnCount = (agent.warnCount || 0) + 1; warned = true; }
  frFeed('考核区域代理' + agent.name + '：' + score + ' 分（' + grade + '）',
    '合作以来发展了 ' + (agent.developed || 0) + ' 家加盟店（目标 ' + target + ' 家），在营 ' + subStores.length + ' 家' + (arrearsStores ? '，其中 ' + arrearsStores + ' 家欠款' : '') + (warned ? '；已经警告 ' + agent.warnCount + ' 次，再不合格就解除合作' : ''));
  frBump(); frEmit('agentAssess', { agent: agent, score: score, grade: grade });
  return { ok: true, agent: agent, score: score, grade: grade, target: target, developed: agent.developed || 0, subStores: subStores.length, warned: warned, warnCount: agent.warnCount };
}
function franchiseExitAgent(agentId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var agent = frAgent(agentId);
  if (!agent) return { ok: false, reason: '这位区域代理不存在' };
  if (agent.state !== '合作中') return { ok: false, reason: agent.name + '已经' + agent.state + '，不用重复办退出' };
  var day = frDay();
  var reason = opts.reason || (agent.warnCount >= 2 ? '考核不合格' : '协商退出');
  /* 公司无故提前解除的，按剩余期限退代理费；考核不合格/代理自己退出的不退 */
  var refund = 0;
  if (reason === '公司解除' && day < agent.endDay) {
    refund = Math.round(agent.fee * (agent.endDay - day) / Math.max(1, agent.endDay - agent.startDay));
    var paid = false;
    try { paid = GAME.mut.money.spend(refund, '区域代理费退还') !== false; } catch (e) { paid = false; }
    if (!paid) return { ok: false, reason: '现金不够退代理费 ' + frMoney(refund) + '，先凑齐钱再办退出，也没扣钱' };
    frLedger(st, '区域代理费退还', -refund, null, null, agent.name + '·' + reason);
  }
  agent.state = '已退出'; agent.exitDay = day;
  agent.exitNote = reason + (refund ? '，按剩余期限退代理费 ' + frMoney(refund) : '，代理费不退') + '；他发展的加盟店照常营业，改由公司直管，之后不再分成';
  frFeed('区域代理' + agent.name + '退出合作', agent.exitNote);
  frBump(); frEmit('agentExit', { agent: agent, refund: refund });
  return { ok: true, agent: agent, refund: refund };
}
function franchiseAgentList() { return franchiseState().agents.slice(); }
/* ---- 加盟店转让市场 ---- */
function franchiseTransferValuation(storeId) {
  var r = frResolveStorePartner(storeId);
  var s = r.store, p = r.partner;
  if (!s || !p) return null;
  var rev = s.lastRev || s.estRev || FR_PARAMS.baseRev[s.tier];
  var inspectK = s.inspectCount ? (0.85 + Math.min(100, s.inspectAvg) / 100 * 0.3) : 1;
  var yearsLeft = Math.max(0, (p.contractEndDay - frDay()) / 365);
  var termK = Math.max(0.5, Math.min(1.1, 0.7 + yearsLeft * 0.08));
  var value = Math.round(rev * FR_PARAMS.transferValRevK * inspectK * termK / 10000) * 10000;
  value = Math.max(50000, value - (s.arrears || 0));
  return { storeId: s.id, value: value, rev: rev, yearsLeft: Math.round(yearsLeft * 10) / 10, arrears: s.arrears || 0,
    note: '按加盟店月报数 ' + frMoney(rev) + '、合同还剩约 ' + (Math.round(yearsLeft * 10) / 10) + ' 年' + (s.inspectCount ? '、巡店均分 ' + s.inspectAvg : '') + (s.arrears ? '、欠款 ' + frMoney(s.arrears) + ' 已从估值里扣' : '') + '估的' };
}
function franchiseListTransfer(storeId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var r = frResolveStorePartner(storeId);
  var s = r.store, p = r.partner;
  if (!s || !p) return { ok: false, reason: '加盟店不存在' };
  if (s.state !== '营业中') return { ok: false, reason: s.name + '眼下不在营业，挂不了转让' };
  if (st.transfers.some(function (x) { return x.storeId === s.id && x.state === '挂牌中'; })) return { ok: false, reason: s.name + '已经挂牌转让了，不用重复挂' };
  var val = franchiseTransferValuation(s.id);
  var ask = (typeof opts.askPrice === 'number' && opts.askPrice > 0) ? Math.round(opts.askPrice) : val.value;
  if (ask < val.value * 0.5 || ask > val.value * 1.5) return { ok: false, reason: '挂牌价要在估值 ' + frMoney(val.value) + ' 的五成到一倍半之间，太离谱没人接' };
  st.seq++;
  var tr = {
    id: 'FRTR' + st.seq, storeId: s.id, partnerId: p.id, storeName: s.name, sellerName: s.partnerName,
    valuation: val.value, askPrice: ask, listDay: frDay(), expireDay: frDay() + FR_PARAMS.transferListDays,
    state: '挂牌中', buyerName: '', dealPrice: 0, serviceFee: 0, dealDay: 0, note: val.note,
    negotiation: null, negotiationCount: 0, // v2.45 议价记录，还没请买家来谈就是空的
  };
  st.transfers.push(tr);
  frFeed(s.name + '挂牌转让，挂牌价 ' + frMoney(ask), '估值 ' + frMoney(val.value) + '；成交后公司收撮合费 ' + frMoney(Math.max(FR_PARAMS.transferFeeMin, Math.round(ask * FR_PARAMS.transferFeeRate))) + '，挂 ' + FR_PARAMS.transferListDays + ' 天没人接就下架');
  frBump(); frEmit('transferList', { transfer: tr });
  return { ok: true, transfer: tr, valuation: val };
}
function frTransferById(st, transferId) {
  var tr = null; st.transfers.forEach(function (x) { if (x.id === transferId) tr = x; });
  return tr;
}
function frTransferFee(price) { return Math.max(FR_PARAMS.transferFeeMin, Math.round(price * FR_PARAMS.transferFeeRate)); }
/* 成交结算只此一处：按挂牌价直接接手、议价谈成，都走这里，
 * 撮合费与卖家欠款结清只收一次，谈价过程本身不动钱。 */
function frSettleTransfer(st, tr, price, buyerName, funds, opts) {
  opts = opts || {};
  if (tr.state !== '挂牌中') return { ok: false, reason: '这单转让已经' + tr.state + '，接不了' };
  var r = frResolveStorePartner(tr.storeId);
  var s = r.store, oldP = r.partner;
  if (!s || !oldP || s.state !== '营业中') return { ok: false, reason: '这家店眼下不在营业，转让先停一停' };
  var serviceFee = frTransferFee(price);
  if (funds < price + serviceFee) return { ok: false, reason: '买家能拿出的钱不够付转让价加撮合费（共 ' + frMoney(price + serviceFee) + '）' };
  /* 卖家欠款先从转让价里结清给公司，撮合费公司收；转让价余款归卖家，不进公司账 */
  var arrears = s.arrears || 0;
  if (arrears > 0) {
    try { GAME.mut.money.earn(arrears, '加盟店转让欠款结清'); } catch (e) {}
    frLedger(st, '转让欠款结清', arrears, oldP.id, s.id, tr.storeName + '转让前欠款结清');
    s.arrears = 0; s.arrearsSinceDay = 0; frCloseDisputes(st, s.id);
  }
  try { GAME.mut.money.earn(serviceFee, '加盟店转让撮合费收入'); } catch (e) {}
  frLedger(st, '转让撮合费', serviceFee, oldP.id, s.id, tr.storeName + '转让给' + buyerName + '·转让价' + frMoney(price));
  /* 买家接手：新合同承接剩余期限，保证金专户原样转到新加盟商名下，门店照常营业 */
  var buyerCand = frMakeLead(st, s.city, '加盟店转让', {});
  buyerCand.name = buyerName; buyerCand.zone = s.zone; buyerCand.state = '已签约'; buyerCand.funds = funds;
  st.seq++;
  var newP = {
    id: 'FRP' + st.seq, candId: buyerCand.id, contractId: 'FR-HT-' + st.seq, signedDay: frDay(),
    termYears: oldP.termYears, city: oldP.city, zone: oldP.zone, tier: oldP.tier,
    fee: 0, deposit: oldP.deposit, disclose: '如实', stage: '已开业', siteScore: oldP.siteScore, siteAttempts: 0,
    fitoutEndDay: 0, fitoutFails: 0, trainFails: 0, state: '履约中', storeId: s.id,
    abilityK: (typeof opts.abilityK === 'number') ? Math.max(0.75, Math.min(1.25, opts.abilityK)) : oldP.abilityK,
    terminatedDay: 0, deepVerdict: '', contractEndDay: oldP.contractEndDay, renewCount: oldP.renewCount || 0,
    lastRenewDay: 0, renewWarnedFor: 0, contractState: '', protectionScope: oldP.protectionScope,
    regionWaivers: (oldP.regionWaivers || []).slice(), unopenedWarnedFor: 0, expirySettlement: null,
    satisfaction: 60, renewIntent: 50, agentId: '', conferenceCount: 0, transferFrom: oldP.id,
  };
  st.deposits[newP.id] = (typeof st.deposits[oldP.id] === 'number') ? st.deposits[oldP.id] : 0;
  st.deposits[oldP.id] = 0;
  oldP.state = '已转让'; oldP.stage = '已终止'; oldP.terminatedDay = frDay();
  st.partners.push(newP);
  s.partnerId = newP.id; s.partnerName = buyerName;
  s.estRev = frEstRevFor(newP, s); s.lastRev = s.estRev;
  tr.state = '已成交'; tr.buyerName = buyerName; tr.dealPrice = price; tr.serviceFee = serviceFee; tr.dealDay = frDay();
  var negoRounds = (tr.negotiation && tr.negotiation.state === '议价中') ? tr.negotiation.round : 0;
  if (negoRounds) { tr.negotiation.state = '已成交'; tr.negotiation.dealPrice = price; tr.negotiation.note = '谈了 ' + negoRounds + ' 轮，' + frMoney(price) + ' 成交'; }
  tr.note = buyerName + '接手，转让价 ' + frMoney(price) + (negoRounds ? '（议价 ' + negoRounds + ' 轮谈定的，挂牌价 ' + frMoney(tr.askPrice) + '）' : '') + (arrears ? '，其中 ' + frMoney(arrears) + ' 先结清了欠款' : '') + '；门店照常营业，合同期限和保证金一并转过去';
  frFeed(s.name + '转让成交，' + buyerName + '接手', tr.note + '；公司收撮合费 ' + frMoney(serviceFee));
  frBump(); frEmit('transferDeal', { transfer: tr, partner: newP, serviceFee: serviceFee });
  return { ok: true, transfer: tr, store: s, partner: newP, price: price, serviceFee: serviceFee, arrearsSettled: arrears };
}
function franchiseBuyTransfer(transferId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var tr = frTransferById(st, transferId);
  if (!tr) return { ok: false, reason: '这单转让不存在' };
  if (tr.state !== '挂牌中') return { ok: false, reason: '这单转让已经' + tr.state + '，接不了' };
  if (tr.negotiation && tr.negotiation.state === '议价中') {
    return { ok: false, reason: tr.negotiation.buyerName + '正在跟卖家谈价，先把这场谈完，或者让他离场再换买家' };
  }
  var r = frResolveStorePartner(tr.storeId);
  var s = r.store, oldP = r.partner;
  if (!s || !oldP || s.state !== '营业中') return { ok: false, reason: '这家店眼下不在营业，转让先停一停' };
  var price = (typeof opts.price === 'number' && opts.price > 0) ? Math.round(opts.price) : tr.askPrice;
  if (price < tr.valuation * 0.5) return { ok: false, reason: '出价 ' + frMoney(price) + ' 不到估值的一半，卖家不会答应' };
  var buyerName = opts.buyerName || FR_NAMES[frHash(tr.id + '|buyer') % FR_NAMES.length];
  var funds = (typeof opts.funds === 'number') ? opts.funds : price + (st.deposits[oldP.id] || 0);
  return frSettleTransfer(st, tr, price, buyerName, funds, opts);
}
/* ---- v2.45 转让议价：请买家来看店，逐轮出价、卖家还价 ----
 * 卖家心里有个底线（挂牌价的八成四到九成二之间，挂牌时就定死，
 * 换买家也不变）；出价够到底线卖家就点头，不够就往中间让一步还价；
 * 出价不到估值一半、或者谈满轮数还没谈拢，买家离场，挂牌还在，
 * 店还是卖家的，公司一分钱不收。谈成才走 frSettleTransfer 真结算。 */
function frSellerFloor(tr) {
  var span = Math.round((FR_PARAMS.transferFloorMaxRatio - FR_PARAMS.transferFloorMinRatio) * 100);
  var ratio = FR_PARAMS.transferFloorMinRatio + (frHash(tr.id + '|floor') % (span + 1)) / 100;
  var floor = Math.round(tr.askPrice * ratio / 1000) * 1000;
  return Math.max(Math.ceil(tr.valuation * 0.5 / 1000) * 1000, Math.min(tr.askPrice, floor));
}
function franchiseStartTransferNegotiation(transferId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var tr = frTransferById(st, transferId);
  if (!tr) return { ok: false, reason: '这单转让不存在' };
  if (tr.state !== '挂牌中') return { ok: false, reason: '这单转让已经' + tr.state + '，没法再谈价' };
  if (tr.negotiation && tr.negotiation.state === '议价中') {
    return { ok: false, reason: tr.negotiation.buyerName + '正在跟卖家谈价，先把这场谈完' };
  }
  var r = frResolveStorePartner(tr.storeId);
  if (!r.store || !r.partner || r.store.state !== '营业中') return { ok: false, reason: '这家店眼下不在营业，转让先停一停' };
  tr.negotiationCount = (tr.negotiationCount || 0) + 1;
  var buyerName = opts.buyerName || FR_NAMES[frHash(tr.id + '|buyer|' + tr.negotiationCount) % FR_NAMES.length];
  var funds = (typeof opts.funds === 'number' && opts.funds > 0) ? Math.round(opts.funds)
    : Math.round(tr.askPrice * 1.1 / 1000) * 1000 + frTransferFee(tr.askPrice);
  tr.negotiation = {
    state: '议价中', buyerName: buyerName, buyerFunds: funds,
    abilityK: (typeof opts.abilityK === 'number') ? opts.abilityK : null,
    floor: frSellerFloor(tr), currentAsk: tr.askPrice, lastOffer: 0, counter: 0,
    round: 0, maxRounds: FR_PARAMS.transferNegotiateMaxRounds,
    startDay: frDay(), dealPrice: 0, history: [],
    note: buyerName + '来看过店了，卖家开价 ' + frMoney(tr.askPrice) + '，就等买家出价',
  };
  frFeed(tr.storeName + '有人来看店谈转让', tr.negotiation.note + '；谈成公司才收撮合费，谈崩不收费');
  frBump(); frEmit('transferNegotiateStart', { transfer: tr, negotiation: tr.negotiation });
  return { ok: true, transfer: tr, negotiation: tr.negotiation };
}
function frBreakNegotiation(st, tr, note) {
  var nego = tr.negotiation;
  nego.state = '已破裂'; nego.note = note;
  frFeed(tr.storeName + '的转让没谈拢', note + '；挂牌还在，店还是' + tr.sellerName + '自己开，公司没收撮合费');
  frBump(); frEmit('transferNegotiateBreak', { transfer: tr, negotiation: nego });
  return { ok: true, transfer: tr, negotiation: nego, broken: true };
}
function franchiseTransferOffer(transferId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var tr = frTransferById(st, transferId);
  if (!tr) return { ok: false, reason: '这单转让不存在' };
  if (tr.state !== '挂牌中') return { ok: false, reason: '这单转让已经' + tr.state + '，没法再谈价' };
  var nego = tr.negotiation;
  if (!nego || nego.state !== '议价中') return { ok: false, reason: '还没请买家来谈价，先请一位买家来看店' };
  var price = (typeof opts.price === 'number' && opts.price > 0) ? Math.round(opts.price) : 0;
  if (!price) return { ok: false, reason: '买家得先报个价' };
  if (nego.lastOffer && price <= nego.lastOffer) {
    return { ok: false, reason: '买家上一轮已经出到 ' + frMoney(nego.lastOffer) + ' 了，这一轮得出得更高，卖家才肯接着谈' };
  }
  price = Math.min(price, nego.currentAsk); // 卖家已经开到这个价，买家不用多付
  if (nego.buyerFunds < price + frTransferFee(price)) {
    return { ok: false, reason: nego.buyerName + '能拿出的钱不够付 ' + frMoney(price) + ' 加撮合费，这一轮出价不算数' };
  }
  var prevOffer = nego.lastOffer;
  nego.round++; nego.lastOffer = price;
  if (price < tr.valuation * 0.5) {
    nego.history.push({ round: nego.round, day: frDay(), offer: price, counter: 0, note: '出价不到估值的一半，卖家不谈了' });
    return frBreakNegotiation(st, tr, nego.buyerName + '只出 ' + frMoney(price) + '，不到估值的一半，' + tr.sellerName + '不谈了，买家离场');
  }
  if (price >= nego.floor) {
    nego.history.push({ round: nego.round, day: frDay(), offer: price, counter: 0, note: '卖家点头了' });
    var deal = frSettleTransfer(st, tr, price, nego.buyerName, nego.buyerFunds, { abilityK: nego.abilityK });
    if (!deal.ok) { nego.round--; nego.lastOffer = prevOffer; nego.history.pop(); return deal; }
    deal.negotiation = nego; deal.rounds = nego.round;
    return deal;
  }
  if (nego.round >= nego.maxRounds) {
    nego.history.push({ round: nego.round, day: frDay(), offer: price, counter: 0, note: '谈满了轮数还没谈拢' });
    return frBreakNegotiation(st, tr, '谈了 ' + nego.round + ' 轮，买家最高出到 ' + frMoney(price) + '，卖家还是不点头，' + nego.buyerName + '离场了');
  }
  var counter = Math.max(nego.floor, Math.ceil((price + nego.currentAsk) / 2 / 1000) * 1000);
  nego.counter = counter; nego.currentAsk = counter;
  nego.history.push({ round: nego.round, day: frDay(), offer: price, counter: counter, note: '卖家还价 ' + frMoney(counter) });
  nego.note = '第 ' + nego.round + ' 轮：买家出 ' + frMoney(price) + '，卖家还价 ' + frMoney(counter) + '；还能谈 ' + (nego.maxRounds - nego.round) + ' 轮';
  frFeed(tr.storeName + '转让议价第 ' + nego.round + ' 轮', nego.note);
  frBump(); frEmit('transferOffer', { transfer: tr, negotiation: nego, offer: price, counter: counter });
  return { ok: true, transfer: tr, negotiation: nego, offer: price, counter: counter, round: nego.round, roundsLeft: nego.maxRounds - nego.round };
}
function franchiseAcceptTransferCounter(transferId) {
  var st = franchiseState();
  var tr = frTransferById(st, transferId);
  if (!tr) return { ok: false, reason: '这单转让不存在' };
  if (tr.state !== '挂牌中') return { ok: false, reason: '这单转让已经' + tr.state + '，没法再谈价' };
  var nego = tr.negotiation;
  if (!nego || nego.state !== '议价中') return { ok: false, reason: '眼下没有正在谈的买家' };
  if (!nego.counter) return { ok: false, reason: '卖家还没还过价，买家先出个价，或者按挂牌价 ' + frMoney(tr.askPrice) + ' 成交' };
  var price = nego.counter;
  if (nego.buyerFunds < price + frTransferFee(price)) {
    return { ok: false, reason: nego.buyerName + '能拿出的钱不够付卖家的还价 ' + frMoney(price) + ' 加撮合费，谈不下去了' };
  }
  nego.history.push({ round: nego.round, day: frDay(), offer: price, counter: 0, note: '买家接受卖家的还价' });
  var deal = frSettleTransfer(st, tr, price, nego.buyerName, nego.buyerFunds, { abilityK: nego.abilityK });
  if (!deal.ok) { nego.history.pop(); return deal; }
  deal.negotiation = nego; deal.rounds = nego.round;
  return deal;
}
function franchiseBreakTransferNegotiation(transferId) {
  var st = franchiseState();
  var tr = frTransferById(st, transferId);
  if (!tr) return { ok: false, reason: '这单转让不存在' };
  var nego = tr.negotiation;
  if (!nego || nego.state !== '议价中') return { ok: false, reason: '眼下没有正在谈的买家，不用送客' };
  return frBreakNegotiation(st, tr, nego.buyerName + '先不谈了，离场再看看');
}
function franchiseCancelTransfer(transferId) {
  var st = franchiseState();
  var tr = null; st.transfers.forEach(function (x) { if (x.id === transferId) tr = x; });
  if (!tr) return { ok: false, reason: '这单转让不存在' };
  if (tr.state !== '挂牌中') return { ok: false, reason: '这单转让已经' + tr.state + '，不用下架' };
  if (tr.negotiation && tr.negotiation.state === '议价中') {
    tr.negotiation.state = '已破裂';
    tr.negotiation.note = '卖家撤下挂牌，' + tr.negotiation.buyerName + '白谈了，离场了';
  }
  tr.state = '已下架'; tr.note = '卖家撤下挂牌，店还是自己接着开，没收撮合费';
  frFeed(tr.storeName + '的转让挂牌撤下了', tr.note);
  frBump(); frEmit('transferCancel', { transfer: tr });
  return { ok: true, transfer: tr };
}
function franchiseTransferList() { return franchiseState().transfers.slice(); }
/* v2.44 日推进：大会到日子召开、转让挂牌到期下架、代理到期退出 */
function frV244DayTick(st, cursor) {
  st.conferences.forEach(function (conf) {
    if (conf.state === '筹备中' && cursor >= conf.holdDay) frHoldConference(st, conf, cursor);
  });
  st.transfers.forEach(function (tr) {
    if (tr.state === '挂牌中' && cursor > tr.expireDay) {
      if (tr.negotiation && tr.negotiation.state === '议价中') {
        tr.negotiation.state = '已破裂';
        tr.negotiation.note = '挂牌到期下架，还没谈拢，' + tr.negotiation.buyerName + '离场了';
      }
      tr.state = '已下架'; tr.note = '挂了 ' + FR_PARAMS.transferListDays + ' 天没人接，下架了；店还是卖家自己开，没收撮合费';
      frFeed(tr.storeName + '转让挂牌到期下架', tr.note);
      frEmit('transferExpire', { transfer: tr });
    }
  });
  st.agents.forEach(function (agent) {
    if (agent.state === '合作中' && cursor > agent.endDay) {
      agent.state = '已到期'; agent.exitDay = cursor;
      agent.exitNote = '合作期满，他发展的加盟店改由公司直管，之后不再分成；要续合作重新设代理';
      frFeed('区域代理' + agent.name + '合作到期', agent.exitNote);
      frEmit('agentExpire', { agent: agent });
    }
  });
}

/* ================= 派生读数（GAME.sel.franchise*） ================= */
function franchiseEnabled() { return franchiseState().enabled; }
function franchiseOpenCities() {
  var st = franchiseState();
  if (!st.enabled || st.paused) return [];
  return FR_PARAMS.phase1Cities.filter(function (c) { return frKitchenCovered(c); });
}
function franchiseStoreCount(city) {
  var st = franchiseState();
  return st.stores.filter(function (s) { return s.state === '营业中' && (!city || s.city === city); }).length;
}
function franchiseMonthlyIncome() {
  var st = franchiseState();
  var keys = Object.keys(st.settlements).sort();
  if (!keys.length) return 0;
  var last = st.settlements[keys[keys.length - 1]];
  return last.rows.reduce(function (n, r) { return n + (typeof r.paid === 'number' ? r.paid : r.royalty + r.supply); }, 0);
}
function franchiseBrandExposure() {
  var st = franchiseState();
  var direct = frDirectCount(), fr = st.stores.length;
  return (direct + fr) ? Math.round(fr / (direct + fr) * 1000) / 1000 : 0;
}
/* 同商圈分流（§10）：同城同商圈（zone）营业中加盟店连乘，单家 0.94、督导期 0.92；
 * 本函数不自带下限——下限与 rival 共享，在合并口径 franchiseCombinedFactor 处钳制。 */
function franchisePressure(store) {
  if (!store) return 1;
  var st = franchiseState();
  if (!st.enabled || !st.stores.length) return 1;
  var day = frDay(), f = 1, hit = false;
  st.stores.forEach(function (s) {
    if (s.state !== '营业中') return;
    if (store.city && s.city !== store.city) return;
    if (store.zone && s.zone && store.zone !== s.zone) return;
    hit = true;
    f *= (day <= s.superviseUntil) ? FR_PARAMS.pressureSupervise : FR_PARAMS.pressurePerStore;
  });
  return hit ? Math.round(f * 10000) / 10000 : 1;
}
/* 合并口径（SIM 注入口用，规格见 SPLICE）：rivalRaw 为未钳制的竞争压力连乘积，
 * 与 franchisePressure 连乘后共享同一下限 0.72（不是各享一个下限）。 */
function franchiseCombinedFactor(store, rivalRaw) {
  var r = (typeof rivalRaw === 'number') ? rivalRaw : 1;
  var combined = r * franchisePressure(store);
  return Math.round(Math.max(FR_PARAMS.pressureFloor, combined) * 10000) / 10000;
}
function franchiseDiversionLoss() { // 台账对照：估算被加盟店分走的直营营业额（月）
  var st = franchiseState();
  var loss = 0;
  st.stores.forEach(function (s) { if (s.state === '营业中') loss += Math.round(s.lastRev * 0.35); }); // 分流来源估算（对照展示口径）
  return loss;
}
function franchiseMapMarkers() { // 地图第三标记数据口（渲染补丁见 SPLICE：菱形、金边蓝心）
  var st = franchiseState();
  return st.stores.map(function (s) {
    return { id: s.id, kind: 'franchise', name: s.name, city: s.city, zone: s.zone, partnerName: s.partnerName, openDay: s.openDay, lastScore: s.inspectCount ? s.inspectAvg : null, state: s.state, shape: 'diamond', stroke: '#C9A227', fill: '#2E6FB7' };
  });
}

/* ================= 日推进（幂等；月结按月份变化触发，§12.1） ================= */
function franchiseDayTick(day) {
  var st = franchiseState();
  if (typeof day !== 'number') day = frDay();
  if (st._day < 0) { frPollApproval(st); st.candidates.forEach(function (c) { frPollDeep(c, day); frCompleteDeepIfDue(c, day); frPollDeep(c, day); }); st._day = day; st._monthKey = frMonthKey(day); return st; }
  if (day <= st._day) return st;
  var cursor = st._day;
  while (cursor < day) {
    cursor++;
    frPollApproval(st);
    if (st.enabled && !st.filed && cursor >= st.openDay + FR_PARAMS.fileDays) {
      st.filed = true; st.filedDay = cursor;
      frFeed('特许经营备案办完了', '从今天起可以正式签加盟合同了');
    }
    /* 法务审批链推进：批下来的单到日子下单扣费、驳回落地、报告到期送复核、复核批过生效 */
    st.candidates.forEach(function (c) { frPollDeep(c, cursor); frCompleteDeepIfDue(c, cursor); frPollDeep(c, cursor); });
    st.stores.forEach(function (s) { // 停业整顿期满自动复业（v2.19）
      if (s.state === '停业整顿' && s.suspendUntil > 0 && cursor >= s.suspendUntil) {
        s.state = '营业中'; s.disposition = frOpenRectifyTasks(s).length ? '整改' : ''; s.suspendUntil = 0;
        var p = frPartner(s.partnerId);
        if (p && p.state === '停业整顿') p.state = frOpenRectifyTasks(s).length ? '整改中' : '履约中';
        frFeed(s.name + '整顿期满，重新开门营业', frOpenRectifyTasks(s).length ? '没改完的整改还要接着改，改完马上复检' : '复业后督导会多盯一阵');
      }
    });
    /* v2.29：辅导到期、整改逾期、合同到期窗口与自然退出，逐日推进 */
    st.stores.slice().forEach(function (s) { frCompleteCoachIfDue(st, s, cursor); frCompleteHelpIfDue(st, s, cursor); frCompleteOpeningSupervisionIfDue(st, s, cursor); frRectifyDayTick(st, s, cursor); });
    st.partners.slice().forEach(function (p) { frContractDayTick(st, p, cursor); });
    frV244DayTick(st, cursor); // v2.44 大会召开/转让到期下架/代理到期
    var mk = frMonthKey(cursor);
    if (st._monthKey && mk !== st._monthKey && st.enabled && st.stores.some(function (s) { return s.state === '营业中'; })) {
      franchiseSettleMonth(st._monthKey); // 结算刚结束的那个月
    }
    st._monthKey = mk;
  }
  st._day = day;
  return st;
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function franchiseInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.franchiseEnabled) {
      GAME.sel.franchiseEnabled = franchiseEnabled;
      GAME.sel.franchiseOpenCities = franchiseOpenCities;
      GAME.sel.franchiseStoreCount = franchiseStoreCount;
      GAME.sel.franchiseBrandStoreCount = function (brandId) {
        return franchiseState().stores.filter(function (s) {
          return s && s.state !== '已摘牌' && !s.terminatedDay && (s.brandId || 'main') === (brandId || 'main');
        }).length;
      };
      GAME.sel.franchiseMonthlyIncome = franchiseMonthlyIncome;
      GAME.sel.franchiseBrandExposure = franchiseBrandExposure;
      GAME.sel.franchisePressure = franchisePressure;
      GAME.sel.franchiseCombinedFactor = franchiseCombinedFactor;
      GAME.sel.franchiseGates = frGates;
      GAME.sel.franchiseMapMarkers = franchiseMapMarkers;
      GAME.sel.franchiseDeepPending = franchiseDeepPending;
    }
    if (GAME.sel) { // v2.29 只读口（老拼接里已有 franchise 时也补齐）
      if (!GAME.sel.franchiseInspectHistory) GAME.sel.franchiseInspectHistory = franchiseInspectHistory;
      if (!GAME.sel.franchiseContractStatus) GAME.sel.franchiseContractStatus = franchiseContractStatus;
      if (!GAME.sel.franchiseRegionConflicts) GAME.sel.franchiseRegionConflicts = franchiseRegionConflicts;
      /* v2.45 只读口：议程清单与能设代理的城市清单 */
      if (!GAME.sel.franchiseConferenceAgendaOptions) GAME.sel.franchiseConferenceAgendaOptions = franchiseConferenceAgendaOptions;
      if (!GAME.sel.franchiseAgentCityOptions) GAME.sel.franchiseAgentCityOptions = franchiseAgentCityOptions;
      if (!GAME.sel.franchiseLeadBrandOptions) GAME.sel.franchiseLeadBrandOptions = franchiseLeadBrandOptions;
      if (!GAME.sel.franchiseHelpPlan) GAME.sel.franchiseHelpPlan = franchiseHelpPlan; // v2.83 帮扶预检只读口
      if (!GAME.sel.franchiseRecruitAppeal) GAME.sel.franchiseRecruitAppeal = franchiseRecruitAppeal; // v3.14 招募吸引力只读口
      if (!GAME.sel.franchiseNearCard) GAME.sel.franchiseNearCard = franchiseNearCard; // v3.14 近况卡只读口
    }
    if (GAME.mut) {
      if (!GAME.mut.franchise) GAME.mut.franchise = {};
      var mf = GAME.mut.franchise;
      var actions = {
        openFranchise: franchiseOpen, fileRecord: function () { var st = franchiseState(); if (st.enabled && frDay() >= st.openDay + FR_PARAMS.fileDays) { st.filed = true; st.filedDay = frDay(); } return st.filed; },
        openQuota: franchiseOpenQuota, checkCandidate: franchiseCheckCandidate, rejectCandidate: franchiseRejectCandidate, interview: franchiseInterview,
        deepApprove: franchiseDeepApprove, deepReject: franchiseDeepReject,
        setDisclosure: franchiseSetDisclosure, signContract: franchiseSignContract, approveSite: franchiseApproveSite,
        acceptFitout: franchiseAcceptFitout, completeTraining: franchiseCompleteTraining, openStore: franchiseOpenStore,
        inspect: franchiseInspect, penalize: franchisePenalize,
        suspendStore: franchiseSuspendStore, terminate: franchiseTerminate, collectArrears: franchiseCollectArrears,
        settleMonth: franchiseSettleMonth,
        /* v2.29 深水区动作 */
        coachStore: franchiseCoachStore, reinspect: franchiseReinspect,
        helpStore: franchiseHelpStore, helpPlan: franchiseHelpPlan, // v2.83 临时帮扶
        inspectHistory: franchiseInspectHistory, renewContract: franchiseRenewContract,
        settleUnopenedExpiry: function (id) { return franchiseSettleUnopenedExpiry(frPartner(id), frDay()); },
        contractStatus: franchiseContractStatus,
        checkRegionConflict: franchiseCheckRegionConflict,
        resolveRegionConflict: franchiseResolveRegionConflict,
        regionConflicts: franchiseRegionConflicts,
        /* v2.44 大会/区域代理/转让 */
        planConference: franchisePlanConference, cancelConference: franchiseCancelConference,
        conferenceStatus: franchiseConferenceStatus,
        appointAgent: franchiseAppointAgent, agentRecruit: franchiseAgentRecruit,
        assessAgent: franchiseAssessAgent, exitAgent: franchiseExitAgent, agentList: franchiseAgentList,
        transferValuation: franchiseTransferValuation, listTransfer: franchiseListTransfer,
        buyTransfer: franchiseBuyTransfer, cancelTransfer: franchiseCancelTransfer, transferList: franchiseTransferList,
        /* v2.45 议程/城市清单与转让议价 */
        conferenceAgendaOptions: franchiseConferenceAgendaOptions,
        agentCityOptions: franchiseAgentCityOptions,
        startTransferNegotiation: franchiseStartTransferNegotiation,
        transferOffer: franchiseTransferOffer,
        acceptTransferCounter: franchiseAcceptTransferCounter,
        breakTransferNegotiation: franchiseBreakTransferNegotiation,
        /* v2.48 线索选招牌 */
        setLeadBrand: franchiseSetLeadBrand, leadBrandOptions: franchiseLeadBrandOptions,
        /* v3.14 三项审核 / 双人培训 / 开业督导 / 近况 */
        reviewCandidate: franchiseReviewCandidate, trainTeam: franchiseTrainTeam,
        dispatchOpeningSupervision: franchiseDispatchOpeningSupervision,
        recruitAppeal: franchiseRecruitAppeal, nearCard: franchiseNearCard,
      };
      Object.keys(actions).forEach(function (k) { if (!mf[k]) mf[k] = actions[k]; });
    }
    return true;
  } catch (e) { return false; }
}
franchiseInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { franchiseDayTick(frDay()); } catch (e) {} });
  }
} catch (e) {}
var FRANCHISE = { PARAMS: FR_PARAMS, state: franchiseState, restore: franchiseRestore, gates: frGates, dayTick: franchiseDayTick, settleMonth: franchiseSettleMonth, pressure: franchisePressure, combinedFactor: franchiseCombinedFactor, centerHome: null };
FRANCHISE_READY = true;

/* ================= 界面：战略数据中心「加盟事业」模块（§14） =================
 * 门槛逐项亮灯 / 候选档案 / 加盟台账对照（分流损失 vs 权利金+供货实收）。
 * 文案只写游戏世界的事；加盟店营业额称「加盟店月报数」。 */
function franchiseGateHTML() {
  var gates = frGates(FR_PARAMS.phase1Cities[0]);
  return gates.map(function (g) {
    return '<div class="kvR"><span>' + (g.ok ? '🟢' : '⚪') + ' ' + g.label + '</span><b>' + g.detail + '</b></div>';
  }).join('');
}
function frToast(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
function frBtn(act, id, label) {
  return '<button class="actBtn" data-fr-act="' + act + '" data-fr-id="' + id + '" style="margin:4px 6px 0 0;min-height:44px">' + label + '</button>';
}
function frCandRowHTML(c, st) {
  var tier = frTierOf(c.city);
  /* 只有法务复核批过的结论才展示、才挂钩签约条件；复核中的报告先不露结论 */
  var rep = (c.deepState === '已出报告' && c.deepReport) ? c.deepReport : null;
  var fee = FR_PARAMS.fee[tier] - (rep ? (rep.feeDiscount || 0) : 0);
  var dep = FR_PARAMS.deposit[tier] + (rep ? (rep.depositExtra || 0) : 0);
  var deepText = c.deepState === '法务审批中'
    ? ' · 细查申请在法务合规中心等批，预计 ' + frFmtDate(c.deepApprReadyDay) + ' 起能批，批下来才扣 ' + frMoney(FR_PARAMS.checkDeep) + ' 下单' + (c.deepNote ? '（' + c.deepNote + '）' : '')
    : c.deepState === '查证中'
      ? ' · 第三方细查中，预计 ' + frFmtDate(c.deepDueDay) + ' 出报告，报告到后还要法务复核，复核过之前先不签约'
      : c.deepState === '待法务复核'
        ? ' · 细查报告到了，法务正在复核，预计 ' + frFmtDate(c.deepReviewReadyDay) + ' 起能在法务合规中心批复核，复核过之前结论不算数、先不签约'
        : (c.deepNote ? ' · ' + c.deepNote : '');
  var h = '<div class="kvR"><span>' + c.name + ' · ' + c.city + c.zone + ' · ' + c.state +
    (c.source ? ' · ' + c.source + '带来的' : '') +
    ' · 想挂「' + (c.brandName || '行无疆') + '」的招牌' + '</span><b>能投 ' + frMoney(c.funds) +
    ' · 做过 ' + c.exp + ' 分经验 · 本地熟 ' + c.local + ' 分 · 守规矩 ' + c.discipline + ' 分' +
    (c.checked ? ' · 已核验：' + c.checkNote : ' · 还没核验') +
    deepText +
    (rep ? ' · ' + rep.text : '') +
    (c.interviewGrade ? ' · 面谈评级 ' + c.interviewGrade : ' · 还没面谈') +
    (c.review ? ' · 三项审核：资金实力 ' + c.review.fundsScore + ' 分、从业经验 ' + c.review.expScore + ' 分、选址 ' + c.review.siteScore + ' 分，合计 ' + c.review.total + ' 分，' + (c.review.pass ? '过线了' : '没过线，先不签') : ' · 还没做三项审核') +
    ' · ' + (c.disclose === '如实' ? '按如实披露谈' : c.disclose + '披露') + '</b></div><div>';
  if (!c.checked) h += frBtn('check', c.id, '花 ' + frMoney(FR_PARAMS.checkBasic) + ' 查他的底细');
  if (c.checked >= 1 && !c.deepState) h += frBtn('deepCheck', c.id, '请第三方细查：先送法务审批，批下来花 ' + frMoney(FR_PARAMS.checkDeep) + '，' + FR_PARAMS.checkDeepDays + ' 天出报告，查他的钱是不是真的、以前开店怎么样、有没有纠纷');
  h += frBtn('interview', c.id, c.interviewGrade ? '再约他面谈一次' : '约他面谈，评个级');
  h += frBtn('disclose', c.id, '按如实披露谈：投资和回本照实说');
  h += frBtn('review', c.id, '做三项审核：资金实力、从业经验、选址都过线才能签');
  if (c.deepState === '法务审批中') {
    h += frBtn('sign', c.id, '签加盟合同（细查还在法务等批，先不签）');
  } else if (c.deepState === '查证中') {
    h += frBtn('sign', c.id, '签加盟合同（等细查报告到了再签）');
  } else if (c.deepState === '待法务复核') {
    h += frBtn('sign', c.id, '签加盟合同（等法务复核批过再签）');
  } else {
    h += frBtn('sign', c.id, (st.filed ? '签加盟合同' : '签加盟合同（备案办完才能签）') + '：加盟费 ' + frMoney(fee) + ' + 保证金 ' + frMoney(dep) +
      (rep && rep.depositExtra ? '（含加收的 ' + frMoney(rep.depositExtra) + '）' : '') +
      (rep && rep.feeDiscount ? '（已优惠 ' + frMoney(rep.feeDiscount) + '）' : ''));
  }
  if (rep) h += frBtn('reject', c.id, '婉拒他，这个风险不接');
  var leadBrands = franchiseLeadBrandOptions(c.id);
  if (leadBrands.length > 1) {
    h += '<div style="margin-top:4px"><span style="font-size:12.5px;font-weight:700;color:var(--mut)">他签约挂哪块招牌</span> ' +
      leadBrands.map(function (b) {
        return b.selected
          ? '<button class="actBtn" disabled style="min-height:44px;opacity:.65">已选「' + b.brandName + '」</button>'
          : frBtn('leadBrand', c.id + ':' + b.brandId, '改挂「' + b.brandName + '」的招牌');
      }).join('') + '</div>';
  }
  return h + '</div>';
}
function frPartnerRowHTML(p) {
  var c = frCand(p.candId);
  var stageText = { '选址审核': '等着审选址点位', '装修验收': '装修中，等验收', '培训考核': '培训中，等考核', '待开业': '培训过了，等开业' }[p.stage] || p.stage;
  var h = '<div class="kvR"><span>' + (c ? c.name : '加盟商') + ' · ' + p.city + p.zone + ' · ' + stageText +
    (p.brandId && p.brandId !== 'main' ? ' · 挂「' + p.brandName + '」的招牌' : '') + '</span><b>合同 ' + p.contractId +
    ' · 合同到' + frFmtDate(p.contractEndDay) + '到期' + (p.contractState === '宽限期' ? '（已到期，在宽限期里，宽限内不开业就了结）' : '，到期还没开业的话宽限 ' + FR_PARAMS.renewGraceDays + ' 天后了结') +
    (p.siteScore != null ? ' · 选址 ' + p.siteScore + ' 分' : '') +
    (p.stage === '装修验收' && p.fitoutEndDay ? ' · 预计 ' + frFmtDate(p.fitoutEndDay) + ' 装修完' : '') +
    (p.fitoutFails ? ' · 装修验收没过 ' + p.fitoutFails + ' 次' : '') +
    (p.trainFails ? ' · 培训考核没过 ' + p.trainFails + ' 次' : '') +
    (p.stage === '培训考核' && p.teamTrain
      ? ' · 店长' + (p.teamTrain.manager ? '考核 ' + p.teamTrain.manager.score + ' 分' + (p.teamTrain.manager.pass ? '（通过）' : '（没过线，补练再考）') : '还没考') +
        ' · 厨师' + (p.teamTrain.chef ? '考核 ' + p.teamTrain.chef.score + ' 分' + (p.teamTrain.chef.pass ? '（通过）' : '（没过线，补练再考）') : '还没考')
      : '') + '</b></div><div>';
  if (p.stage === '选址审核') h += frBtn('site', p.id, '审他的选址点位（' + FR_PARAMS.sitePass + ' 分过线）');
  if (p.stage === '装修验收') {
    h += frBtn('fitoutPass', p.id, '装修验收通过，送去培训');
    h += frBtn('fitoutFail', p.id, '验收不通过，退回整改');
  }
  if (p.stage === '培训考核') {
    if (!p.teamTrain || !p.teamTrain.manager || !p.teamTrain.manager.pass) h += frBtn('trainManager', p.id, '店长培训考核（管经营，' + FR_PARAMS.teamTrain.managerPass + ' 分过线）');
    if (!p.teamTrain || !p.teamTrain.chef || !p.teamTrain.chef.pass) h += frBtn('trainChef', p.id, '厨师培训考核（管出品，' + FR_PARAMS.teamTrain.chefPass + ' 分过线）');
    h += frBtn('trainPass', p.id, '培训考核通过，准备开业');
    h += frBtn('trainFail', p.id, '考核不通过，再练一次');
  }
  if (p.stage === '待开业') h += frBtn('openStore', p.id, '正式开业，挂牌营业');
  return h + '</div>';
}
function frStoreRowHTML(s) {
  var p = frPartner(s.partnerId);
  var stateText = s.state === '停业整顿' ? '停业整顿中，' + frFmtDate(s.suspendUntil) + '复业'
    : s.state === '已摘牌' ? (s.disposition === '合同到期' ? '合同到期，已退出加盟' : '已解约摘牌') : '营业中';
  var lastInsp = (s.inspectHistory && s.inspectHistory.length) ? s.inspectHistory[s.inspectHistory.length - 1] : null;
  var openTasks = frOpenRectifyTasks(s);
  var coach = frCoachActive(s);
  var help = frHelpActive(s);
  var h = '<div class="kvR"><span>' + s.name + '（' + s.partnerName + '）· ' + stateText + '</span><b>加盟店月报数 ' + frMoney(s.lastRev) +
    (s.inspectCount ? ' · 最近巡店均分 ' + s.inspectAvg : ' · 还没巡过店') +
    (lastInsp ? ' · 上次巡店 ' + lastInsp.score + ' 分（' + lastInsp.dimensions.map(function (d) { return d.label + ' ' + d.score + '/' + d.max; }).join('、') + '）' : '') +
    (s.disposition && s.state === '营业中' ? ' · 上次处置：' + s.disposition : '') +
    (coach ? ' · ' + coach.label + '进行中，到' + frFmtDate(coach.endDay) + '结束' : '') +
    (help ? ' · 临时帮扶进行中，临时人手在店里、周边在发券，到' + frFmtDate(help.endDay) + '结束' : '') +
    (frOpeningSupervisionActive(s) ? ' · 开业督导驻店中，到' + frFmtDate(s.openingSupervision.endDay) + '结束' : '') +
    (s.warnNote ? ' · ' + s.warnNote : '') +
    (p ? ' · 合同到' + frFmtDate(p.contractEndDay) + '到期' + (p.contractState === '宽限期' ? '（已到期，在宽限期里）' : '') + ' · 保护范围「' + p.protectionScope + '」' : '') +
    (s.arrears > 0 ? ' · 欠款 ' + frMoney(s.arrears) + '（自 ' + frFmtDate(s.arrearsSinceDay) + ' 起）' : '') +
    (p ? ' · 加盟商满意度 ' + p.satisfaction + ' 分 · 续约意愿 ' + p.renewIntent + ' 分' : '') + '</b></div>';
  if (openTasks.length && s.state !== '已摘牌') {
    h += openTasks.map(function (t) {
      return '<div class="kvR"><span>' + (t.state === '已逾期' ? '逾期未改：' : '待整改：') + t.title + '</span><b>限期到' + frFmtDate(t.dueDay) + '</b></div>';
    }).join('');
  }
  h += '<div>';
  if (s.state === '营业中') {
    h += frBtn('inspect', s.id, '派人巡店打分');
    if (openTasks.length) h += frBtn('reinspect', s.id, '整改复检，改好了销项');
    if (!coach) {
      h += frBtn('coachRemote', s.id, '远程辅导 ' + FR_PARAMS.coach.remote.days + ' 天，花 ' + frMoney(FR_PARAMS.coach.remote.fee));
      h += frBtn('coachResident', s.id, '驻店辅导 ' + FR_PARAMS.coach.resident.days + ' 天，花 ' + frMoney(FR_PARAMS.coach.resident.fee) + '，有人驻店带着做');
      h += frBtn('coachSpecial', s.id, '专项整改辅导 ' + FR_PARAMS.coach.special.days + ' 天，花 ' + frMoney(FR_PARAMS.coach.special.fee));
    }
    if (!help) {
      var helpPlan = franchiseHelpPlan(s.id);
      h += frBtn('help', s.id, helpPlan.cooldownLeft > 0
        ? '临时帮扶还要等 ' + helpPlan.cooldownLeft + ' 天（上一回还没隔够日子）'
        : '临时帮扶 ' + FR_PARAMS.help.days + ' 天，花 ' + frMoney(FR_PARAMS.help.fee) + '，派临时人手、周边发券带客');
    }
    if (!s.openingSupervision && frDay() <= (s.superviseUntil || 0)) {
      h += frBtn('dispatchSupervision', s.id, '派开业督导驻店 ' + FR_PARAMS.openingSupervision.days + ' 天，花 ' + frMoney(FR_PARAMS.openingSupervision.fee) + '，有人盯着带开业');
    }
    h += frBtn('penalize', s.id, '罚款 ' + frMoney(FR_PARAMS.fineRectify) + '（记欠款待缴）');
    h += frBtn('suspend', s.id, '下令停业整顿 ' + FR_PARAMS.suspendDays + ' 天');
  }
  if (s.state !== '已摘牌' && p) {
    h += frBtn('renew3', s.id, '续约 3 年，续约费 ' + frMoney(Math.round(FR_PARAMS.fee[p.tier] * FR_PARAMS.renewFeeRatio * 3 / 5)));
    h += frBtn('renew5', s.id, '续约 5 年，续约费 ' + frMoney(Math.round(FR_PARAMS.fee[p.tier] * FR_PARAMS.renewFeeRatio)));
  }
  if (s.arrears > 0) h += frBtn('collect', s.id, '催收欠款 ' + frMoney(s.arrears));
  if (s.state === '营业中') { var tv = franchiseTransferValuation(s.id); h += frBtn('listTransfer', s.id, '挂牌转让这家店（估值 ' + frMoney(tv ? tv.value : 0) + '，成交才收撮合费）'); }
  if (s.state !== '已摘牌') h += frBtn('terminate', s.id, '解约摘牌，保证金抵欠款后退还余款');
  return h + '</div>';
}
function frRegionRowHTML(x) {
  var h = '<div class="kvR"><span>' + x.incomingName + '（' + x.city + x.zone + '）撞上了' + x.existingName + '的保护范围「' + x.scope + '」</span><b>' +
    (x.note ? x.note + ' · ' : '') + '协商完新店才能开业</b></div><div>';
  h += frBtn('regionCompensate', x.id, '给老加盟商补偿 ' + frMoney(x.compensation) + '，新店放行');
  var existing = frPartner(x.existingPartnerId);
  if (existing && frScopeRank(existing.protectionScope) > 0) {
    var target = FR_PROTECTION_SCOPES[frScopeRank(existing.protectionScope) - 1];
    h += frBtn('regionAdjust', x.id, '把老加盟商的保护范围缩小到「' + target + '」，协商费 ' + frMoney(FR_PARAMS.regionAdjustFeePerStep));
  }
  h += frBtn('regionRefuse', x.id, '这家新店不开了，保住老加盟商的保护范围');
  return h + '</div>';
}
function frHandleAct(act, id) {
  var r = null, okMsg = '';
  if (act === 'check') { r = franchiseCheckCandidate(id, 1); okMsg = r.ok ? '查完了：' + r.note : ''; }
  else if (act === 'deepCheck') {
    var dc = frCand(id);
    var goDeep = true;
    try { if (typeof confirm === 'function') goDeep = confirm('请第三方细查' + (dc ? dc.name : '这位候选人') + '的底细，先送法务合规中心审批：法务核材料 ' + FR_PARAMS.deepApprDays + ' 天，批下来才花 ' + frMoney(FR_PARAMS.checkDeep) + ' 下单，' + FR_PARAMS.checkDeepDays + ' 天后出报告，报告还要法务复核 ' + FR_PARAMS.deepReviewDays + ' 天才算数。能查到：他报的可投资金是不是真的、说话水分大不大、以前开店开得怎么样、有没有纠纷和被执行记录。结论生效之前先不签约。确定送审吗？'); } catch (e) { goDeep = true; }
    if (!goDeep) return;
    r = franchiseCheckCandidate(id, 2); okMsg = r.ok ? r.note : '';
  }
  else if (act === 'reject') {
    var rc = frCand(id);
    var goReject = true;
    try { if (typeof confirm === 'function') goReject = confirm('确定婉拒' + (rc ? rc.name : '这位候选人') + '吗？婉拒之后他就退出这一期的洽谈了。'); } catch (e) { goReject = true; }
    if (!goReject) return;
    r = franchiseRejectCandidate(id); okMsg = r.ok ? '已经婉拒他了' : '';
  }
  else if (act === 'interview') { r = franchiseInterview(id); okMsg = r.ok ? '面谈完了，评级 ' + r.grade : ''; }
  else if (act === 'disclose') { r = franchiseSetDisclosure(id, '如实'); okMsg = '谈好了：单店投资和回本周期都照实说清'; }
  else if (act === 'leadBrand') {
    var lbParts = String(id).split(':');
    r = franchiseSetLeadBrand(lbParts[0], lbParts.slice(1).join(':'));
    okMsg = r.ok ? r.note : '';
  }
  else if (act === 'review') { r = franchiseReviewCandidate(id); okMsg = r.ok ? r.note : ''; }
  else if (act === 'sign') { r = franchiseSignContract(id, {}); okMsg = r.ok ? '合同签了，加盟费到账，保证金进专户，接下来审选址' : ''; }
  else if (act === 'site') { r = franchiseApproveSite(id); okMsg = r.ok ? '选址 ' + r.score + ' 分，' + r.verdict + '，开始装修' : ''; }
  else if (act === 'fitoutPass') { r = franchiseAcceptFitout(id, true); okMsg = '装修验收通过，人送去培训了'; }
  else if (act === 'fitoutFail') { r = franchiseAcceptFitout(id, false); }
  else if (act === 'trainManager' || act === 'trainChef') {
    r = franchiseTrainTeam(id, act === 'trainManager' ? 'manager' : 'chef');
    okMsg = r.ok ? r.note : '';
  }
  else if (act === 'dispatchSupervision') {
    r = franchiseDispatchOpeningSupervision(id, {});
    if (r && !r.ok && r.needFounderConfirm && typeof confirm === 'function' && confirm(r.reason + '\n\n你确认亲手拍板派这位督导吗？'))
      r = franchiseDispatchOpeningSupervision(id, { founderConfirmed: true });
    okMsg = r.ok ? r.note : '';
  }
  else if (act === 'trainPass') { r = franchiseCompleteTraining(id, true); okMsg = '培训考核通过，就等开业了'; }
  else if (act === 'trainFail') { r = franchiseCompleteTraining(id, false); }
  else if (act === 'openStore') { r = franchiseOpenStore(id); okMsg = r.ok ? r.store.name + '开业了' : ''; }
  else if (act === 'inspect') { r = franchiseInspect(id); okMsg = r.ok ? '巡店 ' + r.score + ' 分，处置：' + r.disposition + (r.fine ? '，罚款 ' + frMoney(r.fine) : '') + (r.warnNote ? '。' + r.warnNote : '') : ''; }
  else if (act === 'penalize') { r = franchisePenalize(id, FR_PARAMS.fineRectify, '违规罚款'); okMsg = r.ok ? '已罚款 ' + frMoney(r.amount) + '，记欠款待缴，催收后到账' : ''; }
  else if (act === 'suspend') { r = franchiseSuspendStore(id); okMsg = r.ok ? '已下令停业整顿，' + frFmtDate(r.suspendUntil) + '复业' : ''; }
  else if (act === 'collect') { r = franchiseCollectArrears(id); okMsg = r.ok ? '欠款催回 ' + frMoney(r.amount) + (r.arrearsLeft > 0 ? '，还欠 ' + frMoney(r.arrearsLeft) : '，已经结清') : ''; }
  else if (act === 'reinspect') { r = franchiseReinspect(id); okMsg = r.ok ? (r.passed ? '复检通过，整改销项，巡店 ' + r.score + ' 分' : '复检 ' + r.score + ' 分，还有 ' + r.openTasks.length + ' 项整改没改到位') : ''; }
  else if (act === 'coachRemote' || act === 'coachResident' || act === 'coachSpecial') {
    var tierKey = act === 'coachRemote' ? 'remote' : act === 'coachResident' ? 'resident' : 'special';
    r = franchiseCoachStore(id, tierKey);
    okMsg = r.ok ? r.coach.label + '安排上了，到' + frFmtDate(r.endDay) + '结束，这段时间有人盯着带店' : '';
  }
  else if (act === 'help') {
    var helpPlan = franchiseHelpPlan(id);
    if (!helpPlan.ok) { frToast(helpPlan.reason || '这回帮扶派不了'); return; }
    var goHelp = true;
    try { if (typeof confirm === 'function') goHelp = confirm(helpPlan.note + '\n\n确定派帮扶吗？取消不会花钱。'); } catch (e) { goHelp = true; }
    if (!goHelp) return;
    r = franchiseHelpStore(id);
    okMsg = r.ok ? '临时帮扶派上了，临时人手进店、周边开始发券，到' + frFmtDate(r.endDay) + '结束，这段时间加盟店月报数预计约 ' + frMoney(r.revDuring) : '';
  }
  else if (act === 'renew3' || act === 'renew5') {
    r = franchiseRenewContract(id, { years: act === 'renew3' ? 3 : 5 });
    okMsg = r.ok ? '续约谈成了，再干 ' + r.years + ' 年，续约费 ' + frMoney(r.fee) + ' 已到账' + (r.depositTopup ? '，保证金补足 ' + frMoney(r.depositTopup) : '') + '，合同到' + frFmtDate(r.contractEndDay) : '';
  }
  else if (act === 'regionCompensate') {
    r = franchiseResolveRegionConflict(id, '补偿');
    okMsg = r.ok ? '补偿 ' + frMoney(r.amount) + ' 给了老加盟商，新店可以开了' : '';
  }
  else if (act === 'regionAdjust') {
    r = franchiseResolveRegionConflict(id, '调整保护范围');
    okMsg = r.ok ? (r.resolved ? '保护范围缩小到「' + r.scope + '」，新店可以开了' : '保护范围缩小到「' + r.scope + '」，但还是罩着新店的位置，还得再谈') : '';
  }
  else if (act === 'regionRefuse') {
    var goRefuse = true;
    try { if (typeof confirm === 'function') goRefuse = confirm('确定这家新店不开了吗？已经签约的，加盟费和保证金要退还。'); } catch (e) { goRefuse = true; }
    if (!goRefuse) return;
    r = franchiseResolveRegionConflict(id, '拒绝开店');
    okMsg = r.ok ? '这家新店不开了' + (r.amount ? '，退还了 ' + frMoney(r.amount) : '，老加盟商的保护范围保住了') : '';
  }
  else if (act === 'confAgenda') {
    var agendaOpt = null;
    franchiseConferenceAgendaOptions().forEach(function (x) { if (x.agenda === id) agendaOpt = x; });
    if (!agendaOpt) { frToast('议程只能选「' + Object.keys(FR_PARAMS.conferenceAgendas).join('」「') + '」里的一种'); return; }
    if (!agendaOpt.available) { frToast(agendaOpt.reason); return; }
    frConfAgendaSel = id;
    frToast('议程选好了：这届大会主打「' + id + '」，再选办多大的规模就开始筹备');
    return;
  }
  else if (act === 'confSmall' || act === 'confMedium' || act === 'confLarge') {
    r = franchisePlanConference({ scale: act === 'confSmall' ? 'small' : act === 'confLarge' ? 'large' : 'medium', agenda: frConfAgendaSel, brandId: frConfBrandSel });
    if (r && !r.ok && r.needFounderConfirm && typeof confirm === 'function' && confirm(r.reason + '\n\n你确认亲手拍板办这届大会吗？'))
      r = franchisePlanConference({ scale: act === 'confSmall' ? 'small' : act === 'confLarge' ? 'large' : 'medium', agenda: frConfAgendaSel, brandId: frConfBrandSel, founderConfirmed: true });
    okMsg = r.ok ? r.conference.label + '开始筹备，主打「' + r.conference.agenda + '」，定在' + frFmtDate(r.holdDay) + '，预算 ' + frMoney(r.budget) : '';
  }
  else if (act === 'confCancel') { r = franchiseCancelConference(id); okMsg = r.ok ? '大会取消了，退回 ' + frMoney(r.refund) : ''; }
  else if (act === 'agentCity') {
    var cityOpt = null;
    franchiseAgentCityOptions().forEach(function (x) { if (x.city === id) cityOpt = x; });
    if (!cityOpt) { frToast('还没在' + id + '开店，先把店开过去再设代理'); return; }
    if (!cityOpt.available) { frToast(cityOpt.reason); return; }
    frAgentCitySel = id;
    frToast('城市选好了：在' + id + '设独占区域代理，代理费 ' + frMoney(cityOpt.fee));
    return;
  }
  else if (act === 'agentAppoint') { r = franchiseAppointAgent({ city: frAgentCitySel, exclusive: true, brandId: frAgentBrandSel }); okMsg = r.ok ? r.agent.city + '的区域代理设好了，代理费 ' + frMoney(r.fee) + ' 已到账' : ''; }
  else if (act === 'agentRecruit') { r = franchiseAgentRecruit(id); okMsg = r.ok ? '代理带来了 ' + r.candidates.length + ' 位有意向的加盟商' : ''; }
  else if (act === 'agentAssess') { r = franchiseAssessAgent(id); okMsg = r.ok ? '考核 ' + r.score + ' 分（' + r.grade + '），发展了 ' + r.developed + ' 家、目标 ' + r.target + ' 家' : ''; }
  else if (act === 'agentExit') { r = franchiseExitAgent(id, {}); okMsg = r.ok ? '代理退出合作，他发展的店改由公司直管' : ''; }
  else if (act === 'listTransfer') { r = franchiseListTransfer(id, {}); okMsg = r.ok ? '挂牌了，挂牌价 ' + frMoney(r.transfer.askPrice) + '，成交才收撮合费' : ''; }
  else if (act === 'transferNegotiateStart') { r = franchiseStartTransferNegotiation(id, {}); okMsg = r.ok ? r.negotiation.buyerName + '来看店了，卖家开价 ' + frMoney(r.transfer.askPrice) + '，等买家出价' : ''; }
  else if (act === 'transferOffer') {
    var offerParts = String(id).split(':');
    r = franchiseTransferOffer(offerParts[0], { price: Number(offerParts[1]) });
    okMsg = r.ok ? (r.broken ? r.negotiation.note : r.price ? r.transfer.buyerName + '接手了，转让价 ' + frMoney(r.price) + '，公司收撮合费 ' + frMoney(r.serviceFee) : '卖家还价 ' + frMoney(r.counter) + '，还能谈 ' + r.roundsLeft + ' 轮') : '';
  }
  else if (act === 'transferAcceptCounter') { r = franchiseAcceptTransferCounter(id); okMsg = r.ok ? r.transfer.buyerName + '按卖家的还价接手了，转让价 ' + frMoney(r.price) + '，公司收撮合费 ' + frMoney(r.serviceFee) : ''; }
  else if (act === 'transferBreak') { r = franchiseBreakTransferNegotiation(id); okMsg = r.ok ? r.negotiation.note + '，挂牌还在' : ''; }
  else if (act === 'buyTransfer') { r = franchiseBuyTransfer(id, {}); okMsg = r.ok ? r.transfer.buyerName + '接手了，公司收撮合费 ' + frMoney(r.serviceFee) : ''; }
  else if (act === 'cancelTransfer') { r = franchiseCancelTransfer(id); okMsg = r.ok ? '挂牌撤下了，店还是卖家自己开' : ''; }
  else if (act === 'terminate') {
    var s = frStore(id);
    var go = true;
    try { if (typeof confirm === 'function') go = confirm('确定要跟' + (s ? s.name : '这家加盟店') + '解约摘牌吗？保证金先抵欠款、再扣摘牌处置费，余款退还。'); } catch (e) { go = true; }
    if (!go) return;
    r = franchiseTerminate(id);
    okMsg = r.ok ? '已解约摘牌：保证金抵欠款 ' + frMoney(r.offset) + '、扣处置费 ' + frMoney(r.cost) + '、退还 ' + frMoney(r.refund) + (r.arrearsLeft > 0 ? '，还欠 ' + frMoney(r.arrearsLeft) + ' 继续追偿' : '') : '';
  }
  if (r) frToast(r.ok ? okMsg : (r.reason || '这一步没办成'));
}
/* v2.45 议程先选好再定规模：每种议程偏重什么写在明处，
 * 眼下选不了就把缘由写在明处，不留点了没反应的按钮。 */
function frLeadBrandSelHTML(kind, sel, label) {
  var brands = franchiseLeadBrandOptions(null);
  if (brands.length <= 1) return '';
  return '<div style="margin-top:8px"><span style="font-size:12.5px;font-weight:700;color:var(--mut)">' + label + '</span> ' +
    brands.map(function (b) {
      return '<button class="actBtn' + (sel === b.brandId ? '' : ' blue') + '" data-fr-' + kind + '-brand="' + b.brandId + '" style="min-height:44px;padding:10px 18px">' + b.brandName + '</button>';
    }).join('') + '</div>';
}
function frAgendaHTML() {
  var opts = franchiseConferenceAgendaOptions();
  var h = '<div class="kvR"><span>这届大会主打什么，先选议程</span><b>选好了再定办多大的规模</b></div>';
  if (!opts[0].available) h += '<div class="kvR"><span>眼下还选不了议程</span><b>' + opts[0].reason + '</b></div>';
  h += opts.map(function (o) {
    return '<div class="kvR"><span>' + (o.selected && o.available ? '已选 · ' : '') + '议程「' + o.agenda + '」</span><b>' + o.note + '</b></div>' +
      (o.available ? '<div>' + frBtn('confAgenda', o.agenda, o.selected ? '已选这个议程' : '选「' + o.agenda + '」这个议程') + '</div>' : '');
  }).join('');
  return h;
}
function frAgentCityHTML() {
  var opts = franchiseAgentCityOptions();
  var sel = null;
  opts.forEach(function (o) { if (o.selected) sel = o; });
  var h = '<div class="kvR"><span>代理设在哪个城市，先选城市</span><b>代理费按城市大小定，谈成的店分他 ' + Math.round(FR_PARAMS.agentShareDefault * 100) + '%</b></div>';
  h += opts.map(function (o) {
    if (!o.available) return '<div class="kvR"><span>' + o.city + '还设不了代理</span><b>' + o.reason + '</b></div>';
    return '<div class="kvR"><span>' + (o.selected ? '已选 · ' : '') + o.city + '</span><b>代理费 ' + frMoney(o.fee) + ' · 直营 ' + o.directStores + ' 家 · 加盟 ' + o.franchiseStores + ' 家</b></div>' +
      '<div>' + frBtn('agentCity', o.city, o.selected ? '已选' + o.city : '选' + o.city + '（代理费 ' + frMoney(o.fee) + '）') + '</div>';
  }).join('');
  if (sel && sel.available) {
    h += '<div>' + frBtn('agentAppoint', '', '在' + sel.city + '设独占区域代理（代理费 ' + frMoney(sel.fee) + '，分成 ' + Math.round(FR_PARAMS.agentShareDefault * 100) + '%）') + '</div>';
  } else if (sel) {
    h += '<div class="kvR"><span>' + sel.city + '的代理先设不了</span><b>' + sel.reason + '；换一个能设的城市再说</b></div>';
  }
  return h;
}
function frTransferRowHTML(x) {
  var nego = x.negotiation;
  var h = '<div class="kvR"><span>' + x.storeName + '（' + x.sellerName + '）挂牌转让</span><b>挂牌价 ' + frMoney(x.askPrice) + ' · 估值 ' + frMoney(x.valuation) + ' · ' + frFmtDate(x.expireDay) + '还没人接就下架</b></div>';
  if (nego && nego.state === '议价中') {
    h += '<div class="kvR"><span>' + nego.buyerName + '正在跟卖家谈价</span><b>卖家眼下开价 ' + frMoney(nego.currentAsk) +
      (nego.lastOffer ? ' · 买家上一轮出到 ' + frMoney(nego.lastOffer) : ' · 买家还没出价') +
      ' · 已谈 ' + nego.round + ' 轮，还能谈 ' + (nego.maxRounds - nego.round) + ' 轮；谈成公司才收撮合费</b></div>';
    h += (nego.history || []).map(function (r) {
      return '<div class="kvR"><span>第 ' + r.round + ' 轮，买家出价 ' + frMoney(r.offer) + '</span><b>' + r.note + '</b></div>';
    }).join('');
    h += '<div>';
    [0.8, 0.9, 0.95].forEach(function (k) {
      var offer = Math.round(x.askPrice * k / 1000) * 1000;
      if (offer > nego.lastOffer && offer < nego.currentAsk) {
        h += frBtn('transferOffer', x.id + ':' + offer, '买家出价 ' + frMoney(offer));
      }
    });
    if (nego.counter) h += frBtn('transferAcceptCounter', x.id, '买家接受卖家的还价 ' + frMoney(nego.counter) + '，就此成交');
    h += frBtn('transferBreak', x.id, '这场先不谈了，请买家离场');
    h += frBtn('cancelTransfer', x.id, '撤下挂牌');
    return h + '</div>';
  }
  if (nego && nego.state === '已破裂') {
    h += '<div class="kvR"><span>上一场没谈拢</span><b>' + nego.note + '</b></div>';
  }
  h += '<div>' + frBtn('transferNegotiateStart', x.id, nego ? '请下一位买家来看店议价' : '请买家来看店议价') +
    frBtn('buyTransfer', x.id, '撮合买家按挂牌价接手（公司收撮合费）') +
    frBtn('cancelTransfer', x.id, '撤下挂牌') + '</div>';
  return h;
}
/* v3.14 近况卡：加盟这摊事眼下什么样、有什么能办的，一眼看清。 */
function frNearCardHTML() {
  var card = franchiseNearCard();
  var h = '<div class="miniCard glass" style="margin-top:10px"><h4>加盟近况</h4>' +
    '<div class="kvR"><span>在营加盟店</span><b>' + card.operating + ' 家</b></div>' +
    '<div class="kvR"><span>想加盟的人热不热</span><b>' + card.appeal.note + '</b></div>';
  h += '<div class="kvR"><span>等着培训考核的</span><b>' + (card.training.length ? card.training.length + ' 家' : '没有') + '</b></div>';
  h += card.training.map(function (t) {
    return '<div class="kvR"><span>' + t.name + ' · ' + t.city + t.zone + '，店长和厨师在培训</span><b>店长' +
      (t.manager ? t.manager.score + ' 分' + (t.manager.pass ? '（通过）' : '（没过线）') : '还没考') + ' · 厨师' +
      (t.chef ? t.chef.score + ' 分' + (t.chef.pass ? '（通过）' : '（没过线）') : '还没考') + '</b></div><div>' +
      (!t.manager || !t.manager.pass ? frBtn('trainManager', t.partnerId, '店长培训考核') : '') +
      (!t.chef || !t.chef.pass ? frBtn('trainChef', t.partnerId, '厨师培训考核') : '') + '</div>';
  }).join('');
  h += '<div class="kvR"><span>等着整改的加盟店</span><b>' + (card.rectify.length ? card.rectify.length + ' 家' : '没有') + '</b></div>';
  h += card.rectify.map(function (r) {
    return '<div class="kvR"><span>' + r.name + '有 ' + r.openTasks + ' 项整改没改完</span><b>限期到' + frFmtDate(r.rectifyDue) +
      (r.warnLevel >= 2 ? ' · 挂着摘牌警告' : r.warnLevel === 1 ? ' · 已提醒整改' : '') + '</b></div><div>' +
      frBtn('reinspect', r.storeId, '整改复检，改好了销项') + '</div>';
  }).join('');
  h += '<div class="kvR"><span>合同快到期的</span><b>' + (card.renewDue.length ? card.renewDue.length + ' 家' : '没有') + '</b></div>';
  h += card.renewDue.map(function (r) {
    return '<div class="kvR"><span>' + r.name + '的合同到' + frFmtDate(r.contractEndDay) + '到期</span><b>' +
      (r.warnLevel >= 2 ? '挂着摘牌警告，先改好再谈续约' : r.arrears > 0 ? '还欠着 ' + frMoney(r.arrears) + '，先结清再谈续约' : '可以谈续约了') + '</b></div>' +
      (r.storeId && r.warnLevel < 2 && !(r.arrears > 0)
        ? '<div>' + frBtn('renew3', r.storeId, '续约 3 年') + frBtn('renew5', r.storeId, '续约 5 年') + '</div>' : '');
  }).join('');
  h += card.needSupervision.map(function (r) {
    return '<div class="kvR"><span>' + r.name + '刚开业，还没派开业督导</span><b>开业头三个月到' + frFmtDate(r.superviseUntil) + '</b></div><div>' +
      frBtn('dispatchSupervision', r.storeId, '派开业督导驻店 ' + FR_PARAMS.openingSupervision.days + ' 天，花 ' + frMoney(FR_PARAMS.openingSupervision.fee)) + '</div>';
  }).join('');
  return h + '</div>';
}
function franchiseCenterHome(el, B, d) {
  if (!el) return;
  var st = franchiseState();
  st.candidates.forEach(function (c) { frPollDeep(c); frCompleteDeepIfDue(c); frPollDeep(c); });
  var html = '<h3 style="margin:0 0 8px">加盟事业</h3>';
  if (!st.enabled) {
    html += '<div class="miniCard glass"><h4>开放加盟要先过四道门槛</h4>' + franchiseGateHTML() +
      (st.openState === '审批中' ? '<p>开放加盟的立项已经交上去了，等审批结果。</p>' : '<button class="actBtn" id="frOpenBtn">提交开放加盟立项</button>') +
      (st.openState === '已驳回' ? '<p>上一份立项被驳回了，条件齐了可以再交。</p>' : '') + '</div>';
  } else {
    html += '<div class="miniCard glass"><h4>' + (st.filed ? '备案已完成，可以签约' : '备案办理中，还剩 ' + Math.max(0, st.openDay + FR_PARAMS.fileDays - frDay()) + ' 天，期间可以先谈不能签') + '</h4>' + franchiseGateHTML() + '</div>';
    html += frNearCardHTML(); // v3.14 近况卡：在营/待培训/待整改/续约到期与可办动作
    var cands = st.candidates.filter(function (c) { return c.state !== '已签约' && c.state !== '已淘汰'; });
    var liveBrands = frKnownBrands().filter(function (b) { return b.stage !== 'closed' && b.stage !== 'shelved'; });
    var brandSelHTML = liveBrands.length > 1
      ? '<div style="margin-top:8px"><span style="font-size:12.5px;font-weight:700;color:var(--mut)">这一期挂哪块招牌招人</span> ' +
        liveBrands.map(function (b) {
          return '<button class="actBtn' + (frQuotaBrandSel === b.id ? '' : ' blue') + '" data-fr-brand="' + b.id + '" style="min-height:44px;padding:10px 18px">' + b.name + '</button>';
        }).join('') + '</div>'
      : '';
    html += '<div class="miniCard glass" style="margin-top:10px"><h4>有意向的加盟商</h4>' + (cands.length ? cands.map(function (c) { return frCandRowHTML(c, st); }).join('') : '<p>这一期还没有人登记，先开一期招商看看。</p>') + brandSelHTML + '<button class="actBtn" id="frQuotaBtn" style="margin-top:6px">开一期招商（广州）</button></div>';
    var partners = st.partners.filter(function (p) { return p.stage !== '已开业' && p.stage !== '已终止'; });
    if (partners.length) {
      html += '<div class="miniCard glass" style="margin-top:10px"><h4>签了合同、还没开业的</h4>' + partners.map(frPartnerRowHTML).join('') + '</div>';
    }
    var pendingRegion = st.regionConflicts.filter(function (x) { return x.state === '待协商'; });
    if (pendingRegion.length) {
      html += '<div class="miniCard glass" style="margin-top:10px"><h4>区域保护协商</h4>' +
        pendingRegion.map(frRegionRowHTML).join('') + '</div>';
    }
    var confSt = franchiseConferenceStatus();
    var confPrep = st.conferences.filter(function (x) { return x.state === '筹备中'; })[0];
    var lastConf = st.conferences.filter(function (x) { return x.state === '已召开'; }).slice(-1)[0];
    html += '<div class="miniCard glass" style="margin-top:10px"><h4>加盟商大会</h4>' +
      '<div class="kvR"><span>加盟商满意度（平均）</span><b>' + (confSt.avgSatisfaction == null ? '还没有加盟商' : confSt.avgSatisfaction + ' 分') + '</b></div>' +
      '<div class="kvR"><span>续约意愿（平均）</span><b>' + (confSt.avgRenewIntent == null ? '—' : confSt.avgRenewIntent + ' 分') + '</b></div>' +
      (confPrep ? '<div class="kvR"><span>' + confPrep.label + '筹备中</span><b>' + frFmtDate(confPrep.holdDay) + '召开 · 议程「' + confPrep.agenda + '」· 预算 ' + frMoney(confPrep.budget) + '</b></div>' +
        '<div class="kvR"><span>眼下还选不了议程</span><b>这届已经在筹备了，议程定了「' + confPrep.agenda + '」；想换议程先取消这届</b></div><div>' + frBtn('confCancel', confPrep.id, '取消这届大会（退一部分钱）') + '</div>'
        : (lastConf ? '<div class="kvR"><span>上一届' + lastConf.label + '</span><b>' + frFmtDate(lastConf.heldDay) + ' · ' + lastConf.note + '，其中已签约 ' + (lastConf.leadsConverted || 0) + ' 位</b></div>' : '<p>还没开过加盟商大会。把加盟商聚到一起聊经营、尝新品，关系暖了续约也顺，现场还能认识新朋友。</p>') +
        frAgendaHTML() +
        frLeadBrandSelHTML('conf', frConfBrandSel, '现场认识的新朋友挂哪块招牌谈加盟') +
        '<div>' + frBtn('confSmall', '', '办小型座谈会（议程「' + frConfAgendaSel + '」）') + frBtn('confMedium', '', '办年度加盟商大会（议程「' + frConfAgendaSel + '」）') + frBtn('confLarge', '', '办全国加盟商大会（议程「' + frConfAgendaSel + '」）') + '</div>') + '</div>';
    html += '<div class="miniCard glass" style="margin-top:10px"><h4>区域代理</h4>' +
      (st.agents.length ? st.agents.map(function (a) {
        return '<div class="kvR"><span>' + a.name + ' · ' + a.city + (a.zone || '') + (a.exclusive ? '独占' : '') + ' · ' + a.state +
          (a.brandId && a.brandId !== 'main' ? ' · 发展的店挂「' + a.brandName + '」招牌' : '') + '</span><b>分成 ' + Math.round(a.shareRate * 100) + '% · 已发展 ' + (a.developed || 0) + ' 家 · 已得分成 ' + frMoney(a.earnedShare || 0) + ' · 合作到' + frFmtDate(a.endDay) + (a.lastScore != null ? ' · 上次考核 ' + a.lastScore + ' 分' : '') + '</b></div>' +
          (a.state === '合作中' ? '<div>' + frBtn('agentRecruit', a.id, '让他带来一批有意向的加盟商') + frBtn('agentAssess', a.id, '考核他发展得怎么样') + frBtn('agentExit', a.id, '解除合作') + '</div>' : '');
      }).join('') : '<p>还没设区域代理。设一个代理，他负责在当地发展加盟店，代理费先到账，谈成的店分他一部分加盟费和权利金。</p>') +
      frLeadBrandSelHTML('agent', frAgentBrandSel, '新设代理发展的加盟店挂哪块招牌') +
      frAgentCityHTML() + '</div>';
    var openTr = st.transfers.filter(function (x) { return x.state === '挂牌中'; });
    var doneTr = st.transfers.filter(function (x) { return x.state !== '挂牌中'; }).slice(-3);
    html += '<div class="miniCard glass" style="margin-top:10px"><h4>加盟店转让</h4>' +
      (openTr.length ? openTr.map(frTransferRowHTML).join('') : '<p>眼下没有加盟店挂牌转让。哪位加盟商想退出，可以在下面的加盟台账里把店挂出来，买家接手后照常营业。</p>') +
      doneTr.map(function (x) { return '<div class="kvR"><span>' + x.storeName + ' · ' + x.state + '</span><b>' + (x.note || '') + '</b></div>'; }).join('') + '</div>';
    var income = franchiseMonthlyIncome();
    html += '<div class="miniCard glass" style="margin-top:10px"><h4>加盟台账</h4>' +
      '<div class="kvR"><span>在营加盟店</span><b>' + franchiseStoreCount() + ' 家</b></div>' +
      (st.stores.length ? st.stores.map(frStoreRowHTML).join('') : '<p>还没有加盟店开业。</p>') +
      '<div class="kvR"><span>上月权利金与供货款实收</span><b>' + frMoney(income) + '</b></div>' +
      '<div class="kvR"><span>同商圈直营被分走的生意（估算）</span><b>' + frMoney(franchiseDiversionLoss()) + ' / 月</b></div></div>';
  }
  el.innerHTML = html;
  try {
    var ob = el.querySelector('#frOpenBtn'); if (ob) ob.addEventListener('click', function () { var r = franchiseOpen({}); frToast(r.ok ? (r.note || '立项已提交') : r.reason); franchiseCenterHome(el, B, d); });
    var qb = el.querySelector('#frQuotaBtn'); if (qb) qb.addEventListener('click', function () { var r = franchiseOpenQuota('广州', 3, { brandId: frQuotaBrandSel }); frToast(r.ok ? '新一期招商开了，来了 ' + r.candidates.length + ' 位有意向的加盟商' : r.reason); franchiseCenterHome(el, B, d); });
    el.querySelectorAll('[data-fr-brand]').forEach(function (b) {
      b.addEventListener('click', function () { frQuotaBrandSel = b.getAttribute('data-fr-brand'); franchiseCenterHome(el, B, d); });
    });
    el.querySelectorAll('[data-fr-conf-brand]').forEach(function (b) {
      b.addEventListener('click', function () { frConfBrandSel = b.getAttribute('data-fr-conf-brand'); franchiseCenterHome(el, B, d); });
    });
    el.querySelectorAll('[data-fr-agent-brand]').forEach(function (b) {
      b.addEventListener('click', function () { frAgentBrandSel = b.getAttribute('data-fr-agent-brand'); franchiseCenterHome(el, B, d); });
    });
    el.querySelectorAll('[data-fr-act]').forEach(function (b) {
      b.addEventListener('click', function () { frHandleAct(b.getAttribute('data-fr-act'), b.getAttribute('data-fr-id')); franchiseCenterHome(el, B, d); });
    });
  } catch (e) {}
}
/* ================= 界面：法务合规中心「特许合同与备案」 =================
 * 待审深调单（下单审批 / 报告复核）在这里批/驳，备案、保证金、合同台账、
 * 纠纷清单与原法务页同口径。hq.js 的 franchiseLegal 分支委托到这里。 */
function franchiseLegalHome(el, B, d) {
  if (!el) return;
  var st = franchiseState();
  st.candidates.forEach(function (c) { frPollDeep(c); frCompleteDeepIfDue(c); frPollDeep(c); });
  var pend = franchiseDeepPending();
  var checking = st.candidates.filter(function (c) { return c.deepState === '查证中'; });
  var dep = 0;
  Object.keys(st.deposits || {}).forEach(function (k) { dep += (typeof st.deposits[k] === 'number' ? st.deposits[k] : ((st.deposits[k] && st.deposits[k].balance) || 0)); });
  var candName = function (p) { var c = st.candidates.find(function (x) { return x.id === p.candId; }); return c ? c.name : (p.partnerName || ''); };
  var html = '<h4>特许合同与备案</h4>';
  html += '<h4 style="margin-top:12px">等着批的加盟细查单</h4>';
  if (pend.length) {
    html += pend.map(function (x) {
      var ready = frDay() >= x.readyDay;
      var line = x.kind === '下单审批'
        ? x.name + '（' + x.city + x.zone + '）· 请第三方细查，细查费 ' + frMoney(x.amount) + '，批下来才下单扣费，' + FR_PARAMS.checkDeepDays + ' 天出报告'
        : x.name + '（' + x.city + x.zone + '）· 细查报告复核，结论「' + x.verdict + '」，' + x.advice + '；批过结论才算数，驳回报告不采纳';
      var when = ready ? '法务已经看完，可以批了' : '法务正在看，预计 ' + frFmtDate(x.readyDay) + ' 起能批';
      return '<div class="kvR"><span>' + line + '</span><b>' + when + (x.note ? ' · ' + x.note : '') + '</b></div><div>' +
        '<button class="actBtn" data-fr-deep-ok="' + x.candId + '" style="margin:4px 6px 0 0;min-height:44px">' + (x.kind === '下单审批' ? '批了，请第三方细查' : '复核通过，结论生效') + '</button>' +
        '<button class="actBtn red" data-fr-deep-no="' + x.candId + '" style="margin:4px 6px 0 0;min-height:44px">' + (x.kind === '下单审批' ? '驳回，不查了（不扣钱）' : '复核驳回，报告不采纳') + '</button></div>';
    }).join('');
  } else {
    html += '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有等着批的加盟细查单。</div>';
  }
  if (checking.length) {
    html += checking.map(function (c) {
      return '<div class="kvR"><span>' + c.name + '（' + c.city + c.zone + '）· 第三方细查中</span><b>预计 ' + frFmtDate(c.deepDueDay) + ' 出报告，报告到后还要法务复核</b></div>';
    }).join('');
  }
  html += '<div class="kvR" style="margin-top:12px"><span>特许经营备案</span><b>' + (st.filed ? '已备案 · ' + frFmtDate(st.filedDay) : '还没备案') + '</b></div>' +
    '<div class="kvR"><span>保证金专户余额</span><b>' + frMoney(dep) + '</b></div>' +
    '<h4 style="margin-top:12px">合同台账</h4>' + (st.partners.length
      ? '<table class="pl"><tr><th>合同号</th><th>加盟商</th><th class="r">签约日</th><th class="r">合同期</th></tr>' + st.partners.map(function (p) { return '<tr><td>' + (p.contractId || p.id) + '</td><td>' + candName(p) + '</td><td class="r">' + (p.signedDay ? frFmtDate(p.signedDay) : '—') + '</td><td class="r">' + (p.termYears ? p.termYears + ' 年' : '—') + '</td></tr>'; }).join('') + '</table>'
      : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没有签约的加盟商。</div>') +
    '<h4 style="margin-top:12px">加盟纠纷</h4>' + (st.disputes.length
      ? st.disputes.map(function (x) { return '<div class="kvR"><span>' + (x.title || x.name || '纠纷') + '</span><b>' + (x.state || '') + '</b></div>'; }).join('')
      : '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有加盟纠纷。</div>');
  el.innerHTML = html;
  try {
    el.querySelectorAll('[data-fr-deep-ok]').forEach(function (b) {
      b.addEventListener('click', function () { var r = franchiseDeepApprove(b.getAttribute('data-fr-deep-ok')); frToast(r.ok ? r.note : (r.reason || '这单还没批成')); franchiseLegalHome(el, B, d); });
    });
    el.querySelectorAll('[data-fr-deep-no]').forEach(function (b) {
      b.addEventListener('click', function () { var r = franchiseDeepReject(b.getAttribute('data-fr-deep-no')); frToast(r.ok ? r.note : (r.reason || '这单还没驳成')); franchiseLegalHome(el, B, d); });
    });
  } catch (e) {}
}
FRANCHISE.centerHome = franchiseCenterHome;
FRANCHISE.legalHome = franchiseLegalHome;
