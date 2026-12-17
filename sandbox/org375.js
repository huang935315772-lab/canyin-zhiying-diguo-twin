/* ================= 接班人够不够（sandbox/org375.js）v3.75 =================
 * 组织第二步：人力资源中心把每个中心的关键岗位摆开
 * 看——负责人是谁、底下有几个人接得上、最能打的后备是
 * 谁、哪几个中心只靠一个人顶着，一眼看清；老板亲手安
 * 排一轮带教，负责人带着后备跟岗练一个月，钱真从公司
 * 现金出、留单号凭证。
 *   ① 梯队只读现账：每个中心在职多少人、负责人是谁、
 *      后备几人（副总监、办公室副主任、经理、主管里在
 *      职的）、后备里最能打的是谁（能力、绩效、年资读
 *      名册）、已指定的接班人是谁，读总部名册与各中心
 *      名单；储备店长数运营中心区域经理、运营督导与店
 *      长教练。名册不在场就明说暂缺，不编人数、不编姓
 *      名，也不替名册落键。缺口照眼下账面分三档：后备
 *      一个没有是没人接得上，后备只剩一人或最能打的还
 *      嫩是只靠一人顶着，其余是有人接得上；为什么排在
 *      这里逐条写明。
 *   ② 亲手动作一件：安排带教一轮。选一个中心，先问一
 *      句、确认了才真安排。负责人带最能打的三名后备跟
 *      岗练一个月，排班与课程的底钱加每名后备的带教钱
 *      拆开列，钱只从公司现金一处出（labor 科目，与人
 *      力账同账），单号凭证留一笔。效果只记在这一笔台
 *      账里：带教时后备几人、最能打的能力多少、缺口是
 *      哪一档，往后回看与眼下对照。不造任何好处：不涨
 *      能力分、不改办事快慢、不动名册，后备往后真接不
 *      接得上照名册自己的账走，同一截好处不在两处算。
 *   ③ 防重复带教：同一中心隔三十天再带教下一轮；培养
 *      计划正办着时不再另安排，同一批骨干不带两遍。负
 *      责人还空着、后备一个没有没人可带、现金不够、名
 *      册暂缺，整笔不动并明说为什么。大额另过既有重大
 *      事项核对，没确认之前一分钱不动。
 *   ④ 回看对照只读现账：近一个月与再往前一个月安排过
 *      几轮带教、共花多少；每轮带教时后备几人、眼下后
 *      备几人，摆在一起对照，只看变化、不把变化都算到
 *      带教头上。不另记一份账。
 * 状态挂 GAME.state.cross.org375（随全量克隆进存档，格
 * 式仍为 1），懒种子：只看卡、看梯队、选中心都不落
 * 键，第一次真确认带教才落键；旧档没有这一格照常打
 * 开，开局零变化。读档清洗只认白名单字段：记录须种类
 * 对、中心认得出、带教的后备一到三人且名单对得上、底
 * 钱与带教钱照规矩重算对平、单号样子对且单号里的日子
 * 与记录日子对得上、日子不在往后，重复单号只留一笔；
 * 先按日子新旧排好再留最近六十笔，公司流水里对得上凭
 * 证的先留，假记录挤不掉真记录；同一中心挨得比三十天
 * 还近的后到记录不留；每中心上回带教日子与次数一律由
 * 留下的记录现算，单独塞进来的假日子不算数、堵不了真
 * 带教。文案只写游戏世界里的事，日期一律年月日，按钮
 * 不小于 44px、带字带形，深玻璃面板浮在城市之上；行
 * 与按钮都能折行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 member375.js 之后、patrol-ops.js
 *     之前（名册、各中心名单、培养计划账都守卫读取，
 *     未拼入也不报错：读不到明说暂缺，带教会被婉拒、
 *     零副作用）。区块头尾标记见文件首尾两行；加块时
 *     同步把前一区块 member375 的 end 改成本文件区块
 *     头，本文件区块 end 写 patrol-ops 的区块头；
 *   - 挂载：总部总览 hq.js 里 member375Box 之后加独立
 *     容器 org375Box，再 org375Mount(容器) 一行（第二
 *     个参数可给整页重画回调，不给则卡内自重画）；或
 *     org375CardHTML() 摆卡 + org375Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 org375Restore(存档里的 cross.org375，旧
 *     档传 undefined 清残留），与 member375Restore 同处
 *     调用，save.js 照 supply374 那一行同法加一行
 *     org375（函数不在场时走 _saveForceSubkey 兜底）。
 *     只读看现状调 org375View()（可传中心编号选一个中
 *     心）。动作入口：org375Mentor(中心编号) 先问一
 *     句、org375Mentor(中心编号, true) 确认真带教，或
 *     统一走 org375Act('mentor', { dept: 中心编号 },
 *     confirmed)。
 * 函数名查重：org375 / _org375 前缀在 sandbox 内无重名
 * （2026-12-17 grep 核过，node_modules 除外）。 */
