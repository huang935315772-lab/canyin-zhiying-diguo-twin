/* ================= 顾客到店 · 界面层（sandbox/customer/cust2-ui.js，v1.9 界面组） =================
 * 依据：sandbox/SIMV2-STAGE2-SPEC.md §5（玩家可见面清单）、CUSTOMER-DESIGN.md §2/§9。
 * 只做界面：读数、格式化、拼 HTML 字符串，不算经营数、不写任何状态、不碰模拟。
 * 数据来源（按优先顺序，只读）：
 *   ① GAME.state.sim2.cust.dayStats[day][storeId]（阶段 2 日统计，唯一真实的分层数：
 *      arrivedBySeg / lostReason{queue_full, wait_timeout} / rivalBySeg /
 *      waitSumMin+waitN / reviewSum+reviewN；只有它在，才展示客层构成、流失原因
 *      拆分、今日平均分、平均等候）；
 *   ② SIM.flowState(store)（实时：门口排队 / 在座 / 今日到店 / 今日流失，阶段 1
 *      已有，cust2 未就绪时也真实可用）；
 *   ③ SIM._storeCfg(store, f)（只为「大概等多久」的展示换算读 capCook，不另算）。
 * 诚实口径（不许现编）：
 *   - 日统计没到之前，客层构成、流失原因拆分、今日平均分、平均等候一律不展示，
 *     只展示 flowState 已有的总数与实时排队；绝不用构成表 × 总数去估一个假分层。
 *   - 午市 / 晚市到店只有日统计里记了时段才展示（读 ds.lunch / ds.dinner 或
 *     ds.arrivedBySlot.lunch/dinner），没有就不展示——规格 §5.1 引用的
 *     dayStats.arrivedBySeg 本身没有时段维度，时段计数须由模拟组补进日统计（见
 *     CUST2-UI-SPLICE.md 遗留①）。
 *   - 「去了附近对手店」按商圈合计展示，不写品牌名、不写品牌级人数（规格 §5.4）；
 *     商圈对手合计取各店日统计 rivalBySeg 之和——这要求 rivalBySeg 在日统计里
 *     按需求只记一次（锚点店归属），若模拟组把它记成别的意思，本行数字须复核
 *     （见 CUST2-UI-SPLICE.md 遗留②）。
 *   - 午市动态（某店午市走了超过 5 人）只在日统计记了午市流失（ds.lunchLost /
 *     ds.lostLunch / ds.lostBySlot.lunch）时才触发；没有该字段就不发，不拿全天
 *     流失冒充午市（见 CUST2-UI-SPLICE.md 遗留③）。
 *   - 「大概等多久」是展示换算（排队人数 × 做一道菜约 8 分钟 ÷ 厨师并行数），
 *     只展示、不另算（规格 §5.1）；算不出（无 _storeCfg）时不展示，不瞎编分钟数。
 * 文案红线：界面只写游戏世界里的事（今天来了多少客人、谁来了、等了多久、走了
 *   多少人、去了哪）；「客层」「Agent」「效用」「Tier」「事件」「模拟」「系数」
 *   一律不进界面，客层只写四类客人的名字（上班族 / 学生 / 家庭客 / 游客）。
 * 样式：复用 twin 现有卡片（miniCard glass / kvR / pill），深蓝 + 金配色随整站走，
 *   不新增 CSS；本模块不新增任何按钮（只读卡片），不涉及 44px 按钮口径。
 * 拼入方式见文件末尾 CUST2_UI_SPLICE（集成组执行，本文件不改 twin.html）。
 * 代码风格：var + 全局函数声明，跨模块一律 typeof 守卫（与 customers.js 同款）。
 */

var CUST2_UI_READY = false; /* 就绪旗：var 不提升，守卫只认它 */

