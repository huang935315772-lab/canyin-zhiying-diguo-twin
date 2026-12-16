/* ================= 集团组织 · 部门协调与人才梯队（sandbox/org-people-ops.js）v3.43 =================
 * 组织路线第八小步：十二个中心摆齐、岗位补上、目标定
 * 下之后，老板还要管两件人心上的事——中心与中心之间
 * 磨不磨合得来，底下有没有人接得上。部门间的别扭按
 * 眼下账面数：两位负责人的行事风格差多远（一个偏保
 * 守、一个偏激进最容易谈不拢）、哪个中心的负责人还
 * 空着没人拍板、区域督导吃不吃紧（吃紧时门店的事压
 * 到运营这边，跟谁对接都急）。最紧的几对摆出来并写
 * 明缘由，读不到的账明说暂缺、不编。老板亲手召集协
 * 调会把最紧的一对（也可自选一对）请到一张桌上谈，
 * 真扣钱，谈妥的默契管三十天。人才梯队只读名册派
 * 生：储备店长数运营中心区域经理、运营督导与店长教
 * 练的在职人数，中心骨干数副总监、办公室副主任、经
 * 理与主管的在职人数，再看有班底的中心里几个有骨干
 * 顶着，评出梯队厚不厚；老板亲手办培养计划真扣钱，
 * 管六十天。每件各有冷却，拒绝一律零副作用：对子没
 * 选对、眼下并不紧、名册里没人可培养、钱不够、冷却
 * 没到、大额那道门没过，一分不动、不落键。后果只经
 * 部门办事速度一处出口 orgPeopleSpeedFactor(中心)：
 * 它先读既有那几截（集团钱账一屏那截在最前，里面已
 * 含组织闭环、调整、盘点、编制、区域与高管；不在场
 * 依次退读），再乘协调与培养这一截（自身压在正负百
 * 分之零点八内），合并压在正负百分之五内，与前面几
 * 步同一合并口径。集成若保留原调用，改加
 * orgPeopleSpeedClaim(中心) 这一笔差额也行——两条路
 * 只走一条，不要既换出口又加差额。没办过这一截恒为
 * 零、恒等于既有那几截，开局恒为一；别扭再紧，没办
 * 协调会也不先拖慢谁。钱只经 GAME.mut.money.spend
 * 真扣（进人力账），过大额聚合门。状态挂
 * GAME.state.cross.orgpeople343（随全量克隆进存档，
 * 格式仍为 1），懒种子：第一次真办成一件才建，看卡、
 * 读快照只看不落键；台账记年月日并经 feedAdd 挂进公
 * 司动态。文案只写游戏世界里的事（哪两个中心谈不
 * 拢、为什么、梯队里有多少人），日期一律年月日；状
 * 态带字带形（■红·很紧、▲黄·有点紧、●绿·厚实），
 * 不只靠颜色；按钮不小于四十四像素；界面类名一律
 * orgpeople- 前缀。
 * 集成（集成组）接线点：
 *   - 本文件排在 fin-ledger-ops.js 之后拼入（读它那一
 *     截时全守卫，先后不致命，但按此序最稳）。
 *   - 办事耗时只改一处口径：talent.js 的
 *     _deptSpeedFactor(id) 回退链最前面（现链首
 *     finLedger342SpeedFactor 之前）加一行
 *     orgPeopleSpeedFactor，它内部已含钱账、闭环、调
 *     整、盘点、编制、区域与高管那几截，不要再乘一
 *     遍、不要再叠一层封顶；或保留原链、另加
 *     orgPeopleSpeedClaim(d.id) 差额，二选一，不要两
 *     条路都走。
 *   - 总部总览挂 orgPeopleMount(el) 一行（想排在组织
 *     几张卡之后，就排在 hq.js 里 orgLoopMount(B) 之
 *     后调用）；或自摆 orgPeopleCardHTML() 后调
 *     orgPeopleBind(box, 重画函数)。
 *   - 日界调 orgPeopleTick(day) 一行（默契与培养到期
 *     提醒，不调也不丢账，打开卡片会懒结算）；读档后
 *     调 orgPeopleRestore(存档里的 cross.orgpeople343，
 *     旧档传 undefined) 清洗残留、防串档；save.js 读
 *     档段照 orgloop340 那行同法加一行 orgpeople343。
 *   - 本摊只经办事速度咬合，不进明日来客的预读，不需
 *     登记来客残差指纹。
 * 入口：orgPeopleView() 一屏读数、orgPeopleKpis()、
 * orgPeopleCoordinate(opts) 召集协调会、
 * orgPeopleTrain(opts) 办培养计划、orgPeopleDelta()
 * 协调与培养这一截、orgPeopleSpeedFactor(中心) 办事
 * 快慢单一出口、orgPeopleSpeedClaim(中心) 差额认领、
 * orgPeopleTick(day)、orgPeopleRestore(存档)、
 * orgPeopleCardHTML()、orgPeopleBind(box, 重画)、
 * orgPeopleMount(el)。 */
