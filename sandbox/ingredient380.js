/* ================= 门店食材档案（sandbox/ingredient380.js）v3.80 =================
 * 食材数字化商品档案第一步：不再把食材看成库存表里一
 * 行，老板选一家店，先看仓里一共多少品种、货值多少、
 * 几味快见底、几批临期，再按品类翻商品卡——每味食材
 * 一张档案：基础（名称、图样、分类、编码）、规格（品
 * 牌、产地、包装、单位）、采购（价格、供应商、周期）、
 * 储存（冷藏冷冻常温）、保质（生产日期、保质期、到期
 * 日）、质量（等级、品质、检验）、食安（报告、批次追
 * 溯）、经营（单位成本、损耗率、使用范围）。点开一味
 * 看批次：先到期先出，过期标红、不能上桌。配方联动
 * 链摆清：订单→配方需求→按批次扣减→实际成本→低库
 * 存预警→门店与集团财务，只读拆解。亲手干预一件：临
 * 期批次优先领料、或报损登记，二选一，先问一句、确认
 * 了才真办，仓里现有量真扣、留单号凭证，往后回看。
 *   ① 只读现账，守卫读、只看不落键：仓里现有量与日耗
 *      读库存账（全公司共用一仓，卡上明说，不冒充单店
 *      独有库存）；在售菜与配方读菜单账；行情价读城里
 *      行情账、读不到退回常价表并标明，都读不到明说暂
 *      缺、绝不编价格；保质天数读现行保质规矩表、损耗
 *      率读现行损耗表，表上没有明说暂缺；批次只认两处
 *      真实来历——这家店下过已到货的采购单（单号、到
 *      货日、订量、单价、供应商都是现账），和仓里还没
 *      分批登记的这批（入仓日与生产日期暂缺，不编批次
 *      号）；供应商读中央厨房名册；门店食材花费读公司
 *      流水里挂店号的食材出账，本月利润守卫读成本那张
 *      卡。品牌、产地、包装、编码、等级、检验与食安报
 *      告现账没有，一律明说暂缺，不编。商品图样用游戏
 *      内程序化色块与字形生成，不贴外部实景图，也不给
 *      每种食材做立体模型。
 *   ② 先到期先出：批次按到期日从早到晚排，过期批排最
 *      前但标红不可用、不能领料上桌，只能报损登记；临
 *      期量照保质期内按日耗用不完的那部分算，推算明说
 *      是按日耗估的。采购价涨，配方成本随之变：链上把
 *      七天前价与今日价、每轮配方这味料的钱摆出来对照，
 *      只做算术，不另造系数。
 *   ③ 亲手干预二选一，钱与货只走一处、防双计：食材的
 *      钱采购时已经付清、卖菜的食材钱日结已有出口，优
 *      先领料与报损登记都不再扣公司现金，只真扣仓里现
 *      有量一处（菜品那边同步的那份一并扣，同一批货只
 *      扣一遍）并记台账凭证，货值只让老板看清领走或损
 *      掉多少。优先领料只领临期未过期的那批，量封顶一
 *      天日耗，领到后厨先用；报损登记只登记临期或过期
 *      批次的临期量。同一家店同一味料隔七天再办下一回
 *      （两件合算冷却）；假店假料假批次、保质期暂缺、仓
 *      里量暂缺、还新鲜、过期还想领料、冷却没到，整笔
 *      不动并明说为什么，拒绝零副作用。没被选中的店与
 *      食材一分一毫不动；不改售价、不改配方、不记营收。
 *   ④ 回看只读现账：每笔记录办时临期量、仓里量、能供
 *      天数与货值，对眼下同一味料的读数；近七天与再往
 *      前七天办过几回、共领走报损多少对照。只看变化、
 *      不把变化都算到这一笔头上，不另记一份账。
 * 状态挂 GAME.state.cross.ingredient380（随全量克隆进
 * 存档，格式仍为 1），懒种子：只看卡、选店选料选品类
 * 都不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录须
 * 种类对、店号样子对、量为正、货值照量与单价重算对平、
 * 临期量与仓里量不小于办的量、单号样子对且单号里的日
 * 子与记录日子对得上、到期日子与离到期天数对得上、日
 * 子不在往后，重复单号只留一笔；先排新旧再留最近八十
 * 笔，同一家店同一味料挨得比七天还近的后到记录不留；
 * 每店每料上回日子与次数一律由留下的记录现算，单独塞
 * 进来的假日子不算数、堵不了真干预。文案只写游戏世界
 * 里的事，日期一律年月日，按钮不小于 44px、带字带形，
 * 深玻璃面板浮在城市之上；行与按钮都能折行、不写死不
 * 换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 dish/dishes.js、hq.js、expiry-
 *     ops.js、supply356.js、inv358.js 之后最好（行情价、
 *     常价与损耗表、保质表、采购单批次、已报废量都守
 *     卫读取，未拼入也不报错：读不到明说暂缺，干预会
 *     被婉拒、零副作用）。区块头尾标记见文件首尾两行；
 *     加块时同步把前一区块的 end 改成本文件区块头，本
 *     文件区块 end 写后一区块头；
 *   - 挂载：总部总览 hq.js 里加独立容器 ingredient380Box，
 *     再 ingredient380Mount(容器) 一行（第二个参数可给
 *     整页重画回调，不给则卡内自重画）；或
 *     ingredient380CardHTML() 摆卡 +
 *     ingredient380Bind(root, rerender) 绑按钮；
 *   - 读档后调 ingredient380Restore(存档里的
 *     cross.ingredient380，旧档传 undefined 清残留），
 *     与 rent379Restore 同处调用，save.js 照同法加一行
 *     ingredient380（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 ingredient380View(店id, 食材名)。
 *     动作入口：ingredient380Help(店id, 食材名,
 *     'usefirst'|'scrap', 批次id) 先问一句、末参 true
 *     确认真办，或统一走 ingredient380Act(种类,
 *     {storeId, inv, batchId}, confirmed)。
 * 函数名查重：ingredient380 / _ing380 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _ing380Params = {
  coolDays: 7,          /* 同一家店同一味料隔这么久再办下一回 */
  windowDays: 7,        /* 回看对照：近七天对再往前七天 */
  entryCap: 80,         /* 干预记录留最近这么多笔 */
  lowCoverDays: 3,      /* 能供不到这么多天算低库存 */
  maxQty: 1000000,      /* 一批货量到顶，坏账不毒读数 */
  topCards: 24,         /* 商品卡最多摆这么多味 */
  topStores: 8,         /* 选店按钮最多摆这么多家 */
};
var _ing380Kinds = ['usefirst', 'scrap'];
var _ing380KindNames = { usefirst: '临期优先领料', scrap: '报损登记' };
var _ing380SelStore = '';  /* 卡上点选的店，只存页面变量 */
var _ing380SelInv = '';    /* 卡上点选的食材，只存页面变量 */
var _ing380SelCat = '';    /* 卡上点选的品类，只存页面变量 */
var _ing380Msg = '';
var _ing380Confirm = '';   /* 先问一句时记下种类与批次，只记在眼前 */

