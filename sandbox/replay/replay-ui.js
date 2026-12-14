/* ================= 回看 · 界面层（sandbox/replay/replay-ui.js 拼入，务必与源文件同步改） =================
 * 依据：sandbox/SIMV2-STAGE5-SPEC.md §3.5（界面文案）与
 * sandbox/REPLAY-UI-DRAFT.md（界面组草案，文案巡检零违规）。
 *
 * 只做界面：读 REPLAY 投影、拼 HTML 字符串，不算经营数、不写任何状态、不碰模拟。
 * 样式复用现有卡片（miniCard glass / kvR），不新增 CSS、不新增面板与页签。
 * v2.52 容器合并：此前右侧小窗（#replayBox）里又套一张旧日视图卡片，
 * 两套容器并存（逐条过旧时甚至两张卡片上下叠）。现合并为一套——
 * 各视图只拼内层内容（bare），容器只由一处给出：小窗打开时由
 * #replayBox 承托内层，独立调用旧入口（dayHTML/dayListHTML/
 * eventsHTML/chainHTML/openDay/openEvents）时由 _replayUIWrap 包
 * 一张卡片。挑日子、翻天、页签、分类、点开一条事与旧视图信息
 * （总数/各店当天/当天大事）全保留，旧入口照常可达。
 *
 * 界面文案铁律（草案 §0 + SPEC §3.5）：只写游戏世界里的事（发生了什么、谁做的、
 * 有什么影响）。以下词一律不得出现在界面文案里：回放、重演、快照、事件、日志、
 * 状态机、序号、Tier、因果链、模拟、系数、模型、影子双跑、Agent、技能分、疲劳值、
 * 阈值、目标名、效用、派单分数。「回放」是功能内部名，界面上一律写「回看」；
 * 「事件」一律写「事」/「大事」。下文所有引号内的句子都是界面文案原文。
 *
 * 入口（SPEC §3.2）：主入口是财务中心日汇总表每行（点行进当日）+ 表头
 * 「翻看前几天」按钮；次入口是门店详情卡底部「看看这家店前几天」。
 * 入口接线函数：REPLAYUI.openDay(day, storeId)、REPLAYUI.dayListButtonHTML()、
 * REPLAYUI.storeLinkHTML(storeId, day)——集成组在财务页与门店详情页调用，
 * 本文件不改 twin.html。
 *
 * 拼入顺序（见 REPLAY-SPLICE.md）：ledger.js → sim.js → replay.js → replay-ui.js。
 * 拼入时连同文件顶部常量块（种 → 文案映射表）一起带上（AGENTS.md 拼接规矩）。
 */

var REPLAY_UI_READY = false; /* 就绪旗：var，仿 CUST2_READY 教训 */

/* ---- 种 → 文案映射表（SPEC §3.5，顶部集中写，不许散进函数体） ---- */
var REPLAYUI_KIND_TEXT = {
  'cust.pay': '结了账',
  'cust.leave': '等太久走了',
  'cust.queue': '门口排起了队',
  'cust.order': '点了单',
  'cust.review': '客人打了分',
  'emp.escalate': '店长请区域经理来店里看看',
  'emp.plan.completed': '区域经理的改善方案做完了',
  'store.kitchen.slow': '后厨有一单做得慢了',
  'store.pay': '今天的账结清了',
  'cust.daySummary': '今天的汇总',
  'emp.daySummary': '今天的汇总',
};
/* 其余种一律写「店里有动静」（不许把种名原文贴上界面） */
var REPLAYUI_KIND_FALLBACK_TEXT = '店里有动静';

/* ---- 种 → 筛选分类（草案 §4.1：全部 / 买卖 / 人事 / 对手 / 岔子 / 总部） ----
 * 买卖：结账、退款、发工资、交货款、贷款到账、还贷款；
 * 人事：有人入职、有人离职、有人请假、店长请区域经理来店里看看；
 * 对手：对手降价、对手新开店、对手抢走了客人；
 * 岔子：客人给了差评、客人投诉、断货、设备坏了、食安检查；
 * 总部：批了预算、否了申请、新店立项。
 * 未列出的种只在「全部」里出现（不硬归类）。 */
