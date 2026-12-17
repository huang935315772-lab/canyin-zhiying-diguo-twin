/* ================= 年度经营大会（sandbox/annual.js）v2.50 =================
 * 一年一度的大会，全部玩家亲手开启、真扣真账，默认开局零变化：
 *  1) 筹备召开：选简办 / 常规 / 盛大三档，预算当天真扣，要等筹备期；
 *     筹备中取消，按还没用掉的筹备天数退回剩下的钱。筹备到期日界
 *     提醒「可以开会了」，开不开仍由玩家亲手点。
 *  2) 年终总结：读真实年度账目（营收 / 利润 / 门店数变化），读不到
 *     的如实标「暂无」，不编数。读账顺序：企业档案的年度账目
 *     （histYearFinance）→ 月账（finLedgerMonths）→ 每日总账
 *     （journalDaily）→ 每日营业留存（SIM.cashHistory），全程守卫。
 *  3) 表彰颁奖：按真实绩效选优秀店长、按真实经营数选优秀门店，
 *     奖金在召开时真扣真发；现金不够整场不开、什么都不改，也可以
 *     选择只开会不颁奖。
 *  4) 来年目标宣誓：会后定下明年的营收 / 门店总数目标；到明年过完
 *     （日界到期或下一次大会召开时）复盘达成与否，士气与口碑的
 *     影响只从 annualEffect() 这一个出口读（封顶），本文件不另外
 *     去改员工满意度或顾客口碑，免得同一份影响算两遍。
 *  5) 员工晚会：会后办一场，费用真扣，士气影响同样走 annualEffect。
 *  6) 大会纪要进企业档案：histRecord（history/history.js）可用就
 *     写入（kind「荣誉」/「战略」），同时在本域 archive 数组留一份，
 *     界面翻看不依赖档案那边是否加载。
 * 状态挂 GAME.state.annual，玩家第一次动手才落键；只读与渲染不落键；
 * 旧档没有这个键照常读（annualRestore 自愈残缺字段）。日界推进走
 * annualV250Tick(day)，集成组挂载；没这个键时 tick 直接返回、零变化。
 * 界面文案只写游戏世界里的事（大会、表彰、晚会、目标），不写实现
 * 说法。加载位置建议：store.js 之后即可（其余全守卫）；想让纪要进
 * 企业档案、总结读档案年度账目，就放在 history/history.js 之后。
 */

/* ---- 大会规模三档：预算（场地物料）、筹备天数、表彰名额与单人奖金、晚会花费 ---- */
var AN_SCALES = [
  { id: 'simple', label: '简办', budget: 30000, prepDays: 7, maxAwards: 3, bonusEach: 5000,
    partyCost: 20000, partyMorale: 2,
    desc: '借总部会议室开，各店店长到场，总结表彰一上午办完。' },
  { id: 'standard', label: '常规', budget: 80000, prepDays: 14, maxAwards: 5, bonusEach: 10000,
    partyCost: 50000, partyMorale: 3,
    desc: '租酒店会议厅，店长与骨干都来，会后还有员工晚会。' },
  { id: 'grand', label: '盛大', budget: 200000, prepDays: 21, maxAwards: 8, bonusEach: 20000,
    partyCost: 120000, partyMorale: 4,
    desc: '包下大宴会厅，全公司同庆，表彰晚会都办得风风光光。' }
];
/* 士气 / 口碑影响封顶：晚会、目标复盘都往这一处记，出口统一封。 */
var AN_EFFECT_CAP = { moraleMin: -3, moraleMax: 5, repMin: -2, repMax: 3 };
var AN_PARTY_WINDOW = 45;   /* 会后多少天内还能办晚会 / 定目标 */
var AN_GOAL_WINDOW = 45;
var AN_ARCHIVE_CAP = 60;
var AN_PAST_CAP = 30;

