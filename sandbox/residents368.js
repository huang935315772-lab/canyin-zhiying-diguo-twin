/* ================= 街坊一周的日子（sandbox/residents368.js）v3.68 =================
 * 居民线一步：店门口的街坊不是只在饭点露面的人。每位街坊
 * 一周里怎么过日子摆出来看——做什么营生、平日哪个时段多
 * 半在店附近、收入宽不宽裕、家里几口人、常去哪家店、爱
 * 吃什么口味。老板亲手请一位街坊到店里坐坐、聊聊近况，
 * 添一壶茶水一碟小菜，处得近些；近一个月请过几位、花了
 * 多少，回头摆出来对照。
 *   ① 人只读现账：认识的人那本账（social350People）认人
 *      与交情，店门口街坊册（popNearRosterOf）补收入档、
 *      一顿饭舍得花多少、一个月约来几回、今天的日程。
 *      两本账都守卫读取：读不到就明说街坊还没认全，某一
 *      项读不到就明说暂缺，绝不编人、绝不编数；
 *   ② 请街坊坐坐花的是店里的小钱（茶水小菜），只扣公司
 *      现金、只走一处出口（_residents368Pay，经公司总账
 *      留凭证），绝不动老板个人账户。一天请一位就够，同
 *      一位隔些日子再请，不天天刷；现金不够、账没对上，
 *      就婉拒，钱一分不动、什么都不记；
 *   ③ 对方怎么回应看性子与交情：外向的聊得热乎，内向的
 *      慢慢打开话匣子，节俭的会念叨别破费，交情深的说
 *      得掏心窝。同一副性子同一副交情，回应不变，不靠
 *      掷骰子。共同经历写回认识的人那本账（透传成家那
 *      步现成的写回出口，缺席时本卡自己写同一本账）；写
 *      不下就把钱退回公司现金，不留半截账；
 *   ④ 回看只读本卡这本小账：近一个月请过几位、请了几
 *      回、花了多少，再往前一个月对照着看。请街坊坐坐
 *      不给来客与营收添任何好处，店里该来多少客还是多
 *      少客，不另造一截好处。
 * 状态挂 GAME.state.cross.residents368（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看现状都不落键，第
 * 一次真请街坊坐坐才落键；旧档没有这一格照常打开。文案
 * 只写游戏世界里的事，日期一律年月日，按钮不小于 44px、
 * 带字带形，深玻璃面板浮在城市之上。
 * 集成（集成组）：
 *   - 拼入顺序：排在 pop-near-ops.js 与 social350.js 之
 *     后即可（两本账都守卫读取，未拼入也不报错：街坊还
 *     没认全明说，请街坊会被婉拒、零副作用）；若 marry364
 *     已在前面，记忆写回透传它的出口。拼版清单加本文件
 *     一块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 挂载：总部页 social350Mount 之后加
 *     residents368Mount(el, rerender) 一行（rerender 为整
 *     页重画回调，不给则卡内自重画）；或
 *     residents368CardHTML() 摆卡 + residents368Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 residents368Restore(存档里的
 *     cross.residents368，旧档传 undefined 清残留），与
 *     social350Restore 同处调用；只读看现状调
 *     residents368View()。动作入口：
 *     residents368Invite(personId) 请一位街坊到店里坐坐，
 *     或统一走 residents368Act('invite', personId)。
 * 函数名查重：residents368 / _residents368 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过）。 */
var _residents368Params = {
  inviteCostYuan: 60,     /* 请街坊坐坐的茶水小菜，公司现金出 */
  peopleCap: 6,           /* 卡上摆几位街坊，一类身份先摆一位 */
  cooldownDays: 14,       /* 同一位街坊隔这么久再请 */
  windowDays: 30,         /* 回看：近一个月对再往前一个月 */
  deltaCap: 8,            /* 单次任一维至多动八分 */
  memCap: 8,              /* 关系账里每人留最近八条共同经历 */
  histCap: 24,            /* 请街坊这些事留最近二十四条 */
  lastCap: 64,            /* 记着请过谁的日子至多这么多位 */
};
var _residents368Msg = '';

