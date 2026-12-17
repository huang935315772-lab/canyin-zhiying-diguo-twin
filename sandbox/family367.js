/* ================= 一起过日子（sandbox/family367.js）v3.67 =================
 * 社交家庭一步（辅线）：领了证成了一家人，往后就是两个人
 * 一起过日子——每月共同开支怎么分担摆出来回看，寻常日子
 * 一起做件事（在家做饭、饭后散步、去看父母、短途出行），
 * 再给家里定个小目标，一点点攒钱。走不走这条线全凭老板
 * 自己：还没成家就先成家，不催不赶，店照样开、生意照样
 * 做；成了家不摆弄这张卡，日子也照样过。
 *   ① 成没成家只认成家那本账（marry364View 的现账）：没
 *      领证明说先成家，什么都不记、什么都不扣，绝不另造
 *      一位家人。对方的性子与交情读认识的人那本账
 *      （social350People），读不到就按寻常日子过，不编人；
 *   ② 每月共同开支只回看：每月家庭开销与两个人说好的担
 *      法都读成家那本账的现账，房租住处、水电燃气、买菜
 *      吃食三笔从老板个人流水近一个月的现账里认，认得出
 *      多少说多少，认不出明说暂缺、不编数。每月那笔照旧
 *      从个人账户出，这里不另扣一笔，免得同一笔家用算两
 *      遍；担法要改，去成家那张卡改，这里不另定一份；
 *   ③ 一起做件事花的是小钱（买菜、给父母带的东西、短途
 *      出行的车票吃住），只扣老板个人账户、只走一处出口
 *      （_family367Pay），个人流水留凭证，绝不动公司现
 *      金；散步不花钱。对方怎么回应看性子与交情，同一副
 *      性子同一副交情，回应不变，不靠掷骰子；共同经历写
 *      回认识的人那本账（透传成家那步现成的写回出口，
 *      缺席时本卡自己写同一本账）。一天一起做一件就够，
 *      同一件事隔些日子再做，不天天刷；
 *   ④ 家庭小目标只记一本小账：定目标不花钱，往里攒钱每
 *      笔真扣个人账户、留凭证，隔些日子再攒下一笔，不一
 *      天攒空；攒满了就是办成了这件事。改主意可以把攒下
 *      的钱退回个人账户、留凭证，先问一句再确认，钱不凭
 *      空消失、也不锁死。目标的钱与每月家庭开销是两笔，
 *      不互相抵、不算两遍；
 *   ⑤ 回看对照只读现账：近一个月与再往前一个月，一起做
 *      过几件事、花了多少、往小目标里攒了多少、个人流水
 *      里认得出的三笔家用各多少，摆在一起对照，不另记一
 *      份账。过日子不给经营添任何好处，来客与营收一分不
 *      受影响。
 * 状态挂 GAME.state.cross.family367（随全量克隆进存档，格
 * 式仍为 1），懒种子：只看卡、看现状都不落键，第一次真
 * 一起做件事或真定小目标才落键；旧档没有这一格照常打开。
 * 换了家人，旧事留在回看里标着名字，小目标里攒下的钱还
 * 在个人流水凭证里对得上，不凭空消失。文案只写游戏世界
 * 里的事，日期一律年月日，按钮不小于 44px、带字带形，
 * 深玻璃面板浮在城市之上。
 * 集成（集成组）：
 *   - 拼入顺序：排在 marry364.js 之后（成家现账、认识的
 *      人、个人账户都守卫读取，未拼入也不报错：没成家明
 *      说先成家，花钱的动作会被婉拒、零副作用）；拼版清
 *      单加本文件一块，并同步 twin 仓库 sandbox/ 镜像再
 *      拼版；
 *   - 挂载：总部页或创始人私人生活页 marry364Mount 之后
 *      加 family367Mount(el, rerender) 一行（rerender 为
 *      整页重画回调，不给则卡内自重画）；或
 *      family367CardHTML() 摆卡 + family367Bind(root,
 *      rerender) 绑按钮；
 *   - 读档后调 family367Restore(存档里的 cross.family367，
 *      旧档传 undefined 清残留），与 marry364Restore 同处
 *      调用；只读看现状调 family367View()。动作入口：
 *      family367Together(actId) 一起做件事（cook / walk /
 *      parents / trip）、family367GoalSet(goalId) 定小目
 *      标、family367GoalSave(yuan) 往小目标里攒一笔、
 *      family367GoalDrop(true) 把攒下的钱退回（不带确认
 *      只问一句），或统一走 family367Act(act, arg)。
 * 函数名查重：family367 / _family367 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过）。 */
var _family367Params = {
  deltaCap: 8,           /* 单次任一维至多动八分 */
  memCap: 8,             /* 关系账里每人留最近八条共同经历 */
  histCap: 24,           /* 过日子这些事留最近二十四条 */
  saveCooldownDays: 7,   /* 往小目标里攒过一笔，隔这么久再攒 */
  dropCooldownDays: 14,  /* 小目标放下后，隔这么久再定新的 */
  doneCooldownDays: 7,   /* 小目标办成后，隔这么久再定新的 */
  windowDays: 30,        /* 回看对照：近一个月对再往前一个月 */
};
var _family367Acts = [
  { id: 'cook', name: '在家做饭', mark: '♨', costYuan: 120,
    cooldownDays: 3, when: '一起去买菜，回家慢慢做一顿热乎的' },
  { id: 'walk', name: '饭后散步', mark: '☾', costYuan: 0,
    cooldownDays: 2, when: '沿着河边走走，说说今天店里家里的事' },
  { id: 'parents', name: '去看父母', mark: '⌂', costYuan: 300,
    cooldownDays: 14, when: '带点水果点心，陪老人家吃顿饭' },
  { id: 'trip', name: '短途出行', mark: '✈', costYuan: 1800,
    cooldownDays: 30, when: '挑个近处走两天，车票吃住都算上' },
];
var _family367Goals = [
  { id: 'fridge', name: '换台新冰箱', mark: '▣', targetYuan: 6000,
    when: '旧冰箱嗡嗡响，换台安静省电的' },
  { id: 'parents', name: '给父母备份心意', mark: '♥', targetYuan: 10000,
    when: '逢年过节，给两边老人都备一份' },
  { id: 'journey', name: '一趟远行', mark: '✈', targetYuan: 20000,
    when: '两个人放下店里的事，出去走一趟远的' },
  { id: 'home', name: '给家里添置大件', mark: '⌂', targetYuan: 30000,
    when: '沙发、床、书桌，挑一样好的慢慢添' },
];
var _family367SaveSteps = [500, 1000, 2000, 5000];
var _family367Lines = [
  { id: 'rent', name: '房租住处', mark: '⌂',
    pattern: /房租|租金|物业|房贷/ },
  { id: 'utilities', name: '水电燃气', mark: 'ϟ',
    pattern: /水电|电费|水费|燃气|煤气/ },
  { id: 'groceries', name: '买菜吃食', mark: '♨',
    pattern: /买菜|菜市场|食材|米面|粮油/ },
];
var _family367Msg = '';
var _family367ConfirmDrop = false; /* 放下小目标先问一句，只记在眼前 */

