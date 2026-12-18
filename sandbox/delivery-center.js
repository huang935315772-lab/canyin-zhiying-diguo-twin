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
  el.innerHTML = dlvDeskHTML() + dlvStoreDispatchHTML() + dlvColdChainHTML() +
    '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' + mods.map(function (m, i) { return '<button class="actBtn' + (i === dlvMod ? '' : ' blue') + '" data-dlvmod="' + i + '">' + m.t + '</button>'; }).join('') + '</div>' +
    '<div class="grid2" style="grid-template-columns:1.9fr 1fr;align-items:start"><div class="miniCard glass" id="dlvModBody"></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>本部门待审批（' + myAppr.length + '）</h4><div id="dAppr">' + (myAppr.length ? myAppr.map(function (a) { return '<div class="kvR"><span>' + a.no + ' · ' + a.type + ' · ' + a.title + '<br><small style="color:var(--mut)">申请人 ' + a.applicant + (a.amount ? ' · ' + dlvMoney(a.amount) : '') + ' · 当前：' + ((typeof curLevel === 'function' && curLevel(a)) ? curLevel(a).role + ' ' + curLevel(a).name : '') + '</small></span><button class="actBtn" data-dap="' + a.id + '">批准</button></div>'; }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">暂无待审批 · 可到审批中心发起</div>') + '</div></div>' +
    '<div class="miniCard glass"><h4>本部门项目</h4>' + (typeof fix452ProjLive === 'function' ? fix452ProjLive(d, d.proj || []) : (d.proj || [])).map(function (p) { return '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:8px">' + p[0] + ' · ' + (p[1] === '暂缺' ? '进度暂缺' : p[1] + '%') + '</div>' + (p[1] === '暂缺' ? '' : '<div class="bar2 blue"><i style="width:' + p[1] + '%"></i></div>'); }).join('') + '</div></div></div>';
  el.querySelectorAll('[data-dlvmod]').forEach(function (b) { b.addEventListener('click', function () { dlvMod = +b.dataset.dlvmod; dlvCenterHome(el, B, d); }); });
  el.querySelectorAll('[data-dap]').forEach(function (b) { b.addEventListener('click', function () { if (typeof apprAct === 'function') apprAct(+b.dataset.dap, 'approve', '同意'); deptWorkbench(B, d, 0); }); });
  var desk = el.querySelector('#dlvDesk');
  if (desk) dlvDeskBind(desk, function () { dlvCenterHome(el, B, d); });
  var sdCard = el.querySelector('#dlvSdCard');
  if (sdCard) dlvStoreDispatchBind(sdCard, function () { dlvCenterHome(el, B, d); });
  var ccCard = el.querySelector('#dlvCcCard');
  if (ccCard) dlvColdChainBind(ccCard, function () { dlvCenterHome(el, B, d); });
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
    '<div class="cpNote" style="margin:8px 0">' + (mapReady ? '骑手位置、配送路线与配送区都在城市地图上实时画出来。' : '城市地图还没打开，这里先看实时列表；打开地图后能直接看骑手与路线。') + '</div>' +
    '<div class="toolRow"><button class="actBtn" id="dlvOpenMap">在城市地图上看</button><span class="cnt" id="dlvMapMsg"></span></div>' +
    '<h4 style="margin-top:12px">在途订单 · ' + actives.length + ' 单</h4><table class="pl"><tr><th>单号</th><th>门店</th><th>骑手</th><th>状态</th><th class="r">预计送达</th><th>异常</th></tr>' + (orows || '<tr><td colspan="6">现在没有在途的单</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">骑手位置 · ' + riders.length + ' 人</h4><table class="pl"><tr><th>骑手</th><th>归属</th><th>状态</th><th class="r">手头</th><th class="r">评分</th></tr>' + (rrows || '<tr><td colspan="5">暂无骑手</td></tr>') + '</table>';
  var btn = body.querySelector('#dlvOpenMap');
  if (btn) btn.addEventListener('click', function () {
    if (mapReady) { try { DeliveryMap.refresh(); } catch (e) {} }
    var msg = body.querySelector('#dlvMapMsg');
    if (msg) msg.textContent = mapReady ? '✔ 已刷新地图上的骑手与路线，正在打开城市地图。' : '城市地图还没打开，先在列表里看实时位置。';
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
  if (!st) { host.innerHTML = '<div class="miniCard glass"><h4>本店配送</h4><div class="cpNote">配送数据还没就绪，稍后再看。</div></div>'; return; }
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
  host.innerHTML = '<div class="miniCard glass"><h4>本店配送</h4>' +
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

/* ================= 中央厨房到门店 · 今日车次调度签收（v3.14） =================
 * 真实餐饮公司的晨间配送闭环：中央厨房按各店订货量、距离与 9:00
 * 前到店的时窗排车次（直接读中央厨房既有排班 kitchenDeliveryPlan，
 * 不另排一套）；调度确认发车后，门店逐站签收——量温度、点短少与
 * 破损，超温降级、严重超温整批拒收，短少破损登记索赔冲账；迟到
 * 或缺货的店可增派一辆冷链车补送，补送费当场真扣。
 * 钱只走一处：日常运费与迟到损耗已在中央厨房日结里扣过，这里
 * 确认发车与签收一分不另扣；只有增派补送费（新发生的钱）走现金
 * 并过大事聚合门，索赔冲账是承运方赔回、冲掉已付的损耗，封顶
 * 不超过短少破损的货值，同一笔只冲一次，补送到货的索赔自动取消
 * 防双得。状态挂已持久化的配送域 storeDispatch，懒种子：只看不
 * 落键、开局零变化；旧档没有这一格照常打开。
 * 因果单一出口：签收结果只经门店健康一处传导（迟到/拒收/缺货
 * 扣 1 分、准时足量到货补 1 分），每店每天净变化封顶 ±2 分；
 * 门店评分与口碑仍归中央厨房日结那一处，这里不重复动。 */
var DLV_SD = {
  tempLimitC: 8,        // 冷藏上限：超过算超温，货降级
  tempRejectC: 12,      // 严重超温：整批拒收，不上桌
  downgradePerC: 0.05,  // 超温每高 1℃ 降级 5%（封顶三成）
  downgradeCap: 0.3,
  extraBase: 260,       // 增派冷链车起步价（元/趟）
  extraPerKm: 9,        // 增派按距离加（元/公里）
  extraPerPortion: 0.05,// 增派按补送份数加（元/份）
  extraCap: 2400,       // 一趟增派封顶
  claimCapPerStop: 6000,// 一站索赔封顶
  healthCapPerDay: 2,   // 每店每天健康净变化封顶（分）
  tripCap: 120, claimCap: 120,
};
var dlvSdMsg = '';
function _dlvSdNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _dlvSdBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _dlvSdDay() {
  try { if (typeof delivNow === 'function') return delivNow().day; } catch (e) {}
  try { return GAME.state.time.day; } catch (e) { return 214; }
}
function _dlvSdCleanStop(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s) || _dlvSdBadId(s.storeId)) return null;
  var demand = Math.round(_dlvSdNum(s.demand, 0, 100000, 0));
  var out = {
    storeId: s.storeId, storeName: String(s.storeName || '门店').slice(0, 40),
    demand: demand,
    distKm: Math.round(_dlvSdNum(s.distKm, 0, 2000, 0) * 10) / 10,
    arriveMin: Math.round(_dlvSdNum(s.arriveMin, 0, 1439, 540)),
    lateMin: Math.round(_dlvSdNum(s.lateMin, 0, 720, 0)),
    stockoutPortions: Math.round(_dlvSdNum(s.stockoutPortions, 0, demand, 0)),
    wastePortions: Math.round(_dlvSdNum(s.wastePortions, 0, demand, 0)),
    status: ['待签收', '已签收', '已拒收'].indexOf(s.status) >= 0 ? s.status : '待签收',
  };
  if (out.status !== '待签收') {
    out.accepted = Math.round(_dlvSdNum(s.accepted, 0, demand, 0));
    out.shortQty = Math.round(_dlvSdNum(s.shortQty, 0, demand, 0));
    out.damagedQty = Math.round(_dlvSdNum(s.damagedQty, 0, demand, 0));
    out.downgradedQty = Math.round(_dlvSdNum(s.downgradedQty, 0, demand, 0));
    out.tempC = Math.round(_dlvSdNum(s.tempC, -20, 40, 4) * 10) / 10;
    out.onTime = !!s.onTime;
    if (!_dlvSdBadId(s.claimId)) out.claimId = String(s.claimId);
  }
  if (s.extraTrip && typeof s.extraTrip === 'object' && !Array.isArray(s.extraTrip)) {
    out.extraTrip = {
      fee: Math.round(_dlvSdNum(s.extraTrip.fee, 0, DLV_SD.extraCap, 0)),
      day: Math.round(_dlvSdNum(s.extraTrip.day, 0, 100000, 0)),
    };
  }
  return out;
}
/* 坏档清洗：原型键、天文数、串档字段一律收回界内；只在这一格
 * 已经存在时才动它，没有就不建（只看不落键）。 */
function _dlvSdClean(sd) {
  if (!sd || typeof sd !== 'object' || Array.isArray(sd)) return null;
  var trips = [], seen = {};
  (Array.isArray(sd.trips) ? sd.trips : []).forEach(function (t) {
    if (!t || typeof t !== 'object' || Array.isArray(t) || _dlvSdBadId(t.id) || seen[t.id]) return;
    seen[t.id] = 1;
    var stops = [];
    (Array.isArray(t.stops) ? t.stops : []).forEach(function (s) {
      var cs = _dlvSdCleanStop(s);
      if (cs) stops.push(cs);
    });
    if (!stops.length) return;
    trips.push({
      id: String(t.id), day: Math.round(_dlvSdNum(t.day, 0, 100000, 0)),
      kitchenId: _dlvSdBadId(t.kitchenId) ? '' : String(t.kitchenId),
      kitchenName: String(t.kitchenName || '中央厨房').slice(0, 40),
      routeNo: Math.round(_dlvSdNum(t.routeNo, 1, 99, 1)),
      departMin: Math.round(_dlvSdNum(t.departMin, 0, 1439, 360)),
      dueMin: Math.round(_dlvSdNum(t.dueMin, 0, 1439, 540)),
      mode: ['自营', '第三方', '混合'].indexOf(t.mode) >= 0 ? t.mode : '第三方',
      vehicle: String(t.vehicle || '冷链车').slice(0, 40),
      driver: String(t.driver || '').slice(0, 20),
      dispatcher: String(t.dispatcher || '').slice(0, 20),
      tempC: Math.round(_dlvSdNum(t.tempC, -20, 40, 4) * 10) / 10,
      demand: stops.reduce(function (n, s) { return n + s.demand; }, 0),
      routeKm: Math.round(_dlvSdNum(t.routeKm, 0, 5000, 0) * 10) / 10,
      freight: Math.round(_dlvSdNum(t.freight, 0, 1000000, 0)),
      stops: stops,
    });
  });
  var claims = [], cseen = {};
  (Array.isArray(sd.claims) ? sd.claims : []).forEach(function (c) {
    if (!c || typeof c !== 'object' || Array.isArray(c) || _dlvSdBadId(c.id) || cseen[c.id]) return;
    cseen[c.id] = 1;
    claims.push({
      id: String(c.id), tripId: _dlvSdBadId(c.tripId) ? '' : String(c.tripId),
      storeId: _dlvSdBadId(c.storeId) ? '' : c.storeId,
      storeName: String(c.storeName || '门店').slice(0, 40),
      day: Math.round(_dlvSdNum(c.day, 0, 100000, 0)),
      qty: Math.round(_dlvSdNum(c.qty, 0, 100000, 0)),
      amount: Math.round(_dlvSdNum(c.amount, 0, DLV_SD.claimCapPerStop, 0)),
      mode: ['自营', '第三方', '混合'].indexOf(c.mode) >= 0 ? c.mode : '第三方',
      status: ['待索赔', '已冲账', '已补送取消'].indexOf(c.status) >= 0 ? c.status : '待索赔',
      note: String(c.note || '').slice(0, 80),
    });
  });
  var causal = { day: 0, byStore: {} };
  if (sd.causal && typeof sd.causal === 'object' && !Array.isArray(sd.causal)) {
    causal.day = Math.round(_dlvSdNum(sd.causal.day, 0, 100000, 0));
    var bs = (sd.causal.byStore && typeof sd.causal.byStore === 'object' && !Array.isArray(sd.causal.byStore)) ? sd.causal.byStore : {};
    Object.keys(bs).forEach(function (k) {
      if (_dlvSdBadId(k) || !/^-?\d+$/.test(String(k))) return;
      causal.byStore[k] = Math.round(_dlvSdNum(bs[k], -DLV_SD.healthCapPerDay, DLV_SD.healthCapPerDay, 0));
    });
  }
  sd.trips = trips.slice(-DLV_SD.tripCap);
  sd.claims = claims.slice(-DLV_SD.claimCap);
  sd.causal = causal;
  sd.seq = Math.round(_dlvSdNum(sd.seq, 0, 1000000, 0));
  return sd;
}
function _dlvSdPeek() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.delivery : null; } catch (e) {}
  if (!st || typeof st !== 'object' || !st.storeDispatch) return null;
  return _dlvSdClean(st.storeDispatch);
}
function _dlvSdEnsure() {
  var st = dlvCenterState();
  if (!st) return null;
  if (!st.storeDispatch || typeof st.storeDispatch !== 'object' || Array.isArray(st.storeDispatch)) {
    st.storeDispatch = { seq: 0, trips: [], claims: [], causal: { day: 0, byStore: {} } };
  }
  return _dlvSdClean(st.storeDispatch);
}
/* 车辆与司机读真实编制：车读中央厨房车队，司机读供应链中心冷链
 * 主管 / 物流调度在册名单，调度读配送管理中心调度主管 / 调度员；
 * 名单不在场时退回岗位编制人数，不编人名。 */
function _dlvSdCrew() {
  var drivers = [], dispatchers = [];
  try {
    var list = (typeof EMP !== 'undefined' && Array.isArray(EMP)) ? EMP : [];
    list.forEach(function (e) {
      if (!e || !e.name) return;
      if (e.dept === 'scm' && (e.slot === '冷链主管' || e.slot === '物流调度')) drivers.push(e.name);
      if (e.dept === 'dlv' && (e.slot === '调度主管' || e.slot === '调度员')) dispatchers.push(e.name);
    });
  } catch (e) {}
  var driverSeats = 0, dispatcherSeats = 0;
  try {
    (DEPT_POS.scm || []).forEach(function (p) { if (p[0] === '冷链主管' || p[0] === '物流调度') driverSeats += p[2] || 0; });
    (DEPT_POS.dlv || []).forEach(function (p) { if (p[0] === '调度主管' || p[0] === '调度员') dispatcherSeats += p[2] || 0; });
  } catch (e) {}
  return {
    drivers: drivers, dispatchers: dispatchers,
    driverSeats: drivers.length || driverSeats,
    dispatcherSeats: dispatchers.length || dispatcherSeats,
  };
}
function _dlvSdFmtMin(min) {
  min = Math.round(_dlvSdNum(min, 0, 1439, 0));
  var h = Math.floor(min / 60), m = min % 60;
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}
/* 今日车次预览（只读现算，不落键）：逐座投产中央厨房读既有排班，
 * 每条线路一趟车，站序、订货量、距离、到店时窗都照排班走。 */
function dlvStoreDispatchPlan() {
  var day = _dlvSdDay();
  var trips = [], kitchens = [], vehicles = [], coolC = 0;
  try {
    if (typeof kitchenState === 'function') {
      var ks = kitchenState();
      kitchens = (ks.kitchens || []).filter(function (k) { return k && k.state === '投产'; });
      vehicles = (ks.fleet && Array.isArray(ks.fleet.vehicles)) ? ks.fleet.vehicles : [];
    }
  } catch (e) {}
  try {
    if (typeof kitchenColdEquip === 'function') {
      var eq = kitchenColdEquip();
      coolC = (eq && eq.current && eq.current.coolC) || 0;
    }
  } catch (e) {}
  var crew = _dlvSdCrew();
  kitchens.forEach(function (k) {
    var plan = null;
    try { plan = (typeof kitchenDeliveryPlan === 'function') ? kitchenDeliveryPlan(k.id) : null; } catch (e) {}
    if (!plan || !Array.isArray(plan.routes)) return;
    plan.routes.forEach(function (r, ri) {
      var stops = (r.stops || []).map(function (s) {
        return {
          storeId: s.storeId, storeName: s.storeName, demand: Math.round(s.demand || 0),
          distKm: Math.round((s.distKm || 0) * 10) / 10,
          arriveMin: Math.round(s.arriveMin || 0), lateMin: Math.round(s.lateMin || 0),
          stockoutPortions: Math.round(s.stockoutPortions || 0),
          wastePortions: Math.round(s.wastePortions || 0), status: '待签收',
        };
      });
      if (!stops.length) return;
      var worstTransit = 0;
      stops.forEach(function (s) { worstTransit = Math.max(worstTransit, s.arriveMin - (r.departMin || 0)); });
      var tempC = Math.round(Math.max(-2, Math.min(20,
        4 - coolC + Math.max(0, worstTransit - 90) / 60 * 1.2)) * 10) / 10;
      var veh = vehicles[trips.length % Math.max(1, vehicles.length)];
      trips.push({
        id: 'SD-' + day + '-' + k.id + '-' + r.routeNo, day: day,
        kitchenId: k.id, kitchenName: k.name || '中央厨房', routeNo: r.routeNo,
        departMin: Math.round(r.departMin || 360), dueMin: 540,
        mode: plan.mode || '第三方',
        vehicle: plan.mode === '第三方' ? '第三方冷链车'
          : (veh ? '自有冷藏车 ' + veh.id : '自有冷藏车'),
        driver: crew.drivers.length ? crew.drivers[trips.length % crew.drivers.length] : '',
        dispatcher: crew.dispatchers.length ? crew.dispatchers[trips.length % crew.dispatchers.length] : '',
        tempC: tempC,
        demand: stops.reduce(function (n, s) { return n + s.demand; }, 0),
        routeKm: Math.round((r.routeKm || 0) * 10) / 10,
        freight: Math.round(r.cost || 0), stops: stops,
      });
    });
  });
  return {
    day: day, dateTxt: _dlvDateTxt(day), hasKitchen: kitchens.length > 0,
    kitchenCount: kitchens.length, vehicleCount: vehicles.length,
    driverSeats: crew.driverSeats, dispatcherSeats: crew.dispatcherSeats,
    trips: trips,
    freight: trips.reduce(function (n, t) { return n + t.freight; }, 0),
  };
}
function _dlvSdExtraFee(stop) {
  return Math.min(DLV_SD.extraCap, Math.round(
    DLV_SD.extraBase + (stop.distKm || 0) * DLV_SD.extraPerKm +
    (stop.demand || 0) * DLV_SD.extraPerPortion));
}
/* 调度台一屏读数（只读）：今日车次、准时率、待签收、异常清单、
 * 待索赔与眼下能办的动作。没确认发车时看的是排班预览。 */
function dlvStoreDispatchView() {
  var day = _dlvSdDay();
  var sd = _dlvSdPeek();
  var plan = dlvStoreDispatchPlan();
  var stored = sd ? sd.trips.filter(function (t) { return t.day === day; }) : [];
  var confirmed = stored.length > 0;
  var trips = confirmed ? stored : plan.trips;
  var signedStops = 0, onTimeStops = 0, pending = 0, anomalies = [];
  (sd ? sd.trips : []).forEach(function (t) {
    t.stops.forEach(function (s) {
      if (s.status === '待签收') return;
      signedStops++;
      if (s.onTime && s.status === '已签收') onTimeStops++;
    });
  });
  trips.forEach(function (t) {
    if (t.tempC > DLV_SD.tempLimitC) anomalies.push(t.kitchenName + '第 ' + t.routeNo + ' 线车厢预计 ' + t.tempC + '℃，超过 ' + DLV_SD.tempLimitC + '℃ 上限，签收时逐站量温度');
    t.stops.forEach(function (s) {
      if (s.status === '待签收') pending++;
      if (s.status === '待签收' && s.lateMin > 0) anomalies.push(s.storeName + '预计 ' + _dlvSdFmtMin(s.arriveMin) + ' 到，迟到 ' + s.lateMin + ' 分钟' + (s.stockoutPortions ? '，午市缺货约 ' + s.stockoutPortions + ' 份' : ''));
      if (s.status === '已拒收') anomalies.push(s.storeName + '整批拒收（车厢 ' + s.tempC + '℃），等补送或索赔冲账');
      if (s.status === '已签收' && ((s.shortQty || 0) + (s.damagedQty || 0) + (s.downgradedQty || 0)) > 0) {
        anomalies.push(s.storeName + '签收短少 ' + (s.shortQty || 0) + ' 份、破损 ' + (s.damagedQty || 0) + ' 份、超温降级 ' + (s.downgradedQty || 0) + ' 份');
      }
    });
  });
  var claims = sd ? sd.claims.filter(function (c) { return c.status === '待索赔'; }) : [];
  var lateStores = [];
  trips.forEach(function (t) {
    t.stops.forEach(function (s) {
      var need = (s.status === '待签收' && (s.lateMin > 0 || s.stockoutPortions > 0)) ||
        s.status === '已拒收' ||
        (s.status === '已签收' && ((s.shortQty || 0) + (s.damagedQty || 0)) > 0);
      if (need && !s.extraTrip) lateStores.push({ tripId: t.id, storeId: s.storeId, storeName: s.storeName, fee: _dlvSdExtraFee(s) });
    });
  });
  return {
    day: day, dateTxt: _dlvDateTxt(day), hasKitchen: plan.hasKitchen,
    kitchenCount: plan.kitchenCount, vehicleCount: plan.vehicleCount,
    driverSeats: plan.driverSeats, dispatcherSeats: plan.dispatcherSeats,
    confirmed: confirmed, trips: trips, tripCount: trips.length,
    freight: trips.reduce(function (n, t) { return n + t.freight; }, 0),
    onTimeRate: signedStops ? Math.round(onTimeStops / signedStops * 100) : null,
    signedStops: signedStops, pendingSign: pending,
    anomalies: anomalies, claims: claims,
    claimTotal: claims.reduce(function (n, c) { return n + c.amount; }, 0),
    lateStores: lateStores,
  };
}
/* 确认今日发车：把排班落成车次单，门店照单签收。运费已在中央
 * 厨房日结里，不在这里另扣；同一天重复确认不重复建单。 */
function dlvStoreDispatchConfirm() {
  var plan = dlvStoreDispatchPlan();
  if (!plan.trips.length) {
    return { ok: false, reason: 'nokitchen', msg: plan.hasKitchen
      ? '今天没有要往门店送的货，车次先不排。'
      : '还没有投产的中央厨房，各店自己洗自己切，没有晨间车次可排。' };
  }
  var sd = _dlvSdEnsure();
  if (!sd) return { ok: false, reason: 'state', msg: '配送数据还没就绪，稍后再排车次。' };
  var existing = sd.trips.filter(function (t) { return t.day === plan.day; });
  if (existing.length) {
    return { ok: true, already: true, trips: existing.length,
      msg: plan.dateTxt + '的车次已经确认过了，共 ' + existing.length + ' 趟，门店照单签收就行。' };
  }
  plan.trips.forEach(function (t) { sd.trips.push(JSON.parse(JSON.stringify(t))); });
  sd.trips = sd.trips.slice(-DLV_SD.tripCap);
  return { ok: true, trips: plan.trips.length, freight: plan.freight,
    msg: '✔ ' + plan.dateTxt + '共排 ' + plan.trips.length + ' 趟车，'
      + _dlvSdFmtMin(plan.trips[0].departMin) + ' 起陆续发车，9:00 前送到各店备午市；运费 ' + dlvMoney(plan.freight) + ' 随中央厨房日结，不另扣。' };
}
function _dlvSdFindStop(sd, tripId, storeId) {
  if (!sd || _dlvSdBadId(tripId) || _dlvSdBadId(storeId)) return null;
  var found = null;
  sd.trips.forEach(function (t) {
    if (t.id !== String(tripId)) return;
    t.stops.forEach(function (s) { if (String(s.storeId) === String(storeId)) found = { trip: t, stop: s }; });
  });
  return found;
}
/* 因果单一出口：签收结果只动门店健康，每店每天净变化封顶 ±2。 */
function _dlvSdHealth(sd, storeId, delta, day) {
  if (!delta) return 0;
  if (sd.causal.day !== day) sd.causal = { day: day, byStore: {} };
  var key = String(storeId);
  var done = sd.causal.byStore[key] || 0;
  var room = delta > 0 ? DLV_SD.healthCapPerDay - done : -DLV_SD.healthCapPerDay - done;
  var applied = delta > 0 ? Math.min(delta, Math.max(0, room)) : Math.max(delta, Math.min(0, room));
  if (!applied) return 0;
  var store = null;
  try {
    var list = (GAME.state.stores && GAME.state.stores.list) || [];
    list.forEach(function (s) { if (String(s.id) === key) store = s; });
  } catch (e) {}
  if (!store || typeof store.health !== 'number') return 0;
  var next = Math.max(40, Math.min(100, store.health + applied));
  var real = next - store.health;
  if (!real) return 0;
  try {
    if (GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.setHealth === 'function') GAME.mut.stores.setHealth(store.id, next);
    else store.health = next;
  } catch (e) { store.health = next; }
  sd.causal.byStore[key] = done + real;
  return real;
}
function _dlvSdPortionValue() {
  try {
    if (typeof kitchenPortionValue === 'function') {
      var v = kitchenPortionValue();
      if (v > 0) return v;
    }
  } catch (e) {}
  return 1.7;
}
/* 门店签收：量温度、点短少与破损。超温降级、严重超温整批拒收；
 * 短少破损降级登记索赔（先记账不进钱，冲账另点）；签收本身不扣
 * 钱——货款与运费都在中央厨房那本账里。 */
function dlvStoreDispatchSign(tripId, storeId, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var sd = _dlvSdPeek();
  var found = _dlvSdFindStop(sd, tripId, storeId);
  if (!found) return { ok: false, reason: 'notfound', msg: '没找到这趟车这一站，先确认今日车次再签收。' };
  var trip = found.trip, stop = found.stop;
  if (trip.day > _dlvSdDay()) return { ok: false, reason: 'future', msg: '这趟车还没发车，货到了店里再签收。' };
  if (stop.status !== '待签收') return { ok: false, reason: 'signed', msg: stop.storeName + '这一站已经' + stop.status + '了，不重复签。' };
  var shortQty = Math.round(_dlvSdNum(opts.shortQty, 0, stop.demand, 0));
  var damagedQty = Math.round(_dlvSdNum(opts.damagedQty, 0, stop.demand, 0));
  if (shortQty + damagedQty > stop.demand) {
    return { ok: false, reason: 'qty', msg: '短少加破损超过了这站的订货量 ' + stop.demand + ' 份，点清了再签。' };
  }
  var tempC = (typeof opts.tempC === 'number' && isFinite(opts.tempC))
    ? Math.round(_dlvSdNum(opts.tempC, -20, 40, trip.tempC) * 10) / 10 : trip.tempC;
  var arriveMin = (typeof opts.arriveMin === 'number' && isFinite(opts.arriveMin))
    ? Math.round(_dlvSdNum(opts.arriveMin, 0, 1439, stop.arriveMin)) : stop.arriveMin;
  var rejected = tempC > DLV_SD.tempRejectC;
  var downgradedQty = 0;
  if (!rejected && tempC > DLV_SD.tempLimitC) {
    downgradedQty = Math.round(stop.demand * Math.min(DLV_SD.downgradeCap, (tempC - DLV_SD.tempLimitC) * DLV_SD.downgradePerC));
  }
  var accepted = rejected ? 0 : Math.max(0, stop.demand - shortQty - damagedQty - downgradedQty);
  var claimQty = rejected ? stop.demand : shortQty + damagedQty + downgradedQty;
  var claimAmount = Math.min(DLV_SD.claimCapPerStop, Math.round(claimQty * _dlvSdPortionValue()));
  var onTime = arriveMin <= trip.dueMin;
  /* 全部校验完才落账 */
  stop.status = rejected ? '已拒收' : '已签收';
  stop.accepted = accepted;
  stop.shortQty = rejected ? 0 : shortQty;
  stop.damagedQty = rejected ? 0 : damagedQty;
  stop.downgradedQty = downgradedQty;
  stop.tempC = tempC;
  stop.arriveMin = arriveMin;
  stop.onTime = onTime;
  var claim = null;
  if (claimQty > 0 && claimAmount > 0) {
    sd.seq++;
    claim = {
      id: 'SDC-' + trip.day + '-' + sd.seq, tripId: trip.id, storeId: stop.storeId,
      storeName: stop.storeName, day: trip.day, qty: claimQty, amount: claimAmount,
      mode: trip.mode, status: '待索赔',
      note: rejected ? '车厢 ' + tempC + '℃ 整批拒收' : '短少 ' + shortQty + ' 份、破损 ' + damagedQty + ' 份、超温降级 ' + downgradedQty + ' 份',
    };
    stop.claimId = claim.id;
    sd.claims.push(claim);
    sd.claims = sd.claims.slice(-DLV_SD.claimCap);
  }
  /* 健康封顶按签收当天算：攒多天旧车次同一天签，不逐趟刷分 */
  var healthDelta = _dlvSdHealth(sd, stop.storeId,
    (rejected || !onTime && arriveMin - trip.dueMin >= 60 || stop.stockoutPortions > 0) ? -1
      : (onTime && claimQty === 0 ? 1 : 0), _dlvSdDay());
  var msg = rejected
    ? '✘ ' + stop.storeName + '整批拒收：车厢 ' + tempC + '℃ 超过 ' + DLV_SD.tempRejectC + '℃，这批货不上桌，已登记索赔 ' + dlvMoney(claimAmount) + '，增派补送或冲账二选一。'
    : '✔ ' + stop.storeName + '已签收 ' + accepted + ' / ' + stop.demand + ' 份，' + _dlvSdFmtMin(arriveMin) + ' 到店' + (onTime ? '，赶在 9:00 前' : '，迟到 ' + (arriveMin - trip.dueMin) + ' 分钟')
      + (tempC > DLV_SD.tempLimitC ? '；车厢 ' + tempC + '℃ 超温，降级 ' + downgradedQty + ' 份' : '；车厢 ' + tempC + '℃')
      + (claim ? '；短少破损已登记索赔 ' + dlvMoney(claimAmount) + '，等冲账' : '') + '。';
  return { ok: true, rejected: rejected, accepted: accepted, claimQty: claimQty,
    claimAmount: claimAmount, claimId: claim ? claim.id : '', onTime: onTime,
    tempC: tempC, healthDelta: healthDelta, msg: msg };
}
/* 索赔冲账：第三方承运的赔回现金、冲掉已付损耗；自营车队内部
 * 冲账不进现金。同一笔只冲一次，金额封顶在登记货值内。 */
function dlvStoreDispatchClaim(claimId) {
  var sd = _dlvSdPeek();
  if (!sd || _dlvSdBadId(claimId)) return { ok: false, reason: 'notfound', msg: '没找到这笔索赔。' };
  var claim = null;
  sd.claims.forEach(function (c) { if (c.id === String(claimId)) claim = c; });
  if (!claim) return { ok: false, reason: 'notfound', msg: '没找到这笔索赔。' };
  if (claim.status !== '待索赔') return { ok: false, reason: 'done', msg: '这笔索赔已经' + claim.status + '了，不重复冲。' };
  if (claim.mode !== '自营' && claim.amount > 0) {
    var earned = false;
    try {
      earned = !!(GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function' &&
        GAME.mut.money.earn(claim.amount, '冷链索赔冲账·' + claim.storeName + ' ' + claim.note));
    } catch (e) { earned = false; }
    if (!earned) return { ok: false, reason: 'money', msg: '索赔款眼下入不了账，稍后再冲，登记还在。' };
  }
  claim.status = '已冲账';
  return { ok: true, amount: claim.amount, cashIn: claim.mode !== '自营' ? claim.amount : 0,
    msg: claim.mode === '自营'
      ? '✔ ' + claim.storeName + '这笔 ' + dlvMoney(claim.amount) + ' 已在自家车队账上冲掉，不进现金，司机与调度记一笔。'
      : '✔ ' + claim.storeName + '索赔 ' + dlvMoney(claim.amount) + ' 已冲账到账，冲掉先前付的损耗。' };
}
/* 增派一辆冷链车补送：迟到、缺货、拒收或短少的店才增派；补送费
 * 当场真扣并过大事聚合门，被拦或现金不够一分不动。补送到货后
 * 对应索赔自动取消——货补上了就不再赔钱，防双得。 */
function dlvStoreDispatchExtra(storeId, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var day = _dlvSdDay();
  var sd = _dlvSdPeek();
  if (!sd || _dlvSdBadId(storeId)) return { ok: false, reason: 'notfound', msg: '先确认今日车次，再看哪家店要增派补送。' };
  var found = null;
  sd.trips.forEach(function (t) {
    if (t.day !== day) return;
    t.stops.forEach(function (s) { if (String(s.storeId) === String(storeId)) found = { trip: t, stop: s }; });
  });
  if (!found) return { ok: false, reason: 'notfound', msg: '今天的车次里没有这家店。' };
  var trip = found.trip, stop = found.stop;
  if (stop.extraTrip) return { ok: false, reason: 'already', msg: stop.storeName + '今天已经增派过一辆车了，先等它到。' };
  var need = (stop.status === '待签收' && (stop.lateMin > 0 || stop.stockoutPortions > 0)) ||
    stop.status === '已拒收' ||
    (stop.status === '已签收' && ((stop.shortQty || 0) + (stop.damagedQty || 0)) > 0);
  if (!need) return { ok: false, reason: 'noneed', msg: stop.storeName + '今天的货按时足量，不用增派，钱省下来。' };
  /* 索赔已冲账进钱的站不能再补送：赔的钱和补的货只能得一样，防双得 */
  var paidClaim = null;
  sd.claims.forEach(function (c) {
    if (c.id === stop.claimId && c.status === '已冲账' && c.mode !== '自营' && c.amount > 0) paidClaim = c;
  });
  if (paidClaim) {
    return { ok: false, reason: 'claimed', msg: stop.storeName + '这站的索赔 ' + dlvMoney(paidClaim.amount) + ' 已经冲账到账了，赔的钱和补的货只能得一样，不再增派。' };
  }
  var fee = _dlvSdExtraFee(stop);
  var cash = dlvCash();
  if (cash != null && cash < fee) {
    return { ok: false, reason: 'cash', cost: fee, cash: cash,
      msg: '账上现金只有 ' + dlvMoney(cash) + '，增派一辆冷链车要 ' + dlvMoney(fee) + '，先看看现金再增派，一分没动。' };
  }
  if (typeof governanceMajorExecuteGate === 'function') {
    var gate = null;
    try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, reason: 'gate', cost: fee,
        msg: '老板那边还没核对清楚，增派补送先放一放，核对完再办，钱一分没动。' };
    }
    if (gate) {
      return { ok: false, reason: 'gate', cost: fee, needFounderConfirm: !!gate.needFounderConfirm,
        founderMustDecide: !!gate.founderMustDecide, blockedBy: gate.blockedBy || [],
        msg: (gate.reason || '这件大事须你亲手拍板') + '。增派补送要花 ' + dlvMoney(fee) + '，没确认之前一分钱不动。' };
    }
  }
  var paid = false;
  try {
    paid = !!(GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(fee, '增派冷链车补送·' + stop.storeName));
  } catch (e) { paid = false; }
  if (!paid) {
    try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
    return { ok: false, reason: 'cash', cost: fee, msg: '现金不够付增派补送费 ' + dlvMoney(fee) + '，车没派，钱一分没动。' };
  }
  stop.extraTrip = { fee: fee, day: day };
  var restored = 0;
  if (stop.status === '待签收') {
    stop.arriveMin = Math.min(stop.arriveMin, trip.dueMin - 15);
    stop.lateMin = 0;
    stop.stockoutPortions = 0;
  } else {
    restored = stop.status === '已拒收' ? stop.demand : (stop.shortQty || 0) + (stop.damagedQty || 0);
    stop.accepted = Math.min(stop.demand, (stop.accepted || 0) + restored);
    if (stop.status === '已拒收') stop.status = '已签收';
    stop.shortQty = 0; stop.damagedQty = 0;
    sd.claims.forEach(function (c) {
      if (c.id === stop.claimId && c.status === '待索赔') c.status = '已补送取消';
    });
  }
  var healthDelta = _dlvSdHealth(sd, stop.storeId, 1, day);
  return { ok: true, fee: fee, restored: restored, healthDelta: healthDelta,
    msg: '✔ 已增派一辆冷链车给' + stop.storeName + '补送，补送费 ' + dlvMoney(fee) + ' 已扣'
      + (restored ? '，补回 ' + restored + ' 份，对应索赔自动取消' : '，赶在 9:00 前到店备午市') + '。' };
}
/* 配送调度卡：今日车次 / 准时率 / 待签收 / 异常清单 / 可办动作。 */
function dlvStoreDispatchHTML() {
  var v = dlvStoreDispatchView();
  var msg = dlvSdMsg;
  dlvSdMsg = '';
  if (!v.hasKitchen && !v.tripCount) {
    return '<div class="miniCard glass" id="dlvSdCard" style="margin-bottom:12px"><h4>中央厨房到门店 · 今日车次</h4>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700">' + v.dateTxt + '还没有投产的中央厨房，各店自己洗自己切，没有晨间车次。厂投产后，这里按各店订货量与距离排车、逐站签收。</div>' +
      '<span class="cnt dlvSdMsg">' + msg + '</span></div>';
  }
  var rows = v.trips.map(function (t) {
    var stopTxt = t.stops.map(function (s) {
      var st = s.status === '待签收'
        ? (s.lateMin > 0 ? '<b style="color:#FF9D9D">预计 ' + _dlvSdFmtMin(s.arriveMin) + ' 到 · 迟到 ' + s.lateMin + ' 分钟</b>' : '预计 ' + _dlvSdFmtMin(s.arriveMin) + ' 到')
        : s.status + ' ' + (s.accepted || 0) + '/' + s.demand + ' 份 · 车厢 ' + s.tempC + '℃';
      var signBtn = (v.confirmed && s.status === '待签收')
        ? ' <button class="actBtn" data-sd-sign="' + t.id + '|' + s.storeId + '">签收</button>' : '';
      return '<div class="kvR"><span>' + s.storeName + ' · 订 ' + s.demand + ' 份 · ' + s.distKm + ' 公里<br><small style="color:var(--mut)">' + st + (s.extraTrip ? ' · 已增派补送 ¥' + s.extraTrip.fee : '') + '</small></span><span>' + signBtn + '</span></div>';
    }).join('');
    return '<div style="margin-top:8px"><b>' + t.kitchenName + ' · 第 ' + t.routeNo + ' 线</b>' +
      '<span style="font-size:12px;color:var(--mut);font-weight:700"> ' + _dlvSdFmtMin(t.departMin) + ' 发车 · ' + t.vehicle
      + (t.driver ? ' · 司机 ' + t.driver : '') + (t.dispatcher ? ' · 调度 ' + t.dispatcher : '')
      + ' · 车厢预计 ' + t.tempC + '℃ · 全程 ' + t.routeKm + ' 公里 · 运费 ' + dlvMoney(t.freight) + ' 随中央厨房日结</span>' + stopTxt + '</div>';
  }).join('');
  var anomalyHtml = v.anomalies.length
    ? '<h4 style="margin-top:10px">异常清单 · ' + v.anomalies.length + ' 件</h4>' + v.anomalies.slice(0, 8).map(function (a) {
        return '<div style="font-size:12px;font-weight:700;color:#F5C86B;margin-top:4px">' + a + '</div>';
      }).join('')
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">今天车次没有异常，各店按时足量。</div>';
  var claimBtns = v.claims.map(function (c) {
    return '<div class="kvR"><span>' + c.storeName + ' · ' + c.note + '<br><small style="color:var(--mut)">索赔 ' + dlvMoney(c.amount) + ' · ' + _dlvDateTxt(c.day) + '</small></span>' +
      '<button class="actBtn" data-sd-claim="' + c.id + '">索赔冲账</button></div>';
  }).join('');
  var extraBtns = (v.confirmed ? v.lateStores : []).map(function (x) {
    return '<button class="actBtn" data-sd-extra="' + x.storeId + '">增派冷链车给' + x.storeName + '补送 · ' + dlvMoney(x.fee) + '</button>';
  }).join(' ');
  return '<div class="miniCard glass" id="dlvSdCard" style="margin-bottom:12px"><h4>中央厨房到门店 · 今日车次</h4>' +
    dlvKpiRow([
      ['今日车次', v.tripCount + ' 趟', v.dateTxt + (v.confirmed ? '已确认发车' : '排班预览，确认后发车')],
      ['到店准时率', v.onTimeRate == null ? '—' : v.onTimeRate + '%', v.signedStops ? '已签收 ' + v.signedStops + ' 站里 9:00 前到的占比' : '还没有签收记录'],
      ['待签收', v.pendingSign + ' 站', '门店量温度、点短少破损后签'],
      ['待索赔', v.claims.length + ' 笔 · ' + dlvMoney(v.claimTotal), '短少破损超温登记，冲账才进钱'],
    ]) +
    '<div class="cpNote" style="margin:6px 0">车次按各店订货量、距离与 9:00 前到店备午市的时窗排：' + v.kitchenCount + ' 座中央厨房出货，自有冷藏车 ' + v.vehicleCount + ' 辆，冷链与调度在册 ' + (v.driverSeats + v.dispatcherSeats) + ' 人。签收量温度、点短少与破损：车厢超过 ' + DLV_SD.tempLimitC + '℃ 降级、超过 ' + DLV_SD.tempRejectC + '℃ 整批拒收不上桌。日常运费随中央厨房日结，这里不另扣；只有增派补送当场花钱。</div>' +
    '<div class="toolRow">' + (v.confirmed ? '' : '<button class="actBtn" data-sd-confirm="1">确认今日车次发车</button>') + extraBtns +
    '<span class="cnt dlvSdMsg">' + msg + '</span></div>' +
    rows + anomalyHtml +
    (claimBtns ? '<h4 style="margin-top:10px">待索赔冲账</h4>' + claimBtns : '') +
    '</div>';
}
function dlvStoreDispatchBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    dlvSdMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-sd-confirm]').forEach(function (b) {
    b.addEventListener('click', function () { var r = dlvStoreDispatchConfirm(); done(r.msg); });
  });
  root.querySelectorAll('[data-sd-sign]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.dataset.sdSign || '').split('|');
      var r = dlvStoreDispatchSign(parts[0], isNaN(+parts[1]) ? parts[1] : +parts[1], {});
      done(r.msg);
    });
  });
  root.querySelectorAll('[data-sd-claim]').forEach(function (b) {
    b.addEventListener('click', function () { var r = dlvStoreDispatchClaim(b.dataset.sdClaim); done(r.msg); });
  });
  root.querySelectorAll('[data-sd-extra]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sid = isNaN(+b.dataset.sdExtra) ? b.dataset.sdExtra : +b.dataset.sdExtra;
      var r = dlvStoreDispatchExtra(sid, {});
      if (r && r.needFounderConfirm && dlvConfirm(r.msg + '\n确认要增派吗？')) {
        r = dlvStoreDispatchExtra(sid, { founderConfirmed: true });
      }
      done(r.msg);
    });
  });
}