/* ---------- 小工具 ---------- */
function _residents368Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _residents368Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _residents368BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _residents368PidOk(id) {
  return typeof id === 'string' && /^soc[0-9a-f]{8}$/.test(id);
}
function _residents368Hash(str) {
  var h = 2166136261;
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _residents368Day() {
  try { var _d = +GAME.state.time.day; if (isFinite(_d) && _d >= 1 && _d <= 100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _residents368Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _residents368Money(yuan) {
  return '¥' + Math.round(yuan || 0).toLocaleString('zh-CN');
}
function _residents368Str(v, cap) {
  return typeof v === 'string' && v ? v.slice(0, cap || 80) : '';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _residents368HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.residents368 &&
      typeof GAME.state.cross.residents368 === 'object' &&
      !Array.isArray(GAME.state.cross.residents368));
  } catch (e) { return false; }
}
function _residents368Blank(today) {
  return { v: 1, seq: 0, startedDay: today, lastInviteDay: 0,
    lastInvite: {}, history: [],
    stats: { invites: 0, costTotal: 0 } };
}
/* 坏档清洗：原型键、认不出的人、未来日子、天文数、多余格
 * 子一律收回界内。只清洗已有状态，不给旧档添格。 */
function _residents368Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _residents368Day();
  var clampDay = function (v) {
    return Math.min(today, Math.round(_residents368Num(v, 0, 100000, 0)));
  };
  st.v = 1;
  st.seq = Math.round(_residents368Num(st.seq, 0, 1000000, 0));
  st.startedDay = clampDay(st.startedDay);
  st.lastInviteDay = clampDay(st.lastInviteDay);
  var rawLast = (st.lastInvite && typeof st.lastInvite === 'object' &&
    !Array.isArray(st.lastInvite)) ? st.lastInvite : {};
  var lastList = [];
  Object.keys(rawLast).slice(0, 1200).forEach(function (k) {
    if (!_residents368PidOk(k)) return;
    var d = clampDay(rawLast[k]);
    if (d > 0) lastList.push({ id: k, day: d });
  });
  lastList.sort(function (a, b) { return b.day - a.day; });
  var last = {};
  lastList.slice(0, _residents368Params.lastCap).forEach(function (x) {
    last[x.id] = x.day;
  });
  st.lastInvite = last;
  st.history = (Array.isArray(st.history) ? st.history : [])
    .filter(function (x) {
      return x && typeof x === 'object' && x.text &&
        _residents368PidOk(x.personId);
    })
    .slice(0, _residents368Params.histCap)
    .map(function (x) {
      return { day: clampDay(x.day),
        personId: x.personId,
        name: String(x.name || '').slice(0, 40),
        storeName: String(x.storeName || '').slice(0, 60),
        warmth: ['warm', 'plain', 'quiet'].indexOf(x.warmth) >= 0
          ? x.warmth : 'plain',
        text: String(x.text).slice(0, 300),
        costYuan: Math.round(_residents368Num(x.costYuan, 0, 100000, 0)) };
    });
  var stats = (st.stats && typeof st.stats === 'object' &&
    !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    invites: Math.round(_residents368Num(stats.invites, 0, 100000, 0)),
    costTotal: Math.round(_residents368Num(stats.costTotal, 0, 100000000, 0)),
  };
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'startedDay', 'lastInviteDay', 'lastInvite',
      'history', 'stats'].indexOf(k) < 0) {
      delete st[k];
    }
  });
  return st;
}
function _residents368Peek() {
  if (!_residents368HasState()) return null;
  try { return _residents368Clean(JSON.parse(JSON.stringify(GAME.state.cross.residents368))); }
  catch (e) { return null; }
}
function _residents368Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_residents368HasState()) {
    GAME.state.cross.residents368 = _residents368Blank(_residents368Day());
  }
  return _residents368Clean(GAME.state.cross.residents368);
}
/* 读档后以存档为准：传存档里的 residents368，旧档传
 * undefined 删掉残留，不串档。 */
