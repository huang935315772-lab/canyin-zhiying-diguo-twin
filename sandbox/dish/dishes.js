/* ================= 菜品研发系统 · 研发组与新菜管线（sandbox/dish/dishes.js） =================
 * 依据：sandbox/DISH-DESIGN.md（v1.3 第二主线），本文件实现设计稿「第一期（最小可玩）」
 * 范围 + 一期闭环；二期内容里「被模仿」「跟学」已于 v2.2 落地
 * （dishFollowRival / dishImitationScan），其余（爆款拉客流全量、新品上市推广
 * 活动、门店反馈选题来源）只留守卫接口，不产生效果（见文末 DISH 二期清单）。
 *
 * 落位（稿 §1，选择题 1 按推荐值）：不新增总部中心。菜品研发组挂在运营管理
 * 中心（ops）名下：组长从 ops 的店长教练 / 区域经理里选能力最高者，组员从
 * ops 抽 3–4 人；跨中心借调 qa 实验室检验员 1 人（食安评审）、str 数据分析
 * 师 1 人（选题数据）、scm 采购专员 1 人（新食材询价与首批采购）。
 * 研发组名单只存在 dishes 域里（team[] 存 EMP 的 id 引用），不动 DEPT_POS
 * 编制、不动员工总数；借调的 workload +15 只在 dishes 域内记账
 * （st.borrowLog），不直接改 EMP 对象——写回 life.js 的口径写在 DISH-SPLICE.md。
 *
 * 数据（稿 §2.1 契约）：唯一来源 GAME.state.dishes，懒种子照 delivery.js 的
 * delivState() 写法；种子 = BIZ.menuTop 现有 5 道菜迁入（销量 / 售价用原值，
 * 不改原数），配方只引用现有 10 种食材（BIZ.inv / GAME.state.inventory.items）。
 * 存档由 save.js 整仓序列化自动带上（格式仍为 1），恢复见 DISH-SPLICE.md。
 *
 * 写操作走 GAME.mut.dishes.*（本文件末尾注册，委托到 dish* 函数）；
 * 派生走 GAME.sel.dish*；现金进出只走 GAME.mut.money.spend / earn 并在
 * st.ledger 留痕。跨模块（proj.js / SIM / 库存行 / EMP / citystats）全部
 * typeof 守卫：缺谁都能降级跑，不白屏。
 *
 * v2.26 会员专属菜专享位（MEMBER-DESIGN §8.4）：专享菜挂
 * memberOnly 标记、不进 menu（不占菜单位），销量归属时只从金卡
 * 黑金那份结账客流里分（口径与定案数值在 member.js 参数区
 * exclusiveDish*，本文件只留缺席兜底同值）；营收、食材、评分、
 * 配方成本差额与在售菜同路真账。位子的设/换/撤在 member.js，
 * 本文件的上架/下架动作会顺手把专享标记清掉，两边不打架。
 * v2.27 黑金新品优先试吃 + 试卖分层（MEMBER §8.4）：试吃菜不进
 * menu、不占专享位，销量只从黑金那份结账客流里分、按试吃价落
 * 账；分层试卖菜占一个菜位、先只从金卡黑金那份客流分一周，之
 * 后全员开卖；试吃反馈决定上市首周销量旺慢（boost 进权重）。
 * 记录在 member 域 dishTastings，本文件只读记录做归属与落账，
 * 开启/拍板/反馈演算在 member.js（数值口径见其参数区 tasting*，
 * 本文件只留缺席兜底同值）。
 *
 * 就绪旗：函数声明会提升、var 初始化不会——守卫只认 DISH_READY
 * （同 DELIV_READY 教训），本文件全部执行完才置 true。
 * 参数区位置：本文件头注释之后即参数区（DISH_* 常量），可调数值集中于此。
 */
var DISH_READY = false;

/* ================= 参数区（数值集中放这里，每项注设计稿出处） ================= */
/* 菜单位与品类（稿 §4，选择题 2 按推荐值） */
var DISH_MENU_SLOTS = 12;            // §4：全网在售上限 12 道（含种子 5 道，最多再上 7 道）
var DISH_CAT_MAX = 4;                // §4：同品类在售 ≤ 4 道
var DISH_CATS = ['招牌', '主食', '热菜', '小吃', '饮品', '甜品']; // §2.1 菜品 cat 枚举
/* 研发周期与预算（稿 §3② / §7） */
var DISH_CYCLE_MIN = 6;              // §7：研发周期 6–12 天
var DISH_CYCLE_MAX = 12;
var DISH_BUDGET_MIN = 18000;         // §7：预算 ¥18,000–¥45,000
var DISH_BUDGET_MAX = 45000;
var DISH_BUDGET_BASE = 24000;        // 难度 1 基准预算，难度每 +1 加 DISH_BUDGET_PER_DIFF
var DISH_BUDGET_PER_DIFF = 7000;     // 难度 3 → ¥38,000，仍在区间内
var DISH_BUDGET_TIERS = {            // §3② 预算档：省 / 标准 / 充足
  frugal:   { label: '省着花', budgetMult: 0.75, qualityMod: -4, cycleMod: 1 },
  standard: { label: '按标准', budgetMult: 1.0,  qualityMod: 0,  cycleMod: 0 },
  ample:    { label: '给足预算', budgetMult: 1.3, qualityMod: 4, cycleMod: -2 }, // §7：充足档 +30% 预算、周期 −2 天、品质 +4
};
/* 成品品质公式（稿 §3②，写死可对账）：
 * quality = 42 + 组长ability×0.35 + 组员平均ability×0.15 + 选题加成(0–8)
 *           + 预算档修正(−4/0/+4) − 赶工惩罚(0–10)，钳制 25–96 */
var DISH_Q_BASE = 42;
var DISH_Q_LEADER_COEF = 0.35;
var DISH_Q_MEMBER_COEF = 0.15;
var DISH_Q_CLAMP_LO = 25, DISH_Q_CLAMP_HI = 96;
var DISH_Q_PASS = 55;                // §3②：quality ≥ 55 且食安通过 → 进试卖
var DISH_Q_UNSTABLE = 40;            // §3②：40–54 口味不稳（可带病试卖或回炉）；< 40 研发失败
var DISH_TOPIC_BONUS_HEAT = 5;       // §3①：选题加成 0–8，其中热度顺风 +5
var DISH_TOPIC_BONUS_COST = 3;       // §3①：成本窗口 +3（两项命中正好封顶 8）
var DISH_RUSH_PENALTY_PER_DAY = 3;   // §3②：赶工惩罚——每提前 1 天 −3（上限 10）
var DISH_RUSH_PENALTY_MAX = 10;
/* 回炉再研（稿 §3② / §7） */
var DISH_REWORK_DAYS = 3;            // +3 天
var DISH_REWORK_COST_MIN = 6000, DISH_REWORK_COST_MAX = 10000; // ¥6,000–¥10,000（按难度取）
var DISH_REWORK_Q_MIN = 4, DISH_REWORK_Q_MAX = 7;              // 品质 +4–7
var DISH_REWORK_MAX = 2;             // 最多回炉 2 次
/* 食安评审（稿 §3②）：高风险食材门槛更高；评审员能力低时问题菜可能混过去 */
var DISH_QA_HIGH_RISK_INV = ['冻品虾仁', '青菜（时令）']; // 易腐食材（按库存行名匹配）
var DISH_QA_BASE_NEED = 52;          // 评审严格度基准：评审员 ability 达到此值才查得出一般问题
var DISH_QA_RISK_NEED = 12;          // 每味高风险食材额外需要的评审能力
var DISH_QA_RECTIFY_DAYS = 2;        // 否决后整改重审 +2 天
/* 试卖（稿 §3③ / §7） */
var DISH_TRIAL_STORES_MAX = 3;       // 选 1–3 家店
var DISH_TRIAL_DAYS_MIN = 3, DISH_TRIAL_DAYS_MAX = 5; // 3–5 天
var DISH_TRIAL_PASS_SOLD_RATIO = 0.6;  // 判定线：日均销量 ≥ 同店在售菜平均销量的 60%
var DISH_TRIAL_PASS_RATING = 4.0;      // 判定线：评分 ≥ 4.0
var DISH_TRIAL_EXTEND_DAYS = 2;        // 只达一项时可降价再试 2 天
/* 定价（稿 §3④） */
var DISH_PRICE_ELASTICITY = -1.2;    // 价格弹性 −1.2，销量权重钳制 0.6–1.5
var DISH_PRICE_EF_LO = 0.6, DISH_PRICE_EF_HI = 1.5;
var DISH_COSTRATE_BAND_LO = 0.30, DISH_COSTRATE_BAND_HI = 0.42; // 建议毛利带：食材成本率 30%–42%
var DISH_COSTRATE_THIN = 0.50;       // costRate > 50% 菜单卡标红「毛利过薄」
var DISH_PRICE_CHANGES_FREE = 2;     // 7 天内改价 ≤ 2 次免费
var DISH_PRICE_CHANGE_WINDOW = 7;
var DISH_PRICE_CHANGE_PENALTY = 0.1; // 超出后每次改价评分 −0.1
/* 生命周期（稿 §4） */
var DISH_NEW_DAYS = 7;               // 新品期 7 天
var DISH_NEW_BOOST = 1.15;           // 新品销量权重 ×1.15（新鲜感；客流拉动二期，见 DISH_PHASE2_TRAFFIC）
var DISH_HOT_SOLD_MULT = 1.8;        // 爆款：全网日销量 ≥ 在售菜日均 1.8 倍
var DISH_HOT_RATING = 4.5;           // 爆款：评分 ≥ 4.5
var DISH_HOT_STREAK = 3;             // 爆款：连续 3 天
var DISH_HOT_BOOST = 1.3;            // 爆款在销量归属里的权重（客流拉动二期）
var DISH_DECLINE_RATIO = 0.55;       // 衰退：日销量连续 5 天 < 上架初期均值的 55%
var DISH_DECLINE_STREAK = 5;
var DISH_DECAY_PER_DAY = 0.03;       // 衰退后销量权重每日 −3%
var DISH_DECAY_FLOOR = 0.40;         // 衰退权重下限 −40%
var DISH_IMITATED_DECLINE_DAYS = 10; // §4/§6：被模仿满 10 天转衰退（imitatedDay 由二期竞争侧写）
/* 爆款客流拉动（稿 §7，二期全量生效；一期只记录爆款不拉客流——稿 §10 一期范围） */
var DISH_PHASE2_TRAFFIC = false;     // 二期开关：拼接方启用菜单系数全量时置 true
var DISH_HOT_TRAFFIC_MAX = 0.12;     // 爆款拉动总上限 +12%
var DISH_HOT_TRAFFIC_EACH = 0.01;    // 最强一道之外每道爆款 +1%
var DISH_MENU_F_LO = 0.92, DISH_MENU_F_HI = 1.12; // §8：菜单系数钳制 0.92–1.12
/* 缺货链（稿 §5） */
var DISH_LIMIT_DAYS_LEFT = 1;        // 主料库存可用天数跌破 1 天 → 限量
var DISH_SOLDOUT_LOSS_LO = 0.02, DISH_SOLDOUT_LOSS_HI = 0.05; // 售罄当日需求损失 −2%–−5%（按售罄菜销量占比缩放）
var DISH_URGENT_MARKUP = 1.2;        // 加急采购价格 +20%
/* 食材成本（稿 §7）：4 种有行情的读 CITY_PRICE_SERIES 当日价（经 cityPrices 守卫），
 * 其余 6 种用标准成本常量（内部核算，不对外显示为行情价） */
var DISH_MARKET_MAP = { '五花肉（冷鲜）': '五花肉', '鸡蛋': '鸡蛋', '食用油（大豆）': '大豆油', '面粉（高筋）': '高筋面粉' }; // 库存行名 → 行情序列名
var DISH_MARKET_BASE = { '五花肉': 17.5, '鸡蛋': 5.05, '大豆油': 9.7, '高筋面粉': 3.4 }; // citystats 未加载时的兜底基数（与 CITY_PRICE_SERIES base 同数）
var DISH_STD_COST = { '大米（东北）': 3.2, '青菜（时令）': 4.5, '辣椒（干）': 18, '花椒': 32, '鸡精/调味包': 1.1, '冻品虾仁': 26 }; // 元/库存单位，稿 §7 表
/* 借调记账（稿 §1 代价②③） */
var DISH_BORROW_WORKLOAD = 15;       // 抽调期间 workload +15（只在 dishes 域记账，不改 EMP）
var DISH_TEAM_MEMBER_N = 4;          // 组员从 ops 抽 3–4 人（取 4）
/* 跟学折扣（稿 §6/§7，二期 v2.2 落地：followRival 已实现，见 dishFollowRival） */
var DISH_FOLLOW_BUDGET_MULT = 0.70, DISH_FOLLOW_CYCLE_MULT = 0.60, DISH_FOLLOW_Q_CAP = -8;
var DISH_FOLLOW_INTEL_LAG_DAYS = 2;  // §6：情报滞后 2 天——对手刚上的菜头 2 天学不了
/* 被模仿（稿 §6，二期 v2.2 落地：dishImitationScan 在日推进里跑，见 _dishDayStep 第 6 步） */
var DISH_IMITATE_DAYS = 12;          // §6：爆款满 12 天，对手上同品类仿品
/* 单菜经营（v2.22，审计修订版#11）：同一道菜在每家店可单独定价/下架/主推/打折。
 * 状态挂 st.storeOps[storeId][dishId]（随 dishes 域整仓进存档，格式仍 1）；
 * 无记录的店×菜完全按全网菜单走，旧档缺字段补 {} 后行为不变。 */
var DISH_STORE_PRICE_LO = 0.5, DISH_STORE_PRICE_HI = 2; // 本店价钳在全网价 50%–200%
var DISH_STORE_PRICE_MIN = 5, DISH_STORE_PRICE_MAX = 200;
var DISH_STORE_HERO_W = 1.25;        // 本店招牌在该店销量归属里的权重
var DISH_STORE_HERO_TRAFFIC = 0.02;  // 招牌菜在售：该店来客 +2%（进 dishMenuFactor）
var DISH_STORE_HERO_RATING = 0.08;   // 招牌菜顾客打分 +0.08
var DISH_STORE_PROMO_RATE = 0.2;     // 滞销折扣：8 折
var DISH_STORE_PROMO_DAYS = 3;       // 连打 3 天（含今天），到期自动恢复
var DISH_STORE_PROMO_COOLDOWN = 3;   // 折扣结束后隔 3 天才能再打
var DISH_STORE_PROMO_W = 1.15;       // 折扣期除降价本身外再多招揽的权重
var DISH_STORE_PROMO_TRAFFIC = 0.015, DISH_STORE_PROMO_TRAFFIC_CAP = 0.03;
var DISH_STORE_OFF_TRAFFIC = 0.008, DISH_STORE_OFF_TRAFFIC_CAP = 0.024; // 每下架一道本店少来客（封顶）
/* v2.26 会员专属菜（MEMBER §8.4）：定案数值以 member.js 参数区
 * exclusiveDish* 为准（运行时读），以下只是 member 缺席时的同值
 * 兜底，改数值两处同改。能点人群占比兜底 = 45% ×（11%+3%）。 */
var DISH_MEMBER_ONLY_SLOTS = 2;       // 全网专享位上限 2 道，不占菜单位
var DISH_MEMBER_ONLY_W = 1.5;         // 专享菜在金卡黑金客流里的权重倍数
var DISH_MEMBER_ONLY_TRAFFIC_EACH = 0.008, DISH_MEMBER_ONLY_TRAFFIC_CAP = 0.016; // 每道来客 +0.8%，封顶 +1.6%
var DISH_MEMBER_ELIGIBLE_SHARE = 0.063; // 金卡黑金结账客占比兜底（member 在场时按真实人数算）
/* v2.27 黑金试吃 / 试卖分层（MEMBER §8.4）：定案数值以 member.js
 * 参数区 tasting* / presale* 为准（运行时读），以下只是 member
 * 缺席时的同值兜底，改数值两处同改。黑金能点人群占比兜底 =
 * 45% × 3%。 */
var DISH_TASTING_W = 1.5;             // 试吃菜在黑金客流里的抢人劲头
var DISH_PRESALE_W = 1.3;             // 分层试卖菜在金卡黑金客流里的抢人劲头
var DISH_BLACK_ELIGIBLE_SHARE = 0.0135; // 黑金结账客占比兜底
/* 种子配方（稿 §2.1：按菜名配死，只引用现有 10 种食材；qty = 每份用量，按库存单位） */
var DISH_SEED_RECIPES = {
  '招牌麻辣烫（大份）': { cat: '招牌', quality: 82, recipe: [{ inv: '五花肉（冷鲜）', qty: 0.25, pre: 'semi-mala' }, { inv: '青菜（时令）', qty: 0.3, pre: 'semi-mala' }, { inv: '辣椒（干）', qty: 0.03, pre: 'semi-mala' }, { inv: '花椒', qty: 0.02, pre: 'semi-mala' }, { inv: '鸡精/调味包', qty: 1, pre: 'semi-mala' }] },
  '现炒回锅肉饭': { cat: '主食', quality: 78, recipe: [{ inv: '五花肉（冷鲜）', qty: 0.3, pre: 'semi-huiguo' }, { inv: '大米（东北）', qty: 0.35 }, { inv: '青菜（时令）', qty: 0.15 }, { inv: '辣椒（干）', qty: 0.02 }, { inv: '食用油（大豆）', qty: 0.05 }, { inv: '鸡精/调味包', qty: 1, pre: 'semi-huiguo' }] },
  '手工米线（酸辣）': { cat: '主食', quality: 80, recipe: [{ inv: '面粉（高筋）', qty: 0.3 }, { inv: '鸡蛋', qty: 1 }, { inv: '青菜（时令）', qty: 0.1, pre: 'semi-veg' }, { inv: '辣椒（干）', qty: 0.02 }, { inv: '鸡精/调味包', qty: 1 }] },
  '炭火烤鱼（小份）': { cat: '热菜', quality: 85, recipe: [{ inv: '辣椒（干）', qty: 0.05, pre: 'semi-sauce' }, { inv: '花椒', qty: 0.03, pre: 'semi-sauce' }, { inv: '食用油（大豆）', qty: 0.1, pre: 'semi-sauce' }, { inv: '青菜（时令）', qty: 0.2 }, { inv: '鸡精/调味包', qty: 1, pre: 'semi-sauce' }] },
  '时令小炒拼盘': { cat: '热菜', quality: 72, recipe: [{ inv: '青菜（时令）', qty: 0.4, pre: 'semi-veg' }, { inv: '鸡蛋', qty: 2 }, { inv: '五花肉（冷鲜）', qty: 0.15, pre: 'semi-pork' }, { inv: '食用油（大豆）', qty: 0.05 }] },
};
var DISH_STAGE_LABEL = { '研发中': '在研', '试卖中': '试卖中', '新品': '刚上架', '爆款': '卖爆了', '稳定': '在售', '衰退': '卖不动了', '已下架': '已下架' }; // §9：界面只写店里的话
/* 菜品组合工程（v2.32）：菜单矩阵 / 价格带 / 套餐 / 四季菜单。
 * 状态挂 st.combo（随 dishes 域整仓进存档，格式仍 1，旧档缺字段自愈）；
 * 套餐进每日结账客流分配、按套餐价一次并账，组件销量与食材展开记，
 * 进账已在门店结算现金里，不重复进现金。 */
var DISH_PRICE_BANDS = [
  { key: 'b0', label: '¥20 以下', lo: 0, hi: 19, mid: 18 },
  { key: 'b1', label: '¥20–29', lo: 20, hi: 29, mid: 25 },
  { key: 'b2', label: '¥30–39', lo: 30, hi: 39, mid: 35 },
  { key: 'b3', label: '¥40–59', lo: 40, hi: 59, mid: 48 },
  { key: 'b4', label: '¥60–89', lo: 60, hi: 89, mid: 68 },
  { key: 'b5', label: '¥90 以上', lo: 90, hi: 99999, mid: 98 },
];
var DISH_COMBO_MAX = 8;              // 套餐最多同时摆 8 个，菜单别摆成套餐墙
var DISH_COMBO_ITEMS_MIN = 2, DISH_COMBO_ITEMS_MAX = 4;
var DISH_COMBO_PRICE_LO = 0.6;       // 套餐价不得低于单买合计的六成（再低就是白送）
var DISH_COMBO_TRAFFIC_EACH = 0.006, DISH_COMBO_TRAFFIC_CAP = 0.018; // 有套餐可选，每店来客略多
var DISH_SEASONS = [
  { key: 'spring', label: '春', menuLabel: '春季菜单' },
  { key: 'summer', label: '夏', menuLabel: '夏季菜单' },
  { key: 'autumn', label: '秋', menuLabel: '秋季菜单' },
  { key: 'winter', label: '冬', menuLabel: '冬季菜单' },
];
var DISH_SEASON_IN_W = 1.18;         // 应季菜这阵子更好卖
var DISH_SEASON_NEAR_W = 0.96;       // 相邻季节的菜稍慢一点
var DISH_SEASON_OFF_W = 0.88;        // 正过季的菜明显慢下来
var DISH_SEASON_TRAFFIC_EACH = 0.004, DISH_SEASON_TRAFFIC_CAP = 0.012;

/* ---- 小工具（与 delivery.js 同风格） ---- */
function _dishClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _dishHash(s) { s = String(s == null ? '' : s); var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _dishRound2(v) { return Math.round(v * 100) / 100; }
function dishNowDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _dishFeed(text) {
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') { SIM.say('运营管理中心', '菜品研发组', text, '经营'); return; } } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.log === 'function') SIM.log('菜品研发', text); } catch (e) {}
}
function _dishSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') return GAME.mut.money.spend(amount, why); } catch (e) {}
  return false;
}
function _dishLedger(st, entry) {
  entry.day = dishNowDay();
  st.ledger.push(entry);
  if (st.ledger.length > 400) st.ledger.splice(0, st.ledger.length - 400);
}

/* ================= 状态：GAME.state.dishes 唯一来源，懒种子（稿 §2） ================= */
/* 性能（v2.7 O5）：对象身份快路径——GAME.state.dishes 与上次返回是同一对象时
 * 直接返回，跳过约 18 项补齐检查 + Object.keys(stock)；对象换了（新档/读档）
 * 则走完整检查。等价性：补齐只针对新档/旧档缺字段；运行中无代码删改本域字段
 * 后靠反复调 dishState() 修复（GAME.state.dishes 只在 dishState 新建与
 * save.js 恢复时整体赋值，且恢复后 dishRestore() 走完整检查），同一对象
 * 的字段只由域内函数按契约改写，快路径不跳过任何一次应有的修复。 */
