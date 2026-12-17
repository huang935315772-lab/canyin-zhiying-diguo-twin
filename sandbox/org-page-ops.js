/* ================= 集团组织 · 集团组织管理页（sandbox/org-page-ops.js）v3.38 =================
 * 组织路线第五小步：把前面四步摆到一处，总部总览一张
 * 「集团组织管理」卡，十个板块页签切换——架构、名册、
 * 高管团队、部门、区域、人事审批、绩效、组织成本、
 * 企业决策、组织分析。十个板块全部只读现有账：架构与
 * 部门读中心归位那本账（十二个单元、股东会、董事会、
 * 董事长与 CEO 分工），高管读高管团队那本账，区域读
 * 六大区那本账，组织成本读总部编制那本账，名册与绩效
 * 读总部名册本人那一行，人事审批读审批账里人力相关的
 * 单子。读不到的明说暂缺，不编人、不编数；不另记账、
 * 不双计——区域经理与督导的工资已经算在总部名册工资
 * 里，组织成本板块只单列看、不再加进总数。看卡、切页
 * 签、读快照都不落键、不动钱，也不替别的账摆名册、
 * 摆审批单。
 * 组织分析给三组按眼下账面折算的读数（只摆数、不进
 * 账）：管理跨度（一名带队的人平均带几位同事、督导一
 * 人管几家店）、层级（股东会到门店一共几层、哪层还
 * 空着）、人效（每位总部同事撑几家店、每家店摊多少
 * 组织成本、本月营收摊到每位总部同事多少，营收账读
 * 不到就明说暂缺）。
 * 老板亲手能办一件事：发起组织盘点。人力与审计两中心
 * 逐岗核对谁管什么、哪岗空着、哪片吃紧，真扣盘点的
 * 钱，盘点当天的家底（空缺中心、吃紧大区、编制缺口
 * 或冗余、待批的人事单）记进台账；盘点之后六十天，
 * 各中心职责对齐、扯皮少了，办事约快百分之零点六。
 * 后果只经部门办事速度一处出口 orgPageSpeedFactor(中
 * 心)：它先读既有那一截（总部编制合并后的 orgStaff-
 * SpeedFactor，里面已含区域与高管那截；不在场依次退
 * 读区域合并、高管那一截；都不在场为一），再乘盘点
 * 这一截，合并压在正负百分之五之内，与总部编制同一
 * 合并口径。集成若保留原调用，改加 orgPageSpeedClaim
 * (中心) 这一笔差额认领也行——两条路只走一条，不要
 * 既换出口又加差额，免得同一截快两遍。没盘过这一截
 * 恒为零，开局恒为一。盘点九十天内只办一次，防反复
 * 盘点刷好处；钱只经 GAME.mut.money.spend 真扣（进人
 * 力账），过大额聚合门；被拦、现金不够、冷却没到、
 * 家底读不到，一分不动、不落键。状态挂
 * GAME.state.cross.orgpage338（随全量克隆进存档，格式
 * 仍为 1），懒种子：第一次真盘成才建；台账记年月日
 * 并经 feedAdd 挂进公司动态。文案只写游戏世界里的事
 * （谁管什么、哪岗空着、花多少钱管到哪天），日期一
 * 律年月日；状态带字带形（●在任、▲待任命、■吃紧、
 * ○未开拓），不只靠颜色；按钮不小于四十四像素。
 * 集成（集成组）接线点：
 *   - 本文件排在 org-staff-ops.js 之后拼入（读它那一截
 *     时全守卫，先后不致命，但按此序最稳）。
 *   - 办事耗时只改一处口径：talent.js 里两处
 *     orgStaffSpeedFactor(d.id) 调用换成
 *     orgPageSpeedFactor(d.id)（它内部已含编制、区域与
 *     高管那几截，不要再乘一遍、不要再叠一层封顶）；
 *     或保留原调用、另加 orgPageSpeedClaim(d.id) 差额，
 *     二选一，不要两条路都走。
 *   - 总部总览挂 orgPageMount(el) 一行（页签与盘点按钮
 *     事件在挂载里绑好；挂载插在容器最前，想让这张总
 *     览卡压在组织几张卡最上面，就排在 orgStaffMount
 *     之后调用）；或自摆 orgPageCardHTML() 后调
 *     orgPageBind(box, 重画函数)。
 *   - 日界调 orgPageTick(day) 一行（盘点到期提醒，不调
 *     也不丢账，打开卡片会懒结算）；读档后调
 *     orgPageRestore(存档里的 cross.orgpage338，旧档传
 *     undefined) 清洗残留、防串档。
 * 入口：orgPageView() 一屏读数（十板块）、orgPageAudit
 * (opts) 发起组织盘点、orgPageDelta() 盘点这一截、
 * orgPageSpeedFactor(中心) 办事快慢单一出口、
 * orgPageSpeedClaim(中心) 差额认领、orgPageSelectTab
 * (板块) 切页签（只记在眼前，不落键）。 */
var ORG_PAGE_PARAMS = {
  auditCost: 15000,          /* 人力与审计逐岗核对的盘点费用，真扣 */
  auditDays: 60,             /* 盘点之后职责对齐，管六十天 */
  auditCooldownDays: 90,     /* 盘点九十天内只办一次 */
  auditGain: 0.006,          /* 盘点这一截：各中心办事约快百分之零点六 */
  combinedFloor: 0.95,       /* 与编制区域高管那几截合并后压在正负百分之五内 */
  combinedCap: 1.05,
  logCap: 40,
};
var ORG_PAGE_TABS = [
  { id: 'arch', label: '架构' },
  { id: 'roster', label: '名册' },
  { id: 'exec', label: '高管团队' },
  { id: 'dept', label: '部门' },
  { id: 'region', label: '区域' },
  { id: 'appr', label: '人事审批' },
  { id: 'perf', label: '绩效' },
  { id: 'cost', label: '组织成本' },
  { id: 'decision', label: '企业决策' },
  { id: 'analysis', label: '组织分析' },
];
var _op338Msg = '';
var _op338Tab = 'arch';

function _op338Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _op338Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _op338Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _op338Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _op338Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _op338Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _op338Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _op338Round(v, digits) {
  var p = Math.pow(10, digits || 0);
  return Math.round(v * p) / p;
}
/* 读别家账一律守卫：读不到、读坏了都当暂缺，不拖垮整卡。 */
function _op338Read(fn) {
  try {
    if (typeof fn !== 'function') return null;
    var v = fn();
    return (v && typeof v === 'object') ? v : null;
  } catch (e) { return null; }
}
function _op338Align() {
  return _op338Read(typeof orgAlignView === 'function' ? orgAlignView : null);
}
function _op338Exec() {
  return _op338Read(typeof orgExecView === 'function' ? orgExecView : null);
}
function _op338Region() {
  return _op338Read(typeof orgRegionView === 'function' ? orgRegionView : null);
}
function _op338Staff() {
  return _op338Read(typeof orgStaffView === 'function' ? orgStaffView : null);
}
function _op338DeptName(id) {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === id && DEPTS[i].name) return String(DEPTS[i].name).slice(0, 20);
      }
    }
  } catch (e) {}
  return String(id || '未分中心').slice(0, 20);
}

