/* ================= 集团组织 · 汇报协作与跨中心晨会（sandbox/org-report-ops.js）v3.46 =================
 * 组织路线第九小步：中心与中心磨合顺了、梯队有人顶
 * 着之后，老板还要管消息跑得快不快——十二个单元的
 * 周报、月报谁牵头交、按什么节奏交、交得及不及时。
 * 这一屏只读眼下账面派生：谁牵头读高管账与组织闭
 * 环补上的岗位（负责人还空着的单元明说没人牵头），
 * 办事利索读各中心原账，上报及时率按督办账数——到
 * 期事项里没拖过期限的占多少，督办账上归不到十二
 * 个单元的事项不硬塞、单列件数；哪本账读不到就明
 * 说暂缺，不编及时率、不编牵头人。周报每周五、月
 * 报每月五日是摆出来看的节奏，下一期哪天交按日子
 * 算、写年月日。老板亲手定汇报节奏档（每月一报、
 * 每周一报加月报、每日晨报加周报月报三档），或召
 * 集跨中心晨会把各中心负责人请到一起对齐当天的
 * 事；两件都真扣钱，各管三十天、各有三十天间隔。
 * 拒绝一律零副作用：档位没选对、已经是这一档、高
 * 管账暂缺、没人牵头交、晨会凑不齐两个中心、钱不
 * 够、间隔没到、大额那道门没过，一分不动、不落
 * 键。后果只经部门办事速度一处出口
 * orgReportSpeedFactor(中心)：它先读既有那几截（协
 * 调与人才梯队那截在最前，里面已含集团钱账、组织
 * 闭环、调整、盘点、编制、区域与高管；不在场依次
 * 退读），再乘汇报协作这一截（自身压在正负百分之
 * 零点六内），合并压在正负百分之五内，与前面几步
 * 同一合并口径。集成若保留原调用，改加
 * orgReportSpeedClaim(中心) 这一笔差额也行——两条路
 * 只走一条，不要既换出口又加差额。没办过这一截恒
 * 为零、恒等于既有那几截，开局恒为一；及时率再
 * 低，没定节奏、没开晨会也不先拖慢谁。钱只经
 * GAME.mut.money.spend 真扣（进人力账），过大额聚
 * 合门。状态挂 GAME.state.cross.orgreport346（随全
 * 量克隆进存档，格式仍为 1），懒种子：第一次真办
 * 成一件才建，看卡、读快照只看不落键；台账记年月
 * 日并经 feedAdd 挂进公司动态。文案只写游戏世界里
 * 的事（谁牵头交周报、哪件到期事项拖了、晨会请了
 * 几个中心），日期一律年月日；状态带字带形（■红·
 * 没人牵头、▲黄·有点拖、●绿·准时），不只靠颜色；
 * 按钮不小于四十四像素；界面类名一律 orgreport-
 * 前缀。注：talent.js 里旧有的 orgReportOf 是汇报线
 * 那摊的旧名，与本文件无关，不要混用、不要改名。
 * 集成（集成组）接线点：
 *   - 本文件排在 org-people-ops.js 之后拼入（读它那
 *     一截时全守卫，先后不致命，但按此序最稳）。
 *   - 办事耗时只改一处口径：talent.js 的
 *     _deptSpeedFactor(id) 回退链最前面（现链首
 *     orgPeopleSpeedFactor 之前）加一行
 *     orgReportSpeedFactor，它内部已含协调梯队、钱
 *     账、闭环、调整、盘点、编制、区域与高管那几
 *     截，不要再乘一遍、不要再叠一层封顶；或保留原
 *     链、另加 orgReportSpeedClaim(d.id) 差额，二选
 *     一，不要两条路都走。
 *   - 总部总览挂 orgReportMount(el) 一行（想排在组织
 *     几张卡之后，就排在 hq.js 里 orgPeopleMount(B)
 *     之后调用）；或自摆 orgReportCardHTML() 后调
 *     orgReportBind(box, 重画函数)。
 *   - 日界调 orgReportTick(day) 一行（节奏档与晨会到
 *     期提醒，不调也不丢账，打开卡片会懒结算）；读
 *     档后调 orgReportRestore(存档里的
 *     cross.orgreport346，旧档传 undefined) 清洗残
 *     留、防串档；save.js 读档段照 orgpeople343 那行
 *     同法加一行 orgreport346。
 *   - 本摊只经办事速度咬合，不进明日来客的预读，不
 *     需登记来客残差指纹。
 * 入口：orgReportView() 一屏读数、orgReportKpis()、
 * orgReportSetCadence(opts) 定汇报节奏档、
 * orgReportMorning(opts) 召集跨中心晨会、
 * orgReportDelta() 汇报协作这一截、
 * orgReportSpeedFactor(中心) 办事快慢单一出口、
 * orgReportSpeedClaim(中心) 差额认领、
 * orgReportTick(day)、orgReportRestore(存档)、
 * orgReportCardHTML()、orgReportBind(box, 重画)、
 * orgReportMount(el)。 */
