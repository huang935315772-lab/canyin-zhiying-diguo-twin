/* ================= 建设怎么传到店里（sandbox/causal366.js）v3.66 =================
 * 因果第五链，接着食材、天气、街坊收入、开店扩张往下
 * 走：这一回摆的是建设。身边有店在筹开装修、自家有楼
 * 在盖、商圈样子在变，先变的是路上的人怎么来、哪个时
 * 段挤，再变的是这片铺面值不值钱、房东开口要多少租，
 * 最后落到眼前这家店的账上，租金占营收几成、利润还剩
 * 多少。本卡把五步摆清：源头建设与商圈变化 → 传到路
 * 上客流 → 传到租金与铺位价值 → 落到这家店的账 → 你
 * 能插手。只摆这一条链，其余逐版轮动，不假装做完。
 *
 * 读数从哪来（只读现账，不另造一本、不另造算法）：
 *   - 建设只认现账：同城同商圈一家一家筹开的读筹开台
 *     账（几家在筹、什么阶段、已花多少、计划哪天开
 *     业），自家盖楼读物业家底账（几栋在建、盖到哪
 *     一步、投了多少、眼下值多少、建成收租的每月净收
 *     多少）。地铁新线修到哪、哪天开通、围挡占哪段
 *     路、邻里楼盘盖到几层，眼下没有一本账记着，卡上
 *     明说暂缺，不编开通日、不编围挡影响。商圈样子读
 *     街坊账（哪类商圈、周边约多少人、调研过没有）与
 *     选址那边的商圈客流同行数（有就摆，没有明说暂
 *     缺）；楼市景气与新签续签租金涨跌读城里大势那本
 *     账，没接上就明说暂缺，不拿平常水平冒充读数。
 *   - 路上客流读人流账（步行/地铁公交/开车/骑行各占
 *     几成、四个时段哪个最挤、正开通着哪档引流、多引
 *     的那一小截是多少）与街坊热度账（今天热度、路上
 *     拥堵那一截挪了多少来客）。门口人流平日本来就在
 *     日常来客里，本卡只摆构成对照，不把整份人流再加
 *     进营收；引流多引的那一截已经算在来客里，也不另
 *     加一遍钱。
 *   - 租金与铺位读租约账（现在什么租约、月租多少、每
 *     平方米多少、押金多少、哪天到期、免租还剩几天、
 *     欠没欠租）与租金谈判报价（保底加提成保底多少提
 *     几个点、按近月营收推算每月交多少、商场点头的把
 *     握多大）。自家铺子值多少、住在自家楼里省下的市
 *     场租金多少，读物业家底账；租来的铺面转让能卖多
 *     少没有账记着，明说暂缺，不拿月租硬折一个价。已
 *     签的租约不因楼市涨跌回头改价，只有新签续签报价
 *     跟着走，卡上分开摆。
 *   - 这家店的账读门店现账（今天结账客人、营收、客单
 *     价）与单店一单账（unitecon355StoreView，在场才
 *     读）：本月营收、估算单量、食材人工租金水电、经
 *     营利润、每卖一百块剩多少、一天卖多少单才不亏。
 *     租金占营收几成是现账数字的加减乘除。读不到明说
 *     暂缺，不编利润。
 *   - 区域各算各：每座城的店数、今天客人、营收、月租
 *     合计、在筹的店与在建的楼按那座城自己的账算，广
 *     州盖楼不会让上海的店跟着涨租；给一家店开通引流
 *     只动这家店，谈租金只动这家店的租约，别的店客
 *     人与月租一分不变。
 *   - 防双计：引流与谈判的钱只在办的那一次从公司现金
 *     出、记在各自原账上，本卡只记一笔追踪台账对照，
 *     不再扣第二遍；谈成提成后租金差额仍只在租金账那
 *     一处对账，本卡不另算一笔租金；筹开已花的钱与盖
 *     楼投的钱是两笔不同的钱，分开摆不加成一个数。
 *
 * 老板亲手干预经现成的两处出口：路上的人接不住，先亲
 * 手开通一档时段引流（popFlowOpenDo，选最对路的时
 * 段，花多少管到哪天照人流账，预计多引几成来客回来
 * 对）；固定租金硬扛着客流起伏，亲手跟房东谈保底加
 * 提成（rentOpsNegotiate，已经是保底加提成的谈纯提
 * 成，谈判费照租金账，几天出结果回来对）。搬迁、买
 * 铺、进综合体不在这张卡上代办——搬去哪、买不买得老
 * 板在物业那边定，这里只把客流与租金摆清。办成后本
 * 卡记一笔追踪台账：哪天插的手、哪家店哪片商圈、当
 * 时几家在筹几栋在建、热度客人月租利润多少、花了多
 * 少、哪天回看。回看只对照：引流的看管期内多引那一
 * 截与结账客人营收跟插手那天比怎么样，谈租金的看谈
 * 成没有、现在什么租约月租多少，明说日子不一样、只
 * 对照不把涨跌全算在这一次头上，不另结一笔钱。拒绝
 * 零副作用（本卡台账与现金而言）：假店、没认出的动
 * 作、人流账或租金账不在场、引流正开通着还剩很多
 * 天、租约样子不用重谈或正在谈、现金不够、大额没亲
 * 手确认，一律整笔不动，台账不记。
 *
 * 状态挂 GAME.state.cross.causal366（随全量克隆进存
 * 档，存档格式仍为 1），懒种子：只看卡、选店都不落
 * 键，第一次真引流或真谈租金办成才落键；旧档没有这
 * 一格照常打开，开局零变化。看卡时街坊、人流、租金、
 * 大势、单店那几本账顺手清洗的懒种子，本卡看完原样
 * 放回，只看一眼不改账。读档清洗只认白名单字段，原
 * 型键和多余格子写不进来，未来的日子收回。文案只写
 * 游戏世界的事，日期一律年月日，按钮不小于 44px，
 * 涨跌与结果带字带形不只靠颜色，卡面深玻璃、暖象
 * 牙、墨绿、黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 pop-ops.js、pop-flow-ops.js、
 *     rent-ops.js、storeops/property.js、macro-ops.js、
 *     unitecon355.js、expand.js 之后最好（商圈样子、
 *     路上人流、租约报价、物业家底、楼市景气、本月利
 *     润、商圈客流都读得到），任一不在场也守卫降级、
 *     明说暂缺；人流账不在场不能引流，租金账不在场不
 *     能谈租金。
 *   - 界面：城市页、单店详情或拓展建设中心挂
 *     causal366Mount(el, 店id) 一行（自带选店、五步追
 *     踪、各城对照、引流与谈租金按钮与结果回看，第三
 *     个参数可给整页重画回调）；或摆
 *     causal366CardHTML(店id) 后 causal366Bind(box, 重
 *     画函数) 绑按钮。只读数据调 causal366View(店
 *     id)，干预调 causal366Act(店id, 'flow'|'rent',
 *     opts)，opts 原样透传给引流与谈租金那两处（大额
 *     确认等）。
 *   - 日界：不需要。引流到期与谈判出结果仍走人流账、
 *     租金账自己的日推进，本卡回看时按日子读现账现
 *     算，不靠日推进扣钱。
 *   - 读档后调 causal366Restore(存档里的
 *     cross.causal366，旧档传 undefined 清残留）。
 * 函数名查重：causal366 / _causal366 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过，node_modules 除
 * 外）。 */
