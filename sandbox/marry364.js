/* ================= 成家这一步（sandbox/marry364.js）v3.64 =================
 * 社交婚姻第一步（辅线）：和心里那个人在一起处稳了，可以
 * 亲手求婚——对方按自己的性子与你们的交情答应、婉拒，或
 * 说再等等。答应了去领证，领了证可以办婚礼，往后共同生
 * 活的支出怎么分担，两个人说好、记下来回看。走不走这条
 * 线全凭老板自己：不求婚，店照样开、生意照样做；处不下
 * 去也可以和平分开，先问一句、再确认，不吵不闹。
 *   ① 人只认恋爱那本账（romance356 的伴侣）与认识的人
 *      （social350People 的关系五维与性子），读不到就明说
 *      还没认全，绝不编人。没在一起、还没成年、对方家里
 *      已有伴儿、在一起日子还短、交情还没到那一步，一律
 *      说清缘由、什么都不记、什么都不扣；
 *   ② 家里那本账（创始人家庭）若已经记着一位具名的家人
 *      且不是眼前这个人，这张卡不另造第二位家人：求婚领
 *      证都停下，只回看共同生活支出怎么分担，并在卡上明
 *      说。家里记的是没留名字的那位、或还没记家人时，领
 *      证就把名字记成眼前这个人，家庭每月开销仍走原来每
 *      月一笔的出口，不另开一笔、不算两遍；
 *   ③ 求婚的戒指与婚礼都真扣老板个人账户，只走一处出
 *      口（_mar364Pay），个人流水留凭证，绝不动公司现
 *      金；钱不够明说差多少、什么都不扣。婉拒与再等等
 *      不花钱、不添芥蒂，过些日子再提，不天天追问；
 *   ④ 共同生活支出分担只记两个人说好的担法（各担一半、
 *      你多担一些、对方多担一些），每月家庭开销照旧从个
 *      人账户出，这里不另扣一笔，免得同一笔家用算两遍；
 *      改担法隔些日子再改，不朝令夕改。
 * 状态挂 GAME.state.cross.marry364（随全量克隆进存档，格
 * 式仍为 1），懒种子：只看卡、看现状都不落键，第一次真
 * 求婚（或真分开）才落键；旧档没有这一格照常打开。开局
 * 零变化：不改任何经营账，来客与营收一分不受影响。文案
 * 只写游戏世界里的事，日期一律年月日，按钮不小于 44px、
 * 带字带形。
 * 集成（集成组）：
 *   - 拼入顺序：排在 romance356.js 之后（伴侣、关系账、
 *      个人账户、家庭账都守卫读取，未拼入也不报错：人认
 *      不全明说，花钱的动作会被婉拒、零副作用）；拼版清
 *      单加本文件一块，并同步 twin 仓库 sandbox/ 镜像再
 *      拼版；
 *   - 挂载：创始人私人生活页 romance356Mount 之后加
 *      marry364Mount(el, rerender) 一行（rerender 为整页
 *      重画回调，不给则卡内自重画）；或 marry364CardHTML()
 *      摆卡 + marry364Bind(root, rerender) 绑按钮。已领证
 *      后恋爱卡上的和平分手与本卡分开是同一件事，集成时
 *      二选一摆出即可，本卡分开会把恋爱那本账一并收尾；
 *   - 读档后调 marry364Restore(存档里的 cross.marry364，
 *      旧档传 undefined 清残留），与 romance356Restore 同
 *      处调用；只读看现状调 marry364View()。动作入口：
 *      marry364Propose() 求婚、marry364Register() 领证、
 *      marry364Wedding(tierId) 办婚礼、
 *      marry364Share(modeId) 定共同生活支出担法、
 *      marry364Separate(true) 和平分开（不带确认只问一句）。
 * 函数名查重：marry364 / _mar364 前缀在 sandbox 内无重名
 * （2026-12-17 grep 核过）。 */
var _mar364Params = {
  togetherMinDays: 30,  /* 在一起满这么久，才谈得上求婚 */
  datesMin: 3,          /* 一起出去过这么多回，才谈得上求婚 */
  likeMin: 65,          /* 好感够到这份上，才谈得上求婚 */
  intimateMin: 55,      /* 亲密够到这份上，才谈得上求婚 */
  trustMin: 60,         /* 信任够到这份上，才谈得上求婚 */
  conflictMax: 30,      /* 芥蒂到这个份上，先把话说开再谈别的 */
  acceptScore: 72,      /* 对方点头的心意线（界面不说数） */
  waitScore: 60,        /* 对方说再等等的心意线 */
  ringYuan: 12800,      /* 求婚戒指，答应了才买，个人账户出 */
  declineCooldownDays: 90, /* 被婉拒后过这么久再提，不天天追问 */
  waitCooldownDays: 30,    /* 再等等，过这么久再提 */
  separateCooldownDays: 180, /* 分开后过这么久，才再对同一人提成家 */
  shareCooldownDays: 30,   /* 共同生活担法改过之后，隔这么久再改 */
  deltaCap: 8,          /* 单次任一维至多动八分 */
  memCap: 8,            /* 关系账里每人留最近八条共同经历 */
  histCap: 16,          /* 成家这些事留最近十六条 */
  cooldownCap: 32,      /* 过些日子再提至多记这么多人 */
};
var _mar364Weddings = [
  { id: 'small', name: '家人小聚', mark: '⌂', costYuan: 18800,
    when: '只请最亲的家人朋友，吃顿热乎饭' },
  { id: 'warm', name: '温馨婚宴', mark: '♥', costYuan: 58800,
    when: '摆几桌酒席，亲朋好友都来热闹热闹' },
  { id: 'grand', name: '盛大婚礼', mark: '✦', costYuan: 128800,
    when: '大办一场，城里有头有脸的都请到' },
];
var _mar364Shares = [
  { id: 'half', name: '各担一半', mark: '⚖', yourPct: 50,
    when: '家里的开销，两个人一人一半' },
  { id: 'meMore', name: '你多担一些', mark: '♥', yourPct: 70,
    when: '你挣得多些，家里的开销你多担' },
  { id: 'partnerMore', name: '对方多担一些', mark: '♡', yourPct: 30,
    when: '对方心疼你忙，家里的开销对方多担' },
];
/* 家里已有伴侣的街坊：不打扰人家过日子 */
var _mar364PartneredFamilies = ['小两口', '三口之家', '四口之家', '老两口'];
var _mar364Msg = '';
var _mar364ConfirmSeparate = false; /* 分开先问一句，只记在眼前 */

