/* ================= 心里有个人（sandbox/romance356.js）v3.56 =================
 * 社交恋爱第一步（辅线）：老板也是住在城里的人。认识的人
 * （v3.50）里处成了朋友、彼此亲近的成年街坊，可以把心意
 * 说出口；对方按自己的性子与你们的交情，答应、婉拒，或
 * 说再相处看看。答应了就在一起：约会去咖啡馆、公园、电
 * 影院或小馆子，花老板个人账户的钱；处不下去也可以和平
 * 分开。这条线走不走全凭老板自己，不走，店照样开、生意
 * 照样做，不欠谁一个交代。
 *   ① 人只读 social350People() 的现成名单与关系账，读不到
 *      就明说身边的人还没认全，绝不编人。家里已有伴侣的
 *      街坊不打扰；还没成年的不谈这个；
 *   ② 表达心意要先处成朋友、好感与亲密都够、芥蒂不大。
 *      没到那一步、自己已有伴侣、对方婉拒后还在冷静期里，
 *      一律说清缘由、什么都不记、什么都不扣；
 *   ③ 对方的答复由交情与性子定，同一副交情同一副性子，
 *      答复不会变来变去。婉拒不伤和气：芥蒂不添、朋友照
 *      做，只是过些日子再说；再相处看看的，冷静期短些；
 *   ④ 约会一天一次，选一处地方去，花个人账户的钱，绝不
 *      动公司现金，钱不够就明说差多少、先去公园走走也行。
 *      关系五维写回 v3.50 那本账，单次增减封顶，共同经历
 *      一条条记下。恋爱不改任何经营账：来客、营收、门店
 *      一分不受影响，不另设什么来客加成。
 * 状态挂 GAME.state.cross.romance356（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看人、看卡都不落键，第一次真
 * 把心意说出口才落键；旧档没有这一格照常打开。开局零变
 * 化。文案只写游戏世界里的事，日期一律年月日，按钮不小
 * 于 44px、带字带形。
 * 集成（集成组）：
 *   - 拼入顺序：排在 social350.js 之后（人物、关系账、个
 *      人账户都守卫读取，未拼入也不报错：人认不全明说，
 *      约会花钱会被婉拒、公园散步照常）；拼版清单加本
 *      文件一块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 挂载：创始人私人生活页 romance356Mount(el, rerender)
 *      一行，紧挨 social351Mount 之后（rerender 为整页重画
 *      回调，不给则卡内自重画）；或 romance356CardHTML()
 *      摆卡 + romance356Bind(root, rerender) 绑按钮；
 *   - 读档后调 romance356Restore(存档里的 cross.romance356，
 *      旧档传 undefined 清残留），与 social350Restore 同处
 *      调用；只读看现状调 romance356View()。动作入口：
 *      romance356Confess(personId) 表达心意、
 *      romance356Date(placeId) 与伴侣约会、
 *      romance356BreakUp() 和平分手。
 * 函数名查重：romance356 / _rom356 前缀在 sandbox 内无重
 * 名（2026-12-16 grep 核过）。 */
var _rom356Params = {
  likeMin: 55,          /* 好感够到这份上，才谈得上说出口 */
  intimateMin: 35,      /* 亲密够到这份上，才谈得上说出口 */
  trustMin: 40,         /* 信任够到这份上，才谈得上说出口 */
  conflictMax: 30,      /* 芥蒂到这个份上，先把话说开再谈别的 */
  acceptScore: 62,      /* 对方点头的心意线（界面不说数） */
  waitScore: 50,        /* 对方说再相处看看的心意线 */
  declineCooldownDays: 30, /* 被婉拒后冷静这么久，不天天追问 */
  waitCooldownDays: 14,    /* 再相处看看，过这么久再提 */
  breakCooldownDays: 30,   /* 刚分开，过这么久再对同一人提 */
  deltaCap: 8,          /* 单次任一维至多动八分 */
  memCap: 8,            /* 关系账里每人留最近八条共同经历 */
  histCap: 12,          /* 心里这些事留最近十二条 */
  cooldownCap: 64,      /* 冷静期至多记这么多人 */
};
var _rom356Places = [
  { id: 'cafe', name: '街角咖啡馆', mark: '☕', costYuan: 98,
    when: '靠窗坐下，咖啡慢慢喝，话慢慢说',
    fit: ['读书', '喝茶', '听老歌'] },
  { id: 'park', name: '社区公园', mark: '♧', costYuan: 0,
    when: '沿着湖边散步，不花钱，就是陪着走走',
    fit: ['晨跑', '骑行', '种花草', '钓鱼'] },
  { id: 'cinema', name: '电影院', mark: '▣', costYuan: 128,
    when: '挑一部都想看的片子，爆米花也来一份',
    fit: ['看电影', '摄影'] },
  { id: 'dinner', name: '小馆子晚餐', mark: '♨', costYuan: 238,
    when: '找家口碑好的小馆子，好好吃一顿',
    fit: ['探店吃新馆子', '在家烘焙', '逛菜市场'] },
];
/* 家里已有伴侣的街坊：不打扰人家过日子 */
var _rom356PartneredFamilies = ['小两口', '三口之家', '四口之家', '老两口'];
var _rom356Msg = '';
var _rom356ConfirmBreak = false; /* 分手先问一句，只记在眼前 */

