/* ================= 街坊的钱怎么传到店里（sandbox/causal363.js）v3.63 =================
 * 因果第三链，接着 v3.60 食材、v3.62 天气往下走：这一回
 * 摆的是街坊收入。一片商圈的人收入高还是紧、刚发工资还
 * 是月底、舍得一顿花多少、对价格计不计较，最后怎么落到
 * 这家店来多少客、一单收多少、成本利润剩多少。本卡把五
 * 步摆清：源头街坊收入 → 传到舍得花 → 传到商圈热度 →
 * 落到这家店的账 → 你能插手。只摆这一条链，其余逐版轮
 * 动，不假装做完。选这条不选扩张用工那条，是因为街坊这
 * 本账现成可读（收入档、人均舍得花、价格敏感、需求热
 * 度、发薪旬都在账上），干预也有现成的调研与按口味调
 * 整两处真出口；扩张那条的劳动力账眼下读不全，硬摆只
 * 能编数，先放着。
 *
 * 读数从哪来（只读现账，不另造一本、不另造系数）：
 *   - 街坊只认周边居民那本账（popProfileOf /
 *     popDemandOf / popTrafficFactor）：商圈样子、周边
 *     约多少人、收入档、一顿人均舍得花多少、对价格敏
 *     感不敏感、最爱哪几样、本店业态对不对口味、今天
 *     需求热度、发薪旬周末节假日各挪几成、按口味调整
 *     后来客多几成，全从那本账原样读，本卡不改它一个
 *     字、不另定一套街坊说法。没调研过的商圈人数是粗
 *     估区间，卡上明说粗估；调研过的报窄区间。商圈没
 *     登记明说暂缺、只按城市与店况粗估，不编商圈名。
 *   - 区域各算各：每家店按自己商圈的街坊算，写字楼片
 *     区收入高、大学城边收入紧，各是各的；给一家店调
 *     整口味，只动这家店的来客，别的店不跟着变；调研
 *     只认同一座城同一片商圈，隔壁商圈不沾光。卡上把
 *     各店摆出来对照，未受影响的明说没跟着变。
 *   - 这家店的账读门店现账（一天营收、今日结账客人，
 *     两数相除是客单价）和单店一单账（unitecon355-
 *     StoreView，在场才读）：本月营收、估算单量、食材
 *     人工租金水电、经营利润、每卖一百块剩多少、一天
 *     卖多少单才不亏。读不到就明说暂缺，不编单量不编
 *     利润。拆出来的钱全是现账数字的加减乘除：客单价
 *     比街坊人均舍得花高还是低、高几成，只拆给老板
 *     看。
 *   - 防双计：按口味调整后多来的那截客，已经算在店里
 *     日常来客与营收里了，本卡只把成数摆出来对照，不
 *     再往营收上加一遍钱；发薪旬、周末这些挪动也只在
 *     调整期内经来客那一处咬合，没调整的店来客一分不
 *     变，本卡不另算一笔。调研与调整的钱只在办的那一
 *     次从公司现金出，本卡自己不扣钱、不改价。
 *
 * 老板亲手干预经现成的两处出口：还没摸清街坊的，先亲
 * 手做居民调研（popSurveyDo，请人挨家挨户问，花钱真
 * 出、等几天出结果）；摸清了，再亲手按街坊口味调整
 * （popAdjustDo，换主推牌与套餐、时段安排跟街坊走，
 * 花钱真出、管一个月、来客按账上成数多一截）。办成后
 * 本卡记一笔追踪台账：哪天插的手、哪家店哪片商圈、当
 * 时街坊收入与人均舍得花多少、花了多少、哪天回看。回
 * 看只对照：调研的看人数区间收窄没有、街坊样子摸清没
 * 有；调整的看一周后结账客人、客单价与来客成数跟插手
 * 那天比怎么样，明说日子不一样、只对照不把涨跌全算在
 * 这一次头上，不另结一笔钱。拒绝零副作用（本卡台账与
 * 现金而言）：假店、没认出的动作、街坊账不在场、已经
 * 调研过或正在调研、还没调研就想调整、正调整着还剩很
 * 多天、现金不够、大额没亲手确认，一律整笔不动，台账
 * 不记。
 *
 * 状态挂 GAME.state.cross.causal363（随全量克隆进存档，
 * 存档格式仍为 1），懒种子：只看卡、选店、翻看别的
 * 日子都不落键，第一次真调研或真调整办成才落键；旧档
 * 没有这一格照常打开，开局零变化。看卡时街坊账与天气
 * 账那边顺手清洗或补的懒种子，本卡看完原样放回，只看
 * 一眼不改账。读档清洗只认白名单字段，原型键和多余格
 * 子写不进来，未来的日子收回。文案只写游戏世界的事，
 * 日期一律年月日，按钮不小于 44px，涨跌与结果带字带
 * 形不只靠颜色，卡面深玻璃、暖象牙、墨绿、黄铜金自带
 * 样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 pop-ops.js 之后（街坊画像、热
 *     度、调研与调整出口读得到），unitecon355.js 之后
 *     更好（本月单量成本利润读得到），任一不在场也守
 *     卫降级、明说暂缺；街坊账不在场不许干预。
 *   - 界面：城市页、单店详情或运营管理中心挨着周边居
 *     民卡挂 causal363Mount(el, 店id) 一行（自带选店、
 *     五步追踪、各店对照、调研与调整按钮与结果回看，
 *     第三个参数可给整页重画回调）；或摆
 *     causal363CardHTML(店id) 后 causal363Bind(box,
 *     重画函数) 绑按钮。只读数据调 causal363View(店
 *     id, { day })，day 不给看今天，给了翻看那一天的
 *     热度与发薪旬；干预调 causal363Act(店id,
 *     'survey'|'adjust', opts)，opts 原样透传给调研与
 *     调整出口（大额确认等）。
 *   - 日界：不需要。调研出结果与调整到期的提醒仍走街
 *     坊账自己的日推进，本卡回看时按日子读现账现算，
 *     不靠日推进扣钱。
 *   - 读档后调 causal363Restore(存档里的
 *     cross.causal363，旧档传 undefined 清残留）。
 * 函数名查重：causal363 / _causal363 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _causal363Params = {
  entryCap: 60,      /* 追踪台账留最近这么多笔 */
  reviewDays: 7,     /* 按口味调整后一周回来对照 */
};
var _causal363SelStore = null;  /* 卡上点选的门店，只存页面变量 */
var _causal363Msg = '';

