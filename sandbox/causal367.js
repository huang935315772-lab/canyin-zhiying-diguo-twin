/* ================= 食安这件事怎么传到账上（sandbox/causal367.js）v3.67 =================
 * 因果第六链，接着食材、天气、街坊收入、开店扩张、建设往下走：这一回摆的是食安。一家店后厨挂着事、客人
 * 投诉攒下来，先是监管那边记下线索、排巡查，再是核查、立案、调查、认定，街坊嘴里跟着传，最后落到这
 * 家店的账上——客人还来不来、营收利润剩多少、罚款整改费记在哪。本卡把五步摆清：源头食安档案与投诉抽检
 * 线索 → 监管核查立案认定 → 街坊口碑与媒体动静 → 落到门店与集团账 → 你能插手。只摆这一条链，其余逐版
 * 轮动，不假装做完。投诉不等于违法，线索只是核查的起点，认定以查实的证据为准；风险分级只定监管盯得紧不
 * 紧，不是处罚依据。机构按自己的计划办事，卡上没有指挥机构、改排期的入口。
 *
 * 读数从哪来（只读现账，不另造一本、不另造算法）：
 *   - 源头读食安档案与合规现账：许可证、健康证、进货
 *     追溯、自查整改、冷藏留样临期各挂着什么事，照合规与食品安全中心那张卡（reg364View）与门店合规
 *     现账（compliance360View）原账摆；健康分、顾客评分照原账，健康分低出食品安全线索、评分低出消费
 *     者投诉线索，照监管现账的门槛摆。抽检哪天抽了什么、结果如何，眼下没有一本账逐笔记着，卡上明说
 *     暂缺，只认巡查排期与风险分级，不编抽检结果。
 *   - 监管那一步读自主巡查现账（reg366View）：辖区、
 *     风险分级、下一轮巡查哪天、这一轮先看什么、线索与案件走到哪一步、可能有哪几种结果，都照原账
 *     摆。核查后可能未发现违法、不予立案，也可能证据不足继续核查，查实一般问题责令整改，查实严重问
 *     题依法罚款、停业整顿——多结果摆在眼前，本卡不替监管下认定、不改案件状态。
 *   - 街坊口碑读顾客评分与品牌声量现账（brand344View
 *     的口碑走向、声量热度：逐单评价评分差评占比、竞
 *     品舆情热度走向），在场才读；不在场或没记上数就
 *     明说暂缺，不拿评分硬编一个口碑分。媒体哪天报了
 *     什么、传多远，眼下没有一本账逐篇记着，明说暂
 *     缺，只认口碑与舆情现账有的那截。口碑只是大家对
 *     牌子的看法，不直接产生现金，本卡不把口碑折成钱
 *     再加进营收。
 *   - 这家店的账读门店现账（今天结账客人、营收、客单
 *     价）与单店一单账（unitecon355StoreView，在场才
 *     读）：本月营收、估算单量、食材人工租金水电、经
 *     营利润。罚款与整改费照案件现账摆：罚款认定当时
 *     已从公司现金缴纳、记在监管账上，整改费安排整改
 *     时才付，本卡只对照摆出来，不在门店账上重复扣一
 *     遍，也不把罚款再算进利润里扣第二回。读不到明说
 *     暂缺，不编利润。
 *   - 区域各算各：每座城的店数、今天客人、营收、挂着
 *     事的店数按那座城自己的账算，广州一家店出食安的
 *     事不会让上海的店跟着少客；给一家店交材料、安排
 *     整改只动这家店，别的店客人、评分与案件一分不
 *     变。公开说明是给整个牌子说话，管的是牌子口碑，
 *     不改任何一家店的案件与评分。
 *   - 防双计：提交材料认定的罚款、安排整改的整改费、
 *     公开说明的钱，只在办的那一次从公司现金出、记在
 *     各自原账上，本卡只记一笔追踪台账对照，不再扣第
 *     二遍；罚款已记账的只对照，整改费没安排就不算已
 *     花；口碑变化不折钱，客人营收的变化只对照不全算
 *     在一次插手头上。
 *
 * 老板亲手干预经现成的三处出口，在场才可办：有线索待
 * 核查，亲手提交核查材料配合核查（透传 reg366Act 的
 * 'submit'，它不在场时退到 reg364Act 的 'submit' 交整
 * 改材料留档；认定一般问题责令整改不罚款，认定严重问
 * 题罚款当场从公司现金缴纳，多少由监管那边认定）；认
 * 定责令整改了，亲手安排整改（透传 reg366Act 的
 * 'rectify'，整改费照案件现账，改完等监管复查）；街坊
 * 那边传开了，亲手公开说明并回访客人稳口碑（透传品牌
 * 声量那边的 brand344Care，花多少管到哪天照那本账）。
 * 办成后本卡记一笔追踪台账：哪天插的手、哪家店、当时
 * 几条线索几件案件、评分健康分客人营收利润多少、花了
 * 多少、哪天回看。回看只对照：交材料的看案件走到哪一
 * 步，安排整改的看复查结案没有，公开说明的看口碑评分
 * 与客人营收跟插手那天比怎么样，明说日子不一样、只对
 * 照不把涨跌全算在这一次头上，不另结一笔钱。拒绝零副
 * 作用（本卡台账与现金而言）：假店、没认出的动作、监
 * 管或品牌那本账不在场、没有线索或案件、冷却没到、现
 * 金不够、大额没亲手确认，一律整笔不动，台账不记。
 *
 * 状态挂 GAME.state.cross.causal367（随全量克隆进存
 * 档，存档格式仍为 1），懒种子：只看卡、选店都不落
 * 键，第一次真交材料、真安排整改或真公开说明办成才落
 * 键；旧档没有这一格照常打开，开局零变化。看卡时合
 * 规、监管、品牌、单店那几本账顺手清洗的懒种子，本卡
 * 看完原样放回，只看一眼不改账。读档清洗只认白名单字
 * 段，原型键和多余格子写不进来，未来的日子收回。文案
 * 只写游戏世界的事，日期一律年月日，按钮不小于 44px，
 * 涨跌与结果带字带形不只靠颜色，卡面深玻璃、暖象牙、
 * 墨绿、黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 compliance360.js、gov352.js、
 *     reg364.js、reg366.js、causal366.js 之后（档案、
 *     线索、案件、巡查排期读那几本现账，交材料与安排
 *     整改透传 reg366Act），brand-ops.js 与
 *     unitecon355.js 在场更好（口碑舆情与本月利润读得
 *     到），任一不在场也守卫降级、明说暂缺；监管账不
 *     在场不能交材料安排整改，品牌账不在场不能公开说
 *     明。
 *   - 界面：总部总览、法务合规中心或单店详情挂
 *     causal367Mount(el, 店id) 一行（自带选店、五步追
 *     踪、各城对照、三项干预按钮与结果回看，第三个参
 *     数可给整页重画回调）；或摆 causal367CardHTML(店
 *     id) 后 causal367Bind(box, 重画函数) 绑按钮。只读
 *     数据调 causal367View(店id)，干预调
 *     causal367Act(店id, 'submit'|'rectify'|'statement',
 *     opts)，opts 原样透传给那三处出口（大额确认等）。
 *   - 日界：不需要。巡查排期、案件复查、口碑管期仍走
 *     监管与品牌那两本账自己的日推进，本卡回看时按日
 *     子读现账现算，不靠日推进扣钱。
 *   - 读档后调 causal367Restore(存档里的
 *     cross.causal367，旧档传 undefined 清残留）。
 * 函数名查重：causal367 / _causal367 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过，node_modules 除
 * 外）。 */
