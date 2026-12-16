/* ================= 集团组织 · 组织玩法闭环（sandbox/org-loop-ops.js）v3.40 =================
 * 组织路线第七小步：架构搭好之后，老板亲手把组织转起
 * 来——十二个单元里还待任命的岗位，从总部名册真人里
 * 晋升或由老板亲手引进外人补上；各中心这一季干得怎
 * 样摆成红黄绿，老板亲手定绩效目标档；亲手召开经营
 * 会议定议题，决议管三十天；亲手发起内部审计，查出
 * 的问题条数按眼下账面数（逾期与临期的督办、待批的
 * 合同、还空着的岗位、预算吃紧的中心），整改管三十
 * 天。每办一件真扣钱、各有冷却，拒绝一律零副作用：
 * 岗位没选对、名册里没这个人、名字不合规、档位议题
 * 没选对、钱不够、冷却没到、大额那道门没过，一分不
 * 动、不落键。读不到的账明说暂缺，不编人、不编分、
 * 不编问题条数；绩效达标与否按眼下读数判定，不掷骰。
 * 后果只经部门办事速度一处出口 orgLoopSpeedFactor(中
 * 心)：它先读既有那一截（组织调整合并后的 orgDyn-
 * SpeedFactor，里面已含盘点、编制、区域、高管与架构
 * 调整那几截；不在场依次退读组织管理页、编制、区域、
 * 高管那一截；都不在场为一），再乘闭环这一截，合并
 * 压在正负百分之五之内，与前面几步同一合并口径。集
 * 成若保留原调用，改加 orgLoopSpeedClaim(中心) 这一
 * 笔差额认领也行——两条路只走一条，不要既换出口又加
 * 差额，免得同一截快两遍。没办过这一截恒为零、恒等
 * 于既有那一截，开局恒为一。钱只经 GAME.mut.money.
 * spend 真扣（进人力账），过大额聚合门。状态挂
 * GAME.state.cross.orgloop340（随全量克隆进存档，格
 * 式仍为 1），懒种子：第一次真办成一件才建，看卡、
 * 读快照只看不落键；台账记年月日并经 feedAdd 挂进公
 * 司动态。文案只写游戏世界里的事（谁补上了哪个岗、
 * 哪季定了什么目标、会上定了什么、审计查出几条），
 * 日期一律年月日；状态带字带形（●绿·达标、▲黄·留
 * 意、■红·吃紧、▲待任命），不只靠颜色；按钮不小于
 * 四十四像素。
 * 集成（集成组）接线点：
 *   - 本文件排在 org-dynamic-ops.js 之后拼入（读它那
 *     一截时全守卫，先后不致命，但按此序最稳）。
 *   - 办事耗时只改一处口径：talent.js 里两处
 *     orgDynSpeedFactor(d.id) 调用换成
 *     orgLoopSpeedFactor(d.id)（它内部已含调整、盘点、
 *     编制、区域与高管那几截，不要再乘一遍、不要再叠
 *     一层封顶）；或保留原调用、另加
 *     orgLoopSpeedClaim(d.id) 差额，二选一，不要两条
 *     路都走。
 *   - 总部总览挂 orgLoopMount(el) 一行（任命、绩效目
 *     标、会议与审计的按钮事件在挂载里绑好；想让这张
 *     卡排在组织几张卡之后，就排在 orgDynMount 之后调
 *     用）；或自摆 orgLoopCardHTML() 后调
 *     orgLoopBind(box, 重画函数)。
 *   - 日界调 orgLoopTick(day) 一行（决议、整改与目标
 *     到期提醒，不调也不丢账，打开卡片会懒结算）；读档
 *     后调 orgLoopRestore(存档里的 cross.orgloop340，
 *     旧档传 undefined) 清洗残留、防串档；save.js 读档
 *     段照 orgdyn339 那行同法加一行 orgloop340。
 * 入口：orgLoopView() 一屏读数、orgLoopAppoint(opts)
 * 任命补岗、orgLoopSetPerfTarget(opts) 定绩效目标档、
 * orgLoopHoldMeeting(opts) 召开经营会议、
 * orgLoopAudit(opts) 发起内部审计、orgLoopDelta() 闭
 * 环这一截、orgLoopSpeedFactor(中心) 办事快慢单一出
 * 口、orgLoopSpeedClaim(中心) 差额认领。 */
var ORG_LOOP_PARAMS = {
  promoteCost: 8000,         /* 名册真人晋升：任命交接与岗位安置 */
  externalCost: 25000,       /* 外部引进：猎聘与入职安置 */
  appointCooldownDays: 7,    /* 任命七天内只办一件 */
  appointGain: 0.0015,       /* 补上一位负责人、事有人拍板的好处 */
  perfCosts: { steady: 6000, enterprising: 10000, sprint: 15000 },
  perfThresholds: { steady: 85, enterprising: 88, sprint: 91 },
  perfGains: { steady: 0.001, enterprising: 0.0015, sprint: 0.002 },
  perfMissDrag: 0.001,       /* 目标定下了却够不着，人心先紧一截 */
  perfCooldownDays: 30,      /* 绩效目标三十天内只定一次 */
  perfDays: 90,              /* 一季的目标管九十天 */
  meetingCost: 8000,         /* 召开经营会议：会务与决议督办 */
  meetingGains: { cost: 0.001, customers: 0.001, efficiency: 0.0015 },
  meetingCooldownDays: 14,   /* 经营会议十四天内只开一场 */
  meetingDays: 30,           /* 决议管三十天 */
  auditCost: 12000,          /* 内部审计：审计监察逐账核查 */
  auditGain: 0.0012,         /* 查出问题、整改跟上的好处 */
  auditCleanGain: 0.0006,    /* 没查出问题、账面干净的好处 */
  auditCooldownDays: 30,     /* 内部审计三十天内只查一轮 */
  auditDays: 30,             /* 整改管三十天 */
  auditFindingsCap: 20,
  deltaFloor: -0.01,         /* 闭环这一截自身压在正负百分之一内 */
  deltaCap: 0.01,
  combinedFloor: 0.95,       /* 与前面几截合并后压在正负百分之五内 */
  combinedCap: 1.05,
  logCap: 40,
};
var ORG_LOOP_PERF_TIERS = [
  { id: 'steady', label: '稳健' },
  { id: 'enterprising', label: '进取' },
  { id: 'sprint', label: '冲刺' },
];
var ORG_LOOP_TOPICS = [
  { id: 'cost', label: '降本', desc: '各中心把花销逐项过一遍，能省的先省下来' },
  { id: 'customers', label: '拓客', desc: '门店与营销一起想办法，把客人请进来' },
  { id: 'efficiency', label: '提效', desc: '把堵着的事疏通，办事少等、少绕' },
];
/* 十二个单元与现有中心的对应（与高管那本账同一口径）：
 * primaryDeptId 为现有中心原账，null 为尚无独立负责人。 */