/* ---------- 名册与绩效：只读总部名册本人那一行 ---------- */
/* 名册还没摆出来时人数退读编制账那边的读数、姓名明说
 * 暂缺；绩效没有名册就不摆，不编分。绝不替名册摆人。 */
var _op338ManagerLevels = ['总监', '副总监', '办公室副主任', '经理', '主管'];
function _op338Roster(staff) {
  var rows = null;
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP) && EMP.length) {
      rows = EMP.slice(0, 100000).filter(function (e) {
        return e && typeof e === 'object' &&
          (!e.status || e.status === '在职' || e.status === '试用期');
      });
      if (!rows.length) rows = null;
    }
  } catch (e) { rows = null; }
  if (!rows) {
    return {
      available: false, rosterMissing: true,
      headcount: staff ? staff.effective : null,
      rosterHeadcount: staff ? staff.rosterHeadcount : null,
      byDept: staff && Array.isArray(staff.centers) ? staff.centers : [],
      byLevel: [], probation: null, managers: null, sample: [],
      note: '总部名册还没摆出来，姓名与绩效暂缺；人数读岗位编制账，先不编人。',
    };
  }
  var byDeptMap = Object.create(null), byLevelMap = Object.create(null);
  var probation = 0, managers = 0;
  rows.forEach(function (e) {
    var dept = (typeof e.dept === 'string' && e.dept) ? e.dept.slice(0, 20) : '未分中心';
    byDeptMap[dept] = (byDeptMap[dept] || 0) + 1;
    var level = (typeof e.level === 'string' && e.level) ? e.level.slice(0, 20) : '未定级';
    byLevelMap[level] = (byLevelMap[level] || 0) + 1;
    if (e.status === '试用期') probation++;
    if (_op338ManagerLevels.indexOf(level) >= 0) managers++;
  });
  var byDept = Object.keys(byDeptMap).map(function (id) {
    return { id: id, name: _op338DeptName(id), headcount: byDeptMap[id] };
  }).sort(function (a, b) { return b.headcount - a.headcount; });
  var byLevel = Object.keys(byLevelMap).map(function (level) {
    return { level: level, headcount: byLevelMap[level] };
  }).sort(function (a, b) { return b.headcount - a.headcount; });
  var sample = rows.slice(0, 8).map(function (e) {
    return {
      name: e.name ? String(e.name).slice(0, 20) : '姓名暂缺',
      deptName: _op338DeptName(e.dept),
      pos: e.pos ? String(e.pos).slice(0, 30) : '岗位暂缺',
      level: e.level ? String(e.level).slice(0, 20) : '未定级',
      status: e.status ? String(e.status).slice(0, 10) : '在职',
    };
  });
  return {
    available: true, rosterMissing: false,
    headcount: staff && staff.effective != null ? staff.effective : rows.length,
    rosterHeadcount: rows.length,
    byDept: byDept, byLevel: byLevel,
    probation: probation, managers: managers, sample: sample,
    note: '名册在岗 ' + rows.length + ' 人（在职与试用期，离职的不算）' +
      (probation ? '，其中试用期 ' + probation + ' 人' : '') + '。',
  };
}
function _op338Perf() {
  var rows = null;
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP) && EMP.length) {
      rows = EMP.slice(0, 100000).filter(function (e) {
        return e && typeof e === 'object' &&
          (!e.status || e.status === '在职' || e.status === '试用期') &&
          typeof e.perf === 'number' && isFinite(e.perf);
      });
      if (!rows.length) rows = null;
    }
  } catch (e) { rows = null; }
  if (!rows) {
    return { available: false, counted: 0, avg: null, high: null, mid: null, low: null,
      byDept: [], note: '绩效暂缺：名册还没摆出来，谁干得怎么样先不摆，不编分。' };
  }
  var sum = 0, high = 0, mid = 0, low = 0;
  var deptMap = Object.create(null);
  rows.forEach(function (e) {
    var p = Math.max(0, Math.min(100, e.perf));
    sum += p;
    if (p >= 85) high++; else if (p >= 70) mid++; else low++;
    var dept = (typeof e.dept === 'string' && e.dept) ? e.dept.slice(0, 20) : '未分中心';
    if (!deptMap[dept]) deptMap[dept] = { n: 0, sum: 0 };
    deptMap[dept].n++; deptMap[dept].sum += p;
  });
  var byDept = Object.keys(deptMap).map(function (id) {
    return { id: id, name: _op338DeptName(id), headcount: deptMap[id].n,
      avg: _op338Round(deptMap[id].sum / deptMap[id].n, 1) };
  }).sort(function (a, b) { return b.avg - a.avg; });
  var avg = _op338Round(sum / rows.length, 1);
  return {
    available: true, counted: rows.length, avg: avg,
    high: high, mid: mid, low: low, byDept: byDept,
    note: '总部 ' + rows.length + ' 人有绩效分，平均 ' + avg + ' 分：八十五分以上 ' +
      high + ' 人、七十到八十四分 ' + mid + ' 人、七十分以下 ' + low +
      ' 人。分低的人先带一带，带不动再谈去留。',
  };
}

/* ---------- 人事审批：只读审批账里人力相关的单子 ---------- */
/* 审批账还没摆出来就明说暂缺，绝不替它摆单子。 */
var _op338HrTypes = ['招聘申请', '薪资调整', '组织调整'];
function _op338Approvals() {
  var list = null;
  try {
    if (typeof APPR !== 'undefined' && Array.isArray(APPR)) list = APPR;
  } catch (e) { list = null; }
  if (!list) {
    return { available: false, total: null, pending: null, pendingHr: null,
      pendingMajor: null, rows: [],
      note: '人事审批暂缺：审批账还没摆出来，待批的单子先不摆，不编单。' };
  }
  var clean = list.slice(0, 100000).filter(function (a) {
    return a && typeof a === 'object';
  });
  var isHr = function (a) {
    return _op338HrTypes.indexOf(a.type) >= 0 || a.dept === '人力资源中心';
  };
  var pending = clean.filter(function (a) { return a.status === '待审批'; });
  var pendingHr = pending.filter(isHr);
  var pendingMajor = pending.filter(function (a) {
    return a.type === '重大投资' || a.type === '组织调整';
  });
  var rows = pendingHr.concat(pending.filter(function (a) { return !isHr(a); }))
    .slice(0, 6).map(function (a) {
      return {
        no: a.no ? String(a.no).slice(0, 30) : '',
        type: a.type ? String(a.type).slice(0, 20) : '审批',
        dept: a.dept ? String(a.dept).slice(0, 20) : '部门暂缺',
        applicant: a.applicant ? String(a.applicant).slice(0, 20) : '申请人暂缺',
        title: a.title ? String(a.title).slice(0, 60) : '事项暂缺',
        amount: (typeof a.amount === 'number' && isFinite(a.amount) && a.amount > 0)
          ? Math.round(Math.min(1000000000, a.amount)) : 0,
        status: a.status ? String(a.status).slice(0, 10) : '待审批',
        hr: isHr(a),
      };
    });
  return {
    available: true, total: clean.length,
    pending: pending.length, pendingHr: pendingHr.length,
    pendingMajor: pendingMajor.length, rows: rows,
    note: '审批账里一共 ' + clean.length + ' 张单，待审批 ' + pending.length +
      ' 张，其中人事相关的 ' + pendingHr.length + ' 张（招聘、薪资调整、组织调整与人力中心递的单）。' +
      '批不批去审批中心办，这里只摆着看。',
  };
}

