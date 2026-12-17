/* ================= 扩张怎么传回店里（sandbox/causal364.js）v3.64 =================
 * 因果第四链，接着食材、天气、街坊收入往下走：这一回
 * 摆的是开店扩张。新店一家家立项、筹开，先要招人，招
 * 人抢手工资账跟着紧；店多了食材采购量跟着涨；装修押
 * 金货款工资一笔笔占住现金；最后落到眼前这家店的账
 * 上，人工食材占营收几成、利润还剩多少。本卡把五步摆
 * 清：源头开店扩张 → 传到用工与工资 → 传到采购量 →
 * 现金占用落到这家店的账 → 你能插手。只摆这一条链，
 * 其余逐版轮动，不假装做完。
 *
 * 读数从哪来（只读现账，不另造一本、不另造系数）：
 *   - 扩张只认现账：全链门店数读门店总数账，眼前逐家
 *     摆出来的店读门店名单，两处不相加免得同一家店算
 *     两遍；在跑的扩张计划读计划账（几家、总投资、已
 *     花、还剩多少照账上加减），一家一家筹开的读筹开
 *     台账（几家在筹、已花多少、计划哪天开业）。哪本
 *     账不在场就明说暂缺，不编新店数、不编投资额。
 *   - 用工与工资读员工现账（employee362View：这家店
 *     多少人、五岗缺几人、本月人工工资）与总部编制现
 *     账（orgStaffView：门店这么多总部应有多少人、缺
 *     不缺、组织成本多少），都在场才读。外面同行抢人
 *     把工资抬到什么价，眼下没有一本账记着，卡上明说
 *     暂缺，只摆自家缺口与工资账，不编涨幅。人工占营
 *     收几成、每人摊多少工资，全是现账数字的加减乘除。
 *   - 采购量读采购现账（supply356View：主要食材、日
 *     耗、一周建议订多少、几家报价、中央仓在途别重复
 *     订）与总账流水本月食材钱。新店还没开业、菜单与
 *     库存还没对上之前，每家新店要多订多少料算不出来，
 *     明说暂缺，不拿老店的量硬摊到新店头上。
 *   - 现金占用读公司现金、资金现账（funds363View：
 *     应付几笔共多少、逾期多少、七天内到期多少；全公
 *     司共用账不硬摊到店）与银行账上已记的贷款余额
 *     （只窥视已有那一格，不调会补种子的入口；账不在
 *     场明说暂缺，不摆零冒充没贷款）。计划还剩多少投
 *     资没花、应付到期多少、贷款还欠多少是三笔不同的
 *     钱，卡上分开摆，不加成一个数吓人。
 *   - 这家店的账读单店一单账（unitecon355StoreView，
 *     在场才读）：本月营收、估算单量、食材人工租金水
 *     电、经营利润、每卖一百块剩多少、一天卖多少单才
 *     不亏。读不到明说暂缺，不编利润。
 *   - 区域各算各：每座城的店数、人数、缺口、本月工
 *     资与食材钱按那座城自己的店算，广州缺人不会让上
 *     海的店跟着缺；给一家店招替补只动这家店，别的店
 *     人数缺口一分不变。提前结清应付动的是全公司现金，
 *     卡上明说，别的店的账不跟着改。
 *   - 防双计：招替补的钱、结清应付的钱只在办的那一
 *     次从公司现金出、记在各自原账上，本卡只记一笔追
 *     踪台账对照，不再扣第二遍、不把新店的量加进老店
 *     采购、不把计划投资与应付贷款加成一笔。
 *
 * 老板亲手干预经现成的两处出口：这家店缺人，先亲手替
 * 补招募（employee362Recruit，招几人花多少照员工账，
 * 预计到岗日回来对）；应付压着现金，亲手提前结清一笔
 * 应付（funds363Settle，付清后原账销掉、到期不再扣第
 * 二遍）。采购下单与贷款申请不在这张卡上代办——选哪
 * 家供应商订多少、向哪家银行借多少得老板在各自那张卡
 * 上定，这里只把量与占用摆清，不替老板拍板。办成后本
 * 卡记一笔追踪台账：哪天插的手、哪家店、当时全链几家
 * 店在扩几家、这家店缺几人、工资食材现金应付多少、花
 * 了多少、哪天回看。回看只对照：招募的看缺口与工资账
 * 跟插手那天比怎么样，结清的看应付与现金怎么样，明说
 * 日子不一样、只对照不把涨跌全算在这一次头上，不另结
 * 一笔钱。拒绝零副作用（本卡台账与现金而言）：假店、
 * 没认出的动作、员工账或资金账不在场、五岗已齐、没有
 * 可结清的应付、冷却没到、现金不够、大额没亲手确认，
 * 一律整笔不动，台账不记。
 *
 * 状态挂 GAME.state.cross.causal364（随全量克隆进存档，
 * 存档格式仍为 1），懒种子：只看卡、选店都不落键，第
 * 一次真招募或真结清办成才落键；旧档没有这一格照常打
 * 开，开局零变化。看卡时员工、采购、资金、编制那几本
 * 账顺手清洗的懒种子，本卡看完原样放回，只看一眼不改
 * 账。读档清洗只认白名单字段，原型键和多余格子写不进
 * 来，未来的日子收回。文案只写游戏世界的事，日期一律
 * 年月日，按钮不小于 44px，涨跌与结果带字带形不只靠
 * 颜色，卡面深玻璃、暖象牙、墨绿、黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 employee362.js、supply356.js、
 *     funds363.js、org-staff-ops.js、unitecon355.js 之
 *     后最好（缺口工资、采购量、应付、总部编制、本月
 *     利润都读得到），任一不在场也守卫降级、明说暂缺；
 *     员工账不在场不能招募，资金账不在场不能结清。
 *   - 界面：总部总览、单店详情或运营管理中心挂
 *     causal364Mount(el, 店id) 一行（自带选店、五步追
 *     踪、各城对照、招募与结清按钮与结果回看，第三个
 *     参数可给整页重画回调）；或摆
 *     causal364CardHTML(店id) 后 causal364Bind(box,
 *     重画函数) 绑按钮。只读数据调 causal364View(店
 *     id)，干预调 causal364Act(店id,
 *     'recruit'|'settle', opts)，opts 原样透传给招募与
 *     结清那两处（大额确认等）。
 *   - 日界：不需要。回看时按日子读现账现算，不靠日推
 *     进扣钱。
 *   - 读档后调 causal364Restore(存档里的
 *     cross.causal364，旧档传 undefined 清残留）。
 * 函数名查重：causal364 / _causal364 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _causal364Params = {
  entryCap: 60,      /* 追踪台账留最近这么多笔 */
  reviewDays: 7,     /* 提前结清后一周回来对照 */
};
var _causal364SelStore = null;  /* 卡上点选的门店，只存页面变量 */
var _causal364Msg = '';

