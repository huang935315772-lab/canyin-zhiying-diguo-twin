/* ================= 顾客口碑与分层系统 · customers.js（v1.3 一期） =================
 * 依据：sandbox/CUSTOMER-DESIGN.md（下称「稿」）。本文件实现一期范围：
 *   顾客域 GAME.state.customers（懒种子，稿 §3.1）：每店四层客层构成 mix（§2.1）、
 *   每店每层口碑 rep（初值 §4.1）、待发酵冲击队列 pending（§4.2）、投诉流水
 *   complaints（§5.3）、会员种子 members（§1 / §6.5）；
 *   每日演化（目标值靠拢 + 涨慢跌快 + 按客层时滞摊开 pending，§4.2）；
 *   影响矩阵事件入口 addImpulse（§4.4）；因果出口纯函数 repFactor（§5.1，只提供
 *   函数，乘入 SIM.expectedTraffic 由拼接方完成，见 CUSTOMER-SPLICE.md）；
 *   配送差评旁路汇入投诉（§5.3，只读 delivery 域，不动复购率 / 健康 / 台账三笔账）；
 *   评价生成（§5.4，写 BIZ.reviews 头部）；差评处理（§6.4 回复 / 致歉补券回补）；
 *   会员宽容垫（§6.5，负向冲击按会员占比打折，落账在本域）；
 *   口碑评价页签的矩阵 + 投诉处理渲染函数（读真实状态，§3.2 / §6.4）。
 * 二期只留守卫接口、不实现：定向营销 applyCampaign（§6.1）、分时段曲线
 *   segCurve（§5.2）、对手份额转移（§7.1）、新菜分层吸引力（§7.2）——
 *   与 rivals / dishes 域的读取一律 typeof 守卫，本文件不依赖它们。
 * 存档：GAME.state.customers 随 buildSavePayload 整体克隆自动进 twin_save_v1，
 *   格式保持 1；恢复衔接见 CUSTOMER-SPLICE.md（save.js 加同款守卫行）。
 * 铁律：现有复购率（delivery stats.repurchase）与门店 rating 的既有规则一字不改、
 *   不重复计算；本模块对 delivery / SIM / BIZ 只读（评价生成写 BIZ.reviews 除外，
 *   那是稿 §5.4 指定的展示层写入）。
 * 代码风格：普通 var + 全局函数声明，跨模块一律 typeof 守卫（参考 delivery.js）。
 * 界面文案红线：本文件产出的界面文字只写游戏世界里的事（哪家店哪类客人怎么看、
 *   哪条投诉还没跟进），不出现实现口径类表述。
 * 注：宽容垫强度 0.5 已于 2026-12-04 按稿 §12-② 定案（参数区 CUST_MEMBER_PAD_K）；
 *   其余标「暂定」者为稿未给数值的框架暂定值，日后只改参数区。
 */

/* ================= 参数区（数值集中于此，函数内不散写魔法数） =================
 * 每项标注稿出处；稿未给数值的标注「暂定」。 */

/* 四层定义（稿 §2）：顺序即一切遍历 / 展示的固定顺序 */
var CUST_SEGS = ['office', 'student', 'family', 'tourist'];
var CUST_SEG_LABEL = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' };
/* 发酵时滞（天，稿 §4.2）：学生 1、上班族 2、游客 2、家庭 3 */
var CUST_SEG_LAG = { office: 2, student: 1, family: 3, tourist: 2 };

/* 客层构成基准表（稿 §2.1，按商圈类别，合计 100%） */
var CUST_ZONE_MIX = {
  '写字楼区域':   { office: 0.55, student: 0.10, family: 0.20, tourist: 0.15 },
  '大学城':       { office: 0.10, student: 0.60, family: 0.15, tourist: 0.15 },
  '居民区':       { office: 0.30, student: 0.10, family: 0.45, tourist: 0.15 },
  '交通枢纽':     { office: 0.35, student: 0.10, family: 0.20, tourist: 0.35 },
  '老城商圈':     { office: 0.20, student: 0.10, family: 0.35, tourist: 0.35 },
  '商业综合体':   { office: 0.30, student: 0.20, family: 0.30, tourist: 0.20 },
};
/* 门店 zone 是具体商圈名（如「珠江新城」「客村商圈」），按关键词归入上表类别（暂定映射）：
 * 珠江新城是 CBD 写字楼区；江南西 / 客村为居民生活区；命中靠前优先。 */
var CUST_ZONE_RULES = [
  ['大学城', ['大学', '高校']],
  ['交通枢纽', ['枢纽', '火车站', '高铁', '机场', '客运站']],
  ['写字楼区域', ['珠江新城', '写字楼', 'CBD', '金融城', '天河城']],
  ['老城商圈', ['老城', '上下九', '北京路', '西关', '荔湾']],
  ['居民区', ['居民', '社区', '江南西', '客村', '赤岗', '员村']],
];
var CUST_ZONE_DEFAULT = '商业综合体';
/* 业态修正（稿 §2.1，在基准上挪动百分点，挪后归一化）：按 kind 子串命中，可叠加 */
var CUST_KIND_ADJ = [
  { key: '茶饮', adj: { student: 10, office: 5 } },
  { key: '烧烤', adj: { student: 10, family: -10 } },
  { key: '酒馆', adj: { student: 10, family: -10 } },
  { key: '烘焙', adj: { family: 10 } },
  { key: '快餐', adj: { office: 10 } },
  { key: '茶楼', adj: { family: 10, tourist: 5 } },
  { key: '早茶', adj: { family: 10, tourist: 5 } },
];
/* 全网聚合店（其余 60 家）用全市平均构成参与品牌口碑加权（稿 §2.1） */
var CUST_CITY_AVG_MIX = { office: 0.32, student: 0.18, family: 0.32, tourist: 0.18 };

/* 口碑初值（稿 §4.1）：rep = clamp(round((rating − 3.0) × 45) + fit, 30, 92) */
var CUST_INIT_BASE_SUB = 3.0, CUST_INIT_BASE_MUL = 45;
var CUST_INIT_MIN = 30, CUST_INIT_MAX = 92;
var CUST_FIT_MIN = -6, CUST_FIT_MAX = 10;              // fit 总钳制（稿 §4.1：−6…+10）
/* 契合修正 fit（稿 §4.1 例：茶饮对学生 +8、快餐对上班族 +6、卫生差的老店对家庭 −6） */
var CUST_FIT_RULES = [
  { key: '茶饮', seg: 'student', val: 8 },
  { key: '快餐', seg: 'office', val: 6 },
  { key: '茶楼', seg: 'family', val: 5 },
  { key: '早茶', seg: 'family', val: 5 },
  { key: '烘焙', seg: 'family', val: 4 },
  { key: '烧烤', seg: 'student', val: 5 },
  { key: '酒馆', seg: 'student', val: 5 },
];
var CUST_FIT_LOW_HEALTH = 70;                          // health 低于此值视为「卫生口碑差的老店」（暂定）
var CUST_FIT_LOW_HEALTH_FAMILY = -6;                   // 对家庭层 −6（稿 §4.1 例）
/* 新店起始口碑 = 品牌该层口碑 × 0.9（稿 §4.3） */
var CUST_NEW_STORE_BRAND_W = 0.9;

/* 每日演化（稿 §4.2） */
var CUST_REP_MIN = 25, CUST_REP_MAX = 95;              // 口碑钳制区间（稿 §4.2）
var CUST_K_UP = 0.03;                                  // 涨慢：约 23 天走完大半程（稿 §4.2）
var CUST_K_DOWN = 0.10;                                // 跌快：约 7 天见底（稿 §4.2）
var CUST_TARGET_BASE = 55;                             // 目标值基准（稿 §4.2）
var CUST_TARGET_MIN = 40, CUST_TARGET_MAX = 92;        // 目标值钳制（稿 §4.2）
var CUST_TARGET_HEALTH_W = 0.25;                       // (health − 75) × 0.25（稿 §4.2）
var CUST_TARGET_HEALTH_REF = 75;
/* 出餐信号（稿 §4.2）：当日平均出餐 ≤10 分钟 +6；≥16 分钟 −8；中间线性（暂定） */
var CUST_COOK_FAST_MIN = 10, CUST_COOK_FAST_VAL = 6;
var CUST_COOK_SLOW_MIN = 16, CUST_COOK_SLOW_VAL = -8;
var CUST_COOK_OTHER_W = 0.3;                           // 非上班族层权重（稿 §4.2「仅上班族权重最大」，比例暂定）
/* 排队信号（稿 §4.2）：当日流失率 >8% → 基础 −5，上班族 −8、游客 −6 */
var CUST_QUEUE_RATE = 0.08;
var CUST_QUEUE_VAL = { office: -8, student: -5, family: -5, tourist: -6 };
/* 卫生信号（稿 §4.2）：当日有卫生类投诉 → 家庭 −10；其余层按影响矩阵比例（暂定） */
var CUST_HYGIENE_TARGET_VAL = { office: -2, student: -2, family: -10, tourist: -4 };
var CUST_QA_PASS_FAMILY = 4;                           // QA 巡检通过 +4（稿 §4.2，仅家庭层；信号源未接，见 SPLICE）
/* 价格信号（稿 §4.2）：调价后 7 天内进目标值 */
var CUST_PRICE_FX_DAYS = 7;
var CUST_PRICE_DOWN_TARGET = { student: 6 };           // 降价：学生 +6
var CUST_PRICE_UP_TARGET = { student: -8, family: -3 };// 涨价：学生 −8、家庭 −3
/* 新鲜感信号（稿 §4.2）：上新 14 天内学生 +5、游客 +5（经 custNoteNewDish 标记，菜品域二期自动接） */
var CUST_FRESH_DAYS = 14;
var CUST_FRESH_TARGET = { student: 5, tourist: 5 };

/* 影响矩阵（稿 §4.4，事件 × 客层单次冲击值，进 pending 队列按层时滞摊开） */
var CUST_IMPACT = {
  slowCook:  { office: -4, student: -1, family: -1, tourist: -2 },  // 出餐慢（当日均出餐 ≥16 分钟）
  queue:     { office: -3, student: -2, family: -1, tourist: -4 },  // 排队流失严重（流失率 >12%）
  hygiene:   { office: -2, student: -2, family: -6, tourist: -4 },  // 卫生 / 食安投诉 1 起
  badReview: { office: -2, student: -3, family: -2, tourist: -2 },  // 一般差评（未处理超 48h 的追加走 CUST_ESCALATE_VAL）
  replied:   { office: 1, student: 1, family: 2, tourist: 1 },      // 差评已回复并补券（§6.4：只作用于出事的那一层）
  priceUp:   { office: -2, student: -5, family: -3, tourist: 0 },   // 涨价（单店）
  priceDown: { office: 1, student: 4, family: 2, tourist: 1 },      // 降价 / 大促（单店）
  hitDish:   { office: 1, student: 4, family: 2, tourist: 4 },      // 爆款新菜上架（二期由菜品域触发，本表先行）
  reno:      { office: 1, student: 2, family: 4, tourist: 3 },      // 装修升级完成
  reopen:    { office: -1, student: 0, family: 3, tourist: 1 },     // 停业整顿后复业
};
var CUST_IMPACT_SLOW_COOK_MIN = 16;                    // 出餐慢事件触发线（稿 §4.4）
var CUST_IMPACT_QUEUE_RATE = 0.12;                     // 排队事件触发线（稿 §4.4，与目标值信号的 8% 分开）
var CUST_DAILY_IMPACT_MIN = -8, CUST_DAILY_IMPACT_MAX = 5; // 单店单层单日冲击合计钳制（稿 §4.4 / §8）

/* 因果出口（稿 §5.1）：repFactor = clamp(0.72 + 加权口碑 × 0.0043, 0.78, 1.15) */
var CUST_FACTOR_BASE = 0.72, CUST_FACTOR_SLOPE = 0.0043;
var CUST_FACTOR_MIN = 0.78, CUST_FACTOR_MAX = 1.15;

/* 配送差评旁路（稿 §5.3）：评分 ≤2 的签收单记投诉 + 该层 −2 冲击；不归游客 */
var CUST_DELIV_BAD_RATING = 2;
var CUST_DELIV_BAD_VAL = -2;
/* 投诉超 48 小时未处理：追加 −1 并生成客服待办（稿 §5.3） */
var CUST_ESCALATE_DAYS = 2;
var CUST_ESCALATE_VAL = -1;
var CUST_COMPLAINT_CAP = 300;                          // 投诉流水上限（稿 §3.1）
/* v2.5 监管触发源最小前置（只补产生条件，不改投诉生成器其他逻辑）：
 * 居民区门店卫生差时，邻里会投诉油烟 / 噪音；新菜宣传期内，菜品与宣传
 * 不符的投诉开始出现。两类 kind 供危机侧环保 / 打假苗头读阈值用。 */
var CUST_SMOKE_HEALTH_LINE = 65;                      // 居民区门店 health 低于此线才可能出现油烟/噪音投诉
var CUST_SMOKE_DAILY_CHANCE = 0.08;                   // 单店单日（种子判定，每店每日每类至多 1 条）
var CUST_AD_CLAIM_DAILY_CHANCE = 0.05;                // 新菜宣传期内，宣传不符投诉单店单日概率（种子判定）

/* 会员（稿 §1 / §3.1 种子与 CRM 展示同源；§6.5 宽容垫） */
var CUST_MEMBER_TOTAL = 124380, CUST_MEMBER_STORED = 3860000;
var CUST_MEMBER_BY_SEG = { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 };
var CUST_MEMBER_PAD_K = 0.5;                           // 宽容垫强度【已定案，2026-12-04，稿 §12-② 按推荐值定】：负冲击 ×(1 − 该层会员占比 × 0.5)

/* 差评处理（稿 §6.4）：致歉补券 ¥15–30/单 */
var CUST_COUPON_MIN = 15, CUST_COUPON_MAX = 30, CUST_COUPON_DEFAULT = 20;

/* 评价生成（稿 §5.4）：每店每日 0–2 条，BIZ.reviews 上限 30 条 */
var CUST_REVIEW_CAP = 30;
var CUST_REVIEW_SIGNAL_MIN = 4;                        // 当日最强信号绝对值达此线才生成评价（暂定）

/* ================= v2.32 顾客旅程参数（排队叫号 / 桌台周转 / 五处照面 / 熟客） =================
 * 真账口径（不双计）：叫号只改客人愿意等多久（cust2 耐心）与选店时对排队的
 * 顾虑（cust2 queueRatio），流失仍由逐客推进真产生、没结账就没营收；
 * 桌台增减直接改 store.seats（座位容量与需求基数同源）；布局只改平均用餐
 * 时长（sim.js eating 站读取，默认 35 分钟与旧版逐分一致）与口碑目标里的
 * 客层好恶；五处照面分只进口碑目标（custTargetOf），不另乘客流；
 * 熟客招呼只乘需求基数里熟客那一份（cust2 custDemandBase），不进口碑。
 * 默认全零变化：未动过的店耐心/排队顾虑/需求三项均为 1、用餐 35 分钟、
 * 照面分 70（目标修正 0）、无日费。状态挂 GAME.state.customers.journey，
 * 随存档整体克隆，格式仍为 1，旧档缺字段自愈。 */
var CUSTJ_QUEUE = [ /* 排队档位：0 现场排队 / 1 取号叫号 / 2 手机取号到号提醒 */
  { name: '现场排队', setup: 0, daily: 0, patience: 1, queueRatio: 1 },
  { name: '取号叫号', setup: 9000, daily: 80, patience: 1.3, queueRatio: 0.85 },
  { name: '手机取号 · 到号提醒', setup: 16000, daily: 150, patience: 1.5, queueRatio: 0.7 },
];
var CUSTJ_SEATS_PER_TABLE = 4;        // 一张桌按 4 个座位增减
var CUSTJ_TABLE_ADD_COST = 2800;      // 加一张桌（桌椅 + 摆位）
var CUSTJ_TABLE_REMOVE_REFUND = 700;  // 撤一张桌，旧桌椅折价回收
var CUSTJ_SEATS_MIN = 20;
var CUSTJ_SEATS_MAX = 160;
var CUSTJ_SEATS_GROWTH = 1.5;         // 座位最多加到原有的一倍半（铺面就这么大）
var CUSTJ_LAYOUTS = {
  standard: { name: '照旧摆桌', mealMin: 35, cost: 0, adj: { office: 0, student: 0, family: 0, tourist: 0 } },
  compact: { name: '小桌拼桌 · 快进快出', mealMin: 29, cost: 4500, adj: { office: 1.5, student: 1, family: -2, tourist: 0 } },
  family: { name: '大桌分区 · 慢慢吃', mealMin: 42, cost: 4500, adj: { office: -1, student: 0, family: 2.5, tourist: 1 } },
};
/* 摆法一套口径（v2.39）：旅程摆桌与设计店面的家具摆放是同一件事——
 * 店里桌子怎么摆。设计过的店以家具摆放为准（store.design.furniture，
 * 座位密度/来客/客单都在那一处算），用餐时长与客层好恶按同一摆法
 * 折算，不再与旧摆桌叠加双计；没设计过的店照旧用旅程摆桌。
 * 在旅程页改摆桌时，设计过的店同步换家具摆放（座位按密度同比例
 * 增减），两处看到的永远是同一个摆法。 */
