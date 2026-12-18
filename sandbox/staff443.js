/* ================= 员工状态（sandbox/staff443.js）v4.43 =================
 * 阶段二门店运营·员工独立状态一步（照 design-history/
 * STORE-OPERATIONS.md 员工独立状态）：每家店在岗的每
 * 个人摆在一张卡上——什么岗位、手艺练到哪一步、早班
 * 晚班、累成什么样、心气低到会不会走人；总部名册、
 * 本月工资流水、近七天离职记数一并对照。人手状态一
 * 路怎么连到出餐与营收只摆现账对照；老板亲手选一件
 * 办——安排轮休或组织培训，钱真从公司现金出、留单
 * 号凭证；一个月后回看当时与眼下对照。开局零变化：
 * 只看不落键、不改既有数值口径。
 *   ① 只读现账，暂缺明说：逐人认各店在岗名单上记的
 *      岗位/手艺/疲劳/班次/满意度/眼下在干什么，名
 *      单没记到的店明说暂缺，逐人没记的那几项也明
 *      说暂缺，不编分数。每人上了几小时、请假几天
 *      现账没单列，明说暂缺，只摆早班晚班；逐人月
 *      薪只有新录用的人记了，记了几人摆几人。疲劳
 *      到七十算累到要轮休、到八十五算累透了，满意
 *      度跌到三十五贴着走人线（店长不走这条路），
 *      都照店里现行的规矩摆，不另编离职概率。工资
 *      流水认本月人工科目里写发薪/工资/薪酬/加班费
 *      的，堂食营收认门店营收科目，两头都有才摆占
 *      比。出餐认近七天各店等出餐记账（最近有记的
 *      一天），没记明说暂缺。传导只摆对照：累的人
 *      几位、等出餐多久、工资占营收几成，不编因果
 *      数、不把营收变化都算到人手头上。
 *   ② 亲手干预两件选一件：安排轮休或组织培训，先
 *      问一句确认了才真办，钱只从公司现金一处出
 *      （misc 科目、挂本卡编号）留单号，只记干预与
 *      办时人手的样子，不改在岗名单、不替店长排班、
 *      不改手艺疲劳；真轮休真培训仍走门店那条路，
 *      同一笔钱不算两遍。干预可办只认真实账：真有
 *      人累到要轮休才安排轮休，真有人手艺还没练熟
 *      才组织培训，人没事或名单暂缺就不花这笔钱。
 *      单号前缀 LO/PE（2026-12-19 grep 核过 sandbox
 *      内无占用；LX 已有主、PX 已有主，故不用）。
 *   ③ 两件合算隔三十天再办下一回；账暂缺、现金不
 *      够整笔不动明说为什么；大额另过既有重大事项
 *      核对，没确认一分不动。两步确认记金额、日子
 *      与当时人手的样子，变价、隔日或样子变了拒绝
 *      重确认不扣款；重复点击被冷却挡下，不双扣。
 *   ④ 一个月回看只读现账对照，只看变化不归因。
 * 状态挂 GAME.state.cross.staff443（格式仍为 1），懒
 * 建只看不落键，旧档照常打开。读档清洗白名单验真：
 * 记录须与公司流水凭证对得上才留（流水已滚动淘汰的
 * 除外），假记录抢不走凭证；entries 丢失但凭证还在
 * 时照凭证重建，冷却与单号不失效重扣；已退回的不复
 * 活。
 * 文案只写游戏世界里的事，日期年月日，按钮不小于
 * 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 stress442.js 之后（无硬依赖，
 *     守卫 typeof）；加块同步改前一区块 end，并同
 *     步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 staff443Box 容器调
 *     staff443Mount(容器)，卡上按钮由本文件自己绑
 *     定处理；
 *   - save.js 登记豁免一行（豁免表加 staff443: 1）与
 *     恢复一行（staff443Restore(_saveClone(
 *     g.cross.staff443))，旧档传 undefined 清残留）；
 *   - 旧 chain 文件排除表回补新词「安排轮休|组织培
 *     训」，本卡干预流水不进旧链花费重复算（防双
 *     计词表）。
 * 函数名查重：staff443 / _e443 前缀在 sandbox 内无
 * 重名（2026-12-19 grep 核过）。 */
var _e443Params = {
  coolDays: 30,           /* 两件合算隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  topRows: 8,             /* 卡上先摆最要紧的这么多家店 */
  topPeople: 20,          /* 选中店先摆这么多人 */
  tiredAt: 70,            /* 疲劳到此算累到要轮休（店里现行规矩） */
  wornAt: 85,             /* 疲劳到此算累透了 */
  quitAt: 35,             /* 满意度跌到此贴着走人线（店长除外） */
  lowSkillAt: 60,         /* 手艺没到此算还没练熟 */
  rest: { baseYuan: 900, perYuan: 120, capYuan: 3000 },
  train: { baseYuan: 1200, perYuan: 180, capYuan: 3600 },
};
var _e443Kinds = ['rest', 'train'];
var _e443KindNames = { rest: '安排轮休', train: '组织培训' };
var _e443DocPrefix = { rest: 'LO', train: 'PE' };
var _e443RoleNames = { manager: '店长', chef: '厨师',
  cashier: '收银员', server: '服务员' };
var _e443StateNames = { idle: '在店里待命', cooking: '在后厨做菜',
  resting: '在休息', serving: '在前厅上菜' };
var _e443SelId = '';     /* 卡上点选的店，只存页面变量 */
var _e443Msg = '';
var _e443Confirm = '';   /* 先问一句时记下种类、金额、日子与当时样子，只记在眼前 */
var _e443ShowAll = false; /* 展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _e443Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _e443Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _e443Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _e443Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _e443Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _e443Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _e443Ym(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _e443Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _e443State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _e443IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _e443ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _e443Cash() {
  var st = _e443State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _e443Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _e443Msg = msg;
  return r;
}
function _e443KindId(v) {
  if (_e443Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _e443Kinds.forEach(function (k) {
    if (_e443KindNames[k] === v) hit = k;
  });
  return hit;
}
/* 办事花费：安排轮休照累到要轮休的人数算、组织培训
 * 照手艺还没练熟的人数算，都有封顶；清洗时照同一规
 * 矩重算对平。 */