var REPLAYUI_KIND_CAT = {
  'cust.pay': '买卖', 'cust.order': '买卖', 'store.pay': '买卖',
  'fin.payroll': '买卖', 'fin.loan': '买卖', 'fin.refund': '买卖',
  'emp.escalate': '人事', 'emp.plan.completed': '人事', 'emp.plan.escalated': '人事',
  'emp.act': '人事', 'emp.hired': '人事', 'emp.left': '人事',
  'rival.price': '对手', 'rival.open': '对手', 'rival.capture': '对手',
  'cust.leave': '岔子', 'store.kitchen.slow': '岔子', 'store.inv': '岔子',
  'store.health.drop': '岔子', 'crisis.event': '岔子',
  'appr.approved': '总部', 'appr.rejected': '总部', 'expand.start': '总部',
};
var REPLAYUI_CATS = ['全部', '买卖', '人事', '对手', '岔子', '总部'];

/* ---- 日期口径：游戏内日期沿用现有锚点（第 1 天 = 2026-05-04，第 214 天 = 2026-12-03 周四） ---- */
var REPLAYUI_WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
function _replayUIDate(day) {
  try {
    if (typeof gameDate === 'function') return gameDate(day);
  } catch (e) {}
  return new Date(2026, 4, 4 + (day - 1));
}
function _replayUIDateLabel(day) {
  var d = _replayUIDate(day);
  var wd = REPLAYUI_WEEKDAYS[d.getDay()];
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' + wd + '（第 ' + day + ' 天）';
}
function _replayUIShortDate(day) {
  var d = _replayUIDate(day);
  return (d.getMonth() + 1) + '月' + d.getDate() + '日';
}
function _replayUITime(min) {
  var m = (typeof min === 'number' && isFinite(min)) ? min : 0;
  var h = Math.floor(m / 60) % 24;
  var mm = Math.floor(m) % 60;
  return (h < 10 ? '0' + h : '' + h) + ':' + (mm < 10 ? '0' + mm : '' + mm);
}
function _replayUIMoney(cents) {
  if (cents == null) return '—';
  return '¥' + Math.round(cents / 100).toLocaleString('en-US');
}
function _replayUINum(v) {
  if (v == null) return '—';
  return '' + v;
}
function _replayUIEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _replayUIStoreName(storeId) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && Array.isArray(GAME.state.stores.list)) {
      var l = GAME.state.stores.list;
      for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === storeId) return l[i].name || '';
    }
  } catch (e) {}
  return '';
}
function replayUIKindText(kind, payload) {
  var t = REPLAYUI_KIND_TEXT[kind];
  return t || REPLAYUI_KIND_FALLBACK_TEXT;
}
function replayUIKindCat(kind, payload) {
  if (kind === 'cust.review') return (payload && typeof payload.stars === 'number' && payload.stars <= 2) ? '岔子' : null;
  if (kind === 'fin.payroll' || (kind && kind.indexOf('fin.') === 0)) return '买卖';
  if (kind && kind.indexOf('emp.') === 0) return '人事';
  if (kind && (kind.indexOf('rival.') === 0 || kind.indexOf('competition.') === 0)) return '对手';
  if (kind && (kind.indexOf('appr.') === 0 || kind.indexOf('expand.') === 0)) return '总部';
  return REPLAYUI_KIND_CAT[kind] || null;
}
/* 影响：只写当日统计里真有的数（多少钱、多少人、多少单）；没有的数不写 */
function _replayUIImpact(ev) {
  var p = (ev && ev.payload) || null;
  if (!p) return '';
  if (typeof p.amountC === 'number') return _replayUIMoney(p.amountC);
  if (typeof p.stars === 'number') return '打了 ' + p.stars + ' 分';
  if (typeof p.waitMin === 'number') return '等了 ' + p.waitMin + ' 分钟';
  if (typeof p.count === 'number') return p.count + ' 单';
  if (typeof p.orders === 'number') return p.orders + ' 单';
  return '';
}