/* 四类客人（CUSTOMER-DESIGN.md §2）：顺序即一切遍历 / 展示的固定顺序 */
var CUST2UI_SEGS = ['office', 'student', 'family', 'tourist'];
var CUST2UI_SEG_LABEL = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' };
/* 展示换算：做一道菜约 8 分钟（与后厨节奏一致，SIMV2-STAGE2-SPEC §2.4） */
var CUST2UI_COOK_MIN = 8;
/* 口碑页提醒线：当日流失超过 12% 才在该店行下提醒一句（CUSTOMER §4.4 触发线） */
var CUST2UI_QUEUE_RATE = 0.12;
/* 动态线：午市走了超过 5 人才发一条（SIMV2-STAGE2-SPEC §5.2 原值 20；
 * 2026-12-10 v2.0 探针下调：自然经营 5 种子 × 7 天共 105 店日午市流失恒为 0，
 * 座位 20/40 的对照亦全 0；座位压到 2（极端挤压）时午市流失均值 7.0、最大 10，
 * 20 在该分布上恒不可达（2 倍于实测最大值），动态永不触发。阈值 5 时自然经营
 * 0/135 店日触发，座位 2 时 13/15 店日触发、座位 4 时 4/15 店日触发，只报真挤爆的午市。 */
var CUST2UI_FEED_LUNCH_LOST = 5;

/* ================= 小工具 ================= */
function _c2uEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _c2uNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _c2uDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time && typeof GAME.state.time.day === 'number') return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _c2uStoreList() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) return GAME.state.stores.list || []; } catch (e) {}
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX; } catch (e) {}
  return [];
}
function _c2uStoreById(id) {
  var l = _c2uStoreList();
  for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return l[i];
  return null;
}
/* 日统计（阶段 2）：GAME.state.sim2.cust.dayStats[day][storeId]，没有返回 null */
function _c2uDayStats(day) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state || !GAME.state.sim2 || !GAME.state.sim2.cust) return null;
    var ds = GAME.state.sim2.cust.dayStats;
    if (!ds) return null;
    if (ds[day]) return ds[day];
    if (ds[String(day)]) return ds[String(day)];
    return null;
  } catch (e) { return null; }
}
function _c2uStoreDay(storeId, day) {
  var ds = _c2uDayStats(day == null ? _c2uDay() : day);
  if (!ds) return null;
  var row = ds[storeId];
  if (row) return row;
  if (ds[String(storeId)]) return ds[String(storeId)];
  return null;
}
function _c2uFlow(store) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') return SIM.flowState(store) || null;
  } catch (e) {}
  return null;
}
/* 四类求和：obj 缺失返回 null（不是 0——缺失与 0 要分清，缺失不展示） */
function _c2uSumSeg(obj) {
  if (!obj) return null;
  var sum = 0, any = false;
  for (var i = 0; i < CUST2UI_SEGS.length; i++) {
    var v = _c2uNum(obj[CUST2UI_SEGS[i]]);
    if (v != null) { sum += v; any = true; }
  }
  return any ? sum : null;
}
function _c2uSegCounts(obj) {
  if (!obj) return null;
  var out = {}, any = false;
  for (var i = 0; i < CUST2UI_SEGS.length; i++) {
    var v = _c2uNum(obj[CUST2UI_SEGS[i]]);
    out[CUST2UI_SEGS[i]] = v == null ? 0 : v;
    if (v != null) any = true;
  }
  return any ? out : null;
}
/* 门店 → 商圈区 id：复用 citystats 的 cityStoreDistrict（有则用），没有则不映射 */
function _c2uStoreDistrict(store) {
  try { if (typeof cityStoreDistrict === 'function') return cityStoreDistrict(store); } catch (e) {}
  return null;
}

