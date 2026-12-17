/* ================= 经营总览 · 数据深化（sandbox/databoard.js）v2.47 =================
 * 三件事，全部只读现算、不编数、没数据如实标「暂无」：
 *  1) 自定义看板：玩家挑想看的数、排顺序，布局存 GAME.state.databoard
 *     （只在玩家动手挑过之后才落键；没挑过读默认布局，开局零变化；
 *      存档整体克隆 GAME.state 时自动进档，恢复需 save.js 加一行白名单，
 *      见文件末尾接线说明；旧档没有这个键照常读、走默认布局）。
 *  2) 异动说明：拿最近一天的账（money.journalDaily）跟此前至多 7 天的
 *     日均比，涨跌够大才报，并从现有家底里找依据数字（不健康门店、
 *     对手贴身压力、食材占营收几成等），找不到就直说暂未找到。
 *  3) 门店比一比：同城 / 同业态 / 规模相近三组可比门店，现算营收、
 *     健康、每座营收、评分的名次与跟中间那家的差距。
 *  4) 海外板块（遗留收尾）：海外首店开业后在经营总览里单独列一
 *     块——在营家数、最近逐日净额、开业以来累计盈亏。只读现算
 *     （overseasOverview 只读口 + 已关店留档），不落键；海外店
 *     不算进国内门店总数与各店营收，钱只按人民币净额进出公司
 *     现金，单独列免得一笔钱算两遍。没开过海外店整块不显示，
 *     开局样子照旧。
 *  5) 食安与口碑读数（遗留收尾）：dbRiskReadings() 只读窥视真实
 *     字段——食安星级在 GAME.state.kitchen.v248.stars[店id].stars
 *     （公示档案，满分 5；还没公示时退回门店健康/评分并如实标
 *     明是哪一种），口碑在 GAME.state.customers.rep[店id][客层]
 *     （每店每层一个数），供应商只窥视 kitchen.suppliers 名册、
 *     对手只窥视 rivals 的 brands/stores 家数。读不到一律 null
 *     （调用方标暂无），不编数；窥视不触发各域懒种子、不落键。
 *     风险地图那边的守卫读取按同一字段路径修正（补丁说明见
 *     文件末尾接线说明第 4 条）。
 * 6) 异动派人盯着改（v2.82）：「最近账目哪里不对劲」此前只报数。
 *     坏异动（开支涨 / 收入跌；房租、税费、利息、置办家当是定数或
 *     一次性置办，派不了）可亲手派人盯一周，真花钱；一周后按真实
 *     账本复算这项有没有往平日回落：回落过半，店里活儿顺了，店员
 *     满意度 +1（封顶 98）；回落一截不动；没改出样子白忙一周，
 *     满意度 -1（下限 5）；账没记够不乱判。满意度再进既有来客与
 *     留人那条链，这里不另算钱、不另补营收——回落少花的钱已经在
 *     账里，不再补一笔，防双计。不派零副作用，预检只读不落键，
 *     现金不够整笔拒绝；同项同时只派一趟、全公司至多两趟、结完
 *     21 天内不再派同一项。跟进账挂 databoard.follow，日界推进走
 *     dbAnomFollowTick(day)（sim.js 日界挂载），跳天与逐日一致。
 * 界面文案只写游戏世界里的事（营收、账目、门店），不写系统怎么算。
 * 加载位置建议：store.js 之后、hq.js 之前或之后均可（只依赖 GAME 与
 * 各域的只读状态，全部 typeof 守卫）；build-twin 拼接区块由集成组添加。
 */

var DB_LAYOUT_DEFAULT = ['cash', 'revToday', 'storeCount', 'avgHealth', 'pendingAppr', 'cashDays'];
var DB_LAYOUT_MAX = 12;
/* 异动门槛：跟此前日均比涨跌 ≥20% 且金额 ≥¥2,000 才报，免得小钱也嚷嚷；
 * 此前日均是 0、当天冒出 ≥¥5,000 的，单独报「新出现」。 */
var DB_ANOM_PCT = 20;
var DB_ANOM_MIN_C = 200000;
var DB_ANOM_NEW_C = 500000;

