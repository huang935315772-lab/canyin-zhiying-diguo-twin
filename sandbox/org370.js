/* ================= 部门办事进度（sandbox/org370.js）v3.70 =================
 * 总部总览新增「部门办事进度」卡第一步：十四个中心办事
 * 快慢一屏看清，哪件待审批卡得最久排在前面，老板还能亲
 * 手催一催一个部门。
 *   ① 每部门一屏摆现账：待审批件数（读审批现账 APPR，
 *      按 a.dept 对部门名、a.status 为「待审批」数，与总
 *      部页眉待审批汇总同一口径）、月预算与预算消耗（读
 *      DEPTS 的 budget 万与 used 百分比）、办事效率（先
 *      读 deptEffLive 现账，读不到退回 DEPTS 的 eff）、
 *      负责人（leadName 现账）、编制。哪本账读不到就明
 *      说暂缺，不编数：审批现账还没摆上桌时待审批件数
 *      暂缺，不拿零冒充；本卡只看不替审批现账落种子，
 *      总部总览页眉先数过待审批汇总，摆到这张卡时现账
 *      已经在桌上。
 *   ② 卡得最久的待办排前：审批单上没有单独的提交日子
 *      一格，提交日子读它流转记录里最早一笔写下的年月
 *      日（history 的 time）；记录里认不出日子、或日子
 *      写在往后的，明说提交日子暂缺、排在有日子的后
 *      面，不编日子。部门行按本部门最久那件待办排前，
 *      另列全公司卡得最久的几件：哪件、哪个部门、谁提
 *      的、多少钱、卡了多少日子、眼下等谁点头。
 *   ③ 亲手动作：催办一个部门。真扣公司现金 ¥200，只经
 *      GAME.mut.money.spend 一处出口、科目 misc、挂部门
 *      号、催办单号写进流水摘要留凭证；这 ¥200 是请人
 *      赶工、加急送件的花费。同部门隔七天再催下一回。
 *      没认出部门、待审批现账暂缺、这个部门眼下没有待
 *      办、隔的日子没到、公司现金不够，一律整笔不动—
 *      —不扣钱、不落键、不留半张凭证。催办只记本卡记
 *      录并留一周后回看对照（催时这个部门待办几件、眼
 *      下几件，少了多了照实摆），不另给办事效率添好
 *      处：效率仍由各部门自己的人手与安排说了算，同一
 *      份好处不算两遍。
 *   ④ 回看近一个月催办记录：近一个月催过几回、花了多
 *      少、每回催的哪个部门、催时待办几件眼下几件，摆
 *      在一起对照；没催过就明说。
 * 状态挂 GAME.state.cross.org370（随全量克隆进存档，格
 * 式仍为 1），懒种子：只看卡、看进度都不落键，第一次
 * 真催办才落键；旧档没有这一格照常打开，开局零变化。
 * 读档清洗只认白名单字段：催办记录须部门认得出、金额
 * 正是 ¥200、单号样子对且单号里的日子与记录日子对得
 * 上、日子不在往后，重复单号只留一笔；先按日子新旧排
 * 好再留最近六十笔，流水里对得上单号的先留，假记录挤
 * 不掉真记录；同部门上回催办日子与次数一律由留下的记
 * 录现算，单独塞进来的假日子不算数、堵不了真催办。文
 * 案只写游戏世界里的事，日期一律年月日，按钮不小于
 * 44px、带字带形，深玻璃面板浮在城市之上。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 hq.js、wb.js、talent.js、appr.js
 *     之后（部门名单、负责人、办事效率、审批现账都守卫
 *     读取，未拼入也不报错：读不到明说暂缺，催办会被婉
 *     拒、零副作用）；
 *   - 挂载：总部总览 hq.js secHQ 总览段照同款加独立容
 *     器一行，排在组织几张卡之后、财富卡那格附近：
 *       var _org370Box = document.createElement('div');
 *       _org370Box.id = 'org370Box'; B.appendChild(_org370Box);
 *       try { if (typeof org370Mount === 'function')
 *         org370Mount(_org370Box); } catch (e) {}
 *     或摆 org370CardHTML() 后 org370Bind(box, 重画函数)
 *     绑按钮。只读数据调 org370View()，动作调
 *     org370Urge(部门id)（也认部门名），或统一走
 *     org370Act('urge', 部门id)；
 *   - 日界：不需要。隔的日子、一周后回看都是看卡时按日
 *     子现算；
 *   - 读档后调 org370Restore(存档里的 cross.org370，旧
 *     档传 undefined 清残留)，与其它卡的 Restore 同处调
 *     用。
 * 函数名查重：org370 / _org370 前缀在 sandbox 内无重名
 * （2026-12-17 grep 核过，node_modules 除外）。 */
