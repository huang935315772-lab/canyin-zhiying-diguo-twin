/* ================= 街坊的口味变没变（sandbox/res372.js）v3.72 =================
 * 居民与营销合一张卡：店门口街坊眼下爱吃什么、对价格怎
 * 么看、常不常来，摆出来看；最近活动、券、会员日招呼到
 * 了哪一步，也摆在同一张卡上对照。老板亲手请一位街坊试
 * 一份新品小份，听听合不合口味；过些日子再看，这位爱吃
 * 的和上回试菜时比，变了没有。
 *   ① 只读现账，不编人、不编数：人读认识的人那本账
 *      （social350People）认人与交情，店门口街坊册
 *      （popNearRosterOf）补爱吃什么、对价格怎么看、一个
 *      月约来几回、收入档；活动读营销活动账
 *      （mktLedgerView）、券读优惠券账（couponView）、会
 *      员读会员账（memberDeep336View）。哪本账还没摆上
 *      桌、哪一项还没聊清，就明说暂缺，不拿零冒充、不
 *      猜。活动办过、券发过，不等于街坊口味变了——那几
 *      本账只看最近招呼过谁，口味变没变看逐位对照；
 *   ② 亲手动作：请一位街坊试新品，一份小份 ¥80，只扣
 *      公司现金、只走一处出口（_res372Pay，经公司总账留
 *      单号凭证），不动老板个人账户。一天请一位，同一位
 *      隔十四天再请。合不合口味看这位平日爱吃什么、交
 *      情深浅与性子，同一副样子回应不变，不靠掷骰子；
 *      共同经历写回认识的人那本账（透传现成的写回出
 *      口，缺席时本卡自己写同一本账），写不下就把钱退
 *      回公司现金，不留半截账。试完不保证这位多来、也
 *      不给来客与营收添任何好处，店里该来多少客还是多
 *      少客，不另造一截好处，活动券会员的钱也不在这里
 *      再扣一遍；
 *   ③ 回看对照：每回试菜记下那天这位爱吃什么、对价格
 *      怎么看、常不常来，眼下再对照——没变就明说没变，
 *      变了就摆出上回与眼下两样，眼下聊不清就明说暂缺
 *      对照不了，不猜。近一个月请过几位、花了多少、几
 *      位说合口味，与再往前一个月摆在一起看。
 * 状态挂 GAME.state.cross.res372（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看卡、看现状都不落键，第一次真请
 * 街坊试新品才落键；旧档没有这一格照常打开，开局零变
 * 化。读档清洗只认白名单字段：记录须种类对、人认得出样
 * 子、花费正好一份小份的钱、单号样子对且单号里的日子
 * 与记录日子对得上、日子不在往后，重复单号只留一笔；一
 * 天只请一位、同一位隔十四天才有下一回，挨得太近的后
 * 到记录不留；先按日子新旧排好再留最近六十笔，流水里
 * 对得上这笔试菜的先留（认摘要里的试新品与单号，金额
 * 与日子都对得上，流水一笔只认一笔记录），假记录挤不
 * 掉真记录；上回试菜日子、次数与花费一律由留下的记录
 * 现算，单独塞进来的假日子不算数、堵不了真试菜。文案
 * 只写游戏世界里的事，日期一律年月日，按钮不小于
 * 44px、带字带形，深玻璃面板浮在城市之上，长名字长话
 * 都断得开、不撑出卡外。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 pop-near-ops.js、social350.js、
 *     marketing-ledger-ops.js、coupon-ops.js、
 *     member-deep-ops.js 之后（几本账都守卫读取，未拼入
 *     也不报错：读不到的那本明说暂缺，请街坊试新品会
 *     被婉拒、零副作用）；若 marry364 已在前面，记忆写
 *     回透传它的出口；
 *   - 挂载：总部页或品牌营销中心页照同款加独立容器一
 *     行 res372Mount(el, rerender)（rerender 为整页重画
 *     回调，不给则卡内自重画）；或摆 res372CardHTML()
 *     后 res372Bind(box, 重画函数) 绑按钮。只读数据调
 *     res372View()，动作调 res372Taste(街坊personId)，
 *     或统一走 res372Act('taste', personId)；
 *   - 日界：不需要。隔的日子、近一个月对照都是看卡时
 *     按日子现算；
 *   - 读档后调 res372Restore(存档里的 cross.res372，旧
 *     档传 undefined 清残留)，与其它卡的 Restore 同处调
 *     用。
 * 函数名查重：res372 / _res372 前缀在 sandbox 内无重名
 * （2026-12-17 grep 核过，node_modules 除外）。 */
var _res372Params = {
  tasteCostYuan: 80,     /* 请街坊试新品一份小份，公司现金出 */
  peopleCap: 6,          /* 卡上摆几位街坊，一类身份先摆一位 */
  cooldownDays: 14,      /* 同一位街坊隔这么久再请试新品 */
  windowDays: 30,        /* 回看：近一个月对再往前一个月 */
  deltaCap: 8,           /* 单次任一维至多动八分 */
  memCap: 8,             /* 关系账里每人留最近八条共同经历 */
  entryCap: 60,          /* 试菜记录留最近六十笔 */
};
var _res372Verdicts = {
  liked: '合口味', plain: '还行', notfit: '不太合口味',
};
var _res372Msg = '';