var _causal366Params = {
  entryCap: 60,      /* 追踪台账留最近这么多笔 */
};
var _causal366SelStore = null;  /* 卡上点选的门店，只存页面变量 */
var _causal366Msg = '';

/* ---------- 小工具 ---------- */
function _causal366Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _causal366Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _causal366Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _causal366Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _causal366Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _causal366Pct(share) {
  return Math.round((+share || 0) * 100) + '%';
}
function _causal366DocNo366(seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return 'JS-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _causal366Ymd366(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，台账记录不会因为序号太长被清洗丢掉。 */
function _causal366NextSeq366(st0) {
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
function _causal366BadId366(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _causal366HasState366() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.causal366 &&
      typeof GAME.state.cross.causal366 === 'object' &&
      !Array.isArray(GAME.state.cross.causal366));
  } catch (e) { return false; }
}
function _causal366Blank366(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
/* 坏档清洗（v3.77 与 v3.73 模板统一）：只认白名单字段，未来的日子收回今天，回看日
 * 收在插手后四十天内，原型键和多余格子一律丢掉。清洗的
 * 是副本，原账一个字不动。 */
function _causal366Clean366(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _causal366Day();
  var entries = [];
  /* 全量筛：整本扫完、验真排序后才去重截断，前面堆多少
   * 假记录也挤不掉真记录。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '');
    var docM = /^JS-(\d{8})-(\d{3,9})$/.exec(docNo);
    if (!docM) return;
    if (o.kind !== 'flow' && o.kind !== 'rent') return;
    if (_causal366BadId366(o.storeId)) return;
    if (!(typeof o.storeId === 'number' && isFinite(o.storeId)) &&
        !(typeof o.storeId === 'string' && o.storeId.length <= 64)) return;
    var cost = Math.round(_causal366Num(o.cost, 1, 100000000, 0));
    if (!(cost > 0)) return;
    var day = Math.min(today, Math.round(_causal366Num(o.day, 0, 100000, 0)));
    if (!(day >= 1) || docM[1] !== _causal366Ymd366(day)) return;
    var reviewDay = Math.round(_causal366Num(o.reviewDay, day, day + 40, day + 7));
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
      prepCount: baseNum(o.prepCount, 100000),
      devCount: baseNum(o.devCount, 100000),
      heat: baseNum(o.heat, 100),
      todayCust: baseNum(o.todayCust, 1000000),
      revenueYuan: baseNum(o.revenueYuan, 100000000),
      monthlyRentYuan: baseNum(o.monthlyRentYuan, 100000000),
      profitYuan: (typeof o.profitYuan === 'number' && isFinite(o.profitYuan))
        ? Math.round(_causal366Num(o.profitYuan, -100000000, 100000000, 0)) : null,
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
  if (entries.length > _causal366Params.entryCap) {
    entries = entries.slice(0, _causal366Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    seqSeen = Math.max(seqSeen, seqOf(o));
  });
  return {
    v: 1,
    /* 序号封顶九位：存档里塞再大的数也撑不爆下一张单号。 */
    seq: Math.min(999999999, Math.max(seqSeen,
      Math.round(_causal366Num(st.seq, 0, 999999999, entries.length)))),
    engagedDay: Math.min(today,
      Math.round(_causal366Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _causal366Peek366() {
  if (!_causal366HasState366()) return null;
  try {
    return _causal366Clean366(
      JSON.parse(JSON.stringify(GAME.state.cross.causal366)));
  } catch (e) { return null; }
}
function _causal366Ensure366() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_causal366HasState366()) {
    GAME.state.cross.causal366 = _causal366Blank366(_causal366Day());
  }
  var clean = _causal366Peek366();
  if (clean) GAME.state.cross.causal366 = clean;
  return GAME.state.cross.causal366;
}
/* 读档后以存档为准：传存档里的 causal366，旧档传
 * undefined 删掉残留，不串档。 */
function causal366Restore(saved) {
  if (arguments.length === 0) return _causal366Peek366();
  _causal366Msg = '';
  _causal366SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.causal366 =
      _causal366Clean366(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.causal366;
  }
  return _causal366Peek366();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _causal366Stores366() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_causal366BadId366(s.id); }) : [];
  } catch (e) { return []; }
}
function _causal366Store366(storeId) {
  var hit = null;
  _causal366Stores366().forEach(function (s) {
    if (String(s.id) === String(storeId)) hit = s;
  });
  return hit;
}
function _causal366Open366(store) {
  return !!store && store.status !== '停业整顿' && store.status !== '已关闭' &&
    store.status !== '已关店' && store.status !== '装修中' &&
    store.status !== 'closed';
}
function _causal366Cash366() {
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
 * 中间没有别的事插进来，放回是安全的。真引流真谈租金
 * （causal366Act）不走这里，钱和安排真落账。 */
function _causal366ReadOnly366(fn) {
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
/* 筹开台账只窥视已有那一格，不调会推进日子的入口。 */
function _causal366Prep366(store, today) {
  try {
    var cross = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.cross : null;
    var ep = (cross && cross.expPrep && typeof cross.expPrep === 'object' &&
      !Array.isArray(cross.expPrep) && Array.isArray(cross.expPrep.projects))
      ? cross.expPrep : null;
    if (!ep) return null;
    var out = { sameZone: 0, sameCity: 0, spentYuan: 0,
      nextOpenDay: null, stages: [] };
    ep.projects.slice(0, 500).forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      if (['已放弃', '已复盘', '爬坡跟踪'].indexOf(p.stage) >= 0) return;
      if (String(p.city || '') !== String(store.city || '')) return;
      out.sameCity++;
      if (store.zone && String(p.area || '') === String(store.zone)) {
        out.sameZone++;
        if (typeof p.spent === 'number' && isFinite(p.spent)) {
          out.spentYuan += Math.max(0, Math.round(p.spent));
        }
        var stage = String(p.stage || '').slice(0, 12);
        if (stage && out.stages.indexOf(stage) < 0) out.stages.push(stage);
        if (typeof p.plannedOpenDay === 'number' &&
            isFinite(p.plannedOpenDay) && p.plannedOpenDay >= today &&
            (out.nextOpenDay == null || p.plannedOpenDay < out.nextOpenDay)) {
          out.nextOpenDay = Math.floor(p.plannedOpenDay);
        }
      }
    });
    return out;
  } catch (e) { return null; }
}
/* 自家盖楼与铺位家底读物业家底账；不在场就退回只窥视
 * 物业台账已有那一格数栋数，值多少不自己折。 */