var _org370Params = {
  urgeCostYuan: 200,     /* 催办一回真扣公司现金 */
  urgeCoolDays: 7,       /* 同部门隔这么久再催下一回 */
  reviewDays: 7,         /* 催后一周回看对照 */
  windowDays: 30,        /* 回看近一个月催办记录 */
  entryCap: 60,          /* 催办记录留最近这么多笔 */
  stuckCap: 6,           /* 卡得最久的待办列这么多件 */
};
var _org370Msg = '';

/* ---------- 小工具 ---------- */
function _org370Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _org370Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _org370Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _org370Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _org370Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
/* 年月日换回日子数：锚点 2026年5月4日为第 1 天 */
function _org370DayOfYmd(y, m, d) {
  var ms = Date.UTC(y, m - 1, d) - Date.UTC(2026, 4, 4);
  if (!isFinite(ms)) return null;
  var day = Math.round(ms / 86400000) + 1;
  return (day >= 1 && day <= 100000) ? day : null;
}
function _org370Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _org370Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _org370Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _org370Msg = msg;
  return r;
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _org370Depts() {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      return DEPTS.filter(function (d) {
        return d && typeof d === 'object' && d.id && d.name;
      });
    }
  } catch (e) {}
  return [];
}
function _org370DeptOf(idOrName) {
  if (idOrName == null || idOrName === '') return null;
  var hit = null;
  _org370Depts().forEach(function (d) {
    if (String(d.id) === String(idOrName) || String(d.name) === String(idOrName)) {
      hit = d;
    }
  });
  return hit;
}
function _org370Lead(d) {
  try {
    if (typeof leadName === 'function') {
      var n = leadName(d);
      if (n) return String(n);
    }
  } catch (e) {}
  var lead = String((d && d.lead) || '');
  if (!lead) return '';
  var parts = lead.split('·').map(function (s) { return s.trim(); });
  if (parts.length < 2) return parts[0];
  return /总监|总裁|秘书|总$/.test(parts[0]) ? parts[1] : parts[0];
}
function _org370Eff(d) {
  var eff = null;
  try {
    if (typeof deptEffLive === 'function') eff = deptEffLive(d);
  } catch (e) { eff = null; }
  if (typeof eff !== 'number' || !isFinite(eff)) eff = d ? d.eff : null;
  if (typeof eff !== 'number' || !isFinite(eff)) return null;
  return Math.round(_org370Num(eff, 0, 100, 0));
}
/* 审批现账：摆上桌了才读；还没摆上桌返回 null 明说暂
 * 缺，本卡不替它落种子、只看不改。 */
function _org370Appr() {
  try {
    if (typeof APPR !== 'undefined' && Array.isArray(APPR)) return APPR;
  } catch (e) {}
  return null;
}
/* 提交日子：审批单没有单独一格，读流转记录里最早一笔
 * 写下的年月日；认不出、或写在往后的，返回 null。 */