var _ol340Centers = [
  { id: 'president', name: '总裁办公室', primaryDeptId: 'ceo' },
  { id: 'fin', name: '财务管理中心', primaryDeptId: 'fin' },
  { id: 'hr', name: '人力资源中心', primaryDeptId: 'hr' },
  { id: 'ops', name: '运营管理中心', primaryDeptId: 'ops' },
  { id: 'scm', name: '供应链管理中心', primaryDeptId: 'scm' },
  { id: 'mkt', name: '市场营销中心', primaryDeptId: 'mkt' },
  { id: 'rnd', name: '产品研发中心', primaryDeptId: null },
  { id: 'it', name: '信息技术中心', primaryDeptId: 'it' },
  { id: 'invest', name: '投资发展中心', primaryDeptId: 'exp' },
  { id: 'law', name: '法务与风控中心', primaryDeptId: 'law' },
  { id: 'aud', name: '审计监察中心', primaryDeptId: 'aud' },
  { id: 'adm', name: '行政管理中心', primaryDeptId: null },
];
var _ol340Msg = '';

function _ol340Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ol340Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _ol340Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ol340QuarterTxt(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  var q = ['第一季度', '第二季度', '第三季度', '第四季度'][Math.floor(dt.getMonth() / 3)];
  return dt.getFullYear() + '年' + q;
}
function _ol340Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _ol340Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _ol340Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _ol340Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _ol340Center(id) {
  for (var i = 0; i < _ol340Centers.length; i++) if (_ol340Centers[i].id === id) return _ol340Centers[i];
  return null;
}
function _ol340Tier(id) {
  for (var i = 0; i < ORG_LOOP_PERF_TIERS.length; i++) if (ORG_LOOP_PERF_TIERS[i].id === id) return ORG_LOOP_PERF_TIERS[i];
  return null;
}
function _ol340Topic(id) {
  for (var i = 0; i < ORG_LOOP_TOPICS.length; i++) if (ORG_LOOP_TOPICS[i].id === id) return ORG_LOOP_TOPICS[i];
  return null;
}
function _ol340Dept(id) {
  try {
    if (typeof DEPTS === 'undefined' || !Array.isArray(DEPTS)) return null;
    for (var i = 0; i < DEPTS.length; i++) if (DEPTS[i] && DEPTS[i].id === id) return DEPTS[i];
  } catch (e) {}
  return null;
}
function _ol340DeptName(id) {
  var d = _ol340Dept(id);
  return d && d.name ? String(d.name).slice(0, 20) : '未分中心';
}

/* ---------- 状态：挂 cross.orgloop340，懒种子、坏档清洗 ---------- */
function _ol340HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orgloop340 && typeof GAME.state.cross.orgloop340 === 'object' && !Array.isArray(GAME.state.cross.orgloop340)); } catch (e) { return false; }
}
function _ol340Blank() {
  return { v: 1, lastAppointDay: null, lastPerfDay: null,
    lastMeetingDay: null, lastAuditDay: null,
    appointments: {}, perfTarget: null, meeting: null, audit: null,
    stats: { appoints: 0, perfSets: 0, meetings: 0, audits: 0, spentTotal: 0 },
    log: [] };
}
function _ol340CleanName(v) {
  if (typeof v !== 'string') return '';
  return v.replace(/[<>&"'`\\]/g, '').trim().slice(0, 12);
}
function _ol340DayOrNull(v, today) {
  return (v == null || !isFinite(+v)) ? null
    : Math.min(today, Math.round(_ol340Num(v, 0, 100000, 0)));
}
function _ol340UntilOrNull(v, today, days) {
  return (v == null || !isFinite(+v)) ? null
    : Math.round(_ol340Num(v, 0, today + days - 1, 0));
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进
 * 来；任命只认十二个单元与干净名字，目标档与议题只认
 * 自家三档，决议整改与目标不许管到天荒地老，问题条数
 * 与台账统计截断封顶。 */
function _ol340Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ol340Day();
  var out = _ol340Blank();
  out.lastAppointDay = _ol340DayOrNull(st.lastAppointDay, today);
  out.lastPerfDay = _ol340DayOrNull(st.lastPerfDay, today);
  out.lastMeetingDay = _ol340DayOrNull(st.lastMeetingDay, today);
  out.lastAuditDay = _ol340DayOrNull(st.lastAuditDay, today);
  var rawAppt = (st.appointments && typeof st.appointments === 'object' &&
    !Array.isArray(st.appointments)) ? st.appointments : {};
  var seenNames = {};
  _ol340Centers.forEach(function (c) {
    var rec = rawAppt[c.id];
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return;
    var name = _ol340CleanName(rec.name);
    if (!name || name.length < 2 || seenNames[name]) return;
    if (rec.source !== 'promote' && rec.source !== 'external') return;
    var apptDay = Math.min(today, Math.round(_ol340Num(rec.day, 0, 100000, 0)));
    seenNames[name] = 1;
    out.appointments[c.id] = {
      name: name, source: rec.source,
      fromDept: rec.fromDept ? String(rec.fromDept).slice(0, 20) : '',
      day: apptDay,
    };
  });
  /* 目标/决议/整改的期限从起算日算起封顶：坏档把 untilDay 写到
   * 天荒地老不能让早过期的那轮复活；起算日与办理记录对不上不认 */
  var cleanRec = function (raw, days, lastDay) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var day = Math.min(today, Math.round(_ol340Num(raw.day, 0, 100000, 0)));
    if (!(day >= 1)) return null;
    var until = _ol340UntilOrNull(raw.untilDay, today, days);
    if (until == null) return null;
    until = Math.min(until, day + days - 1);
    return { day: day, untilDay: until, notified: raw.notified ? 1 : 0 };
  };
  var pt = cleanRec(st.perfTarget, ORG_LOOP_PARAMS.perfDays, out.lastPerfDay);
  if (pt && _ol340Tier(st.perfTarget.tier)) {
    out.perfTarget = { tier: st.perfTarget.tier, day: pt.day,
      untilDay: pt.untilDay, notified: pt.notified };
  }
  var mt = cleanRec(st.meeting, ORG_LOOP_PARAMS.meetingDays, out.lastMeetingDay);
  if (mt && _ol340Topic(st.meeting.topic)) {
    out.meeting = { topic: st.meeting.topic, day: mt.day,
      untilDay: mt.untilDay, notified: mt.notified };
  }
  var au = cleanRec(st.audit, ORG_LOOP_PARAMS.auditDays, out.lastAuditDay);
  if (au) {
    out.audit = { day: au.day, untilDay: au.untilDay,
      findings: Math.round(_ol340Num(st.audit.findings, 0, ORG_LOOP_PARAMS.auditFindingsCap, 0)),
      notified: au.notified };
  }
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    appoints: Math.round(_ol340Num(stats.appoints, 0, 100000, 0)),
    perfSets: Math.round(_ol340Num(stats.perfSets, 0, 100000, 0)),
    meetings: Math.round(_ol340Num(stats.meetings, 0, 100000, 0)),
    audits: Math.round(_ol340Num(stats.audits, 0, 100000, 0)),
    spentTotal: Math.round(_ol340Num(stats.spentTotal, 0, 100000000, 0)),
  };
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, ORG_LOOP_PARAMS.logCap)
    .map(function (x) { return { day: Math.round(_ol340Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _ol340Peek() {
  if (!_ol340HasState()) return null;
  try { return _ol340Clean(JSON.parse(JSON.stringify(GAME.state.cross.orgloop340))); } catch (e) { return null; }
}
function _ol340Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ol340HasState()) GAME.state.cross.orgloop340 = _ol340Blank();
  var cleaned = _ol340Clean(GAME.state.cross.orgloop340);
  GAME.state.cross.orgloop340 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 orgloop340，旧档传
 * undefined 删掉残留，上一局卡上的话不带进这一局。 */
function orgLoopRestore(saved) {
  if (arguments.length === 0) return _ol340Peek();
  _ol340Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _ol340Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.orgloop340 = cleaned;
  else delete GAME.state.cross.orgloop340;
  return _ol340Peek();
}
function _ol340Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORG_LOOP_PARAMS.logCap) st.log.length = ORG_LOOP_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', '创始人', text, '组织'); } catch (e) {}
}
function _ol340Spend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'orgloop340', id: 'hq' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _ol340Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _ol340Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _ol340GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _ol340GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 读现有账：高管、名册、绩效、审计家底 ---------- */
/* 高管账：读不到明说暂缺，待任命的岗位一个不编。 */
function _ol340Execs() {
  try {
    if (typeof orgExecList === 'function') {
      var list = orgExecList();
      if (Array.isArray(list) && list.length) return list;
    }
  } catch (e) {}
  return null;
}
function _ol340RosterRows() {
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP) && EMP.length) {
      var rows = EMP.slice(0, 100000).filter(function (e) {
        return e && typeof e === 'object' && e.name &&
          (!e.status || e.status === '在职' || e.status === '试用期');
      });
      if (rows.length) return rows;
    }
  } catch (e) {}
  return null;
}
/* 十二个单元眼下谁在带：高管账在任的、老板已补上的、
 * 还待任命的。高管账读不到时整段暂缺。 */