var _causal367Params = {
  entryCap: 60,      /* 追踪台账留最近这么多笔 */
  reviewDays: 7,     /* 交材料、安排整改后隔这么多天回看 */
};
var _causal367SelStore = null;  /* 卡上点选的门店，只存页面变量 */
var _causal367Msg = '';

/* ---------- 小工具 ---------- */
function _causal367Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _causal367Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _causal367Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _causal367Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _causal367Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _causal367DocNo(seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return 'SA-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _causal367Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，台账记录不会因为序号太长被清洗丢掉。 */
function _causal367NextSeq(st0) {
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
function _causal367BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _causal367HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.causal367 &&
      typeof GAME.state.cross.causal367 === 'object' &&
      !Array.isArray(GAME.state.cross.causal367));
  } catch (e) { return false; }
}
function _causal367Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
/* 坏档清洗（v3.77 与 v3.73 模板统一）：只认白名单字段，未来的日子收回今天，回看日
 * 收在插手后四十天内，原型键和多余格子一律丢掉。交材料
 * 认定一般问题不花钱，花的钱可以是零。清洗的是副本，
 * 原账一个字不动。 */
function _causal367Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _causal367Day();
  var entries = [];
  /* 全量筛：整本扫完、验真排序后才去重截断，前面堆多少
   * 假记录也挤不掉真记录。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '');
    var docM = /^SA-(\d{8})-(\d{3,9})$/.exec(docNo);
    if (!docM) return;
    if (o.kind !== 'submit' && o.kind !== 'rectify' &&
        o.kind !== 'statement') return;
    if (_causal367BadId(o.storeId)) return;
    if (!(typeof o.storeId === 'number' && isFinite(o.storeId)) &&
        !(typeof o.storeId === 'string' && o.storeId.length <= 64)) return;
    if (!(typeof o.cost === 'number' && isFinite(o.cost) && o.cost >= 0)) return;
    var cost = Math.round(Math.min(100000000, o.cost));
    var day = Math.min(today, Math.round(_causal367Num(o.day, 0, 100000, 0)));
    if (!(day >= 1) || docM[1] !== _causal367Ymd(day)) return;
    var reviewDay = Math.round(_causal367Num(o.reviewDay, day, day + 40, day + 7));
    var baseNum = function (v, hi) {
      return (typeof v === 'number' && isFinite(v) && v >= 0)
        ? Math.round(Math.min(hi, v)) : null;
    };
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: o.kind,
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      city: String(o.city || '').slice(0, 12),
      zone: String(o.zone || '').slice(0, 40),
      actionName: String(o.actionName || '').slice(0, 24),
      cost: cost,
      clueCount: baseNum(o.clueCount, 100000),
      openCaseCount: baseNum(o.openCaseCount, 100000),
      health: baseNum(o.health, 100),
      rating10: baseNum(o.rating10, 50),
      todayCust: baseNum(o.todayCust, 1000000),
      revenueYuan: baseNum(o.revenueYuan, 100000000),
      fineYuan: baseNum(o.fineYuan, 100000000),
      profitYuan: (typeof o.profitYuan === 'number' && isFinite(o.profitYuan))
        ? Math.round(_causal367Num(o.profitYuan, -100000000, 100000000, 0)) : null,
      day: day, reviewDay: reviewDay,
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
  if (entries.length > _causal367Params.entryCap) {
    entries = entries.slice(0, _causal367Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    seqSeen = Math.max(seqSeen, seqOf(o));
  });
  return {
    v: 1,
    /* 序号封顶九位：存档里塞再大的数也撑不爆下一张单号。 */
    seq: Math.min(999999999, Math.max(seqSeen,
      Math.round(_causal367Num(st.seq, 0, 999999999, entries.length)))),
    engagedDay: Math.min(today,
      Math.round(_causal367Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _causal367Peek() {
  if (!_causal367HasState()) return null;
  try {
    return _causal367Clean(
      JSON.parse(JSON.stringify(GAME.state.cross.causal367)));
  } catch (e) { return null; }
}
function _causal367Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_causal367HasState()) {
    GAME.state.cross.causal367 = _causal367Blank(_causal367Day());
  }
  var clean = _causal367Peek();
  if (clean) GAME.state.cross.causal367 = clean;
  return GAME.state.cross.causal367;
}
/* 读档后以存档为准：传存档里的 causal367，旧档传
 * undefined 删掉残留，不串档。 */
function causal367Restore(saved) {
  if (arguments.length === 0) return _causal367Peek();
  _causal367Msg = '';
  _causal367SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.causal367 =
      _causal367Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.causal367;
  }
  return _causal367Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _causal367Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_causal367BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _causal367Store(storeId) {
  var hit = null;
  _causal367Stores().forEach(function (s) {
    if (String(s.id) === String(storeId)) hit = s;
  });
  return hit;
}
function _causal367Open(store) {
  return !!store && store.status !== '停业整顿' && store.status !== '已关闭' &&
    store.status !== '已关店' && store.status !== '装修中' &&
    store.status !== 'closed';
}
function _causal367Cash() {
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.money &&
        isFinite(+GAME.state.money.cash)) {
      return Math.round(+GAME.state.money.cash);
    }
  } catch (e) {}
  return null;
}
/* 看卡时那几本账顺手清洗自己那一格，只看卡不该改账：读
 * 之前把 cross 与 eco 原样记下，读完放回去。同步读数，
 * 中间没有别的事插进来，放回是安全的。真交材料、真安
 * 排整改、真公开说明（causal367Act）不走这里，钱和安
 * 排真落账。 */