var CUSTJ_FURNITURE_LAYOUT = { sparse: 'family', standard: 'standard', dense: 'compact', booth: 'family', bar: 'compact' };
var CUSTJ_LAYOUT_FURNITURE = { standard: 'standard', compact: 'dense', family: 'booth' };
var CUSTJ_LAYOUT_COOLDOWN = 14;       // 改布局后 14 天内不再折腾
var CUSTJ_TOUCHES = ['welcome', 'order', 'serve', 'pay', 'farewell'];
var CUSTJ_TOUCH_LABEL = { welcome: '迎宾', order: '点单', serve: '上菜', pay: '结账', farewell: '送客' };
var CUSTJ_TOUCH_BASE = 70;            // 照面分常态线，目标修正以此为零点
var CUSTJ_TOUCH_GAIN = 7;             // 练一次涨多少分
var CUSTJ_TOUCH_CAP = 95;
var CUSTJ_TOUCH_COOLDOWN = 7;
var CUSTJ_TOUCH_COST_BASE = 1800, CUSTJ_TOUCH_COST_SEAT = 20;
var CUSTJ_TOUCH_TARGET_W = 0.18;      // 平均照面分每高常态 1 分，口碑目标抬多少
var CUSTJ_TOUCH_TARGET_CAP = 4.5;
var CUSTJ_TOUCH_SEG_W = { office: 0.8, student: 0.9, family: 1.15, tourist: 1 };
var CUSTJ_TOUCH_DRIFT = 0.2;          // 每日向当日实况靠拢两成（练出来的慢慢回落）
var CUSTJ_GREET_SETUP = 6000, CUSTJ_GREET_DAILY = 120;
var CUSTJ_GREET_LIFT = 0.08;          // 熟客那一份客人多来 8%
var CUSTJ_TREAT_SEAT_COST = 35;       // 赠小菜一期按座位算钱
var CUSTJ_TREAT_GAIN = 4;             // 迎宾 / 送客各涨 4 分
var CUSTJ_TREAT_COOLDOWN = 7;
var CUSTJ_HISTORY_CAP = 14;

/* ================= v2.46 顾客深化二期参数 =================
 * 真账口径：针对一类客人的花钱只走口碑这一处（该类客人印象变好，
 * 进而更愿意来），不碰会员占比/复购/认熟客那几笔，不双计；
 * 投诉补偿与体验官补贴都走 money.spend 真扣，扣不出不生效；
 * 体验官是常客、店员认得，写的是客人感受，不查店长（与神秘顾客分开）。
 * 默认零变化：没办活动、没招体验官、没新投诉时，日推进不扣钱、不改口碑。
 * 状态挂 st.deep，旧档懒补空壳，存档格式仍为 1。 */
var CUSTD_CAMPAIGNS = {
  office:  { key: 'lunchFast', name: '午市快取专线', seatCost: 80, days: 14, impulse: 2.5, targetAdj: 2, blurb: '午休就那么一会儿，出餐和取餐都给上班族留出快道。' },
  student: { key: 'studentDeal', name: '学生拼单日', seatCost: 60, days: 14, impulse: 2.5, targetAdj: 2, blurb: '拼单有实惠、新菜先让学生尝，学生最吃这一套。' },
  family:  { key: 'familyDay', name: '亲子家庭日', seatCost: 90, days: 14, impulse: 2.5, targetAdj: 2, blurb: '儿童餐、宝宝椅、大桌都备齐，带孩子来不费劲。' },
  tourist: { key: 'cityGift', name: '到店打卡礼', seatCost: 70, days: 14, impulse: 2.5, targetAdj: 2, blurb: '招牌菜讲清来历，再送一份小手信，游客愿意专程来。' },
};
var CUSTD_CAMPAIGN_COOLDOWN = 7;
var CUSTD_SEG_PREF = {
  office: '最在意出餐快、午市不排长队',
  student: '最在意价格实惠、有新菜可尝',
  family: '最在意干净卫生、带孩子坐得舒服',
  tourist: '最在意招牌菜地道、值得专程来一趟',
};
var CUSTD_GRADE = { // 要紧程度：1 一般 / 2 要紧 / 3 很要紧；sla=几天内要跟进，comp=补偿多少
  1: { label: '一般', sla: 3, comp: 30, impulse: 1 },
  2: { label: '要紧', sla: 2, comp: 80, impulse: 2 },
  3: { label: '很要紧', sla: 1, comp: 200, impulse: 3 },
};
var CUSTD_STAGE_LABEL = ['店里跟进', '客服主管盯着', '区域负责人亲自盯'];
var CUSTD_FOLLOWUP_DAYS = 2;
var CUSTD_REPEAT_N = 3, CUSTD_REPEAT_WINDOW = 14;
var CUSTD_TASTER_SIGN = 200;      // 招募时先给的餐费补贴
var CUSTD_TASTER_VISIT_PAY = 80;  // 每次来吃完写感受，再补贴一顿饭钱
var CUSTD_TASTER_EVERY = 7;       // 每位体验官约一周来一次
var CUSTD_TASTER_PER_STORE = 3, CUSTD_TASTER_CAP = 24;
var CUSTD_FIX_SEAT_COST = 30;
var CUSTD_FIX_DAYS = 7;
var CUSTD_TASTER_NAMES = ['陈小满','刘一舟','王晓彤','张子航','李思远','赵一诺','周明轩','吴佳怡','郑天宇','孙悦然','胡俊杰','林小溪','何嘉树','郭子墨','罗欣怡','梁浩然'];

var CUST_READY = false; // 就绪旗：函数声明会提升、var 不会，守卫只认它（同 DELIV_READY 教训）

/* ================= 小工具 ================= */
function _custClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _custHash(s) { s = String(s == null ? '' : s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _custRng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function custNowDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return 214;
}
function _custDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + ((Math.floor(day) || 214) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function custStoreList() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { return (GAME.state.stores.list) || []; } catch (e) {}
  return [];
}
function custStoreById(id) {
  var l = custStoreList();
  for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return l[i];
  return null;
}

/* ================= 构成与初值（纯推导，不写状态） ================= */
/* 商圈名 → 基准表类别（CUST_ZONE_RULES 关键词命中） */
function custZoneCat(zone) {
  var z = String(zone || '');
  for (var i = 0; i < CUST_ZONE_RULES.length; i++) {
    var keys = CUST_ZONE_RULES[i][1];
    for (var j = 0; j < keys.length; j++) if (z.indexOf(keys[j]) >= 0) return CUST_ZONE_RULES[i][0];
  }
  return CUST_ZONE_DEFAULT;
}
/* 每店客层构成（稿 §2.1）：zone 基准 + kind 修正（百分点）后归一化 */
function custMixOf(store) {
  var base = CUST_ZONE_MIX[custZoneCat(store && store.zone)] || CUST_ZONE_MIX[CUST_ZONE_DEFAULT];
  var mix = { office: base.office * 100, student: base.student * 100, family: base.family * 100, tourist: base.tourist * 100 };
  var kind = String((store && store.kind) || '');
  for (var i = 0; i < CUST_KIND_ADJ.length; i++) {
    if (kind.indexOf(CUST_KIND_ADJ[i].key) < 0) continue;
    var adj = CUST_KIND_ADJ[i].adj;
    for (var s in adj) mix[s] += adj[s];
  }
  /* v2.38 设计定位挪客群：高端招上班族、网红招学生游客、亲子招家庭。
   * storeops 未加载/没设计过时不挪，构成与旧版逐位一致。 */
  try {
    if (typeof STOREOPS_READY !== 'undefined' && STOREOPS_READY && typeof storeDesignMixAdj === 'function') {
      var _dm = storeDesignMixAdj(store);
      if (_dm) for (var s2 in _dm) if (typeof mix[s2] === 'number') mix[s2] += _dm[s2];
    }
  } catch (e) {}
  var sum = 0;
  for (var k = 0; k < CUST_SEGS.length; k++) { mix[CUST_SEGS[k]] = Math.max(0, mix[CUST_SEGS[k]]); sum += mix[CUST_SEGS[k]]; }
  if (!(sum > 0)) return { office: 0.25, student: 0.25, family: 0.25, tourist: 0.25 };
  for (var m = 0; m < CUST_SEGS.length; m++) mix[CUST_SEGS[m]] = mix[CUST_SEGS[m]] / sum;
  return mix;
}
/* 契合修正 fit（稿 §4.1），返回 {seg: val}，每层总和钳制 −6…+10 */
function custFitOf(store) {
  var fit = { office: 0, student: 0, family: 0, tourist: 0 };
  var kind = String((store && store.kind) || '');
  for (var i = 0; i < CUST_FIT_RULES.length; i++) {
    if (kind.indexOf(CUST_FIT_RULES[i].key) >= 0) fit[CUST_FIT_RULES[i].seg] += CUST_FIT_RULES[i].val;
  }
  if (typeof (store && store.health) === 'number' && store.health < CUST_FIT_LOW_HEALTH) fit.family += CUST_FIT_LOW_HEALTH_FAMILY;
  for (var k = 0; k < CUST_SEGS.length; k++) fit[CUST_SEGS[k]] = _custClamp(fit[CUST_SEGS[k]], CUST_FIT_MIN, CUST_FIT_MAX);
  return fit;
}
/* 口碑初值（稿 §4.1）：由现有 rating 换算，不编造 */
function custInitRepOf(store) {
  var rating = (store && typeof store.rating === 'number') ? store.rating : 4.0;
  var base = Math.round((rating - CUST_INIT_BASE_SUB) * CUST_INIT_BASE_MUL);
  var fit = custFitOf(store);
  var rep = {};
  for (var k = 0; k < CUST_SEGS.length; k++) {
    var seg = CUST_SEGS[k];
    rep[seg] = _custClamp(base + fit[seg], CUST_INIT_MIN, CUST_INIT_MAX);
  }
  return rep;
}

/* ================= 状态：GAME.state.customers 唯一来源，懒种子（稿 §3.1） ================= */
function custState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.customers : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    st = {
      mix: {}, rep: {}, pending: [], complaints: [],
      members: { total: CUST_MEMBER_TOTAL, stored: CUST_MEMBER_STORED, bySeg: { office: CUST_MEMBER_BY_SEG.office, student: CUST_MEMBER_BY_SEG.student, family: CUST_MEMBER_BY_SEG.family, tourist: CUST_MEMBER_BY_SEG.tourist } },
      stats: { todayBySeg: { office: 0, student: 0, family: 0, tourist: 0 }, _day: custNowDay() },
      seq: 0, _day: custNowDay(), _delivSeen: 0, _seededInit: false,
      priceFx: {}, freshFx: {},
    };
    var list = custStoreList();
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (!s || s.id == null) continue;
      st.mix[s.id] = custMixOf(s);
      st.rep[s.id] = custInitRepOf(s);
    }
    st._seededInit = true; // 首批店按 rating 公式；此后新出现的店按品牌口碑 ×0.9（稿 §4.3）
    try { GAME.state.customers = st; } catch (e) {}
  }
  /* 读档 / 旧档缺字段补齐（不造历史投诉：complaints 缺失只补空数组） */
  if (!st.mix) st.mix = {};
  if (!st.rep) st.rep = {};
  if (!Array.isArray(st.pending)) st.pending = [];
  if (!Array.isArray(st.complaints)) st.complaints = [];
  if (!st.members) st.members = { total: CUST_MEMBER_TOTAL, stored: CUST_MEMBER_STORED, bySeg: { office: CUST_MEMBER_BY_SEG.office, student: CUST_MEMBER_BY_SEG.student, family: CUST_MEMBER_BY_SEG.family, tourist: CUST_MEMBER_BY_SEG.tourist } };
  if (!st.stats) st.stats = { todayBySeg: { office: 0, student: 0, family: 0, tourist: 0 }, _day: custNowDay() };
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._delivSeen !== 'number') st._delivSeen = 0;
  if (!st.priceFx) st.priceFx = {};
  if (!st.freshFx) st.freshFx = {};
  _custJourneyEnsure(st); // v2.32 顾客旅程：旧档无 journey 时补空壳，不造历史
  _custDeepEnsure(st); // v2.46 顾客深化：旧档无 deep 时补空壳，不造历史活动/体验官
  return st;
}
/* 只读窥视（纯函数用）：不触发懒种子 */
function _custPeek() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? (GAME.state.customers || null) : null; } catch (e) { return null; }
}

/* ================= 派生（纯函数，无副作用） ================= */
/* 单店某层口碑：有状态读状态，无状态按公式现算（不写） */
function custRepOf(store, seg, st) {
  st = st || _custPeek();
  if (st && st.rep && store && st.rep[store.id] && typeof st.rep[store.id][seg] === 'number') return st.rep[store.id][seg];
  return custInitRepOf(store)[seg];
}
function custMixOfStore(store, st) {
  st = st || _custPeek();
  if (st && st.mix && store && st.mix[store.id]) return st.mix[store.id];
  return custMixOf(store);
}
/* 加权综合口碑（稿 §5.1）：Σ mix × rep */
function custWeightedRep(store, st) {
  var mix = custMixOfStore(store, st), sum = 0;
  for (var k = 0; k < CUST_SEGS.length; k++) { var seg = CUST_SEGS[k]; sum += (mix[seg] || 0) * custRepOf(store, seg, st); }
  return sum;
}
/* v2.42 创始人个人声誉进牌子印象：只在这一处消费（brandDelta，±2 分封顶），
 * 品牌口碑 custBrandRep 与选店那边的印象分都不再叠加，同一份名声不算两遍。
 * 创始人域未拼入时恒为 0，口碑数字与旧版逐位一致。 */
function custFounderBrandDelta() {
  try {
    if (typeof fdr2ReputationImpact === 'function') {
      var d = fdr2ReputationImpact().brandDelta;
      if (typeof d === 'number' && isFinite(d)) return Math.max(-2, Math.min(2, d));
    }
  } catch (e) {}
  return 0;
}
/* 因果出口（稿 §5.1）：单店需求参考值，纯函数——不写状态、不触发懒种子。
 * customers 未种子时按初值公式现算，数值与种子后一致；SIM 侧乘入由拼接方完成。
 * v2.42：综合口碑先加上创始人名声那一截（±2 分），再走原公式与原钳制。 */
/* v2.51 大会口碑 + 公司做好事的好感进综合口碑分（只加这一次）：
 * 换算与合并封顶在 storeops 的 v251StoreEffectParts（-2~+5 分）；
 * 顾客选店侧候选店口碑分加同一数值，两条路径互斥不叠加。来客截
 * 另走客流系数，这里不重复计。storeops 未拼入或没开启时恒 0。 */
function custV251RepDelta(store) {
  try {
    if (store && typeof v251StoreEffectParts === 'function') {
      var d = v251StoreEffectParts(store.id).repDelta;
      if (typeof d === 'number' && isFinite(d)) return Math.max(-2, Math.min(5, d));
    }
  } catch (e) {}
  return 0;
}
function custRepFactor(store) {
  if (!store) return 1;
  var w = custWeightedRep(store, _custPeek()) + custFounderBrandDelta() + custV251RepDelta(store);
  return _custClamp(CUST_FACTOR_BASE + w * CUST_FACTOR_SLOPE, CUST_FACTOR_MIN, CUST_FACTOR_MAX);
}
/* 口碑来历说明（界面/测试共用，只读）：店里客人给的分、老板名声那一截各多少。 */
function custRepFactorParts(store) {
  if (!store) return { weightedRep: null, founderDelta: 0, v251Delta: 0, factor: 1, note: '' };
  var w = custWeightedRep(store, _custPeek());
  var d = custFounderBrandDelta();
  var vd = custV251RepDelta(store);
  var note = d > 0
    ? '老板在外面的名声好，客人心里把这家店约莫抬高了 ' + d + ' 分。'
    : (d < 0 ? '老板在外面的名声受了影响，客人心里把这家店约莫压低了 ' + Math.abs(d) + ' 分。' : '');
  if (vd > 0) note += '公司近来办大会、做的好事街坊都看在眼里，客人心里把这家店约莫抬高了 ' + vd + ' 分。';
  else if (vd < 0) note += '大会上定的目标没达成，客人心里把这家店约莫压低了 ' + Math.abs(vd) + ' 分。';
  return {
    weightedRep: Math.round(w * 10) / 10,
    founderDelta: d,
    v251Delta: vd,
    factor: custRepFactor(store),
    note: note,
  };
}
/* 品牌口碑（稿 §4.3）：只派生不另存——明细店按当日客流加权（无 SIM 时用座位 / 营收兜底），
 * 聚合店用全市平均构成 × 全网平均口碑，权重按总店数与明细店数之差。
 * 聚合店权重公式【暂定、待拍板】：正稿 §4.3 只定了原则未给权重公式，补稿
 * （CUSTOMER-DESIGN-补稿.md §13）亦未定稿，现行「明细店加权均值、聚合店权重 =
 * 明细店平均客流 × 聚合店数」为模块内暂定口径，用户拍板后只改 custBrandRep 本函数。 */
/* 性能（v2.2 性能专项）：品牌口碑按（客层，日）缓存。
 * 本函数在需求切片路径上每商圈每切片每客层都被调（全栈日约 4400 次），每次循环
 * 全部门店调 expectedTraffic + custRepOf。等价性：口碑值 st.rep 只在日界
 * _custDayStep 里改写（种子/新店补值与公式现算数值一致），对手促销/开店也在日界
 * rivalDayTick 里发生；日内唯一能变的输入是玩家动作（调价/上下架/开关店），缓存键
 * 覆盖它们：客层 + 当日 + 菜单版本（菜单系数进客流权重）+ 总店数 + 明细店数 +
 * 各店口碑与调价指纹（便宜的属性读，不调 expectedTraffic）。注意 GAME.version()
 * 不能进键——LEDGER.post 每笔现金都 bump 它（每切片多次），会让缓存永不命中。
 * 传入的 st 若不是实时状态对象则不读写缓存（只读快照路径不受影响）。 */