function _dbState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _dbDay() { var st = _dbState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
/* 上屏日子写年月日，同全游戏口径；日期函数不在场时按开局日子现算。 */
function _dbDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _dbNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _dbPlainObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _dbMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _dbMoneyC(c) { return c == null ? '暂无' : _dbMoney(c / 100); }
function _dbEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _dbStores() {
  var st = _dbState();
  var l = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : [];
  return l.filter(function (s) { return s && typeof s === 'object'; });
}
function _dbStoreName(s) { return (s && s.name) ? String(s.name) : '未命名门店'; }
/* journalDaily 里有记录的日子（升序）；账本没接管时是空对象，如实返回 []。 */
function _dbJournalDays() {
  var st = _dbState();
  var jd = (st && st.money && st.money.journalDaily && typeof st.money.journalDaily === 'object') ? st.money.journalDaily : {};
  return Object.keys(jd).map(function (k) { return +k; }).filter(function (d) { return isFinite(d) && jd[d] && jd[d].byAcct; }).sort(function (a, b) { return a - b; });
}
function _dbAcctC(day, acct, dir) {
  var st = _dbState();
  var jd = (st && st.money && st.money.journalDaily) ? st.money.journalDaily[day] : null;
  var ba = (jd && jd.byAcct) ? jd.byAcct[acct] : null;
  if (!ba) return 0;
  return _dbNum(ba[dir]) || 0;
}
/* 异动判定专用读数（v2.85 A6）：派人盯一周的费用记在其他开支
 * 里，账本总额照旧，但判定异动时把这笔自家派人的钱剔掉，免得
 * 一次真异动自造一桩其他开支异动、再派一趟白拿满意度。逐笔
 * 账里按 bizRef 认这笔钱；认不到（旧账淘汰）就按原数读。 */
function _dbAcctCAnom(day, acct, dir) {
  var v = _dbAcctC(day, acct, dir);
  if (acct !== 'misc' || dir !== 'outC' || v <= 0) return v;
  var st = _dbState();
  var journal = (st && st.money && Array.isArray(st.money.journal)) ? st.money.journal : [];
  var followC = 0;
  journal.forEach(function (e) {
    if (e && e.day === day && e.acct === 'misc' && e.amountC < 0 &&
        e.bizRef && e.bizRef.type === 'databoard-follow') followC += -e.amountC;
  });
  return Math.max(0, v - followC);
}
function _dbMedian(arr) {
  if (!arr.length) return null;
  var a = arr.slice().sort(function (x, y) { return x - y; });
  var m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/* ---------------- 可挑的数（只读现算；value=null 表示暂无） ---------------- */
var DB_METRICS = [
  { id: 'cash', label: '公司现金', read: function () {
      var st = _dbState(); var v = st && st.money ? _dbNum(st.money.cash) : null;
      return { value: v, text: _dbMoney(v), note: v == null ? '暂无' : (v < 0 ? '现金已经见负，先想办法回款' : '账上能动的钱') };
    } },
  { id: 'loan', label: '贷款余额', read: function () {
      var st = _dbState(); var v = st && st.money ? _dbNum(st.money.loan) : null;
      return { value: v, text: _dbMoney(v), note: v == null ? '暂无' : (v > 0 ? '还欠银行的钱' : '没有欠款') };
    } },
  { id: 'revToday', label: '有档案门店今日营收', read: function () {
      var l = _dbStores().filter(function (s) { return _dbNum(s.revenue) != null; });
      if (!l.length) return { value: null, text: '暂无', note: '还没有门店报上来今日营收' };
      var v = l.reduce(function (n, s) { return n + s.revenue; }, 0);
      var top = l.slice().sort(function (a, b) { return b.revenue - a.revenue; })[0];
      return { value: v, text: _dbMoney(v), note: '按 ' + l.length + ' 家有档案的门店合计 · 最高 ' + _dbStoreName(top) + ' ' + _dbMoney(top.revenue) };
    } },
  { id: 'profitToday', label: '有档案门店今日利润', read: function () {
      var l = _dbStores().filter(function (s) { return _dbNum(s.profit) != null; });
      if (!l.length) return { value: null, text: '暂无', note: '还没有门店报上来今日利润' };
      var v = l.reduce(function (n, s) { return n + s.profit; }, 0);
      var neg = l.filter(function (s) { return s.profit < 0; }).length;
      return { value: v, text: _dbMoney(v), note: '按 ' + l.length + ' 家有档案的门店合计' + (neg ? ' · ' + neg + ' 家今天在亏' : ' · 今天没有亏钱的店') };
    } },
  { id: 'rev7', label: '全国门店营收近几日日均', read: function () {
      var days = _dbJournalDays().slice(-7);
      if (!days.length) return { value: null, text: '暂无', note: '账目还没记下门店营收' };
      var sum = days.reduce(function (n, d) { return n + _dbAcctC(d, 'rev_store', 'inC'); }, 0);
      var v = Math.round(sum / days.length / 100);
      return { value: v, text: _dbMoney(v), note: '最近 ' + days.length + ' 天账目平均' };
    } },
  { id: 'cashDays', label: '现金能撑几天', read: function () {
      var days = _dbJournalDays().slice(-7);
      if (days.length < 2) return { value: null, text: '暂无', note: '账目记录还不够，看不出每天进出多少' };
      var st = _dbState(); var cash = st && st.money ? _dbNum(st.money.cash) : null;
      if (cash == null) return { value: null, text: '暂无', note: '暂无' };
      var netC = days.reduce(function (n, d) {
        var jd = st.money.journalDaily[d];
        return n + ((_dbNum(jd.outC) || 0) - (_dbNum(jd.inC) || 0));
      }, 0);
      var burnYuan = netC / days.length / 100;
      if (burnYuan <= 0) return { value: null, text: '现金在涨', note: '最近 ' + days.length + ' 天进的比出的多，日均净进 ' + _dbMoney(-burnYuan) };
      var v = Math.floor(cash / burnYuan);
      return { value: v, text: v + ' 天', note: '按最近 ' + days.length + ' 天日均净出 ' + _dbMoney(burnYuan) + ' 估算' };
    } },
  { id: 'storeCount', label: '全国门店总数', read: function () {
      var st = _dbState(); var v = st && st.stores ? _dbNum(st.stores.total) : null;
      if (v == null) return { value: null, text: '暂无', note: '暂无' };
      return { value: v, text: v + ' 家', note: '其中 ' + _dbStores().length + ' 家有详细档案' };
    } },
  { id: 'avgHealth', label: '有档案门店平均健康', read: function () {
      var l = _dbStores().filter(function (s) { return _dbNum(s.health) != null; });
      if (!l.length) return { value: null, text: '暂无', note: '还没有门店健康记录' };
      var v = Math.round(l.reduce(function (n, s) { return n + s.health; }, 0) / l.length);
      var worst = l.slice().sort(function (a, b) { return a.health - b.health; })[0];
      var sick = l.filter(function (s) { return s.health < 70; }).length;
      return { value: v, text: v + ' 分', note: '最差 ' + _dbStoreName(worst) + ' ' + worst.health + ' 分' + (sick ? ' · ' + sick + ' 家低于 70 分' : ' · 没有低于 70 分的店') };
    } },
  { id: 'staffHQ', label: '总部在职人数', read: function () {
      var st = _dbState();
      var l = (st && st.employees && Array.isArray(st.employees.list)) ? st.employees.list : null;
      if (!l) return { value: null, text: '暂无', note: '花名册还没建起来' };
      return { value: l.length, text: l.length + ' 人', note: '花名册上的人数' };
    } },
  { id: 'pendingAppr', label: '待审批事项', read: function () {
      var v = null;
      try { if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.pendingApprCount === 'function') v = _dbNum(GAME.sel.pendingApprCount()); } catch (e) {}
      if (v == null) return { value: null, text: '暂无', note: '暂无' };
      return { value: v, text: v + ' 件', note: v ? '等着拍板的事' : '没有积压的审批' };
    } },
  { id: 'lowStock', label: '库存告警', read: function () {
      var st = _dbState();
      var items = (st && st.inventory && Array.isArray(st.inventory.items)) ? st.inventory.items : null;
      if (!items) return { value: null, text: '暂无', note: '库存账还没建起来' };
      var low = items.filter(function (it) { return it && (_dbNum(it[3]) != null) && it[3] < 2; });
      return { value: low.length, text: low.length + ' 样', note: low.length ? ('快见底：' + low.slice(0, 3).map(function (it) { return String(it[0] || '未命名'); }).join('、')) : '库存都还够用' };
    } },
  { id: 'deptOver', label: '预算花超的部门', read: function () {
      var st = _dbState();
      var ds = (st && st.depts && Array.isArray(st.depts.list)) ? st.depts.list : [];
      var withUsed = ds.filter(function (d) { return d && _dbNum(d.used) != null; });
      if (!withUsed.length) return { value: null, text: '暂无', note: '各部门预算消耗还没记录' };
      var over = withUsed.filter(function (d) { return d.used > 100; });
      return { value: over.length, text: over.length + ' 个', note: over.length ? over.slice(0, 3).map(function (d) { return (d.name || d.id) + ' 花了 ' + Math.round(d.used) + '%'; }).join('、') : '没有部门花超预算' };
    } },
  { id: 'delivToday', label: '今日配送单量', read: function () {
      var st = _dbState();
      var d = (st && st.delivery && st.delivery.stats) ? st.delivery.stats : null;
      if (!d || _dbNum(d.todayDeliv) == null) return { value: null, text: '暂无', note: '配送还没开张或今天还没单' };
      return { value: d.todayDeliv, text: d.todayDeliv + ' 单', note: '其中准时 ' + (_dbNum(d.todayOnTime) || 0) + ' 单' + ((_dbNum(d.todayTimeout) || 0) ? ' · 超时 ' + d.todayTimeout + ' 单' : '') };
    } },
  { id: 'repurchase', label: '回头客占比', read: function () {
      var st = _dbState();
      var d = (st && st.delivery && st.delivery.stats) ? st.delivery.stats : null;
      if (!d || _dbNum(d.repurchase) == null) return { value: null, text: '暂无', note: '还没有回头客的记录' };
      return { value: d.repurchase, text: Math.round(d.repurchase) + '%', note: '买过又回来买的客人占比' };
    } }
];
function dbMetricDef(id) {
  for (var i = 0; i < DB_METRICS.length; i++) if (DB_METRICS[i].id === id) return DB_METRICS[i];
  return null;
}
function dbMetricRead(id) {
  var def = dbMetricDef(id);
  if (!def) return null;
  var r;
  try { r = def.read() || {}; } catch (e) { r = {}; }
  return { id: id, label: def.label, value: (r.value == null ? null : r.value), text: r.text || '暂无', note: r.note || '' };
}

/* ---------------- 布局：没挑过走默认、读不落键；挑过才存 ---------------- */
function _dbCleanLayout(ids) {
  if (!Array.isArray(ids)) return null;
  var seen = {}, out = [];
  ids.forEach(function (id) {
    if (typeof id === 'string' && dbMetricDef(id) && !seen[id] && out.length < DB_LAYOUT_MAX) { seen[id] = 1; out.push(id); }
  });
  return out.length ? out : null;
}
function dbLayout() {
  var st = _dbState();
  var saved = (st && _dbPlainObj(st.databoard)) ? _dbCleanLayout(st.databoard.layout) : null;
  return { ids: saved || DB_LAYOUT_DEFAULT.slice(), custom: !!saved };
}
function dbSetLayout(ids) {
  var clean = _dbCleanLayout(ids);
  if (!clean) return { ok: false, reason: '至少留一个想看的数。' };
  var st = _dbState();
  if (!st) return { ok: false, reason: '眼下存不下，稍后再试。' };
  if (!_dbPlainObj(st.databoard)) st.databoard = {}; /* v2.85 S1 数组形不挂字段，序列化不丢 */
  st.databoard.layout = clean;
  st.databoard.savedDay = _dbDay();
  try { if (GAME._bump) GAME._bump(); } catch (e) {}
  return { ok: true, ids: clean.slice() };
}
function dbToggleMetric(id) {
  if (!dbMetricDef(id)) return { ok: false, reason: '没有这个数。' };
  var cur = dbLayout().ids.slice();
  var i = cur.indexOf(id);
  if (i >= 0) {
    if (cur.length <= 1) return { ok: false, reason: '至少留一个想看的数。' };
    cur.splice(i, 1);
  } else {
    if (cur.length >= DB_LAYOUT_MAX) return { ok: false, reason: '一屏最多放 ' + DB_LAYOUT_MAX + ' 个，先拿掉一个再加。' };
    cur.push(id);
  }
  return dbSetLayout(cur);
}
function dbMoveMetric(id, dir) {
  var cur = dbLayout().ids.slice();
  var i = cur.indexOf(id);
  var j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= cur.length) return { ok: false, reason: '已经挪到头了。' };
  var t = cur[i]; cur[i] = cur[j]; cur[j] = t;
  return dbSetLayout(cur);
}
function dbResetLayout() {
  var st = _dbState();
  if (st && _dbPlainObj(st.databoard)) {
    delete st.databoard.layout;
    /* 只清布局：异动跟进账（follow）不是布局，恢复默认排法不误删。 */
    if (st.databoard.benchStoreId == null && st.databoard.follow == null) delete st.databoard;
    try { if (GAME._bump) GAME._bump(); } catch (e) {}
  }
  return { ok: true, ids: DB_LAYOUT_DEFAULT.slice() };
}
function dbSetBenchStore(id) {
  var st = _dbState();
  if (!st) return { ok: false, reason: '眼下存不下，稍后再试。' };
  var found = _dbStores().some(function (s) { return String(s.id) === String(id); });
  if (!found) return { ok: false, reason: '没有这家门店。' };
  if (!_dbPlainObj(st.databoard)) st.databoard = {}; /* v2.85 S1 数组形不挂字段，序列化不丢 */
  st.databoard.benchStoreId = id;
  st.databoard.savedDay = _dbDay();
  try { if (GAME._bump) GAME._bump(); } catch (e) {}
  return { ok: true, storeId: id };
}
/* 读档后自愈：残缺/过期字段清掉，合法布局原样保留；没这个键什么都不做。 */
function dbRestore() {
  var st = _dbState();
  if (!st || !st.databoard) return false;
  if (typeof st.databoard !== 'object' || Array.isArray(st.databoard)) { delete st.databoard; return true; }
  var clean = _dbCleanLayout(st.databoard.layout);
  if (clean) st.databoard.layout = clean; else delete st.databoard.layout;
  if (st.databoard.benchStoreId != null &&
      !_dbStores().some(function (s) { return String(s.id) === String(st.databoard.benchStoreId); })) {
    delete st.databoard.benchStoreId;
  }
  /* v2.82 异动跟进账清洗（坏数封顶、假异动丢弃）；清洗后空了就删键，
   * 只剩跟进账时整键保留，布局没挑过照样走默认排法。 */
  if (st.databoard.follow != null) {
    var cleanFollow = _dbCleanFollow(st.databoard.follow);
    if (cleanFollow) st.databoard.follow = cleanFollow; else delete st.databoard.follow;
  }
  if (st.databoard.layout == null && st.databoard.benchStoreId == null &&
      st.databoard.follow == null) delete st.databoard;
  return true;
}
function dbBoard() {
  var lay = dbLayout();
  return {
    custom: lay.custom,
    cards: lay.ids.map(dbMetricRead),
    catalog: DB_METRICS.map(function (m) { return { id: m.id, label: m.label, on: lay.ids.indexOf(m.id) >= 0 }; })
  };
}