var ORG_REPORT_PARAMS = {
  cadenceCosts: { monthly: 4000, weekly: 7000, daily: 12000 },
  cadenceGains: { monthly: 0.001, weekly: 0.002, daily: 0.003 },
  cadenceDays: 30,           /* 定下的节奏档管三十天 */
  cadenceCooldownDays: 30,   /* 节奏档三十天内只定一次 */
  morningCost: 8000,         /* 跨中心晨会：会务与各中心人手的工时 */
  morningDays: 30,           /* 晨会对齐的事管三十天 */
  morningCooldownDays: 30,   /* 晨会三十天内只召集一场 */
  morningGain: 0.003,        /* 当天的事当面说清的好处 */
  deltaFloor: -0.006,        /* 这一截自身压在正负百分之零点六内 */
  deltaCap: 0.006,
  combinedFloor: 0.95,       /* 与前面几截合并后压在正负百分之五内 */
  combinedCap: 1.05,
  logCap: 40,
};
var ORG_REPORT_CADENCES = [
  { id: 'monthly', label: '每月一报', desc: '每月五日交月报' },
  { id: 'weekly', label: '每周一报加月报', desc: '周报每周五、月报每月五日' },
  { id: 'daily', label: '每日晨报加周报月报', desc: '每日晨报、周报每周五、月报每月五日' },
];
/* 十二个单元与现有中心的对应（与高管、闭环、协调那
 * 几本账同一口径）：primaryDeptId 为现有中心原账，
 * null 为尚无独立班底；taskNames 为督办账上这个单元
 * 可能写的名字，归不到十二个单元的事项不硬塞。 */
var _or346Centers = [
  { id: 'president', name: '总裁办公室', primaryDeptId: 'ceo', taskNames: ['CEO 办公室', '总裁办公室'] },
  { id: 'fin', name: '财务管理中心', primaryDeptId: 'fin', taskNames: ['财务管理中心'] },
  { id: 'hr', name: '人力资源中心', primaryDeptId: 'hr', taskNames: ['人力资源中心'] },
  { id: 'ops', name: '运营管理中心', primaryDeptId: 'ops', taskNames: ['运营管理中心'] },
  { id: 'scm', name: '供应链管理中心', primaryDeptId: 'scm', taskNames: ['供应链中心', '供应链管理中心'] },
  { id: 'mkt', name: '市场营销中心', primaryDeptId: 'mkt', taskNames: ['品牌营销中心', '市场营销中心'] },
  { id: 'rnd', name: '产品研发中心', primaryDeptId: null, taskNames: ['产品研发中心'] },
  { id: 'it', name: '信息技术中心', primaryDeptId: 'it', taskNames: ['信息技术中心'] },
  { id: 'invest', name: '投资发展中心', primaryDeptId: 'exp', taskNames: ['拓展建设中心', '投资发展中心'] },
  { id: 'law', name: '法务与风控中心', primaryDeptId: 'law', taskNames: ['法务合规中心', '法务与风控中心'] },
  { id: 'aud', name: '审计监察中心', primaryDeptId: 'aud', taskNames: ['审计风控中心', '审计监察中心'] },
  { id: 'adm', name: '行政管理中心', primaryDeptId: null, taskNames: ['行政管理中心'] },
];
var _or346Msg = '';

function _or346Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _or346Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _or346Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
/* 第 1 天是 2026 年 5 月 4 日（周一），与 store.js 同一
 * 个日子锚点；周报每周五、月报每月五日，下一期哪天
 * 交从今天往后数。 */
function _or346Cal(day) { return new Date(2026, 4, 4 + (Math.floor(day) - 1)); }
function _or346Rhythm(today) {
  var dt = _or346Cal(today);
  var toFriday = (5 - dt.getDay() + 7) % 7; /* 周五交周报，今天是周五就今天交 */
  var weeklyDay = today + toFriday;
  var monthlyDay = today;
  for (var i = 0; i < 62; i++) {
    if (_or346Cal(today + i).getDate() === 5) { monthlyDay = today + i; break; }
  }
  return { weeklyDay: weeklyDay, weeklyDueTxt: _or346Date(weeklyDay),
    weeklyInDays: weeklyDay - today,
    monthlyDay: monthlyDay, monthlyDueTxt: _or346Date(monthlyDay),
    monthlyInDays: monthlyDay - today };
}
function _or346Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _or346Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _or346Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _or346Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _or346Tier(id) {
  for (var i = 0; i < ORG_REPORT_CADENCES.length; i++) {
    if (ORG_REPORT_CADENCES[i].id === id) return ORG_REPORT_CADENCES[i];
  }
  return null;
}

