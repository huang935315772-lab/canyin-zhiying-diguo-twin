/* ================= 集团战略峰会（sandbox/summit.js）v2.60 =================
 * 老板亲手办三件事，默认开局零变化：没办过就不落键
 * （GAME.state.summit），只读与渲染不落键、不动现金；第一次
 * 成功召开复盘 / 定规划 / 梳理牌子才落键。
 *
 *  1) 年度战略复盘：一年一场，筹备真扣。会上摆的是真实账目：
 *     年度营收与利润读企业档案年度账目 → 月账 → 每日总账 →
 *     每日营业留存，门店数读门店登记，口碑只读顾客口碑账
 *     （GAME.state.customers.rep，只窥视不替对方建账）；哪样
 *     读不到就标暂无，绝不编数。纪要留本域一份，企业档案
 *     可用（histRecord）就同步写入，读档恢复不重放纪要。
 *
 *  2) 三年滚动规划：亲手定下第三年的营收 / 门店 / 利润目标，
 *     按年分解到往后三年（有真实家底就从家底爬到目标，家底
 *     读不到就按目标三等分爬坡并明说），定规划真扣。往后每
 *     过一年可以滚动修编一次：窗口往后滚一年、定新的第三年
 *     目标，修编真扣，旧目标留痕不抹。规划年份过完后亲手
 *     复盘达成与否，实际数读真实账目，读不到不下结论、等
 *     账齐了再复盘。
 *
 *  3) 集团牌子梳理：只读窥视牌子名册（GAME.state.brands
 *     .list，不调用对方建账入口）与门店归属（brandId 缺省按
 *     主牌子算、接纳清单 storeIds 也算归属），现算每块牌子
 *     挂了几家店、在哪些城市、店里营收利润几何。梳理动作
 *     真扣，给出招牌分工建议并落成执行台账，办完一项亲手
 *     勾掉一项。名册与门店都读不到就不收费、不梳理。
 *
 * 现金进出全走公司总账（GAME.mut.money.spend），整笔办、
 * 办不动整笔拒绝、零副作用。日界推进走 summitV260Tick(day)，
 * 幂等；没这个键时直接返回、零变化，tick 只提醒（今年复盘
 * 还没开、规划年份到复盘时候、修编窗口开了、台账事项拖
 * 久了），不替老板开会、不自动扣钱。旧档残缺字段由
 * summitRestore() 自愈，只修自己的键，换档不会把旧纪要
 * 重放到新档上。界面文案只写游戏世界里的事。
 * 加载位置建议：store.js 之后即可，其余全守卫；想让纪要进
 * 企业档案，就放在 history/history.js 之后。
 */

/* ---- 数值集中于此 ---- */
var SUMMIT_PARAMS = {
  reviewCostYuan: 120000,   // 年度战略复盘筹备一场
  planCostYuan: 80000,      // 定三年滚动规划一场
  reviseCostYuan: 50000,    // 每年滚动修编一场
  brandAuditCostYuan: 60000, // 集团牌子梳理一场
  brandAuditCooldownDays: 90, // 两次梳理至少隔这么多天
  brandTaskOverdueDays: 90,   // 台账事项拖过这么多天提醒
  maxStoreTarget: 1000,
  logCap: 80,
  recordCap: 40
};