function residents368Restore(saved) {
  if (arguments.length === 0) return _residents368Peek();
  _residents368Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.residents368 =
      _residents368Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.residents368;
  }
  return _residents368Peek();
}

/* ---------- 街坊现账：认识的人认人，街坊册补日子 ---------- */
var _residents368HouseholdCount = {
  '三口之家': 3, '四口之家': 4, '小两口': 2, '老两口': 2,
  '单身独住': 1, '独住': 1,
};
function _residents368RosterByName(storeId, today) {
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
/* 一位街坊一周的日子：每一项都认现账，认不到明说暂缺 */
function _residents368PersonView(p, r, storeName, st, today) {
  var job = _residents368Str(p.job, 40) || _residents368Str(r && r.job, 40);
  var slot = _residents368Str(p.slot, 40) || _residents368Str(r && r.slot, 40);
  var workTxt;
  if (job && slot) {
    workTxt = '营生是' + job + '，平日' + slot + '多半在店附近。';
  } else if (job) {
    workTxt = '营生是' + job + '，平日哪个时段在店附近暂缺，还没聊起过。';
  } else if (slot) {
    workTxt = '平日' + slot + '多半在店附近，营生暂缺，还没聊起过。';
  } else {
    workTxt = '营生与平日时段暂缺，还没聊起过。';
  }
  var todayPlan = _residents368Str(p.todayPlan, 160) ||
    _residents368Str(r && r.todayPlan, 160);
  var weekTxt = slot
    ? '一周里常在' + slot + '露面。' +
      (todayPlan ? '今天' + todayPlan + '。' : '今天怎么过暂缺。')
    : '一周里常在哪个时段露面暂缺。' +
      (todayPlan ? '今天' + todayPlan + '。' : '');
  var incomeName = _residents368Str(p.incomeName, 20) ||
    _residents368Str(r && r.incomeName, 20);
  var spendPerMeal = (typeof p.spendPerMeal === 'number' && isFinite(p.spendPerMeal))
    ? p.spendPerMeal
    : (r && typeof r.spendPerMeal === 'number' && isFinite(r.spendPerMeal)
      ? r.spendPerMeal : null);
  var incomeTxt = incomeName
    ? incomeName + (spendPerMeal != null
      ? '，一顿饭舍得花约' + _residents368Money(spendPerMeal) + '。' : '。')
    : '收入档暂缺，还没聊起过，不编数。';
  var family = _residents368Str(p.family, 30) ||
    _residents368Str(r && r.family, 30);
  var count = _residents368HouseholdCount[family] || null;
  var householdTxt = !family
    ? '家里几口人暂缺，还没聊起过。'
    : count
      ? '家里' + count + '口人（' + family + '）。'
      : family + '，家里到底几口还没聊清。';
  var relation = _residents368Str(p.relation, 20) ||
    _residents368Str(r && r.relation, 20);
  var visits = (typeof p.visitsPerMonth === 'number' && isFinite(p.visitsPerMonth))
    ? p.visitsPerMonth
    : (r && typeof r.visitsPerMonth === 'number' && isFinite(r.visitsPerMonth)
      ? r.visitsPerMonth : null);
  var hauntTxt;
  if (!relation) {
    hauntTxt = '常去哪家店暂缺，还没看出来。';
  } else if (relation === '还没进过门') {
    hauntTxt = '还没进过' + storeName + '的门，路过时多半看两眼。';
  } else {
    hauntTxt = '是' + storeName + '的' + relation +
      (visits != null && visits > 0
        ? '，一个月约来' + Math.round(visits) + '回。' : '。');
  }
  var diet = _residents368Str(p.diet, 30) || _residents368Str(r && r.diet, 30);
  var priceName = _residents368Str(p.priceName, 20) ||
    _residents368Str(r && r.priceName, 20);
  var tasteTxt = diet
    ? '爱吃' + diet + (priceName ? '，' + priceName + '。' : '。')
    : '爱吃什么口味暂缺，还没聊起过。';
  var lastDay = st && st.lastInvite ? (st.lastInvite[p.personId] || 0) : 0;
  var readyDay = lastDay ? lastDay + _residents368Params.cooldownDays : 0;
  var sameDay = !!(st && st.lastInviteDay === today);
  var ready = !sameDay && readyDay <= today;
  var per = (p.persona && typeof p.persona === 'object') ? p.persona : {};
  return {
    personId: p.personId, name: _residents368Str(p.name, 40),
    kindId: p.kindId || null, kindName: _residents368Str(p.kindName, 20),
    job: job, ageBand: _residents368Str(p.ageBand, 20),
    stageName: _residents368Str(p.stageName, 20),
    stageMark: _residents368Str(p.stageMark, 4),
    persona: {
      social: _residents368Str(per.social, 10),
      temper: _residents368Str(per.temper, 10),
      spend: _residents368Str(per.spend, 10),
      mood: _residents368Str(per.mood, 40),
    },
    rel: (p.rel && typeof p.rel === 'object') ? {
      familiar: _residents368Num(p.rel.familiar, 0, 100, 0),
      trust: _residents368Num(p.rel.trust, 0, 100, 0),
      intimate: _residents368Num(p.rel.intimate, 0, 100, 0),
      liking: _residents368Num(p.rel.liking, 0, 100, 0),
      conflict: _residents368Num(p.rel.conflict, 0, 100, 0),
    } : { familiar: 0, trust: 0, intimate: 0, liking: 0, conflict: 0 },
    workTxt: workTxt, weekTxt: weekTxt,
    incomeName: incomeName || null, incomeTxt: incomeTxt,
    householdCount: count, householdTxt: householdTxt,
    hauntTxt: hauntTxt, tasteTxt: tasteTxt,
    lastInviteTxt: lastDay ? _residents368Date(lastDay) : '',
    ready: ready,
    readyTxt: sameDay ? '今天已经请过一位街坊了'
      : readyDay > today
        ? _residents368Date(readyDay) + '之后再请这位'
        : '今天就可以请',
  };
}
/* 全部认得的街坊（只看不落键）：账读不到明说还没认全 */
function _residents368All(today, st) {
  var view = null;
  try {
    if (typeof social350People === 'function') view = social350People();
  } catch (e) { view = null; }
  if (!view || !view.known || !Array.isArray(view.people) ||
      !view.people.length) {
    return { known: false, storeId: null, storeName: '', people: [],
      text: (view && _residents368Str(view.text, 200)) ||
        '店门口的街坊还没认全，先在店里多露露面，过些日子再来看看。' };
  }
  var storeName = _residents368Str(view.storeName, 60) || '店里';
  var roster = _residents368RosterByName(view.storeId, today);
  var people = [];
  var seen = {};
  view.people.forEach(function (p) {
    if (!p || !_residents368PidOk(p.personId) || seen[p.personId]) return;
    if (!_residents368Str(p.name, 40)) return;
    seen[p.personId] = true;
    people.push(_residents368PersonView(p, roster[p.name] || null,
      storeName, st, today));
  });
  if (!people.length) {
    return { known: false, storeId: view.storeId || null,
      storeName: storeName, people: [],
      text: storeName + '门口的街坊还没认全，先在店里多露露面，过些日子再来看看。' };
  }
  return { known: true, storeId: view.storeId || null,
    storeName: storeName, people: people,
    text: storeName + '门口认得' + people.length +
      '位街坊，卡上先摆几位，一周的日子慢慢看。' };
}
/* 卡上摆几位：一类身份先摆一位，余下按认得的顺序补 */
function _residents368Shown(people) {
  var shown = [];
  var kinds = {};
  people.forEach(function (p) {
    if (shown.length >= _residents368Params.peopleCap) return;
    var k = p.kindId || p.kindName || p.personId;
    if (kinds[k]) return;
    kinds[k] = true;
    shown.push(p);
  });
  people.forEach(function (p) {
    if (shown.length >= _residents368Params.peopleCap) return;
    if (shown.indexOf(p) < 0) shown.push(p);
  });
  return shown;
}

/* ---------- 回看：近一个月请过几位、花了多少 ---------- */
function _residents368ReviewView(st, today) {
  var windowDays = _residents368Params.windowDays;
  var bucket = function (fromDay, toDay) {
    var out = { times: 0, people: 0, costYuan: 0 };
    if (!st) return out;
    var ids = {};
    st.history.forEach(function (h) {
      if (h.day <= fromDay || h.day > toDay) return;
      out.times += 1;
      out.costYuan += h.costYuan;
      if (!ids[h.personId]) { ids[h.personId] = true; out.people += 1; }
    });
    return out;
  };
  var recent = bucket(today - windowDays, today);
  var earlier = bucket(today - windowDays * 2, today - windowDays);
  var text = recent.times
    ? '近一个月请过' + recent.people + '位街坊到店里坐坐，共' +
      recent.times + '回，茶水小菜花了' +
      _residents368Money(recent.costYuan) + '；再往前一个月请过' +
      earlier.people + '位、共' + earlier.times + '回，花了' +
      _residents368Money(earlier.costYuan) + '。'
    : '近一个月还没请街坊到店里坐坐；再往前一个月请过' +
      earlier.people + '位、共' + earlier.times + '回，花了' +
      _residents368Money(earlier.costYuan) +
      '。请谁坐坐，全凭老板自己，不请也不耽误开店。';
  return { recent: recent, earlier: earlier, text: text };
}

/* ---------- 只读现状 ---------- */
function residents368View() {
  var today = _residents368Day();
  var st = _residents368Peek();
  var all = _residents368All(today, st);
  return {
    known: all.known,
    dateTxt: _residents368Date(today),
    storeId: all.storeId,
    storeName: all.storeName,
    knownCount: all.people.length,
    people: _residents368Shown(all.people),
    inviteCostYuan: _residents368Params.inviteCostYuan,
    cooldownDays: _residents368Params.cooldownDays,
    review: _residents368ReviewView(st, today),
    history: st ? st.history.map(function (h) {
      return { day: h.day, dateTxt: _residents368Date(h.day),
        personId: h.personId, name: h.name, storeName: h.storeName,
        warmth: h.warmth, text: h.text, costYuan: h.costYuan };
    }) : [],
    text: all.text,
  };
}

/* ---------- 公司现金一处出口：茶水小菜从这里出 ---------- */
function _residents368Cash() {
  try {
    var cash = GAME.state.money.cash;
    return (typeof cash === 'number' && isFinite(cash)) ? cash : null;
  } catch (e) { return null; }
}
function _residents368SpendReady() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME && GAME.mut &&
      GAME.mut.money && typeof GAME.mut.money.spend === 'function');
  } catch (e) { return false; }
}
function _residents368Pay(costYuan, why, personId) {
  try {
    return !!GAME.mut.money.spend(costYuan, why,
      { acct: 'misc', bizRef: { type: 'residents368', id: personId },
        memo: why });
  } catch (e) { return false; }
}
function _residents368Refund(costYuan, why, personId) {
  try {
    return !!(GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(costYuan, why,
        { acct: 'misc', bizRef: { type: 'residents368', id: personId },
          memo: why }));
  } catch (e) { return false; }
}