/* ================= 适配层：读数（只读，不写状态） ================= */
/* 单店今日全貌：分层数只认日统计；总数优先日统计、回退 flowState 实时计数 */
function cust2StoreToday(store) {
  var day = _c2uDay();
  var ds = store ? _c2uStoreDay(store.id, day) : null;
  var f = store ? _c2uFlow(store) : null;
  var out = {
    day: day, hasDayStats: !!ds,
    arrived: 0, paid: 0, lost: 0,
    bySeg: null, lostWait: null, lostFull: null, lostRival: null,
    waitAvgMin: null, reviewAvg: null, reviewN: 0,
    lunch: null, dinner: null, lunchLost: null,
    queue: 0, seated: 0, capCook: null,
    /* 阶段 5：当日营收（分）与结账渠道拆分。rev 有日统计时读 ds.revC（结算真相，
     * 含外卖），无日统计时回退 f.todayRev（堂食 + 自提口径，不含外卖）；
     * byChannel 有日统计且任一渠道 > 0 时为 paidByChannel 副本，否则为 null
     * （老档条目全 0 = 拆分未知，界面不展示拆分行，不写「外卖 0 单」）。 */
    rev: null, byChannel: null,
  };
  if (ds) {
    var a = _c2uSumSeg(ds.arrivedBySeg);
    if (a != null) out.arrived = a;
    else if (f) out.arrived = f.todayArrived || 0;
    var p = _c2uSumSeg(ds.paidBySeg);
    if (p != null) out.paid = p;
    else if (f) out.paid = f.todayPaid || 0; // 回退口径是堂食 + 自提，不含外卖（见 out.rev 注释）
    if (typeof ds.revC === 'number') out.rev = ds.revC;
    else if (f) out.rev = f.todayRev || 0;
    if (ds.paidByChannel && typeof ds.paidByChannel === 'object') {
      var _bc = ds.paidByChannel;
      var _bd = (typeof _bc.dine === 'number') ? _bc.dine : 0;
      var _bv = (typeof _bc.deliv === 'number') ? _bc.deliv : 0;
      var _bt = (typeof _bc.takeaway === 'number') ? _bc.takeaway : 0;
      if (_bd > 0 || _bv > 0 || _bt > 0) out.byChannel = { dine: _bd, deliv: _bv, takeaway: _bt };
    }
    var l = _c2uSumSeg(ds.lostBySeg);
    if (l != null) out.lost = l;
    else if (f) out.lost = f.lost || 0;
    out.bySeg = _c2uSegCounts(ds.arrivedBySeg);
    if (ds.lostReason) {
      out.lostWait = _c2uNum(ds.lostReason.wait_timeout);
      out.lostFull = _c2uNum(ds.lostReason.queue_full);
    }
    var r = _c2uSumSeg(ds.rivalBySeg);
    if (r != null) out.lostRival = r;
    if (typeof ds.waitSumMin === 'number' && ds.waitN > 0) out.waitAvgMin = ds.waitSumMin / ds.waitN;
    if (typeof ds.reviewSum === 'number' && ds.reviewN > 0) { out.reviewAvg = ds.reviewSum / ds.reviewN; out.reviewN = ds.reviewN; }
    /* 午市 / 晚市到店：只有日统计里记了时段才有，没有就不展示 */
    if (typeof ds.lunch === 'number') out.lunch = ds.lunch;
    else if (ds.arrivedBySlot && typeof ds.arrivedBySlot.lunch === 'number') out.lunch = ds.arrivedBySlot.lunch;
    if (typeof ds.dinner === 'number') out.dinner = ds.dinner;
    else if (ds.arrivedBySlot && typeof ds.arrivedBySlot.dinner === 'number') out.dinner = ds.arrivedBySlot.dinner;
    /* 午市流失：只有日统计里记了午市流失才有，没有就不发动态 */
    if (typeof ds.lunchLost === 'number') out.lunchLost = ds.lunchLost;
    else if (typeof ds.lostLunch === 'number') out.lunchLost = ds.lostLunch;
    else if (ds.lostBySlot && typeof ds.lostBySlot.lunch === 'number') out.lunchLost = ds.lostBySlot.lunch;
  } else if (f) {
    out.arrived = f.todayArrived || 0;
    out.paid = f.todayPaid || 0; // 回退口径是堂食 + 自提，不含外卖（见 out.rev 注释）
    out.lost = f.lost || 0;
    out.rev = f.todayRev || 0;
  }
  if (f) {
    out.queue = f.queue || 0;
    out.seated = f.seated || 0;
    /* 厨师并行数：只为「大概等多久」的展示换算读，不另算 */
    try {
      if (typeof SIM !== 'undefined' && SIM && typeof SIM._storeCfg === 'function') {
        var cfg = SIM._storeCfg(store, f);
        if (cfg && typeof cfg.capCook === 'number') out.capCook = cfg.capCook;
      }
    } catch (e) {}
  }
  return out;
}
/* 门口排队大概等多久（展示换算，只展示、不另算）：排队人数 × 做一道菜约 8 分钟 ÷
 * 厨师并行数；算不出返回 null（不瞎编分钟数） */
