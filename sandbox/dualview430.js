/* ================= 走进店里看看（sandbox/dualview430.js）v4.30 =================
 * 阶段五双视角+人物互动第一步（照 design-history/
 * DUAL-VIEW-MODE.md 与 CHARACTER-INTERACTION.md）：地图上
 * 管企业，进了店里当面看、当面聊。这一版先把路走通——
 * 总部卡上点一家店，全屏进店里：地板、墙、餐桌椅、后厨、
 * 收银台、店长/前台/厨师/顾客都在，WASD 或方向键走动、
 * 拖动画面转身、桌椅墙面挡路，走近店长按 E 聊聊，聊完
 * 回到地图原处。画面这一版是俯视斜视角的平面画法，把走
 * 动、挡路、对话先做真；往后换成立体场景时，走法和聊法
 * 口径不变。玩家只是进店看看、问问、交代一句，招聘调价
 * 采购照旧走经营界面，不在这里办。
 *   ① 进出照地图建筑入口那套（scene3d-entry-ops.js）：进
 *      门前先调 scene3d346Enter 记下地图中心/缩放/选中哪
 *      家，记不下、店没开门、已经在别处没出来，就明说原
 *      因不进门；出来调 scene3d346Exit 并照记下的原位
 *      CITYREAL.flyTo 回去。那套不在场时守卫跳过、照样进
 *      店看，出来回总部卡。门店名单照 scene3d346Markers
 *      或 GAME.state.stores.list 现算，至多摆 12 家并报总
 *      数；名单读不到明说暂缺，没有门店明说先开一家。
 *   ② 店长汇报只读现账，读不到明说暂缺、不编数：本月营
 *      收认总账流水里挂这家店编号的门店营收科目
 *      （rev_store，退款冲减照净额，读法照 chain428）；
 *      店员人数读门店名单这家店记的人数；订单读昨日结算
 *      单量、没有再读今日进店人数；顾客评分读名单上的评
 *      分；库存读集团仓食材，快见底的样数照仓里现数摆，
 *      明说是集团仓、不是这家店后厨的数。只看不落键，
 *      不替总账和门店账落键。
 *   ③ 对话三层：常规三问（营业怎么样/人手够不够/顾客反
 *      馈）答句由上面的真数拼，账暂缺就直说暂缺；情境一
 *      句照眼下数据派生（营收流水暂缺先说对账、食材快见
 *      底先说补货、高峰单量压人手先说人手紧）；指令一项
 *      「请店长盯紧高峰出餐」，点了只记一条到
 *      GAME.state.cross.dual430.log（日子+店编号+交代的
 *      话，至多留最近 30 条，懒建键），不扣钱、不改经营
 *      账，店长回话记下了、办成什么样后续再报——执行结
 *      果往后版本接真账，这一版不假装已经办成。
 * 状态挂 GAME.state.cross.dual430（格式仍为 1），只在真
 * 交代过一句后才建，旧档没有这一格照常打开、开局零变
 * 化。读档清洗：坏条目丢弃、日子排到明天以后的丢弃、条
 * 数封顶 30；旧档无键清残留。文案只写游戏世界里的事，
 * 日期年月日，按钮不小于 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 scene3d-entry-ops.js 之后（进出门调
 *      它的 scene3d346Enter/Exit/Markers，守卫 typeof，
 *      没拼入也不报错）；加块同步改前一区块 end，并同步
 *      twin 仓库 sandbox/ 镜像再拼版；
 *   - 总部 hq.js 加 dual430Box 容器调 dual430Mount(容器)，
 *      卡上按钮带 data-dual430-enter="store:<id>"，点选
 *      由本文件自己委托处理、调 dual430Open 进店；
 *   - save.js 登记豁免一行（豁免表加 dual430: 1）与恢复
 *      一行（dual430Restore(_saveClone(g.cross.dual430))，
 *      旧档传 undefined 清残留）。
 * 函数名查重：dual430 / _dv430 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
var _dv430Params = {
  speed: 4.2,        /* 走动速度，每秒走这么多格 */
  radius: 0.35,      /* 玩家占的地方，撞墙撞桌照这个算 */
  talkR: 1.6,        /* 走到离店长这么近，提示按 E 聊聊 */
  logCap: 30,        /* 交代过的话至多留最近这么多条 */
  cardCap: 12,       /* 卡上门店至多摆这么多家，其余报总数 */
  room: { minX: 0, minY: 0, maxX: 24, maxY: 16 }, /* 店堂大小 */
};
var _dv430Session = null; /* 眼下在店里的那一场，只存页面变量 */

