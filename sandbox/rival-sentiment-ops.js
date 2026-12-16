/* ================= 竞品动向与舆情（sandbox/rival-sentiment-ops.js）v3.38 =================
 * 我们一有大动作，附近对手就跟进：活动账上有促销在办、优惠券
 * 在发、会员日或沉睡召回在办、或者新店刚开张，对手当天就出招
 * ——降价截流、新品对打、挖角三样里挑一样，摆明哪家对手、什么
 * 招、从哪天到哪天、还剩几天。同一件事只跟进一回；我们没动作，
 * 对手恒无新招，开局与旧档零变化。跟进是照我们动作的日子算的，
 * 日界晚调、快进多天调，补出来的招与逐日调一模一样。
 * 舆情只读现账：逐单评价的差评条数与占比、沉睡会员占多少、办
 * 完的活动复盘是挣是亏，三样合看热度与口碑走向；哪本账读不到
 * 就明说暂缺，不拿估算数充数。这里只摆舆情，不另改评分、不另
 * 扣营收。
 * 老板亲手办两件事，办之前先把真扣多少、能把拖累补回多少摆清
 * 楚，确认了才扣钱：公关回应（把话说清、把客人稳住）与品质公
 * 示（把食材与后厨亮出来）。两样都有歇期，歇期里再办当场拒绝，
 * 拒绝时一分不动、不落键，大额过大事门。
 * 后果只经来客一处：对手跟进是负向差额，rivalSent338TrafficClaim
 * 交给营销活动账与活动、团购、临期特价、优惠券、会员认同一批
 * 客人时合并——认下的招客先被拖累抵掉一截，拖累合计至多让来客
 * 少 1.5 个百分点；公关与公示只把拖累补回一部分，补回的永不超
 * 过原拖累，不会反过来多招客。没跟进、跟进办完、店关着门一律
 * 恒零。这里不另乘一截来客、不另记一笔营收。
 * 状态挂 GAME.state.cross.rivalsent338（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键，真有对手跟进或老板真办了事才
 * 落键；旧档没有这一格照常打开。文案只写游戏世界里的事，日期
 * 一律年月日。
 * 集成（集成组）接线点：
 *   - 本文件排在 marketing-ledger-ops.js、coupon-ops.js、
 *     member-deep-ops.js、order-review-ops.js 之后拼入（拼版脚本
 *     加一截，勿手拼）。
 *   - 日界（算来客之前）调 rivalSent338Tick(day) 一行：把当天该
 *     跟进的招补出来、办完的招收尾、记一笔当日舆情；重复调不
 *     重复出招。不调也不丢账，打开卡片会补，但来客差额要等补
 *     完才算数，所以日界那一行别省。
 *   - 来客差额合并（marketing-ledger-ops.js 的
 *     mktLedgerTrafficBonus）：早退条件加一笔对手拖累，最终返回
 *     改走 rivalSent338MergeBonus(原返回值, storeId, d)——即原差
 *     额加上负向拖累（拖累本身已钳在 -0.015 以内）。本函数不在
 *     场时活动账行为逐位不变。不要再在别处另加一截拖累。
 *   - 界面：品牌营销中心页在 memberDeep336CardHTML 之后加
 *     rivalSent338CardHTML()，绑定加 rivalSent338Bind(el, 重画)；
 *     也可挂 rivalSent338Mount(el) 一行。
 *   - 读档后调 rivalSent338Restore(存档里的 cross.rivalsent338，
 *     旧档传 undefined)，save.js 仿 memberDeep336Restore 那一行
 *     加一行，函数不在场时走 _saveForceSubkey 兜底。另建议把
 *     'rivalsent338' 添进 customer/cust2.js 的
 *     _CUST2_RESID_CROSS_KEYS，免得同日出招后读数还用旧指纹。 */