function _causal367ReadOnly(fn) {
  var state = null;
  try { state = (typeof GAME !== 'undefined' && GAME) ? GAME.state : null; }
  catch (e) { state = null; }
  if (!state || typeof state !== 'object') return fn();
  var snap = function (key) {
    var had = !!(state[key] && typeof state[key] === 'object' &&
      !Array.isArray(state[key]));
    var copy = null;
    if (had) {
      try { copy = JSON.stringify(state[key]); } catch (e) { copy = null; }
    }
    return { had: had, copy: copy };
  };
  var crossSnap = snap('cross');
  var ecoSnap = snap('eco');
  try {
    return fn();
  } finally {
    try {
      [['cross', crossSnap], ['eco', ecoSnap]].forEach(function (pair) {
        if (!pair[1].had) delete state[pair[0]];
        else if (pair[1].copy != null) state[pair[0]] = JSON.parse(pair[1].copy);
      });
    } catch (e) {}
  }
}
/* 那几本现账在场才读，读不到返回空，卡上明说暂缺。 */
function _causal367Reg364(store) {
  try {
    if (typeof reg364View === 'function') {
      var v = reg364View(store.id);
      if (v && typeof v === 'object' && v.store &&
          String(v.store.id) === String(store.id)) return v;
    }
  } catch (e) {}
  return null;
}
function _causal367Reg366(store) {
  try {
    if (typeof reg366View === 'function') {
      var v = reg366View(store.id);
      if (v && typeof v === 'object' && v.store &&
          String(v.store.id) === String(store.id)) return v;
    }
  } catch (e) {}
  return null;
}
function _causal367Compliance(store) {
  try {
    if (typeof compliance360View === 'function') {
      var v = compliance360View(store.id);
      if (v && typeof v === 'object' && v.store &&
          String(v.store.id) === String(store.id)) return v;
    }
  } catch (e) {}
  return null;
}
function _causal367Brand() {
  try {
    if (typeof brand344View === 'function') {
      var v = brand344View();
      if (v && typeof v === 'object' && Array.isArray(v.readings)) return v;
    }
  } catch (e) {}
  return null;
}
function _causal367Ticket(store) {
  var revenue = (store && typeof store.revenue === 'number' &&
    isFinite(store.revenue) && store.revenue > 0)
    ? Math.round(store.revenue) : null;
  var todayCust = (store && typeof store.todayCust === 'number' &&
    isFinite(store.todayCust) && store.todayCust >= 0)
    ? Math.round(store.todayCust) : null;
  return {
    revenueYuan: revenue, todayCust: todayCust,
    ticketYuan: (revenue && todayCust > 0)
      ? Math.round(revenue / todayCust) : null,
  };
}
function _causal367RatingOf(store, cv, v364, v366) {
  var cands = [cv && cv.rating, v364 && v364.complaint && v364.complaint.rating,
    v366 && v366.complaint && v366.complaint.rating,
    store && store.rating];
  for (var i = 0; i < cands.length; i++) {
    if (typeof cands[i] === 'number' && isFinite(cands[i])) {
      return Math.round(_causal367Num(cands[i], 0, 5, 0) * 10) / 10;
    }
  }
  return null;
}
function _causal367HealthOf(store, cv) {
  var cands = [cv && cv.health, store && store.health];
  for (var i = 0; i < cands.length; i++) {
    if (typeof cands[i] === 'number' && isFinite(cands[i])) {
      return Math.round(_causal367Num(cands[i], 0, 100, 0));
    }
  }
  return null;
}

/* 一笔插手到今天的结果：回看日到了就拿现账对照，只对照
 * 不另结钱；还没到就明说哪天回来对。 */
function _causal367Outcome(entry, today) {
  if (today < entry.reviewDay) {
    return { done: false,
      text: '● 已经办好，' + _causal367Date(entry.reviewDay) +
        '回来对结果，先不编好坏。' };
  }
  return _causal367ReadOnly(function () {
    var store = _causal367Store(entry.storeId);
    if (!store) {
      return { done: true,
        text: '● 回看的日子到了，这家店找不着了，结果先对不了，不编数。' };
    }
    var tk = _causal367Ticket(store);
    var v366 = _causal367Reg366(store);
    var v364 = v366 ? null : _causal367Reg364(store);
    var cv = _causal367Compliance(store);
    var rating = _causal367RatingOf(store, cv, v364, v366);
    var cases = (v366 && v366.cases) || (v364 && v364.cases) || null;
    var clues = (v366 && v366.clues) || (v364 && v364.clues) || null;
    var openCases = cases
      ? cases.filter(function (c) { return c.status !== 'closed'; }).length
      : null;
    var caseTxt = cases
      ? '眼下监管那边有 ' + cases.length + ' 件这家店的事，其中 ' +
        openCases + ' 件还没结案'
      : '监管案件暂缺，先不对案件';
    var custTxt = (entry.todayCust != null && tk.todayCust != null
      ? '结账客人从插手那天约 ' + entry.todayCust + ' 人到今天约 ' +
        tk.todayCust + ' 人'
      : '结账客人暂缺，先不对人数') +
      (entry.revenueYuan != null && tk.revenueYuan != null
        ? '，营收从约 ' + _causal367Money(entry.revenueYuan) +
          ' 到约 ' + _causal367Money(tk.revenueYuan)
        : '，营收暂缺');
    var ratingTxt = (entry.rating10 != null && rating != null
      ? '顾客评分从插手那天 ' + (entry.rating10 / 10).toFixed(1) +
        ' 分到今天 ' + rating.toFixed(1) + ' 分'
      : '顾客评分暂缺，先不对评分');
    var tail = '。日子不一样、店里店外事也多，只对照给你看，' +
      '不把变化全算在这一回插手头上，也不另结一笔钱。';
    if (entry.kind === 'submit') {
      return { done: true,
        text: '✓ ' + _causal367Date(entry.reviewDay) + '回看：' +
          entry.storeName + '交上去的材料，' + caseTxt +
          (clues ? '，待核查线索 ' + clues.length + ' 条' : '') +
          '；' + ratingTxt + '，' + custTxt +
          '。认定、复查、结案由监管那边按程序办' + tail };
    }
    if (entry.kind === 'rectify') {
      var rectifying = cases
        ? cases.filter(function (c) {
            return c.status === 'rectifying'; }).length : null;
      return { done: true,
        text: '✓ ' + _causal367Date(entry.reviewDay) + '回看：' +
          entry.storeName + '安排的整改，' + caseTxt +
          (rectifying != null
            ? '，其中 ' + rectifying + ' 件整改中等复查' : '') +
          '；' + ratingTxt + '，' + custTxt +
          '。复查过没过、结没结案由监管那边说了算' + tail };
    }
    var brand = _causal367Brand();
    var rep = null;
    if (brand) {
      brand.readings.forEach(function (r) {
        if (r && r.id === 'reputation') rep = r;
      });
    }
    return { done: true,
      text: '✓ ' + _causal367Date(entry.reviewDay) + '回看：公开说明之后，' +
        (rep && rep.present
          ? '口碑走向是' + rep.headline + '；' : '口碑走向暂缺；') +
        entry.storeName + ratingTxt + '，' + custTxt +
        '。口碑只是大家对牌子的看法，不直接产生现金' + tail };
  });
}

