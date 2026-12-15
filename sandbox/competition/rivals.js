/* ================= 竞争系统 · rivals.js（v1.3 一期） =================
 * 依据：sandbox/COMPETITION-DESIGN.md（下称「稿」）。本文件只实现一期范围：
 *   竞争域 GAME.state.rivals（懒种子）+ 4 品牌 / 4 家广州实体店种子；
 *   行为 ① 贴身开店（公示 → 筹备 → 开业 → 距离压力）；
 *   行为 ② 促销 / 价格战（堂食侧，味先生主力 + 新店开业首周跟促）；
 *   对手日结（对手自己的账，只动 brands[].cash，不进玩家现金 / 损益，稿 §2.2 / §6.3）；
 *   竞争系数纯函数（稿 §6.1，唯一注入口，乘入 SIM.expectedTraffic 由拼接方完成）；
 *   rivalSyncBIZ() 每日回写展示层 BIZ.rivals（稿 §2.4）；
 *   竞品情报 / 城市总览竞争动态的数据与渲染函数（稿 §8，读真实域数据）；
 *   玩家杠杆 priceFactor 四档读写（稿 §5.2，缺省 1.0，AVG_TICKET=33 不动）。
 * 动态对手公司层已落地（v2.39）：每家对手有自己的资金 / 员工 / 门店 / 打法
 *   （扩张型 / 价格型 / 品质型 / 保守型）与品牌势头，按自身状态自主扩张、降价、
 *   研发上新、关店倒闭、收购弱者门店（brands[].company，竞品情报「同行近况」）。
 * 对手续深已落地（v2.40）：对手新品与品牌动作上图上榜（真扣对手的钱、地图标记
 *   与城里正热榜、客流分配真受影响）；关店 / 倒闭的空铺挂牌，我们或其余对手
 *   可低价接手，空铺拖累街区、接手后恢复；已退出品牌不参与协会表决，
 *   也不再交标准合规的钱（在营同行按店数真交）。
 * 长期规划与洗牌已落地（v2.42）：每家对手有三年规划与创始人性格（挂
 *   brands[].company.plan / .founder），规划真影响开店 / 降价 / 研发取向，
 *   性格真影响谈判让步、结盟与价格战；行业洗牌期挂 industry.washout，
 *   弱者加速收缩、空铺更便宜、我们可花钱提前应对。开局未到洗牌期时
 *   客流与现金数字与 v2.41 一致。
 * 玩家反制已落地（v2.21）：会员锁客 / 跟价留人 / 同品类老客价（rivalCounter*，
 *   状态 st.counter 随 rivals 域存档，入口在竞品情报应对建议行）。
 * 二期 / 三期已落地（v2.11）：挖角 poachStart / poachResolve（稿 §3.3）、
 *   抢点 watchSite / takeSite / lockSite（稿 §3.4）、融资（瞬时事件）、
 *   对手自主上新菜（菜品稿 §6 咬合方向），点都德外卖促销的自动发起
 *   （稿 §6.2，二期；delivFactor 函数已备，堂食侧不压）。
 * 存档：GAME.state.rivals 随 buildSavePayload 整体克隆自动进 twin_save_v1（稿 §9），
 *   本文件不碰存档格式；恢复衔接见 COMPETITION-SPLICE.md。
 * 代码风格：普通 var + 全局函数声明，跨模块一律 typeof 守卫（参考 delivery.js）。
 * 界面文案红线：本文件产出的所有界面文字只写游戏世界里的事（谁在哪开了店、
 *   还有几天开业、哪家在做活动），不出现实现口径类表述。
 * 参数区位置：本文件头注释之后即参数区（RIVAL_* 常量），可调数值集中于此。
 */

/* ================= 参数区（数值集中于此，函数内不散写魔法数） =================
 * 每项标注稿出处；稿未给数值的（如对手初始资金）在此暂定并标注「暂定」，日后只改这里。 */

/* 强度档位（稿 §11 选择题 1，推荐值「中等」）：系数下限 / 观察期天数 / 同时进行动作上限 */
var RIVAL_STRENGTH_TABLE = {
  '温和': { floor: 0.82, observeDays: 45, maxActive: 3 },
  '中等': { floor: 0.72, observeDays: 30, maxActive: 3 },
  '狠':   { floor: 0.62, observeDays: 21, maxActive: 4 },
};
var RIVAL_STRENGTH = '中等';                                   // 稿 §11-1 推荐值
var RIVAL_PARAM = RIVAL_STRENGTH_TABLE[RIVAL_STRENGTH];
var RIVAL_FACTOR_FLOOR = RIVAL_PARAM.floor;                    // 单店竞争系数下限 0.72（稿 §6.1 / §7）
var RIVAL_OBSERVE_DAYS = RIVAL_PARAM.observeDays;              // 观察期 30 天（稿 §7 / §11-3 推荐值）
var RIVAL_MAX_ACTIVE = RIVAL_PARAM.maxActive;                  // 全场同时进行动作封顶（稿 §7）
/* 梯次开放（稿 §7）：观察期满先开促销，其后 +7 天开开店 / 抢点，再 +7 天开挖角；
 * 老存档（种子日已过排期）从种子日起算 7 天宽限再逐步开放——实现见 rivalState() 的 unlock 计算。 */
var RIVAL_UNLOCK_GAP_DAYS = 7;
/* 距离分档（稿 §3.1 / §6.1）：[上限公里, 系数]，超过最大档不压 */
var RIVAL_DIST_TIERS = [[0.5, 0.82], [1.0, 0.88], [2.0, 0.94]];
var RIVAL_KIND_MISMATCH = 0.3;                                 // 品类不同：系数 ×(1+(1-系数)×0.3)（稿 §6.1 原式）
/* 促销（稿 §3.2 / §5 / §6.1）：定案口径按 §5 方向——跟降使价差缩小、被吸走变少：
 * 价差 = 我方 priceFactor − 对手 priceIdx；价差 ≤ 一档（0.05）视为价格追平，
 * 系数回到上限 0.96（余下 4% 是促销本身的广告/新鲜感拉力，与价格无关）；
 * 价差每再大 0.05，系数 −0.04（斜率 0.8）；不跟降（价差 0.15）时为下限 0.88。
 * 注：稿 §6.1 印出的原式符号与 §5 相反（按原式跟降反而被吸走更多），
 * 2026-12-04 深测裁定按 §5 实现，§6.1 原式作废，本注释即现行口径。 */
var RIVAL_PROMO_BASE = 0.88;
var RIVAL_PROMO_CAP = 0.96;
var RIVAL_PROMO_PARITY = 0.05;
var RIVAL_PROMO_SLOPE = 0.8;
var RIVAL_PROMO_MIN_DAYS = 7, RIVAL_PROMO_MAX_DAYS = 14;       // 促销时长（稿 §3.2）
var RIVAL_PROMO_BURN_MIN = 3000, RIVAL_PROMO_BURN_MAX = 6000;  // 促销烧钱 ¥/日（稿 §3.2）
var RIVAL_PROMO_GAP_DAYS = 10;                                 // 同品牌两场促销最小间隔（稿 §3.2）
var RIVAL_PROMO_CHANCE = 0.25;                                 // 闸门全开后味先生每日发起概率（确定性随机判定）
var RIVAL_PROMO_RADIUS_KM = 2.0;                               // 促销作用半径（稿 §3.2）
var RIVAL_DELIV_PROMO_FACTOR = 0.92;                           // 外卖促销压外卖需求（稿 §6.2，二期自动发起）
var RIVAL_DELIV_FOCUS_MIN = 80;                                // delivFocus 达标线（稿 §6.2「达标」暂定 80）
/* 贴身开店（稿 §3.1） */
var RIVAL_OPEN_COST_MIN = 400000, RIVAL_OPEN_COST_MAX = 800000; // 开一家店 ¥40–80 万（稿 §3.1）
var RIVAL_PREP_MIN_DAYS = 12, RIVAL_PREP_MAX_DAYS = 20;         // 筹备期（稿 §3.1）
var RIVAL_OPEN_GAP_DAYS = 25;                                   // 全场对手合计每 25 天最多新开 1 家（稿 §3.1）
var RIVAL_OPEN_RADIUS_KM = 1.5;                                 // 触发 / 排他半径：1.5 km 内无同品牌店（稿 §3.1）
var RIVAL_OPEN_NEAR_MIN_KM = 0.4, RIVAL_OPEN_NEAR_MAX_KM = 1.2; // 新店贴身距离区间（暂定，落在 1 km 档内）
var RIVAL_OPEN_CHANCE = 0.10;                                   // 闸门全开后单品牌每日发起概率（确定性随机判定）
var RIVAL_OPEN_HEALTH_MIN = 85;                                 // 触发条件之一：目标店健康 ≥85（稿 §3.1）
var RIVAL_OPEN_BRAND_ORDER = ['yuechen', 'laoguang'];           // 粤陈记优先、老广记次之（稿 §3.1）
/* 对手日结（稿 §6.3③，估算账，只为资金自洽）：单店日毛利 = 座位 × 4.5 × priceIdx × (quality/100) × 客单价 × 毛利率 */
var RIVAL_SETTLE_TICKET = 33;                                   // 与 SIM.AVG_TICKET 同值（只读引用，不改它）
var RIVAL_SETTLE_MARGIN = 0.15;                                 // 对手单店毛利率（暂定）
var RIVAL_SETTLE_TURNS = 4.5;                                   // 与 expectedTraffic 的座位翻台口径同值
/* 资金闸门（稿 §7）：cash 低于守势线自动转守势（只维持、不进攻）直到回血 */
var RIVAL_DEFENSIVE_CASH = 350000;
/* 威胁等级（稿 §2.4：由该品牌对我方造成的总压力算）：各店 (1−该品牌在该店的合并系数) 求和 */
var RIVAL_THREAT_HIGH = 0.22, RIVAL_THREAT_MID = 0.07;
/* 调价（稿 §5.2）：四档 + 每档客流弹性（降价 +6%/档、涨价 −5%/档，明码标价） */
var RIVAL_PRICE_TIERS = [0.85, 0.9, 1.0, 1.1];
var RIVAL_PRICE_TRAFFIC = { '0.85': 1.09, '0.9': 1.06, '1': 1.0, '1.1': 0.95 };
var RIVAL_LOG_CAP = 120;                                        // 大事记上限，超了裁最旧（稿 §2.1）
var RIVAL_SEED_RNG = 20261204;                                  // 模块确定性随机种子基数（实际种子存域内 rngSeed，随档走）
/* 挖角（稿 §3.3，v2.11 落地；稿未给数的标「v2.11 定值」） */
var RIVAL_POACH_CHANCE = 0.12;                                  // 单品牌每日发起概率
var RIVAL_POACH_INTENT_MIN = 45;                                // 候选人离职意愿下限
var RIVAL_POACH_ABILITY_MIN = 78;                               // 总部骨干能力下限
var RIVAL_POACH_PERF_MIN = 88;                                  // 总部骨干绩效下限（「perf 前列」定死值）
var RIVAL_POACH_DECISION_DAYS = 3;                              // 决策期（天）
var RIVAL_POACH_MAX_ACTIVE = 2;                                 // 全场同时进行中挖角上限
var RIVAL_POACH_BRAND_COOLDOWN = 30;                            // 同品牌两次挖角最小间隔
var RIVAL_POACH_EMP_COOLDOWN = 60;                              // 同一人两次被挖最小间隔
var RIVAL_POACH_OFFER_MIN = 1.2, RIVAL_POACH_OFFER_MAX = 1.4;   // 出价倍数区间
var RIVAL_POACH_LEAVE_OFFER_MIN = 1.15;                         // 挖走判定：出价须高于现月薪的倍数（v2.11 定值）
var RIVAL_POACH_LEAVE_INTENT_MIN = 50;                          // 挖走判定：结算日意愿下限（v2.11 定值）
var RIVAL_POACH_BUDGET_PCT = 0.08;                              // 单次挖角预算 = 品牌 cash 的 8%
var RIVAL_POACH_CONTACT_COST = 5000;                            // 接触成本（v2.11 定值）
var RIVAL_POACH_HEADHUNT_PCT = 0.15;                            // 猎头成本 = 年薪 × 15%
var RIVAL_POACH_MGR_HEALTH_MIN = 80;                            // 店长候选：其门店健康下限
var RIVAL_POACH_MGR_STORE_HEALTH_HIT = 3;                       // 店长被挖走：其门店健康 −3
/* 抢点（稿 §3.4，v2.11 落地） */
var RIVAL_SITE_SCORE_MIN = 85;                                  // 可盯点位评分下限
var RIVAL_SITE_IDLE_DAYS = 15;                                  // 点位静置满 15 天才可盯
var RIVAL_SITE_DEADLINE_DAYS = 10;                              // 盯梢倒计时（天）
var RIVAL_SITE_CHANCE = 0.15;                                   // 单品牌每日发起概率（v2.11 定值）
var RIVAL_SITE_MAX_ACTIVE = 1;                                  // 全场同时被盯点位上限
var RIVAL_SITE_BRAND_COOLDOWN = 20;                             // 同品牌拿点后 20 天内不再盯下一个
var RIVAL_SITE_BRAND_ORDER = ['laoguang', 'yuechen'];           // 老广记优先、粤陈记次之
var RIVAL_SITE_LOCK_DAYS = 30;                                  // 定金锁点：倒计时延长 30 天
var RIVAL_SITE_LOCK_PCT = 0.20;                                 // 定金 = 点位月租 × 20%
var RIVAL_SITE_REPL_SCORE_MIN = 72, RIVAL_SITE_REPL_SCORE_MAX = 84; // 补点评分区间（恒 <85，不立刻再被盯）
/* 融资（竞争稿无触发口径，全部为 v2.11 定值） */
var RIVAL_FIN_CHANCE = 0.08;                                    // 单品牌每日发起概率
var RIVAL_FIN_MIN = 800000, RIVAL_FIN_MAX = 2000000;            // 融资金额区间
var RIVAL_FIN_CASH_MAX = 2000000;                               // 手头宽裕（cash ≥ 此值）的品牌不融资
var RIVAL_FIN_BRAND_COOLDOWN = 60;                              // 同品牌两次融资最小间隔
var RIVAL_FIN_GLOBAL_COOLDOWN = 30;                             // 全场两次融资最小间隔
var RIVAL_FIN_ACCEL_DAYS = 3;                                   // 融到钱后 3 天内必有下一动作的资格
/* 新品（菜品稿 §6 咬合方向，触发与数值为 v2.11 定值） */
var RIVAL_DISH_CHANCE = 0.10;                                   // 单品牌每日发起概率
var RIVAL_DISH_COOLDOWN = 25;                                   // 同品牌两次上新最小间隔
var RIVAL_DISH_DAYS = 14;                                       // 新品热乎期（天，含首尾）
var RIVAL_DISH_FACTOR = 0.95;                                   // 新品对映射品类门店的客流系数
var RIVAL_DISH_HEAT_MIN = 6, RIVAL_DISH_HEAT_MAX = 8;           // rivalHits 热度区间
var RIVAL_DISH_KIND_MAP = { '粤菜': ['粉面', '米线', '面馆'], '快餐': ['快餐'], '茶楼': ['茶饮', '烘焙'] }; // 品牌 kind → 门店 kind
var RIVAL_DISH_NAME_POOL = {                                    // 每品牌 3 道确定性名池
  yuechen: ['白切清远鸡', '豉汁蒸排骨', '陈皮红豆沙'],
  weixiansheng: ['双拼卤肉饭', '香辣鸡腿堡', '酸菜鱼米线'],
  laoguang: ['老火靓汤套餐', '豉油皇炒面', '虾饺皇'],
  diandou: ['流沙奶黄包', '红米肠粉', '及第粥'],
};
var RIVAL_BRAND_COLORS = { yuechen: '#C0452F', weixiansheng: '#E07B39', laoguang: '#3E7CB1', diandou: '#7A9E43' }; // 地图标记品牌色（二期地图用，稿 §2.3）
/* 玩家反制（v2.21 定值）：三招都挂在对手动作进行中时才出现，状态存 st.counter 随 rivals 域进存档。
 * ①会员锁客：对手贴身筹备 / 大促时给受影响门店发会员券锁老客，10 天内该品牌贴身与促销压力只剩 45%
 *   （如促销系数 0.88 → 约 0.95）；与抹黑反噬 / 促销烧钱取最强一档，不叠加重复计数。
 * ②跟价留人：对手挖角进行中时当场把月薪跟到对方出价，另付留人奖金 = 月薪涨幅 × 6，人留下、挖角收尾。
 * ③同品类老客价：对手新菜热乎期内给同品类门店做老客价，7 天内新菜压力只剩 30%（0.95 → 0.985）。 */
var RIVAL_COUNTER_LOCK_COST = 30000, RIVAL_COUNTER_LOCK_DAYS = 10, RIVAL_COUNTER_LOCK_COOLDOWN = 14, RIVAL_COUNTER_LOCK_KEEP = 0.45;
var RIVAL_COUNTER_RETAIN_BONUS_MONTHS = 6, RIVAL_COUNTER_RETAIN_COOLDOWN = 60;
var RIVAL_COUNTER_DISH_COST = 20000, RIVAL_COUNTER_DISH_DAYS = 7, RIVAL_COUNTER_DISH_COOLDOWN = 14, RIVAL_COUNTER_DISH_KEEP = 0.3;
/* 对手联盟 / 行业协会 / 行业峰会（v2.31 定值）：状态全挂 st.industry，随 rivals 域进存档。
 * 开局未触发联盟、未入会、无生效标准、未到峰会时，客流与现金数字与 v2.30 一致。 */
var RIVAL_ALLIANCE_TOTAL_STORES = 80, RIVAL_ALLIANCE_GZ_STORES = 12, RIVAL_ALLIANCE_SHARE = 0.20;
var RIVAL_ALLIANCE_DAYS = 45, RIVAL_ALLIANCE_COOLDOWN = 60, RIVAL_ALLIANCE_MEMBERS = 3;
var RIVAL_ALLIANCE_PROMO_PER_MEMBER = 0.018, RIVAL_ALLIANCE_SITE_PER_MEMBER = 0.008;
var RIVAL_ALLIANCE_SUPPLY_PER_GZ_STORE = 140, RIVAL_ALLIANCE_MEMBER_BURN = 3500;
var RIVAL_ALLIANCE_DIFF_COST = 60000, RIVAL_ALLIANCE_DIFF_DAYS = 14, RIVAL_ALLIANCE_DIFF_KEEP = 0.35;
var RIVAL_ALLIANCE_FRONTAL_COST = 90000, RIVAL_ALLIANCE_FRONTAL_DAYS = 10, RIVAL_ALLIANCE_FRONTAL_KEEP = 0.55;
var RIVAL_ALLIANCE_SPLIT_COOLDOWN = 7;
var RIVAL_ASSOC_FEE_BASE = 30000, RIVAL_ASSOC_FEE_PER_STORE = 250, RIVAL_ASSOC_TERM_DAYS = 365;
var RIVAL_ASSOC_VOTE_DAYS = 7, RIVAL_ASSOC_EFFECT_DELAY = 7, RIVAL_ASSOC_PROPOSAL_GAP = 90;
var RIVAL_ASSOC_NONMEMBER_COST_MULT = 1.2, RIVAL_ASSOC_PENALTY_MULT = 0.6;
var RIVAL_ASSOC_COMPLY_BASE = 25000, RIVAL_ASSOC_COMPLY_PER_STORE = 500, RIVAL_ASSOC_COMPLY_DAYS = 90;
var RIVAL_ASSOC_RATING_COST = 8000, RIVAL_ASSOC_RATING_COOLDOWN = 90;
var RIVAL_ASSOC_STANDARDS = {
  food:    { name: '食品安全', title: '明厨亮灶、食材留样与每日自查', dailyPerStore: 35, threshold: 80 },
  service: { name: '服务响应', title: '投诉两小时内响应、差评当日回访', dailyPerStore: 25, threshold: 78 },
  labor:   { name: '用工排班', title: '排班提前一周公布、加班先征得同意', dailyPerStore: 20, threshold: 75 },
};
var RIVAL_ASSOC_STANDARD_ORDER = ['food', 'service', 'labor'];
var RIVAL_ASSOC_BRAND_SUPPORT = { // 各家对三类标准的立场：品质型护食安服务，低价型怕涨成本
  yuechen:     { food: true,  service: true,  labor: false },
  weixiansheng:{ food: false, service: false, labor: false },
  laoguang:    { food: true,  service: false, labor: false },
  diandou:     { food: true,  service: true,  labor: false },
};
var RIVAL_SUMMIT_FIRST_DELAY = 120, RIVAL_SUMMIT_GAP = 90, RIVAL_SUMMIT_INVITE_LEAD = 14;
var RIVAL_SUMMIT_TIERS = {
  attend:  { name: '参会', cost: 15000, exposure: 0.6, factor: 1.003, lead: 0 },
  speech:  { name: '上台演讲', cost: 40000, exposure: 1.2, factor: 1.006, lead: 25000 },
  sponsor: { name: '冠名赞助', cost: 100000, exposure: 2.0, factor: 1.01, lead: 60000 },
};
var RIVAL_SUMMIT_NONMEMBER_MULT = 1.5, RIVAL_SUMMIT_MISS_FACTOR = 0.99, RIVAL_SUMMIT_MISS_DAYS = 30;
var RIVAL_SUMMIT_DECLINE_FACTOR = 0.995, RIVAL_SUMMIT_DECLINE_DAYS = 14, RIVAL_SUMMIT_EXPOSURE_DAYS = 30;
/* 动态对手公司层（v2.39 定值）：每家对手按自己的钱、店、人和打法过日子。
 * 状态挂 brands[].company 随 rivals 域进存档；开局种子数值不变，观察期内只记账
 * （门店日常开销进 settleLog 对账），不主动出手、不改玩家客流与现金。
 * 日常开销按广州店数计（房租水电人工分摊，与日结毛利同一量级世界）；
 * 储备月数按单店月开销估（与收购侧单店月租+人工量级接近），只用于看钱紧不紧。 */
var RIVAL_CO_STAFF_PER_STORE = { '粤菜': 14, '快餐': 11, '茶楼': 13 };
var RIVAL_CO_STAFF_DEFAULT = 12;
var RIVAL_CO_OPS_PER_STORE_DAY = 140;                          // 单店每日日常开销 ¥
var RIVAL_CO_RESERVE_PER_STORE_MONTH = 55000;                  // 单店每月开销估算 ¥（储备月数分母）
var RIVAL_CO_DECIDE_GAP_DAYS = 7;                              // 每家每周盘一次账、拿一次主意
var RIVAL_CO_EXPAND_GAP_DAYS = 35, RIVAL_CO_EXPAND_RESERVE = 4.5; // 钱够撑 4.5 个月才谈扩张
var RIVAL_CO_PRESSURE_RESERVE = 2.2;                           // 储备低于 2.2 个月算承压
var RIVAL_CO_DISTRESS_RESERVE = 1.2, RIVAL_CO_DISTRESS_CASH = 150000;
var RIVAL_CO_CLOSE_GAP_DAYS = 14, RIVAL_CO_CLOSE_COST = 20000; // 关一家店的遣散与退租花费 ¥
var RIVAL_CO_BANKRUPT_DISTRESS_DAYS = 30;                      // 钱枯竭满 30 天且只剩一家店 → 倒闭退出
var RIVAL_CO_RD_COST = 80000, RIVAL_CO_RD_GAP_DAYS = 45;       // 品质型研发一轮花费 ¥
var RIVAL_CO_PRICE_CUT_GAP_DAYS = 30, RIVAL_CO_PRICE_FLOOR = 0.8;
var RIVAL_CO_ACQUIRE_GAP_DAYS = 60, RIVAL_CO_ACQUIRE_RESERVE = 4.0, RIVAL_CO_ACQUIRE_CASH_MIN = 1800000;
var RIVAL_CO_ACQUIRE_PRICE_MIN = 150000, RIVAL_CO_ACQUIRE_PRICE_MAX = 450000;
var RIVAL_CO_STRATEGY_SEED = { yuechen: '品质型', weixiansheng: '价格型', laoguang: '扩张型', diandou: '保守型' };
/* 对手续深（v2.40 定值）：新品上市与品牌动作都要烧对手自己的钱，状态挂
 * st.brandMoves / st.vacancies 随 rivals 域进存档；开局无新动作、无空铺时
 * 客流与现金数字与 v2.39 一致。 */
var RIVAL_DISH_LAUNCH_COST = 30000;                            // 上一道新菜的试菜与上市花费 ¥（研发轮次已含此费，不重复扣）
var RIVAL_BRAND_MOVE_DAYS = 10, RIVAL_BRAND_MOVE_FACTOR = 0.97; // 品牌动作热乎期与同品类客流系数
var RIVAL_BRAND_MOVE_COOLDOWN = 45, RIVAL_BRAND_MOVE_CHANCE = 0.35;
var RIVAL_BRAND_MOVE_RESERVE = 2.2;                            // 储备够撑 2.2 个月才舍得做品牌动作
var RIVAL_BRAND_MOVE_POOL = {                                  // 按打法选动作，cost 为真金白银
  '品质型': [{ name: '新品发布会', cost: 90000 }, { name: '主厨品鉴会', cost: 75000 }],
  '价格型': [{ name: '联名快闪', cost: 60000 }, { name: '商圈巡游车', cost: 50000 }],
  '扩张型': [{ name: '商圈大屏', cost: 80000 }, { name: '新店预热路演', cost: 70000 }],
  '保守型': [{ name: '老字号焕新', cost: 55000 }, { name: '早茶文化周', cost: 50000 }],
};
var RIVAL_VACANCY_PER_SEAT = 1600, RIVAL_VACANCY_NEAR_BONUS = 20000; // 空铺挂牌价：座位 × 1600，近我方店再加一笔
var RIVAL_VACANCY_DAYS = 45;                                   // 挂牌期，过期撤牌
var RIVAL_VACANCY_DECAY_PER_DAY = 0.01, RIVAL_VACANCY_PRICE_FLOOR = 0.7; // 挂一天降 1%，最低七折
var RIVAL_VACANCY_PLAYER_FIRST_DAYS = 3;                        // 挂牌头 3 天先紧着我们，其余对手之后才下手
var RIVAL_VACANCY_RIVAL_CHANCE = 0.08, RIVAL_VACANCY_RIVAL_RESERVE = 2.5;
var RIVAL_VACANCY_DRAG_FACTOR = 0.995, RIVAL_VACANCY_DRAG_RADIUS_KM = 1.0, RIVAL_VACANCY_DRAG_MAX = 2; // 空铺拖累街区人气
var RIVAL_HOT_LIST_MAX = 8;
/* 三年规划 / 创始人性格 / 行业洗牌（v2.42 定值）：规划与性格只改取向与节奏，
 * 不改开局钱、店、客流；洗牌期未到时一分钱不多扣。 */
var RIVAL_PLAN_ROUTES = {
  '扩张':   { expand: 1.6, promo: 0.8, rd: 0.7, label: '三年里把广州的店再铺开一圈' },
  '守成':   { expand: 0.35, promo: 0.6, rd: 0.8, label: '守住现有门店，先把钱攒厚' },
  '转型':   { expand: 0.6, promo: 0.7, rd: 1.8, label: '把招牌菜和出品往上提一档' },
  '价格战': { expand: 0.8, promo: 1.9, rd: 0.5, label: '用低价把周边客人抢过来' },
};
var RIVAL_PLAN_SEED = { yuechen: '转型', weixiansheng: '价格战', laoguang: '扩张', diandou: '守成' };
var RIVAL_FOUNDER_SEED = {
  yuechen:     { name: '陈伯谦', trait: '强硬', concede: 0.25, alliance: 0.4, priceWar: 0.35, line: '价钱的事没得商量，招牌不能贱卖' },
  weixiansheng:{ name: '魏大勇', trait: '激进', concede: 0.45, alliance: 0.8, priceWar: 0.95, line: '先把客人抢过来，账慢慢算' },
  laoguang:    { name: '罗广生', trait: '务实', concede: 0.65, alliance: 0.65, priceWar: 0.55, line: '有得谈就谈，谈不拢也不结仇' },
  diandou:     { name: '邓秀兰', trait: '保守', concede: 0.35, alliance: 0.3, priceWar: 0.25, line: '守着老客过日子，不跟人斗气' },
};
var RIVAL_WASHOUT_FIRST_DELAY = 540, RIVAL_WASHOUT_GAP = 720, RIVAL_WASHOUT_DAYS = 60;
var RIVAL_WASHOUT_KINDS = {
  rent: { name: '商铺租金普涨', perStoreDay: 110, respond: 'negotiate', respondName: '挨家跟房东谈续租', respondCost: 80000 },
  food: { name: '食材价格大涨', perStoreDay: 95, respond: 'stock', respondName: '提前囤货锁价', respondCost: 90000 },
  reg:  { name: '食安检查趋严', perStoreDay: 80, respond: 'comply', respondName: '各店提前自查整改', respondCost: 70000 },
};
var RIVAL_WASHOUT_ORDER = ['food', 'rent', 'reg'];
var RIVAL_WASHOUT_VACANCY_KEEP = 0.85; // 洗牌期空铺再便宜一截
var RIVAL_WASHOUT_DISTRESS_RESERVE = 1.7; // 洗牌期储备低于此数就开始收缩（平时 1.2）                                    // 城里正热榜条数

/* 品牌种子（稿 §2.2；cash 为稿未给数值的暂定值，按店数 / 财力排：老广记钱多店多、
 * 粤陈记高端、味先生走量、点都德小而专——日后只改这里） */
var RIVAL_BRAND_SEED = [
  { id: 'yuechen',     name: '粤陈记',       trait: '品质高端', aggr: 70, priceIdx: 1.15, quality: 88, delivFocus: 20, storesGZ: 14, cash: 2600000, kind: '粤菜', dynamic: '珠江新城新开旗舰店 · 距我方 800 米' },
  { id: 'weixiansheng', name: '味先生',      trait: '低价走量', aggr: 80, priceIdx: 0.85, quality: 62, delivFocus: 45, storesGZ: 9,  cash: 1500000, kind: '快餐', dynamic: '工作日双人餐 6.8 折促销中' },
  { id: 'laoguang',    name: '老广记',       trait: '快速扩张', aggr: 75, priceIdx: 0.95, quality: 70, delivFocus: 30, storesGZ: 22, cash: 4200000, kind: '粤菜', dynamic: '老字号品牌 · 推出平价快餐线' },
  { id: 'diandou',     name: '点都德式茶楼', trait: '外卖专攻', aggr: 50, priceIdx: 1.0,  quality: 78, delivFocus: 90, storesGZ: 6,  cash: 1200000, kind: '茶楼', dynamic: '早茶时段排队王 · 客群重叠低' },
];
/* 实体店种子（稿 §2.3：先行落地 4 家，与 BIZ.rivals 现有文案对应，不凭空新增）；
 * anchorName / anchorZone 用于在玩家门店表里找锚点店；distKm 为对锚点店的距离（设计值） */
var RIVAL_STORE_SEED = [
  { id: 'rs-yuechen-zjxc', brandId: 'yuechen', name: '粤陈记·珠江新城旗舰店', zone: '珠江新城', kind: '粤菜', anchorName: '行无疆·广州1店', anchorZone: '珠江新城', distKm: 0.8, seats: 90, openedAgo: 6 },
  { id: 'rs-wei-kechun', brandId: 'weixiansheng', name: '味先生·客村店', zone: '客村商圈', kind: '快餐', anchorName: '', anchorZone: '客村', distKm: 0.9, seats: 60, openedAgo: 40, promoSeed: true },
  { id: 'rs-laoguang-jnx', brandId: 'laoguang', name: '老广记·江南西店', zone: '江南西商圈', kind: '粤菜', anchorName: '', anchorZone: '江南西', distKm: 1.1, seats: 70, openedAgo: 90 },
  { id: 'rs-diandou-tx', brandId: 'diandou', name: '点都德式茶楼·体育西店', zone: '体育西商圈', kind: '茶楼', anchorName: '', anchorZone: '体育西', distKm: 0.7, seats: 80, openedAgo: 60 },
];
/* 无锚点门店坐标时用的商圈中心 [lng, lat]（与 citystats 区中心口径接近，仅作回退） */
var RIVAL_ZONE_CENTER = { '珠江新城': [113.325, 23.117], '客村': [113.317, 23.095], '江南西': [113.265, 23.095], '体育西': [113.325, 23.135] };

var RIVALS_READY = false; // 就绪旗：函数声明会提升、var 初始化不会，守卫只认它（同 DELIV_READY 教训）

/* ================= 工具：确定性随机 / 距离 / 玩家门店 =================
 * 判定随机与 SIM 同源风格（mulberry 式，见 sim.js _simRng / delivery.js _delivRng）：
 * SIM 未暴露可调用的种子随机函数，故本模块自带带种子的确定性随机——种子 = 域内 rngSeed
 * （随存档走）拼 day + brandId + salt，同存档同天数重跑结果一致（稿 §3 总则 / §6.3）。 */
