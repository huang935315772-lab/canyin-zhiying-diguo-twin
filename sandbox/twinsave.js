/* ================= V24 存档接线 · G.twin（C 线） =================
 * 目标：twin 企业层（13 部门 / 188 员工 / 审批 / 项目 / 跨部门登记 /
 * 生态 / 扩张管线）的全部运行时状态，随游戏存档一起保存与恢复。
 * 写入：buildSavePayload() 本就返回 { meta, data: G }，G.twin 自动进存档；
 *   但 GAME.state 是活状态、G.twin 是快照，保存前必须先调 twinSaveSync(G)
 *   把活状态拍进 G.twin（见本文件末尾「读档 / 写档钩子规格」）。
 * 读取：读档恢复 G 后调 twinSaveRestore(G)，从 G.twin 重建 GAME 各域；
 *   G.twin 缺失 = 旧档，懒种子一份全新 twin 状态，旧档其它字段原样保留。
 * 约束：SAVE_SCHEMA_VERSION 保持 3 不动；不改游戏本体文件（本文件由 D 线
 *   拼进游戏文件）；纯 var / function，不用 window.* 全局、不用 import；
 *   测试沙箱是 node:vm（见 tests/unit/twinsave.test.js）。
 *
 * ---------- G.twin 精确结构（v: 1） ----------
 * GAME.state 共 11 个域，归属如下：time / money / stores 是游戏原生数据，
 * 直接以 G.day / G.cash / G.debt / G.stores 为准，不进 G.twin；
 * inventory（BIZ 菜单 / 库存 / 采购单 / 候选人）按迁移契约仍用原型种子，
 * 不进 G.twin（见末尾「已知缺口」）；其余 7 个域进 G.twin：
 *
 *   G.twin = {
 *     v: 1,                       // twin 存档格式版本（与 SAVE_SCHEMA_VERSION 无关）
 *     seededDay: <number>,        // 种子 / 恢复时对应的游戏天数（G.day）
 *     employees: {
 *       list: [ <员工对象> ×188 ], // GAME.state.employees.list（EMP）
 *       flows: [ { day, kind, text } ] // 人员变动记录（XFLOWS），只增不改
 *     },
 *     approvals: [ <审批单> ],     // GAME.state.approvals.list（APPR，38 件种子）
 *     held: { <deptId>: <amount> },// 预算占用（BUDGET_HELD），键为部门 id
 *     projects: [ <项目> ],        // GAME.state.projects.list（XPROJ2，6 个）
 *     cross: {
 *       proj: [ { name, type, dept, lead, pr, st, due, bud } ],      // XPROJ，6 条
 *       meet: [ { name, when, depts, host, st, res } ],              // XMEET，5 条
 *       reg:  [ { name, ver, dept, eff, sign } ],                     // XREG，6 条
 *       arch: [ [名称, 类型, 部门, 日期, 密级] ×8 ],                  // XARCH，8 条（数组套数组）
 *       task: [ { name, dept, owner, due, pr } ],                     // XTASK，7 条
 *       warn: [ { name, cat, lv, dept, when } ]                       // XWARN，5 条
 *     },
 *     eco: {                          // GAME.state.eco（LIFE）
 *       feed: [ { day, time, dept, actor, text, kind } ], // 企业动态，最多 40 条
 *       plans: [ <自主决策计划> ],     // LIFE.plans：{ id, owner, store, pct,
 *                                     //   steps[], ix, status, kind, created,
 *                                     //   diag?, delay?, title? }
 *       planSeq: <number>,            // 自主决策计划自增序号
 *       trend: <object|null>,         // 在跟的门店下滑趋势 { store, pct, days, handled }
 *                                     //   其中 store 是门店档案的副本（可再生）
 *       lastDay: <number|null>,       // lifeTick 上次执行的天数（去重）
 *       lastPayDay: <number>,         // 上次发薪天数（每月 1 日）
 *       resignMonth: <number>         // （保留字段，当前未使用）
 *     },
 *     plans: [ <扩张计划> ],          // GAME.state.plans（PLANS）
 *                                     //   { id, city, count, cost, status, cur,
 *                                     //     stages: [ { dept, name, sub, days, dyn?,
 *                                     //       collab, gate?, base, effDays, factor: { f, eff, ratio },
 *                                     //       status, remain, note } ×8 ],
 *                                     //     createdDay, spent, doneDay? }
 *                                     //   注意：stages 里 dyn 是函数，JSON 序列化时丢弃；
 *                                     //   推进不调 dyn（只读 effDays / remain），恢复后
 *                                     //   推进不受影响；但「缩减规模」会读 dyn
 *                                     //   （expand.js:171，无 dyn 时回退静态 days，
 *                                     //   两个 dyn 站的 days 都是 0，effDays 会被算
 *                                     //   成 0.5 天，不崩但算错），恢复时由
 *                                     //   _twRestorePlanDyn 按 dept+name 从
 *                                     //   EXP_STAGES 模板挂回（见 twinSaveRestore）。
 *     depts: [ { id, hc, cap, budget, used, lead } ×13 ],
 *                                     // 只存运行时增量：编制 hc、上限 cap、预算 budget、
 *                                     // 已用 used、负责人 lead。静态 DEPTS 配置（kpis /
 *                                     // mods / proj / appr 种子文案、eff 回退值）不存，
 *                                     // 恢复时原地写回对应部门对象。
 *     seq: { emp, appr, proj, plan }  // 四个自增序号（empSeq / apprSeq /
 *                                     //   projSeq / planSeq），恢复后接续编号防重
 *   }
 *
 * 员工对象全量字段（seedTalent + enrichEMP 生成，188 人）：
 *   { id, name, dept, pos, slot, level, ability, yrs, salary, workload,
 *     perf, skills[], risk, potential, joinDay, status, succ,
 *     persona: { tags[2], extra, con, agree, stable, open },
 *     edu: { lv, school, major },
 *     career: [ { co, role, yrs } ×2 ], goal, plan: { target, eta },
 *     mood, stress, energy, satisfaction, reputation,
 *     family, spend: { rent, living, transport, other }, deposit,
 *     memory: [ { day, text, kind } ]（最多 8 条）, state,
 *     trainDue, leaveDays, trainCourse?,
 *     rels: [ { id, type, score } ]（每人 3–6 条） }
 * 其中 persona / edu / career / goal / plan / family / spend 是种子期
 * 一次性生成的静态档案；mood / stress / energy / satisfaction /
 * reputation / deposit / memory / rels.score / ability 是运行时演化量，
 * 压缩时永不丢弃演化量（见 twinSaveCompact 的说明）。
 *
 * 审批单对象：{ id, no, type, dept, applicant, amount, title, detail,
 *   status, levels: [ { role, name, limit, status, opinion, time } ],
 *   execLabel, money, execDone, history: [ { time, who, action, opinion } ],
 *   empId?, raiseAmt?, expand?, orgChange?, projectId?, changeId?, expenseId? }
 *
 * 项目对象：{ id, name, type, dept, pm, members[], budget, start, due,
 *   status, tasks: [ { name, dept, owner, start, end, pr } ],
 *   expenses: [ { id, name, dept, amount, day, status } ],
 *   changes: [ { id, title, kind, amount, days, reason, status, apprId } ],
 *   summary, live? }（live 项目由 PLANS 派生，不单独存）
 *
 * 可再生字段（压缩时优先裁剪，恢复后可由种子 / 日常逻辑重建）：
 *   eco.feed（企业动态，最多 40 条）、员工 memory（每人最多 8 条）、
 *   employees.flows（人员变动记录）、eco.trend（下滑趋势对象）、
 *   eco.plans 里 status 为 已完成 / 已升级 的历史计划、
 *   approvals[].history（审批记录，逐单保留最新 8 条）。
 * 其余字段（员工档案、审批单、项目、扩张管线、跨部门登记、部门增量、
 * 预算占用、序号）均为业务状态，不裁剪。
 *
 * ---------- 读档 / 写档钩子规格（给 D 线，行号锚点实测自
 * ~/workspace/game-repo/index.html，V23，HEAD df896aa） ----------
 * 写档（保存前同步快照，两个写路径都要加，各 1 行）：
 *   ① saveGame()（约 20422 行）：在 `G.saveVersion = SAVE_SCHEMA_VERSION;`
 *      之前加 `if (typeof twinSaveSync === 'function') twinSaveSync(G);`
 *      （saveGame 直接 JSON.stringify(G) 打包，不走 buildSavePayload，
 *      不加这一行 twin 改动就进不了主档）。
 *   ② buildSavePayload()（20511 行）：同样在函数开头
 *      `G.saveVersion = SAVE_SCHEMA_VERSION;` 之前加同一行
 *      （writeSaveSlot 经 buildSavePayload 取数，手动槽靠这一行同步；
 *      writeSaveSlot 内部还会 JSON 深拷贝一次 payload，无需再改）。
 *   ③ compactSaveState(state, aggressive)（20199 行）是游戏已有的配额
 *      压缩路径：saveGame 配额失败时先调它（非 aggressive 再 aggressive），
 *      writeSaveSlot 配额失败时调它（aggressive）。twin 的压缩不改这个
 *      函数——配额失败时由它之外的 twinSaveCompact 兜底：D 线在
 *      saveGame 的第二次 catch（约 20443 行，compactSaveState(G, true)
 *      之后）与 writeSaveSlot 的 catch（约 20543 行，
 *      compactSaveState(payload.data, true) 之后）各加一行
 *      `if (typeof twinSaveCompact === 'function') twinSaveCompact(G, true);`
 *      然后再重新打包。顺序必须是：先游戏压缩，再 twin 压缩，最后重试写盘。
 * 读档（恢复 + 品牌迁移，顺序不可换）：
 *   ① 主档 loadGame()（20465 行，migrate 在 20475 行）：`G = migrateSaveData(lsRes.data);`
 *      之后、ensureAllAfterLoad() 之前加两行：
 *        `if (typeof twinMigrateBrand === 'function') twinMigrateBrand(G);`
 *        `if (typeof twinSaveRestore === 'function') twinSaveRestore(G);`
 *      （migrateSaveData 会补全缺失字段；品牌迁移只改旧档的星火系名字，
 *      必须在 restore 之前做，否则种子里写死的行无疆文案不受影响但
 *      旧门店名会带着星火进 twin 的门店引用；restore 内部会把
 *      GAME.state.time.day 同步为 G.day。）
 *   ② 手动槽 _safeRestoreFromData（65581 行，`G = cloned;` 在 65588 行）：
 *      `G = cloned;` 之后、ensureAllAfterLoad() 之前加同样的两行。
 *   ③ 标题页 btnTitleContinue（migrate 在 29860 行）：`G = migrateSaveData(...);`
 *      之后、ensureAllAfterLoad() 之前加同样的两行。
 *   ④ IndexedDB 镜像恢复分支（loadGame 内，migrate 在 20503 行）：同上两行。
 *   ⑤ 镜像只读提示分支（约 20479 行 _idbReadMirror 回调）只读不恢复，
 *      不加钩子。
 * 新档创建（种子）：
 *   ① 开局确认 btnLaunchStartup（处理函数 29994 行，G.brandName 赋值在
 *      30005 行）：`G.brandName = ...` 等赋值完成、saveGame() 之前加一行
 *      `if (typeof twinSaveSeed === 'function') twinSaveSeed(G);`
 *      （此时 G.day = 1，种子按第 1 天生成；saveGame 里的 twinSaveSync
 *      会再拍一次快照，不冲突。）
 *   ② defaultState()（19902 行）的 brandName 改为 '行无疆' 是 A 线的
 *      改动（迁移契约 §1.5），不是本文件的职责；twinSaveSeed 不改品牌。
 *   ③ 标题页 btnRestartNow（62198 行）与重置确认（65440 行）走
 *      `G = defaultState(); saveGame();`：不调 seed——重置后未开局，
 *      twin 在下一次开局确认时才种子；若用户重置后直接读旧档，
 *      读档钩子会处理。不要在重置处 seed，避免无档状态下 twin 空转。
 * 时钟 / SIM 接线不在本文件：A 线的桥接层负责（迁移契约 §1.4）。
 *
 * ---------- 已知缺口（V24 不填，记下来） ----------
 *   · inventory（BIZ.inv / pos / cand：菜单 TOP、库存、采购单、候选人）
 *     不进 G.twin：读档后回到原型种子；审批执行产生的采购单 / 候选人
 *     在刷新后丢失。这是契约 §4 字段清单的既定范围，不是遗漏。
 *   · 员工流失去重旗标 talent.js 的 _attrDoneDay 是模块级 let，未进
 *     G.twin：读档当天若恰逢 30 天结算日，流失结算可能在同一天多跑
 *     一次（lifeAttrition 本身有离职意愿 ≥75% 的门槛，影响极小）。
 *   · LIFE.trend.store 是门店档案副本：恢复后与 GAME.state.stores.list
 *     里的门店对象不是同一引用；senseStoreDecline / advancePlans 只
 *     读它的 name / id，功能不受影响。
 *   · PLANS 阶段的 dyn 函数在 JSON 序列化时丢弃（见上），恢复时由
 *     _twRestorePlanDyn 按 dept+name 从 EXP_STAGES 模板挂回；若模板
 *     不可用则回退静态 days（不崩）。推进本身不调 dyn，不恢复也不崩，
 *     但「缩减规模」会调 dyn，未恢复时 effDays 会被算错（0.5 天）。
 */