var _dishStateLastObj = null, _dishStateLastSt = null;
function dishState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null; } catch (e) { st = null; }
  if (st && st === _dishStateLastObj) return _dishStateLastSt;
  if (!st) {
    st = {
      library: [], menu: [], team: [], trials: {}, rivalHits: [], stockUse: {},
      seq: 0, _day: dishNowDay(),
      /* 以下为实现字段（契约外，稿 §2.1 结构之上补齐一期闭环所需） */
      menuVer: 0,            // §8：菜单版本号，menu 每次变更 +1，进 SIM 客流缓存键
      stock: {},             // §5：数值影子库存 {食材名: {qty, unit, dailyBase}}
      ledger: [],            // 本域现金留痕（研发/回炉/加急采购，金额与 GAME.mut.money 对应）
      borrowLog: [],         // §1：借调记账 {empId, role, workload:15, sinceDay}（不改 EMP 本体）
      topicsSeen: {},        // 选题日 str 数据支持占用记账 {empId: day}
      _foodDelta: {},        // §8：storeId -> 待并账的配方成本差额（整数分，正=多花，负=省下）
      _soldout: {},          // 当日售罄标记 {dishId: true}（每日重算）
      _soldoutCause: {},       // 售罄成因 {dishId: '库存不足'|'厨房产能不足'|'批次封存'}（KITCHEN §8.2，三路分开记）
      storeOps: {},            // v2.22 单菜经营 {storeId: {dishId: {price,off,hero,promo,...}}}，随域进存档
      combo: null,             // v2.32 菜品组合工程（套餐/四季菜单），_dishHealCombo 补齐
      log: [],               // 域内大事记（上架/爆款/售罄/失败，界面动态读）
    };
    try { GAME.state.dishes = st; } catch (e) {}
    dishSeed(st);
  }
  /* 旧档 / 半成品域补齐缺失字段（save.js 恢复后 dishRestore 也走这里） */
  if (!Array.isArray(st.library)) st.library = [];
  if (!Array.isArray(st.menu)) st.menu = [];
  if (!Array.isArray(st.team)) st.team = [];
  if (!st.trials) st.trials = {};
  if (!Array.isArray(st.rivalHits)) st.rivalHits = [];
  if (!st.stockUse) st.stockUse = {};
  if (!st.stock) st.stock = {};
  if (!Array.isArray(st.ledger)) st.ledger = [];
  if (!Array.isArray(st.borrowLog)) st.borrowLog = [];
  if (!st.topicsSeen) st.topicsSeen = {};
  if (!st._foodDelta) st._foodDelta = {};
  if (!st._soldout) st._soldout = {};
  if (!st._soldoutCause) st._soldoutCause = {};
  _dishHealStoreOps(st); // v2.22：旧档缺 storeOps 补 {}，坏记录逐项修（招牌唯一/下架无招牌）
  _dishHealCombo(st); // v2.32：旧档缺 combo 补空套餐/四季菜单，坏记录逐项修
  if (!Array.isArray(st.log)) st.log = [];
  if (typeof st.seq !== 'number') st.seq = st.library.length;
  if (typeof st.menuVer !== 'number') st.menuVer = 0;
  if (!Object.keys(st.stock).length) dishShadowInit(st);
  if (!st.library.length) dishSeedLibrary(st);
  if (!st.team.length) dishSeedTeam(st);
  _dishStateLastObj = st; _dishStateLastSt = st; /* v2.7 O5：记下本次返回的对象身份 */
  return st;
}
/* 种子一：BIZ.menuTop 5 道迁入菜品库（稿 §2.1：销量/售价用原值，stage 直接给「稳定」） */
function dishSeedLibrary(st) {
  var menuTop = null;
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.menuTop)) menuTop = BIZ.menuTop; } catch (e) {}
  if (!menuTop) menuTop = [['招牌麻辣烫（大份）', 1280, '¥32'], ['现炒回锅肉饭', 964, '¥28'], ['手工米线（酸辣）', 857, '¥24'], ['炭火烤鱼（小份）', 743, '¥68'], ['时令小炒拼盘', 512, '¥36']]; // BIZ 未就绪时的同值兜底（与 suite.js 原值一致）
  var day = dishNowDay();
  menuTop.forEach(function (m) {
    var seed = DISH_SEED_RECIPES[m[0]] || { cat: '热菜', quality: 70, recipe: [] };
    st.seq++;
    var d = {
      id: 'dish' + st.seq, name: m[0], cat: seed.cat,
      price: parseFloat(String(m[2]).replace(/[¥,]/g, '')) || 0,
      recipe: JSON.parse(JSON.stringify(seed.recipe)), costRate: 0,
      stage: '稳定', quality: seed.quality,
      rating: 0, ratingCnt: 0,
      soldTotal: m[1] || 0, soldToday: m[1] || 0,
      onDay: day - 30, hotDay: null,
      projectId: null, source: '自研', imitatedDay: null, limited: false, brandId: 'main',
      /* 初期均值基线 = 迁移时的原销量（定案 2026-12-04）：种子菜 onDay 在 30 天前、
       * 不再走「上架初期 7 天」采样窗口；不给基线则 earlyAvg 恒为 0，
       * 低销量衰退通道对种子菜永不触发。原销量即迁移前的日销量水平，作基线恰当。 */
      hist: [], priceChanges: [], rd: null, _hotStreak: 0, _lowStreak: 0, _decayDays: 0, _earlySum: m[1] || 0, _earlyCnt: m[1] ? 1 : 0,
    };
    d.costRate = dishCostRate(d, day);
    st.library.push(d);
    if (st.menu.indexOf(d.id) < 0 && st.menu.length < DISH_MENU_SLOTS) st.menu.push(d.id);
  });
  return st;
}
/* 种子二：研发组落位（稿 §1）——从现有 EMP 按岗位+能力挑人，只存 id 引用 */
function _dishEmps() {
  var list = null;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.employees) list = GAME.state.employees.list; } catch (e) {}
  if (!list) { try { if (typeof EMP !== 'undefined' && Array.isArray(EMP)) list = EMP; } catch (e) {} }
  return list || [];
}
function _dishEmpById(id) {
  var list = _dishEmps();
  /* v2.2 回归：表单 select 的 .value 回来永远是字符串，而真机 EMP id 是数字；
   * 严格 === 会让组长查不到人、立项直接失败（浏览器实测）。两侧统一转字符串再比。 */
  for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
  return null;
}
function _dishPickEmp(deptId, slots) {
  var list = _dishEmps(), best = null;
  list.forEach(function (e) {
    if (!e || e.dept !== deptId) return;
    if (slots && slots.length && slots.indexOf(e.slot || e.pos) < 0) return;
    if (!best || (e.ability || 0) > (best.ability || 0)) best = e;
  });
  return best;
}
function dishSeedTeam(st) {
  var day = dishNowDay(), team = [], used = {};
  function add(emp, role) {
    if (!emp || used[emp.id]) return;
    used[emp.id] = true;
    team.push({ empId: emp.id, role: role, sinceDay: day });
    st.borrowLog.push({ empId: emp.id, role: role, workload: DISH_BORROW_WORKLOAD, sinceDay: day }); // §1：借调代价在本域记账
  }
  add(_dishPickEmp('ops', ['店长教练', '区域经理']), '组长');                       // §1：组长由 ops 店长教练/区域经理里能力最高者担任
  var ops = _dishEmps().filter(function (e) { return e && e.dept === 'ops' && !used[e.id]; })
    .sort(function (a, b) { return (b.ability || 0) - (a.ability || 0); });
  for (var i = 0; i < ops.length && team.filter(function (t) { return t.role === '组员'; }).length < DISH_TEAM_MEMBER_N; i++) add(ops[i], '组员'); // 组员从 ops 抽 3–4 人
  add(_dishPickEmp('qa', ['实验室检验员']), '食安评审');                            // §1：qa 借调 1 人
  add(_dishPickEmp('str', ['数据分析师', '商业分析师']), '数据支持');               // §1：str 借调 1 人
  add(_dishPickEmp('scm', ['采购专员']), '采购支持');                               // §1：scm 借调 1 人
  st.team = team;
  return team;
}
function dishSeed(st) { dishShadowInit(st); dishSeedLibrary(st); dishSeedTeam(st); return st; }
/* v2.22 单菜经营状态自愈：旧档没有 storeOps、或记录被改坏时逐项修回合法形状。
 * 只在 dishState 完整检查时跑（新档/读档换对象），运行中不反复扫。 */
function _dishHealStoreOps(st) {
  if (!st.storeOps || typeof st.storeOps !== 'object' || Array.isArray(st.storeOps)) st.storeOps = {};
  Object.keys(st.storeOps).forEach(function (sid) {
    var per = st.storeOps[sid];
    if (!per || typeof per !== 'object' || Array.isArray(per)) { delete st.storeOps[sid]; return; }
    var heroSeen = false;
    Object.keys(per).forEach(function (did) {
      var e = per[did];
      if (!e || typeof e !== 'object' || Array.isArray(e)) { delete per[did]; return; }
      e.price = (typeof e.price === 'number' && isFinite(e.price) && e.price > 0) ? Math.round(e.price) : null;
      e.off = !!e.off;
      e.hero = !!e.hero && !e.off && !heroSeen; // 每店至多一道招牌，下架菜不能是招牌
      if (e.hero) heroSeen = true;
      if (!e.promo || typeof e.promo !== 'object' || typeof e.promo.untilDay !== 'number') e.promo = null;
      else e.promo = { rate: DISH_STORE_PROMO_RATE, startDay: typeof e.promo.startDay === 'number' ? e.promo.startDay : e.promo.untilDay, untilDay: e.promo.untilDay };
      if (!Array.isArray(e.priceChanges)) e.priceChanges = [];
      e.priceChanges = e.priceChanges.filter(function (d) { return typeof d === 'number'; });
      ['soldStore', 'revStore', 'promoSold', 'promoGiven', 'promoRuns'].forEach(function (k) {
        if (typeof e[k] !== 'number' || !isFinite(e[k]) || e[k] < 0) e[k] = 0;
      });
    });
  });
  return st.storeOps;
}
/* v2.32 组合工程状态自愈：旧档没有 combo、或记录被改坏时逐项修回合法形状。
 * 只在 dishState 完整检查时跑（新档/读档换对象），运行中不反复扫。 */
function _dishHealCombo(st) {
  if (!st.combo || typeof st.combo !== 'object' || Array.isArray(st.combo)) st.combo = {};
  var c = st.combo;
  if (!Array.isArray(c.combos)) c.combos = [];
  c.combos = c.combos.filter(function (x) {
    return x && typeof x === 'object' && x.id && Array.isArray(x.items) && x.items.length >= DISH_COMBO_ITEMS_MIN && x.price > 0;
  }).slice(0, DISH_COMBO_MAX);
  c.combos.forEach(function (x) {
    x.name = String(x.name || '套餐').slice(0, 16);
    x.price = Math.round(x.price);
    x.active = x.active !== false;
    x.items = x.items.filter(function (it) { return it && it.dishId; }).map(function (it) {
      return { dishId: it.dishId, qty: _dishClamp(Math.round(+it.qty || 1), 1, 2) };
    });
    ['soldTotal', 'soldToday', 'revTotal', 'revToday', 'costTotal'].forEach(function (k) {
      if (typeof x[k] !== 'number' || !isFinite(x[k]) || x[k] < 0) x[k] = 0;
    });
    if (typeof x.createdDay !== 'number') x.createdDay = dishNowDay();
    if (typeof x.lastDay !== 'number') x.lastDay = 0;
  });
  if (!c.seasonMenus || typeof c.seasonMenus !== 'object' || Array.isArray(c.seasonMenus)) c.seasonMenus = {};
  DISH_SEASONS.forEach(function (s) {
    if (!Array.isArray(c.seasonMenus[s.key])) c.seasonMenus[s.key] = [];
    c.seasonMenus[s.key] = c.seasonMenus[s.key].filter(function (id) { return typeof id === 'string'; }).slice(0, DISH_MENU_SLOTS);
  });
  if (typeof c.seq !== 'number' || !(c.seq >= 0)) c.seq = c.combos.length;
  if (!DISH_SEASONS.some(function (s) { return s.key === c.lastSeason; })) c.lastSeason = dishSeasonOfDay(dishNowDay());
  if (!DISH_SEASONS.some(function (s) { return s.key === c.seasonApplied; })) c.seasonApplied = '';
  if (!DISH_SEASONS.some(function (s) { return s.key === c.seasonPending; })) c.seasonPending = '';
  return c;
}
/* 存档恢复后调用（save.js restore 行见 SPLICE）：只补齐与重建影子库存，不凭空造数据 */
function dishRestore() {
  _dishStateLastObj = null; _dishStateLastSt = null; // 恢复后强制走完整补齐（含 storeOps 自愈）
  var st = dishState();
  if (!Object.keys(st.stock).length) dishShadowInit(st);
  return st;
}

/* ================= 库存影子账（稿 §5） =================
 * 库存行是字符串展示值（「1,240 斤」）：dishes 域解析出数值影子库存维护增减，
 * 展示层仍读原字段；本模块不直接改库存行（写回口径见 SPLICE）。 */
function _dishParseQtyStr(s) {
  var m = String(s == null ? '' : s).replace(/,/g, '').match(/([\d.]+)\s*(.*)$/);
  return m ? { qty: parseFloat(m[1]) || 0, unit: m[2] || '' } : { qty: 0, unit: '' };
}
function dishInvRows() {
  var rows = null;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.inventory) rows = GAME.state.inventory.items; } catch (e) {}
  if (!rows) { try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.inv)) rows = BIZ.inv; } catch (e) {} }
  return rows || [];
}
function dishShadowInit(st) {
  st.stock = {};
  dishInvRows().forEach(function (r) {
    var q = _dishParseQtyStr(r[1]), d = _dishParseQtyStr(r[2]);
    st.stock[r[0]] = { qty: q.qty, unit: q.unit || d.unit, dailyBase: d.qty };
  });
  return st.stock;
}
/* 影子库存增量入口（DISH-SPLICE.md ②I 方案②，域内实现）：既有补货动作到货后
 * 调本函数把到货量加进影子库存，避免用 dishShadowInit 全量重播抹平当日已消耗。
 * 守卫：qty 须为正数；该食材尚无影子库存条目时先按现行库存行重播一次再加
 * （重播只发生在条目缺失时，不动已有条目的当日消耗）。返回加后的库存量，
 * 食材名为空 / qty 非法时返回 null。拼接方（补货动作侧）只需在到货后调用
 * dishStockAdd(食材名, 到货量)，接口形状即此签名，不需要改本域其他函数。 */
function dishStockAdd(invName, qty) {
  if (!invName || !(qty > 0) || !isFinite(qty)) return null;
  var st = dishState();
  if (!st.stock[invName]) dishShadowInit(st);
  var s = st.stock[invName];
  if (!s) return null;
  s.qty = _dishRound2((s.qty + qty) * 100) / 100;
  return s.qty;
}
/* 某食材当日单价：有行情的读 cityPrices（守卫），其余读标准成本常量（稿 §7） */
function dishInvUnitPrice(invName, day) {
  var seriesName = DISH_MARKET_MAP[invName];
  if (seriesName) {
    try {
      if (typeof cityPrices === 'function') {
        var rows = cityPrices(day == null ? dishNowDay() : day) || [];
        for (var i = 0; i < rows.length; i++) if (rows[i].name === seriesName) return rows[i].price;
      }
    } catch (e) {}
    return DISH_MARKET_BASE[seriesName] || 0;
  }
  return DISH_STD_COST[invName] || 0;
}
/* 单份食材成本（元）与成本率（稿 §3④ / §7） */
function dishUnitCost(dish, day) {
  if (!dish || !dish.recipe) return 0;
  var sum = 0;
  dish.recipe.forEach(function (r) { sum += (r.qty || 0) * dishInvUnitPrice(r.inv, day); });
  return _dishRound2(sum);
}
function dishCostRate(dish, day) {
  if (!dish || !(dish.price > 0)) return 0;
  return _dishRound2(dishUnitCost(dish, day) / dish.price * 100) / 100;
}
/* 一道菜还能卖多少份（按影子库存最紧的那味料算） */
function dishServingsLeft(st, dish) {
  var left = Infinity;
  (dish.recipe || []).forEach(function (r) {
    if (!(r.qty > 0)) return;
    var s = st.stock[r.inv];
    var q = s ? s.qty : 0;
    left = Math.min(left, Math.floor(q / r.qty));
  });
  return left === Infinity ? 999999 : Math.max(0, left);
}
/* 某食材被在售菜占用情况（供应链页「在售菜占用」列读这里，稿 §9） */
function dishStockUseOf(st, invName) {
  var dishes = [];
  var exclIds = {};
  _dishMemberOnlyIds(st).forEach(function (id) { exclIds[id] = true; });
  st.library.forEach(function (d) {
    if (st.menu.indexOf(d.id) < 0 && !exclIds[d.id] && !_dishRestrictedInfo(d)) return; // 专享/试吃菜也吃库存，一并算占用
    (d.recipe || []).forEach(function (r) { if (r.inv === invName && r.qty > 0) dishes.push({ dishId: d.id, name: d.name, perDay: Math.round(r.qty * (d.soldToday || 0)) }); });
  });
  var s = st.stock[invName];
  var perDay = dishes.reduce(function (n, x) { return n + x.perDay; }, 0) + (s ? s.dailyBase || 0 : 0);
  return { dishes: dishes, daysLeft: (s && perDay > 0) ? _dishRound2(s.qty / perDay * 10) / 10 : null };
}

/* ================= 选题（稿 §3①，一期：品类热度 + 自由立项） ================= */
function dishBuildTopics() {
  var st = dishState(), day = dishNowDay(), topics = [];
  /* 来源 1：品类热度——城市总览今日单量靠前的业态（守卫读 GAME.sel.cityCategoryHeat） */
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.cityCategoryHeat === 'function') {
      var heat = GAME.sel.cityCategoryHeat() || [];
      heat.slice(0, 3).forEach(function (h, i) {
        topics.push({ id: 'heat' + day + '_' + i, kind: 'heat', label: (h.kind || h.name || '热门品类') + ' 这阵子卖得火', cat: _dishCatForKind(h.kind || h.name), mainInv: null, marks: ['热度顺风'], bonus: DISH_TOPIC_BONUS_HEAT, from: '品类热度' });
      });
    }
  } catch (e) {}
  /* 来源 3 的判定（成本窗口）在立项时按主料当日行情算（见 dishTopicBonus），不单独刷题；
   * 来源 2 门店反馈、来源 4 对手爆款为二期（稿 §10），rivalHits 只留接口。 */
  return topics;
}
function _dishCatForKind(kind) {
  if (!kind) return '热菜';
  if (/粉|面|米线/.test(kind)) return '主食';
  if (/茶饮|饮/.test(kind)) return '饮品';
  if (/烘焙|甜/.test(kind)) return '甜品';
  if (/烧烤/.test(kind)) return '热菜';
  return '热菜';
}
/* 选题加成（0–8，稿 §3①）：热度顺风 +5；主料处于行情低位（低于基数 3%）→ 成本窗口 +3 */
function dishTopicBonus(opts, day) {
  var bonus = 0;
  if (opts.topic && opts.topic.marks && opts.topic.marks.indexOf('热度顺风') >= 0) bonus += DISH_TOPIC_BONUS_HEAT;
  if (opts.mainInv && DISH_MARKET_MAP[opts.mainInv]) {
    var p = dishInvUnitPrice(opts.mainInv, day), base = DISH_MARKET_BASE[DISH_MARKET_MAP[opts.mainInv]] || 0;
    if (base > 0 && p < base * 0.97) bonus += DISH_TOPIC_BONUS_COST;
  }
  return Math.min(8, bonus);
}

/* ================= 研发管线（稿 §3②，项目制） ================= */
function dishById(id) {
  var st = dishState();
  for (var i = 0; i < st.library.length; i++) if (st.library[i].id === id) return st.library[i];
  return null;
}
/* ================= 会员专属菜（v2.26，MEMBER §8.4） =================
 * 位子记在 member 域（exclusiveDishes.slots），菜上挂 memberOnly
 * 标记；member 域在场时以位子名单为准（撤下后标记没清干净也不
 * 卖），member 缺席时认标记（存档里带过来的专享菜照常卖给金卡
 * 黑金那份客流）。专享菜不进 menu、不占菜单位，全网各店同价
 * 同卖，本店下架/招牌/折扣记录不拦它。 */
function _dishMemberParam(key, fallback) {
  try {
    if (typeof MEMB_PARAMS !== 'undefined' && MEMB_PARAMS && typeof MEMB_PARAMS[key] === 'number') return MEMB_PARAMS[key];
  } catch (e) {}
  return fallback;
}
function _dishMemberOnlyIds(st) {
  var ids = [], seen = {};
  var cap = _dishMemberParam('exclusiveSlots', DISH_MEMBER_ONLY_SLOTS);
  try {
    var mst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.member : null;
    if (mst && mst.exclusiveDishes && Array.isArray(mst.exclusiveDishes.slots)) {
      mst.exclusiveDishes.slots.forEach(function (s) {
        if (s && s.dishId && !seen[s.dishId] && ids.length < cap) { seen[s.dishId] = true; ids.push(s.dishId); }
      });
      return ids;
    }
  } catch (e) {}
  st.library.forEach(function (d) {
    if (d.memberOnly && !seen[d.id] && ids.length < cap) { seen[d.id] = true; ids.push(d.id); }
  });
  return ids;
}
function _dishMemberOnlyDishes(st) {
  var byId = {};
  st.library.forEach(function (d) { byId[d.id] = d; });
  return _dishMemberOnlyIds(st).map(function (id) { return byId[id]; })
    .filter(function (d) {
      return d && d.price > 0 && ['新品', '爆款', '稳定', '衰退'].indexOf(d.stage) >= 0;
    });
}
/* 能点专享菜的人占结账客的比例：member 在场按真实金卡黑金人数
 * 算（membExclusiveDishEligibleShare），缺席用种子兜底。 */
function _dishMemberEligibleShare() {
  try {
    if (typeof membExclusiveDishEligibleShare === 'function') return membExclusiveDishEligibleShare();
  } catch (e) {}
  try {
    var mst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.member : null;
    if (mst && mst.total > 0 && mst.byTier) {
      return Math.max(0, Math.min(0.45, 0.45 * ((mst.byTier.gold || 0) + (mst.byTier.black || 0)) / mst.total));
    }
  } catch (e) {}
  return DISH_MEMBER_ELIGIBLE_SHARE;
}
/* v2.27 试吃/试卖记录读取：记录在 member 域（dishTastings），
 * member 缺席时无试吃菜，行为与旧版一致。 */
function _dishTastingRecord(dishId) {
  try {
    var mst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.member : null;
    if (mst && mst.dishTastings && mst.dishTastings.records) return mst.dishTastings.records[dishId] || null;
  } catch (e) {}
  return null;
}
function _dishBlackEligibleShare() {
  try {
    if (typeof membTastingEligibleShare === 'function') return membTastingEligibleShare();
  } catch (e) {}
  try {
    var mst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.member : null;
    if (mst && mst.total > 0 && mst.byTier) {
      return Math.max(0, Math.min(0.45, 0.45 * (mst.byTier.black || 0) / mst.total));
    }
  } catch (e) {}
  return DISH_BLACK_ELIGIBLE_SHARE;
}
/* 这道菜在这一天是不是只给一部分会员点：试吃只给黑金（level 2，
 * 按试吃价），分层试卖只给金卡黑金（level 1，按正式价）。窗口外
 * 返回 null，照常卖。 */
function _dishRestrictedInfo(dish, day) {
  if (!dish) return null;
  var d = day == null ? dishNowDay() : day;
  var rec = _dishTastingRecord(dish.id);
  if (!rec) return null;
  if (rec.phase === 'tasting' && d >= rec.startDay && d <= rec.endDay) {
    return {
      kind: 'tasting', level: 2, rec: rec,
      price: rec.tastePrice > 0 ? rec.tastePrice : dish.price,
      attraction: _dishMemberParam('tastingAttraction', DISH_TASTING_W),
    };
  }
  if (rec.phase === 'presale' && rec.presale && d >= rec.presale.startDay && d <= rec.presale.endDay) {
    return {
      kind: 'presale', level: 1, rec: rec, price: dish.price,
      attraction: _dishMemberParam('presaleAttraction', DISH_PRESALE_W),
    };
  }
  return null;
}
function _dishRestrictedDishes(st, day) {
  return st.library.filter(function (d) { return d && d.price > 0 && _dishRestrictedInfo(d, day); });
}
/* 上市首周旺慢（试吃反馈落的 boost）：窗口内乘进销量权重。 */
function _dishBoostMult(dish, day) {
  var rec = _dishTastingRecord(dish.id);
  if (!rec || !rec.boost || typeof rec.boost.mult !== 'number') return 1;
  var d = day == null ? dishNowDay() : day;
  if (d < rec.boost.fromDay || d > rec.boost.untilDay) return 1;
  return Math.max(0.5, Math.min(1.5, rec.boost.mult));
}
/* 上架/下架顺手清专享：菜回到所有人能点、或彻底停卖时，位子
 * 同步收回，不留「菜单上卖着、位子还占着」的两头账。 */
function _dishClearMemberOnly(st, dish) {
  var was = !!dish.memberOnly;
  dish.memberOnly = false;
  try {
    var mst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.member : null;
    if (mst && mst.exclusiveDishes && Array.isArray(mst.exclusiveDishes.slots)) {
      var before = mst.exclusiveDishes.slots.length;
      mst.exclusiveDishes.slots = mst.exclusiveDishes.slots.filter(function (s) { return s.dishId !== dish.id; });
      if (mst.exclusiveDishes.slots.length !== before) was = true;
    }
  } catch (e) {}
  return was;
}
function _dishTeamEmp(st, role) {
  var m = st.team.filter(function (t) { return t.role === role; })[0];
  return m ? _dishEmpById(m.empId) : null;
}
function _dishMemberAbilityAvg(st) {
  var ms = st.team.filter(function (t) { return t.role === '组员'; });
  if (!ms.length) return 60;
  var sum = 0, n = 0;
  ms.forEach(function (t) { var e = _dishEmpById(t.empId); if (e) { sum += e.ability || 0; n++; } });
  return n ? sum / n : 60;
}
/* 品质公式（稿 §3② 写死口径，纯函数可对账） */
function dishQualityFormula(leaderAbility, memberAvg, topicBonus, tierKey, rushDays) {
  var tier = DISH_BUDGET_TIERS[tierKey] || DISH_BUDGET_TIERS.standard;
  var rush = Math.min(DISH_RUSH_PENALTY_MAX, Math.max(0, rushDays || 0) * DISH_RUSH_PENALTY_PER_DAY);
  var q = DISH_Q_BASE + (leaderAbility || 0) * DISH_Q_LEADER_COEF + (memberAvg || 0) * DISH_Q_MEMBER_COEF
    + _dishClamp(topicBonus || 0, 0, 8) + tier.qualityMod - rush;
  return Math.round(_dishClamp(q, DISH_Q_CLAMP_LO, DISH_Q_CLAMP_HI));
}
/* 项目制衔接（稿 §3②）：proj.js 暴露的是全局 XPROJ2 / mkTasks / PROJ_TEMPLATES。
 * 一期所需的「菜品研发」类型与模板必须改 proj.js 注册——改法写在 DISH-SPLICE.md，
 * 协调员统一动；在那之前走降级路径：管线状态在 dishes 域内推进（rd.localTasks），不阻塞。 */