function _rivalHash(s) { s = String(s == null ? '' : s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _rivalRng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rivalRand(day, brandId, salt) {
  var st = null; try { st = GAME.state.rivals; } catch (e) {}
  var base = (st && st.rngSeed) ? st.rngSeed : RIVAL_SEED_RNG;
  return _rivalRng(base + _rivalHash(day + '|' + brandId + '|' + salt))();
}
function _rivalClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
/* v2.53 难度消费：对手自主出手的轻重读 paceRivalFactor()（轻松 0.8 / 标准 1 /
 * 挑战 1.25，pace.js 未加载或读不到时恒 1，标准档零变化）。只乘「要不要出手」
 * 的发起概率（挖角/抢点/贴身开店/促销降价/上新/研发/扩张/收购/融资/品牌动作/
 * 接空铺），不乘金额、时长、选名等结果量，也不改冷却、资金、观察期等硬闸门。
 * 封顶防失衡：系数本身钳在 [0.5, 1.5]；乘完概率封顶 0.95，但原概率本就
 * 高于 0.95 的（规划取向叠满时可超 1）挑战档不反降、只保持原值，轻松档照常
 * 打折——保证难度越高手越勤、越低越收敛，且标准档逐字不变。 */
function _rivalPaceFactor() {
  try {
    if (typeof paceRivalFactor === 'function') {
      var f = paceRivalFactor();
      if (typeof f === 'number' && isFinite(f) && f > 0) return _rivalClamp(f, 0.5, 1.5);
    }
  } catch (e) {}
  return 1;
}
function _rivalPaceChance(base) {
  if (!(typeof base === 'number' && isFinite(base) && base > 0)) return base;
  var f = _rivalPaceFactor();
  if (f === 1) return base;
  return Math.min(base * f, Math.max(0.95, base));
}
function _rivalDistKm(aLat, aLng, bLat, bLng) {
  if (typeof aLat !== 'number' || typeof aLng !== 'number' || typeof bLat !== 'number' || typeof bLng !== 'number') return null;
  var dLat = (aLat - bLat) * 111.32, dLng = (aLng - bLng) * 111.32 * Math.cos(aLat * Math.PI / 180);
  return Math.sqrt(dLat * dLat + dLng * dLng);
}
function _rivalPlayerStores() {
  var list = [];
  try { list = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  return list;
}
/* v2.11：候选铺位表 BIZ.sites（展示层，不进存档；缺席时按空表处理） */
function _rivalSites() {
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.sites)) return BIZ.sites; } catch (e) {}
  return [];
}
var _rivalTickDay = null; // 日推进补跑期间正在处理的那一天（见 rivalDayTick），平时为 null
function _rivalNowDay() {
  if (typeof _rivalTickDay === 'number') return _rivalTickDay;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return 214;
}
function _rivalDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + ((Math.floor(day) || 214) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
/* 对手店到某玩家店的距离：锚点店用种子 / 立项时记下的 distKm；有双方坐标用直线距离；
 * 都没有时同商圈记 1.2 km、异商圈视为 99 km（不产生压力）。 */
function _rivalStoreDist(rStore, pStore) {
  if (!rStore || !pStore) return 99;
  if (rStore.anchorStoreId != null && String(rStore.anchorStoreId) === String(pStore.id) && typeof rStore.distKm === 'number') return rStore.distKm;
  var d = _rivalDistKm(rStore.lat, rStore.lng, (typeof pStore.lat === 'number') ? pStore.lat : null, (typeof pStore.lng === 'number') ? pStore.lng : null);
  if (d != null) return d;
  if (rStore.zone && pStore.zone && String(pStore.zone).indexOf(String(rStore.zone).replace(/商圈$/, '')) >= 0) return 1.2;
  return 99;
}
function _rivalKindMatch(rStore, pStore) {
  if (!rStore || !pStore) return false;
  if (rStore.kind && pStore.kind) return rStore.kind === pStore.kind;
  return false; // 品类不明按不同处理（压力打折，不凭空全额）
}
function _rivalDistTier(distKm) {
  for (var i = 0; i < RIVAL_DIST_TIERS.length; i++) if (distKm <= RIVAL_DIST_TIERS[i][0]) return RIVAL_DIST_TIERS[i][1];
  return 1;
}
function _rivalApplyKind(f, sameKind) {
  if (f >= 1 || sameKind) return f;
  return f * (1 + (1 - f) * RIVAL_KIND_MISMATCH); // 稿 §6.1 原式
}

/* ================= 动态对手公司层（v2.39）：钱 / 店 / 人 / 打法 / 势头 =================
 * 每家对手是一家真公司：有自己的现金（brands[].cash 既有）、广州门店数、员工数、
 * 打法（扩张型 / 价格型 / 品质型 / 保守型）与品牌势头；状态全挂 brands[].company，
 * 老档缺字段按当下店数与打法补齐（不追溯历史），已并入 / 已退出的品牌不再复活。 */
function _rivalCoStaffPerStore(brand) {
  return RIVAL_CO_STAFF_PER_STORE[brand && brand.kind] || RIVAL_CO_STAFF_DEFAULT;
}
function _rivalCoStrategyOf(brand) {
  if (!brand) return '保守型';
  if (RIVAL_CO_STRATEGY_SEED[brand.id]) return RIVAL_CO_STRATEGY_SEED[brand.id];
  if ((brand.priceIdx || 1) <= 0.9) return '价格型';
  if ((brand.quality || 0) >= 82) return '品质型';
  if ((brand.aggr || 0) >= 72) return '扩张型';
  return '保守型';
}
function _rivalCoEnsureBrand(brand, day) {
  if (!brand) return null;
  if (!brand.company || typeof brand.company !== 'object') brand.company = {};
  var c = brand.company, stores = Math.max(0, brand.storesGZ || 0);
  if (!c.strategy) c.strategy = _rivalCoStrategyOf(brand);
  if (typeof c.staff !== 'number') c.staff = stores * _rivalCoStaffPerStore(brand);
  if (typeof c.momentum !== 'number') c.momentum = _rivalClamp(Math.round(42 + ((brand.quality || 70) - 60) * 0.6 + ((brand.aggr || 50) - 50) * 0.15), 20, 85);
  if (typeof c.baseStores !== 'number') c.baseStores = stores; // 补齐当天的店数作对照，不编历史
  if (typeof c.peakStores !== 'number') c.peakStores = stores;
  ['opened', 'closed', 'acquired', 'sold', 'distressDays'].forEach(function (k) { if (typeof c[k] !== 'number') c[k] = 0; });
  ['lastDecideDay', 'lastCloseDay', 'lastExpandDay', 'lastRdDay', 'lastPriceCutDay'].forEach(function (k) { if (typeof c[k] !== 'number') c[k] = -999; });
  if (!Array.isArray(c.hist)) c.hist = [];
  if (typeof c.lastMove !== 'string') c.lastMove = '';
  if (typeof c.sinceDay !== 'number') c.sinceDay = (typeof day === 'number' ? day : _rivalNowDay());
  _rivalFounderEnsure(brand); // v2.42 创始人性格（老档按种子补，不追溯）
  _rivalPlanEnsure(brand, typeof day === 'number' ? day : _rivalNowDay()); // v2.42 三年规划
  return c;
}
function _rivalCoEnsure(st) {
  (st.brands || []).forEach(function (b) { _rivalCoEnsureBrand(b, st.seedDay); });
  if (typeof st.lastCoAcquireDay !== 'number') st.lastCoAcquireDay = -999;
  return st;
}
function _rivalCoExited(brand) { return !!(brand && (brand.exited || brand.stance === '已并入' || brand.stance === '已退出')); }
/* 储备月数：手里的钱够全广州门店撑几个月（店数为 0 时按无店处理） */
function _rivalCoReserveMonths(brand) {
  var stores = Math.max(0, (brand && brand.storesGZ) || 0);
  if (!stores) return 0;
  return Math.max(0, (brand.cash || 0)) / (stores * RIVAL_CO_RESERVE_PER_STORE_MONTH);
}
function _rivalCoFundLabel(brand) {
  if (_rivalCoExited(brand)) return brand.stance === '已并入' ? '已并入行无疆' : '已退出广州';
  var m = _rivalCoReserveMonths(brand);
  return m >= 6 ? '宽裕' : m >= 3 ? '平稳' : m >= 1.5 ? '承压' : '枯竭';
}
function _rivalCoMomentumLabel(brand) {
  if (_rivalCoExited(brand)) return '已退出';
  var v = (brand.company && typeof brand.company.momentum === 'number') ? brand.company.momentum : 50;
  return v >= 68 ? '势头正盛' : v >= 50 ? '势头平稳' : v >= 35 ? '势头走弱' : '势头低迷';
}

/* ================= 状态：GAME.state.rivals 懒种子（稿 §2.1，照 delivery.js dstate 写法） ================= */
function rivalState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    st = rivalSeed(_rivalNowDay());
    try { GAME.state.rivals = st; } catch (e) {}
    rivalRecomputePressure(st, _rivalNowDay());
    rivalSyncBIZ();
  }
  /* 老存档缺新字段按缺省补齐（稿 §9） */
  if (!Array.isArray(st.brands)) st.brands = [];
  if (!Array.isArray(st.stores)) st.stores = [];
  if (!st.pressure || typeof st.pressure !== 'object') st.pressure = {};
  if (!Array.isArray(st.poach)) st.poach = [];           // 二期挖角（稿 §3.3），v2.11 真实现
  if (!st.siteWatch || typeof st.siteWatch !== 'object') st.siteWatch = {}; // 三期抢点（稿 §3.4），v2.11 真实现
  if (!st.siteSeen || typeof st.siteSeen !== 'object') st.siteSeen = {}; // v2.11：点位首次见到日（下标 → 天数）
  if (!Array.isArray(st.dishActive)) st.dishActive = []; // v2.11：进行中对手新菜
  if (!Array.isArray(st.brandMoves)) st.brandMoves = []; // v2.40：进行中对手品牌动作
  if (!Array.isArray(st.vacancies)) st.vacancies = [];   // v2.40：关店空铺挂牌
  _rivalCounterEnsure(st); // v2.21：玩家反制状态（老档缺字段按空补齐）
  _rivalIndustryEnsure(st); // v2.31：联盟 / 协会 / 峰会（老档缺字段按未触发、未入会补齐）
  _rivalCoEnsure(st); // v2.39：对手公司层（老档按当下店数补员工 / 打法 / 势头，不追溯）
  if (typeof st.lastFinanceDay !== 'number') st.lastFinanceDay = (typeof st.seedDay === 'number' ? st.seedDay : _rivalNowDay()) - 999; // v2.11：全场上次融资日
  /* v2.11：品牌级上次动作日（老档按种子日 −999 补，冷却立即放行，不追溯） */
  var _seedD = (typeof st.seedDay === 'number') ? st.seedDay : _rivalNowDay();
  st.brands.forEach(function (b) {
    if (typeof b.lastPoachDay !== 'number') b.lastPoachDay = _seedD - 999;
    if (typeof b.lastSiteDay !== 'number') b.lastSiteDay = _seedD - 999;
    if (typeof b.lastDishDay !== 'number') b.lastDishDay = _seedD - 999;
    if (typeof b.lastFinanceDay !== 'number') b.lastFinanceDay = _seedD - 999;
    if (typeof b.lastBrandMoveDay !== 'number') b.lastBrandMoveDay = _seedD - 999; // v2.40
  });
  /* v2.11：现有点位首次见到日记为种子日（老档不追溯种子日之前的静置，避免更新当天立刻被盯） */
  try {
    var _sites = (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.sites)) ? BIZ.sites : [];
    for (var _si = 0; _si < _sites.length; _si++) if (typeof st.siteSeen[_si] !== 'number') st.siteSeen[_si] = _seedD;
  } catch (e) {}
  if (!Array.isArray(st.log)) st.log = [];
  if (!Array.isArray(st.settleLog)) st.settleLog = [];   // 对手日结审计（与大事记分开，免刷屏）
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._day !== 'number') st._day = -1;
  if (typeof st.rngSeed !== 'number') st.rngSeed = RIVAL_SEED_RNG;
  if (!st.unlock) st.unlock = rivalUnlockFor(st.seedDay || _rivalNowDay());
  return st;
}
function rivalUnlockFor(seedDay) {
  /* 新档（种子日在开局排期内）：观察期 214 起 30 天 → 促销 244 / 开店·抢点 251 / 挖角 258（稿 §7）；
   * 老存档（种子日已过开局排期）：从种子日起 7 天宽限后梯次开放。 */
  var fresh = (seedDay <= 214 + RIVAL_OBSERVE_DAYS);
  var promoDay = fresh ? (214 + RIVAL_OBSERVE_DAYS) : (seedDay + RIVAL_UNLOCK_GAP_DAYS);
  return {
    promo: promoDay,
    open: promoDay + RIVAL_UNLOCK_GAP_DAYS,
    site: promoDay + RIVAL_UNLOCK_GAP_DAYS,
    poach: promoDay + RIVAL_UNLOCK_GAP_DAYS * 2,
    finance: promoDay + RIVAL_UNLOCK_GAP_DAYS, // v2.11：与开店 / 抢点同档（新档 251，老档种子日 +14）
    dish: promoDay,                            // v2.11：与促销同档（新档 244，老档种子日 +7）
  };
}
function _rivalAnchorFor(seed, stores) {
  var i, s;
  if (seed.anchorName) { for (i = 0; i < stores.length; i++) { s = stores[i]; if (s.name === seed.anchorName) return s; } }
  if (seed.anchorZone) { for (i = 0; i < stores.length; i++) { s = stores[i]; if (s.city === '广州' && s.zone && String(s.zone).indexOf(seed.anchorZone) >= 0) return s; } }
  for (i = 0; i < stores.length; i++) { if (stores[i].city === '广州') return stores[i]; }
  return null;
}
function rivalSeed(seedDay) {
  var stores = _rivalPlayerStores();
  var st = {
    brands: [], stores: [], pressure: {}, poach: [], siteWatch: {}, siteSeen: {},
    dishActive: [], brandMoves: [], vacancies: [], lastFinanceDay: seedDay - 999,
    counter: { lock: {}, dish: {}, lockLast: {}, dishLast: {}, poachLast: {} }, // v2.21 玩家反制
    industry: _rivalIndustryDefault(seedDay), // v2.31 联盟 / 协会 / 峰会
    lastCoAcquireDay: -999, // v2.39：全场上次对手间收购门店日
    log: [], settleLog: [], seq: 0, _day: seedDay, rngSeed: RIVAL_SEED_RNG,
    seedDay: seedDay, lastOpenDay: -999, unlock: rivalUnlockFor(seedDay),
  };
  /* 现有点位首次见到日 = 种子日（静置时钟从种子日起算） */
  try {
    var _seedSites = (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.sites)) ? BIZ.sites : [];
    for (var _ssi = 0; _ssi < _seedSites.length; _ssi++) st.siteSeen[_ssi] = seedDay;
  } catch (e) {}
  RIVAL_BRAND_SEED.forEach(function (b, i) {
    st.brands.push({
      id: b.id, name: b.name, trait: b.trait, cash: b.cash, aggr: b.aggr,
      priceIdx: b.priceIdx, quality: b.quality, delivFocus: b.delivFocus,
      storesGZ: b.storesGZ, kind: b.kind, color: RIVAL_BRAND_COLORS[b.id] || '#999999',
      nextActDay: seedDay + 3 + i * 2, stance: '进攻', dynamic: b.dynamic,
      backlashUntil: 0, backlashMult: 0.5, // 二期 · 抹黑反噬窗口（CRISIS-DESIGN §8.1）
      lastPoachDay: seedDay - 999, lastSiteDay: seedDay - 999, // v2.11：品牌上次挖角 / 抢点日
      lastDishDay: seedDay - 999, lastFinanceDay: seedDay - 999, // v2.11：品牌上次上新 / 融资日
      lastBrandMoveDay: seedDay - 999, // v2.40：品牌上次品牌动作日
    });
    _rivalCoEnsureBrand(st.brands[st.brands.length - 1], seedDay); // v2.39 公司层种子（员工 / 打法 / 势头）
  });
  RIVAL_STORE_SEED.forEach(function (sd) {
    var anchor = _rivalAnchorFor(sd, stores);
    var lat = null, lng = null;
    if (anchor && typeof anchor.lat === 'number' && typeof anchor.lng === 'number') {
      var h = _rivalHash(sd.id);
      lat = +(anchor.lat + (((h % 9) - 4) * 0.0018)).toFixed(5);   // 确定性偏移（稿 §2.3，不用随机数）
      lng = +(anchor.lng + ((((h >> 4) % 9) - 4) * 0.0022)).toFixed(5);
    } else if (RIVAL_ZONE_CENTER[sd.anchorZone]) {
      lng = RIVAL_ZONE_CENTER[sd.anchorZone][0]; lat = RIVAL_ZONE_CENTER[sd.anchorZone][1];
    }
    var rs = {
      id: sd.id, brandId: sd.brandId, name: sd.name, zone: sd.zone, kind: sd.kind,
      lat: lat, lng: lng, anchorStoreId: anchor ? anchor.id : null, distKm: sd.distKm,
      state: '营业中', openDay: seedDay - (sd.openedAgo || 0), promoUntil: 0, promoStartDay: 0,
      promoKind: '', promoChannel: 'dinein', seats: sd.seats,
    };
    if (sd.promoSeed) { // 与 BIZ 文案对齐：味先生种子时正在做双人餐活动（既有状态，非观察期新动作）
      rs.promoStartDay = seedDay - 2; rs.promoUntil = seedDay + 5; rs.promoKind = '工作日双人餐 6.8 折';
    }
    st.stores.push(rs);
  });
  return st;
}
function rivalBrand(id) {
  var st = rivalState();
  for (var i = 0; i < st.brands.length; i++) if (st.brands[i].id === id) return st.brands[i];
  return null;
}
function rivalStoreById(id) {
  var st = rivalState();
  for (var i = 0; i < st.stores.length; i++) if (st.stores[i].id === id) return st.stores[i];
  return null;
}

/* ================= 大事记 / 事件 / 动态 ================= */
function rivalLog(st, brandId, kind, text, day) {
  st.log.push({ day: day, brandId: brandId, kind: kind, text: text });
  if (st.log.length > RIVAL_LOG_CAP) st.log.splice(0, st.log.length - RIVAL_LOG_CAP);
}
function rivalEvent(text, sub) {
  try {
    if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)) EVENTS.unshift({ ic: '🆚', tx: text, sub: sub || '竞品动态 · 实时推送', fly: null });
  } catch (e) {}
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '竞品情报', text, '经营'); } catch (e) {}
}

/* ================= 竞争系数（稿 §6.1：纯函数，无副作用、不写状态） ================= */
/* 单来源系数明细：返回 [{brandId, kind:'distance'|'promo', factor, note}]（note 为世界内说法） */
function rivalPressureParts(store, day) {
  var parts = [];
  if (!store) return parts;
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null; } catch (e) { st = null; }
  if (!st || !Array.isArray(st.stores)) return parts;
  if (typeof day !== 'number') day = _rivalNowDay();
  var myPrice = rivalGetPriceFactor(store);
  st.stores.forEach(function (rs) {
    if (rs.state !== '营业中') return;
    if (typeof rs.openDay === 'number' && rs.openDay > day) return;
    var brand = null;
    for (var i = 0; i < st.brands.length; i++) if (st.brands[i].id === rs.brandId) brand = st.brands[i];
    var dist = _rivalStoreDist(rs, store);
    var sameKind = _rivalKindMatch(rs, store);
    var df = _rivalDistTier(dist);
    if (df < 1) {
      var _baseF = _rivalApplyKind(df, sameKind);
      /* v2.21 会员锁客与抹黑反噬取最强一档，不叠加 */
      var _distF = Math.max(_rivalReliefFactor(brand, _baseF, day), _rivalCounterFactor(st, 'lock', rs.brandId, store.id, _baseF, day));
      parts.push({ brandId: rs.brandId, kind: 'distance', factor: _distF, note: rs.name + '就在附近（约 ' + (Math.round(dist * 10) / 10) + ' 公里）' });
    }
    /* 促销：2 km 内、同品类（或同商圈）才压堂食；外卖渠道促销不走这里（稿 §6.1 / §6.2） */
    if (rs.promoUntil && day >= (rs.promoStartDay || 0) && day <= rs.promoUntil && rs.promoChannel !== 'deliv') {
      var inRange = dist <= RIVAL_PROMO_RADIUS_KM;
      var kindOk = sameKind || (rs.zone && store.zone && String(store.zone).indexOf(String(rs.zone).replace(/商圈$/, '')) >= 0);
      if (inRange && kindOk && brand) {
        var gap = myPrice - (brand.priceIdx || 1);
        var pf = RIVAL_PROMO_CAP - RIVAL_PROMO_SLOPE * Math.max(0, gap - RIVAL_PROMO_PARITY);
        pf = _rivalClamp(pf, RIVAL_PROMO_BASE, RIVAL_PROMO_CAP);
        var pfOrig = pf;
        // v1.6 沉浸感 #5：玩家选了「不跟降，做促销」且促销在烧钱时，客流系数回到 0.96
        try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immPromoActiveFor === 'function' && immPromoActiveFor(store.id, day)) pf = RIVAL_PROMO_CAP; } catch (e) {}
        /* v2.21 会员锁客按原始促销系数算，与促销烧钱 / 抹黑反噬取最强一档，不重复计数 */
        var _promoF = Math.max(_rivalReliefFactor(brand, pf, day), _rivalCounterFactor(st, 'lock', rs.brandId, store.id, pfOrig, day));
        parts.push({ brandId: rs.brandId, kind: 'promo', factor: _promoF, note: rs.name + '正在做「' + (rs.promoKind || '限时活动') + '」' });
      }
    }
  });
  /* v2.11 · 对手新菜（需求侧，14 天）：只压广州我方门店中品类落在映射表里的店，
   * 多道新菜同店连乘；只走 rivalPressureFactor，不碰口碑域。 */
  if (store.city === '广州' && Array.isArray(st.dishActive)) {
    st.dishActive.forEach(function (d) {
      if (!d || day < d.startDay || day > d.endDay) return;
      var brand = null;
      for (var i = 0; i < st.brands.length; i++) if (st.brands[i].id === d.brandId) brand = st.brands[i];
      if (!brand || _rivalCoExited(brand)) return; // v2.40 已退出品牌的新菜不再压客流
      var kinds = RIVAL_DISH_KIND_MAP[brand.kind] || [];
      if (kinds.indexOf(store.kind) < 0) return;
      /* v2.21 同品类老客价只减新菜这一项压力（会员锁客不管新菜，两招不重复计数） */
      parts.push({ brandId: d.brandId, kind: 'dish', factor: _rivalCounterFactor(st, 'dish', d.brandId, store.id, RIVAL_DISH_FACTOR, day), note: d.dishName + '刚上市，不少客人跑去尝鲜' });
    });
  }
  /* v2.40 · 对手品牌动作（发布会 / 快闪等，10 天）：与新菜同口径压广州同品类门店，
   * 已退出品牌不产生；会员锁客不管品牌动作（与新菜同理，两招不重复计数）。 */
  if (store.city === '广州' && Array.isArray(st.brandMoves)) {
    st.brandMoves.forEach(function (m) {
      if (!m || day < m.startDay || day > m.endDay) return;
      var brand = null;
      for (var i = 0; i < st.brands.length; i++) if (st.brands[i].id === m.brandId) brand = st.brands[i];
      if (!brand || _rivalCoExited(brand)) return;
      var kinds = RIVAL_DISH_KIND_MAP[brand.kind] || [];
      if (kinds.indexOf(store.kind) < 0) return;
      parts.push({ brandId: m.brandId, kind: 'brand-move', factor: RIVAL_BRAND_MOVE_FACTOR, note: brand.name + '正办「' + m.name + '」，附近客人被吸引过去了' });
    });
  }
  /* v2.40 · 空铺拖累街区：挂牌中的空铺 1 公里内人气稍差（每间 ×0.995、最多两间），
   * 被接手或撤牌后立刻恢复；没有空铺时不产生任何一项。 */
  if (store.city === '广州' && Array.isArray(st.vacancies)) {
    var _drag = 0;
    st.vacancies.forEach(function (v) {
      if (!v || v.state !== '挂牌中' || _drag >= RIVAL_VACANCY_DRAG_MAX) return;
      if (_rivalStoreDist(v, store) > RIVAL_VACANCY_DRAG_RADIUS_KM) return;
      _drag++;
      parts.push({ brandId: null, kind: 'vacancy', factor: RIVAL_VACANCY_DRAG_FACTOR, note: (v.zone || '附近') + '有间空铺还挂着牌，街面上冷清了些' });
    });
  }
  /* v2.31 联盟围剿 / 峰会曝光与边缘化 / 协会荣誉：未触发时不产生任何一项 */
  _rivalIndustryTrafficParts(st, store, day).forEach(function (p) { parts.push(p); });
  return parts;
}
/* 稿 §6.1 的 rivalPressureFactor：各来源连乘，下限 RIVAL_FACTOR_FLOOR(0.72) */
function rivalPressureFactor(store, day) {
  var parts = rivalPressureParts(store, day), f = 1;
  for (var i = 0; i < parts.length; i++) f *= parts[i].factor;
  return Math.max(RIVAL_FACTOR_FLOOR, f);
}
/* 二期 · 抹黑反噬（CRISIS-DESIGN §8.1）：该品牌被揭穿抹黑后窗口期内，其贴身
 * 门店施加的竞争压力减半——压力效果减半（系数向 1 靠拢一半），走既有压力重算，
 * 不新造系数；窗口按品牌 backlashUntil 计，过期自动恢复。 */
function _rivalReliefFactor(brand, factor, day) {
  if (!brand || typeof brand.backlashUntil !== 'number' || day > brand.backlashUntil) return factor;
  var m = (typeof brand.backlashMult === 'number') ? brand.backlashMult : 0.5;
  return 1 - (1 - factor) * m;
}
/* 外卖侧系数（稿 §6.2）：点都德外卖促销期间 0.92，否则 1；拼接方乘进 delivDemandFactor 结果 */
function rivalDelivFactor(day) {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null; } catch (e) { st = null; }
  if (!st || !Array.isArray(st.stores)) return 1;
  if (typeof day !== 'number') day = _rivalNowDay();
  for (var i = 0; i < st.stores.length; i++) {
    var rs = st.stores[i];
    if (rs.state !== '营业中' || !rs.promoUntil || day < (rs.promoStartDay || 0) || day > rs.promoUntil || rs.promoChannel !== 'deliv') continue;
    var brand = null;
    for (var j = 0; j < st.brands.length; j++) if (st.brands[j].id === rs.brandId) brand = st.brands[j];
    if (brand && (brand.delivFocus || 0) >= RIVAL_DELIV_FOCUS_MIN) return RIVAL_DELIV_PROMO_FACTOR;
  }
  return 1;
}

/* ================= 调价 priceFactor（稿 §5.2：门店对象字段，本域管理缺省） ================= */
function rivalGetPriceFactor(store) {
  if (!store) return 1.0;
  var v = (typeof store.priceFactor === 'number') ? store.priceFactor : 1.0; // 老存档无字段按 1.0 读（稿 §9）
  return RIVAL_PRICE_TIERS.indexOf(v) >= 0 ? v : 1.0;
}
function rivalSetPriceFactor(store, v) {
  if (!store || RIVAL_PRICE_TIERS.indexOf(v) < 0) return false;
  store.priceFactor = v;
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) { GAME._bump(); GAME.emit('stores', { type: 'priceFactor', id: store.id, priceFactor: v }); } } catch (e) {}
  return true;
}
/* 价格客流弹性（稿 §5.2：降价 +6%/档、涨价 −5%/档）；缺省 1.0 时恒 1，不动存量数字 */
function rivalPriceTrafficFactor(store) {
  var v = rivalGetPriceFactor(store);
  var f = RIVAL_PRICE_TRAFFIC[String(v)];
  return (typeof f === 'number') ? f : 1;
}

/* ================= 派生：威胁 / 进行中动作 / 压力重算（稿 §2.4） ================= */
function rivalThreatOf(st, brandId) {
  var total = 0, day = _rivalNowDay();
  _rivalPlayerStores().forEach(function (ps) {
    var parts = rivalPressureParts(ps, day), f = 1, hit = false;
    parts.forEach(function (p) { if (p.brandId === brandId) { f *= p.factor; hit = true; } });
    if (hit) total += (1 - f);
  });
  (st.stores || []).forEach(function (rs) { if (rs.brandId === brandId && rs.state === '筹备中') total += 0.08; });
  var _al = st.industry && st.industry.alliance;
  if (_al && _al.state === '围剿中' && (_al.members || []).indexOf(brandId) >= 0) total += 0.06; // v2.31 在盟成员威胁上调
  return total >= RIVAL_THREAT_HIGH ? '高' : total >= RIVAL_THREAT_MID ? '中' : '低';
}
function rivalActiveActions() {
  var st = rivalState(), day = _rivalNowDay(), out = [];
  st.stores.forEach(function (rs) {
    var brand = rivalBrand(rs.brandId);
    if (rs.state === '筹备中') out.push({ kind: 'open', brandId: rs.brandId, brandName: brand ? brand.name : '', storeId: rs.id, storeName: rs.name, daysLeft: Math.max(0, (rs.openDay || day) - day), text: rs.name + '筹备中，还有 ' + Math.max(0, (rs.openDay || day) - day) + ' 天开业' });
    if (rs.state === '营业中' && rs.promoUntil && day <= rs.promoUntil) out.push({ kind: 'promo', brandId: rs.brandId, brandName: brand ? brand.name : '', storeId: rs.id, storeName: rs.name, daysLeft: Math.max(0, rs.promoUntil - day), text: rs.name + '「' + (rs.promoKind || '限时活动') + '」进行中，还剩 ' + Math.max(0, rs.promoUntil - day) + ' 天' });
  });
  /* v2.11 · 进行中挖角 */
  (st.poach || []).forEach(function (p) {
    if (!p || p.state !== '进行中') return;
    var brand = rivalBrand(p.brandId);
    out.push({ kind: 'poach', brandId: p.brandId, brandName: brand ? brand.name : '', poachId: p.id, empId: p.empId, empName: p.empName, daysLeft: Math.max(0, p.deadlineDay - day), text: (brand ? brand.name : '对手') + '找上了' + p.empName + '，还剩 ' + Math.max(0, p.deadlineDay - day) + ' 天要答复' });
  });
  /* v2.11 · 盯梢中点位 */
  Object.keys(st.siteWatch || {}).forEach(function (k) {
    var w = st.siteWatch[k];
    if (!w || w.state !== '盯梢中') return;
    var brand = rivalBrand(w.brandId);
    var row = _rivalSites()[+k];
    out.push({ kind: 'site', brandId: w.brandId, brandName: brand ? brand.name : '', siteIndex: +k, siteName: row ? row[0] : '', daysLeft: Math.max(0, w.deadlineDay - day), text: (brand ? brand.name : '对手') + '正在跟' + (row ? row[0] : '一个铺位') + '的房东谈，还剩 ' + Math.max(0, w.deadlineDay - day) + ' 天' });
  });
  /* v2.11 · 热乎期内的对手新菜 */
  (st.dishActive || []).forEach(function (d) {
    if (!d || day > d.endDay) return;
    var brand = rivalBrand(d.brandId);
    out.push({ kind: 'dish', brandId: d.brandId, brandName: brand ? brand.name : '', dishName: d.dishName, daysLeft: Math.max(0, d.endDay - day), text: (brand ? brand.name : '对手') + '新菜「' + d.dishName + '」上了，还剩 ' + Math.max(0, d.endDay - day) + ' 天热乎劲' });
  });
  /* v2.40 · 进行中品牌动作与挂牌空铺 */
  (st.brandMoves || []).forEach(function (m) {
    if (!m || day > m.endDay) return;
    var brand = rivalBrand(m.brandId);
    if (!brand || _rivalCoExited(brand)) return;
    out.push({ kind: 'brand-move', brandId: m.brandId, brandName: brand.name, moveName: m.name, storeId: m.storeId || null, zone: m.zone || '', daysLeft: Math.max(0, m.endDay - day), text: brand.name + '正办「' + m.name + '」' + (m.zone ? '（' + m.zone + '）' : '') + '，还剩 ' + Math.max(0, m.endDay - day) + ' 天' });
  });
  (st.vacancies || []).forEach(function (v) {
    if (!v || v.state !== '挂牌中') return;
    out.push({ kind: 'vacancy', brandId: v.fromBrandId, brandName: v.fromBrandName, vacancyId: v.id, storeName: v.name, zone: v.zone || '', price: rivalVacancyPrice(v, day), daysLeft: Math.max(0, v.expireDay - day), text: v.name + '关门后空铺挂牌，¥' + rivalVacancyPrice(v, day).toLocaleString() + ' 就能接手，还剩 ' + Math.max(0, v.expireDay - day) + ' 天' });
  });
  /* v2.39 钱枯竭的同行：正在收缩，空出的铺位与客人值得盯 */
  st.brands.forEach(function (b) {
    if (_rivalCoExited(b)) return;
    if (_rivalCoReserveMonths(b) < RIVAL_CO_DISTRESS_RESERVE || (b.cash || 0) < RIVAL_CO_DISTRESS_CASH) {
      out.push({ kind: 'company-distress', brandId: b.id, brandName: b.name, daysLeft: 0, text: b.name + '手头很紧，广州还剩 ' + (b.storesGZ || 0) + ' 家店，正在一家家收缩' });
    }
  });
  if (rivalWashoutActive(day)) { var _wk = RIVAL_WASHOUT_KINDS[st.industry.washout.kind] || {}; out.push({ kind: 'washout', brandId: null, daysLeft: Math.max(0, st.industry.washout.endDay - day), text: '行业洗牌期：' + (_wk.name || '') + '，撑不住的同行正在关店，还剩 ' + Math.max(0, st.industry.washout.endDay - day) + ' 天' }); }
  /* v2.31 联盟 / 标准表决 / 峰会邀请 */
  var ind = st.industry;
  if (ind && ind.alliance && ind.alliance.state === '围剿中') {
    var names = (ind.alliance.members || []).map(function (id) { var b = rivalBrand(id); return b ? b.name : id; }).join('、');
    out.push({ kind: 'alliance', brandId: null, brandName: names, daysLeft: Math.max(0, ind.alliance.endDay - day), text: names + '结了盟，正联手压我们的广州门店，还剩 ' + Math.max(0, ind.alliance.endDay - day) + ' 天' });
  }
  if (ind && ind.assoc) (ind.assoc.standards || []).forEach(function (s) {
    if (s.state === '表决中') out.push({ kind: 'standard-vote', brandId: null, standardId: s.id, daysLeft: Math.max(0, s.deadlineDay - day), text: '协会正在表决「' + s.title + '」，还剩 ' + Math.max(0, s.deadlineDay - day) + ' 天' });
  });
  if (ind && ind.summit && ind.summit.invite && ind.summit.invite.state === '待回复') {
    out.push({ kind: 'summit', brandId: null, daysLeft: Math.max(0, ind.summit.invite.day - day), text: '行业峰会邀请到了，还有 ' + Math.max(0, ind.summit.invite.day - day) + ' 天开会' });
  }
  return out;
}
function rivalRecomputePressure(st, day) {
  st.pressure = {};
  _rivalPlayerStores().forEach(function (ps) {
    var parts = rivalPressureParts(ps, day), f = 1;
    parts.forEach(function (p) { f *= p.factor; });
    st.pressure[ps.id] = { factor: Math.max(RIVAL_FACTOR_FLOOR, f), parts: parts, day: day };
  });
  return st.pressure;
}

/* ================= 回写展示层 BIZ.rivals（稿 §2.4） =================
 * 回写方式：BIZ.rivals 是 4 行数组 [品牌, '广州 N 家', 动态文案, 威胁等级]，按品牌名对行、
 * 整行替换三个动态字段（店数取 brands[].storesGZ、动态取该品牌最近一条大事记或当前状态、
 * 威胁取 rivalThreatOf）。营销页 secMarket 与城市总览 cityRivals() 的读取形状不变。 */