/* ---------- 小工具 ---------- */
function _ing380Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ing380Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ing380Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ing380Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _ing380Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ing380Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ing380Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ing380Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ing380Price(yuan) {
  return '¥' + _ing380Round2(yuan).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _ing380QtyTxt(q) {
  var n = _ing380Round1(q);
  return (n % 1 ? n.toLocaleString('zh-CN') : Math.round(n).toLocaleString('zh-CN'));
}
function _ing380State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ing380IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _ing380BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
function _ing380OkStoreId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_ing380BadId(id);
}
function _ing380Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ing380Msg = msg;
  return r;
}
function _ing380KindId(v) {
  if (_ing380Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ing380Kinds.forEach(function (k) {
    if (_ing380KindNames[k] === v) hit = k;
  });
  return hit;
}
function _ing380Stores() {
  var st = _ing380State();
  var list = st && _ing380IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  return list.filter(function (s) {
    return _ing380IsObj(s) && _ing380OkStoreId(s.id);
  }).slice(0, 1000);
}
function _ing380StoreById(id) {
  var found = null;
  _ing380Stores().forEach(function (s) {
    if (String(s.id) === String(id)) found = s;
  });
  return found;
}
function _ing380Open(store) {
  return !!store && (!store.status || store.status === '营业中');
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ing380HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.ingredient380 &&
      typeof GAME.state.cross.ingredient380 === 'object' &&
      !Array.isArray(GAME.state.cross.ingredient380));
  } catch (e) { return false; }
}
function _ing380Blank(today) {
  var recs = {};
  try { Object.setPrototypeOf(recs, null); } catch (e) {}
  var disposed = {};
  try { Object.setPrototypeOf(disposed, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, recs: recs,
    disposed: disposed, entries: [] };
}
/* 已处置小账的键：采购单批次按批次号，仓里未分批这批
 * 是全公司共用一仓，按食材记公司一本，不按店分。 */
function _ing380DisposedKey(batchId, inv) {
  return String(batchId || '').indexOf('pool|') === 0
    ? 'pool|' + inv : String(batchId || '');
}
/* 冷却的键：未分批这批全公司共用，换家店也算同一回；
 * 采购单批次按店记。 */
function _ing380CoolKey(e) {
  return String(e.batchId || '').indexOf('pool|') === 0
    ? 'pool|' + e.inv : e.storeId + '|' + e.inv;
}
function _ing380IsPoolEntry(e) {
  return String(e.batchId || '').indexOf('pool|') === 0;
}
/* 这回办之前上回是哪天：办未分批这批时，哪家店办过这
 * 味料都算；办采购单批次时，这家店办过的与未分批那批
 * 办过的都算，换入口换店绕不过去。 */
function _ing380CoolLast(st, storeId, inv, batch) {
  if (!st || !st.recs) return 0;
  var poolRec = st.recs['pool|' + inv];
  var last = poolRec ? poolRec.lastDay : 0;
  if (batch && batch.src === 'pool') {
    Object.keys(st.recs).forEach(function (k) {
      var rec = st.recs[k];
      if (rec && rec.inv === inv && rec.lastDay > last) {
        last = rec.lastDay;
      }
    });
  } else {
    var rec = st.recs[String(storeId) + '|' + inv];
    if (rec && rec.lastDay > last) last = rec.lastDay;
  }
  return last;
}
function _ing380NextSeq(st0) {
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
/* 坏档清洗：只认白名单字段。记录须种类对、店号样子对、
 * 量为正、货值照量与单价重算对平、临期量与仓里量不小
 * 于办的量、单号样子对且单号里的日子与记录日子对得上、
 * 到期日子与离到期天数对得上、日子不在往后。合格记录
 * 先全筛出来再排新旧截断，前面堆多少垃圾也挤不掉真记
 * 录；重复单号只留一笔；同一家店同一味料挨得比七天还
 * 近的后到记录不留；每店每料上回日子与次数由留下的记
 * 录现算，单独塞的假日子不算数。只清洗已有状态，不给
 * 旧档添格。 */
function _ing380Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ing380Day();
  var P = _ing380Params;
  /* 已处置小账：真办时一笔一笔写进去，记录与小账勾稽
   * 对得上才算真处置。旧档没有这格，从记录重建一次；
   * 小账在场后，单塞一条假记录对不上小账，不处置、也
   * 不设冷却，藏不住过期批次。 */
  var hasDisposed = _ing380IsObj(st.disposed);
  var disposed = {};
  try { Object.setPrototypeOf(disposed, null); } catch (e) {}
  if (hasDisposed) {
    Object.keys(st.disposed).slice(0, 2000).forEach(function (k) {
      if (Object.keys(disposed).length >= 1000 || k.length > 120 ||
          _ing380BadId(k)) return;
      var q = _ing380Round1(_ing380Num(st.disposed[k], 0, P.maxQty, 0));
      if (q > 0) disposed[k] = q;
    });
  }
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var kind = _ing380KindId(o.kind);
    if (!kind || !_ing380OkStoreId(o.storeId)) return;
    var inv = String(o.inv || '').slice(0, 40);
    var batchId = String(o.batchId || '').slice(0, 80);
    if (!inv || _ing380BadId(inv) || !batchId || _ing380BadId(batchId)) return;
    var qty = _ing380Round1(_ing380Num(o.qty, 0, P.maxQty, 0));
    if (!(qty > 0)) return;
    var unit = _ing380Round2(_ing380Num(o.unitPrice, 0, 100000, -1));
    if (!(unit >= 0)) return;
    if (Math.round(_ing380Num(o.valueYuan, 0, 1e12, -1)) !==
        Math.round(qty * unit)) return;
    var atRisk = _ing380Round1(_ing380Num(o.atRiskBefore, 0, P.maxQty, 0));
    var stock = _ing380Round1(_ing380Num(o.stockBefore, 0, P.maxQty, 0));
    if (atRisk < qty - 0.05 || stock < qty - 0.05) return;
    var cover = null;
    if (o.coverBefore != null) {
      var cn = _ing380Num(o.coverBefore, -1, 100000, -1);
      if (!(cn >= 0)) return;
      cover = _ing380Round1(cn);
    }
    var day = Math.round(_ing380Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var expiryDay = null, daysLeft = null;
    if (o.expiryDayBefore != null) {
      expiryDay = Math.round(_ing380Num(o.expiryDayBefore, 0, 100000, 0));
      if (!(expiryDay >= 1)) return;
      daysLeft = Math.round(_ing380Num(o.daysLeftBefore, -100000, 100000, 100001));
      if (expiryDay !== day + daysLeft) return;
      if (kind === 'usefirst' && daysLeft < 0) return; /* 过期不能领料 */
    } else if (o.daysLeftBefore != null) return;
    var docNo = String(o.docNo || '');
    var m = /^IG-(\d{8})-(\d{3,9})$/.exec(docNo);
    if (!m || m[1] !== _ing380Ymd(day)) return;
    entries.push({
      id: 'ingredient380-' + (+m[2]), docNo: docNo, kind: kind,
      kindName: _ing380KindNames[kind],
      storeId: String(o.storeId),
      storeName: String(o.storeName || '门店').slice(0, 60),
      inv: inv, batchId: batchId,
      batchTxt: String(o.batchTxt || '').slice(0, 80),
      qty: qty, unitPrice: unit, valueYuan: Math.round(qty * unit),
      atRiskBefore: atRisk, stockBefore: stock, coverBefore: cover,
      expiryDayBefore: expiryDay, daysLeftBefore: daysLeft,
      day: day, basis: String(o.basis || '').slice(0, 240),
      seqNo: +m[2],
    });
  });
  /* 记录先与已处置小账勾稽，验真的才留；留完按新旧排。 */
  if (!hasDisposed) {
    entries.forEach(function (e) {
      var key = _ing380DisposedKey(e.batchId, e.inv);
      disposed[key] = Math.min(P.maxQty,
        _ing380Round1((disposed[key] || 0) + e.qty));
      e.verified = true;
    });
  } else {
    /* 照日子与单号从早到晚与小账勾稽：累计量不超过小
     * 账记的那截才算真办过，超出的后到记录不留。 */
    var alloc = entries.slice().sort(function (a, b) {
      if (a.day !== b.day) return a.day - b.day;
      return a.seqNo - b.seqNo;
    });
    var cum = Object.create(null);
    alloc.forEach(function (e) {
      var key = _ing380DisposedKey(e.batchId, e.inv);
      var used = cum[key] || 0;
      e.verified = used + e.qty <= (disposed[key] || 0) + 0.05;
      if (e.verified) cum[key] = _ing380Round1(used + e.qty);
    });
    entries = entries.filter(function (e) { return e.verified; });
  }
  /* 同日照单号从大到小留：后办的那笔是最近一回，冷却
   * 从它算起。 */
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  /* 截断先保每个冷却键最近一笔且这部分不受上限截，旧
   * 记录再多也挤不掉上回办理的日子、让冷却提前失效；
   * 其余记录再照上限补。未分批这批与采购单批次同味料
   * 挨得太近也算撞冷却，换店换批次绕不过去。 */
  var latestByKey = Object.create(null);
  entries.forEach(function (e) {
    var key = _ing380CoolKey(e);
    var cur = latestByKey[key];
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      latestByKey[key] = e;
    }
  });
  var kept = [];
  Object.keys(latestByKey).forEach(function (k) {
    if (kept.indexOf(latestByKey[k]) < 0) kept.push(latestByKey[k]);
  });
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || kept.indexOf(e) >= 0) return;
    var clash = kept.some(function (k) {
      return k.inv === e.inv &&
        (_ing380IsPoolEntry(k) || _ing380IsPoolEntry(e) ||
          k.storeId === e.storeId) &&
        Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var recs = {};
  try { Object.setPrototypeOf(recs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var key = _ing380CoolKey(e);
    var rec = recs[key] || (recs[key] = {
      storeId: _ing380IsPoolEntry(e) ? '' : e.storeId,
      inv: e.inv, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_ing380Num(st.engagedDay, 0, 100000, 0))),
    recs: recs, disposed: disposed, entries: entries,
  };
}
function _ing380Peek() {
  if (!_ing380HasState()) return null;
  try {
    var clean = _ing380Clean(GAME.state.cross.ingredient380);
    if (clean) GAME.state.cross.ingredient380 = clean;
    return clean;
  } catch (e) { return null; }
}
function _ing380Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ing380HasState()) GAME.state.cross.ingredient380 = _ing380Blank(_ing380Day());
  return _ing380Peek();
}
/* 读档后以存档为准：传存档里的 ingredient380，旧档传
 * undefined 删掉残留，不串档。 */
function ingredient380Restore(saved) {
  if (arguments.length === 0) return _ing380Peek();
  _ing380Msg = ''; _ing380Confirm = '';
  _ing380SelStore = ''; _ing380SelInv = ''; _ing380SelCat = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.ingredient380 =
      _ing380Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.ingredient380;
  }
  return _ing380Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 品类与存放按食材名称归类建档，认不出的明说待确认，
 * 不硬塞进某一类。 */
function _ing380Category(inv) {
  var n = String(inv || '');
  if (/冻|冰/.test(n)) return '冻品';
  /* v3.81：干货调味与蛋奶先认，鸡精/调味包、鸡蛋不被
   * 「鸡」字带进肉禽水产。 */
  if (/鸡精|调味|辣椒|花椒|酱|醋|香料|干货/.test(n)) return '干货调味';
  if (/鸡蛋|鸭蛋|蛋|奶|芝士|黄油/.test(n)) return '蛋奶';
  if (/肉|鸡|鸭|牛|羊|猪|鱼|虾|蟹|海鲜/.test(n)) return '肉禽水产';
  if (/青菜|蔬菜|瓜|茄|豆角|菌|菇|葱|姜|蒜/.test(n)) return '蔬菜';
  if (/米|面粉|面条|油|糖|盐/.test(n)) return '粮油';
  if (/干/.test(n)) return '干货调味';
  return '其他食材';
}
/* 单位统一：库存账记斤/枚/升就按斤/枚/升摆，账上没记
 * 单位才写份量，不把斤数叫成份量。 */
function _ing380Unit(row) {
  return (row && row.unit) ? String(row.unit) : '份量';
}
/* 有到期日的批次临期量之和：没到期日的批次不给临期量，
 * 免得一边说到期日算不了、一边摆出临期量。 */
function _ing380DatedAtRisk(row) {
  if (!row || !Array.isArray(row.batches)) return 0;
  return _ing380Round1(row.batches.reduce(function (n, b) {
    return n + ((b.expiryDay != null &&
      (b.status === 'near' || b.status === 'expired'))
      ? (+b.atRiskQty || 0) : 0);
  }, 0));
}
function _ing380Storage(inv) {
  var n = String(inv || '');
  if (/冻|冰/.test(n)) return '冷冻';
  if (/冷鲜|青菜|蔬菜|鸡蛋|鸭蛋|奶|肉|鱼|虾/.test(n)) return '冷藏';
  if (/米|面粉|油|辣椒（干）|花椒|调味|鸡精|干/.test(n)) return '常温';
  return '';
}
/* 程序化商品图样：按品类配色、取名称首字，不贴外部图。 */
var _ing380CatStyle = {
  '肉禽水产': ['#8A4B3A', '#C47A5A', '●'],
  '蔬菜': ['#3E6B4F', '#7FB069', '▲'],
  '蛋奶': ['#8A6D3B', '#E3C878', '◆'],
  '粮油': ['#7A5C2E', '#D8B26A', '■'],
  '干货调味': ['#7A3B2E', '#C25E4A', '✦'],
  '冻品': ['#33566B', '#7FB3C8', '❄'],
  '其他食材': ['#4A5568', '#9AA7B8', '●'],
};
function _ing380Icon(inv) {
  var cat = _ing380Category(inv);
  var style = _ing380CatStyle[cat] || _ing380CatStyle['其他食材'];
  return { cat: cat, from: style[0], to: style[1], mark: style[2],
    glyph: String(inv || '料').slice(0, 1) };
}
/* 行情价：先读城里行情账，读不到退回常价表并标明，
 * 都读不到返回暂缺，绝不编价格。 */
function _ing380Spot(inv, day) {
  try {
    if (typeof dishInvUnitPrice === 'function') {
      var p = +dishInvUnitPrice(inv, day);
      if (isFinite(p) && p > 0) {
        return { price: _ing380Round2(Math.min(100000, p)), src: '行情' };
      }
    }
  } catch (e) {}
  try {
    if (typeof SCMOPS_PRICE !== 'undefined' && SCMOPS_PRICE &&
        +SCMOPS_PRICE[inv] > 0) {
      return { price: _ing380Round2(Math.min(100000, +SCMOPS_PRICE[inv])),
        src: '常价' };
    }
  } catch (e) {}
  return { price: null, src: '' };
}
/* 保质天数与平日损耗率只认现行规矩表，表上没有暂缺。 */
function _ing380Shelf(inv) {
  try {
    if (typeof EXPIRY_OPS_PARAMS !== 'undefined' && EXPIRY_OPS_PARAMS &&
        EXPIRY_OPS_PARAMS.shelfDays &&
        +EXPIRY_OPS_PARAMS.shelfDays[inv] > 0) {
      return Math.round(+EXPIRY_OPS_PARAMS.shelfDays[inv]);
    }
  } catch (e) {}
  return null;
}
function _ing380Shrink(inv) {
  try {
    if (typeof SCMOPS_SHRINK !== 'undefined' && SCMOPS_SHRINK &&
        isFinite(+SCMOPS_SHRINK[inv]) && +SCMOPS_SHRINK[inv] >= 0) {
      return +SCMOPS_SHRINK[inv];
    }
  } catch (e) {}
  return null;
}
/* 库存账全部行：[食材名, 现有量, 日耗, 可供天数, 状态]，
 * 也认对象行。负数是坏账，不摆。只读原样，不改原账。 */