function _anState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _anDay() { var st = _anState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _anNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _anClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _anMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _anEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* 游戏日历：优先借 store.js 的 gameDate，缺了按锚点（第 214 天 = 2026-12-03）现算。 */
function _anDateObj(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 11, 3 + (day - 214));
}
function _anYearOf(day) { return _anDateObj(day).getFullYear(); }
function _anDayOfDate(year, month, date) {
  /* 与锚点同一把尺子：2026-12-03 是第 214 天 */
  return 214 + Math.round((Date.UTC(year, month - 1, date) - Date.UTC(2026, 11, 3)) / 86400000);
}
function _anDateText(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _anDateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _anStores() {
  var st = _anState();
  var l = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : [];
  return l.filter(function (s) { return s && typeof s === 'object'; });
}
function _anStoreTotal() {
  var st = _anState();
  var n = st && st.stores ? _anNum(st.stores.total) : null;
  if (n != null) return n;
  var l = _anStores();
  return l.length ? l.length : null;
}
function _anEmployees() {
  var st = _anState();
  var l = (st && st.employees && Array.isArray(st.employees.list)) ? st.employees.list : [];
  return l.filter(function (e) { return e && typeof e === 'object'; });
}
function _anScale(id) {
  for (var i = 0; i < AN_SCALES.length; i++) if (AN_SCALES[i].id === id) return AN_SCALES[i];
  return null;
}
/* 只读现有状态（不落键）；动手时才 _anEnsure 落键。 */
function _anPeek() {
  var st = _anState();
  return (st && st.annual && typeof st.annual === 'object' && !Array.isArray(st.annual)) ? st.annual : null;
}
function _anToday() {
  var a = _anPeek();
  return Math.max(_anDay(), (a && _anNum(a.lastDay) != null) ? a.lastDay : 0);
}
function _anEnsure() {
  var st = _anState();
  if (!st) return null;
  if (!st.annual || typeof st.annual !== 'object' || Array.isArray(st.annual)) {
    st.annual = { current: null, past: [], goals: [], archive: [],
      effect: { morale: 0, reputation: 0, untilDay: null, source: '' },
      lastDay: _anDay(), seq: 0, log: [] };
  }
  var a = st.annual;
  if (!Array.isArray(a.past)) a.past = [];
  if (!Array.isArray(a.goals)) a.goals = [];
  if (!Array.isArray(a.archive)) a.archive = [];
  if (!a.effect || typeof a.effect !== 'object') a.effect = { morale: 0, reputation: 0, untilDay: null, source: '' };
  if (_anNum(a.lastDay) == null) a.lastDay = _anDay();
  if (_anNum(a.seq) == null) a.seq = 0;
  if (!Array.isArray(a.log)) a.log = [];
  return a;
}
function _anLog(a, text) {
  a.log.push({ day: _anToday(), text: text });
  if (a.log.length > 60) a.log.splice(0, a.log.length - 60);
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') SIM.say('CEO 办公室', '年度大会', text, '经营'); } catch (e) {}
}
function _anCash() { var st = _anState(); return st && st.money ? _anNum(st.money.cash) : null; }
/* 真扣 / 真退：走公司总账，扣不动返回 false、什么都不改。 */
function _anSpend(amount, why, bizId, acct) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: acct || 'misc', bizRef: { type: 'annual', id: bizId || '' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _anEarn(amount, why, bizId) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'annual', id: bizId || '' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _anBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }

/* 大会纪要：本域 archive 必留一份；企业档案可用（histRecord）就同步写入。 */
function _anArchive(a, kind, title, detail, amountYuan) {
  var entry = { day: _anToday(), date: _anDateText(_anToday()), kind: kind, title: title,
    detail: detail, amountYuan: _anNum(amountYuan) != null ? Math.round(amountYuan) : null, inHistory: false };
  try {
    if (typeof histRecord === 'function') {
      var rec = histRecord(kind, title, detail, amountYuan);
      entry.inHistory = !!rec;
    }
  } catch (e) {}
  a.archive.unshift(entry);
  if (a.archive.length > AN_ARCHIVE_CAP) a.archive.length = AN_ARCHIVE_CAP;
  return entry;
}

/* ================= 士气 / 口碑：单一效果出口 ================= */
/* 集成组只读这里：morale / reputation 已封顶，过期自动归零。
 * 本文件不另外改员工满意度与顾客口碑，同一份影响只算一次。 */
function annualEffect() {
  var out = { morale: 0, reputation: 0, active: false, untilDay: null, source: '' };
  var a = _anPeek();
  if (!a || !a.effect || typeof a.effect !== 'object') return out;
  var until = _anNum(a.effect.untilDay);
  if (until == null || until < _anToday()) return out;
  out.morale = _anClamp(Math.round(_anNum(a.effect.morale) || 0), AN_EFFECT_CAP.moraleMin, AN_EFFECT_CAP.moraleMax);
  out.reputation = _anClamp(Math.round(_anNum(a.effect.reputation) || 0), AN_EFFECT_CAP.repMin, AN_EFFECT_CAP.repMax);
  out.active = out.morale !== 0 || out.reputation !== 0;
  out.untilDay = until;
  out.source = a.effect.source || '';
  return out;
}
function _anAddEffect(a, morale, reputation, days, source) {
  var cur = annualEffect();
  a.effect = {
    morale: _anClamp(cur.morale + morale, AN_EFFECT_CAP.moraleMin, AN_EFFECT_CAP.moraleMax),
    reputation: _anClamp(cur.reputation + reputation, AN_EFFECT_CAP.repMin, AN_EFFECT_CAP.repMax),
    untilDay: Math.max(cur.untilDay || 0, _anToday() + days),
    source: source
  };
  return a.effect;
}

/* ================= 年终总结：读真实年度账目 ================= */
/* 某年营收 / 利润：企业档案年度账目 → 月账 → 每日总账 → 每日营业留存。
 * 都读不到记 null 并注明，绝不估算。 */
function _anYearFinance(year) {
  try {
    if (typeof histYearFinance === 'function') {
      var f = histYearFinance(year);
      if (f && (_anNum(f.revYuan) != null || _anNum(f.profitYuan) != null)) {
        return { revYuan: _anNum(f.revYuan), profitYuan: _anNum(f.profitYuan), note: f.note || '' };
      }
    }
  } catch (e) {}
  try {
    if (typeof finLedgerMonths === 'function') {
      var rows = finLedgerMonths(year, '').filter(function (r) {
        return r && _anNum(r.revC) != null && _anNum(r.netC) != null && (r.days || 0) > 0;
      });
      if (rows.length) {
        var revC = 0, netC = 0;
        rows.forEach(function (r) { revC += r.revC; netC += r.netC; });
        return { revYuan: Math.round(revC / 100), profitYuan: Math.round(netC / 100),
          note: rows.length >= 12 ? '按全年 12 个月月账汇总。'
            : '月账只留了 ' + rows.length + ' 个月，营收与利润只算这 ' + rows.length + ' 个月。' };
      }
    }
  } catch (e) {}
  var st = _anState();
  var jd = (st && st.money && st.money.journalDaily && typeof st.money.journalDaily === 'object') ? st.money.journalDaily : {};
  var days = Object.keys(jd).map(function (k) { return +k; }).filter(function (d) {
    return isFinite(d) && jd[d] && jd[d].byAcct && _anYearOf(d) === year;
  });
  if (days.length) {
    var rev = 0, net = 0, hasRev = false;
    days.forEach(function (d) {
      var ba = jd[d].byAcct;
      if (ba.rev_store && _anNum(ba.rev_store.inC) != null) { rev += ba.rev_store.inC; hasRev = true; }
      net += (_anNum(jd[d].inC) || 0) - (_anNum(jd[d].outC) || 0);
    });
    return { revYuan: hasRev ? Math.round(rev / 100) : null, profitYuan: Math.round(net / 100),
      note: '按留存的 ' + days.length + ' 天总账汇总，利润为这 ' + days.length + ' 天的净进出。' };
  }
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
      var hs = SIM.cashHistory.filter(function (h) {
        return h && typeof h.day === 'number' && _anYearOf(h.day) === year;
      });
      if (hs.length) {
        var r2 = 0, p2 = 0;
        hs.forEach(function (h) { r2 += h.rev || 0; p2 += h.profit || 0; });
        return { revYuan: Math.round(r2), profitYuan: Math.round(p2),
          note: '按留存的 ' + hs.length + ' 天每日营业汇总。' };
      }
    }
  } catch (e) {}
  return { revYuan: null, profitYuan: null, note: '这一年的账目没有留全，营收和利润暂缺。' };
}
/* 年终总结（只读，不落键）：营收 / 利润 / 门店数与变化，读不到标暂无。 */
function anSummary(year) {
  year = (_anNum(year) != null) ? Math.round(year) : _anYearOf(_anToday());
  var fin = _anYearFinance(year);
  var storesNow = _anStoreTotal();
  /* 门店变化的对照：上一次大会记下的门店数，没有就看企业档案上年末 */
  var storesBefore = null, beforeText = '';
  var a = _anPeek();
  if (a && Array.isArray(a.past)) {
    for (var i = 0; i < a.past.length; i++) {
      var p = a.past[i];
      if (p && p.year < year && _anNum(p.storesEnd) != null) { storesBefore = p.storesEnd; beforeText = p.year + ' 年大会时'; break; }
    }
  }
  if (storesBefore == null) {
    try {
      var yearly = _anState() && _anState().history && _anState().history.yearly;
      if (Array.isArray(yearly)) {
        yearly.forEach(function (e) {
          if (e && e.year === year - 1 && _anNum(e.storesEnd) != null) {
            storesBefore = e.storesEnd; beforeText = (year - 1) + ' 年末';
          }
        });
      }
    } catch (e) {}
  }
  var delta = (storesNow != null && storesBefore != null) ? storesNow - storesBefore : null;
  var text = year + ' 年营收 ' + _anMoney(fin.revYuan) + '，利润 ' + _anMoney(fin.profitYuan) +
    '，门店 ' + (storesNow == null ? '暂无' : storesNow + ' 家') +
    (delta == null ? '（比此前多了还是少了，暂无对照）'
      : '（比' + beforeText + (delta >= 0 ? '多了 ' : '少了 ') + Math.abs(delta) + ' 家）') + '。' + fin.note;
  return { year: year, revYuan: fin.revYuan, profitYuan: fin.profitYuan, note: fin.note,
    storesNow: storesNow, storesBefore: storesBefore, storesDelta: delta, text: text };
}