function rivalSyncBIZ() {
  var st = rivalState(), biz = null;
  try { biz = (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.rivals)) ? BIZ : null; } catch (e) { biz = null; }
  if (!biz) return false;
  st.brands.forEach(function (b) {
    var dyn = b.dynamic || '';
    for (var i = st.log.length - 1; i >= 0; i--) { if (st.log[i].brandId === b.id) { dyn = st.log[i].text; break; } }
    var row = null;
    for (var j = 0; j < biz.rivals.length; j++) if (biz.rivals[j][0] === b.name) { row = biz.rivals[j]; break; }
    var fresh = [b.name, '广州 ' + (b.storesGZ || 0) + ' 家', dyn, rivalThreatOf(st, b.id)];
    if (row) { row[1] = fresh[1]; row[2] = fresh[2]; row[3] = fresh[3]; }
    else biz.rivals.push(fresh);
  });
  return true;
}

/* ================= 对手行为（一期：开店 / 促销；其余守卫） ================= */
function _rivalActiveCount(st) {
  var day = _rivalNowDay(), n = 0;
  st.stores.forEach(function (rs) {
    if (rs.state === '筹备中') n++;
    if (rs.state === '营业中' && rs.promoUntil && day <= rs.promoUntil) n++;
  });
  /* v2.11：进行中挖角 + 盯梢中点位计入；融资（瞬时）与新菜（压力项非动作位）不计入 */
  (st.poach || []).forEach(function (p) { if (p && p.state === '进行中') n++; });
  Object.keys(st.siteWatch || {}).forEach(function (k) { if (st.siteWatch[k] && st.siteWatch[k].state === '盯梢中') n++; });
  return n;
}
function _rivalSpend(st, brand, amount, kind, text, day) {
  amount = Math.round(amount || 0);
  if (amount <= 0) return true;
  brand.cash -= amount;
  rivalLog(st, brand.id, kind, text + '（花了 ¥' + amount.toLocaleString() + '）', day);
  return brand.cash >= 0;
}
/* 二期 · 外部支出/扣款写口（CRISIS-DESIGN §17）：危机域经此二口动对手 cash，
 * 危机模块绝不直改 rivals 状态。externalSpend：对手花钱（如雇水军），账上不够
 * 不执行；externalDebit：反制索赔扣款，按实扣（账上不够扣多少是多少），返回实扣额。 */
function rivalExternalSpend(brandId, amount, kind, text) {
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return false;
  amount = Math.round(amount || 0);
  if (amount <= 0) return true;
  if (brand.cash < amount) return false;
  _rivalSpend(st, brand, amount, kind || 'spend', text || (brand.name + '对外支出'), day);
  rivalSyncBIZ();
  return true;
}
function rivalExternalDebit(brandId, amount, kind, text) {
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return 0;
  amount = Math.round(amount || 0);
  if (amount <= 0) return 0;
  var actual = Math.min(amount, Math.max(0, brand.cash));
  if (actual <= 0) return 0;
  _rivalSpend(st, brand, actual, kind || 'debit', text || (brand.name + '被扣款'), day);
  rivalSyncBIZ();
  return actual;
}
/* 二期 · 对手反噬（CRISIS-DESIGN §8.1）：抹黑被揭穿后，该品牌贴身门店的竞争
 * 压力在 untilDay 前减半（mult 缺省 0.5）；只写品牌字段，压力由重算生效。 */
function rivalApplyBacklash(brandId, untilDay, mult) {
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return false;
  brand.backlashUntil = Math.max(brand.backlashUntil || 0, untilDay);
  brand.backlashMult = (typeof mult === 'number') ? mult : 0.5;
  rivalLog(st, brandId, 'backlash', brand.name + '抹黑被揭穿，贴身门店的压力减轻（到 ' + _rivalDateTxt(untilDay) + ' 为止）', day);
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  return true;
}
/* ① 贴身开店：公示 → 筹备（地图虚线圈，二期呈现）→ 开业后产生距离压力（稿 §3.1）。
 * opts 可由测试 / 协调员强制指定 {brandId, anchorStoreId}；日常由日推进按三道闸门调用。 */
function rivalOpenStore(brandId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return null;
  if (brand.stance === '守势' || _rivalCoExited(brand)) return null; // v2.39 已退出不再出手
  if (st.stores.some(function (rs) { return rs.brandId === brandId && rs.state === '筹备中'; })) return null; // 单品牌同时筹备 ≤1
  if (_rivalActiveCount(st) >= RIVAL_MAX_ACTIVE) return null;
  var cost = Math.round(RIVAL_OPEN_COST_MIN + rivalRand(day, brandId, 'opencost' + st.seq) * (RIVAL_OPEN_COST_MAX - RIVAL_OPEN_COST_MIN));
  if (brand.cash < cost) return null; // 资金闸门
  /* 选目标：我方广州店里营收最高（或健康 ≥85）且 1.5 km 内无该品牌店的一家；
   * v2.11 抢点拿下（opts.siteZone）时优先落在该点位所在商圈 */
  var targets = _rivalPlayerStores().filter(function (ps) { return ps.city === '广州'; });
  targets.sort(function (a, b) { return (b.revenue || 0) - (a.revenue || 0); });
  var siteCore = opts.siteZone ? String(opts.siteZone).replace(/商圈$/, '') : '';
  if (siteCore) {
    targets.sort(function (a, b) {
      var am = (a.zone && String(a.zone).indexOf(siteCore) >= 0) ? 0 : 1;
      var bm = (b.zone && String(b.zone).indexOf(siteCore) >= 0) ? 0 : 1;
      if (am !== bm) return am - bm;
      return (b.revenue || 0) - (a.revenue || 0);
    });
  }
  var anchor = null;
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (opts.anchorStoreId != null && String(t.id) !== String(opts.anchorStoreId)) continue;
    if (!opts.anchorStoreId && !((t.revenue || 0) > 0 || (t.health || 0) >= RIVAL_OPEN_HEALTH_MIN)) continue;
    var near = st.stores.some(function (rs) { return rs.brandId === brandId && rs.state !== '已关店' && _rivalStoreDist(rs, t) <= RIVAL_OPEN_RADIUS_KM; }); // v2.39 关掉的店不再挡新店
    if (!near) { anchor = t; break; }
  }
  if (!anchor) return null;
  var prep = RIVAL_PREP_MIN_DAYS + Math.floor(rivalRand(day, brandId, 'prep' + st.seq) * (RIVAL_PREP_MAX_DAYS - RIVAL_PREP_MIN_DAYS + 1));
  var distKm = +(RIVAL_OPEN_NEAR_MIN_KM + rivalRand(day, brandId, 'dist' + st.seq) * (RIVAL_OPEN_NEAR_MAX_KM - RIVAL_OPEN_NEAR_MIN_KM)).toFixed(1);
  st.seq++;
  var zoneName = siteCore || anchor.zone || anchor.city || '广州';
  var rs = {
    id: 'rs-' + brandId + '-' + st.seq, brandId: brandId,
    name: opts.siteName ? (brand.name + '·' + opts.siteName) : (brand.name + '·' + String(zoneName).replace(/商圈$/, '') + '新店'),
    zone: opts.siteZone || anchor.zone || '', kind: brand.kind || '粤菜',
    lat: (typeof anchor.lat === 'number') ? +(anchor.lat + 0.004).toFixed(5) : null,
    lng: (typeof anchor.lng === 'number') ? +(anchor.lng + 0.005).toFixed(5) : null,
    anchorStoreId: anchor.id, distKm: distKm,
    state: '筹备中', openDay: day + prep, promoUntil: 0, promoStartDay: 0, promoKind: '', promoChannel: 'dinein',
    seats: brandId === 'yuechen' ? 90 : 65,
  };
  st.stores.push(rs);
  st.lastOpenDay = day;
  brand.nextActDay = day + RIVAL_OPEN_GAP_DAYS;
  _rivalSpend(st, brand, cost, 'open-announce', brand.name + '要在' + zoneName + '开新店，离' + anchor.name + '约 ' + Math.round(distKm * 1000) + ' 米', day);
  rivalEvent(brand.name + '将在' + zoneName + '开新店，离' + anchor.name + '约 ' + Math.round(distKm * 1000) + ' 米，预计 ' + prep + ' 天后开业', '竞品动态 · ' + zoneName);
  // v1.6 沉浸感 #5：对手开店时品牌总监当面递新闻（只入队，不改对手逻辑）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immRivalFlash === 'function') immRivalFlash({ kind: 'open', brandId: brandId, brandName: brand.name, storeId: rs.id, storeName: rs.name, anchorStoreId: anchor.id, anchorStoreName: anchor.name, zone: zoneName }); } catch (e) {}
  return rs;
}
/* ② 促销 / 价格战（堂食侧，稿 §3.2）：opts {brandId, storeId, days, kind, channel} 可强制指定。
 * channel 'deliv' 只登记不压堂食（外卖侧走 rivalDelivFactor，自动发起属二期）。 */
function rivalStartPromo(brandId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return null;
  if (brand.stance === '守势' || _rivalCoExited(brand)) return null; // v2.39 已退出不再出手
  if (st.stores.some(function (rs) { return rs.brandId === brandId && rs.promoUntil && day <= rs.promoUntil; })) return null; // 单品牌同时 ≤1 场
  if (_rivalActiveCount(st) >= RIVAL_MAX_ACTIVE) return null;
  var rs = opts.storeId ? rivalStoreById(opts.storeId) : null;
  if (!rs) { for (var i = 0; i < st.stores.length; i++) if (st.stores[i].brandId === brandId && st.stores[i].state === '营业中') { rs = st.stores[i]; break; } }
  if (!rs || rs.state !== '营业中') return null;
  var days = opts.days || (RIVAL_PROMO_MIN_DAYS + Math.floor(rivalRand(day, brandId, 'promodays' + st.seq) * (RIVAL_PROMO_MAX_DAYS - RIVAL_PROMO_MIN_DAYS + 1)));
  var burn = Math.round(RIVAL_PROMO_BURN_MIN + rivalRand(day, brandId, 'promoburn' + st.seq) * (RIVAL_PROMO_BURN_MAX - RIVAL_PROMO_BURN_MIN));
  if (brand.cash < burn * days) return null; // 资金闸门：连一场都烧不起就不开
  st.seq++;
  rs.promoStartDay = day; rs.promoUntil = day + days - 1;
  rs.promoKind = opts.kind || (brandId === 'weixiansheng' ? '工作日双人餐 6.8 折' : '新店开业限时活动');
  rs.promoChannel = (opts.channel === 'deliv') ? 'deliv' : 'dinein';
  rs.promoBurn = burn;
  brand.nextActDay = day + days + RIVAL_PROMO_GAP_DAYS;
  rivalLog(st, brandId, 'promo-start', rs.name + '开始做「' + rs.promoKind + '」，一连 ' + days + ' 天', day);
  rivalEvent(rs.name + '推出「' + rs.promoKind + '」，附近门店这几天会分走一些客人', '竞品动态 · ' + (rs.zone || '广州'));
  // v1.6 沉浸感 #5：对手降价/促销时品牌总监当面递新闻（只入队，不改对手逻辑；附离对手店最近的我方门店，供「跟降一档」落点）
  try {
    if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immRivalFlash === 'function') {
      var _immAnchor = null, _immBest = 1e9;
      try { _rivalPlayerStores().forEach(function (ps) { var dd = _rivalStoreDist(rs, ps); if (dd < _immBest) { _immBest = dd; _immAnchor = ps; } }); } catch (e2) {}
      immRivalFlash({ kind: 'promo', brandId: brandId, brandName: brand.name, storeId: rs.id, storeName: rs.name, anchorStoreId: _immAnchor ? _immAnchor.id : null, anchorStoreName: _immAnchor ? _immAnchor.name : '' });
    }
  } catch (e) {}
  return rs;
}
function rivalEndPromo(storeId, day, early) {
  var st = rivalState();
  var rs = rivalStoreById(storeId);
  if (!rs || !rs.promoUntil) return false;
  rs.promoUntil = 0; rs.promoStartDay = 0;
  var kind = rs.promoKind; rs.promoKind = ''; rs.promoBurn = 0;
  rivalLog(st, rs.brandId, 'promo-end', rs.name + '的「' + kind + '」' + (early ? '因为钱跟不上，提前收了' : '到期结束'), day);
  rivalEvent(rs.name + '的「' + kind + '」' + (early ? '提前结束' : '结束') + '了', '竞品动态 · ' + (rs.zone || '广州'));
  return true;
}
/* ================= 挖角（稿 §3.3，v2.11 真实现） ================= */
function _rivalEmpById(id) {
  var list = null;
  try { list = (typeof EMP !== 'undefined' && EMP) ? EMP : null; } catch (e) { list = null; }
  if (!list) return null;
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
  return null;
}
function _rivalEmpIntent(e) {
  try {
    if (typeof computeIntent === 'function') {
      var v = computeIntent(e);
      return (typeof v === 'number' && isFinite(v)) ? v : 0; // 字段未齐时公式得 NaN，按 0 计，不凭空进候选池
    }
  } catch (err) {}
  return 0;
}
function _rivalStoreIdForEmp(emp) {
  if (!emp || !emp.dept) return null;
  var list = _rivalPlayerStores();
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].name === emp.dept) return list[i].id;
  return null;
}
function _rivalDeptNameForEmp(emp) {
  if (!emp) return '';
  if (emp.slot === '店长') return emp.dept || ''; // 店长的 dept 是店名
  try { if (typeof deptById === 'function') { var d = deptById(emp.dept); if (d && d.name) return d.name; } } catch (e) {}
  return emp.dept || '';
}
function _rivalPoachCandidates(st, day) {
  var list = null;
  try { list = (typeof EMP !== 'undefined' && EMP) ? EMP : []; } catch (e) { list = []; }
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var e = list[i];
    if (!e || e.status !== '在职') continue;
    var intent = _rivalEmpIntent(e);
    if (intent < RIVAL_POACH_INTENT_MIN) continue;
    var skip = false;
    for (var j = 0; j < (st.poach || []).length; j++) {
      var p = st.poach[j];
      if (!p || p.empId !== e.id) continue;
      if (p.state === '进行中') { skip = true; break; }
      if (day - p.startDay < RIVAL_POACH_EMP_COOLDOWN) { skip = true; break; } // 同一人 60 天内不再挖
    }
    if (skip) continue;
    var isMgr = e.slot === '店长';
    var mgrHealth = -1;
    if (isMgr) {
      var sid = _rivalStoreIdForEmp(e);
      if (sid != null) {
        var s = null;
        try { s = (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeById === 'function') ? GAME.sel.storeById(sid) : null; } catch (e2) { s = null; }
        if (s) mgrHealth = (typeof s.health === 'number') ? s.health : 0;
      }
    }
    var hqOk = (e.ability >= RIVAL_POACH_ABILITY_MIN) || (e.perf >= RIVAL_POACH_PERF_MIN);
    var mgrOk = isMgr && mgrHealth >= RIVAL_POACH_MGR_HEALTH_MIN;
    if (!hqOk && !mgrOk) continue;
    out.push({ e: e, intent: intent, isMgr: isMgr });
  }
  return out;
}
function _rivalPickPoachTarget(st, day, brandId) {
  var cands = _rivalPoachCandidates(st, day);
  if (!cands.length) return null;
  var preferMgr = (brandId === 'yuechen' || brandId === 'laoguang'); // 粤陈记 / 老广记优先店长，味先生 / 点都德优先总部骨干
  cands.sort(function (a, b) {
    if (a.isMgr !== b.isMgr) return preferMgr ? (a.isMgr ? -1 : 1) : (a.isMgr ? 1 : -1);
    if (b.intent !== a.intent) return b.intent - a.intent;
    return (b.e.ability || 0) - (a.e.ability || 0);
  });
  return cands[0].e;
}
/* 挖角发起：opts.empId 可由测试 / 协调员强制指定目标（同 rivalOpenStore 的 opts 口径）；
 * 五道门全满足才发起，任一不满足返回 null。 */
function rivalPoachStart(brandId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return null;
  if (day < st.unlock.poach) return null;
  if (brand.stance !== '进攻') return null;
  if (day < (brand.nextActDay || 0)) return null;
  if (_rivalActiveCount(st) >= RIVAL_MAX_ACTIVE) return null;
  var active = 0;
  (st.poach || []).forEach(function (p) { if (p && p.state === '进行中') active++; });
  if (active >= RIVAL_POACH_MAX_ACTIVE) return null;
  if (day - (brand.lastPoachDay == null ? -999 : brand.lastPoachDay) < RIVAL_POACH_BRAND_COOLDOWN) return null;
  if (rivalRand(day, brandId, 'poach') >= _rivalPaceChance(RIVAL_POACH_CHANCE)) return null;
  var emp = null;
  if (opts.empId != null) emp = _rivalEmpById(opts.empId);
  else emp = _rivalPickPoachTarget(st, day, brandId);
  if (!emp) return null;
  /* 排除（强制指定目标时同样校验）：已有进行中挖角；60 天内被挖过 */
  var excluded = false;
  (st.poach || []).forEach(function (p) {
    if (!p || p.empId !== emp.id) return;
    if (p.state === '进行中') excluded = true;
    if (day - p.startDay < RIVAL_POACH_EMP_COOLDOWN) excluded = true;
  });
  if (excluded) return null;
  /* 出价（盐用发起前 seq，与开店 / 促销同款口径）；资金闸门：接触成本 + 猎头成本预估 */
  var offerPct = Math.round((RIVAL_POACH_OFFER_MIN + rivalRand(day, brandId, 'poach-offer' + st.seq) * (RIVAL_POACH_OFFER_MAX - RIVAL_POACH_OFFER_MIN)) * 100) / 100;
  var salaryAtStart = emp.salary || 0;
  var offerMonthly = Math.round(salaryAtStart * offerPct);
  var headhuntEst = Math.round(offerMonthly * 12 * RIVAL_POACH_HEADHUNT_PCT);
  if ((brand.cash || 0) < RIVAL_POACH_CONTACT_COST + headhuntEst) return null;
  st.seq++;
  var entry = {
    id: 'poach' + st.seq, brandId: brandId, empId: emp.id, empName: emp.name, storeId: _rivalStoreIdForEmp(emp),
    offerPct: offerPct, offerMonthly: offerMonthly, salaryAtStart: salaryAtStart,
    state: '进行中', startDay: day, deadlineDay: day + RIVAL_POACH_DECISION_DAYS, tries: 1,
  };
  st.poach.push(entry);
  brand.lastPoachDay = day;
  brand.nextActDay = day + RIVAL_POACH_BRAND_COOLDOWN;
  try { emp.poachMark = { brandId: brandId, brandName: brand.name, deadlineDay: entry.deadlineDay }; } catch (e) {}
  var pct = Math.round((offerPct - 1) * 100);
  var text = brand.name + '找上了' + _rivalDeptNameForEmp(emp) + '·' + emp.pos + emp.name + '，开出比现在高' + pct + '% 的薪水，' + emp.name + '还在考虑，3 天内要答复';
  rivalLog(st, brandId, 'poach-start', text, day);
  rivalEvent(text, '竞品动态 · 人才');
  try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', emp.name, text, '人事'); } catch (e) {}
  return entry;
}
/* 挖角结算（deadlineDay 当天由日推进步骤 1.5 调用；也可由测试直接调）：
 * 先算放弃、再算去留，只走一条。进行中以外的条目返回 false。 */
function rivalPoachResolve(poachId) {
  var st = rivalState(), day = _rivalNowDay();
  var entry = null;
  for (var i = 0; i < (st.poach || []).length; i++) if (st.poach[i] && st.poach[i].id === poachId) { entry = st.poach[i]; break; }
  if (!entry || entry.state !== '进行中') return false;
  var brand = rivalBrand(entry.brandId);
  var emp = _rivalEmpById(entry.empId);
  if (!brand || !emp) { entry.state = '已放弃'; return entry; } // 员工 / 品牌已不在：按放弃收尾，不写 log、不扣款
  var salaryNow = emp.salary || 0;
  /* ① 放弃：加薪留人后，年化留人价超过品牌 cash 的 8%，对手开不出更高的价（现月薪含决策期内已执行的加薪） */
  var requiredMonthly = Math.ceil(salaryNow * 1.2);
  if (requiredMonthly * 12 > (brand.cash || 0) * RIVAL_POACH_BUDGET_PCT) {
    entry.state = '已放弃';
    brand.cash -= RIVAL_POACH_CONTACT_COST;
    st.settleLog.push({ day: day, brandId: brand.id, kind: 'poach-contact', amount: -RIVAL_POACH_CONTACT_COST, text: brand.name + '挖角接触成本' });
    try { delete emp.poachMark; } catch (e) {}
    var textGiveup = brand.name + '放弃挖' + emp.name + '了：这边加薪留人后，对方开不出更高的价';
    rivalLog(st, brand.id, 'poach-giveup', textGiveup, day);
    try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', emp.name, textGiveup, '人事'); } catch (e) {}
    return entry;
  }
  /* ② 挖走：出价仍高于现月薪 ×1.15 且结算日意愿 ≥50 */
  if (entry.offerMonthly > salaryNow * RIVAL_POACH_LEAVE_OFFER_MIN && _rivalEmpIntent(emp) >= RIVAL_POACH_LEAVE_INTENT_MIN) {
    entry.state = '已挖走';
    var headhunt = Math.round(entry.offerMonthly * 12 * RIVAL_POACH_HEADHUNT_PCT);
    var actual = Math.min(headhunt, Math.max(0, brand.cash || 0));
    brand.cash -= actual;
    st.settleLog.push({ day: day, brandId: brand.id, kind: 'poach-headhunt', amount: -actual, text: brand.name + '挖走' + emp.name + '猎头成本' });
    /* 走现行离职通道；店长 dept 是店名、deptById 查不到时 empLeave 会抛错，兜底直接移出花名册并记一笔 */
    var left = false;
    try { if (typeof empLeave === 'function') { empLeave(emp, '被' + brand.name + '挖走'); left = true; } } catch (e) { left = false; }
    if (!left) {
      try {
        if (typeof EMP !== 'undefined' && EMP) { var ix = EMP.indexOf(emp); if (ix >= 0) EMP.splice(ix, 1); }
        if (typeof logFlow === 'function') logFlow('离职', emp.name + '（' + (emp.dept || '') + ' · ' + emp.pos + '）被' + brand.name + '挖走，编制出现空缺');
      } catch (e2) {}
    }
    if (emp.slot === '店长' && entry.storeId != null) {
      var s = null;
      try { s = (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeById === 'function') ? GAME.sel.storeById(entry.storeId) : null; } catch (e3) { s = null; }
      if (s) {
        var h = (typeof s.health === 'number' ? s.health : 80) - RIVAL_POACH_MGR_STORE_HEALTH_HIT;
        var done = false;
        try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.setHealth === 'function') done = GAME.mut.stores.setHealth(entry.storeId, h); } catch (e4) { done = false; }
        if (!done) s.health = h;
      }
      try {
        if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '补招' + emp.pos + '（' + emp.name + '离职空缺）', dept: 'hr', owner: '招聘经理', due: day + 7, pr: 0 });
        else if (typeof logFlow === 'function') logFlow('招聘', '补招' + emp.pos + '（' + emp.name + '离职空缺）');
      } catch (e5) {}
    }
    var textDone = emp.name + '被' + brand.name + '挖走了，去那边做' + emp.pos + '，月薪涨到 ¥' + entry.offerMonthly.toLocaleString();
    rivalLog(st, brand.id, 'poach-done', textDone, day);
    rivalEvent(textDone, '竞品动态 · 人才');
    return entry;
  }
  /* ③ 未挖动 */
  entry.state = '未挖动';
  brand.cash -= RIVAL_POACH_CONTACT_COST;
  st.settleLog.push({ day: day, brandId: brand.id, kind: 'poach-contact', amount: -RIVAL_POACH_CONTACT_COST, text: brand.name + '挖角接触成本' });
  try { delete emp.poachMark; } catch (e) {}
  var textFail = emp.name + '没走，留了下来，' + brand.name + '这次没挖动';
  rivalLog(st, brand.id, 'poach-fail', textFail, day);
  try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', emp.name, textFail, '人事'); } catch (e) {}
  return entry;
}

/* ================= 抢点（稿 §3.4，v2.11 真实现） =================
 * 舞台是 BIZ.sites（hq.js expops 选址评估表）；下标即键，点位被拿下补新行后下标重排，
 * 历史条目保留原下标、不再参与判定。 */
function rivalWatchSite(siteIndex, brandId) {
  var st = rivalState(), day = _rivalNowDay();
  var sites = _rivalSites();
  var row = sites[siteIndex];
  if (!row) return null;
  if (day < st.unlock.site) return null;
  if ((row[6] || 0) < RIVAL_SITE_SCORE_MIN) return null;
  var seen = (st.siteSeen && typeof st.siteSeen[siteIndex] === 'number') ? st.siteSeen[siteIndex] : day;
  if (day - seen < RIVAL_SITE_IDLE_DAYS) return null;
  var cur = st.siteWatch ? st.siteWatch[siteIndex] : null;
  if (cur && cur.state === '盯梢中') return null;
  var activeSites = 0;
  Object.keys(st.siteWatch || {}).forEach(function (k) { if (st.siteWatch[k] && st.siteWatch[k].state === '盯梢中') activeSites++; });
  if (activeSites >= RIVAL_SITE_MAX_ACTIVE) return null;
  if (_rivalActiveCount(st) >= RIVAL_MAX_ACTIVE) return null;
  /* 品牌：显式传入时只验该品牌；未传入时按 RIVAL_SITE_BRAND_ORDER 依次试（先过闸门再摇概率） */
  var order = brandId ? [brandId] : RIVAL_SITE_BRAND_ORDER.slice();
  for (var bi = 0; bi < order.length; bi++) {
    var b = rivalBrand(order[bi]);
    if (!b) continue;
    if (b.stance !== '进攻') continue;
    if (day < (b.nextActDay || 0)) continue;
    if (day - (b.lastSiteDay == null ? -999 : b.lastSiteDay) < RIVAL_SITE_BRAND_COOLDOWN) continue;
    if ((b.cash || 0) < RIVAL_OPEN_COST_MIN) continue; // 拿下后要立刻开店，钱不够不盯
    if (st.stores.some(function (rs) { return rs.brandId === b.id && rs.state === '筹备中'; })) continue; // 筹备位须空着
    if (rivalRand(day, b.id, 'site') >= _rivalPaceChance(RIVAL_SITE_CHANCE)) continue;
    var w = { brandId: b.id, sinceDay: day, deadlineDay: day + RIVAL_SITE_DEADLINE_DAYS, state: '盯梢中', lockedUntil: 0 };
    st.siteWatch[siteIndex] = w;
    var text = b.name + '已经在跟' + row[0] + '的房东谈，10 天内可能签下来';
    rivalLog(st, b.id, 'site-watch', text, day);
    rivalEvent(text, '竞品动态 · 选址');
    return w;
  }
  return null;
}
function rivalTakeSite(siteIndex) {
  var st = rivalState(), day = _rivalNowDay();
  var w = st.siteWatch ? st.siteWatch[siteIndex] : null;
  if (!w || w.state !== '盯梢中') return false;
  var brand = rivalBrand(w.brandId);
  var sites = _rivalSites();
  var row = sites[siteIndex];
  var siteName = row ? row[0] : '';
  var zone = row ? row[1] : '';
  w.state = '已拿下';
  if (brand) brand.lastSiteDay = day;
  /* ① 移除原行；② 末尾补一个新候选点位（确定性生成，评分恒 <85） */
  if (row) sites.splice(siteIndex, 1);
  var repl = _rivalNewSiteRow(st, day, w.brandId);
  if (repl) {
    sites.push(repl);
    if (st.siteSeen) st.siteSeen[sites.length - 1] = day;
  }
  /* ③ 对手在该点位立刻开店：直接调 rivalOpenStore（不走日推进 4b 的 25 天间隔闸门），
   * 仍受单品牌同时筹备 ≤1 与资金闸门约束；失败也不静默吞掉，log 末尾注明 */
  var opened = null;
  if (brand) {
    try { opened = rivalOpenStore(w.brandId, { siteZone: zone, siteName: siteName }); } catch (e) { opened = null; }
  }
  var text = siteName + '被' + (brand ? brand.name : '对手') + '拿下了，正在那边筹备开店' + (opened ? '' : '，新店还在筹钱，晚几天动工');
  rivalLog(st, w.brandId, 'site-taken', text, day);
  rivalEvent(text, '竞品动态 · 选址');
  return true;
}
/* 补点生成（v2.11 定死公式）：商圈取 PLAN_CITIES['广州'] 顺序第一个未用项；
 * 全部用完时复用最后一个商圈名、店名加「二店」后缀。同一行内多次取随机须用不同盐后缀。 */
function _rivalNewSiteRow(st, day, brandId) {
  var cities = null;
  try { cities = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES) ? PLAN_CITIES['广州'] : null; } catch (e) { cities = null; }
  if (!cities || !cities.length) return null;
  var sites = _rivalSites();
  var zone = null;
  for (var i = 0; i < cities.length; i++) {
    var used = false;
    for (var j = 0; j < sites.length; j++) {
      if (String(sites[j][0]).indexOf(cities[i]) >= 0 || String(sites[j][1]).indexOf(cities[i]) >= 0) { used = true; break; }
    }
    if (!used) { zone = cities[i]; break; }
  }
  var storeName, zoneLabel;
  if (zone) { storeName = zone + '店'; zoneLabel = zone + '商圈'; }
  else { zone = cities[cities.length - 1]; storeName = zone + '二店'; zoneLabel = zone + '商圈'; }
  var seq = st.seq;
  var area = (150 + Math.floor(rivalRand(day, brandId, 'site-new-area' + seq) * 110)) + ' ㎡';
  var rent = '¥' + (42000 + Math.floor(rivalRand(day, brandId, 'site-new-rent' + seq) * 44) * 1000).toLocaleString();
  var flow = (3.1 + rivalRand(day, brandId, 'site-new-flow' + seq) * 3.0).toFixed(1) + ' 万';
  var comp = 28 + Math.floor(rivalRand(day, brandId, 'site-new-comp' + seq) * 61);
  var score = RIVAL_SITE_REPL_SCORE_MIN + Math.floor(rivalRand(day, brandId, 'site-new-score' + seq) * (RIVAL_SITE_REPL_SCORE_MAX - RIVAL_SITE_REPL_SCORE_MIN + 1));
  var payback = (11 + Math.floor(rivalRand(day, brandId, 'site-new-pay' + seq) * 11)) + ' 个月';
  return [storeName, zoneLabel, area, rent, flow, comp, score, payback];
}
/* 玩家定金锁点（hq.js expops「付定金锁点」按钮）：定金 = 点位月租 ×20%，走 GAME.mut.money.spend；
 * 现金不足返回 false，状态不变、不写 log（toast 由调用方提示）；每条盯梢仅锁一次。 */
function rivalLockSite(siteIndex) {
  var st = rivalState(), day = _rivalNowDay();
  var w = st.siteWatch ? st.siteWatch[siteIndex] : null;
  if (!w || w.state !== '盯梢中') return false;
  if ((w.lockedUntil || 0) > 0) return false;
  var sites = _rivalSites();
  var row = sites[siteIndex];
  if (!row) return false;
  var rent = 0;
  try { rent = parseInt(String(row[3]).replace(/[¥,]/g, ''), 10) || 0; } catch (e) { rent = 0; }
  var amount = Math.round(rent * RIVAL_SITE_LOCK_PCT);
  if (amount <= 0) return false;
  var ok = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') ok = GAME.mut.money.spend(amount, '付定金锁点：' + row[0]);
  } catch (e) { ok = false; }
  if (!ok) return false;
  w.deadlineDay = (w.deadlineDay || day) + RIVAL_SITE_LOCK_DAYS;
  w.lockedUntil = day + RIVAL_SITE_LOCK_DAYS;
  var brand = rivalBrand(w.brandId);
  rivalLog(st, w.brandId, 'site-locked', '我们给' + row[0] + '付了定金，' + (brand ? brand.name : '对方') + '那边先等一等，30 天内不会签给别人', day);
  return true;
}
/* v2.11 · 玩家抢先立项保住点位（hq.js expops「立项签约」点击当场调用；
 * 审批创建即保住，不等审批执行；后续审批 / 计划走现行流程不变） */
function rivalKeepSite(siteIndex) {
  var st = rivalState(), day = _rivalNowDay();
  var w = st.siteWatch ? st.siteWatch[siteIndex] : null;
  if (!w || w.state !== '盯梢中') return false;
  w.state = '已保住';
  if (st.siteSeen) st.siteSeen[siteIndex] = day; // 闲置时钟重启，15 天内不再被盯
  var row = _rivalSites()[siteIndex];
  var brand = rivalBrand(w.brandId);
  rivalLog(st, w.brandId, 'site-lost', (row ? row[0] : '这个铺位') + '我们先立了项，' + (brand ? brand.name : '对方') + '那边退了', day);
  return true;
}

/* ================= 玩家反制（v2.21） =================
 * 三招都只在对手动作进行中时可用（竞品情报的应对建议行挂按钮）：
 * 会员锁客（贴身筹备 / 大促）、跟价留人（挖角）、同品类老客价（对手新菜）。
 * 状态全挂 st.counter，随 GAME.state.rivals 整体进存档（save.js 全量克隆 rivals 域），
 * 不改存档格式；生效期按天数判定，快进多天自动失效，日推进顺手清过期条目。
 * 大事记 kind 用 counter-*：资本市场事件口不消费玩家动作，不产生假新闻（同 site-locked 口径）。 */