/* ---------- 小工具 ---------- */
function _rom356Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _rom356Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _rom356BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _rom356PidOk(id) {
  return typeof id === 'string' && /^soc[0-9a-f]{8}$/.test(id);
}
function _rom356Hash(str) {
  var h = 2166136261;
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _rom356Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _rom356Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _rom356Money(yuan) {
  return '¥' + Math.round(yuan || 0).toLocaleString('zh-CN');
}
function _rom356PlaceOf(placeId) {
  var found = null;
  _rom356Places.forEach(function (p) { if (p.id === placeId) found = p; });
  return found;
}
/* 成没成年看名册上的年岁段：认不出年岁就不谈这个 */
function _rom356AdultOf(person) {
  var m = /(\d+)\s*[–—-]\s*(\d+)\s*岁/.exec(String((person && person.ageBand) || ''));
  if (m) return +m[1] >= 18;
  m = /(\d+)\s*岁以上/.exec(String((person && person.ageBand) || ''));
  if (m) return +m[1] >= 18;
  return false;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _rom356HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.romance356 && typeof GAME.state.cross.romance356 === 'object' &&
      !Array.isArray(GAME.state.cross.romance356));
  } catch (e) { return false; }
}
function _rom356Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, partner: null, cooldowns: {},
    history: [], stats: { confesses: 0, accepted: 0, declined: 0, waited: 0,
      dates: 0, breakups: 0, costTotal: 0 } };
}
/* 坏档清洗：原型键、认不出的人、未来日子、天文数、多余格
 * 子一律收回界内。只清洗已有状态，不给旧档添格。 */
function _rom356Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _rom356Day();
  var clampDay = function (v) {
    return Math.min(today, Math.round(_rom356Num(v, 0, 100000, 0)));
  };
  st.v = 1;
  st.seq = Math.round(_rom356Num(st.seq, 0, 1000000, 0));
  st.engagedDay = clampDay(st.engagedDay);
  var p = st.partner;
  if (p && typeof p === 'object' && !Array.isArray(p) && _rom356PidOk(p.personId) &&
      typeof p.name === 'string' && p.name) {
    st.partner = {
      personId: p.personId, name: String(p.name).slice(0, 40),
      sinceDay: clampDay(p.sinceDay),
      dates: Math.round(_rom356Num(p.dates, 0, 100000, 0)),
      lastDateDay: clampDay(p.lastDateDay),
    };
  } else {
    st.partner = null;
  }
  var cd = {};
  var rawCd = (st.cooldowns && typeof st.cooldowns === 'object' &&
    !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawCd).slice(0, 1200).forEach(function (k) {
    if (_rom356BadId(k) || !_rom356PidOk(k)) return;
    if (st.partner && st.partner.personId === k) return; /* 在一起的人不记冷静期 */
    /* 冷静期可以记到往后，但不许记到天边去 */
    var until = Math.round(_rom356Num(rawCd[k], 0, today + 90, 0));
    if (until > today) cd[k] = until;
  });
  var cdKeys = Object.keys(cd).sort(function (a, b) { return cd[b] - cd[a]; });
  var cdTrim = {};
  cdKeys.slice(0, _rom356Params.cooldownCap).forEach(function (k) { cdTrim[k] = cd[k]; });
  st.cooldowns = cdTrim;
  st.history = (Array.isArray(st.history) ? st.history : [])
    .filter(function (x) {
      return x && typeof x === 'object' && x.text &&
        ['accept', 'decline', 'wait', 'date', 'breakup'].indexOf(x.kind) >= 0;
    })
    .slice(0, _rom356Params.histCap)
    .map(function (x) {
      return { day: clampDay(x.day),
        personId: _rom356PidOk(x.personId) ? x.personId : '',
        name: String(x.name || '').slice(0, 40),
        kind: x.kind, text: String(x.text).slice(0, 300) };
    });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats))
    ? st.stats : {};
  st.stats = {
    confesses: Math.round(_rom356Num(stats.confesses, 0, 100000, 0)),
    accepted: Math.round(_rom356Num(stats.accepted, 0, 100000, 0)),
    declined: Math.round(_rom356Num(stats.declined, 0, 100000, 0)),
    waited: Math.round(_rom356Num(stats.waited, 0, 100000, 0)),
    dates: Math.round(_rom356Num(stats.dates, 0, 100000, 0)),
    breakups: Math.round(_rom356Num(stats.breakups, 0, 100000, 0)),
    costTotal: Math.round(_rom356Num(stats.costTotal, 0, 100000000, 0)),
  };
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'partner', 'cooldowns', 'history', 'stats']
        .indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _rom356Peek() {
  if (!_rom356HasState()) return null;
  try { return _rom356Clean(GAME.state.cross.romance356); } catch (e) { return null; }
}
function _rom356Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_rom356HasState()) GAME.state.cross.romance356 = _rom356Blank(_rom356Day());
  return _rom356Clean(GAME.state.cross.romance356);
}
/* 读档后以存档为准：传存档里的 romance356，旧档传
 * undefined 删掉残留，不串档。 */
