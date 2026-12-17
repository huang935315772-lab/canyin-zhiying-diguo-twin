/* ================= 月度经营分析（sandbox/monthreport.js）v2.52 =================
 * 一个月过完，把这个月的账翻出来看看：挣了多少、花在哪儿、门店和
 * 现金比上个月是多是少。每月过完日界自动生成上月报告并留档（最多
 * 留 24 份），玩家也可以亲手点「补一份上月报告」。生成报告只读账、
 * 只留档，不动现金、不改任何经营数字。
 * 读账顺序与年度大会同源、全程守卫、读不到标「暂无」不编数：
 *  月账（finLedgerMonths，整数分，科目齐全）→ 每日总账
 *  （GAME.state.money.journalDaily 按月汇总）→ 每日营业留存
 *  （SIM.cashHistory）。企业档案的年度账目（histYearFinance）只有
 *  全年汇总、拆不到某一个月，故不拿它冒充月数；门店与现金的月末
 *  数先读企业档案的月度留存（history.monthly），再读留存的每日
 *  现金 / 总账净进出，上月刚过完时才读眼下的门店数与现金。
 * 预算只读财务那边已下达的那一份（valuation.finBudget.budget.months，
 * 整数分），只读不种子；还没下达就如实说还没定预算，并告诉玩家去
 * 哪儿下达，不假装有数。
 * 状态挂 GAME.state.monthreport，玩家生成或日界生成才落键；只读与
 * 渲染不落键。日界推进走 monthreportV253Tick(day)（集成组挂载，
 * 旧名 monthreportV252Tick 同实现保留兼容）；跨月只生成上月那一
 * 份，重复调用不重复生成。
 * v2.53 遗留收尾：报告生成后账目后来补齐/变化（月账后到等），
 * 日界 tick、玩家再点补报告、或亲手调 monthreportRefresh(ym) 时
 * 自动重算刷新同一份（不新增第二份、不动现金），并标记已更新、
 * 账目截至日与最近更新日；关键数没变就不刷新、不留日志。月末
 * 门店/现金一旦记下就定格，不随眼下数字漂移；重算读不到的数
 * 不冲掉已记下的数（不把有数刷成暂无）。界面文案只写游戏世界
 * 里的事（营收、花销、门店、现金、外卖），不写实现说法。
 * 加载位置建议：store.js 之后即可（其余全守卫）；想读月账就放在
 * hq.js 之后，想读企业档案月度留存就放在 history/history.js 之后。
 */

var MR_REPORT_CAP = 24;
var MR_COST_DEFS = [
  { key: 'food', label: '食材', field: 'foodC' },
  { key: 'labor', label: '人工', field: 'laborC' },
  { key: 'rent', label: '租金', field: 'rentC' },
  { key: 'util', label: '水电燃气', field: 'utilC' },
  { key: 'other', label: '其他运营', field: 'otherC' },
  { key: 'tax', label: '税费', field: 'taxC' }
];