/* ---------- 小工具 ---------- */
function _causal364Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _causal364Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _causal364Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _causal364Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _causal364Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _causal364DocNo364(seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return 'KZ-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _causal364Ymd364(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，台账记录不会因为序号太长被清洗丢掉。 */
function _causal364NextSeq364(st0) {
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
function _causal364BadId364(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _causal364Ym364(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() * 100 + dt.getMonth() + 1;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _causal364HasState364() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.causal364 &&
      typeof GAME.state.cross.causal364 === 'object' &&
      !Array.isArray(GAME.state.cross.causal364));
  } catch (e) { return false; }
}
function _causal364Blank364(today) {
  return { v: 1, seq: 0, engagedDay: today, entries: [] };
}
/* 坏档清洗（v3.77 与 v3.73 模板统一）：只认白名单字段，未来的日子收回今天，回看日
 * 收在插手后四十天内，原型键和多余格子一律丢掉。清洗的
 * 是副本，原账一个字不动。 */
function _causal364Clean364(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _causal364Day();
  var entries = [];
  /* 全量筛：整本扫完、验真排序后才去重截断，前面堆多少
   * 假记录也挤不掉真记录。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '');
    var docM = /^KZ-(\d{8})-(\d{3,9})$/.exec(docNo);
    if (!docM) return;
    if (o.kind !== 'recruit' && o.kind !== 'settle') return;
    if (_causal364BadId364(o.storeId)) return;
    if (!(typeof o.storeId === 'number' && isFinite(o.storeId)) &&
        !(typeof o.storeId === 'string' && o.storeId.length <= 64)) return;
    var cost = Math.round(_causal364Num(o.cost, 1, 100000000, 0));
    if (!(cost > 0)) return;
    var day = Math.min(today, Math.round(_causal364Num(o.day, 0, 100000, 0)));
    if (!(day >= 1) || docM[1] !== _causal364Ymd364(day)) return;
    var reviewDay = Math.round(_causal364Num(o.reviewDay, day, day + 40,
      day + _causal364Params.reviewDays));
    var baseNum = function (v, hi) {
      return (typeof v === 'number' && isFinite(v) && v >= 0)
        ? Math.round(Math.min(hi, v)) : null;
    };
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: o.kind,
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      city: String(o.city || '').slice(0, 12),
      actionName: String(o.actionName || '').slice(0, 20),
      cost: cost,
      totalStores: baseNum(o.totalStores, 100000),
      expandingStores: baseNum(o.expandingStores, 100000),
      staff: baseNum(o.staff, 100000),
      gap: baseNum(o.gap, 100000),
      laborYuan: baseNum(o.laborYuan, 100000000),
      foodYuan: baseNum(o.foodYuan, 100000000),
      cashYuan: baseNum(o.cashYuan, 1000000000),
      payableYuan: baseNum(o.payableYuan, 100000000),
      profitYuan: (typeof o.profitYuan === 'number' && isFinite(o.profitYuan))
        ? Math.round(_causal364Num(o.profitYuan, -100000000, 100000000, 0)) : null,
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
  if (entries.length > _causal364Params.entryCap) {
    entries = entries.slice(0, _causal364Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    seqSeen = Math.max(seqSeen, seqOf(o));
  });
  return {
    v: 1,
    /* 序号封顶九位：存档里塞再大的数也撑不爆下一张单号。 */
    seq: Math.min(999999999, Math.max(seqSeen,
      Math.round(_causal364Num(st.seq, 0, 999999999, entries.length)))),
    engagedDay: Math.min(today,
      Math.round(_causal364Num(st.engagedDay, 0, 100000, 0))),
    entries: entries,
  };
}
function _causal364Peek364() {
  if (!_causal364HasState364()) return null;
  try {
    return _causal364Clean364(
      JSON.parse(JSON.stringify(GAME.state.cross.causal364)));
  } catch (e) { return null; }
}
function _causal364Ensure364() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_causal364HasState364()) {
    GAME.state.cross.causal364 = _causal364Blank364(_causal364Day());
  }
  var clean = _causal364Peek364();
  if (clean) GAME.state.cross.causal364 = clean;
  return GAME.state.cross.causal364;
}
/* 读档后以存档为准：传存档里的 causal364，旧档传
 * undefined 删掉残留，不串档。 */
function causal364Restore(saved) {
  if (arguments.length === 0) return _causal364Peek364();
  _causal364Msg = '';
  _causal364SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.causal364 =
      _causal364Clean364(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.causal364;
  }
  return _causal364Peek364();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _causal364Stores364() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_causal364BadId364(s.id); }) : [];
  } catch (e) { return []; }
}
function _causal364Store364(storeId) {
  var hit = null;
  _causal364Stores364().forEach(function (s) {
    if (String(s.id) === String(storeId)) hit = s;
  });
  return hit;
}
function _causal364Open364(store) {
  return !!store && store.status !== '停业整顿' && store.status !== '已关闭' &&
    store.status !== '已关店' && store.status !== '装修中' &&
    store.status !== 'closed';
}
function _causal364StaffOf364(store) {
  return (store && typeof store.staff === 'number' && isFinite(store.staff) &&
    store.staff > 0) ? Math.min(1000, Math.floor(store.staff)) : null;
}
function _causal364Cash364() {
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.money &&
        isFinite(+GAME.state.money.cash)) {
      return Math.round(+GAME.state.money.cash);
    }
  } catch (e) {}
  return null;
}
/* 看卡时那几本账顺手清洗自己那一格，只看卡不该改账：读
 * 之前把 cross 原样记下，读完放回去。同步读数，中间没
 * 有别的事插进来，放回是安全的。真招募真结清
 * （causal364Act）不走这里，钱和安排真落账。 */
