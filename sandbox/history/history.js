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
  openingCashYuan: 12665700, // 开局现金（元）
  firstStore: '行无疆·广州1店',
  storeNodes: [10, 50, 100, 150, 200, 300, 500], // 门店数节点（上里程碑墙）
  revenueNodesYuan: [1000000, 5000000, 10000000, 50000000, 100000000], // 年营收节点
  reviewMinDays: 30,   // 决策满 30 天才评长期结果，此前记「尚待观察」
  milestonesCap: 200,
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
    st = { seq: 0, decisions: [], monthly: [], yearly: [], execs: [], staffLog: [], milestones: [], _lastTickDay: null, _lastStaff: null, _lastStores: null };
    try { GAME.state.history = st; } catch (e) { return st; }
    return st;
  }
  if (create) { /* 旧档 / 坏档缺字段逐项兜底，只在写入口做，查看不改状态 */
    if (typeof st.seq !== 'number' || !(st.seq >= 0)) st.seq = 0;
    ['decisions', 'monthly', 'yearly', 'execs', 'staffLog', 'milestones'].forEach(function (k) {
      if (!Array.isArray(st[k])) st[k] = [];
    });
    if (st._lastTickDay === undefined) st._lastTickDay = null;
    if (st._lastStaff === undefined) st._lastStaff = null;
    if (st._lastStores === undefined) st._lastStores = null;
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
  out.review = (typeof histDecisionReview === 'function') ? histDecisionReview(rec) : null;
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
  var result = { day: day, skipped: false, monthly: null, yearly: [], staffChange: null, execChanges: [], milestones: [] };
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

  /* ④ 门店数新跨过节点，上里程碑墙 */
  result.milestones = _histRecordStoreNodes(st, day);

  st._lastTickDay = day;
  histEmit('tick');
  return result;
}

/* ================= 历年报表下钻：年 → 月 → 科目（v2.41，只读不落键） =================
 * 数字与现有账目同源：先读月账 finLedgerMonths（整数分，科目齐全），
 * 月账没有再按每日营业汇总到月（只有营收与利润，不编科目拆分）。
 * 金额同时给分与元，逐月相加与全年逐分对上。 */