/* ---------- 小工具 ---------- */
function _mar364Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _mar364Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _mar364BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _mar364PidOk(id) {
  return typeof id === 'string' && /^soc[0-9a-f]{8}$/.test(id);
}
function _mar364Hash(str) {
  var h = 2166136261;
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _mar364Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _mar364Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _mar364Money(yuan) {
  return '¥' + Math.round(yuan || 0).toLocaleString('zh-CN');
}
function _mar364WeddingOf(tierId) {
  var found = null;
  _mar364Weddings.forEach(function (w) { if (w.id === tierId) found = w; });
  return found;
}
function _mar364ShareOf(modeId) {
  var found = null;
  _mar364Shares.forEach(function (s) { if (s.id === modeId) found = s; });
  return found;
}
/* 成没成年看名册上的年岁段：认不出年岁就不谈这个 */
function _mar364AdultOf(person) {
  var m = /(\d+)\s*[–—-]\s*(\d+)\s*岁/.exec(String((person && person.ageBand) || ''));
  if (m) return +m[1] >= 18;
  m = /(\d+)\s*岁以上/.exec(String((person && person.ageBand) || ''));
  if (m) return +m[1] >= 18;
  return false;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _mar364HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.marry364 && typeof GAME.state.cross.marry364 === 'object' &&
      !Array.isArray(GAME.state.cross.marry364));
  } catch (e) { return false; }
}
function _mar364Blank(today) {
  return { v: 1, seq: 0, startedDay: today, stage: 'none', spouse: null,
    cooldowns: {}, history: [],
    stats: { proposals: 0, accepted: 0, declined: 0, waited: 0,
      registrations: 0, weddings: 0, separations: 0, costTotal: 0 } };
}
var _mar364HistKinds = ['propose-accept', 'propose-wait', 'propose-decline',
  'register', 'wedding', 'share', 'separate'];
/* 坏档清洗：原型键、认不出的人、未来日子、天文数、多余格
 * 子一律收回界内。只清洗已有状态，不给旧档添格。 */
function _mar364Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _mar364Day();
  var clampDay = function (v) {
    return Math.min(today, Math.round(_mar364Num(v, 0, 100000, 0)));
  };
  st.v = 1;
  st.seq = Math.round(_mar364Num(st.seq, 0, 1000000, 0));
  st.startedDay = clampDay(st.startedDay);
  var sp = st.spouse;
  if (sp && typeof sp === 'object' && !Array.isArray(sp) &&
      _mar364PidOk(sp.personId) && typeof sp.name === 'string' && sp.name &&
      (st.stage === 'engaged' || st.stage === 'married')) {
    st.spouse = {
      personId: sp.personId, name: String(sp.name).slice(0, 40),
      proposedDay: clampDay(sp.proposedDay),
      registeredDay: st.stage === 'married' ? clampDay(sp.registeredDay) : 0,
      weddingDay: clampDay(sp.weddingDay),
      weddingTier: _mar364WeddingOf(sp.weddingTier) ? sp.weddingTier : '',
      weddingCostYuan: Math.round(_mar364Num(sp.weddingCostYuan, 0, 1000000, 0)),
      shareMode: _mar364ShareOf(sp.shareMode) ? sp.shareMode : '',
      shareSetDay: clampDay(sp.shareSetDay),
    };
    if (!st.spouse.weddingDay || !st.spouse.weddingTier) {
      st.spouse.weddingDay = 0; st.spouse.weddingTier = '';
      st.spouse.weddingCostYuan = 0;
    }
    if (st.stage === 'engaged') {
      st.spouse.weddingDay = 0; st.spouse.weddingTier = '';
      st.spouse.weddingCostYuan = 0; st.spouse.shareMode = ''; st.spouse.shareSetDay = 0;
    }
  } else {
    st.stage = 'none';
    st.spouse = null;
  }
  var cd = {};
  var rawCd = (st.cooldowns && typeof st.cooldowns === 'object' &&
    !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawCd).slice(0, 1200).forEach(function (k) {
    if (_mar364BadId(k) || !_mar364PidOk(k)) return;
    if (st.spouse && st.spouse.personId === k) return; /* 在一起的人不记这个 */
    /* 可以记到往后，但不许记到天边去 */
    var until = Math.round(_mar364Num(rawCd[k], 0, today + 90, 0));
    if (until > today) cd[k] = until;
  });
  var cdKeys = Object.keys(cd).sort(function (a, b) { return cd[a] - cd[b]; });
  var cdTrim = {};
  cdKeys.slice(0, _mar364Params.cooldownCap).forEach(function (k) { cdTrim[k] = cd[k]; });
  st.cooldowns = cdTrim;
  st.history = (Array.isArray(st.history) ? st.history : [])
    .filter(function (x) {
      return x && typeof x === 'object' && x.text &&
        _mar364HistKinds.indexOf(x.kind) >= 0;
    })
    .slice(0, _mar364Params.histCap)
    .map(function (x) {
      return { day: clampDay(x.day),
        personId: _mar364PidOk(x.personId) ? x.personId : '',
        name: String(x.name || '').slice(0, 40),
        kind: x.kind, text: String(x.text).slice(0, 300),
        costYuan: Math.round(_mar364Num(x.costYuan, 0, 1000000, 0)) };
    });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats))
    ? st.stats : {};
  st.stats = {
    proposals: Math.round(_mar364Num(stats.proposals, 0, 100000, 0)),
    accepted: Math.round(_mar364Num(stats.accepted, 0, 100000, 0)),
    declined: Math.round(_mar364Num(stats.declined, 0, 100000, 0)),
    waited: Math.round(_mar364Num(stats.waited, 0, 100000, 0)),
    registrations: Math.round(_mar364Num(stats.registrations, 0, 100000, 0)),
    weddings: Math.round(_mar364Num(stats.weddings, 0, 100000, 0)),
    separations: Math.round(_mar364Num(stats.separations, 0, 100000, 0)),
    costTotal: Math.round(_mar364Num(stats.costTotal, 0, 100000000, 0)),
  };
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'startedDay', 'stage', 'spouse', 'cooldowns',
      'history', 'stats'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _mar364Peek() {
  if (!_mar364HasState()) return null;
  try { return _mar364Clean(GAME.state.cross.marry364); } catch (e) { return null; }
}
function _mar364Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_mar364HasState()) GAME.state.cross.marry364 = _mar364Blank(_mar364Day());
  return _mar364Clean(GAME.state.cross.marry364);
}
/* 读档后以存档为准：传存档里的 marry364，旧档传
 * undefined 删掉残留，不串档。 */
function marry364Restore(saved) {
  if (arguments.length === 0) return _mar364Peek();
  _mar364Msg = ''; _mar364ConfirmSeparate = false;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.marry364 = _mar364Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.marry364;
  }
  return _mar364Peek();
}

/* ---------- 人与交情：只读恋爱与认识的人两本账 ---------- */
function _mar364RomancePartner() {
  var view = null;
  try {
    if (typeof romance356View === 'function') view = romance356View();
  } catch (e) { view = null; }
  return (view && view.partner) ? view.partner : null;
}
function _mar364PersonById(personId) {
  if (_mar364BadId(personId) || typeof personId !== 'string') return null;
  var view = null;
  try {
    if (typeof social350People === 'function') view = social350People();
  } catch (e) { view = null; }
  if (!view || !view.known || !Array.isArray(view.people)) return null;
  for (var i = 0; i < view.people.length; i++) {
    if (view.people[i].personId === personId) return view.people[i];
  }
  return null;
}
/* 家里那本账眼下记着谁：只读原账，不惊动它。记着具名的
 * 家人且不是眼前这个人，就是对不上，这张卡降级只回看
 * 共同生活支出，不另造第二位家人。 */