/* ---- 入口接线（SPEC §3.2）：财务日汇总表头按钮 / 门店详情卡链接 ---- */
function replayUIDayListButtonHTML() {
  return '<button data-replay-open="daylist">翻看前几天</button>';
}
function replayUIStoreLinkHTML(storeId, day) {
  var d = (typeof day === 'number') ? day : ((typeof REPLAY !== 'undefined' && REPLAY.windows) ? REPLAY.windows().today : 214);
  return '<div style="font-size:12.5px;color:var(--mut);font-weight:700;padding:6px 0"><a href="javascript:void(0)" data-replay-store="' + _replayUIEsc(storeId) + '" data-replay-day="' + d + '">看看这家店前几天</a></div>';
}
function replayUIDayLinkHTML(day) {
  return '<div style="font-size:12.5px;color:var(--mut);font-weight:700;padding:6px 0"><a href="javascript:void(0)" data-replay-day="' + day + '">回看这一天</a></div>';
}
function replayUIStoreDayLinkHTML(storeId, day) {
  return '<div style="font-size:12.5px;color:var(--mut);font-weight:700;padding:6px 0"><a href="javascript:void(0)" data-replay-store="' + _replayUIEsc(storeId) + '" data-replay-day="' + day + '">回看这家店这一天</a></div>';
}

/* ---- 挑日子条（两页签共用） ---- */
function _replayUINavBar(day, storeId) {
  var w = (typeof REPLAY !== 'undefined' && REPLAY.windows) ? REPLAY.windows() : { today: day, dayUntil: day - 29, eventUntil: day - 6 };
  var prevDis = (day <= w.dayUntil) ? ' disabled' : '';
  var nextDis = (day >= w.today) ? ' disabled' : '';
  var h = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">';
  h += '<button data-replay-day="' + (day - 1) + '"' + prevDis + '>← 前一天</button>';
  h += '<b>' + _replayUIEsc(_replayUIDateLabel(day)) + '</b>';
  h += '<button data-replay-day="' + (day + 1) + '"' + nextDis + '>后一天 →</button>';
  h += '<button data-replay-open="daylist" style="margin-left:auto">挑日子</button></div>';
  h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:12px">这页只能看，不能改——那天的账已经结了。</div>';
  return h;
}
function _replayUITabs(day, storeId, tab) {
  var q = storeId != null ? (' data-replay-store="' + _replayUIEsc(storeId) + '"') : '';
  var w = (typeof REPLAY !== 'undefined' && REPLAY.windows) ? REPLAY.windows() : { today: day, dayUntil: day - 29, eventUntil: day - 6 };
  /* SPEC §3.6 / R9：逐条经过只留 7 天——超出 7 天的日子，「一件一件看」按钮置灰，
   * 并写明那天的逐条记录已经归档（按日浏览仍可用）。 */
  var evOld = (day < w.eventUntil);
  var h = '<div style="display:flex;gap:8px;margin-bottom:12px">';
  h += '<button data-replay-tab="day" data-replay-day="' + day + '"' + q + (tab === 'day' ? ' disabled' : '') + '>按天看</button>';
  h += '<button data-replay-tab="events" data-replay-day="' + day + '"' + q + ((tab === 'events' || evOld) ? ' disabled' : '') + '>一件一件看</button></div>';
  if (evOld) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:12px">那天的逐条记录已经归档，只剩当天的总数。</div>';
  return h;
}

/* ---- 唯一容器：内层内容只拼一次，卡片只包一层（v2.52 合并） ----
 * bare=true 时只给内层（小窗 #replayBox 承托）；默认包一张卡片，
 * 旧入口独立调用时样子不变。data-replay-view 是这层卡片的标记属性
 * （v2.61 孤儿清理判定保留：区分独立卡片与 bare 内层，旧测试按此认卡）。 */
