/* ================= SIM V2 阶段 0 · 资金总账 / 事件日志 / 回放骨架 =================
 * 设计依据：SIMV2-DESIGN.md §2.1-2.4、§4.2、§8 阶段 0；接口契约见
 * team-prep/PROGRESS-v14.md「阶段 0 接口契约」（S0 实现，S1/S4/测试组按此对接）。
 *
 * 本文件提供三个全局量（拼接顺序：store.js 之后、sim.js 之前）：
 *   LEDGER —— 资金总账写入器。任何现金变化都应是一条 journal 记录：
 *             {seq, day, min, acct, amountC, balanceAfterC, bizRef:{type,id}, memo}
 *             金额一律整数分（amountC），GAME.state.money.cash 仍以「元」存储
 *             （与全游戏既有口径一致），post 内部按分换算，恒等式按分校验：
 *             任意时刻 round(cash×100) == openingC + Σjournal.amountC（逐分）。
 *   EVLOG  —— 事件日志。Tier A（关键事件）进 GAME.state.evlog，随主存档保存，
 *             保留 30 天滚动；Tier B（逐客/批次全事件）只进运行时环形缓冲
 *             SIM2.tierB，不进 GAME.state、不上云（见文末 sidecar 规格）。
 *   SIM2   —— V2 引擎骨架：seq 分配（journal 与 evlog 共用同一序号空间，
 *             全局有序可串因果链）、每 7 日轻快照（环 5 份）、
 *             SIM2.balanceAt(day) 由 journal 复算任意日日终现金（回放骨架）。
 *
 * 懒初始化（与七系统懒种子同一手法，存档 format=1 不变）：新域在 store.js 的
 * state 字面量里带空种子（money.journal=[] / journalDaily={} / openingC=种子现金×100、
 * evlog=[]、sim2={…}）；老存档读入后字段可能缺失或与现金脱钩，第一次 LEDGER /
 * EVLOG / SIM2 调用时 sim2Ensure() 统一接管：journal 为空 → openingC = 接管时
 * 现金×100 并生成一条 acct:'opening'、amountC=0、balanceAfterC=openingC 的
 * 期初记录（amountC 取 0 是为了让恒等式 openingC + Σjournal 不双算期初）；
 * journal 非空但 openingC 缺失 → openingC = 首条 balanceAfterC − amountC 反推。
 * journal 滚动上限 4000 条，淘汰条目的 amountC 累计进 money.journalDroppedC、
 * 其最大 day 记 money.journalDroppedDay，保证 balanceAt 在窗口外仍可复算。
 *
 * 【给集成组的 save 侧规格（本期不改 save.js，集成阶段处理）】
 * 1) 主存档：GAME.state 全量克隆已自动带 journal/journalDaily/openingC/evlog/
 *    sim2（twinSaveBuildPayload 无白名单），写盘侧无需改动。
 * 2) 恢复侧：twinSaveRestorePayload 目前只整体覆盖 money（_saveApplyScalar，
 *    journal 等随之回来 ✓），但顶层 evlog / sim2 未恢复——请在 ②i 之后补两段
 *    （与 ②b 同形）：g.evlog 存在时 GAME.state.evlog = _saveClone(g.evlog)；
 *    g.sim2 存在时 GAME.state.sim2 = _saveClone(g.sim2)。缺失时保持懒种子，
 *    sim2Ensure() 会在首次调用时按 journal 反推 openingC 并置 ledgerSeeded。
 * 3) SIM 快照：_saveSimSnapshot 的 queue 条目请补 seq / causeSeq 两字段，
 *    _saveRestoreSim 重建事件对象时一并带回（否则读档后待发事件丢序号）。
 * 4) Tier B sidecar 落盘规格（键 twin_evlog_v1，与主存档分开、永不挤占主档、
 *    云存档只同步主档、Tier B 不上云）：
 *    - 写入时机：每次自动/手动保存主档成功后，由 save 层读 SIM2.tierB 序列化
 *      写入 localStorage['twin_evlog_v1']，形如
 *      {format:1, savedDay, savedAt, entries:[元组数组]}；元组字段顺序固定为
 *      [seq, day, min, kind, actor, storeId, causeSeq]（payload 不落盘，回放
 *      细粒度只到事件流层面；需要 payload 的回放走 Tier A）。
 *    - 配额处置：写入失败（QuotaExceededError）时先丢弃最旧一半 entries 重试
 *      一次，再失败则 removeItem(twin_evlog_v1) 并放弃本次落盘，绝不回头
 *      压缩主存档、绝不报错打断保存流程。
 *    - 恢复：读档后 save 层把 entries 按元组顺序还原为对象灌回 SIM2.tierB
 *      （经 EVLOG.restoreTierB(entries)），只保留 day >= 当前日-6 的部分。
 *    - 本期（阶段 0）Tier B 只做运行时缓冲，sidecar 落盘按此规格在集成阶段接。
 *
 * 本文件不含界面文案；架构术语只出现在注释里，不进界面。
 */