function cust2WaitEstimate(store, t) {
  t = t || cust2StoreToday(store);
  if (!t || !(t.queue > 0)) return null;
  if (typeof t.capCook === 'number' && t.capCook > 0) {
    return Math.max(1, Math.round(t.queue * CUST2UI_COOK_MIN / t.capCook));
  }
  return null;
}
/* 全店今日谁来了：各店日统计 arrivedBySeg 之和；无日统计返回 null（不估） */
function cust2RepTodayAll() {
  var day = _c2uDay();
  var ds = _c2uDayStats(day);
  if (!ds) return null;
  var bySeg = { office: 0, student: 0, family: 0, tourist: 0 };
  var total = 0, any = false;
  for (var id in ds) {
    var row = ds[id];
    if (!row) continue;
    var c = _c2uSegCounts(row.arrivedBySeg);
    if (!c) continue;
    any = true;
    for (var i = 0; i < CUST2UI_SEGS.length; i++) { bySeg[CUST2UI_SEGS[i]] += c[CUST2UI_SEGS[i]]; total += c[CUST2UI_SEGS[i]]; }
  }
  if (!any) return null;
  return { day: day, bySeg: bySeg, total: total };
}
/* 商圈今日：我们店来了多少人（商圈卡自带的 ourCust，flowState 实数）与去了附近
 * 对手店多少人（各店日统计 rivalBySeg 之和，商圈合计、不分品牌）；对手数没有
 * 日统计时返回 null（不现编、不拿全市数冒充本商圈） */
function cust2ZoneToday(d) {
  if (!d) return null;
  var day = _c2uDay();
  var our = _c2uNum(d.ourCust);
  var rival = null;
  var ds = _c2uDayStats(day);
  if (ds) {
    var list = _c2uStoreList();
    var sum = 0, any = false;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (!s || s.id == null) continue;
      if (_c2uStoreDistrict(s) !== d.id) continue;
      var row = _c2uStoreDay(s.id, day);
      if (!row) continue;
      var r = _c2uSumSeg(row.rivalBySeg);
      if (r != null) { sum += r; any = true; }
    }
    if (any) rival = sum;
    /* our 回退：商圈卡没给 ourCust 时用各店日统计到店之和 */
    if (our == null) {
      var aSum = 0, aAny = false;
      for (var j = 0; j < list.length; j++) {
        var s2 = list[j];
        if (!s2 || s2.id == null) continue;
        if (_c2uStoreDistrict(s2) !== d.id) continue;
        var row2 = _c2uStoreDay(s2.id, day);
        if (!row2) continue;
        var a = _c2uSumSeg(row2.arrivedBySeg);
        if (a != null) { aSum += a; aAny = true; }
      }
      if (aAny) our = aSum;
    }
  }
  if (our == null) return null;
  return { day: day, our: our, rival: rival, total: (rival == null ? null : our + rival) };
}
/* 口碑页提醒：当日流失超过 12% 的店，行下多一句提醒（CUSTOMER §4.4 触发线） */
function cust2StoreQueueNote(store) {
  var t = cust2StoreToday(store);
  if (t.arrived > 0 && t.lost / t.arrived > CUST2UI_QUEUE_RATE) return '今天不少客人等太久走了';
  return '';
}
/* 午市动态检查（供模拟组在午市后调用，见 CUST2-UI-SPLICE.md）：返回
 * [{storeId, storeName, lostLunch, text}]；没有午市流失字段时返回 []（不拿全天流失冒充午市） */
function cust2LunchFeedCheck(day) {
  day = (typeof day === 'number') ? day : _c2uDay();
  var ds = _c2uDayStats(day);
  var out = [];
  if (!ds) return out;
  for (var id in ds) {
    var row = ds[id];
    if (!row) continue;
    var lunchLost = null;
    if (typeof row.lunchLost === 'number') lunchLost = row.lunchLost;
    else if (typeof row.lostLunch === 'number') lunchLost = row.lostLunch;
    else if (row.lostBySlot && typeof row.lostBySlot.lunch === 'number') lunchLost = row.lostBySlot.lunch;
    if (lunchLost == null || lunchLost <= CUST2UI_FEED_LUNCH_LOST) continue;
    var s = _c2uStoreById(isNaN(+id) ? id : +id);
    var name = (s && s.name) || ('门店' + id);
    out.push({ storeId: id, storeName: name, lostLunch: lunchLost, text: name + '午市门口排起了长队，不少客人等不及走了' });
  }
  return out;
}