/* ---------- 小工具 ---------- */
function _res372Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _res372Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _res372ReadNum(v, cap) {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  var n = +v;
  if (!isFinite(n) || Math.abs(n) > (cap || 1e9)) return null;
  return Math.round(n);
}
function _res372BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _res372PidOk(id) {
  return typeof id === 'string' && /^soc[0-9a-f]{8}$/.test(id);
}
function _res372Hash(str) {
  var h = 2166136261;
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _res372Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _res372Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _res372Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _res372Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _res372Str(v, cap) {
  return typeof v === 'string' && v ? v.slice(0, cap || 80) : '';
}
function _res372Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _res372Msg = msg;
  return r;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _res372HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.res372 &&
      typeof GAME.state.cross.res372 === 'object' &&
      !Array.isArray(GAME.state.cross.res372));
  } catch (e) { return false; }
}
function _res372Blank(today) {
  return { v: 1, seq: 0, startedDay: today, lastTasteDay: 0,
    lastTaste: {}, entries: [],
    stats: { tastes: 0, costTotal: 0, liked: 0, plain: 0, notfit: 0 } };
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，冷却记录不会因为序号太长被清洗丢掉。 */
function _res372NextSeq(st0) {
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
/* 流水里对得上这笔试菜的记录：日子、金额都对得上，摘要
 * 里有试新品与这笔的单号，还认得出请的是哪位街坊（流水
 * 挂的人号，没有就认摘要里的名字），清洗留记录时这类先
 * 留；同单号的假记录冒充不了别的街坊。流水整本扫，不先
 * 截断，前面堆多少别的流水也挤不掉这笔凭证。 */
function _res372JournalVerified() {
  var hits = [];
  var journal = null;
  try {
    journal = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money)
      ? GAME.state.money.journal : null;
  } catch (e) { journal = null; }
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    if (memo.indexOf('试新品') < 0) return;
    var m = /SP-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var ref = (e.bizRef && typeof e.bizRef === 'object') ? e.bizRef : null;
    var nameM = /请街坊(.+?)到.+?试新品/.exec(memo);
    hits.push({
      docNo: 'SP-' + m[1] + '-' + m[2],
      day: Math.floor(_res372Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_res372Num(e.amountC, -1e14, 0, 0) / 100),
      personId: ref && ref.type === 'res372' ? String(ref.id) : '',
      name: nameM ? nameM[1] : '',
    });
  });
  return hits;
}
/* 坏档清洗：只认白名单字段。记录须种类对、人样子认得
 * 出、花费正好一份小份、单号样子对（序号至多九位，太长
 * 的单号不认，免得序号撑爆、冷却失效连点重复扣款）且单
 * 号日子与记录日子对得上、日子不在往后。合格记录先全筛
 * 出来再排新旧截断，前面堆多少垃圾也挤不掉真记录；重复
 * 单号在流水验真排序之后才去重，同单号优先留流水对得上
 * 的那笔，假记录劫持不了真记录。一天只请一位、同一位隔
 * 十四天才有下一回，挨得太近的后到记录不留；上回日子、
 * 次数与花费由留下的记录现算，单独塞的假日子不算数。只
 * 清洗已有状态，不给旧档添格。 */
function _res372Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _res372Day();
  var hits = _res372JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'taste') return;
      if (!_res372PidOk(o.personId)) return;
      if (!_res372Verdicts[o.verdict]) return;
      var cost = Math.round(_res372Num(o.costYuan, 0, 1e12, 0));
      if (cost !== _res372Params.tasteCostYuan) return;
      var day = Math.round(_res372Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^SP-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _res372Ymd(day)) return;
      entries.push({
        id: 'res372-' + (+m[2]), docNo: docNo, kind: 'taste',
        personId: o.personId,
        name: _res372Str(o.name, 40),
        storeName: _res372Str(o.storeName, 60),
        dietThen: _res372Str(o.dietThen, 30),
        priceThen: _res372Str(o.priceThen, 20),
        relationThen: _res372Str(o.relationThen, 20),
        visitsThen: _res372ReadNum(o.visitsThen, 1000),
        verdict: o.verdict,
        text: _res372Str(o.text, 300),
        costYuan: cost, day: day, seqNo: +m[2], verified: false,
      });
    });
  /* 流水一笔只认一笔记录：按单号先后认领，还认请的是哪
   * 位街坊，同号假记录抢不到真记录那笔流水。 */
  entries.slice().sort(function (a, b) { return a.seqNo - b.seqNo; })
    .forEach(function (e) {
      for (var i = 0; i < hits.length; i++) {
        if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
            hits[i].amountYuan === e.costYuan &&
            (hits[i].personId ? hits[i].personId === e.personId
              : hits[i].name ? hits[i].name === e.name : true)) {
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
    if (kept.length >= _res372Params.entryCap) return;
    var clash = kept.some(function (k) {
      return k.day === e.day ||
        (k.personId === e.personId &&
          Math.abs(k.day - e.day) < _res372Params.cooldownDays);
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seq = 0, lastTasteDay = 0;
  var lastTaste = {};
  var stats = { tastes: 0, costTotal: 0, liked: 0, plain: 0, notfit: 0 };
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    if (e.day > lastTasteDay) lastTasteDay = e.day;
    if (!lastTaste[e.personId] || e.day > lastTaste[e.personId]) {
      lastTaste[e.personId] = e.day;
    }
    stats.tastes++;
    stats.costTotal += e.costYuan;
    stats[e.verdict]++;
  });
  return {
    v: 1, seq: seq,
    startedDay: Math.min(today,
      Math.round(_res372Num(st.startedDay, 0, 100000, 0))),
    lastTasteDay: lastTasteDay, lastTaste: lastTaste,
    entries: entries, stats: stats,
  };
}
function _res372Peek() {
  if (!_res372HasState()) return null;
  try {
    var clean = _res372Clean(GAME.state.cross.res372);
    if (clean) GAME.state.cross.res372 = clean;
    return clean;
  } catch (e) { return null; }
}
function _res372Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_res372HasState()) GAME.state.cross.res372 = _res372Blank(_res372Day());
  return _res372Peek();
}
/* 读档后以存档为准：传存档里的 res372，旧档传 undefined
 * 删掉残留，不串档。 */