/* ---------- 状态：挂 cross.orgreport346，懒种子、坏档清洗 ---------- */
function _or346HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orgreport346 && typeof GAME.state.cross.orgreport346 === 'object' && !Array.isArray(GAME.state.cross.orgreport346)); } catch (e) { return false; }
}
function _or346Blank() {
  return { v: 1, lastCadenceDay: null, lastMorningDay: null,
    cadence: null, morning: null,
    stats: { cadences: 0, mornings: 0, spentTotal: 0 },
    log: [] };
}
function _or346DayOrNull(v, today) {
  return (v == null || !isFinite(+v)) ? null
    : Math.min(today, Math.round(_or346Num(v, 0, 100000, 0)));
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进
 * 来；节奏档只认三档里的，期限从起算日算起封顶，坏
 * 档把 untilDay 写到天荒地老不能让早过期的那轮复
 * 活；到会人数与台账统计截断封顶。 */
function _or346Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _or346Day();
  var out = _or346Blank();
  out.lastCadenceDay = _or346DayOrNull(st.lastCadenceDay, today);
  out.lastMorningDay = _or346DayOrNull(st.lastMorningDay, today);
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    cadences: Math.round(_or346Num(stats.cadences, 0, 100000, 0)),
    mornings: Math.round(_or346Num(stats.mornings, 0, 100000, 0)),
    spentTotal: Math.round(_or346Num(stats.spentTotal, 0, 100000000, 0)),
  };
  /* 好处只认真花过钱的那轮：记录里记着花费且够这一轮的
   * 价才算数，自报一轮零成本不白给办事好处。旧记录没记
   * 花费格的，日子与上次日子对得上、次数与花销统计也对
   * 得上，才按真办过认，免得误伤真花过钱的那轮。日子排
   * 到明天以后的整轮不认，不钳回今天复活。 */
  var cleanRec = function (raw, days, fee, lastDay, count) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (!isFinite(+raw.day)) return null;
    var day = Math.round(+raw.day);
    if (day < 1 || day > today) return null;
    if (raw.untilDay == null || !isFinite(+raw.untilDay)) return null;
    var paid = +raw.cost >= fee;
    var legacy = raw.cost == null && lastDay === day && count >= 1 &&
      out.stats.spentTotal >= fee;
    /* 整轮早已过完的旧记录留着摆数、不给好处也不挡人，
     * 不必再验花费；还没过完的必须真花过钱。 */
    var longDone = day + days - 1 < today;
    if (!paid && !legacy && !longDone) return null;
    var until = Math.round(_or346Num(raw.untilDay, 0, today + days - 1, 0));
    until = Math.min(until, day + days - 1);
    return { day: day, untilDay: until, cost: fee, notified: raw.notified ? 1 : 0 };
  };
  var tier = (st.cadence && typeof st.cadence === 'object' && !Array.isArray(st.cadence))
    ? _or346Tier(st.cadence.tier) : null;
  if (tier) {
    var ca = cleanRec(st.cadence, ORG_REPORT_PARAMS.cadenceDays,
      ORG_REPORT_PARAMS.cadenceCosts[tier.id], out.lastCadenceDay, out.stats.cadences);
    if (ca) {
      out.cadence = { tier: tier.id, day: ca.day, untilDay: ca.untilDay,
        cost: ca.cost, notified: ca.notified };
      /* 间隔从记录本身派生：上次日子被抹掉也绕不过间隔。 */
      if (out.lastCadenceDay == null || out.lastCadenceDay < ca.day) out.lastCadenceDay = ca.day;
    }
  }
  var mo = cleanRec(st.morning, ORG_REPORT_PARAMS.morningDays,
    ORG_REPORT_PARAMS.morningCost, out.lastMorningDay, out.stats.mornings);
  if (mo) {
    out.morning = { day: mo.day, untilDay: mo.untilDay, cost: mo.cost,
      attendees: Math.round(_or346Num(st.morning.attendees, 0, 12, 0)),
      vacant: Math.round(_or346Num(st.morning.vacant, 0, 12, 0)),
      notified: mo.notified };
    if (out.lastMorningDay == null || out.lastMorningDay < mo.day) out.lastMorningDay = mo.day;
  }
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .map(function (x) { return { day: Math.min(today, Math.round(_or346Num(x.day, 0, 100000, 0))), text: String(x.text).slice(0, 420) }; })
    .sort(function (a, b) { return b.day - a.day; })
    .slice(0, ORG_REPORT_PARAMS.logCap);
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _or346Peek() {
  if (!_or346HasState()) return null;
  try { return _or346Clean(JSON.parse(JSON.stringify(GAME.state.cross.orgreport346))); } catch (e) { return null; }
}
function _or346Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_or346HasState()) GAME.state.cross.orgreport346 = _or346Blank();
  var cleaned = _or346Clean(GAME.state.cross.orgreport346);
  GAME.state.cross.orgreport346 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 orgreport346，旧档传
 * undefined 删掉残留，上一局卡上的话不带进这一局。 */
function orgReportRestore(saved) {
  if (arguments.length === 0) return _or346Peek();
  _or346Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _or346Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.orgreport346 = cleaned;
  else delete GAME.state.cross.orgreport346;
  return _or346Peek();
}
function _or346Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORG_REPORT_PARAMS.logCap) st.log.length = ORG_REPORT_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('总裁办公室', '创始人', text, '组织'); } catch (e) {}
}
function _or346Spend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'orgreport346', id: 'hq' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _or346Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _or346Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _or346GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _or346GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 读现有账：谁牵头、办事利索、督办到期拖没拖 ---------- */
/* 高管账：读不到明说暂缺，谁牵头哪个中心一个不编。 */
function _or346Execs() {
  try {
    if (typeof orgExecList === 'function') {
      var list = orgExecList();
      if (Array.isArray(list) && list.length) return list;
    }
  } catch (e) {}
  return null;
}
/* 老板已在组织闭环里补上的岗位：有人牵头了，不再算空
 * 着。 */
function _or346Appointed() {
  var out = {};
  try {
    if (typeof orgLoopView === 'function') {
      var v = orgLoopView();
      if (v && Array.isArray(v.units)) {
        v.units.forEach(function (u) { if (u && u.appointed) out[u.id] = u.leadName || ''; });
      }
    }
  } catch (e) {}
  return out;
}
function _or346Dept(id) {
  try {
    if (typeof DEPTS === 'undefined' || !Array.isArray(DEPTS)) return null;
    for (var i = 0; i < DEPTS.length; i++) if (DEPTS[i] && DEPTS[i].id === id) return DEPTS[i];
  } catch (e) {}
  return null;
}
/* 督办账：读不到明说暂缺，及时率不硬算。 */
function _or346Tasks() {
  try {
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) return XTASK;
  } catch (e) {}
  return null;
}
function _or346Band(rate) {
  return rate == null ? { id: 'unknown', label: '○ 还看不清' }
    : rate >= 90 ? { id: 'green', label: '● 绿·准时' }
    : rate >= 70 ? { id: 'yellow', label: '▲ 黄·有点拖' }
    : { id: 'red', label: '■ 红·拖得多' };
}
/* 十二个单元眼下谁牵头交周报月报、到期事项拖没拖。
 * 及时率按督办账数：到期事项（期限到了今天或更早）
 * 里没拖过期限的占多少——办结了的、今天到期的算没
 * 拖，期限过了还没办结的算拖了。没有到期事项的单
 * 元及时率暂缺，不拿没到期充准时。 */