function _ing380StockRows() {
  var st = _ing380State();
  var items = st && _ing380IsObj(st.inventory) ? st.inventory.items : null;
  if (!Array.isArray(items)) return null;
  var out = [];
  var seen = Object.create(null);
  items.slice(0, 500).forEach(function (row) {
    var name = null, qty = null, daily = null, unit = '', status = '';
    if (Array.isArray(row)) {
      name = row[0];
      if (/^\s*-/.test(String(row[1] == null ? '' : row[1])) ||
          /^\s*-/.test(String(row[2] == null ? '' : row[2]))) return;
      var qm = String(row[1] == null ? '' : row[1]).match(/[\d,]+(?:\.\d+)?/);
      var dm = String(row[2] == null ? '' : row[2]).match(/[\d,]+(?:\.\d+)?/);
      if (qm) {
        qty = Math.min(_ing380Params.maxQty, +qm[0].replace(/,/g, ''));
        unit = String(row[1]).replace(/[\d,]+(?:\.\d+)?/, '').trim().slice(0, 12);
      }
      if (dm) daily = Math.min(100000, +dm[0].replace(/,/g, ''));
      status = String(row[4] || '').slice(0, 20);
    } else if (_ing380IsObj(row)) {
      name = row.name;
      qty = isFinite(+row.qty)
        ? Math.min(_ing380Params.maxQty, Math.max(0, +row.qty)) : null;
      daily = isFinite(+row.daily)
        ? Math.min(100000, Math.max(0, +row.daily)) : null;
      unit = String(row.unit || '').slice(0, 12);
      status = String(row.status || '').slice(0, 20);
    }
    name = String(name || '').slice(0, 40);
    if (!name || _ing380BadId(name) || seen[name]) return;
    seen[name] = true;
    out.push({ inv: name, qty: qty, dailyUse: daily > 0 ? daily : null,
      unit: unit, status: status, row: row });
  });
  return out;
}
function _ing380StockRow(inv) {
  var rows = _ing380StockRows();
  if (!rows) return null;
  var hit = null;
  rows.forEach(function (r) { if (r.inv === inv) hit = r; });
  return hit;
}
/* 在售菜配方：每味料几道菜用它、每轮用多少、今日卖出
 * 多少份菜带着它。菜单账不在场返回 null，明说暂缺。 */
function _ing380RecipeUse() {
  var st = _ing380State();
  var dishes = st && _ing380IsObj(st.dishes) ? st.dishes : null;
  if (!dishes || !Array.isArray(dishes.menu) ||
      !Array.isArray(dishes.library)) return null;
  var byId = Object.create(null);
  dishes.library.forEach(function (d) {
    if (_ing380IsObj(d) && d.id != null) byId[d.id] = d;
  });
  var agg = Object.create(null);
  var dishCount = 0;
  dishes.menu.slice(0, 1000).forEach(function (id) {
    var dish = byId[id];
    if (!dish || !Array.isArray(dish.recipe)) return;
    dishCount++;
    var sold = isFinite(+dish.soldToday) && +dish.soldToday >= 0
      ? Math.min(1000000, +dish.soldToday) : null;
    dish.recipe.forEach(function (r) {
      if (!_ing380IsObj(r) || !r.inv || !(+r.qty > 0)) return;
      var inv = String(r.inv).slice(0, 40);
      if (_ing380BadId(inv)) return;
      var a = agg[inv] || (agg[inv] = {
        inv: inv, perRoundQty: 0, dishes: [], soldDishes: 0,
        needToday: 0, soldKnown: true,
      });
      var q = Math.min(1000, +r.qty);
      a.perRoundQty = _ing380Round2(a.perRoundQty + q);
      a.dishes.push({ name: String(dish.name || '在售菜').slice(0, 40),
        qty: q, soldToday: sold });
      if (sold == null) a.soldKnown = false;
      else {
        a.soldDishes += sold;
        a.needToday = _ing380Round1(a.needToday + q * sold);
      }
    });
  });
  if (!dishCount) return { byInv: agg, dishCount: 0 };
  return { byInv: agg, dishCount: dishCount };
}
/* 供应商名册：窥视中央厨房已有账，不调会补种子的入口；
 * 账还没落键时读名册常表，读不到返回空、明说暂缺。 */
function _ing380Supplier(inv) {
  var roster = [];
  try {
    var st = _ing380State();
    var k = st && _ing380IsObj(st.kitchen) ? st.kitchen : null;
    if (k && Array.isArray(k.suppliers) && k.suppliers.length) {
      roster = k.suppliers;
    } else if (typeof KITCHEN_PARAMS !== 'undefined' && KITCHEN_PARAMS &&
        KITCHEN_PARAMS.supply && Array.isArray(KITCHEN_PARAMS.supply.roster)) {
      roster = KITCHEN_PARAMS.supply.roster;
    }
  } catch (e) {}
  var hit = null;
  roster.slice(0, 200).forEach(function (s) {
    if (!hit && _ing380IsObj(s) && s.inv === inv && s.name) hit = s;
  });
  if (!hit) return null;
  return {
    name: String(hit.name).slice(0, 40),
    cat: String(hit.cat || '').slice(0, 20),
    priceIdx: isFinite(+hit.priceIdx) ? +hit.priceIdx : null,
    onTime: isFinite(+hit.onTime) ? Math.round(+hit.onTime) : null,
    qualityScore: isFinite(+hit.qualityScore)
      ? Math.round(+hit.qualityScore) : null,
    termsDays: isFinite(+hit.termsDays) ? Math.round(+hit.termsDays) : null,
  };
}
/* 这家店下过、已到货的采购单批次（只窥视现账，不落键），
 * 另把这家店这味料的下单日子摆出来算采购周期。 */
function _ing380SupplyOrders(storeId, inv, today) {
  var st = _ing380State();
  var sup = st && _ing380IsObj(st.cross) && _ing380IsObj(st.cross.supply356)
    ? st.cross.supply356 : null;
  var orders = sup && Array.isArray(sup.orders) ? sup.orders.slice(0, 2000) : [];
  var batches = [], orderDays = [];
  orders.forEach(function (o) {
    if (!_ing380IsObj(o) || String(o.storeId) !== String(storeId) ||
        o.inv !== inv) return;
    var day = Math.round(+o.day);
    if (isFinite(day) && day >= 1 && day <= today) orderDays.push(day);
    var arrive = Math.round(+o.arriveDay);
    if (!isFinite(arrive) || arrive > today || !(+o.qty > 0)) return;
    arrive = Math.max(today - 3650, arrive);
    batches.push({
      id: 'sup|' + String(o.docNo || o.id || '').slice(0, 40),
      src: 'supply', docNo: String(o.docNo || '').slice(0, 40),
      supName: String(o.supName || '').slice(0, 40),
      inDay: arrive, qty: Math.min(_ing380Params.maxQty, +o.qty),
      unitPrice: _ing380Round2(_ing380Num(o.unitPrice, 0, 100000, 0)),
    });
  });
  batches.sort(function (a, b) { return a.inDay - b.inDay; });
  /* 采购单重号时批次号依次加尾巴分开：两单同号也不能
   * 串成一批处置，库存损耗那张卡照同一顺序认同一批。 */
  var seenBatch = Object.create(null);
  batches.forEach(function (b) {
    var n = (seenBatch[b.id] || 0) + 1;
    seenBatch[b.id] = n;
    if (n > 1) b.id = b.id + '#' + n;
  });
  orderDays.sort(function (a, b) { return a - b; });
  return { batches: batches, orderDays: orderDays };
}
/* 已处置量：本卡领走报损的、库存损耗那张卡报废过的，
 * 同一批货不在两处重复处置。只窥视原样，不替人家清洗。 */
function _ing380DisposedByBatch(st) {
  var map = Object.create(null);
  var put = function (k, q) {
    if (!k || String(k).indexOf('pool|') === 0) return;
    q = +q;
    if (isFinite(q) && q > 0) {
      map[k] = Math.max(map[k] || 0,
        Math.min(_ing380Params.maxQty, _ing380Round1(q)));
    }
  };
  /* 本卡已处置小账为准；旧档没有小账才照记录重建，单
   * 塞的假记录在小账在场时处置不了任何一批。 */
  if (st && _ing380IsObj(st.disposed)) {
    Object.keys(st.disposed).slice(0, 1000).forEach(function (k) {
      put(k, st.disposed[k]);
    });
  } else if (st && Array.isArray(st.entries)) {
    var sum = Object.create(null);
    st.entries.forEach(function (e) {
      if (e && e.batchId && e.batchId.indexOf('pool|') !== 0) {
        sum[e.batchId] = _ing380Round1((sum[e.batchId] || 0) + (+e.qty || 0));
      }
    });
    Object.keys(sum).forEach(function (k) { put(k, sum[k]); });
  }
  try {
    var state = _ing380State();
    var inv358 = state && _ing380IsObj(state.cross) &&
      _ing380IsObj(state.cross.inv358) ? state.cross.inv358 : null;
    if (inv358 && _ing380IsObj(inv358.scrapped)) {
      Object.keys(inv358.scrapped).slice(0, 1000).forEach(function (k) {
        put(k, inv358.scrapped[k]);
      });
    } else if (inv358 && Array.isArray(inv358.entries)) {
      var isum = Object.create(null);
      inv358.entries.forEach(function (e) {
        if (e && e.kind === 'scrap' && e.batchId &&
            e.batchId.indexOf('pool|') !== 0) {
          isum[e.batchId] =
            _ing380Round1((isum[e.batchId] || 0) + (+e.qty || 0));
        }
      });
      Object.keys(isum).forEach(function (k) { put(k, isum[k]); });
    }
  } catch (e) {}
  return map;
}
function _ing380WarnDays(shelf) {
  if (!shelf) return 0;
  return shelf <= 3 ? 1 : shelf <= 14 ? 3 : 7;
}
/* 批次摆法（先到期先出）：到期日从早到晚，过期批排最
 * 前但不可用；仓里未分批这批到期日暂缺，临期量照保质
 * 期内卖不完的那部分算，排在临期批之后、还新鲜的之前。
 * 每批按日耗推算轮到它用完是哪天，推算明说是估的。 */