function dishTryProjCreate(st, dish) {
  try {
    if (typeof PROJ_TEMPLATES !== 'undefined' && PROJ_TEMPLATES && PROJ_TEMPLATES['菜品研发']
      && typeof mkTasks === 'function' && typeof seedProj === 'function'
      && typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.projects) {
      seedProj();
      var list = GAME.state.projects.list;
      if (Array.isArray(list)) {
        var tasks = mkTasks('菜品研发', dishNowDay(), '运营管理中心');
        var leader = _dishTeamEmp(st, '组长');
        var p = {
          id: (typeof projSeq === 'number' ? ++projSeq : list.length + 101), name: '新菜研发：' + dish.name,
          type: '菜品研发', dept: '运营管理中心', pm: leader ? leader.name : '',
          members: st.team.map(function (t) { var e = _dishEmpById(t.empId); return e ? e.name : ''; }).filter(Boolean),
          budget: dish.rd.budget, start: dishNowDay(), due: dishNowDay() + dish.rd.cycleDays,
          status: '进行中', tasks: tasks, expenses: [], changes: [], summary: '',
        };
        list.unshift(p);
        return p.id;
      }
    }
  } catch (e) {}
  return null; // 降级：项目只在 dishes 域内记（rd.localTasks 四步与稿模板同名）
}
var DISH_LOCAL_TASKS = ['配方调试', '成本核算', '食安送审', '试卖准备']; // 稿 §3② 任务模板（降级路径用）
/* ①+② 立项并开始研发：opts {name, cat, mainInv, recipe, priceBand/price, difficulty(1-3), budgetTier, leaderId, topic} */
function dishStartResearch(opts) {
  opts = opts || {};
  var st = dishState(), day = dishNowDay();
  if (!opts.name) return null;
  var leader = opts.leaderId ? _dishEmpById(opts.leaderId) : _dishTeamEmp(st, '组长');
  if (!leader) return null; // 研发组还没组起来（EMP 未就绪）时不立项
  var tier = DISH_BUDGET_TIERS[opts.budgetTier] ? opts.budgetTier : 'standard';
  var diff = _dishClamp(Math.round(opts.difficulty || 2), 1, 3);
  var bonus = dishTopicBonus(opts, day);
  /* 周期：难度与组长能力定（能力越高越短），钳制 6–12 天 */
  var cycle = Math.round(13 - (leader.ability || 60) * 0.06 + (diff - 2) * 1.5) + DISH_BUDGET_TIERS[tier].cycleMod;
  cycle = _dishClamp(cycle, DISH_CYCLE_MIN, DISH_CYCLE_MAX);
  var budget = Math.round((DISH_BUDGET_BASE + (diff - 2) * DISH_BUDGET_PER_DIFF + DISH_BUDGET_PER_DIFF) * DISH_BUDGET_TIERS[tier].budgetMult / 100) * 100;
  budget = _dishClamp(budget, DISH_BUDGET_MIN, DISH_BUDGET_MAX);
  /* 配方：只许引用现有 10 种食材；主料缺省进配方第一位 */
  var invNames = {}; dishInvRows().forEach(function (r) { invNames[r[0]] = true; });
  var recipe = (Array.isArray(opts.recipe) ? opts.recipe : []).filter(function (r) { return r && invNames[r.inv] && r.qty > 0; });
  if (opts.mainInv && invNames[opts.mainInv] && !recipe.some(function (r) { return r.inv === opts.mainInv; })) recipe.unshift({ inv: opts.mainInv, qty: 0.25 });
  if (!recipe.length) return null;
  st.seq++;
  var dish = {
    id: 'dish' + st.seq, name: opts.name, cat: DISH_CATS.indexOf(opts.cat) >= 0 ? opts.cat : '热菜',
    price: Math.max(1, Math.round(opts.price || 32)), recipe: recipe, costRate: 0,
    stage: '研发中', quality: 0, rating: 0, ratingCnt: 0, soldTotal: 0, soldToday: 0,
    onDay: null, hotDay: null, projectId: null, brandId: opts.brandId || 'main', source: opts.source === '跟学' ? '跟学' : '自研',
    imitatedDay: null, limited: false, hist: [], priceChanges: [], _hotStreak: 0, _lowStreak: 0, _decayDays: 0, _earlySum: 0, _earlyCnt: 0,
    rd: {
      step: '研发', startDay: day, cycleDays: cycle, daysLeft: cycle, leaderId: leader.id,
      budgetTier: tier, budget: budget, spent: 0, topicBonus: bonus, topicLabel: opts.topic ? (opts.topic.label || '') : '',
      difficulty: diff, rushDays: 0, reworkCount: 0, qaVerdict: null, qaNote: '', result: '在研',
      localTasks: DISH_LOCAL_TASKS.map(function (n, i) { return { name: n, pr: 0, start: day + Math.floor(cycle * i / 4), end: day + Math.floor(cycle * (i + 1) / 4) }; }),
    },
  };
  dish.costRate = dishCostRate(dish, day);
  dish.projectId = dishTryProjCreate(st, dish);
  st.library.push(dish);
  /* 选题日 str 数据支持占用 1 天（稿 §3①）：只记账，不改 EMP */
  var analyst = _dishTeamEmp(st, '数据支持');
  if (analyst) st.topicsSeen[analyst.id] = day;
  _dishFeed('研发组立项做新菜「' + dish.name + '」，预计 ' + cycle + ' 天出成品，预算 ¥' + budget.toLocaleString() + '。');
  return dish;
}
/* 食安评审（稿 §3②）：qa 借调检验员评审；能力不够时问题菜可能混过去（上架后靠低评分爆雷） */
function dishQaReview(st, dish) {
  var reviewer = _dishTeamEmp(st, '食安评审');
  var rAbility = reviewer ? (reviewer.ability || 60) : 55;
  var riskN = (dish.recipe || []).filter(function (r) { return DISH_QA_HIGH_RISK_INV.indexOf(r.inv) >= 0; }).length;
  var need = DISH_QA_BASE_NEED + riskN * DISH_QA_RISK_NEED;
  var verdict, note;
  if (dish.quality < DISH_Q_UNSTABLE && rAbility >= need - 18) { verdict = '否决'; note = '试做批次检出问题，必须整改后重审'; }
  else if (riskN > 0 && dish.quality < DISH_Q_PASS && rAbility >= need - 10) { verdict = '整改'; note = '易腐食材处理流程要改，改完重审'; }
  else { verdict = '通过'; note = rAbility < need ? '这道菜的检验做得还不够细' : '检验合格'; }
  return { verdict: verdict, note: note, reviewerId: reviewer ? reviewer.id : null, riskN: riskN };
}
/* 研发完成日：品质定格 + 过线判定（稿 §3②） */
function dishFinishResearch(dish) {
  var st = dishState(), day = dishNowDay(), rd = dish.rd;
  if (!rd) return dish;
  /* 幂等闸：已出结论的研发不得重复定格/重复结清（修复前直调 mut.finishResearch
   * 可反复按预算 85% 扣款、反复落账，状态机回头且沉没成本重复入账）。 */
  if (['可试卖', '口味不稳', '已上架', '试卖待裁决', '食安否决待整改', '研发失败'].indexOf(rd.result) >= 0) return dish;
  var leader = _dishEmpById(rd.leaderId) || _dishTeamEmp(st, '组长');
  dish.quality = dishQualityFormula(leader ? leader.ability : 60, _dishMemberAbilityAvg(st), rd.topicBonus, rd.budgetTier, rd.rushDays);
  if (dish.source === '跟学') dish.quality = Math.min(dish.quality, DISH_Q_CLAMP_HI + DISH_FOLLOW_Q_CAP); // §6：跟学品质上限 −8（二期启用跟学后生效）
  /* 研发实际花费在完成日一次结清（试制食材/评审/试卖补贴，走项目费用口径）：预算的 85% */
  var spent = Math.round(rd.budget * 0.85);
  rd.spent += spent;
  var paid = _dishSpend(spent, '菜品研发：' + dish.name);
  _dishLedger(st, { kind: 'research', dishId: dish.id, amount: spent, paid: paid, note: '研发完成结清' });
  var qa = dishQaReview(st, dish);
  rd.qaVerdict = qa.verdict; rd.qaNote = qa.note;
  if (qa.verdict === '否决') {
    rd.result = '食安否决待整改'; rd.step = '食安送审';
    _dishFeed('「' + dish.name + '」没过食品安全评审，要先整改再重审。');
    return dish;
  }
  if (dish.quality >= DISH_Q_PASS) { rd.result = '可试卖'; rd.step = '试卖准备'; _dishFeed('新菜「' + dish.name + '」研发完成，品质 ' + dish.quality + ' 分，可以安排试卖。'); }
  else if (dish.quality >= DISH_Q_UNSTABLE) { rd.result = '口味不稳'; rd.step = '试卖准备'; _dishFeed('「' + dish.name + '」做出来了但口味不稳（品质 ' + dish.quality + ' 分），回炉还是带病试卖，等老板拍板。'); }
  else {
    rd.result = '研发失败'; dish.stage = '已下架';
    _dishFeed('「' + dish.name + '」研发失败（品质 ' + dish.quality + ' 分），花掉的 ¥' + rd.spent.toLocaleString() + ' 沉没了。换个组长可以重新立项再试。');
  }
  return dish;
}
/* 否决后整改重审（稿 §3②：+2 天） */
function dishRectify(id) {
  var dish = dishById(id);
  if (!dish || !dish.rd || dish.rd.qaVerdict !== '否决') return false;
  if (dish.rd.result !== '食安否决待整改') return false; // 已在整改中：重复点不许把 2 天倒计时重拨（v2.2 收紧）
  dish.rd.daysLeft = DISH_QA_RECTIFY_DAYS; dish.rd.step = '食安送审'; dish.rd.result = '整改中';
  return true;
}
/* 回炉再研（稿 §3②：+3 天 / ¥6,000–¥10,000 / 品质 +4–7 / 最多 2 次） */
function dishRework(id) {
  var dish = dishById(id), st = dishState();
  if (!dish || !dish.rd || dish.stage !== '研发中') return false;
  if (dish.rd.reworkCount >= DISH_REWORK_MAX) return false;
  if (dish.rd.result !== '口味不稳' && dish.rd.result !== '食安否决待整改') return false;
  var cost = DISH_REWORK_COST_MIN + (dish.rd.difficulty - 1) * Math.floor((DISH_REWORK_COST_MAX - DISH_REWORK_COST_MIN) / 2);
  if (!_dishSpend(cost, '菜品回炉再研：' + dish.name)) return false;
  dish.rd.spent += cost;
  _dishLedger(st, { kind: 'rework', dishId: dish.id, amount: cost, paid: true, note: '第 ' + (dish.rd.reworkCount + 1) + ' 次回炉' });
  dish.rd.reworkCount++;
  dish.rd.reworkBoost = (dish.rd.reworkBoost || 0) + DISH_REWORK_Q_MIN + (_dishHash(dish.id + ':' + dish.rd.reworkCount) % (DISH_REWORK_Q_MAX - DISH_REWORK_Q_MIN + 1));
  dish.rd.daysLeft = DISH_REWORK_DAYS; dish.rd.result = '回炉中'; dish.rd.step = '研发';
  return true;
}
/* v2.27 试吃反馈后回炉改配方：反馈待拍板时可回炉，+3 天、花
 * 试制钱、品质提一截（同回炉口径），改完回到可试卖、可再试吃
 * 一轮。member.js 的上市拍板调这里，现金与留痕同 dishRework。 */
function dishTastingRework(id) {
  var dish = dishById(id), st = dishState();
  if (!dish) return false;
  var rec = _dishTastingRecord(id);
  if (!rec || rec.phase !== 'feedback') return false;
  if (dish.onDay != null) return false;
  if (!dish.rd) {
    dish.rd = {
      step: '试卖准备', startDay: dishNowDay(), cycleDays: DISH_REWORK_DAYS, daysLeft: 0,
      leaderId: null, budgetTier: 'standard', budget: 0, spent: 0, topicBonus: 0,
      topicLabel: '', difficulty: 2, rushDays: 0, reworkCount: 0,
      qaVerdict: '通过', qaNote: '', result: '可试卖', localTasks: [],
    };
  }
  if (dish.rd.reworkCount >= DISH_REWORK_MAX) return false;
  var cost = DISH_REWORK_COST_MIN + ((dish.rd.difficulty || 2) - 1) * Math.floor((DISH_REWORK_COST_MAX - DISH_REWORK_COST_MIN) / 2);
  if (!_dishSpend(cost, '菜品回炉改配方：' + dish.name)) return false;
  dish.rd.spent += cost;
  _dishLedger(st, { kind: 'rework', dishId: dish.id, amount: cost, paid: true, note: '试吃反馈后回炉改配方' });
  dish.rd.reworkCount++;
  dish.rd.reworkBoost = (dish.rd.reworkBoost || 0) + DISH_REWORK_Q_MIN + (_dishHash(dish.id + ':taste:' + dish.rd.reworkCount) % (DISH_REWORK_Q_MAX - DISH_REWORK_Q_MIN + 1));
  dish.stage = '研发中';
  dish.rd.daysLeft = DISH_REWORK_DAYS; dish.rd.result = '回炉中'; dish.rd.step = '研发';
  _dishFeed('「' + dish.name + '」试吃反馈后回炉改配方，研发组再做 ' + DISH_REWORK_DAYS + ' 天。');
  return true;
}
/* 回炉完成时品质上调（在 dishDayTick 里调用） */
function _dishApplyReworkBoost(dish) {
  if (dish.rd && dish.rd.reworkBoost) {
    dish.quality = _dishClamp((dish.quality || 0) + dish.rd.reworkBoost, DISH_Q_CLAMP_LO, DISH_Q_CLAMP_HI);
    dish.rd.reworkBoost = 0;
  }
}

/* ================= 试卖（稿 §3③） ================= */
function dishStartTrial(id, opts) {
  opts = opts || {};
  var st = dishState(), dish = dishById(id);
  if (!dish || !dish.rd) return null;
  var _tasteRec = _dishTastingRecord(id);
  if (_tasteRec && (_tasteRec.phase === 'tasting' || _tasteRec.phase === 'presale')) return null; // 正在黑金试吃/分层试卖，不叠开店里试卖
  if (dish.stage !== '研发中' || (dish.rd.result !== '可试卖' && !(opts.acceptUnstable && dish.rd.result === '口味不稳'))) return null;
  if (dish.rd.qaVerdict === '否决') return null; // 评审不过不能上架试卖（稿 §3②/§1）
  var storeIds = (Array.isArray(opts.storeIds) ? opts.storeIds : []).slice(0, DISH_TRIAL_STORES_MAX);
  storeIds = storeIds.filter(function (sid) {
    try { return !!(typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.sel.storeById(sid)); } catch (e) { return false; }
  });
  if (!storeIds.length) return null;
  var days = _dishClamp(Math.round(opts.days || 4), DISH_TRIAL_DAYS_MIN, DISH_TRIAL_DAYS_MAX);
  var trialPrice = Math.max(1, Math.round(opts.trialPrice || dish.price));
  dish.stage = '试卖中';
  dish.rd.step = '试卖中';
  st.trials[dish.id] = { storeIds: storeIds, startDay: dishNowDay(), daysPlanned: days, trialPrice: trialPrice, days: [], status: '进行中', verdict: '' };
  _dishFeed('「' + dish.name + '」开始在 ' + storeIds.length + ' 家店试卖，试卖价 ¥' + trialPrice + '，卖 ' + days + ' 天看结果。');
  return st.trials[dish.id];
}
/* 试卖报告（稿 §3③ 判定线）：纯读 trials + 菜品，界面与裁决共用 */
function dishTrialReport(id) {
  var st = dishState(), dish = dishById(id), tr = st.trials[id];
  if (!dish || !tr) return null;
  var n = tr.days.length || 1;
  var soldSum = tr.days.reduce(function (s, d) { return s + d.sold; }, 0);
  var revSum = tr.days.reduce(function (s, d) { return s + d.revenue; }, 0);
  var ratingAvg = 0, rc = tr.days.reduce(function (s, d) { return s + d.ratingCnt; }, 0);
  /* 一次舍入（与报告复算口径逐字一致）：原写法 _dishRound2(x×100)/100 是双重舍入，
   * 归属权重一变就与单次舍入的复算差 1 ulp，报告数字必须可由原始记录逐字复算。 */
  if (rc > 0) ratingAvg = Math.round(tr.days.reduce(function (s, d) { return s + d.ratingSum; }, 0) / rc * 10000) / 10000;
  var avgSold = Math.round(soldSum / n * 1000) / 1000;
  /* 基准：试卖店在售菜日均销量（用最近一天归属后的 menu 菜 soldToday 近似全网口径，见 SPLICE 口径注） */
  var menuDishes = st.menu.map(function (mid) { return dishById(mid); }).filter(Boolean);
  var baseAvg = menuDishes.length ? menuDishes.reduce(function (s, d) { return s + (d.soldToday || 0); }, 0) / menuDishes.length / Math.max(1, (typeof GAME !== 'undefined' && GAME.state.stores.list ? GAME.state.stores.list.length : 1)) * tr.storeIds.length : 0;
  var soldOk = baseAvg > 0 ? (avgSold >= baseAvg * DISH_TRIAL_PASS_SOLD_RATIO) : soldSum > 0;
  var ratingOk = ratingAvg >= DISH_TRIAL_PASS_RATING;
  var verdict = (soldOk && ratingOk) ? '建议上架' : (!soldOk && !ratingOk) ? '建议放弃' : '只达一项，等老板裁决';
  return { dishId: id, days: tr.days.length, avgSold: avgSold, ratingAvg: ratingAvg, revenue: revSum, baseAvg: _dishRound2(baseAvg * 10) / 10, soldOk: soldOk, ratingOk: ratingOk, verdict: verdict, status: tr.status };
}
/* 试卖裁决（稿 §3③）：launch 上架 / extend 降价再试 2 天 / drop 放弃（配方留库） */
function dishTrialDecide(id, action, opts) {
  opts = opts || {};
  var st = dishState(), dish = dishById(id), tr = st.trials[id];
  if (!dish || !tr || tr.status !== '待裁决') return false;
  if (action === 'extend') {
    tr.status = '进行中'; tr.daysPlanned += DISH_TRIAL_EXTEND_DAYS;
    if (opts.trialPrice) tr.trialPrice = Math.max(1, Math.round(opts.trialPrice));
    dish.stage = '试卖中';
    return true;
  }
  if (action === 'drop') {
    tr.status = '已放弃'; dish.stage = '已下架'; dish.rd.result = '试卖未通过';
    _dishFeed('「' + dish.name + '」试卖没通过，配方留在菜品库里，以后改了配方还能重启。');
    return true;
  }
  if (action === 'launch') {
    tr.status = '已上架';
    return !!dishLaunch(id, opts);
  }
  return false;
}
/* 试卖中途叫停（稿 §11 选择题 4 按推荐：默认允许；样本作废） */
function dishStopTrial(id) {
  var st = dishState(), dish = dishById(id), tr = st.trials[id];
  if (!dish || !tr || tr.status !== '进行中') return false;
  tr.status = '已叫停'; tr.days = []; dish.stage = '研发中'; dish.rd.result = '可试卖';
  return true;
}

/* ================= 定价与上下架（稿 §3④ / §3⑤ / §4） ================= */
function dishSetPrice(id, price) {
  var st = dishState(), dish = dishById(id), day = dishNowDay();
  if (!dish || !(price > 0)) return false;
  dish.price = Math.round(price);
  dish.priceChanges.push(day);
  dish.priceChanges = dish.priceChanges.filter(function (d) { return day - d < DISH_PRICE_CHANGE_WINDOW; });
  if (dish.priceChanges.length > DISH_PRICE_CHANGES_FREE && dish.ratingCnt > 0) {
    dish.rating = _dishRound2(Math.max(1, (dish.rating || 0) - DISH_PRICE_CHANGE_PENALTY) * 100) / 100; // §3④：改价太勤伤评分
  }
  dish.costRate = dishCostRate(dish, day);
  return true;
}
function dishCatOnMenuCount(st, cat) {
  return st.menu.filter(function (mid) { var d = dishById(mid); return d && d.cat === cat; }).length;
}
function dishLaunch(id, opts) {
  opts = opts || {};
  var st = dishState(), dish = dishById(id), day = dishNowDay();
  if (!dish) return null;
  if (st.menu.indexOf(id) >= 0) return dish;
  /* 专享菜不在菜单上但一直在卖（只卖金卡黑金）：直接上架等于
   * 放开给所有人点，位子在下面同步收回。 */
  var _isExclusive = _dishMemberOnlyIds(st).indexOf(id) >= 0;
  if (!_isExclusive && dish.stage !== '研发中' && dish.stage !== '试卖中' && dish.stage !== '已下架') return null;
  /* 上架闸（稿 §3②/§3⑤，管线不许跳步）：食安否决未清、研发失败的菜永不得上架；
   * 其余菜必须走完试卖并到裁决（trials 状态 待裁决/已上架）才许上架；
   * 已下架的菜只有此前真正上架过（onDay 有值）才许复卖——研发失败 / 试卖放弃
   * 的菜 onDay 为空，进不来。修复前本函数无此闸：在研半成品（quality 未定格）
   * 与被否决的菜都能直调 launch 跳过研发/食安/试卖直接上架。 */
  if (dish.rd && dish.rd.qaVerdict === '否决') return null;
  if (dish.rd && dish.rd.result === '研发失败') return null;
  var _tr = st.trials[id];
  var _trialPassed = !!(_tr && (_tr.status === '待裁决' || _tr.status === '已上架'));
  var _wasLaunched = dish.stage === '已下架' && dish.onDay != null;
  /* v2.27：viaMember = 已走完黑金试吃/分层试卖这条上市路（member
   * 侧预检把关），不再卡试卖裁决；食安否决/研发失败上面已拦。 */
  if (!_trialPassed && !_wasLaunched && !_isExclusive && !opts.viaMember) return null;
  if (st.menu.length >= DISH_MENU_SLOTS) return null;               // §4：菜位满必须先下架一道
  if (dishCatOnMenuCount(st, dish.cat) >= DISH_CAT_MAX) return null; // §4：同品类 ≤ 4
  if (opts.price) dishSetPrice(id, opts.price);
  _dishClearMemberOnly(st, dish); // 回到菜单让所有人能点，专享位子同步收回
  st.menu.push(id);
  st.menuVer++;                                                      // §8：菜单变更 bump 版本号（进客流缓存键）
  dish.onDay = day;
  dish.stage = dish.source === '跟学' ? '稳定' : '新品';             // §6：跟学无新品期（二期）
  dish._earlySum = 0; dish._earlyCnt = 0; dish._decayDays = 0; dish._lowStreak = 0;
  if (dish.rd) dish.rd.result = '已上架';
  st.log.push({ day: day, text: '新菜「' + dish.name + '」上架开卖，定价 ¥' + dish.price + '。' });
  _dishFeed('新菜「' + dish.name + '」全网门店上架，定价 ¥' + dish.price + '。');
  if (!opts.viaMember) {
    try { if (typeof membNewDishOnDishAction === 'function') membNewDishOnDishAction(id, 'launch'); } catch (e) {}
  }
  return dish;
}
function dishRetire(id) {
  var st = dishState(), dish = dishById(id);
  if (!dish) return false;
  var i = st.menu.indexOf(id);
  var wasExclusive = _dishClearMemberOnly(st, dish); // 专享菜下架，位子同步收回
  if (i >= 0) { st.menu.splice(i, 1); st.menuVer++; }
  else if (wasExclusive) st.menuVer++;
  dish.stage = '已下架'; dish.limited = false;
  st.log.push({ day: dishNowDay(), text: '「' + dish.name + '」已下架。' });
  try { if (typeof membNewDishOnDishAction === 'function') membNewDishOnDishAction(id, 'retire'); } catch (e) {}
  return true;
}
/* ================= 菜品组合工程（v2.32） =================
 * 菜单矩阵与价格带只读真实销量/毛利给建议，不改账；套餐作为一个
 * 选择进每日结账客流分配（一位客人点套餐仍算一位），按套餐价一次
 * 并账，组件菜的销量、食材、评分展开记；四季菜单靠给菜标季节、
 * 存四份菜单、一键轮换，应季菜在销量分配里更好卖、过季菜更慢。 */
function _dishDateOf(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 11, 3 + (day - 214)); // 与 store.js 锚点同口径：第 214 天 = 2026-12-03
}
function dishSeasonOfDay(day) {
  var m = _dishDateOf(day == null ? dishNowDay() : day).getMonth() + 1;
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}
function _dishSeasonLabel(key) {
  var s = DISH_SEASONS.filter(function (x) { return x.key === key; })[0];
  return s ? s.label : '';
}
function _dishSeasonW(dish, day) {
  var tag = dish && dish.seasonTag;
  if (!tag || !DISH_SEASONS.some(function (s) { return s.key === tag; })) return 1;
  var cur = dishSeasonOfDay(day == null ? dishNowDay() : day);
  if (tag === cur) return DISH_SEASON_IN_W;
  var order = DISH_SEASONS.map(function (s) { return s.key; });
  var diff = Math.abs(order.indexOf(tag) - order.indexOf(cur));
  return diff === 2 ? DISH_SEASON_OFF_W : DISH_SEASON_NEAR_W;
}
/* 一道菜的日均销量口径：有近 7 天记录用记录均值，没有用今日卖出
 * （种子菜首日即原销量；专享菜不在菜单上、无逐日记录，用今日）。 */