var TWIN_SAVE_VERSION = 1;
var TWIN_BRAND = '行无疆';
var TWIN_COMPANY = '行无疆餐饮管理有限公司';
/* 改名规则（A 线 2026-12-03 定，替代旧的（城市，业态）映射）：
 * 只按（城市，序号）改名，不看业态——游戏门店对象没有 kind 字段，业态是
 * 全档唯一的 G.modelId，（城市，业态）会坍缩成城市：同城第二家店永远对不上，
 * 且 hotpot/burger/malatang 在原型 8 名里没有对应业态。
 * 名字符合游戏自生成格式“城市 N号店（商圈）”的，目标名一律为
 * 行无疆·{城市}{N}店（原型 8 名就是这条规则的前 8 个实例，不再单列映射表）；
 * 目标名只用一次（先到先得）；不符合格式的（用户自填名等）保留原名；
 * 品牌不是行无疆的存档（用户自填品牌）一律不改门店名与子公司名。
 * TWIN_MODEL_KIND 不再参与改名，只作 twin 档案 kind 字段的映射参考，
 * 与 bridge.js 的 BRIDGE_MODEL_KIND 同值：hotpot→火锅、burger→快餐、
 * malatang→粉面（业态只进档案，不决定店名）。 */
var TWIN_STORE_NAME_RE = /^\s*([^0-9\s]+)\s*(\d+)号店/;
var TWIN_MODEL_KIND = {
  noodle: '粉面', fastfood: '快餐', milktea: '茶饮',
  coffee: '茶饮', bakery: '烘焙', bbq: '烧烤',
  hotpot: '火锅', burger: '快餐', malatang: '粉面'
};