var _custBrandRepCache = {}; /* 全键（含客层与各店指纹）→ 值；键变即新条目，超 64 条清表（每天不过数条） */
var _custBrandFpCache = { base: null, segs: {} }; /* v2.7 O3(a)：指纹串本身缓存——外层键（日，菜单版本，总店数，明细店数）+ 每店片段；每店片段只当该店（座位/健康/调价/口碑）变化时重算，片段只编码这四项输入，与原串逐位一致；门店增减改外层键即整表失效。 */
function custBrandRep(seg, st) {
  st = st || _custPeek();
  var _live = _custPeek();
  var _useCache = (st === _live);
  var _key = null;
  var list = custStoreList();
  if (_useCache) {
    var _day = custNowDay();
    var _menuVer = 0;
    try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.dishes && typeof GAME.state.dishes.menuVer === 'number') _menuVer = GAME.state.dishes.menuVer; } catch (e) {}
    var _total = list.length;
    try { _total = (GAME.sel && typeof GAME.sel.storeCount === 'function') ? GAME.sel.storeCount() : list.length; } catch (e) { _total = list.length; }
    /* 各店输入指纹：口碑（0.1 取整）+ 调价档位 + 座位数 + 健康度，任一玩家动作
     * 改了权重或口碑都会使键变化；对手侧输入只在日界变，已由当日覆盖。
     * v2.7 O3(a)：指纹串按（外层键，客层）缓存，每店片段只当四项输入变化时重算，
     * 未变时直接复用已拼好的串——与逐店现拼逐位一致。 */
    var _fpBase = _day + '|' + _menuVer + '|' + _total + '|' + list.length;
    if (_custBrandFpCache.base !== _fpBase) _custBrandFpCache = { base: _fpBase, segs: {} };
    var _fpSeg = _custBrandFpCache.segs[seg];
    if (!_fpSeg || _fpSeg.n !== list.length) _fpSeg = _custBrandFpCache.segs[seg] = { n: list.length, frags: [], str: '' };
    var _fpDirty = false;
    for (var _fi = 0; _fi < list.length; _fi++) {
      var _fs = list[_fi];
      var _fr = custRepOf(_fs, seg, st);
      var _fSeats = _fs ? (_fs.seats || 0) : 0;
      var _fHealth = _fs ? (_fs.health || 0) : 0;
      var _fPrice = (_fs && typeof _fs.priceFactor === 'number' ? _fs.priceFactor : 1);
      var _fRep = (typeof _fr === 'number' ? Math.round(_fr * 10) : 0);
      var _fOld = _fpSeg.frags[_fi];
      if (!_fOld || _fOld[0] !== _fSeats || _fOld[1] !== _fHealth || _fOld[2] !== _fPrice || _fOld[3] !== _fRep) {
        _fpSeg.frags[_fi] = [_fSeats, _fHealth, _fPrice, _fRep, _fSeats + '/' + _fHealth + '/' + _fPrice + '/' + _fRep + ';'];
        _fpDirty = true;
      }
    }
    var _fp;
    if (_fpDirty) {
      _fp = '';
      for (var _fj = 0; _fj < list.length; _fj++) _fp += _fpSeg.frags[_fj][4];
      _fpSeg.str = _fp;
    } else {
      _fp = _fpSeg.str;
    }
    _key = seg + '|' + _day + '|' + _menuVer + '|' + _total + '|' + list.length + '|' + _fp;
    if (typeof _custBrandRepCache[_key] === 'number') return _custBrandRepCache[_key];
  }
  var wSum = 0, rSum = 0, detW = 0, detR = 0;
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    var w = 0;
    try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.expectedTraffic === 'function') w = SIM.expectedTraffic(s, custNowDay()) || 0; } catch (e) { w = 0; }
    if (!(w > 0)) w = (s.seats || 40);
    var r = custRepOf(s, seg, st);
    wSum += w; rSum += w * r; detW += w; detR += w * r;
  }
  var total = 0;
  try { total = (GAME.sel && typeof GAME.sel.storeCount === 'function') ? GAME.sel.storeCount() : list.length; } catch (e) { total = list.length; }
  var aggN = Math.max(0, (total || list.length) - list.length);
  if (aggN > 0 && detW > 0) {
    var netAvg = detR / detW;                       // 全网平均口碑（明细店加权均值，暂定）
    var aggW = detW / Math.max(1, list.length) * aggN;
    wSum += aggW; rSum += aggW * netAvg;            // 聚合店构成用 CUST_CITY_AVG_MIX，口碑同全网均值
  }
  var out;
  if (!(wSum > 0)) out = custInitRepOf(list[0] || { rating: 4.0 })[seg];
  else out = Math.round((rSum / wSum) * 10) / 10;
  if (_useCache) {
    _custBrandRepCache[_key] = out;
    if (Object.keys(_custBrandRepCache).length > 64) _custBrandRepCache = {};
  }
  return out;
}

/* ================= 写操作（稿 §3.2） ================= */
/* 会员宽容垫（稿 §6.5）：负向冲击按该层会员占比打折，正向不打折 */
function _custPad(st, seg, delta) {
  if (delta >= 0) return delta;
  /* 会员占比数据源已由 member 域接管（MEMBER 稿 §2.1 / §8.1）：优先读
   * GAME.sel.memberShare；member.js 未加载时回退接管前的 members.bySeg，
   * 开局种子同值，宽容垫数值接管前后不变。公式一字不改。 */
  var share = null;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.memberShare === 'function') share = GAME.sel.memberShare(null, seg); } catch (e) { share = null; }
  if (typeof share !== 'number') share = (st.members && st.members.bySeg && typeof st.members.bySeg[seg] === 'number') ? st.members.bySeg[seg] : 0;
  return delta * (1 - share * CUST_MEMBER_PAD_K);
}
/* 影响入口：冲击不直改 rep，进 pending 按客层时滞摊开（稿 §4.2 / §4.4）。
 * kind 为 CUST_IMPACT 的行名时可省略 delta/lagDays，自动整行四层入队；
 * 指定 seg 时只入该层（delta 省略则取矩阵该格）。返回入队条数。 */
function custAddImpulse(storeId, seg, delta, lagDays, kind) {
  var st = custState();
  var n = 0;
  function push(sg, d, lag) {
    if (!custStoreById(storeId) && !st.rep[storeId]) return;
    d = _custPad(st, sg, d);
    if (!d) return;
    st.pending.push({ day: custNowDay(), storeId: storeId, seg: sg, delta: Math.round(d * 100) / 100, left: Math.max(1, Math.round(lag || CUST_SEG_LAG[sg])), kind: kind || '' });
    n++;
  }
  if (seg) {
    var d1 = (typeof delta === 'number') ? delta : ((kind && CUST_IMPACT[kind]) ? CUST_IMPACT[kind][seg] : 0);
    push(seg, d1, lagDays);
  } else if (kind && CUST_IMPACT[kind]) {
    var row = CUST_IMPACT[kind];
    for (var k = 0; k < CUST_SEGS.length; k++) push(CUST_SEGS[k], row[CUST_SEGS[k]], lagDays);
  } else if (typeof delta === 'number') {
    for (var m = 0; m < CUST_SEGS.length; m++) push(CUST_SEGS[m], delta, lagDays);
  }
  return n;
}
/* 记一笔投诉流水（稿 §5.3）：上限 300 条，超限丢最旧 */
function custAddComplaint(storeId, seg, kind, day, refId) {
  var st = custState();
  st.seq++;
  var c = { id: 'C' + st.seq, day: (typeof day === 'number') ? day : custNowDay(), storeId: storeId, seg: seg, kind: kind || '差评', handled: false, handledDay: 0, escalated: false, ref: refId || '' };
  _custComplaintGradeInit(c); // v2.46：按要紧程度定跟进期限
  st.complaints.unshift(c);
  if (st.complaints.length > CUST_COMPLAINT_CAP) st.complaints.length = CUST_COMPLAINT_CAP;
  // v1.6 沉浸感 #11：重大客诉（1 星/卫生/食安/出餐 ≥25 分钟）才弹信，普通差评只进列表（immComplaintLetter 内判重大 + 每店每天 1 封）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immComplaintLetter === 'function') immComplaintLetter(c.id); } catch (e) {}
  return c;
}
/* 差评处理（稿 §6.4）：action 'reply' 免费止跌标记；'coupon' 致歉补券（¥15–30，
 * 走 GAME.mut.money.spend）并按影响矩阵「已回复」行只回补出事的那一层（进 pending）。 */
function custHandleComplaint(id, action, couponAmt) {
  var st = custState();
  var c = null;
  for (var i = 0; i < st.complaints.length; i++) if (st.complaints[i].id === id) { c = st.complaints[i]; break; }
  if (!c || c.handled) return false;
  if (action === 'coupon') {
    var amt = _custClamp(Math.round(couponAmt || CUST_COUPON_DEFAULT), CUST_COUPON_MIN, CUST_COUPON_MAX);
    var spent = true;
    try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') spent = GAME.mut.money.spend(amt, '致歉补券'); } catch (e) {}
    if (!spent) return false; // 扣款失败（现金不足）：不标记已补券、不回补，避免账实不符
    c.coupon = amt;
    c.handled = true; c.handledDay = custNowDay(); c.action = 'coupon'; _custComplaintAfterHandle(c);
    /* 回补只走补券（稿 §6.4：回复免费止跌、补券才回补进 pending） */
    custAddImpulse(c.storeId, c.seg, CUST_IMPACT.replied[c.seg], CUST_SEG_LAG[c.seg], 'replied');
  } else {
    c.handled = true; c.handledDay = custNowDay(); c.action = 'reply'; _custComplaintAfterHandle(c);
  }
  try { if (typeof GAME !== 'undefined' && GAME.emit) GAME.emit('customers', { type: 'handleComplaint', id: id }); } catch (e) {}
  return true;
}
/* 调价标记（稿 §4.2 价格信号 + §4.4 涨价 / 降价行）：门店调价动作由拼接方调用 */
function custNotePriceChange(storeId, dir) {
  var st = custState();
  st.priceFx[storeId] = { dir: dir === 'down' ? 'down' : 'up', until: custNowDay() + CUST_PRICE_FX_DAYS };
  custAddImpulse(storeId, null, null, null, dir === 'down' ? 'priceDown' : 'priceUp');
}
/* 上新标记（稿 §4.2 新鲜感信号）：菜品域二期自动调用，一期可由拼接方在上新动作处调用 */
function custNoteNewDish(storeId) {
  var st = custState();
  st.freshFx[storeId] = { until: custNowDay() + CUST_FRESH_DAYS };
}
/* 定向营销（稿 §6.1）：真实现见下方 custApplyCampaign(storeId, seg)；
 * 无参调用由真实现首行守卫恒返回 false，不再另留同名桩（v2.82 同名清理：
 * 同名后定义覆盖先定义，桩函数从未生效，只会误导读码）。 */
/* 二期守卫（稿 §5.2 分时段曲线）：一期不实现 */
function custSegCurve() { return null; }

/* ================= 当日信号采集（只读现有域，全部守卫） ================= */
/* 当日平均出餐分钟：读 delivery 订单 timeline（placed → cooked），只统计 day 当天下的单 */
function _custCookAvgMin(storeId, day) {
  var sum = 0, n = 0;
  try {
    var dv = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.delivery : null;
    if (dv && Array.isArray(dv.orders)) {
      for (var i = 0; i < dv.orders.length; i++) {
        var o = dv.orders[i];
        if (!o || o.storeId !== storeId || !o.timeline || o.timeline.placed == null || o.timeline.cooked == null) continue;
        if (Math.floor(o.timeline.placed / 1440) !== day) continue;
        sum += (o.timeline.cooked - o.timeline.placed); n++;
      }
    }
  } catch (e) {}
  return n ? (sum / n) : null;
}
/* 当日流失率：读 SIM 客流状态（f.lost / f.todayArrived），无 SIM 或无数据返回 null */
function _custLostRate(store) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var f = SIM.flowState(store);
      if (f && (f.todayArrived || 0) > 0) return (f.lost || 0) / f.todayArrived;
      if (f && (f.arrived || 0) > 0) return (f.lost || 0) / f.arrived;
    }
  } catch (e) {}
  return null;
}
/* 目标值（稿 §4.2）：由当日真实经营信号算，40–92 */
function custTargetOf(st, store, seg, sig) {
  var t = CUST_TARGET_BASE + (((typeof store.health === 'number') ? store.health : 80) - CUST_TARGET_HEALTH_REF) * CUST_TARGET_HEALTH_W;
  if (sig.cookAvg != null) {
    var cv;
    if (sig.cookAvg <= CUST_COOK_FAST_MIN) cv = CUST_COOK_FAST_VAL;
    else if (sig.cookAvg >= CUST_COOK_SLOW_MIN) cv = CUST_COOK_SLOW_VAL;
    else cv = CUST_COOK_FAST_VAL + (CUST_COOK_SLOW_VAL - CUST_COOK_FAST_VAL) * (sig.cookAvg - CUST_COOK_FAST_MIN) / (CUST_COOK_SLOW_MIN - CUST_COOK_FAST_MIN);
    t += (seg === 'office') ? cv : cv * CUST_COOK_OTHER_W;
  }
  if (sig.lostRate != null && sig.lostRate > CUST_QUEUE_RATE) t += CUST_QUEUE_VAL[seg];
  if (sig.hygieneToday) t += CUST_HYGIENE_TARGET_VAL[seg];
  var pf = st.priceFx[store.id];
  if (pf && custNowDay() <= pf.until) {
    var pt = (pf.dir === 'down') ? CUST_PRICE_DOWN_TARGET : CUST_PRICE_UP_TARGET;
    if (typeof pt[seg] === 'number') t += pt[seg];
  }
  var ff = st.freshFx[store.id];
  if (ff && custNowDay() <= ff.until && typeof CUST_FRESH_TARGET[seg] === 'number') t += CUST_FRESH_TARGET[seg];
  /* v2.32：五处照面分与桌台布局的好恶只进目标值这一处（不另乘客流，防双计）；
   * 未动过的店照面分恒 70、布局照旧，本项为 0，旧口径逐分不变。 */
  t += custJourneyTargetAdj(store, seg);
  t += custSegCampaignTargetAdj(store, seg); // v2.46：正办着的对客活动只抬这类客人的印象目标一处
  return _custClamp(t, CUST_TARGET_MIN, CUST_TARGET_MAX);
}

/* ================= 配送差评旁路汇入（稿 §5.3，不双算） ================= */
/* 扫描 delivery 台账新增签收单：评分 ≤2 → 按下单时段归层记投诉 + 该层 −2 冲击。
 * 只读 GAME.state.delivery.ledger（台账只追加，id 'D<n>' 递增，用 _delivSeen 水位去重）；
 * 复购率 / 健康 / 台账 rating 三笔账一字不动。归层：周末→家庭；工作日午市→上班族；
 * 晚市及夜宵→学生；其余→上班族（暂定）；游客不点外卖，不归游客。 */
function _custDelivSeg(day, placedAbs) {
  var wd = -1;
  try { if (typeof gameWeekday === 'function') wd = gameWeekday(day); } catch (e) {}
  if (wd === 0 || wd === 6) return 'family';
  var hour = (typeof placedAbs === 'number') ? Math.floor((placedAbs % 1440) / 60) : 12;
  if (hour >= 11 && hour < 14) return 'office';
  if (hour >= 17 || hour < 5) return 'student';
  return 'office';
}
function _custScanDelivery(st, day) {
  try {
    var dv = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.delivery : null;
    if (!dv || !Array.isArray(dv.ledger)) return;
    var placedById = {};
    if (Array.isArray(dv.orders)) for (var j = 0; j < dv.orders.length; j++) { var oo = dv.orders[j]; if (oo && oo.timeline) placedById[oo.id] = oo.timeline.placed; }
    for (var i = 0; i < dv.ledger.length; i++) {
      var le = dv.ledger[i];
      if (!le || le.state !== 'signed' || typeof le.rating !== 'number' || le.rating > CUST_DELIV_BAD_RATING) continue;
      var num = parseInt(String(le.id || '').replace(/^D/, ''), 10);
      if (isNaN(num) || num <= st._delivSeen) continue;
      st._delivSeen = num;
      if (!st.rep[le.storeId]) continue;
      var seg = _custDelivSeg(le.day || day, placedById[le.id]);
      custAddComplaint(le.storeId, seg, '配送差评', le.day || day, le.id);
      custAddImpulse(le.storeId, seg, CUST_DELIV_BAD_VAL, CUST_SEG_LAG[seg], 'delivBad');
    }
  } catch (e) {}
}

/* ================= 评价生成（稿 §5.4） ================= */
var CUST_REVIEW_TXT = {
  slowCook: ['等了好久才上菜，午休时间都快没了。', '出餐太慢了，隔壁桌都吃完走了。'],
  queue: ['排队排到门外，前面还有十几桌，果断走了。', '等位太久了，带孩子实在耗不起。'],
  hygiene: ['桌面没擦干净，餐具也有点油，希望店里重视卫生。', '地上有点滑，环境卫生要跟上啊。'],
  good: ['出餐快，味道稳，公司楼下就认这家了。', '新菜很惊喜，已经推荐给同学了。', '带爸妈来吃的，分量足，环境也干净，会再来。', '路过进来试试，果然名不虚传，排队也值。'],
};
function _custGenReviews(st, store, sig, day) {
  try {
    if (typeof BIZ === 'undefined' || !BIZ || !Array.isArray(BIZ.reviews)) return;
    var rng = _custRng(_custHash(store.id + ':' + day) + 77);
    var cands = [];
    if (sig.cookAvg != null && sig.cookAvg >= CUST_IMPACT_SLOW_COOK_MIN) cands.push({ k: 'slowCook', w: Math.abs(CUST_IMPACT.slowCook.office), stars: 2 });
    if (sig.lostRate != null && sig.lostRate > CUST_IMPACT_QUEUE_RATE) cands.push({ k: 'queue', w: Math.abs(CUST_IMPACT.queue.tourist), stars: 2 });
    if (sig.hygieneToday) cands.push({ k: 'hygiene', w: Math.abs(CUST_IMPACT.hygiene.family), stars: 1 });
    var rep = custWeightedRep(store, st);
    if (rep >= 72) cands.push({ k: 'good', w: 5, stars: 5 });
    if (!cands.length) return;
    cands.sort(function (a, b) { return b.w - a.w; });
    var made = 0;
    for (var i = 0; i < cands.length && made < 2; i++) {
      if (made > 0 && rng() > 0.3) break;
      if (cands[i].w < CUST_REVIEW_SIGNAL_MIN && cands[i].k !== 'good') continue;
      var txts = CUST_REVIEW_TXT[cands[i].k];
      var txt = txts[Math.floor(rng() * txts.length) % txts.length];
      BIZ.reviews.unshift([store.name, cands[i].stars, txt, (rng() > 0.5 ? '大众点评' : '美团') + ' · 刚刚', false]);
      made++;
    }
    if (BIZ.reviews.length > CUST_REVIEW_CAP) BIZ.reviews.length = CUST_REVIEW_CAP;
  } catch (e) {}
}
/* 阶段 2 日统计优先（SIMV2-STAGE2-SPEC §3.4）：有逐客日统计时读它的流失率，
 * 无日统计时回退现有 _custLostRate 估算（流失率口径一致：当日流失 / 当日到店）。 */
