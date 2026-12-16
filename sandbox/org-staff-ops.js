/* ================= 集团组织 · 总部编制与组织成本（sandbox/org-staff-ops.js）v3.35 =================
 * 组织路线第四小步：总部该有多少人，跟着门店规模走。门店
 * 越多，总部要盯的采购、运营、财务、人力摊子越大，应有
 * 编制按门店数分档插值——1 至 10 家店总部 10 至 20 人，
 * 300 至 500 家店 150 至 250 人，中间各档平滑过渡，超过
 * 五百家店按最后一档的势头往上延。现有总部人数读真实
 * 名册（在职与试用期的人，离职的不算）；名册还没摆出来
 * 时读岗位编制账的在岗数并明说。应有区间与现有人数一
 * 对：低于下限是缺口、编制吃紧，高于上限是冗余、人浮
 * 于事，落在区间里算达标。组织成本只读原账派生摆数、
 * 不另记账：工资是名册月薪合计，奖金按月薪一成五摊到
 * 每月，社保公积金按工资百分之三十二（与工资预算同一
 * 口径），管理费按工资一成派生估算，四笔都不从这里扣。
 * 编制吃紧时各中心办事受拖：缺口占应有下限的份量越大
 * 拖得越明显，这一截至多约慢百分之二；编制达标或冗余
 * 时这一截恒为零，开局不拖任何人。后果只经部门办事
 * 速度一处出口 orgStaffSpeedFactor(中心)：它先读既有
 * 那一截（区域与高管合并后的 orgRegionCombinedSpeed-
 * Factor，在场才读；不在场退读高管那一截；都不在场为
 * 一），再乘上编制这一截，合并压在正负百分之五之内。
 * 集成若保留原调用，改加 orgStaffSpeedClaim(中心) 这一
 * 笔差额认领也行——两条路只走一条，不要既换出口又加
 * 差额，免得同一截拖两遍。
 * 老板亲手能办两件事（都真扣钱、都有冷却）：
 *   ① 扩编招聘一批总部专员：编制吃紧时才招，一批至多
 *      十人、缺多少招多少不超编，真扣每人六千元的招聘
 *      与入职费用；招来的人记在编制账上补缺口，办事
 *      的拖累随缺口收窄而减轻，补满即回到如常。
 *   ② 冻结编制：总部冗余时才冻，花八千元请人力盘点
 *      岗位、梳理编制，冻结九十天——期间离职的人不补
 *      （约每十天自然少一人，至多减到不再冗余为止），
 *      组织成本随人数往下走；冻结期间不扩编招聘，门店
 *      若在这九十天里猛增、编制转吃紧，办事会受拖且
 *      招不了人，须等解冻，老板冻之前先掂量扩张势头。
 *   老板精力有限，任一件事办完，七天内不再办下一件，
 *   防一天把编制反复折腾刷好处。
 * 钱只经 GAME.mut.money.spend 真扣（进人力账），过大额
 * 聚合门；被拦、现金不够、冷却没到、不吃紧还扩编、
 * 不冗余还冻结、冻结中招聘，一分不动、不落键。状态挂
 * GAME.state.cross.orgstaff335（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看卡、读快照、算办事快慢都不落
 * 键，第一次真办成一件事才建；台账记年月日并经 feedAdd
 * 挂进公司动态。文案只写游戏世界里的事（几家店、总部
 * 几个人、缺几人或多几人、花多少钱管到哪天），日期一
 * 律年月日。
 * 集成（集成组）接线点：
 *   - 本文件排在 org-region-ops.js 之后拼入（读它那一截
 *     时全守卫，先后不致命，但按此序最稳）。
 *   - 办事耗时只改一处口径：talent.js 里两处
 *     orgRegionCombinedSpeedFactor(d.id) 调用换成
 *     orgStaffSpeedFactor(d.id)（它内部已含区域与高管
 *     那一截，不要再乘一遍、不要再叠一层封顶）；或保留
 *     原调用、另加 orgStaffSpeedClaim(d.id) 差额，二选
 *     一，不要两条路都走。
 *   - 总部总览挂 orgStaffMount(el) 一行（按钮事件在挂载
 *     里绑好）；或自摆 orgStaffCardHTML() 后调
 *     orgStaffBind(box, 重画函数)。
 *   - 日界调 orgStaffTick(day) 一行（冻结到期提醒，不调
 *     也不丢账，打开卡片会懒结算）；读档后调
 *     orgStaffRestore(存档里的 cross.orgstaff335，旧档传
 *     undefined) 清洗残留。
 * 入口：orgStaffView() 一屏读数、orgStaffBandFor(门店数)
 * 应有编制区间、orgStaffHireBatch(opts) 扩编招聘、
 * orgStaffFreeze(opts) 冻结编制、orgStaffSpeedFactor(中心)
 * 办事快慢单一出口、orgStaffSpeedClaim(中心) 差额认领。 */
var ORG_STAFF_PARAMS = {
  hireBatchMax: 10,          /* 一批至多招十名总部专员，缺多少招多少 */
  hireFeePerHead: 6000,      /* 每人招聘与入职费用，真扣 */
  freezeCost: 8000,          /* 冻结编制：人力盘点岗位、梳理编制 */
  freezeDays: 90,            /* 一次冻结九十天 */
  freezeTrimPerDays: 10,     /* 冻结期间约每十天自然少一人（离职不补） */
  globalCooldownDays: 7,     /* 老板办完一件，七天内不再办下一件 */
  dragCap: 0.02,             /* 编制吃紧这一截至多约慢百分之二 */
  dragSlope: 0.04,           /* 缺口占应有下限的份量乘此数得拖累 */
  combinedFloor: 0.95,       /* 与区域高管那一截合并后压在正负百分之五内 */
  combinedCap: 1.05,
  bonusRate: 0.15,           /* 奖金按月薪一成五摊到每月，只摆数 */
  socialRate: 0.32,          /* 社保公积金按工资百分之三十二（工资预算口径） */
  mgmtRate: 0.10,            /* 管理费按工资一成派生估算，只摆数 */
  logCap: 40,
};
/* 应有总部编制分档锚点：[门店数, 区间下限, 区间上限]。
 * 1 至 10 家店 10 至 20 人，300 至 500 家店落在 150 至
 * 250 人这一带，锚点之间直线插值；超过五百家按最后一
 * 段的势头往上延（每多一百家店上下限各多约二十人）。 */