function _mar364FamilySpouseName() {
  try {
    var fl = GAME.state.founderLife;
    var life = fl && typeof fl === 'object' ? fl.life : null;
    if (!life || typeof life !== 'object') return null; /* 还没记家人 */
    var fam = life.family;
    if (fam && fam.spouse === false) return null; /* 明说一个人过 */
    var members = Array.isArray(life.members) ? life.members : [];
    for (var i = 0; i < members.length; i++) {
      var m = members[i];
      if (m && m.role === 'spouse') {
        var name = String(m.name || '').trim();
        return (name && name !== '配偶') ? name : ''; /* 没留名字 */
      }
    }
    return ''; /* 记着有家人，只是没留名字 */
  } catch (e) { return null; }
}
function _mar364FamilyConflict(personName) {
  var named = _mar364FamilySpouseName();
  return (named && personName && named !== personName) ? named : null;
}
/* 每月家庭开销读家里那本账（守卫读取，读不到明说暂缺） */
function _mar364FamilyMonthlyYuan() {
  try {
    if (typeof _fdr2Peek === 'function' &&
        typeof _fdr2FamilyMonthlyC === 'function') {
      var c = _fdr2FamilyMonthlyC(_fdr2Peek().life);
      if (typeof c === 'number' && isFinite(c) && c >= 0) {
        return Math.min(1000000, Math.round(c / 100));
      }
    }
  } catch (e) {}
  return null;
}
/* 眼下能不能求婚，说清缘由；只看不落键 */
function _mar364Eligibility(st, today) {
  var no = function (reason, text, extra) {
    var out = { can: false, reason: reason, text: text,
      partner: null, person: null, conflictName: null };
    if (extra) Object.assign(out, extra);
    return out;
  };
  if (st && st.stage === 'engaged' && st.spouse) {
    return no('engaged', '你和' + st.spouse.name + '已经定下来了，挑个日子去领证吧。');
  }
  if (st && st.stage === 'married' && st.spouse) {
    return no('married', '你和' + st.spouse.name + '已经是一家人了，好好过日子就是。');
  }
  var partner = _mar364RomancePartner();
  if (!partner) {
    return no('noPartner',
      '眼下还没有在一起的人。先认识身边的人、处成朋友、把心意说出口，成家的事一步一步来，不催不赶。');
  }
  var person = _mar364PersonById(partner.personId);
  if (!person) {
    return no('people',
      '最近没在店门口碰见' + partner.name + '，身边的人还没认全，过些日子再说。',
      { partner: partner });
  }
  var base = { partner: partner, person: person };
  if (!_mar364AdultOf(person)) {
    return no('age', person.name + '的年岁还没聊清，这个话题先不提。', base);
  }
  if (_mar364PartneredFamilies.indexOf(String(person.family || '')) >= 0) {
    return no('partnered',
      person.name + '家里已经有伴儿了，日子过得安稳，不打扰人家。', base);
  }
  var conflictName = _mar364FamilyConflict(person.name);
  if (conflictName) {
    return no('familyConflict',
      '家里那本账上已经记着' + conflictName + '了，和眼前这段对不上；' +
      '这张卡先不谈求婚领证，只回看共同生活支出怎么分担，把家里的账看清再说。',
      Object.assign({}, base, { conflictName: conflictName }));
  }
  var until = st && st.cooldowns ? st.cooldowns[person.personId] : null;
  if (until && until > today) {
    return no('cooldown',
      '上回的话还热着，先好好相处些日子，' + _mar364Date(until) +
      '之后再提，别把人逼紧了。', base);
  }
  if (partner.daysTogether < _mar364Params.togetherMinDays ||
      partner.dates < _mar364Params.datesMin) {
    return no('togetherShort',
      '你们在一起的日子还短，多出去走走、多陪陪彼此，处稳了再谈成家。', base);
  }
  var rel = person.rel || {};
  if (rel.conflict > _mar364Params.conflictMax) {
    return no('conflict',
      '你们之间还有些芥蒂，先把话说开、把别扭解了，再谈成家。', base);
  }
  if (rel.liking < _mar364Params.likeMin ||
      rel.intimate < _mar364Params.intimateMin ||
      rel.trust < _mar364Params.trustMin) {
    return no('closeness',
      '在一起是甜的，可还没亲近到谈成家那一步；多聊聊往后的日子，感情的事急不来。',
      base);
  }
  return { can: true, reason: null, partner: partner, person: person,
    conflictName: null,
    text: '处稳了，也亲近了。想好了，就可以亲手把成家的话说出口；说不说，全凭你自己。' };
}
/* 对方的答复：交情打底，性子与看重什么各推一把，在一起
 * 的日子与约会也算数。同一副交情同一副性子，答复不变，
 * 不靠掷骰子。 */
function _mar364AnswerScore(person, partner) {
  var rel = person.rel || {};
  var per = person.persona || {};
  var score = (rel.liking || 0) * 0.35 + (rel.intimate || 0) * 0.35 +
    (rel.trust || 0) * 0.3 - (rel.conflict || 0) * 0.6;
  if (per.values === '重家庭') score += 6;
  else if (per.values === '重安稳') score += 4;
  else if (per.values === '重情义') score += 3;
  else if (per.values === '重体面') score += 1;
  else if (per.values === '重事业') score -= 3;
  else if (per.values === '重自由') score -= 6;
  if (per.temper === '感性') score += 2;
  if (per.social === '内向') score -= 2;
  else if (per.social === '外向') score += 1;
  if (per.spend === '节俭') score += 1;
  if (/疲惫|装着事/.test(String(per.mood || ''))) score -= 2;
  score += Math.min(6, Math.floor((partner.daysTogether || 0) / 30));
  score += Math.min(3, partner.dates || 0);
  /* 每个人心里都有一点自己的掂量，只跟这个人有关 */
  score += (_mar364Hash(person.personId + '|home') % 9) - 4;
  return score;
}
/* 关系五维与记忆写回认识的人那本账；账不在就明说记不下 */
function _mar364WriteRel(person, deltas, memText, today) {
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
    var want = Math.max(-_mar364Params.deltaCap,
      Math.min(_mar364Params.deltaCap, deltas[k] || 0));
    var next = Math.max(0, Math.min(100, entry[k] + want));
    applied[k] = next - entry[k];
    entry[k] = next;
  });
  if (!entry.metDay) entry.metDay = today;
  if (memText) {
    entry.mem.unshift({ day: today, text: memText });
    if (entry.mem.length > _mar364Params.memCap) entry.mem.length = _mar364Params.memCap;
  }
  return applied;
}
function _mar364Hist(st, today, personId, name, kind, text, costYuan) {
  st.history.unshift({ day: today, personId: personId, name: name,
    kind: kind, text: text, costYuan: Math.round(costYuan || 0) });
  if (st.history.length > _mar364Params.histCap) st.history.length = _mar364Params.histCap;
}

