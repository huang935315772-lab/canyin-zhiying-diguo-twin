/* ================= SIM V2 阶段 3 · 员工 Agent（employee/emp3.js） =================
 * 规格：sandbox/SIMV2-STAGE3-SPEC.md（§0–§10）。本文件是阶段 3 唯一新业务模块。
 * 拼接顺序（sandbox/employee/EMP3-SPLICE.md）：store.js → ledger.js →
 * customers.js → rivals.js → dishes.js → delivery.js → cust2.js → emp3.js →
 * sim.js → life.js。
 * 拼接方必须连同本文件顶部常量区一起拼（常量是函数的一部分，漏拼即 ReferenceError）。
 *
 * 口径总纲（规格 §2）：
 * - 岗位个体：详细店按 staff 生成（店长 1 + 厨师 max(1,round(staff×0.3)) +
 *   收银 max(1,round(staff×0.15)) + 其余服务员，和恒等于 staff）；技能 / 疲劳
 *   由员工 RNG 流（hash(SIM.seed, storeId, seq) 派生 mulberry32）取数；
 *   不进 EMP 花名册，不进总部人力口径，不另算人工（仍走 settleDay 的 laborC）。
 * - 因果出餐：cookMin = clamp(round1(8 × skillF × fatigueF × kitchenPrepF), 3, 18)，
 *   skillF = clamp(1.30 − 0.006×skill, 0.70, 1.10)，fatigueF = 1 + 0.008×fatigue；
 *   派单分数 skill − 0.5×fatigue 取最高，平分取 seq 最小，每厨师最多 2 单；
 *   fulfilMin = queueWaitMin + cookMin；fulfilMin ≥ 16 才发 store.kitchen.slow。
 * - 疲劳：厨师每单 +2.0、服务员 +0.5、收银 +0.3，上限 100；resting 每 5 分钟
 *   切片 −6（−1.2/分钟），日界过夜 −40；idle 待命不恢复；轮休 70 进 / 30 出
 *   （回滞区间），召回 +5；当前单做完且有别的厨师可顶时才转 resting。
 * - 店长目标规划：三目标（keepCook/cutLost/clearBacklog）按效用选，每小时一步，
 *   步骤逐个成 emp.act（Tier B）；步骤的真实效果就是步骤文字写的动作
 *   （轮休 / 召回 / 改派单），不直接改 health；同一目标效用连续 2 小时达本目标
 *   阈值即升级（emp.escalate，Tier A；EMP3_ESCALATE_U 分目标 0.50），24 小时内
 *   同一目标不重复升级。
 * - 区域经理：升级队列优先，其次真信号打分
 *   score = 0.5×max(0,75−health) + 30×max(0,lostRate−0.12) + (有升级?10:0)；
 *   pct 由 revHist 近 3 日 / 前 3 日均营收算真值；A/B/C 步骤表与效果数与 life.js
 *   现行值一字相同，步骤逐个成 emp.act（Tier A）。
 * - 事件分级：逐单信息只写进已有 cust.order / cust.pay 的 payload（接线在 sim.js，
 *   见 EMP3-HOOKS.md），本文件只发稀疏种：store.kitchen.slow / emp.rest.* /
 *   emp.act / emp.plan.*（店长 Tier B）/ emp.escalate / emp.daySummary /
 *   store.health.drop / fin.daySummary（Tier A）。逐单事件零新增。
 * - RNG：运行时不再取数（派单、轮休、目标选择全是确定性比较，无随机项）；
 *   本文件禁 Math.random / Date.now。
 * - 存档 format 仍为 1；老存档读入由 emp3Ensure() 懒种子补齐，不得丢档；
 *   sim2.emp3 随 GAME.state.sim2 整体克隆进存档，不另起保存字段。
 * - 店员满意度（v2.75）：个体 satisfaction 随个体进存档，生成时按
 *   (SIM.seed, storeId, seq) 确定性种子取 68–77 分（整店平均必在
 *   65–80 寻常区间内，开局来客零变化）；老档缺字段由 emp3EnsureStore
 *   按同一种子幂等补齐，已有记录不动。日界按当日疲劳与缺编向
 *   负荷对应的分数漂移（过劳/缺人顶班靠向低分，单日最多掉 2 分；
 *   寻常日子向 72 分慢慢回），休息中被提前召回当场 −2 分。店员
 *   满意度跌到 35 分及以下
 *   当晚走人（店长除外、每店每天至多走 1 人），排班出现真实缺口；
 *   来客那一截仍只走 talent.js staffServiceFactor 一个出口，人走
 *   了影响的是人手，不再另乘来客。
 * - 班次（v2.22）：个体 shift ∈ 'early'（早班）/ 'late'（晚班），随个体进存档。
 *   店长计早班（开档到店）；其余岗位分配时先补全店人数少的一边，平局补同
 *   岗位人数少的一边，再平局取早班——全店早晚差 ≤1、同岗位差 ≤1（减员后
 *   可暂时偏一两人，下次补人自动往少的一边补）。老档个体缺 shift 时由
 *   emp3EnsureStore 按同一规则幂等补齐（厨师→收银→服务员、seq 升序），
 *   已有班次一律不动。emp3ShiftCounts(storeId) 只读汇总早/晚/总/目标/缺口，
 *   缺口 = 目标 staff − 实际个体数（真实差值，超编记 0）。
 * - 门店招聘（v2.76）：已播种门店有人走后缺口保留，打开单店详情 /
 *   emp3EnsureStore 不再自动补新人；只有新店（无在岗名单）与老档
 *   首次播种补齐编制，编制本身调高时只补调高的那几人。补人走真
 *   招聘：发布招聘（按缺口付发布费，走 GAME.mut.money.spend）→
 *   等 2–3 天候选人到店（日界推进）→ 看岗位/手艺/期望月薪后录用
 *   或放弃；录用付入职培训费（期望月薪一半），新人到岗关闭一个
 *   缺口，头 7 天上手期手艺有效值从七成渐进到十成。缺口期间人手
 *   受压沿用既有传导（在岗厨师少了能同时接的单就少、缺编顶班满
 *   意度目标更低），不另乘来客、不双计。招聘状态挂 sim2.emp3.recruit
 *   随主存档走（format 仍为 1），老档缺失时按在岗名单与编制差推
 *   出缺口，不丢档；每店至多一条在招、候选人与记录都有上限。
 *
 * §2.1 形状之外的机制补充字段（均可序列化，随主存档走；老档缺失时 emp3State() 补齐）：
 *   reassignLeft（店 → 剩余改派单数，clearBacklog 第 2 步置 3）、escStreak
 *   （店:目标 → 效用连续达本目标阈值（EMP3_ESCALATE_U）的小时数）、escCool
 *   （店:目标 → 下次可升级的绝对分钟）、healthLines
 *   （店 → {below75, below70} 穿越回滞状态）、_mgrKeys
 *   （店 → 已跑过的店长节拍键 day*24+hour，防一小时内重复跑）、planSeq（计划序号）。
 * ============================================================================ */

/* ---- §2 参数表（集中放此处一处改数） ---- */
var EMP3_BASE_COOK_MIN = 8;          // 基础菜品时长（分钟，沿用阶段 2 恒值）
var EMP3_SKILL_F_BASE = 1.30;         // 技能系数：1.30 − 0.006 × skill
var EMP3_SKILL_F_PER = 0.006;
var EMP3_SKILL_F_MIN = 0.70;
var EMP3_SKILL_F_MAX = 1.10;
var EMP3_FATIGUE_F_PER = 0.008;       // 疲劳系数：1 + 0.008 × fatigue
var EMP3_COOK_MIN_LO = 3;             // cookMin 下限（分钟）
var EMP3_COOK_MIN_HI = 18;            // cookMin 上限（分钟）
var EMP3_MAX_ORDERS_PER_CHEF = 2;     // 每厨师最多同时 2 单（与 capCook = 厨师数 × 2 自洽）
var EMP3_REST_AT = 70;                // 轮休进：疲劳 ≥70
var EMP3_REST_UNTIL = 30;             // 轮休出：疲劳 ≤30
var EMP3_REST_RECOVER_PER_MIN = 1.2;  // resting 恢复速率（−6 / 5 分钟切片）
var EMP3_OVERNIGHT_RECOVER = 40;      // 日界过夜恢复
var EMP3_FATIGUE_CHEF = 2.0;          // 厨师每完成 1 单疲劳增量
var EMP3_FATIGUE_SERVER = 0.5;        // 服务员每上 1 单疲劳增量
var EMP3_FATIGUE_CASHIER = 0.3;       // 收银每结 1 单疲劳增量
var EMP3_RECALL_FATIGUE = 5;          // 店长召回休息厨师的一次性疲劳代价
var EMP3_SLOW_FULFIL_MIN = 16;        // 慢单线：fulfilMin ≥ 16（与口碑 CUST_IMPACT_SLOW_COOK_MIN 同值）
var EMP3_SKILL_CHEF_LO = 45;          // 厨师技能：45 + floor(rng × 46)（45–90）
var EMP3_SKILL_CHEF_SPAN = 46;
var EMP3_SKILL_MGR_LO = 70;           // 店长技能：70 + floor(rng × 26)（70–95）
var EMP3_SKILL_MGR_SPAN = 26;
var EMP3_SKILL_FRONT_LO = 40;         // 服务员 / 收银技能：40 + floor(rng × 51)（40–90）
var EMP3_SKILL_FRONT_SPAN = 51;
var EMP3_FATIGUE_INIT_LO = 25;        // 疲劳初值：25 + floor(rng × 16)（25–40）
var EMP3_FATIGUE_INIT_SPAN = 16;
var EMP3_GOAL_W = { keepCook: 1.0, cutLost: 1.2, clearBacklog: 0.8 }; // 目标效用权重
var EMP3_GOAL_TIE_ORDER = ['cutLost', 'keepCook', 'clearBacklog']; // 效用平分优先级
var EMP3_GOAL_STEPS = {             // 店长目标 → 步骤（每目标 3 步，第 2 步是动作步）
  keepCook: ['查看后厨排班', '让最累的厨师去休息', '盯住出餐速度'],
  cutLost: ['查看门口排队', '叫回休息的厨师', '优先做等最久的单'],
  clearBacklog: ['清点积压订单', '把后三单派给手最快的厨师', '核对出餐'],
};
var EMP3_ABANDON_RATIO = 0.3;        // 在途计划目标效用 < 最优 × 0.3 即放弃切换
var EMP3_ESCALATE_HOURS = 2;         // 同一目标效用连续 2 小时达线即升级
/* 阶段 5 分目标升级阈值（三个数碰巧都是 0.50，但锚点与量纲各不相同，必须分目标写，
 * 不许写成一个共用常数——以后调其中一个不许牵连另外两个）：
 *   keepCook 0.50 = 出餐均值 8.0 分钟（= 基础制作时长；分布校准：40 档世界日 max p50 0.517，
 *     阈值 0.50 时模拟升级 30 次 / 9 店 / 14 天 = 1.67 次 / 店 / 7 天）；
 *   cutLost 0.50 = 流失率 5%（每 20 位客人走 1 位；语义锚点，低于口碑流失扣分线 12%）；
 *   clearBacklog 0.50 = 等着下锅的单 / 厨师并行数 0.625（语义锚点，低于建计划线 1.5）。
 * cutLost / clearBacklog 自然经营输入恒为 0，不触发是正确的（真实拥堵时的报警器，
 * 不是日常线）——禁止为让它们「也触发」而继续下调阈值或改效用公式。 */
var EMP3_ESCALATE_U = { keepCook: 0.50, cutLost: 0.50, clearBacklog: 0.50 };
var EMP3_ESCALATE_COOLDOWN_MIN = 1440; // 升级后同一目标 24 小时内不重复升级
var EMP3_REASSIGN_COUNT = 3;          // clearBacklog 第 2 步：接下来 3 单改派
var EMP3_PLAN_KEEP_DAYS = 30;         // 店长计划滚动保留天数
var EMP3_REVHIST_DAYS = 7;            // revHist 保留天数
var EMP3_REGIONAL_HEALTH_LINE = 75;   // 区域经理打分：健康线（与 _opsRule 诊断线同值）
var EMP3_LOST_RATE_LINE = 0.12;       // 区域经理打分：流失率线（与口碑流失线同值）
var EMP3_ESCALATION_BONUS = 10;       // 区域经理打分：有待处理升级加分
var EMP3_AGG_FATIGUE_BASE = 25;       // 聚合店班次汇总：avgFatigue = 25 + 50 × loadRatio
var EMP3_AGG_FATIGUE_LOAD = 50;
var EMP3_AGG_FATIGUE_MAX = 90;
/* 店员满意度（v2.75）：初值 68–77 分，整店平均必在来客寻常区间
 * 65–80 内（talent.js STAFF_SERVICE_PARAMS 死区），开局来客零变化。
 * 漂移是向「当日负荷对应的分数」靠、不是天天累扣（忙店厨师天
 * 天累到轮休线是常态，累扣会把正常经营拖成螺旋）：寻常日子靠
 * 向 72 分、每日至多动 0.6 分；当日疲劳 ≥70（累到要轮休）靠向
 * 63 分、≥85（透支）靠向 56 分，缺编顶班目标再低 6 分，过劳/
 * 缺编日单日最多掉 2 分（封顶）。休息中被提前召回 −2。店员
 * （店长除外）满意度 ≤35 分当晚走人，每店每天至多 1 人。 */
var EMP3_SAT_INIT_LO = 68;
var EMP3_SAT_INIT_SPAN = 10;          // 68 + floor(rng × 10) → 68–77
var EMP3_SAT_MIN = 5;
var EMP3_SAT_MAX = 98;
var EMP3_SAT_BASE = 72;               // 寻常日子慢慢回到的分数
var EMP3_SAT_RECOVER_MAX = 0.6;       // 寻常日子每日至多动 0.6 分
var EMP3_SAT_FATIGUE_HI = 85;         // 当日疲劳到此算透支
var EMP3_SAT_FATIGUE_MID = 70;        // 与轮休线 EMP3_REST_AT 同值：累到要轮休
var EMP3_SAT_TARGET_HI = 56;          // 透支日靠向的分数
var EMP3_SAT_TARGET_MID = 63;         // 累到轮休线靠向的分数
var EMP3_SAT_UNDERSTAFFED_DROP = 6;   // 缺编顶班时目标再低这么多
var EMP3_SAT_DRIFT_RATE = 0.25;       // 每日向目标靠的比例
var EMP3_SAT_DAY_DROP_MAX = 2;        // 过劳/缺编日单日最多掉 2 分
var EMP3_SAT_RECALL_DROP = 2;         // 休息中被提前召回
var EMP3_SAT_QUIT_LINE = 35;          // 店员跌到此分及以下当晚走人
var EMP3_SAT_QUIT_PER_DAY = 1;        // 每店每天至多走 1 人
/* 门店招聘（v2.76）：发布费按缺口人数收（厨师难招、贵些），候选人
 * 厨师等 3 天、其余等 2 天到店；每个缺口来 2 位候选人挑；录用付
 * 入职培训费 = 期望月薪一半；候选人到店后等 7 天没录用就去别家；
 * 新人头 7 天上手期，手艺有效值从七成渐进到十成。 */
var EMP3_RECRUIT_FEE_YUAN = { chef: 1200, cashier: 800, server: 800 };
var EMP3_RECRUIT_WAIT_DAYS = { chef: 3, cashier: 2, server: 2 };
var EMP3_RECRUIT_CAND_PER_VAC = 2;
var EMP3_RECRUIT_CAND_WAIT_DAYS = 7;
var EMP3_RECRUIT_RAMP_DAYS = 7;
var EMP3_RECRUIT_RAMP_START = 0.7;
var EMP3_RECRUIT_SALARY_BASE = { chef: 6500, cashier: 4500, server: 4500 };
var EMP3_RECRUIT_LOG_MAX = 12;
var EMP3_RECRUIT_VAC_MAX = 30;        // 一家店最多记这么多缺口
var EMP3_RECRUIT_TARGET_MAX = 200;    // 编制人数清洗上限（残缺档大数不挂死）
/* 缺口顶班加班费（v2.77 因果联动）：缺口持续未补，在岗的
 * 人顶班，按缺口人数×每人每天这么多真扣现金；一家店一天
 * 封顶这么多。只扣现金这一处，不另乘来客——人累招呼慢
 * 已经走满意度那一条链，这里不双计。没缺口一分不扣。 */
var EMP3_OVERTIME_PER_GAP_YUAN = 120;
var EMP3_OVERTIME_STORE_DAY_MAX_YUAN = 600;
var EMP3_READY = false;

/* ---- 运行时缓冲（模块级，不进存档） ---- */
var _emp3Rt = { stateObj: null };

/* ---- 小工具 ---- */
function _emp3Clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function _emp3Round1(v) { return Math.round(v * 10) / 10; }
function _emp3PerfNow() {
  try { if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') return performance.now(); } catch (e) {}
  return 0;
}
function _emp3PerfAdd(ms) {
  if (!ms || !(ms > 0)) return;
  try { if (typeof SIM !== 'undefined' && SIM && SIM._perf) SIM._perf.emp3Ms = (SIM._perf.emp3Ms || 0) + ms; } catch (e) {}
}
function _emp3Day() {
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number') return SIM.day; } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time && typeof GAME.state.time.day === 'number') return GAME.state.time.day; } catch (e) {}
  return -1;
}
function _emp3Min() {
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.min === 'number') return SIM.min; } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time && typeof GAME.state.time.min === 'number') return GAME.state.time.min; } catch (e) {}
  return 0;
}
function _emp3AbsMin() { var d = _emp3Day(); return d * 1440 + _emp3Min(); }

/* ---- RNG：同款 mulberry32 + 字符串 hash（只用于生成时取数，运行时不取数） ---- */
function _emp3Hash(s) {
  var h = 2166136261 >>> 0;
  s = String(s);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function _emp3Rng(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- 事件通道：Tier B 走 SIM._evB，Tier A 直接写 EVLOG.record（显式 day/min） ---- */
function _emp3EvB(kind, storeId, payload, causeSeq) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM._evB === 'function') return SIM._evB(kind, storeId, payload || {}, causeSeq || 0);
  } catch (e) {}
  return null;
}
function _emp3EvA(kind, storeId, payload, causeSeq, day, min) {
  try {
    if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.record === 'function') {
      return EVLOG.record({
        seq: 0,
        day: (typeof day === 'number') ? day : _emp3Day(),
        min: (typeof min === 'number') ? min : _emp3Min(),
        kind: kind, actor: 'SIM', storeId: (storeId == null ? null : storeId),
        payload: payload || {}, causeSeq: causeSeq || 0,
      });
    }
  } catch (e) {}
  return null;
}

/* ---- 状态访问：sim2.emp3 懒种子（只填缺失字段，不覆盖已有值） ---- */
function _emp3Sim2() {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM._sim2 === 'function') return SIM._sim2();
  } catch (e) {}
  return null;
}
function _emp3Blank() {
  return {
    seeded: false, rngState: 0, staff: {}, plans: [], escalations: [], dayStats: {},
    revHist: {}, daySummaryDone: -1, agg: {}, _day: -1, planSeq: 0,
    reassignLeft: {}, escStreak: {}, escCool: {}, healthLines: {}, _mgrKeys: {},
    _finSummaryDay: -1,
    recruit: { seq: 0, stores: {} },
  };
}
function emp3State() {
  var s2 = _emp3Sim2();
  if (!s2) return null;
  if (!s2.emp3 || typeof s2.emp3 !== 'object') s2.emp3 = _emp3Blank();
  else {
    var e = s2.emp3;
    if (!e.staff || typeof e.staff !== 'object') e.staff = {};
    if (!Array.isArray(e.plans)) e.plans = [];
    if (!Array.isArray(e.escalations)) e.escalations = [];
    if (!e.dayStats || typeof e.dayStats !== 'object') e.dayStats = {};
    if (!e.revHist || typeof e.revHist !== 'object') e.revHist = {};
    if (typeof e.daySummaryDone !== 'number') e.daySummaryDone = -1;
    if (!e.agg || typeof e.agg !== 'object') e.agg = {};
    if (typeof e._day !== 'number') e._day = -1;
    if (typeof e.planSeq !== 'number') e.planSeq = 0;
    if (!e.reassignLeft || typeof e.reassignLeft !== 'object') e.reassignLeft = {};
    if (!e.escStreak || typeof e.escStreak !== 'object') e.escStreak = {};
    if (!e.escCool || typeof e.escCool !== 'object') e.escCool = {};
    if (!e.healthLines || typeof e.healthLines !== 'object') e.healthLines = {};
    if (!e._mgrKeys || typeof e._mgrKeys !== 'object') e._mgrKeys = {};
    if (typeof e._finSummaryDay !== 'number') e._finSummaryDay = -1;
    if (typeof e.seeded !== 'boolean') e.seeded = false;
    if (typeof e.rngState !== 'number') e.rngState = 0;
    /* 招聘（v2.76）：老档没有这一块时补空形状，缺口由在岗名单与
     * 编制的差推出（见 _recruitReconcile），不丢档、不凭空补人。 */
    if (!e.recruit || typeof e.recruit !== 'object') e.recruit = { seq: 0, stores: {} };
    if (typeof e.recruit.seq !== 'number' || !isFinite(e.recruit.seq) || e.recruit.seq < 0) e.recruit.seq = 0;
    else e.recruit.seq = Math.floor(e.recruit.seq);
    if (!e.recruit.stores || typeof e.recruit.stores !== 'object') e.recruit.stores = {};
  }
  return s2.emp3;
}
function emp3ResetRng() {
  /* 员工流按 (SIM.seed, storeId, seq) 重派生，无持久流状态；SIM.setSeed() 后无需清理。 */
}
function emp3ResetRuntime(opts) {
  var e3 = null;
  try { e3 = emp3State(); } catch (e) {}
  if (!e3) return;
  /* 进行中计划移除（已完成 / 已放弃的留作历史），升级队列清空；引用不重新赋值 */
  for (var i = e3.plans.length - 1; i >= 0; i--) {
    if (e3.plans[i].status === '进行中') e3.plans.splice(i, 1);
  }
  e3.escalations.length = 0;
  e3.daySummaryDone = -1; e3._day = -1; e3._mgrKeys = {};
  e3._finSummaryDay = -1;
  e3.reassignLeft = {}; e3.escStreak = {}; e3.escCool = {};
  /* 读档路径（opts.keepDayStats）不洗当日统计与营收历史：_saveRestoreSim 在
   * sim2 已恢复后调 SIM.reset()，旧实现这里把 11:00 前攒的 dayStats/revHist
   * 全清，读档后即刻 cookN=0、当日数从零重算。新开局/种子重建仍走全清。 */
  if (!opts || !opts.keepDayStats) {
    e3.dayStats = {}; e3.revHist = {};
  }
}

/* ---- 读档清理：SIM.flows 不进存档，读档后在途订单消失，但厨师/服务员的
 * activeOrders 与 cooking/serving 状态随 sim2 恢复——无人会完成这些单，
 * 厨师永久占位（activeOrders 卡满 2，永不接新单；疲劳冻结）。读档路径
 * （_saveRestoreSim 在 SIM.reset() 之后，flows 已清空）调一次：按 flows
 * 现有在途单反查仍被引用的员工，未被引用的 activeOrders 清零、回 idle。
 * 恢复路径上 flows 为空，故实测中全部清零；保留反查是为了该函数在别处
 * 调用时也不误清真正在途的单。返回清零人数。 */
function emp3ClearOrphanedOrders() {
  var e3 = null;
  try { e3 = emp3State(); } catch (e) {}
  if (!e3 || !e3.seeded) return 0;
  var live = {};
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.flows) {
      for (var sid in SIM.flows) {
        var f = SIM.flows[sid];
        var cs = f && f.customers;
        if (!cs) continue;
        for (var i = 0; i < cs.length; i++) {
          var c = cs[i];
          if (!c || c.state === 'left') continue;
          if (c._emp3ChefId) live[c._emp3ChefId] = true;
          if (c._emp3ServerId) live[c._emp3ServerId] = true;
        }
      }
    }
  } catch (e) {}
  var cleared = 0;
  for (var storeId in e3.staff) {
    var list = e3.staff[storeId];
    if (!Array.isArray(list)) continue;
    for (var j = 0; j < list.length; j++) {
      var em = list[j];
      if (!em || !(em.activeOrders > 0)) continue;
      if (live[em.id]) continue;
      em.activeOrders = 0;
      if (em.state === 'cooking' || em.state === 'serving') em.state = 'idle';
      cleared++;
    }
  }
  return cleared;
}

/* ---- 门店表访问 ---- */
function _emp3Stores() {
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.data && typeof SIM.data.stores === 'function') {
      var l = SIM.data.stores();
      if (Array.isArray(l)) return l;
    }
  } catch (e) {}
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && Array.isArray(GAME.state.stores.list)) return GAME.state.stores.list;
  } catch (e) {}
  return [];
}
function _emp3StoreById(id) {
  var list = _emp3Stores();
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
  return null;
}
function _emp3StaffOf(storeId) {
  var e3 = emp3State();
  if (!e3) return null;
  var l = e3.staff[storeId];
  return Array.isArray(l) ? l : null;
}
function _emp3FindEmp(storeId, empId) {
  var l = _emp3StaffOf(storeId);
  if (!l) return null;
  for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === empId) return l[i];
  return null;
}

/* ---- §2.2 生成规则 ---- */
function _emp3RoleName(role) {
  return role === 'chef' ? '厨师' : role === 'server' ? '服务员' : role === 'cashier' ? '收银' : '店长';
}
function _emp3Seed() {
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.seed === 'number') return SIM.seed >>> 0; } catch (e) {}
  return 0;
}
/* ---- 班次（v2.22）：shift 'early' 早班 / 'late' 晚班，规则见文件头 ---- */
function _emp3ShiftValid(v) { return v === 'early' || v === 'late'; }
function _emp3ShiftState(list) {
  var st = {
    early: 0, late: 0, hasManager: false,
    byRole: {
      manager: { early: 0, late: 0 }, chef: { early: 0, late: 0 },
      cashier: { early: 0, late: 0 }, server: { early: 0, late: 0 },
    },
  };
  for (var i = 0; i < list.length; i++) {
    var e = list[i];
    if (!e) continue;
    if (e.role === 'manager') st.hasManager = true;
    if (!_emp3ShiftValid(e.shift)) continue;
    st[e.shift]++;
    if (st.byRole[e.role]) st.byRole[e.role][e.shift]++;
  }
  return st;
}
function _emp3ShiftNote(st, role, shift) {
  st[shift]++;
  if (st.byRole[role]) st.byRole[role][shift]++;
}
/* 选班：全店少的一边 → 同岗位少的一边 → 早班。确定性，无随机。 */
function _emp3PickShift(st, role) {
  if (st.early !== st.late) return st.early < st.late ? 'early' : 'late';
  var r = st.byRole[role] || { early: 0, late: 0 };
  if (r.early !== r.late) return r.early < r.late ? 'early' : 'late';
  return 'early';
}
/* 老档补齐：缺 shift 的个体按厨师→收银→服务员、seq 升序补（与新建顺序一致，
 * 故整店老档补出的排班与新店生成逐人相同）；店长先计早班；已有班次不动。
 * 幂等：全部有班次时零改动。st 为调用方持有的计数，补齐后同步更新。 */
function _emp3BackfillShifts(list, st) {
  var i, e;
  for (i = 0; i < list.length; i++) {
    e = list[i];
    if (e && e.role === 'manager' && !_emp3ShiftValid(e.shift)) {
      e.shift = 'early';
      _emp3ShiftNote(st, 'manager', 'early');
    }
  }
  var order = { chef: 0, cashier: 1, server: 2, manager: 3 };
  var missing = [];
  for (i = 0; i < list.length; i++) {
    e = list[i];
    if (e && !_emp3ShiftValid(e.shift)) missing.push(e);
  }
  missing.sort(function (a, b) {
    var d = (order[a.role] != null ? order[a.role] : 9) - (order[b.role] != null ? order[b.role] : 9);
    if (d) return d;
    d = (a.seq || 0) - (b.seq || 0);
    if (d) return d;
    return String(a.id) < String(b.id) ? -1 : 1;
  });
  for (i = 0; i < missing.length; i++) {
    e = missing[i];
    e.shift = _emp3PickShift(st, e.role);
    _emp3ShiftNote(st, e.role, e.shift);
  }
}
/* 只读汇总：该店早班/晚班/在岗总人数/目标人数/缺口。个体还没生成（emp3
 * 未就绪或该店无个体）返回 null，调用方显示空态，不得估算。目标人数取
 * 门店 staff（无此字段时以实际人数为目标，缺口 0）；缺口为真实差值。 */
function emp3ShiftCounts(storeId) {
  var e3 = emp3State();
  if (!e3 || storeId == null) return null;
  var list = e3.staff[storeId];
  if (!Array.isArray(list) || !list.length) return null;
  var early = 0, late = 0;
  for (var i = 0; i < list.length; i++) {
    if (list[i] && list[i].shift === 'early') early++;
    else if (list[i] && list[i].shift === 'late') late++;
  }
  var store = _emp3StoreById(storeId);
  var target = (store && typeof store.staff === 'number' && store.staff > 0)
    ? Math.floor(store.staff) : list.length;
  return {
    storeId: storeId, early: early, late: late, total: list.length,
    target: target, gap: Math.max(0, target - list.length),
  };
}

/* ---- 店员满意度（v2.75）----
 * 初值只由 (SIM.seed, storeId, seq) 决定，与技能/疲劳的取数流分开
 * 派生：老档补齐与新生成逐人同值，且不挪动既有技能/疲劳的种子位。
 * _emp3SatEnsureOne 只补缺失/非法值，已有记录一律不动（幂等）。 */