var _org375Params = {
  coolDays: 30,           /* 同一中心隔这么久再带教下一轮 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 带教记录留最近这么多笔 */
  menteeCap: 3,           /* 一轮最多带这么多名后备 */
  baseYuan: 6000,         /* 排班与课程的底钱 */
  perYuan: 4000,          /* 每名后备一个月的带教钱 */
  tenderAbility: 65,      /* 最能打的后备能力低于这条线算还嫩 */
  topRows: 8,             /* 卡上摆缺口最紧的这么多中心 */
};
/* 十四个中心（与总部名单同编号；名字眼下以总部名单为
 * 准，这里只作名单不在场时的兜底与清洗认中心用） */
var _org375Depts = [
  { id: 'ceo', name: 'CEO 办公室' }, { id: 'ops', name: '运营管理中心' },
  { id: 'scm', name: '供应链中心' }, { id: 'mkt', name: '品牌营销中心' },
  { id: 'fin', name: '财务管理中心' }, { id: 'hr', name: '人力资源中心' },
  { id: 'it', name: '信息技术中心' }, { id: 'exp', name: '拓展建设中心' },
  { id: 'qa', name: '质量安全中心' }, { id: 'law', name: '法务合规中心' },
  { id: 'aud', name: '审计风控中心' }, { id: 'str', name: '战略数据中心' },
  { id: 'cs', name: '客户服务中心' }, { id: 'dlv', name: '配送管理中心' },
];
var _org375CoreLevels = ['副总监', '办公室副主任', '经理', '主管'];
var _org375ReserveSlots = ['区域经理', '运营督导', '店长教练'];
var _org375GapLabels = ['没人接得上', '只靠一人顶着', '后备还嫩',
  '有人接得上', '看不清'];
var _org375SelDept = '';  /* 卡上点选的中心，只存页面变量 */
var _org375Msg = '';
var _org375Confirm = '';  /* 先问一句时记下中心，只记在眼前 */