function _replayUIWrap(inner, bare) {
  return bare ? inner : '<div class="miniCard glass" data-replay-view="1">' + inner + '</div>';
}

/* ---- 按天看：日视图（草案 §3） ---- */
function replayUIDayHTML(proj, storeId, bare, notice) {
  if (!proj) return '';
  var day = proj.day;
  var storeName = (storeId != null) ? _replayUIStoreName(storeId) : '';
  var h = '';
  h += _replayUINavBar(day, storeId);
  h += _replayUITabs(day, storeId, 'day');
  if (notice) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:12px">' + _replayUIEsc(notice) + '</div>';
  h += '<h4>' + _replayUIEsc(_replayUIShortDate(day)) + '那天' + (storeName ? ' · ' + _replayUIEsc(storeName) : '') + '</h4>';
  if (proj.isFuture) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">今天还没过完，等明天再来回看这一天。</div>';
    return _replayUIWrap(h, bare);
  }
  /* 当天总数卡（一行六个数） */
  var t = proj.totals;
  var rows = (storeId != null) ? proj.stores.filter(function (s) { return s.storeId === storeId; }) : proj.stores;
  var showTotals = (storeId == null);
  var st = rows.length ? rows[0] : null;
  var totRev = showTotals ? t.revC : (st ? st.revC : 0);
  var totOrders = showTotals ? t.orders : (st ? st.orders : 0);
  var totLost = showTotals ? t.lost : (st ? st.lost : null);
  var totBad = showTotals ? t.badReviews : (st ? st.badReviews : null);
  var totArrived = showTotals ? t.arrived : (st ? st.arrived : null);
  h += '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px">';
  h += '<div><div style="font-size:12px;color:var(--mut)">营收</div><b>' + _replayUIMoney(totRev) + '</b></div>';
  h += '<div><div style="font-size:12px;color:var(--mut)">订单</div><b>' + _replayUINum(totOrders) + '</b></div>';
  h += '<div><div style="font-size:12px;color:var(--mut)">流失客人</div><b>' + _replayUINum(totLost) + '</b></div>';
  h += '<div><div style="font-size:12px;color:var(--mut)">差评</div><b>' + _replayUINum(totBad) + '</b></div>';
  h += '<div><div style="font-size:12px;color:var(--mut)">早上账上</div><b>' + _replayUIMoney(proj.cashMorningC) + '</b></div>';
  h += '<div><div style="font-size:12px;color:var(--mut)">晚上账上</div><b>' + _replayUIMoney(proj.cashEveningC) + '</b></div>';
  h += '</div>';
  if (proj.estimated) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:12px">这天的数是以前留下来的总数，估算的。</div>';
  if (proj.cashFromHistory) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:12px">那天的记录已经归档，只剩当天的总数。</div>';
  /* 四行（SPEC §3.5）：只写有数的行，没有的数不写 */
  var lines = [];
  if (showTotals || st) {
    lines.push('那天结了 ' + totOrders + ' 单，收了 ' + _replayUIMoney(totRev));
    if (totArrived != null) lines.push('来了 ' + totArrived + ' 位客人' + (totLost != null ? '，等太久走了 ' + totLost + ' 位' : ''));
    var wAvg = null, rAvg = null;
    /* 平均等候 / 平均分只在单店行里写准数；全部门店不拼平均（各店样本不同，不冒充） */
    if (st) { wAvg = st.waitAvgMin; rAvg = st.reviewAvg; }
    if (wAvg != null) lines.push('客人平均等了 ' + (Math.round(wAvg * 10) / 10) + ' 分钟' + (rAvg != null ? '，打了 ' + (Math.round(rAvg * 10) / 10) + ' 分' : ''));
    else if (rAvg != null) lines.push('客人打了 ' + (Math.round(rAvg * 10) / 10) + ' 分');
    var cookLine = null;
    if (st && st.cookAvgMin != null) {
      cookLine = '后厨平均一道菜做 ' + (Math.round(st.cookAvgMin * 10) / 10) + ' 分钟' + ((st.slowOrders != null) ? '，超过 16 分钟的单有 ' + st.slowOrders + ' 单' : '');
    }
    if (cookLine) lines.push(cookLine);
    if (proj.cashEveningC != null) lines.push('那天结束时账上剩 ' + _replayUIMoney(proj.cashEveningC));
  }
  for (var li = 0; li < lines.length; li++) h += '<div class="kvR"><span>' + _replayUIEsc(lines[li]) + '</span></div>';
  /* 各店当天表（一行一家店，按营收从高到低；筛店时只留那家店） */
  if (showTotals) {
    h += '<div style="margin:12px 0 6px;font-weight:800">各店当天</div>';
    var anyStore = false;
    for (var si = 0; si < proj.stores.length; si++) {
      var srow = proj.stores[si];
      if (!srow.hasPay && !srow.hasCust && !srow.hasEmp) continue;
      anyStore = true;
      h += '<div class="kvR"><span>' + _replayUIEsc(srow.name || '一家店') + '</span><b>' + _replayUIMoney(srow.revC) + ' · ' + srow.orders + ' 单' + (srow.lost != null ? ' · 走了 ' + srow.lost + ' 位' : '') + (srow.badReviews != null ? ' · 差评 ' + srow.badReviews : '') + '</b></div>';
    }
    if (!anyStore) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这家店那天没开门。</div>';
  } else if (st) {
    if (!st.hasPay && !st.hasCust && !st.hasEmp) {
      if (st.openDay != null && day < st.openDay) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这家店那天还没开张。</div>';
      else h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这家店那天没开门。</div>';
    }
  }
  /* 当天大事（Tier A 事件流，按 seq 排序；两类日汇总已是上面四行的来源，不再重复贴） */
  if (proj.inDayWindow) {
    var big = (proj.events || []).filter(function (ev) { return ev.kind !== 'cust.daySummary' && ev.kind !== 'emp.daySummary'; });
    if (storeId != null) big = big.filter(function (ev) { return ev.storeId === storeId; });
    h += '<div style="margin:12px 0 6px;font-weight:800">当天大事</div>';
    if (!big.length) {
      h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">' + ((storeId != null) ? '这家店这一天没什么可记的事。' : '这一天风平浪静，没什么大事发生。') + '</div>';
    } else {
      for (var bi = 0; bi < big.length; bi++) {
        var bev = big[bi];
        var bName = _replayUIStoreName(bev.storeId) || '';
        var bImp = _replayUIImpact(bev);
        h += '<div class="kvR"><span>' + _replayUITime(bev.min) + (bName ? ' ' + _replayUIEsc(bName) : '') + '</span><b>' + _replayUIEsc(replayUIKindText(bev.kind, bev.payload)) + (bImp ? ' · ' + _replayUIEsc(bImp) : '') + '</b></div>';
      }
    }
  } else {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:12px">这天过去太久了，只留了当天的总数，一件一件的经过没有了。</div>';
  }
  return _replayUIWrap(h, bare);
}