/* ---------- 小工具 ---------- */
function _dv430Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _dv430Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _dv430DateObj(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt;
}
function _dv430Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _dv430DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _dv430Ym(day) {
  var dt = _dv430DateObj(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _dv430Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _dv430State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _dv430IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _dv430ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _dv430BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
function _dv430StoreList() {
  var st = _dv430State();
  return st && _dv430IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
}
function _dv430FindStore(id) {
  var list = _dv430StoreList();
  if (!list || _dv430BadId(id)) return null;
  for (var i = 0; i < list.length; i++) {
    if (_dv430IsObj(list[i]) && String(list[i].id) === String(id)) return list[i];
  }
  return null;
}

/* ---------- 走动：照朝向换算、撞桌椅推出、墙边钳制（纯算，不碰页面） ---------- */
/* 朝向 yaw：0 是面朝店堂北边（画面上方），往右转是顺时针。
 * 面朝的方向 = (sin yaw, -cos yaw)，右手边 = (cos yaw, sin yaw)。
 * keys 认 {w,a,s,d,up,down,left,right} 或 ['w','d'] 写法；
 * bounds 是 {minX,minY,maxX,maxY}；obstacles 是桌椅柜台
 * 一块块长方形 {x,y,w,h}（x,y 是西北角）。返回新位置。 */
function _dv430KeyOn(keys, names) {
  if (!keys) return false;
  if (Array.isArray(keys)) {
    return names.some(function (n) { return keys.indexOf(n) >= 0; });
  }
  return names.some(function (n) { return !!keys[n]; });
}
function _dv430PushOut(p, r, ob) {
  if (!_dv430IsObj(ob)) return;
  var x0 = +ob.x, y0 = +ob.y, w = +ob.w, h = +ob.h;
  if (!isFinite(x0) || !isFinite(y0) || !(w > 0) || !(h > 0)) return;
  var x1 = x0 + w, y1 = y0 + h;
  var cx = Math.max(x0, Math.min(x1, p.x));
  var cy = Math.max(y0, Math.min(y1, p.y));
  var dx = p.x - cx, dy = p.y - cy;
  var d2 = dx * dx + dy * dy;
  if (d2 > r * r) return;
  if (d2 > 1e-12) {
    var d = Math.sqrt(d2);
    p.x = cx + dx / d * r;
    p.y = cy + dy / d * r;
    return;
  }
  /* 人已经站进桌子范围里：照离哪条边最近，从哪条边推出去 */
  var pens = [
    { v: p.x - x0, x: x0 - r, y: p.y },
    { v: x1 - p.x, x: x1 + r, y: p.y },
    { v: p.y - y0, x: p.x, y: y0 - r },
    { v: y1 - p.y, x: p.x, y: y1 + r },
  ];
  pens.sort(function (a, b) { return a.v - b.v; });
  p.x = pens[0].x; p.y = pens[0].y;
}
function dual430Move(pos, keys, yaw, dt, bounds, obstacles) {
  var r = _dv430Params.radius;
  var p = {
    x: pos && isFinite(+pos.x) ? +pos.x : 0,
    y: pos && isFinite(+pos.y) ? +pos.y : 0,
  };
  if (pos && isFinite(+pos.r) && +pos.r > 0) r = Math.min(2, +pos.r);
  var t = isFinite(+dt) ? Math.max(0, Math.min(1, +dt)) : 0;
  var yw = isFinite(+yaw) ? +yaw : 0;
  var fwd = (_dv430KeyOn(keys, ['w', 'up']) ? 1 : 0) -
    (_dv430KeyOn(keys, ['s', 'down']) ? 1 : 0);
  var side = (_dv430KeyOn(keys, ['d', 'right']) ? 1 : 0) -
    (_dv430KeyOn(keys, ['a', 'left']) ? 1 : 0);
  var obs = Array.isArray(obstacles) ? obstacles : [];
  var b = _dv430IsObj(bounds) ? bounds : _dv430Params.room;
  var clamp = function () {
    if (isFinite(+b.minX)) p.x = Math.max(+b.minX + r, p.x);
    if (isFinite(+b.maxX)) p.x = Math.min(+b.maxX - r, p.x);
    if (isFinite(+b.minY)) p.y = Math.max(+b.minY + r, p.y);
    if (isFinite(+b.maxY)) p.y = Math.min(+b.maxY - r, p.y);
  };
  var resolve = function () {
    for (var pass = 0; pass < 3; pass++) {
      obs.forEach(function (ob) { _dv430PushOut(p, r, ob); });
      clamp();
    }
  };
  if ((fwd || side) && t > 0) {
    var fx = Math.sin(yw), fy = -Math.cos(yw);
    var rx = Math.cos(yw), ry = Math.sin(yw);
    var vx = fx * fwd + rx * side;
    var vy = fy * fwd + ry * side;
    var len = Math.hypot(vx, vy) || 1;
    var step = _dv430Params.speed * t;
    /* 分小步走、每步都挡一次：步子再大也穿不过桌椅 */
    var chunks = Math.max(1, Math.ceil(step / 0.1));
    for (var ci = 0; ci < chunks; ci++) {
      p.x += vx / len * step / chunks;
      p.y += vy / len * step / chunks;
      resolve();
    }
  } else {
    resolve();
  }
  return {
    x: Math.round(p.x * 1e6) / 1e6,
    y: Math.round(p.y * 1e6) / 1e6,
  };
}
function dual430Near(a, b, r) {
  if (!a || !b || !isFinite(+a.x) || !isFinite(+a.y) ||
      !isFinite(+b.x) || !isFinite(+b.y) || !isFinite(+r) || +r < 0) {
    return false;
  }
  return Math.hypot(+a.x - +b.x, +a.y - +b.y) <= +r;
}

/* ---------- 店堂摆设：桌椅柜台挡路，人物各就各位 ---------- */
function _dv430Layout() {
  var tables = [
    { x: 7, y: 4.6 }, { x: 11, y: 4.6 },
    { x: 7, y: 8.6 }, { x: 11, y: 8.6 },
    { x: 16, y: 6.6 }, { x: 20, y: 6.6 },
    { x: 16, y: 10.6 }, { x: 20, y: 10.6 },
  ].map(function (t) {
    return { x: t.x, y: t.y, w: 2, h: 1.4, kind: 'table' };
  });
  var obstacles = [
    { x: 1.2, y: 6.4, w: 4.6, h: 1.1, kind: 'counter' },   /* 收银台 */
    { x: 14, y: 3.4, w: 9, h: 0.9, kind: 'pass' },          /* 后厨出餐台 */
  ].concat(tables);
  var npcs = [
    { role: 'manager', name: '店长', x: 6.7, y: 7, color: '#b4552d' },
    { role: 'front', name: '前台', x: 3.5, y: 5.5, color: '#2d7ab4', sway: 0.5 },
    { role: 'chef', name: '厨师', x: 18, y: 1.9, color: '#d9c7a7', sway: 0.9 },
    { role: 'guest', name: '顾客', x: 8, y: 4, color: '#5b8c5a', bob: true },
    { role: 'guest', name: '顾客', x: 12, y: 10.7, color: '#8c5a7a', bob: true },
    { role: 'guest', name: '顾客', x: 21, y: 6, color: '#c2a13a', bob: true },
    { role: 'guest', name: '顾客', x: 9, y: 13.4, color: '#4a6fa5',
      walk: { x0: 8, x1: 17, y: 13.4 } },
  ];
  return { obstacles: obstacles, tables: tables, npcs: npcs,
    kitchen: { x: 14, y: 0, w: 10, h: 4.3 },
    door: { x: 11, y: 15.2, w: 2, h: 0.8 },
    start: { x: 12, y: 14.4 } };
}

/* ---------- 店长汇报：只读现账，暂缺明说 ---------- */
function _dv430MonthRev(storeId, today) {
  var st = _dv430State();
  var journal = st && _dv430IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _dv430Ym(today);
  var netYuan = 0, revCount = 0;
  /* 流水截断明说：只读前两万笔、月初流水被账本滚动
   * 淘汰、或本月有单笔金额超限读不了，合计都不完整，
   * 不冒充真记全月。 */
  var truncated = journal.length > 20000;
  var overLimit = false;
  var droppedDay = st && _dv430IsObj(st.money)
    ? +st.money.journalDroppedDay : NaN;
  var dt = _dv430DateObj(today);
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  var dropped = isFinite(droppedDay) && droppedDay >= monthStartDay;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_dv430IsObj(e) || !_dv430IsObj(e.bizRef)) return;
    if (e.bizRef.type !== 'store' || String(e.bizRef.id) !== String(storeId)) return;
    if (e.acct !== 'rev_store') return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        e.day < 1 || e.day > today || _dv430Ym(e.day) !== ym) return;
    var amtC = _dv430ReadNum(e.amountC, -20000000000, 20000000000);
    if (amtC == null) {
      if (typeof e.amountC === 'number' && isFinite(e.amountC) &&
          Math.abs(e.amountC) > 20000000000) overLimit = true;
      return;
    }
    if (amtC === 0) return;
    var refundWord = /(退款|退回|退货|赔付|退费|冲回|冲销|冲减|红冲)/
      .test(String(e.memo || ''));
    if (amtC > 0 && !refundWord) {
      netYuan += Math.round(amtC / 100);
      revCount++;
    } else if (amtC < 0 && refundWord) {
      netYuan -= Math.round(-amtC / 100);
    }
  });
  return { netYuan: netYuan, revCount: revCount,
    truncated: truncated, overLimit: overLimit, dropped: dropped,
    incomplete: truncated || overLimit || dropped };
}
function _dv430LowStock() {
  var st = _dv430State();
  var items = st && _dv430IsObj(st.inventory) ? st.inventory.items : null;
  if (!Array.isArray(items)) return null;
  var low = 0;
  items.forEach(function (it) {
    if (Array.isArray(it) && typeof it[3] === 'number' && it[3] < 2) low++;
  });
  return { low: low, total: items.length };
}
function dual430ManagerReport(storeId) {
  var today = _dv430Day();
  var base = { ok: false, storeId: storeId == null ? null : String(storeId),
    storeName: '', mgrName: '店长', dateTxt: _dv430Date(today),
    monthRevYuan: null, revCount: null, incomplete: false, staff: null,
    orders: null, ordersSrc: '', custToday: null, rating: null,
    lowStock: null, lines: [], missing: [],
    answers: { biz: '', staff: '', feedback: '' }, situation: '' };
  if (!_dv430StoreList()) {
    base.missing.push('门店名单');
    base.lines.push('门店的账还没对上，这家店眼下对不上号，先回总部把账核细了再聊。');
    base.situation = '门店的账暂缺，我先把账对清楚再跟您报数。';
    return base;
  }
  var s = _dv430FindStore(storeId);
  if (!s) {
    base.missing.push('这家店');
    base.lines.push('名单里没这家店，先回地图上看看是哪一家。');
    base.situation = '这家店的账暂缺，我先把账对清楚再跟您报数。';
    return base;
  }
  base.ok = true;
  base.storeName = String(s.name || '没名字的店').slice(0, 60);
  base.mgrName = String(s.mgr || '').trim().slice(0, 24) || '店长';
  var lines = [], missing = [];
  var rev = _dv430MonthRev(s.id, today);
  var incompleteTxt = rev && rev.incomplete
    ? (rev.truncated ? '本月流水太多没读完（只读了前两万笔，合计不完整）'
      : rev.overLimit ? '本月有单笔金额超限没读完（合计不完整）'
      : '本月月初流水已被账本滚动淘汰（只剩后半截，合计不完整）')
    : '';
  base.incomplete = !!(rev && rev.incomplete);
  if (!rev) {
    missing.push('总账流水');
    lines.push('本月营收流水暂缺：总账流水还没对上，我不敢报数。');
  } else if (!rev.revCount) {
    missing.push(rev.incomplete
      ? '本月营收流水完整合计（' + incompleteTxt + '）'
      : '本月营收流水');
    lines.push(rev.incomplete
      ? '本月营收流水' + incompleteTxt +
        '：读到的部分还没记到这家店本月的营收，不敢说全月没有。'
      : '本月营收流水暂缺：总账里还没记到这家店本月的营收。');
  } else {
    base.monthRevYuan = rev.netYuan;
    base.revCount = rev.revCount;
    if (rev.incomplete) {
      missing.push('本月营收流水完整合计（' + incompleteTxt + '）');
    }
    lines.push('本月营收流水 ' + _dv430Money(rev.netYuan) +
      '（' + rev.revCount + ' 笔进账，退款已经冲减' +
      (rev.incomplete ? '；' + incompleteTxt + '，不冒充全月合计' : '') +
      '）。');
  }
  var staff = _dv430ReadNum(s.staff, 0, 100000);
  if (staff != null && staff > 0) {
    base.staff = Math.round(staff);
    lines.push('店里现在 ' + base.staff + ' 个人在岗。');
  } else {
    missing.push('店员人数');
    lines.push('店员人数暂缺：名单上没记这家店几个人。');
  }
  var ld = _dv430IsObj(s.lastDay) ? s.lastDay : {};
  var orders = _dv430ReadNum(ld.orders, 0, 1000000);
  var cust = _dv430ReadNum(s.todayCust, 0, 1000000);
  if (orders != null && orders > 0) {
    base.orders = Math.round(orders);
    base.ordersSrc = '昨日';
    lines.push('昨日做了 ' + base.orders + ' 单。');
  } else if (cust != null && cust > 0) {
    base.orders = Math.round(cust);
    base.ordersSrc = '今日进店';
    lines.push('今日到眼下进了 ' + base.orders + ' 位客人。');
  } else {
    missing.push('订单和客流');
    lines.push('订单和客流暂缺：昨日单量和今日进店人数都没记。');
  }
  if (cust != null && cust > 0) base.custToday = Math.round(cust);
  var rating = _dv430ReadNum(s.rating, 0, 5);
  if (rating != null && rating > 0) {
    base.rating = Math.round(rating * 10) / 10;
    lines.push('顾客评分 ' + base.rating + ' 分。');
  } else {
    missing.push('顾客评分');
    lines.push('顾客评分暂缺：还没攒下评分。');
  }
  var stock = _dv430LowStock();
  if (!stock) {
    missing.push('库存');
    lines.push('库存暂缺：集团仓的账还没对上。');
  } else {
    base.lowStock = stock.low;
    lines.push(stock.low > 0
      ? '集团仓里有 ' + stock.low + ' 样食材快见底，得赶紧补。'
      : '集团仓食材还够，眼下没有快见底的。');
  }
  base.lines = lines;
  base.missing = missing;
  base.answers.biz = base.monthRevYuan != null
    ? '本月营收流水 ' + _dv430Money(base.monthRevYuan) +
      (base.orders != null
        ? '，' + base.ordersSrc + (base.ordersSrc === '昨日'
          ? '做了 ' + base.orders + ' 单' : '进了 ' + base.orders + ' 位客人')
        : '，单量还没记细') +
      (base.incomplete ? '；本月流水没读完、合计不完整，先照读到的报。' : '') + '。'
    : base.incomplete
      ? '本月流水没读完、合计不完整，读到的部分还没记到这家店头上，我先把账对清楚再跟您报数。'
      : '本月营收流水暂缺，总账里还没记到这家店头上，我先把账对清楚再跟您报数。';
  base.answers.staff = base.staff != null
    ? '店里 ' + base.staff + ' 个人在岗' +
      (base.orders != null && base.orders / base.staff > 30
        ? '，照' + base.ordersSrc + '的量，高峰时人手偏紧，出餐容易排队。'
        : '，照眼下的量还转得开。')
    : '店员人数暂缺，名单上没记，我回头把人数报上去。';
  base.answers.feedback = base.rating != null
    ? '顾客评分 ' + base.rating + ' 分' +
      (base.rating >= 4.5 ? '，客人大多吃得满意。'
        : base.rating >= 4 ? '，大体满意，还有能往上提的地方。'
        : '，客人意见不少，得盯紧出品和服务。')
    : '顾客评分暂缺，还没攒下评分，客人当面的话我先记着。';
  base.situation = base.monthRevYuan == null
    ? '本月营收流水暂缺，我先把账对清楚再跟您报数，店里照常开门迎客。'
    : base.lowStock > 0
      ? '眼下最要紧的是集团仓有 ' + base.lowStock + ' 样食材快见底，补货得赶在断供前头。'
      : base.staff != null && base.orders != null && base.orders / base.staff > 30
        ? '眼下最要紧的是高峰人手紧，单子一多出餐就排队，我盯着后厨的节奏。'
        : base.rating != null && base.rating < 4
          ? '眼下最要紧的是顾客评分只有 ' + base.rating + ' 分，我先把出品和服务盯紧。'
          : '店里照常转着，本月营收流水 ' + _dv430Money(base.monthRevYuan) +
            '，我盯着高峰出餐和客人反馈，有事第一时间报。';
  return base;
}