function _twClone(v) {
  if (v === undefined || v === null) return v;
  try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; }
}
function _twIsArr(v) { return Array.isArray(v); }
function _twIsObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

/* 各域种子函数按依赖顺序跑一遍（全部幂等：已有数据时直接返回）。
 * 顺序：cross → talent → enrich → appr → proj（proj 依赖 cross 的 XPROJ；
 * appr 依赖 DEPTS 的 appr 种子数组，跑完即清空；enrich 依赖 EMP）。 */
function _twSeedAll() {
  if (typeof seedCross === 'function') { try { seedCross(); } catch (e) {} }
  if (typeof seedTalent === 'function') { try { seedTalent(); } catch (e) {} }
  if (typeof enrichEMP === 'function') { try { enrichEMP(); } catch (e) {} }
  if (typeof seedAppr === 'function') { try { seedAppr(); } catch (e) {} }
  if (typeof seedProj === 'function') { try { seedProj(); } catch (e) {} }
}

/* 把 GAME 活状态拍成 G.twin 快照（深拷贝，与活状态脱钩）。
 * 每次保存前由写档钩子调用；种子时也调它。 */
function twinSaveSync(G) {
  if (!G || typeof G !== 'object') return null;
  _twSeedAll();
  var tw = { v: TWIN_SAVE_VERSION, seededDay: (G.twin && G.twin.seededDay) || G.day || 1 };
  var emps = (typeof EMP !== 'undefined' && EMP) ? EMP : null;
  tw.employees = {
    list: _twClone(emps),
    flows: _twClone((typeof XFLOWS !== 'undefined' && XFLOWS) ? XFLOWS : [])
  };
  tw.approvals = _twClone((typeof APPR !== 'undefined' && APPR) ? APPR : []);
  tw.held = _twClone((typeof BUDGET_HELD !== 'undefined' && BUDGET_HELD) ? BUDGET_HELD : {});
  tw.projects = _twClone((typeof XPROJ2 !== 'undefined' && XPROJ2) ? XPROJ2 : []);
  tw.cross = {
    proj: _twClone((typeof XPROJ !== 'undefined' && XPROJ) ? XPROJ : []),
    meet: _twClone((typeof XMEET !== 'undefined' && XMEET) ? XMEET : []),
    reg: _twClone((typeof XREG !== 'undefined' && XREG) ? XREG : []),
    arch: _twClone((typeof XARCH !== 'undefined' && XARCH) ? XARCH : []),
    task: _twClone((typeof XTASK !== 'undefined' && XTASK) ? XTASK : []),
    warn: _twClone((typeof XWARN !== 'undefined' && XWARN) ? XWARN : [])
  };
  tw.eco = _twClone((typeof LIFE !== 'undefined' && LIFE) ? LIFE : { feed: [], plans: [], planSeq: 0, trend: null, lastDay: null, lastPayDay: -1, resignMonth: -1 });
  var plans = null;
  if (typeof PLANS !== 'undefined' && PLANS) plans = PLANS;
  else if (typeof GAME !== 'undefined' && GAME.state && GAME.state.plans) plans = GAME.state.plans;
  tw.plans = _twClone(plans || []);
  tw.depts = [];
  if (typeof DEPTS !== 'undefined' && _twIsArr(DEPTS)) {
    DEPTS.forEach(function (d) {
      tw.depts.push({ id: d.id, hc: d.hc, cap: d.cap || d.hc, budget: d.budget, used: d.used, lead: d.lead });
    });
  }
  tw.seq = {
    emp: (typeof empSeq !== 'undefined') ? empSeq : 0,
    appr: (typeof apprSeq !== 'undefined') ? apprSeq : 0,
    proj: (typeof projSeq !== 'undefined') ? projSeq : 0,
    plan: (typeof planSeq !== 'undefined') ? planSeq : 0
  };
  G.twin = tw;
  return tw;
}