function _dishAvgSold(dish) {
  var hist = (dish.hist || []).slice(-7);
  if (hist.length >= 3) return hist.reduce(function (s, h) { return s + (h.sold || 0); }, 0) / hist.length;
  return dish.soldToday || 0;
}
function _dishComboState(st) { return (st || dishState()).combo; }
function dishComboById(id) {
  var c = _dishComboState();
  for (var i = 0; i < c.combos.length; i++) if (String(c.combos[i].id) === String(id)) return c.combos[i];
  return null;
}
function _dishComboSumPrice(combo, storeId, st, day) {
  st = st || dishState();
  return (combo.items || []).reduce(function (s, it) {
    var d = dishById(it.dishId);
    if (!d) return s;
    var p = (storeId != null && st.menu.indexOf(d.id) >= 0) ? dishStorePrice(st, storeId, d, day) : d.price;
    return s + p * (it.qty || 1);
  }, 0);
}
function _dishComboUnitCost(combo, day) {
  return _dishRound2((combo.items || []).reduce(function (s, it) {
    var d = dishById(it.dishId);
    return s + (d ? dishUnitCost(d, day) * (it.qty || 1) : 0);
  }, 0) * 100) / 100;
}
/* 套餐里有没有金卡黑金专享菜：有则整份套餐只有金卡黑金能点。 */
function _dishComboLevel(st, combo) {
  var excl = _dishMemberOnlyIds(st);
  return (combo.items || []).some(function (it) { return excl.indexOf(it.dishId) >= 0; }) ? 1 : 0;
}
/* 套餐在这家店今天能不能卖：组件菜都在卖（菜单或专享位）、本店
 * 没下架、没售罄、不是试吃/试卖菜。 */
function _dishComboAvailable(st, combo, storeId, day) {
  if (!combo.active) return false;
  var excl = _dishMemberOnlyIds(st);
  return (combo.items || []).every(function (it) {
    var d = dishById(it.dishId);
    if (!d || st._soldout[d.id]) return false;
    if (_dishRestrictedInfo(d, day)) return false;
    if (st.menu.indexOf(d.id) >= 0) {
      var e = storeId != null ? _dishStoreEntry(st, storeId, d.id, false) : null;
      return !(e && e.off);
    }
    return excl.indexOf(d.id) >= 0;
  });
}
function _dishComboRecipe(combo) {
  var byInv = {};
  (combo.items || []).forEach(function (it) {
    var d = dishById(it.dishId);
    if (!d) return;
    (d.recipe || []).forEach(function (r) { byInv[r.inv] = (byInv[r.inv] || 0) + r.qty * (it.qty || 1); });
  });
  return Object.keys(byInv).map(function (inv) { return { inv: inv, qty: byInv[inv] }; });
}
function dishComboCreate(opts) {
  opts = opts || {};
  var st = dishState(), c = st.combo, day = dishNowDay();
  var name = String(opts.name || '').trim().slice(0, 16);
  var raw = Array.isArray(opts.items) ? opts.items : (Array.isArray(opts.dishIds) ? opts.dishIds.map(function (id) { return { dishId: id, qty: 1 }; }) : []);
  var seen = {}, items = [];
  raw.forEach(function (it) {
    var id = it && (it.dishId || it.id);
    if (!id || seen[id]) return;
    seen[id] = true;
    items.push({ dishId: id, qty: _dishClamp(Math.round(+it.qty || 1), 1, 2) });
  });
  if (!name) return { ok: false, reason: '先给套餐起个名字' };
  if (items.length < DISH_COMBO_ITEMS_MIN || items.length > DISH_COMBO_ITEMS_MAX)
    return { ok: false, reason: '套餐里放 ' + DISH_COMBO_ITEMS_MIN + '–' + DISH_COMBO_ITEMS_MAX + ' 道菜' };
  if (c.combos.length >= DISH_COMBO_MAX) return { ok: false, reason: '套餐已经摆了 ' + DISH_COMBO_MAX + ' 个，先撤下一个' };
  var excl = _dishMemberOnlyIds(st);
  for (var i = 0; i < items.length; i++) {
    var d = dishById(items[i].dishId);
    if (!d) return { ok: false, reason: '有一道菜找不到了' };
    if (st.menu.indexOf(d.id) < 0 && excl.indexOf(d.id) < 0)
      return { ok: false, reason: '「' + d.name + '」现在没在卖，不能放进套餐' };
    if (_dishRestrictedInfo(d, day)) return { ok: false, reason: '「' + d.name + '」还在试吃试卖，先别放进套餐' };
  }
  var combo = { id: '', name: name, items: items, price: 0, active: true,
    createdDay: day, soldTotal: 0, soldToday: 0, revTotal: 0, revToday: 0, costTotal: 0, lastDay: 0 };
  var sum = _dishComboSumPrice(combo, null, st, day);
  var price = Math.round(+opts.price || 0);
  if (!(price > 0)) price = Math.max(1, Math.round(sum * 0.85)); // 没填价按单买八五折摆
  var cost = _dishComboUnitCost(combo, day);
  if (price >= sum) return { ok: false, reason: '套餐价得比单买便宜，单买一共 ¥' + sum };
  if (price < Math.ceil(sum * DISH_COMBO_PRICE_LO)) return { ok: false, reason: '套餐价太低了，单买一共 ¥' + sum + '，至少卖 ¥' + Math.ceil(sum * DISH_COMBO_PRICE_LO) };
  if (price <= cost) return { ok: false, reason: '套餐价 ¥' + price + ' 还不够食材钱 ¥' + cost };
  combo.price = price;
  combo.id = 'combo' + (++c.seq);
  c.combos.push(combo);
  st.menuVer++;
  st.log.push({ day: day, text: '新套餐「' + name + '」摆上菜单，¥' + price + ' 一份（单买 ¥' + sum + '）。' });
  _dishFeed('新套餐「' + name + '」摆上菜单了，¥' + price + ' 一份，单买要 ¥' + sum + '。');
  return { ok: true, combo: combo, sumPrice: sum, unitCost: cost };
}
function dishComboSetPrice(id, price) {
  var st = dishState(), combo = dishComboById(id), day = dishNowDay();
  if (!combo) return { ok: false, reason: '这个套餐找不到了' };
  price = Math.round(+price || 0);
  var sum = _dishComboSumPrice(combo, null, st, day), cost = _dishComboUnitCost(combo, day);
  if (!(price > 0)) return { ok: false, reason: '套餐价得是个正数' };
  if (price >= sum) return { ok: false, reason: '套餐价得比单买便宜，单买一共 ¥' + sum };
  if (price < Math.ceil(sum * DISH_COMBO_PRICE_LO)) return { ok: false, reason: '套餐价太低了，至少卖 ¥' + Math.ceil(sum * DISH_COMBO_PRICE_LO) };
  if (price <= cost) return { ok: false, reason: '套餐价 ¥' + price + ' 还不够食材钱 ¥' + cost };
  combo.price = price;
  st.menuVer++;
  return { ok: true, combo: combo };
}
function dishComboToggle(id) {
  var st = dishState(), combo = dishComboById(id);
  if (!combo) return { ok: false, reason: '这个套餐找不到了' };
  combo.active = !combo.active;
  st.menuVer++;
  return { ok: true, combo: combo };
}
function dishComboRemove(id) {
  var st = dishState(), c = st.combo;
  var i = c.combos.findIndex(function (x) { return String(x.id) === String(id); });
  if (i < 0) return { ok: false, reason: '这个套餐找不到了' };
  var gone = c.combos.splice(i, 1)[0];
  st.menuVer++;
  st.log.push({ day: dishNowDay(), text: '套餐「' + gone.name + '」撤下来了。' });
  return { ok: true, combo: gone };
}
function dishComboView() {
  var st = dishState(), day = dishNowDay();
  return st.combo.combos.map(function (combo) {
    var sum = _dishComboSumPrice(combo, null, st, day), cost = _dishComboUnitCost(combo, day);
    return {
      id: combo.id, name: combo.name, price: combo.price, active: combo.active,
      items: combo.items.map(function (it) {
        var d = dishById(it.dishId);
        return { dishId: it.dishId, name: d ? d.name : '（已下架）', qty: it.qty,
          onSale: !!d && (st.menu.indexOf(d.id) >= 0 || _dishMemberOnlyIds(st).indexOf(d.id) >= 0) };
      }),
      sumPrice: sum, save: sum - combo.price, unitCost: cost,
      unitMargin: _dishRound2((combo.price - cost) * 100) / 100,
      memberOnly: _dishComboLevel(st, combo) === 1,
      available: _dishComboAvailable(st, combo, null, day),
      soldToday: combo.soldToday || 0, revToday: combo.revToday || 0,
      soldTotal: combo.soldTotal || 0, revTotal: combo.revTotal || 0,
    };
  });
}
/* 菜单矩阵：按真实日均销量与每份毛利分四类（在售菜 + 专享菜）。 */
function dishMenuMatrix() {
  var st = dishState(), day = dishNowDay();
  var excl = _dishMemberOnlyIds(st);
  var ids = st.menu.slice();
  excl.forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
  var rows = ids.map(function (id) {
    var d = dishById(id);
    if (!d) return null;
    var cost = dishUnitCost(d, day);
    var avgSold = _dishAvgSold(d);
    return { dishId: d.id, name: d.name, cat: d.cat, price: d.price, memberOnly: excl.indexOf(d.id) >= 0,
      seasonTag: d.seasonTag || '', avgSold: Math.round(avgSold * 10) / 10, soldToday: d.soldToday || 0,
      unitCost: cost, unitMargin: _dishRound2((d.price - cost) * 100) / 100,
      marginRate: d.price > 0 ? _dishRound2((d.price - cost) / d.price * 1000) / 1000 : 0,
      dayMargin: Math.round(avgSold * (d.price - cost)) };
  }).filter(Boolean);
  if (!rows.length) return { rows: [], avgSoldLine: 0, marginLine: 0 };
  var totalSold = rows.reduce(function (s, r) { return s + r.avgSold; }, 0);
  var soldLine = totalSold / rows.length * 0.7; // 卖到平均七成算卖得多
  var marginLine = totalSold > 0
    ? rows.reduce(function (s, r) { return s + r.avgSold * r.unitMargin; }, 0) / totalSold : 0;
  var advice = {
    '明星菜': '卖得多、赚得也多，守住它，别乱改价',
    '金牛菜': '靠走量进账，每份赚得少，看看能不能少放点贵料或小涨一点',
    '问题菜': '每份赚得多，就是点的人少，值得主推一把或降一点价试试',
    '瘦狗菜': '卖得少、赚得也少，考虑下架腾个位子给新菜',
  };
  rows.forEach(function (r) {
    var hot = r.avgSold >= soldLine, rich = r.unitMargin >= marginLine;
    r.kind = hot && rich ? '明星菜' : hot ? '金牛菜' : rich ? '问题菜' : '瘦狗菜';
    r.advice = advice[r.kind];
  });
  rows.sort(function (a, b) { return b.dayMargin - a.dayMargin; });
  return { rows: rows, avgSoldLine: Math.round(soldLine * 10) / 10, marginLine: _dishRound2(marginLine * 100) / 100 };
}
/* 价格带布局：各价位有几道菜、卖出与进账各占多少，空着的价位
 * 给一道最接近的菜做调价建议（点按钮才真改价，走既有改价路）。 */
function dishPriceBands() {
  var st = dishState();
  var excl = _dishMemberOnlyIds(st);
  var ids = st.menu.slice();
  excl.forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
  var dishes = ids.map(function (id) { return dishById(id); }).filter(Boolean);
  var totalSold = dishes.reduce(function (s, d) { return s + _dishAvgSold(d); }, 0);
  var totalRev = dishes.reduce(function (s, d) { return s + _dishAvgSold(d) * d.price; }, 0);
  var bands = DISH_PRICE_BANDS.map(function (b) {
    var inBand = dishes.filter(function (d) { return d.price >= b.lo && d.price <= b.hi; });
    var sold = inBand.reduce(function (s, d) { return s + _dishAvgSold(d); }, 0);
    var rev = inBand.reduce(function (s, d) { return s + _dishAvgSold(d) * d.price; }, 0);
    var out = { key: b.key, label: b.label, mid: b.mid, count: inBand.length,
      names: inBand.map(function (d) { return d.name; }),
      soldShare: totalSold > 0 ? _dishRound2(sold / totalSold * 1000) / 1000 : 0,
      revShare: totalRev > 0 ? _dishRound2(rev / totalRev * 1000) / 1000 : 0,
      empty: inBand.length === 0, suggestion: null };
    if (out.empty && dishes.length) {
      var near = dishes.slice().sort(function (a, z) {
        return Math.abs(a.price - b.mid) - Math.abs(z.price - b.mid);
      })[0];
      out.suggestion = { dishId: near.id, name: near.name, fromPrice: near.price, toPrice: b.mid };
    }
    return out;
  });
  return { bands: bands, dishCount: dishes.length };
}
/* 四季菜单：给菜标季节、存四份菜单、一键轮换到当季。 */
function dishSetSeasonTag(id, tag) {
  var st = dishState(), d = dishById(id);
  if (!d) return { ok: false, reason: '这道菜找不到了' };
  if (tag && !DISH_SEASONS.some(function (s) { return s.key === tag; })) return { ok: false, reason: '季节不对' };
  d.seasonTag = tag || '';
  if (st.menu.indexOf(d.id) >= 0 || _dishMemberOnlyIds(st).indexOf(d.id) >= 0) st.menuVer++;
  return { ok: true, dish: d };
}
function dishSeasonMenuSave(season) {
  var st = dishState();
  if (!DISH_SEASONS.some(function (s) { return s.key === season; })) return { ok: false, reason: '季节不对' };
  st.combo.seasonMenus[season] = st.menu.slice();
  return { ok: true, season: season, count: st.menu.length };
}
function dishSeasonView(day) {
  var st = dishState();
  day = day == null ? dishNowDay() : day;
  var cur = dishSeasonOfDay(day);
  var dt = _dishDateOf(day);
  var starts = { spring: [2, 1], summer: [5, 1], autumn: [8, 1], winter: [11, 1] }; // 月份下标
  var order = DISH_SEASONS.map(function (s) { return s.key; });
  var next = order[(order.indexOf(cur) + 1) % 4];
  var nextDate = new Date(dt.getFullYear(), starts[next][0], starts[next][1]);
  if (nextDate <= dt) nextDate = new Date(dt.getFullYear() + 1, starts[next][0], starts[next][1]);
  var excl = _dishMemberOnlyIds(st);
  return {
    season: cur, seasonLabel: _dishSeasonLabel(cur), nextSeason: next, nextLabel: _dishSeasonLabel(next),
    daysToNext: Math.round((nextDate - new Date(dt.getFullYear(), dt.getMonth(), dt.getDate())) / 86400000),
    pending: st.combo.seasonPending || '', applied: st.combo.seasonApplied || '',
    menus: DISH_SEASONS.map(function (s) {
      return { key: s.key, label: s.label, menuLabel: s.menuLabel,
        count: (st.combo.seasonMenus[s.key] || []).length,
        names: (st.combo.seasonMenus[s.key] || []).map(function (id) { var d = dishById(id); return d ? d.name : ''; }).filter(Boolean) };
    }),
    onMenu: st.menu.map(function (id) { return dishById(id); }).filter(Boolean).map(function (d) {
      return { dishId: d.id, name: d.name, seasonTag: d.seasonTag || '', memberOnly: false };
    }).concat(excl.filter(function (id) { return st.menu.indexOf(id) < 0; }).map(function (id) {
      var d = dishById(id);
      return d ? { dishId: d.id, name: d.name, seasonTag: d.seasonTag || '', memberOnly: true } : null;
    }).filter(Boolean)),
  };
}
function dishSeasonRotate(opts) {
  opts = opts || {};
  var st = dishState(), day = dishNowDay();
  var season = opts.season || dishSeasonOfDay(day);
  if (!DISH_SEASONS.some(function (s) { return s.key === season; })) return { ok: false, reason: '季节不对' };
  var excl = _dishMemberOnlyIds(st);
  function launchable(d) {
    if (!d || excl.indexOf(d.id) >= 0 || _dishRestrictedInfo(d, day)) return false;
    if (st.menu.indexOf(d.id) >= 0) return true;
    return d.stage === '已下架' && d.onDay != null && !(d.rd && (d.rd.qaVerdict === '否决' || d.rd.result === '研发失败'));
  }
  var saved = (st.combo.seasonMenus[season] || []).filter(function (id, i, a) { return a.indexOf(id) === i; });
  var target;
  if (saved.length) {
    target = saved.map(function (id) { return dishById(id); }).filter(launchable);
    if (!target.length) return { ok: false, reason: _dishSeasonLabel(season) + '季菜单里的菜现在都上不了，先看看菜品库' };
  } else {
    /* 没存过当季菜单：把正过季的撤下、把应季的旧菜请回来，其余不动 */
    var offSeason = st.menu.map(function (id) { return dishById(id); }).filter(function (d) {
      return d && d.seasonTag && _dishSeasonW(d, day) === DISH_SEASON_OFF_W && dishSeasonOfDay(day) === season;
    });
    var inSeason = st.library.filter(function (d) {
      return d.seasonTag === season && st.menu.indexOf(d.id) < 0 && launchable(d);
    }).sort(function (a, b) { return (b.quality || 0) - (a.quality || 0); });
    if (!offSeason.length && !inSeason.length)
      return { ok: false, reason: '先给菜标上适合哪个季节，或者把现在的菜单存成' + _dishSeasonLabel(season) + '季菜单' };
    var keep = st.menu.filter(function (id) { return !offSeason.some(function (d) { return d.id === id; }); });
    target = keep.map(function (id) { return dishById(id); }).filter(Boolean).concat(inSeason);
  }
  /* 守菜位与同品类上限，超出的先不请回来 */
  var picked = [], catCount = {};
  target.forEach(function (d) {
    if (picked.length >= DISH_MENU_SLOTS) return;
    if ((catCount[d.cat] || 0) >= DISH_CAT_MAX) return;
    catCount[d.cat] = (catCount[d.cat] || 0) + 1;
    picked.push(d);
  });
  if (!picked.length) return { ok: false, reason: '这一季的菜单现在摆不出来' };
  var pickedIds = picked.map(function (d) { return d.id; });
  var removed = st.menu.filter(function (id) { return pickedIds.indexOf(id) < 0; });
  var added = pickedIds.filter(function (id) { return st.menu.indexOf(id) < 0; });
  removed.forEach(function (id) { dishRetire(id); });
  var addedOk = [];
  added.forEach(function (id) { if (dishLaunch(id)) addedOk.push(id); });
  st.combo.seasonApplied = season;
  if (st.combo.seasonPending === season) st.combo.seasonPending = '';
  st.menuVer++;
  var nameOf = function (id) { var d = dishById(id); return d ? d.name : id; };
  st.log.push({ day: day, text: '菜单换成' + _dishSeasonLabel(season) + '季的了' +
    (addedOk.length ? '，请回「' + addedOk.map(nameOf).join('」「') + '」' : '') +
    (removed.length ? '，撤下「' + removed.map(nameOf).join('」「') + '」' : '') + '。' });
  _dishFeed('菜单换成' + _dishSeasonLabel(season) + '季的了' +
    (addedOk.length ? '，「' + addedOk.map(nameOf).join('」「') + '」回来了' : '') +
    (removed.length ? '，「' + removed.map(nameOf).join('」「') + '」先撤下' : '') + '。');
  return { ok: true, season: season, added: addedOk.map(nameOf), removed: removed.map(nameOf), menu: st.menu.slice() };
}

/* ================= 单菜经营（v2.22，审计修订版#11） =================
 * 同一道菜在每家店单独经营：本店价 / 本店下架 / 本店招牌（每店至多一道）/
 * 滞销 8 折 3 天。渲染与点击处理都在本文件（手机端只加载 dishes.js、
 * 不加载 dish-ui.js，按钮走 inline onclick 调 dishStoreOpClick，两端同路）。
 * 真实链路：本店价与招牌/折扣进该店销量归属权重（dishWeight）→ 销量与
 * 食材消耗随之变；结账价进 _dishBookStoreDay 的配方成本差额并账；
 * 招牌/折扣/下架/整店价位进 dishMenuFactor（该店来客）；招牌/折扣/价差/
 * 改价太勤进 _dishRatingFor（顾客打分）。无记录的店×菜一律按全网价走。 */
