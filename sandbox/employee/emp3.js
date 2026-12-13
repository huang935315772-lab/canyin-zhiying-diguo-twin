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
 * - 班次（v2.22）：个体 shift ∈ 'early'（早班）/ 'late'（晚班），随个体进存档。
 *   店长计早班（开档到店）；其余岗位分配时先补全店人数少的一边，平局补同
 *   岗位人数少的一边，再平局取早班——全店早晚差 ≤1、同岗位差 ≤1（减员后
 *   可暂时偏一两人，下次补人自动往少的一边补）。老档个体缺 shift 时由
 *   emp3EnsureStore 按同一规则幂等补齐（厨师→收银→服务员、seq 升序），
 *   已有班次一律不动。emp3ShiftCounts(storeId) 只读汇总早/晚/总/目标/缺口，
 *   缺口 = 目标 staff − 实际个体数（真实差值，超编记 0）。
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
  for (var i = 0; i < l.length; i++) if (l[i].id === empId) return l[i];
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
  for (var i = 0; i < list.length; i++) if (c[list[i].role] != null) c[list[i].role]++;
  return c;
}
function emp3EnsureStore(store) {
  if (!store || store.id == null) return null;
  var e3 = emp3State();
  if (!e3) return null;
  var staffN = (typeof store.staff === 'number' && store.staff > 0) ? Math.floor(store.staff) : 10;
  var list = e3.staff[store.id];
  if (!Array.isArray(list)) list = e3.staff[store.id] = [];
  var target = _emp3TargetCounts(staffN);
  /* 班次：先给老档个体幂等补齐（已有不动），再据此给新个体选班。
   * 店里还没有店长时预留一个早班名额计数（店长在本轮补齐末尾生成，
   * 计早班），保证整店早晚差 ≤1；预留只影响选班，不进个体表。 */
  var shiftSt = _emp3ShiftState(list);
  _emp3BackfillShifts(list, shiftSt);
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
  /* 补齐：厨师优先补到 round(staff×0.3)，其次收银，最后服务员 */
  var order = ['chef', 'cashier', 'server', 'manager'];
  for (var k = 0; k < order.length; k++) {
    var role = order[k];
    while (counts[role] < target[role]) {
      perRole[role]++;
      var shift = role === 'manager' ? 'early' : _emp3PickShift(shiftSt, role);
      list.push(_emp3MakeEmp(store.id, role, perRole[role], seqNext++, shift));
      /* 店长的早班已在预留时计数，不重复计；其余岗位即时计入选班口径 */
      if (!(role === 'manager' && mgrReserve)) _emp3ShiftNote(shiftSt, role, shift);
      counts[role]++;
    }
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
  var v = EMP3_BASE_COOK_MIN * emp3SkillF(chef.skill) * emp3FatigueF(chef.fatigue) * kpf;
  return _emp3Clamp(_emp3Round1(v), EMP3_COOK_MIN_LO, EMP3_COOK_MIN_HI);
}
/* 同店有别的厨师可顶（activeOrders < 2 的非休息厨师 ≥1 人，调用方排除本人）。 */
function _emp3CoverExists(list, exceptId) {
  if (!list) return false;
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    if (c.role !== 'chef' || c.id === exceptId) continue;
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
      if (c.role !== 'chef') continue;
      if (c.state !== 'idle' && c.state !== 'cooking') continue;
      if (c.activeOrders >= EMP3_MAX_ORDERS_PER_CHEF) continue;
      var score = (left > 0) ? c.skill : (c.skill - 0.5 * c.fatigue);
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
    if (e.role !== role) continue;
    if (e.state !== 'idle' || e.activeOrders > 0) continue;
    var score = e.skill - 0.5 * e.fatigue;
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
        while (e3.revHist[st.id].length > EMP3_REVHIST_DAYS) e3.revHist[st.id].shift();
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
  count: emp3Count, avgFatigue: emp3AvgFatigue, cookAvgMinToday: emp3CookAvgMinToday,
  cookMinAvgToday: emp3CookMinAvgToday, queueWaitToday: emp3QueueWaitToday,
};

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
  _tdLog('竞聘', dept.name + ' · ' + pos + '（' + level + '，月薪 ' + _tdMoney(salary) + '）发布内部竞聘，报名到第 ' + vac.deadlineDay + ' 天；从外面招这样的人大约要花 ' + _tdMoney(vac.externalCostYuan));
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
 * 冲应付不重复扣现金；否则从公司现金真付。opts.key 防重复发放。 */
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
  var fromPayable = !!(cap && typeof cap.payablesC === 'number' && cap.payablesC >= grossTotal * 100);
  if (!fromPayable && _tdCash() < grossTotal)
    return { ok: false, reachable: true, reason: '公司现金只有 ' + _tdMoney(_tdCash()) + '，员工持股分红要付 ' + _tdMoney(grossTotal) + '，付不出。' };
  if (fromPayable) cap.payablesC -= grossTotal * 100;
  else if (!_tdSpend(grossTotal, '员工持股分红')) return { ok: false, reachable: true, reason: '分红的钱没付出去。' };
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
  _tdLedger(t, '持股分红', -grossTotal, '公司分红 ' + _tdMoney(poolYuan) + '，员工持股那份 ' + _tdMoney(grossTotal) + ' 分到 ' + paid.length + ' 人（代扣个税 ' + _tdMoney(taxTotal) + '）' + (fromPayable ? '，从公司应付里冲' : ''), opts.key || null);
  _tdLog('股权激励', '员工持股分红：' + paid.map(function (p) { return p.empName + ' 到账 ' + _tdMoney(p.netYuan); }).join('、') + '（已代扣个税）');
  _tdNotice(t, '股权激励', '持股分红已发到 ' + paid.length + ' 名员工手里，共 ' + _tdMoney(netTotal) + '（税后）。');
  return {
    ok: true, poolYuan: poolYuan, employeePct: Math.round(employeePct * 10000) / 10000,
    grossYuan: grossTotal, taxYuan: taxTotal, netYuan: netTotal,
    fromPayable: fromPayable, paid: paid, cashYuan: _tdCash(),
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