/* ---------- 追踪视图（只看不落键） ---------- */
function causal367View(storeId) {
  var today = _causal367Day();
  var base = {
    known: false, day: today, dateTxt: _causal367Date(today),
    store: null,
    stores: _causal367Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店'),
        city: String(s.city || ''), zone: String(s.zone || '') };
    }),
    source: null, regulator: null, reputation: null, impact: null,
    regions: [], chain: [],
    actions: [], canAct: false, whyNot: '',
    entries: [], missing: [], text: '',
  };
  var st = _causal367Peek();
  if (st) {
    base.entries = st.entries.map(function (o) {
      var oc = _causal367Outcome(o, today);
      return {
        docNo: o.docNo, kind: o.kind, storeId: o.storeId,
        storeName: o.storeName, city: o.city, zone: o.zone,
        actionName: o.actionName, cost: o.cost,
        clueCount: o.clueCount, openCaseCount: o.openCaseCount,
        health: o.health, rating10: o.rating10,
        todayCust: o.todayCust, revenueYuan: o.revenueYuan,
        fineYuan: o.fineYuan, profitYuan: o.profitYuan,
        day: o.day, dateTxt: _causal367Date(o.day),
        reviewDay: o.reviewDay, reviewTxt: _causal367Date(o.reviewDay),
        basis: o.basis, outcomeTxt: oc.text, outcomeDone: oc.done,
      };
    });
  }
  var wantStore = (storeId != null && storeId !== '')
    ? storeId : _causal367SelStore;
  var store = (wantStore != null && wantStore !== '')
    ? _causal367Store(wantStore) : (_causal367Stores()[0] || null);
  if (!store) {
    base.text = (wantStore != null && wantStore !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看食安怎么传到账上。'
      : '眼下还没有门店，等第一家店开起来再看食安怎么传到账上。';
    base.missing.push(base.text);
    base.whyNot = base.text;
    return base;
  }
  var tk = _causal367Ticket(store);
  base.store = { id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''),
    area: (typeof store.area === 'number' && isFinite(store.area))
      ? store.area : null,
    revenueYuan: tk.revenueYuan, todayCust: tk.todayCust,
    ticketYuan: tk.ticketYuan, open: _causal367Open(store) };
  return _causal367ReadOnly(function () {
    return _causal367Build(base, store, today, tk);
  });
}
function _causal367Build(base, store, today, tk) {
  var openStores = _causal367Stores().filter(_causal367Open);
  var cashYuan = _causal367Cash();
  var v364 = _causal367Reg364(store);
  var v366 = _causal367Reg366(store);
  var cv = _causal367Compliance(store);
  var brand = _causal367Brand();
  var health = _causal367HealthOf(store, cv);
  var rating = _causal367RatingOf(store, cv, v364, v366);
  var clues = (v366 && Array.isArray(v366.clues)) ? v366.clues
    : (v364 && Array.isArray(v364.clues)) ? v364.clues : null;
  var cases = (v366 && Array.isArray(v366.cases)) ? v366.cases
    : (v364 && Array.isArray(v364.cases)) ? v364.cases : null;
  var openCases = cases
    ? cases.filter(function (c) { return c.status !== 'closed'; }) : null;
  var orderedCases = cases
    ? cases.filter(function (c) { return c.status === 'ordered'; }) : null;
  var risk = (v366 && v366.risk) || (v364 && v364.risk) || null;
  var complaint = (v366 && v366.complaint) || (v364 && v364.complaint) || null;

  /* 源头：食安档案、健康分评分、投诉与抽检线索 */
  var archive = (v364 && Array.isArray(v364.archive)) ? v364.archive : null;
  var hanging = archive
    ? archive.filter(function (a) {
        return a && a.known && a.level != null && a.level >= 2;
      }).map(function (a) { return String(a.name || ''); })
    : null;
  var archiveKnown = archive
    ? archive.filter(function (a) { return a && a.known; }).length : null;
  base.source = {
    known: !!(archive || cv || health != null || rating != null),
    archiveKnown: archiveKnown,
    archiveTotal: archive ? archive.length : null,
    hanging: hanging,
    health: health, rating: rating,
    riskScore: cv ? cv.riskScore : null,
    riskLevelName: cv ? String(cv.riskLevelName || '') : '',
    overallTxt: cv ? String(cv.overallTxt || '') : '',
    expiredCount: cv ? cv.expiredCount : null,
    due30Count: cv ? cv.due30Count : null,
    grade: risk ? risk.grade : null,
    gradeTxt: risk ? String(risk.gradeTxt || '') : '',
    complaintText: complaint ? String(complaint.text || '') : '',
    clueCount: clues ? clues.length : null,
    samplingKnown: false,
  };
  base.missing.push('抽检哪天抽了什么、结果如何，眼下没有一本账逐笔记着，' +
    '暂缺不编；这里只认巡查排期、风险分级与线索案件现账。');
  if (!archive && !cv) {
    base.missing.push(base.store.name +
      '食安档案的账暂缺，许可证、健康证、冷藏留样挂着什么事先判不了，不编档案。');
  } else if (!archive) {
    base.missing.push(base.store.name +
      '食安档案那一页暂缺，只照合规现账摆健康分、评分与食安风险。');
  }
  if (health == null) {
    base.missing.push(base.store.name + '健康分的账暂缺，食品安全线索先判不了。');
  }
  if (rating == null) {
    base.missing.push(base.store.name + '顾客评分的账暂缺，投诉多不多先判不了。');
  }

  /* 监管：辖区、巡查排期、线索案件走到哪一步、多结果 */
  var patrol = (v366 && v366.patrol) ? v366.patrol : null;
  var jurisdiction = (v366 && v366.jurisdiction) || null;
  var procedure = (v366 && v366.procedure) ||
    (v364 && v364.flow) || null;
  var fineYuan = null, rectifyDueYuan = null;
  if (cases) {
    fineYuan = 0; rectifyDueYuan = 0;
    cases.forEach(function (c) {
      if (typeof c.fineYuan === 'number' && isFinite(c.fineYuan)) {
        fineYuan += Math.max(0, Math.round(c.fineYuan));
      }
      if (c.status === 'ordered' &&
          typeof c.rectifyCost === 'number' && isFinite(c.rectifyCost)) {
        rectifyDueYuan += Math.max(0, Math.round(c.rectifyCost));
      }
    });
  }
  base.regulator = {
    known: !!(v366 || v364),
    agencyName: jurisdiction ? String(jurisdiction.agencyName || '') : '',
    baseName: jurisdiction ? String(jurisdiction.baseName || '') : '',
    patrolNextTxt: patrol ? String(patrol.nextDateTxt || '') : '',
    patrolDaysUntil: patrol ? patrol.daysUntil : null,
    cycleDays: patrol ? patrol.cycleDays : null,
    focus: patrol && Array.isArray(patrol.focus) ? patrol.focus.slice() : [],
    clues: clues ? clues.map(function (c) {
      return { kind: c.kind, kindName: String(c.kindName || ''),
        statusName: String(c.statusName || ''),
        resultTxt: String(c.resultTxt || '') };
    }) : null,
    cases: cases ? cases.map(function (c) {
      return { id: String(c.id || ''), kind: c.kind,
        kindName: String(c.kindName || ''),
        status: c.status, statusName: String(c.statusName || ''),
        stageTxt: String(c.stageTxt || ''),
        resultTxt: String(c.resultTxt || ''),
        fineYuan: (typeof c.fineYuan === 'number') ? c.fineYuan : null,
        rectifyCost: (typeof c.rectifyCost === 'number')
          ? c.rectifyCost : null };
    }) : null,
    openCaseCount: openCases ? openCases.length : null,
    orderedCount: orderedCases ? orderedCases.length : null,
    fineYuan: fineYuan, rectifyDueYuan: rectifyDueYuan,
    outcomes: procedure && Array.isArray(procedure.outcomes)
      ? procedure.outcomes.slice() : [],
    procedureText: procedure ? String(procedure.text || '') : '',
  };
  if (!v366 && !v364) {
    base.missing.push('监管那边的账暂缺，线索、案件与巡查排期先判不了，' +
      '提交材料与安排整改也先办不了，不编。');
  } else if (!v366) {
    base.missing.push('自主巡查排期的账暂缺，下一轮巡查哪天先不编数，' +
      '只照食安档案那一页摆线索与案件。');
  }

  /* 街坊口碑与媒体动静：评分 + 品牌声量现账，媒体逐篇暂缺 */
  var repReading = null, heatReading = null;
  if (brand) {
    brand.readings.forEach(function (r) {
      if (!r) return;
      if (r.id === 'reputation') repReading = r;
      if (r.id === 'heat') heatReading = r;
    });
  }
  base.reputation = {
    known: !!((repReading && repReading.present) ||
      (heatReading && heatReading.present) || rating != null),
    rating: rating,
    headline: (repReading && repReading.present)
      ? String(repReading.headline || '') : '',
    mark: (repReading && repReading.present)
      ? String(repReading.mark || '●') : '',
    text: (repReading && repReading.present)
      ? String(repReading.text || '') : '',
    heatHeadline: (heatReading && heatReading.present)
      ? String(heatReading.headline || '') : '',
    heatText: (heatReading && heatReading.present)
      ? String(heatReading.text || '') : '',
    mediaKnown: false,
  };
  base.missing.push('媒体哪天报了什么、传多远，眼下没有一本账逐篇记着，' +
    '暂缺不编；街坊那边只认顾客评分与口碑舆情现账有的那截。');
  if (!brand) {
    base.missing.push('品牌声量与口碑的账暂缺，街坊嘴里怎么说先只照顾客评分摆，' +
      '公开说明也先办不了。');
  } else if (!repReading || !repReading.present) {
    base.missing.push('逐单评价与竞品舆情还没记上数，口碑走向暂缺，' +
      '先只照顾客评分摆，不编口碑。');
  }

  /* 这家店与集团的账：今天客人营收 + 单店一单账 + 罚款对照 */
  var ue = null;
  try {
    if (typeof unitecon355StoreView === 'function') {
      var raw = unitecon355StoreView(store.id);
      if (raw && typeof raw === 'object' && raw.store &&
          String(raw.store.id) === String(store.id)) ue = raw;
    }
  } catch (e) { ue = null; }
  var cent = function (c) {
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c / 100) : null;
  };
  var month = ue ? {
    ymTxt: String(ue.ymTxt || ''), days: ue.days || 0,
    revenueYuan: cent(ue.revC), orders: ue.orders || null,
    profitYuan: cent(ue.profitC),
    foodYuan: ue.costs ? cent(ue.costs.foodC) : null,
    laborYuan: ue.costs ? cent(ue.costs.laborC) : null,
    rentYuan: ue.costs ? cent(ue.costs.rentC) : null,
    utilYuan: ue.costs ? cent(ue.costs.utilC) : null,
  } : null;
  base.impact = {
    todayCust: tk.todayCust, revenueYuan: tk.revenueYuan,
    ticketYuan: tk.ticketYuan, month: month,
    fineYuan: fineYuan, rectifyDueYuan: rectifyDueYuan, text: '',
  };
  var fineTxt = fineYuan == null
    ? '罚款多少暂缺，先不对数'
    : fineYuan > 0
      ? '案件里罚款一共 ' + _causal367Money(fineYuan) +
        '，认定当时已经从公司现金缴纳、记在监管账上，这里只对照，' +
        '不在这家店账上重复扣'
      : '眼下案件里没有罚款';
  var rectifyTxt = rectifyDueYuan == null
    ? '待安排整改要花多少暂缺'
    : rectifyDueYuan > 0
      ? '责令整改还没安排的，整改费约 ' +
        _causal367Money(rectifyDueYuan) + '，安排时才从公司现金付，' +
        '没安排就不算已花'
      : '眼下没有待安排的整改费';
  if (month && month.revenueYuan != null) {
    base.impact.text = month.ymTxt + '至今这家店营收 ' +
      _causal367Money(month.revenueYuan) +
      (month.orders ? '、约 ' + month.orders.toLocaleString('zh-CN') + ' 单' : '') +
      '，食材 ' + (month.foodYuan != null ? _causal367Money(month.foodYuan) : '暂缺') +
      '、人工 ' + (month.laborYuan != null ? _causal367Money(month.laborYuan) : '暂缺') +
      '、租金 ' + (month.rentYuan != null ? _causal367Money(month.rentYuan) : '暂缺') +
      '、水电燃气 ' + (month.utilYuan != null ? _causal367Money(month.utilYuan) : '暂缺') +
      '，经营利润 ' + (month.profitYuan != null
        ? (month.profitYuan >= 0 ? '▲ ' : '▼ ') + _causal367Money(month.profitYuan)
        : '暂缺（账没记全，算不出来）') +
      '。' + fineTxt + '；' + rectifyTxt +
      '。集团账上这两笔只认监管账那一处，这里拆开摆是让你看清' +
      '食安的事最后落到哪，不另扣一遍。';
  } else {
    base.impact.text = '这家店本月营收、成本与利润暂缺，先不编数；' +
      '账记上了这里就会拆开摆。' + fineTxt + '；' + rectifyTxt + '。';
    base.missing.push(base.store.name + '本月营收、成本与利润暂缺，先不编数。');
  }

  /* 各城各算各：一座城出事，另一座城不跟着变 */
  var byCity = {};
  openStores.forEach(function (s) {
    var city = String(s.city || '没登记城市');
    if (!byCity[city]) {
      byCity[city] = { city: city, stores: 0, todayCust: null,
        revenueYuan: null, hangingStores: 0,
        isSelfCity: city === base.store.city };
    }
    var r = byCity[city];
    r.stores++;
    var stk = _causal367Ticket(s);
    if (stk.todayCust != null) r.todayCust = (r.todayCust || 0) + stk.todayCust;
    if (stk.revenueYuan != null) {
      r.revenueYuan = (r.revenueYuan || 0) + stk.revenueYuan;
    }
    var sh = (typeof s.health === 'number' && isFinite(s.health))
      ? s.health : null;
    var sr = (typeof s.rating === 'number' && isFinite(s.rating))
      ? s.rating : null;
    if ((sh != null && sh < 70) || (sr != null && sr < 3.8)) {
      r.hangingStores++;
    }
  });
  base.regions = Object.keys(byCity).map(function (k) {
    return byCity[k];
  }).sort(function (a, b) { return b.stores - a.stores; });

  /* 能插手的三件事：能不能办照那几本现账说了算 */
  var submitGate = null, rectifyGate = null;
  if (v366 && v366.actions) {
    submitGate = v366.actions.submit;
    rectifyGate = v366.actions.rectify;
  } else if (v364 && v364.actions) {
    submitGate = v364.actions.submit;
  }
  var submitExit = (typeof reg366Act === 'function') ? 'reg366'
    : (typeof reg364Act === 'function') ? 'reg364' : '';
  var rectifyExit = (typeof reg366Act === 'function') ? 'reg366' : '';
  var mkCash = function (can, why, cost) {
    if (can && cost != null && cashYuan != null && cashYuan < cost) {
      return { can: false,
        why: '现金不够，办这一项要 ' + _causal367Money(cost) +
          '，眼下只有 ' + _causal367Money(cashYuan) + '。' };
    }
    return { can: can, why: why };
  };
  var sGate = (submitGate && submitExit)
    ? mkCash(!!submitGate.can, String(submitGate.why || ''),
        submitGate.cost)
    : { can: false, why: '监管那边的账暂缺，材料先交不上去。' };
  var rGate = (rectifyGate && rectifyExit)
    ? mkCash(!!rectifyGate.can, String(rectifyGate.why || ''),
        rectifyGate.cost)
    : { can: false, why: '监管那边的账暂缺，整改先安排不了。' };
  var careQ = null;
  try {
    if (typeof brand344Quote === 'function') careQ = brand344Quote('care');
  } catch (e) { careQ = null; }
  var needExplain = !!((clues && clues.length) ||
    (openCases && openCases.length) ||
    (rating != null && rating < 3.8));
  var careGate;
  if (!careQ || !careQ.ok || typeof brand344Care !== 'function') {
    careGate = { can: false, why: '品牌声量与口碑的账暂缺，公开说明先办不了。' };
  } else if (!needExplain) {
    careGate = { can: false,
      why: '这家店眼下没有线索、案件，评分也没低到要专门说明的地步，' +
        '不用白花这笔钱；真有事传开再公开说明。' };
  } else {
    careGate = mkCash(!!careQ.can, String(careQ.why || ''), careQ.cost);
  }
  base.actions = [
    {
      key: 'submit', name: '提交核查材料',
      costYuan: submitGate ? submitGate.cost : null,
      can: sGate.can, why: sGate.can ? '' : sGate.why,
      note: '只动这家店；认定一般问题不罚款，认定严重问题罚款当场缴纳',
      exit: submitExit,
    },
    {
      key: 'rectify', name: '安排整改',
      costYuan: rectifyGate ? rectifyGate.cost : null,
      can: rGate.can, why: rGate.can ? '' : rGate.why,
      note: '只动这家店的案件，改完等监管复查，复查通过才结案',
      exit: rectifyExit,
    },
    {
      key: 'statement', name: '公开说明并回访客人',
      costYuan: (careQ && careQ.ok) ? careQ.cost : null,
      can: careGate.can, why: careGate.can ? '' : careGate.why,
      note: '给整个牌子说话稳口碑，不改任何一家店的案件与评分',
      untilTxt: (careQ && careQ.ok) ? careQ.untilTxt : '',
      exit: (careQ && careQ.ok) ? 'brand344' : '',
    },
  ];
  base.canAct = base.actions.some(function (a) { return a.can; });
  base.whyNot = base.canAct ? ''
    : base.actions.map(function (a) { return a.why; })
        .filter(Boolean)[0] || '眼下先不用插手。';

  /* 一步一步摆清：源头 → 监管 → 口碑 → 账 → 插手处 */
  var chain = [];
  var areaTxt = base.store.city + (base.store.zone ? '·' + base.store.zone : '');
  var sourceTxt = base.dateTxt + '，' + base.store.name +
    (archive
      ? '食安档案 ' + archive.length + ' 项里记上了 ' + archiveKnown + ' 项' +
        (hanging && hanging.length
          ? '，挂着事的是' + hanging.join('、')
          : '，眼下没挂要紧事')
      : '食安档案暂缺') +
    (cv && cv.riskScore != null
      ? '，食安风险约 ' + cv.riskScore + '（' + cv.riskLevelName + '）'
      : '，食安风险暂缺') +
    (health != null ? '，健康分 ' + health : '，健康分暂缺') +
    (rating != null ? '，顾客评分 ' + rating.toFixed(1) + ' 分'
      : '，顾客评分暂缺') +
    (risk && risk.grade
      ? '，风险分级' + risk.grade + '（只定监管盯得紧不紧，不是处罚依据）'
      : '，风险分级暂缺，不把没记上的事当低风险') + '。' +
    (complaint ? complaint.text : '投诉的账暂缺。投诉不等于违法。') +
    '抽检哪天抽了什么、结果如何没有账逐笔记着、暂缺不编，' +
    '不拿它解释这家店的涨跌。';
  chain.push({
    step: '源头食安档案与投诉抽检线索',
    levelTxt: (hanging && hanging.length) ||
        (clues && clues.length)
      ? '▲ 挂着事，有线索待核查'
      : base.source.known ? '● 档案眼下平稳' : '● 档案暂缺',
    text: sourceTxt,
  });
  var regTxt = base.regulator.known
    ? (base.regulator.agencyName
        ? '这家店归' + base.regulator.agencyName + '管' +
          (base.regulator.baseName
            ? '，基层是' + base.regulator.baseName : '') + '。'
        : '辖区暂缺，先不编所名。') +
      (patrol
        ? '下一轮巡查排在' + base.regulator.patrolNextTxt +
          (base.regulator.patrolDaysUntil === 0 ? '（就是今天）'
            : '（还有 ' + base.regulator.patrolDaysUntil + ' 天）') +
          '，约每 ' + base.regulator.cycleDays + ' 天一轮' +
          (base.regulator.focus.length
            ? '，这一轮先看：' + base.regulator.focus.join('、') : '') +
          '。排期由监管那边按辖区风险定，咱们改不了。'
        : '巡查排期暂缺。') +
      (clues && clues.length
        ? '眼下有 ' + clues.length + ' 条线索待核查（' +
          clues.map(function (c) { return c.kindName; }).join('、') +
          '），还没认定，投诉与线索都不等于违法。'
        : '眼下没有待核查的线索。') +
      (cases && cases.length
        ? '监管那边有 ' + cases.length + ' 件这家店的事，其中 ' +
          openCases.length + ' 件还没结案：' +
          cases.slice(0, 3).map(function (c) {
            return c.kindName + '走到' + (c.stageTxt || c.statusName) +
              '（' + c.resultTxt + '）';
          }).join('；') + '。'
        : '眼下没有监管案件。') +
      (base.regulator.outcomes.length
        ? '可能的结果：' + base.regulator.outcomes.join('；') +
          '。走到哪一步、结果是哪一种，看查实的证据。'
        : '')
    : '监管那边的账暂缺，线索、案件与巡查排期先判不了，不编；' +
      '投诉不等于违法这条不变。';
  chain.push({
    step: '监管核查立案认定',
    levelTxt: openCases && openCases.length
      ? '▲ 有案件在办'
      : clues && clues.length ? '● 线索待核查'
      : base.regulator.known ? '● 眼下没案件' : '● 监管账暂缺',
    text: regTxt,
  });
  var repTxt = (rating != null
      ? '这家店顾客评分 ' + rating.toFixed(1) + ' 分' +
        (rating < 3.8 ? '，低到投诉攒下来的地步，街坊嘴里怕是已经在传'
          : rating >= 4.5 ? '，客人嘴里说得不错'
          : '，客人嘴里不算差') + '。'
      : '这家店顾客评分暂缺，街坊怎么说先判不了。') +
    (base.reputation.headline
      ? '牌子口碑走向是' + base.reputation.headline + '：' +
        base.reputation.text
      : '牌子口碑走向暂缺，先只照评分摆。') +
    (base.reputation.heatHeadline
      ? '声量那边' + base.reputation.heatHeadline + '：' +
        base.reputation.heatText
      : '') +
    '媒体哪天报了什么、传多远没有账逐篇记着、暂缺不编；' +
    '口碑只是大家对牌子的看法，不直接产生现金，' +
    '不把口碑折成钱加进营收。各城各算各，一座城的店出事，' +
    '另一座城的店不跟着少客。';
  chain.push({
    step: '街坊口碑与媒体动静',
    levelTxt: rating != null && rating < 3.8
      ? '▼ 口碑承压'
      : base.reputation.headline
        ? base.reputation.mark + ' ' + base.reputation.headline
        : rating != null ? '● 口碑平稳' : '● 口碑暂缺',
    text: repTxt,
  });
  chain.push({
    step: '落到门店与集团账',
    levelTxt: month && month.profitYuan != null
      ? (month.profitYuan >= 0 ? '▲ 本月还赚钱' : '▼ 本月在亏钱')
      : '● 本月利润暂缺',
    text: (tk.todayCust != null && tk.revenueYuan != null
      ? '今天已经结账约 ' + tk.todayCust + ' 人、营收约 ' +
        _causal367Money(tk.revenueYuan) + '，客单价约 ' +
        _causal367Money(tk.ticketYuan) + '。'
      : '这家店今天结账客人与营收暂缺，客单价先算不了，不编数。') +
      base.impact.text,
  });
  chain.push({
    step: '你能插手',
    levelTxt: base.canAct ? '● 可以亲手办' : '● 先不用插手',
    text: base.canAct
      ? '你可以亲手' + base.actions.filter(function (a) { return a.can; })
          .map(function (a) {
            return a.name +
              (a.costYuan != null
                ? '，花 ' + _causal367Money(a.costYuan)
                : '，认定严重问题才罚款当场缴纳') +
              (a.key === 'statement' && a.untilTxt
                ? '，管到' + a.untilTxt : '');
          }).join('；') +
        '。钱从公司现金真出、只扣一次，办完记在下面台账里，' +
        '到日子回来对结果。' +
        base.actions.filter(function (a) { return !a.can && a.why; })
          .map(function (a) { return a.name + '眼下办不了：' + a.why; })
          .join('')
      : base.whyNot,
  });
  base.chain = chain;
  base.known = true;
  base.text = base.dateTxt + areaTxt + '，' + base.store.name +
    (risk && risk.grade ? '风险分级' + risk.grade : '风险分级暂缺') +
    (clues ? '，待核查线索 ' + clues.length + ' 条' : '') +
    (openCases ? '，在办案件 ' + openCases.length + ' 件' : '') +
    (rating != null ? '，顾客评分 ' + rating.toFixed(1) + ' 分'
      : '，评分暂缺') +
    (month && month.profitYuan != null
      ? '，本月经营利润' + (month.profitYuan >= 0 ? '▲ ' : '▼ ') +
        _causal367Money(month.profitYuan)
      : '，本月利润暂缺') +
    (fineYuan != null && fineYuan > 0
      ? '，罚款已记账 ' + _causal367Money(fineYuan) + ' 只对照不重复扣'
      : '') + '。';
  return base;
}