function _mrState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _mrNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _mrDay() {
  var st = _mrState();
  if (st && st.time && _mrNum(st.time.day) != null) return Math.round(st.time.day);
  try { if (typeof gDay === 'number' && gDay > 0) return Math.round(gDay); } catch (e) {}
  return 214;
}
function _mrMoney(yuan) {
  if (yuan == null || _mrNum(yuan) == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _mrEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _mrBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }

/* ---- 游戏日历：优先借 store.js 的 gameDate，缺了按锚点（第 214 天 = 2026-12-03）现算 ---- */
function _mrDateObj(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 11, 3 + (day - 214));
}
function _mrYmOfDay(day) {
  var dt = _mrDateObj(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _mrYmValid(ym) { return typeof ym === 'string' && /^\d{4}-\d{2}$/.test(ym) && +ym.slice(5) >= 1 && +ym.slice(5) <= 12; }
function _mrYmAdd(ym, n) {
  var t = (+ym.slice(0, 4)) * 12 + (+ym.slice(5) - 1) + n;
  return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0');
}
function _mrYmLabel(ym) { return _mrYmValid(ym) ? (+ym.slice(0, 4)) + '年' + (+ym.slice(5)) + '月' : '暂无'; }
function _mrYmDays(ym) { return new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate(); }
function _mrDayOfYmStart(ym) {
  return 214 + Math.round((Date.UTC(+ym.slice(0, 4), +ym.slice(5) - 1, 1) - Date.UTC(2026, 11, 3)) / 86400000);
}
function _mrDateText(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _mrDateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _mrPrevYm(day) { return _mrYmAdd(_mrYmOfDay(day == null ? _mrDay() : day), -1); }

/* ---- 状态：只读 peek 不落键，生成时才 ensure ---- */
function _mrPeek() {
  var st = _mrState();
  return (st && st.monthreport && typeof st.monthreport === 'object' && !Array.isArray(st.monthreport)) ? st.monthreport : null;
}
function _mrReports() {
  var m = _mrPeek();
  return (m && Array.isArray(m.reports)) ? m.reports.filter(function (r) { return r && typeof r === 'object' && _mrYmValid(r.ym); }) : [];
}
function _mrEnsure() {
  var st = _mrState();
  if (!st) return null;
  if (!st.monthreport || typeof st.monthreport !== 'object' || Array.isArray(st.monthreport)) {
    st.monthreport = { reports: [], lastDay: _mrDay(), seq: 0, log: [] };
  }
  var m = st.monthreport;
  if (!Array.isArray(m.reports)) m.reports = [];
  /* v3.21 B 组：坏条目（空的/月份认不出/同月重复）在动手前先
   * 清掉，与读档自愈同口径——否则生成时排序读坏条目的月份
   * 直接抛错，日推进跟着崩。 */
  var _mrSeen = {};
  m.reports = m.reports.filter(function (r) {
    if (!r || typeof r !== 'object' || !_mrYmValid(r.ym) || _mrSeen[r.ym]) return false;
    _mrSeen[r.ym] = true;
    return true;
  }).slice(0, MR_REPORT_CAP);
  if (_mrNum(m.lastDay) == null) m.lastDay = _mrDay();
  if (_mrNum(m.seq) == null) m.seq = 0;
  if (!Array.isArray(m.log)) m.log = [];
  return m;
}

/* ================= 读账：某月营收 / 成本大项 / 利润 ================= */
/* byAcct 科目净额：{inC,outC} 对象或有符号数，统一读成净额（分，入正出负）。 */
function _mrAcctNet(v) {
  try { if (typeof finAcctNet === 'function') return finAcctNet(v); } catch (e) {}
  if (typeof v === 'number' && isFinite(v)) return v;
  if (v && typeof v === 'object') return (v.inC || 0) - (v.outC || 0);
  return 0;
}
function _mrJournalDaily() {
  var st = _mrState();
  return (st && st.money && st.money.journalDaily && typeof st.money.journalDaily === 'object' && !Array.isArray(st.money.journalDaily))
    ? st.money.journalDaily : null;
}
/* 某月每日总账汇总：天数、各科目净额（分）、当月现金净进出（分）。 */
function _mrJournalMonth(ym) {
  var jd = _mrJournalDaily();
  if (!jd) return null;
  var days = 0, byAcct = {}, netC = 0;
  Object.keys(jd).forEach(function (dk) {
    var d = +dk;
    if (!isFinite(d) || _mrYmOfDay(d) !== ym) return;
    var rec = jd[dk];
    if (!rec || typeof rec !== 'object') return;
    days++;
    netC += (_mrNum(rec.inC) || 0) - (_mrNum(rec.outC) || 0);
    var ba = (rec.byAcct && typeof rec.byAcct === 'object') ? rec.byAcct : {};
    Object.keys(ba).forEach(function (a) { byAcct[a] = (byAcct[a] || 0) + _mrAcctNet(ba[a]); });
  });
  return days ? { days: days, byAcct: byAcct, netC: netC } : null;
}
function _mrCashHistory() {
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
      return SIM.cashHistory.filter(function (h) { return h && typeof h.day === 'number'; });
    }
  } catch (e) {}
  return [];
}
/* 某月账目（只读）：月账 → 每日总账 → 每日营业留存，都读不到全记 null。
 * 返回 { ym, revYuan, profitYuan, costs:[{key,label,amountYuan}], costTotalYuan,
 *        days, dlvRevYuan, note }；成本读不到的科目不列，绝不估算。 */
function _mrMonthFinance(ym) {
  var out = { ym: ym, revYuan: null, profitYuan: null, costs: [], costTotalYuan: null,
    days: null, dlvRevYuan: null, note: '这个月的账目没有留全，读不到的都标了暂无。' };
  /* 外卖进账单独从总账里读（有才有，点评拿它当依据，没依据不提外卖） */
  var jm = _mrJournalMonth(ym);
  if (jm && jm.byAcct.rev_dlv != null && jm.byAcct.rev_dlv > 0) out.dlvRevYuan = Math.round(jm.byAcct.rev_dlv / 100);
  try {
    if (typeof finLedgerMonths === 'function') {
      var rows = finLedgerMonths(+ym.slice(0, 4), ym) || [];
      var row = null;
      rows.forEach(function (r) { if (r && r.ym === ym) row = r; });
      if (row && _mrNum(row.revC) != null && _mrNum(row.netC) != null && (row.days || 0) > 0) {
        out.revYuan = Math.round(row.revC / 100);
        out.profitYuan = Math.round(row.netC / 100);
        out.days = row.days;
        var allCosts = true, totalC = 0;
        MR_COST_DEFS.forEach(function (def) {
          if (_mrNum(row[def.field]) == null) { allCosts = false; return; }
          totalC += row[def.field];
          out.costs.push({ key: def.key, label: def.label, amountYuan: Math.round(row[def.field] / 100) });
        });
        out.costTotalYuan = allCosts ? Math.round(totalC / 100) : null;
        out.note = row.source === 'journal'
          ? '按这个月留存的 ' + row.days + ' 天总账汇总。'
          : (out.costs.length ? '按这个月留下的月账汇总。'
            : '按留存的 ' + row.days + ' 天每日营业汇总，成本大项没有留全。');
        if (row.days < _mrYmDays(ym)) out.note += '账只留了 ' + row.days + ' 天，还没留满整月。';
        return out;
      }
    }
  } catch (e) {}
  if (jm) {
    var ba = jm.byAcct;
    var revC = Math.max(0, ba.rev_store || 0) + Math.max(0, ba.rev_dlv || 0);
    var costCByKey = {
      food: Math.abs(ba.food || 0), labor: Math.abs(ba.labor || 0), rent: Math.abs(ba.rent || 0),
      util: Math.abs(ba.util || 0), other: Math.abs(ba.misc || 0) + Math.abs(ba.interest || 0) + Math.abs(ba.refund || 0),
      tax: Math.abs(ba.tax || 0)
    };
    var totalC2 = 0;
    MR_COST_DEFS.forEach(function (def) {
      totalC2 += costCByKey[def.key];
      out.costs.push({ key: def.key, label: def.label, amountYuan: Math.round(costCByKey[def.key] / 100) });
    });
    out.revYuan = Math.round(revC / 100);
    out.costTotalYuan = Math.round(totalC2 / 100);
    out.profitYuan = Math.round((revC - totalC2) / 100);
    out.days = jm.days;
    out.note = '按这个月留存的 ' + jm.days + ' 天总账汇总。' +
      (jm.days < _mrYmDays(ym) ? '账只留了 ' + jm.days + ' 天，还没留满整月。' : '');
    return out;
  }
  var hs = _mrCashHistory().filter(function (h) { return _mrYmOfDay(h.day) === ym; });
  if (hs.length) {
    var rev = 0, profit = 0;
    hs.forEach(function (h) { rev += _mrNum(h.rev) || 0; profit += _mrNum(h.profit) || 0; });
    out.revYuan = Math.round(rev);
    out.profitYuan = Math.round(profit);
    out.days = hs.length;
    out.note = '按留存的 ' + hs.length + ' 天每日营业汇总，成本大项没有留全。';
    return out;
  }
  return out;
}
/* 对照月的营收 / 利润：先现读账，读不到再看那月留档的报告。 */
function _mrBaseFinance(ym) {
  var fin = _mrMonthFinance(ym);
  if (fin.revYuan != null || fin.profitYuan != null) return fin;
  var archived = null;
  _mrReports().forEach(function (r) { if (r.ym === ym) archived = r; });
  if (archived) {
    return { ym: ym, revYuan: _mrNum(archived.revYuan), profitYuan: _mrNum(archived.profitYuan),
      costs: Array.isArray(archived.costs) ? archived.costs : [], dlvRevYuan: _mrNum(archived.dlvRevYuan) };
  }
  return fin;
}
/* 涨跌百分比：基数缺失或为零标暂无（null），不除零；利润为负时按绝对值算。 */
function _mrPct(cur, base) {
  if (_mrNum(cur) == null || _mrNum(base) == null || base === 0) return null;
  return Math.round((cur - base) / Math.abs(base) * 1000) / 10;
}
function _mrPctText(pct) {
  if (pct == null) return '暂无';
  return (pct > 0 ? '+' : '') + pct.toFixed(1) + '%';
}
function _mrCompare(cur, baseYm) {
  var base = _mrBaseFinance(baseYm);
  return {
    ym: baseYm,
    revPct: _mrPct(cur.revYuan, base.revYuan),
    profitPct: _mrPct(cur.profitYuan, base.profitYuan),
    revDeltaYuan: (cur.revYuan != null && base.revYuan != null) ? cur.revYuan - base.revYuan : null,
    profitDeltaYuan: (cur.profitYuan != null && base.profitYuan != null) ? cur.profitYuan - base.profitYuan : null,
    baseRevYuan: base.revYuan, baseProfitYuan: base.profitYuan
  };
}

/* ================= 门店数 / 现金：月末数与变化 ================= */
function _mrHistoryMonthly() {
  var st = _mrState();
  var l = (st && st.history && Array.isArray(st.history.monthly)) ? st.history.monthly : [];
  return l.filter(function (s) { return s && typeof s.day === 'number'; })
    .sort(function (a, b) { return a.day - b.day; });
}
function _mrStoreTotalNow() {
  var st = _mrState();
  var n = (st && st.stores) ? _mrNum(st.stores.total) : null;
  if (n != null) return n;
  var l = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : [];
  return l.length ? l.length : null;
}
function _mrCashNow() { var st = _mrState(); return (st && st.money) ? _mrNum(st.money.cash) : null; }
/* 某月月末门店 / 现金与比上月末的变化；对照读不到变化标暂无。
 * todayDay 用来判断「上月刚过完」——这时眼下的门店数与现金就是月末的样子。 */
function _mrStoresCash(ym, todayDay) {
  var snaps = _mrHistoryMonthly();
  var inMonth = snaps.filter(function (s) { return _mrYmOfDay(s.day) === ym; });
  var before = snaps.filter(function (s) { return _mrYmOfDay(s.day) < ym; });
  var snapEnd = inMonth.length ? inMonth[inMonth.length - 1] : null;
  var snapBefore = before.length ? before[before.length - 1] : null;
  var justEnded = (ym === _mrPrevYm(todayDay));
  var storesEnd = snapEnd && _mrNum(snapEnd.stores) != null ? snapEnd.stores
    : (justEnded ? _mrStoreTotalNow() : null);
  var cashEnd = snapEnd && _mrNum(snapEnd.cashYuan) != null ? Math.round(snapEnd.cashYuan) : null;
  if (cashEnd == null) {
    var hsIn = _mrCashHistory().filter(function (h) { return _mrYmOfDay(h.day) === ym && _mrNum(h.cash) != null; })
      .sort(function (a, b) { return a.day - b.day; });
    if (hsIn.length) cashEnd = Math.round(hsIn[hsIn.length - 1].cash);
    else if (justEnded) cashEnd = _mrCashNow() != null ? Math.round(_mrCashNow()) : null;
  }
  /* 对照：上月留档报告的月末数优先，其次企业档案月度留存 */
  var prevArchived = null;
  _mrReports().forEach(function (r) { if (r.ym === _mrYmAdd(ym, -1)) prevArchived = r; });
  var storesBefore = prevArchived && _mrNum(prevArchived.storesEnd) != null ? prevArchived.storesEnd
    : (snapBefore && _mrNum(snapBefore.stores) != null ? snapBefore.stores : null);
  var cashBefore = prevArchived && _mrNum(prevArchived.cashEndYuan) != null ? prevArchived.cashEndYuan
    : (snapBefore && _mrNum(snapBefore.cashYuan) != null ? Math.round(snapBefore.cashYuan) : null);
  var storesDelta = (storesEnd != null && storesBefore != null) ? storesEnd - storesBefore : null;
  var cashDelta = (cashEnd != null && cashBefore != null) ? cashEnd - cashBefore : null;
  if (cashDelta == null) {
    var jm = _mrJournalMonth(ym);
    if (jm) cashDelta = Math.round(jm.netC / 100);
  }
  if (cashDelta == null && cashEnd != null) {
    var hsBefore = _mrCashHistory().filter(function (h) { return _mrYmOfDay(h.day) < ym && _mrNum(h.cash) != null; })
      .sort(function (a, b) { return a.day - b.day; });
    if (hsBefore.length) cashDelta = cashEnd - Math.round(hsBefore[hsBefore.length - 1].cash);
  }
  return { storesEnd: storesEnd, storesDelta: storesDelta, cashEndYuan: cashEnd, cashDeltaYuan: cashDelta };
}

/* ================= 预算执行红绿灯（只读已下达的预算） ================= */
function _mrBudgetMonth(ym) {
  var st = _mrState();
  var fb = null;
  try { fb = (st && st.valuation && typeof st.valuation === 'object') ? st.valuation.finBudget : null; } catch (e) {}
  if (!fb || typeof fb !== 'object' || !fb.budget || typeof fb.budget !== 'object' ||
      !Array.isArray(fb.budget.months) || !fb.budget.months.length) return { hasBudget: false, month: null };
  var month = null;
  fb.budget.months.forEach(function (m) { if (m && m.ym === ym) month = m; });
  return { hasBudget: true, month: month };
}
function _mrLight(ratePct) {
  if (ratePct == null) return { light: 'none', lightLabel: '暂无' };
  if (ratePct <= 90) return { light: 'green', lightLabel: '绿灯 · 花得稳' };
  if (ratePct <= 100) return { light: 'yellow', lightLabel: '黄灯 · 接近定下的数' };
  return { light: 'red', lightLabel: '红灯 · 超过定下的数' };
}
/* 各成本科目花了定下数目的几成：绿 ≤90%、黄 90–100%、红 >100%。
 * 没下达预算整卡如实说还没定预算，并给下去哪儿下达的说法。 */
function monthreportBudget(ym, fin) {
  ym = _mrYmValid(ym) ? ym : _mrPrevYm();
  fin = fin || _mrMonthFinance(ym);
  var found = _mrBudgetMonth(ym);
  if (!found.hasBudget) {
    return { ym: ym, hasBudget: false, rows: [],
      note: '还没定预算，这个月花得稳不稳没个对照。到财务管理中心「三级财务核算」下面的「预算与资金池」选一档下达，往后每月就能对着看。' };
  }
  if (!found.month) {
    return { ym: ym, hasBudget: true, rows: [],
      note: _mrYmLabel(ym) + '不在已下达的预算里，这个月没法对着预算看。' };
  }
  var actualByKey = {};
  (fin.costs || []).forEach(function (c) { actualByKey[c.key] = c.amountYuan; });
  var rows = MR_COST_DEFS.map(function (def) {
    var budgetC = _mrNum(found.month[def.field]);
    var budgetYuan = budgetC != null ? Math.round(budgetC / 100) : null;
    var actualYuan = _mrNum(actualByKey[def.key]);
    var ratePct = (budgetYuan != null && budgetYuan > 0 && actualYuan != null)
      ? Math.round(actualYuan / budgetYuan * 1000) / 10 : null;
    var light = _mrLight(ratePct);
    return { key: def.key, label: def.label, budgetYuan: budgetYuan, actualYuan: actualYuan,
      ratePct: ratePct, light: light.light, lightLabel: light.lightLabel };
  });
  var anyActual = rows.some(function (r) { return r.ratePct != null; });
  return { ym: ym, hasBudget: true, rows: rows,
    note: anyActual ? '对着这个月定下的预算看，花过头的科目亮红灯。'
      : '预算定下了，可这个月的实际花销还没留全，亮不了灯。' };
}

/* ================= 报告点评（有数据依据才下话） ================= */
function _mrComment(fin, mom, storesDelta) {
  if (fin.revYuan == null) return '这个月的账还没留全，先把账记齐，下个月再细看。';
  var parts = [];
  var dlvShare = (fin.dlvRevYuan != null && fin.revYuan > 0)
    ? Math.round(fin.dlvRevYuan / fin.revYuan * 100) : null;
  if (dlvShare != null && dlvShare >= 35 && (mom.revPct == null || mom.revPct > 0)) {
    parts.push('这个月外卖帮了大忙，外卖进账占了营收约 ' + dlvShare + '%。');
  }
  if (mom.revPct != null && mom.revPct >= 10 && mom.profitPct != null && mom.profitPct > 0) {
    parts.push('这个月生意明显热闹起来，营收和利润都往上走。');
  } else if (mom.revPct != null && mom.revPct > 0 && mom.profitDeltaYuan != null && mom.profitDeltaYuan < 0) {
    parts.push('这个月客人是多了，可钱没多留下来，得看看哪笔花销涨得快。');
  } else if (mom.revPct != null && mom.revPct <= -10) {
    parts.push('这个月明显冷清了些，营收比上个月少了 ' + Math.abs(mom.revPct).toFixed(1) + '%，得想想怎么把客人请回来。');
  } else if (mom.revPct != null) {
    parts.push('这个月生意大体平稳，营收比上个月' +
      (mom.revPct > 0 ? '多 ' + mom.revPct.toFixed(1) + '%' : (mom.revPct < 0 ? '少 ' + Math.abs(mom.revPct).toFixed(1) + '%' : '一样多')) + '。');
  }
  /* 涨得最明显的一笔花销：占营收的份量比上月涨了 3 个百分点以上才提 */
  if (parts.length < 2 && fin.revYuan > 0 && fin.costs.length) {
    var prev = _mrBaseFinance(_mrYmAdd(fin.ym, -1));
    if (prev.revYuan > 0 && prev.costs && prev.costs.length) {
      var prevByKey = {};
      prev.costs.forEach(function (c) { prevByKey[c.key] = c.amountYuan; });
      var worst = null;
      fin.costs.forEach(function (c) {
        if (_mrNum(prevByKey[c.key]) == null) return;
        var shareNow = c.amountYuan / fin.revYuan * 100;
        var sharePrev = prevByKey[c.key] / prev.revYuan * 100;
        if (c.amountYuan > prevByKey[c.key] && shareNow - sharePrev >= 3 &&
            (!worst || shareNow - sharePrev > worst.rise)) {
          worst = { label: c.label, rise: shareNow - sharePrev };
        }
      });
      if (worst) parts.push(worst.label + '这笔花销涨得最明显，占营收的份量比上个月高了 ' + worst.rise.toFixed(1) + ' 个百分点。');
    }
  }
  if (parts.length < 2 && storesDelta != null && storesDelta > 0) {
    parts.push('新店也开起来了，盘子比上个月大了 ' + storesDelta + ' 家。');
  }
  if (!parts.length) parts.push('这个月的账摆在这儿了，挣多少、花在哪儿，一眼能看清。');
  return parts.slice(0, 2).join('');
}

/* ================= 生成报告（只读现算 + 留档，不动现金） ================= */
/* 现算一份报告（不落键）：ym 缺省为上月。 */
function monthreportBuild(ym, todayDay) {
  todayDay = _mrNum(todayDay) != null ? Math.round(todayDay) : _mrDay();
  ym = _mrYmValid(ym) ? ym : _mrPrevYm(todayDay);
  var fin = _mrMonthFinance(ym);
  var mom = _mrCompare(fin, _mrYmAdd(ym, -1));
  var yoy = _mrCompare(fin, _mrYmAdd(ym, -12));
  var sc = _mrStoresCash(ym, todayDay);
  return {
    ym: ym, label: _mrYmLabel(ym), days: fin.days,
    revYuan: fin.revYuan, profitYuan: fin.profitYuan,
    costs: fin.costs, costTotalYuan: fin.costTotalYuan, dlvRevYuan: fin.dlvRevYuan,
    storesEnd: sc.storesEnd, storesDelta: sc.storesDelta,
    cashEndYuan: sc.cashEndYuan, cashDeltaYuan: sc.cashDeltaYuan,
    mom: mom, yoy: yoy,
    budget: monthreportBudget(ym, fin),
    comment: _mrComment(fin, mom, sc.storesDelta),
    note: fin.note
  };
}
/* ---- 自动刷新：比对关键数，没变不刷；月末数定格、读不到不冲掉有数 ---- */
function _mrFingerprint(r) {
  var costs = (Array.isArray(r.costs) ? r.costs : []).map(function (c) {
    return [c.key || c.label, c.amountYuan];
  });
  var budgetRows = (r.budget && Array.isArray(r.budget.rows) ? r.budget.rows : []).map(function (x) {
    return [x.key, x.budgetYuan, x.actualYuan, x.ratePct, x.light];
  });
  return JSON.stringify([
    r.revYuan, r.profitYuan, r.costTotalYuan, r.dlvRevYuan, r.days, costs,
    r.storesEnd, r.storesDelta, r.cashEndYuan, r.cashDeltaYuan,
    r.mom && [r.mom.revPct, r.mom.profitPct, r.mom.revDeltaYuan, r.mom.profitDeltaYuan],
    r.yoy && [r.yoy.revPct, r.yoy.profitPct, r.yoy.revDeltaYuan, r.yoy.profitDeltaYuan],
    r.budget && r.budget.hasBudget, budgetRows, r.comment, r.note
  ]);
}
/* 把现算结果并进已留档那份：身份字段（id/source/生成日）保留；
 * 月末门店/现金已记下的定格不漂移，没记下的这次补上；营收等
 * 重算读不到（null/空）时保留已记下的，不把有数刷成暂无。 */
function _mrMergeRefresh(existing, built) {
  var merged = {};
  Object.keys(built).forEach(function (k) { merged[k] = built[k]; });
  merged.id = existing.id || ('mr-' + existing.ym);
  merged.source = existing.source === 'auto' ? 'auto' : 'manual';
  merged.generatedDay = _mrNum(existing.generatedDay);
  merged.generatedDate = existing.generatedDate || '';
  merged.refreshedDay = _mrNum(existing.refreshedDay);
  merged.refreshedDate = existing.refreshedDate || '';
  merged.dataThroughDay = _mrNum(existing.dataThroughDay);
  merged.dataThroughDate = existing.dataThroughDate || '';
  merged.refreshCount = _mrNum(existing.refreshCount) || 0;
  ['revYuan', 'profitYuan', 'costTotalYuan', 'dlvRevYuan'].forEach(function (k) {
    if (_mrNum(merged[k]) == null && _mrNum(existing[k]) != null) merged[k] = existing[k];
  });
  if ((!merged.costs || !merged.costs.length) && Array.isArray(existing.costs) && existing.costs.length) {
    merged.costs = existing.costs;
    if (_mrNum(merged.costTotalYuan) == null) merged.costTotalYuan = _mrNum(existing.costTotalYuan);
  }
  if (_mrNum(merged.days) == null || (_mrNum(existing.days) != null && existing.days > merged.days)) {
    merged.days = _mrNum(existing.days);
  }
  if (merged.revYuan != null && _mrNum(built.revYuan) == null) {
    merged.comment = existing.comment || merged.comment;
    merged.note = existing.note || merged.note;
    /* 账读不到时对照也读不到，不把已算出的涨跌刷成暂无 */
    if (existing.mom) merged.mom = existing.mom;
    if (existing.yoy) merged.yoy = existing.yoy;
  }
  /* 本月账与对照都没变时点评/说明沿用已留档的：月末数定格后
   * 现算点评可能少了门店变化那句，不该因此无谓刷新。 */
  var financeSame = merged.revYuan === _mrNum(existing.revYuan) &&
    merged.profitYuan === _mrNum(existing.profitYuan) &&
    merged.costTotalYuan === _mrNum(existing.costTotalYuan) &&
    merged.dlvRevYuan === _mrNum(existing.dlvRevYuan) &&
    JSON.stringify(merged.costs || []) === JSON.stringify(existing.costs || []) &&
    JSON.stringify(merged.mom || null) === JSON.stringify(existing.mom || null) &&
    JSON.stringify(merged.yoy || null) === JSON.stringify(existing.yoy || null);
  if (financeSame && existing.comment) {
    merged.comment = existing.comment;
    merged.note = existing.note || merged.note;
  }
  if ((!merged.budget || !merged.budget.hasBudget) && existing.budget && existing.budget.hasBudget) {
    merged.budget = existing.budget;
  }
  /* 月末定格：已记下的门店/现金不随眼下数字漂移；变化数按定格的
   * 月末数与现算对照倒推，保持与月末数对得上。 */
  [['storesEnd', 'storesDelta'], ['cashEndYuan', 'cashDeltaYuan']].forEach(function (pair) {
    var endKey = pair[0], deltaKey = pair[1];
    if (_mrNum(existing[endKey]) != null) {
      if (_mrNum(built[endKey]) != null && _mrNum(built[deltaKey]) != null) {
        merged[deltaKey] = existing[endKey] - (built[endKey] - built[deltaKey]);
      } else if (_mrNum(merged[deltaKey]) == null && _mrNum(existing[deltaKey]) != null) {
        merged[deltaKey] = existing[deltaKey];
      }
      merged[endKey] = existing[endKey];
    }
  });
  return merged;
}
/* 刷新已留档的某月报告：账目补齐/变化才重算替换同一份并标记，
 * 关键数没变原样返回（refreshed=false）。不动现金、不新增份数。 */
function monthreportRefresh(ym, todayDay) {
  todayDay = _mrNum(todayDay) != null ? Math.round(todayDay) : _mrDay();
  ym = _mrYmValid(ym) ? ym : _mrPrevYm(todayDay);
  var m = _mrPeek();
  if (!m || !Array.isArray(m.reports)) return { ok: false, refreshed: false, reason: '还没有留过这份报告。' };
  var idx = -1;
  m.reports.forEach(function (r, i) { if (r && r.ym === ym) idx = i; });
  if (idx < 0) return { ok: false, refreshed: false, reason: '还没有留过这份报告。' };
  var existing = m.reports[idx];
  var merged = _mrMergeRefresh(existing, monthreportBuild(ym, todayDay));
  if (_mrFingerprint(merged) === _mrFingerprint(existing)) {
    return { ok: true, refreshed: false, report: existing };
  }
  var monthEndDay = _mrDayOfYmStart(ym) + _mrYmDays(ym) - 1;
  merged.refreshedDay = todayDay;
  merged.refreshedDate = _mrDateText(todayDay);
  merged.dataThroughDay = Math.min(todayDay, monthEndDay);
  merged.dataThroughDate = _mrDateText(merged.dataThroughDay);
  merged.refreshCount = (_mrNum(existing.refreshCount) || 0) + 1;
  m.reports[idx] = merged;
  m.seq = (_mrNum(m.seq) || 0) + 1;
  m.lastDay = Math.max(_mrNum(m.lastDay) || 0, todayDay);
  var text = merged.label + '的经营报告按后来补齐的账目更新了：营收 ' +
    _mrMoney(merged.revYuan) + '，利润 ' + _mrMoney(merged.profitYuan) + '。';
  if (!Array.isArray(m.log)) m.log = [];
  m.log.push({ day: todayDay, text: text });
  if (m.log.length > 60) m.log.splice(0, m.log.length - 60);
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') SIM.say('财务管理中心', '月度经营报告', text, '经营'); } catch (e) {}
  _mrBump();
  return { ok: true, refreshed: true, report: merged, events: [text] };
}
/* 生成并留档：同月已有报告就不重复生成（幂等），返回那一份；
 * 账目后来补齐的，顺手把那一份刷新。source 'auto' 为日界自动、
 * 'manual' 为玩家亲手补。绝不动现金。 */
function monthreportGenerate(ym, source, todayDay) {
  todayDay = _mrNum(todayDay) != null ? Math.round(todayDay) : _mrDay();
  ym = _mrYmValid(ym) ? ym : _mrPrevYm(todayDay);
  if (ym > _mrYmOfDay(todayDay)) return { ok: false, reason: _mrYmLabel(ym) + '还没到，报告出不了。' };
  var m = _mrEnsure();
  if (!m) return { ok: false, reason: '眼下还出不了报告。' };
  var existing = null;
  m.reports.forEach(function (r) { if (r && r.ym === ym) existing = r; });
  if (existing) {
    var rf = monthreportRefresh(ym, todayDay);
    return { ok: true, already: true, refreshed: !!rf.refreshed, report: rf.report || existing };
  }
  var report = monthreportBuild(ym, todayDay);
  report.id = 'mr-' + ym;
  report.source = source === 'auto' ? 'auto' : 'manual';
  report.generatedDay = todayDay;
  report.generatedDate = _mrDateText(todayDay);
  report.refreshedDay = null;
  report.refreshedDate = '';
  report.dataThroughDay = Math.min(todayDay, _mrDayOfYmStart(ym) + _mrYmDays(ym) - 1);
  report.dataThroughDate = _mrDateText(report.dataThroughDay);
  report.refreshCount = 0;
  m.reports.unshift(report);
  m.reports.sort(function (a, b) { return a.ym < b.ym ? 1 : (a.ym > b.ym ? -1 : 0); });
  if (m.reports.length > MR_REPORT_CAP) m.reports.length = MR_REPORT_CAP;
  m.seq = (_mrNum(m.seq) || 0) + 1;
  m.lastDay = Math.max(_mrNum(m.lastDay) || 0, todayDay);
  var text = report.label + '的经营报告出来了：营收 ' + _mrMoney(report.revYuan) +
    '，利润 ' + _mrMoney(report.profitYuan) + '。' + report.comment;
  m.log.push({ day: todayDay, text: text });
  if (m.log.length > 60) m.log.splice(0, m.log.length - 60);
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') SIM.say('财务管理中心', '月度经营报告', text, '经营'); } catch (e) {}
  _mrBump();
  return { ok: true, already: false, report: report };
}
/* 玩家亲手补一份上月报告（界面按钮 onclick 调这个）。 */
function monthreportGeneratePrev() { return monthreportGenerate(_mrPrevYm(), 'manual', _mrDay()); }

/* ================= 日界推进 / 读档自愈 ================= */
/* 日界推进（集成组在日界挂载 monthreportV253Tick）：跨进新月就把
 * 上月报告生成留档，只生成上月那一份；已留档的每一份都对一遍
 * 账，账目后来补齐/变化的自动刷新同一份，关键数没变不刷。日子
 * 倒退不生成也不刷新。没落键时若上月报告还没出，第一次 tick 就
 * 补上（只补上月，不追更早）。 */
function monthreportV253Tick(day) {
  day = _mrNum(day) != null ? Math.round(day) : _mrDay();
  var m = _mrPeek();
  if (m && _mrNum(m.lastDay) != null && day < m.lastDay) return { changed: false, reason: 'already' };
  var prevYm = _mrPrevYm(day);
  var events = [];
  var generated = null;
  var exists = _mrReports().some(function (r) { return r.ym === prevYm; });
  if (!exists) {
    var r = monthreportGenerate(prevYm, 'auto', day);
    if (!r.ok) return { changed: false, reason: r.reason };
    if (!r.already) {
      generated = r.report;
      events.push(r.report.label + '的经营报告出来了。');
    }
  }
  /* 从旧到新逐份对账刷新：上月先刷好，下月的对照才跟得上 */
  var refreshed = [];
  _mrReports().slice().sort(function (a, b) { return a.ym < b.ym ? -1 : 1; })
    .forEach(function (rep) {
      if (generated && rep.ym === generated.ym) return; /* 刚生成的就是最新账 */
      var rf = monthreportRefresh(rep.ym, day);
      if (rf.ok && rf.refreshed) {
        refreshed.push(rep.ym);
        (rf.events || []).forEach(function (t) { events.push(t); });
      }
    });
  m = _mrPeek();
  if (m && (_mrNum(m.lastDay) == null || day > m.lastDay)) m.lastDay = day;
  var latest = null;
  _mrReports().forEach(function (rep) { if (rep.ym === prevYm) latest = rep; });
  return { changed: !!generated || refreshed.length > 0, ym: prevYm,
    report: latest, refreshed: refreshed, events: events,
    reason: (!generated && !refreshed.length) ? 'already' : undefined };
}
/* 旧名兼容：与新 tick 同实现，集成组改挂新名即可，不要两个一起调。 */
function monthreportV252Tick(day) { return monthreportV253Tick(day); }
/* 读档后自愈：残缺字段清掉/补齐，合法报告原样保留；没这个键什么都不做。 */
function monthreportRestore() {
  var st = _mrState();
  if (!st || !st.monthreport) return false;
  if (typeof st.monthreport !== 'object' || Array.isArray(st.monthreport)) { delete st.monthreport; return true; }
  var m = st.monthreport;
  if (!Array.isArray(m.reports)) m.reports = [];
  var seen = {};
  m.reports = m.reports.filter(function (r) {
    if (!r || typeof r !== 'object' || !_mrYmValid(r.ym) || seen[r.ym]) return false;
    seen[r.ym] = true;
    return true;
  }).sort(function (a, b) { return a.ym < b.ym ? 1 : (a.ym > b.ym ? -1 : 0); }).slice(0, MR_REPORT_CAP);
  m.reports.forEach(function (r) {
    r.label = _mrYmLabel(r.ym);
    ['revYuan', 'profitYuan', 'costTotalYuan', 'dlvRevYuan', 'storesEnd', 'storesDelta',
     'cashEndYuan', 'cashDeltaYuan', 'days', 'generatedDay',
     'refreshedDay', 'dataThroughDay'].forEach(function (k) {
      r[k] = _mrNum(r[k]);
    });
    /* 刷新标记懒补齐：旧报告没刷过就是 0 次，不追溯编造更新记录 */
    r.refreshCount = (_mrNum(r.refreshCount) != null && r.refreshCount > 0)
      ? Math.round(r.refreshCount) : 0;
    if (typeof r.generatedDate !== 'string') r.generatedDate = '';
    if (typeof r.refreshedDate !== 'string') r.refreshedDate = '';
    if (typeof r.dataThroughDate !== 'string') r.dataThroughDate = '';
    if (!Array.isArray(r.costs)) r.costs = [];
    r.costs = r.costs.filter(function (c) { return c && typeof c === 'object' && c.label && _mrNum(c.amountYuan) != null; });
    ['mom', 'yoy'].forEach(function (k) {
      if (!r[k] || typeof r[k] !== 'object') r[k] = { revPct: null, profitPct: null };
      r[k].revPct = _mrNum(r[k].revPct);
      r[k].profitPct = _mrNum(r[k].profitPct);
    });
    if (!r.budget || typeof r.budget !== 'object') r.budget = { hasBudget: false, rows: [], note: '' };
    if (!Array.isArray(r.budget.rows)) r.budget.rows = [];
    if (typeof r.comment !== 'string') r.comment = '';
    if (typeof r.note !== 'string') r.note = '';
    if (r.source !== 'auto' && r.source !== 'manual') r.source = 'manual';
  });
  if (_mrNum(m.lastDay) == null) m.lastDay = _mrDay();
  if (_mrNum(m.seq) == null) m.seq = m.reports.length;
  if (!Array.isArray(m.log)) m.log = [];
  return true;
}

/* ================= 界面 ================= */
/* v3.21 B 组：补报告按钮直调全局绕过了卡片失败提示包装，
 * 出不了报告时像没点中。按钮走这里，原因当场说清。 */
function monthreportBtnClick() {
  var r = monthreportGeneratePrev();
  if (r && r.ok === false && r.reason && typeof toastMsg === 'function') {
    try { toastMsg('⚠ ' + r.reason); } catch (e) {}
  }
  return r;
}
function monthreportOverview() {
  var reports = _mrReports().slice().sort(function (a, b) { return a.ym < b.ym ? 1 : -1; });
  var prevYm = _mrPrevYm();
  return {
    started: !!_mrPeek(), prevYm: prevYm, prevLabel: _mrYmLabel(prevYm),
    hasPrevReport: reports.some(function (r) { return r.ym === prevYm; }),
    reports: reports, latest: reports.length ? reports[0] : null, count: reports.length
  };
}
function _mrDeltaText(delta, unit) {
  if (delta == null) return '比上个月多了还是少了，暂无对照';
  if (delta === 0) return '和上个月一样多';
  return '比上个月' + (delta > 0 ? '多 ' : '少 ') + Math.abs(delta).toLocaleString('en-US') + unit;
}
function _mrReportRows(r) {
  var h = '';
  h += '<div class="kvR"><span>营收</span><b>' + _mrMoney(r.revYuan) + '</b></div>';
  if (r.costs && r.costs.length) {
    r.costs.forEach(function (c) {
      h += '<div class="kvR"><span>' + _mrEsc(c.label) + '</span><b>' + _mrMoney(c.amountYuan) + '</b></div>';
    });
    if (r.costTotalYuan != null) {
      h += '<div class="kvR"><span>花销合计</span><b>' + _mrMoney(r.costTotalYuan) + '</b></div>';
    }
  } else {
    h += '<div class="kvR"><span>成本大项</span><b>暂无</b></div>';
  }
  h += '<div class="kvR"><span>利润</span><b>' + _mrMoney(r.profitYuan) + '</b></div>';
  h += '<div class="kvR"><span>门店</span><b>' +
    (r.storesEnd == null ? '暂无' : r.storesEnd + ' 家') + '</b></div>';
  h += '<div class="kvR"><span>门店变化</span><b>' + _mrEsc(_mrDeltaText(r.storesDelta, ' 家')) + '</b></div>';
  h += '<div class="kvR"><span>月末现金</span><b>' + _mrMoney(r.cashEndYuan) + '</b></div>';
  h += '<div class="kvR"><span>现金变化</span><b>' +
    (r.cashDeltaYuan == null ? '暂无对照' : _mrEsc(_mrDeltaText(r.cashDeltaYuan, ' 元'))) + '</b></div>';
  var mom = r.mom || {}, yoy = r.yoy || {};
  h += '<div class="kvR"><span>比上个月</span><b>营收 ' + _mrPctText(_mrNum(mom.revPct)) +
    ' · 利润 ' + _mrPctText(_mrNum(mom.profitPct)) + '</b></div>';
  h += '<div class="kvR"><span>比去年同月</span><b>营收 ' + _mrPctText(_mrNum(yoy.revPct)) +
    ' · 利润 ' + _mrPctText(_mrNum(yoy.profitPct)) + '</b></div>';
  if (r.comment) {
    h += '<div style="font-size:12.5px;font-weight:800;line-height:1.7;margin-top:6px">' + _mrEsc(r.comment) + '</div>';
  }
  if (r.note) {
    h += '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6;margin-top:4px">' + _mrEsc(r.note) + '</div>';
  }
  if (_mrNum(r.refreshCount) != null && r.refreshCount > 0) {
    h += '<div style="font-size:12px;color:#7BC98F;font-weight:800;line-height:1.6;margin-top:4px">' +
      '账目后来补齐，这份报告已经更新过' +
      (r.dataThroughDate ? '，账目截至' + _mrEsc(r.dataThroughDate) : '') +
      (r.refreshedDate ? '，最近更新于' + _mrEsc(r.refreshedDate) : '') + '。</div>';
  }
  return h;
}
function _mrBudgetHTML(budget) {
  var h = '<h4 style="margin-top:16px">这个月花得稳不稳</h4>';
  if (!budget || !budget.hasBudget || !budget.rows || !budget.rows.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      _mrEsc((budget && budget.note) || '还没定预算。') + '</div>';
    return h;
  }
  var dotColor = { green: '#7BC98F', yellow: '#F5C86B', red: '#FF9D9D', none: 'var(--mut)' };
  budget.rows.forEach(function (row) {
    h += '<div class="kvR"><span><span style="color:' + (dotColor[row.light] || dotColor.none) + '">●</span> ' +
      _mrEsc(row.label) + ' <small style="color:var(--mut)">' + _mrEsc(row.lightLabel) + '</small></span><b>' +
      (row.ratePct == null ? '暂无' : '花了定下数目的 ' + row.ratePct.toFixed(1) + '%') +
      ' <small style="color:var(--mut)">实际 ' + _mrMoney(row.actualYuan) + ' / 定下 ' + _mrMoney(row.budgetYuan) + '</small></b></div>';
  });
  if (budget.note) {
    h += '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6;margin-top:4px">' + _mrEsc(budget.note) + '</div>';
  }
  return h;
}
function monthreportHTML() {
  var ov = monthreportOverview();
  var h = '<div class="miniCard glass" style="margin-top:12px"><h4>月度经营分析</h4>';
  h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '一个月过完，把这个月的账翻出来看看：挣了多少、花在哪儿、比上个月是好是坏。' +
    '每个月过完都会留一份，攒着往回翻。</div>';
  if (!ov.latest) {
    h += '<div style="font-size:12.5px;font-weight:800;line-height:1.7;margin-top:8px">' +
      '还没有留过月度报告。' + _mrEsc(ov.prevLabel) + '的账，可以现在补一份出来看看。</div>';
  } else {
    var r = ov.latest;
    h += '<h4 style="margin-top:14px">' + _mrEsc(r.label) + '经营报告</h4>' + _mrReportRows(r);
  }
  h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">' +
    '<button class="actBtn blue" style="min-height:44px" onclick="monthreportBtnClick()">' +
    (ov.hasPrevReport ? '上月报告已经留好了' : '补一份上月报告') + '</button></div>';
  /* 红绿灯：有最新报告就看那份的，没有就现读上月的预算对照（只读不落键） */
  h += _mrBudgetHTML(ov.latest ? ov.latest.budget : monthreportBudget(ov.prevYm));
  if (ov.reports.length > 1) {
    var older = ov.reports.slice(1);
    h += '<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:800;padding:10px 0;min-height:44px">' +
      '更早的月度报告（' + older.length + ' 份，点开看，再点收起）</summary>';
    older.forEach(function (old) {
      h += '<h4 style="margin-top:14px">' + _mrEsc(old.label) + '经营报告</h4>' + _mrReportRows(old);
    });
    h += '</details>';
  }
  h += '<div id="mrMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 annual.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.monthreportOverview) {
      GAME.sel.monthreportOverview = monthreportOverview;
      GAME.sel.monthreportBuild = monthreportBuild;
      GAME.sel.monthreportBudget = monthreportBudget;
    }
    if (GAME.mut && !GAME.mut.monthreport) {
      GAME.mut.monthreport = { generate: monthreportGenerate, generatePrev: monthreportGeneratePrev,
        refresh: monthreportRefresh, tick: monthreportV253Tick };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/monthreport.js，建议放在 hq.js
 *    之后（读 finLedgerMonths 月账）、history/history.js 之后（读
 *    企业档案月度留存）；两者都 typeof 守卫，缺了改读每日总账 /
 *    每日营业留存，读不到标暂无。全局名：MR_REPORT_CAP /
 *    MR_COST_DEFS / monthreportBuild / monthreportGenerate /
 *    monthreportGeneratePrev / monthreportRefresh / monthreportBudget /
 *    monthreportOverview / monthreportV253Tick（monthreportV252Tick
 *    为旧名兼容）/ monthreportRestore / monthreportHTML。
 * 2) 日界 tick：把日界推进处的 monthreportV252Tick(day) 换成
 *    monthreportV253Tick(day)，不要两个一起调（幂等；跨月只生成
 *    上月那一份，已留档的账目补齐后自动刷新同一份，生成与刷新
 *    都只留档、不动现金）。没落键时第一次 tick 会补上月那一份，
 *    不追更早的月份。
 * 3) save.js 恢复段加一行（同 annual 手法，format 仍为 1）：
 *      if (g && g.monthreport) { try { GAME.state.monthreport = _saveClone(g.monthreport);
 *        if (typeof monthreportRestore === 'function') monthreportRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.monthreport 一个（reports /
 *    lastDay / seq / log 全在里面）。不加这一行，月度报告只在本次
 *    打开期间有效，读档回开局样子（不丢档）。
 * 4) 界面挂载：财务管理中心或总览拼 monthreportHTML()；按钮已带
 *    onclick="monthreportBtnClick()"，宿主在点击后重渲染本卡片
 *    即可，失败时把返回的 reason 写进 #mrMsg。 */