/* ---------------- 异动说明：最近一天账 vs 此前日均 + 依据数字 ---------------- */
var DB_ACCT_LABELS = [
  { acct: 'rev_store', dir: 'inC', label: '门店营收', income: true },
  { acct: 'rev_dlv', dir: 'inC', label: '配送收入', income: true },
  { acct: 'food', dir: 'outC', label: '食材开支', income: false },
  { acct: 'labor', dir: 'outC', label: '人工开支', income: false },
  { acct: 'rent', dir: 'outC', label: '房租开支', income: false },
  { acct: 'util', dir: 'outC', label: '水电燃气', income: false },
  { acct: 'tax', dir: 'outC', label: '税费', income: false },
  { acct: 'refund', dir: 'outC', label: '退款', income: false },
  { acct: 'interest', dir: 'outC', label: '利息', income: false },
  { acct: 'capex', dir: 'outC', label: '置办家当', income: false },
  { acct: 'misc', dir: 'outC', label: '其他开支', income: false }
];
function _dbAnomReasons(def, latestDay, priorDays, deltaC, revDeltaPct) {
  var st = _dbState();
  var reasons = [];
  var stores = _dbStores();
  if (def.income && deltaC < 0) {
    var sick = stores.filter(function (s) { return _dbNum(s.health) != null && s.health < 70; });
    if (sick.length) reasons.push('有 ' + sick.length + ' 家店健康低于 70 分（' +
      sick.slice(0, 3).map(function (s) { return _dbStoreName(s) + ' ' + s.health + ' 分'; }).join('、') + '），客人进门先打折扣');
    var pressure = (st && st.rivals && st.rivals.pressure && typeof st.rivals.pressure === 'object') ? st.rivals.pressure : null;
    if (pressure) {
      var pressed = Object.keys(pressure).filter(function (k) {
        var p = pressure[k]; return p && _dbNum(p.factor) != null && p.factor < 0.95;
      });
      if (pressed.length) {
        var worstK = pressed.sort(function (a, b) { return pressure[a].factor - pressure[b].factor; })[0];
        var worstStore = stores.filter(function (s) { return String(s.id) === String(worstK); })[0];
        reasons.push('有 ' + pressed.length + ' 家店被对手贴身抢客' +
          (worstStore ? '，最重的是' + _dbStoreName(worstStore) : '') +
          '，那一带客人被分走约 ' + Math.round((1 - pressure[worstK].factor) * 100) + '%');
      }
    }
    var crisis = (st && st.crisis && Array.isArray(st.crisis.active)) ? st.crisis.active : [];
    if (crisis.length) reasons.push('眼下还有 ' + crisis.length + ' 桩风波没平息，多少压着生意');
  }
  if (def.acct === 'food') {
    var revLatest = _dbAcctC(latestDay, 'rev_store', 'inC');
    var revAvg = priorDays.length ? priorDays.reduce(function (n, d) { return n + _dbAcctC(d, 'rev_store', 'inC'); }, 0) / priorDays.length : 0;
    var foodLatest = _dbAcctC(latestDay, 'food', 'outC');
    var foodAvg = priorDays.length ? priorDays.reduce(function (n, d) { return n + _dbAcctC(d, 'food', 'outC'); }, 0) / priorDays.length : 0;
    if (revLatest > 0 && revAvg > 0) {
      reasons.push('食材占营收从平日约 ' + Math.round(foodAvg / revAvg * 100) + '% 变到 ' +
        Math.round(foodLatest / revLatest * 100) + '%');
    }
  }
  if (def.acct === 'labor') {
    var emp = (st && st.employees && Array.isArray(st.employees.list)) ? st.employees.list : null;
    if (emp) reasons.push('花名册上现在 ' + emp.length + ' 人，人工跟着人数走');
  }
  if (!def.income && deltaC > 0 && revDeltaPct != null && revDeltaPct >= 10) {
    reasons.push('同一天门店营收也涨了约 ' + Math.round(revDeltaPct) + '%，像是跟着生意一起涨的');
  }
  if (def.income && deltaC > 0) {
    var healthy = stores.filter(function (s) { return _dbNum(s.health) != null && s.health >= 85; });
    if (healthy.length) reasons.push('有 ' + healthy.length + ' 家店健康在 85 分以上，店面状态撑得住客人');
  }
  if (!reasons.length) reasons.push('暂未找到明确原因，先看各家门店当天的情形再定');
  return reasons;
}
function dbAnomalies() {
  var days = _dbJournalDays();
  var out = { ready: false, note: '', day: null, priorDays: 0, account: [], stores: [] };
  /* 门店异动不依赖账本：同城中间那家比一比 + 健康告警 */
  var stores = _dbStores();
  var byCity = {};
  stores.forEach(function (s) { if (s.city && _dbNum(s.revenue) != null) (byCity[s.city] = byCity[s.city] || []).push(s); });
  Object.keys(byCity).forEach(function (city) {
    var l = byCity[city];
    if (l.length < 3) return;
    var med = _dbMedian(l.map(function (s) { return s.revenue; }));
    if (!med || med <= 0) return;
    l.forEach(function (s) {
      if (s.revenue < med * 0.6) {
        out.stores.push({ storeId: s.id, name: _dbStoreName(s), city: city,
          text: _dbStoreName(s) + '今日营收 ' + _dbMoney(s.revenue) + '，只有' + city +
            '同行中间那家（' + _dbMoney(med) + '）的 ' + Math.round(s.revenue / med * 100) + '%' +
            ((_dbNum(s.health) != null && s.health < 70) ? '；这家店健康只有 ' + s.health + ' 分' : '') +
            (s.mgr ? '；店长是' + s.mgr : '') });
      }
    });
  });
  stores.forEach(function (s) {
    if (_dbNum(s.health) != null && s.health < 60) {
      out.stores.push({ storeId: s.id, name: _dbStoreName(s), city: s.city || '',
        text: _dbStoreName(s) + '健康只剩 ' + s.health + ' 分，再拖下去客人要跑' + (s.mgr ? '；店长是' + s.mgr : '') });
    }
  });
  if (days.length < 4) {
    out.note = '账目才记了 ' + days.length + ' 天，还看不出哪天不对劲；记满 4 天再来看。';
    return out;
  }
  var latestDay = days[days.length - 1];
  var priorDays = days.slice(Math.max(0, days.length - 1 - 7), days.length - 1);
  out.ready = true; out.day = latestDay; out.priorDays = priorDays.length;
  var revLatest = _dbAcctC(latestDay, 'rev_store', 'inC');
  var revAvg = priorDays.reduce(function (n, d) { return n + _dbAcctC(d, 'rev_store', 'inC'); }, 0) / priorDays.length;
  var revDeltaPct = revAvg > 0 ? (revLatest - revAvg) / revAvg * 100 : null;
  DB_ACCT_LABELS.forEach(function (def) {
    var latestC = _dbAcctCAnom(latestDay, def.acct, def.dir);
    var avgC = priorDays.reduce(function (n, d) { return n + _dbAcctCAnom(d, def.acct, def.dir); }, 0) / priorDays.length;
    var deltaC = latestC - avgC;
    var isNew = avgC <= 0 && latestC >= DB_ANOM_NEW_C;
    var pct = avgC > 0 ? deltaC / avgC * 100 : null;
    if (!isNew && (pct == null || Math.abs(pct) < DB_ANOM_PCT || Math.abs(deltaC) < DB_ANOM_MIN_C)) return;
    var up = deltaC > 0;
    var verdict = def.label + (isNew ? '平日没有、这天新冒出来 ' + _dbMoneyC(latestC)
      : (up ? '涨了' : '跌了') + '约 ' + Math.abs(Math.round(pct)) + '%：这天 ' + _dbMoneyC(latestC) +
        '，此前 ' + priorDays.length + ' 天日均 ' + _dbMoneyC(Math.round(avgC)) +
        '，差了 ' + _dbMoneyC(Math.abs(Math.round(deltaC))));
    out.account.push({
      acct: def.acct, label: def.label, income: def.income, day: latestDay,
      latestC: latestC, avgC: Math.round(avgC), deltaC: Math.round(deltaC),
      deltaPct: pct == null ? null : Math.round(pct), isNew: isNew,
      good: def.income ? up : !up, verdict: verdict,
      reasons: _dbAnomReasons(def, latestDay, priorDays, deltaC, revDeltaPct)
    });
  });
  out.account.sort(function (a, b) { return Math.abs(b.deltaC) - Math.abs(a.deltaC); });
  out.note = out.account.length ? '' : '最近一天的账跟此前日均比，没有涨跌特别大的项。';
  return out;
}