const LEDGER_ACCTS = ['opening', 'rev_store', 'rev_dlv', 'food', 'labor', 'rent', 'util', 'tax', 'loan_in', 'loan_out', 'interest', 'capex', 'refund', 'misc'];
const LEDGER_JOURNAL_MAX = 4000;
const LEDGER_JOURNAL_DAILY_KEEP = 400; /* v2.85 B5 日汇总保留窗，与 save.js 同口径 */
const EVLOG_TIERA_DAYS = 30;
const EVLOG_TIERB_DAYS = 7;
const EVLOG_TIERB_MAX = 120000;

function _sim2State() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state) return GAME.state; } catch (e) {}
  return null;
}

/* 懒初始化 / 接管：幂等，任何 LEDGER/EVLOG/SIM2 入口先调它。
 * 返回 GAME.state（无 GAME 时返回 null，调用方静默降级）。 */
function sim2Ensure() {
  var st = _sim2State();
  if (!st) return null;
  /* 性能（v2.7 O2）：快路径——完整初始化后在 st.sim2 上置 _ensured 标志，
   * 入口先查标志命中直接返回，跳过十余项字段补齐检查。等价性：标志只在本次
   * 完整初始化末尾置位；sim2 对象被整体替换（save.js 恢复、SIM._sim2 懒建）
   * 时新对象无标志，走完整初始化；save.js 恢复入口另行清标志（旧档 money
   * 被原地覆盖时不跳过修复）。 */
  var _s2fast = st.sim2;
  if (_s2fast && _s2fast._ensured === true) return st;
  var m = st.money;
  if (!m || typeof m !== 'object') return null;
  if (!Array.isArray(m.journal)) m.journal = [];
  if (!m.journalDaily || typeof m.journalDaily !== 'object' || Array.isArray(m.journalDaily)) m.journalDaily = {};
  if (typeof m.journalDroppedC !== 'number' || !isFinite(m.journalDroppedC)) m.journalDroppedC = 0;
  if (!Array.isArray(st.evlog)) st.evlog = [];
  var s2 = st.sim2;
  if (!s2 || typeof s2 !== 'object' || Array.isArray(s2)) s2 = st.sim2 = {};
  if (typeof s2.seqNext !== 'number' || !isFinite(s2.seqNext) || s2.seqNext < 1) s2.seqNext = 1;
  /* 阶段 5 整切标记：v2.1 首次启动时由 save.js 写 { v: '2.1', day }；
   * 老档无此字段时补 null，不丢档。 */
  if (s2.cutover === undefined) s2.cutover = null;
  if (!Array.isArray(s2.snapMarks)) s2.snapMarks = [];
  if (!Array.isArray(s2.snapshots)) s2.snapshots = [];
  if (typeof s2.aggSeeded !== 'boolean') s2.aggSeeded = false;
  if (typeof s2.ledgerSeeded !== 'boolean') s2.ledgerSeeded = false;
  if (!s2.ledgerSeeded) {
    if (m.journal.length === 0) {
      /* 新档 / 老档（无 journal）：以接管时现金为期初，落一条 opening 记录 */
      m.openingC = Math.round((+m.cash || 0) * 100);
      m.journal.push({
        seq: s2.seqNext++, day: st.time.day, min: st.time.min, acct: 'opening',
        amountC: 0, balanceAfterC: m.openingC, bizRef: { type: 'opening', id: null },
        memo: '期初余额接管'
      });
    } else if (typeof m.openingC !== 'number' || !isFinite(m.openingC)) {
      /* 有 journal 无 openingC（异常档）：由首条记录反推期初 */
      m.openingC = (m.journal[0].balanceAfterC || 0) - (m.journal[0].amountC || 0);
    }
    s2.ledgerSeeded = true;
  }
  if (typeof m.openingC !== 'number' || !isFinite(m.openingC)) m.openingC = Math.round((+m.cash || 0) * 100);
  s2.aggSeeded = true; /* journalDaily 聚合层已就绪（阶段 1 的日结单在此之上长） */
  s2._ensured = true; /* v2.7 O2：完整初始化完成，快路径标志（见函数头注释） */
  return st;
}