function _causal366Property366(store) {
  var out = { known: false, building: null, buildingSameCity: null,
    renting: null, investedYuan: null, valueYuan: null,
    monthlyNetYuan: null, ownedValueYuan: null,
    marketRentYuan: null, names: [] };
  try {
    if (typeof propPortfolio === 'function') {
      var pf = propPortfolio();
      if (pf && Array.isArray(pf.projects)) {
        out.known = true;
        out.building = 0; out.buildingSameCity = 0; out.renting = 0;
        out.investedYuan = 0; out.valueYuan = 0; out.monthlyNetYuan = 0;
        pf.projects.slice(0, 200).forEach(function (p) {
          if (!p || typeof p !== 'object') return;
          if (p.status === '建设中') {
            out.building++;
            if (String(p.city || '') === String(store.city || '')) {
              out.buildingSameCity++;
              var nm = String(p.name || '').slice(0, 24);
              if (nm && out.names.indexOf(nm) < 0) out.names.push(nm);
            }
          }
          if (p.status === '招商收租') out.renting++;
          if (typeof p.invested === 'number' && isFinite(p.invested)) {
            out.investedYuan += Math.max(0, Math.round(p.invested));
          }
          if (typeof p.value === 'number' && isFinite(p.value)) {
            out.valueYuan += Math.max(0, Math.round(p.value));
          }
          if (typeof p.monthlyNet === 'number' && isFinite(p.monthlyNet)) {
            out.monthlyNetYuan += Math.round(p.monthlyNet);
          }
        });
        (pf.owned || []).forEach(function (r) {
          if (r && String(r.storeId) === String(store.id) &&
              typeof r.value === 'number' && isFinite(r.value)) {
            out.ownedValueYuan = Math.round(r.value);
          }
        });
        (pf.selfDev || []).forEach(function (r) {
          if (r && String(r.storeId) === String(store.id) &&
              typeof r.marketRentMonthly === 'number' &&
              isFinite(r.marketRentMonthly)) {
            out.marketRentYuan = Math.round(r.marketRentMonthly);
          }
        });
        return out;
      }
    }
  } catch (e) {}
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.property : null;
    if (st && typeof st === 'object' && !Array.isArray(st) &&
        Array.isArray(st.projects)) {
      out.known = true;
      out.building = 0; out.buildingSameCity = 0; out.renting = 0;
      st.projects.slice(0, 200).forEach(function (p) {
        if (!p || typeof p !== 'object') return;
        if (p.status === '建设中') {
          out.building++;
          if (String(p.city || '') === String(store.city || '')) {
            out.buildingSameCity++;
          }
        }
        if (p.status === '招商收租') out.renting++;
      });
    }
  } catch (e) {}
  return out;
}
function _causal366Lease366(store) {
  try {
    if (typeof propLeaseOf === 'function') {
      var l = propLeaseOf(store);
      if (l && typeof l === 'object') return l;
    }
  } catch (e) {}
  return null;
}
var _causal366LeaseModeNames366 = {
  lease: '租来的铺面', owned: '自家铺面', mall: '综合体里保底加分成',
  selfDev: '住在自家楼里免租金', closed: '已经撤了',
};
function _causal366Ticket366(store) {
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
/* 一笔插手到今天的结果：回看日到了就拿现账对照，只对照
 * 不另结钱；还没到就明说哪天回来对。 */
function _causal366Outcome366(entry, today) {
  if (today < entry.reviewDay) {
    return { done: false,
      text: '● 已经办好，' + _causal366Date(entry.reviewDay) +
        '回来对结果，先不编涨跌。' };
  }
  return _causal366ReadOnly366(function () {
    var store = _causal366Store366(entry.storeId);
    if (!store) {
      return { done: true,
        text: '● 回看的日子到了，这家店找不着了，结果先对不了，不编数。' };
    }
    var tk = _causal366Ticket366(store);
    if (entry.kind === 'flow') {
      var flow = null;
      try {
        if (typeof popFlowOf === 'function') flow = popFlowOf(store.id, today);
      } catch (e) { flow = null; }
      return { done: true,
        text: '✓ ' + _causal366Date(entry.reviewDay) + '回看：' +
          entry.storeName + (flow && flow.prog
            ? '正开通着' + flow.prog.progName + '，多引的那一截来客约 ' +
              Math.round(flow.trafficDelta * 1000) / 10 +
              '%，已经算在日常来客里，不另加一遍钱；'
            : '这一档引流已经到期，多引的那一截回落了；') +
          (entry.todayCust != null && tk.todayCust != null
            ? '结账客人从插手那天约 ' + entry.todayCust + ' 人到今天约 ' +
              tk.todayCust + ' 人'
            : '结账客人暂缺，先不对人数') +
          (entry.revenueYuan != null && tk.revenueYuan != null
            ? '，营收从约 ' + _causal366Money(entry.revenueYuan) +
              ' 到约 ' + _causal366Money(tk.revenueYuan)
            : '，营收暂缺') +
          '。日子不一样、路上人流也不同，只对照给你看，' +
          '不把变化全算在这一回引流头上，也不另结一笔钱。' };
    }
    var q = null;
    try {
      if (typeof rentOpsQuote === 'function') {
        q = rentOpsQuote(store.id, 'baseShare') ||
          rentOpsQuote(store.id, 'pureShare');
      }
    } catch (e) { q = null; }
    var lease = _causal366Lease366(store);
    var curName = q ? ({ fixed: '固定租金', baseShare: '保底加提成',
      pureShare: '纯提成' }[q.curMode] || q.curMode) : '';
    return { done: true,
      text: '✓ ' + _causal366Date(entry.reviewDay) + '回看：' +
        entry.storeName + (q && q.talk
          ? '跟房东还在谈，结果还没落账，先不编谈成没有；'
          : q
            ? '现在是' + curName + '，'
            : '租约样子暂缺，先不对数；') +
        (entry.monthlyRentYuan != null && lease &&
            typeof lease.monthlyRent === 'number'
          ? '月租从插手那天约 ' + _causal366Money(entry.monthlyRentYuan) +
            ' 到今天约 ' + _causal366Money(lease.monthlyRent)
          : '月租暂缺') +
        '。谈成提成后每月交多少随营收走、差额只在租金账那一处对，' +
        '这里只对照给你看，不把变化全算在这一回谈判头上，' +
        '也不另结一笔钱。' };
  });
}

/* ---------- 追踪视图（只看不落键） ---------- */
function causal366View(storeId) {
  var today = _causal366Day();
  var base = {
    known: false, day: today, dateTxt: _causal366Date(today),
    store: null,
    stores: _causal366Stores366().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店'),
        city: String(s.city || ''), zone: String(s.zone || '') };
    }),
    build: null, traffic: null, rent: null, impact: null,
    regions: [], chain: [],
    actions: [], canAct: false, whyNot: '',
    entries: [], missing: [], text: '',
  };
  var st = _causal366Peek366();
  if (st) {
    base.entries = st.entries.map(function (o) {
      var oc = _causal366Outcome366(o, today);
      return {
        docNo: o.docNo, kind: o.kind, storeId: o.storeId,
        storeName: o.storeName, city: o.city, zone: o.zone,
        actionName: o.actionName, cost: o.cost,
        prepCount: o.prepCount, devCount: o.devCount, heat: o.heat,
        todayCust: o.todayCust, revenueYuan: o.revenueYuan,
        monthlyRentYuan: o.monthlyRentYuan, profitYuan: o.profitYuan,
        day: o.day, dateTxt: _causal366Date(o.day),
        reviewDay: o.reviewDay, reviewTxt: _causal366Date(o.reviewDay),
        basis: o.basis, outcomeTxt: oc.text, outcomeDone: oc.done,
      };
    });
  }
  var wantStore = (storeId != null && storeId !== '')
    ? storeId : _causal366SelStore;
  var store = (wantStore != null && wantStore !== '')
    ? _causal366Store366(wantStore) : (_causal366Stores366()[0] || null);
  if (!store) {
    base.text = (wantStore != null && wantStore !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看建设怎么传到店里。'
      : '眼下还没有门店，等第一家店开起来再看建设怎么传到店里。';
    base.missing.push(base.text);
    base.whyNot = base.text;
    return base;
  }
  var tk = _causal366Ticket366(store);
  base.store = { id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''),
    area: (typeof store.area === 'number' && isFinite(store.area))
      ? store.area : null,
    revenueYuan: tk.revenueYuan, todayCust: tk.todayCust,
    ticketYuan: tk.ticketYuan, open: _causal366Open366(store) };
  return _causal366ReadOnly366(function () {
    return _causal366Build366(base, store, today, tk);
  });
}
function _causal366Build366(base, store, today, tk) {
  var openStores = _causal366Stores366().filter(_causal366Open366);
  var cashYuan = _causal366Cash366();

  /* 源头：筹开、自家盖楼、商圈样子、楼市景气 */
  var prep = _causal366Prep366(store, today);
  var prop = _causal366Property366(store);
  var profile = null;
  try {
    if (typeof popProfileOf === 'function') profile = popProfileOf(store, today);
  } catch (e) { profile = null; }
  var areaFacts = null;
  try {
    if (typeof cityAreaFacts === 'function' && store.city && store.zone) {
      areaFacts = cityAreaFacts(store.city, store.zone);
    }
  } catch (e) { areaFacts = null; }
  var macro = null;
  try {
    if (typeof macroSnapshot === 'function') {
      var ms = macroSnapshot();
      if (ms && ms.engaged) {
        macro = {
          propertyIndex: (ms.indicators &&
            typeof ms.indicators.property === 'number')
            ? Math.round(ms.indicators.property) : null,
          propertyDelta: (ms.deltas &&
            typeof ms.deltas.property === 'number')
            ? Math.round(ms.deltas.property * 10) / 10 : null,
          rentPct: (ms.coefficients &&
            typeof ms.coefficients.rent === 'number')
            ? Math.round((ms.coefficients.rent - 1) * 1000) / 10 : null,
          phaseName: String(ms.phaseName || ''),
        };
      }
    }
  } catch (e) { macro = null; }
  base.build = {
    prep: prep, property: prop,
    zoneName: profile ? profile.zoneName : '',
    zoneKnown: profile ? !!profile.zoneKnown : !!store.zone,
    scaleLowWan: profile ? profile.scaleLowWan : null,
    scaleHighWan: profile ? profile.scaleHighWan : null,
    surveyed: profile ? !!profile.surveyed : null,
    areaFlow: (areaFacts && typeof areaFacts.flow === 'number')
      ? areaFacts.flow : null,
    areaComp: (areaFacts && typeof areaFacts.comp === 'number')
      ? areaFacts.comp : null,
    areaSpend: (areaFacts && typeof areaFacts.spend === 'number')
      ? areaFacts.spend : null,
    macro: macro,
    externalKnown: false,
  };
  base.missing.push('地铁新线修到哪、哪天开通、围挡占哪段路、邻里楼盘盖到几层，' +
    '眼下没有一本账记着，暂缺不编；这里只认自家筹开、自家盖楼与商圈样子。');
  if (!prep) base.missing.push('一家一家筹开的台账暂缺，同商圈几家在筹先不编数。');
  if (!prop.known) base.missing.push('物业家底的账暂缺，自家几栋楼在建先不编数。');
  if (!profile) {
    base.missing.push(base.store.name + '周边商圈样子的账暂缺，周边多少人先不编数。');
  }
  if (base.build.areaFlow == null) {
    base.missing.push('这片商圈一天多少客流、同行多少家暂缺，先不编数；' +
      '签新铺前要实地蹲点数人头。');
  }
  if (!macro) {
    base.missing.push('楼市景气的账暂缺，新签续签租金往哪边走先不编数。');
  }

  /* 路上客流：人流构成 + 热度拥堵 */
  var flow = null;
  try {
    if (typeof popFlowOf === 'function') flow = popFlowOf(store.id, today);
  } catch (e) { flow = null; }
  var demand = null;
  try {
    if (typeof popDemandOf === 'function') demand = popDemandOf(store.id, today);
  } catch (e) { demand = null; }
  var congPart = null;
  if (demand && Array.isArray(demand.parts)) {
    demand.parts.forEach(function (x) {
      if (x && x.name === '路上拥堵') congPart = x;
    });
  }
  base.traffic = {
    known: !!flow,
    rough: flow ? !!flow.rough : null,
    dayName: flow ? flow.dayName : '',
    modes: flow ? flow.modes.map(function (m) {
      return { id: m.id, name: m.name, share: m.share };
    }) : [],
    periods: flow ? flow.periods.map(function (p) {
      return { id: p.id, name: p.name, progName: p.progName,
        share: p.share, strength: p.strength,
        strengthName: p.strengthName };
    }) : [],
    topModeName: flow ? flow.topModeName : '',
    topPeriodName: flow ? flow.topPeriodName : '',
    bestSlot: flow ? flow.bestSlot : '',
    bestSlotName: flow ? flow.bestSlotName : '',
    prog: flow ? flow.prog : null,
    trafficDelta: flow ? flow.trafficDelta : null,
    heat: demand ? demand.heat : null,
    heatName: demand ? demand.heatName : '',
    congestion: demand ? demand.congestion : null,
    congestionPart: congPart
      ? { deltaPct: congPart.deltaPct, text: congPart.text } : null,
    metroShare: profile ? profile.metro : null,
    carShare: profile ? profile.car : null,
    walkShare: profile ? profile.walk : null,
  };
  if (!flow) {
    base.missing.push('门口人流的账暂缺，路上的人怎么来、哪个时段挤先不编数，' +
      '也先不能在这张卡上开通引流。');
  }
  if (!demand) base.missing.push('街坊热度的账暂缺，今天热不热闹先不编数。');

  /* 租金与铺位：租约 + 谈判报价 + 家底价值 */
  var lease = _causal366Lease366(store);
  var quoteBase = null, quotePure = null;
  try {
    if (typeof rentOpsQuote === 'function') {
      quoteBase = rentOpsQuote(store.id, 'baseShare');
      quotePure = rentOpsQuote(store.id, 'pureShare');
    }
  } catch (e) { quoteBase = null; quotePure = null; }
  var quote = (quoteBase && quoteBase.curMode === 'baseShare')
    ? quotePure : quoteBase;
  var monthlyRent = lease && typeof lease.monthlyRent === 'number'
    ? Math.round(lease.monthlyRent)
    : quote ? quote.fixedMonthly : null;
  base.rent = {
    known: !!(lease || quote),
    mode: lease ? String(lease.mode || '') : '',
    modeName: lease
      ? (_causal366LeaseModeNames366[lease.mode] || String(lease.mode || ''))
      : '',
    monthlyRentYuan: monthlyRent,
    rentPerSqm: lease && typeof lease.rentPerSqm === 'number'
      ? Math.round(lease.rentPerSqm) : null,
    depositYuan: lease && typeof lease.depositHeld === 'number'
      ? Math.round(lease.depositHeld) : null,
    endDay: lease && typeof lease.endDay === 'number' ? lease.endDay : null,
    endTxt: lease && typeof lease.endDay === 'number'
      ? _causal366Date(lease.endDay) : '',
    daysLeft: lease && typeof lease.endDay === 'number'
      ? lease.endDay - today : null,
    freeDaysLeft: lease ? (lease.freeDaysLeft || 0) : null,
    arrearsYuan: lease && typeof lease.arrears === 'number'
      ? Math.round(lease.arrears) : null,
    curMode: quote ? quote.curMode : '',
    curModeName: quote ? ({ fixed: '固定租金', baseShare: '保底加提成',
      pureShare: '纯提成' }[quote.curMode] || quote.curMode) : '',
    quote: quote ? {
      mode: quote.mode, modeName: quote.modeName,
      fixedMonthly: quote.fixedMonthly, baseMonthly: quote.baseMonthly,
      ratePct: Math.round(quote.rate * 1000) / 10,
      estMonthRev: quote.estMonthRev, estDue: quote.estDue,
      estAdj: quote.estAdj, score: quote.score, outlook: quote.outlook,
      fee: quote.fee, days: quote.days, earlyFee: quote.earlyFee,
      can: !!quote.can, reason: String(quote.reason || ''),
      talking: !!quote.talk,
    } : null,
    ownedValueYuan: prop.ownedValueYuan,
    marketRentYuan: prop.marketRentYuan,
    devValueYuan: prop.valueYuan,
    devMonthlyNetYuan: prop.monthlyNetYuan,
  };
  if (!lease && !quote) {
    base.missing.push(base.store.name + '租约的账暂缺，月租多少、哪天到期先不编数，' +
      '也先不能在这张卡上谈租金。');
  } else if (!quote) {
    base.missing.push('租金谈判的账暂缺，保底提成怎么谈先不编数，' +
      '也先不能在这张卡上谈租金。');
  }
  if (prop.ownedValueYuan == null && prop.marketRentYuan == null) {
    base.missing.push('这间铺面转让能卖多少没有账记着，暂缺不拿月租硬折一个价；' +
      '只摆月租与到期日。');
  }

  /* 这家店的账：今天客人营收 + 单店一单账 */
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
    profitYuan: cent(ue.profitC),
    foodYuan: ue.costs ? cent(ue.costs.foodC) : null,
    laborYuan: ue.costs ? cent(ue.costs.laborC) : null,
    rentYuan: ue.costs ? cent(ue.costs.rentC) : null,
    utilYuan: ue.costs ? cent(ue.costs.utilC) : null,
    contribPct: (contrib && typeof contrib.value === 'number')
      ? contrib.value : null,
    breakEvenOrders: (breakEven && typeof breakEven.value === 'number')
      ? breakEven.value : null,
  } : null;
  var rentSharePct = (month && month.rentYuan != null &&
      month.revenueYuan > 0)
    ? Math.round(month.rentYuan / month.revenueYuan * 1000) / 10 : null;
  base.impact = {
    todayCust: tk.todayCust, revenueYuan: tk.revenueYuan,
    ticketYuan: tk.ticketYuan, month: month,
    rentSharePct: rentSharePct, text: '',
  };
  if (month && month.revenueYuan != null) {
    base.impact.text = month.ymTxt + '至今这家店营收 ' +
      _causal366Money(month.revenueYuan) +
      (month.orders ? '、约 ' + month.orders.toLocaleString('zh-CN') + ' 单' : '') +
      '，食材 ' + (month.foodYuan != null ? _causal366Money(month.foodYuan) : '暂缺') +
      '、人工 ' + (month.laborYuan != null ? _causal366Money(month.laborYuan) : '暂缺') +
      '、租金 ' + (month.rentYuan != null ? _causal366Money(month.rentYuan) : '暂缺') +
      (rentSharePct != null ? '（占营收约 ' + rentSharePct + '%）' : '') +
      '、水电燃气 ' + (month.utilYuan != null ? _causal366Money(month.utilYuan) : '暂缺') +
      '，经营利润 ' + (month.profitYuan != null
        ? (month.profitYuan >= 0 ? '▲ ' : '▼ ') + _causal366Money(month.profitYuan)
        : '暂缺（账没记全，算不出来）') +
      (month.contribPct != null
        ? '；每卖一百块钱扣掉食材、水电、退款还剩约 ' + month.contribPct + ' 元'
        : '') +
      (month.breakEvenOrders != null
        ? '，一天卖满约 ' + month.breakEvenOrders + ' 单才够付租金人工'
        : '') + '。建设的钱不在这家店账上重复扣，' +
      '筹开装修记在筹开台账、盖楼记在物业家底，这里只看这家店自己赚不赚钱。';
  } else {
    base.impact.text = '这家店本月营收、成本与利润暂缺，先不编数；' +
      '账记上了这里就会拆开摆。';
    base.missing.push(base.store.name + '本月营收、成本与利润暂缺，先不编数。');
  }

  /* 各城各算各 */
  var byCity = {};
  openStores.forEach(function (s) {
    var city = String(s.city || '没登记城市');
    if (!byCity[city]) {
      byCity[city] = { city: city, stores: 0, todayCust: null,
        revenueYuan: null, monthlyRentYuan: null,
        isSelfCity: city === base.store.city };
    }
    var r = byCity[city];
    r.stores++;
    var stk = _causal366Ticket366(s);
    if (stk.todayCust != null) r.todayCust = (r.todayCust || 0) + stk.todayCust;
    if (stk.revenueYuan != null) {
      r.revenueYuan = (r.revenueYuan || 0) + stk.revenueYuan;
    }
    var sl = _causal366Lease366(s);
    if (sl && typeof sl.monthlyRent === 'number') {
      r.monthlyRentYuan = (r.monthlyRentYuan || 0) + Math.round(sl.monthlyRent);
    }
  });
  base.regions = Object.keys(byCity).map(function (k) {
    return byCity[k];
  }).sort(function (a, b) { return b.stores - a.stores; });

  /* 能插手的两件事：报价读现账，办不办得成账上说了算 */
  var flowQ = null;
  try {
    if (typeof popFlowQuote === 'function') flowQ = popFlowQuote(store.id);
  } catch (e) { flowQ = null; }
  var mkCash = function (can, why, cost) {
    if (can && cost != null && cashYuan != null && cashYuan < cost) {
      return { can: false,
        why: '现金不够，办这一项要 ' + _causal366Money(cost) +
          '，眼下只有 ' + _causal366Money(cashYuan) + '。' };
    }
    return { can: can, why: why };
  };
  var flowGate = (flowQ && flowQ.ok)
    ? mkCash(!!flowQ.can, String(flowQ.reason || ''), flowQ.cost)
    : { can: false, why: '门口人流的账暂缺，先办不了。' };
  var rentGate = quote
    ? mkCash(!!quote.can, String(quote.reason || ''), quote.fee)
    : { can: false, why: '租金谈判的账暂缺，先办不了。' };
  base.actions = [
    {
      key: 'flow',
      name: (flowQ && flowQ.ok) ? '开通' + flowQ.progName : '开通时段引流',
      costYuan: (flowQ && flowQ.ok) ? flowQ.cost : null,
      can: flowGate.can, why: flowGate.can ? '' : flowGate.why,
      note: '只动这家店，多引的那一截已经算在日常来客里，不另加一遍钱',
      slot: (flowQ && flowQ.ok) ? flowQ.slot : '',
      slotName: (flowQ && flowQ.ok) ? flowQ.slotName : '',
      untilTxt: (flowQ && flowQ.ok) ? flowQ.untilTxt : '',
      trafficGainPct: (flowQ && flowQ.ok) ? flowQ.trafficGainPct : null,
    },
    {
      key: 'rent',
      name: quote ? '跟房东谈' + quote.modeName : '跟房东谈租金',
      costYuan: quote ? quote.fee : null,
      can: rentGate.can, why: rentGate.can ? '' : rentGate.why,
      note: '只动这家店的租约，谈成后租金差额只在租金账那一处对',
      mode: quote ? quote.mode : '',
      modeName: quote ? quote.modeName : '',
      days: quote ? quote.days : null,
      earlyFee: quote ? quote.earlyFee : null,
      outlook: quote ? quote.outlook : '',
    },
  ];
  base.canAct = base.actions.some(function (a) { return a.can; });
  base.whyNot = base.canAct ? ''
    : base.actions.map(function (a) { return a.why; })
        .filter(Boolean)[0] || '眼下先不用插手。';

  /* 一步一步摆清：建设商圈 → 路上客流 → 租金铺位 → 账 → 插手处 */
  var chain = [];
  var areaTxt = base.store.city + (base.store.zone ? '·' + base.store.zone : '');
  var buildTxt = base.dateTxt + '，' + areaTxt +
    (profile
      ? '是' + profile.zoneName + '，周边约 ' + profile.scaleLowWan + '–' +
        profile.scaleHighWan + ' 万人（' +
        (profile.surveyed ? '调研过的准数' : '没调研，粗估区间') + '）'
      : '商圈样子暂缺') +
    (base.build.areaFlow != null
      ? '，商圈一天客流约 ' + (base.build.areaFlow / 10000).toFixed(1) +
        ' 万人、同行 ' + base.build.areaComp + ' 家' +
        (base.build.areaSpend != null
          ? '、客均消费约 ' + _causal366Money(base.build.areaSpend) : '')
      : '，商圈一天多少客流暂缺') + '。' +
    (prep
      ? (prep.sameZone > 0
        ? '同一片商圈有 ' + prep.sameZone + ' 家自家店在筹开（' +
          prep.stages.join('、') + '），已花 ' +
          _causal366Money(prep.spentYuan) +
          (prep.nextOpenDay != null
            ? '，最近一家计划' + _causal366Date(prep.nextOpenDay) + '开业'
            : '') + '；同城一共 ' + prep.sameCity + ' 家在筹。'
        : '同一片商圈眼下没有自家店在筹开，同城一共 ' + prep.sameCity +
          ' 家在筹。')
      : '筹开台账暂缺，同商圈几家在筹先不编数。') +
    (prop.known
      ? (prop.building > 0
        ? '自家有 ' + prop.building + ' 栋楼在建，其中' + base.store.city +
          ' ' + prop.buildingSameCity + ' 栋' +
          (prop.names.length ? '（' + prop.names.join('、') + '）' : '') +
          (prop.investedYuan != null
            ? '，前后投了约 ' + _causal366Money(prop.investedYuan) : '') +
          (prop.valueYuan != null
            ? '，眼下值约 ' + _causal366Money(prop.valueYuan) : '') + '。'
        : '自家眼下没有楼在建' +
          (prop.renting > 0
            ? '，有 ' + prop.renting + ' 栋已经建成收租，每月净收约 ' +
              _causal366Money(prop.monthlyNetYuan || 0)
            : '') + '。')
      : '物业家底暂缺，自家几栋在建先不编数。') +
    '地铁新线、围挡、邻里楼盘这些外头的建设没有账记着、暂缺不编，' +
    '不拿它们解释这家店的涨跌。';
  chain.push({
    step: '源头建设与商圈变化',
    levelTxt: (prep && prep.sameZone > 0) || (prop.buildingSameCity > 0)
      ? '▲ 身边有建设在动' : '● 身边暂无自家建设',
    text: buildTxt,
  });
  var trafficTxt = flow
    ? '今天是' + flow.dayName + '，门口的人' +
      flow.modes.map(function (m) {
        return m.name + '约占 ' + _causal366Pct(m.share);
      }).join('、') + '；最挤的是' + flow.topPeriodName +
      '，最对路的引流时段是' + flow.bestSlotName +
      (flow.rough ? '（街坊构成是粗估）' : '') + '。' +
      (profile
        ? '街坊里坐地铁的约占 ' + _causal366Pct(profile.metro) +
          '、开车的约占 ' + _causal366Pct(profile.car) +
          '、步行的约占 ' + _causal366Pct(profile.walk) +
          '，路上堵的时候开车那截先受影响，地铁步行那截稳当些。'
        : '') +
      (demand
        ? '今天' + demand.heatName + '，热度约 ' + demand.heat + ' 分' +
          (congPart
            ? '；路上拥堵那一截来客约 ' +
              (congPart.deltaPct > 0 ? '+' : '') + congPart.deltaPct +
              '%（' + congPart.text + '）'
            : '，路上拥堵还没挪动来客') + '。'
        : '街坊热度暂缺。') +
      (flow.prog
        ? '正开通着' + flow.prog.progName + '，管到' + flow.prog.untilTxt +
          '，多引的那一截来客约 ' +
          Math.round(flow.trafficDelta * 1000) / 10 +
          '%，已经算在日常来客里，不另加一遍钱。'
        : '还没开通时段引流，门口人流就是平常的样子，本卡只摆构成，' +
          '不把整份人流加进营收。') +
      '各城各算各，一座城路上堵不会让另一座城的店跟着少客。'
    : '门口人流的账暂缺，路上的人怎么来先不编数；' +
      (demand ? '街坊热度约 ' + demand.heat + ' 分。' : '街坊热度也暂缺。');
  chain.push({
    step: '传到路上客流',
    levelTxt: demand && demand.heat >= 68 ? '▲ 路上人气旺'
      : demand && demand.heat < 44 ? '▼ 路上人气偏淡'
      : flow ? '● 路上人流平稳' : '● 人流暂缺',
    text: trafficTxt,
  });
  var rentTxt = base.rent.known
    ? base.store.name + '是' + (base.rent.modeName || '租约样子暂缺') +
      '，现在' + (base.rent.curModeName || '租约样子暂缺') +
      (monthlyRent != null
        ? '，月租约 ' + _causal366Money(monthlyRent) +
          (base.rent.rentPerSqm != null
            ? '（每平方米约 ' + _causal366Money(base.rent.rentPerSqm) + '）'
            : '')
        : '，月租暂缺') +
      (base.rent.depositYuan != null && base.rent.depositYuan > 0
        ? '，押金压着 ' + _causal366Money(base.rent.depositYuan) : '') +
      (base.rent.endTxt
        ? '，租约' + base.rent.endTxt + '到期' +
          (base.rent.daysLeft != null && base.rent.daysLeft < 0
            ? '（已经过期，房东随时能开口）'
            : base.rent.daysLeft != null
              ? '（还剩 ' + base.rent.daysLeft + ' 天）' : '')
        : '，到期日暂缺') +
      (base.rent.freeDaysLeft > 0
        ? '，免租还剩 ' + base.rent.freeDaysLeft + ' 天' : '') +
      (base.rent.arrearsYuan > 0
        ? '，还欠着租金 ' + _causal366Money(base.rent.arrearsYuan) : '') +
      '。' +
      (quote
        ? '跟房东谈' + quote.modeName + '：' +
          (quote.mode === 'baseShare'
            ? '保底 ' + _causal366Money(quote.baseMonthly) + ' 再按营收提 ' +
              Math.round(quote.rate * 1000) / 10 + '%'
            : '没有保底，按营收提 ' +
              Math.round(quote.rate * 1000) / 10 + '%') +
          '，按近月营收推算每月交约 ' + _causal366Money(quote.estDue) +
          '，比固定月租' +
          (quote.estAdj > 0 ? '多交约 ' + _causal366Money(quote.estAdj)
            : quote.estAdj < 0 ? '少交约 ' + _causal366Money(-quote.estAdj)
            : '差不多') + '；' + quote.outlook + '（把握 ' + quote.score +
          ' 分）。客流旺的时候多交、淡的时候少交，租金跟着生意走。'
        : '租金谈判报价暂缺。') +
      (macro
        ? '城里楼市景气指数约 ' + macro.propertyIndex +
          (macro.propertyDelta != null && macro.propertyDelta !== 0
            ? '，较上月' + (macro.propertyDelta > 0 ? '▲ 涨 ' : '▼ 跌 ') +
              Math.abs(macro.propertyDelta) + ' 点'
            : '，较上月没什么变化') +
          (macro.rentPct != null
            ? '；新签续签报价约' +
              (Math.abs(macro.rentPct) < 0.5 ? '跟平常差不多'
                : (macro.rentPct > 0 ? '涨 ' : '跌 ') +
                  Math.abs(macro.rentPct) + '%') +
              '，已签的租约不回头改价'
            : '') + '。'
        : '楼市景气暂缺，新签续签往哪边走先不编数。') +
      (prop.ownedValueYuan != null
        ? '这间自家铺面眼下值约 ' + _causal366Money(prop.ownedValueYuan) + '。'
        : prop.marketRentYuan != null
          ? '住在自家楼里每月省下的市场租金约 ' +
            _causal366Money(prop.marketRentYuan) + '。'
          : '这间租来的铺面转让能卖多少没有账、暂缺不硬折价。')
    : '租约的账暂缺，月租与铺位价值先不编数。';
  chain.push({
    step: '传到租金与铺位价值',
    levelTxt: rentSharePct != null && rentSharePct >= 15
      ? '▼ 租金压得重'
      : base.rent.daysLeft != null && base.rent.daysLeft < 180
        ? '● 租约快到期' : '● 租金还扛得住',
    text: rentTxt,
  });
  chain.push({
    step: '落到这家店的账',
    levelTxt: month && month.profitYuan != null
      ? (month.profitYuan >= 0 ? '▲ 本月还赚钱' : '▼ 本月在亏钱')
      : '● 本月利润暂缺',
    text: (tk.todayCust != null && tk.revenueYuan != null
      ? '今天已经结账约 ' + tk.todayCust + ' 人、营收约 ' +
        _causal366Money(tk.revenueYuan) + '，客单价约 ' +
        _causal366Money(tk.ticketYuan) + '。'
      : '这家店今天结账客人与营收暂缺，客单价先算不了，不编数。') +
      base.impact.text,
  });
  chain.push({
    step: '你能插手',
    levelTxt: base.canAct ? '● 可以亲手办' : '● 先不用插手',
    text: base.canAct
      ? '你可以亲手' + base.actions.filter(function (a) { return a.can; })
          .map(function (a) {
            return a.name + '，花 ' + _causal366Money(a.costYuan) +
              (a.key === 'flow' && a.untilTxt
                ? '，管到' + a.untilTxt + '，来客平均约多 ' +
                  a.trafficGainPct + '%'
                : a.key === 'rent' && a.days
                  ? '，' + a.days + ' 天出结果' +
                    (a.earlyFee > 0
                      ? '，谈成了另付违约金 ' + _causal366Money(a.earlyFee)
                      : '')
                  : '');
          }).join('；') +
        '。钱从公司现金真出，办完记在下面台账里，到日子回来对结果。' +
        base.actions.filter(function (a) { return !a.can && a.why; })
          .map(function (a) { return a.name + '眼下办不了：' + a.why; })
          .join('')
      : base.whyNot,
  });
  base.chain = chain;
  base.known = true;
  base.text = base.dateTxt + areaTxt +
    (profile ? '是' + profile.zoneName : '商圈样子暂缺') +
    (prep ? '，同商圈在筹 ' + prep.sameZone + ' 家' : '') +
    (prop.buildingSameCity != null
      ? '，同城自家在建 ' + prop.buildingSameCity + ' 栋' : '') +
    '；' + base.store.name +
    (demand ? demand.heatName + '（热度约 ' + demand.heat + ' 分）'
      : '热度暂缺') +
    (monthlyRent != null ? '，月租约 ' + _causal366Money(monthlyRent)
      : '，月租暂缺') +
    (rentSharePct != null ? '、占本月营收约 ' + rentSharePct + '%' : '') +
    (month && month.profitYuan != null
      ? '，本月经营利润' + (month.profitYuan >= 0 ? '▲ ' : '▼ ') +
        _causal366Money(month.profitYuan)
      : '，本月利润暂缺') + '。';
  return base;
}