/* ---------- 小工具 ---------- */
function _causal363Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _causal363Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _causal363Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _causal363Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _causal363Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _causal363PctPoints(delta) {
  var d = Math.round((+delta || 0) * 1000) / 10;
  return d > 0 ? '约 +' + d + '%' : d < 0 ? '约 ' + d + '%' : '约没变';
}
function _causal363DocNo363(seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return 'JF-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _causal363Ymd363(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，台账记录不会因为序号太长被清洗丢掉。 */
function _causal363NextSeq363(st0) {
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
function _causal363BadId363(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _causal363HasState363() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.causal363 &&
      typeof GAME.state.cross.causal363 === 'object' &&
      !Array.isArray(GAME.state.cross.causal363));
  } catch (e) { return false; }
}
function _causal363Blank363(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
/* 坏档清洗（v3.77 与 v3.73 模板统一）：只认白名单字段，未来的日子收回今天，回看日
 * 收在插手后四十天内，原型键和多余格子一律丢掉。清洗的
 * 是副本，原账一个字不动。 */
function _causal363Clean363(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _causal363Day();
  var entries = [];
  /* 全量筛：整本扫完、验真排序后才去重截断，前面堆多少
   * 假记录也挤不掉真记录。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '');
    var docM = /^JF-(\d{8})-(\d{3,9})$/.exec(docNo);
    if (!docM) return;
    if (o.kind !== 'survey' && o.kind !== 'adjust') return;
    if (_causal363BadId363(o.storeId)) return;
    if (!(typeof o.storeId === 'number' && isFinite(o.storeId)) &&
        !(typeof o.storeId === 'string' && o.storeId.length <= 64)) return;
    var cost = Math.round(_causal363Num(o.cost, 1, 10000000, 0));
    if (!(cost > 0)) return;
    var day = Math.min(today, Math.round(_causal363Num(o.day, 0, 100000, 0)));
    if (!(day >= 1) || docM[1] !== _causal363Ymd363(day)) return;
    var reviewDay = Math.round(_causal363Num(o.reviewDay, day, day + 40,
      day + _causal363Params.reviewDays));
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
      actionName: String(o.actionName || '').slice(0, 20),
      cost: cost,
      incomeName: String(o.incomeName || '').slice(0, 12),
      avgSpend: baseNum(o.avgSpend, 100000),
      heat: baseNum(o.heat, 100),
      revenue: baseNum(o.revenue, 100000000),
      todayCust: baseNum(o.todayCust, 1000000),
      ticket: baseNum(o.ticket, 1000000),
      scaleLowWan: (typeof o.scaleLowWan === 'number' && isFinite(o.scaleLowWan))
        ? Math.round(_causal363Num(o.scaleLowWan, 0, 10000, 0) * 10) / 10 : null,
      scaleHighWan: (typeof o.scaleHighWan === 'number' && isFinite(o.scaleHighWan))
        ? Math.round(_causal363Num(o.scaleHighWan, 0, 10000, 0) * 10) / 10 : null,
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
  if (entries.length > _causal363Params.entryCap) {
    entries = entries.slice(0, _causal363Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    seqSeen = Math.max(seqSeen, seqOf(o));
  });
  return {
    v: 1,
    /* 序号封顶九位：存档里塞再大的数也撑不爆下一张单号。 */
    seq: Math.min(999999999, Math.max(seqSeen,
      Math.round(_causal363Num(st.seq, 0, 999999999, entries.length)))),
    engagedDay: Math.min(today,
      Math.round(_causal363Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _causal363Peek363() {
  if (!_causal363HasState363()) return null;
  try {
    return _causal363Clean363(
      JSON.parse(JSON.stringify(GAME.state.cross.causal363)));
  } catch (e) { return null; }
}
function _causal363Ensure363() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_causal363HasState363()) {
    GAME.state.cross.causal363 = _causal363Blank363(_causal363Day());
  }
  /* 记账时要真写进存档那一格，先清洗一遍再往里记。 */
  var clean = _causal363Peek363();
  if (clean) GAME.state.cross.causal363 = clean;
  return GAME.state.cross.causal363;
}
/* 读档后以存档为准：传存档里的 causal363，旧档传
 * undefined 删掉残留，不串档。 */
function causal363Restore(saved) {
  if (arguments.length === 0) return _causal363Peek363();
  _causal363Msg = '';
  _causal363SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.causal363 =
      _causal363Clean363(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.causal363;
  }
  return _causal363Peek363();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _causal363Stores363() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_causal363BadId363(s.id); }) : [];
  } catch (e) { return []; }
}
function _causal363Store363(storeId) {
  var hit = null;
  _causal363Stores363().forEach(function (s) {
    if (String(s.id) === String(storeId)) hit = s;
  });
  return hit;
}
function _causal363Open363(store) {
  return !!store && store.status !== '停业整顿' && store.status !== '已关闭' &&
    store.status !== '已关店' && store.status !== '装修中' &&
    store.status !== 'closed';
}
function _causal363Pop363() {
  try {
    return (typeof popProfileOf === 'function' &&
      typeof popDemandOf === 'function' &&
      typeof popTrafficFactor === 'function') ? true : false;
  } catch (e) { return false; }
}
/* 街坊账读数时会顺手清洗它自己那一格，热度读数还会顺手
 * 补天气账的懒种子、记住看的是哪座城。只看卡不该改账：
 * 读之前把这两格原样记下，读完放回去。同步读数，中间没
 * 有别的事插进来，放回是安全的。真调研真调整
 * （causal363Act）不走这里，钱和安排真落账。 */
