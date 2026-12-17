/* ================= 这场天气怎么传到店里（sandbox/causal362.js）v3.62 =================
 * 因果第二链，接着 v3.60 食材那条链往下走：这一回摆的
 * 是天气。一座城下暴雨，老板平日只看见最后多花的那笔
 * 钱，中间隔着路上堵不堵、客人还出不出门、堂食和外卖
 * 怎么挪、这家店的单和成本怎么变。本卡把五步摆清：
 * 源头天气 → 传到路上 → 传到客人 → 落到这家店的账 →
 * 你能插手。只摆这一条链，其余逐版轮动，不假装做完。
 *
 * 读数从哪来（只读现账，不另造一本、不另造系数）：
 *   - 天气只认城里现成的那本账（DynCity）：哪座城哪天
 *     什么天气、多少度、到店和外卖各动几成、路上多堵、
 *     外卖预计用时几倍、骑手快慢、这座城几家店合计约
 *     多花多少、提前安排能少花几成，全从那本账原样读，
 *     本卡不改它一个字、不另定一套天气说法。天气按整
 *     座城算，同城各商圈同一天同一种天气；认不出的城
 *     明说暂缺，不拿别座城的天气冒充。
 *   - 区域差异照实摆：暴雨只落在下雨的那座城，没下雨
 *     的城路上、客人和损耗都按它自己的天气算，不跟着
 *     一起变。唯一跨城的一截是现账里本来就有的相对差
 *     （别城暴雨、这座城晴天，这家店来客相对多一截），
 *     卡上明说，不藏着。
 *   - 这家店的单读配送时效现账（delivery342View，在场
 *     才读）：外卖占几成、约多少单、平均送达几分钟、
 *     超时几单、预计赔多少。读不到就明说暂缺，不编单
 *     量。营收、今日来客读门店现账。
 *   - 拆出来的钱全是现账数字的加减乘除：这家店约摊多
 *     少 = 这座城合计多花 × 这家店营收占本城几家店营
 *     收的份额；占一天营收几成同理。只拆给老板看，真
 *     正扣钱只在天气结账那一次扣（食材损耗、临时用工、
 *     超时退款都在那一笔里），超时预计赔付已经含在里
 *     面，本卡不另加一遍，同一笔钱不算两遍。还没到结
 *     账那天就一分钱没动；已经结了的，卡上照结账的数
 *     回看多花多少、提前安排省下多少，不另结一笔。
 *
 * 老板亲手干预经现成的天气安排出口（DynCity.wxRespond，
 * 给骑手加补贴 / 提前备货 / 调整营业安排三项）：点下去
 * 钱真从公司现金出、按全公司在营门店数算（卡上明说），
 * 少花的成数和骑手提速都按现账走，本卡自己不扣钱、不
 * 改价。只能安排今天或明天、且这家店所在城那天真是要
 * 提前安排的天气；天气平稳就只预警和回看，不造假扣款
 * 的按钮。办成后本卡记一笔追踪台账：哪天插的手、哪座
 * 城什么天气、安排了什么、花了多少、哪天回看结果。
 * 拒绝零副作用（本卡台账与现金而言）：假店、没认出的
 * 安排、那天天气不严重、日子已过或太远、已经安排过、
 * 那天账已结、现金不够，一律整笔不动，台账不记。
 *
 * 状态挂 GAME.state.cross.causal362（随全量克隆进存档，
 * 存档格式仍为 1），懒种子：只看卡、选店、翻看别的
 * 日子都不落键，第一次真安排办成才落键；旧档没有这一
 * 格照常打开，开局零变化。看卡时天气账那边顺手补的懒
 * 种子和记住的城市，本卡看完原样放回，只看一眼不改
 * 账。读档清洗只认白名单字段，原型键和多余格子写不进
 * 来，未来的日子收回。文案只写游戏世界的事，日期一律
 * 年月日，按钮不小于 44px，涨跌与结果带字带形不只靠
 * 颜色，卡面深玻璃、暖象牙、墨绿、黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 dyncity.js 之后（天气、路上、安
 *     排出口读得到），store-delivery-ops.js 之后更好
 *     （外卖单量读得到），任一不在场也守卫降级、明说
 *     暂缺且不许干预。
 *   - 界面：城市页、单店详情或总部总览挨着天气卡挂
 *     causal362Mount(el, 店id) 一行（自带选店、五步追
 *     踪、明日预警、三项安排与结果回看，第三个参数可
 *     给整页重画回调）；或摆 causal362CardHTML(店id)
 *     后 causal362Bind(box, 重画函数) 绑按钮。只读数据
 *     调 causal362View(店id, { day })，day 不给看今天，
 *     给了翻看那一天（过去回看、将来预看）；干预调
 *     causal362Respond(店id, 'rider'|'stock'|'hours',
 *     { forDay })，forDay 不给就按明天（明天平稳而今
 *     天严重时按今天）办。
 *   - 日界：不需要。结账与消息仍走天气账自己的日推进，
 *     本卡回看时按日子读结账结果现算，不靠日推进扣钱。
 *   - 读档后调 causal362Restore(存档里的
 *     cross.causal362，旧档传 undefined 清残留）。
 * 函数名查重：causal362 / _causal362 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _causal362Params = {
  entryCap: 60,     /* 追踪台账留最近这么多笔 */
  roadHour: 12,     /* 路上那一步按午市看，店里最忙的时段 */
};
var _causal362SelStore = null;  /* 卡上点选的门店，只存页面变量 */
var _causal362Msg = '';

