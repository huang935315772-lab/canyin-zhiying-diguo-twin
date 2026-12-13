/* ================= 决策历史与企业历史档案 · 记录层（sandbox/history/history.js） =================
 * v2.36 长期机制：玩家做过的扩张 / 裁员 / 投资 / 收购 / 融资 / 重大经营调整自动记账，
 * 日后可回顾每条决策的长期结果；企业档案留存创立、首店、历年营收与利润、门店扩张
 * 关闭、员工人数变化、历任高管、估值变化。越早记越完整——本文件只做记录层本身：
 * 集成组负责把 histRecord 挂到各系统动作点、把 histTick 挂到日界，界面只读
 * histDecisions / histArchive。
 *
 * 状态挂 GAME.state.history（懒种子）：查看（histDecisions / histArchive）不落键，
 * 无记录时种子大事记只读构造、不写状态，免得挡掉读档时以存档为准的强制覆盖；
 * 写入口只有 histRecord / histExecChange / histTick，落键时才建域。
 * 数字一律读现有账目（现金 GAME.state.money.cash、门店 GAME.state.stores.total、
 * 员工 GAME.state.employees.list、月账 finLedgerMonths、每日营业 SIM.cashHistory、
 * 估值 GAME.sel 或最近一份估值报告），读不到就记 null / 省略，不编数。
 * 面向玩家的文案只写公司里发生的事，不写实现说法；注释不受此限。
 */
var HIST_READY = false;

/* ================= 参数区（可调数值集中于此） ================= */
var HIST_PARAMS = {
  decisionsCap: 500,   // 决策记录保留最近条数
  monthlyCap: 240,     // 月度快照保留份数（20 年）
  staffLogCap: 240,    // 员工人数变化记录保留条数
  foundedDay: 1,       // 创立日（第 1 天 = 2026-05-04，store.js 日历锚点）
  startDay: 214,       // 接手经营之日（开局锚点，种子大事记的开局家底记在这一天）
  openingStores: 68,   // 开局门店数（广州详细 8 + 聚合 60）
  openingStaff: 203,   // 开局员工数
  openingCashYuan: 265700, // 开局现金（元）
  firstStore: '行无疆·广州1店',
};
var HIST_KINDS = ['扩张', '关店', '裁员', '投资', '收购', '出售', '融资', '分红', '股权', '组织', '战略', '危机', '荣誉', '其他'];

/* ================= 小工具 ================= */
function histDay() {
  try { if (typeof gDay === 'number' && gDay > 0) return Math.round(gDay); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return HIST_PARAMS.startDay;
}
function histDateObj(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 4, 4 + (day - 1)); // 第 1 天 = 2026-05-04，与 store.js 锚点一致
}
function histDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = histDateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function histMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _histNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function histCashYuan() {
  try { return _histNum(GAME.state.money.cash); } catch (e) { return null; }
}
function histStoreCount() {
  try {
    var n = _histNum(GAME.state.stores.total);
    if (n != null) return n;
    if (GAME.sel && typeof GAME.sel.storeCount === 'function') return _histNum(GAME.sel.storeCount());
  } catch (e) {}
  return null;
}
function histStaffCount() {
  try {
    var l = GAME.state.employees.list;
    if (Array.isArray(l)) return l.length;
  } catch (e) {}
  return null;
}
/* 估值（元）：先问 GAME.sel 的估值读口（集成组挂了就用），没有就读最近一份已归档
 * 估值报告的股权价值 / 合成中值；都不现算、不编数，读不到记 null。 */