function _ing380Batches(store, inv, stock, st, today) {
  var shelf = _ing380Shelf(inv);
  var daily = stock && stock.dailyUse > 0 ? stock.dailyUse : null;
  var spot = _ing380Spot(inv, today);
  var disposed = _ing380DisposedByBatch(st);
  var supply = _ing380SupplyOrders(store.id, inv, today);
  var raw = [];
  if (supply.batches.length) {
    supply.batches.forEach(function (b) { raw.push(b); });
  } else if (stock && stock.qty != null) {
    raw.push({
      id: 'pool|' + String(store.id) + '|' + inv, src: 'pool',
      docNo: '', supName: '', inDay: null,
      qty: Math.min(_ing380Params.maxQty, stock.qty),
      unitPrice: spot.price || 0,
    });
  }
  var rows = raw.map(function (b) {
    /* 仓里未分批这批的量就是仓里现有量，处置时已真扣
     * 过，这里再减已处置量就是同一批扣两遍。 */
    var gone = b.src === 'pool' ? 0 : (disposed[b.id] || 0);
    var remain = Math.max(0, _ing380Round1(b.qty - gone));
    var expiryDay = (b.inDay != null && shelf) ? b.inDay + shelf : null;
    return {
      id: b.id, src: b.src, docNo: b.docNo, supName: b.supName,
      inDay: b.inDay, qty: _ing380Round1(b.qty), disposedQty: gone,
      remainQty: remain, expiryDay: expiryDay,
      daysLeft: expiryDay != null ? expiryDay - today : null,
      unitPrice: b.unitPrice > 0 ? b.unitPrice : spot.price,
      shelfDays: shelf,
    };
  });
  rows.sort(function (a, b) {
    var rank = function (r) {
      if (r.remainQty <= 0) return 4;
      if (r.daysLeft != null && r.daysLeft < 0) return 0;
      if (r.daysLeft != null && shelf &&
          r.daysLeft <= _ing380WarnDays(shelf)) return 1;
      if (r.src === 'pool' && shelf && daily &&
          r.remainQty > daily * shelf) return 2;
      return 3;
    };
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    var ad = a.daysLeft == null ? 100000 : a.daysLeft;
    var bd = b.daysLeft == null ? 100000 : b.daysLeft;
    if (ad !== bd) return ad - bd;
    return (a.inDay || 0) - (b.inDay || 0);
  });
  var cumBefore = 0;
  return rows.map(function (b, idx) {
    var finishDay = (daily && b.remainQty > 0)
      ? today + Math.ceil((cumBefore + b.remainQty) / daily) : null;
    var atRisk = 0;
    if (b.remainQty > 0 && shelf) {
      if (b.src === 'pool') {
        atRisk = daily
          ? Math.max(0, _ing380Round1(b.remainQty - daily * shelf)) : 0;
      } else if (b.daysLeft != null && b.daysLeft < 0) {
        atRisk = b.remainQty;
      } else if (daily && finishDay != null && b.expiryDay != null &&
          finishDay > b.expiryDay) {
        atRisk = Math.min(b.remainQty,
          _ing380Round1((finishDay - b.expiryDay) * daily));
      } else if (!daily && b.daysLeft != null &&
          b.daysLeft <= _ing380WarnDays(shelf)) {
        atRisk = b.remainQty;
      }
    }
    atRisk = Math.min(b.remainQty, _ing380Round1(atRisk));
    var status, statusTxt;
    if (!shelf) {
      status = 'unknown';
      statusTxt = '? 保质期暂缺，临期先判不了';
    } else if (b.remainQty <= 0) {
      status = 'gone';
      statusTxt = '● 这批已经处置完';
    } else if (b.daysLeft != null && b.daysLeft < 0) {
      status = 'expired';
      statusTxt = '✕ 已过期 ' + (-b.daysLeft) + ' 天，不能上桌';
    } else if (atRisk > 0 || (b.daysLeft != null &&
        b.daysLeft <= _ing380WarnDays(shelf))) {
      status = 'near';
      statusTxt = b.daysLeft != null
        ? '▲ 临期，还剩 ' + b.daysLeft + ' 天到期'
        : '▲ 保质期内可能用不完，到期日暂缺';
    } else {
      status = 'ok';
      statusTxt = '● 还新鲜' + (b.daysLeft != null
        ? '，还剩 ' + b.daysLeft + ' 天' : '');
    }
    var out = {
      id: b.id, src: b.src, fefoOrder: idx + 1,
      fefoTxt: status === 'expired' ? '过期先处置'
        : idx === 0 ? '先出这批' : '第 ' + (idx + 1) + ' 批出',
      docNo: b.docNo, supName: b.supName,
      inDay: b.inDay,
      inTxt: b.inDay != null ? _ing380Date(b.inDay) : '入仓日子暂缺',
      shelfDays: shelf, expiryDay: b.expiryDay,
      expiryTxt: b.expiryDay != null ? _ing380Date(b.expiryDay)
        : (shelf ? '入仓日子暂缺，到期日算不了' : '保质期暂缺'),
      daysLeft: b.daysLeft,
      qty: b.qty, disposedQty: b.disposedQty, remainQty: b.remainQty,
      atRiskQty: atRisk, unitPrice: b.unitPrice,
      atRiskValueYuan: b.unitPrice > 0
        ? Math.round(atRisk * b.unitPrice) : null,
      finishTxt: finishDay != null ? _ing380Date(finishDay) : '',
      status: status, statusTxt: statusTxt,
      usable: (status === 'near' || status === 'ok') && b.remainQty > 0,
      canUseFirst: status === 'near' && atRisk > 0,
      canScrap: (status === 'near' || status === 'expired') && atRisk > 0,
    };
    /* 先到期先出的排队只累还能用的批次：过期批不能上
     * 桌，不占后厨的量，也不把后面批次的临期量抬高。 */
    if (!(b.daysLeft != null && b.daysLeft < 0)) {
      cumBefore = _ing380Round1(cumBefore + b.remainQty);
    }
    return out;
  });
}

/* 一味食材的完整档案：八类字段，读到多少摆多少，暂缺
 * 明说。库存账与配方账取并集，配方用到但仓里没登记的
 * 也建档、量明说暂缺。 */
function _ing380Row(store, inv, stock, recipe, st, today) {
  var spot = _ing380Spot(inv, today);
  var prev = spot.src === '行情' ? _ing380Spot(inv, today - 7)
    : { price: null, src: '' };
  var shelf = _ing380Shelf(inv);
  var shrink = _ing380Shrink(inv);
  var supplier = _ing380Supplier(inv);
  var supply = _ing380SupplyOrders(store.id, inv, today);
  var batches = _ing380Batches(store, inv, stock, st, today);
  var qty = stock ? stock.qty : null;
  var daily = stock && stock.dailyUse > 0 ? stock.dailyUse : null;
  var cover = (qty != null && daily)
    ? _ing380Round1(qty / daily) : null;
  var lowStock = (cover != null && cover < _ing380Params.lowCoverDays) ||
    !!(stock && /告急|偏低/.test(stock.status || ''));
  var nearBatches = batches.filter(function (b) {
    return b.status === 'near' || b.status === 'expired';
  });
  var cycleDays = null;
  if (supply.orderDays.length >= 2) {
    var gaps = [];
    for (var i = 1; i < supply.orderDays.length; i++) {
      gaps.push(supply.orderDays[i] - supply.orderDays[i - 1]);
    }
    cycleDays = _ing380Round1(
      gaps.reduce(function (n, g) { return n + g; }, 0) / gaps.length);
  }
  var lastOrderDay = supply.orderDays.length
    ? supply.orderDays[supply.orderDays.length - 1] : null;
  var dishNames = recipe ? recipe.dishes.map(function (d) { return d.name; }) : [];
  var row = {
    inv: inv, cat: _ing380Category(inv), icon: _ing380Icon(inv),
    stockQty: qty, dailyUse: daily, coverDays: cover,
    unit: stock && stock.unit ? stock.unit : '',
    stockStatus: stock ? stock.status : '',
    price: spot.price, priceSrc: spot.src,
    prevPrice: prev.price, prevDateTxt: _ing380Date(today - 7),
    valueYuan: (qty != null && spot.price > 0)
      ? Math.round(qty * spot.price) : null,
    shelfDays: shelf, shrinkRate: shrink,
    storage: _ing380Storage(inv),
    supplier: supplier, cycleDays: cycleDays,
    lastOrderTxt: lastOrderDay ? _ing380Date(lastOrderDay) : '',
    orderCount: supply.orderDays.length,
    recipe: recipe ? {
      dishes: recipe.dishes, dishCount: recipe.dishes.length,
      perRoundQty: recipe.perRoundQty,
      soldDishes: recipe.soldKnown ? recipe.soldDishes : null,
      needToday: recipe.soldKnown ? recipe.needToday : null,
    } : null,
    batches: batches, nearCount: nearBatches.length,
    expiredCount: batches.filter(function (b) {
      return b.status === 'expired';
    }).length,
    atRiskQty: _ing380Round1(nearBatches.reduce(function (n, b) {
      return n + b.atRiskQty;
    }, 0)),
    lowStock: lowStock,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (qty == null) row.missing.push('仓里现有量');
  if (!daily) row.missing.push('一天用多少');
  if (spot.price == null) row.missing.push('今日价格');
  if (!shelf) row.missing.push('保质天数');
  if (shrink == null) row.missing.push('平日损耗率');
  if (!supplier && !batches.some(function (b) { return b.supName; })) {
    row.missing.push('供应商');
  }
  /* 八类档案逐项摆，暂缺写在明处 */
  var supName = supplier ? supplier.name
    : (batches.filter(function (b) { return b.supName; })[0] || {}).supName || '';
  row.archive = [
    { key: 'basic', name: '基础', rows: [
      ['名称', inv],
      ['分类', row.cat],
      ['图样', '仓里牌子上的' + row.icon.mark + '字牌'],
      ['编码', '暂缺，建档编号还没编'],
    ] },
    { key: 'spec', name: '规格', rows: [
      ['品牌', '暂缺，现账没记品牌'],
      ['产地', '暂缺，现账没记产地'],
      ['包装', '暂缺，现账没记包装规格'],
      ['单位', row.unit || '份量（单位暂缺）'],
    ] },
    { key: 'purchase', name: '采购', rows: [
      ['今日价格', spot.price > 0
        ? _ing380Price(spot.price) + ' 一' + _ing380Unit(row) + '（' + spot.src + '价）'
        : '暂缺，今天没读到价，不编'],
      ['七天前价格', prev.price > 0
        ? _ing380Price(prev.price) + ' 一' + _ing380Unit(row) + '（' + row.prevDateTxt + '）'
        : '暂缺'],
      ['供应商', supName || '暂缺，名册上没这味料的供货家'],
      ['采购周期', cycleDays != null
        ? '这家店平均约 ' + cycleDays + ' 天下一单（下过 ' +
          row.orderCount + ' 单）'
        : '暂缺，这家店下单记录不够算周期'],
      ['上回下单', row.lastOrderTxt || '暂缺，这家店还没下过这味料的单'],
    ] },
    { key: 'storage', name: '储存', rows: [
      ['存放方式', row.storage
        ? row.storage + '存放（按食材品类记，仓管点货时再确认）'
        : '暂缺，存放方式待仓管确认'],
      ['仓里现有量', qty == null ? '暂缺，库存账上还没登记'
        : _ing380QtyTxt(qty) + ' ' + _ing380Unit(row) + '（全公司共用一仓）'],
      ['一天约用', daily ? _ing380QtyTxt(daily) + ' ' + _ing380Unit(row) : '暂缺'],
      ['能供几天', cover != null ? '约 ' + cover + ' 天' : '暂缺'],
    ] },
    { key: 'shelf', name: '保质', rows: [
      ['生产日期', '暂缺，现账只记到货日子'],
      ['保质期', shelf ? shelf + ' 天' : '暂缺，保质规矩表上没这味料'],
      ['最近到期', batches.length && batches[0].expiryDay != null
        ? batches[0].expiryTxt + '（按到货日加保质天数算）'
        : '暂缺，到期日算不了'],
      ['临期批次', row.nearCount
        ? row.nearCount + ' 批临期或过期' +
          (_ing380DatedAtRisk(row) > 0
            ? '，临期量约 ' + _ing380QtyTxt(_ing380DatedAtRisk(row)) +
              ' ' + _ing380Unit(row)
            : '，到期日暂缺，临期量先不摆')
        : '眼下没有临期批次'],
    ] },
    { key: 'quality', name: '质量', rows: [
      ['等级', '暂缺，现账没记等级'],
      ['品质', supplier && supplier.qualityScore != null
        ? '供货家品质分 ' + supplier.qualityScore + ' 分'
        : '暂缺'],
      ['准时', supplier && supplier.onTime != null
        ? '供货家准时率 ' + supplier.onTime + '%' : '暂缺'],
      ['检验', '暂缺，检验记录还没记进来'],
    ] },
    { key: 'safety', name: '食安', rows: [
      ['食安报告', '暂缺，报告还没记进来'],
      ['批次追溯', batches.some(function (b) { return b.docNo; })
        ? '按采购单号追：' + batches.filter(function (b) {
            return b.docNo;
          }).map(function (b) { return b.docNo; }).join('、')
        : '暂缺，仓里这批还没分批登记、没有单号可追'],
      ['过期处置', '过期批次不能上桌，只能报损登记后封存清运'],
    ] },
    { key: 'operation', name: '经营', rows: [
      ['单位成本', spot.price > 0
        ? _ing380Price(spot.price) + ' 一' + _ing380Unit(row) : '暂缺'],
      ['仓里货值', row.valueYuan != null
        ? _ing380Money(row.valueYuan) : '暂缺，量或价没凑齐'],
      ['平日损耗率', shrink != null
        ? '切配烹饪大约 ' + _ing380Round2(shrink * 100) + '%' : '暂缺'],
      ['使用范围', dishNames.length
        ? '在售 ' + dishNames.length + ' 道菜用它：' + dishNames.join('、')
        : '暂缺，在售菜配方里还没用上'],
      ['低库存', lowStock
        ? '▲ 快见底了' + (cover != null ? '，能供约 ' + cover + ' 天' : '')
        : '● 眼下够用'],
    ] },
  ];
  return row;
}
/* 近三十天这家店挂店号的食材出账：流水不在场返回 null，
 * 认不到返回零笔——只说没认到，不等于没花过。 */
function _ing380FoodPaid(storeId, today) {
  var st = _ing380State();
  var journal = st && _ing380IsObj(st.money) ? st.money.journal : null;
  if (!Array.isArray(journal)) return null;
  var count = 0, yuan = 0;
  journal.forEach(function (e) {
    if (!_ing380IsObj(e) || e.acct !== 'food') return;
    var biz = _ing380IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || String(biz.id) !== String(storeId)) return;
    var day = Math.round(_ing380Num(e.day, 0, 100000, 0));
    if (!(day > today - 30 && day <= today)) return;
    var amt = _ing380Num(e.amountC, -10000000000, 0, 0);
    if (!(amt < 0)) return;
    count++;
    yuan += Math.round(-amt / 100);
  });
  return { count: count, yuan: yuan };
}
/* 配方联动链逐环摆：订单→配方需求→批次扣减→实际成
 * 本→低库存预警→门店与集团财务。读不到明说暂缺。 */