function _causal364ReadOnly364(fn) {
  var state = null;
  try { state = (typeof GAME !== 'undefined' && GAME) ? GAME.state : null; }
  catch (e) { state = null; }
  if (!state || typeof state !== 'object') return fn();
  var hadCross = !!(state.cross && typeof state.cross === 'object' &&
    !Array.isArray(state.cross));
  var copy = null;
  if (hadCross) {
    try { copy = JSON.stringify(state.cross); } catch (e) { copy = null; }
  }
  try {
    return fn();
  } finally {
    try {
      if (!hadCross) delete state.cross;
      else if (copy != null) state.cross = JSON.parse(copy);
    } catch (e) {}
  }
}
/* 本月流水按科目挂店号认：没认到就是暂缺，不摆零。 */
function _causal364Journal364(today) {
  var journal = null;
  try {
    journal = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money)
      ? GAME.state.money.journal : null;
  } catch (e) { journal = null; }
  if (!Array.isArray(journal)) return null;
  var ym = _causal364Ym364(today);
  var byStore = {};
  journal.slice(0, 30000).forEach(function (e) {
    if (!e || typeof e !== 'object' || !e.bizRef || e.bizRef.id == null) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        _causal364Ym364(e.day) !== ym) return;
    if (e.acct !== 'labor' && e.acct !== 'food') return;
    var amtC = isFinite(+e.amountC)
      ? Math.max(-1000000000, Math.min(1000000000, Math.round(+e.amountC))) : 0;
    if (amtC >= 0) return;
    var key = String(e.bizRef.id);
    if (!byStore[key]) {
      byStore[key] = { laborC: 0, laborCount: 0, foodC: 0, foodCount: 0 };
    }
    if (e.acct === 'labor') {
      byStore[key].laborC += -amtC; byStore[key].laborCount++;
    } else {
      byStore[key].foodC += -amtC; byStore[key].foodCount++;
    }
  });
  return byStore;
}
function _causal364JournalYuan364(byStore, storeId, acct) {
  if (!byStore) return null;
  var row = byStore[String(storeId)];
  if (!row || !(row[acct + 'Count'] > 0)) return null;
  return Math.round(row[acct + 'C'] / 100);
}
/* 扩张现账：全链总数、计划、筹开，三处分开读不相加。 */
function _causal364Expansion364(today) {
  var totalStores = null;
  try {
    var t = GAME.state.stores.total;
    if (typeof t === 'number' && isFinite(t) && t >= 0) {
      totalStores = Math.min(100000, Math.floor(t));
    }
  } catch (e) { totalStores = null; }
  var plans = null;
  try {
    var raw = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.plans : null;
    if (Array.isArray(raw)) {
      plans = { count: 0, stores: 0, costYuan: 0, spentYuan: 0,
        remainYuan: 0, cities: [] };
      raw.slice(0, 500).forEach(function (p) {
        if (!p || typeof p !== 'object' || p.status !== 'active') return;
        var n = (typeof p.count === 'number' && isFinite(p.count))
          ? Math.max(0, Math.min(10000, Math.floor(p.count))) : 0;
        var cost = (typeof p.cost === 'number' && isFinite(p.cost))
          ? Math.max(0, Math.round(p.cost)) : 0;
        var spent = (typeof p.spent === 'number' && isFinite(p.spent))
          ? Math.max(0, Math.min(cost, Math.round(p.spent))) : 0;
        plans.count++; plans.stores += n;
        plans.costYuan += cost; plans.spentYuan += spent;
        plans.remainYuan += cost - spent;
        var city = String(p.city || '').slice(0, 12);
        if (city && plans.cities.indexOf(city) < 0) plans.cities.push(city);
      });
    }
  } catch (e) { plans = null; }
  var prep = null;
  try {
    var cross = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.cross : null;
    var ep = (cross && cross.expPrep && typeof cross.expPrep === 'object' &&
      !Array.isArray(cross.expPrep) && Array.isArray(cross.expPrep.projects))
      ? cross.expPrep : null;
    if (ep) {
      prep = { count: 0, spentYuan: 0, nextOpenDay: null, cities: [] };
      ep.projects.slice(0, 500).forEach(function (p) {
        if (!p || typeof p !== 'object') return;
        if (['已放弃', '已复盘', '爬坡跟踪'].indexOf(p.stage) >= 0) return;
        prep.count++;
        if (typeof p.spent === 'number' && isFinite(p.spent)) {
          prep.spentYuan += Math.max(0, Math.round(p.spent));
        }
        if (typeof p.plannedOpenDay === 'number' &&
            isFinite(p.plannedOpenDay) && p.plannedOpenDay >= today &&
            (prep.nextOpenDay == null ||
             p.plannedOpenDay < prep.nextOpenDay)) {
          prep.nextOpenDay = Math.floor(p.plannedOpenDay);
        }
        var city = String(p.city || '').slice(0, 12);
        if (city && prep.cities.indexOf(city) < 0) prep.cities.push(city);
      });
    }
  } catch (e) { prep = null; }
  var expanding = (plans || prep)
    ? (plans ? plans.stores : 0) + (prep ? prep.count : 0) : null;
  return { totalStores: totalStores, plans: plans, prep: prep,
    expandingStores: expanding };
}
/* 贷款余额只窥视银行账已有那一格，不调会补种子的入口。 */
function _causal364Loan364() {
  try {
    var bank = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.bank : null;
    if (!bank || typeof bank !== 'object' || !Array.isArray(bank.bankLoans)) {
      return null;
    }
    var total = 0, count = 0;
    bank.bankLoans.slice(0, 1000).forEach(function (ln) {
      if (!ln || typeof ln !== 'object') return;
      if (ln.status !== 'active' && ln.status !== 'overdue') return;
      if (typeof ln.balance === 'number' && isFinite(ln.balance)) {
        total += Math.max(0, Math.round(ln.balance)); count++;
      }
    });
    return { count: count, balanceYuan: total };
  } catch (e) { return null; }
}
function _causal364GapOf364(store) {
  try {
    if (typeof storeCrew344View !== 'function') return null;
    var v = storeCrew344View(store.id);
    return (v && v.known && typeof v.gapTotal === 'number' &&
      isFinite(v.gapTotal)) ? Math.round(v.gapTotal) : null;
  } catch (e) { return null; }
}
/* 一笔插手到今天的结果：回看日到了就拿现账对照，只对照
 * 不另结钱；还没到就明说哪天回来对。 */