/* ---- 近 30 天日期列表 ---- */
function replayUIDayListHTML(bare) {
  var w = (typeof REPLAY !== 'undefined' && REPLAY.windows) ? REPLAY.windows() : { today: 214, dayUntil: 185, eventUntil: 208 };
  /* 列表下界就是 30 天窗口下界（dayUntil = 当日 − 29）：近 30 天的日子全在列表里。
   * 快照锚点（anchorDay）只决定单日投影的估算口径，不截断列表——此前误用
   * Math.max(dayUntil, anchor)，世界跑满 30 天后列表只剩最近一个快照的几天，
   * 第 30 天进不了列表（SPEC §3.6 / R9）。 */
  var from = w.dayUntil;
  var h = '<h4>挑日子</h4>';
  h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:12px">挑一天，看看那天店里发生了什么。</div>';
  for (var day = w.today; day >= from; day--) {
    var proj = (typeof REPLAY !== 'undefined' && REPLAY.dayProjection) ? REPLAY.dayProjection(day) : null;
    var rev = proj ? proj.totals.revC : 0;
    var arr = (proj && proj.totals.arrived != null) ? proj.totals.arrived : 0;
    h += '<div class="kvR"><span>' + _replayUIEsc(_replayUIShortDate(day)) + '</span><b><a href="javascript:void(0)" data-replay-day="' + day + '">营收 ' + _replayUIMoney(rev) + ' · 来了 ' + arr + ' 位客人</a></b></div>';
  }
  return _replayUIWrap(h, bare);
}