/* ================= 表彰人选：按真实绩效 / 真实经营数 ================= */
/* 优秀店长：员工名册里职务带「店长」或正是某家店店长的人，按绩效排；
 * 优秀门店：有营收或利润记录的店，按利润、营收、健康排。只读不落键。 */
function anAwardCandidates(scaleId) {
  var scale = _anScale(scaleId) || AN_SCALES[1];
  var mgrNames = {};
  _anStores().forEach(function (s) { if (s.mgr) mgrNames[String(s.mgr)] = s; });
  var managers = _anEmployees().filter(function (e) {
    if (_anNum(e.perf) == null || !e.name) return false;
    var pos = String(e.pos || '') + ' ' + String(e.slot || '');
    return pos.indexOf('店长') >= 0 || !!mgrNames[String(e.name)];
  }).sort(function (x, y) { return y.perf - x.perf; });
  var stores = _anStores().filter(function (s) {
    return _anNum(s.revenue) != null || _anNum(s.profit) != null;
  }).sort(function (x, y) {
    var px = _anNum(x.profit) != null ? x.profit : -Infinity;
    var py = _anNum(y.profit) != null ? y.profit : -Infinity;
    if (py !== px) return py - px;
    var rx = _anNum(x.revenue) || 0, ry = _anNum(y.revenue) || 0;
    if (ry !== rx) return ry - rx;
    return (_anNum(y.health) || 0) - (_anNum(x.health) || 0);
  });
  var mgrSlots = Math.ceil(scale.maxAwards / 2);
  var awards = [];
  managers.slice(0, mgrSlots).forEach(function (e) {
    var store = mgrNames[String(e.name)];
    awards.push({ kind: 'manager', name: String(e.name), storeName: store ? String(store.name || '') : '',
      perf: e.perf, bonus: scale.bonusEach,
      text: '优秀店长 ' + e.name + (store ? '（' + store.name + '）' : '') + '，绩效 ' + e.perf + ' 分' });
  });
  stores.slice(0, scale.maxAwards - awards.length).forEach(function (s) {
    awards.push({ kind: 'store', name: String(s.name || '未命名门店'), storeId: s.id,
      revenue: _anNum(s.revenue), profit: _anNum(s.profit), health: _anNum(s.health), bonus: scale.bonusEach,
      text: '优秀门店 ' + (s.name || '未命名门店') +
        (_anNum(s.profit) != null ? '，今日利润 ' + _anMoney(s.profit) : '') +
        (_anNum(s.revenue) != null ? '，今日营收 ' + _anMoney(s.revenue) : '') });
  });
  return { scaleId: scale.id, awards: awards,
    totalBonus: awards.reduce(function (n, x) { return n + x.bonus; }, 0),
    managersFound: managers.length, storesFound: stores.length };
}