/* ================= 中央厨房日配 · 冷链车装载与损耗（v3.19） =================
 * 真实日配里一车装不装得下不只看份数：各店订货量、菜单上半成品
 * 品类越丰富，周转箱与隔温箱占的地方越多；挂靠门店的卫星厨房
 * （暗厨）当日备货也要搭这趟车。按体积算每趟装载率：超过车厢
 * 装不下的自动分一辆车，额外运费真扣并过大事聚合门；装得太满
 * 冷气循环不开，温控损耗上升——只经食材损耗钱一处传导（不动
 * 门店健康，迟到口碑仍归中央厨房日结与签收那两处，防双计），
 * 损耗率与每日金额双封顶；装载率过低的车次拼一辆能省运费，
 * 省多少明说，拼车档才真省（省下的冲回现金，封顶）。
 * 老板定发车档：拼车省钱（串线拼车、装得满些再分车，省运费但
 * 损耗门槛更低）/ 准时优先（开局默认档，照现行排班，常规装载
 * 不多扣一分、不落键）/ 满载直达（装到九成二就分车直达，额外
 * 运费多些、温控损耗少些）。日常运费与迟到损耗仍只在中央厨房
 * 日结扣一处，这里只结装载带来的增量：分车费 + 装载损耗 −
 * 拼车省下的运费，净额一笔进出钱，分项明说不双计。
 * 状态挂已持久化的配送域 coldChainLoad，懒种子：只看不落键、
 * 默认档没动过零变化；旧档没有这一格照常打开，存档格式仍为 1。
 * 日结钩子：dlvColdChainDailySettle(day, opts) 由日推进在当天
 * 车次定下后调用（同一天只结一次）；配送中心卡上也可亲手结。 */
