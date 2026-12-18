/* ================= 走进总部看看（sandbox/hqwalk434.js）v4.34 =================
 * 阶段五总部进屋第一步（照 design-history/HQ-3D-INTERACTION.md
 * 与 DUAL-VIEW-MODE.md，仿 v4.30 走进店里 dualview430.js）：
 * 总部卡上点「走进总部看看」，全屏进总部：大堂、财务、人力、
 * 运营、供应链、会议室都在一层，WASD 或方向键走动、拖动
 * 画面转身、桌椅墙面挡路，走近财务经理、运营总监、人力
 * 经理按 E 当面聊，聊完回到地图原处。画面这一版是俯视斜
 * 视角的平面画法，先把走动、挡路、对话做真；往后换成立体
 * 场景时，走法和聊法口径不变。玩家只是进屋看看、问问、
 * 交代一句，招聘调价采购照旧走经营界面，不在这里办。
 *   ① 进出照地图建筑入口那套（scene3d-entry-ops.js）：进
 *      门前先调 scene3d346Enter('hq', 'hq') 记下地图中心/
 *      缩放/选中哪栋，已经在别处没出来就明说原因不进门；
 *      出来调 scene3d346Exit 并照记下的原位 CITYREAL.flyTo
 *      回去。那套不在场时守卫跳过、照样进总部看，出来回
 *      总部卡。
 *   ② 三位负责人汇报只读现账，读不到明说暂缺、不编数：
 *      财务经理报账上现金（money.cash）、本月各店营收流水
 *      合计（总账流水里门店营收科目 rev_store，退款冲减照
 *      净额，流水没读完明说不完整，读法照 dualview430）、
 *      门店数；运营总监报门店数（全国总数/有档案/营业中）、
 *      昨日各店单量合计、顾客评分均值、集团仓快见底的食材
 *      样数；人力经理报员工名册在职人数、门店名单记的店员
 *      合计。负责人姓名读总部名册（DEPTS 各中心 lead），
 *      读不到就只称职务。只看不落键，不替总账和门店账落键。
 *   ③ 对话三层：常规三问（每位负责人各三问）答句由上面的
 *      真数拼，账暂缺就直说暂缺；情境一句照眼下数据派生
 *      （账暂缺先说对账、食材快见底先说补货、评分低先说
 *      出品服务、人手偏紧先说排先后）；指令一项（每位负责
 *      人一句交代），点了只记一条到
 *      GAME.state.cross.hq434.log（日子+负责人+交代的话，
 *      至多留最近 30 条，懒建键），不扣钱、不改经营账，
 *      负责人回话记下了、办成什么样后续再报——执行结果往
 *      后版本接真账，这一版不假装已经办成。
 * 状态挂 GAME.state.cross.hq434（格式仍为 1），只在真交代
 * 过一句后才建，旧档没有这一格照常打开、开局零变化。读档
 * 清洗：坏条目丢弃、日子排到明天以后的丢弃、条数封顶 30；
 * 旧档无键清残留。文案只写游戏世界里的事，日期年月日，
 * 按钮不小于 44px。
 * 集成（集成组）：
 *   - 拼版位置：排在 scene3d-entry-ops.js 之后（进出门调
 *      它的 scene3d346Enter/Exit，守卫 typeof，没拼入也不
 *      报错）；与 dualview430.js 互不依赖、顺序不限；加块
 *      同步改前一区块 end，并同步 twin 仓库 sandbox/ 镜像
 *      再拼版；
 *   - 总部 hq.js 在 dual430Box 之后加 hq434Box 容器调
 *      hq434Mount(容器)，卡上按钮带 data-hq434-enter="hq"，
 *      点选由本文件自己委托处理、调 hq434Open 进总部；
 *   - save.js 登记豁免一行（豁免表加 hq434: 1）与恢复一行
 *      （hq434Restore(_saveClone(g.cross.hq434))，旧档传
 *      undefined 清残留）。
 * 函数名查重：hq434 / _hq434 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
var _hq434Params = {
  speed: 4.2,        /* 走动速度，每秒走这么多格 */
  radius: 0.35,      /* 玩家占的地方，撞墙撞桌照这个算 */
  talkR: 1.6,        /* 走到离负责人这么近，提示按 E 聊聊 */
  logCap: 30,        /* 交代过的话至多留最近这么多条 */
  room: { minX: 0, minY: 0, maxX: 32, maxY: 20 }, /* 总部一层大小 */
};
var _hq434Session = null; /* 眼下在总部里的那一场，只存页面变量 */
var _hq434Roles = {
  fin: { title: '财务经理', dept: 'fin',
    command: '请财务把本月账目对细了再报我' },
  ops: { title: '运营总监', dept: 'ops',
    command: '请运营盯紧各店高峰出餐' },
  hr: { title: '人力经理', dept: 'hr',
    command: '请人力把缺人的店排个先后' },
};

/* ---------- 小工具 ---------- */
function _hq434Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _hq434Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _hq434DateObj(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt;
}
function _hq434Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _hq434DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _hq434Ym(day) {
  var dt = _hq434DateObj(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _hq434Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _hq434State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _hq434IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _hq434ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
/* 负责人姓名读总部名册各中心 lead（「姓名 · 职务」取姓名），
 * 名册不在场或没记就只称职务，不编名字。 */
function _hq434RoleOk(role) {
  return Object.prototype.hasOwnProperty.call(_hq434Roles, role);
}
function _hq434LeadName(role) {
  var meta = _hq434Roles[role];
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (DEPTS[i] && DEPTS[i].id === meta.dept && DEPTS[i].lead) {
          var name = String(DEPTS[i].lead).split('·')[0].trim().slice(0, 24);
          if (name) return name;
        }
      }
    }
  } catch (e) {}
  return meta.title;
}

/* ---------- 走动：照朝向换算、撞桌椅推出、墙边钳制（纯算，不碰页面） ---------- */
/* 朝向 yaw：0 是面朝总部北边（画面上方），往右转是顺时针。
 * 面朝的方向 = (sin yaw, -cos yaw)，右手边 = (cos yaw, sin yaw)。
 * keys 认 {w,a,s,d,up,down,left,right} 或 ['w','d'] 写法；
 * bounds 是 {minX,minY,maxX,maxY}；obstacles 是桌椅墙面
 * 一块块长方形 {x,y,w,h}（x,y 是西北角）。返回新位置。 */