function histValuationYuan() {
  try {
    var sel = (typeof GAME !== 'undefined' && GAME) ? GAME.sel : null;
    if (sel) {
      var names = ['valuation', 'companyValuation', 'enterpriseValue', 'equityValue', 'valuationYuan'];
      for (var i = 0; i < names.length; i++) {
        if (typeof sel[names[i]] !== 'function') continue;
        var r = sel[names[i]]();
        var n = _histNum(r);
        if (n != null) return Math.round(n);
        if (r && typeof r === 'object') {
          var fields = ['equityYuan', 'valuationYuan', 'valueYuan', 'enterpriseYuan'];
          for (var j = 0; j < fields.length; j++) if (_histNum(r[fields[j]]) != null) return Math.round(r[fields[j]]);
          var cents = ['equityC', 'midC', 'enterpriseC', 'valueC'];
          for (var k = 0; k < cents.length; k++) if (_histNum(r[cents[k]]) != null) return Math.round(r[cents[k]] / 100);
        }
      }
    }
  } catch (e) {}
  try {
    var reps = GAME.state.valuation && GAME.state.valuation.reports;
    if (Array.isArray(reps)) {
      for (var i2 = reps.length - 1; i2 >= 0; i2--) {
        var rep = reps[i2];
        if (!rep) continue;
        if (rep.bridge && _histNum(rep.bridge.equityC) != null) return Math.round(rep.bridge.equityC / 100);
        if (rep.synth && _histNum(rep.synth.midC) != null) return Math.round(rep.synth.midC / 100);
      }
    }
  } catch (e) {}
  return null;
}
function histFirstStore() {
  /* 能从门店登记表读到广州1店的真实店名就用读到的，读不到用开局首店名 */
  var lists = [];
  try { lists.push(GAME.state.stores.list); } catch (e) {}
  try { if (typeof BIZ !== 'undefined' && BIZ) lists.push(BIZ.storesX); } catch (e) {}
  for (var i = 0; i < lists.length; i++) {
    var l = lists[i];
    if (!Array.isArray(l)) continue;
    for (var j = 0; j < l.length; j++) {
      var s = l[j];
      if (s && typeof s.name === 'string' && s.name.indexOf('广州1店') >= 0) return s.name;
    }
  }
  return HIST_PARAMS.firstStore;
}

/* ================= 状态：GAME.state.history 懒种子 =================
 * histRawState 只读不建键；histState(create) 仅写入口传 true 时落键并补齐缺字段。 */
function histRawState() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.history : null;
    return (st && typeof st === 'object' && !Array.isArray(st)) ? st : null;
  } catch (e) { return null; }
}
function histState(create) {
  var st = histRawState();
  if (!st) {
    if (!create) return null;
    st = { seq: 0, decisions: [], monthly: [], yearly: [], execs: [], staffLog: [], _lastTickDay: null, _lastStaff: null };
    try { GAME.state.history = st; } catch (e) { return st; }
    return st;
  }
  if (create) { /* 旧档 / 坏档缺字段逐项兜底，只在写入口做，查看不改状态 */
    if (typeof st.seq !== 'number' || !(st.seq >= 0)) st.seq = 0;
    ['decisions', 'monthly', 'yearly', 'execs', 'staffLog'].forEach(function (k) {
      if (!Array.isArray(st[k])) st[k] = [];
    });
    if (st._lastTickDay === undefined) st._lastTickDay = null;
    if (st._lastStaff === undefined) st._lastStaff = null;
  }
  return st;
}
function _histArr(st, key) {
  if (!st || !Array.isArray(st[key])) return [];
  return st[key].filter(function (x) { return x && typeof x === 'object'; });
}
function histEmit(type) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('history', { type: type || 'update' }); } catch (e) {}
}

/* ================= 种子大事记（只读构造，不落键） =================
 * 创立、首店开业、接手时的家底，都是开局既定事实；文案只写公司里发生的事。 */