var DLV_CC = {
  truckM3: 12,           // 4.2 米冷藏车可用容积（立方米，扣冷机与留空）
  portionM3: 0.003,      // 一份半成品连周转箱间隙约占 3 升
  crateM3PerSku: 0.05,   // 每店每种半成品一格周转/隔温箱占地
  skuRichFree: 4,        // 品类不超过 4 种不额外占地，超出逐种加
  skuRichPer: 0.008, skuRichCap: 0.04,
  darkPerSqm: 4.5,       // 卫星厨房每平方米当日备货份数
  darkCapEach: 360, darkCapPerStop: 720,
  lowLoad: 0.55,         // 装载率低于此算装得太空，拼车有得省
  lossRateCap: 0.05,     // 装载损耗率封顶（占订货量）
  lossMoneyCapDay: 3000, // 每日装载损耗钱封顶
  extraBase: 260, extraPerKm: 6, extraCapEach: 1800, extraCapDay: 6000,
  mergeSaveRate: 0.55,   // 拼掉一趟省下其运费的份额
  mergeSaveCapEach: 900, mergeSaveCapDay: 2500,
  recordCap: 60,
  strategies: {
    '拼车省钱': { capRatio: 0.98, lossLine: 0.85, lossMult: 1.3, merge: true,
      note: '装得太空的车次串成一辆，运费省下来；车装得满、串的店多，冷气更吃紧，损耗门槛放低' },
    '准时优先': { capRatio: 1, lossLine: 0.88, lossMult: 1, merge: false,
      note: '照现行排班发车，装不下才分车；装得太空也不拼，省下的运费就不要了' },
    '满载直达': { capRatio: 0.92, lossLine: 0.88, lossMult: 0.5, merge: false,
      note: '装到九成二就分一辆车直达各店，额外运费多些，车厢不挤、温控损耗少些' },
  },
};
var DLV_CC_DEFAULT = '准时优先';
var dlvCcMsg = '';
function _dlvCcStrategyOk(s) {
  return s === '拼车省钱' || s === '准时优先' || s === '满载直达';
}
/* 坏档清洗：只在这一格已经存在时才动它，没有就不建（只看不落键）。 */
function _dlvCcClean(cc) {
  if (!cc || typeof cc !== 'object' || Array.isArray(cc)) return null;
  var seen = {}, records = [];
  (Array.isArray(cc.records) ? cc.records : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    if (!isFinite(+r.day) || +r.day < 0) return;
    var day = Math.round(_dlvSdNum(r.day, 0, 100000, -1));
    if (seen[day]) return;
    seen[day] = 1;
    records.push({
      day: day,
      strategy: _dlvCcStrategyOk(r.strategy) ? r.strategy : DLV_CC_DEFAULT,
      trips: Math.round(_dlvSdNum(r.trips, 0, 999, 0)),
      vehicles: Math.round(_dlvSdNum(r.vehicles, 0, 999, 0)),
      extraVehicles: Math.round(_dlvSdNum(r.extraVehicles, 0, 999, 0)),
      mergedTrips: Math.round(_dlvSdNum(r.mergedTrips, 0, 999, 0)),
      extraFee: Math.round(_dlvSdNum(r.extraFee, 0, DLV_CC.extraCapDay, 0)),
      lossPortions: Math.round(_dlvSdNum(r.lossPortions, 0, 1000000, 0)),
      lossMoney: Math.round(_dlvSdNum(r.lossMoney, 0, DLV_CC.lossMoneyCapDay, 0)),
      saving: Math.round(_dlvSdNum(r.saving, 0, DLV_CC.mergeSaveCapDay, 0)),
      net: 0, /* 下面按分项重算，坏档改净额不算数 */
    });
  });
  records.forEach(function (r) { r.net = r.extraFee + r.lossMoney - r.saving; });
  cc.strategy = _dlvCcStrategyOk(cc.strategy) ? cc.strategy : DLV_CC_DEFAULT;
  cc.records = records.slice(-DLV_CC.recordCap);
  cc.seq = Math.round(_dlvSdNum(cc.seq, 0, 1000000, 0));
  return cc;
}
function _dlvCcPeek() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.delivery : null; } catch (e) {}
  if (!st || typeof st !== 'object' || !st.coldChainLoad) return null;
  return _dlvCcClean(st.coldChainLoad);
}
function _dlvCcEnsure() {
  var st = dlvCenterState();
  if (!st) return null;
  if (!st.coldChainLoad || typeof st.coldChainLoad !== 'object' || Array.isArray(st.coldChainLoad)) {
    st.coldChainLoad = { strategy: DLV_CC_DEFAULT, records: [], seq: 0 };
  }
  return _dlvCcClean(st.coldChainLoad);
}
function dlvColdChainStrategy() {
  var cc = _dlvCcPeek();
  return cc ? cc.strategy : DLV_CC_DEFAULT;
}
/* 菜单半成品品类丰富度：数在售菜配方里用到的半成品品类；
 * 菜单读不到时数中央厨房半成品目录。只读现算，不落键。 */