/* ---------- 个人账户一处出口：戒指与婚礼都从这里出 ---------- */
function _mar364BankReady() {
  return typeof _fdrBankC === 'function' &&
    typeof _fdrBankAddC === 'function' && typeof fdrState === 'function';
}
function _mar364BankYuan() {
  var bankC = null;
  try { bankC = _fdrBankC(); } catch (e) { bankC = null; }
  if (typeof bankC !== 'number' || !isFinite(bankC)) return null;
  return Math.max(0, Math.floor(bankC / 100));
}
/* 先把凭证的账备好，再扣个人账户，扣成了留一笔凭证；
 * 扣不成什么都不留。绝不动公司现金。 */
function _mar364Pay(costYuan, voucherNote, today) {
  if (!_mar364BankReady()) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不花钱，钱一分没动。' };
  }
  var bankYuan = _mar364BankYuan();
  if (bankYuan == null) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不花钱，钱一分没动。' };
  }
  if (bankYuan < costYuan) {
    return { ok: false, reason: 'balance',
      msg: '你个人账户里只剩' + _mar364Money(bankYuan) + '，不够这笔的' +
        _mar364Money(costYuan) + '，还差' + _mar364Money(costYuan - bankYuan) +
        '；成家的事不能动公司的钱，先把钱备足再说。' };
  }
  var fl = null;
  try { fl = fdrState(true); } catch (e) { fl = null; }
  if (!fl || !Array.isArray(fl.ledger)) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不花钱，钱一分没动。' };
  }
  var paid = false;
  try { paid = !!_fdrBankAddC(-costYuan * 100); } catch (e) { paid = false; }
  if (!paid) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户这笔钱划不出去，先不花钱，钱一分没动。' };
  }
  fl.ledger.push({ day: today, kind: 'other', amountC: -costYuan * 100,
    note: voucherNote });
  return { ok: true };
}
function _mar364Refund(costYuan, note, today) {
  try {
    if (!_fdrBankAddC(costYuan * 100)) return false;
    var fl = fdrState(true);
    if (fl && Array.isArray(fl.ledger)) {
      fl.ledger.push({ day: today || _mar364Day(), kind: 'other',
        amountC: costYuan * 100, note: note || '婚礼没记下，钱退回个人账户。' });
    }
    return true;
  } catch (e) { return false; }
}

/* ---------- 家里那本账跟着记名 / 收尾（守卫，缺席跳过） ---------- */
function _mar364SyncFamilyOnRegister(person, today) {
  try {
    if (typeof _fdr2Ensure !== 'function') return;
    var v = _fdr2Ensure();
    if (!v || !v.life || !v.life.family) return;
    v.life.family.spouse = true;
    var members = Array.isArray(v.life.members) ? v.life.members : [];
    var found = null;
    members.forEach(function (m) { if (m && m.role === 'spouse') found = m; });
    if (found) {
      found.name = person.name;
    } else {
      var mAge = /(\d+)\s*[–—-]\s*(\d+)\s*岁/.exec(String(person.ageBand || ''));
      members.push({ id: 'spouse', name: person.name, role: 'spouse',
        ageAtAnchor: mAge ? Math.round((+mAge[1] + +mAge[2]) / 2) : 37,
        anchorDay: today, ability: 58, horizon: 55,
        eduPath: null, career: null });
      v.life.members = members;
    }
  } catch (e) {}
}
function _mar364SyncFamilyOnSeparate(spouseName) {
  try {
    var fl = GAME.state.founderLife;
    var life = fl && typeof fl === 'object' ? fl.life : null;
    if (!life || typeof life !== 'object' || !Array.isArray(life.members)) return;
    var named = null;
    life.members.forEach(function (m) {
      if (m && m.role === 'spouse' && String(m.name || '') === spouseName) named = m;
    });
    if (!named) return; /* 家里记的不是这个人，不动那本账 */
    life.members = life.members.filter(function (m) { return m !== named; });
    if (life.family && typeof life.family === 'object') life.family.spouse = false;
  } catch (e) {}
}
/* 分开时恋爱那本账一并收尾：伴侣清掉、过些日子再提 */
function _mar364SyncRomanceOnSeparate(personId, name, today, memText) {
  try {
    var rom = GAME.state.cross && GAME.state.cross.romance356;
    if (!rom || typeof rom !== 'object' || Array.isArray(rom)) return;
    if (!rom.partner || rom.partner.personId !== personId) return;
    rom.partner = null;
    if (!rom.cooldowns || typeof rom.cooldowns !== 'object') rom.cooldowns = {};
    rom.cooldowns[personId] = today + 30;
    if (rom.stats && typeof rom.stats === 'object') {
      rom.stats.breakups = Math.round(_mar364Num(rom.stats.breakups, 0, 100000, 0)) + 1;
    }
    if (!Array.isArray(rom.history)) rom.history = [];
    rom.history.unshift({ day: today, personId: personId, name: name,
      kind: 'breakup', text: memText });
    if (rom.history.length > 12) rom.history.length = 12;
  } catch (e) {}
}