function _emp3SatInit(storeId, seq) {
  var rng = _emp3Rng(_emp3Hash(_emp3Seed() + '|sat|' + storeId + '|' + seq));
  return EMP3_SAT_INIT_LO + Math.floor(rng() * EMP3_SAT_INIT_SPAN);
}
function _emp3SatValid(v) { return typeof v === 'number' && isFinite(v); }
function _emp3SatEnsureOne(storeId, e, fallbackSeq) {
  if (!e || typeof e !== 'object') return null;
  if (!_emp3SatValid(e.satisfaction)) {
    var seq = (typeof e.seq === 'number' && isFinite(e.seq)) ? e.seq
      : (typeof fallbackSeq === 'number' ? fallbackSeq : 0);
    e.satisfaction = _emp3SatInit(storeId != null ? storeId : e.storeId, seq);
  } else {
    /* 越界收回（v2.77）：9999/-999 这类残缺值钳回 5–98，
     * 平均分不念天价、走人线也不被越界值骗过。 */
    e.satisfaction = _emp3Clamp(e.satisfaction, EMP3_SAT_MIN, EMP3_SAT_MAX);
  }
  return e.satisfaction;
}
function _emp3SatAdd(e, delta) {
  if (!e) return null;
  var sat = _emp3SatEnsureOne(e.storeId, e);
  e.satisfaction = _emp3Clamp(_emp3Round1(sat + delta), EMP3_SAT_MIN, EMP3_SAT_MAX);
  return e.satisfaction;
}
/* 日界漂移（过夜疲劳恢复前调用，读当日收工时的疲劳）：向当日
 * 负荷对应的分数靠——寻常日子靠向 72 分、每日至多动 0.6 分；
 * 过劳/缺编靠向更低的目标、单日最多掉 2 分。负荷解除后目标
 * 回到 72 分，满意度随之慢慢回来，不累扣成螺旋。 */
function _emp3SatDayDrift(e, understaffed) {
  if (!e) return null;
  var sat = _emp3SatEnsureOne(e.storeId, e);
  var target = EMP3_SAT_BASE;
  if (e.fatigue >= EMP3_SAT_FATIGUE_HI) target = EMP3_SAT_TARGET_HI;
  else if (e.fatigue >= EMP3_SAT_FATIGUE_MID) target = EMP3_SAT_TARGET_MID;
  if (understaffed) target -= EMP3_SAT_UNDERSTAFFED_DROP;
  var strained = target < EMP3_SAT_BASE;
  var delta = _emp3Clamp((target - sat) * EMP3_SAT_DRIFT_RATE,
    strained ? -EMP3_SAT_DAY_DROP_MAX : -EMP3_SAT_RECOVER_MAX,
    EMP3_SAT_RECOVER_MAX);
  e.satisfaction = _emp3Clamp(_emp3Round1(sat + delta), EMP3_SAT_MIN, EMP3_SAT_MAX);
  return e.satisfaction;
}

/* 岗位个体字面量一次建好全部字段，运行时不加属性（仿阶段 2 池对象教训）。
 * shift 由调用方按班次规则选定传入（店长 'early'，其余 _emp3PickShift）。 */
function _emp3MakeEmp(storeId, role, perRoleIdx, seq, shift) {
  var rng = _emp3Rng(_emp3Hash(_emp3Seed() + '|' + storeId + '|' + seq));
  var skill;
  if (role === 'chef') skill = EMP3_SKILL_CHEF_LO + Math.floor(rng() * EMP3_SKILL_CHEF_SPAN);
  else if (role === 'manager') skill = EMP3_SKILL_MGR_LO + Math.floor(rng() * EMP3_SKILL_MGR_SPAN);
  else skill = EMP3_SKILL_FRONT_LO + Math.floor(rng() * EMP3_SKILL_FRONT_SPAN);
  var fatigue = EMP3_FATIGUE_INIT_LO + Math.floor(rng() * EMP3_FATIGUE_INIT_SPAN);
  var nn = (perRoleIdx < 10 ? '0' : '') + perRoleIdx;
  return {
    id: 'emp3_' + storeId + '_' + role + nn, storeId: storeId, role: role,
    name: role === 'manager' ? '店长' : _emp3RoleName(role) + ' ' + nn,
    skill: skill, fatigue: fatigue, state: 'idle', activeOrders: 0, dishesDone: 0,
    seq: seq, restAfter: false, shift: _emp3ShiftValid(shift) ? shift : 'early',
    satisfaction: _emp3SatInit(storeId, seq),
  };
}
/* 目标配比：厨师数与 _storeCfg 的 chefs 同表达式（硬约束）；staff 极小时先保
 * 店长 1 + 厨师数，收银再让位，服务员兜底（staff ≥ 4 时与规格表完全一致）。 */
function _emp3TargetCounts(staffN) {
  var chefs = Math.max(1, Math.round(staffN * 0.3));
  var cashiers = Math.max(1, Math.round(staffN * 0.15));
  if (1 + chefs + cashiers > staffN) cashiers = Math.max(0, staffN - 1 - chefs);
  var servers = Math.max(0, staffN - 1 - chefs - cashiers);
  return { manager: 1, chef: chefs, cashier: cashiers, server: servers };
}
function _emp3CountRoles(list) {
  var c = { manager: 0, chef: 0, cashier: 0, server: 0 };
  for (var i = 0; i < list.length; i++) {
    var e = list[i];
    if (e && typeof e === 'object' && c[e.role] != null) c[e.role]++;
  }
  return c;
}

/* ---- 门店招聘（v2.76）：缺口记账 ----
 * 每店一条记录：seededTarget = 上次确认过的编制人数，vacancies =
 * 还没补上的缺口 [{role, sinceDay}]，posting = 正在招的那一条
 * （没有为 null），log = 最近几条招聘消息（有上限）。
 * 缺口只由三件事关闭：录用新人、编制调低到与在岗齐平、老档推导
 * 时发现其实不缺。打开详情 / emp3EnsureStore 只对账、不补人。 */
/* 能招的岗位只有这三种：店长缺了不算招聘缺口（ensure 直
 * 接补齐），其余写法一律不是缺口（v2.77）。 */
function _recruitRoleValid(role) {
  return role === 'chef' || role === 'cashier' || role === 'server';
}
/* 候选人数值清洗（v2.77）：手艺钳回生成区间、期望月薪钳
 * 回该岗位寻常范围、培训费按月薪一半重算下限——改坏的
 * 候选人不能以手艺 99999、月薪负数、培训费 ¥1 入职。
 * 岗位/店号对不上的候选人整位丢弃。 */
function _recruitCleanCandidate(c, storeId) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  if (!_recruitRoleValid(c.role)) return null;
  if (c.storeId != null && String(c.storeId) !== String(storeId)) return null;
  if (typeof c.id !== 'string' || !c.id) return null;
  var skillLo = c.role === 'chef' ? EMP3_SKILL_CHEF_LO : EMP3_SKILL_FRONT_LO;
  var skillHi = skillLo + (c.role === 'chef'
    ? EMP3_SKILL_CHEF_SPAN : EMP3_SKILL_FRONT_SPAN) - 1;
  c.skill = (typeof c.skill === 'number' && isFinite(c.skill))
    ? Math.round(_emp3Clamp(c.skill, skillLo, skillHi)) : skillLo;
  c.expYears = (typeof c.expYears === 'number' && isFinite(c.expYears))
    ? Math.round(_emp3Clamp(c.expYears, 0, 8)) : 0;
  var base = EMP3_RECRUIT_SALARY_BASE[c.role];
  var salLo = Math.round(base * 0.7 / 100) * 100;
  var salHi = Math.round(base * 1.4 / 100) * 100;
  c.salaryYuan = (typeof c.salaryYuan === 'number' && isFinite(c.salaryYuan))
    ? Math.round(_emp3Clamp(c.salaryYuan, salLo, salHi) / 100) * 100 : base;
  var feeFloor = Math.round(c.salaryYuan / 2);
  c.trainFeeYuan = (typeof c.trainFeeYuan === 'number' &&
      isFinite(c.trainFeeYuan) && c.trainFeeYuan >= feeFloor)
    ? Math.round(c.trainFeeYuan) : feeFloor;
  if (typeof c.name !== 'string' || !c.name) c.name = '候选人';
  c.roleName = _emp3RoleName(c.role);
  if (c.storeId == null) c.storeId = storeId;
  if (typeof c.vacIx !== 'number' || !isFinite(c.vacIx) || c.vacIx < 0) c.vacIx = 0;
  else c.vacIx = Math.floor(c.vacIx);
  return c;
}
/* 招聘状态清洗集中一处（v2.77）：残缺旧档打开不崩、不软
 * 锁、不挂死——编制大数钳住、缺口只留能招的岗位、发布
 * 状态/到店日写坏的整轮清掉可重发（缺口保留）、候选人
 * 逐位清洗、序号写坏回 0。正常档逐字不变。 */
function _recruitStoreState(e3, storeId, create) {
  if (!e3 || storeId == null) return null;
  if (!e3.recruit || typeof e3.recruit !== 'object') {
    e3.recruit = { seq: 0, stores: {} };
  }
  if (typeof e3.recruit.seq !== 'number' || !isFinite(e3.recruit.seq) ||
      e3.recruit.seq < 0) e3.recruit.seq = 0;
  if (!e3.recruit.stores || typeof e3.recruit.stores !== 'object') {
    e3.recruit.stores = {};
  }
  var rs = e3.recruit.stores[storeId];
  if (!rs || typeof rs !== 'object' || Array.isArray(rs)) {
    if (!create) return null;
    rs = e3.recruit.stores[storeId] = {
      seededTarget: null, vacancies: [], posting: null, log: [], hireSeq: 0,
    };
  }
  /* 编制：有限整数钳 [0, 上限]，写坏置 null 走老档推导 */
  if (typeof rs.seededTarget === 'number' && isFinite(rs.seededTarget)) {
    rs.seededTarget = Math.round(_emp3Clamp(rs.seededTarget, 0,
      EMP3_RECRUIT_TARGET_MAX));
  } else {
    rs.seededTarget = null;
  }
  if (!Array.isArray(rs.vacancies)) rs.vacancies = [];
  rs.vacancies = rs.vacancies.filter(function (v) {
    return v && typeof v === 'object' && _recruitRoleValid(v.role);
  }).slice(0, EMP3_RECRUIT_VAC_MAX);
  rs.vacancies.forEach(function (v) {
    if (typeof v.sinceDay !== 'number' || !isFinite(v.sinceDay)) {
      v.sinceDay = _emp3Day();
    }
  });
  if (!Array.isArray(rs.log)) rs.log = [];
  rs.log = rs.log.filter(function (e) {
    return e && typeof e === 'object' && typeof e.text === 'string';
  });
  if (rs.log.length > EMP3_RECRUIT_LOG_MAX) rs.log.splice(0, rs.log.length - EMP3_RECRUIT_LOG_MAX);
  if (typeof rs.hireSeq !== 'number' || !isFinite(rs.hireSeq) || rs.hireSeq < 0) {
    rs.hireSeq = 0;
  } else {
    rs.hireSeq = Math.floor(rs.hireSeq);
  }
  var p = rs.posting;
  if (p != null) {
    if (typeof p !== 'object' || Array.isArray(p) ||
        (p.status !== 'waiting' && p.status !== 'arrived') ||
        typeof p.arriveDay !== 'number' || !isFinite(p.arriveDay)) {
      rs.posting = null; /* 状态对不上整轮清掉，缺口还在可重发 */
    } else {
      if (!Array.isArray(p.candidates)) p.candidates = [];
      p.candidates = p.candidates.map(function (c) {
        return _recruitCleanCandidate(c, storeId);
      }).filter(Boolean).slice(0, EMP3_RECRUIT_VAC_MAX * EMP3_RECRUIT_CAND_PER_VAC);
      if (typeof p.feeYuan !== 'number' || !isFinite(p.feeYuan) || p.feeYuan < 0) {
        p.feeYuan = 0;
      }
      if (typeof p.publishedDay !== 'number' || !isFinite(p.publishedDay)) {
        p.publishedDay = p.arriveDay;
      }
    }
  }
  return rs;
}
function _recruitLog(rs, day, text) {
  if (!rs) return;
  rs.log.push({ day: day, text: text });
  if (rs.log.length > EMP3_RECRUIT_LOG_MAX) rs.log.splice(0, rs.log.length - EMP3_RECRUIT_LOG_MAX); /* v2.81 超长一次截断 */
}
/* 按岗位差推缺口角色（厨师→收银→服务员；店长缺了不算招聘缺口，
 * 由 emp3EnsureStore 直接补齐——店长去留不走走人这条路）。 */
function _recruitInferRoles(list, staffN, want) {
  want = (typeof want === 'number' && isFinite(want))
    ? Math.max(0, Math.min(EMP3_RECRUIT_VAC_MAX, Math.floor(want))) : 0;
  staffN = (typeof staffN === 'number' && isFinite(staffN))
    ? Math.max(0, Math.min(EMP3_RECRUIT_TARGET_MAX, Math.floor(staffN))) : 0;
  var target = _emp3TargetCounts(staffN);
  var counts = _emp3CountRoles(list);
  var roles = [];
  var order = ['chef', 'cashier', 'server'];
  for (var k = 0; k < order.length && roles.length < want; k++) {
    var deficit = target[order[k]] - counts[order[k]];
    for (var i = 0; i < deficit && roles.length < want; i++) roles.push(order[k]);
  }
  while (roles.length < want) roles.push('server');
  return roles;
}
/* 对账：把缺口记账与在岗名单、当前编制对齐，返回这家店该有几人
 * 在岗（desired）。规则：
 * - 还没有在岗名单（新店/老档首次播种）：desired = 编制，补齐；
 * - 已播种：desired = 编制 − 未补缺口，缺口保留不补；编制调高
 *   时 desired 随之调高，只补调高的那几人；
 * - 名单比「上次编制 − 已记缺口」还少（走人没记上、老档已有
 *   缺口）：少的几人按岗位差补记成缺口，同样不自动补人；
 * - 编制调低到与在岗齐平或更低：多记的缺口划掉。 */
function _recruitReconcile(e3, store, list, staffN) {
  staffN = (typeof staffN === 'number' && isFinite(staffN) && staffN > 0)
    ? Math.min(EMP3_RECRUIT_TARGET_MAX, Math.floor(staffN)) : list.length;
  var rs = _recruitStoreState(e3, store.id, true);
  if (!list.length) {
    rs.seededTarget = staffN;
    rs.vacancies = [];
    return staffN;
  }
  var day = _emp3Day();
  /* 店长缺了不算招聘缺口：desired 里给他留一位，ensure 直接补齐 */
  var mgrDeficit = _emp3CountRoles(list).manager < 1 ? 1 : 0;
  if (typeof rs.seededTarget !== 'number') {
    /* 老档首次对账：编制与在岗的差（除店长外）就是已有缺口 */
    rs.seededTarget = staffN;
    var gap0 = Math.max(0, staffN - list.length - mgrDeficit);
    if (gap0 > rs.vacancies.length) {
      var roles0 = _recruitInferRoles(list, staffN, gap0 - rs.vacancies.length);
      for (var i0 = 0; i0 < roles0.length && rs.vacancies.length < EMP3_RECRUIT_VAC_MAX; i0++) rs.vacancies.push({ role: roles0[i0], sinceDay: day });
    }
  } else {
    var expected = rs.seededTarget - rs.vacancies.length - mgrDeficit;
    if (list.length < expected) {
      var roles1 = _recruitInferRoles(list, rs.seededTarget, expected - list.length);
      for (var i1 = 0; i1 < roles1.length && rs.vacancies.length < EMP3_RECRUIT_VAC_MAX; i1++) rs.vacancies.push({ role: roles1[i1], sinceDay: day });
    }
    rs.seededTarget = staffN;
  }
  var gapNow = Math.max(0, staffN - list.length - mgrDeficit);
  while (rs.vacancies.length > gapNow) rs.vacancies.pop();
  return Math.max(list.length + mgrDeficit, staffN - rs.vacancies.length);
}
function _recruitNoteVacancy(storeId, role, day) {
  var e3 = emp3State();
  if (!e3 || storeId == null) return;
  var rs = _recruitStoreState(e3, storeId, true);
  if (_recruitRoleValid(role) && rs.vacancies.length < EMP3_RECRUIT_VAC_MAX) rs.vacancies.push({ role: role, sinceDay: day });
}
/* 新人上手期：到岗头 7 天手艺有效值从七成渐进到十成；老员工与
 * 播种生成的员工没有 hireDay，有效值就是本人手艺（开局零变化）。 */
function emp3EffectiveSkill(e, day) {
  if (!e || typeof e.skill !== 'number') return 0;
  if (typeof e.hireDay !== 'number') return e.skill;
  var d = (typeof day === 'number') ? day : _emp3Day();
  var age = d - e.hireDay;
  if (age >= EMP3_RECRUIT_RAMP_DAYS) return e.skill;
  var f = EMP3_RECRUIT_RAMP_START
    + (1 - EMP3_RECRUIT_RAMP_START) * _emp3Clamp(age, 0, EMP3_RECRUIT_RAMP_DAYS) / EMP3_RECRUIT_RAMP_DAYS;
  return Math.round(e.skill * f * 10) / 10;
}
/* 个体数值清洗（v2.77）：在手单数钳 [0, 每人上限] 整数
 * （负数不能超接单）、疲劳/手艺有限钳 [0,100]（NaN 不
 * 让全店厨师永不接单）、序号写坏回 0。正常个体不变。 */
function _emp3CleanEmp(e) {
  if (!e || typeof e !== 'object') return e;
  e.activeOrders = (typeof e.activeOrders === 'number' && isFinite(e.activeOrders))
    ? Math.round(_emp3Clamp(e.activeOrders, 0, EMP3_MAX_ORDERS_PER_CHEF)) : 0;
  e.fatigue = (typeof e.fatigue === 'number' && isFinite(e.fatigue))
    ? _emp3Clamp(e.fatigue, 0, 100) : EMP3_FATIGUE_INIT_LO;
  e.skill = (typeof e.skill === 'number' && isFinite(e.skill))
    ? _emp3Clamp(e.skill, 0, 100) : 50;
  if (typeof e.seq !== 'number' || !isFinite(e.seq) || e.seq < 0) e.seq = 0;
  if (typeof e.dishesDone !== 'number' || !isFinite(e.dishesDone) || e.dishesDone < 0) {
    e.dishesDone = 0;
  }
  return e;
}
function emp3EnsureStore(store) {
  if (!store || store.id == null) return null;
  var e3 = emp3State();
  if (!e3) return null;
  var staffN = (typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
    ? Math.min(EMP3_RECRUIT_TARGET_MAX, Math.floor(store.staff)) : 10;
  var list = e3.staff[store.id];
  if (!Array.isArray(list)) list = e3.staff[store.id] = [];
  /* 名单空条目/岗位写坏的条目清掉（v2.77），其余逐人清洗 */
  for (var ci = list.length - 1; ci >= 0; ci--) {
    var ce = list[ci];
    if (!ce || typeof ce !== 'object' || Array.isArray(ce) ||
        (ce.role !== 'manager' && !_recruitRoleValid(ce.role))) {
      list.splice(ci, 1);
    } else {
      _emp3CleanEmp(ce);
    }
  }
  var target = _emp3TargetCounts(staffN);
  /* 班次：先给老档个体幂等补齐（已有不动），再据此给新个体选班。
   * 店里还没有店长时预留一个早班名额计数（店长在本轮补齐末尾生成，
   * 计早班），保证整店早晚差 ≤1；预留只影响选班，不进个体表。 */
  var shiftSt = _emp3ShiftState(list);
  _emp3BackfillShifts(list, shiftSt);
  /* 满意度（v2.75）：老档个体缺字段/非法值按生成种子幂等补齐
   * （与新生成逐人同值），已有记录不动；补齐后整店平均仍在
   * 68–77 分寻常区间内，读老档不改变来客。 */
  for (var si = 0; si < list.length; si++) _emp3SatEnsureOne(store.id, list[si], si);
  var mgrReserve = !shiftSt.hasManager;
  if (mgrReserve) _emp3ShiftNote(shiftSt, 'manager', 'early');
  var counts = _emp3CountRoles(list);
  var seqNext = 0;
  var perRole = { manager: 0, chef: 0, cashier: 0, server: 0 };
  for (var i = 0; i < list.length; i++) {
    if (list[i].seq >= seqNext) seqNext = list[i].seq + 1;
    var n = parseInt(String(list[i].id).slice(-2), 10);
    if (!isNaN(n) && perRole[list[i].role] != null && n > perRole[list[i].role]) perRole[list[i].role] = n;
  }
  /* 补齐（v2.76）：desired 由缺口对账定——新店/首次播种补齐编制，
   * 已播种门店的走人缺口保留（desired = 编制 − 未补缺口，打开
   * 详情不再自动补新人），编制调高只补调高的那几人。补人顺序
   * 仍是厨师→收银→服务员→店长，与原生成逐人一致。 */
  var desired = _recruitReconcile(e3, store, list, staffN);
  var order = ['chef', 'cashier', 'server', 'manager'];
  while (list.length < desired) {
    var role = null;
    for (var k = 0; k < order.length; k++) {
      if (counts[order[k]] < target[order[k]]) { role = order[k]; break; }
    }
    if (!role) role = 'server'; /* 岗位构成已满但总人数还没到（构成偏科时兜底） */
    perRole[role]++;
    var shift = role === 'manager' ? 'early' : _emp3PickShift(shiftSt, role);
    list.push(_emp3MakeEmp(store.id, role, perRole[role], seqNext++, shift));
    /* 店长的早班已在预留时计数，不重复计；其余岗位即时计入选班口径 */
    if (!(role === 'manager' && mgrReserve)) _emp3ShiftNote(shiftSt, role, shift);
    counts[role]++;
  }
  /* 减员：先减服务员（seq 最大者先走），再减收银；厨师与店长不减（厨师减了会动 capCook） */
  var total = list.length;
  while (total > staffN) {
    var victim = -1, victimSeq = -1;
    for (var j = 0; j < list.length; j++) {
      if (list[j].role === 'server' && list[j].seq > victimSeq) { victim = j; victimSeq = list[j].seq; }
    }
    if (victim < 0) {
      victimSeq = -1;
      for (var j2 = 0; j2 < list.length; j2++) {
        if (list[j2].role === 'cashier' && list[j2].seq > victimSeq) { victim = j2; victimSeq = list[j2].seq; }
      }
    }
    if (victim < 0) break; /* 只剩厨师与店长，不再减 */
    list.splice(victim, 1);
    total--;
  }
  return list;
}
function emp3Ensure() {
  var e3 = emp3State();
  if (!e3) return null;
  var stores = _emp3Stores();
  for (var i = 0; i < stores.length; i++) {
    if (stores[i] && stores[i].id != null) emp3EnsureStore(stores[i]);
  }
  e3.seeded = true;
  return e3;
}

/* ---- §2.3 因果出餐：系数与制作时长 ---- */
function emp3SkillF(skill) {
  return _emp3Clamp(EMP3_SKILL_F_BASE - EMP3_SKILL_F_PER * skill, EMP3_SKILL_F_MIN, EMP3_SKILL_F_MAX);
}
function emp3FatigueF(fatigue) { return 1 + EMP3_FATIGUE_F_PER * fatigue; }
function emp3KitchenPrepF(storeId) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenPrepFactor === 'function') {
      var f = GAME.sel.kitchenPrepFactor(storeId);
      if (typeof f === 'number' && isFinite(f) && f > 0) return f;
    }
  } catch (e) {}
  return 1;
}
function emp3CookMinFor(chef, kitchenPrepF) {
  if (!chef) return EMP3_BASE_COOK_MIN;
  var kpf = (typeof kitchenPrepF === 'number' && isFinite(kitchenPrepF) && kitchenPrepF > 0) ? kitchenPrepF : 1;
  var v = EMP3_BASE_COOK_MIN * emp3SkillF(emp3EffectiveSkill(chef)) * emp3FatigueF(chef.fatigue) * kpf;
  return _emp3Clamp(_emp3Round1(v), EMP3_COOK_MIN_LO, EMP3_COOK_MIN_HI);
}
/* 同店有别的厨师可顶（activeOrders < 2 的非休息厨师 ≥1 人，调用方排除本人）。 */
function _emp3CoverExists(list, exceptId) {
  if (!list) return false;
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    if (!c || c.role !== 'chef' || c.id === exceptId) continue;
    _emp3CleanEmp(c);
    if ((c.state === 'idle' || c.state === 'cooking') && c.activeOrders < EMP3_MAX_ORDERS_PER_CHEF) return true;
  }
  return false;
}

/* ---- 派单（ordered → cooking 转移点调用；只在 cnt.cooking < capCook 放行时） ----
 * 返回 {chef, chefId, cookMin, fatigueAtAssign, queueWaitMin, reassigned, assignAbs}；
 * 无可用厨师（都在休息或满单）时返回 null，订单留在 toCook，不凭空进 cooking。
 * 改派中（reassignLeft > 0）时分数只看 skill（忽略疲劳），并消耗一次改派计数。
 * 派单瞬间算定 cookMin 并写进订单对象（_emp3ChefId/_emp3CookMin/_emp3AssignAbs/
 * _emp3QueueWaitMin/_emp3Reassigned），中途疲劳变化不改已算定的 cookMin。 */
function emp3AssignCook(store, order) {
  var t0 = _emp3PerfNow();
  try {
    var e3 = emp3State();
    if (!e3) return null;
    if (!e3.seeded) emp3Ensure();
    if (!store || store.id == null) return null;
    var list = _emp3StaffOf(store.id);
    if (!list || !list.length) { emp3EnsureStore(store); list = _emp3StaffOf(store.id); }
    if (!list || !list.length) return null;
    var left = (e3.reassignLeft && e3.reassignLeft[store.id]) || 0;
    var best = null, bestScore = -Infinity;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!c || c.role !== 'chef') continue;
      _emp3CleanEmp(c);
      if (c.state !== 'idle' && c.state !== 'cooking') continue;
      if (c.activeOrders >= EMP3_MAX_ORDERS_PER_CHEF) continue;
      var score = (left > 0) ? emp3EffectiveSkill(c) : (emp3EffectiveSkill(c) - 0.5 * c.fatigue);
      if (score > bestScore || (score === bestScore && best && c.seq < best.seq)) { best = c; bestScore = score; }
    }
    if (!best) return null;
    var reassigned = left > 0;
    if (reassigned) e3.reassignLeft[store.id] = left - 1;
    var cookMin = emp3CookMinFor(best, emp3KitchenPrepF(store.id));
    best.activeOrders += 1;
    best.state = 'cooking';
    var nowAbs = _emp3AbsMin();
    var res = {
      chef: best, chefId: best.id, cookMin: cookMin, fatigueAtAssign: best.fatigue,
      queueWaitMin: 0, reassigned: reassigned, assignAbs: nowAbs,
    };
    if (order && typeof order === 'object') {
      var orderAbs = (typeof order._emp3OrderAbs === 'number') ? order._emp3OrderAbs : nowAbs;
      res.queueWaitMin = _emp3Round1(Math.max(0, nowAbs - orderAbs));
      order._emp3ChefId = best.id;
      order._emp3CookMin = cookMin;
      order._emp3AssignAbs = nowAbs;
      order._emp3QueueWaitMin = res.queueWaitMin;
      order._emp3Reassigned = reassigned;
    }
    return res;
  } finally { _emp3PerfAdd(_emp3PerfNow() - t0); }
}

/* ---- 制作完成（cooking → ready 转移点调用）：结算疲劳、日统计、慢单信号、轮休 ----
 * 返回 fulfilMin（= queueWaitMin + cookMin）；无厨师信息时返回 null。
 * 慢单（fulfilMin ≥ 16）才发 store.kitchen.slow（Tier B，稀疏种）。 */
function emp3CookDone(store, c) {
  var t0 = _emp3PerfNow();
  try {
    var e3 = emp3State();
    if (!e3 || !store || store.id == null || !c) return null;
    var chefId = c._emp3ChefId || null;
    if (!chefId) return null;
    var list = _emp3StaffOf(store.id);
    var chef = _emp3FindEmp(store.id, chefId);
    if (!chef) return null;
    chef.activeOrders = Math.max(0, chef.activeOrders - 1);
    chef.dishesDone++;
    chef.fatigue = Math.min(100, chef.fatigue + EMP3_FATIGUE_CHEF);
    var cookMin = (typeof c._emp3CookMin === 'number') ? c._emp3CookMin : emp3CookMinFor(chef, emp3KitchenPrepF(store.id));
    var queueWaitMin = (typeof c._emp3QueueWaitMin === 'number') ? c._emp3QueueWaitMin : 0;
    var fulfilMin = _emp3Round1(queueWaitMin + cookMin);
    var day = _emp3Day();
    var ds = _emp3DayStat(day, store.id);
    if (ds) {
      ds.cookSumMin = _emp3Round1((ds.cookSumMin || 0) + cookMin);
      ds.cookN++;
      ds.fulfilSumMin = _emp3Round1((ds.fulfilSumMin || 0) + fulfilMin);
      ds.fulfilN++;
      ds.queueWaitSumMin = _emp3Round1((ds.queueWaitSumMin || 0) + queueWaitMin);
      ds.queueWaitN++;
      if (fulfilMin >= EMP3_SLOW_FULFIL_MIN) {
        ds.slowOrders++;
        _emp3EvB('store.kitchen.slow', store.id,
          { chefId: chef.id, fulfilMin: fulfilMin, queueWaitMin: queueWaitMin, cookMin: cookMin },
          (c.seq || 0));
      }
    }
    c._emp3FulfilMin = fulfilMin;
    if (chef.activeOrders === 0) {
      /* 当前单做完后：疲劳 ≥70（或店长已标记 restAfter）且有别的厨师可顶 → 转 resting；
       * 无人可顶时继续待命（restAfter 保留，下一单做完再试）。 */
      if ((chef.fatigue >= EMP3_REST_AT || chef.restAfter) && _emp3CoverExists(list, chef.id)) {
        _emp3StartRest(chef, store.id);
      } else {
        chef.state = 'idle';
      }
    }
    return fulfilMin;
  } finally { _emp3PerfAdd(_emp3PerfNow() - t0); }
}

/* ---- 服务员 / 收银 ----
 * 上菜 serveMin = 1 + fatigue/100（1–2 分钟）；服务员派单同款分数制，无空闲
 * 服务员时返回 null（订单在 ready 等待，不新增容量关口）。
 * 收银 payMin = 1 分钟恒定；收银不阻塞（无空闲时取疲劳最低者记账，时长不变）。 */