function histSeedMilestones() {
  var first = histFirstStore();
  return [
    { id: 'seed-founded', day: HIST_PARAMS.foundedDay, kind: '战略', seed: true, amountYuan: null, cashThenYuan: null, storesThen: null,
      title: '行无疆餐饮管理有限公司创立',
      detail: '「行无疆」这个牌子从这一天立起来，往后开的每一家店都挂这个招牌。' },
    { id: 'seed-first-store', day: HIST_PARAMS.foundedDay, kind: '扩张', seed: true, amountYuan: null, cashThenYuan: null, storesThen: 1,
      title: '第一家门店开业',
      detail: first + '开门迎客，这是全公司第一家店。' },
    { id: 'seed-opening', day: HIST_PARAMS.startDay, kind: '其他', seed: true, amountYuan: null,
      cashThenYuan: HIST_PARAMS.openingCashYuan, storesThen: HIST_PARAMS.openingStores,
      title: '接手经营时已有 ' + HIST_PARAMS.openingStores + ' 家门店',
      detail: '全公司 ' + HIST_PARAMS.openingStores + ' 家门店、' + HIST_PARAMS.openingStaff + ' 名员工，账上现金 '
        + histMoney(HIST_PARAMS.openingCashYuan) + '，另有 ' + histMoney(1800000) + ' 贷款未还。往后的路怎么走，由你说了算。' },
  ];
}

/* ================= 决策记录 ================= */
/* histRecord(kind, title, detail, amountYuan)：记一条决策 / 大事，落键写入并快照
 * 当时现金与门店数（供日后回顾长期结果）。同日同 kind 同 title 去重，返回已有那条。
 * kind 不在约定清单里按「其他」记，不丢记录；title 为空不记、返回 null。 */
function histRecord(kind, title, detail, amountYuan) {
  title = String(title == null ? '' : title).trim();
  if (!title) return null;
  kind = HIST_KINDS.indexOf(kind) >= 0 ? kind : '其他';
  var day = histDay();
  var st = histState(true);
  var dup = null;
  st.decisions.forEach(function (d) {
    if (!dup && d && d.day === day && d.kind === kind && d.title === title) dup = d;
  });
  if (dup) return dup;
  st.seq++;
  var rec = {
    id: 'h' + st.seq, day: day, kind: kind, title: title,
    detail: String(detail == null ? '' : detail),
    amountYuan: _histNum(amountYuan) != null ? Math.round(amountYuan) : null,
    cashThenYuan: histCashYuan(), storesThen: histStoreCount(),
  };
  st.decisions.push(rec);
  if (st.decisions.length > HIST_PARAMS.decisionsCap) {
    st.decisions.splice(0, st.decisions.length - HIST_PARAMS.decisionsCap);
  }
  histEmit('record');
  return rec;
}

/* 长期结果文案：当时快照与如今对比，读不到的部分省略，不编数 */
function histOutcome(rec) {
  var thenParts = [], nowParts = [];
  if (rec && _histNum(rec.cashThenYuan) != null) thenParts.push('现金' + histMoney(rec.cashThenYuan));
  if (rec && _histNum(rec.storesThen) != null) thenParts.push(rec.storesThen + '家店');
  var cash = histCashYuan(), stores = histStoreCount();
  if (cash != null) nowParts.push('现金' + histMoney(cash));
  if (stores != null) nowParts.push(stores + '家店');
  if (thenParts.length && nowParts.length) return '当时' + thenParts.join('、') + '；如今' + nowParts.join('、');
  if (nowParts.length) return '如今' + nowParts.join('、');
  if (thenParts.length) return '当时' + thenParts.join('、');
  return '';
}
function _histDecisionView(rec) {
  var out = {};
  Object.keys(rec).forEach(function (k) { out[k] = rec[k]; });
  out.date = histDate(rec.day);
  out.outcome = histOutcome(rec);
  return out;
}
/* histDecisions(limit)：只读，最近 limit 条倒序，每条附 outcome。
 * 一条记录都还没有时返回种子大事记（只读构造）；查看不落键。 */
function histDecisions(limit) {
  var st = histRawState();
  var list = _histArr(st, 'decisions');
  var src = list.length ? list : histSeedMilestones();
  var sorted = src.slice().sort(function (a, b) { return (b.day || 0) - (a.day || 0); });
  var n = (typeof limit === 'number' && limit > 0) ? Math.floor(limit) : sorted.length;
  return sorted.slice(0, n).map(_histDecisionView);
}