/* ---------- 干预：时段引流 / 谈租金，经现有出口真办 ---------- */
function causal366Act(storeId, action, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _causal366Day();
  var reject = function (reason, msg, extra) {
    var r = { ok: false, reason: reason, msg: msg };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    _causal366Msg = msg;
    return r;
  };
  var store = _causal366BadId366(storeId) ? null : _causal366Store366(storeId);
  if (!store) {
    return reject('store', '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  if (action !== 'flow' && action !== 'rent') {
    return reject('action', '没认出这是哪一件事，先看卡上的两项再选，钱一分没动。');
  }
  var doFn = action === 'flow'
    ? (typeof popFlowOpenDo === 'function' ? popFlowOpenDo : null)
    : (typeof rentOpsNegotiate === 'function' ? rentOpsNegotiate : null);
  if (!doFn) {
    return reject('missing',
      (action === 'flow' ? '门口人流的账暂缺' : '租金谈判的账暂缺') +
      '，先不能办，钱一分没动。');
  }
  /* 先只读核一遍够不够格：核不过整笔不动、台账不记。 */
  var view = causal366View(store.id);
  var act = null;
  view.actions.forEach(function (a) { if (a.key === action) act = a; });
  if (!act || !act.can) {
    return reject('blocked',
      (act && act.why) ? act.why + '钱一分没动。'
        : '眼下办不了，钱一分没动。',
      { cost: act ? act.costYuan : null });
  }
  /* 真动作只经原账那一处：它拒绝就整笔不动，本卡台账也
   * 不记；它办成，钱与安排都在原账上。 */
  var r = null;
  try {
    r = action === 'flow'
      ? doFn(store.id, act.slot || null, opts)
      : doFn(store.id, act.mode || 'baseShare', opts);
  } catch (e) { r = null; }
  if (!r || !r.ok) {
    return reject((r && r.reason) || 'settle',
      (r && r.msg) ? r.msg : '这件事没能办成，钱一分没动，稍后再试。',
      { cost: (r && r.cost) || null,
        needFounderConfirm: !!(r && r.needFounderConfirm) });
  }
  var actionName = act.name;
  var reviewDay = action === 'flow'
    ? (r.untilDay || today + 14)
    : (r.dueDay || today + 7);
  var basis = _causal366Date(today) + view.store.city +
    (view.store.zone ? '·' + view.store.zone : '') +
    (view.build.zoneName ? '是' + view.build.zoneName : '商圈样子暂缺') +
    (view.build.prep
      ? '，同商圈在筹 ' + view.build.prep.sameZone + ' 家' : '') +
    (view.build.property.buildingSameCity != null
      ? '、同城自家在建 ' + view.build.property.buildingSameCity + ' 栋'
      : '') +
    '，' + view.store.name +
    (view.traffic.heat != null
      ? view.traffic.heatName + '（热度约 ' + view.traffic.heat + ' 分）'
      : '热度暂缺') +
    (view.impact.todayCust != null
      ? '，今天结账约 ' + view.impact.todayCust + ' 人' : '') +
    (view.rent.monthlyRentYuan != null
      ? '，月租约 ' + _causal366Money(view.rent.monthlyRentYuan)
      : '，月租暂缺') +
    '。老板亲手' + actionName + '，花了 ' + _causal366Money(r.cost) +
    '，' + _causal366Date(reviewDay) + '回来对结果。';
  var st = _causal366Ensure366();
  var docNo = '';
  if (st) {
    var seq = _causal366NextSeq366(st);
    docNo = _causal366DocNo366(seq, today);
    st.seq = seq;
    st.entries.unshift({
      id: 'causal366-' + seq, docNo: docNo, kind: action,
      storeId: store.id, storeName: String(store.name || ''),
      city: view.store.city, zone: view.store.zone,
      actionName: actionName, cost: r.cost,
      prepCount: view.build.prep ? view.build.prep.sameZone : null,
      devCount: view.build.property.buildingSameCity,
      heat: view.traffic.heat,
      todayCust: view.impact.todayCust,
      revenueYuan: view.impact.revenueYuan,
      monthlyRentYuan: view.rent.monthlyRentYuan,
      profitYuan: (view.impact.month && view.impact.month.profitYuan != null)
        ? view.impact.month.profitYuan : null,
      day: today, reviewDay: reviewDay, basis: basis,
    });
    var clean = _causal366Peek366();
    if (clean) GAME.state.cross.causal366 = clean;
  }
  _causal366Msg = '✓ ' + actionName + '办完了：' +
    String(store.name || '这家店') + '花了 ' + _causal366Money(r.cost) +
    '，从公司现金出。这件事的来龙去脉记在下面台账里' +
    (docNo ? '（' + docNo + '）' : '') + '，' +
    _causal366Date(reviewDay) + '回来对结果。';
  return {
    ok: true, docNo: docNo, storeId: store.id, kind: action,
    actionName: actionName, cost: r.cost,
    slot: r.slot || act.slot || '', mode: act.mode || '',
    day: today, dateTxt: _causal366Date(today),
    reviewDay: reviewDay, reviewTxt: _causal366Date(reviewDay),
    untilTxt: r.untilTxt || '', dueTxt: r.dueTxt || '',
    trafficGainPct: (typeof r.trafficGainPct === 'number')
      ? r.trafficGainPct : null,
    basis: basis, msg: _causal366Msg,
  };
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _causal366BtnStyle366(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _causal366Row366(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _causal366Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _causal366Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _causal366Esc(valueTxt) + '</span></div>';
}
function causal366CardHTML(storeId) {
  var view = causal366View(storeId);
  var html = '<div class="causal366-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '拓展总监把身边的建设和店里的账摆在桌上：同商圈几家店在筹开、' +
    '自家几栋楼在建、路上的人怎么来哪个时段挤、房东开口要多少租、' +
    '最后落到这家店利润剩多少，都一步一步写在下面。' +
    '账上没记上的就写暂缺，不编数。路上的人接不住可以先亲手开通时段引流，' +
    '固定租金硬扛着可以亲手跟房东谈保底加提成，钱从公司现金真出。' +
    '</div>';
  if (_causal366Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _causal366Esc(_causal366Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-causal366-store="' +
        _causal366Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _causal366BtnStyle366(active) + '">' +
        _causal366Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store || !view.chain.length) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _causal366Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _causal366Esc(view.text) + '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _causal366Esc(view.store.name) + ' · 建设怎么传到店里</div>';
  view.chain.forEach(function (c, i) {
    html += '<div style="padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
      '<span style="font-weight:700;color:#f3d98b">' + (i + 1) + '. ' +
      _causal366Esc(c.step) + '</span> ' +
      '<span style="opacity:.85;font-size:12px">' +
      _causal366Esc(c.levelTxt) + '</span>' +
      '<div>' + _causal366Esc(c.text) + '</div></div>';
  });
  if (view.regions.length > 1) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '各座城各算各的</div>';
    view.regions.forEach(function (r) {
      html += _causal366Row366(
        r.city + ' · ' + r.stores + ' 家店',
        (r.todayCust != null ? '今天约 ' + r.todayCust + ' 人' : '客人暂缺') +
          ' · 月租合计 ' + (r.monthlyRentYuan != null
            ? _causal366Money(r.monthlyRentYuan) : '暂缺'),
        r.isSelfCity ? '就是这家店所在的城' : '没跟着别座城一起变');
    });
  }
  if (view.canAct) {
    html += '<div style="margin:6px 0">';
    view.actions.forEach(function (a) {
      if (!a.can) return;
      html += '<button type="button" data-causal366-action="' +
        _causal366Esc(a.key) + '" style="' + _causal366BtnStyle366(true) +
        '">亲手' + _causal366Esc(a.name) + '：花 ' +
        _causal366Money(a.costYuan) +
        (a.key === 'flow' && a.untilTxt ? '，管到' + _causal366Esc(a.untilTxt)
          : a.key === 'rent' && a.days ? '，' + a.days + ' 天出结果' : '') +
        '</button>';
    });
    html += '<div style="opacity:.78;font-size:12px">' +
      '钱从公司现金真出；引流只动这一家店，谈租金只动这一家店的租约，' +
      '别的店客人与月租不跟着改，也不会重复收一遍。</div></div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _causal366Esc(m) + '</div>';
  });
  var mine = view.entries.filter(function (o) {
    return String(o.storeId) === String(view.store.id);
  });
  if (mine.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店插过手的事</div>';
    mine.slice(0, 6).forEach(function (o) {
      html += _causal366Row366(o.dateTxt + ' · ' + o.docNo,
        o.actionName + ' ' + _causal366Money(o.cost),
        o.city + (o.zone ? '·' + o.zone : '') + '，' +
          o.reviewTxt + '回来对结果');
      html += '<div style="opacity:.88;font-size:12px;margin:2px 0">' +
        _causal366Esc(o.outcomeTxt) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function causal366Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = causal366CardHTML(_causal366SelStore);
          causal366Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._causal366Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._causal366Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-causal366-store]', function (b) {
    _causal366SelStore = b.getAttribute('data-causal366-store');
    draw();
  });
  bindAll('[data-causal366-action]', function (b) {
    var view = causal366View(_causal366SelStore);
    if (!view.store) { draw(); return; }
    causal366Act(view.store.id, b.getAttribute('data-causal366-action'), {});
    draw();
  });
}
/* 城市页、单店详情或拓展建设中心挂载：整张卡摆到眼
 * 前，点选门店、亲手引流谈租金后重画。 */
function causal366Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _causal366SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>建设怎么传到店里</h4><div id="causal366Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#causal366Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = causal366CardHTML(_causal366SelStore);
    causal366Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 建设怎么传到店里结束 v3.66 ================= */