function _custDayStatsLostRate(storeId, day) {
  try {
    var c2 = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.sim2) ? GAME.state.sim2.cust : null;
    var ds = c2 && c2.dayStats && c2.dayStats[day] && c2.dayStats[day][storeId];
    if (ds) {
      var arr = 0, lost = 0, k;
      if (typeof ds.arrived === 'number') arr = ds.arrived;
      else if (ds.arrivedBySeg) { for (k in ds.arrivedBySeg) arr += ds.arrivedBySeg[k] || 0; }
      if (typeof ds.lost === 'number') lost = ds.lost;
      else if (ds.lostBySeg) { for (k in ds.lostBySeg) lost += ds.lostBySeg[k] || 0; }
      if (arr > 0) return lost / arr;
    }
  } catch (e) {}
  return null;
}

/* 新店补种（稿 §4.3：品牌该层口碑 ×0.9，钳 30–92）——日界与开业共用同一口径。
 * v2.8：此前只在日界 _custDayStep 里补种，新店开业首日 rep 缺条目、首日口碑按
 * 公式现算（custRepOf 回退初值），与次日界补种值不一致；现开业当天即补种
 * （expand.js completePlan 在 addMany 后调用），首日即按真实值算。
 * 只补缺条目的店，已有条目原样不动；返回补种店数。 */
function custSeedNewStores(st) {
  st = st || custState();
  var list = custStoreList();
  var n = 0;
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s || s.id == null || st.rep[s.id]) continue;
    st.mix[s.id] = custMixOf(s);
    var br = {};
    for (var b = 0; b < CUST_SEGS.length; b++) { var bs = CUST_SEGS[b]; br[bs] = _custClamp(Math.round(custBrandRep(bs, st) * CUST_NEW_STORE_BRAND_W), CUST_INIT_MIN, CUST_INIT_MAX); }
    st.rep[s.id] = br;
    n++;
  }
  return n;
}
/* ================= 日推进（稿 §4.2 / §5.3）：GAME.on('time') 按 day 去重 ================= */
function custDayTick(day) {
  if (typeof day !== 'number') day = custNowDay();
  var st = custState();
  if (typeof st._day !== 'number') st._day = day;
  if (day <= st._day) return;
  var from = st._day;
  st._day = day;
  for (var d = from + 1; d <= day; d++) _custDayStep(st, d - 1, d);
  // v1.6 沉浸感 #2：投诉升级后扫一遍差评发酵请示（同店 3 日内未处理 ≥3 条才入队，去重在 immEnqueue）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immAskScan === 'function') immAskScan(day); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME.emit) GAME.emit('customers', { type: 'day', day: day }); } catch (e) {}
}
/* 结算 endedDay、进入 newDay 的一步：信号 → 事件冲击 → pending 摊开 → 目标靠拢 → 评价 → 统计 */
function _custDayStep(st, endedDay, newDay) {
  var list = custStoreList();
  var i, s;
  /* 新出现的店补种子（稿 §4.3，口径见 custSeedNewStores；开业当天已补种的此处跳过） */
  custSeedNewStores(st);
  _custScanDelivery(st, endedDay);
  /* 投诉超 48 小时未处理：追加 −1 + 客服待办（稿 §5.3，XTASK 形状 {name,dept,owner,due,pr}） */
  for (i = 0; i < st.complaints.length; i++) {
    var c = st.complaints[i];
    if (c.handled || c.escalated || (endedDay - c.day) < CUST_ESCALATE_DAYS) continue;
    c.escalated = true;
    custAddImpulse(c.storeId, c.seg, CUST_ESCALATE_VAL, CUST_SEG_LAG[c.seg], 'badReview');
    try {
      var tk = (GAME.state.cross && GAME.state.cross.task) || null;
      if (Array.isArray(tk)) {
        var sname = (custStoreById(c.storeId) || {}).name || '门店';
        tk.unshift({ name: '跟进未处理投诉：' + sname + '（' + CUST_SEG_LABEL[c.seg] + '顾客）', dept: '客户服务中心', owner: '客服主管', due: newDay + 1, pr: 0 });
      }
    } catch (e) {}
  }
  /* 每店信号 + 矩阵事件冲击（稿 §4.4 的自动触发行） */
  var sigByStore = {};
  for (i = 0; i < list.length; i++) {
    s = list[i];
    if (!s || s.id == null || !st.rep[s.id]) continue;
    var dsLost = _custDayStatsLostRate(s.id, endedDay);
    /* SIM V2 阶段 3（§3.4）：出餐信号优先读员工域日统计 cookAvgMin（全渠道
     * fulfilMin 均值）；无员工日统计时回退现行 _custCookAvgMin（配送订单时间线，
     * 仅外卖单）。阈值 / 冲击矩阵 / 去重铁律一字不动。 */
    var _emp3CookAvg = null;
    try { if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3CookAvgMin === 'function') _emp3CookAvg = emp3CookAvgMin(s.id, endedDay); } catch (e) {}
    var sig = { cookAvg: (_emp3CookAvg != null ? _emp3CookAvg : _custCookAvgMin(s.id, endedDay)), lostRate: (dsLost != null ? dsLost : _custLostRate(s)), hygieneToday: false };
    for (var h = 0; h < st.complaints.length; h++) {
      var hc = st.complaints[h];
      if (hc.storeId === s.id && hc.day === endedDay && (hc.kind === '卫生投诉' || hc.kind === '食安投诉')) { sig.hygieneToday = true; break; }
    }
    sigByStore[s.id] = sig;
    /* v2.32 顾客旅程日结：照面分向当日实况靠拢、昨日排队/翻台落账、叫号与
     * 熟客招呼的日费真扣（扣不出就停掉该项，不欠账）。在目标靠拢之前跑，
     * 当日照面分即影响当日口碑目标。 */
    _custJourneyDayStep(st, s, endedDay, sig);
    /* v2.5 监管触发源最小前置：居民区门店油烟 / 噪音投诉、新菜宣传期宣传不符投诉。
     * 只补产生条件：每店每日每类至多 1 条，种子判定，快进与逐日一致。 */
    if (custZoneCat(s.zone) === '居民区' && typeof s.health === 'number' && s.health < CUST_SMOKE_HEALTH_LINE) {
      var _smkR = _custRng(_custHash(s.id + ':' + endedDay + ':smoke'))();
      if (_smkR < CUST_SMOKE_DAILY_CHANCE) {
        var _smkDup = false;
        for (var _si = 0; _si < st.complaints.length; _si++) { var _sc = st.complaints[_si]; if (_sc && _sc.storeId === s.id && _sc.day === endedDay && (_sc.kind === '油烟投诉' || _sc.kind === '噪音投诉')) { _smkDup = true; break; } }
        if (!_smkDup) custAddComplaint(s.id, 'family', _smkR < CUST_SMOKE_DAILY_CHANCE / 2 ? '油烟投诉' : '噪音投诉', endedDay);
      }
    }
    var _ff = st.freshFx[s.id];
    if (_ff && endedDay <= _ff.until) {
      if (_custRng(_custHash(s.id + ':' + endedDay + ':ad'))() < CUST_AD_CLAIM_DAILY_CHANCE) {
        var _adDup = false;
        for (var _ai = 0; _ai < st.complaints.length; _ai++) { var _ac = st.complaints[_ai]; if (_ac && _ac.storeId === s.id && _ac.day === endedDay && _ac.kind === '宣传不符投诉') { _adDup = true; break; } }
        if (!_adDup) custAddComplaint(s.id, 'office', '宣传不符投诉', endedDay);
      }
    }
    if (sig.cookAvg != null && sig.cookAvg >= CUST_IMPACT_SLOW_COOK_MIN) custAddImpulse(s.id, null, null, null, 'slowCook');
    if (sig.lostRate != null && sig.lostRate > CUST_IMPACT_QUEUE_RATE) {
      /* 阶段 2 去重（§3.4）：日界交接（sim.js _onDayBoundary 开头）与本处扫描是
       * 同一信号的两处读数；任一处发了，另一处须查 pending 去重
       * （同一店同一日 queue 冲击最多一条）。 */
      var _qDup = false;
      for (var _qi = 0; _qi < st.pending.length; _qi++) { var _qp = st.pending[_qi]; if (_qp.storeId === s.id && _qp.kind === 'queue' && _qp.day === newDay) { _qDup = true; break; } }
      if (!_qDup) custAddImpulse(s.id, null, null, null, 'queue');
    }
    if (sig.hygieneToday) custAddImpulse(s.id, null, null, null, 'hygiene');
  }
  /* pending 摊开：每条按剩余天数均摊，单店单层单日合计钳制 −8…+5（稿 §4.4） */
  var applied = {};
  var rest = [];
  for (i = 0; i < st.pending.length; i++) {
    var p = st.pending[i];
    var portion = p.delta / Math.max(1, p.left);
    p.delta = Math.round((p.delta - portion) * 100) / 100;
    p.left -= 1;
    var key = p.storeId + '|' + p.seg;
    applied[key] = (applied[key] || 0) + portion;
    if (p.left > 0) rest.push(p);
  }
  st.pending = rest;
  for (var key2 in applied) {
    var parts = key2.split('|');
    var sid = isNaN(+parts[0]) ? parts[0] : +parts[0];
    if (!st.rep[sid]) continue;
    st.rep[sid][parts[1]] = _custClamp(st.rep[sid][parts[1]] + _custClamp(applied[key2], CUST_DAILY_IMPACT_MIN, CUST_DAILY_IMPACT_MAX), CUST_REP_MIN, CUST_REP_MAX);
  }
  /* 目标值靠拢（涨慢跌快）+ 评价生成 + 当日分层客流统计 */
  var bySeg = { office: 0, student: 0, family: 0, tourist: 0 };
  for (i = 0; i < list.length; i++) {
    s = list[i];
    if (!s || s.id == null || !st.rep[s.id]) continue;
    var sg = sigByStore[s.id] || { cookAvg: null, lostRate: null, hygieneToday: false };
    for (var k = 0; k < CUST_SEGS.length; k++) {
      var seg = CUST_SEGS[k];
      var target = custTargetOf(st, s, seg, sg);
      var cur = st.rep[s.id][seg];
      var kk = (target >= cur) ? CUST_K_UP : CUST_K_DOWN;
      st.rep[s.id][seg] = _custClamp(cur + (target - cur) * kk, CUST_REP_MIN, CUST_REP_MAX);
    }
    _custGenReviews(st, s, sg, endedDay);
    var traffic = 0;
    try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.expectedTraffic === 'function') traffic = SIM.expectedTraffic(s, newDay) || 0; } catch (e) { traffic = 0; }
    if (!(traffic > 0)) traffic = (s.seats || 40) * 4.5;
    var mx = st.mix[s.id] || custMixOf(s);
    for (var t = 0; t < CUST_SEGS.length; t++) bySeg[CUST_SEGS[t]] += Math.round(traffic * (mx[CUST_SEGS[t]] || 0));
  }
  st.stats.todayBySeg = bySeg;
  st.stats._day = newDay;
}

/* ================= v2.32 顾客旅程：排队叫号 / 桌台周转 / 五处照面 / 熟客 =================
 * 状态挂 st.journey.stores[storeId]（随 customers 域整体进存档，格式仍为 1）。
 * 条目懒建：排队峰值观测（cust2 每切片报数）或玩家第一次动手时建；
 * 只读展示（custJourneyData）不建条目、不写状态。
 * 真账通道各走一处（见参数区注释），流失/结账/营收仍由逐客推进产生，
 * 本节不另记一笔客人、不另发一笔钱（费用走 money.spend/earn 真扣真退）。 */
/* 这家店现在是什么摆法（v2.39 一套口径）：设计过的店看家具摆放，
 * 没设计过的看旅程摆桌；都没有就是照旧摆。只读，不写状态。 */
function custJourneyLayoutOf(store) {
  if (store && store.design && CUSTJ_FURNITURE_LAYOUT[store.design.furniture]) {
    return CUSTJ_FURNITURE_LAYOUT[store.design.furniture];
  }
  var j = store ? _custJourneyPeek(store.id) : null;
  return (j && CUSTJ_LAYOUTS[j.layout]) ? j.layout : 'standard';
}
/* 选某种家具摆放时一桌大概坐多久（设计店面报价用，与旅程同一张表） */
function custJourneyFurnitureMealMin(furniture) {
  var layout = CUSTJ_FURNITURE_LAYOUT[furniture];
  return layout ? CUSTJ_LAYOUTS[layout].mealMin : null;
}
/* 旧档迁移/懒补齐：设计过的店若旅程摆桌还停在旧样子，把摆桌记到
 * 新样子上（座位基数与加桌净数跟着新样子重新起算），效果只算一遍。
 * 只在两处对不上时动一次，对齐后不再反复改。 */
function _custJourneySyncLayout(store, j) {
  if (!store || !j || !store.design || !CUSTJ_FURNITURE_LAYOUT[store.design.furniture]) return false;
  var mapped = CUSTJ_FURNITURE_LAYOUT[store.design.furniture];
  if (j.layout === mapped) return false;
  j.layout = mapped;
  if (typeof store.seats === 'number' && store.seats > 0) j.baseSeats = store.seats;
  j.tablesNet = 0;
  j.note = '店面已经按新样子摆好，桌子摆法跟着新样子走。';
  return true;
}
function _custJourneyBlank(store) {
  var touch = {}, touchLast = {};
  for (var i = 0; i < CUSTJ_TOUCHES.length; i++) { touch[CUSTJ_TOUCHES[i]] = CUSTJ_TOUCH_BASE; touchLast[CUSTJ_TOUCHES[i]] = -10000; }
  return {
    queueLevel: 0,
    layout: (store && store.design && CUSTJ_FURNITURE_LAYOUT[store.design.furniture]) || 'standard',
    baseSeats: (store && typeof store.seats === 'number' && store.seats > 0) ? store.seats : 40,
    tablesNet: 0, touch: touch, touchLast: touchLast,
    layoutLast: -10000, treatLast: -10000, greet: false,
    regularShare: null, regularDay: -1,
    peakQueue: 0, peakDay: -1, spentTotal: 0, dailyCostLast: 0, note: '', history: [],
  };
}
function _custJourneyEnsure(st) {
  if (!st.journey || typeof st.journey !== 'object') st.journey = { stores: {} };
  if (!st.journey.stores || typeof st.journey.stores !== 'object') st.journey.stores = {};
  for (var id in st.journey.stores) {
    var j = st.journey.stores[id];
    if (!j || typeof j !== 'object') { st.journey.stores[id] = _custJourneyBlank(custStoreById(isNaN(+id) ? id : +id)); continue; }
    var blank = _custJourneyBlank(custStoreById(isNaN(+id) ? id : +id));
    for (var k in blank) if (j[k] === undefined) j[k] = blank[k];
    if (!j.touch || typeof j.touch !== 'object') j.touch = blank.touch;
    if (!j.touchLast || typeof j.touchLast !== 'object') j.touchLast = blank.touchLast;
    for (var t = 0; t < CUSTJ_TOUCHES.length; t++) {
      if (typeof j.touch[CUSTJ_TOUCHES[t]] !== 'number') j.touch[CUSTJ_TOUCHES[t]] = CUSTJ_TOUCH_BASE;
      if (typeof j.touchLast[CUSTJ_TOUCHES[t]] !== 'number') j.touchLast[CUSTJ_TOUCHES[t]] = -10000;
    }
    if (!CUSTJ_QUEUE[j.queueLevel]) j.queueLevel = 0;
    if (!CUSTJ_LAYOUTS[j.layout]) j.layout = 'standard';
    if (!Array.isArray(j.history)) j.history = [];
    _custJourneySyncLayout(custStoreById(isNaN(+id) ? id : +id), j); // v2.39 摆法一套：旧摆桌跟新样子对齐
  }
  return st.journey;
}
/* 只读窥视（热路径用）：不建条目、不触发懒种子 */
function _custJourneyPeek(storeId) {
  var st = _custPeek();
  if (!st || !st.journey || !st.journey.stores) return null;
  return st.journey.stores[storeId] || null;
}
function custJourneyOf(store) {
  if (!store || store.id == null) return null;
  var st = custState();
  if (!st.journey.stores[store.id]) st.journey.stores[store.id] = _custJourneyBlank(store);
  _custJourneySyncLayout(store, st.journey.stores[store.id]); // v2.39 摆法一套：旧摆桌跟新样子对齐
  return st.journey.stores[store.id];
}
/* 熟客占比：会员在客人中的份量，按这家店的客层构成加权会员占比
 * （member 域 sel.memberShare 优先，未加载时回退 customers.members.bySeg，
 * 与宽容垫同一数据源）。只在展示/动作/日结时算，热路径读缓存值。 */