function _causal363ReadOnly363(fn) {
  var state = null;
  try { state = (typeof GAME !== 'undefined' && GAME) ? GAME.state : null; }
  catch (e) { state = null; }
  if (!state || typeof state !== 'object') return fn();
  var snap = function (obj, key) {
    var had = !!(obj && typeof obj === 'object' && !Array.isArray(obj) &&
      obj[key] && typeof obj[key] === 'object' && !Array.isArray(obj[key]));
    var copy = null;
    if (had) {
      try { copy = JSON.stringify(obj[key]); } catch (e) { copy = null; }
    }
    return { had: had, copy: copy };
  };
  var hadCross = !!(state.cross && typeof state.cross === 'object' &&
    !Array.isArray(state.cross));
  var popSnap = snap(state.cross, 'popops326');
  var hadEco = !!(state.eco && typeof state.eco === 'object' &&
    !Array.isArray(state.eco));
  var dynSnap = snap(state.eco, 'dyn242');
  try {
    return fn();
  } finally {
    try {
      if (!hadCross) {
        delete state.cross;
      } else if (!popSnap.had) {
        delete state.cross.popops326;
      } else if (popSnap.copy != null) {
        state.cross.popops326 = JSON.parse(popSnap.copy);
      }
      if (!hadEco) {
        delete state.eco;
      } else if (!dynSnap.had) {
        delete state.eco.dyn242;
      } else if (dynSnap.copy != null) {
        state.eco.dyn242 = JSON.parse(dynSnap.copy);
      }
    } catch (e) {}
  }
}
function _causal363Ticket363(store) {
  var revenue = (store && typeof store.revenue === 'number' &&
    isFinite(store.revenue) && store.revenue > 0)
    ? Math.round(store.revenue) : null;
  var todayCust = (store && typeof store.todayCust === 'number' &&
    isFinite(store.todayCust) && store.todayCust >= 0)
    ? Math.round(store.todayCust) : null;
  return {
    revenue: revenue, todayCust: todayCust,
    ticket: (revenue && todayCust > 0)
      ? Math.round(revenue / todayCust) : null,
  };
}
/* 一笔插手到今天的结果：回看日到了就拿现账对照，只对照
 * 不另结钱；还没到就明说哪天回来对。 */
function _causal363Outcome363(entry, today) {
  var done = today >= entry.reviewDay;
  if (!done) {
    return { done: false,
      text: '● 已经办好，' + _causal363Date(entry.reviewDay) +
        '回来对结果，先不编涨跌。' };
  }
  if (!_causal363Pop363()) {
    return { done: true,
      text: '● 回看的日子到了，但街坊的账暂缺，结果先对不了，不编数。' };
  }
  return _causal363ReadOnly363(function () {
    var p = popProfileOf(entry.storeId, today);
    var store = _causal363Store363(entry.storeId);
    if (!p || !store) {
      return { done: true,
        text: '● 回看的日子到了，这家店找不着了，结果先对不了，不编数。' };
    }
    if (entry.kind === 'survey') {
      return { done: true,
        text: (p.surveyed ? '✓ ' : '● ') + _causal363Date(entry.reviewDay) +
          '回看：' + entry.storeName + '周边街坊' +
          (p.surveyed
            ? '已经摸清，' + p.incomeName + '、一顿人均舍得花约 ' +
              _causal363Money(p.avgSpend) + '、最爱' + p.topKinds.join('、') +
              '；周边人数从粗估 ' +
              (entry.scaleLowWan != null
                ? entry.scaleLowWan + '–' + entry.scaleHighWan + ' 万人'
                : '暂缺') +
              ' 收窄到约 ' + p.scaleLowWan + '–' + p.scaleHighWan +
              ' 万人。摸清了就可以亲手按街坊口味调整。'
            : '调研结果还没对上，先不编街坊样子。') +
          '只回看给你看，不另结一笔钱。' };
    }
    var factor = popTrafficFactor(store, today);
    var now = _causal363Ticket363(store);
    var custTxt = (entry.todayCust != null && now.todayCust != null)
      ? '结账客人从插手那天约 ' + entry.todayCust + ' 人到今天约 ' +
        now.todayCust + ' 人'
      : '结账客人暂缺，先不对人数';
    var ticketTxt = (entry.ticket != null && now.ticket != null)
      ? '，客单价从约 ' + _causal363Money(entry.ticket) + ' 到约 ' +
        _causal363Money(now.ticket)
      : '，客单价暂缺';
    return { done: true,
      text: '✓ ' + _causal363Date(entry.reviewDay) + '回看：' +
        entry.storeName + (p.adjusting
          ? '正按街坊口味调整着，来客比没调整时' +
            _causal363PctPoints(factor - 1) +
            '，这截已经算在日常来客里，不另加一遍钱；'
          : '这一轮调整已经到期，来客回到没调整的样子；') +
        custTxt + ticketTxt +
        '。日子不一样、天气节假日也不同，只对照给你看，' +
        '不把涨跌全算在这一回调整头上，也不另结一笔钱。' };
  });
}