var _rs338Params = {
  dragCap: 0.015,           /* 对手跟进合计至多让来客少 1.5 个百分点 */
  moveDragCap: 0.012,       /* 一招至多拖累 1.2 个百分点 */
  moveCap: 60, responseCap: 40, logCap: 40, snapCap: 60, seenCap: 240,
  newStoreWindow: 14,       /* 新店开张后两周内对手会跟进 */
  tactics: {
    price:   { name: '降价截流', drag: 0.009,
      line: '把招牌菜价压下来截我们的客' },
    newdish: { name: '新品对打', drag: 0.007,
      line: '连夜上新菜跟我们对打' },
    poach:   { name: '挖角', drag: 0.005,
      line: '私下接触我们的店长与骨干' },
  },
  /* 我们哪样动作，对手多半出哪样招（照触发事由挑，同一件事恒同招） */
  tacticByTrigger: {
    promo: ['price', 'price', 'newdish'],
    coupon: ['price', 'newdish'],
    member: ['newdish', 'poach', 'price'],
    newstore: ['price', 'poach', 'newdish'],
  },
  triggerNames: {
    promo: '促销活动', coupon: '优惠券', member: '会员活动', newstore: '新店开张',
  },
  actions: {
    pr:      { name: '公关回应', days: 7, cooldownDays: 14,
      costBase: 8000, costPerStore: 2000, costCap: 20000, reliefFrac: 0.4,
      line: '把来龙去脉说清、把老客人稳住' },
    quality: { name: '品质公示', days: 10, cooldownDays: 21,
      costBase: 12000, costPerStore: 3000, costCap: 30000, reliefFrac: 0.65,
      line: '把食材来历与后厨规矩亮出来给客人看' },
  },
  /* 对手账还没记到时，城里就这几家老对手（与竞品情报同一批） */
  fallbackRivals: [
    { id: 'yuechen', name: '粤陈记' },
    { id: 'weixiansheng', name: '味先生' },
    { id: 'laoguang', name: '老广记' },
    { id: 'diandou', name: '点都德式茶楼' },
  ],
};
var _rs338Msg = '';
function _rs338Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _rs338Round(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _rs338Has(obj, key) {
  return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
}
function _rs338BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _rs338IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _rs338ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _rs338Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _rs338Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _rs338Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _rs338Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _rs338Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _rs338Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _rs338Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_rs338BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _rs338Open(s) {
  return !!s && (!s.status || s.status === '营业中');
}
function _rs338CrossRaw(key) {
  try {
    if (typeof GAME !== 'undefined' && GAME.state && _rs338IsObj(GAME.state.cross)
        && _rs338IsObj(GAME.state.cross[key])) return GAME.state.cross[key];
  } catch (e) {}
  return null;
}
/* 同一件事恒同招：照事由名字算一个定数，不掷骰子。 */
function _rs338Hash(text) {
  var h = 2166136261;
  var s = String(text || '');
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _rs338ActionId(v) {
  if (_rs338Has(_rs338Params.actions, v)) return v;
  if (v === '公关回应' || v === '公关') return 'pr';
  if (v === '品质公示' || v === '公示') return 'quality';
  return null;
}

/* ---------- 我们的动作（只读现账，不唤起、不清洗、不落键） ---------- */
/* 活动账的促销、优惠券、会员活动、新开的店，四样都从各自账上
 * 现读起止日子；日子对得上才算我们真有动作。已取消、已驳回的
 * 活动不算，对手不会为一场没办成的活动出招。 */
function _rs338Triggers() {
  var out = [];
  var push = function (key, kind, name, startDay, endDay, strength) {
    if (_rs338BadId(key) || !isFinite(+startDay)) return;
    var start = Math.round(+startDay);
    if (start < 1) return;
    out.push({
      key: String(key).slice(0, 80), kind: kind,
      kindName: _rs338Params.triggerNames[kind],
      name: String(name || _rs338Params.triggerNames[kind]).slice(0, 60),
      startDay: start,
      endDay: isFinite(+endDay) ? Math.max(start, Math.round(+endDay)) : start,
      strength: _rs338Round(_rs338Num(strength, 0, 0.35, 0.01), 4),
    });
  };
  var mkl = _rs338CrossRaw('mktledger330');
  if (mkl && Array.isArray(mkl.campaigns)) {
    mkl.campaigns.slice(0, 400).forEach(function (c) {
      if (!_rs338IsObj(c) || _rs338BadId(c.id)) return;
      if (c.status === '已取消' || c.status === '已驳回' || c.status === '立项') return;
      if (!(+c.traffic > 0)) return;
      push('mkl:' + c.id, 'promo',
        (c.name || '一场活动') + (c.type ? '（' + c.type + '）' : ''),
        c.startDay, c.endDay, c.traffic);
    });
  }
  var cpn = _rs338CrossRaw('coupon334');
  if (cpn && Array.isArray(cpn.batches)) {
    cpn.batches.slice(0, 400).forEach(function (b) {
      if (!_rs338IsObj(b) || _rs338BadId(b.id)) return;
      var strength = 0.008;
      try {
        if (typeof couponTrafficClaim === 'function') {
          var v = +couponTrafficClaim(null, Math.round(+b.startDay) || _rs338Day());
          if (isFinite(v) && v > 0) strength = v;
        }
      } catch (e) {}
      push('cpn:' + b.id, 'coupon', '一轮优惠券', b.startDay, b.endDay, strength);
    });
  }
  var md = _rs338CrossRaw('memberdeep336');
  if (md && Array.isArray(md.campaigns)) {
    md.campaigns.slice(0, 400).forEach(function (c) {
      if (!_rs338IsObj(c) || _rs338BadId(c.id)) return;
      var strength = 0.01;
      try {
        if (typeof memberDeep336TrafficClaim === 'function') {
          var v = +memberDeep336TrafficClaim(null, Math.round(+c.startDay) || _rs338Day());
          if (isFinite(v) && v > 0) strength = v;
        }
      } catch (e) {}
      push('md:' + c.id, 'member',
        c.kind === 'recall' ? '一期沉睡召回' : '一期会员日',
        c.startDay, c.endDay, strength);
    });
  }
  _rs338Stores().forEach(function (s) {
    var openDay = +s.openDay;
    /* 开局那批老店不算新开张；真新开的店开张当天对手就盯上。 */
    if (!isFinite(openDay) || openDay <= 214 || !_rs338Open(s)) return;
    push('store:' + s.id, 'newstore',
      (s.name || '一家新店') + '开张', openDay,
      openDay + _rs338Params.newStoreWindow - 1, 0.05);
  });
  out.sort(function (a, b) {
    return a.startDay - b.startDay || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  });
  return out;
}
/* 附近对手（只读对手账，不唤起播种）：有店贴着我们的对手优先，
 * 其余在营对手其次；对手账还没记到时用城里那几家老对手。 */
function _rs338Rivals() {
  var brands = null, nearIds = {};
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.rivals : null;
    if (st && Array.isArray(st.brands) && st.brands.length) {
      brands = st.brands.filter(function (b) {
        return _rs338IsObj(b) && !_rs338BadId(b.id) && b.name
          && !b.exited && b.stance !== '已并入' && b.stance !== '已退出';
      }).map(function (b) { return { id: String(b.id), name: String(b.name).slice(0, 40) }; });
      var ourIds = {};
      _rs338Stores().forEach(function (s) { ourIds[String(s.id)] = true; });
      if (Array.isArray(st.stores)) {
        st.stores.slice(0, 400).forEach(function (rs) {
          if (_rs338IsObj(rs) && rs.state === '营业中' && !_rs338BadId(rs.brandId)
              && rs.anchorStoreId != null && ourIds[String(rs.anchorStoreId)]) {
            nearIds[String(rs.brandId)] = true;
          }
        });
      }
    }
  } catch (e) { brands = null; }
  if (!brands || !brands.length) return _rs338Params.fallbackRivals.slice();
  var near = brands.filter(function (b) { return nearIds[b.id]; });
  return near.length ? near : brands;
}
/* 一件事引来的一招（纯算）：哪家、什么招、持续几天、拖累多少，
 * 全照事由定死，日界早调晚调算出来都一样。 */
function _rs338MoveOf(trigger) {
  var h = _rs338Hash(trigger.key);
  var rivals = _rs338Rivals();
  var rival = rivals[h % rivals.length];
  var tactics = _rs338Params.tacticByTrigger[trigger.kind] || ['price'];
  var tactic = tactics[Math.floor(h / 7) % tactics.length];
  var days = 5 + (Math.floor(h / 49) % 5);
  /* 我们动作越大，对手跟得越狠；小动作也至少有一点动静。 */
  var scale = Math.max(0.5, Math.min(1.5, trigger.strength / 0.06));
  var drag = _rs338Round(Math.min(_rs338Params.moveDragCap,
    _rs338Params.tactics[tactic].drag * scale), 4);
  return {
    id: 'rs338-' + trigger.key, triggerKey: trigger.key,
    triggerKind: trigger.kind, triggerName: trigger.name,
    rivalId: rival.id, rivalName: rival.name, tactic: tactic,
    startDay: trigger.startDay, days: days,
    endDay: trigger.startDay + days - 1,
    drag: drag, mitigated: 0, endedNotified: 0,
  };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _rs338HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.rivalsent338 && typeof GAME.state.cross.rivalsent338 === 'object' && !Array.isArray(GAME.state.cross.rivalsent338)); } catch (e) { return false; }
}
function _rs338Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, lastTickDay: 0,
    seen: {}, moves: [], responses: [], snaps: [],
    stats: { moves: 0, responses: 0, spent: 0 }, log: [] };
}
function _rs338CleanMove(raw, today) {
  if (!_rs338IsObj(raw) || _rs338BadId(raw.id) || _rs338BadId(raw.triggerKey)) return null;
  if (!_rs338Has(_rs338Params.tactics, raw.tactic)) return null;
  if (!_rs338Has(_rs338Params.triggerNames, raw.triggerKind)) return null;
  var startDay = Math.round(_rs338Num(raw.startDay, 1, 100000, today));
  if (startDay > today) return null; /* 还没出招的不认 */
  var days = Math.round(_rs338Num(raw.days, 1, 14, 5));
  var drag = _rs338Round(_rs338Num(raw.drag, 0, _rs338Params.moveDragCap, 0), 4);
  if (!(drag > 0)) return null; /* 没拖累的招不记 */
  return {
    id: String(raw.id).slice(0, 90),
    triggerKey: String(raw.triggerKey).slice(0, 80),
    triggerKind: raw.triggerKind,
    triggerName: String(raw.triggerName || _rs338Params.triggerNames[raw.triggerKind]).slice(0, 60),
    rivalId: _rs338BadId(raw.rivalId) ? '' : String(raw.rivalId).slice(0, 40),
    rivalName: String(raw.rivalName || '附近对手').slice(0, 40),
    tactic: raw.tactic, startDay: startDay, days: days,
    endDay: startDay + days - 1, drag: drag,
    /* 补回的永不超过原拖累：坏档自报补回天文数也收回界内。 */
    mitigated: _rs338Round(Math.min(drag, _rs338Num(raw.mitigated, 0, drag, 0)), 4),
    endedNotified: raw.endedNotified ? 1 : 0,
  };
}
function _rs338Clean(st) {
  if (!_rs338IsObj(st)) return null;
  var today = _rs338Day();
  st.v = 1;
  st.seq = Math.round(_rs338Num(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_rs338Num(st.engagedDay, 0, 100000, 0)));
  st.lastTickDay = Math.min(today, Math.round(_rs338Num(st.lastTickDay, 0, 100000, 0)));
  var seen = Object.create(null);
  if (_rs338IsObj(st.seen)) {
    Object.keys(st.seen).slice(0, 2000).forEach(function (k) {
      if (_rs338BadId(k)) return;
      var d = Math.round(_rs338Num(st.seen[k], 1, today, 0));
      if (d > 0) seen[String(k).slice(0, 80)] = d;
    });
  }
  var moveSeen = Object.create(null);
  st.moves = (Array.isArray(st.moves) ? st.moves : []).slice(0, 400)
    .map(function (raw) {
      var m = _rs338CleanMove(raw, today);
      if (!m || moveSeen[m.triggerKey]) return null;
      moveSeen[m.triggerKey] = true;
      seen[m.triggerKey] = m.startDay;
      return m;
    }).filter(Boolean);
  while (st.moves.length > _rs338Params.moveCap) {
    var idx = -1;
    for (var i = 0; i < st.moves.length; i++) {
      if (st.moves[i].endDay < today) { idx = i; break; }
    }
    if (idx < 0) break; /* 还在招的绝不顶掉 */
    st.moves.splice(idx, 1);
  }
  var seenKeys = Object.keys(seen);
  if (seenKeys.length > _rs338Params.seenCap) {
    seenKeys.sort(function (a, b) { return seen[b] - seen[a]; });
    var kept = Object.create(null);
    seenKeys.slice(0, _rs338Params.seenCap).forEach(function (k) { kept[k] = seen[k]; });
    st.moves.forEach(function (m) { kept[m.triggerKey] = m.startDay; });
    seen = kept;
  }
  st.seen = seen;
  var respSeen = Object.create(null);
  /* 回应按日子先后记：上限留最近的，旧的先腾，不挤掉新回应 */
  st.responses = (Array.isArray(st.responses) ? st.responses : []).slice(-400)
    .map(function (raw) {
      if (!_rs338IsObj(raw) || _rs338BadId(raw.id) || respSeen[raw.id]) return null;
      var kind = _rs338ActionId(raw.kind);
      if (!kind) return null;
      var day = Math.round(_rs338Num(raw.day, 1, today, 0));
      if (!(day > 0)) return null;
      var p = _rs338Params.actions[kind];
      /* 没真花过钱的回应不认：不占冷却、不挡真回应 */
      if (!(+raw.cost >= p.costBase)) return null;
      respSeen[raw.id] = true;
      return {
        id: String(raw.id).slice(0, 40), kind: kind, day: day,
        endDay: day + p.days - 1,
        cost: Math.round(_rs338Num(raw.cost, 0, p.costCap, 0)),
        relief: _rs338Round(_rs338Num(raw.relief, 0, _rs338Params.dragCap, 0), 4),
      };
    }).filter(Boolean).slice(-_rs338Params.responseCap);
  /* 序号抬到已有回应号之上：坏档 seq 归零时新回应不撞号被去重吞掉 */
  st.responses.forEach(function (r) {
    var m = /^rs338-r(\d+)$/.exec(r.id);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var snapSeen = Object.create(null);
  st.snaps = (Array.isArray(st.snaps) ? st.snaps : []).slice(0, 400)
    .map(function (raw) {
      if (!_rs338IsObj(raw)) return null;
      var day = Math.round(_rs338Num(raw.day, 1, today, 0));
      if (!(day > 0) || snapSeen[day]) return null;
      snapSeen[day] = true;
      return { day: day, heat: Math.round(_rs338Num(raw.heat, 0, 100, 0)) };
    }).filter(Boolean)
    .sort(function (a, b) { return a.day - b.day; })
    .slice(-_rs338Params.snapCap);
  var stats = _rs338IsObj(st.stats) ? st.stats : {};
  st.stats = {
    moves: Math.round(_rs338Num(stats.moves, 0, 100000, 0)),
    responses: Math.round(_rs338Num(stats.responses, 0, 100000, 0)),
    spent: Math.round(_rs338Num(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, 400).map(function (x) {
      return { day: Math.round(_rs338Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    })
    .sort(function (a, b) { return b.day - a.day; })
    .slice(0, _rs338Params.logCap);
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'lastTickDay', 'seen', 'moves', 'responses',
      'snaps', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _rs338Peek() {
  if (!_rs338HasState()) return null;
  try { return _rs338Clean(GAME.state.cross.rivalsent338); } catch (e) { return null; }
}
function _rs338Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_rs338HasState()) GAME.state.cross.rivalsent338 = _rs338Blank(_rs338Day());
  return _rs338Clean(GAME.state.cross.rivalsent338);
}
/* 读档后以存档为准：传存档里的 rivalsent338，旧档传 undefined 删掉残留。 */
function rivalSent338Restore(saved) {
  if (arguments.length === 0) return _rs338Peek();
  _rs338Msg = ''; /* 读档不串档：上一局卡上话不带进新局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (_rs338IsObj(saved)) {
    GAME.state.cross.rivalsent338 = _rs338Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.rivalsent338;
  }
  return _rs338Peek();
}
function _rs338Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _rs338Params.logCap) st.log.length = _rs338Params.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '竞品动向与舆情', text, '经营'); } catch (e) {}
}
function _rs338ActiveMoves(st, day) {
  return (st ? st.moves : []).filter(function (m) {
    return day >= m.startDay && day <= m.endDay;
  });
}
/* 眼下还没被补回的拖累（正数）：几招合算，至多 1.5 个百分点。 */
function _rs338DragOf(moves) {
  var sum = 0;
  (moves || []).forEach(function (m) {
    sum += Math.max(0, m.drag - m.mitigated);
  });
  return _rs338Round(Math.min(_rs338Params.dragCap, sum), 4);
}

/* ---------- 舆情（只读现账：差评、沉睡、复盘盈亏） ---------- */
function _rs338Sentiment(day) {
  var d = (day == null) ? _rs338Day() : Math.round(_rs338Num(day, 1, 100000, _rs338Day()));
  var s = {
    day: d, heat: null, heatLabel: '暂缺', trend: '暂缺', trendMark: '○',
    badCount: null, badPct: null, score: null, worstStore: null,
    sleepTotal: null, sleepRatio: null,
    reviewNet: null, reviewCount: 0, missing: [],
  };
  var heat = 20, known = 0;
  try {
    if (typeof orderReview336Worst === 'function') {
      var rows = orderReview336Worst(d) || [];
      var reviews = 0, bad = 0, scoreSum = 0;
      rows.forEach(function (r) {
        if (!r || !(r.reviews > 0)) return;
        reviews += r.reviews;
        bad += r.badCount || 0;
        scoreSum += (r.score || 0) * r.reviews;
      });
      if (reviews > 0) {
        s.badCount = bad;
        s.badPct = _rs338Round(bad / reviews * 100, 1);
        s.score = _rs338Round(scoreSum / reviews, 2);
        s.worstStore = rows[0] && rows[0].badCount > 0
          ? String(rows[0].store.name || '') : null;
        heat += Math.min(35, s.badPct * 2);
        known++;
      }
    }
  } catch (e) {}
  if (s.badCount == null) s.missing.push('逐单评价');
  try {
    var mb = (typeof GAME !== 'undefined' && GAME.state && _rs338IsObj(GAME.state.member))
      ? GAME.state.member : null;
    if (mb && Array.isArray(mb.sleep)) {
      var sleep = 0;
      mb.sleep.slice(0, 1000).forEach(function (b) {
        if (_rs338IsObj(b)) sleep += _rs338ReadNum(b.count, 50000000) || 0;
      });
      s.sleepTotal = Math.round(sleep);
      var total = _rs338ReadNum(mb.total, 50000000);
      if (total > 0) {
        s.sleepRatio = _rs338Round(Math.min(1, sleep / total), 4);
        heat += Math.min(25, s.sleepRatio * 120);
        known++;
      }
    }
  } catch (e) {}
  if (s.sleepTotal == null) s.missing.push('沉睡会员');
  var net = 0, count = 0;
  var mkl = _rs338CrossRaw('mktledger330');
  if (mkl && Array.isArray(mkl.campaigns)) {
    mkl.campaigns.slice(0, 400).forEach(function (c) {
      if (_rs338IsObj(c) && _rs338IsObj(c.attribution)
          && isFinite(+c.attribution.incremental)
          && (c.status === '复盘' || c.status === '结算')
          && Math.round(+c.endDay || 0) < d) {
        net += +c.attribution.incremental;
        count++;
      }
    });
  }
  try {
    if (typeof memberDeep336Review === 'function') {
      var mr = memberDeep336Review();
      if (mr && Array.isArray(mr.reviews)) {
        mr.reviews.forEach(function (r) {
          if (r && r.endDay < d && isFinite(+r.net)) { net += +r.net; count++; }
        });
      }
    }
  } catch (e) {}
  try {
    if (typeof couponReview === 'function') {
      var cr = couponReview();
      if (cr && Array.isArray(cr.reviews)) {
        cr.reviews.forEach(function (r) {
          if (r && r.endDay < d && isFinite(+r.net)) { net += +r.net; count++; }
        });
      }
    }
  } catch (e) {}
  if (count > 0) {
    s.reviewNet = Math.round(net);
    s.reviewCount = count;
    heat += net < 0 ? 15 : net > 0 ? -10 : 0;
    known++;
  } else {
    s.missing.push('活动复盘');
  }
  var st = _rs338Peek();
  var active = _rs338ActiveMoves(st, d).length;
  if (active > 0) { heat += Math.min(16, active * 8); known++; }
  var responding = st && st.responses.some(function (r) {
    return d >= r.day && d <= r.endDay;
  });
  if (responding) heat -= 10;
  if (known > 0) {
    s.heat = Math.round(Math.max(0, Math.min(100, heat)));
    s.heatLabel = s.heat >= 65 ? '很热' : s.heat >= 45 ? '升温' : '平稳';
    var pressure = (s.badPct != null && s.badPct >= 8)
      || (s.sleepRatio != null && s.sleepRatio >= 0.12)
      || (s.reviewNet != null && s.reviewNet < 0);
    var good = (s.score != null && s.score >= 4.5)
      && (s.reviewNet == null || s.reviewNet >= 0);
    if (pressure && !good) { s.trend = '口碑承压'; s.trendMark = '▼'; }
    else if (good && !pressure) { s.trend = '口碑向好'; s.trendMark = '▲'; }
    else { s.trend = '口碑平稳'; s.trendMark = '●'; }
  }
  return s;
}

/* ---------- 日界推进：补招、收尾、记舆情；幂等，快进与逐日一致 ---------- */
/* 没动作恒无招、且不落键；真有动作才落键补招。招的起止照我们
 * 动作的日子算，所以快进多天一次调与逐日调补出的招一模一样。 */
function rivalSent338Tick(day) {
  var out = { started: 0, ended: 0, active: 0, drag: 0 };
  var today = (day == null) ? _rs338Day()
    : Math.min(_rs338Day(), Math.round(_rs338Num(day, 0, 100000, _rs338Day())));
  var triggers = _rs338Triggers().filter(function (t) { return t.startDay <= today; });
  if (!_rs338HasState() && !triggers.length) return out;
  var st = _rs338Ensure();
  if (!st) return out;
  var from = st.lastTickDay > 0 ? st.lastTickDay + 1 : today - 365;
  from = Math.max(1, Math.min(today, from));
  /* 舆情只留最近六十天，逐日补与快进补留下的记录一样；更早的
   * 招走下面迟到补记，起止与拖累照样照动作日子算。 */
  var loopFrom = Math.max(from, today - 59);
  for (var d = loopFrom; d <= today; d++) {
    triggers.forEach(function (t) {
      if (t.startDay !== d || st.seen[t.key]) return;
      var move = _rs338MoveOf(t);
      st.seen[t.key] = t.startDay;
      st.moves.push(move);
      st.stats.moves++;
      out.started++;
      var tac = _rs338Params.tactics[move.tactic];
      _rs338Log(st, move.startDay,
        '我们' + move.triggerName + '一动，附近的' + move.rivalName + '就跟上了：'
        + tac.name + '，' + tac.line + '，从' + _rs338Date(move.startDay)
        + '起持续 ' + move.days + ' 天，来客约少 '
        + _rs338Round(move.drag * 100, 2) + '%。');
    });
    st.moves.forEach(function (m) {
      if (d > m.endDay && !m.endedNotified) {
        m.endedNotified = 1;
        out.ended++;
        _rs338Log(st, m.endDay + 1,
          move0(m) + '这一招到' + _rs338Date(m.endDay) + '就收了，拖累没了。');
      }
    });
    var sent = _rs338Sentiment(d);
    if (sent.heat != null) {
      st.snaps = st.snaps.filter(function (x) { return x.day !== d; });
      st.snaps.push({ day: d, heat: sent.heat });
      st.snaps.sort(function (a, b) { return a.day - b.day; });
      if (st.snaps.length > _rs338Params.snapCap) {
        st.snaps = st.snaps.slice(-_rs338Params.snapCap);
      }
    }
  }
  function move0(m) { return m.rivalName + '的' + _rs338Params.tactics[m.tactic].name; }
  /* 迟到的旧动作（一年前就开始的）也认一回招，免得天天重扫；
   * 招早已收尾，不影响眼下来客。 */
  triggers.forEach(function (t) {
    if (t.startDay < loopFrom && !st.seen[t.key]) {
      var move = _rs338MoveOf(t);
      move.endedNotified = move.endDay < today ? 1 : 0;
      st.seen[t.key] = t.startDay;
      st.moves.push(move);
      st.stats.moves++;
      out.started++;
      var tac2 = _rs338Params.tactics[move.tactic];
      _rs338Log(st, move.startDay,
        '我们' + move.triggerName + '一动，附近的' + move.rivalName + '就跟上了：'
        + tac2.name + '，' + tac2.line + '，从' + _rs338Date(move.startDay)
        + '起持续 ' + move.days + ' 天，来客约少 '
        + _rs338Round(move.drag * 100, 2) + '%。');
      if (move.endDay < today) {
        out.ended++;
        _rs338Log(st, move.endDay + 1,
          move.rivalName + '的' + tac2.name + '这一招到' + _rs338Date(move.endDay)
          + '就收了，拖累没了。');
      }
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  _rs338Clean(st);
  var active = _rs338ActiveMoves(st, today);
  out.active = active.length;
  out.drag = _rs338DragOf(active);
  return out;
}

/* ---------- 来客差额：只交活动账合并，负向、封顶、不双计 ---------- */
/* 对手跟进让来客少多少（负数或零，只读不落键）：没跟进、跟进
 * 收尾、店关着门一律恒零；几招合算至多 -1.5 个百分点。活动账
 * 拿它抵认下的招客，公关与公示补回的只算差额、永不超原拖累，
 * 所以这里永不为正。 */
function rivalSent338TrafficClaim(storeOrId, day) {
  var st = _rs338Peek();
  if (!st) return 0;
  var d = (day == null) ? _rs338Day() : Math.round(_rs338Num(day, 0, 100000, _rs338Day()));
  var storeId = (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId;
  if (storeId != null) {
    if (_rs338BadId(storeId)) return 0;
    var store = null;
    _rs338Stores().forEach(function (s) { if (String(s.id) === String(storeId)) store = s; });
    if (!store || !_rs338Open(store)) return 0;
  } else if (!_rs338Stores().filter(_rs338Open).length) {
    return 0;
  }
  var drag = _rs338DragOf(_rs338ActiveMoves(st, d));
  return drag > 0 ? -drag : 0;
}
/* 活动账差额合并一处：原差额（认下的招客减已招的）加上对手拖
 * 累。拖累先抵招客、抵不完的才真少来客；同一批客人只算一遍。 */
function rivalSent338MergeBonus(ledgerBonus, storeOrId, day) {
  var base = isFinite(+ledgerBonus) ? +ledgerBonus : 0;
  return _rs338Round(base + rivalSent338TrafficClaim(storeOrId, day), 4);
}

/* ---------- 老板亲手回应：先算清，真扣钱，冷却，拒绝零副作用 ---------- */
function _rs338Spend(amount, why, id) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'rivalsent338', id: String(id || '') }, memo: why }));
  } catch (e) { return false; }
}
function _rs338Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _rs338Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _rs338GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _rs338GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
/* 眼下在招的（只读推演）：已记下的招，加上我们刚有动作、对手
 * 还没来得及记下的招——报价时摆清，不落键。 */
function _rs338MovesNow(today) {
  var st = _rs338Peek();
  var moves = _rs338ActiveMoves(st, today).map(function (m) {
    var copy = {};
    Object.keys(m).forEach(function (k) { copy[k] = m[k]; });
    return copy;
  });
  var known = {};
  moves.forEach(function (m) { known[m.triggerKey] = true; });
  _rs338Triggers().forEach(function (t) {
    if (t.startDay > today || known[t.key]) return;
    if (st && st.seen[t.key]) return;
    var move = _rs338MoveOf(t);
    if (today >= move.startDay && today <= move.endDay) moves.push(move);
  });
  return moves;
}
function rivalSent338Quote(opts) {
  opts = _rs338Opts(opts);
  var today = _rs338Day();
  var kind = _rs338ActionId(opts.kind);
  if (!kind) {
    return { ok: false, reason: 'kind',
      msg: '得说清办哪一件事：公关回应，或品质公示，一分没动。' };
  }
  var p = _rs338Params.actions[kind];
  var openStores = _rs338Stores().filter(_rs338Open).length;
  var cost = Math.round(Math.min(p.costCap, p.costBase + p.costPerStore * openStores));
  var moves = _rs338MovesNow(today);
  var drag = _rs338DragOf(moves);
  var relief = _rs338Round(Math.min(drag, drag * p.reliefFrac), 4);
  var st = _rs338Peek();
  var last = null, activeSame = null;
  (st ? st.responses : []).forEach(function (r) {
    if (r.kind !== kind) return;
    if (!last || r.day > last.day) last = r;
    if (today >= r.day && today <= r.endDay) activeSame = r;
  });
  var can = true, reason = '', why = '';
  if (!openStores) {
    can = false; reason = 'store';
    why = '眼下没有营业中的门店，回应了也没客人看；把店开起来再办。';
  } else if (!(drag > 0)) {
    can = false; reason = 'nodrag';
    why = '眼下没有对手在跟进拖累来客，' + p.name + '花出去也是白花；等对手真出招再回应。';
  } else if (activeSame) {
    can = false; reason = 'active';
    why = '这一轮' + p.name + '正管着（' + _rs338Date(activeSame.day) + '至'
      + _rs338Date(activeSame.endDay) + '），管完再办下一轮。';
  } else if (last && today < last.day + p.days + p.cooldownDays) {
    can = false; reason = 'cooldown';
    why = '上一轮' + p.name + '是' + _rs338Date(last.day) + '办的，办完至少歇 '
      + p.cooldownDays + ' 天，' + _rs338Date(last.day + p.days + p.cooldownDays)
      + '再办下一轮，免得客人看腻了。';
  }
  var cash = _rs338Cash();
  if (can && cash != null && cash < cost) {
    can = false; reason = 'cash';
    why = '账上现金只有 ' + _rs338Money(cash) + '，这一轮要真扣 ' + _rs338Money(cost)
      + '，先把现金腾出来再办。';
  }
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    kind: kind, kindName: p.name, days: p.days,
    startDay: today, endDay: today + p.days - 1,
    startTxt: _rs338Date(today), endTxt: _rs338Date(today + p.days - 1),
    cost: cost, drag: drag, relief: relief,
    dragAfter: _rs338Round(Math.max(0, drag - relief), 4),
    moves: moves.map(function (m) { return _rs338MoveView(m, today); }),
  };
}
function rivalSent338Respond(opts) {
  opts = _rs338Opts(opts);
  var q = rivalSent338Quote(opts);
  if (!q.ok) return q;
  var p = _rs338Params.actions[q.kind];
  var what = '办一轮' + q.kindName + '（' + p.line + '）';
  if (!q.can) return { ok: false, reason: q.reason, cost: q.cost, quote: q, msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var blocked = _rs338Gate(q.cost, opts, what);
  if (blocked) { blocked.quote = q; return blocked; }
  var why = q.kindName + '：' + p.line + '（' + q.startTxt + '至' + q.endTxt + '）';
  if (!_rs338Spend(q.cost, why, '')) {
    _rs338GateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, quote: q, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _rs338GateCommit(opts);
  /* 钱真扣了才落键：先把对手的招补齐，再把拖累按招补回差额。 */
  rivalSent338Tick(q.today);
  var st = _rs338Ensure();
  var active = _rs338ActiveMoves(st, q.today)
    .filter(function (m) { return m.drag - m.mitigated > 0; });
  var dragBefore = _rs338DragOf(active);
  var reliefTotal = _rs338Round(Math.min(dragBefore, dragBefore * p.reliefFrac), 4);
  var left = reliefTotal;
  active.forEach(function (m, i) {
    var room = _rs338Round(m.drag - m.mitigated, 4);
    var give = i === active.length - 1 ? Math.min(room, left)
      : Math.min(room, _rs338Round(reliefTotal * room / Math.max(0.0001, dragBefore), 4));
    give = _rs338Round(Math.max(0, give), 4);
    m.mitigated = _rs338Round(Math.min(m.drag, m.mitigated + give), 4);
    left = _rs338Round(left - give, 4);
  });
  var relief = _rs338Round(reliefTotal - Math.max(0, left), 4);
  st.seq++;
  var response = { id: 'rs338-r' + st.seq, kind: q.kind, day: q.today,
    endDay: q.endDay, cost: q.cost, relief: relief };
  st.responses.push(response);
  st.stats.responses++;
  st.stats.spent += q.cost;
  var dragAfter = _rs338DragOf(_rs338ActiveMoves(st, q.today));
  var text = q.kindName + '办起来了：' + p.line + '，' + q.startTxt + '至' + q.endTxt
    + '管 ' + q.days + ' 天，真扣 ' + _rs338Money(q.cost)
    + '。对手跟进的拖累从约少 ' + _rs338Round(dragBefore * 100, 2)
    + '% 补回到约少 ' + _rs338Round(dragAfter * 100, 2)
    + '%，补回的没有超过原拖累。';
  _rs338Log(st, q.today, text);
  _rs338Msg = '✔ ' + text;
  return { ok: true, response: response, quote: q, cost: q.cost,
    relief: relief, dragBefore: dragBefore, dragAfter: dragAfter,
    msg: '✔ ' + text };
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function _rs338MoveView(m, today) {
  var tac = _rs338Params.tactics[m.tactic];
  var remaining = Math.max(0, m.endDay - today + 1);
  var left = _rs338Round(Math.max(0, m.drag - m.mitigated), 4);
  return {
    id: m.id, triggerKey: m.triggerKey, triggerKind: m.triggerKind,
    triggerName: m.triggerName, rivalId: m.rivalId, rivalName: m.rivalName,
    tactic: m.tactic, tacticName: tac.name, tacticLine: tac.line,
    startDay: m.startDay, endDay: m.endDay, days: m.days,
    startTxt: _rs338Date(m.startDay), endTxt: _rs338Date(m.endDay),
    remainingDays: today > m.endDay ? 0 : remaining,
    drag: m.drag, mitigated: m.mitigated, dragLeft: left,
    status: today > m.endDay ? '已收尾' : left > 0 ? '在跟进' : '已被补回',
    statusMark: today > m.endDay ? '○' : left > 0 ? '▼' : '●',
  };
}
function rivalSent338View() {
  var today = _rs338Day();
  var st = _rs338Peek();
  var moves = (st ? st.moves.slice().reverse() : [])
    .map(function (m) { return _rs338MoveView(m, today); });
  var active = moves.filter(function (m) { return m.status !== '已收尾'; });
  var ended = moves.filter(function (m) { return m.status === '已收尾'; });
  var sentiment = _rs338Sentiment(today);
  var prevSnap = null;
  (st ? st.snaps : []).forEach(function (x) {
    if (x.day < today && (!prevSnap || x.day > prevSnap.day)) prevSnap = x;
  });
  sentiment.prevHeat = prevSnap ? prevSnap.heat : null;
  sentiment.heatDelta = (sentiment.heat != null && prevSnap)
    ? sentiment.heat - prevSnap.heat : null;
  return {
    today: today, dateTxt: _rs338Date(today), engaged: !!st,
    moves: moves, active: active, ended: ended,
    drag: _rs338DragOf(_rs338ActiveMoves(st, today)),
    trafficClaim: rivalSent338TrafficClaim(null, today),
    sentiment: sentiment,
    quotes: { pr: rivalSent338Quote({ kind: 'pr' }),
      quality: rivalSent338Quote({ kind: 'quality' }) },
    responses: st ? st.responses.slice().reverse() : [],
    stats: st ? st.stats : { moves: 0, responses: 0, spent: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function rivalSent338Kpis() {
  var v = rivalSent338View();
  var s = v.sentiment;
  return [
    ['对手在跟进', v.active.length ? v.active.length + ' 招' : '没有',
      v.active.length
        ? v.active.map(function (m) { return m.rivalName + m.tacticName; }).join('、')
        : '我们没大动作，对手没新招'],
    ['来客拖累', v.drag > 0 ? '▼ 约少 ' + _rs338Round(v.drag * 100, 2) + '%' : '● 没有',
      v.drag > 0 ? '与活动招客抵同一批客人' : '眼下不拖累来客'],
    ['舆情热度', s.heat == null ? '暂缺' : s.heat + ' · ' + s.heatLabel,
      s.heatDelta == null ? '差评、沉睡与复盘合看'
        : '比上一回记的' + (s.heatDelta > 0 ? '▲ 热了 ' + s.heatDelta
          : s.heatDelta < 0 ? '▼ 凉了 ' + (-s.heatDelta) : '● 没变')],
    ['口碑走向', s.trendMark + ' ' + s.trend,
      s.score == null ? '逐单评价暂缺' : '评价约 ' + s.score + ' 分'],
  ];
}
function rivalSent338Effect() {
  var v = rivalSent338View();
  return { engaged: v.engaged, active: v.active.length, drag: v.drag,
    trafficClaim: v.trafficClaim, heat: v.sentiment.heat,
    trend: v.sentiment.trend };
}

/* ---------- 界面卡 ---------- */
function _rs338BtnStyle(hot) {
  return 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);' + (hot ? 'border:2px solid var(--acc,#2e7d5b);font-weight:800;' : '');
}
function _rs338PreviewHTML(q) {
  if (!q || !q.ok) return _rs338Esc(q ? q.msg : '');
  return '办一轮<b>' + _rs338Esc(q.kindName) + '</b>（' + _rs338Esc(q.startTxt) + '至'
    + _rs338Esc(q.endTxt) + '），真扣 ' + _rs338Money(q.cost)
    + '。眼下对手拖累来客约少 ' + _rs338Round(q.drag * 100, 2)
    + '%，这一轮约补回 ' + _rs338Round(q.relief * 100, 2)
    + ' 个百分点，补完约少 ' + _rs338Round(q.dragAfter * 100, 2)
    + '%，补回的不会超过原拖累。'
    + (q.can ? '' : '<b>' + _rs338Esc(q.why) + '</b>');
}
function rivalSent338CardHTML() {
  rivalSent338Tick();
  var v = rivalSent338View();
  var s = v.sentiment;
  var msg = _rs338Msg;
  _rs338Msg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>'
      + '<div style="font-size:17px;font-weight:800">' + val + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var kpis = rivalSent338Kpis().map(function (r) {
    return kpi(r[0], _rs338Esc(r[1]), _rs338Esc(r[2]));
  }).join('');
  var moveRows = v.active.map(function (m) {
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _rs338Esc(m.rivalName) + ' · ' + _rs338Esc(m.tacticName) + '</b> '
      + '<span class="pill">' + m.statusMark + ' ' + _rs338Esc(m.status) + ' · 还剩 '
      + m.remainingDays + ' 天</span>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + '我们' + _rs338Esc(m.triggerName) + '一动，' + _rs338Esc(m.rivalName)
      + _rs338Esc(m.tacticLine) + '，' + _rs338Esc(m.startTxt) + '至' + _rs338Esc(m.endTxt)
      + '持续 ' + m.days + ' 天。眼下拖累来客约少 ' + _rs338Round(m.dragLeft * 100, 2) + '%'
      + (m.mitigated > 0 ? '（原约少 ' + _rs338Round(m.drag * 100, 2) + '%，已补回约 '
        + _rs338Round(m.mitigated * 100, 2) + ' 个百分点）' : '')
      + '；与活动招客抵同一批客人，不重复算。</div></div>';
  }).join('');
  var endedRows = v.ended.slice(0, 4).map(function (m) {
    return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + m.statusMark + ' ' + _rs338Esc(m.rivalName) + _rs338Esc(m.tacticName)
      + '（' + _rs338Esc(m.startTxt) + '至' + _rs338Esc(m.endTxt) + '）已收尾，拖累没了。</div>';
  }).join('');
  var sentLine = '逐单评价里差评'
    + (s.badCount == null ? '暂缺'
      : '约 ' + s.badCount.toLocaleString('zh-CN') + ' 条、占 ' + s.badPct + '%'
        + (s.worstStore ? '，' + _rs338Esc(s.worstStore) + '差评最多' : '')
        + '，评价约 ' + s.score + ' 分')
    + '；沉睡会员'
    + (s.sleepTotal == null ? '暂缺'
      : s.sleepTotal.toLocaleString('zh-CN') + ' 人'
        + (s.sleepRatio == null ? '' : '、占会员约 ' + _rs338Round(s.sleepRatio * 100, 1) + '%'))
    + '；办完的活动复盘'
    + (s.reviewNet == null ? '暂缺'
      : s.reviewCount + ' 场合计' + (s.reviewNet >= 0
        ? '▲ 挣了 ' + _rs338Money(s.reviewNet)
        : '▼ 亏了 ' + _rs338Money(-s.reviewNet)))
    + '。热度' + (s.heat == null ? '暂缺' : ' ' + s.heat + '（' + _rs338Esc(s.heatLabel) + '）')
    + '，' + s.trendMark + ' ' + _rs338Esc(s.trend) + '。'
    + (s.missing.length ? _rs338Esc(s.missing.join('、')) + '暂缺，读到多少摆多少，不拿估算数充数。' : '');
  var actionBlock = function (kind) {
    var q = v.quotes[kind];
    return '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">'
      + _rs338Esc(q.kindName) + '</div>'
      + '<div class="rs338-preview rs338-preview-' + kind + '" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">'
      + _rs338PreviewHTML(q) + '</div>'
      + '<button class="actBtn" data-rs338-run="' + kind + '" style="' + _rs338BtnStyle(true)
      + '">按上面说的办' + _rs338Esc(q.kindName) + ' · ' + _rs338Money(q.cost) + '</button>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">真扣钱，管 '
      + q.days + ' 天；办完至少歇 ' + _rs338Params.actions[kind].cooldownDays
      + ' 天再办下一轮。只把对手拖累补回一部分，不会反过来多招客。</div></div>';
  };
  return '<div class="miniCard glass" id="rivalSent338Card" style="margin-bottom:12px"><h4>竞品动向与舆情</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">我们办促销、发优惠券、办会员活动或新开门店，附近对手就跟进出招；我们没动作，对手没新招。舆情看差评、沉睡会员与活动复盘，口碑走向摆在眼前。</div>'
    + '<div class="toolRow"><span class="cnt rivalSent338Msg" role="status" aria-live="polite">' + _rs338Esc(msg) + '</span></div>'
    + '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">对手在跟进</div>'
    + (moveRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">● 眼下没有对手在跟进。我们一有大动作，附近对手的招就摆在这里。</div>')
    + endedRows + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">舆情与口碑</div>'
    + '<div style="font-size:12px;font-weight:700;line-height:1.7;margin-top:4px">' + sentLine + '</div></div>'
    + actionBlock('pr') + actionBlock('quality')
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) {
        return _rs338Esc(_rs338Date(x.day) + ' · ' + x.text);
      }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _rs338Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function rivalSent338Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _rs338Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-rs338-run]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-rs338-run');
      var q = rivalSent338Quote({ kind: kind });
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      if (!_rs338Confirm('办一轮' + q.kindName + '（' + q.startTxt + '至' + q.endTxt
        + '），真扣 ' + _rs338Money(q.cost) + '。对手拖累约从少 '
        + _rs338Round(q.drag * 100, 2) + '% 补回到少 '
        + _rs338Round(q.dragAfter * 100, 2) + '%。确认吗？')) return;
      var run = function (opts) {
        var o = { kind: kind };
        Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
        return rivalSent338Respond(o);
      };
      var r = run({});
      if (r && r.needFounderConfirm && _rs338Confirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
}
/* 品牌营销中心页挂载：把竞品动向与舆情卡摆到眼前，按钮点完重画。 */
function rivalSent338Mount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="rivalSent338Box"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#rivalSent338Box');
  if (!box) return;
  var draw = function () {
    box.innerHTML = rivalSent338CardHTML();
    rivalSent338Bind(box, draw);
  };
  draw();
}