function custJourneyRegularShare(store) {
  if (!store) return 0;
  var st = _custPeek();
  var mix = custMixOfStore(store, st);
  var sum = 0;
  for (var i = 0; i < CUST_SEGS.length; i++) {
    var seg = CUST_SEGS[i], share = null;
    try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.memberShare === 'function') share = GAME.sel.memberShare(store.id, seg); } catch (e) { share = null; }
    if (typeof share !== 'number') share = (st && st.members && st.members.bySeg && typeof st.members.bySeg[seg] === 'number') ? st.members.bySeg[seg] : CUST_MEMBER_BY_SEG[seg];
    sum += (mix[seg] || 0) * share;
  }
  return _custClamp(sum, 0, 1);
}
/* ---- 热路径因子（cust2 / sim 调用，只读窥视，未动过的店恒为中性值） ---- */
function custJourneyPatienceFactor(store) {
  var j = store ? _custJourneyPeek(store.id) : null;
  return j ? CUSTJ_QUEUE[j.queueLevel].patience : 1;
}
function custJourneyQueueRatioFactor(store) {
  var j = store ? _custJourneyPeek(store.id) : null;
  return j ? CUSTJ_QUEUE[j.queueLevel].queueRatio : 1;
}
function custJourneyDemandFactor(store) {
  var j = store ? _custJourneyPeek(store.id) : null;
  if (!j || !j.greet || typeof j.regularShare !== 'number') return 1;
  return 1 + j.regularShare * CUSTJ_GREET_LIFT;
}
function custJourneyMealMin(store) {
  /* v2.39 一套摆法：设计过的店按家具摆放算用餐时长，哪怕还没打开过
   * 旅程页；没设计过的照旧看旅程摆桌。 */
  return CUSTJ_LAYOUTS[custJourneyLayoutOf(store)].mealMin;
}
/* 口碑目标修正：照面平均分（常态 70 为零点）+ 摆法客层好恶，只进目标一处。
 * 摆法好恶按 v2.39 一套口径取有效摆法（设计过的店看家具摆放），与家具
 * 本身的来客/客单不叠加第二遍好恶。没建过旅程条目的店照面分按常态
 * （修正 0），但设计过的店摆法好恶照样算——桌子已经那样摆了。 */
function custJourneyTargetAdj(store, seg) {
  var j = store ? _custJourneyPeek(store.id) : null;
  var designed = !!(store && store.design && CUSTJ_FURNITURE_LAYOUT[store.design.furniture]);
  if (!j && !designed) return 0;
  var adj = 0;
  if (j) {
    var sum = 0;
    for (var i = 0; i < CUSTJ_TOUCHES.length; i++) sum += (typeof j.touch[CUSTJ_TOUCHES[i]] === 'number' ? j.touch[CUSTJ_TOUCHES[i]] : CUSTJ_TOUCH_BASE);
    var avg = sum / CUSTJ_TOUCHES.length;
    adj = _custClamp((avg - CUSTJ_TOUCH_BASE) * CUSTJ_TOUCH_TARGET_W, -CUSTJ_TOUCH_TARGET_CAP, CUSTJ_TOUCH_TARGET_CAP);
    adj *= (CUSTJ_TOUCH_SEG_W[seg] || 1);
  }
  adj += (CUSTJ_LAYOUTS[custJourneyLayoutOf(store)].adj[seg] || 0);
  return adj;
}
/* 排队峰值观测：cust2 建候选集时每切片报一次门口人数（真观测，不估算） */
function custJourneyNoteQueue(store, queue, day) {
  if (!store || store.id == null || typeof queue !== 'number') return;
  if (typeof day !== 'number') day = custNowDay();
  /* 热路径：条目已在就直接更新，不走 custState 全量补齐（每店每切片一次） */
  var j = _custJourneyPeek(store.id) || custJourneyOf(store);
  if (!j) return;
  if (j.peakDay !== day) { j.peakDay = day; j.peakQueue = queue; }
  else if (queue > j.peakQueue) j.peakQueue = queue;
}
function _custJourneySpend(j, amount, why) {
  if (!(amount > 0)) return true;
  var ok = false;
  try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') ok = GAME.mut.money.spend(amount, why); } catch (e) { ok = false; }
  if (ok && j) j.spentTotal += amount;
  return ok;
}
function _custJourneyFail(reason) { return { ok: false, reason: reason }; }
function _custJourneyStore(storeId) {
  var s = custStoreById(storeId);
  if (!s && typeof storeId === 'string' && !isNaN(+storeId)) s = custStoreById(+storeId);
  return s;
}
/* ---- 动作（全部真扣钱，扣不出不生效） ---- */
function custJourneySetQueue(storeId, level) {
  var s = _custJourneyStore(storeId);
  if (!s) return _custJourneyFail('没找到这家店。');
  level = Math.round(+level || 0);
  if (!CUSTJ_QUEUE[level]) return _custJourneyFail('这个排队法子店里用不了。');
  var j = custJourneyOf(s);
  if (level === j.queueLevel) return _custJourneyFail('店里已经是这个排队法子了。');
  var cost = Math.max(0, CUSTJ_QUEUE[level].setup - CUSTJ_QUEUE[j.queueLevel].setup);
  if (cost > 0 && !_custJourneySpend(j, cost, '门店排队叫号 ' + s.name)) return _custJourneyFail('现金不够，叫号的事先放一放。');
  j.queueLevel = level; j.note = '';
  return { ok: true, cost: cost, level: level, daily: CUSTJ_QUEUE[level].daily };
}
function custJourneyTables(storeId, delta) {
  var s = _custJourneyStore(storeId);
  if (!s) return _custJourneyFail('没找到这家店。');
  delta = Math.round(+delta || 0);
  if (!delta || Math.abs(delta) > 3) return _custJourneyFail('一次最多增减三张桌。');
  var j = custJourneyOf(s);
  var seats = (typeof s.seats === 'number' && s.seats > 0) ? s.seats : 40;
  var after = seats + delta * CUSTJ_SEATS_PER_TABLE;
  var cap = Math.min(CUSTJ_SEATS_MAX, Math.ceil(j.baseSeats * CUSTJ_SEATS_GROWTH));
  if (delta > 0 && after > cap) return _custJourneyFail('铺面就这么大，桌子再加就转不开身了。');
  if (delta < 0 && after < CUSTJ_SEATS_MIN) return _custJourneyFail('桌子再撤，客人来了没地方坐。');
  var cost = 0, refund = 0;
  if (delta > 0) {
    cost = delta * CUSTJ_TABLE_ADD_COST;
    if (!_custJourneySpend(j, cost, '门店加桌 ' + s.name)) return _custJourneyFail('现金不够，加桌的事先放一放。');
  } else {
    refund = -delta * CUSTJ_TABLE_REMOVE_REFUND;
    try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') GAME.mut.money.earn(refund, '门店撤桌回收 ' + s.name); } catch (e) {}
    j.spentTotal -= refund;
  }
  s.seats = after; /* 座位容量与需求基数同源，改一处两处都真 */
  j.tablesNet += delta; j.note = '';
  return { ok: true, cost: cost, refund: refund, seats: after, tables: Math.round(after / CUSTJ_SEATS_PER_TABLE) };
}
function custJourneyLayoutCost(store) { return CUSTJ_LAYOUTS.compact.cost + Math.round((store.seats || 40) * 10); }
function custJourneySetLayout(storeId, layout) {
  var s = _custJourneyStore(storeId);
  if (!s) return _custJourneyFail('没找到这家店。');
  if (!CUSTJ_LAYOUTS[layout]) return _custJourneyFail('这个摆法店里摆不下。');
  var j = custJourneyOf(s);
  if (layout === custJourneyLayoutOf(s)) return _custJourneyFail('店里已经是这个摆法了。');
  var left = CUSTJ_LAYOUT_COOLDOWN - (custNowDay() - j.layoutLast);
  if (left > 0) return _custJourneyFail('刚折腾过摆桌，店员还没顺手，再等 ' + left + ' 天。');
  var cost = custJourneyLayoutCost(s);
  if (!_custJourneySpend(j, cost, '门店改摆桌 ' + s.name)) return _custJourneyFail('现金不够，改摆桌的事先放一放。');
  j.layout = layout; j.layoutLast = custNowDay(); j.note = '';
  /* v2.39 一套摆法：设计过的店在这里改摆桌，家具摆放跟着一起换，
   * 座位按新旧疏密同比例增减（钳在座位上下限内）；来客与每桌花费
   * 随新家具走，设计页看到的也是这个摆法，不再两处各记一套。 */
  var furniture = null, seats = (typeof s.seats === 'number' && s.seats > 0) ? s.seats : null;
  if (s.design && CUSTJ_FURNITURE_LAYOUT[s.design.furniture]) {
    var oldFurniture = s.design.furniture;
    furniture = CUSTJ_LAYOUT_FURNITURE[layout];
    s.design.furniture = furniture;
    try {
      var table = (typeof STOREOPS_PARAMS !== 'undefined' && STOREOPS_PARAMS) ? STOREOPS_PARAMS.designFurniture : null;
      var oldD = table && table[oldFurniture] ? table[oldFurniture].density : null;
      var newD = table && table[furniture] ? table[furniture].density : null;
      if (seats && oldD > 0 && newD > 0) {
        seats = _custClamp(Math.round(seats * newD / oldD), CUSTJ_SEATS_MIN, CUSTJ_SEATS_MAX);
        s.seats = seats;
        j.baseSeats = seats; j.tablesNet = 0; // 新摆法下座位重新起算，加桌上限跟着新样子
      }
    } catch (e) {}
  }
  return { ok: true, cost: cost, layout: layout, mealMin: CUSTJ_LAYOUTS[layout].mealMin, furniture: furniture, seats: seats };
}
function custJourneyTouchCost(store) { return CUSTJ_TOUCH_COST_BASE + Math.round((store.seats || 40) * CUSTJ_TOUCH_COST_SEAT); }
function custJourneyTrainTouch(storeId, touch) {
  var s = _custJourneyStore(storeId);
  if (!s) return _custJourneyFail('没找到这家店。');
  if (CUSTJ_TOUCHES.indexOf(touch) < 0) return _custJourneyFail('没这一处照面。');
  var j = custJourneyOf(s);
  var left = CUSTJ_TOUCH_COOLDOWN - (custNowDay() - j.touchLast[touch]);
  if (left > 0) return _custJourneyFail('这处刚练过，再等 ' + left + ' 天再练。');
  if (j.touch[touch] >= CUSTJ_TOUCH_CAP) return _custJourneyFail('这处已经练到头了，客人挑不出毛病。');
  var cost = custJourneyTouchCost(s);
  if (!_custJourneySpend(j, cost, '门店练服务 ' + s.name)) return _custJourneyFail('现金不够，练服务的事先放一放。');
  j.touch[touch] = Math.min(CUSTJ_TOUCH_CAP, j.touch[touch] + CUSTJ_TOUCH_GAIN);
  j.touchLast[touch] = custNowDay(); j.note = '';
  return { ok: true, cost: cost, touch: touch, score: j.touch[touch] };
}
function custJourneySetGreet(storeId, on) {
  var s = _custJourneyStore(storeId);
  if (!s) return _custJourneyFail('没找到这家店。');
  var j = custJourneyOf(s);
  on = !!on;
  if (on === !!j.greet) return _custJourneyFail(on ? '店员已经在认熟客了。' : '店里本来就没在认熟客。');
  var cost = 0;
  if (on) {
    cost = CUSTJ_GREET_SETUP;
    if (!_custJourneySpend(j, cost, '门店认熟客 ' + s.name)) return _custJourneyFail('现金不够，认熟客的事先放一放。');
    j.regularShare = custJourneyRegularShare(s);
    j.regularDay = custNowDay();
  }
  j.greet = on; j.note = '';
  return { ok: true, cost: cost, greet: on, daily: on ? CUSTJ_GREET_DAILY : 0, regularShare: j.regularShare };
}
function custJourneyTreat(storeId) {
  var s = _custJourneyStore(storeId);
  if (!s) return _custJourneyFail('没找到这家店。');
  var j = custJourneyOf(s);
  var left = CUSTJ_TREAT_COOLDOWN - (custNowDay() - j.treatLast);
  if (left > 0) return _custJourneyFail('小菜刚赠过一轮，再等 ' + left + ' 天。');
  var cost = Math.round((s.seats || 40) * CUSTJ_TREAT_SEAT_COST);
  if (!_custJourneySpend(j, cost, '熟客赠小菜 ' + s.name)) return _custJourneyFail('现金不够，赠小菜的事先放一放。');
  j.touch.welcome = Math.min(CUSTJ_TOUCH_CAP, j.touch.welcome + CUSTJ_TREAT_GAIN);
  j.touch.farewell = Math.min(CUSTJ_TOUCH_CAP, j.touch.farewell + CUSTJ_TREAT_GAIN);
  j.treatLast = custNowDay(); j.note = '';
  return { ok: true, cost: cost };
}
/* ---- 日结（_custDayStep 内调用）：照面回落、昨日账落历史、日费真扣 ---- */
function _custJourneyDayStats(day, storeId) {
  try {
    var c2 = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.sim2) ? GAME.state.sim2.cust : null;
    var ds = c2 && c2.dayStats && c2.dayStats[day] && c2.dayStats[day][storeId];
    return ds || null;
  } catch (e) { return null; }
}
function _custJourneySnapshot(j, store, day) {
  var ds = _custJourneyDayStats(day, store.id);
  if (!ds) return null;
  var tables = Math.max(1, Math.round((store.seats || 40) / CUSTJ_SEATS_PER_TABLE));
  var dinePaid = (ds.paidByChannel && typeof ds.paidByChannel.dine === 'number') ? ds.paidByChannel.dine : null;
  var row = {
    day: day, arrived: ds.arrived || 0, paid: ds.paid || 0, dinePaid: dinePaid,
    lost: ds.lost || 0,
    lostWait: (ds.lostReason && ds.lostReason.wait_timeout) || 0,
    lostFull: (ds.lostReason && ds.lostReason.queue_full) || 0,
    waitAvg: (ds.waitN > 0) ? Math.round(ds.waitSumMin / ds.waitN * 10) / 10 : null,
    turnover: (dinePaid != null) ? Math.round(dinePaid / tables * 100) / 100 : null,
    peakQueue: (j.peakDay === day) ? j.peakQueue : null,
  };
  j.history = j.history.filter(function (h) { return h.day !== day; });
  j.history.push(row);
  if (j.history.length > CUSTJ_HISTORY_CAP) j.history = j.history.slice(j.history.length - CUSTJ_HISTORY_CAP);
  return row;
}
function _custJourneyDayStep(st, store, endedDay, sig) {
  var j = _custJourneyPeek(store.id);
  if (!j) return; /* 没观测到排队、玩家也没动过的店：不建条目、不扣钱 */
  for (var i = 0; i < CUSTJ_TOUCHES.length; i++) {
    var k = CUSTJ_TOUCHES[i];
    j.touch[k] = Math.round((j.touch[k] + (CUSTJ_TOUCH_BASE - j.touch[k]) * 0.08) * 10) / 10;
  }
  _custJourneySnapshot(j, store, endedDay);
  var daily = 0;
  if (j.queueLevel > 0) {
    var qd = CUSTJ_QUEUE[j.queueLevel].daily;
    if (_custJourneySpend(j, qd, '门店排队叫号日费 ' + store.name)) daily += qd;
    else { j.queueLevel = 0; j.note = '现金不够，取号叫号先停了，门口又回到现场排队。'; }
  }
  if (j.greet) {
    if (_custJourneySpend(j, CUSTJ_GREET_DAILY, '门店认熟客日费 ' + store.name)) {
      daily += CUSTJ_GREET_DAILY;
      j.regularShare = custJourneyRegularShare(store);
      j.regularDay = endedDay;
    } else { j.greet = false; j.note = '现金不够，认熟客先停了，熟客进门没人招呼了。'; }
  }
  j.dailyCostLast = daily;
}
/* ---- 展示读数（只读，不建条目）：排队/桌台/照面/熟客一店全貌 ---- */
function custJourneyData(storeId) {
  var s = _custJourneyStore(storeId);
  if (!s) return null;
  var day = custNowDay();
  var j = _custJourneyPeek(s.id) || _custJourneyBlank(s);
  var seats = (typeof s.seats === 'number' && s.seats > 0) ? s.seats : 40;
  var tables = Math.max(1, Math.round(seats / CUSTJ_SEATS_PER_TABLE));
  /* v2.39 一套摆法：展示与按钮都看有效摆法（设计过的店看家具摆放） */
  var effLayout = custJourneyLayoutOf(s);
  var mealMin = CUSTJ_LAYOUTS[effLayout].mealMin;
  var furniture = (s.design && CUSTJ_FURNITURE_LAYOUT[s.design.furniture]) ? s.design.furniture : null;
  var furnitureName = null;
  try {
    var _ft = (typeof STOREOPS_PARAMS !== 'undefined' && STOREOPS_PARAMS) ? STOREOPS_PARAMS.designFurniture : null;
    if (furniture && _ft && _ft[furniture]) furnitureName = _ft[furniture].name;
  } catch (e) {}
  var f = null;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') f = SIM.flowState(s); } catch (e) { f = null; }
  var queue = f ? (f.queue || 0) : 0;
  var inStore = f ? ((f.seated || 0) + (f.toCook || 0) + (f.cooking || 0) + (f.ready || 0) + (f.served || 0) + (f.paying || 0)) : 0;
  var ds = _custJourneyDayStats(day, s.id);
  var dinePaid = (ds && ds.paidByChannel && typeof ds.paidByChannel.dine === 'number') ? ds.paidByChannel.dine : null;
  var y = null;
  for (var i = j.history.length - 1; i >= 0; i--) if (j.history[i].day < day) { y = j.history[i]; break; }
  if (!y) {
    var yds = _custJourneyDayStats(day - 1, s.id);
    if (yds) {
      var yDine = (yds.paidByChannel && typeof yds.paidByChannel.dine === 'number') ? yds.paidByChannel.dine : null;
      y = { day: day - 1, arrived: yds.arrived || 0, paid: yds.paid || 0, dinePaid: yDine, lost: yds.lost || 0,
        lostWait: (yds.lostReason && yds.lostReason.wait_timeout) || 0,
        lostFull: (yds.lostReason && yds.lostReason.queue_full) || 0,
        waitAvg: (yds.waitN > 0) ? Math.round(yds.waitSumMin / yds.waitN * 10) / 10 : null,
        turnover: (yDine != null) ? Math.round(yDine / tables * 100) / 100 : null, peakQueue: null };
    }
  }
  var touchAvg = 0;
  for (var t = 0; t < CUSTJ_TOUCHES.length; t++) touchAvg += j.touch[CUSTJ_TOUCHES[t]];
  touchAvg = Math.round(touchAvg / CUSTJ_TOUCHES.length * 10) / 10;
  return {
    storeId: s.id, storeName: s.name, day: day,
    queueLevel: j.queueLevel, queueName: CUSTJ_QUEUE[j.queueLevel].name,
    queue: queue, peakQueue: (j.peakDay === day) ? Math.max(j.peakQueue, queue) : queue,
    waitEstMin: queue > 0 ? Math.max(1, Math.round(queue * mealMin / seats)) : 0,
    calledToday: (dinePaid != null ? dinePaid : (ds ? (ds.paid || 0) : 0)) + inStore,
    missedToday: (ds && ds.lostReason) ? (ds.lostReason.wait_timeout || 0) : 0,
    fullToday: (ds && ds.lostReason) ? (ds.lostReason.queue_full || 0) : 0,
    lostToday: ds ? (ds.lost || 0) : 0, arrivedToday: ds ? (ds.arrived || 0) : 0,
    waitAvgToday: (ds && ds.waitN > 0) ? Math.round(ds.waitSumMin / ds.waitN * 10) / 10 : null,
    seats: seats, tables: tables, tablesNet: j.tablesNet, baseSeats: j.baseSeats,
    layout: effLayout, layoutName: CUSTJ_LAYOUTS[effLayout].name, mealMin: mealMin,
    furniture: furniture, furnitureName: furnitureName,
    turnoverToday: (dinePaid != null) ? Math.round(dinePaid / tables * 100) / 100 : null,
    yesterday: y,
    touch: { welcome: j.touch.welcome, order: j.touch.order, serve: j.touch.serve, pay: j.touch.pay, farewell: j.touch.farewell },
    touchAvg: touchAvg,
    regularShare: (typeof j.regularShare === 'number' && j.regularDay >= day - 1) ? j.regularShare : custJourneyRegularShare(s),
    greet: !!j.greet, note: j.note || '', spentTotal: j.spentTotal, dailyCostLast: j.dailyCostLast,
    costs: {
      queueNext: j.queueLevel < 2 ? Math.max(0, CUSTJ_QUEUE[j.queueLevel + 1].setup - CUSTJ_QUEUE[j.queueLevel].setup) : null,
      queueDaily: CUSTJ_QUEUE[j.queueLevel].daily,
      tableAdd: CUSTJ_TABLE_ADD_COST, tableRemoveRefund: CUSTJ_TABLE_REMOVE_REFUND,
      layout: custJourneyLayoutCost(s), touch: custJourneyTouchCost(s),
      greetSetup: CUSTJ_GREET_SETUP, greetDaily: CUSTJ_GREET_DAILY,
      treat: Math.round(seats * CUSTJ_TREAT_SEAT_COST),
    },
  };
}