/* ---------- 小工具 ---------- */
function _causal362Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _causal362Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _causal362Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _causal362Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _causal362Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _causal362Pct(factor) {
  var d = Math.round(((+factor || 1) - 1) * 100);
  return d > 0 ? '约 +' + d + '%' : d < 0 ? '约 ' + d + '%' : '约没变';
}
function _causal362DocNo362(seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return 'TQ-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _causal362Ymd362(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，台账记录不会因为序号太长被清洗丢掉。 */
function _causal362NextSeq362(st0) {
  var seq = (st0 ? st0.seq : 0) + 1;
  if (isFinite(seq) && seq >= 1 && seq <= 999999999) return seq;
  var used = Object.create(null);
  (st0 && Array.isArray(st0.entries) ? st0.entries : []).forEach(function (e) {
    var mm = e && /-(\d{3,9})$/.exec(String(e.docNo || ''));
    if (mm) used[+mm[1]] = true;
  });
  seq = 1;
  while (used[seq]) seq++;
  return seq;
}
function _causal362BadId362(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _causal362HasState362() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.causal362 &&
      typeof GAME.state.cross.causal362 === 'object' &&
      !Array.isArray(GAME.state.cross.causal362));
  } catch (e) { return false; }
}
function _causal362Blank362(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
/* 坏档清洗（v3.77 与 v3.73 模板统一）：只认白名单字段，未来的日子收回今天，安排的
 * 日子只认插手当天或次日，回看日收在安排后一天，原型键
 * 和多余格子一律丢掉。清洗的是副本，原账一个字不动。 */
function _causal362Clean362(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _causal362Day();
  var entries = [];
  /* 全量筛：整本扫完、验真排序后才去重截断，前面堆多少
   * 假记录也挤不掉真记录。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '');
    var docM = /^TQ-(\d{8})-(\d{3,9})$/.exec(docNo);
    if (!docM) return;
    if (o.kind !== 'respond') return;
    if (['rider', 'stock', 'hours'].indexOf(o.action) < 0) return;
    if (['storm', 'fog', 'snow', 'heat', 'cold'].indexOf(o.weather) < 0) return;
    if (_causal362BadId362(o.storeId)) return;
    if (!(typeof o.storeId === 'number' && isFinite(o.storeId)) &&
        !(typeof o.storeId === 'string' && o.storeId.length <= 64)) return;
    var cost = Math.round(_causal362Num(o.cost, 1, 10000000, 0));
    if (!(cost > 0)) return;
    var day = Math.min(today, Math.round(_causal362Num(o.day, 0, 100000, 0)));
    if (!(day >= 1) || docM[1] !== _causal362Ymd362(day)) return;
    var forDay = Math.min(day + 1,
      Math.max(day, Math.round(_causal362Num(o.forDay, day, day + 1, day))));
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: 'respond',
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      city: String(o.city || '').slice(0, 12),
      action: o.action,
      actionName: String(o.actionName || '').slice(0, 20),
      cost: cost,
      stores: Math.round(_causal362Num(o.stores, 1, 10000, 1)),
      weather: o.weather,
      weatherName: String(o.weatherName || '').slice(0, 8),
      day: day, forDay: forDay, reviewDay: forDay + 1,
      basis: String(o.basis || '').slice(0, 300),
    });
  });
  var seqOf = function (o) {
    var mm = /-(\d{3,9})$/.exec(o.docNo);
    return mm ? +mm[1] : 0;
  };
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return seqOf(b) - seqOf(a);
  });
  /* 验真排序之后才去重：同单号只留排在最前那笔，假记录
   * 先占位也劫持不了后面那笔真记录。 */
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  if (entries.length > _causal362Params.entryCap) {
    entries = entries.slice(0, _causal362Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    seqSeen = Math.max(seqSeen, seqOf(o));
  });
  return {
    v: 1,
    /* 序号封顶九位：存档里塞再大的数也撑不爆下一张单号。 */
    seq: Math.min(999999999, Math.max(seqSeen,
      Math.round(_causal362Num(st.seq, 0, 999999999, entries.length)))),
    engagedDay: Math.min(today,
      Math.round(_causal362Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _causal362Peek362() {
  if (!_causal362HasState362()) return null;
  try {
    return _causal362Clean362(
      JSON.parse(JSON.stringify(GAME.state.cross.causal362)));
  } catch (e) { return null; }
}
function _causal362Ensure362() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_causal362HasState362()) {
    GAME.state.cross.causal362 = _causal362Blank362(_causal362Day());
  }
  /* 记账时要真写进存档那一格，先清洗一遍再往里记。 */
  var clean = _causal362Peek362();
  if (clean) GAME.state.cross.causal362 = clean;
  return GAME.state.cross.causal362;
}
/* 读档后以存档为准：传存档里的 causal362，旧档传
 * undefined 删掉残留，不串档。 */
function causal362Restore(saved) {
  if (arguments.length === 0) return _causal362Peek362();
  _causal362Msg = '';
  _causal362SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.causal362 =
      _causal362Clean362(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.causal362;
  }
  return _causal362Peek362();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _causal362Stores362() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_causal362BadId362(s.id); }) : [];
  } catch (e) { return []; }
}
function _causal362Store362(storeId) {
  var hit = null;
  _causal362Stores362().forEach(function (s) {
    if (String(s.id) === String(storeId)) hit = s;
  });
  return hit;
}
function _causal362Open362(store) {
  return !!store && store.status !== '停业整顿' && store.status !== '已关闭';
}
function _causal362Dyn362() {
  try {
    return (typeof DynCity !== 'undefined' && DynCity &&
      typeof DynCity.wxForecast === 'function' &&
      typeof DynCity.wxOpsFactors === 'function') ? DynCity : null;
  } catch (e) { return null; }
}
/* 天气账读数时会顺手补它自己的懒种子、记住看的是哪座
 * 城。只看卡不该改账：读之前把那一格原样记下，读完放
 * 回去。同步读数，中间没有别的事插进来，放回是安全的。
 * 真安排（causal362Respond）不走这里，钱和安排真落账。 */