/* ---------- 只读现状 ---------- */
function marry364View() {
  var today = _mar364Day();
  var st = _mar364Peek();
  var stage = st ? st.stage : 'none';
  var spouse = null;
  if (st && st.spouse) {
    var share = _mar364ShareOf(st.spouse.shareMode);
    spouse = {
      personId: st.spouse.personId, name: st.spouse.name,
      proposedDay: st.spouse.proposedDay,
      proposedTxt: st.spouse.proposedDay ? _mar364Date(st.spouse.proposedDay) : '',
      registeredDay: st.spouse.registeredDay,
      registeredTxt: st.spouse.registeredDay ? _mar364Date(st.spouse.registeredDay) : '',
      marriedDays: st.spouse.registeredDay
        ? Math.max(0, today - st.spouse.registeredDay) : 0,
      weddingDay: st.spouse.weddingDay,
      weddingTxt: st.spouse.weddingDay ? _mar364Date(st.spouse.weddingDay) : '',
      weddingTier: st.spouse.weddingTier,
      weddingName: st.spouse.weddingTier
        ? _mar364WeddingOf(st.spouse.weddingTier).name : '',
      weddingCostYuan: st.spouse.weddingCostYuan,
      shareMode: st.spouse.shareMode,
      shareName: share ? share.name : '',
      shareSetTxt: st.spouse.shareSetDay ? _mar364Date(st.spouse.shareSetDay) : '',
    };
  }
  var elig = _mar364Eligibility(st, today);
  var familyMonthlyYuan = _mar364FamilyMonthlyYuan();
  var shareView = null;
  if (spouse && spouse.shareMode) {
    var mode = _mar364ShareOf(spouse.shareMode);
    shareView = {
      mode: mode.id, name: mode.name, yourPct: mode.yourPct,
      familyMonthlyYuan: familyMonthlyYuan,
      yourShareYuan: familyMonthlyYuan == null ? null
        : Math.round(familyMonthlyYuan * mode.yourPct / 100),
      partnerShareYuan: familyMonthlyYuan == null ? null
        : familyMonthlyYuan - Math.round(familyMonthlyYuan * mode.yourPct / 100),
      text: familyMonthlyYuan == null
        ? '共同生活支出说好是「' + mode.name + '」；每月家庭开销的账还没对上，' +
          '金额暂缺，这里不编数。'
        : '共同生活支出说好是「' + mode.name + '」：每月家庭开销' +
          _mar364Money(familyMonthlyYuan) + '，按约定你担约' +
          _mar364Money(Math.round(familyMonthlyYuan * mode.yourPct / 100)) +
          '、' + spouse.name + '担约' +
          _mar364Money(familyMonthlyYuan -
            Math.round(familyMonthlyYuan * mode.yourPct / 100)) +
          '。每月那笔照旧从你个人账户出，对方那份用在家里其他开销上，' +
          '这里不另扣一笔，免得算两遍。',
    };
  }
  var text;
  if (stage === 'married' && spouse) {
    text = '你和' + spouse.name + '已经是一家人了，自' + spouse.registeredTxt +
      '领证起' + (spouse.weddingTxt
        ? '，' + spouse.weddingTxt + '办了' + spouse.weddingName
        : '，婚礼还没办，想办随时挑个日子') + '。日子两个人慢慢过。';
  } else if (stage === 'engaged' && spouse) {
    text = spouse.name + '答应了你的求婚，自' + spouse.proposedTxt +
      '定下来；挑个好日子去领证，两个人就是一家人了。';
  } else if (elig.reason === 'familyConflict') {
    text = elig.text + (familyMonthlyYuan == null
      ? '每月家庭开销的账还没对上，金额暂缺。'
      : '眼下每月家庭开销' + _mar364Money(familyMonthlyYuan) +
        '，每月从你个人账户出；这里只回看，不另扣一笔。');
  } else {
    text = elig.text;
  }
  return {
    known: !!(elig.partner || spouse),
    dateTxt: _mar364Date(today),
    stage: stage,
    spouse: spouse,
    partner: elig.partner ? {
      personId: elig.partner.personId, name: elig.partner.name,
      sinceTxt: elig.partner.sinceTxt,
      daysTogether: elig.partner.daysTogether, dates: elig.partner.dates,
    } : null,
    canPropose: elig.can,
    reason: elig.reason,
    reasonText: elig.text,
    downgraded: elig.reason === 'familyConflict',
    conflictName: elig.conflictName || null,
    ringYuan: _mar364Params.ringYuan,
    weddings: _mar364Weddings.map(function (w) {
      return { id: w.id, name: w.name, mark: w.mark,
        costYuan: w.costYuan, when: w.when };
    }),
    shares: _mar364Shares.map(function (s) {
      return { id: s.id, name: s.name, mark: s.mark,
        yourPct: s.yourPct, when: s.when };
    }),
    share: shareView,
    familyMonthlyYuan: familyMonthlyYuan,
    history: st ? st.history.map(function (h) {
      return { day: h.day, dateTxt: _mar364Date(h.day),
        personId: h.personId, name: h.name, kind: h.kind,
        text: h.text, costYuan: h.costYuan };
    }) : [],
    text: text,
  };
}

/* ---------- 求婚：亲手把话说出口 ---------- */
function marry364Propose() {
  var today = _mar364Day();
  var st0 = _mar364Peek();
  var elig = _mar364Eligibility(st0, today);
  if (!elig.can) {
    return { ok: false, reason: elig.reason, msg: elig.text }; /* 拒绝零副作用 */
  }
  var person = elig.person;
  var partner = elig.partner;
  var name = person.name;
  var score = _mar364AnswerScore(person, partner);
  var outcome = score >= _mar364Params.acceptScore ? 'accept'
    : score >= _mar364Params.waitScore ? 'wait' : 'decline';
  /* 答应了才买戒指：钱没备足就先不问，什么都不记 */
  if (outcome === 'accept') {
    if (!_mar364BankReady() || _mar364BankYuan() == null) {
      return { ok: false, reason: 'bank',
        msg: '你个人账户的账还没对上，先把戒指的钱备足再求婚，什么都没记。' };
    }
    if (_mar364BankYuan() < _mar364Params.ringYuan) {
      return { ok: false, reason: 'balance',
        msg: '你个人账户里只剩' + _mar364Money(_mar364BankYuan()) +
          '，不够求婚戒指的' + _mar364Money(_mar364Params.ringYuan) + '，还差' +
          _mar364Money(_mar364Params.ringYuan - _mar364BankYuan()) +
          '；成家的事不能动公司的钱，先把钱备足再说。' };
    }
  }
  if (typeof _soc350Ensure !== 'function') {
    return { ok: false, reason: 'people',
      msg: '身边的人还没认全，先在店里多露露面，过些日子再来。' };
  }
  var deltas, memText, msg;
  if (outcome === 'accept') {
    deltas = { familiar: 2, trust: 3, intimate: 5, liking: 4, conflict: -2 };
    memText = '亲手向' + name + '求了婚，' + name + '含着笑点了头，戒指戴上了。';
    msg = memText + '花了你个人账户' + _mar364Money(_mar364Params.ringYuan) +
      '买戒指，没动公司的账。挑个好日子去领证吧。';
  } else if (outcome === 'wait') {
    deltas = { familiar: 1, trust: 1, intimate: 1, liking: 1, conflict: 0 };
    memText = '把成家的话跟' + name + '说了，' + name + '说再等等，日子还长。';
    msg = memText + '不催不逼，寻常相处照旧，过些日子再提。戒指的钱一分没花。';
  } else {
    /* 婉拒处理得当：不添芥蒂，在一起的日子照旧 */
    deltas = { familiar: 1, trust: 1, intimate: 0, liking: 0, conflict: 0 };
    memText = '把成家的话跟' + name + '说了，' + name + '婉言谢绝，说眼下这样就很好。';
    msg = memText + '你笑着应了，没让场面难堪。戒指的钱一分没花。';
  }
  var hadKey = _mar364HasState();
  var st = _mar364Ensure();
  if (!st) return { ok: false, reason: 'state', msg: '眼下记不下这句话，过会儿再试。' };
  var rollback = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.marry364; } catch (e) {}
    }
  };
  var costYuan = 0;
  if (outcome === 'accept') {
    var paid = _mar364Pay(_mar364Params.ringYuan,
      '向' + name + '求婚买了戒指，花了' + _mar364Money(_mar364Params.ringYuan) +
        '，从个人账户出；' + name + '答应了。', today);
    if (!paid.ok) { rollback(); return paid; }
    costYuan = _mar364Params.ringYuan;
  }
  var applied = _mar364WriteRel(person, deltas, memText, today);
  if (!applied) {
    if (costYuan) _mar364Refund(costYuan);
    rollback();
    return { ok: false, reason: 'state', msg: '眼下记不下这句话，过会儿再试。' };
  }
  st.seq += 1;
  st.stats.proposals += 1;
  st.stats.costTotal += costYuan;
  if (outcome === 'accept') {
    st.stats.accepted += 1;
    st.stage = 'engaged';
    st.spouse = { personId: person.personId, name: name, proposedDay: today,
      registeredDay: 0, weddingDay: 0, weddingTier: '', weddingCostYuan: 0,
      shareMode: '', shareSetDay: 0 };
    delete st.cooldowns[person.personId];
  } else if (outcome === 'wait') {
    st.stats.waited += 1;
    st.cooldowns[person.personId] = today + _mar364Params.waitCooldownDays;
  } else {
    st.stats.declined += 1;
    st.cooldowns[person.personId] = today + _mar364Params.declineCooldownDays;
  }
  _mar364Hist(st, today, person.personId, name,
    'propose-' + outcome, memText, costYuan);
  _mar364ConfirmSeparate = false;
  return { ok: true, outcome: outcome, msg: msg, costYuan: costYuan,
    dateTxt: _mar364Date(today), personId: person.personId, name: name,
    deltas: applied, stage: st.stage,
    cooldownUntilTxt: outcome === 'accept' ? ''
      : _mar364Date(st.cooldowns[person.personId]) };
}