/* ================= v2.46 顾客深化二期 =================
 * 一、常来的都是谁 + 对着一类客人办活动；二、投诉跟到底；
 * 三、请常客当体验官。日推进 custDeepDayTick(day) 由集成组接日界，
 * 本节不自挂时钟；同一天重复调用不重复扣钱、不重复发冲击。 */
function _custDeepBlank() {
  return { _day: -1, seq: 0, campaigns: [], tasters: [], reports: [], fixes: [], warnings: [], spentTotal: 0 };
}
function _custDeepEnsure(st) {
  if (!st.deep || typeof st.deep !== 'object') st.deep = _custDeepBlank();
  var d = st.deep, blank = _custDeepBlank();
  for (var k in blank) if (d[k] === undefined) d[k] = blank[k];
  if (!Array.isArray(d.campaigns)) d.campaigns = [];
  if (!Array.isArray(d.tasters)) d.tasters = [];
  if (!Array.isArray(d.reports)) d.reports = [];
  if (!Array.isArray(d.fixes)) d.fixes = [];
  if (!Array.isArray(d.warnings)) d.warnings = [];
  if (typeof d._day !== 'number') d._day = -1;
  if (typeof d.seq !== 'number') d.seq = 0;
  if (typeof d.spentTotal !== 'number') d.spentTotal = 0;
  return d;
}
function _custDeepPeek() {
  var st = _custPeek();
  return (st && st.deep && typeof st.deep === 'object') ? st.deep : null;
}
function _custDeepSpend(amount, why) {
  if (!(amount > 0)) return true;
  var ok = false;
  try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') ok = GAME.mut.money.spend(amount, why); } catch (e) { ok = false; }
  if (ok) { var d = _custDeepPeek(); if (d) d.spentTotal = (d.spentTotal || 0) + amount; }
  return ok;
}
function _custDeepFail(reason) { return { ok: false, reason: reason }; }
function _custDeepTask(name, due) {
  try {
    var tk = (GAME.state.cross && GAME.state.cross.task) || null;
    if (Array.isArray(tk)) tk.unshift({ name: name, dept: '客户服务中心', owner: '客服主管', due: due, pr: 0 });
  } catch (e) {}
}

/* ---- 一、常来的都是谁：频次 / 每单花多少 / 在意什么（读近 7 天真实到店） ---- */
function _custDeepDayStats(day, storeId) {
  try {
    var c2 = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.sim2) ? GAME.state.sim2.cust : null;
    var ds = c2 && c2.dayStats && c2.dayStats[day] && c2.dayStats[day][storeId];
    return ds || null;
  } catch (e) { return null; }
}
function custSegProfile(storeId) {
  var s = _custJourneyStore(storeId);
  if (!s) return null;
  var st = _custPeek(); // 只读：展示不触发种子，数值与种子后一致
  var day = custNowDay();
  var mix = custMixOfStore(s, st);
  var rows = [];
  for (var i = 0; i < CUST_SEGS.length; i++) {
    var seg = CUST_SEGS[i];
    var arrived = 0, paid = 0, revC = 0, days = 0, ch = { dine: 0, deliv: 0, takeaway: 0 }, chAny = false;
    for (var dd = day - 6; dd <= day; dd++) {
      var ds = _custDeepDayStats(dd, s.id);
      if (!ds) continue;
      days++;
      arrived += (ds.arrivedBySeg && ds.arrivedBySeg[seg]) || 0;
      paid += (ds.paidBySeg && ds.paidBySeg[seg]) || 0;
      if (ds.revCBySeg && typeof ds.revCBySeg[seg] === 'number') revC += ds.revCBySeg[seg];
      var cb = ds.channelBySeg && ds.channelBySeg[seg];
      if (cb) { chAny = true; ch.dine += cb.dine || 0; ch.deliv += cb.deliv || 0; ch.takeaway += cb.takeaway || 0; }
    }
    var complaints30 = 0;
    for (var ci = 0; st && ci < st.complaints.length; ci++) {
      var c = st.complaints[ci];
      if (c.storeId === s.id && c.seg === seg && c.day > day - 30) complaints30++;
    }
    var memberShare = null;
    try { if (GAME.sel && typeof GAME.sel.memberShare === 'function') memberShare = GAME.sel.memberShare(s.id, seg); } catch (e) {}
    if (typeof memberShare !== 'number') memberShare = (st && st.members && st.members.bySeg && st.members.bySeg[seg]) || CUST_MEMBER_BY_SEG[seg];
    var camp = custSegCampaignOf(s.id, seg);
    rows.push({
      seg: seg, label: CUST_SEG_LABEL[seg], share: mix[seg] || 0,
      rep: Math.round(custRepOf(s, seg, st)), brandRep: Math.round(custBrandRep(seg, st)),
      memberShare: memberShare, pref: CUSTD_SEG_PREF[seg],
      daysSeen: days, arrived7: arrived, paid7: paid,
      perDay: days ? Math.round(paid / days * 10) / 10 : null,
      ticket: (paid > 0 && revC > 0) ? Math.round(revC / paid) / 100 : null,
      channel: chAny ? ch : null, complaints30: complaints30,
      campaign: camp ? { name: camp.name, endDay: camp.endDay, cost: camp.cost } : null,
      campaignCost: Math.round((s.seats || 40) * CUSTD_CAMPAIGNS[seg].seatCost),
      campaignName: CUSTD_CAMPAIGNS[seg].name,
    });
  }
  return { storeId: s.id, storeName: s.name, day: day, rows: rows };
}
/* 正办着的活动（只读窥视，热路径用） */
function custSegCampaignOf(storeId, seg) {
  var d = _custDeepPeek();
  if (!d || !Array.isArray(d.campaigns)) return null;
  var day = custNowDay();
  for (var i = 0; i < d.campaigns.length; i++) {
    var c = d.campaigns[i];
    if (c && c.storeId === storeId && c.seg === seg && c.status === '进行中' && day <= c.endDay) return c;
  }
  return null;
}
function custSegCampaignTargetAdj(store, seg) {
  if (!store) return 0;
  var c = custSegCampaignOf(store.id, seg);
  return c ? (CUSTD_CAMPAIGNS[seg] ? CUSTD_CAMPAIGNS[seg].targetAdj : 0) : 0;
}
/* 对着一类客人办活动：真花钱，印象只涨这类客人一处；
 * 会员那份（宽容、复购、认熟客）照旧走会员那边的账，这里不重复算。 */
function custApplyCampaign(storeId, seg) {
  if (storeId == null || !CUSTD_CAMPAIGNS[seg]) return false; // 无参旧守卫：恒 false
  var s = _custJourneyStore(storeId);
  if (!s) return _custDeepFail('没找到这家店。');
  var st = custState(), d = _custDeepEnsure(st), day = custNowDay();
  if (custSegCampaignOf(s.id, seg)) return _custDeepFail('这家店正对着' + CUST_SEG_LABEL[seg] + '办着活动，先把这一轮办完。');
  for (var i = 0; i < d.campaigns.length; i++) {
    var old = d.campaigns[i];
    if (old.storeId === s.id && old.seg === seg && day - old.endDay < CUSTD_CAMPAIGN_COOLDOWN && day > old.endDay) {
      return _custDeepFail('刚办过一轮，客人还没新鲜够，再等 ' + (CUSTD_CAMPAIGN_COOLDOWN - (day - old.endDay)) + ' 天。');
    }
  }
  var def = CUSTD_CAMPAIGNS[seg];
  var cost = Math.round((s.seats || 40) * def.seatCost);
  if (!_custDeepSpend(cost, s.name + '·' + def.name)) return _custDeepFail('现金不够，这场活动先放一放。');
  d.seq++;
  var camp = { id: 'A' + d.seq, storeId: s.id, seg: seg, key: def.key, name: def.name,
    startDay: day, endDay: day + def.days - 1, cost: cost, status: '进行中' };
  d.campaigns.unshift(camp);
  if (d.campaigns.length > 60) d.campaigns.length = 60;
  custAddImpulse(s.id, seg, def.impulse, CUST_SEG_LAG[seg], 'segCampaign');
  return { ok: true, id: camp.id, cost: cost, endDay: camp.endDay, seg: seg, name: def.name };
}

/* ---- 二、投诉跟到底：要紧程度 / 期限 / 谁盯着 / 补偿 / 回访 / 同类又犯 ---- */
function _custComplaintGradeOf(kind) {
  var k = String(kind || '');
  if (k.indexOf('食安') >= 0) return 3;
  if (k.indexOf('卫生') >= 0 || k.indexOf('1星') >= 0 || k.indexOf('一星') >= 0 ||
      k.indexOf('油烟') >= 0 || k.indexOf('噪音') >= 0 || k.indexOf('宣传不符') >= 0) return 2;
  return 1;
}
function _custComplaintGradeInit(c) {
  if (typeof c.grade !== 'number') c.grade = _custComplaintGradeOf(c.kind);
  if (typeof c.dueDay !== 'number') c.dueDay = c.day + CUSTD_GRADE[c.grade].sla;
  if (typeof c.stage !== 'number') c.stage = 0;
  if (c.followupDue === undefined) c.followupDue = 0;
  if (c.followup === undefined) c.followup = '';
  if (c.compensation === undefined) c.compensation = 0;
  return c;
}
function _custComplaintAfterHandle(c) {
  _custComplaintGradeInit(c);
  c.followupDue = custNowDay() + CUSTD_FOLLOWUP_DAYS;
  c.followup = '待回访';
}
function _custComplaintFind(id) {
  var st = custState();
  for (var i = 0; i < st.complaints.length; i++) if (st.complaints[i].id === id) return _custComplaintGradeInit(st.complaints[i]);
  return null;
}
/* 补偿：按要紧程度真扣一笔，客人那类印象回补一截；补过券的不再重复补 */
function custComplaintCompensate(id) {
  var c = _custComplaintFind(id);
  if (!c) return _custDeepFail('没找到这条投诉。');
  if (c.compensation > 0 || c.coupon) return _custDeepFail('这位客人已经补过了，不重复补。');
  if (c.followup === '已确认满意') return _custDeepFail('客人已经确认满意了，这事翻篇了。');
  var amt = CUSTD_GRADE[c.grade].comp;
  var s = custStoreById(c.storeId);
  if (!_custDeepSpend(amt, '投诉补偿 ' + ((s && s.name) || '门店'))) return _custDeepFail('现金不够，补偿先发不出去。');
  c.compensation = amt;
  c.handled = true; c.handledDay = custNowDay(); c.action = 'compensate';
  _custComplaintAfterHandle(c);
  custAddImpulse(c.storeId, c.seg, CUSTD_GRADE[c.grade].impulse, CUST_SEG_LAG[c.seg], 'complaintComp');
  return { ok: true, amount: amt, grade: c.grade, followupDue: c.followupDue };
}
/* 回访确认：客人点头才算完；不满意就重新打开、换更高一层的人盯着 */
function custComplaintFollowup(id, satisfied) {
  var c = _custComplaintFind(id);
  if (!c) return _custDeepFail('没找到这条投诉。');
  if (!c.handled || c.followup !== '待回访') return _custDeepFail('这条投诉还没到回访的时候。');
  if (satisfied) {
    c.followup = '已确认满意'; c.closedDay = custNowDay();
    custAddImpulse(c.storeId, c.seg, 0.5, CUST_SEG_LAG[c.seg], 'complaintFollowup');
    return { ok: true, satisfied: true };
  }
  c.followup = '客人仍不满意'; c.handled = false; c.handledDay = 0;
  c.stage = Math.min(2, (c.stage || 0) + 1);
  c.dueDay = custNowDay() + 1; c.escalated = false;
  custAddImpulse(c.storeId, c.seg, -1, CUST_SEG_LAG[c.seg], 'complaintReopen');
  var s = custStoreById(c.storeId);
  _custDeepTask('回访不满意，重新跟进：' + ((s && s.name) || '门店') + '（' + c.kind + '）', custNowDay() + 1);
  return { ok: true, satisfied: false, stage: c.stage };
}
/* 同一家店同一种毛病近两周犯了好几次：单独拎出来提醒（只读现算） */
function custComplaintRepeatWarnings() {
  var st = custState(), day = custNowDay(), out = [], seen = {};
  for (var i = 0; i < st.complaints.length; i++) {
    var c = st.complaints[i];
    if (c.day <= day - CUSTD_REPEAT_WINDOW) continue;
    var key = c.storeId + '|' + c.kind;
    seen[key] = (seen[key] || 0) + 1;
  }
  for (var k in seen) {
    if (seen[k] < CUSTD_REPEAT_N) continue;
    var parts = k.split('|');
    var sid = isNaN(+parts[0]) ? parts[0] : +parts[0];
    var s = custStoreById(sid);
    out.push({ storeId: sid, storeName: (s && s.name) || '门店', kind: parts[1], count: seen[k], windowDays: CUSTD_REPEAT_WINDOW });
  }
  return out;
}

/* ---- 三、体验官：请常客来吃、写感受，店里照着改 ----
 * 与神秘顾客不一样：体验官是店里的常客，店员认得他，他按周来吃、
 * 把客人的真实感受写回来；神秘顾客是生面孔暗访、查店长做得怎么样。 */