function _causal362ReadOnly362(fn) {
  var state = null;
  try { state = (typeof GAME !== 'undefined' && GAME) ? GAME.state : null; }
  catch (e) { state = null; }
  if (!state || typeof state !== 'object') return fn();
  var hadEco = !!(state.eco && typeof state.eco === 'object' &&
    !Array.isArray(state.eco));
  var hadDyn = !!(hadEco && state.eco.dyn242 &&
    typeof state.eco.dyn242 === 'object' && !Array.isArray(state.eco.dyn242));
  var dynCopy = null;
  if (hadDyn) {
    try { dynCopy = JSON.stringify(state.eco.dyn242); } catch (e) { dynCopy = null; }
  }
  try {
    return fn();
  } finally {
    try {
      if (!hadEco) {
        delete state.eco;
      } else if (!hadDyn) {
        delete state.eco.dyn242;
      } else if (dynCopy != null) {
        state.eco.dyn242 = JSON.parse(dynCopy);
      }
    } catch (e) {}
  }
}
/* 天气安排与结账的原账只读窥一眼：直接读存档那一格，
 * 不调会补懒种子的读法，只看不落键。 */
function _causal362WxLedger362() {
  try {
    var d = GAME.state.eco && GAME.state.eco.dyn242;
    return (d && typeof d === 'object' && !Array.isArray(d)) ? d : null;
  } catch (e) { return null; }
}
function _causal362Prep362(forDay) {
  var d = _causal362WxLedger362();
  var p = d && d.wxPrep && typeof d.wxPrep === 'object'
    ? d.wxPrep[String(forDay)] : null;
  if (!p || typeof p !== 'object' || Array.isArray(p)) {
    return { actions: {}, spent: 0 };
  }
  var actions = {};
  if (p.actions && typeof p.actions === 'object' && !Array.isArray(p.actions)) {
    ['rider', 'stock', 'hours'].forEach(function (k) {
      if (p.actions[k]) actions[k] = true;
    });
  }
  return { actions: actions,
    spent: Math.max(0, Math.round(_causal362Num(p.spent, 0, 10000000, 0))) };
}
function _causal362Settled362(day) {
  var d = _causal362WxLedger362();
  var rec = d && d.settled && typeof d.settled === 'object'
    ? d.settled[String(day)] : null;
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return null;
  var cities = (Array.isArray(rec.cities) ? rec.cities : [])
    .filter(function (c) { return c && typeof c === 'object'; })
    .map(function (c) {
      return { city: String(c.city || ''), weather: String(c.weather || ''),
        name: String(c.name || ''),
        baseLoss: Math.max(0, Math.round(_causal362Num(c.baseLoss, 0, 10000000, 0))) };
    });
  return {
    day: day,
    baseLoss: Math.max(0, Math.round(_causal362Num(rec.baseLoss, 0, 10000000, 0))),
    charged: Math.max(0, Math.round(_causal362Num(rec.charged, 0, 10000000, 0))),
    avoided: Math.max(0, Math.round(_causal362Num(rec.avoided, 0, 10000000, 0))),
    unpaid: Math.max(0, Math.round(_causal362Num(rec.unpaid, 0, 10000000, 0))),
    prepSpent: Math.max(0, Math.round(_causal362Num(rec.prepSpent, 0, 10000000, 0))),
    cities: cities,
  };
}
/* 一笔安排到今天的结果：那天的账结了就照结账的数回看
 * 多花多少、省下多少，只对照不另结钱；还没结就明说。 */
function _causal362Outcome362(entry, today) {
  var settled = _causal362Settled362(entry.forDay);
  var done = today >= entry.reviewDay;
  if (settled && settled.baseLoss > 0) {
    var mine = null;
    settled.cities.forEach(function (c) { if (c.city === entry.city) mine = c; });
    return { done: true, settled: settled,
      text: '✓ ' + _causal362Date(entry.forDay) + '那天的账结完了：' +
        (mine ? entry.city + mine.name + '几家店合计约多花 ' +
          _causal362Money(mine.baseLoss) + '，' : '') +
        '全公司那天一共扣了 ' + _causal362Money(settled.charged) +
        (settled.avoided > 0
          ? '，提前安排省下约 ' + _causal362Money(settled.avoided)
          : '，这次没省下') +
        (settled.unpaid > 0
          ? '，还有 ' + _causal362Money(settled.unpaid) + ' 现金不够没付清'
          : '') +
        '。只回看给你看，不另结一笔钱。' };
  }
  if (entry.forDay > today) {
    return { done: false, settled: null,
      text: '● 安排已经办好，' + _causal362Date(entry.forDay) +
        '那天' + entry.city + entry.weatherName + '，' +
        _causal362Date(entry.reviewDay) + '回来对结果。' };
  }
  return { done: done, settled: settled,
    text: '● ' + _causal362Date(entry.forDay) + '那天的账还没结到这张卡上，' +
      '结完了回来对多花了多少、省下了多少，先不编结果。' };
}