function _dlvCcSkuCount() {
  var seen = {}, n = 0;
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && Array.isArray(dst.library) && dst.library.length) {
      var menuIds = (Array.isArray(dst.menu) && dst.menu.length) ? dst.menu : null;
      dst.library.forEach(function (d) {
        if (!d || !Array.isArray(d.recipe)) return;
        if (menuIds && menuIds.indexOf(d.id) < 0) return;
        d.recipe.forEach(function (r) {
          if (r && r.pre && !_dlvSdBadId(r.pre) && !seen[r.pre]) { seen[r.pre] = 1; n++; }
        });
      });
      if (n > 0) return Math.min(24, n);
    }
  } catch (e) {}
  try {
    var ks = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.kitchen : null;
    if (ks && Array.isArray(ks.semis) && ks.semis.length) return Math.min(24, ks.semis.length);
  } catch (e) {}
  return 6; /* 半成品目录六个品类，与中央厨房目录同数 */
}
/* 卫星厨房当日备货：营业中的按面积备货，搭挂靠门店那趟车；
 * 挂靠店不在今日车次里时搭同城第一站，都没有就明说没搭上。 */
function _dlvCcDarkByStop(trips) {
  var byStop = {}, unassigned = 0, kitchens = 0;
  var list = [];
  try {
    var cross = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.cross : null;
    if (cross && cross.satKitchen && Array.isArray(cross.satKitchen.list)) list = cross.satKitchen.list;
  } catch (e) {}
  if (!list.length) return { byStop: byStop, unassigned: 0, kitchens: 0 };
  var storeCity = {};
  try {
    ((GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && !_dlvSdBadId(s.id)) storeCity[String(s.id)] = s.city || '';
    });
  } catch (e) {}
  var seenSpot = Object.create(null), seenId = Object.create(null);
  var today = _dlvSdDay();
  list.forEach(function (k) {
    if (!k || typeof k !== 'object' || k.status !== '营业中' || _dlvSdBadId(k.id)) return;
    if (seenId[k.id]) return;
    seenId[k.id] = true;
    var spot = String(k.city || '') + '|' + String(k.area || '');
    if (k.area && seenSpot[spot]) return; /* 同商圈重复的一座不重复备货占车 */
    if (k.area) seenSpot[spot] = true;
    /* 欠租停单/还没开业的卫星厨房不备货搭车 */
    if (isFinite(+k.openDay) && +k.openDay > today) return;
    if (isFinite(+k.prepaidThroughDay) && +k.prepaidThroughDay < today) return;
    var portions = Math.min(DLV_CC.darkCapEach,
      Math.round(_dlvSdNum(k.areaSqm, 0, 200, 40) * DLV_CC.darkPerSqm));
    if (portions <= 0) return;
    kitchens++;
    var key = null;
    trips.forEach(function (t) {
      t.stops.forEach(function (s) {
        if (!key && k.anchorId != null && String(s.storeId) === String(k.anchorId)) key = String(s.storeId);
      });
    });
    if (!key && k.city) {
      trips.forEach(function (t) {
        t.stops.forEach(function (s) {
          if (!key && storeCity[String(s.storeId)] === k.city) key = String(s.storeId);
        });
      });
    }
    if (!key) { unassigned += portions; return; }
    byStop[key] = Math.min(DLV_CC.darkCapPerStop, (byStop[key] || 0) + portions);
  });
  return { byStop: byStop, unassigned: unassigned, kitchens: kitchens };
}
/* 一站货占多少地方：订货份数 + 卫星厨房备货，按份体积折算，
 * 品类越丰富周转箱越多、占地再加一截。 */