function custTasterRecruit(storeId, seg) {
  var s = _custJourneyStore(storeId);
  if (!s) return _custDeepFail('没找到这家店。');
  if (CUST_SEGS.indexOf(seg) < 0) return _custDeepFail('先挑一类客人。');
  var st = custState(), d = _custDeepEnsure(st), day = custNowDay();
  var mine = 0;
  for (var i = 0; i < d.tasters.length; i++) if (d.tasters[i].storeId === s.id && d.tasters[i].status === '在任') mine++;
  if (mine >= CUSTD_TASTER_PER_STORE) return _custDeepFail('这家店的体验官已经够了，再多店员就招呼不过来了。');
  if (d.tasters.filter(function (t) { return t.status === '在任'; }).length >= CUSTD_TASTER_CAP) return _custDeepFail('体验官已经请了不少，先把他们的感受用好。');
  /* 从真正常来的客人里挑：近 7 天这类客人真来结过账，或这类客人本就是店里常客 */
  var prof = custSegProfile(s.id), row = null;
  for (var r = 0; r < prof.rows.length; r++) if (prof.rows[r].seg === seg) row = prof.rows[r];
  if (!(row && (row.paid7 > 0 || row.share >= 0.1))) return _custDeepFail('这家店最近没什么' + CUST_SEG_LABEL[seg] + '常来，挑不出合适的体验官。');
  if (!_custDeepSpend(CUSTD_TASTER_SIGN, s.name + '·体验官餐费补贴')) return _custDeepFail('现金不够，请体验官的事先放一放。');
  d.seq++;
  var name = CUSTD_TASTER_NAMES[_custHash(s.id + ':' + seg + ':' + d.seq) % CUSTD_TASTER_NAMES.length];
  var t = { id: 'T' + d.seq, name: name, seg: seg, storeId: s.id, joinedDay: day,
    nextVisitDay: day + CUSTD_TASTER_EVERY, visits: 0, subsidyTotal: CUSTD_TASTER_SIGN, status: '在任' };
  d.tasters.unshift(t);
  return { ok: true, id: t.id, name: name, seg: seg, cost: CUSTD_TASTER_SIGN, nextVisitDay: t.nextVisitDay };
}
function _custTasterReport(d, t, s, day) {
  var rng = _custRng(_custHash(t.id + ':' + day));
  var health = (typeof s.health === 'number') ? s.health : 80;
  var touchAvg = 70;
  try { var jd = custJourneyData(s.id); if (jd) touchAvg = jd.touchAvg; } catch (e) {}
  var rep = custRepOf(s, t.seg);
  var ds = _custDeepDayStats(day - 1, s.id);
  var lostRate = (ds && ds.arrived > 0) ? (ds.lost || 0) / ds.arrived : 0;
  function jitter() { return Math.round((rng() - 0.5) * 6); }
  var scores = {
    '环境卫生': _custClamp(Math.round(health * 0.9 + 8 + jitter()), 30, 98),
    '出餐速度': _custClamp(Math.round(88 - lostRate * 160 + jitter()), 30, 98),
    '服务照面': _custClamp(Math.round(touchAvg + jitter()), 30, 98),
    '口味稳定': _custClamp(Math.round(rep + 12 + jitter()), 30, 98),
  };
  var worst = null, worstV = 999, sum = 0, n = 0;
  for (var k in scores) { sum += scores[k]; n++; if (scores[k] < worstV) { worstV = scores[k]; worst = k; } }
  var overall = Math.round(sum / n);
  var finding = overall >= 80 ? '这一趟吃得舒坦，没挑出什么毛病。'
    : ('最不满意的是' + worst + '，只有 ' + worstV + ' 分，店里得改一改。');
  d.seq++;
  var report = { id: 'R' + d.seq, tasterId: t.id, tasterName: t.name, seg: t.seg,
    storeId: s.id, day: day, scores: scores, overall: overall, finding: finding };
  d.reports.unshift(report);
  if (d.reports.length > 60) d.reports.length = 60;
  var fix = null;
  if (worstV < 65 || overall < 75) {
    d.seq++;
    fix = { id: 'F' + d.seq, reportId: report.id, storeId: s.id, seg: t.seg, issue: worst,
      status: '待整改', createdDay: day, dueDay: day + CUSTD_FIX_DAYS,
      cost: Math.round((s.seats || 40) * CUSTD_FIX_SEAT_COST), overdueNoted: false };
    d.fixes.unshift(fix);
    if (d.fixes.length > 60) d.fixes.length = 60;
  }
  return { report: report, fix: fix };
}
function custTasterFix(fixId) {
  var st = custState(), d = _custDeepEnsure(st);
  var fix = null;
  for (var i = 0; i < d.fixes.length; i++) if (d.fixes[i].id === fixId) { fix = d.fixes[i]; break; }
  if (!fix) return _custDeepFail('没找到这件要改的事。');
  if (fix.status !== '待整改') return _custDeepFail('这件事已经改过了。');
  var s = custStoreById(fix.storeId);
  if (!_custDeepSpend(fix.cost, ((s && s.name) || '门店') + '·照体验官说的整改')) return _custDeepFail('现金不够，整改先动不了工。');
  fix.status = '已整改'; fix.doneDay = custNowDay();
  custAddImpulse(fix.storeId, fix.seg, 1.5, CUST_SEG_LAG[fix.seg], 'tasterFix');
  return { ok: true, cost: fix.cost, issue: fix.issue };
}
function custTasterData() {
  var st = custState(), d = _custDeepEnsure(st);
  return { tasters: d.tasters.slice(), reports: d.reports.slice(0, 10), fixes: d.fixes.slice(),
    signCost: CUSTD_TASTER_SIGN, visitPay: CUSTD_TASTER_VISIT_PAY };
}

/* ---- 日推进（集成组接日界时调用 custDeepDayTick(新日)） ---- */
function custDeepDayTick(day) {
  if (typeof day !== 'number') day = custNowDay();
  var st = custState(), d = _custDeepEnsure(st);
  if (d._day < 0) { d._day = day; return; } // 首次见到只记日子，不补跑过去
  if (day <= d._day) return;
  var from = d._day;
  d._day = day;
  for (var dd = from + 1; dd <= day; dd++) _custDeepDayStep(st, d, dd);
  try { if (typeof GAME !== 'undefined' && GAME.emit) GAME.emit('customers', { type: 'deepDay', day: day }); } catch (e) {}
}
function _custDeepDayStep(st, d, day) {
  var i, c;
  /* 活动到期收尾 */
  for (i = 0; i < d.campaigns.length; i++) {
    c = d.campaigns[i];
    if (c.status === '进行中' && day > c.endDay) c.status = '已结束';
  }
  /* 投诉过了期限还没跟进：换更高一层的人盯着，并留一张待办；
   * 拖到期限后两天还不动，这类客人的印象再跌一截（只跌一次）。
   * 原有「两天没人管印象跌一截」照旧，这里是拖得更久的加码，不重复同一笔。 */
  for (i = 0; i < st.complaints.length; i++) {
    c = _custComplaintGradeInit(st.complaints[i]);
    if (c.handled) continue;
    if (day > c.dueDay && !c.deepStageNoted) {
      c.deepStageNoted = true;
      c.stage = Math.min(2, (c.stage || 0) + (c.grade >= 3 ? 2 : 1));
      var s1 = custStoreById(c.storeId);
      _custDeepTask('投诉过了期限还没跟进：' + ((s1 && s1.name) || '门店') + '（' + c.kind + '，' + CUSTD_STAGE_LABEL[c.stage] + '）', day + 1);
    }
    if (day > c.dueDay + 2 && !c.deepImpulse) {
      c.deepImpulse = true;
      custAddImpulse(c.storeId, c.seg, -1, CUST_SEG_LAG[c.seg], 'complaintOverdue');
    }
  }
  /* 同类毛病反复犯：提醒一次（同一家店同一种毛病一周内不重复提醒） */
  var warns = custComplaintRepeatWarnings();
  for (i = 0; i < warns.length; i++) {
    var w = warns[i], dup = false;
    for (var j = 0; j < d.warnings.length; j++) {
      var ow = d.warnings[j];
      if (ow.storeId === w.storeId && ow.kind === w.kind && day - ow.day < 7) { dup = true; break; }
    }
    if (dup) continue;
    d.warnings.unshift({ storeId: w.storeId, kind: w.kind, count: w.count, day: day });
    if (d.warnings.length > 40) d.warnings.length = 40;
    _custDeepTask(w.storeName + '近两周「' + w.kind + '」已经 ' + w.count + ' 次了，店里得找找根子', day + 2);
  }
  /* 体验官到日子来吃：补贴真扣，扣不出这次先不来；吃完写感受，
   * 挑出毛病就留一件待整改的事给店里。 */
  for (i = 0; i < d.tasters.length; i++) {
    var t = d.tasters[i];
    if (t.status !== '在任' || day < t.nextVisitDay) continue;
    var s2 = custStoreById(t.storeId);
    if (!s2) continue;
    t.nextVisitDay = day + CUSTD_TASTER_EVERY;
    if (!_custDeepSpend(CUSTD_TASTER_VISIT_PAY, s2.name + '·体验官餐费补贴')) { t.note = '现金紧，这次先没请体验官来。'; continue; }
    t.note = '';
    t.visits++; t.subsidyTotal += CUSTD_TASTER_VISIT_PAY; t.lastVisitDay = day;
    _custTasterReport(d, t, s2, day);
  }
  /* 整改拖过期限：这类客人的印象跌一截（只跌一次），并留待办 */
  for (i = 0; i < d.fixes.length; i++) {
    var f = d.fixes[i];
    if (f.status === '待整改' && day > f.dueDay && !f.overdueNoted) {
      f.overdueNoted = true;
      custAddImpulse(f.storeId, f.seg, -1, CUST_SEG_LAG[f.seg], 'tasterFixOverdue');
      var s3 = custStoreById(f.storeId);
      _custDeepTask(((s3 && s3.name) || '门店') + '体验官指出的「' + f.issue + '」拖过期限还没改', day + 1);
    }
  }
}

/* ================= 界面：口碑评价页签深化（读真实状态，稿 §3.2 / §6.4） =================
 * 只产 HTML 字符串与绑定函数，挂接方式见 CUSTOMER-SPLICE.md；
 * 文案只写店里客人的事：哪类客人怎么看这家店、哪条投诉还没跟进。 */
function custSegWord(v) { return v >= 75 ? '口碑很好' : v >= 65 ? '口碑不错' : v >= 55 ? '口碑一般' : v >= 45 ? '口碑偏弱' : '口碑告急'; }
/* v2.32 顾客旅程面板（口碑评价页内，矩阵下方）：一店一页，选店后看这家店
 * 门口排队、桌子、五处照面与熟客，并可当场动手。文案只写店里的事。 */
var _custJourneySelId = null; /* 界面运行时选择，不进存档 */
function _custJourneyEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function custJourneyHTML() {
  var list = custStoreList().filter(function (s) { return s && s.id != null; });
  if (!list.length) return '';
  var sel = null;
  for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(_custJourneySelId)) { sel = list[i]; break; }
  if (!sel) sel = list[0];
  var d = custJourneyData(sel.id);
  if (!d) return '';
  var opts = list.map(function (s) {
    return '<option value="' + _custJourneyEsc(s.id) + '"' + (String(s.id) === String(sel.id) ? ' selected' : '') + '>' + _custJourneyEsc(s.name) + '</option>';
  }).join('');
  function btn(act, arg, label) {
    return '<button class="actBtn" data-jact="' + _custJourneyEsc(sel.id) + ':' + act + ':' + arg + '" style="margin:2px 4px 2px 0">' + label + '</button>';
  }
  var h = '<div class="glass" style="padding:12px 14px;margin:12px 0"><div style="font-weight:800;margin-bottom:6px">客人进店这一趟顺不顺</div>' +
    '<div style="font-size:12.5px;color:var(--mut);margin-bottom:8px">挑一家店，看看门口、桌子和熟客，再决定要不要动手。</div>' +
    '<select data-jstore="1" style="margin-bottom:10px">' + opts + '</select>';
  if (d.note) h += '<div style="font-size:12.5px;color:#F5C86B;font-weight:700;margin-bottom:8px">' + _custJourneyEsc(d.note) + '</div>';
  /* 门口排队 */
  h += '<div style="font-weight:800;margin:6px 0 4px">门口排队</div>';
  h += '<div class="kvR"><span>现在门口</span><b>' + (d.queue > 0 ? '排着 ' + d.queue + ' 人，新来的大概要等 ' + d.waitEstMin + ' 分钟' : '没人排队') + '</b></div>';
  h += '<div class="kvR"><span>今天最挤的时候</span><b>门口排到 ' + d.peakQueue + ' 人</b></div>';
  h += '<div class="kvR"><span>今天叫号</span><b>已经叫到约第 ' + d.calledToday + ' 位' +
    (d.missedToday > 0 ? '，有 ' + d.missedToday + ' 位等不及先走了' : '') +
    (d.fullToday > 0 ? '，还有 ' + d.fullToday + ' 位见队太长没进来' : '') + '</b></div>';
  if (d.waitAvgToday != null) h += '<div class="kvR"><span>今天客人平均等了</span><b>' + d.waitAvgToday + ' 分钟</b></div>';
  h += '<div class="kvR"><span>排队法子</span><b>' + _custJourneyEsc(d.queueName) + (d.costs.queueDaily > 0 ? '，每天花 ¥' + d.costs.queueDaily : '') + '</b></div><div>';
  if (d.queueLevel < 2) h += btn('queue', d.queueLevel + 1, (d.queueLevel === 0 ? '上取号叫号' : '改手机取号提醒') + ' ¥' + d.costs.queueNext.toLocaleString());
  if (d.queueLevel > 0) h += btn('queue', d.queueLevel - 1, '退回上一档');
  h += '</div><div style="font-size:12px;color:var(--mut)">客人知道前面还有几桌、过号还能顺延，就更愿意等，半路走的人会少。</div>';
  /* 桌子 */
  h += '<div style="font-weight:800;margin:12px 0 4px">桌子</div>';
  h += '<div class="kvR"><span>店里摆着</span><b>' + d.tables + ' 张桌 · ' + d.seats + ' 个座位</b></div>';
  h += '<div class="kvR"><span>摆法</span><b>' + _custJourneyEsc(d.layoutName) + '，一桌大概坐 ' + d.mealMin + ' 分钟</b></div>';
  if (d.furniture) h += '<div style="font-size:12px;color:var(--mut)">这家店的桌椅是按店面样子摆的' + (d.furnitureName ? '（' + _custJourneyEsc(d.furnitureName) + '）' : '') + '，在这里改摆桌，店里的桌椅也一起换，座位跟着增减。</div>';
  if (d.turnoverToday != null) h += '<div class="kvR"><span>今天翻台</span><b>每张桌已经翻了 ' + d.turnoverToday + ' 轮</b></div>';
  if (d.yesterday && d.yesterday.turnover != null) h += '<div class="kvR"><span>昨天翻台</span><b>每张桌翻了 ' + d.yesterday.turnover + ' 轮，走了 ' + d.yesterday.lost + ' 位客人</b></div>';
  h += '<div>' + btn('table', 1, '加一张桌 ¥' + d.costs.tableAdd.toLocaleString()) + btn('table', -1, '撤一张桌，回收 ¥' + d.costs.tableRemoveRefund) + '</div><div>';
  if (d.layout !== 'compact') h += btn('layout', 'compact', '改小桌拼桌 ¥' + d.costs.layout.toLocaleString());
  if (d.layout !== 'family') h += btn('layout', 'family', '改大桌分区 ¥' + d.costs.layout.toLocaleString());
  if (d.layout !== 'standard') h += btn('layout', 'standard', '摆回照旧 ¥' + d.costs.layout.toLocaleString());
  h += '</div><div style="font-size:12px;color:var(--mut)">小桌翻得快，上班族和学生喜欢，带孩子的家庭客坐着挤；大桌坐得久，家庭客舒坦，午市翻台慢。</div>';
  /* 五处照面 */
  h += '<div style="font-weight:800;margin:12px 0 4px">进门到离店的五处照面</div>';
  for (var t = 0; t < CUSTJ_TOUCHES.length; t++) {
    var k = CUSTJ_TOUCHES[t];
    h += '<div class="kvR"><span>' + CUSTJ_TOUCH_LABEL[k] + '</span><b>' + Math.round(d.touch[k]) + ' 分</b>' +
      btn('touch', k, '练一练 ¥' + d.costs.touch.toLocaleString()) + '</div>';
  }
  h += '<div style="font-size:12px;color:var(--mut)">练过的地方客人当场就感觉得到，日子久了不练又会慢慢生疏。</div>';
  /* 熟客 */
  h += '<div style="font-weight:800;margin:12px 0 4px">熟客</div>';
  h += '<div class="kvR"><span>来店的客人里</span><b>约 ' + Math.round(d.regularShare * 100) + '% 是常来的熟客</b></div>';
  h += '<div class="kvR"><span>认熟客</span><b>' + (d.greet ? '店员认得人、记得口味，每天花 ¥' + d.costs.greetDaily : '还没安排，熟客进门和生客一个样') + '</b></div><div>';
  h += d.greet ? btn('greet', 0, '先停下认熟客') : btn('greet', 1, '安排店员认熟客 ¥' + d.costs.greetSetup.toLocaleString());
  h += btn('treat', 1, '给熟客赠一轮小菜 ¥' + d.costs.treat.toLocaleString());
  h += '</div><div style="font-size:12px;color:var(--mut)">被认出来、被记得口味的熟客，来得更勤；赠一轮小菜，迎门和送客时客人的脸色都会好看些。</div>';
  return h + '</div>';
}