function _causal364Outcome364(entry, today) {
  if (today < entry.reviewDay) {
    return { done: false,
      text: '● 已经办好，' + _causal364Date(entry.reviewDay) +
        '回来对结果，先不编涨跌。' };
  }
  return _causal364ReadOnly364(function () {
    var store = _causal364Store364(entry.storeId);
    if (!store) {
      return { done: true,
        text: '● 回看的日子到了，这家店找不着了，结果先对不了，不编数。' };
    }
    var byStore = _causal364Journal364(today);
    var labor = _causal364JournalYuan364(byStore, store.id, 'labor');
    var cash = _causal364Cash364();
    var payYuan = null;
    try {
      if (typeof funds363View === 'function') {
        var fv = funds363View(store.id);
        if (fv && fv.payable) payYuan = fv.payable.totalYuan;
      }
    } catch (e) { payYuan = null; }
    if (entry.kind === 'recruit') {
      var gap = _causal364GapOf364(store);
      return { done: true,
        text: '✓ ' + _causal364Date(entry.reviewDay) + '回看：' +
          entry.storeName +
          (entry.gap != null && gap != null
            ? '当班缺口从插手那天缺 ' + entry.gap + ' 人到今天缺 ' + gap + ' 人'
            : '当班缺口暂缺，先不对人数') +
          (entry.laborYuan != null && labor != null
            ? '，本月人工工资从约 ' + _causal364Money(entry.laborYuan) +
              ' 到约 ' + _causal364Money(labor)
            : '，本月人工工资暂缺') +
          '。招来的人真到岗后人数走门店与人事原账，这里只对照给你看，' +
          '日子不一样、扩张进度也不同，不把变化全算在这一回招募头上，' +
          '也不另结一笔钱。' };
    }
    return { done: true,
      text: '✓ ' + _causal364Date(entry.reviewDay) + '回看：' +
        entry.storeName + '那回提前结清之后，全公司应付' +
        (entry.payableYuan != null && payYuan != null
          ? '从约 ' + _causal364Money(entry.payableYuan) + ' 到今天约 ' +
            _causal364Money(payYuan)
          : '暂缺，先不对数') +
        (entry.cashYuan != null && cash != null
          ? '，公司现金从约 ' + _causal364Money(entry.cashYuan) +
            ' 到约 ' + _causal364Money(cash)
          : '，公司现金暂缺') +
        '。日子不一样、新货款也会挂上账，只对照给你看，' +
        '不把变化全算在这一回结清头上，也不另结一笔钱。' };
  });
}

