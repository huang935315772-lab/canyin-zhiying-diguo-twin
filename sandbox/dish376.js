/* ================= 哪道菜最不挣钱（sandbox/dish376.js）v3.76 =================
 * 菜品一步：把菜单上在卖的菜按一天挣的毛利从低到高摆
 * 开——售价多少、单份食材钱多少、卖多少份、每份剩多
 * 少、一天一共剩多少，哪道菜卖得热闹却不挣钱、哪道菜
 * 卖一份亏一份，一眼看清；老板亲手给一道菜做一轮试吃
 * 改良，厨师工时加六十份试吃食材，钱真从公司现金出、
 * 留单号凭证。
 *   ① 排行只读现账：菜单与菜品库读菜品账（菜单上摆着
 *      哪些菜、每道菜的售价、品类、阶段、今日与累计销
 *      量、近七天销量记录、评分），单份食材钱按配方现
 *      算（与菜单上摆的食材钱同一口径，配方不在场时读
 *      账上记着的食材钱占售价几成换算），每份毛利是售
 *      价减单份食材钱，一天毛利是日均销量乘每份毛利。
 *      只窥视菜品账，绝不调会补种子的入口、绝不替菜品
 *      账落键；哪本账不在场、哪一格读不到就明说暂缺，
 *      不拿种子数、估算数冒充，算不出一天毛利的菜排在
 *      后面并明说为什么。
 *   ② 亲手动作一件：给一道菜做试吃改良一轮。先问一
 *      句、确认了才真办。厨师与试吃组织的工时加六十份
 *      试吃食材（按这道菜眼下的单份食材钱算）拆开列，
 *      钱只从公司现金一处出（misc 科目），单号凭证留一
 *      笔。效果只记在这一笔台账里：试吃时这道菜的售
 *      价、单份食材钱、日均销量、一天毛利，往后回看与
 *      眼下对照。不造任何好处：不改售价、不改配方、不
 *      添销量、不记营收，改良成不成、卖得动不动照常走
 *      菜品与门店的账，同一份毛利不在两处算。
 *   ③ 防反复折腾：同一道菜隔二十一天再试吃改良下一
 *      轮，改完先卖一阵看客人买不买账；这道菜正研发回
 *      炉时不再另开试吃。售价、食材钱、销量有一格暂
 *      缺，现金不够，整笔不动并明说为什么。大额另过既
 *      有重大事项核对，没确认之前一分钱不动。
 *   ④ 回看对照只读现账：近一个月与再往前一个月试吃改
 *      良过几轮、共花多少；每轮试吃时一天毛利多少、眼
 *      下多少，摆在一起对照，只看变化、不把变化都算到
 *      试吃改良头上。不另记一份账。
 * 状态挂 GAME.state.cross.dish376（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看卡、看排行、选菜都不落
 * 键，第一次真确认试吃改良才落键；旧档没有这一格照常
 * 打开，开局零变化。读档清洗只认白名单字段：记录须种
 * 类对、菜的编号与名字样子对、试吃份数与工时照规矩、
 * 试吃食材钱照单份食材钱重算对平、一天毛利与毛利率照
 * 售价食材钱销量重算对平、单号样子对且单号里的日子与
 * 记录日子对得上、日子不在往后，重复单号只留一笔；先
 * 按日子新旧排好再留最近六十笔，公司流水里对得上凭证
 * 的先留，假记录挤不掉真记录；同一道菜挨得比二十一天
 * 还近的后到记录不留；每道菜上回试吃日子与次数一律由
 * 留下的记录现算，单独塞进来的假日子不算数、堵不了真
 * 试吃。文案只写游戏世界里的事，日期一律年月日，按钮
 * 不小于 44px、带字带形，深玻璃面板浮在城市之上；行与
 * 按钮都能折行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 delivery376.js 之后、patrol 区块
 *     之前（菜品账守卫读取，未拼入也不报错：读不到明说
 *     暂缺，试吃改良会被婉拒、零副作用）。区块头尾标记
 *     见文件首尾两行；加块时同步把前一区块 delivery376
 *     的 end 改成本文件区块头，本文件区块 end 写 patrol
 *     的区块头；
 *   - 挂载：总部总览 hq.js 里 delivery376Box 之后加独立
 *     容器 dish376Box，再 dish376Mount(容器) 一行（第二
 *     个参数可给整页重画回调，不给则卡内自重画）；或
 *     dish376CardHTML() 摆卡 + dish376Bind(root, rerender)
 *     绑按钮；
 *   - 读档后调 dish376Restore(存档里的 cross.dish376，
 *     旧档传 undefined 清残留），与 delivery376Restore 同
 *     处调用，save.js 照 delivery376 那一行同法加一行
 *     dish376（函数不在场时走 _saveForceSubkey 兜底）。
 *     只读看现状调 dish376View()（可传菜的编号或名字选
 *     一道）。动作入口：dish376Taste(菜编号或名字) 先问
 *     一句、dish376Taste(菜编号或名字, true) 确认真办，
 *     或统一走 dish376Act('taste', { dishId: 编号 },
 *     confirmed)。
 * 函数名查重：dish376 / _dish376 前缀在 sandbox 内无重
 * 名（2026-12-17 grep 核过，node_modules 除外）。 */