function _dishStoreEntry(st, storeId, dishId, create) {
  if (!st.storeOps || typeof st.storeOps !== 'object') { if (!create) return null; st.storeOps = {}; }
  var per = st.storeOps[String(storeId)];
  if (!per) { if (!create) return null; per = st.storeOps[String(storeId)] = {}; }
  var e = per[dishId];
  if (!e) {
    if (!create) return null;
    e = per[dishId] = { price: null, off: false, hero: false, promo: null, priceChanges: [], soldStore: 0, revStore: 0, promoSold: 0, promoGiven: 0, promoRuns: 0 };
  }
  return e;
}
function _dishPromoActive(e, day) {
  return !!(e && e.promo && !e.off && day >= e.promo.startDay && day <= e.promo.untilDay);
}
/* 本店定价（打折前）：有本店价用本店价，否则全网价。只读，不建记录。 */
function dishStoreBasePrice(st, storeId, dish) {
  if (!dish) return 0;
  if (storeId == null || st.menu.indexOf(dish.id) < 0) return dish.price;
  var e = _dishStoreEntry(st, storeId, dish.id, false);
  return (e && e.price > 0) ? e.price : dish.price;
}
/* 本店此刻真正卖的价（折扣期为折后价）。 */
function dishStorePrice(st, storeId, dish, day) {
  var base = dishStoreBasePrice(st, storeId, dish);
  if (storeId == null || !dish || st.menu.indexOf(dish.id) < 0) return base;
  var e = _dishStoreEntry(st, storeId, dish.id, false);
  if (_dishPromoActive(e, day == null ? dishNowDay() : day)) return Math.max(1, Math.round(base * (1 - DISH_STORE_PROMO_RATE)));
  return base;
}
function dishStorePriceOf(storeId, dishId) {
  var st = dishState(), d = dishById(dishId);
  return d ? dishStorePrice(st, storeId, d, dishNowDay()) : null;
}
function _dishFindStore(storeId) {
  var list = [];
  try { list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(storeId)) return list[i];
  return list.length ? null : { id: storeId, name: '本店' }; // 门店表未就绪时不拦（降级）
}
function _dishStoreHeroId(st, storeId) {
  var per = (st.storeOps || {})[String(storeId)] || {};
  var ids = Object.keys(per);
  for (var i = 0; i < ids.length; i++) if (per[ids[i]] && per[ids[i]].hero && !per[ids[i]].off && st.menu.indexOf(ids[i]) >= 0) return ids[i];
  return null;
}
function _dishStoreOnSaleCount(st, storeId) {
  return st.menu.filter(function (mid) { var e = _dishStoreEntry(st, storeId, mid, false); return !(e && e.off); }).length;
}
var DISH_STORE_OPS = ['price-1', 'price+1', 'price-10', 'price+10', 'price-reset', 'off', 'on', 'hero', 'hero-off', 'promo'];
/* 预检：只读不写（不建记录、不动现金），返回确认文案；取消/非法零副作用。 */
function dishStoreOpPreview(storeId, dishId, op) {
  var st = dishState(), day = dishNowDay();
  function no(reason) { return { ok: false, reason: reason, storeId: storeId, dishId: dishId, op: op }; }
  if (DISH_STORE_OPS.indexOf(op) < 0) return no('这个做法店里没有。');
  var store = _dishFindStore(storeId);
  if (!store) return no('找不到这家店。');
  var dish = dishById(dishId);
  if (!dish || st.menu.indexOf(dishId) < 0) return no('这道菜不在菜单上，没法在本店单独经营。');
  var e = _dishStoreEntry(st, storeId, dishId, false);
  var base = dishStoreBasePrice(st, storeId, dish);
  var eff = dishStorePrice(st, storeId, dish, day);
  var promoOn = _dishPromoActive(e, day);
  var sName = store.name || '本店';
  var head = '「' + sName + '」的「' + dish.name + '」';
  var scope = '只改这一家店，其他店照常卖 ¥' + dish.price + '。';
  var out = { ok: true, storeId: store.id, dishId: dishId, op: op, storeName: sName, dishName: dish.name, day: day, price: eff, basePrice: base, globalPrice: dish.price };
  if (op.indexOf('price') === 0) {
    var lo = Math.max(DISH_STORE_PRICE_MIN, Math.ceil(dish.price * DISH_STORE_PRICE_LO));
    var hi = Math.min(DISH_STORE_PRICE_MAX, Math.floor(dish.price * DISH_STORE_PRICE_HI));
    var next;
    if (op === 'price-reset') next = dish.price;
    else if (op === 'price-1') next = base - 1;
    else if (op === 'price+1') next = base + 1;
    else if (op === 'price-10') next = Math.min(base - 1, Math.round(base * 0.9));
    else next = Math.max(base + 1, Math.round(base * 1.1));
    next = _dishClamp(next, lo, hi);
    if (next === base) return no(op === 'price-reset' ? '本店已经按全网价 ¥' + dish.price + ' 在卖了。' : '本店价已经到头了（¥' + lo + '–¥' + hi + ' 之间），再' + (op.indexOf('-') > 0 ? '降' : '涨') + '不动。');
    out.newBasePrice = next;
    out.newPrice = promoOn ? Math.max(1, Math.round(next * (1 - DISH_STORE_PROMO_RATE))) : next;
    var recent = e ? e.priceChanges.filter(function (d) { return day - d < DISH_PRICE_CHANGE_WINDOW; }).length : 0;
    out.confirmText = head + '本店价从 ¥' + base + ' 改到 ¥' + next + '。' + scope +
      (promoOn ? '折扣还没到期，客人实际付 ¥' + out.newPrice + '。' : '') +
      (next > base ? '卖贵了，点它的人会少些，每份多收 ¥' + (next - base) + '。' : '卖便宜了，点它的人会多些，每份少收 ¥' + (base - next) + '，食材也用得快些。') +
      (recent >= DISH_PRICE_CHANGES_FREE ? '这周已经改过 ' + recent + ' 次价了，再改顾客容易不满意。' : '') + '现在就改吗？';
    return out;
  }
  if (op === 'off') {
    if (e && e.off) return no('这道菜在本店已经下架了。');
    if (_dishStoreOnSaleCount(st, storeId) <= 1) return no('本店菜单上只剩这一道在卖了，下架了客人没菜可点。');
    out.confirmText = head + '在本店下架。下架后这家店不再卖它、销量榜上也不再出现，食材不再往它身上用；其他店照常卖。' +
      (e && e.hero ? '它现在是本店招牌，下架后招牌也一并撤下。' : '') +
      (promoOn ? '正在打的折扣也一并停掉。' : '') + '以后想卖还能重新上架。现在就下架吗？';
    return out;
  }
  if (op === 'on') {
    if (!e || !e.off) return no('这道菜在本店正卖着呢。');
    out.confirmText = head + '重新上架，本店按 ¥' + base + ' 开卖，销量榜上会重新出现它。' + scope + '现在就上架吗？';
    return out;
  }
  if (op === 'hero') {
    if (e && e.off) return no('这道菜在本店下架着，先重新上架才能当招牌。');
    if (e && e.hero) return no('它已经是本店招牌了。');
    var curId = _dishStoreHeroId(st, storeId), cur = curId ? dishById(curId) : null;
    out.replaceHeroId = curId;
    out.confirmText = '把' + head + '设为本店招牌，摆在菜单最前面、门口也挂它的牌子。一家店只推一道招牌' +
      (cur ? '，现在的招牌「' + cur.name + '」会被换下来' : '') +
      '。招牌菜点的人明显更多，来这家店的人也会多些，顾客打分也更高。其他店不受影响。现在就定吗？';
    return out;
  }
  if (op === 'hero-off') {
    if (!e || !e.hero) return no('它现在不是本店招牌。');
    out.confirmText = '把' + head + '的招牌撤下来，菜单最前面和门口的牌子都换掉。撤下后点它的人会回到平常水平，来店的人也少些。现在就撤吗？';
    return out;
  }
  /* promo：滞销 8 折清库存 */
  if (e && e.off) return no('这道菜在本店下架着，先重新上架才能打折。');
  if (promoOn) return no('这道菜正在打 8 折，到第 ' + e.promo.untilDay + ' 天结束。');
  if (e && e.promo && day <= e.promo.untilDay + DISH_STORE_PROMO_COOLDOWN) {
    return no('上次折扣刚结束，隔 ' + DISH_STORE_PROMO_COOLDOWN + ' 天才能再打，还要等 ' + (e.promo.untilDay + DISH_STORE_PROMO_COOLDOWN + 1 - day) + ' 天。');
  }
  var cut = Math.max(1, Math.round(base * (1 - DISH_STORE_PROMO_RATE)));
  var cost = dishUnitCost(dish, day);
  out.newPrice = cut; out.promoUntilDay = day + DISH_STORE_PROMO_DAYS - 1;
  out.confirmText = head + '打 8 折清一清：¥' + base + ' 降到 ¥' + cut + '，连打 ' + DISH_STORE_PROMO_DAYS + ' 天（到第 ' + out.promoUntilDay + ' 天），到期自动恢复 ¥' + base + '。' + scope +
    '不用先交钱，每卖一份少收 ¥' + (base - cut) + '（每份食材钱约 ¥' + cost + '），换来点它的人变多、库存走得快。折扣结束后隔 ' + DISH_STORE_PROMO_COOLDOWN + ' 天才能再打。现在就开始吗？';
  return out;
}
/* 执行：先过预检再落账；非法/重复点直接拒绝，不产生副作用。 */
function dishStoreOpDo(storeId, dishId, op) {
  var pre = dishStoreOpPreview(storeId, dishId, op);
  if (!pre.ok) return pre;
  var st = dishState(), day = dishNowDay(), dish = dishById(dishId);
  var e = _dishStoreEntry(st, pre.storeId, dishId, true);
  var text = '';
  if (op.indexOf('price') === 0) {
    e.price = pre.newBasePrice === dish.price ? null : pre.newBasePrice;
    e.priceChanges.push(day);
    e.priceChanges = e.priceChanges.filter(function (d) { return day - d < DISH_PRICE_CHANGE_WINDOW; });
    text = '「' + pre.storeName + '」的「' + dish.name + '」本店价改成 ¥' + pre.newBasePrice + ' 了。';
  } else if (op === 'off') {
    e.off = true; e.hero = false;
    if (e.promo && e.promo.untilDay >= day) e.promo.untilDay = day - 1; // 折扣停掉，冷却照算
    text = '「' + dish.name + '」在「' + pre.storeName + '」下架了，其他店照常卖。';
  } else if (op === 'on') {
    e.off = false;
    text = '「' + dish.name + '」在「' + pre.storeName + '」重新上架，按 ¥' + pre.basePrice + ' 开卖。';
  } else if (op === 'hero') {
    var per = st.storeOps[String(pre.storeId)] || {};
    Object.keys(per).forEach(function (id) { if (per[id]) per[id].hero = false; });
    e.hero = true;
    text = '「' + dish.name + '」成了「' + pre.storeName + '」的招牌，摆到菜单最前面了。';
  } else if (op === 'hero-off') {
    e.hero = false;
    text = '「' + dish.name + '」的招牌在「' + pre.storeName + '」撤下来了。';
  } else if (op === 'promo') {
    e.promo = { rate: DISH_STORE_PROMO_RATE, startDay: day, untilDay: day + DISH_STORE_PROMO_DAYS - 1 };
    e.promoRuns++;
    text = '「' + pre.storeName + '」的「' + dish.name + '」开始打 8 折，¥' + pre.newPrice + ' 连卖 ' + DISH_STORE_PROMO_DAYS + ' 天。';
  }
  st.menuVer++; // 菜单状态变了，来客那边的旧账作废重算
  st.log.push({ day: day, text: text });
  if (st.log.length > 200) st.log.splice(0, st.log.length - 200);
  _dishFeed(text);
  try { if (typeof GAME !== 'undefined' && GAME) { if (GAME._bump) GAME._bump(); if (GAME.emit) GAME.emit('dishes', { type: 'storeOp', storeId: pre.storeId, dishId: dishId, op: op }); } } catch (err) {}
  return { ok: true, storeId: pre.storeId, dishId: dishId, op: op, text: text, price: dishStorePrice(st, pre.storeId, dish, day), basePrice: dishStoreBasePrice(st, pre.storeId, dish) };
}
/* 点击处理（桌面/手机同路，按钮 inline onclick 调这里）：预检→确认→执行→就地刷新本卡。
 * 取消确认零副作用；刷新优先换掉本卡容器（手机端提取的门店详情段同样适用）。 */
function dishStoreOpClick(el) {
  function attr(n) { try { return el && el.getAttribute ? el.getAttribute(n) : (el && el.dataset ? el.dataset[n.replace(/^data-/, '').replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); })] : null); } catch (e) { return null; } }
  var rawStore = attr('data-dish-store'), dishId = attr('data-dish-id'), op = attr('data-dish-op');
  var storeId = rawStore != null && String(rawStore).trim() !== '' && isFinite(+rawStore) ? +rawStore : rawStore;
  function say(msg) {
    try { if (typeof toastMsg === 'function') { toastMsg(msg); return; } } catch (e) {}
    try { if (typeof window !== 'undefined' && window && typeof window.alert === 'function') window.alert(msg); } catch (e) {}
  }
  var pre = dishStoreOpPreview(storeId, dishId, op);
  if (!pre.ok) { say(pre.reason); return pre; }
  var sure = true;
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') sure = !!window.confirm(pre.confirmText);
    else if (typeof confirm === 'function') sure = !!confirm(pre.confirmText);
  } catch (e) { sure = true; }
  if (!sure) return { ok: false, cancelled: true, reason: '先不动它' };
  var r = dishStoreOpDo(storeId, dishId, op);
  say(r.ok ? r.text : (r.reason || '没办成'));
  if (r.ok) {
    var store = _dishFindStore(storeId), done = false;
    try {
      var box = el && typeof el.closest === 'function' ? el.closest('[data-dish-store-menu]') : null;
      if (box && store) { box.outerHTML = dishStoreMenuHTML(store); done = true; }
    } catch (e) {}
    if (!done) { try { if (typeof renderSection === 'function' && store) renderSection('stores', '单店详情', store); } catch (e) {} }
  }
  return r;
}

/* 跟学对手（稿 §6，二期 v2.2 落地）：rivalHits 里对手已验证的爆款可跟学——
 * 预算 70% / 周期 60% / 品质上限 −8（定格时 dishFinishResearch 已按 source 跟学扣帽）、
 * 上架即「稳定」无新品期（dishLaunch 已按 source 分流）。情报滞后 2 天：
 * 对手刚上的菜头 2 天看不见、学不了。一道对手菜只学一次。配方按同品类
 * 种子菜的配方照抄（只引用现有食材）。 */
function _dishFollowRecipe(cat) {
  var names = Object.keys(DISH_SEED_RECIPES);
  for (var i = 0; i < names.length; i++) if (DISH_SEED_RECIPES[names[i]].cat === cat) return JSON.parse(JSON.stringify(DISH_SEED_RECIPES[names[i]].recipe));
  return [{ inv: '大米（东北）', qty: 0.3 }];
}
function _dishFollowSeedPrice(cat) {
  var st = dishState();
  for (var i = 0; i < st.library.length; i++) if (st.library[i].cat === cat) return st.library[i].price;
  return 32;
}
function dishFollowRival(hitId) {
  var st = dishState(), day = dishNowDay();
  var hit = null;
  for (var i = 0; i < st.rivalHits.length; i++) { var h = st.rivalHits[i]; if (h && (h.id === hitId || h.dishName === hitId)) { hit = h; break; } }
  if (!hit) return null;
  if (hit.copiedByUs) return null; // 一道对手菜只学一次
  if (typeof hit.sinceDay === 'number' && day - hit.sinceDay < DISH_FOLLOW_INTEL_LAG_DAYS) return null; // 情报滞后 2 天
  var recipe = _dishFollowRecipe(hit.cat);
  var dish = dishStartResearch({
    name: hit.dishName, cat: DISH_CATS.indexOf(hit.cat) >= 0 ? hit.cat : '热菜',
    mainInv: recipe.length ? recipe[0].inv : null, recipe: recipe,
    price: _dishFollowSeedPrice(hit.cat), difficulty: 2, budgetTier: 'standard', source: '跟学',
  });
  if (!dish) return null;
  /* 折扣落数（稿 §6 写死）：预算 ×70%、周期 ×60%（周期下限 6 天保底） */
  dish.rd.budget = Math.round(dish.rd.budget * DISH_FOLLOW_BUDGET_MULT / 100) * 100;
  dish.rd.cycleDays = _dishClamp(Math.round(dish.rd.cycleDays * DISH_FOLLOW_CYCLE_MULT), DISH_CYCLE_MIN, DISH_CYCLE_MAX);
  dish.rd.daysLeft = dish.rd.cycleDays;
  dish.rd.followHitId = hit.id || hit.dishName;
  dish.rd.topicBonus = 0; // 跟学没有选题加成（方向与配方都是现成的）
  hit.copiedByUs = true;
  /* 真项目已按折扣前预算建好：把项目预算同步改成折扣后（拼接 A 后才有 projectId） */
  if (dish.projectId) {
    try {
      var list = GAME.state.projects.list || [];
      for (var j = 0; j < list.length; j++) if (list[j].id === dish.projectId) { list[j].budget = dish.rd.budget; break; }
    } catch (e) {}
  }
  _dishFeed('研发组决定学着「' + (hit.rivalName || '对手') + '」的「' + hit.dishName + '」做一道同款，省了选题的功夫，预算与时间都比自研少。');
  return dish;
}

/* ================= 销量归属与权重（稿 §8.2） ================= */
/* 价格弹性因子：价高于同品类均价越多权重越低（稿 §3④）。
 * 带 storeId 时按本店价算（v2.22：本店调价/折扣只影响这家店的销量分法，
 * 本店下架的菜不进比价池）；不带 storeId 保持全网口径不变。 */
function dishPriceFactor(st, dish, storeId, day) {
  function priceOf(d) { return storeId == null ? d.price : dishStorePrice(st, storeId, d, day); }
  function onSale(d) { if (storeId == null) return true; var e = _dishStoreEntry(st, storeId, d.id, false); return !(e && e.off); }
  var peers = st.menu.map(function (mid) { return dishById(mid); }).filter(function (d) { return d && d.cat === dish.cat && d.id !== dish.id && onSale(d); });
  var pool = peers.length ? peers : st.menu.map(function (mid) { return dishById(mid); }).filter(function (d) { return d && d.id !== dish.id && onSale(d); });
  if (!pool.length) return 1;
  var avg = pool.reduce(function (s, d) { return s + priceOf(d); }, 0) / pool.length;
  var _restr = _dishRestrictedInfo(dish, day);
  var mine = _restr ? _restr.price : priceOf(dish); // 试吃按试吃价比价
  if (!(avg > 0) || !(mine > 0)) return 1;
  return _dishClamp(Math.pow(mine / avg, DISH_PRICE_ELASTICITY), DISH_PRICE_EF_LO, DISH_PRICE_EF_HI);
}
function dishStageFactor(st, dish) {
  if (dish.stage === '新品') return DISH_NEW_BOOST;
  if (dish.stage === '爆款') return DISH_HOT_BOOST;
  if (dish.stage === '衰退') return Math.max(1 - DISH_DECAY_FLOOR, 1 - DISH_DECAY_PER_DAY * (dish._decayDays || 0));
  return 1;
}
function dishWeight(st, dish, isTrial, storeId, day) {
  if (st._soldout[dish.id]) return 0;
  var q = dish.quality > 0 ? dish.quality : 70;
  var w = (q / 70) * dishPriceFactor(st, dish, storeId, day) * dishStageFactor(st, dish) * _dishSeasonW(dish, day); // v2.32：应季更好卖、过季更慢（没标季节的菜不变）
  if (isTrial) w *= 0.9; // 试卖菜刚上店，认知度略低
  w *= _dishBoostMult(dish, day); // v2.27：试吃反馈落的上市首周旺慢
  /* v2.22 单菜经营：本店下架权重归零；招牌/折扣在本店多招揽（只作用于这家店） */
  if (storeId != null && !isTrial && st.menu.indexOf(dish.id) >= 0 && !_dishRestrictedInfo(dish, day)) {
    var e = _dishStoreEntry(st, storeId, dish.id, false);
    if (e && e.off) return 0;
    if (e && e.hero) w *= DISH_STORE_HERO_W;
    if (_dishPromoActive(e, day == null ? dishNowDay() : day)) w *= DISH_STORE_PROMO_W;
  }
  return Math.max(0.05, w);
}
/* 最大余数法分配：整数份数之和精确等于 total（未被限量封顶时，稿 §8.2） */
function _dishLargestRemainder(items, total) {
  var sumW = items.reduce(function (s, x) { return s + x.w; }, 0);
  if (!(sumW > 0) || !(total > 0)) { items.forEach(function (x) { x.sold = 0; }); return items; }
  var assigned = 0;
  items.forEach(function (x) { var raw = total * x.w / sumW; x.sold = Math.floor(raw); x._frac = raw - x.sold; assigned += x.sold; });
  var left = total - assigned;
  var order = items.slice().sort(function (a, b) { return b._frac - a._frac; });
  for (var i = 0; left > 0 && order.length; i = (i + 1) % order.length) { order[i].sold++; left--; }
  items.forEach(function (x) { delete x._frac; });
  return items;
}
/* 某店某日的真实结账数：优先 SIM 逐客 todayPaid，其次结算后 todayCust，最后按营收/客单价估（稿 §8.2 同口径） */
function dishStorePaidToday(store) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var f = SIM.flowState(store);
      if (f && f.todayPaid > 0) return Math.round(f.todayPaid);
    }
  } catch (e) {}
  if (typeof store.todayCust === 'number' && store.todayCust > 0) return Math.round(store.todayCust);
  if (typeof store.todayRev === 'number' && store.todayRev > 0) return Math.round(store.todayRev / 33); // 33 = SIM.AVG_TICKET
  return 0;
}
/* 评分映射（稿 §3③）：quality 80 ≈ 4.3–4.6，叠加门店健康；确定性抖动（按天+菜+店哈希，不掷随机流） */
function _dishRatingFor(dish, store, day) {
  var base = 3.55 + (dish.quality || 70) / 100 * 1.05;
  var healthAdj = (((store && store.health) || 80) - 80) * 0.005;
  var jitter = ((_dishHash(dish.id + ':' + day + ':' + (store ? store.id : '')) % 21) - 10) / 100;
  /* v2.22 单菜经营进打分：招牌/折扣讨喜，本店价高于全网价招怨、低于讨喜，
   * 本店改价太勤（7 天超 2 次）顾客不满意——只影响这家店的样本。 */
  var opsAdj = 0;
  try {
    var st = dishState();
    if (store && st.menu.indexOf(dish.id) >= 0) {
      var e = _dishStoreEntry(st, store.id, dish.id, false);
      if (e && !e.off) {
        if (e.hero) opsAdj += DISH_STORE_HERO_RATING;
        if (_dishPromoActive(e, day)) opsAdj += 0.05;
        var eff = dishStorePrice(st, store.id, dish, day);
        if (dish.price > 0 && eff !== dish.price) opsAdj += _dishClamp((1 - eff / dish.price) * 0.5, -0.15, 0.08);
        var recent = e.priceChanges.filter(function (d) { return day - d < DISH_PRICE_CHANGE_WINDOW; }).length;
        if (recent > DISH_PRICE_CHANGES_FREE) opsAdj -= Math.min(0.15, (recent - DISH_PRICE_CHANGES_FREE) * 0.05);
      }
    }
  } catch (err) {}
  return _dishClamp(_dishRound2((base + healthAdj + jitter + opsAdj) * 100) / 100, 1, 5);
}
/* 一家店一天的归属：返回 {dishId: sold}；限量封顶后多余份数在未封顶菜之间再分配。
 * v2.26 专享菜：先从结账人数里切出金卡黑金那份（eligiblePaid，
 * 口径见 member 参数区），专享菜只跟菜单菜抢这份人，其余客人
 * 一份都分不到专享菜——低等级与非会员点不到是结构保证。没有
 * 专享菜（或金卡黑金为零）时走原归属路径，数字与旧版逐份一致。
 * v2.27 试吃/分层：试吃菜只跟菜单菜抢黑金那份人（level 2），
 * 分层试卖菜与专享菜同池只抢金卡黑金那份（level 1）；三份人
 * （普通/金卡/黑金）分开分、封顶余量也不许串池。没有试吃菜时
 * 仍走两份人的原路径，专享菜数字与 v2.26 逐份一致。 */
function dishAttributeStoreDay(st, store, paid, day) {
  var items = [];
  var restricted = {}; // dishId -> info（试吃/分层试卖，窗口内）
  _dishRestrictedDishes(st, day).forEach(function (d) { restricted[d.id] = _dishRestrictedInfo(d, day); });
  st.menu.forEach(function (mid) {
    var d = dishById(mid); if (!d) return;
    if (restricted[mid]) return; // 分层试卖菜占菜位但只卖金卡黑金，下面单独进池
    var e = _dishStoreEntry(st, store.id, mid, false);
    if (e && e.off) return; // v2.22：本店下架的菜在这家店不卖、不进销量榜
    items.push({ dish: d, w: dishWeight(st, d, false, store.id, day), trial: false, excl: false, level: 0, sold: 0, eligSold: 0, soldRest: 0, soldGold: 0, soldBlack: 0 });
  });
  Object.keys(st.trials).forEach(function (did) {
    var tr = st.trials[did];
    if (tr.status === '进行中' && tr.storeIds.indexOf(store.id) >= 0) {
      var d = dishById(did);
      if (d && !restricted[did]) items.push({ dish: d, w: dishWeight(st, d, true), trial: true, excl: false, level: 0, sold: 0, eligSold: 0, soldRest: 0, soldGold: 0, soldBlack: 0 });
    }
  });
  var exclDishes = _dishMemberOnlyDishes(st).filter(function (d) {
    return !restricted[d.id] && !items.some(function (x) { return x.dish.id === d.id; }); // 已在菜单/试卖的不重复进池
  });
  var restrDishes = Object.keys(restricted).map(function (id) { return dishById(id); }).filter(Boolean)
    .filter(function (d) { return exclDishes.indexOf(d) < 0; });
  if (!(paid > 0)) return {};
  if (!items.length && !exclDishes.length && !restrDishes.length) return {};
  var attraction = _dishMemberParam('exclusiveDishAttraction', DISH_MEMBER_ONLY_W);
  var exclItems = exclDishes.map(function (d) {
    return { dish: d, w: dishWeight(st, d, false, store.id, day) * attraction, trial: false, excl: true, level: 1, sold: 0, eligSold: 0, soldRest: 0, soldGold: 0, soldBlack: 0 };
  });
  var restrItems = restrDishes.map(function (d) {
    var info = restricted[d.id];
    return { dish: d, w: dishWeight(st, d, false, store.id, day) * info.attraction, trial: false, excl: false, level: info.level, kind: info.kind, sold: 0, eligSold: 0, soldRest: 0, soldGold: 0, soldBlack: 0 };
  });
  /* v2.32 套餐：作为一个选择跟单菜抢同一份结账客流（点套餐仍算
   * 一位客人，总人数守恒）；含专享菜的套餐只进金卡黑金那份人。
   * 伪菜品带合并配方，限量封顶与单菜同路。 */
  var comboItems = (st.combo ? st.combo.combos : []).filter(function (combo) {
    return _dishComboAvailable(st, combo, store.id, day);
  }).map(function (combo) {
    var sum = _dishComboSumPrice(combo, store.id, st, day);
    var discount = sum > 0 ? Math.max(0, 1 - combo.price / sum) : 0;
    var wSum = combo.items.reduce(function (s, it) {
      var d = dishById(it.dishId);
      return s + (d ? dishWeight(st, d, false, store.id, day) : 0);
    }, 0);
    var w = (combo.items.length ? wSum / combo.items.length : 0) * _dishClamp(1 + discount * 1.2, 0.8, 1.35);
    return { dish: { id: combo.id, name: combo.name, price: combo.price, recipe: _dishComboRecipe(combo) },
      combo: combo, w: Math.max(0.05, w), trial: false, excl: false,
      level: _dishComboLevel(st, combo), sold: 0, eligSold: 0, soldRest: 0, soldGold: 0, soldBlack: 0 };
  });
  comboItems.forEach(function (x) { if (x.level === 0) items.push(x); });
  var limitedItems = exclItems.concat(restrItems).concat(comboItems.filter(function (x) { return x.level > 0; }));
  function allocInto(pool, total, poolName) {
    if (!(total > 0) || !pool.length) return;
    var tmp = pool.map(function (x) { return { dish: x.dish, w: x.w, ref: x }; });
    _dishLargestRemainder(tmp, total);
    tmp.forEach(function (y) {
      y.ref.sold += y.sold;
      if (poolName === 'black') { y.ref.soldBlack += y.sold; y.ref.eligSold += y.sold; }
      else if (poolName === 'gold') { y.ref.soldGold += y.sold; y.ref.eligSold += y.sold; }
      else y.ref.soldRest += y.sold;
    });
  }
  var hasTasting = restrItems.some(function (x) { return x.level === 2; });
  if (!limitedItems.length) {
    if (items.length) _dishLargestRemainder(items, paid);
    items.forEach(function (x) { x.soldRest = x.sold; });
    var out0 = {};
    items.forEach(function (x) { out0[x.dish.id] = x.sold; });
    return _dishCapAlloc(st, items, out0);
  }
  if (!hasTasting) {
    /* 两份人（v2.26 原路径）：普通客人只分菜单菜，金卡黑金在
     * 菜单菜与专享/分层试卖菜之间选。 */
    var share = _dishMemberEligibleShare();
    var eligiblePaid = Math.max(0, Math.min(paid, Math.round(paid * share)));
    if (eligiblePaid <= 0) {
      if (items.length) _dishLargestRemainder(items, paid);
      items.forEach(function (x) { x.soldRest = x.sold; });
      var out1 = {};
      items.forEach(function (x) { out1[x.dish.id] = x.sold; });
      limitedItems.forEach(function (x) { out1[x.dish.id] = 0; });
      return _dishCapAlloc(st, items.concat(limitedItems), out1);
    }
    allocInto(items, paid - eligiblePaid, 'rest');
    allocInto(items.concat(limitedItems), eligiblePaid, 'gold');
    var all1 = items.concat(limitedItems);
    var out2 = {};
    all1.forEach(function (x) { out2[x.dish.id] = x.sold; });
    return _dishCapAlloc(st, all1, out2);
  }
  /* 三份人：普通客人只分菜单菜，金卡在菜单菜与专享/分层菜之间
   * 选，黑金还能点试吃菜。金卡那份 = 金卡黑金占比 − 黑金占比。 */
  var blackShare = _dishBlackEligibleShare();
  var goldShare = Math.max(0, _dishMemberEligibleShare() - blackShare);
  var blackPaid = Math.max(0, Math.min(paid, Math.round(paid * blackShare)));
  var goldPaid = Math.max(0, Math.min(paid - blackPaid, Math.round(paid * goldShare)));
  var restPaid = paid - blackPaid - goldPaid;
  var goldPool = items.concat(limitedItems.filter(function (x) { return x.level <= 1; }));
  allocInto(items, restPaid, 'rest');
  allocInto(goldPool, goldPaid, 'gold');
  allocInto(items.concat(limitedItems), blackPaid, 'black');
  var all2 = items.concat(limitedItems);
  var out3 = {};
  all2.forEach(function (x) { out3[x.dish.id] = x.sold; });
  return _dishCapAlloc(st, all2, out3);
}
/* 限量封顶（稿 §5）：可供份数不够分时封顶，余量转给其他菜；
 * 全封顶则余量即流失。余量按来的人分池：普通客的余量只能转
 * 菜单菜，金卡的余量转菜单菜与专享/分层菜，黑金的余量哪道都
 * 能转——封顶再分配也不许串池（试吃菜一份都接不到金卡的余量）。 */