/* ---------------- 异动派人盯着改（v2.82） ----------------
 * 派得动的只有坏异动里能靠人盯回来的几项：收入跌、食材 / 人工 /
 * 水电燃气 / 退款 / 其他开支涨。房租、税费、利息是定数，置办家当
 * 是一次性置办，派人盯也盯不回来，界面上就不摆这个钮。 */
var DB_ANOM_FOLLOW_PARAMS = {
  days: 7,                 // 盯一周，第 7 天到期复算
  waitDays: 14,            // 账没记够最多等到开始后 14 天
  minRecordedDays: 3,      // 一周里至少记了 3 天账才判
  baseCost: 4000,          // 派人一周起步价
  costRate: 0.05,          // 再按多出 / 少了的那截加 5%
  costCap: 12000,          // 一趟至多这个数
  maxActive: 2,            // 全公司同时至多两趟
  cooldownDays: 21,        // 结完 21 天内不再派同一项
  goodShare: 0.5,          // 回落过半算改出样子
  partialShare: 0.25,      // 回落四分之一到一半算改了一点
  satUp: 1, satDown: -1, satMin: 5, satMax: 98,
  historyCap: 12,
  accts: ['rev_store', 'rev_dlv', 'food', 'labor', 'util', 'refund', 'misc']
};
function _dbFollowPeek() {
  var st = _dbState();
  var f = (st && _dbPlainObj(st.databoard)) ? st.databoard.follow : null;
  return (f && typeof f === 'object' && !Array.isArray(f)) ? f : null;
}
function _dbFollowCost(excessC) {
  var P = DB_ANOM_FOLLOW_PARAMS;
  var raw = P.baseCost + Math.abs(excessC) / 100 * P.costRate;
  return Math.min(P.costCap, Math.round(raw / 100) * 100);
}
function _dbFollowLabel(acct) {
  for (var i = 0; i < DB_ACCT_LABELS.length; i++) {
    if (DB_ACCT_LABELS[i].acct === acct) return DB_ACCT_LABELS[i];
  }
  return null;
}
/* 清洗一份跟进账（旧档 / 改坏的数）：只认派得动的项，金额与日子
 * 按规矩复算封顶，假异动与坏记录丢弃；清洗后什么都不剩返回 null。
 * v2.85 B3 开始日/结账日在将来（串档）整条丢弃，不永久占名额、
 * 不永久冷却；B6 先截最近若干条再清洗、只遍历派得动的项，
 * 超长坏账不全量建对象（20 万条曾卡 1.8 秒）。 */
function _dbCleanFollow(raw) {
  var P = DB_ANOM_FOLLOW_PARAMS;
  if (!_dbPlainObj(raw)) return null;
  var today = _dbDay();
  var amtCapC = 1e14; /* 与现金封顶同口径：¥1e12 折成分 */
  var out = { seq: 0, active: {}, history: [], lastSettle: {} };
  if (_dbNum(raw.seq) != null && raw.seq > 0) out.seq = Math.min(1000000, Math.floor(raw.seq));
  var act = _dbPlainObj(raw.active) ? raw.active : {};
  P.accts.forEach(function (acct) {
    if (Object.keys(out.active).length >= P.maxActive) return;
    var r = act[acct], def = _dbFollowLabel(acct);
    if (!_dbPlainObj(r) || !def) return;
    var startDay = _dbNum(r.startDay), baseC = _dbNum(r.baselineAvgC);
    var anomC = _dbNum(r.anomalyC), excessC = _dbNum(r.excessC);
    if (startDay == null || baseC == null || anomC == null || excessC == null) return;
    if (excessC <= 0 || baseC < 0 || anomC < 0) return;
    startDay = Math.floor(startDay);
    if (startDay < 0 || (today > 0 && startDay > today)) return;
    out.active[acct] = {
      id: (typeof r.id === 'string' && r.id) ? r.id.slice(0, 40) : ('dbf-' + acct + '-' + startDay),
      acct: acct, label: def.label, income: !!def.income,
      startDay: startDay, settleDay: startDay + P.days,
      cost: Math.min(P.costCap, Math.max(0, Math.round(_dbNum(r.cost) || _dbFollowCost(excessC)))),
      baselineAvgC: Math.min(amtCapC, Math.round(baseC)),
      anomalyC: Math.min(amtCapC, Math.round(anomC)),
      excessC: Math.min(amtCapC, Math.round(excessC))
    };
  });
  var hist = Array.isArray(raw.history) ? raw.history.slice(-P.historyCap) : [];
  hist.forEach(function (r) {
    if (!_dbPlainObj(r) || P.accts.indexOf(r.acct) < 0) return;
    var hStart = _dbNum(r.startDay), hSettle = _dbNum(r.settleDay);
    if (today > 0 && ((hStart != null && hStart > today) ||
        (hSettle != null && hSettle > today))) return;
    var def = _dbFollowLabel(r.acct);
    var favg = _dbNum(r.followAvgYuan);
    out.history.push({
      acct: r.acct, label: def ? def.label : String(r.label || r.acct).slice(0, 64),
      startDay: hStart == null ? null : Math.max(0, Math.floor(hStart)),
      settleDay: hSettle == null ? null : Math.max(0, Math.floor(hSettle)),
      cost: Math.min(P.costCap, Math.max(0, Math.round(_dbNum(r.cost) || 0))),
      followAvgYuan: favg == null ? null
        : Math.max(-1e12, Math.min(1e12, Math.round(favg))),
      outcome: ['改出样子', '改了一点', '没改出样子', '账没记够'].indexOf(r.outcome) >= 0 ? r.outcome : '没改出样子',
      satDelta: Math.max(-1, Math.min(1, Math.round(_dbNum(r.satDelta) || 0))),
      people: Math.min(1000000, Math.max(0, Math.floor(_dbNum(r.people) || 0)))
    });
  });
  var last = _dbPlainObj(raw.lastSettle) ? raw.lastSettle : {};
  P.accts.forEach(function (acct) {
    var v = _dbNum(last[acct]);
    if (v != null && v >= 0 && (today <= 0 || v <= today)) {
      out.lastSettle[acct] = Math.floor(v);
    }
  });
  if (!Object.keys(out.active).length && !out.history.length &&
      !Object.keys(out.lastSettle).length) return null;
  return out;
}
/* 预检（只读，不落键不动钱）：眼下这项是不是坏异动、派不派得动、
 * 要花多少、哪天复算。anom 可由看板渲染直接传进来，免得重算一遍。 */
function _dbFollowPlanFor(anom, acct) {
  var P = DB_ANOM_FOLLOW_PARAMS;
  var def = _dbFollowLabel(acct);
  if (!def || P.accts.indexOf(acct) < 0) {
    return { ok: false, acct: acct, reason: '这一项派人盯也盯不回来，先看别处。' };
  }
  if (!anom || anom.good) {
    return { ok: false, acct: acct, label: def.label,
      reason: def.label + '眼下没有不对劲的地方，不用派人。' };
  }
  var excessC = def.income ? (anom.avgC - anom.latestC) : (anom.latestC - anom.avgC);
  if (!(excessC > 0)) {
    return { ok: false, acct: acct, label: def.label,
      reason: def.label + '眼下没有不对劲的地方，不用派人。' };
  }
  var today = _dbDay();
  /* 账本停记多日（v2.85 疑似5）：异动是好几天前的旧账了，
   * 眼下这项到底什么样看不出来，不按旧数派人白花钱。 */
  if (_dbNum(anom.day) != null && today - anom.day > 2) {
    return { ok: false, acct: acct, label: def.label,
      reason: '最近一笔账还是' + _dbDateTxt(anom.day) + '的，账停记了好几天，' +
        def.label + '眼下什么样看不出来，等账记上来了再派人。' };
  }
  var f = _dbFollowPeek();
  var active = (f && _dbPlainObj(f.active)) ? f.active : {};
  /* v2.85 B3 开始日在将来的在途记录是串档，不占名额 */
  var activeCount = P.accts.filter(function (k) {
    var rec = active[k];
    return _dbPlainObj(rec) && _dbNum(rec.startDay) != null &&
      rec.startDay >= 0 && rec.startDay <= today;
  }).length;
  if (_dbPlainObj(active[acct]) && _dbNum(active[acct].startDay) != null &&
      active[acct].startDay >= 0 && active[acct].startDay <= today) {
    return { ok: false, acct: acct, label: def.label, active: true,
      reason: def.label + '正有人盯着改，' + _dbDateTxt(active[acct].settleDay) + '复算，先等结果。' };
  }
  if (activeCount >= P.maxActive) {
    return { ok: false, acct: acct, label: def.label,
      reason: '眼下已经派了两趟，人手排满了，先等一趟结完再派。' };
  }
  var lastDay = (f && _dbPlainObj(f.lastSettle)) ? _dbNum(f.lastSettle[acct]) : null;
  if (lastDay != null && lastDay > today) lastDay = null; /* 串档的未来结账日不算冷却 */
  if (lastDay != null && today - lastDay < P.cooldownDays) {
    return { ok: false, acct: acct, label: def.label,
      reason: def.label + '刚盯过一趟，店里先照新法子做着，过 ' +
        (P.cooldownDays - (today - lastDay)) + ' 天再说。' };
  }
  var cost = _dbFollowCost(excessC);
  return {
    ok: true, acct: acct, label: def.label, income: !!def.income,
    cost: cost, days: P.days, settleDay: today + P.days,
    baselineAvgC: anom.avgC, anomalyC: anom.latestC, excessC: excessC,
    note: '派人盯着改一周，花 ' + _dbMoney(cost) + '，' + _dbDateTxt(today + P.days) +
      '拿真实账本复算：' + def.label + '往平日回落过半，店里活儿顺了，店员满意度约涨 1 分；' +
      '没改出样子，这一周算白忙，满意度约跌 1 分。不派也行，账照旧记，不花这笔钱。'
  };
}
function dbAnomFollowPlan(acct) {
  var anom = null;
  var list = dbAnomalies().account;
  for (var i = 0; i < list.length; i++) if (list[i].acct === acct) anom = list[i];
  return _dbFollowPlanFor(anom, acct);
}
/* 亲手派人：先把到期的结了，再按眼下异动复检；现金不够整笔拒绝、
 * 什么都不改（连跟进账的键都不落）。 */