function _ol340Units(st) {
  var execs = _ol340Execs();
  if (!execs) return { available: false, units: [], vacant: [] };
  var byId = {};
  execs.forEach(function (e) { if (e && e.centerId) byId[e.centerId] = e; });
  var units = _ol340Centers.map(function (c) {
    var e = byId[c.id];
    var appt = st ? st.appointments[c.id] : null;
    /* 高管账上已有在任负责人的，任命记录不顶掉真人（坏档自报不算数） */
    if (appt && !(e && !e.vacant && e.name)) {
      return { id: c.id, name: c.name, vacant: false, appointed: true,
        leadName: appt.name, source: appt.source, fromDept: appt.fromDept,
        appointedTxt: _ol340Date(appt.day),
        note: '● ' + appt.name + '已任命为' + c.name + '负责人（' +
          (appt.source === 'promote'
            ? '由' + (appt.fromDept || '总部名册') + '晋升'
            : '外部引进') + '，' + _ol340Date(appt.day) + '上任）。' };
    }
    if (e && !e.vacant && e.name) {
      return { id: c.id, name: c.name, vacant: false, appointed: false,
        leadName: String(e.name).slice(0, 20), source: 'seated', fromDept: '',
        appointedTxt: null,
        note: '● ' + String(e.name).slice(0, 20) + '在任' + c.name + '负责人。' };
    }
    return { id: c.id, name: c.name, vacant: true, appointed: false,
      leadName: null, source: null, fromDept: '', appointedTxt: null,
      note: '▲ ' + c.name + '负责人待任命，事还没人拍板。' };
  });
  return { available: true, units: units,
    vacant: units.filter(function (u) { return u.vacant; }) };
}
/* 可晋升的真人：名册里带队层级的人，排除已在任的负责
 * 人与已补上岗的人，按本事排。名册没摆出来就暂缺。 */
var _ol340CandidateLevels = ['副总监', '办公室副主任', '经理', '主管'];
function _ol340Candidates(st) {
  var rows = _ol340RosterRows();
  if (!rows) return { available: false, list: [] };
  var taken = {};
  var units = _ol340Units(st);
  units.units.forEach(function (u) { if (u.leadName) taken[u.leadName] = 1; });
  var list = rows.filter(function (e) {
    return _ol340CandidateLevels.indexOf(e.level) >= 0 && !taken[e.name];
  }).map(function (e) {
    return { name: String(e.name).slice(0, 20), deptId: e.dept || '',
      deptName: _ol340DeptName(e.dept),
      level: String(e.level).slice(0, 20),
      pos: e.pos ? String(e.pos).slice(0, 30) : '岗位暂缺',
      ability: isFinite(+e.ability) ? Math.round(_ol340Num(+e.ability, 0, 100, 0)) : null,
      perf: isFinite(+e.perf) ? Math.round(_ol340Num(+e.perf, 0, 100, 0)) : null };
  }).sort(function (a, b) {
    return ((b.ability || 0) - (a.ability || 0)) || ((b.perf || 0) - (a.perf || 0));
  });
  return { available: true, list: list.slice(0, 12), all: list };
}
/* 各中心这一季的样子：办事利索程度、名册绩效、预算用
 * 得怎么样，三样读得到的合成分；一样都读不到明说暂缺。 */