function _dishCapAlloc(st, items, out) {
  var capped = true, guard = 0;
  while (capped && guard++ < 4) {
    capped = false;
    var overflow = { rest: 0, gold: 0, black: 0 };
    items.forEach(function (x) {
      if (x.trial) return;
      var cap = dishServingsLeft(st, x.dish);
      if (x.sold > cap) {
        var trim = x.sold - cap;
        var pools = [
          { k: 'soldRest', name: 'rest', n: x.soldRest || 0 },
          { k: 'soldGold', name: 'gold', n: x.soldGold || 0 },
          { k: 'soldBlack', name: 'black', n: x.soldBlack || 0 },
        ];
        var leftTrim = trim;
        pools.forEach(function (pl, i) {
          var t = i === pools.length - 1 ? leftTrim
            : Math.max(0, Math.min(pl.n, Math.round(trim * pl.n / x.sold)));
          t = Math.max(0, Math.min(t, leftTrim, pl.n));
          pl.trimmed = t;
          leftTrim -= t;
        });
        pools.forEach(function (pl) { // 取整余数再从还有余量的池里扣，恒不扣成负数
          if (leftTrim <= 0) return;
          var t = Math.min(leftTrim, pl.n - pl.trimmed);
          pl.trimmed += t; leftTrim -= t;
        });
        pools.forEach(function (pl) {
          x[pl.k] = pl.n - pl.trimmed;
          overflow[pl.name] += pl.trimmed;
        });
        x.sold = cap;
        x.eligSold = (x.soldGold || 0) + (x.soldBlack || 0);
        x._capped = true; capped = true;
      }
    });
    [['rest', 0], ['gold', 1], ['black', 2]].forEach(function (cfg) {
      var amount = overflow[cfg[0]];
      if (!(amount > 0)) return;
      var open = items.filter(function (x) { return !x._capped && (x.level || 0) <= cfg[1]; });
      if (!open.length) return;
      _dishLargestRemainder(open.map(function (x) { return { dish: x.dish, w: x.w, ref: x }; }), amount)
        .forEach(function (y) {
          y.ref.sold += y.sold;
          if (cfg[0] === 'black') { y.ref.soldBlack = (y.ref.soldBlack || 0) + y.sold; y.ref.eligSold += y.sold; }
          else if (cfg[0] === 'gold') { y.ref.soldGold = (y.ref.soldGold || 0) + y.sold; y.ref.eligSold += y.sold; }
          else y.ref.soldRest = (y.ref.soldRest || 0) + y.sold;
        });
    });
  }
  items.forEach(function (x) { out[x.dish.id] = x.sold; delete x._capped; });
  return out;
}
/* 归属结果落账：销量、评分、试卖记录、库存消耗、配方成本差额（稿 §5 / §8.2 / §8.3）。
 * v2.26 专享菜同路落账，另在 member 域记一份归属账（卖出/进账/
 * 食材钱），会员页展示的就是这份账；进账已在门店结算现金里，
 * 这里不重复进现金。 */
/* 专享菜归属账：份数、进账、食材钱逐店累进 member 域；最近一天
 * 单独记，跨天清零重记。单菜与套餐里的专享组件同走这里。 */
function _dishBookExclusiveStat(st, dish, sold, revYuan, day) {
  try {
    var mst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.member : null;
    if (!mst) return;
    if (!mst.exclusiveDishes || typeof mst.exclusiveDishes !== 'object') {
      mst.exclusiveDishes = { slots: [], stats: {}, runs: 0, soldTotal: 0, revTotal: 0, costTotal: 0 };
    }
    var ex = mst.exclusiveDishes;
    if (!ex.stats || typeof ex.stats !== 'object') ex.stats = {};
    var rec = ex.stats[dish.id] || (ex.stats[dish.id] = { sold: 0, rev: 0, cost: 0, lastSold: 0, lastRev: 0, lastDay: 0 });
    var rev = _dishRound2(revYuan * 100) / 100;
    var cost = _dishRound2(sold * dishUnitCost(dish, day) * 100) / 100;
    if (rec.lastDay !== day) { rec.lastDay = day; rec.lastSold = 0; rec.lastRev = 0; }
    rec.sold += sold; rec.rev = _dishRound2((rec.rev + rev) * 100) / 100;
    rec.cost = _dishRound2((rec.cost + cost) * 100) / 100;
    rec.lastSold += sold; rec.lastRev = _dishRound2((rec.lastRev + rev) * 100) / 100;
    ex.soldTotal = (ex.soldTotal || 0) + sold;
    ex.revTotal = _dishRound2(((ex.revTotal || 0) + rev) * 100) / 100;
    ex.costTotal = _dishRound2(((ex.costTotal || 0) + cost) * 100) / 100;
  } catch (e) {}
}
function _dishBookStoreDay(st, store, alloc, day) {
  var exclIds = {};
  _dishMemberOnlyIds(st).forEach(function (id) { exclIds[id] = true; });
  Object.keys(alloc).forEach(function (did) {
    var sold = alloc[did];
    /* v2.32 套餐落账：按套餐价一次并账（进账已在门店结算现金里，
     * 不重复进现金）；组件菜销量/食材/评分展开记，专享组件另记
     * 会员归属账。套餐份数不另算进任何一道菜的单菜销量之外——
     * 组件销量就是这份套餐吃掉的份数。 */
    var combo = dishComboById(did);
    if (combo) {
      if (!(sold > 0)) return;
      var sumGlobal = _dishComboSumPrice(combo, null, st, day) || combo.price;
      var comboCost = _dishComboUnitCost(combo, day);
      if (combo.lastDay !== day) { combo.lastDay = day; combo.soldToday = 0; combo.revToday = 0; }
      combo.soldToday += sold; combo.soldTotal += sold;
      combo.revToday += sold * combo.price; combo.revTotal += sold * combo.price;
      combo.costTotal = _dishRound2((combo.costTotal + sold * comboCost) * 100) / 100;
      var revCC = Math.round(sold * combo.price * 100);
      var actualCC = Math.round(sold * comboCost * 100);
      st._foodDelta[store.id] = (st._foodDelta[store.id] || 0) + (actualCC - Math.round(revCC * 38 / 100));
      combo.items.forEach(function (it) {
        var cd = dishById(it.dishId);
        if (!cd) return;
        var n = sold * (it.qty || 1);
        var sharePrice = combo.price * (cd.price * (it.qty || 1)) / sumGlobal; // 套餐价按单买价占比摊到组件
        cd.soldToday += n; cd.soldTotal += n;
        var _se2 = _dishStoreEntry(st, store.id, cd.id, false);
        if (_se2 && st.menu.indexOf(cd.id) >= 0) {
          _se2.soldStore += n; _se2.revStore += Math.round(sold * sharePrice);
          _se2.lastSold = n; _se2.lastRev = Math.round(sold * sharePrice); _se2.lastDay = day;
        }
        var r2 = _dishRatingFor(cd, store, day);
        var cnt2 = Math.max(1, Math.round(n * 0.1));
        cd.rating = cd.ratingCnt > 0 ? _dishRound2(((cd.rating * cd.ratingCnt + r2 * cnt2) / (cd.ratingCnt + cnt2)) * 100) / 100 : r2;
        cd.ratingCnt += cnt2;
        (cd.recipe || []).forEach(function (rp) {
          var use2 = _dishRound2(n * rp.qty * 100) / 100;
          st.stockUse[rp.inv] = _dishRound2(((st.stockUse[rp.inv] || 0) + use2) * 100) / 100;
          if (st.stock[rp.inv]) st.stock[rp.inv].qty = Math.max(0, _dishRound2((st.stock[rp.inv].qty - use2) * 100) / 100);
        });
        if (exclIds[cd.id]) _dishBookExclusiveStat(st, cd, n, sold * sharePrice, day);
      });
      return;
    }
    var dish = dishById(did);
    if (!dish || !(sold > 0)) return;
    var tr = st.trials[did];
    var isTrialSale = tr && tr.status === '进行中' && tr.storeIds.indexOf(store.id) >= 0 && dish.stage === '试卖中';
    /* v2.27：试吃按试吃价、分层试卖按正式价结账（不吃本店价/折扣） */
    var restr = isTrialSale ? null : _dishRestrictedInfo(dish, day);
    /* v2.22：结账按本店价（折扣期折后价），配方成本差额随之真实增减；
     * 被单独经营过的店×菜另记本店销量/进账/折扣少收，可对账。 */
    var price = isTrialSale ? tr.trialPrice : restr ? restr.price : dishStorePrice(st, store.id, dish, day);
    dish.soldToday += sold;
    dish.soldTotal += sold;
    if (!isTrialSale && !restr) {
      var _se = _dishStoreEntry(st, store.id, did, false);
      if (_se) {
        _se.soldStore += sold; _se.revStore += sold * price;
        _se.lastSold = sold; _se.lastRev = sold * price; _se.lastDay = day;
        if (_dishPromoActive(_se, day)) { _se.promoSold += sold; _se.promoGiven += sold * Math.max(0, dishStoreBasePrice(st, store.id, dish) - price); }
      }
    }
    /* 评分样本：按当日评分映射记账（样本数 = 份数的一成抽样，避免样本爆炸） */
    var r = _dishRatingFor(dish, store, day);
    var cnt = Math.max(1, Math.round(sold * 0.1));
    dish.rating = dish.ratingCnt > 0 ? _dishRound2(((dish.rating * dish.ratingCnt + r * cnt) / (dish.ratingCnt + cnt)) * 100) / 100 : r;
    dish.ratingCnt += cnt;
    if (isTrialSale) {
      var rec = tr.days.filter(function (d) { return d.day === day; })[0];
      if (!rec) { rec = { day: day, sold: 0, ratingSum: 0, ratingCnt: 0, revenue: 0 }; tr.days.push(rec); }
      rec.sold += sold; rec.ratingSum += r * cnt; rec.ratingCnt += cnt; rec.revenue += sold * price;
    }
    /* 库存消耗（稿 §5）：销量 × 用量扣影子库存，stockUse 记当日数值 */
    (dish.recipe || []).forEach(function (rp) {
      var use = _dishRound2(sold * rp.qty * 100) / 100;
      st.stockUse[rp.inv] = _dishRound2(((st.stockUse[rp.inv] || 0) + use) * 100) / 100;
      if (st.stock[rp.inv]) st.stock[rp.inv].qty = Math.max(0, _dishRound2((st.stock[rp.inv].qty - use) * 100) / 100);
    });
    /* 配方成本差额（稿 §8.3，整数分）：实际配方成本 − 这部分销量按 38% 计提，只在结算时并一次 */
    var revC = Math.round(sold * price * 100);
    var actualC = Math.round(sold * dishUnitCost(dish, day) * 100);
    var baseC = Math.round(revC * 38 / 100);
    st._foodDelta[store.id] = (st._foodDelta[store.id] || 0) + (actualC - baseC);
    if (exclIds[did] && !isTrialSale) _dishBookExclusiveStat(st, dish, sold, sold * price, day);
    /* v2.27 试吃/分层试卖归属账：份数、进账（试吃价/正式价）、
     * 食材钱、打分逐店累进 member 域记录；进账已在门店结算现
     * 金里，不重复进现金。上市首周的销量另记一份看旺慢。 */
    var tasteRec = _dishTastingRecord(did);
    if (tasteRec && restr) {
      var rev2 = _dishRound2(sold * price * 100) / 100;
      var cost2 = _dishRound2(sold * dishUnitCost(dish, day) * 100) / 100;
      var bucket = restr.kind === 'tasting' ? tasteRec : tasteRec.presale;
      if (bucket) {
        if (bucket.lastDay !== day) { bucket.lastDay = day; bucket.lastSold = 0; bucket.lastRev = 0; }
        bucket.sold = (bucket.sold || 0) + sold;
        bucket.rev = _dishRound2(((bucket.rev || 0) + rev2) * 100) / 100;
        bucket.cost = _dishRound2(((bucket.cost || 0) + cost2) * 100) / 100;
        bucket.lastSold += sold;
        bucket.lastRev = _dishRound2((bucket.lastRev + rev2) * 100) / 100;
        bucket.ratingSum = (bucket.ratingSum || 0) + r * cnt;
        bucket.ratingCnt = (bucket.ratingCnt || 0) + cnt;
        if (!Array.isArray(bucket.bookedDays)) bucket.bookedDays = [];
        if (bucket.bookedDays.indexOf(day) < 0) bucket.bookedDays.push(day);
      }
      if (restr.kind === 'tasting') {
        try {
          var mst2 = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.member : null;
          if (mst2 && mst2.dishTastings) {
            mst2.dishTastings.soldTotal = (mst2.dishTastings.soldTotal || 0) + sold;
            mst2.dishTastings.revTotal = _dishRound2(((mst2.dishTastings.revTotal || 0) + rev2) * 100) / 100;
            mst2.dishTastings.costTotal = _dishRound2(((mst2.dishTastings.costTotal || 0) + cost2) * 100) / 100;
          }
        } catch (e) {}
      }
    } else if (tasteRec && tasteRec.boost && day >= tasteRec.boost.fromDay && day <= tasteRec.boost.untilDay) {
      tasteRec.boostSold = (tasteRec.boostSold || 0) + sold;
      tasteRec.boostRev = _dishRound2(((tasteRec.boostRev || 0) + sold * price) * 100) / 100;
    }
  });
}
/* 结算侧取走差额（稿 §8.3，与 delivTakeFoodCost 同款：一次取清，返回整数分） */
function dishTakeFoodDeltaC(storeId) {
  var st = dishState();
  var v = st._foodDelta[storeId] || 0;
  st._foodDelta[storeId] = 0;
  return v;
}

/* ================= 菜单系数（稿 §8.1，纯函数，拼接方乘入 trafficFactor） =================
 * menuF = 1 + 爆款拉动 + 新品新鲜感 − 售罄损失，钳制 0.92–1.12。
 * 一期（稿 §10）：爆款只记录不拉客流、新品新鲜感只作用于归属权重——本函数
 * 一期只含售罄损失一项；置 DISH_PHASE2_TRAFFIC=true 后全量生效。
 * 缓存键口径：拼接方须把 dishState().menuVer 加进 expectedTraffic 的缓存键
 * （上架 / 下架 / 爆款 / 售罄任一变化都会 bump 或按日重算，见 SPLICE）。
 * 性能（v2.7 O4b）：_libById 建表缓存在模块级（不进存档），键为（菜品域对象，
 * st.seq，library 长度）；library 只增不减、新增必 bump seq，失效即重建。
 * 只缓存建表过程，不缓存返回值——soldToday 在日内随订单累积，菜单系数日内
 * 是漂移的，记值会改数值。 */
var _dishLibByIdCache = { st: null, seq: -1, len: -1, table: null };
function dishMenuFactor(store, day) {
  var st = dishState();
  /* 性能（v2.2 性能专项）：本函数在需求切片路径上每店每切片都被调（全栈日约 3900 次），
   * 旧版每次售罄非空时经 dishById 查菜——dishById 每次都调 dishState()（十余项补齐 +
   * Object.keys(stock)），每天约 3.9 万次多余调用。改成本地一次建表查同一份 st.library，
   * 返回值与 dishById 逐位一致（dishById 即按 id 线性找 st.library；查不到时本地表
   * 得 undefined，与 dishById 的 null 同为 falsy，各处 d ? / d && 守卫行为不变）。 */
  var _libById;
  if (_dishLibByIdCache.st === st && _dishLibByIdCache.seq === st.seq && _dishLibByIdCache.len === st.library.length) {
    _libById = _dishLibByIdCache.table;
  } else {
    _libById = {};
    for (var _li = 0; _li < st.library.length; _li++) _libById[st.library[_li].id] = st.library[_li];
    _dishLibByIdCache = { st: st, seq: st.seq, len: st.library.length, table: _libById };
  }
  var loss = 0;
  var soldoutIds = Object.keys(st._soldout || {});
  if (soldoutIds.length) {
    var totalSold = st.menu.reduce(function (s, mid) { var d = _libById[mid]; return s + (d ? d.soldToday || 0 : 0); }, 0);
    var outSold = soldoutIds.reduce(function (s, did) { var d = _libById[did]; return s + (d ? d.soldToday || 0 : 0); }, 0);
    var share = totalSold > 0 ? outSold / totalSold : 0.1;
    loss = _dishClamp(share * 0.1, DISH_SOLDOUT_LOSS_LO, DISH_SOLDOUT_LOSS_HI); // 占比越大损失越接近 5%
  }
  var f = 1 - loss;
  /* v2.22 单菜经营进来客：本店招牌在售 +2%、折扣每道 +1.5%（封顶 +3%）、
   * 本店下架每道 −0.8%（封顶 −2.4%）、本店整店价位低于全网招客/高于赶客
   * （±3% 封顶）。无单菜记录时各项皆 0，本函数与旧版逐值一致。只读不写。 */
  if (store && store.id != null && st.storeOps && st.storeOps[String(store.id)]) {
    var _day = day == null ? dishNowDay() : day;
    var _heroOn = false, _promoN = 0, _offN = 0, _ratioSum = 0, _ratioN = 0;
    st.menu.forEach(function (mid) {
      var d = _libById[mid]; if (!d) return;
      var e = _dishStoreEntry(st, store.id, mid, false);
      if (e && e.off) { _offN++; return; }
      if (!st._soldout[mid]) {
        if (e && e.hero) _heroOn = true;
        if (_dishPromoActive(e, _day)) _promoN++;
      }
      if (d.price > 0) { _ratioSum += dishStorePrice(st, store.id, d, _day) / d.price; _ratioN++; }
    });
    if (_heroOn) f += DISH_STORE_HERO_TRAFFIC;
    f += Math.min(DISH_STORE_PROMO_TRAFFIC_CAP, _promoN * DISH_STORE_PROMO_TRAFFIC);
    f -= Math.min(DISH_STORE_OFF_TRAFFIC_CAP, _offN * DISH_STORE_OFF_TRAFFIC);
    if (_ratioN > 0) f += _dishClamp((1 - _ratioSum / _ratioN) * 0.15, -0.03, 0.03);
  }
  /* v2.26 专享菜进来客：每道 +0.8%、封顶 +1.6%（金卡黑金为这道
   * 菜多跑一趟）；售罄的专享菜不招客。无专享菜时本项为 0。 */
  var _exclOn = _dishMemberOnlyDishes(st).filter(function (d) { return !st._soldout[d.id]; }).length;
  if (_exclOn > 0) {
    f += Math.min(
      _dishMemberParam('exclusiveDishTrafficCap', DISH_MEMBER_ONLY_TRAFFIC_CAP),
      _exclOn * _dishMemberParam('exclusiveDishTrafficEach', DISH_MEMBER_ONLY_TRAFFIC_EACH));
  }
  /* v2.32 套餐与应季菜进来客：有套餐可选、菜单应季，来的人略多；
   * 菜单正过季，来的人略少。无套餐、无季节标记时本项为 0。只读。 */
  if (st.combo && st.combo.combos.length) {
    var _comboOn = st.combo.combos.filter(function (combo) {
      return _dishComboAvailable(st, combo, store && store.id != null ? store.id : null, day);
    }).length;
    if (_comboOn > 0) f += Math.min(DISH_COMBO_TRAFFIC_CAP, _comboOn * DISH_COMBO_TRAFFIC_EACH);
  }
  var _seasonDay = day == null ? dishNowDay() : day;
  var _inN = 0, _offN2 = 0;
  st.menu.forEach(function (mid) {
    var d = _libById[mid];
    if (!d || !d.seasonTag || st._soldout[mid]) return;
    var wgt = _dishSeasonW(d, _seasonDay);
    if (wgt === DISH_SEASON_IN_W) _inN++;
    else if (wgt === DISH_SEASON_OFF_W) _offN2++;
  });
  f += Math.min(DISH_SEASON_TRAFFIC_CAP, _inN * DISH_SEASON_TRAFFIC_EACH);
  f -= Math.min(DISH_SEASON_TRAFFIC_CAP, _offN2 * DISH_SEASON_TRAFFIC_EACH);
  if (DISH_PHASE2_TRAFFIC) {
    var hots = st.menu.map(function (mid) { return _libById[mid]; }).filter(function (d) { return d && d.stage === '爆款'; });
    if (hots.length && store) {
      var storePaid = dishStorePaidToday(store) || 1;
      var best = 0;
      hots.forEach(function (d) { best = Math.max(best, (d.soldToday || 0) / Math.max(1, st.menu.length) / storePaid); });
      f += Math.min(DISH_HOT_TRAFFIC_MAX, _dishClamp(best, 0.04, 0.10) + (hots.length - 1) * DISH_HOT_TRAFFIC_EACH);
    }
    var hasNew = st.menu.some(function (mid) { var d = _libById[mid]; return d && d.stage === '新品'; });
    if (hasNew) f += 0.01;
  }
  return _dishClamp(_dishRound2(f * 1000) / 1000, DISH_MENU_F_LO, DISH_MENU_F_HI);
}

/* ================= 缺货链与加急采购（稿 §5） ================= */
/* 每日开局重算限量 / 售罄：主料可用天数 < 1 天 → 限量；可供份数为 0 → 售罄 */
function _dishRefreshLimits(st, day) {
  var _prevSoldout = Object.keys(st._soldout || {}).sort().join(',');
  st._soldout = {};
  /* 专享菜同查限量/售罄：食材不够时金卡黑金也点不到，界面标明 */
  var _scanIds = st.menu.slice();
  _dishMemberOnlyIds(st).forEach(function (id) { if (_scanIds.indexOf(id) < 0) _scanIds.push(id); });
  /* v2.27：试吃/分层试卖菜同查限量/售罄，食材不够谁也点不到 */
  _dishRestrictedDishes(st, day).forEach(function (d) { if (_scanIds.indexOf(d.id) < 0) _scanIds.push(d.id); });
  _scanIds.forEach(function (mid) {
    var d = dishById(mid);
    if (!d) return;
    d.limited = false;
    var left = dishServingsLeft(st, d);
    if (left <= 0) { st._soldout[d.id] = true; st._soldoutCause[d.id] = '库存不足'; return; }
    /* 主料（配方第一位）可用天数：影子库存 ÷（基础日耗 + 本菜日均消耗） */
    var main = (d.recipe || [])[0];
    if (main && st.stock[main.inv]) {
      var perDay = (st.stock[main.inv].dailyBase || 0) + main.qty * Math.max(1, Math.round((d.soldToday || d.soldTotal / 30 || 0)));
      if (perDay > 0 && st.stock[main.inv].qty / perDay < DISH_LIMIT_DAYS_LEFT) d.limited = true;
    }
  });
  /* 售罄集合变了 = 菜单状态变化（稿 §8.1）：bump 菜单版本号，让客流缓存失效，
   * 不许靠改健康值绕（修复前售罄进出不 bump，缓存里的旧客流会一直用到别的变更为止）。 */
  if (Object.keys(st._soldout).sort().join(',') !== _prevSoldout) st.menuVer++;
}
/* 加急采购（稿 §5 应对）：价格 +20%，走 GAME.mut.money 并留痕，到货直接进影子库存 */
function dishUrgentBuy(invName, qty) {
  var st = dishState();
  if (!st.stock[invName] || !(qty > 0)) return false;
  var cost = Math.round(dishInvUnitPrice(invName, dishNowDay()) * DISH_URGENT_MARKUP * qty);
  if (!_dishSpend(cost, '加急采购：' + invName)) return false;
  st.stock[invName].qty = _dishRound2((st.stock[invName].qty + qty) * 100) / 100;
  _dishLedger(st, { kind: 'urgentBuy', inv: invName, qty: qty, amount: cost, paid: true, note: '加急单（贵两成）' });
  _dishFeed(invName + ' 加急采购到货 ' + qty + ' ' + (st.stock[invName].unit || '') + '，花了 ¥' + cost.toLocaleString() + '（比平时贵两成）。');
  return true;
}