/* ================= 渲染：门店详情页 · 今日客流卡（规格 §5.1） =================
 * 集成组在 twin.html storeDetail 里插入（见文末 CUST2_UI_SPLICE）；
 * 没开业 / 停业整顿的店不展示客流数，只写「这家店今天没开门」。 */
function cust2StoreFlowHTML(store) {
  if (!store) return '';
  var closed = (store.status || '营业中') !== '营业中';
  var head = '<div class="miniCard glass" style="margin-bottom:12px"><h4>今天店里的客人</h4>';
  if (closed) {
    return head + '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这家店今天没开门。</div></div>';
  }
  var t = cust2StoreToday(store);
  var day = t.day;
  var od = store.openDay || store._openDay || store.openedDay;
  var firstDay = (typeof od === 'number' && od === day);
  var h = head;
  /* 今日到店 + 四类客人各多少、占几成（只有日统计在才展示构成） */
  var segLine = '';
  if (t.bySeg && t.arrived > 0) {
    segLine = CUST2UI_SEGS.map(function (seg) {
      var n = t.bySeg[seg] || 0;
      return CUST2UI_SEG_LABEL[seg] + ' ' + n + ' 人（' + Math.round(n / t.arrived * 100) + '%）';
    }).join(' · ');
  }
  h += '<div class="kvR"><span>今日到店</span><b>' + t.arrived + ' 位客人</b></div>';
  if (segLine) h += '<div style="font-size:12.5px;color:#DCE9F7;font-weight:700;padding:2px 0 6px">' + segLine + '</div>';
  else if (firstDay) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;padding:2px 0 6px">开业第一天，客人还在慢慢来。</div>';
  /* 午市 / 晚市（只有日统计记了时段才展示） */
  if (t.lunch != null || t.dinner != null) {
    var slots = [];
    if (t.lunch != null) slots.push('午市来了 ' + t.lunch + ' 人');
    if (t.dinner != null) slots.push('晚市来了 ' + t.dinner + ' 人');
    h += '<div class="kvR"><span>午市 · 晚市</span><b>' + slots.join(' · ') + '</b></div>';
  }
  /* 今日结账：单数与营收读顾客日统计（结算真相，含外卖）；渠道拆分只有
   * byChannel 非空时才展示一行，三项之和恒等于结账总数（阶段 5）。 */
  if (t.paid > 0 || t.rev != null) {
    var payLine = '结了 ' + t.paid + ' 单' + (t.rev != null ? '，收了 ¥' + Math.round(t.rev / 100) : '');
    h += '<div class="kvR"><span>今日结账</span><b>' + payLine + '</b></div>';
    if (t.byChannel) h += '<div style="font-size:12.5px;color:#DCE9F7;font-weight:700;padding:2px 0 6px">堂食 ' + t.byChannel.dine + ' 单 · 外卖 ' + t.byChannel.deliv + ' 单 · 自提 ' + t.byChannel.takeaway + ' 单</div>';
  }
  /* 排队：现在门口排了多少人、大概要等多久、今天客人平均等了多久 */
  var est = cust2WaitEstimate(store, t);
  var qLine = t.queue > 0 ? ('门口排着 ' + t.queue + ' 人' + (est != null ? '，新来的客人大概要等 ' + est + ' 分钟' : '')) : '门口现在没人排队';
  h += '<div class="kvR"><span>门口排队</span><b>' + qLine + '</b></div>';
  if (t.waitAvgMin != null) h += '<div class="kvR"><span>今天客人平均等了</span><b>' + (Math.round(t.waitAvgMin * 10) / 10) + ' 分钟</b></div>';
  /* 流失原因：等太久走了 / 排满了没进来 / 去了附近对手店（只有拆分数据在才分开写） */
  if (t.lost > 0) {
    var lostLine;
    if (t.lostWait != null || t.lostFull != null) {
      var parts = [];
      if (t.lostWait != null && t.lostWait > 0) parts.push('等太久走了 ' + t.lostWait + ' 人');
      if (t.lostFull != null && t.lostFull > 0) parts.push('排满了没进来 ' + t.lostFull + ' 人');
      if (t.lostRival != null && t.lostRival > 0) parts.push('去了附近对手店的 ' + t.lostRival + ' 人');
      lostLine = parts.length ? ('今天走了的客人里，' + parts.join('、')) : ('今天有 ' + t.lost + ' 位客人等不及先走了');
    } else {
      lostLine = '今天有 ' + t.lost + ' 位客人等不及先走了';
    }
    h += '<div class="kvR"><span>走了的客人</span><b>' + lostLine + '</b></div>';
  }
  /* 评价：今天客人平均打了多少分（只有日统计在才展示平均分） */
  if (t.reviewN > 0 && t.reviewAvg != null) {
    h += '<div class="kvR"><span>今天客人打分</span><b>平均 ' + (Math.round(t.reviewAvg * 10) / 10) + ' 分</b></div>';
  } else if (t.hasDayStats) {
    h += '<div class="kvR"><span>今天客人打分</span><b>今天还没有客人打分</b></div>';
  }
  h += cust2SegProfileHTML(store);
  return h + '</div>';
}