/* ---------- 交代一句：只记 log，不扣钱不动经营账 ---------- */
function _dv430CleanLog(raw) {
  var today = _dv430Day();
  var out = [];
  if (!Array.isArray(raw)) return out;
  for (var i = 0; i < raw.length && out.length < _dv430Params.logCap; i++) {
    var e = raw[i];
    if (!_dv430IsObj(e) || _dv430BadId(e.storeId)) continue;
    var day = _dv430ReadNum(e.day, 1, 100000);
    if (day == null || Math.floor(day) > today) continue;
    var text = String(e.text || '').trim().slice(0, 80);
    if (!text || /[<>]/.test(text)) continue;
    out.push({ day: Math.floor(day), storeId: String(e.storeId), text: text });
  }
  return out;
}
function _dv430Ensure() {
  var st = _dv430State();
  if (!st) return null;
  if (!_dv430IsObj(st.cross)) st.cross = {};
  if (!_dv430IsObj(st.cross.dual430)) st.cross.dual430 = { v: 1, log: [] };
  st.cross.dual430 = { v: 1, log: _dv430CleanLog(st.cross.dual430.log) };
  return st.cross.dual430;
}
function dual430LogCommand(storeId, text) {
  var clean = String(text == null ? '' : text).trim().slice(0, 80);
  if (!clean || /[<>]/.test(clean)) {
    return { ok: false, msg: '这句话没说清，先想好再交代。' };
  }
  var s = _dv430FindStore(storeId);
  if (!s) return { ok: false, msg: '名单里没这家店，这句话先不记。' };
  var box = _dv430Ensure();
  if (!box) return { ok: false, msg: '账还没对上，这句话先不记。' };
  var entry = { day: _dv430Day(), storeId: String(s.id), text: clean };
  box.log.unshift(entry);
  if (box.log.length > _dv430Params.logCap) box.log.length = _dv430Params.logCap;
  return { ok: true, entry: entry,
    msg: '记下了：' + clean + '。我盯着办，办成什么样后续再跟您报。' };
}
/* 读档：以存档为准覆盖，旧档无键清残留（防串档）。 */
function dual430Restore(saved) {
  try {
    var st = _dv430State();
    if (!st || !_dv430IsObj(st.cross)) return;
    if (saved === undefined || saved === null || !_dv430IsObj(saved)) {
      delete st.cross.dual430;
      return;
    }
    st.cross.dual430 = { v: 1, log: _dv430CleanLog(saved.log) };
  } catch (e) {}
}