/* ---------- 追踪视图（只看不落键） ---------- */
function causal364View(storeId) {
  var today = _causal364Day();
  var base = {
    known: false, day: today, dateTxt: _causal364Date(today),
    store: null,
    stores: _causal364Stores364().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店'),
        city: String(s.city || ''), zone: String(s.zone || '') };
    }),
    expansion: null, labor: null, supply: null, cash: null,
    impact: null, regions: [], chain: [],
    actions: [], canAct: false, whyNot: '',
    entries: [], missing: [], text: '',
  };
  var st = _causal364Peek364();
  if (st) {
    base.entries = st.entries.map(function (o) {
      var oc = _causal364Outcome364(o, today);
      return {
        docNo: o.docNo, kind: o.kind, storeId: o.storeId,
        storeName: o.storeName, city: o.city,
        actionName: o.actionName, cost: o.cost,
        totalStores: o.totalStores, expandingStores: o.expandingStores,
        staff: o.staff, gap: o.gap, laborYuan: o.laborYuan,
        foodYuan: o.foodYuan, cashYuan: o.cashYuan,
        payableYuan: o.payableYuan, profitYuan: o.profitYuan,
        day: o.day, dateTxt: _causal364Date(o.day),
        reviewDay: o.reviewDay, reviewTxt: _causal364Date(o.reviewDay),
        basis: o.basis, outcomeTxt: oc.text, outcomeDone: oc.done,
      };
    });
  }
  var wantStore = (storeId != null && storeId !== '')
    ? storeId : _causal364SelStore;
  var store = (wantStore != null && wantStore !== '')
    ? _causal364Store364(wantStore) : (_causal364Stores364()[0] || null);
  if (!store) {
    base.text = (wantStore != null && wantStore !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看扩张怎么传回店里。'
      : '眼下还没有门店，等第一家店开起来再看扩张怎么传回店里。';
    base.missing.push(base.text);
    base.whyNot = base.text;
    return base;
  }
  base.store = { id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''), staff: _causal364StaffOf364(store),
    open: _causal364Open364(store) };
  return _causal364ReadOnly364(function () {
    return _causal364Build364(base, store, today);
  });
}
function _causal364Build364(base, store, today) {
  var openStores = _causal364Stores364().filter(_causal364Open364);
  var byStore = _causal364Journal364(today);
  var exp = _causal364Expansion364(today);
  exp.listedOpen = openStores.length;
  base.expansion = exp;
  if (exp.totalStores == null) {
    base.missing.push('全链一共几家店的总数账暂缺，只摆眼前逐家列出来的店，不编总数。');
  }
  if (!exp.plans) base.missing.push('扩张计划的账暂缺，在跑几家先不编数。');
  if (!exp.prep) base.missing.push('一家一家筹开的台账暂缺，筹开几家先不编数。');

  /* 用工：员工现账 + 总部编制现账 + 各店人数缺口工资 */
  var emp = null;
  try {
    if (typeof employee362View === 'function') emp = employee362View(store.id);
  } catch (e) { emp = null; }
  var org = null;
  try {
    if (typeof orgStaffView === 'function') org = orgStaffView();
  } catch (e) { org = null; }
  var listedStaff = 0, staffMissing = 0, listedGap = 0, gapKnown = 0;
  openStores.forEach(function (s) {
    var n = _causal364StaffOf364(s);
    if (n == null) staffMissing++; else listedStaff += n;
    var g = _causal364GapOf364(s);
    if (g != null) { listedGap += g; gapKnown++; }
  });
  var laborYuan = (emp && emp.costs && emp.costs.laborKnown)
    ? emp.costs.laborYuan
    : _causal364JournalYuan364(byStore, store.id, 'labor');
  var staff = (emp && emp.staff != null) ? emp.staff : base.store.staff;
  base.labor = {
    staff: staff,
    onDuty: emp ? emp.onDuty : null,
    needTotal: emp ? emp.needTotal : null,
    gap: emp ? emp.gapTotal : _causal364GapOf364(store),
    worstRole: (emp && emp.worstRole) ? emp.worstRole.name : '',
    levelTxt: emp ? emp.levelTxt : '',
    laborYuan: laborYuan,
    laborPerStaffYuan: (laborYuan != null && staff > 0)
      ? Math.round(laborYuan / staff) : null,
    listedStaff: listedStaff, staffMissing: staffMissing,
    listedGap: gapKnown ? listedGap : null, gapKnownStores: gapKnown,
    hq: org ? {
      stores: org.stores,
      bandLow: org.band ? org.band.low : null,
      bandHigh: org.band ? org.band.high : null,
      effective: org.effective, gap: org.gap, status: org.status,
      costYuan: org.cost ? org.cost.total : null,
    } : null,
  };
  if (!emp) {
    base.missing.push(base.store.name +
      '员工的账暂缺，五岗缺几人、本月工资先不编数，也先不能在这张卡上招募。');
  } else if (laborYuan == null) {
    base.missing.push(base.store.name + '本月人工工资的流水暂缺，先不编数。');
  }
  if (!org) base.missing.push('总部编制的账暂缺，总部应有多少人先不编数。');
  base.missing.push('外面同行抢人把工资抬到什么价，眼下没有一本账记着，暂缺不编涨幅；' +
    '这里只摆自家缺口与工资账。');

  /* 采购量：采购现账 + 本月食材钱 */
  var sup = null;
  try {
    if (typeof supply356View === 'function') sup = supply356View(store.id);
  } catch (e) { sup = null; }
  var foodYuan = _causal364JournalYuan364(byStore, store.id, 'food');
  var listedFood = null;
  openStores.forEach(function (s) {
    var f = _causal364JournalYuan364(byStore, s.id, 'food');
    if (f != null) listedFood = (listedFood || 0) + f;
  });
  var topInv = (sup && sup.mainInv && sup.mainInv[0]) ? sup.mainInv[0] : null;
  base.supply = {
    known: !!(sup && sup.known),
    selInv: sup ? sup.selInv : '',
    topInv: topInv ? {
      inv: topInv.inv, price: topInv.price, changeTxt: topInv.changeTxt,
      dailyUse: topInv.dailyUse, stockQty: topInv.stockQty,
    } : null,
    mainInvCount: sup ? sup.mainInv.length : 0,
    suggestedQty: sup ? sup.suggestedQty : null,
    quoteCount: sup ? sup.quotes.length : 0,
    centralNote: sup ? sup.centralNote : '',
    foodYuan: foodYuan, listedFoodYuan: listedFood,
  };
  if (!sup) {
    base.missing.push('采购的账暂缺，主要食材与一周订多少先不编数。');
  } else if (!sup.known) {
    base.missing.push(base.store.name +
      '主要食材暂缺，一周订多少先算不了，不编采购量。');
  }
  if (foodYuan == null) {
    base.missing.push(base.store.name + '本月食材钱的流水暂缺，先不编数。');
  }

  /* 现金占用：现金 + 应付 + 贷款 + 计划未花，分开摆 */
  var funds = null;
  try {
    if (typeof funds363View === 'function') funds = funds363View(store.id);
  } catch (e) { funds = null; }
  var cashYuan = _causal364Cash364();
  var loan = _causal364Loan364();
  base.cash = {
    cashYuan: cashYuan,
    payable: (funds && funds.payable) ? {
      count: funds.payable.count, totalYuan: funds.payable.totalYuan,
      overdueYuan: funds.payable.overdueYuan,
      overdueCount: funds.payable.overdueCount,
      due7Yuan: funds.payable.due7Yuan,
      due7Count: funds.payable.due7Count,
      earliestSup: funds.payable.earliest
        ? funds.payable.earliest.supName : '',
      earliestDueTxt: funds.payable.earliest
        ? funds.payable.earliest.dueTxt : '',
    } : null,
    loan: loan,
    planRemainYuan: exp.plans ? exp.plans.remainYuan : null,
  };
  if (!funds || !funds.payable) {
    base.missing.push('日常货款应付的账暂缺，欠哪家、哪天到期先不编数，也先不能在这张卡上结清。');
  }
  if (!loan) base.missing.push('银行贷款的账暂缺，还欠多少先不编数，不摆零冒充没贷款。');

  /* 这家店的账：单店一单账 */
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
  var share = function (part) {
    return (part != null && month && month.revenueYuan > 0)
      ? Math.round(part / month.revenueYuan * 1000) / 10 : null;
  };
  base.impact = {
    month: month,
    laborSharePct: share(month ? month.laborYuan : laborYuan),
    foodSharePct: share(month ? month.foodYuan : foodYuan),
    text: '',
  };
  if (month && month.revenueYuan != null) {
    base.impact.text = month.ymTxt + '至今这家店营收 ' +
      _causal364Money(month.revenueYuan) +
      (month.orders ? '、约 ' + month.orders.toLocaleString('zh-CN') + ' 单' : '') +
      '，食材 ' + (month.foodYuan != null ? _causal364Money(month.foodYuan) : '暂缺') +
      (base.impact.foodSharePct != null
        ? '（占营收约 ' + base.impact.foodSharePct + '%）' : '') +
      '、人工 ' + (month.laborYuan != null ? _causal364Money(month.laborYuan) : '暂缺') +
      (base.impact.laborSharePct != null
        ? '（占营收约 ' + base.impact.laborSharePct + '%）' : '') +
      '、租金 ' + (month.rentYuan != null ? _causal364Money(month.rentYuan) : '暂缺') +
      '、水电燃气 ' + (month.utilYuan != null ? _causal364Money(month.utilYuan) : '暂缺') +
      '，经营利润 ' + (month.profitYuan != null
        ? (month.profitYuan >= 0 ? '▲ ' : '▼ ') + _causal364Money(month.profitYuan)
        : '暂缺（账没记全，算不出来）') +
      (month.contribPct != null
        ? '；每卖一百块钱扣掉食材、水电、退款还剩约 ' + month.contribPct + ' 元'
        : '') +
      (month.breakEvenOrders != null
        ? '，一天卖满约 ' + month.breakEvenOrders + ' 单才够付租金人工'
        : '') + '。扩张的钱不在这家店账上重复扣，' +
      '新店装修押金记在计划与筹开账上，这里只看老店自己赚不赚钱。';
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
      byCity[city] = { city: city, stores: 0, staff: 0, staffMissing: 0,
        gap: 0, gapKnown: 0, laborYuan: null, foodYuan: null,
        isSelfCity: city === base.store.city };
    }
    var r = byCity[city];
    r.stores++;
    var n = _causal364StaffOf364(s);
    if (n == null) r.staffMissing++; else r.staff += n;
    var g = _causal364GapOf364(s);
    if (g != null) { r.gap += g; r.gapKnown++; }
    var lw = _causal364JournalYuan364(byStore, s.id, 'labor');
    if (lw != null) r.laborYuan = (r.laborYuan || 0) + lw;
    var fw = _causal364JournalYuan364(byStore, s.id, 'food');
    if (fw != null) r.foodYuan = (r.foodYuan || 0) + fw;
  });
  base.regions = Object.keys(byCity).map(function (k) {
    var r = byCity[k];
    if (!r.gapKnown) r.gap = null;
    return r;
  }).sort(function (a, b) { return b.stores - a.stores; });

  /* 能插手的两件事：报价读现账，办不办得成账上说了算 */
  var mkAction = function (key, name, src, note) {
    if (!src) {
      return { key: key, name: name, costYuan: null, can: false,
        why: '这本账暂缺，先办不了', note: note };
    }
    var cost = (typeof src.cost === 'number' && isFinite(src.cost))
      ? Math.round(src.cost) : null;
    var can = !!(src.can && cost != null && cost > 0 &&
      (cashYuan == null || cashYuan >= cost));
    return {
      key: key, name: name, costYuan: cost, can: can,
      why: can ? '' : (!src.can ? String(src.why || '眼下办不了')
        : '现金不够，办这一项要 ' + _causal364Money(cost) +
          '，眼下只有 ' + _causal364Money(cashYuan)),
      note: note, heads: src.heads || null,
      costBasis: String(src.costBasis || ''),
    };
  };
  base.actions = [
    mkAction('recruit', '替补招募',
      (emp && emp.actions) ? emp.actions.recruit : null,
      '只动这家店，招来的人到岗后人数走门店与人事原账'),
    mkAction('settle', '提前结清一笔应付',
      (funds && funds.actions) ? funds.actions.settle : null,
      '动的是全公司现金，付清后原账销掉、到期不再扣第二遍'),
  ];
  base.canAct = base.actions.some(function (a) { return a.can; });
  base.whyNot = base.canAct ? ''
    : base.actions.map(function (a) { return a.why; })
        .filter(Boolean)[0] || '眼下先不用插手。';

  /* 一步一步摆清：扩张 → 用工工资 → 采购量 → 现金与账 → 插手处 */
  var chain = [];
  var expTxt = base.dateTxt + '，' +
    (exp.totalStores != null
      ? '全链共 ' + exp.totalStores + ' 家店，眼前逐家列出来营业中的 ' +
        exp.listedOpen + ' 家（两处不相加，同一家店不算两遍）'
      : '眼前逐家列出来营业中的 ' + exp.listedOpen + ' 家，全链总数暂缺') +
    '。' +
    (exp.plans
      ? (exp.plans.count
        ? '在跑的扩张计划 ' + exp.plans.count + ' 批、共 ' + exp.plans.stores +
          ' 家新店' + (exp.plans.cities.length
            ? '（' + exp.plans.cities.join('、') + '）' : '') +
          '，总投资 ' + _causal364Money(exp.plans.costYuan) +
          '，已花 ' + _causal364Money(exp.plans.spentYuan) +
          '，还剩 ' + _causal364Money(exp.plans.remainYuan) + ' 没花。'
        : '眼下没有在跑的扩张计划。')
      : '扩张计划的账暂缺，在跑几家先不编数。') +
    (exp.prep
      ? (exp.prep.count
        ? '一家一家筹开的有 ' + exp.prep.count + ' 家' +
          (exp.prep.cities.length ? '（' + exp.prep.cities.join('、') + '）' : '') +
          '，已花 ' + _causal364Money(exp.prep.spentYuan) +
          (exp.prep.nextOpenDay != null
            ? '，最近一家计划' + _causal364Date(exp.prep.nextOpenDay) + '开业'
            : '') + '。'
        : '眼下没有在筹开的店。')
      : '筹开台账暂缺，筹开几家先不编数。') +
    (exp.expandingStores > 0
      ? '这 ' + exp.expandingStores + ' 家新店还没开业，先要招人、备料、占现金，' +
        '下面一步一步看它怎么传回老店。'
      : '没有新店在路上，这条链就看老店自己的人、料、钱紧不紧。');
  chain.push({
    step: '源头开店扩张',
    levelTxt: exp.expandingStores > 0 ? '▲ 新店在路上' : '● 没有新店在路上',
    text: expTxt,
  });
  var laborTxt = base.store.name +
    (staff != null ? '店员 ' + staff + ' 人' : '店员人数暂缺') +
    (base.labor.gap != null
      ? (base.labor.gap > 0
        ? '，当班缺 ' + base.labor.gap + ' 人' +
          (base.labor.worstRole ? '、最缺' + base.labor.worstRole : '')
        : '，五岗都齐了')
      : '，岗位缺口暂缺') +
    '；眼前列出来的店一共 ' + listedStaff + ' 人' +
    (staffMissing ? '（另有 ' + staffMissing + ' 家人数暂缺）' : '') +
    (base.labor.listedGap != null
      ? '，当班一共缺 ' + base.labor.listedGap + ' 人' : '，总缺口暂缺') +
    '。本月这家店人工工资' +
    (laborYuan != null
      ? ' ' + _causal364Money(laborYuan) +
        (base.labor.laborPerStaffYuan != null
          ? '，摊到每人约 ' + _causal364Money(base.labor.laborPerStaffYuan)
          : '')
      : '暂缺') + '。' +
    (base.labor.hq && base.labor.hq.bandLow != null
      ? '总部那边：门店这么多应有 ' + base.labor.hq.bandLow + ' 至 ' +
        base.labor.hq.bandHigh + ' 人，眼下 ' +
        (base.labor.hq.effective != null ? base.labor.hq.effective : '暂缺') +
        ' 人，编制' + base.labor.hq.status +
        (base.labor.hq.costYuan != null
          ? '，组织成本约 ' + _causal364Money(base.labor.hq.costYuan) + ' 一个月'
          : '') + '。'
      : '总部编制暂缺。') +
    '新店开一家就要一班人，老店缺的人也得补，招人抢手时工资账先紧起来；' +
    '外面同行出价多少没有账记着、暂缺不编，这里只认自家缺口与工资账。' +
    '各城各算各，一座城缺人不会让另一座城的店跟着缺。';
  chain.push({
    step: '传到用工与工资',
    levelTxt: base.labor.gap > 0 ? '▲ 人手吃紧'
      : base.labor.gap === 0 ? '● 五岗齐整' : '● 缺口暂缺',
    text: laborTxt,
  });
  var supplyTxt = (base.supply.known && topInv
    ? base.store.name + '主要食材 ' + base.supply.mainInvCount + ' 味排在前面，' +
      '最吃' + topInv.inv +
      (topInv.price != null ? '，今天约 ¥' + topInv.price + ' 一份量' : '，今天没行情价') +
      (topInv.changeTxt ? '，' + topInv.changeTxt : '') +
      (topInv.dailyUse != null
        ? '，一天约用 ' + topInv.dailyUse + ' 份量，一周建议订约 ' +
          base.supply.suggestedQty + ' 份量'
        : '，日耗暂缺，一周订多少只按起订量档位') +
      '，有 ' + base.supply.quoteCount + ' 家报价可比。' +
      (base.supply.centralNote ? base.supply.centralNote + '。' : '')
    : base.store.name + '主要食材与一周采购量暂缺，先不编量。') +
    '本月这家店食材钱' +
    (foodYuan != null ? ' ' + _causal364Money(foodYuan) : '暂缺') +
    (listedFood != null
      ? '，眼前列出来的店一共 ' + _causal364Money(listedFood) : '') +
    '。店开得越多，要订的料越多、供应商那头越忙；' +
    '新店菜单与库存还没对上之前，每家新店多订多少算不出来、暂缺不硬摊，' +
    '订哪家订多少在采购单上亲手定，这里不代办、不重复订中央仓那批。';
  chain.push({
    step: '传到采购量',
    levelTxt: base.supply.known ? '● 采购量有账' : '● 采购量暂缺',
    text: supplyTxt,
  });
  var cashTxt = '公司现金' +
    (cashYuan != null ? ' ' + _causal364Money(cashYuan) : '暂缺') + '。' +
    (base.cash.payable
      ? (base.cash.payable.count
        ? '挂着 ' + base.cash.payable.count + ' 笔应付货款共 ' +
          _causal364Money(base.cash.payable.totalYuan) +
          (base.cash.payable.overdueCount
            ? '，其中逾期 ' + base.cash.payable.overdueCount + ' 笔 ' +
              _causal364Money(base.cash.payable.overdueYuan)
            : '，最近一笔' + base.cash.payable.earliestDueTxt + '到期') +
          (base.cash.payable.due7Yuan > 0
            ? '，七天内要付 ' + _causal364Money(base.cash.payable.due7Yuan)
            : '') + '（全公司共用账，不硬摊到这家店头上）。'
        : '眼下没有没付清的货款。')
      : '应付账款暂缺，不编欠款。') +
    (loan
      ? '银行贷款还欠 ' + _causal364Money(loan.balanceYuan) +
        '（' + loan.count + ' 笔）。'
      : '银行贷款暂缺，不摆零。') +
    (exp.plans && exp.plans.remainYuan > 0
      ? '扩张计划还剩 ' + _causal364Money(exp.plans.remainYuan) +
        ' 投资没花，往后还要一笔笔占现金。'
      : '') +
    '这三笔是不同的钱，分开摆、不硬凑成一个数。落到这家店账上：' +
    base.impact.text;
  chain.push({
    step: '现金占用落到这家店的账',
    levelTxt: base.cash.payable && base.cash.payable.overdueCount > 0
      ? '▼ 有货款逾期'
      : month && month.profitYuan != null
        ? (month.profitYuan >= 0 ? '▲ 本月还赚钱' : '▼ 本月在亏钱')
        : '● 本月利润暂缺',
    text: cashTxt,
  });
  chain.push({
    step: '你能插手',
    levelTxt: base.canAct ? '● 可以亲手办' : '● 先不用插手',
    text: base.canAct
      ? '你可以亲手' + base.actions.filter(function (a) { return a.can; })
          .map(function (a) {
            return a.name + '，花 ' + _causal364Money(a.costYuan) +
              (a.key === 'recruit' && a.heads ? '，招 ' + a.heads + ' 人' : '');
          }).join('；') +
        '。钱从公司现金真出，办完记在下面台账里，到日子回来对结果。' +
        base.actions.filter(function (a) { return !a.can && a.why; })
          .map(function (a) { return a.name + '眼下办不了：' + a.why; })
          .join('')
      : base.whyNot,
  });
  base.chain = chain;
  base.known = true;
  base.text = base.dateTxt +
    (exp.totalStores != null ? '全链 ' + exp.totalStores + ' 家店' : '门店总数暂缺') +
    (exp.expandingStores != null
      ? '，新店在路上 ' + exp.expandingStores + ' 家' : '') +
    '；' + base.store.name +
    (base.labor.gap != null
      ? (base.labor.gap > 0 ? '当班缺 ' + base.labor.gap + ' 人' : '五岗齐整')
      : '缺口暂缺') +
    '，本月人工' + (laborYuan != null ? ' ' + _causal364Money(laborYuan) : '暂缺') +
    '、食材' + (foodYuan != null ? ' ' + _causal364Money(foodYuan) : '暂缺') +
    '，公司现金' + (cashYuan != null ? ' ' + _causal364Money(cashYuan) : '暂缺') +
    (month && month.profitYuan != null
      ? '，这家店本月经营利润' + (month.profitYuan >= 0 ? '▲ ' : '▼ ') +
        _causal364Money(month.profitYuan)
      : '，这家店本月利润暂缺') + '。';
  return base;
}