function _emp3BestIdle(list, role) {
  var best = null, bestScore = -Infinity;
  for (var i = 0; i < list.length; i++) {
    var e = list[i];
    if (!e || e.role !== role) continue;
    _emp3CleanEmp(e);
    if (e.state !== 'idle' || e.activeOrders > 0) continue;
    var score = emp3EffectiveSkill(e) - 0.5 * e.fatigue;
    if (score > bestScore || (score === bestScore && best && e.seq < best.seq)) { best = e; bestScore = score; }
  }
  return best;
}
function emp3ServeStart(store, c) {
  if (!store || store.id == null) return null;
  var e3 = emp3State();
  if (!e3 || !e3.seeded) return null;
  var list = _emp3StaffOf(store.id);
  if (!list) return null;
  var server = _emp3BestIdle(list, 'server');
  if (!server) return null;
  server.state = 'serving';
  server.activeOrders = 1;
  if (c && typeof c === 'object') c._emp3ServerId = server.id;
  return _emp3Round1(1 + server.fatigue / 100);
}
function emp3ServeDone(store, c) {
  if (!store || store.id == null || !c) return false;
  var server = _emp3FindEmp(store.id, c._emp3ServerId);
  if (!server) return false;
  server.activeOrders = Math.max(0, server.activeOrders - 1);
  server.dishesDone++;
  server.fatigue = Math.min(100, server.fatigue + EMP3_FATIGUE_SERVER);
  if (server.activeOrders === 0) server.state = 'idle';
  c._emp3ServerId = null;
  return true;
}
function emp3PayDone(store, c) {
  if (!store || store.id == null) return false;
  var e3 = emp3State();
  if (!e3 || !e3.seeded) return false;
  var list = _emp3StaffOf(store.id);
  if (!list) return false;
  var cashier = _emp3BestIdle(list, 'cashier');
  if (!cashier) {
    var bestF = Infinity;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.role === 'cashier' && e.fatigue < bestF) { bestF = e.fatigue; cashier = e; }
    }
  }
  if (!cashier) return false;
  cashier.dishesDone++;
  cashier.fatigue = Math.min(100, cashier.fatigue + EMP3_FATIGUE_CASHIER);
  return true;
}

/* ---- 轮休 ----
 * _emp3StartRest：转 resting + emp.rest.start（Tier B）+ 当日 restShifts 计数。
 * emp3RestChef：店长手动安排轮休；手里有单时只标记 restAfter（当前单做完后转）。
 * emp3RecallChef：店长手动提前召回；疲劳 +5 一次性，emp.rest.end（Tier B）。
 * emp3RestTick：每 5 分钟切片调一次（_custTick 内）；resting −1.2/分钟，
 *   疲劳 ≤30 自动回 idle + emp.rest.end；idle 待命不恢复。 */
function _emp3StartRest(chef, storeId) {
  chef.state = 'resting';
  chef.restAfter = false;
  var ds = _emp3DayStat(_emp3Day(), storeId);
  if (ds) ds.restShifts++;
  _emp3EvB('emp.rest.start', storeId, { empId: chef.id, role: chef.role, fatigue: _emp3Round1(chef.fatigue) }, 0);
}
function emp3RestChef(storeId, empId) {
  var chef = _emp3FindEmp(storeId, empId);
  if (!chef) return false;
  if (chef.state === 'resting') return true;
  if (chef.activeOrders > 0) { chef.restAfter = true; return true; }
  _emp3StartRest(chef, storeId);
  return true;
}
function emp3RecallChef(storeId, empId) {
  var chef = _emp3FindEmp(storeId, empId);
  if (!chef || chef.state !== 'resting') return false;
  chef.state = 'idle';
  chef.restAfter = false;
  chef.fatigue = Math.min(100, chef.fatigue + EMP3_RECALL_FATIGUE);
  /* 休息没歇够就被叫回来干活，心里不痛快（v2.75 满意度驱动） */
  _emp3SatAdd(chef, -EMP3_SAT_RECALL_DROP);
  _emp3EvB('emp.rest.end', storeId, { empId: chef.id, role: chef.role, fatigue: _emp3Round1(chef.fatigue) }, 0);
  return true;
}
function emp3RestTick(store, minutes) {
  var t0 = _emp3PerfNow();
  try {
    if (!store || store.id == null) return 0;
    var e3 = emp3State();
    if (!e3 || !e3.seeded) return 0;
    var list = _emp3StaffOf(store.id);
    if (!list) return 0;
    var mins = (typeof minutes === 'number' && minutes > 0) ? minutes : 5;
    var ended = 0;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.state !== 'resting') continue;
      c.fatigue = Math.max(0, c.fatigue - EMP3_REST_RECOVER_PER_MIN * mins);
      if (c.fatigue <= EMP3_REST_UNTIL) {
        c.state = 'idle';
        ended++;
        _emp3EvB('emp.rest.end', store.id, { empId: c.id, role: c.role, fatigue: _emp3Round1(c.fatigue) }, 0);
      }
    }
    return ended;
  } finally { _emp3PerfAdd(_emp3PerfNow() - t0); }
}

/* ---- 日统计（sim2.emp3.dayStats[day][storeId]，只留近 7 天） ----
 * cookAvgMin = 全渠道 fulfilMin 均值（口碑慢线的输入，§3.4）；cookMinAvg = 制作时长
 * 均值；fulfilAvgMin 与 cookAvgMin 同值（两个名字，一处口径）。
 * lostByWait：当日因等待流失的顾客数（queue_full + wait_timeout，_custTick 的
 * lose / 队满分支调 emp3NoteLost 计入；顾客域的流失率口径不变）。 */
function _emp3DayStatBlank() {
  return {
    cookSumMin: 0, cookN: 0, fulfilSumMin: 0, fulfilN: 0,
    slowOrders: 0, restShifts: 0, avgFatigue: 0, lostByWait: 0,
    cookAvgMin: null, cookMinAvg: null, fulfilAvgMin: null,
    queueWaitSumMin: 0, queueWaitN: 0,
  };
}
function _emp3DayStat(day, storeId) {
  var e3 = emp3State();
  if (!e3 || typeof day !== 'number' || storeId == null) return null;
  if (!e3.dayStats[day]) e3.dayStats[day] = {};
  var ds = e3.dayStats[day][storeId];
  if (!ds) ds = e3.dayStats[day][storeId] = _emp3DayStatBlank();
  return ds;
}
function emp3DayStat(day, storeId) {
  var e3 = emp3State();
  if (!e3) return null;
  if (typeof day !== 'number') day = _emp3Day();
  var byDay = e3.dayStats[day];
  if (!byDay) return null;
  return byDay[storeId] || null;
}
/* 口碑慢线输入（§3.4）：优先读本域 cookAvgMin，无员工日统计时返回 null
 *（调用方 customers.js 回退现行 _custCookAvgMin）。 */
function emp3CookAvgMin(storeId, day) {
  var e3 = emp3State();
  if (!e3) return null;
  if (typeof day !== 'number') day = _emp3Day();
  var byDay = e3.dayStats[day];
  if (!byDay) return null;
  var ds = byDay[storeId];
  if (!ds || !ds.fulfilN) return null;
  return _emp3Round1(ds.fulfilSumMin / ds.fulfilN);
}
function emp3NoteLost(storeId, reason) {
  var e3 = emp3State();
  if (!e3 || storeId == null) return;
  var ds = _emp3DayStat(_emp3Day(), storeId);
  if (!ds) return;
  if (reason === 'wait_timeout' || reason === 'queue_full') ds.lostByWait++;
}

/* ---- §2.4 店长目标规划：效用 ----
 * U(keepCook) = 1.0 × clamp(avgFulfilMin今日 / 16, 0, 1.5)；
 * U(cutLost) = 1.2 × clamp(lostRate今日 / 0.12, 0, 1.5)；
 * U(clearBacklog) = 0.8 × clamp(toCook / capCook, 0, 2)。
 * 输入全取实时 / 当日累计（dayStats + flowState）；分母 16 / 0.12 分别是口碑
 * 两条慢线 / 流失线，效用 1.0 即「已到口碑扣分线」。 */
function _emp3LostRateToday(store) {
  try {
    var s2 = _emp3Sim2();
    if (s2 && s2.cust && s2.cust.dayStats) {
      var day = _emp3Day();
      var ds = s2.cust.dayStats[day] && s2.cust.dayStats[day][store.id];
      if (ds && (ds.arrived || 0) > 0) return (ds.lost || 0) / ds.arrived;
    }
  } catch (e) {}
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var f = SIM.flowState(store);
      if (f && (f.todayArrived || 0) > 0) return (f.lost || 0) / f.todayArrived;
    }
  } catch (e) {}
  return 0;
}
function _emp3AvgFulfilToday(storeId) {
  var e3 = emp3State();
  if (!e3) return 0;
  var day = _emp3Day();
  var ds = e3.dayStats[day] && e3.dayStats[day][storeId];
  if (!ds || !ds.fulfilN) return 0;
  return ds.fulfilSumMin / ds.fulfilN;
}
function _emp3CapCook(store) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM._storeCfg === 'function' && typeof SIM.flowState === 'function') {
      var cfg = SIM._storeCfg(store, SIM.flowState(store));
      if (cfg && typeof cfg.capCook === 'number') return cfg.capCook;
    }
  } catch (e) {}
  var list = _emp3StaffOf(store.id);
  var chefs = 0;
  if (list) for (var i = 0; i < list.length; i++) if (list[i].role === 'chef') chefs++;
  if (!chefs) chefs = Math.max(1, Math.round((store.staff || 10) * 0.3));
  return chefs * 2;
}
function emp3GoalUtilities(store) {
  var avgFulfil = _emp3AvgFulfilToday(store.id);
  var lostRate = _emp3LostRateToday(store);
  var toCook = 0;
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var f = SIM.flowState(store);
      toCook = (f && typeof f.toCook === 'number') ? f.toCook : 0;
    }
  } catch (e) {}
  var capCook = _emp3CapCook(store);
  var u = {
    keepCook: EMP3_GOAL_W.keepCook * _emp3Clamp(avgFulfil / 16, 0, 1.5),
    cutLost: EMP3_GOAL_W.cutLost * _emp3Clamp(lostRate / EMP3_LOST_RATE_LINE, 0, 1.5),
    clearBacklog: EMP3_GOAL_W.clearBacklog * _emp3Clamp(capCook > 0 ? toCook / capCook : 0, 0, 2),
  };
  return { utilities: u, avgFulfilMin: avgFulfil, lostRate: lostRate, toCook: toCook, capCook: capCook };
}
function _emp3BestGoal(u) {
  var best = EMP3_GOAL_TIE_ORDER[0], bestV = -Infinity;
  for (var i = 0; i < EMP3_GOAL_TIE_ORDER.length; i++) {
    var g = EMP3_GOAL_TIE_ORDER[i];
    if (u[g] > bestV) { bestV = u[g]; best = g; }
  }
  return { goal: best, score: bestV };
}
function _emp3StorePlan(e3, storeId) {
  for (var i = 0; i < e3.plans.length; i++) {
    var p = e3.plans[i];
    if (p.storeId === storeId && p.status === '进行中') return p;
  }
  return null;
}
function _emp3NewStorePlan(e3, store, goalKind, goalScore) {
  var mgr = null;
  var list = _emp3StaffOf(store.id);
  if (list) for (var i = 0; i < list.length; i++) if (list[i].role === 'manager') { mgr = list[i]; break; }
  var skill = mgr ? mgr.skill : 70;
  var kind = skill >= 85 ? 'A' : skill >= 70 ? 'B' : 'C';
  var plan = {
    id: 'emp3plan_' + store.id + '_' + (++e3.planSeq), owner: mgr ? mgr.id : null,
    store: store.name || ('门店' + store.id), storeId: store.id, pct: null,
    goalKind: goalKind, goalScore: goalScore,
    steps: EMP3_GOAL_STEPS[goalKind].slice(), ix: 0, status: '进行中', kind: kind,
    created: _emp3Day(), diag: '', _lastSeq: 0,
  };
  e3.plans.push(plan);
  var ev = _emp3EvB('emp.plan.created', store.id,
    { planId: plan.id, storeId: store.id, goalKind: goalKind, kind: kind }, 0);
  if (ev) plan._lastSeq = ev.seq;
  return plan;
}
/* 每目标第 2 步（ix === 1）是动作步，其余步骤为观察类（查看 / 盯住 / 清点 /
 * 核对），无状态变化。动作的效果由疲劳与派单机制自然产生，不直接改 health。 */
function _emp3ExecStoreStep(plan, store) {
  if (plan.ix !== 1) return;
  var list = _emp3StaffOf(store.id);
  if (!list) return;
  var goal = plan.goalKind;
  var i, c;
  if (goal === 'keepCook') {
    var worst = null;
    for (i = 0; i < list.length; i++) {
      c = list[i];
      if (c.role !== 'chef' || c.state === 'resting') continue;
      if (!worst || c.fatigue > worst.fatigue) worst = c;
    }
    if (worst) emp3RestChef(store.id, worst.id);
  } else if (goal === 'cutLost') {
    var resting = null;
    for (i = 0; i < list.length; i++) {
      c = list[i];
      if (c.role !== 'chef' || c.state !== 'resting') continue;
      if (!resting || c.fatigue < resting.fatigue) resting = c;
    }
    if (resting) emp3RecallChef(store.id, resting.id);
  } else if (goal === 'clearBacklog') {
    var e3 = emp3State();
    if (e3) {
      if (!e3.reassignLeft) e3.reassignLeft = {};
      e3.reassignLeft[store.id] = EMP3_REASSIGN_COUNT;
    }
  }
}
/* 店长节拍：每小时一步。hourAbs 为小时数（0–23，与 _onHourBoundary 同口径）；
 * 同店同小时幂等（_mgrKeys）。无信号（最优效用 ≤ 0）时不建新计划；在途计划
 * 目标效用 < 最优 × 0.3 时放弃切换。升级检查与计划是否在途无关。 */
function emp3MgrTick(store, hourAbs) {
  var t0 = _emp3PerfNow();
  try {
    if (!store || store.id == null) return null;
    var e3 = emp3State();
    if (!e3 || !e3.seeded) return null;
    if (store.status === '停业整顿' || store.status === '装修中') return null;
    var day = _emp3Day();
    var hour = (typeof hourAbs === 'number') ? hourAbs : _emp3Min() / 60;
    hour = Math.floor(hour) % 24;
    var key = day * 24 + hour;
    if (e3._mgrKeys[store.id] === key) return null;
    e3._mgrKeys[store.id] = key;
    var calc = emp3GoalUtilities(store);
    var best = _emp3BestGoal(calc.utilities);
    /* 升级检查：三个目标各自连续 EMP3_ESCALATE_HOURS 小时效用达本目标阈值即升级 */
    var goals = ['keepCook', 'cutLost', 'clearBacklog'];
    for (var gi = 0; gi < goals.length; gi++) {
      var gk = goals[gi];
      var skey = store.id + ':' + gk;
      if (calc.utilities[gk] >= EMP3_ESCALATE_U[gk]) e3.escStreak[skey] = (e3.escStreak[skey] || 0) + 1;
      else e3.escStreak[skey] = 0;
      if ((e3.escStreak[skey] || 0) >= EMP3_ESCALATE_HOURS) {
        var nowAbs = _emp3AbsMin();
        if (nowAbs >= (e3.escCool[skey] || 0)) {
          e3.escStreak[skey] = 0;
          e3.escCool[skey] = nowAbs + EMP3_ESCALATE_COOLDOWN_MIN;
          e3.escalations.push({ storeId: store.id, goalKind: gk, score: calc.utilities[gk], day: day });
          _emp3EvA('emp.escalate', store.id,
            { storeId: store.id, goalKind: gk, score: calc.utilities[gk] }, 0);
        }
      }
    }
    var plan = _emp3StorePlan(e3, store.id);
    if (plan) {
      var curU = calc.utilities[plan.goalKind] || 0;
      if (best.score > 0 && curU < best.score * EMP3_ABANDON_RATIO) {
        plan.status = '已放弃';
        _emp3EvB('emp.plan.abandoned', store.id,
          { planId: plan.id, storeId: store.id, goalKind: plan.goalKind, kind: plan.kind },
          plan._lastSeq || 0);
        plan = null;
      }
    }
    if (!plan) {
      if (best.score <= 0) return null;
      plan = _emp3NewStorePlan(e3, store, best.goal, best.score);
    }
    /* 执行一步：步骤逐个成 emp.act（Tier B，causeSeq 链向上一步 / 建计划事件） */
    var stepText = plan.steps[plan.ix];
    _emp3ExecStoreStep(plan, store);
    plan.ix++;
    var actEv = _emp3EvB('emp.act', store.id,
      { planId: plan.id, step: plan.ix, stepText: stepText, ix: plan.ix, goalKind: plan.goalKind },
      plan._lastSeq || 0);
    if (actEv) plan._lastSeq = actEv.seq;
    if (plan.ix >= plan.steps.length) {
      plan.status = '已完成';
      _emp3EvB('emp.plan.completed', store.id,
        { planId: plan.id, storeId: store.id, goalKind: plan.goalKind, kind: plan.kind },
        plan._lastSeq || 0);
    }
    return plan;
  } finally { _emp3PerfAdd(_emp3PerfNow() - t0); }
}
function emp3MgrTickAll(hourAbs) {
  var stores = _emp3Stores();
  var n = 0;
  for (var i = 0; i < stores.length; i++) {
    if (stores[i] && stores[i].id != null && emp3MgrTick(stores[i], hourAbs)) n++;
  }
  return n;
}

/* ---- §2.4 区域经理：真信号打分与升级队列 ----
 * score(store) = 0.5 × max(0, 75 − health) + 30 × max(0, lostRate今日 − 0.12)
 *   + (有待处理升级 ? 10 : 0)；全 0 分时不建计划。
 * pct = round((1 − 近3日均营收 / 前3日均营收) × 100)，钳 ≥0；历史不足 6 天
 *   或前 3 日均值为 0 时返回 null（不建计划）。 */
function emp3RevPct(storeId) {
  var e3 = emp3State();
  if (!e3) return null;
  var hist = e3.revHist[storeId];
  if (!Array.isArray(hist) || hist.length < 6) return null;
  var last3 = hist.slice(-3), prev3 = hist.slice(-6, -3);
  var aLast = (last3[0] + last3[1] + last3[2]) / 3;
  var aPrev = (prev3[0] + prev3[1] + prev3[2]) / 3;
  if (!(aPrev > 0)) return null;
  var pct = Math.round((1 - aLast / aPrev) * 100);
  return pct < 0 ? 0 : pct;
}
function emp3RegionalScore(store) {
  if (!store || store.id == null) return null;
  var e3 = emp3State();
  var health = (typeof store.health === 'number') ? store.health : 80;
  var lostRate = _emp3LostRateToday(store);
  var hasEsc = false;
  if (e3 && Array.isArray(e3.escalations)) {
    for (var i = 0; i < e3.escalations.length; i++) {
      if (e3.escalations[i].storeId === store.id) { hasEsc = true; break; }
    }
  }
  var score = 0.5 * Math.max(0, EMP3_REGIONAL_HEALTH_LINE - health)
    + 30 * Math.max(0, lostRate - EMP3_LOST_RATE_LINE)
    + (hasEsc ? EMP3_ESCALATION_BONUS : 0);
  return {
    storeId: store.id, score: score, health: health, lostRate: lostRate,
    hasEscalation: hasEsc, pct: emp3RevPct(store.id),
  };
}
function emp3PickRegionalTarget(excludeIds) {
  var stores = _emp3Stores();
  var best = null;
  for (var i = 0; i < stores.length; i++) {
    var st = stores[i];
    if (!st || st.id == null) continue;
    if (st.status === '停业整顿' || st.status === '装修中') continue;
    if (excludeIds && excludeIds[st.id]) continue;
    var sc = emp3RegionalScore(st);
    if (!sc || sc.score <= 0) continue;
    if (!best || sc.score > best.score) {
      best = {
        store: st, storeId: st.id, score: sc.score, pct: sc.pct,
        health: sc.health, lostRate: sc.lostRate, hasEscalation: sc.hasEscalation,
      };
    }
  }
  return best;
}
function emp3PeekEscalation() {
  var e3 = emp3State();
  if (!e3 || !e3.escalations.length) return null;
  return e3.escalations[0];
}
function emp3TakeEscalation() {
  var e3 = emp3State();
  if (!e3 || !e3.escalations.length) return null;
  return e3.escalations.shift();
}
/* 区域经理计划事件发射（life.js 接线调用；Tier A；causeSeq 链） */
function emp3EmitPlanCreated(plan) {
  if (!plan) return null;
  var ev = _emp3EvA('emp.plan.created', (plan.storeId != null ? plan.storeId : null),
    { planId: plan.id, storeId: (plan.storeId != null ? plan.storeId : null), goalKind: (plan.goalKind || null), kind: (plan.kind || null) }, 0);
  if (ev) plan._lastSeq = ev.seq;
  return ev;
}
function emp3EmitPlanStep(plan, stepText) {
  if (!plan) return null;
  var ev = _emp3EvA('emp.act', (plan.storeId != null ? plan.storeId : null),
    { planId: plan.id, step: plan.ix, stepText: stepText, ix: plan.ix, goalKind: (plan.goalKind || null) },
    plan._lastSeq || 0);
  if (ev) plan._lastSeq = ev.seq;
  return ev;
}
function emp3EmitPlanCompleted(plan, healthDelta) {
  if (!plan) return null;
  var p = {
    planId: plan.id, storeId: (plan.storeId != null ? plan.storeId : null),
    goalKind: (plan.goalKind || null), kind: (plan.kind || null),
  };
  if (typeof healthDelta === 'number') p.healthDelta = healthDelta;
  return _emp3EvA('emp.plan.completed', p.storeId, p, plan._lastSeq || 0);
}
function emp3EmitPlanEscalated(plan) {
  if (!plan) return null;
  return _emp3EvA('emp.plan.escalated', (plan.storeId != null ? plan.storeId : null),
    { planId: plan.id, storeId: (plan.storeId != null ? plan.storeId : null), goalKind: (plan.goalKind || null), kind: (plan.kind || null) },
    plan._lastSeq || 0);
}

/* ---- 日界：emp3DayClose（_onDayBoundary 末尾调用，须在 settleDay 之后） ----
 * 每店 1 条 emp.daySummary（Tier A，day 显式取结算日）；revHist 回填（perStore.revC）；
 * 过夜疲劳 −40、dishesDone 清零、resting 且 ≤30 者回 idle；
 * dayStats 只留近 7 天（只清 day−8 及更早，day−1 须保留，口碑域读它）；
 * 计划只留近 30 天（进行中计划不受清理影响）。 */
function emp3DayClose(day) {
  var t0 = _emp3PerfNow();
  try {
    var e3 = emp3State();
    if (!e3 || !e3.seeded) return false;
    if (typeof day !== 'number') day = _emp3Day() - 1;
    if (e3.daySummaryDone >= day) return false;
    e3.daySummaryDone = day;
    var stores = _emp3Stores();
    var revByStore = {};
    try {
      if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && Array.isArray(SIM.lastSettle.perStore)) {
        for (var ri = 0; ri < SIM.lastSettle.perStore.length; ri++) {
          var ps = SIM.lastSettle.perStore[ri];
          if (ps && ps.storeId != null) revByStore[ps.storeId] = ps.revC || 0;
        }
      }
    } catch (err) {}
    for (var i = 0; i < stores.length; i++) {
      var st = stores[i];
      if (!st || st.id == null) continue;
      if (revByStore[st.id] != null) {
        if (!Array.isArray(e3.revHist[st.id])) e3.revHist[st.id] = [];
        e3.revHist[st.id].push(revByStore[st.id]);
        if (e3.revHist[st.id].length > EMP3_REVHIST_DAYS) e3.revHist[st.id].splice(0, e3.revHist[st.id].length - EMP3_REVHIST_DAYS); /* v2.81 超长一次截断 */
      }
      var ds = _emp3DayStat(day, st.id);
      if (ds) {
        ds.cookMinAvg = ds.cookN ? _emp3Round1(ds.cookSumMin / ds.cookN) : null;
        ds.fulfilAvgMin = ds.fulfilN ? _emp3Round1(ds.fulfilSumMin / ds.fulfilN) : null;
        ds.cookAvgMin = ds.fulfilAvgMin;
        var list = _emp3StaffOf(st.id);
        var fSum = 0, fN = 0;
        if (list) for (var j = 0; j < list.length; j++) { fSum += list[j].fatigue; fN++; }
        ds.avgFatigue = fN ? _emp3Round1(fSum / fN) : 0;
      }
      /* 店员满意度日界漂移 + 走人（v2.75）：先按当日收工疲劳与缺编
       * 漂移（过夜恢复前读疲劳），再看有没有店员跌到走人线——店长
       * 去留不走这里，每店每天至多走 1 人（最不满意的先走），排班
       * 随即出现真实缺口。来客那一截仍只走 staffServiceFactor 一个
       * 出口，人走了不再另乘来客。 */
      var satList = _emp3StaffOf(st.id);
      if (satList && satList.length) {
        var satTarget = (typeof st.staff === 'number' && isFinite(st.staff) && st.staff > 0)
          ? Math.min(EMP3_RECRUIT_TARGET_MAX, Math.floor(st.staff)) : satList.length;
        var understaffed = satList.length < satTarget;
        /* 缺口顶班加班费（v2.77 因果联动）：今天店里就缺着
         * 人（走人是今晚的事，不算今天的缺口），在岗的人顶
         * 班，按缺口人数真扣现金、一天封顶；只扣现金这一
         * 处，人累招呼慢已走满意度链，不另乘来客、不双计。
         * 没缺口一分不扣（开局零变化）；现金不够付多少记
         * 多少、欠的在日汇总里明说，不把现金扣成负数。 */
        var mgrDef = _emp3CountRoles(satList).manager < 1 ? 1 : 0;
        var gapToday = Math.max(0, satTarget - satList.length - mgrDef);
        var overtimeDue = _recruitOvertimeYuan(gapToday);
        if (overtimeDue > 0) {
          var overtimePay = Math.min(overtimeDue,
            Math.max(0, Math.floor(_recruitCash())));
          var overtimePaid = 0;
          if (overtimePay > 0 && _recruitSpend(overtimePay,
              '缺口顶班加班费（' + (st.name || '门店') + '缺 ' + gapToday + ' 人）')) {
            overtimePaid = overtimePay;
          }
          if (ds) {
            ds.overtimeGap = gapToday;
            ds.overtimeDueYuan = overtimeDue;
            ds.overtimeYuan = overtimePaid;
          }
          var rsOt = _recruitStoreState(e3, st.id, false);
          if (rsOt) {
            _recruitLog(rsOt, day, '店里缺 ' + gapToday +
              ' 人，在岗的人顶班，今天加班费 ¥' +
              overtimePaid.toLocaleString() + ' 已从账上扣' +
              (overtimePaid < overtimeDue
                ? '（应付 ¥' + overtimeDue.toLocaleString() +
                  '，账上现金不够，余下的先欠着）' : '') +
              '；人补齐就停。');
          }
        }
        for (var sj = 0; sj < satList.length; sj++) {
          _emp3SatDayDrift(satList[sj], understaffed);
        }
        var quitCand = null;
        for (var qj = 0; qj < satList.length; qj++) {
          var qe = satList[qj];
          if (!qe || qe.role === 'manager') continue;
          if (!_emp3SatValid(qe.satisfaction) || qe.satisfaction > EMP3_SAT_QUIT_LINE) continue;
          if (!quitCand || qe.satisfaction < quitCand.satisfaction
            || (qe.satisfaction === quitCand.satisfaction && (qe.seq || 0) < (quitCand.seq || 0))) {
            quitCand = qe;
          }
        }
        if (quitCand && EMP3_SAT_QUIT_PER_DAY > 0) {
          var qIdx = satList.indexOf(quitCand);
          if (qIdx >= 0) satList.splice(qIdx, 1);
          /* 缺口记账（v2.76）：人走了位置空着，靠发布招聘补，
           * 打开详情不再自动来新人。 */
          _recruitNoteVacancy(st.id, quitCand.role, day);
          if (ds) ds.quits = (typeof ds.quits === 'number' ? ds.quits : 0) + 1;
          _emp3EvB('emp.quit', st.id,
            { empId: quitCand.id, role: quitCand.role, satisfaction: quitCand.satisfaction }, 0);
        }
      }
      var payload = null;
      try { payload = JSON.parse(JSON.stringify(ds || {})); } catch (err2) { payload = ds || {}; }
      payload.storeId = st.id;
      payload.day = day;
      _emp3EvA('emp.daySummary', st.id, payload, 0, day, 0);
      var list2 = _emp3StaffOf(st.id);
      if (list2) {
        for (var k = 0; k < list2.length; k++) {
          var e = list2[k];
          e.fatigue = Math.max(0, e.fatigue - EMP3_OVERNIGHT_RECOVER);
          e.dishesDone = 0;
          if (e.state === 'resting' && e.fatigue <= EMP3_REST_UNTIL) {
            e.state = 'idle';
            _emp3EvB('emp.rest.end', st.id, { empId: e.id, role: e.role, fatigue: _emp3Round1(e.fatigue) }, 0);
          }
        }
      }
    }
    /* 招聘日界（v2.76）：新的一天开始，候选人到店 / 等太久去别家 */
    _recruitTick(e3, day + 1);
    var cut = day - 8;
    for (var d in e3.dayStats) { if (+d <= cut) delete e3.dayStats[d]; }
    var pcut = day - EMP3_PLAN_KEEP_DAYS;
    for (var pi = e3.plans.length - 1; pi >= 0; pi--) {
      var p = e3.plans[pi];
      if (p.status !== '进行中' && typeof p.created === 'number' && p.created < pcut) e3.plans.splice(pi, 1);
    }
    e3._day = day;
    return true;
  } finally { _emp3PerfAdd(_emp3PerfNow() - t0); }
}

/* ---- §4.1 fin.daySummary：日汇总快照（_onDayBoundary 内生成，Tier A，1 条） ----
 * day 为规则运行日（_onDayBoundary 的 day 参数，即 SIM.day）；快照数与六条规则
 * 现行读取口径逐项对应：health（ops/qa）、invDays（scm，row[3]）、budgetExec
 * （fin，与 _finRule 同表达式同优先级）、promotable（hr：potential 高 +
 * perf ≥ 85 + 非总监）、dueProjects（proj：due − day ∈ [0,2] 未完成）。 */