function _rivalCounterEnsure(st) {
  if (!st.counter || typeof st.counter !== 'object') st.counter = {};
  ['lock', 'dish', 'lockLast', 'dishLast', 'poachLast'].forEach(function (k) {
    if (!st.counter[k] || typeof st.counter[k] !== 'object') st.counter[k] = {};
  });
  return st.counter;
}
function _rivalCounterFactor(st, kind, brandId, storeId, factor, day) {
  if (!st || !st.counter || !st.counter[kind]) return factor;
  var c = st.counter[kind][brandId];
  if (!c || day < c.startDay || day > c.endDay) return factor;
  if (Array.isArray(c.storeIds) && c.storeIds.indexOf(storeId) < 0) return factor;
  var keep = (kind === 'dish') ? RIVAL_COUNTER_DISH_KEEP : RIVAL_COUNTER_LOCK_KEEP;
  return 1 - (1 - factor) * keep;
}
function _rivalPlayerCash() {
  try { return GAME.state.money.cash; } catch (e) { return 0; }
}
function _rivalPlayerSpend(amount, why) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') return GAME.mut.money.spend(amount, why);
  } catch (e) {}
  return false;
}
function _rivalCounterCashCheck(cost) {
  var cash = _rivalPlayerCash();
  if (cash >= cost) return null;
  return '现金不够：要 ¥' + cost.toLocaleString() + '，手头 ¥' + Math.round(cash).toLocaleString() + '，还差 ¥' + (cost - Math.round(cash)).toLocaleString();
}
function _rivalCounterDone(st, brandId, kind, text, day) {
  rivalLog(st, brandId, kind, text, day);
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '竞品情报', text, '经营'); } catch (e) {}
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
}
/* —— ① 会员锁客 —— */
function _rivalLockTargets(st, brandId, day) {
  /* 触发源：该品牌筹备中的贴身新店，或进行中的堂食大促；受影响门店 = 锚点店 + 2 公里内的我方门店 */
  var sources = st.stores.filter(function (rs) {
    return rs.brandId === brandId && (rs.state === '筹备中' ||
      (rs.state === '营业中' && rs.promoUntil && day >= (rs.promoStartDay || 0) && day <= rs.promoUntil && rs.promoChannel !== 'deliv'));
  });
  if (!sources.length) return { sources: [], stores: [] };
  var stores = _rivalPlayerStores().filter(function (ps) {
    return sources.some(function (rs) {
      return (rs.anchorStoreId != null && String(rs.anchorStoreId) === String(ps.id)) || _rivalStoreDist(rs, ps) <= RIVAL_PROMO_RADIUS_KM;
    });
  });
  return { sources: sources, stores: stores };
}
function rivalCounterLockPreview(brandId) {
  var st = rivalState(), day = _rivalNowDay(), brand = rivalBrand(brandId);
  if (!brand) return { ok: false, reason: '这家对手已经不在了' };
  var c = _rivalCounterEnsure(st);
  var active = c.lock[brandId];
  if (active && day <= active.endDay) return { ok: false, active: true, daysLeft: active.endDay - day, reason: '会员锁客正在进行，还剩 ' + (active.endDay - day) + ' 天' };
  var last = c.lockLast[brandId];
  if (typeof last === 'number' && day - last < RIVAL_COUNTER_LOCK_COOLDOWN) return { ok: false, cooldownDays: RIVAL_COUNTER_LOCK_COOLDOWN - (day - last), reason: '刚锁过一轮老客，' + (RIVAL_COUNTER_LOCK_COOLDOWN - (day - last)) + ' 天后再来' };
  var t = _rivalLockTargets(st, brandId, day);
  if (!t.sources.length) return { ok: false, reason: brand.name + '眼下没有贴身开店或大促，不用花这笔钱' };
  if (!t.stores.length) return { ok: false, reason: '附近没有受影响的门店，不用花这笔钱' };
  var cashErr = _rivalCounterCashCheck(RIVAL_COUNTER_LOCK_COST);
  if (cashErr) return { ok: false, reason: cashErr, cost: RIVAL_COUNTER_LOCK_COST };
  var names = t.stores.map(function (s) { return s.name; }).join('、');
  return {
    ok: true, kind: 'lock', key: brandId, brandId: brandId, brandName: brand.name,
    cost: RIVAL_COUNTER_LOCK_COST, days: RIVAL_COUNTER_LOCK_DAYS, endDay: day + RIVAL_COUNTER_LOCK_DAYS - 1,
    storeIds: t.stores.map(function (s) { return s.id; }), storeNames: names,
    confirmText: '给' + names + '的老客发一轮会员券，把人先留住？\n花 ¥' + RIVAL_COUNTER_LOCK_COST.toLocaleString() + '，现在就从现金里扣。接下来 ' + RIVAL_COUNTER_LOCK_DAYS + ' 天，' + brand.name + '贴身开店和大促分走的客人会少一大半；到期自动停。',
  };
}
function rivalCounterLock(brandId) {
  var pre = rivalCounterLockPreview(brandId);
  if (!pre.ok) return pre;
  var st = rivalState(), day = _rivalNowDay();
  if (!_rivalPlayerSpend(pre.cost, '会员锁客：应对' + pre.brandName)) return { ok: false, reason: _rivalCounterCashCheck(pre.cost) || '现金不够' };
  var c = _rivalCounterEnsure(st);
  c.lock[brandId] = { startDay: day, endDay: pre.endDay, storeIds: pre.storeIds, cost: pre.cost };
  c.lockLast[brandId] = day;
  var text = pre.storeNames + '给老客发了会员券，' + pre.brandName + '这阵子分不走多少人了';
  _rivalCounterDone(st, brandId, 'counter-lock', text, day);
  return { ok: true, kind: 'lock', brandId: brandId, cost: pre.cost, days: pre.days, endDay: pre.endDay, storeIds: pre.storeIds, text: text };
}
/* —— ② 跟价留人 —— */
function _rivalPoachEntry(poachId) {
  var st = rivalState();
  for (var i = 0; i < (st.poach || []).length; i++) if (st.poach[i] && st.poach[i].id === poachId) return st.poach[i];
  return null;
}
function rivalCounterRetainPreview(poachId) {
  var st = rivalState(), day = _rivalNowDay();
  var entry = _rivalPoachEntry(poachId);
  if (!entry || entry.state !== '进行中') return { ok: false, reason: '这场挖角已经结束了' };
  var brand = rivalBrand(entry.brandId);
  var emp = _rivalEmpById(entry.empId);
  if (!emp || emp.status !== '在职') return { ok: false, reason: entry.empName + '已经不在岗了' };
  var c = _rivalCounterEnsure(st);
  var last = c.poachLast[entry.empId];
  if (typeof last === 'number' && day - last < RIVAL_COUNTER_RETAIN_COOLDOWN) return { ok: false, cooldownDays: RIVAL_COUNTER_RETAIN_COOLDOWN - (day - last), reason: '刚给' + emp.name + '跟过价，' + (RIVAL_COUNTER_RETAIN_COOLDOWN - (day - last)) + ' 天内不再跟' };
  var salaryNow = emp.salary || 0;
  var target = Math.max(entry.offerMonthly || 0, Math.ceil(salaryNow * 1.1));
  var raise = target - salaryNow;
  var bonus = Math.round(raise * RIVAL_COUNTER_RETAIN_BONUS_MONTHS);
  var cashErr = _rivalCounterCashCheck(bonus);
  if (cashErr) return { ok: false, reason: cashErr, cost: bonus };
  return {
    ok: true, kind: 'retain', key: poachId, poachId: poachId, brandId: entry.brandId, brandName: brand ? brand.name : '对手',
    empId: emp.id, empName: emp.name, cost: bonus, salaryNow: salaryNow, targetSalary: target, raise: raise,
    confirmText: '把' + emp.name + '的月薪跟到' + (brand ? brand.name : '对方') + '开的价，留住人？\n月薪 ¥' + salaryNow.toLocaleString() + ' → ¥' + target.toLocaleString() + '（以后每月按新标准发），再付一笔留人奖金 ¥' + bonus.toLocaleString() + '，现在就从现金里扣。谈成后对方这场挖角就收尾了。',
  };
}
function rivalCounterRetain(poachId) {
  var pre = rivalCounterRetainPreview(poachId);
  if (!pre.ok) return pre;
  var st = rivalState(), day = _rivalNowDay();
  var entry = _rivalPoachEntry(poachId), emp = _rivalEmpById(pre.empId), brand = rivalBrand(pre.brandId);
  if (!_rivalPlayerSpend(pre.cost, '留人奖金：' + pre.empName)) return { ok: false, reason: _rivalCounterCashCheck(pre.cost) || '现金不够' };
  emp.salary = pre.targetSalary;
  if (typeof emp.satisfaction === 'number') emp.satisfaction = _rivalClamp(emp.satisfaction + 12, 15, 98);
  if (typeof emp.stress === 'number') emp.stress = Math.max(5, emp.stress - 15);
  if (emp.risk) emp.risk = '低';
  try { delete emp.poachMark; } catch (e) {}
  entry.state = '已挽留';
  entry.counterDay = day;
  _rivalCounterEnsure(st).poachLast[pre.empId] = day;
  if (brand) { /* 对方白跑一趟，接触成本照付（与挖角结算同口径） */
    brand.cash -= RIVAL_POACH_CONTACT_COST;
    st.settleLog.push({ day: day, brandId: brand.id, kind: 'poach-contact', amount: -RIVAL_POACH_CONTACT_COST, text: brand.name + '挖角接触成本' });
  }
  var text = pre.empName + '留下来了，月薪跟到了 ¥' + pre.targetSalary.toLocaleString() + '，' + pre.brandName + '这场挖角收尾了';
  _rivalCounterDone(st, pre.brandId, 'counter-poach', text, day);
  try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', pre.empName, text, '人事'); } catch (e) {}
  return { ok: true, kind: 'retain', poachId: poachId, empId: pre.empId, cost: pre.cost, salary: pre.targetSalary, text: text };
}
/* —— ③ 同品类老客价 —— */
function rivalCounterDishPreview(brandId) {
  var st = rivalState(), day = _rivalNowDay(), brand = rivalBrand(brandId);
  if (!brand) return { ok: false, reason: '这家对手已经不在了' };
  var c = _rivalCounterEnsure(st);
  var active = c.dish[brandId];
  if (active && day <= active.endDay) return { ok: false, active: true, daysLeft: active.endDay - day, reason: '老客价正在进行，还剩 ' + (active.endDay - day) + ' 天' };
  var last = c.dishLast[brandId];
  if (typeof last === 'number' && day - last < RIVAL_COUNTER_DISH_COOLDOWN) return { ok: false, cooldownDays: RIVAL_COUNTER_DISH_COOLDOWN - (day - last), reason: '刚做过一轮老客价，' + (RIVAL_COUNTER_DISH_COOLDOWN - (day - last)) + ' 天后再来' };
  var dish = null;
  (st.dishActive || []).forEach(function (d) { if (d && d.brandId === brandId && day >= d.startDay && day <= d.endDay) dish = d; });
  if (!dish) return { ok: false, reason: brand.name + '的新菜热乎劲已经过去了，不用花这笔钱' };
  var kinds = RIVAL_DISH_KIND_MAP[brand.kind] || [];
  var stores = _rivalPlayerStores().filter(function (ps) { return ps.city === '广州' && kinds.indexOf(ps.kind) >= 0; });
  if (!stores.length) return { ok: false, reason: '广州没有同品类的门店受影响，不用花这笔钱' };
  var cashErr = _rivalCounterCashCheck(RIVAL_COUNTER_DISH_COST);
  if (cashErr) return { ok: false, reason: cashErr, cost: RIVAL_COUNTER_DISH_COST };
  var names = stores.map(function (s) { return s.name; }).join('、');
  return {
    ok: true, kind: 'dish', key: brandId, brandId: brandId, brandName: brand.name, dishName: dish.dishName,
    cost: RIVAL_COUNTER_DISH_COST, days: RIVAL_COUNTER_DISH_DAYS, endDay: day + RIVAL_COUNTER_DISH_DAYS - 1,
    storeIds: stores.map(function (s) { return s.id; }), storeNames: names,
    confirmText: '给' + names + '做一轮老客价，顶住' + brand.name + '新菜「' + dish.dishName + '」？\n花 ¥' + RIVAL_COUNTER_DISH_COST.toLocaleString() + '，现在就从现金里扣。接下来 ' + RIVAL_COUNTER_DISH_DAYS + ' 天，跑去尝鲜的客人会少一大半；到期自动停。',
  };
}
function rivalCounterDish(brandId) {
  var pre = rivalCounterDishPreview(brandId);
  if (!pre.ok) return pre;
  var st = rivalState(), day = _rivalNowDay();
  if (!_rivalPlayerSpend(pre.cost, '同品类老客价：应对' + pre.brandName + '新菜')) return { ok: false, reason: _rivalCounterCashCheck(pre.cost) || '现金不够' };
  var c = _rivalCounterEnsure(st);
  c.dish[brandId] = { startDay: day, endDay: pre.endDay, storeIds: pre.storeIds, cost: pre.cost, dishName: pre.dishName };
  c.dishLast[brandId] = day;
  var text = pre.storeNames + '做了老客价，' + pre.brandName + '新菜「' + pre.dishName + '」分不走多少人了';
  _rivalCounterDone(st, brandId, 'counter-dish', text, day);
  return { ok: true, kind: 'dish', brandId: brandId, cost: pre.cost, days: pre.days, endDay: pre.endDay, storeIds: pre.storeIds, text: text };
}
/* —— 统一入口（界面按钮 / 测试共用） —— */
function rivalCounterPreview(kind, key) {
  if (kind === 'lock') return rivalCounterLockPreview(key);
  if (kind === 'retain') return rivalCounterRetainPreview(key);
  if (kind === 'dish') return rivalCounterDishPreview(key);
  return { ok: false, reason: '没有这个应对办法' };
}
function rivalCounterDo(kind, key) {
  if (kind === 'lock') return rivalCounterLock(key);
  if (kind === 'retain') return rivalCounterRetain(key);
  if (kind === 'dish') return rivalCounterDish(key);
  return { ok: false, reason: '没有这个应对办法' };
}
function rivalCounterClick(kind, key) {
  var pre = rivalCounterPreview(kind, key);
  function say(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
  if (!pre.ok) { say(pre.reason); return pre; }
  var sure = true;
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') sure = !!window.confirm(pre.confirmText);
    else if (typeof confirm === 'function') sure = !!confirm(pre.confirmText);
  } catch (e) { sure = true; }
  if (!sure) return { ok: false, reason: '先不花这笔钱' };
  var r = rivalCounterDo(kind, key);
  say(r.ok ? r.text : (r.reason || '没办成'));
  if (r.ok) { try { if (typeof renderSection === 'function') renderSection('market', '竞品情报'); } catch (e) {} }
  return r;
}

/* ================= 对手联盟 / 行业协会 / 行业峰会（v2.31） =================
 * 状态全挂 st.industry，随 GAME.state.rivals 整体进存档，不改存档格式。
 * 联盟压力走 rivalPressureParts 进客流，供应链施压与协会合规成本在日推进里
 * 按日从玩家现金真扣（付不出记欠账，现金回来先补）；评级荣誉与峰会曝光走
 * 顾客口碑的现成冲击入口（customers 缺席时只记状态，不报错）。 */
function _rivalIndustryDefault(day) {
  return {
    alliance: null, allianceCooldownUntil: 0, allianceFormed: 0, lastSplitDay: -999,
    assoc: {
      member: false, joinedDay: 0, paidUntil: 0, fee: 0, rating: '未评级', ratingScore: 0,
      honors: [], honorUntil: 0, standards: [], complianceUntil: {}, arrears: 0,
      nextProposalDay: day + 105, proposalSeq: 0, nextRatingDay: 0, lastRatingDay: -999, noncompliantDays: 0,
    },
    washout: { state: '未开始', kind: '', startDay: 0, endDay: 0, nextDay: day + RIVAL_WASHOUT_FIRST_DELAY, seq: 0, shieldUntil: 0, shieldKind: '', history: [] }, // v2.42
    summit: {
      nextDay: day + RIVAL_SUMMIT_FIRST_DELAY, invite: null, history: [], intel: [], contacts: [], leads: [],
      exposureUntil: 0, exposureFactor: 1, marginalizedUntil: 0, marginalizedFactor: 1, attended: 0, missed: 0,
    },
  };
}
function _rivalIndustryEnsure(st) {
  var day = _rivalNowDay();
  if (!st.industry || typeof st.industry !== 'object') st.industry = _rivalIndustryDefault(day);
  var ind = st.industry, def = _rivalIndustryDefault(day);
  if (!('alliance' in ind)) ind.alliance = null;
  if (typeof ind.allianceCooldownUntil !== 'number') ind.allianceCooldownUntil = 0;
  if (typeof ind.allianceFormed !== 'number') ind.allianceFormed = 0;
  if (typeof ind.lastSplitDay !== 'number') ind.lastSplitDay = -999;
  if (!ind.washout || typeof ind.washout !== 'object') ind.washout = { state: '未开始', kind: '', startDay: 0, endDay: 0, nextDay: day + RIVAL_WASHOUT_FIRST_DELAY, seq: 0, shieldUntil: 0, shieldKind: '', history: [] };
  var _w = ind.washout;
  if (!_w.state) _w.state = '未开始';
  ['startDay', 'endDay', 'seq', 'shieldUntil'].forEach(function (k) { if (typeof _w[k] !== 'number') _w[k] = 0; });
  if (typeof _w.nextDay !== 'number' || !_w.nextDay) _w.nextDay = day + RIVAL_WASHOUT_FIRST_DELAY;
  if (!Array.isArray(_w.history)) _w.history = [];
  if (!ind.assoc || typeof ind.assoc !== 'object') ind.assoc = def.assoc;
  var a = ind.assoc;
  if (typeof a.member !== 'boolean') a.member = !!a.member;
  ['joinedDay', 'paidUntil', 'fee', 'ratingScore', 'honorUntil', 'arrears', 'proposalSeq', 'nextRatingDay', 'noncompliantDays'].forEach(function (k) { if (typeof a[k] !== 'number') a[k] = 0; });
  if (typeof a.lastRatingDay !== 'number') a.lastRatingDay = -999;
  if (typeof a.nextProposalDay !== 'number' || !a.nextProposalDay) a.nextProposalDay = day + 105;
  if (!a.rating) a.rating = '未评级';
  if (!Array.isArray(a.honors)) a.honors = [];
  if (!Array.isArray(a.standards)) a.standards = [];
  if (!a.complianceUntil || typeof a.complianceUntil !== 'object') a.complianceUntil = {};
  if (!ind.summit || typeof ind.summit !== 'object') ind.summit = def.summit;
  var s = ind.summit;
  if (typeof s.nextDay !== 'number' || !s.nextDay) s.nextDay = day + RIVAL_SUMMIT_FIRST_DELAY;
  if (!('invite' in s)) s.invite = null;
  ['history', 'intel', 'contacts', 'leads'].forEach(function (k) { if (!Array.isArray(s[k])) s[k] = []; });
  ['exposureUntil', 'marginalizedUntil', 'attended', 'missed'].forEach(function (k) { if (typeof s[k] !== 'number') s[k] = 0; });
  if (typeof s.exposureFactor !== 'number') s.exposureFactor = 1;
  if (typeof s.marginalizedFactor !== 'number') s.marginalizedFactor = 1;
  return ind;
}
function _rivalPlayerTotalStores() {
  var total = 0, listLen = _rivalPlayerStores().length;
  try { total = (GAME.state.stores && GAME.state.stores.total) || 0; } catch (e) {}
  return Math.max(total || 0, listLen);
}
function _rivalPlayerGzStores() {
  var gz = 0;
  try { gz = (GAME.state.stores && GAME.state.stores.gz) || 0; } catch (e) {}
  var listGz = _rivalPlayerStores().filter(function (s) { return s.city === '广州'; }).length;
  return Math.max(gz || 0, listGz);
}
function _rivalPlayerAvgHealth() {
  var list = _rivalPlayerStores().filter(function (s) { return typeof s.health === 'number'; });
  if (!list.length) return 80;
  var sum = 0; list.forEach(function (s) { sum += s.health; });
  return sum / list.length;
}
function _rivalPlayerEarn(amount, why) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') return GAME.mut.money.earn(amount, why);
  } catch (e) {}
  return false;
}
function _rivalIndustryImpulse(delta, kind) {
  var n = 0;
  try {
    if (typeof custAddImpulse === 'function') {
      _rivalPlayerStores().forEach(function (s) { if (s.city === '广州') n += custAddImpulse(s.id, null, delta, 2, kind || ''); });
    }
  } catch (e) {}
  return n;
}
function _rivalIndustryDone(st, brandId, kind, text, day) {
  rivalLog(st, brandId, kind, text, day);
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '竞品情报', text, '经营'); } catch (e) {}
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
}

/* —— 对手联盟 —— */
function rivalAllianceTrigger() {
  var st = rivalState();
  var total = _rivalPlayerTotalStores(), gz = _rivalPlayerGzStores();
  var rivalGz = 0; st.brands.forEach(function (b) { if (!_rivalCoExited(b)) rivalGz += (b.storesGZ || 0); }); // v2.40 已退出不计份额
  var share = (gz + rivalGz) > 0 ? gz / (gz + rivalGz) : 0;
  var met = total >= RIVAL_ALLIANCE_TOTAL_STORES || gz >= RIVAL_ALLIANCE_GZ_STORES || share >= RIVAL_ALLIANCE_SHARE;
  return { met: met, total: total, gz: gz, rivalGz: rivalGz, share: Math.round(share * 1000) / 1000 };
}
function _rivalAllianceNames(al) {
  return (al.members || []).map(function (id) { var b = rivalBrand(id); return b ? b.name : id; }).join('、');
}
function rivalAllianceMaybeForm(day) {
  var st = rivalState(); if (typeof day !== 'number') day = _rivalNowDay();
  var ind = _rivalIndustryEnsure(st);
  if (ind.alliance && ind.alliance.state === '围剿中') return ind.alliance;
  if (day < (st.unlock ? st.unlock.open : 0)) return null; // 观察期里对手只围观，不结盟
  if (day <= ind.allianceCooldownUntil) return null;
  if (!rivalAllianceTrigger().met) return null;
  var members = st.brands.filter(function (b) { return !_rivalCoExited(b) && b.stance !== '守势' && (b.cash || 0) >= RIVAL_DEFENSIVE_CASH; }) // v2.39 已退出不结盟
    .sort(function (x, y) { return ((y.aggr || 0) + _rivalFounderEnsure(y).alliance * 12) - ((x.aggr || 0) + _rivalFounderEnsure(x).alliance * 12); }) // v2.42 创始人爱不爱结盟真影响谁先入盟
    .slice(0, RIVAL_ALLIANCE_MEMBERS).map(function (b) { return b.id; });
  if (members.length < 2) return null;
  st.seq++;
  ind.alliance = {
    id: 'alliance' + st.seq, members: members, state: '围剿中', startDay: day,
    endDay: day + RIVAL_ALLIANCE_DAYS - 1, cohesion: 90, tactic: '联合促销',
    counter: null, splitMembers: [], costPaid: 0,
  };
  ind.allianceFormed++;
  var text = _rivalAllianceNames(ind.alliance) + '结了盟：几家一起做活动、一起在我们门店周边抢铺位，还向供货商施压，要把我们的势头压下去';
  rivalEvent(text, '竞品动态 · 联盟');
  _rivalIndustryDone(st, members[0], 'alliance-formed', text, day);
  return ind.alliance;
}
function _rivalAllianceDissolve(st, day, reason) {
  var ind = _rivalIndustryEnsure(st), al = ind.alliance;
  if (!al || al.state !== '围剿中') return false;
  al.state = '已瓦解'; al.dissolveDay = day; al.dissolveReason = reason || '';
  ind.allianceCooldownUntil = day + RIVAL_ALLIANCE_COOLDOWN;
  var text = '对手的联盟散了：' + (reason || '几家心不齐，各自回去忙自己的店了') + '，广州门店这边的压力松了下来';
  rivalEvent(text, '竞品动态 · 联盟');
  _rivalIndustryDone(st, (al.members || [])[0] || null, 'alliance-dissolved', text, day);
  return true;
}
function _rivalAllianceFactor(st, store, day) {
  var ind = st.industry, al = ind && ind.alliance;
  if (!al || al.state !== '围剿中' || day < al.startDay || day > al.endDay) return null;
  if (!store || store.city !== '广州') return null;
  var n = (al.members || []).filter(function (id) { var b = null; st.brands.forEach(function (x) { if (x.id === id) b = x; }); return b && !_rivalCoExited(b); }).length; // v2.40 已退出成员不算人头
  if (n < 2) return null;
  var f = (1 - RIVAL_ALLIANCE_PROMO_PER_MEMBER * n) * (1 - RIVAL_ALLIANCE_SITE_PER_MEMBER * n);
  if (al.tactic === '联合促销') f -= 0.005;
  if (al.tactic === '联合选址围堵') f -= 0.004;
  var c = al.counter;
  if (c && day >= c.startDay && day <= c.endDay) f = 1 - (1 - f) * c.keep;
  return Math.round(f * 10000) / 10000;
}
function _rivalIndustryTrafficParts(st, store, day) {
  var parts = [], ind = st.industry;
  if (!ind || !store) return parts;
  var af = _rivalAllianceFactor(st, store, day);
  if (af != null && af < 1) {
    parts.push({ brandId: null, kind: 'alliance', factor: af, note: _rivalAllianceNames(ind.alliance) + '结盟联手，附近的客人被分走了一批' });
  }
  var s = ind.summit;
  if (s && day <= (s.marginalizedUntil || 0) && (s.marginalizedFactor || 1) < 1) {
    parts.push({ brandId: null, kind: 'summit-missed', factor: s.marginalizedFactor, note: '峰会上没露面，同行和客人提起我们的时候少了' });
  } else if (s && day <= (s.exposureUntil || 0) && (s.exposureFactor || 1) > 1) {
    parts.push({ brandId: null, kind: 'summit-exposure', factor: s.exposureFactor, note: '峰会之后不少客人是听着我们的名字找上门的' });
  }
  var a = ind.assoc;
  if (a && a.member && day <= (a.honorUntil || 0) && store.city === '广州') {
    parts.push({ brandId: null, kind: 'assoc-honor', factor: 1.003, note: '协会的荣誉牌子挂在店里，客人进门更放心' });
  }
  return parts;
}
function rivalAllianceCounter(mode) {
  var st = rivalState(), day = _rivalNowDay(), ind = _rivalIndustryEnsure(st), al = ind.alliance;
  if (!al || al.state !== '围剿中') return { ok: false, reason: '眼下没有对手联盟，不用花这笔钱' };
  var isDiff = mode === 'differentiate';
  if (!isDiff && mode !== 'frontal') return { ok: false, reason: '没有这个应对办法' };
  var cost = isDiff ? RIVAL_ALLIANCE_DIFF_COST : RIVAL_ALLIANCE_FRONTAL_COST;
  var days = isDiff ? RIVAL_ALLIANCE_DIFF_DAYS : RIVAL_ALLIANCE_FRONTAL_DAYS;
  var cashErr = _rivalCounterCashCheck(cost);
  if (cashErr) return { ok: false, reason: cashErr, cost: cost };
  if (!_rivalPlayerSpend(cost, isDiff ? '差异化应对对手联盟' : '正面应战对手联盟')) return { ok: false, reason: _rivalCounterCashCheck(cost) || '现金不够' };
  al.counter = { mode: mode, startDay: day, endDay: day + days - 1, keep: isDiff ? RIVAL_ALLIANCE_DIFF_KEEP : RIVAL_ALLIANCE_FRONTAL_KEEP, cost: cost };
  if (!isDiff) al.cohesion = Math.max(0, (al.cohesion || 90) - 10);
  var text = isDiff
    ? '我们把招牌菜和服务做出了自己的样子，老客认准了这一口，对方几家一起降价也分不走多少人'
    : '我们正面应战：广州门店一起做活动，把客人实实在在留在了店里，对方几家烧钱烧得心疼';
  _rivalIndustryDone(st, (al.members || [])[0] || null, isDiff ? 'alliance-differentiate' : 'alliance-frontal', text, day);
  if (isDiff) _rivalIndustryImpulse(0.6, '');
  return { ok: true, mode: mode, cost: cost, days: days, endDay: al.counter.endDay, text: text };
}
function rivalAllianceSplitPrice(brandId) {
  var st = rivalState(), ind = _rivalIndustryEnsure(st), al = ind.alliance, brand = rivalBrand(brandId);
  if (!al || al.state !== '围剿中' || !brand || (al.members || []).indexOf(brandId) < 0) return 0;
  return Math.round(60000 + (brand.aggr || 50) * 500 + (al.cohesion || 90) * 300);
}
function rivalAllianceSplit(brandId) {
  var st = rivalState(), day = _rivalNowDay(), ind = _rivalIndustryEnsure(st), al = ind.alliance;
  var brand = rivalBrand(brandId);
  if (!al || al.state !== '围剿中') return { ok: false, reason: '眼下没有对手联盟' };
  if (!brand || (al.members || []).indexOf(brandId) < 0) return { ok: false, reason: '这家不在联盟里' };
  if (day - ind.lastSplitDay < RIVAL_ALLIANCE_SPLIT_COOLDOWN) return { ok: false, cooldownDays: RIVAL_ALLIANCE_SPLIT_COOLDOWN - (day - ind.lastSplitDay), reason: '刚谈走一家，剩下几家正警惕，' + (RIVAL_ALLIANCE_SPLIT_COOLDOWN - (day - ind.lastSplitDay)) + ' 天后再谈下一家' };
  var cost = rivalAllianceSplitPrice(brandId);
  var cashErr = _rivalCounterCashCheck(cost);
  if (cashErr) return { ok: false, reason: cashErr, cost: cost };
  if (!_rivalPlayerSpend(cost, '与' + brand.name + '单独谈合作，分化对手联盟')) return { ok: false, reason: _rivalCounterCashCheck(cost) || '现金不够' };
  al.members = al.members.filter(function (id) { return id !== brandId; });
  al.splitMembers = (al.splitMembers || []).concat([brandId]);
  al.cohesion = Math.max(0, (al.cohesion || 90) - 25);
  ind.lastSplitDay = day;
  brand.nextActDay = Math.max(brand.nextActDay || 0, day + 14);
  var text = '我们单独和' + brand.name + '谈成了合作，' + brand.name + '退出了联盟，剩下几家一下子没了底气';
  _rivalIndustryDone(st, brandId, 'alliance-split', text, day);
  var dissolved = false;
  if (al.members.length < 2) dissolved = _rivalAllianceDissolve(st, day, '成员被逐个谈走，只剩一家撑不下去');
  return { ok: true, brandId: brandId, cost: cost, membersLeft: al.members.length, dissolved: dissolved, text: text };
}