/* ================= 生命周期（稿 §4，每日判定） ================= */
function _dishLifecycleTick(st, dish, day) {
  if (st.menu.indexOf(dish.id) < 0) return;
  dish.hist.push({ day: day, sold: dish.soldToday, rating: dish.rating });
  if (dish.hist.length > 40) dish.hist.splice(0, dish.hist.length - 40);
  /* 上架初期均值（前 7 天） */
  if (dish.onDay && day - dish.onDay < DISH_NEW_DAYS) { dish._earlySum += dish.soldToday; dish._earlyCnt++; }
  var menuDishes = st.menu.map(function (mid) { return dishById(mid); }).filter(Boolean);
  var avg = menuDishes.length ? menuDishes.reduce(function (s, d) { return s + (d.soldToday || 0); }, 0) / menuDishes.length : 0;
  /* 爆款判定：日销量 ≥ 均值 1.8 倍且评分 ≥ 4.5，连续 3 天 */
  if (dish.stage === '新品' || dish.stage === '稳定') {
    if (avg > 0 && dish.soldToday >= avg * DISH_HOT_SOLD_MULT - 1e-9 && (dish.rating || 0) >= DISH_HOT_RATING) dish._hotStreak++;
    else dish._hotStreak = 0;
    if (dish._hotStreak >= DISH_HOT_STREAK) {
      dish.stage = '爆款'; dish.hotDay = day; st.menuVer++;
      st.log.push({ day: day, text: '「' + dish.name + '」卖爆了，连着 ' + DISH_HOT_STREAK + ' 天供不应求。' });
      _dishFeed('「' + dish.name + '」卖爆了！这几天点它的人特别多。');
    } else if (dish.stage === '新品' && dish.onDay && day - dish.onDay >= DISH_NEW_DAYS) {
      dish.stage = '稳定';
    }
  }
  /* 衰退判定：连续 5 天低于初期均值 55%，或被模仿满 10 天（二期写 imitatedDay） */
  var earlyAvg = dish._earlyCnt > 0 ? dish._earlySum / dish._earlyCnt : 0;
  if (dish.stage === '爆款' || dish.stage === '稳定') {
    /* 边界 epsilon：100×0.55 在浮点下 = 55.00000000000001，恰在 55% 线上的销量
     * 不应被误判为「低于」（稿 §4 口径是严格低于）；epsilon 只吸收表示误差。 */
    if (earlyAvg > 0 && dish.soldToday < earlyAvg * DISH_DECLINE_RATIO - 1e-9) dish._lowStreak++;
    else dish._lowStreak = 0;
    var imitatedLong = dish.imitatedDay && (day - dish.imitatedDay >= DISH_IMITATED_DECLINE_DAYS);
    if (dish._lowStreak >= DISH_DECLINE_STREAK || imitatedLong) {
      dish.stage = '衰退'; dish._decayDays = 0;
      st.log.push({ day: day, text: '「' + dish.name + '」这阵子卖不动了。' });
      _dishFeed('「' + dish.name + '」最近卖不动了，督导建议看看要不要改价或者下架。');
    }
  } else if (dish.stage === '衰退') {
    dish._decayDays++;
  }
}

/* ================= 被模仿（稿 §6，二期 v2.2 落地） =================
 * 一道菜卖爆满 12 天 → 对手上同品类仿品：rivalHits 记一条（对手名取竞争域品牌，
 * 无竞争域时按菜名哈希取四家之一），菜上记 imitatedDay；此后衰退通道自动生效
 * （满 10 天转衰退，见 _dishLifecycleTick）。写操作只动 dishes 域；对手门店侧
 * 的表现（仿品上架、促销）归竞争系统，竞争侧日后可接管本函数的写入点。 */
var DISH_RIVAL_FALLBACK = [
  { id: 'yuechen', name: '粤陈记' }, { id: 'weixiansheng', name: '味先生' },
  { id: 'laoguang', name: '老广记' }, { id: 'diandou', name: '点都德式茶楼' },
];
function _dishImitatorFor(dish) {
  var brands = null;
  try { if (typeof RIVALS_READY !== 'undefined' && RIVALS_READY && typeof rivalState === 'function') brands = rivalState().brands; } catch (e) {}
  if (!brands || !brands.length) brands = DISH_RIVAL_FALLBACK;
  return brands[_dishHash(dish.id + ':' + dish.name) % brands.length];
}
function dishImitationScan(st, day) {
  st = st || dishState();
  if (typeof day !== 'number') day = dishNowDay();
  var made = [];
  st.library.forEach(function (dish) {
    if (dish.stage !== '爆款' || dish.hotDay == null || dish.imitatedDay != null) return;
    if (day - dish.hotDay < DISH_IMITATE_DAYS) return;
    var already = st.rivalHits.some(function (h) { return h && h.dishId === dish.id; });
    if (already) { dish.imitatedDay = day; return; } // 旧档已有记录时只补 imitatedDay，不重复记
    var brand = _dishImitatorFor(dish);
    var hit = {
      id: 'hit' + day + '_' + dish.id, dishId: dish.id, dishName: dish.name,
      rivalName: brand.name, rivalId: brand.id, cat: dish.cat,
      sinceDay: day, heat: Math.round((dish.rating || 4) * 2), copiedByUs: false,
    };
    st.rivalHits.push(hit);
    dish.imitatedDay = day;
    /* v2.11 · 模仿桥接：同一天向 rivals st.log 写一条 dish-imitate，否则资本市场
     * 永远看不到模仿事件（只补 log，不改触发、计时与 rivalHits 写入本身；rivals
     * 域缺席时守卫吞掉，模仿本身不受影响；仿品不另加门店压力，不得双算）。 */
    try { if (typeof rivalState === 'function' && typeof rivalLog === 'function') {
      var _rst = rivalState();
      rivalLog(_rst, brand.id, 'dish-imitate', '「' + brand.name + '」也上了同款的「' + dish.name + '」，这道菜的风头要被分走了。', day);
    } } catch (e) {}
    made.push(hit);
    st.log.push({ day: day, text: '「' + (brand.name || '对手') + '」也上了同款的「' + dish.name + '」，这道菜的风头要被分走了。' });
    _dishFeed('「' + (brand.name || '对手') + '」也上了同款的「' + dish.name + '」，这道菜再卖一阵子就要走下坡了。');
  });
  return made;
}

/* ================= 日推进（稿 §8.4）：GAME.on('time') 按 day 去重 =================
 * 结算顺序：先用「刚结束那天」的门店真实结账数做归属（销量/试卖/库存/差额），
 * 再推进研发与试卖判定，最后生命周期。快进多天时由 time 事件逐日触发，
 * 与单步推进同结果（内部全部按 day 幂等）。 */
function dishDayTick(day) {
  var st = dishState();
  if (typeof day !== 'number') day = dishNowDay();
  if (typeof st._day !== 'number') st._day = day;
  if (day <= st._day) return st;
  var from = st._day;
  for (var d = from + 1; d <= day; d++) _dishDayStep(d);
  return st;
}
function _dishDayStep(day) {
  var st = dishState();
  if (st._day === day) return st;         // 同一天只跑一次
  var endDay = st._day;                    // 刚结束的那一天（归属与试卖记录记这一天）
  /* 1) 当日限量/售罄按开局库存算（用结束日的库存状态近似开局，口径见 SPLICE） */
  _dishRefreshLimits(st, endDay);
  /* 2) 销量归属：逐店读真实结账数分配给在售菜与试卖菜。
   * stockUse 在这里（新一天归属开始前）清零：它是「刚结束那天」的当日消耗口径，
   * 归属落账后必须留到下一次归属前，供应链侧与存档往返才能读到/比对到
   * （修复前在 tick 末尾清零，落账即清空，域外永远读到空对象）。 */
  st.stockUse = {};
  st.library.forEach(function (d) { d.soldToday = 0; });
  if (st.combo) st.combo.combos.forEach(function (x) { x.soldToday = 0; x.revToday = 0; });
  var stores = [];
  try { stores = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { stores = []; }
  stores.forEach(function (store) {
    if (!store || store.status === '停业整顿' || store.status === '装修中') return;
    var paid = dishStorePaidToday(store);
    if (!(paid > 0)) return;
    var alloc = dishAttributeStoreDay(st, store, paid, endDay);
    _dishBookStoreDay(st, store, alloc, endDay);
  });
  /* 种子菜首日 soldToday 被归属覆盖前先保底：没有真实流量的店不归属，种子销量不回退（见 SPLICE 口径） */
  /* 3) 研发推进：项目日进度只在本域推（稿 §8.4 二选一，定死此处；proj 任务进度由拼接方同步显示） */
  st.library.forEach(function (dish) {
    var rd = dish.rd;
    if (!rd || dish.stage !== '研发中' || ['可试卖', '口味不稳', '已上架', '试卖待裁决', '食安否决待整改', '研发失败'].indexOf(rd.result) >= 0) return;
    if (rd.daysLeft > 0) {
      rd.daysLeft--;
      if (rd.localTasks) {
        var doneFrac = 1 - rd.daysLeft / Math.max(1, rd.cycleDays);
        rd.localTasks.forEach(function (t, i) { t.pr = _dishClamp(Math.round((doneFrac * 4 - i) * 100), 0, 100); });
      }
    }
    if (rd.daysLeft <= 0) {
      if (rd.result === '回炉中') { _dishApplyReworkBoost(dish); rd.result = dish.quality >= DISH_Q_PASS ? '可试卖' : (dish.quality >= DISH_Q_UNSTABLE ? '口味不稳' : '研发失败'); if (rd.result === '研发失败') dish.stage = '已下架'; rd.step = '试卖准备'; }
      else if (rd.result === '整改中') { var qa2 = dishQaReview(st, dish); rd.qaVerdict = qa2.verdict; rd.qaNote = qa2.note; rd.result = qa2.verdict === '否决' ? '食安否决待整改' : (dish.quality >= DISH_Q_PASS ? '可试卖' : '口味不稳'); rd.step = '试卖准备'; }
      else dishFinishResearch(dish);
    }
  });
  /* 4) 试卖判定：天数到 → 出报告待裁决 */
  Object.keys(st.trials).forEach(function (did) {
    var tr = st.trials[did];
    if (tr.status !== '进行中') return;
    if (tr.days.length >= tr.daysPlanned) {
      tr.status = '待裁决';
      var dish = dishById(did);
      if (dish) { dish.stage = '研发中'; if (dish.rd) dish.rd.result = '试卖待裁决'; }
      var rep = dishTrialReport(did);
      _dishFeed('「' + (dish ? dish.name : did) + '」试卖结束：日均卖 ' + (rep ? rep.avgSold : 0) + ' 份，评分 ' + (rep ? rep.ratingAvg : 0) + '，' + (rep ? rep.verdict : '') + '。');
    }
  });
  /* 5) 生命周期（读归属后的 soldToday） */
  st.library.forEach(function (dish) { _dishLifecycleTick(st, dish, endDay); });
  /* 6) 被模仿计时（稿 §6，二期 v2.2）：爆款满 12 天对手上仿品，记 rivalHits + imitatedDay */
  dishImitationScan(st, endDay);
  /* 7) stockUse 不在此清零：它记的是刚结束那天的消耗，下一次归属开始前才重置（见步骤 2） */
  st._day = day;
  /* 8) v2.32 换季提醒：入了新季节就提醒换菜单（只提醒，不自动换，
   * 换不换、换哪份由玩家在菜品研发页一键轮换时定）。 */
  if (st.combo) {
    var _seasonNow = dishSeasonOfDay(day);
    if (st.combo.lastSeason && st.combo.lastSeason !== _seasonNow) {
      st.combo.seasonPending = _seasonNow;
      st.log.push({ day: day, text: '入' + _dishSeasonLabel(_seasonNow) + '了，菜单该换季了。' });
      _dishFeed('入' + _dishSeasonLabel(_seasonNow) + '了，应季的菜更好卖、过季的会慢下来，去菜品研发页把菜单换成' + _dishSeasonLabel(_seasonNow) + '季的吧。');
    }
    st.combo.lastSeason = _seasonNow;
  }
  /* v2.27 试吃反馈 / 分层试卖到期全员上市：归属账已结完 endDay
   * 这一天（st._day 已越过它）才收口，最后一晚的销量算进去。 */
  try {
    if (typeof membTastingSettleDue === 'function' && typeof memberState === 'function') {
      membTastingSettleDue(memberState(), day);
    }
  } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && typeof GAME.emit === 'function') GAME.emit('dishes', { type: 'day', day: day }); } catch (e) {}
  return st;
}

/* ================= 界面渲染（稿 §9，运营中心工作台「菜品研发」模块） =================
 * 只返回 HTML 字符串（照现有 miniCard / pl / pill 形状），拼接方把返回值塞进
 * 运营工作台模块容器即可；文案只写店里的话，无系统词，副标题不写清单。 */
function _dishEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function dishTeamHTML() {
  var st = dishState();
  if (!st.team.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">研发组还没组起来，等总部人员名单就绪。</div>';
  return '<table class="pl"><tr><th>姓名</th><th>在组里管</th><th class="r">能力</th><th>原岗位</th></tr>' + st.team.map(function (t) {
    var e = _dishEmpById(t.empId);
    return '<tr><td>' + _dishEsc(e ? e.name : '（已离职）') + '</td><td>' + t.role + '</td><td class="r">' + (e ? (e.ability || 0) + ' 分' : '—') + '</td><td>' + _dishEsc(e ? (e.pos || e.slot || '') : '') + '</td></tr>';
  }).join('') + '</table><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">组里的人都是从各中心借调来的，手头原来的活儿会慢一些。</div>';
}
function dishTopicsHTML() {
  var topics = dishBuildTopics();
  if (!topics.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这阵子没有特别火的品类，可以自己定个方向立项。</div>';
  return topics.map(function (t) {
    return '<div class="kvR"><span>' + _dishEsc(t.label) + '</span><b>' + t.marks.join(' · ') + '</b></div>';
  }).join('');
}
function dishPipelineHTML() {
  var st = dishState();
  var doing = st.library.filter(function (d) { return d.stage === '研发中' || d.stage === '试卖中'; });
  if (!doing.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">研发组手头没有在研的菜，去选题池挑一道。</div>';
  return '<table class="pl"><tr><th>菜品</th><th>进展</th><th class="r">预算</th><th class="r">已花</th><th>现在到哪一步</th></tr>' + doing.map(function (d) {
    var rd = d.rd || {};
    var pr = rd.cycleDays ? Math.round((1 - (rd.daysLeft || 0) / rd.cycleDays) * 100) : 100;
    if (d.stage === '试卖中') pr = 100;
    var tasteRec = _dishTastingRecord(d.id);
    var tasteTxt = tasteRec && tasteRec.phase === 'tasting' ? ' · 正在给黑金会员试吃'
      : tasteRec && tasteRec.phase === 'feedback' ? ' · 试吃反馈出来了，等你拍板上市' : '';
    return '<tr><td>' + _dishEsc(d.name) + '</td><td><span style="display:inline-block;width:60px"><span class="bar2"><i style="width:' + pr + '%"></i></span></span> ' + pr + '%</td><td class="r">¥' + (rd.budget || 0).toLocaleString() + '</td><td class="r">¥' + (rd.spent || 0).toLocaleString() + '</td><td>' + _dishEsc(d.stage === '试卖中' ? '正在店里试卖' : (rd.result || '在研')) + (rd.qaVerdict === '否决' ? ' · 食品安全没过审' : '') + tasteTxt + '</td></tr>';
  }).join('') + '</table>';
}
function dishTrialReportHTML(id) {
  var rep = dishTrialReport(id), dish = dishById(id);
  if (!rep || !dish) return '';
  var rows = (dishState().trials[id].days || []).map(function (d) {
    return '<tr><td>第 ' + d.day + ' 天</td><td class="r">' + d.sold + ' 份</td><td class="r">' + (d.ratingCnt ? (Math.round(d.ratingSum / d.ratingCnt * 100) / 100) + ' 分' : '—') + '</td><td class="r">¥' + d.revenue.toLocaleString() + '</td></tr>';
  }).join('');
  return '<div class="miniCard glass"><h4>试卖小结 · ' + _dishEsc(dish.name) + '</h4>' +
    '<table class="pl"><tr><th>日子</th><th class="r">卖出</th><th class="r">顾客打分</th><th class="r">进账</th></tr>' + rows + '</table>' +
    '<div style="font-size:12.5px;font-weight:800;margin-top:8px">日均卖 ' + rep.avgSold + ' 份 · 平均打分 ' + rep.ratingAvg + ' 分 · ' + rep.verdict + '</div></div>';
}
function dishLibraryHTML() {
  var st = dishState();
  if (!st.library.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">菜品库是空的。</div>';
  var exclIds = {};
  _dishMemberOnlyIds(st).forEach(function (id) { exclIds[id] = true; });
  return '<table class="pl"><tr><th>菜品</th><th>品类</th><th class="r">售价</th><th class="r">今日卖出</th><th class="r">顾客打分</th><th class="r">每份食材钱</th><th>卖得怎么样</th></tr>' + st.library.map(function (d) {
    var thin = d.costRate > DISH_COSTRATE_THIN;
    var restr = _dishRestrictedInfo(d);
    var tasteRec = _dishTastingRecord(d.id);
    var stageTxt = restr && restr.kind === 'tasting' ? '黑金试吃中'
      : restr && restr.kind === 'presale' ? '金卡黑金先尝'
      : tasteRec && tasteRec.phase === 'feedback' ? '等你拍板上市'
      : exclIds[d.id] ? '金卡黑金专享' : (DISH_STAGE_LABEL[d.stage] || d.stage);
    return '<tr><td>' + _dishEsc(d.name) + (d.limited ? ' <span class="pill mid">限量</span>' : '') + (st._soldout[d.id] ? ' <span class="pill warn">今日售罄</span>' : '') + '</td><td>' + d.cat + '</td><td class="r">¥' + d.price + '</td><td class="r">' + (d.soldToday || 0) + ' 份</td><td class="r">' + (d.ratingCnt ? d.rating + ' 分' : '—') + '</td><td class="r"' + (thin ? ' style="color:#FF9D9D;font-weight:900"' : '') + '>¥' + dishUnitCost(d, dishNowDay()) + (thin ? ' · 毛利过薄' : '') + '</td><td><span class="pill' + (d.stage === '爆款' && !exclIds[d.id] ? '' : d.stage === '衰退' && !exclIds[d.id] ? ' warn' : d.stage === '新品' || d.stage === '试卖中' || exclIds[d.id] ? ' mid' : '') + '">' + stageTxt + '</span></td></tr>';
  }).join('') + '</table><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">全网菜单一共 ' + DISH_MENU_SLOTS + ' 个位子，现在占了 ' + st.menu.length + ' 个。' +
    (Object.keys(exclIds).length ? '另有 ' + Object.keys(exclIds).length + ' 道金卡黑金专享菜，不占菜单位子。' : '') +
    (function () {
      var n = _dishRestrictedDishes(st).filter(function (d) {
        var i = _dishRestrictedInfo(d); return i && i.kind === 'tasting';
      }).length;
      return n ? '另有 ' + n + ' 道新菜正在给黑金会员试吃，不占菜单位子。' : '';
    })() + '</div>';
}
/* v2.27 黑金试吃与新菜上市（菜品页入口）：定型新菜可开启黑金
 * 试吃或先给金卡黑金卖一周；试吃反馈出来后在这里拍板上市。
 * 账与拍板都在 member.js，本卡只摆出来、按钮走 dishNewDishClick。 */
function dishTastingHTML() {
  var view = null;
  try { if (typeof membTastingView === 'function') view = membTastingView(); } catch (e) {}
  if (!view) {
    return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">会员那边还没就绪，黑金试吃先开不了。</div>';
  }
  function btn(dishId, action, label) {
    return '<button class="actBtn" style="min-height:44px;padding:6px 10px;margin:2px 2px 2px 0" data-dish-new-id="' +
      _dishEsc(dishId) + '" data-dish-new-action="' + action + '" onclick="dishNewDishClick(this)">' + label + '</button>';
  }
  var rows = '';
  view.active.forEach(function (r) {
    rows += '<div style="padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.08)"><b>' + _dishEsc(r.name) +
      '</b> <span class="pill mid">黑金试吃中</span><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">' +
      '只有黑金会员能点，试吃价 ¥' + r.tastePrice + '，还剩 ' + r.daysLeft + ' 天；已卖出 ' + r.sold +
      ' 份、进账 ¥' + r.rev.toLocaleString() + '。试吃完出反馈，再定怎么上市。</div></div>';
  });
  view.feedback.forEach(function (r) {
    var fb = r.feedback || {};
    rows += '<div style="padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.08)"><b>' + _dishEsc(r.name) +
      '</b> <span class="pill mid">等你拍板上市</span><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">' +
      '黑金会员试吃反馈：' + _dishEsc(fb.gradeLabel || '') + '，约 ' + Math.round((fb.praise || 0) * 100) +
      '% 说好、约 ' + Math.round((fb.repurchase || 0) * 100) + '% 想再来吃。</div>' +
      btn(r.dishId, 'direct', '直接全员上市') + btn(r.dishId, 'presale', '先给金卡黑金卖一周') +
      btn(r.dishId, 'discount', '降一成价上市') + btn(r.dishId, 'exclusive', '放进专享位') +
      btn(r.dishId, 'rework', '回炉改配方') + btn(r.dishId, 'drop', '先不上') + '</div>';
  });
  view.presale.forEach(function (r) {
    var ps = r.presale || {};
    rows += '<div style="padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.08)"><b>' + _dishEsc(r.name) +
      '</b> <span class="pill mid">金卡黑金先尝</span><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">' +
      '只有金卡和黑金会员能点，还剩 ' + (ps.daysLeft || 0) + ' 天，卖满一周自动全员开卖；已卖出 ' +
      (ps.sold || 0) + ' 份、进账 ¥' + (ps.rev || 0).toLocaleString() + '。</div></div>';
  });
  view.candidates.forEach(function (c) {
    rows += '<div style="padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.08)"><b>' + _dishEsc(c.name) +
      '</b> <span class="pill mid">定型待上市</span><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">' +
      '品质 ' + c.quality + ' 分，定价 ¥' + c.price + (c.unstable ? '，口味还不稳' : '') +
      '。先让黑金会员尝尝，或先给金卡黑金卖一周再全员上市。</div>' +
      btn(c.dishId, 'tasting', '开启黑金试吃（5 天 · 8 折）') +
      btn(c.dishId, 'presale', '先给金卡黑金卖一周') + '</div>';
  });
  if (!rows) {
    rows = '<div style="font-size:12.5px;color:var(--mut);font-weight:700">眼下没有定型待上市的新菜。研发组做出新菜后，可以先给黑金会员试吃。</div>';
  }
  return rows + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">' +
    '试吃菜不占菜单位子，也不占金卡黑金专享菜的两个位子；天数与试吃价可以在会员运营里选。</div>';
}
function dishNewDishClick(el) {
  function attr(n) {
    try {
      return el && el.getAttribute ? el.getAttribute(n)
        : (el && el.dataset ? el.dataset[n.replace(/^data-/, '').replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); })] : null);
    } catch (e) { return null; }
  }
  var dishId = attr('data-dish-new-id'), action = attr('data-dish-new-action');
  function say(msg) {
    try { if (typeof toastMsg === 'function') { toastMsg(msg); return; } } catch (e) {}
    try { if (typeof window !== 'undefined' && window && typeof window.alert === 'function') window.alert(msg); } catch (e) {}
  }
  var pre = null, confirmText = '';
  try {
    if (action === 'tasting') {
      pre = membTastingPreview(dishId, {});
      confirmText = pre.ok ? membTastingConfirmText(dishId, {}) : '';
    } else {
      pre = membNewDishDecidePreview(dishId, action);
      confirmText = pre.ok ? membNewDishDecideConfirmText(dishId, action) : '';
    }
  } catch (e) { pre = null; }
  if (!pre || !pre.ok) { say(pre && pre.reason ? pre.reason : '这件事眼下办不了'); return pre; }
  var sure = true;
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') sure = !!window.confirm(confirmText);
    else if (typeof confirm === 'function') sure = !!confirm(confirmText);
  } catch (e) { sure = true; }
  if (!sure) return { ok: false, cancelled: true, reason: '先不动它' };
  var r = null;
  try {
    r = action === 'tasting' ? membTastingStart(dishId, {}) : membNewDishDecide(dishId, action);
  } catch (e) { r = null; }
  say(r && r.ok ? r.note : (r && r.reason ? r.reason : '没办成'));
  if (r && r.ok) {
    try {
      var box = el && typeof el.closest === 'function' ? el.closest('[data-dish-panel]') : null;
      if (box) box.outerHTML = dishPanelHTML();
    } catch (e) {}
  }
  return r;
}
/* v2.32 组合工程界面卡：矩阵 / 价格带 / 套餐 / 四季菜单。
 * interactive 时按钮走 dish-ui 的 data-dish-act 分发；只读版摆在
 * 旧面板里。文案只写店里的话。 */
