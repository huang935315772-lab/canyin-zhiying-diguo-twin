/* ================= 创始人巡店（sandbox/patrol-ops.js）v3.26 =================
 * 老板亲手选一家门店、亲自跑一趟：把宏观的帝国账落到一家店的
 * 现场——门口排没排队、客人给几分、后厨设备转得顺不顺、排班
 * 紧不紧、投诉压了几单、店里收拾得干不干净，全读这家店眼下
 * 真实的账，不编问题。到了现场摆出一张问题清单，老板三选一：
 *   ① 现场整改：当场定人定钱把问题销项，真扣整改钱；
 *   ② 表彰团队：请全店吃一顿、发一笔小奖，真扣小额，团队
 *      心气足了，招呼客人更上心；
 *   ③ 只看不办：一分不花，问题原样留着，明说拖下去可能发酵。
 * 差旅真扣钱（广州店当天往返便宜，外地店机票住宿贵），老板
 * 的时间也有限：两次巡店至少隔三天，同一家店至少隔两周，
 * 上一趟还没处置完不能再出发，防天天跑店刷好处。
 *
 * 后果只走一处出口 patrolTrafficFactor(store, day)：整改与
 * 表彰的好处、只看不办拖出的问题，都只从这里小幅进既有来客
 * 账——好处封顶来客多百分之二、拖延封顶少百分之一点五，数日
 * 内逐日衰减到零；同一家店同一天只认最强的一截，不叠加，
 * 同一批客人不在两处重复算。钱只经 GAME.mut.money.spend 真
 * 扣（差旅与整改进杂项、表彰进人力），过大额聚合门，被拦或
 * 现金不够一分不动、不落键。开局零变化：没巡过店系数恒 1，
 * 只看卡片不落键；旧档没有这一格照常打开。
 * 状态挂 GAME.state.cross.patrol326（随全量克隆进存档，格式
 * 仍为 1），懒种子，只在真出发成功后才建。巡店台账记年月日、
 * 门店、发现与处置，并经 feedAdd 挂进公司动态（现成入口）。
 * 文案只写游戏世界里的事（哪家店、看见什么、花多少钱）。
 * 集成（集成组）：本文件无硬依赖，可排在 equip-ops.js 之后
 * 拼入（只读各账字段，不调它们的函数，未拼入也不报错）；
 * 运营管理中心或总部页挂 patrolMount(el) 一行，或自摆
 * patrolCardHTML() 后调 patrolBind(box, 重画函数)；
 * 来客影响接在 storeops/storeops.js 的 storeOpsTrafficFactor
 * 里加一行
 *   try { if (typeof patrolTrafficFactor === 'function')
 *     f *= patrolTrafficFactor(store, d); } catch (e) {}
 * 不要再叠一层封顶（本文件已封顶 +2% / −1.5%）。读档后调
 * patrolRestore(存档里的 cross.patrol326，旧档传 undefined)。
 * 入口：patrolVisit(storeId, opts) 出发巡店、
 * patrolDecide(action, opts) 处置上一趟（action 为
 * 'fix' / 'praise' / 'ignore'，也可 patrolDecide(visitId,
 * action, opts) 指定哪一趟）。 */
var PATROL_OPS_PARAMS = {
  travelLocal: 600,        /* 广州店当天往返：车马与误工 */
  travelFar: 1800,         /* 外地店：机票加住宿 */
  hqCity: '广州',          /* 总部所在城市 */
  globalCooldownDays: 3,   /* 两次巡店至少隔三天，老板时间有限 */
  storeCooldownDays: 14,   /* 同一家店至少隔两周再巡 */
  fixCostCap: 15000,       /* 一趟现场整改花费封顶 */
  praiseBase: 300, praisePerHead: 20, praiseCap: 1200,
  gainCap: 0.02,           /* 好处封顶：来客至多多 2% */
  dragCap: 0.015,          /* 拖延封顶：来客至多至少 1.5% */
  fixDays: 7, praiseDays: 5, dragDays: 5, dragDelayDays: 2,
  visitCap: 60, effectCap: 60, logCap: 40,
};
var PATROL_OPS_ACTIONS = [
  { id: 'fix', name: '现场整改', desc: '当场定人定钱把问题销项，客人很快能感觉到不一样' },
  { id: 'praise', name: '表彰团队', desc: '请全店吃一顿、发一笔小奖，团队心气足、招呼更上心' },
  { id: 'ignore', name: '只看不办', desc: '一分不花，问题原样留着，拖下去可能发酵、客人会察觉' },
];
var _pt326Msg = '';
function _pt326Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _pt326BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _pt326Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _pt326Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _pt326Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _pt326Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _pt326Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _pt326Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_pt326BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _pt326StoreById(id) {
  if (_pt326BadId(id)) return null;
  var found = null;
  _pt326Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _pt326Open(store) { return !!store && (!store.status || store.status === '营业中'); }
function _pt326Crew(storeId) {
  try {
    var emp3 = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2) ? GAME.state.sim2.emp3 : null;
    var crew = (emp3 && emp3.staff && Array.isArray(emp3.staff[storeId])) ? emp3.staff[storeId] : null;
    return crew ? crew.filter(function (e) { return e && typeof e === 'object'; }) : [];
  } catch (e) { return []; }
}
function _pt326StaffKnown(store) {
  if (store && typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0) {
    return Math.min(200, Math.floor(store.staff));
  }
  var crew = _pt326Crew(store ? store.id : '').length;
  return crew > 0 ? Math.min(200, crew) : null;
}
function _pt326Seats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : null;
}
function _pt326Action(id) {
  var found = null;
  PATROL_OPS_ACTIONS.forEach(function (a) { if (a.id === id) found = a; });
  return found;
}
function _pt326TravelCost(store) {
  return String(store.city || '') === PATROL_OPS_PARAMS.hqCity
    ? PATROL_OPS_PARAMS.travelLocal : PATROL_OPS_PARAMS.travelFar;
}
function _pt326PraiseCost(store) {
  var staff = _pt326StaffKnown(store) || 12;
  return Math.min(PATROL_OPS_PARAMS.praiseCap,
    PATROL_OPS_PARAMS.praiseBase + staff * PATROL_OPS_PARAMS.praisePerHead);
}