function _dlvCcStopVolume(stop, skuCount, darkPortions) {
  var demand = Math.round(_dlvSdNum(stop && stop.demand, 0, 100000, 0));
  var dark = Math.round(_dlvSdNum(darkPortions, 0, DLV_CC.darkCapPerStop, 0));
  var rich = 1 + Math.min(DLV_CC.skuRichCap,
    Math.max(0, skuCount - DLV_CC.skuRichFree) * DLV_CC.skuRichPer);
  var m3 = (demand + dark) * DLV_CC.portionM3 * rich + skuCount * DLV_CC.crateM3PerSku;
  return { demand: demand, darkPortions: dark, m3: Math.round(m3 * 100) / 100 };
}
/* 按某一发车档现算今日装载账（只读，不落键不扣钱）：逐趟体积与
 * 装载率、要分几辆车、装载损耗预估、拼车能省多少。拼车档先把
 * 装得太空的车次两两串成一辆（串完装不下就不串），再看分车；
 * 损耗按分车/拼车后每辆车的真实装载率算，不按分车前吓人。 */
function _dlvCcCalc(strategy) {
  var cfg = DLV_CC.strategies[strategy] || DLV_CC.strategies[DLV_CC_DEFAULT];
  var view = dlvStoreDispatchView();
  var skuCount = _dlvCcSkuCount();
  var dark = _dlvCcDarkByStop(view.trips);
  var capM3 = DLV_CC.truckM3 * cfg.capRatio;
  var trips = view.trips.map(function (t) {
    var stops = t.stops.map(function (s) {
      var v = _dlvCcStopVolume(s, skuCount, dark.byStop[String(s.storeId)] || 0);
      return { storeId: s.storeId, storeName: s.storeName, demand: v.demand,
        darkPortions: v.darkPortions, m3: v.m3, distKm: s.distKm || 0 };
    });
    var m3 = Math.round(stops.reduce(function (n, s) { return n + s.m3; }, 0) * 100) / 100;
    return { tripId: t.id, kitchenName: t.kitchenName, routeNo: t.routeNo,
      stops: stops, demand: stops.reduce(function (n, s) { return n + s.demand; }, 0),
      darkPortions: stops.reduce(function (n, s) { return n + s.darkPortions; }, 0),
      m3: m3, load: Math.round(m3 / DLV_CC.truckM3 * 1000) / 1000,
      routeKm: t.routeKm || 0, freight: t.freight || 0, departMin: t.departMin };
  });
  /* 车辆清单：拼车档先串太空的车次，其余一趟一辆起步 */
  var vehicles = trips.map(function (t) {
    return { m3: t.m3, demand: t.demand, routeKm: t.routeKm, freight: t.freight,
      tripIds: [t.tripId], merged: false };
  });
  var mergedTrips = 0, saving = 0;
  if (cfg.merge && vehicles.length > 1) {
    var sorted = vehicles.slice().sort(function (a, b) { return a.m3 - b.m3; });
    var used = {}, merged = [];
    sorted.forEach(function (v) {
      if (used[v.tripIds[0]]) return;
      var partner = null;
      if (v.m3 / DLV_CC.truckM3 < DLV_CC.lowLoad) {
        sorted.forEach(function (w) {
          if (partner || w === v || used[w.tripIds[0]]) return;
          if (v.m3 + w.m3 <= capM3) partner = w;
        });
      }
      if (partner) {
        used[v.tripIds[0]] = 1; used[partner.tripIds[0]] = 1;
        mergedTrips++;
        saving += Math.min(DLV_CC.mergeSaveCapEach,
          Math.round(Math.min(v.freight, partner.freight) * DLV_CC.mergeSaveRate));
        merged.push({ m3: Math.round((v.m3 + partner.m3) * 100) / 100,
          demand: v.demand + partner.demand,
          routeKm: Math.max(v.routeKm, partner.routeKm),
          freight: v.freight + partner.freight,
          tripIds: v.tripIds.concat(partner.tripIds), merged: true });
      } else {
        used[v.tripIds[0]] = 1;
        merged.push(v);
      }
    });
    vehicles = merged;
    saving = Math.min(DLV_CC.mergeSaveCapDay, saving);
  }
  /* 分车与损耗：每辆车装超上限就分，分完逐辆看装载率定损耗 */
  var portionValue = _dlvSdPortionValue();
  var extraVehicles = 0, extraFee = 0, lossPortions = 0, vehicleCount = 0, worstLoad = 0;
  var vehicleRows = [];
  vehicles.forEach(function (v) {
    var need = Math.max(1, Math.ceil(v.m3 / capM3 - 1e-9));
    var extra = need - 1;
    extraVehicles += extra;
    vehicleCount += need;
    var feeEach = Math.min(DLV_CC.extraCapEach,
      Math.round(DLV_CC.extraBase + v.routeKm * DLV_CC.extraPerKm));
    extraFee += extra * feeEach;
    var eachLoad = need ? (v.m3 / need) / DLV_CC.truckM3 : 0;
    worstLoad = Math.max(worstLoad, eachLoad);
    var lossRate = 0;
    if (eachLoad > cfg.lossLine) {
      lossRate = Math.min(DLV_CC.lossRateCap, (eachLoad - cfg.lossLine) * 0.25 * cfg.lossMult);
    }
    var lp = Math.round(v.demand * lossRate);
    lossPortions += lp;
    vehicleRows.push({ tripIds: v.tripIds, m3: v.m3, vehicles: need,
      extraVehicles: extra, loadEach: Math.round(eachLoad * 1000) / 1000,
      lossRate: Math.round(lossRate * 10000) / 10000, lossPortions: lp,
      merged: !!v.merged });
  });
  extraFee = Math.min(DLV_CC.extraCapDay, extraFee);
  var lossMoney = Math.min(DLV_CC.lossMoneyCapDay, Math.round(lossPortions * portionValue));
  var totalM3 = Math.round(trips.reduce(function (n, t) { return n + t.m3; }, 0) * 100) / 100;
  var lowTrips = trips.filter(function (t) { return t.load < DLV_CC.lowLoad; }).length;
  /* 不拼车时也把「拼了能省多少」算给老板看，明说放弃了多少 */
  var mergeOpportunity = 0;
  if (!cfg.merge && trips.length > 1) {
    mergeOpportunity = _dlvCcCalcMergeSaving(trips);
  }
  return {
    day: view.day, dateTxt: view.dateTxt, hasKitchen: view.hasKitchen,
    confirmed: view.confirmed, strategy: strategy, skuCount: skuCount,
    darkKitchens: dark.kitchens, darkUnassigned: dark.unassigned,
    darkPortions: trips.reduce(function (n, t) { return n + t.darkPortions; }, 0),
    trips: trips, tripCount: trips.length, vehicles: vehicleRows,
    vehicleCount: vehicleCount, extraVehicles: extraVehicles,
    mergedTrips: mergedTrips, lowTrips: lowTrips,
    totalM3: totalM3, truckM3: DLV_CC.truckM3,
    avgLoad: vehicleCount ? Math.round(totalM3 / (vehicleCount * DLV_CC.truckM3) * 1000) / 1000 : 0,
    worstLoad: Math.round(worstLoad * 1000) / 1000,
    demand: trips.reduce(function (n, t) { return n + t.demand; }, 0),
    extraFee: extraFee, lossPortions: lossPortions, lossMoney: lossMoney,
    saving: saving, mergeOpportunity: mergeOpportunity,
    net: extraFee + lossMoney - saving,
  };
}
/* 只算拼车能省多少（不递归整档现算）：太空的车次两两串、串得下才算。 */
function _dlvCcCalcMergeSaving(trips) {
  var capM3 = DLV_CC.truckM3 * DLV_CC.strategies['拼车省钱'].capRatio;
  var sorted = trips.slice().sort(function (a, b) { return a.m3 - b.m3; });
  var used = {}, saving = 0;
  sorted.forEach(function (t) {
    if (used[t.tripId] || t.load >= DLV_CC.lowLoad) return;
    var partner = null;
    sorted.forEach(function (w) {
      if (partner || w === t || used[w.tripId]) return;
      if (t.m3 + w.m3 <= capM3) partner = w;
    });
    if (partner) {
      used[t.tripId] = 1; used[partner.tripId] = 1;
      saving += Math.min(DLV_CC.mergeSaveCapEach,
        Math.round(Math.min(t.freight, partner.freight) * DLV_CC.mergeSaveRate));
    }
  });
  return Math.min(DLV_CC.mergeSaveCapDay, saving);
}
/* 装载卡一屏读数（只读）：当前档账 + 三档对照 + 今日结没结。 */
function dlvColdChainView() {
  var strategy = dlvColdChainStrategy();
  var cur = _dlvCcCalc(strategy);
  var cc = _dlvCcPeek();
  var settled = null;
  if (cc) cc.records.forEach(function (r) { if (r.day === cur.day) settled = r; });
  var options = Object.keys(DLV_CC.strategies).map(function (s) {
    var c = (s === strategy) ? cur : _dlvCcCalc(s);
    return { strategy: s, note: DLV_CC.strategies[s].note, net: c.net,
      extraFee: c.extraFee, lossMoney: c.lossMoney, saving: c.saving,
      extraVehicles: c.extraVehicles, mergedTrips: c.mergedTrips,
      vehicleCount: c.vehicleCount, worstLoad: c.worstLoad, current: s === strategy };
  });
  cur.options = options;
  cur.settled = settled;
  cur.records = cc ? cc.records.slice() : [];
  return cur;
}
/* 老板定发车档：定下就照这档排车结账；今日已经结过账的，
 * 新档从明日车次起算，今天的账不重结。定回默认档且从没动过
 * 的不落键，开局零变化。 */