var HIST_SUBJECTS = [
  ['revC', '营业收入'], ['foodC', '食材成本'], ['laborC', '人工成本'],
  ['rentC', '租金'], ['utilC', '水电杂费'], ['otherC', '其他开支'],
  ['opsC', '运营开支'], ['taxC', '税费'], ['netC', '净利润'],
];
function _histMonthFromRow(row) {
  var subjects = [];
  HIST_SUBJECTS.forEach(function (pair) {
    var cents = _histNum(row[pair[0]]);
    if (cents != null) subjects.push({ key: pair[0], name: pair[1], cents: Math.round(cents), yuan: Math.round(cents / 100) });
  });
  return {
    year: row.y || null, month: row.m || null, ym: row.ym || null,
    label: (row.m ? row.m + '月' : (row.ym || '')),
    days: _histNum(row.days), source: row.source || null,
    revCents: _histNum(row.revC) != null ? Math.round(row.revC) : null,
    profitCents: _histNum(row.netC) != null ? Math.round(row.netC) : null,
    revYuan: _histNum(row.revC) != null ? Math.round(row.revC / 100) : null,
    profitYuan: _histNum(row.netC) != null ? Math.round(row.netC / 100) : null,
    subjects: subjects,
  };
}
function histYearDrill(year) {
  year = (_histNum(year) != null) ? Math.round(year) : histDateObj(histDay()).getFullYear();
  var months = [], source = null, note = '';
  try {
    if (typeof finLedgerMonths === 'function') {
      var rows = finLedgerMonths(year, '').filter(function (r) {
        return r && _histNum(r.revC) != null && _histNum(r.netC) != null && (r.days || 0) > 0;
      });
      if (rows.length) {
        months = rows.map(_histMonthFromRow);
        source = '月账';
        note = rows.length >= 12 ? '这一年 12 个月的账都在，逐月点开能看到每个科目的数。'
          : '这一年只留了 ' + rows.length + ' 个月的账，全年数只算这 ' + rows.length + ' 个月。';
      }
    }
  } catch (e) {}
  if (!months.length) {
    try {
      if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
        var byMonth = {};
        SIM.cashHistory.forEach(function (h) {
          if (!h || typeof h.day !== 'number') return;
          var dt = histDateObj(h.day);
          if (dt.getFullYear() !== year) return;
          var m = dt.getMonth() + 1;
          if (!byMonth[m]) byMonth[m] = { rev: 0, profit: 0, days: 0 };
          byMonth[m].rev += h.rev || 0; byMonth[m].profit += h.profit || 0; byMonth[m].days++;
        });
        var keys = Object.keys(byMonth).map(Number).sort(function (a, b) { return a - b; });
        if (keys.length) {
          months = keys.map(function (m) {
            var b = byMonth[m];
            return _histMonthFromRow({
              y: year, m: m, ym: year + '-' + (m < 10 ? '0' : '') + m, days: b.days,
              revC: Math.round(b.rev * 100), netC: Math.round(b.profit * 100), source: '每日营业',
            });
          });
          source = '每日营业';
          note = '这一年按留存的每日营业汇总到月，只有营收和利润，科目拆分没有留全。';
        }
      }
    } catch (e) {}
  }
  if (!months.length) {
    return {
      year: year, months: [], subjects: [], source: null,
      revCents: null, profitCents: null, revYuan: null, profitYuan: null,
      monthsCovered: 0, reconciles: false,
      note: '这一年的账目没有留全，营收和利润暂缺。',
    };
  }
  var revCents = 0, profitCents = 0, subjectTotals = {};
  months.forEach(function (mo) {
    revCents += mo.revCents || 0;
    profitCents += mo.profitCents || 0;
    mo.subjects.forEach(function (s) {
      if (!subjectTotals[s.key]) subjectTotals[s.key] = { key: s.key, name: s.name, cents: 0 };
      subjectTotals[s.key].cents += s.cents;
    });
  });
  var subjects = HIST_SUBJECTS
    .filter(function (pair) { return !!subjectTotals[pair[0]]; })
    .map(function (pair) {
      var t = subjectTotals[pair[0]];
      return { key: t.key, name: t.name, cents: t.cents, yuan: Math.round(t.cents / 100) };
    });
  /* 对账：逐月营收/利润相加必须与全年逐分相等（构造上成立，仍明算给界面看） */
  var checkRev = months.reduce(function (a, mo) { return a + (mo.revCents || 0); }, 0);
  var checkProfit = months.reduce(function (a, mo) { return a + (mo.profitCents || 0); }, 0);
  return {
    year: year, months: months, subjects: subjects, source: source, note: note,
    revCents: revCents, profitCents: profitCents,
    revYuan: Math.round(revCents / 100), profitYuan: Math.round(profitCents / 100),
    monthsCovered: months.length,
    reconciles: checkRev === revCents && checkProfit === profitCents,
  };
}
function histMonthDrill(year, month) {
  var drill = histYearDrill(year);
  var hit = null;
  drill.months.forEach(function (mo) { if (mo.month === Math.round(month)) hit = mo; });
  if (!hit) return { year: drill.year, month: Math.round(month), found: false, subjects: [], note: '这个月的账没有留全。' };
  var out = { found: true, yearNote: drill.note };
  Object.keys(hit).forEach(function (k) { out[k] = hit[k]; });
  return out;
}

/* ================= 估值变化曲线（v2.41，只读不落键） =================
 * 点来自每月留下的家底记录与历年汇总里的估值，再补上今天读得到的估值；
 * 读不到就不加点，不编数。 */