/* ================= 筹备 / 取消 / 召开 ================= */
function anOverview() {
  var a = _anPeek();
  var today = _anToday();
  var year = _anYearOf(today);
  var cur = (a && a.current && typeof a.current === 'object') ? a.current : null;
  var past = (a && Array.isArray(a.past)) ? a.past : [];
  var heldThisYear = past.some(function (p) { return p && p.year === year; });
  var last = past.length ? past[0] : null;
  var goals = (a && Array.isArray(a.goals)) ? a.goals : [];
  return {
    started: !!a, year: year, today: today,
    scales: AN_SCALES.map(function (s) {
      return { id: s.id, label: s.label, budget: s.budget, prepDays: s.prepDays,
        maxAwards: s.maxAwards, bonusEach: s.bonusEach, partyCost: s.partyCost, desc: s.desc };
    }),
    current: cur ? { id: cur.id, year: cur.year, scaleId: cur.scaleId, scaleLabel: (_anScale(cur.scaleId) || {}).label || '',
      budget: cur.budget, prepStartDay: cur.prepStartDay, holdDay: cur.holdDay, state: cur.state,
      daysLeft: Math.max(0, cur.holdDay - today) } : null,
    canPrepare: !cur && !heldThisYear,
    heldThisYear: heldThisYear,
    lastMeeting: last,
    past: past.slice(),
    goals: goals.slice(),
    pendingGoal: goals.filter(function (g) { return g && !g.reviewedDay; })[0] || null,
    archive: (a && Array.isArray(a.archive)) ? a.archive.slice() : [],
    effect: annualEffect(),
    summary: anSummary(year),
    partyAvailable: !!(last && !last.partyDone && today - last.heldDay <= AN_PARTY_WINDOW),
    goalAvailable: !!(last && today - last.heldDay <= AN_GOAL_WINDOW &&
      !goals.some(function (g) { return g && g.forYear === last.year + 1; }))
  };
}
/* 筹备：选规模、预算真扣、记筹备期；一年只开一场，钱不够什么都不改。 */
function anPrepare(scaleId) {
  var scale = _anScale(scaleId);
  if (!scale) return { ok: false, reason: '先选一个规模：简办、常规还是盛大。' };
  var ov = anOverview();
  if (ov.current) return { ok: false, reason: ov.current.year + ' 年的大会已经在筹备了，先把这一场办完。' };
  if (ov.heldThisYear) return { ok: false, reason: ov.year + ' 年的大会已经开过了，明年再办。' };
  var cash = _anCash();
  if (cash == null || cash < scale.budget) {
    return { ok: false, reason: '账上现金不够：' + scale.label + '筹备要 ' + _anMoney(scale.budget) + '，账上只有 ' + _anMoney(cash) + '。可以先选简办。' };
  }
  if (!_anSpend(scale.budget, ov.year + ' 年年度经营大会筹备（' + scale.label + '）', 'prepare-' + ov.year, 'misc')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var a = _anEnsure();
  if (!a) return { ok: false, reason: '眼下记不下，稍后再试。' };
  a.seq += 1;
  var today = _anToday();
  a.current = { id: 'annual-' + a.seq, year: ov.year, scaleId: scale.id, budget: scale.budget,
    prepStartDay: today, holdDay: today + scale.prepDays, state: 'preparing' };
  a.lastDay = Math.max(_anNum(a.lastDay) || 0, today);
  _anLog(a, ov.year + ' 年年度经营大会开始筹备（' + scale.label + '），预算 ' + _anMoney(scale.budget) +
    ' 已付，筹备 ' + scale.prepDays + ' 天，' + _anDateText(a.current.holdDay) + ' 可以开会。');
  _anBump();
  return { ok: true, id: a.current.id, year: ov.year, scaleId: scale.id, budget: scale.budget,
    holdDay: a.current.holdDay, prepDays: scale.prepDays };
}
/* 取消：按还没用掉的筹备天数退回剩下的预算，已花掉的不退。 */
function anCancel() {
  var a = _anPeek();
  var cur = a && a.current;
  if (!cur) return { ok: false, reason: '眼下没有在筹备的大会。' };
  var scale = _anScale(cur.scaleId);
  var prepDays = scale ? scale.prepDays : Math.max(1, cur.holdDay - cur.prepStartDay);
  var daysLeft = Math.max(0, cur.holdDay - _anToday());
  var refund = Math.floor(cur.budget * Math.min(daysLeft, prepDays) / prepDays);
  if (refund > 0 && !_anEarn(refund, cur.year + ' 年年度经营大会取消退回', 'cancel-' + cur.year)) {
    return { ok: false, reason: '退回的钱没入账，取消先缓一缓。' };
  }
  var spent = cur.budget - refund;
  a.current = null;
  _anLog(a, cur.year + ' 年年度经营大会取消筹备，退回 ' + _anMoney(refund) +
    (spent > 0 ? '，已经花掉的 ' + _anMoney(spent) + ' 不退。' : '，预算全数退回。'));
  _anBump();
  return { ok: true, year: cur.year, refund: refund, spent: spent };
}
/* 召开：筹备到期才能开；年终总结读真实账目，表彰奖金真扣真发
 * （opts.awards === false 时只开会不颁奖）；纪要进企业档案与本域。
 * 顺带把到期的来年目标复盘掉（日界没挂时也不漏）。 */
function anHold(opts) {
  var a = _anPeek();
  var cur = a && a.current;
  if (!cur) return { ok: false, reason: '眼下没有筹备好的大会，先筹备再召开。' };
  var today = _anToday();
  if (today < cur.holdDay) {
    return { ok: false, reason: '还在筹备中，还剩 ' + (cur.holdDay - today) + ' 天，' + _anDateText(cur.holdDay) + ' 才能开会。' };
  }
  var scale = _anScale(cur.scaleId) || AN_SCALES[1];
  var withAwards = !(opts && opts.awards === false);
  var cand = withAwards ? anAwardCandidates(cur.scaleId) : { awards: [], totalBonus: 0 };
  if (cand.totalBonus > 0) {
    var cash = _anCash();
    if (cash == null || cash < cand.totalBonus) {
      return { ok: false, reason: '账上现金不够发奖金：表彰共要 ' + _anMoney(cand.totalBonus) +
        '，账上只有 ' + _anMoney(cash) + '。等回款再开，或只开会不颁奖。', totalBonus: cand.totalBonus };
    }
    if (!_anSpend(cand.totalBonus, cur.year + ' 年年度经营大会表彰奖金', 'awards-' + cur.year, 'labor')) {
      return { ok: false, reason: '奖金没发出去，先看看账上现金。', totalBonus: cand.totalBonus };
    }
  }
  var summary = anSummary(cur.year);
  var reviews = _anReviewDueGoals(a, today);
  var record = { id: cur.id, year: cur.year, scaleId: cur.scaleId, scaleLabel: scale.label,
    budget: cur.budget, prepStartDay: cur.prepStartDay, heldDay: today, heldDate: _anDateText(today),
    summary: summary, awards: cand.awards, totalBonus: cand.totalBonus,
    storesEnd: summary.storesNow, partyDone: false, partyCost: 0 };
  a.past.unshift(record);
  if (a.past.length > AN_PAST_CAP) a.past.length = AN_PAST_CAP;
  a.current = null;
  var awardText = cand.awards.length
    ? '表彰 ' + cand.awards.map(function (x) { return x.text; }).join('；') + '，奖金共 ' + _anMoney(cand.totalBonus) + ' 已发。'
    : (withAwards ? '今年没有够格的表彰人选（绩效与门店经营记录暂缺），没有发奖金。' : '本场只开会，没有颁奖。');
  var detail = summary.text + awardText +
    (reviews.length ? '会上复盘了此前定下的目标：' + reviews.map(function (r) { return r.text; }).join('；') + '。' : '');
  var entry = _anArchive(a, '荣誉', cur.year + ' 年年度经营大会召开', detail, cur.budget + cand.totalBonus);
  _anLog(a, cur.year + ' 年年度经营大会开完了。' + summary.text + awardText);
  _anBump();
  return { ok: true, record: record, summary: summary, awards: cand.awards,
    totalBonus: cand.totalBonus, reviews: reviews, inHistory: entry.inHistory };
}

/* ================= 来年目标宣誓与复盘 ================= */
/* 会后定目标：明年营收目标（元）与明年门店总数目标，至少定一样。 */
function anSetGoal(revenueTarget, storeTarget) {
  var a = _anPeek();
  var last = a && Array.isArray(a.past) && a.past.length ? a.past[0] : null;
  if (!last) return { ok: false, reason: '先把今年的大会开完，会上再定来年的目标。' };
  var today = _anToday();
  if (today - last.heldDay > AN_GOAL_WINDOW) {
    return { ok: false, reason: '大会已经过去 ' + (today - last.heldDay) + ' 天，定目标的时机过了，等下一次大会再定。' };
  }
  var forYear = last.year + 1;
  if (a.goals.some(function (g) { return g && g.forYear === forYear; })) {
    return { ok: false, reason: forYear + ' 年的目标已经定下了，说出口的话不改。' };
  }
  var rev = (_anNum(+revenueTarget) > 0) ? Math.round(+revenueTarget) : null;
  var stores = (_anNum(+storeTarget) > 0) ? Math.round(+storeTarget) : null;
  if (rev == null && stores == null) return { ok: false, reason: '营收目标和门店目标至少定一样，数字要大于零。' };
  if (stores != null && stores > 1000) return { ok: false, reason: '门店目标定得太离谱，先定个够得着的数。' };
  a.seq += 1;
  var goal = { id: 'goal-' + a.seq, forYear: forYear, setDay: today, setAtMeeting: last.id,
    revenueTarget: rev, storeTarget: stores,
    baselineStores: _anStoreTotal(), baselineRevYuan: last.summary ? last.summary.revYuan : null,
    reviewedDay: null, verdict: null, actualRevYuan: null, actualStores: null, text: '' };
  a.goals.unshift(goal);
  var detail = forYear + ' 年目标：' +
    (rev != null ? '营收 ' + _anMoney(rev) : '') +
    (rev != null && stores != null ? '，' : '') +
    (stores != null ? '门店达到 ' + stores + ' 家' : '') +
    '。在 ' + last.year + ' 年年度经营大会上当众定下，明年大会复盘。';
  _anArchive(a, '战略', '定下 ' + forYear + ' 年经营目标', detail, null);
  _anLog(a, detail);
  _anBump();
  return { ok: true, goal: goal };
}
function _anReviewGoal(a, goal, day) {
  var fin = _anYearFinance(goal.forYear);
  var actualStores = _anStoreTotal();
  var revMet = goal.revenueTarget == null ? null
    : (fin.revYuan == null ? null : fin.revYuan >= goal.revenueTarget);
  var storeMet = goal.storeTarget == null ? null
    : (actualStores == null ? null : actualStores >= goal.storeTarget);
  var judged = [revMet, storeMet].filter(function (x) { return x != null; });
  var verdict, morale = 0, rep = 0;
  if (!judged.length) verdict = '账目暂无';
  else if (judged.every(function (x) { return x; })) { verdict = '达成'; morale = 3; rep = 2; }
  else if (judged.some(function (x) { return x; })) { verdict = '达成一半'; morale = 1; rep = 1; }
  else { verdict = '未达成'; morale = -2; rep = -1; }
  goal.reviewedDay = day;
  goal.verdict = verdict;
  goal.actualRevYuan = fin.revYuan;
  goal.actualStores = actualStores;
  goal.text = goal.forYear + ' 年目标复盘：' +
    (goal.revenueTarget != null
      ? '营收目标 ' + _anMoney(goal.revenueTarget) + '，实际 ' + _anMoney(fin.revYuan) +
        (revMet == null ? '（账目暂无，没法判定）' : revMet ? '，达成' : '，没达成') + '；' : '') +
    (goal.storeTarget != null
      ? '门店目标 ' + goal.storeTarget + ' 家，实际 ' + (actualStores == null ? '暂无' : actualStores + ' 家') +
        (storeMet == null ? '（暂无对照）' : storeMet ? '，达成' : '，没达成') + '；' : '') +
    '结论：' + verdict + '。';
  if (morale || rep) _anAddEffect(a, morale, rep, 180, goal.forYear + ' 年目标复盘');
  _anArchive(a, verdict === '达成' ? '荣誉' : '战略', goal.forYear + ' 年目标复盘：' + verdict, goal.text, null);
  _anLog(a, goal.text);
  return { goal: goal, verdict: verdict, text: goal.text, morale: morale, reputation: rep };
}
/* 到期复盘：目标年份过完（进入下一年）就结算；没到期的一概不动。 */
function _anReviewDueGoals(a, day) {
  var out = [];
  (a.goals || []).forEach(function (g) {
    if (!g || g.reviewedDay) return;
    if (day >= _anDayOfDate(g.forYear + 1, 1, 1)) out.push(_anReviewGoal(a, g, day));
  });
  return out;
}
function anGoals() {
  var a = _anPeek();
  return (a && Array.isArray(a.goals)) ? a.goals.slice() : [];
}

/* ================= 员工晚会 ================= */
function anParty() {
  var a = _anPeek();
  var last = a && Array.isArray(a.past) && a.past.length ? a.past[0] : null;
  if (!last) return { ok: false, reason: '先把今年的大会开完，晚会跟在大会后面办。' };
  if (last.partyDone) return { ok: false, reason: last.year + ' 年的员工晚会已经办过了。' };
  var today = _anToday();
  if (today - last.heldDay > AN_PARTY_WINDOW) {
    return { ok: false, reason: '大会已经过去 ' + (today - last.heldDay) + ' 天，晚会再办就不应景了。' };
  }
  var scale = _anScale(last.scaleId) || AN_SCALES[1];
  var cash = _anCash();
  if (cash == null || cash < scale.partyCost) {
    return { ok: false, reason: '账上现金不够办晚会：要 ' + _anMoney(scale.partyCost) + '，账上只有 ' + _anMoney(cash) + '。' };
  }
  if (!_anSpend(scale.partyCost, last.year + ' 年员工晚会', 'party-' + last.year, 'misc')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  last.partyDone = true;
  last.partyCost = scale.partyCost;
  last.partyDay = today;
  var eff = _anAddEffect(a, scale.partyMorale, 0, 90, last.year + ' 年员工晚会');
  _anArchive(a, '荣誉', last.year + ' 年员工晚会',
    '大会之后办了员工晚会，花了 ' + _anMoney(scale.partyCost) + '，大家热热闹闹聚了一场，士气正旺。', scale.partyCost);
  _anLog(a, last.year + ' 年员工晚会办完了，花了 ' + _anMoney(scale.partyCost) + '，大家士气正旺。');
  _anBump();
  return { ok: true, year: last.year, cost: scale.partyCost, morale: scale.partyMorale, effect: annualEffect() };
}

/* ================= 日界推进 / 读档自愈 ================= */
/* 日界推进（集成组在日界挂载）：筹备到期提醒可以开会、目标到期复盘、
 * 士气口碑影响过期归零。幂等：同一天重复调不重复结算；没落键
 * （玩家从没动过）直接返回，开局零变化。 */
function annualV250Tick(day) {
  var a = _anPeek();
  if (!a) return { changed: false, reason: 'not-started' };
  day = (_anNum(day) != null) ? Math.round(day) : _anDay();
  var last = (_anNum(a.lastDay) != null) ? Math.round(a.lastDay) : day;
  if (day <= last) return { changed: false, reason: 'already' };
  a.lastDay = day; /* 先推进「今天」，复盘与纪要都记在这一天 */
  var events = [];
  if (a.current && a.current.state === 'preparing' && day >= a.current.holdDay) {
    a.current.state = 'ready';
    events.push(a.current.year + ' 年年度经营大会筹备好了，可以召开了。');
  }
  var reviews = _anReviewDueGoals(a, day);
  reviews.forEach(function (r) { events.push(r.text); });
  if (a.effect && _anNum(a.effect.untilDay) != null && a.effect.untilDay < day &&
      ((a.effect.morale || 0) !== 0 || (a.effect.reputation || 0) !== 0)) {
    a.effect = { morale: 0, reputation: 0, untilDay: null, source: '' };
    events.push('大会带来的那股劲儿慢慢平复下来，日子照常过。');
  }
  a.lastDay = day;
  events.forEach(function (t) { _anLog(a, t); });
  _anBump();
  return { changed: true, day: day, days: day - last, events: events, reviews: reviews };
}
/* 读档后自愈：残缺字段清掉/补齐，合法记录原样保留；没这个键什么都不做。 */
function annualRestore() {
  var st = _anState();
  if (!st || !st.annual) return false;
  if (typeof st.annual !== 'object' || Array.isArray(st.annual)) { delete st.annual; return true; }
  var a = st.annual;
  if (a.current && (typeof a.current !== 'object' || !_anScale(a.current.scaleId) ||
      _anNum(a.current.year) == null || _anNum(a.current.holdDay) == null ||
      _anNum(a.current.prepStartDay) == null || !(_anNum(a.current.budget) > 0) ||
      (a.current.state !== 'preparing' && a.current.state !== 'ready'))) {
    a.current = null;
  }
  if (!Array.isArray(a.past)) a.past = [];
  a.past = a.past.filter(function (p) {
    return p && typeof p === 'object' && _anNum(p.year) != null && _anNum(p.heldDay) != null;
  }).slice(0, AN_PAST_CAP);
  a.past.forEach(function (p) {
    if (!Array.isArray(p.awards)) p.awards = [];
    if (typeof p.partyDone !== 'boolean') p.partyDone = !!p.partyDone;
  });
  if (!Array.isArray(a.goals)) a.goals = [];
  a.goals = a.goals.filter(function (g) {
    return g && typeof g === 'object' && _anNum(g.forYear) != null &&
      ((_anNum(g.revenueTarget) > 0) || (_anNum(g.storeTarget) > 0));
  });
  if (!Array.isArray(a.archive)) a.archive = [];
  a.archive = a.archive.filter(function (e) {
    return e && typeof e === 'object' && e.title;
  }).slice(0, AN_ARCHIVE_CAP);
  if (!a.effect || typeof a.effect !== 'object') a.effect = { morale: 0, reputation: 0, untilDay: null, source: '' };
  a.effect.morale = _anClamp(Math.round(_anNum(a.effect.morale) || 0), AN_EFFECT_CAP.moraleMin, AN_EFFECT_CAP.moraleMax);
  a.effect.reputation = _anClamp(Math.round(_anNum(a.effect.reputation) || 0), AN_EFFECT_CAP.repMin, AN_EFFECT_CAP.repMax);
  if (_anNum(a.effect.untilDay) == null) { a.effect.untilDay = null; a.effect.morale = 0; a.effect.reputation = 0; }
  if (_anNum(a.lastDay) == null) a.lastDay = _anDay();
  if (_anNum(a.seq) == null) a.seq = a.past.length + a.goals.length;
  if (!Array.isArray(a.log)) a.log = [];
  return true;
}

/* ================= 界面（按钮 onclick 调 GAME.mut.annual.*） ================= */
function annualHTML() {
  var ov = anOverview();
  var h = '<div class="miniCard glass" style="margin-top:12px"><h4>年度经营大会</h4>';
  h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '一年开一场：把这一年的账摆出来讲清楚，表彰干得好的店长和门店，' +
    '再当众定下明年的目标。筹备要花钱、要等日子，奖金和晚会也都是真金白银。</div>';
  /* 今年的账（只读现算） */
  h += '<div class="kvR"><span>' + _anEsc(ov.summary.text) + '</span></div>';
  if (ov.effect.active) {
    h += '<div style="font-size:12.5px;font-weight:800;line-height:1.7;margin-top:6px">' +
      _anEsc(ov.effect.source || '大会') + '带来的劲儿还在：士气' +
      (ov.effect.morale >= 0 ? '旺 +' : '低 ') + ov.effect.morale +
      (ov.effect.reputation ? '，口碑' + (ov.effect.reputation >= 0 ? '涨 +' : '跌 ') + ov.effect.reputation : '') +
      '，到 ' + _anEsc(_anDateText(ov.effect.untilDay)) + ' 前都算数。</div>';
  }
  if (ov.current) {
    var cur = ov.current;
    h += '<div style="font-size:12.5px;font-weight:800;line-height:1.7;margin-top:8px">' +
      cur.year + ' 年大会筹备中（' + _anEsc(cur.scaleLabel) + '，预算 ' + _anMoney(cur.budget) + ' 已付），' +
      (cur.daysLeft > 0 ? '还剩 ' + cur.daysLeft + ' 天，' + _anEsc(_anDateText(cur.holdDay)) + ' 可以开会。'
                        : '已经筹备好了，随时可以召开。') + '</div>';
    var cand = anAwardCandidates(cur.scaleId);
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      (cand.awards.length
        ? '眼下够格受表彰的：' + cand.awards.map(function (x) { return _anEsc(x.text); }).join('；') +
          '。奖金共 ' + _anMoney(cand.totalBonus) + '，召开时发放。'
        : '眼下还挑不出够格受表彰的人，店长们的成绩和各店的经营记录还不够齐；先把会开起来，表彰等明年再说。') + '</div>';
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
      '<button class="actBtn blue" style="min-height:44px" data-an-act="hold">召开大会并颁奖</button>' +
      '<button class="actBtn" style="min-height:44px" data-an-act="hold-noawards">只开会不颁奖</button>' +
      '<button class="actBtn" style="min-height:44px" data-an-act="cancel">取消筹备（按剩余天数退钱）</button></div>';
  } else if (ov.heldThisYear) {
    h += '<div style="font-size:12.5px;font-weight:800;line-height:1.7;margin-top:8px">' +
      ov.year + ' 年的大会已经开过了，明年再办。</div>';
  } else {
    var scaleBtns = '', scaleRows = '';
    ov.scales.forEach(function (s) {
      scaleBtns += '<button class="actBtn" style="min-height:44px" data-an-act="prepare:' + s.id + '">' +
        '筹备' + _anEsc(s.label) + '大会 ' + _anMoney(s.budget) + ' · 筹备 ' + s.prepDays + ' 天</button>';
      scaleRows += '<div class="kvR"><span><b>' + _anEsc(s.label) + '</b> <small style="color:var(--mut)">' +
        _anEsc(s.desc) + '表彰最多 ' + s.maxAwards + ' 个，每人奖金 ' + _anMoney(s.bonusEach) +
        '，晚会另花 ' + _anMoney(s.partyCost) + '。</small></span></div>';
    });
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + scaleBtns + '</div>' + scaleRows;
  }
  /* 上一场大会：纪要、定目标、办晚会 */
  var last = ov.lastMeeting;
  if (last) {
    h += '<h4 style="margin-top:16px">' + last.year + ' 年大会纪要</h4>' +
      '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      _anEsc(last.heldDate || '') + ' 召开（' + _anEsc(last.scaleLabel || '') + '，预算 ' + _anMoney(last.budget) + '）。' +
      _anEsc(last.summary ? last.summary.text : '') +
      ((last.awards && last.awards.length)
        ? '表彰：' + last.awards.map(function (x) { return _anEsc(x.text); }).join('；') +
          '，奖金共 ' + _anMoney(last.totalBonus) + ' 已发。'
        : '本场没有颁奖。') +
      (last.partyDone ? '员工晚会办过了，花了 ' + _anMoney(last.partyCost) + '。' : '') + '</div>';
    if (ov.goalAvailable) {
      h += '<div style="margin-top:8px;font-size:12.5px;font-weight:800;line-height:1.7">' +
        '当众定下 ' + (last.year + 1) + ' 年的目标，明年大会复盘：</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center">' +
        '<label style="font-size:12.5px;font-weight:700">营收目标（元）<input id="anGoalRev" type="number" min="0" style="min-height:44px" placeholder="如 30000000"></label>' +
        '<label style="font-size:12.5px;font-weight:700">门店总数目标（家）<input id="anGoalStores" type="number" min="0" style="min-height:44px" placeholder="如 80"></label>' +
        '<button class="actBtn blue" style="min-height:44px" data-an-act="goal">宣誓定目标</button></div>';
    }
    if (ov.partyAvailable) {
      var pScale = _anScale(last.scaleId) || AN_SCALES[1];
      h += '<div style="margin-top:8px"><button class="actBtn" style="min-height:44px" data-an-act="party">' +
        '办员工晚会 ' + _anMoney(pScale.partyCost) + '</button>' +
        '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6;margin-top:4px">' +
        '请大家吃一顿、热闹一场，士气能旺一阵子。大会后 ' + AN_PARTY_WINDOW + ' 天内办才应景。</div></div>';
    }
  }
  /* 目标与复盘：最近定下的 3 个摆在明处，往年的收起来点开看 */
  if (ov.goals.length) {
    var goalRow = function (g) {
      return '<div class="kvR"><span>' + g.forYear + ' 年：' +
        (g.revenueTarget != null ? '营收 ' + _anMoney(g.revenueTarget) : '') +
        (g.revenueTarget != null && g.storeTarget != null ? '，' : '') +
        (g.storeTarget != null ? '门店达到 ' + g.storeTarget + ' 家' : '') +
        (g.reviewedDay ? '。' + _anEsc(g.text || ('复盘结论：' + g.verdict))
                        : '。还没到复盘的时候，' + g.forYear + ' 年过完再看。') + '</span></div>';
    };
    var recentGoals = ov.goals.slice(-3);
    var olderGoals = ov.goals.slice(0, Math.max(0, ov.goals.length - 3));
    h += '<h4 style="margin-top:16px">定下的目标</h4>' + recentGoals.map(goalRow).join('');
    if (olderGoals.length) {
      h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800;padding:10px 0;min-height:44px">' +
        '往年定下的目标（' + olderGoals.length + ' 个，点开看，再点收起）</summary>' +
        olderGoals.map(goalRow).join('') + '</details>';
    }
  } else if (last && !ov.goalAvailable) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:8px">' +
      '还没当众定过明年的目标。下一场大会开完，趁大家都在，把营收和门店数当众说定，明年才好对着看。</div>';
  }
  /* 往年纪要 */
  if (ov.archive.length) {
    var archiveRow = function (e) {
      return '<div class="kvR"><span><b>' + _anEsc(e.title) + '</b> <small style="color:var(--mut)">' +
        _anEsc(e.date || '') + '</small><br>' + _anEsc(e.detail || '') + '</span></div>';
    };
    h += '<h4 style="margin-top:16px">大会留下的记录</h4>' + ov.archive.slice(0, 6).map(archiveRow).join('');
    if (ov.archive.length > 6) {
      h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800;padding:10px 0;min-height:44px">' +
        '更早的大会记录（' + (ov.archive.length - 6) + ' 条，点开看，再点收起）</summary>' +
        ov.archive.slice(6).map(archiveRow).join('') + '</details>';
    }
  } else if (!last) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:8px">' +
      '还没有开过年度大会。挑个规模筹备起来，今年的账、今年的功臣，都摆到台面上讲。</div>';
  }
  h += '<div id="anMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 digital.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.annualOverview) {
      GAME.sel.annualOverview = anOverview;
      GAME.sel.annualSummary = anSummary;
      GAME.sel.annualEffect = annualEffect;
      GAME.sel.annualGoals = anGoals;
      GAME.sel.annualAwardCandidates = anAwardCandidates;
    }
    if (GAME.mut && !GAME.mut.annual) {
      GAME.mut.annual = { prepare: anPrepare, cancel: anCancel, hold: anHold,
        setGoal: anSetGoal, party: anParty };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/annual.js，建议放在 history/history.js
 *    区块之后（纪要经 histRecord 进企业档案、总结借 histYearFinance 读
 *    年度账目；两者都 typeof 守卫，缺了纪要只留本域 archive、总结改读
 *    月账 / 每日总账 / 每日营业）。全局名：AN_SCALES / an* 函数 /
 *    annualEffect / annualV250Tick / annualRestore / annualHTML。
 * 2) 日界 tick：在日界推进处调 annualV250Tick(day)（幂等；玩家没动过
 *    时零变化）。筹备到期只提醒、等玩家亲手召开；目标年份过完自动
 *    复盘。士气 / 口碑影响只读 annualEffect() 的 morale / reputation
 *    （已封顶、过期归零），接到员工满意度 / 顾客口碑时不要再叠一份。
 * 3) save.js 恢复段加一行（同 digital 手法，format 仍为 1）：
 *      if (g && g.annual) { try { GAME.state.annual = _saveClone(g.annual);
 *        if (typeof annualRestore === 'function') annualRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.annual 一个（current / past /
 *    goals / archive / effect / lastDay / seq / log 全在里面）。不加这
 *    一行，大会记录只在本次打开期间有效，读档回开局样子（不丢档）。
 * 4) 界面挂载：CEO 办公室或总览拼 annualHTML()；按钮 onclick 直调
 *    GAME.mut.annual.prepare(scaleId) / .cancel() / .hold() /
 *    .hold({awards:false}) / .setGoal(营收, 门店数)（读 #anGoalRev /
 *    #anGoalStores）/ .party()，宿主在调用后重渲染本卡片，失败时把
 *    返回的 reason 写进 #anMsg。 */