/* 新档 / 旧档首次加载时懒种子一份全新的 twin 状态。
 * 确定性：种子函数本身用固定种子 RNG（talent _rng(1000+di*77)、
 * life _lr(4242)、cross/proj/appr 按 gDay 的相对日期），不调 Math.random；
 * 同一天数种子两次得到的 G.twin 字节级一致（见 twinsave.test.js）。 */
function twinSaveSeed(G) {
  if (!G || typeof G !== 'object') return null;
  if (typeof GAME !== 'undefined' && GAME.state && GAME.state.time && Number.isFinite(G.day)) {
    GAME.state.time.day = G.day;
  }
  var tw = twinSaveSync(G);
  if (tw) { tw.seededDay = G.day || 1; }
  return tw;
}

/* G.twin 结构校验：任一业务域缺失 / 类型不对即视为不可恢复，走种子。 */
function _twTwinValid(tw) {
  if (!tw || typeof tw !== 'object') return false;
  if (!_twIsObj(tw.employees) || !_twIsArr(tw.employees.list) || !tw.employees.list.length) return false;
  if (!_twIsArr(tw.approvals)) return false;
  if (!_twIsObj(tw.held)) return false;
  if (!_twIsArr(tw.projects)) return false;
  if (!_twIsObj(tw.cross)) return false;
  var c = tw.cross;
  if (!_twIsArr(c.proj) || !_twIsArr(c.meet) || !_twIsArr(c.reg) || !_twIsArr(c.arch) || !_twIsArr(c.task) || !_twIsArr(c.warn)) return false;
  if (!_twIsObj(tw.eco)) return false;
  if (!_twIsArr(tw.plans)) return false;
  if (!_twIsArr(tw.depts)) return false;
  return true;
}