function _org370SubmittedDay(a, today) {
  var best = null;
  var scan = function (t) {
    var m = /(\d{4})年(\d{1,2})月(\d{1,2})日/.exec(String(t || ''));
    if (!m) return;
    var day = _org370DayOfYmd(+m[1], +m[2], +m[3]);
    if (day == null || day > today) return;
    if (best == null || day < best) best = day;
  };
  if (a && Array.isArray(a.history)) {
    a.history.slice(0, 200).forEach(function (h) { if (h) scan(h.time); });
  }
  if (a && Array.isArray(a.levels)) {
    a.levels.slice(0, 20).forEach(function (l) { if (l) scan(l.time); });
  }
  return best;
}
function _org370WaitingWho(a) {
  if (!a || !Array.isArray(a.levels)) return '';
  var cur = null;
  a.levels.forEach(function (l) {
    if (!cur && l && l.status === 'current') cur = l;
  });
  if (!cur) return '';
  return [cur.role, cur.name].filter(Boolean).join(' ');
}
/* 待审批现账一处算清：每部门件数、最久那件、全公司卡
 * 得最久的几件，卡面与催办都认这一份。 */
function _org370Pending(today) {
  var list = _org370Appr();
  if (!list) return null;
  var byDeptName = {};
  var stuck = [];
  var total = 0, noDate = 0;
  list.slice(0, 20000).forEach(function (a) {
    if (!a || typeof a !== 'object' || a.status !== '待审批') return;
    total++;
    var deptName = String(a.dept || '');
    var subDay = _org370SubmittedDay(a, today);
    var age = subDay == null ? null : today - subDay;
    if (age == null) noDate++;
    var row = byDeptName[deptName] ||
      (byDeptName[deptName] = { count: 0, oldestAge: null, oldestTitle: '' });
    row.count++;
    if (age != null && (row.oldestAge == null || age > row.oldestAge)) {
      row.oldestAge = age;
      row.oldestTitle = String(a.title || '一件待办').slice(0, 60);
    }
    stuck.push({
      no: String(a.no || ''), title: String(a.title || '一件待办').slice(0, 60),
      deptName: deptName, applicant: String(a.applicant || '').slice(0, 30),
      amountYuan: (typeof a.amount === 'number' && isFinite(a.amount) && a.amount > 0)
        ? Math.round(Math.min(a.amount, 1000000000)) : 0,
      submittedDay: subDay,
      submittedTxt: subDay == null ? '' : _org370Date(subDay),
      ageDays: age,
      waitingWho: _org370WaitingWho(a),
    });
  });
  stuck.sort(function (x, y) {
    var ax = x.ageDays == null ? -1 : x.ageDays;
    var ay = y.ageDays == null ? -1 : y.ageDays;
    if (ay !== ax) return ay - ax;
    return y.amountYuan - x.amountYuan;
  });
  return { total: total, noDate: noDate, byDeptName: byDeptName, stuck: stuck };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _org370HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.org370 &&
      typeof GAME.state.cross.org370 === 'object' &&
      !Array.isArray(GAME.state.cross.org370));
  } catch (e) { return false; }
}
function _org370Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, depts: {}, entries: [] };
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，冷却记录不会因为序号太长被清洗丢掉。 */
function _org370NextSeq(st0) {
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
/* 流水里对得上单号的催办记录：单号写进摘要、金额正是
 * 催办那 ¥200，还认得出催的是哪个部门（流水挂的部门号，
 * 没有就认摘要里的部门名），清洗留记录时这类先留；同单
 * 号的假记录冒充不了别的部门。流水整本扫，不先截断，
 * 前面堆多少别的流水也挤不掉这笔凭证。 */
function _org370JournalDocNos() {
  var seen = Object.create(null);
  var journal = null;
  try {
    journal = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money)
      ? GAME.state.money.journal : null;
  } catch (e) { journal = null; }
  if (!Array.isArray(journal)) return seen;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    if (Math.round(+e.amountC || 0) !== -_org370Params.urgeCostYuan * 100) return;
    var memo = String(e.memo || '');
    var m = /CB-\d{8}-\d{3,9}(?!\d)/.exec(memo);
    if (!m) return;
    var ref = (e.bizRef && typeof e.bizRef === 'object') ? e.bizRef : null;
    var nameM = /：(.+?)催办待审批事项/.exec(memo);
    var hit = {
      deptId: ref && ref.type === 'dept' ? String(ref.id) : '',
      deptName: nameM ? nameM[1] : '',
    };
    if (!seen[m[0]] || (!seen[m[0]].deptId && !seen[m[0]].deptName)) {
      seen[m[0]] = hit;
    }
  });
  return seen;
}
/* 坏档清洗：只认白名单字段。记录须部门认得出、金额正
 * 是 ¥200、单号样子对（序号至多九位，太长的单号不认，
 * 免得序号撑爆、冷却失效连点重复扣款）且单号里的日子
 * 与记录日子对得上、日子不在往后。合格记录先全筛出来
 * 再排新旧截断，前面堆多少垃圾也挤不掉真记录；重复单
 * 号在流水验真排序之后才去重，同单号优先留流水对得上
 * 的那笔，假记录劫持不了真记录。先排好新旧再留最近六
 * 十笔；部门上回催办日子与次数由留下的记录现算，单独
 * 塞的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _org370Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _org370Day();
  var depts = _org370Depts();
  var deptById = Object.create(null);
  depts.forEach(function (d) { deptById[String(d.id)] = d; });
  var verified = _org370JournalDocNos();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'urge') return;
      var dept = deptById[String(o.deptId || '')];
      if (!dept) return;
      if (Math.round(+o.amountYuan || 0) !== _org370Params.urgeCostYuan) return;
      var day = Math.round(_org370Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^CB-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _org370Ymd(day)) return;
      var hit = verified[docNo];
      entries.push({
        id: 'org370-' + (+m[2]), docNo: docNo, kind: 'urge',
        deptId: String(dept.id), deptName: String(dept.name),
        lead: _org370Lead(dept),
        amountYuan: _org370Params.urgeCostYuan, day: day,
        pendingBefore: Math.round(_org370Num(o.pendingBefore, 0, 10000, 0)),
        seqNo: +m[2],
        verified: !!hit && (hit.deptId
          ? hit.deptId === String(dept.id)
          : hit.deptName ? hit.deptName === String(dept.name) : true),
      });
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
  entries = entries.slice(0, _org370Params.entryCap);
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var deptRecs = {};
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = deptRecs[e.deptId] ||
      (deptRecs[e.deptId] = { deptId: e.deptId, lastUrgeDay: 0, urgeCount: 0 });
    rec.urgeCount++;
    if (e.day > rec.lastUrgeDay) rec.lastUrgeDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_org370Num(st.engagedDay, 0, 100000, 0))),
    depts: deptRecs, entries: entries,
  };
}
function _org370Peek() {
  if (!_org370HasState()) return null;
  try {
    var clean = _org370Clean(GAME.state.cross.org370);
    if (clean) GAME.state.cross.org370 = clean;
    return clean;
  } catch (e) { return null; }
}
function _org370Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_org370HasState()) GAME.state.cross.org370 = _org370Blank(_org370Day());
  return _org370Peek();
}
/* 读档后以存档为准：传存档里的 org370，旧档传
 * undefined 删掉残留，不串档。 */