function _e443Cost(kind, snap) {
  var kp = _e443Params[kind];
  var n = kind === 'rest' ? snap.tired : snap.lowSkill;
  var sub = kp.perYuan * Math.min(40, Math.max(0, Math.round(+n || 0)));
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _e443HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.staff443 &&
      typeof GAME.state.cross.staff443 === 'object' &&
      !Array.isArray(GAME.state.cross.staff443));
  } catch (e) { return false; }
}
function _e443Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
function _e443NextSeq(st0) {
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
/* 公司流水里对得上凭证的干预：单号、日子、金额都对得
 * 上，摘要是干预那一处写下的那句，还认得出当时几人
 * 累到要轮休、几人手艺还没练熟、在岗一共几人；清洗
 * 留记录时这类先留。已退回的同单号抵消，不复活。 */
function _e443JournalVerified() {
  var hits = [];
  var st = _e443State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_e443IsObj(e)) return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('安排轮休 ') === 0 ? 'rest'
      : memo.indexOf('组织培训 ') === 0 ? 'train' : '';
    if (!kind) return;
    var m = /(?:LO|PE)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _e443KindNames[kind] +
      ' 累人(\\d+)人 手生(\\d+)人 在岗(\\d+)人（单号 ' +
      m[0] + '）$').exec(memo);
    if (!hM) return;
    var biz = _e443IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'staff443' || String(biz.id) !== 'hq') return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_e443Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_e443Num(e.amountC, -10000000000000, 0, 0) / 100),
      tired: +hM[1], lowSkill: +hM[2], people: +hM[3],
    });
  });
  journal.forEach(function (e) {
    if (!_e443IsObj(e)) return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = _e443IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'staff443' || String(biz.id) !== 'hq') return;
    var amt = _e443Num(e.amountC, 0, 10000000000000, 0);
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === rm[1] &&
          Math.round(amt / 100) === hits[i].amountYuan) {
        hits[i].refunded = true;
        break;
      }
    }
  });
  return hits;
}
/* 坏档清洗：只认白名单格子。记录须种类对、办事花费照
 * 当时人数重算对平、单号样子对且单号里的日子与记录
 * 日子对得上、日子不在往后。合格记录先全筛出来再排
 * 新旧截断，垃圾挤不掉真记录；重复单号优先留流水对
 * 得上的那笔。挨得比三十天还近的后到记录不留；单独
 * 塞的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _e443Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _e443Day();
  var P = _e443Params;
  var hits = _e443JournalVerified();
  var entries = [];
  var intOf = function (v, hi) {
    var n = _e443ReadNum(v, 0, hi);
    return n == null ? null : Math.round(n);
  };
  var snapOk = function (kind, tired, lowSkill, people) {
    if (tired == null || lowSkill == null || people == null) return false;
    if (people < 1 || tired > people || lowSkill > people) return false;
    return kind === 'rest' ? tired >= 1 : lowSkill >= 1;
  };
  var pushEntry = function (o) {
    var cost = _e443Cost(o.kind, o);
    entries.push({
      id: 'staff443-' + o.seqNo, docNo: o.docNo, kind: o.kind,
      kindName: _e443KindNames[o.kind],
      tiredBefore: o.tired, lowSkillBefore: o.lowSkill,
      peopleBefore: o.people,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan,
      day: o.day, basis: String(o.basis || '').slice(0, 240),
      seqNo: o.seqNo, verified: false,
    });
  };
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!_e443IsObj(o)) return;
    var kind = _e443KindId(o.kind);
    if (!kind) return;
    var tired = intOf(o.tiredBefore, 100000);
    var lowSkill = intOf(o.lowSkillBefore, 100000);
    var people = intOf(o.peopleBefore, 100000);
    if (!snapOk(kind, tired, lowSkill, people)) return;
    var day = Math.round(_e443Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var cost = _e443Cost(kind, { tired: tired, lowSkill: lowSkill });
    if (Math.round(_e443Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
        Math.round(_e443Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
        Math.round(_e443Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
    var docNo = String(o.docNo || '');
    var m = new RegExp('^' + _e443DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
      .exec(docNo);
    if (!m || m[1] !== _e443Ymd(day) || !(+m[2] >= 1)) return;
    pushEntry({ kind: kind, docNo: docNo, day: day, seqNo: +m[2],
      tired: tired, lowSkill: lowSkill, people: people, basis: o.basis });
  });
  /* entries 丢失但流水凭证还在时，照凭证重建记录，冷
   * 却与单号不因存档丢格失效重扣。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    if (!snapOk(h.kind, h.tired, h.lowSkill, h.people)) return;
    if (!(h.day >= 1) || h.day > today) return;
    var docM = new RegExp('^' + _e443DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _e443Ymd(h.day) || !(+docM[2] >= 1)) return;
    if (_e443Cost(h.kind, h).totalYuan !== h.amountYuan) return;
    pushEntry({ kind: h.kind, docNo: h.docNo, day: h.day, seqNo: +docM[2],
      tired: h.tired, lowSkill: h.lowSkill, people: h.people, basis: '' });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.kind === e.kind &&
      h.tired === e.tiredBefore && h.lowSkill === e.lowSkillBefore &&
      h.people === e.peopleBefore;
  };
  entries.forEach(function (e) {
    e._sortKey = JSON.stringify(e);
    e._full = (hitsByDoc[e.docNo] || []).some(function (h) {
      return claimOk(h, e);
    });
  });
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    if (a._full !== b._full) return a._full ? -1 : 1;
    return a._sortKey < b._sortKey ? -1 : a._sortKey > b._sortKey ? 1 : 0;
  }).forEach(function (e) {
    var bucket = hitsByDoc[e.docNo] || [];
    for (var i = 0; i < bucket.length; i++) {
      if (claimOk(bucket[i], e)) {
        bucket.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries.forEach(function (e) { delete e._sortKey; delete e._full; });
  entries = entries.filter(function (e) {
    if (e.verified) return true;
    var st0 = _e443State();
    var mo = st0 && _e443IsObj(st0.money) ? st0.money : null;
    if (!mo || !Array.isArray(mo.journal)) return false;
    var dropped = +mo.journalDroppedDay;
    return isFinite(dropped) && dropped >= e.day;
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
      return Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seq = Math.round(_e443Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  entries.forEach(function (e) { seq = Math.max(seq, e.seqNo); });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_e443Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _e443Peek() {
  if (!_e443HasState()) return null;
  try { return _e443Clean(GAME.state.cross.staff443); }
  catch (e) { return null; }
}
function _e443Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_e443HasState()) GAME.state.cross.staff443 = _e443Blank(_e443Day());
  var clean = _e443Peek();
  if (clean) GAME.state.cross.staff443 = clean;
  return clean;
}
function staff443Restore(saved) {
  if (arguments.length === 0) return _e443Peek();
  _e443Msg = ''; _e443Confirm = ''; _e443SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.staff443 =
      _e443Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.staff443;
  }
  return _e443Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
function _e443Emp3() {
  var st = _e443State();
  var e3 = st && _e443IsObj(st.sim2) ? st.sim2.emp3 : null;
  return _e443IsObj(e3) ? e3 : null;
}
/* 本月工资与堂食营收流水：工资认人工科目里写发薪/工
 * 资/薪酬/加班费的（本卡干预词不算工资），营收认门店
 * 营收科目；退款冲减照净额。流水不在场返回 null。 */