function emp3BuildFinDaySummary(day) {
  if (typeof day !== 'number') day = _emp3Day();
  var payload = { day: day, health: {}, invDays: {}, budgetExec: {}, promotable: [], dueProjects: [] };
  try {
    var stores = _emp3Stores();
    for (var i = 0; i < stores.length; i++) {
      if (stores[i] && stores[i].id != null) payload.health[stores[i].id] = (typeof stores[i].health === 'number') ? stores[i].health : 80;
    }
  } catch (e) {}
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.data && typeof SIM.data.inv === 'function') {
      var inv = SIM.data.inv() || [];
      for (var j = 0; j < inv.length; j++) {
        var row = inv[j];
        var name = row[0] || ('原料' + j);
        payload.invDays[name] = +row[3] || 0;
      }
    }
  } catch (e) {}
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.data && typeof SIM.data.depts === 'function') {
      var depts = SIM.data.depts() || [];
      for (var k = 0; k < depts.length; k++) {
        var d = depts[k];
        var held = (typeof BUDGET_HELD !== 'undefined' && BUDGET_HELD) ? (BUDGET_HELD[d.id] || 0) : 0;
        var exec = (d.used || 0) + held / ((d.budget || 1) * 10000) * 100;
        payload.budgetExec[d.id] = Math.round(exec * 10) / 10;
      }
    }
  } catch (e) {}
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.data && typeof SIM.data.emps === 'function') {
      var emps = SIM.data.emps() || [];
      for (var m = 0; m < emps.length; m++) {
        var em = emps[m];
        if (em.potential === '高' && em.perf >= 85 && em.level !== '总监') {
          payload.promotable.push({ id: em.id, name: em.name, dept: em.dept, perf: em.perf, pos: em.pos || '' });
        }
      }
    }
  } catch (e) {}
  try {
    var rows = [];
    if (typeof projAll === 'function') { try { rows = projAll(); } catch (e2) { rows = []; } }
    else if (typeof XPROJ !== 'undefined' && XPROJ) rows = XPROJ;
    for (var n = 0; n < rows.length; n++) {
      var pr = rows[n];
      if (!pr || pr.st === '已完成' || typeof pr.due !== 'number') continue;
      if (pr.due - day >= 0 && pr.due - day <= 2) {
        payload.dueProjects.push({ name: pr.name, dept: pr.dept, lead: pr.lead, due: pr.due, pr: pr.pr || 0 });
      }
    }
  } catch (e) {}
  /* 同日只发一次 fin.daySummary 事件（别名重跑不重发），但每次调用都返回
   * 按当前状态重算的新快照——规则读数与现行扫描一致。 */
  var _e3s = emp3State();
  if (!_e3s || _e3s._finSummaryDay !== day) {
    _emp3EvA('fin.daySummary', null, payload, 0, day, 0);
    if (_e3s) _e3s._finSummaryDay = day;
  }
  return payload;
}

/* ---- §4.1 store.health.drop 穿越事件（GAME.mut.stores.setHealth 内调用） ----
 * 跌破 75 / 70 时各发一次；回升到阈值 +5 以上才重整（≥80 重整 75 线、≥75 重整
 * 70 线），防 74↔75 来回横跳刷事件。首次观测以 oldH 为基线（已在阈值下的店
 * 不补发穿越事件；慢性低健康由 fin.daySummary 快照兜底）。 */
function emp3NoteHealth(storeId, oldH, newH) {
  var e3 = emp3State();
  if (!e3 || storeId == null) return;
  var n = (typeof newH === 'number') ? newH : 80;
  var lines = e3.healthLines[storeId];
  if (!lines) {
    var seedH = (typeof oldH === 'number') ? oldH : n;
    lines = e3.healthLines[storeId] = { below75: seedH < 75, below70: seedH < 70 };
  }
  if (!lines.below75 && n < 75) {
    lines.below75 = true;
    _emp3EvA('store.health.drop', storeId, { storeId: storeId, health: n, line: 75 }, 0);
  } else if (lines.below75 && n >= 80) {
    lines.below75 = false;
  }
  if (!lines.below70 && n < 70) {
    lines.below70 = true;
    _emp3EvA('store.health.drop', storeId, { storeId: storeId, health: n, line: 70 }, 0);
  } else if (lines.below70 && n >= 75) {
    lines.below70 = false;
  }
}

/* ---- §2.7 聚合店班次汇总（不建个体；批次生成时由接线调入） ---- */
function emp3AggNote(aggId, staff, orders, expectedTraffic) {
  var e3 = emp3State();
  if (!e3 || aggId == null) return null;
  var loadRatio = 0;
  if (typeof expectedTraffic === 'number' && expectedTraffic > 0) loadRatio = (orders || 0) / expectedTraffic;
  var avgFatigue = _emp3Clamp(Math.round(EMP3_AGG_FATIGUE_BASE + EMP3_AGG_FATIGUE_LOAD * loadRatio), 0, EMP3_AGG_FATIGUE_MAX);
  e3.agg[aggId] = { staff: (typeof staff === 'number' ? staff : 0), avgFatigue: avgFatigue };
  return e3.agg[aggId];
}

/* ---- 配送接线：外卖单的厨师派单（delivAcceptOrder 内调用） ----
 * emp3AssignDelivCook：派单成功时置 o._emp3Cook = true 并写定 o._cookMin，
 * delivery.js:382-383 的本地重算须跳过（防 kitchenPrepFactor 双乘）。
 * emp3DelivCookDone：_delivStep 的 cooking → ready 转移点调用；fulfilMin 以
 * 配送时间线为准（cooked − placed），厨师归队 / 疲劳结算走 emp3CookDone。 */
function emp3AssignDelivCook(order) {
  if (!order || order.storeId == null) return null;
  var store = _emp3StoreById(order.storeId);
  if (!store) return null;
  var res = emp3AssignCook(store, order);
  if (!res) return null;
  order._emp3Cook = true;
  order._emp3ChefId = res.chefId;
  order._cookMin = res.cookMin;
  return res;
}
function emp3DelivCookDone(order) {
  if (!order || order.storeId == null || !order._emp3ChefId) return null;
  var store = _emp3StoreById(order.storeId);
  if (!store) return null;
  var fulfilMin = null;
  try {
    if (order.timeline && order.timeline.cooked != null && order.timeline.placed != null) {
      fulfilMin = _emp3Round1(order.timeline.cooked - order.timeline.placed);
    }
  } catch (e) {}
  var c = {
    _emp3ChefId: order._emp3ChefId,
    _emp3CookMin: order._cookMin,
    _emp3QueueWaitMin: (fulfilMin != null && typeof order._cookMin === 'number')
      ? _emp3Round1(Math.max(0, fulfilMin - order._cookMin)) : 0,
    seq: 0,
  };
  return emp3CookDone(store, c);
}

/* ---- 只读查询（供 GAME.sel 薄代理与界面） ---- */
function emp3Count(storeId) {
  var e3 = emp3State();
  if (!e3) return 0;
  if (storeId != null) {
    var l = e3.staff[storeId];
    return Array.isArray(l) ? l.length : 0;
  }
  var n = 0;
  for (var k in e3.staff) if (Array.isArray(e3.staff[k])) n += e3.staff[k].length;
  return n;
}
function emp3AvgFatigue(storeId) {
  var e3 = emp3State();
  if (!e3) return 0;
  var sum = 0, n = 0;
  var add = function (l) { for (var i = 0; i < l.length; i++) { sum += l[i].fatigue; n++; } };
  if (storeId != null) {
    var l = e3.staff[storeId];
    if (Array.isArray(l)) add(l);
  } else {
    for (var k in e3.staff) if (Array.isArray(e3.staff[k])) add(e3.staff[k]);
  }
  return n ? _emp3Round1(sum / n) : 0;
}
function emp3CookAvgMinToday(storeId) {
  var e3 = emp3State();
  if (!e3) return 0;
  var day = _emp3Day();
  if (storeId != null) {
    var v = emp3CookAvgMin(storeId, day);
    return (v == null) ? 0 : v;
  }
  var byDay = e3.dayStats[day];
  if (!byDay) return 0;
  var sum = 0, n = 0;
  for (var k in byDay) {
    var ds = byDay[k];
    if (ds && ds.fulfilN) { sum += ds.fulfilSumMin; n += ds.fulfilN; }
  }
  return n ? _emp3Round1(sum / n) : 0;
}
function emp3CookMinAvgToday(storeId) {
  var e3 = emp3State();
  if (!e3) return 0;
  var day = _emp3Day();
  var sum = 0, n = 0;
  var add = function (ds) { if (ds && ds.cookN) { sum += ds.cookSumMin; n += ds.cookN; } };
  if (storeId != null) {
    var byDay = e3.dayStats[day];
    if (byDay) add(byDay[storeId]);
  } else {
    var byDay2 = e3.dayStats[day];
    if (byDay2) for (var k in byDay2) add(byDay2[k]);
  }
  return n ? _emp3Round1(sum / n) : 0;
}
function emp3QueueWaitToday(storeId) {
  var e3 = emp3State();
  if (!e3) return 0;
  var day = _emp3Day();
  var sum = 0, n = 0;
  var add = function (ds) { if (ds && ds.queueWaitN) { sum += ds.queueWaitSumMin; n += ds.queueWaitN; } };
  if (storeId != null) {
    var byDay = e3.dayStats[day];
    if (byDay) add(byDay[storeId]);
  } else {
    var byDay2 = e3.dayStats[day];
    if (byDay2) for (var k in byDay2) add(byDay2[k]);
  }
  return n ? _emp3Round1(sum / n) : 0;
}

/* ---- 门店招聘动作（v2.76）：发布 → 等候选人到店 → 录用 / 放弃 ----
 * 钱只走现有现金出口 GAME.mut.money.spend；拒绝（没缺口、重复
 * 发布、现金不够、候选人没到/已走）明说原因且零副作用——先把
 * 校验全做完，最后才扣钱、改状态。候选人按 (种子, 门店, 发布
 * 序号, 缺口, 位次) 确定性生成，同一存档重演结果一致；候选人
 * 与发布记录都带 storeId，录用时逐项核对，防串店。 */
var _RECRUIT_SURNAMES = ['王', '李', '张', '刘', '陈', '杨', '黄', '周', '吴', '徐', '孙', '胡', '朱', '高', '林', '何'];
var _RECRUIT_GIVEN = ['子涵', '雨泽', '思远', '一诺', '浩然', '欣怡', '嘉琪', '梓航', '天宇', '雨萱', '俊杰', '婉婷', '子豪', '诗涵', '宇轩', '梦琪', '天翔', '雪儿', '博文', '思琪'];
function _recruitCash() {
  try { return GAME.state.money.cash || 0; } catch (e) { return 0; }
}
function _recruitSpend(yuan, why) {
  yuan = Math.round(yuan);
  if (!(yuan > 0)) return false;
  try { return !!(GAME.mut && GAME.mut.money && GAME.mut.money.spend(yuan, why)); } catch (e) { return false; }
}
function _recruitFee(vacancies) {
  var fee = 0;
  for (var i = 0; i < vacancies.length; i++) {
    var v = vacancies[i];
    if (v && _recruitRoleValid(v.role)) fee += EMP3_RECRUIT_FEE_YUAN[v.role];
  }
  return fee;
}
function _recruitWaitDays(vacancies) {
  var wait = 0;
  for (var i = 0; i < vacancies.length; i++) {
    var v = vacancies[i];
    if (v && _recruitRoleValid(v.role)) {
      wait = Math.max(wait, EMP3_RECRUIT_WAIT_DAYS[v.role]);
    }
  }
  return wait;
}
/* 缺口顶班加班费一天多少（封顶）：总览明说、日界真扣同数 */
function _recruitOvertimeYuan(gap) {
  gap = (typeof gap === 'number' && isFinite(gap) && gap > 0) ? Math.floor(gap) : 0;
  return Math.min(EMP3_OVERTIME_STORE_DAY_MAX_YUAN,
    gap * EMP3_OVERTIME_PER_GAP_YUAN);
}
function _recruitMakeCandidate(storeId, postingSeq, vacIx, role, slot) {
  var rng = _emp3Rng(_emp3Hash(_emp3Seed() + '|recruit|' + storeId + '|' + postingSeq + '|' + vacIx + '|' + slot));
  var skill;
  if (role === 'chef') skill = EMP3_SKILL_CHEF_LO + Math.floor(rng() * EMP3_SKILL_CHEF_SPAN);
  else skill = EMP3_SKILL_FRONT_LO + Math.floor(rng() * EMP3_SKILL_FRONT_SPAN);
  var expYears = Math.floor(rng() * 9);
  var base = EMP3_RECRUIT_SALARY_BASE[role] || 4500;
  var salaryYuan = Math.round(base * (0.85 + skill / 200 + expYears * 0.01) / 100) * 100;
  var name = _RECRUIT_SURNAMES[Math.floor(rng() * _RECRUIT_SURNAMES.length)]
    + _RECRUIT_GIVEN[Math.floor(rng() * _RECRUIT_GIVEN.length)];
  return {
    id: 'cand_' + storeId + '_' + postingSeq + '_' + vacIx + '_' + slot,
    storeId: storeId, vacIx: vacIx, role: role, roleName: _emp3RoleName(role),
    name: name, skill: skill, expYears: expYears, salaryYuan: salaryYuan,
    trainFeeYuan: Math.round(salaryYuan / 2),
  };
}
/* 日界推进：到日子候选人到店；到店后等满 7 天没录用的去别家，
 * 候选人走光了这一条招聘就结束（缺口还在，可重新发布）。 */
function _recruitTick(e3, day) {
  if (!e3 || typeof day !== 'number' || !isFinite(day)) return;
  if (!e3.recruit || typeof e3.recruit !== 'object' ||
      !e3.recruit.stores || typeof e3.recruit.stores !== 'object') return;
  for (var storeId in e3.recruit.stores) {
    var rs = _recruitStoreState(e3, storeId, false);
    if (!rs || !rs.posting) continue;
    var p = rs.posting;
    if (p.status === 'waiting' && day >= p.arriveDay) {
      p.status = 'arrived';
      _recruitLog(rs, day, '候选人到店了，' + p.candidates.length + ' 位等着店里挑。');
    }
    if (p.status === 'arrived' && day > p.arriveDay + EMP3_RECRUIT_CAND_WAIT_DAYS) {
      _recruitLog(rs, day, '候选人等了 ' + EMP3_RECRUIT_CAND_WAIT_DAYS + ' 天没等到录用，去别家了。');
      rs.posting = null;
    }
  }
}
function _recruitCloseIfEmpty(rs, day) {
  if (rs.posting && rs.posting.status === 'arrived' &&
      Array.isArray(rs.posting.candidates) && !rs.posting.candidates.length) {
    rs.posting = null;
    if (rs.vacancies.length) _recruitLog(rs, day, '这一轮候选人都定完了，店里还缺 ' + rs.vacancies.length + ' 人，要补还得再发布招聘。');
  }
}
/* 只读总览（界面用）：缺口、发布费、要等几天、正在招的进度与
 * 候选人。不补人、不扣钱；只顺手把到日子的候选人推进到店。 */
function emp3RecruitOverview(storeId) {
  var e3 = emp3State();
  if (!e3 || storeId == null) return null;
  var store = _emp3StoreById(storeId);
  var list = _emp3StaffOf(storeId);
  if (!store || !list || !list.length) return null;
  var day = _emp3Day();
  _recruitTick(e3, day);
  var staffN = (typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
    ? Math.min(EMP3_RECRUIT_TARGET_MAX, Math.floor(store.staff)) : list.length;
  var rs = _recruitStoreState(e3, storeId, false);
  /* 先对账（v2.77）：编制调低后缺口当场消失，总览不报旧缺口 */
  if (rs) _recruitReconcile(e3, store, list, staffN);
  rs = _recruitStoreState(e3, storeId, false);
  var vacancies = rs ? rs.vacancies.slice() : [];
  if (!rs) {
    var gap0 = Math.max(0, staffN - list.length - (_emp3CountRoles(list).manager < 1 ? 1 : 0));
    vacancies = _recruitInferRoles(list, staffN, gap0).map(function (role) {
      return { role: role, sinceDay: day };
    });
  }
  var posting = null;
  if (rs && rs.posting) {
    posting = {
      id: rs.posting.id, status: rs.posting.status,
      publishedDay: rs.posting.publishedDay, arriveDay: rs.posting.arriveDay,
      feeYuan: rs.posting.feeYuan,
      candidates: rs.posting.status === 'arrived' ? rs.posting.candidates.slice() : [],
      candCount: rs.posting.candidates.length,
    };
  }
  return {
    storeId: storeId, storeName: store.name || '', day: day,
    staffN: staffN, onDuty: list.length, gap: vacancies.length,
    vacancies: vacancies.map(function (v) {
      return { role: v.role, roleName: _emp3RoleName(v.role), sinceDay: v.sinceDay };
    }),
    feeYuan: _recruitFee(vacancies), waitDays: _recruitWaitDays(vacancies),
    posting: posting, cashYuan: _recruitCash(),
    log: rs ? rs.log.slice(-4) : [],
    rampDays: EMP3_RECRUIT_RAMP_DAYS,
    /* 缺口顶班加班费（v2.77）：缺口没补上，在岗的人顶班，
     * 每天真扣这么多（封顶），补上人就停。 */
    overtimePerDayYuan: _recruitOvertimeYuan(vacancies.length),
    overtimeNote: vacancies.length
      ? '缺口没补上，在岗的人顶班，每天加班费 ¥' +
        _recruitOvertimeYuan(vacancies.length).toLocaleString() +
        ' 从账上真扣（一天封顶 ¥' +
        EMP3_OVERTIME_STORE_DAY_MAX_YUAN.toLocaleString() +
        '），人补齐就停。'
      : '',
  };
}
function emp3RecruitPublish(storeId) {
  var e3 = emp3State();
  if (!e3 || storeId == null) return { ok: false, reason: '这家店还没排上班，先等店长把人排好。' };
  var store = _emp3StoreById(storeId);
  var list = _emp3StaffOf(storeId);
  if (!store || !list || !list.length) return { ok: false, reason: '这家店还没排上班，先等店长把人排好。' };
  var day = _emp3Day();
  _recruitTick(e3, day);
  var staffN = (typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
    ? Math.min(EMP3_RECRUIT_TARGET_MAX, Math.floor(store.staff)) : list.length;
  /* 先对账把缺口记准（只记账不补人），再逐项校验，最后才扣钱 */
  _recruitReconcile(e3, store, list, staffN);
  var rs = _recruitStoreState(e3, storeId, true);
  if (rs.posting) {
    return { ok: false, reason: rs.posting.status === 'waiting'
      ? '招聘已经发布了，候选人 ' + _emp3DateTxt(rs.posting.arriveDay) + ' 到店，不用重复发布。'
      : '候选人已经到店了，先把这一轮的人定下来。' };
  }
  if (!rs.vacancies.length) return { ok: false, reason: '店里人齐了，没有缺口，不用发布招聘。' };
  var fee = _recruitFee(rs.vacancies);
  if (_recruitCash() < fee) {
    return { ok: false, reason: '现金不够：发布招聘要 ¥' + fee.toLocaleString() + '，账上只有 ¥' + Math.round(_recruitCash()).toLocaleString() + '，招聘没发出去。' };
  }
  if (!_recruitSpend(fee, '门店招聘发布（' + (store.name || '门店') + '缺 ' + rs.vacancies.length + ' 人）')) {
    return { ok: false, reason: '现金不够，发布费没付出去，招聘没发出去。' };
  }
  var seq = ++e3.recruit.seq;
  var wait = _recruitWaitDays(rs.vacancies);
  var candidates = [];
  for (var vi = 0; vi < rs.vacancies.length; vi++) {
    for (var slot = 0; slot < EMP3_RECRUIT_CAND_PER_VAC; slot++) {
      candidates.push(_recruitMakeCandidate(storeId, seq, vi, rs.vacancies[vi].role, slot));
    }
  }
  rs.posting = {
    id: 'post_' + storeId + '_' + seq, storeId: storeId, seq: seq,
    status: 'waiting', publishedDay: day, arriveDay: day + wait,
    feeYuan: fee, roles: rs.vacancies.map(function (v) { return v.role; }),
    candidates: candidates,
  };
  _recruitLog(rs, day, '发布了招聘，缺 ' + rs.vacancies.length + ' 人，发布费 ¥' + fee.toLocaleString() + '，候选人约 ' + _emp3DateTxt(day + wait) + ' 到店。');
  return { ok: true, feeYuan: fee, arriveDay: day + wait, gap: rs.vacancies.length };
}
function _recruitFindCandidate(rs, storeId, candId) {
  if (!rs || !rs.posting) return null;
  var cs = Array.isArray(rs.posting.candidates) ? rs.posting.candidates : [];
  for (var i = 0; i < cs.length; i++) {
    if (cs[i] && cs[i].id === candId && String(cs[i].storeId) === String(storeId)) return cs[i];
  }
  return null;
}
function emp3RecruitHire(storeId, candId) {
  var e3 = emp3State();
  if (!e3 || storeId == null) return { ok: false, reason: '这家店还没排上班。' };
  var store = _emp3StoreById(storeId);
  var list = _emp3StaffOf(storeId);
  if (!store || !list || !list.length) return { ok: false, reason: '这家店还没排上班。' };
  var day = _emp3Day();
  _recruitTick(e3, day);
  /* 先对账（v2.77）：编制调低到与在岗齐平，缺口已关闭，
   * 不能再录用超编、白付培训费。 */
  var staffN = (typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
    ? Math.min(EMP3_RECRUIT_TARGET_MAX, Math.floor(store.staff)) : list.length;
  if (_recruitStoreState(e3, storeId, false)) {
    _recruitReconcile(e3, store, list, staffN);
  }
  var rs = _recruitStoreState(e3, storeId, false);
  if (!rs || !rs.posting) return { ok: false, reason: '现在没有在招的人，先发布招聘。' };
  if (rs.posting.status !== 'arrived') {
    return { ok: false, reason: '候选人还没到店，要等到 ' + _emp3DateTxt(rs.posting.arriveDay) + '。' };
  }
  if (!rs.vacancies.length || list.length >= staffN) {
    return { ok: false, reason: '店里编制已经满了，缺口没了，这位先不录用，也不用付培训费。' };
  }
  var cand = _recruitFindCandidate(rs, storeId, candId);
  if (!cand) return { ok: false, reason: '这位候选人已经不在等了，换一位看看。' };
  var vacIx = -1;
  for (var i = 0; i < rs.vacancies.length; i++) {
    if (rs.vacancies[i].role === cand.role) { vacIx = i; break; }
  }
  if (vacIx < 0) return { ok: false, reason: '店里' + cand.roleName + '已经不缺人了，这位先不录用。' };
  if (_recruitCash() < cand.trainFeeYuan) {
    return { ok: false, reason: '现金不够：录用' + cand.name + '要付入职培训费 ¥' + cand.trainFeeYuan.toLocaleString() + '，账上只有 ¥' + Math.round(_recruitCash()).toLocaleString() + '，人没录成。' };
  }
  if (!_recruitSpend(cand.trainFeeYuan, '新人入职培训（' + (store.name || '门店') + ' · ' + cand.name + '）')) {
    return { ok: false, reason: '现金不够，入职培训费没付出去，人没录成。' };
  }
  /* 新人到岗：手艺、期望月薪按候选人本人的，班次往人少的一边排 */
  var seqNext = 0, perRoleMax = 0;
  for (var j = 0; j < list.length; j++) {
    if (!list[j] || typeof list[j] !== 'object') continue;
    if (typeof list[j].seq === 'number' && isFinite(list[j].seq) &&
        list[j].seq >= seqNext) seqNext = Math.floor(list[j].seq) + 1;
    if (list[j].role === cand.role) {
      var n = parseInt(String(list[j].id).slice(-2), 10);
      if (!isNaN(n) && n > perRoleMax) perRoleMax = n;
    }
  }
  var shiftSt = _emp3ShiftState(list);
  _emp3BackfillShifts(list, shiftSt);
  var emp = _emp3MakeEmp(storeId, cand.role, perRoleMax + 1, seqNext, _emp3PickShift(shiftSt, cand.role));
  emp.id = emp.id + 'h' + (++rs.hireSeq);
  emp.name = cand.name;
  emp.skill = cand.skill;
  emp.hireDay = day;
  emp.salaryYuan = cand.salaryYuan;
  emp.expYears = cand.expYears;
  list.push(emp);
  rs.vacancies.splice(vacIx, 1);
  /* 同一个缺口的另一位候选人就不用再等了 */
  rs.posting.candidates = rs.posting.candidates.filter(function (c) { return c.vacIx !== cand.vacIx; });
  _recruitLog(rs, day, cand.name + '（' + cand.roleName + '）录用了，今天到岗，头 ' + EMP3_RECRUIT_RAMP_DAYS + ' 天还在上手。');
  _recruitCloseIfEmpty(rs, day);
  _emp3EvB('emp.hire', storeId, { empId: emp.id, role: emp.role, name: emp.name }, 0);
  return {
    ok: true, emp: emp, trainFeeYuan: cand.trainFeeYuan,
    gapLeft: rs.vacancies.length, rampDays: EMP3_RECRUIT_RAMP_DAYS,
  };
}
function emp3RecruitAbandon(storeId, candId) {
  var e3 = emp3State();
  if (!e3 || storeId == null) return { ok: false, reason: '这家店还没排上班。' };
  var day = _emp3Day();
  _recruitTick(e3, day);
  var store = _emp3StoreById(storeId);
  var list = _emp3StaffOf(storeId);
  if (store && list && list.length && _recruitStoreState(e3, storeId, false)) {
    var staffN = (typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
      ? Math.min(EMP3_RECRUIT_TARGET_MAX, Math.floor(store.staff)) : list.length;
    _recruitReconcile(e3, store, list, staffN);
  }
  var rs = _recruitStoreState(e3, storeId, false);
  if (!rs || !rs.posting) return { ok: false, reason: '现在没有在招的人。' };
  if (rs.posting.status !== 'arrived') {
    return { ok: false, reason: '候选人还没到店，要等到 ' + _emp3DateTxt(rs.posting.arriveDay) + '。' };
  }
  var cand = _recruitFindCandidate(rs, storeId, candId);
  if (!cand) return { ok: false, reason: '这位候选人已经不在等了。' };
  rs.posting.candidates = rs.posting.candidates.filter(function (c) { return c.id !== candId; });
  _recruitLog(rs, day, '没录用' + cand.name + '（' + cand.roleName + '），发布费不退。');
  _recruitCloseIfEmpty(rs, day);
  return { ok: true, gapLeft: rs.vacancies.length };
}

/* ---- 对外对象 ---- */
var EMP3 = {
  state: emp3State, ensure: emp3Ensure, ensureStore: emp3EnsureStore,
  shiftCounts: emp3ShiftCounts,
  ready: function () { return EMP3_READY; },
  skillF: emp3SkillF, fatigueF: emp3FatigueF, kitchenPrepF: emp3KitchenPrepF, cookMinFor: emp3CookMinFor,
  assignCook: emp3AssignCook, cookDone: emp3CookDone, noteLost: emp3NoteLost,
  serveStart: emp3ServeStart, serveDone: emp3ServeDone, payDone: emp3PayDone,
  restTick: emp3RestTick, restChef: emp3RestChef, recallChef: emp3RecallChef,
  mgrTick: emp3MgrTick, mgrTickAll: emp3MgrTickAll, goalUtilities: emp3GoalUtilities,
  dayClose: emp3DayClose, dayStat: emp3DayStat, cookAvgMin: emp3CookAvgMin,
  regionalScore: emp3RegionalScore, regionalPick: emp3PickRegionalTarget, revPct: emp3RevPct,
  peekEscalation: emp3PeekEscalation, takeEscalation: emp3TakeEscalation,
  noteHealth: emp3NoteHealth, buildFinDaySummary: emp3BuildFinDaySummary, aggNote: emp3AggNote,
  assignDelivCook: emp3AssignDelivCook, delivCookDone: emp3DelivCookDone,
  emitPlanCreated: emp3EmitPlanCreated, emitPlanStep: emp3EmitPlanStep,
  emitPlanCompleted: emp3EmitPlanCompleted, emitPlanEscalated: emp3EmitPlanEscalated,
  resetRuntime: emp3ResetRuntime, resetRng: emp3ResetRng,
  clearOrphanedOrders: emp3ClearOrphanedOrders,
  satInit: _emp3SatInit,
  count: emp3Count, avgFatigue: emp3AvgFatigue, cookAvgMinToday: emp3CookAvgMinToday,
  cookMinAvgToday: emp3CookMinAvgToday, queueWaitToday: emp3QueueWaitToday,
  effectiveSkill: emp3EffectiveSkill,
  recruitOverview: emp3RecruitOverview, recruitPublish: emp3RecruitPublish,
  recruitHire: emp3RecruitHire, recruitAbandon: emp3RecruitAbandon,
};
/* 招聘动作挂到 GAME.mut.recruit / GAME.sel.recruitOverview（守卫
 * 注册，不覆盖已有；界面按钮走这里，与 talentDeep 同款）。 */
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.mut && !GAME.mut.recruit) {
    GAME.mut.recruit = {
      publish: emp3RecruitPublish, hire: emp3RecruitHire, abandon: emp3RecruitAbandon,
    };
  }
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && !GAME.sel.recruitOverview) {
    GAME.sel.recruitOverview = emp3RecruitOverview;
  }
} catch (e) {}

EMP3_READY = true;

/* 启动补跑（新鲜开局）：twinsave 块的启动代码在 cust2/emp3 加载前执行，SIM.tick
 * 会走旧聚合/旗舰回退，7:00 至今全按旧口径算；故那里只记 pending（见 save.js
 * twinRunBootCatchUp），到这里 cust2 + emp3 皆已就绪，同步补跑 7:00 至今，
 * 走 cust2 + emp3 真实路径。已读档的启动不跑（pending 未置）。 */
try { if (typeof window !== 'undefined' && window.__twinCatchUpPending && typeof twinRunBootCatchUp === 'function') twinRunBootCatchUp(); } catch (e) {}

/* ================= 人才深化（v2.45）：管培生 / 内部竞聘 / 股权激励落地 =================
 * 三件事都落在真实花名册（GAME.state.employees.list）与公司现金
 * （GAME.mut.money 真账）上：
 * ① 管培生：招募花招聘费+入职培训费，人真进花名册占编制；门店与总部
 *    轮岗三段、每段 45 天，轮岗期间每月扣培养费；结业按轮岗表现定级
 *    定岗、涨月薪，优秀者进晋升快车道（潜力高、培训次数记满三段）；
 *    培养期间按月薪/负荷/满意度演算流失，走了编制收回、已花的钱沉没。
 * ② 内部竞聘：岗位空缺发布后员工报名（也可自动圈人报名），按能力/
 *    绩效/资历/培训/同部门经验真实评分，胜出者真调岗涨薪、原岗位空出，
 *    落选者满意度受挫，老板可花钱安抚（谈话+培训名额）；外部招聘作
 *    对照：猎头费按月薪 1.5 倍 + 入职培训，内部上岗只花评审交接费，
 *    省下的钱明算账。无人报名或老板改主意可走外部招聘真招人。
 * ③ 股权激励落地消费：只读消费 v2.43 capital 的期权授予
 *    （GAME.state.capital.listingPrep.esop.grants 与 equityStruct），
 *    不改 capital.js。归属到期发提醒；员工行权决策按行权价与公司
 *    每股估值、本人月薪承受力演算，行权走 capital 既有入口
 *    capEsopExercise（行权款真进公司现金、份额池转员工持股），本人
 *    投入/持股/分红/回购记在个人台账；持股分红按已行权比例分到人
 *    （代扣 20% 个税，若 capital 分红已把这份记进公司应付则冲应付、
 *    不重复扣现金）；离职回购按行权价与每股估值孰高结算，份额回池。
 *    capital 状态不可达时如实降级（reachable:false），不编持股数据。
 * 状态挂 GAME.state.employees.talentDeep（同培训/组织调整的存档路子，
 * 旧档无此键即全零）；读总览不建键、不花钱，默认开局零变化；动作与
 * 日界 talentDeepTick 才建键。tick 幂等：培养费按已付月数、提醒按已
 * 提醒归属股数、竞聘按状态、流失按上次检查日，重复跑不重复扣钱。
 * 集成挂日界：talentDeepTick()（无参读 GAME.state.time.day）。 */
var TALENT_DEEP_PARAMS = {
  trainee: {
    recruitYuan: 5000, onboardYuan: 3000, monthlyTrainYuan: 1500,
    salaryYuan: 8000, rotationDays: 45, rotations: 3,
    maxBatch: 20, maxActive: 40,
    gradeExcellent: 82, gradeGood: 72, gradePass: 60,
  },
  vacancy: {
    applyDays: 7, comfortYuan: 1000, internalCostYuan: 2000,
    externalFeeRate: 1.5, externalTrainYuan: 8000, autoApplicants: 5,
  },
  esop: { divTaxRate: 0.20, exerciseRefMultiple: 1.5, deadlineWarnDays: 30 },
};
var _TD_LEVEL_RANK = { '初级': 1, '中级': 2, '高级': 3, '资深': 4, '主管': 5, '经理': 6, '副总监': 7, '办公室副主任': 7, '总监': 8 };
var _TD_SURN = ['沈', '顾', '陆', '苏', '程', '傅', '谢', '韩', '唐', '冯', '董', '萧', '袁', '邓', '许', '彭', '吕', '卢', '蒋', '蔡', '贾', '丁', '魏', '薛', '叶', '阎', '余', '潘', '杜', '戴'];
var _TD_GIVEN = ['子涵', '雨泽', '思远', '一诺', '浩然', '欣怡', '嘉琪', '梓航', '天宇', '雨萱', '俊杰', '婉婷', '子豪', '诗涵', '宇轩', '梦琪', '天翔', '雪儿', '博文', '思琪', '嘉豪', '晓彤', '志豪', '丽娟', '建华', '晓峰', '丽丽', '海涛', '春梅', '文杰'];

function _emp3DateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _tdDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time && typeof GAME.state.time.day === 'number') return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _tdCash() {
  try { return GAME.state.money.cash || 0; } catch (e) { return 0; }
}
function _tdSpend(yuan, why) {
  yuan = Math.round(yuan);
  if (yuan <= 0) return false;
  try { return !!(GAME.mut && GAME.mut.money && GAME.mut.money.spend(yuan, why)); } catch (e) { return false; }
}
function _tdMoney(n) { return '¥' + Math.round(n || 0).toLocaleString(); }
function _tdHash01(s) { return (_emp3Hash(String(s)) % 100000) / 100000; }
function _tdBlank() {
  return {
    seq: 0, lastTickDay: -1, trainees: [], vacancies: [],
    personal: {}, grantLedger: {}, notices: [], ledger: [],
    stats: {
      traineeRecruited: 0, traineeGraduated: 0, traineeLeft: 0, traineeSpentYuan: 0,
      vacancyPosted: 0, vacancyInternal: 0, vacancyExternal: 0, comfortSpentYuan: 0,
      exerciseYuan: 0, divGrossYuan: 0, divNetYuan: 0, buybackYuan: 0,
    },
  };
}
/* 状态：create=false 只读不建键（默认开局零变化）；已有状态做懒补齐，
 * 残缺字段修正回可用形状，不丢已有记录。 */