/* ---------- 现场问题清单：只读这家店眼下真实的账 ---------- */
function _pt326QueuePeak(store, today) {
  var q = 0;
  try {
    var cust = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.customers : null;
    var j = (cust && cust.journey && cust.journey.stores) ? cust.journey.stores[String(store.id)] : null;
    if (j && typeof j.peakQueue === 'number' && isFinite(j.peakQueue) &&
        typeof j.peakDay === 'number' && j.peakDay >= today - 1 && j.peakDay <= today) {
      q = Math.max(q, j.peakQueue);
    }
  } catch (e) {}
  if (typeof store.queue === 'number' && isFinite(store.queue)) q = Math.max(q, store.queue);
  if (typeof store.queueLen === 'number' && isFinite(store.queueLen)) q = Math.max(q, store.queueLen);
  return Math.max(0, Math.min(1000, Math.round(q)));
}
function _pt326OpenComplaints(store, today) {
  var out = [];
  try {
    var cust = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.customers : null;
    var list = (cust && Array.isArray(cust.complaints)) ? cust.complaints : [];
    list.forEach(function (c) {
      if (!c || typeof c !== 'object' || c.handled) return;
      if (String(c.storeId) !== String(store.id)) return;
      out.push({
        kind: String(c.kind || '差评').slice(0, 30),
        grade: Math.round(_pt326Num(c.grade, 1, 3, 1)),
        day: Math.round(_pt326Num(c.day, 0, today, today)),
      });
    });
  } catch (e) {}
  return out;
}
function _pt326RosterLean(storeId, today) {
  try {
    var so = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.storeops : null;
    var rec = (so && so.roster && so.roster.byStore) ? so.roster.byStore[String(storeId)] : null;
    if (!rec || rec.mode !== 'lean') return false;
    if (typeof rec.sinceDay === 'number' && today <= rec.sinceDay) return false;
    return true;
  } catch (e) { return false; }
}
function _pt326EquipHealth(storeId) {
  try {
    var cross = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.cross : null;
    var rec = (cross && cross.equipops && cross.equipops.stores)
      ? cross.equipops.stores[String(storeId)] : null;
    return (rec && typeof rec.health === 'number' && isFinite(rec.health)) ? rec.health : null;
  } catch (e) { return null; }
}
function _pt326AvgOf(crew, key) {
  var vals = crew.filter(function (e) { return typeof e[key] === 'number' && isFinite(e[key]); });
  if (!vals.length) return null;
  return vals.reduce(function (n, e) { return n + Math.max(0, Math.min(100, e[key])); }, 0) / vals.length;
}
/* 到了现场看见什么（只读现算，不落键）：排队、口碑、店况卫生、
 * 设备、排班人手、未办投诉、店员疲劳与心气，账上没有的不编。 */