/* —— 行业协会 —— */
function rivalAssocFee() { return RIVAL_ASSOC_FEE_BASE + RIVAL_ASSOC_FEE_PER_STORE * _rivalPlayerTotalStores(); }
function rivalAssocJoin() {
  var st = rivalState(), day = _rivalNowDay(), a = _rivalIndustryEnsure(st).assoc;
  if (a.member && day <= a.paidUntil) return { ok: false, reason: '已经是协会会员了，会费交到了 ' + _rivalDateTxt(a.paidUntil) };
  var fee = rivalAssocFee();
  var cashErr = _rivalCounterCashCheck(fee);
  if (cashErr) return { ok: false, reason: cashErr, cost: fee };
  if (!_rivalPlayerSpend(fee, '加入餐饮行业协会年费')) return { ok: false, reason: _rivalCounterCashCheck(fee) || '现金不够' };
  a.member = true; a.joinedDay = day; a.fee = fee; a.paidUntil = day + RIVAL_ASSOC_TERM_DAYS - 1;
  if (!a.nextRatingDay) a.nextRatingDay = day + 30;
  var text = '行无疆加入了餐饮行业协会，往后标准怎么定、荣誉怎么评，都有我们的一票';
  _rivalIndustryDone(st, null, 'assoc-join', text, day);
  return { ok: true, cost: fee, paidUntil: a.paidUntil, text: text };
}
function rivalAssocLeave() {
  var st = rivalState(), day = _rivalNowDay(), a = _rivalIndustryEnsure(st).assoc;
  if (!a.member) return { ok: false, reason: '还不是协会会员' };
  a.member = false;
  var text = '行无疆退出了餐饮行业协会，往后行业里定标准，我们只能在门外听消息';
  _rivalIndustryDone(st, null, 'assoc-leave', text, day);
  return { ok: true, text: text };
}
function _rivalAssocActiveStandard(a, kind) {
  var found = null;
  (a.standards || []).forEach(function (s) { if (s.kind === kind && s.state === '已生效') found = s; });
  return found;
}
function rivalAssocPropose(kind) {
  var st = rivalState(), day = _rivalNowDay(), a = _rivalIndustryEnsure(st).assoc;
  var def = RIVAL_ASSOC_STANDARDS[kind];
  if (!def) return { ok: false, reason: '没有这类标准' };
  if (!a.member) return { ok: false, reason: '先加入协会，才能在会上提案' };
  if ((a.standards || []).some(function (s) { return s.state === '表决中'; })) return { ok: false, reason: '已经有一项标准在表决了，等它定了再提下一项' };
  var active = _rivalAssocActiveStandard(a, kind);
  var level = active ? (active.level || 1) + 1 : 1;
  a.proposalSeq++;
  var s = {
    id: 'std' + day + '-' + a.proposalSeq, kind: kind, name: def.name, title: def.title, level: level,
    state: '表决中', proposedBy: '我们', startDay: day, deadlineDay: day + RIVAL_ASSOC_VOTE_DAYS,
    effectiveDay: 0, dailyPerStore: Math.round(def.dailyPerStore * Math.pow(1.6, level - 1)),
    threshold: def.threshold + (level - 1) * 3, votes: { player: 'yes', brands: {} },
  };
  a.standards.push(s);
  var text = '我们在协会里提了新标准：「' + def.title + '」，几家同行正在商量，' + RIVAL_ASSOC_VOTE_DAYS + ' 天后见分晓';
  _rivalIndustryDone(st, null, 'assoc-propose', text, day);
  return { ok: true, standard: s, text: text };
}
function rivalAssocVote(standardId, choice) {
  var st = rivalState(), day = _rivalNowDay(), a = _rivalIndustryEnsure(st).assoc;
  var s = null;
  (a.standards || []).forEach(function (x) { if (x.id === standardId) s = x; });
  if (!s || s.state !== '表决中') return { ok: false, reason: '这项表决已经结束了' };
  if (!a.member) return { ok: false, reason: '不是协会会员，没有投票权' };
  if (choice !== 'yes' && choice !== 'no') return { ok: false, reason: '只能投赞成或反对' };
  s.votes = s.votes || { player: null, brands: {} };
  s.votes.player = choice;
  var text = '我们在协会表决里' + (choice === 'yes' ? '投了赞成票' : '投了反对票') + '：「' + s.title + '」';
  _rivalIndustryDone(st, null, 'assoc-vote', text, day);
  return { ok: true, standardId: standardId, choice: choice, text: text };
}
function _rivalAssocResolveVote(st, s, day) {
  var a = _rivalIndustryEnsure(st).assoc;
  s.votes = s.votes || { player: null, brands: {} };
  s.votes.brands = s.votes.brands || {};
  var yes = 0, no = 0, eligible = 0;
  st.brands.forEach(function (b) {
    if (_rivalCoExited(b)) { delete s.votes.brands[b.id]; return; } // v2.40 已倒闭 / 被收购的品牌不参与表决
    eligible++;
    var support = !!(RIVAL_ASSOC_BRAND_SUPPORT[b.id] && RIVAL_ASSOC_BRAND_SUPPORT[b.id][s.kind]);
    s.votes.brands[b.id] = support ? 'yes' : 'no';
    if (support) yes++; else no++;
  });
  if (s.votes.player === 'yes') { yes++; eligible++; }
  if (s.votes.player === 'no') { no++; eligible++; }
  s.yes = yes; s.no = no; s.eligible = eligible;
  if (eligible > 0 && yes > no) { // 过半数赞成才算通过（四家都在时与旧口径一致）
    s.state = '已通过'; s.effectiveDay = day + RIVAL_ASSOC_EFFECT_DELAY;
    var text = '协会表决通过了「' + s.title + '」（' + yes + ' 票赞成、' + no + ' 票反对），' + RIVAL_ASSOC_EFFECT_DELAY + ' 天后全行业都要照着做，门店每天要多花一笔合规的钱';
    rivalEvent(text, '行业动态 · 协会');
    _rivalIndustryDone(st, null, 'assoc-standard-passed', text, day);
  } else {
    s.state = '未通过';
    var text2 = '协会表决没通过「' + s.title + '」（' + yes + ' 票赞成、' + no + ' 票反对），这事暂时搁下了';
    _rivalIndustryDone(st, null, 'assoc-standard-failed', text2, day);
  }
  return s;
}
function rivalAssocComplianceScore(kind, day) {
  var st = rivalState(); if (typeof day !== 'number') day = _rivalNowDay();
  var a = _rivalIndustryEnsure(st).assoc;
  var score = _rivalPlayerAvgHealth() + (a.member ? 3 : 0);
  if (kind && (a.complianceUntil[kind] || 0) >= day) score += 20;
  return Math.round(score * 10) / 10;
}
function rivalAssocComply(kind) {
  var st = rivalState(), day = _rivalNowDay(), a = _rivalIndustryEnsure(st).assoc;
  var def = RIVAL_ASSOC_STANDARDS[kind];
  if (!def) return { ok: false, reason: '没有这类标准' };
  var active = _rivalAssocActiveStandard(a, kind) || (a.standards || []).filter(function (s) { return s.kind === kind && s.state === '已通过'; })[0];
  if (!active) return { ok: false, reason: def.name + '还没有生效的标准，不用先花这笔钱' };
  if ((a.complianceUntil[kind] || 0) >= day) return { ok: false, reason: def.name + '的整改刚做完，还在有效期内' };
  var cost = RIVAL_ASSOC_COMPLY_BASE + RIVAL_ASSOC_COMPLY_PER_STORE * _rivalPlayerTotalStores();
  var cashErr = _rivalCounterCashCheck(cost);
  if (cashErr) return { ok: false, reason: cashErr, cost: cost };
  if (!_rivalPlayerSpend(cost, def.name + '标准整改：全门店培训与添置')) return { ok: false, reason: _rivalCounterCashCheck(cost) || '现金不够' };
  a.complianceUntil[kind] = day + RIVAL_ASSOC_COMPLY_DAYS - 1;
  var text = '各门店按「' + active.title + '」做了整改：培训、添置、留痕都到位了，检查来了不怕';
  _rivalIndustryDone(st, null, 'assoc-comply', text, day);
  return { ok: true, kind: kind, cost: cost, untilDay: a.complianceUntil[kind], text: text };
}
function rivalAssocEvaluateRating(force) {
  var st = rivalState(), day = _rivalNowDay(), a = _rivalIndustryEnsure(st).assoc;
  if (!a.member) return { ok: false, reason: '先加入协会，才能参加评级' };
  var cost = 0;
  if (force) {
    if (day - a.lastRatingDay < RIVAL_ASSOC_RATING_COOLDOWN) return { ok: false, cooldownDays: RIVAL_ASSOC_RATING_COOLDOWN - (day - a.lastRatingDay), reason: '刚评过级，' + (RIVAL_ASSOC_RATING_COOLDOWN - (day - a.lastRatingDay)) + ' 天后再申请' };
    cost = RIVAL_ASSOC_RATING_COST;
    var cashErr = _rivalCounterCashCheck(cost);
    if (cashErr) return { ok: false, reason: cashErr, cost: cost };
    if (!_rivalPlayerSpend(cost, '协会评级申请与迎检')) return { ok: false, reason: _rivalCounterCashCheck(cost) || '现金不够' };
  }
  var active = (a.standards || []).filter(function (s) { return s.state === '已生效'; });
  var compliant = active.filter(function (s) { return rivalAssocComplianceScore(s.kind, day) >= s.threshold; }).length;
  var complianceRate = active.length ? compliant / active.length : 1;
  var score = Math.round(_rivalClamp(_rivalPlayerAvgHealth() * 0.65 + complianceRate * 25 + 10, 0, 100));
  var rating = score >= 88 ? '五星' : score >= 78 ? '四星' : score >= 65 ? '三星' : '待改进';
  var improved = score > (a.ratingScore || 0);
  a.rating = rating; a.ratingScore = score; a.lastRatingDay = day; a.nextRatingDay = day + RIVAL_ASSOC_RATING_COOLDOWN;
  var honor = null;
  var food = _rivalAssocActiveStandard(a, 'food');
  if (score >= 88 && (!food || rivalAssocComplianceScore('food', day) >= food.threshold)) honor = '食品安全示范单位';
  else if (score >= 78) honor = '诚信经营单位';
  if (honor && a.honors.indexOf(honor) < 0) a.honors.push(honor);
  if (honor) a.honorUntil = day + 90;
  var text = '协会评级出来了：行无疆' + rating + '（' + score + ' 分）' + (honor ? '，还拿了「' + honor + '」的牌子' : '') + '，客人听说后更愿意进门了';
  _rivalIndustryDone(st, null, 'assoc-rating', text, day);
  if (improved || honor) _rivalIndustryImpulse(honor ? 1.2 : 0.6, '');
  return { ok: true, rating: rating, score: score, honor: honor, cost: cost, text: text };
}

/* —— 行业峰会 —— */
function rivalSummitTierCost(tier) {
  var def = RIVAL_SUMMIT_TIERS[tier]; if (!def) return 0;
  var a = _rivalIndustryEnsure(rivalState()).assoc;
  return Math.round(def.cost * (a.member ? 1 : RIVAL_SUMMIT_NONMEMBER_MULT));
}
function rivalSummitRegister(tier) {
  var st = rivalState(), day = _rivalNowDay(), ind = _rivalIndustryEnsure(st), s = ind.summit;
  var def = RIVAL_SUMMIT_TIERS[tier];
  if (!def) return { ok: false, reason: '没有这个参会档位' };
  if (!s.invite || s.invite.state !== '待回复') return { ok: false, reason: '眼下没有峰会邀请' };
  var cost = rivalSummitTierCost(tier);
  var cashErr = _rivalCounterCashCheck(cost);
  if (cashErr) return { ok: false, reason: cashErr, cost: cost };
  if (!_rivalPlayerSpend(cost, '行业峰会' + def.name)) return { ok: false, reason: _rivalCounterCashCheck(cost) || '现金不够' };
  s.invite.state = '已报名'; s.invite.tier = tier; s.invite.cost = cost;
  var text = '我们报名了行业峰会（' + def.name + '），花了 ¥' + cost.toLocaleString() + '，到时候去听听同行都在忙什么';
  _rivalIndustryDone(st, null, 'summit-register', text, day);
  return { ok: true, tier: tier, cost: cost, summitDay: s.invite.day, text: text };
}
function rivalSummitDecline() {
  var st = rivalState(), day = _rivalNowDay(), s = _rivalIndustryEnsure(st).summit;
  if (!s.invite || s.invite.state !== '待回复') return { ok: false, reason: '眼下没有峰会邀请' };
  s.invite.state = '已婉拒';
  var text = '我们婉拒了这次行业峰会，省下了参会费，只是同行聚在一起的时候没人提起我们';
  _rivalIndustryDone(st, null, 'summit-decline', text, day);
  return { ok: true, text: text };
}
function _rivalSummitSettle(st, day) {
  var ind = _rivalIndustryEnsure(st), s = ind.summit, invite = s.invite;
  if (!invite || day < invite.day) return false;
  if (invite.state === '已报名') {
    var def = RIVAL_SUMMIT_TIERS[invite.tier] || RIVAL_SUMMIT_TIERS.attend;
    s.attended++;
    s.exposureUntil = day + RIVAL_SUMMIT_EXPOSURE_DAYS - 1;
    s.exposureFactor = def.factor;
    s.marginalizedUntil = 0; s.marginalizedFactor = 1;
    /* 情报：对手下一步动向 + 联盟风险 + 协会动向，都是当下真实状态 */
    var intel = st.brands.filter(function (b) { return !_rivalCoExited(b); }).sort(function (x, y) { return (x.nextActDay || 0) - (y.nextActDay || 0); }).slice(0, 3).map(function (b) { // v2.40 已退出不在峰会情报里
      return { day: day, text: b.name + (b.stance === '守势' ? '最近手头紧，动作不多' : '手头还宽裕，接下来大概率还有动作') + '，广州现有 ' + (b.storesGZ || 0) + ' 家店' };
    });
    var trig = rivalAllianceTrigger();
    intel.push({ day: day, text: trig.met ? '几家同行私下说我们扩张太快，结盟围堵的话已经有人提了' : '同行暂时没把我们当成头号对手，结盟的事还没人提' });
    intel.forEach(function (x) { s.intel.push(x); });
    if (s.intel.length > 20) s.intel.splice(0, s.intel.length - 20);
    /* 人脉：供应商关系真实抬升（厨房模块在场时），加盟线索到期真金白银结算 */
    var contactName = '华南冻品批发商';
    try {
      if (typeof kitchenState === 'function') {
        var ks = kitchenState();
        if (ks && Array.isArray(ks.suppliers) && ks.suppliers.length) {
          var sup = ks.suppliers.slice().sort(function (x, y) { return (x.rel || 0) - (y.rel || 0); })[0];
          sup.rel = Math.min(100, (sup.rel || 0) + 4);
          contactName = sup.name;
        }
      }
    } catch (e) {}
    s.contacts.push({ day: day, name: contactName, note: '峰会上聊得投机，往后供货有事好商量' });
    if (def.lead > 0) s.leads.push({ day: day, settleDay: day + 14, amount: def.lead, state: '跟进中', note: '峰会上认识的加盟意向人' });
    _rivalIndustryImpulse(def.exposure, '');
    var text = '行业峰会开完了：我们' + def.name + '，听到了同行下一步的打算，认识了' + contactName + '的人' + (def.lead > 0 ? '，还有一位加盟意向人留了联系方式' : '') + '，行无疆的名气又涨了一截';
    s.history.push({ day: day, tier: invite.tier, cost: invite.cost || 0, attended: true });
    rivalEvent(text, '行业动态 · 峰会');
    _rivalIndustryDone(st, null, 'summit-attended', text, day);
  } else {
    var declined = invite.state === '已婉拒';
    s.missed++;
    s.marginalizedFactor = declined ? RIVAL_SUMMIT_DECLINE_FACTOR : RIVAL_SUMMIT_MISS_FACTOR;
    s.marginalizedUntil = day + (declined ? RIVAL_SUMMIT_DECLINE_DAYS : RIVAL_SUMMIT_MISS_DAYS) - 1;
    s.history.push({ day: day, tier: null, cost: 0, attended: false });
    var text2 = declined
      ? '行业峰会开完了，我们没去，同行合影里没有行无疆，这阵子提起我们的人少了'
      : '行业峰会开完了，邀请函一直没回，同行都当我们不合群，这阵子提起我们的人明显少了';
    rivalEvent(text2, '行业动态 · 峰会');
    _rivalIndustryDone(st, null, 'summit-missed', text2, day);
  }
  s.invite = null;
  s.nextDay = invite.day + RIVAL_SUMMIT_GAP;
  return true;
}

/* —— 每日成本：联盟供应链施压 + 协会合规（真扣现金，付不出记欠账） —— */
function rivalIndustryDailyCost(day) {
  var st = rivalState(); if (typeof day !== 'number') day = _rivalNowDay();
  var ind = _rivalIndustryEnsure(st), alliance = 0, standards = 0, penalty = 0;
  var al = ind.alliance;
  if (al && al.state === '围剿中' && day >= al.startDay && day <= al.endDay) {
    alliance = Math.round(RIVAL_ALLIANCE_SUPPLY_PER_GZ_STORE * _rivalPlayerGzStores() * ((al.members || []).length / 3) * (al.tactic === '供应链施压' ? 1.5 : 1));
  }
  var a = ind.assoc, total = _rivalPlayerTotalStores();
  (a.standards || []).forEach(function (s) {
    if (s.state !== '已生效') return;
    var base = s.dailyPerStore * total * (a.member ? 1 : RIVAL_ASSOC_NONMEMBER_COST_MULT);
    standards += Math.round(base);
    if (rivalAssocComplianceScore(s.kind, day) < s.threshold) penalty += Math.round(base * RIVAL_ASSOC_PENALTY_MULT);
  });
  var washout = 0, w = ind.washout; // v2.42 洗牌期我们各店每天多花的钱，提前应对可免
  if (w && w.state === '进行中' && day >= w.startDay && day <= w.endDay && day > (w.shieldUntil || 0)) {
    washout = Math.round((RIVAL_WASHOUT_KINDS[w.kind] || {}).perStoreDay || 0) * _rivalPlayerGzStores();
  }
  return { alliance: alliance, standards: standards, penalty: penalty, washout: washout, total: alliance + standards + penalty + washout, arrears: a.arrears || 0 };
}
function _rivalIndustryDayStep(st, day) {
  var ind = _rivalIndustryEnsure(st), a = ind.assoc, s = ind.summit;
  if (!ind.alliance || ind.alliance.state !== '围剿中') rivalAllianceMaybeForm(day);
  var al = ind.alliance;
  /* 联盟存续：到期 / 心不齐 / 我们势头回落则散；成员烧钱，烧不起的退出 */
  if (al && al.state === '围剿中') {
    var elapsed = day - al.startDay;
    al.tactic = ['联合促销', '联合选址围堵', '供应链施压'][Math.floor(elapsed / 10) % 3];
    if (day > al.endDay) _rivalAllianceDissolve(st, day, '约定的日子到了，几家各回各家');
    else {
      al.members.slice().forEach(function (id) {
        var b = rivalBrand(id); if (!b) return;
        if (_rivalCoExited(b)) { al.members = al.members.filter(function (x) { return x !== id; }); return; } // v2.40 已退出不再烧联盟的钱
        var burn = RIVAL_ALLIANCE_MEMBER_BURN + ((al.counter && al.counter.mode === 'frontal' && day <= al.counter.endDay) ? 8000 : 0);
        if ((b.cash || 0) < burn) {
          al.members = al.members.filter(function (x) { return x !== id; });
          rivalLog(st, id, 'alliance-member-left', b.name + '烧不起钱了，先退出了联盟', day);
        } else {
          b.cash -= burn;
          st.settleLog.push({ day: day, brandId: id, kind: 'alliance-burn', amount: -burn, text: b.name + '联盟联手活动烧钱' });
        }
      });
      if (elapsed >= 20) al.cohesion = Math.max(0, (al.cohesion || 90) - 1);
      if (al.counter && al.counter.mode === 'frontal' && day <= al.counter.endDay) al.cohesion = Math.max(0, (al.cohesion || 90) - 2);
      var trig = rivalAllianceTrigger();
      if (al.members.length < 2) _rivalAllianceDissolve(st, day, '成员接连退出，只剩一家撑不下去');
      else if ((al.cohesion || 0) <= 0) _rivalAllianceDissolve(st, day, '几家为谁出钱吵翻了，联盟散了');
      else if (!trig.met && trig.total < 74 && trig.gz < 10) _rivalAllianceDissolve(st, day, '我们的势头缓了下来，几家觉得没必要再联手');
    }
  }
  /* 协会：续费 / 自动提案 / 表决结算 / 标准生效 / 定期评级 */
  if (a.member && day > a.paidUntil) {
    var fee = rivalAssocFee();
    if (_rivalPlayerSpend(fee, '餐饮行业协会年费续费')) {
      a.fee = fee; a.paidUntil += RIVAL_ASSOC_TERM_DAYS;
      rivalLog(st, null, 'assoc-renew', '协会年费续上了，会员身份延续一年', day);
    } else {
      a.member = false;
      var lapseText = '协会年费没交上，会员身份停了，往后定标准没有我们的一票';
      rivalEvent(lapseText, '行业动态 · 协会');
      rivalLog(st, null, 'assoc-lapsed', lapseText, day);
    }
  }
  if (day >= a.nextProposalDay && !(a.standards || []).some(function (x) { return x.state === '表决中'; })) {
    var kind = RIVAL_ASSOC_STANDARD_ORDER[a.proposalSeq % RIVAL_ASSOC_STANDARD_ORDER.length];
    var def = RIVAL_ASSOC_STANDARDS[kind];
    var activeSame = _rivalAssocActiveStandard(a, kind);
    var level = activeSame ? (activeSame.level || 1) + 1 : 1;
    a.proposalSeq++;
    a.standards.push({
      id: 'std' + day + '-' + a.proposalSeq, kind: kind, name: def.name, title: def.title, level: level,
      state: '表决中', proposedBy: '协会', startDay: day, deadlineDay: day + RIVAL_ASSOC_VOTE_DAYS,
      effectiveDay: 0, dailyPerStore: Math.round(def.dailyPerStore * Math.pow(1.6, level - 1)),
      threshold: def.threshold + (level - 1) * 3, votes: { player: null, brands: {} },
    });
    a.nextProposalDay = day + RIVAL_ASSOC_PROPOSAL_GAP;
    var propText = '协会提出了新标准：「' + def.title + '」，' + RIVAL_ASSOC_VOTE_DAYS + ' 天后表决' + (a.member ? '，我们有一票' : '，我们不是会员，只能等结果');
    rivalEvent(propText, '行业动态 · 协会');
    rivalLog(st, null, 'assoc-propose', propText, day);
  }
  (a.standards || []).slice().forEach(function (x) {
    if (x.state === '表决中' && day >= x.deadlineDay) _rivalAssocResolveVote(st, x, day);
    if (x.state === '已通过' && day >= x.effectiveDay) {
      (a.standards || []).forEach(function (y) { if (y !== x && y.kind === x.kind && y.state === '已生效') y.state = '已替代'; });
      x.state = '已生效';
      var effText = '「' + x.title + '」从今天起全行业都要照着做，各门店每天多一笔合规的钱' + (rivalAssocComplianceScore(x.kind, day) >= x.threshold ? '，我们这边已经达标' : '，我们这边还没达标，不达标还要多交一笔');
      rivalEvent(effText, '行业动态 · 协会');
      rivalLog(st, null, 'assoc-standard-effective', effText, day);
    }
  });
  if (a.member && a.nextRatingDay && day >= a.nextRatingDay) rivalAssocEvaluateRating(false);
  /* 峰会：发邀请 / 开会结算 / 加盟线索到账 */
  if (!s.invite && day >= s.nextDay - RIVAL_SUMMIT_INVITE_LEAD && day <= s.nextDay) {
    s.invite = { day: s.nextDay, state: '待回复', tier: null, cost: 0 };
    var invText = '行业峰会的邀请函到了，' + Math.max(0, s.nextDay - day) + ' 天后开会，同行都会去，露不露面得拿个主意';
    rivalEvent(invText, '行业动态 · 峰会');
    rivalLog(st, null, 'summit-invite', invText, day);
  }
  if (s.invite && day >= s.invite.day) _rivalSummitSettle(st, day);
  (s.leads || []).forEach(function (lead) {
    if (lead.state === '跟进中' && day >= lead.settleDay) {
      if (_rivalPlayerEarn(lead.amount, '峰会加盟线索签约到账')) {
        lead.state = '已签约';
        rivalLog(st, null, 'summit-lead', '峰会上认识的加盟意向人签了约，¥' + lead.amount.toLocaleString() + ' 到账', day);
      }
    }
  });
  /* v2.40 在营同行按广州店数真交标准合规的钱（已退出品牌不交）；与我们的合规同一天起算 */
  (a.standards || []).forEach(function (x) {
    if (x.state !== '已生效') return;
    st.brands.forEach(function (b) {
      if (_rivalCoExited(b) || (b.storesGZ || 0) <= 0) return;
      var amt = Math.round(x.dailyPerStore * (b.storesGZ || 0));
      if (amt <= 0) return;
      b.cash -= amt;
      st.settleLog.push({ day: day, brandId: b.id, kind: 'assoc-compliance', amount: -amt, text: b.name + '按「' + x.title + '」做合规的花销' });
    });
  });
  /* 每日成本真扣：先补欠账，再付今天的；付不出记欠账并提醒 */
  var cost = rivalIndustryDailyCost(day);
  if (a.arrears > 0 && _rivalPlayerCash() >= a.arrears) {
    if (_rivalPlayerSpend(a.arrears, '补交协会与联盟压力下的欠账')) a.arrears = 0;
  }
  if (cost.total > 0) {
    var why = cost.alliance > 0 && cost.standards > 0 ? '联盟供应链施压与协会合规成本'
      : cost.alliance > 0 ? '对手联盟向供货商施压，今日进货多花的钱'
      : cost.washout > 0 && !cost.standards ? '行业洗牌期各店多花的钱'
      : '协会标准合规成本' + (cost.penalty > 0 ? '（含不达标多交的一笔）' : '');
    if (_rivalPlayerSpend(cost.total, why)) {
      if (ind.alliance && cost.alliance > 0) ind.alliance.costPaid = (ind.alliance.costPaid || 0) + cost.alliance;
      if (cost.penalty > 0) a.noncompliantDays++;
    } else {
      a.arrears += cost.total;
      if (cost.penalty > 0) a.noncompliantDays++;
      rivalLog(st, null, 'industry-arrears', '今天该交的 ¥' + cost.total.toLocaleString() + ' 没交上，先记了欠账，现金回来要先补上', day);
    }
  }
}