/* ---------- 小工具 ---------- */
function _org375Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _org375Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _org375Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _org375Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _org375Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _org375Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _org375State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _org375IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _org375ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _org375Cash() {
  var st = _org375State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _org375Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _org375Msg = msg;
  return r;
}
function _org375Dept(id) {
  for (var i = 0; i < _org375Depts.length; i++) {
    if (_org375Depts[i].id === id) return _org375Depts[i];
  }
  return null;
}
function _org375Cost(mentees) {
  var teach = mentees * _org375Params.perYuan;
  return { baseYuan: _org375Params.baseYuan, teachYuan: teach,
    totalYuan: _org375Params.baseYuan + teach };
}
function _org375NameOk(s) {
  return typeof s === 'string' && s.length >= 1 && s.length <= 40 &&
    !/[\x00-\x1f\x7f]/.test(s) &&
    s !== '__proto__' && s !== 'constructor' && s !== 'prototype';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _org375HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.org375 &&
      typeof GAME.state.cross.org375 === 'object' &&
      !Array.isArray(GAME.state.cross.org375));
  } catch (e) { return false; }
}
function _org375Blank(today) {
  var depts = {};
  try { Object.setPrototypeOf(depts, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, depts: depts, entries: [] };
}
function _org375NextSeq(st0) {
  var seq = (st0 ? st0.seq : 0) + 1;
  if (isFinite(seq) && seq >= 1 && seq <= 999999999) return seq;
  var used = Object.create(null);
  (st0 && Array.isArray(st0.entries) ? st0.entries : []).forEach(function (e) {
    if (e && isFinite(e.seqNo)) used[e.seqNo] = true;
  });
  seq = 1;
  while (used[seq]) seq++;
  return seq;
}
/* 公司流水里对得上凭证的带教：单号、日子、金额都对得
 * 上，摘要是带教出口写下的那句，还认得出带的哪个中
 * 心；清洗留记录时这类先留。流水整本扫，不先截断。 */
function _org375JournalVerified() {
  var hits = [];
  var st = _org375State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    if (memo.indexOf('安排带教') < 0) return;
    var m = /DJ-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var deptM = /安排带教 (.+?) (\d+) 人/.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'org375' || biz.id == null) return;
    hits.push({
      docNo: m[0],
      day: Math.floor(_org375Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_org375Num(e.amountC, -10000000000000, 0, 0) / 100),
      deptName: deptM ? deptM[1] : '',
      mentees: deptM ? +deptM[2] : 0,
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 坏档清洗：只认白名单字段。记录须种类对、中心认得
 * 出、带教后备一到三人且名单对得上、底钱与带教钱照规
 * 矩重算正好对平、单号样子对且单号里的日子与记录日子
 * 对得上、日子不在往后。合格记录先全筛出来再排新旧截
 * 断，前面堆多少垃圾也挤不掉真记录；重复单号在流水验
 * 真排序之后才去重，同单号优先留流水对得上的那笔。同
 * 一中心挨得比三十天还近的后到记录不留；每中心上回带
 * 教日子与次数由留下的记录现算，单独塞的假日子不算
 * 数。只清洗已有状态，不给旧档添格。 */
function _org375Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _org375Day();
  var P = _org375Params;
  var hits = _org375JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'mentor') return;
      var dept = _org375Dept(String(o.dept || ''));
      if (!dept) return;
      /* 中心名一律照规范名记：存档里塞的别的名字不认，
       * 免得拿一个中心的编号顶另一个中心的名。 */
      var deptName = dept.name;
      var mentorName = String(o.mentorName || '').slice(0, 40);
      if (!_org375NameOk(mentorName)) return;
      if (!Array.isArray(o.menteeNames)) return;
      var menteeNames = o.menteeNames.slice(0, P.menteeCap + 1)
        .map(function (n) { return String(n || '').slice(0, 40); });
      if (!(menteeNames.length >= 1) ||
          menteeNames.length > P.menteeCap ||
          !menteeNames.every(_org375NameOk)) return;
      var mentees = Math.round(_org375Num(o.mentees, 0, 100, 0));
      if (mentees !== menteeNames.length) return;
      var cost = _org375Cost(mentees);
      if (Math.round(_org375Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_org375Num(o.teachYuan, 0, 1e12, 0)) !== cost.teachYuan ||
          Math.round(_org375Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var backupsBefore = Math.round(_org375Num(o.backupsBefore, -1, 100000, -1));
      if (!(backupsBefore >= mentees)) return;
      var topAbilityBefore = (o.topAbilityBefore == null) ? null
        : Math.round(_org375Num(o.topAbilityBefore, -1, 100, -1));
      if (topAbilityBefore != null && !(topAbilityBefore >= 0)) return;
      var gapBefore = String(o.gapBefore || '');
      if (_org375GapLabels.indexOf(gapBefore) < 0) return;
      var day = Math.round(_org375Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^DJ-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _org375Ymd(day)) return;
      entries.push({
        id: 'org375-' + (+m[2]), docNo: docNo, kind: 'mentor',
        dept: dept.id, deptName: deptName, mentorName: mentorName,
        menteeNames: menteeNames, mentees: mentees,
        baseYuan: cost.baseYuan, teachYuan: cost.teachYuan,
        totalYuan: cost.totalYuan,
        backupsBefore: backupsBefore,
        topAbilityBefore: topAbilityBefore, gapBefore: gapBefore,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 认领绑流水上的 bizRef（种类与中心编号都对上）加
   * 单号、日子、金额、摘要里的带教人数，假记录换个中
   * 心抢不到真记录那笔流水；认领次序按记录内容定死，
   * 不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.dept && hits[i].mentees === e.mentees) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries.sort(function (a, b) {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  var kept = [];
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap) return;
    var clash = kept.some(function (k) {
      return k.dept === e.dept && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var deptRecs = {};
  try { Object.setPrototypeOf(deptRecs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = deptRecs[e.dept] ||
      (deptRecs[e.dept] = { dept: e.dept, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_org375Num(st.engagedDay, 0, 100000, 0))),
    depts: deptRecs, entries: entries,
  };
}
function _org375Peek() {
  if (!_org375HasState()) return null;
  try {
    var clean = _org375Clean(GAME.state.cross.org375);
    if (clean) GAME.state.cross.org375 = clean;
    return clean;
  } catch (e) { return null; }
}
function _org375Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_org375HasState()) GAME.state.cross.org375 = _org375Blank(_org375Day());
  return _org375Peek();
}
/* 读档后以存档为准：传存档里的 org375，旧档传
 * undefined 删掉残留，不串档。 */
function org375Restore(saved) {
  if (arguments.length === 0) return _org375Peek();
  _org375Msg = ''; _org375Confirm = ''; _org375SelDept = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.org375 =
      _org375Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.org375;
  }
  return _org375Peek();
}

/* ---------- 读现账（只读，不落键、不替名册落键） ---------- */
/* 总部名册原样窥视：在职与试用期的人。名册不在场返回
 * null，绝不调会补种子的入口。 */
function _org375RosterRows() {
  var rows = null;
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP) && EMP.length) {
      rows = EMP;
    }
  } catch (e) {}
  if (!rows) {
    var st = _org375State();
    var list = st && _org375IsObj(st.employees) ? st.employees.list : null;
    if (Array.isArray(list) && list.length) rows = list;
  }
  if (!rows) return null;
  var out = rows.slice(0, 100000).filter(function (e) {
    return e && typeof e === 'object' && e.name && e.dept &&
      (!e.status || e.status === '在职' || e.status === '试用期');
  });
  return out.length ? out : null;
}
/* 各中心名单：名字与负责人以眼下名单为准，名单不在场
 * 用兜底名字、负责人暂缺。 */
function _org375DeptList() {
  var byId = Object.create(null);
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      DEPTS.forEach(function (d) {
        if (d && d.id) byId[d.id] = d;
      });
    }
  } catch (e) {}
  return _org375Depts.map(function (base) {
    var d = byId[base.id];
    return {
      id: base.id,
      name: d && d.name ? String(d.name).slice(0, 40) : base.name,
      leadTxt: d && d.lead ? String(d.lead).slice(0, 40) : '',
      hc: d ? _org375ReadNum(d.hc, 100000) : null,
    };
  });
}
/* 已指定的接班人：名册上标了的，或组织账上记了的。 */
function _org375Designated(deptId, rows) {
  var hit = null;
  rows.forEach(function (e) {
    if (!hit && e.dept === deptId && e.succ === '已指定') hit = e;
  });
  if (hit) return String(hit.name).slice(0, 40);
  var st = _org375State();
  var org = st && _org375IsObj(st.employees) ? st.employees.org : null;
  var succ = org && _org375IsObj(org.succ) ? org.succ[deptId] : null;
  if (_org375IsObj(succ) && succ.name) return String(succ.name).slice(0, 40);
  return '';
}
/* 培养计划正办着没有：读那本账，只窥视。 */
function _org375TrainBusy(today) {
  var st = _org375State();
  var people = st && _org375IsObj(st.cross) ? st.cross.orgpeople343 : null;
  var train = _org375IsObj(people) ? people.train : null;
  if (!_org375IsObj(train)) return false;
  return isFinite(+train.day) && isFinite(+train.untilDay) &&
    today >= +train.day && today <= +train.untilDay;
}
function _org375Gap(backups, topAbility, leadVacant) {
  if (backups == null) return { key: 'unknown', label: '看不清', mark: '？', rank: 3 };
  if (leadVacant || backups === 0) {
    return { key: 'urgent', label: '没人接得上', mark: '▲', rank: 0 };
  }
  if (backups === 1) {
    return { key: 'thin', label: '只靠一人顶着', mark: '▲', rank: 1 };
  }
  if (topAbility != null && topAbility < _org375Params.tenderAbility) {
    return { key: 'tender', label: '后备还嫩', mark: '●', rank: 2 };
  }
  return { key: 'ok', label: '有人接得上', mark: '●', rank: 4 };
}
function _org375DeptView(dept, rows, today, st) {
  var rec = st && st.depts ? st.depts[dept.id] : null;
  var lastDay = rec ? rec.lastDay : 0;
  var nextDay = lastDay ? lastDay + _org375Params.coolDays : 0;
  var base = {
    dept: dept.id, name: dept.name, hc: dept.hc,
    headcount: null, leadName: '', leadVacant: false,
    backups: null, backupNames: [], topName: '', topPos: '',
    topAbility: null, topPerf: null, topYrs: null,
    designated: '', gap: 'unknown', gapLabel: '看不清', mark: '？',
    gapRank: 3, mentorCount: rec ? rec.count : 0,
    lastDay: lastDay, lastTxt: lastDay ? _org375Date(lastDay) : '',
    nextDay: nextDay, nextTxt: nextDay > today ? _org375Date(nextDay) : '',
    reasons: [],
  };
  if (!rows) {
    base.reasons.push('总部名册还没摆出来，这个中心后备几人暂缺，先不编');
    return base;
  }
  var mine = rows.filter(function (e) { return e.dept === dept.id; });
  base.headcount = mine.length;
  var leadRow = null;
  mine.forEach(function (e) {
    if (!leadRow && e.level === '总监') leadRow = e;
  });
  if (leadRow) {
    base.leadName = String(leadRow.name).slice(0, 40);
  } else if (dept.leadTxt && dept.leadTxt.indexOf('空缺') < 0) {
    /* 名单上记着负责人，名册里没单列这一行 */
    base.leadName = dept.leadTxt;
  } else {
    base.leadVacant = true;
  }
  var backupRows = mine.filter(function (e) {
    return e !== leadRow && _org375CoreLevels.indexOf(e.level) >= 0;
  }).sort(function (a, b) {
    return ((_org375ReadNum(b.ability, 100) || 0) -
      (_org375ReadNum(a.ability, 100) || 0)) ||
      ((_org375ReadNum(b.perf, 100) || 0) -
        (_org375ReadNum(a.perf, 100) || 0));
  });
  base.backups = backupRows.length;
  base.backupNames = backupRows.slice(0, _org375Params.menteeCap)
    .map(function (e) { return String(e.name).slice(0, 40); });
  var top = backupRows[0] || null;
  if (top) {
    base.topName = String(top.name).slice(0, 40);
    base.topPos = String(top.pos || top.slot || top.level || '').slice(0, 40);
    var ab = _org375ReadNum(top.ability, 100);
    base.topAbility = ab == null ? null : Math.round(ab);
    var pf = _org375ReadNum(top.perf, 100);
    base.topPerf = pf == null ? null : Math.round(pf);
    var yr = _org375ReadNum(top.yrs, 60);
    base.topYrs = yr == null ? null : Math.round(yr * 10) / 10;
  }
  base.designated = _org375Designated(dept.id, rows);
  var gap = _org375Gap(base.backups, base.topAbility, base.leadVacant);
  base.gap = gap.key; base.gapLabel = gap.label;
  base.mark = gap.mark; base.gapRank = gap.rank;
  var reasons = [];
  reasons.push('在职 ' + base.headcount + ' 人' +
    (dept.hc != null ? '，编制 ' + Math.round(dept.hc) + ' 人' : ''));
  if (base.leadVacant) reasons.push('负责人还空着，事没人拍板');
  else reasons.push('负责人是' + base.leadName);
  if (base.backups === 0) {
    reasons.push('后备一个没有，负责人一走就没人接得上');
  } else {
    reasons.push('后备 ' + base.backups + ' 人，最能打的是' + base.topName +
      (base.topPos ? '（' + base.topPos + '）' : '') +
      (base.topAbility != null ? '，能力 ' + base.topAbility + ' 分' : '，能力分暂缺') +
      (base.topPerf != null ? '、绩效 ' + base.topPerf + ' 分' : '') +
      (base.topYrs != null ? '、来了 ' + base.topYrs + ' 年' : ''));
    if (base.backups === 1) reasons.push('就靠这一个人顶着，他一走梯队就断了');
    else if (base.topAbility != null &&
        base.topAbility < _org375Params.tenderAbility) {
      reasons.push('后备人数够，最能打的还嫩，真接班还得再练');
    }
  }
  if (base.designated) reasons.push('已指定的接班人是' + base.designated);
  else if (base.backups > 0) reasons.push('还没指定接班人，先带教练起来');
  if (lastDay) {
    reasons.push('上回' + _org375Date(lastDay) + '安排过带教' +
      (nextDay > today ? '，' + _org375Date(nextDay) + '之后再带下一轮' : ''));
  }
  base.reasons = reasons;
  return base;
}
function _org375NamesBad(row, mentees) {
  var names = (row.backupNames || []).slice(0, mentees);
  return names.length !== mentees || !names.every(_org375NameOk);
}
/* 带教一轮的账：负责人带最能打的三名后备，底钱与带教
 * 钱拆开。能不能带、为什么不能，都在这里说清。 */