function romance356Restore(saved) {
  if (arguments.length === 0) return _rom356Peek();
  _rom356Msg = ''; _rom356ConfirmBreak = false;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.romance356 = _rom356Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.romance356;
  }
  return _rom356Peek();
}

/* ---------- 人与交情：只读认识的人那本账 ---------- */
function _rom356People() {
  var view = null;
  try {
    if (typeof social350People === 'function') view = social350People();
  } catch (e) { view = null; }
  if (!view || !view.known || !Array.isArray(view.people) || !view.people.length) {
    return { known: false, people: [],
      text: (view && view.text) ? view.text
        : '身边的人还没认全，先在店里多露露面，过些日子再来看看。' };
  }
  return { known: true, people: view.people, text: view.text || '' };
}
function _rom356PersonById(personId) {
  if (_rom356BadId(personId) || typeof personId !== 'string') return null;
  var got = _rom356People();
  if (!got.known) return null;
  for (var i = 0; i < got.people.length; i++) {
    if (got.people[i].personId === personId) return got.people[i];
  }
  return null;
}
/* 眼下能不能把心意说出口，说清缘由；只看不落键 */
function _rom356Eligibility(person, st, today) {
  var no = function (reason, text) {
    return { can: false, reason: reason, text: text };
  };
  if (!person) return no('person', '没认出这是谁，先看看身边认得的人再定。');
  if (!_rom356AdultOf(person)) {
    return no('age', person.name + '的年岁还没聊清，这个话题先不提。');
  }
  if (_rom356PartneredFamilies.indexOf(String(person.family || '')) >= 0) {
    return no('partnered', person.name + '家里已经有伴儿了，日子过得安稳，不打扰人家。');
  }
  if (st && st.partner) {
    if (st.partner.personId === person.personId) {
      return no('together', '你们已经在一起了，好好相处就是。');
    }
    return no('hasPartner', '你已经和' + st.partner.name + '在一起了，心里装一个人就够了。');
  }
  var until = st && st.cooldowns ? st.cooldowns[person.personId] : null;
  if (until && until > today) {
    return no('cooldown', '上回的话还热着，先冷静些日子，' +
      _rom356Date(until) + '之后再说，别把人逼紧了。');
  }
  var rel = person.rel || {};
  if (rel.conflict >= _rom356Params.conflictMax || person.stage === 'rift') {
    return no('conflict', '你们之间还有些芥蒂，先把话说开、把别扭解了，再谈别的。');
  }
  if (person.stage !== 'friend' && person.stage !== 'close') {
    return no('stage', person.stage === 'new'
      ? '你们还不太熟，先处成朋友，多来往些日子再说。'
      : '你们还只是面熟，先处成朋友，多来往些日子再说。');
  }
  if (rel.liking < _rom356Params.likeMin || rel.intimate < _rom356Params.intimateMin ||
      rel.trust < _rom356Params.trustMin) {
    return no('closeness', '处成了朋友，可还没亲近到那一步；多聊聊、多陪陪，日子长着呢。');
  }
  return { can: true, reason: null,
    text: '处成了朋友，也亲近了；心里的话，可以找个合适的时机说出口。' };
}
/* 对方的答复：交情打底，性子与看重什么各推一把。同一副
 * 交情同一副性子，答复不变，不靠掷骰子。 */