/* ================= 高管任命 ================= */
/* 当前各中心负责人：优先读员工名册里的总监（岗位即职务），名册还没建时读
 * 部门登记的负责人。返回 [{dept, role, name}]，读不到返回 []。 */
function histCurrentExecs() {
  var out = [];
  try {
    var l = GAME.state.employees.list;
    if (Array.isArray(l) && l.length) {
      l.forEach(function (e) {
        if (e && e.level === '总监' && e.name) {
          out.push({ dept: e.dept || null, role: String(e.pos || '总监'), name: String(e.name) });
        }
      });
      if (out.length) return out;
    }
  } catch (e) {}
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      DEPTS.forEach(function (d) {
        if (!d || !d.lead) return;
        var parts = String(d.lead).split('·').map(function (s) { return s.trim(); }).filter(Boolean);
        if (parts.length < 2) return;
        var titleLike = /总监|秘书|主任|总裁|经理/;
        var role = titleLike.test(parts[1]) ? parts[1] : parts[0];
        var name = titleLike.test(parts[1]) ? parts[0] : parts[1];
        out.push({ dept: d.id || null, role: role, name: name });
      });
    }
  } catch (e) {}
  return out;
}
/* histExecChange(role, name)：记录高管任命——上一任 toDay 闭合、新任 fromDay 开启，
 * 并在大事记里记一条组织变动。name 为空表示该职务暂时空缺（只闭合上一任）。
 * 同职务同人重复调用不重复记，返回在任那条。 */
function histExecChange(role, name) {
  role = String(role == null ? '' : role).trim();
  name = String(name == null ? '' : name).trim();
  if (!role) return null;
  var day = histDay();
  var st = histState(true);
  var open = null;
  st.execs.forEach(function (e) {
    if (e && e.role === role && e.toDay == null) open = e;
  });
  if (open && open.name === name && name) return open;
  if (open) open.toDay = Math.max(day, open.fromDay || day);
  if (!name) { histEmit('exec'); return open; }
  var entry = { role: role, name: name, fromDay: day, toDay: null };
  st.execs.push(entry);
  histRecord('组织', role + '换人', name + '出任' + role + (open ? '，接替' + open.name : '') + '。');
  histEmit('exec');
  return entry;
}

/* ================= 日界快照与跨年汇总 ================= */
function histMonthlySnapshot(st, day) {
  var snap = {
    day: day, date: histDate(day),
    cashYuan: histCashYuan(), stores: histStoreCount(),
    staff: histStaffCount(), valuationYuan: histValuationYuan(),
  };
  st.monthly.push(snap);
  if (st.monthly.length > HIST_PARAMS.monthlyCap) {
    st.monthly.splice(0, st.monthly.length - HIST_PARAMS.monthlyCap);
  }
  return snap;
}
/* 某年营收 / 利润：先读月账（finLedgerMonths 唯一口径，整数分），月账没有再读
 * 每日营业汇总（SIM.cashHistory）；都没有记 null 并注明，不估算、不编数。 */