function patrolFindings(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _pt326StoreById(storeOrId);
  if (!store) return null;
  var today = (day == null) ? _pt326Day() : Math.round(_pt326Num(day, 0, 100000, _pt326Day()));
  var seats = _pt326Seats(store);
  var staff = _pt326StaffKnown(store);
  var findings = [];
  var add = function (kind, label, detail, sev, fixCost) {
    findings.push({ kind: kind, label: label, detail: detail, sev: sev, fixCost: fixCost });
  };
  var queue = _pt326QueuePeak(store, today);
  var queueLine = seats ? Math.max(10, Math.ceil(seats * 0.25)) : 15;
  if (queue >= queueLine) {
    var qSev = (seats && queue >= seats * 0.5) || queue >= 40 ? 3 : queue >= queueLine * 1.6 ? 2 : 1;
    add('queue', '门口排队等太久',
      '这两天门口最多排到 ' + queue + ' 人' + (seats ? '（店里 ' + seats + ' 个座位）' : '') +
      '，等位区没人招呼、还要等多久也没人说清。',
      qSev, [0, 900, 1800, 3200][qSev]);
  }
  if (typeof store.rating === 'number' && isFinite(store.rating) && store.rating < 4.2) {
    var rSev = store.rating < 3.9 ? 3 : store.rating < 4.05 ? 2 : 1;
    add('rating', '客人口碑偏低',
      '这家店口碑只有 ' + store.rating.toFixed(1) + ' 分，客人评价里出品和服务都被提过。',
      rSev, [0, 1200, 2400, 4000][rSev]);
  }
  var hygiene = (typeof store.hygieneScore === 'number' && isFinite(store.hygieneScore))
    ? store.hygieneScore : null;
  var health = (typeof store.health === 'number' && isFinite(store.health)) ? store.health : null;
  var tidy = hygiene != null ? hygiene : health;
  if (tidy != null && tidy < 75) {
    var hSev = tidy < 55 ? 3 : tidy < 65 ? 2 : 1;
    add('hygiene', '卫生陈列不到位',
      (hygiene != null ? '卫生' : '店况') + '只有 ' + Math.round(tidy) +
      ' 分，桌面收拾不勤、陈列看着旧，客人进门第一眼就不放心。',
      hSev, [0, 800, 1600, 3000][hSev]);
  }
  var equip = _pt326EquipHealth(store.id);
  if (equip != null && equip < 60) {
    var eSev = equip < 45 ? 3 : 2;
    add('equip', '后厨设备拖后腿',
      '灶台冷柜设备健康只剩 ' + Math.round(equip) + '，高峰出餐慢、随时可能停摆。',
      eSev, [0, 1500, 2800, 4500][eSev]);
  }
  if (_pt326RosterLean(store.id, today)) {
    add('roster', '排班太紧',
      '这家店是精简排班，高峰时招呼和出餐都跟不上，店员连轴转。', 2, 2000);
  } else if (staff != null && seats && staff * 8 < seats) {
    add('roster', '人手偏紧',
      '在岗 ' + staff + ' 人要招呼 ' + seats + ' 个座位，高峰明显忙不过来。', 1, 1200);
  }
  var complaints = _pt326OpenComplaints(store, today);
  if (complaints.length) {
    var worst = complaints.reduce(function (m, c) { return Math.max(m, c.grade); }, 1);
    var oldest = complaints.reduce(function (m, c) { return Math.max(m, today - c.day); }, 0);
    var cSev = (complaints.length >= 4 || worst >= 3) ? 3 : (complaints.length >= 2 || worst >= 2) ? 2 : 1;
    var kinds = [];
    complaints.forEach(function (c) { if (kinds.indexOf(c.kind) < 0) kinds.push(c.kind); });
    add('complaint', '投诉压着没办',
      '还有 ' + complaints.length + ' 单投诉没办完（' + kinds.slice(0, 3).join('、') + '）' +
      (oldest > 0 ? '，最久的已经拖了 ' + oldest + ' 天' : '') + '，客人还在等回话。',
      cSev, [0, 700, 1500, 2600][cSev]);
  }
  var crew = _pt326Crew(store.id);
  var fatigue = _pt326AvgOf(crew, 'fatigue');
  if (fatigue != null && fatigue >= 70) {
    add('fatigue', '店员累得不轻',
      '店员平均疲劳约 ' + Math.round(fatigue) + '，脸色和手脚都慢下来了，再撑要出岔子。',
      fatigue >= 85 ? 2 : 1, fatigue >= 85 ? 1600 : 900);
  }
  var satisfaction = _pt326AvgOf(crew, 'satisfaction');
  if (satisfaction != null && satisfaction < 55) {
    add('morale', '团队心气低',
      '店员满意度平均只有约 ' + Math.round(satisfaction) + '，干活提不起劲，客人能感觉到。',
      satisfaction < 40 ? 2 : 1, satisfaction < 40 ? 1400 : 800);
  }
  findings.sort(function (a, b) { return b.sev - a.sev; });
  var sevTotal = findings.reduce(function (n, f) { return n + f.sev; }, 0);
  var fixCost = Math.min(PATROL_OPS_PARAMS.fixCostCap,
    findings.reduce(function (n, f) { return n + f.fixCost; }, 0));
  return {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), day: today, dateTxt: _pt326Date(today),
    findings: findings, sevTotal: sevTotal, fixCost: fixCost,
    praiseCost: _pt326PraiseCost(store), travelCost: _pt326TravelCost(store),
    queue: queue, seats: seats, staff: staff,
    rating: (typeof store.rating === 'number' && isFinite(store.rating)) ? store.rating : null,
    health: health,
  };
}