function _rom356AnswerScore(person) {
  var rel = person.rel || {};
  var per = person.persona || {};
  var score = (rel.liking || 0) * 0.45 + (rel.intimate || 0) * 0.35 +
    (rel.trust || 0) * 0.2 - (rel.conflict || 0) * 0.5;
  if (per.values === '重家庭') score += 4;
  else if (per.values === '重自由') score -= 4;
  else if (per.values === '重安稳') score += 2;
  else if (per.values === '重事业') score -= 2;
  else if (per.values === '重情义') score += 2;
  if (per.temper === '感性') score += 2;
  if (per.social === '内向') score -= 3;
  else if (per.social === '外向') score += 1;
  if (/疲惫|装着事/.test(String(per.mood || ''))) score -= 2;
  /* 每个人心里都有一点自己的掂量，只跟这个人有关 */
  score += (_rom356Hash(person.personId + '|heart') % 9) - 4;
  return score;
}
/* 关系五维与记忆写回认识的人那本账；账不在就明说记不下 */
function _rom356WriteRel(person, deltas, memText, today) {
  if (typeof _soc350Ensure !== 'function') return null;
  var had350 = false;
  try { had350 = !!(GAME.state.cross && GAME.state.cross.social350); } catch (e) {}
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
    var want = Math.max(-_rom356Params.deltaCap,
      Math.min(_rom356Params.deltaCap, deltas[k] || 0));
    var next = Math.max(0, Math.min(100, entry[k] + want));
    applied[k] = next - entry[k];
    entry[k] = next;
  });
  if (!entry.metDay) entry.metDay = today;
  if (memText) {
    entry.mem.unshift({ day: today, text: memText });
    if (entry.mem.length > _rom356Params.memCap) entry.mem.length = _rom356Params.memCap;
  }
  return applied;
}
function _rom356Hist(st, today, person, kind, text) {
  st.history.unshift({ day: today, personId: person.personId,
    name: person.name, kind: kind, text: text });
  if (st.history.length > _rom356Params.histCap) st.history.length = _rom356Params.histCap;
}

/* ---------- 只读现状 ---------- */
function romance356View() {
  var today = _rom356Day();
  var st = _rom356Peek();
  var got = _rom356People();
  var partner = null;
  if (st && st.partner) {
    var pp = got.known ? _rom356PersonById(st.partner.personId) : null;
    partner = {
      personId: st.partner.personId, name: st.partner.name,
      sinceDay: st.partner.sinceDay, sinceTxt: _rom356Date(st.partner.sinceDay),
      daysTogether: Math.max(0, today - st.partner.sinceDay),
      dates: st.partner.dates,
      lastDateDay: st.partner.lastDateDay,
      lastDateTxt: st.partner.lastDateDay ? _rom356Date(st.partner.lastDateDay) : '',
      datedToday: st.partner.lastDateDay === today,
      person: pp,
      text: '你和' + st.partner.name + '在一起，自' +
        _rom356Date(st.partner.sinceDay) + '起' +
        (st.partner.dates ? '，一起出去过' + st.partner.dates + '回' : '，还没正经约过会') + '。',
    };
  }
  var candidates = [];
  if (got.known) {
    candidates = got.people.map(function (p) {
      var e = _rom356Eligibility(p, st, today);
      return { personId: p.personId, name: p.name, job: p.job,
        ageBand: p.ageBand, family: p.family,
        stage: p.stage, stageName: p.stageName, stageMark: p.stageMark,
        degrees: p.degrees, persona: p.persona,
        isPartner: !!(partner && partner.personId === p.personId),
        canConfess: e.can, reason: e.reason, reasonText: e.text };
    });
  }
  var history = st ? st.history.map(function (h) {
    return { day: h.day, dateTxt: _rom356Date(h.day), personId: h.personId,
      name: h.name, kind: h.kind, text: h.text };
  }) : [];
  var text;
  if (!got.known && !partner) text = got.text;
  else if (partner) text = partner.text + '约会也好、寻常陪伴也好，日子是两个人慢慢过的。';
  else if (candidates.some(function (c) { return c.canConfess; })) {
    text = '身边有处得亲近的人，心里的话可以找个合适的时机说出口；说不说，全凭你自己。';
  } else {
    text = '眼下还没有亲近到那一步的人，先好好认识身边的人，感情的事急不来。';
  }
  return { known: got.known || !!partner, dateTxt: _rom356Date(today),
    partner: partner, candidates: candidates,
    places: _rom356Places.map(function (p) {
      return { id: p.id, name: p.name, mark: p.mark,
        costYuan: p.costYuan, when: p.when };
    }),
    history: history, text: text };
}