function _org375Step(row, today, cash, trainBusy) {
  var P = _org375Params;
  var mentees = row.backups == null ? 0
    : Math.min(P.menteeCap, row.backups);
  var cost = mentees ? _org375Cost(mentees)
    : { baseYuan: 0, teachYuan: 0, totalYuan: 0 };
  var why = '';
  if (row.backups == null) {
    why = '总部名册暂缺，这个中心后备几人看不清，先把名册摆出来再带教';
  } else if (row.leadVacant) {
    why = '这个中心负责人还空着，没人带队，先把负责人补上再带教';
  } else if (row.backups === 0) {
    why = '这个中心后备一个没有，没人可带，先招人或调人进来再带教';
  } else if (!_org375NameOk(row.leadName) ||
      _org375NamesBad(row, mentees)) {
    /* 入口与清洗同一套规矩：名字记不实就不先付钱 */
    why = '负责人或后备的名字暂缺，先把名册记细了再带教';
  } else if (trainBusy) {
    why = '培养计划正办着，同一批骨干不带两遍，等那一轮办完再安排';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚带教过这个中心，' + row.nextTxt +
      '之后再带下一轮，练一个月再看';
  } else if (cash == null) why = '公司现金的账还没对上，先不带教';
  else if (cash < cost.totalYuan) {
    why = '带教这一轮要花 ' + _org375Money(cost.totalYuan) +
      '，公司现金只有 ' + _org375Money(cash) + '，还差 ' +
      _org375Money(cost.totalYuan - cash);
  }
  return {
    mentees: mentees, menteeNames: row.backupNames.slice(0, mentees),
    baseYuan: cost.baseYuan, teachYuan: cost.teachYuan,
    totalYuan: cost.totalYuan,
    canMentor: !why, why: why || '现在就可以安排带教',
  };
}
/* ---------- 回看对照：带教时后备几人对眼下后备几人 ---------- */
function _org375EntryView(e, rowByDept) {
  var row = rowByDept[e.dept];
  var nowBackups = row ? row.backups : null;
  var text = _org375Date(e.day) + '安排' + e.mentorName + '带教' +
    e.deptName + '的' + e.menteeNames.join('、') + '（单号 ' + e.docNo +
    '），花了' + _org375Money(e.totalYuan) + '；带教时后备 ' +
    e.backupsBefore + ' 人（' + e.gapBefore + '）';
  if (nowBackups == null) text += '；眼下这个中心后备几人暂缺，变化先对照不了。';
  else text += '，眼下后备 ' + nowBackups + ' 人。变化只对照，不都算到带教头上。';
  return {
    docNo: e.docNo, dept: e.dept, deptName: e.deptName,
    mentorName: e.mentorName, menteeNames: e.menteeNames,
    mentees: e.mentees, totalYuan: e.totalYuan,
    day: e.day, dateTxt: _org375Date(e.day),
    backupsBefore: e.backupsBefore, backupsNow: nowBackups,
    topAbilityBefore: e.topAbilityBefore, gapBefore: e.gapBefore,
    text: text,
  };
}