function _or346Units(rhythmDesc) {
  var today = _or346Day();
  var execs = _or346Execs();
  var tasks = _or346Tasks();
  var byId = {};
  if (execs) execs.forEach(function (e) { if (e && e.centerId) byId[e.centerId] = e; });
  var appointed = execs ? _or346Appointed() : {};
  var nameToUnit = {};
  _or346Centers.forEach(function (c) {
    c.taskNames.forEach(function (n) { nameToUnit[n] = c.id; });
  });
  var dueByUnit = {}, lateByUnit = {}, unmappedDue = 0;
  if (tasks) {
    tasks.slice(0, 100000).forEach(function (t) {
      if (!t || !isFinite(+t.due) || +t.due > today) return;
      var uid = nameToUnit[String(t.dept || '')];
      if (!uid) { unmappedDue++; return; }
      dueByUnit[uid] = (dueByUnit[uid] || 0) + 1;
      if (+t.due < today && (+t.pr || 0) < 100) {
        lateByUnit[uid] = (lateByUnit[uid] || 0) + 1;
      }
    });
  }
  var units = _or346Centers.map(function (c) {
    var leadName = null, vacant = null;
    if (execs) {
      var e = byId[c.id];
      if (e && !e.vacant && e.name) { leadName = String(e.name).slice(0, 20); vacant = false; }
      else if (appointed[c.id]) { leadName = String(appointed[c.id]).slice(0, 20); vacant = false; }
      else vacant = true;
    }
    var dept = c.primaryDeptId ? _or346Dept(c.primaryDeptId) : null;
    var eff = dept && isFinite(+dept.eff)
      ? Math.round(_or346Num(+dept.eff, 0, 100, 0)) : null;
    var due = tasks ? (dueByUnit[c.id] || 0) : null;
    var late = tasks ? (lateByUnit[c.id] || 0) : null;
    var rate = (tasks && due > 0) ? Math.round((due - late) / due * 1000) / 10 : null;
    var band = vacant ? { id: 'red', label: '■ 红·没人牵头' } : _or346Band(rate);
    var head = !execs
      ? '○ ' + c.name + '谁牵头还没定'
      : vacant
        ? '■ 红·没人牵头 ' + c.name + '负责人还空着，周报月报没人牵头交'
        : band.label + ' ' + c.name + '，' + leadName + '牵头';
    var timelyTxt = !tasks
      ? '到期事项拖没拖还看不清'
      : due === 0 ? '眼下没有到期事项，及时率还不用算'
      : '到期事项 ' + due + ' 件' + (late ? '，拖过期限 ' + late + ' 件' : '，没拖过期限') +
        '，及时率 ' + rate + '%';
    var note = head + '，' + rhythmDesc + '；' + timelyTxt +
      (eff != null ? '；办事利索 ' + eff + ' 分' : '；班底强弱还看不清') + '。';
    return { id: c.id, name: c.name, leadName: leadName, vacant: vacant,
      eff: eff, due: due, late: late, rate: rate, band: band, note: note };
  });
  var dueTotal = 0, lateTotal = 0;
  units.forEach(function (u) {
    if (u.due != null) { dueTotal += u.due; lateTotal += u.late; }
  });
  var ready = execs ? units.filter(function (u) { return !u.vacant; }).length : null;
  return {
    execAvailable: !!execs, taskAvailable: !!tasks, units: units,
    leadReady: { ready: ready, total: _or346Centers.length,
      vacantNames: execs ? units.filter(function (u) { return u.vacant; })
        .map(function (u) { return u.name; }) : [] },
    timely: { due: tasks ? dueTotal : null, late: tasks ? lateTotal : null,
      onTime: tasks ? dueTotal - lateTotal : null,
      rate: (tasks && dueTotal > 0)
        ? Math.round((dueTotal - lateTotal) / dueTotal * 1000) / 10 : null,
      unmappedDue: tasks ? unmappedDue : null },
    missing: (!execs ? ['高管账'] : []).concat(!tasks ? ['督办账'] : []),
  };
}