/* ---------- 小工具 ---------- */
function _family367Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _family367Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _family367BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _family367PidOk(id) {
  return typeof id === 'string' && /^soc[0-9a-f]{8}$/.test(id);
}
function _family367Hash(str) {
  var h = 2166136261;
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _family367Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _family367Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _family367Money(yuan) {
  return '¥' + Math.round(yuan || 0).toLocaleString('zh-CN');
}
function _family367ActOf(actId) {
  var found = null;
  _family367Acts.forEach(function (a) { if (a.id === actId) found = a; });
  return found;
}
function _family367GoalOf(goalId) {
  var found = null;
  _family367Goals.forEach(function (g) { if (g.id === goalId) found = g; });
  return found;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _family367HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.family367 && typeof GAME.state.cross.family367 === 'object' &&
      !Array.isArray(GAME.state.cross.family367));
  } catch (e) { return false; }
}
function _family367Blank(today) {
  return { v: 1, seq: 0, startedDay: today, lastTogetherDay: 0,
    lastTogether: {}, goal: null, goalCooldownUntil: 0, history: [],
    stats: { together: 0, cook: 0, walk: 0, parents: 0, trip: 0,
      goalSets: 0, goalSaves: 0, goalDone: 0, goalDrops: 0,
      costTotal: 0, savedTotal: 0 } };
}
var _family367HistKinds = ['together', 'goal-set', 'goal-save',
  'goal-done', 'goal-drop'];
/* 坏档清洗：原型键、认不出的事与目标、未来日子、天文数、
 * 多余格子一律收回界内。只清洗已有状态，不给旧档添格。 */
function _family367Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _family367Day();
  var clampDay = function (v) {
    return Math.min(today, Math.round(_family367Num(v, 0, 100000, 0)));
  };
  st.v = 1;
  st.seq = Math.round(_family367Num(st.seq, 0, 1000000, 0));
  st.startedDay = clampDay(st.startedDay);
  st.lastTogetherDay = clampDay(st.lastTogetherDay);
  var last = {};
  var rawLast = (st.lastTogether && typeof st.lastTogether === 'object' &&
    !Array.isArray(st.lastTogether)) ? st.lastTogether : {};
  _family367Acts.forEach(function (a) {
    var d = clampDay(rawLast[a.id]);
    if (d > 0) last[a.id] = d;
  });
  st.lastTogether = last;
  var goal = st.goal;
  var preset = goal && typeof goal === 'object' && !Array.isArray(goal)
    ? _family367GoalOf(goal.id) : null;
  if (preset) {
    var saved = Math.round(_family367Num(goal.savedYuan, 0, preset.targetYuan, 0));
    var doneDay = saved >= preset.targetYuan ? clampDay(goal.doneDay) : 0;
    if (saved >= preset.targetYuan && !doneDay) doneDay = clampDay(goal.lastSaveDay);
    st.goal = {
      id: preset.id, name: preset.name, targetYuan: preset.targetYuan,
      savedYuan: saved, setDay: clampDay(goal.setDay),
      lastSaveDay: clampDay(goal.lastSaveDay), doneDay: doneDay,
    };
  } else {
    st.goal = null;
  }
  /* 可以记到往后，但不许记到天边去 */
  st.goalCooldownUntil = Math.round(
    _family367Num(st.goalCooldownUntil, 0, today + 90, 0));
  if (st.goalCooldownUntil <= today) st.goalCooldownUntil = 0;
  st.history = (Array.isArray(st.history) ? st.history : [])
    .filter(function (x) {
      return x && typeof x === 'object' && x.text &&
        _family367HistKinds.indexOf(x.kind) >= 0;
    })
    .slice(0, _family367Params.histCap)
    .map(function (x) {
      return { day: clampDay(x.day),
        personId: _family367PidOk(x.personId) ? x.personId : '',
        name: String(x.name || '').slice(0, 40),
        kind: x.kind,
        actId: _family367ActOf(x.actId) ? x.actId : '',
        text: String(x.text).slice(0, 300),
        costYuan: Math.round(_family367Num(x.costYuan, 0, 1000000, 0)) };
    });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats))
    ? st.stats : {};
  st.stats = {
    together: Math.round(_family367Num(stats.together, 0, 100000, 0)),
    cook: Math.round(_family367Num(stats.cook, 0, 100000, 0)),
    walk: Math.round(_family367Num(stats.walk, 0, 100000, 0)),
    parents: Math.round(_family367Num(stats.parents, 0, 100000, 0)),
    trip: Math.round(_family367Num(stats.trip, 0, 100000, 0)),
    goalSets: Math.round(_family367Num(stats.goalSets, 0, 100000, 0)),
    goalSaves: Math.round(_family367Num(stats.goalSaves, 0, 100000, 0)),
    goalDone: Math.round(_family367Num(stats.goalDone, 0, 100000, 0)),
    goalDrops: Math.round(_family367Num(stats.goalDrops, 0, 100000, 0)),
    costTotal: Math.round(_family367Num(stats.costTotal, 0, 100000000, 0)),
    savedTotal: Math.round(_family367Num(stats.savedTotal, 0, 100000000, 0)),
  };
  /* 小目标攒下的钱只认真攒过的总数：改档塞的已攒金额不认，
   * 不能凭空退回个人账户。 */
  if (st.goal) {
    st.goal.savedYuan = Math.min(st.goal.savedYuan, st.stats.savedTotal);
    if (st.goal.savedYuan < st.goal.targetYuan) st.goal.doneDay = 0;
  }
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'startedDay', 'lastTogetherDay', 'lastTogether',
      'goal', 'goalCooldownUntil', 'history', 'stats'].indexOf(k) < 0) {
      delete st[k];
    }
  });
  return st;
}
function _family367Peek() {
  if (!_family367HasState()) return null;
  try { return _family367Clean(JSON.parse(JSON.stringify(GAME.state.cross.family367))); } catch (e) { return null; }
}
function _family367Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_family367HasState()) GAME.state.cross.family367 = _family367Blank(_family367Day());
  return _family367Clean(GAME.state.cross.family367);
}
/* 读档后以存档为准：传存档里的 family367，旧档传
 * undefined 删掉残留，不串档。 */