/* ---------- 只读现状 ---------- */
function org375View(deptId) {
  var P = _org375Params;
  var today = _org375Day();
  var cash = _org375Cash();
  var st = _org375Peek();
  var rows = _org375RosterRows();
  var trainBusy = _org375TrainBusy(today);
  var missing = [];
  if (cash == null) missing.push('公司现金的账还没对上，带教要花多少、够不够付先看不了。');
  if (!rows) {
    missing.push('总部名册暂缺，接班人够不够先看不了；名册摆出来，这里就会按中心排出来。');
  }
  var deptRows = _org375DeptList().map(function (d) {
    return _org375DeptView(d, rows, today, st);
  });
  var rowByDept = Object.create(null);
  deptRows.forEach(function (r) { rowByDept[r.dept] = r; });
  var ranked = deptRows.slice().sort(function (a, b) {
    if (a.gapRank !== b.gapRank) return a.gapRank - b.gapRank;
    return (a.backups == null ? 999 : a.backups) -
      (b.backups == null ? 999 : b.backups);
  });
  var sel = (deptId && rowByDept[deptId]) ||
    (_org375SelDept && rowByDept[_org375SelDept]) || ranked[0] || null;
  var reserve = null, core = null, designatedCount = null;
  if (rows) {
    reserve = rows.filter(function (e) {
      return e.dept === 'ops' &&
        (_org375ReserveSlots.indexOf(e.slot) >= 0 ||
         _org375ReserveSlots.indexOf(e.pos) >= 0);
    }).length;
    core = rows.filter(function (e) {
      return _org375CoreLevels.indexOf(e.level) >= 0;
    }).length;
    designatedCount = deptRows.filter(function (r) {
      return !!r.designated;
    }).length;
  }
  var urgent = deptRows.filter(function (r) { return r.gap === 'urgent'; });
  var thin = deptRows.filter(function (r) {
    return r.gap === 'thin' || r.gap === 'tender';
  });
  var review = _org375Review(st, rowByDept, today);
  var text;
  if (!rows) {
    text = '总部名册还没对上，接班人够不够这里先看不了，不编梯队。';
  } else {
    text = '十四个中心里，' +
      (urgent.length
        ? urgent.length + ' 个没人接得上（' +
          urgent.map(function (r) { return r.name; }).join('、') + '）'
        : '没有中心断了梯队') +
      (thin.length ? '，' + thin.length + ' 个只靠一人顶着或后备还嫩' : '') +
      '；储备店长 ' + reserve + ' 人，中心骨干 ' + core +
      ' 人，已指定接班人的中心 ' + designatedCount + ' 个' +
      (cash == null ? '。' : '。公司现金眼下 ' + _org375Money(cash) + '。');
  }
  return {
    known: !!rows, day: today, dateTxt: _org375Date(today),
    cashYuan: cash, trainBusy: trainBusy,
    reserve: reserve, core: core, designatedCount: designatedCount,
    urgentCount: rows ? urgent.length : null,
    thinCount: rows ? thin.length : null,
    rows: ranked.slice(0, P.topRows), allRows: deptRows,
    selDept: sel ? sel.dept : '', sel: sel,
    step: sel ? _org375Step(sel, today, cash, trainBusy) : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _org375Review(st, rowByDept, today) {
  var P = _org375Params;
  var history = st ? st.entries.map(function (e) {
    return _org375EntryView(e, rowByDept);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return {
      count: rows.length,
      mentees: rows.reduce(function (n, e) { return n + e.mentees; }, 0),
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近一个月安排过' + recent.count + '轮带教、带了 ' + recent.mentees +
      ' 名后备，共花' + _org375Money(recent.totalYuan) +
      '；再往前一个月安排过' + earlier.count + '轮，共花' +
      _org375Money(earlier.totalYuan) +
      '。每轮带教时后备几人、眼下后备几人都在下面对照。'
    : '近一个月还没安排过带教' +
      (earlier.count
        ? '；再往前一个月安排过' + earlier.count + '轮，共花' +
          _org375Money(earlier.totalYuan) + '。'
        : '；哪个中心只靠一人顶着，就安排负责人带一轮。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _org375Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try {
    gate = governanceMajorExecuteGate('invest', fee, opts,
      { boardCheck: true, boardConsume: true });
  } catch (e) {
    return { ok: false, reason: 'gate', cost: fee,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' +
      _org375Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _org375GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _org375GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：带教只从这里走，labor 科目与人力
 * 账同账。付不出去整笔不动。 */
function _org375PayCompany(total, why, dept) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'labor', bizRef: { type: 'org375', id: dept }, memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手动作：安排带教一轮（两步确认） ---------- */
function org375Mentor(deptId, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  if (!_org375Dept(String(deptId || ''))) {
    return _org375Reject('dept',
      '没认出带教哪个中心，先从梯队里选一个中心再安排，钱一分没动。');
  }
  var today = _org375Day();
  var view = org375View(deptId);
  var row = view.sel;
  var step = _org375Step(row, today, view.cashYuan, view.trainBusy);
  if (!step.canMentor) {
    return _org375Reject('mentor',
      row.name + '这一轮先带不了：' + step.why + '，钱一分没动。',
      { dept: row.dept, mentees: step.mentees,
        totalYuan: step.totalYuan });
  }
  if (confirmed !== true) {
    _org375Confirm = row.dept;
    _org375SelDept = row.dept;
    return _org375Reject('confirm',
      '真要安排' + row.leadName + '带教' + row.name + '的' +
      step.menteeNames.join('、') + '吗？这个中心在职 ' + row.headcount +
      ' 人、后备 ' + row.backups + ' 人（' + row.gapLabel +
      '）。跟岗练一个月，排班与课程底钱 ' + _org375Money(step.baseYuan) +
      '、每名后备带教钱 ' + _org375Money(_org375Params.perYuan) + ' 共 ' +
      _org375Money(step.teachYuan) + '，一共 ' +
      _org375Money(step.totalYuan) +
      '，钱从公司现金出。带教只记这一笔，不涨能力分也不改办事快慢，后备接不接得上照名册自己的账走。想好了再确认，什么都还没变。',
      { needConfirm: true, dept: row.dept, mentees: step.mentees,
        menteeNames: step.menteeNames, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _org375Gate(step.totalYuan, gateOpts, '这一轮带教');
  if (gate) { _org375Msg = gate.msg; return gate; }
  var hadKey = _org375HasState();
  var st = _org375Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.org375; } catch (e) {}
    }
  };
  if (!st) {
    _org375GateRollback(gateOpts);
    return _org375Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍梯队与现金，对不上整笔不动 */
  var fresh = org375View(row.dept);
  var freshRow = fresh.sel;
  var freshStep = freshRow
    ? _org375Step(freshRow, today, fresh.cashYuan, fresh.trainBusy) : null;
  if (!freshRow || freshRow.dept !== row.dept || !freshStep.canMentor ||
      freshStep.mentees !== step.mentees ||
      freshStep.totalYuan !== step.totalYuan ||
      freshStep.menteeNames.join('、') !== step.menteeNames.join('、')) {
    undoKey();
    _org375GateRollback(gateOpts);
    return _org375Reject('mentor',
      row.name + '眼下的账和刚才对不上，先不带教，钱一分没动。',
      { dept: row.dept });
  }
  row = freshRow;
  step = freshStep;
  st = _org375Peek() || st;
  var seq = _org375NextSeq(st);
  var docNo = 'DJ-' + _org375Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '在职 ' + row.headcount + ' 人、后备 ' +
    row.backups + ' 人（' + row.gapLabel + '），负责人' + row.leadName +
    '，最能打的后备' + row.topName +
    (row.topAbility != null ? '能力 ' + row.topAbility + ' 分' : '') +
    '；安排带教' + step.menteeNames.join('、') + '跟岗练一个月，底钱 ' +
    _org375Money(step.baseYuan) + '、带教钱 ' +
    _org375Money(step.teachYuan) + '，钱从公司现金出。';
  var deptName = _org375Dept(row.dept).name;
  var why = '安排带教 ' + deptName + ' ' + step.mentees + ' 人 · ' +
    row.leadName + '带' + step.menteeNames.join('、') + '（单号 ' +
    docNo + '）';
  if (!_org375PayCompany(step.totalYuan, why, row.dept)) {
    undoKey();
    _org375GateRollback(gateOpts);
    return _org375Reject('settle',
      '这一轮带教的钱没能付出去，带教没安排成，钱一分没动，稍后再试。',
      { dept: row.dept });
  }
  _org375GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'org375-' + seq, docNo: docNo, kind: 'mentor',
    dept: row.dept, deptName: deptName, mentorName: row.leadName,
    menteeNames: step.menteeNames, mentees: step.mentees,
    baseYuan: step.baseYuan, teachYuan: step.teachYuan,
    totalYuan: step.totalYuan,
    backupsBefore: row.backups, topAbilityBefore: row.topAbility,
    gapBefore: row.gapLabel,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _org375Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _org375Confirm = '';
  _org375SelDept = row.dept;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('人力资源中心', '人力资源总监林小梅',
        '安排' + row.leadName + '带教' + row.name + '的' +
        step.menteeNames.join('、') + '，花了 ' +
        _org375Money(step.totalYuan) + '（单号 ' + docNo +
        '）；带教时这个中心后备 ' + row.backups + ' 人（' +
        row.gapLabel + '）。', '组织');
    }
  } catch (e) {}
  _org375Msg = '✓ ' + _org375Date(today) + '，安排' + row.leadName +
    '带教' + row.name + '的' + step.menteeNames.join('、') + '（单号 ' +
    docNo + '），花了 ' + _org375Money(step.totalYuan) + '（底钱 ' +
    _org375Money(step.baseYuan) + '、带教钱 ' +
    _org375Money(step.teachYuan) + '）；带教时后备 ' + row.backups +
    ' 人，往后回看与眼下对照。同一中心隔三十天再带下一轮。';
  return {
    ok: true, docNo: docNo, dept: row.dept, deptName: deptName,
    mentorName: row.leadName, menteeNames: step.menteeNames,
    mentees: step.mentees, baseYuan: step.baseYuan,
    teachYuan: step.teachYuan, totalYuan: step.totalYuan,
    backupsBefore: row.backups, topAbilityBefore: row.topAbility,
    gapBefore: row.gapLabel,
    dateTxt: _org375Date(today), basis: basis, msg: _org375Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function org375Act(act, arg, confirmed) {
  if (act === 'mentor') {
    var a = arg && typeof arg === 'object' ? arg : {};
    return org375Mentor(a.dept, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，梯队慢慢看。' };
}

/* ---------- 卡片：接班人够不够（只看不落键） ---------- */
function _org375BtnStyle(disabled, active) {
  return 'box-sizing:border-box;max-width:100%;min-height:44px;' +
    'padding:8px 14px;margin:4px 6px 4px 0;white-space:normal;' +
    'overflow-wrap:anywhere;text-align:center;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:' + (active
      ? 'linear-gradient(165deg,rgba(96,74,34,.95),rgba(74,56,26,.95))'
      : 'linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92))') +
    ';color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _org375HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _org375SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _org375Row(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _org375Esc(label) +
    (note ? ' <span style="' + _org375SubStyle() + '">' +
      _org375Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _org375Esc(amountTxt) + '</span></div>';
}
function org375CardHTML() {
  var view = org375View();
  var html = '<div class="org375-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _org375SubStyle() + '">' +
    '人力资源总监林小梅把每个中心的关键岗位摆开看：负责人是谁、底下几个人接得上；' +
    '哪个中心只靠一人顶着，就安排负责人带一轮。' +
    '</div>';
  if (_org375Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _org375Esc(_org375Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _org375Esc(view.text) + '</div>';
  html += '<div style="' + _org375HeadStyle() + '">▲ 缺口最紧的中心</div>';
  view.rows.forEach(function (r) {
    var active = r.dept === view.selDept;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _org375Row(r.mark + ' ' + r.name,
      r.backups == null ? '后备几人暂缺'
        : '后备 ' + r.backups + ' 人 · ' + r.gapLabel,
      r.headcount == null ? '在职多少暂缺'
        : '在职 ' + r.headcount + ' 人，负责人' +
          (r.leadVacant ? '还空着' : r.leadName));
    html += '<div style="' + _org375SubStyle() + ';padding:2px 0">' +
      _org375Esc(r.reasons.join('；')) + '。</div>';
    html += '<button type="button" data-org375-act="sel:' + r.dept +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _org375BtnStyle(false, active) + '">' +
      (active ? '● 正在看这个中心' : '◆ 看这个中心') + ' · ' +
      _org375Esc(r.name) + '</button>';
    html += '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _org375SubStyle() + ';padding:2px 0">' +
      _org375Esc(m) + '</div>';
  });
  /* 安排带教一轮 */
  if (view.sel && view.step) {
    var sel = view.sel, s = view.step;
    html += '<div style="' + _org375HeadStyle() + '">¥ 安排带教 · ' +
      _org375Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      (sel.leadVacant
        ? '这个中心负责人还空着，没人带队，先把负责人补上。'
        : _org375Esc(sel.leadName) + '带最能打的后备跟岗练一个月，钱从公司现金出；带教只记这一笔，不涨能力分也不改办事快慢。') +
      '</div>';
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (_org375Confirm === sel.dept) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要安排带教' + _org375Esc(sel.name) +
        '的' + _org375Esc(s.menteeNames.join('、')) + '吗？一共 ' +
        _org375Money(s.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-org375-act="yes:' + sel.dept +
        '" style="' + _org375BtnStyle(false, true) +
        '">¥ 就这样带教</button>';
      html += '<button type="button" data-org375-act="no" style="' +
        _org375BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-org375-act="ask:' + sel.dept +
        '"' + (s.canMentor ? '' : ' disabled') + ' style="' +
        _org375BtnStyle(!s.canMentor, false) + '">¥ 安排带教 ' +
        s.mentees + ' 名后备 · ' + _org375Money(s.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _org375SubStyle() + ';padding:2px 0">' +
      _org375Esc('这一轮带' +
        (s.menteeNames.length ? s.menteeNames.join('、') : '（没人可带）') +
        '，底钱 ' + _org375Money(s.baseYuan) + '、带教钱 ' +
        _org375Money(s.teachYuan) + '；' + s.why + '。') + '</div>';
  }
  /* 回看对照 */
  html += '<div style="' + _org375HeadStyle() + '">☰ 回看近一个月带教</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _org375Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _org375SubStyle() + ';padding:2px 0">' +
      _org375Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function org375Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _org375Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = org375CardHTML(); org375Bind(root); }
  };
  root.querySelectorAll('[data-org375-act]').forEach(function (b) {
    if (b._org375Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._org375Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-org375-act') || '');
      var r = null;
      var parts = act.split(':');
      if (parts[0] === 'sel') {
        _org375SelDept = parts[1] || '';
        _org375Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = org375Mentor(parts[1]);
        if (!r || !r.needConfirm) _org375Confirm = '';
      } else if (parts[0] === 'yes') {
        r = org375Mentor(parts[1], true, { founderConfirmed: true });
        _org375Confirm = '';
      } else if (act === 'no') {
        _org375Confirm = '';
        done('先不带教，钱还留在公司现金里，梯队照常顶着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function org375Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>接班人够不够</h4><div id="org375CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#org375CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = org375CardHTML();
    org375Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 接班人够不够结束 v3.75 ================= */