function dlvColdChainSetStrategy(strategy) {
  if (!_dlvCcStrategyOk(strategy)) {
    return { ok: false, reason: 'strategy', msg: '发车档只有拼车省钱、准时优先、满载直达三档，选一档再定。' };
  }
  var cur = dlvColdChainStrategy();
  if (strategy === cur && !_dlvCcPeek()) {
    return { ok: true, already: true, strategy: strategy,
      msg: '发车档本来就是「' + strategy + '」，照旧排车。' };
  }
  var cc = _dlvCcEnsure();
  if (!cc) return { ok: false, reason: 'state', msg: '配送数据还没就绪，稍后再定发车档。' };
  if (strategy === cc.strategy) {
    return { ok: true, already: true, strategy: strategy,
      msg: '发车档本来就是「' + strategy + '」，照旧排车。' };
  }
  cc.strategy = strategy;
  var day = _dlvSdDay();
  var settledToday = cc.records.some(function (r) { return r.day === day; });
  var calc = _dlvCcCalc(strategy);
  var tail = !calc.tripCount ? '有中央厨房出货后照这档排车。'
    : settledToday ? '今日装载账已经结过，新档从明日车次起算。'
    : '今日照这档结装载账预计净' + (calc.net > 0 ? '多花 ' + dlvMoney(calc.net)
      : calc.net < 0 ? '省下 ' + dlvMoney(-calc.net) : '不多花也不省') + '。';
  return { ok: true, strategy: strategy, settledToday: settledToday,
    msg: '✔ 发车档定为「' + strategy + '」：' + DLV_CC.strategies[strategy].note + '。' + tail };
}
function _dlvCcNetTxt(c) {
  var parts = [];
  if (c.extraVehicles) parts.push('分 ' + c.extraVehicles + ' 辆车额外运费 ' + dlvMoney(c.extraFee));
  if (c.lossMoney) parts.push('装得太满温控损耗约 ' + c.lossPortions + ' 份、' + dlvMoney(c.lossMoney));
  if (c.saving) parts.push('拼车省下运费 ' + dlvMoney(c.saving));
  return parts.join('，');
}
/* 今日装载账结算（日结钩子 + 卡上亲手结共用这一处）：分车费与
 * 装载损耗是新发生的钱、拼车省下的是冲回的运费，净额一笔进出；
 * 净支出过大额聚合门，被拦或现金不够整笔不结、一分不动、也不
 * 留记录（确认后可重结）；同一天只结一次。没车次或净额为零且
 * 没分项时不落键，默认档常规装载零变化。 */