const SIM2 = {
  /* 运行时 Tier B 环形缓冲：只在内存里，不进 GAME.state、不进存档（sidecar 规格见文件头） */
  tierB: [],

  ensure: function () { return sim2Ensure(); },

  /* 全局序号分配：journal 与 evlog 共用，保证跨账本因果可串 */
  nextSeq: function () {
    var st = sim2Ensure();
    if (!st) return 0;
    var s = st.sim2.seqNext;
    st.sim2.seqNext = s + 1;
    return s;
  },

  /* 每 7 日一份轻快照（环 5 份）：只记可复算锚点，不复制业务明细 */
  snapshot: function () {
    var st = sim2Ensure();
    if (!st) return null;
    var s2 = st.sim2;
    var snap = {
      day: st.time.day, min: st.time.min,
      cashC: Math.round((+st.money.cash || 0) * 100),
      loanC: Math.round((+st.money.loan || 0) * 100),
      stores: (typeof GAME !== 'undefined' && GAME.sel) ? GAME.sel.storeCount() : 0,
      staff: (typeof GAME !== 'undefined' && GAME.sel) ? GAME.sel.totalStaff() : 0,
      journalSeq: st.money.journal.length ? st.money.journal[st.money.journal.length - 1].seq : 0,
      evlogSeq: st.evlog.length ? st.evlog[st.evlog.length - 1].seq : 0,
      seqNext: s2.seqNext
    };
    s2.snapshots.push(snap);
    if (s2.snapshots.length > 5) s2.snapshots.splice(0, s2.snapshots.length - 5); /* v2.81 超长一次截断 */
    s2.snapMarks.push(snap.day);
    if (s2.snapMarks.length > 5) s2.snapMarks.splice(0, s2.snapMarks.length - 5); /* v2.81 超长一次截断 */
    return snap;
  },

  /* 日界钩子调用：距上一份快照满 7 天就自动补一份 */
  maybeSnapshot: function () {
    var st = sim2Ensure();
    if (!st) return null;
    var snaps = st.sim2.snapshots;
    if (!snaps.length || st.time.day - snaps[snaps.length - 1].day >= 7) return SIM2.snapshot();
    return null;
  },

  /* 由 journal 复算第 day 天日终现金（分）：openingC + 已淘汰累计 + Σ(当日及以前流水)。
   * day 早于已淘汰窗口（journalDroppedDay）时返回 null，表示该日已不可逐分复算。 */
  balanceAt: function (day) {
    var st = sim2Ensure();
    if (!st) return null;
    var m = st.money;
    if (typeof m.journalDroppedDay === 'number' && day < m.journalDroppedDay) return null;
    var sum = m.openingC + (m.journalDroppedC || 0);
    for (var i = 0; i < m.journal.length; i++) {
      if (m.journal[i].day <= day) sum += m.journal[i].amountC || 0;
    }
    return sum;
  }
};