function res372Restore(saved) {
  if (arguments.length === 0) return _res372Peek();
  _res372Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.res372 = _res372Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.res372;
  }
  return _res372Peek();
}

/* ---------- 街坊现账：认识的人认人，街坊册补口味 ---------- */
function _res372RosterByName(storeId, today) {
  var byName = {};
  var roster = null;
  try {
    if (typeof popNearRosterOf === 'function') {
      roster = popNearRosterOf(storeId, today);
    }
  } catch (e) { roster = null; }
  if (!roster || !Array.isArray(roster.people)) return byName;
  roster.people.forEach(function (p) {
    if (p && typeof p.name === 'string' && p.name && !byName[p.name]) {
      byName[p.name] = p;
    }
  });
  return byName;
}
function _res372PickNum(a, b) {
  if (typeof a === 'number' && isFinite(a)) return a;
  if (typeof b === 'number' && isFinite(b)) return b;
  return null;
}
/* 一位街坊眼下的口味：每一项都认现账，认不到明说暂缺 */
function _res372PersonView(p, r, storeName, st, today) {
  var diet = _res372Str(p.diet, 30) || _res372Str(r && r.diet, 30);
  var priceName = _res372Str(p.priceName, 20) ||
    _res372Str(r && r.priceName, 20);
  var relation = _res372Str(p.relation, 20) ||
    _res372Str(r && r.relation, 20);
  var visits = _res372PickNum(p.visitsPerMonth, r && r.visitsPerMonth);
  var incomeName = _res372Str(p.incomeName, 20) ||
    _res372Str(r && r.incomeName, 20);
  var spendPerMeal = _res372PickNum(p.spendPerMeal, r && r.spendPerMeal);
  var tasteTxt = diet
    ? '爱吃' + diet + (priceName ? '，' + priceName + '。' : '，对价格怎么看暂缺。')
    : '爱吃什么暂缺，还没聊起过，不猜。' +
      (priceName ? '对价格是' + priceName + '。' : '对价格怎么看也暂缺。');
  var hauntTxt;
  if (!relation) {
    hauntTxt = '常不常来暂缺，还没看出来。';
  } else if (relation === '还没进过门') {
    hauntTxt = '还没进过' + storeName + '的门，路过时多半看两眼。';
  } else {
    hauntTxt = '是' + storeName + '的' + relation +
      (visits != null && visits > 0
        ? '，一个月约来' + Math.round(visits) + '回。' : '，一个月来几回暂缺。');
  }
  var incomeTxt = incomeName
    ? incomeName + (spendPerMeal != null
      ? '，一顿饭舍得花约' + _res372Money(spendPerMeal) + '。' : '。')
    : '收入档暂缺，还没聊起过，不编数。';
  var lastEntry = null;
  if (st) {
    st.entries.forEach(function (e) {
      if (e.personId === p.personId && !lastEntry) lastEntry = e;
    });
  }
  var lastDay = lastEntry ? lastEntry.day : 0;
  var readyDay = lastDay ? lastDay + _res372Params.cooldownDays : 0;
  var sameDay = !!(st && st.lastTasteDay === today);
  var ready = !sameDay && readyDay <= today;
  var changeTxt;
  if (!lastEntry) {
    changeTxt = '还没请这位试过新品，口味变没变暂缺，不猜。';
  } else if (!lastEntry.dietThen || !diet) {
    changeTxt = '上回' + _res372Date(lastEntry.day) + '试菜时' +
      (lastEntry.dietThen ? '爱吃' + lastEntry.dietThen : '爱吃什么暂缺') +
      '，眼下' + (diet ? '爱吃' + diet : '爱吃什么暂缺') +
      '，有一头聊不清，变没变对照不了。';
  } else if (lastEntry.dietThen === diet) {
    changeTxt = '上回' + _res372Date(lastEntry.day) + '试菜时爱吃' +
      lastEntry.dietThen + '，眼下还是爱吃' + diet + '，口味没变。';
  } else {
    changeTxt = '上回' + _res372Date(lastEntry.day) + '试菜时爱吃' +
      lastEntry.dietThen + '，眼下爱吃' + diet + '，口味变了。';
  }
  var per = (p.persona && typeof p.persona === 'object') ? p.persona : {};
  return {
    personId: p.personId, name: _res372Str(p.name, 40),
    kindId: p.kindId || null, kindName: _res372Str(p.kindName, 20),
    ageBand: _res372Str(p.ageBand, 20),
    stageName: _res372Str(p.stageName, 20),
    stageMark: _res372Str(p.stageMark, 4),
    persona: {
      social: _res372Str(per.social, 10),
      temper: _res372Str(per.temper, 10),
      spend: _res372Str(per.spend, 10),
      mood: _res372Str(per.mood, 40),
    },
    rel: (p.rel && typeof p.rel === 'object') ? {
      familiar: _res372Num(p.rel.familiar, 0, 100, 0),
      trust: _res372Num(p.rel.trust, 0, 100, 0),
      intimate: _res372Num(p.rel.intimate, 0, 100, 0),
      liking: _res372Num(p.rel.liking, 0, 100, 0),
      conflict: _res372Num(p.rel.conflict, 0, 100, 0),
    } : { familiar: 0, trust: 0, intimate: 0, liking: 0, conflict: 0 },
    diet: diet || null, priceName: priceName || null,
    relation: relation || null,
    visitsPerMonth: visits != null ? Math.round(visits) : null,
    tasteTxt: tasteTxt, hauntTxt: hauntTxt, incomeTxt: incomeTxt,
    lastTasteDay: lastDay,
    lastTasteTxt: lastDay ? _res372Date(lastDay) : '',
    lastVerdict: lastEntry ? lastEntry.verdict : null,
    changeTxt: changeTxt, ready: ready,
    readyTxt: sameDay ? '今天已经请过一位街坊试新品了'
      : readyDay > today
        ? _res372Date(readyDay) + '之后再请这位'
        : '今天就可以请',
  };
}
/* 全部认得的街坊（只看不落键）：账读不到明说还没认全 */
function _res372All(today, st) {
  var view = null;
  try {
    if (typeof social350People === 'function') view = social350People();
  } catch (e) { view = null; }
  if (!view || !view.known || !Array.isArray(view.people) ||
      !view.people.length) {
    return { known: false, storeId: null, storeName: '', people: [],
      text: (view && _res372Str(view.text, 200)) ||
        '店门口的街坊还没认全，先在店里多露露面，过些日子再来看看他们爱吃什么。' };
  }
  var storeName = _res372Str(view.storeName, 60) || '店里';
  var roster = _res372RosterByName(view.storeId, today);
  var people = [];
  var seen = {};
  view.people.forEach(function (p) {
    if (!p || !_res372PidOk(p.personId) || seen[p.personId]) return;
    if (!_res372Str(p.name, 40)) return;
    seen[p.personId] = true;
    people.push(_res372PersonView(p, roster[p.name] || null,
      storeName, st, today));
  });
  if (!people.length) {
    return { known: false, storeId: view.storeId || null,
      storeName: storeName, people: [],
      text: storeName + '门口的街坊还没认全，先在店里多露露面，过些日子再来看看他们爱吃什么。' };
  }
  return { known: true, storeId: view.storeId || null,
    storeName: storeName, people: people,
    text: storeName + '门口认得' + people.length +
      '位街坊，眼下爱吃什么摆在下面，卡上先摆几位。' };
}
/* 卡上摆几位：一类身份先摆一位，余下按认得的顺序补 */
function _res372Shown(people) {
  var shown = [];
  var kinds = {};
  people.forEach(function (p) {
    if (shown.length >= _res372Params.peopleCap) return;
    var k = p.kindId || p.kindName || p.personId;
    if (kinds[k]) return;
    kinds[k] = true;
    shown.push(p);
  });
  people.forEach(function (p) {
    if (shown.length >= _res372Params.peopleCap) return;
    if (shown.indexOf(p) < 0) shown.push(p);
  });
  return shown;
}
/* 眼下口味的样子：认得的街坊里爱吃什么、对价格怎么看，
 * 各有几位。聊不清的单说暂缺，不并进任何一类。 */