function dbAnomFollowStart(acct) {
  dbAnomFollowTick(_dbDay());
  var plan = dbAnomFollowPlan(acct);
  if (!plan.ok) return plan;
  var st = _dbState();
  var cashNow = (st && st.money) ? (_dbNum(st.money.cash) || 0) : 0;
  if (cashNow < plan.cost) {
    return { ok: false, acct: acct, label: plan.label, cost: plan.cost,
      reason: '账上现金只有 ' + _dbMoney(cashNow) + '，派人盯一周要 ' +
        _dbMoney(plan.cost) + '，先缓一缓。' };
  }
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(plan.cost, '派人盯着改：' + plan.label,
        { acct: 'misc', bizRef: { type: 'databoard-follow', id: acct },
          memo: '派人盯着改一周：' + plan.label }));
  } catch (e) { paid = false; }
  if (!paid) {
    return { ok: false, acct: acct, label: plan.label, cost: plan.cost,
      reason: '账上现金不够，这一趟没派成。' };
  }
  if (!_dbPlainObj(st.databoard)) st.databoard = {}; /* v2.85 S1 数组形不挂字段，序列化不丢 */
  var f = _dbCleanFollow(st.databoard.follow) ||
    { seq: 0, active: {}, history: [], lastSettle: {} };
  f.seq += 1;
  var rec = {
    id: 'dbf-' + f.seq, acct: acct, label: plan.label, income: plan.income,
    startDay: _dbDay(), settleDay: plan.settleDay, cost: plan.cost,
    baselineAvgC: plan.baselineAvgC, anomalyC: plan.anomalyC, excessC: plan.excessC
  };
  f.active[acct] = rec;
  st.databoard.follow = f;
  try { if (GAME._bump) GAME._bump(); } catch (e) {}
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('经营总览', '老板', '派人盯着改' + plan.label + '一周，花了 ' +
        _dbMoney(plan.cost) + '，' + _dbDateTxt(plan.settleDay) + '拿账本复算。', '经营');
    }
  } catch (e) {}
  return { ok: true, acct: acct, label: plan.label, cost: plan.cost,
    settleDay: plan.settleDay, record: rec,
    note: '已经派人盯着改' + plan.label + '，花了 ' + _dbMoney(plan.cost) +
      '。一周后拿真实账本复算，' + plan.label + '往平日回落过半才算改出样子。' };
}
/* 店员满意度统一动一截（只动记了满意度的人，封顶下限同店庆口径）。
 * 这是跟进结果传导到人力那边的唯一一处，不另外动钱。 */
function _dbFollowSatShift(delta) {
  var P = DB_ANOM_FOLLOW_PARAMS;
  var st = _dbState();
  var staff = (st && st.sim2 && st.sim2.emp3 && st.sim2.emp3.staff &&
    typeof st.sim2.emp3.staff === 'object') ? st.sim2.emp3.staff : null;
  if (!staff || !delta) return 0;
  var people = 0;
  Object.keys(staff).forEach(function (storeId) {
    var list = Array.isArray(staff[storeId]) ? staff[storeId] : [];
    list.forEach(function (e) {
      if (e && _dbNum(e.satisfaction) != null) {
        e.satisfaction = Math.max(P.satMin, Math.min(P.satMax,
          Math.round((e.satisfaction + delta) * 10) / 10));
        people += 1;
      }
    });
  });
  return people;
}
/* 日界推进：到期的按开始后一周的真实账本复算，只结一次。
 * 窗口固定为开始后 7 天，跳天直达与逐日推进结果一致；一周里账
 * 记了不到 3 天先等，满 14 天还不够就收尾、不动人。 */
function dbAnomFollowTick(day) {
  var P = DB_ANOM_FOLLOW_PARAMS;
  var f = _dbFollowPeek();
  if (!f || !f.active || typeof f.active !== 'object') return { settled: [] };
  var today = (_dbNum(day) != null) ? Math.floor(day) : _dbDay();
  var settled = [];
  Object.keys(f.active).forEach(function (acct) {
    var rec = f.active[acct];
    if (!rec || today < rec.settleDay) return;
    var def = _dbFollowLabel(acct);
    if (!def) { delete f.active[acct]; return; }
    var recorded = [], sumC = 0;
    for (var d = rec.startDay + 1; d <= rec.startDay + P.days; d++) {
      var jd = _dbState() && _dbState().money && _dbState().money.journalDaily
        ? _dbState().money.journalDaily[d] : null;
      if (jd && jd.byAcct) {
        recorded.push(d);
        sumC += _dbAcctCAnom(d, acct, def.income ? 'inC' : 'outC');
      }
    }
    if (recorded.length < P.minRecordedDays && today < rec.startDay + P.waitDays) return;
    var outcome, satDelta = 0, followAvgC = null;
    if (recorded.length < P.minRecordedDays) {
      outcome = '账没记够';
    } else {
      followAvgC = sumC / recorded.length;
      var excessAfterC = def.income
        ? (rec.baselineAvgC - followAvgC) : (followAvgC - rec.baselineAvgC);
      var share = rec.excessC > 0
        ? (rec.excessC - excessAfterC) / rec.excessC : 0;
      if (share >= P.goodShare) { outcome = '改出样子'; satDelta = P.satUp; }
      else if (share >= P.partialShare) { outcome = '改了一点'; }
      else { outcome = '没改出样子'; satDelta = P.satDown; }
    }
    var people = _dbFollowSatShift(satDelta);
    if (!Array.isArray(f.history)) f.history = [];
    if (!f.lastSettle || typeof f.lastSettle !== 'object') f.lastSettle = {};
    var done = {
      acct: acct, label: def.label, startDay: rec.startDay,
      settleDay: rec.settleDay, cost: rec.cost,
      followAvgYuan: followAvgC == null ? null : Math.round(followAvgC / 100),
      outcome: outcome, satDelta: satDelta, people: people
    };
    f.history.push(done);
    f.history = f.history.slice(-P.historyCap);
    f.lastSettle[acct] = today;
    delete f.active[acct];
    settled.push(done);
    try {
      if (typeof feedAdd === 'function') {
        feedAdd('经营总览', '盯改的人', def.label + '盯了一周，' +
          (outcome === '账没记够' ? '这周账没记够，看不出改没改好，先收尾。'
            : '这周日均 ' + _dbMoney(done.followAvgYuan) + '，' +
              (outcome === '改出样子' ? '往平日回落过半，店里活儿顺了。'
                : outcome === '改了一点' ? '往平日回落了一截，还得接着盯。'
                : '没往平日回落，这一周算白忙。')), '经营');
      }
    } catch (e) {}
  });
  if (settled.length) { try { if (GAME._bump) GAME._bump(); } catch (e) {} }
  return { settled: settled };
}