/* ---- 一件一件看：逐条经过（草案 §4） ---- */
function replayUIEventsHTML(day, storeId, cat, bare) {
  var w = (typeof REPLAY !== 'undefined' && REPLAY.windows) ? REPLAY.windows() : { today: day, dayUntil: day - 29, eventUntil: day - 6 };
  if (day < w.eventUntil && day <= w.today) {
    /* 超出 7 天自动回到「按天看」，不留空白页；v2.52 合并为一张
     * 容器：说明句进日视图内层，不再两张卡片上下叠、导航也不重复。 */
    var projOld = (typeof REPLAY !== 'undefined' && REPLAY.dayProjection) ? REPLAY.dayProjection(day) : null;
    return replayUIDayHTML(projOld, storeId, bare,
      '一件一件的经过只留最近 7 天，这天只能看每天的总数。');
  }
  var h = '';
  h += _replayUINavBar(day, storeId);
  h += _replayUITabs(day, storeId, 'events');
  h += '<h4>那天店里发生的事</h4>';
  if (day > w.today) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">今天还没过完，等明天再来回看这一天。</div>';
    return _replayUIWrap(h, bare);
  }
  /* 只看哪一类（一排筛选按钮，点一个只显示那一类，再点一下回到全部） */
  var cur = cat || '全部';
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">';
  for (var ci = 0; ci < REPLAYUI_CATS.length; ci++) {
    var c = REPLAYUI_CATS[ci];
    h += '<button data-replay-cat="' + _replayUIEsc(c) + '" data-replay-day="' + day + '"' + ((storeId != null) ? ' data-replay-store="' + _replayUIEsc(storeId) + '"' : '') + (c === cur ? ' disabled' : '') + '>' + _replayUIEsc(c) + '</button>';
  }
  h += '</div>';
  var list = (typeof REPLAY !== 'undefined' && REPLAY.dayDetailEvents) ? REPLAY.dayDetailEvents(day) : [];
  if (storeId != null) list = list.filter(function (ev) { return ev.storeId === storeId; });
  if (cur !== '全部') list = list.filter(function (ev) { return replayUIKindCat(ev.kind, ev.payload) === cur; });
  if (!list.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">' + (cur !== '全部' ? '这一类今天没有发生什么事。' : ((storeId != null) ? '这家店这一天没什么可记的事。' : '这一天风平浪静，没什么大事发生。')) + '</div>';
    return _replayUIWrap(h, bare);
  }
  for (var i = 0; i < list.length; i++) {
    var ev = list[i];
    var name = _replayUIStoreName(ev.storeId) || '';
    var imp = _replayUIImpact(ev);
    h += '<div class="kvR"><span>' + _replayUITime(ev.min) + (name ? ' ' + _replayUIEsc(name) : '') + '</span><b><a href="javascript:void(0)" data-replay-chain="' + ev.seq + '">' + _replayUIEsc(replayUIKindText(ev.kind, ev.payload)) + '</a>' + (imp ? ' · ' + _replayUIEsc(imp) : '') + '</b></div>';
  }
  return _replayUIWrap(h, bare);
}