/* ---------- 状态：挂 cross.patrol326，懒种子、坏档清洗 ---------- */
function _pt326HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.patrol326 && typeof GAME.state.cross.patrol326 === 'object' && !Array.isArray(GAME.state.cross.patrol326)); } catch (e) { return false; }
}
function _pt326Blank() {
  return { v: 1, seq: 0, lastPatrolDay: null, lastByStore: {}, visits: [], effects: [],
    stats: { visits: 0, fixed: 0, praised: 0, ignored: 0, travelTotal: 0, fixTotal: 0, praiseTotal: 0 },
    log: [] };
}
function _pt326StoreKeyOk(k) {
  if (_pt326BadId(k)) return false;
  if (/^-?\d+$/.test(String(k))) return true;
  return _pt326Stores().some(function (x) { return String(x.id) === String(k); });
}
var _PT326_KINDS = ['queue', 'rating', 'hygiene', 'equip', 'roster', 'complaint', 'fatigue', 'morale'];
function _pt326Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _pt326Day();
  st.v = 1;
  st.seq = Math.round(_pt326Num(st.seq, 0, 1000000, 0));
  st.lastPatrolDay = (st.lastPatrolDay == null || !isFinite(+st.lastPatrolDay)) ? null
    : Math.min(today, Math.round(_pt326Num(st.lastPatrolDay, 0, 100000, 0)));
  var lastByStore = {};
  var rawLast = (st.lastByStore && typeof st.lastByStore === 'object' && !Array.isArray(st.lastByStore)) ? st.lastByStore : {};
  Object.keys(rawLast).slice(0, 200).forEach(function (k) {
    if (!_pt326StoreKeyOk(k) || !isFinite(+rawLast[k])) return;
    lastByStore[k] = Math.min(today, Math.round(_pt326Num(rawLast[k], 0, 100000, 0)));
  });
  st.lastByStore = lastByStore;
  var seen = {}, visits = [], pendingSeen = false;
  (Array.isArray(st.visits) ? st.visits : []).forEach(function (v) {
    if (!v || typeof v !== 'object' || Array.isArray(v) || _pt326BadId(v.id) || seen[v.id]) return;
    if (_pt326BadId(v.storeId)) return;
    var status = v.status === 'pending' ? 'pending' : 'done';
    if (status === 'pending' && pendingSeen) return; /* 同时只留一趟待处置 */
    if (status === 'pending') pendingSeen = true;
    seen[v.id] = 1;
    /* 整改价按问题种类与轻重重算（与现场清单同一张价目表），
     * 不信存档里写的价：坏档把价写成零也白嫖不到整改。 */
    var fixPrice = { queue: [0, 900, 1800, 3200], rating: [0, 1200, 2400, 4000],
      hygiene: [0, 800, 1600, 3000], equip: [0, 1500, 2800, 4500],
      roster: [0, 1200, 2000, 2000], complaint: [0, 700, 1500, 2600],
      fatigue: [0, 900, 1600, 1600], morale: [0, 800, 1400, 1400] };
    var findings = (Array.isArray(v.findings) ? v.findings : [])
      .filter(function (f) { return f && typeof f === 'object' && _PT326_KINDS.indexOf(f.kind) >= 0; })
      .slice(0, 8).map(function (f) {
        var sev = Math.round(_pt326Num(f.sev, 1, 3, 1));
        return { kind: f.kind, label: String(f.label || '现场问题').slice(0, 40),
          detail: String(f.detail || '').slice(0, 220),
          sev: sev, fixCost: fixPrice[f.kind][sev] };
      });
    var day = Math.min(today, Math.round(_pt326Num(v.day, 0, 100000, today)));
    visits.push({
      id: String(v.id), storeId: v.storeId,
      storeName: String(v.storeName || '门店').slice(0, 60),
      city: String(v.city || '').slice(0, 20), day: day,
      travelCost: Math.round(_pt326Num(v.travelCost, 0, 100000, 0)),
      findings: findings,
      sevTotal: findings.reduce(function (n, f) { return n + f.sev; }, 0),
      fixCost: Math.min(PATROL_OPS_PARAMS.fixCostCap,
        findings.reduce(function (n, f) { return n + f.fixCost; }, 0)),
      /* 表彰价有底子：坏档写成零收回底价，不白请一顿 */
      praiseCost: Math.round(_pt326Num(v.praiseCost,
        PATROL_OPS_PARAMS.praiseBase, PATROL_OPS_PARAMS.praiseCap,
        PATROL_OPS_PARAMS.praiseBase)),
      status: status,
      action: _pt326Action(v.action) ? v.action : null,
      actionCost: Math.round(_pt326Num(v.actionCost, 0, PATROL_OPS_PARAMS.fixCostCap, 0)),
      decidedDay: (v.decidedDay == null || !isFinite(+v.decidedDay)) ? null
        : Math.min(today, Math.round(_pt326Num(v.decidedDay, day, 100000, day))),
    });
  });
  st.visits = visits.slice(0, PATROL_OPS_PARAMS.visitCap);
  var effects = [];
  (Array.isArray(st.effects) ? st.effects : []).forEach(function (e) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || _pt326BadId(e.storeId)) return;
    var startDay = Math.round(_pt326Num(e.startDay, 0, today + 10, today + 1));
    var days = Math.round(_pt326Num(e.days, 1, 14, 5));
    var delta = Math.round(_pt326Num(e.delta, -PATROL_OPS_PARAMS.dragCap, PATROL_OPS_PARAMS.gainCap, 0) * 10000) / 10000;
    if (!delta) return;
    var overlap = effects.some(function (x) {
      return String(x.storeId) === String(e.storeId) &&
        startDay < x.startDay + x.days && x.startDay < startDay + days;
    });
    if (overlap) return; /* 同店重叠只留先到的一截，防叠加 */
    effects.push({ storeId: e.storeId, startDay: startDay, days: days, delta: delta,
      kind: _pt326Action(e.kind) ? e.kind : 'fix' });
  });
  st.effects = effects.slice(0, PATROL_OPS_PARAMS.effectCap);
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    visits: Math.round(_pt326Num(stats.visits, 0, 100000, 0)),
    fixed: Math.round(_pt326Num(stats.fixed, 0, 100000, 0)),
    praised: Math.round(_pt326Num(stats.praised, 0, 100000, 0)),
    ignored: Math.round(_pt326Num(stats.ignored, 0, 100000, 0)),
    travelTotal: Math.round(_pt326Num(stats.travelTotal, 0, 100000000, 0)),
    fixTotal: Math.round(_pt326Num(stats.fixTotal, 0, 100000000, 0)),
    praiseTotal: Math.round(_pt326Num(stats.praiseTotal, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, PATROL_OPS_PARAMS.logCap).map(function (x) { return { day: Math.round(_pt326Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return st;
}
function _pt326Peek() {
  if (!_pt326HasState()) return null;
  try { return _pt326Clean(GAME.state.cross.patrol326); } catch (e) { return null; }
}
function _pt326Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_pt326HasState()) GAME.state.cross.patrol326 = _pt326Blank();
  return _pt326Clean(GAME.state.cross.patrol326);
}
/* 读档后以存档为准：传存档里的 patrol326，旧档传 undefined 删掉残留。 */
function patrolRestore(saved) {
  if (arguments.length === 0) return _pt326Peek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.patrol326 = _pt326Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.patrol326;
  }
  return _pt326Peek();
}
function _pt326Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > PATROL_OPS_PARAMS.logCap) st.log.length = PATROL_OPS_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '创始人', text, '门店'); } catch (e) {}
}
function _pt326Pending(st) {
  var found = null;
  (st ? st.visits : []).forEach(function (v) { if (v.status === 'pending') found = v; });
  return found;
}
function _pt326Spend(amount, acct, storeId, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: acct, bizRef: { type: 'patrol326', id: String(storeId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _pt326Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _pt326Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _pt326GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _pt326Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}

/* 因果单一出口：整改/表彰的好处与只看不办的拖延，只从这里
 * 进来客账，封顶 +2% / −1.5%，数日逐日衰减；同店同日只认
 * 最强一截不叠加。没巡过店、日子不对、店没营业恒为 1。 */
function patrolTrafficFactor(storeOrId, day) {
  var st = _pt326Peek();
  if (!st) return 1;
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _pt326StoreById(storeOrId);
  if (!store || _pt326BadId(store.id) || !_pt326Open(store)) return 1;
  var d = (day == null) ? _pt326Day() : Math.round(_pt326Num(day, 0, 100000, _pt326Day()));
  var best = 0;
  st.effects.forEach(function (e) {
    if (String(e.storeId) !== String(store.id)) return;
    if (d < e.startDay || d >= e.startDay + e.days) return;
    var delta = e.delta * (e.startDay + e.days - d) / e.days;
    if (Math.abs(delta) > Math.abs(best)) best = delta;
  });
  var f = 1 + Math.max(-PATROL_OPS_PARAMS.dragCap, Math.min(PATROL_OPS_PARAMS.gainCap, best));
  return Math.round(f * 10000) / 10000;
}
function _pt326EffectOf(action, sevTotal) {
  if (action === 'fix') {
    return { delta: Math.min(PATROL_OPS_PARAMS.gainCap, 0.006 + 0.003 * sevTotal),
      days: PATROL_OPS_PARAMS.fixDays, delay: 1 };
  }
  if (action === 'praise') {
    return { delta: 0.01, days: PATROL_OPS_PARAMS.praiseDays, delay: 1 };
  }
  return { delta: sevTotal > 0
      ? -Math.min(PATROL_OPS_PARAMS.dragCap, 0.004 * sevTotal) : 0,
    days: PATROL_OPS_PARAMS.dragDays, delay: PATROL_OPS_PARAMS.dragDelayDays };
}

/* 出发预检（纯读，不动钱不落键）：能不能去、差旅多少、冷却到哪天。 */
function patrolPlan(storeId) {
  var today = _pt326Day();
  var fail = function (msg) { return { ok: false, reason: 'blocked', msg: msg, today: today }; };
  var store = _pt326StoreById(storeId);
  if (!store) return fail('先定好要去哪家店，先看门店名单再出发。');
  var name = String(store.name || '这家店');
  if (!_pt326Open(store)) return fail(name + '眼下没在营业，巡店先放一放，等它开起来再去。');
  var st = _pt326Peek();
  var pending = _pt326Pending(st);
  if (pending) {
    return fail('上一趟去' + pending.storeName + '还没处置完（' + _pt326Date(pending.day) +
      '到的现场），先把整改、表彰还是只看不办定下来，再出发下一趟。');
  }
  if (st && st.lastPatrolDay != null &&
      today - st.lastPatrolDay < PATROL_OPS_PARAMS.globalCooldownDays) {
    return fail('老板刚跑完一趟店，' +
      _pt326Date(st.lastPatrolDay + PATROL_OPS_PARAMS.globalCooldownDays) +
      '之后再出发，总部还有一摊子事等着拍板。');
  }
  var lastStore = st ? st.lastByStore[String(store.id)] : null;
  if (lastStore != null && today - lastStore < PATROL_OPS_PARAMS.storeCooldownDays) {
    return fail(name + '老板' + _pt326Date(lastStore) + '刚去过，' +
      _pt326Date(lastStore + PATROL_OPS_PARAMS.storeCooldownDays) +
      '之后再去，店里刚见过老板，天天盯着反而束手束脚。');
  }
  return {
    ok: true, today: today, dateTxt: _pt326Date(today),
    storeId: store.id, storeName: name, city: String(store.city || ''),
    travelCost: _pt326TravelCost(store),
    far: String(store.city || '') !== PATROL_OPS_PARAMS.hqCity,
  };
}
/* 老板亲手出发：先预检、看现金、过大额门，全过了才落键真扣
 * 差旅，到了现场把问题清单摆出来等处置。拒绝零副作用。 */
function patrolVisit(storeId, opts) {
  opts = _pt326Opts(opts);
  var plan = patrolPlan(storeId);
  if (!plan.ok) return plan;
  var what = '亲赴' + plan.storeName + '巡店';
  var cash = _pt326Cash();
  if (cash != null && cash < plan.travelCost) {
    return { ok: false, reason: 'cash', cost: plan.travelCost, cash: cash,
      msg: '账上现金只有 ' + _pt326Money(cash) + '，' + what + '差旅要 ' +
        _pt326Money(plan.travelCost) + '，先把现金腾出来再出发，一分没动。' };
  }
  var blocked = _pt326Gate(plan.travelCost, opts, what);
  if (blocked) return blocked;
  var why = '创始人巡店：亲赴' + plan.storeName + (plan.far ? '（外地店，机票住宿）' : '（当天往返）');
  if (!_pt326Spend(plan.travelCost, 'misc', plan.storeId, why)) {
    _pt326GateRollback(opts);
    return { ok: false, reason: 'cash', cost: plan.travelCost, msg: what + '没办成，钱一分没动，稍后再去。' };
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  var seen = patrolFindings(plan.storeId, plan.today);
  var st = _pt326Ensure();
  var visit = {
    id: 'pt326-' + (++st.seq), storeId: plan.storeId, storeName: plan.storeName,
    city: plan.city, day: plan.today, travelCost: plan.travelCost,
    findings: seen.findings, sevTotal: seen.sevTotal,
    fixCost: seen.fixCost, praiseCost: seen.praiseCost,
    status: 'pending', action: null, actionCost: 0, decidedDay: null,
  };
  st.visits.unshift(visit);
  if (st.visits.length > PATROL_OPS_PARAMS.visitCap) st.visits.length = PATROL_OPS_PARAMS.visitCap;
  st.lastPatrolDay = plan.today;
  st.lastByStore[String(plan.storeId)] = plan.today;
  st.stats.visits++;
  st.stats.travelTotal += plan.travelCost;
  var text = '老板' + plan.dateTxt + '亲赴' + plan.storeName + '巡店，差旅花了 ' +
    _pt326Money(plan.travelCost) + (plan.far ? '（外地店，机票住宿）' : '（当天往返）') + '。' +
    (seen.findings.length
      ? '现场看见 ' + seen.findings.length + ' 处问题：' +
        seen.findings.map(function (f) { return f.label; }).join('、') +
        '。现场整改要 ' + _pt326Money(seen.fixCost) + '、表彰团队要 ' +
        _pt326Money(seen.praiseCost) + '，也可以只看不办——但问题留着可能发酵。'
      : '现场转了一圈，排队、口碑、卫生、排班都挑不出毛病。可以表彰团队鼓鼓劲，也可以只看不办、打道回府。');
  _pt326Log(st, plan.today, text);
  _pt326Msg = '✔ ' + text;
  return { ok: true, visitId: visit.id, storeId: plan.storeId, storeName: plan.storeName,
    cost: plan.travelCost, travelCost: plan.travelCost,
    findings: seen.findings, sevTotal: seen.sevTotal,
    fixCost: seen.fixCost, praiseCost: seen.praiseCost, msg: _pt326Msg };
}
/* 处置上一趟（或指定的一趟）：整改/表彰真扣钱、只看不办不花
 * 钱但明说发酵；后果只经 patrolTrafficFactor 一处。拒绝零副作用。 */
function patrolDecide(a, b, c) {
  var visitId = null, actionId, opts;
  if (_pt326Action(a)) { actionId = a; opts = _pt326Opts(b); }
  else { visitId = a; actionId = b; opts = _pt326Opts(c); }
  var action = _pt326Action(actionId);
  if (!action) {
    return { ok: false, reason: 'none', msg: '先定好怎么处置：现场整改、表彰团队，还是只看不办。' };
  }
  var st0 = _pt326Peek();
  var visit = null;
  (st0 ? st0.visits : []).forEach(function (v) {
    if (visitId == null ? v.status === 'pending' : String(v.id) === String(visitId)) visit = v;
  });
  if (!visit) {
    return { ok: false, reason: 'none', msg: '眼下没有等着处置的巡店，先选一家店出发，到了现场再定。' };
  }
  if (visit.status !== 'pending') {
    return { ok: false, reason: 'done', msg: '去' + visit.storeName + '那一趟已经处置过了（' +
      (_pt326Action(visit.action) ? _pt326Action(visit.action).name : '已办') + '），不用再办一遍，钱一分没动。' };
  }
  var today = _pt326Day();
  if (actionId === 'fix' && !visit.findings.length) {
    return { ok: false, reason: 'blocked', msg: visit.storeName +
      '现场没挑出问题，没有要整改的，钱别白花——表彰团队或者只看不办都行。' };
  }
  var cost = actionId === 'fix' ? visit.fixCost : actionId === 'praise' ? visit.praiseCost : 0;
  var what = '给' + visit.storeName + action.name;
  if (cost > 0) {
    var cash = _pt326Cash();
    if (cash != null && cash < cost) {
      return { ok: false, reason: 'cash', cost: cost, cash: cash,
        msg: '账上现金只有 ' + _pt326Money(cash) + '，' + what + '要 ' + _pt326Money(cost) +
          '，先把现金腾出来再办，一分没动，问题还摆在现场等着。' };
    }
    var blocked = _pt326Gate(cost, opts, what);
    if (blocked) return blocked;
    var why = '创始人巡店处置：' + visit.storeName + action.name +
      (visit.findings.length ? '（' + visit.findings.map(function (f) { return f.label; }).join('、') + '）' : '');
    if (!_pt326Spend(cost, actionId === 'praise' ? 'labor' : 'misc', visit.storeId, why)) {
      _pt326GateRollback(opts);
      return { ok: false, reason: 'cash', cost: cost, msg: what + '没办成，钱一分没动，稍后再办。' };
    }
    try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  }
  var st = _pt326Ensure();
  var rec = null;
  st.visits.forEach(function (v) { if (String(v.id) === String(visit.id)) rec = v; });
  rec.status = 'done';
  rec.action = actionId;
  rec.actionCost = cost;
  rec.decidedDay = today;
  if (actionId === 'fix') { st.stats.fixed++; st.stats.fixTotal += cost; }
  else if (actionId === 'praise') { st.stats.praised++; st.stats.praiseTotal += cost; }
  else st.stats.ignored++;
  var eff = _pt326EffectOf(actionId, rec.sevTotal);
  if (eff.delta) {
    st.effects.unshift({ storeId: rec.storeId, startDay: today + eff.delay,
      days: eff.days, delta: Math.round(eff.delta * 10000) / 10000, kind: actionId });
    if (st.effects.length > PATROL_OPS_PARAMS.effectCap) st.effects.length = PATROL_OPS_PARAMS.effectCap;
  }
  var pct = Math.round(Math.abs(eff.delta) * 1000) / 10;
  var text;
  if (actionId === 'fix') {
    text = '老板在' + rec.storeName + '现场拍板整改：' +
      rec.findings.map(function (f) { return f.label; }).join('、') +
      '逐项定人定钱销项，花了 ' + _pt326Money(cost) + '。店里马上动起来，' +
      '接下来几天客人能感觉到不一样，来客约多百分之' + pct + '，之后慢慢回落到平常。';
  } else if (actionId === 'praise') {
    text = '老板在' + rec.storeName + '表彰团队：请全店吃一顿、发一笔小奖，花了 ' +
      _pt326Money(cost) + '。店员心气足了、招呼客人更上心，接下来几天来客约多百分之' +
      pct + '，之后慢慢回落到平常。' +
      (rec.findings.length ? '现场那 ' + rec.findings.length + ' 处问题还没销项，店长领了话回去盯着。' : '');
  } else {
    text = '老板在' + rec.storeName + '只看不办，一分没花。' +
      (rec.findings.length
        ? '现场那 ' + rec.findings.length + ' 处问题（' +
          rec.findings.map(function (f) { return f.label; }).join('、') +
          '）原样留着，明说在先：拖下去可能发酵，过两天客人察觉，来客约少百分之' + pct +
          '，之后慢慢回落到平常。'
        : '现场本来就挑不出毛病，看过放心，打道回府。');
  }
  _pt326Log(st, today, text);
  _pt326Msg = '✔ ' + text;
  return { ok: true, visitId: rec.id, storeId: rec.storeId, storeName: rec.storeName,
    action: actionId, actionName: action.name, cost: cost,
    delta: eff.delta, effectDays: eff.delta ? eff.days : 0, msg: _pt326Msg };
}

/* 一屏读数（只读）：各店眼下样子、待处置的一趟、巡店台账。不落键。 */
function patrolView() {
  var today = _pt326Day();
  var st = _pt326Peek();
  var pending = _pt326Pending(st);
  var stores = _pt326Stores().filter(_pt326Open).map(function (s) {
    var plan = patrolPlan(s.id);
    var last = st ? st.lastByStore[String(s.id)] : null;
    return {
      storeId: s.id, storeName: String(s.name || '未命名门店'),
      city: String(s.city || ''), travelCost: _pt326TravelCost(s),
      rating: (typeof s.rating === 'number' && isFinite(s.rating)) ? s.rating : null,
      health: (typeof s.health === 'number' && isFinite(s.health)) ? s.health : null,
      queue: _pt326QueuePeak(s, today),
      lastTxt: last != null ? _pt326Date(last) : '',
      can: plan.ok, why: plan.ok ? '' : plan.msg,
      factor: patrolTrafficFactor(s, today),
    };
  });
  var visits = (st ? st.visits : []).map(function (v) {
    return {
      id: v.id, storeId: v.storeId, storeName: v.storeName, city: v.city,
      day: v.day, dateTxt: _pt326Date(v.day), travelCost: v.travelCost,
      findings: v.findings, sevTotal: v.sevTotal,
      fixCost: v.fixCost, praiseCost: v.praiseCost, status: v.status,
      action: v.action,
      actionName: _pt326Action(v.action) ? _pt326Action(v.action).name : '',
      actionCost: v.actionCost,
      decidedTxt: v.decidedDay != null ? _pt326Date(v.decidedDay) : '',
    };
  });
  return {
    today: today, dateTxt: _pt326Date(today), engaged: !!st,
    stores: stores, visits: visits,
    pending: pending ? visits.filter(function (v) { return v.id === pending.id; })[0] : null,
    nextTxt: (st && st.lastPatrolDay != null &&
      today - st.lastPatrolDay < PATROL_OPS_PARAMS.globalCooldownDays)
      ? _pt326Date(st.lastPatrolDay + PATROL_OPS_PARAMS.globalCooldownDays) : '',
    stats: st ? st.stats : { visits: 0, fixed: 0, praised: 0, ignored: 0, travelTotal: 0, fixTotal: 0, praiseTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function patrolKpis() {
  var v = patrolView();
  return [
    ['累计巡店', v.stats.visits ? v.stats.visits + ' 趟' : '还没出发过'],
    ['待处置', v.pending ? v.pending.storeName : '没有'],
    ['现场整改', v.stats.fixed ? v.stats.fixed + ' 次 · ' + _pt326Money(v.stats.fixTotal) : '还没整改过'],
    ['下次可出发', v.pending ? '先处置上一趟' : (v.nextTxt || '随时')],
  ];
}
function patrolEffect() {
  var v = patrolView();
  var byStore = {};
  v.stores.forEach(function (s) { if (s.factor !== 1) byStore[String(s.storeId)] = s.factor; });
  return { engaged: v.engaged, pending: v.pending ? v.pending.storeName : null,
    trafficByStore: byStore, stats: v.stats };
}

/* 巡店卡：选一家店亲赴现场，看见问题三选一处置，台账摆在下面。
 * 只看不落键；文案只写哪家店、看见什么、花多少钱。 */
function patrolCardHTML() {
  var v = patrolView();
  var msg = _pt326Msg;
  _pt326Msg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var pendingHtml = '';
  if (v.pending) {
    var p = v.pending;
    var findingRows = p.findings.length ? p.findings.map(function (f) {
      return '<div class="kvR"><span><b>' + _pt326Esc(f.label) + '</b> ' +
        '<small style="color:var(--mut)">' + (f.sev >= 3 ? '很要紧' : f.sev === 2 ? '要紧' : '一般') +
        ' · 整改约 ' + _pt326Money(f.fixCost) + '</small><br>' +
        '<small style="color:var(--mut)">' + _pt326Esc(f.detail) + '</small></span></div>';
    }).join('')
      : '<div style="font-size:12px;color:var(--mut);font-weight:700">现场转了一圈，排队、口碑、卫生、排班都挑不出毛病。</div>';
    var decideBtns = PATROL_OPS_ACTIONS.map(function (a) {
      var cost = a.id === 'fix' ? p.fixCost : a.id === 'praise' ? p.praiseCost : 0;
      var disabled = a.id === 'fix' && !p.findings.length;
      var label = (disabled ? '✕ ' : '') + a.name +
        (cost ? ' · 花 ' + _pt326Money(cost) : ' · 不花钱');
      if (disabled) {
        return '<button class="actBtn" disabled aria-pressed="false" style="' + btnStyle + '">' +
          _pt326Esc(label) + '</button>';
      }
      return '<button class="actBtn" data-pt326-decide="' + a.id + '" aria-pressed="false" style="' +
        btnStyle + '">' + _pt326Esc(label) + '</button>';
    }).join('');
    pendingHtml = '<h4 style="margin-top:14px">正在' + _pt326Esc(p.storeName) + '现场 · ' + p.dateTxt + '到店</h4>' +
      findingRows +
      '<div class="cpNote" style="margin:6px 0">现场整改当场销项、接下来几天来客约多百分之二以内；' +
      '表彰团队花小钱鼓心气、来客约多百分之一；只看不办一分不花，但问题留着可能发酵、' +
      '过两天来客约少百分之一点五以内。好处和拖延都只持续几天、慢慢回落到平常。</div>' +
      '<div>' + decideBtns + '</div>';
  }
  var storeRows = v.stores.map(function (s) {
    var bits = [];
    if (s.city) bits.push(_pt326Esc(s.city));
    if (s.rating != null) bits.push('口碑 ' + s.rating.toFixed(1));
    if (s.health != null) bits.push('店况 ' + Math.round(s.health));
    if (s.queue > 0) bits.push('门口最多排 ' + s.queue + ' 人');
    if (s.lastTxt) bits.push('上次巡店 ' + s.lastTxt);
    if (s.factor !== 1) bits.push('巡店余波来客约' + (s.factor > 1 ? '多' : '少') +
      '百分之' + Math.round(Math.abs(s.factor - 1) * 1000) / 10);
    var btn = s.can
      ? '<button class="actBtn" data-pt326-visit="' + _pt326Esc(String(s.storeId)) +
        '" aria-pressed="false" style="' + btnStyle + '">亲赴巡店 · 差旅 ' +
        _pt326Money(s.travelCost) + '</button>'
      : '<button class="actBtn" disabled aria-pressed="false" style="' + btnStyle +
        '">✕ 亲赴巡店 · 差旅 ' + _pt326Money(s.travelCost) + '</button>';
    return '<div style="padding:10px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">' +
      '<b>' + _pt326Esc(s.storeName) + '</b> <small style="color:var(--mut)">' + bits.join(' · ') + '</small>' +
      '<div style="margin-top:6px">' + btn + '</div>' +
      (s.can ? '' : '<div style="font-size:11.5px;color:var(--mut);font-weight:700">' + _pt326Esc(s.why) + '</div>') +
      '</div>';
  }).join('');
  var visitRows = v.visits.slice(0, 6).map(function (x) {
    return '<div class="kvR"><span><b>' + x.dateTxt + ' · ' + _pt326Esc(x.storeName) + '</b> ' +
      '<small style="color:var(--mut)">差旅 ' + _pt326Money(x.travelCost) + ' · 发现 ' +
      x.findings.length + ' 处问题' +
      (x.findings.length ? '（' + _pt326Esc(x.findings.map(function (f) { return f.label; }).join('、')) + '）' : '') +
      ' · ' + (x.status === 'pending' ? '等着处置'
        : _pt326Esc(x.actionName) + (x.actionCost ? '花了 ' + _pt326Money(x.actionCost) : '没花钱') +
          (x.decidedTxt ? '（' + x.decidedTxt + '定的）' : '')) +
      '</small></span></div>';
  }).join('');
  return '<div class="miniCard glass" id="pt326Card" style="margin-bottom:12px"><h4>创始人巡店</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('累计巡店', v.stats.visits ? v.stats.visits + ' 趟' : '还没出发过',
      v.stats.visits ? '差旅共 ' + _pt326Money(v.stats.travelTotal) : '选一家店，亲自跑一趟') +
    kpi('待处置', v.pending ? _pt326Esc(v.pending.storeName) : '没有',
      v.pending ? '现场问题等着老板拍板' : '上一趟都处置完了') +
    kpi('现场整改', v.stats.fixed ? v.stats.fixed + ' 次' : '还没整改过',
      v.stats.fixed ? '共花 ' + _pt326Money(v.stats.fixTotal) : '看见问题当场销项') +
    kpi('下次可出发', v.pending ? '先处置上一趟' : (v.nextTxt || '随时'),
      '两次巡店隔三天，同店隔两周') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">老板亲自跑一趟门店：广州店当天往返差旅 ' +
    _pt326Money(PATROL_OPS_PARAMS.travelLocal) + '，外地店机票住宿 ' +
    _pt326Money(PATROL_OPS_PARAMS.travelFar) + '。到了现场看排队、口碑、卫生、设备、排班和投诉的真实样子，' +
    '再三选一：现场整改、表彰团队，或只看不办。老板时间有限，两次巡店至少隔三天，同一家店至少隔两周。</div>' +
    '<div class="toolRow"><span class="cnt pt326Msg">' + _pt326Esc(msg) + '</span></div>' +
    pendingHtml +
    '<h4 style="margin-top:14px">去哪家店</h4>' +
    (storeRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，无从巡起。</div>') +
    '<h4 style="margin-top:14px">巡店台账</h4>' +
    (visitRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">台账眼下是空的，还没出发巡过店。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _pt326Esc(_pt326Date(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _pt326Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function patrolBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _pt326Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-pt326-visit]').forEach(function (b) {
    b.addEventListener('click', function () {
      var storeId = b.dataset.pt326Visit;
      var run = function (opts) { return patrolVisit(storeId, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _pt326Confirm(r.msg + '\n确认要出发吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-pt326-decide]').forEach(function (b) {
    b.addEventListener('click', function () {
      var actionId = b.dataset.pt326Decide;
      var run = function (opts) { return patrolDecide(actionId, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _pt326Confirm(r.msg + '\n确认要这样处置吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
}
/* 挂载：把巡店卡摆到眼前，按钮点完重画。 */
function patrolMount(el, d) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="pt326Box"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#pt326Box');
  var draw = function () {
    box.innerHTML = patrolCardHTML();
    patrolBind(box, draw);
  };
  draw();
}