function family367Restore(saved) {
  if (arguments.length === 0) return _family367Peek();
  _family367Msg = ''; _family367ConfirmDrop = false;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.family367 = _family367Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.family367;
  }
  return _family367Peek();
}

/* ---------- 家里的人：只读成家与认识的人两本账 ---------- */
function _family367MarryView() {
  try {
    if (typeof marry364View === 'function') return marry364View();
  } catch (e) {}
  return null;
}
/* 眼下是不是一家人，说清缘由；只看不落键 */
function _family367Household() {
  var mv = _family367MarryView();
  if (!mv) {
    return { married: false, reason: 'notMarried', spouse: null, marry: null,
      text: '还没成家。先认识身边的人、处成朋友、把心意说出口，' +
        '成家的事一步一步来；不走这一步，店照样开、生意照样做。' };
  }
  if (mv.stage === 'married' && mv.spouse) {
    return { married: true, reason: null, spouse: mv.spouse, marry: mv,
      text: '你和' + mv.spouse.name + '是一家人，自' +
        mv.spouse.registeredTxt + '领证起，日子两个人慢慢过。' };
  }
  if (mv.stage === 'engaged' && mv.spouse) {
    return { married: false, reason: 'engaged', spouse: mv.spouse, marry: mv,
      text: mv.spouse.name + '已经答应了你的求婚，挑个日子去领证，' +
        '成了家再一起过日子；不催不赶。' };
  }
  if (mv.downgraded) {
    return { married: false, reason: 'familyConflict', spouse: null, marry: mv,
      text: '家里那本账与眼前这段对不上，先把家里的账看清再说；' +
        '这张卡先不谈一起过日子，什么都不记。' };
  }
  return { married: false, reason: 'notMarried', spouse: null, marry: mv,
    text: '还没成家。先认识身边的人、处成朋友、把心意说出口，' +
      '成家的事一步一步来；不走这一步，店照样开、生意照样做。' };
}
function _family367PersonById(personId) {
  if (_family367BadId(personId) || typeof personId !== 'string') return null;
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
/* 关系五维与记忆写回认识的人那本账：成家那步有现成的写回
 * 出口就透传它，缺席时本卡自己写同一本账；账不在就明说
 * 记不下，由调用方决定退不退钱。 */
function _family367WriteRel(person, deltas, memText, today) {
  try {
    if (typeof _mar364WriteRel === 'function') {
      return _mar364WriteRel(person, deltas, memText, today);
    }
  } catch (e) { return null; }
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
    var want = Math.max(-_family367Params.deltaCap,
      Math.min(_family367Params.deltaCap, deltas[k] || 0));
    var cur = (typeof entry[k] === 'number' && isFinite(entry[k])) ? entry[k] : 0;
    var next = Math.max(0, Math.min(100, cur + want));
    applied[k] = next - cur;
    entry[k] = next;
  });
  if (!entry.metDay) entry.metDay = today;
  if (memText) {
    entry.mem.unshift({ day: today, text: memText });
    if (entry.mem.length > _family367Params.memCap) {
      entry.mem.length = _family367Params.memCap;
    }
  }
  return applied;
}
function _family367Hist(st, today, personId, name, kind, actId, text, costYuan) {
  st.history.unshift({ day: today, personId: personId, name: name,
    kind: kind, actId: actId || '', text: text,
    costYuan: Math.round(costYuan || 0) });
  if (st.history.length > _family367Params.histCap) {
    st.history.length = _family367Params.histCap;
  }
}

/* ---------- 个人账户一处出口：过日子的小钱都从这里出 ---------- */
function _family367BankReady() {
  return typeof _fdrBankC === 'function' &&
    typeof _fdrBankAddC === 'function' && typeof fdrState === 'function';
}
function _family367BankYuan() {
  var bankC = null;
  try { bankC = _fdrBankC(); } catch (e) { bankC = null; }
  if (typeof bankC !== 'number' || !isFinite(bankC)) return null;
  return Math.max(0, Math.floor(bankC / 100));
}
/* 先把凭证的账备好，再扣个人账户，扣成了留一笔凭证；
 * 扣不成什么都不留。绝不动公司现金。 */