/* v2.46 面板：常来的都是谁 / 对着一类客人办活动 / 体验官（口碑评价页内） */
function custDeepHTML() {
  var list = custStoreList().filter(function (x) { return x && x.id != null; });
  if (!list.length) return '';
  var sel = null;
  for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(_custJourneySelId)) { sel = list[i]; break; }
  if (!sel) sel = list[0];
  var prof = custSegProfile(sel.id);
  if (!prof) return '';
  var h = '<div class="glass" style="padding:12px 14px;margin:12px 0"><div style="font-weight:800;margin-bottom:6px">' + _custJourneyEsc(sel.name) + '常来的都是谁</div>' +
    '<div style="font-size:12.5px;color:var(--mut);margin-bottom:8px">看看哪类客人常来、每单花多少，再决定对着哪类客人花心思。跟上面挑的店是同一家。</div>';
  for (var r = 0; r < prof.rows.length; r++) {
    var row = prof.rows[r];
    var line = '占客人约 ' + Math.round(row.share * 100) + '%，印象 ' + row.rep + ' 分（全品牌 ' + row.brandRep + ' 分）';
    if (row.perDay != null && row.paid7 > 0) line += '，近一周每天约 ' + row.perDay + ' 位来结账';
    if (row.ticket != null) line += '，每单约花 ¥' + Math.round(row.ticket);
    if (row.channel && (row.channel.dine + row.channel.deliv + row.channel.takeaway) > 0) {
      var tot = row.channel.dine + row.channel.deliv + row.channel.takeaway;
      line += '，堂食占 ' + Math.round(row.channel.dine / tot * 100) + '%、外卖占 ' + Math.round(row.channel.deliv / tot * 100) + '%';
    }
    line += '；' + row.pref + '。';
    if (row.complaints30 > 0) line += '近一个月这类客人投诉了 ' + row.complaints30 + ' 次。';
    h += '<div class="kvR"><span>' + row.label + '</span><b style="text-align:right">' + line + '</b></div><div>';
    if (row.campaign) h += '<span style="font-size:12.5px;color:#7BC98F;font-weight:700">正办着「' + _custJourneyEsc(row.campaign.name) + '」，到 ' + _custDateTxt(row.campaign.endDay) + '。</span>';
    else h += '<button class="actBtn" data-deep-act="' + _custJourneyEsc(sel.id) + ':campaign:' + row.seg + '" style="margin:2px 4px 2px 0">办「' + _custJourneyEsc(row.campaignName) + '」 ¥' + row.campaignCost.toLocaleString() + '</button>';
    h += '</div>';
  }
  var warns = custComplaintRepeatWarnings();
  for (var w = 0; w < warns.length; w++) {
    h += '<div style="font-size:12.5px;color:#F5C86B;font-weight:700;margin-top:6px">' + _custJourneyEsc(warns[w].storeName) + '近两周「' + _custJourneyEsc(warns[w].kind) + '」已经 ' + warns[w].count + ' 次了，店里得找找根子。</div>';
  }
  /* 体验官 */
  var td = custTasterData();
  h += '<div style="font-weight:800;margin:14px 0 4px">体验官</div>' +
    '<div style="font-size:12.5px;color:var(--mut);margin-bottom:8px">从常客里请几位当体验官，店员认得他们，他们按周来吃、把感受写回来，店里照着改。这和派生面孔去暗访查店长不是一回事。</div>';
  var mine = td.tasters.filter(function (t) { return t.storeId === sel.id && t.status === '在任'; });
  if (!mine.length) h += '<div style="font-size:12.5px;color:var(--mut)">这家店还没请体验官。</div>';
  for (var ti = 0; ti < mine.length; ti++) {
    var t = mine[ti];
    h += '<div class="kvR"><span>' + _custJourneyEsc(t.name) + '（' + CUST_SEG_LABEL[t.seg] + '常客）</span><b>已经来吃过 ' + t.visits + ' 次，下次约在 ' + _custDateTxt(t.nextVisitDay) + '</b></div>';
    if (t.note) h += '<div style="font-size:12px;color:#F5C86B;font-weight:700">' + _custJourneyEsc(t.note) + '</div>';
  }
  h += '<div>';
  for (var sg = 0; sg < CUST_SEGS.length; sg++) {
    h += '<button class="actBtn" data-deep-act="' + _custJourneyEsc(sel.id) + ':taster:' + CUST_SEGS[sg] + '" style="margin:2px 4px 2px 0">请一位' + CUST_SEG_LABEL[CUST_SEGS[sg]] + '常客当体验官 ¥' + td.signCost + '</button>';
  }
  h += '</div>';
  var reps = td.reports.filter(function (x) { return x.storeId === sel.id; }).slice(0, 3);
  for (var ri = 0; ri < reps.length; ri++) {
    var rep = reps[ri], sc = [];
    for (var k in rep.scores) sc.push(k + ' ' + rep.scores[k] + ' 分');
    h += '<div style="font-size:12.5px;margin-top:8px"><b>' + _custJourneyEsc(rep.tasterName) + ' ' + _custDateTxt(rep.day) + ' 来吃了一趟，给了 ' + rep.overall + ' 分。</b>' +
      '<div style="color:var(--mut)">' + sc.join(' · ') + '。' + _custJourneyEsc(rep.finding) + '</div></div>';
  }
  var fixes = td.fixes.filter(function (x) { return x.storeId === sel.id; });
  for (var fi = 0; fi < fixes.length; fi++) {
    var f = fixes[fi];
    h += '<div class="kvR"><span>体验官指出的「' + _custJourneyEsc(f.issue) + '」</span><b>' +
      (f.status === '已整改' ? '已经改好了' : '还没改，约好 ' + _custDateTxt(f.dueDay) + ' 前改完') + '</b>' +
      (f.status === '待整改' ? '<button class="actBtn" data-deep-act="' + _custJourneyEsc(sel.id) + ':fix:' + f.id + '" style="margin-left:6px">现在就改 ¥' + f.cost.toLocaleString() + '</button>' : '') + '</div>';
  }
  return h + '</div>';
}

function custMatrixHTML() {
  var st = custState();
  var list = custStoreList();
  var rows = '';
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s || s.id == null || !st.rep[s.id]) continue;
    var mx = st.mix[s.id];
    var cells = '';
    for (var k = 0; k < CUST_SEGS.length; k++) {
      var seg = CUST_SEGS[k];
      var v = Math.round(st.rep[s.id][seg]);
      cells += '<td style="text-align:right"><b>' + v + '</b> <span style="color:var(--mut);font-size:11px">' + custSegWord(v) + ' · 常客占 ' + Math.round((mx[seg] || 0) * 100) + '%</span></td>';
    }
    rows += '<tr><td><b>' + s.name + '</b>' + (function () {
      /* v1.9：当日流失超 12% 的店，行下多一句「今天不少客人等太久走了」
       * （SIMV2-STAGE2-SPEC §5.2）；无 CUST2UI 时不显示，行文与旧版一致。 */
      try { if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.storeQueueNote === 'function') { var _qn = CUST2UI.storeQueueNote(s) || ''; if (_qn) return '<div style="font-size:11px;color:#F5C86B;font-weight:700">' + _qn + '</div>'; } } catch (e) {}
      return '';
    })() + '</td>' + cells + '<td style="text-align:right"><b>' + Math.round(custWeightedRep(s, st)) + '</b></td></tr>';
  }
  var brand = '';
  for (var b = 0; b < CUST_SEGS.length; b++) { var bs = CUST_SEGS[b]; brand += '<span style="margin-right:14px">' + CUST_SEG_LABEL[bs] + ' <b>' + Math.round(custBrandRep(bs, st)) + '</b></span>'; }
  var un = 0;
  for (var u = 0; u < st.complaints.length; u++) if (!st.complaints[u].handled) un++;
  /* v1.9 顾客到店（SIM V2 阶段 2）：矩阵下方加一行「今天谁来了」（全店今日到店
   * 的四类客人构成），流失超 12% 的店行下加一句提醒；都走 CUST2UI 适配层
   * （typeof 守卫），cust2-ui.js 未拼入或日统计未到时与旧版一字不差。 */
  var repToday = '';
  try { if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.repTodayHTML === 'function') repToday = CUST2UI.repTodayHTML() || ''; } catch (e) { repToday = ''; }
  var founderNote = (function () {
    var d = custFounderBrandDelta();
    if (!d) return '';
    return '<div style="font-size:12px;color:var(--mut);margin-top:4px">'
      + (d > 0
        ? '老板在外面的名声好，客人心里把行无疆的牌子约莫抬高了 ' + d + ' 分，进店更愿意来；名声要是受损，这截好处也会跟着没。'
        : '老板在外面的名声受了影响，客人心里把行无疆的牌子约莫压低了 ' + Math.abs(d) + ' 分，进店要多犹豫一下；名声养回来，这截亏欠就补上了。')
      + '</div>';
  })();
  return '<div class="glass" style="padding:12px 14px;margin-bottom:12px"><div style="font-weight:800;margin-bottom:6px">行无疆在各类客人心里的印象</div>' +
    '<div style="font-size:12.5px;color:#DCE9F7">' + brand + '</div>' + founderNote +
    '<div style="font-size:12px;color:var(--mut);margin-top:4px">会员共 ' + st.members.total.toLocaleString() + ' 人，储值 ¥' + Math.round(st.members.stored / 10000) + ' 万；老会员对小问题更宽容。待跟进投诉 ' + un + ' 条。</div></div>' +
    repToday +
    '<table class="dtable" style="width:100%"><thead><tr><th>门店</th><th style="text-align:right">上班族</th><th style="text-align:right">学生</th><th style="text-align:right">家庭客</th><th style="text-align:right">游客</th><th style="text-align:right">综合</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    custJourneyHTML() + custDeepHTML(); /* v2.32 旅程面板 + v2.46 常客与体验官面板 */
}
function custComplaintsHTML() {
  var st = custState();
  if (!st.complaints.length) return '<div style="font-size:12.5px;color:var(--mut);padding:8px 0">暂无投诉记录，客人们最近挺满意。</div>';
  var out = '';
  for (var i = 0; i < Math.min(st.complaints.length, 30); i++) {
    var c = st.complaints[i];
    var s = custStoreById(c.storeId);
    _custComplaintGradeInit(c);
    var _g = CUSTD_GRADE[c.grade];
    var _state = !c.handled
      ? (custNowDay() > c.dueDay ? '过了约好的日子还没跟进，现在' + CUSTD_STAGE_LABEL[c.stage || 0] : '约好 ' + _custDateTxt(c.dueDay) + ' 前跟进，' + CUSTD_STAGE_LABEL[c.stage || 0])
      : (c.followup === '已确认满意' ? '客人已经确认满意' : '已跟进，等回访确认');
    out += '<div class="revCard glass"><div class="rh"><span class="pill warn">' + c.kind + '</span><span>' + ((s && s.name) || '门店') + '</span>' +
      '<span style="color:var(--mut);font-weight:600">' + CUST_SEG_LABEL[c.seg] + '顾客 · ' + _custDateTxt(c.day) + ' · 这事' + _g.label + '</span>' +
      '<span style="color:var(--mut);font-weight:600">' + _state + '</span>' +
      (c.escalated && !c.handled ? '<span class="pill warn">已超时未跟进</span>' : '') +
      '<span style="margin-left:auto">' + (c.handled
        ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已跟进' + (c.coupon ? ' · 已补券 ¥' + c.coupon : '') + (c.compensation ? ' · 已补偿 ¥' + c.compensation : '') + '</span>' +
          (c.followup === '待回访' ? '<button class="actBtn" data-deep-act="0:followupOk:' + c.id + '" style="margin-left:6px">回访：客人满意</button><button class="actBtn" data-deep-act="0:followupBad:' + c.id + '" style="margin-left:6px">回访：仍不满意</button>' : '') +
          (!c.compensation && !c.coupon && c.followup !== '已确认满意' ? '<button class="actBtn" data-deep-act="0:compensate:' + c.id + '" style="margin-left:6px">补偿 ¥' + _g.comp + '</button>' : '')
        : '<button class="actBtn" data-cust-reply="' + c.id + '">回复并跟进</button><button class="actBtn" data-cust-coupon="' + c.id + '" style="margin-left:6px">致歉补券 ¥' + CUST_COUPON_DEFAULT + '</button>' +
          '<button class="actBtn" data-deep-act="0:compensate:' + c.id + '" style="margin-left:6px">补偿 ¥' + _g.comp + ' 并跟进</button>') +
      '</span></div></div>';
  }
  return out;
}
/* 绑定投诉处理按钮（容器元素由页签渲染方传入） */
function custBindComplaints(el) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  el.querySelectorAll('[data-cust-reply]').forEach(function (b) { b.addEventListener('click', function () { custHandleComplaint(b.dataset.custReply, 'reply'); if (typeof renderSection === 'function') renderSection('market', '口碑评价'); }); });
  el.querySelectorAll('[data-cust-coupon]').forEach(function (b) { b.addEventListener('click', function () { custHandleComplaint(b.dataset.custCoupon, 'coupon'); if (typeof renderSection === 'function') renderSection('market', '口碑评价'); }); });
  /* v2.32 顾客旅程面板：选店 + 动作按钮（与投诉按钮同容器绑定，页签侧零改动） */
  el.querySelectorAll('[data-jstore]').forEach(function (sel) {
    sel.addEventListener('change', function () { _custJourneySelId = sel.value; if (typeof renderSection === 'function') renderSection('market', '口碑评价'); });
  });
  el.querySelectorAll('[data-jact]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = String(b.dataset.jact).split(':');
      var storeId = isNaN(+p[0]) ? p[0] : +p[0], act = p[1], arg = p[2];
      var r = null;
      if (act === 'queue') r = custJourneySetQueue(storeId, +arg);
      else if (act === 'table') r = custJourneyTables(storeId, +arg);
      else if (act === 'layout') r = custJourneySetLayout(storeId, arg);
      else if (act === 'touch') r = custJourneyTrainTouch(storeId, arg);
      else if (act === 'greet') r = custJourneySetGreet(storeId, arg === '1');
      else if (act === 'treat') r = custJourneyTreat(storeId);
      try { if (typeof toastMsg === 'function') toastMsg(r && r.ok ? '✔ 办好了，店里已经照新法子走了。' : ('✖ ' + ((r && r.reason) || '这事没办成。'))); } catch (e) {}
      if (typeof renderSection === 'function') renderSection('market', '口碑评价');
    });
  });
  /* v2.46：活动 / 体验官 / 整改 / 补偿 / 回访按钮（与投诉按钮同容器绑定） */
  el.querySelectorAll('[data-deep-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = String(b.dataset.deepAct).split(':');
      var storeId = isNaN(+p[0]) ? p[0] : +p[0], act = p[1], arg = p[2];
      var r = null;
      if (act === 'campaign') r = custApplyCampaign(storeId, arg);
      else if (act === 'taster') r = custTasterRecruit(storeId, arg);
      else if (act === 'fix') r = custTasterFix(arg);
      else if (act === 'compensate') r = custComplaintCompensate(arg);
      else if (act === 'followupOk') r = custComplaintFollowup(arg, true);
      else if (act === 'followupBad') r = custComplaintFollowup(arg, false);
      try { if (typeof toastMsg === 'function') toastMsg(r && r.ok ? '✔ 办好了。' : ('✖ ' + ((r && r.reason) || '这事没办成。'))); } catch (e) {}
      if (typeof renderSection === 'function') renderSection('market', '口碑评价');
    });
  });
}

/* ================= 全局契约对象 + GAME 扩展（稿 §3.2） ================= */
var CUST = {
  state: custState, mixOf: custMixOfStore, repOf: custRepOf, weightedRep: custWeightedRep,
  repFactor: custRepFactor, repFactorParts: custRepFactorParts, founderBrandDelta: custFounderBrandDelta,
  brandRep: custBrandRep, targetOf: custTargetOf,
  addImpulse: custAddImpulse, addComplaint: custAddComplaint, handleComplaint: custHandleComplaint,
  notePriceChange: custNotePriceChange, noteNewDish: custNoteNewDish,
  applyCampaign: custApplyCampaign, segCurve: custSegCurve,   // 二期守卫
  dayTick: custDayTick, seedNewStores: custSeedNewStores, matrixHTML: custMatrixHTML, complaintsHTML: custComplaintsHTML, bindComplaints: custBindComplaints,
  /* v2.32 顾客旅程 */
  journeyData: custJourneyData, journeyHTML: custJourneyHTML, journeyOf: custJourneyOf,
  journeySetQueue: custJourneySetQueue, journeyTables: custJourneyTables, journeySetLayout: custJourneySetLayout,
  journeyTrainTouch: custJourneyTrainTouch, journeySetGreet: custJourneySetGreet, journeyTreat: custJourneyTreat,
  journeyPatienceFactor: custJourneyPatienceFactor, journeyQueueRatioFactor: custJourneyQueueRatioFactor,
  journeyDemandFactor: custJourneyDemandFactor, journeyMealMin: custJourneyMealMin,
  journeyRegularShare: custJourneyRegularShare, journeyNoteQueue: custJourneyNoteQueue,
  /* v2.46 顾客深化二期 */
  segProfile: custSegProfile, segCampaignOf: custSegCampaignOf, deepHTML: custDeepHTML,
  complaintCompensate: custComplaintCompensate, complaintFollowup: custComplaintFollowup,
  complaintRepeatWarnings: custComplaintRepeatWarnings,
  tasterRecruit: custTasterRecruit, tasterFix: custTasterFix, tasterData: custTasterData,
  deepDayTick: custDeepDayTick,
};
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.segMix = function (store) { return custMixOfStore(store); };
    GAME.sel.storeRep = function (store) { return custWeightedRep(store); };
    GAME.sel.brandRep = function (seg) { return custBrandRep(seg); };
    GAME.sel.repFactor = function (store) { return custRepFactor(store); };
    GAME.sel.segCurve = custSegCurve; // 二期（稿 §5.2）
    GAME.sel.journeyData = function (storeId) { return custJourneyData(storeId); };
    GAME.sel.segProfile = function (storeId) { return custSegProfile(storeId); };
    GAME.mut.customers = {
      addImpulse: function (storeId, seg, delta, lagDays, kind) { return custAddImpulse(storeId, seg, delta, lagDays, kind); },
      handleComplaint: function (id, action) { return custHandleComplaint(id, action); },
      applyCampaign: custApplyCampaign, // 二期（稿 §6.1）
      /* v2.32 顾客旅程动作 */
      journeySetQueue: custJourneySetQueue, journeyTables: custJourneyTables,
      journeySetLayout: custJourneySetLayout, journeyTrainTouch: custJourneyTrainTouch,
      journeySetGreet: custJourneySetGreet, journeyTreat: custJourneyTreat,
      /* v2.46 顾客深化二期 */
      applySegCampaign: custApplyCampaign, complaintCompensate: custComplaintCompensate,
      complaintFollowup: custComplaintFollowup, tasterRecruit: custTasterRecruit, tasterFix: custTasterFix,
    };
  }
} catch (e) {}
/* 日推进订阅：time 事件在 advanceDays / advanceMinutes / gDay 赋值时都会发，
 * custDayTick 内部按 st._day 去重，同一天只跑一次（稿 §4.2，挂 SIM 日界同层）。 */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { custDayTick(p && typeof p.day === 'number' ? p.day : custNowDay()); } catch (e) {} });
  }
} catch (e) {}
CUST_READY = true;