function _ol340PerfRows() {
  var rows = _ol340RosterRows();
  var perfByDept = {};
  if (rows) {
    rows.forEach(function (e) {
      if (!isFinite(+e.perf)) return;
      var dept = e.dept || '';
      if (!perfByDept[dept]) perfByDept[dept] = { n: 0, sum: 0 };
      perfByDept[dept].n++;
      perfByDept[dept].sum += Math.max(0, Math.min(100, +e.perf));
    });
  }
  var centers = _ol340Centers.map(function (c) {
    var dept = c.primaryDeptId ? _ol340Dept(c.primaryDeptId) : null;
    var eff = dept && isFinite(+dept.eff) ? _ol340Num(+dept.eff, 0, 100, null) : null;
    var used = dept && isFinite(+dept.used) ? _ol340Num(+dept.used, 0, 200, null) : null;
    var pr = c.primaryDeptId ? perfByDept[c.primaryDeptId] : null;
    var perfAvg = pr && pr.n ? Math.round(pr.sum / pr.n * 10) / 10 : null;
    var parts = [], weights = 0, sum = 0;
    if (eff != null) { parts.push('办事利索 ' + Math.round(eff) + ' 分'); sum += eff * 0.5; weights += 0.5; }
    if (perfAvg != null) { parts.push('名册绩效平均 ' + perfAvg + ' 分'); sum += perfAvg * 0.3; weights += 0.3; }
    if (used != null) {
      var budgetScore = Math.max(40, Math.min(100, 100 - Math.max(0, used - 70) * 1.2));
      parts.push('月预算已用 ' + Math.round(used) + '%');
      sum += budgetScore * 0.2; weights += 0.2;
    }
    var score = weights ? Math.round(sum / weights * 10) / 10 : null;
    var band = score == null ? null
      : score >= 88 ? { id: 'green', label: '● 绿·达标' }
      : score >= 80 ? { id: 'yellow', label: '▲ 黄·留意' }
      : { id: 'red', label: '■ 红·吃紧' };
    return { id: c.id, name: c.name, score: score, band: band,
      eff: eff == null ? null : Math.round(eff),
      perfAvg: perfAvg, budgetUsed: used == null ? null : Math.round(used),
      note: score == null
        ? '○ ' + c.name + '这一季的读数暂缺，先不摆分。'
        : band.label + ' ' + c.name + ' ' + score + ' 分（' + parts.join('、') + '）。' };
  });
  var scored = centers.filter(function (c) { return c.score != null; });
  var overall = scored.length
    ? Math.round(scored.reduce(function (n, c) { return n + c.score; }, 0) / scored.length * 10) / 10
    : null;
  return { centers: centers, overall: overall, scoredCount: scored.length };
}
function _ol340PerfTargetView(st, perf) {
  var today = _ol340Day();
  var rec = st ? st.perfTarget : null;
  if (!rec || today > rec.untilDay) return null;
  var tier = _ol340Tier(rec.tier);
  var threshold = ORG_LOOP_PARAMS.perfThresholds[rec.tier];
  var met = perf.overall == null ? null : perf.overall >= threshold;
  return { tier: rec.tier, label: tier.label, threshold: threshold,
    day: rec.day, untilDay: rec.untilDay, untilTxt: _ol340Date(rec.untilDay),
    overall: perf.overall, met: met,
    note: met == null
      ? '○ ' + tier.label + '档目标管到' + _ol340Date(rec.untilDay) +
        '，眼下读数暂缺，达没达标先不摆。'
      : met
        ? '● ' + tier.label + '档目标管到' + _ol340Date(rec.untilDay) +
          '，眼下 ' + perf.overall + ' 分，够着了 ' + threshold + ' 分的线。'
        : '▲ ' + tier.label + '档目标管到' + _ol340Date(rec.untilDay) +
          '，眼下 ' + perf.overall + ' 分，还差 ' +
          Math.round((threshold - perf.overall) * 10) / 10 + ' 分够着 ' + threshold + ' 分的线。' };
}
/* 审计家底：问题条数按眼下账面数，读不到的那类明说暂
 * 缺、不计入条数。 */
function _ol340AuditFindings(st) {
  var today = _ol340Day();
  var items = [];
  var tasks = null;
  try {
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) tasks = XTASK;
  } catch (e) { tasks = null; }
  if (tasks) {
    var open = tasks.filter(function (t) { return t && isFinite(+t.due) && (+t.pr || 0) < 100; });
    items.push({ id: 'overdue', label: '逾期未交的督办',
      count: open.filter(function (t) { return +t.due < today; }).length });
    items.push({ id: 'dueSoon', label: '三天内到期的督办',
      count: open.filter(function (t) { return +t.due >= today && +t.due - today <= 3; }).length });
  } else {
    items.push({ id: 'overdue', label: '逾期未交的督办', count: null });
    items.push({ id: 'dueSoon', label: '三天内到期的督办', count: null });
  }
  var appr = null;
  try {
    if (typeof APPR !== 'undefined' && Array.isArray(APPR)) appr = APPR;
  } catch (e) { appr = null; }
  items.push({ id: 'contracts', label: '待批的合同',
    count: appr ? appr.filter(function (a) {
      return a && a.type === '合同审批' && a.status === '待审批';
    }).length : null });
  var units = _ol340Units(st);
  items.push({ id: 'vacant', label: '还空着的负责人岗位',
    count: units.available ? units.vacant.length : null });
  var budgetKnown = 0, budgetTight = 0;
  _ol340Centers.forEach(function (c) {
    var dept = c.primaryDeptId ? _ol340Dept(c.primaryDeptId) : null;
    if (dept && isFinite(+dept.used)) {
      budgetKnown++;
      if (+dept.used > 85) budgetTight++;
    }
  });
  items.push({ id: 'budget', label: '月预算用过八成半的中心',
    count: budgetKnown ? budgetTight : null });
  var known = items.filter(function (i) { return i.count != null; });
  var total = known.reduce(function (n, i) { return n + i.count; }, 0);
  return { available: known.length > 0, items: items,
    total: Math.min(ORG_LOOP_PARAMS.auditFindingsCap, total),
    missing: items.filter(function (i) { return i.count == null; })
      .map(function (i) { return i.label; }) };
}