function _family367Pay(costYuan, voucherNote, today) {
  if (!_family367BankReady()) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不花钱，钱一分没动。' };
  }
  var bankYuan = _family367BankYuan();
  if (bankYuan == null) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不花钱，钱一分没动。' };
  }
  if (bankYuan < costYuan) {
    return { ok: false, reason: 'balance',
      msg: '你个人账户里只剩' + _family367Money(bankYuan) + '，不够这笔的' +
        _family367Money(costYuan) + '，还差' +
        _family367Money(costYuan - bankYuan) +
        '；家里的事不能动公司的钱，先把钱备足再说。' };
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
function _family367Refund(costYuan, note, today) {
  try {
    if (!_fdrBankAddC(costYuan * 100)) return false;
    var fl = fdrState(true);
    if (fl && Array.isArray(fl.ledger)) {
      fl.ledger.push({ day: today || _family367Day(), kind: 'other',
        amountC: costYuan * 100,
        note: note || '这件事没记下，钱退回个人账户。' });
    }
    return true;
  } catch (e) { return false; }
}

/* ---------- 每月共同开支：只读现账，认不出明说暂缺 ---------- */
/* 个人流水里认三笔家用：只读不落键，流水不在就全暂缺 */
function _family367LedgerLines(today) {
  var ledger = null;
  try {
    var fl = GAME.state.founderLife;
    if (fl && typeof fl === 'object' && Array.isArray(fl.ledger)) {
      ledger = fl.ledger;
    }
  } catch (e) { ledger = null; }
  var windowDays = _family367Params.windowDays;
  var sumWindow = function (fromDay, toDay) {
    return _family367Lines.map(function (line) {
      if (!ledger) return null;
      var totalC = 0;
      var found = false;
      ledger.forEach(function (l) {
        if (!l || typeof l.day !== 'number' || typeof l.amountC !== 'number') return;
        if (l.day <= fromDay || l.day > toDay || l.amountC >= 0) return;
        if (!line.pattern.test(String(l.note || ''))) return;
        totalC += -l.amountC;
        found = true;
      });
      return found ? Math.round(totalC / 100) : null;
    });
  };
  var recent = sumWindow(today - windowDays, today);
  var earlier = sumWindow(today - windowDays * 2, today - windowDays);
  return _family367Lines.map(function (line, i) {
    return {
      id: line.id, name: line.name, mark: line.mark,
      yuan: recent[i], earlierYuan: earlier[i],
      text: recent[i] == null
        ? line.name + '：近一个月你个人流水里还没认出这一笔，暂缺，不编数。'
        : line.name + '：近一个月你个人流水里认得出' +
          _family367Money(recent[i]) + '。',
    };
  });
}
function _family367MonthlyView(house, today) {
  var mv = house.marry;
  var familyMonthlyYuan = mv && typeof mv.familyMonthlyYuan === 'number' && isFinite(mv.familyMonthlyYuan)
    ? mv.familyMonthlyYuan : null;
  var share = mv && mv.share ? mv.share : null;
  var lines = _family367LedgerLines(today);
  var text;
  if (!house.married) {
    text = '还没成家，每月共同开支还没开始分担；' +
      (familyMonthlyYuan == null
        ? '眼下每月家庭开销的账还没对上，金额暂缺。'
        : '眼下每月家庭开销' + _family367Money(familyMonthlyYuan) +
          '，每月从你个人账户出。');
  } else if (familyMonthlyYuan == null) {
    text = '每月家庭开销的账还没对上，金额暂缺，这里不编数；' +
      '房租住处、水电燃气、买菜吃食三笔，只认你个人流水里认得出的。';
  } else if (!share) {
    text = '每月家庭开销' + _family367Money(familyMonthlyYuan) +
      '，每月从你个人账户出。两个人还没说好担法，去成家那张卡定，' +
      '这里只回看、不另定一份，免得两处对不上。';
  } else {
    text = '每月家庭开销' + _family367Money(familyMonthlyYuan) +
      '，说好是「' + share.name + '」：按约定你担约' +
      _family367Money(share.yourShareYuan) + '、' + house.spouse.name +
      '担约' + _family367Money(share.partnerShareYuan) +
      '。每月那笔照旧从你个人账户出，对方那份用在家里其他开销上，' +
      '这里不另扣一笔，免得算两遍。';
  }
  return {
    familyMonthlyYuan: familyMonthlyYuan,
    shareName: share ? share.name : '',
    yourShareYuan: share ? share.yourShareYuan : null,
    partnerShareYuan: share ? share.partnerShareYuan : null,
    lines: lines,
    text: text,
  };
}

/* ---------- 回看对照：近一个月对再往前一个月 ---------- */
function _family367ReviewView(st, today, lines) {
  var windowDays = _family367Params.windowDays;
  var bucket = function (fromDay, toDay) {
    var out = { together: 0, togetherCostYuan: 0, goalSavedYuan: 0 };
    if (!st) return out;
    st.history.forEach(function (h) {
      if (h.day <= fromDay || h.day > toDay) return;
      if (h.kind === 'together') {
        out.together += 1;
        out.togetherCostYuan += h.costYuan;
      } else if (h.kind === 'goal-save') {
        out.goalSavedYuan += h.costYuan;
      }
    });
    return out;
  };
  var recent = bucket(today - windowDays, today);
  var earlier = bucket(today - windowDays * 2, today - windowDays);
  var lineText = lines.map(function (l) {
    return l.name + '近一个月' +
      (l.yuan == null ? '暂缺' : _family367Money(l.yuan)) +
      '、再往前一个月' +
      (l.earlierYuan == null ? '暂缺' : _family367Money(l.earlierYuan));
  }).join('；');
  var text = '近一个月一起做过' + recent.together + '件事、花了' +
    _family367Money(recent.togetherCostYuan) + '，往小目标里攒了' +
    _family367Money(recent.goalSavedYuan) + '；再往前一个月一起做过' +
    earlier.together + '件事、花了' +
    _family367Money(earlier.togetherCostYuan) + '，攒了' +
    _family367Money(earlier.goalSavedYuan) + '。' + lineText + '。';
  return { recent: recent, earlier: earlier, text: text };
}

/* ---------- 只读现状 ---------- */
function family367View() {
  var today = _family367Day();
  var st = _family367Peek();
  var house = _family367Household();
  var monthly = _family367MonthlyView(house, today);
  var acts = _family367Acts.map(function (a) {
    var lastDay = st && st.lastTogether ? st.lastTogether[a.id] : 0;
    var readyDay = lastDay ? lastDay + a.cooldownDays : 0;
    var sameDay = !!(st && st.lastTogetherDay === today);
    var ready = house.married && !sameDay && readyDay <= today;
    return {
      id: a.id, name: a.name, mark: a.mark, costYuan: a.costYuan,
      when: a.when, ready: ready,
      readyTxt: !house.married ? '成了家再一起做'
        : sameDay ? '今天已经一起做过一件事了'
        : readyDay > today ? _family367Date(readyDay) + '之后再做这件'
        : '今天就可以',
    };
  });
  var goal = null;
  if (st && st.goal) {
    var preset = _family367GoalOf(st.goal.id);
    var pct = st.goal.targetYuan > 0
      ? Math.min(100, Math.round(st.goal.savedYuan * 100 / st.goal.targetYuan))
      : 0;
    goal = {
      id: st.goal.id, name: st.goal.name,
      mark: preset ? preset.mark : '♥',
      targetYuan: st.goal.targetYuan, savedYuan: st.goal.savedYuan,
      leftYuan: Math.max(0, st.goal.targetYuan - st.goal.savedYuan),
      pct: pct, done: st.goal.savedYuan >= st.goal.targetYuan,
      setTxt: st.goal.setDay ? _family367Date(st.goal.setDay) : '',
      doneTxt: st.goal.doneDay ? _family367Date(st.goal.doneDay) : '',
      nextSaveTxt: st.goal.lastSaveDay &&
          st.goal.lastSaveDay + _family367Params.saveCooldownDays > today
        ? _family367Date(st.goal.lastSaveDay +
            _family367Params.saveCooldownDays) + '之后再攒下一笔'
        : '现在就可以攒一笔',
      text: st.goal.savedYuan >= st.goal.targetYuan
        ? '小目标「' + st.goal.name + '」已经攒满' +
          _family367Money(st.goal.targetYuan) + '，办成了。'
        : '小目标「' + st.goal.name + '」要攒' +
          _family367Money(st.goal.targetYuan) + '，已经攒了' +
          _family367Money(st.goal.savedYuan) + '（' + pct + '%），还差' +
          _family367Money(st.goal.targetYuan - st.goal.savedYuan) + '。',
    };
  }
  var review = _family367ReviewView(st, today, monthly.lines);
  return {
    known: house.married,
    married: house.married,
    reason: house.reason,
    dateTxt: _family367Date(today),
    spouse: house.spouse ? {
      personId: house.spouse.personId, name: house.spouse.name,
      registeredTxt: house.spouse.registeredTxt,
      marriedDays: house.spouse.marriedDays,
    } : null,
    monthly: monthly,
    acts: acts,
    goal: goal,
    goalOptions: _family367Goals.map(function (g) {
      return { id: g.id, name: g.name, mark: g.mark,
        targetYuan: g.targetYuan, when: g.when };
    }),
    saveSteps: _family367SaveSteps.slice(),
    goalCooldownTxt: st && st.goalCooldownUntil > today
      ? _family367Date(st.goalCooldownUntil) + '之后再定新的小目标' : '',
    review: review,
    history: st ? st.history.map(function (h) {
      return { day: h.day, dateTxt: _family367Date(h.day),
        personId: h.personId, name: h.name, kind: h.kind,
        actId: h.actId, text: h.text, costYuan: h.costYuan };
    }) : [],
    text: house.text,
  };
}

/* ---------- 一起做件事：对方按性子与交情回应 ---------- */
/* 回应的热乎程度：交情打底，性子与这件事对不对脾气各推
 * 一把。同一副交情同一副性子，回应不变，不靠掷骰子。 */
function _family367Warmth(person, act) {
  if (!person) return 'plain'; /* 人还没认全，按寻常日子过 */
  var rel = person.rel || {};
  var per = person.persona || {};
  var score = (rel.liking || 0) * 0.3 + (rel.intimate || 0) * 0.35 +
    (rel.trust || 0) * 0.25 - (rel.conflict || 0) * 0.5;
  var interests = Array.isArray(per.interests) ? per.interests : [];
  if (act.id === 'cook') {
    if (interests.indexOf('在家烘焙') >= 0 ||
        interests.indexOf('逛菜市场') >= 0) score += 6;
    if (per.values === '重家庭') score += 4;
    if (per.spend === '节俭') score += 2;
  } else if (act.id === 'walk') {
    if (interests.indexOf('晨跑') >= 0 || interests.indexOf('骑行') >= 0 ||
        interests.indexOf('摄影') >= 0) score += 6;
    if (per.social === '内向') score += 2;
  } else if (act.id === 'parents') {
    if (per.values === '重家庭' || per.values === '重情义') score += 6;
    if (per.social === '外向') score += 2;
  } else if (act.id === 'trip') {
    if (per.social === '外向') score += 4;
    if (per.values === '重自由') score += 4;
    if (per.spend === '节俭') score -= 4;
  }
  if (/疲惫|装着事/.test(String(per.mood || ''))) score -= 4;
  /* 每个人心里都有一点自己的掂量，只跟这个人与这件事有关 */
  score += (_family367Hash(person.personId + '|' + act.id) % 5) - 2;
  return score >= 62 ? 'warm' : score >= 48 ? 'plain' : 'quiet';
}
function _family367TogetherText(act, warmth, name) {
  var texts = {
    cook: {
      warm: '和' + name + '一起买菜回家做饭，' + name +
        '掌勺你打下手，一顿饭吃得热热乎乎。',
      plain: '和' + name + '在家做了一顿饭，家常菜，两个人吃得踏实。',
      quiet: '和' + name + '在家简单做了点吃的，' + name +
        '话不多，吃完早早歇下了。',
    },
    walk: {
      warm: '和' + name + '饭后沿河散步，' + name +
        '说起小时候的事，两个人笑了一路。',
      plain: '和' + name + '饭后散了散步，说了说今天店里家里的事。',
      quiet: '和' + name + '饭后走了走，' + name +
        '有些累，没走多远就回来了。',
    },
    parents: {
      warm: '带' + name + '去看父母，老人家拉着' + name +
        '的手问长问短，一顿饭吃得和和美美。',
      plain: '带' + name + '去看父母，陪老人家吃了顿饭，聊了聊近况。',
      quiet: '带' + name + '去看父母，坐了一会儿，' + name +
        '有些拘谨，回来路上话不多。',
    },
    trip: {
      warm: '和' + name + '短途出行走了一趟，' + name +
        '一路拍照一路笑，回来还念叨着下次去哪儿。',
      plain: '和' + name + '短途出行走了一趟，看看风景，换换心情。',
      quiet: '和' + name + '短途出行走了一趟，' + name +
        '惦记着家里的事，玩得不算尽兴。',
    },
  };
  return texts[act.id][warmth];
}
function _family367TogetherDeltas(act, warmth) {
  var base = {
    cook: { familiar: 2, trust: 2, intimate: 4, liking: 3, conflict: -2 },
    walk: { familiar: 1, trust: 1, intimate: 3, liking: 2, conflict: -1 },
    parents: { familiar: 3, trust: 3, intimate: 3, liking: 3, conflict: -1 },
    trip: { familiar: 2, trust: 2, intimate: 5, liking: 4, conflict: -2 },
  }[act.id];
  if (warmth === 'warm') {
    return { familiar: base.familiar, trust: base.trust + 1,
      intimate: base.intimate + 1, liking: base.liking + 1,
      conflict: base.conflict };
  }
  if (warmth === 'quiet') {
    return { familiar: 1, trust: 0, intimate: 1, liking: 0, conflict: 0 };
  }
  return base;
}
function family367Together(actId) {
  var act = _family367ActOf(actId);
  if (!act) {
    return { ok: false, reason: 'act',
      msg: '一起做件事就这几样：在家做饭、饭后散步、去看父母、短途出行，选一样再定。' };
  }
  var today = _family367Day();
  var house = _family367Household();
  if (!house.married) {
    return { ok: false, reason: house.reason, msg: house.text };
  }
  var st0 = _family367Peek();
  if (st0 && st0.lastTogetherDay === today) {
    return { ok: false, reason: 'sameDay',
      msg: '今天已经和' + house.spouse.name + '一起做过一件事了，' +
        '日子慢慢过，明天再说。' };
  }
  var lastDay = st0 && st0.lastTogether ? st0.lastTogether[act.id] : 0;
  if (lastDay && lastDay + act.cooldownDays > today) {
    return { ok: false, reason: 'actCooldown',
      msg: act.name + '刚在' + _family367Date(lastDay) + '做过，' +
        _family367Date(lastDay + act.cooldownDays) +
        '之后再做这件，换一样也好。' };
  }
  var spouse = house.spouse;
  var person = _family367PersonById(spouse.personId);
  var warmth = _family367Warmth(person, act);
  var memText = _family367TogetherText(act, warmth, spouse.name);
  var hadKey = _family367HasState();
  var st = _family367Ensure();
  if (!st) {
    return { ok: false, reason: 'state', msg: '眼下记不下这件事，过会儿再试。' };
  }
  var rollback = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.family367; } catch (e) {}
    }
  };
  if (act.costYuan > 0) {
    var voucher = {
      cook: '和' + spouse.name + '一起买菜回家做饭，花了' +
        _family367Money(act.costYuan) + '，从个人账户出；公司的账没动。',
      parents: '带' + spouse.name + '去看父母，带了水果点心，花了' +
        _family367Money(act.costYuan) + '，从个人账户出；公司的账没动。',
      trip: '和' + spouse.name + '短途出行，车票吃住花了' +
        _family367Money(act.costYuan) + '，从个人账户出；公司的账没动。',
    }[act.id];
    var paid = _family367Pay(act.costYuan, voucher, today);
    if (!paid.ok) { rollback(); return paid; }
  }
  var applied = null;
  if (person) {
    applied = _family367WriteRel(person,
      _family367TogetherDeltas(act, warmth), memText, today);
    if (!applied) {
      if (act.costYuan > 0) {
        _family367Refund(act.costYuan,
          '这件事没记下，' + _family367Money(act.costYuan) +
            '退回个人账户。', today);
      }
      rollback();
      return { ok: false, reason: 'state',
        msg: '眼下记不下这件事' +
          (act.costYuan > 0 ? '，钱已经退回个人账户。' : '，过会儿再试。') };
    }
  }
  st.seq += 1;
  st.lastTogetherDay = today;
  st.lastTogether[act.id] = today;
  st.stats.together += 1;
  st.stats[act.id] += 1;
  st.stats.costTotal += act.costYuan;
  _family367Hist(st, today, spouse.personId, spouse.name,
    'together', act.id, memText, act.costYuan);
  _family367ConfirmDrop = false;
  var msg = _family367Date(today) + '，' + memText +
    (act.costYuan > 0
      ? '花了你个人账户' + _family367Money(act.costYuan) + '，没动公司的账。'
      : '没花钱。') +
    (person ? '' : '最近没在店门口碰见' + spouse.name + '，这件事先记在家里这本账上。');
  return { ok: true, act: act.id, actName: act.name, warmth: warmth,
    msg: msg, costYuan: act.costYuan, dateTxt: _family367Date(today),
    personId: spouse.personId, name: spouse.name, deltas: applied };
}