/* ---- 点开一条事：之前发生了什么 / 之后怎么样了（草案 §4.1） ---- */
function replayUIChainHTML(chain, bare) {
  if (!chain || !chain.event) return '';
  var h = '';
  /* 合并后点开一条事仍在同一容器里，且能回到刚才那天、也能挑日子，
   * 不再把人丢在一张孤卡里（旧入口可达）。 */
  var view = (typeof REPLAYUI !== 'undefined' && REPLAYUI._view) ? REPLAYUI._view : null;
  var backDay = view && typeof view.day === 'number' ? view.day : chain.event.day;
  var backStore = view && view.storeId != null ? ' data-replay-store="' + _replayUIEsc(view.storeId) + '"' : '';
  h += '<div style="display:flex;gap:8px;margin-bottom:12px">' +
    '<button data-replay-day="' + backDay + '"' + backStore + '>← 回到那天</button>' +
    '<button data-replay-open="daylist" style="margin-left:auto">挑日子</button></div>';
  h += '<h4>因为……</h4>';
  h += '<div style="margin:6px 0;font-weight:800">之前发生了什么</div>';
  if (!chain.before.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">往前没什么跟这件事有关的了。</div>';
  } else {
    for (var i = 0; i < chain.before.length; i++) {
      var b = chain.before[i];
      var bName = _replayUIStoreName(b.storeId) || '';
      h += '<div class="kvR"><span>' + _replayUITime(b.min) + (bName ? ' ' + _replayUIEsc(bName) : '') + '</span><b>' + _replayUIEsc(replayUIKindText(b.kind)) + '</b></div>';
    }
    if (chain.truncated) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">更早的记录已经归档。</div>';
  }
  h += '<div style="margin:12px 0 6px;font-weight:800">之后怎么样了</div>';
  if (!chain.after.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这件事之后还没发生什么。</div>';
  } else {
    for (var j = 0; j < chain.after.length; j++) {
      var a = chain.after[j];
      var aName = _replayUIStoreName(a.storeId) || '';
      h += '<div class="kvR"><span>' + _replayUITime(a.min) + (aName ? ' ' + _replayUIEsc(aName) : '') + '</span><b>' + _replayUIEsc(replayUIKindText(a.kind)) + '</b></div>';
    }
  }
  return _replayUIWrap(h, bare);
}

/* ---- 打开入口（只读投影在打开那一刻一次算好，之后不再刷新） ----
 * bare=true 只给内层（小窗承托）；默认给完整一张卡，旧调用不变。 */
function replayUIOpenDay(day, storeId, bare) {
  var d = (typeof day === 'number') ? day : ((typeof REPLAY !== 'undefined' && REPLAY.windows) ? REPLAY.windows().today : 214);
  var proj = (typeof REPLAY !== 'undefined' && REPLAY.dayProjection) ? REPLAY.dayProjection(d) : null;
  REPLAYUI._view = { day: d, storeId: (storeId == null ? null : storeId), tab: 'day', cat: '全部' };
  return replayUIDayHTML(proj, REPLAYUI._view.storeId, bare);
}
function replayUIOpenEvents(day, storeId, cat, bare) {
  var d = (typeof day === 'number') ? day : ((typeof REPLAY !== 'undefined' && REPLAY.windows) ? REPLAY.windows().today : 214);
  REPLAYUI._view = { day: d, storeId: (storeId == null ? null : storeId), tab: 'events', cat: cat || '全部' };
  return replayUIEventsHTML(d, REPLAYUI._view.storeId, REPLAYUI._view.cat, bare);
}

/* ---- 点击接线（v2.51 补：此前按钮只渲染、无人接点击） ----
 * 全页委托一次：财务页「翻看前几天」、门店卡「看看这家店前几天」、
 * 日期列表、翻天、页签、分类、点开一条事都走这里。回看内容放进
 * 右侧滑出的小窗，只看不改，关掉就回到刚才那页。v2.52 起小窗
 * 就是唯一容器：接线一律取内层（bare），不再往小窗里套旧卡片。 */