/* ---------- 表达心意 ---------- */
function romance356Confess(personId) {
  var today = _rom356Day();
  var got = _rom356People();
  if (!got.known) return { ok: false, reason: 'people', msg: got.text };
  var person = _rom356PersonById(personId);
  if (!person) {
    return { ok: false, reason: 'person',
      msg: '没认出这是谁，先看看身边认得的人再定。' };
  }
  var st0 = _rom356Peek();
  var e = _rom356Eligibility(person, st0, today);
  if (!e.can) return { ok: false, reason: e.reason, msg: e.text }; /* 拒绝零副作用 */
  if (typeof _soc350Ensure !== 'function') {
    return { ok: false, reason: 'people',
      msg: '身边的人还没认全，先在店里多露露面，过些日子再来。' };
  }
  var score = _rom356AnswerScore(person);
  var outcome = score >= _rom356Params.acceptScore ? 'accept'
    : score >= _rom356Params.waitScore ? 'wait' : 'decline';
  var name = person.name;
  var deltas, memText, msg;
  if (outcome === 'accept') {
    deltas = { familiar: 2, trust: 2, intimate: 4, liking: 3, conflict: -2 };
    memText = '把心里的话跟' + name + '说了，' + name + '笑着点了头，你们在一起了。';
    msg = memText + '往后的日子，两个人慢慢过。';
  } else if (outcome === 'wait') {
    deltas = { familiar: 1, trust: 1, intimate: 1, liking: 1, conflict: 0 };
    memText = '把心里的话跟' + name + '说了，' + name + '说再相处看看，不急着定下来。';
    msg = memText + '不催不逼，寻常来往照旧，过些日子再提。';
  } else {
    /* 婉拒处理得当：不添芥蒂，朋友照做 */
    deltas = { familiar: 1, trust: 1, intimate: 0, liking: 0, conflict: 0 };
    memText = '把心里的话跟' + name + '说了，' + name + '婉言谢绝，说做朋友更自在。';
    msg = memText + '你笑着应了，没让场面难堪，朋友照样做。';
  }
  var applied = _rom356WriteRel(person, deltas, memText, today);
  if (!applied) {
    return { ok: false, reason: 'state', msg: '眼下记不下这段心意，过会儿再试。' };
  }
  var st = _rom356Ensure();
  if (!st) {
    return { ok: false, reason: 'state', msg: '眼下记不下这段心意，过会儿再试。' };
  }
  st.seq += 1;
  st.stats.confesses += 1;
  if (outcome === 'accept') {
    st.stats.accepted += 1;
    st.partner = { personId: person.personId, name: name, sinceDay: today,
      dates: 0, lastDateDay: 0 };
    delete st.cooldowns[person.personId];
  } else if (outcome === 'wait') {
    st.stats.waited += 1;
    st.cooldowns[person.personId] = today + _rom356Params.waitCooldownDays;
  } else {
    st.stats.declined += 1;
    st.cooldowns[person.personId] = today + _rom356Params.declineCooldownDays;
  }
  _rom356Hist(st, today, person, outcome, memText);
  _rom356ConfirmBreak = false;
  return { ok: true, outcome: outcome, msg: msg, costYuan: 0,
    dateTxt: _rom356Date(today), personId: person.personId, name: name,
    deltas: applied,
    cooldownUntilTxt: outcome === 'accept' ? ''
      : _rom356Date(st.cooldowns[person.personId]),
    partner: outcome === 'accept' ? romance356View().partner : null };
}