function _res372TasteSummary(people) {
  var countBy = function (field) {
    var map = {}, missing = 0;
    people.forEach(function (p) {
      if (p[field]) map[p[field]] = (map[p[field]] || 0) + 1;
      else missing++;
    });
    var rows = Object.keys(map).map(function (k) {
      return { name: k, count: map[k] };
    });
    rows.sort(function (a, b) {
      return b.count - a.count || (a.name < b.name ? -1 : 1);
    });
    return { rows: rows, missing: missing };
  };
  var diet = countBy('diet');
  var price = countBy('priceName');
  var line = function (rows) {
    return rows.map(function (r) { return r.name + r.count + '位'; }).join('、');
  };
  var text;
  if (!people.length) {
    text = '街坊还没认全，眼下爱吃什么暂缺，不猜。';
  } else {
    text = '认得的' + people.length + '位里，爱吃什么聊清了' +
      (people.length - diet.missing) + '位' +
      (diet.rows.length ? '：' + line(diet.rows) : '') +
      (diet.missing ? '；还有' + diet.missing + '位暂缺，没聊起过' : '') +
      '。对价格怎么看' +
      (price.rows.length ? '：' + line(price.rows) : '暂缺') +
      (price.missing && price.rows.length
        ? '，还有' + price.missing + '位暂缺' : '') + '。';
  }
  return { dietRows: diet.rows, dietMissing: diet.missing,
    priceRows: price.rows, priceMissing: price.missing, text: text };
}