function histValuationCurve() {
  var st = histRawState();
  var byDay = {};
  _histArr(st, 'monthly').forEach(function (s) {
    if (_histNum(s.day) != null && _histNum(s.valuationYuan) != null) {
      byDay[Math.round(s.day)] = Math.round(s.valuationYuan);
    }
  });
  _histArr(st, 'yearly').forEach(function (e) {
    if (_histNum(e.valuationYuan) == null || _histNum(e.year) == null) return;
    var day = Math.round((Date.UTC(e.year, 11, 31) - Date.UTC(2026, 4, 4)) / 86400000) + 1;
    if (byDay[day] == null) byDay[day] = Math.round(e.valuationYuan);
  });
  var today = histDay(), nowVal = histValuationYuan();
  if (nowVal != null) byDay[today] = nowVal;
  var points = Object.keys(byDay).map(Number).sort(function (a, b) { return a - b; })
    .map(function (day) {
      return { day: day, date: histDate(day), valuationYuan: byDay[day] };
    });
  var first = points.length ? points[0] : null;
  var last = points.length ? points[points.length - 1] : null;
  var changeYuan = (first && last && points.length > 1) ? last.valuationYuan - first.valuationYuan : null;
  return {
    points: points,
    first: first, last: last, changeYuan: changeYuan,
    changePct: (changeYuan != null && first.valuationYuan > 0)
      ? Math.round(changeYuan / first.valuationYuan * 1000) / 10 : null,
    note: points.length >= 2
      ? '从 ' + first.date + ' 的 ' + histMoney(first.valuationYuan) + ' 到 ' + last.date + ' 的 '
        + histMoney(last.valuationYuan) + '，' + (changeYuan >= 0 ? '涨了 ' : '跌了 ')
        + histMoney(Math.abs(changeYuan)) + '。'
      : (points.length === 1
        ? '眼下只留了一份估值：' + last.date + ' 公司约值 ' + histMoney(last.valuationYuan) + '，往后每月都会添一个点。'
        : '还没有留过估值，等做过一次公司估值，这里就会开始画线。'),
  };
}
function _histEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* 估值折线图（沿用深蓝金描边风格），points 不足两个时只画已有的点 */
function histValuationSvg(width, height) {
  width = _histNum(width) > 0 ? Math.round(width) : 560;
  height = _histNum(height) > 0 ? Math.round(height) : 160;
  var curve = histValuationCurve();
  var pts = curve.points;
  var pad = 28;
  var head = '<svg width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height
    + '" role="img" aria-label="公司估值变化" style="max-width:100%;height:auto">';
  if (!pts.length) {
    return head + '<text x="' + (width / 2) + '" y="' + (height / 2)
      + '" text-anchor="middle" font-size="13" fill="var(--mut)">还没有留过估值</text></svg>';
  }
  var vals = pts.map(function (p) { return p.valuationYuan; });
  var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  if (max === min) { max = min + Math.max(1, Math.abs(min) * 0.05); min = min - Math.max(1, Math.abs(min) * 0.05); }
  var x = function (i) {
    return pts.length === 1 ? width / 2 : pad + i * (width - pad * 2) / (pts.length - 1);
  };
  var y = function (v) { return pad + (max - v) / (max - min) * (height - pad * 2); };
  var coords = pts.map(function (p, i) { return x(i).toFixed(1) + ',' + y(p.valuationYuan).toFixed(1); });
  var out = head;
  if (pts.length > 1) {
    out += '<polyline fill="none" stroke="#c9a45c" stroke-width="2.5" points="' + coords.join(' ') + '"/>';
  }
  pts.forEach(function (p, i) {
    out += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.valuationYuan).toFixed(1)
      + '" r="3.5" fill="#c9a45c"><title>' + _histEsc(p.date + ' ' + histMoney(p.valuationYuan)) + '</title></circle>';
  });
  out += '<text x="' + pad + '" y="16" font-size="12" fill="var(--mut)">最高 ' + _histEsc(histMoney(Math.max.apply(null, vals))) + '</text>';
  out += '<text x="' + pad + '" y="' + (height - 6) + '" font-size="12" fill="var(--mut)">'
    + _histEsc(pts[0].date) + ' 起 · 最近 ' + _histEsc(histMoney(pts[pts.length - 1].valuationYuan)) + '</text>';
  return out + '</svg>';
}