/* 读档后把 PLANS 阶段的 dyn 函数挂回去（见文件头 plans 注释）：
 * JSON 序列化丢函数；推进不调 dyn，但「缩减规模」会调（expand.js:171，
 * 无 dyn 时回退静态 days，两个 dyn 站的 days 都是 0，effDays 会被算成
 * 0.5 天，不崩但算错）。按 dept+name 从 EXP_STAGES 模板找回 dyn；
 * 模板不可用时返回 0，缩减仍走静态回退。bridge.js 的
 * Bridge.restorePlanDyn 是同一逻辑的另一份实现（经 bridge 恢复 plans
 * 时的兜底）。 */
function _twRestorePlanDyn(plans) {
  var restored = 0;
  try {
    if (typeof EXP_STAGES === 'undefined' || !_twIsArr(EXP_STAGES)) return 0;
    (plans || []).forEach(function (p) {
      if (!p || !_twIsArr(p.stages)) return;
      p.stages.forEach(function (s) {
        if (!s || typeof s.dyn === 'function') return;
        for (var i = 0; i < EXP_STAGES.length; i++) {
          if (EXP_STAGES[i].dept === s.dept && EXP_STAGES[i].name === s.name && typeof EXP_STAGES[i].dyn === 'function') {
            s.dyn = EXP_STAGES[i].dyn; restored++; break;
          }
        }
      });
    });
  } catch (e) {}
  return restored;
}

/* 读档后从 G.twin 重建 GAME 各域。
 * G.twin 缺失或损坏 = 旧档：调 seed，不得丢弃旧档其它字段（本函数只写
 * GAME 各域与 G.twin，绝不碰 G.day / G.cash / G.stores 等其它字段）。
 * 返回 { ok, seeded, reason? }；seeded=true 表示走的是种子分支。 */