var ORG_STAFF_BANDS = [
  [1, 10, 20], [10, 10, 20], [30, 25, 45], [60, 45, 75],
  [100, 70, 110], [200, 110, 160], [300, 150, 210], [500, 190, 250],
];
var _os335Msg = '';

function _os335Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _os335Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _os335Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _os335Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _os335Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _os335Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _os335Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}

/* ---------- 应有编制区间：按真实门店数分档插值 ---------- */
function orgStaffBandFor(storeCount) {
  if (storeCount == null || !isFinite(+storeCount)) return null;
  var n = Math.max(0, Math.min(100000, Math.floor(+storeCount)));
  var bands = ORG_STAFF_BANDS;
  if (n <= bands[0][0]) return { stores: n, low: bands[0][1], high: bands[0][2] };
  for (var i = 1; i < bands.length; i++) {
    if (n <= bands[i][0]) {
      var a = bands[i - 1], b = bands[i];
      var t = (n - a[0]) / (b[0] - a[0]);
      return {
        stores: n,
        low: Math.round(a[1] + (b[1] - a[1]) * t),
        high: Math.round(a[2] + (b[2] - a[2]) * t),
      };
    }
  }
  var last = bands[bands.length - 1], prev = bands[bands.length - 2];
  var slopeLow = (last[1] - prev[1]) / (last[0] - prev[0]);
  var slopeHigh = (last[2] - prev[2]) / (last[0] - prev[0]);
  return {
    stores: n,
    low: Math.round(last[1] + slopeLow * (n - last[0])),
    high: Math.round(last[2] + slopeHigh * (n - last[0])),
  };
}
/* 真实门店数：总数账是全链规模、名单只是逐家摆出来的
 * 重点店，分布账记各城市有几家，三处不能相加双计。
 * 名单里已关的店不再占总部人手：分布账在场（正式账形）
 * 时从总数账里扣掉已关的重点店；分布账不在场、名单是
 * 唯一逐家账时，总数账含关店纠不回来，以名单里营业中
 * 的店数为准。总数账读不到才退读分布账与名单营业数，
 * 两处都读不到返回 null，明说暂缺，不编门店数。 */
function _os335StoreCount() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) {}
  var stores = (st && st.stores && typeof st.stores === 'object') ? st.stores : null;
  if (!stores) return null;
  var total = (typeof stores.total === 'number' && isFinite(stores.total))
    ? Math.max(0, Math.min(100000, Math.floor(stores.total))) : null;
  var list = Array.isArray(stores.list) ? stores.list : [];
  var openCount = 0, closedCount = 0;
  list.slice(0, 100000).forEach(function (x) {
    if (!x || typeof x !== 'object') return;
    if (x.status === '已关店' || x.status === 'closed') closedCount++;
    else if (!x.status || x.status === '营业中') openCount++;
  });
  var gz = (typeof stores.gz === 'number' && isFinite(stores.gz))
    ? Math.max(0, Math.min(100000, Math.floor(stores.gz))) : null;
  var byCity = (stores.byCity && typeof stores.byCity === 'object' && !Array.isArray(stores.byCity))
    ? stores.byCity : null;
  var dist = null;
  if (gz != null || byCity) {
    dist = gz || 0;
    if (byCity) {
      Object.keys(byCity).slice(0, 500).forEach(function (city) {
        if (city === '__proto__' || city === 'constructor' || city === 'prototype') return;
        var c = (typeof byCity[city] === 'number' && isFinite(byCity[city]))
          ? Math.max(0, Math.min(100000, Math.floor(byCity[city]))) : 0;
        /* 广州数与各城市数里若都有广州，是同一批店记了两处，以多的为准不双计 */
        if (city === '广州') dist = Math.max(dist, c);
        else dist += c;
      });
    }
    dist = Math.min(100000, dist);
  }
  if (closedCount > 0 && dist == null && list.length) return openCount;
  if (total != null) return Math.max(openCount, total - closedCount);
  if (list.length || dist != null) return Math.max(openCount, dist || 0);
  return null;
}
/* 编制账上能记的人数上限跟着应有编制走：门店摊子大、
 * 应有编制上千时，招来的人不能被旧的五百上限吞掉；
 * 小摊子仍守五百，坏档塞的天文人数收回界内。 */
function _os335PeopleCap() {
  var band = orgStaffBandFor(_os335StoreCount());
  return Math.max(500, band ? band.high : 0);
}

/* ---------- 现有总部人数与工资（只读真实名册，不编人） ---------- */
/* 名册在场逐人数在职与试用期、逐人加月薪；名册还没摆
 * 出来读岗位编制账的在岗数，工资按各岗薪资带中位粗估
 * 并标 rough。两处都读不到返回 null，明说暂缺。 */