/* ================= 里程碑墙（v2.41） =================
 * 首店、门店数节点、年营收节点、收购、融资自动上墙。墙面只读拼装：
 * 种子大事记 + 已记下的节点 + 从每月家底/历年账目/决策里看得见的节点。
 * 日界另把新跨过的门店节点写进状态，免得旧记录挤掉后墙上缺一块。 */
function _histWallEntry(id, day, kind, title, detail) {
  return { id: id, day: day, date: _histNum(day) != null ? histDate(day) : '', kind: kind, title: title, detail: detail || '' };
}
function histMilestoneWall() {
  var st = histRawState();
  var byId = {};
  var add = function (entry) { if (entry && !byId[entry.id]) byId[entry.id] = entry; };
  histSeedMilestones().forEach(function (s) {
    if (s.id === 'seed-first-store') add(_histWallEntry('wall-first-store', s.day, '扩张', '第一家门店开业', s.detail));
    if (s.id === 'seed-founded') add(_histWallEntry('wall-founded', s.day, '战略', s.title, s.detail));
    if (s.id === 'seed-opening') add(_histWallEntry('wall-opening', s.day, '其他', s.title, s.detail));
  });
  _histArr(st, 'milestones').forEach(function (m) {
    if (m.id && m.title) add(_histWallEntry(String(m.id), _histNum(m.day), m.kind || '其他', String(m.title), String(m.detail || '')));
  });
  /* 门店数节点：从每月家底看跨过节点的那一次 */
  var monthly = _histArr(st, 'monthly').filter(function (s) { return _histNum(s.stores) != null && _histNum(s.day) != null; })
    .sort(function (a, b) { return a.day - b.day; });
  HIST_PARAMS.storeNodes.forEach(function (node) {
    var hit = null;
    for (var i = 0; i < monthly.length; i++) {
      if (monthly[i].stores >= node) { hit = monthly[i]; break; }
    }
    if (hit) add(_histWallEntry('wall-stores-' + node, hit.day, '扩张',
      '门店达到 ' + node + ' 家', '到这一天，全公司已有 ' + hit.stores + ' 家门店。'));
  });
  /* 年营收节点：历年账目里哪一年先跨过 */
  var yearsSeen = {};
  _histArr(st, 'yearly').forEach(function (e) { if (_histNum(e.year) != null) yearsSeen[e.year] = e; });
  var curYear = histDateObj(histDay()).getFullYear();
  if (!yearsSeen[curYear]) yearsSeen[curYear] = { year: curYear };
  Object.keys(yearsSeen).map(Number).sort(function (a, b) { return a - b; }).forEach(function (year) {
    var drill = histYearDrill(year);
    var rev = drill.revYuan != null ? drill.revYuan
      : (_histNum(yearsSeen[year].revYuan) != null ? yearsSeen[year].revYuan : null);
    if (rev == null) return;
    HIST_PARAMS.revenueNodesYuan.forEach(function (node) {
      if (rev >= node) {
        add(_histWallEntry('wall-revenue-' + node, null, '荣誉',
          '年营收跨过 ' + histMoney(node), year + ' 年营收 ' + histMoney(rev) + '，第一次跨过这道坎。'));
        byId['wall-revenue-' + node].year = year;
      }
    });
  });
  /* 收购、融资等大事直接上墙 */
  _histArr(st, 'decisions').forEach(function (d) {
    if (['收购', '融资', '出售', '荣誉'].indexOf(d.kind) < 0) return;
    add(_histWallEntry('wall-decision-' + d.id, _histNum(d.day), d.kind, String(d.title),
      String(d.detail || '') + (_histNum(d.amountYuan) != null ? '（' + histMoney(d.amountYuan) + '）' : '')));
  });
  return Object.keys(byId).map(function (k) { return byId[k]; })
    .sort(function (a, b) {
      var da = _histNum(a.day) != null ? a.day : (a.year ? (a.year - 2026) * 365 + 365 : 0);
      var db = _histNum(b.day) != null ? b.day : (b.year ? (b.year - 2026) * 365 + 365 : 0);
      return da - db;
    });
}
/* 日界调用：新跨过的门店节点写进状态（只在写入口 histTick 里调） */
function _histRecordStoreNodes(st, day) {
  var stores = histStoreCount();
  var added = [];
  if (stores == null) return added;
  if (st._lastStores != null) {
    HIST_PARAMS.storeNodes.forEach(function (node) {
      if (st._lastStores < node && stores >= node) {
        var id = 'wall-stores-' + node;
        if (!st.milestones.some(function (m) { return m.id === id; })) {
          var entry = {
            id: id, day: day, kind: '扩张',
            title: '门店达到 ' + node + ' 家',
            detail: '到这一天，全公司已有 ' + stores + ' 家门店。',
          };
          st.milestones.push(entry);
          added.push(entry);
        }
      }
    });
    if (st.milestones.length > HIST_PARAMS.milestonesCap) {
      st.milestones.splice(0, st.milestones.length - HIST_PARAMS.milestonesCap);
    }
  }
  st._lastStores = stores;
  return added;
}