function twinSaveRestore(G) {
  if (!G || typeof G !== 'object') return { ok: false, seeded: false, reason: 'no G' };
  if (!_twTwinValid(G.twin)) {
    twinSaveSeed(G);
    return { ok: true, seeded: true, reason: G.twin ? 'twin invalid' : 'twin missing' };
  }
  var tw = G.twin;
  /* 时间：twin 不存时间，但恢复后 GAME 时钟天数必须与 G.day 一致
   *（当天分钟数由 A 线桥接层定，这里不动 min）。 */
  if (typeof GAME !== 'undefined' && GAME.state && GAME.state.time && Number.isFinite(G.day)) {
    GAME.state.time.day = G.day;
  }
  /* 员工 / 审批 / 项目 / 跨部门登记 / 生态：走 store.js 的代理写回，
   * 代理会递增 GAME 版本并发事件，订阅的 UI 能收到。 */
  if (typeof EMP !== 'undefined') { try { EMP = _twClone(tw.employees.list); } catch (e) {} }
  if (typeof XFLOWS !== 'undefined') { try { XFLOWS = _twClone(tw.employees.flows || []); } catch (e) {} }
  if (typeof APPR !== 'undefined') { try { APPR = _twClone(tw.approvals); } catch (e) {} }
  if (typeof BUDGET_HELD !== 'undefined') { try { BUDGET_HELD = _twClone(tw.held); } catch (e) {} }
  if (typeof XPROJ2 !== 'undefined') { try { XPROJ2 = _twClone(tw.projects); } catch (e) {} }
  if (typeof XPROJ !== 'undefined') { try { XPROJ = _twClone(tw.cross.proj); } catch (e) {} }
  if (typeof XMEET !== 'undefined') { try { XMEET = _twClone(tw.cross.meet); } catch (e) {} }
  if (typeof XREG !== 'undefined') { try { XREG = _twClone(tw.cross.reg); } catch (e) {} }
  if (typeof XARCH !== 'undefined') { try { XARCH = _twClone(tw.cross.arch); } catch (e) {} }
  if (typeof XTASK !== 'undefined') { try { XTASK = _twClone(tw.cross.task); } catch (e) {} }
  if (typeof XWARN !== 'undefined') { try { XWARN = _twClone(tw.cross.warn); } catch (e) {} }
  if (typeof LIFE !== 'undefined') { try { LIFE = _twClone(tw.eco); } catch (e) {} }
  /* 扩张管线：PLANS 是 const 数组，不能整体重赋值，原地替换内容。
   * 随后把 JSON 丢弃的 dyn 函数挂回（见 _twRestorePlanDyn）。 */
  var pls = _twClone(tw.plans);
  if (typeof PLANS !== 'undefined' && _twIsArr(PLANS)) {
    PLANS.length = 0;
    pls.forEach(function (p) { PLANS.push(p); });
    _twRestorePlanDyn(PLANS);
  } else if (typeof GAME !== 'undefined' && GAME.state) {
    try { GAME.state.plans = pls; } catch (e) {}
    _twRestorePlanDyn(pls);
  }
  /* 部门增量：DEPTS 是 const 数组，原地写回对应部门并清缓存旗标 _x。 */
  if (typeof DEPTS !== 'undefined' && _twIsArr(DEPTS)) {
    tw.depts.forEach(function (sd) {
      var d = null;
      for (var i = 0; i < DEPTS.length; i++) { if (DEPTS[i].id === sd.id) { d = DEPTS[i]; break; } }
      if (!d) return;
      if (Number.isFinite(sd.hc)) d.hc = sd.hc;
      if (Number.isFinite(sd.cap)) d.cap = sd.cap;
      if (Number.isFinite(sd.budget)) d.budget = sd.budget;
      if (Number.isFinite(sd.used)) d.used = sd.used;
      if (typeof sd.lead === 'string') d.lead = sd.lead;
      d._x = null;
    });
  }
  /* 自增序号接续，防止新员工 / 新审批 / 新项目 / 新计划与旧编号撞号。 */
  if (tw.seq && typeof tw.seq === 'object') {
    try { if (Number.isFinite(tw.seq.emp)) empSeq = tw.seq.emp; } catch (e) {}
    try { if (Number.isFinite(tw.seq.appr)) apprSeq = tw.seq.appr; } catch (e) {}
    try { if (Number.isFinite(tw.seq.proj)) projSeq = tw.seq.proj; } catch (e) {}
    try { if (Number.isFinite(tw.seq.plan)) planSeq = tw.seq.plan; } catch (e) {}
  }
  return { ok: true, seeded: false };
}

/* G.twin 的 JSON 字节数（供配额判断与测试断言；无 twin 返回 -1）。 */
function twinSaveBytes(G) {
  if (!G || !G.twin) return -1;
  try { return JSON.stringify(G.twin).length; } catch (e) { return -1; }
}