function _replayUIShow(html) {
  if (typeof document === 'undefined' || !document.body) return null;
  var box = document.getElementById('replayBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'replayBox';
    box.setAttribute('style', 'position:fixed;top:0;right:0;bottom:0;width:min(560px,94vw);z-index:9999;' +
      'background:rgba(8,18,34,.97);border-left:1px solid rgba(245,200,107,.45);' +
      'box-shadow:-18px 0 44px rgba(0,0,0,.5);overflow:auto;padding:16px 18px;color:#EAF2FB');
    document.body.appendChild(box);
  }
  box.innerHTML =
    '<div style="display:flex;align-items:center;margin-bottom:10px">' +
    '<b style="color:#FFD98A;font-size:15px">回看前几天</b>' +
    '<button class="actBtn blue" data-replay-close="1" style="margin-left:auto">关掉</button></div>' + html;
  box.style.display = 'block';
  return box;
}
function _replayUIHide() {
  if (typeof document === 'undefined') return;
  var box = document.getElementById('replayBox');
  if (box) box.style.display = 'none';
}
function replayUIBind() {
  if (typeof document === 'undefined' || !document.addEventListener) return false;
  if (REPLAYUI._bound) return true;
  REPLAYUI._bound = true;
  document.addEventListener('click', function (ev) {
    var t = ev && ev.target;
    if (!t || typeof t.closest !== 'function') return;
    var close = t.closest('[data-replay-close]');
    if (close) { _replayUIHide(); return; }
    var chain = t.closest('[data-replay-chain]');
    if (chain) {
      var seq = +chain.getAttribute('data-replay-chain');
      var ch = (typeof REPLAY !== 'undefined' && REPLAY.chain) ? REPLAY.chain(seq) : null;
      _replayUIShow(ch && ch.event ? replayUIChainHTML(ch, true)
        : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这件事的来龙去脉已经归档，看不到了。</div>' +
          '<div style="margin-top:12px"><button data-replay-open="daylist">挑日子</button></div>');
      return;
    }
    var open = t.closest('[data-replay-open]');
    if (open) { _replayUIShow(replayUIDayListHTML(true)); return; }
    var tab = t.closest('[data-replay-tab]');
    if (tab) {
      var tDay = +tab.getAttribute('data-replay-day');
      var tStore = tab.getAttribute('data-replay-store');
      if (tStore != null && tStore !== '' && !isNaN(+tStore)) tStore = +tStore;
      _replayUIShow(tab.getAttribute('data-replay-tab') === 'events'
        ? replayUIOpenEvents(tDay, tStore, null, true)
        : replayUIOpenDay(tDay, tStore, true));
      return;
    }
    var cat = t.closest('[data-replay-cat]');
    if (cat) {
      var cStore = cat.getAttribute('data-replay-store');
      if (cStore != null && cStore !== '' && !isNaN(+cStore)) cStore = +cStore;
      _replayUIShow(replayUIOpenEvents(+cat.getAttribute('data-replay-day'),
        cStore, cat.getAttribute('data-replay-cat'), true));
      return;
    }
    var dayEl = t.closest('[data-replay-day]');
    if (dayEl && !dayEl.disabled) {
      var dStore = dayEl.getAttribute('data-replay-store');
      if (dStore != null && dStore !== '' && !isNaN(+dStore)) dStore = +dStore;
      _replayUIShow(replayUIOpenDay(+dayEl.getAttribute('data-replay-day'), dStore, true));
    }
  });
  return true;
}

/* ---- 对外对象 ---- */
var REPLAYUI = {
  openDay: replayUIOpenDay,
  openEvents: replayUIOpenEvents,
  dayHTML: replayUIDayHTML,
  dayListHTML: replayUIDayListHTML,
  eventsHTML: replayUIEventsHTML,
  chainHTML: replayUIChainHTML,
  kindText: replayUIKindText,
  kindCategory: replayUIKindCat,
  dayListButtonHTML: replayUIDayListButtonHTML,
  storeLinkHTML: replayUIStoreLinkHTML,
  dayLinkHTML: replayUIDayLinkHTML,
  storeDayLinkHTML: replayUIStoreDayLinkHTML,
  bind: replayUIBind,
  show: _replayUIShow,
  hide: _replayUIHide,
  _view: null,
  _bound: false,
};
try { replayUIBind(); } catch (e) {}
REPLAY_UI_READY = true;