/* ---------- 干预：提交材料 / 安排整改 / 公开说明，经现有出口真办 ---------- */
function causal367Act(storeId, action, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _causal367Day();
  var reject = function (reason, msg, extra) {
    var r = { ok: false, reason: reason, msg: msg };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    _causal367Msg = msg;
    return r;
  };
  var store = _causal367BadId(storeId) ? null : _causal367Store(storeId);
  if (!store) {
    return reject('store', '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  if (action !== 'submit' && action !== 'rectify' &&
      action !== 'statement') {
    return reject('action',
      '没认出这是哪一件事，先看卡上的三项再选，钱一分没动。');
  }
  /* 在场才可办：交材料与安排整改透传监管那边的出口，
   * 公开说明透传品牌声量那边的出口。 */
  var doFn = null, exitName = '';
  if (action === 'submit') {
    if (typeof reg366Act === 'function') {
      doFn = function () { return reg366Act('submit', store.id, opts); };
      exitName = 'reg366Act';
    } else if (typeof reg364Act === 'function') {
      doFn = function () { return reg364Act('submit', store.id, opts); };
      exitName = 'reg364Act';
    }
  } else if (action === 'rectify') {
    if (typeof reg366Act === 'function') {
      doFn = function () { return reg366Act('rectify', store.id, opts); };
      exitName = 'reg366Act';
    }
  } else if (typeof brand344Care === 'function') {
    doFn = function () { return brand344Care(opts); };
    exitName = 'brand344Care';
  }
  if (!doFn) {
    return reject('missing',
      (action === 'statement'
        ? '品牌声量与口碑的账暂缺'
        : '监管那边的账暂缺') +
      '，先不能办，钱一分没动。');
  }
  /* 先只读核一遍够不够格：核不过整笔不动、台账不记。 */
  var view = causal367View(store.id);
  var act = null;
  view.actions.forEach(function (a) { if (a.key === action) act = a; });
  if (!act || !act.can) {
    return reject('blocked',
      (act && act.why) ? act.why + '钱一分没动。'
        : '眼下办不了，钱一分没动。',
      { cost: act ? act.costYuan : null });
  }
  /* 真动作只经原账那一处：它拒绝就整笔不动，本卡台账也
   * 不记；它办成，钱与安排都在原账上，只扣一次。 */
  var r = null;
  try { r = doFn(); } catch (e) { r = null; }
  if (!r || !r.ok) {
    return reject((r && r.reason) || 'settle',
      (r && r.msg) ? r.msg : '这件事没能办成，钱一分没动，稍后再试。',
      { cost: (r && r.cost) || null,
        needFounderConfirm: !!(r && r.needFounderConfirm) });
  }
  var cost = (typeof r.cost === 'number' && isFinite(r.cost) && r.cost >= 0)
    ? Math.round(r.cost) : 0;
  var actionName = act.name;
  var reviewDay = action === 'statement'
    ? (r.untilDay || today + 14)
    : today + _causal367Params.reviewDays;
  var basis = _causal367Date(today) + view.store.city +
    (view.store.zone ? '·' + view.store.zone : '') + '，' +
    view.store.name +
    (view.source.grade ? '风险分级' + view.source.grade : '风险分级暂缺') +
    (view.source.clueCount != null
      ? '，待核查线索 ' + view.source.clueCount + ' 条' : '') +
    (view.regulator.openCaseCount != null
      ? '，在办案件 ' + view.regulator.openCaseCount + ' 件' : '') +
    (view.source.rating != null
      ? '，顾客评分 ' + view.source.rating.toFixed(1) + ' 分' : '') +
    (view.impact.todayCust != null
      ? '，今天结账约 ' + view.impact.todayCust + ' 人' : '') +
    '。老板亲手' + actionName +
    (cost > 0 ? '，花了 ' + _causal367Money(cost) : '，没花钱') +
    '，' + _causal367Date(reviewDay) + '回来对结果。' +
    '投诉不等于违法，认定与复查由监管那边按程序办。';
  var st = _causal367Ensure();
  var docNo = '';
  if (st) {
    var seq = _causal367NextSeq(st);
    docNo = _causal367DocNo(seq, today);
    st.seq = seq;
    st.entries.unshift({
      id: 'causal367-' + seq, docNo: docNo, kind: action,
      storeId: store.id, storeName: String(store.name || ''),
      city: view.store.city, zone: view.store.zone,
      actionName: actionName, cost: cost,
      clueCount: view.source.clueCount,
      openCaseCount: view.regulator.openCaseCount,
      health: view.source.health,
      rating10: view.source.rating != null
        ? Math.round(view.source.rating * 10) : null,
      todayCust: view.impact.todayCust,
      revenueYuan: view.impact.revenueYuan,
      fineYuan: view.impact.fineYuan,
      profitYuan: (view.impact.month && view.impact.month.profitYuan != null)
        ? view.impact.month.profitYuan : null,
      day: today, reviewDay: reviewDay, basis: basis,
    });
    var clean = _causal367Peek();
    if (clean) GAME.state.cross.causal367 = clean;
  }
  _causal367Msg = '✓ ' + actionName + '办完了：' +
    String(store.name || '这家店') +
    (cost > 0
      ? '花了 ' + _causal367Money(cost) + '，从公司现金出，只扣一次。'
      : '没花钱。') +
    '这件事的来龙去脉记在下面台账里' +
    (docNo ? '（' + docNo + '）' : '') + '，' +
    _causal367Date(reviewDay) + '回来对结果。';
  return {
    ok: true, docNo: docNo, storeId: store.id, kind: action,
    actionName: actionName, cost: cost, exit: exitName,
    caseId: r.caseId || '', clueKey: r.clueKey || '',
    day: today, dateTxt: _causal367Date(today),
    reviewDay: reviewDay, reviewTxt: _causal367Date(reviewDay),
    untilTxt: r.untilTxt || '',
    basis: basis, msg: _causal367Msg,
  };
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _causal367BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _causal367Row(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _causal367Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _causal367Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _causal367Esc(valueTxt) + '</span></div>';
}
function causal367CardHTML(storeId) {
  var view = causal367View(storeId);
  var html = '<div class="causal367-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '法务的同事把这家店食安的事摆在桌上：档案里挂着什么、' +
    '投诉攒到哪一步、监管那边核查认定走到哪、街坊嘴里怎么传、' +
    '最后落到客人营收利润与罚款整改费上，都一步一步写在下面。' +
    '投诉不等于违法，认定看查实的证据；账上没记上的就写暂缺，不编数。' +
    '有线索可以亲手提交核查材料，认定责令整改可以亲手安排整改，' +
    '传开了可以亲手公开说明并回访客人，钱从公司现金真出、只扣一次。' +
    '</div>';
  if (_causal367Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _causal367Esc(_causal367Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-causal367-store="' +
        _causal367Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _causal367BtnStyle(active) + '">' +
        _causal367Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store || !view.chain.length) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _causal367Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _causal367Esc(view.text) + '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _causal367Esc(view.store.name) + ' · 食安这件事怎么传到账上</div>';
  view.chain.forEach(function (c, i) {
    html += '<div style="padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
      '<span style="font-weight:700;color:#f3d98b">' + (i + 1) + '. ' +
      _causal367Esc(c.step) + '</span> ' +
      '<span style="opacity:.85;font-size:12px">' +
      _causal367Esc(c.levelTxt) + '</span>' +
      '<div>' + _causal367Esc(c.text) + '</div></div>';
  });
  if (view.regions.length > 1) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '各座城各算各的</div>';
    view.regions.forEach(function (r) {
      html += _causal367Row(
        r.city + ' · ' + r.stores + ' 家店',
        (r.todayCust != null ? '今天约 ' + r.todayCust + ' 人' : '客人暂缺') +
          ' · 挂着事 ' + r.hangingStores + ' 家',
        r.isSelfCity ? '就是这家店所在的城' : '没跟着别座城一起变');
    });
  }
  if (view.canAct) {
    html += '<div style="margin:6px 0">';
    view.actions.forEach(function (a) {
      if (!a.can) return;
      html += '<button type="button" data-causal367-action="' +
        _causal367Esc(a.key) + '" style="' + _causal367BtnStyle(true) +
        '">亲手' + _causal367Esc(a.name) +
        (a.costYuan != null
          ? '：花 ' + _causal367Money(a.costYuan)
          : '：认定严重问题才罚款') +
        (a.key === 'statement' && a.untilTxt
          ? '，管到' + _causal367Esc(a.untilTxt) : '') +
        '</button>';
    });
    html += '<div style="opacity:.78;font-size:12px">' +
      '钱从公司现金真出、只扣一次；交材料与安排整改只动这一家店，' +
      '公开说明给整个牌子说话，别的店客人与案件不跟着改，' +
      '罚款已记账的只对照、不会重复收一遍。</div></div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _causal367Esc(m) + '</div>';
  });
  var mine = view.entries.filter(function (o) {
    return String(o.storeId) === String(view.store.id);
  });
  if (mine.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店插过手的事</div>';
    mine.slice(0, 6).forEach(function (o) {
      html += _causal367Row(o.dateTxt + ' · ' + o.docNo,
        o.actionName + (o.cost > 0
          ? ' ' + _causal367Money(o.cost) : ' 没花钱'),
        o.city + (o.zone ? '·' + o.zone : '') + '，' +
          o.reviewTxt + '回来对结果');
      html += '<div style="opacity:.88;font-size:12px;margin:2px 0">' +
        _causal367Esc(o.outcomeTxt) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function causal367Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = causal367CardHTML(_causal367SelStore);
          causal367Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._causal367Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._causal367Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-causal367-store]', function (b) {
    _causal367SelStore = b.getAttribute('data-causal367-store');
    draw();
  });
  bindAll('[data-causal367-action]', function (b) {
    var view = causal367View(_causal367SelStore);
    if (!view.store) { draw(); return; }
    causal367Act(view.store.id, b.getAttribute('data-causal367-action'), {});
    draw();
  });
}
/* 总部总览、法务合规中心或单店详情挂载：整张卡摆到眼
 * 前，点选门店、亲手交材料安排整改公开说明后重画。 */
function causal367Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _causal367SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>食安这件事怎么传到账上</h4><div id="causal367Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#causal367Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = causal367CardHTML(_causal367SelStore);
    causal367Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 食安这件事怎么传到账上结束 v3.67 ================= */