/* ---------- 约会：选一处地方，花个人账户的钱 ---------- */
function _rom356DateDeltas(person, place) {
  var per = person.persona || {};
  var fit = (per.interests || []).some(function (i) {
    return place.fit.indexOf(i) >= 0;
  });
  var d;
  if (place.id === 'park') {
    d = { familiar: 3, trust: 2, intimate: 4, liking: 3, conflict: -2 };
  } else if (place.id === 'cafe') {
    d = { familiar: 4, trust: 3, intimate: 4, liking: 3, conflict: -1 };
  } else if (place.id === 'cinema') {
    d = { familiar: 2, trust: 2, intimate: 5, liking: 4, conflict: -1 };
  } else {
    d = { familiar: 3, trust: 3, intimate: 5, liking: 5, conflict: -2 };
    if (per.spend === '节俭') { d.liking = 2; d.conflict = 0; }
  }
  if (fit) { d.liking += 2; d.intimate += 1; }
  if (per.social === '内向' && place.id === 'cinema') d.intimate += 1;
  Object.keys(d).forEach(function (k) {
    d[k] = Math.max(-_rom356Params.deltaCap, Math.min(_rom356Params.deltaCap, d[k]));
  });
  return { deltas: d, fit: fit };
}
function romance356Date(placeId) {
  var place = _rom356PlaceOf(placeId);
  if (!place) {
    return { ok: false, reason: 'place',
      msg: '约会常去的就这几处：街角咖啡馆、社区公园、电影院、小馆子晚餐，选一处再走。' };
  }
  var today = _rom356Day();
  var st0 = _rom356Peek();
  if (!st0 || !st0.partner) {
    return { ok: false, reason: 'noPartner',
      msg: '眼下还没有在一起的人，约会的事等心里有人了再说。' };
  }
  if (st0.partner.lastDateDay === today) {
    return { ok: false, reason: 'today',
      msg: '今天已经和' + st0.partner.name + '出去过了，明天再约，别把人累着。' };
  }
  var person = _rom356PersonById(st0.partner.personId);
  if (!person) {
    return { ok: false, reason: 'people',
      msg: '最近没在店门口碰见' + st0.partner.name + '，身边的人还没认全，过些日子再约。' };
  }
  if (!_rom356AdultOf(person) || _rom356PartneredFamilies.indexOf(String(person.family || '')) >= 0) {
    return { ok: false, reason: 'eligibility', msg: '这段关系对不上眼下的情形，先把话说开再说，钱一分没动。' };
  }
  var costC = place.costYuan * 100;
  if (costC > 0) {
    if (typeof _fdrBankC !== 'function' || typeof _fdrBankAddC !== 'function') {
      return { ok: false, reason: 'bank',
        msg: '你个人账户的账还没对上，先不花钱；去社区公园散散步，不花钱也很好。' };
    }
    var bankC = null;
    try { bankC = _fdrBankC(); } catch (e) { bankC = null; }
    if (typeof bankC !== 'number' || !isFinite(bankC)) {
      return { ok: false, reason: 'bank',
        msg: '你个人账户的账还没对上，先不花钱；去社区公园散散步，不花钱也很好。' };
    }
    if (bankC < costC) {
      return { ok: false, reason: 'balance',
        msg: '你个人账户里只剩' + _rom356Money(Math.max(0, Math.floor(bankC / 100))) +
          '，不够' + place.name + '的' + _rom356Money(place.costYuan) +
          '；约会不能动公司的钱，先去社区公园走走吧。' };
    }
  }
  if (typeof _soc350Ensure !== 'function') {
    return { ok: false, reason: 'people',
      msg: '身边的人还没认全，先在店里多露露面，过些日子再来。' };
  }
  var got = _rom356DateDeltas(person, place);
  var name = person.name;
  var memText = place.id === 'park'
    ? '和' + name + '在社区公园沿着湖边散了步，牵着手慢慢走。'
    : place.id === 'cafe'
      ? '和' + name + '在街角咖啡馆靠窗坐了坐，聊起往后的日子。'
      : place.id === 'cinema'
        ? '和' + name + '去电影院看了场电影，散场还舍不得分开。'
        : '和' + name + '在小馆子吃了顿晚餐，边吃边聊，笑声不断。';
  if (got.fit) memText += '正合' + name + '的喜好。';
  /* 先扣个人账户，扣成了再记账；扣不成什么都不留 */
  if (costC > 0) {
    var paid = false;
    try { paid = !!_fdrBankAddC(-costC); } catch (e) { paid = false; }
    if (!paid) {
      return { ok: false, reason: 'bank',
        msg: '你个人账户这笔钱划不出去，先不花钱；去社区公园散散步，不花钱也很好。' };
    }
  }
  var applied = _rom356WriteRel(person, got.deltas, memText, today);
  if (!applied) {
    if (costC > 0) { try { _fdrBankAddC(costC); } catch (e) {} }
    return { ok: false, reason: 'state', msg: '眼下记不下这趟约会，过会儿再试。' };
  }
  var st = _rom356Ensure();
  st.seq += 1;
  st.stats.dates += 1;
  st.stats.costTotal += place.costYuan;
  st.partner.dates += 1;
  st.partner.lastDateDay = today;
  _rom356Hist(st, today, person, 'date', memText);
  var msg = memText;
  if (costC > 0) msg += '花了你个人账户' + _rom356Money(place.costYuan) + '。';
  if (place.id === 'dinner' && person.persona && person.persona.spend === '节俭') {
    msg += name + '是节俭的人，临走直说下次简单些就好。';
  }
  return { ok: true, msg: msg, place: place.id, placeName: place.name,
    costYuan: place.costYuan, dateTxt: _rom356Date(today),
    personId: person.personId, name: name, deltas: applied, fit: got.fit };
}