/* —— 界面：联盟与协会区块（只写游戏世界里的事） —— */
function rivalIndustryData() {
  var st = rivalState(), day = _rivalNowDay(), ind = _rivalIndustryEnsure(st);
  return {
    day: day, trigger: rivalAllianceTrigger(), alliance: ind.alliance,
    assoc: ind.assoc, summit: ind.summit, dailyCost: rivalIndustryDailyCost(day),
    fee: rivalAssocFee(), avgHealth: Math.round(_rivalPlayerAvgHealth() * 10) / 10,
  };
}
function _rivalIndustryConfirm(action, key) {
  var d = rivalIndustryData(), al = d.alliance;
  if (action === 'differentiate') return '把招牌菜和服务做得和别家不一样，顶住联盟的联手降价？\n花 ¥' + RIVAL_ALLIANCE_DIFF_COST.toLocaleString() + '，现在就从现金里扣。接下来 ' + RIVAL_ALLIANCE_DIFF_DAYS + ' 天，对方分走的客人会少一大半。';
  if (action === 'frontal') return '正面应战，广州门店一起做活动把客人留住？\n花 ¥' + RIVAL_ALLIANCE_FRONTAL_COST.toLocaleString() + '，现在就从现金里扣。接下来 ' + RIVAL_ALLIANCE_FRONTAL_DAYS + ' 天客人流失明显变少，对方几家也要跟着多烧钱。';
  if (action === 'split') { var b = rivalBrand(key); return '单独和' + (b ? b.name : '这家') + '谈合作，把它从联盟里拉出来？\n花 ¥' + rivalAllianceSplitPrice(key).toLocaleString() + '，现在就从现金里扣。谈成后它退出联盟，剩下几家的压力立刻变小。'; }
  if (action === 'join') return '加入餐饮行业协会？\n年费 ¥' + d.fee.toLocaleString() + '，现在就从现金里扣。入会后标准表决有我们的一票，评级荣誉也能参加，峰会参会费也便宜些。';
  if (action === 'leave') return '退出餐饮行业协会？\n往后定标准没有我们的一票，合规的钱还要多交一截。';
  if (action === 'propose') { var def = RIVAL_ASSOC_STANDARDS[key]; return '在协会里提新标准：「' + (def ? def.title : '') + '」？\n不用花钱，' + RIVAL_ASSOC_VOTE_DAYS + ' 天后表决。通过后全行业都要照着做，我们各门店每天也要多花一笔合规的钱。'; }
  if (action === 'comply') { var def2 = RIVAL_ASSOC_STANDARDS[key]; var cost = RIVAL_ASSOC_COMPLY_BASE + RIVAL_ASSOC_COMPLY_PER_STORE * _rivalPlayerTotalStores(); return '按' + (def2 ? def2.name : '') + '标准给各门店做整改？\n花 ¥' + cost.toLocaleString() + '，现在就从现金里扣。整改后 ' + RIVAL_ASSOC_COMPLY_DAYS + ' 天内检查不怕，也不用多交不达标的那笔钱。'; }
  if (action === 'rating') return '申请协会评级？\n花 ¥' + RIVAL_ASSOC_RATING_COST.toLocaleString() + '，现在就从现金里扣。评得好能拿荣誉牌子，客人更愿意进门。';
  if (action === 'summit') { var tier = RIVAL_SUMMIT_TIERS[key]; return '报名行业峰会（' + (tier ? tier.name : '') + '）？\n花 ¥' + rivalSummitTierCost(key).toLocaleString() + '，现在就从现金里扣。去能听到同行下一步的打算、认识供货商和加盟意向人，名气也涨一截。'; }
  if (action === 'decline') return '婉拒这次行业峰会？\n省下参会费，只是同行聚在一起的时候没人提起我们，这阵子客人会少一些。';
  return '';
}
function rivalIndustryDo(action, key) {
  if (action === 'differentiate' || action === 'frontal') return rivalAllianceCounter(action);
  if (action === 'split') return rivalAllianceSplit(key);
  if (action === 'join') return rivalAssocJoin();
  if (action === 'leave') return rivalAssocLeave();
  if (action === 'propose') return rivalAssocPropose(key);
  if (action === 'vote-yes') return rivalAssocVote(key, 'yes');
  if (action === 'vote-no') return rivalAssocVote(key, 'no');
  if (action === 'comply') return rivalAssocComply(key);
  if (action === 'rating') return rivalAssocEvaluateRating(true);
  if (action === 'summit') return rivalSummitRegister(key);
  if (action === 'decline') return rivalSummitDecline();
  return { ok: false, reason: '没有这个办法' };
}
function rivalIndustryClick(action, key) {
  function say(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
  var confirmText = _rivalIndustryConfirm(action, key);
  if (confirmText) {
    var sure = true;
    try {
      if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') sure = !!window.confirm(confirmText);
      else if (typeof confirm === 'function') sure = !!confirm(confirmText);
    } catch (e) { sure = true; }
    if (!sure) return { ok: false, reason: '先不花这笔钱' };
  }
  var r = rivalIndustryDo(action, key);
  say(r.ok ? r.text : (r.reason || '没办成'));
  if (r.ok) { try { if (typeof renderSection === 'function') renderSection('market', '竞品情报'); } catch (e) {} }
  return r;
}
function rivalIndustryHTML() {
  var d = rivalIndustryData(), day = d.day, al = d.alliance, a = d.assoc, s = d.summit;
  var btn = function (action, key, label) {
    return '<button class="actBtn" style="margin:2px 6px 2px 0" onclick="rivalIndustryClick(\'' + action + '\',\'' + key + '\')">' + label + '</button>';
  };
  var rows = '';
  /* 联盟 */
  if (al && al.state === '围剿中') {
    var gzStore = _rivalPlayerStores().filter(function (x) { return x.city === '广州'; })[0];
    var af = gzStore ? _rivalAllianceFactor(rivalState(), gzStore, day) : null;
    var loss = af != null ? Math.round((1 - af) * 100) : 0;
    rows += '<div class="kvR"><span>⚔️ ' + _rivalAllianceNames(al) + '结了盟，正在' + al.tactic + '，广州门店的客人约少 ' + loss + '%，进货每天多花 ¥' + d.dailyCost.alliance.toLocaleString() + '；联盟还剩 ' + Math.max(0, al.endDay - day) + ' 天，几家还算齐心（' + Math.round(al.cohesion || 0) + ' 分）' +
      (al.counter && day <= al.counter.endDay ? '；我们的应对正在进行，还剩 ' + (al.counter.endDay - day) + ' 天' : '') + '</span><b>' +
      btn('differentiate', '', '做差异化 · ¥' + RIVAL_ALLIANCE_DIFF_COST.toLocaleString()) +
      btn('frontal', '', '正面应战 · ¥' + RIVAL_ALLIANCE_FRONTAL_COST.toLocaleString()) + '</b></div>';
    (al.members || []).forEach(function (id) {
      var b = rivalBrand(id);
      rows += '<div class="kvR"><span>逐个分化：单独和' + (b ? b.name : id) + '谈合作，把它拉出联盟</span><b>' + btn('split', id, '谈走' + (b ? b.name : id) + ' · ¥' + rivalAllianceSplitPrice(id).toLocaleString()) + '</b></div>';
    });
  } else {
    rows += '<div class="kvR"><span>同行还没结盟。我们的店开得越多、广州份额越大，几家越可能联手压我们' +
      (d.trigger.met ? '——眼下已经够得上让他们紧张了' : '') + '</span><b></b></div>';
  }
  /* 协会 */
  if (!a.member) {
    rows += '<div class="kvR"><span>我们还不是餐饮行业协会会员。入会后标准表决有我们的一票，评级荣誉也能参加</span><b>' + btn('join', '', '加入协会 · 年费 ¥' + d.fee.toLocaleString()) + '</b></div>';
  } else {
    rows += '<div class="kvR"><span>协会会员，会费交到 ' + _rivalDateTxt(a.paidUntil) + '；当前评级 ' + a.rating + (a.ratingScore ? '（' + a.ratingScore + ' 分）' : '') +
      ((a.honors || []).length ? '；荣誉：' + a.honors.join('、') : '') + '</span><b>' +
      btn('rating', '', '申请评级 · ¥' + RIVAL_ASSOC_RATING_COST.toLocaleString()) + btn('leave', '', '退出协会') + '</b></div>';
    var voting = (a.standards || []).some(function (x) { return x.state === '表决中'; });
    if (!voting) {
      rows += '<div class="kvR"><span>可以在协会里提新标准，提了之后几家一起表决</span><b>' +
        RIVAL_ASSOC_STANDARD_ORDER.map(function (k) { return btn('propose', k, '提' + RIVAL_ASSOC_STANDARDS[k].name + '标准'); }).join('') + '</b></div>';
    }
  }
  (a.standards || []).forEach(function (x) {
    if (x.state === '表决中') {
      rows += '<div class="kvR"><span>协会正在表决「' + x.title + '」，还剩 ' + Math.max(0, x.deadlineDay - day) + ' 天' +
        (a.member ? (x.votes && x.votes.player ? '，我们已经投了' + (x.votes.player === 'yes' ? '赞成' : '反对') + '票' : '，我们还没投票') : '，我们不是会员，只能等结果') + '</span><b>' +
        (a.member ? btn('vote-yes', x.id, '投赞成') + btn('vote-no', x.id, '投反对') : '') + '</b></div>';
    } else if (x.state === '已通过') {
      rows += '<div class="kvR"><span>「' + x.title + '」已经通过，' + _rivalDateTxt(x.effectiveDay) + ' 起全行业照着做</span><b>' + btn('comply', x.kind, '提前整改') + '</b></div>';
    } else if (x.state === '已生效') {
      var score = rivalAssocComplianceScore(x.kind, day);
      var okStd = score >= x.threshold;
      rows += '<div class="kvR"><span>「' + x.title + '」正在执行，各门店每天合规花销约 ¥' + Math.round(x.dailyPerStore * _rivalPlayerTotalStores() * (a.member ? 1 : RIVAL_ASSOC_NONMEMBER_COST_MULT)).toLocaleString() +
        (okStd ? '，我们已经达标' : '，我们还没达标，每天还要多交一笔') + '</span><b>' + (okStd ? '' : btn('comply', x.kind, '做整改')) + '</b></div>';
    }
  });
  if (a.arrears > 0) rows += '<div class="kvR"><span>还有 ¥' + a.arrears.toLocaleString() + ' 欠账没交上，现金回来会先补上</span><b></b></div>';
  /* 峰会 */
  if (s.invite && s.invite.state === '待回复') {
    rows += '<div class="kvR"><span>行业峰会邀请函到了，还有 ' + Math.max(0, s.invite.day - day) + ' 天开会。去能听到同行下一步的打算、认识供货商和加盟意向人；不去，同行聚在一起没人提起我们</span><b>' +
      btn('summit', 'attend', '参会 · ¥' + rivalSummitTierCost('attend').toLocaleString()) +
      btn('summit', 'speech', '上台演讲 · ¥' + rivalSummitTierCost('speech').toLocaleString()) +
      btn('summit', 'sponsor', '冠名赞助 · ¥' + rivalSummitTierCost('sponsor').toLocaleString()) +
      btn('decline', '', '婉拒') + '</b></div>';
  } else if (s.invite && s.invite.state === '已报名') {
    rows += '<div class="kvR"><span>行业峰会已经报名（' + (RIVAL_SUMMIT_TIERS[s.invite.tier] || {}).name + '），还有 ' + Math.max(0, s.invite.day - day) + ' 天开会</span><b></b></div>';
  } else if (day <= (s.marginalizedUntil || 0)) {
    rows += '<div class="kvR"><span>上次峰会没露面，这阵子同行和客人提起我们的时候少了，还剩 ' + (s.marginalizedUntil - day) + ' 天</span><b></b></div>';
  } else {
    rows += '<div class="kvR"><span>下一次行业峰会在 ' + _rivalDateTxt(s.nextDay) + '，邀请函提前 ' + RIVAL_SUMMIT_INVITE_LEAD + ' 天到' +
      ((s.intel || []).length ? '；上次峰会听到的消息：' + s.intel[s.intel.length - 1].text : '') + '</span><b></b></div>';
  }
  return '<div class="miniCard glass" style="margin-top:12px"><h4>联盟与协会</h4>' + rows + '</div>';
}

/* ================= 动态对手公司层（v2.39）：自主经营、收缩、倒闭与收购 =================
 * 每家对手按自己的钱、店、人和打法拿主意：钱宽裕就扩张开店或买下弱对手的店，
 * 承压就降价做活动 / 上新菜抢客，钱枯竭就一家家关店，关到最后一间便退出广州。
 * 所有动作都落在既有门店与压力上（开店走 rivalOpenStore、活动走 rivalStartPromo、
 * 新菜走 dishActive），关店 / 被买走的店立刻不再压我们的客流；钱的进出全进
 * settleLog，与日结同一本账。判定全走 rivalRand(day, brandId, salt)，同档重跑一致。 */
function _rivalCoMove(st, brand, kind, text, day) {
  var c = _rivalCoEnsureBrand(brand, day);
  c.lastMove = text;
  brand.dynamic = text;
  rivalLog(st, brand.id, kind, text, day);
  rivalEvent(text, '竞品动态 · ' + brand.name);
}
function rivalCompanyData() {
  var st = rivalState(), day = _rivalNowDay();
  return {
    day: day,
    brands: st.brands.map(function (b) {
      var c = _rivalCoEnsureBrand(b, day), exited = _rivalCoExited(b);
      return {
        id: b.id, name: b.name, trait: b.trait, kind: b.kind, color: b.color,
        strategy: c.strategy, stance: b.stance, exited: exited,
        storesGZ: b.storesGZ || 0, baseStores: c.baseStores,
        storeDelta: (b.storesGZ || 0) - c.baseStores, peakStores: c.peakStores,
        opened: c.opened, closed: c.closed, acquired: c.acquired, sold: c.sold,
        staff: exited ? 0 : Math.round(c.staff), cash: Math.round(b.cash || 0),
        reserveMonths: Math.round(_rivalCoReserveMonths(b) * 10) / 10,
        fundLabel: _rivalCoFundLabel(b), momentum: Math.round(c.momentum),
        momentumLabel: _rivalCoMomentumLabel(b), distressDays: c.distressDays,
        lastMove: c.lastMove || b.dynamic || '', threat: rivalThreatOf(st, b.id),
        founder: _rivalFounderData(b), plan: _rivalPlanData(b, day), // v2.42
        hist: c.hist.slice(),
      };
    }),
  };
}
/* 品牌退出广州：门店全部关停（地图上留已关店记录、客流压力立刻消失），
 * 进行中的挖角 / 盯点 / 新菜一并收尾，联盟成员名单里也摘掉。 */
function _rivalCoExitBrand(st, brand, day, reasonText) {
  if (_rivalCoExited(brand)) return false;
  var c = _rivalCoEnsureBrand(brand, day);
  brand.exited = true;
  brand.exitedDay = day;
  brand.stance = '已退出';
  brand.aggr = 0;
  brand.nextActDay = day + 36500;
  brand.storesGZ = 0;
  c.staff = 0;
  c.momentum = 0;
  st.stores.forEach(function (rs) {
    if (rs.brandId !== brand.id) return;
    var wasOpen = rs.state !== '已关店';
    if (wasOpen) { rs.state = '已关店'; rs.closeDay = day; }
    rs.promoUntil = 0; rs.promoStartDay = 0; rs.promoKind = ''; rs.promoBurn = 0;
    if (wasOpen) _rivalVacancyList(st, brand, rs, day); // v2.40 倒闭门店空铺挂牌
  });
  if (Array.isArray(st.brandMoves)) st.brandMoves = st.brandMoves.filter(function (m) { return !(m && m.brandId === brand.id); }); // v2.40
  (st.poach || []).forEach(function (p) { if (p && p.brandId === brand.id && p.state === '进行中') p.state = '已放弃'; });
  Object.keys(st.siteWatch || {}).forEach(function (k) { if (st.siteWatch[k] && st.siteWatch[k].brandId === brand.id) delete st.siteWatch[k]; });
  if (Array.isArray(st.dishActive)) st.dishActive = st.dishActive.filter(function (d) { return !(d && d.brandId === brand.id); });
  var al = st.industry && st.industry.alliance;
  if (al && al.state === '围剿中' && (al.members || []).indexOf(brand.id) >= 0) {
    al.members = al.members.filter(function (x) { return x !== brand.id; });
    if (al.members.length < 2 && typeof _rivalAllianceDissolve === 'function') _rivalAllianceDissolve(st, day, brand.name + '退出了广州，联盟凑不齐人了');
  }
  _rivalCoMove(st, brand, 'company-exit', reasonText || (brand.name + '撑不下去了，广州的店全关了，这个牌子退出了广州市场'), day);
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  return true;
}
/* 关掉一家店：先关离我们最远、生意最弱的那间（地图上的店真关、压力真消失）；
 * 没有落在地图上的店时关一家没露面的，店数与员工照样真减。 */
function rivalCloseStore(brandId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay(), brand = rivalBrand(brandId);
  if (!brand || _rivalCoExited(brand)) return { ok: false, reason: '这家已经不在广州经营了' };
  if ((brand.storesGZ || 0) <= 0) return { ok: false, reason: brand.name + '在广州已经没有店了' };
  var c = _rivalCoEnsureBrand(brand, day);
  var rs = opts.storeId ? rivalStoreById(opts.storeId) : null;
  if (rs && (rs.brandId !== brandId || rs.state === '已关店')) rs = null;
  if (!rs) {
    var mapped = st.stores.filter(function (s) { return s.brandId === brandId && s.state === '营业中'; });
    mapped.sort(function (a, b) {
      function nearest(s) {
        var best = 99;
        _rivalPlayerStores().forEach(function (ps) { var d = _rivalStoreDist(s, ps); if (d < best) best = d; });
        return best;
      }
      var dd = nearest(b) - nearest(a);
      if (dd) return dd;
      return (a.seats || 60) - (b.seats || 60);
    });
    rs = mapped[0] || null;
  }
  var storeName = rs ? rs.name : (brand.name + '的一家店');
  if (rs) {
    rs.state = '已关店'; rs.closeDay = day;
    rs.promoUntil = 0; rs.promoStartDay = 0; rs.promoKind = ''; rs.promoBurn = 0;
  }
  brand.storesGZ = Math.max(0, (brand.storesGZ || 0) - 1);
  c.staff = Math.max(0, c.staff - _rivalCoStaffPerStore(brand));
  c.closed++;
  c.lastCloseDay = day;
  c.momentum = _rivalClamp(c.momentum - 6, 5, 95);
  brand.cash -= RIVAL_CO_CLOSE_COST;
  st.settleLog.push({ day: day, brandId: brand.id, kind: 'company-close', amount: -RIVAL_CO_CLOSE_COST, text: storeName + '关店，遣散与退租花费' });
  var vacancy = rs ? _rivalVacancyList(st, brand, rs, day) : null; // v2.40 空铺挂牌等接手
  var text = storeName + '关门了，' + brand.name + '在广州还剩 ' + brand.storesGZ + ' 家店，附近的客人会散到周边店里' +
    (vacancy ? '；空铺已经挂牌，¥' + vacancy.askPrice.toLocaleString() + ' 就能接手' : '');
  _rivalCoMove(st, brand, 'company-close', text, day);
  if (brand.storesGZ <= 0) _rivalCoExitBrand(st, brand, day, brand.name + '最后一间店也关了，这个牌子退出了广州市场');
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  return { ok: true, brandId: brandId, storeId: rs ? rs.id : null, storeName: storeName, storesLeft: brand.storesGZ, cost: RIVAL_CO_CLOSE_COST, exited: _rivalCoExited(brand), vacancyId: vacancy ? vacancy.id : null, text: text };
}
/* 强者买下弱者一家店：店换招牌、换品类、员工跟着走，钱从买家账上真划到卖家账上；
 * 落在地图上的店当场变成买家的店，压客流的换成了买家。 */
function rivalAcquireRivalStore(buyerId, weakId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay();
  var buyer = rivalBrand(buyerId), weak = rivalBrand(weakId);
  if (!buyer || !weak || buyerId === weakId) return { ok: false, reason: '买卖双方对不上' };
  if (_rivalCoExited(buyer) || _rivalCoExited(weak)) return { ok: false, reason: '有一家已经不在广州经营了' };
  if ((weak.storesGZ || 0) <= 0) return { ok: false, reason: weak.name + '已经没有店可卖了' };
  var perStoreCash = Math.max(0, (weak.cash || 0)) / Math.max(1, weak.storesGZ || 1);
  var price = (typeof opts.price === 'number') ? Math.round(opts.price)
    : _rivalClamp(Math.round(RIVAL_CO_ACQUIRE_PRICE_MIN + perStoreCash * 0.4), RIVAL_CO_ACQUIRE_PRICE_MIN, RIVAL_CO_ACQUIRE_PRICE_MAX);
  if ((buyer.cash || 0) < price) return { ok: false, reason: buyer.name + '手里的钱不够买下这家店', price: price };
  var bc = _rivalCoEnsureBrand(buyer, day), wc = _rivalCoEnsureBrand(weak, day);
  var rs = opts.storeId ? rivalStoreById(opts.storeId) : null;
  if (rs && (rs.brandId !== weakId || rs.state !== '营业中')) rs = null;
  if (!rs) {
    var mapped = st.stores.filter(function (s) { return s.brandId === weakId && s.state === '营业中'; });
    mapped.sort(function (a, b) {
      function nearest(s) {
        var best = 99;
        _rivalPlayerStores().forEach(function (ps) { var d = _rivalStoreDist(s, ps); if (d < best) best = d; });
        return best;
      }
      return nearest(a) - nearest(b); // 先买离我们最近、最值钱的那间
    });
    rs = mapped[0] || null;
  }
  var oldName = rs ? rs.name : (weak.name + '的一家店');
  buyer.cash -= price;
  weak.cash += price;
  st.settleLog.push({ day: day, brandId: buyer.id, kind: 'company-acquire', amount: -price, text: buyer.name + '买下' + oldName });
  st.settleLog.push({ day: day, brandId: weak.id, kind: 'company-sold', amount: price, text: weak.name + '卖掉' + oldName + '回笼现金' });
  weak.storesGZ = Math.max(0, (weak.storesGZ || 0) - 1);
  buyer.storesGZ = (buyer.storesGZ || 0) + 1;
  wc.staff = Math.max(0, wc.staff - _rivalCoStaffPerStore(weak));
  bc.staff += _rivalCoStaffPerStore(buyer);
  bc.acquired++; wc.sold++;
  bc.momentum = _rivalClamp(bc.momentum + 5, 5, 95);
  wc.momentum = _rivalClamp(wc.momentum - 6, 5, 95);
  st.lastCoAcquireDay = day;
  if (rs) {
    rs.brandId = buyerId;
    rs.kind = buyer.kind || rs.kind;
    rs.name = buyer.name + '·' + String(rs.zone || '广州').replace(/商圈$/, '') + '店';
    rs.promoUntil = 0; rs.promoStartDay = 0; rs.promoKind = ''; rs.promoBurn = 0;
    rs.acquiredFrom = weakId; rs.acquiredDay = day;
  }
  var text = buyer.name + '花 ¥' + price.toLocaleString() + ' 买下了' + oldName + '，换上自家招牌继续开，' + weak.name + '在广州还剩 ' + weak.storesGZ + ' 家店';
  _rivalCoMove(st, buyer, 'company-acquire', text, day);
  wc.lastMove = weak.name + '卖掉一家店回笼 ¥' + price.toLocaleString() + '，先把眼前的账撑住';
  if (weak.storesGZ <= 0) _rivalCoExitBrand(st, weak, day, weak.name + '把广州最后一间店也卖了，这个牌子退出了广州市场');
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  return { ok: true, buyerId: buyerId, weakId: weakId, storeId: rs ? rs.id : null, oldName: oldName, newName: rs ? rs.name : '', price: price, buyerStores: buyer.storesGZ, weakStores: weak.storesGZ, text: text };
}
/* 对手上新菜（公司层主动发起）：与日推进撞运气的上新走同一入口 _rivalLaunchDish；
 * 研发轮次里已含上市费（opts.paid），其余上新真扣上市费，钱不够就不上。 */
function _rivalCoLaunchDish(st, brand, day, opts) {
  return _rivalLaunchDish(st, brand, day, opts || {});
}
/* 一家对手盘一次账、拿一次主意。opts.force 供测试 / 协调员直达（跳过周节奏与运气，
 * 不跳过钱与店的硬闸门）。返回 {ok, action, text}，没动作时 action 为 'hold'。 */
function rivalCompanyDecide(brandId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay(), brand = rivalBrand(brandId);
  if (!brand || _rivalCoExited(brand)) return { ok: false, action: 'none', reason: '这家已经不在广州经营了' };
  var c = _rivalCoEnsureBrand(brand, day);
  c.lastDecideDay = day;
  var reserve = _rivalCoReserveMonths(brand), strategy = c.strategy;
  var bias = rivalPlanBias(brandId), founder = _rivalFounderEnsure(brand), wash = rivalWashoutActive(day); // v2.42
  function hold(text) { c.lastMove = text; return { ok: true, action: 'hold', brandId: brandId, text: text }; }
  /* ① 钱枯竭：先关店止血，关到只剩一家还撑不住就等倒闭结算 */
  var distressLine = wash ? RIVAL_WASHOUT_DISTRESS_RESERVE : RIVAL_CO_DISTRESS_RESERVE; // v2.42 洗牌期弱者更早收缩
  if (reserve < distressLine || (brand.cash || 0) < RIVAL_CO_DISTRESS_CASH) {
    if ((brand.storesGZ || 0) > 1 && (opts.force || (brand.cash || 0) < 0 || day - c.lastCloseDay >= (wash ? 7 : RIVAL_CO_CLOSE_GAP_DAYS))) {
      var closed = rivalCloseStore(brandId);
      if (closed.ok) return { ok: true, action: 'close', brandId: brandId, text: closed.text, storeId: closed.storeId, vacancyId: closed.vacancyId };
    }
    return hold(brand.name + '手头很紧，正在四处找钱，门店先硬撑着');
  }
  /* ② 强者收购弱者：钱宽裕、打法进取，盯上撑不住的同行 */
  if (reserve >= RIVAL_CO_ACQUIRE_RESERVE && (brand.cash || 0) >= RIVAL_CO_ACQUIRE_CASH_MIN &&
      (strategy === '扩张型' || (brand.aggr || 0) >= 70) &&
      (opts.force || day - (st.lastCoAcquireDay == null ? -999 : st.lastCoAcquireDay) >= RIVAL_CO_ACQUIRE_GAP_DAYS)) {
    var weak = null, weakReserve = 1e9;
    st.brands.forEach(function (b) {
      if (b.id === brandId || _rivalCoExited(b) || (b.storesGZ || 0) < 2) return;
      var r = _rivalCoReserveMonths(b);
      if ((r < 1.5 || (b.cash || 0) < 400000) && r < weakReserve) { weak = b; weakReserve = r; }
    });
    if (weak && (opts.force || rivalRand(day, brandId, 'co-acquire') < _rivalPaceChance(0.5))) {
      var bought = rivalAcquireRivalStore(brandId, weak.id);
      if (bought.ok) return { ok: true, action: 'acquire', brandId: brandId, weakId: weak.id, price: bought.price, text: bought.text };
    }
  }
  /* ③ 钱宽裕扩张开店（全场开店节奏与自家动作间隔照旧守） */
  var expandChance = _rivalPaceChance((strategy === '扩张型' ? 0.65 : strategy === '价格型' ? 0.4 : strategy === '品质型' ? 0.25 : 0.1) * bias.expand); // v2.42 三年规划真影响开店取向
  if (reserve >= RIVAL_CO_EXPAND_RESERVE && brand.stance !== '守势' &&
      day - c.lastExpandDay >= RIVAL_CO_EXPAND_GAP_DAYS &&
      day - (st.lastOpenDay == null ? -999 : st.lastOpenDay) >= RIVAL_OPEN_GAP_DAYS &&
      day >= (brand.nextActDay || 0) &&
      (opts.force || rivalRand(day, brandId, 'co-expand') < expandChance)) {
    var rs = rivalOpenStore(brandId);
    if (rs) {
      c.lastExpandDay = day;
      c.momentum = _rivalClamp(c.momentum + 3, 5, 95);
      c.lastMove = brand.name + '手头宽裕，又在' + (rs.zone || '广州') + '盘下一间新店';
      return { ok: true, action: 'expand', brandId: brandId, storeId: rs.id, text: c.lastMove };
    }
  }
  /* ④ 承压抢客：价格型降价做活动，品质型上新菜，保守型收紧排班省钱，扩张型跟活动 */
  if (reserve < RIVAL_CO_PRESSURE_RESERVE && brand.stance !== '守势') {
    if (strategy === '品质型') {
      var dish = _rivalCoLaunchDish(st, brand, day);
      if (dish) return { ok: true, action: 'dish', brandId: brandId, dishName: dish.dishName, text: c.lastMove };
    }
    if (strategy === '保守型') {
      if (typeof c.staffCapRatio !== 'number' || c.staffCapRatio > 0.9) {
        c.staffCapRatio = 0.9;
        _rivalCoMove(st, brand, 'company-trim', brand.name + '收紧了排班、少请了临时工，先把每月的开销压下来', day);
        return { ok: true, action: 'trim', brandId: brandId, text: c.lastMove };
      }
      return hold(brand.name + '守着现有门店过紧日子，等手头缓过来');
    }
    var promo = rivalStartPromo(brandId, strategy === '价格型' ? { kind: '招牌套餐直降' } : {});
    if (promo) { c.lastMove = promo.name + '降价做活动抢客'; return { ok: true, action: 'promo', brandId: brandId, storeId: promo.id, text: c.lastMove }; }
    if (strategy === '价格型' && day - c.lastPriceCutDay >= RIVAL_CO_PRICE_CUT_GAP_DAYS && (brand.priceIdx || 1) > RIVAL_CO_PRICE_FLOOR) {
      brand.priceIdx = Math.max(RIVAL_CO_PRICE_FLOOR, Math.round(((brand.priceIdx || 1) - 0.02) * 100) / 100);
      c.lastPriceCutDay = day;
      _rivalCoMove(st, brand, 'company-pricecut', brand.name + '把招牌套餐又降了价，摆明了要跟周边店抢客人', day);
      return { ok: true, action: 'pricecut', brandId: brandId, priceIdx: brand.priceIdx, text: c.lastMove };
    }
    return hold(brand.name + '想抢客又怕烧钱，先观望几天');
  }
  /* ⑤ 品质型有钱先投研发：菜做得更好，顺带上一道新菜 */
  if (strategy === '品质型' && reserve >= 3.5 && day - c.lastRdDay >= RIVAL_CO_RD_GAP_DAYS &&
      (brand.cash || 0) >= RIVAL_CO_RD_COST && (opts.force || rivalRand(day, brandId, 'co-rd') < _rivalPaceChance(0.6 * bias.rd))) { // v2.42 转型路线更舍得投研发
    brand.cash -= RIVAL_CO_RD_COST;
    st.settleLog.push({ day: day, brandId: brand.id, kind: 'company-rd', amount: -RIVAL_CO_RD_COST, text: brand.name + '投钱研发新菜与出品' });
    c.lastRdDay = day;
    brand.quality = Math.min(95, (brand.quality || 70) + 1);
    c.momentum = _rivalClamp(c.momentum + 4, 5, 95);
    var rdDish = _rivalCoLaunchDish(st, brand, day, { paid: true }); // 研发费已含上市费
    if (!rdDish) _rivalCoMove(st, brand, 'company-rd', brand.name + '请了老师傅回来打磨出品，老客都说味道稳了', day);
    return { ok: true, action: 'rd', brandId: brandId, quality: brand.quality, text: c.lastMove };
  }
  /* ⑥ 日常打法：价格型爱做活动，保守型外卖发力或守成，其余守着现有盘子 */
  if (strategy === '价格型' && brand.stance !== '守势' && (opts.force || rivalRand(day, brandId, 'co-promo') < _rivalPaceChance(0.35 * bias.promo * (0.6 + founder.priceWar)))) { // v2.42 价格战路线与激进创始人更爱降价
    var p2 = rivalStartPromo(brandId, { kind: '招牌套餐直降' });
    if (p2) { c.lastMove = p2.name + '又降价做活动了'; return { ok: true, action: 'promo', brandId: brandId, storeId: p2.id, text: c.lastMove }; }
  }
  if (strategy === '保守型' && (brand.delivFocus || 0) >= RIVAL_DELIV_FOCUS_MIN && brand.stance !== '守势' &&
      (opts.force || rivalRand(day, brandId, 'co-deliv') < _rivalPaceChance(0.35))) {
    var p3 = rivalStartPromo(brandId, { kind: '外卖满减活动', channel: 'deliv' });
    if (p3) { c.lastMove = brand.name + '在外卖上做满减，堂食这边安安静静'; return { ok: true, action: 'deliv-promo', brandId: brandId, storeId: p3.id, text: c.lastMove }; }
  }
  if (strategy === '品质型' && (opts.force || rivalRand(day, brandId, 'co-dish') < _rivalPaceChance(0.3 * bias.rd))) {
    var d2 = _rivalCoLaunchDish(st, brand, day);
    if (d2) return { ok: true, action: 'dish', brandId: brandId, dishName: d2.dishName, text: c.lastMove };
  }
  /* ⑦ 品牌动作（v2.40）：手头不紧时办发布会 / 快闪抢注意力，烧自己的钱上图上榜 */
  if (brand.stance !== '守势' && reserve >= RIVAL_BRAND_MOVE_RESERVE &&
      day - (brand.lastBrandMoveDay == null ? -999 : brand.lastBrandMoveDay) >= RIVAL_BRAND_MOVE_COOLDOWN &&
      (opts.force || rivalRand(day, brandId, 'co-brandmove') < _rivalPaceChance(RIVAL_BRAND_MOVE_CHANCE))) {
    var move = rivalBrandMoveStart(brandId);
    if (move) return { ok: true, action: 'brand-move', brandId: brandId, moveName: move.name, cost: move.cost, text: c.lastMove };
  }
  return hold(strategy === '保守型' ? brand.name + '守着现有门店，慢慢攒钱' : brand.name + '照常经营，盯着周边动静');
}
/* 公司层日推进：日常开销记账、员工增减、势头涨落、枯竭计时、倒闭结算、每周拿主意。
 * 观察期内只记账不出手（与既有动作同一开放节奏），开局数字与客流不受影响。 */
function _rivalCompanyDayStep(st, day) {
  _rivalCoEnsure(st);
  _rivalWashoutDayStep(st, day); // v2.42 洗牌期起止
  st.brands.forEach(function (b) { if (!_rivalCoExited(b)) _rivalPlanAdvance(st, b, day); }); // v2.42 规划按年推进
  st.brands.forEach(function (b) {
    var c = _rivalCoEnsureBrand(b, day);
    if (_rivalCoExited(b)) { c.staff = 0; return; }
    var stores = Math.max(0, b.storesGZ || 0);
    if (stores > 0) {
      var fullStaff = stores * _rivalCoStaffPerStore(b);
      var staffFactor = _rivalClamp(fullStaff ? c.staff / fullStaff : 1, 0.85, 1.05);
      var ops = Math.round(RIVAL_CO_OPS_PER_STORE_DAY * stores * staffFactor);
      b.cash -= ops;
      st.settleLog.push({ day: day, brandId: b.id, kind: 'ops-cost', amount: -ops, text: b.name + '各店房租水电与人工' });
      if (rivalWashoutActive(day)) { // v2.42 洗牌期各家按店数多花一笔，弱者先撑不住
        var wAmt = Math.round(((RIVAL_WASHOUT_KINDS[st.industry.washout.kind] || {}).perStoreDay || 0) * stores);
        if (wAmt > 0) { b.cash -= wAmt; st.settleLog.push({ day: day, brandId: b.id, kind: 'washout-cost', amount: -wAmt, text: b.name + '赶上' + (RIVAL_WASHOUT_KINDS[st.industry.washout.kind] || {}).name + '，各店多花的钱' }); }
      }
      var settleToday = 0;
      st.settleLog.forEach(function (e) { if (e.day === day && e.brandId === b.id && e.kind === 'settle') settleToday += e.amount; });
      var net = settleToday - ops;
      var promoActive = st.stores.some(function (s) { return s.brandId === b.id && s.state === '营业中' && s.promoUntil && day <= s.promoUntil; });
      var reserve = _rivalCoReserveMonths(b);
      /* 势头向钱袋子决定的位置慢慢靠：宽裕的越打越顺，枯竭的越打越蔫，不一日冲顶 */
      var target = _rivalClamp(35 + reserve * 8 + (net > 500 ? 4 : net < -500 ? -6 : 0), 15, 92);
      var delta = (target - c.momentum) * 0.02;
      if (promoActive) delta += 0.1;
      if (reserve < RIVAL_CO_DISTRESS_RESERVE || (b.cash || 0) < RIVAL_CO_DISTRESS_CASH) { c.distressDays++; delta -= 0.5; }
      else if (reserve >= 3) c.distressDays = 0;
      c.momentum = Math.round(_rivalClamp(c.momentum + delta, 5, 95) * 100) / 100;
      var capRatio = (typeof c.staffCapRatio === 'number') ? c.staffCapRatio : 1;
      var target = Math.round(fullStaff * capRatio);
      if (c.staff !== target) {
        var step = Math.max(1, Math.ceil(Math.abs(target - c.staff) * 0.15));
        c.staff += (target > c.staff ? step : -step);
        if ((target > c.staff && c.staff > target) || (target < c.staff && c.staff < target)) c.staff = target;
      }
      if (stores > c.peakStores) c.peakStores = stores;
      if (day % 7 === _rivalHash(b.id) % 7 && !c.hist.some(function (h) { return h.day === day; })) {
        c.hist.push({ day: day, stores: stores, cash: Math.round(b.cash || 0), momentum: Math.round(c.momentum) });
        if (c.hist.length > 30) c.hist.splice(0, c.hist.length - 30);
      }
    }
  });
  /* 倒闭结算：只剩一家店还枯竭满月，或店已关光，直接退出 */
  st.brands.slice().forEach(function (b) {
    if (_rivalCoExited(b)) return;
    var c = _rivalCoEnsureBrand(b, day);
    if ((b.storesGZ || 0) <= 0) _rivalCoExitBrand(st, b, day, b.name + '在广州已经没有店了，这个牌子退出了广州市场');
    else if ((b.storesGZ || 0) <= 1 && ((b.cash || 0) < 0 || c.distressDays >= RIVAL_CO_BANKRUPT_DISTRESS_DAYS)) {
      _rivalCoExitBrand(st, b, day, b.name + '欠着房租和工资实在撑不下去了，最后一间店关门，这个牌子退出了广州市场');
    }
  });
  /* 每周拿一次主意（各家错开日子，观察期满才开始出手） */
  if (day >= (st.unlock ? st.unlock.promo : day)) {
    st.brands.slice().forEach(function (b) {
      if (_rivalCoExited(b)) return;
      var c = _rivalCoEnsureBrand(b, day);
      if (day % 7 === _rivalHash(b.id) % 7 && day - c.lastDecideDay >= RIVAL_CO_DECIDE_GAP_DAYS) rivalCompanyDecide(b.id);
    });
  }
}
/* 界面：竞品情报里的「同行近况」——只写游戏世界里的事（哪家什么打法、几家店、
 * 多少人、钱紧不紧、势头如何、最近干了什么），深蓝金沿用现有卡片形状。 */
function rivalCompanyHTML() {
  var d = rivalCompanyData();
  var rows = d.brands.map(function (b) {
    if (b.exited) {
      return '<div class="kvR"><span>🆚 ' + b.name + ' · ' + b.fundLabel + '</span><b>' + b.lastMove + '</b></div>';
    }
    var delta = b.storeDelta > 0 ? '（比开局多 ' + b.storeDelta + ' 家）' : b.storeDelta < 0 ? '（比开局少 ' + (-b.storeDelta) + ' 家）' : '（与开局持平）';
    var fund = '钱袋子' + b.fundLabel + '，够撑约 ' + b.reserveMonths + ' 个月';
    return '<div class="kvR"><span><span style="color:#FFD479;font-weight:900">' + b.name + '</span> · ' + b.strategy +
      ' · 广州 ' + b.storesGZ + ' 家店' + delta + ' · 员工约 ' + b.staff + ' 人<br>' + fund + ' · ' + b.momentumLabel +
      (b.closed ? ' · 已关 ' + b.closed + ' 家' : '') + (b.acquired ? ' · 买下同行 ' + b.acquired + ' 家店' : '') +
      '</span><b>' + b.lastMove + '</b></div>';
  }).join('');
  return '<div class="miniCard glass" style="margin-top:12px"><h4>同行近况</h4>' + rows + '</div>';
}

/* ================= 对手续深（v2.40）：新品与品牌动作上图上榜 / 空铺接手 =================
 * 新品与品牌动作都落在对手旗舰店上（地图标记带坐标与招牌色），竞品情报有
 * 「城里正热」榜，客流走 rivalPressureParts 真受影响；花费全从对手账上扣、
 * 进 settleLog。关店 / 倒闭的空铺挂牌出售：我们或其余对手低价接手，转让费
 * 给还在经营的原东家（已退出的归房东，不进任何一家对手账）；空铺挂着时
 * 拖累街区人气，接手后恢复。状态挂 st.brandMoves / st.vacancies 进存档。 */
function _rivalFlagshipStore(st, brandId) {
  var best = null;
  (st.stores || []).forEach(function (rs) {
    if (rs.brandId !== brandId || rs.state !== '营业中') return;
    if (!best || (rs.seats || 0) > (best.seats || 0)) best = rs;
  });
  return best;
}
/* 对手上一道新菜的唯一入口：上市费真扣（研发轮次已含费时 opts.paid 不重复扣），
 * 条目带旗舰店与坐标供地图标记，热度供热榜排序；钱不够或冷却中不上。 */
function _rivalLaunchDish(st, brand, day, opts) {
  opts = opts || {};
  if (!brand || _rivalCoExited(brand)) return null;
  if (day - (brand.lastDishDay == null ? -999 : brand.lastDishDay) < RIVAL_DISH_COOLDOWN) return null;
  var pool = RIVAL_DISH_NAME_POOL[brand.id] || [];
  if (!pool.length) return null;
  var cost = opts.paid ? 0 : RIVAL_DISH_LAUNCH_COST;
  if ((brand.cash || 0) < cost) return null;
  var dishName = opts.dishName || pool[Math.floor(rivalRand(day, brand.id, 'dish-name' + st.seq) * pool.length)];
  st.seq++;
  var heat = RIVAL_DISH_HEAT_MIN + Math.floor(rivalRand(day, brand.id, 'dish-heat' + st.seq) * (RIVAL_DISH_HEAT_MAX - RIVAL_DISH_HEAT_MIN + 1));
  var flag = _rivalFlagshipStore(st, brand.id);
  var entry = {
    id: 'dish' + st.seq, brandId: brand.id, dishName: dishName, cat: brand.kind,
    startDay: day, endDay: day + RIVAL_DISH_DAYS - 1, heat: heat, cost: cost,
    storeId: flag ? flag.id : null, storeName: flag ? flag.name : '', zone: flag ? flag.zone : '',
    lat: flag ? flag.lat : null, lng: flag ? flag.lng : null,
  };
  if (!Array.isArray(st.dishActive)) st.dishActive = [];
  st.dishActive.push(entry);
  brand.lastDishDay = day;
  if (cost > 0) {
    brand.cash -= cost;
    st.settleLog.push({ day: day, brandId: brand.id, kind: 'dish-launch-cost', amount: -cost, text: brand.name + '新菜「' + dishName + '」试菜与上市花费' });
  }
  try {
    if (typeof dishState === 'function') {
      var dst = dishState();
      dst.rivalHits.push({ id: 'hit' + day + '_' + entry.id, dishId: null, dishName: dishName, rivalName: brand.name, rivalId: brand.id, cat: brand.kind, sinceDay: day, heat: heat, copiedByUs: false });
    }
  } catch (e) {}
  _rivalCoMove(st, brand, 'dish-launch', brand.name + '上了新菜「' + dishName + '」' + (flag ? '，' + flag.name + '门口排起了尝鲜的队' : '，不少老客跑去尝鲜'), day);
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  return entry;
}
/* 对手办一场品牌动作：按打法选名目、真扣钱，落在旗舰店上图，10 天压同品类客流。
 * opts {name, cost} 供测试直达；冷却与资金是硬闸门，force 也不跳。 */
function rivalBrandMoveStart(brandId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay(), brand = rivalBrand(brandId);
  if (!brand || _rivalCoExited(brand) || brand.stance === '守势') return null;
  if (day - (brand.lastBrandMoveDay == null ? -999 : brand.lastBrandMoveDay) < RIVAL_BRAND_MOVE_COOLDOWN) return null;
  if ((st.brandMoves || []).some(function (m) { return m.brandId === brandId && day <= m.endDay; })) return null;
  var c = _rivalCoEnsureBrand(brand, day);
  var pool = RIVAL_BRAND_MOVE_POOL[c.strategy] || RIVAL_BRAND_MOVE_POOL['保守型'];
  var pick = pool[Math.floor(rivalRand(day, brandId, 'brandmove-name' + st.seq) * pool.length)];
  var name = opts.name || pick.name;
  var cost = (typeof opts.cost === 'number') ? Math.round(opts.cost) : pick.cost;
  if ((brand.cash || 0) < cost) return null;
  st.seq++;
  var flag = _rivalFlagshipStore(st, brandId);
  var move = {
    id: 'move' + st.seq, brandId: brandId, name: name, cost: cost,
    startDay: day, endDay: day + RIVAL_BRAND_MOVE_DAYS - 1,
    storeId: flag ? flag.id : null, storeName: flag ? flag.name : '', zone: flag ? flag.zone : '',
    lat: flag ? flag.lat : null, lng: flag ? flag.lng : null,
  };
  if (!Array.isArray(st.brandMoves)) st.brandMoves = [];
  st.brandMoves.push(move);
  brand.lastBrandMoveDay = day;
  brand.cash -= cost;
  st.settleLog.push({ day: day, brandId: brand.id, kind: 'brand-move', amount: -cost, text: brand.name + '办「' + name + '」的花费' });
  c.momentum = _rivalClamp(c.momentum + 3, 5, 95);
  _rivalCoMove(st, brand, 'brand-move', brand.name + '办起了「' + name + '」' + (flag ? '，就在' + flag.name + '门口' : '') + '，花了 ¥' + cost.toLocaleString() + '，这几天附近客人明显被吸引过去', day);
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  return move;
}
/* 城里正热榜：新菜 / 品牌动作 / 进行中活动按热度排，竞品情报与城市总览共用。
 * 热度只由真实条目算（新菜热度、动作花费、活动剩余天数），没有就不上榜。 */
function rivalHotListData(day) {
  var st = rivalState();
  if (typeof day !== 'number') day = _rivalNowDay();
  var out = [];
  (st.dishActive || []).forEach(function (d) {
    if (!d || day < d.startDay || day > d.endDay) return;
    var b = rivalBrand(d.brandId);
    if (!b || _rivalCoExited(b)) return;
    out.push({ kind: 'dish', brandId: d.brandId, brandName: b.name, color: b.color, title: '新菜「' + d.dishName + '」', zone: d.zone || '', storeId: d.storeId || null, lat: d.lat, lng: d.lng, daysLeft: Math.max(0, d.endDay - day), heat: (d.heat || 6) * 10 + Math.max(0, d.endDay - day) });
  });
  (st.brandMoves || []).forEach(function (m) {
    if (!m || day < m.startDay || day > m.endDay) return;
    var b = rivalBrand(m.brandId);
    if (!b || _rivalCoExited(b)) return;
    out.push({ kind: 'brand-move', brandId: m.brandId, brandName: b.name, color: b.color, title: '「' + m.name + '」', zone: m.zone || '', storeId: m.storeId || null, lat: m.lat, lng: m.lng, daysLeft: Math.max(0, m.endDay - day), heat: Math.round((m.cost || 0) / 1000) + Math.max(0, m.endDay - day) });
  });
  (st.stores || []).forEach(function (rs) {
    if (rs.state !== '营业中' || !rs.promoUntil || day < (rs.promoStartDay || 0) || day > rs.promoUntil) return;
    var b = rivalBrand(rs.brandId);
    if (!b || _rivalCoExited(b)) return;
    out.push({ kind: 'promo', brandId: rs.brandId, brandName: b.name, color: b.color, title: '「' + (rs.promoKind || '限时活动') + '」', zone: rs.zone || '', storeId: rs.id, lat: rs.lat, lng: rs.lng, daysLeft: Math.max(0, rs.promoUntil - day), heat: 45 + Math.max(0, rs.promoUntil - day) * 2 });
  });
  out.sort(function (x, y) { return y.heat - x.heat || x.daysLeft - y.daysLeft; });
  return out.slice(0, RIVAL_HOT_LIST_MAX).map(function (x, i) { x.rank = i + 1; return x; });
}
function rivalHotListHTML() {
  var list = rivalHotListData();
  if (!list.length) return '';
  var rows = list.map(function (x) {
    return '<div class="kvR"><span><span style="color:#FFD479;font-weight:900">第 ' + x.rank + ' 名</span> · ' + x.brandName + ' ' + x.title +
      (x.zone ? ' · ' + x.zone : '') + '</span><b>还剩 ' + x.daysLeft + ' 天</b></div>';
  }).join('');
  return '<div class="miniCard glass" style="margin-top:12px"><h4>城里正热</h4>' + rows + '</div>';
}
/* 地图标记数据：对手门店（营业 / 筹备 / 空铺挂牌）+ 新菜与品牌动作落点，
 * 供地图层直接画点与牌子；已关且没挂牌的店不画，免得图上堆灰点。 */
function rivalMapMarkers(day) {
  var st = rivalState();
  if (typeof day !== 'number') day = _rivalNowDay();
  var out = [];
  var vacantStoreIds = {};
  (st.vacancies || []).forEach(function (v) { if (v && v.state === '挂牌中') vacantStoreIds[v.storeId] = v; });
  (st.stores || []).forEach(function (rs) {
    var b = rivalBrand(rs.brandId);
    if (rs.state === '已关店' && !vacantStoreIds[rs.id]) return;
    var v = vacantStoreIds[rs.id];
    out.push({
      kind: v ? 'vacancy' : 'rival-store', id: rs.id, brandId: rs.brandId,
      brandName: b ? b.name : '', color: v ? '#9AA3B2' : (b ? b.color : '#999999'),
      name: rs.name, zone: rs.zone || '', lat: rs.lat, lng: rs.lng, state: rs.state,
      badge: v ? '空铺挂牌 ¥' + rivalVacancyPrice(v, day).toLocaleString()
        : rs.state === '筹备中' ? '筹备中，还有 ' + Math.max(0, (rs.openDay || day) - day) + ' 天开业'
        : (rs.promoUntil && day <= rs.promoUntil ? '「' + (rs.promoKind || '限时活动') + '」进行中' : ''),
      vacancyId: v ? v.id : null,
    });
  });
  rivalHotListData(day).forEach(function (x) {
    if (x.kind === 'promo') return; // 活动已挂在门店标记的牌子上，不重复画点
    out.push({
      kind: x.kind, id: x.kind + '-' + x.brandId + '-' + x.rank, brandId: x.brandId,
      brandName: x.brandName, color: x.color, name: x.brandName + ' ' + x.title,
      zone: x.zone, lat: x.lat, lng: x.lng, state: '进行中',
      badge: '还剩 ' + x.daysLeft + ' 天，城里正热第 ' + x.rank + ' 名', vacancyId: null,
    });
  });
  return out;
}
/* —— 空铺挂牌与接手 —— */
function _rivalVacancyList(st, brand, rs, day) {
  if (!Array.isArray(st.vacancies)) st.vacancies = [];
  var dup = null;
  st.vacancies.forEach(function (v) { if (v && v.storeId === rs.id && v.state === '挂牌中') dup = v; });
  if (dup) return dup;
  st.seq++;
  var ask = Math.round(((rs.seats || 60) * RIVAL_VACANCY_PER_SEAT + ((typeof rs.distKm === 'number' && rs.distKm <= 1) ? RIVAL_VACANCY_NEAR_BONUS : 0)) / 1000) * 1000;
  var v = {
    id: 'vac' + st.seq, storeId: rs.id, fromBrandId: brand.id, fromBrandName: brand.name,
    name: rs.name, zone: rs.zone || '', kind: rs.kind || brand.kind, seats: rs.seats || 60,
    lat: rs.lat, lng: rs.lng, anchorStoreId: rs.anchorStoreId, distKm: rs.distKm,
    listedDay: day, expireDay: day + RIVAL_VACANCY_DAYS - 1, askPrice: ask,
    state: '挂牌中', takenBy: null, takenDay: 0, dealPrice: 0,
  };
  st.vacancies.push(v);
  return v;
}
function rivalVacancyPrice(v, day) {
  if (!v) return 0;
  if (typeof day !== 'number') day = _rivalNowDay();
  var age = Math.max(0, day - (v.listedDay || day));
  var ratio = Math.max(RIVAL_VACANCY_PRICE_FLOOR, 1 - age * RIVAL_VACANCY_DECAY_PER_DAY);
  if (rivalWashoutActive(day)) ratio *= RIVAL_WASHOUT_VACANCY_KEEP; // v2.42 洗牌期空铺更便宜，收购机会变多
  return Math.round(v.askPrice * ratio / 100) * 100;
}
function rivalVacancyById(id) {
  var st = rivalState(), found = null;
  (st.vacancies || []).forEach(function (v) { if (v && v.id === id) found = v; });
  return found;
}
function rivalVacanciesData(day) {
  var st = rivalState();
  if (typeof day !== 'number') day = _rivalNowDay();
  return (st.vacancies || []).filter(function (v) { return v && v.state === '挂牌中'; }).map(function (v) {
    return {
      id: v.id, storeId: v.storeId, fromBrandId: v.fromBrandId, fromBrandName: v.fromBrandName,
      name: v.name, zone: v.zone, kind: v.kind, seats: v.seats, lat: v.lat, lng: v.lng,
      listedDay: v.listedDay, expireDay: v.expireDay, daysLeft: Math.max(0, v.expireDay - day),
      askPrice: v.askPrice, price: rivalVacancyPrice(v, day),
      prosperity: rivalStreetProsperity(v.zone, day),
    };
  });
}
/* 街区繁荣：自家与同行在营门店撑场面、挂牌空铺拉低；与动态城市同一口径
 * （DynCity 在场时直接用它，缺席时按同式估算），接手后空铺消失、分数回升。 */
function rivalStreetProsperity(zone, day) {
  var st = rivalState();
  if (typeof day !== 'number') day = _rivalNowDay();
  var core = String(zone || '').replace(/商圈$/, '');
  function inZone(z) { return core && z && String(z).indexOf(core) >= 0; }
  var own = _rivalPlayerStores().filter(function (s) { return s.city === '广州' && inZone(s.zone); }).length;
  var rivals = (st.stores || []).filter(function (rs) { return rs.state === '营业中' && inZone(rs.zone); }).length;
  var vacant = (st.vacancies || []).filter(function (v) { return v && v.state === '挂牌中' && inZone(v.zone); }).length;
  var total = own + rivals + vacant;
  var vacantRatio = total > 0 ? vacant / total : 0;
  var score, sign, vacantShown;
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.streetProsperity === 'function') {
      var r = DynCity.streetProsperity({ own: own, rivals: rivals, flow: 1, vacant: vacantRatio });
      score = r.score; sign = r.sign; vacantShown = r.vacantShown;
    }
  } catch (e) {}
  if (typeof score !== 'number') {
    score = _rivalClamp(Math.round(18 + own * 4.5 + rivals * 1.6 - vacantRatio * 46), 0, 100);
    sign = _rivalClamp(0.25 + score / 100 * 0.75, 0, 1);
    vacantShown = Math.round(vacantRatio * 14);
  }
  return { zone: zone || '', own: own, rivals: rivals, vacant: vacant, vacantRatio: Math.round(vacantRatio * 1000) / 1000, score: score, sign: sign, vacantShown: vacantShown };
}
function _rivalVacancySettleSeller(st, v, price, day) {
  var seller = rivalBrand(v.fromBrandId);
  if (seller && !_rivalCoExited(seller)) {
    seller.cash += price;
    st.settleLog.push({ day: day, brandId: seller.id, kind: 'vacancy-sold', amount: price, text: seller.name + '空铺转让费到账（' + v.name + '）' });
    return seller.name;
  }
  return '房东'; // 原东家已退出，转让费归房东，不进任何一家对手的账
}
/* 我们接手空铺：真金白银付转让费，铺位当场变成行无疆的店（店数、广州店数真增），
 * 空铺拖累与街区冷清立刻消失。现金不够不接手、不欠账。 */