function dishMatrixHTML() {
  var m = dishMenuMatrix();
  if (!m.rows.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">菜单上还没有菜。</div>';
  var kindPill = { '明星菜': '', '金牛菜': ' mid', '问题菜': ' mid', '瘦狗菜': ' warn' };
  return '<table class="pl"><tr><th>菜品</th><th>是哪一类</th><th class="r">日均卖出</th><th class="r">每份赚</th><th class="r">一天约赚</th><th>接下来怎么办</th></tr>' +
    m.rows.map(function (r) {
      return '<tr><td>' + _dishEsc(r.name) + (r.memberOnly ? ' <span class="pill mid">金卡黑金专享</span>' : '') + '</td>' +
        '<td><span class="pill' + kindPill[r.kind] + '">' + r.kind + '</span></td>' +
        '<td class="r">' + r.avgSold + ' 份</td><td class="r">¥' + r.unitMargin + '</td>' +
        '<td class="r">¥' + r.dayMargin.toLocaleString() + '</td>' +
        '<td style="font-size:12px">' + r.advice + '</td></tr>';
    }).join('') + '</table>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">按最近卖出的份数和每份剩下的钱排的：明星菜两头都好，金牛菜靠走量，问题菜赚得多但点的人少，瘦狗菜两头都弱。</div>';
}
function dishPriceBandsHTML(interactive) {
  var v = dishPriceBands();
  if (!v.dishCount) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">菜单上还没有菜。</div>';
  return '<table class="pl"><tr><th>价位</th><th class="r">几道菜</th><th>都是哪些</th><th class="r">卖出占</th><th class="r">进账占</th><th></th></tr>' +
    v.bands.map(function (b) {
      var act = '';
      if (b.empty && b.suggestion) {
        act = interactive
          ? '<button class="actBtn" data-dish-act="band-price" data-dish-id="' + _dishEsc(b.suggestion.dishId) + '" data-price="' + b.suggestion.toPrice + '">把「' + _dishEsc(b.suggestion.name) + '」调到 ¥' + b.suggestion.toPrice + '</button>'
          : '<span style="font-size:12px;color:var(--mut);font-weight:700">这个价位空着，客人想花这个钱没得点</span>';
      }
      return '<tr><td>' + b.label + '</td><td class="r">' + b.count + ' 道</td>' +
        '<td style="font-size:12px">' + (b.names.length ? b.names.map(_dishEsc).join('、') : '—') + '</td>' +
        '<td class="r">' + Math.round(b.soldShare * 100) + '%</td><td class="r">' + Math.round(b.revShare * 100) + '%</td>' +
        '<td class="r">' + act + '</td></tr>';
    }).join('') + '</table>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">便宜的菜招人来，贵的菜撑进账，中间别断档。调价走菜品库那条路，改太勤客人会嫌价格不稳。</div>';
}
function dishComboHTML(interactive) {
  var st = dishState(), day = dishNowDay();
  var list = dishComboView();
  var rows = list.map(function (x) {
    var btns = '';
    if (interactive) {
      btns = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px">' +
        '<label style="font-size:12.5px;font-weight:700">套餐价 ¥<input data-dui-combo-price type="number" value="' + x.price + '" min="1" style="width:64px;padding:6px;font-size:13px"></label>' +
        '<button class="actBtn" data-dish-act="combo-price" data-combo-id="' + _dishEsc(x.id) + '">改套餐价</button>' +
        '<button class="actBtn" data-dish-act="combo-toggle" data-combo-id="' + _dishEsc(x.id) + '">' + (x.active ? '先停卖' : '恢复开卖') + '</button>' +
        '<button class="actBtn" data-dish-act="combo-remove" data-combo-id="' + _dishEsc(x.id) + '">撤下套餐</button></div>';
    }
    return '<div data-dui-combo="' + _dishEsc(x.id) + '" style="padding:8px 0;border-top:1px solid rgba(125,195,255,.14)">' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>' + _dishEsc(x.name) + '</b>' +
      (x.memberOnly ? '<span class="pill mid">只有金卡黑金能点</span>' : '') +
      (!x.active ? '<span class="pill warn">停卖中</span>' : !x.available ? '<span class="pill warn">有菜没在卖，先卖不了</span>' : '<span class="pill">开卖中</span>') +
      '<span style="margin-left:auto;font-weight:800">¥' + x.price + ' <span style="color:var(--mut);font-weight:700">单买 ¥' + x.sumPrice + '，省 ¥' + x.save + '</span></span></div>' +
      '<div style="font-size:12.5px;font-weight:700;margin-top:4px">' +
      x.items.map(function (it) { return _dishEsc(it.name) + (it.qty > 1 ? ' ×' + it.qty : ''); }).join(' + ') +
      ' · 每份食材钱 ¥' + x.unitCost + '，卖一份剩 ¥' + x.unitMargin +
      ' · 今日卖出 ' + x.soldToday + ' 份、进账 ¥' + x.revToday.toLocaleString() +
      ' · 一共卖了 ' + x.soldTotal + ' 份</div>' + btns + '</div>';
  }).join('');
  if (!rows) rows = '<div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有套餐。把一道招牌菜和一道走量的菜搭在一起卖，客人省一点，店里多卖一份。</div>';
  var form = '';
  if (interactive) {
    var excl = _dishMemberOnlyIds(st);
    var pickIds = st.menu.slice();
    excl.forEach(function (id) { if (pickIds.indexOf(id) < 0) pickIds.push(id); });
    var boxes = pickIds.map(function (id) {
      var d = dishById(id);
      if (!d || _dishRestrictedInfo(d, day)) return '';
      return '<label style="font-size:12.5px;font-weight:700;margin-right:10px;white-space:nowrap"><input type="checkbox" data-dui-combo-dish value="' + _dishEsc(d.id) + '"> ' +
        _dishEsc(d.name) + ' ¥' + d.price + (excl.indexOf(d.id) >= 0 ? '（专享）' : '') + '</label>';
    }).join('');
    form = '<div style="margin-top:10px;padding:8px;background:rgba(10,20,36,.35);border-radius:8px">' +
      '<div style="font-size:12.5px;font-weight:800;margin-bottom:6px">搭一个新套餐（挑 2–4 道菜）</div>' +
      '<div style="margin-bottom:6px">' + boxes + '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<input data-dui-combo-name placeholder="套餐名字，比如：双人招牌套餐" maxlength="16" style="flex:1;min-width:160px;padding:7px 9px;font-size:13px">' +
      '<label style="font-size:12.5px;font-weight:700">套餐价 ¥<input data-dui-combo-new-price type="number" placeholder="不填按八五折" min="1" style="width:110px;padding:7px 6px;font-size:13px"></label>' +
      '<button class="actBtn" data-dish-act="combo-create">摆上菜单</button></div>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">套餐价得比单买便宜，又不能低过单买的六成；搭了金卡黑金专享菜的套餐，只有金卡黑金能点。</div></div>';
  }
  return rows + form;
}
function dishSeasonHTML(interactive) {
  var v = dishSeasonView();
  var head = '<div style="font-size:12.5px;font-weight:800;margin-bottom:6px">现在是' + v.seasonLabel + '季，离入' + v.nextLabel + '还有 ' + v.daysToNext + ' 天。' +
    (v.pending ? '已经换季了，菜单还没跟上。' : '') +
    '应季的菜这阵子更好卖，正过季的会明显慢下来。</div>';
  var cards = v.menus.map(function (m) {
    var btns = '';
    if (interactive) {
      btns = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">' +
        '<button class="actBtn" data-dish-act="season-save" data-season="' + m.key + '">把现在的菜单存成' + m.menuLabel + '</button>' +
        (m.key === v.season ? '<button class="actBtn" data-dish-act="season-rotate">一键换成' + m.menuLabel + '</button>' : '') + '</div>';
    }
    return '<div style="padding:8px 0;border-top:1px solid rgba(125,195,255,.14)">' +
      '<b>' + m.menuLabel + '</b>' + (m.key === v.season ? ' <span class="pill">正是这一季</span>' : '') +
      '<span style="font-size:12.5px;font-weight:700"> · ' + (m.count ? m.count + ' 道：' + m.names.map(_dishEsc).join('、') : '还没存过') + '</span>' + btns + '</div>';
  }).join('');
  var tagRows = '';
  if (interactive && v.onMenu.length) {
    tagRows = '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800;margin-bottom:4px">每道菜适合哪个季节</div>' +
      v.onMenu.map(function (r) {
        var opts = '<option value="">四季都行</option>' + DISH_SEASONS.map(function (s) {
          return '<option value="' + s.key + '"' + (r.seasonTag === s.key ? ' selected' : '') + '>' + s.label + '季的菜</option>';
        }).join('');
        return '<div class="kvR"><span>' + _dishEsc(r.name) + (r.memberOnly ? '（金卡黑金专享）' : '') + '</span><b>' +
          '<select data-dui-season-tag style="padding:6px;font-size:13px">' + opts + '</select> ' +
          '<button class="actBtn" data-dish-act="season-tag" data-dish-id="' + _dishEsc(r.dishId) + '">就这么定</button></b></div>';
      }).join('') + '</div>';
  }
  return head + cards + tagRows;
}
function dishPanelHTML() {
  return '<div data-dish-panel>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>菜品研发组</h4>' + dishTeamHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>选题池</h4>' + dishTopicsHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>在研与试卖</h4>' + dishPipelineHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>黑金试吃与新菜上市</h4>' + dishTastingHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>菜单搭配</h4>' + dishMatrixHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>价位摆得匀不匀</h4>' + dishPriceBandsHTML(false) + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>套餐</h4>' + dishComboHTML(false) + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>四季菜单</h4>' + dishSeasonHTML(false) + '</div>' +
    '<div class="miniCard glass"><h4>菜品库</h4>' + dishLibraryHTML() + '</div></div>';
}
/* 门店详情「本店菜单」卡（稿 §9）：本店今日各菜销量前五 + 限量/售罄标记 */
function dishStoreMenuHTML(store) {
  var st = dishState();
  /* v2.2 操作入口：从门店菜单卡直达运营中心菜品研发（dish-ui.js 的 dishUIGoWorkbench，
   * 未拼入时按钮不做任何事，不报错）。v2.22 单菜按钮走本文件的 dishStoreOpClick，
   * 手机端（只加载 dishes.js）同样能点。 */
  var goBtn = '<div style="margin-top:8px"><button class="actBtn" onclick="if(typeof dishUIGoWorkbench===\'function\')dishUIGoWorkbench()">去研发新菜</button></div>';
  if (!store) return '';
  var day = dishNowDay();
  var paid = dishStorePaidToday(store);
  var alloc = paid > 0 ? dishAttributeStoreDay(st, store, paid, day) : {};
  var all = st.menu.map(function (mid) { return dishById(mid); }).filter(Boolean)
    .map(function (d) {
      var e = _dishStoreEntry(st, store.id, d.id, false);
      return { d: d, e: e, off: !!(e && e.off), sold: alloc[d.id] || 0 };
    });
  /* 专享菜不在菜单上，但这家店照常卖给金卡黑金，摆在菜单下面 */
  var exclRows = _dishMemberOnlyDishes(st).map(function (d) {
    return '<div style="padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.08)">' +
      '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b>' + _dishEsc(d.name) + '</b>' +
      ' <span class="pill mid">金卡黑金专享</span>' +
      (d.limited ? ' <span class="pill mid">限量</span>' : '') +
      (st._soldout[d.id] ? ' <span class="pill warn">今日售罄</span>' : '') +
      '<span style="margin-left:auto;font-weight:800">' + (alloc[d.id] || 0) + ' 份 · ¥' + d.price + '</span></div>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">只有金卡和黑金会员能点，不占菜单位子，去会员运营里换菜。</div></div>';
  }).join('');
  /* v2.27 试吃菜不在菜单上，但这家店照常卖给黑金会员，摆在下面 */
  var tasteRows = _dishRestrictedDishes(st, day).filter(function (d) {
    var i = _dishRestrictedInfo(d, day); return i && i.kind === 'tasting';
  }).map(function (d) {
    var info = _dishRestrictedInfo(d, day);
    return '<div style="padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.08)">' +
      '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b>' + _dishEsc(d.name) + '</b>' +
      ' <span class="pill mid">黑金试吃中</span>' +
      (d.limited ? ' <span class="pill mid">限量</span>' : '') +
      (st._soldout[d.id] ? ' <span class="pill warn">今日售罄</span>' : '') +
      '<span style="margin-left:auto;font-weight:800">' + (alloc[d.id] || 0) + ' 份 · ¥' + info.price + '</span></div>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">新菜先给黑金会员尝，只有黑金能点，不占菜单位子。</div></div>';
  }).join('');
  /* v2.32 套餐摆在本店菜单下面，今日卖出几份照实显示 */
  var comboRows = dishComboView().filter(function (x) {
    var combo = dishComboById(x.id);
    return combo && _dishComboAvailable(st, combo, store.id, day);
  }).map(function (x) {
    return '<div style="padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.08)">' +
      '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b>' + _dishEsc(x.name) + '</b>' +
      ' <span class="pill">套餐</span>' + (x.memberOnly ? ' <span class="pill mid">只有金卡黑金能点</span>' : '') +
      '<span style="margin-left:auto;font-weight:800">' + (alloc[x.id] || 0) + ' 份 · ¥' + x.price + '</span></div>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">' +
      x.items.map(function (it) { return _dishEsc(it.name); }).join(' + ') + '，单买 ¥' + x.sumPrice + '，套餐省 ¥' + x.save + '。</div></div>';
  }).join('');
  if (!all.length && !exclRows && !tasteRows && !comboRows) return '<div data-dish-store-menu="' + _dishEsc(store.id) + '"><div style="font-size:12.5px;color:var(--mut);font-weight:700">本店菜单还没有菜。</div>' + goBtn + '</div>';
  var onSale = all.filter(function (r) { return !r.off; }).sort(function (a, b) { return b.sold - a.sold; });
  var top = onSale.slice(0, 5), rest = onSale.slice(5).concat(all.filter(function (r) { return r.off; }));
  function btn(r, op, label) {
    return '<button class="actBtn" style="min-height:44px;padding:6px 10px;margin:2px 2px 2px 0" data-dish-store="' + _dishEsc(store.id) + '" data-dish-id="' + _dishEsc(r.d.id) + '" data-dish-op="' + op + '" onclick="dishStoreOpClick(this)">' + label + '</button>';
  }
  function rowHTML(r) {
    var base = dishStoreBasePrice(st, store.id, r.d);
    var eff = dishStorePrice(st, store.id, r.d, day);
    var promoOn = _dishPromoActive(r.e, day);
    var badges = '';
    if (r.e && r.e.hero && !r.off) badges += ' <span class="pill">本店招牌</span>';
    if (promoOn) badges += ' <span class="pill mid">8 折到第 ' + r.e.promo.untilDay + ' 天</span>';
    if (r.off) badges += ' <span class="pill warn">本店已下架</span>';
    var restr = _dishRestrictedInfo(r.d, day);
    if (restr && restr.kind === 'presale') badges += ' <span class="pill mid">金卡黑金先尝</span>';
    if (r.d.limited && !r.off) badges += ' <span class="pill mid">限量</span>';
    if (st._soldout[r.d.id] && !r.off) badges += ' <span class="pill warn">今日售罄</span>';
    var priceTxt = '¥' + eff + (promoOn ? ' <span style="color:var(--mut)">原 ¥' + base + '</span>' : '') +
      (base !== r.d.price ? ' <span style="color:var(--mut)">其他店 ¥' + r.d.price + '</span>' : '');
    var btns = btn(r, 'price-1', '降 ¥1') + btn(r, 'price+1', '涨 ¥1') + btn(r, 'price-10', '降一成') + btn(r, 'price+10', '涨一成') +
      (base !== r.d.price ? btn(r, 'price-reset', '恢复全网价') : '');
    if (r.off) btns += btn(r, 'on', '重新上架');
    else {
      btns += (r.e && r.e.hero) ? btn(r, 'hero-off', '撤下招牌') : btn(r, 'hero', '设为招牌');
      btns += btn(r, 'promo', promoOn ? '折扣中' : '8 折清仓');
      btns += btn(r, 'off', '本店下架');
    }
    return '<div style="padding:7px 0;border-bottom:1px dashed rgba(255,255,255,.08)">' +
      '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b>' + _dishEsc(r.d.name) + '</b>' + badges +
      '<span style="margin-left:auto;font-weight:800">' + (r.off ? '—' : r.sold + ' 份') + ' · ' + priceTxt + '</span></div>' +
      '<div style="margin-top:4px">' + btns + '</div></div>';
  }
  var html = '<div data-dish-store-menu="' + _dishEsc(store.id) + '">' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-bottom:2px">点菜下面的按钮，只改这一家店，其他店照常。</div>' +
    top.map(rowHTML).join('');
  if (rest.length) {
    html += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800;padding:10px 0">本店其他菜品（' + rest.length + ' 道）</summary>' + rest.map(rowHTML).join('') + '</details>';
  }
  return html + exclRows + tasteRows + comboRows + goBtn + '</div>';
}

/* ================= 全局命名空间 + GAME.sel / GAME.mut 扩展（稿 §2） ================= */
var DISHES = {
  PARAM: { MENU_SLOTS: DISH_MENU_SLOTS, CAT_MAX: DISH_CAT_MAX, CYCLE: [DISH_CYCLE_MIN, DISH_CYCLE_MAX], BUDGET: [DISH_BUDGET_MIN, DISH_BUDGET_MAX] },
  state: dishState, restore: dishRestore, byId: dishById,
  team: function () { return dishState().team; },
  topics: dishBuildTopics, topicBonus: dishTopicBonus,
  qualityFormula: dishQualityFormula, qaReview: function (id) { var d = dishById(id); return d ? dishQaReview(dishState(), d) : null; },
  startResearch: dishStartResearch, finishResearch: dishFinishResearch, rework: dishRework, rectify: dishRectify,
  startTrial: dishStartTrial, stopTrial: dishStopTrial, trialReport: dishTrialReport, trialDecide: dishTrialDecide,
  setPrice: dishSetPrice, launch: dishLaunch, retire: dishRetire, followRival: dishFollowRival,
  storePriceOf: dishStorePriceOf, storeOpPreview: dishStoreOpPreview, storeOp: dishStoreOpDo, storeOpClick: dishStoreOpClick,
  imitationScan: dishImitationScan,
  unitCost: dishUnitCost, costRate: dishCostRate, servingsLeft: function (id) { var d = dishById(id); return d ? dishServingsLeft(dishState(), d) : 0; },
  stockUseOf: function (inv) { return dishStockUseOf(dishState(), inv); },
  stockAdd: dishStockAdd,
  urgentBuy: dishUrgentBuy,
  menuFactor: dishMenuFactor, takeFoodDeltaC: dishTakeFoodDeltaC,
  memberOnlyDishes: function () { return _dishMemberOnlyDishes(dishState()); },
  tastingRework: dishTastingRework,
  tastingHTML: dishTastingHTML,
  memberEligibleShare: _dishMemberEligibleShare,
  attributeStoreDay: function (store, paid, day) { return dishAttributeStoreDay(dishState(), store, paid, day == null ? dishNowDay() : day); },
  dayTick: dishDayTick,
  menuMatrix: dishMenuMatrix, priceBands: dishPriceBands,
  comboCreate: dishComboCreate, comboSetPrice: dishComboSetPrice, comboToggle: dishComboToggle,
  comboRemove: dishComboRemove, comboView: dishComboView, comboById: dishComboById,
  seasonOfDay: dishSeasonOfDay, seasonView: dishSeasonView, setSeasonTag: dishSetSeasonTag,
  seasonMenuSave: dishSeasonMenuSave, seasonRotate: dishSeasonRotate,
  matrixHTML: dishMatrixHTML, priceBandsHTML: dishPriceBandsHTML,
  comboHTML: dishComboHTML, seasonHTML: dishSeasonHTML,
  panelHTML: dishPanelHTML, teamHTML: dishTeamHTML, topicsHTML: dishTopicsHTML,
  pipelineHTML: dishPipelineHTML, libraryHTML: dishLibraryHTML,
  trialReportHTML: dishTrialReportHTML, storeMenuHTML: dishStoreMenuHTML,
};
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.dishById = function (id) { return dishById(id); };
    GAME.sel.dishMenuList = function () { var st = dishState(); return st.menu.map(function (mid) { return dishById(mid); }).filter(Boolean); };
    GAME.sel.dishMenuFactor = function (store, day) { return dishMenuFactor(store, day == null ? dishNowDay() : day); };
    GAME.sel.dishMenuVer = function () { return dishState().menuVer; };
    GAME.sel.dishHotList = function () { return dishState().library.filter(function (d) { return d.stage === '爆款'; }); };
    GAME.sel.dishTrialReport = function (id) { return dishTrialReport(id); };
    GAME.sel.dishUnitCost = function (id) { var d = dishById(id); return d ? dishUnitCost(d, dishNowDay()) : 0; };
    GAME.sel.dishStockUse = function (inv) { return dishStockUseOf(dishState(), inv); };
    GAME.sel.dishStorePrice = function (storeId, dishId) { return dishStorePriceOf(storeId, dishId); };
    GAME.sel.dishMemberOnlyList = function () { return _dishMemberOnlyDishes(dishState()); };
    GAME.sel.dishMenuMatrix = function () { return dishMenuMatrix(); };
    GAME.sel.dishPriceBands = function () { return dishPriceBands(); };
    GAME.sel.dishCombos = function () { return dishComboView(); };
    GAME.sel.dishSeason = function () { return dishSeasonView(); };
    GAME.mut.dishes = {
      startResearch: function (opts) { var d = dishStartResearch(opts); if (d) { try { GAME._bump(); GAME.emit('dishes', { type: 'startResearch', id: d.id }); } catch (e) {} } return d; },
      finishResearch: function (id) { var d = dishById(id); return d ? dishFinishResearch(d) : null; },
      startTrial: function (id, opts) { var t = dishStartTrial(id, opts); if (t) { try { GAME._bump(); GAME.emit('dishes', { type: 'startTrial', id: id }); } catch (e) {} } return t; },
      stopTrial: function (id) { return dishStopTrial(id); },
      trialDecide: function (id, action, opts) { return dishTrialDecide(id, action, opts); },
      rework: function (id) { return dishRework(id); },
      rectify: function (id) { return dishRectify(id); },
      setPrice: function (id, price) { return dishSetPrice(id, price); },
      launch: function (id, opts) { var d = dishLaunch(id, opts); if (d) { try { GAME._bump(); GAME.emit('dishes', { type: 'launch', id: id }); } catch (e) {} } return d; },
      retire: function (id) { return dishRetire(id); },
      urgentBuy: function (inv, qty) { return dishUrgentBuy(inv, qty); },
      stockAdd: function (inv, qty) { return dishStockAdd(inv, qty); }, // ②I 增量入口：既有补货到货后由拼接方调用
      followRival: function (hitId) { return dishFollowRival(hitId); }, // 二期守卫：一期恒 null
      storeOp: function (storeId, dishId, op) { return dishStoreOpDo(storeId, dishId, op); }, // v2.22 单菜经营
      storeOpPreview: function (storeId, dishId, op) { return dishStoreOpPreview(storeId, dishId, op); },
      tastingRework: function (id) { return dishTastingRework(id); },
      comboCreate: function (opts) { var r = dishComboCreate(opts); if (r.ok) { try { GAME._bump(); GAME.emit('dishes', { type: 'comboCreate', id: r.combo.id }); } catch (e) {} } return r; },
      comboSetPrice: function (id, price) { return dishComboSetPrice(id, price); },
      comboToggle: function (id) { return dishComboToggle(id); },
      comboRemove: function (id) { return dishComboRemove(id); },
      setSeasonTag: function (id, tag) { return dishSetSeasonTag(id, tag); },
      seasonMenuSave: function (season) { return dishSeasonMenuSave(season); },
      seasonRotate: function (opts) { var r = dishSeasonRotate(opts); if (r.ok) { try { GAME._bump(); GAME.emit('dishes', { type: 'seasonRotate', season: r.season }); } catch (e) {} } return r; },
    };
  }
} catch (e) {}
/* 日推进订阅：GAME 的 time 事件在 advanceDays / advanceMinutes / gDay 赋值时都会发，
 * dishDayTick 内部按 st._day 去重，同一天只跑一次（稿 §8.4，挂 SIM 日界同层）。 */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { dishDayTick(p && typeof p.day === 'number' ? p.day : dishNowDay()); } catch (e) {} });
  }
} catch (e) {}
DISH_READY = true; // 本文件全部执行完（常量与函数都已赋值），守卫从此放行
