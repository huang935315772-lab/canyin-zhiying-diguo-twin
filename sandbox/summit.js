/* ================= 集团战略峰会（sandbox/summit.js）v2.61 =================
 * 老板亲手办四件事，默认开局零变化：没办过就不落键
 * （GAME.state.summit），只读与渲染不落键、不动现金；第一次
 * 成功召开复盘 / 定规划 / 梳理牌子 / 立决议才落键。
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
 *  4) 战略执行追踪：决议与三年规划目标定责任人（只从真实
 *     部门负责人与副职里选，读不到标暂无），每 90 天一个
 *     季度节点对真实账目算完成进度与偏差，分正常 / 留意 /
 *     严重偏离并明示依据数字；严重偏离亲手追加投入（真扣）、
 *     调整目标（留痕）、更换责任人（留痕）。季度评分留档，
 *     达标奖金真扣、现金不够记待发，未达标记本域考核台账
 *     并明示不与既有奖金、绩效重复计算。决议跨了年，营收
 *     与利润按年分段读真实账目再合起来对总目标，逐年摆出
 *     总目标、这一年实际与占总目标多少，读不到的年份标暂无、
 *     不拿别的年份顶替；首年这一年实际含立决议之前月份，
 *     另把立决议所在月起的后段单独摆出来与全年数并列，
 *     对总目标合计仍按全年数算、后段只作参考不另加，免得
 *     同一笔账算两遍；规划里还没到的年份可以提前看目标、
 *     责任人、距那一年还有多少天与眼下家底的差距，不下达成
 *     判定、不发奖金、不记考核。季度节点快到、到日子与逾期
 *     时在卡片与日界提醒里明说，只提醒，不替老板追踪。
 *
 * 现金进出全走公司总账（GAME.mut.money.spend），整笔办、
 * 办不动整笔拒绝、零副作用。日界推进走 summitV260Tick(day)，
 * 幂等；没这个键时直接返回、零变化，tick 只提醒（今年复盘
 * 还没开、规划年份到复盘时候、修编窗口开了、台账事项拖
 * 久了、季度追踪到日子、严重偏离、奖金待发），不替老板开会、不自动扣钱。旧档残缺字段由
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
  quarterDays: 90,            // 战略执行追踪一个季度节点
  trackRemindAheadDays: 14,   // 季度节点提前这么多天开始提醒
  trackBonusYuan: 50000,      // 季度考核达标奖金（责任人一份）
  trackNormalDev: -0.05,      // 完成进度落后应到进度不超过 5 个百分点为正常
  trackWatchDev: -0.20,       // 落后 5—20 个百分点为留意，超过为严重偏离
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
/* 年月日换回游戏日：锚点第 214 天 = 2026-12-03，按天数差算。 */
function _smDayOfDate(year, month, date) {
  return 214 + Math.round((Date.UTC(year, month - 1, date) -
    Date.UTC(2026, 11, 3)) / 86400000);
}
function _smYearStartDay(year) { return _smDayOfDate(year, 1, 1); }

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
      tracking: _smEmptyTracking(),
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
function _smEmptyTracking() {
  return { owners: {}, resolutions: [], checkpoints: [],
    assessments: [], disposals: [], adjustments: [] };
}
function _smHealTracking(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return _smEmptyTracking();
  if (!t.owners || typeof t.owners !== 'object' || Array.isArray(t.owners)) t.owners = {};
  Object.keys(t.owners).forEach(function (k) {
    var o = t.owners[k];
    if (!o || typeof o !== 'object' || typeof o.name !== 'string' || !o.name) delete t.owners[k];
  });
  if (!Array.isArray(t.resolutions)) t.resolutions = [];
  t.resolutions = t.resolutions.filter(function (r) {
    return r && typeof r === 'object' && typeof r.id === 'string' && r.id &&
      typeof r.title === 'string' && r.title &&
      ['rev', 'profit', 'stores', 'reputation'].indexOf(r.metric) >= 0 &&
      _smNum(r.target) != null && r.target > 0;
  }).slice(-SUMMIT_PARAMS.recordCap);
  t.resolutions.forEach(function (r) {
    if (_smNum(r.createdDay) == null) r.createdDay = _smDay();
    if (_smNum(r.dueDay) == null || r.dueDay <= r.createdDay) r.dueDay = r.createdDay + 360;
    if (r.status !== '已了结') r.status = '推进中';
  });
  ['checkpoints', 'assessments', 'disposals', 'adjustments'].forEach(function (k) {
    if (!Array.isArray(t[k])) t[k] = [];
    t[k] = t[k].filter(function (e) {
      return e && typeof e === 'object' && typeof e.itemId === 'string' && e.itemId &&
        _smNum(e.day) != null;
    }).slice(-SUMMIT_PARAMS.recordCap * 3);
  });
  return t;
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
  s.tracking = _smHealTracking(s.tracking);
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
    return { ok: false, reason: '上次梳理在' + _smDateText(last.day) + '，才过去 ' +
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

/* ================= 4) 战略执行追踪 =================
 * 决议与三年规划目标逐季追踪：责任人只从真实部门负责人与
 * 副职里选，名单读不到就标暂无、不编人；进度读真实账目
 * （营收 / 利润 / 门店数 / 口碑），读不到标暂无、不编数。
 * 完成进度 = 实际 ÷ 目标，应到进度 = 时间走过的份额，
 * 两者差多少个百分点定正常 / 留意 / 严重偏离。季度节点
 * 每 90 天一个，老板亲手追踪一次才落档；达标奖金真扣，
 * 现金不够先记待发；未达标只记本域考核台账，明示不与
 * 既有奖金、绩效重复计算。严重偏离可亲手追加投入（真扣）、
 * 调整目标（留痕）、更换责任人（留痕）。 */
function _smTrackingPeek() {
  var s = _smPeek();
  var t = s && s.tracking;
  return (t && typeof t === 'object' && !Array.isArray(t)) ? t : null;
}
function _smParseLead(lead) {
  if (typeof lead !== 'string' || !lead.trim()) return { name: null, role: null };
  var parts = lead.split('·').map(function (x) { return x.trim(); }).filter(Boolean);
  if (parts.length < 2) return { name: parts[0] || null, role: null };
  if (/总监|总裁|秘书|主任|总$/.test(parts[0])) return { role: parts[0], name: parts[1] };
  return { name: parts[0], role: parts[1] };
}
/* 可指定的责任人：真实部门负责人与副职。读不到就空名单。 */
function summitTrackOwners() {
  var st = _smState();
  var depts = [];
  try {
    if (st && st.depts && Array.isArray(st.depts.list)) depts = st.depts.list;
  } catch (e) {}
  var out = [];
  depts.forEach(function (d) {
    if (!d || typeof d !== 'object' || d.id == null) return;
    var deptName = d.name ? String(d.name) : String(d.id);
    var lead = _smParseLead(d.lead);
    if (lead.name) {
      out.push({ id: 'dept:' + d.id, name: lead.name, deptId: String(d.id),
        deptName: deptName, role: lead.role || (deptName + '负责人') });
    }
    var vp = null;
    try {
      if (typeof DEPT_VP !== 'undefined' && DEPT_VP && DEPT_VP[d.id]) vp = String(DEPT_VP[d.id]);
    } catch (e) {}
    if (vp && vp !== lead.name) {
      out.push({ id: 'dept:' + d.id + ':vp', name: vp, deptId: String(d.id),
        deptName: deptName, role: deptName + '副职' });
    }
  });
  return out;
}
function _smFindOwner(ownerId) {
  var hit = null;
  summitTrackOwners().forEach(function (o) { if (o.id === ownerId) hit = o; });
  return hit;
}
function _smOwnerText(owner) {
  if (!owner || !owner.name) return '责任人暂无';
  return owner.name + (owner.deptName ? '（' + owner.deptName +
    (owner.role ? '，' + owner.role : '') + '）' : '');
}
/* 追踪条目：三年规划逐年目标 + 亲手立下的决议。只读现算。 */
function _smTrackItems() {
  var s = _smPeek();
  var t = _smTrackingPeek();
  var items = [];
  if (s && s.plan && Array.isArray(s.plan.years)) {
    s.plan.years.forEach(function (y) {
      items.push({ id: 'plan-' + y.year, kind: 'plan', year: y.year,
        title: y.year + ' 年三年规划目标', anchorDay: s.plan.setDay,
        targets: { revYuan: y.revTargetYuan, profitYuan: y.profitTargetYuan,
          stores: y.storeTarget, reputation: null },
        reviewedDay: y.reviewedDay || null });
    });
  }
  if (t && Array.isArray(t.resolutions)) {
    t.resolutions.forEach(function (r) {
      var targets = { revYuan: null, profitYuan: null, stores: null, reputation: null };
      if (r.metric === 'rev') targets.revYuan = r.target;
      if (r.metric === 'profit') targets.profitYuan = r.target;
      if (r.metric === 'stores') targets.stores = r.target;
      if (r.metric === 'reputation') targets.reputation = r.target;
      items.push({ id: r.id, kind: 'resolution', year: null, title: r.title,
        metric: r.metric, anchorDay: r.createdDay, dueDay: r.dueDay,
        status: r.status, targets: targets, reviewedDay: null });
    });
  }
  items.forEach(function (it) {
    it.owner = (t && t.owners && t.owners[it.id]) ? t.owners[it.id] : null;
  });
  return items;
}
function _smFindTrackItem(itemId) {
  var hit = null;
  _smTrackItems().forEach(function (it) { if (it.id === itemId) hit = it; });
  return hit;
}
function _smPct(v) { return v == null ? '暂无' : Math.round(v * 100) + '%'; }
function _smDevText(dev) {
  if (dev == null) return '暂无';
  var pp = Math.round(dev * 100);
  return (pp > 0 ? '领先 ' + pp : pp < 0 ? '落后 ' + Math.abs(pp) : '正好跟上') + ' 个百分点';
}
function _smBandOf(dev) {
  if (dev == null) return '账目暂无';
  if (dev >= SUMMIT_PARAMS.trackNormalDev) return '正常';
  if (dev >= SUMMIT_PARAMS.trackWatchDev) return '留意';
  return '严重偏离';
}
function _smTrackValue(metric, v) {
  if (v == null) return '暂无';
  if (metric === 'rev' || metric === 'profit') return _smMoney(v);
  return v + (metric === 'stores' ? ' 家' : ' 分');
}
/* 决议首年双口径：首年实际是这一年全年账目（含立决议之前
 * 月份），对总目标的合计仍按这个全年数算，与既有行为一致；
 * 另把立决议所在月起的后段单独算一段并列摆出，只作参考、
 * 不另加进合计。定案按月切：立决议那个月整月算在后段里
 * （账目按月留存，月内拆不开，界面上明说）。分段账沿用
 * 既有账目链：月账（finLedgerMonths）→ 每日总账
 * （journalDaily）→ 每日营业留存（SIM.cashHistory），与
 * _smYearFinance 同一顺序、同一取数（营收只计 rev_store），
 * 这样前后两段加起来能与全年数对平；哪段读不到哪段标
 * 暂无，不拿全年数按比例摊、不编数。门店与口碑看的是
 * 当下多少家、多少分，不按月份攒，不拆首年。只读现算，
 * 不落键、不动现金，存档格式不变。v2.64 只把月内粒度
 * 说明说清（立决议日期、后段从哪个月起共几个月、当月
 * 立决议之前那几天也算在内、财务按月结账拆不到哪一天），
 * 数字与按月切法不变。 */
function _smFirstYearSplit(item, day, fullActual) {
  if (!item || item.kind !== 'resolution') return null;
  var metric = item.metric;
  if (metric !== 'rev' && metric !== 'profit') return null;
  var targetKey = metric === 'rev' ? 'revYuan' : 'profitYuan';
  var target = item.targets[targetKey];
  var created = _smDateOfDay(item.anchorDay);
  var year = created.getFullYear();
  var startMonth = created.getMonth() + 1;
  var curYear = _smYearOfDay(day);
  var label = metric === 'rev' ? '营收' : '利润';
  var preActual = null, postActual = null;
  var preCount = 0, postCount = 0, countUnit = '个月';
  var splitNote = '';
  if (day < item.anchorDay) {
    splitNote = '决议还没到立下的日子，立下之后这一段先标暂无。';
  } else if (year <= curYear) {
    var monthStartDay = _smDayOfDate(year, startMonth, 1);
    var got = false;
    try {
      if (typeof finLedgerMonths === 'function') {
        var rows = [];
        finLedgerMonths(year, '').forEach(function (r) {
          if (!r || _smNum(r.revC) == null || _smNum(r.netC) == null ||
              !(r.days > 0)) return;
          var m = _smNum(r.m) != null ? Math.round(r.m) : null;
          if (m == null && typeof r.ym === 'string') {
            var p = r.ym.split('-');
            if (+p[0] !== year) return;
            m = +p[1];
          }
          if (m >= 1 && m <= 12) rows.push({ month: m, revC: r.revC, netC: r.netC });
        });
        if (rows.length) {
          got = true;
          var preC = 0, postC = 0;
          rows.forEach(function (r) {
            var c = metric === 'rev' ? r.revC : r.netC;
            if (r.month < startMonth) { preC += c; preCount += 1; }
            else { postC += c; postCount += 1; }
          });
          if (preCount) preActual = Math.round(preC / 100);
          if (postCount) postActual = Math.round(postC / 100);
          splitNote = '立下之前留了 ' + preCount + ' 个月账，立下之后留了 ' +
            postCount + ' 个月账。';
        }
      }
    } catch (e) {}
    if (!got) {
      var st = _smState();
      var jd = (st && st.money && st.money.journalDaily &&
        typeof st.money.journalDaily === 'object') ? st.money.journalDaily : {};
      var jdays = Object.keys(jd).map(function (k) { return +k; }).filter(function (d) {
        return isFinite(d) && jd[d] && jd[d].byAcct && _smYearOfDay(d) === year;
      });
      if (jdays.length) {
        got = true;
        countUnit = '天';
        var preJ = 0, postJ = 0, preRev = false, postRev = false;
        jdays.forEach(function (d) {
          var ba = jd[d].byAcct;
          var v, has = true;
          if (metric === 'rev') {
            has = !!(ba.rev_store && _smNum(ba.rev_store.inC) != null);
            v = has ? ba.rev_store.inC : 0;
          } else {
            v = (_smNum(jd[d].inC) || 0) - (_smNum(jd[d].outC) || 0);
          }
          if (d < monthStartDay) { preJ += v; preCount += 1; if (has) preRev = true; }
          else { postJ += v; postCount += 1; if (has) postRev = true; }
        });
        if (preCount && (metric !== 'rev' || preRev)) preActual = Math.round(preJ / 100);
        if (postCount && (metric !== 'rev' || postRev)) postActual = Math.round(postJ / 100);
        splitNote = '立下之前留了 ' + preCount + ' 天账，立下之后留了 ' +
          postCount + ' 天账。';
      }
    }
    if (!got) {
      try {
        if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
          var hs = SIM.cashHistory.filter(function (h) {
            return h && typeof h.day === 'number' && _smYearOfDay(h.day) === year;
          });
          if (hs.length) {
            countUnit = '天';
            var preH = 0, postH = 0;
            hs.forEach(function (h) {
              var v = metric === 'rev' ? (h.rev || 0) : (h.profit || 0);
              if (h.day < monthStartDay) { preH += v; preCount += 1; }
              else { postH += v; postCount += 1; }
            });
            if (preCount) preActual = Math.round(preH);
            if (postCount) postActual = Math.round(postH);
            splitNote = '立下之前留了 ' + preCount + ' 天账，立下之后留了 ' +
              postCount + ' 天账。';
          }
        }
      } catch (e) {}
    }
    if (startMonth === 1) {
      /* 一开年就立下：之前没有月份，全年都在后段里。 */
      preActual = 0; preCount = 0;
      if (postActual == null && fullActual != null) postActual = fullActual;
      splitNote = '决议一开年就立下了，这一年都在立下之后这一段里。';
    }
    /* 前后两段都读到却与全年数对不上（差超过取整的 1 元），
     * 说明两边账不是同一本，后段先标暂无，不摆对不平的数。 */
    if (preActual != null && postActual != null && fullActual != null &&
        Math.abs(preActual + postActual - fullActual) > 1) {
      postActual = null;
      splitNote = '立下之后这一段的账与这一年全年账对不上，先标暂无，等账齐了再看。';
    }
  } else {
    splitNote = '这一年还没到，立下之后这一段先标暂无。';
  }
  function doneOf(v) {
    return (v == null || !(target > 0)) ? null
      : Math.round(v / target * 1000) / 1000;
  }
  var fullDone = doneOf(fullActual), postDone = doneOf(postActual);
  var preRange = startMonth <= 2 ? '1 月' : '1—' + (startMonth - 1) + ' 月';
  /* 月内粒度说明（v2.64，只把话说清，数字与切法一字不动）：
   * 后段从立决议那个月算起、到年底共几个月，立决议日期是哪
   * 天，当月立决议之前那几天也含在后段里，为什么拆不开——
   * 财务按月结账、账本只留每个月的合计数。 */
  var createdDate = _smDateText(item.anchorDay);
  var createdDayOfMonth = created.getDate();
  var preDaysInStartMonth = createdDayOfMonth - 1;
  var postMonthCount = 12 - startMonth + 1;
  var postRange = startMonth >= 12 ? '12 月' : startMonth + '—12 月';
  var granularityNote = '这条决议是 ' + createdDate + ' 立下的，' +
    '立下之后这一段从 ' + year + ' 年 ' + startMonth + ' 月算起，' +
    '到年底（' + postRange + '）共 ' + postMonthCount + ' 个月；' +
    startMonth + ' 月整月都算在这一段里' +
    (preDaysInStartMonth > 0
      ? '，连 ' + startMonth + ' 月 1 日到立决议前一天那 ' +
        preDaysInStartMonth + ' 天也算在内'
      : '，正好赶在 ' + startMonth + ' 月 1 日立下，' +
        '这个月没有立决议之前的日子') +
    '。财务按月结账，账本上只留每个月的合计数，拆不到哪一天，' +
    '所以只能整月算，没法只从立决议那天起算。';
  var yearLabel = year < curYear ? year + ' 年全年' + label + '实际 '
    : year === curYear ? year + ' 年这一年到眼下' + label + '实际 '
    : year + ' 年全年' + label + '实际 ';
  var text = yearLabel + _smTrackValue(metric, fullActual) +
    (startMonth > 1 ? '（立决议之前月份也算在内）' : '') +
    (fullDone == null ? '，占总目标多少暂无' : '，占总目标 ' + _smPct(fullDone)) +
    '，对总目标按这个全年数算；这条决议是 ' + startMonth + ' 月立下的，' +
    '只看立下之后（' + startMonth + ' 月起）' + label + ' ' +
    _smTrackValue(metric, postActual) +
    (postDone == null ? '，占总目标多少暂无' : '，占总目标 ' + _smPct(postDone)) +
    '，摆出来参考，不再加进合计，免得同一笔账算两遍。' +
    (startMonth > 1
      ? '立下之前（' + preRange + '）' + label + ' ' +
        _smTrackValue(metric, preActual) + '。'
      : '') +
    (startMonth > 1 && postActual != null
      ? '立决议的那个月整月算在立下之后这一段里。' : '') +
    granularityNote + splitNote;
  return { itemId: item.id, metric: metric, year: year,
    createdDay: item.anchorDay, createdDate: createdDate,
    createdDayOfMonth: createdDayOfMonth, startMonth: startMonth,
    startYm: year + '-' + (startMonth < 10 ? '0' : '') + startMonth,
    postRange: postRange, postMonthCount: postMonthCount,
    preDaysInStartMonth: preDaysInStartMonth,
    target: target, fullActual: fullActual, fullDone: fullDone,
    preActual: preActual, postActual: postActual, postDone: postDone,
    preCount: preCount, postCount: postCount, countUnit: countUnit,
    targetBasis: 'fullYear', note: splitNote,
    granularityNote: granularityNote, text: text };
}
/* 决议首年双口径（只读现算，不落键、不动现金）：营收与
 * 利润决议才有，门店与口碑决议、查不到的条目记 null。 */
function summitResolutionFirstYear(itemId, atDay) {
  var item = _smFindTrackItem(itemId);
  if (!item || item.kind !== 'resolution') return null;
  var day = _smNum(atDay) != null ? Math.floor(atDay) : _smDay();
  var segs = _smResolutionSegments(item, day);
  return (segs.length && segs[0].firstYear) ? segs[0].firstYear : null;
}
/* 决议逐年分段：从立下那年到约定了结那年逐年摆开。
 * 营收与利润是攒着往总目标走的数，每一年读那一年的真实
 * 账目（企业档案年度账目 → 月账 → 每日总账 → 每日营业
 * 留存），完成多少按这一年实际占总目标算，合起来才是
 * 这条决议眼下的实际；已经走过的年份里有哪一年账读不到，
 * 合计就标暂无，不拿读得到的年份冒充全部。还没到的年份
 * 实际标暂无，也不挡着眼下对账。门店与口碑看的是当下
 * 多少家、多少分，逐年摆年末留存与眼下数，不相加。 */
function _smResolutionSegments(item, day) {
  if (!item || item.kind !== 'resolution') return [];
  var metric = item.metric;
  var targetKey = { rev: 'revYuan', profit: 'profitYuan',
    stores: 'stores', reputation: 'reputation' }[metric];
  var target = item.targets[targetKey];
  var startYear = _smYearOfDay(item.anchorDay);
  var dueYear = _smYearOfDay(item.dueDay || item.anchorDay + 360);
  var curYear = _smYearOfDay(day);
  var rep = metric === 'reputation' ? _smReputation() : null;
  var out = [];
  for (var year = startYear; year <= dueYear; year++) {
    var actual = null, note = '';
    var state = year > curYear ? '还没到' : year === curYear ? '今年' : '已过完';
    if (year <= curYear) {
      if (metric === 'rev' || metric === 'profit') {
        var fin = _smYearFinance(year);
        actual = metric === 'rev' ? fin.revYuan : fin.profitYuan;
        note = fin.note;
      } else if (metric === 'stores') {
        actual = year < curYear ? _smStoresEndOf(year) : _smStoreTotal();
        note = year < curYear
          ? (actual == null ? '这一年末门店数没有留档。' : '按这一年末留存的门店数。')
          : '按眼下门店数。';
      } else {
        actual = year < curYear ? null : rep.score;
        note = year < curYear ? '往年口碑没有留档。' : rep.note;
      }
    } else {
      note = '这一年还没到，实际先标暂无。';
    }
    var done = (actual == null || !(target > 0)) ? null : actual / target;
    var text;
    if (metric === 'rev' || metric === 'profit') {
      text = year + ' 年：总目标 ' + _smTrackValue(metric, target) +
        '，这一年实际 ' + _smTrackValue(metric, actual) +
        (done == null ? '，占总目标多少暂无' : '，占总目标 ' + _smPct(done));
    } else {
      text = year + ' 年：目标 ' + _smTrackValue(metric, target) +
        (metric === 'stores' && year < curYear ? '，年末门店 ' : '，实际 ') +
        _smTrackValue(metric, actual) +
        (done == null ? '，完成暂无' : '，完成 ' + _smPct(done));
    }
    var seg = { year: year, state: state, target: target, actual: actual,
      done: done == null ? null : Math.round(done * 1000) / 1000,
      note: note, text: text };
    if (year === startYear) {
      /* 首年另摆立决议所在月起的后段，与全年数并列；
       * 合计仍用 actual 这个全年数，后段不另加。 */
      var fy = _smFirstYearSplit(item, day, actual);
      if (fy) seg.firstYear = fy;
    }
    out.push(seg);
  }
  return out;
}
/* 决议逐年账目（只读现算，不落键、不动现金）。 */
function summitResolutionYearSegments(itemId, atDay) {
  var item = _smFindTrackItem(itemId);
  if (!item || item.kind !== 'resolution') return null;
  var day = _smNum(atDay) != null ? Math.floor(atDay) : _smDay();
  return _smResolutionSegments(item, day);
}
/* 规划未来年份提前看：目标、责任人、距那一年还有多少天、
 * 眼下家底离目标还差多少。只看不判：不下达成判定、不发
 * 奖金、不记考核，也不落键。家底营收与利润读今年账目，
 * 今年读不到退到去年并明说，两年都读不到标暂无。 */
function summitPlanYearPreview(itemIdOrYear, atDay) {
  var item = typeof itemIdOrYear === 'number'
    ? _smFindTrackItem('plan-' + Math.round(itemIdOrYear))
    : _smFindTrackItem(itemIdOrYear);
  if (!item || item.kind !== 'plan') {
    return { ok: false, reason: '没有这一年的规划目标，先定三年规划。' };
  }
  var day = _smNum(atDay) != null ? Math.floor(atDay) : _smDay();
  var curYear = _smYearOfDay(day);
  if (item.year <= curYear) {
    return { ok: false, reason: item.year + ' 年已经到了，这一年按季追踪对账，不用提前看。' };
  }
  var fin = _smYearFinance(curYear);
  var baseYear = curYear;
  if (fin.revYuan == null && fin.profitYuan == null) {
    fin = _smYearFinance(curYear - 1);
    baseYear = curYear - 1;
  }
  var current = { revYuan: fin.revYuan, profitYuan: fin.profitYuan,
    stores: _smStoreTotal(), baseYear: baseYear };
  function gap(target, now) {
    return (target == null || now == null) ? null : target - now;
  }
  var gaps = { revYuan: gap(item.targets.revYuan, current.revYuan),
    profitYuan: gap(item.targets.profitYuan, current.profitYuan),
    stores: gap(item.targets.stores, current.stores) };
  var daysUntil = _smYearStartDay(item.year) - day;
  var parts = [];
  function part(metric, label, target, now, g) {
    if (target == null) return;
    parts.push(label + '目标 ' + _smTrackValue(metric, target) +
      '，眼下家底 ' + _smTrackValue(metric, now) +
      (g == null ? '，还差多少暂无'
        : g > 0 ? '，还差 ' + _smTrackValue(metric, g)
        : g < 0 ? '，已超过目标 ' + _smTrackValue(metric, -g)
        : '，正好够着目标'));
  }
  part('rev', '营收', item.targets.revYuan, current.revYuan, gaps.revYuan);
  part('profit', '利润', item.targets.profitYuan, current.profitYuan, gaps.profitYuan);
  part('stores', '门店', item.targets.stores, current.stores, gaps.stores);
  var baseNote = (current.revYuan == null && current.profitYuan == null)
    ? '营收与利润家底暂无。'
    : baseYear !== curYear
      ? '营收与利润家底按 ' + baseYear + ' 年账目，今年的账暂无。' : '';
  var text = item.year + ' 年规划目标提前看：' +
    (parts.length ? parts.join('；') + '。' : '这一年还没有定下能对着账看的目标。') +
    _smOwnerText(item.owner) + '。距 ' + item.year + ' 年还有 ' + daysUntil + ' 天。' +
    baseNote + '这一年还没到，先看看家底离目标还差多少，不下达成判定、不发奖金、不记考核。';
  return { ok: true, preview: true, itemId: item.id, year: item.year,
    title: item.title, owner: item.owner, targets: item.targets,
    daysUntilYearStart: daysUntil, current: current, gaps: gaps,
    band: null, verdict: null, text: text };
}
/* 季度节点提醒（只读现算）：快到了、到日子了、逾期了各
 * 一句人话。规划未来年份、已复盘年份与已了结决议不提醒。 */
function _smTrackReminder(item, day, nextDueDay, checkpointCount) {
  if (!item || item.reviewedDay || item.status === '已了结') return null;
  if (item.kind === 'plan' && item.year > _smYearOfDay(day)) return null;
  var daysUntil = nextDueDay - day;
  if (daysUntil > SUMMIT_PARAMS.trackRemindAheadDays) return null;
  var overdueDays = Math.max(0, -daysUntil);
  var state = daysUntil > 0 ? '快到了' : overdueDays > 0 ? '逾期了' : '到日子了';
  var text = daysUntil > 0
    ? '「' + item.title + '」再过 ' + daysUntil + ' 天到季度追踪的日子了（' + _smDateText(nextDueDay) + '），' + _smOwnerText(item.owner) +
      '，到日子把这一季的账摆出来对一对。'
    : overdueDays > 0
      ? '「' + item.title + '」到季度追踪的日子了，已经逾期 ' + overdueDays + ' 天，' +
        _smOwnerText(item.owner) + '，把这一季的账摆出来对一对，别再拖了。'
      : '「' + item.title + '」今天到季度追踪的日子了，' + _smOwnerText(item.owner) +
        '，把这一季的账摆出来对一对。';
  return { itemId: item.id, kind: item.kind, title: item.title,
    year: item.year, owner: item.owner, quarterNo: checkpointCount + 1,
    nextDueDay: nextDueDay, daysUntil: daysUntil, overdueDays: overdueDays,
    state: state, text: text };
}
function _smSortReminders(list) {
  return list.sort(function (a, b) {
    return b.overdueDays - a.overdueDays || a.daysUntil - b.daysUntil;
  });
}
/* 眼下该提醒的季度节点（只读现算，不落键、不动现金；
 * 没办过峰会就没有条目，自然没有提醒）。 */
function summitTrackReminders(atDay) {
  var day = _smNum(atDay) != null ? Math.floor(atDay) : _smDay();
  return _smSortReminders(_smTrackItems().map(function (it) {
    var prog = summitTrackProgress(it.id, day);
    return prog ? prog.reminder : null;
  }).filter(Boolean));
}
/* 一条目标眼下的进度：实际读真实账目，应到进度按时间份额。
 * 规划年份看那一年的账（今年就是今年以来），还没到的年份
 * 只提前看家底差距、不判定；决议营收与利润跨年分段合起来
 * 对总目标，门店与口碑看眼下数；哪样读不到哪样标暂无、
 * 不参与判定。 */
function summitTrackProgress(itemId, atDay) {
  var item = _smFindTrackItem(itemId);
  if (!item) return null;
  var day = _smNum(atDay) != null ? Math.floor(atDay) : _smDay();
  var curYear = _smYearOfDay(day);
  var futurePlan = item.kind === 'plan' && item.year > curYear;
  var year = item.kind === 'plan' ? item.year : curYear;
  /* 还没到的规划年份不读那一年的账，免得把将来的数当实际。 */
  var fin = futurePlan ? { revYuan: null, profitYuan: null, note: '' }
    : _smYearFinance(year);
  var rep = _smReputation();
  var actuals = { revYuan: fin.revYuan, profitYuan: fin.profitYuan,
    stores: item.kind === 'plan' && year < curYear
      ? _smStoresEndOf(year) : _smStoreTotal(),
    reputation: rep.score };
  var segments = item.kind === 'resolution' ? _smResolutionSegments(item, day) : [];
  if (item.kind === 'resolution' &&
      (item.metric === 'rev' || item.metric === 'profit')) {
    /* 跨年合起来对总目标：走过的年份逐年相加，有一年账
     * 读不到合计就标暂无，还没到的年份不挡眼下对账。 */
    var elapsed = segments.filter(function (sg) { return sg.year <= curYear; });
    var total = (day >= item.anchorDay && elapsed.length &&
        elapsed.every(function (sg) { return sg.actual != null; }))
      ? elapsed.reduce(function (n, sg) { return n + sg.actual; }, 0) : null;
    if (item.metric === 'rev') actuals.revYuan = total;
    else actuals.profitYuan = total;
  }
  var preview = futurePlan ? summitPlanYearPreview(item.id, day) : null;
  var expected;
  if (item.kind === 'plan') {
    var jan1 = _smDateOfDay(day);
    var start = new Date(year, 0, 1), end = new Date(year + 1, 0, 1);
    var now = new Date(jan1.getFullYear(), jan1.getMonth(), jan1.getDate());
    expected = Math.min(1, Math.max(0, (now - start) / (end - start)));
  } else {
    var span = Math.max(1, (item.dueDay || item.anchorDay + 360) - item.anchorDay);
    expected = Math.min(1, Math.max(0, (day - item.anchorDay) / span));
  }
  var parts = [];
  function part(key, label, target, actual, money) {
    if (target == null || !(target > 0)) return;
    var done = actual == null ? null : actual / target;
    parts.push({ key: key, label: label, target: target, actual: actual,
      done: done, dev: done == null ? null : done - expected,
      text: label + '目标 ' + (money ? _smMoney(target)
          : key === 'stores' ? target + ' 家' : target + ' 分') +
        '，实际 ' + (actual == null ? '暂无' : money ? _smMoney(actual)
          : key === 'stores' ? actual + ' 家' : actual + ' 分') +
        (done == null ? '，完成进度暂无'
          : '，完成 ' + _smPct(done) + '，' + _smDevText(done - expected)) });
  }
  if (!futurePlan) {
    part('rev', '营收', item.targets.revYuan, actuals.revYuan, true);
    part('profit', '利润', item.targets.profitYuan, actuals.profitYuan, true);
    part('stores', '门店', item.targets.stores, actuals.stores, false);
    part('reputation', '口碑', item.targets.reputation, actuals.reputation, false);
  }
  var scored = parts.filter(function (p) { return p.dev != null; });
  var doneAvg = scored.length
    ? scored.reduce(function (n, p) { return n + p.done; }, 0) / scored.length : null;
  var dev = doneAvg == null ? null : doneAvg - expected;
  var t = _smTrackingPeek();
  var checks = t && Array.isArray(t.checkpoints)
    ? t.checkpoints.filter(function (c) { return c.itemId === item.id; }) : [];
  var nextDueDay = item.anchorDay + SUMMIT_PARAMS.quarterDays * (checks.length + 1);
  var band = futurePlan ? '还没到' : _smBandOf(dev);
  var segText = (segments.length > 1 &&
      (item.metric === 'rev' || item.metric === 'profit'))
    ? '逐年看：' + segments.map(function (sg) { return sg.text; }).join('；') + '。'
    : '';
  /* 首年双口径明示：全年数对总目标，后段只并列参考。 */
  var firstYear = (segments.length && segments[0].firstYear)
    ? segments[0].firstYear : null;
  var firstYearText = firstYear ? firstYear.text : '';
  var text = futurePlan ? preview.text
    : item.title + '，' + _smOwnerText(item.owner) + '。' +
      (parts.length ? parts.map(function (p) { return p.text; }).join('；') + '。'
        : '这条还没有定下能对着账看的目标。') + segText + firstYearText +
      '眼下应到进度 ' + _smPct(expected) +
      (doneAvg == null ? '，完成进度暂无，账齐了再判定。'
        : '，完成进度 ' + _smPct(doneAvg) + '，' + _smDevText(dev) + '，判定：' + band + '。');
  var reminder = _smTrackReminder(item, day, nextDueDay, checks.length);
  return { itemId: item.id, kind: item.kind, title: item.title, year: item.year,
    owner: item.owner, targets: item.targets, actuals: actuals, parts: parts,
    segments: segments, firstYear: firstYear,
    preview: preview, reminder: reminder,
    expected: Math.round(expected * 1000) / 1000,
    done: doneAvg == null ? null : Math.round(doneAvg * 1000) / 1000,
    dev: dev == null ? null : Math.round(dev * 1000) / 1000, band: band,
    checkpointCount: checks.length, nextDueDay: nextDueDay,
    daysUntilQuarter: nextDueDay - day,
    overdueDays: Math.max(0, day - nextDueDay),
    quarterDue: !futurePlan && day >= nextDueDay, text: text };
}
/* 指定责任人：只能从真实名单里选，名单暂无就明说。 */
function summitAssignTrackOwner(itemId, ownerId) {
  var item = _smFindTrackItem(itemId);
  if (!item) return { ok: false, reason: '没有这一条决议或目标，先定规划或立决议。' };
  var owners = summitTrackOwners();
  if (!owners.length) {
    return { ok: false, reason: '各中心负责人名单暂无，眼下指定不了责任人，先标暂无。' };
  }
  var owner = _smFindOwner(ownerId);
  if (!owner) return { ok: false, reason: '名单里没有这个人，责任人只能从各中心负责人里选。' };
  var s = _smEnsure();
  if (!s) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var before = s.tracking.owners[itemId] || null;
  s.tracking.owners[itemId] = owner;
  var day = _smDay();
  s.lastDay = day;
  var text = '「' + item.title + '」的责任人定为 ' + _smOwnerText(owner) +
    (before && before.id !== owner.id ? '，接替 ' + _smOwnerText(before) : '') + '。';
  _smLog(s, day, text, 0);
  _smBump();
  return { ok: true, itemId: itemId, owner: owner, before: before, text: text };
}
/* 亲手立一条决议：定下看哪样账、目标多少、多久了结。 */
function summitAddResolution(input) {
  input = (input && typeof input === 'object') ? input : {};
  var title = String(input.title == null ? '' : input.title).trim().slice(0, 60);
  var metric = ['rev', 'profit', 'stores', 'reputation'].indexOf(input.metric) >= 0
    ? input.metric : null;
  var target = _smNum(+input.target) > 0 ? Math.round(+input.target * 10) / 10 : null;
  if (!title) return { ok: false, reason: '决议得有个说法，先把要办的事写清。' };
  if (!metric) return { ok: false, reason: '决议要定下看哪样账：营收、利润、门店数还是口碑。' };
  if (target == null) return { ok: false, reason: '决议目标要定个大于零的数。' };
  if (metric === 'stores' && target > SUMMIT_PARAMS.maxStoreTarget) {
    return { ok: false, reason: '门店目标定得太离谱，先定个够得着的数。' };
  }
  var owner = null;
  if (input.ownerId) {
    owner = _smFindOwner(input.ownerId);
    if (!owner) return { ok: false, reason: '名单里没有这个人，责任人只能从各中心负责人里选。' };
  }
  var days = _smNum(+input.dueInDays) > 0
    ? Math.min(1440, Math.max(30, Math.round(+input.dueInDays))) : 360;
  var s = _smEnsure();
  if (!s) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var day = _smDay();
  s.seq += 1;
  var rec = { id: 'res-' + s.seq, title: title, metric: metric, target: target,
    createdDay: day, dueDay: day + days, status: '推进中' };
  s.tracking.resolutions.push(rec);
  if (owner) s.tracking.owners[rec.id] = owner;
  s.lastDay = day;
  var label = { rev: '营收', profit: '利润', stores: '门店', reputation: '口碑' }[metric];
  var text = '峰会决议立下了：「' + title + '」，' + label + '目标 ' +
    (metric === 'rev' || metric === 'profit' ? _smMoney(target)
      : metric === 'stores' ? target + ' 家' : target + ' 分') +
    '，' + _smDateText(rec.dueDay) + ' 前了结，' + _smOwnerText(owner) +
    '。往后每 90 天追踪一次进度。';
  _smArchive(s, '战略', '峰会决议：' + title, text, null);
  _smLog(s, day, text, 0);
  _smBump();
  return { ok: true, resolution: rec, owner: owner, text: text };
}
/* 季度追踪一次：节点没到不提前算，账读不到不下判定；
 * 落档后给责任人评分，达标奖金真扣、现金不够记待发，
 * 未达标记入本域考核台账并明示影响。 */
function summitRunQuarterCheck(itemId) {
  var item = _smFindTrackItem(itemId);
  if (!item) return { ok: false, reason: '没有这一条决议或目标，先定规划或立决议。' };
  if (item.kind === 'plan' && item.year > _smYearOfDay(_smDay())) {
    return { ok: false, reason: item.year + ' 年还没到，这条目标等到了那一年再逐季追踪。' };
  }
  var prog = summitTrackProgress(itemId);
  if (!prog.quarterDue) {
    return { ok: false, reason: '这一季的追踪节点在' + _smDateText(prog.nextDueDay) + '，还差 ' + (prog.nextDueDay - _smDay()) + ' 天，到了日子再对账。' };
  }
  if (prog.done == null) {
    return { ok: false, reason: '这一条的实际账目暂无，先不下判定，等账齐了再追踪这一季。' };
  }
  var s = _smEnsure();
  if (!s) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var day = _smDay();
  var quarterNo = prog.checkpointCount + 1;
  var score = Math.max(0, Math.min(100, Math.round(80 + prog.dev * 100)));
  var met = prog.band === '正常';
  s.seq += 1;
  var check = { id: 'chk-' + s.seq, itemId: itemId, title: item.title,
    quarterNo: quarterNo, day: day, date: _smDateText(day),
    expected: prog.expected, done: prog.done, dev: prog.dev, band: prog.band,
    targets: prog.targets, actuals: prog.actuals, owner: item.owner,
    score: score, text: prog.text };
  var bonusYuan = met && item.owner ? SUMMIT_PARAMS.trackBonusYuan : 0;
  var bonusStatus = !item.owner ? '无责任人' : !met ? '不发' : '待发';
  var paid = 0;
  if (bonusYuan > 0 && _smCash() != null && _smCash() >= bonusYuan &&
      _smSpend(bonusYuan, '战略执行季度考核奖金：' + item.title)) {
    paid = bonusYuan;
    bonusStatus = '已发';
  }
  var perfNote = !item.owner
    ? '这一条还没有责任人，评分先记在台账上，奖金无处发；指定责任人后往后季度照常考核。'
    : met
      ? _smOwnerText(item.owner) + '这一季达标，评分 ' + score + ' 分记入峰会考核台账' +
        (bonusStatus === '已发' ? '，奖金 ' + _smMoney(paid) + ' 已真扣发放。'
          : '，奖金 ' + _smMoney(bonusYuan) + ' 因账上现金不够先记待发，现金宽裕时亲手补发。')
      : _smOwnerText(item.owner) + '这一季未达标，评分 ' + score +
        ' 分记入峰会考核台账，这一季不发奖金；这笔记录只留在峰会台账里，' +
        '不与既有奖金、绩效重复计算，年底复盘时一并摆出来讲。';
  var assessment = { id: 'asm-' + s.seq, itemId: itemId, title: item.title,
    checkpointId: check.id, quarterNo: quarterNo, day: day,
    owner: item.owner, score: score, band: prog.band, met: met,
    bonusYuan: bonusYuan, bonusStatus: bonusStatus, perfNote: perfNote };
  check.assessmentId = assessment.id;
  s.tracking.checkpoints.push(check);
  s.tracking.assessments.push(assessment);
  s.lastDay = day;
  var text = '第 ' + quarterNo + ' 季追踪「' + item.title + '」：' + prog.text + perfNote;
  _smArchive(s, met ? '荣誉' : '战略',
    item.title + '第 ' + quarterNo + ' 季追踪：' + prog.band, text, paid ? -paid : null);
  _smLog(s, day, text, paid ? -paid : 0);
  _smBump();
  return { ok: true, checkpoint: check, assessment: assessment,
    bonusPaidYuan: paid, text: text };
}
/* 补发待发奖金：真扣，现金不够整笔拒绝、什么都不动。 */
function summitPayTrackBonus(assessmentId) {
  var t = _smTrackingPeek();
  var asm = null;
  if (t && Array.isArray(t.assessments)) {
    t.assessments.forEach(function (a) { if (a.id === assessmentId) asm = a; });
  }
  if (!asm) return { ok: false, reason: '考核台账上没有这一笔。' };
  if (asm.bonusStatus !== '待发' || !(asm.bonusYuan > 0)) {
    return { ok: false, already: asm.bonusStatus === '已发',
      reason: '这一笔奖金眼下是「' + asm.bonusStatus + '」，不用再发。' };
  }
  var gate = _smCashGate(asm.bonusYuan, '补发「' + asm.title + '」的考核奖金');
  if (gate) return { ok: false, reason: gate };
  if (!_smSpend(asm.bonusYuan, '战略执行季度考核奖金补发：' + asm.title)) {
    return { ok: false, reason: '这笔钱没付出去，奖金先记着待发。' };
  }
  var s = _smEnsure();
  var day = _smDay();
  asm.bonusStatus = '已发';
  asm.paidDay = day;
  s.lastDay = day;
  var text = '「' + asm.title + '」第 ' + asm.quarterNo + ' 季考核奖金 ' +
    _smMoney(asm.bonusYuan) + ' 已补发给 ' + _smOwnerText(asm.owner) + '，现金已真扣。';
  _smLog(s, day, text, -asm.bonusYuan);
  _smBump();
  return { ok: true, assessment: asm, paidYuan: asm.bonusYuan, text: text };
}
/* 严重偏离才轮到亲手处置；判定看眼下真实账目现算。 */
function _smSevereGate(itemId) {
  var item = _smFindTrackItem(itemId);
  if (!item) return { ok: false, reason: '没有这一条决议或目标，先定规划或立决议。' };
  var prog = summitTrackProgress(itemId);
  if (prog.band !== '严重偏离') {
    return { ok: false, reason: '「' + item.title + '」眼下判定是「' + prog.band +
      '」，还没到严重偏离，先按季追踪盯着，不必急着处置。' };
  }
  return { ok: true, item: item, prog: prog };
}
/* 追加投入：真扣现金，现金不够整笔拒绝、零副作用。 */
/* v2.66 大事拦截扩围：给严重偏离的目标追加大笔投入满 ¥500,000 是大额投资；退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次整笔拦下、零副作用，
 * 返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再办才放行。没退居二线、没到那条线、
 * 判定口未拼入，一律照旧。 */
function _smFounderGate(kind, amountYuan, opts, what) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = kind;
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
    }
  }
  if (opts && opts.founderConfirmed) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
    return null;
  }
  var fn = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.fdrBackstageMajorGate === 'function') fn = GAME.sel.fdrBackstageMajorGate;
  } catch (e) {}
  if (!fn && typeof fdr2BackstageMajorGate === 'function') fn = fdr2BackstageMajorGate;
  if (!fn) return null;
  var g = null;
  try { g = fn(_kind, _amt, (opts && opts.probe) ? { probe: true } : undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: _kind,
      amountYuan: _amt,
      reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: _kind, amountYuan: _amt,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan,
      totalYuan: g.totalYuan,
      reason: (g.reason || '这件大事须你亲手拍板') +
        '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
  }
  return null;
}
/* 界面按钮入口：大额追加先拦下请老板确认，亲手点确认才投入 */
function summitTrackInvestUI(itemId, amountYuan) {
  var r = summitTrackInvest(itemId, amountYuan);
  if (r && !r.ok && r.needFounderConfirm && typeof confirm === 'function' &&
      confirm(r.reason + '\n\n你确认亲手拍板追加这笔投入吗？'))
    r = summitTrackInvest(itemId, amountYuan, null, { founderConfirmed: true });
  /* v3.21 B 组：追加投入办不成（钱不够/条目已不在）把原因
   * 当场说清，此前只重渲染像没点中；大事确认已在框里说过
   * 的不重复提示。 */
  if (r && r.ok === false && !r.needFounderConfirm && r.reason &&
      typeof toastMsg === 'function') {
    try { toastMsg('⚠ ' + r.reason); } catch (e) {}
  }
  return r;
}
function summitTrackInvest(itemId, amountYuan, note, opts) {
  var gate0 = _smSevereGate(itemId);
  if (!gate0.ok) return gate0;
  var amount = _smNum(+amountYuan) > 0 ? Math.round(+amountYuan) : null;
  if (amount == null) return { ok: false, reason: '追加投入要定个大于零的数。' };
  var gate = _smCashGate(amount, '给「' + gate0.item.title + '」追加投入');
  if (gate) return { ok: false, reason: gate };
  var _fgTrack = _smFounderGate('invest', amount, opts, '给「' + gate0.item.title + '」追加这笔投入');
  if (_fgTrack) return _fgTrack;
  if (!_smSpend(amount, '战略执行严重偏离追加投入：' + gate0.item.title)) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '这笔钱没付出去，投入先缓一缓。' };
  }
  var s = _smEnsure();
  var day = _smDay();
  s.seq += 1;
  var why = String(note == null ? '' : note).trim().slice(0, 80);
  var rec = { id: 'dsp-' + s.seq, itemId: itemId, title: gate0.item.title,
    kind: '追加投入', day: day, amountYuan: amount, note: why,
    band: gate0.prog.band, dev: gate0.prog.dev };
  s.tracking.disposals.push(rec);
  s.lastDay = day;
  var text = '「' + gate0.item.title + '」严重偏离，老板亲手追加投入 ' +
    _smMoney(amount) + (why ? '（' + why + '）' : '') +
    '，现金已真扣，往后季度继续对着账追踪。依据：' + gate0.prog.text;
  _smArchive(s, '战略', gate0.item.title + '严重偏离追加投入', text, -amount);
  _smLog(s, day, text, -amount);
  _smBump();
  return { ok: true, disposal: rec, paidYuan: amount, text: text };
}
/* 调整目标：旧目标留痕，不抹掉；规划年份改的是规划本身。 */
function summitTrackAdjustTarget(itemId, newTargets, reason) {
  var gate0 = _smSevereGate(itemId);
  if (!gate0.ok) return gate0;
  newTargets = (newTargets && typeof newTargets === 'object') ? newTargets : {};
  var item = gate0.item;
  var changes = [];
  function pick(key, label, val) {
    if (val == null || val === '') return true;
    var n = _smNum(+val) > 0 ? Math.round(+val * 10) / 10 : null;
    if (n == null) return false;
    changes.push({ key: key, label: label, from: item.targets[key], to: n });
    return true;
  }
  var okAll = true;
  if (item.kind === 'plan') {
    okAll = pick('revYuan', '营收目标', newTargets.revYuan) &&
      pick('profitYuan', '利润目标', newTargets.profitYuan) &&
      pick('stores', '门店目标', newTargets.stores);
  } else {
    var key = { rev: 'revYuan', profit: 'profitYuan',
      stores: 'stores', reputation: 'reputation' }[item.metric];
    okAll = pick(key, '决议目标', newTargets.target != null ? newTargets.target : newTargets[key]);
  }
  if (!okAll) return { ok: false, reason: '新目标要定大于零的数。' };
  if (!changes.length) return { ok: false, reason: '新目标还没填，调整不了。' };
  var storeChange = changes.filter(function (c) { return c.key === 'stores'; })[0];
  if (storeChange && storeChange.to > SUMMIT_PARAMS.maxStoreTarget) {
    return { ok: false, reason: '门店目标定得太离谱，先定个够得着的数。' };
  }
  var s = _smEnsure();
  if (!s) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var day = _smDay();
  if (item.kind === 'plan') {
    s.plan.years.forEach(function (y) {
      if (y.year !== item.year) return;
      changes.forEach(function (c) {
        if (c.key === 'revYuan') y.revTargetYuan = Math.round(c.to);
        if (c.key === 'profitYuan') y.profitTargetYuan = Math.round(c.to);
        if (c.key === 'stores') y.storeTarget = Math.round(c.to);
      });
    });
  } else {
    s.tracking.resolutions.forEach(function (r) {
      if (r.id === itemId) r.target = changes[0].to;
    });
  }
  s.seq += 1;
  var why = String(reason == null ? '' : reason).trim().slice(0, 80);
  var rec = { id: 'adj-' + s.seq, itemId: itemId, title: item.title,
    day: day, changes: changes, reason: why, band: gate0.prog.band, dev: gate0.prog.dev };
  s.tracking.adjustments.push(rec);
  s.tracking.disposals.push({ id: 'dsp-' + s.seq, itemId: itemId,
    title: item.title, kind: '调整目标', day: day, amountYuan: 0, note: why });
  s.lastDay = day;
  var text = '「' + item.title + '」严重偏离，老板亲手调整目标：' +
    changes.map(function (c) {
      return c.label + '由 ' + (c.from == null ? '暂无' : c.from) + ' 改为 ' + c.to;
    }).join('，') + (why ? '。缘由：' + why : '') +
    '。旧目标留痕不抹，往后季度按新目标对账。依据：' + gate0.prog.text;
  _smArchive(s, '战略', item.title + '严重偏离调整目标', text, null);
  _smLog(s, day, text, 0);
  _smBump();
  return { ok: true, adjustment: rec, text: text };
}
/* 更换责任人：旧人留痕，新人只能从真实名单里选。 */
function summitTrackReplaceOwner(itemId, ownerId, reason) {
  var gate0 = _smSevereGate(itemId);
  if (!gate0.ok) return gate0;
  var owner = _smFindOwner(ownerId);
  if (!owner) {
    return { ok: false, reason: summitTrackOwners().length
      ? '名单里没有这个人，责任人只能从各中心负责人里选。'
      : '各中心负责人名单暂无，眼下换不了责任人。' };
  }
  var before = gate0.item.owner;
  if (before && before.id === owner.id) {
    return { ok: false, reason: '责任人已经是 ' + _smOwnerText(owner) + ' 了，不用再换。' };
  }
  var s = _smEnsure();
  if (!s) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var day = _smDay();
  s.tracking.owners[itemId] = owner;
  s.seq += 1;
  var why = String(reason == null ? '' : reason).trim().slice(0, 80);
  var rec = { id: 'dsp-' + s.seq, itemId: itemId, title: gate0.item.title,
    kind: '更换责任人', day: day, amountYuan: 0, note: why,
    fromOwner: before, toOwner: owner };
  s.tracking.disposals.push(rec);
  s.lastDay = day;
  var text = '「' + gate0.item.title + '」严重偏离，责任人由 ' + _smOwnerText(before) +
    ' 换为 ' + _smOwnerText(owner) + (why ? '。缘由：' + why : '') +
    '。旧责任人的考核记录留痕不抹。依据：' + gate0.prog.text;
  _smArchive(s, '战略', gate0.item.title + '严重偏离更换责任人', text, null);
  _smLog(s, day, text, 0);
  _smBump();
  return { ok: true, disposal: rec, owner: owner, before: before, text: text };
}
/* 追踪总览（只读现算，不落键、不动现金）。 */
function summitTrackingOverview() {
  var t = _smTrackingPeek();
  var items = _smTrackItems().map(function (it) { return summitTrackProgress(it.id); });
  return { owners: summitTrackOwners(), items: items,
    checkpoints: t && Array.isArray(t.checkpoints) ? t.checkpoints.slice() : [],
    assessments: t && Array.isArray(t.assessments) ? t.assessments.slice() : [],
    disposals: t && Array.isArray(t.disposals) ? t.disposals.slice() : [],
    adjustments: t && Array.isArray(t.adjustments) ? t.adjustments.slice() : [],
    pendingBonuses: t && Array.isArray(t.assessments)
      ? t.assessments.filter(function (a) { return a.bonusStatus === '待发'; }) : [],
    reminders: _smSortReminders(items.map(function (p) { return p.reminder; })
      .filter(Boolean)),
    remindAheadDays: SUMMIT_PARAMS.trackRemindAheadDays,
    bonusYuan: SUMMIT_PARAMS.trackBonusYuan, quarterDays: SUMMIT_PARAMS.quarterDays };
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
  _smTrackItems().forEach(function (it) {
    if (it.kind === 'plan' && it.year > year) return;
    if (it.reviewedDay || it.status === '已了结') return;
    var prog = summitTrackProgress(it.id, target);
    var rem = prog && prog.reminder;
    /* 战略提醒进待办（v2.63）：季度节点快到/到日子/逾期时
     * 递一件待办到老板桌上，同条目同季度只占一件，逾期
     * 再提醒只更新这一件的内容，不刷屏；只提醒，不替
     * 老板追踪、不扣钱。待办队列不在场时照旧只发提醒。 */
    if (rem && typeof immEnqueue === 'function') {
      try {
        immEnqueue({ kind: 'summit',
          title: '「' + rem.title + '」季度追踪' + rem.state,
          body: rem.text, dueDay: rem.nextDueDay,
          sourceKey: 'summit-track:' + rem.itemId + ':' + rem.quarterNo,
          speaker: { name: (rem.owner && rem.owner.name) || '林静姝',
            role: (rem.owner && rem.owner.role) || '董事会秘书',
            from: 'CEO 办公室' },
          options: [{ id: 'see', label: '去对这一季的账', primary: true },
            { id: 'later', label: '先放一放' }],
          payload: { itemId: rem.itemId, quarterNo: rem.quarterNo } });
      } catch (e) {}
    }
    if (rem && rem.state === '快到了') {
      notice('track-quarter-soon:' + it.id + ':' + rem.quarterNo, rem.text);
    }
    if (rem && target >= prog.nextDueDay) {
      var dueKey = 'track-quarter:' + it.id + ':' + rem.quarterNo;
      if (!s.notices[dueKey]) {
        notice(dueKey, rem.text);
      } else if (rem.overdueDays >= 30) {
        /* 到日子提醒过后还拖着，距上次提醒满 30 天再提醒
         * 一次，把逾期多少天说清；只提醒，不替老板追踪。 */
        var prefix = 'track-quarter-overdue:' + it.id + ':' + rem.quarterNo + ':';
        var lastNoticeDay = s.notices[dueKey] || 0;
        Object.keys(s.notices).forEach(function (k) {
          if (k.indexOf(prefix) === 0 && s.notices[k] > lastNoticeDay) {
            lastNoticeDay = s.notices[k];
          }
        });
        if (target - lastNoticeDay >= 30) {
          notice(prefix + target, rem.text);
        }
      }
    }
    if (prog && prog.band === '严重偏离') {
      notice('track-severe:' + it.id + ':' + prog.checkpointCount + ':' + Math.floor(target / SUMMIT_PARAMS.quarterDays),
        '「' + it.title + '」严重偏离：' + prog.text +
        '老板可以亲手追加投入、调整目标或更换责任人。');
    }
  });
  if (s.tracking && Array.isArray(s.tracking.assessments)) {
    s.tracking.assessments.forEach(function (a) {
      if (a.bonusStatus === '待发') {
        notice('track-bonus:' + a.id,
          '「' + a.title + '」第 ' + a.quarterNo + ' 季考核奖金 ' +
          _smMoney(a.bonusYuan) + ' 还记着待发，现金宽裕时记得补发给 ' +
          _smOwnerText(a.owner) + '。');
      }
    });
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
    tracking: summitTrackingOverview(),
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

function _smTrackDomId(id) { return String(id).replace(/[^a-zA-Z0-9]/g, '-'); }
function _smOwnerOptions(owners, selectedId) {
  return owners.map(function (o) {
    return '<option value="' + _smEsc(o.id) + '"' +
      (o.id === selectedId ? ' selected' : '') + '>' +
      _smEsc(_smOwnerText(o)) + '</option>';
  }).join('');
}
function _smTrackingHTML(ov) {
  var tr = ov.tracking;
  var h = '<h4>决议与目标追踪</h4>';
  h += '<p>会上定下的事不能散会就忘：每条决议、每个规划年份都定个责任人，' +
    '每 90 天把真实账目摆出来对一对进度。落后不多是正常，落后一截要留意，' +
    '落后太多就是严重偏离，老板可以亲手追加投入、调整目标或更换责任人。' +
    '季度达标给责任人发奖金 ' + _smMoney(tr.bonusYuan) + '，未达标记入考核台账，' +
    '不与既有奖金、绩效重复计算。</p>';
  if (!tr.owners.length) {
    h += '<p>各中心负责人名单暂无，责任人先标暂无，等名单齐了再指定。</p>';
  }
  if (tr.reminders && tr.reminders.length) {
    h += '<p><strong>该追踪了</strong></p><ul>';
    tr.reminders.forEach(function (r) {
      h += '<li>' + _smEsc(r.text) + '</li>';
    });
    h += '</ul>';
  }
  if (!tr.items.length) {
    h += '<p>眼下还没有要追踪的决议或规划目标。定下三年规划后，逐年目标会自动摆到这里逐季对账；' +
      '也可以先在下面立一条决议。</p>';
  } else {
    h += '<ul>';
    tr.items.forEach(function (p) {
      var dom = _smTrackDomId(p.itemId);
      if (p.preview) {
        h += '<li>' + _smEsc(p.title) + '，' + _smEsc(_smOwnerText(p.owner)) +
          '。距 ' + p.year + ' 年还有 ' + p.preview.daysUntilYearStart + ' 天。' +
          '<details><summary>提前看看这一年离目标还差多少</summary><p>' +
          _smEsc(p.preview.text) + '</p></details>';
      } else {
        h += '<li>' + _smEsc(p.text) +
          '下一季追踪在' + _smDateText(p.nextDueDay) +
          (p.overdueDays > 0 ? '，已经逾期 ' + p.overdueDays + ' 天。'
            : p.quarterDue ? '，今天到日子了。'
            : '，还差 ' + p.daysUntilQuarter + ' 天。');
        if (p.segments && p.segments.length > 1) {
          h += '<details><summary>逐年看看这条决议的账</summary><ul>';
          p.segments.forEach(function (sg) {
            h += '<li>' + _smEsc(sg.text) + '。' +
              (sg.note ? _smEsc(sg.note) : '') +
              (sg.firstYear ? '<br>' + _smEsc(sg.firstYear.text) : '') +
              '</li>';
          });
          h += '</ul></details>';
        }
      }
      if (tr.owners.length) {
        h += ' <label>责任人<select id="summitTrackOwner-' + dom + '">' +
          _smOwnerOptions(tr.owners, p.owner && p.owner.id) + '</select></label>' +
          ' <button onclick="GAME.mut.summit.assignTrackOwner(\'' + _smJsId(p.itemId) +
          '\',document.getElementById(\'summitTrackOwner-' + dom + '\').value)">定责任人</button>';
      }
      if (p.quarterDue) {
        h += ' <button onclick="GAME.mut.summit.runQuarterCheck(\'' + _smJsId(p.itemId) +
          '\')">追踪这一季</button>';
      }
      if (p.band === '严重偏离') {
        h += '<br>这一条严重偏离，老板亲手处置：' +
          '<label>追加投入（元）<input id="summitTrackInvest-' + dom +
          '" type="number" min="0" placeholder="如 200000"></label>' +
          ' <button onclick="summitTrackInvestUI(\'' + _smJsId(p.itemId) +
          '\',+document.getElementById(\'summitTrackInvest-' + dom + '\').value)">追加投入</button> ' +
          '<label>新营收目标或决议目标<input id="summitTrackTarget-' + dom +
          '" type="number" min="0"></label>' +
          ' <button onclick="GAME.mut.summit.trackAdjustTarget(\'' + _smJsId(p.itemId) +
          '\',{revYuan:+document.getElementById(\'summitTrackTarget-' + dom + '\').value,' +
          'target:+document.getElementById(\'summitTrackTarget-' + dom + '\').value},' +
          '\'严重偏离，亲手调整\')">调整目标并留痕</button>';
        if (tr.owners.length) {
          h += ' <label>换责任人<select id="summitTrackReplace-' + dom + '">' +
            _smOwnerOptions(tr.owners, null) + '</select></label>' +
            ' <button onclick="GAME.mut.summit.trackReplaceOwner(\'' + _smJsId(p.itemId) +
            '\',document.getElementById(\'summitTrackReplace-' + dom + '\').value,' +
            '\'严重偏离，亲手更换\')">更换责任人</button>';
        }
      }
      h += '</li>';
    });
    h += '</ul>';
  }
  h += '<p>立一条新决议：' +
    '<label>要办的事<input id="summitResTitle" type="text" placeholder="如把口碑做回 80 分"></label> ' +
    '<label>看哪样账<select id="summitResMetric">' +
    '<option value="rev">营收</option><option value="profit">利润</option>' +
    '<option value="stores">门店数</option><option value="reputation">口碑</option></select></label> ' +
    '<label>目标<input id="summitResTarget" type="number" min="0"></label> ' +
    '<label>多久了结（天）<input id="summitResDays" type="number" min="30" placeholder="360"></label>';
  if (tr.owners.length) {
    h += ' <label>责任人<select id="summitResOwner">' +
      _smOwnerOptions(tr.owners, null) + '</select></label>';
  }
  h += ' <button onclick="GAME.mut.summit.addResolution({title:document.getElementById(\'summitResTitle\').value,' +
    'metric:document.getElementById(\'summitResMetric\').value,' +
    'target:+document.getElementById(\'summitResTarget\').value,' +
    'dueInDays:+document.getElementById(\'summitResDays\').value' +
    (tr.owners.length ? ',ownerId:document.getElementById(\'summitResOwner\').value' : '') +
    '})">立决议</button></p>';
  if (tr.assessments.length) {
    h += '<h4>季度考核台账</h4><ul>';
    tr.assessments.slice(-5).reverse().forEach(function (a) {
      h += '<li>「' + _smEsc(a.title) + '」第 ' + a.quarterNo + ' 季，' +
        _smEsc(_smOwnerText(a.owner)) + '，评分 ' + a.score + ' 分，判定 ' +
        _smEsc(a.band) + '，奖金 ' + _smEsc(a.bonusStatus) +
        (a.bonusYuan ? '（' + _smMoney(a.bonusYuan) + '）' : '') + '。' +
        _smEsc(a.perfNote || '');
      if (a.bonusStatus === '待发') {
        h += ' <button onclick="GAME.mut.summit.payTrackBonus(\'' + _smJsId(a.id) +
          '\')">补发奖金</button>';
      }
      h += '</li>';
    });
    h += '</ul>';
  }
  if (tr.disposals.length) {
    h += '<ul>';
    tr.disposals.slice(-3).reverse().forEach(function (d) {
      h += '<li>' + _smDateText(d.day) + '处置「' + _smEsc(d.title) + '」：' +
        _smEsc(d.kind) + (d.amountYuan ? ' ' + _smMoney(d.amountYuan) : '') +
        (d.note ? '，' + _smEsc(d.note) : '') + '。</li>';
    });
    h += '</ul>';
  }
  return h;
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
        h += '<li>' + _smDateText(r.day) + '滚动修编' +
          (r.reason ? '，缘由：' + _smEsc(r.reason) : '') +
          '，花了 ' + _smMoney(r.costYuan) + '。</li>';
      });
      h += '</ul>';
    }
  }

  h += _smTrackingHTML(ov);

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
        h += '（' + _smDateText(t.doneDay) + '勾掉）';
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
      h += '<li>' + _smDateText(entry.day) + '：' + _smEsc(entry.text) + '</li>';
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
      GAME.sel.summitTrackingOverview = summitTrackingOverview;
      GAME.sel.summitTrackProgress = summitTrackProgress;
      GAME.sel.summitTrackOwners = summitTrackOwners;
      GAME.sel.summitResolutionYearSegments = summitResolutionYearSegments;
      GAME.sel.summitResolutionFirstYear = summitResolutionFirstYear;
      GAME.sel.summitPlanYearPreview = summitPlanYearPreview;
      GAME.sel.summitTrackReminders = summitTrackReminders;
    }
    if (GAME.mut) {
      if (!GAME.mut.summit) GAME.mut.summit = {};
      GAME.mut.summit.holdReview = summitHoldReview;
      GAME.mut.summit.setPlan = summitSetPlan;
      GAME.mut.summit.revisePlan = summitRevisePlan;
      GAME.mut.summit.reviewPlanYear = summitReviewPlanYear;
      GAME.mut.summit.brandAudit = summitBrandAudit;
      GAME.mut.summit.completeBrandTask = summitCompleteBrandTask;
      GAME.mut.summit.assignTrackOwner = summitAssignTrackOwner;
      GAME.mut.summit.addResolution = summitAddResolution;
      GAME.mut.summit.runQuarterCheck = summitRunQuarterCheck;
      GAME.mut.summit.payTrackBonus = summitPayTrackBonus;
      GAME.mut.summit.trackInvest = summitTrackInvest;
      GAME.mut.summit.trackAdjustTarget = summitTrackAdjustTarget;
      GAME.mut.summit.trackReplaceOwner = summitTrackReplaceOwner;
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
 *    summitTrackingOverview / summitTrackProgress /
 *    summitTrackOwners / summitResolutionYearSegments /
 *    summitResolutionFirstYear /
 *    summitPlanYearPreview / summitTrackReminders /
 *    summitAssignTrackOwner /
 *    summitAddResolution / summitRunQuarterCheck /
 *    summitPayTrackBonus / summitTrackInvest /
 *    summitTrackAdjustTarget / summitTrackReplaceOwner /
 *    summitHTML。追踪状态挂 state.summit.tracking，旧档
 *    由 summitRestore() 懒补齐，format 不用升。
 * 2) 日界 tick：在日界推进处调 summitV260Tick(day)（幂等；
 *    没办过时零变化，只提醒复盘未开、规划年份到复盘时候、
 *    修编窗口开了、台账事项拖久了、季度节点快到与到日子
 *    （含逾期多少天）、严重偏离与奖金待发，不自动开会、
 *    不自动追踪、不自动扣钱）。
 * 3) save.js：白名单加 summit 一键，恢复段调 summitRestore()
 *    （没这个键不落键；只自愈自己的台账，不重放纪要进企业
 *    档案，防串档）。format 不用升。
 * 4) 界面挂载：CEO 总览拼 summitHTML()；按钮 onclick 直调
 *    GAME.mut.summit.*（holdReview / setPlan / revisePlan /
 *    reviewPlanYear / brandAudit / completeBrandTask /
 *    assignTrackOwner / addResolution / runQuarterCheck /
 *    payTrackBonus / trackInvest / trackAdjustTarget /
 *    trackReplaceOwner，规划
 *    目标读 #summitRevTarget / #summitStoreTarget /
 *    #summitProfitTarget，修编读 #summitReviseRev /
 *    #summitReviseStores / #summitReviseReason），宿主在调用
 *    后重渲染本卡片，失败时把返回的 reason 显示给老板。
 *    只读入口 summitOverview() / GAME.sel.summitOverview()。 */