function _os335Roster() {
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP) && EMP.length) {
      var head = 0, salary = 0, missing = false;
      var byDept = Object.create(null);
      EMP.slice(0, 100000).forEach(function (e) {
        if (!e || typeof e !== 'object') return;
        if (e.status && e.status !== '在职' && e.status !== '试用期') return;
        head++;
        if (typeof e.salary === 'number' && isFinite(e.salary) && e.salary > 0) {
          salary += Math.min(1000000, e.salary);
        } else missing = true;
        var dept = (typeof e.dept === 'string' && e.dept) ? e.dept.slice(0, 20) : '未分中心';
        byDept[dept] = (byDept[dept] || 0) + 1;
      });
      if (head > 0) {
        return { headcount: head, salary: Math.round(salary), rough: missing,
          rosterMissing: false, byDept: byDept };
      }
    }
  } catch (e) {}
  try {
    if (typeof DEPT_POS !== 'undefined' && DEPT_POS && typeof DEPT_POS === 'object') {
      var head2 = 0, salary2 = 0, byDept2 = Object.create(null);
      Object.keys(DEPT_POS).slice(0, 100).forEach(function (dept) {
        if (dept === '__proto__' || dept === 'constructor' || dept === 'prototype') return;
        var rows = Array.isArray(DEPT_POS[dept]) ? DEPT_POS[dept] : [];
        rows.slice(0, 100).forEach(function (row) {
          if (!row) return;
          var onDuty = Math.max(0, Math.floor(_os335Num(row[2], 0, 10000, 0)));
          if (!onDuty) return;
          head2 += onDuty;
          byDept2[dept] = (byDept2[dept] || 0) + onDuty;
          var band = String(row[3] || '').replace(/¥|k/g, '').split('–');
          var lo = (+band[0] || 0) * 1000, hi = (+band[1] || 0) * 1000;
          if (lo && hi) salary2 += Math.round((lo + hi) / 2) * onDuty;
        });
      });
      if (head2 > 0) {
        return { headcount: head2, salary: salary2, rough: true,
          rosterMissing: true, byDept: byDept2 };
      }
    }
  } catch (e) {}
  return null;
}
function _os335DeptName(id) {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === id && DEPTS[i].name) return String(DEPTS[i].name).slice(0, 20);
      }
    }
  } catch (e) {}
  return id;
}