/* ---------- 家庭小目标：定目标、攒钱、放下退回 ---------- */
function family367GoalSet(goalId) {
  var preset = _family367GoalOf(goalId);
  if (!preset) {
    return { ok: false, reason: 'goal',
      msg: '小目标就这几样：换台新冰箱、给父母备份心意、一趟远行、' +
        '给家里添置大件，选一样再定。' };
  }
  var today = _family367Day();
  var house = _family367Household();
  if (!house.married) {
    return { ok: false, reason: house.reason, msg: house.text };
  }
  var st0 = _family367Peek();
  if (st0 && st0.goal && st0.goal.savedYuan < st0.goal.targetYuan) {
    return { ok: false, reason: 'goalBusy',
      msg: '家里正攒着「' + st0.goal.name + '」，已经攒了' +
        _family367Money(st0.goal.savedYuan) +
        '；先把这一件办成，或者把攒下的钱退回，再定新的。' };
  }
  if (st0 && st0.goalCooldownUntil > today) {
    return { ok: false, reason: 'goalCooldown',
      msg: '上一个小目标刚放下或办成，先过些寻常日子，' +
        _family367Date(st0.goalCooldownUntil) + '之后再定新的，不贪多。' };
  }
  var spouse = house.spouse;
  var memText = '和' + spouse.name + '定下家里的小目标：' + preset.name +
    '，要攒' + _family367Money(preset.targetYuan) + '。';
  var st = _family367Ensure();
  if (!st) {
    return { ok: false, reason: 'state', msg: '眼下记不下这个小目标，过会儿再试。' };
  }
  st.seq += 1;
  st.stats.goalSets += 1;
  st.goal = { id: preset.id, name: preset.name,
    targetYuan: preset.targetYuan, savedYuan: 0, setDay: today,
    lastSaveDay: 0, doneDay: 0 };
  _family367Hist(st, today, spouse.personId, spouse.name,
    'goal-set', '', memText, 0);
  _family367ConfirmDrop = false;
  return { ok: true, goal: preset.id, goalName: preset.name,
    targetYuan: preset.targetYuan, costYuan: 0,
    dateTxt: _family367Date(today),
    msg: _family367Date(today) + '，' + memText +
      '定目标不花钱，往后一点点往里攒。' };
}
function family367GoalSave(yuan) {
  var amount = Math.round(+yuan || 0);
  if (_family367SaveSteps.indexOf(amount) < 0) {
    return { ok: false, reason: 'amount',
      msg: '往小目标里攒钱就这几档：' +
        _family367SaveSteps.map(function (s) {
          return _family367Money(s);
        }).join('、') + '，选一档再攒。' };
  }
  var today = _family367Day();
  var house = _family367Household();
  if (!house.married) {
    return { ok: false, reason: house.reason, msg: house.text };
  }
  var st0 = _family367Peek();
  if (!st0 || !st0.goal) {
    return { ok: false, reason: 'noGoal',
      msg: '家里还没定小目标，先选一样想办成的事，再往里攒钱。' };
  }
  var goal0 = st0.goal;
  if (goal0.savedYuan >= goal0.targetYuan) {
    return { ok: false, reason: 'goalDone',
      msg: '小目标「' + goal0.name + '」已经攒满了，不用再往里攒。' };
  }
  if (goal0.lastSaveDay &&
      goal0.lastSaveDay + _family367Params.saveCooldownDays > today) {
    return { ok: false, reason: 'saveCooldown',
      msg: '上一笔刚在' + _family367Date(goal0.lastSaveDay) + '攒进去，' +
        _family367Date(goal0.lastSaveDay + _family367Params.saveCooldownDays) +
        '之后再攒下一笔，日子慢慢过、钱慢慢攒。' };
  }
  var leftYuan = goal0.targetYuan - goal0.savedYuan;
  var realAmount = Math.min(amount, leftYuan); /* 最后一笔只攒差的那点 */
  var spouse = house.spouse;
  var willDone = goal0.savedYuan + realAmount >= goal0.targetYuan;
  var memText = '往家里的小目标「' + goal0.name + '」里攒了' +
    _family367Money(realAmount) + '，一共攒了' +
    _family367Money(goal0.savedYuan + realAmount) + '。';
  var st = _family367Ensure();
  if (!st) {
    return { ok: false, reason: 'state', msg: '眼下记不下这一笔，过会儿再试。' };
  }
  var paid = _family367Pay(realAmount,
    '往家里的小目标「' + goal0.name + '」里攒了' +
      _family367Money(realAmount) + '，从个人账户出；公司的账没动。',
    today);
  if (!paid.ok) return paid; /* 拒绝零副作用：小账一分没动 */
  var applied = null;
  var person = willDone ? _family367PersonById(spouse.personId) : null;
  if (person) {
    applied = _family367WriteRel(person,
      { familiar: 1, trust: 3, intimate: 2, liking: 2, conflict: -1 },
      '和' + spouse.name + '把家里的小目标「' + goal0.name +
        '」攒满了，两个人商量着去办。', today);
    if (!applied) {
      _family367Refund(realAmount,
        '这一笔没记下，' + _family367Money(realAmount) +
          '退回个人账户。', today);
      return { ok: false, reason: 'state',
        msg: '眼下记不下这一笔，钱已经退回个人账户。' };
    }
  }
  st.seq += 1;
  st.stats.goalSaves += 1;
  st.stats.savedTotal += realAmount;
  st.goal.savedYuan += realAmount;
  st.goal.lastSaveDay = today;
  _family367Hist(st, today, spouse.personId, spouse.name,
    'goal-save', '', memText, realAmount);
  var msg = _family367Date(today) + '，' + memText +
    '花的是你个人账户的钱，没动公司的账。';
  if (realAmount < amount) {
    msg += '只差这么多，就只攒了差的那点，多的一分没扣。';
  }
  if (willDone) {
    st.goal.doneDay = today;
    st.stats.goalDone += 1;
    st.goalCooldownUntil = today + _family367Params.doneCooldownDays;
    var doneText = '家里的小目标「' + goal0.name + '」攒满' +
      _family367Money(goal0.targetYuan) + '，办成了。';
    _family367Hist(st, today, spouse.personId, spouse.name,
      'goal-done', '', doneText, 0);
    msg += doneText + '两个人商量着去办吧。';
  }
  _family367ConfirmDrop = false;
  return { ok: true, msg: msg, amountYuan: realAmount, costYuan: realAmount,
    savedYuan: st.goal.savedYuan, targetYuan: st.goal.targetYuan,
    leftYuan: Math.max(0, st.goal.targetYuan - st.goal.savedYuan),
    done: willDone, dateTxt: _family367Date(today), deltas: applied };
}
function family367GoalDrop(confirmed) {
  var today = _family367Day();
  var house = _family367Household();
  if (!house.married) {
    return { ok: false, reason: house.reason, msg: house.text };
  }
  var st0 = _family367Peek();
  if (!st0 || !st0.goal) {
    return { ok: false, reason: 'noGoal',
      msg: '家里还没定小目标，没什么可放下的。' };
  }
  var goal0 = st0.goal;
  if (goal0.savedYuan >= goal0.targetYuan) {
    return { ok: false, reason: 'goalDone',
      msg: '小目标「' + goal0.name + '」已经办成了，钱花在正事上，不退回。' };
  }
  if (confirmed !== true) {
    return { ok: false, reason: 'confirm', needConfirm: true,
      msg: '真要放下小目标「' + goal0.name + '」吗？已经攒了' +
        _family367Money(goal0.savedYuan) +
        '，会原样退回你个人账户。想好了再确认，什么都还没变。' };
  }
  var spouse = house.spouse;
  var refundYuan = goal0.savedYuan;
  if (refundYuan > 0) {
    var refunded = _family367Refund(refundYuan,
      '家里的小目标「' + goal0.name + '」先放下，攒下的' +
        _family367Money(refundYuan) + '退回个人账户。', today);
    if (!refunded) {
      return { ok: false, reason: 'bank',
        msg: '你个人账户的账还没对上，攒下的钱先不动，过会儿再试。' };
    }
  }
  var memText = '和' + spouse.name + '商量了商量，家里的小目标「' +
    goal0.name + '」先放下，攒下的' + _family367Money(refundYuan) +
    '退回个人账户。';
  var st = _family367Ensure();
  st.seq += 1;
  st.stats.goalDrops += 1;
  st.goal = null;
  st.goalCooldownUntil = today + _family367Params.dropCooldownDays;
  _family367Hist(st, today, spouse.personId, spouse.name,
    'goal-drop', '', memText, 0);
  _family367ConfirmDrop = false;
  return { ok: true, msg: _family367Date(today) + '，' + memText +
      '日子照样过，想好了再定新的。',
    refundYuan: refundYuan, costYuan: 0, dateTxt: _family367Date(today) };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function family367Act(act, arg) {
  if (act === 'together') return family367Together(arg);
  if (act === 'goal-set') return family367GoalSet(arg);
  if (act === 'goal-save') return family367GoalSave(arg);
  if (act === 'goal-drop') return family367GoalDrop(arg === true);
  return { ok: false, reason: 'act', msg: '这件事先不做，日子慢慢过。' };
}

/* ---------- 卡片：一起过日子（只看不落键） ---------- */
function _family367BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
    'color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _family367HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E';
}
function _family367SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC';
}
function family367CardHTML() {
  var view = family367View();
  var html = '<div class="family367-card" style="' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _family367SubStyle() + '">' +
    '老板也是住在城里的人。成了家，日子就是两个人一起过；' +
    '不摆弄这张卡，店照样开、日子照样过。' + '</div>';
  if (_family367Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _family367Esc(_family367Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _family367Esc(view.text) + '</div>';
  if (!view.married) {
    html += '<div style="' + _family367SubStyle() + '">' +
      '先成家，再一起过日子。这一步不催不赶，也不用为了它耽误开店。' +
      '</div>';
  }
  /* 每月共同开支回看 */
  html += '<div style="' + _family367HeadStyle() + '">⚖ 每月共同开支</div>';
  html += '<div style="margin:4px 0">' +
    _family367Esc(view.monthly.text) + '</div>';
  view.monthly.lines.forEach(function (line) {
    html += '<div style="' + _family367SubStyle() + ';padding:2px 0">' +
      line.mark + ' ' + _family367Esc(line.text) + '</div>';
  });
  if (view.married && view.spouse) {
    /* 一起做件事 */
    html += '<div style="' + _family367HeadStyle() + '">♥ 一起做件事</div>';
    html += '<div style="' + _family367SubStyle() + '">' +
      '一天一起做一件就够。花的是你个人账户的小钱，不动公司的账；' +
      '散步不花钱。' + '</div>';
    view.acts.forEach(function (a) {
      html += '<button type="button" data-family367-act="together:' +
        _family367Esc(a.id) + '"' + (a.ready ? '' : ' disabled') +
        ' style="' + _family367BtnStyle(!a.ready) + '">' + a.mark + ' ' +
        _family367Esc(a.name) +
        (a.costYuan ? ' ' + _family367Money(a.costYuan) : ' 不花钱') +
        '</button>';
      html += '<div style="' + _family367SubStyle() + '">' +
        _family367Esc(a.when) + '。' + _family367Esc(a.readyTxt) + '。</div>';
    });
    /* 家庭小目标 */
    html += '<div style="' + _family367HeadStyle() + '">✦ 家里的小目标</div>';
    if (view.goal) {
      html += '<div style="margin:4px 0">' + view.goal.mark + ' ' +
        _family367Esc(view.goal.text) + '</div>';
      html += '<div style="height:10px;border-radius:999px;' +
        'background:rgba(243,234,216,.18);overflow:hidden;margin:4px 0">' +
        '<div style="height:10px;width:' + view.goal.pct + '%;' +
        'background:linear-gradient(90deg,#C99A3C,#E8C87E)"></div></div>';
      if (!view.goal.done) {
        html += '<div style="' + _family367SubStyle() + '">' +
          '往里攒一笔，真扣你个人账户、留凭证；' +
          _family367Esc(view.goal.nextSaveTxt) + '。</div>';
        view.saveSteps.forEach(function (s) {
          html += '<button type="button" data-family367-act="goal-save:' +
            s + '" style="' + _family367BtnStyle(false) + '">♥ 攒 ' +
            _family367Money(s) + '</button>';
        });
        if (_family367ConfirmDrop) {
          html += '<div style="margin-top:8px">真要放下这个小目标吗？' +
            '攒下的钱会原样退回你个人账户。</div>';
          html += '<button type="button" data-family367-act="goal-drop-yes"' +
            ' style="' + _family367BtnStyle(false) +
            '">♡ 就这样放下吧</button>';
          html += '<button type="button" data-family367-act="goal-drop-no"' +
            ' style="' + _family367BtnStyle(false) + '">♥ 再想想</button>';
        } else {
          html += '<div style="margin-top:6px">' +
            '<button type="button" data-family367-act="goal-drop-ask"' +
            ' style="' + _family367BtnStyle(false) +
            '">♡ 放下这个小目标</button></div>';
        }
      } else {
        html += '<div style="' + _family367SubStyle() + '">' +
          _family367Esc(view.goal.doneTxt) + '攒满的。' +
          (view.goalCooldownTxt
            ? _family367Esc(view.goalCooldownTxt) + '。'
            : '想好了可以再定一个新的。') + '</div>';
      }
    }
    if (!view.goal || view.goal.done) {
      if (view.goalCooldownTxt && !view.goal) {
        html += '<div style="' + _family367SubStyle() + '">' +
          _family367Esc(view.goalCooldownTxt) + '。</div>';
      } else if (!view.goalCooldownTxt) {
        view.goalOptions.forEach(function (g) {
          html += '<button type="button" data-family367-act="goal-set:' +
            _family367Esc(g.id) + '" style="' + _family367BtnStyle(false) +
            '">' + g.mark + ' ' + _family367Esc(g.name) + ' ' +
            _family367Money(g.targetYuan) + '</button>';
          html += '<div style="' + _family367SubStyle() + '">' +
            _family367Esc(g.when) + '。定目标不花钱。</div>';
        });
      }
    }
    /* 回看对照 */
    html += '<div style="' + _family367HeadStyle() + '">☰ 回看对照</div>';
    html += '<div style="margin:4px 0">' +
      _family367Esc(view.review.text) + '</div>';
  }
  if (view.history.length) {
    html += '<div style="' + _family367HeadStyle() + '">过日子这些事</div>';
    view.history.slice(0, 6).forEach(function (h) {
      html += '<div style="' + _family367SubStyle() + ';padding:2px 0">' +
        _family367Esc(h.dateTxt) + '，' + _family367Esc(h.text) +
        (h.costYuan ? '（' + _family367Money(h.costYuan) + '）' : '') +
        '</div>';
    });
  }
  html += '</div>';
  return html;
}
function family367Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _family367Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = family367CardHTML(); family367Bind(root); }
  };
  root.querySelectorAll('[data-family367-act]').forEach(function (b) {
    if (b._family367Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._family367Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-family367-act') || '');
      var r = null;
      if (act.indexOf('together:') === 0) {
        r = family367Together(act.slice(9));
      } else if (act.indexOf('goal-set:') === 0) {
        r = family367GoalSet(act.slice(9));
      } else if (act.indexOf('goal-save:') === 0) {
        r = family367GoalSave(+act.slice(10));
      } else if (act === 'goal-drop-ask') {
        _family367ConfirmDrop = true; done(''); return;
      } else if (act === 'goal-drop-no') {
        _family367ConfirmDrop = false; done(''); return;
      } else if (act === 'goal-drop-yes') {
        r = family367GoalDrop(true);
      }
      done(r && r.msg);
    });
  });
}
/* 总部页或创始人私人生活页挂载：整张卡摆到眼前，办完事重画。 */
function family367Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>一起过日子</h4><div id="family367Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#family367Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = family367CardHTML();
    family367Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 一起过日子结束 v3.67 ================= */