/* ---------- 记忆写回认识的人那本账：守卫透传 ---------- */
function _residents368WriteReady() {
  return typeof _mar364WriteRel === 'function' ||
    typeof _soc350Ensure === 'function';
}
function _residents368WriteRel(person, deltas, memText, today) {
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
    var want = Math.max(-_residents368Params.deltaCap,
      Math.min(_residents368Params.deltaCap, deltas[k] || 0));
    var next = Math.max(0, Math.min(100,
      _residents368Num(entry[k], 0, 100, 0) + want));
    applied[k] = next - _residents368Num(entry[k], 0, 100, 0);
    entry[k] = next;
  });
  if (!entry.metDay) entry.metDay = today;
  if (memText) {
    entry.mem.unshift({ day: today, text: memText });
    if (entry.mem.length > _residents368Params.memCap) {
      entry.mem.length = _residents368Params.memCap;
    }
  }
  return applied;
}

/* ---------- 请一位街坊到店里坐坐 ---------- */
/* 回应的热乎程度：交情打底，性子各推一把。同一副交情同
 * 一副性子，回应不变，不靠掷骰子。 */
function _residents368Warmth(person) {
  var rel = person.rel || {};
  var per = person.persona || {};
  var score = (rel.liking || 0) * 0.3 + (rel.trust || 0) * 0.25 +
    (rel.familiar || 0) * 0.3 + (rel.intimate || 0) * 0.15 -
    (rel.conflict || 0) * 0.5;
  if (per.social === '外向') score += 6;
  else if (per.social === '内向') score -= 4;
  if (per.temper === '感性') score += 2;
  if (/疲惫|装着事/.test(String(per.mood || ''))) score -= 4;
  /* 每个人心里都有一点自己的掂量，只跟这个人有关 */
  score += (_residents368Hash(person.personId + '|invite') % 5) - 2;
  return score >= 55 ? 'warm' : score >= 38 ? 'plain' : 'quiet';
}
function _residents368InviteText(person, storeName, warmth) {
  var name = person.name;
  var base = '请' + name + '到' + storeName +
    '坐了坐，添了茶水小菜，聊了聊近况';
  var tail;
  if (warmth === 'warm') {
    tail = '，' + name + '说得掏心窝，临走还约着下回带家人来尝尝。';
  } else if (warmth === 'quiet') {
    tail = '，' + name + '话不多，坐了一会儿就起身告辞，' +
      '说改天再来。';
  } else {
    tail = '，' + name + '说起家里和营生的事，坐得踏实。';
  }
  if (person.persona && person.persona.spend === '节俭') {
    tail += name + '是节俭的人，临走还念叨下次别这么破费。';
  }
  return base + tail;
}
function _residents368InviteDeltas(person, warmth) {
  var d = warmth === 'warm'
    ? { familiar: 4, trust: 2, intimate: 1, liking: 4, conflict: -1 }
    : warmth === 'quiet'
      ? { familiar: 2, trust: 0, intimate: 0, liking: 1, conflict: 0 }
      : { familiar: 3, trust: 1, intimate: 1, liking: 2, conflict: -1 };
  if (person.persona && person.persona.spend === '节俭' && d.liking > 1) {
    d.liking -= 1; /* 节俭的人受了请，心里记着，嘴上克制 */
  }
  return d;
}
function residents368Invite(personId) {
  if (_residents368BadId(personId) || !_residents368PidOk(personId)) {
    return { ok: false, reason: 'person',
      msg: '没认出这是哪位街坊，先看看卡上摆着的几位再定。' };
  }
  var today = _residents368Day();
  var st0 = _residents368Peek();
  var all = _residents368All(today, st0);
  if (!all.known) {
    return { ok: false, reason: 'unknown', msg: all.text };
  }
  var person = null;
  all.people.forEach(function (p) {
    if (p.personId === personId) person = p;
  });
  if (!person) {
    return { ok: false, reason: 'person',
      msg: '没认出这是哪位街坊，先看看卡上摆着的几位再定。' };
  }
  if (st0 && st0.lastInviteDay === today) {
    return { ok: false, reason: 'sameDay',
      msg: '今天已经请过一位街坊到店里坐坐了，一天一位就够，' +
        '明天再请' + person.name + '。' };
  }
  var lastDay = st0 && st0.lastInvite ? (st0.lastInvite[personId] || 0) : 0;
  if (lastDay && lastDay + _residents368Params.cooldownDays > today) {
    return { ok: false, reason: 'cooldown',
      msg: person.name + '刚在' + _residents368Date(lastDay) +
        '来店里坐过，' +
        _residents368Date(lastDay + _residents368Params.cooldownDays) +
        '之后再请这位，换一位街坊也好。' };
  }
  var costYuan = _residents368Params.inviteCostYuan;
  var cash = _residents368Cash();
  if (cash == null || !_residents368SpendReady()) {
    return { ok: false, reason: 'cash',
      msg: '公司现金的账还没对上，先不请客，钱一分没动。' };
  }
  if (cash < costYuan) {
    return { ok: false, reason: 'balance',
      msg: '公司现金只剩' + _residents368Money(Math.max(0, cash)) +
        '，不够茶水小菜的' + _residents368Money(costYuan) +
        '，还差' + _residents368Money(costYuan - Math.max(0, cash)) +
        '；先把店里的钱备足再说。' };
  }
  if (!_residents368WriteReady()) {
    return { ok: false, reason: 'state',
      msg: '眼下记不下这段来往，先不请客，钱一分没动。' };
  }
  var warmth = _residents368Warmth(person);
  var memText = _residents368InviteText(person, all.storeName, warmth);
  var hadKey = _residents368HasState();
  var st = _residents368Ensure();
  if (!st) {
    return { ok: false, reason: 'state',
      msg: '眼下记不下这段来往，先不请客，钱一分没动。' };
  }
  var rollback = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.residents368; } catch (e) {}
    }
  };
  var why = '请街坊' + person.name + '到' + all.storeName +
    '坐坐聊聊近况，茶水小菜' + _residents368Money(costYuan) +
    '，从公司现金出。';
  if (!_residents368Pay(costYuan, why, personId)) {
    rollback();
    return { ok: false, reason: 'cash',
      msg: '公司现金这笔钱划不出去，先不请客，钱一分没动。' };
  }
  var applied = _residents368WriteRel(person,
    _residents368InviteDeltas(person, warmth), memText, today);
  if (!applied) {
    var refunded = _residents368Refund(costYuan,
      '请街坊' + person.name + '坐坐这件事没记下，' +
        _residents368Money(costYuan) + '退回公司现金。', personId);
    rollback();
    return { ok: false, reason: 'state',
      msg: '眼下记不下这段来往' +
        (refunded ? '，钱已经退回公司现金。' : '，过会儿再试。') };
  }
  st.seq += 1;
  st.lastInviteDay = today;
  st.lastInvite[personId] = today;
  st.stats.invites += 1;
  st.stats.costTotal += costYuan;
  st.history.unshift({ day: today, personId: personId,
    name: person.name, storeName: all.storeName, warmth: warmth,
    text: memText, costYuan: costYuan });
  if (st.history.length > _residents368Params.histCap) {
    st.history.length = _residents368Params.histCap;
  }
  return { ok: true, warmth: warmth, costYuan: costYuan,
    dateTxt: _residents368Date(today), personId: personId,
    name: person.name, storeName: all.storeName, deltas: applied,
    msg: _residents368Date(today) + '，' + memText +
      '茶水小菜花了公司现金' + _residents368Money(costYuan) +
      '，没动你个人账户。' };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function residents368Act(act, arg) {
  if (act === 'invite') return residents368Invite(arg);
  return { ok: false, reason: 'act', msg: '这件事先不做，街坊的日子慢慢看。' };
}