function rivalTakeVacancy(vacancyId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay(), v = rivalVacancyById(vacancyId);
  if (!v || v.state !== '挂牌中') return { ok: false, reason: '这间空铺已经不在挂牌了' };
  if (day > v.expireDay) return { ok: false, reason: '这间空铺挂牌已经到期撤牌了' };
  var price = rivalVacancyPrice(v, day);
  var cashErr = _rivalCounterCashCheck(price);
  if (cashErr) return { ok: false, reason: cashErr, cost: price };
  if (!_rivalPlayerSpend(price, '接手' + v.name + '空铺的转让费')) return { ok: false, reason: _rivalCounterCashCheck(price) || '现金不够', cost: price };
  var zoneCore = String(v.zone || '广州').replace(/商圈$/, '');
  var name = '行无疆·' + zoneCore + '接手店';
  var names = {};
  _rivalPlayerStores().forEach(function (s) { names[s.name] = 1; });
  if (names[name]) name = '行无疆·' + zoneCore + '接手店' + (st.seq + 1);
  var maxId = 0;
  _rivalPlayerStores().forEach(function (s) { if (typeof s.id === 'number' && s.id > maxId) maxId = s.id; });
  var store = {
    id: maxId + 1, name: name, city: '广州', zone: v.zone || zoneCore, kind: v.kind,
    lat: v.lat, lng: v.lng, seats: v.seats, staff: Math.max(6, Math.round(v.seats / 6)),
    area: Math.round(v.seats * 1.8), health: 72, rating: 4.2,
    revenue: Math.round(v.seats * 90), openDay: day, fromVacancyId: v.id,
  };
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.add === 'function') GAME.mut.stores.add(store);
    else {
      GAME.state.stores.list.push(store);
      GAME.state.stores.total = (GAME.state.stores.total || 0) + 1;
      GAME.state.stores.gz = (GAME.state.stores.gz || 0) + 1;
    }
  } catch (e) {
    _rivalPlayerEarn(price, '接手空铺没办成，转让费退回');
    return { ok: false, reason: '接手手续没办成，转让费已经退回', cost: price };
  }
  var payee = _rivalVacancySettleSeller(st, v, price, day);
  v.state = '已被接手'; v.takenBy = '我们'; v.takenDay = day; v.dealPrice = price;
  var text = '我们花 ¥' + price.toLocaleString() + ' 接下了' + v.name + '的空铺（转让费给了' + payee + '），换上行无疆的招牌重新开张，' + zoneCore + '街面上又热闹起来';
  rivalLog(st, v.fromBrandId, 'vacancy-taken-us', text, day);
  rivalEvent(text, '竞品动态 · 空铺接手');
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '竞品情报', text, '经营'); } catch (e) {}
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  return { ok: true, vacancyId: v.id, price: price, store: store, text: text };
}
/* 其余对手接手空铺：买家真付钱、店换招牌重新营业、员工与店数真增，
 * 压我们客流的换成了买家。原东家不能把自己的空铺再买回去。 */
function rivalTakeVacancyByRival(brandId, vacancyId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay(), v = rivalVacancyById(vacancyId), buyer = rivalBrand(brandId);
  if (!v || v.state !== '挂牌中') return { ok: false, reason: '这间空铺已经不在挂牌了' };
  if (!buyer || _rivalCoExited(buyer)) return { ok: false, reason: '这家已经不在广州经营了' };
  if (brandId === v.fromBrandId) return { ok: false, reason: buyer.name + '不能把自己关掉的店再买回去' };
  var price = rivalVacancyPrice(v, day);
  if ((buyer.cash || 0) < price) return { ok: false, reason: buyer.name + '手里的钱不够接下这间空铺', price: price };
  var bc = _rivalCoEnsureBrand(buyer, day);
  buyer.cash -= price;
  st.settleLog.push({ day: day, brandId: buyer.id, kind: 'vacancy-take', amount: -price, text: buyer.name + '接手' + v.name + '空铺的转让费' });
  var payee = _rivalVacancySettleSeller(st, v, price, day);
  var rs = rivalStoreById(v.storeId);
  if (rs) {
    rs.brandId = brandId;
    rs.kind = buyer.kind || rs.kind;
    rs.name = buyer.name + '·' + String(rs.zone || '广州').replace(/商圈$/, '') + '店';
    rs.state = '营业中'; rs.openDay = day; rs.closeDay = 0;
    rs.promoUntil = 0; rs.promoStartDay = 0; rs.promoKind = ''; rs.promoBurn = 0;
    rs.acquiredFrom = v.fromBrandId; rs.acquiredDay = day;
  }
  buyer.storesGZ = (buyer.storesGZ || 0) + 1;
  bc.staff += _rivalCoStaffPerStore(buyer);
  bc.acquired++;
  bc.momentum = _rivalClamp(bc.momentum + 4, 5, 95);
  v.state = '已被接手'; v.takenBy = brandId; v.takenDay = day; v.dealPrice = price;
  var text = buyer.name + '花 ¥' + price.toLocaleString() + ' 接下了' + v.name + '的空铺（转让费给了' + payee + '），换上自家招牌重新开张';
  _rivalCoMove(st, buyer, 'vacancy-taken-rival', text, day);
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  return { ok: true, brandId: brandId, vacancyId: v.id, price: price, storeId: v.storeId, text: text };
}
/* 空铺日推进：过期撤牌；挂满头几天（先紧着我们）后，钱宽裕的其余对手
 * 按确定性运气低价接手。没有空铺时什么都不做。 */
function _rivalVacancyDayStep(st, day) {
  if (!Array.isArray(st.vacancies) || !st.vacancies.length) return;
  st.vacancies.slice().forEach(function (v) {
    if (!v || v.state !== '挂牌中') return;
    if (day > v.expireDay) {
      v.state = '已撤牌';
      rivalLog(st, v.fromBrandId, 'vacancy-expired', v.name + '的空铺挂了 ' + RIVAL_VACANCY_DAYS + ' 天没人接手，房东先撤牌了', day);
      return;
    }
    if (day - v.listedDay < RIVAL_VACANCY_PLAYER_FIRST_DAYS) return;
    var price = rivalVacancyPrice(v, day);
    for (var i = 0; i < st.brands.length; i++) {
      var b = st.brands[i];
      if (b.id === v.fromBrandId || _rivalCoExited(b) || b.stance === '守势') continue;
      if ((b.cash || 0) < price || _rivalCoReserveMonths(b) < RIVAL_VACANCY_RIVAL_RESERVE) continue;
      if (rivalRand(day, b.id, 'vacancy-take' + v.id) < _rivalPaceChance(RIVAL_VACANCY_RIVAL_CHANCE)) {
        rivalTakeVacancyByRival(b.id, v.id);
        break;
      }
    }
  });
}
function rivalVacancyHTML() {
  var list = rivalVacanciesData();
  if (!list.length) return '';
  var rows = list.map(function (v) {
    var btn = '<button class="actBtn" style="font-weight:900" onclick="rivalVacancyClick(\'' + v.id + '\')">接手这间铺 · ¥' + v.price.toLocaleString() + '</button>';
    return '<div class="kvR"><span>🏚️ ' + v.name + '关门了，空铺挂牌中：' + v.seats + ' 个座位、' + (v.zone || '广州') +
      '，挂牌 ¥' + v.askPrice.toLocaleString() + '，现在 ¥' + v.price.toLocaleString() + ' 就能接（挂得越久越便宜），还剩 ' + v.daysLeft + ' 天；' +
      '这条街眼下繁荣度 ' + v.prosperity.score + ' 分，空铺挂着拉低了人气</span><b>' + btn + '</b></div>';
  }).join('');
  return '<div class="miniCard glass" style="margin-top:12px"><h4>空铺挂牌</h4>' + rows + '</div>';
}
function rivalVacancyClick(vacancyId) {
  function say(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
  var v = rivalVacancyById(vacancyId);
  if (v && v.state === '挂牌中') {
    var price = rivalVacancyPrice(v);
    var sure = true;
    try {
      var confirmText = '接下' + v.name + '的空铺？\n转让费 ¥' + price.toLocaleString() + '，现在就从现金里扣。铺位当场变成行无疆的店重新开张。';
      if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') sure = !!window.confirm(confirmText);
      else if (typeof confirm === 'function') sure = !!confirm(confirmText);
    } catch (e) { sure = true; }
    if (!sure) return { ok: false, reason: '先不接这间铺' };
  }
  var r = rivalTakeVacancy(vacancyId);
  say(r.ok ? r.text : (r.reason || '没办成'));
  if (r.ok) { try { if (typeof renderSection === 'function') renderSection('market', '竞品情报'); } catch (e) {} }
  return r;
}

/* ================= 融资（v2.11，瞬时事件） =================
 * 触发、金额、效果均为 v2.11 定值（竞争稿 §3 无此口径）。不建对手负债表、
 * 不进 GAME_LOAN、不碰玩家公司任何账；对手财报营收代理不读 cash，融资不污染财报与价值锚。 */
function _rivalFinanceStep(st, day) {
  if (day < st.unlock.finance) return;
  for (var i = 0; i < st.brands.length; i++) {
    var b = st.brands[i];
    if (b.stance !== '进攻') continue;
    if (day - (b.lastFinanceDay == null ? -999 : b.lastFinanceDay) < RIVAL_FIN_BRAND_COOLDOWN) continue;
    if (day - (st.lastFinanceDay == null ? -999 : st.lastFinanceDay) < RIVAL_FIN_GLOBAL_COOLDOWN) continue;
    if ((b.cash || 0) >= RIVAL_FIN_CASH_MAX) continue;
    if (rivalRand(day, b.id, 'fin') >= _rivalPaceChance(RIVAL_FIN_CHANCE)) continue;
    var amount = RIVAL_FIN_MIN + Math.floor(rivalRand(day, b.id, 'fin-amt' + st.seq) * (RIVAL_FIN_MAX - RIVAL_FIN_MIN + 1));
    var channel = rivalRand(day, b.id, 'fin-kind' + st.seq) < 0.5 ? '增发新股' : '发公司债';
    b.cash += amount;
    b.nextActDay = Math.min((typeof b.nextActDay === 'number' ? b.nextActDay : day + RIVAL_FIN_ACCEL_DAYS), day + RIVAL_FIN_ACCEL_DAYS);
    b.lastFinanceDay = day;
    st.lastFinanceDay = day;
    st.settleLog.push({ day: day, brandId: b.id, kind: 'finance', amount: amount, text: b.name + '融资入账' });
    var text = b.name + '刚融到一笔 ¥' + amount.toLocaleString() + '（' + channel + '），手头一下宽裕了，接下来动作会多起来';
    rivalLog(st, b.id, 'finance', text, day);
    rivalEvent(text, '竞品动态 · 融资');
    return; // 全场 30 天冷却：一次只融一家
  }
}

/* ================= 对手自主上新菜（菜品稿 §6 咬合方向，v2.11） =================
 * 只做需求侧压力（rivalPressureParts 的 kind:'dish' 来源）+ rivalHits + log；
 * 不碰口碑域；仿品（dish-imitate）的压力由菜品侧衰退算一次，竞争侧不再另加（桥接见 dishes.js）。 */
function _rivalDishStep(st, day) {
  if (day < st.unlock.dish) return;
  st.brands.forEach(function (b) {
    if (b.stance !== '进攻' || _rivalCoExited(b)) return;
    if (day - (b.lastDishDay == null ? -999 : b.lastDishDay) < RIVAL_DISH_COOLDOWN) return;
    if (rivalRand(day, b.id, 'dish') >= _rivalPaceChance(RIVAL_DISH_CHANCE)) return;
    _rivalLaunchDish(st, b, day, {}); // v2.40 上市费真扣、旗舰店上图、热榜可见
  });
}

/* ================= 对手日推进（稿 §6.3）：GAME.on('time') 按 day 去重 ================= */
function rivalDayTick(day) {
  var st = rivalState();
  if (typeof day !== 'number') day = _rivalNowDay();
  if (day > 36500) day = 36500; /* v3.29 B 组：无限/天文日与存档同界，不落毒 _day */
  if (day <= st._day) return st; // 幂等：同一天重复调不重跑
  /* 快进补跑：GAME 的 time 事件跨多日只发一次（advanceDays / advanceMinutes
   * 整段跳完才 emit），若只处理目标日会丢掉中间每天的日结 / 促销烧钱 / 筹备推进，
   * 与逐日推进结果不一致（稿 §3 总则 / §6.1）。故按 st._day 逐日补跑，
   * 补跑期间 _rivalTickDay 顶替全局日，保证闸门 / 随机 / 日志都按正在处理的那一天走。 */
  if (!(st._day >= 0)) st._day = day - 1; // _day 缺失的异常档：只处理当日，不回放全部历史
  /* v3.29 B 组：补跑窗封顶 370 天（与资本域同口径），毒档把
   * _day 写到一万天前不再逐日磨一万天；窗外直接对齐到窗边。 */
  if (day - st._day > 370) st._day = day - 370;
  while (st._day < day) {
    var d = st._day + 1;
    _rivalTickDay = d;
    try { _rivalDayTickOne(st, d); } finally { _rivalTickDay = null; }
  }
  return st;
}
function _rivalDayTickOne(st, day) {
  st._day = day;
  var i, rs, brand;
  /* 0) 守势判定：钱不够自动转守势，回血后恢复（稿 §7） */
  st.brands.forEach(function (b) {
    if (_rivalCoExited(b)) return; // v2.39 已并入 / 已退出不再翻姿态
    var stance = (b.cash < RIVAL_DEFENSIVE_CASH) ? '守势' : '进攻';
    if (stance !== b.stance) {
      b.stance = stance;
      rivalLog(st, b.id, 'stance', b.name + (stance === '守势' ? '最近手头紧，动作收了不少' : '手头缓过来了，又开始有动作'), day);
    }
  });
  /* 1) 筹备推进 → 开业 */
  for (i = 0; i < st.stores.length; i++) {
    rs = st.stores[i];
    if (rs.state === '筹备中' && day >= (rs.openDay || day)) {
      rs.state = '营业中';
      brand = rivalBrand(rs.brandId);
      if (brand) { brand.storesGZ = (brand.storesGZ || 0) + 1; _rivalCoEnsureBrand(brand, day).opened++; } // v2.39 开业计数
      rivalLog(st, rs.brandId, 'open', rs.name + '开业了', day);
      rivalEvent(rs.name + '今天开业，附近街坊多了一个吃饭的选择', '竞品动态 · ' + (rs.zone || '广州'));
    }
  }
  /* 1.5) 到期结算（v2.11）：挖角决策期满 → 抢点倒计时满 → 过期新菜清理（到期不是新闻，不写 log） */
  (st.poach || []).forEach(function (p) { if (p && p.state === '进行中' && day >= p.deadlineDay) rivalPoachResolve(p.id); });
  Object.keys(st.siteWatch || {}).forEach(function (k) { var w = st.siteWatch[k]; if (w && w.state === '盯梢中' && day >= w.deadlineDay) rivalTakeSite(+k); });
  if (Array.isArray(st.dishActive)) st.dishActive = st.dishActive.filter(function (d) { return d && day <= d.endDay; });
  if (Array.isArray(st.brandMoves)) st.brandMoves = st.brandMoves.filter(function (m) { return m && day <= m.endDay; }); // v2.40
  /* v2.21 反制到期清理（生效期判定本身按天数走，快进不丢；这里只清条目，冷却记录保留） */
  var _ctr = _rivalCounterEnsure(st);
  ['lock', 'dish'].forEach(function (k) {
    Object.keys(_ctr[k]).forEach(function (bid) { if (_ctr[k][bid] && day > _ctr[k][bid].endDay) delete _ctr[k][bid]; });
  });
  /* 2) 促销烧钱与到期（钱烧完提前结束，稿 §3.2） */
  for (i = 0; i < st.stores.length; i++) {
    rs = st.stores[i];
    if (rs.state === '营业中' && rs.promoUntil && day >= (rs.promoStartDay || 0) && day <= rs.promoUntil) {
      brand = rivalBrand(rs.brandId);
      var burn = rs.promoBurn || Math.round((RIVAL_PROMO_BURN_MIN + RIVAL_PROMO_BURN_MAX) / 2);
      if (brand) {
        brand.cash -= burn;
        st.settleLog.push({ day: day, brandId: brand.id, kind: 'promo-burn', amount: -burn, text: rs.name + '活动烧钱' });
      }
      if (brand && brand.cash < burn) { rivalEndPromo(rs.id, day, true); }
      else if (day >= rs.promoUntil) { rivalEndPromo(rs.id, day, false); }
    }
  }
  /* 3) 对手日结：营业中门店估当日毛利进品牌 cash（对手账自洽，不与玩家账交叉，稿 §6.3③） */
  st.brands.forEach(function (b) {
    if (_rivalCoExited(b)) return; // v2.39 已并入 / 已退出不再日结
    var profit = 0;
    st.stores.forEach(function (s2) {
      if (s2.brandId === b.id && s2.state === '营业中') profit += (s2.seats || 60) * RIVAL_SETTLE_TURNS * (b.priceIdx || 1) * ((b.quality || 70) / 100) * RIVAL_SETTLE_TICKET * RIVAL_SETTLE_MARGIN;
    });
    /* 种子店只是广州样本：按品牌广州总店数折算全盘（单店毛利 × 店数 / 已落地图店数），保持资金量级自洽 */
    var mapped = st.stores.filter(function (s2) { return s2.brandId === b.id && s2.state !== '已关店'; }).length || 1; // v2.39 关掉的店不进日结折算
    profit = Math.round(profit / mapped * Math.max(1, Math.min(b.storesGZ || mapped, mapped + 2)));
    if (profit) { b.cash += profit; st.settleLog.push({ day: day, brandId: b.id, kind: 'settle', amount: profit, text: b.name + '各店今日毛利' }); }
  });
  if (st.settleLog.length > 400) st.settleLog.splice(0, st.settleLog.length - 400);
  /* 4) 发起新动作（三道闸门：触发条件 + nextActDay 频率 + cash 资金；观察期不开新动作，稿 §7） */
  if (day >= st.unlock.promo) {
    /* 促销：味先生主力（稿 §3.2）；其他品牌只在自己新店开业首周跟一次开业促销 */
    var wei = rivalBrand('weixiansheng');
    // v1.6 沉浸感 #14：回信缓和后该品牌促销概率 ×0.8（好感每天回落 1 点，不是永久的）
    var _immPromoChance = RIVAL_PROMO_CHANCE * rivalPlanBias('weixiansheng').promo * (0.6 + _rivalFounderEnsure(wei || rivalBrand('weixiansheng')).priceWar); // v2.42
    try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immRivalPromoChanceFactor === 'function') _immPromoChance = _immPromoChance * immRivalPromoChanceFactor('weixiansheng'); } catch (e) {}
    if (wei && wei.stance !== '守势' && day >= (wei.nextActDay || 0) && rivalRand(day, 'weixiansheng', 'promo') < _rivalPaceChance(_immPromoChance)) rivalStartPromo('weixiansheng');
    st.brands.forEach(function (b) {
      if (b.id === 'weixiansheng' || b.id === 'diandou') return; // 点都德外卖促销二期
      var fresh = st.stores.some(function (s2) { return s2.brandId === b.id && s2.state === '营业中' && day - (s2.openDay || day) <= 7 && !s2._openPromoDone; });
      if (fresh && b.stance !== '守势' && day >= (b.nextActDay || 0)) {
        var done = rivalStartPromo(b.id, { kind: '新店开业限时活动', days: RIVAL_PROMO_MIN_DAYS });
        if (done) st.stores.forEach(function (s2) { if (s2.brandId === b.id && day - (s2.openDay || day) <= 7) s2._openPromoDone = true; });
      }
    });
  }
  if (day >= st.unlock.open && (day - (st.lastOpenDay || -999)) >= RIVAL_OPEN_GAP_DAYS) {
    for (i = 0; i < RIVAL_OPEN_BRAND_ORDER.length; i++) {
      var bid = RIVAL_OPEN_BRAND_ORDER[i], bb = rivalBrand(bid);
      if (!bb || bb.stance === '守势' || day < (bb.nextActDay || 0)) continue;
      /* v2.11：该品牌正盯着一个点位时不另起贴身开店，筹备位留给拿下后立刻开店 */
      var _watching = false;
      Object.keys(st.siteWatch || {}).forEach(function (k) { var w = st.siteWatch[k]; if (w && w.brandId === bid && w.state === '盯梢中') _watching = true; });
      if (_watching) continue;
      if (rivalRand(day, bid, 'open') < _rivalPaceChance(RIVAL_OPEN_CHANCE)) { rivalOpenStore(bid); break; }
    }
  }
  /* 4c) 挖角（v2.11）：各品牌按序尝试，rivalPoachStart 内含全部闸门与概率 */
  if (day >= st.unlock.poach) {
    st.brands.forEach(function (b) { rivalPoachStart(b.id); });
  }
  /* 4d) 抢点（v2.11）：按点位顺序试，盯上一个即停（全场同时 ≤1；watchSite 内含全部闸门与概率） */
  if (day >= st.unlock.site) {
    var _sites = _rivalSites();
    for (var si = 0; si < _sites.length; si++) { if (rivalWatchSite(si)) break; }
  }
  /* 4e) 融资（v2.11，瞬时事件）：_rivalFinanceStep 内含全部闸门与概率 */
  _rivalFinanceStep(st, day);
  /* 4f) 对手自主上新菜（v2.11）：_rivalDishStep 内含全部闸门与概率 */
  _rivalDishStep(st, day);
  /* 4g) 联盟 / 协会 / 峰会（v2.31）：结盟与瓦解、表决与生效、峰会结算、每日成本真扣 */
  _rivalIndustryDayStep(st, day);
  /* 4h) 动态对手公司层（v2.39）：日常开销、员工与势头、关店倒闭、收购与自主决策 */
  _rivalCompanyDayStep(st, day);
  /* 4i) 空铺挂牌（v2.40）：过期撤牌；挂满头几天后其余对手可能低价接手 */
  _rivalVacancyDayStep(st, day);
  /* 5) 重算压力 + 回写展示层（稿 §6.3④⑤） */
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('rivals', { day: day }); } catch (e) {}
  return st;
}

/* ================= 界面数据 / 渲染（稿 §8：深化现有两处，读真实域数据） =================
 * 返回的 HTML 沿用现有面板的 campGrid / camp / miniCard / kvR / pill 形状，
 * 拼接方在 secMarket「竞品情报」与城市总览「竞争动态」里调用（见 SPLICE）。 */