function org370Restore(saved) {
  if (arguments.length === 0) return _org370Peek();
  _org370Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.org370 = _org370Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.org370;
  }
  return _org370Peek();
}

/* ---------- 回看对照：催时待办对眼下待办 ---------- */
function _org370EntryView(e, today, pending) {
  var now = null;
  if (pending) {
    var row = pending.byDeptName[e.deptName];
    now = row ? row.count : 0;
  }
  var reviewDay = e.day + _org370Params.reviewDays;
  var diff = now == null ? null : now - e.pendingBefore;
  var text = _org370Date(e.day) + '催过' + e.deptName + '，花了' +
    _org370Money(e.amountYuan) + '（单号 ' + e.docNo + '），催时待办' +
    e.pendingBefore + '件';
  if (now == null) {
    text += '；眼下待审批的账暂缺，变化先对照不了。';
  } else if (today < reviewDay) {
    text += '，眼下' + now + '件；' + _org370Date(reviewDay) +
      '满一周再回看对照。';
  } else {
    text += '，一周后回看眼下' + now + '件，' +
      (diff < 0 ? '少了' + (-diff) + '件'
        : diff > 0 ? '多了' + diff + '件' : '件数没变') +
      '；催办只记这笔记录，办事快慢仍看部门自己的人手与安排。';
  }
  return {
    docNo: e.docNo, deptId: e.deptId, deptName: e.deptName, lead: e.lead,
    amountYuan: e.amountYuan, day: e.day, dateTxt: _org370Date(e.day),
    pendingBefore: e.pendingBefore, pendingNow: now, diff: diff,
    reviewDay: reviewDay, reviewTxt: _org370Date(reviewDay),
    reviewed: today >= reviewDay, text: text,
  };
}