function _smState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _smDay() { var st = _smState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _smNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _smMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _smEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _smJsId(s) { return _smEsc(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")); }
function _smCash() { var st = _smState(); return st && st.money ? _smNum(st.money.cash) : null; }
function _smSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'summit' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _smBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function _smFeed(title, body) {
  try { if (typeof feedAdd === 'function') feedAdd('CEO 办公室', '秘书', title + '：' + body, '经营'); } catch (e) {}
}
/* 先查现金够不够整笔办；不够返回拒绝理由，什么都不动。 */
function _smCashGate(amount, what) {
  var cash = _smCash();
  if (cash == null) return '账上现金读不到，先不' + what + '。';
  if (cash < amount) {
    return what + '要 ' + _smMoney(amount) + '，账上现金不够，这回先不办，什么都没动。';
  }
  return null;
}

/* ---- 日期：游戏日与年月互换（守卫，锚点第 214 天 = 2026-12-03） ---- */
function _smDateOfDay(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 11, 3 + (Math.floor(day) - 214));
}
function _smYearOfDay(day) { return _smDateOfDay(day).getFullYear(); }
function _smDateText(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _smDateOfDay(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}

/* ---- 只读现有状态（不落键）；第一次成功办事时才 _smEnsure 落键 ---- */
function _smPeek() {
  var st = _smState();
  return (st && st.summit && typeof st.summit === 'object' && !Array.isArray(st.summit)) ? st.summit : null;
}
function _smEnsure() {
  var st = _smState();
  if (!st) return null;
  if (!st.summit || typeof st.summit !== 'object' || Array.isArray(st.summit)) {
    st.summit = { reviews: [], plan: null, planHistory: [], brandAudits: [],
      archive: [], notices: {}, log: [], lastDay: _smDay(),
      lastTickDay: _smDay(), seq: 0 };
  }
  _smHeal(st.summit);
  return st.summit;
}
function _smHealPlanYear(y) {
  if (!y || typeof y !== 'object' || Array.isArray(y) || _smNum(y.year) == null) return null;
  y.year = Math.round(y.year);
  ['revTargetYuan', 'storeTarget', 'profitTargetYuan',
   'actualRevYuan', 'actualStores', 'actualProfitYuan'].forEach(function (k) {
    y[k] = _smNum(y[k]) != null ? Math.round(y[k]) : null;
  });
  if (_smNum(y.reviewedDay) == null) { y.reviewedDay = null; y.verdict = null; }
  if (typeof y.reviewText !== 'string') y.reviewText = '';
  return y;
}
function _smHealPlan(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p) || !Array.isArray(p.years)) return null;
  p.years = p.years.map(_smHealPlanYear).filter(Boolean)
    .sort(function (a, b) { return a.year - b.year; });
  if (!p.years.length) return null;
  if (_smNum(p.setDay) == null) p.setDay = _smDay();
  if (_smNum(p.baseYear) == null) p.baseYear = p.years[0].year - 1;
  if (_smNum(p.lastReviseYear) == null) p.lastReviseYear = _smYearOfDay(p.setDay);
  if (!Array.isArray(p.revisions)) p.revisions = [];
  p.revisions = p.revisions.filter(function (r) {
    return r && typeof r === 'object' && _smNum(r.day) != null;
  }).slice(-SUMMIT_PARAMS.recordCap);
  if (typeof p.note !== 'string') p.note = '';
  return p;
}
function _smHeal(s) {
  if (!Array.isArray(s.reviews)) s.reviews = [];
  s.reviews = s.reviews.filter(function (r) {
    return r && typeof r === 'object' && _smNum(r.year) != null && _smNum(r.day) != null;
  }).slice(-SUMMIT_PARAMS.recordCap);
  s.reviews.forEach(function (r) {
    if (typeof r.minutes !== 'string') r.minutes = '';
    ['revYuan', 'profitYuan', 'storesNow', 'storesDelta', 'costYuan'].forEach(function (k) {
      r[k] = _smNum(r[k]) != null ? Math.round(r[k]) : null;
    });
    r.reputation = _smNum(r.reputation) != null ? Math.round(r.reputation * 10) / 10 : null;
  });
  s.plan = _smHealPlan(s.plan);
  if (!Array.isArray(s.planHistory)) s.planHistory = [];
  s.planHistory = s.planHistory.map(_smHealPlan).filter(Boolean)
    .slice(-SUMMIT_PARAMS.recordCap);
  if (!Array.isArray(s.brandAudits)) s.brandAudits = [];
  s.brandAudits = s.brandAudits.filter(function (a) {
    return a && typeof a === 'object' && _smNum(a.day) != null;
  }).slice(-SUMMIT_PARAMS.recordCap);
  s.brandAudits.forEach(function (a) {
    if (!Array.isArray(a.rows)) a.rows = [];
    if (!Array.isArray(a.tasks)) a.tasks = [];
    a.tasks = a.tasks.filter(function (t) {
      return t && typeof t === 'object' && typeof t.id === 'string' && t.id &&
        typeof t.title === 'string' && t.title;
    });
    a.tasks.forEach(function (t) {
      if (t.status !== '已办') t.status = '待办';
      if (_smNum(t.doneDay) == null) t.doneDay = null;
      if (typeof t.detail !== 'string') t.detail = '';
    });
    if (typeof a.note !== 'string') a.note = '';
  });
  if (!Array.isArray(s.archive)) s.archive = [];
  s.archive = s.archive.filter(function (e) {
    return e && typeof e === 'object' && typeof e.title === 'string' && e.title;
  }).slice(-SUMMIT_PARAMS.recordCap);
  if (!s.notices || typeof s.notices !== 'object' || Array.isArray(s.notices)) s.notices = {};
  if (!Array.isArray(s.log)) s.log = [];
  s.log = s.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (s.log.length > SUMMIT_PARAMS.logCap) s.log = s.log.slice(s.log.length - SUMMIT_PARAMS.logCap);
  if (_smNum(s.lastDay) == null) s.lastDay = _smDay();
  if (_smNum(s.lastTickDay) == null) s.lastTickDay = _smDay();
  if (_smNum(s.seq) == null) s.seq = 0;
  return s;
}
function summitRestore() {
  var s = _smPeek();
  if (!s) return false; /* 没这个键就不落键，开局样子照旧 */
  _smHeal(s); /* 只修自己的台账，不重放纪要、不碰别家的账，防串档 */
  return true;
}
function _smLog(s, day, text, amount) {
  s.seq += 1;
  s.log.push({ id: 'sm' + s.seq, day: day, text: text, amount: Math.round(+amount || 0) });
  if (s.log.length > SUMMIT_PARAMS.logCap) s.log.splice(0, s.log.length - SUMMIT_PARAMS.logCap);
}
/* 纪要：本域 archive 必留一份；企业档案可用（histRecord）就同步写入。 */
function _smArchive(s, kind, title, detail, amountYuan) {
  var day = _smDay();
  var entry = { day: day, date: _smDateText(day), kind: kind, title: title,
    detail: detail,
    amountYuan: _smNum(amountYuan) != null ? Math.round(amountYuan) : null,
    inHistory: false };
  try {
    if (typeof histRecord === 'function') {
      entry.inHistory = !!histRecord(kind, title, detail, amountYuan);
    }
  } catch (e) {}
  s.archive.push(entry);
  if (s.archive.length > SUMMIT_PARAMS.recordCap) {
    s.archive.splice(0, s.archive.length - SUMMIT_PARAMS.recordCap);
  }
  return entry;
}

/* ================= 真实账目只读 ================= */
/* 某年营收 / 利润：企业档案年度账目 → 月账 → 每日总账 → 每日营业留存。
 * 都读不到记 null 并注明，绝不估算。 */
function _smYearFinance(year) {
  try {
    if (typeof histYearFinance === 'function') {
      var f = histYearFinance(year);
      if (f && (_smNum(f.revYuan) != null || _smNum(f.profitYuan) != null)) {
        return { revYuan: _smNum(f.revYuan), profitYuan: _smNum(f.profitYuan),
          note: typeof f.note === 'string' ? f.note : '' };
      }
    }
  } catch (e) {}
  try {
    if (typeof finLedgerMonths === 'function') {
      var rows = finLedgerMonths(year, '').filter(function (r) {
        return r && _smNum(r.revC) != null && _smNum(r.netC) != null && (r.days || 0) > 0;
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
  var st = _smState();
  var jd = (st && st.money && st.money.journalDaily &&
    typeof st.money.journalDaily === 'object') ? st.money.journalDaily : {};
  var days = Object.keys(jd).map(function (k) { return +k; }).filter(function (d) {
    return isFinite(d) && jd[d] && jd[d].byAcct && _smYearOfDay(d) === year;
  });
  if (days.length) {
    var rev = 0, net = 0, hasRev = false;
    days.forEach(function (d) {
      var ba = jd[d].byAcct;
      if (ba.rev_store && _smNum(ba.rev_store.inC) != null) { rev += ba.rev_store.inC; hasRev = true; }
      net += (_smNum(jd[d].inC) || 0) - (_smNum(jd[d].outC) || 0);
    });
    return { revYuan: hasRev ? Math.round(rev / 100) : null,
      profitYuan: Math.round(net / 100),
      note: '按留存的 ' + days.length + ' 天总账汇总，利润为这 ' + days.length + ' 天的净进出。' };
  }
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
      var hs = SIM.cashHistory.filter(function (h) {
        return h && typeof h.day === 'number' && _smYearOfDay(h.day) === year;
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
function _smStores() {
  var st = _smState();
  var l = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : [];
  return l.filter(function (x) { return x && typeof x === 'object'; });
}
function _smStoreTotal() {
  var st = _smState();
  var n = st && st.stores ? _smNum(st.stores.total) : null;
  if (n != null) return Math.round(n);
  var l = _smStores();
  return l.length ? l.length : null;
}
/* 某年末门店数：企业档案逐年留存 → 本域往年复盘快照；读不到 null。 */
function _smStoresEndOf(year) {
  var st = _smState();
  try {
    var yearly = st && st.history && st.history.yearly;
    if (Array.isArray(yearly)) {
      var found = null;
      yearly.forEach(function (e) {
        if (e && e.year === year && _smNum(e.storesEnd) != null) found = Math.round(e.storesEnd);
      });
      if (found != null) return found;
    }
  } catch (e) {}
  var s = _smPeek();
  if (s && Array.isArray(s.reviews)) {
    var hit = null;
    s.reviews.forEach(function (r) {
      if (r && r.year === year && _smNum(r.storesNow) != null) hit = Math.round(r.storesNow);
    });
    if (hit != null) return hit;
  }
  return null;
}
/* 口碑只读窥视顾客口碑账，不替对方建账；没有账就标暂无。 */
function _smReputation() {
  var st = _smState();
  var cust = (st && st.customers && typeof st.customers === 'object' &&
    !Array.isArray(st.customers)) ? st.customers : null;
  var rep = (cust && cust.rep && typeof cust.rep === 'object' &&
    !Array.isArray(cust.rep)) ? cust.rep : null;
  if (!rep) return { score: null, storeCount: 0, note: '顾客口碑账暂无，口碑先标暂无。' };
  var sum = 0, n = 0, stores = 0;
  Object.keys(rep).forEach(function (sid) {
    var row = rep[sid];
    if (!row || typeof row !== 'object') return;
    var vals = Object.keys(row).map(function (k) { return _smNum(row[k]); })
      .filter(function (v) { return v != null; });
    if (!vals.length) return;
    stores += 1;
    vals.forEach(function (v) { sum += v; n += 1; });
  });
  if (!n) return { score: null, storeCount: 0, note: '顾客口碑账里还没有分数，口碑先标暂无。' };
  return { score: Math.round(sum / n * 10) / 10, storeCount: stores,
    note: '口碑按 ' + stores + ' 家有口碑账的门店、各类客人分数平均。' };
}

/* ================= 1) 年度战略复盘 ================= */
/* 复盘材料（只读现算，不落键）：真实账目 / 门店 / 口碑，读不到标暂无。 */
function summitReviewMaterial(year) {
  var curYear = _smYearOfDay(_smDay());
  var y = _smNum(year) != null ? Math.round(year) : curYear;
  var fin = _smYearFinance(y);
  var storesNow = (y === curYear) ? _smStoreTotal()
    : (_smStoresEndOf(y) != null ? _smStoresEndOf(y) : null);
  var storesBefore = _smStoresEndOf(y - 1);
  var delta = (storesNow != null && storesBefore != null) ? storesNow - storesBefore : null;
  var rep = (y === curYear) ? _smReputation()
    : { score: null, storeCount: 0, note: '往年口碑没有留档，口碑先标暂无。' };
  var s = _smPeek();
  var held = !!(s && Array.isArray(s.reviews) &&
    s.reviews.some(function (r) { return r && r.year === y; }));
  var text = y + ' 年营收 ' + _smMoney(fin.revYuan) + '，利润 ' + _smMoney(fin.profitYuan) +
    '，门店 ' + (storesNow == null ? '暂无' : storesNow + ' 家') +
    (delta == null ? '（比上一年多了还是少了，暂无对照）'
      : '（比上一年' + (delta >= 0 ? '多了 ' : '少了 ') + Math.abs(delta) + ' 家）') +
    '，口碑 ' + (rep.score == null ? '暂无' : rep.score + ' 分') + '。' +
    fin.note + rep.note;
  return { year: y, revYuan: fin.revYuan, profitYuan: fin.profitYuan,
    financeNote: fin.note, storesNow: storesNow, storesBefore: storesBefore,
    storesDelta: delta, reputation: rep.score, reputationNote: rep.note,
    reputationStores: rep.storeCount, held: held,
    costYuan: SUMMIT_PARAMS.reviewCostYuan, text: text };
}
/* 召开年度战略复盘：一年一场，筹备真扣，纪要进企业档案与本域。
 * 顺带把到期的规划年份复盘结论带进纪要（结论本身另行留痕）。 */
function summitHoldReview(year) {
  var curYear = _smYearOfDay(_smDay());
  var y = _smNum(year) != null ? Math.round(year) : curYear;
  if (y > curYear) return { ok: false, reason: y + ' 年还没到，不能提前复盘。' };
  var mat = summitReviewMaterial(y);
  if (mat.held) {
    return { ok: false, already: true,
      reason: y + ' 年的战略复盘已经开过了，一年一场，不重复开。' };
  }
  var cost = SUMMIT_PARAMS.reviewCostYuan;
  var gate = _smCashGate(cost, '召开 ' + y + ' 年战略复盘');
  if (gate) return { ok: false, reason: gate };
  if (!_smSpend(cost, y + ' 年集团战略峰会筹备')) {
    return { ok: false, reason: '筹备费没付出去，这场先不开。' };
  }
  var s = _smEnsure();
  if (!s) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var day = _smDay();
  var planReviews = _smReviewDuePlanYears(s, day);
  var minutes = mat.text +
    (planReviews.length
      ? '会上复盘了三年规划到期的年份：' +
        planReviews.map(function (r) { return r.text; }).join('；') + '。'
      : '') +
    '筹备花了 ' + _smMoney(cost) + '，现金已真扣。';
  var rec = { year: y, day: day, date: _smDateText(day),
    revYuan: mat.revYuan, profitYuan: mat.profitYuan,
    storesNow: mat.storesNow, storesDelta: mat.storesDelta,
    reputation: mat.reputation, costYuan: cost, minutes: minutes };
  s.reviews.push(rec);
  if (s.reviews.length > SUMMIT_PARAMS.recordCap) {
    s.reviews.splice(0, s.reviews.length - SUMMIT_PARAMS.recordCap);
  }
  s.lastDay = day;
  var entry = _smArchive(s, '战略', y + ' 年集团战略峰会复盘', minutes, -cost);
  _smLog(s, day, minutes, -cost);
  _smBump();
  return { ok: true, review: rec, costYuan: cost, minutes: minutes,
    planReviews: planReviews, inHistory: entry.inHistory, text: minutes };
}

/* ================= 2) 三年滚动规划 ================= */
function _smParseTargets(t) {
  t = (t && typeof t === 'object') ? t : {};
  var rev = _smNum(+t.revYuan) > 0 ? Math.round(+t.revYuan) : null;
  var stores = _smNum(+t.stores) > 0 ? Math.round(+t.stores) : null;
  var profit = (_smNum(+t.profitYuan) != null && +t.profitYuan !== 0)
    ? Math.round(+t.profitYuan) : null;
  if (rev == null && stores == null) {
    return { ok: false, reason: '第三年的营收目标和门店目标至少定一样，数字要大于零。' };
  }
  if (stores != null && stores > SUMMIT_PARAMS.maxStoreTarget) {
    return { ok: false, reason: '门店目标定得太离谱，先定个够得着的数。' };
  }
  return { ok: true, revYuan: rev, stores: stores, profitYuan: profit };
}
/* 把目标分解到三年：有家底从家底爬到目标，没家底按目标三等分爬坡；
 * 末年恰达目标，门店数取整且不倒退（目标低于家底时按目标走）。 */
function _smDecompose(base, target, integer) {
  if (target == null) return [null, null, null];
  var out = [];
  for (var i = 1; i <= 3; i++) {
    var v = base == null ? target * i / 3 : base + (target - base) * i / 3;
    out.push(integer ? Math.round(v) : Math.round(v));
  }
  out[2] = target;
  if (integer && base != null && target >= base) {
    out[0] = Math.max(base, out[0]);
    out[1] = Math.max(out[0], out[1]);
    out[2] = Math.max(out[1], target);
    if (out[2] !== target) { out[1] = Math.min(out[1], target); out[0] = Math.min(out[0], out[1]); out[2] = target; }
  }
  return out;
}
function _smPlanYears(baseYear, targets, base) {
  var revs = _smDecompose(base.revYuan, targets.revYuan, false);
  var stores = _smDecompose(base.stores, targets.stores, true);
  var profits = _smDecompose(base.profitYuan, targets.profitYuan, false);
  var years = [];
  for (var i = 0; i < 3; i++) {
    years.push({ year: baseYear + 1 + i, revTargetYuan: revs[i],
      storeTarget: stores[i], profitTargetYuan: profits[i],
      reviewedDay: null, verdict: null, actualRevYuan: null,
      actualStores: null, actualProfitYuan: null, reviewText: '' });
  }
  return years;
}
function _smPlanBase() {
  var curYear = _smYearOfDay(_smDay());
  var fin = _smYearFinance(curYear);
  if (fin.revYuan == null && fin.profitYuan == null) fin = _smYearFinance(curYear - 1);
  return { stores: _smStoreTotal(), revYuan: fin.revYuan, profitYuan: fin.profitYuan };
}
function _smTargetsText(t, finalYear) {
  return finalYear + ' 年目标：' +
    [t.revYuan != null ? '营收 ' + _smMoney(t.revYuan) : '',
     t.stores != null ? '门店达到 ' + t.stores + ' 家' : '',
     t.profitYuan != null ? '利润 ' + _smMoney(t.profitYuan) : '']
      .filter(Boolean).join('，') + '。';
}
/* 定三年滚动规划：往后三年的目标逐年分解，定规划真扣。
 * 已经有在执行的规划就走滚动修编，不另起一份。 */
function summitSetPlan(targets) {
  var s0 = _smPeek();
  if (s0 && s0.plan) {
    return { ok: false, reason: '三年规划已经在执行了，要改目标请走每年一次的滚动修编。' };
  }
  var t = _smParseTargets(targets);
  if (!t.ok) return t;
  var cost = SUMMIT_PARAMS.planCostYuan;
  var gate = _smCashGate(cost, '定三年滚动规划');
  if (gate) return { ok: false, reason: gate };
  if (!_smSpend(cost, '集团战略峰会定三年滚动规划')) {
    return { ok: false, reason: '这笔钱没付出去，规划先不定。' };
  }
  var s = _smEnsure();
  if (!s) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var day = _smDay();
  var curYear = _smYearOfDay(day);
  var base = _smPlanBase();
  var years = _smPlanYears(curYear, t, base);
  s.seq += 1;
  s.plan = { id: 'plan-' + s.seq, setDay: day, baseYear: curYear,
    lastReviseYear: curYear, years: years, revisions: [],
    note: (base.revYuan == null && base.stores == null)
      ? '定规划时真实家底读不到，逐年目标按第三年目标三等分爬坡。'
      : '逐年目标从眼下的家底爬到第三年目标。' };
  s.lastDay = day;
  var text = '三年滚动规划定下了：' + _smTargetsText(t, curYear + 3) +
    '逐年分解为 ' + years.map(function (y) {
      return y.year + ' 年' +
        (y.revTargetYuan != null ? '营收 ' + _smMoney(y.revTargetYuan) : '') +
        (y.storeTarget != null ? '、门店 ' + y.storeTarget + ' 家' : '') +
        (y.profitTargetYuan != null ? '、利润 ' + _smMoney(y.profitTargetYuan) : '');
    }).join('；') + '。' + s.plan.note +
    '开会定规划花了 ' + _smMoney(cost) + '，现金已真扣。';
  _smArchive(s, '战略', '定下三年滚动规划（' + (curYear + 1) + '—' + (curYear + 3) + ' 年）', text, -cost);
  _smLog(s, day, text, -cost);
  _smBump();
  return { ok: true, plan: s.plan, costYuan: cost, text: text };
}
/* 每年滚动修编一次：窗口往后滚一年，定新的第三年目标，修编真扣。
 * 已经过完或正在过的年份目标不改，旧目标在修编记录里留痕。 */
function summitRevisePlan(targets, reason) {
  var s0 = _smPeek();
  if (!s0 || !s0.plan) return { ok: false, reason: '还没有定过三年规划，先定规划再谈修编。' };
  var curYear = _smYearOfDay(_smDay());
  if (curYear <= s0.plan.lastReviseYear) {
    return { ok: false, reason: '今年已经定过或修编过规划了，滚动修编一年一次，明年再来。' };
  }
  var t = _smParseTargets(targets);
  if (!t.ok) return t;
  var cost = SUMMIT_PARAMS.reviseCostYuan;
  var gate = _smCashGate(cost, '滚动修编三年规划');
  if (gate) return { ok: false, reason: gate };
  if (!_smSpend(cost, '集团战略峰会滚动修编三年规划')) {
    return { ok: false, reason: '这笔钱没付出去，修编先缓一缓。' };
  }
  var s = _smEnsure();
  if (!s || !s.plan) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var day = _smDay();
  var base = _smPlanBase();
  var fresh = _smPlanYears(curYear, t, base);
  var changed = [];
  fresh.forEach(function (fy) {
    var old = null;
    s.plan.years.forEach(function (y) { if (y.year === fy.year) old = y; });
    if (old && !old.reviewedDay) {
      changed.push({ year: fy.year,
        from: { revTargetYuan: old.revTargetYuan, storeTarget: old.storeTarget,
          profitTargetYuan: old.profitTargetYuan },
        to: { revTargetYuan: fy.revTargetYuan, storeTarget: fy.storeTarget,
          profitTargetYuan: fy.profitTargetYuan } });
      old.revTargetYuan = fy.revTargetYuan;
      old.storeTarget = fy.storeTarget;
      old.profitTargetYuan = fy.profitTargetYuan;
    } else if (!old) {
      s.plan.years.push(fy);
      changed.push({ year: fy.year, from: null,
        to: { revTargetYuan: fy.revTargetYuan, storeTarget: fy.storeTarget,
          profitTargetYuan: fy.profitTargetYuan } });
    }
  });
  s.plan.years.sort(function (a, b) { return a.year - b.year; });
  var why = String(reason == null ? '' : reason).trim().slice(0, 80);
  var rec = { day: day, year: curYear, reason: why, costYuan: cost, changed: changed };
  s.plan.revisions.push(rec);
  s.plan.lastReviseYear = curYear;
  s.lastDay = day;
  var text = '三年规划滚动修编了：窗口滚到 ' + (curYear + 1) + '—' + (curYear + 3) +
    ' 年，' + _smTargetsText(t, curYear + 3) +
    (why ? '修编缘由：' + why + '。' : '') +
    '已经过完的年份目标不改，旧目标留痕。修编花了 ' + _smMoney(cost) + '，现金已真扣。';
  _smArchive(s, '战略', curYear + ' 年滚动修编三年规划', text, -cost);
  _smLog(s, day, text, -cost);
  _smBump();
  return { ok: true, plan: s.plan, revision: rec, costYuan: cost, text: text };
}
/* 复盘一个到期的规划年份：实际数读真实账目，样样读不到就不下结论。 */
function _smReviewPlanYear(s, entry, day) {
  var fin = _smYearFinance(entry.year);
  var actualStores = _smStoresEndOf(entry.year);
  if (actualStores == null && entry.year === _smYearOfDay(day) - 1) {
    actualStores = null; /* 去年末门店数没留档就不拿今天的数冒充 */
  }
  var judged = [];
  function judge(target, actual) {
    if (target == null) return null;
    if (actual == null) return null;
    var met = actual >= target;
    judged.push(met);
    return met;
  }
  var revMet = judge(entry.revTargetYuan, fin.revYuan);
  var storeMet = judge(entry.storeTarget, actualStores);
  var profitMet = judge(entry.profitTargetYuan, fin.profitYuan);
  if (!judged.length) return null;
  var verdict = judged.every(function (x) { return x; }) ? '达成'
    : judged.some(function (x) { return x; }) ? '达成一半' : '未达成';
  entry.reviewedDay = day;
  entry.verdict = verdict;
  entry.actualRevYuan = fin.revYuan;
  entry.actualStores = actualStores;
  entry.actualProfitYuan = fin.profitYuan;
  function part(label, target, actual, met, money) {
    if (target == null) return '';
    var fmt = money ? _smMoney : function (v) { return v == null ? '暂无' : v + ' 家'; };
    return label + '目标 ' + fmt(target) + '，实际 ' + fmt(actual) +
      (met == null ? '（账目暂无，没法判定）' : met ? '，达成' : '，没达成') + '；';
  }
  entry.reviewText = entry.year + ' 年规划复盘：' +
    part('营收', entry.revTargetYuan, fin.revYuan, revMet, true) +
    part('门店', entry.storeTarget, actualStores, storeMet, false) +
    part('利润', entry.profitTargetYuan, fin.profitYuan, profitMet, true) +
    '结论：' + verdict + '。';
  _smArchive(s, verdict === '达成' ? '荣誉' : '战略',
    entry.year + ' 年三年规划复盘：' + verdict, entry.reviewText, null);
  _smLog(s, day, entry.reviewText, 0);
  return { year: entry.year, verdict: verdict, text: entry.reviewText };
}
function _smReviewDuePlanYears(s, day) {
  var out = [];
  if (!s || !s.plan) return out;
  var curYear = _smYearOfDay(day);
  s.plan.years.forEach(function (y) {
    if (y && !y.reviewedDay && y.year < curYear) {
      var r = _smReviewPlanYear(s, y, day);
      if (r) out.push(r);
    }
  });
  return out;
}
/* 亲手复盘到期年份：不填年份就复盘所有到期的；账读不到的留待以后。 */
function summitReviewPlanYear(year) {
  var s = _smPeek();
  if (!s || !s.plan) return { ok: false, reason: '还没有定过三年规划，没有可复盘的年份。' };
  var curYear = _smYearOfDay(_smDay());
  var day = _smDay();
  if (_smNum(year) != null) {
    var y = Math.round(year);
    var entry = null;
    s.plan.years.forEach(function (e) { if (e.year === y) entry = e; });
    if (!entry) return { ok: false, reason: y + ' 年不在三年规划里。' };
    if (entry.reviewedDay) {
      return { ok: false, already: true, reason: y + ' 年已经复盘过了：' + entry.reviewText };
    }
    if (y >= curYear) return { ok: false, reason: y + ' 年还没过完，等过完再复盘。' };
    var one = _smReviewPlanYear(s, entry, day);
    if (!one) {
      return { ok: false, reason: y + ' 年的实际账目暂无，先不下结论，等账齐了再复盘。' };
    }
    s.lastDay = day;
    _smBump();
    return { ok: true, reviews: [one], text: one.text };
  }
  var due = s.plan.years.filter(function (e) {
    return e && !e.reviewedDay && e.year < curYear;
  });
  if (!due.length) return { ok: false, reason: '规划里还没有过完待复盘的年份。' };
  var reviews = _smReviewDuePlanYears(s, day);
  if (!reviews.length) {
    return { ok: false, reason: '到期年份的实际账目暂无，先不下结论，等账齐了再复盘。' };
  }
  s.lastDay = day;
  _smBump();
  return { ok: true, reviews: reviews,
    text: reviews.map(function (r) { return r.text; }).join('；') };
}

/* ================= 3) 集团牌子梳理 ================= */
var _SM_STAGE_LABEL = { mature: '当家牌子', pilot: '试水', first: '首店筹备',
  replicate: '复制开店', scale: '放量开店', shelved: '闲置', closed: '已关停' };
/* 牌子与门店归属现算（只读窥视，不替牌子那边建账）：
 * 门店 brandId 缺省按主牌子算，接纳清单 storeIds 也算归属；
 * 挂在名册外牌子上的店单列，名册读不到就按门店归属分组。 */
function summitBrandMap() {
  var st = _smState();
  var brandsRaw = (st && st.brands && typeof st.brands === 'object' &&
    !Array.isArray(st.brands) && Array.isArray(st.brands.list))
    ? st.brands.list.filter(function (b) { return b && typeof b === 'object' && b.id != null; })
    : null;
  var stores = _smStores();
  var byId = {};
  (brandsRaw || []).forEach(function (b) { byId[String(b.id)] = b; });
  var groups = {};
  function group(id) {
    if (!groups[id]) {
      var b = byId[id] || null;
      groups[id] = { id: id, name: b && b.name ? String(b.name) : null,
        kind: b && b.kind ? String(b.kind) : null,
        stage: b && b.stage ? String(b.stage) : null,
        stageLabel: b && b.stage ? (_SM_STAGE_LABEL[b.stage] || String(b.stage)) : null,
        inRoster: !!b, stores: [], cities: {}, unmarked: 0,
        revYuan: null, profitYuan: null, healthAvg: null };
    }
    return groups[id];
  }
  (brandsRaw || []).forEach(function (b) { group(String(b.id)); });
  stores.forEach(function (store) {
    var bid = store.brandId != null && store.brandId !== '' ? String(store.brandId) : null;
    if (!bid && brandsRaw) {
      brandsRaw.forEach(function (b) {
        if (bid) return;
        if (Array.isArray(b.storeIds) &&
            b.storeIds.some(function (id) { return String(id) === String(store.id); })) {
          bid = String(b.id);
        }
      });
    }
    var g = group(bid || 'main');
    if (!store.brandId) g.unmarked += 1;
    g.stores.push(store);
    if (store.city) g.cities[String(store.city)] = true;
  });
  var rows = Object.keys(groups).map(function (id) {
    var g = groups[id];
    var rev = 0, revKnown = false, profit = 0, profitKnown = false;
    var health = 0, healthN = 0;
    g.stores.forEach(function (store) {
      if (_smNum(store.revenue) != null) { rev += store.revenue; revKnown = true; }
      if (_smNum(store.profit) != null) { profit += store.profit; profitKnown = true; }
      if (_smNum(store.health) != null) { health += store.health; healthN += 1; }
    });
    return { id: g.id, name: g.name, kind: g.kind, stage: g.stage,
      stageLabel: g.stageLabel, inRoster: g.inRoster,
      storeCount: g.stores.length,
      storeNames: g.stores.map(function (x) { return String(x.name || '未命名门店'); }),
      cities: Object.keys(g.cities), unmarkedStores: g.unmarked,
      revYuan: revKnown ? Math.round(rev) : null,
      profitYuan: profitKnown ? Math.round(profit) : null,
      healthAvg: healthN ? Math.round(health / healthN) : null };
  }).sort(function (a, b) {
    if (a.id === 'main') return -1;
    if (b.id === 'main') return 1;
    return b.storeCount - a.storeCount;
  });
  var available = !!(brandsRaw || stores.length);
  return { available: available, rosterAvailable: !!brandsRaw,
    rows: rows, storeTotal: stores.length,
    note: !available
      ? '牌子名册与门店归属都暂无，眼下没什么可梳理的。'
      : !brandsRaw
        ? '牌子名册暂无，先按门店挂的牌子梳理，牌子名字标暂无。'
        : '' };
}
/* 按现算的牌子与门店归属给分工建议，每条都指着真实的数说话。 */
function _smBrandSuggestions(map) {
  var out = [];
  var rows = map.rows;
  var active = rows.filter(function (r) {
    return r.stage !== 'closed' && r.stage !== 'shelved';
  });
  var subs = active.filter(function (r) { return r.id !== 'main'; });
  var main = rows.filter(function (r) { return r.id === 'main'; })[0] || null;
  function nameOf(r) { return r.name ? '「' + r.name + '」' : '一块名字暂无的牌子'; }
  rows.forEach(function (r) {
    if (!r.inRoster && r.storeCount > 0) {
      out.push({ id: 'orphan-' + r.id, brandId: r.id,
        title: '给 ' + r.storeCount + ' 家店认回牌子',
        detail: r.storeNames.join('、') + ' 挂在一块名册里查不到的牌子上，' +
          '先查清这块牌子是谁的，再把这几家店正式归到名下，免得招牌、菜单、账目各说各话。' });
    }
  });
  if (main && main.unmarkedStores > 0) {
    out.push({ id: 'unmarked-main', brandId: 'main',
      title: '把 ' + main.unmarkedStores + ' 家没挂牌子的店正式归到主牌子名下',
      detail: '这 ' + main.unmarkedStores + ' 家店眼下按主牌子在算，招牌上却没写明归属；' +
        '正式归位之后，往后分牌子算账才不会漏。' });
  }
  subs.forEach(function (r) {
    if (r.storeCount === 0) {
      out.push({ id: 'empty-' + r.id, brandId: r.id,
        title: nameOf(r) + '还没有店，定个去留',
        detail: nameOf(r) + (r.kind ? '做的是' + r.kind + '，' : '') +
          '名册里有它、街上却没有它的店。要么定下首店开在哪、什么时候开，要么先闲置，' +
          '别让一块牌子年年挂在名册上没人管。' });
    } else if (r.storeCount === 1) {
      out.push({ id: 'single-' + r.id, brandId: r.id,
        title: nameOf(r) + '只有 1 家店，定下是复制还是守成',
        detail: nameOf(r) + '眼下就 ' + r.storeNames[0] + ' 一家店。' +
          '这家店要是站稳了，就定下第二家开在哪；要是还没站稳，就先把这一家做扎实，' +
          '别急着铺开。' });
    }
  });
  var kindSeen = {};
  subs.forEach(function (r) {
    if (!r.kind) return;
    if (kindSeen[r.kind]) {
      out.push({ id: 'samekind-' + r.id, brandId: r.id,
        title: '两块牌子都做' + r.kind + '，把分工说清',
        detail: nameOf(kindSeen[r.kind]) + '与' + nameOf(r) + '做的都是' + r.kind +
          '，客人容易认混。定清一块主打什么价位、什么人群，另一块避开，' +
          '菜单与招牌也要拉开样子。' });
    } else kindSeen[r.kind] = r;
  });
  if (main && map.storeTotal > 0 && subs.length &&
      main.storeCount / map.storeTotal >= 0.8) {
    out.push({ id: 'main-heavy', brandId: 'main',
      title: '门店大多压在主牌子上，给副牌留出长大的路',
      detail: '有详细档案的 ' + map.storeTotal + ' 家店里 ' + main.storeCount +
        ' 家挂主牌子。往后新开店时想清楚：哪类店值得挂副牌去试，' +
        '别让副牌永远只有个名字。' });
  }
  if (!subs.length && map.available) {
    out.push({ id: 'only-main', brandId: 'main',
      title: '眼下只有一块牌子，先把主牌子做扎实',
      detail: '集团眼下就一块牌子在街上开店。先把这块招牌的口碑与菜单做扎实；' +
        '等真有跟主业不一样的品类想试，再立新牌子不迟，立一块管一块。' });
  }
  if (!out.length && map.available) {
    out.push({ id: 'keep-watch', brandId: null,
      title: '牌子分工眼下清楚，盯着各店归属别走样',
      detail: '每块牌子挂的店都查得到、说得清。往后新开、接手或关停门店时，' +
        '记得同步把归属写明，下次梳理才对得上。' });
  }
  return out;
}
/* 梳理一场：真扣，给出建议并落成执行台账。两次梳理至少隔 90 天，
 * 名册与门店都读不到时不收费。 */
function summitBrandAudit() {
  var map = summitBrandMap();
  if (!map.available) return { ok: false, reason: map.note };
  var s0 = _smPeek();
  var last = s0 && Array.isArray(s0.brandAudits) && s0.brandAudits.length
    ? s0.brandAudits[s0.brandAudits.length - 1] : null;
  if (last && _smDay() - last.day < SUMMIT_PARAMS.brandAuditCooldownDays) {
    return { ok: false, reason: '上次梳理在第 ' + last.day + ' 天，才过去 ' +
      (_smDay() - last.day) + ' 天。先把台账上的事项办一办，隔 ' +
      SUMMIT_PARAMS.brandAuditCooldownDays + ' 天再梳理下一场。' };
  }
  var cost = SUMMIT_PARAMS.brandAuditCostYuan;
  var gate = _smCashGate(cost, '梳理集团牌子');
  if (gate) return { ok: false, reason: gate };
  if (!_smSpend(cost, '集团战略峰会梳理牌子分工')) {
    return { ok: false, reason: '这笔钱没付出去，梳理先缓一缓。' };
  }
  var s = _smEnsure();
  if (!s) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var day = _smDay();
  var suggestions = _smBrandSuggestions(map);
  s.seq += 1;
  var auditId = 'audit-' + s.seq;
  var tasks = suggestions.map(function (sg, i) {
    return { id: auditId + '-' + (i + 1), brandId: sg.brandId,
      title: sg.title, detail: sg.detail, status: '待办',
      createdDay: day, doneDay: null };
  });
  var rowText = map.rows.map(function (r) {
    return (r.name ? '「' + r.name + '」' : '名字暂无的牌子') +
      (r.kind ? '（' + r.kind + '）' : '') + '挂 ' + r.storeCount + ' 家店' +
      (r.cities.length ? '，在' + r.cities.join('、') : '');
  }).join('；');
  var note = '集团牌子梳理完了：' + rowText + '。' + (map.note || '') +
    '会上定下 ' + tasks.length + ' 件要办的事，记进执行台账，办完一件勾掉一件。' +
    '梳理花了 ' + _smMoney(cost) + '，现金已真扣。';
  var audit = { id: auditId, day: day, date: _smDateText(day),
    costYuan: cost, rows: map.rows, tasks: tasks, note: note };
  s.brandAudits.push(audit);
  if (s.brandAudits.length > SUMMIT_PARAMS.recordCap) {
    s.brandAudits.splice(0, s.brandAudits.length - SUMMIT_PARAMS.recordCap);
  }
  s.lastDay = day;
  _smArchive(s, '战略', '集团牌子梳理', note, -cost);
  _smLog(s, day, note, -cost);
  _smBump();
  return { ok: true, audit: audit, tasks: tasks, costYuan: cost, text: note };
}
/* 勾掉台账上一件办完的事；勾过的不会重复勾。 */
function summitCompleteBrandTask(taskId) {
  var s = _smPeek();
  if (!s || !Array.isArray(s.brandAudits)) {
    return { ok: false, reason: '还没有梳理过牌子，台账上没有事项。' };
  }
  var found = null;
  s.brandAudits.forEach(function (a) {
    (a.tasks || []).forEach(function (t) { if (t.id === taskId) found = t; });
  });
  if (!found) return { ok: false, reason: '台账上没有这一件事项。' };
  if (found.status === '已办') {
    return { ok: false, already: true, reason: '「' + found.title + '」已经办完勾掉了。' };
  }
  var day = _smDay();
  found.status = '已办';
  found.doneDay = day;
  s.lastDay = day;
  var text = '台账事项办完了：「' + found.title + '」。';
  _smLog(s, day, text, 0);
  _smBump();
  return { ok: true, task: found, text: text };
}

/* ================= 日界推进（幂等，只提醒） ================= */
function summitV260Tick(day) {
  var s = _smPeek();
  if (!s) return { ok: true, changed: false }; /* 没办过就零变化 */
  _smHeal(s);
  var target = _smNum(day) != null ? Math.floor(day) : _smDay();
  if (target <= s.lastTickDay) return { ok: true, changed: false };
  var changed = false;
  function notice(key, text) {
    if (s.notices[key]) return;
    s.notices[key] = target;
    _smLog(s, target, text, 0);
    _smFeed('战略峰会提醒', text);
    changed = true;
  }
  var year = _smYearOfDay(target);
  var heldThisYear = s.reviews.some(function (r) { return r.year === year; });
  if (!heldThisYear) {
    notice('review:' + year, year + ' 年的战略复盘还没开，一年一场，挑个日子把今年的账摆出来讲清楚。');
  }
  if (s.plan) {
    s.plan.years.forEach(function (y) {
      if (y && !y.reviewedDay && y.year < year) {
        notice('plan-review:' + y.year,
          y.year + ' 年已经过完，三年规划里这一年的目标到复盘时候了。');
      }
    });
    if (year > s.plan.lastReviseYear) {
      notice('plan-revise:' + year,
        '新的一年到了，三年规划可以滚动修编一次：窗口往后滚一年，定新的第三年目标。');
    }
  }
  s.brandAudits.forEach(function (a) {
    (a.tasks || []).forEach(function (t) {
      if (t.status === '待办' && target - (t.createdDay || a.day) >
          SUMMIT_PARAMS.brandTaskOverdueDays) {
        notice('brand-task:' + t.id,
          '牌子梳理台账上的「' + t.title + '」拖了 ' +
          (target - (t.createdDay || a.day)) + ' 天还没办，别让它烂在台账上。');
      }
    });
  });
  s.lastTickDay = target;
  s.lastDay = Math.max(s.lastDay, target);
  if (changed) _smBump();
  return { ok: true, changed: changed };
}

/* ================= 总览（只读现算，不落键、不动现金） ================= */
function summitOverview() {
  var s = _smPeek();
  var year = _smYearOfDay(_smDay());
  var map = summitBrandMap();
  var lastAudit = s && Array.isArray(s.brandAudits) && s.brandAudits.length
    ? s.brandAudits[s.brandAudits.length - 1] : null;
  return {
    started: !!s,
    year: year,
    reviewMaterial: summitReviewMaterial(year),
    reviews: s && Array.isArray(s.reviews) ? s.reviews.slice() : [],
    plan: s && s.plan ? s.plan : null,
    planDueYears: s && s.plan
      ? s.plan.years.filter(function (y) { return y && !y.reviewedDay && y.year < year; })
          .map(function (y) { return y.year; })
      : [],
    canRevisePlan: !!(s && s.plan && year > s.plan.lastReviseYear),
    brandMap: map,
    brandSuggestions: _smBrandSuggestions(map),
    brandAudits: s && Array.isArray(s.brandAudits) ? s.brandAudits.slice() : [],
    openBrandTasks: lastAudit
      ? lastAudit.tasks.filter(function (t) { return t.status === '待办'; }).length : 0,
    archive: s && Array.isArray(s.archive) ? s.archive.slice() : [],
    log: s && Array.isArray(s.log) ? s.log.slice() : [],
    costs: { reviewYuan: SUMMIT_PARAMS.reviewCostYuan,
      planYuan: SUMMIT_PARAMS.planCostYuan,
      reviseYuan: SUMMIT_PARAMS.reviseCostYuan,
      brandAuditYuan: SUMMIT_PARAMS.brandAuditCostYuan }
  };
}

/* ================= 界面 ================= */
function summitHTML() {
  var ov = summitOverview();
  var h = '<div class="summit-card">';
  h += '<h3>集团战略峰会</h3>';
  h += '<p>把各中心负责人叫到一起：复盘今年的账，定下往后三年的目标，' +
    '再把集团几块牌子的分工说清。不开就什么都不动，每一场都要花真金白银。</p>';

  h += '<h4>' + ov.year + ' 年战略复盘</h4>';
  h += '<p>' + _smEsc(ov.reviewMaterial.text) + '</p>';
  if (ov.reviewMaterial.held) {
    h += '<p>今年的复盘已经开过了，一年一场，明年再开。</p>';
  } else {
    h += '<p><button onclick="GAME.mut.summit.holdReview()">召开 ' + ov.year +
      ' 年战略复盘（筹备 ' + _smMoney(ov.costs.reviewYuan) + '）</button></p>';
  }
  if (ov.reviews.length) {
    h += '<ul>';
    ov.reviews.slice(-3).reverse().forEach(function (r) {
      h += '<li>' + _smEsc(r.date || '') + '：' + _smEsc(r.minutes) + '</li>';
    });
    h += '</ul>';
  }

  h += '<h4>三年滚动规划</h4>';
  if (!ov.plan) {
    h += '<p>还没有定过三年规划。定下第三年的目标，往后三年逐年分解，' +
      '每年过完复盘达成与否，新的一年还能滚动修编一次。</p>';
    h += '<p><label>第三年营收目标（元）<input id="summitRevTarget" type="number" min="0" placeholder="如 90000000"></label> ' +
      '<label>第三年门店目标（家）<input id="summitStoreTarget" type="number" min="0" placeholder="如 120"></label> ' +
      '<label>第三年利润目标（元）<input id="summitProfitTarget" type="number" placeholder="可不填"></label></p>';
    h += '<p><button onclick="GAME.mut.summit.setPlan({revYuan:+document.getElementById(\'summitRevTarget\').value,' +
      'stores:+document.getElementById(\'summitStoreTarget\').value,' +
      'profitYuan:+document.getElementById(\'summitProfitTarget\').value})">' +
      '定三年规划（' + _smMoney(ov.costs.planYuan) + '）</button></p>';
  } else {
    h += '<p>' + _smEsc(ov.plan.note) + '</p><ul>';
    ov.plan.years.forEach(function (y) {
      h += '<li>' + y.year + ' 年：' +
        [y.revTargetYuan != null ? '营收目标 ' + _smMoney(y.revTargetYuan) : '',
         y.storeTarget != null ? '门店目标 ' + y.storeTarget + ' 家' : '',
         y.profitTargetYuan != null ? '利润目标 ' + _smMoney(y.profitTargetYuan) : '']
          .filter(Boolean).join('，') +
        (y.reviewedDay ? '。' + _smEsc(y.reviewText)
          : y.year < ov.year ? '。这一年过完了，等着复盘。' : '。') + '</li>';
    });
    h += '</ul>';
    if (ov.planDueYears.length) {
      h += '<p><button onclick="GAME.mut.summit.reviewPlanYear()">复盘到期的规划年份</button></p>';
    }
    if (ov.canRevisePlan) {
      h += '<p>新的一年到了，可以滚动修编一次：窗口往后滚一年，定新的第三年目标。</p>';
      h += '<p><label>新第三年营收目标（元）<input id="summitReviseRev" type="number" min="0"></label> ' +
        '<label>新第三年门店目标（家）<input id="summitReviseStores" type="number" min="0"></label> ' +
        '<label>修编缘由<input id="summitReviseReason" type="text" placeholder="如租金涨得比预期快"></label></p>';
      h += '<p><button onclick="GAME.mut.summit.revisePlan({revYuan:+document.getElementById(\'summitReviseRev\').value,' +
        'stores:+document.getElementById(\'summitReviseStores\').value},' +
        'document.getElementById(\'summitReviseReason\').value)">' +
        '滚动修编（' + _smMoney(ov.costs.reviseYuan) + '）</button></p>';
    } else {
      h += '<p>今年已经定过或修编过规划了，下一次滚动修编等明年。</p>';
    }
    if (ov.plan.revisions.length) {
      h += '<ul>';
      ov.plan.revisions.slice(-3).reverse().forEach(function (r) {
        h += '<li>第 ' + _smEsc(r.day) + ' 天滚动修编' +
          (r.reason ? '，缘由：' + _smEsc(r.reason) : '') +
          '，花了 ' + _smMoney(r.costYuan) + '。</li>';
      });
      h += '</ul>';
    }
  }

  h += '<h4>集团牌子梳理</h4>';
  if (!ov.brandMap.available) {
    h += '<p>' + _smEsc(ov.brandMap.note) + '</p>';
  } else {
    if (ov.brandMap.note) h += '<p>' + _smEsc(ov.brandMap.note) + '</p>';
    h += '<ul>';
    ov.brandMap.rows.forEach(function (r) {
      h += '<li>' + _smEsc(r.name ? '「' + r.name + '」' : '名字暂无的牌子') +
        (r.kind ? '做' + _smEsc(r.kind) : '') +
        (r.stageLabel ? '，' + _smEsc(r.stageLabel) : '') +
        '，挂 ' + r.storeCount + ' 家店' +
        (r.cities.length ? '，在' + _smEsc(r.cities.join('、')) : '') +
        '，店里营收 ' + _smMoney(r.revYuan) + '，利润 ' + _smMoney(r.profitYuan) +
        (r.healthAvg != null ? '，门店健康平均 ' + r.healthAvg + ' 分' : '') + '。</li>';
    });
    h += '</ul>';
    h += '<p><button onclick="GAME.mut.summit.brandAudit()">梳理一遍牌子分工（' +
      _smMoney(ov.costs.brandAuditYuan) + '）</button>' +
      '梳理完会定下要办的事，记进执行台账。</p>';
  }
  var lastAudit = ov.brandAudits.length ? ov.brandAudits[ov.brandAudits.length - 1] : null;
  if (lastAudit) {
    h += '<p>' + _smEsc(lastAudit.note) + '</p>';
    h += '<h4>执行台账</h4><ul>';
    lastAudit.tasks.forEach(function (t) {
      h += '<li>' + (t.status === '已办' ? '已办完：' : '待办：') +
        _smEsc(t.title) + '。' + _smEsc(t.detail);
      if (t.status !== '已办') {
        h += ' <button onclick="GAME.mut.summit.completeBrandTask(\'' +
          _smJsId(t.id) + '\')">办完了，勾掉</button>';
      } else if (t.doneDay != null) {
        h += '（第 ' + _smEsc(t.doneDay) + ' 天勾掉）';
      }
      h += '</li>';
    });
    h += '</ul>';
  }

  h += '<h4>峰会记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。复盘纪要、规划定版与修编、牌子梳理台账都会记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (entry) {
      h += '<li>第 ' + _smEsc(entry.day) + ' 天：' + _smEsc(entry.text) + '</li>';
    });
    h += '</ul>';
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册 ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel) {
      GAME.sel.summitOverview = summitOverview;
      GAME.sel.summitReviewMaterial = summitReviewMaterial;
      GAME.sel.summitBrandMap = summitBrandMap;
    }
    if (GAME.mut) {
      if (!GAME.mut.summit) GAME.mut.summit = {};
      GAME.mut.summit.holdReview = summitHoldReview;
      GAME.mut.summit.setPlan = summitSetPlan;
      GAME.mut.summit.revisePlan = summitRevisePlan;
      GAME.mut.summit.reviewPlanYear = summitReviewPlanYear;
      GAME.mut.summit.brandAudit = summitBrandAudit;
      GAME.mut.summit.completeBrandTask = summitCompleteBrandTask;
      GAME.mut.summit.tick = summitV260Tick;
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/summit.js，store.js 之后
 *    即可（全守卫；年度账目守卫读 histYearFinance /
 *    finLedgerMonths / journalDaily / SIM.cashHistory，口碑
 *    只读窥视 GAME.state.customers.rep，牌子只读窥视
 *    GAME.state.brands.list 与门店 brandId / storeIds，
 *    加载顺序不限；想让纪要进企业档案就放在
 *    history/history.js 区块之后）。全局名：SUMMIT_PARAMS /
 *    summitHoldReview / summitSetPlan / summitRevisePlan /
 *    summitReviewPlanYear / summitBrandAudit /
 *    summitCompleteBrandTask / summitV260Tick / summitRestore /
 *    summitOverview / summitReviewMaterial / summitBrandMap /
 *    summitHTML。
 * 2) 日界 tick：在日界推进处调 summitV260Tick(day)（幂等；
 *    没办过时零变化，只提醒复盘未开、规划年份到复盘时候、
 *    修编窗口开了、台账事项拖久了，不自动开会不自动扣钱）。
 * 3) save.js：白名单加 summit 一键，恢复段调 summitRestore()
 *    （没这个键不落键；只自愈自己的台账，不重放纪要进企业
 *    档案，防串档）。format 不用升。
 * 4) 界面挂载：CEO 总览拼 summitHTML()；按钮 onclick 直调
 *    GAME.mut.summit.*（holdReview / setPlan / revisePlan /
 *    reviewPlanYear / brandAudit / completeBrandTask，规划
 *    目标读 #summitRevTarget / #summitStoreTarget /
 *    #summitProfitTarget，修编读 #summitReviseRev /
 *    #summitReviseStores / #summitReviseReason），宿主在调用
 *    后重渲染本卡片，失败时把返回的 reason 显示给老板。
 *    只读入口 summitOverview() / GAME.sel.summitOverview()。 */