function rivalIntelData() {
  var st = rivalState();
  return {
    brands: st.brands.map(function (b) {
      return { id: b.id, name: b.name, trait: b.trait, storesGZ: b.storesGZ, cash: b.cash, stance: b.stance, threat: rivalThreatOf(st, b.id), color: b.color };
    }),
    actions: rivalActiveActions(),
    company: rivalCompanyData().brands, // v2.39 同行近况（打法 / 店数变化 / 员工 / 钱紧不紧 / 势头）
    hotList: rivalHotListData(), // v2.40 城里正热榜（新菜 / 品牌动作 / 活动）
    vacancies: rivalVacanciesData(), // v2.40 空铺挂牌
    washout: rivalWashoutData(), // v2.42 行业洗牌期
    mapMarkers: rivalMapMarkers(), // v2.40 地图标记（门店 / 空铺 / 新菜与品牌动作落点）
    log: st.log.slice(-10).reverse(),
  };
}
function rivalSuggestions() {
  /* 应对建议按进行中动作生成（稿 §8）：每条带一个直达现有页签的按钮目标 */
  var out = [];
  rivalActiveActions().forEach(function (a) {
    if (a.kind === 'open') out.push({ title: a.brandName + '新店' + (a.daysLeft > 0 ? '还有 ' + a.daysLeft + ' 天开业' : '已经开业'), advice: '趁这段时间给附近门店发一轮会员券，把老客先留住', btn: '去开活动', go: "openSheet('market','进行中活动')", counter: { kind: 'lock', key: a.brandId, label: '会员锁客 · ¥' + RIVAL_COUNTER_LOCK_COST.toLocaleString() } });
    if (a.kind === 'promo') out.push({ title: a.storeName + '活动还剩 ' + a.daysLeft + ' 天', advice: '可以给附近门店调一档价，也可以发会员券把老客留住', btn: '去看门店', go: "openSheet('stores','门店总览')", counter: { kind: 'lock', key: a.brandId, label: '会员锁客 · ¥' + RIVAL_COUNTER_LOCK_COST.toLocaleString() } });
    if (a.kind === 'poach') out.push({ title: a.empName + '被' + a.brandName + '盯上了，还剩 ' + a.daysLeft + ' 天', advice: '可以把月薪跟到对方开的价把人留住，也可以先面谈看看他怎么想', btn: '去看员工', go: 'openProfile(' + a.empId + ')', counter: { kind: 'retain', key: a.poachId, label: '跟价留人' } });
    if (a.kind === 'site') out.push({ title: a.siteName + '被' + a.brandName + '盯上了，还剩 ' + a.daysLeft + ' 天', advice: '可以抢先立项把铺位保住，也可以先付定金锁点', btn: '去看选址', go: "openWorkbenchMod('exp','expops')" });
    if (a.kind === 'dish') out.push({ title: a.brandName + '新菜「' + a.dishName + '」上了，还剩 ' + a.daysLeft + ' 天热乎劲', advice: '可以跟学这道菜，也可以给同品类门店做一轮老客价顶回去', btn: '去看菜品', go: "openWorkbenchMod('ops','dishes')", counter: { kind: 'dish', key: a.brandId, label: '同品类老客价 · ¥' + RIVAL_COUNTER_DISH_COST.toLocaleString() } });
    if (a.kind === 'brand-move') out.push({ title: a.brandName + '正办「' + a.moveName + '」，还剩 ' + a.daysLeft + ' 天', advice: '同品类门店这几天会被分走一些客人，把招牌菜和服务做好，老客认准了这一口就不走', btn: '去看门店', go: "openSheet('stores','门店总览')" });
    if (a.kind === 'vacancy') out.push({ title: a.storeName + '空铺挂牌，¥' + a.price.toLocaleString() + ' 就能接手', advice: '现成铺位不用从头筹备，挂得越久越便宜，但其余同行也在盯着', btn: '看空铺挂牌', go: "openSheet('market','竞品情报')" });
    if (a.kind === 'company-distress') out.push({ title: a.brandName + '撑不住了，正在收缩门店', advice: '它关店后空出的铺位和散开的客人都可以接，附近门店先把服务做好', btn: '去看选址', go: "openWorkbenchMod('exp','expops')" });
    if (a.kind === 'washout') out.push({ title: a.text, advice: '可以提前囤货锁价、跟房东谈续租，或把各店自查整改做在前面；空铺这阵子也更便宜', btn: '看同行近况', go: "openSheet('market','竞品情报')" });
    if (a.kind === 'alliance') out.push({ title: a.brandName + '结了盟，还剩 ' + a.daysLeft + ' 天', advice: '可以做差异化留住老客、正面应战，也可以逐个谈走联盟成员', btn: '看联盟与协会', go: "openSheet('market','竞品情报')" });
    if (a.kind === 'standard-vote') out.push({ title: '协会标准表决还剩 ' + a.daysLeft + ' 天', advice: '会员有一票，通过后全行业都要照着做，先想清楚再投', btn: '看联盟与协会', go: "openSheet('market','竞品情报')" });
    if (a.kind === 'summit') out.push({ title: '行业峰会还有 ' + a.daysLeft + ' 天', advice: '去能听到同行下一步的打算、认识供货商和加盟意向人；不去会被同行冷落一阵', btn: '看联盟与协会', go: "openSheet('market','竞品情报')" });
  });
  return out;
}
function rivalIntelHTML() {
  var d = rivalIntelData();
  var cards = d.brands.map(function (b) {
    return '<div class="camp glass"><div class="ct2">🆚 ' + b.name + '</div><div class="cm">广州 ' + b.storesGZ + ' 家<br>' + b.trait + (b.stance === '守势' ? ' · 最近手头紧，动作不多' : '') + '</div><div style="margin-top:8px"><span class="pill ' + (b.threat === '高' ? 'warn' : b.threat === '中' ? 'mid' : '') + '">威胁等级 · ' + b.threat + '</span></div></div>';
  }).join('');
  var acts = d.log.length ? d.log.map(function (e) {
    return '<div class="kvR"><span>' + e.text + '</span><b>' + _rivalDateTxt(e.day) + '</b></div>';
  }).join('') : '<div class="kvR"><span>最近周边很平静，没有新动静</span><b></b></div>';
  var sug = rivalSuggestions();
  var _seenCounter = {};
  var sugHTML = sug.length ? sug.map(function (s) {
    var counterBtn = '';
    if (s.counter && s.counter.key != null && !_seenCounter[s.counter.kind + '|' + s.counter.key]) {
      _seenCounter[s.counter.kind + '|' + s.counter.key] = true;
      var pre = rivalCounterPreview(s.counter.kind, s.counter.key);
      if (pre.ok) counterBtn = '<button class="actBtn" style="font-weight:900;margin-right:6px" onclick="rivalCounterClick(\'' + s.counter.kind + '\',\'' + s.counter.key + '\')">' + s.counter.label + '</button>';
      else if (pre.active || pre.cooldownDays) counterBtn = '<span style="font-size:12px;color:var(--mut);font-weight:700;margin-right:6px">' + pre.reason + '</span>';
      else counterBtn = '<button class="actBtn" style="margin-right:6px" onclick="rivalCounterClick(\'' + s.counter.kind + '\',\'' + s.counter.key + '\')">' + s.counter.label + '</button>';
    }
    return '<div class="kvR"><span>' + s.title + ' —— ' + s.advice + '</span><b>' + counterBtn + '<button class="actBtn" onclick="' + s.go + '">' + s.btn + '</button></b></div>';
  }).join('') : '<div class="kvR"><span>眼下没有需要专门应对的动静，照常经营就好</span><b></b></div>';
  return '<div class="campGrid">' + cards + '</div>' +
    rivalHotListHTML() +
    rivalVacancyHTML() +
    rivalCompanyHTML() +
    rivalPlanHTML() +
    '<div class="miniCard glass" style="margin-top:12px"><h4>对手动态</h4>' + acts + '</div>' +
    '<div class="miniCard glass" style="margin-top:12px"><h4>应对建议（运营中心）</h4>' + sugHTML + '</div>' +
    rivalIndustryHTML();
}
/* 城市总览「竞争动态」：与 citystats.cityRivals() 同形状（拼接方可直接换数据源），
 * 数据全部来自竞争域；events 取今日大事记（cityRivals 仍可从 EVENTS 流筛，双保险）。 */
function rivalCityData() {
  var st = rivalState(), day = _rivalNowDay();
  return {
    rivals: st.brands.map(function (b) {
      var dyn = b.dynamic || '';
      for (var i = st.log.length - 1; i >= 0; i--) { if (st.log[i].brandId === b.id) { dyn = st.log[i].text; break; } }
      return { name: b.name, stores: b.storesGZ || 0, dynamic: dyn, threat: rivalThreatOf(st, b.id) };
    }),
    events: st.log.filter(function (e) { return e.day === day; }).slice(-3).map(function (e) { return { ic: '🆚', tx: e.text, sub: '竞品动态 · 今日' }; }),
    hotList: rivalHotListData(day), // v2.40 城里正热榜
    vacancies: rivalVacanciesData(day), // v2.40 空铺挂牌
  };
}
function rivalCityHTML() {
  var d = rivalCityData();
  var rows = d.rivals.map(function (r) {
    return '<div class="kvR"><span>🆚 ' + r.name + ' · 广州 ' + r.stores + ' 家</span><b>' + r.dynamic + '</b></div>';
  }).join('');
  if (d.hotList && d.hotList.length) {
    rows += d.hotList.slice(0, 3).map(function (x) {
      return '<div class="kvR"><span>🔥 ' + x.brandName + ' ' + x.title + (x.zone ? ' · ' + x.zone : '') + '，还剩 ' + x.daysLeft + ' 天</span><b>城里正热第 ' + x.rank + ' 名</b></div>';
    }).join('');
  }
  if (d.vacancies && d.vacancies.length) {
    rows += d.vacancies.map(function (v) {
      return '<div class="kvR"><span>🏚️ ' + v.name + '空铺挂牌，¥' + v.price.toLocaleString() + ' 就能接手</span><b>还剩 ' + v.daysLeft + ' 天</b></div>';
    }).join('');
  }
  return rows;
}


/* ================= 三年规划 / 创始人性格 / 行业洗牌（v2.42） =================
 * 规划与性格挂 brands[].company.plan / .founder，洗牌挂 industry.washout，
 * 随 rivals 域进存档，存档格式不变；老档缺字段按种子懒补齐、不追溯。
 * 规划真影响 rivalCompanyDecide 的开店 / 降价 / 研发取向；性格真影响
 * 谈判让步（rivalNegotiateConcession）、结盟排序与价格战频率。 */
function _rivalFounderEnsure(brand) {
  if (!brand) return { name: '', trait: '务实', concede: 0.5, alliance: 0.5, priceWar: 0.5, line: '' };
  if (!brand.company || typeof brand.company !== 'object') brand.company = {};
  var c = brand.company;
  if (!c.founder || typeof c.founder !== 'object' || !c.founder.trait) {
    var seed = RIVAL_FOUNDER_SEED[brand.id];
    c.founder = seed ? { name: seed.name, trait: seed.trait, concede: seed.concede, alliance: seed.alliance, priceWar: seed.priceWar, line: seed.line }
      : { name: '', trait: (brand.aggr || 50) >= 72 ? '激进' : (brand.quality || 70) >= 82 ? '强硬' : '务实', concede: 0.5, alliance: 0.5, priceWar: 0.5, line: '' };
  }
  return c.founder;
}
function _rivalFounderData(brand) {
  var f = _rivalFounderEnsure(brand);
  return { name: f.name, trait: f.trait, line: f.line,
    concedeLabel: f.concede >= 0.6 ? '谈得拢，肯让步' : f.concede >= 0.4 ? '有来有往' : '咬得紧，轻易不让价',
    allianceLabel: f.alliance >= 0.7 ? '爱拉人结盟' : f.alliance >= 0.45 ? '看情况跟人联手' : '不爱跟人结盟',
    priceWarLabel: f.priceWar >= 0.8 ? '一言不合就降价抢客' : f.priceWar >= 0.45 ? '该降价时不手软' : '不爱打价格战' };
}
function rivalFounderData(brandId) { var b = rivalBrand(brandId); return b ? _rivalFounderData(b) : null; }
/* 谈判让步：卖方创始人性格决定每轮往下让多少、底线留多高。
 * ask 要价、offer 我方出价、round 第几轮（从 1 起）；返回对方还价与底线，
 * 供收购谈判读（acquire 域只读引用本函数即可，不改其账）。 */
function rivalNegotiateConcession(brandId, ask, offer, round) {
  var b = rivalBrand(brandId); if (!b || !(ask > 0)) return null;
  var f = _rivalFounderEnsure(b);
  var bottom = Math.round(ask * (1 - 0.28 * f.concede)); // 肯让步的底线低，强硬的底线高
  var step = Math.min(0.85, f.concede * (0.35 + 0.18 * Math.max(1, round || 1)));
  var counter = Math.max(bottom, Math.round(ask - (ask - Math.max(0, offer || 0)) * step));
  if ((offer || 0) >= counter) counter = Math.max(bottom, Math.round(offer));
  return { brandId: brandId, founderName: f.name, trait: f.trait, ask: Math.round(ask), offer: Math.round(offer || 0),
    counter: counter, bottom: bottom, accepted: (offer || 0) >= bottom && (offer || 0) >= counter,
    text: f.name + '（' + f.trait + '）' + (f.concede >= 0.6 ? '把账摊开算了算，价钱往下松了口' : f.concede >= 0.4 ? '沉吟了一会儿，价钱只松了一点' : '把茶杯一放，价钱咬得很紧') };
}
function _rivalPlanYears(route, baseStores, startDay) {
  var goals = {
    '扩张': ['先在广州再盘下两间好铺位', '新店站稳后往周边商圈铺开', '广州店数比三年前多出一截'],
    '守成': ['守住现有门店，把老客伺候好', '慢慢把钱攒厚，不跟人斗气', '店不多，但家家都赚钱'],
    '转型': ['请老师傅回来打磨招牌菜', '出品和服务往上提一档，价钱也敢往上走', '做成街坊提起就竖大拇指的牌子'],
    '价格战': ['招牌套餐降价，先把客人抢过来', '活动一场接一场，周边店都跟着降', '用低价把这一片的客人圈住'],
  }[route] || ['照常经营'];
  return goals.map(function (g, i) {
    return { year: i + 1, route: route, goal: g, fromDay: startDay + i * 365, toDay: startDay + (i + 1) * 365 - 1,
      targetStores: route === '扩张' ? baseStores + 2 * (i + 1) : route === '守成' ? baseStores : baseStores + i };
  });
}
function _rivalPlanEnsure(brand, day) {
  if (!brand) return null;
  if (!brand.company || typeof brand.company !== 'object') brand.company = {};
  var c = brand.company;
  if (!c.plan || typeof c.plan !== 'object' || !Array.isArray(c.plan.years) || !c.plan.years.length) {
    var route = RIVAL_PLAN_SEED[brand.id] || (c.strategy === '扩张型' ? '扩张' : c.strategy === '价格型' ? '价格战' : c.strategy === '品质型' ? '转型' : '守成');
    var start = (typeof day === 'number' ? day : _rivalNowDay());
    c.plan = { route: route, startDay: start, yearIdx: 0, cycle: 1, baseStores: brand.storesGZ || 0,
      years: _rivalPlanYears(route, brand.storesGZ || 0, start), history: [] };
  }
  if (!Array.isArray(c.plan.history)) c.plan.history = [];
  if (typeof c.plan.yearIdx !== 'number') c.plan.yearIdx = 0;
  return c.plan;
}
function _rivalPlanData(brand, day) {
  var p = _rivalPlanEnsure(brand, day), cur = p.years[Math.min(p.yearIdx, p.years.length - 1)] || {};
  return { route: p.route, routeLabel: (RIVAL_PLAN_ROUTES[p.route] || {}).label || '', year: (cur.year || 1),
    goal: cur.goal || '', targetStores: cur.targetStores, storesGZ: brand.storesGZ || 0,
    years: p.years.map(function (y) { return { year: y.year, goal: y.goal, targetStores: y.targetStores }; }),
    history: p.history.slice() };
}
function rivalPlanData(brandId) { var b = rivalBrand(brandId); return b ? _rivalPlanData(b, _rivalNowDay()) : null; }
function rivalPlanBias(brandId) {
  var b = null; try { b = rivalBrand(brandId); } catch (e) {}
  if (!b) return { expand: 1, promo: 1, rd: 1, route: '' };
  var p = _rivalPlanEnsure(b, _rivalNowDay()), r = RIVAL_PLAN_ROUTES[p.route] || { expand: 1, promo: 1, rd: 1 };
  return { expand: r.expand, promo: r.promo, rd: r.rd, route: p.route };
}
/* 规划按年推进：满一年看目标达成没有，记进大事记；三年走完按当下钱袋子
 * 与创始人性格定下一轮路线（钱紧转守成，激进且宽裕转价格战/扩张）。 */
function _rivalPlanAdvance(st, brand, day) {
  var p = _rivalPlanEnsure(brand, day);
  while (p.yearIdx < p.years.length && day > p.years[p.yearIdx].toDay) {
    var y = p.years[p.yearIdx];
    var met = (brand.storesGZ || 0) >= (y.targetStores || 0);
    p.history.push({ cycle: p.cycle, year: y.year, route: p.route, goal: y.goal, met: met, day: day, storesGZ: brand.storesGZ || 0 });
    rivalLog(st, brand.id, 'plan-year', brand.name + '三年规划第 ' + y.year + ' 年走完了：' + y.goal + (met ? '，这一步算是走到了' : '，这一步没走满，广州还剩 ' + (brand.storesGZ || 0) + ' 家店'), day);
    p.yearIdx++;
  }
  if (p.yearIdx >= p.years.length) {
    var reserve = _rivalCoReserveMonths(brand), f = _rivalFounderEnsure(brand);
    var route = reserve < 2 ? '守成' : f.trait === '激进' ? '价格战' : f.trait === '强硬' ? '转型' : reserve >= 4 ? '扩张' : '守成';
    p.cycle++; p.route = route; p.startDay = day; p.yearIdx = 0; p.baseStores = brand.storesGZ || 0;
    p.years = _rivalPlanYears(route, brand.storesGZ || 0, day);
    var text = brand.name + '定下了新一轮三年规划：' + RIVAL_PLAN_ROUTES[route].label;
    brand.dynamic = text;
    rivalLog(st, brand.id, 'plan-new', text, day);
    rivalEvent(text, '竞品动态 · ' + brand.name);
  }
  return p;
}
function rivalPlanHTML() {
  var st = rivalState(), day = _rivalNowDay();
  var rows = st.brands.filter(function (b) { return !_rivalCoExited(b); }).map(function (b) {
    var d = _rivalPlanData(b, day), f = _rivalFounderData(b);
    return '<div class="kvR"><span><span style="color:#FFD479;font-weight:900">' + b.name + '</span> · 创始人' + f.name + '（' + f.trait + '，' + f.concedeLabel + '；' + f.priceWarLabel + '）<br>三年规划走到第 ' + d.year + ' 年：' + d.goal + '（眼下广州 ' + d.storesGZ + ' 家店，目标 ' + d.targetStores + ' 家）</span><b>' + d.route + '</b></div>';
  }).join('');
  var w = rivalWashoutData(day), washRow = '';
  if (w.active) {
    var btn = w.shielded ? '<span>已经提前应对，这阵子各店不多花钱</span>'
      : '<button class="actBtn" style="font-weight:900" onclick="rivalWashoutClick()">' + w.respondName + ' · ¥' + w.respondCost.toLocaleString() + '</button>';
    washRow = '<div class="kvR"><span>🌪️ 行业洗牌期：' + w.kindName + '，撑不住的同行正在关店，空铺比平时更便宜，还剩 ' + w.daysLeft + ' 天</span><b>' + btn + '</b></div>';
  }
  return '<div class="miniCard glass" style="margin-top:12px"><h4>同行往后怎么走</h4>' + washRow + rows + '</div>';
}
/* —— 行业洗牌期：周期性来一轮，弱者加速倒闭、空铺增多变便宜 —— */
function rivalWashoutActive(day) {
  var st = null; try { st = GAME.state.rivals; } catch (e) {}
  if (!st || !st.industry || !st.industry.washout) return false;
  var w = st.industry.washout;
  if (typeof day !== 'number') day = _rivalNowDay();
  return w.state === '进行中' && day >= w.startDay && day <= w.endDay;
}
function rivalWashoutData(day) {
  var st = rivalState(); if (typeof day !== 'number') day = _rivalNowDay();
  var w = _rivalIndustryEnsure(st).washout, def = RIVAL_WASHOUT_KINDS[w.kind] || {};
  return { active: rivalWashoutActive(day), kind: w.kind || '', kindName: def.name || '', startDay: w.startDay, endDay: w.endDay,
    daysLeft: rivalWashoutActive(day) ? Math.max(0, w.endDay - day) : 0, nextDay: w.nextDay,
    shielded: day <= (w.shieldUntil || 0), respond: def.respond || '', respondName: def.respondName || '', respondCost: def.respondCost || 0,
    perStoreDay: def.perStoreDay || 0, history: (w.history || []).slice() };
}
function _rivalWashoutDayStep(st, day) {
  var w = _rivalIndustryEnsure(st).washout;
  if (w.state === '进行中' && day > w.endDay) {
    w.state = '已结束'; w.nextDay = w.endDay + RIVAL_WASHOUT_GAP;
    w.history.push({ kind: w.kind, startDay: w.startDay, endDay: w.endDay });
    var endText = '这一轮行业洗牌过去了，留下来的同行都瘦了一圈，街上的空铺慢慢有人接手';
    rivalLog(st, null, 'washout-end', endText, day); rivalEvent(endText, '行业动态 · 洗牌期');
  }
  if (w.state !== '进行中' && day >= w.nextDay) {
    w.seq++; w.kind = RIVAL_WASHOUT_ORDER[(w.seq - 1) % RIVAL_WASHOUT_ORDER.length];
    w.state = '进行中'; w.startDay = day; w.endDay = day + RIVAL_WASHOUT_DAYS - 1; w.shieldUntil = 0; w.shieldKind = '';
    var def = RIVAL_WASHOUT_KINDS[w.kind];
    var text = '行业洗牌期来了：' + def.name + '，接下来 ' + RIVAL_WASHOUT_DAYS + ' 天各家日子都不好过，撑不住的同行会关店，空铺也会多起来';
    rivalLog(st, null, 'washout-start', text, day); rivalEvent(text, '行业动态 · 洗牌期');
  }
  return w;
}
/* 玩家应对：花真钱提前做准备，洗牌期剩下的日子各店不再多花那笔钱。 */
function rivalWashoutRespond() {
  var st = rivalState(), day = _rivalNowDay(), w = _rivalIndustryEnsure(st).washout;
  if (!rivalWashoutActive(day)) return { ok: false, reason: '眼下不在洗牌期' };
  if (day <= (w.shieldUntil || 0)) return { ok: false, reason: '已经提前应对过了' };
  var def = RIVAL_WASHOUT_KINDS[w.kind];
  if (!_rivalPlayerSpend(def.respondCost, def.respondName)) return { ok: false, reason: '现金不够，先想办法', cost: def.respondCost };
  w.shieldUntil = w.endDay; w.shieldKind = def.respond;
  var text = def.respondName + '，花了 ¥' + def.respondCost.toLocaleString() + '，这一轮洗牌期各店不用再多花那笔钱';
  rivalLog(st, null, 'washout-respond', text, day);
  rivalRecomputePressure(st, day); rivalSyncBIZ();
  return { ok: true, cost: def.respondCost, shieldUntil: w.shieldUntil, text: text };
}
function rivalWashoutClick() {
  var d = rivalWashoutData();
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function' &&
        !window.confirm(d.respondName + '？\n花 ¥' + d.respondCost.toLocaleString() + '，现在就从现金里扣。这一轮洗牌期剩下的日子，各店不再多花那笔钱。')) return { ok: false, reason: '先不花这笔钱' };
  } catch (e) {}
  var r = rivalWashoutRespond();
  try { if (typeof toastMsg === 'function') toastMsg(r.ok ? r.text : (r.reason || '没办成')); } catch (e) {}
  if (r.ok) { try { if (typeof renderSection === 'function') renderSection('market', '竞品情报'); } catch (e) {} }
  return r;
}

/* ================= 全局命名空间 + GAME.sel / GAME.mut 扩展（稿 §2.4） ================= */
var RIVALS = {
  PARAM: RIVAL_PARAM, TIERS: RIVAL_PRICE_TIERS,
  state: rivalState, brand: rivalBrand, storeById: rivalStoreById,
  trafficFactor: function (store, day) { return rivalPressureFactor(store, day) * rivalPriceTrafficFactor(store); }, // 拼接方乘入口：竞争压力 × 自家价格弹性
  pressureFactor: rivalPressureFactor,
  priceTrafficFactor: rivalPriceTrafficFactor,
  delivFactor: rivalDelivFactor,
  getPriceFactor: rivalGetPriceFactor, setPriceFactor: rivalSetPriceFactor,
  dayTick: rivalDayTick, syncBIZ: rivalSyncBIZ,
  threat: function (brandId) { return rivalThreatOf(rivalState(), brandId); },
  activeActions: rivalActiveActions,
  intelData: rivalIntelData, intelHTML: rivalIntelHTML, cityData: rivalCityData, cityHTML: rivalCityHTML,
  openStore: rivalOpenStore, startPromo: rivalStartPromo, endPromo: rivalEndPromo,
  poachStart: rivalPoachStart, poachResolve: rivalPoachResolve, // v2.11：挖角（稿 §3.3）
  watchSite: rivalWatchSite, takeSite: rivalTakeSite, lockSite: rivalLockSite, keepSite: rivalKeepSite, // v2.11：抢点（稿 §3.4）+ 玩家抢先立项保住
  financeStep: _rivalFinanceStep, dishStep: _rivalDishStep, // v2.11：融资 / 自主上新菜的日推进步进
  counterPreview: rivalCounterPreview, counterDo: rivalCounterDo, counterClick: rivalCounterClick, // v2.21 玩家反制
  counterLock: rivalCounterLock, counterRetain: rivalCounterRetain, counterDish: rivalCounterDish,
  /* v2.31 联盟 / 协会 / 峰会 */
  industryData: rivalIndustryData, industryHTML: rivalIndustryHTML, industryDo: rivalIndustryDo, industryClick: rivalIndustryClick,
  allianceTrigger: rivalAllianceTrigger, allianceMaybeForm: rivalAllianceMaybeForm,
  allianceCounter: rivalAllianceCounter, allianceSplit: rivalAllianceSplit, allianceSplitPrice: rivalAllianceSplitPrice,
  assocFee: rivalAssocFee, assocJoin: rivalAssocJoin, assocLeave: rivalAssocLeave,
  assocPropose: rivalAssocPropose, assocVote: rivalAssocVote, assocComply: rivalAssocComply,
  assocComplianceScore: rivalAssocComplianceScore, assocEvaluateRating: rivalAssocEvaluateRating,
  summitTierCost: rivalSummitTierCost, summitRegister: rivalSummitRegister, summitDecline: rivalSummitDecline,
  industryDailyCost: rivalIndustryDailyCost,
  /* v2.39 动态对手公司层 */
  companyData: rivalCompanyData, companyHTML: rivalCompanyHTML, companyDecide: rivalCompanyDecide,
  closeStore: rivalCloseStore, acquireRivalStore: rivalAcquireRivalStore,
  /* v2.40 对手续深：品牌动作 / 热榜 / 地图标记 / 空铺接手 / 街区繁荣 */
  brandMoveStart: rivalBrandMoveStart, hotListData: rivalHotListData, hotListHTML: rivalHotListHTML,
  mapMarkers: rivalMapMarkers, vacanciesData: rivalVacanciesData, vacancyPrice: rivalVacancyPrice,
  vacancyHTML: rivalVacancyHTML, vacancyClick: rivalVacancyClick,
  takeVacancy: rivalTakeVacancy, takeVacancyByRival: rivalTakeVacancyByRival,
  streetProsperity: rivalStreetProsperity,
  /* v2.42 三年规划 / 创始人 / 洗牌期 */
  planData: rivalPlanData, planBias: rivalPlanBias, planHTML: rivalPlanHTML,
  founderData: rivalFounderData, negotiateConcession: rivalNegotiateConcession,
  washoutData: rivalWashoutData, washoutActive: rivalWashoutActive, washoutRespond: rivalWashoutRespond,
  /* 二期 · 危机域外部写口（CRISIS-DESIGN §17） */
  externalSpend: rivalExternalSpend, externalDebit: rivalExternalDebit, applyBacklash: rivalApplyBacklash,
};
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.rivalPressure = function (storeId) {
      var st = rivalState(), p = st.pressure ? st.pressure[storeId] : null;
      if (p && p.day === _rivalNowDay()) return p.factor;
      var s = null; try { s = GAME.sel.storeById(storeId); } catch (e) {}
      return s ? rivalPressureFactor(s, _rivalNowDay()) : 1;
    };
    GAME.sel.rivalThreat = function (brandId) { return rivalThreatOf(rivalState(), brandId); };
    GAME.sel.rivalActiveActions = function () { return rivalActiveActions(); };
    GAME.sel.rivalIndustry = function () { return rivalIndustryData(); }; // v2.31
    GAME.sel.rivalIndustryDailyCost = function () { return rivalIndustryDailyCost(); };
    GAME.sel.rivalCompany = function () { return rivalCompanyData(); }; // v2.39 同行近况
    GAME.sel.rivalHotList = function () { return rivalHotListData(); }; // v2.40 城里正热榜
    GAME.sel.rivalVacancies = function () { return rivalVacanciesData(); }; // v2.40 空铺挂牌
    GAME.sel.rivalMapMarkers = function () { return rivalMapMarkers(); }; // v2.40 地图标记
    GAME.sel.rivalPlan = function (brandId) { return rivalPlanData(brandId); }; // v2.42
    GAME.sel.rivalFounder = function (brandId) { return rivalFounderData(brandId); }; // v2.42
    GAME.sel.rivalWashout = function () { return rivalWashoutData(); }; // v2.42
    GAME.mut.rivals = {
      openStore: function (brandId, opts) { var r = rivalOpenStore(brandId, opts); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'openStore', id: r.id }); } catch (e) {} } return r; },
      startPromo: function (brandId, opts) { var r = rivalStartPromo(brandId, opts); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'startPromo', id: r.id }); } catch (e) {} } return r; },
      endPromo: function (storeId) { return rivalEndPromo(storeId, _rivalNowDay(), false); },
      poachStart: function (brandId, opts) { var r = rivalPoachStart(brandId, opts); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'poachStart', id: r.id }); } catch (e) {} } return r; }, // v2.11 真实现
      poachResolve: function (poachId) { var r = rivalPoachResolve(poachId); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'poachResolve', id: poachId }); } catch (e) {} } return r; }, // v2.11 真实现
      watchSite: function (siteIndex, brandId) { var r = rivalWatchSite(siteIndex, brandId); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'watchSite', siteIndex: siteIndex }); } catch (e) {} } return r; }, // v2.11 真实现
      takeSite: function (siteIndex) { var r = rivalTakeSite(siteIndex); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'takeSite', siteIndex: siteIndex }); } catch (e) {} } return r; }, // v2.11 真实现
      lockSite: function (siteIndex) { var r = rivalLockSite(siteIndex); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'lockSite', siteIndex: siteIndex }); } catch (e) {} } return r; }, // v2.11 真实现
      /* v2.21 玩家反制：会员锁客 / 跟价留人 / 同品类老客价 */
      counterLock: function (brandId) { var r = rivalCounterLock(brandId); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'counterLock', brandId: brandId }); } catch (e) {} } return r; },
      counterRetain: function (poachId) { var r = rivalCounterRetain(poachId); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'counterRetain', poachId: poachId }); } catch (e) {} } return r; },
      counterDish: function (brandId) { var r = rivalCounterDish(brandId); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'counterDish', brandId: brandId }); } catch (e) {} } return r; },
      /* v2.31 联盟 / 协会 / 峰会 */
      allianceCounter: function (mode) { var r = rivalAllianceCounter(mode); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'allianceCounter', mode: mode }); } catch (e) {} } return r; },
      allianceSplit: function (brandId) { var r = rivalAllianceSplit(brandId); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'allianceSplit', brandId: brandId }); } catch (e) {} } return r; },
      assocJoin: function () { var r = rivalAssocJoin(); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'assocJoin' }); } catch (e) {} } return r; },
      assocLeave: function () { var r = rivalAssocLeave(); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'assocLeave' }); } catch (e) {} } return r; },
      assocPropose: function (kind) { var r = rivalAssocPropose(kind); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'assocPropose', kind: kind }); } catch (e) {} } return r; },
      assocVote: function (standardId, choice) { var r = rivalAssocVote(standardId, choice); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'assocVote', standardId: standardId }); } catch (e) {} } return r; },
      assocComply: function (kind) { var r = rivalAssocComply(kind); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'assocComply', kind: kind }); } catch (e) {} } return r; },
      assocEvaluateRating: function () { var r = rivalAssocEvaluateRating(true); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'assocRating' }); } catch (e) {} } return r; },
      summitRegister: function (tier) { var r = rivalSummitRegister(tier); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'summitRegister', tier: tier }); } catch (e) {} } return r; },
      summitDecline: function () { var r = rivalSummitDecline(); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'summitDecline' }); } catch (e) {} } return r; },
      /* v2.39 动态对手公司层：自主决策 / 关店 / 对手间收购门店 */
      companyDecide: function (brandId, opts) { var r = rivalCompanyDecide(brandId, opts); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'companyDecide', brandId: brandId, action: r.action }); } catch (e) {} } return r; },
      closeStore: function (brandId, opts) { var r = rivalCloseStore(brandId, opts); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'closeStore', brandId: brandId }); } catch (e) {} } return r; },
      acquireRivalStore: function (buyerId, weakId, opts) { var r = rivalAcquireRivalStore(buyerId, weakId, opts); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'acquireRivalStore', buyerId: buyerId, weakId: weakId }); } catch (e) {} } return r; },
      /* v2.40 对手续深：品牌动作 / 空铺接手 */
      brandMoveStart: function (brandId, opts) { var r = rivalBrandMoveStart(brandId, opts); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'brandMoveStart', brandId: brandId }); } catch (e) {} } return r; },
      takeVacancy: function (vacancyId, opts) { var r = rivalTakeVacancy(vacancyId, opts); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'takeVacancy', vacancyId: vacancyId }); } catch (e) {} } return r; },
      takeVacancyByRival: function (brandId, vacancyId, opts) { var r = rivalTakeVacancyByRival(brandId, vacancyId, opts); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'takeVacancyByRival', brandId: brandId, vacancyId: vacancyId }); } catch (e) {} } return r; },
      washoutRespond: function () { var r = rivalWashoutRespond(); if (r && r.ok) { try { GAME._bump(); GAME.emit('rivals', { type: 'washoutRespond' }); } catch (e) {} } return r; }, // v2.42
      /* 二期 · 危机域外部写口（CRISIS-DESIGN §17）：对手支出 / 索赔扣款 / 抹黑反噬 */
      externalSpend: function (brandId, amount, kind, text) { return rivalExternalSpend(brandId, amount, kind, text); },
      externalDebit: function (brandId, amount, kind, text) { return rivalExternalDebit(brandId, amount, kind, text); },
      applyBacklash: function (brandId, untilDay, mult) { return rivalApplyBacklash(brandId, untilDay, mult); },
    };
  }
} catch (e) {}
/* 日推进订阅：GAME 的 time 事件在 advanceDays / advanceMinutes / gDay 赋值时都会发，
 * rivalDayTick 内部按 st._day 去重，同一天只跑一次（稿 §6.3，挂 SIM 日界同层）。 */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { rivalDayTick(p && typeof p.day === 'number' ? p.day : _rivalNowDay()); } catch (e) {} });
  }
} catch (e) {}
RIVALS_READY = true;