/* ---------- 总部卡：列可进门店 ---------- */
function _dv430CardRows() {
  try {
    if (typeof scene3d346Markers === 'function') {
      var m = scene3d346Markers();
      if (m && Array.isArray(m.stores)) {
        return { rows: m.stores, missing: (m.missing || [])
          .filter(function (t) { return String(t).indexOf('门店') >= 0; }) };
      }
    }
  } catch (e) {}
  var list = _dv430StoreList();
  if (!list) return { rows: null, missing: ['门店的账还没对上，先不摆自家门店。'] };
  var rows = [];
  list.forEach(function (s) {
    if (!_dv430IsObj(s) || s.id == null) return;
    var closed = String(s.status || '') !== '营业中';
    rows.push({ id: s.id, name: String(s.name || '没名字的店'),
      label: (s.city ? String(s.city) + ' · ' : '') +
        (closed ? '没在营业' : '营业中'),
      canEnter: !closed,
      why: closed ? '这家店现在没在营业，门关着，先不进店。' : '' });
  });
  return { rows: rows, missing: [] };
}
function dual430CardHTML() {
  var data = _dv430CardRows();
  var btnStyle = 'min-height:44px;padding:10px 16px;border-radius:10px;cursor:pointer;';
  var html = '<div class="dual430-card"><h4>走进店里看看</h4>';
  html += '<div style="opacity:.85;font-size:12px">推门进去，在店里走走，和店长当面聊聊。</div>';
  html += '<div data-dual430-msg style="font-size:12px;margin:4px 0"></div>';
  if (!data.rows) {
    data.missing.forEach(function (t) {
      html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
        _dv430Esc(t) + '账暂缺，先把门店账对上再进店。</div>';
    });
    return html + '</div>';
  }
  var _dv430Total = (function () {
    var st = _dv430State();
    var t = st && _dv430IsObj(st.stores)
      ? _dv430ReadNum(st.stores.total, 0, 1000000) : null;
    return t != null && t >= data.rows.length ? Math.round(t) : null;
  })();
  html += '<div style="font-weight:600;margin-top:8px">有档案门店共 ' +
    data.rows.length + ' 家 · ' +
    (_dv430Total != null ? '全国 ' + _dv430Total + ' 家'
      : '全国门店总数暂缺') + '</div>';
  if (!data.rows.length) {
    if (data.missing.length) {
      data.missing.forEach(function (t) {
        html += '<div style="opacity:.85;font-size:12px">' + _dv430Esc(t) +
          '账暂缺，先把门店账对上再进店。</div>';
      });
    } else {
      html += '<div style="opacity:.85;font-size:12px">还没有门店，先在地图上开一家店，再回这里进店看看。</div>';
    }
    return html + '</div>';
  }
  data.rows.slice(0, _dv430Params.cardCap).forEach(function (row) {
    html += '<div style="display:flex;align-items:center;gap:10px;padding:6px 0">' +
      '<div style="flex:1;min-width:0"><div>' + _dv430Esc(row.name) + '</div>' +
      '<div style="opacity:.75;font-size:12px">' + _dv430Esc(row.label) +
      (row.why ? ' · ' + _dv430Esc(row.why) : '') + '</div></div>' +
      (row.canEnter
        ? '<button type="button" data-dual430-enter="store:' +
          _dv430Esc(String(row.id)) + '" style="' + btnStyle + '">进店看看</button>'
        : '<button type="button" disabled style="' + btnStyle +
          'opacity:.55">进店看看</button>') +
      '</div>';
  });
  if (data.rows.length > _dv430Params.cardCap) {
    html += '<div style="opacity:.75;font-size:12px">其余 ' +
      (data.rows.length - _dv430Params.cardCap) +
      ' 家还没摆上这张卡，这里先摆前 ' + _dv430Params.cardCap + ' 家。</div>';
  }
  return html + '</div>';
}
function dual430Mount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<div id="dual430Box">' + dual430CardHTML() + '</div>';
  el.appendChild(card);
  card.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest
      ? ev.target.closest('[data-dual430-enter]') : null;
    if (!t) return;
    var parts = String(t.getAttribute('data-dual430-enter') || '').split(':');
    var r = dual430Open(parts[0], parts.slice(1).join(':'));
    if (r && !r.ok) {
      var msgEl = card.querySelector('[data-dual430-msg]');
      if (msgEl) msgEl.textContent = r.msg || '这家店眼下进不去。';
      if (typeof toast === 'function') toast(r.msg || '这家店眼下进不去');
    }
  });
  return true;
}