function histYearFinance(year) {
  try {
    if (typeof finLedgerMonths === 'function') {
      var rows = finLedgerMonths(year, '').filter(function (r) {
        return r && _histNum(r.revC) != null && _histNum(r.netC) != null && (r.days || 0) > 0;
      });
      if (rows.length) {
        var revC = 0, netC = 0;
        rows.forEach(function (r) { revC += r.revC; netC += r.netC; });
        return {
          revYuan: Math.round(revC / 100), profitYuan: Math.round(netC / 100),
          monthsCovered: rows.length,
          note: rows.length >= 12 ? '按全年 12 个月月账汇总。'
            : '月账只留了 ' + rows.length + ' 个月，营收与利润只算这 ' + rows.length + ' 个月。',
        };
      }
    }
  } catch (e) {}
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
      var days = SIM.cashHistory.filter(function (h) {
        return h && typeof h.day === 'number' && histDateObj(h.day).getFullYear() === year;
      });
      if (days.length) {
        var rev = 0, profit = 0;
        days.forEach(function (h) { rev += h.rev || 0; profit += h.profit || 0; });
        return {
          revYuan: Math.round(rev), profitYuan: Math.round(profit),
          monthsCovered: null,
          note: '按留存的 ' + days.length + ' 天每日营业汇总。',
        };
      }
    }
  } catch (e) {}
  return { revYuan: null, profitYuan: null, monthsCovered: 0, note: '这一年的账目没有留全，营收和利润暂缺。' };
}
function histYearSummary(st, year) {
  var fin = histYearFinance(year);
  /* 年末门店 / 员工 / 估值：取当年最后一份月度快照；当年没留快照、但次年 1 月
   * 留了，就用那份（离年末最近）；再没有就记 null，不拿今天的数冒充年末。 */
  var inYear = st.monthly.filter(function (s) { return histDateObj(s.day).getFullYear() === year; });
  var snap = inYear.length ? inYear[inYear.length - 1] : null;
  if (!snap) {
    var jan = st.monthly.filter(function (s) {
      var dt = histDateObj(s.day);
      return dt.getFullYear() === year + 1 && dt.getMonth() === 0;
    });
    if (jan.length) snap = jan[0];
  }
  return {
    year: year, revYuan: fin.revYuan, profitYuan: fin.profitYuan,
    storesEnd: snap ? snap.stores : null,
    staffEnd: snap ? snap.staff : null,
    valuationYuan: snap ? snap.valuationYuan : null,
    monthsCovered: fin.monthsCovered, note: fin.note,
  };
}
/* histTick(day)：日界结算，集成组挂在日界调用。无状态时可以落键。
 * ① 每月 1 日留一份月度快照（第一次 tick 先留一份家底，越早记越完整）；
 * ② 跨年把上年汇总进历年档案；③ 员工人数变化、高管变动读得到就记录。
 * 同日重复 tick 不重复快照、不重复结算。返回本次结算摘要。 */
function histTick(day) {
  day = (typeof day === 'number' && day > 0) ? Math.round(day) : histDay();
  var st = histState(true);
  var result = { day: day, skipped: false, monthly: null, yearly: [], staffChange: null, execChanges: [] };
  if (st._lastTickDay === day) { result.skipped = true; return result; }

  /* ① 月度快照 */
  var dt = histDateObj(day);
  var snapDue = st.monthly.length === 0 || dt.getDate() === 1;
  var already = st.monthly.some(function (s) { return s.day === day; });
  if (snapDue && !already) result.monthly = histMonthlySnapshot(st, day);

  /* ② 跨年汇总：把今年之前、还没汇总过的年份逐年补上（创立年起） */
  var curYear = dt.getFullYear();
  var foundedYear = histDateObj(HIST_PARAMS.foundedDay).getFullYear();
  for (var y = foundedYear; y < curYear; y++) {
    var done = st.yearly.some(function (e) { return e.year === y; });
    if (done) continue;
    var entry = histYearSummary(st, y);
    st.yearly.push(entry);
    result.yearly.push(entry);
  }
  st.yearly.sort(function (a, b) { return a.year - b.year; });

  /* ③ 员工人数变化 */
  var staff = histStaffCount();
  if (staff != null) {
    if (st._lastStaff != null && staff !== st._lastStaff) {
      var change = { day: day, from: st._lastStaff, to: staff };
      st.staffLog.push(change);
      if (st.staffLog.length > HIST_PARAMS.staffLogCap) {
        st.staffLog.splice(0, st.staffLog.length - HIST_PARAMS.staffLogCap);
      }
      result.staffChange = change;
    }
    st._lastStaff = staff;
  }

  /* ③ 高管变动：第一次 tick 先把在任负责人记为底账（fromDay 记 null——任命日
   * 无从考证，不编），之后负责人换了人就闭合上一任、开启新任。 */
  var current = histCurrentExecs();
  if (current.length && st.execs.length === 0) {
    current.forEach(function (c) {
      st.execs.push({ dept: c.dept, role: c.role, name: c.name, fromDay: null, toDay: null });
    });
  } else if (current.length) {
    current.forEach(function (c) {
      var open = null;
      st.execs.forEach(function (e) {
        if (!e || e.toDay != null) return;
        if ((c.dept && e.dept === c.dept) || (!e.dept && e.role === c.role)) open = e;
      });
      if (open && open.name === c.name) { if (!open.dept && c.dept) open.dept = c.dept; return; }
      if (open) open.toDay = Math.max(day, open.fromDay || day);
      var entry2 = { dept: c.dept, role: c.role, name: c.name, fromDay: day, toDay: null };
      st.execs.push(entry2);
      result.execChanges.push(entry2);
      histRecord('组织', c.role + '换人', c.name + '出任' + c.role + (open ? '，接替' + open.name : '') + '。');
    });
  }

  st._lastTickDay = day;
  histEmit('tick');
  return result;
}