/* ================= 渲染：口碑评价页签 · 今天谁来了（规格 §5.2） =================
 * 由 customers.js 的 custMatrixHTML() 在口碑矩阵下方插入；无日统计返回 ''（不估）。 */
function cust2RepTodayHTML() {
  var all = cust2RepTodayAll();
  if (!all || !all.total) return '';
  var body = CUST2UI_SEGS.map(function (seg) {
    var n = all.bySeg[seg] || 0;
    return CUST2UI_SEG_LABEL[seg] + ' ' + n + ' 人（' + Math.round(n / all.total * 100) + '%）';
  }).join(' · ');
  return '<div class="glass" style="padding:12px 14px;margin-bottom:12px"><div style="font-weight:800;margin-bottom:6px">今天谁来了</div>' +
    '<div style="font-size:12.5px;color:#DCE9F7">' + body + '</div>' +
    '<div style="font-size:12px;color:var(--mut);margin-top:4px">今天一共来了 ' + all.total + ' 位客人。</div></div>';
}

/* ================= 渲染：城市总览商圈卡 · 今天去了谁家（规格 §5.3） =================
 * 由 citypanel-render.js 的商圈表在每行下方插入；对手数没有日统计时只写我们店
 * 的人数，不现编对手数、不拿全市数冒充本商圈。返回纯文本行（调用方包样式）。 */
function cust2ZoneLineHTML(d) {
  var z = cust2ZoneToday(d);
  if (!z) return '';
  if (z.rival == null) return '今天这个商圈我们店来了 ' + z.our + ' 人';
  return '今天这个商圈来了 ' + z.total + ' 人 · 我们店 ' + z.our + ' 人 · 去了附近对手店 ' + z.rival + ' 人';
}


/* v2.46：这家店常来的都是谁（一行，只读 customers 的常客样子；
 * 没有近一周结账数就不写每单花多少，不现编）。 */
function cust2SegProfileHTML(store) {
  try {
    if (typeof custSegProfile !== 'function' || !store) return '';
    var prof = custSegProfile(store.id);
    if (!prof || !prof.rows) return '';
    var top = null;
    for (var i = 0; i < prof.rows.length; i++) if (!top || prof.rows[i].share > top.share) top = prof.rows[i];
    if (!top) return '';
    var line = '常来的以' + top.label + '最多，占客人约 ' + Math.round(top.share * 100) + '%';
    if (top.ticket != null) line += '，每单约花 ¥' + Math.round(top.ticket);
    line += '；' + top.pref + '。';
    if (top.campaign) line += '正对着他们办着「' + _c2uEsc(top.campaign.name) + '」。';
    return '<div class="kvR"><span>常客样子</span><b>' + line + '</b></div>';
  } catch (e) { return ''; }
}

/* ================= 对外对象 ================= */
var CUST2UI = {
  storeToday: cust2StoreToday, zoneToday: cust2ZoneToday, repTodayAll: cust2RepTodayAll,
  storeQueueNote: cust2StoreQueueNote, lunchFeedCheck: cust2LunchFeedCheck,
  waitEstimate: cust2WaitEstimate,
  storeFlowHTML: cust2StoreFlowHTML, repTodayHTML: cust2RepTodayHTML, zoneLineHTML: cust2ZoneLineHTML,
  segProfileHTML: cust2SegProfileHTML,
};
CUST2_UI_READY = true;