/* ---------- 只读现状 ---------- */
function org370View() {
  var P = _org370Params;
  var today = _org370Day();
  var depts = _org370Depts();
  var pending = _org370Pending(today);
  var st = _org370Peek();
  var missing = [];
  if (!depts.length) missing.push('部门名单的账还没对上，各中心办事进度先看不了。');
  if (depts.length && !pending) {
    missing.push('待审批的账暂缺，每部门待办几件先看不了，不拿零冒充。');
  }
  if (pending && pending.noDate > 0) {
    missing.push('有' + pending.noDate +
      '件待办认不出提交日子，提交日子暂缺，排在有日子的后面，不编日子。');
  }
  var rows = depts.map(function (d) {
    var p = pending ? pending.byDeptName[String(d.name)] : null;
    var budgetWan = (typeof d.budget === 'number' && isFinite(d.budget) && d.budget >= 0)
      ? Math.round(_org370Num(d.budget, 0, 1000000, 0) * 10) / 10 : null;
    var usedPct = (typeof d.used === 'number' && isFinite(d.used))
      ? Math.round(_org370Num(d.used, 0, 999, 0)) : null;
    var rec = st && st.depts ? st.depts[String(d.id)] : null;
    var lastUrgeDay = rec ? rec.lastUrgeDay : 0;
    var nextUrgeDay = lastUrgeDay ? lastUrgeDay + P.urgeCoolDays : 0;
    var canUrge = !!(pending && p && p.count > 0 &&
      !(nextUrgeDay > today));
    return {
      id: String(d.id), name: String(d.name), lead: _org370Lead(d),
      hc: (typeof d.hc === 'number' && isFinite(d.hc) && d.hc >= 0)
        ? Math.floor(Math.min(d.hc, 100000)) : null,
      budgetWan: budgetWan, usedPct: usedPct,
      usedWan: (budgetWan == null || usedPct == null) ? null
        : Math.round(budgetWan * usedPct / 10) / 10,
      eff: _org370Eff(d),
      pending: pending ? (p ? p.count : 0) : null,
      oldestAgeDays: p ? p.oldestAge : null,
      oldestTitle: p ? p.oldestTitle : '',
      urgeCount: rec ? rec.urgeCount : 0,
      lastUrgeDay: lastUrgeDay,
      lastUrgeTxt: lastUrgeDay ? _org370Date(lastUrgeDay) : '',
      nextUrgeDay: nextUrgeDay,
      nextUrgeTxt: nextUrgeDay > today ? _org370Date(nextUrgeDay) : '',
      canUrge: canUrge,
      urgeWhy: !pending ? '待审批的账暂缺，先不催'
        : !(p && p.count > 0) ? '眼下没有待办，不用催'
        : nextUrgeDay > today
          ? '上回刚在' + _org370Date(lastUrgeDay) + '催过，' +
            _org370Date(nextUrgeDay) + '之后再催'
          : '现在就可以催',
    };
  });
  /* 卡得最久的部门排前：最久待办日子长在前，件数多在
   * 前，效率低在前；没待办的排后面。 */
  rows.sort(function (a, b) {
    var aa = a.oldestAgeDays == null ? -1 : a.oldestAgeDays;
    var ab = b.oldestAgeDays == null ? -1 : b.oldestAgeDays;
    if (ab !== aa) return ab - aa;
    var pa = a.pending || 0, pb = b.pending || 0;
    if (pb !== pa) return pb - pa;
    return (a.eff == null ? 999 : a.eff) - (b.eff == null ? 999 : b.eff);
  });
  var stuck = pending ? pending.stuck.slice(0, P.stuckCap) : [];
  var entries = st ? st.entries.map(function (e) {
    return _org370EntryView(e, today, pending);
  }) : [];
  var recent = entries.filter(function (e) {
    return e.day > today - P.windowDays && e.day <= today;
  });
  var recentCost = recent.reduce(function (n, e) { return n + e.amountYuan; }, 0);
  var reviewText = recent.length
    ? '近一个月催过' + recent.length + '回，一共花了' +
      _org370Money(recentCost) + '；每回催时待办几件、眼下几件都在下面对照。'
    : '近一个月还没催过哪个部门；哪件待办卡得久，就催它所在的部门。';
  var text = !depts.length
    ? '部门名单的账还没对上，这里先看不了；账对上了，各中心待办、预算、效率与负责人会一屏摆出来。'
    : depts.length + '个中心眼下待审批共' +
      (pending ? pending.total + '件' : '暂缺') +
      '，卡得最久的排在前面；催办一回花' + _org370Money(P.urgeCostYuan) +
      '，同部门隔七天再催，催后一周回看待办少了没有。';
  return {
    known: depts.length > 0, day: today, dateTxt: _org370Date(today),
    cashYuan: _org370Cash(), urgeCostYuan: P.urgeCostYuan,
    pendingTotal: pending ? pending.total : null,
    pendingNoDate: pending ? pending.noDate : null,
    depts: rows, stuck: stuck,
    review: { recent: recent, recentCount: recent.length,
      recentCostYuan: recentCost, text: reviewText },
    history: entries,
    missing: missing, text: text,
  };
}