/* ================= 企业历史档案（只读，不落键） ================= */
function histArchive() {
  var st = histRawState();
  var decisions = _histArr(st, 'decisions');
  var seeds = histSeedMilestones();
  var milestones = seeds.concat(decisions)
    .sort(function (a, b) { return (b.day || 0) - (a.day || 0); })
    .map(_histDecisionView);
  var storeEvents = seeds.concat(decisions)
    .filter(function (d) { return d.kind === '扩张' || d.kind === '关店'; })
    .sort(function (a, b) { return (b.day || 0) - (a.day || 0); })
    .map(_histDecisionView);
  var years = _histArr(st, 'yearly').slice()
    .sort(function (a, b) { return a.year - b.year; })
    .map(function (e) {
      return {
        year: e.year,
        revYuan: _histNum(e.revYuan), profitYuan: _histNum(e.profitYuan),
        storesEnd: _histNum(e.storesEnd), staffEnd: _histNum(e.staffEnd),
        valuationYuan: _histNum(e.valuationYuan),
        monthsCovered: (e.monthsCovered === undefined ? null : e.monthsCovered),
        note: e.note || '',
      };
    });
  var execs = _histArr(st, 'execs');
  var execHistory = execs.length
    ? execs.map(function (e) {
        return { role: e.role, name: e.name, fromDay: _histNum(e.fromDay), toDay: _histNum(e.toDay), dept: e.dept || null };
      })
    : histCurrentExecs().map(function (c) {
        return { role: c.role, name: c.name, fromDay: null, toDay: null, dept: c.dept };
      });
  return {
    foundedDay: HIST_PARAMS.foundedDay,
    foundedDate: histDate(HIST_PARAMS.foundedDay),
    firstStore: histFirstStore(),
    years: years,
    storeEvents: storeEvents,
    execHistory: execHistory,
    milestones: milestones,
    monthly: _histArr(st, 'monthly').slice(),
    staffLog: _histArr(st, 'staffLog').slice(),
  };
}

/* ================= 读档恢复（集成组在 save 恢复时调用，防串档） =================
 * saved 为空（旧档没有这一域）就删掉 live 残留，回到种子大事记视图；
 * 有存档就以存档为准整域覆盖并补齐缺字段。 */
function histRestore(saved) {
  try {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      if (typeof GAME !== 'undefined' && GAME && GAME.state) delete GAME.state.history;
      return null;
    }
    GAME.state.history = JSON.parse(JSON.stringify(saved));
  } catch (e) { return null; }
  return histState(true);
}

/* ================= 注册读写口（守卫式） ================= */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.mut && !GAME.mut.history) {
      GAME.mut.history = { record: histRecord, execChange: histExecChange, tick: histTick };
    }
    if (GAME.sel) {
      if (!GAME.sel.histDecisions) GAME.sel.histDecisions = histDecisions;
      if (!GAME.sel.histArchive) GAME.sel.histArchive = histArchive;
    }
  }
} catch (e) {}

HIST_READY = true;