/* ---------- 一屏读数（不落键） ---------- */
function _or346Cooldown(st, lastDay, days) {
  var today = _or346Day();
  var nextDay = (st && lastDay != null && today - lastDay < days)
    ? lastDay + days : null;
  return { canAct: nextDay == null, nextTxt: nextDay != null ? _or346Date(nextDay) : '' };
}
function _or346ActiveCadence(st, today) {
  return (st && st.cadence && today >= st.cadence.day && today <= st.cadence.untilDay)
    ? st.cadence : null;
}
function orgReportView() {
  var today = _or346Day();
  var st = _or346Peek();
  var rhythm = _or346Rhythm(today);
  var active = _or346ActiveCadence(st, today);
  var rhythmDesc = active ? _or346Tier(active.tier).desc
    : _or346Tier('weekly').desc;
  var info = _or346Units(rhythmDesc);
  var cadence = active ? {
    tier: active.tier, label: _or346Tier(active.tier).label,
    desc: _or346Tier(active.tier).desc,
    day: active.day, untilDay: active.untilDay,
    untilTxt: _or346Date(active.untilDay),
    note: '● 汇报节奏定了「' + _or346Tier(active.tier).label + '」（' +
      _or346Tier(active.tier).desc + '），' + _or346Date(active.day) +
      '定的，管到' + _or346Date(active.untilDay) + '。',
  } : null;
  var morning = (st && st.morning && today >= st.morning.day && today <= st.morning.untilDay) ? {
    day: st.morning.day, untilDay: st.morning.untilDay,
    untilTxt: _or346Date(st.morning.untilDay),
    attendees: st.morning.attendees, vacant: st.morning.vacant,
    note: '● ' + _or346Date(st.morning.day) + '跨中心晨会请了 ' +
      st.morning.attendees + ' 个中心的负责人当面对齐' +
      (st.morning.vacant ? '（还有 ' + st.morning.vacant + ' 个中心负责人空着，没人来）' : '') +
      '，对齐的事管到' + _or346Date(st.morning.untilDay) + '。',
  } : null;
  return {
    today: today, dateTxt: _or346Date(today), engaged: !!st,
    execAvailable: info.execAvailable, taskAvailable: info.taskAvailable,
    units: info.units, leadReady: info.leadReady, timely: info.timely,
    timelyBand: _or346Band(info.timely.rate), missing: info.missing,
    rhythm: rhythm, cadence: cadence, morning: morning,
    tiers: ORG_REPORT_CADENCES.map(function (t) {
      return { id: t.id, label: t.label, desc: t.desc,
        cost: ORG_REPORT_PARAMS.cadenceCosts[t.id] };
    }),
    delta: orgReportDelta(),
    cooldowns: {
      cadence: _or346Cooldown(st, st && st.lastCadenceDay, ORG_REPORT_PARAMS.cadenceCooldownDays),
      morning: _or346Cooldown(st, st && st.lastMorningDay, ORG_REPORT_PARAMS.morningCooldownDays),
    },
    costs: { morning: ORG_REPORT_PARAMS.morningCost },
    stats: st ? st.stats : { cadences: 0, mornings: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function orgReportKpis() {
  var v = orgReportView();
  return [
    ['上报及时率', v.timely.rate == null ? '还看不清'
      : v.timelyBand.label + '，' + v.timely.rate + '%',
      !v.taskAvailable ? '督办的事还没记全'
        : v.timely.due ? '到期事项 ' + v.timely.due + ' 件，拖过期限 ' + v.timely.late + ' 件'
        : '眼下没有到期事项'],
    ['牵头到位', !v.execAvailable ? '谁牵头还没定'
      : v.leadReady.ready + '/' + v.leadReady.total + ' 个单元有人牵头',
      !v.execAvailable ? '先去任命负责人'
        : v.leadReady.vacantNames.length
          ? v.leadReady.vacantNames.join('、') + '没人牵头'
          : '十二个单元周报月报都有人交'],
    ['汇报节奏', v.cadence ? '「' + v.cadence.label + '」管到' + v.cadence.untilTxt
      : '还没定档',
      '下一期周报' + v.rhythm.weeklyDueTxt + '交，月报' + v.rhythm.monthlyDueTxt + '交'],
    ['跨中心晨会', v.morning ? '对齐的事管到' + v.morning.untilTxt : '还没召集',
      v.morning ? '请了 ' + v.morning.attendees + ' 个中心的负责人'
        : '把各中心负责人请到一起对齐当天的事'],
  ];
}

/* ---------- 因果单一出口：部门办事速度 ---------- */
/* 汇报协作这一截（只供摆数）：节奏档管着、晨会对齐的
 * 事管着各添一点；没办过、到期恒为零。集成处不要拿
 * 它再乘一遍，用下面的 orgReportSpeedFactor 或差额
 * 认领。 */
function orgReportDelta() {
  var st = _or346Peek();
  if (!st) return 0;
  var today = _or346Day();
  var d = 0;
  var active = _or346ActiveCadence(st, today);
  if (active) d += ORG_REPORT_PARAMS.cadenceGains[active.tier] || 0;
  if (st.morning && today >= st.morning.day && today <= st.morning.untilDay) {
    d += ORG_REPORT_PARAMS.morningGain;
  }
  d = Math.max(ORG_REPORT_PARAMS.deltaFloor, Math.min(ORG_REPORT_PARAMS.deltaCap, d));
  return Math.round(d * 10000) / 10000;
}
/* 既有那几截：协调与人才梯队合并后的办事快慢（已含
 * 集团钱账、组织闭环、调整、盘点、编制、区域与高
 * 管），在场才读；不在场依次退读钱账、闭环、调整、
 * 组织管理页、编制、区域、高管；都不在场为一。 */
function _or346BaseFactor(deptId) {
  var fns = [
    typeof orgPeopleSpeedFactor === 'function' ? orgPeopleSpeedFactor : null,
    typeof finLedger342SpeedFactor === 'function' ? finLedger342SpeedFactor : null,
    typeof orgLoopSpeedFactor === 'function' ? orgLoopSpeedFactor : null,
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
/* 办事快慢单一出口：既有那几截乘汇报协作这一截，合
 * 并压在正负百分之五内。消息跑得快利索所有中心，不
 * 分部门；没办过时恒等于既有那几截，开局恒为一。 */
function orgReportSpeedFactor(deptId) {
  var base = _or346BaseFactor(deptId);
  var combined = base * (1 + orgReportDelta());
  combined = Math.max(ORG_REPORT_PARAMS.combinedFloor,
    Math.min(ORG_REPORT_PARAMS.combinedCap, combined));
  return Math.round(combined * 10000) / 10000;
}
/* 差额认领：集成若保留原调用，只加这一笔差额即得合并
 * 后的快慢。换出口与加差额二选一，不要两条路都走。 */
function orgReportSpeedClaim(deptId) {
  /* 没办过这一截恒为零：既有那几截已超合并线时，也不借
   * 差额之名倒扣回去。 */
  if (!(orgReportDelta() > 0)) return 0;
  var base = _or346BaseFactor(deptId);
  return Math.round((orgReportSpeedFactor(deptId) - base) * 10000) / 10000;
}

/* ---------- 老板亲手：两件事 ---------- */
var _or346Kinds = {
  cadence: { lastKey: 'lastCadenceDay', days: ORG_REPORT_PARAMS.cadenceCooldownDays,
    statKey: 'cadences', waitTxt: '刚定的节奏先跑一阵子看看' },
  morning: { lastKey: 'lastMorningDay', days: ORG_REPORT_PARAMS.morningCooldownDays,
    statKey: 'mornings', waitTxt: '晨会对齐的事先落一阵子看看' },
};
function _or346Precheck(kind, what) {
  var today = _or346Day();
  var st = _or346Peek();
  var def = _or346Kinds[kind];
  if (st && st[def.lastKey] != null && today - st[def.lastKey] < def.days) {
    return { ok: false, reason: 'cooldown',
      msg: what + _or346Date(st[def.lastKey]) + '刚办过，' +
        _or346Date(st[def.lastKey] + def.days) + '之后再办——' +
        def.waitTxt + '，钱一分没动。' };
  }
  return { ok: true, today: today, st: st };
}
/* 共用一道关：间隔在调用方先查，现金与大额门都过了
 * 才真扣钱，花成之后才记账。拒绝零副作用。 */
function _or346Commit(kind, pre, cost, what, why, opts, apply) {
  var cash = _or346Cash();
  if (cash != null && cash < cost) {
    return { ok: false, reason: 'cash', cost: cost, cash: cash,
      msg: '账上现金只有 ' + _or346Money(cash) + '，' + what + '要 ' + _or346Money(cost) +
        '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _or346Gate(cost, opts, what);
  if (blocked) return blocked;
  var hadState = _or346HasState();
  var state = _or346Ensure();
  if (!state) {
    _or346GateRollback(opts);
    return { ok: false, reason: 'state', cost: cost, msg: what + '没办成，账本还没摆好，钱一分没动，稍后再办。' };
  }
  if (!_or346Spend(cost, why)) {
    if (!hadState) { try { delete GAME.state.cross.orgreport346; } catch (e) {} }
    _or346GateRollback(opts);
    return { ok: false, reason: 'cash', cost: cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _or346GateCommit(opts);
  var extra;
  try { extra = apply(state) || {}; } catch (e) {
    try {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
          typeof GAME.mut.money.earn === 'function') {
        GAME.mut.money.earn(cost, why + '退回', { acct: 'labor',
          bizRef: { type: 'orgreport346', id: 'hq' }, memo: why + '退回' });
      }
    } catch (e2) {}
    return { ok: false, reason: 'state', cost: cost, msg: what + '没办成，钱已退回，稍后再办。' };
  }
  var def = _or346Kinds[kind];
  state[def.lastKey] = pre.today;
  state.stats[def.statKey]++;
  state.stats.spentTotal += cost;
  var text = extra.text;
  _or346Log(state, pre.today, text);
  _or346Msg = '✔ ' + text;
  var out = { ok: true, cost: cost, msg: _or346Msg,
    delta: orgReportDelta(), factor: orgReportSpeedFactor('ops') };
  Object.keys(extra).forEach(function (k) { if (k !== 'text') out[k] = extra[k]; });
  return out;
}

/* 定汇报节奏档：三档里选一档，管三十天。已经是这一
 * 档就不重复花钱；一个单元都没人牵头时先补人。 */
function orgReportSetCadence(opts) {
  opts = _or346Opts(opts);
  var what = '定汇报节奏';
  var pre = _or346Precheck('cadence', what);
  if (!pre.ok) return pre;
  var tier = _or346Tier(opts.tier);
  if (!tier) {
    return { ok: false, reason: 'none',
      msg: '汇报节奏档没选对，从每月一报、每周一报加月报、每日晨报加周报月报三档里挑一档，钱一分没动。' };
  }
  var info = _or346Units(tier.desc);
  if (!info.execAvailable) {
    return { ok: false, reason: 'missing',
      msg: '十二个单元谁牵头交周报月报还看不清，先任命了负责人再定，钱一分没动。' };
  }
  if (!info.leadReady.ready) {
    return { ok: false, reason: 'state',
      msg: '十二个单元眼下都没人牵头，定了节奏也没人交，先任命了负责人再定，钱一分没动。' };
  }
  var active = _or346ActiveCadence(pre.st, pre.today);
  if (active && active.tier === tier.id) {
    return { ok: false, reason: 'state',
      msg: '汇报节奏眼下已经是「' + tier.label + '」，管到' +
        _or346Date(active.untilDay) + '，不用重复花这笔钱，钱一分没动。' };
  }
  var cost = ORG_REPORT_PARAMS.cadenceCosts[tier.id];
  var untilDay = pre.today + ORG_REPORT_PARAMS.cadenceDays - 1;
  var rhythm = _or346Rhythm(pre.today);
  return _or346Commit('cadence', pre, cost, what,
    '定汇报节奏：' + tier.label + '，发文与各中心对接', opts,
    function (state) {
      state.cadence = { tier: tier.id, day: pre.today,
        untilDay: untilDay, cost: cost, notified: 0 };
      return { tier: tier.id, label: tier.label,
        ready: info.leadReady.ready, vacantNames: info.leadReady.vacantNames,
        untilTxt: _or346Date(untilDay),
        text: '老板' + _or346Date(pre.today) + '把汇报节奏定成「' + tier.label +
          '」（' + tier.desc + '），花了 ' + _or346Money(cost) + '。十二个单元里 ' +
          info.leadReady.ready + ' 个有人牵头交' +
          (info.leadReady.vacantNames.length
            ? '，' + info.leadReady.vacantNames.join('、') + '还空着、没人牵头'
            : '') +
          '；下一期周报' + rhythm.weeklyDueTxt + '交、月报' +
          rhythm.monthlyDueTxt + '交，这一档管到' + _or346Date(untilDay) + '。' };
    });
}

/* 召集跨中心晨会：把各中心负责人请到一起对齐当天的
 * 事，管三十天。凑不齐两个中心就不开。 */
function orgReportMorning(opts) {
  opts = _or346Opts(opts);
  var what = '召集跨中心晨会';
  var pre = _or346Precheck('morning', what);
  if (!pre.ok) return pre;
  var info = _or346Units(_or346Tier('weekly').desc);
  if (!info.execAvailable) {
    return { ok: false, reason: 'missing',
      msg: '各中心负责人是谁还看不清，先任命了负责人再召集晨会，钱一分没动。' };
  }
  if (info.leadReady.ready < 2) {
    return { ok: false, reason: 'state',
      msg: '眼下只有 ' + info.leadReady.ready +
        ' 个中心有人牵头，跨中心晨会凑不齐两个中心，先任命了负责人再召集，钱一分没动。' };
  }
  var cost = ORG_REPORT_PARAMS.morningCost;
  var untilDay = pre.today + ORG_REPORT_PARAMS.morningDays - 1;
  var attendees = info.leadReady.ready;
  var vacant = info.leadReady.total - attendees;
  var leadNames = info.units.filter(function (u) { return !u.vacant; })
    .map(function (u) { return u.name + u.leadName; });
  return _or346Commit('morning', pre, cost, what,
    '召集跨中心晨会：各中心负责人当面对齐，会务与工时', opts,
    function (state) {
      state.morning = { day: pre.today, untilDay: untilDay, cost: cost,
        attendees: attendees, vacant: vacant, notified: 0 };
      return { attendees: attendees, vacant: vacant,
        untilTxt: _or346Date(untilDay),
        text: '老板' + _or346Date(pre.today) + '召集跨中心晨会，把 ' +
          attendees + ' 个中心的负责人请到一起（' + leadNames.join('、') +
          '），花了 ' + _or346Money(cost) + '。当天的事当面说清、谁接谁的活当场定下' +
          (vacant ? '；还有 ' + vacant + ' 个中心负责人空着，没人来' : '') +
          '，对齐的事管到' + _or346Date(untilDay) + '。' };
    });
}
/* 日界/懒结算：节奏档与晨会到期各提醒一次，重复调不
 * 重复记；没办过直接返回不落键。 */
function orgReportTick(day) {
  var out = { ended: 0 };
  if (!_or346HasState()) return out;
  var today = (day == null) ? _or346Day()
    : Math.min(_or346Day(), Math.round(_or346Num(day, 0, 100000, _or346Day())));
  var st = _or346Ensure();
  if (!st) return out;
  if (st.cadence && today > st.cadence.untilDay && !st.cadence.notified) {
    st.cadence.notified = 1;
    out.ended++;
    _or346Log(st, st.cadence.untilDay + 1, '汇报节奏「' +
      _or346Tier(st.cadence.tier).label + '」管到' +
      _or346Date(st.cadence.untilDay) +
      '为止，这一档先告一段落，老板可以再定一档。');
  }
  if (st.morning && today > st.morning.untilDay && !st.morning.notified) {
    st.morning.notified = 1;
    out.ended++;
    _or346Log(st, st.morning.untilDay + 1, '跨中心晨会对齐的事管到' +
      _or346Date(st.morning.untilDay) +
      '为止，这一轮先告一段落，老板可以再召集一场。');
  }
  return out;
}

/* ---------- 界面：总部总览一张卡，老板亲手管消息跑多快 ---------- */
function _or346Line(text) {
  return '<div class="orgreport-line" style="font-size:11.5px;font-weight:700;line-height:1.8">' +
    _or346Esc(text) + '</div>';
}
function _or346MutLine(text) {
  return '<div class="orgreport-line orgreport-muted" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">' +
    _or346Esc(text) + '</div>';
}
function orgReportCardHTML() {
  orgReportTick();
  var v = orgReportView();
  var msg = _or346Msg;
  _or346Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var fieldStyle = 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);background:transparent;color:inherit;font-weight:700';
  var boxStyle = 'border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)';
  var dis = function (cd) { return cd.canAct ? '' : ' disabled'; };
  var pct = Math.round(Math.abs(v.delta) * 10000) / 100;
  var deltaLine = v.delta > 0
    ? '● 眼下消息跑得顺，各中心办事约快 ' + pct + '%。'
    : '各中心办事如常，汇报节奏还没定、晨会还没开，或者定下的节奏与对齐的事已经到期。';
  /* 十二单元周报月报 */
  var summary;
  if (!v.execAvailable && !v.taskAvailable) {
    summary = _or346Line('○ 谁牵头交、交得及不及时，眼下都还看不清，先去任命负责人。');
  } else {
    var leadTxt = !v.execAvailable
      ? '○ 谁牵头还没定'
      : '十二个单元里 ' + v.leadReady.ready + ' 个有人牵头交周报月报' +
        (v.leadReady.vacantNames.length
          ? '，' + v.leadReady.vacantNames.join('、') + '没人牵头' : '');
    var timelyTxt = !v.taskAvailable
      ? '○ 上报及时率还看不清，督办的事还没记全'
      : v.timely.rate == null
        ? '○ 眼下没有到期事项，及时率还不用算'
        : v.timelyBand.label + ' 上报及时率 ' + v.timely.rate +
          '%（到期事项 ' + v.timely.due + ' 件，拖过期限 ' + v.timely.late + ' 件' +
          (v.timely.unmappedDue
            ? '；另有 ' + v.timely.unmappedDue + ' 件到期事项归不到十二个单元，没算进去'
            : '') + '）';
    summary = _or346Line(leadTxt + '。') + _or346Line(timelyTxt + '。') +
      _or346MutLine('及时率按督办账数：到期事项里没拖过期限的占多少。下一期周报' +
        v.rhythm.weeklyDueTxt + '交，月报' + v.rhythm.monthlyDueTxt + '交。');
  }
  var unitRows = v.units.map(function (u) { return _or346Line(u.note); }).join('');
  var cadenceBody = (v.cadence ? _or346Line(v.cadence.note)
      : _or346MutLine('还没定档，眼下先按周报每周五、月报每月五日走，老板亲手定一档管三十天。')) +
    '<div class="orgreport-actions"><select id="or346Tier" class="orgreport-field" style="' +
    fieldStyle + '" aria-label="汇报节奏档">' +
    v.tiers.map(function (t) {
      return '<option value="' + t.id + '"' +
        (v.cadence && v.cadence.tier === t.id ? ' selected' : '') + '>' +
        _or346Esc(t.label + ' · 花 ' + _or346Money(t.cost)) + '</option>';
    }).join('') + '</select>' +
    '<button class="actBtn orgreport-btn" data-orgreport-cadence="1" style="' +
    btnStyle + '"' + dis(v.cooldowns.cadence) + '>定汇报节奏</button></div>' +
    _or346MutLine('每月一报省事、每周一报跟得紧、每日晨报消息最快，档越高各中心对接的工时越多。');
  var morningBody = (v.morning ? _or346Line(v.morning.note)
      : _or346MutLine('还没召集晨会，把各中心负责人请到一起，当天的事当面说清。')) +
    '<div class="orgreport-actions"><button class="actBtn orgreport-btn" data-orgreport-morning="1" style="' +
    btnStyle + '"' + dis(v.cooldowns.morning) + '>召集跨中心晨会 · 花 ' +
    _or346Money(v.costs.morning) + '</button></div>' +
    _or346MutLine('谁接谁的活当场定下，省得在周报里来回等回话，对齐的事管三十天。');
  var coolLines = [
    ['汇报节奏', v.cooldowns.cadence], ['跨中心晨会', v.cooldowns.morning],
  ].filter(function (x) { return !x[1].canAct; })
    .map(function (x) {
      return _or346Line('▲ ' + x[0] + '刚办过，' + x[1].nextTxt + '之后再办。');
    }).join('');
  var logRows = v.log.map(function (x) {
    return '<div class="orgreport-log" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
      _or346Esc(_or346Date(x.day)) + ' ' + _or346Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass orgreport-card" id="orgReportCard" style="margin-bottom:12px"><h4>汇报协作与跨中心晨会</h4>' +
    '<div class="cpNote orgreport-note" style="margin:6px 0">十二个单元的周报、月报谁牵头交、交得及不及时，摆在明面上；' +
    '没人牵头的单元也摆在明面上。汇报节奏与跨中心晨会都由老板亲手办，每办一件真花钱，各有间隔，办成了各中心办事才利索。</div>' +
    (msg ? '<div class="orgreport-msg" role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">' + _or346Esc(msg) + '</div>' : '') +
    _or346MutLine('眼下是' + v.dateTxt + '。') +
    _or346Line(deltaLine) + coolLines +
    '<div class="orgreport-box" style="' + boxStyle + '"><div class="orgreport-title" style="font-size:13px;font-weight:800">十二单元周报月报</div>' +
    summary + unitRows + '</div>' +
    '<div class="orgreport-box" style="' + boxStyle + '"><div class="orgreport-title" style="font-size:13px;font-weight:800">定汇报节奏</div>' +
    cadenceBody + '</div>' +
    '<div class="orgreport-box" style="' + boxStyle + '"><div class="orgreport-title" style="font-size:13px;font-weight:800">跨中心晨会</div>' +
    morningBody + '</div>' +
    (logRows ? '<div class="orgreport-logs" style="margin-top:9px">' + logRows + '</div>' : '') +
    '</div>';
}
function _or346Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function orgReportBind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var val = function (sel) {
    var el = box.querySelector ? box.querySelector(sel) : null;
    return el ? el.value : '';
  };
  var run = function (fn, opts) {
    var r = fn(opts);
    if (r && r.needFounderConfirm && _or346Confirm(r.msg + '\n确认要办吗？')) {
      opts.founderConfirmed = true;
      r = fn(opts);
    }
    if (r && !r.ok && r.msg) _or346Msg = r.msg;
    if (typeof redraw === 'function') redraw();
  };
  box.querySelectorAll('[data-orgreport-cadence]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      run(orgReportSetCadence, { tier: val('#or346Tier') });
    });
  });
  box.querySelectorAll('[data-orgreport-morning]').forEach(function (btn) {
    btn.addEventListener('click', function () { run(orgReportMorning, {}); });
  });
}
function orgReportMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="orgReportBox"></div>';
  el.appendChild(card);
  var box = card.querySelector('#orgReportBox');
  if (!box) return;
  var draw = function () {
    var ae = document.activeElement;
    var key = ae && box.contains && box.contains(ae)
      ? (ae.id || (ae.getAttribute && Object.keys(ae.dataset || {})[0])) : null;
    box.innerHTML = orgReportCardHTML();
    orgReportBind(box, draw);
    if (key) {
      var next = box.querySelector('#' + key);
      if (next && next.focus) next.focus();
    }
  };
  draw();
}