/* 配额压缩：只裁剪可再生字段，业务状态一个不丢。
 * 第 1 级（aggressive=false）：feed 留最新 10 条、员工 memory 留最新 3 条、
 * 人员变动记录留最新 20 条、eco.trend 置空（下次感知重算）、eco.plans 里
 * 已完成 / 已升级的历史计划删除、每单审批记录留最新 8 条。
 * 第 2 级（aggressive=true）：在第 1 级基础上 feed 留 5 条、员工 memory
 * 清空（memAdd 会重新积累）、rels 里只保留有业务含义的上下级 / 师徒 /
 * 好友 / 竞争 / 矛盾、去掉纯展示的「同事」关系、变动记录留 10 条、
 * 审批记录留 5 条。
 * 刻意不碰的：员工演化量（mood / stress / energy / satisfaction /
 * reputation / deposit / ability / rels.score）与种子期静态档案
 * （persona / edu / career / goal / plan / family / spend）——
 * enrichEMP 是按人全量重建的（有 persona 就整人跳过），只删静态档案
 * 会在下次 lifeDayTick 触发整人重建，连演化量一起重置回随机初值，
 * 损失比压缩本身更大；要动这一块必须先改 life.js，不在本函数里偷做。
 * 返回 { ok, applied: [裁剪项…], before, after }；裁剪项要写进发版笔记。 */
function twinSaveCompact(G, aggressive) {
  if (!G || !G.twin || typeof G.twin !== 'object') return { ok: false, applied: [], before: -1, after: -1, reason: 'no twin' };
  var tw = G.twin;
  var before = twinSaveBytes(G);
  var applied = [];
  var i, e;
  if (tw.eco && _twIsArr(tw.eco.feed) && tw.eco.feed.length > 10) {
    tw.eco.feed.length = 10;
    applied.push('eco.feed 截断至最新 10 条');
  }
  if (tw.employees && _twIsArr(tw.employees.list)) {
    for (i = 0; i < tw.employees.list.length; i++) {
      e = tw.employees.list[i];
      if (e && _twIsArr(e.memory) && e.memory.length > 3) e.memory.length = 3;
    }
    applied.push('员工 memory 截断至每人最新 3 条');
  }
  if (tw.employees && _twIsArr(tw.employees.flows) && tw.employees.flows.length > 20) {
    tw.employees.flows.length = 20;
    applied.push('人员变动记录截断至最新 20 条');
  }
  if (tw.eco && tw.eco.trend) {
    tw.eco.trend = null;
    applied.push('eco.trend 置空（下次感知重算）');
  }
  if (tw.eco && _twIsArr(tw.eco.plans)) {
    var keep = tw.eco.plans.filter(function (p) { return p.status === '进行中'; });
    if (keep.length !== tw.eco.plans.length) {
      tw.eco.plans = keep;
      applied.push('eco.plans 删除已完成 / 已升级的历史计划');
    }
  }
  if (_twIsArr(tw.approvals)) {
    tw.approvals.forEach(function (a) {
      if (a && _twIsArr(a.history) && a.history.length > 8) a.history.length = 8;
    });
    applied.push('审批记录截断至每单最新 8 条');
  }
  if (aggressive) {
    if (tw.eco && _twIsArr(tw.eco.feed) && tw.eco.feed.length > 5) {
      tw.eco.feed.length = 5;
      applied.push('eco.feed 再截断至最新 5 条');
    }
    if (tw.employees && _twIsArr(tw.employees.list)) {
      for (i = 0; i < tw.employees.list.length; i++) {
        e = tw.employees.list[i];
        if (e && _twIsArr(e.memory)) e.memory.length = 0;
        if (e && _twIsArr(e.rels)) {
          e.rels = e.rels.filter(function (r) { return r.type !== '同事'; });
        }
      }
      applied.push('员工 memory 清空（重新积累）');
      applied.push('员工 rels 去掉纯展示的「同事」关系');
    }
    if (tw.employees && _twIsArr(tw.employees.flows) && tw.employees.flows.length > 10) {
      tw.employees.flows.length = 10;
      applied.push('人员变动记录再截断至最新 10 条');
    }
    if (_twIsArr(tw.approvals)) {
      tw.approvals.forEach(function (a) {
        if (a && _twIsArr(a.history) && a.history.length > 5) a.history.length = 5;
      });
      applied.push('审批记录再截断至每单最新 5 条');
    }
  }
  var after = twinSaveBytes(G);
  return { ok: true, applied: applied, before: before, after: after };
}