/* ================= 决策长期结果评估（v2.41，只读不落键） =================
 * 当时记下的家底与如今对照：扩张/收购/投资看门店与现金有没有长回来，
 * 关店/裁员/出售看现金有没有好转，融资看现金与门店有没有撑住。
 * 依据把数字摆出来，不空口下结论；家底没记全就明说无从对照。 */
function histDecisionReview(rec) {
  if (!rec || typeof rec !== 'object') return null;
  var day = _histNum(rec.day);
  var ageDays = day != null ? Math.max(0, histDay() - day) : null;
  var cashThen = _histNum(rec.cashThenYuan), storesThen = _histNum(rec.storesThen);
  var cashNow = histCashYuan(), storesNow = histStoreCount();
  var base = {
    id: rec.id || null, title: rec.title || '', kind: rec.kind || '其他',
    day: day, date: day != null ? histDate(day) : '', ageDays: ageDays,
    amountYuan: _histNum(rec.amountYuan),
    cashThenYuan: cashThen, storesThen: storesThen,
    cashNowYuan: cashNow, storesNow: storesNow,
    cashDeltaYuan: (cashThen != null && cashNow != null) ? cashNow - cashThen : null,
    storesDelta: (storesThen != null && storesNow != null) ? storesNow - storesThen : null,
  };
  if (ageDays != null && ageDays < HIST_PARAMS.reviewMinDays) {
    base.verdict = '尚待观察';
    base.basis = '这件事才过去 ' + ageDays + ' 天，长远结果还没显出来，过些日子再看。';
    return base;
  }
  if (base.cashDeltaYuan == null && base.storesDelta == null) {
    base.verdict = '无从对照';
    base.basis = '当时没有留下家底记录，没法和如今对照。';
    return base;
  }
  var parts = [];
  if (base.storesDelta != null) {
    parts.push('门店从 ' + storesThen + ' 家到 ' + storesNow + ' 家（'
      + (base.storesDelta >= 0 ? '多了 ' : '少了 ') + Math.abs(base.storesDelta) + ' 家）');
  }
  if (base.cashDeltaYuan != null) {
    parts.push('现金从 ' + histMoney(cashThen) + ' 到 ' + histMoney(cashNow) + '（'
      + (base.cashDeltaYuan >= 0 ? '多了 ' : '少了 ') + histMoney(Math.abs(base.cashDeltaYuan)) + '）');
  }
  var shrinkKind = ['关店', '裁员', '出售'].indexOf(rec.kind) >= 0;
  var cashGood = base.cashDeltaYuan == null ? null : base.cashDeltaYuan >= 0;
  var storesGood = base.storesDelta == null ? null
    : (shrinkKind ? true : base.storesDelta >= 0);
  if (cashGood !== false && storesGood !== false && (cashGood || storesGood)) {
    base.verdict = '达成';
    base.basis = parts.join('，') + '。当初这一步走完，公司家底比当时厚了。';
  } else if (cashGood === false && (storesGood === false || shrinkKind)) {
    base.verdict = '偏离';
    base.basis = parts.join('，') + '。当初指望的好转还没出现，家底反而比当时薄了。';
  } else {
    /* 一头好一头差：看两头变化的幅度哪边大 */
    var cashPct = (cashThen > 0 && base.cashDeltaYuan != null) ? base.cashDeltaYuan / cashThen : 0;
    var storesPct = (storesThen > 0 && base.storesDelta != null && !shrinkKind) ? base.storesDelta / storesThen : 0;
    if (cashPct + storesPct >= 0) {
      base.verdict = '达成';
      base.basis = parts.join('，') + '。有得有失，总体看家底还是往厚里走。';
    } else {
      base.verdict = '偏离';
      base.basis = parts.join('，') + '。有得有失，总体看家底比当时薄了。';
    }
  }
  return base;
}
function histDecisionReviews(limit) {
  var st = histRawState();
  var list = _histArr(st, 'decisions').slice()
    .sort(function (a, b) { return (b.day || 0) - (a.day || 0); });
  var n = (typeof limit === 'number' && limit > 0) ? Math.floor(limit) : list.length;
  return list.slice(0, n).map(histDecisionReview);
}