/* ---------- 领证：两个人成一家人 ---------- */
function marry364Register() {
  var today = _mar364Day();
  var st0 = _mar364Peek();
  if (!st0 || st0.stage !== 'engaged' || !st0.spouse) {
    return { ok: false, reason: 'notEngaged',
      msg: st0 && st0.stage === 'married'
        ? '你们已经领过证了，不用再领一回。'
        : '还没定下来，先把求婚的话说出口、等对方答应了，再谈领证。' };
  }
  var saved = st0.spouse;
  var conflictName = _mar364FamilyConflict(saved.name);
  if (conflictName) {
    return { ok: false, reason: 'familyConflict',
      msg: '家里那本账上已经记着' + conflictName + '了，和眼前这段对不上；' +
        '先把家里的账看清再说，什么都没记。' };
  }
  var person = _mar364PersonById(saved.personId);
  if (person && (!_mar364AdultOf(person) ||
      _mar364PartneredFamilies.indexOf(String(person.family || '')) >= 0)) {
    return { ok: false, reason: 'eligibility',
      msg: '这段关系对不上眼下的情形，先把话说开再说，什么都没记。' };
  }
  var memText = '和' + saved.name + '去领了证，两个人成了一家人。';
  var applied = null;
  if (person) {
    applied = _mar364WriteRel(person,
      { familiar: 2, trust: 3, intimate: 4, liking: 3, conflict: -2 },
      memText, today);
    if (!applied) {
      return { ok: false, reason: 'state', msg: '眼下记不下这件喜事，过会儿再试。' };
    }
  }
  var st = _mar364Ensure();
  st.seq += 1;
  st.stats.registrations += 1;
  st.stage = 'married';
  st.spouse.registeredDay = today;
  _mar364Hist(st, today, saved.personId, saved.name, 'register', memText, 0);
  _mar364SyncFamilyOnRegister(person || saved, today);
  _mar364ConfirmSeparate = false;
  return { ok: true, msg: _mar364Date(today) + '，' + memText +
      '领证不花钱；往后每月家庭开销照旧从你个人账户出，不另开一笔。' +
      '婚礼想办随时挑，日子两个人慢慢过。',
    costYuan: 0, dateTxt: _mar364Date(today),
    personId: saved.personId, name: saved.name,
    deltas: applied, stage: 'married' };
}

/* ---------- 办婚礼：亲手挑一场，花个人账户的钱 ---------- */
function marry364Wedding(tierId) {
  var tier = _mar364WeddingOf(tierId);
  if (!tier) {
    return { ok: false, reason: 'tier',
      msg: '婚礼就这几样办：家人小聚、温馨婚宴、盛大婚礼，选一样再定。' };
  }
  var today = _mar364Day();
  var st0 = _mar364Peek();
  if (!st0 || st0.stage !== 'married' || !st0.spouse) {
    return { ok: false, reason: 'notMarried',
      msg: '还没领证，先把证领了，婚礼再慢慢挑日子办。' };
  }
  if (st0.spouse.weddingDay) {
    return { ok: false, reason: 'alreadyWed',
      msg: '婚礼已经在' + _mar364Date(st0.spouse.weddingDay) + '办过了，' +
        '不用再办一回；想热闹，寻常日子请家人吃顿饭也好。' };
  }
  var saved = st0.spouse;
  var person = _mar364PersonById(saved.personId);
  var spend = person && person.persona ? person.persona.spend : '';
  var deltas;
  if (tier.id === 'small') {
    deltas = { familiar: 2, trust: 2, intimate: 4,
      liking: spend === '节俭' ? 5 : 3, conflict: -2 };
  } else if (tier.id === 'warm') {
    deltas = { familiar: 3, trust: 2, intimate: 4, liking: 5, conflict: -1 };
  } else {
    deltas = spend === '节俭'
      ? { familiar: 3, trust: 1, intimate: 3, liking: 1, conflict: 3 }
      : { familiar: 3, trust: 2, intimate: 4,
          liking: spend === '大方' ? 6 : 5, conflict: -1 };
  }
  var memText = '和' + saved.name + '办了' + tier.name + '，亲朋好友都来道喜。';
  var hadKey = _mar364HasState();
  var st = _mar364Ensure();
  if (!st) return { ok: false, reason: 'state', msg: '眼下记不下这场婚礼，过会儿再试。' };
  var paid = _mar364Pay(tier.costYuan,
    '和' + saved.name + '办' + tier.name + '，花了' + _mar364Money(tier.costYuan) +
      '，从个人账户出；公司的账没动。', today);
  if (!paid.ok) {
    if (!hadKey) {
      try { delete GAME.state.cross.marry364; } catch (e) {}
    }
    return paid;
  }
  var applied = null;
  if (person) {
    applied = _mar364WriteRel(person, deltas, memText, today);
    if (!applied) {
      _mar364Refund(tier.costYuan, '婚礼没记下，' + _mar364Money(tier.costYuan) + '退回个人账户。', today);
      return { ok: false, reason: 'state',
        msg: '眼下记不下这场婚礼，钱已经退回个人账户。' };
    }
  }
  st.seq += 1;
  st.stats.weddings += 1;
  st.stats.costTotal += tier.costYuan;
  st.spouse.weddingDay = today;
  st.spouse.weddingTier = tier.id;
  st.spouse.weddingCostYuan = tier.costYuan;
  _mar364Hist(st, today, saved.personId, saved.name, 'wedding', memText, tier.costYuan);
  var msg = _mar364Date(today) + '，' + memText + '花了你个人账户' +
    _mar364Money(tier.costYuan) + '，没动公司的账。';
  if (tier.id === 'grand' && spend === '节俭') {
    msg += saved.name + '是节俭的人，热闹是热闹，临了直说往后日子简单些就好。';
  } else if (tier.id === 'small' && spend === '节俭') {
    msg += saved.name + '就喜欢这样简单实在，笑了一整天。';
  }
  return { ok: true, msg: msg, tier: tier.id, tierName: tier.name,
    costYuan: tier.costYuan, dateTxt: _mar364Date(today),
    personId: saved.personId, name: saved.name, deltas: applied };
}