/* ---------- 卡片：街坊一周的日子（只看不落键） ---------- */
function _residents368BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
    'color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _residents368HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E';
}
function _residents368SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC';
}
function residents368CardHTML() {
  var view = residents368View();
  var html = '<div class="residents368-card" style="' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _residents368SubStyle() + '">' +
    '店门口的街坊，一周里各有各的日子；请谁到店里坐坐聊聊近况，' +
    '全凭老板自己，不请也不耽误开店。' + '</div>';
  if (_residents368Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _residents368Esc(_residents368Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _residents368Esc(view.text) +
    '<span style="' + _residents368SubStyle() + '">（' +
    _residents368Esc(view.dateTxt) + '）</span></div>';
  if (view.known) {
    html += '<div style="' + _residents368HeadStyle() +
      '">☀ 几位街坊一周的日子</div>';
    view.people.forEach(function (p) {
      html += '<div style="border-top:1px solid rgba(216,178,106,.25);' +
        'padding:8px 0">';
      html += '<div><span style="font-weight:700">' +
        _residents368Esc(p.name) + '</span>' +
        ' <span style="' + _residents368SubStyle() + '">' +
        _residents368Esc([p.kindName, p.ageBand].filter(Boolean).join(' · ')) +
        '</span>' +
        (p.stageName
          ? ' <span>' + _residents368Esc(p.stageMark) + ' ' +
            _residents368Esc(p.stageName) + '</span>' : '') +
        '</div>';
      html += '<div style="' + _residents368SubStyle() + ';padding:2px 0">' +
        '☀ ' + _residents368Esc(p.workTxt) + _residents368Esc(p.weekTxt) +
        '</div>';
      html += '<div style="' + _residents368SubStyle() + ';padding:2px 0">' +
        '⌂ ' + _residents368Esc(p.householdTxt) +
        '　⚖ ' + _residents368Esc(p.incomeTxt) + '</div>';
      html += '<div style="' + _residents368SubStyle() + ';padding:2px 0">' +
        '♨ ' + _residents368Esc(p.hauntTxt) +
        '　♥ ' + _residents368Esc(p.tasteTxt) + '</div>';
      html += '<button type="button" data-residents368-invite="' +
        _residents368Esc(p.personId) + '"' +
        (p.ready ? '' : ' disabled') +
        ' style="' + _residents368BtnStyle(!p.ready) + '">☕ 请' +
        _residents368Esc(p.name) + '到店里坐坐 ' +
        _residents368Money(view.inviteCostYuan) + '</button>';
      html += '<div style="' + _residents368SubStyle() + '">' +
        '添一壶茶水一碟小菜，聊聊近况，花的是公司现金的小钱，' +
        '不动你个人账户。' + _residents368Esc(p.readyTxt) + '。</div>';
      html += '</div>';
    });
  }
  html += '<div style="' + _residents368HeadStyle() +
    '">☰ 近一个月请街坊</div>';
  html += '<div style="margin:4px 0">' +
    _residents368Esc(view.review.text) + '</div>';
  if (view.history.length) {
    view.history.slice(0, 6).forEach(function (h) {
      html += '<div style="' + _residents368SubStyle() + ';padding:2px 0">' +
        _residents368Esc(h.dateTxt) + '，' + _residents368Esc(h.text) +
        '（' + _residents368Money(h.costYuan) + '）</div>';
    });
  }
  html += '</div>';
  return html;
}
function residents368Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _residents368Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) {
      root.innerHTML = residents368CardHTML();
      residents368Bind(root);
    }
  };
  root.querySelectorAll('[data-residents368-invite]').forEach(function (b) {
    if (b._residents368Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._residents368Bound = true;
    b.addEventListener('click', function () {
      var r = residents368Invite(b.getAttribute('data-residents368-invite'));
      done(r && r.msg);
    });
  });
}
/* 总部页挂载：整张卡摆到眼前，请完街坊重画。 */
function residents368Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) {
    return false;
  }
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>街坊一周的日子</h4><div id="residents368Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#residents368Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = residents368CardHTML();
    residents368Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 街坊一周的日子结束 v3.68 ================= */