/* 品牌改名迁移（读档时调用，SAVE_SCHEMA_VERSION 不动）。
 * 规则（迁移契约 §1.5；A 线 2026-12-03 定，只按城市+序号，不看业态）：
 *   · G.brandName 含「星火」→ '行无疆'；用户自填的其它品牌名原样保留。
 *   · G.companyName 含「星火」→ '行无疆餐饮管理有限公司'；公司已成立
 *     且 companyName 为空时也补该值；用户自填的其它公司名原样保留。
 *   · 门店名：只在有效品牌为行无疆时改（用户自填品牌的存档不动，否则
 *     会给老王餐饮的店挂上行无疆前缀）。名字符合游戏自生成格式
 *     “城市 N号店（商圈）”的，目标名一律为 行无疆·{城市}{N}店；
 *     目标名只用一次（先到先得，已有行无疆·同名店的算占用）；
 *     不符合格式的（用户自填名等）保留原名；已是「行无疆·」开头的不动。
 *     业态不参与改名（游戏门店无 kind 字段，G.modelId 全档唯一；
 *     hotpot/burger/malatang 无需特殊处理，见 TWIN_MODEL_KIND 注释）。
 *   · 子公司：保留替换（A 线 2026-12-03 定），只在有效品牌为行无疆时做：
 *     G.subsidiaries 里名字含「星火」的，把「星火」换成「行无疆」
 *     （含 name 与 bizEntity 两个字段）。理由：bizEntity 本就是创建时
 *     由 G.brandName 派生的（游戏本体 20715/20733/20749/20768 行），
 *     改名后新子公司自然生成行无疆…，旧的不改会留星火残留；name 与
 *     bizEntity 只是展示字段，子公司逻辑只按 id / bizType / regionId
 *     走，改名无玩法影响；纯字符串替换、可逆，改动数记入 rep.subs。
 *     注意：游戏本体里央厨/冷链两家子公司的 name 是写死的“星火…”
 *     （20732/20748 行），V24 新建仍会生成星火名，需 D 线把创建处改成
 *     跟品牌走，本函数只修旧档。
 * 返回 { brandChanged, companyChanged, renamed: [{ storeId, from, to }],
 *   kept, subs }，供 D 线记日志 / 写进发版笔记。
 * opts 保留入参兼容（旧版的 cityNameOf 已不再需要：城市与序号现在
 * 直接从门店名解析，不再查 CITIES 表）。 */
function twinMigrateBrand(G, opts) {
  var rep = { brandChanged: false, companyChanged: false, renamed: [], kept: 0, subs: 0 };
  if (!G || typeof G !== 'object') return rep;
  opts = opts || {};
  if (typeof G.brandName === 'string' && G.brandName.indexOf('星火') !== -1) {
    G.brandName = TWIN_BRAND;
    rep.brandChanged = true;
  }
  if (typeof G.companyName === 'string' && G.companyName.indexOf('星火') !== -1) {
    G.companyName = TWIN_COMPANY;
    rep.companyChanged = true;
  } else if (G.companyFounded && !G.companyName) {
    G.companyName = TWIN_COMPANY;
    rep.companyChanged = true;
  }
  var rebrand = (G.brandName === TWIN_BRAND);
  var used = {};
  if (_twIsArr(G.stores)) {
    G.stores.forEach(function (st) {
      if (st && typeof st.name === 'string' && st.name.indexOf('行无疆·') === 0) used[st.name] = true;
    });
    G.stores.forEach(function (st) {
      if (!st || typeof st.name !== 'string') return;
      if (st.name.indexOf('行无疆·') === 0) return;
      if (!rebrand) { rep.kept++; return; }
      var m = st.name.match(TWIN_STORE_NAME_RE);
      if (!m) { rep.kept++; return; }
      var target = TWIN_BRAND + '·' + m[1] + m[2] + '店';
      if (used[target]) { rep.kept++; return; }
      used[target] = true;
      rep.renamed.push({ storeId: st.id, from: st.name, to: target });
      st.name = target;
    });
  }
  if (rebrand && _twIsArr(G.subsidiaries)) {
    G.subsidiaries.forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      var changed = false;
      if (typeof s.name === 'string' && s.name.indexOf('星火') !== -1) { s.name = s.name.split('星火').join('行无疆'); changed = true; }
      if (typeof s.bizEntity === 'string' && s.bizEntity.indexOf('星火') !== -1) { s.bizEntity = s.bizEntity.split('星火').join('行无疆'); changed = true; }
      if (changed) rep.subs++;
    });
  }
  return rep;
}