/* ---------- 追踪视图（只看不落键） ---------- */
function causal363View(storeId, opts) {
  opts = (typeof opts === 'number') ? { day: opts }
    : (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _causal363Day();
  var day = (opts.day != null && isFinite(+opts.day))
    ? Math.round(_causal363Num(opts.day, 1, 36500, today)) : today;
  var base = {
    known: false, day: day, dateTxt: _causal363Date(day),
    today: today, isToday: day === today,
    store: null,
    stores: _causal363Stores363().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店'),
        city: String(s.city || ''), zone: String(s.zone || '') };
    }),
    profile: null, demand: null, impact: null, regions: [], chain: [],
    actions: [], canAct: false, whyNot: '',
    entries: [], missing: [], text: '',
  };
  var st = _causal363Peek363();
  if (st) {
    base.entries = st.entries.map(function (o) {
      var oc = _causal363Outcome363(o, today);
      return {
        docNo: o.docNo, kind: o.kind, storeId: o.storeId,
        storeName: o.storeName, city: o.city, zone: o.zone,
        actionName: o.actionName, cost: o.cost,
        incomeName: o.incomeName, avgSpend: o.avgSpend, heat: o.heat,
        day: o.day, dateTxt: _causal363Date(o.day),
        reviewDay: o.reviewDay, reviewTxt: _causal363Date(o.reviewDay),
        basis: o.basis, outcomeTxt: oc.text, outcomeDone: oc.done,
      };
    });
  }
  var wantStore = (storeId != null && storeId !== '')
    ? storeId : _causal363SelStore;
  var store = (wantStore != null && wantStore !== '')
    ? _causal363Store363(wantStore) : (_causal363Stores363()[0] || null);
  if (!store) {
    base.text = (wantStore != null && wantStore !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看街坊的钱怎么传到店里。'
      : '眼下还没有门店，等第一家店开起来再看街坊的钱怎么传到店里。';
    base.missing.push(base.text);
    base.whyNot = base.text;
    return base;
  }
  var tk = _causal363Ticket363(store);
  base.store = { id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''), revenue: tk.revenue,
    todayCust: tk.todayCust, ticket: tk.ticket,
    open: _causal363Open363(store) };
  if (!_causal363Pop363()) {
    base.text = base.store.name + '周边街坊的账暂缺，街坊的钱怎么传到店里先看不了。';
    base.missing.push('街坊的账暂缺，先不编收入、不编人均舍得花多少；' +
      '街坊账对上，这里就会把来龙去脉摆出来。');
    base.whyNot = '街坊账暂缺，先不能调研也不能调整。';
    return base;
  }
  /* 街坊、热度、报价与单店账全在只读守卫里读完，读数都
   * 是抄出来的数，看完原账一个字不动。 */
  return _causal363ReadOnly363(function () {
    return _causal363Build363(base, store, day, today, tk);
  });
}
function _causal363Build363(base, store, day, today, tk) {
  var p = popProfileOf(store, day);
  var demand = popDemandOf(store, day);
  if (!p || !demand) {
    base.text = base.store.name + '周边街坊的账暂缺，先看不了，不编数。';
    base.missing.push(base.text);
    base.whyNot = '街坊账暂缺，先不能调研也不能调整。';
    return base;
  }
  var factor = popTrafficFactor(store, day);
  base.profile = {
    city: p.city, zone: p.zone, zoneName: p.zoneName,
    zoneKnown: !!p.zoneKnown, areaTxt: p.city + (p.zone ? '·' + p.zone : ''),
    income: p.income, incomeName: p.incomeName, ageName: p.ageName,
    avgSpend: p.avgSpend, priceName: p.priceName, priceSens: p.priceSens,
    scaleWan: p.scaleWan, scaleLowWan: p.scaleLowWan,
    scaleHighWan: p.scaleHighWan,
    topKinds: p.topKinds.slice(), kind: p.kind, fit: p.fit,
    surveyed: !!p.surveyed, surveyPending: !!p.surveyPending,
    surveyDoneDay: p.surveyDoneDay, surveyFresh: !!p.surveyFresh,
    adjusting: !!p.adjusting, adjustUntilDay: p.adjustUntilDay,
    takeoutPct: Math.round(p.takeout * 100),
    nightPct: Math.round(p.night * 100),
  };
  base.demand = {
    heat: demand.heat, heatName: demand.heatName,
    envDelta: demand.envDelta,
    envPct: Math.round(demand.envDelta * 1000) / 10,
    weekend: !!demand.weekend, holiday: !!demand.holiday,
    promo: !!demand.promo,
    parts: demand.parts.map(function (x) {
      return { name: x.name, deltaPct: x.deltaPct, text: x.text };
    }),
    factor: factor,
    factorPct: Math.round((factor - 1) * 1000) / 10,
  };
  /* 各店各算各：每家店按自己商圈街坊算，未调整的不跟着
   * 变，调研只认同一片商圈。 */
  base.regions = _causal363Stores363().filter(_causal363Open363)
    .map(function (s) {
      var sp = popProfileOf(s, day);
      var sd = popDemandOf(s, day);
      var sf = popTrafficFactor(s, day);
      if (!sp || !sd) return null;
      return {
        storeId: s.id, storeName: String(s.name || '没名字的店'),
        city: sp.city, zone: sp.zone, zoneName: sp.zoneName,
        incomeName: sp.incomeName, avgSpend: sp.avgSpend,
        heat: sd.heat, heatName: sd.heatName,
        surveyed: !!sp.surveyed, adjusting: !!sp.adjusting,
        factor: sf, factorPct: Math.round((sf - 1) * 1000) / 10,
        sameArea: sp.areaKey === p.areaKey,
        isSelf: String(s.id) === String(store.id),
      };
    }).filter(Boolean);
  /* 这家店的账：客单价对照街坊人均，本月单量成本利润读
   * 单店一单账，读不到明说暂缺。 */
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
  var metric = function (key) {
    if (!ue || !Array.isArray(ue.metrics)) return null;
    var hit = null;
    ue.metrics.forEach(function (m) { if (m && m.key === key) hit = m; });
    return hit;
  };
  var contrib = metric('contribPct');
  var breakEven = metric('breakEvenOrders');
  var month = ue ? {
    ymTxt: String(ue.ymTxt || ''), days: ue.days || 0,
    revenueYuan: cent(ue.revC), orders: ue.orders || null,
    ticketYuan: cent(ue.ticketC), profitYuan: cent(ue.profitC),
    foodYuan: ue.costs ? cent(ue.costs.foodC) : null,
    laborYuan: ue.costs ? cent(ue.costs.laborC) : null,
    rentYuan: ue.costs ? cent(ue.costs.rentC) : null,
    utilYuan: ue.costs ? cent(ue.costs.utilC) : null,
    contribPct: (contrib && typeof contrib.value === 'number')
      ? contrib.value : null,
    breakEvenOrders: (breakEven && typeof breakEven.value === 'number')
      ? breakEven.value : null,
  } : null;
  var ticketGap = (tk.ticket != null && p.avgSpend > 0)
    ? tk.ticket - p.avgSpend : null;
  var ticketGapPct = (ticketGap != null)
    ? Math.round(ticketGap / p.avgSpend * 1000) / 10 : null;
  base.impact = {
    revenueYuan: tk.revenue, todayCust: tk.todayCust, ticketYuan: tk.ticket,
    avgSpendYuan: p.avgSpend, ticketGapYuan: ticketGap,
    ticketGapPct: ticketGapPct, month: month, text: '',
  };
  var monthTxt = '';
  if (month && month.revenueYuan != null) {
    monthTxt = month.ymTxt + '至今这家店营收 ' +
      _causal363Money(month.revenueYuan) +
      (month.orders ? '、约 ' + month.orders.toLocaleString('zh-CN') + ' 单' : '') +
      '，食材 ' + (month.foodYuan != null ? _causal363Money(month.foodYuan) : '暂缺') +
      '、人工 ' + (month.laborYuan != null ? _causal363Money(month.laborYuan) : '暂缺') +
      '、租金 ' + (month.rentYuan != null ? _causal363Money(month.rentYuan) : '暂缺') +
      '、水电燃气 ' + (month.utilYuan != null ? _causal363Money(month.utilYuan) : '暂缺') +
      '，经营利润 ' + (month.profitYuan != null
        ? (month.profitYuan >= 0 ? '▲ ' : '▼ ') + _causal363Money(month.profitYuan)
        : '暂缺（账没记全，算不出来）') +
      (month.contribPct != null
        ? '；每卖一百块钱扣掉食材、水电、退款还剩约 ' + month.contribPct + ' 元'
        : '') +
      (month.breakEvenOrders != null
        ? '，一天卖满约 ' + month.breakEvenOrders + ' 单才够付租金人工'
        : '') + '。';
  } else {
    monthTxt = '这家店本月单量、成本与利润暂缺，先不编数；' +
      '账记上了这里就会拆开摆。';
    base.missing.push(base.store.name + '本月单量、成本与利润暂缺，先不编数。');
  }
  base.impact.text = (tk.revenue != null && tk.todayCust != null
    ? '今天已经结账约 ' + tk.todayCust + ' 人、营收约 ' +
      _causal363Money(tk.revenue) + '，客单价约 ' +
      _causal363Money(tk.ticket) + '，比街坊一顿人均舍得花的 ' +
      _causal363Money(p.avgSpend) + (ticketGap > 0
        ? ' 高约 ' + _causal363Money(ticketGap) + '（约 +' + ticketGapPct +
          '%），街坊是咬着牙在吃，价格再往上走要小心'
        : ticketGap < 0
          ? ' 低约 ' + _causal363Money(-ticketGap) + '（约 ' + ticketGapPct +
            '%），街坊口袋里还有余地，套餐往上带一带带得动'
          : ' 正好对上，价格带贴着街坊口袋') + '。'
    : '这家店今天结账客人与营收暂缺，客单价先算不了，不编数。') +
    monthTxt +
    (p.adjusting
      ? '正按街坊口味调整着，来客比没调整时' +
        _causal363PctPoints(factor - 1) +
        '，这截已经算在上面的来客与营收里，不另加一遍钱。'
      : '还没按街坊口味调整，来客就是平常的样子，发薪旬周末这些挪动还没咬进来，' +
        '本卡只拆账给你看，不另加一遍钱。');
  if (!p.zoneKnown) {
    base.missing.push(base.store.name + '商圈暂缺，街坊样子只按城市与店况粗估，不编商圈名。');
  }
  if (!p.surveyed && !p.surveyPending) {
    base.missing.push('这片商圈还没调研，街坊人数与口味是粗估；' +
      '亲手调研一次，人数区间会收窄、样子会摸清。');
  }
  /* 能插手的两件事：报价读现账，办不办得成账上说了算。 */
  var cash = null;
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.money &&
        isFinite(+GAME.state.money.cash)) cash = Math.round(+GAME.state.money.cash);
  } catch (e) { cash = null; }
  var surveyQ = null, adjustQ = null;
  try {
    if (typeof popSurveyQuote === 'function') surveyQ = popSurveyQuote(store.id);
  } catch (e) { surveyQ = null; }
  try {
    if (typeof popAdjustQuote === 'function') adjustQ = popAdjustQuote(store.id);
  } catch (e) { adjustQ = null; }
  var mkAction = function (key, name, q, note) {
    if (!q || !q.ok) {
      return { key: key, name: name, costYuan: null, can: false,
        why: '街坊账暂缺，先办不了', note: note };
    }
    var can = !!(q.can && (cash == null || cash >= q.cost));
    return {
      key: key, name: name, costYuan: q.cost, can: can,
      why: can ? '' : (!q.can ? q.reason
        : '现金不够，办这一项要 ' + _causal363Money(q.cost)),
      note: note,
      doneTxt: q.doneTxt || '', untilTxt: q.untilTxt || '',
      gainPct: (typeof q.gainPct === 'number') ? q.gainPct : null,
      days: q.days || null,
    };
  };
  base.actions = [
    mkAction('survey', '做居民调研', surveyQ,
      '请人挨家挨户问街坊爱吃什么、人均舍得花多少、怎么出门'),
    mkAction('adjust', '按街坊口味调整', adjustQ,
      '换主推牌与套餐、时段安排跟街坊走，管一个月'),
  ];
  base.canAct = base.actions.some(function (a) { return a.can; });
  base.whyNot = base.canAct ? ''
    : base.actions.map(function (a) { return a.why; })
        .filter(Boolean)[0] || '眼下先不用插手。';
  /* 一步一步摆清：收入 → 舍得花 → 商圈热度 → 账 → 插手处 */
  var others = base.regions.filter(function (r) { return !r.isSelf; });
  var payPart = null;
  demand.parts.forEach(function (x) { if (x.name === '发薪旬') payPart = x; });
  var chain = [];
  chain.push({
    step: '源头街坊收入',
    levelTxt: p.income >= 0.58 ? '▲ 街坊手头宽裕'
      : p.income < 0.45 ? '▼ 街坊手头偏紧' : '● 街坊收入中等',
    text: base.dateTxt + '，' + base.profile.areaTxt + '是' + p.zoneName +
      '，周边约 ' + p.scaleLowWan + '–' + p.scaleHighWan + ' 万人（' +
      (p.surveyed ? '调研过的准数' : p.surveyPending
        ? '调研正在做，' + _causal363Date(p.surveyDoneDay) + '出结果，眼下还是粗估'
        : '没调研，粗估区间') + '），街坊' + p.ageName + '、' +
      p.incomeName + '。' +
      (others.length
        ? '同一天' + others.map(function (r) {
            return r.storeName + '那边' + r.incomeName;
          }).join('、') + '，各片商圈各算各的，' +
          '这片街坊收入高低不往别家店串。'
        : ''),
  });
  chain.push({
    step: '传到舍得花',
    levelTxt: p.priceSens >= 0.62 ? '▲ 对价格敏感'
      : p.priceSens < 0.45 ? '● 不太计较价格' : '● 价格适中就好',
    text: '这片街坊一顿饭人均舍得花约 ' + _causal363Money(p.avgSpend) +
      '，' + p.priceName + '；最爱' + p.topKinds.join('、') +
      '，本店做' + (p.kind || '没登记业态') +
      (p.topKinds.indexOf(p.kind) >= 0
        ? '正对口味' : '不在街坊前三，主推里带一道招牌引人进门更顺') +
      '。外卖约占街坊吃饭的 ' + base.profile.takeoutPct +
      '%，夜宵热闹程度约 ' + base.profile.nightPct + '%。' +
      '套餐价格带放在 ' + _causal363Money(Math.round(p.avgSpend * 0.8)) +
      '–' + _causal363Money(Math.round(p.avgSpend * 1.2)) +
      ' 最贴街坊口袋，改不改价你自己定，这里不自动改价。',
  });
  chain.push({
    step: '传到商圈热度',
    levelTxt: demand.heat >= 68 ? '▲ 街坊需求旺'
      : demand.heat < 44 ? '▼ 街坊需求偏淡' : '● 街坊需求平稳',
    text: '今天这片商圈' + demand.heatName + '，热度约 ' + demand.heat +
      ' 分。' + (demand.parts.length
        ? demand.parts.map(function (x) {
            return x.name + '那一截来客' +
              _causal363PctPoints(x.deltaPct / 100) + '（' + x.text + '）';
          }).join('；') + '。'
        : '今天没有发薪、周末、节假日这些额外挪动。') +
      (payPart
        ? '发薪旬就是街坊刚发工资、手头松一截的日子，收入低的商圈这一截挪得更明显。'
        : '') +
      (p.adjusting
        ? '正按街坊口味调整着，上面这些挪动已经咬进这家店来客，合计来客' +
          _causal363PctPoints(factor - 1) + '。'
        : '还没按街坊口味调整，上面这些挪动只摆给你看，还没咬进这家店来客，' +
          '别的店更不跟着变。'),
  });
  chain.push({
    step: '落到这家店的账',
    levelTxt: month && month.profitYuan != null
      ? (month.profitYuan >= 0 ? '▲ 本月还赚钱' : '▼ 本月在亏钱')
      : '● 本月利润暂缺',
    text: base.impact.text,
  });
  chain.push({
    step: '你能插手',
    levelTxt: base.canAct ? '● 可以亲手办' : '● 先不用插手',
    text: base.canAct
      ? '你可以亲手' + base.actions.filter(function (a) { return a.can; })
          .map(function (a) {
            return a.name + '，花 ' + _causal363Money(a.costYuan) +
              (a.key === 'survey' && a.doneTxt
                ? '，' + a.doneTxt + '出结果'
                : a.key === 'adjust' && a.untilTxt
                  ? '，管到' + a.untilTxt + '，来客约多 ' + a.gainPct + '%'
                  : '');
          }).join('；') +
        '。钱从公司现金真出，办完记在下面台账里，到日子回来对结果。' +
        (base.actions.filter(function (a) { return !a.can && a.why; }).length
          ? base.actions.filter(function (a) { return !a.can && a.why; })
              .map(function (a) { return a.name + '眼下办不了：' + a.why; })
              .join('') : '')
      : base.whyNot,
  });
  base.chain = chain;
  base.known = true;
  base.text = base.dateTxt + base.profile.areaTxt + '街坊' + p.incomeName +
    '，一顿人均舍得花约 ' + _causal363Money(p.avgSpend) + '，' +
    demand.heatName + '（热度约 ' + demand.heat + ' 分）' +
    (tk.ticket != null ? '；这家店客单价约 ' + _causal363Money(tk.ticket) : '') +
    (month && month.profitYuan != null
      ? '，本月经营利润' + (month.profitYuan >= 0 ? '▲ ' : '▼ ') +
        _causal363Money(month.profitYuan)
      : '，本月利润暂缺') + '。';
  return base;
}