const LEDGER = {
  ACCTS: LEDGER_ACCTS,

  ensure: function () { return sim2Ensure(); },

  /* 总账写入：写 journal + 改现金 + 更新 journalDaily，返回 entry。
   * post 本身负责 GAME._bump()（版本递增）；'money' 事件由上层 mut / addCash
   * 适配层按各自原有 type 发（保持既有订阅方收到的事件形状与次数不变）。
   * 无 GAME 时返回 null，调用方须自行回退（见 store.js / sim.js 的回退路径）。 */
  post: function (o) {
    var st = sim2Ensure();
    if (!st || !o) return null;
    var m = st.money;
    var amountC = Math.round(+o.amountC || 0);
    /* v3.25 B 组：无限数/天文分不进总账（与存档分口径封顶同界）。
     * 返回真值哨兵而非 null——调用方见 null 会回退直改现金，
     * 那样反而把毒金额写进现金（双计/绕过）；哨兵表示已受理
     * 但金额为零，现金与流水逐位不动。 */
    if (!isFinite(amountC) || Math.abs(amountC) > 1e14) {
      return { seq: 0, day: st.time.day, min: st.time.min, acct: 'misc',
        amountC: 0, balanceAfterC: Math.round((+m.cash || 0) * 100),
        bizRef: { type: 'legacy' }, memo: '', rejected: true };
    }
    var acct = LEDGER_ACCTS.indexOf(o.acct) >= 0 ? o.acct : 'misc';
    var day = st.time.day, min = st.time.min;
    var balanceAfterC = Math.round((+m.cash || 0) * 100) + amountC;
    m.cash = balanceAfterC / 100;
    var entry = {
      seq: SIM2.nextSeq(), day: day, min: min, acct: acct, amountC: amountC,
      balanceAfterC: balanceAfterC,
      bizRef: (o.bizRef && typeof o.bizRef === 'object') ? o.bizRef : { type: 'legacy' },
      memo: o.memo || ''
    };
    m.journal.push(entry);
    while (m.journal.length > LEDGER_JOURNAL_MAX) {
      var dropped = m.journal.shift();
      m.journalDroppedC = (m.journalDroppedC || 0) + (dropped.amountC || 0);
      if (typeof dropped.day === 'number') m.journalDroppedDay = Math.max(m.journalDroppedDay || 0, dropped.day);
    }
    var jd = m.journalDaily[day];
    if (!jd) {
      jd = m.journalDaily[day] = { inC: 0, outC: 0, byAcct: {} };
      /* v2.85 B5 新的一天顺手淘汰保留窗外的日汇总（每天至多
       * 扫一遍约 400 个键），正常游玩也不再线性涨。 */
      var floorDay = day - LEDGER_JOURNAL_DAILY_KEEP;
      Object.keys(m.journalDaily).forEach(function (k) {
        if (+k <= floorDay) delete m.journalDaily[k];
      });
    }
    var ba = jd.byAcct[acct] || (jd.byAcct[acct] = { inC: 0, outC: 0 });
    if (amountC >= 0) { jd.inC += amountC; ba.inC += amountC; } else { jd.outC += -amountC; ba.outC += -amountC; }
    try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
    return entry;
  },

  /* 对账自检：当前现金是否逐分等于 openingC + 已淘汰累计 + Σjournal */
  verify: function () {
    var st = sim2Ensure();
    if (!st) return { ok: false, reason: 'no GAME' };
    var m = st.money;
    var expectedC = m.openingC + (m.journalDroppedC || 0);
    for (var i = 0; i < m.journal.length; i++) expectedC += m.journal[i].amountC || 0;
    var cashC = Math.round((+m.cash || 0) * 100);
    return { ok: cashC === expectedC, cashC: cashC, expectedC: expectedC, openingC: m.openingC, journalLen: m.journal.length };
  }
};