/* ---------------- 门店比一比：同城 / 同业态 / 规模相近 ---------------- */
function _dbBenchRows(mine, peers) {
  var defs = [
    { key: 'revenue', label: '今日营收', fmt: _dbMoney, get: function (s) { return _dbNum(s.revenue); } },
    { key: 'health', label: '门店健康', fmt: function (v) { return Math.round(v) + ' 分'; }, get: function (s) { return _dbNum(s.health); } },
    { key: 'revPerSeat', label: '每个座位今日营收', fmt: _dbMoney, get: function (s) {
        return (_dbNum(s.revenue) != null && _dbNum(s.seats) > 0) ? s.revenue / s.seats : null; } },
    { key: 'rating', label: '客人评分', fmt: function (v) { return (+v).toFixed(1) + ' 分'; }, get: function (s) { return _dbNum(s.rating); } }
  ];
  return defs.map(function (def) {
    var myV = def.get(mine);
    var peerVs = peers.map(def.get).filter(function (v) { return v != null; });
    if (myV == null || !peerVs.length) {
      return { key: def.key, label: def.label, mine: myV, median: null, rank: null, of: peerVs.length + (myV != null ? 1 : 0),
        gapPct: null, text: def.label + '：' + (myV == null ? '这家店暂无记录' : '可比的店暂无记录') };
    }
    var med = _dbMedian(peerVs);
    var all = peerVs.concat([myV]).sort(function (a, b) { return b - a; });
    var rank = all.indexOf(myV) + 1;
    var gapPct = med > 0 ? Math.round((myV - med) / med * 100) : null;
    return { key: def.key, label: def.label, mine: myV, median: med, rank: rank, of: all.length, gapPct: gapPct,
      text: def.label + ' ' + def.fmt(myV) + '，排第 ' + rank + ' / ' + all.length +
        '；中间那家 ' + def.fmt(med) + (gapPct == null ? '' : gapPct === 0 ? '，跟中间那家打平' :
        gapPct > 0 ? '，比中间那家高 ' + gapPct + '%' : '，比中间那家低 ' + Math.abs(gapPct) + '%') };
  });
}
function dbBenchmark(storeId) {
  var stores = _dbStores();
  var mine = null;
  if (storeId != null) mine = stores.filter(function (s) { return String(s.id) === String(storeId); })[0] || null;
  if (!mine) {
    var st = _dbState();
    var savedId = (st && st.databoard && typeof st.databoard === 'object') ? st.databoard.benchStoreId : null;
    if (savedId != null) mine = stores.filter(function (s) { return String(s.id) === String(savedId); })[0] || null;
  }
  if (!mine) mine = stores[0] || null;
  if (!mine) return { ready: false, note: '还没有门店档案，没法比。', store: null, groups: [] };
  var others = stores.filter(function (s) { return s !== mine; });
  function sizeOf(s) { return _dbNum(s.area) > 0 ? s.area : (_dbNum(s.staff) > 0 ? s.staff * 15 : null); }
  var mySize = sizeOf(mine);
  var groupDefs = [
    { key: 'city', label: mine.city ? ('同在' + mine.city + '的店') : '同城的店',
      peers: mine.city ? others.filter(function (s) { return s.city === mine.city; }) : [] },
    { key: 'kind', label: mine.kind ? ('同做' + mine.kind + '的店') : '同业态的店',
      peers: mine.kind ? others.filter(function (s) { return s.kind === mine.kind; }) : [] },
    { key: 'size', label: '规模相近的店',
      peers: mySize ? others.filter(function (s) { var z = sizeOf(s); return z != null && z >= mySize * 0.6 && z <= mySize * 1.6; }) : [] }
  ];
  var groups = groupDefs.map(function (g) {
    if (!g.peers.length) {
      return { key: g.key, label: g.label, peerCount: 0, rows: [],
        note: g.key === 'kind' && !mine.kind ? '这家店还没记业态，暂无可比的店。' :
          g.key === 'size' && !mySize ? '这家店还没记面积和人数，暂无可比的店。' :
          '暂无可比的店。' };
    }
    return { key: g.key, label: g.label, peerCount: g.peers.length, note: '',
      peerNames: g.peers.map(_dbStoreName), rows: _dbBenchRows(mine, g.peers) };
  });
  return { ready: true, note: '', store: { id: mine.id, name: _dbStoreName(mine), city: mine.city || '', kind: mine.kind || '', mgr: mine.mgr || '' }, groups: groups };
}

/* ---------------- 海外板块：只读现算，不与国内门店双计 ---------------- */
/* 已关店留档只在原始状态里（overseasOverview 不外露），只读窥视，
 * 不改、不落键；当前店优先走 overseasOverview 只读口。 */
function _dbOverseasPeek() {
  var st = _dbState();
  return (st && st.overseas && typeof st.overseas === 'object' && !Array.isArray(st.overseas))
    ? st.overseas : null;
}
function _dbOvTotals(s) {
  var t = (s && s.totals && typeof s.totals === 'object') ? s.totals : null;
  if (t && _dbNum(t.days) != null) {
    return { days: t.days || 0, revenueCny: t.revenueCny || 0, costCny: t.costCny || 0,
      netCny: t.netCny || 0, cashDeltaCny: t.cashDeltaCny || 0 };
  }
  var out = { days: 0, revenueCny: 0, costCny: 0, netCny: 0, cashDeltaCny: 0 };
  ((s && Array.isArray(s.ledger)) ? s.ledger : []).forEach(function (e) {
    if (!e || _dbNum(e.netCny) == null) return;
    out.days += 1;
    out.revenueCny += Math.round(+e.revenueCny || 0);
    out.netCny += Math.round(e.netCny);
    out.cashDeltaCny += Math.round(+e.cashDeltaCny || 0);
  });
  out.costCny = out.revenueCny - out.netCny;
  return out;
}
function dbOverseasSummary() {
  var ov = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.overseasOverview === 'function') ov = GAME.sel.overseasOverview();
    else if (typeof overseasOverview === 'function') ov = overseasOverview();
  } catch (e) { ov = null; }
  var raw = _dbOverseasPeek();
  var cur = (ov && ov.store) ? ov.store : ((raw && raw.store) ? raw.store : null);
  var history = (raw && Array.isArray(raw.storeHistory))
    ? raw.storeHistory.filter(function (s) { return s && typeof s === 'object'; }) : [];
  /* 更早关了、整家账已经合起来留底的那几家（v2.75）：
   * 逐家一行关键数与再早合起来的关键数都在留底那一本
   * 里，累计与关掉家数把它们也算进去，不悄悄少算。 */
  var summary = (raw && raw.storeHistorySummary &&
      typeof raw.storeHistorySummary === 'object' &&
      !Array.isArray(raw.storeHistorySummary))
    ? raw.storeHistorySummary : null;
  var summaryEntries = summary && Array.isArray(summary.entries)
    ? summary.entries.filter(function (e) {
        return e && typeof e === 'object'; }) : [];
  var summaryOlder = summary && summary.older &&
      typeof summary.older === 'object' &&
      _dbNum(summary.older.count) > 0 ? summary.older : null;
  var summaryCount = summaryEntries.length +
    (summaryOlder ? Math.floor(summaryOlder.count) : 0);
  if (!cur && !history.length && !summaryCount) {
    /* 没开过海外店：整块不显示，开局零变化。 */
    return { hasStore: false, operatingCount: 0, closedCount: 0, openedCount: 0,
      store: null, recent: [], lastSettledDay: null, lastDayNetCny: null,
      lastDayCashDeltaCny: null, last7NetCny: null, last7CashDeltaCny: null,
      totals: null, debtCny: 0, receivableCny: 0 };
  }
  var totals = { days: 0, revenueCny: 0, costCny: 0, netCny: 0, cashDeltaCny: 0 };
  var debtCny = 0, receivableCny = 0;
  [cur].concat(history).forEach(function (s) {
    if (!s) return;
    var t = _dbOvTotals(s);
    totals.days += t.days; totals.revenueCny += t.revenueCny;
    totals.costCny += t.costCny; totals.netCny += t.netCny;
    totals.cashDeltaCny += t.cashDeltaCny;
    debtCny += Math.max(0, _dbNum(s.debtCny) || 0);
    receivableCny += Math.max(0, _dbNum(s.receivableCny) || 0);
  });
  summaryEntries.forEach(function (e) {
    var t = e.totals && typeof e.totals === 'object' ? e.totals : {};
    totals.days += Math.max(0, _dbNum(t.days) || 0);
    totals.revenueCny += Math.round(_dbNum(t.revenueCny) || 0);
    totals.costCny += Math.round(_dbNum(t.costCny) || 0);
    totals.netCny += Math.round(_dbNum(t.netCny) || 0);
    totals.cashDeltaCny += Math.round(_dbNum(t.cashDeltaCny) || 0);
    debtCny += Math.max(0, _dbNum(e.debtCny) || 0);
    receivableCny += Math.max(0, _dbNum(e.receivableCny) || 0);
  });
  if (summaryOlder) {
    var ot = summaryOlder.totals &&
        typeof summaryOlder.totals === 'object'
      ? summaryOlder.totals : {};
    totals.days += Math.max(0, _dbNum(ot.days) || 0);
    totals.revenueCny += Math.round(_dbNum(ot.revenueCny) || 0);
    totals.costCny += Math.round(_dbNum(ot.costCny) || 0);
    totals.netCny += Math.round(_dbNum(ot.netCny) || 0);
    totals.cashDeltaCny += Math.round(_dbNum(ot.cashDeltaCny) || 0);
    debtCny += Math.max(0, _dbNum(summaryOlder.debtCny) || 0);
    receivableCny +=
      Math.max(0, _dbNum(summaryOlder.receivableCny) || 0);
  }
  var ledger = ((cur && Array.isArray(cur.ledger)) ? cur.ledger : [])
    .filter(function (e) { return e && _dbNum(e.day) != null && _dbNum(e.netCny) != null; })
    .slice().sort(function (a, b) { return a.day - b.day; });
  var recent = ledger.slice(-7).map(function (e) {
    return { day: e.day, kind: e.kind || 'open', netCny: Math.round(e.netCny),
      cashDeltaCny: Math.round(+e.cashDeltaCny || 0),
      revenueCny: Math.round(+e.revenueCny || 0) };
  });
  var last = recent.length ? recent[recent.length - 1] : null;
  var operatingCount = (cur && (cur.status === 'open' || cur.status === 'paused')) ? 1 : 0;
  var closedCount = ((cur && cur.status === 'closed') ? 1 : 0) +
    history.length + summaryCount;
  return {
    hasStore: true,
    operatingCount: operatingCount, closedCount: closedCount,
    openedCount: operatingCount + closedCount,
    store: cur ? {
      marketId: cur.marketId || '', marketName: cur.marketName || cur.marketId || '海外',
      status: cur.status || '', openedDay: _dbNum(cur.openedDay),
      pausedDay: _dbNum(cur.pausedDay), closedDay: _dbNum(cur.closedDay),
      currencyLabel: cur.currencyLabel || ''
    } : null,
    recent: recent,
    lastSettledDay: last ? last.day : null,
    lastDayNetCny: last ? last.netCny : null,
    lastDayCashDeltaCny: last ? last.cashDeltaCny : null,
    last7NetCny: recent.length ? recent.reduce(function (n, e) { return n + e.netCny; }, 0) : null,
    last7CashDeltaCny: recent.length ? recent.reduce(function (n, e) { return n + e.cashDeltaCny; }, 0) : null,
    totals: totals, debtCny: debtCny, receivableCny: receivableCny,
    summaryCount: summaryCount
  };
}
function _dbOverseasHTML() {
  var s = dbOverseasSummary();
  if (!s.hasStore) return '';
  var st = s.store;
  var statusText = !st ? '眼下没有在营的海外店，之前的账留档在下面'
    : st.status === 'open' ? st.marketName + '首店正在营业'
    : st.status === 'paused' ? st.marketName + '首店暂停营业，租金照付'
    : st.marketName + '首店已经关了，账留档在下面';
  var h = '<h4 style="margin-top:14px">海外门店</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '海外店不算进上面的全国门店总数和有档案门店营收，它的钱只按人民币净额进出公司现金，' +
    '这里单独列，免得一笔钱算两遍。</div>';
  h += '<div class="kvR"><span>海外在营门店</span><b>' + s.operatingCount + ' 家</b></div>' +
    '<div class="kvR"><span>' + _dbEsc(statusText) +
    (st && st.openedDay != null ? '（' + _dbDateTxt(st.openedDay) + '开业）' : '') + '</span></div>';
  if (s.lastSettledDay == null) {
    h += '<div class="kvR"><span>逐日净额</span><b>暂无</b></div>' +
      '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      '还没有结算过的日子，明日起逐日记账。</div>';
  } else {
    h += '<div class="kvR"><span>最近结算（' + _dbDateTxt(s.lastSettledDay) + '）净额</span><b>' +
      _dbMoney(s.lastDayNetCny) + '</b></div>' +
      '<div class="kvR"><span>近 ' + s.recent.length + ' 个结算日净额合计</span><b>' +
      _dbMoney(s.last7NetCny) + '</b></div>' +
      s.recent.slice().reverse().map(function (e) {
        return '<div class="kvR"><span>' + _dbDateTxt(e.day) +
          (e.kind === 'paused' ? '（暂停营业）' : '') + '</span><b>' +
          (e.netCny >= 0 ? '赚 ' : '亏 ') + _dbMoney(Math.abs(e.netCny)) +
          ' · 现金' + (e.cashDeltaCny > 0 ? '进了 ' + _dbMoney(e.cashDeltaCny)
            : e.cashDeltaCny < 0 ? '付了 ' + _dbMoney(-e.cashDeltaCny) : '没进没出') +
          '</b></div>';
      }).join('');
  }
  h += '<div class="kvR"><span>开业以来累计（结算 ' + s.totals.days + ' 天）</span><b>净额 ' +
    _dbMoney(s.totals.netCny) + '</b></div>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '营收折人民币一共 ' + _dbMoney(s.totals.revenueCny) + '，各项花费一共 ' +
    _dbMoney(s.totals.costCny) + '，实际进出公司现金 ' + _dbMoney(s.totals.cashDeltaCny) +
    (s.closedCount ? '；关掉的海外店 ' + s.closedCount + ' 家，账也收在累计里' : '') + '。</div>';
  if (s.debtCny > 0) {
    h += '<div class="kvR"><span>海外店还欠着</span><b>' + _dbMoney(s.debtCny) +
      '</b></div><div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      '亏损或关店时现金不够付的部分记在账上，往后盈利先还这笔。</div>';
  }
  if (s.receivableCny > 0) {
    h += '<div class="kvR"><span>盈利还没进到公司现金</span><b>' +
      _dbMoney(s.receivableCny) + '</b></div>';
  }
  return h;
}

