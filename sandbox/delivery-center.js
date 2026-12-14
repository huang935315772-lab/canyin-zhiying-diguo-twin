/* ================= 总部配送管理中心 · 第 ④ 步（sandbox/delivery-center.js） =================
 * 只读 GAME.state.delivery（sandbox/delivery.js 的契约字段，不改名、不自己存副本）；
 * 派生指标现算（delivCenterAgg / delivStoreAgg / delivProviderBill），写操作走
 * GAME.mut.delivery / GAME.mut.money / 审批引擎 newAppr / execAppr。
 * 文案只写游戏世界里的事（发生了什么、谁做的、有什么影响）。
 * 纯函数（deliv* / dlvKpis）可在 node:vm 测试沙箱里直接加载；DOM 渲染函数
 * （dlvCenterHome / delivStoreBench）只在浏览器里调用，拼入 twin.html
 * （见 sandbox/splice-delivery-center.py），不在测试沙箱里调用。
 *
 * 9 个模块（dlvCenterHome 里的按钮顺序即模块顺序）：
 *   实时配送地图 / 订单调度 / 运力管理 / 配送区域 / 配送时效 /
 *   配送费用 / 配送质量 / 服务商管理 / 数据分析。
 * 门店配送工作台：delivStoreBench(host, store)，挂在单店详情底部。
 */
var DLV_CENTER_MODS = [
  ['map', '实时配送地图'], ['orders', '订单调度'], ['capacity', '运力管理'],
  ['zones', '配送区域'], ['timeliness', '配送时效'], ['fees', '配送费用'],
  ['quality', '配送质量'], ['providers', '服务商管理'], ['analysis', '数据分析'],
  ['platform', '平台运营'],
];
var DLV_SHIFTS = ['早班', '午班', '晚班', '休息'];
var DLV_PROVIDER_TERMS = { sf: '月结 · 30 天', dada: '月结 · 30 天', ss: '周结 · 7 天' };
var dlvMod = 0;

function dlvCenterState() {
  try { if (typeof delivState === 'function') return delivState(); } catch (e) {}
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.delivery : null; } catch (e) { return null; }
}
function dlvMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function dlvStoreName(id) {
  try { if (typeof delivStoreName === 'function') return delivStoreName(id); } catch (e) {}
  try {
    var l = (GAME.state.stores && GAME.state.stores.list) || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].name;
  } catch (e) {}
  return '门店';
}
/* 台账求和 delivLedgerSum 已收归 delivery.js（核心模块唯一来源）：
 * 收入只计已签收单、取消/丢失单收入为 0、收入 − 成本 = 毛利；
 * 本文件与 delivery-ui.js 的费用结算均直接调它，不许各算一套。 */
/* 准时判定与结算口径一致：签收耗时（签收 − 下单）≤ 预计送达即准时。 */
function delivOrderElapsed(o) {
  if (!o || !o.timeline || o.timeline.placed == null) return null;
  var end = (o.state === 'signed' && o.timeline.signed != null) ? o.timeline.signed : null;
  if (end == null) { try { end = (typeof delivNowAbs === 'function') ? delivNowAbs() : null; } catch (e) { end = null; } }
  if (end == null) return null;
  return end - o.timeline.placed;
}
function delivOrderLate(o) {
  var e = delivOrderElapsed(o);
  return e != null && e > (o.etaMin || 0);
}
/* 中心聚合指标（现算）：今日准时率读 stats（结算时维护，精确）；表内准时率、
 * 投诉率读订单表；取消率、损坏率读台账（台账留 800 条，比订单表久）。 */