/* ================= 拼入点（集成组照此执行，不改本文件） =================
 * CUST2_UI_SPLICE = {
 *   js: 'sandbox/customer/cust2-ui.js 拼在 customer/customers.js 之前（本文件只读
 *     dayStats / flowState，不依赖 CUST2 本体；customers.js 的矩阵插入与
 *     immersion-ui.js 的场景前厅行用 typeof CUST2UI 守卫，未拼入时行为与旧版一致）。
 *     build-twin.mjs 加一条：{ file: "sandbox/customer/cust2-ui.js",
 *     start: "/* ================= 顾客到店 · 界面层（sandbox/customer/cust2-ui.js 拼入，务必与源文件同步改） ================= *\/",
 *     end: "/* ================= 七系统 · customer/customers.js（sandbox/customer/customers.js 拼入，务必与源文件同步改） ================= *\/" }，
 *     拼入位置在 twin.html 里 customers.js 区块之前。',
 *   storeDetail: 'twin.html storeDetail() 里，在 CRISIS.storeBarHTML 插入块之后加：
 *     if (typeof CUST2UI !== "undefined" && CUST2UI.storeFlowHTML) { try {
 *       var _c2Html = CUST2UI.storeFlowHTML(s);
 *       if (_c2Html) { var _c2d = document.createElement("div"); _c2d.innerHTML = _c2Html;
 *         var _g2 = B.querySelector(".grid2");
 *         if (_g2) B.insertBefore(_c2d, _g2); else B.appendChild(_c2d); } } catch (e) {} }
 *     卡片落在店头信息区与「近 14 天营收 / 菜单」两栏之间；店里已有「最新评价」
 *     两条原话，本卡只补今日平均分，不重复贴评价。',
 *   repTab: '不用改 twin.html：customers.js 的 custMatrixHTML() 已在口碑矩阵下方插入
 *     CUST2UI.repTodayHTML()（typeof 守卫），并在流失超 12% 的店行下加一句提醒；
 *     cust2-ui.js 未拼入时矩阵与旧版一字不差。',
 *   cityPanel: 'sandbox/citypanel-render.js 的 cpDistrictRowsHTML 与
 *     cityMarketBlocksHTML 已在每行商圈下方插入 CUST2UI.zoneLineHTML(d)（typeof
 *     守卫）；注意 twin.html 里的 citypanel 区块是手工同步的（不在 build-twin.mjs
 *     清单里，且 twin 版用了 mountChart、多了 EVENTS 段），集成组移植时只搬
 *     zoneLineHTML 调用那几行，不要整文件覆盖。',
 *   feed: '午市动态不在界面层发：模拟组在午市结束（13:00）或日界处调
 *     CUST2UI.lunchFeedCheck(day)，对返回的每家店用现有 feedAdd 发一条
 *     item.text（已是完整文案「XX店午市门口排起了长队，不少客人等不及走了」）；
 *     返回 [] 时不发。注意：触发须日统计记午市流失字段（见下「遗留」③）。',
 * };
 * 遗留（界面组已按规格写死、须模拟组 / 集成组确认）：
 *   ① 午市 / 晚市到店：规格 §5.1 要展示，§2.1 的 dayStats 形状里没有时段字段；
 *      本模块只读 ds.lunch/ds.dinner（或 ds.arrivedBySlot.lunch/dinner），没有就
 *      不展示。模拟组若在日统计里补时段计数（_custTick 里两行累加），本行自动亮起。
 *   ② 商圈对手合计：本模块取各店日统计 rivalBySeg 之和，前提是 rivalBySeg 在日
 *      统计里按需求只记一次（锚点店归属）；若模拟组把它记成别的口径（例如每店都
 *      记一份），本行会多算，须复核。品牌级人数本批不展示（规格 §5.4）。
 *   ③ 午市动态：触发须日统计记午市流失（ds.lunchLost / ds.lostLunch /
 *      ds.lostBySlot.lunch）；字段未落地前 lunchFeedCheck 恒返回 []，动态不发、
 *      也不拿全天流失冒充。
 */