/* ---------------- 食安与口碑读数：窥视真实字段，不触发懒种子 ---------------- */
function _dbAvgMin(vals) {
  var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
  return { avg: avg, min: Math.min.apply(null, vals), count: vals.length };
}
function dbRiskReadings() {
  var st = _dbState();
  /* 食安星级真路径：kitchen.v248.stars[店id].stars（公示档案，1–5 星）。
   * 只窥视已有档案，不调 kitchenFoodSafetyStars()——那支会经
   * kitchenState()/kitchenV248Ensure() 把中央厨房域懒种子落键，
   * 只读地图不该顺手改开局样子。星还没公示时退回门店健康/评分，
   * 并在 source 里如实标明读的是哪一种，不拿健康冒充星级。 */
  var foodSafety = null;
  var starsMap = (st && st.kitchen && st.kitchen.v248 &&
    st.kitchen.v248.stars && typeof st.kitchen.v248.stars === 'object')
    ? st.kitchen.v248.stars : null;
  if (starsMap) {
    var starVals = Object.keys(starsMap).map(function (k) {
      var rec = starsMap[k];
      return rec ? _dbNum(rec.stars) : null;
    }).filter(function (v) { return v != null && v >= 1 && v <= 5; });
    if (starVals.length) {
      var sm = _dbAvgMin(starVals);
      foodSafety = { avg: sm.avg, min: sm.min, count: sm.count, scale: 5, source: 'stars' };
    }
  }
  if (!foodSafety) {
    var stores = _dbStores();
    var healthVals = stores.map(function (s) { return _dbNum(s.health); })
      .filter(function (v) { return v != null; });
    if (healthVals.length) {
      var hm = _dbAvgMin(healthVals);
      foodSafety = { avg: hm.avg, min: hm.min, count: hm.count, scale: 100, source: 'health' };
    } else {
      var ratingVals = stores.map(function (s) { return _dbNum(s.rating); })
        .filter(function (v) { return v != null; });
      if (ratingVals.length) {
        var rm = _dbAvgMin(ratingVals);
        foodSafety = { avg: rm.avg, min: rm.min, count: rm.count, scale: 5, source: 'rating' };
      }
    }
  }
  /* 口碑真路径：customers.rep[店id][客层]（office/student/family/
   * tourist，每店每层一个数，约 25–95 分）。customers 还没种子
   * （开局为 null）时如实 null，不调 custState() 触发懒种子。 */
  var reputation = null;
  var cust = (st && st.customers && typeof st.customers === 'object') ? st.customers : null;
  if (cust && cust.rep && typeof cust.rep === 'object') {
    var repVals = [], repStores = 0;
    Object.keys(cust.rep).forEach(function (storeId) {
      var per = cust.rep[storeId], got = 0;
      if (_dbNum(per) != null) { repVals.push(per); got = 1; }
      else if (per && typeof per === 'object') {
        Object.keys(per).forEach(function (seg) {
          if (_dbNum(per[seg]) != null) { repVals.push(per[seg]); got += 1; }
        });
      }
      if (got) repStores += 1;
    });
    if (repVals.length) {
      var pm = _dbAvgMin(repVals);
      reputation = { avg: pm.avg, min: pm.min, count: pm.count, storeCount: repStores,
        scale: pm.avg <= 5 ? 5 : 100, source: 'customers.rep' };
    }
  }
  /* 供应商只窥视已有名册，不调 kitchenState() 摆名册（那会落键）。 */
  var suppliers = null;
  var supList = (st && st.kitchen && Array.isArray(st.kitchen.suppliers))
    ? st.kitchen.suppliers : null;
  if (supList && supList.length) {
    var rels = supList.map(function (x) { return x ? _dbNum(x.rel) : null; })
      .filter(function (v) { return v != null; });
    suppliers = { count: supList.length,
      avgRel: rels.length ? rels.reduce(function (a, b) { return a + b; }, 0) / rels.length : null,
      minRel: rels.length ? Math.min.apply(null, rels) : null };
  }
  var rivals = null;
  var riv = (st && st.rivals && typeof st.rivals === 'object') ? st.rivals : null;
  if (riv) {
    var brands = Array.isArray(riv.brands) ? riv.brands.length : null;
    var rivStores = Array.isArray(riv.stores) ? riv.stores.length : null;
    if (brands != null || rivStores != null) rivals = { brands: brands, stores: rivStores };
  }
  return { day: _dbDay(), foodSafety: foodSafety, reputation: reputation,
    suppliers: suppliers, rivals: rivals };
}