function _tdState(create) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state || !GAME.state.employees) return null;
    var t = GAME.state.employees.talentDeep;
    if (!t || typeof t !== 'object') {
      if (!create) return null;
      t = GAME.state.employees.talentDeep = _tdBlank();
      return t;
    }
    var b = _tdBlank();
    if (typeof t.seq !== 'number') t.seq = 0;
    if (typeof t.lastTickDay !== 'number') t.lastTickDay = -1;
    if (!Array.isArray(t.trainees)) t.trainees = [];
    if (!Array.isArray(t.vacancies)) t.vacancies = [];
    if (!t.personal || typeof t.personal !== 'object') t.personal = {};
    if (!t.grantLedger || typeof t.grantLedger !== 'object') t.grantLedger = {};
    if (!Array.isArray(t.notices)) t.notices = [];
    if (!Array.isArray(t.ledger)) t.ledger = [];
    if (!t.stats || typeof t.stats !== 'object') t.stats = b.stats;
    for (var k in b.stats) if (typeof t.stats[k] !== 'number') t.stats[k] = 0;
    return t;
  } catch (e) { return null; }
}
function _tdRoster(seed) {
  try {
    var list = GAME.state.employees.list;
    if ((!list || !list.length) && seed && typeof seedTalent === 'function') { seedTalent(); list = GAME.state.employees.list; }
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}
function _tdEmpById(id) {
  var list = _tdRoster(false);
  for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
  return null;
}
function _tdDept(deptId) {
  try { if (typeof deptById === 'function') return deptById(deptId) || null; } catch (e) {}
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) if (DEPTS[i].id === deptId) return DEPTS[i];
    }
  } catch (e) {}
  return null;
}
function _tdDeptName(deptId) { var d = _tdDept(deptId); return d ? d.name : String(deptId || ''); }
function _tdNotice(t, kind, text) {
  t.notices.unshift({ day: _tdDay(), kind: kind, text: text });
  if (t.notices.length > 30) t.notices.length = 30;
}
function _tdLog(kind, text) {
  try { if (typeof logFlow === 'function') logFlow(kind, text); } catch (e) {}
}
function _tdFeed(deptName, actor, text) {
  try { if (typeof feedAdd === 'function') feedAdd(deptName, actor, text, '人事'); } catch (e) {}
}
function _tdCareerLog(e, text) {
  try { if (typeof careerLogAdd === 'function') careerLogAdd(e, text); } catch (err) {}
  try { if (typeof memAdd === 'function' && e && Array.isArray(e.memory)) memAdd(e, text, '成长'); } catch (err2) {}
}
function _tdSat(e) { return (e && typeof e.satisfaction === 'number') ? e.satisfaction : 70; }
function _tdStress(e) { return (e && typeof e.stress === 'number') ? e.stress : 50; }
function _tdBumpSat(e, dSat, dStress) {
  if (!e) return;
  e.satisfaction = _emp3Clamp(_tdSat(e) + dSat, 5, 98);
  e.stress = _emp3Clamp(_tdStress(e) + dStress, 5, 98);
}
function _tdNextEmpId() {
  var list = _tdRoster(false), max = 0;
  for (var i = 0; i < list.length; i++) if (+list[i].id > max) max = +list[i].id;
  var id = max + 1;
  try { if (typeof empSeq === 'number' && empSeq < id) empSeq = id; } catch (e) {}
  return id;
}
function _tdUniqueName(seedKey) {
  var used = {};
  _tdRoster(false).forEach(function (e) { used[e.name] = true; });
  for (var i = 0; i < 200; i++) {
    var h = _emp3Hash(seedKey + '|' + i);
    var name = _TD_SURN[h % _TD_SURN.length] + _TD_GIVEN[Math.floor(h / 31) % _TD_GIVEN.length];
    if (!used[name]) return name;
  }
  return '新人' + (_emp3Hash(seedKey) % 1000);
}
function _tdLedger(t, kind, yuan, text, key) {
  t.ledger.unshift({ day: _tdDay(), kind: kind, yuan: Math.round(yuan || 0), text: text, key: key || null });
  if (t.ledger.length > 60) t.ledger.length = 60;
}

/* ================= ① 管培生计划 ================= */
function talentDeepRecruitTrainees(count, opts) {
  opts = opts || {};
  var P = TALENT_DEEP_PARAMS.trainee;
  count = Math.floor(+count || 0);
  if (count < 1 || count > P.maxBatch) return { ok: false, reason: '一期管培生招 1–' + P.maxBatch + ' 人，这次要招 ' + count + ' 人不合规矩。' };
  var deptId = opts.deptId || 'ops';
  var dept = _tdDept(deptId);
  if (!dept) return { ok: false, reason: '没找到要去的部门，先选一个部门再招管培生。' };
  _tdRoster(true);
  var t = _tdState(true);
  if (!t) return { ok: false, reason: '员工名册还没准备好，招不了人。' };
  talentDeepTick();
  var active = t.trainees.filter(function (x) { return x.status === '轮岗中'; }).length;
  if (active + count > P.maxActive) return { ok: false, reason: '眼下还有 ' + active + ' 名管培生在轮岗，一次带不了这么多（上限 ' + P.maxActive + ' 人），等这一期结业再招。' };
  var salary = Math.max(4000, Math.round((+opts.salaryYuan || P.salaryYuan) / 100) * 100);
  var perHead = P.recruitYuan + P.onboardYuan;
  var cost = perHead * count;
  if (_tdCash() < cost) return { ok: false, reason: '现金只有 ' + _tdMoney(_tdCash()) + '，招 ' + count + ' 名管培生要先付招聘与入职培训费 ' + _tdMoney(cost) + '，还差 ' + _tdMoney(cost - _tdCash()) + '。' };
  if (!_tdSpend(cost, '管培生招募（' + count + ' 人）')) return { ok: false, reason: '现金不够，管培生的钱没付出去，人没招成。' };
  var day = _tdDay(), made = [];
  for (var i = 0; i < count; i++) {
    var seq = ++t.seq;
    var id = _tdNextEmpId();
    var name = _tdUniqueName('trainee|' + seq + '|' + day);
    var ability = 62 + Math.floor(_tdHash01('ab|' + seq) * 24);
    var perf = 65 + Math.floor(_tdHash01('pf|' + seq) * 25);
    var e = {
      id: id, name: name, dept: deptId, pos: '管培生（门店轮岗）', slot: '管培生',
      level: '初级', ability: ability, yrs: 0, salary: salary, workload: 85,
      perf: perf, skills: [], risk: '低', potential: ability >= 78 ? '高' : '中',
      joinDay: day, status: '试用期', succ: '', satisfaction: 72, stress: 45,
      trainCount: 0, careerLog: [],
    };
    _tdRoster(false).push(e);
    dept.hc = (dept.hc || 0) + 1;
    if ((dept.cap || dept.hc) < dept.hc) dept.cap = dept.hc;
    dept._x = null;
    var kinds = ['门店', '总部', '门店'];
    var rotations = kinds.map(function (kind, ix) {
      return {
        kind: kind,
        label: kind === '门店' ? (ix === 0 ? '门店轮岗' : '门店带班轮岗') : (dept.name + '轮岗'),
        startDay: day + ix * P.rotationDays, endDay: day + (ix + 1) * P.rotationDays,
        done: false, score: null,
      };
    });
    var rec = {
      id: 'TD' + seq, empId: id, name: name, deptId: deptId, targetPos: opts.pos || null,
      startDay: day, status: '轮岗中', rotationIx: 0, rotations: rotations,
      salaryYuan: salary, spentYuan: perHead, paidTrainMonths: 0, arrearsYuan: 0,
      lastCheckDay: day, grade: null, gradDay: null, fastTrack: false, leaveDay: null,
    };
    t.trainees.push(rec);
    made.push(rec);
    _tdCareerLog(e, '以管培生身份入职，先去门店轮岗');
  }
  t.stats.traineeRecruited += count;
  t.stats.traineeSpentYuan += cost;
  _tdLedger(t, '管培生招募', -cost, '招募 ' + count + ' 名管培生去' + dept.name + '，招聘与入职培训费 ' + _tdMoney(cost));
  _tdLog('管培生', '新招 ' + count + ' 名管培生（' + made.map(function (x) { return x.name; }).join('、') + '），先到门店轮岗，之后回' + dept.name + '轮岗');
  _tdFeed('人力资源中心', '管培生计划', '新招 ' + count + ' 名管培生入职，先去门店轮岗 ' + P.rotationDays + ' 天');
  _tdNotice(t, '管培生', count + ' 名管培生已入职，正在门店轮岗。');
  return { ok: true, trainees: made, count: count, costYuan: cost, perHeadYuan: perHead, cashYuan: _tdCash() };
}
/* 管培生每日流失概率：月薪越低、负荷越高、越不满意，越容易走 */
function _tdTraineeLeaveP(rec, e) {
  var p = 0.0006;
  if (rec.salaryYuan < 7000) p += 0.0008;
  else if (rec.salaryYuan >= 10000) p -= 0.0004;
  if (e && e.workload > 105) p += 0.001;
  if (e && _tdSat(e) < 55) p += 0.001;
  if (rec.arrearsYuan > 0) p += 0.0008;
  return _emp3Clamp(p, 0.0001, 0.004);
}
function _tdTraineeLeave(t, rec, day, reason) {
  var e = _tdEmpById(rec.empId);
  rec.status = '已流失'; rec.leaveDay = day;
  t.stats.traineeLeft++;
  var dept = _tdDept(rec.deptId);
  if (dept) { dept.hc = Math.max(0, (dept.hc || 1) - 1); dept._x = null; }
  if (e) {
    try {
      if (typeof empLeave === 'function') empLeave(e, reason || '管培生培养期间离职');
      else GAME.state.employees.list = _tdRoster(false).filter(function (x) { return x.id !== e.id; });
    } catch (err) {
      try { GAME.state.employees.list = _tdRoster(false).filter(function (x) { return x.id !== e.id; }); } catch (err2) {}
    }
  }
  _tdLog('管培生', rec.name + ' 在轮岗期间离职，前后花在培养上的 ' + _tdMoney(rec.spentYuan) + ' 收不回来了');
  _tdNotice(t, '管培生', rec.name + ' 轮岗期间离职，培养费 ' + _tdMoney(rec.spentYuan) + ' 已沉没。');
}
function _tdTraineeGraduate(t, rec, day) {
  var P = TALENT_DEEP_PARAMS.trainee;
  var e = _tdEmpById(rec.empId);
  var scores = rec.rotations.map(function (r) { return r.score || 0; });
  var avg = scores.reduce(function (n, x) { return n + x; }, 0) / Math.max(1, scores.length);
  var finalScore = Math.round((avg * 0.7 + (e ? e.perf : 60) * 0.3) * 10) / 10;
  rec.finalScore = finalScore;
  rec.gradDay = day;
  if (!e) { rec.status = '已流失'; rec.leaveDay = day; t.stats.traineeLeft++; return; }
  if (finalScore < P.gradePass) {
    rec.grade = '未通过';
    _tdTraineeLeave(t, rec, day, '管培生结业考核未通过，离开公司');
    rec.status = '结业未通过';
    return;
  }
  var dept = _tdDept(rec.deptId);
  var pos = rec.targetPos;
  if (!pos) {
    try {
      var poss = (typeof DEPT_POS !== 'undefined' && DEPT_POS[rec.deptId]) || [];
      pos = poss.length > 2 ? poss[2][0] : (poss.length ? poss[poss.length - 1][0] : '专员');
    } catch (err) { pos = '专员'; }
  }
  var grade, level, rate;
  if (finalScore >= P.gradeExcellent) { grade = '优秀'; level = '高级'; rate = 1.35; }
  else if (finalScore >= P.gradeGood) { grade = '良好'; level = '中级'; rate = 1.20; }
  else { grade = '合格'; level = '中级'; rate = 1.10; }
  rec.grade = grade; rec.status = '已结业定岗';
  rec.fastTrack = grade === '优秀';
  var oldSalary = e.salary;
  e.pos = pos; e.slot = pos; e.level = level; e.status = '在职';
  e.salary = Math.round(oldSalary * rate / 100) * 100;
  e.trainCount = (e.trainCount || 0) + P.rotations;
  e.yrs = Math.max(e.yrs || 0, 1);
  if (rec.fastTrack) { e.potential = '高'; e.fastTrack = true; }
  else e.potential = e.ability >= 80 && e.perf >= 85 ? '高' : e.ability >= 65 ? '中' : '一般';
  _tdBumpSat(e, rec.fastTrack ? 10 : 6, -4);
  if (dept) dept._x = null;
  t.stats.traineeGraduated++;
  _tdCareerLog(e, '管培生结业考核' + grade + '（' + finalScore + ' 分），定岗' + _tdDeptName(rec.deptId) + ' · ' + pos + '，定为' + level + (rec.fastTrack ? '，进晋升快车道' : ''));
  _tdLog('管培生', rec.name + ' 结业考核' + grade + '（' + finalScore + ' 分），定岗' + _tdDeptName(rec.deptId) + ' · ' + pos + '，' + level + '，月薪 ' + _tdMoney(oldSalary) + ' → ' + _tdMoney(e.salary) + (rec.fastTrack ? '，进晋升快车道' : ''));
  _tdFeed('人力资源中心', rec.name, '管培生结业考核' + grade + '，定岗' + _tdDeptName(rec.deptId) + ' · ' + pos + (rec.fastTrack ? '，进晋升快车道' : ''));
  _tdNotice(t, '管培生', rec.name + ' 结业' + grade + '，已定岗' + pos + '（' + level + '）。');
}
function _tdTickTrainees(t, day) {
  var P = TALENT_DEEP_PARAMS.trainee, changed = 0;
  t.trainees.forEach(function (rec) {
    if (rec.status !== '轮岗中') return;
    var e = _tdEmpById(rec.empId);
    if (!e) { _tdTraineeLeave(t, rec, day, '管培生已不在名册'); changed++; return; }
    /* 培养费：每满 30 天扣一笔，扣不出记欠费、士气受挫，下次再试 */
    var dueMonths = Math.floor(Math.max(0, day - rec.startDay) / 30);
    while (rec.paidTrainMonths < dueMonths) {
      if (_tdSpend(P.monthlyTrainYuan, '管培生培养费（' + rec.name + '）')) {
        rec.paidTrainMonths++;
        rec.spentYuan += P.monthlyTrainYuan;
        rec.arrearsYuan = 0;
        t.stats.traineeSpentYuan += P.monthlyTrainYuan;
        changed++;
      } else {
        rec.arrearsYuan = P.monthlyTrainYuan;
        _tdBumpSat(e, -3, 3);
        _tdNotice(t, '管培生', '现金不够，' + rec.name + ' 这个月的培养费 ' + _tdMoney(P.monthlyTrainYuan) + ' 没付出去，他有点不安。');
        break;
      }
    }
    /* 流失演算：按上次检查以来天数累计概率，一次判定 */
    var elapsed = Math.max(0, day - (rec.lastCheckDay || rec.startDay));
    if (elapsed > 0) {
      var pDay = _tdTraineeLeaveP(rec, e);
      var pCum = 1 - Math.pow(1 - pDay, elapsed);
      var roll = _tdHash01('leave|' + rec.id + '|' + rec.lastCheckDay + '|' + day);
      rec.lastCheckDay = day;
      if (roll < pCum) { _tdTraineeLeave(t, rec, day); changed++; return; }
    }
    /* 轮岗推进：到期逐段结分，快进多天不丢段 */
    var guard = 0;
    while (rec.status === '轮岗中' && rec.rotationIx < rec.rotations.length &&
           day >= rec.rotations[rec.rotationIx].endDay && guard++ < 6) {
      var rot = rec.rotations[rec.rotationIx];
      var jitter = Math.floor(_tdHash01('rot|' + rec.id + '|' + rec.rotationIx) * 11) - 5;
      rot.score = _emp3Clamp(Math.round(e.ability * 0.5 + e.perf * 0.5 + jitter), 30, 99);
      rot.done = true;
      e.ability = Math.min(98, e.ability + 3);
      e.perf = Math.min(98, e.perf + 2);
      _tdCareerLog(e, '完成' + rot.label + '，这一段表现 ' + rot.score + ' 分');
      rec.rotationIx++;
      changed++;
      if (rec.rotationIx >= rec.rotations.length) {
        _tdTraineeGraduate(t, rec, rot.endDay);
      } else {
        var next = rec.rotations[rec.rotationIx];
        e.pos = next.kind === '门店' ? '管培生（门店轮岗）' : '管培生（总部轮岗）';
        _tdLog('管培生', rec.name + ' 完成' + rot.label + '（' + rot.score + ' 分），转到' + next.label);
        _tdNotice(t, '管培生', rec.name + ' 完成' + rot.label + '，转到' + next.label + '。');
      }
    }
  });
  return changed;
}