function dlvColdChainDailySettle(day, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _dlvSdDay();
  if (day != null && Math.round(+day) !== today) {
    return { ok: false, reason: 'day',
      msg: '装载账只结今日车次，' + _dlvDateTxt(Math.round(+day) || today) + '的车次不在眼下。' };
  }
  var strategy = dlvColdChainStrategy();
  var calc = _dlvCcCalc(strategy);
  if (!calc.tripCount) {
    return { ok: false, reason: 'notrips', calc: calc,
      msg: calc.hasKitchen ? '今日没有要往门店送的货，没有装载账可结。'
        : '还没有投产的中央厨房，没有晨间车次，也没有装载账。' };
  }
  var cc0 = _dlvCcPeek();
  var settled = null;
  if (cc0) cc0.records.forEach(function (r) { if (r.day === today) settled = r; });
  if (settled) {
    return { ok: true, already: true, record: settled, calc: calc,
      msg: calc.dateTxt + '装载账已经结过了（「' + settled.strategy + '」档，净'
        + (settled.net > 0 ? '多花 ' + dlvMoney(settled.net)
          : settled.net < 0 ? '省下 ' + dlvMoney(-settled.net) : '不多花也不省') + '），不重复结。' };
  }
  if (!dlvCenterState()) {
    return { ok: false, reason: 'state', calc: calc,
      msg: '配送数据还没就绪，装载账稍后再结，钱一分没动。' };
  }
  if (!calc.extraFee && !calc.lossMoney && !calc.saving) {
    return { ok: true, zero: true, calc: calc,
      msg: '✔ ' + calc.dateTxt + '各趟装载都合适：不用分车、没有装载损耗'
        + (calc.mergeOpportunity ? '；有 ' + calc.lowTrips + ' 趟装得太空，改拼车省钱档约能省 ' + dlvMoney(calc.mergeOpportunity) + '，这一档先不要这笔省下的钱' : '')
        + '，装载账不多扣一分。' };
  }
  var net = calc.net;
  if (net > 0) {
    var cash = dlvCash();
    if (cash != null && cash < net) {
      return { ok: false, reason: 'cash', cost: net, cash: cash, calc: calc,
        msg: '账上现金只有 ' + dlvMoney(cash) + '，今日装载账净要 ' + dlvMoney(net)
          + '（' + _dlvCcNetTxt(calc) + '），先看看现金再结，一分没动。' };
    }
    if (typeof governanceMajorExecuteGate === 'function') {
      var gate = null;
      try { gate = governanceMajorExecuteGate('invest', net, opts, { boardCheck: true, boardConsume: true }); }
      catch (e) {
        return { ok: false, reason: 'gate', cost: net, calc: calc,
          msg: '老板那边还没核对清楚，装载账先放一放，核对完再结，钱一分没动。' };
      }
      if (gate) {
        return { ok: false, reason: 'gate', cost: net, calc: calc,
          needFounderConfirm: !!gate.needFounderConfirm,
          founderMustDecide: !!gate.founderMustDecide, blockedBy: gate.blockedBy || [],
          msg: (gate.reason || '这件大事须你亲手拍板') + '。今日装载账净要 ' + dlvMoney(net)
            + '（' + _dlvCcNetTxt(calc) + '），没确认之前一分钱不动。' };
      }
    }
    var paid = false;
    try {
      paid = !!(GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function' &&
        GAME.mut.money.spend(net, '冷链装载账·' + strategy + ' ' + calc.dateTxt
          + '（' + _dlvCcNetTxt(calc) + '）'));
    } catch (e) { paid = false; }
    if (!paid) {
      try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
      return { ok: false, reason: 'cash', cost: net, calc: calc,
        msg: '现金不够结今日装载账 ' + dlvMoney(net) + '，钱一分没动。' };
    }
  } else if (net < 0) {
    var earned = false;
    try {
      earned = !!(GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function' &&
        GAME.mut.money.earn(-net, '冷链拼车省运费·' + strategy + ' ' + calc.dateTxt
          + '（' + _dlvCcNetTxt(calc) + '）'));
    } catch (e) { earned = false; }
    if (!earned) {
      return { ok: false, reason: 'money', calc: calc,
        msg: '拼车省下的钱眼下入不了账，稍后再结，车次还在。' };
    }
  }
  var cc = _dlvCcEnsure();
  if (!cc) return { ok: false, reason: 'state', calc: calc, msg: '配送数据还没就绪，装载账稍后再结。' };
  cc.seq++;
  var record = { day: today, strategy: strategy, trips: calc.tripCount,
    vehicles: calc.vehicleCount, extraVehicles: calc.extraVehicles,
    mergedTrips: calc.mergedTrips, extraFee: calc.extraFee,
    lossPortions: calc.lossPortions, lossMoney: calc.lossMoney,
    saving: calc.saving, net: net };
  cc.records.push(record);
  cc.records = cc.records.slice(-DLV_CC.recordCap);
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  return { ok: true, record: record, calc: calc, net: net,
    msg: '✔ ' + calc.dateTxt + '装载账已结（「' + strategy + '」档）：' + _dlvCcNetTxt(calc)
      + '，净' + (net > 0 ? '多花 ' + dlvMoney(net) + ' 已扣'
        : net < 0 ? '省下 ' + dlvMoney(-net) + ' 已冲回账上' : '不多花也不省') + '。' };
}
/* 日推进集成口：与 dlvColdChainDailySettle 同一处结算，不另算。 */
function dlvColdChainTick(day, opts) { return dlvColdChainDailySettle(day, opts); }
/* 装载率卡：逐趟容积条、损耗预估、发车档分段选择。 */
function dlvColdChainHTML() {
  var v = dlvColdChainView();
  var msg = dlvCcMsg;
  dlvCcMsg = '';
  var seg = v.options.map(function (o) {
    var netTxt = !v.tripCount ? '' : o.net > 0 ? ' · 净多花 ' + dlvMoney(o.net)
      : o.net < 0 ? ' · 净省 ' + dlvMoney(-o.net) : ' · 不多花也不省';
    return '<button class="actBtn' + (o.current ? '' : ' blue') + '" data-cc-strategy="' + o.strategy
      + '" title="' + o.note + '">' + o.strategy + netTxt + '</button>';
  }).join(' ');
  if (!v.tripCount) {
    return '<div class="miniCard glass" id="dlvCcCard" style="margin-bottom:12px"><h4>冷链车装载 · 今日日配</h4>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700">' + v.dateTxt
      + (v.hasKitchen ? '没有要往门店送的货，冷链车先歇着。'
        : '还没有投产的中央厨房，没有晨间日配车次。厂投产后，这里看每辆冷链车装了多少、要不要分车、装得太满损耗多少。')
      + '发车档先定为「' + v.strategy + '」，有车次后照这档排。</div>' +
      '<div class="toolRow" style="margin-top:8px">' + seg + '<span class="cnt dlvCcMsg">' + msg + '</span></div></div>';
  }
  var rows = v.trips.map(function (t, i) {
    var veh = v.vehicles.filter(function (x) { return x.tripIds.indexOf(t.tripId) >= 0; })[0];
    var pct = Math.round(t.load * 100);
    var barPct = Math.min(100, pct);
    var color = t.load > 1 ? '#FF9D9D' : t.load > 0.88 ? '#F5C86B' : t.load < DLV_CC.lowLoad ? '#8FB8E8' : '#7BC98F';
    var note = t.load > 1 ? '一辆车装不下，自动分车'
      : t.load > 0.88 ? '装得太满，冷气循环吃紧，损耗往上走'
      : t.load < DLV_CC.lowLoad ? '装得太空，拼一辆能省运费'
      : '装得正合适';
    var stopTxt = t.stops.map(function (s) {
      return s.storeName + ' ' + s.demand + ' 份' + (s.darkPortions ? '＋卫星厨房备货 ' + s.darkPortions + ' 份' : '');
    }).join('、');
    return '<div style="margin-top:8px"><b>' + t.kitchenName + ' · 第 ' + t.routeNo + ' 线</b>' +
      '<span style="font-size:12px;color:var(--mut);font-weight:700"> ' + _dlvSdFmtMin(t.departMin) + ' 发车 · 货占 '
      + t.m3.toFixed(1) + ' / ' + v.truckM3 + ' 立方米 · 装载率 ' + pct + '% · ' + note
      + (veh && veh.extraVehicles ? ' · 分 ' + veh.vehicles + ' 辆车走' : '')
      + (veh && veh.merged ? ' · 已与另一趟拼一辆' : '')
      + (veh && veh.lossPortions ? ' · 损耗预估约 ' + veh.lossPortions + ' 份' : '') + '</span>' +
      '<div class="bar2" style="margin-top:4px"><i style="width:' + barPct + '%;background:' + color + '"></i></div>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:2px">' + stopTxt + '</div></div>';
  }).join('');
  var settleBtn = v.settled
    ? '<span style="font-size:12px;color:var(--mut);font-weight:700">今日装载账已结（「' + v.settled.strategy + '」档，净'
      + (v.settled.net > 0 ? '多花 ' + dlvMoney(v.settled.net)
        : v.settled.net < 0 ? '省下 ' + dlvMoney(-v.settled.net) : '不多花也不省') + '）</span>'
    : '<button class="actBtn" data-cc-settle="1">结今日装载账'
      + (v.net > 0 ? ' · 净多花 ' + dlvMoney(v.net) : v.net < 0 ? ' · 净省 ' + dlvMoney(-v.net) : ' · 不多花也不省')
      + '</button>';
  return '<div class="miniCard glass" id="dlvCcCard" style="margin-bottom:12px"><h4>冷链车装载 · 今日日配</h4>' +
    dlvKpiRow([
      ['今日车次', v.tripCount + ' 趟 · ' + v.vehicleCount + ' 辆车', v.dateTxt + '「' + v.strategy + '」档'
        + (v.extraVehicles ? '，分出 ' + v.extraVehicles + ' 辆' : '')
        + (v.mergedTrips ? '，拼掉 ' + v.mergedTrips + ' 趟' : '')],
      ['平均装载率', Math.round(v.avgLoad * 100) + '%', '最满一辆 ' + Math.round(v.worstLoad * 100) + '%'
        + (v.lowTrips ? '；' + v.lowTrips + ' 趟装得太空' : '')],
      ['损耗预估', v.lossPortions ? '约 ' + v.lossPortions + ' 份 · ' + dlvMoney(v.lossMoney) : '暂无',
        '装得太满冷气循环不开才有，封顶 ' + dlvMoney(DLV_CC.lossMoneyCapDay) + ' 一天'],
      ['分车与拼车', (v.extraFee ? '分车多花 ' + dlvMoney(v.extraFee) : '不用分车')
        + (v.saving ? ' · 拼车省 ' + dlvMoney(v.saving) : ''),
        v.mergeOpportunity ? '改拼车省钱档约能省 ' + dlvMoney(v.mergeOpportunity) : '眼下没有拼车可省的运费'],
    ]) +
    '<div class="cpNote" style="margin:6px 0">每趟货占多少地方，按各店订货量、菜单上 ' + v.skuCount
    + ' 种半成品的周转箱' + (v.darkPortions ? '，加上卫星厨房备货 ' + v.darkPortions + ' 份' : '')
    + '一起算；一辆冷链车可用 ' + v.truckM3 + ' 立方米，装不下自动分车、额外运费真扣。'
    + '日常运费随中央厨房日结，这里只结装载多出来或省下的那一截。'
    + (v.darkUnassigned ? '另有卫星厨房备货 ' + v.darkUnassigned + ' 份没搭上今日车次，店里自己想办法。' : '')
    + '</div>' +
    '<div class="toolRow">' + seg + '</div>' +
    '<div class="toolRow">' + settleBtn + '<span class="cnt dlvCcMsg">' + msg + '</span></div>' +
    rows + '</div>';
}
function dlvColdChainBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    dlvCcMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-cc-strategy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = dlvColdChainSetStrategy(b.dataset.ccStrategy);
      done(r.msg);
    });
  });
  root.querySelectorAll('[data-cc-settle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = dlvColdChainDailySettle(null, {});
      if (r && r.needFounderConfirm && dlvConfirm(r.msg + '\n确认要结吗？')) {
        r = dlvColdChainDailySettle(null, { founderConfirmed: true });
      }
      done(r.msg);
    });
  });
}