function delivCenterAgg() {
  var st = dlvCenterState();
  if (!st) return null;
  var orders = st.orders || [], ledger = st.ledger || [], stats = st.stats || {};
  var signed = orders.filter(function (o) { return o.state === 'signed'; });
  var signedLate = signed.filter(delivOrderLate);
  var led = delivLedgerSum(ledger);
  var ledSigned = ledger.filter(function (l) { return l.state === 'signed'; });
  var ledCancel = ledger.filter(function (l) { return l.state === 'cancelled' || l.state === 'lost'; });
  var ledDamaged = ledger.filter(function (l) { return l.anomaly === 'damaged'; });
  var bad = signed.filter(function (o) { return (o.rating || 5) <= 2; });
  var active = orders.filter(function (o) { return (typeof DELIV_ACTIVE_STATES !== 'undefined' ? DELIV_ACTIVE_STATES : ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering']).indexOf(o.state) >= 0; });
  var timeouts = orders.filter(function (o) { return !!o._timeoutFlag; });
  var rated = signed.filter(function (o) { return typeof o.rating === 'number'; });
  var avgRating = rated.length ? Math.round(rated.reduce(function (s, o) { return s + o.rating; }, 0) / rated.length * 10) / 10 : null;
  return {
    todayDeliv: stats.todayDeliv || 0,
    todayOnTime: stats.todayOnTime || 0,
    todayTimeout: stats.todayTimeout || 0,
    todayAnomaly: stats.todayAnomaly || 0,
    todayProfit: stats.todayProfit || 0,
    repurchase: (typeof stats.repurchase === 'number') ? stats.repurchase : (typeof DELIV_REPURCHASE_BASE === 'number' ? DELIV_REPURCHASE_BASE : 41),
    onTimeRate: (stats.todayDeliv || 0) ? Math.round((stats.todayOnTime || 0) / stats.todayDeliv * 100) : 100,
    active: active.length,
    orders: orders.length,
    signed: signed.length,
    signedLate: signedLate.length,
    liveOnTimeRate: signed.length ? Math.round((signed.length - signedLate.length) / signed.length * 100) : 100,
    timeouts: timeouts.length,
    badRate: signed.length ? Math.round(bad.length / signed.length * 1000) / 10 : 0,
    badCount: bad.length,
    cancelRate: ledger.length ? Math.round(ledCancel.length / ledger.length * 1000) / 10 : 0,
    cancelCount: ledCancel.length,
    damageRate: ledSigned.length ? Math.round(ledDamaged.length / ledSigned.length * 1000) / 10 : 0,
    damageCount: ledDamaged.length,
    avgRating: avgRating,
    ledger: led,
    ledgerSigned: ledSigned.length,
    riders: (st.riders || []).length,
    ridersIdle: (st.riders || []).filter(function (r) { return r.status === 'idle'; }).length,
  };
}
/* 单店聚合：订单表 + 台账 + 配送范围 + 本店骑手。 */
function delivStoreAgg(storeId) {
  var st = dlvCenterState();
  if (!st) return null;
  var orders = (st.orders || []).filter(function (o) { return o.storeId === storeId; });
  var led = delivLedgerSum((st.ledger || []).filter(function (l) { return l.storeId === storeId; }));
  var signed = orders.filter(function (o) { return o.state === 'signed'; });
  var late = signed.filter(delivOrderLate);
  var active = orders.filter(function (o) { return (typeof DELIV_ACTIVE_STATES !== 'undefined' ? DELIV_ACTIVE_STATES : ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering']).indexOf(o.state) >= 0; });
  var zone = null;
  (st.zones || []).forEach(function (z) { if (z.storeId === storeId) zone = z; });
  var riders = (st.riders || []).filter(function (r) { return r.storeId === storeId; });
  var rated = signed.filter(function (o) { return typeof o.rating === 'number'; });
  return {
    storeId: storeId, orders: orders.length, active: active.length, signed: signed.length,
    onTimeRate: signed.length ? Math.round((signed.length - late.length) / signed.length * 100) : 100,
    avgRating: rated.length ? Math.round(rated.reduce(function (s, o) { return s + o.rating; }, 0) / rated.length * 10) / 10 : null,
    ledger: led, zone: zone, riders: riders,
  };
}
/* 服务商账单：本月应付第三方费用 = 台账里该服务商的第三方费 + 补贴之和
 * （台账带 provider 字段；旧账没有 provider 的归到“未归属”，不硬摊）。 */
function delivProviderBill(providerId) {
  var st = dlvCenterState();
  if (!st) return null;
  var p = null;
  (st.providers || []).forEach(function (x) { if (x.id === providerId) p = x; });
  if (!p && typeof DELIV_PROVIDERS !== 'undefined') DELIV_PROVIDERS.forEach(function (x) { if (x.id === providerId) p = x; });
  if (!p || providerId === 'self') return null;
  var entries = (st.ledger || []).filter(function (l) { return l.provider === providerId; });
  var unattributed = (st.ledger || []).filter(function (l) { return (l.providerFee || 0) > 0 && !l.provider; });
  var sum = delivLedgerSum(entries);
  var rec = (st._reconciled && st._reconciled[providerId]) || null;
  return {
    provider: p, orders: entries.length, fee: sum.providerFee, subsidy: sum.subsidy,
    payable: sum.providerFee + sum.subsidy, profit: sum.profit,
    unattributed: delivLedgerSum(unattributed), reconciled: rec,
  };
}
/* 账单核对：记下“已对账 + 金额 + 日期”，存在 delivery 域的 _reconciled 里。 */
function delivMarkReconciled(providerId) {
  var st = dlvCenterState();
  if (!st) return null;
  var bill = delivProviderBill(providerId);
  if (!bill) return null;
  if (!st._reconciled) st._reconciled = {};
  var day = 0;
  try { day = (typeof delivNow === 'function') ? delivNow().day : 0; } catch (e) {}
  var rec = { providerId: providerId, amount: bill.payable, orders: bill.orders, day: day, at: (typeof gameTimeStr === 'function') ? gameTimeStr() : _dlvDateTxt(day) };
  st._reconciled[providerId] = rec;
  return rec;
}
/* 配送区域调整申请：只建审批单，不直接改范围。批准后由审批执行（execAppr）
 * 调 delivApplyZoneChange 落地；驳回则范围不动。 */
function delivZoneRequest(storeId, radiusKm, districts, applicant) {
  var st = dlvCenterState();
  if (!st) return null;
  if (typeof newAppr !== 'function') return null;
  var store = (typeof delivStoreById === 'function') ? delivStoreById(storeId) : null;
  if (!store) return null;
  radiusKm = Math.round(+radiusKm || 0);
  if (radiusKm < 1 || radiusKm > 8) return null;
  if (typeof districts === 'string') districts = [districts];
  if (!Array.isArray(districts) || !districts.length) districts = [store.zone || store.city || '广州'];
  districts = districts.map(function (x) { return String(x).trim(); }).filter(function (x) { return !!x; });
  if (!districts.length) return null;
  var zone = null;
  (st.zones || []).forEach(function (z) { if (z.storeId === storeId) zone = z; });
  var oldR = zone ? zone.radiusKm : 3;
  if (zone && zone.radiusKm === radiusKm && (zone.districts || []).join() === districts.join()) return null;
  var who = applicant || '';
  if (!who) {
    try { who = (typeof leadName === 'function' && typeof deptById === 'function') ? leadName(deptById('dlv')) : '周建军'; } catch (e) { who = '周建军'; }
  }
  var a = newAppr('配送区域调整', '配送管理中心', who, 0,
    store.name + '配送范围调整为 ' + radiusKm + ' 公里',
    store.name + '配送范围 ' + oldR + ' 公里 → ' + radiusKm + ' 公里，覆盖 ' + districts.join('、') + '。批准并执行后才生效，执行前门店仍按原范围接单。');
  if (!a) return null;
  a.zoneChange = { storeId: storeId, radiusKm: radiusKm, districts: districts };
  return a;
}
/* 审批执行时落地：改该店配送范围（没有记录就新建一条）。 */
function delivApplyZoneChange(a) {
  if (!a || !a.zoneChange) return false;
  var st = dlvCenterState();
  if (!st) return false;
  var zc = a.zoneChange;
  if (!st.zones) st.zones = [];
  var zone = null;
  st.zones.forEach(function (z) { if (z.storeId === zc.storeId) zone = z; });
  if (!zone) { zone = { storeId: zc.storeId, radiusKm: zc.radiusKm, districts: zc.districts.slice() }; st.zones.push(zone); }
  else { zone.radiusKm = zc.radiusKm; zone.districts = zc.districts.slice(); }
  return true;
}
/* 自营骑手排班：早班 / 午班 / 晚班 / 休息。休息的骑手不再接单（派单会跳过），
 * 手头有单时不能直接休；恢复上班后回到待命。 */
function delivSetRiderShift(riderId, shift) {
  if (DLV_SHIFTS.indexOf(shift) < 0) return false;
  var st = dlvCenterState();
  if (!st) return false;
  var r = null;
  (st.riders || []).forEach(function (x) { if (x.id === riderId) r = x; });
  if (!r) return false;
  if (shift === '休息' && (r.load || 0) > 0) return false;
  r.shift = shift;
  if (shift === '休息') r.status = 'off';
  else if (r.status === 'off') r.status = 'idle';
  return true;
}
/* 自营骑手调拨：换到另一家门店，只跑新店的单。第三方骑手是全市池，不调拨。 */
function delivMoveRider(riderId, storeId) {
  var st = dlvCenterState();
  if (!st) return false;
  var r = null;
  (st.riders || []).forEach(function (x) { if (x.id === riderId) r = x; });
  if (!r || r.provider !== 'self') return false;
  var store = (typeof delivStoreById === 'function') ? delivStoreById(storeId) : null;
  if (!store) return false;
  r.storeId = storeId;
  return true;
}
/* ================= 现在要处理：超时 / 异常 / 投诉处置（v2.21） =================
 * 定案数值：催厨房快 5 分钟不花钱；催骑手每单激励 ¥3、快 3 分钟；
 * 同一单催过后 10 分钟（游戏内）内不能再催，处置台与单店详情共用
 * 同一个冷却（挂订单的 _urgeAtAbs，随订单进存档，见 save.js 配送域
 * 整体克隆）。催骑手的 ¥3 当场扣现金并单独记一条台账（记补贴），
 * 不改该单 cost.subsidy——签收结算不会重复扣，取消也不会把已付的
 * 激励抹掉（与投诉赔偿同一口径）。 */
var DLV_URGE = { kitchenMin: 5, riderMin: 3, riderFee: 3, cooldownMin: 10, compensate: 20 };
var dlvDeskMsg = '';
function dlvNowAbs() {
  try { if (typeof delivNowAbs === 'function') return delivNowAbs(); } catch (e) {}
  try { var t = GAME.state.time; return t.day * 1440 + t.min; } catch (e) { return 0; }
}
function dlvCash() {
  try { if (GAME.sel && typeof GAME.sel.cash === 'function') return GAME.sel.cash(); } catch (e) {}
  try { return GAME.state.money.cash; } catch (e) { return null; }
}
function dlvOrderFind(orderId) {
  var st = dlvCenterState();
  if (!st) return null;
  var found = null;
  (st.orders || []).forEach(function (o) { if (o.id === orderId) found = o; });
  return found;
}
function dlvUrgeCooldownLeft(o, nowAbs) {
  if (!o || typeof o._urgeAtAbs !== 'number') return 0;
  var left = DLV_URGE.cooldownMin - ((nowAbs == null ? dlvNowAbs() : nowAbs) - o._urgeAtAbs);
  return left > 0 ? Math.ceil(left) : 0;
}
/* 这单现在能怎么处置：催厨房（还在做）/ 催骑手（已在路上）/ 改派 /
 * 派骑手（做好了没人接）/ 赔偿 / 道歉。处置台、异常表、单店详情
 * 都认这一份，不各算一套。 */
function dlvDeskFlags(o) {
  var active = ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0;
  var urgeKind = (o.state === 'cooking' || o.state === 'accepted') ? 'kitchen'
    : ((o.state === 'dispatched' || o.state === 'picked' || o.state === 'delivering') && o.riderId) ? 'rider' : null;
  var cooldownLeft = dlvUrgeCooldownLeft(o);
  var compensated = !!(o._complaint && o._complaint.indexOf('已赔偿') >= 0);
  var elapsed = delivOrderElapsed(o);
  var overdue = active && elapsed != null && elapsed > (o.etaMin || 0);
  var trouble = !!o.anomaly || !!o._timeoutFlag || overdue || (typeof o.rating === 'number' && o.rating <= 2);
  return {
    active: active, urgeKind: urgeKind, cooldownLeft: cooldownLeft,
    canUrge: !!urgeKind && cooldownLeft === 0 && (o._t || 0) > 1,
    canReassign: o.state === 'dispatched' || o.state === 'picked',
    canDispatch: o.state === 'ready' && o.type !== 'pickup',
    canCompensate: !compensated && trouble,
    canApologize: !o._complaint && trouble,
    /* v2.81 提前认账升级：已超预计、还没自动超时（超预计 10 分钟）
     * 的在途单才有这颗钮；自动超时后补偿已记，不再给钮防重复赔。 */
    canEscalateTimeout: active && !o._timeoutFlag && overdue,
    elapsedMin: elapsed,
  };
}
/* 处置队列：超时单最上面（超得越久越靠前），然后异常与出餐慢的单，
 * 然后顾客投诉单（已签收评了低分、还没处理过的）。没事的单不进来；
 * 已道歉/已赔偿的投诉单不再占地方。 */
function delivDeskQueue() {
  var st = dlvCenterState();
  if (!st) return [];
  var out = [];
  (st.orders || []).forEach(function (o) {
    var f = dlvDeskFlags(o);
    var elapsed = delivOrderElapsed(o);
    var overdue = (elapsed != null) ? elapsed - (o.etaMin || 0) : null;
    var kind = null, tier = 9, label = '';
    if (f.active && (o._timeoutFlag || (overdue != null && overdue > 0))) {
      kind = 'timeout'; tier = 0;
      label = (overdue != null && overdue > 0) ? '已超时 ' + Math.round(overdue) + ' 分钟' : '已超时';
    } else if (f.active && o.anomaly) {
      kind = 'anomaly'; tier = 1; label = dlvAnomalyCn(o);
    } else if (f.active && (o.state === 'cooking' || o.state === 'accepted') && (o._cookMin || 0) >= 15) {
      kind = 'slow'; tier = 1; label = '出餐慢，预计做 ' + Math.round(o._cookMin) + ' 分钟';
    } else if (!f.active && !o._complaint && ((typeof o.rating === 'number' && o.rating <= 2) || (o.anomaly && o.anomaly.type === 'complaint'))) {
      kind = 'complaint'; tier = 2;
      label = (typeof o.rating === 'number') ? '顾客只给了 ' + o.rating + ' 分' : '顾客投诉了';
    } else return;
    out.push({
      id: o.id, orderId: o.id, order: o, kind: kind, tier: tier, label: label,
      elapsedMin: elapsed, overdueMin: overdue,
      canUrge: f.canUrge, urgeKind: f.urgeKind, cooldownLeft: f.cooldownLeft,
      canReassign: f.canReassign, canDispatch: f.canDispatch,
      canCompensate: f.canCompensate, canApologize: f.canApologize,
    });
  });
  out.sort(function (x, y) {
    if (x.tier !== y.tier) return x.tier - y.tier;
    var ox = x.overdueMin == null ? -999 : x.overdueMin, oy = y.overdueMin == null ? -999 : y.overdueMin;
    if (oy !== ox) return oy - ox;
    var ex = x.elapsedMin == null ? -1 : x.elapsedMin, ey = y.elapsedMin == null ? -1 : y.elapsedMin;
    if (ey !== ex) return ey - ex;
    return (y.order.amount || 0) - (x.order.amount || 0);
  });
  return out;
}
/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _dlvDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _dlvMarkUrged(o, kind) {
  o._urgeAtAbs = dlvNowAbs();
  o._urgeCount = (o._urgeCount || 0) + 1;
  o._lastUrgeKind = kind;
  o._urged = (o._urged || 0) + 1;
}
/* 催一单：还在做 → 催厨房，剩余制作时间减 5 分钟，不花钱；
 * 已在路上 → 催骑手，激励 ¥3 当场扣现金记进配送成本，剩余路程
 * 减 3 分钟、预计送达跟着减 3 分钟（下限 1 分钟；预计送达不减到
 * 会把这单催成超时赔付的位置）。现金不够、刚催过、马上就到，
 * 都先说清原因，一分钱不动、时间也不动。 */
function delivUrgeOrder(orderId) {
  var st = dlvCenterState();
  var o = dlvOrderFind(orderId);
  if (!st || !o) return { ok: false, reason: 'notfound', msg: '没找到这单，可能已经完结了。' };
  var f = dlvDeskFlags(o);
  if (!f.urgeKind) {
    var why = o.state === 'placed' ? '这单还没进厨房，厨房接了单再催。'
      : o.state === 'ready' ? (o.type === 'pickup' ? '这单等顾客来取，不用催。' : '这单做好了还没骑手接，先派一位骑手。')
      : '这单已经完结了，不用再催。';
    return { ok: false, reason: 'state', msg: why };
  }
  if (f.cooldownLeft > 0) return { ok: false, reason: 'cooldown', cooldownLeft: f.cooldownLeft, msg: o.id + ' 刚催过，再等 ' + f.cooldownLeft + ' 分钟再催，催太勤厨房和骑手都吃不消。' };
  if (!((o._t || 0) > 1)) return { ok: false, reason: 'soon', msg: o.id + (f.urgeKind === 'kitchen' ? ' 马上出餐了，不用催。' : ' 马上就到了，不用再花激励钱。') };
  var tBefore = o._t, etaBefore = o.etaMin || 0;
  if (f.urgeKind === 'kitchen') {
    o._t = Math.max(1, o._t - DLV_URGE.kitchenMin);
    _dlvMarkUrged(o, 'kitchen');
    return { ok: true, kind: 'kitchen', orderId: o.id, cost: 0, minutes: tBefore - o._t, tBefore: tBefore, tAfter: o._t, etaBefore: etaBefore, etaAfter: o.etaMin, msg: '✔ 已催厨房：' + o.id + ' 优先赶做，预计快 ' + (tBefore - o._t) + ' 分钟出餐，不花钱。' };
  }
  var cash = dlvCash();
  if (cash != null && cash < DLV_URGE.riderFee) return { ok: false, reason: 'cash', cash: cash, need: DLV_URGE.riderFee, msg: '账上现金只有 ' + dlvMoney(cash) + '，催骑手激励要 ¥' + DLV_URGE.riderFee + '，先看看现金再催。' };
  if (!GAME || !GAME.mut || !GAME.mut.money || !GAME.mut.money.spend || !GAME.mut.money.spend(DLV_URGE.riderFee, '催骑手激励：' + o.id)) {
    return { ok: false, reason: 'cash', cash: cash, need: DLV_URGE.riderFee, msg: '现金不够付 ¥' + DLV_URGE.riderFee + ' 激励，这单先没催。' };
  }
  o._t = Math.max(1, o._t - DLV_URGE.riderMin);
  var etaTarget = Math.max(1, etaBefore - DLV_URGE.riderMin);
  var elapsed = delivOrderElapsed(o);
  if (elapsed != null && !o._timeoutFlag) etaTarget = Math.max(etaTarget, Math.min(etaBefore, elapsed - 9));
  o.etaMin = etaTarget;
  _dlvMarkUrged(o, 'rider');
  o._urgeSpend = (o._urgeSpend || 0) + DLV_URGE.riderFee;
  var day = 0;
  try { day = (typeof delivNow === 'function') ? delivNow().day : 0; } catch (e) {}
  st.ledger.push({ id: o.id + '-催' + o._urgeCount, day: day, storeId: o.storeId, type: o.type, provider: o.provider || null, amount: 0, fee: 0, providerFee: 0, subsidy: DLV_URGE.riderFee, compensation: 0, total: DLV_URGE.riderFee, profit: -DLV_URGE.riderFee, rating: null, anomaly: null, state: 'signed' });
  if (st.ledger.length > 800) st.ledger.splice(0, st.ledger.length - 800);
  if (st.stats) st.stats.todayProfit = (st.stats.todayProfit || 0) - DLV_URGE.riderFee;
  var riderName = '';
  (st.riders || []).forEach(function (r) { if (r.id === o.riderId) riderName = r.name; });
  return { ok: true, kind: 'rider', orderId: o.id, cost: DLV_URGE.riderFee, minutes: tBefore - o._t, etaMinutes: etaBefore - o.etaMin, tBefore: tBefore, tAfter: o._t, etaBefore: etaBefore, etaAfter: o.etaMin, riderName: riderName, msg: '✔ 已催骑手' + (riderName ? ' ' + riderName : '') + '：' + o.id + ' 预计快 ' + (tBefore - o._t) + ' 分钟送到，激励 ¥' + DLV_URGE.riderFee + ' 已扣，记进配送成本。' };
}
/* 催单 / 加派厨师（单店详情底部沿用）：本店正在做的单，剩余制作
 * 时间各减 5 分钟（厨房优先赶这批），返回实际催到的单数。刚催过
 * 的单跳过——与处置台同一单同一个冷却，两处不会连催。 */
function delivUrgeCooking(storeId) {
  var st = dlvCenterState();
  if (!st) return 0;
  var n = 0;
  (st.orders || []).forEach(function (o) {
    if (o.storeId !== storeId) return;
    if (o.state !== 'cooking' && o.state !== 'accepted') return;
    if (!((o._t || 0) > 1)) return;
    if (dlvUrgeCooldownLeft(o) > 0) return;
    o._t = Math.max(1, o._t - DLV_URGE.kitchenMin);
    _dlvMarkUrged(o, 'kitchen');
    n++;
  });
  return n;
}
/* 一键催全部超时单：先算清能催几单、共花多少钱（催厨房不花钱，
 * 催骑手每单 ¥3），现金不够整批不催、不催一半。 */
function delivUrgeAllTimeoutPlan() {
  var queue = delivDeskQueue().filter(function (x) { return x.kind === 'timeout'; });
  var urgeable = queue.filter(function (x) { return x.canUrge; });
  var riderCount = urgeable.filter(function (x) { return x.urgeKind === 'rider'; }).length;
  var cost = riderCount * DLV_URGE.riderFee;
  var cash = dlvCash();
  return {
    timeoutCount: queue.length, count: urgeable.length,
    kitchenCount: urgeable.length - riderCount, riderCount: riderCount,
    skipped: queue.length - urgeable.length, cost: cost, cash: cash,
    affordable: cash == null || cash >= cost,
    ids: urgeable.map(function (x) { return x.id; }),
  };
}
function delivUrgeAllTimeout() {
  var plan = delivUrgeAllTimeoutPlan();
  if (!plan.count) return { ok: false, reason: 'empty', plan: plan, count: 0, cost: 0, msg: plan.timeoutCount ? '超时的单刚都催过或马上就到，先等几分钟再催。' : '现在没有超时的单，不用催。' };
  if (!plan.affordable) return { ok: false, reason: 'cash', plan: plan, count: 0, cost: plan.cost, cash: plan.cash, msg: '账上现金只有 ' + dlvMoney(plan.cash) + '，一键催这 ' + plan.count + ' 单要 ¥' + plan.cost + '，先看看现金再催，一单都没动。' };
  var done = 0, spent = 0;
  plan.ids.forEach(function (id) {
    var r = delivUrgeOrder(id);
    if (r && r.ok) { done++; spent += r.cost || 0; }
  });
  return { ok: done > 0, plan: plan, count: done, cost: spent, kitchenCount: plan.kitchenCount, riderCount: plan.riderCount, skipped: plan.skipped, msg: '✔ 已一键催 ' + done + ' 单超时单' + (spent ? '，激励共 ¥' + spent + ' 已扣' : '，没花钱') + (plan.skipped ? '；另有 ' + plan.skipped + ' 单刚催过或还没法催，先放一放' : '') + '。' };
}
/* 骑手花名册「催一下」：催这位骑手手头最急的那单（超时的先催）。 */
function delivUrgeRider(riderId) {
  var st = dlvCenterState();
  if (!st) return { ok: false, reason: 'notfound', msg: '配送数据还没就绪，稍后再催。' };
  var mine = (st.orders || []).filter(function (o) {
    return o.riderId === riderId && ['dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0;
  });
  if (!mine.length) return { ok: false, reason: 'idle', msg: '这位骑手手头没有正在送的单，不用催。' };
  mine.sort(function (x, y) {
    var ex = delivOrderElapsed(x), ey = delivOrderElapsed(y);
    var ox = (ex == null ? -999 : ex - (x.etaMin || 0)), oy = (ey == null ? -999 : ey - (y.etaMin || 0));
    if (oy !== ox) return oy - ox;
    return (x._t || 0) - (y._t || 0);
  });
  return delivUrgeOrder(mine[0].id);
}
/* 改派：走 GAME.mut.delivery.reassignOrder（store.js 的委托名；
 * 旧代码写的 reassign 不存在，点了只会报改派失败）。 */
function dlvReassign(orderId) {
  try { if (GAME.mut && GAME.mut.delivery && typeof GAME.mut.delivery.reassignOrder === 'function') return GAME.mut.delivery.reassignOrder(orderId); } catch (e) {}
  try { if (typeof delivReassignOrder === 'function') return delivReassignOrder(orderId); } catch (e) {}
  return null;
}
function dlvDispatch(orderId) {
  try { if (GAME.mut && GAME.mut.delivery && typeof GAME.mut.delivery.dispatchOrder === 'function') return GAME.mut.delivery.dispatchOrder(orderId); } catch (e) {}
  try { if (typeof delivDispatchOrder === 'function') return delivDispatchOrder(orderId); } catch (e) {}
  return null;
}
/* 处理顾客配送投诉：道歉只留记录；赔偿走现金（GAME.mut.money.spend），
 * 现金一出就单独记一条台账，不改该单成本——签收与取消都不会重复记、不会覆盖。 */
function delivComplaint(orderId, action, amount) {
  var st = dlvCenterState();
  if (!st) return null;
  var o = (typeof delivOrderById === 'function') ? delivOrderById(orderId) : null;
  if (!o) return null;
  if (action === 'apologize') {
    o._complaint = '已致歉';
    if (o.anomaly) o.anomaly.handled = (o.anomaly.handled ? o.anomaly.handled + '；' : '') + '已向顾客致歉';
    return { ok: true, kind: 'apologize' };
  }
  if (action === 'compensate') {
    amount = Math.round(+amount || 0);
    if (amount < 1 || amount > 200) return { ok: false, reason: 'amount' };
    if (!GAME || !GAME.mut || !GAME.mut.money || !GAME.mut.money.spend) return { ok: false, reason: 'money' };
    if (!GAME.mut.money.spend(amount, '配送投诉赔偿：' + o.id)) return { ok: false, reason: 'cash' };
    o._complaint = '已赔偿 ¥' + amount;
    if (o.anomaly) o.anomaly.handled = (o.anomaly.handled ? o.anomaly.handled + '；' : '') + '已赔偿顾客 ¥' + amount;
    /* 现金一出就单独记一条台账（不改该单 cost.compensation，避免订单后续
     * 取消时被覆盖、钱出了账上却没有；签收时该单也不再重复记这笔赔偿）。 */
    var day = 0;
    try { day = (typeof delivNow === 'function') ? delivNow().day : 0; } catch (e) {}
    st.ledger.push({ id: o.id + '-赔', day: day, storeId: o.storeId, type: o.type, provider: o.provider || null, amount: 0, fee: 0, providerFee: 0, subsidy: 0, compensation: amount, total: amount, profit: -amount, rating: null, anomaly: 'complaint', state: 'signed' });
    if (st.ledger.length > 800) st.ledger.splice(0, st.ledger.length - 800);
    return { ok: true, kind: 'compensate', amount: amount };
  }
  return null;
}
/* 部门工作台页眉指标（deptWorkbench 调）：今日配送 / 准时率 / 在途 / 复购率。 */
function dlvKpis() {
  var a = delivCenterAgg();
  if (!a) return [['今日配送', '—'], ['准时率', '—'], ['在途订单', '—'], ['复购率', '—']];
  return [['今日配送', a.todayDeliv + ' 单'], ['准时率', a.onTimeRate + '%'], ['在途订单', a.active + ' 单'], ['复购率', a.repurchase + '%']];
}

/* ================= 界面：总部配送管理中心工作台 ================= */
function dlvRiderStatus(r) {
  return r.status === 'idle' ? '待命' : r.status === 'off' ? '休息' : r.status === 'toStore' ? '去门店取餐' : r.status === 'toCustomer' ? '送往顾客' : '忙碌';
}
function dlvAnomalyCn(o) {
  if (!o || !o.anomaly) return '—';
  try { if (typeof DELIV_ANOMALY_LABEL !== 'undefined' && DELIV_ANOMALY_LABEL[o.anomaly.type]) return DELIV_ANOMALY_LABEL[o.anomaly.type]; } catch (e) {}
  return o.anomaly.type || '—';
}
/* 处置按钮（一行单能用的才给）：处置台、订单调度、异常监控共用。 */
function dlvDeskButtonsHTML(o) {
  var f = dlvDeskFlags(o);
  var btns = [];
  if (f.urgeKind === 'kitchen') btns.push('<button class="actBtn" data-desk-urge="' + o.id + '"' + (f.canUrge ? '' : ' disabled') + '>' + (f.cooldownLeft > 0 ? '刚催过 · ' + f.cooldownLeft + ' 分钟后再催' : '催厨房') + '</button>');
  if (f.urgeKind === 'rider') btns.push('<button class="actBtn" data-desk-urge="' + o.id + '"' + (f.canUrge ? '' : ' disabled') + '>' + (f.cooldownLeft > 0 ? '刚催过 · ' + f.cooldownLeft + ' 分钟后再催' : '催骑手 ¥' + DLV_URGE.riderFee) + '</button>');
  if (f.canDispatch) btns.push('<button class="actBtn" data-desk-dispatch="' + o.id + '">派骑手</button>');
  if (f.canReassign) btns.push('<button class="actBtn blue" data-desk-reassign="' + o.id + '">改派</button>');
  if (f.canEscalateTimeout) btns.push('<button class="actBtn" data-desk-escalate="' + o.id + '" title="已经超了预计送达。现在提前认账补顾客 ¥10，顾客气消一些，签收评分少扣一分；等自动超时就没这个好处">升级处理 · 补偿顾客 ¥10</button>');
  if (f.canApologize) btns.push('<button class="actBtn blue" data-desk-apo="' + o.id + '">道歉</button>');
  if (f.canCompensate) btns.push('<button class="actBtn blue" data-desk-comp="' + o.id + '">赔偿 ¥' + DLV_URGE.compensate + '</button>');
  return btns.join(' ');
}
function dlvConfirm(text) {
  try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text); } catch (e) {}
  try { if (typeof confirm === 'function') return !!confirm(text); } catch (e) {}
  return true;
}
/* 「现在要处理」处置台：配送中心首页顶部，超时/异常/投诉置顶排，
 * 每行直接处置，不用钻进单店详情。 */
function dlvDeskHTML() {
  var msg = dlvDeskMsg;
  dlvDeskMsg = ''; /* 回话只在处置后重画的那一次出现，不常驻 */
  var queue = delivDeskQueue();
  var plan = delivUrgeAllTimeoutPlan();
  var st = dlvCenterState();
  var riders = (st && st.riders) || [];
  var shown = queue.slice(0, 12);
  var rows = shown.map(function (x) {
    var o = x.order;
    var r = null;
    riders.forEach(function (y) { if (y.id === o.riderId) r = y; });
    var timeTxt = (x.elapsedMin != null) ? '已用 ' + Math.round(x.elapsedMin) + ' / 预计 ' + Math.round(o.etaMin || 0) + ' 分钟' : '预计 ' + Math.round(o.etaMin || 0) + ' 分钟';
    return '<tr><td>' + o.id + '</td><td>' + dlvStoreName(o.storeId) + '</td><td><b' + (x.kind === 'timeout' ? ' style="color:#FF9D9D"' : '') + '>' + x.label + '</b></td><td>' + (typeof delivStateCn === 'function' ? delivStateCn(o.state) : o.state) + '</td><td>' + (r ? r.name : (x.canDispatch || o.state === 'ready' ? '待派单' : '—')) + '</td><td class="r">' + timeTxt + '</td><td class="r">¥' + o.amount + '</td><td class="r">' + dlvDeskButtonsHTML(o) + '</td></tr>';
  }).join('');
  var batchBtn = plan.count
    ? '<button class="actBtn" data-desk-urgeall="1">一键催全部超时单（' + plan.count + ' 单' + (plan.cost ? ' · ¥' + plan.cost : ' · 不花钱') + '）</button>'
    : (plan.timeoutCount ? '<span style="font-size:12px;color:var(--mut);font-weight:700">超时的单刚都催过，先等几分钟</span>' : '');
  return '<div class="miniCard glass" id="dlvDesk" style="margin-bottom:12px"><h4>现在要处理' + (queue.length ? ' · ' + queue.length + ' 单' : '') + '</h4>' +
    (queue.length
      ? '<div class="cpNote" style="margin:6px 0">超时和出问题的单都在这里，最急的排最上面。催厨房不花钱，催骑手每单给 ¥' + DLV_URGE.riderFee + ' 激励、预计快 ' + DLV_URGE.riderMin + ' 分钟送到；同一单催过后 ' + DLV_URGE.cooldownMin + ' 分钟内不能再催。已经超了预计送达的单，趁还没自动超时先点「升级处理」提前认账补顾客 ¥10，顾客气消一些、签收评分少扣一分；拖到自动超时，补偿照赔，好感就没了。</div>' +
        '<div class="toolRow">' + batchBtn + '<span class="cnt dlvDeskMsg">' + msg + '</span></div>' +
        '<table class="pl"><tr><th>单号</th><th>门店</th><th>情况</th><th>状态</th><th>骑手</th><th class="r">时间</th><th class="r">金额</th><th class="r"></th></tr>' + rows + '</table>' +
        (queue.length > shown.length ? '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">后面还有 ' + (queue.length - shown.length) + ' 单，先把上面这些处理掉。</div>' : '')
      : '<div style="font-size:12px;color:var(--mut);font-weight:700">现在没有要处理的单，配送顺畅。</div><span class="cnt dlvDeskMsg">' + msg + '</span>') +
    '</div>';
}
/* 给处置按钮接线：root 是装着按钮的容器，rerender 是处置后重画
 * 当前页的函数（中心首页 / 今日订单各传自己的）。 */
function dlvDeskBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (msg) {
    dlvDeskMsg = msg || '';
    if (typeof rerender === 'function') { rerender(); return; }
    var m = root.querySelector ? root.querySelector('.dlvDeskMsg') : null;
    if (m) m.textContent = dlvDeskMsg;
  };
  root.querySelectorAll('[data-desk-urge]').forEach(function (b) {
    b.addEventListener('click', function () { var r = delivUrgeOrder(b.dataset.deskUrge); done(r ? r.msg : '催单失败，请再试一次。'); });
  });
  root.querySelectorAll('[data-desk-escalate]').forEach(function (b) {
    b.addEventListener('click', function () {
      var ok281 = false;
      try {
        ok281 = !!(GAME && GAME.mut && GAME.mut.delivery &&
          GAME.mut.delivery.anomalyHandle(b.dataset.deskEscalate, 'timeout'));
      } catch (e) { ok281 = false; }
      done(ok281
        ? '✔ ' + b.dataset.deskEscalate + ' 已提前认账升级处理，补偿顾客 ¥10（签收时扣）；顾客先收到致歉与补偿，签收评分少扣一分。'
        : '这单眼下升级不了：还没超预计送达，或已经升级处理过了，钱一分没动。');
    });
  });
  root.querySelectorAll('[data-desk-reassign]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = dlvReassign(b.dataset.deskReassign);
      done(r ? '✔ ' + b.dataset.deskReassign + ' 已改派给 ' + r.name + '，他重新赶去门店取餐。' : '改派失败：现在没有空闲骑手可接，请稍后再试。');
    });
  });
  root.querySelectorAll('[data-desk-dispatch]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = dlvDispatch(b.dataset.deskDispatch);
      done(r ? '✔ ' + b.dataset.deskDispatch + ' 已派给 ' + r.name + '，他正在赶去门店取餐。' : '派单失败：现在没有空闲骑手可接，请稍后再试。');
    });
  });
  root.querySelectorAll('[data-desk-apo]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = delivComplaint(b.dataset.deskApo, 'apologize');
      done(r && r.ok ? '✔ 已向顾客致歉，记在这单上了。' : '处理失败，请再试一次。');
    });
  });
  root.querySelectorAll('[data-desk-comp]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = delivComplaint(b.dataset.deskComp, 'compensate', DLV_URGE.compensate);
      done(r && r.ok ? '✔ 已赔偿顾客 ¥' + DLV_URGE.compensate + '，现金已扣，记进配送成本。' : (r && r.reason === 'cash' ? '现金不够，赔不了 ¥' + DLV_URGE.compensate + '，请先看看现金。' : '处理失败，请再试一次。'));
    });
  });
  root.querySelectorAll('[data-desk-urgeall]').forEach(function (b) {
    b.addEventListener('click', function () {
      var plan = delivUrgeAllTimeoutPlan();
      if (!plan.count) { done(plan.timeoutCount ? '超时的单刚都催过或马上就到，先等几分钟再催。' : '现在没有超时的单，不用催。'); return; }
      if (!plan.affordable) { done('账上现金只有 ' + dlvMoney(plan.cash) + '，一键催这 ' + plan.count + ' 单要 ¥' + plan.cost + '，先看看现金再催，一单都没动。'); return; }
      var text = '一键催全部超时单？\n现在能催的超时单 ' + plan.count + ' 单：催厨房 ' + plan.kitchenCount + ' 单不花钱，催骑手 ' + plan.riderCount + ' 单，每单激励 ¥' + DLV_URGE.riderFee + '，共花 ¥' + plan.cost + '。' +
        (plan.skipped ? '\n另有 ' + plan.skipped + ' 单刚催过或还没法催，这次不动。' : '') +
        '\n催过的单 ' + DLV_URGE.cooldownMin + ' 分钟内不能再催。';
      if (!dlvConfirm(text)) return;
      var r = delivUrgeAllTimeout();
      done(r ? r.msg : '一键催单失败，请再试一次。');
    });
  });
}
function dlvKpiRow(cards) {
  return '<div class="kpiRow">' + cards.map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
}
function dlvCenterHome(el, B, d) {
  var mods = (d.mods && d.mods.length) ? d.mods : DLV_CENTER_MODS.map(function (m) { return { t: m[1], sp: 'dlv' + m[0] }; });
  if (dlvMod >= mods.length) dlvMod = 0;
  var myAppr = [];
  try { if (typeof seedAppr === 'function') seedAppr(); myAppr = APPR.filter(function (a) { return a.dept === d.name && a.status === '待审批'; }); } catch (e) {}
  el.innerHTML = dlvDeskHTML() +
    '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' + mods.map(function (m, i) { return '<button class="actBtn' + (i === dlvMod ? '' : ' blue') + '" data-dlvmod="' + i + '">' + m.t + '</button>'; }).join('') + '</div>' +
    '<div class="grid2" style="grid-template-columns:1.9fr 1fr;align-items:start"><div class="miniCard glass" id="dlvModBody"></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>本部门待审批（' + myAppr.length + '）</h4><div id="dAppr">' + (myAppr.length ? myAppr.map(function (a) { return '<div class="kvR"><span>' + a.no + ' · ' + a.type + ' · ' + a.title + '<br><small style="color:var(--mut)">申请人 ' + a.applicant + (a.amount ? ' · ' + dlvMoney(a.amount) : '') + ' · 当前：' + ((typeof curLevel === 'function' && curLevel(a)) ? curLevel(a).role + ' ' + curLevel(a).name : '') + '</small></span><button class="actBtn" data-dap="' + a.id + '">批准</button></div>'; }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">暂无待审批 · 可到审批中心发起</div>') + '</div></div>' +
    '<div class="miniCard glass"><h4>本部门项目</h4>' + (d.proj || []).map(function (p) { return '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:8px">' + p[0] + ' · ' + p[1] + '%</div><div class="bar2 blue"><i style="width:' + p[1] + '%"></i></div>'; }).join('') + '</div></div></div>';
  el.querySelectorAll('[data-dlvmod]').forEach(function (b) { b.addEventListener('click', function () { dlvMod = +b.dataset.dlvmod; dlvCenterHome(el, B, d); }); });
  el.querySelectorAll('[data-dap]').forEach(function (b) { b.addEventListener('click', function () { if (typeof apprAct === 'function') apprAct(+b.dataset.dap, 'approve', '同意'); deptWorkbench(B, d, 0); }); });
  var desk = el.querySelector('#dlvDesk');
  if (desk) dlvDeskBind(desk, function () { dlvCenterHome(el, B, d); });
  var body = el.querySelector('#dlvModBody');
  if (body) dlvModRender(body, el, B, d, mods[dlvMod]);
}
function dlvModRender(body, el, B, d, mod) {
  var key = (mod && mod.sp) ? mod.sp.replace(/^dlv/, '') : '';
  if (key === 'map') return dlvModMap(body, el, B, d);
  if (key === 'orders') return dlvModOrders(body, el, B, d);
  if (key === 'capacity') return dlvModCapacity(body, el, B, d);
  if (key === 'zones') return dlvModZones(body, el, B, d);
  if (key === 'timeliness') return dlvModTimeliness(body, el, B, d);
  if (key === 'fees') return dlvModFees(body, el, B, d);
  if (key === 'quality') return dlvModQuality(body, el, B, d);
  if (key === 'providers') return dlvModProviders(body, el, B, d);
  if (key === 'analysis') return dlvModAnalysis(body, el, B, d);
  if (key === 'platform') {
    if (typeof platCenterHome === 'function') { platCenterHome(body, B, d); return; }
    body.innerHTML = '<h4>平台运营</h4><div style="font-size:12px;color:var(--mut);font-weight:700">尚未入驻任何平台，可先从谈判桌看看条件。</div>';
    return;
  }
  body.innerHTML = '<h4>' + (mod ? mod.t : '配送管理') + '</h4>';
}
/* ① 实时配送地图：调地图工人的 DeliveryMap 图层；未拼入时用守卫 + 实时列表兜底。 */
function dlvModMap(body, el, B, d) {
  var st = dlvCenterState();
  var a = delivCenterAgg();
  var mapReady = (typeof DeliveryMap !== 'undefined' && DeliveryMap && typeof DeliveryMap.refresh === 'function');
  var actives = (st && st.orders ? st.orders : []).filter(function (o) { return ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0; });
  var riders = (st && st.riders) || [];
  var orows = actives.slice(0, 12).map(function (o) {
    var r = null;
    riders.forEach(function (x) { if (x.id === o.riderId) r = x; });
    return '<tr><td>' + o.id + '</td><td>' + dlvStoreName(o.storeId) + '</td><td>' + (r ? r.name : '待派单') + '</td><td>' + (typeof delivStateCn === 'function' ? delivStateCn(o.state) : o.state) + '</td><td class="r">' + o.etaMin + ' 分钟</td><td>' + dlvAnomalyCn(o) + '</td></tr>';
  }).join('');
  var rrows = riders.slice(0, 12).map(function (r) {
    return '<tr><td>' + r.name + '</td><td>' + (r.provider === 'self' ? '自营' : (typeof delivProviderName === 'function' ? delivProviderName(r.provider) : r.provider)) + '</td><td>' + dlvRiderStatus(r) + '</td><td class="r">' + (r.load || 0) + ' 单</td><td class="r">' + (r.rating || 0).toFixed(1) + ' 分</td></tr>';
  }).join('');
  body.innerHTML = '<h4>实时配送地图</h4>' +
    dlvKpiRow([['在途订单', (a ? a.active : 0) + ' 单', '正在做与正在送的单'], ['在线骑手', (a ? a.ridersIdle : 0) + ' 人待命', '共 ' + (a ? a.riders : 0) + ' 名骑手'], ['今日配送', (a ? a.todayDeliv : 0) + ' 单', '准时率 ' + (a ? a.onTimeRate : 100) + '%']]) +
    '<div class="cpNote" style="margin:8px 0">' + (mapReady ? '地图图层已接上：骑手位置、配送路线与配送区都在城市地图上实时画出来。' : '城市地图的配送图层正在接线，这里先看实时列表；图层接好后，同一页直接在地图上看骑手与路线。') + '</div>' +
    '<div class="toolRow"><button class="actBtn" id="dlvOpenMap">在城市地图上看</button><span class="cnt" id="dlvMapMsg"></span></div>' +
    '<h4 style="margin-top:12px">在途订单 · ' + actives.length + ' 单</h4><table class="pl"><tr><th>单号</th><th>门店</th><th>骑手</th><th>状态</th><th class="r">预计送达</th><th>异常</th></tr>' + (orows || '<tr><td colspan="6">现在没有在途的单</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">骑手位置 · ' + riders.length + ' 人</h4><table class="pl"><tr><th>骑手</th><th>归属</th><th>状态</th><th class="r">手头</th><th class="r">评分</th></tr>' + (rrows || '<tr><td colspan="5">暂无骑手</td></tr>') + '</table>';
  var btn = body.querySelector('#dlvOpenMap');
  if (btn) btn.addEventListener('click', function () {
    if (mapReady) { try { DeliveryMap.refresh(); } catch (e) {} }
    var msg = body.querySelector('#dlvMapMsg');
    if (msg) msg.textContent = mapReady ? '✔ 已刷新地图上的骑手与路线，正在打开城市地图。' : '地图图层还在接线，先在列表里看实时位置。';
    if (mapReady) {
      try { if (typeof closeSheet === 'function') closeSheet(); } catch (e) {}
      try { if (typeof openSheet === 'function') { openSheet('map', '城市地图'); return; } } catch (e) {}
      var rail = document.querySelectorAll('#rail button');
      if (rail && rail[0]) rail[0].click();
    }
  });
}
/* ② 订单调度：超时与高价值单置顶，每行可直接催单 / 改派 / 赔偿。 */
function dlvModOrders(body, el, B, d) {
  var st = dlvCenterState();
  var orders = (st && st.orders) || [];
  var actives = orders.filter(function (o) { return ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0; });
  var waiting = actives.filter(function (o) { return !o.riderId; }).length;
  var third = actives.filter(function (o) { return o.provider && o.provider !== 'self'; }).length;
  actives.sort(function (x, y) {
    var kx = x._timeoutFlag ? 0 : (x.anomaly ? 1 : 2), ky = y._timeoutFlag ? 0 : (y.anomaly ? 1 : 2);
    if (kx !== ky) return kx - ky;
    return (y.amount || 0) - (x.amount || 0);
  });
  var rows = actives.slice(0, 15).map(function (o) {
    return '<tr><td>' + o.id + '</td><td>' + dlvStoreName(o.storeId) + '</td><td class="r">¥' + o.amount + '</td><td>' + (typeof delivStateCn === 'function' ? delivStateCn(o.state) : o.state) + '</td><td>' + (o.riderId ? (function () { var r = null; (st.riders || []).forEach(function (x) { if (x.id === o.riderId) r = x; }); return r ? r.name : '—'; })() : '待派单') + '</td><td class="r">' + o.etaMin + ' 分钟</td><td>' + (o._timeoutFlag ? '<b style="color:#FF9D9D">超时</b>' : dlvAnomalyCn(o)) + '</td><td class="r">' + dlvDeskButtonsHTML(o) + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>订单调度</h4>' +
    dlvKpiRow([['在途', actives.length + ' 单', '超时与异常的单排在最前面'], ['待派单', waiting + ' 单', '还没有骑手的单'], ['第三方在送', third + ' 单', '顺丰同城 · 达达 · 闪送'], ['今日超时', ((st.stats || {}).todayTimeout || 0) + ' 单', '超时自动升级并补偿顾客 ¥10']]) +
    '<div class="cpNote" style="margin:8px 0">派单先看距离、预计送达与骑手手头单数，顺路的单拼一趟送；骑手忙不过来时自动加派第三方。超时与异常的单置顶，先处理它们。</div>' +
    '<div class="toolRow"><button class="actBtn blue" id="dlvGoOrders">去今日订单看全部</button><span class="cnt" id="dlvOrdMsg"></span></div>' +
    '<table class="pl"><tr><th>单号</th><th>门店</th><th class="r">金额</th><th>状态</th><th>骑手</th><th class="r">预计送达</th><th>异常</th><th class="r"></th></tr>' + (rows || '<tr><td colspan="8">现在没有在途的单</td></tr>') + '</table>';
  dlvDeskBind(body, function () { dlvCenterHome(el, B, d); });
  var go = body.querySelector('#dlvGoOrders');
  if (go) go.addEventListener('click', function () { if (typeof renderSection === 'function') renderSection('delivery', '今日订单'); });
}
/* ③ 运力管理：自营与第三方分开看；排班与调拨可直接改。 */
function dlvModCapacity(body, el, B, d) {
  var st = dlvCenterState();
  var riders = (st && st.riders) || [];
  var stores = [];
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var selfRows = riders.filter(function (r) { return r.provider === 'self'; }).map(function (r) {
    var shift = r.shift || '早班';
    var opts = DLV_SHIFTS.map(function (s) { return '<option' + (s === shift ? ' selected' : '') + '>' + s + '</option>'; }).join('');
    var move = stores.map(function (s) { return '<option value="' + s.id + '"' + (s.id === r.storeId ? ' selected' : '') + '>' + s.name + '</option>'; }).join('');
    return '<tr><td>' + r.name + '</td><td>' + dlvStoreName(r.storeId) + '</td><td><select data-shift="' + r.id + '" style="background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:6px;color:#fff;padding:4px 6px;font:inherit;font-size:12px">' + opts + '</select></td><td>' + dlvRiderStatus(r) + '</td><td class="r">' + (r.load || 0) + ' 单</td><td class="r">' + (r.rating || 0).toFixed(1) + ' 分</td><td><select data-move="' + r.id + '" style="background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:6px;color:#fff;padding:4px 6px;font:inherit;font-size:12px">' + move + '</select></td></tr>';
  }).join('');
  var provRows = ((st && st.providers) || []).filter(function (p) { return p.id !== 'self'; }).map(function (p) {
    var pr = riders.filter(function (r) { return r.provider === p.id; });
    var online = pr.filter(function (r) { return r.status !== 'off'; }).length;
    var load = 0;
    try { load = (typeof delivProviderLoad === 'function') ? delivProviderLoad(p.id) : 0; } catch (e) {}
    var full = load >= p.cap;
    return '<tr><td>' + p.name + '</td><td class="r">' + online + ' 人在线</td><td class="r">' + load + ' 单在途</td><td class="r">' + p.cap + ' 单上限</td><td>' + (full ? '<b style="color:#FF9D9D">已满 · 暂不接单</b>' : '<span style="color:#7BC98F">可接单</span>') + '</td><td class="r">' + (p.rating || 0).toFixed(1) + ' 分</td><td class="r">起步 ¥' + p.baseFee + ' + ¥' + p.feePerKm + '/公里</td></tr>';
  }).join('');
  var capInfo = null;
  try { if (typeof delivCapacityInfo === 'function') capInfo = delivCapacityInfo(); } catch (e) {}
  var capHtml = '';
  if (capInfo) {
    capHtml = '<h4 style="margin-top:10px">骑手运力排班</h4>' +
      '<div class="cpNote" style="margin:8px 0">现在是「' + capInfo.label + '」' +
      (capInfo.dailyCost ? '，每天花 ¥' + capInfo.dailyCost.toLocaleString() + '（' + capInfo.storeCount + ' 家店），账上付不起会自动退回照常排班' : '，不另花钱') +
      (capInfo.tempRiders ? '，眼下有 ' + capInfo.tempRiders + ' 位增援骑手在队里' : '') + '。改档当天先付当天的钱，降档不退今天已付的。</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' + capInfo.plans.map(function (p) {
        var on = p.planId === capInfo.plan;
        return '<button class="actBtn' + (on ? '' : ' blue') + '" data-delivcap="' + p.planId + '"' + (on ? ' disabled style="opacity:.65"' : '') + '>' +
          (on ? '✓ ' : '') + p.label + (p.dailyCost ? ' · 每天 ¥' + p.dailyCost.toLocaleString() : ' · 不花钱') + '</button>' +
          '<span style="align-self:center;font-size:12px;color:var(--mut);font-weight:700">' + p.note + '</span>';
      }).join('') + '</div>';
  }
  body.innerHTML = '<h4>运力管理</h4>' +
    '<div class="cpNote" style="margin:8px 0">自营骑手只跑本店，班次与调拨在这里直接改；第三方是全市池，运力到上限就不再派新单。休息的骑手不接单，手头有单时不能直接休。</div>' +
    '<span class="cnt" id="dlvCapMsg"></span>' + capHtml +
    '<h4 style="margin-top:10px">自营骑手 · ' + riders.filter(function (r) { return r.provider === 'self'; }).length + ' 人</h4><table class="pl"><tr><th>骑手</th><th>门店</th><th>班次</th><th>状态</th><th class="r">手头</th><th class="r">评分</th><th>调拨到</th></tr>' + (selfRows || '<tr><td colspan="7">暂无自营骑手</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">第三方运力</h4><table class="pl"><tr><th>服务商</th><th class="r">在线</th><th class="r">在途</th><th class="r">上限</th><th>接单状态</th><th class="r">评分</th><th class="r">费率</th></tr>' + (provRows || '<tr><td colspan="7">暂无第三方运力</td></tr>') + '</table>';
  body.querySelectorAll('[data-delivcap]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var r = null;
      try { r = (typeof delivSetCapacityPlan === 'function') ? delivSetCapacityPlan(btn.dataset.delivcap) : null; } catch (e) {}
      if (r && r.ok) { dlvCenterHome(el, B, d); var m2 = el.querySelector('#dlvCapMsg'); if (m2) m2.textContent = '✔ 运力改「' + r.label + '」了' + (r.costToday ? '，今天花 ¥' + r.costToday.toLocaleString() : '') + (r.tempAdded ? '，' + r.tempAdded + ' 位增援骑手到店' : '') + '。'; }
      else { var m = body.querySelector('#dlvCapMsg'); if (m) m.textContent = (r && r.reason) || '这一档排班暂时改不了。'; }
    });
  });
  body.querySelectorAll('[data-shift]').forEach(function (sel) {
    sel.addEventListener('change', function () {
      var ok = delivSetRiderShift(sel.dataset.shift, sel.value);
      var m = body.querySelector('#dlvCapMsg');
      if (m) m.textContent = ok ? '✔ 班次已改为 ' + sel.value + '。' : '改不了：这位骑手手头还有单，先送完再休。';
      if (ok) dlvCenterHome(el, B, d);
    });
  });
  body.querySelectorAll('[data-move]').forEach(function (sel) {
    sel.addEventListener('change', function () {
      var ok = delivMoveRider(sel.dataset.move, +sel.value);
      var m = body.querySelector('#dlvCapMsg');
      if (m) m.textContent = ok ? '✔ 已调拨到 ' + dlvStoreName(+sel.value) + '，以后只跑这家店的单。' : '调拨失败，请再试一次。';
      if (ok) dlvCenterHome(el, B, d);
    });
  });
}

/* ④ 配送区域：范围调整必须走审批，批准并执行后才生效。 */
function dlvModZones(body, el, B, d) {
  var st = dlvCenterState();
  var zones = (st && st.zones) || [];
  var stores = [];
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var zrows = zones.map(function (z) {
    return '<tr><td>' + dlvStoreName(z.storeId) + '</td><td class="r">' + z.radiusKm + ' 公里</td><td>' + (z.districts || []).join('、') + '</td></tr>';
  }).join('');
  var apprs = [];
  try { if (typeof APPR !== 'undefined' && APPR) apprs = APPR.filter(function (a) { return a.type === '配送区域调整'; }); } catch (e) {}
  var pend = apprs.filter(function (a) { return a.status === '待审批'; });
  var done = apprs.filter(function (a) { return a.status === '已执行' || a.status === '已批准'; });
  var first = stores[0];
  var fz = null;
  zones.forEach(function (z) { if (first && z.storeId === first.id) fz = z; });
  body.innerHTML = '<h4>配送区域</h4>' +
    '<div class="cpNote" style="margin:8px 0">每家门店一个配送范围，超出范围的单接不了。改范围要先交审批，批准并执行后才生效，执行前门店仍按原范围接单。</div>' +
    '<table class="pl"><tr><th>门店</th><th class="r">服务半径</th><th>覆盖商圈</th></tr>' + (zrows || '<tr><td colspan="3">暂无配送范围记录</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">申请调整范围</h4><div class="formGrid"><div><label>门店</label><select id="dlvZoneStore">' + stores.map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('') + '</select></div><div><label>服务半径（公里，1–8）</label><input id="dlvZoneRadius" type="number" min="1" max="8" value="' + (fz ? fz.radiusKm : 3) + '"></div><div><label>覆盖商圈（用、隔开）</label><input id="dlvZoneDist" value="' + (fz ? (fz.districts || []).join('、') : '') + '"></div></div>' +
    '<div style="display:flex;gap:10px;align-items:center;margin-top:8px"><button class="actBtn" id="dlvZoneGo">提交审批</button><span class="cnt" id="dlvZoneMsg"></span></div>' +
    '<h4 style="margin-top:12px">等审批的调整（' + pend.length + '）</h4>' + (pend.length ? pend.map(function (a) { return '<div class="kvR"><span>' + a.no + ' · ' + a.title + '<br><small style="color:var(--mut)">申请人 ' + a.applicant + ' · 当前：' + ((typeof curLevel === 'function' && curLevel(a)) ? curLevel(a).role + ' ' + curLevel(a).name : '') + '</small></span><span class="pill mid">待审批</span></div>'; }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">没有等审批的范围调整</div>') +
    '<h4 style="margin-top:12px">已生效的调整（' + done.length + '）</h4>' + (done.length ? done.map(function (a) { return '<div class="kvR"><span>' + a.no + ' · ' + a.title + '</span><span class="pill">已生效</span></div>'; }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没有生效过的范围调整</div>');
  var go = body.querySelector('#dlvZoneGo');
  if (go) go.addEventListener('click', function () {
    var sid = +body.querySelector('#dlvZoneStore').value;
    var radius = +body.querySelector('#dlvZoneRadius').value;
    var dist = body.querySelector('#dlvZoneDist').value.split(/[、，,]/).map(function (x) { return x.trim(); }).filter(Boolean);
    var a = delivZoneRequest(sid, radius, dist);
    var m = body.querySelector('#dlvZoneMsg');
    if (m) m.textContent = a ? '✔ 审批 ' + a.no + ' 已提交，批准并执行后范围才改。' : '提交不了：半径要在 1–8 公里之间，且范围要有变化。';
    if (a) dlvCenterHome(el, B, d);
  });
}
/* ⑤ 配送时效：预计送达、超时预警、异常监控。 */
function dlvModTimeliness(body, el, B, d) {
  var st = dlvCenterState();
  var a = delivCenterAgg();
  var orders = (st && st.orders) || [];
  var actives = orders.filter(function (o) { return ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0; });
  var avgEta = actives.length ? Math.round(actives.reduce(function (s, o) { return s + (o.etaMin || 0); }, 0) / actives.length) : 0;
  var warns = actives.filter(function (o) {
    var e = delivOrderElapsed(o);
    return e != null && e > (o.etaMin || 0);
  });
  var abnormals = orders.filter(function (o) { return !!o.anomaly; }).slice(-10).reverse();
  var wrows = warns.map(function (o) {
    var e = delivOrderElapsed(o) || 0;
    return '<tr><td>' + o.id + '</td><td>' + dlvStoreName(o.storeId) + '</td><td class="r">已用 ' + e + ' 分钟</td><td class="r">预计 ' + o.etaMin + ' 分钟</td><td>' + (typeof delivStateCn === 'function' ? delivStateCn(o.state) : o.state) + '</td><td class="r">' + dlvDeskButtonsHTML(o) + '</td></tr>';
  }).join('');
  var arows = abnormals.map(function (o) {
    return '<tr><td>' + o.id + '</td><td>' + dlvStoreName(o.storeId) + '</td><td>' + dlvAnomalyCn(o) + '</td><td>' + (o.anomaly && o.anomaly.handled ? o.anomaly.handled : '—') + '</td><td>' + (o._complaint || '—') + '</td><td class="r">' + dlvDeskButtonsHTML(o) + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>配送时效</h4>' +
    dlvKpiRow([['在途平均预计送达', avgEta + ' 分钟', '按距离与当前路况算'], ['超时预警', warns.length + ' 单', '已用时间超过预计送达'], ['今日超时', (a ? a.todayTimeout : 0) + ' 单', '超时赔顾客 ¥10 并升级处理'], ['今日准时率', (a ? a.onTimeRate : 100) + '%', '已签收的外卖单里准时的占比']]) +
    '<span class="cnt" id="dlvTimeMsg"></span>' +
    '<h4 style="margin-top:10px">超时预警 · ' + warns.length + ' 单</h4><table class="pl"><tr><th>单号</th><th>门店</th><th class="r">已用</th><th class="r">预计</th><th>状态</th><th class="r"></th></tr>' + (wrows || '<tr><td colspan="6">现在没有超时的单</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">异常监控 · 最近 ' + abnormals.length + ' 单</h4><table class="pl"><tr><th>单号</th><th>门店</th><th>异常</th><th>处理</th><th>顾客</th><th class="r"></th></tr>' + (arows || '<tr><td colspan="6">最近没有异常订单</td></tr>') + '</table>';
  dlvDeskBind(body, function () { dlvCenterHome(el, B, d); });
}
/* ⑥ 配送费用：收入与成本分列，顾客配送费不直接全算利润。 */
function dlvModFees(body, el, B, d) {
  var st = dlvCenterState();
  var led = delivLedgerSum((st && st.ledger) || []);
  var byDay = {};
  ((st && st.ledger) || []).forEach(function (l) { (byDay[l.day] = byDay[l.day] || []).push(l); });
  var days = Object.keys(byDay).map(Number).sort(function (x, y) { return y - x; }).slice(0, 7);
  var drows = days.map(function (day) {
    var s = delivLedgerSum(byDay[day]);
    return '<tr><td>' + _dlvDateTxt(day) + '</td><td class="r">' + s.count + ' 单</td><td class="r">¥' + s.amount + '</td><td class="r">¥' + s.fee + '</td><td class="r">¥' + s.providerFee + '</td><td class="r">¥' + s.subsidy + '</td><td class="r">¥' + s.compensation + '</td><td class="r">' + (s.profit >= 0 ? '+' : '') + '¥' + s.profit + '</td></tr>';
  }).join('');
  var byStore = {};
  ((st && st.ledger) || []).forEach(function (l) { (byStore[l.storeId] = byStore[l.storeId] || []).push(l); });
  var srows = Object.keys(byStore).map(function (sid) {
    var s = delivLedgerSum(byStore[sid]);
    return [sid, s];
  }).sort(function (x, y) { return y[1].profit - x[1].profit; }).map(function (p) {
    var s = p[1];
    return '<tr><td>' + dlvStoreName(+p[0]) + '</td><td class="r">' + s.count + ' 单</td><td class="r">¥' + s.amount + '</td><td class="r">¥' + s.fee + '</td><td class="r">¥' + (s.providerFee + s.subsidy + s.compensation) + '</td><td class="r">' + (s.profit >= 0 ? '+' : '') + '¥' + s.profit + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>配送费用</h4>' +
    dlvKpiRow([['菜品收入', '¥' + led.amount.toLocaleString(), '只计已签收的单；取消的单没收到钱'], ['顾客配送费', '¥' + led.fee.toLocaleString(), '先扣费用与补贴，不直接算利润'], ['第三方费用', '¥' + led.providerFee.toLocaleString(), '顺丰同城 · 达达 · 闪送'], ['企业补贴', '¥' + led.subsidy.toLocaleString(), '高峰与雨天给骑手的激励'], ['异常赔偿', '¥' + led.compensation.toLocaleString(), '超时与损坏的赔付'], ['配送毛利', (led.profit >= 0 ? '+' : '') + '¥' + led.profit.toLocaleString(), '收入 ¥' + led.income.toLocaleString() + ' − 成本 ¥' + led.costs.toLocaleString()]]) +
    '<div class="cpNote" style="margin:8px 0">配送费不是全算利润：第三方费用、补贴与赔偿先扣掉，剩下的才是毛利。菜品食材成本在每天打烊结算时一次扣。</div>' +
    '<div class="toolRow"><button class="actBtn blue" id="dlvGoFee">去费用结算看每单一笔账</button></div>' +
    '<h4 style="margin-top:12px">按日汇总 · 最近 ' + days.length + ' 天</h4><table class="pl"><tr><th>日期</th><th class="r">单数</th><th class="r">菜品</th><th class="r">配送费</th><th class="r">第三方费</th><th class="r">补贴</th><th class="r">赔偿</th><th class="r">毛利</th></tr>' + (drows || '<tr><td colspan="8">还没有结清的配送单</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">按店汇总</h4><table class="pl"><tr><th>门店</th><th class="r">单数</th><th class="r">菜品</th><th class="r">配送费</th><th class="r">成本合计</th><th class="r">毛利</th></tr>' + (srows || '<tr><td colspan="6">还没有结清的配送单</td></tr>') + '</table>';
  var go = body.querySelector('#dlvGoFee');
  if (go) go.addEventListener('click', function () { if (typeof renderSection === 'function') renderSection('delivery', '费用结算'); });
}
/* ⑦ 配送质量：准时率、投诉率、取消率、损坏率，现算。 */
function dlvModQuality(body, el, B, d) {
  var a = delivCenterAgg();
  var st = dlvCenterState();
  var stores = [];
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var rows = stores.map(function (s) {
    var sa = delivStoreAgg(s.id);
    return '<tr><td>' + s.name + '</td><td class="r">' + sa.signed + ' 单</td><td class="r">' + sa.onTimeRate + '%</td><td class="r">' + (sa.avgRating == null ? '—' : sa.avgRating + ' 分') + '</td><td class="r">' + sa.ledger.count + ' 单入账</td></tr>';
  }).join('');
  body.innerHTML = '<h4>配送质量</h4>' +
    dlvKpiRow([['准时率（今日）', (a ? a.onTimeRate : 100) + '%', '已签收的外卖单里准时的占比'], ['投诉率', (a ? a.badRate : 0) + '%', (a ? a.badCount : 0) + ' 单评了 2 分及以下'], ['取消率', (a ? a.cancelRate : 0) + '%', (a ? a.cancelCount : 0) + ' 单取消或丢失（按台账）'], ['损坏率', (a ? a.damageRate : 0) + '%', (a ? a.damageCount : 0) + ' 单商品损坏（按台账）'], ['平均评分', (a && a.avgRating != null) ? a.avgRating + ' 分' : '—', '已签收的单'], ['复购率', (a ? a.repurchase : (typeof DELIV_REPURCHASE_BASE === 'number' ? DELIV_REPURCHASE_BASE : 41)) + '%', '差评多了会往下掉，单量跟着降']]) +
    '<div class="cpNote" style="margin:8px 0">超时与差评会扣门店口碑与复购率，复购率降了以后外卖单量跟着降；出餐慢、骑手迟到、商品损坏都会反映在这里。</div>' +
    '<h4 style="margin-top:12px">各店配送质量</h4><table class="pl"><tr><th>门店</th><th class="r">已签收</th><th class="r">准时率</th><th class="r">平均评分</th><th class="r">入账单数</th></tr>' + (rows || '<tr><td colspan="5">暂无门店</td></tr>') + '</table>';
}
/* ⑧ 服务商管理：协议、评价、账单核对。 */
function dlvModProviders(body, el, B, d) {
  var st = dlvCenterState();
  var rows = ((st && st.providers) || []).filter(function (p) { return p.id !== 'self'; }).map(function (p) {
    var bill = delivProviderBill(p.id);
    var load = 0;
    try { load = (typeof delivProviderLoad === 'function') ? delivProviderLoad(p.id) : 0; } catch (e) {}
    var rec = bill && bill.reconciled;
    return '<tr><td>' + p.name + '</td><td class="r">起步 ¥' + p.baseFee + ' + ¥' + p.feePerKm + '/公里</td><td>' + (DLV_PROVIDER_TERMS[p.id] || '月结 · 30 天') + '</td><td class="r">' + (p.rating || 0).toFixed(1) + ' 分</td><td class="r">' + load + ' / ' + p.cap + ' 单</td><td class="r">' + (bill ? bill.orders + ' 单 · 应付 ¥' + bill.payable : '—') + '</td><td>' + (rec ? '<span style="color:#7BC98F">已对账 · ¥' + rec.amount + '（' + rec.at + '）</span>' : '<button class="actBtn" data-rec="' + p.id + '">核对账单</button>') + '</td></tr>';
  }).join('');
  var unattributed = 0;
  try { var b0 = delivProviderBill('sf'); unattributed = b0 ? b0.unattributed.count : 0; } catch (e) {}
  body.innerHTML = '<h4>服务商管理</h4>' +
    '<div class="cpNote" style="margin:8px 0">三家第三方按单收费：起步价 + 每公里价，忙时还有企业补贴。本月应付 = 台账里该家的第三方费 + 补贴之和，核对无误后点“核对账单”记下已对账。自营骑手不走第三方账单，人力已在工资里。</div>' +
    '<span class="cnt" id="dlvProvMsg"></span>' +
    '<table class="pl"><tr><th>服务商</th><th class="r">费率</th><th>协议账期</th><th class="r">评分</th><th class="r">在途 / 上限</th><th class="r">本月账单</th><th>对账</th></tr>' + (rows || '<tr><td colspan="7">暂无第三方服务商</td></tr>') + '</table>' +
    (unattributed ? '<div style="font-size:12px;color:#F5C86B;font-weight:700;margin-top:8px">另有 ' + unattributed + ' 单旧账没记服务商，付的钱已进台账但分不到具体哪家。</div>' : '');
  body.querySelectorAll('[data-rec]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rec = delivMarkReconciled(b.dataset.rec);
      var m = body.querySelector('#dlvProvMsg');
      if (m) m.textContent = rec ? '✔ ' + b.dataset.rec + ' 账单已核对：应付 ¥' + rec.amount + '，共 ' + rec.orders + ' 单。' : '核对失败，请再试一次。';
      if (rec) dlvCenterHome(el, B, d);
    });
  });
}
/* ⑨ 数据分析：门店配送表现排行、区域配送成本对比。 */
function dlvModAnalysis(body, el, B, d) {
  var st = dlvCenterState();
  var stores = [];
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var rank = stores.map(function (s) {
    var sa = delivStoreAgg(s.id);
    return { name: s.name, city: s.city || '广州', signed: sa.signed, onTimeRate: sa.onTimeRate, led: sa.ledger };
  }).sort(function (x, y) { return y.led.profit - x.led.profit; });
  var rrows = rank.map(function (r, i) {
    return '<tr><td>' + (i + 1) + '</td><td>' + r.name + '</td><td class="r">' + r.signed + ' 单</td><td class="r">' + r.onTimeRate + '%</td><td class="r">¥' + r.led.amount + '</td><td class="r">¥' + r.led.fee + '</td><td class="r">¥' + r.led.costs + '</td><td class="r">' + (r.led.profit >= 0 ? '+' : '') + '¥' + r.led.profit + '</td></tr>';
  }).join('');
  var byCity = {};
  rank.forEach(function (r) {
    var c = byCity[r.city] || (byCity[r.city] = { orders: 0, amount: 0, fee: 0, costs: 0, profit: 0 });
    c.orders += r.led.count; c.amount += r.led.amount; c.fee += r.led.fee; c.costs += r.led.costs; c.profit += r.led.profit;
  });
  var crows = Object.keys(byCity).map(function (city) {
    var c = byCity[city];
    return '<tr><td>' + city + '</td><td class="r">' + c.orders + ' 单</td><td class="r">¥' + c.amount + '</td><td class="r">¥' + c.costs + '</td><td class="r">' + (c.profit >= 0 ? '+' : '') + '¥' + c.profit + '</td><td class="r">¥' + (c.orders ? Math.round(c.costs / c.orders) : 0) + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>数据分析</h4>' +
    '<h4 style="margin-top:4px">门店配送表现排行 · 按毛利排</h4><table class="pl"><tr><th>#</th><th>门店</th><th class="r">已签收</th><th class="r">准时率</th><th class="r">菜品</th><th class="r">配送费</th><th class="r">成本</th><th class="r">毛利</th></tr>' + (rrows || '<tr><td colspan="8">还没有入账的配送单</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">区域配送成本对比</h4><table class="pl"><tr><th>城市</th><th class="r">单数</th><th class="r">菜品</th><th class="r">成本</th><th class="r">毛利</th><th class="r">单均成本</th></tr>' + (crows || '<tr><td colspan="6">还没有入账的配送单</td></tr>') + '</table>';
}

/* ================= 界面：门店配送工作台（单店详情底部） ================= */
function delivStoreBench(host, s) {
  if (!host || !s) return;
  var st = dlvCenterState();
  if (!st) { host.innerHTML = '<div class="miniCard glass"><h4>本店配送工作台</h4><div class="cpNote">配送数据还没就绪，稍后再看。</div></div>'; return; }
  var sa = delivStoreAgg(s.id);
  var orders = (st.orders || []).filter(function (o) { return o.storeId === s.id; });
  var actives = orders.filter(function (o) { return ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0; });
  var done = orders.filter(function (o) { return o.state === 'signed' || o.state === 'cancelled' || o.state === 'lost'; }).slice(-6).reverse();
  var riders = (st.riders || []).filter(function (r) { return r.storeId === s.id; });
  var slow = orders.filter(function (o) { return (o.state === 'cooking' || o.state === 'accepted') && ((o._cookMin || 0) >= 15 || (o.anomaly && o.anomaly.type === 'cook_delay')); });
  var complaints = orders.filter(function (o) { return !!o.anomaly || (typeof o.rating === 'number' && o.rating <= 2); }).slice(-8).reverse();
  var led = sa.ledger;
  var orows = actives.concat(done).slice(0, 10).map(function (o) {
    var r = null;
    riders.forEach(function (x) { if (x.id === o.riderId) r = x; });
    if (!r) (st.riders || []).forEach(function (x) { if (x.id === o.riderId) r = x; });
    return '<tr><td>' + o.id + '</td><td>' + (o.type === 'pickup' ? '自提' : '外卖') + '</td><td class="r">¥' + o.amount + '</td><td>' + (typeof delivStateCn === 'function' ? delivStateCn(o.state) : o.state) + '</td><td>' + (r ? r.name : '待派单') + '</td><td class="r">' + o.etaMin + ' 分钟</td><td>' + dlvAnomalyCn(o) + '</td></tr>';
  }).join('');
  var rrows = riders.map(function (r) {
    return '<tr><td>' + r.name + '</td><td>' + (r.shift || '早班') + '</td><td>' + dlvRiderStatus(r) + '</td><td class="r">' + (r.load || 0) + ' 单</td><td class="r">' + (r.rating || 0).toFixed(1) + ' 分</td><td class="r">' + (r.trips || 0) + ' 趟</td></tr>';
  }).join('');
  var srows = slow.map(function (o) {
    return '<tr><td>' + o.id + '</td><td class="r">¥' + o.amount + '</td><td class="r">预计做 ' + (o._cookMin || 0) + ' 分钟</td><td>' + dlvAnomalyCn(o) + '</td><td class="r"><button class="actBtn" data-urge="' + o.id + '">催单</button></td></tr>';
  }).join('');
  var crows = complaints.map(function (o) {
    return '<tr><td>' + o.id + '</td><td>' + dlvAnomalyCn(o) + '</td><td>' + (o.rating ? o.rating + ' 分' : '—') + '</td><td>' + (o._complaint || '未处理') + '</td><td class="r"><button class="actBtn" data-apo="' + o.id + '">道歉</button> <button class="actBtn" data-comp="' + o.id + '">赔偿 ¥20</button></td></tr>';
  }).join('');
  var zone = sa.zone;
  host.innerHTML = '<div class="miniCard glass"><h4>本店配送工作台</h4>' +
    dlvKpiRow([['本店在途', sa.active + ' 单', '正在做与正在送的单'], ['本店已签收', sa.signed + ' 单', '准时率 ' + sa.onTimeRate + '%'], ['本店配送毛利', (led.profit >= 0 ? '+' : '') + '¥' + led.profit.toLocaleString(), '菜品 ¥' + led.amount + ' + 配送费 ¥' + led.fee + ' − 成本 ¥' + led.costs], ['配送范围', zone ? zone.radiusKm + ' 公里' : '—', zone ? (zone.districts || []).join('、') : '暂无记录']]) +
    '<span class="cnt" id="sdDelivMsg"></span>' +
    '<h4 style="margin-top:10px">本店配送订单</h4><table class="pl"><tr><th>单号</th><th>类型</th><th class="r">金额</th><th>状态</th><th>骑手</th><th class="r">预计送达</th><th>异常</th></tr>' + (orows || '<tr><td colspan="7">本店现在没有配送单</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">骑手接单情况 · ' + riders.length + ' 人</h4><table class="pl"><tr><th>骑手</th><th>班次</th><th>状态</th><th class="r">手头</th><th class="r">评分</th><th class="r">行程</th></tr>' + (rrows || '<tr><td colspan="6">本店暂无自营骑手</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">出餐延迟 · ' + slow.length + ' 单</h4><table class="pl"><tr><th>单号</th><th class="r">金额</th><th class="r">制作时间</th><th>异常</th><th class="r"></th></tr>' + (srows || '<tr><td colspan="5">现在没有出餐慢的单</td></tr>') + '</table>' +
    '<div class="cpNote" style="margin:6px 0">点“催单”让厨房优先赶这批单，正在做的单各快 5 分钟；出餐慢会拖后取餐与签收，拖久了就超时。</div>' +
    '<h4 style="margin-top:12px">顾客配送投诉 · 最近 ' + complaints.length + ' 单</h4><table class="pl"><tr><th>单号</th><th>异常</th><th>评分</th><th>处理</th><th class="r"></th></tr>' + (crows || '<tr><td colspan="5">最近没有顾客配送投诉</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">本店配送成本</h4><table class="pl"><tr><th>项目</th><th class="r">金额</th></tr>' +
    '<tr><td>菜品收入</td><td class="r">¥' + led.amount + '</td></tr><tr><td>顾客配送费</td><td class="r">¥' + led.fee + '</td></tr><tr><td>第三方费用</td><td class="r">−¥' + led.providerFee + '</td></tr><tr><td>企业补贴</td><td class="r">−¥' + led.subsidy + '</td></tr><tr><td>异常赔偿</td><td class="r">−¥' + led.compensation + '</td></tr><tr><td><b>配送毛利</b></td><td class="r"><b>' + (led.profit >= 0 ? '+' : '') + '¥' + led.profit + '</b></td></tr></table>' +
    '<div class="cpNote" style="margin:6px 0">配送费不是全算利润：第三方费用、补贴与赔偿先扣掉，剩下的才是毛利。</div>' +
    '<h4 style="margin-top:12px">管理配送范围申请</h4><div class="formGrid"><div><label>服务半径（公里，1–8）</label><input id="sdZoneRadius" type="number" min="1" max="8" value="' + (zone ? zone.radiusKm : 3) + '"></div><div><label>覆盖商圈（用、隔开）</label><input id="sdZoneDist" value="' + (zone ? (zone.districts || []).join('、') : '') + '"></div></div>' +
    '<div style="display:flex;gap:10px;align-items:center;margin-top:8px"><button class="actBtn" id="sdZoneGo">提交范围调整申请</button><span style="font-size:12px;color:var(--mut);font-weight:700">交总部配送管理中心审批，批准并执行后才生效。</span></div>' +
    '</div>';
  try { if (typeof platStorefrontHTML === 'function') host.insertAdjacentHTML('beforeend', '<div class="miniCard glass" style="margin-top:10px"><h4>本店的线上店</h4>' + platStorefrontHTML(s.id) + '</div>'); } catch (e) {}
  var msg = function (t) { var m = host.querySelector('#sdDelivMsg'); if (m) m.textContent = t; };
  host.querySelectorAll('[data-urge]').forEach(function (b) {
    b.addEventListener('click', function () {
      var n = delivUrgeCooking(s.id);
      msg(n ? '✔ 已催单：厨房正在优先赶这批单，' + n + ' 单各快 5 分钟。' : '这批单刚催过或马上出餐，先等一等再催。');
      delivStoreBench(host, s);
    });
  });
  host.querySelectorAll('[data-apo]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = delivComplaint(b.dataset.apo, 'apologize');
      msg(r && r.ok ? '✔ 已向顾客致歉，记录在该单上。' : '处理失败，请再试一次。');
      delivStoreBench(host, s);
    });
  });
  host.querySelectorAll('[data-comp]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = delivComplaint(b.dataset.comp, 'compensate', 20);
      msg(r && r.ok ? '✔ 已赔偿顾客 ¥20，现金已扣，记进本店配送成本。' : (r && r.reason === 'cash' ? '现金不够，赔不了 ¥20，请先看看现金。' : '处理失败，请再试一次。'));
      delivStoreBench(host, s);
    });
  });
  var go = host.querySelector('#sdZoneGo');
  if (go) go.addEventListener('click', function () {
    var radius = +host.querySelector('#sdZoneRadius').value;
    var dist = host.querySelector('#sdZoneDist').value.split(/[、，,]/).map(function (x) { return x.trim(); }).filter(Boolean);
    var a = delivZoneRequest(s.id, radius, dist);
    msg(a ? '✔ 范围调整申请 ' + a.no + ' 已交总部审批，批准并执行后才生效。' : '提交不了：半径要在 1–8 公里之间，且范围要有变化。');
  });
}