/* ================= ② 内部竞聘 ================= */
function _tdExternalCostYuan(salaryYuan) {
  var P = TALENT_DEEP_PARAMS.vacancy;
  return Math.round(salaryYuan * P.externalFeeRate) + P.externalTrainYuan;
}
function _tdVacancyScore(vac, e) {
  var tenurePts = Math.min(10, (e.yrs || 0) * 1.2);
  var trainPts = Math.min(6, (e.trainCount || 0) * 2);
  var sameDeptPts = e.dept === vac.deptId ? 5 : 0;
  var potPts = e.potential === '高' ? 3 : e.potential === '中' ? 1 : 0;
  var gap = (_TD_LEVEL_RANK[vac.level] || 5) - (_TD_LEVEL_RANK[e.level] || 2);
  var gapPenalty = Math.max(0, gap - 1) * 4;
  var fastPts = e.fastTrack ? 4 : 0;
  var score = Math.round(((e.ability || 0) * 0.35 + (e.perf || 0) * 0.40 +
    tenurePts + trainPts + sameDeptPts + potPts + fastPts - gapPenalty) * 10) / 10;
  return {
    score: score, abilityPts: Math.round((e.ability || 0) * 0.35 * 10) / 10,
    perfPts: Math.round((e.perf || 0) * 0.40 * 10) / 10,
    tenurePts: Math.round(tenurePts * 10) / 10, trainPts: trainPts,
    sameDeptPts: sameDeptPts, potentialPts: potPts, fastTrackPts: fastPts,
    gapPenalty: gapPenalty,
  };
}
function _tdVacancyById(t, vacId) {
  for (var i = 0; i < t.vacancies.length; i++) if (t.vacancies[i].id === vacId) return t.vacancies[i];
  return null;
}
function talentDeepPostVacancy(opts) {
  opts = opts || {};
  var P = TALENT_DEEP_PARAMS.vacancy;
  var dept = _tdDept(opts.deptId);
  if (!dept) return { ok: false, reason: '先选一个部门，再发布竞聘岗位。' };
  var pos = String(opts.pos || '').trim();
  if (!pos) return { ok: false, reason: '岗位名称还没填，员工不知道竞聘的是什么活。' };
  var level = _TD_LEVEL_RANK[opts.level] ? opts.level : '主管';
  var salary = Math.round((+opts.salaryYuan || 0) / 100) * 100;
  if (!salary) {
    try { salary = (typeof DEPT_AVG_SAL !== 'undefined' && DEPT_AVG_SAL[opts.deptId]) || 10000; } catch (e) { salary = 10000; }
    if (level === '经理') salary = Math.round(salary * 1.5 / 100) * 100;
    else if (level === '主管') salary = Math.round(salary * 1.2 / 100) * 100;
  }
  _tdRoster(true);
  var t = _tdState(true);
  if (!t) return { ok: false, reason: '员工名册还没准备好，发布不了竞聘。' };
  talentDeepTick();
  var day = _tdDay();
  var vac = {
    id: 'VAC' + (++t.seq), deptId: opts.deptId, deptName: dept.name, pos: pos,
    level: level, salaryYuan: salary, postDay: day,
    deadlineDay: day + Math.max(1, Math.floor(+opts.applyDays || P.applyDays)),
    status: '报名中', applicants: [], winnerId: null, winnerName: null,
    externalCostYuan: _tdExternalCostYuan(salary),
    internalCostYuan: P.internalCostYuan, savedYuan: null,
    moraleBefore: null, moraleAfter: null, closedDay: null,
  };
  t.vacancies.unshift(vac);
  if (t.vacancies.length > 30) t.vacancies.length = 30;
  t.stats.vacancyPosted++;
  _tdLog('竞聘', dept.name + ' · ' + pos + '（' + level + '，月薪 ' + _tdMoney(salary) + '）发布内部竞聘，报名到 ' + _emp3DateTxt(vac.deadlineDay) + '；从外面招这样的人大约要花 ' + _tdMoney(vac.externalCostYuan));
  _tdFeed(dept.name, '内部竞聘', pos + '（' + level + '）岗位空出来了，内部员工可以报名竞聘');
  _tdNotice(t, '竞聘', dept.name + ' · ' + pos + ' 已发布内部竞聘。');
  if (opts.autoApply !== false) _tdVacancyAutoApply(t, vac);
  return { ok: true, vacancy: vac, externalCostYuan: vac.externalCostYuan, internalCostYuan: vac.internalCostYuan };
}
/* 自动圈人报名：够格且有意愿的人自己报名（意愿按人确定性演算） */
function _tdVacancyAutoApply(t, vac) {
  var P = TALENT_DEEP_PARAMS.vacancy;
  var cands = _tdRoster(false).filter(function (e) {
    if (e.status !== '在职' || e.perf < 65) return false;
    if ((_TD_LEVEL_RANK[e.level] || 2) > (_TD_LEVEL_RANK[vac.level] || 5)) return false;
    if (e.dept === vac.deptId && e.pos === vac.pos) return false;
    if (_tdDay() - (e.joinDay || _tdDay()) < 180) return false;
    return _tdHash01('apply|' + vac.id + '|' + e.id) < 0.35;
  }).sort(function (a, b) { return _tdVacancyScore(vac, b).score - _tdVacancyScore(vac, a).score; });
  var added = 0;
  for (var i = 0; i < cands.length && added < P.autoApplicants; i++) {
    if (talentDeepApplyVacancy(vac.id, cands[i].id, { auto: true }).ok) added++;
  }
  return added;
}
function talentDeepApplyVacancy(vacId, empId, opts) {
  opts = opts || {};
  var t = _tdState(false);
  if (!t) return { ok: false, reason: '还没有发布过竞聘岗位。' };
  var vac = _tdVacancyById(t, vacId);
  if (!vac) return { ok: false, reason: '没找到这个竞聘岗位。' };
  if (vac.status !== '报名中') return { ok: false, reason: vac.deptName + ' · ' + vac.pos + ' 已经' + vac.status + '，不能再报名了。' };
  var e = _tdEmpById(empId);
  if (!e) return { ok: false, reason: '花名册里没有这个人。' };
  if (vac.applicants.some(function (a) { return String(a.empId) === String(e.id); }))
    return { ok: false, reason: e.name + ' 已经报过名了。' };
  if (e.status !== '在职') return { ok: false, reason: e.name + ' 还在' + e.status + '，转正后再参加竞聘。' };
  if ((_TD_LEVEL_RANK[e.level] || 2) > (_TD_LEVEL_RANK[vac.level] || 5))
    return { ok: false, reason: e.name + ' 已经是' + e.level + '，这个' + vac.level + '岗位对他是降级，不合适。' };
  if (e.dept === vac.deptId && e.pos === vac.pos)
    return { ok: false, reason: e.name + ' 就在这个岗位上，不用竞聘自己。' };
  if ((e.perf || 0) < 55) return { ok: false, reason: e.name + ' 绩效只有 ' + e.perf + ' 分，先把手头的活做好再竞聘。' };
  var sc = _tdVacancyScore(vac, e);
  var app = {
    empId: e.id, name: e.name, fromDeptId: e.dept, fromDeptName: _tdDeptName(e.dept),
    fromPos: e.pos, level: e.level, ability: e.ability, perf: e.perf,
    score: sc.score, breakdown: sc, applyDay: _tdDay(), auto: !!opts.auto,
    result: null, comforted: false, satBefore: _tdSat(e),
  };
  vac.applicants.push(app);
  vac.applicants.sort(function (a, b) { return b.score - a.score || a.empId - b.empId; });
  return { ok: true, vacancy: vac, applicant: app };
}
function talentDeepCloseVacancy(vacId) {
  var t = _tdState(false);
  if (!t) return { ok: false, reason: '还没有发布过竞聘岗位。' };
  var vac = _tdVacancyById(t, vacId);
  if (!vac) return { ok: false, reason: '没找到这个竞聘岗位。' };
  if (vac.status !== '报名中' && vac.status !== '待评审')
    return { ok: false, reason: vac.deptName + ' · ' + vac.pos + ' 已经' + vac.status + '，不用再评审了。' };
  var day = _tdDay();
  var live = vac.applicants.filter(function (a) { return !!_tdEmpById(a.empId); });
  if (!live.length) {
    vac.status = '无人报名'; vac.closedDay = day;
    _tdLog('竞聘', vac.deptName + ' · ' + vac.pos + ' 内部竞聘无人报名，要么放宽条件再发，要么从外面招（大约 ' + _tdMoney(vac.externalCostYuan) + '）');
    _tdNotice(t, '竞聘', vac.deptName + ' · ' + vac.pos + ' 无人报名，可以改走外部招聘。');
    return { ok: true, vacancy: vac, winner: null, reason: '无人报名' };
  }
  if (_tdCash() < vac.internalCostYuan) {
    vac.status = '待评审';
    return { ok: false, reason: '现金只有 ' + _tdMoney(_tdCash()) + '，竞聘评审与交接要 ' + _tdMoney(vac.internalCostYuan) + '，等现金宽裕了再定人。', vacancy: vac };
  }
  if (!_tdSpend(vac.internalCostYuan, '内部竞聘评审交接（' + vac.deptName + ' · ' + vac.pos + '）'))
    return { ok: false, reason: '评审交接的钱没付出去，竞聘先不定人。', vacancy: vac };
  live.forEach(function (a) { var e = _tdEmpById(a.empId); a.score = _tdVacancyScore(vac, e).score; a.breakdown = _tdVacancyScore(vac, e); });
  live.sort(function (a, b) { return b.score - a.score || a.empId - b.empId; });
  var winApp = live[0];
  var winner = _tdEmpById(winApp.empId);
  vac.moraleBefore = Math.round(live.reduce(function (n, a) { return n + _tdSat(_tdEmpById(a.empId)); }, 0) / live.length * 10) / 10;
  var oldDept = _tdDept(winner.dept), newDept = _tdDept(vac.deptId);
  var oldPos = winner.pos, oldLevel = winner.level, oldSalary = winner.salary;
  winner.dept = vac.deptId; winner.pos = vac.pos; winner.slot = vac.pos; winner.level = vac.level;
  winner.salary = Math.max(Math.round(oldSalary * 1.10 / 100) * 100, vac.salaryYuan);
  winner.workload = Math.min(140, (winner.workload || 85) + 5);
  _tdBumpSat(winner, 8, -3);
  if (oldDept) oldDept._x = null;
  if (newDept) newDept._x = null;
  winApp.result = '胜出上岗';
  var losers = [];
  live.slice(1).forEach(function (a) {
    a.result = '落选';
    var e = _tdEmpById(a.empId);
    _tdBumpSat(e, -4, 4);
    losers.push(a);
    _tdCareerLog(e, '竞聘' + vac.deptName + ' · ' + vac.pos + '落选（评分 ' + a.score + ' 分），心里有点失落');
  });
  vac.moraleAfter = Math.round(live.reduce(function (n, a) { return n + _tdSat(_tdEmpById(a.empId)); }, 0) / live.length * 10) / 10;
  vac.status = '已内部竞聘上岗'; vac.closedDay = day;
  vac.winnerId = winner.id; vac.winnerName = winner.name;
  vac.savedYuan = vac.externalCostYuan - vac.internalCostYuan;
  t.stats.vacancyInternal++;
  _tdLedger(t, '内部竞聘', -vac.internalCostYuan, vac.deptName + ' · ' + vac.pos + ' 由' + winner.name + '竞聘上岗，比外部招聘省 ' + _tdMoney(vac.savedYuan));
  _tdCareerLog(winner, '竞聘胜出，上岗' + vac.deptName + ' · ' + vac.pos + '（评分 ' + winApp.score + ' 分），月薪涨到 ' + _tdMoney(winner.salary));
  _tdLog('竞聘', winner.name + ' 竞聘胜出（评分 ' + winApp.score + ' 分），从' + _tdDeptName(winApp.fromDeptId) + ' · ' + oldPos + '（' + oldLevel + '）上岗' + vac.deptName + ' · ' + vac.pos + '（' + vac.level + '），月薪 ' + _tdMoney(oldSalary) + ' → ' + _tdMoney(winner.salary) + '；原岗位空出来了' + (losers.length ? '，' + losers.length + ' 名落选者需要安抚' : ''));
  _tdFeed(vac.deptName, winner.name, '竞聘胜出上岗' + vac.pos + '，原岗位空出来待补');
  _tdNotice(t, '竞聘', winner.name + ' 竞聘上岗' + vac.deptName + ' · ' + vac.pos + '，比外招省 ' + _tdMoney(vac.savedYuan) + '。');
  return { ok: true, vacancy: vac, winner: winner, winnerScore: winApp.score, losers: losers, savedYuan: vac.savedYuan, cashYuan: _tdCash() };
}
/* 落选安抚：逐个谈话 + 培训名额，花真钱，满意度回上来 */
function talentDeepComfortLosers(vacId) {
  var t = _tdState(false);
  if (!t) return { ok: false, reason: '还没有发布过竞聘岗位。' };
  var vac = _tdVacancyById(t, vacId);
  if (!vac) return { ok: false, reason: '没找到这个竞聘岗位。' };
  var P = TALENT_DEEP_PARAMS.vacancy;
  var todo = vac.applicants.filter(function (a) { return a.result === '落选' && !a.comforted && _tdEmpById(a.empId); });
  if (!todo.length) return { ok: false, reason: '这个岗位没有还没安抚的落选者。' };
  var cost = P.comfortYuan * todo.length;
  if (_tdCash() < cost) return { ok: false, reason: '现金只有 ' + _tdMoney(_tdCash()) + '，安抚 ' + todo.length + ' 名落选者要 ' + _tdMoney(cost) + '，还差 ' + _tdMoney(cost - _tdCash()) + '。' };
  if (!_tdSpend(cost, '竞聘落选安抚（' + vac.deptName + ' · ' + vac.pos + '）'))
    return { ok: false, reason: '安抚的钱没付出去。' };
  todo.forEach(function (a) {
    var e = _tdEmpById(a.empId);
    a.comforted = true;
    _tdBumpSat(e, 6, -5);
    e.trainCount = (e.trainCount || 0) + 1;
    _tdCareerLog(e, '竞聘落选后部门找他谈了话，还给了培训名额，心里好受些了');
  });
  t.stats.comfortSpentYuan += cost;
  _tdLedger(t, '落选安抚', -cost, '安抚' + vac.deptName + ' · ' + vac.pos + ' 的 ' + todo.length + ' 名落选者');
  _tdLog('竞聘', vac.deptName + ' · ' + vac.pos + ' 的 ' + todo.length + ' 名落选者逐个谈了话并给了培训名额，花费 ' + _tdMoney(cost));
  return { ok: true, vacancy: vac, comforted: todo.length, costYuan: cost, cashYuan: _tdCash() };
}
/* 外部招聘对照落地：真花猎头费与培训费，真招一个人进来 */
function talentDeepExternalHire(vacId) {
  var t = _tdState(false);
  if (!t) return { ok: false, reason: '还没有发布过竞聘岗位。' };
  var vac = _tdVacancyById(t, vacId);
  if (!vac) return { ok: false, reason: '没找到这个竞聘岗位。' };
  if (vac.status !== '报名中' && vac.status !== '无人报名' && vac.status !== '待评审')
    return { ok: false, reason: vac.deptName + ' · ' + vac.pos + ' 已经' + vac.status + '，不用再招人了。' };
  var cost = vac.externalCostYuan;
  if (_tdCash() < cost) return { ok: false, reason: '现金只有 ' + _tdMoney(_tdCash()) + '，从外面招' + vac.pos + '要先付 ' + _tdMoney(cost) + '（猎头费加培训），还差 ' + _tdMoney(cost - _tdCash()) + '。' };
  if (!_tdSpend(cost, '外部招聘（' + vac.deptName + ' · ' + vac.pos + '）'))
    return { ok: false, reason: '招聘的钱没付出去，人没招成。' };
  _tdRoster(true);
  var day = _tdDay();
  var id = _tdNextEmpId();
  var name = _tdUniqueName('external|' + vac.id + '|' + day);
  var ability = 60 + Math.floor(_tdHash01('extab|' + vac.id) * 25);
  var e = {
    id: id, name: name, dept: vac.deptId, pos: vac.pos, slot: vac.pos, level: vac.level,
    ability: ability, yrs: 2 + Math.floor(_tdHash01('extyrs|' + vac.id) * 6),
    salary: vac.salaryYuan, workload: 85, perf: 70 + Math.floor(_tdHash01('extpf|' + vac.id) * 20),
    skills: [], risk: '低', potential: ability >= 78 ? '高' : '中',
    joinDay: day, status: '试用期', succ: '', satisfaction: 70, stress: 45, trainCount: 0, careerLog: [],
  };
  _tdRoster(false).push(e);
  var dept = _tdDept(vac.deptId);
  if (dept) dept._x = null;
  vac.status = '已外部招聘'; vac.closedDay = day;
  vac.winnerId = e.id; vac.winnerName = e.name; vac.savedYuan = vac.internalCostYuan - cost;
  t.stats.vacancyExternal++;
  _tdLedger(t, '外部招聘', -cost, vac.deptName + ' · ' + vac.pos + ' 外部招聘' + e.name + '，猎头费与培训共 ' + _tdMoney(cost));
  _tdLog('竞聘', vac.deptName + ' · ' + vac.pos + ' 改走外部招聘，' + e.name + ' 入职（试用期），猎头费与培训共花 ' + _tdMoney(cost) + '，比内部竞聘多花 ' + _tdMoney(cost - vac.internalCostYuan));
  _tdFeed(vac.deptName, e.name, '外部招聘入职' + vac.pos + '，进入试用期');
  return { ok: true, vacancy: vac, emp: e, costYuan: cost, extraVsInternalYuan: cost - vac.internalCostYuan, cashYuan: _tdCash() };
}
function _tdTickVacancies(t, day) {
  var changed = 0;
  t.vacancies.forEach(function (vac) {
    if ((vac.status === '报名中' || vac.status === '待评审') && day >= vac.deadlineDay) {
      var r = talentDeepCloseVacancy(vac.id);
      if (r.ok) changed++;
    }
  });
  return changed;
}

/* ================= ③ 股权激励与员工持股落地 =================
 * 只读消费 capital 的授予记录；capital 状态不存在（还没设立期权池）
 * 时 reachable:false、grants 空，如实降级，绝不编持股数据。 */
function _tdCapState() {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
    return GAME.state.capital || null;
  } catch (e) { return null; }
}
function _tdGrants() {
  var cap = _tdCapState();
  if (!cap || !cap.listingPrep || !cap.listingPrep.esop || !Array.isArray(cap.listingPrep.esop.grants)) return null;
  return cap.listingPrep.esop.grants;
}
function _tdEquityStruct() {
  var cap = _tdCapState();
  return (cap && cap.equityStruct) ? cap.equityStruct : null;
}
function _tdFdShares() {
  var eq = _tdEquityStruct();
  if (!eq) return 0;
  var existing = Math.max(1, Math.round((eq.regCapitalC || 0) / 100));
  return Math.round(existing * 100 / Math.max(1, 100 - (eq.optionPoolPct || 0)));
}
/* 公司每股估值（分）：capital 集团估值 / 完全稀释股本，与授予行权价同口径 */
function _tdRefPriceC() {
  try {
    if (typeof capGroupValuationC !== 'function') return null;
    var fd = _tdFdShares();
    if (!fd) return null;
    var v = capGroupValuationC(_tdCapState() || undefined);
    if (typeof v !== 'number' || !isFinite(v) || v <= 0) return null;
    return Math.max(1, Math.round(v / fd));
  } catch (e) { return null; }
}
function _tdVestedShares(g, day) {
  try {
    if (typeof _capEsopVestedShares === 'function') return _capEsopVestedShares(g, day);
  } catch (e) {}
  var elapsed = Math.max(0, (day == null ? _tdDay() : day) - (g.grantDay || 0));
  if (elapsed < (g.cliffMonths || 0) * 30) return 0;
  var frac = Math.min(1, elapsed / Math.max(1, (g.vestMonths || 48) * 30));
  return Math.floor((g.shares || 0) * frac);
}
function _tdGrantById(grantId) {
  var grants = _tdGrants();
  if (!grants) return null;
  for (var i = 0; i < grants.length; i++) if (grants[i].id === grantId) return grants[i];
  return null;
}
/* 个人台账同步：把 capital 里已行权股数对到本人账上（老板此前在资本
 * 页行过权的，这里补记投入，不重复算）；personal 由 grantLedger 汇总，
 * 不另存一份会漂移的数。 */
function _tdSyncGrantLedger(t) {
  var grants = _tdGrants();
  if (!grants || !t) return 0;
  var changed = 0;
  grants.forEach(function (g) {
    var gl = t.grantLedger[g.id];
    if (!gl) {
      gl = t.grantLedger[g.id] = {
        grantId: g.id, empId: g.empId, empName: g.empName, sharesHeld: 0,
        boughtBackShares: 0, investedYuan: 0, divGrossYuan: 0, divNetYuan: 0,
        buybackYuan: 0, lastRemindedVested: 0, lastExerciseSyncShares: 0,
      };
      changed++;
    }
    gl.empId = g.empId; gl.empName = g.empName;
    var exercised = g.exercisedShares || 0;
    var delta = exercised - (gl.lastExerciseSyncShares || 0);
    if (delta > 0) {
      gl.sharesHeld += delta;
      gl.investedYuan += Math.floor(delta * (g.strikeC || 0) / 100);
      gl.lastExerciseSyncShares = exercised;
      changed++;
    }
  });
  var personal = {};
  Object.keys(t.grantLedger).forEach(function (gid) {
    var gl = t.grantLedger[gid];
    var key = String(gl.empId);
    if (!personal[key]) personal[key] = {
      empId: gl.empId, empName: gl.empName, sharesHeld: 0, investedYuan: 0,
      divGrossYuan: 0, divNetYuan: 0, buybackYuan: 0, netCashYuan: 0,
    };
    var p = personal[key];
    p.empName = gl.empName;
    p.sharesHeld += gl.sharesHeld || 0;
    p.investedYuan += gl.investedYuan || 0;
    p.divGrossYuan += gl.divGrossYuan || 0;
    p.divNetYuan += gl.divNetYuan || 0;
    p.buybackYuan += gl.buybackYuan || 0;
    p.netCashYuan = p.divNetYuan + p.buybackYuan - p.investedYuan;
  });
  t.personal = personal;
  return changed;
}
/* 员工行权决策（只读演算，不建键）：值不值、掏不掏得起、还剩多久 */
function talentDeepEsopDecision(grantId) {
  var g = _tdGrantById(grantId);
  if (!g) return { ok: false, reachable: !!_tdGrants(), reason: _tdGrants() ? '没有这份期权。' : '还没有员工期权记录，先设立期权池并授予核心员工。' };
  var day = _tdDay();
  var vested = _tdVestedShares(g, g.leaveDay != null ? g.leaveDay : day);
  var exercisable = Math.max(0, vested - (g.exercisedShares || 0));
  var remaining = Math.max(0, (g.shares || 0) - (g.exercisedShares || 0) - (g.forfeitedShares || 0));
  var refC = _tdRefPriceC();
  var costYuan = Math.floor(exercisable * (g.strikeC || 0) / 100);
  var emp = _tdEmpById(g.empId);
  var salary = emp ? emp.salary : null;
  var affordable = salary ? costYuan <= salary * 18 : costYuan <= 200000;
  var inMoney = refC != null && refC > (g.strikeC || 0);
  var deadlineLeft = g.exerciseDeadlineDay != null ? g.exerciseDeadlineDay - day : null;
  var advice, adviceText;
  if (exercisable <= 0) {
    advice = '还没到时候';
    adviceText = remaining > 0
      ? '还没归属到能行权的份额（' + (g.cliffMonths || 0) + ' 个月悬崖、' + (g.vestMonths || 48) + ' 个月归属），再等等。'
      : '这份期权已经行权或收回完了，没有可行的份额。';
  } else if (refC == null) {
    advice = '先观望';
    adviceText = '眼下算不出公司每股值多少，' + g.empName + ' 先观望，不急着掏钱行权。';
  } else if (!inMoney) {
    advice = '不划算';
    adviceText = '行权价每股 ' + _tdMoney((g.strikeC || 0) / 100) + '，公司每股估值约 ' + _tdMoney(refC / 100) + '，现在行权是亏的，' + g.empName + ' 不会掏这个钱。';
  } else if (!affordable) {
    advice = '掏不起全额';
    adviceText = '行权要掏 ' + _tdMoney(costYuan) + '，超过' + g.empName + ' 一年半的月薪，他最多行一部分。';
  } else if (deadlineLeft != null && deadlineLeft <= TALENT_DEEP_PARAMS.esop.deadlineWarnDays) {
    advice = '赶在截止前行权';
    adviceText = g.empName + ' 已离职，行权窗还剩 ' + Math.max(0, deadlineLeft) + ' 天，每股估值高于行权价，他会赶在截止前行权。';
  } else if (refC >= (g.strikeC || 0) * TALENT_DEEP_PARAMS.esop.exerciseRefMultiple) {
    advice = '值得行权';
    adviceText = '公司每股估值约 ' + _tdMoney(refC / 100) + '，是行权价的 ' + Math.round(refC / Math.max(1, g.strikeC) * 10) / 10 + ' 倍，' + g.empName + ' 掏 ' + _tdMoney(costYuan) + ' 行权划算。';
  } else {
    advice = '可以再等等';
    adviceText = '每股估值略高于行权价，' + g.empName + ' 不急，等归属更多或估值再涨些。';
  }
  return {
    ok: true, reachable: true, grantId: g.id, empId: g.empId, empName: g.empName,
    status: g.status, shares: g.shares, vestedShares: vested,
    exercisableShares: exercisable, exercisedShares: g.exercisedShares || 0,
    forfeitedShares: g.forfeitedShares || 0, remainingShares: remaining,
    strikeC: g.strikeC, refPriceC: refC, costYuan: costYuan,
    inMoney: inMoney, affordable: affordable, salaryYuan: salary,
    deadlineDay: g.exerciseDeadlineDay, deadlineLeftDays: deadlineLeft,
    advice: advice, adviceText: adviceText,
  };
}
/* 员工行权落地：走 capital 既有入口，行权款真进公司现金 */
function talentDeepEsopExercise(grantId, sharesWanted) {
  var g = _tdGrantById(grantId);
  if (!g) return { ok: false, reachable: !!_tdGrants(), reason: _tdGrants() ? '没有这份期权。' : '还没有员工期权记录，先设立期权池并授予核心员工。' };
  if (typeof capEsopExercise !== 'function')
    return { ok: false, reachable: false, reason: '股权激励账目暂时打不开，行权先办不了。' };
  var t = _tdState(true);
  _tdSyncGrantLedger(t);
  var beforeExercised = g.exercisedShares || 0;
  var r;
  try { r = capEsopExercise(grantId, sharesWanted); } catch (e) { r = null; }
  if (!r || !r.ok) return { ok: false, reachable: true, reason: (r && r.reason) || '行权没办成。' };
  var gl = t.grantLedger[g.id];
  gl.sharesHeld += r.shares;
  gl.investedYuan += r.paidYuan;
  gl.lastExerciseSyncShares = g.exercisedShares || (beforeExercised + r.shares);
  gl.lastRemindedVested = Math.max(gl.lastRemindedVested || 0, _tdVestedShares(g, g.leaveDay != null ? g.leaveDay : _tdDay()));
  t.stats.exerciseYuan += r.paidYuan;
  _tdSyncGrantLedger(t);
  _tdLedger(t, '员工行权', r.paidYuan, g.empName + ' 行权 ' + r.shares.toLocaleString() + ' 股，自己掏 ' + _tdMoney(r.paidYuan) + ' 进了公司现金');
  _tdLog('股权激励', g.empName + ' 行权 ' + r.shares.toLocaleString() + ' 股，自己掏 ' + _tdMoney(r.paidYuan) + ' 进公司现金，手里持有公司股份');
  var emp = _tdEmpById(g.empId);
  if (emp) { _tdBumpSat(emp, 5, -2); _tdCareerLog(emp, '行权 ' + r.shares.toLocaleString() + ' 股，成了公司股东'); }
  _tdNotice(t, '股权激励', g.empName + ' 已行权 ' + r.shares.toLocaleString() + ' 股，行权款 ' + _tdMoney(r.paidYuan) + ' 进了公司现金。');
  return {
    ok: true, grant: g, shares: r.shares, paidYuan: r.paidYuan,
    employeePct: r.employeePct, optionPoolPct: r.optionPoolPct,
    personal: t.personal[String(g.empId)] || null, cashYuan: _tdCash(),
  };
}
/* 持股分红到员工：poolYuan 是公司这次分红总额，员工按已行权比例拿
 * 自己那份，代扣 20% 个税。若 capital 分红已把这份记进公司应付，
 * 冲应付发放、现金这回真划出（v2.93 起分红定下时其余股东那份现金留账背应付，不再全额划出又记应付双计）；否则从公司现金真付。opts.key 防重复发放。
 * v2.75 大事门口径：从公司现金真付的，是新定一笔分红，按分红
 * 总额过大事门（立了董事会先表决、退居二线老板亲手拍板），被
 * 拦一分不动；冲应付发放的，是公司分红定下那回已经定过的钱，
 * 发放只是把已定的那份发到员工手里，不再另议一遍，但账上与
 * 界面明说这笔的来历、金额与去向，不静默发放。没立董事会、
 * 没退居照旧发放，开局零变化。 */
function talentDeepEsopDividend(poolYuan, opts) {
  opts = opts || {};
  var grants = _tdGrants();
  if (!grants) return { ok: false, reachable: false, reason: '还没有员工期权记录，没有员工持股可分红。' };
  poolYuan = Math.floor(+poolYuan || 0);
  if (poolYuan <= 0) return { ok: false, reachable: true, reason: '分红总额要大于零。' };
  var t = _tdState(true);
  if (opts.key && t.ledger.some(function (x) { return x.key === opts.key; }))
    return { ok: false, reachable: true, duplicate: true, reason: '这笔分红已经发过了，不重复发。' };
  _tdSyncGrantLedger(t);
  var holders = grants.filter(function (g) {
    var gl = t.grantLedger[g.id];
    return gl && gl.sharesHeld > 0 && (g.exercisedPct || 0) > 0;
  });
  if (!holders.length) return { ok: false, reachable: true, reason: '还没有员工行权持股，分红到不了员工手里。' };
  var employeePct = holders.reduce(function (n, g) { return n + (g.exercisedPct || 0); }, 0);
  var grossTotal = Math.floor(poolYuan * employeePct / 100);
  if (grossTotal <= 0) return { ok: false, reachable: true, reason: '员工持股比例太小，这次分红分到员工头上凑不满一元。' };
  var cap = _tdCapState();
  /* 冲应付豁免绑定已定分红（v2.77）：只认公司分红定下时
   * 单独记的员工那份待发（同分红总额、剩余额够），发一
   * 次销一次；应付里其他股东的钱不冲。旧档没有这笔待
   * 发记录时，应付够数只认领一次（记下认领，同总额同
   * 份额连点不再冲应付，改走现金真付的大事门）。 */
  var payableEntry = null, legacyClaim = false;
  if (cap && typeof cap.payablesC === 'number' &&
      isFinite(cap.payablesC) && cap.payablesC >= grossTotal * 100) {
    var queue = Array.isArray(cap.esopDivPayable) ? cap.esopDivPayable : [];
    for (var qi = 0; qi < queue.length; qi++) {
      var qe = queue[qi];
      if (!qe || typeof qe !== 'object') continue;
      if (typeof qe.remainingC !== 'number' || !isFinite(qe.remainingC) ||
          qe.remainingC < grossTotal * 100) continue;
      if (opts.dividendId ? qe.id === opts.dividendId
          : qe.poolYuan === poolYuan) { payableEntry = qe; break; }
    }
    if (!payableEntry && !queue.length) {
      if (!Array.isArray(t.esopDivPayableClaims)) t.esopDivPayableClaims = [];
      var claimed = t.esopDivPayableClaims.some(function (x) {
        return x && x.poolYuan === poolYuan && x.grossYuan === grossTotal;
      });
      if (!claimed) legacyClaim = true;
    }
  }
  var fromPayable = !!(payableEntry || legacyClaim);
  if (_tdCash() < grossTotal)
    return { ok: false, reachable: true, reason: '公司现金只有 ' + _tdMoney(_tdCash()) + '，员工持股分红要付 ' + _tdMoney(grossTotal) + '，付不出。' };
  var gateOpts = { founderConfirmed: !!opts.founderConfirmed };
  if (!fromPayable && typeof governanceMajorExecuteGate === 'function') {
    var gateBlock = null;
    try {
      gateBlock = governanceMajorExecuteGate('dividend', poolYuan, gateOpts,
        { boardCheck: true, boardConsume: true });
    } catch (e) {
      gateBlock = { ok: false, blockedBy: ['founder'], majorKind: 'dividend',
        amountYuan: poolYuan,
        reason: '老板那边还没核对清楚，这笔持股分红先放一放，核对完再发。' };
    }
    if (gateBlock) {
      gateBlock.reachable = true;
      gateBlock.grossYuan = grossTotal;
      return gateBlock;
    }
  }
  if (fromPayable) {
    if (!_tdSpend(grossTotal, '员工持股分红')) {
      return { ok: false, reachable: true, reason: '分红的钱没付出去。' };
    }
    cap.payablesC -= grossTotal * 100;
    if (payableEntry) payableEntry.remainingC -= grossTotal * 100;
    if (legacyClaim) {
      t.esopDivPayableClaims.push({ poolYuan: poolYuan,
        grossYuan: grossTotal, day: _tdDay() });
      if (t.esopDivPayableClaims.length > 50) {
        t.esopDivPayableClaims.splice(0, t.esopDivPayableClaims.length - 50);
      }
    }
  } else if (!_tdSpend(grossTotal, '员工持股分红')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(gateOpts);
    return { ok: false, reachable: true, reason: '分红的钱没付出去。' };
  }
  var taxRate = TALENT_DEEP_PARAMS.esop.divTaxRate;
  var paid = [], grossLeft = grossTotal, taxTotal = 0, netTotal = 0;
  holders.forEach(function (g, ix) {
    var gross = ix === holders.length - 1 ? grossLeft
      : Math.min(grossLeft, Math.floor(poolYuan * (g.exercisedPct || 0) / 100));
    grossLeft -= gross;
    var tax = Math.round(gross * taxRate);
    var net = gross - tax;
    taxTotal += tax; netTotal += net;
    var gl = t.grantLedger[g.id];
    gl.divGrossYuan += gross; gl.divNetYuan += net;
    paid.push({ grantId: g.id, empId: g.empId, empName: g.empName, pct: g.exercisedPct, grossYuan: gross, taxYuan: tax, netYuan: net });
    var emp = _tdEmpById(g.empId);
    if (emp) { _tdBumpSat(emp, 4, -2); _tdCareerLog(emp, '拿到持股分红 ' + _tdMoney(net) + '（已代扣个税 ' + _tdMoney(tax) + '）'); }
  });
  if (cap && typeof cap.taxPayableC === 'number') cap.taxPayableC += taxTotal * 100;
  t.stats.divGrossYuan += grossTotal;
  t.stats.divNetYuan += netTotal;
  _tdSyncGrantLedger(t);
  var gateNote = fromPayable
    ? '这笔不用再另议：公司分红定下那回已经把员工持股那份 ' + _tdMoney(grossTotal) +
      ' 记进公司应付、现金留账背着，这回把已定的钱发到 ' + paid.length + ' 名员工手里（税后 ' +
      _tdMoney(netTotal) + '，代扣个税 ' + _tdMoney(taxTotal) + '），现金这回真划出。'
    : '';
  _tdLedger(t, '持股分红', -grossTotal, '公司分红 ' + _tdMoney(poolYuan) + '，员工持股那份 ' + _tdMoney(grossTotal) + ' 分到 ' + paid.length + ' 人（代扣个税 ' + _tdMoney(taxTotal) + '）' + (fromPayable ? '，从公司应付里冲。' + gateNote : ''), opts.key || null);
  _tdLog('股权激励', '员工持股分红：' + paid.map(function (p) { return p.empName + ' 到账 ' + _tdMoney(p.netYuan); }).join('、') + '（已代扣个税）');
  _tdNotice(t, '股权激励', '持股分红已发到 ' + paid.length + ' 名员工手里，共 ' + _tdMoney(netTotal) + '（税后）。');
  if (!fromPayable && typeof governanceMajorGateCommit === 'function') {
    try { governanceMajorGateCommit(gateOpts); } catch (e) {}
  }
  return {
    ok: true, poolYuan: poolYuan, employeePct: Math.round(employeePct * 10000) / 10000,
    grossYuan: grossTotal, taxYuan: taxTotal, netYuan: netTotal,
    fromPayable: fromPayable, gateExempt: !!fromPayable,
    gateNote: gateNote, paid: paid, cashYuan: _tdCash(),
  };
}
/* 离职回购结算：公司按行权价与每股估值孰高买回已行权股份，份额回池 */
function talentDeepEsopBuyback(grantId, opts) {
  opts = opts || {};
  var g = _tdGrantById(grantId);
  if (!g) return { ok: false, reachable: !!_tdGrants(), reason: _tdGrants() ? '没有这份期权。' : '还没有员工期权记录。' };
  var t = _tdState(true);
  _tdSyncGrantLedger(t);
  var gl = t.grantLedger[g.id];
  if (!gl || gl.sharesHeld <= 0) return { ok: false, reachable: true, reason: g.empName + ' 手里没有已行权的股份，不用回购。' };
  if (_tdEmpById(g.empId) && !opts.allowActive)
    return { ok: false, reachable: true, reason: g.empName + ' 还在职，股份先留着；离职后再谈回购。' };
  var refC = _tdRefPriceC();
  var priceC = Math.max(g.strikeC || 0, refC || 0);
  if (priceC <= 0) return { ok: false, reachable: true, reason: '算不出回购价，先办不了。' };
  var shares = gl.sharesHeld;
  var amountYuan = Math.floor(shares * priceC / 100);
  if (amountYuan <= 0) return { ok: false, reachable: true, reason: '回购金额凑不满一元。' };
  if (_tdCash() < amountYuan)
    return { ok: false, reachable: true, reason: '公司现金只有 ' + _tdMoney(_tdCash()) + '，回购' + g.empName + ' 的股份要 ' + _tdMoney(amountYuan) + '，付不出。' };
  if (!_tdSpend(amountYuan, '离职回购员工股份（' + g.empName + '）'))
    return { ok: false, reachable: true, reason: '回购的钱没付出去。' };
  gl.sharesHeld = 0;
  gl.boughtBackShares += shares;
  gl.buybackYuan += amountYuan;
  var pctPoints = g.shares ? Math.round((g.pct || 0) * shares / g.shares * 10000) / 10000 : 0;
  var eq = _tdEquityStruct();
  if (eq && pctPoints > 0) {
    eq.employeePct = Math.round(Math.max(0, (eq.employeePct || 0) - pctPoints) * 10000) / 10000;
    eq.optionPoolPct = Math.round(((eq.optionPoolPct || 0) + pctPoints) * 10000) / 10000;
    if (Array.isArray(eq.history)) eq.history.push({ day: _tdDay(), kind: '离职回购', note: '回购' + g.empName + ' 已行权股份 ' + shares.toLocaleString() + ' 股（' + pctPoints + '%），份额回到期权池' });
  }
  t.stats.buybackYuan += amountYuan;
  _tdSyncGrantLedger(t);
  _tdLedger(t, '离职回购', -amountYuan, '回购' + g.empName + ' 的 ' + shares.toLocaleString() + ' 股，每股 ' + _tdMoney(priceC / 100) + '，共 ' + _tdMoney(amountYuan));
  _tdLog('股权激励', g.empName + ' 离职回购结算：公司以每股 ' + _tdMoney(priceC / 100) + ' 买回 ' + shares.toLocaleString() + ' 股，付 ' + _tdMoney(amountYuan) + '，份额回到期权池');
  _tdNotice(t, '股权激励', g.empName + ' 的股份已回购结算，付 ' + _tdMoney(amountYuan) + '。');
  return {
    ok: true, grantId: g.id, empName: g.empName, shares: shares, priceC: priceC,
    refPriceC: refC, amountYuan: amountYuan, pctPoints: pctPoints,
    personal: t.personal[String(g.empId)] || null, cashYuan: _tdCash(),
  };
}
function _tdTickEsop(t, day) {
  var grants = _tdGrants();
  if (!grants) return 0;
  var changed = _tdSyncGrantLedger(t);
  grants.forEach(function (g) {
    var gl = t.grantLedger[g.id];
    if (!gl) return;
    var vested = _tdVestedShares(g, g.leaveDay != null ? g.leaveDay : day);
    if (vested > (gl.lastRemindedVested || 0)) {
      var newly = vested - (gl.lastRemindedVested || 0);
      gl.lastRemindedVested = vested;
      changed++;
      if ((g.exercisedShares || 0) < vested) {
        _tdNotice(t, '股权激励', g.empName + ' 的期权又归属了 ' + newly.toLocaleString() + ' 股，累计可行权 ' +
          Math.max(0, vested - (g.exercisedShares || 0)).toLocaleString() + ' 股。');
        _tdLog('股权激励', g.empName + ' 的期权归属到 ' + vested.toLocaleString() + ' 股，可以行权了');
      }
    }
    if (gl.sharesHeld > 0 && !_tdEmpById(g.empId) && !gl.buybackNoticed) {
      gl.buybackNoticed = true;
      _tdNotice(t, '股权激励', g.empName + ' 已离职，手里还有 ' + gl.sharesHeld.toLocaleString() + ' 股已行权股份，可以谈回购结算。');
      changed++;
    }
    /* 员工自己的行权决策：离职行权窗快关且划算，或全部归属且估值
     * 明显高于行权价、掏得起，就自己掏钱行权（真金进公司）。 */
    var dec = talentDeepEsopDecision(g.id);
    if (dec.ok && dec.exercisableShares > 0 && dec.inMoney) {
      var deadlineSoon = dec.deadlineLeftDays != null && dec.deadlineLeftDays >= 0 &&
        dec.deadlineLeftDays <= TALENT_DEEP_PARAMS.esop.deadlineWarnDays;
      var fullyVested = dec.remainingShares > 0 && dec.exercisableShares >= dec.remainingShares;
      var richEnough = dec.refPriceC != null &&
        dec.refPriceC >= (g.strikeC || 0) * TALENT_DEEP_PARAMS.esop.exerciseRefMultiple;
      if (deadlineSoon || (fullyVested && richEnough && dec.affordable)) {
        var r = talentDeepEsopExercise(g.id);
        if (r.ok) changed++;
      }
    }
  });
  return changed;
}