/* ---------- 一屏读数（不落键） ---------- */
function _ol340Cooldown(st, lastDay, days) {
  var today = _ol340Day();
  var nextDay = (st && lastDay != null && today - lastDay < days)
    ? lastDay + days : null;
  return { canAct: nextDay == null, nextTxt: nextDay != null ? _ol340Date(nextDay) : '' };
}
function orgLoopView() {
  var today = _ol340Day();
  var st = _ol340Peek();
  var units = _ol340Units(st);
  var candidates = _ol340Candidates(st);
  var perf = _ol340PerfRows();
  var target = _ol340PerfTargetView(st, perf);
  var findings = _ol340AuditFindings(st);
  var meeting = (st && st.meeting && today <= st.meeting.untilDay) ? {
    topic: st.meeting.topic, label: _ol340Topic(st.meeting.topic).label,
    day: st.meeting.day, untilDay: st.meeting.untilDay,
    untilTxt: _ol340Date(st.meeting.untilDay),
    note: '● ' + _ol340Date(st.meeting.day) + '经营会议定了「' +
      _ol340Topic(st.meeting.topic).label + '」，决议管到' +
      _ol340Date(st.meeting.untilDay) + '。',
  } : null;
  var audit = (st && st.audit && today <= st.audit.untilDay) ? {
    day: st.audit.day, untilDay: st.audit.untilDay,
    untilTxt: _ol340Date(st.audit.untilDay), findings: st.audit.findings,
    note: st.audit.findings > 0
      ? '▲ ' + _ol340Date(st.audit.day) + '内部审计查出 ' + st.audit.findings +
        ' 条问题，整改管到' + _ol340Date(st.audit.untilDay) + '。'
      : '● ' + _ol340Date(st.audit.day) + '内部审计没查出问题，账面干净，管到' +
        _ol340Date(st.audit.untilDay) + '。',
  } : null;
  return {
    today: today, dateTxt: _ol340Date(today), quarterTxt: _ol340QuarterTxt(today),
    engaged: !!st,
    execAvailable: units.available,
    units: units.units, vacant: units.vacant,
    appointedCount: units.units.filter(function (u) { return u.appointed; }).length,
    rosterAvailable: candidates.available, candidates: candidates.list,
    perf: perf, perfTarget: target,
    perfTiers: ORG_LOOP_PERF_TIERS.map(function (t) {
      return { id: t.id, label: t.label,
        threshold: ORG_LOOP_PARAMS.perfThresholds[t.id],
        cost: ORG_LOOP_PARAMS.perfCosts[t.id] };
    }),
    topics: ORG_LOOP_TOPICS.map(function (t) {
      return { id: t.id, label: t.label, desc: t.desc, cost: ORG_LOOP_PARAMS.meetingCost };
    }),
    meeting: meeting, audit: audit, findingsPreview: findings,
    delta: orgLoopDelta(),
    cooldowns: {
      appoint: _ol340Cooldown(st, st && st.lastAppointDay, ORG_LOOP_PARAMS.appointCooldownDays),
      perf: _ol340Cooldown(st, st && st.lastPerfDay, ORG_LOOP_PARAMS.perfCooldownDays),
      meeting: _ol340Cooldown(st, st && st.lastMeetingDay, ORG_LOOP_PARAMS.meetingCooldownDays),
      audit: _ol340Cooldown(st, st && st.lastAuditDay, ORG_LOOP_PARAMS.auditCooldownDays),
    },
    costs: { promote: ORG_LOOP_PARAMS.promoteCost, external: ORG_LOOP_PARAMS.externalCost,
      meeting: ORG_LOOP_PARAMS.meetingCost, audit: ORG_LOOP_PARAMS.auditCost },
    stats: st ? st.stats : { appoints: 0, perfSets: 0, meetings: 0, audits: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function orgLoopKpis() {
  var v = orgLoopView();
  return [
    ['负责人岗位', !v.execAvailable ? '高管账暂缺'
      : v.vacant.length ? v.vacant.length + ' 个待任命' : '十二个单元齐了',
      !v.execAvailable ? '读不到就不编人'
        : v.vacant.length ? v.vacant.map(function (u) { return u.name; }).join('、')
        : '事事有人拍板'],
    ['本季绩效', v.perf.overall == null ? '读数暂缺' : v.perf.overall + ' 分',
      v.perfTarget ? v.perfTarget.label + '档目标' +
        (v.perfTarget.met == null ? '，达没达标暂缺'
          : v.perfTarget.met ? '，已够着线' : '，还没够着线')
        : '目标档还没定，老板亲手定'],
    ['经营会议', v.meeting ? '「' + v.meeting.label + '」决议管到' + v.meeting.untilTxt : '还没开',
      v.meeting ? '散会后有人盯着落地' : '降本、拓客、提效三选一'],
    ['内部审计', v.audit ? '查出 ' + v.audit.findings + ' 条，整改管到' + v.audit.untilTxt
      : '眼下账面 ' + v.findingsPreview.total + ' 条待查',
      '逾期、临期、待批合同、空岗与预算吃紧都算'],
  ];
}

/* ---------- 因果单一出口：部门办事速度 ---------- */
/* 闭环这一截（只供摆数）：补上的负责人、够着线的绩效
 * 目标、管着的会议决议与审计整改各添一点，目标够不着
 * 先拖一点；没办过恒为零。集成处不要拿它再乘一遍，用
 * 下面的 orgLoopSpeedFactor 或差额认领。 */
function orgLoopDelta() {
  var st = _ol340Peek();
  if (!st) return 0;
  var today = _ol340Day();
  var d = 0;
  var unitsNow = _ol340Units(st);
  d += Math.min(unitsNow.available
    ? unitsNow.units.filter(function (u) { return u.appointed; }).length : 0, 12)
    * ORG_LOOP_PARAMS.appointGain;
  var target = _ol340PerfTargetView(st, _ol340PerfRows());
  if (target && target.met != null) {
    d += target.met ? ORG_LOOP_PARAMS.perfGains[target.tier]
      : -ORG_LOOP_PARAMS.perfMissDrag;
  }
  if (st.meeting && today <= st.meeting.untilDay) {
    d += ORG_LOOP_PARAMS.meetingGains[st.meeting.topic] || 0;
  }
  if (st.audit && today <= st.audit.untilDay) {
    d += st.audit.findings > 0 ? ORG_LOOP_PARAMS.auditGain
      : ORG_LOOP_PARAMS.auditCleanGain;
  }
  d = Math.max(ORG_LOOP_PARAMS.deltaFloor, Math.min(ORG_LOOP_PARAMS.deltaCap, d));
  return Math.round(d * 10000) / 10000;
}
/* 既有那几截：组织调整合并后的办事快慢（已含盘点、编
 * 制、区域、高管与架构调整），在场才读；不在场依次退
 * 读组织管理页、编制、区域、高管；都不在场为一。 */
function _ol340BaseFactor(deptId) {
  var fns = [
    typeof orgDynSpeedFactor === 'function' ? orgDynSpeedFactor : null,
    typeof orgPageSpeedFactor === 'function' ? orgPageSpeedFactor : null,
    typeof orgStaffSpeedFactor === 'function' ? orgStaffSpeedFactor : null,
    typeof orgRegionCombinedSpeedFactor === 'function' ? orgRegionCombinedSpeedFactor : null,
    typeof orgExecSpeedFactor === 'function' ? orgExecSpeedFactor : null,
  ];
  for (var i = 0; i < fns.length; i++) {
    if (!fns[i]) continue;
    try {
      var f = +fns[i](deptId);
      if (isFinite(f) && f > 0) return f;
    } catch (e) {}
  }
  return 1;
}
/* 办事快慢单一出口：既有那几截乘闭环这一截，合并压在
 * 正负百分之五内。组织转起来的事利索所有中心，不分部
 * 门；没办过时恒等于既有那几截，开局恒为一。 */
function orgLoopSpeedFactor(deptId) {
  var base = _ol340BaseFactor(deptId);
  var combined = base * (1 + orgLoopDelta());
  combined = Math.max(ORG_LOOP_PARAMS.combinedFloor,
    Math.min(ORG_LOOP_PARAMS.combinedCap, combined));
  return Math.round(combined * 10000) / 10000;
}
/* 差额认领：集成若保留原调用，只加这一笔差额即得合并
 * 后的快慢。换出口与加差额二选一，不要两条路都走。 */
function orgLoopSpeedClaim(deptId) {
  var base = _ol340BaseFactor(deptId);
  return Math.round((orgLoopSpeedFactor(deptId) - base) * 10000) / 10000;
}

/* ---------- 老板亲手：四件事 ---------- */
/* 共用一道关：各自的冷却、现金、大额门都过了才真扣钱，
 * 花成之后才记账。校验在调用方先做完，拒绝零副作用。 */
var _ol340Kinds = {
  appoint: { lastKey: 'lastAppointDay', days: ORG_LOOP_PARAMS.appointCooldownDays,
    statKey: 'appoints', waitTxt: '刚任命过一位负责人，新官先跑一阵子看看' },
  perf: { lastKey: 'lastPerfDay', days: ORG_LOOP_PARAMS.perfCooldownDays,
    statKey: 'perfSets', waitTxt: '绩效目标刚定过，先让各中心照着跑一阵子看看' },
  meeting: { lastKey: 'lastMeetingDay', days: ORG_LOOP_PARAMS.meetingCooldownDays,
    statKey: 'meetings', waitTxt: '经营会议刚开过，决议先落地一阵子看看' },
  audit: { lastKey: 'lastAuditDay', days: ORG_LOOP_PARAMS.auditCooldownDays,
    statKey: 'audits', waitTxt: '内部审计刚查过一轮，整改先跟上一阵子看看' },
};
function _ol340Precheck(kind, what) {
  var today = _ol340Day();
  var st = _ol340Peek();
  var def = _ol340Kinds[kind];
  if (st && st[def.lastKey] != null && today - st[def.lastKey] < def.days) {
    return { ok: false, reason: 'cooldown',
      msg: what + _ol340Date(st[def.lastKey]) + '刚办过，' +
        _ol340Date(st[def.lastKey] + def.days) + '之后再办——' +
        def.waitTxt + '，钱一分没动。' };
  }
  return { ok: true, today: today, st: st };
}
function _ol340Commit(kind, pre, cost, what, why, opts, apply) {
  var cash = _ol340Cash();
  if (cash != null && cash < cost) {
    return { ok: false, reason: 'cash', cost: cost, cash: cash,
      msg: '账上现金只有 ' + _ol340Money(cash) + '，' + what + '要 ' + _ol340Money(cost) +
        '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _ol340Gate(cost, opts, what);
  if (blocked) return blocked;
  if (!_ol340Spend(cost, why)) {
    _ol340GateRollback(opts);
    return { ok: false, reason: 'cash', cost: cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _ol340GateCommit(opts);
  var state = _ol340Ensure();
  var extra = apply(state) || {};
  var def = _ol340Kinds[kind];
  state[def.lastKey] = pre.today;
  state.stats[def.statKey]++;
  state.stats.spentTotal += cost;
  var text = extra.text;
  _ol340Log(state, pre.today, text);
  _ol340Msg = '✔ ' + text;
  var out = { ok: true, cost: cost, msg: _ol340Msg,
    delta: orgLoopDelta(), factor: orgLoopSpeedFactor('ops') };
  Object.keys(extra).forEach(function (k) { if (k !== 'text') out[k] = extra[k]; });
  return out;
}

/* 任命补岗：待任命的单元，从名册真人晋升或外部引进。 */
function orgLoopAppoint(opts) {
  opts = _ol340Opts(opts);
  var what = '任命负责人';
  var pre = _ol340Precheck('appoint', what);
  if (!pre.ok) return pre;
  var center = _ol340Center(opts.centerId);
  if (!center) {
    return { ok: false, reason: 'none',
      msg: '要补岗的单元没选对，从十二个单元里挑一个还待任命的，钱一分没动。' };
  }
  var units = _ol340Units(pre.st);
  if (!units.available) {
    return { ok: false, reason: 'missing',
      msg: '高管账暂缺，谁在任、哪个岗位空着先看不清，不编人，钱一分没动。' };
  }
  var unit = units.units.filter(function (u) { return u.id === center.id; })[0];
  if (!unit.vacant) {
    return { ok: false, reason: 'state',
      msg: center.name + '已经有' + unit.leadName + '在带了，不用再任命一位，钱一分没动。' };
  }
  var source = opts.source === 'external' ? 'external' : 'promote';
  var name = '', fromDept = '';
  if (source === 'promote') {
    var candidates = _ol340Candidates(pre.st);
    if (!candidates.available) {
      return { ok: false, reason: 'missing',
        msg: '总部名册还没摆出来，晋升的人选暂缺，先不编人；可以走外部引进，钱一分没动。' };
    }
    var empName = typeof opts.empName === 'string' ? opts.empName.trim() : '';
    var cand = candidates.all.filter(function (c) { return c.name === empName; })[0];
    if (!cand) {
      return { ok: false, reason: 'none',
        msg: '名册里带队层级中没有「' + (empName || '未选') +
          '」这个人选，从名册真人里挑一位晋升，钱一分没动。' };
    }
    name = cand.name;
    fromDept = cand.deptName;
  } else {
    var rawName = typeof opts.name === 'string' ? opts.name.trim() : '';
    name = _ol340CleanName(rawName);
    if (!name || name !== rawName || name.length < 2 || name.length > 12) {
      return { ok: false, reason: 'name',
        msg: '引进的人名字要二到十二个字，只用汉字、字母、数字与间隔号，别带尖角引号，钱一分没动。' };
    }
    var taken = units.units.filter(function (u) { return u.leadName; })
      .map(function (u) { return u.leadName; });
    var roster = _ol340RosterRows();
    if (roster && roster.some(function (e) { return e.name === name; })) {
      return { ok: false, reason: 'name',
        msg: '「' + name + '」已经在总部名册里了，自家人走晋升那条路，钱一分没动。' };
    }
    if (taken.indexOf(name) >= 0) {
      return { ok: false, reason: 'name',
        msg: '「' + name + '」已经在带一个中心了，一人不能同时带两摊，钱一分没动。' };
    }
  }
  var cost = source === 'promote' ? ORG_LOOP_PARAMS.promoteCost : ORG_LOOP_PARAMS.externalCost;
  return _ol340Commit('appoint', pre, cost, what,
    '任命' + name + '为' + center.name + '负责人：' +
      (source === 'promote' ? '晋升交接与岗位安置' : '外部引进与入职安置'), opts,
    function (state) {
      state.appointments[center.id] = { name: name, source: source,
        fromDept: fromDept, day: pre.today };
      return { centerId: center.id, name: name, source: source,
        text: '老板' + _ol340Date(pre.today) + '任命' + name + '为' + center.name +
          '负责人（' + (source === 'promote'
            ? '由' + fromDept + '晋升' : '外部引进') + '），花了 ' +
          _ol340Money(cost) + '。这个岗位从今往后有人拍板，不再待任命。' };
    });
}

/* 定绩效目标档：稳健、进取、冲刺三档，真扣管理费，
 * 达标与否按眼下读数判定。 */
function orgLoopSetPerfTarget(opts) {
  opts = _ol340Opts(opts);
  var what = '定绩效目标';
  var pre = _ol340Precheck('perf', what);
  if (!pre.ok) return pre;
  var tier = _ol340Tier(opts.tier);
  if (!tier) {
    return { ok: false, reason: 'none',
      msg: '目标档没选对，稳健、进取、冲刺三档里挑一档，钱一分没动。' };
  }
  var perf = _ol340PerfRows();
  if (perf.overall == null) {
    return { ok: false, reason: 'missing',
      msg: '各中心这一季的读数暂缺，目标定下去也判不了达没达标，先不摆，钱一分没动。' };
  }
  var cost = ORG_LOOP_PARAMS.perfCosts[tier.id];
  var threshold = ORG_LOOP_PARAMS.perfThresholds[tier.id];
  var met = perf.overall >= threshold;
  var untilDay = pre.today + ORG_LOOP_PARAMS.perfDays - 1;
  return _ol340Commit('perf', pre, cost, what,
    '定' + _ol340QuarterTxt(pre.today) + '绩效目标为' + tier.label + '档：目标管理与考核', opts,
    function (state) {
      state.perfTarget = { tier: tier.id, day: pre.today,
        untilDay: untilDay, notified: 0 };
      return { tier: tier.id, threshold: threshold, overall: perf.overall, met: met,
        untilTxt: _ol340Date(untilDay),
        text: '老板' + _ol340Date(pre.today) + '把' + _ol340QuarterTxt(pre.today) +
          '的绩效目标定为' + tier.label + '档（' + threshold + ' 分的线），管理费花了 ' +
          _ol340Money(cost) + '，目标管到' + _ol340Date(untilDay) + '。眼下各中心 ' +
          perf.overall + ' 分，' + (met
            ? '已经够着线，各中心照这个劲头跑。'
            : '还没够着线，各中心得加把劲。') };
    });
}

/* 召开经营会议：议题三选一，决议管三十天。 */
function orgLoopHoldMeeting(opts) {
  opts = _ol340Opts(opts);
  var what = '召开经营会议';
  var pre = _ol340Precheck('meeting', what);
  if (!pre.ok) return pre;
  var topic = _ol340Topic(opts.topic);
  if (!topic) {
    return { ok: false, reason: 'none',
      msg: '议题没选对，降本、拓客、提效三选一，钱一分没动。' };
  }
  var cost = ORG_LOOP_PARAMS.meetingCost;
  var untilDay = pre.today + ORG_LOOP_PARAMS.meetingDays - 1;
  return _ol340Commit('meeting', pre, cost, what,
    '召开经营会议定「' + topic.label + '」：会务与决议督办', opts,
    function (state) {
      state.meeting = { topic: topic.id, day: pre.today,
        untilDay: untilDay, notified: 0 };
      return { topic: topic.id, untilTxt: _ol340Date(untilDay),
        text: '老板' + _ol340Date(pre.today) + '召开经营会议，议题定为「' +
          topic.label + '」：' + topic.desc + '。会务与督办花了 ' +
          _ol340Money(cost) + '，决议管到' + _ol340Date(untilDay) +
          '，散会后有人盯着落地。' };
    });
}

/* 发起内部审计：问题条数按眼下账面数，整改管三十天。 */
function orgLoopAudit(opts) {
  opts = _ol340Opts(opts);
  var what = '发起内部审计';
  var pre = _ol340Precheck('audit', what);
  if (!pre.ok) return pre;
  var findings = _ol340AuditFindings(pre.st);
  if (!findings.available) {
    return { ok: false, reason: 'missing',
      msg: '眼下账面暂缺，审计查下去也数不出问题条数，先不摆，钱一分没动。' };
  }
  var cost = ORG_LOOP_PARAMS.auditCost;
  var untilDay = pre.today + ORG_LOOP_PARAMS.auditDays - 1;
  var detail = findings.items.filter(function (i) { return i.count != null; })
    .map(function (i) { return i.label + ' ' + i.count + ' 条'; }).join('、');
  return _ol340Commit('audit', pre, cost, what,
    '发起内部审计：审计监察逐账核查与整改督办', opts,
    function (state) {
      state.audit = { day: pre.today, untilDay: untilDay,
        findings: findings.total, notified: 0 };
      return { findings: findings.total, untilTxt: _ol340Date(untilDay),
        text: '老板' + _ol340Date(pre.today) + '发起内部审计，审计监察逐账核查，花了 ' +
          _ol340Money(cost) + '。' + (findings.total > 0
            ? '查出 ' + findings.total + ' 条问题（' + detail + '），整改管到' +
              _ol340Date(untilDay) + '，一条一条改完再销账。'
            : '没查出问题（' + detail + '），账面干净，管到' +
              _ol340Date(untilDay) + '。') +
          (findings.missing.length
            ? findings.missing.join('、') + '暂缺，这轮没算进去。' : '') };
    });
}
/* 日界/懒结算：决议、整改与目标到期各提醒一次，重复调
 * 不重复记；没办过直接返回不落键。 */
function orgLoopTick(day) {
  var out = { ended: 0 };
  if (!_ol340HasState()) return out;
  var today = (day == null) ? _ol340Day()
    : Math.min(_ol340Day(), Math.round(_ol340Num(day, 0, 100000, _ol340Day())));
  var st = _ol340Ensure();
  if (!st) return out;
  var settle = function (rec, text) {
    if (rec && today > rec.untilDay && !rec.notified) {
      rec.notified = 1;
      out.ended++;
      _ol340Log(st, rec.untilDay + 1, text);
    }
  };
  if (st.meeting) settle(st.meeting, '经营会议「' +
    _ol340Topic(st.meeting.topic).label + '」的决议管到' +
    _ol340Date(st.meeting.untilDay) + '为止，这一轮落地先告一段落，老板可以再开一场定新议题。');
  if (st.audit) settle(st.audit, '内部审计的整改管到' +
    _ol340Date(st.audit.untilDay) + '为止，查出的问题这一轮先销账，老板可以再查一轮。');
  if (st.perfTarget) settle(st.perfTarget, _ol340Tier(st.perfTarget.tier).label +
    '档绩效目标管到' + _ol340Date(st.perfTarget.untilDay) +
    '为止，这一季的账先结到这里，老板可以再定下一档。');
  return out;
}

/* ---------- 界面：总部总览一张卡，老板亲手转组织 ---------- */
function _ol340Line(text) {
  return '<div style="font-size:11.5px;font-weight:700;line-height:1.8">' +
    _ol340Esc(text) + '</div>';
}
function _ol340MutLine(text) {
  return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">' +
    _ol340Esc(text) + '</div>';
}
function orgLoopCardHTML() {
  orgLoopTick();
  var v = orgLoopView();
  var msg = _ol340Msg;
  _ol340Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var fieldStyle = 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);background:transparent;color:inherit;font-weight:700';
  var boxStyle = 'border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)';
  var dis = function (cd) { return cd.canAct ? '' : ' disabled'; };
  var pct = Math.round(Math.abs(v.delta) * 10000) / 100;
  var deltaLine = v.delta > 0
    ? '● 眼下组织转得顺，各中心办事约快 ' + pct + '%。'
    : v.delta < 0
      ? '▲ 眼下目标定得够不着，人心有点紧，各中心办事约慢 ' + pct + '%。'
      : '各中心办事如常，任命、目标、会议与审计都还没办，或者好处正好抵平。';
  /* 任命 */
  var candOpts = v.candidates.map(function (c) {
    return '<option value="' + _ol340Esc(c.name) + '">' + _ol340Esc(c.name) +
      '（' + _ol340Esc(c.deptName) + ' · ' + _ol340Esc(c.level) +
      (c.ability != null ? ' · 本事 ' + c.ability + ' 分' : '') + '）</option>';
  }).join('');
  var appointBody;
  if (!v.execAvailable) {
    appointBody = _ol340Line('○ 高管账暂缺，谁在任、哪个岗位空着先看不清，不编人。');
  } else if (!v.vacant.length) {
    appointBody = v.units.map(function (u) { return _ol340Line(u.note); }).join('') +
      _ol340Line('● 十二个单元的负责人齐了，事事有人拍板。');
  } else {
    appointBody = v.units.map(function (u) { return _ol340Line(u.note); }).join('') +
      v.vacant.map(function (u) {
        return '<div style="margin-top:6px"><div style="font-size:12.5px;font-weight:800">' +
          '给' + _ol340Esc(u.name) + '任命负责人</div>' +
          (v.rosterAvailable
            ? '<div><select id="ol340Cand-' + u.id + '" style="' + fieldStyle +
              '" aria-label="晋升人选">' + candOpts + '</select>' +
              '<button class="actBtn" data-orgloop-promote="' + u.id + '" style="' +
              btnStyle + '"' + dis(v.cooldowns.appoint) + '>晋升任命 · 花 ' +
              _ol340Money(v.costs.promote) + '</button></div>'
            : _ol340MutLine('总部名册还没摆出来，晋升人选暂缺，可以走外部引进。')) +
          '<div><input id="ol340Ext-' + u.id + '" type="text" maxlength="12" ' +
          'placeholder="引进的人名字" style="' + fieldStyle +
          'min-width:180px" aria-label="引进的人名字">' +
          '<button class="actBtn" data-orgloop-external="' + u.id + '" style="' +
          btnStyle + '"' + dis(v.cooldowns.appoint) + '>外部引进 · 花 ' +
          _ol340Money(v.costs.external) + '</button></div></div>';
      }).join('');
  }
  /* 绩效 */
  var perfBody = _ol340MutLine(v.quarterTxt + '各中心的样子：' +
      (v.perf.overall == null ? '读数暂缺，先不摆分。'
        : '十二个单元里 ' + v.perf.scoredCount + ' 个有读数，平均 ' + v.perf.overall + ' 分。')) +
    v.perf.centers.map(function (c) { return _ol340Line(c.note); }).join('') +
    (v.perfTarget ? _ol340Line(v.perfTarget.note) : _ol340MutLine('这一季的目标档还没定。')) +
    '<div>' + v.perfTiers.map(function (t) {
      return '<button class="actBtn" data-orgloop-perf="' + t.id + '" style="' +
        btnStyle + '"' + dis(v.cooldowns.perf) + '>定' + t.label + '档（' +
        t.threshold + ' 分的线）· 管理费 ' + _ol340Money(t.cost) + '</button>';
    }).join('') + '</div>';
  /* 会议 */
  var meetingBody = (v.meeting ? _ol340Line(v.meeting.note)
      : _ol340MutLine('还没召开经营会议，议题三选一，决议管三十天。')) +
    '<div>' + v.topics.map(function (t) {
      return '<button class="actBtn" data-orgloop-meeting="' + t.id + '" style="' +
        btnStyle + '"' + dis(v.cooldowns.meeting) + '>开会定「' + t.label +
        '」· 花 ' + _ol340Money(t.cost) + '</button>';
    }).join('') + '</div>' +
    v.topics.map(function (t) {
      return _ol340MutLine('「' + t.label + '」：' + t.desc + '。');
    }).join('');
  /* 审计 */
  var auditBody = (v.audit ? _ol340Line(v.audit.note)
      : _ol340MutLine('还没发起内部审计，整改管三十天。')) +
    _ol340Line('眼下账面先数一遍：' + v.findingsPreview.items.map(function (i) {
      return i.label + ' ' + (i.count == null ? '暂缺' : i.count + ' 条');
    }).join('、') + '，合计 ' + v.findingsPreview.total + ' 条。') +
    '<div><button class="actBtn" data-orgloop-audit="1" style="' + btnStyle + '"' +
    dis(v.cooldowns.audit) + '>发起内部审计 · 花 ' + _ol340Money(v.costs.audit) +
    '</button></div>';
  var coolLines = [
    ['任命', v.cooldowns.appoint], ['定绩效目标', v.cooldowns.perf],
    ['经营会议', v.cooldowns.meeting], ['内部审计', v.cooldowns.audit],
  ].filter(function (x) { return !x[1].canAct; })
    .map(function (x) {
      return _ol340Line('▲ ' + x[0] + '刚办过，' + x[1].nextTxt + '之后再办。');
    }).join('');
  var logRows = v.log.map(function (x) {
    return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
      _ol340Esc(_ol340Date(x.day)) + ' ' + _ol340Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="orgLoopCard" style="margin-bottom:12px"><h4>组织闭环</h4>' +
    '<div class="cpNote" style="margin:6px 0">空着的岗位老板亲手补上人，这一季的目标老板亲手定档，' +
    '经营会议老板亲手召开定议题，内部审计老板亲手发起查账整改。' +
    '每办一件真花钱，各有间隔，办成了各中心办事才利索。</div>' +
    (msg ? '<div role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">' + _ol340Esc(msg) + '</div>' : '') +
    _ol340MutLine('眼下是' + v.dateTxt + '。') +
    _ol340Line(deltaLine) + coolLines +
    '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">任命补岗</div>' +
    appointBody + '</div>' +
    '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">本季绩效</div>' +
    perfBody + '</div>' +
    '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">经营会议</div>' +
    meetingBody + '</div>' +
    '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">内部审计</div>' +
    auditBody + '</div>' +
    (logRows ? '<div style="margin-top:9px">' + logRows + '</div>' : '') +
    '</div>';
}
function _ol340Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function orgLoopBind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var val = function (sel) {
    var el = box.querySelector ? box.querySelector(sel) : null;
    return el ? el.value : '';
  };
  var run = function (fn, opts) {
    var r = fn(opts);
    if (r && r.needFounderConfirm && _ol340Confirm(r.msg + '\n确认要办吗？')) {
      opts.founderConfirmed = true;
      r = fn(opts);
    }
    if (r && !r.ok && r.msg) _ol340Msg = r.msg;
    if (typeof redraw === 'function') redraw();
  };
  box.querySelectorAll('[data-orgloop-promote]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var centerId = btn.getAttribute('data-orgloop-promote');
      run(orgLoopAppoint, { centerId: centerId, source: 'promote',
        empName: val('#ol340Cand-' + centerId) });
    });
  });
  box.querySelectorAll('[data-orgloop-external]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var centerId = btn.getAttribute('data-orgloop-external');
      run(orgLoopAppoint, { centerId: centerId, source: 'external',
        name: val('#ol340Ext-' + centerId) });
    });
  });
  box.querySelectorAll('[data-orgloop-perf]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      run(orgLoopSetPerfTarget, { tier: btn.getAttribute('data-orgloop-perf') });
    });
  });
  box.querySelectorAll('[data-orgloop-meeting]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      run(orgLoopHoldMeeting, { topic: btn.getAttribute('data-orgloop-meeting') });
    });
  });
  box.querySelectorAll('[data-orgloop-audit]').forEach(function (btn) {
    btn.addEventListener('click', function () { run(orgLoopAudit, {}); });
  });
}
function orgLoopMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="orgLoopBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#orgLoopBox');
  if (!box) return;
  var draw = function () { box.innerHTML = orgLoopCardHTML(); orgLoopBind(box, draw); };
  draw();
}