/* ---------- 追踪视图（只看不落键） ---------- */
function causal362View(storeId, opts) {
  opts = (typeof opts === 'number') ? { day: opts }
    : (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _causal362Day();
  var day = (opts.day != null && isFinite(+opts.day))
    ? Math.round(_causal362Num(opts.day, 1, 36500, today)) : today;
  var base = {
    known: false, day: day, dateTxt: _causal362Date(day),
    today: today, isToday: day === today,
    store: null,
    stores: _causal362Stores362().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店'),
        city: String(s.city || '') };
    }),
    weather: null, regions: [], chain: [],
    road: null, guests: null, impact: null,
    warning: null, actions: [],
    canRespond: false, respondForDay: null, respondDateTxt: '',
    whyNot: '', entries: [], missing: [], text: '',
  };
  var st = _causal362Peek362();
  if (st) {
    base.entries = st.entries.map(function (o) {
      var oc = _causal362Outcome362(o, today);
      return {
        docNo: o.docNo, storeId: o.storeId, storeName: o.storeName,
        city: o.city, action: o.action, actionName: o.actionName,
        cost: o.cost, stores: o.stores,
        weather: o.weather, weatherName: o.weatherName,
        day: o.day, dateTxt: _causal362Date(o.day),
        forDay: o.forDay, forDateTxt: _causal362Date(o.forDay),
        reviewDay: o.reviewDay, reviewTxt: _causal362Date(o.reviewDay),
        basis: o.basis, outcomeTxt: oc.text, outcomeDone: oc.done,
      };
    });
  }
  var wantStore = (storeId != null && storeId !== '')
    ? storeId : _causal362SelStore;
  var store = (wantStore != null && wantStore !== '')
    ? _causal362Store362(wantStore) : (_causal362Stores362()[0] || null);
  if (!store) {
    base.text = (wantStore != null && wantStore !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看这场天气怎么传到店里。'
      : '眼下还没有门店，等第一家店开起来再看天气怎么传到店里。';
    base.missing.push(base.text);
    base.whyNot = base.text;
    return base;
  }
  var revenue = (typeof store.revenue === 'number' && isFinite(store.revenue) &&
    store.revenue > 0) ? Math.round(store.revenue) : null;
  var todayCust = (typeof store.todayCust === 'number' && isFinite(store.todayCust) &&
    store.todayCust >= 0) ? Math.round(store.todayCust) : null;
  base.store = { id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''), revenue: revenue, todayCust: todayCust };
  var dyn = _causal362Dyn362();
  if (!dyn || typeof dyn.wxCityKey !== 'function' ||
      typeof dyn.wxCityLoss !== 'function') {
    base.text = base.store.name + '所在城的天气账暂缺，这场天气怎么传到店里先看不了。';
    base.missing.push('天气的账暂缺，先不编天气、不编多花多少；' +
      '天气账对上，这里就会把来龙去脉摆出来。');
    base.whyNot = '天气账暂缺，先不能提前安排。';
    return base;
  }
  var city = dyn.wxCityKey(store.city);
  if (!city) {
    base.text = base.store.name + '在' + (base.store.city || '没写明的城') +
      '，这座城的天气账暂缺，先不拿别座城的天气冒充。';
    base.missing.push('这座城的天气暂缺，这场天气怎么传到店里先看不了，也不编数。');
    base.whyNot = '这座城的天气暂缺，先不能提前安排。';
    return base;
  }
  /* 天气、路上、客人、账全在只读守卫里读完，读数都是
   * 抄出来的数，看完原账一个字不动。 */
  return _causal362ReadOnly362(function () {
    return _causal362Build362(base, store, city, dyn, day, today, revenue, todayCust);
  });
}
function _causal362Build362(base, store, city, dyn, day, today, revenue, todayCust) {
  var w = dyn.wxOfDay(day, { city: city });
  var ops = dyn.wxOpsFactors(w.weather);
  var parts = (typeof dyn.wxStoreParts === 'function')
    ? dyn.wxStoreParts(store, day) : null;
  var hour = _causal362Params.roadHour;
  var cong = dyn.congestionIndex({ hour: hour, flow: 1, weather: w.weather });
  var congSun = dyn.congestionIndex({ hour: hour, flow: 1, weather: 'sun' });
  var prepFactors = (typeof dyn.wxPrepFactors === 'function')
    ? dyn.wxPrepFactors(day) : { lossMul: 1, riderSpeedMul: 1, spent: 0 };
  var dtf = dyn.deliveryTimeFactor({ congestion: cong,
    prepSpeed: prepFactors.riderSpeedMul });
  var dtfSun = dyn.deliveryTimeFactor({ congestion: congSun, prepSpeed: 1 });
  var riderSpeed = dyn.riderSpeedFactor({ weather: w.weather, traffic: cong });
  /* 各座有店的城那天各是什么天气：没下雨的城不跟着变。 */
  var citySeen = {}, regions = [];
  _causal362Stores362().forEach(function (s) {
    var c = dyn.wxCityKey(s.city);
    if (!c || citySeen[c]) return;
    citySeen[c] = true;
    var cw = dyn.wxOfDay(day, { city: c });
    var loss = dyn.wxCityLoss(day, c);
    regions.push({
      city: c, weather: cw.weather, name: cw.name, temp: cw.temp,
      extreme: !!cw.extreme, stores: loss.stores,
      baseLoss: loss.baseLoss,
      affected: !!(cw.extreme && loss.baseLoss > 0),
    });
  });
  regions.sort(function (a, b) {
    return (b.affected - a.affected) || (b.baseLoss - a.baseLoss);
  });
  base.regions = regions;
  var cityLoss = dyn.wxCityLoss(day, city);
  var cityRev = 0;
  _causal362Stores362().forEach(function (s) {
    if (dyn.wxCityKey(s.city) === city && _causal362Open362(s) &&
        typeof s.revenue === 'number' && isFinite(s.revenue) && s.revenue > 0) {
      cityRev += s.revenue;
    }
  });
  var storeShare = (cityLoss.baseLoss > 0 && revenue && cityRev > 0)
    ? Math.round(cityLoss.baseLoss * revenue / cityRev) : null;
  if (cityLoss.baseLoss <= 0) storeShare = 0;
  /* 这家店的单：配送时效现账在场才读，读不到明说暂缺。 */
  var dv = null;
  try {
    if (typeof delivery342View === 'function') {
      var raw = delivery342View(store.id, day);
      if (raw && typeof raw === 'object') dv = raw;
    }
  } catch (e) { dv = null; }
  var deliveryPct = (dv && typeof dv.deliveryPct === 'number')
    ? Math.round(dv.deliveryPct) : null;
  var deliveryOrders = (dv && typeof dv.deliveryOrders === 'number')
    ? Math.round(dv.deliveryOrders) : null;
  var orders = (dv && typeof dv.orders === 'number')
    ? Math.round(dv.orders) : null;
  var expectedComp = (dv && dv.known && typeof dv.expectedComp === 'number')
    ? Math.round(dv.expectedComp) : null;
  base.weather = { city: city, weather: w.weather, name: w.name,
    temp: w.temp, season: w.season, extreme: !!w.extreme,
    zoneTxt: city + (base.store.zone ? '·' + base.store.zone : '') };
  base.road = {
    hour: hour, congestion: cong, congestionSun: congSun,
    congestionLabel: dyn.congestionLabel(cong),
    deliveryTimeFactor: dtf, deliveryTimeSun: dtfSun,
    riderSpeed: riderSpeed, timeoutPct: Math.round((ops.timeout - 1) * 100),
    prepSpeedMul: prepFactors.riderSpeedMul,
  };
  base.guests = {
    dinePct: Math.round((ops.dine - 1) * 100),
    takeoutPct: Math.round((ops.takeout - 1) * 100),
    pedPct: Math.round((ops.ped - 1) * 100),
    storeFactor: parts ? parts.factor : null,
    takeoutFactor: parts ? parts.takeoutFactor : null,
    deliveryPct: deliveryPct, deliveryOrders: deliveryOrders,
    orders: orders,
    dineOrders: (orders != null && deliveryOrders != null)
      ? Math.max(0, orders - deliveryOrders) : null,
    avgMin: (dv && dv.known && typeof dv.avgMin === 'number')
      ? Math.round(dv.avgMin) : null,
    onTimePct: (dv && dv.known && typeof dv.onTimePct === 'number')
      ? Math.round(dv.onTimePct) : null,
    lateOrders: (dv && dv.known && typeof dv.lateOrders === 'number')
      ? Math.round(dv.lateOrders) : null,
    todayCust: todayCust,
  };
  var settled = _causal362Settled362(day);
  var prep = _causal362Prep362(day);
  base.impact = {
    revenueYuan: revenue,
    cityBaseLossYuan: cityLoss.baseLoss,
    cityStores: cityLoss.stores,
    storeShareYuan: storeShare,
    sharePct: (storeShare != null && revenue)
      ? Math.round(storeShare / revenue * 1000) / 10 : null,
    expectedCompYuan: expectedComp,
    prepSpentYuan: prep.spent,
    prepActions: Object.keys(prep.actions),
    settled: settled,
    text: '',
  };
  if (cityLoss.baseLoss > 0) {
    base.impact.text = '▲ ' + city + w.name + '，本城 ' + cityLoss.stores +
      ' 家店合计约多花 ' + _causal362Money(cityLoss.baseLoss) +
      '（食材损耗、临时用工、超时退款都在这一笔里）' +
      (storeShare != null
        ? '，照营收份额摊到' + base.store.name + '约 ' +
          _causal362Money(storeShare) +
          (revenue ? '，占这家店一天营收 ' + _causal362Money(revenue) +
            ' 的约 ' + base.impact.sharePct + '%' : '')
        : '，这家店一天营收暂缺，摊到这家店多少先算不了') +
      (expectedComp != null && expectedComp > 0
        ? '；其中超时预计赔付约 ' + _causal362Money(expectedComp) +
          ' 已经含在上面那笔里，不另加一遍'
        : '') +
      (settled && settled.baseLoss > 0
        ? '。那天的账已经结了，全公司一共扣了 ' +
          _causal362Money(settled.charged) +
          (settled.avoided > 0
            ? '，提前安排省下约 ' + _causal362Money(settled.avoided) : '') +
          '，这里只拆给你看，不另扣一遍。'
        : '。只拆给你看，真正扣钱只在那天结账时扣一次，还没结就一分钱没动。');
  } else if (w.extreme) {
    base.impact.text = '● ' + city + w.name + '是要提前安排的天气，' +
      '但本城几家店的营收账上算不出要多花的钱，先按 ' +
      _causal362Money(0) + ' 摆，不编数；真要扣多少以那天结账为准。';
  } else {
    base.impact.text = '● ' + city + '这天是' + w.name +
      '，没到要多花钱的天气，本城几家店的损耗按 ' + _causal362Money(0) +
      ' 算，不跟着别座城的坏天气一起扣。';
  }
  if (!revenue) {
    base.missing.push(base.store.name + '一天营收暂缺，多花的钱占营收几成先不对照。');
  }
  if (deliveryPct == null) {
    base.missing.push(base.store.name + '外卖占几成、约多少单暂缺，先不编单量。');
  }
  /* 明日预警与能插手的日子：明天严重就提前安排明天，
   * 明天平稳而今天严重且账没结，就安排今天。 */
  var tomorrow = today + 1;
  var tw = dyn.wxOfDay(tomorrow, { city: city });
  var twLoss = dyn.wxCityLoss(tomorrow, city);
  base.warning = tw.extreme ? {
    forDay: tomorrow, dateTxt: _causal362Date(tomorrow),
    city: city, weather: tw.weather, name: tw.name, temp: tw.temp,
    baseLossYuan: twLoss.baseLoss,
    text: '气象台说明天' + city + tw.name + '（约 ' + tw.temp + '°C）：' +
      dyn.wxImpactText(tw.weather) + '。不提前安排，本城 ' + twLoss.stores +
      ' 家店合计约多花 ' + _causal362Money(twLoss.baseLoss) + '。',
  } : null;
  var todayW = dyn.wxOfDay(today, { city: city });
  var target = null;
  if (tw.extreme) target = tomorrow;
  else if (todayW.extreme && !_causal362Settled362(today)) target = today;
  base.respondForDay = target;
  base.respondDateTxt = target ? _causal362Date(target) : '';
  var openCount = _causal362Stores362().filter(_causal362Open362).length;
  var cash = null;
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.money &&
        isFinite(+GAME.state.money.cash)) cash = Math.round(+GAME.state.money.cash);
  } catch (e) { cash = null; }
  var targetPrep = target ? _causal362Prep362(target) : { actions: {}, spent: 0 };
  var targetSettled = target ? _causal362Settled362(target) : null;
  var defs = dyn.WX_ACTIONS || {};
  base.actions = ['rider', 'stock', 'hours'].map(function (k) {
    var def = defs[k] || {};
    var cost = Math.round((+def.perStore || 0) * Math.max(1, openCount));
    var arranged = !!targetPrep.actions[k];
    var can = !!(target && def.name && !arranged && !targetSettled &&
      typeof dyn.wxRespond === 'function' && (cash == null || cash >= cost));
    return {
      key: k, name: String(def.name || k), note: String(def.note || ''),
      perStoreYuan: Math.round(+def.perStore || 0),
      costYuan: cost, stores: openCount,
      arranged: arranged, can: can,
      why: arranged ? '已经安排过了'
        : targetSettled ? '那天的账已经结了'
        : !target ? '眼下天气平稳，不用额外花钱'
        : (cash != null && cash < cost) ? '现金不够，安排这一项要 ' +
            _causal362Money(cost)
        : '',
    };
  });
  base.canRespond = base.actions.some(function (a) { return a.can; });
  base.whyNot = base.canRespond ? ''
    : !target
      ? '● 今天和明天' + city + '天气都平稳，不用额外花钱；' +
        '气象台报了要提前安排的天气，这里会先预警，你再亲手安排。'
      : targetSettled
        ? '● 那天的账已经结了，安排也来不及了，回来对结果就行。'
        : base.actions.every(function (a) { return a.arranged; })
          ? '● ' + base.respondDateTxt + '的安排都办好了，等那天过去回来对结果。'
          : '● 现金不够安排，先把现金周转过来再说，钱一分没动。';
  /* 一步一步摆清：源头天气 → 路上 → 客人 → 账 → 插手处 */
  var others = regions.filter(function (r) { return r.city !== city; });
  var chain = [];
  chain.push({
    step: '源头天气',
    levelTxt: w.extreme ? '▲ 要提前安排' : '● 天气平稳',
    text: base.dateTxt + '，' + base.weather.zoneTxt + '是' + w.name +
      '，约 ' + w.temp + '°C。天气按整座城算，同城各商圈同一天同一种天气。' +
      (others.length
        ? '同一天' + others.map(function (r) {
            return r.city + r.name;
          }).join('、') + '，各城各算各的' +
          (others.some(function (r) { return !r.affected; })
            ? '，没赶上坏天气的城不跟着一起变。' : '。')
        : ''),
  });
  chain.push({
    step: '传到路上',
    levelTxt: cong > congSun + 0.02 ? '▲ 路上更堵'
      : cong < congSun - 0.02 ? '▼ 路上更顺' : '● 路上照常',
    text: '午市路上' + base.road.congestionLabel + '，拥堵约 ' +
      Math.round(cong * 100) + ' 分（晴天午市约 ' + Math.round(congSun * 100) +
      ' 分）；外卖预计用时约为平时的 ' + dtf + ' 倍（晴天午市约 ' + dtfSun +
      ' 倍），骑手速度约为平时的 ' + Math.round(riderSpeed * 100) + '%' +
      (ops.timeout > 1 ? '，超时风险' + _causal362Pct(ops.timeout) : '') +
      (prepFactors.riderSpeedMul > 1
        ? '。已经安排了骑手补贴，路上预计快一截，上面已经算进去了。'
        : '。'),
  });
  var factorTxt = '';
  if (parts) {
    if (city === '广州') {
      factorTxt = '这家店就在广州，到店那截已经算在全城来客里，不再另压一截。';
    } else {
      factorTxt = '跟广州那天的天气比，这家店来客另算' +
        _causal362Pct(parts.factor) + '、外卖另算' +
        _causal362Pct(parts.takeoutFactor) +
        '，这是两座城天气不一样的那一截，不重复算。';
    }
  }
  chain.push({
    step: '传到客人',
    levelTxt: ops.dine < 0.95 ? '▲ 出门的人少了'
      : ops.takeout > 1.1 ? '▲ 外卖涌进来' : '● 客人照常',
    text: '街上人' + _causal362Pct(ops.ped) + '，到店来客' +
      _causal362Pct(ops.dine) + '，外卖单量' + _causal362Pct(ops.takeout) +
      '，客人往外卖挪。' + factorTxt +
      (deliveryPct != null
        ? base.store.name + '外卖约占 ' + deliveryPct + '%' +
          (deliveryOrders != null ? '（约 ' + deliveryOrders + ' 单）' : '') +
          (base.guests.dineOrders != null
            ? '，堂食约 ' + base.guests.dineOrders + ' 单' : '') +
          (base.guests.avgMin != null
            ? '，平均约 ' + base.guests.avgMin + ' 分钟送达、准时率约 ' +
              base.guests.onTimePct + '%、超时约 ' + base.guests.lateOrders + ' 单'
            : '') + '。'
        : base.store.name + '外卖占几成暂缺，先不编单量。') +
      (todayCust != null && day === today
        ? '今天已经来客约 ' + todayCust + ' 人。' : ''),
  });
  chain.push({
    step: '落到这家店的账',
    levelTxt: cityLoss.baseLoss > 0 ? '▲ 约多花一笔' : '● 不多花',
    text: base.impact.text +
      (prep.spent > 0
        ? '这天已经花了 ' + _causal362Money(prep.spent) +
          ' 提前安排，少花的成数结账时算。' : ''),
  });
  chain.push({
    step: '你能插手',
    levelTxt: base.canRespond ? '● 可以提前安排' : '● 先不用插手',
    text: base.canRespond
      ? (base.warning && target === tomorrow ? base.warning.text : '') +
        '你可以亲手安排' + base.respondDateTxt + '那天：' +
        base.actions.filter(function (a) { return a.can; })
          .map(function (a) {
            return a.name + ' ' + _causal362Money(a.costYuan);
          }).join('、') +
        '。安排的钱按全公司在营 ' + openCount +
        ' 家店算，从公司现金出；办完记在下面台账里，' +
        _causal362Date(target + 1) + '回来对省下了多少。'
      : (base.warning ? base.warning.text : '') + base.whyNot,
  });
  base.chain = chain;
  base.known = true;
  base.text = base.dateTxt + base.weather.zoneTxt + w.name + '，' +
    (cityLoss.baseLoss > 0
      ? '本城几家店合计约多花 ' + _causal362Money(cityLoss.baseLoss) +
        (storeShare != null && storeShare > 0
          ? '，摊到' + base.store.name + '约 ' + _causal362Money(storeShare)
          : '') + '；到店来客' + _causal362Pct(ops.dine) +
        '，外卖单量' + _causal362Pct(ops.takeout) + '。'
      : '到店来客' + _causal362Pct(ops.dine) + '，外卖单量' +
        _causal362Pct(ops.takeout) + '，本城损耗按 ' +
        _causal362Money(0) + ' 算。') +
    (base.warning ? '明天' + city + base.warning.name + '，先看预警。' : '');
  return base;
}