/* ================= 日界与总览 ================= */
function talentDeepTick(dayOpt) {
  var day = (typeof dayOpt === 'number') ? dayOpt : _tdDay();
  var t = _tdState(false);
  if (!t) {
    if (!_tdGrants() || !_tdGrants().length) return { ok: true, noop: true, day: day };
    t = _tdState(true); /* 有期权授予才建账，归属提醒与行权决策要落台账 */
  }
  var changed = 0;
  changed += _tdTickTrainees(t, day);
  changed += _tdTickVacancies(t, day);
  changed += _tdTickEsop(t, day);
  if (day > t.lastTickDay) t.lastTickDay = day;
  return { ok: true, noop: false, day: day, changed: changed };
}
function talentDeepOverview() {
  var t = _tdState(false);
  if (t) talentDeepTick(); /* 读入口先懒结算，幂等 */
  t = _tdState(false);
  var stats = t ? t.stats : _tdBlank().stats;
  var trainees = t ? t.trainees : [];
  var recruited = stats.traineeRecruited || 0;
  var retained = trainees.filter(function (x) { return x.status === '轮岗中' || x.status === '已结业定岗'; }).length;
  var grants = _tdGrants();
  var eq = _tdEquityStruct();
  var grantRows = (grants || []).map(function (g) {
    var gl = t && t.grantLedger[g.id] ? t.grantLedger[g.id] : null;
    var dec = talentDeepEsopDecision(g.id);
    return {
      id: g.id, empId: g.empId, empName: g.empName, pos: g.pos, dept: g.dept,
      pct: g.pct, shares: g.shares, strikeC: g.strikeC, status: g.status,
      vestedShares: dec.ok ? dec.vestedShares : 0,
      exercisableShares: dec.ok ? dec.exercisableShares : 0,
      exercisedShares: g.exercisedShares || 0, exercisedPct: g.exercisedPct || 0,
      forfeitedShares: g.forfeitedShares || 0,
      sharesHeld: gl ? gl.sharesHeld : (g.exercisedShares || 0),
      investedYuan: gl ? gl.investedYuan : 0,
      divNetYuan: gl ? gl.divNetYuan : 0, buybackYuan: gl ? gl.buybackYuan : 0,
      advice: dec.ok ? dec.advice : '', adviceText: dec.ok ? dec.adviceText : (dec.reason || ''),
      deadlineDay: g.exerciseDeadlineDay,
      inRoster: !!_tdEmpById(g.empId),
    };
  });
  return {
    day: _tdDay(), cashYuan: _tdCash(), hasState: !!t,
    trainees: trainees,
    traineeActive: trainees.filter(function (x) { return x.status === '轮岗中'; }).length,
    traineeGraduated: stats.traineeGraduated || 0,
    traineeLeft: stats.traineeLeft || 0,
    traineeRecruited: recruited,
    retentionRate: recruited ? Math.round(retained / recruited * 1000) / 10 : null,
    vacancies: t ? t.vacancies : [],
    esop: {
      reachable: !!grants,
      poolPct: eq ? (eq.optionPoolPct || 0) : 0,
      employeePct: eq ? (eq.employeePct || 0) : 0,
      refPriceC: grants ? _tdRefPriceC() : null,
      grants: grantRows,
      personal: t ? t.personal : {},
    },
    notices: t ? t.notices : [],
    ledger: t ? t.ledger : [],
    stats: stats,
    params: TALENT_DEEP_PARAMS,
  };
}

/* ---- 对外入口：GAME.mut.talentDeep / GAME.sel（守卫注册，不覆盖已有） ---- */
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.mut && !GAME.mut.talentDeep) {
    GAME.mut.talentDeep = {
      recruitTrainees: talentDeepRecruitTrainees,
      postVacancy: talentDeepPostVacancy,
      applyVacancy: talentDeepApplyVacancy,
      closeVacancy: talentDeepCloseVacancy,
      comfortLosers: talentDeepComfortLosers,
      externalHire: talentDeepExternalHire,
      esopExercise: talentDeepEsopExercise,
      esopDividend: talentDeepEsopDividend,
      esopBuyback: talentDeepEsopBuyback,
      tick: talentDeepTick,
    };
  }
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && !GAME.sel.talentDeepOverview) {
    GAME.sel.talentDeepOverview = talentDeepOverview;
    GAME.sel.talentDeepEsopDecision = talentDeepEsopDecision;
  }
} catch (e) {}

/* ================= 人力深化二期（v2.49）：薪酬带宽 / 绩效校准会 / 关键人才保留 =================
 * 三件事都落在真实花名册（GAME.state.employees.list）与公司现金
 * （GAME.mut.money 真账）上，玩家亲手开启才动钱、才改薪、才改绩效：
 * ① 薪酬带宽：按职级给下限/中位/上限，老板采用或逐级改定后，看每个
 *    人落在带宽哪里；低于下限的人按绩效给调薪建议，批量调整当月差额
 *    先从现金付、月薪真涨（发薪读 e.salary），超上限的人默认冻结、
 *    老板选了才往上限收（满意度真跌、离职风险真升）；每月多花多少
 *    先算清，超过老板给的月预算整批拦下，一分不调。
 * ② 绩效校准会：每季度开一次（两次至少隔 75 天），会议费真扣、
 *    负责人半天耗在会上（负荷真涨）；各部门打分宽严拉平，可选强制
 *    分布把每部门的人按名次排进五档，校准后的绩效分真写回花名册，
 *    影响奖金（老板给奖金池才发，A/B 档按月薪比例分、超池等比缩）
 *    与晋升资格（85 分以上且非总监记为可晋升考察）；纪要留档可查。
 * ③ 关键人才保留：按绩效、能力、职级、岗位是否只有他一个人会、
 *    部门有没有接班人、眼下离职风险挑出关键人才并算离职概率；
 *    保留包含分期兑现的留任奖金、按月付的竞业补偿、一次发展承诺
 *    （培训名额当场付费、能力真涨）；到期真付、现金不够记逾期下次
 *    补付不赖账；提前离职未兑现的作废、已兑现的留任奖金退一半；
 *    对手挖角真会找上门，老板可跟涨月薪、发一笔安抚、谈一次，
 *    或放人走——放走和逾期不理，人就真从名册里走、编制真收回。
 * 状态挂 GAME.state.employees.hrV249（同 talentDeep 的存档路子，旧档
 * 无此键即全零）；读总览不建键、不花钱、不改薪，默认开局零变化；
 * 动作才建键。tick 幂等：分期按已付标记、竞业补偿按已付月数、
 * 挖角按冷却与状态，重复跑不重复扣钱。计划记 empId+姓名双核对，
 * 名册里同号不同名（串档）时暂停付款、不动钱。
 * 集成挂日界：hrV249Tick(day)（day 可省，读 GAME.state.time.day）。 */
var HR_V249_PARAMS = {
  bands: {
    '初级': { min: 6000, mid: 8000, max: 10000 },
    '中级': { min: 7000, mid: 9500, max: 12500 },
    '高级': { min: 8500, mid: 11500, max: 15000 },
    '资深': { min: 9500, mid: 13000, max: 17000 },
    '主管': { min: 11000, mid: 14000, max: 18000 },
    '经理': { min: 13000, mid: 16500, max: 21000 },
    '副总监': { min: 15000, mid: 19500, max: 25000 },
    '办公室副主任': { min: 15000, mid: 19500, max: 25000 },
    '总监': { min: 20000, mid: 26000, max: 34000 },
  },
  calib: {
    cooldownDays: 75, baseCostYuan: 6000, perHeadYuan: 50,
    bonusRateA: 0.5, bonusRateB: 0.25, promotePerfMin: 85,
  },
  retention: {
    defaultMonths: 12, bonusMonthsSalary: 2, nonCompeteMonthsSalary: 1,
    developCostYuan: 10000, breachClawbackRate: 0.5,
    poachOfferRate: 1.3, poachDeadlineDays: 14, poachCooldownDays: 45,
    talkCostYuan: 2000, comfortMonthsSalary: 1,
  },
};
var _HR_LEVEL_ORDER = ['初级', '中级', '高级', '资深', '主管', '经理', '副总监', '办公室副主任', '总监'];

function _hrDay(dayOpt) {
  if (typeof dayOpt === 'number') return dayOpt;
  return _tdDay();
}
function _hrBlank() {
  return {
    seq: 0, lastTickDay: -1, enabledDay: null, bands: null, bandHistory: [], adjustments: [],
    calibrations: [], lastCalibDay: -9999, retention: {}, poach: [],
    lastPoachDay: -9999, notices: [], ledger: [],
    stats: {
      bandAdjustPeople: 0, bandMonthlyDeltaYuan: 0, bandSpentYuan: 0,
      calibHeld: 0, calibCostYuan: 0, calibBonusYuan: 0,
      retentionCreated: 0, retentionPaidYuan: 0, breachClawbackYuan: 0,
      poachSeen: 0, poachKept: 0, poachLost: 0,
    },
  };
}
/* 状态：create=false 只读不建键（默认开局零变化）；已有状态懒补齐，
 * 残缺字段修正回可用形状，不丢已有记录（旧档自愈、防串档）。 */
function _hrState(create) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state || !GAME.state.employees) return null;
    var s = GAME.state.employees.hrV249;
    if (!s || typeof s !== 'object') {
      if (!create) return null;
      s = GAME.state.employees.hrV249 = _hrBlank();
      s.enabledDay = _hrDay();
      return s;
    }
    var b = _hrBlank();
    if (typeof s.seq !== 'number') s.seq = 0;
    if (typeof s.lastTickDay !== 'number') s.lastTickDay = -1;
    if (typeof s.enabledDay !== 'number') s.enabledDay = _hrDay();
    if (!s.bands || typeof s.bands !== 'object') s.bands = null;
    else {
      for (var lv in s.bands) {
        var bd = s.bands[lv];
        if (!bd || !(bd.min > 0) || !(bd.mid >= bd.min) || !(bd.max >= bd.mid)) delete s.bands[lv];
      }
      if (!Object.keys(s.bands).length) s.bands = null;
    }
    if (!Array.isArray(s.bandHistory)) s.bandHistory = [];
    if (!Array.isArray(s.adjustments)) s.adjustments = [];
    if (!Array.isArray(s.calibrations)) s.calibrations = [];
    if (typeof s.lastCalibDay !== 'number') s.lastCalibDay = -9999;
    if (!s.retention || typeof s.retention !== 'object') s.retention = {};
    if (!Array.isArray(s.poach)) s.poach = [];
    if (typeof s.lastPoachDay !== 'number') s.lastPoachDay = -9999;
    if (!Array.isArray(s.notices)) s.notices = [];
    if (!Array.isArray(s.ledger)) s.ledger = [];
    if (!s.stats || typeof s.stats !== 'object') s.stats = b.stats;
    for (var k in b.stats) if (typeof s.stats[k] !== 'number') s.stats[k] = 0;
    return s;
  } catch (e) { return null; }
}
function _hrNotice(s, kind, text) {
  s.notices.unshift({ day: _hrDay(), kind: kind, text: text });
  if (s.notices.length > 30) s.notices.length = 30;
}
function _hrLedger(s, kind, yuan, text) {
  s.ledger.unshift({ day: _hrDay(), kind: kind, yuan: Math.round(yuan || 0), text: text });
  if (s.ledger.length > 60) s.ledger.length = 60;
}
function _hrEarn(yuan, why) {
  yuan = Math.round(yuan);
  if (yuan <= 0) return false;
  try { return !!(GAME.mut && GAME.mut.money && GAME.mut.money.earn(yuan, why)); } catch (e) { return false; }
}
function _hrActiveRoster() {
  return _tdRoster(false).filter(function (e) {
    return e && (e.status === '在职' || e.status === '试用期') && e.salary > 0;
  });
}
function _hrBandsOf(s) {
  var out = {}, src = (s && s.bands) ? s.bands : null;
  _HR_LEVEL_ORDER.forEach(function (lv) {
    var d = HR_V249_PARAMS.bands[lv];
    var b = (src && src[lv]) ? src[lv] : d;
    out[lv] = { min: b.min, mid: b.mid, max: b.max, adopted: !!(src && src[lv]) };
  });
  return out;
}
/* 调薪建议：绩效越好越往中位靠，绩效一般先补到下限。 */
function _hrSuggestedSalary(e, band) {
  var target;
  if (e.perf >= 85) target = band.mid;
  else if (e.perf >= 70) target = band.min + (band.mid - band.min) * 0.5;
  else target = band.min;
  target = Math.round(target / 100) * 100;
  return Math.max(e.salary, target);
}
function _hrBandAnalysis(s) {
  var bands = _hrBandsOf(s);
  var rows = {}, totals = {
    n: 0, below: 0, inBand: 0, above: 0,
    monthlyToMinYuan: 0, monthlyToSuggestedYuan: 0, aboveExcessMonthlyYuan: 0,
  };
  _HR_LEVEL_ORDER.forEach(function (lv) {
    rows[lv] = {
      level: lv, band: bands[lv], n: 0, below: 0, inBand: 0, above: 0,
      belowList: [], aboveList: [],
    };
  });
  _hrActiveRoster().forEach(function (e) {
    var row = rows[e.level];
    if (!row) return;
    var band = row.band;
    row.n++; totals.n++;
    var item = {
      empId: e.id, name: e.name, dept: e.dept, deptName: _tdDeptName(e.dept),
      pos: e.pos, level: e.level, salary: e.salary, perf: e.perf,
    };
    if (e.salary < band.min) {
      item.gapToMinYuan = band.min - e.salary;
      item.suggestedSalary = _hrSuggestedSalary(e, band);
      item.suggestedRaiseYuan = item.suggestedSalary - e.salary;
      row.below++; totals.below++;
      row.belowList.push(item);
      totals.monthlyToMinYuan += item.gapToMinYuan;
      totals.monthlyToSuggestedYuan += item.suggestedRaiseYuan;
    } else if (e.salary > band.max) {
      item.excessYuan = e.salary - band.max;
      row.above++; totals.above++;
      row.aboveList.push(item);
      totals.aboveExcessMonthlyYuan += item.excessYuan;
    } else { row.inBand++; totals.inBand++; }
  });
  var list = _HR_LEVEL_ORDER.map(function (lv) {
    var r = rows[lv];
    r.belowList.sort(function (a, b) { return b.gapToMinYuan - a.gapToMinYuan; });
    r.aboveList.sort(function (a, b) { return b.excessYuan - a.excessYuan; });
    return r;
  }).filter(function (r) { return r.n > 0; });
  return { adopted: !!(s && s.bands), rows: list, totals: totals };
}

function hrV249AdoptBands(opts) {
  opts = opts || {};
  var s = _hrState(true);
  if (!s) return { ok: false, reason: '员工名册还没准备好，带宽定不下来。' };
  var src = (opts.bands && typeof opts.bands === 'object') ? opts.bands : HR_V249_PARAMS.bands;
  var bands = {};
  for (var i = 0; i < _HR_LEVEL_ORDER.length; i++) {
    var lv = _HR_LEVEL_ORDER[i], b = src[lv] || HR_V249_PARAMS.bands[lv];
    var min = Math.round(+b.min / 100) * 100, mid = Math.round(+b.mid / 100) * 100, max = Math.round(+b.max / 100) * 100;
    if (!(min >= 3000) || !(mid > min) || !(max > mid))
      return { ok: false, reason: lv + '的带宽不合规矩：下限要低于中位、中位要低于上限，下限至少 ¥3,000。' };
    bands[lv] = { min: min, mid: mid, max: max };
  }
  s.bands = bands;
  s.bandHistory.unshift({ day: _hrDay(), text: '采用薪酬带宽（' + _HR_LEVEL_ORDER.length + ' 个职级）' });
  if (s.bandHistory.length > 20) s.bandHistory.length = 20;
  var a = _hrBandAnalysis(s);
  _tdLog('薪酬', '薪酬带宽已定下：' + a.totals.below + ' 人月薪低于下限、' + a.totals.above + ' 人超过上限，补到下限每月多花 ' + _tdMoney(a.totals.monthlyToMinYuan));
  return { ok: true, bands: bands, analysis: a };
}
function hrV249SetBand(level, min, mid, max) {
  if (_HR_LEVEL_ORDER.indexOf(level) < 0) return { ok: false, reason: '没有「' + level + '」这个职级。' };
  min = Math.round(+min / 100) * 100; mid = Math.round(+mid / 100) * 100; max = Math.round(+max / 100) * 100;
  if (!(min >= 3000) || !(mid > min) || !(max > mid))
    return { ok: false, reason: level + '的带宽不合规矩：下限要低于中位、中位要低于上限，下限至少 ¥3,000。' };
  var s = _hrState(true);
  if (!s) return { ok: false, reason: '员工名册还没准备好，带宽定不下来。' };
  if (!s.bands) { var r = hrV249AdoptBands(); if (!r.ok) return r; }
  s.bands[level] = { min: min, mid: mid, max: max };
  s.bandHistory.unshift({ day: _hrDay(), text: level + '带宽改为 ' + _tdMoney(min) + ' / ' + _tdMoney(mid) + ' / ' + _tdMoney(max) });
  if (s.bandHistory.length > 20) s.bandHistory.length = 20;
  return { ok: true, level: level, band: s.bands[level], analysis: _hrBandAnalysis(s) };
}
/* 批量调整：scope 'min' 只补到下限，'suggested' 按绩效建议调；
 * includeAbove 'trim' 才把超上限的往上限收（默认冻结不动）。
 * budgetMonthlyYuan 是每月多花的上限，超了整批拦下。 */
function hrV249ApplyBandAdjust(opts) {
  opts = opts || {};
  var s = _hrState(false);
  if (!s || !s.bands) return { ok: false, reason: '薪酬带宽还没定下，先采用带宽再调薪。' };
  var scope = opts.scope === 'min' ? 'min' : 'suggested';
  var trim = opts.includeAbove === 'trim';
  var bands = _hrBandsOf(s);
  var onlyIds = Array.isArray(opts.empIds) && opts.empIds.length
    ? opts.empIds.map(String) : null;
  var plan = [];
  _hrActiveRoster().forEach(function (e) {
    if (onlyIds && onlyIds.indexOf(String(e.id)) < 0) return;
    if (opts.deptId && e.dept !== opts.deptId) return;
    var band = bands[e.level];
    if (!band) return;
    var target = null;
    if (e.salary < band.min) target = scope === 'min' ? band.min : _hrSuggestedSalary(e, band);
    else if (trim && e.salary > band.max) target = band.max;
    if (target != null && target !== e.salary)
      plan.push({ emp: e, from: e.salary, to: target, delta: target - e.salary });
  });
  if (!plan.length) return { ok: false, reason: '没有要调整的人：低于下限的已经补齐了' + (trim ? '，超上限的也已收回带宽内。' : '。') };
  var monthlyDelta = plan.reduce(function (n, p) { return n + p.delta; }, 0);
  var budget = (typeof opts.budgetMonthlyYuan === 'number') ? Math.round(opts.budgetMonthlyYuan) : null;
  if (budget != null && monthlyDelta > budget)
    return {
      ok: false, budgetBlocked: true, people: plan.length, monthlyDeltaYuan: monthlyDelta,
      reason: '这批 ' + plan.length + ' 人调完每月多花 ' + _tdMoney(monthlyDelta) + '，超过你给的月预算 ' + _tdMoney(budget) + '，整批拦下了，一个人没调。把预算放宽或分批调。',
    };
  var immediate = Math.max(0, monthlyDelta); /* 当月差额先付，往后发薪按新月薪 */
  if (immediate > 0 && _tdCash() < immediate)
    return { ok: false, people: plan.length, monthlyDeltaYuan: monthlyDelta, reason: '现金只有 ' + _tdMoney(_tdCash()) + '，这批调薪当月差额要付 ' + _tdMoney(immediate) + '，付不出来，一个人没调。' };
  if (immediate > 0 && !_tdSpend(immediate, '薪酬带宽调薪（' + plan.length + ' 人当月差额）'))
    return { ok: false, reason: '现金不够，调薪的钱没付出去，一个人没调。' };
  var raised = 0, trimmed = 0;
  plan.forEach(function (p) {
    p.emp.salary = p.to;
    if (p.delta > 0) { raised++; _tdBumpSat(p.emp, p.delta >= 1500 ? 6 : 4, -3); if (p.emp.risk === '高') p.emp.risk = '中'; }
    else { trimmed++; _tdBumpSat(p.emp, -8, 6); p.emp.risk = p.emp.risk === '低' ? '中' : '高'; }
    _tdCareerLog(p.emp, '月薪从 ' + _tdMoney(p.from) + ' 调到 ' + _tdMoney(p.to) + (p.delta > 0 ? '，落回薪酬带宽里' : '，收回薪酬带宽上限'));
  });
  var rec = {
    day: _hrDay(), scope: scope, trim: trim, people: plan.length,
    raised: raised, trimmed: trimmed, monthlyDeltaYuan: monthlyDelta,
    immediateYuan: immediate, budgetMonthlyYuan: budget,
    details: plan.slice(0, 50).map(function (p) {
      return { empId: p.emp.id, name: p.emp.name, level: p.emp.level, from: p.from, to: p.to, delta: p.delta };
    }),
  };
  s.adjustments.unshift(rec);
  if (s.adjustments.length > 20) s.adjustments.length = 20;
  s.stats.bandAdjustPeople += plan.length;
  s.stats.bandMonthlyDeltaYuan += monthlyDelta;
  s.stats.bandSpentYuan += immediate;
  _hrLedger(s, '调薪', -immediate, '带宽调薪 ' + plan.length + ' 人，每月' + (monthlyDelta >= 0 ? '多花 ' : '少花 ') + _tdMoney(Math.abs(monthlyDelta)));
  _tdFeed('人力资源中心', '人力资源中心', '薪酬带宽调薪完成：' + raised + ' 人涨薪' + (trimmed ? '、' + trimmed + ' 人收回上限' : '') + '，每月人力成本' + (monthlyDelta >= 0 ? '增加 ' : '减少 ') + _tdMoney(Math.abs(monthlyDelta)));
  return { ok: true, adjustment: rec, people: plan.length, raised: raised, trimmed: trimmed, monthlyDeltaYuan: monthlyDelta, immediateYuan: immediate };
}