/* ---------- 共同生活支出分担：说好担法，不另扣一笔 ---------- */
function marry364Share(modeId) {
  var mode = _mar364ShareOf(modeId);
  if (!mode) {
    return { ok: false, reason: 'mode',
      msg: '共同生活支出就这几种担法：各担一半、你多担一些、对方多担一些，选一样再定。' };
  }
  var today = _mar364Day();
  var st0 = _mar364Peek();
  if (!st0 || st0.stage !== 'married' || !st0.spouse) {
    return { ok: false, reason: 'notMarried',
      msg: '还没成一家人，共同生活支出怎么分担，等领了证再慢慢商量。' };
  }
  var saved = st0.spouse;
  if (saved.shareMode === mode.id) {
    return { ok: false, reason: 'sameShare',
      msg: '共同生活支出已经说好是「' + mode.name + '」了，不用重复定。' };
  }
  if (saved.shareSetDay &&
      saved.shareSetDay + _mar364Params.shareCooldownDays > today) {
    return { ok: false, reason: 'shareCooldown',
      msg: '担法刚在' + _mar364Date(saved.shareSetDay) + '定下，先照着过些日子，' +
        _mar364Date(saved.shareSetDay + _mar364Params.shareCooldownDays) +
        '之后再商量改不改，不朝令夕改。' };
  }
  var first = !saved.shareMode;
  var memText = '和' + saved.name + '把共同生活支出说好了：' + mode.name + '。';
  var person = _mar364PersonById(saved.personId);
  var applied = null;
  if (person) {
    applied = _mar364WriteRel(person,
      { familiar: 1, trust: first ? 3 : 1, intimate: 1, liking: 1, conflict: -1 },
      memText, today);
    if (!applied) {
      return { ok: false, reason: 'state', msg: '眼下记不下这份约定，过会儿再试。' };
    }
  }
  var st = _mar364Ensure();
  st.seq += 1;
  st.spouse.shareMode = mode.id;
  st.spouse.shareSetDay = today;
  _mar364Hist(st, today, saved.personId, saved.name, 'share', memText, 0);
  var view = marry364View();
  return { ok: true, msg: _mar364Date(today) + '，' + memText +
      (view.share ? view.share.text : '') +
      '这份约定本身不花钱。',
    costYuan: 0, dateTxt: _mar364Date(today), mode: mode.id,
    modeName: mode.name, personId: saved.personId, name: saved.name,
    deltas: applied, share: view.share };
}

/* ---------- 和平分开：先问一句，再确认 ---------- */
function marry364Separate(confirmed) {
  var today = _mar364Day();
  var st0 = _mar364Peek();
  if (!st0 || !st0.spouse || st0.stage === 'none') {
    return { ok: false, reason: 'noSpouse',
      msg: '眼下还没有定下来或成家的人，没什么可分的。' };
  }
  var saved = st0.spouse;
  var wasMarried = st0.stage === 'married';
  if (confirmed !== true) {
    return { ok: false, reason: 'confirm', needConfirm: true,
      msg: '真要和' + saved.name + (wasMarried ? '分开吗？好好谈，好聚好散。'
        : '把定下来的事放下吗？好好谈，好聚好散。') +
        '想好了再确认，什么都还没变。' };
  }
  var memText = wasMarried
    ? '和' + saved.name + '坐下来好好谈了谈，决定和平分开，往后还是朋友。'
    : '和' + saved.name + '坐下来好好谈了谈，定下来的事就此放下，往后还是朋友。';
  var person = _mar364PersonById(saved.personId);
  var applied = null;
  if (person) {
    applied = _mar364WriteRel(person, wasMarried
      ? { familiar: 0, trust: 1, intimate: -6, liking: -3, conflict: 2 }
      : { familiar: 0, trust: 1, intimate: -4, liking: -2, conflict: 1 },
      memText, today);
    if (!applied) {
      return { ok: false, reason: 'state', msg: '眼下记不下这段告别，过会儿再试。' };
    }
  }
  var st = _mar364Ensure();
  st.seq += 1;
  st.stats.separations += 1;
  st.stage = 'none';
  st.spouse = null;
  st.cooldowns[saved.personId] = today + _mar364Params.separateCooldownDays;
  _mar364Hist(st, today, saved.personId, saved.name, 'separate', memText, 0);
  if (wasMarried) _mar364SyncFamilyOnSeparate(saved.name);
  _mar364SyncRomanceOnSeparate(saved.personId, saved.name, today, memText);
  _mar364ConfirmSeparate = false;
  return { ok: true, msg: memText + '不吵不闹，各自把日子过好。' +
      '戒指与婚礼花过的钱不追回，也没动公司的账。',
    costYuan: 0, dateTxt: _mar364Date(today), wasMarried: wasMarried,
    personId: saved.personId, name: saved.name, deltas: applied,
    cooldownUntilTxt: _mar364Date(st.cooldowns[saved.personId]) };
}

