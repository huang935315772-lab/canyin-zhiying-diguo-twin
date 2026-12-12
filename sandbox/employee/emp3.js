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