/* ================= ② 绩效校准会 ================= */
function _hrDist(list) {
  var d = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  list.forEach(function (e) { d[_hrGradeOf(e.perf)]++; });
  return d;
}
function _hrGradeOf(perf) {
  return perf >= 85 ? 'A' : perf >= 75 ? 'B' : perf >= 65 ? 'C' : perf >= 55 ? 'D' : 'E';
}
function _hrAvg(list) {
  if (!list.length) return 0;
  return Math.round(list.reduce(function (n, e) { return n + e.perf; }, 0) / list.length * 10) / 10;
}
function hrV249HoldCalibration(opts) {
  opts = opts || {};
  var P = HR_V249_PARAMS.calib;
  var day = _hrDay();
  var roster = _hrActiveRoster();
  if (roster.length < 5) return { ok: false, reason: '名册里人太少，开不了校准会。' };
  var s = _hrState(true);
  if (!s) return { ok: false, reason: '员工名册还没准备好，校准会开不起来。' };
  if (day - s.lastCalibDay < P.cooldownDays)
    return { ok: false, reason: '上一场校准会是 ' + _emp3DateTxt(s.lastCalibDay) + ' 开的，绩效校准一季度一次，至少隔 ' + P.cooldownDays + ' 天，' + _emp3DateTxt(s.lastCalibDay + P.cooldownDays) + ' 再开。' };
  var forced = !!opts.forced;
  var bonusPool = Math.max(0, Math.round(+opts.bonusPoolYuan || 0));
  var cost = P.baseCostYuan + roster.length * P.perHeadYuan;
  if (_tdCash() < cost + bonusPool)
    return { ok: false, costYuan: cost, reason: '现金只有 ' + _tdMoney(_tdCash()) + '，校准会费用 ' + _tdMoney(cost) + (bonusPool ? ' 加奖金池 ' + _tdMoney(bonusPool) : '') + ' 一共 ' + _tdMoney(cost + bonusPool) + '，付不出来，会没开成。' };
  var companyAvgBefore = _hrAvg(roster);
  var byDept = {};
  roster.forEach(function (e) { (byDept[e.dept] = byDept[e.dept] || []).push(e); });
  var deptRows = [], changes = [];
  Object.keys(byDept).forEach(function (deptId) {
    var list = byDept[deptId];
    var avgBefore = _hrAvg(list);
    var distBefore = _hrDist(list);
    /* 部门打分宽严拉平：打分偏松的部门整体往下校，偏严的往上校 */
    var shift = _emp3Clamp(Math.round((companyAvgBefore - avgBefore) * 0.3), -3, 3);
    var ranked = list.slice().sort(function (a, b) {
      return (b.perf + b.ability * 0.3) - (a.perf + a.ability * 0.3) || a.id - b.id;
    });
    ranked.forEach(function (e, ix) {
      var before = e.perf;
      var next = before + shift;
      if (forced && list.length >= 5) {
        var pct = (ix + 1) / list.length;
        var target = pct <= 0.10 ? 88 : pct <= 0.30 ? 80 : pct <= 0.80 ? 70 : pct <= 0.95 ? 62 : 55;
        next = Math.round(next * 0.6 + target * 0.4);
      }
      next = _emp3Clamp(Math.round(next), 30, 98);
      changes.push({ emp: e, before: before, after: next });
    });
    deptRows.push({
      dept: deptId, deptName: _tdDeptName(deptId), n: list.length,
      avgBefore: avgBefore, shift: shift, distBefore: distBefore,
      avgAfter: 0, distAfter: null,
    });
  });
  /* 奖金先算清：A 档半个月薪、B 档四分之一个月薪，超池等比缩 */
  var bonusDue = 0, bonusRows = [];
  changes.forEach(function (c) {
    var g = _hrGradeOf(c.after);
    if (g === 'A' || g === 'B') {
      var due = Math.round(c.emp.salary * (g === 'A' ? P.bonusRateA : P.bonusRateB));
      bonusDue += due;
      bonusRows.push({ emp: c.emp, grade: g, due: due, paid: 0 });
    }
  });
  var bonusPaid = 0;
  if (bonusPool > 0 && bonusDue > 0) {
    var rate = Math.min(1, bonusPool / bonusDue);
    bonusRows.forEach(function (r) { r.paid = Math.floor(r.due * rate); bonusPaid += r.paid; });
  }
  if (!_tdSpend(cost, '绩效校准会（' + roster.length + ' 人）'))
    return { ok: false, reason: '现金不够，校准会费用没付出去，会没开成。' };
  if (bonusPaid > 0 && !_tdSpend(bonusPaid, '绩效校准奖金（' + bonusRows.length + ' 人）')) {
    bonusRows.forEach(function (r) { r.paid = 0; });
    bonusPaid = 0;
  }
  var paidById = {};
  bonusRows.forEach(function (r) { paidById[String(r.emp.id)] = r.paid; });
  var changedCount = 0, eligible = [];
  changes.forEach(function (c) {
    var e = c.emp;
    if (c.after !== c.before) changedCount++;
    e.perf = c.after;
    e.calibGrade = _hrGradeOf(c.after);
    e.calibDay = day;
    e.promoteReady = c.after >= P.promotePerfMin && e.level !== '总监';
    if (e.promoteReady) eligible.push({ empId: e.id, name: e.name, deptName: _tdDeptName(e.dept), pos: e.pos, level: e.level, perf: e.perf });
    e.potential = (e.ability >= 80 && e.perf >= 85) ? '高' : (e.ability >= 65 ? '中' : '一般');
    if (e.calibGrade === 'A' || e.calibGrade === 'B') _tdBumpSat(e, 4, -2);
    else if (e.calibGrade === 'D' || e.calibGrade === 'E') _tdBumpSat(e, forced ? -6 : -4, 4);
    /* 负责人半天耗在会上：总监/副总监负荷真涨 */
    if (e.level === '总监' || e.level === '副总监' || e.level === '办公室副主任')
      e.workload = _emp3Clamp((e.workload || 85) + 3, 40, 140);
    var paid = paidById[String(e.id)] || 0;
    if (paid > 0) _tdCareerLog(e, '绩效校准定为 ' + e.calibGrade + ' 档（' + e.perf + ' 分），奖金到账 ' + _tdMoney(paid));
    else if (c.after !== c.before) _tdCareerLog(e, '绩效校准后 ' + c.before + ' 分变为 ' + c.after + ' 分，定为 ' + e.calibGrade + ' 档');
  });
  deptRows.forEach(function (r) {
    var list = byDept[r.dept];
    r.avgAfter = _hrAvg(list);
    r.distAfter = _hrDist(list);
  });
  deptRows.sort(function (a, b) { return b.n - a.n; });
  var companyAvgAfter = _hrAvg(roster);
  var sorted = changes.slice().sort(function (a, b) { return b.after - a.after; });
  var minutes = _emp3DateTxt(day) + ' 绩效校准会：' + roster.length + ' 人参评，' +
    (forced ? '各部门按强制分布排档，' : '各部门打分宽严拉平，') +
    changedCount + ' 人绩效分有变化，全公司平均 ' + companyAvgBefore + ' 分校为 ' + companyAvgAfter + ' 分；' +
    eligible.length + ' 人达到晋升考察线（' + P.promotePerfMin + ' 分以上）；' +
    (bonusPaid > 0 ? '校准奖金发了 ' + _tdMoney(bonusPaid) + ' 到 ' + bonusRows.length + ' 人手里。' : '这次没设奖金池，A/B 档应发奖金约 ' + _tdMoney(bonusDue) + ' 未发。');
  var rec = {
    id: 'cal' + (++s.seq), day: day, forced: forced, participants: roster.length,
    costYuan: cost, hours: Math.round(roster.length * 0.5), /* 每人约半小时、负责人半天 */
    companyAvgBefore: companyAvgBefore, companyAvgAfter: companyAvgAfter,
    changedCount: changedCount, bonusDueYuan: bonusDue, bonusPoolYuan: bonusPool,
    bonusPaidYuan: bonusPaid, bonusPeople: bonusRows.length,
    deptRows: deptRows, eligible: eligible.slice(0, 20),
    topNames: sorted.slice(0, 5).map(function (c) { return c.emp.name + '（' + c.after + ' 分）'; }),
    bottomNames: sorted.slice(-5).map(function (c) { return c.emp.name + '（' + c.after + ' 分）'; }),
    minutes: minutes,
  };
  s.calibrations.unshift(rec);
  if (s.calibrations.length > 12) s.calibrations.length = 12;
  s.lastCalibDay = day;
  s.stats.calibHeld++;
  s.stats.calibCostYuan += cost;
  s.stats.calibBonusYuan += bonusPaid;
  _hrLedger(s, '校准会', -(cost + bonusPaid), minutes);
  _hrNotice(s, '绩效校准', minutes);
  _tdFeed('人力资源中心', '人力资源中心', '绩效校准会开完了：' + changedCount + ' 人分数有变化，' + eligible.length + ' 人够格晋升考察' + (bonusPaid ? '，奖金 ' + _tdMoney(bonusPaid) + ' 已发' : ''));
  return { ok: true, calibration: rec };
}

/* ================= ③ 关键人才识别与离职风险演算 ================= */
function _hrLeaveRisk(e, s, bands) {
  var risk = 8;
  var reasons = [];
  if (e.risk === '高') { risk += 22; reasons.push('眼下离职风险已经标高'); }
  else if (e.risk === '中') { risk += 10; reasons.push('眼下离职风险标中'); }
  var band = bands[e.level];
  if (band && e.salary < band.min) { risk += 14; reasons.push('月薪 ' + _tdMoney(e.salary) + ' 低于' + e.level + '带宽下限 ' + _tdMoney(band.min) + '，同行开价容易带走'); }
  else if (band && e.salary < band.mid * 0.85) { risk += 6; reasons.push('月薪在带宽下段'); }
  if ((e.workload || 85) >= 110) { risk += 10; reasons.push('负荷 ' + e.workload + '，长期超载'); }
  var sat = _tdSat(e);
  if (sat < 55) { risk += 12; reasons.push('满意度只有 ' + sat); }
  else if (sat < 65) { risk += 5; reasons.push('满意度偏低（' + sat + '）'); }
  if (e.perf >= 82) { risk += 8; reasons.push('绩效 ' + e.perf + ' 分，是同行盯着的人'); }
  if (typeof e.payWant === 'number' && e.payWant > e.salary * 1.1) { risk += 8; reasons.push('期望月薪 ' + _tdMoney(e.payWant) + '，和现薪拉开了差距'); }
  var plan = s && s.retention[String(e.id)];
  if (plan && plan.status === '生效中') {
    risk = Math.round(risk * 0.45);
    reasons.push('有保留包在身，未兑现的钱留着人');
  }
  return { pct: _emp3Clamp(Math.round(risk), 2, 85), reasons: reasons };
}
function hrV249KeyTalent(limit) {
  var s = _hrState(false);
  var bands = _hrBandsOf(s);
  var roster = _hrActiveRoster();
  var slotCount = {}, deptReady = {};
  roster.forEach(function (e) {
    var key = e.dept + '|' + (e.slot || e.pos);
    slotCount[key] = (slotCount[key] || 0) + 1;
  });
  roster.forEach(function (e) {
    if (e.level !== '总监' && e.perf >= 75 && e.ability >= 70)
      deptReady[e.dept] = (deptReady[e.dept] || 0) + 1;
  });
  var rows = roster.map(function (e) {
    var rank = _TD_LEVEL_RANK[e.level] || 1;
    var score = Math.round(e.perf * 0.38 + e.ability * 0.32 + rank * 2.2);
    var reasons = [];
    if (e.perf >= 80) reasons.push('绩效 ' + e.perf + ' 分');
    if (e.ability >= 80) reasons.push('能力 ' + e.ability + ' 分');
    if (rank >= 6) reasons.push(e.level + '，管着一摊事');
    var scarce = slotCount[e.dept + '|' + (e.slot || e.pos)] === 1;
    if (scarce) { score += 10; reasons.push('「' + (e.slot || e.pos) + '」在' + _tdDeptName(e.dept) + '只有他一个人'); }
    var expert = (e.skills || []).filter(function (x) { return String(x).indexOf('精通') >= 0; }).length;
    if (expert) { score += expert * 3; reasons.push(expert + ' 项技能到了精通'); }
    var succRisk = rank >= 7 && !(deptReady[e.dept] > 0);
    if (succRisk) { score += 8; reasons.push(_tdDeptName(e.dept) + '还没有能接他班的人'); }
    else if (rank >= 7) reasons.push(_tdDeptName(e.dept) + '有 ' + deptReady[e.dept] + ' 名可接班的人选');
    if (e.potential === '高') { score += 5; reasons.push('潜力标高'); }
    var leave = _hrLeaveRisk(e, s, bands);
    var plan = s && s.retention[String(e.id)];
    return {
      empId: e.id, name: e.name, dept: e.dept, deptName: _tdDeptName(e.dept),
      pos: e.pos, level: e.level, salary: e.salary, perf: e.perf, ability: e.ability,
      score: _emp3Clamp(score, 0, 100), reasons: reasons,
      scarce: scarce, successionRisk: succRisk,
      leaveRiskPct: leave.pct, leaveReasons: leave.reasons,
      hasPlan: !!(plan && plan.status === '生效中'),
      planStatus: plan ? plan.status : null,
    };
  }).filter(function (r) { return r.score >= 55 || r.perf >= 80; })
    .sort(function (a, b) { return (b.score + b.leaveRiskPct * 0.3) - (a.score + a.leaveRiskPct * 0.3); });
  return rows.slice(0, limit || 10);
}

function hrV249CreateRetention(empId, opts) {
  opts = opts || {};
  var P = HR_V249_PARAMS.retention;
  var e = _tdEmpById(empId);
  if (!e || (e.status !== '在职' && e.status !== '试用期'))
    return { ok: false, reason: '名册里找不到这个人，保留包签不了。' };
  var s = _hrState(true);
  if (!s) return { ok: false, reason: '员工名册还没准备好，保留包签不了。' };
  var old = s.retention[String(e.id)];
  if (old && old.status === '生效中')
    return { ok: false, reason: e.name + ' 已经有一份生效中的保留包（到 ' + _emp3DateTxt(old.endDay) + '），不用重复签。' };
  var months = _emp3Clamp(Math.round(+opts.months || P.defaultMonths), 3, 24);
  var bonusYuan = Math.max(0, Math.round(+opts.bonusYuan || e.salary * P.bonusMonthsSalary));
  var nonCompeteYuan = opts.nonCompeteYuan != null
    ? Math.max(0, Math.round(+opts.nonCompeteYuan || 0))
    : Math.round(e.salary * P.nonCompeteMonthsSalary);
  var develop = opts.development !== false;
  var developCost = develop ? P.developCostYuan : 0;
  if (bonusYuan + nonCompeteYuan <= 0 && !develop)
    return { ok: false, reason: '保留包里什么都没有：留任奖金、竞业补偿、发展承诺至少给一样。' };
  if (developCost > 0 && _tdCash() < developCost)
    return { ok: false, reason: '现金只有 ' + _tdMoney(_tdCash()) + '，发展承诺的培训名额要先付 ' + _tdMoney(developCost) + '，付不出来，保留包没签成。' };
  var bands = _hrBandsOf(s);
  var riskBefore = _hrLeaveRisk(e, null, bands).pct;
  var day = _hrDay();
  var totalDays = months * 30;
  var tranches = [];
  if (bonusYuan > 0) {
    var cuts = [Math.floor(bonusYuan / 3), Math.floor(bonusYuan / 3)];
    cuts.push(bonusYuan - cuts[0] - cuts[1]);
    [1, 2, 3].forEach(function (i) {
      tranches.push({
        ix: i, dueDay: day + Math.round(totalDays * i / 3), yuan: cuts[i - 1],
        paid: false, paidDay: null, overdue: false,
      });
    });
  }
  if (developCost > 0 && !_tdSpend(developCost, '关键人才发展承诺：' + e.name + ' 培训名额'))
    return { ok: false, reason: '现金不够，培训名额的钱没付出去，保留包没签成。' };
  var plan = {
    id: 'ret' + (++s.seq), empId: e.id, empName: e.name, dept: e.dept,
    deptName: _tdDeptName(e.dept), pos: e.pos, level: e.level,
    startDay: day, months: months, endDay: day + totalDays, status: '生效中',
    bonusYuan: bonusYuan, tranches: tranches,
    nonCompeteYuan: nonCompeteYuan,
    nonCompeteMonthlyYuan: nonCompeteYuan ? Math.round(nonCompeteYuan / months) : 0,
    nonCompetePaidMonths: 0, nonCompetePaidYuan: 0, nonCompeteOverdue: false,
    development: develop ? (opts.developmentText || '培训名额 + 晋升考察优先') : '',
    developCostYuan: developCost,
    paidBonusYuan: 0, committedYuan: bonusYuan + nonCompeteYuan,
    leaveRiskBeforePct: riskBefore, leaveRiskAfterPct: 0,
    breachClawbackYuan: 0, closedDay: null, closeReason: '',
  };
  s.retention[String(e.id)] = plan;
  plan.leaveRiskAfterPct = _hrLeaveRisk(e, s, bands).pct;
  e.retentionPlanId = plan.id;
  _tdBumpSat(e, 6, -4);
  if (e.risk === '高') e.risk = '中';
  if (develop) {
    e.trainCount = (e.trainCount || 0) + 1;
    e.ability = _emp3Clamp((e.ability || 60) + 2, 30, 98);
  }
  s.stats.retentionCreated++;
  s.stats.retentionPaidYuan += developCost;
  _hrLedger(s, '保留包', -developCost, '给 ' + e.name + ' 签保留包：留任奖金 ' + _tdMoney(bonusYuan) + ' 分三期、竞业补偿 ' + _tdMoney(nonCompeteYuan) + ' 按月付' + (develop ? '、发展承诺已付培训名额 ' + _tdMoney(developCost) : ''));
  _tdCareerLog(e, '公司签了保留包：留任奖金 ' + _tdMoney(bonusYuan) + ' 分三期兑现，待满 ' + months + ' 个月拿全' + (develop ? '，还给了培训名额' : ''));
  _tdFeed('人力资源中心', '人力资源中心', '给 ' + e.name + '（' + plan.deptName + ' · ' + e.pos + '）签了 ' + months + ' 个月保留包，离职风险从约 ' + riskBefore + '% 降到约 ' + plan.leaveRiskAfterPct + '%');
  return { ok: true, plan: plan };
}
/* 人真走：名册除名、编制收回；有保留包的按违约结算（未兑现作废、
 * 已兑现留任奖金退一半到公司现金）。 */
function _hrEmpLeaves(s, e, reason) {
  var dept = _tdDept(e.dept);
  GAME.state.employees.list = _tdRoster(false).filter(function (x) { return String(x.id) !== String(e.id); });
  if (dept && dept.hc > 0) { dept.hc--; dept._x = null; }
  var clawback = 0;
  var plan = s && s.retention[String(e.id)];
  if (plan && plan.status === '生效中') {
    clawback = Math.round(plan.paidBonusYuan * HR_V249_PARAMS.retention.breachClawbackRate);
    if (clawback > 0 && _hrEarn(clawback, '保留包违约退还：' + e.name)) {
      plan.breachClawbackYuan = clawback;
      s.stats.breachClawbackYuan += clawback;
    } else clawback = plan.breachClawbackYuan || 0;
    plan.status = '已离职违约';
    plan.closedDay = _hrDay();
    plan.closeReason = reason;
    _hrLedger(s, '违约退还', clawback, e.name + ' 提前离职，未兑现的保留包作废' + (clawback ? '，已兑现留任奖金退回一半 ' + _tdMoney(clawback) : ''));
  }
  if (s) _hrNotice(s, '离职', e.name + '（' + _tdDeptName(e.dept) + ' · ' + e.pos + '）' + reason + '，已从名册除名，编制收回。');
  _tdFeed('人力资源中心', '人力资源中心', e.name + '（' + _tdDeptName(e.dept) + ' · ' + e.pos + '）' + reason + '，岗位空出来了');
  return clawback;
}
function _hrMaybePoach(s, day) {
  var P = HR_V249_PARAMS.retention;
  if (s.poach.some(function (p) { return p.status === '待应对'; })) return 0;
  if (day - s.lastPoachDay < P.poachCooldownDays) return 0;
  if (typeof s.enabledDay === 'number' && day - s.enabledDay < 30) return 0; /* 刚开启先过一个月，对手才盯上 */
  var key = hrV249KeyTalent(6);
  for (var i = 0; i < key.length; i++) {
    var k = key[i];
    /* 风险高的人对手迟早找上门；风险低的按确定性哈希碰运气，不掷骰子 */
    var windowIx = Math.floor(day / 30);
    var hit = k.leaveRiskPct >= 35
      ? _tdHash01('poach|' + k.empId + '|' + windowIx) < 0.6
      : _tdHash01('poach|' + k.empId + '|' + windowIx) < k.leaveRiskPct / 200;
    if (!hit) continue;
    var e = _tdEmpById(k.empId);
    if (!e) continue;
    var offer = Math.round(e.salary * P.poachOfferRate / 100) * 100;
    var ev = {
      id: 'poach' + (++s.seq), empId: e.id, empName: e.name, dept: e.dept,
      deptName: k.deptName, pos: e.pos, level: e.level,
      salaryYuan: e.salary, offerSalaryYuan: offer,
      day: day, deadlineDay: day + P.poachDeadlineDays, status: '待应对',
      leaveRiskPct: k.leaveRiskPct, hasPlan: k.hasPlan, resolvedDay: null, resolution: '',
    };
    s.poach.unshift(ev);
    if (s.poach.length > 20) s.poach.length = 20;
    s.lastPoachDay = day;
    s.stats.poachSeen++;
    _hrNotice(s, '挖角', '同行开出月薪 ' + _tdMoney(offer) + ' 挖 ' + e.name + '（' + k.deptName + ' · ' + e.pos + '，现月薪 ' + _tdMoney(e.salary) + '），' + _emp3DateTxt(ev.deadlineDay) + ' 前要给个说法。');
    _tdFeed('人力资源中心', '人力资源中心', '同行在挖 ' + e.name + '，开价月薪 ' + _tdMoney(offer) + '，得尽快拿主意');
    return 1;
  }
  return 0;
}
function hrV249RespondPoach(poachId, action) {
  var s = _hrState(false);
  if (!s) return { ok: false, reason: '没有待应对的挖角。' };
  var ev = null;
  s.poach.forEach(function (p) { if (p.id === poachId) ev = p; });
  if (!ev || ev.status !== '待应对') return { ok: false, reason: '这场挖角已经处理过了。' };
  var e = _tdEmpById(ev.empId);
  if (!e || e.name !== ev.empName) return { ok: false, reason: '名册里对不上这个人，先核对再处理。' };
  var P = HR_V249_PARAMS.retention;
  var day = _hrDay();
  if (action === 'match') {
    var delta = ev.offerSalaryYuan - e.salary;
    if (delta <= 0) return { ok: false, reason: '他的月薪已经不低于同行开价了，不用跟涨。' };
    if (_tdCash() < delta) return { ok: false, reason: '现金只有 ' + _tdMoney(_tdCash()) + '，跟涨到 ' + _tdMoney(ev.offerSalaryYuan) + ' 当月差额要付 ' + _tdMoney(delta) + '，付不出来。' };
    if (!_tdSpend(delta, '留人跟涨月薪：' + e.name)) return { ok: false, reason: '现金不够，跟涨的钱没付出去。' };
    e.salary = ev.offerSalaryYuan;
    _tdBumpSat(e, 8, -4);
    if (e.risk === '高') e.risk = '中';
    ev.status = '已留住'; ev.resolution = '月薪跟涨到 ' + _tdMoney(e.salary);
    s.stats.poachKept++;
    _hrLedger(s, '留人', -delta, ev.resolution + '，' + e.name + ' 留下了');
    _tdCareerLog(e, '同行开价挖人，公司把月薪涨到 ' + _tdMoney(e.salary) + ' 留人');
  } else if (action === 'bonus') {
    var amount = Math.round(e.salary * P.comfortMonthsSalary);
    if (_tdCash() < amount) return { ok: false, reason: '现金只有 ' + _tdMoney(_tdCash()) + '，安抚奖金要 ' + _tdMoney(amount) + '，付不出来。' };
    if (!_tdSpend(amount, '留人安抚奖金：' + e.name)) return { ok: false, reason: '现金不够，安抚奖金没付出去。' };
    _tdBumpSat(e, 7, -3);
    if (e.risk === '高') e.risk = '中';
    ev.status = '已留住'; ev.resolution = '发安抚奖金 ' + _tdMoney(amount);
    s.stats.poachKept++;
    _hrLedger(s, '留人', -amount, ev.resolution + '，' + e.name + ' 留下了');
    _tdCareerLog(e, '同行开价挖人，公司发了安抚奖金 ' + _tdMoney(amount));
  } else if (action === 'talk') {
    if (_tdCash() < P.talkCostYuan) return { ok: false, reason: '现金连谈话的茶水和加班餐 ' + _tdMoney(P.talkCostYuan) + ' 都付不出来。' };
    if (!_tdSpend(P.talkCostYuan, '留人面谈：' + e.name)) return { ok: false, reason: '现金不够，面谈没谈成。' };
    var stayChance = _emp3Clamp(0.85 - ev.leaveRiskPct / 100, 0.15, 0.8);
    var stays = _tdHash01('talk|' + ev.id) < stayChance;
    _hrLedger(s, '留人', -P.talkCostYuan, '和 ' + e.name + ' 面谈挽留');
    if (stays) {
      _tdBumpSat(e, 5, -3);
      ev.status = '已留住'; ev.resolution = '面谈挽留成功';
      s.stats.poachKept++;
      _tdCareerLog(e, '同行开价挖人，老板亲自面谈后留了下来');
    } else {
      ev.status = '已被挖走'; ev.resolution = '面谈没留住';
      ev.resolvedDay = day;
      s.stats.poachLost++;
      var claw1 = _hrEmpLeaves(s, e, '被同行以月薪 ' + _tdMoney(ev.offerSalaryYuan) + ' 挖走了');
      return { ok: true, kept: false, event: ev, clawbackYuan: claw1, reason: '谈了，但 ' + ev.empName + ' 还是走了。' };
    }
  } else if (action === 'letGo') {
    ev.status = '已放行'; ev.resolution = '老板放人';
    ev.resolvedDay = day;
    s.stats.poachLost++;
    var claw2 = _hrEmpLeaves(s, e, '被同行以月薪 ' + _tdMoney(ev.offerSalaryYuan) + ' 挖走了');
    return { ok: true, kept: false, event: ev, clawbackYuan: claw2 };
  } else {
    return { ok: false, reason: '应对办法只有跟涨月薪、发安抚奖金、面谈挽留、放人走四种。' };
  }
  ev.resolvedDay = day;
  _hrNotice(s, '挖角', e.name + ' 留下了：' + ev.resolution + '。');
  return { ok: true, kept: true, event: ev };
}
function hrV249Tick(dayOpt) {
  var day = _hrDay(dayOpt);
  var s = _hrState(false);
  if (!s) return { ok: true, noop: true, day: day };
  var changed = 0;
  /* 保留包兑现：分期留任奖金 + 按月竞业补偿；现金不够记逾期，下次补付 */
  Object.keys(s.retention).forEach(function (key) {
    var plan = s.retention[key];
    if (!plan || plan.status !== '生效中') return;
    var e = _tdEmpById(plan.empId);
    if (e && e.name !== plan.empName) {
      plan.status = '已暂停核对';
      plan.closeReason = '名册里同号不同名，暂停付款核对';
      _hrNotice(s, '保留包', plan.empName + ' 的保留包暂停付款：名册里对不上人，先核对。');
      changed++;
      return;
    }
    if (!e) {
      _hrEmpLeaves(s, { id: plan.empId, name: plan.empName, dept: plan.dept, pos: plan.pos }, '已经离职');
      changed++;
      return;
    }
    plan.tranches.forEach(function (tr) {
      if (tr.paid || day < tr.dueDay) return;
      if (_tdSpend(tr.yuan, '留任奖金兑现：' + e.name + ' 第 ' + tr.ix + ' 期')) {
        tr.paid = true; tr.paidDay = day; tr.overdue = false;
        plan.paidBonusYuan += tr.yuan;
        s.stats.retentionPaidYuan += tr.yuan;
        _tdBumpSat(e, 4, -2);
        _hrLedger(s, '留任奖金', -tr.yuan, e.name + ' 留任奖金第 ' + tr.ix + ' 期兑现 ' + _tdMoney(tr.yuan));
        _hrNotice(s, '保留包', e.name + ' 的留任奖金第 ' + tr.ix + ' 期 ' + _tdMoney(tr.yuan) + ' 已兑现。');
        _tdCareerLog(e, '留任奖金第 ' + tr.ix + ' 期兑现 ' + _tdMoney(tr.yuan));
        changed++;
      } else if (!tr.overdue) {
        tr.overdue = true;
        _tdBumpSat(e, -6, 5);
        _hrNotice(s, '保留包', e.name + ' 的留任奖金第 ' + tr.ix + ' 期 ' + _tdMoney(tr.yuan) + ' 到期了，现金不够没付出去，记逾期，现金宽裕了自动补付。');
        changed++;
      }
    });
    if (plan.nonCompeteMonthlyYuan > 0) {
      var dueMonths = Math.min(plan.months, Math.floor((day - plan.startDay) / 30));
      while (plan.nonCompetePaidMonths < dueMonths) {
        var amt = plan.nonCompeteMonthlyYuan;
        if (plan.nonCompetePaidMonths === plan.months - 1)
          amt = plan.nonCompeteYuan - plan.nonCompetePaidYuan; /* 末月补齐尾差 */
        if (amt > 0 && _tdSpend(amt, '竞业补偿：' + e.name)) {
          plan.nonCompetePaidMonths++;
          plan.nonCompetePaidYuan += amt;
          plan.nonCompeteOverdue = false;
          s.stats.retentionPaidYuan += amt;
          changed++;
        } else {
          if (!plan.nonCompeteOverdue) {
            plan.nonCompeteOverdue = true;
            _tdBumpSat(e, -4, 3);
            _hrNotice(s, '保留包', e.name + ' 的竞业补偿到期没付出去，记逾期，现金宽裕了自动补付。');
            changed++;
          }
          break;
        }
      }
    }
    var allPaid = plan.tranches.every(function (tr) { return tr.paid; }) &&
      plan.nonCompetePaidMonths >= (plan.nonCompeteMonthlyYuan > 0 ? plan.months : 0);
    if (day >= plan.endDay && allPaid) {
      plan.status = '已兑现完成';
      plan.closedDay = day;
      plan.closeReason = '待满 ' + plan.months + ' 个月，保留包全部兑现';
      _tdBumpSat(e, 5, -3);
      _hrNotice(s, '保留包', e.name + ' 待满了 ' + plan.months + ' 个月，保留包全部兑现完成。');
      _tdCareerLog(e, '保留包全部兑现完成');
      changed++;
    }
  });
  /* 挖角逾期：有保留包的留下但不满；没保留包的人真走 */
  s.poach.forEach(function (ev) {
    if (ev.status !== '待应对' || day <= ev.deadlineDay) return;
    var e = _tdEmpById(ev.empId);
    if (!e || e.name !== ev.empName) { ev.status = '已失效'; ev.resolvedDay = day; changed++; return; }
    var plan = s.retention[String(e.id)];
    if (plan && plan.status === '生效中') {
      ev.status = '逾期留下';
      ev.resolution = '保留包在身没走，但心里有疙瘩';
      ev.resolvedDay = day;
      _tdBumpSat(e, -6, 5);
      s.stats.poachKept++;
      _hrNotice(s, '挖角', e.name + ' 没等到公司的说法，靠保留包留下了，满意度跌了。');
    } else {
      ev.status = '已被挖走';
      ev.resolution = '逾期没人应对';
      ev.resolvedDay = day;
      s.stats.poachLost++;
      _hrEmpLeaves(s, e, '被同行以月薪 ' + _tdMoney(ev.offerSalaryYuan) + ' 挖走了');
    }
    changed++;
  });
  changed += _hrMaybePoach(s, day);
  if (day > s.lastTickDay) s.lastTickDay = day;
  return { ok: true, noop: false, day: day, changed: changed };
}
function hrV249Overview() {
  var s = _hrState(false);
  if (s) hrV249Tick(); /* 读入口先懒结算，幂等 */
  s = _hrState(false);
  var roster = _hrActiveRoster();
  var P = HR_V249_PARAMS.calib;
  return {
    day: _hrDay(), cashYuan: _tdCash(), hasState: !!s,
    bands: _hrBandAnalysis(s),
    bandHistory: s ? s.bandHistory : [],
    adjustments: s ? s.adjustments : [],
    calibration: {
      last: s && s.calibrations.length ? s.calibrations[0] : null,
      history: s ? s.calibrations : [],
      nextEligibleDay: s ? s.lastCalibDay + P.cooldownDays : _hrDay(),
      canHold: !s || (_hrDay() - s.lastCalibDay >= P.cooldownDays),
      costEstimateYuan: P.baseCostYuan + roster.length * P.perHeadYuan,
      participants: roster.length,
    },
    keyTalent: hrV249KeyTalent(10),
    retention: s ? Object.keys(s.retention).map(function (k) { return s.retention[k]; })
      .sort(function (a, b) { return b.startDay - a.startDay; }) : [],
    poach: s ? s.poach : [],
    poachPending: s ? s.poach.filter(function (p) { return p.status === '待应对'; }) : [],
    notices: s ? s.notices : [],
    ledger: s ? s.ledger : [],
    stats: s ? s.stats : _hrBlank().stats,
    params: HR_V249_PARAMS,
  };
}

/* ---- 对外入口：GAME.mut.hrV249 / GAME.sel（守卫注册，不覆盖已有） ---- */
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.mut && !GAME.mut.hrV249) {
    GAME.mut.hrV249 = {
      adoptBands: hrV249AdoptBands,
      setBand: hrV249SetBand,
      applyBandAdjust: hrV249ApplyBandAdjust,
      holdCalibration: hrV249HoldCalibration,
      createRetention: hrV249CreateRetention,
      respondPoach: hrV249RespondPoach,
      tick: hrV249Tick,
    };
  }
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && !GAME.sel.hrV249Overview) {
    GAME.sel.hrV249Overview = hrV249Overview;
    GAME.sel.hrV249KeyTalent = hrV249KeyTalent;
  }
} catch (e) {}