/* ---------- 进店全屏场景 ---------- */
function _dv430MapView(kind, id) {
  var view = null;
  try {
    var m = (typeof CITYREAL !== 'undefined' && CITYREAL && CITYREAL._map)
      ? CITYREAL._map() : null;
    var c = m && m.getCenter ? m.getCenter() : null;
    view = { center: c ? [c.lng, c.lat] : null,
      zoom: m && m.getZoom ? m.getZoom() : null,
      selected: { kind: kind, id: id } };
  } catch (e) {}
  return view;
}
function dual430Open(kind, id) {
  if (typeof document === 'undefined' || !document.body) {
    return { ok: false, msg: '眼下打不开店门，先回地图上看看。' };
  }
  if (kind !== 'store') {
    return { ok: false, msg: '这一处先还没开放走进去看看，先去门店里走走。' };
  }
  if (_dv430Session) {
    return { ok: false, msg: '你已经在店里了，先出来回到地图，再去别家看看。' };
  }
  var store = _dv430FindStore(id);
  if (!store) {
    return { ok: false, msg: '名单里没这家店，先回地图上看看是哪一家。' };
  }
  if (String(store.status || '') !== '营业中') {
    return { ok: false, msg: '这家店现在没在营业，门关着，先不进店；等它重新开门再进去看看。' };
  }
  var mapView = _dv430MapView(kind, store.id);
  var entered = false;
  try {
    if (typeof scene3d346Enter === 'function') {
      var inside = typeof scene3d346Inside === 'function'
        ? scene3d346Inside() : null;
      if (inside && inside.kind === 'store' &&
          String(inside.id) === String(store.id)) {
        entered = true; /* 已经记过进门原位，不重复记 */
      } else {
        var r = scene3d346Enter('store', store.id, mapView);
        if (!r || !r.ok) {
          return { ok: false, msg: (r && r.msg) || '这家店眼下进不去，先回地图上看看。' };
        }
        entered = true;
      }
    }
  } catch (e) {
    return { ok: false, msg: '进门时没记下地图原处，先不进店，免得出来找不回原位。' };
  }
  var layout = _dv430Layout();
  var report = dual430ManagerReport(store.id);
  var overlay = document.createElement('div');
  overlay.setAttribute('data-dual430-overlay', '1');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;' +
    'background:#f3ead9;color:#2b2118;font-family:inherit;overflow:hidden';
  var btnStyle = 'min-height:44px;padding:10px 16px;border-radius:10px;' +
    'cursor:pointer;border:1px solid rgba(43,33,24,.35);' +
    'background:rgba(255,252,245,.92);color:#2b2118;font-size:14px';
  overlay.innerHTML =
    '<canvas data-dual430-canvas style="position:absolute;inset:0;' +
      'width:100%;height:100%;display:block;touch-action:none"></canvas>' +
    '<div style="position:absolute;top:0;left:0;right:0;display:flex;' +
      'align-items:center;gap:12px;padding:12px 16px;pointer-events:none">' +
      '<div style="flex:1;min-width:0;background:rgba(255,252,245,.88);' +
        'border-radius:12px;padding:8px 14px">' +
        '<div style="font-weight:700;font-size:17px">' +
          _dv430Esc(report.storeName) + '</div>' +
        '<div style="opacity:.75;font-size:12px">' + _dv430Esc(report.dateTxt) +
          ' · 店长 ' + _dv430Esc(report.mgrName) + ' 在店里</div></div>' +
      '<button type="button" data-dual430-exit style="' + btnStyle +
        ';pointer-events:auto">回到地图</button></div>' +
    '<div data-dual430-prompt style="position:absolute;left:50%;bottom:76px;' +
      'transform:translateX(-50%);background:rgba(43,33,24,.88);color:#fff8ec;' +
      'border-radius:999px;padding:10px 18px;font-size:14px;display:none">' +
      '按 E 和店长聊聊</div>' +
    '<div style="position:absolute;left:0;right:0;bottom:0;padding:10px 16px;' +
      'text-align:center;font-size:13px;background:rgba(255,252,245,.85)">' +
      'W A S D 或方向键走动，拖动画面转身，走近店长按 E 聊聊，Esc 回到地图</div>' +
    '<div data-dual430-talk style="position:absolute;right:16px;bottom:64px;' +
      'width:min(420px,calc(100vw - 32px));max-height:calc(100vh - 150px);' +
      'overflow:auto;background:rgba(255,252,245,.97);border-radius:16px;' +
      'padding:16px;box-shadow:0 12px 40px rgba(43,33,24,.28);display:none"></div>';
  document.body.appendChild(overlay);
  var canvas = overlay.querySelector('[data-dual430-canvas]');
  var promptEl = overlay.querySelector('[data-dual430-prompt]');
  var talkEl = overlay.querySelector('[data-dual430-talk]');
  var sess = {
    storeId: String(store.id), overlay: overlay, canvas: canvas,
    layout: layout, report: report, entered: entered, mapView: mapView,
    player: { x: layout.start.x, y: layout.start.y }, yaw: 0,
    keys: {}, talkOpen: false, raf: 0, lastTs: 0, t0: 0, drag: null,
  };
  _dv430Session = sess;
  var manager = layout.npcs[0];
  manager.name = report.mgrName === '店长' ? '店长' : report.mgrName;

  function talkHTML(answer) {
    var rep = dual430ManagerReport(sess.storeId);
    sess.report = rep;
    var opt = function (key, label) {
      return '<button type="button" data-dual430-ask="' + key + '" style="' +
        btnStyle + ';display:block;width:100%;text-align:left;margin-top:8px">' +
        label + '</button>';
    };
    return '<div style="font-weight:700;font-size:16px">' +
      _dv430Esc(rep.mgrName) + '</div>' +
      '<div style="opacity:.75;font-size:12px;margin-bottom:8px">' +
      _dv430Esc(rep.storeName) + ' · ' + _dv430Esc(rep.dateTxt) + '</div>' +
      rep.lines.map(function (t) {
        return '<div style="font-size:14px;line-height:1.55;margin:4px 0">' +
          _dv430Esc(t) + '</div>';
      }).join('') +
      '<div style="font-size:14px;line-height:1.55;margin:8px 0;' +
        'background:rgba(180,85,45,.1);border-radius:10px;padding:8px 10px">' +
        _dv430Esc(rep.situation) + '</div>' +
      (answer
        ? '<div style="font-size:14px;line-height:1.55;margin:8px 0">' +
          _dv430Esc(answer) + '</div>' : '') +
      opt('biz', '营业怎么样？') +
      opt('staff', '人手够不够？') +
      opt('feedback', '顾客反馈怎么样？') +
      opt('command', '请店长盯紧高峰出餐') +
      '<div style="opacity:.7;font-size:12px;margin-top:6px">' +
        '交代的话先记下，不动账，办成什么样后续看店里执行。</div>' +
      opt('close', '先聊到这儿');
  }
  function openTalk() {
    sess.talkOpen = true;
    sess.keys = {};
    talkEl.innerHTML = talkHTML('');
    talkEl.style.display = 'block';
    promptEl.style.display = 'none';
  }
  function closeTalk() {
    sess.talkOpen = false;
    talkEl.style.display = 'none';
  }
  sess.openTalk = openTalk;
  sess.closeTalk = closeTalk;
  talkEl.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest
      ? ev.target.closest('[data-dual430-ask]') : null;
    if (!t) return;
    var ask = t.getAttribute('data-dual430-ask');
    if (ask === 'close') { closeTalk(); return; }
    if (ask === 'command') {
      var r = dual430LogCommand(sess.storeId, '请店长盯紧高峰出餐');
      talkEl.innerHTML = talkHTML(r.msg);
      return;
    }
    var rep = dual430ManagerReport(sess.storeId);
    talkEl.innerHTML = talkHTML(rep.answers[ask] || '');
  });
  overlay.querySelector('[data-dual430-exit]')
    .addEventListener('click', function () { dual430Close(); });

  sess.onKeyDown = function (ev) {
    var tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var code = ev.code || '';
    if (code === 'Escape') {
      if (sess.talkOpen) closeTalk(); else dual430Close();
      return;
    }
    if ((code === 'KeyE' || ev.key === 'e' || ev.key === 'E') &&
        !sess.talkOpen &&
        dual430Near(sess.player, manager, _dv430Params.talkR)) {
      openTalk();
      return;
    }
    var map = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (map[code] && !sess.talkOpen) {
      sess.keys[map[code]] = true;
      if (ev.preventDefault) ev.preventDefault();
    }
  };
  sess.onKeyUp = function (ev) {
    var map = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (map[ev.code]) sess.keys[map[ev.code]] = false;
  };
  document.addEventListener('keydown', sess.onKeyDown);
  document.addEventListener('keyup', sess.onKeyUp);
  canvas.addEventListener('pointerdown', function (ev) {
    sess.drag = { x: ev.clientX, yaw: sess.yaw };
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    }
  });
  canvas.addEventListener('pointermove', function (ev) {
    if (!sess.drag) return;
    sess.yaw = sess.drag.yaw + (ev.clientX - sess.drag.x) * 0.005;
  });
  var endDrag = function () { sess.drag = null; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  function frame(ts) {
    if (_dv430Session !== sess) return;
    if (!sess.t0) sess.t0 = ts;
    var dt = sess.lastTs ? Math.min(0.05, (ts - sess.lastTs) / 1000) : 0;
    sess.lastTs = ts;
    if (!sess.talkOpen && dt > 0) {
      sess.player = dual430Move(sess.player, sess.keys, sess.yaw, dt,
        _dv430Params.room, layout.obstacles);
    }
    var near = !sess.talkOpen &&
      dual430Near(sess.player, manager, _dv430Params.talkR);
    promptEl.style.display = near ? 'block' : 'none';
    _dv430Draw(sess, (ts - sess.t0) / 1000);
    sess.raf = requestAnimationFrame(frame);
  }
  sess.raf = requestAnimationFrame(frame);
  return { ok: true, storeId: sess.storeId,
    msg: '进了「' + report.storeName + '」，出来时回到地图原处。' };
}
function dual430Close() {
  var sess = _dv430Session;
  if (!sess) return false;
  _dv430Session = null;
  if (sess.raf && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(sess.raf);
  }
  if (typeof document !== 'undefined') {
    document.removeEventListener('keydown', sess.onKeyDown);
    document.removeEventListener('keyup', sess.onKeyUp);
  }
  if (sess.overlay && sess.overlay.parentNode) {
    sess.overlay.parentNode.removeChild(sess.overlay);
  }
  var back = null;
  try {
    if (sess.entered && typeof scene3d346Exit === 'function') {
      var out = scene3d346Exit();
      if (out && out.ok) back = out.returnTo;
    }
  } catch (e) {}
  if (!back) back = sess.mapView;
  try {
    if (back && back.center && typeof CITYREAL !== 'undefined' &&
        CITYREAL && CITYREAL.flyTo) {
      CITYREAL.flyTo(back.center[0], back.center[1], back.zoom, 52);
    }
  } catch (e) {}
  return true;
}