/* ---------- 活动券会员现账：守卫读取，读不到明说暂缺 ---------- */
function _res372BookRows(list, nameOf, statusOf, endOf) {
  var rows = [];
  (Array.isArray(list) ? list : []).slice(0, 20000).forEach(function (x) {
    if (!x || typeof x !== 'object' || _res372BadId(x.id)) return;
    var endDay = _res372ReadNum(endOf(x), 100000) || 0;
    rows.push({ name: _res372Str(nameOf(x), 60) || '没名字的',
      status: _res372Str(statusOf(x), 20), endDay: endDay });
  });
  rows.sort(function (a, b) { return b.endDay - a.endDay; });
  return rows;
}
function _res372MarketingBooks() {
  var books = [];
  var missing = [];
  var add = function (label, view, rows, doneWord, doneCount, runningCount, extraTxt) {
    if (!view) {
      missing.push(label + '的账暂缺，还没摆到这里，最近招呼到哪一步先看不了。');
      books.push({ label: label, present: false, text: label + '的账暂缺。' });
      return;
    }
    var latest = rows[0] || null;
    var text = label + '：' + doneWord + doneCount + '件、在办' + runningCount + '件' +
      (latest
        ? '，最近一件是「' + latest.name + '」' +
          (latest.status ? '（' + latest.status + '）' : '') +
          (latest.endDay ? '，到' + _res372Date(latest.endDay) : '，日子暂缺')
        : '，还没有办过') + '。' + (extraTxt || '');
    books.push({ label: label, present: true, doneCount: doneCount,
      runningCount: runningCount, latest: latest, text: text });
  };
  var mkt = null;
  try { if (typeof mktLedgerView === 'function') mkt = mktLedgerView(); } catch (e) {}
  if (mkt && Array.isArray(mkt.campaigns)) {
    var mRows = _res372BookRows(mkt.campaigns,
      function (c) { return c.name || '未命名活动'; },
      function (c) { return c.status; },
      function (c) { return c.endDay; });
    add('营销活动', mkt, mRows, '办完',
      mkt.campaigns.filter(function (c) {
        return c && (c.status === '结算' || c.status === '复盘');
      }).length,
      mkt.campaigns.filter(function (c) {
        return c && (c.status === '排期' || c.status === '执行');
      }).length, '');
  } else add('营销活动', null, [], '办完', 0, 0, '');
  var cpn = null;
  try { if (typeof couponView === 'function') cpn = couponView(); } catch (e) {}
  if (cpn && Array.isArray(cpn.batches)) {
    var cRows = _res372BookRows(cpn.batches,
      function (b) {
        return String(b.label || '优惠券') +
          (b.audienceName ? '发给' + b.audienceName + '客人' : '');
      },
      function (b) { return b.status; },
      function (b) { return b.endDay; });
    add('优惠券', cpn, cRows, '到期',
      cpn.batches.filter(function (b) { return b && b.status === '已到期'; }).length,
      cpn.batches.filter(function (b) { return b && b.status !== '已到期'; }).length, '');
  } else add('优惠券', null, [], '到期', 0, 0, '');
  var mem = null;
  try {
    if (typeof memberDeep336View === 'function') mem = memberDeep336View();
  } catch (e) {}
  if (mem && Array.isArray(mem.campaigns)) {
    var book = (mem.book && typeof mem.book === 'object') ? mem.book : null;
    var total = book ? _res372ReadNum(book.total, 1e8) : null;
    var active = book ? _res372ReadNum(book.activeTotal, 1e8) : null;
    var sleep = book ? _res372ReadNum(book.sleepTotal, 1e8) : null;
    var bookTxt = total == null
      ? '会员家底暂缺，会员总数还没记到账上。'
      : '会员家底：注册会员' + total.toLocaleString('zh-CN') + '人' +
        (active == null ? '，活跃人数暂缺'
          : '，活跃约' + active.toLocaleString('zh-CN') + '人') +
        (sleep == null ? '，沉睡人数暂缺'
          : '，沉睡约' + sleep.toLocaleString('zh-CN') + '人') + '。';
    var dRows = _res372BookRows(mem.campaigns,
      function (c) { return c.kindName || '会员活动'; },
      function (c) { return c.status; },
      function (c) { return c.endDay; });
    add('会员', mem, dRows, '办完',
      mem.campaigns.filter(function (c) { return c && c.status === '已办完'; }).length,
      mem.campaigns.filter(function (c) { return c && c.status !== '已办完'; }).length,
      bookTxt);
  } else add('会员', null, [], '办完', 0, 0, '');
  return { books: books, missing: missing,
    text: '活动、券、会员这几本账只看最近招呼过谁、办到哪一步，' +
      '不能替街坊说口味变了；口味变没变，看下面逐位对照。' };
}

/* ---------- 回看对照：试菜那天对眼下 ---------- */
function _res372EntryView(e, peopleById) {
  var now = peopleById[e.personId] || null;
  var changeTxt;
  if (!now) {
    changeTxt = '眼下这位不在认得的街坊里，爱吃什么暂缺，变没变对照不了。';
  } else if (!e.dietThen || !now.diet) {
    changeTxt = '试菜那天' + (e.dietThen ? '爱吃' + e.dietThen : '爱吃什么暂缺') +
      '，眼下' + (now.diet ? '爱吃' + now.diet : '爱吃什么暂缺') +
      '，有一头聊不清，变没变对照不了。';
  } else if (e.dietThen === now.diet) {
    changeTxt = '试菜那天爱吃' + e.dietThen + '，眼下还是爱吃' +
      now.diet + '，口味没变。';
  } else {
    changeTxt = '试菜那天爱吃' + e.dietThen + '，眼下爱吃' +
      now.diet + '，口味变了。';
  }
  return {
    docNo: e.docNo, personId: e.personId, name: e.name,
    storeName: e.storeName, day: e.day, dateTxt: _res372Date(e.day),
    dietThen: e.dietThen || null, priceThen: e.priceThen || null,
    relationThen: e.relationThen || null, visitsThen: e.visitsThen,
    dietNow: now ? now.diet : null,
    verdict: e.verdict, verdictTxt: _res372Verdicts[e.verdict],
    costYuan: e.costYuan, text: e.text, changeTxt: changeTxt,
  };
}
function _res372ReviewView(st, today) {
  var win = _res372Params.windowDays;
  var bucket = function (fromDay, toDay) {
    var out = { times: 0, people: 0, costYuan: 0, liked: 0 };
    if (!st) return out;
    var ids = {};
    st.entries.forEach(function (e) {
      if (e.day <= fromDay || e.day > toDay) return;
      out.times++;
      out.costYuan += e.costYuan;
      if (e.verdict === 'liked') out.liked++;
      if (!ids[e.personId]) { ids[e.personId] = true; out.people++; }
    });
    return out;
  };
  var recent = bucket(today - win, today);
  var earlier = bucket(today - win * 2, today - win);
  var text = recent.times
    ? '近一个月请过' + recent.people + '位街坊试新品，共' + recent.times +
      '回，花了' + _res372Money(recent.costYuan) + '，其中' + recent.liked +
      '回说合口味；再往前一个月请过' + earlier.people + '位、共' +
      earlier.times + '回，花了' + _res372Money(earlier.costYuan) +
      '，其中' + earlier.liked + '回说合口味。'
    : '近一个月还没请街坊试新品；再往前一个月请过' + earlier.people +
      '位、共' + earlier.times + '回，花了' + _res372Money(earlier.costYuan) +
      '。请谁试、全凭老板自己，不请也不耽误开店。';
  return { recent: recent, earlier: earlier, text: text };
}