const EVLOG = {
  /* Tier A 落账：调度器 dispatch 后由 sim.js runDue 统一调用（业务代码不自写）。
   * seq 规则：ev.seq 为正数时沿用；为 0/缺失时由 SIM2 分配并原地回填 ev.seq
   * （S1 的 SIM._ev 以 seq:0 占位调用本函数，靠回填拿到真序号）。
   * Tier B 不在此镜像：逐客/批次事件由产生方自行 push SIM2.tierB（S1 的
   * SIM._ev 已自带），record 再镜像会双份；需要入 Tier B 的调用方用 recordTierB。 */
  record: function (ev) {
    var st = sim2Ensure();
    if (!st || !ev) return null;
    var p = (ev.payload && typeof ev.payload === 'object') ? ev.payload : {};
    var payload = p;
    try { payload = JSON.parse(JSON.stringify(p)); } catch (e) { /* 含不可序列化字段时保留引用 */ }
    var seq = (typeof ev.seq === 'number' && ev.seq > 0) ? ev.seq : SIM2.nextSeq();
    try { ev.seq = seq; } catch (e) {}
    var entry = {
      seq: seq,
      day: (typeof ev.day === 'number') ? ev.day : st.time.day,
      min: (typeof ev.min === 'number') ? ev.min : st.time.min,
      kind: ev.kind || '',
      actor: ev.actor || p.actor || '',
      storeId: (ev.storeId != null) ? ev.storeId : ((p.storeId != null) ? p.storeId : ((p.store != null) ? p.store : null)),
      payload: payload,
      causeSeq: (typeof ev.causeSeq === 'number') ? ev.causeSeq : 0
    };
    st.evlog.push(entry);
    /* 性能（v2.2 性能专项）：prune() 全量倒序扫描 evlog，旧版每次 record 都跑一次
     *（全栈日约 1100 次 × 约 2300 条扫描，实测约 39ms/天）。清理条件只随当日变化
     *（cutoff = 当日 − 29），日内追加的条目日都 ≥ 当日 − 1，不可能新产生过期条目；
     * 因此同日内只在下列情况重扫：当日变化、入账条目本身已过期（后补旧日事件，
     * 如 B2 用例的跨日补记）、或自上次清理后新增超 2000 条（兜底）。显式调用
     * EVLOG.prune() 不受影响（它同时刷新下方的 _lastPruneDay/_lastPruneLen）。 */
    var _cutoff = st.time.day - (EVLOG_TIERA_DAYS - 1);
    if (EVLOG._lastPruneDay !== st.time.day
      || (typeof entry.day === 'number' && entry.day < _cutoff)
      || (st.evlog.length - (EVLOG._lastPruneLen || 0) > 2000)) {
      EVLOG.prune();
    }
    return entry;
  },

  /* Tier B 运行时落账：阶段 1/2 的逐客/批次事件从这里进缓冲（不进存档） */
  recordTierB: function (entry) {
    if (!entry) return null;
    var buf = SIM2.tierB;
    buf.push(entry);
    var cutoff = (typeof entry.day === 'number') ? entry.day - (EVLOG_TIERB_DAYS - 1) : null;
    if (cutoff !== null) {
      /* 阶段 2 性能：逐客事件每天上万条进缓冲，日界过期清理若逐条 shift() 是 O(n²)
       * （实测 8 店世界日界一次要数百毫秒）；先数出过期前缀再一次 splice，
       * 丢弃的条目集合与逐条 shift 完全一致。 */
      var drop = 0;
      while (drop < buf.length && typeof buf[drop].day === 'number' && buf[drop].day < cutoff) drop++;
      if (drop > 0) buf.splice(0, drop);
    }
    if (buf.length > EVLOG_TIERB_MAX) buf.splice(0, buf.length - EVLOG_TIERB_MAX);
    return entry;
  },

  /* sidecar 恢复入口（集成阶段 save 层按文件头规格调用）：灌回 Tier B 缓冲 */
  restoreTierB: function (entries) {
    if (!Array.isArray(entries)) return 0;
    var st = sim2Ensure();
    var cutoff = st ? st.time.day - (EVLOG_TIERB_DAYS - 1) : null;
    var n = 0;
    entries.forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      if (cutoff !== null && typeof e.day === 'number' && e.day < cutoff) return;
      SIM2.tierB.push(e); n++;
    });
    if (SIM2.tierB.length > EVLOG_TIERB_MAX) SIM2.tierB.splice(0, SIM2.tierB.length - EVLOG_TIERB_MAX);
    return n;
  },

  /* 滚动清理：Tier A 只留最近 30 天（含当日），按当前游戏日推进 */
  prune: function () {
    var st = _sim2State();
    if (!st || !Array.isArray(st.evlog)) return 0;
    var cutoff = st.time.day - (EVLOG_TIERA_DAYS - 1);
    var removed = 0;
    for (var i = st.evlog.length - 1; i >= 0; i--) {
      if (typeof st.evlog[i].day === 'number' && st.evlog[i].day < cutoff) { st.evlog.splice(i, 1); removed++; }
    }
    /* 性能（v2.2）：刷新 record 的节流标记（显式/日界清理同样算数，避免 record 在
     * 当日重复全扫）。 */
    EVLOG._lastPruneDay = st.time.day;
    EVLOG._lastPruneLen = st.evlog.length;
    return removed;
  }
};

/* 日界副带动作：时间推进跨日时清 Tier A 过期段 + 每 7 日轻快照。
 * 经 GAME.on('time') 订阅（与七系统同一日界通道，只读 day 变化，不改任何状态口径）。 */
(function () {
  try {
    if (typeof GAME === 'undefined' || !GAME || typeof GAME.on !== 'function') return;
    var lastDay = null;
    GAME.on('time', function () {
      var st = _sim2State();
      if (!st) return;
      var d = st.time.day;
      if (lastDay === null) { lastDay = d; return; }
      if (d === lastDay) return;
      lastDay = d;
      try { EVLOG.prune(); } catch (e) {}
      try { SIM2.maybeSnapshot(); } catch (e) {}
    });
  } catch (e) { /* 订阅失败不影响主流程：prune/snapshot 仍可被显式调用 */ }
})();