/* ---------- 干预：提前安排，经天气安排现有出口真办 ---------- */
function causal362Respond(storeId, action, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _causal362Day();
  var reject = function (reason, msg, extra) {
    var r = { ok: false, reason: reason, msg: msg };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    _causal362Msg = msg;
    return r;
  };
  var store = _causal362BadId362(storeId) ? null : _causal362Store362(storeId);
  if (!store) {
    return reject('store', '没认出这是哪家店，先选一家店再安排，钱一分没动。');
  }
  var dyn = _causal362Dyn362();
  if (!dyn || typeof dyn.wxRespond !== 'function' || !dyn.WX_ACTIONS) {
    return reject('missing', '天气的账暂缺，先不能提前安排，钱一分没动。');
  }
  var def = dyn.WX_ACTIONS[action];
  if (!def) {
    return reject('action', '没认出这是哪一项安排，先看卡上的三项再选，钱一分没动。');
  }
  var city = dyn.wxCityKey(store.city);
  if (!city) {
    return reject('missing', '这座城的天气暂缺，先不能提前安排，钱一分没动。');
  }
  /* 先只读核一遍够不够格：核不过整笔不动、台账不记。 */
  var view = causal362View(store.id);
  var forDay = (opts.forDay != null && isFinite(+opts.forDay))
    ? Math.round(+opts.forDay)
    : (view.respondForDay || today + 1);
  if (forDay < today) {
    return reject('past', '那天的天气已经过去了，安排也来不及了，钱一分没动。');
  }
  if (forDay > today + 1) {
    return reject('far', '天气安排只能提前一天，明天再安排也不迟，钱一分没动。');
  }
  var forWeather = _causal362ReadOnly362(function () {
    return dyn.wxOfDay(forDay, { city: city });
  });
  if (!forWeather.extreme) {
    return reject('calm', _causal362Date(forDay) + city + '是' +
      forWeather.name + '，天气不严重，不用额外花钱，钱一分没动。');
  }
  if (_causal362Settled362(forDay)) {
    return reject('settled', '那天的账已经结了，安排也来不及了，钱一分没动。');
  }
  if (_causal362Prep362(forDay).actions[action]) {
    return reject('arranged', def.name + '已经安排过了，不用再花一遍，钱一分没动。');
  }
  var forView = causal362View(store.id, { day: forDay });
  /* 真动作只经天气安排这一处出口：它拒绝就整笔不动，
   * 本卡台账也不记；它办成，钱与安排都在天气账上。 */
  var r = null;
  try {
    r = dyn.wxRespond(action, { forDay: forDay, city: city });
  } catch (e) { r = null; }
  if (!r || !r.ok) {
    return reject('settle', (r && r.reason)
      ? r.reason : '这项安排没能办成，钱一分没动，稍后再试。',
      { cost: (r && r.cost) || null });
  }
  var reviewDay = forDay + 1;
  var basis = _causal362Date(forDay) + city + forWeather.name +
    '（约 ' + forWeather.temp + '°C）：' +
    (forView.impact && forView.impact.cityBaseLossYuan > 0
      ? '本城几家店合计约多花 ' +
        _causal362Money(forView.impact.cityBaseLossYuan) +
        (forView.impact.storeShareYuan
          ? '，摊到' + String(store.name || '这家店') + '约 ' +
            _causal362Money(forView.impact.storeShareYuan) : '') + '；'
      : '') +
    '到店来客' + _causal362Pct(1 + (forView.guests ? forView.guests.dinePct : 0) / 100) +
    '，外卖单量' + _causal362Pct(1 + (forView.guests ? forView.guests.takeoutPct : 0) / 100) +
    '。老板亲手' + def.name + '，按全公司在营 ' + r.stores +
    ' 家店花了 ' + _causal362Money(r.cost) + '，' +
    _causal362Date(reviewDay) + '回来对省下了多少。';
  var st = _causal362Ensure362();
  var docNo = '';
  if (st) {
    var seq = _causal362NextSeq362(st);
    docNo = _causal362DocNo362(seq, today);
    st.seq = seq;
    st.entries.unshift({
      id: 'causal362-' + seq, docNo: docNo, kind: 'respond',
      storeId: store.id, storeName: String(store.name || ''),
      city: city, action: action, actionName: def.name,
      cost: r.cost, stores: r.stores,
      weather: forWeather.weather, weatherName: forWeather.name,
      day: today, forDay: forDay, reviewDay: reviewDay, basis: basis,
    });
    var clean = _causal362Peek362();
    if (clean) GAME.state.cross.causal362 = clean;
  }
  _causal362Msg = '✓ ' + def.name + '办完了：' + _causal362Date(forDay) +
    city + forWeather.name + '，按全公司在营 ' + r.stores + ' 家店花了 ' +
    _causal362Money(r.cost) + '，从公司现金出。这件事的来龙去脉记在下面台账里' +
    (docNo ? '（' + docNo + '）' : '') + '，' + _causal362Date(reviewDay) +
    '回来对省下了多少。';
  return {
    ok: true, docNo: docNo, storeId: store.id, city: city,
    action: action, actionName: def.name,
    cost: r.cost, stores: r.stores,
    weather: forWeather.weather, weatherName: forWeather.name,
    day: today, dateTxt: _causal362Date(today),
    forDay: forDay, forDateTxt: _causal362Date(forDay),
    reviewDay: reviewDay, reviewTxt: _causal362Date(reviewDay),
    basis: basis, msg: _causal362Msg,
  };
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _causal362BtnStyle362(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _causal362Row362(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _causal362Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _causal362Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _causal362Esc(valueTxt) + '</span></div>';
}
function causal362CardHTML(storeId, opts) {
  var view = causal362View(storeId, opts);
  var html = '<div class="causal362-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '区域经理把气象台的预报和店里的账摆在桌上：哪座城下雨、路上堵成什么样、' +
    '客人往堂食还是外卖挪、最后这家店多花多少，都一步一步写在下面。' +
    '账上没记上的就写暂缺，不编数。赶上要提前安排的天气，你可以亲手安排，' +
    '钱从公司现金真出。' +
    '</div>';
  if (_causal362Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _causal362Esc(_causal362Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-causal362-store="' +
        _causal362Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _causal362BtnStyle362(active) + '">' +
        _causal362Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store || !view.chain.length) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _causal362Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _causal362Esc(view.text) + '</div>';
  if (view.warning) {
    html += '<div style="margin:6px 0;padding:8px 10px;border-radius:10px;' +
      'border:1px solid #b08d3e;background:rgba(251,246,234,.12)">▲ 预警：' +
      _causal362Esc(view.warning.text) + '</div>';
  }
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _causal362Esc(view.store.name) + ' · ' +
    _causal362Esc(view.weather.zoneTxt + view.weather.name) +
    '怎么传到店里</div>';
  view.chain.forEach(function (c, i) {
    html += '<div style="padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
      '<span style="font-weight:700;color:#f3d98b">' + (i + 1) + '. ' +
      _causal362Esc(c.step) + '</span> ' +
      '<span style="opacity:.85;font-size:12px">' +
      _causal362Esc(c.levelTxt) + '</span>' +
      '<div>' + _causal362Esc(c.text) + '</div></div>';
  });
  if (view.regions.length > 1) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '各座城各算各的</div>';
    view.regions.forEach(function (r) {
      html += _causal362Row362(r.city + r.name + ' · 约 ' + r.temp + '°C',
        r.affected ? '▲ 合计约多花 ' + _causal362Money(r.baseLoss)
          : '● 损耗 ' + _causal362Money(0),
        '在营 ' + r.stores + ' 家店' +
          (r.affected ? '' : '，没跟着别城一起变'));
    });
  }
  if (view.canRespond) {
    html += '<div style="margin:6px 0">';
    view.actions.forEach(function (a) {
      if (!a.can) return;
      html += '<button type="button" data-causal362-action="' +
        _causal362Esc(a.key) + '" data-causal362-forday="' +
        view.respondForDay + '" style="' + _causal362BtnStyle362(true) +
        '">亲手' + _causal362Esc(a.name) + '：' +
        _causal362Esc(view.respondDateTxt) + '那天，花 ' +
        _causal362Money(a.costYuan) + '</button>';
    });
    html += '<div style="opacity:.78;font-size:12px">' +
      '安排的钱按全公司在营门店数算、从公司现金出，少花的成数那天结账时算；' +
      '已经安排过的不会再收一遍。</div></div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _causal362Esc(m) + '</div>';
  });
  var mine = view.entries.filter(function (o) {
    return String(o.storeId) === String(view.store.id);
  });
  if (mine.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店插过手的事</div>';
    mine.slice(0, 6).forEach(function (o) {
      html += _causal362Row362(o.dateTxt + ' · ' + o.docNo,
        o.actionName + ' ' + _causal362Money(o.cost),
        o.city + o.weatherName + '（' + o.forDateTxt + '），' +
          o.reviewTxt + '回来对结果');
      html += '<div style="opacity:.88;font-size:12px;margin:2px 0">' +
        _causal362Esc(o.outcomeTxt) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function causal362Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = causal362CardHTML(_causal362SelStore);
          causal362Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._causal362Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._causal362Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-causal362-store]', function (b) {
    _causal362SelStore = b.getAttribute('data-causal362-store');
    draw();
  });
  bindAll('[data-causal362-action]', function (b) {
    var view = causal362View(_causal362SelStore);
    if (!view.store) { draw(); return; }
    var forDay = +b.getAttribute('data-causal362-forday');
    causal362Respond(view.store.id, b.getAttribute('data-causal362-action'),
      { forDay: isFinite(forDay) && forDay > 0 ? forDay : undefined });
    draw();
  });
}
/* 城市页、单店详情或总部总览挂载：整张卡摆到眼前，
 * 点选门店、亲手安排后重画。 */
function causal362Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _causal362SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>这场天气怎么传到店里</h4><div id="causal362Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#causal362Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = causal362CardHTML(_causal362SelStore);
    causal362Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 这场天气怎么传到店里结束 v3.62 ================= */