/* ---------- 只读现状 ---------- */
function res372View() {
  var today = _res372Day();
  var st = _res372Peek();
  var all = _res372All(today, st);
  var books = _res372MarketingBooks();
  var byId = {};
  all.people.forEach(function (p) { byId[p.personId] = p; });
  var missing = books.missing.slice();
  if (!all.known) missing.unshift(all.text);
  return {
    known: all.known, day: today, dateTxt: _res372Date(today),
    storeId: all.storeId, storeName: all.storeName,
    knownCount: all.people.length,
    people: _res372Shown(all.people),
    tasteSummary: _res372TasteSummary(all.people),
    books: books.books, booksText: books.text,
    tasteCostYuan: _res372Params.tasteCostYuan,
    cooldownDays: _res372Params.cooldownDays,
    review: _res372ReviewView(st, today),
    history: st ? st.entries.map(function (e) {
      return _res372EntryView(e, byId);
    }) : [],
    stats: st ? st.stats
      : { tastes: 0, costTotal: 0, liked: 0, plain: 0, notfit: 0 },
    missing: missing, text: all.text,
  };
}

/* ---------- 公司现金一处出口：试菜小份从这里出 ---------- */
function _res372Cash() {
  try {
    var cash = GAME.state.money.cash;
    return (typeof cash === 'number' && isFinite(cash)) ? cash : null;
  } catch (e) { return null; }
}
function _res372SpendReady() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME && GAME.mut &&
      GAME.mut.money && typeof GAME.mut.money.spend === 'function');
  } catch (e) { return false; }
}
function _res372Pay(costYuan, why, personId) {
  try {
    return !!GAME.mut.money.spend(costYuan, why,
      { acct: 'misc', bizRef: { type: 'res372', id: personId },
        memo: why });
  } catch (e) { return false; }
}
function _res372Refund(costYuan, why, personId) {
  try {
    return !!(GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(costYuan, why,
        { acct: 'misc', bizRef: { type: 'res372', id: personId },
          memo: why }));
  } catch (e) { return false; }
}

/* ---------- 记忆写回认识的人那本账：守卫透传 ---------- */
function _res372WriteReady() {
  return typeof _mar364WriteRel === 'function' ||
    typeof _soc350Ensure === 'function';
}
function _res372WriteRel(person, deltas, memText, today) {
  try {
    if (typeof _mar364WriteRel === 'function') {
      return _mar364WriteRel(person, deltas, memText, today);
    }
  } catch (e) { return null; }
  if (typeof _soc350Ensure !== 'function') return null;
  var had350 = false;
  try { had350 = !!(GAME.state.cross && GAME.state.cross.social350); }
  catch (e) {}
  var st350 = null;
  try { st350 = _soc350Ensure(); } catch (e) { st350 = null; }
  if (!st350 || !st350.rel || typeof st350.rel !== 'object') {
    if (!had350) {
      try { delete GAME.state.cross.social350; } catch (e) {}
    }
    return null;
  }
  var entry = st350.rel[person.personId];
  if (!entry) {
    entry = { familiar: person.rel.familiar, trust: person.rel.trust,
      intimate: person.rel.intimate, liking: person.rel.liking,
      conflict: person.rel.conflict, metDay: today, last: {}, mem: [] };
    st350.rel[person.personId] = entry;
  }
  if (!entry.last || typeof entry.last !== 'object') entry.last = {};
  if (!Array.isArray(entry.mem)) entry.mem = [];
  var applied = {};
  ['familiar', 'trust', 'intimate', 'liking', 'conflict'].forEach(function (k) {
    var want = Math.max(-_res372Params.deltaCap,
      Math.min(_res372Params.deltaCap, deltas[k] || 0));
    var next = Math.max(0, Math.min(100,
      _res372Num(entry[k], 0, 100, 0) + want));
    applied[k] = next - _res372Num(entry[k], 0, 100, 0);
    entry[k] = next;
  });
  if (!entry.metDay) entry.metDay = today;
  if (memText) {
    entry.mem.unshift({ day: today, text: memText });
    if (entry.mem.length > _res372Params.memCap) {
      entry.mem.length = _res372Params.memCap;
    }
  }
  return applied;
}

/* ---------- 请一位街坊试新品 ---------- */
/* 合不合口味：平日爱吃什么打底，交情与性子各推一把。同
 * 一位街坊同一副口味，回应不变，不靠掷骰子。 */