/* ---------- 和平分手 ---------- */
function romance356BreakUp() {
  var today = _rom356Day();
  var st0 = _rom356Peek();
  if (!st0 || !st0.partner) {
    return { ok: false, reason: 'noPartner',
      msg: '眼下还没有在一起的人，没什么可分的。' };
  }
  var saved = st0.partner;
  var person = _rom356PersonById(saved.personId);
  var memText = '和' + saved.name + '坐下来好好谈了谈，决定和平分开，往后还是朋友。';
  var applied = null;
  if (person) {
    applied = _rom356WriteRel(person,
      { familiar: 0, trust: 1, intimate: -6, liking: -3, conflict: 2 },
      memText, today);
    if (!applied) {
      return { ok: false, reason: 'state', msg: '眼下记不下这段告别，过会儿再试。' };
    }
  }
  var st = _rom356Ensure();
  st.seq += 1;
  st.stats.breakups += 1;
  st.partner = null;
  st.cooldowns[saved.personId] = today + _rom356Params.breakCooldownDays;
  _rom356Hist(st, today, { personId: saved.personId, name: saved.name },
    'breakup', memText);
  _rom356ConfirmBreak = false;
  return { ok: true, msg: memText + '不吵不闹，各自把日子过好。',
    costYuan: 0, dateTxt: _rom356Date(today),
    personId: saved.personId, name: saved.name, deltas: applied };
}