var ORG_PEOPLE_PARAMS = {
  coordCost: 10000,          /* 召集协调会：会务与两边人手的工时 */
  coordDays: 30,             /* 谈妥的默契管三十天 */
  coordCooldownDays: 30,     /* 协调会三十天内只召集一场 */
  coordGain: 0.004,          /* 谈妥之后对接顺了的好处 */
  trainCost: 20000,          /* 培养计划：带教、轮岗与课程 */
  trainDays: 60,             /* 一轮培养管六十天 */
  trainCooldownDays: 60,     /* 培养计划六十天内只办一轮 */
  trainGain: 0.004,          /* 梯队有人顶得上的好处 */
  styleGap2Score: 30,        /* 一个偏保守、一个偏激进 */
  styleGap1Score: 12,        /* 风格差一档 */
  vacantOneScore: 26,        /* 一边负责人还空着 */
  vacantBothScore: 44,       /* 两边都空着 */
  regionTightScore: 18,      /* 区域吃紧，压到运营这边 */
  tightScore: 26,            /* 够上「有点紧」的线 */
  veryTightScore: 40,        /* 够上「很紧」的线 */
  listScore: 12,             /* 够上摆出来看的线 */
  topPairs: 5,               /* 卡上摆最紧的几对 */
  deltaFloor: -0.008,        /* 这一截自身压在正负百分之零点八内 */
  deltaCap: 0.008,
  combinedFloor: 0.95,       /* 与前面几截合并后压在正负百分之五内 */
  combinedCap: 1.05,
  logCap: 40,
};
/* 十二个单元与现有中心的对应（与高管、闭环那两本账同
 * 一口径）：primaryDeptId 为现有中心原账，null 为尚无
 * 独立班底。 */
var _op343Centers = [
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
var _op343StyleRank = { conservative: 0, steady: 1, aggressive: 2 };
var _op343StyleLabel = { conservative: '保守', steady: '稳健', aggressive: '激进' };
var _op343Msg = '';

function _op343Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _op343Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _op343Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _op343Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _op343Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _op343Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _op343Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _op343Center(id) {
  for (var i = 0; i < _op343Centers.length; i++) if (_op343Centers[i].id === id) return _op343Centers[i];
  return null;
}

/* ---------- 状态：挂 cross.orgpeople343，懒种子、坏档清洗 ---------- */
function _op343HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orgpeople343 && typeof GAME.state.cross.orgpeople343 === 'object' && !Array.isArray(GAME.state.cross.orgpeople343)); } catch (e) { return false; }
}
function _op343Blank() {
  return { v: 1, lastCoordDay: null, lastTrainDay: null,
    coord: null, train: null,
    stats: { coords: 0, trains: 0, spentTotal: 0 },
    log: [] };
}
function _op343DayOrNull(v, today) {
  return (v == null || !isFinite(+v)) ? null
    : Math.min(today, Math.round(_op343Num(v, 0, 100000, 0)));
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进
 * 来；协调的对子只认十二个单元里两个不同的，默契与
 * 培养的期限从起算日算起封顶，坏档把 untilDay 写到
 * 天荒地老不能让早过期的那轮复活；人数与台账统计截
 * 断封顶。 */
function _op343Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _op343Day();
  var out = _op343Blank();
  out.lastCoordDay = _op343DayOrNull(st.lastCoordDay, today);
  out.lastTrainDay = _op343DayOrNull(st.lastTrainDay, today);
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    coords: Math.round(_op343Num(stats.coords, 0, 100000, 0)),
    trains: Math.round(_op343Num(stats.trains, 0, 100000, 0)),
    spentTotal: Math.round(_op343Num(stats.spentTotal, 0, 100000000, 0)),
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
    var until = Math.round(_op343Num(raw.untilDay, 0, today + days - 1, 0));
    until = Math.min(until, day + days - 1);
    return { day: day, untilDay: until, cost: fee, notified: raw.notified ? 1 : 0 };
  };
  var co = cleanRec(st.coord, ORG_PEOPLE_PARAMS.coordDays,
    ORG_PEOPLE_PARAMS.coordCost, out.lastCoordDay, out.stats.coords);
  if (co && _op343Center(st.coord.pairA) && _op343Center(st.coord.pairB) &&
      st.coord.pairA !== st.coord.pairB) {
    out.coord = { pairA: st.coord.pairA, pairB: st.coord.pairB,
      day: co.day, untilDay: co.untilDay, cost: co.cost, notified: co.notified };
    /* 冷却从记录本身派生：上次日子被抹掉也绕不过间隔。 */
    if (out.lastCoordDay == null || out.lastCoordDay < co.day) out.lastCoordDay = co.day;
  }
  var tr = cleanRec(st.train, ORG_PEOPLE_PARAMS.trainDays,
    ORG_PEOPLE_PARAMS.trainCost, out.lastTrainDay, out.stats.trains);
  if (tr) {
    out.train = { day: tr.day, untilDay: tr.untilDay, cost: tr.cost,
      reserve: Math.round(_op343Num(st.train.reserve, 0, 100000, 0)),
      core: Math.round(_op343Num(st.train.core, 0, 100000, 0)),
      notified: tr.notified };
    if (out.lastTrainDay == null || out.lastTrainDay < tr.day) out.lastTrainDay = tr.day;
  }
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .map(function (x) { return { day: Math.min(today, Math.round(_op343Num(x.day, 0, 100000, 0))), text: String(x.text).slice(0, 420) }; })
    .sort(function (a, b) { return b.day - a.day; })
    .slice(0, ORG_PEOPLE_PARAMS.logCap);
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _op343Peek() {
  if (!_op343HasState()) return null;
  try { return _op343Clean(JSON.parse(JSON.stringify(GAME.state.cross.orgpeople343))); } catch (e) { return null; }
}
function _op343Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_op343HasState()) GAME.state.cross.orgpeople343 = _op343Blank();
  var cleaned = _op343Clean(GAME.state.cross.orgpeople343);
  GAME.state.cross.orgpeople343 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 orgpeople343，旧档传
 * undefined 删掉残留，上一局卡上的话不带进这一局。 */