/* ---------- 干预：替补招募 / 提前结清，经现有出口真办 ---------- */
function causal364Act(storeId, action, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var today = _causal364Day();
  var reject = function (reason, msg, extra) {
    var r = { ok: false, reason: reason, msg: msg };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    _causal364Msg = msg;
    return r;
  };
  var store = _causal364BadId364(storeId) ? null : _causal364Store364(storeId);
  if (!store) {
    return reject('store', '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  if (action !== 'recruit' && action !== 'settle') {
    return reject('action', '没认出这是哪一件事，先看卡上的两项再选，钱一分没动。');
  }
  var doFn = action === 'recruit'
    ? (typeof employee362Recruit === 'function' ? employee362Recruit : null)
    : (typeof funds363Settle === 'function' ? funds363Settle : null);
  if (!doFn) {
    return reject('missing',
      (action === 'recruit' ? '员工的账暂缺' : '资金的账暂缺') +
      '，先不能办，钱一分没动。');
  }
  /* 先只读核一遍够不够格：核不过整笔不动、台账不记。 */
  var view = causal364View(store.id);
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
  try { r = doFn(store.id, opts); } catch (e) { r = null; }
  if (!r || !r.ok) {
    return reject((r && r.reason) || 'settle',
      (r && r.msg) ? r.msg : '这件事没能办成，钱一分没动，稍后再试。',
      { cost: (r && r.cost) || null,
        needFounderConfirm: !!(r && r.needFounderConfirm) });
  }
  var actionName = action === 'recruit' ? '替补招募' : '提前结清一笔应付';
  var reviewDay = action === 'recruit'
    ? (r.nextDay || today + 14)
    : today + _causal364Params.reviewDays;
  var basis = _causal364Date(today) +
    (view.expansion.totalStores != null
      ? '全链 ' + view.expansion.totalStores + ' 家店' : '门店总数暂缺') +
    (view.expansion.expandingStores != null
      ? '、新店在路上 ' + view.expansion.expandingStores + ' 家' : '') +
    '，' + view.store.name +
    (view.labor.gap != null ? '当班缺 ' + view.labor.gap + ' 人' : '缺口暂缺') +
    '，本月人工' + (view.labor.laborYuan != null
      ? ' ' + _causal364Money(view.labor.laborYuan) : '暂缺') +
    '、食材' + (view.supply.foodYuan != null
      ? ' ' + _causal364Money(view.supply.foodYuan) : '暂缺') +
    '，公司现金' + (view.cash.cashYuan != null
      ? ' ' + _causal364Money(view.cash.cashYuan) : '暂缺') +
    '。老板亲手' + actionName + '，花了 ' + _causal364Money(r.cost) +
    '，' + _causal364Date(reviewDay) + '回来对结果。';
  var st = _causal364Ensure364();
  var docNo = '';
  if (st) {
    var seq = _causal364NextSeq364(st);
    docNo = _causal364DocNo364(seq, today);
    st.seq = seq;
    st.entries.unshift({
      id: 'causal364-' + seq, docNo: docNo, kind: action,
      storeId: store.id, storeName: String(store.name || ''),
      city: view.store.city,
      actionName: actionName, cost: r.cost,
      totalStores: view.expansion.totalStores,
      expandingStores: view.expansion.expandingStores,
      staff: view.labor.staff, gap: view.labor.gap,
      laborYuan: view.labor.laborYuan, foodYuan: view.supply.foodYuan,
      cashYuan: view.cash.cashYuan,
      payableYuan: view.cash.payable ? view.cash.payable.totalYuan : null,
      profitYuan: (view.impact.month && view.impact.month.profitYuan != null)
        ? view.impact.month.profitYuan : null,
      day: today, reviewDay: reviewDay, basis: basis,
    });
    var clean = _causal364Peek364();
    if (clean) GAME.state.cross.causal364 = clean;
  }
  _causal364Msg = '✓ ' + actionName + '办完了：' +
    String(store.name || '这家店') + '花了 ' + _causal364Money(r.cost) +
    '，从公司现金出。这件事的来龙去脉记在下面台账里' +
    (docNo ? '（' + docNo + '）' : '') + '，' +
    _causal364Date(reviewDay) + '回来对结果。';
  return {
    ok: true, docNo: docNo, storeId: store.id, kind: action,
    actionName: actionName, cost: r.cost,
    heads: r.heads || null,
    day: today, dateTxt: _causal364Date(today),
    reviewDay: reviewDay, reviewTxt: _causal364Date(reviewDay),
    basis: basis, msg: _causal364Msg,
  };
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _causal364BtnStyle364(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _causal364Row364(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _causal364Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _causal364Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _causal364Esc(valueTxt) + '</span></div>';
}
function causal364CardHTML(storeId) {
  var view = causal364View(storeId);
  var html = '<div class="causal364-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '拓展总监把新店的进度和老店的账摆在桌上：几家新店在路上、先要招多少人、' +
    '采购量跟着涨多少、现金被占住多少、最后落到这家店利润剩多少，' +
    '都一步一步写在下面。账上没记上的就写暂缺，不编数。' +
    '缺人可以先亲手替补招募，应付压着现金可以亲手提前结清一笔，钱从公司现金真出。' +
    '</div>';
  if (_causal364Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _causal364Esc(_causal364Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-causal364-store="' +
        _causal364Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _causal364BtnStyle364(active) + '">' +
        _causal364Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store || !view.chain.length) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _causal364Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _causal364Esc(view.text) + '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _causal364Esc(view.store.name) + ' · 扩张怎么传回店里</div>';
  view.chain.forEach(function (c, i) {
    html += '<div style="padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
      '<span style="font-weight:700;color:#f3d98b">' + (i + 1) + '. ' +
      _causal364Esc(c.step) + '</span> ' +
      '<span style="opacity:.85;font-size:12px">' +
      _causal364Esc(c.levelTxt) + '</span>' +
      '<div>' + _causal364Esc(c.text) + '</div></div>';
  });
  if (view.regions.length > 1) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '各座城各算各的</div>';
    view.regions.forEach(function (r) {
      html += _causal364Row364(
        r.city + ' · ' + r.stores + ' 家店 · ' + r.staff + ' 人',
        (r.gap != null ? '当班缺 ' + r.gap + ' 人' : '缺口暂缺') +
          ' · 本月人工 ' + (r.laborYuan != null
            ? _causal364Money(r.laborYuan) : '暂缺'),
        r.isSelfCity ? '就是这家店所在的城' : '没跟着别座城一起变');
    });
  }
  if (view.canAct) {
    html += '<div style="margin:6px 0">';
    view.actions.forEach(function (a) {
      if (!a.can) return;
      html += '<button type="button" data-causal364-action="' +
        _causal364Esc(a.key) + '" style="' + _causal364BtnStyle364(true) +
        '">亲手' + _causal364Esc(a.name) + '：花 ' +
        _causal364Money(a.costYuan) +
        (a.key === 'recruit' && a.heads ? '，招 ' + a.heads + ' 人' : '') +
        '</button>';
    });
    html += '<div style="opacity:.78;font-size:12px">' +
      '钱从公司现金真出；招募只动这一家店，结清动的是全公司现金，' +
      '别的店的人数缺口与账不跟着改，也不会重复收一遍。</div></div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _causal364Esc(m) + '</div>';
  });
  var mine = view.entries.filter(function (o) {
    return String(o.storeId) === String(view.store.id);
  });
  if (mine.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店插过手的事</div>';
    mine.slice(0, 6).forEach(function (o) {
      html += _causal364Row364(o.dateTxt + ' · ' + o.docNo,
        o.actionName + ' ' + _causal364Money(o.cost),
        o.reviewTxt + '回来对结果');
      html += '<div style="opacity:.88;font-size:12px;margin:2px 0">' +
        _causal364Esc(o.outcomeTxt) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function causal364Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = causal364CardHTML(_causal364SelStore);
          causal364Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._causal364Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._causal364Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-causal364-store]', function (b) {
    _causal364SelStore = b.getAttribute('data-causal364-store');
    draw();
  });
  bindAll('[data-causal364-action]', function (b) {
    var view = causal364View(_causal364SelStore);
    if (!view.store) { draw(); return; }
    causal364Act(view.store.id, b.getAttribute('data-causal364-action'), {});
    draw();
  });
}
/* 总部总览、单店详情或运营管理中心挂载：整张卡摆到眼
 * 前，点选门店、亲手招募结清后重画。 */
function causal364Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _causal364SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>扩张怎么传回店里</h4><div id="causal364Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#causal364Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = causal364CardHTML(_causal364SelStore);
    causal364Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 扩张怎么传回店里结束 v3.64 ================= */