/* ---------- 卡片：心里有个人（只看不落键） ---------- */
function _rom356BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(190,110,130,.55);' +
    'background:rgba(255,228,236,.35);color:inherit;cursor:' +
    (disabled ? 'default' : 'pointer') + ';opacity:' + (disabled ? '.55' : '1');
}
function romance356CardHTML() {
  var view = romance356View();
  var html = '<div class="romance356-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '老板也是住在城里的人。感情的事不催不赶，走到哪一步算哪一步。' +
    '</div>';
  if (_rom356Msg) {
    html += '<div role="status" style="margin:6px 0">' + _rom356Esc(_rom356Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _rom356Esc(view.text) + '</div>';
  if (view.partner) {
    var p = view.partner;
    html += '<div style="border:1px solid rgba(190,110,130,.45);border-radius:12px;' +
      'padding:10px;margin:8px 0;background:rgba(255,228,236,.22)">';
    html += '<div style="font-weight:600">♥ ' + _rom356Esc(p.name) + '</div>';
    html += '<div style="opacity:.85;font-size:12px">自' + _rom356Esc(p.sinceTxt) +
      '在一起' + (p.dates ? '，一起出去过' + p.dates + '回' : '') +
      (p.lastDateTxt ? '，上回约会是' + _rom356Esc(p.lastDateTxt) : '') + '。</div>';
    if (p.person && p.person.degrees) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:4px">' +
        '熟悉：' + _rom356Esc(p.person.degrees.familiar) +
        ' · 信任：' + _rom356Esc(p.person.degrees.trust) +
        ' · 亲密：' + _rom356Esc(p.person.degrees.intimate) +
        ' · 好感：' + _rom356Esc(p.person.degrees.liking) +
        ' · 芥蒂：' + _rom356Esc(p.person.degrees.conflict) + '</div>';
    }
    html += '<div style="margin-top:6px;font-weight:600">约会去哪儿</div>';
    view.places.forEach(function (pl) {
      var label = pl.mark + ' ' + pl.name +
        (pl.costYuan ? ' ' + _rom356Money(pl.costYuan) : '（不花钱）');
      html += '<button type="button" data-rom356-date="' + _rom356Esc(pl.id) + '"' +
        (p.datedToday ? ' disabled' : '') +
        ' style="' + _rom356BtnStyle(p.datedToday) + '">' +
        _rom356Esc(label) + '</button>';
    });
    html += '<div style="opacity:.75;font-size:12px">' +
      (p.datedToday ? '今天已经出去过了，明天再约。'
        : '约会花的是你个人账户的钱，不动公司的账；一天一次，细水长流。') +
      '</div>';
    if (_rom356ConfirmBreak) {
      html += '<div style="margin-top:8px">真要和' + _rom356Esc(p.name) +
        '分开吗？好好谈，好聚好散。</div>';
      html += '<button type="button" data-rom356-break="yes" style="' +
        _rom356BtnStyle(false) + '">♡ 就这样分开吧</button>';
      html += '<button type="button" data-rom356-break="no" style="' +
        _rom356BtnStyle(false) + '">♥ 再想想</button>';
    } else {
      html += '<div style="margin-top:6px">' +
        '<button type="button" data-rom356-break="ask" style="' +
        _rom356BtnStyle(false) + '">♡ 和平分手</button></div>';
    }
    html += '</div>';
  } else if (view.known) {
    view.candidates.forEach(function (c) {
      html += '<div style="border-top:1px solid rgba(128,128,128,.25);padding:6px 4px">';
      html += '<span style="font-weight:600">' + _rom356Esc(c.name) + '</span>' +
        ' <span style="opacity:.75;font-size:12px">' + _rom356Esc(c.job) +
        (c.ageBand ? ' · ' + _rom356Esc(c.ageBand) : '') + '</span>' +
        ' <span>' + _rom356Esc(c.stageMark) + ' ' + _rom356Esc(c.stageName) + '</span>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _rom356Esc(c.reasonText) + '</div>';
      if (c.canConfess) {
        html += '<button type="button" data-rom356-confess="' +
          _rom356Esc(c.personId) + '" style="' + _rom356BtnStyle(false) +
          '">♥ 把心意说出口</button>';
      }
      html += '</div>';
    });
  }
  if (view.history.length) {
    html += '<div style="margin-top:8px;font-weight:600">心里这些事</div>';
    view.history.slice(0, 5).forEach(function (h) {
      html += '<div style="opacity:.85;font-size:12px;padding:2px 0">' +
        _rom356Esc(h.dateTxt) + '，' + _rom356Esc(h.text) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function romance356Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _rom356Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = romance356CardHTML(); romance356Bind(root); }
  };
  root.querySelectorAll('[data-rom356-confess]').forEach(function (b) {
    if (b._rom356Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._rom356Bound = true;
    b.addEventListener('click', function () {
      var r = romance356Confess(b.getAttribute('data-rom356-confess'));
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-rom356-date]').forEach(function (b) {
    if (b._rom356Bound) return;
    b._rom356Bound = true;
    b.addEventListener('click', function () {
      var r = romance356Date(b.getAttribute('data-rom356-date'));
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-rom356-break]').forEach(function (b) {
    if (b._rom356Bound) return;
    b._rom356Bound = true;
    b.addEventListener('click', function () {
      var what = b.getAttribute('data-rom356-break');
      if (what === 'ask') { _rom356ConfirmBreak = true; done(''); return; }
      if (what === 'no') { _rom356ConfirmBreak = false; done(''); return; }
      var r = romance356BreakUp();
      done(r && r.msg);
    });
  });
}
/* 创始人私人生活页挂载：整张卡摆到眼前，说心意、约会后重画。 */
function romance356Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>心里有个人</h4><div id="romance356Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#romance356Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = romance356CardHTML();
    romance356Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