function _hq434KeyOn(keys, names) {
  if (!keys) return false;
  if (Array.isArray(keys)) {
    return names.some(function (n) { return keys.indexOf(n) >= 0; });
  }
  return names.some(function (n) { return !!keys[n]; });
}
function _hq434PushOut(p, r, ob) {
  if (!_hq434IsObj(ob)) return;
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
function hq434Move(pos, keys, yaw, dt, bounds, obstacles) {
  var r = _hq434Params.radius;
  var p = {
    x: pos && isFinite(+pos.x) ? +pos.x : 0,
    y: pos && isFinite(+pos.y) ? +pos.y : 0,
  };
  if (pos && isFinite(+pos.r) && +pos.r > 0) r = Math.min(2, +pos.r);
  var t = isFinite(+dt) ? Math.max(0, Math.min(1, +dt)) : 0;
  var yw = isFinite(+yaw) ? +yaw : 0;
  var fwd = (_hq434KeyOn(keys, ['w', 'up']) ? 1 : 0) -
    (_hq434KeyOn(keys, ['s', 'down']) ? 1 : 0);
  var side = (_hq434KeyOn(keys, ['d', 'right']) ? 1 : 0) -
    (_hq434KeyOn(keys, ['a', 'left']) ? 1 : 0);
  var obs = Array.isArray(obstacles) ? obstacles : [];
  var b = _hq434IsObj(bounds) ? bounds : _hq434Params.room;
  var clamp = function () {
    if (isFinite(+b.minX)) p.x = Math.max(+b.minX + r, p.x);
    if (isFinite(+b.maxX)) p.x = Math.min(+b.maxX - r, p.x);
    if (isFinite(+b.minY)) p.y = Math.max(+b.minY + r, p.y);
    if (isFinite(+b.maxY)) p.y = Math.min(+b.maxY - r, p.y);
  };
  var resolve = function () {
    for (var pass = 0; pass < 3; pass++) {
      obs.forEach(function (ob) { _hq434PushOut(p, r, ob); });
      clamp();
    }
  };
  if ((fwd || side) && t > 0) {
    var fx = Math.sin(yw), fy = -Math.cos(yw);
    var rx = Math.cos(yw), ry = Math.sin(yw);
    var vx = fx * fwd + rx * side;
    var vy = fy * fwd + ry * side;
    var len = Math.hypot(vx, vy) || 1;
    var step = _hq434Params.speed * t;
    /* 分小步走、每步都挡一次：步子再大也穿不过桌椅墙面 */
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
function hq434Near(a, b, r) {
  if (!a || !b || !isFinite(+a.x) || !isFinite(+a.y) ||
      !isFinite(+b.x) || !isFinite(+b.y) || !isFinite(+r) || +r < 0) {
    return false;
  }
  return Math.hypot(+a.x - +b.x, +a.y - +b.y) <= +r;
}

/* ---------- 总部一层摆设：六个区域、桌椅墙面挡路、人物各就各位 ---------- */
function hq434Layout() {
  var zones = [
    { id: 'fin', name: '财务', x: 0, y: 0, w: 10, h: 8, color: '#dde7f2' },
    { id: 'meeting', name: '会议室', x: 10.4, y: 0, w: 10.6, h: 8, color: '#eadff0' },
    { id: 'hr', name: '人力', x: 21.4, y: 0, w: 10.6, h: 8, color: '#e0eee0' },
    { id: 'ops', name: '运营', x: 0, y: 8.4, w: 10, h: 11.6, color: '#f2e6cf' },
    { id: 'lobby', name: '大堂', x: 10.4, y: 8.4, w: 10.6, h: 11.6, color: '#f4ecdc' },
    { id: 'supply', name: '供应链', x: 21.4, y: 8.4, w: 10.6, h: 11.6, color: '#dcefe9' },
  ];
  var walls = [
    /* 横墙：财务/会议室/人力与下排之间，留三个门洞 */
    { x: 0, y: 8, w: 4.5, h: 0.4 }, { x: 6, y: 8, w: 9, h: 0.4 },
    { x: 17, y: 8, w: 9, h: 0.4 }, { x: 27.5, y: 8, w: 4.5, h: 0.4 },
    /* 竖墙上排：财务|会议室、会议室|人力，各留一个门洞 */
    { x: 10, y: 0, w: 0.4, h: 3 }, { x: 10, y: 5, w: 0.4, h: 3 },
    { x: 21, y: 0, w: 0.4, h: 3 }, { x: 21, y: 5, w: 0.4, h: 3 },
    /* 竖墙下排：运营|大堂、大堂|供应链，各留一个门洞 */
    { x: 10, y: 8.4, w: 0.4, h: 4.6 }, { x: 10, y: 15.5, w: 0.4, h: 4.5 },
    { x: 21, y: 8.4, w: 0.4, h: 4.6 }, { x: 21, y: 15.5, w: 0.4, h: 4.5 },
  ].map(function (w) { w.kind = 'wall'; return w; });
  var desks = [
    { x: 1.5, y: 2.2, w: 3, h: 1.1, kind: 'desk' },
    { x: 5.5, y: 2.2, w: 3, h: 1.1, kind: 'desk' },
    { x: 3, y: 5, w: 4, h: 1.2, kind: 'desk' },
    { x: 23.5, y: 2.2, w: 3, h: 1.1, kind: 'desk' },
    { x: 27.5, y: 2.2, w: 3, h: 1.1, kind: 'desk' },
    { x: 25, y: 5, w: 4, h: 1.2, kind: 'desk' },
    { x: 13.5, y: 2.8, w: 5, h: 2.2, kind: 'table', label: '会议桌' },
    { x: 1.5, y: 10.5, w: 3, h: 1.1, kind: 'desk' },
    { x: 5.5, y: 10.5, w: 3, h: 1.1, kind: 'desk' },
    { x: 1.5, y: 13, w: 3, h: 1.1, kind: 'desk' },
    { x: 3, y: 16, w: 4, h: 1.2, kind: 'desk' },
    { x: 23, y: 10, w: 3.4, h: 0.9, kind: 'shelf', label: '货架' },
    { x: 27, y: 10, w: 3.4, h: 0.9, kind: 'shelf' },
    { x: 23, y: 12.4, w: 3.4, h: 0.9, kind: 'shelf' },
    { x: 27, y: 12.4, w: 3.4, h: 0.9, kind: 'shelf' },
    { x: 25, y: 16, w: 4, h: 1.2, kind: 'desk' },
    { x: 13, y: 10, w: 5.6, h: 1.2, kind: 'counter', label: '前台' },
    { x: 11.8, y: 15, w: 2.6, h: 1, kind: 'sofa' },
    { x: 17.2, y: 15, w: 2.6, h: 1, kind: 'sofa' },
    { x: 11, y: 18.6, w: 0.8, h: 0.8, kind: 'plant' },
    { x: 19.8, y: 18.6, w: 0.8, h: 0.8, kind: 'plant' },
  ];
  var npcs = [
    { role: 'fin', name: '财务经理', x: 5, y: 6.9, color: '#2d5a8c', talk: true },
    { role: 'ops', name: '运营总监', x: 5, y: 17.9, color: '#b4552d', talk: true },
    { role: 'hr', name: '人力经理', x: 27, y: 6.9, color: '#3d7a4a', talk: true },
    { role: 'staff', name: '财务同事', x: 3, y: 1.5, color: '#7a9cc4', sway: 0.4 },
    { role: 'staff', name: '财务同事', x: 7, y: 1.5, color: '#5b84b0', bob: true },
    { role: 'staff', name: '人力同事', x: 25, y: 1.5, color: '#7ab48c', sway: 0.4 },
    { role: 'staff', name: '人力同事', x: 29, y: 1.5, color: '#5a9c6e', bob: true },
    { role: 'staff', name: '运营同事', x: 3, y: 9.8, color: '#d19a6a', sway: 0.4 },
    { role: 'staff', name: '运营同事', x: 7, y: 9.8, color: '#c47a4a', bob: true },
    { role: 'staff', name: '同事', x: 16, y: 2, color: '#8c6aa8', bob: true },
    { role: 'staff', name: '同事', x: 12.6, y: 4, color: '#a88cc4', sway: 0.3 },
    { role: 'staff', name: '前台', x: 15.8, y: 9.2, color: '#2d7ab4', sway: 0.5 },
    { role: 'guest', name: '访客', x: 16, y: 13.6, color: '#8c5a7a', bob: true },
    { role: 'staff', name: '供应链同事', x: 26, y: 14.4, color: '#4a9c8c',
      walk: { x0: 23.5, x1: 29.5, y: 14.4 } },
  ];
  return { zones: zones, obstacles: walls.concat(desks), npcs: npcs,
    door: { x: 14.8, y: 19.2, w: 2.4, h: 0.8 },
    start: { x: 16, y: 18.4 } };
}

/* ---------- 负责人汇报：只读现账，暂缺明说 ---------- */
function _hq434MonthRev(today) {
  var st = _hq434State();
  var journal = st && _hq434IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var ym = _hq434Ym(today);
  var netYuan = 0, revCount = 0;
  /* 流水截断明说：只读前两万笔、月初流水被账本滚动
   * 淘汰、或本月有单笔金额超限读不了，合计都不完整，
   * 不冒充真记全月。 */
  var truncated = journal.length > 20000;
  var overLimit = false;
  var droppedDay = st && _hq434IsObj(st.money)
    ? +st.money.journalDroppedDay : NaN;
  var dt = _hq434DateObj(today);
  var monthStartDay = Math.round(
    (new Date(dt.getFullYear(), dt.getMonth(), 1) -
     new Date(2026, 4, 4)) / 86400000) + 1;
  var dropped = isFinite(droppedDay) && droppedDay >= monthStartDay;
  journal.slice(0, 20000).forEach(function (e) {
    if (!_hq434IsObj(e) || !_hq434IsObj(e.bizRef)) return;
    if (e.bizRef.type !== 'store') return;
    if (e.acct !== 'rev_store') return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        e.day < 1 || e.day > today || _hq434Ym(e.day) !== ym) return;
    var amtC = _hq434ReadNum(e.amountC, -20000000000, 20000000000);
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
function _hq434Facts() {
  var st = _hq434State();
  var today = _hq434Day();
  var f = { today: today, cashYuan: null, monthRevYuan: null, revCount: null,
    revIncomplete: false, revMissingWhy: '',
    storesTotal: null, storesListed: null, storesOpen: null,
    ordersYesterday: null, ordersStores: 0, ratingAvg: null, ratingStores: 0,
    staffRoster: null, storeStaff: null, storeStaffStores: 0, lowStock: null };
  var cash = st && _hq434IsObj(st.money)
    ? _hq434ReadNum(st.money.cash, -1000000000000, 1000000000000) : null;
  if (cash != null) f.cashYuan = Math.round(cash);
  var rev = _hq434MonthRev(today);
  if (!rev) {
    f.revMissingWhy = '总账流水';
  } else if (!rev.revCount) {
    f.revIncomplete = rev.incomplete;
    f.revMissingWhy = rev.incomplete
      ? '本月营收流水完整合计（' + _hq434IncompleteTxt(rev) + '）'
      : '本月堂食营收流水';
  } else {
    f.monthRevYuan = rev.netYuan;
    f.revCount = rev.revCount;
    f.revIncomplete = rev.incomplete;
    if (rev.incomplete) {
      f.revMissingWhy = '本月堂食营收流水完整合计（' +
        _hq434IncompleteTxt(rev) + '）';
    }
  }
  var list = st && _hq434IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : null;
  if (list) {
    f.storesListed = 0; f.storesOpen = 0;
    var orders = 0, ratingSum = 0, staffSum = 0;
    list.forEach(function (s) {
      if (!_hq434IsObj(s) || s.id == null) return;
      f.storesListed++;
      if (String(s.status || '') === '营业中') f.storesOpen++;
      var o = _hq434IsObj(s.lastDay)
        ? _hq434ReadNum(s.lastDay.orders, 0, 1000000) : null;
      if (o != null && o > 0) { orders += Math.round(o); f.ordersStores++; }
      var r = _hq434ReadNum(s.rating, 0, 5);
      if (r != null && r > 0) { ratingSum += r; f.ratingStores++; }
      var n = _hq434ReadNum(s.staff, 0, 100000);
      if (n != null && n > 0) { staffSum += Math.round(n); f.storeStaffStores++; }
    });
    if (f.ordersStores) f.ordersYesterday = orders;
    if (f.ratingStores) {
      f.ratingAvg = Math.round(ratingSum / f.ratingStores * 10) / 10;
    }
    if (f.storeStaffStores) f.storeStaff = staffSum;
    var total = _hq434ReadNum(st.stores.total, 0, 1000000);
    if (total != null && total >= f.storesListed) {
      f.storesTotal = Math.round(total);
    }
  }
  var roster = st && _hq434IsObj(st.employees) &&
    Array.isArray(st.employees.list) ? st.employees.list : null;
  if (roster && roster.length) {
    f.staffRoster = roster.filter(function (p) {
      return _hq434IsObj(p) && p.status !== '离职' && p.status !== '已离职';
    }).length;
    if (!f.staffRoster) f.staffRoster = null;
  }
  var items = st && _hq434IsObj(st.inventory) ? st.inventory.items : null;
  if (Array.isArray(items) && items.length) {
    var low = 0;
    items.forEach(function (it) {
      if (Array.isArray(it) && typeof it[3] === 'number' && it[3] < 2) low++;
    });
    f.lowStock = low;
  }
  return f;
}
function _hq434IncompleteTxt(rev) {
  return rev.truncated ? '本月流水太多没读完（只读了前两万笔，合计不完整）'
    : rev.overLimit ? '本月有单笔金额超限没读完（合计不完整）'
    : '本月月初流水已被账本滚动淘汰（只剩后半截，合计不完整）';
}
function _hq434StoresTxt(f) {
  if (f.storesTotal != null) {
    return '全国 ' + f.storesTotal + ' 家门店，有档案的 ' +
      f.storesListed + ' 家，有档案的营业中 ' + f.storesOpen + ' 家';
  }
  if (f.storesListed != null) {
    return '有档案的门店 ' + f.storesListed + ' 家，有档案的营业中 ' +
      f.storesOpen + ' 家，全国门店总数暂缺';
  }
  return '';
}
function hq434Report(role) {
  var meta = _hq434RoleOk(role) ? _hq434Roles[role] : null;
  var f = _hq434Facts();
  var base = { ok: false, role: role == null ? null : String(role),
    title: meta ? meta.title : '', name: meta ? _hq434LeadName(role) : '',
    dateTxt: _hq434Date(f.today),
    cashYuan: f.cashYuan, monthRevYuan: f.monthRevYuan,
    revCount: f.revCount, revIncomplete: f.revIncomplete,
    storesTotal: f.storesTotal, storesListed: f.storesListed,
    storesOpen: f.storesOpen, ordersYesterday: f.ordersYesterday,
    ratingAvg: f.ratingAvg, staffRoster: f.staffRoster,
    storeStaff: f.storeStaff, lowStock: f.lowStock,
    lines: [], missing: [], questions: [], answers: {},
    situation: '', command: meta ? meta.command : '' };
  if (!meta) {
    base.lines.push('总部里没这位负责人，先去财务、运营、人力那几间看看。');
    base.situation = '这位负责人的账暂缺，我先把账对清楚再跟您报数。';
    return base;
  }
  base.ok = true;
  var lines = [], missing = [];
  var revLine = function () {
    if (f.monthRevYuan != null) {
      return '本月各店堂食营收流水 ' + _hq434Money(f.monthRevYuan) +
        '（' + f.revCount + ' 笔进账，退款已经冲减' +
        (f.revIncomplete ? '；流水没读完、合计不完整，不冒充全月合计' : '') +
        '）。';
    }
    return f.revMissingWhy === '总账流水'
      ? '本月堂食营收流水暂缺：总账流水还没对上，我不敢报数。'
      : '本月堂食营收流水暂缺：总账里还没记到各店本月的堂食营收' +
        (f.revIncomplete ? '，读到的部分也没读完，不敢说全月没有' : '') + '。';
  };
  if (role === 'fin') {
    if (f.cashYuan != null) {
      lines.push('账上现金 ' + _hq434Money(f.cashYuan) + '。');
    } else {
      missing.push('账上现金');
      lines.push('账上现金暂缺：现金账还没对上，我不敢报数。');
    }
    lines.push(revLine());
    if (f.revMissingWhy) missing.push(f.revMissingWhy);
    if (f.storesTotal != null || f.storesListed != null) {
      lines.push(_hq434StoresTxt(f) + '。');
      if (f.storesTotal == null) missing.push('全国门店总数');
    } else {
      missing.push('门店名单');
      lines.push('门店名单暂缺：门店的账还没对上。');
    }
    base.questions = [
      { key: 'cash', label: '账上现金够周转吗？' },
      { key: 'rev', label: '本月营收怎么样？' },
      { key: 'stores', label: '门店的账对得上吗？' },
    ];
    base.answers.cash = f.cashYuan != null
      ? '账上现金 ' + _hq434Money(f.cashYuan) +
        (f.cashYuan < 0
          ? '，已经是负数，得先把回款和付款排个先后，别让账上断了气。'
          : '，我盯着回款和付款的节奏，付款别都挤在一处。')
      : '账上现金暂缺，现金账还没对上，我先把账对清楚再跟您报数。';
    base.answers.rev = revLine();
    base.answers.stores = (f.storesTotal != null || f.storesListed != null)
      ? _hq434StoresTxt(f) + '，各店的账照这个名单对，' +
        (f.storesTotal == null
          ? '全国总数还没对上，我回头补齐。' : '对不上的我逐家追。')
      : '门店名单暂缺，门店的账还没对上，我先把名单对清楚再跟您报数。';
    base.situation = (f.cashYuan == null || f.monthRevYuan == null)
      ? '眼下最要紧的是把账对清楚：有几处账暂缺，我对细了再跟您报数，不拿估的数糊弄。'
      : f.revIncomplete
        ? '眼下最要紧的是本月流水没读完、合计不完整，我先把流水补齐再报全月数。'
        : f.cashYuan < 0
          ? '眼下最要紧的是账上现金已经是负数，我先把回款和付款排个先后。'
          : '账上现金 ' + _hq434Money(f.cashYuan) + '，本月堂食营收流水 ' +
            _hq434Money(f.monthRevYuan) + '，我盯着回款和付款，有事第一时间报。';
  } else if (role === 'ops') {
    if (f.storesTotal != null || f.storesListed != null) {
      lines.push(_hq434StoresTxt(f) + '。');
      if (f.storesTotal == null) missing.push('全国门店总数');
    } else {
      missing.push('门店名单');
      lines.push('门店名单暂缺：门店的账还没对上。');
    }
    if (f.ordersYesterday != null) {
      lines.push('昨日有档案的店一共做了 ' + f.ordersYesterday +
        ' 单（' + f.ordersStores + ' 家店报了单量）。');
    } else {
      missing.push('昨日单量');
      lines.push('昨日单量暂缺：各店昨日单量还没报上来。');
    }
    if (f.ratingAvg != null) {
      lines.push('顾客评分均值 ' + f.ratingAvg + ' 分（' +
        f.ratingStores + ' 家店攒下了评分）。');
    } else {
      missing.push('顾客评分');
      lines.push('顾客评分暂缺：各店还没攒下评分。');
    }
    if (f.lowStock != null) {
      lines.push(f.lowStock > 0
        ? '集团仓里有 ' + f.lowStock + ' 样食材快见底，得赶紧补。'
        : '集团仓食材还够，眼下没有快见底的。');
    } else {
      missing.push('库存');
      lines.push('库存暂缺：集团仓的账还没对上。');
    }
    base.questions = [
      { key: 'stores', label: '门店开得怎么样？' },
      { key: 'orders', label: '昨日单量和客人评分？' },
      { key: 'stock', label: '库存跟得上吗？' },
    ];
    base.answers.stores = (f.storesTotal != null || f.storesListed != null)
      ? _hq434StoresTxt(f) + '，我盯着营业中的店，高峰出餐和客人反馈逐店看。'
      : '门店名单暂缺，门店的账还没对上，我先把名单对清楚再跟您报数。';
    base.answers.orders =
      (f.ordersYesterday != null
        ? '昨日有档案的店一共 ' + f.ordersYesterday + ' 单（' +
          f.ordersStores + ' 家店报了单量）'
        : '昨日单量暂缺，各店还没报上来') +
      (f.ratingAvg != null
        ? '，顾客评分均值 ' + f.ratingAvg + ' 分（' +
          f.ratingStores + ' 家店攒下了评分）' +
          (f.ratingAvg >= 4.5 ? '，客人大多吃得满意。'
            : f.ratingAvg >= 4 ? '，大体满意，还有能往上提的地方。'
            : '，客人意见不少，得盯紧出品和服务。')
        : '，顾客评分暂缺，还没攒下评分。');
    base.answers.stock = f.lowStock != null
      ? (f.lowStock > 0
        ? '集团仓有 ' + f.lowStock + ' 样食材快见底，补货得赶在断供前头，我已经在催了。'
        : '集团仓食材还够，眼下没有快见底的，照常盯着补货节奏。')
      : '库存暂缺，集团仓的账还没对上，我先把仓里的数对清楚再跟您报。';
    base.situation = f.storesListed == null
      ? '眼下最要紧的是把门店名单对清楚：门店的账暂缺，我对细了再跟您报数。'
      : f.lowStock > 0
        ? '眼下最要紧的是集团仓有 ' + f.lowStock + ' 样食材快见底，补货得赶在断供前头。'
        : f.ratingAvg != null && f.ratingAvg < 4
          ? '眼下最要紧的是顾客评分均值只有 ' + f.ratingAvg + ' 分，我先把各店出品和服务盯紧。'
          : f.ordersYesterday == null
            ? '眼下最要紧的是昨日单量暂缺，我催各店把单量报上来再跟您报数。'
            : '各店照常转着，昨日有档案的店一共 ' + f.ordersYesterday +
              ' 单（有档案的店），我盯着高峰出餐和客人反馈，有事第一时间报。';
  } else {
    if (f.staffRoster != null) {
      lines.push('员工名册在职 ' + f.staffRoster + ' 人。');
    } else {
      missing.push('员工名册');
      lines.push('员工名册暂缺：名册还没对上，我不敢报人数。');
    }
    if (f.storeStaff != null) {
      lines.push('门店名单记的店员一共 ' + f.storeStaff + ' 人（' +
        f.storeStaffStores + ' 家店报了人数' +
        (f.storesOpen ? '，营业中 ' + f.storesOpen + ' 家店' : '') + '）。');
    } else {
      missing.push('门店店员人数');
      lines.push('门店店员人数暂缺：名单上没记各店几个人。');
    }
    if (f.storesTotal != null || f.storesListed != null) {
      lines.push(_hq434StoresTxt(f) + '。');
      if (f.storesTotal == null) missing.push('全国门店总数');
    } else {
      missing.push('门店名单');
      lines.push('门店名单暂缺：门店的账还没对上。');
    }
    var avgStaff = (f.storeStaff != null && f.storeStaffStores)
      ? Math.round(f.storeStaff / f.storeStaffStores * 10) / 10 : null;
    base.questions = [
      { key: 'roster', label: '现在多少人？' },
      { key: 'storeStaff', label: '门店人手够不够？' },
      { key: 'hire', label: '招人要紧吗？' },
    ];
    base.answers.roster = f.staffRoster != null
      ? '员工名册在职 ' + f.staffRoster + ' 人' +
        (f.storeStaff != null
          ? '，门店名单记的店员 ' + f.storeStaff + ' 人，两边照名单对。'
          : '，门店店员人数暂缺，我回头把各店人数收齐。')
      : '员工名册暂缺，名册还没对上，我先把名册对清楚再跟您报人数。';
    base.answers.storeStaff = f.storeStaff != null
      ? '门店名单记的店员 ' + f.storeStaff + ' 人' +
        (avgStaff != null
          ? '，报了人数的店平均每家约 ' + avgStaff + ' 人' +
            (avgStaff < 8
              ? '，有些店人手偏紧，高峰容易排队，我排个先后补人。'
              : '，照眼下的量大体转得开，缺人的店我单独盯。')
          : '，报人数的店数还没对上，平均数先不报。')
      : '门店店员人数暂缺，名单上没记，我回头把各店人数收齐再跟您报。';
    base.answers.hire = (f.staffRoster == null && f.storeStaff == null)
      ? '名册和门店人数都暂缺，我先把人数对清楚，再跟您说招人排在哪儿。'
      : avgStaff != null && avgStaff < 8
        ? '要紧：报了人数的店平均每家约 ' + avgStaff +
          ' 人，有些店人手偏紧，我把缺人的店排个先后，先补最紧的。'
        : avgStaff == null
          ? '先把各店人数收齐，平均数出来了再跟您说招人排在哪儿。'
          : '眼下不算最要紧：人手大体转得开，我盯着缺人的店和离职的动静，有变化第一时间报。';
    base.situation = (f.staffRoster == null && f.storeStaff == null)
      ? '眼下最要紧的是把人数对清楚：名册和门店人数都暂缺，我对细了再跟您报数。'
      : avgStaff != null && avgStaff < 8
        ? '眼下最要紧的是有些店人手偏紧，报了人数的店平均每家约 ' +
          avgStaff + ' 人，我把缺人的店排个先后。'
        : '人手照常转着' +
          (f.staffRoster != null ? '，名册在职 ' + f.staffRoster + ' 人' : '') +
          '，我盯着缺人的店和离职的动静，有事第一时间报。';
  }
  base.lines = lines;
  base.missing = missing;
  return base;
}

/* ---------- 交代一句：只记 log，不扣钱不动经营账 ---------- */
function _hq434CleanLog(raw) {
  var today = _hq434Day();
  var out = [];
  if (!Array.isArray(raw)) return out;
  for (var i = 0; i < raw.length && out.length < _hq434Params.logCap; i++) {
    var e = raw[i];
    if (!_hq434IsObj(e) || !_hq434RoleOk(e.role)) continue;
    var day = _hq434ReadNum(e.day, 1, 100000);
    if (day == null || Math.floor(day) > today) continue;
    var text = String(e.text || '').trim().slice(0, 80);
    if (!text || /[<>]/.test(text)) continue;
    out.push({ day: Math.floor(day), role: String(e.role), text: text });
  }
  return out;
}
function _hq434Ensure() {
  var st = _hq434State();
  if (!st) return null;
  if (!_hq434IsObj(st.cross)) st.cross = {};
  if (!_hq434IsObj(st.cross.hq434)) st.cross.hq434 = { v: 1, log: [] };
  st.cross.hq434 = { v: 1, log: _hq434CleanLog(st.cross.hq434.log) };
  return st.cross.hq434;
}
function hq434LogCommand(role, text) {
  var clean = String(text == null ? '' : text).trim().slice(0, 80);
  if (!clean || /[<>]/.test(clean)) {
    return { ok: false, msg: '这句话没说清，先想好再交代。' };
  }
  if (!_hq434RoleOk(role)) {
    return { ok: false, msg: '总部里没这位负责人，这句话先不记。' };
  }
  var box = _hq434Ensure();
  if (!box) return { ok: false, msg: '账还没对上，这句话先不记。' };
  var entry = { day: _hq434Day(), role: String(role), text: clean };
  box.log.unshift(entry);
  if (box.log.length > _hq434Params.logCap) box.log.length = _hq434Params.logCap;
  return { ok: true, entry: entry,
    msg: '记下了：' + clean + '。我盯着办，办成什么样后续再跟您报。' };
}
/* 读档：以存档为准覆盖，旧档无键清残留（防串档）。 */
function hq434Restore(saved) {
  try {
    var st = _hq434State();
    if (!st || !_hq434IsObj(st.cross)) return;
    if (saved === undefined || saved === null || !_hq434IsObj(saved)) {
      delete st.cross.hq434;
      return;
    }
    st.cross.hq434 = { v: 1, log: _hq434CleanLog(saved.log) };
  } catch (e) {}
}

/* ---------- 总部卡：走进总部看看 ---------- */
function hq434CardHTML() {
  var f = _hq434Facts();
  var btnStyle = 'min-height:44px;padding:10px 16px;border-radius:10px;cursor:pointer;';
  var summary = [];
  summary.push(f.storesTotal != null
    ? '全国 ' + f.storesTotal + ' 家门店'
    : f.storesListed != null
      ? '有档案门店 ' + f.storesListed + ' 家，全国总数暂缺'
      : '门店数暂缺');
  summary.push(f.cashYuan != null
    ? '账上现金 ' + _hq434Money(f.cashYuan) : '账上现金暂缺');
  var html = '<div class="hq434-card"><h4>走进总部看看</h4>';
  html += '<div style="opacity:.85;font-size:12px">推门进去，在大堂和各间办公室走走，和财务、运营、人力当面聊聊。</div>';
  html += '<div style="font-weight:600;margin-top:8px">' +
    _hq434Esc(summary.join(' · ')) + '</div>';
  html += '<div data-hq434-msg style="font-size:12px;margin:4px 0"></div>';
  html += '<button type="button" data-hq434-enter="hq" style="' +
    btnStyle + 'margin-top:6px">走进总部看看</button>';
  return html + '</div>';
}
function hq434Mount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<div id="hq434Box">' + hq434CardHTML() + '</div>';
  el.appendChild(card);
  card.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest
      ? ev.target.closest('[data-hq434-enter]') : null;
    if (!t) return;
    var r = hq434Open();
    if (r && !r.ok) {
      var msgEl = card.querySelector('[data-hq434-msg]');
      if (msgEl) msgEl.textContent = r.msg || '总部眼下进不去。';
      if (typeof toast === 'function') toast(r.msg || '总部眼下进不去');
    }
  });
  return true;
}

/* ---------- 进总部全屏场景 ---------- */
function _hq434MapView() {
  var view = null;
  try {
    var m = (typeof CITYREAL !== 'undefined' && CITYREAL && CITYREAL._map)
      ? CITYREAL._map() : null;
    var c = m && m.getCenter ? m.getCenter() : null;
    view = { center: c ? [c.lng, c.lat] : null,
      zoom: m && m.getZoom ? m.getZoom() : null,
      selected: { kind: 'hq', id: 'hq' } };
  } catch (e) {}
  return view;
}
function hq434Open() {
  if (typeof document === 'undefined' || !document.body) {
    return { ok: false, msg: '眼下打不开总部的门，先回地图上看看。' };
  }
  if (_hq434Session) {
    return { ok: false, msg: '你已经在总部里了，先出来回到地图，再进来看看。' };
  }
  var mapView = _hq434MapView();
  var entered = false;
  try {
    if (typeof scene3d346Enter === 'function') {
      var inside = typeof scene3d346Inside === 'function'
        ? scene3d346Inside() : null;
      if (inside && inside.kind === 'hq' &&
          String(inside.id) === 'hq') {
        entered = true; /* 已经记过进门原位，不重复记 */
      } else {
        var r = scene3d346Enter('hq', 'hq', mapView);
        if (!r || !r.ok) {
          return { ok: false, msg: (r && r.msg) || '总部眼下进不去，先回地图上看看。' };
        }
        entered = true;
      }
    }
  } catch (e) {
    return { ok: false, msg: '进门时没记下地图原处，先不进总部，免得出来找不回原位。' };
  }
  var layout = hq434Layout();
  var overlay = document.createElement('div');
  overlay.setAttribute('data-hq434-overlay', '1');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;' +
    'background:#efe9db;color:#2b2118;font-family:inherit;overflow:hidden';
  var btnStyle = 'min-height:44px;padding:10px 16px;border-radius:10px;' +
    'cursor:pointer;border:1px solid rgba(43,33,24,.35);' +
    'background:rgba(255,252,245,.92);color:#2b2118;font-size:14px';
  overlay.innerHTML =
    '<canvas data-hq434-canvas style="position:absolute;inset:0;' +
      'width:100%;height:100%;display:block;touch-action:none"></canvas>' +
    '<div style="position:absolute;top:0;left:0;right:0;display:flex;' +
      'align-items:center;gap:12px;padding:12px 16px;pointer-events:none">' +
      '<div style="flex:1;min-width:0;background:rgba(255,252,245,.88);' +
        'border-radius:12px;padding:8px 14px">' +
        '<div style="font-weight:700;font-size:17px">行无疆总部</div>' +
        '<div style="opacity:.75;font-size:12px">' +
          _hq434Esc(_hq434Date(_hq434Day())) +
          ' · 财务、运营、人力都在</div></div>' +
      '<button type="button" data-hq434-exit style="' + btnStyle +
        ';pointer-events:auto">回到地图</button></div>' +
    '<div data-hq434-prompt style="position:absolute;left:50%;bottom:76px;' +
      'transform:translateX(-50%);background:rgba(43,33,24,.88);color:#fff8ec;' +
      'border-radius:999px;padding:10px 18px;font-size:14px;display:none"></div>' +
    '<div style="position:absolute;left:0;right:0;bottom:0;padding:10px 16px;' +
      'text-align:center;font-size:13px;background:rgba(255,252,245,.85)">' +
      'W A S D 或方向键走动，拖动画面转身，走近负责人按 E 聊聊，Esc 回到地图</div>' +
    '<div data-hq434-talk style="position:absolute;right:16px;bottom:64px;' +
      'width:min(420px,calc(100vw - 32px));max-height:calc(100vh - 150px);' +
      'overflow:auto;background:rgba(255,252,245,.97);border-radius:16px;' +
      'padding:16px;box-shadow:0 12px 40px rgba(43,33,24,.28);display:none"></div>';
  document.body.appendChild(overlay);
  var canvas = overlay.querySelector('[data-hq434-canvas]');
  var promptEl = overlay.querySelector('[data-hq434-prompt]');
  var talkEl = overlay.querySelector('[data-hq434-talk]');
  var sess = {
    overlay: overlay, canvas: canvas, layout: layout,
    entered: entered, mapView: mapView,
    player: { x: layout.start.x, y: layout.start.y }, yaw: 0,
    keys: {}, talkOpen: false, talkRole: null, raf: 0, lastTs: 0, t0: 0,
    drag: null,
  };
  _hq434Session = sess;
  var talkNpcs = layout.npcs.filter(function (n) { return n.talk; });
  talkNpcs.forEach(function (n) { n.name = _hq434LeadName(n.role); });
  function nearestTalk() {
    var best = null, bestD = Infinity;
    talkNpcs.forEach(function (n) {
      var d = Math.hypot(sess.player.x - n.x, sess.player.y - n.y);
      if (d < bestD) { bestD = d; best = n; }
    });
    return bestD <= _hq434Params.talkR ? best : null;
  }
  function talkHTML(answer) {
    var rep = hq434Report(sess.talkRole);
    var opt = function (key, label) {
      return '<button type="button" data-hq434-ask="' + key + '" style="' +
        btnStyle + ';display:block;width:100%;text-align:left;margin-top:8px">' +
        _hq434Esc(label) + '</button>';
    };
    return '<div style="font-weight:700;font-size:16px">' +
      _hq434Esc(rep.name) +
      (rep.name !== rep.title ? ' · ' + _hq434Esc(rep.title) : '') + '</div>' +
      '<div style="opacity:.75;font-size:12px;margin-bottom:8px">行无疆总部 · ' +
      _hq434Esc(rep.dateTxt) + '</div>' +
      rep.lines.map(function (t) {
        return '<div style="font-size:14px;line-height:1.55;margin:4px 0">' +
          _hq434Esc(t) + '</div>';
      }).join('') +
      '<div style="font-size:14px;line-height:1.55;margin:8px 0;' +
        'background:rgba(180,85,45,.1);border-radius:10px;padding:8px 10px">' +
        _hq434Esc(rep.situation) + '</div>' +
      (answer
        ? '<div style="font-size:14px;line-height:1.55;margin:8px 0">' +
          _hq434Esc(answer) + '</div>' : '') +
      rep.questions.map(function (q) { return opt(q.key, q.label); }).join('') +
      opt('command', rep.command) +
      '<div style="opacity:.7;font-size:12px;margin-top:6px">' +
        '我记下了，办得怎么样回头跟您报。</div>' +
      opt('close', '先聊到这儿');
  }
  function openTalk(npc) {
    sess.talkOpen = true;
    sess.talkRole = npc.role;
    sess.keys = {};
    talkEl.innerHTML = talkHTML('');
    talkEl.style.display = 'block';
    promptEl.style.display = 'none';
  }
  function closeTalk() {
    sess.talkOpen = false;
    sess.talkRole = null;
    talkEl.style.display = 'none';
  }
  sess.openTalk = openTalk;
  sess.closeTalk = closeTalk;
  talkEl.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest
      ? ev.target.closest('[data-hq434-ask]') : null;
    if (!t) return;
    var ask = t.getAttribute('data-hq434-ask');
    if (ask === 'close') { closeTalk(); return; }
    if (ask === 'command') {
      var rep = hq434Report(sess.talkRole);
      var r = hq434LogCommand(sess.talkRole, rep.command);
      talkEl.innerHTML = talkHTML(r.msg);
      return;
    }
    var rep2 = hq434Report(sess.talkRole);
    talkEl.innerHTML = talkHTML(rep2.answers[ask] || '');
  });
  overlay.querySelector('[data-hq434-exit]')
    .addEventListener('click', function () { hq434Close(); });

  sess.onKeyDown = function (ev) {
    var tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var code = ev.code || '';
    if (code === 'Escape') {
      if (sess.talkOpen) closeTalk(); else hq434Close();
      return;
    }
    if ((code === 'KeyE' || ev.key === 'e' || ev.key === 'E') &&
        !sess.talkOpen) {
      var near = nearestTalk();
      if (near) { openTalk(near); return; }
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
    if (_hq434Session !== sess) return;
    if (!sess.t0) sess.t0 = ts;
    var dt = sess.lastTs ? Math.min(0.05, (ts - sess.lastTs) / 1000) : 0;
    sess.lastTs = ts;
    if (!sess.talkOpen && dt > 0) {
      sess.player = hq434Move(sess.player, sess.keys, sess.yaw, dt,
        _hq434Params.room, layout.obstacles);
    }
    var near = sess.talkOpen ? null : nearestTalk();
    if (near) {
      promptEl.textContent = '按 E 和' + _hq434Roles[near.role].title + '聊聊';
      promptEl.style.display = 'block';
    } else {
      promptEl.style.display = 'none';
    }
    _hq434Draw(sess, (ts - sess.t0) / 1000);
    sess.raf = requestAnimationFrame(frame);
  }
  sess.raf = requestAnimationFrame(frame);
  return { ok: true, msg: '进了行无疆总部，出来时回到地图原处。' };
}
function hq434Close() {
  var sess = _hq434Session;
  if (!sess) return false;
  _hq434Session = null;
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

/* ---------- 画总部一层：俯视斜视角，画面照朝向转 ---------- */
function _hq434Draw(sess, t) {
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
  ctx.fillStyle = '#e6dcc6';
  ctx.fillRect(0, 0, w, h);
  var scale = Math.min(w / 34.5, h / 15);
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
  var room = _hq434Params.room;
  /* 各区域地面与名字 */
  sess.layout.zones.forEach(function (z) {
    rectPoly(z, z.color, 'rgba(138,111,77,.35)');
    var q = proj(z.x + z.w / 2, z.y + 0.75);
    ctx.fillStyle = 'rgba(43,33,24,.62)';
    ctx.font = '700 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(z.name, q.x, q.y);
  });
  /* 地砖 */
  ctx.strokeStyle = 'rgba(138,111,77,.18)';
  ctx.lineWidth = 1;
  for (var gx = 2; gx < room.maxX; gx += 2) {
    var a = proj(gx, room.minY), b = proj(gx, room.maxY);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (var gy = 2; gy < room.maxY; gy += 2) {
    var c = proj(room.minX, gy), d = proj(room.maxX, gy);
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
  }
  rectPoly(sess.layout.door, '#b4552d', '#8a3d1e');
  /* 外墙：四边加厚一圈 */
  ctx.strokeStyle = '#8a6f4d';
  ctx.lineWidth = Math.max(6, scale * 0.28);
  var corners = [proj(0, 0), proj(32, 0), proj(32, 20), proj(0, 20)];
  ctx.beginPath();
  corners.forEach(function (q, i) {
    if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
  });
  ctx.closePath();
  ctx.stroke();
  /* 桌椅墙面与人物（远的先画） */
  var drawables = sess.layout.obstacles.map(function (ob) {
    return { kind: 'ob', ob: ob, up: proj(ob.x + ob.w / 2, ob.y + ob.h / 2).up };
  });
  sess.layout.npcs.forEach(function (npc, i) {
    var pos = _hq434NpcPos(npc, t, i);
    drawables.push({ kind: 'npc', npc: npc, pos: pos,
      up: proj(pos.x, pos.y).up });
  });
  drawables.push({ kind: 'player', pos: p, up: 0 });
  drawables.sort(function (a, b) { return b.up - a.up; });
  drawables.forEach(function (item) {
    if (item.kind === 'ob') _hq434DrawObstacle(ctx, proj, scale, item.ob);
    else if (item.kind === 'npc') {
      _hq434DrawPerson(ctx, proj, scale, item.pos, item.npc.color,
        item.npc.name, false, t);
    } else {
      _hq434DrawPerson(ctx, proj, scale, item.pos, '#1f7a6d', '你', true, t);
    }
  });
}
function _hq434NpcPos(npc, t, i) {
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
function _hq434DrawObstacle(ctx, proj, scale, ob) {
  var fills = { desk: '#e8dcc4', table: '#c9a86a', counter: '#a9743f',
    shelf: '#7d9c8c', sofa: '#7a9cc4', plant: '#5b8c5a', wall: '#b8a888' };
  var fill = fills[ob.kind] || '#e8dcc4';
  var edge = ob.kind === 'wall' ? '#8a6f4d' : '#8a6f4d';
  /* 桌面/台面抬高一点，带个侧面，看着有厚薄；墙抬得更高 */
  var lift = scale * (ob.kind === 'wall' ? 0.85 : 0.32);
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
  ctx.strokeStyle = edge; ctx.lineWidth = ob.kind === 'wall' ? 1 : 2; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(top[3].x, top[3].y); ctx.lineTo(top[2].x, top[2].y);
  ctx.lineTo(base[2].x, base[2].y); ctx.lineTo(base[3].x, base[3].y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(93,74,51,.35)'; ctx.fill();
  if (ob.kind === 'desk' || ob.kind === 'table') {
    [[ob.x + 0.5, ob.y - 0.45], [ob.x + ob.w - 0.5, ob.y - 0.45],
     [ob.x + 0.5, ob.y + ob.h + 0.45], [ob.x + ob.w - 0.5, ob.y + ob.h + 0.45]
    ].forEach(function (ch) {
      var q = proj(ch[0], ch[1]);
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, scale * 0.26, scale * 0.17, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#a8843f'; ctx.fill();
      ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 1; ctx.stroke();
    });
  }
  if (ob.label) {
    var mid = proj(ob.x + ob.w / 2, ob.y + ob.h / 2);
    ctx.fillStyle = '#fff8ec';
    ctx.font = '600 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ob.label, mid.x, mid.y - lift + 4);
  }
}
function _hq434DrawPerson(ctx, proj, scale, pos, color, name, isPlayer, t) {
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