/* ---------- 画店堂：俯视斜视角，画面照朝向转 ---------- */
function _dv430Draw(sess, t) {
  var canvas = sess.canvas;
  var w = canvas.clientWidth || 960, h = canvas.clientHeight || 640;
  var dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  if (canvas.width !== Math.round(w * dpr) ||
      canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#e9dfca';
  ctx.fillRect(0, 0, w, h);
  var scale = Math.min(w / 26.5, h / 13.5);
  var cx = w / 2, cy = h / 2 + 16;
  var yaw = sess.yaw, p = sess.player;
  var proj = function (x, y) {
    var dx = x - p.x, dy = y - p.y;
    var right = dx * Math.cos(yaw) + dy * Math.sin(yaw);
    var up = dx * Math.sin(yaw) - dy * Math.cos(yaw);
    return { x: cx + right * scale, y: cy - up * scale * 0.62, up: up };
  };
  var poly = function (pts, fill, stroke) {
    ctx.beginPath();
    pts.forEach(function (q, i) {
      if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
    });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  };
  var rectPoly = function (r, fill, stroke) {
    poly([proj(r.x, r.y), proj(r.x + r.w, r.y),
      proj(r.x + r.w, r.y + r.h), proj(r.x, r.y + r.h)], fill, stroke);
  };
  var room = _dv430Params.room;
  /* 地板与地砖 */
  rectPoly({ x: room.minX, y: room.minY, w: room.maxX, h: room.maxY },
    '#f0e4cc', '#8a6f4d');
  ctx.strokeStyle = 'rgba(138,111,77,.25)';
  ctx.lineWidth = 1;
  for (var gx = 2; gx < room.maxX; gx += 2) {
    var a = proj(gx, room.minY), b = proj(gx, room.maxY);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (var gy = 2; gy < room.maxY; gy += 2) {
    var c = proj(room.minX, gy), d = proj(room.maxX, gy);
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
  }
  /* 后厨区与店门 */
  rectPoly(sess.layout.kitchen, 'rgba(120,160,150,.35)', 'rgba(80,120,110,.6)');
  var kLabel = proj(19, 0.7);
  ctx.fillStyle = '#3d5a52';
  ctx.font = '600 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('后厨', kLabel.x, kLabel.y);
  rectPoly(sess.layout.door, '#b4552d', '#8a3d1e');
  /* 墙：店堂四边加厚一圈 */
  ctx.strokeStyle = '#8a6f4d';
  ctx.lineWidth = Math.max(6, scale * 0.28);
  var corners = [proj(0, 0), proj(24, 0), proj(24, 16), proj(0, 16)];
  ctx.beginPath();
  corners.forEach(function (q, i) {
    if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
  });
  ctx.closePath();
  ctx.stroke();
  /* 桌椅柜台（远的先画） */
  var drawables = sess.layout.obstacles.map(function (ob) {
    return { kind: 'ob', ob: ob, up: proj(ob.x + ob.w / 2, ob.y + ob.h / 2).up };
  });
  sess.layout.npcs.forEach(function (npc, i) {
    var pos = _dv430NpcPos(npc, t, i);
    drawables.push({ kind: 'npc', npc: npc, pos: pos,
      up: proj(pos.x, pos.y).up });
  });
  drawables.push({ kind: 'player', pos: p, up: 0 });
  drawables.sort(function (a, b) { return b.up - a.up; });
  drawables.forEach(function (item) {
    if (item.kind === 'ob') _dv430DrawObstacle(ctx, proj, scale, item.ob);
    else if (item.kind === 'npc') {
      _dv430DrawPerson(ctx, proj, scale, item.pos, item.npc.color,
        item.npc.name, false, t);
    } else {
      _dv430DrawPerson(ctx, proj, scale, item.pos, '#1f7a6d', '你', true, t);
    }
  });
}
function _dv430NpcPos(npc, t, i) {
  var x = npc.x, y = npc.y;
  if (npc.walk) {
    var span = npc.walk.x1 - npc.walk.x0;
    var phase = (t * 0.55 + i) % (span * 2);
    x = npc.walk.x0 + (phase < span ? phase : span * 2 - phase);
    y = npc.walk.y;
  } else if (npc.sway) {
    x += Math.sin(t * 0.8 + i * 1.7) * npc.sway;
  } else if (npc.bob) {
    y += Math.sin(t * 1.6 + i * 2.1) * 0.05;
  }
  return { x: x, y: y };
}
function _dv430DrawObstacle(ctx, proj, scale, ob) {
  var fill = ob.kind === 'table' ? '#fffaf0'
    : ob.kind === 'counter' ? '#a9743f' : '#7d8b84';
  var edge = ob.kind === 'table' ? '#c9a86a' : '#5d4a33';
  /* 桌面/台面抬高一点，带个侧面，看着有厚薄 */
  var lift = scale * 0.32;
  var top = [proj(ob.x, ob.y), proj(ob.x + ob.w, ob.y),
    proj(ob.x + ob.w, ob.y + ob.h), proj(ob.x, ob.y + ob.h)]
    .map(function (q) { return { x: q.x, y: q.y - lift }; });
  var base = [proj(ob.x, ob.y), proj(ob.x + ob.w, ob.y),
    proj(ob.x + ob.w, ob.y + ob.h), proj(ob.x, ob.y + ob.h)];
  ctx.beginPath();
  top.forEach(function (q, i) {
    if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
  });
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(top[3].x, top[3].y); ctx.lineTo(top[2].x, top[2].y);
  ctx.lineTo(base[2].x, base[2].y); ctx.lineTo(base[3].x, base[3].y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(93,74,51,.35)'; ctx.fill();
  if (ob.kind === 'table') {
    [[ob.x + 0.4, ob.y - 0.45], [ob.x + ob.w - 0.4, ob.y - 0.45],
     [ob.x + 0.4, ob.y + ob.h + 0.45], [ob.x + ob.w - 0.4, ob.y + ob.h + 0.45]
    ].forEach(function (ch) {
      var q = proj(ch[0], ch[1]);
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, scale * 0.26, scale * 0.17, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#c9a86a'; ctx.fill();
      ctx.strokeStyle = '#a8843f'; ctx.lineWidth = 1; ctx.stroke();
    });
  }
  if (ob.kind === 'counter' || ob.kind === 'pass') {
    var mid = proj(ob.x + ob.w / 2, ob.y + ob.h / 2);
    ctx.fillStyle = '#fff8ec';
    ctx.font = '600 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ob.kind === 'counter' ? '收银台' : '出餐台',
      mid.x, mid.y - lift + 4);
  }
}
function _dv430DrawPerson(ctx, proj, scale, pos, color, name, isPlayer, t) {
  var q = proj(pos.x, pos.y);
  var bobY = Math.sin(t * 2.2 + pos.x) * scale * 0.03;
  var bodyR = scale * 0.34;
  /* 脚下影子 */
  ctx.beginPath();
  ctx.ellipse(q.x, q.y, bodyR * 0.95, bodyR * 0.42, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(43,33,24,.22)'; ctx.fill();
  if (isPlayer) {
    /* 朝向指示：面朝画面上方，脚下有个指向前方的尖角 */
    ctx.beginPath();
    ctx.moveTo(q.x, q.y - scale * 0.95);
    ctx.lineTo(q.x - scale * 0.3, q.y - scale * 0.35);
    ctx.lineTo(q.x + scale * 0.3, q.y - scale * 0.35);
    ctx.closePath();
    ctx.fillStyle = 'rgba(31,122,109,.55)'; ctx.fill();
  }
  /* 身子与头 */
  ctx.beginPath();
  ctx.ellipse(q.x, q.y - bodyR * 0.85 + bobY, bodyR * 0.82, bodyR,
    0, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = 'rgba(43,33,24,.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath();
  ctx.arc(q.x, q.y - bodyR * 2.05 + bobY, bodyR * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c9a0'; ctx.fill();
  ctx.stroke();
  /* 名字牌 */
  ctx.font = '600 12px sans-serif';
  var tw = ctx.measureText(name).width + 14;
  var ly = q.y - bodyR * 2.05 - scale * 0.52 + bobY;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(q.x - tw / 2, ly - 11, tw, 20, 10);
  else ctx.rect(q.x - tw / 2, ly - 11, tw, 20);
  ctx.fillStyle = isPlayer ? 'rgba(31,122,109,.92)' : 'rgba(255,252,245,.92)';
  ctx.fill();
  ctx.fillStyle = isPlayer ? '#ffffff' : '#2b2118';
  ctx.textAlign = 'center';
  ctx.fillText(name, q.x, ly + 3);
}