function _res372VerdictOf(person) {
  var rel = person.rel || {};
  var per = person.persona || {};
  var score = (rel.liking || 0) * 0.3 + (rel.trust || 0) * 0.2 +
    (rel.familiar || 0) * 0.25 + (rel.intimate || 0) * 0.1 -
    (rel.conflict || 0) * 0.5;
  if (per.social === '外向') score += 5;
  else if (per.social === '内向') score -= 3;
  if (per.temper === '感性') score += 2;
  if (person.priceName === '对价格敏感') score -= 4;
  else if (person.priceName === '不太计较价格') score += 3;
  if (/疲惫|装着事/.test(String(per.mood || ''))) score -= 4;
  /* 每个人嘴里都有自己的掂量，只跟这个人和眼下口味有关 */
  score += (_res372Hash(person.personId + '|taste|' +
    (person.diet || '')) % 9) - 4;
  return score >= 52 ? 'liked' : score >= 34 ? 'plain' : 'notfit';
}
function _res372TasteText(person, storeName, verdict) {
  var name = person.name;
  var base = '请' + name + '到' + storeName + '试了新品小份';
  var tail;
  if (verdict === 'liked') {
    tail = '，' + name + '尝完说合口味' +
      (person.diet ? '，正对平日爱吃的' + person.diet + '那一口' : '') +
      '，临走问下回能不能点大份。';
  } else if (verdict === 'notfit') {
    tail = '，' + name + '尝了两口说不太合口味' +
      (person.diet ? '，平日还是偏爱' + person.diet : '') +
      '，话说得实在，没绕弯子。';
  } else {
    tail = '，' + name + '尝完说还行' +
      (person.diet ? '，和平时爱吃的' + person.diet + '比，不算惊艳也不难吃' : '') +
      '，价格合适的话会点。';
  }
  if (person.priceName === '对价格敏感' ||
      (person.persona && person.persona.spend === '节俭')) {
    tail += name + '对价格上心，还特意问了正式上桌卖多少钱。';
  }
  return base + tail;
}
function _res372TasteDeltas(verdict) {
  if (verdict === 'liked') {
    return { familiar: 3, trust: 1, intimate: 1, liking: 3, conflict: -1 };
  }
  if (verdict === 'notfit') {
    return { familiar: 2, trust: 1, intimate: 0, liking: 0, conflict: 0 };
  }
  return { familiar: 2, trust: 1, intimate: 0, liking: 1, conflict: 0 };
}
function res372Taste(personId) {
  if (_res372BadId(personId) || !_res372PidOk(personId)) {
    return _res372Reject('person',
      '没认出这是哪位街坊，先看看卡上摆着的几位再定，钱一分没动。');
  }
  var today = _res372Day();
  var st0 = _res372Peek();
  var all = _res372All(today, st0);
  if (!all.known) return _res372Reject('unknown', all.text);
  var person = null;
  all.people.forEach(function (p) {
    if (p.personId === personId) person = p;
  });
  if (!person) {
    return _res372Reject('person',
      '没认出这是哪位街坊，先看看卡上摆着的几位再定，钱一分没动。');
  }
  if (st0 && st0.lastTasteDay === today) {
    return _res372Reject('sameDay',
      '今天已经请过一位街坊试新品了，一天一位就够，明天再请' +
        person.name + '，钱一分没动。', { personId: personId });
  }
  var lastDay = st0 && st0.lastTaste ? (st0.lastTaste[personId] || 0) : 0;
  if (lastDay && lastDay + _res372Params.cooldownDays > today) {
    return _res372Reject('cooldown',
      person.name + '刚在' + _res372Date(lastDay) + '试过新品，' +
        _res372Date(lastDay + _res372Params.cooldownDays) +
        '之后再请这位，换一位街坊也好，钱一分没动。',
      { personId: personId });
  }
  var costYuan = _res372Params.tasteCostYuan;
  var cash = _res372Cash();
  if (cash == null || !_res372SpendReady()) {
    return _res372Reject('cash',
      '公司现金的账还没对上，先不请客试菜，钱一分没动。',
      { personId: personId });
  }
  if (cash < costYuan) {
    return _res372Reject('balance',
      '公司现金只剩' + _res372Money(Math.max(0, cash)) +
        '，不够试菜小份的' + _res372Money(costYuan) + '，还差' +
        _res372Money(costYuan - Math.max(0, cash)) +
        '；先把店里的钱备足再说，钱一分没动。', { personId: personId });
  }
  if (!_res372WriteReady()) {
    return _res372Reject('state',
      '眼下记不下这段来往，先不请客试菜，钱一分没动。',
      { personId: personId });
  }
  var verdict = _res372VerdictOf(person);
  var memText = _res372TasteText(person, all.storeName, verdict);
  var seq = _res372NextSeq(st0);
  var docNo = 'SP-' + _res372Ymd(today) + '-' + String(seq).padStart(3, '0');
  var hadKey = _res372HasState();
  var st = _res372Ensure();
  if (!st) {
    return _res372Reject('state',
      '眼下记不下这段来往，先不请客试菜，钱一分没动。',
      { personId: personId });
  }
  var rollback = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.res372; } catch (e) {}
    }
  };
  var why = '请街坊' + person.name + '到' + all.storeName +
    '试新品，试菜小份' + _res372Money(costYuan) +
    '，从公司现金出（单号 ' + docNo + '）。';
  if (!_res372Pay(costYuan, why, personId)) {
    rollback();
    return _res372Reject('cash',
      '公司现金这笔钱划不出去，先不请客试菜，钱一分没动。',
      { personId: personId });
  }
  var applied = _res372WriteRel(person, _res372TasteDeltas(verdict),
    memText, today);
  if (!applied) {
    var refunded = _res372Refund(costYuan,
      '试菜这件事没记下，' + _res372Money(costYuan) +
        '退回公司现金。', personId);
    rollback();
    return _res372Reject('state',
      '眼下记不下这段来往' +
        (refunded ? '，钱已经退回公司现金。' : '，过会儿再试。'),
      { personId: personId });
  }
  st.entries.unshift({
    id: 'res372-' + seq, docNo: docNo, kind: 'taste',
    personId: personId, name: person.name, storeName: all.storeName,
    dietThen: person.diet || '', priceThen: person.priceName || '',
    relationThen: person.relation || '',
    visitsThen: person.visitsPerMonth,
    verdict: verdict, text: memText,
    costYuan: costYuan, day: today, seqNo: seq, verified: true,
  });
  _res372Peek();
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('品牌营销中心', '街坊试菜',
        memText + '试菜小份花了公司现金' + _res372Money(costYuan) +
          '（单号 ' + docNo + '）。', '经营');
    }
  } catch (e) {}
  _res372Msg = '✓ ' + _res372Date(today) + '，' + memText +
    '试菜小份花了公司现金' + _res372Money(costYuan) + '（单号 ' +
    docNo + '），没动你个人账户；试完不保证这位多来，店里该来多少客还是多少客。';
  return {
    ok: true, docNo: docNo, personId: personId, name: person.name,
    storeName: all.storeName, verdict: verdict,
    verdictTxt: _res372Verdicts[verdict], costYuan: costYuan,
    dietThen: person.diet, priceThen: person.priceName,
    dateTxt: _res372Date(today), deltas: applied, msg: _res372Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function res372Act(act, arg) {
  if (act === 'taste') return res372Taste(arg);
  return _res372Reject('act', '这件事先不做，街坊的口味慢慢看。');
}

/* ---------- 卡片：街坊的口味变没变（只看不落键） ---------- */
function _res372WrapStyle() {
  return 'box-sizing:border-box;max-width:100%;overflow-wrap:anywhere;' +
    'word-break:break-word';
}
function _res372BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'box-sizing:border-box;max-width:100%;white-space:normal;' +
    'overflow-wrap:anywhere;word-break:break-word;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
    'color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _res372HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;' + _res372WrapStyle();
}
function _res372SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;' + _res372WrapStyle();
}
function _res372RowStyle() {
  return 'padding:8px 0;border-top:1px solid rgba(216,178,106,.28);' +
    _res372WrapStyle();
}
function res372CardHTML() {
  var view = res372View();
  var html = '<div class="res372-card" style="' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8;' + _res372WrapStyle() + '">';
  html += '<div style="' + _res372SubStyle() + '">' +
    '街坊眼下爱吃什么、对价格怎么看，摆在一处；请一位试一份新品小份，' +
    '听听合不合口味，过些日子再对照口味变没变。' +
    '一份小份' + _res372Money(view.tasteCostYuan) +
    '，花的是公司现金的小钱，不动你个人账户；一天请一位，同一位隔十四天再请。' +
    '</div>';
  if (_res372Msg) {
    html += '<div role="status" style="margin:6px 0;' + _res372WrapStyle() +
      '">' + _res372Esc(_res372Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;' + _res372WrapStyle() + '">' +
    _res372Esc(view.text) +
    '<span style="' + _res372SubStyle() + '">（' +
    _res372Esc(view.dateTxt) + '）</span></div>';
  html += '<div style="' + _res372HeadStyle() +
    '">♨ 街坊眼下爱吃什么</div>';
  html += '<div style="margin:4px 0;' + _res372WrapStyle() + '">' +
    _res372Esc(view.tasteSummary.text) + '</div>';
  if (view.known) {
    view.people.forEach(function (p) {
      html += '<div style="' + _res372RowStyle() + '">';
      html += '<div style="' + _res372WrapStyle() + '">' +
        '<span style="font-weight:700">' + _res372Esc(p.name) + '</span>' +
        ' <span style="' + _res372SubStyle() + '">' +
        _res372Esc([p.kindName, p.ageBand].filter(Boolean).join(' · ')) +
        '</span>' +
        (p.stageName
          ? ' <span>' + _res372Esc(p.stageMark) + ' ' +
            _res372Esc(p.stageName) + '</span>' : '') +
        '</div>';
      html += '<div style="' + _res372SubStyle() + ';padding:2px 0">♨ ' +
        _res372Esc(p.tasteTxt) + '　⌂ ' + _res372Esc(p.hauntTxt) + '</div>';
      html += '<div style="' + _res372SubStyle() + ';padding:2px 0">⚖ ' +
        _res372Esc(p.incomeTxt) + '　♥ ' + _res372Esc(p.changeTxt) + '</div>';
      html += '<button type="button" data-res372-taste="' +
        _res372Esc(p.personId) + '"' + (p.ready ? '' : ' disabled') +
        ' style="' + _res372BtnStyle(!p.ready) + '">☕ 请' +
        _res372Esc(p.name) + '试新品 ' +
        _res372Money(view.tasteCostYuan) + '</button>';
      html += '<div style="' + _res372SubStyle() + '">' +
        '一份小份端上桌，听听合不合口味。' +
        _res372Esc(p.readyTxt) + '。</div>';
      html += '</div>';
    });
  }
  html += '<div style="' + _res372HeadStyle() +
    '">◆ 最近活动、券、会员招呼到哪一步</div>';
  html += '<div style="' + _res372SubStyle() + ';padding:2px 0">' +
    _res372Esc(view.booksText) + '</div>';
  view.books.forEach(function (b) {
    html += '<div style="' + _res372SubStyle() + ';padding:2px 0">' +
      (b.present ? '● ' : '? ') + _res372Esc(b.text) + '</div>';
  });
  html += '<div style="' + _res372HeadStyle() +
    '">☰ 回看试菜，口味变没变</div>';
  html += '<div style="margin:4px 0;' + _res372WrapStyle() + '">' +
    _res372Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (h) {
    html += '<div style="' + _res372SubStyle() + ';padding:2px 0">' +
      _res372Esc(h.dateTxt) + '，' + _res372Esc(h.text) + '（' +
      _res372Money(h.costYuan) + '，单号 ' + _res372Esc(h.docNo) +
      '）' + _res372Esc(h.changeTxt) + '</div>';
  });
  html += '</div>';
  return html;
}
function res372Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _res372Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = res372CardHTML(); res372Bind(root); }
  };
  root.querySelectorAll('[data-res372-taste]').forEach(function (b) {
    if (b._res372Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._res372Bound = true;
    b.addEventListener('click', function () {
      var r = res372Taste(b.getAttribute('data-res372-taste'));
      done(r && r.msg);
    });
  });
}
/* 总部或品牌营销中心页挂载：整张卡摆到眼前，试完重画。 */
function res372Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) {
    return false;
  }
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.style.boxSizing = 'border-box';
  card.style.maxWidth = '100%';
  card.innerHTML = '<h4>街坊的口味变没变</h4><div id="res372Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#res372Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = res372CardHTML();
    res372Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 街坊的口味变没变结束 v3.72 ================= */