/* ---------- 亲手动作：催办一个部门 ---------- */
function _org370Spend(dept, amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'dept', id: dept.id }, memo: why }));
  } catch (e) { return false; }
}
function org370Urge(deptId) {
  var P = _org370Params;
  var today = _org370Day();
  var dept = _org370DeptOf(deptId);
  if (!dept) {
    return _org370Reject('dept',
      '没认出这是哪个部门，先选一个中心再催，钱一分没动。');
  }
  var pending = _org370Pending(today);
  if (!pending) {
    return _org370Reject('missing',
      '待审批的账暂缺，这个部门待办几件还看不清，先不催，钱一分没动。');
  }
  var row = pending.byDeptName[String(dept.name)];
  var count = row ? row.count : 0;
  if (!(count > 0)) {
    return _org370Reject('noPending',
      dept.name + '眼下没有待审批的件，不用催，钱一分没动。',
      { deptId: String(dept.id), pending: 0 });
  }
  var st0 = _org370Peek();
  var rec0 = st0 && st0.depts ? st0.depts[String(dept.id)] : null;
  if (rec0 && rec0.lastUrgeDay &&
      rec0.lastUrgeDay + P.urgeCoolDays > today) {
    return _org370Reject('urgeCooldown',
      dept.name + '上回刚在' + _org370Date(rec0.lastUrgeDay) + '催过，' +
        _org370Date(rec0.lastUrgeDay + P.urgeCoolDays) +
        '之后再催，催得太勤人家也忙不过来，钱一分没动。',
      { deptId: String(dept.id), pending: count });
  }
  var cash = _org370Cash();
  if (cash == null || cash < P.urgeCostYuan) {
    return _org370Reject('cash',
      '催办' + dept.name + '要花' + _org370Money(P.urgeCostYuan) +
        '，公司现金眼下' +
        (cash == null ? '对不上' : '只有' + _org370Money(cash)) +
        '，不够付，先缓一缓，钱一分没动。',
      { deptId: String(dept.id), pending: count, cost: P.urgeCostYuan });
  }
  var seq = _org370NextSeq(st0);
  var docNo = 'CB-' + _org370Ymd(today) + '-' + String(seq).padStart(3, '0');
  var why = '催办单 ' + docNo + '：' + dept.name + '催办待审批事项';
  if (!_org370Spend(dept, P.urgeCostYuan, why)) {
    return _org370Reject('settle',
      '催办的钱没能付出去，这回没催成，钱一分没动，稍后再试。');
  }
  var st = _org370Ensure();
  if (!st) {
    return _org370Reject('state',
      '催办的钱已经付出去，记录却没记下，过会儿再来看。',
      { docNo: docNo });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'org370-' + seq, docNo: docNo, kind: 'urge',
    deptId: String(dept.id), deptName: String(dept.name),
    lead: _org370Lead(dept), amountYuan: P.urgeCostYuan, day: today,
    pendingBefore: count, seqNo: seq, verified: true,
  });
  _org370Peek();
  var lead = _org370Lead(dept);
  var reviewDay = today + P.reviewDays;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd(dept.name, lead || '部门负责人',
        '老板催办了' + dept.name + '：待审批' + count + '件请抓紧办，花了' +
          _org370Money(P.urgeCostYuan) + '（单号 ' + docNo + '），' +
          _org370Date(reviewDay) + '回看待办少了没有。', '组织');
    }
  } catch (e) {}
  _org370Msg = '✓ 已催办' + dept.name + (lead ? '（' + lead + '）' : '') +
    '：花了' + _org370Money(P.urgeCostYuan) + '（单号 ' + docNo +
    '），催时待办' + count + '件，' + _org370Date(reviewDay) +
    '满一周回看对照。催办只记这笔记录，不另给办事效率添好处。';
  return {
    ok: true, docNo: docNo, deptId: String(dept.id),
    deptName: String(dept.name), lead: lead, cost: P.urgeCostYuan,
    pendingBefore: count, reviewDay: reviewDay,
    reviewTxt: _org370Date(reviewDay), msg: _org370Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function org370Act(act, arg) {
  if (act === 'urge') return org370Urge(arg);
  return { ok: false, reason: 'act', msg: '这件事先不做，办事进度慢慢看。' };
}

/* ---------- 卡片：部门办事进度（只看不落键） ---------- */
function _org370BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
    'color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _org370HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E';
}
function _org370SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC';
}
function org370CardHTML() {
  var view = org370View();
  var html = '<div class="org370-card" style="' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _org370SubStyle() + '">' +
    '各中心办事快慢摆在桌上：待办几件、预算花到哪儿、效率多少、谁负责，都在下面。' +
    '哪件卡得久就催它所在的部门，催一回花' +
    _org370Money(view.urgeCostYuan) + '，一周后回看待办少了没有。' +
    '</div>';
  if (_org370Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _org370Esc(_org370Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _org370Esc(view.text) +
    (view.cashYuan == null ? ''
      : '公司现金眼下' + _org370Money(view.cashYuan) + '。') + '</div>';
  view.missing.forEach(function (m) {
    html += '<div style="' + _org370SubStyle() + ';padding:2px 0">' +
      _org370Esc(m) + '</div>';
  });
  if (!view.known) {
    html += '</div>';
    return html;
  }
  /* 卡得最久的待办排前 */
  html += '<div style="' + _org370HeadStyle() + '">⏳ 卡得最久的待办</div>';
  if (!view.stuck.length) {
    html += '<div style="margin:4px 0">' +
      (view.pendingTotal == null
        ? '待审批的账暂缺，哪件卡得久先看不了。'
        : '● 眼下没有待审批的件，各中心手头都清了。') + '</div>';
  }
  view.stuck.forEach(function (s, i) {
    html += '<div style="padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
      '<b>' + (i + 1) + '. ' + _org370Esc(s.title) + '</b>' +
      ' <span style="' + _org370SubStyle() + '">' +
      _org370Esc(s.deptName) +
      (s.applicant ? ' · ' + _org370Esc(s.applicant) + '提的' : '') +
      (s.amountYuan > 0 ? ' · ' + _org370Money(s.amountYuan) : '') +
      (s.ageDays == null
        ? ' · 提交日子暂缺'
        : ' · ' + _org370Esc(s.submittedTxt) + '交的，卡了' + s.ageDays + '天') +
      (s.waitingWho ? ' · 等' + _org370Esc(s.waitingWho) + '点头' : '') +
      '</span></div>';
  });
  /* 每部门一屏：待办、预算消耗、效率、负责人 */
  html += '<div style="' + _org370HeadStyle() + '">◆ 各中心办事进度</div>';
  view.depts.forEach(function (d) {
    var mark = d.pending == null ? '?'
      : d.pending === 0 ? '●'
      : (d.oldestAgeDays != null && d.oldestAgeDays >= 7) ? '✕' : '▲';
    html += '<div style="padding:5px 0;border-top:1px solid rgba(216,178,106,.28)">' +
      '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      '<span>' + mark + ' <b>' + _org370Esc(d.name) + '</b>' +
      ' <span style="' + _org370SubStyle() + '">负责人' +
      _org370Esc(d.lead || '暂缺') +
      (d.hc == null ? '' : ' · 编制' + d.hc + '人') + '</span></span>' +
      '<span style="font-weight:700;color:#E8C87E;white-space:nowrap">' +
      (d.pending == null ? '待办暂缺' : '待办' + d.pending + '件') +
      (d.oldestAgeDays != null && d.pending > 0
        ? ' · 最久卡了' + d.oldestAgeDays + '天' : '') +
      '</span></div>' +
      '<div style="' + _org370SubStyle() + ';padding:2px 0">' +
      '月预算' + (d.budgetWan == null ? '暂缺' : '¥' + d.budgetWan + '万') +
      '，已消耗' + (d.usedPct == null ? '暂缺'
        : d.usedPct + '%' + (d.usedWan == null ? '' : '（约¥' + d.usedWan + '万）')) +
      ' · 办事效率' + (d.eff == null ? '暂缺' : d.eff) +
      (d.lastUrgeTxt ? ' · 上回' + _org370Esc(d.lastUrgeTxt) + '催过' : '') +
      ' · ' + _org370Esc(d.urgeWhy) + '。</div>' +
      '<button type="button" data-org370-urge="' + _org370Esc(d.id) + '"' +
      (d.canUrge ? '' : ' disabled') + ' style="' +
      _org370BtnStyle(!d.canUrge) + '">⏰ 催办' + _org370Esc(d.name) +
      ' · ' + _org370Money(view.urgeCostYuan) + '</button></div>';
  });
  /* 回看近一个月催办记录 */
  html += '<div style="' + _org370HeadStyle() + '">☰ 回看近一个月催办</div>';
  html += '<div style="margin:4px 0">' +
    _org370Esc(view.review.text) + '</div>';
  view.review.recent.forEach(function (e) {
    html += '<div style="' + _org370SubStyle() + ';padding:2px 0">' +
      _org370Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function org370Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _org370Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = org370CardHTML(); org370Bind(root); }
  };
  root.querySelectorAll('[data-org370-urge]').forEach(function (b) {
    if (b._org370Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._org370Bound = true;
    b.addEventListener('click', function () {
      var r = org370Urge(b.getAttribute('data-org370-urge'));
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，催完重画。 */
function org370Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>部门办事进度</h4><div id="org370Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#org370Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = org370CardHTML();
    org370Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 部门办事进度结束 v3.70 ================= */