/* ---------- 本月营收（人效折算用，读不到明说暂缺） ---------- */
function _op338MonthRevenue() {
  try {
    if (typeof finMonthPL !== 'function' || typeof finYmOfDay !== 'function') return null;
    var ym = finYmOfDay(_op338Day());
    if (!ym || typeof ym !== 'string') return null;
    var pl = finMonthPL(+ym.split('-')[0], ym);
    if (!pl || typeof pl.revC !== 'number' || !isFinite(pl.revC) || pl.revC <= 0) return null;
    return { ym: ym, revenue: Math.round(pl.revC / 100), days: pl.days || null };
  } catch (e) { return null; }
}

/* ---------- 状态：挂 cross.orgpage338，懒种子、坏档清洗 ---------- */
function _op338HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orgpage338 && typeof GAME.state.cross.orgpage338 === 'object' && !Array.isArray(GAME.state.cross.orgpage338)); } catch (e) { return false; }
}
function _op338Blank() {
  return { v: 1, lastAuditDay: null, audit: null,
    stats: { audits: 0, spentTotal: 0 }, log: [] };
}
function _op338CleanFindings(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var names = function (v) {
    return (Array.isArray(v) ? v : []).slice(0, 12)
      .filter(function (x) { return typeof x === 'string' && x; })
      .map(function (x) { return x.slice(0, 20); });
  };
  return {
    vacantCenters: names(raw.vacantCenters),
    tightRegions: names(raw.tightRegions),
    staffingStatus: (typeof raw.staffingStatus === 'string' && raw.staffingStatus)
      ? raw.staffingStatus.slice(0, 10) : '暂缺',
    gap: Math.round(_op338Num(raw.gap, 0, 100000, 0)),
    redundant: Math.round(_op338Num(raw.redundant, 0, 100000, 0)),
    pendingHr: (raw.pendingHr == null) ? null
      : Math.round(_op338Num(raw.pendingHr, 0, 100000, 0)),
    headcount: (raw.headcount == null) ? null
      : Math.round(_op338Num(raw.headcount, 0, 100000, 0)),
    stores: (raw.stores == null) ? null
      : Math.round(_op338Num(raw.stores, 0, 100000, 0)),
  };
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进
 * 来；盘点起止不许拖到天荒地老（一次至多六十天、管到
 * 不晚于今天之后六十天），台账与统计截断封顶。 */
function _op338Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _op338Day();
  var out = _op338Blank();
  out.lastAuditDay = (st.lastAuditDay == null || !isFinite(+st.lastAuditDay)) ? null
    : Math.min(today, Math.round(_op338Num(st.lastAuditDay, 0, 100000, 0)));
  var au = (st.audit && typeof st.audit === 'object' && !Array.isArray(st.audit)) ? st.audit : null;
  /* 没真花过盘点费的盘点不认：坏档自报一轮不白给办事好处 */
  if (au && isFinite(+au.startDay) && +au.startDay >= 1 && isFinite(+au.untilDay)
      && +au.cost >= ORG_PAGE_PARAMS.auditCost) {
    var startDay = Math.min(today, Math.round(_op338Num(au.startDay, 0, 100000, 0)));
    var untilDay = Math.round(_op338Num(au.untilDay, startDay,
      Math.min(startDay + ORG_PAGE_PARAMS.auditDays - 1,
        today + ORG_PAGE_PARAMS.auditDays - 1), startDay));
    out.audit = {
      startDay: startDay, untilDay: untilDay,
      cost: Math.round(_op338Num(au.cost, 0, 1000000, 0)),
      notified: au.notified ? 1 : 0,
      findings: _op338CleanFindings(au.findings),
    };
    if (out.lastAuditDay == null) out.lastAuditDay = startDay;
  }
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    audits: Math.round(_op338Num(stats.audits, 0, 100000, 0)),
    spentTotal: Math.round(_op338Num(stats.spentTotal, 0, 100000000, 0)),
  };
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, ORG_PAGE_PARAMS.logCap)
    .map(function (x) { return { day: Math.round(_op338Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _op338Peek() {
  if (!_op338HasState()) return null;
  try { return _op338Clean(JSON.parse(JSON.stringify(GAME.state.cross.orgpage338))); } catch (e) { return null; }
}
function _op338Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_op338HasState()) GAME.state.cross.orgpage338 = _op338Blank();
  var cleaned = _op338Clean(GAME.state.cross.orgpage338);
  GAME.state.cross.orgpage338 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 orgpage338，旧档传
 * undefined 删掉残留，上一局卡上的话与页签不带进这一局。 */
function orgPageRestore(saved) {
  if (arguments.length === 0) return _op338Peek();
  _op338Msg = '';
  _op338Tab = 'arch';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _op338Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.orgpage338 = cleaned;
  else delete GAME.state.cross.orgpage338;
  return _op338Peek();
}
function _op338Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORG_PAGE_PARAMS.logCap) st.log.length = ORG_PAGE_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', '创始人', text, '组织'); } catch (e) {}
}
function _op338Spend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'orgpage338', id: 'hq' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _op338Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _op338Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _op338GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _op338GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 一屏读数：十板块只读现有账（不落键） ---------- */
function orgPageView() {
  var today = _op338Day();
  var st = _op338Peek();
  var align = _op338Align();
  var exec = _op338Exec();
  var region = _op338Region();
  var staff = _op338Staff();
  var roster = _op338Roster(staff);
  var perf = _op338Perf();
  var approvals = _op338Approvals();
  var centers = align && Array.isArray(align.centers) ? align.centers : [];
  var execs = exec && Array.isArray(exec.execs) ? exec.execs : [];
  var seated = execs.filter(function (e) { return e && !e.vacant && e.name; });
  var vacant = execs.filter(function (e) { return e && (e.vacant || !e.name); });
  var regions = region && Array.isArray(region.regions) ? region.regions : [];
  var regionTotals = region && region.totals && typeof region.totals === 'object'
    ? region.totals : null;
  var auditActive = !!(st && st.audit && today >= st.audit.startDay && today <= st.audit.untilDay);
  var nextDay = (st && st.lastAuditDay != null &&
    today - st.lastAuditDay < ORG_PAGE_PARAMS.auditCooldownDays)
    ? st.lastAuditDay + ORG_PAGE_PARAMS.auditCooldownDays : null;

  /* 组织分析：管理跨度、层级、人效，按眼下账面折算。 */
  var span = null;
  if (roster.available && roster.managers > 0 && roster.rosterHeadcount > roster.managers) {
    span = _op338Round((roster.rosterHeadcount - roster.managers) / roster.managers, 1);
  }
  var supSpan = null;
  var openedRegions = regions.filter(function (r) { return r && r.opened; });
  var supStores = 0, supHeads = 0;
  openedRegions.forEach(function (r) {
    var sup = r.supervisors && typeof r.supervisors === 'object' ? r.supervisors : null;
    if (sup && sup.onDuty > 0 && typeof r.storeCount === 'number') {
      supStores += r.storeCount; supHeads += sup.onDuty;
    }
  });
  if (supHeads > 0) supSpan = _op338Round(supStores / supHeads, 1);
  var shareholders = align && align.shareholders ? align.shareholders : null;
  var board = shareholders && shareholders.board ? shareholders.board : null;
  var cityWaiting = openedRegions.some(function (r) {
    return r.cityManagers && r.cityManagers.status === '待任命';
  });
  var layers = [
    { name: '股东会', status: shareholders && shareholders.available ? '● 在' : '▲ 持股账暂缺',
      present: !!(shareholders && shareholders.available) },
    { name: '董事会', status: board && board.established ? '● 已立' : '○ 还没立',
      present: !!(board && board.established) },
    { name: '董事长与 CEO', status: '● 创始人兼着', present: true },
    { name: '总裁办公室与各中心', status: centers.length
        ? '● ' + centers.length + ' 个单元，' + seated.length + ' 位负责人在任'
        : '▲ 暂缺', present: centers.length > 0 },
    { name: '区域事业部', status: regions.length
        ? '● 已开拓 ' + openedRegions.length + ' / ' + regions.length + ' 个大区'
        : '▲ 暂缺', present: openedRegions.length > 0 },
    { name: '城市经理', status: !openedRegions.length ? '○ 还没开拓'
        : cityWaiting ? '▲ 待任命，眼下区域经理直带督导' : '● 有人带',
      present: openedRegions.length > 0 && !cityWaiting },
    { name: '督导', status: supHeads > 0 ? '● ' + supHeads + ' 名在巡店' : '▲ 暂缺',
      present: supHeads > 0 },
    { name: '店长与门店', status: staff && staff.stores != null
        ? '● ' + staff.stores + ' 家店' : '▲ 门店数暂缺',
      present: !!(staff && staff.stores > 0) },
  ];
  var layersPresent = layers.filter(function (l) { return l.present; }).length;
  var effective = staff ? staff.effective : roster.headcount;
  var stores = staff ? staff.stores : null;
  var costTotal = staff && staff.cost ? staff.cost.total : null;
  var monthRev = _op338MonthRevenue();
  var efficiency = {
    storesPerHq: (stores != null && effective > 0)
      ? _op338Round(stores / effective, 2) : null,
    hqPerStore: (stores > 0 && effective != null)
      ? _op338Round(effective / stores, 1) : null,
    costPerStore: (costTotal != null && stores > 0)
      ? Math.round(costTotal / stores) : null,
    revenuePerHq: (monthRev && effective > 0)
      ? Math.round(monthRev.revenue / effective) : null,
    costSharePct: (monthRev && costTotal != null && monthRev.revenue > 0)
      ? _op338Round(costTotal / monthRev.revenue * 100, 1) : null,
    monthRevenue: monthRev ? monthRev.revenue : null,
    monthYm: monthRev ? monthRev.ym : null,
  };

  return {
    today: today, dateTxt: _op338Date(today), engaged: !!st,
    tabs: ORG_PAGE_TABS.map(function (t) { return { id: t.id, label: t.label }; }),
    sections: {
      arch: {
        available: !!align, centers: centers.length,
        seated: seated.length, vacant: vacant.length,
        shareholders: shareholders, roles: align ? align.roles : null,
        note: align
          ? '股东会定方向、董事会把关，董事长管治理、CEO 管经营，往下是总裁办公室与各中心，再到区域与门店。'
          : '组织架构暂缺：各中心归位那本账眼下读不到，先不摆，不编。',
      },
      roster: roster,
      exec: {
        available: !!exec, execs: execs,
        seated: seated.length, vacant: vacant.length,
        vacantNames: vacant.map(function (e) { return String(e.centerName || '有中心').slice(0, 20); }),
        note: exec
          ? seated.length + ' 位负责人在任' +
            (vacant.length ? '，' + vacant.map(function (e) {
              return String(e.centerName || '有中心').slice(0, 20);
            }).join('、') + '待任命。' : '，负责人齐了。') +
            '调风格、送培训去「高管团队」卡办。'
          : '高管团队暂缺：负责人那本账眼下读不到，先不摆，不编人。',
      },
      dept: {
        available: centers.length > 0, centers: centers,
        countedHc: align ? align.countedHc : null,
        countedBudgetWan: align ? align.countedBudgetWan : null,
        totalHc: align ? align.totalHc : null,
        totalBudgetWan: align ? align.totalBudgetWan : null,
        note: centers.length
          ? '十二个单元的负责人、编制与月预算只读各中心原账，下属职能随原中心摆出、不另记一本。'
          : '部门暂缺：各中心原账眼下读不到，先不摆，不编数。',
      },
      region: {
        available: !!region, regions: regions, totals: regionTotals,
        note: region ? region.note
          : '区域暂缺：六大区那本账眼下读不到，先不摆，不硬分。',
      },
      appr: approvals,
      perf: perf,
      cost: {
        available: !!staff, staff: staff,
        regionCostTotal: regionTotals ? regionTotals.costTotal : null,
        note: staff
          ? '组织成本只读原账折算摆数、不另记账：工资、奖金、社保公积金与管理费。' +
            '区域经理与督导的工资已经算在总部名册工资里，区域那截只单列看、不再加进总数，免得同一笔钱算两遍。'
          : '组织成本暂缺：总部编制那本账眼下读不到，先不摆，不编数。',
      },
      decision: {
        boardEstablished: !!(board && board.established),
        board: board,
        roles: align ? align.roles : null,
        pendingMajor: approvals.pendingMajor,
        pending: approvals.pending,
        lastAuditTxt: st && st.lastAuditDay != null ? _op338Date(st.lastAuditDay) : null,
        note: (board && board.established
          ? '重大投资、收购、分红与高管任免先上董事会表决，预算内的日常经营 CEO 拍板就办。'
          : '董事会还没立起来，眼下大事仍由老板拍板；日常经营 CEO 拍板就办，不用事事等开会。') +
          (approvals.available
            ? '眼下待审批 ' + approvals.pending + ' 张单，其中重大事项 ' +
              approvals.pendingMajor + ' 张。'
            : '待批的单子暂缺，审批账摆出来再看。'),
      },
      analysis: {
        span: span, managers: roster.managers,
        rosterHeadcount: roster.rosterHeadcount,
        supervisorSpan: supSpan, supervisors: supHeads || null,
        layers: layers, layersPresent: layersPresent, layersTotal: layers.length,
        efficiency: efficiency, effective: effective, stores: stores,
        vacantRatePct: execs.length
          ? _op338Round(vacant.length / execs.length * 100, 1) : null,
        staffingStatus: staff ? staff.status : '暂缺',
        note: '管理跨度、层级与人效都按眼下账面折算，只摆数、不进账：跨度太宽带不过来，层级空着事就没人接，人效看每位总部同事撑得起多少家店。',
      },
    },
    audit: {
      active: auditActive,
      cost: ORG_PAGE_PARAMS.auditCost,
      days: ORG_PAGE_PARAMS.auditDays,
      startTxt: st && st.audit ? _op338Date(st.audit.startDay) : null,
      untilTxt: st && st.audit ? _op338Date(st.audit.untilDay) : null,
      daysLeft: auditActive ? st.audit.untilDay - today : 0,
      findings: st && st.audit ? st.audit.findings : null,
      lastAuditTxt: st && st.lastAuditDay != null ? _op338Date(st.lastAuditDay) : null,
      nextTxt: nextDay != null ? _op338Date(nextDay) : '',
      canAudit: nextDay == null,
    },
    stats: st ? st.stats : { audits: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function orgPageKpis() {
  var v = orgPageView();
  var a = v.sections.analysis;
  return [
    ['集团组织', v.sections.exec.available
      ? v.sections.exec.seated + ' 位负责人在任' : '暂缺',
      v.sections.exec.vacant ? v.sections.exec.vacant + ' 个中心待任命' : '负责人齐了'],
    ['总部编制', a.effective == null ? '暂缺' : a.effective + ' 人',
      '编制' + a.staffingStatus + (a.stores == null ? ' · 门店数暂缺' : ' · 门店 ' + a.stores + ' 家')],
    ['管理跨度', a.span == null ? '暂缺' : '一人带 ' + a.span + ' 人',
      a.supervisorSpan == null ? '督导跨度暂缺' : '一名督导管 ' + a.supervisorSpan + ' 家店'],
    ['组织盘点', v.audit.active ? '盘点管到' + v.audit.untilTxt
      : v.audit.nextTxt ? v.audit.nextTxt + '之后可再盘' : '随时可盘',
      '人力与审计逐岗核对，老板亲自发起'],
  ];
}

/* ---------- 因果单一出口：部门办事速度 ---------- */
/* 盘点这一截（只供摆数）：盘点管着的日子里约快百分之
 * 零点六；没盘过、盘点到期恒为零——开局不快任何人。
 * 集成处不要拿它再乘一遍，用下面的 orgPageSpeedFactor
 * 或差额认领。 */
function orgPageDelta() {
  var st = _op338Peek();
  if (!st || !st.audit) return 0;
  var today = _op338Day();
  if (today < st.audit.startDay || today > st.audit.untilDay) return 0;
  return ORG_PAGE_PARAMS.auditGain;
}
/* 既有那几截：总部编制合并后的办事快慢（已含区域与高
 * 管），在场才读；不在场退读区域合并、再退高管；都
 * 不在场为一。 */
function _op338BaseFactor(deptId) {
  var fns = [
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
/* 办事快慢单一出口：既有那几截乘盘点这一截，合并压在
 * 正负百分之五内。盘点的事利索所有中心，不分部门；没
 * 盘过时恒等于既有那几截，开局恒为一。 */
function orgPageSpeedFactor(deptId) {
  var base = _op338BaseFactor(deptId);
  var combined = base * (1 + orgPageDelta());
  combined = Math.max(ORG_PAGE_PARAMS.combinedFloor,
    Math.min(ORG_PAGE_PARAMS.combinedCap, combined));
  return Math.round(combined * 10000) / 10000;
}
/* 差额认领：集成若保留原调用，只加这一笔差额即得合并
 * 后的快慢。换出口与加差额二选一，不要两条路都走。 */
function orgPageSpeedClaim(deptId) {
  var base = _op338BaseFactor(deptId);
  return Math.round((orgPageSpeedFactor(deptId) - base) * 10000) / 10000;
}

/* ---------- 老板亲手：发起组织盘点 ---------- */
/* 真扣钱才落键：家底读得到、冷却过了、现金够、大额门
 * 过了才花钱，花成之后才记账。拒绝零副作用。 */
function orgPageAudit(opts) {
  opts = _op338Opts(opts);
  var view = orgPageView();
  var today = view.today;
  var what = '发起组织盘点';
  var st = _op338Peek();
  if (st && st.lastAuditDay != null &&
      today - st.lastAuditDay < ORG_PAGE_PARAMS.auditCooldownDays) {
    return { ok: false, reason: 'cooldown', view: view,
      msg: '组织盘点' + _op338Date(st.lastAuditDay) + '刚办过，' +
        _op338Date(st.lastAuditDay + ORG_PAGE_PARAMS.auditCooldownDays) +
        '之后再盘下一轮——刚对齐的职责先让各中心跑一阵子看看，钱一分没动。' };
  }
  var seated = view.sections.exec.seated;
  var effective = view.sections.analysis.effective;
  if (!seated && effective == null) {
    return { ok: false, reason: 'unknown',
      msg: '各中心负责人与总部人数都读不到，家底看不清，盘点无从下手，先不盘，钱一分没动。' };
  }
  var cost = ORG_PAGE_PARAMS.auditCost;
  var cash = _op338Cash();
  if (cash != null && cash < cost) {
    return { ok: false, reason: 'cash', cost: cost, cash: cash,
      msg: '账上现金只有 ' + _op338Money(cash) + '，' + what + '要 ' + _op338Money(cost) +
        '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _op338Gate(cost, opts, what);
  if (blocked) return blocked;
  var staff = view.sections.cost.staff;
  var findings = {
    vacantCenters: view.sections.exec.vacantNames.slice(0, 12),
    tightRegions: view.sections.region.totals &&
      Array.isArray(view.sections.region.totals.tightRegions)
      ? view.sections.region.totals.tightRegions.slice(0, 12) : [],
    staffingStatus: staff ? staff.status : '暂缺',
    gap: staff && staff.gap ? staff.gap : 0,
    redundant: staff && staff.redundant ? staff.redundant : 0,
    pendingHr: view.sections.appr.pendingHr,
    headcount: effective,
    stores: view.sections.analysis.stores,
  };
  var untilDay = today + ORG_PAGE_PARAMS.auditDays - 1;
  var why = '组织盘点：人力与审计逐岗核对职责、空缺与吃紧';
  if (!_op338Spend(cost, why)) {
    _op338GateRollback(opts);
    return { ok: false, reason: 'cash', cost: cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _op338GateCommit(opts);
  var state = _op338Ensure();
  state.lastAuditDay = today;
  state.audit = { startDay: today, untilDay: untilDay, cost: cost,
    notified: 0, findings: findings };
  state.stats.audits++;
  state.stats.spentTotal += cost;
  var bits = [];
  bits.push(findings.vacantCenters.length
    ? findings.vacantCenters.join('、') + '负责人待任命' : '各中心负责人齐了');
  bits.push(findings.tightRegions.length
    ? findings.tightRegions.join('、') + '督导吃紧' : '各大区督导巡得过来');
  bits.push('总部编制' + findings.staffingStatus +
    (findings.gap ? '，缺 ' + findings.gap + ' 人'
      : findings.redundant ? '，多 ' + findings.redundant + ' 人' : ''));
  if (findings.pendingHr != null) bits.push('待批的人事单 ' + findings.pendingHr + ' 张');
  var text = '老板' + _op338Date(today) + '发起组织盘点：人力与审计逐岗核对，花了 ' +
    _op338Money(cost) + '。盘清的家底：' + bits.join('；') +
    '。职责对齐到' + _op338Date(untilDay) +
    '，这段日子各中心办事约快百分之零点六，扯皮的事少了。';
  _op338Log(state, today, text);
  _op338Msg = '✔ ' + text;
  return { ok: true, cost: cost, untilDay: untilDay,
    untilTxt: _op338Date(untilDay), findings: findings,
    factor: orgPageSpeedFactor('ops'), msg: _op338Msg };
}
/* 日界/懒结算：盘点到期提醒一次，重复调不重复记；没盘
 * 过直接返回不落键。 */
function orgPageTick(day) {
  var out = { ended: 0 };
  if (!_op338HasState()) return out;
  var today = (day == null) ? _op338Day()
    : Math.min(_op338Day(), Math.round(_op338Num(day, 0, 100000, _op338Day())));
  var st = _op338Ensure();
  if (!st) return out;
  if (st.audit && today > st.audit.untilDay && !st.audit.notified) {
    st.audit.notified = 1;
    out.ended++;
    _op338Log(st, st.audit.untilDay + 1, '组织盘点对齐的职责到期了，管到' +
      _op338Date(st.audit.untilDay) + '为止，各中心办事回到如常；' +
      (st.lastAuditDay != null &&
        today - st.lastAuditDay < ORG_PAGE_PARAMS.auditCooldownDays
        ? _op338Date(st.lastAuditDay + ORG_PAGE_PARAMS.auditCooldownDays) +
          '之后老板可以再盘一轮。'
        : '老板随时可以再盘一轮。'));
  }
  return out;
}
/* 切页签只记在眼前，不落键、不动账；点错了什么都不改。 */
function orgPageSelectTab(tabId) {
  var found = ORG_PAGE_TABS.some(function (t) { return t.id === tabId; });
  if (!found) return { ok: false, reason: 'none', msg: '没有这个板块，十个板块都在页签上。' };
  _op338Tab = tabId;
  return { ok: true, tab: tabId };
}

/* ---------- 界面：总部总览一张卡，十板块页签，老板亲手盘点 ---------- */
function _op338Line(text) {
  return '<div style="font-size:11.5px;font-weight:700;line-height:1.8">' +
    _op338Esc(text) + '</div>';
}
function _op338MutLine(text) {
  return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">' +
    _op338Esc(text) + '</div>';
}
function _op338Panel(id, label, inner, active) {
  return '<section role="tabpanel" aria-label="' + _op338Esc(label) +
    '" class="orgpage-panel orgpage-panel-' + id + '"' +
    (active ? '' : ' style="display:none"') + '>' +
    '<div style="font-size:13px;font-weight:800;margin:8px 0 4px">' +
    _op338Esc(label) + '</div>' + inner + '</section>';
}
function _op338ArchHTML(v) {
  var s = v.sections.arch;
  if (!s.available) return _op338Line('▲ ' + s.note);
  var sh = s.shareholders || {};
  var holderTxt = sh.available && Array.isArray(sh.holders)
    ? sh.holders.map(function (h) {
        return h.label + ' ' + (Math.round(h.pct * 10) / 10) + '%';
      }).join(' · ')
    : '持股账暂缺，谁占多少股眼下读不到';
  var board = sh.board || {};
  var boardTxt = board.established
    ? '● 董事会已立' +
      (board.nextMeetingTxt ? '，下次开会 ' + board.nextMeetingTxt : '') +
      (board.termEndTxt ? '，本届任期到 ' + board.termEndTxt : '')
    : '○ 董事会还没立起来，眼下大事仍由老板拍板';
  var roles = s.roles || {};
  return _op338Line('股东会：' + holderTxt + '。') +
    _op338Line(boardTxt + '。') +
    _op338Line('董事长管治理、CEO 管经营' +
      (roles.samePersonNote ? '——' + roles.samePersonNote : '。')) +
    _op338Line('总裁办公室与各中心共 ' + s.centers + ' 个单元，' +
      s.seated + ' 位负责人在任' +
      (s.vacant ? '，▲ ' + s.vacant + ' 个中心待任命' : '，● 负责人齐了') +
      '；往下是区域事业部、城市经理、督导，再到店长与门店。') +
    _op338MutLine(s.note);
}
function _op338RosterHTML(v) {
  var s = v.sections.roster;
  var html = _op338Line((s.available ? '● ' : '▲ ') + s.note);
  if (s.byDept.length) {
    html += _op338Line('各中心人数：' + s.byDept.map(function (c) {
      return c.name + ' ' + c.headcount + ' 人';
    }).join(' · ') + '。');
  }
  if (s.byLevel.length) {
    html += _op338Line('职级分布：' + s.byLevel.map(function (c) {
      return c.level + ' ' + c.headcount + ' 人';
    }).join(' · ') + '。');
  }
  if (s.sample.length) {
    html += s.sample.map(function (e) {
      return _op338MutLine('· ' + e.name + '（' + e.deptName + ' · ' + e.pos +
        ' · ' + e.level + ' · ' + e.status + '）');
    }).join('') + _op338MutLine('名册先摆前几位，逐人档案去人力中心看。');
  }
  return html;
}
function _op338ExecHTML(v) {
  var s = v.sections.exec;
  if (!s.available) return _op338Line('▲ ' + s.note);
  var rows = s.execs.map(function (e) {
    if (!e || e.vacant || !e.name) {
      return _op338Line('▲ ' + (e ? e.centerName : '有中心') +
        '：负责人待任命，任命之后再摆他的本事与风格。');
    }
    return _op338Line('● ' + e.centerName + '：' + e.name +
      (e.title ? '（' + e.title + '）' : '') + '，' + e.styleLabel + '的路子，管理能力 ' +
      e.management + ' 分、专业能力 ' + e.professional + ' 分，任期到 ' +
      e.termEndTxt + '。');
  }).join('');
  return _op338Line(s.note) + rows;
}
function _op338DeptHTML(v) {
  var s = v.sections.dept;
  if (!s.available) return _op338Line('▲ ' + s.note);
  var rows = s.centers.map(function (c) {
    var meta = c.hc == null ? '编制与月预算暂缺'
      : '编制 ' + c.hc + ' 人 · 月预算 ¥' + c.budgetWan + ' 万';
    var subs = (c.subs || []).map(function (x) { return x.deptName; }).join('、');
    return _op338Line((c.lead ? '● ' : '▲ ') + c.name + '：' +
      (c.lead || '负责人暂缺') + '，' + meta +
      (c.directToBoard ? '，查账直接报董事会' : '') +
      (subs ? '；下属职能 ' + subs : '') + '。');
  }).join('');
  return _op338Line(s.note) + rows +
    _op338MutLine('各中心编制合计 ' + s.totalHc + ' 人、月预算 ¥' +
      s.totalBudgetWan + ' 万（原账总数，分挂几处的活不重复算）。');
}
function _op338RegionHTML(v) {
  var s = v.sections.region;
  if (!s.available) return _op338Line('▲ ' + s.note);
  var rows = s.regions.map(function (r) {
    if (!r.opened) {
      return _op338Line('○ ' + r.name + '：' +
        (r.storeCount == null ? '门店分布暂缺，先不摆人。' : '还没有店，未开拓，岗先空着。'));
    }
    var mgr = r.manager || {};
    var mgrTxt = mgr.name
      ? '● ' + mgr.name + '带这一片'
      : mgr.status === '在岗' ? '● 有区域经理带，姓名暂缺' : '▲ 区域总经理待任命';
    var sup = r.supervisors || {};
    return _op338Line((sup.tight ? '■ ' : '● ') + r.name + '：' + r.storeCount +
      ' 家店，' + mgrTxt + '，督导 ' + sup.onDuty + ' 名在巡店（' +
      sup.spanTxt + '）' + (sup.tight ? '，■ ' + sup.tightLevel : '，巡得过来') + '。');
  }).join('');
  return _op338Line(s.note) + rows +
    _op338MutLine('任命区域经理、增派督导去「区域事业部」卡办。');
}
function _op338ApprHTML(v) {
  var s = v.sections.appr;
  if (!s.available) return _op338Line('▲ ' + s.note);
  var rows = s.rows.map(function (a) {
    return _op338Line('▲ 待审批 · ' + a.type + '：' + a.title + '（' + a.dept +
      ' ' + a.applicant + '递的' +
      (a.amount ? '，' + _op338Money(a.amount) : '') + '）');
  }).join('');
  return _op338Line(s.note) +
    (rows || _op338Line('● 眼下没有待批的单子，各中心递的单都批完了。'));
}
function _op338PerfHTML(v) {
  var s = v.sections.perf;
  if (!s.available) return _op338Line('▲ ' + s.note);
  var rows = s.byDept.map(function (c) {
    return c.name + ' 平均 ' + c.avg + ' 分（' + c.headcount + ' 人）';
  }).join(' · ');
  return _op338Line('● ' + s.note) +
    (rows ? _op338Line('各中心平均分：' + rows + '。') : '');
}
function _op338CostHTML(v) {
  var s = v.sections.cost;
  if (!s.available || !s.staff) return _op338Line('▲ ' + s.note);
  var st = s.staff;
  var head = st.band
    ? '门店 ' + st.stores + ' 家 · 总部应有 ' + st.band.low + ' 至 ' + st.band.high +
      ' 人 · 眼下 ' + (st.effective == null ? '人数暂缺' : st.effective + ' 人') +
      ' · 编制' + st.status +
      (st.gap > 0 ? '（■ 缺 ' + st.gap + ' 人）'
        : st.redundant > 0 ? '（多 ' + st.redundant + ' 人）' : '（● 落在应有区间）')
    : '门店数暂缺，总部应有多少人先不摆';
  var cost = st.cost
    ? '组织成本约 ' + _op338Money(st.cost.total) + ' / 月（工资 ' +
      _op338Money(st.cost.salary) + '、奖金 ' + _op338Money(st.cost.bonus) +
      '、社保公积金 ' + _op338Money(st.cost.social) + '、管理费 ' +
      _op338Money(st.cost.mgmt) + (st.cost.rough ? '，粗估' : '') + '）'
    : '组织成本暂缺，名册摆出来再算';
  return _op338Line(head + '。') + _op338Line(cost + '。') +
    (s.regionCostTotal != null
      ? _op338Line('其中区域经理与督导那截约 ' + _op338Money(s.regionCostTotal) +
        ' / 月，已经算在上面总数里，只单列看、不再加一遍。')
      : '') +
    _op338MutLine(s.note + '扩编招聘与冻结编制去「总部编制」卡办。');
}
function _op338DecisionHTML(v) {
  var s = v.sections.decision;
  var roles = s.roles || {};
  var html = _op338Line((s.boardEstablished ? '● ' : '○ ') + s.note);
  if (roles.boundaryNote) html += _op338Line(roles.boundaryNote);
  if (s.pendingMajor != null && s.pendingMajor > 0) {
    html += _op338Line('▲ 有 ' + s.pendingMajor +
      ' 张重大事项的单子等着拍板，拖久了各中心的事都跟着等。');
  }
  html += _op338Line(s.lastAuditTxt
    ? '上次组织盘点是' + s.lastAuditTxt + '，家底盘清过一轮。'
    : '还没盘过组织，老板发起一次盘点，把空缺、吃紧与编制家底一次看清。');
  return html;
}
function _op338AnalysisHTML(v) {
  var s = v.sections.analysis;
  var e = s.efficiency;
  var spanTxt = s.span == null
    ? '▲ 管理跨度暂缺：名册还没摆出来，带队的人与同事对不上数。'
    : '● 管理跨度：总部带队的人 ' + s.managers + ' 位，平均一人带 ' + s.span +
      ' 位同事' + (s.span > 12 ? '，带得偏宽，容易顾不过来' : '，带得过来') + '。';
  var supTxt = s.supervisorSpan == null
    ? '▲ 督导跨度暂缺：已开拓大区的督导与门店对不上数。'
    : '● 督导跨度：一名督导管 ' + s.supervisorSpan + ' 家店' +
      (s.supervisorSpan > 8 ? '，■ 吃紧，巡店整改容易拖' : '，巡得过来') + '。';
  var layerTxt = '层级：股东会到门店共 ' + s.layersTotal + ' 层，眼下 ' +
    s.layersPresent + ' 层有人接——' +
    s.layers.map(function (l) { return l.name + '（' + l.status + '）'; }).join(' → ') + '。';
  var effBits = [];
  if (e.hqPerStore != null) effBits.push('每家店摊 ' + e.hqPerStore + ' 位总部同事');
  if (e.storesPerHq != null) effBits.push('每位总部同事撑 ' + e.storesPerHq + ' 家店');
  if (e.costPerStore != null) effBits.push('每家店每月摊组织成本 ' + _op338Money(e.costPerStore));
  if (e.revenuePerHq != null) {
    effBits.push('本月营收摊到每位总部同事 ' + _op338Money(e.revenuePerHq) +
      (e.costSharePct != null ? '，组织成本占本月营收百分之' + e.costSharePct : ''));
  }
  var effTxt = effBits.length
    ? '● 人效：' + effBits.join('，') + '。' +
      (e.revenuePerHq == null ? '本月营收账暂缺，营收摊到人先不摆。' : '')
    : '▲ 人效暂缺：门店数与总部人数对齐了再折算。';
  var vacTxt = s.vacantRatePct == null ? ''
    : '中心负责人空缺 ' + s.vacantRatePct + '%，编制' + s.staffingStatus + '。';
  return _op338Line(spanTxt) + _op338Line(supTxt) +
    _op338Line(layerTxt) + _op338Line(effTxt) +
    (vacTxt ? _op338Line(vacTxt) : '') + _op338MutLine(s.note);
}
function orgPageCardHTML(selectedTab) {
  orgPageTick();
  var v = orgPageView();
  var msg = _op338Msg;
  _op338Msg = '';
  var tab = ORG_PAGE_TABS.some(function (t) { return t.id === selectedTab; })
    ? selectedTab : _op338Tab;
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var tabBtns = ORG_PAGE_TABS.map(function (t) {
    var on = t.id === tab;
    return '<button type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') +
      '" data-orgpage-tab="' + t.id + '" style="' + btnStyle +
      ';font-weight:' + (on ? '800' : '700') +
      (on ? ';border-color:var(--accent,#d9a441);background:rgba(217,164,65,.14)' : '') +
      '">' + (on ? '● ' : '') + _op338Esc(t.label) + '</button>';
  }).join('');
  var panels =
    _op338Panel('arch', '架构', _op338ArchHTML(v), tab === 'arch') +
    _op338Panel('roster', '名册', _op338RosterHTML(v), tab === 'roster') +
    _op338Panel('exec', '高管团队', _op338ExecHTML(v), tab === 'exec') +
    _op338Panel('dept', '部门', _op338DeptHTML(v), tab === 'dept') +
    _op338Panel('region', '区域', _op338RegionHTML(v), tab === 'region') +
    _op338Panel('appr', '人事审批', _op338ApprHTML(v), tab === 'appr') +
    _op338Panel('perf', '绩效', _op338PerfHTML(v), tab === 'perf') +
    _op338Panel('cost', '组织成本', _op338CostHTML(v), tab === 'cost') +
    _op338Panel('decision', '企业决策', _op338DecisionHTML(v), tab === 'decision') +
    _op338Panel('analysis', '组织分析', _op338AnalysisHTML(v), tab === 'analysis');
  var a = v.audit;
  var auditLine = a.active
    ? '● 组织盘点管着：职责对齐到' + a.untilTxt + '，各中心办事约快百分之零点六。'
    : a.nextTxt
      ? '上次盘点管的日子过了，' + a.nextTxt + '之后可以再盘一轮。'
      : '还没盘过组织，或者上一轮盘点已经到期，老板随时可以发起。';
  var findingsLine = '';
  if (a.findings) {
    var f = a.findings;
    findingsLine = '上次盘清的家底：' +
      (f.vacantCenters.length ? f.vacantCenters.join('、') + '待任命' : '负责人齐了') +
      '；' + (f.tightRegions.length ? f.tightRegions.join('、') + '督导吃紧' : '督导巡得过来') +
      '；编制' + f.staffingStatus +
      (f.gap ? '缺 ' + f.gap + ' 人' : f.redundant ? '多 ' + f.redundant + ' 人' : '') +
      (f.pendingHr != null ? '；待批人事单 ' + f.pendingHr + ' 张' : '') + '。';
  }
  var auditBtn = a.canAudit
    ? '<button class="actBtn" data-orgpage-audit="1" style="' + btnStyle +
      '">发起组织盘点 · 花 ' + _op338Money(a.cost) + '</button>'
    : '<button class="actBtn" disabled style="' + btnStyle +
      '">发起组织盘点 · ' + _op338Esc(a.nextTxt) + '之后再盘</button>';
  var logRows = v.log.map(function (x) {
    return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
      _op338Esc(_op338Date(x.day)) + ' ' + _op338Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="orgPageCard" style="margin-bottom:12px"><h4>集团组织管理</h4>' +
    '<div class="cpNote" style="margin:6px 0">行无疆的家底一处看清：谁管什么、哪岗空着、哪片吃紧、' +
    '总部养多少人花多少钱，都摆在这张卡上，点页签换着看。老板发起一次组织盘点，人力与审计逐岗核对，' +
    '职责对齐之后各中心办事利索一阵子。</div>' +
    (msg ? '<div role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">' + _op338Esc(msg) + '</div>' : '') +
    '<div role="tablist" aria-label="集团组织管理板块">' + tabBtns + '</div>' +
    '<div style="border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;background:rgba(128,160,200,.06)">' +
    panels + '</div>' +
    '<div style="border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)">' +
    '<div style="font-size:13px;font-weight:800">组织盘点</div>' +
    _op338Line(auditLine) +
    (findingsLine ? _op338Line(findingsLine) : '') +
    _op338MutLine('盘一次花 ' + _op338Money(a.cost) + '，职责对齐管 ' + a.days +
      ' 天；九十天内只盘一次，刚对齐的职责先让各中心跑一阵子。') +
    '<div style="margin-top:4px">' + auditBtn + '</div></div>' +
    (logRows ? '<div style="margin-top:9px">' + logRows + '</div>' : '') +
    '</div>';
}
function _op338Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function orgPageBind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var after = function (res) {
    if (res && !res.ok && res.msg) _op338Msg = res.msg;
    if (typeof redraw === 'function') redraw();
  };
  box.querySelectorAll('[data-orgpage-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      orgPageSelectTab(btn.getAttribute('data-orgpage-tab'));
      if (typeof redraw === 'function') redraw();
    });
  });
  box.querySelectorAll('[data-orgpage-audit]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var r = orgPageAudit({});
      if (r && r.needFounderConfirm && _op338Confirm(r.msg + '\n确认要办吗？')) {
        r = orgPageAudit({ founderConfirmed: true });
      }
      after(r);
    });
  });
}
function orgPageMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="orgPageBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#orgPageBox');
  if (!box) return;
  var draw = function () { box.innerHTML = orgPageCardHTML(); orgPageBind(box, draw); };
  draw();
}