var _dish376Params = {
  coolDays: 21,           /* 同一道菜隔这么久再试吃改良下一轮 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 试吃记录留最近这么多笔 */
  servings: 60,           /* 一轮试吃做六十份 */
  baseYuan: 1200,         /* 厨师与试吃组织的工时 */
};
var _dish376SelId = '';   /* 卡上点选的菜，只存页面变量 */
var _dish376Msg = '';
var _dish376Confirm = ''; /* 先问一句时记下哪道菜，只记在眼前 */

/* ---------- 小工具 ---------- */
function _dish376Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _dish376Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _dish376Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _dish376Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _dish376Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _dish376Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _dish376Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _dish376Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
/* 单份的钱带分：售价与食材钱差几毛也要看得清 */
function _dish376Yuan2(yuan) {
  var n = _dish376Round2(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toFixed(2);
}
function _dish376State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _dish376IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _dish376ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _dish376Cash() {
  var st = _dish376State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _dish376Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _dish376Msg = msg;
  return r;
}
function _dish376Cost(unitCost) {
  var sample = Math.round(_dish376Params.servings * unitCost);
  return { baseYuan: _dish376Params.baseYuan, sampleYuan: sample,
    totalYuan: _dish376Params.baseYuan + sample };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _dish376HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.dish376 &&
      typeof GAME.state.cross.dish376 === 'object' &&
      !Array.isArray(GAME.state.cross.dish376));
  } catch (e) { return false; }
}
function _dish376Blank(today) {
  var dishes = {};
  try { Object.setPrototypeOf(dishes, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, dishes: dishes, entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _dish376NextSeq(st0) {
  var seq = (st0 ? st0.seq : 0) + 1;
  if (isFinite(seq) && seq >= 1 && seq <= 999999999) return seq;
  var used = Object.create(null);
  (st0 && Array.isArray(st0.entries) ? st0.entries : []).forEach(function (e) {
    if (e && isFinite(e.seqNo)) used[e.seqNo] = true;
  });
  seq = 1;
  while (used[seq]) seq++;
  return seq;
}
/* 公司流水里对得上凭证的试吃：单号、日子、金额都对得
 * 上，摘要是试吃出口写下的那句，还认得出试吃的哪道
 * 菜；清洗留记录时这类先留。流水整本扫，不先截断。 */
function _dish376JournalVerified() {
  var hits = [];
  var st = _dish376State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    if (memo.indexOf('试吃改良') < 0) return;
    var m = /SC-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var nameM = /试吃改良 「(.+?)」 (\d+) 份/.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'dish376' || biz.id == null) return;
    hits.push({
      docNo: m[0],
      day: Math.floor(_dish376Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_dish376Num(e.amountC, -10000000000000, 0, 0) / 100),
      dishName: nameM ? nameM[1] : '',
      servings: nameM ? +nameM[2] : 0,
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 菜品库里编号对得上的菜名：库不在场返回 null，清洗
 * 时不拿它卡记录；库在场时编号与名字须对得上。 */
function _dish376LibraryNames() {
  var st = _dish376State();
  var lib = st && _dish376IsObj(st.dishes) ? st.dishes.library : null;
  if (!Array.isArray(lib) || !lib.length) return null;
  var names = Object.create(null);
  lib.forEach(function (d) {
    if (_dish376IsObj(d) && d.id != null && String(d.id)) {
      names[String(d.id)] = String(d.name || '').trim().slice(0, 40);
    }
  });
  return Object.keys(names).length ? names : null;
}
/* 坏档清洗：只认白名单字段。记录须种类对、菜编号与名
 * 字样子对、份数与工时照规矩、试吃食材钱照单份食材钱
 * 重算对平、一天毛利与毛利率照售价食材钱销量重算对
 * 平、单号样子对且单号里的日子与记录日子对得上、日子
 * 不在往后。合格记录先全筛出来再排新旧截断，前面堆多
 * 少垃圾也挤不掉真记录；重复单号在流水验真排序之后才
 * 去重，同单号优先留流水对得上的那笔。同一道菜挨得比
 * 二十一天还近的后到记录不留；每道菜上回试吃日子与次
 * 数由留下的记录现算，单独塞的假日子不算数。只清洗已
 * 有状态，不给旧档添格。 */
function _dish376Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _dish376Day();
  var P = _dish376Params;
  var hits = _dish376JournalVerified();
  var libNames = _dish376LibraryNames();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'taste') return;
      var dishId = String(o.dishId || '');
      if (!/^[\w-]{1,64}$/.test(dishId) ||
          dishId === '__proto__' || dishId === 'constructor' ||
          dishId === 'prototype') return;
      var dishName = String(o.dishName || '').trim();
      if (!dishName || dishName.length > 40 ||
          /[<>]/.test(dishName)) return;
      var servings = Math.round(_dish376Num(o.servings, 0, 100000, 0));
      if (servings !== P.servings) return;
      var priceBefore = _dish376Round2(_dish376Num(o.priceBefore, 0, 10000, 0));
      var unitCostBefore = _dish376Round2(
        _dish376Num(o.unitCostBefore, 0, 10000, 0));
      if (!(priceBefore > 0) || !(unitCostBefore > 0)) return;
      var avgSoldBefore = _dish376Round1(
        _dish376Num(o.avgSoldBefore, -1, 1000000, -1));
      if (!(avgSoldBefore >= 0)) return;
      var cost = _dish376Cost(unitCostBefore);
      if (Math.round(_dish376Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_dish376Num(o.sampleYuan, 0, 1e12, 0)) !== cost.sampleYuan ||
          Math.round(_dish376Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var dayMarginBefore = Math.round(
        _dish376Num(o.dayMarginBefore, -1e12, 1e12, 1e12));
      if (dayMarginBefore !==
          Math.round(avgSoldBefore * (priceBefore - unitCostBefore))) return;
      var marginRateBefore = _dish376Round1(
        _dish376Num(o.marginRateBefore, -1000, 1000, 9999));
      if (marginRateBefore !== _dish376Round1(
          (priceBefore - unitCostBefore) / priceBefore * 100)) return;
      var soldTodayBefore = (o.soldTodayBefore == null) ? null
        : Math.round(_dish376Num(o.soldTodayBefore, -1, 1000000, -1));
      if (soldTodayBefore != null && !(soldTodayBefore >= 0)) return;
      var day = Math.round(_dish376Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^SC-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _dish376Ymd(day)) return;
      entries.push({
        id: 'dish376-' + (+m[2]), docNo: docNo, kind: 'taste',
        dishId: dishId, dishName: dishName, servings: servings,
        priceBefore: priceBefore, unitCostBefore: unitCostBefore,
        avgSoldBefore: avgSoldBefore, soldTodayBefore: soldTodayBefore,
        dayMarginBefore: dayMarginBefore,
        marginRateBefore: marginRateBefore,
        baseYuan: cost.baseYuan, sampleYuan: cost.sampleYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （种类与菜编号都对上）加单号、日子、金额、摘要里
   * 的菜名与份数，假记录顶着别的菜名抢不到真记录那笔
   * 流水；认领次序按记录内容定死，不靠存档里摆的先
   * 后。流水对得上的真记录就算菜改了名也留。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.dishId &&
          hits[i].dishName === e.dishName &&
          hits[i].servings === e.servings) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  /* 编号与名字对不上菜品库、流水又对不上凭证的记录不
   * 留（菜下架了库里没这道，认凭证留） */
  if (libNames) {
    entries = entries.filter(function (e) {
      return e.verified ||
        (Object.prototype.hasOwnProperty.call(libNames, e.dishId) &&
         libNames[e.dishId] === e.dishName);
    });
  }
  entries.sort(function (a, b) {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  /* 截断先保每道菜最近一笔：冷却照最近一笔算，不能让
   * 一堆旧记录把某道菜上回试吃的日子挤掉、冷却提前
   * 失效；保完再照验真与新旧填剩下的格子。 */
  var latestByDish = Object.create(null);
  entries.forEach(function (e) {
    var cur = latestByDish[e.dishId];
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      latestByDish[e.dishId] = e;
    }
  });
  var kept = Object.keys(latestByDish).map(function (k) {
    return latestByDish[k];
  }).sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  }).slice(0, P.entryCap);
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || kept.indexOf(e) >= 0) return;
    var clash = kept.some(function (k) {
      return k.dishId === e.dishId && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var dishRecs = {};
  try { Object.setPrototypeOf(dishRecs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = dishRecs[e.dishId] ||
      (dishRecs[e.dishId] = { dishId: e.dishId, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_dish376Num(st.engagedDay, 0, 100000, 0))),
    dishes: dishRecs, entries: entries,
  };
}
function _dish376Peek() {
  if (!_dish376HasState()) return null;
  try {
    var clean = _dish376Clean(GAME.state.cross.dish376);
    if (clean) GAME.state.cross.dish376 = clean;
    return clean;
  } catch (e) { return null; }
}
function _dish376Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_dish376HasState()) GAME.state.cross.dish376 = _dish376Blank(_dish376Day());
  return _dish376Peek();
}
/* 读档后以存档为准：传存档里的 dish376，旧档传
 * undefined 删掉残留，不串档。 */
function dish376Restore(saved) {
  if (arguments.length === 0) return _dish376Peek();
  _dish376Msg = ''; _dish376Confirm = ''; _dish376SelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.dish376 =
      _dish376Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.dish376;
  }
  return _dish376Peek();
}

/* ---------- 读现账（只读，不落键、不替菜品账落键） ---------- */
/* 单份食材钱：配方在场按配方现算（与菜单上摆的食材钱
 * 同一口径，只传配方不碰菜本身）；配方不在场、算出来
 * 是零（食材价还没记上），退回账上记着的食材钱占售价
 * 几成换算；两头都读不到返回 null 明说暂缺，不编。 */
function _dish376UnitCost(d, price, today) {
  if (Array.isArray(d.recipe) && d.recipe.length &&
      typeof dishUnitCost === 'function') {
    try {
      var v = dishUnitCost({ recipe: d.recipe }, today);
      if (typeof v === 'number' && isFinite(v) && v > 0) {
        return _dish376Round2(Math.min(v, 10000));
      }
    } catch (e) {}
  }
  var rate = +d.costRate;
  if (price != null && price > 0 && isFinite(rate) && rate > 0 && rate <= 3) {
    return _dish376Round2(price * rate);
  }
  return null;
}
/* 日均销量：近七天有三天以上记录用记录均值，没有用今
 * 日卖出（与菜单矩阵同一口径）；两头都读不到暂缺。 */
function _dish376AvgSold(d) {
  if (Array.isArray(d.hist)) {
    var rows = d.hist.slice(-7).filter(function (h) {
      return _dish376IsObj(h) && _dish376ReadNum(h.sold, 1000000) != null;
    });
    if (rows.length >= 3) {
      var sum = rows.reduce(function (n, h) { return n + (+h.sold); }, 0);
      return _dish376Round1(sum / rows.length);
    }
  }
  var today = _dish376ReadNum(d.soldToday, 1000000);
  return today == null ? null : _dish376Round1(today);
}
function _dish376Level(row) {
  if (row.unitMargin == null || row.marginRate == null) {
    return { key: 'unknown', label: '看不清挣不挣钱', mark: '？' };
  }
  if (row.unitMargin < 0) return { key: 'loss', label: '卖一份亏一份', mark: '▲' };
  if (row.costRate > 0.5) return { key: 'thin', label: '毛利过薄', mark: '▲' };
  if (row.costRate > 0.42) return { key: 'lean', label: '毛利偏薄', mark: '◆' };
  return { key: 'ok', label: '还挣钱', mark: '●' };
}
/* 菜品账原样窥视：菜单上摆着的菜逐道读售价、食材钱、
 * 销量、毛利。账不在场返回空排行并明说暂缺，绝不调会
 * 补种子的入口。 */
function _dish376Book(today, st) {
  var state = _dish376State();
  var book0 = state && _dish376IsObj(state.dishes) ? state.dishes : null;
  var book = {
    known: false, rows: [], menuCount: null, libraryCount: null,
    offMenuCount: null, knownCount: 0, soldTodayTotal: null,
    dayMarginTotal: null, missing: [],
  };
  if (!book0 || !Array.isArray(book0.library) || !Array.isArray(book0.menu)) {
    book.missing = ['菜单', '菜品售价', '单份食材钱', '销量'];
    return book;
  }
  book.libraryCount = book0.library.length;
  var byId = Object.create(null);
  book0.library.forEach(function (d) {
    if (_dish376IsObj(d) && d.id != null && String(d.id)) {
      byId[String(d.id)] = d;
    }
  });
  var seen = Object.create(null);
  var soldSum = 0, soldKnown = 0, marginSum = 0, marginKnown = 0;
  book0.menu.slice(0, 200).forEach(function (id) {
    var key = String(id);
    if (seen[key]) return;
    seen[key] = true;
    var d = byId[key];
    if (!d) return;
    var price0 = _dish376ReadNum(d.price, 10000);
    var price = (price0 != null && price0 > 0)
      ? _dish376Round2(price0) : null;
    var unitCost = _dish376UnitCost(d, price, today);
    var unitMargin = (price != null && unitCost != null)
      ? _dish376Round2(price - unitCost) : null;
    var avgSold = _dish376AvgSold(d);
    var soldToday0 = _dish376ReadNum(d.soldToday, 1000000);
    var soldTotal0 = _dish376ReadNum(d.soldTotal, 100000000);
    var rawName = String(d.name || '').trim().slice(0, 40);
    var row = {
      dishId: key,
      name: rawName || '没名字的菜',
      nameOk: !!rawName && !/[<>]/.test(rawName),
      cat: String(d.cat || '').trim().slice(0, 12),
      stage: String(d.stage || '').trim().slice(0, 12),
      price: price, unitCost: unitCost, unitMargin: unitMargin,
      costRate: (price != null && unitCost != null)
        ? _dish376Round1(unitCost / price * 100) / 100 : null,
      marginRate: (price != null && unitMargin != null)
        ? _dish376Round1(unitMargin / price * 100) : null,
      avgSold: avgSold,
      soldToday: soldToday0 == null ? null : Math.round(soldToday0),
      soldTotal: soldTotal0 == null ? null : Math.round(soldTotal0),
      dayMargin: (avgSold != null && unitMargin != null)
        ? Math.round(avgSold * unitMargin) : null,
      rating: _dish376ReadNum(d.rating, 5),
      ratingCnt: _dish376ReadNum(d.ratingCnt, 100000000),
      inRd: !!(_dish376IsObj(d.rd) && d.rd.result === '在研'),
      tasteCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
      reasons: [],
    };
    var level = _dish376Level(row);
    row.level = level.key; row.levelLabel = level.label; row.mark = level.mark;
    var rec = st && st.dishes ? st.dishes[key] : null;
    if (rec) {
      row.tasteCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _dish376Date(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _dish376Params.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _dish376Date(row.nextDay) : '';
    }
    if (price == null) row.reasons.push('售价暂缺');
    else row.reasons.push('售价 ' + _dish376Yuan2(price));
    if (unitCost == null) row.reasons.push('单份食材钱暂缺');
    else row.reasons.push('单份食材钱 ' + _dish376Yuan2(unitCost) +
      (row.costRate != null
        ? '，占售价约 ' + _dish376Round1(row.costRate * 100) + '%' : ''));
    if (unitMargin == null) row.reasons.push('每份剩多少算不出');
    else row.reasons.push('每份剩 ' + _dish376Yuan2(unitMargin) +
      '，毛利率约 ' + row.marginRate + '%');
    if (avgSold == null) row.reasons.push('销量暂缺');
    else row.reasons.push('日均卖约 ' + avgSold + ' 份' +
      (row.soldToday != null ? '，今日卖了 ' + row.soldToday + ' 份' : ''));
    if (row.dayMargin == null) row.reasons.push('一天挣多少算不出，先排在后面');
    else row.reasons.push('一天毛利约 ' + _dish376Money(row.dayMargin));
    if (row.rating != null && row.ratingCnt) {
      row.reasons.push('客人打分 ' + _dish376Round1(row.rating) +
        '（' + Math.round(row.ratingCnt).toLocaleString('zh-CN') + ' 人评过）');
    }
    if (row.inRd) row.reasons.push('这道菜正研发回炉，先别另开试吃');
    if (row.lastDay) {
      row.reasons.push('上回' + row.lastTxt + '试吃改良过' +
        (row.nextTxt ? '，' + row.nextTxt + '之后再试吃' : ''));
    }
    if (row.soldToday != null) { soldSum += row.soldToday; soldKnown++; }
    if (row.dayMargin != null) { marginSum += row.dayMargin; marginKnown++; }
    book.rows.push(row);
  });
  book.menuCount = book.rows.length;
  book.offMenuCount = Math.max(0, book.libraryCount - book.menuCount);
  book.knownCount = marginKnown;
  book.known = marginKnown > 0;
  if (soldKnown) book.soldTodayTotal = soldSum;
  if (marginKnown) book.dayMarginTotal = marginSum;
  /* 一天毛利从低到高排，算不出的排后面 */
  book.rows.sort(function (a, b) {
    if (a.dayMargin == null && b.dayMargin == null) return 0;
    if (a.dayMargin == null) return 1;
    if (b.dayMargin == null) return -1;
    if (a.dayMargin !== b.dayMargin) return a.dayMargin - b.dayMargin;
    return (a.marginRate == null ? 999 : a.marginRate) -
      (b.marginRate == null ? 999 : b.marginRate);
  });
  if (!book.menuCount) book.missing.push('菜单上在卖的菜');
  else {
    if (book.rows.some(function (r) { return r.price == null; })) {
      book.missing.push('有菜的售价');
    }
    if (book.rows.some(function (r) { return r.unitCost == null; })) {
      book.missing.push('有菜的单份食材钱');
    }
    if (book.rows.some(function (r) { return r.avgSold == null; })) {
      book.missing.push('有菜的销量');
    }
  }
  return book;
}
/* 试吃改良一轮的账：工时加六十份试吃食材拆开列。能
 * 不能办、为什么不能，都在这里说清。 */
function _dish376Step(row, today, cash) {
  var P = _dish376Params;
  var cost = (row && row.unitCost != null && row.unitCost > 0)
    ? _dish376Cost(row.unitCost)
    : { baseYuan: 0, sampleYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '菜单上没认出这道菜，先从排行里选一道';
  else if (!/^[\w-]{1,64}$/.test(row.dishId) || !row.nameOk) {
    /* 入口与清洗同一套规矩：编号或菜名记不实就不先付钱 */
    why = '这道菜的编号或名字暂缺，先把菜品账记细了再试吃';
  } else if (row.price == null || !(row.price > 0) ||
      row.unitCost == null ||
      !(row.unitCost > 0) || row.avgSold == null ||
      Math.abs((row.price - row.unitCost) / row.price * 100) > 1000) {
    why = '这道菜的售价、单份食材钱、销量有一格暂缺，先把账记细了再试吃，免得闭着眼睛改';
  } else if (row.inRd) {
    why = '这道菜正研发回炉，同一道菜不折腾两遍，等回炉完了再试吃';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚试吃改良过，' + row.nextTxt +
      '之后再试吃，先卖一阵看客人买不买账';
  } else if (cash == null) why = '公司现金的账还没对上，先不试吃';
  else if (cash < cost.totalYuan) {
    why = '试吃改良这一轮要花 ' + _dish376Money(cost.totalYuan) +
      '，公司现金只有 ' + _dish376Money(cash) + '，还差 ' +
      _dish376Money(cost.totalYuan - cash);
  }
  return {
    servings: P.servings, baseYuan: cost.baseYuan,
    sampleYuan: cost.sampleYuan, totalYuan: cost.totalYuan,
    canTaste: !why, why: why || '现在就可以试吃改良',
  };
}
/* ---------- 回看对照：试吃时一天毛利对眼下 ---------- */
function _dish376EntryView(e, rowById) {
  var row = rowById[e.dishId];
  var nowMargin = row ? row.dayMargin : null;
  var text = _dish376Date(e.day) + '给「' + e.dishName +
    '」做了一轮试吃改良（单号 ' + e.docNo + '），花了' +
    _dish376Money(e.totalYuan) + '；试吃时售价 ' +
    _dish376Yuan2(e.priceBefore) + '、单份食材钱 ' +
    _dish376Yuan2(e.unitCostBefore) + '、日均卖约 ' +
    e.avgSoldBefore + ' 份，一天毛利约 ' +
    _dish376Money(e.dayMarginBefore);
  if (!row) text += '；这道菜眼下不在菜单上，变化先对照不了。';
  else if (nowMargin == null) text += '；眼下这道菜一天毛利暂缺，变化先对照不了。';
  else text += '，眼下一天毛利约 ' + _dish376Money(nowMargin) +
    '。变化只对照，不都算到试吃改良头上。';
  return {
    docNo: e.docNo, dishId: e.dishId, dishName: e.dishName,
    servings: e.servings, totalYuan: e.totalYuan,
    day: e.day, dateTxt: _dish376Date(e.day),
    priceBefore: e.priceBefore, unitCostBefore: e.unitCostBefore,
    avgSoldBefore: e.avgSoldBefore,
    dayMarginBefore: e.dayMarginBefore, dayMarginNow: nowMargin,
    marginRateBefore: e.marginRateBefore, text: text,
  };
}
function _dish376Review(st, rowById, today) {
  var P = _dish376Params;
  var history = st ? st.entries.map(function (e) {
    return _dish376EntryView(e, rowById);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return {
      count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近一个月试吃改良过' + recent.count + '轮，共花' +
      _dish376Money(recent.totalYuan) + '；再往前一个月试吃过' +
      earlier.count + '轮，共花' + _dish376Money(earlier.totalYuan) +
      '。每轮试吃时一天毛利多少、眼下多少都在下面对照。'
    : '近一个月还没亲手给哪道菜试吃改良过' +
      (earlier.count
        ? '；再往前一个月试吃过' + earlier.count + '轮，共花' +
          _dish376Money(earlier.totalYuan) + '。'
        : '；哪道菜最不挣钱，就先给它做一轮。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function dish376View(dishRef) {
  var today = _dish376Day();
  var cash = _dish376Cash();
  var st = _dish376Peek();
  var book = _dish376Book(today, st);
  var missing = [];
  if (cash == null) missing.push('公司现金的账还没对上，试吃要花多少、够不够付先看不了。');
  if (!book.menuCount) {
    missing.push('菜品账暂缺，菜单上在卖哪些菜先看不了；菜品账记上菜单与售价销量，这里就会摆出来。');
  } else if (book.missing.length) {
    missing.push('菜品账上' + book.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.dishId] = r; });
  var want = dishRef != null && String(dishRef) ? String(dishRef) : _dish376SelId;
  var sel = want ? (rowById[want] || null) : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null; /* 默认看最不挣钱的那道 */
  var review = _dish376Review(st, rowById, today);
  var worst = book.rows.filter(function (r) {
    return r.dayMargin != null;
  })[0] || null;
  var text;
  if (!book.menuCount) {
    text = '菜品账还没对上，哪道菜最不挣钱这里先看不了，不编排行。';
  } else if (worst) {
    text = '菜单上在卖 ' + book.menuCount + ' 道菜' +
      (book.soldTodayTotal != null
        ? '，今日一共卖了 ' + book.soldTodayTotal.toLocaleString('zh-CN') + ' 份' : '') +
      '，一天毛利合计约 ' + _dish376Money(book.dayMarginTotal) +
      '。最不挣钱的是「' + worst.name + '」：售价 ' +
      _dish376Yuan2(worst.price) + '、单份食材钱 ' +
      _dish376Yuan2(worst.unitCost) + '、日均卖约 ' + worst.avgSold +
      ' 份，一天毛利约 ' + _dish376Money(worst.dayMargin) +
      '（' + worst.levelLabel + '）。' +
      (cash == null ? '' : '公司现金眼下 ' + _dish376Money(cash) + '。');
  } else {
    text = '菜单上在卖 ' + book.menuCount +
      ' 道菜，可售价、食材钱、销量凑不齐，一天毛利先算不出，暂缺的都在下面明说。';
  }
  return {
    known: book.known, day: today, dateTxt: _dish376Date(today),
    cashYuan: cash, menuCount: book.menuCount,
    libraryCount: book.libraryCount, offMenuCount: book.offMenuCount,
    knownCount: book.knownCount, soldTodayTotal: book.soldTodayTotal,
    dayMarginTotal: book.dayMarginTotal,
    rows: book.rows, worst: worst,
    selId: sel ? sel.dishId : '', sel: sel,
    step: sel ? _dish376Step(sel, today, cash) : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _dish376Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try {
    gate = governanceMajorExecuteGate('invest', fee, opts,
      { boardCheck: true, boardConsume: true });
  } catch (e) {
    return { ok: false, reason: 'gate', cost: fee,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' +
      _dish376Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _dish376GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _dish376GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：试吃改良只从这里走，misc 科目。
 * 付不出去整笔不动。 */
function _dish376PayCompany(total, why, dishId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'dish376', id: dishId }, memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手动作：试吃改良一轮（两步确认） ---------- */
function dish376Taste(dishRef, confirmed, opts) {
  var P = _dish376Params;
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  if (dishRef == null || !String(dishRef)) {
    return _dish376Reject('dish',
      '没认出给哪道菜试吃改良，先从排行里选一道再办，钱一分没动。');
  }
  var today = _dish376Day();
  var view = dish376View(dishRef);
  var row = view.sel;
  if (!row || (row.dishId !== String(dishRef) && row.name !== String(dishRef))) {
    return _dish376Reject('dish',
      '菜单上没认出「' + String(dishRef).slice(0, 40) +
      '」这道菜，先从排行里选一道再办，钱一分没动。');
  }
  var step = _dish376Step(row, today, view.cashYuan);
  if (!step.canTaste) {
    return _dish376Reject('taste',
      '「' + row.name + '」这一轮先试吃不了：' + step.why + '，钱一分没动。',
      { dishId: row.dishId, totalYuan: step.totalYuan });
  }
  if (confirmed !== true) {
    _dish376Confirm = row.dishId;
    _dish376SelId = row.dishId;
    return _dish376Reject('confirm',
      '真要给「' + row.name + '」做一轮试吃改良吗？眼下售价 ' +
      _dish376Yuan2(row.price) + '、单份食材钱 ' +
      _dish376Yuan2(row.unitCost) + '、日均卖约 ' + row.avgSold +
      ' 份，一天毛利约 ' + _dish376Money(row.dayMargin) +
      '（' + row.levelLabel + '）。厨师与试吃组织的工时 ' +
      _dish376Money(step.baseYuan) + '、六十份试吃食材 ' +
      _dish376Money(step.sampleYuan) + '，一共 ' +
      _dish376Money(step.totalYuan) +
      '，钱从公司现金出。试吃只记这一笔，不改售价不改配方不添销量，改良成不成照常走菜品与门店的账。想好了再确认，什么都还没变。',
      { needConfirm: true, dishId: row.dishId, dishName: row.name,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _dish376Gate(step.totalYuan, gateOpts, '这一轮试吃改良');
  if (gate) { _dish376Msg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _dish376HasState();
  var st = _dish376Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.dish376; } catch (e) {}
    }
  };
  if (!st) {
    _dish376GateRollback(gateOpts);
    return _dish376Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍这道菜的账与现金，对不上整笔不动 */
  var fresh = dish376View(row.dishId);
  var freshRow = fresh.sel;
  var freshStep = freshRow
    ? _dish376Step(freshRow, today, fresh.cashYuan) : null;
  if (!freshRow || freshRow.dishId !== row.dishId ||
      !freshStep.canTaste ||
      freshRow.price !== row.price ||
      freshRow.unitCost !== row.unitCost ||
      freshRow.avgSold !== row.avgSold ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _dish376GateRollback(gateOpts);
    return _dish376Reject('taste',
      '「' + row.name + '」眼下的账和刚才对不上，先不试吃，钱一分没动。',
      { dishId: row.dishId });
  }
  row = freshRow;
  step = freshStep;
  st = _dish376Peek() || st;
  var seq = _dish376NextSeq(st);
  var docNo = 'SC-' + _dish376Ymd(today) + '-' + String(seq).padStart(3, '0');
  /* 台账里的一天毛利与毛利率照清洗同一套算法现算，免
   * 得付了钱、记录却因对不平被清洗丢掉、冷却失效。 */
  var dayMarginBefore = Math.round(
    row.avgSold * (row.price - row.unitCost));
  var marginRateBefore = _dish376Round1(
    (row.price - row.unitCost) / row.price * 100);
  var basis = '「' + row.name + '」售价 ' + _dish376Yuan2(row.price) +
    '、单份食材钱 ' + _dish376Yuan2(row.unitCost) + '、日均卖约 ' +
    row.avgSold + ' 份，一天毛利约 ' + _dish376Money(row.dayMargin) +
    '（' + row.levelLabel + '）；亲手试吃改良一轮，工时 ' +
    _dish376Money(step.baseYuan) + '、六十份试吃食材 ' +
    _dish376Money(step.sampleYuan) +
    '，钱从公司现金出，不改售价不改配方不添销量。';
  var why = '试吃改良 「' + row.name + '」 ' + P.servings +
    ' 份（单号 ' + docNo + '）';
  if (!_dish376PayCompany(step.totalYuan, why, row.dishId)) {
    undoKey();
    _dish376GateRollback(gateOpts);
    return _dish376Reject('settle',
      '这一轮试吃的钱没能付出去，试吃没办成，钱一分没动，稍后再试。',
      { dishId: row.dishId });
  }
  _dish376GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'dish376-' + seq, docNo: docNo, kind: 'taste',
    dishId: row.dishId, dishName: row.name, servings: P.servings,
    priceBefore: row.price, unitCostBefore: row.unitCost,
    avgSoldBefore: row.avgSold, soldTodayBefore: row.soldToday,
    dayMarginBefore: dayMarginBefore,
    marginRateBefore: marginRateBefore,
    baseYuan: step.baseYuan, sampleYuan: step.sampleYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _dish376Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _dish376Confirm = '';
  _dish376SelId = row.dishId;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('菜品研发', '研发组',
        '亲手给「' + row.name + '」做了一轮试吃改良，花了 ' +
        _dish376Money(step.totalYuan) + '（单号 ' + docNo +
        '）；试吃时一天毛利约 ' + _dish376Money(row.dayMargin) +
        '，改良成不成照常看客人买不买账。', '经营');
    }
  } catch (e) {}
  _dish376Msg = '✓ ' + _dish376Date(today) + '，给「' + row.name +
    '」做了一轮试吃改良（单号 ' + docNo + '），花了 ' +
    _dish376Money(step.totalYuan) + '（工时 ' +
    _dish376Money(step.baseYuan) + '、六十份试吃食材 ' +
    _dish376Money(step.sampleYuan) +
    '）；试吃时一天毛利约 ' + _dish376Money(row.dayMargin) +
    '，往后回看与眼下对照。同一道菜隔二十一天再试吃下一轮。';
  return {
    ok: true, docNo: docNo, dishId: row.dishId, dishName: row.name,
    servings: P.servings, baseYuan: step.baseYuan,
    sampleYuan: step.sampleYuan, totalYuan: step.totalYuan,
    priceBefore: row.price, unitCostBefore: row.unitCost,
    avgSoldBefore: row.avgSold, dayMarginBefore: dayMarginBefore,
    marginRateBefore: marginRateBefore,
    dateTxt: _dish376Date(today), basis: basis, msg: _dish376Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function dish376Act(act, arg, confirmed) {
  if (act === 'taste') {
    var a = arg && typeof arg === 'object' ? arg : {};
    return dish376Taste(a.dishId != null ? a.dishId : a.dishName,
      confirmed === true, { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，排行慢慢看。' };
}

/* ---------- 卡片：哪道菜最不挣钱（只看不落键） ---------- */
function _dish376BtnStyle(disabled, active) {
  return 'box-sizing:border-box;max-width:100%;min-height:44px;' +
    'padding:8px 14px;margin:4px 6px 4px 0;white-space:normal;' +
    'overflow-wrap:anywhere;text-align:center;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:' + (active
      ? 'linear-gradient(165deg,rgba(96,74,34,.95),rgba(74,56,26,.95))'
      : 'linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92))') +
    ';color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _dish376HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _dish376SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _dish376Row(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _dish376Esc(label) +
    (note ? ' <span style="' + _dish376SubStyle() + '">' +
      _dish376Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _dish376Esc(amountTxt) + '</span></div>';
}
function dish376CardHTML() {
  var view = dish376View();
  var html = '<div class="dish376-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _dish376SubStyle() + '">' +
    '研发组把菜单上的菜按一天挣的毛利从低到高摆开：哪道菜卖得热闹却不挣钱、哪道菜卖一份亏一份；' +
    '最不挣钱的那道，就亲手给它做一轮试吃改良。' +
    '</div>';
  if (_dish376Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _dish376Esc(_dish376Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _dish376Esc(view.text) + '</div>';
  html += '<div style="' + _dish376HeadStyle() + '">● 一天毛利排行（低的在前）</div>';
  if (!view.rows.length) {
    html += '<div style="' + _dish376SubStyle() + ';padding:2px 0">' +
      '菜单上在卖的菜暂缺，排行先摆不出来。</div>';
  }
  view.rows.forEach(function (r, i) {
    var active = r.dishId === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _dish376Row(r.mark + ' 第' + (i + 1) + ' · 「' + r.name + '」',
      r.dayMargin == null ? '一天毛利暂缺'
        : '一天约 ' + _dish376Money(r.dayMargin) + ' · ' + r.levelLabel,
      (r.cat ? r.cat + '，' : '') +
        (r.price == null ? '售价暂缺' : '售价 ' + _dish376Yuan2(r.price)) +
        (r.unitCost == null ? '，食材钱暂缺'
          : '，单份食材钱 ' + _dish376Yuan2(r.unitCost)) +
        (r.avgSold == null ? '，销量暂缺' : '，日均卖约 ' + r.avgSold + ' 份'));
    html += '<div style="' + _dish376SubStyle() + ';padding:2px 0">' +
      _dish376Esc(r.reasons.join('；')) + '。</div>';
    html += '<button type="button" data-dish376-act="sel:' +
      encodeURIComponent(r.dishId) + '" aria-pressed="' +
      (active ? 'true' : 'false') + '" style="' +
      _dish376BtnStyle(false, active) + '">' +
      (active ? '● 正在看这道菜' : '◆ 看这道菜') + ' · 「' +
      _dish376Esc(r.name) + '」</button>';
    html += '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _dish376SubStyle() + ';padding:2px 0">' +
      _dish376Esc(m) + '</div>';
  });
  /* 试吃改良一轮 */
  if (view.sel && view.step) {
    var sel = view.sel, s = view.step;
    html += '<div style="' + _dish376HeadStyle() + '">¥ 试吃改良 · 「' +
      _dish376Esc(sel.name) + '」</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '厨师试做、请客人试吃、照反馈改一轮，钱从公司现金出；试吃只记这一笔，不改售价不改配方不添销量，改良成不成照常看客人买不买账。' +
      '</div>';
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (_dish376Confirm === sel.dishId) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要给「' + _dish376Esc(sel.name) +
        '」做一轮试吃改良吗？一共 ' + _dish376Money(s.totalYuan) +
        '，钱从公司现金出。</span>';
      html += '<button type="button" data-dish376-act="yes:' +
        encodeURIComponent(sel.dishId) + '" style="' +
        _dish376BtnStyle(false, true) + '">¥ 就这样试吃</button>';
      html += '<button type="button" data-dish376-act="no" style="' +
        _dish376BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-dish376-act="ask:' +
        encodeURIComponent(sel.dishId) + '"' +
        (s.canTaste ? '' : ' disabled') + ' style="' +
        _dish376BtnStyle(!s.canTaste, false) + '">¥ 试吃改良一轮 · ' +
        _dish376Money(s.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _dish376SubStyle() + ';padding:2px 0">' +
      '工时 ' + _dish376Money(s.baseYuan) + '、六十份试吃食材 ' +
      _dish376Money(s.sampleYuan) + '；' + _dish376Esc(s.why) + '。</div>';
  }
  /* 回看对照 */
  html += '<div style="' + _dish376HeadStyle() + '">☰ 回看近一个月试吃</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _dish376Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _dish376SubStyle() + ';padding:2px 0">' +
      _dish376Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function dish376Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _dish376Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = dish376CardHTML(); dish376Bind(root); }
  };
  root.querySelectorAll('[data-dish376-act]').forEach(function (b) {
    if (b._dish376Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._dish376Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-dish376-act') || '');
      var r = null;
      var parts = act.split(':');
      var dishId = '';
      try { dishId = decodeURIComponent(parts.slice(1).join(':')); }
      catch (e) { dishId = parts.slice(1).join(':'); }
      if (parts[0] === 'sel') {
        _dish376SelId = dishId;
        _dish376Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = dish376Taste(dishId);
        if (!r || !r.needConfirm) _dish376Confirm = '';
      } else if (parts[0] === 'yes') {
        r = dish376Taste(dishId, true, { founderConfirmed: true });
        _dish376Confirm = '';
      } else if (act === 'no') {
        _dish376Confirm = '';
        done('先不试吃，钱还留在公司现金里，菜照常卖。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function dish376Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>哪道菜最不挣钱</h4><div id="dish376CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#dish376CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = dish376CardHTML();
    dish376Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 哪道菜最不挣钱结束 v3.76 ================= */