function _ing380Chain(store, row, summary, today) {
  var steps = [];
  if (!row) return steps;
  var recipe = row.recipe;
  /* 一、订单 */
  var orderText, orderValue, orderKnown;
  if (!recipe) {
    orderText = '在售菜配方里还没用上' + row.inv +
      '，这味料眼下不跟着订单走；菜单上新菜用上它，这里就会摆出来。';
    orderValue = '暂缺'; orderKnown = false;
  } else if (recipe.soldDishes == null) {
    orderText = '在售 ' + recipe.dishCount + ' 道菜用' + row.inv +
      '，但今日卖出多少份还没记进来，订单这一环暂缺，不编单量。';
    orderValue = '暂缺'; orderKnown = false;
  } else {
    orderText = '今日卖出的菜里有 ' + recipe.soldDishes + ' 份带着' +
      row.inv + '（' + recipe.dishes.map(function (d) {
        return d.name + '卖了 ' + d.soldToday + ' 份';
      }).join('、') + '），订单先动这一环，跟着动配方需求。';
    orderValue = recipe.soldDishes + ' 份菜'; orderKnown = true;
  }
  steps.push({ key: 'order', label: '一、订单', known: orderKnown,
    value: orderValue, text: orderText });
  /* 二、配方需求 */
  var needText, needValue, needKnown;
  if (!recipe) {
    needText = '配方需求暂缺：没有在售菜用这味料，每份菜用多少无从算起。';
    needValue = '暂缺'; needKnown = false;
  } else {
    needText = '每道菜一份用多少摆在明处：' + recipe.dishes.map(function (d) {
      return d.name + '一份用 ' + d.qty + ' ' + _ing380Unit(row);
    }).join('、') + '；各做一份一共用 ' + recipe.perRoundQty + ' ' + _ing380Unit(row) +
      (recipe.needToday != null
        ? '，照今日卖出的份数算，今天这味料大约用掉 ' +
          _ing380QtyTxt(recipe.needToday) + ' ' + _ing380Unit(row)
        : '，今日用量暂缺') +
      (row.dailyUse
        ? '；库存账上记的一天约用 ' + _ing380QtyTxt(row.dailyUse) +
          ' ' + _ing380Unit(row) + '，两边对着看，差得多就该盘点核对。'
        : '；库存账上一天用多少暂缺。');
    needValue = '每轮 ' + recipe.perRoundQty + ' ' + _ing380Unit(row); needKnown = true;
  }
  steps.push({ key: 'recipe', label: '二、配方需求', known: needKnown,
    value: needValue, text: needText });
  /* 三、按批次扣减（先到期先出） */
  var usable = row.batches.filter(function (b) { return b.usable; });
  var expired = row.batches.filter(function (b) {
    return b.status === 'expired';
  });
  var batchText;
  if (!row.batches.length) {
    batchText = '批次暂缺：仓里这味料还没分批登记、这家店也没有已到货的采购单，' +
      '扣减先按仓里现有量走，不编批次号。';
  } else {
    batchText = '扣减按先到期先出：' + row.batches.map(function (b) {
      return b.fefoTxt + '（' + (b.docNo ? '采购单 ' + b.docNo
        : '仓里还没分批登记的这批') + '，还剩 ' +
        _ing380QtyTxt(b.remainQty) + ' ' + _ing380Unit(row) + '，' + b.statusTxt + '）';
    }).join('；') + '。' +
      (expired.length
        ? '过期那批不在扣减之列，不能上桌，只能报损登记。'
        : usable.length
          ? '下一份菜先扣' + (usable[0].docNo
              ? '采购单 ' + usable[0].docNo + ' 那批' : '仓里这批') + '。'
          : '眼下没有能用的批次，先补货再开火。');
  }
  steps.push({ key: 'batch', label: '三、按批次扣减', known: !!row.batches.length,
    value: row.batches.length ? row.batches.length + ' 批' : '暂缺',
    text: batchText });
  /* 四、实际成本 */
  var costText, costValue, costKnown;
  if (row.price == null) {
    costText = '今日价格暂缺，这味料的实际成本先算不了，不编价；' +
      '行情价记进来，采购价涨多少、成本涨多少就会摆在这里。';
    costValue = '暂缺'; costKnown = false;
  } else {
    var perRound = recipe ? _ing380Round2(recipe.perRoundQty * row.price) : null;
    costText = '今日' + row.priceSrc + '价 ' + _ing380Price(row.price) +
      ' 一' + _ing380Unit(row) +
      (row.prevPrice > 0
        ? '，七天前（' + row.prevDateTxt + '）是 ' +
          _ing380Price(row.prevPrice) + '，' +
          (row.price > row.prevPrice
            ? '涨了 ' + _ing380Round1((row.price - row.prevPrice) /
                row.prevPrice * 100) + '%'
            : row.price < row.prevPrice
              ? '跌了 ' + _ing380Round1((row.prevPrice - row.price) /
                  row.prevPrice * 100) + '%'
              : '没涨没跌')
        : '，七天前价格暂缺、涨跌先看不了') +
      (perRound != null
        ? '；在售菜各做一份，这味料的钱是 ' + _ing380Price(perRound) +
          (row.prevPrice > 0 && recipe
            ? '，七天前同样的菜是 ' +
              _ing380Price(_ing380Round2(recipe.perRoundQty * row.prevPrice)) +
              '，采购价一动，配方成本跟着动这一截'
            : '')
        : '') +
      (row.shrinkRate != null
        ? '；平日切配烹饪损耗大约 ' +
          _ing380Round2(row.shrinkRate * 100) + '%，损耗的那截也算进成本。'
        : '；平日损耗率暂缺。');
    costValue = _ing380Price(row.price) + ' 一' + _ing380Unit(row); costKnown = true;
  }
  steps.push({ key: 'cost', label: '四、实际成本', known: costKnown,
    value: costValue, text: costText });
  /* 五、低库存预警 */
  var lowText;
  if (row.stockQty == null) {
    lowText = '仓里现有量暂缺，低库存先判不了；货进仓登记了，这里就会提醒。';
  } else if (row.lowStock) {
    lowText = '▲ ' + row.inv + '快见底了：仓里还剩 ' +
      _ing380QtyTxt(row.stockQty) + ' ' + _ing380Unit(row) +
      (row.coverDays != null ? '，按日耗能供约 ' + row.coverDays + ' 天' : '') +
      '，再不补货，在售菜就要断这味料。补货走门店采购单那条路，这里只提醒。';
  } else {
    lowText = '● ' + row.inv + '眼下够用：仓里还剩 ' +
      _ing380QtyTxt(row.stockQty) + ' ' + _ing380Unit(row) +
      (row.coverDays != null ? '，按日耗能供约 ' + row.coverDays + ' 天' : '') +
      '，能供不到 ' + _ing380Params.lowCoverDays + ' 天时这里会亮起来。';
  }
  steps.push({ key: 'low', label: '五、低库存预警',
    known: row.stockQty != null,
    value: row.stockQty == null ? '暂缺'
      : row.lowStock ? '▲ 快见底' : '● 够用',
    text: lowText });
  /* 六、门店与集团财务 */
  var food = _ing380FoodPaid(store.id, today);
  var profit = null;
  try {
    if (typeof cost354StoreView === 'function') {
      var pv = cost354StoreView(store.id);
      if (pv && pv.known && pv.profitC != null) {
        profit = { ymTxt: String(pv.ymTxt || ''),
          profitYuan: Math.round(pv.profitC / 100) };
      }
    }
  } catch (e) {}
  var finText = '仓里全部食材货值' +
    (summary.totalValueYuan != null
      ? '约 ' + _ing380Money(summary.totalValueYuan) +
        (summary.valueMissingCount
          ? '（另有 ' + summary.valueMissingCount +
            ' 味量或价暂缺、没算进去）' : '')
      : '暂缺，量或价没凑齐') +
    '，这味料占 ' + (row.valueYuan != null
      ? _ing380Money(row.valueYuan) : '暂缺') + '。' +
    (food == null
      ? '公司流水不在场，这家店近三十天食材花费暂缺。'
      : food.count
        ? '近三十天流水里认到挂这家店号的食材出账 ' + food.count +
          ' 笔共 ' + _ing380Money(food.yuan) + '。'
        : '近三十天流水里没认到挂这家店号的食材出账，没认到不等于没花过。') +
    (profit
      ? profit.ymTxt + '这家店经营利润 ' + _ing380Money(profit.profitYuan) + '。'
      : '本月利润拆解暂缺。') +
    '食材的钱采购时已经付清、卖菜的食材钱日结已有出口，' +
    '优先领料与报损登记只扣仓、记台账，不再扣现金，同一批货不付两次钱。';
  steps.push({ key: 'finance', label: '六、门店与集团财务',
    known: summary.totalValueYuan != null || !!food,
    value: summary.totalValueYuan != null
      ? '仓里货值 ' + _ing380Money(summary.totalValueYuan) : '暂缺',
    text: finText });
  return steps;
}
/* ---------- 回看：办时读数对眼下同一味料 ---------- */
function _ing380EntryView(e, rowByInv, today) {
  var row = rowByInv[e.inv] || null;
  var dueDay = e.day + _ing380Params.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('仓里量', _ing380QtyTxt(e.stockBefore) + ' ' + _ing380Unit(row),
      row && row.stockQty != null ? _ing380QtyTxt(row.stockQty) + ' ' + _ing380Unit(row) : null),
    cmp('临期量', _ing380QtyTxt(e.atRiskBefore) + ' ' + _ing380Unit(row),
      row ? _ing380QtyTxt(row.atRiskQty) + ' ' + _ing380Unit(row) : null),
    cmp('能供', e.coverBefore == null ? null : e.coverBefore + ' 天',
      row && row.coverDays != null ? row.coverDays + ' 天' : null),
  ].filter(Boolean);
  var text = _ing380Date(e.day) + '给' + e.storeName + '的' + e.inv +
    e.kindName + ' ' + _ing380QtyTxt(e.qty) + ' ' + _ing380Unit(row) + '（单号 ' + e.docNo +
    '，货值 ' + _ing380Money(e.valueYuan) + '）；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满七天，变化只对照，不都算到这一笔头上。'
      : '。还没满七天，' + _ing380Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName, inv: e.inv,
    qty: e.qty, valueYuan: e.valueYuan,
    stockBefore: e.stockBefore, stockNow: row ? row.stockQty : null,
    atRiskBefore: e.atRiskBefore, atRiskNow: row ? row.atRiskQty : null,
    coverBefore: e.coverBefore, coverNow: row ? row.coverDays : null,
    day: e.day, dateTxt: _ing380Date(e.day),
    dueTxt: _ing380Date(dueDay), due: today >= dueDay, text: text,
  };
}
function _ing380Review(st, rowByInv, today) {
  var P = _ing380Params;
  var history = st ? st.entries.map(function (e) {
    return _ing380EntryView(e, rowByInv, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return {
      count: rows.length,
      qty: _ing380Round1(rows.reduce(function (n, e) { return n + e.qty; }, 0)),
      valueYuan: rows.reduce(function (n, e) { return n + e.valueYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近七天亲手办过' + recent.count + '回，货值 ' +
      _ing380Money(recent.valueYuan) + '；再往前七天办过' +
      earlier.count + '回、货值 ' + _ing380Money(earlier.valueYuan) +
      '。每回办时仓里量、临期量、能供几天，眼下各是多少，都在下面对照。'
    : '近七天还没亲手给哪味临期食材优先领料或报损登记' +
      (earlier.count
        ? '；再往前七天办过' + earlier.count + '回、货值 ' +
          _ing380Money(earlier.valueYuan) + '。'
        : '；哪批临期了，就亲手办一回，七天后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* 干预一回的账：领多少或报损多少、货值多少、能不能办、
 * 为什么不能，都在这里说清。 */
function _ing380Step(store, row, batch, kind, today, coolLastDay) {
  var qty = 0;
  if (batch && batch.atRiskQty > 0) {
    qty = batch.atRiskQty;
    if (kind === 'usefirst' && row && row.dailyUse > 0) {
      qty = Math.min(qty, row.dailyUse); /* 一次先领一天的量 */
    }
    if (row && row.stockQty != null) qty = Math.min(qty, row.stockQty);
    qty = _ing380Round1(qty);
  }
  var unit = batch && batch.unitPrice > 0 ? batch.unitPrice : 0;
  var why = '';
  if (!store) why = '没认出这是哪家店';
  else if (!_ing380Open(store)) {
    why = '这家店眼下没在营业（' + String(store.status || '') +
      '），食材的事等开起来再办';
  } else if (!row) why = '没认出这是哪味食材';
  else if (!batch) why = '没认出这是哪一批货，这批可能已经处置完或还没到货';
  else if (!row.shelfDays) {
    why = row.inv + '保质多少天暂缺，临期判不了，这批先不能办';
  } else if (row.stockQty == null) {
    why = row.inv + '在库存账上还没登记，仓里现有量暂缺，先不办';
  } else if (kind === 'usefirst' && batch.status === 'expired') {
    why = '这批' + row.inv + '已经过期，不能领料上桌，只能报损登记';
  } else if (kind === 'usefirst' && !batch.canUseFirst) {
    why = '这批' + row.inv + batch.statusTxt +
      '，还不到优先领料的时候，先按先到期先出用着';
  } else if (kind === 'scrap' && !batch.canScrap) {
    why = '这批' + row.inv + batch.statusTxt +
      '，还不到报损的时候，先按先到期先出用掉';
  } else if (!(qty > 0)) {
    why = '仓里这味料已经扣完，没有可领可报损的量';
  } else if ((coolLastDay == null ? row.lastDay : coolLastDay) &&
      (coolLastDay == null ? row.lastDay : coolLastDay) +
        _ing380Params.coolDays > today) {
    var lastDay = coolLastDay == null ? row.lastDay : coolLastDay;
    why = '上回' + _ing380Date(lastDay) +
      (batch.src === 'pool'
        ? '刚给这味料办过，仓里是全公司共用一仓，'
        : '刚给这家店这味料办过，') +
      _ing380Date(lastDay + _ing380Params.coolDays) + '之后再办下一回';
  }
  return {
    kind: kind, kindName: _ing380KindNames[kind],
    batchId: batch ? batch.id : '',
    qty: qty, unitPrice: unit,
    valueYuan: unit > 0 ? Math.round(qty * unit) : 0,
    can: !why, why: why || '现在就可以办',
  };
}

/* ---------- 只读现状 ---------- */
function ingredient380View(storeId, invName) {
  var P = _ing380Params;
  var today = _ing380Day();
  var st = _ing380Peek();
  var stores = _ing380Stores();
  var wantStore = storeId != null && storeId !== ''
    ? String(storeId) : _ing380SelStore;
  var store = wantStore ? _ing380StoreById(wantStore) : null;
  if (!store) {
    store = stores.filter(function (s) { return _ing380Open(s); })[0] ||
      stores[0] || null;
  }
  var base = {
    known: false, day: today, dateTxt: _ing380Date(today),
    store: null, stores: stores.slice(0, P.topStores).map(function (s) {
      return { id: String(s.id), name: String(s.name || '门店').slice(0, 60),
        open: _ing380Open(s) };
    }),
    summary: null, categories: [], rows: [], selInv: '', sel: null,
    chain: [], steps: null, history: [], review: null,
    missing: [], text: '',
  };
  if (!store) {
    base.text = '门店名单还没对上，哪家店的食材档案这里先看不了，不编品种和货值。';
    base.missing.push(base.text);
    base.review = _ing380Review(st, Object.create(null), today);
    base.history = base.review.history;
    return base;
  }
  base.store = { id: String(store.id),
    name: String(store.name || '门店').slice(0, 60),
    city: String(store.city || '').slice(0, 20),
    kind: String(store.kind || '').slice(0, 20),
    mgr: String(store.mgr || '').trim().slice(0, 24),
    open: _ing380Open(store),
    status: String(store.status || '营业中').slice(0, 20) };
  var stockRows = _ing380StockRows();
  var recipeUse = _ing380RecipeUse();
  var stockByInv = Object.create(null);
  (stockRows || []).forEach(function (r) { stockByInv[r.inv] = r; });
  var invNames = Object.create(null);
  (stockRows || []).forEach(function (r) { invNames[r.inv] = true; });
  if (recipeUse) {
    Object.keys(recipeUse.byInv).forEach(function (k) { invNames[k] = true; });
  }
  var rows = Object.keys(invNames).map(function (inv) {
    return _ing380Row(store, inv, stockByInv[inv] || null,
      recipeUse ? recipeUse.byInv[inv] || null : null, st, today);
  });
  rows.forEach(function (r) {
    var rec = st && st.recs ? st.recs[base.store.id + '|' + r.inv] : null;
    var poolRec = st && st.recs ? st.recs['pool|' + r.inv] : null;
    r.helpCount = (rec ? rec.count : 0) + (poolRec ? poolRec.count : 0);
    r.lastDay = Math.max(rec ? rec.lastDay : 0,
      poolRec ? poolRec.lastDay : 0);
    r.lastTxt = r.lastDay ? _ing380Date(r.lastDay) : '';
    r.nextDay = r.lastDay ? r.lastDay + P.coolDays : 0;
    r.nextTxt = r.nextDay > today ? _ing380Date(r.nextDay) : '';
  });
  rows.sort(function (a, b) {
    if (a.expiredCount !== b.expiredCount) return b.expiredCount - a.expiredCount;
    if (a.nearCount !== b.nearCount) return b.nearCount - a.nearCount;
    if (a.lowStock !== b.lowStock) return a.lowStock ? -1 : 1;
    return (b.valueYuan || 0) - (a.valueYuan || 0);
  });
  var summary = {
    varietyCount: rows.length,
    totalValueYuan: rows.some(function (r) { return r.valueYuan != null; })
      ? rows.reduce(function (n, r) { return n + (r.valueYuan || 0); }, 0)
      : null,
    valueMissingCount: rows.filter(function (r) {
      return r.valueYuan == null;
    }).length,
    lowCount: rows.filter(function (r) { return r.lowStock; }).length,
    nearInvCount: rows.filter(function (r) { return r.nearCount > 0; }).length,
    nearBatchCount: rows.reduce(function (n, r) { return n + r.nearCount; }, 0),
    expiredBatchCount: rows.reduce(function (n, r) {
      return n + r.expiredCount;
    }, 0),
  };
  base.summary = summary;
  var catSeen = Object.create(null);
  rows.forEach(function (r) {
    if (!catSeen[r.cat]) {
      catSeen[r.cat] = true;
      base.categories.push(r.cat);
    }
  });
  var wantInv = invName != null && invName !== ''
    ? String(invName) : _ing380SelInv;
  var sel = null;
  rows.forEach(function (r) { if (r.inv === wantInv) sel = r; });
  if (!sel) sel = rows[0] || null;
  base.rows = rows.slice(0, P.topCards);
  base.allRows = rows;
  base.sel = sel;
  base.selInv = sel ? sel.inv : '';
  base.known = rows.length > 0;
  if (stockRows == null) {
    base.missing.push('库存账还没对上，仓里现有量暂缺；货进仓登记了，这里就会列出来。');
  }
  if (!recipeUse || !recipeUse.dishCount) {
    base.missing.push('在售菜单和配方还没对上，每味料几道菜用它暂缺；菜单定下来这里就会列出来。');
  }
  if (sel && sel.missing.length) {
    base.missing.push(sel.inv + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  base.chain = sel ? _ing380Chain(store, sel, summary, today) : [];
  if (sel) {
    var firstUse = sel.batches.filter(function (b) {
      return b.canUseFirst;
    })[0] || sel.batches[0] || null;
    var firstScrap = sel.batches.filter(function (b) {
      return b.canScrap;
    })[0] || sel.batches[0] || null;
    base.steps = {
      usefirst: _ing380Step(store, sel, firstUse, 'usefirst', today,
        _ing380CoolLast(st, store.id, sel.inv, firstUse)),
      scrap: _ing380Step(store, sel, firstScrap, 'scrap', today,
        _ing380CoolLast(st, store.id, sel.inv, firstScrap)),
    };
  }
  var rowByInv = Object.create(null);
  rows.forEach(function (r) { rowByInv[r.inv] = r; });
  base.review = _ing380Review(st, rowByInv, today);
  base.history = base.review.history;
  if (!rows.length) {
    base.text = base.store.name +
      '的食材档案先看不了：库存账与在售菜配方都暂缺，不编品种和货值。';
  } else {
    base.text = '仓里一共 ' + summary.varietyCount + ' 个品种' +
      (summary.totalValueYuan != null
        ? '，货值约 ' + _ing380Money(summary.totalValueYuan) : '，货值暂缺') +
      '；低库存 ' + summary.lowCount + ' 味，临期或过期 ' +
      summary.nearBatchCount + ' 批' +
      (summary.expiredBatchCount
        ? '（其中已过期 ' + summary.expiredBatchCount + ' 批，不能上桌）' : '') +
      '。眼下看的是' + base.store.name + '的' + sel.inv +
      (sel.stockQty != null
        ? '，仓里还剩 ' + _ing380QtyTxt(sel.stockQty) + ' ' + _ing380Unit(sel) : '，仓里量暂缺') +
      (sel.coverDays != null ? '，能供约 ' + sel.coverDays + ' 天' : '') +
      '。仓里是全公司共用一仓，批次按这家店的采购单摆。';
  }
  return base;
}

/* ---------- 仓里现有量真扣一处出口 ---------- */
/* 优先领料与报损登记只经这里扣仓：库存账那一行真扣，
 * 菜品那边同步的那份一并扣，同一批货只扣一遍。付不出
 * 去整笔不动。现金一分不动，防双计见文件头。 */
function _ing380DeductStock(inv, qty) {
  var stock = _ing380StockRow(inv);
  if (!stock || stock.qty == null || !(qty > 0) || qty > stock.qty + 0.05) {
    return false;
  }
  var next = Math.max(0, _ing380Round1(stock.qty - qty));
  if (Array.isArray(stock.row)) {
    stock.row[1] = _ing380QtyTxt(next) + (stock.unit ? ' ' + stock.unit : '');
    if (stock.dailyUse > 0 && typeof stock.row[3] === 'number') {
      stock.row[3] = Math.max(0.1, Math.round(next / stock.dailyUse * 10) / 10);
      if (stock.row[4] !== '补货在途') {
        stock.row[4] = stock.row[3] < 2.0 ? '告急'
          : stock.row[3] < 4.0 ? '偏低' : '正常';
      }
    }
  } else if (_ing380IsObj(stock.row)) {
    stock.row.qty = next;
  } else return false;
  try {
    if (typeof DISH_READY !== 'undefined' && DISH_READY &&
        typeof dishState === 'function') {
      var ds = dishState();
      if (ds && ds.stock && ds.stock[inv] && isFinite(+ds.stock[inv].qty)) {
        /* 菜品那边同步的那份只减这一回的量，不拿库存账的
         * 数覆写：两边原本对不齐时，覆写会凭空添货或扣货。 */
        ds.stock[inv].qty = Math.max(0,
          _ing380Round1(+ds.stock[inv].qty - qty));
      }
    }
  } catch (e) {}
  return true;
}

/* ---------- 亲手干预：优先领料 / 报损登记（两步确认） ---------- */
function ingredient380Help(storeId, invName, kindName, batchId, confirmed) {
  var kind = _ing380KindId(kindName);
  if (!kind) {
    return _ing380Reject('kind',
      '没认出办哪一件，先选临期优先领料还是报损登记再办，仓里和账上一分没动。');
  }
  var store = _ing380StoreById(storeId);
  if (!store) {
    return _ing380Reject('store',
      '没认出这是哪家店，先选一家店再办，仓里和账上一分没动。');
  }
  var inv = String(invName || '');
  var today = _ing380Day();
  var view = ingredient380View(store.id, inv);
  var row = null;
  (view.allRows || []).forEach(function (r) { if (r.inv === inv) row = r; });
  if (!row) {
    return _ing380Reject('inv',
      '库存账与在售菜配方里都没认出「' + inv +
      '」，先从商品卡里选一味，仓里和账上一分没动。',
      { storeId: String(store.id), kind: kind });
  }
  var batch = null;
  row.batches.forEach(function (b) {
    if (b.id === String(batchId || '')) batch = b;
  });
  var step = _ing380Step(store, row, batch, kind, today,
    _ing380CoolLast(_ing380Peek(), store.id, inv, batch));
  if (!step.can) {
    return _ing380Reject('help',
      row.inv + '这一回先办不了：' + step.why + '，仓里和账上一分没动。',
      { storeId: String(store.id), inv: inv, kind: kind,
        batchId: batch ? batch.id : '', qty: step.qty,
        valueYuan: step.valueYuan });
  }
  var batchTxt = batch.src === 'pool'
    ? '仓里还没分批登记的这批'
    : '采购单 ' + batch.docNo + ' 到货的这批（' + batch.inTxt + '进仓）';
  if (confirmed !== true) {
    _ing380Confirm = kind + ':' + store.id + ':' + inv + ':' + batch.id;
    _ing380SelStore = String(store.id);
    _ing380SelInv = inv;
    return _ing380Reject('confirm',
      '真要给' + view.store.name + '的' + inv + step.kindName + '吗？' +
      batchTxt + '，' + batch.statusTxt + '，到期 ' + batch.expiryTxt +
      '。这一回' + (kind === 'usefirst'
        ? '先领 ' + _ing380QtyTxt(step.qty) +
          ' ' + _ing380Unit(row) + '到后厨先用（一次先领一天的量）'
        : '报损登记 ' + _ing380QtyTxt(step.qty) +
          ' ' + _ing380Unit(row) + '，封存清运、不上桌') +
      (step.unitPrice > 0
        ? '，按 ' + _ing380Price(step.unitPrice) + ' 一' + _ing380Unit(row) + '算货值 ' +
          _ing380Money(step.valueYuan)
        : '，今天没读到价，货值暂缺、量照样真扣') +
      '。仓里现有量真扣这一截，食材的钱采购时已经付清，' +
      '现金一分不动、只记台账凭证，同一批货不付两次钱；' +
      '不改售价、不改配方。七天后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: String(store.id), inv: inv,
        kind: kind, batchId: batch.id, qty: step.qty,
        unitPrice: step.unitPrice, valueYuan: step.valueYuan });
  }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ing380HasState();
  var st = _ing380Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.ingredient380; } catch (e) {}
    }
  };
  if (!st) {
    return _ing380Reject('state',
      '眼下记不下这一笔，过会儿再试，仓里和账上一分没动。');
  }
  /* 动手前再对一遍批次与量，对不上整笔不动 */
  var fresh = ingredient380View(store.id, inv);
  var freshRow = null;
  (fresh.allRows || []).forEach(function (r) {
    if (r.inv === inv) freshRow = r;
  });
  var freshBatch = null;
  if (freshRow) {
    freshRow.batches.forEach(function (b) {
      if (b.id === batch.id) freshBatch = b;
    });
  }
  var freshStep = freshRow
    ? _ing380Step(store, freshRow, freshBatch, kind, today,
        _ing380CoolLast(_ing380Peek(), store.id, inv, freshBatch)) : null;
  if (!freshRow || !freshBatch || !freshStep || !freshStep.can ||
      freshStep.qty !== step.qty ||
      freshStep.unitPrice !== step.unitPrice ||
      freshBatch.atRiskQty !== batch.atRiskQty) {
    undoKey();
    return _ing380Reject('help',
      inv + '眼下的账和刚才对不上，先不办，仓里和账上一分没动。',
      { storeId: String(store.id), inv: inv, kind: kind });
  }
  row = freshRow;
  batch = freshBatch;
  step = freshStep;
  batchTxt = batch.src === 'pool'
    ? '仓里还没分批登记的这批'
    : '采购单 ' + batch.docNo + ' 到货的这批（' + batch.inTxt + '进仓）';
  if (!_ing380DeductStock(inv, step.qty)) {
    undoKey();
    return _ing380Reject('settle',
      '仓里现有量没能扣下来，这一回没办成，仓里和账上一分没动，稍后再试。',
      { storeId: String(store.id), inv: inv, kind: kind });
  }
  st = _ing380Peek() || st;
  var seq = _ing380NextSeq(st);
  var docNo = 'IG-' + _ing380Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = view.store.name + '的' + inv + step.kindName + '：' +
    batchTxt + '，' + batch.statusTxt + '，保质 ' + row.shelfDays +
    ' 天、到期 ' + batch.expiryTxt + '，' +
    (kind === 'usefirst' ? '优先领料 ' : '报损登记 ') +
    _ing380QtyTxt(step.qty) + ' ' + _ing380Unit(row) +
    (step.unitPrice > 0
      ? '，按 ' + _ing380Price(step.unitPrice) + ' 一' + _ing380Unit(row) + '算货值 ' +
        _ing380Money(step.valueYuan)
      : '，今天没读到价，货值暂缺') +
    '。仓里现有量真扣，食材的钱采购时已经付清，只记台账凭证，现金一分不动。';
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  if (!_ing380IsObj(st.disposed)) st.disposed = {};
  var disposedKey = _ing380DisposedKey(batch.id, inv);
  st.disposed[disposedKey] = Math.min(_ing380Params.maxQty,
    _ing380Round1((+st.disposed[disposedKey] || 0) + step.qty));
  st.entries.unshift({
    id: 'ingredient380-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: String(store.id), storeName: view.store.name,
    inv: inv, batchId: batch.id, batchTxt: batchTxt,
    qty: step.qty, unitPrice: step.unitPrice, valueYuan: step.valueYuan,
    atRiskBefore: batch.atRiskQty, stockBefore: row.stockQty,
    coverBefore: row.coverDays,
    expiryDayBefore: batch.expiryDay, daysLeftBefore: batch.daysLeft,
    day: today, basis: basis, seqNo: seq,
  });
  _ing380Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _ing380Confirm = '';
  _ing380SelStore = String(store.id);
  _ing380SelInv = inv;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('供应链中心', '仓管老周',
        view.store.name + '把' + batchTxt + inv + step.kindName + ' ' +
        _ing380QtyTxt(step.qty) + ' ' + _ing380Unit(row) +
        (step.valueYuan > 0 ? '，货值 ' + _ing380Money(step.valueYuan) : '') +
        '（单号 ' + docNo + '），仓里现有量已经真扣，现金一分没动。',
        '经营');
    }
  } catch (e) {}
  _ing380Msg = '✓ ' + _ing380Date(today) + '，' + view.store.name + '的' +
    inv + step.kindName + ' ' + _ing380QtyTxt(step.qty) + ' ' + _ing380Unit(row) + '（单号 ' +
    docNo + (step.valueYuan > 0
      ? '，货值 ' + _ing380Money(step.valueYuan) : '，货值暂缺') +
    '）；仓里现有量已经真扣，现金一分没动，' +
    _ing380Date(today + _ing380Params.coolDays) +
    '回看当时与眼下对照。同一家店同一味料隔七天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: String(store.id), storeName: view.store.name, inv: inv,
    batchId: batch.id, qty: step.qty, unitPrice: step.unitPrice,
    valueYuan: step.valueYuan, atRiskBefore: batch.atRiskQty,
    stockBefore: row.stockQty, coverBefore: row.coverDays,
    dateTxt: _ing380Date(today), basis: basis, msg: _ing380Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function ingredient380Act(act, arg, confirmed) {
  var kind = _ing380KindId(act);
  if (kind && arg && typeof arg === 'object') {
    return ingredient380Help(arg.storeId, arg.inv, kind, arg.batchId,
      confirmed === true);
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，食材档案慢慢看。' };
}

/* ---------- 卡片：门店食材档案（只看不落键） ---------- */
function _ing380BtnStyle(disabled, active) {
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
function _ing380HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ing380SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ing380RowHtml(label, amountTxt, note, danger) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ing380Esc(label) +
    (note ? ' <span style="' + _ing380SubStyle() + '">' +
      _ing380Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:' +
    (danger ? '#F1948A' : '#E8C87E') + '">' +
    _ing380Esc(amountTxt) + '</span></div>';
}
function _ing380IconHtml(row, big) {
  var size = big ? 56 : 44;
  return '<span aria-hidden="true" style="box-sizing:border-box;' +
    'display:inline-flex;flex-direction:column;align-items:center;' +
    'justify-content:center;width:' + size + 'px;height:' + size + 'px;' +
    'min-width:' + size + 'px;border-radius:12px;' +
    'border:1px solid rgba(216,178,106,.55);color:#FFF8E7;' +
    'background:linear-gradient(150deg,' + row.icon.from + ',' +
    row.icon.to + ')"><span style="font-size:' + (big ? 22 : 18) +
    'px;font-weight:800;line-height:1">' + _ing380Esc(row.icon.glyph) +
    '</span><span style="font-size:11px;line-height:1.2">' +
    _ing380Esc(row.icon.mark) + '</span></span>';
}
function ingredient380CardHTML() {
  var view = ingredient380View();
  var enc = function (v) { return _ing380Esc(encodeURIComponent(String(v))); };
  var html = '<div class="ingredient380-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ing380SubStyle() + '">' +
    '仓管老周把每味食材的档案摆开看：多少品种、货值多少、哪味快见底、' +
    '哪批临期，点开一味看八类档案与批次，先到期先出、过期不能上桌；' +
    '临期那批亲手优先领料、或报损登记。仓里是全公司共用一仓，' +
    '批次按选中这家店的采购单摆。' +
    '</div>';
  if (_ing380Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ing380Esc(_ing380Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ing380Esc(view.text) + '</div>';
  /* 选店 */
  html += '<div style="' + _ing380HeadStyle() + '">◆ 选一家店看</div>';
  if (!view.stores.length) {
    html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，选店先空着，不编哪家店。</div>';
  }
  html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
  view.stores.forEach(function (s) {
    var active = !!(view.store && s.id === view.store.id);
    html += '<button type="button" data-ing380-act="selStore|' + enc(s.id) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ing380BtnStyle(false, active) + '">' +
      (active ? '● ' : '◆ ') + _ing380Esc(s.name) +
      (s.open ? '' : '（没在营业）') + '</button>';
  });
  html += '</div>';
  if (!view.summary || !view.rows.length) {
    view.missing.forEach(function (m) {
      html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
        _ing380Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  /* 汇总一层 */
  var sum = view.summary;
  html += '<div style="' + _ing380HeadStyle() + '">☰ 仓里汇总</div>';
  html += '<div style="display:flex;flex-wrap:wrap;gap:8px;min-width:0">';
  [['品种数', sum.varietyCount + ' 个品种'],
   ['总价值', sum.totalValueYuan != null
     ? _ing380Money(sum.totalValueYuan) : '暂缺'],
   ['低库存', sum.lowCount + ' 味快见底'],
   ['临期', sum.nearBatchCount + ' 批临期或过期'],
  ].forEach(function (tile) {
    html += '<div style="box-sizing:border-box;flex:1 1 130px;min-width:0;' +
      'padding:8px;border-radius:12px;' +
      'border:1px solid rgba(216,178,106,.35);' +
      'background:rgba(216,178,106,.08)">' +
      '<div style="' + _ing380SubStyle() + '">' + _ing380Esc(tile[0]) +
      '</div><div style="font-weight:800;overflow-wrap:anywhere">' +
      _ing380Esc(tile[1]) + '</div></div>';
  });
  html += '</div>';
  if (sum.valueMissingCount) {
    html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
      '另有 ' + sum.valueMissingCount + ' 味量或价暂缺，货值没算进去，不编价。</div>';
  }
  /* 品类一层 */
  html += '<div style="' + _ing380HeadStyle() + '">▲ 按品类翻商品卡</div>';
  html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
  html += '<button type="button" data-ing380-act="selCat|" ' +
    'aria-pressed="' + (_ing380SelCat ? 'false' : 'true') + '" style="' +
    _ing380BtnStyle(false, !_ing380SelCat) + '">● 全部品类</button>';
  view.categories.forEach(function (cat) {
    var active = _ing380SelCat === cat;
    html += '<button type="button" data-ing380-act="selCat|' + enc(cat) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ing380BtnStyle(false, active) + '">' +
      (active ? '● ' : '◆ ') + _ing380Esc(cat) + '</button>';
  });
  html += '</div>';
  /* 商品卡一层 */
  var shown = view.rows.filter(function (r) {
    return !_ing380SelCat || r.cat === _ing380SelCat;
  });
  if (!shown.length) {
    html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
      '这个品类眼下没有食材，换个品类看看。</div>';
  }
  html += '<div style="display:flex;flex-wrap:wrap;gap:8px;min-width:0">';
  shown.forEach(function (r) {
    var active = r.inv === view.selInv;
    html += '<div style="box-sizing:border-box;flex:1 1 220px;min-width:0;' +
      'padding:8px;border-radius:12px;border:1px solid ' +
      (active ? 'rgba(232,200,126,.9)' : 'rgba(216,178,106,.35)') +
      ';background:rgba(255,248,231,.05)">';
    html += '<div style="display:flex;flex-wrap:wrap;gap:8px;min-width:0;' +
      'align-items:center">' + _ing380IconHtml(r, false) +
      '<span style="flex:1 1 120px;min-width:0;overflow-wrap:anywhere">' +
      '<strong>' + _ing380Esc(r.inv) + '</strong><br>' +
      '<span style="' + _ing380SubStyle() + '">' + _ing380Esc(r.cat) +
      (r.storage ? ' · ' + _ing380Esc(r.storage) + '存放' : ' · 存放暂缺') +
      '</span></span></div>';
    html += _ing380RowHtml('仓里还剩',
      r.stockQty == null ? '暂缺' : _ing380QtyTxt(r.stockQty) + ' ' + _ing380Unit(r),
      r.coverDays != null ? '能供约 ' + r.coverDays + ' 天' : '能供几天暂缺',
      r.lowStock);
    html += _ing380RowHtml('今日价格',
      r.price > 0 ? _ing380Price(r.price) : '暂缺',
      r.price > 0 ? r.priceSrc + '价，一' + _ing380Unit(r) : '不编价', false);
    html += _ing380RowHtml('临期批次',
      r.nearCount ? '▲ ' + r.nearCount + ' 批' : '● 没有',
      r.expiredCount ? '其中已过期 ' + r.expiredCount + ' 批，不能上桌'
        : r.nearCount ? (_ing380DatedAtRisk(r) > 0
            ? '临期量约 ' + _ing380QtyTxt(_ing380DatedAtRisk(r)) +
              ' ' + _ing380Unit(r)
            : '到期日暂缺，临期量先不摆') : '',
      r.nearCount > 0);
    html += '<button type="button" data-ing380-act="selInv|' + enc(r.inv) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ing380BtnStyle(false, active) + '">' +
      (active ? '● 正在看这味' : '◆ 看这味档案') + ' · ' +
      _ing380Esc(r.inv) + '</button>';
    html += '</div>';
  });
  html += '</div>';
  /* 详情一层：八类档案 */
  var sel = view.sel;
  if (sel) {
    html += '<div style="' + _ing380HeadStyle() + '">☰ ' +
      _ing380Esc(sel.inv) + '的档案</div>';
    html += '<div style="display:flex;flex-wrap:wrap;gap:8px;min-width:0;' +
      'align-items:center;margin:4px 0">' + _ing380IconHtml(sel, true) +
      '<span style="flex:1 1 200px;min-width:0;overflow-wrap:anywhere">' +
      '<strong>' + _ing380Esc(sel.inv) + '</strong> · ' +
      _ing380Esc(sel.cat) +
      (sel.lowStock ? ' · ▲ 低库存' : ' · ● 眼下够用') +
      (sel.nearCount ? ' · ▲ ' + sel.nearCount + ' 批临期或过期' : '') +
      (sel.lastDay ? '<br><span style="' + _ing380SubStyle() +
        '">上回' + _ing380Esc(sel.lastTxt) + '办过' +
        (sel.nextTxt ? '，' + _ing380Esc(sel.nextTxt) + '之后再办' : '') +
        '</span>' : '') +
      '</span></div>';
    sel.archive.forEach(function (sec) {
      html += '<div style="' + _ing380HeadStyle() + '">' +
        _ing380Esc(sec.name) + '</div>';
      sec.rows.forEach(function (pair) {
        html += _ing380RowHtml(pair[0], pair[1], '', false);
      });
    });
    /* 批次一层 */
    html += '<div style="' + _ing380HeadStyle() + '">▲ 批次（先到期先出）</div>';
    if (!sel.batches.length) {
      html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
        '这味料还没有批次登记，批次暂缺，先不编批次号。</div>';
    }
    sel.batches.forEach(function (b) {
      html += '<div style="box-sizing:border-box;min-width:0;padding:6px 0;' +
        'border-top:1px solid rgba(216,178,106,.28)' +
        (b.status === 'expired'
          ? ';border-left:4px solid #C0392B;padding-left:8px' : '') + '">';
      html += _ing380RowHtml(
        b.fefoTxt + ' · ' + (b.docNo ? '采购单 ' + b.docNo
          : '仓里还没分批登记的这批'),
        b.statusTxt,
        (b.supName ? b.supName + '供的，' : '') + b.inTxt + '进仓',
        b.status === 'expired' || b.status === 'near');
      html += _ing380RowHtml('到期与保质',
        b.expiryTxt,
        (b.shelfDays ? '保质 ' + b.shelfDays + ' 天' : '保质期暂缺') +
        '，生产日期暂缺', b.status === 'expired');
      html += _ing380RowHtml('这批还剩',
        _ing380QtyTxt(b.remainQty) + ' ' + _ing380Unit(sel),
        '原有 ' + _ing380QtyTxt(b.qty) + ' ' + _ing380Unit(sel) +
        (b.disposedQty > 0
          ? '，已领走报损 ' + _ing380QtyTxt(b.disposedQty) +
            ' ' + _ing380Unit(sel) : '') +
        (b.finishTxt ? '，按日耗推算 ' + b.finishTxt + ' 用完' : ''),
        false);
      if (b.atRiskQty > 0 && b.expiryDay != null) {
        html += _ing380RowHtml('临期量',
          _ing380QtyTxt(b.atRiskQty) + ' ' + _ing380Unit(sel),
          (b.atRiskValueYuan != null
            ? '货值 ' + _ing380Money(b.atRiskValueYuan) + '，'
            : '货值暂缺，') +
          (b.status === 'expired' ? '已经过期，不能上桌'
            : '保质期内用不完的那部分'),
          true);
      }
      html += '</div>';
    });
    /* 配方联动链一层 */
    html += '<div style="' + _ing380HeadStyle() + '">☰ ' +
      _ing380Esc(sel.inv) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ing380RowHtml(s.label, s.value, '', false);
      html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
        _ing380Esc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
      _ing380Esc(m) + '</div>';
  });
  /* 干预一层 */
  if (sel && view.steps) {
    html += '<div style="' + _ing380HeadStyle() + '">¥ 亲手干预 · ' +
      _ing380Esc(view.store.name) + '的' + _ing380Esc(sel.inv) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '临期那批二选一：优先领料到后厨先用，或报损登记封存清运。' +
      '仓里现有量真扣、留单号凭证；食材的钱采购时已经付清，' +
      '现金一分不动，七天后回看当时与眼下对照。' +
      '</div>';
    _ing380Kinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ing380Confirm ===
        kind + ':' + view.store.id + ':' + sel.inv + ':' + step.batchId;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming && step.can) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要' + step.kindName + ' ' +
          _ing380QtyTxt(step.qty) + ' ' + _ing380Unit(sel) + '吗？仓里真扣这一截，现金一分不动。</span>';
        html += '<button type="button" data-ing380-act="yes|' + kind + '|' +
          enc(step.batchId) + '" style="' + _ing380BtnStyle(false, true) +
          '">¥ 就这样办</button>';
        html += '<button type="button" data-ing380-act="no" style="' +
          _ing380BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ing380-act="ask|' + kind + '|' +
          enc(step.batchId) + '"' + (step.can ? '' : ' disabled') +
          ' style="' + _ing380BtnStyle(!step.can, false) + '">¥ ' +
          step.kindName + ' · ' + _ing380QtyTxt(step.qty) + ' ' + _ing380Unit(sel) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
        step.kindName + '，货值 ' +
        (step.unitPrice > 0 ? _ing380Money(step.valueYuan) : '暂缺') +
        '；' + _ing380Esc(step.why) + '。</div>';
    });
  }
  /* 流水与回看一层 */
  html += '<div style="' + _ing380HeadStyle() + '">☰ 领料报损流水与七天回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ing380Esc(view.review.text) + '</div>';
  if (!view.history.length) {
    html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
      '还没有领料报损流水，亲手办一回，这里就会留单号。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ing380SubStyle() + ';padding:2px 0">' +
      _ing380Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function ingredient380Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ing380Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) {
      root.innerHTML = ingredient380CardHTML();
      ingredient380Bind(root);
    }
  };
  root.querySelectorAll('[data-ing380-act]').forEach(function (b) {
    if (b._ing380Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ing380Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ing380-act') || '');
      var parts = act.split('|');
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      var view = ingredient380View();
      var r = null;
      if (parts[0] === 'selStore') {
        _ing380SelStore = decode(parts[1]);
        _ing380Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'selInv') {
        _ing380SelInv = decode(parts[1]);
        _ing380Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'selCat') {
        _ing380SelCat = decode(parts[1]);
        _ing380Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask' && view.store) {
        r = ingredient380Help(view.store.id, view.selInv, parts[1],
          decode(parts[2]));
        if (!r || !r.needConfirm) _ing380Confirm = '';
      } else if (parts[0] === 'yes' && view.store) {
        r = ingredient380Help(view.store.id, view.selInv, parts[1],
          decode(parts[2]), true);
        _ing380Confirm = '';
      } else if (act === 'no') {
        _ing380Confirm = '';
        done('先不办，货还留在仓里，照先到期先出用着。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function ingredient380Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>门店食材档案</h4><div id="ingredient380CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#ingredient380CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = ingredient380CardHTML();
    ingredient380Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 门店食材档案结束 v3.80 ================= */