/* ================= 界面：企业历史档案 ================= */
var _histBox = null;
var _histDrillSel = null; // 眼下点开看细账的月份 {year, month}，只记在页面上不落账
/* 某个月的细账：数走 histMonthDrill，缺的科目标暂缺，不拿别的月份顶 */
function histMonthDrillHtml(year, month) {
  if (year == null || month == null) {
    return '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:8px">点上面某个月，能把那个月的细账一项一项看清。</div>';
  }
  var d = histMonthDrill(year, month);
  var title = d.year + ' 年 ' + d.month + ' 月细账';
  if (!d.found) {
    return '<div style="margin-top:8px"><b>' + title + '</b>'
      + '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">这个月的账没有留全，营收和各科目的数暂缺，不拿别的月份顶。</div></div>';
  }
  var byKey = {};
  d.subjects.forEach(function (s) { byKey[s.key] = s; });
  var rows = HIST_SUBJECTS.map(function (pair) {
    var s = byKey[pair[0]];
    return '<div class="kvR"><span>' + pair[1] + '</span><b>' + (s ? histMoney(s.yuan) : '暂缺') + '</b></div>';
  }).join('');
  return '<div style="margin-top:8px"><b>' + title + '</b>'
    + '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">这个月记了 '
    + (d.days != null ? d.days + ' 天的账' : '几天的账暂缺') + '。' + _histEsc(d.yearNote || '') + '</div>'
    + rows + '</div>';
}
/* 点开某个月看细账（只读：换个看法，不动账目） */
function histMonthDrillPick(year, month) {
  _histDrillSel = { year: Math.round(year), month: Math.round(month) };
  if (_histBox) histArchiveHome(_histBox);
  return histMonthDrill(_histDrillSel.year, _histDrillSel.month);
}
function histArchiveHome(B) {
  if (!B) return false;
  _histBox = B;
  var arc = histArchive();
  var h = '';
  h += '<div class="miniCard glass"><h4>公司走过的路</h4>';
  if (!arc.milestoneWall.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">日子还短，墙上先空着，往后每跨过一道坎都会记在这里。</div>';
  } else {
    arc.milestoneWall.forEach(function (m) {
      h += '<div style="font-size:12.5px;line-height:1.7;margin-bottom:6px"><b>' + _histEsc(m.title) + '</b>'
        + (m.date ? ' <span style="color:var(--mut)">' + _histEsc(m.date) + '</span>' : '')
        + (m.detail ? '<br>' + _histEsc(m.detail) : '') + '</div>';
    });
  }
  h += '</div>';
  h += '<div class="miniCard glass"><h4>公司值多少钱</h4>' + histValuationSvg(560, 160)
    + '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">'
    + _histEsc(arc.valuationCurve.note) + '</div></div>';
  h += '<div class="miniCard glass"><h4>历年的账</h4>';
  if (!arc.yearDrills.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">还没有留全的年份账目，等月账攒起来，这里能逐年逐月翻看。</div>';
  } else {
    arc.yearDrills.forEach(function (d) {
      h += '<div style="font-size:12.5px;line-height:1.7;margin-bottom:8px"><b>' + d.year + ' 年</b>'
        + (d.revYuan != null ? '　营收 ' + histMoney(d.revYuan) + '　净利润 ' + histMoney(d.profitYuan) : '　账目暂缺')
        + '<br><span style="color:var(--mut)">' + _histEsc(d.note) + '</span>';
      d.months.forEach(function (mo) {
        h += '<br>' + _histEsc(mo.label) + '：营收 ' + histMoney(mo.revYuan) + '，净利润 ' + histMoney(mo.profitYuan)
          + ' <button class="actBtn blue" data-histmonth="' + d.year + ':' + mo.month + '">看' + mo.month + '月细账</button>';
      });
      h += '</div>';
    });
    h += histMonthDrillHtml(_histDrillSel ? _histDrillSel.year : null, _histDrillSel ? _histDrillSel.month : null);
  }
  h += '</div>';
  h += '<div class="miniCard glass"><h4>当初的决定，后来怎样</h4>';
  if (!arc.decisionReviews.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">还没有记下什么大决定。往后扩张、收购、融资这些事，都会在这里回头看结果。</div>';
  } else {
    arc.decisionReviews.forEach(function (r) {
      h += '<div style="font-size:12.5px;line-height:1.7;margin-bottom:6px"><b>' + _histEsc(r.title) + '</b>'
        + ' <span class="pill">' + _histEsc(r.verdict) + '</span>'
        + ' <span style="color:var(--mut)">' + _histEsc(r.date) + '</span><br>' + _histEsc(r.basis) + '</div>';
    });
  }
  h += '</div>';
  B.innerHTML = h;
  try {
    if (B.querySelectorAll) {
      B.querySelectorAll('[data-histmonth]').forEach(function (b) {
        b.addEventListener('click', function () {
          var p = String(b.dataset.histmonth).split(':');
          histMonthDrillPick(+p[0], +p[1]);
        });
      });
    }
  } catch (e) {}
  return true;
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
  var drillYears = {};
  years.forEach(function (e) { if (_histNum(e.year) != null) drillYears[e.year] = true; });
  drillYears[histDateObj(histDay()).getFullYear()] = true;
  var yearDrills = Object.keys(drillYears).map(Number).sort(function (a, b) { return a - b; })
    .map(function (y) { return histYearDrill(y); })
    .filter(function (d) { return d.months.length > 0; });
  return {
    foundedDay: HIST_PARAMS.foundedDay,
    foundedDate: histDate(HIST_PARAMS.foundedDay),
    firstStore: histFirstStore(),
    years: years,
    yearDrills: yearDrills,
    valuationCurve: histValuationCurve(),
    milestoneWall: histMilestoneWall(),
    decisionReviews: histDecisionReviews(20),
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
      if (!GAME.sel.histYearDrill) GAME.sel.histYearDrill = histYearDrill;
      if (!GAME.sel.histMonthDrill) GAME.sel.histMonthDrill = histMonthDrill;
      if (!GAME.sel.histValuationCurve) GAME.sel.histValuationCurve = histValuationCurve;
      if (!GAME.sel.histMilestoneWall) GAME.sel.histMilestoneWall = histMilestoneWall;
      if (!GAME.sel.histDecisionReviews) GAME.sel.histDecisionReviews = histDecisionReviews;
    }
  }
} catch (e) {}

HIST_READY = true;