/* ---------- 卡片：成家这一步（只看不落键） ---------- */
function _mar364BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(156,116,44,.65);' +
    'background:linear-gradient(165deg,#F7EEDB,#EFE3C8);color:#1E4D3E;' +
    'font-weight:700;cursor:' + (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function marry364CardHTML() {
  var view = marry364View();
  var html = '<div class="marry364-card" style="' +
    'background:linear-gradient(165deg,#F7EEDB,#F3E4D8 58%,#EFE3C8);' +
    'border:1px solid rgba(201,154,60,.55);border-left:4px solid #B45A6B;' +
    'border-radius:16px;padding:12px;color:#1E332A">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '老板也是住在城里的人。成家的事不催不赶，走到哪一步算哪一步；' +
    '不走这一步，店照样开、生意照样做。' + '</div>';
  if (_mar364Msg) {
    html += '<div role="status" style="margin:6px 0">' + _mar364Esc(_mar364Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _mar364Esc(view.text) + '</div>';
  if (view.stage === 'none' && view.partner && !view.downgraded) {
    html += '<div style="opacity:.85;font-size:12px">你和' +
      _mar364Esc(view.partner.name) + '在一起，自' +
      _mar364Esc(view.partner.sinceTxt) + '起，一起出去过' +
      view.partner.dates + '回。</div>';
    if (view.canPropose) {
      html += '<button type="button" data-marry364-act="propose" style="' +
        _mar364BtnStyle(false) + '">♥ 亲手求婚 · 戒指' +
        _mar364Money(view.ringYuan) + '</button>';
      html += '<div style="opacity:.75;font-size:12px">' +
        '对方答应了才买戒指，花的是你个人账户的钱，不动公司的账；' +
        '婉拒或再等等，戒指的钱一分不花，朋友与相处照旧。</div>';
    }
  }
  if (view.stage === 'engaged' && view.spouse) {
    html += '<div style="font-weight:700;color:#1E4D3E">♥ ' +
      _mar364Esc(view.spouse.name) + '</div>';
    html += '<div style="opacity:.85;font-size:12px">' +
      _mar364Esc(view.spouse.proposedTxt) + '求婚答应了，戒指戴上了。</div>';
    html += '<button type="button" data-marry364-act="register" style="' +
      _mar364BtnStyle(false) + '">✎ 去领证</button>';
    html += '<div style="opacity:.75;font-size:12px">' +
      '领证不花钱；领了证，两个人就是一家人，婚礼想办再慢慢挑。</div>';
  }
  if (view.stage === 'married' && view.spouse) {
    var sp = view.spouse;
    html += '<div style="font-weight:700;color:#1E4D3E">♥ ' +
      _mar364Esc(sp.name) + ' · 一家人</div>';
    html += '<div style="opacity:.85;font-size:12px">自' +
      _mar364Esc(sp.registeredTxt) + '领证起' +
      (sp.weddingTxt
        ? '，' + _mar364Esc(sp.weddingTxt) + '办了' + _mar364Esc(sp.weddingName) +
          '，花了' + _mar364Money(sp.weddingCostYuan)
        : '，婚礼还没办') + '。</div>';
    if (!sp.weddingTxt) {
      html += '<div style="margin-top:6px;font-weight:700;color:#1E4D3E">办婚礼</div>';
      view.weddings.forEach(function (w) {
        html += '<button type="button" data-marry364-act="wedding:' +
          _mar364Esc(w.id) + '" style="' + _mar364BtnStyle(false) + '">' +
          w.mark + ' ' + _mar364Esc(w.name) + ' ' + _mar364Money(w.costYuan) +
          '</button>';
        html += '<div style="opacity:.75;font-size:12px">' +
          _mar364Esc(w.when) + '，从你个人账户出。</div>';
      });
    }
    html += '<div style="margin-top:8px;font-weight:700;color:#1E4D3E">' +
      '⚖ 共同生活支出怎么分担</div>';
    if (view.share) {
      html += '<div style="margin:4px 0">' + _mar364Esc(view.share.text) + '</div>';
    } else {
      html += '<div style="opacity:.85;font-size:12px">' +
        '还没说好担法。' + (view.familyMonthlyYuan == null
          ? '每月家庭开销的账还没对上，金额暂缺，这里不编数。'
          : '眼下每月家庭开销' + _mar364Money(view.familyMonthlyYuan) +
            '，每月从你个人账户出。') +
        '说好担法只是记下两个人怎么分着担，不另扣一笔。</div>';
    }
    view.shares.forEach(function (s) {
      var current = sp.shareMode === s.id;
      html += '<button type="button" data-marry364-act="share:' +
        _mar364Esc(s.id) + '"' + (current ? ' disabled' : '') +
        ' style="' + _mar364BtnStyle(current) + '">' + s.mark + ' ' +
        _mar364Esc(s.name) + (current ? '（眼下这样）' : '') + '</button>';
    });
  }
  if (view.downgraded) {
    html += '<div style="margin-top:6px;font-weight:700;color:#1E4D3E">' +
      '⚖ 共同生活支出回看</div>';
    html += '<div style="opacity:.85;font-size:12px">' +
      '家里那本账与眼前这段对不上，这张卡先只回看家里的开销：' +
      (view.familyMonthlyYuan == null
        ? '每月家庭开销的账还没对上，金额暂缺，这里不编数。'
        : '每月家庭开销' + _mar364Money(view.familyMonthlyYuan) +
          '，每月从你个人账户出，这里不另扣一笔，免得算两遍。') +
      '把家里的账看清了，再谈往后。</div>';
  }
  if ((view.stage === 'engaged' || view.stage === 'married') && view.spouse) {
    if (_mar364ConfirmSeparate) {
      html += '<div style="margin-top:8px">真要和' + _mar364Esc(view.spouse.name) +
        '分开吗？好好谈，好聚好散。</div>';
      html += '<button type="button" data-marry364-act="separate-yes" style="' +
        _mar364BtnStyle(false) + '">♡ 就这样分开吧</button>';
      html += '<button type="button" data-marry364-act="separate-no" style="' +
        _mar364BtnStyle(false) + '">♥ 再想想</button>';
    } else {
      html += '<div style="margin-top:6px">' +
        '<button type="button" data-marry364-act="separate-ask" style="' +
        _mar364BtnStyle(false) + '">♡ 和平分开</button></div>';
    }
  }
  if (view.history.length) {
    html += '<div style="margin-top:8px;font-weight:700;color:#1E4D3E">成家这些事</div>';
    view.history.slice(0, 6).forEach(function (h) {
      html += '<div style="opacity:.85;font-size:12px;padding:2px 0">' +
        _mar364Esc(h.dateTxt) + '，' + _mar364Esc(h.text) +
        (h.costYuan ? '（花了' + _mar364Money(h.costYuan) + '）' : '') + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function marry364Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _mar364Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = marry364CardHTML(); marry364Bind(root); }
  };
  root.querySelectorAll('[data-marry364-act]').forEach(function (b) {
    if (b._mar364Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._mar364Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-marry364-act') || '');
      var r = null;
      if (act === 'propose') r = marry364Propose();
      else if (act === 'register') r = marry364Register();
      else if (act.indexOf('wedding:') === 0) r = marry364Wedding(act.slice(8));
      else if (act.indexOf('share:') === 0) r = marry364Share(act.slice(6));
      else if (act === 'separate-ask') { _mar364ConfirmSeparate = true; done(''); return; }
      else if (act === 'separate-no') { _mar364ConfirmSeparate = false; done(''); return; }
      else if (act === 'separate-yes') r = marry364Separate(true);
      done(r && r.msg);
    });
  });
}
/* 创始人私人生活页挂载：整张卡摆到眼前，求婚、领证后重画。 */
function marry364Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>成家这一步</h4><div id="marry364Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#marry364Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = marry364CardHTML();
    marry364Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 成家这一步结束 v3.64 ================= */