function _e443JournalBook(today) {
  var st = _e443State();
  var journal = st && _e443IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _e443Ym(today);
  var book = { wageYuan: 0, wageCount: 0, revYuan: 0, revCount: 0,
    incomplete: false };
  var truncated = journal.length > 20000;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_e443IsObj(e)) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) || e.day < 1 ||
        e.day > today || _e443Ym(Math.floor(e.day)) !== ym) return;
    var amtC = _e443ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null || amtC === 0) return;
    var memo = String(e.memo || '');
    var refundWord = /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/
      .test(memo);
    var amt = Math.max(1, Math.round(Math.abs(amtC) / 100));
    var isWage = e.acct === 'labor' &&
      /(发薪|工资|薪酬|加班费)/.test(memo) &&
      memo.indexOf('安排轮休') < 0 &&
      memo.indexOf('组织培训') < 0;
    if (isWage) {
      if (amtC < 0 && !refundWord) { book.wageYuan += amt; book.wageCount++; }
      else if (amtC > 0 && refundWord) book.wageYuan -= amt;
      return;
    }
    if (e.acct === 'rev_store') {
      if (amtC > 0 && !refundWord) { book.revYuan += amt; book.revCount++; }
      else if (amtC < 0 && refundWord) book.revYuan -= amt;
    }
  });
  var droppedDay = st && _e443IsObj(st.money)
    ? +st.money.journalDroppedDay : NaN;
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  book.incomplete = truncated ||
    (isFinite(droppedDay) && droppedDay >= monthStartDay);
  return book;
}
function _e443SkillWord(skill) {
  if (skill == null) return '手艺暂缺';
  if (skill >= 80) return '手艺扎实';
  if (skill >= _e443Params.lowSkillAt) return '手艺熟练';
  return '手艺还在练';
}
function _e443FatigueWord(fatigue) {
  if (fatigue == null) return '累不累暂缺';
  if (fatigue >= _e443Params.wornAt) return '累透了';
  if (fatigue >= _e443Params.tiredAt) return '累到要轮休';
  if (fatigue >= 50) return '有点累';
  return '还撑得住';
}
function _e443Person(p, today) {
  var P = _e443Params;
  var role = _e443RoleNames[p.role] ? p.role : '';
  var roleName = role ? _e443RoleNames[role] : '岗位暂缺';
  var name = String(p.name || '').trim().slice(0, 24) || roleName;
  var skillRaw = _e443ReadNum(p.skill, 0, 100);
  var skill = skillRaw == null ? null : Math.round(skillRaw);
  var fatigueRaw = _e443ReadNum(p.fatigue, 0, 100);
  var fatigue = fatigueRaw == null ? null : Math.round(fatigueRaw);
  var satRaw = _e443ReadNum(p.satisfaction, 0, 100);
  var satisfaction = satRaw == null ? null : Math.round(satRaw);
  var shift = p.shift === 'early' || p.shift === 'late' ? p.shift : null;
  var shiftName = shift === 'early' ? '早班'
    : shift === 'late' ? '晚班' : '班次暂缺';
  var stateName = _e443StateNames[p.state] || '眼下在干什么暂缺';
  var hireDay = _e443ReadNum(p.hireDay, 1, 100000);
  var salaryRaw = _e443ReadNum(p.salaryYuan, 0, 1000000);
  var salaryYuan = salaryRaw > 0 ? Math.round(salaryRaw) : null;
  var dishesRaw = _e443ReadNum(p.dishesDone, 0, 1000000);
  var tired = fatigue != null && fatigue >= P.tiredAt;
  var lowSkill = skill != null && skill < P.lowSkillAt;
  var quitRisk = role !== 'manager' && satisfaction != null &&
    satisfaction <= P.quitAt;
  var missing = [];
  if (!role) missing.push('岗位');
  if (skill == null) missing.push('手艺');
  if (fatigue == null) missing.push('疲劳');
  if (!shift) missing.push('班次');
  if (satisfaction == null) missing.push('满意度');
  var line = name + ' · ' + roleName + ' · ' + shiftName + ' · ' +
    _e443SkillWord(skill) +
    (skill == null ? '' : '（' + skill + ' 分）') + ' · ' +
    _e443FatigueWord(fatigue) +
    (fatigue == null ? '' : '（疲劳 ' + fatigue + '）') + ' · ' +
    (satisfaction == null ? '满意度暂缺'
      : '满意度 ' + satisfaction + ' 分' +
        (quitRisk ? '，贴着走人线' : '')) +
    ' · ' + stateName +
    (dishesRaw > 0 ? '，今天做了 ' + Math.round(dishesRaw) + ' 单' : '') +
    (hireDay != null && today - hireDay >= 0 && today - hireDay < 7
      ? '，刚到岗第 ' + (today - Math.floor(hireDay) + 1) + ' 天，还在上手'
      : '') +
    (salaryYuan != null ? '，月薪 ' + _e443Money(salaryYuan) : '') +
    (missing.length ? '（' + missing.join('、') + '暂缺）' : '');
  return {
    id: p.id == null ? '' : String(p.id), name: name,
    role: role, roleName: roleName,
    skill: skill, skillWord: _e443SkillWord(skill),
    fatigue: fatigue, fatigueWord: _e443FatigueWord(fatigue),
    satisfaction: satisfaction, shift: shift, shiftName: shiftName,
    stateName: stateName, tired: tired, lowSkill: lowSkill,
    quitRisk: quitRisk, resting: p.state === 'resting',
    salaryYuan: salaryYuan, missing: missing, line: line,
  };
}
function _e443Row(s, today, e3) {
  var open = !s.status || s.status === '营业中';
  var quotaRaw = _e443ReadNum(s.staff, 0, 100000);
  var quota = quotaRaw > 0 ? Math.round(quotaRaw) : null;
  var staffMap = e3 && _e443IsObj(e3.staff) ? e3.staff : null;
  var list = staffMap && Array.isArray(staffMap[String(s.id)])
    ? staffMap[String(s.id)].filter(_e443IsObj) : null;
  var peopleList = list ? list.slice(0, 200).map(function (p) {
    return _e443Person(p, today);
  }) : null;
  var avg = function (key) {
    var vals = (peopleList || []).filter(function (p) {
      return p[key] != null;
    });
    return vals.length ? _e443Round1(vals.reduce(function (n, p) {
      return n + p[key];
    }, 0) / vals.length) : null;
  };
  var count = function (fn) {
    return (peopleList || []).filter(fn).length;
  };
  /* 出餐记账：近七天里最近有记的一天，等出餐平均与慢
   * 单照那天摆；离职记数照近七天合计，没记明说暂缺。 */
  var dayStats = e3 && _e443IsObj(e3.dayStats) ? e3.dayStats : null;
  var fulfilAvgMin = null, fulfilSumMin = null, fulfilN = null;
  var slowOrders = null, statDay = null;
  var quits = null;
  if (dayStats) {
    for (var d = today; d >= today - 6 && d >= 1; d--) {
      var byDay = _e443IsObj(dayStats[String(d)]) ? dayStats[String(d)] : null;
      var ds = byDay && _e443IsObj(byDay[String(s.id)])
        ? byDay[String(s.id)] : null;
      if (!ds) continue;
      var q = _e443ReadNum(ds.quits, 0, 100000);
      if (q != null) quits = (quits || 0) + Math.round(q);
      if (statDay == null) {
        var sum = _e443ReadNum(ds.fulfilSumMin, 0, 100000000);
        var n = _e443ReadNum(ds.fulfilN, 0, 1000000);
        if (sum != null && n > 0) {
          statDay = d;
          fulfilSumMin = sum; fulfilN = Math.round(n);
          fulfilAvgMin = _e443Round1(sum / n);
          var slow = _e443ReadNum(ds.slowOrders, 0, 1000000);
          slowOrders = slow == null ? null : Math.round(slow);
        }
      }
    }
  }
  var ld = _e443IsObj(s.lastDay) ? s.lastDay : {};
  var ordersRaw = _e443ReadNum(ld.orders, 0, 1000000);
  var dailyRevRaw = _e443ReadNum(ld.revenue, 0, 100000000);
  var missing = [];
  if (open && !peopleList) {
    missing.push(String(s.name || '这家店') +
      '在岗名单暂缺，逐人状态先看不了，不编人数。');
  }
  if (open && peopleList && !peopleList.length) {
    missing.push(String(s.name || '这家店') +
      '在岗名单是空的，逐人状态先看不了。');
  }
  if (open && fulfilAvgMin == null) {
    missing.push(String(s.name || '这家店') +
      '近七天等出餐记账暂缺，出餐快慢先看不了。');
  }
  return {
    id: String(s.id), rawId: s.id,
    name: String(s.name || '').trim().slice(0, 60) || '没名字的店',
    city: String(s.city || '').trim().slice(0, 20),
    zone: String(s.zone || '').trim().slice(0, 30),
    status: String(s.status || '营业中').slice(0, 20),
    open: open, quota: quota,
    people: peopleList ? peopleList.length : null,
    peopleList: peopleList,
    gap: quota != null && peopleList
      ? Math.max(0, quota - peopleList.length) : null,
    tired: count(function (p) { return p.tired; }),
    lowSkill: count(function (p) { return p.lowSkill; }),
    quitRisk: count(function (p) { return p.quitRisk; }),
    resting: count(function (p) { return p.resting; }),
    early: count(function (p) { return p.shift === 'early'; }),
    late: count(function (p) { return p.shift === 'late'; }),
    shiftUnknown: count(function (p) { return !p.shift; }),
    salaryKnown: count(function (p) { return p.salaryYuan != null; }),
    avgSkill: avg('skill'), avgFatigue: avg('fatigue'),
    avgSatisfaction: avg('satisfaction'),
    fulfilAvgMin: fulfilAvgMin, fulfilSumMin: fulfilSumMin,
    fulfilN: fulfilN, slowOrders: slowOrders,
    statDay: statDay,
    statDateTxt: statDay == null ? '' : _e443Date(statDay),
    quits: quits,
    orders: ordersRaw > 0 ? Math.round(ordersRaw) : null,
    dailyRevYuan: dailyRevRaw > 0 ? Math.round(dailyRevRaw) : null,
    missing: missing,
  };
}
function _e443Book(today) {
  var st = _e443State();
  var list = st && _e443IsObj(st.stores) &&
    Array.isArray(st.stores.list) ? st.stores.list : null;
  var book = { known: !!list, rows: [], group: null };
  if (!list) return book;
  var jb = _e443JournalBook(today);
  var e3 = _e443Emp3();
  var seen = Object.create(null);
  book.rows = list.slice(0, 2000).filter(function (s) {
    if (!_e443IsObj(s) || s.id == null || seen[String(s.id)]) return false;
    seen[String(s.id)] = true;
    return true;
  }).map(function (s) { return _e443Row(s, today, e3); });
  book.rows.sort(function (a, b) {
    if (a.open !== b.open) return a.open ? -1 : 1;
    if (b.tired !== a.tired) return b.tired - a.tired;
    if (b.quitRisk !== a.quitRisk) return b.quitRisk - a.quitRisk;
    return (b.people || 0) - (a.people || 0);
  });
  var openRows = book.rows.filter(function (r) { return r.open; });
  var sum = function (key) {
    return openRows.reduce(function (n, r) { return n + (r[key] || 0); }, 0);
  };
  var wageYuan = jb && jb.wageCount > 0 && jb.wageYuan > 0
    ? jb.wageYuan : null;
  var revYuan = jb && jb.revCount > 0 && jb.revYuan > 0
    ? jb.revYuan : null;
  var fulfilSum = 0, fulfilN = 0, slowTotal = null, quitsTotal = null;
  openRows.forEach(function (r) {
    if (r.fulfilSumMin != null && r.fulfilN > 0) {
      fulfilSum += r.fulfilSumMin; fulfilN += r.fulfilN;
    }
    if (r.slowOrders != null) slowTotal = (slowTotal || 0) + r.slowOrders;
    if (r.quits != null) quitsTotal = (quitsTotal || 0) + r.quits;
  });
  var roster = st && _e443IsObj(st.employees) &&
    Array.isArray(st.employees.list) ? st.employees.list : null;
  var rosterActive = null, rosterLeft = null, rosterHighRisk = null;
  if (roster && roster.length) {
    var people = roster.filter(_e443IsObj);
    rosterLeft = people.filter(function (p) {
      return p.status === '离职' || p.status === '已离职';
    }).length;
    var active = people.filter(function (p) {
      return p.status !== '离职' && p.status !== '已离职';
    });
    rosterActive = active.length;
    rosterHighRisk = active.filter(function (p) {
      return p.risk === '高';
    }).length;
    if (!rosterActive && !rosterLeft) {
      rosterActive = null; rosterLeft = null; rosterHighRisk = null;
    }
  }
  book.group = {
    storeCount: book.rows.length,
    openCount: openRows.length,
    peopleStores: openRows.filter(function (r) {
      return r.people > 0;
    }).length,
    unknownPeopleStores: openRows.filter(function (r) {
      return !r.people;
    }).length,
    peopleTotal: sum('people'),
    tiredTotal: sum('tired'), lowSkillTotal: sum('lowSkill'),
    quitRiskTotal: sum('quitRisk'), restingTotal: sum('resting'),
    earlyTotal: sum('early'), lateTotal: sum('late'),
    salaryKnownTotal: sum('salaryKnown'),
    fulfilAvgMin: fulfilN > 0 ? _e443Round1(fulfilSum / fulfilN) : null,
    slowOrders: slowTotal, recentQuits: quitsTotal,
    wageYuan: wageYuan, revYuan: revYuan,
    wageRatePct: wageYuan != null && revYuan > 0
      ? _e443Round1(wageYuan / revYuan * 100) : null,
    rosterActive: rosterActive, rosterLeft: rosterLeft,
    rosterHighRisk: rosterHighRisk,
    journalKnown: !!jb,
    journalIncomplete: !!(jb && jb.incomplete),
  };
  return book;
}
function _e443Chain(book) {
  var g = book.group;
  var steps = [];
  if (!g) return steps;
  var tiredRows = book.rows.filter(function (r) {
    return r.open && r.tired > 0;
  });
  steps.push({ key: 'people', label: '一、人手状态',
    known: g.peopleTotal > 0,
    value: g.peopleTotal > 0
      ? '累到要轮休 ' + g.tiredTotal + ' 人' : '暂缺',
    text: g.peopleTotal > 0
      ? '在营 ' + g.openCount + ' 家店里读得到逐人状态的 ' +
        g.peopleStores + ' 家、在岗一共 ' + g.peopleTotal + ' 人' +
        (g.unknownPeopleStores
          ? '，还有 ' + g.unknownPeopleStores + ' 家在岗名单暂缺' : '') +
        '。累到要轮休的 ' + g.tiredTotal + ' 人、手艺还没练熟的 ' +
        g.lowSkillTotal + ' 人、满意度贴着走人线的 ' +
        g.quitRiskTotal + ' 人、眼下在休息的 ' + g.restingTotal +
        ' 人；早班 ' + g.earlyTotal + ' 人、晚班 ' + g.lateTotal +
        ' 人。' + (tiredRows.length
          ? tiredRows.slice(0, 4).map(function (r) {
              return r.name + '累人 ' + r.tired + ' 位';
            }).join('；') + '。'
          : '眼下没人累到要轮休。')
      : '各店在岗名单暂缺，逐人状态先看不了，不编人数。' });
  var slowRow = book.rows.filter(function (r) {
    return r.open && r.fulfilAvgMin != null;
  }).sort(function (a, b) {
    return b.fulfilAvgMin - a.fulfilAvgMin;
  })[0];
  steps.push({ key: 'serving', label: '二、出餐快慢',
    known: g.fulfilAvgMin != null,
    value: g.fulfilAvgMin != null
      ? '等出餐约 ' + g.fulfilAvgMin + ' 分钟' : '暂缺',
    text: g.fulfilAvgMin != null
      ? '近七天有记的店里，客人等出餐平均约 ' + g.fulfilAvgMin +
        ' 分钟' + (slowRow
          ? '，最慢的是' + slowRow.name + '（' + slowRow.statDateTxt +
            '等出餐约 ' + slowRow.fulfilAvgMin + ' 分钟' +
            (slowRow.slowOrders != null
              ? '、慢单 ' + slowRow.slowOrders + ' 单' : '') + '）'
          : '') +
        '。人累了、手生了，出餐容易慢下来，这里只把人手状态与' +
        '等出餐摆在一起对照，不编慢了几分钟算谁的。'
      : '近七天等出餐记账暂缺，出餐快慢先看不了，不编等待时间。' +
        '人手状态先摆在上头，等出餐有记了再对照。' });
  steps.push({ key: 'revenue', label: '三、工资与营收',
    known: g.wageRatePct != null,
    value: g.wageRatePct != null ? '工资约占 ' + g.wageRatePct + '%' : '暂缺',
    text: (g.wageYuan != null && g.revYuan != null
      ? '本月工资流水 ' + _e443Money(g.wageYuan) +
        '，本月堂食营收流水 ' + _e443Money(g.revYuan) +
        '，工资约占堂食营收的 ' + g.wageRatePct +
        '%，照本月真记流水现算。'
      : '本月工资流水或堂食营收流水有一头暂缺，工资占营收几成先算不了，不编占比。') +
      (g.recentQuits != null
        ? '近七天各店离职记了 ' + g.recentQuits + ' 人。'
        : '近七天离职记数暂缺。') +
      (g.rosterActive != null
        ? '总部名册在职 ' + g.rosterActive + ' 人、离职 ' +
          g.rosterLeft + ' 人，里头离职风险高的 ' +
          g.rosterHighRisk + ' 人。'
        : '总部名册暂缺。') +
      '营收涨落有客流、价格、天气这些缘故，只摆对照，不都算到人手头上。' });
  return steps;
}
function _e443Step(kind, today, cash, book, st) {
  var g = book.group || { openCount: 0, peopleTotal: 0,
    tiredTotal: 0, lowSkillTotal: 0 };
  var cost = _e443Cost(kind, { tired: g.tiredTotal,
    lowSkill: g.lowSkillTotal });
  var last = st && st.entries.length ? st.entries[0] : null;
  var nextDay = last ? last.day + _e443Params.coolDays : 0;
  var why = '';
  if (!book.known || !g.openCount || !g.peopleTotal) {
    why = '各店在岗名单暂缺，逐人状态先看不清，不花这笔钱';
  } else if (kind === 'rest' && !g.tiredTotal) {
    why = '眼下没人累到要轮休，先不用安排轮休';
  } else if (kind === 'train' && !g.lowSkillTotal) {
    why = '眼下没人手艺还没练熟，先不用组织培训';
  } else if (cash == null) {
    why = '公司现金的账还没对上，够不够付先看不了';
  } else if (cash < cost.totalYuan) {
    why = '公司现金眼下 ' + _e443Money(cash) + '，不够付这一回的 ' +
      _e443Money(cost.totalYuan);
  } else if (today < nextDay) {
    why = '上回' + _e443Date(last.day) + '刚办过' + last.kindName +
      '（单号 ' + last.docNo + '），' + _e443Date(nextDay) +
      '之后再办下一回';
  }
  return { kind: kind, kindName: _e443KindNames[kind],
    can: !why, why: why || (kind === 'rest'
      ? '累到要轮休的 ' + g.tiredTotal + ' 人，照这个样子安排轮休'
      : '手艺还没练熟的 ' + g.lowSkillTotal + ' 人，照这个样子组织培训'),
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, nextDay: nextDay || null,
    nextTxt: nextDay ? _e443Date(nextDay) : '' };
}
function _e443EntryView(e, book, today) {
  var g = book.group || { tiredTotal: 0, lowSkillTotal: 0,
    peopleTotal: 0, wageRatePct: null };
  var due = today >= e.day + _e443Params.coolDays;
  var text = _e443Date(e.day) + '办了' + e.kindName + '（单号 ' +
    e.docNo + '），花了 ' + _e443Money(e.totalYuan) + '；当时累到要轮休的 ' +
    e.tiredBefore + ' 人、手艺还没练熟的 ' + e.lowSkillBefore +
    ' 人、在岗一共 ' + e.peopleBefore + ' 人。眼下累到要轮休的 ' +
    g.tiredTotal + ' 人、手艺还没练熟的 ' + g.lowSkillTotal +
    ' 人、在岗一共 ' + g.peopleTotal + ' 人' +
    (g.wageRatePct != null
      ? '，本月工资约占堂食营收的 ' + g.wageRatePct + '%' : '') +
    '。' + (due
      ? '两头只摆对照，人手变了有招人、离职、排班这些缘故，不都算到这一笔头上。'
      : _e443Date(e.day + _e443Params.coolDays) + '回看当时与眼下对照。');
  return { docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    day: e.day, dateTxt: _e443Date(e.day), totalYuan: e.totalYuan,
    tiredBefore: e.tiredBefore, lowSkillBefore: e.lowSkillBefore,
    peopleBefore: e.peopleBefore, due: due, text: text };
}
function _e443Review(st, book, today) {
  var history = st ? st.entries.map(function (e) {
    return _e443EntryView(e, book, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return { count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0) };
  };
  var recent = bucket(today - _e443Params.windowDays, today);
  var earlier = bucket(today - _e443Params.windowDays * 2,
    today - _e443Params.windowDays);
  var text = history.length
    ? '近一个月亲手办过 ' + recent.count + ' 回、花了 ' +
      _e443Money(recent.totalYuan) + '；再往前一个月办过 ' +
      earlier.count + ' 回、花了 ' + _e443Money(earlier.totalYuan) +
      '。回看只摆当时与眼下对照，不都算到哪一笔头上。'
    : '还没亲手办过安排轮休或组织培训；哪家店的人累了、手生了，就亲手办一回，一个月后回看。';
  return { history: history, recent: recent, earlier: earlier, text: text };
}
function staff443View(selId) {
  var P = _e443Params;
  var today = _e443Day();
  var cash = _e443Cash();
  var st = _e443Peek();
  var book = _e443Book(today);
  var want = selId != null && selId !== '' ? String(selId) : _e443SelId;
  var sel = null;
  book.rows.forEach(function (r) { if (!sel && r.id === want) sel = r; });
  if (!sel) {
    sel = book.rows.filter(function (r) {
      return r.open && r.people > 0;
    })[0] || book.rows[0] || null;
  }
  var g = book.group || { storeCount: 0, openCount: 0, peopleStores: 0,
    unknownPeopleStores: 0, peopleTotal: 0, tiredTotal: 0,
    lowSkillTotal: 0, quitRiskTotal: 0, restingTotal: 0,
    earlyTotal: 0, lateTotal: 0, salaryKnownTotal: 0,
    fulfilAvgMin: null, slowOrders: null, recentQuits: null,
    wageYuan: null, revYuan: null, wageRatePct: null,
    rosterActive: null, rosterLeft: null, rosterHighRisk: null,
    journalKnown: false, journalIncomplete: false };
  var missing = [];
  if (!book.known) {
    missing.push('门店名单暂缺，各店逐人状态先看不了，不编人数。');
  }
  if (book.known && !g.openCount) {
    missing.push('眼下没有在营的店，员工状态先摆不出来。');
  }
  if (g.unknownPeopleStores) {
    missing.push(g.unknownPeopleStores +
      ' 家店在岗名单暂缺，逐人状态读到多少摆多少。');
  }
  if (g.peopleTotal) {
    missing.push('每人上了几小时、请假几天现账没单列，暂缺，只摆早班晚班。');
    if (g.salaryKnownTotal < g.peopleTotal) {
      missing.push('逐人月薪只有新录用的人记了（' +
        g.salaryKnownTotal + ' 人），其余暂缺，不编月薪。');
    }
  }
  if (book.known && g.fulfilAvgMin == null) {
    missing.push('近七天等出餐记账暂缺，出餐快慢先看不了。');
  }
  if (book.known && !g.journalKnown) {
    missing.push('公司流水暂缺，本月工资占堂食营收几成先看不了。');
  } else if (book.known && g.wageYuan == null) {
    missing.push('本月工资流水暂缺（没记到发薪/工资/薪酬/加班费），占比先算不了。');
  } else if (book.known && g.revYuan == null) {
    missing.push('本月堂食营收流水暂缺，工资占比先算不了。');
  }
  if (g.journalIncomplete) {
    missing.push('本月流水只剩后半截，工资与营收合计不完整，明说不冒充全月。');
  }
  if (book.known && g.recentQuits == null) {
    missing.push('近七天离职记数暂缺，先不编走了几个人。');
  }
  if (book.known && g.rosterActive == null) {
    missing.push('总部名册暂缺，在职几人、离职风险高的几人先看不了。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  var review = _e443Review(st, book, today);
  var text = !book.known
    ? '门店名单还没对上，各店逐人状态先看不了，不编人数。'
    : '在营 ' + g.openCount + ' 家店，读得到逐人状态的 ' +
      g.peopleStores + ' 家、在岗一共 ' + g.peopleTotal + ' 人' +
      (g.unknownPeopleStores
        ? '（' + g.unknownPeopleStores + ' 家名单暂缺）' : '') +
      '；累到要轮休的 ' + g.tiredTotal + ' 人、手艺还没练熟的 ' +
      g.lowSkillTotal + ' 人、满意度贴着走人线的 ' +
      g.quitRiskTotal + ' 人。' +
      (g.fulfilAvgMin != null
        ? '近七天客人等出餐平均约 ' + g.fulfilAvgMin + ' 分钟。'
        : '等出餐记账暂缺。') +
      (cash == null ? '' : '公司现金眼下 ' + _e443Money(cash) + '。');
  var rows = book.rows.slice(0, P.topRows).map(function (r) {
    var copy = {};
    Object.keys(r).forEach(function (k) {
      if (k !== 'peopleList') copy[k] = r[k];
    });
    return copy;
  });
  var allRows = book.rows.map(function (r) {
    var copy = {};
    Object.keys(r).forEach(function (k) {
      if (k !== 'peopleList') copy[k] = r[k];
    });
    return copy;
  });
  return {
    known: book.known && g.openCount > 0 && g.peopleTotal > 0,
    day: today, dateTxt: _e443Date(today), cashYuan: cash,
    group: g, rows: rows, allRows: allRows,
    selId: sel ? sel.id : '', sel: sel,
    chain: _e443Chain(book),
    steps: { rest: _e443Step('rest', today, cash, book, st),
      train: _e443Step('train', today, cash, book, st) },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

function _e443Gate(fee, opts, what) {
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
      _e443Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _e443GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _e443GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出钱：安排轮休与组织培训的办事费只从这
 * 里走，misc 科目、挂本卡编号。付不出去整笔不动。 */
function _e443PayCompany(total, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'staff443', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _e443RefundCompany(total, docNo) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'staff443', id: 'hq' },
          memo: why }));
  } catch (e) { return false; }
}
function _e443RecordAlive(docNo) {
  var st = _e443Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：安排轮休 / 组织培训（两步确认） ---------- */
function staff443Help(kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _e443KindId(kindName);
  if (!kind) {
    return _e443Reject('kind',
      '没认出办哪一件，先选安排轮休还是组织培训再办，钱一分没动。');
  }
  var today = _e443Day();
  var view = staff443View();
  var step = view.steps[kind];
  if (!step.can) {
    return _e443Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { kind: kind, totalYuan: step.totalYuan });
  }
  var g = view.group;
  var confirmKey = kind + ':' + step.totalYuan + ':' + today + ':' +
    g.tiredTotal + ':' + g.lowSkillTotal + ':' + g.peopleTotal + ':' +
    g.wageYuan + ':' + g.revYuan + ':' + view.cashYuan;
  var askedKey = _e443Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _e443Confirm = confirmKey;
    return _e443Reject('confirm',
      '真要' + step.kindName + '吗？累到要轮休的 ' + g.tiredTotal +
      ' 人、手艺还没练熟的 ' + g.lowSkillTotal + ' 人、在岗一共 ' +
      g.peopleTotal + ' 人' + (g.wageRatePct != null
        ? '，本月工资约占堂食营收的 ' + g.wageRatePct + '%' : '') +
      '。' + (kind === 'rest'
        ? '把累到要轮休的人先排开歇一歇，饭点别硬撑，办事底钱 '
        : '把手艺还没练熟的人集中练一练，老师傅带一带，办事底钱 ') +
      _e443Money(step.baseYuan) + '、跑动花费 ' +
      _e443Money(step.subYuan) + '，一共 ' +
      _e443Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时人手的样子，' +
      '不改在岗名单、不替店长排班，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        tiredTotal: g.tiredTotal, lowSkillTotal: g.lowSkillTotal,
        totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[1];
    _e443Confirm = confirmKey;
    return _e443Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _e443Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _e443Money(step.totalYuan) +
      '，日子或人手的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _e443Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _e443Msg = gate.msg; return gate; }
  var hadKey = _e443HasState();
  var st = _e443Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.staff443; } catch (e) {}
    }
  };
  if (!st) {
    _e443GateRollback(gateOpts);
    return _e443Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = staff443View();
  var freshStep = fresh.steps[kind];
  if (!freshStep.can || freshStep.totalYuan !== step.totalYuan ||
      fresh.group.tiredTotal !== g.tiredTotal ||
      fresh.group.lowSkillTotal !== g.lowSkillTotal ||
      fresh.group.peopleTotal !== g.peopleTotal ||
      fresh.group.wageYuan !== g.wageYuan ||
      fresh.group.revYuan !== g.revYuan ||
      fresh.cashYuan !== view.cashYuan) {
    undoKey();
    _e443GateRollback(gateOpts);
    return _e443Reject('help',
      '眼下的人手和刚才对不上，先不办，钱一分没动。', { kind: kind });
  }
  st = _e443Ensure() || st;
  var seq = _e443NextSeq(st);
  var docNo = _e443DocPrefix[kind] + '-' + _e443Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '累到要轮休的 ' + g.tiredTotal + ' 人、手艺还没练熟的 ' +
    g.lowSkillTotal + ' 人、在岗一共 ' + g.peopleTotal + ' 人' +
    (g.wageRatePct != null
      ? '，本月工资约占堂食营收的 ' + g.wageRatePct + '%' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _e443Money(step.baseYuan) + '、跑动花费 ' +
    _e443Money(step.subYuan) + '，钱从公司现金出，不改在岗名单。';
  var why = step.kindName + ' 累人' + g.tiredTotal +
    '人 手生' + g.lowSkillTotal + '人 在岗' + g.peopleTotal +
    '人（单号 ' + docNo + '）';
  if (!_e443PayCompany(step.totalYuan, why)) {
    undoKey();
    _e443GateRollback(gateOpts);
    return _e443Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'staff443-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    tiredBefore: g.tiredTotal, lowSkillBefore: g.lowSkillTotal,
    peopleBefore: g.peopleTotal,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _e443Peek();
  if (cleaned) GAME.state.cross.staff443 = cleaned;
  if (!_e443RecordAlive(docNo)) {
    var refunded = _e443RefundCompany(step.totalYuan, docNo);
    _e443GateRollback(gateOpts);
    undoKey();
    _e443Confirm = '';
    return _e443Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { kind: kind });
  }
  _e443GateCommit(gateOpts);
  _e443Confirm = '';
  _e443Msg = '✓ ' + _e443Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _e443Money(step.totalYuan) +
    '（底钱 ' + _e443Money(step.baseYuan) + '、跑动花费 ' +
    _e443Money(step.subYuan) + '）；当时累到要轮休的 ' + g.tiredTotal +
    ' 人、手艺还没练熟的 ' + g.lowSkillTotal + ' 人，' +
    _e443Date(today + _e443Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    tiredBefore: g.tiredTotal, lowSkillBefore: g.lowSkillTotal,
    peopleBefore: g.peopleTotal,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _e443Date(today), basis: basis, msg: _e443Msg,
  };
}
function staff443Act(act, arg, confirmed) {
  var kind = _e443KindId(act);
  if (kind) {
    return staff443Help(kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，各店的人慢慢看。' };
}

/* ---------- 卡片：员工状态（只看不落键） ---------- */
function _e443BtnStyle(disabled, active) {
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
function _e443HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _e443SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function staff443CardHTML() {
  var P = _e443Params;
  var view = staff443View();
  var html = '<div class="staff443-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="font-weight:700;font-size:15px">员工状态</div>';
  html += '<div style="' + _e443SubStyle() + '">' +
    '每家店在岗的每个人：什么岗位、手艺练到哪一步、早班晚班、累不累、心气稳不稳。' +
    '没记到的明说暂缺，不编分数。' +
    '</div>';
  if (_e443Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _e443Esc(_e443Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _e443Esc(view.text) + '</div>';
  html += '<div style="' + _e443HeadStyle() + '">☰ 逐店看人</div>';
  var rows = _e443ShowAll ? view.allRows : view.rows;
  if (!rows.length) {
    html += '<div style="padding:4px 0;overflow-wrap:anywhere">' +
      '门店名单暂缺，各店逐人状态先看不了。</div>';
  }
  rows.forEach(function (r) {
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0;' +
      'align-items:center;gap:2px 8px">';
    html += '<span style="flex:1 1 180px;min-width:0;font-weight:700;' +
      'overflow-wrap:anywhere">' + _e443Esc(r.name) +
      (r.open ? '' : ' <span style="' + _e443SubStyle() + '">' +
        _e443Esc(r.status) + '</span>') + '</span>';
    if (r.people > 0) {
      html += '<button type="button" data-e443-act="sel|' +
        _e443Esc(r.id) + '" style="' +
        _e443BtnStyle(false, view.selId === r.id) + '">逐人看</button>';
    }
    html += '</div>';
    html += '<div style="padding:2px 0;overflow-wrap:anywhere">' +
      (r.people == null
        ? '在岗名单暂缺，逐人状态先看不了。'
        : '在岗 ' + r.people + ' 人' +
          (r.quota != null ? '（编制 ' + r.quota + ' 人' +
            (r.gap > 0 ? '、缺 ' + r.gap + ' 人' : '') + '）' : '') +
          '，早班 ' + r.early + ' 人、晚班 ' + r.late + ' 人' +
          (r.shiftUnknown ? '、班次暂缺 ' + r.shiftUnknown + ' 人' : '') +
          '；累到要轮休的 ' + r.tired + ' 人、手艺还没练熟的 ' +
          r.lowSkill + ' 人、满意度贴着走人线的 ' + r.quitRisk +
          ' 人、眼下在休息的 ' + r.resting + ' 人' +
          (r.avgSkill != null ? '；手艺平均 ' + r.avgSkill + ' 分' : '') +
          (r.fulfilAvgMin != null
            ? '；' + r.statDateTxt + '等出餐约 ' + r.fulfilAvgMin +
              ' 分钟' + (r.slowOrders != null
                ? '、慢单 ' + r.slowOrders + ' 单' : '')
            : '；等出餐记账暂缺') + '。') +
      '</div>';
    html += '</div>';
  });
  if (view.allRows.length > P.topRows) {
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">' +
      '<button type="button" data-e443-act="all" style="' +
      _e443BtnStyle(false, _e443ShowAll) + '">' +
      (_e443ShowAll ? '先摆要紧的店' : '展开全部 ' +
        view.allRows.length + ' 家店') + '</button></div>';
  }
  if (view.sel && view.sel.peopleList && view.sel.peopleList.length) {
    html += '<div style="' + _e443HeadStyle() + '">☰ ' +
      _e443Esc(view.sel.name) + '逐人</div>';
    if (view.sel.peopleList.length > P.topPeople) {
      html += '<div style="' + _e443SubStyle() + ';padding:2px 0">' +
        '在岗 ' + view.sel.peopleList.length + ' 人，先摆前 ' +
        P.topPeople + ' 人。</div>';
    }
    view.sel.peopleList.slice(0, P.topPeople).forEach(function (p) {
      html += '<div style="padding:3px 0;border-top:1px solid ' +
        'rgba(216,178,106,.28);overflow-wrap:anywhere">' +
        _e443Esc(p.line) + '</div>';
    });
  }
  html += '<div style="' + _e443HeadStyle() + '">☰ 人手怎么连到出餐与营收</div>';
  view.chain.forEach(function (s) {
    html += '<div style="padding:4px 0;border-top:1px solid ' +
      'rgba(216,178,106,.28);overflow-wrap:anywhere">' +
      '<span style="font-weight:700">' + _e443Esc(s.label) + '</span> ' +
      '<span style="color:#E8C87E;font-weight:700">' +
      _e443Esc(s.value) + '</span><br>' + _e443Esc(s.text) + '</div>';
  });
  if (view.missing.length) {
    html += '<div style="' + _e443HeadStyle() + '">☰ 还缺的账</div>';
    view.missing.forEach(function (m) {
      html += '<div style="' + _e443SubStyle() + ';padding:2px 0">' +
        _e443Esc(m) + '</div>';
    });
  }
  html += '<div style="' + _e443HeadStyle() + '">¥ 老板定一件办</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出；这一笔只记办过这一件和当时人手的样子，不改在岗名单，一个月后回看对照。' +
    '</div>';
  _e443Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _e443Confirm.indexOf(kind + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要办这一件吗？' + step.kindName +
        '，一共 ' + _e443Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-e443-act="yes|' + kind +
        '" style="' + _e443BtnStyle(false, true) + '">¥ 就这样定</button>';
      html += '<button type="button" data-e443-act="no" style="' +
        _e443BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-e443-act="ask|' + kind + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _e443BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _e443Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _e443SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' + _e443Money(step.baseYuan) +
      '、跑动花费 ' + _e443Money(step.subYuan) + '；' +
      _e443Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _e443HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _e443Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _e443SubStyle() + ';padding:2px 0">' +
      '一共办过 ' + view.history.length + ' 回，先摆最近 6 回，还有 ' +
      (view.history.length - 6) + ' 回更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _e443SubStyle() + ';padding:2px 0">' +
      _e443Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function staff443Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _e443Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = staff443CardHTML(); staff443Bind(root); }
  };
  root.querySelectorAll('[data-e443-act]').forEach(function (b) {
    if (b._e443Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._e443Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-e443-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'sel') {
        _e443SelId = parts.slice(1).join('|');
        done(_e443Msg);
        return;
      } else if (act === 'all') {
        _e443ShowAll = !_e443ShowAll;
        done(_e443Msg);
        return;
      } else if (parts[0] === 'ask') {
        r = staff443Help(parts[1]);
        if (!r || !r.needConfirm) _e443Confirm = '';
      } else if (parts[0] === 'yes') {
        r = staff443Help(parts[1], _e443Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _e443Confirm = '';
      } else if (act === 'no') {
        _e443Confirm = '';
        done('先不办，钱还留在公司现金里，各店的人先看着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function staff443Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>员工状态</h4><div id="staff443CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#staff443CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = staff443CardHTML();
    staff443Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 员工状态结束 v4.43 ================= */