/* ---------- 干预：调研 / 按口味调整，经现有出口真办 ---------- */
function causal363Act(storeId, action, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _causal363Day();
  var reject = function (reason, msg, extra) {
    var r = { ok: false, reason: reason, msg: msg };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    _causal363Msg = msg;
    return r;
  };
  var store = _causal363BadId363(storeId) ? null : _causal363Store363(storeId);
  if (!store) {
    return reject('store', '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  if (action !== 'survey' && action !== 'adjust') {
    return reject('action', '没认出这是哪一件事，先看卡上的两项再选，钱一分没动。');
  }
  var doFn = action === 'survey'
    ? (typeof popSurveyDo === 'function' ? popSurveyDo : null)
    : (typeof popAdjustDo === 'function' ? popAdjustDo : null);
  if (!_causal363Pop363() || !doFn) {
    return reject('missing', '街坊的账暂缺，先不能办，钱一分没动。');
  }
  /* 先只读核一遍够不够格：核不过整笔不动、台账不记。 */
  var view = causal363View(store.id);
  var act = null;
  view.actions.forEach(function (a) { if (a.key === action) act = a; });
  if (!act || !act.can) {
    return reject('blocked',
      (act && act.why) ? act.why + '钱一分没动。'
        : '眼下办不了，钱一分没动。',
      { cost: act ? act.costYuan : null });
  }
  /* 真动作只经街坊账这一处出口：它拒绝就整笔不动，本卡
   * 台账也不记；它办成，钱与安排都在街坊账上。 */
  var r = null;
  try { r = doFn(store.id, opts); } catch (e) { r = null; }
  if (!r || !r.ok) {
    return reject((r && r.reason) || 'settle',
      (r && r.msg) ? r.msg : '这件事没能办成，钱一分没动，稍后再试。',
      { cost: (r && r.cost) || null,
        needFounderConfirm: !!(r && r.needFounderConfirm) });
  }
  var actionName = action === 'survey' ? '做居民调研' : '按街坊口味调整';
  var reviewDay = action === 'survey'
    ? (r.doneDay || today + 3)
    : today + _causal363Params.reviewDays;
  var basis = _causal363Date(today) + view.profile.areaTxt + '街坊' +
    view.profile.incomeName + '，一顿人均舍得花约 ' +
    _causal363Money(view.profile.avgSpend) + '，' + view.demand.heatName +
    '（热度约 ' + view.demand.heat + ' 分）' +
    (view.impact.ticketYuan != null
      ? '，这家店客单价约 ' + _causal363Money(view.impact.ticketYuan)
      : '') +
    '。老板亲手' + actionName + '，花了 ' + _causal363Money(r.cost) +
    '，' + _causal363Date(reviewDay) + '回来对结果。';
  var st = _causal363Ensure363();
  var docNo = '';
  if (st) {
    var seq = _causal363NextSeq363(st);
    docNo = _causal363DocNo363(seq, today);
    st.seq = seq;
    st.entries.unshift({
      id: 'causal363-' + seq, docNo: docNo, kind: action,
      storeId: store.id, storeName: String(store.name || ''),
      city: view.profile.city, zone: view.profile.zone,
      actionName: actionName, cost: r.cost,
      incomeName: view.profile.incomeName,
      avgSpend: view.profile.avgSpend, heat: view.demand.heat,
      revenue: view.impact.revenueYuan, todayCust: view.impact.todayCust,
      ticket: view.impact.ticketYuan,
      scaleLowWan: view.profile.scaleLowWan,
      scaleHighWan: view.profile.scaleHighWan,
      day: today, reviewDay: reviewDay, basis: basis,
    });
    var clean = _causal363Peek363();
    if (clean) GAME.state.cross.causal363 = clean;
  }
  _causal363Msg = '✓ ' + actionName + '办完了：' +
    String(store.name || '这家店') + '花了 ' + _causal363Money(r.cost) +
    '，从公司现金出。这件事的来龙去脉记在下面台账里' +
    (docNo ? '（' + docNo + '）' : '') + '，' +
    _causal363Date(reviewDay) + '回来对结果。';
  return {
    ok: true, docNo: docNo, storeId: store.id, kind: action,
    actionName: actionName, cost: r.cost,
    day: today, dateTxt: _causal363Date(today),
    reviewDay: reviewDay, reviewTxt: _causal363Date(reviewDay),
    doneTxt: r.doneTxt || '', untilTxt: r.untilTxt || '',
    gainPct: (typeof r.gainPct === 'number') ? r.gainPct : null,
    basis: basis, msg: _causal363Msg,
  };
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _causal363BtnStyle363(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _causal363Row363(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _causal363Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _causal363Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _causal363Esc(valueTxt) + '</span></div>';
}
function causal363CardHTML(storeId, opts) {
  var view = causal363View(storeId, opts);
  var html = '<div class="causal363-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '区域经理把街坊的样子和店里的账摆在桌上：这片商圈的人收入怎么样、' +
    '一顿舍得花多少、刚发工资的日子热不热闹、最后落到这家店多少客多少利润，' +
    '都一步一步写在下面。账上没记上的就写暂缺，不编数。' +
    '没摸清街坊可以先亲手调研，摸清了可以亲手按街坊口味调整，钱从公司现金真出。' +
    '</div>';
  if (_causal363Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _causal363Esc(_causal363Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-causal363-store="' +
        _causal363Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _causal363BtnStyle363(active) + '">' +
        _causal363Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store || !view.chain.length) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _causal363Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _causal363Esc(view.text) + '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _causal363Esc(view.store.name) + ' · ' +
    _causal363Esc(view.profile.areaTxt) + '街坊的钱怎么传到店里</div>';
  view.chain.forEach(function (c, i) {
    html += '<div style="padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
      '<span style="font-weight:700;color:#f3d98b">' + (i + 1) + '. ' +
      _causal363Esc(c.step) + '</span> ' +
      '<span style="opacity:.85;font-size:12px">' +
      _causal363Esc(c.levelTxt) + '</span>' +
      '<div>' + _causal363Esc(c.text) + '</div></div>';
  });
  if (view.regions.length > 1) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '各片商圈各算各的</div>';
    view.regions.forEach(function (r) {
      html += _causal363Row363(
        r.storeName + ' · ' + r.city + (r.zone ? '·' + r.zone : ''),
        r.incomeName + ' · 人均约 ' + _causal363Money(r.avgSpend) +
          ' · 热度 ' + r.heat,
        r.isSelf ? '就是这家店'
          : r.adjusting ? '正按自己街坊口味调整，来客' +
              _causal363PctPoints(r.factor - 1)
            : '没跟着别家店一起变');
    });
  }
  if (view.canAct) {
    html += '<div style="margin:6px 0">';
    view.actions.forEach(function (a) {
      if (!a.can) return;
      html += '<button type="button" data-causal363-action="' +
        _causal363Esc(a.key) + '" style="' + _causal363BtnStyle363(true) +
        '">亲手' + _causal363Esc(a.name) + '：花 ' +
        _causal363Money(a.costYuan) +
        (a.key === 'survey' && a.doneTxt ? '，' + _causal363Esc(a.doneTxt) + '出结果'
          : a.key === 'adjust' && a.untilTxt
            ? '，管到' + _causal363Esc(a.untilTxt) : '') +
        '</button>';
    });
    html += '<div style="opacity:.78;font-size:12px">' +
      '钱从公司现金真出；调研只认这一片商圈，调整只动这一家店，' +
      '别的店不跟着变，也不会重复收一遍。</div></div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _causal363Esc(m) + '</div>';
  });
  var mine = view.entries.filter(function (o) {
    return String(o.storeId) === String(view.store.id);
  });
  if (mine.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店插过手的事</div>';
    mine.slice(0, 6).forEach(function (o) {
      html += _causal363Row363(o.dateTxt + ' · ' + o.docNo,
        o.actionName + ' ' + _causal363Money(o.cost),
        o.city + (o.zone ? '·' + o.zone : '') + '街坊' + o.incomeName +
          '，' + o.reviewTxt + '回来对结果');
      html += '<div style="opacity:.88;font-size:12px;margin:2px 0">' +
        _causal363Esc(o.outcomeTxt) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function causal363Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = causal363CardHTML(_causal363SelStore);
          causal363Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._causal363Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._causal363Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-causal363-store]', function (b) {
    _causal363SelStore = b.getAttribute('data-causal363-store');
    draw();
  });
  bindAll('[data-causal363-action]', function (b) {
    var view = causal363View(_causal363SelStore);
    if (!view.store) { draw(); return; }
    causal363Act(view.store.id, b.getAttribute('data-causal363-action'), {});
    draw();
  });
}
/* 城市页、单店详情或运营管理中心挂载：整张卡摆到眼前，
 * 点选门店、亲手调研调整后重画。 */
function causal363Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _causal363SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>街坊的钱怎么传到店里</h4><div id="causal363Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#causal363Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = causal363CardHTML(_causal363SelStore);
    causal363Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 街坊的钱怎么传到店里结束 v3.63 ================= */