/* ---------- 状态：挂 cross.orgstaff335，懒种子、坏档清洗 ---------- */
function _os335HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orgstaff335 && typeof GAME.state.cross.orgstaff335 === 'object' && !Array.isArray(GAME.state.cross.orgstaff335)); } catch (e) { return false; }
}
function _os335Blank() {
  return { v: 1, lastActionDay: null, hired: 0, trimmedBase: 0, freeze: null,
    stats: { hires: 0, freezes: 0, spentTotal: 0 }, log: [] };
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进
 * 来；招来的人与冻掉的人收回界内，冻结起止不许拖到
 * 天荒地老（一次至多九十天、解冻不晚于今天之后九十
 * 天），台账与统计截断封顶。 */
function _os335Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _os335Day();
  var out = _os335Blank();
  out.lastActionDay = (st.lastActionDay == null || !isFinite(+st.lastActionDay)) ? null
    : Math.min(today, Math.round(_os335Num(st.lastActionDay, 0, 100000, 0)));
  var peopleCap = _os335PeopleCap();
  out.hired = Math.round(_os335Num(st.hired, 0, peopleCap, 0));
  out.trimmedBase = Math.round(_os335Num(st.trimmedBase, 0, peopleCap, 0));
  var fz = (st.freeze && typeof st.freeze === 'object' && !Array.isArray(st.freeze)) ? st.freeze : null;
  if (fz && isFinite(+fz.startDay) && isFinite(+fz.untilDay)) {
    var startDay = Math.min(today, Math.round(_os335Num(fz.startDay, 0, 100000, 0)));
    var untilDay = Math.round(_os335Num(fz.untilDay, startDay,
      Math.min(startDay + ORG_STAFF_PARAMS.freezeDays - 1,
        today + ORG_STAFF_PARAMS.freezeDays - 1), startDay));
    out.freeze = {
      startDay: startDay, untilDay: untilDay,
      trimCap: Math.round(_os335Num(fz.trimCap, 0, peopleCap, 0)),
      cost: Math.round(_os335Num(fz.cost, 0, 1000000, 0)),
      notified: fz.notified ? 1 : 0,
    };
  }
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    hires: Math.round(_os335Num(stats.hires, 0, 100000, 0)),
    freezes: Math.round(_os335Num(stats.freezes, 0, 100000, 0)),
    spentTotal: Math.round(_os335Num(stats.spentTotal, 0, 100000000, 0)),
  };
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, ORG_STAFF_PARAMS.logCap)
    .map(function (x) { return { day: Math.round(_os335Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _os335Peek() {
  if (!_os335HasState()) return null;
  try { return _os335Clean(JSON.parse(JSON.stringify(GAME.state.cross.orgstaff335))); } catch (e) { return null; }
}
function _os335Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_os335HasState()) GAME.state.cross.orgstaff335 = _os335Blank();
  var cleaned = _os335Clean(GAME.state.cross.orgstaff335);
  GAME.state.cross.orgstaff335 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 orgstaff335，旧档传
 * undefined 删掉残留。 */
function orgStaffRestore(saved) {
  if (arguments.length === 0) return _os335Peek();
  _os335Msg = ''; /* 上一局卡上的话不带进这一局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _os335Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.orgstaff335 = cleaned;
  else delete GAME.state.cross.orgstaff335;
  return _os335Peek();
}
function _os335Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORG_STAFF_PARAMS.logCap) st.log.length = ORG_STAFF_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', '创始人', text, '组织'); } catch (e) {}
}
function _os335Spend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'orgstaff335', id: 'hq' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _os335Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _os335Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _os335GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _os335GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 一屏读数（只读，不落键） ---------- */
/* 冻结期间离职未补的人数：按冻结天数约每十天一人，至多
 * 减到冻结时定下的冗余数为止；冻结到期后减掉的人就真
 * 少了，不自动补回。没冻过恒为零。 */
function _os335Trimmed(st, today) {
  if (!st) return 0;
  var n = st.trimmedBase || 0;
  if (st.freeze) {
    var elapsed = Math.max(0, Math.min(today, st.freeze.untilDay) - st.freeze.startDay);
    n += Math.min(st.freeze.trimCap,
      Math.floor(elapsed / ORG_STAFF_PARAMS.freezeTrimPerDays));
  }
  return n;
}
function orgStaffView() {
  var today = _os335Day();
  var st = _os335Peek();
  var stores = _os335StoreCount();
  var band = orgStaffBandFor(stores);
  var roster = _os335Roster();
  var hired = st ? st.hired : 0;
  var trimmed = _os335Trimmed(st, today);
  var freezeActive = !!(st && st.freeze && today >= st.freeze.startDay && today <= st.freeze.untilDay);
  var effective = roster ? Math.max(0, roster.headcount + hired - trimmed) : null;
  var gap = (band && effective != null) ? Math.max(0, band.low - effective) : null;
  var redundant = (band && effective != null) ? Math.max(0, effective - band.high) : null;
  var status = !band || effective == null ? '暂缺'
    : gap > 0 ? '吃紧' : redundant > 0 ? '冗余' : '达标';
  /* 组织成本只读原账派生：工资加奖金加社保公积金加管理
   * 费。招来与冻掉的人按名册人均月薪折算并标粗估。 */
  var cost = null;
  if (roster) {
    var avg = roster.headcount > 0 ? roster.salary / roster.headcount : 0;
    var salary = Math.max(0, Math.round(roster.salary + (hired - trimmed) * avg));
    var bonus = Math.round(salary * ORG_STAFF_PARAMS.bonusRate);
    var social = Math.round(salary * ORG_STAFF_PARAMS.socialRate);
    var mgmt = Math.round(salary * ORG_STAFF_PARAMS.mgmtRate);
    cost = { salary: salary, bonus: bonus, social: social, mgmt: mgmt,
      total: salary + bonus + social + mgmt,
      rough: roster.rough || hired > 0 || trimmed > 0 };
  }
  var centers = [];
  if (roster) {
    centers = Object.keys(roster.byDept).map(function (id) {
      return { id: id, name: _os335DeptName(id), headcount: roster.byDept[id] };
    }).sort(function (a, b) { return b.headcount - a.headcount; });
  }
  var hireBatch = gap > 0 ? Math.min(ORG_STAFF_PARAMS.hireBatchMax, gap) : 0;
  var nextTxt = (st && st.lastActionDay != null &&
    today - st.lastActionDay < ORG_STAFF_PARAMS.globalCooldownDays)
    ? _os335Date(st.lastActionDay + ORG_STAFF_PARAMS.globalCooldownDays) : '';
  var note;
  if (!band) {
    note = '门店数暂缺：眼下读不到一共几家店，总部应有多少人先不摆，不编数。';
  } else if (effective == null) {
    note = '门店 ' + stores + ' 家，总部应有 ' + band.low + ' 至 ' + band.high +
      ' 人；现有总部人数暂缺，名册摆出来再对缺口。';
  } else if (status === '吃紧') {
    note = '门店 ' + stores + ' 家，总部应有 ' + band.low + ' 至 ' + band.high +
      ' 人，眼下 ' + effective + ' 人，缺 ' + gap + ' 人，编制吃紧，各中心办事都受拖。';
  } else if (status === '冗余') {
    note = '门店 ' + stores + ' 家，总部应有 ' + band.low + ' 至 ' + band.high +
      ' 人，眼下 ' + effective + ' 人，多出 ' + redundant +
      ' 人，办事不拖，可组织成本压在那里，老板可以冻结编制慢慢瘦身。';
  } else {
    note = '门店 ' + stores + ' 家，总部应有 ' + band.low + ' 至 ' + band.high +
      ' 人，眼下 ' + effective + ' 人，编制达标，办事如常。';
  }
  if (roster && roster.rosterMissing) {
    note += '总部名册还没摆出来，人数读岗位编制账、工资按薪资带粗估。';
  }
  if (freezeActive) {
    note += '编制冻结中，管到' + _os335Date(st.freeze.untilDay) +
      '，期间离职不补、也不扩编招聘。';
  }
  return {
    today: today, dateTxt: _os335Date(today), engaged: !!st,
    stores: stores, band: band,
    rosterHeadcount: roster ? roster.headcount : null,
    rosterMissing: roster ? roster.rosterMissing : null,
    hired: hired, trimmed: trimmed, effective: effective,
    gap: gap, redundant: redundant, status: status,
    cost: cost, centers: centers,
    freeze: st && st.freeze ? {
      active: freezeActive,
      startDay: st.freeze.startDay, startTxt: _os335Date(st.freeze.startDay),
      untilDay: st.freeze.untilDay, untilTxt: _os335Date(st.freeze.untilDay),
      daysLeft: freezeActive ? st.freeze.untilDay - today : 0,
      trimCap: st.freeze.trimCap,
    } : null,
    canHire: status === '吃紧' && !freezeActive,
    hireBatch: hireBatch,
    hireCost: hireBatch * ORG_STAFF_PARAMS.hireFeePerHead,
    canFreeze: status === '冗余' && !freezeActive,
    freezeCost: ORG_STAFF_PARAMS.freezeCost,
    nextTxt: nextTxt, note: note,
    stats: st ? st.stats : { hires: 0, freezes: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function orgStaffKpis() {
  var v = orgStaffView();
  return [
    ['总部编制', v.effective == null || !v.band ? '暂缺'
      : v.effective + ' 人（应有 ' + v.band.low + ' 至 ' + v.band.high + '）',
      v.stores == null ? '门店数暂缺' : '门店 ' + v.stores + ' 家 · ' + v.status],
    ['编制缺口', v.gap == null ? '暂缺' : v.gap > 0 ? '缺 ' + v.gap + ' 人' : '不缺',
      v.redundant > 0 ? '冗余 ' + v.redundant + ' 人' : '落在应有区间上下'],
    ['组织成本', v.cost ? _os335Money(v.cost.total) + ' / 月' : '暂缺',
      '工资、奖金、社保公积金与管理费都算在里面'],
    ['下次可办', v.nextTxt || '随时',
      v.freeze && v.freeze.active ? '编制冻结到' + v.freeze.untilTxt : '扩编招聘或冻结编制，老板亲自定'],
  ];
}

/* ---------- 因果单一出口：部门办事速度 ---------- */
/* 编制这一截（只供摆数）：缺口占应有下限的份量乘斜率，
 * 至多约慢百分之二；达标、冗余、读不到门店或名册恒为
 * 零——开局不拖任何人。集成处不要拿它再乘一遍，用下面
 * 的 orgStaffSpeedFactor 或差额认领。 */
function orgStaffDelta() {
  var v = orgStaffView();
  if (v.status !== '吃紧' || !v.band || v.band.low <= 0) return 0;
  var drag = Math.min(ORG_STAFF_PARAMS.dragCap,
    (v.gap / v.band.low) * ORG_STAFF_PARAMS.dragSlope);
  return -Math.round(drag * 10000) / 10000;
}
/* 既有那一截：区域与高管合并后的办事快慢，在场才读；
 * 区域不在场退读高管那一截；都不在场为一。 */
function _os335BaseFactor(deptId) {
  try {
    if (typeof orgRegionCombinedSpeedFactor === 'function') {
      var f = +orgRegionCombinedSpeedFactor(deptId);
      if (isFinite(f) && f > 0) return f;
    }
  } catch (e) {}
  try {
    if (typeof orgExecSpeedFactor === 'function') {
      var g = +orgExecSpeedFactor(deptId);
      if (isFinite(g) && g > 0) return g;
    }
  } catch (e) {}
  return 1;
}
/* 办事快慢单一出口：既有那一截乘编制这一截，合并压在
 * 正负百分之五内。编制的事拖所有中心，不分部门；编制
 * 达标时恒等于既有那一截，开局恒为一。 */
function orgStaffSpeedFactor(deptId) {
  var base = _os335BaseFactor(deptId);
  var combined = base * (1 + orgStaffDelta());
  combined = Math.max(ORG_STAFF_PARAMS.combinedFloor,
    Math.min(ORG_STAFF_PARAMS.combinedCap, combined));
  return Math.round(combined * 10000) / 10000;
}
/* 差额认领：集成若保留原调用，只加这一笔差额即得合并
 * 后的快慢。换出口与加差额二选一，不要两条路都走。 */
function orgStaffSpeedClaim(deptId) {
  var base = _os335BaseFactor(deptId);
  return Math.round((orgStaffSpeedFactor(deptId) - base) * 10000) / 10000;
}

/* ---------- 老板亲手：扩编招聘 / 冻结编制 ---------- */
function _os335Precheck() {
  var view = orgStaffView();
  var today = view.today;
  var st = _os335Peek();
  if (st && st.lastActionDay != null &&
      today - st.lastActionDay < ORG_STAFF_PARAMS.globalCooldownDays) {
    return { ok: false, reason: 'cooldown', view: view,
      msg: '老板刚亲自办过编制的事，' +
        _os335Date(st.lastActionDay + ORG_STAFF_PARAMS.globalCooldownDays) +
        '之后再办下一件——扩编招聘、冻结编制都得老板亲自盯，急不来，钱一分没动。' };
  }
  return { ok: true, view: view, today: today };
}
/* 真扣钱才落键：现金、大额门都过了才花钱，花成之后才
 * 记账。拒绝零副作用。 */
function _os335Commit(pre, cost, what, why, opts, apply) {
  var cash = _os335Cash();
  if (cash != null && cash < cost) {
    return { ok: false, reason: 'cash', cost: cost, cash: cash,
      msg: '账上现金只有 ' + _os335Money(cash) + '，' + what + '要 ' + _os335Money(cost) +
        '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _os335Gate(cost, opts, what);
  if (blocked) return blocked;
  if (!_os335Spend(cost, why)) {
    _os335GateRollback(opts);
    return { ok: false, reason: 'cash', cost: cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _os335GateCommit(opts);
  var st = _os335Ensure();
  apply(st);
  st.lastActionDay = pre.today;
  st.stats.spentTotal += cost;
  return { ok: true, st: st };
}
/* 扩编招聘一批总部专员：编制吃紧才招，一批至多十人、
 * 缺多少招多少，真扣每人六千元招聘与入职费用。 */
function orgStaffHireBatch(opts) {
  opts = _os335Opts(opts);
  var pre = _os335Precheck();
  if (!pre.ok) return pre;
  var v = pre.view;
  var what = '扩编招聘总部专员';
  if (!v.band || v.effective == null) {
    return { ok: false, reason: 'unknown',
      msg: (!v.band ? '门店数暂缺，总部该有多少人还看不清' : '现有总部人数暂缺，缺不缺人还看不清') +
        '，先不招人，钱一分没动。' };
  }
  if (v.freeze && v.freeze.active) {
    return { ok: false, reason: 'frozen',
      msg: '编制冻结中，管到' + v.freeze.untilTxt +
        '，冻结期间不扩编招聘；等解冻了再招，钱一分没动。' };
  }
  if (v.status !== '吃紧' || v.gap <= 0) {
    return { ok: false, reason: 'notTight',
      msg: '总部眼下 ' + v.effective + ' 人，应有 ' + v.band.low + ' 至 ' + v.band.high +
        ' 人，编制' + v.status + '，不缺人就别多花这笔招聘费，钱一分没动。' };
  }
  var batch = v.hireBatch;
  if (v.hired + batch > _os335PeopleCap()) {
    return { ok: false, reason: 'cap',
      msg: '总部编制账上已经记了 ' + v.hired + ' 名扩编专员，眼下这摊子先记到这里，' +
        '这一批先不招，钱一分没动。' };
  }
  var cost = v.hireCost;
  var why = '扩编招聘：总部专员 ' + batch + ' 人入职';
  var done = _os335Commit(pre, cost, what, why, opts, function (st) {
    st.hired += batch;
    st.stats.hires++;
  });
  if (!done.ok) return done;
  var after = orgStaffView();
  var dragPct = Math.round(Math.abs(orgStaffDelta()) * 1000) / 10;
  var text = '老板' + _os335Date(pre.today) + '拍板扩编：总部缺 ' + v.gap +
    ' 人，新招 ' + batch + ' 名专员入职，招聘与入职花了 ' + _os335Money(cost) +
    '。总部现 ' + after.effective + ' 人，应有 ' + after.band.low + ' 至 ' +
    after.band.high + ' 人，' +
    (after.status === '吃紧'
      ? '还缺 ' + after.gap + ' 人，各中心办事仍约慢百分之' + dragPct + '。'
      : '编制补齐，各中心办事回到如常。');
  _os335Log(done.st, pre.today, text);
  _os335Msg = '✔ ' + text;
  return { ok: true, batch: batch, cost: cost, gapBefore: v.gap,
    gapAfter: after.gap, effective: after.effective, status: after.status,
    factor: orgStaffSpeedFactor('ops'), msg: _os335Msg };
}
/* 冻结编制：总部冗余才冻，花盘点梳理的钱，九十天离职
 * 不补、也不扩编，人数慢慢往应有区间靠。 */
function orgStaffFreeze(opts) {
  opts = _os335Opts(opts);
  var pre = _os335Precheck();
  if (!pre.ok) return pre;
  var v = pre.view;
  var what = '冻结总部编制';
  if (!v.band || v.effective == null) {
    return { ok: false, reason: 'unknown',
      msg: (!v.band ? '门店数暂缺，总部该有多少人还看不清' : '现有总部人数暂缺，多不多人还看不清') +
        '，先不冻结，钱一分没动。' };
  }
  if (v.freeze && v.freeze.active) {
    return { ok: false, reason: 'frozen',
      msg: '编制已经冻结中，管到' + v.freeze.untilTxt + '，不用重复冻结，钱一分没动。' };
  }
  if (v.status !== '冗余' || v.redundant <= 0) {
    return { ok: false, reason: 'notRedundant',
      msg: '总部眼下 ' + v.effective + ' 人，应有 ' + v.band.low + ' 至 ' + v.band.high +
        ' 人，编制' + v.status + '，人不冗余就别冻结，免得办事受拖，钱一分没动。' };
  }
  var cost = ORG_STAFF_PARAMS.freezeCost;
  var untilDay = pre.today + ORG_STAFF_PARAMS.freezeDays - 1;
  var why = '冻结编制：人力盘点岗位、梳理总部编制九十天';
  var done = _os335Commit(pre, cost, what, why, opts, function (st) {
    /* 上一轮冻结减掉的人先落进底数，再开新一轮，免得重复减 */
    st.trimmedBase = _os335Trimmed(st, pre.today);
    st.freeze = {
      startDay: pre.today, untilDay: untilDay,
      trimCap: v.redundant, cost: cost, notified: 0,
    };
    st.stats.freezes++;
  });
  if (!done.ok) return done;
  var text = '老板' + _os335Date(pre.today) + '拍板冻结总部编制：总部 ' + v.effective +
    ' 人，应有 ' + v.band.low + ' 至 ' + v.band.high + ' 人，多出 ' + v.redundant +
    ' 人；人力盘点梳理花了 ' + _os335Money(cost) + '，冻结到' + _os335Date(untilDay) +
    '，期间离职不补、也不扩编招聘，人数慢慢往应有区间靠，组织成本跟着往下走。';
  _os335Log(done.st, pre.today, text);
  _os335Msg = '✔ ' + text;
  return { ok: true, cost: cost, untilDay: untilDay,
    untilTxt: _os335Date(untilDay), redundant: v.redundant,
    factor: orgStaffSpeedFactor('ops'), msg: _os335Msg };
}
/* 日界/懒结算：冻结到期提醒一次，重复调不重复记；没动
 * 过这摊事直接返回不落键。 */
function orgStaffTick(day) {
  var out = { ended: 0 };
  if (!_os335HasState()) return out;
  var today = (day == null) ? _os335Day()
    : Math.min(_os335Day(), Math.round(_os335Num(day, 0, 100000, _os335Day())));
  var st = _os335Ensure();
  if (!st) return out;
  if (st.freeze && today > st.freeze.untilDay && !st.freeze.notified) {
    st.freeze.notified = 1;
    out.ended++;
    var v = orgStaffView();
    _os335Log(st, st.freeze.untilDay + 1, '总部编制冻结到期解冻了，冻到' +
      _os335Date(st.freeze.untilDay) + '为止；眼下总部 ' +
      (v.effective == null ? '人数暂缺' : v.effective + ' 人，编制' + v.status) +
      '，老板可以再定扩编还是再冻一轮。');
  }
  return out;
}

/* ---------- 界面：总部总览一张卡，老板亲手扩编、冻结 ---------- */
function _os335PaceTxt() {
  var d = orgStaffDelta();
  if (d === 0) return '各中心办事如常';
  return '各中心办事约慢百分之' + (Math.round(Math.abs(d) * 1000) / 10);
}
/* 集团组织一览（只读条）：十二单元负责人齐不齐、六大区
 * 各有几家店、区域经理谁带哪片、编制缺不缺人，一眼看
 * 清，并指路去哪张卡办。只读高管与区域两本现账，读不
 * 到明说暂缺不编；不落键、不动钱、不另算一遍好处。 */
function _os335OverviewHTML(v) {
  var lineStyle = 'font-size:11.5px;font-weight:700;line-height:1.8';
  var execLine = '十二单元负责人暂缺，高管那本账眼下读不到，先不摆齐缺。';
  try {
    if (typeof orgExecView === 'function') {
      var ev = orgExecView();
      var execs = (ev && Array.isArray(ev.execs)) ? ev.execs.filter(function (e) { return e && typeof e === 'object'; }) : [];
      if (execs.length) {
        var seated = execs.filter(function (e) { return !e.vacant && e.name; });
        var vacant = execs.filter(function (e) { return e.vacant || !e.name; })
          .map(function (e) { return String(e.centerName || e.name || '有单元').slice(0, 20); });
        execLine = '十二单元负责人：' + seated.length + ' 位在任' +
          (vacant.length
            ? '，<span class="pill warn">' + vacant.map(_os335Esc).join('、') + '待任命</span>'
            : '，<span class="pill gold">负责人齐了</span>') + '。';
      }
    }
  } catch (e) {}
  var regionLine = '六大区门店分布与区域经理暂缺，区域那本账眼下读不到，先不硬分。';
  try {
    if (typeof orgRegionView === 'function') {
      var rv = orgRegionView();
      var regions = (rv && Array.isArray(rv.regions)) ? rv.regions.filter(function (r) { return r && typeof r === 'object' && r.name; }) : [];
      if (regions.length) {
        var dist = regions.map(function (r) {
          return _os335Esc(String(r.name).slice(0, 10)) + ' ' +
            (typeof r.storeCount === 'number' && isFinite(r.storeCount)
              ? Math.max(0, Math.round(r.storeCount)) + ' 家' : '暂缺');
        }).join(' · ');
        var led = [], waiting = [], unopened = [];
        regions.forEach(function (r) {
          var mgr = (r.manager && typeof r.manager === 'object') ? r.manager : null;
          var nm = _os335Esc(String(r.name).slice(0, 10));
          if (!r.opened) unopened.push(nm);
          else if (mgr && (mgr.status === '在岗' || mgr.status === '已任命')) {
            led.push(nm + (mgr.name ? '（' + _os335Esc(String(mgr.name).slice(0, 20)) + '带）' : '有人带'));
          } else waiting.push(nm);
        });
        var countedNote = '';
        try {
          var tt = (rv.totals && typeof rv.totals === 'object') ? rv.totals : null;
          if (tt && typeof tt.storeTotal === 'number' && typeof tt.countedStores === 'number' &&
              tt.countedStores < tt.storeTotal) {
            countedNote = '（眼下能对上城市的 ' + tt.countedStores + ' 家，其余分布暂缺）';
          }
        } catch (e2) {}
        regionLine = '六大区门店：' + dist + countedNote + '。<br>区域经理：' +
          (led.length ? led.join('、') + '；' : '') +
          (waiting.length ? '<span class="pill warn">' + waiting.join('、') + '待任命</span>；' : '') +
          (unopened.length ? unopened.join('、') + '还没开拓，先空着。' : '已开拓的大区都有人带。');
      }
    }
  } catch (e) {}
  var gapLine;
  if (!v.band || v.effective == null || v.gap == null) {
    gapLine = '编制缺口暂缺，门店数与总部人数对齐了再摆。';
  } else if (v.gap > 0) {
    gapLine = '编制缺口：<span class="pill warn">缺 ' + v.gap + ' 人</span>（应有 ' +
      v.band.low + ' 至 ' + v.band.high + ' 人，眼下 ' + v.effective + ' 人）。';
  } else if (v.redundant > 0) {
    gapLine = '编制缺口：<span class="pill mid">不缺，多 ' + v.redundant + ' 人</span>（应有 ' +
      v.band.low + ' 至 ' + v.band.high + ' 人，眼下 ' + v.effective + ' 人）。';
  } else {
    gapLine = '编制缺口：<span class="pill gold">不缺，编制达标</span>（应有 ' +
      v.band.low + ' 至 ' + v.band.high + ' 人，眼下 ' + v.effective + ' 人）。';
  }
  return '<div style="border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;' +
    'padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)">' +
    '<div style="font-size:13px;font-weight:800">集团组织一览</div>' +
    '<div style="' + lineStyle + '">' + execLine + '</div>' +
    '<div style="' + lineStyle + '">' + regionLine + '</div>' +
    '<div style="' + lineStyle + '">' + gapLine + '</div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '负责人调风格、送培训去「高管团队」卡办；大区任命区域经理、增派督导去「区域事业部」卡办；' +
    '扩编招聘与冻结编制就在这张「总部编制」卡办。</div></div>';
}
function orgStaffCardHTML() {
  orgStaffTick();
  var v = orgStaffView();
  var msg = _os335Msg;
  _os335Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var headLine = v.band
    ? '门店 ' + v.stores + ' 家 · 总部应有 ' + v.band.low + ' 至 ' + v.band.high + ' 人 · 眼下 ' +
      (v.effective == null ? '人数暂缺' : v.effective + ' 人') +
      ' · <span class="pill' + (v.status === '吃紧' ? ' warn' : v.status === '冗余' ? ' mid'
        : v.status === '达标' ? ' gold' : ' mid') + '">' + v.status + '</span>' +
      (v.gap > 0 ? '（缺 ' + v.gap + ' 人）' : v.redundant > 0 ? '（多 ' + v.redundant + ' 人）' : '') +
      ' · ' + _os335PaceTxt()
    : '门店数暂缺，总部应有多少人先不摆';
  var rosterLine = v.rosterHeadcount == null ? ''
    : '名册在岗 ' + v.rosterHeadcount + ' 人' +
      (v.rosterMissing ? '（名册还没摆出来，读岗位编制账）' : '') +
      (v.hired > 0 ? '，含扩编新招专员 ' + v.hired + ' 人' : '') +
      (v.trimmed > 0 ? '，冻结期间离职未补 ' + v.trimmed + ' 人' : '');
  var costLine = v.cost
    ? '组织成本约 ' + _os335Money(v.cost.total) + ' / 月（工资 ' + _os335Money(v.cost.salary) +
      '、奖金 ' + _os335Money(v.cost.bonus) + '、社保公积金 ' + _os335Money(v.cost.social) +
      '、管理费 ' + _os335Money(v.cost.mgmt) + (v.cost.rough ? '，粗估' : '') + '）'
    : '组织成本暂缺，名册摆出来再算';
  var centerLine = v.centers.length
    ? v.centers.map(function (c) {
        return _os335Esc(c.name) + ' ' + c.headcount + ' 人';
      }).join(' · ')
    : '';
  var btns = '';
  if (v.band && v.effective != null) {
    btns += v.canHire
      ? '<button class="actBtn" data-orgstaff-hire="1" style="' + btnStyle +
        '">扩编招聘 ' + v.hireBatch + ' 名专员 · 花 ' + _os335Money(v.hireCost) + '</button>'
      : '<button class="actBtn" disabled style="' + btnStyle +
        '">扩编招聘 · ' + (v.freeze && v.freeze.active ? '冻结中，解冻再招' : '不缺人，不用招') + '</button>';
    btns += v.canFreeze
      ? '<button class="actBtn" data-orgstaff-freeze="1" style="' + btnStyle +
        '">冻结编制九十天 · 花 ' + _os335Money(v.freezeCost) + '</button>'
      : '<button class="actBtn" disabled style="' + btnStyle +
        '">冻结编制 · ' + (v.freeze && v.freeze.active
          ? '冻结中，管到' + _os335Esc(v.freeze.untilTxt) : '人不冗余，不用冻') + '</button>';
  }
  var logRows = v.log.map(function (x) {
    return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
      _os335Esc(_os335Date(x.day)) + ' ' + _os335Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="orgStaffCard" style="margin-bottom:12px"><h4>总部编制</h4>' +
    '<div class="cpNote" style="margin:6px 0">总部该有多少人跟着门店规模走：门店越多，要盯的采购、' +
    '运营、财务与人力摊子越大。人数低于应有区间，编制吃紧，各中心办事都受拖，老板可以扩编招聘' +
    '一批专员补缺口；人数高于应有区间，组织成本压在那里，老板可以冻结编制九十天，离职不补慢慢瘦身。' +
    _os335Esc(v.note) +
    (v.nextTxt ? '老板刚办过一件，' + _os335Esc(v.nextTxt) + '之后再办下一件。' : '') + '</div>' +
    (msg ? '<div role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">' + _os335Esc(msg) + '</div>' : '') +
    '<div style="border:1px solid ' +
    (v.status === '吃紧' ? 'rgba(217,83,79,.55)' : 'var(--line,rgba(128,128,128,.35))') +
    ';border-radius:10px;padding:9px 11px;background:rgba(128,160,200,.06)">' +
    '<div style="font-size:13px;font-weight:800">' + headLine + '</div>' +
    '<div style="font-size:11.5px;font-weight:700;line-height:1.8">' +
    _os335Esc(rosterLine) + (rosterLine ? '<br>' : '') + _os335Esc(costLine) + '</div>' +
    (centerLine
      ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + centerLine + '</div>'
      : '') +
    (btns ? '<div style="margin-top:4px">' + btns + '</div>' : '') + '</div>' +
    _os335OverviewHTML(v) +
    (logRows ? '<div style="margin-top:9px">' + logRows + '</div>' : '') +
    '</div>';
}
function _os335Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function orgStaffBind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var after = function (res) {
    if (res && !res.ok && res.msg) _os335Msg = res.msg;
    if (typeof redraw === 'function') redraw();
  };
  /* 大事须老板亲手拍板时，确认后再办一次，不让老板被拦在卡面上 */
  var runWithGate = function (fn) {
    var r = fn({});
    if (r && r.needFounderConfirm && _os335Confirm(r.msg + '\n确认要办吗？')) {
      r = fn({ founderConfirmed: true });
    }
    after(r);
  };
  box.querySelectorAll('[data-orgstaff-hire]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      runWithGate(function (opts) { return orgStaffHireBatch(opts); });
    });
  });
  box.querySelectorAll('[data-orgstaff-freeze]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      runWithGate(function (opts) { return orgStaffFreeze(opts); });
    });
  });
}
function orgStaffMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="orgStaffBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#orgStaffBox');
  if (!box) return;
  var draw = function () { box.innerHTML = orgStaffCardHTML(); orgStaffBind(box, draw); };
  draw();
}