function orgPeopleRestore(saved) {
  if (arguments.length === 0) return _op343Peek();
  _op343Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _op343Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.orgpeople343 = cleaned;
  else delete GAME.state.cross.orgpeople343;
  return _op343Peek();
}
function _op343Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORG_PEOPLE_PARAMS.logCap) st.log.length = ORG_PEOPLE_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', '创始人', text, '组织'); } catch (e) {}
}
function _op343Spend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'orgpeople343', id: 'hq' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _op343Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _op343Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _op343GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _op343GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 读现有账：高管风格、空岗、区域吃紧、名册 ---------- */
/* 高管账：读不到明说暂缺，谁带哪个中心一个不编。 */
function _op343Execs() {
  try {
    if (typeof orgExecList === 'function') {
      var list = orgExecList();
      if (Array.isArray(list) && list.length) return list;
    }
  } catch (e) {}
  return null;
}
/* 老板已在组织闭环里补上的岗位：有人拍板了，不再算空
 * 岗；补上的人什么风格那本账没记，不替他编。 */
function _op343Appointed() {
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
/* 区域吃紧：读区域那本账，读不到明说暂缺、不硬算。 */
function _op343TightRegions() {
  try {
    if (typeof orgRegionView === 'function') {
      var v = orgRegionView();
      if (v && v.totals && Array.isArray(v.totals.tightRegions)) {
        return { known: true, list: v.totals.tightRegions.slice(0, 12).map(String) };
      }
    }
  } catch (e) {}
  return { known: false, list: [] };
}
function _op343RosterRows() {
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
/* 十二个中心眼下谁在带、什么风格、空没空着。 */
function _op343Leads() {
  var execs = _op343Execs();
  if (!execs) return { available: false, leads: [] };
  var byId = {};
  execs.forEach(function (e) { if (e && e.centerId) byId[e.centerId] = e; });
  var appointed = _op343Appointed();
  var leads = _op343Centers.map(function (c, ix) {
    var e = byId[c.id];
    if (e && !e.vacant && e.name) {
      var style = _op343StyleRank[e.style] != null ? e.style : null;
      return { id: c.id, name: c.name, ix: ix, vacant: false,
        leadName: String(e.name).slice(0, 20), style: style,
        styleLabel: style ? (_op343StyleLabel[style]) : null };
    }
    if (appointed[c.id]) {
      return { id: c.id, name: c.name, ix: ix, vacant: false,
        leadName: String(appointed[c.id]).slice(0, 20),
        style: null, styleLabel: null };
    }
    return { id: c.id, name: c.name, ix: ix, vacant: true,
      leadName: null, style: null, styleLabel: null };
  });
  return { available: true, leads: leads };
}
function _op343Band(score) {
  return score >= ORG_PEOPLE_PARAMS.veryTightScore ? { id: 'red', label: '■ 红·很紧' }
    : score >= ORG_PEOPLE_PARAMS.tightScore ? { id: 'yellow', label: '▲ 黄·有点紧' }
    : { id: 'green', label: '● 绿·还顺' };
}
/* 两两磨合：风格差、空岗、区域吃紧三样按眼下账面数，
 * 同一本账算多少遍都是同一个数。区域吃紧时门店的事
 * 压到运营这边，凡是跟运营管理中心对接的都急一截。 */
function _op343Friction() {
  var leadsInfo = _op343Leads();
  var region = _op343TightRegions();
  if (!leadsInfo.available) {
    return { available: false, pairs: [], tightCount: 0, listedCount: 0,
      regionKnown: region.known, tightRegions: region.list,
      missing: ['高管账'] };
  }
  var pairs = [];
  var leads = leadsInfo.leads;
  for (var i = 0; i < leads.length; i++) {
    for (var j = i + 1; j < leads.length; j++) {
      var a = leads[i], b = leads[j];
      var score = 0, reasons = [];
      if (a.style && b.style) {
        var gap = Math.abs(_op343StyleRank[a.style] - _op343StyleRank[b.style]);
        if (gap >= 2) {
          score += ORG_PEOPLE_PARAMS.styleGap2Score;
          reasons.push(a.leadName + '偏' + a.styleLabel + '、' + b.leadName +
            '偏' + b.styleLabel + '，一个想稳着来、一个想抢着上，步子迈不到一块');
        } else if (gap === 1) {
          score += ORG_PEOPLE_PARAMS.styleGap1Score;
          reasons.push(a.leadName + '偏' + a.styleLabel + '、' + b.leadName +
            '偏' + b.styleLabel + '，行事差一档，谈事要多磨一轮');
        }
      }
      if (a.vacant && b.vacant) {
        score += ORG_PEOPLE_PARAMS.vacantBothScore;
        reasons.push('两边负责人都还空着，事没人拍板，只能互相等');
      } else if (a.vacant || b.vacant) {
        var empty = a.vacant ? a : b, other = a.vacant ? b : a;
        score += ORG_PEOPLE_PARAMS.vacantOneScore;
        reasons.push(empty.name + '负责人还空着，' + other.name +
          '递过去的事没人拍板，回话总要等');
      }
      if (region.known && region.list.length && (a.id === 'ops' || b.id === 'ops')) {
        score += ORG_PEOPLE_PARAMS.regionTightScore;
        reasons.push(region.list.join('、') + '区域督导吃紧，门店的事压到运营这边，对接都赶着要回话');
      }
      if (score >= ORG_PEOPLE_PARAMS.listScore) {
        var band = _op343Band(score);
        pairs.push({ a: a.id, b: b.id, aName: a.name, bName: b.name,
          aLead: a.leadName, bLead: b.leadName,
          aVacant: a.vacant, bVacant: b.vacant, score: score,
          band: band, reasons: reasons,
          note: band.label + ' ' + a.name + ' × ' + b.name + '：' +
            reasons.join('；') + '。' });
      }
    }
  }
  pairs.sort(function (x, y) {
    return (y.score - x.score) ||
      (x.a < y.a ? -1 : x.a > y.a ? 1 : 0) ||
      (x.b < y.b ? -1 : x.b > y.b ? 1 : 0);
  });
  return { available: true,
    pairs: pairs.slice(0, ORG_PEOPLE_PARAMS.topPairs),
    allPairs: pairs,
    tightCount: pairs.filter(function (p) { return p.score >= ORG_PEOPLE_PARAMS.tightScore; }).length,
    listedCount: pairs.length,
    regionKnown: region.known, tightRegions: region.list,
    missing: region.known ? [] : ['区域督导吃紧与否'] };
}
/* 人才梯队只读派生：储备店长数运营中心带店的那几
 * 岗，中心骨干数带队层级，再看有班底的中心几个有骨
 * 干顶着。名册没摆出来就暂缺，不编人数。 */
var _op343ReserveSlots = ['区域经理', '运营督导', '店长教练'];
var _op343CoreLevels = ['副总监', '办公室副主任', '经理', '主管'];
function _op343Bench() {
  var rows = _op343RosterRows();
  if (!rows) {
    return { available: false, reserve: null, core: null, successors: null,
      covered: null, coverTotal: null, rating: null, sampleNames: [],
      note: '○ 总部名册还没摆出来，储备店长与中心骨干有多少人暂缺，先不编。' };
  }
  var reserveRows = rows.filter(function (e) {
    return e.dept === 'ops' &&
      (_op343ReserveSlots.indexOf(e.slot) >= 0 ||
       _op343ReserveSlots.indexOf(e.pos) >= 0);
  });
  var coreRows = rows.filter(function (e) {
    return _op343CoreLevels.indexOf(e.level) >= 0;
  });
  var successors = rows.filter(function (e) { return e.succ === '已指定'; }).length;
  var coreDepts = {};
  coreRows.forEach(function (e) { if (e.dept) coreDepts[e.dept] = 1; });
  var withBase = _op343Centers.filter(function (c) { return c.primaryDeptId; });
  var covered = withBase.filter(function (c) { return coreDepts[c.primaryDeptId]; }).length;
  var reserve = reserveRows.length, core = coreRows.length;
  var rating = (reserve >= 10 && core >= 30 && covered >= withBase.length - 1)
    ? { id: 'green', label: '● 绿·厚实' }
    : (reserve >= 5 && core >= 15)
      ? { id: 'yellow', label: '▲ 黄·够用' }
      : { id: 'red', label: '■ 红·单薄' };
  var sampleNames = reserveRows.slice().sort(function (x, y) {
    return ((+y.ability || 0) - (+x.ability || 0)) ||
      ((+y.perf || 0) - (+x.perf || 0));
  }).slice(0, 3).map(function (e) { return String(e.name).slice(0, 20); });
  return { available: true, reserve: reserve, core: core,
    successors: successors, covered: covered, coverTotal: withBase.length,
    rating: rating, sampleNames: sampleNames,
    note: rating.label + ' 储备店长 ' + reserve + ' 人（运营中心区域经理、运营督导与店长教练），' +
      '中心骨干 ' + core + ' 人（副总监、办公室副主任、经理与主管），' +
      '有班底的 ' + withBase.length + ' 个中心里 ' + covered + ' 个有骨干顶着' +
      (successors ? '，已指定的继任者 ' + successors + ' 人' : '') + '。' };
}

/* ---------- 一屏读数（不落键） ---------- */
function _op343Cooldown(st, lastDay, days) {
  var today = _op343Day();
  var nextDay = (st && lastDay != null && today - lastDay < days)
    ? lastDay + days : null;
  return { canAct: nextDay == null, nextTxt: nextDay != null ? _op343Date(nextDay) : '' };
}
function orgPeopleView() {
  var today = _op343Day();
  var st = _op343Peek();
  var friction = _op343Friction();
  var bench = _op343Bench();
  var coord = (st && st.coord && today >= st.coord.day && today <= st.coord.untilDay) ? {
    pairA: st.coord.pairA, pairB: st.coord.pairB,
    aName: _op343Center(st.coord.pairA).name,
    bName: _op343Center(st.coord.pairB).name,
    day: st.coord.day, untilDay: st.coord.untilDay,
    untilTxt: _op343Date(st.coord.untilDay),
    note: '● ' + _op343Date(st.coord.day) + '协调会把' +
      _op343Center(st.coord.pairA).name + '与' +
      _op343Center(st.coord.pairB).name +
      '请到一张桌上谈妥了，默契管到' + _op343Date(st.coord.untilDay) + '。',
  } : null;
  var train = (st && st.train && today >= st.train.day && today <= st.train.untilDay) ? {
    day: st.train.day, untilDay: st.train.untilDay,
    untilTxt: _op343Date(st.train.untilDay),
    reserve: st.train.reserve, core: st.train.core,
    note: '● ' + _op343Date(st.train.day) + '办的培养计划管到' +
      _op343Date(st.train.untilDay) + '，这一轮带着储备店长 ' +
      st.train.reserve + ' 人、中心骨干 ' + st.train.core + ' 人练。',
  } : null;
  return {
    today: today, dateTxt: _op343Date(today), engaged: !!st,
    friction: { available: friction.available, pairs: friction.pairs,
      tightCount: friction.tightCount, listedCount: friction.listedCount,
      regionKnown: friction.regionKnown, tightRegions: friction.tightRegions,
      missing: friction.missing },
    bench: bench, coord: coord, train: train,
    delta: orgPeopleDelta(),
    cooldowns: {
      coord: _op343Cooldown(st, st && st.lastCoordDay, ORG_PEOPLE_PARAMS.coordCooldownDays),
      train: _op343Cooldown(st, st && st.lastTrainDay, ORG_PEOPLE_PARAMS.trainCooldownDays),
    },
    costs: { coord: ORG_PEOPLE_PARAMS.coordCost, train: ORG_PEOPLE_PARAMS.trainCost },
    stats: st ? st.stats : { coords: 0, trains: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function orgPeopleKpis() {
  var v = orgPeopleView();
  return [
    ['部门磨合', !v.friction.available ? '高管账暂缺'
      : v.friction.tightCount ? v.friction.tightCount + ' 对有点紧'
      : '各中心还顺',
      !v.friction.available ? '读不到就不编'
        : v.friction.pairs.length
          ? '最紧的是' + v.friction.pairs[0].aName + ' × ' + v.friction.pairs[0].bName
          : '没有谈不拢的对子'],
    ['协调会', v.coord ? '默契管到' + v.coord.untilTxt : '还没召集',
      v.coord ? v.coord.aName + '与' + v.coord.bName + '谈妥了'
        : '把最紧的一对请到一张桌上谈'],
    ['人才梯队', !v.bench.available ? '名册暂缺'
      : v.bench.rating.label + '，储备店长 ' + v.bench.reserve + ' 人',
      !v.bench.available ? '读不到就不编人数'
        : '中心骨干 ' + v.bench.core + ' 人，有班底的中心 ' +
          v.bench.covered + '/' + v.bench.coverTotal + ' 有骨干顶着'],
    ['培养计划', v.train ? '管到' + v.train.untilTxt : '还没办',
      v.train ? '这一轮带着 ' + (v.train.reserve + v.train.core) + ' 人练'
        : '老板亲手办一轮，管六十天'],
  ];
}

/* ---------- 因果单一出口：部门办事速度 ---------- */
/* 协调与培养这一截（只供摆数）：默契管着、培养管着各
 * 添一点；没办过、到期恒为零。集成处不要拿它再乘一
 * 遍，用下面的 orgPeopleSpeedFactor 或差额认领。 */
function orgPeopleDelta() {
  var st = _op343Peek();
  if (!st) return 0;
  var today = _op343Day();
  var d = 0;
  if (st.coord && today >= st.coord.day && today <= st.coord.untilDay) d += ORG_PEOPLE_PARAMS.coordGain;
  if (st.train && today >= st.train.day && today <= st.train.untilDay) d += ORG_PEOPLE_PARAMS.trainGain;
  d = Math.max(ORG_PEOPLE_PARAMS.deltaFloor, Math.min(ORG_PEOPLE_PARAMS.deltaCap, d));
  return Math.round(d * 10000) / 10000;
}
/* 既有那几截：集团钱账一屏合并后的办事快慢（已含组
 * 织闭环、调整、盘点、编制、区域与高管），在场才
 * 读；不在场依次退读闭环、调整、组织管理页、编制、
 * 区域、高管；都不在场为一。 */
function _op343BaseFactor(deptId) {
  var fns = [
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
/* 办事快慢单一出口：既有那几截乘协调与培养这一截，
 * 合并压在正负百分之五内。人心顺了利索所有中心，不
 * 分部门；没办过时恒等于既有那几截，开局恒为一。 */
function orgPeopleSpeedFactor(deptId) {
  var base = _op343BaseFactor(deptId);
  var combined = base * (1 + orgPeopleDelta());
  combined = Math.max(ORG_PEOPLE_PARAMS.combinedFloor,
    Math.min(ORG_PEOPLE_PARAMS.combinedCap, combined));
  return Math.round(combined * 10000) / 10000;
}
/* 差额认领：集成若保留原调用，只加这一笔差额即得合并
 * 后的快慢。换出口与加差额二选一，不要两条路都走。 */
function orgPeopleSpeedClaim(deptId) {
  /* 没办过这一截恒为零：既有那几截已超合并线时，也不借
   * 差额之名倒扣回去。 */
  if (!(orgPeopleDelta() > 0)) return 0;
  var base = _op343BaseFactor(deptId);
  return Math.round((orgPeopleSpeedFactor(deptId) - base) * 10000) / 10000;
}

/* ---------- 老板亲手：两件事 ---------- */
var _op343Kinds = {
  coord: { lastKey: 'lastCoordDay', days: ORG_PEOPLE_PARAMS.coordCooldownDays,
    statKey: 'coords', waitTxt: '刚谈妥的默契先跑一阵子看看' },
  train: { lastKey: 'lastTrainDay', days: ORG_PEOPLE_PARAMS.trainCooldownDays,
    statKey: 'trains', waitTxt: '这一轮先练一阵子看看' },
};
function _op343Precheck(kind, what) {
  var today = _op343Day();
  var st = _op343Peek();
  var def = _op343Kinds[kind];
  if (st && st[def.lastKey] != null && today - st[def.lastKey] < def.days) {
    return { ok: false, reason: 'cooldown',
      msg: what + _op343Date(st[def.lastKey]) + '刚办过，' +
        _op343Date(st[def.lastKey] + def.days) + '之后再办——' +
        def.waitTxt + '，钱一分没动。' };
  }
  return { ok: true, today: today, st: st };
}
/* 共用一道关：冷却在调用方先查，现金与大额门都过了
 * 才真扣钱，花成之后才记账。拒绝零副作用。 */
function _op343Commit(kind, pre, cost, what, why, opts, apply) {
  var cash = _op343Cash();
  if (cash != null && cash < cost) {
    return { ok: false, reason: 'cash', cost: cost, cash: cash,
      msg: '账上现金只有 ' + _op343Money(cash) + '，' + what + '要 ' + _op343Money(cost) +
        '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _op343Gate(cost, opts, what);
  if (blocked) return blocked;
  if (!_op343Spend(cost, why)) {
    _op343GateRollback(opts);
    return { ok: false, reason: 'cash', cost: cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _op343GateCommit(opts);
  var state = _op343Ensure();
  var extra = apply(state) || {};
  var def = _op343Kinds[kind];
  state[def.lastKey] = pre.today;
  state.stats[def.statKey]++;
  state.stats.spentTotal += cost;
  var text = extra.text;
  _op343Log(state, pre.today, text);
  _op343Msg = '✔ ' + text;
  var out = { ok: true, cost: cost, msg: _op343Msg,
    delta: orgPeopleDelta(), factor: orgPeopleSpeedFactor('ops') };
  Object.keys(extra).forEach(function (k) { if (k !== 'text') out[k] = extra[k]; });
  return out;
}

/* 召集协调会：默认请最紧的一对，也可自选一对；眼下
 * 并不紧就不花这笔钱。 */
function orgPeopleCoordinate(opts) {
  opts = _op343Opts(opts);
  var what = '召集协调会';
  var pre = _op343Precheck('coord', what);
  if (!pre.ok) return pre;
  var friction = _op343Friction();
  if (!friction.available) {
    return { ok: false, reason: 'missing',
      msg: '高管账暂缺，哪两个中心谈不拢先看不清，不编，钱一分没动。' };
  }
  var pair = null;
  if (opts.pairA != null || opts.pairB != null) {
    var ca = _op343Center(opts.pairA), cb = _op343Center(opts.pairB);
    if (!ca || !cb || ca.id === cb.id) {
      return { ok: false, reason: 'none',
        msg: '要请的两个中心没选对，从十二个中心里挑两个不同的，钱一分没动。' };
    }
    pair = friction.allPairs.filter(function (p) {
      return (p.a === ca.id && p.b === cb.id) || (p.a === cb.id && p.b === ca.id);
    })[0] || null;
    if (pair && pair.aVacant && pair.bVacant) {
      return { ok: false, reason: 'state',
        msg: ca.name + '与' + cb.name + '两边负责人都还空着，没人能坐下来谈，先任命了人再召集，钱一分没动。' };
    }
    if (!pair) {
      return { ok: false, reason: 'state',
        msg: ca.name + '与' + cb.name + '眼下还顺，没有谈不拢的地方，不用花这笔钱，钱一分没动。' };
    }
  } else {
    pair = friction.allPairs.filter(function (p) { return !(p.aVacant && p.bVacant); })[0] || null;
    if (!pair) {
      return { ok: false, reason: 'state',
        msg: '眼下各中心还顺，没有谈不拢的对子，不用花这笔钱，钱一分没动。' };
    }
  }
  var cost = ORG_PEOPLE_PARAMS.coordCost;
  var untilDay = pre.today + ORG_PEOPLE_PARAMS.coordDays - 1;
  return _op343Commit('coord', pre, cost, what,
    '召集协调会：请' + pair.aName + '与' + pair.bName + '坐下来谈，会务与工时', opts,
    function (state) {
      state.coord = { pairA: pair.a, pairB: pair.b, day: pre.today,
        untilDay: untilDay, cost: cost, notified: 0 };
      return { pairA: pair.a, pairB: pair.b, score: pair.score,
        untilTxt: _op343Date(untilDay),
        text: '老板' + _op343Date(pre.today) + '召集协调会，把' + pair.aName +
          '与' + pair.bName + '请到一张桌上谈（' + pair.reasons.join('；') +
          '），花了 ' + _op343Money(cost) + '。两边把对接的规矩定下来，默契管到' +
          _op343Date(untilDay) + '。' };
    });
}

/* 办培养计划：按眼下名册的储备店长与中心骨干人数带
 * 一轮，管六十天。 */
function orgPeopleTrain(opts) {
  opts = _op343Opts(opts);
  var what = '办培养计划';
  var pre = _op343Precheck('train', what);
  if (!pre.ok) return pre;
  var bench = _op343Bench();
  if (!bench.available) {
    return { ok: false, reason: 'missing',
      msg: '总部名册还没摆出来，储备店长与中心骨干有多少人暂缺，先不编人数，钱一分没动。' };
  }
  if (!bench.reserve && !bench.core) {
    return { ok: false, reason: 'state',
      msg: '名册里眼下还没有储备店长与中心骨干可培养，先把人招进来、提上来再办，钱一分没动。' };
  }
  var cost = ORG_PEOPLE_PARAMS.trainCost;
  var untilDay = pre.today + ORG_PEOPLE_PARAMS.trainDays - 1;
  return _op343Commit('train', pre, cost, what,
    '办培养计划：储备店长与中心骨干带教轮岗', opts,
    function (state) {
      state.train = { day: pre.today, untilDay: untilDay, cost: cost,
        reserve: bench.reserve, core: bench.core, notified: 0 };
      return { reserve: bench.reserve, core: bench.core,
        rating: bench.rating.id, untilTxt: _op343Date(untilDay),
        text: '老板' + _op343Date(pre.today) + '办了一轮培养计划，带着储备店长 ' +
          bench.reserve + ' 人、中心骨干 ' + bench.core +
          ' 人带教轮岗，花了 ' + _op343Money(cost) + '，这一轮管到' +
          _op343Date(untilDay) + '。眼下梯队' +
          bench.rating.label.replace(/^[●▲■] [绿黄红]·/, '') +
          '，练完再看接不接得上。' };
    });
}
/* 日界/懒结算：默契与培养到期各提醒一次，重复调不重
 * 复记；没办过直接返回不落键。 */
function orgPeopleTick(day) {
  var out = { ended: 0 };
  if (!_op343HasState()) return out;
  var today = (day == null) ? _op343Day()
    : Math.min(_op343Day(), Math.round(_op343Num(day, 0, 100000, _op343Day())));
  var st = _op343Ensure();
  if (!st) return out;
  if (st.coord && today > st.coord.untilDay && !st.coord.notified) {
    st.coord.notified = 1;
    out.ended++;
    _op343Log(st, st.coord.untilDay + 1, _op343Center(st.coord.pairA).name +
      '与' + _op343Center(st.coord.pairB).name + '协调会谈妥的默契管到' +
      _op343Date(st.coord.untilDay) + '为止，这一轮先告一段落，哪对又紧了老板可以再召集一场。');
  }
  if (st.train && today > st.train.untilDay && !st.train.notified) {
    st.train.notified = 1;
    out.ended++;
    _op343Log(st, st.train.untilDay + 1, '培养计划管到' +
      _op343Date(st.train.untilDay) +
      '为止，这一轮带教轮岗先告一段落，老板可以再办一轮。');
  }
  return out;
}

/* ---------- 界面：总部总览一张卡，老板亲手管人心 ---------- */
function _op343Line(text) {
  return '<div class="orgpeople-line" style="font-size:11.5px;font-weight:700;line-height:1.8">' +
    _op343Esc(text) + '</div>';
}
function _op343MutLine(text) {
  return '<div class="orgpeople-line orgpeople-muted" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">' +
    _op343Esc(text) + '</div>';
}
function orgPeopleCardHTML() {
  orgPeopleTick();
  var v = orgPeopleView();
  var msg = _op343Msg;
  _op343Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var fieldStyle = 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);background:transparent;color:inherit;font-weight:700';
  var boxStyle = 'border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)';
  var dis = function (cd) { return cd.canAct ? '' : ' disabled'; };
  var pct = Math.round(Math.abs(v.delta) * 10000) / 100;
  var deltaLine = v.delta > 0
    ? '● 眼下人心顺，各中心办事约快 ' + pct + '%。'
    : '各中心办事如常，协调会与培养计划都还没办，或者默契与培养已经到期。';
  /* 部门间磨合 */
  var frictionBody;
  if (!v.friction.available) {
    frictionBody = _op343Line('○ 高管账暂缺，哪两个中心谈不拢先看不清，不编。');
  } else if (!v.friction.pairs.length) {
    frictionBody = _op343Line('● 绿·还顺 眼下各中心谈得拢，没有要请到一张桌上的对子。');
  } else {
    frictionBody = _op343MutLine('十二个中心两两看过来，眼下 ' +
        v.friction.tightCount + ' 对有点紧，最紧的几对是：') +
      v.friction.pairs.map(function (p) { return _op343Line(p.note); }).join('') +
      (v.friction.missing.length
        ? _op343MutLine('○ ' + v.friction.missing.join('、') + '暂缺，这一样没算进去。')
        : '') +
      '<div class="orgpeople-actions"><select id="op343Pair" class="orgpeople-field" style="' +
      fieldStyle + '" aria-label="要请的两个中心">' +
      v.friction.pairs.filter(function (p) { return !(p.aVacant && p.bVacant); })
        .map(function (p) {
          return '<option value="' + p.a + '|' + p.b + '">' +
            _op343Esc(p.aName + ' × ' + p.bName) + '</option>';
        }).join('') + '</select>' +
      '<button class="actBtn orgpeople-btn" data-orgpeople-coord="1" style="' +
      btnStyle + '"' + dis(v.cooldowns.coord) + '>召集协调会 · 花 ' +
      _op343Money(v.costs.coord) + '</button></div>' +
      _op343MutLine('把选中的两个中心请到一张桌上谈，谈妥的默契管三十天。');
  }
  if (v.coord) frictionBody = _op343Line(v.coord.note) + frictionBody;
  /* 人才梯队 */
  var benchBody = _op343Line(v.bench.note) +
    (v.bench.available && v.bench.sampleNames.length
      ? _op343MutLine('储备店长里眼下最能打的是' + v.bench.sampleNames.join('、') + '。')
      : '') +
    (v.train ? _op343Line(v.train.note)
      : _op343MutLine('还没办培养计划，办一轮管六十天。')) +
    '<div class="orgpeople-actions"><button class="actBtn orgpeople-btn" data-orgpeople-train="1" style="' +
    btnStyle + '"' + dis(v.cooldowns.train) + '>办培养计划 · 花 ' +
    _op343Money(v.costs.train) + '</button></div>' +
    _op343MutLine('带着储备店长与中心骨干带教轮岗，往后哪家店、哪个中心缺人，梯队里有人接得上。');
  var coolLines = [
    ['协调会', v.cooldowns.coord], ['培养计划', v.cooldowns.train],
  ].filter(function (x) { return !x[1].canAct; })
    .map(function (x) {
      return _op343Line('▲ ' + x[0] + '刚办过，' + x[1].nextTxt + '之后再办。');
    }).join('');
  var logRows = v.log.map(function (x) {
    return '<div class="orgpeople-log" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
      _op343Esc(_op343Date(x.day)) + ' ' + _op343Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass orgpeople-card" id="orgPeopleCard" style="margin-bottom:12px"><h4>部门协调与人才梯队</h4>' +
    '<div class="cpNote orgpeople-note" style="margin:6px 0">哪个中心跟哪个中心谈不拢、为什么，摆在明面上；' +
    '储备店长与中心骨干有多少人、梯队厚不厚，也摆在明面上。' +
    '协调会与培养计划都由老板亲手办，每办一件真花钱，各有间隔，办成了各中心办事才利索。</div>' +
    (msg ? '<div class="orgpeople-msg" role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">' + _op343Esc(msg) + '</div>' : '') +
    _op343MutLine('眼下是' + v.dateTxt + '。') +
    _op343Line(deltaLine) + coolLines +
    '<div class="orgpeople-box" style="' + boxStyle + '"><div class="orgpeople-title" style="font-size:13px;font-weight:800">部门间磨合</div>' +
    frictionBody + '</div>' +
    '<div class="orgpeople-box" style="' + boxStyle + '"><div class="orgpeople-title" style="font-size:13px;font-weight:800">人才梯队</div>' +
    benchBody + '</div>' +
    (logRows ? '<div class="orgpeople-logs" style="margin-top:9px">' + logRows + '</div>' : '') +
    '</div>';
}
function _op343Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function orgPeopleBind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var val = function (sel) {
    var el = box.querySelector ? box.querySelector(sel) : null;
    return el ? el.value : '';
  };
  var run = function (fn, opts) {
    var r = fn(opts);
    if (r && r.needFounderConfirm && _op343Confirm(r.msg + '\n确认要办吗？')) {
      opts.founderConfirmed = true;
      r = fn(opts);
    }
    if (r && !r.ok && r.msg) _op343Msg = r.msg;
    if (typeof redraw === 'function') redraw();
  };
  box.querySelectorAll('[data-orgpeople-coord]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var parts = String(val('#op343Pair') || '').split('|');
      run(orgPeopleCoordinate, parts.length === 2
        ? { pairA: parts[0], pairB: parts[1] } : {});
    });
  });
  box.querySelectorAll('[data-orgpeople-train]').forEach(function (btn) {
    btn.addEventListener('click', function () { run(orgPeopleTrain, {}); });
  });
}
function orgPeopleMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="orgPeopleBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#orgPeopleBox');
  if (!box) return;
  var draw = function () { box.innerHTML = orgPeopleCardHTML(); orgPeopleBind(box, draw); };
  draw();
}