/* ---------------- 界面（集成组挂载：按钮 data-db-* 由宿主页面接线） ---------------- */
function dbBoardHTML() {
  var board = dbBoard();
  var anom = dbAnomalies();
  var bench = dbBenchmark();
  var stores = _dbStores();
  var h = '<div class="miniCard glass" style="margin-top:12px"><h4>经营总览</h4>';
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">' + board.cards.map(function (c) {
    return '<div style="flex:1 1 150px;min-width:140px;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:10px 12px">' +
      '<div style="font-size:12px;color:var(--mut);font-weight:800">' + _dbEsc(c.label) + '</div>' +
      '<div style="font-size:20px;font-weight:900;margin:2px 0">' + _dbEsc(c.text) + '</div>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6">' + _dbEsc(c.note) + '</div></div>';
  }).join('') + '</div>';
  h += _dbOverseasHTML(); /* 没开过海外店返回空串，开局样子照旧 */
  h += '<h4 style="margin-top:14px">想看哪些数，自己挑</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    (board.custom ? '这是你挑的排法，存好了，下次打开还是这样。点一下就能加上或拿掉，带勾的还能用左右箭头挪位置。'
                  : '现在是默认排法。点一下就能加上或拿掉，带勾的还能用左右箭头挪位置，挑好会自动存下。') + '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
    board.catalog.map(function (m) {
      return '<span style="display:inline-flex;gap:2px;align-items:stretch">' +
        '<button class="actBtn' + (m.on ? ' blue' : '') + '" style="min-height:44px" data-db-toggle="' + m.id + '">' +
        (m.on ? '✓ ' : '') + _dbEsc(m.label) + '</button>' +
        (m.on
          ? '<button class="actBtn" style="min-height:44px;padding:0 8px" data-db-move="' + m.id + ':-1" title="往前挪一位">◀</button>' +
            '<button class="actBtn" style="min-height:44px;padding:0 8px" data-db-move="' + m.id + ':1" title="往后挪一位">▶</button>'
          : '') +
        '</span>';
    }).join('') +
    '<button class="actBtn" style="min-height:44px" data-db-reset="1">恢复默认排法</button></div>';
  h += '<h4 style="margin-top:14px">最近账目哪里不对劲</h4>';
  if (!anom.ready) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _dbEsc(anom.note) + '</div>';
  } else if (!anom.account.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _dbEsc(anom.note) + '</div>';
  } else {
    h += anom.account.map(function (a) {
      var row = '<div class="kvR"><span><b style="color:' + (a.good ? '#7BC98F' : '#FF9D9D') + '">' + _dbEsc(a.verdict) + '</b><br>' +
        '<small style="color:var(--mut)">' + a.reasons.map(_dbEsc).join('；') + '</small>';
      /* v2.82 坏异动给动手入口：派人盯着改一周（真花钱、一周后拿
       * 账本复算）；正盯着的明说哪天复算；派不了的只说清原因。 */
      if (!a.good && DB_ANOM_FOLLOW_PARAMS.accts.indexOf(a.acct) >= 0) {
        var plan = _dbFollowPlanFor(a, a.acct);
        if (plan.ok) {
          row += '<br><button class="actBtn" style="min-height:44px;margin-top:6px" data-db-follow="' +
            _dbEsc(a.acct) + '">派人盯着改一周 · 花 ' + _dbMoney(plan.cost) + '</button>' +
            '<br><small style="color:var(--mut)">' + _dbEsc(plan.note) + '</small>';
        } else if (plan.active) {
          row += '<br><small style="color:#F5C86B;font-weight:800">' + _dbEsc(a.label) +
            '正盯着改，' + _dbDateTxt(_dbFollowPeek().active[a.acct].settleDay) +
            '拿账本复算，往平日回落过半才算改出样子。</small>';
        } else {
          row += '<br><small style="color:var(--mut)">' + _dbEsc(plan.reason) + '</small>';
        }
      }
      return row + '</span></div>';
    }).join('');
    var followPeek = _dbFollowPeek();
    var lastDone = (followPeek && Array.isArray(followPeek.history) && followPeek.history.length)
      ? followPeek.history[followPeek.history.length - 1] : null;
    if (lastDone) {
      h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
        '上一趟盯的是' + _dbEsc(lastDone.label) + '，花了 ' + _dbMoney(lastDone.cost) + '，结果：' +
        _dbEsc(lastDone.outcome) +
        (lastDone.followAvgYuan != null ? '（那周日均 ' + _dbMoney(lastDone.followAvgYuan) + '）' : '') +
        (lastDone.satDelta > 0 ? '，店员满意度约涨了 1 分。'
          : lastDone.satDelta < 0 ? '，店员满意度约跌了 1 分。' : '，店员满意度没动。') + '</div>';
    }
  }
  if (anom.stores.length) {
    h += anom.stores.map(function (s) {
      return '<div class="kvR"><span>' + _dbEsc(s.text) + '</span></div>';
    }).join('');
  }
  h += '<h4 style="margin-top:14px">跟同类店比一比</h4>';
  if (!bench.ready) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _dbEsc(bench.note) + '</div>';
  } else {
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + stores.map(function (s) {
      var on = String(s.id) === String(bench.store.id);
      return '<button class="actBtn' + (on ? ' blue' : '') + '" style="min-height:44px" data-db-bench="' + _dbEsc(s.id) + '">' + _dbEsc(_dbStoreName(s)) + '</button>';
    }).join('') + '</div>';
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:6px">' +
      _dbEsc(bench.store.name) + (bench.store.city ? ' · ' + _dbEsc(bench.store.city) : '') +
      (bench.store.kind ? ' · ' + _dbEsc(bench.store.kind) : '') +
      (bench.store.mgr ? ' · 店长' + _dbEsc(bench.store.mgr) : '') + '</div>';
    h += bench.groups.map(function (g) {
      var inner = '<div style="font-weight:900;margin-top:10px">' + _dbEsc(g.label) +
        (g.peerCount ? '（' + g.peerCount + ' 家）' : '') + '</div>';
      if (!g.peerCount) inner += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _dbEsc(g.note) + '</div>';
      else inner += g.rows.map(function (r) {
        return '<div class="kvR"><span>' + _dbEsc(r.text) + '</span></div>';
      }).join('');
      return inner;
    }).join('');
  }
  h += '<div id="dbMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 finance/accounting.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.dbBoard) {
      GAME.sel.dbBoard = dbBoard;
      GAME.sel.dbAnomalies = dbAnomalies;
      GAME.sel.dbBenchmark = dbBenchmark;
    }
    if (GAME.sel && !GAME.sel.dbOverseasSummary) GAME.sel.dbOverseasSummary = dbOverseasSummary;
    if (GAME.sel && !GAME.sel.dbRiskReadings) GAME.sel.dbRiskReadings = dbRiskReadings;
    if (GAME.mut && !GAME.mut.databoard) {
      GAME.mut.databoard = { setLayout: dbSetLayout, toggle: dbToggleMetric, move: dbMoveMetric,
        reset: dbResetLayout, setBenchStore: dbSetBenchStore,
        followPlan: dbAnomFollowPlan, followAnomaly: dbAnomFollowStart };
    } else if (GAME.mut && GAME.mut.databoard && !GAME.mut.databoard.followAnomaly) {
      GAME.mut.databoard.followPlan = dbAnomFollowPlan;
      GAME.mut.databoard.followAnomaly = dbAnomFollowStart;
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/databoard.js，建议放在 store.js 区块之后
 *    （只依赖 GAME；hq.js 前后均可）。本文件无 tick，纯只读现算。
 * 2) save.js 恢复段加一行（同 brands/abtest 手法，format 仍为 1）：
 *      if (g && g.databoard) { try { GAME.state.databoard = _saveClone(g.databoard);
 *        if (typeof dbRestore === 'function') dbRestore(); } catch (e) {} }
 *    不加这一行，布局只在本次打开期间有效，读档会回默认排法（不丢档、不报错）。
 * 3) 界面挂载：CEO 经营总览（hq.js ceohub 分支）或财务页 renderMod 里拼
 *    dbBoardHTML()；宿主页面给 [data-db-toggle] / [data-db-reset] /
 *    [data-db-bench] 接点击，分别调 GAME.mut.databoard.toggle(id) /
 *    .reset() / .setBenchStore(id) 后重渲染本卡片，失败时把 reason 写进 #dbMsg。
 *    海外板块已在 dbBoardHTML() 内（没开过海外店不显示），只读口
 *    GAME.sel.dbOverseasSummary / GAME.sel.dbRiskReadings 已薄注册，
 *    无新状态键、无 tick、存档格式不变。
 * 4) 风险地图字段对齐补丁（交 riskmgmt.js 负责人/集成组，本文件
 *    未改 riskmgmt.js）：现守卫读取与真实字段对不上——
 *    a) _riskFoodSafety() 读门店档案 foodStar/safetyStar/health/
 *       rating，真实食安星级不在门店档案上，在公示档案
 *       GAME.state.kitchen.v248.stars[店id].stars（1–5 星，
 *       GAME.sel.kitchenFoodSafetyStars() 即由此而来）；改法：先
 *       窥视该档案算平均/最低/家数（scale 5，依据文案写「食安
 *       平均 X 星」），档案还没有时退回 health 并在依据里如实写
 *       「门店健康平均 X 分，食安星还没公示」，再退 rating；
 *       都没有标暂无。不要直接调 kitchenFoodSafetyStars()：
 *       它经 kitchenState()/kitchenV248Ensure() 懒种子落键，
 *       只读地图会顺手改开局样子（银行 ESG 那处调用同理留意）。
 *    b) _riskReputation() 递归找 rep/reputation/repScore 数值，
 *       真实口碑是 GAME.state.customers.rep[店id][客层] 嵌套
 *       （office/student/family/tourist），现写法永远读不到、
 *       恒标暂无；改法：遍历 rep 每店每层数值算平均/最低，
 *       count 记读数处数并另记店数，scale 100（开局 customers
 *       为 null、还没种子时如实暂无，不调 custState() 落键）。
 *    c) _riskSuppliers() 名册为空时调 kitchenState() 摆名册，
 *       只读地图会把中央厨房域懒种子落键；改法：只窥视
 *       GAME.state.kitchen.suppliers，没有就标暂无。
 *    上面三处与本文件 dbRiskReadings() 同一读法，可直接照抄
 *    或改调 GAME.sel.dbRiskReadings()（需保证 databoard 先于
 *    风险卡渲染加载；照抄则无加载顺序依赖，推荐照抄）。 */
