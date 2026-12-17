/* ================= 集团食材主库（sandbox/ingredient382.js）v3.82 =================
 * 食材数字化商品档案第二步：集团先有一本主库，通用食材
 * 一份档案各赛道共用，火锅、烧烤、中餐、西餐、日料、
 * 韩餐、咖啡、甜品、烘焙、汉堡炸鸡、茶饮、中式快餐十
 * 二个赛道再各补自己特有的那一截；门店不重复建档，照
 * 自家在售菜单从主库里调用。老板选一家店、选一个赛道，
 * 先看主库规划盘子有多大、通用库六类眼下各建了几味，
 * 再看这家店菜单调用了几味、仓里登记了几味、哪几味菜
 * 单用到仓里还没登记，最后点一味食材看五层级：基础品
 * 种、具体规格、采购规格、库存批次、加工配方与净料率。
 * 亲手干预一件：选定赛道后请仓管和厨师长照菜单逐味核
 * 对清单，工时费真扣公司现金一处、留单号，七天后回看
 * 调用与缺口变了多少。
 *   ① 只读现账，守卫读、只看不落键：已建档品种是库存
 *      账与在售菜配方账的并集，菜单调用只认配方里真用
 *      的味数，仓里量与日耗读库存账（全公司共用一仓，
 *      卡上明说），行情价读城里行情账、读不到退回常价
 *      表并标明，都读不到明说暂缺、绝不编价格；平日损
 *      耗率读现行损耗表，净料率照它推算并明说是推算；
 *      供应商读中央厨房名册，到货批次读这家店已到货的
 *      采购单。品牌、产地、包装、等级、边角料去向现账
 *      没有，一律明说暂缺，不编。
 *   ② 规划口径明说是规划参考：主库初期一千五百到三千
 *      种（通用四百到六百、赛道专属八百到一千六百、调
 *      味半成品二百到四百、饮品烘焙一百到四百）、单店
 *      八十到一百二十种（核心四十到六十、调味十五到二
 *      十五、饮品十到二十、包装十到十五），都是自家规
 *      划参考，不是行业标准，也不是现账已经建好的数；
 *      现账建了几味、离规划下限还差几味，照现账算、摆
 *      在明处。同一食材多赛道共用只建一份档案，统一编
 *      号去重，专属库只补该赛道特有品种，不简单相加。
 *   ③ 亲手干预一件，钱只走一处、防双计：赛道食材清单
 *      核对的工时费照调用味数算（底数加每味一截，封
 *      顶），经公司现金出口真扣一笔并记流水凭证；不扣
 *      仓里量、不改售价、不改配方、不添销量，食材本身
 *      的钱采购时已经付清、卖菜的食材钱日结已有出口，
 *      核对只付人工这一截，同一笔钱不付两遍。同一家店
 *      同一赛道隔七天再核对下一回；假店、假赛道、菜单
 *      没调用、现金不够、停业店、冷却没到，整笔不动并
 *      明说为什么，拒绝零副作用。没被选中的店与食材一
 *      分一毫不动。
 *   ④ 回看只读现账：每笔记录核对时调用几味、仓里登记
 *      几味、菜单用到仓里没登记几味，对眼下同一家店同
 *      一赛道的读数；近七天与再往前七天核对过几回、花
 *      了多少对照。只看变化、不把变化都算到这一笔头
 *      上，不另记一份账。
 * 状态挂 GAME.state.cross.ingredient382（随全量克隆进
 * 存档，格式仍为 1），懒种子：只看卡、选店选赛道选食
 * 材都不落键，第一次真确认核对才落键；旧档没有这一格
 * 照常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须店号样子对、赛道在十二个里、调用与缺口味数对得
 * 上、工时费照调用味数重算对平、核对前现金够付、单号
 * 样子对且单号里的日子与记录日子对得上、日子不在往
 * 后；公司流水里对得上凭证的记录先留，重复单号只留一
 * 笔，先保每店每赛道最近一笔再截断，同一家店同一赛道
 * 挨得比七天还近的后到记录不留；每店每赛道上回日子与
 * 次数一律由留下的记录现算，单独塞进来的假日子不算
 * 数、堵不了真核对。文案只写游戏世界里的事，日期一律
 * 年月日，按钮不小于 44px、带字带形，深玻璃面板浮在
 * 城市之上；行与按钮都能折行、不写死不换行，窄处也不
 * 重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 dish/dishes.js、hq.js、supply-
 *     356.js、ingredient380.js 之后最好（配方、行情价、
 *     常价与损耗表、采购单到货批次都守卫读取，未拼入
 *     也不报错：读不到明说暂缺，核对会被婉拒、零副作
 *     用）。区块头尾标记见文件首尾两行；加块时同步把
 *     前一区块的 end 改成本文件区块头，本文件区块 end
 *     写后一区块头；
 *   - 挂载：总部总览 hq.js 里加独立容器 ingredient382Box，
 *     再 ingredient382Mount(容器) 一行（第二个参数可给
 *     整页重画回调，不给则卡内自重画）；或
 *     ingredient382CardHTML() 摆卡 +
 *     ingredient382Bind(root, rerender) 绑按钮；
 *   - 读档后调 ingredient382Restore(存档里的
 *     cross.ingredient382，旧档传 undefined 清残留），
 *     与 ingredient380Restore 同处调用，save.js 照同法加
 *     一行 ingredient382（函数不在场时走 _saveForceSubkey
 *     兜底）。只读看现状调 ingredient382View(店id, 赛道,
 *     食材名)。动作入口：ingredient382Check(店id, 赛道,
 *     confirmed) 先问一句、末参 true 确认真办，或统一走
 *     ingredient382Act('check', {storeId, track}, confirmed)。
 * 函数名查重：ingredient382 / _ing382 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _ing382Params = {
  coolDays: 7,          /* 同一家店同一赛道隔这么久再核对下一回 */
  windowDays: 7,        /* 回看对照：近七天对再往前七天 */
  entryCap: 80,         /* 核对记录留最近这么多笔 */
  feeBaseYuan: 120,     /* 清单核对工时费底数 */
  feePerYuan: 8,        /* 菜单每调用一味多算这么多工时费 */
  feeCapCount: 120,     /* 工时费最多照这么多味算 */
  maxQty: 1000000,      /* 仓里量到顶，坏账不毒读数 */
  topStores: 8,         /* 选店按钮最多摆这么多家 */
  topInv: 24,           /* 选食材按钮最多摆这么多味 */
};
/* 十二赛道目录：专属库先补哪几类食材，只摆目录规划，
 * 不冒充现账已经建好；words 认门店业态对上哪个赛道。 */
var _ing382Tracks = [
  { key: 'hotpot', name: '火锅', words: ['火锅', '涮', '串串'],
    kinds: ['锅底香料与底料', '涮肉与毛肚类', '丸滑与豆制品', '蘸料小料'],
    note: '锅底和蘸料是命门，涮品讲究新鲜与切配厚度。' },
  { key: 'bbq', name: '烧烤', words: ['烧烤', '烤肉', '烤串'],
    kinds: ['腌制肉串料', '海鲜与蔬菜串', '撒料与蘸酱', '炭火与签具耗材'],
    note: '腌料撒料自成一派，串品规格要齐整好烤。' },
  { key: 'chinese', name: '中餐', words: ['中餐', '粤菜', '川湘', '湘菜', '川菜', '家常', '炒菜'],
    kinds: ['时令蔬菜与菌菇', '禽畜水产主料', '干货与山珍', '复合调味料'],
    note: '主料随季节走，干货泡发与复合味型是功夫。' },
  { key: 'western', name: '西餐', words: ['西餐', '牛排', '意面', '法餐'],
    kinds: ['牛排与西式肉品', '奶酪黄油与奶油', '意面与西式主食', '香草与西式酱料'],
    note: '肉品部位与熟度、乳制品规格最讲究。' },
  { key: 'japanese', name: '日料', words: ['日料', '寿司', '刺身', '日式'],
    kinds: ['刺身级水产', '寿司米与海苔', '味噌与日式调味', '清酒与茶饮原料'],
    note: '水产新鲜度与产地批次追溯最要紧。' },
  { key: 'korean', name: '韩餐', words: ['韩餐', '韩式', '部队锅'],
    kinds: ['韩式辣酱与大酱', '烤肉与泡菜类', '年糕与韩式面食', '海苔与小菜原料'],
    note: '酱料与泡菜定味，烤肉部位规格要稳。' },
  { key: 'coffee', name: '咖啡', words: ['咖啡'],
    kinds: ['咖啡豆与拼配豆', '牛奶与植物奶', '糖浆与风味原料', '杯盖吸管等包装'],
    note: '豆子产地烘焙度与牛奶规格决定一杯的底子。' },
  { key: 'dessert', name: '甜品', words: ['甜品', '糖水', '冰品'],
    kinds: ['水果与果泥', '奶油奶酪与吉利丁', '糖类与巧克力', '坚果与装饰原料'],
    note: '水果时令与乳制品保质期盯得最紧。' },
  { key: 'bakery', name: '烘焙', words: ['烘焙', '面包', '蛋糕'],
    kinds: ['高低筋面粉', '酵母与黄油', '馅料与果干', '烘焙包装耗材'],
    note: '面粉筋度与酵母活性，一差整炉都受影响。' },
  { key: 'burger', name: '汉堡炸鸡', words: ['汉堡', '炸鸡', '西式快餐'],
    kinds: ['鸡肉与牛肉饼原料', '汉堡胚与薯条', '裹粉与腌料', '酱料与包装盒'],
    note: '裹粉腌料与油温配套，半成品规格要统一。' },
  { key: 'tea', name: '茶饮', words: ['茶饮', '奶茶', '果茶'],
    kinds: ['茶叶与茶底', '鲜果与果酱', '珍珠椰果等小料', '杯封口膜等包装'],
    note: '茶底与鲜果是招牌，小料保质期短要勤核。' },
  { key: 'fastfood', name: '中式快餐', words: ['快餐', '粉面', '盖饭', '简餐'],
    kinds: ['米面与粉类主食', '浇头主料', '卤味与复合酱汁', '打包餐盒耗材'],
    note: '出餐快靠半成品与浇头备料，规格统一最省时。' },
];
/* 通用库六类：各赛道共用的那一截先分这六类。 */
var _ing382GeneralCats = ['肉类蛋白', '蔬菜菌菇', '面食主食',
  '调味辅料', '咖啡饮品', '包装消耗'];
/* 规划参考（不是行业标准、不是现账已有）：主库与单店。 */
var _ing382Plan = {
  mainLow: 1500, mainHigh: 3000,
  mainParts: [
    ['通用食材', 400, 600], ['赛道专属', 800, 1600],
    ['调味半成品', 200, 400], ['饮品烘焙', 100, 400],
  ],
  storeLow: 80, storeHigh: 120,
  storeParts: [
    ['核心食材', 40, 60], ['调味辅助', 15, 25],
    ['饮品原料', 10, 20], ['包装耗材', 10, 15],
  ],
};
var _ing382SelStore = '';  /* 卡上点选的店，只存页面变量 */
var _ing382SelTrack = '';  /* 卡上点选的赛道，只存页面变量 */
var _ing382SelInv = '';    /* 卡上点选的食材，只存页面变量 */
var _ing382Msg = '';
var _ing382Confirm = '';   /* 先问一句时记下店与赛道，只记在眼前 */
var _ing382ShowAllStores = false; /* 选店展开全部，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ing382Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ing382Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ing382Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ing382Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _ing382Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ing382Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ing382Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ing382Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ing382Price(yuan) {
  return '¥' + _ing382Round2(yuan).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _ing382QtyTxt(q) {
  var n = _ing382Round1(q);
  return (n % 1 ? n.toLocaleString('zh-CN') : Math.round(n).toLocaleString('zh-CN'));
}
function _ing382State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ing382IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _ing382BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
function _ing382OkStoreId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_ing382BadId(id);
}
function _ing382Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ing382Msg = msg;
  return r;
}
function _ing382TrackByRef(ref) {
  if (ref == null || ref === '') return null;
  var hit = null;
  _ing382Tracks.forEach(function (t) {
    if (t.key === ref || t.name === ref) hit = t;
  });
  return hit;
}
function _ing382TrackOfKind(kind) {
  var k = String(kind || '');
  var hit = null;
  _ing382Tracks.forEach(function (t) {
    if (hit) return;
    t.words.forEach(function (w) { if (!hit && k.indexOf(w) >= 0) hit = t; });
  });
  return hit;
}
function _ing382Stores() {
  var st = _ing382State();
  var list = st && _ing382IsObj(st.stores) && Array.isArray(st.stores.list)
    ? st.stores.list : [];
  return list.filter(function (s) {
    return _ing382IsObj(s) && _ing382OkStoreId(s.id);
  }).slice(0, 1000);
}
function _ing382StoreById(id) {
  var found = null;
  _ing382Stores().forEach(function (s) {
    if (String(s.id) === String(id)) found = s;
  });
  return found;
}
function _ing382Open(store) {
  return !!store && (!store.status || store.status === '营业中');
}
function _ing382Cash() {
  var st = _ing382State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ing382Fee(calledCount) {
  var P = _ing382Params;
  return P.feeBaseYuan +
    P.feePerYuan * Math.min(Math.max(0, calledCount), P.feeCapCount);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ing382HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.ingredient382 &&
      typeof GAME.state.cross.ingredient382 === 'object' &&
      !Array.isArray(GAME.state.cross.ingredient382));
  } catch (e) { return false; }
}
function _ing382Blank(today) {
  var recs = {};
  try { Object.setPrototypeOf(recs, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, recs: recs, entries: [] };
}
function _ing382CoolKey(e) { return e.storeId + '|' + e.trackKey; }
function _ing382NextSeq(st0) {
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
/* 公司流水里对得上凭证的清单核对：单号、日子、金额、
 * 店与赛道都对得上，清洗留记录时这类先留。流水整本
 * 扫，不先截断。 */
function _ing382JournalVerified() {
  var hits = [];
  var st = _ing382State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!_ing382IsObj(e)) return;
    var memo = String(e.memo || '');
    if (memo.indexOf('清单核对') < 0) return;
    var m = /QD-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var biz = _ing382IsObj(e.bizRef) ? e.bizRef : null;
    if (!biz || biz.type !== 'ingredient382' || biz.id == null) return;
    hits.push({
      docNo: m[0],
      day: Math.floor(_ing382Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ing382Num(e.amountC, -10000000000000, 0, 0) / 100),
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真核对过的必在流水里留凭证；对不上凭证的记录是假
 * 的，不留、不设冷却。总账不在场或这天已被淘汰，验
 * 不了，不拿它卡记录（v3.85 深查补齐，与其它台账同
 * 口径；此前假记录能顶掉真冷却）。 */
function _ing382JournalCovered(day) {
  var st = _ing382State();
  var money = st && _ing382IsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须店号样子对、赛道在
 * 十二个里、调用味数为正、缺口不超过调用、工时费照调
 * 用味数重算对平、核对前现金够付、单号样子对且单号里
 * 的日子与记录日子对得上、日子不在往后。合格记录先全
 * 筛出来，流水对得上的先留，重复单号只留一笔；截断先
 * 保每店每赛道最近一笔且这部分不受上限截，旧记录再多
 * 也挤不掉上回核对的日子；同一家店同一赛道挨得比七天
 * 还近的后到记录不留；每店每赛道上回日子与次数由留下
 * 的记录现算，单独塞的假日子不算数。只清洗已有状态，
 * 不给旧档添格。 */
function _ing382Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ing382Day();
  var P = _ing382Params;
  var hits = _ing382JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (o.kind !== 'check' || !_ing382OkStoreId(o.storeId)) return;
    var track = _ing382TrackByRef(o.trackKey);
    if (!track) return;
    var called = Math.round(_ing382Num(o.calledBefore, 0, 10000, 0));
    var stockCount = Math.round(_ing382Num(o.stockBefore, -1, 10000, -1));
    var missing = Math.round(_ing382Num(o.missingBefore, -1, 10000, -1));
    if (!(called >= 1) || stockCount < 0 || missing < 0 ||
        missing > called) return;
    var fee = Math.round(_ing382Num(o.feeYuan, 0, 1000000, -1));
    if (fee !== _ing382Fee(called)) return;
    var cashBefore = Math.round(_ing382Num(o.cashBefore, -1, 1e12, -1));
    if (cashBefore < fee) return;
    var day = Math.round(_ing382Num(o.day, 0, 100000, 0));
    if (!(day >= 1) || day > today) return;
    var docNo = String(o.docNo || '');
    var m = /^QD-(\d{8})-(\d{3,9})$/.exec(docNo);
    if (!m || m[1] !== _ing382Ymd(day)) return;
    entries.push({
      id: 'ingredient382-' + (+m[2]), docNo: docNo, kind: 'check',
      kindName: '赛道食材清单核对',
      storeId: String(o.storeId),
      storeName: String(o.storeName || '门店').slice(0, 60),
      trackKey: track.key, trackName: track.name,
      calledBefore: called, stockBefore: stockCount,
      missingBefore: missing, feeYuan: fee, cashBefore: cashBefore,
      day: day, basis: String(o.basis || '').slice(0, 240),
      seqNo: +m[2], verified: false,
    });
  });
  /* 公司流水一笔只认一笔记录：单号、日子、金额、店与
   * 赛道都对上才认领，假记录抢不到真记录那笔流水。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.feeYuan &&
          hits[i].bizId === e.storeId + '|' + e.trackKey) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries = entries.filter(function (e) {
    return e.verified || !_ing382JournalCovered(e.day);
  });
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
  var latestByKey = Object.create(null);
  entries.forEach(function (e) {
    var key = _ing382CoolKey(e);
    var cur = latestByKey[key];
    /* 同店同赛道最近一笔按日子最新认（v3.85 深查：此前
     * 先认流水对得上的旧记录，更新的真核对反被挤掉、
     * 冷却日子倒退；假记录已由流水覆盖过滤挡在门外）。 */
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
      return _ing382CoolKey(k) === _ing382CoolKey(e) &&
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
    var key = _ing382CoolKey(e);
    var rec = recs[key] || (recs[key] = {
      storeId: e.storeId, trackKey: e.trackKey, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_ing382Num(st.engagedDay, 0, 100000, 0))),
    recs: recs, entries: entries,
  };
}
function _ing382Peek() {
  if (!_ing382HasState()) return null;
  try {
    var clean = _ing382Clean(GAME.state.cross.ingredient382);
    if (clean) GAME.state.cross.ingredient382 = clean;
    return clean;
  } catch (e) { return null; }
}
function _ing382Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ing382HasState()) GAME.state.cross.ingredient382 = _ing382Blank(_ing382Day());
  return _ing382Peek();
}
/* 读档后以存档为准：传存档里的 ingredient382，旧档传
 * undefined 删掉残留，不串档。 */
function ingredient382Restore(saved) {
  if (arguments.length === 0) return _ing382Peek();
  _ing382Msg = ''; _ing382Confirm = '';
  _ing382SelStore = ''; _ing382SelTrack = ''; _ing382SelInv = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.ingredient382 =
      _ing382Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.ingredient382;
  }
  return _ing382Peek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 通用库归类按食材名称认，认不出的明说待归类，不硬塞。
 * 鸡精先于鸡、鸡蛋归蛋白，免得被字面带偏。 */
function _ing382GeneralCat(inv) {
  var n = String(inv || '');
  if (/包装|餐盒|纸杯|杯盖|吸管|打包|餐具|封口膜|纸袋/.test(n)) return '包装消耗';
  if (/咖啡|茶叶|茶底|奶茶|果汁|饮料|可乐|糖浆|牛奶|植物奶/.test(n)) return '咖啡饮品';
  if (/鸡精|调味|辣椒|花椒|酱|醋|香料|盐|糖|食用油|味精|胡椒/.test(n)) return '调味辅料';
  if (/大米|米|面粉|面条|面食|馒头|面包|饺子|年糕|粉条|米粉/.test(n)) return '面食主食';
  if (/青菜|蔬菜|瓜|茄|豆角|菌|菇|葱|姜|蒜|土豆|萝卜|白菜|生菜|番茄|水果|柠檬/.test(n)) return '蔬菜菌菇';
  if (/鸡蛋|鸭蛋|蛋|肉|鸡|鸭|牛|羊|猪|鱼|虾|蟹|海鲜|毛肚|肥牛|奶酪|芝士|黄油/.test(n)) return '肉类蛋白';
  return '待归类';
}
function _ing382Unit(row) {
  return (row && row.unit) ? String(row.unit) : '份量';
}
/* 行情价：先读城里行情账，读不到退回常价表并标明，
 * 都读不到返回暂缺，绝不编价格。 */
function _ing382Spot(inv, day) {
  try {
    if (typeof dishInvUnitPrice === 'function') {
      var p = +dishInvUnitPrice(inv, day);
      if (isFinite(p) && p > 0) {
        return { price: _ing382Round2(Math.min(100000, p)), src: '行情' };
      }
    }
  } catch (e) {}
  try {
    if (typeof SCMOPS_PRICE !== 'undefined' && SCMOPS_PRICE &&
        +SCMOPS_PRICE[inv] > 0) {
      return { price: _ing382Round2(Math.min(100000, +SCMOPS_PRICE[inv])),
        src: '常价' };
    }
  } catch (e) {}
  return { price: null, src: '' };
}
/* 平日损耗率只认现行损耗表，表上没有暂缺、净料率不编。 */
function _ing382Shrink(inv) {
  try {
    if (typeof SCMOPS_SHRINK !== 'undefined' && SCMOPS_SHRINK &&
        isFinite(+SCMOPS_SHRINK[inv]) && +SCMOPS_SHRINK[inv] >= 0 &&
        +SCMOPS_SHRINK[inv] < 1) {
      return +SCMOPS_SHRINK[inv];
    }
  } catch (e) {}
  return null;
}
/* 库存账全部行：[食材名, 现有量, 日耗, 可供天数, 状态]，
 * 也认对象行。负数是坏账，不摆。只读原样，不改原账。 */
function _ing382StockRows() {
  var st = _ing382State();
  var items = st && _ing382IsObj(st.inventory) ? st.inventory.items : null;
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
        qty = Math.min(_ing382Params.maxQty, +qm[0].replace(/,/g, ''));
        unit = String(row[1]).replace(/[\d,]+(?:\.\d+)?/, '').trim().slice(0, 12);
      }
      if (dm) daily = Math.min(100000, +dm[0].replace(/,/g, ''));
      status = String(row[4] || '').slice(0, 20);
    } else if (_ing382IsObj(row)) {
      name = row.name;
      qty = isFinite(+row.qty)
        ? Math.min(_ing382Params.maxQty, Math.max(0, +row.qty)) : null;
      daily = isFinite(+row.daily)
        ? Math.min(100000, Math.max(0, +row.daily)) : null;
      unit = String(row.unit || '').slice(0, 12);
      status = String(row.status || '').slice(0, 20);
    }
    name = String(name || '').slice(0, 40);
    if (!name || _ing382BadId(name) || seen[name]) return;
    seen[name] = true;
    out.push({ inv: name, qty: qty, dailyUse: daily > 0 ? daily : null,
      unit: unit, status: status });
  });
  return out;
}
/* 在售菜配方：菜单调用了哪几味、每味几道菜用、每轮用
 * 多少。菜单账不在场返回 null，明说暂缺。 */
function _ing382RecipeUse() {
  var st = _ing382State();
  var dishes = st && _ing382IsObj(st.dishes) ? st.dishes : null;
  if (!dishes || !Array.isArray(dishes.menu) ||
      !Array.isArray(dishes.library)) return null;
  var byId = Object.create(null);
  dishes.library.forEach(function (d) {
    if (_ing382IsObj(d) && d.id != null) byId[d.id] = d;
  });
  var agg = Object.create(null);
  var dishCount = 0;
  dishes.menu.slice(0, 1000).forEach(function (id) {
    var dish = byId[id];
    if (!dish || !Array.isArray(dish.recipe)) return;
    dishCount++;
    dish.recipe.forEach(function (r) {
      if (!_ing382IsObj(r) || !r.inv || !(+r.qty > 0)) return;
      var inv = String(r.inv).slice(0, 40);
      if (_ing382BadId(inv)) return;
      var a = agg[inv] || (agg[inv] = {
        inv: inv, perRoundQty: 0, dishes: [] });
      var q = Math.min(1000, +r.qty);
      a.perRoundQty = _ing382Round2(a.perRoundQty + q);
      a.dishes.push({ name: String(dish.name || '在售菜').slice(0, 40),
        qty: q });
    });
  });
  return { byInv: agg, dishCount: dishCount };
}
/* 供应商名册：窥视中央厨房已有账，不调会补种子的入口；
 * 账还没落键时读名册常表，读不到返回空、明说暂缺。 */
function _ing382Supplier(inv) {
  var roster = [];
  try {
    var st = _ing382State();
    var k = st && _ing382IsObj(st.kitchen) ? st.kitchen : null;
    if (k && Array.isArray(k.suppliers) && k.suppliers.length) {
      roster = k.suppliers;
    } else if (typeof KITCHEN_PARAMS !== 'undefined' && KITCHEN_PARAMS &&
        KITCHEN_PARAMS.supply && Array.isArray(KITCHEN_PARAMS.supply.roster)) {
      roster = KITCHEN_PARAMS.supply.roster;
    }
  } catch (e) {}
  var hit = null;
  roster.slice(0, 200).forEach(function (s) {
    if (!hit && _ing382IsObj(s) && s.inv === inv && s.name) hit = s;
  });
  if (!hit) return null;
  return { name: String(hit.name).slice(0, 40) };
}
/* 这家店这味料已到货的采购单：几批、最近哪天到、最近
 * 一单哪家供的、单价多少。只窥视现账，不落键。 */
function _ing382SupplyBatches(storeId, inv, today) {
  var st = _ing382State();
  var sup = st && _ing382IsObj(st.cross) && _ing382IsObj(st.cross.supply356)
    ? st.cross.supply356 : null;
  var orders = sup && Array.isArray(sup.orders) ? sup.orders.slice(0, 2000) : [];
  var batches = [];
  orders.forEach(function (o) {
    if (!_ing382IsObj(o) || String(o.storeId) !== String(storeId) ||
        o.inv !== inv) return;
    var arrive = Math.round(+o.arriveDay);
    if (!isFinite(arrive) || arrive > today || !(+o.qty > 0)) return;
    batches.push({
      docNo: String(o.docNo || '').slice(0, 40),
      supName: String(o.supName || '').slice(0, 40),
      inDay: Math.max(today - 3650, arrive),
      qty: Math.min(_ing382Params.maxQty, +o.qty),
      unitPrice: _ing382Round2(_ing382Num(o.unitPrice, 0, 100000, 0)),
    });
  });
  batches.sort(function (a, b) { return a.inDay - b.inDay; });
  return batches;
}

/* 一味食材的五层级：基础品种、具体规格、采购规格、库
 * 存批次、加工配方与净料率。读到多少摆多少，暂缺明说。 */
function _ing382Layers(store, inv, stock, recipe, track, today) {
  var spot = _ing382Spot(inv, today);
  var shrink = _ing382Shrink(inv);
  var supplier = _ing382Supplier(inv);
  var batches = _ing382SupplyBatches(store.id, inv, today);
  var lastBatch = batches.length ? batches[batches.length - 1] : null;
  var qty = stock ? stock.qty : null;
  var daily = stock && stock.dailyUse > 0 ? stock.dailyUse : null;
  var cover = (qty != null && daily) ? _ing382Round1(qty / daily) : null;
  var cat = _ing382GeneralCat(inv);
  var formM = /[（(]([^）)]{1,12})[）)]/.exec(inv);
  var supName = supplier ? supplier.name
    : (lastBatch && lastBatch.supName ? lastBatch.supName : '');
  var netRate = shrink != null ? _ing382Round2((1 - shrink) * 100) : null;
  var netCost = (spot.price > 0 && shrink != null && shrink < 1)
    ? _ing382Round2(spot.price / (1 - shrink)) : null;
  var row = {
    inv: inv, generalCat: cat, called: !!recipe,
    stockQty: qty, dailyUse: daily, coverDays: cover,
    unit: stock && stock.unit ? stock.unit : '',
    price: spot.price, priceSrc: spot.src, shrinkRate: shrink,
    netRatePct: netRate, batchCount: batches.length,
    lastArriveTxt: lastBatch ? _ing382Date(lastBatch.inDay) : '',
    dishNames: recipe ? recipe.dishes.map(function (d) { return d.name; }) : [],
    perRoundQty: recipe ? recipe.perRoundQty : null,
  };
  row.layers = [
    { key: 'base', name: '一、基础食材（品种）', rows: [
      ['品种', inv],
      ['通用库归类', cat === '待归类'
        ? '待归类，仓管点货时再定归哪一类' : '通用库 · ' + cat],
      ['档案归属', '集团主库只建一份档案，' + track.name +
        '和别的赛道共用，不重复建档'],
      ['菜单调用', recipe
        ? '在售 ' + recipe.dishes.length + ' 道菜用它，这家店照菜单调用'
        : '在售菜单还没调用这味，仓里先备着'],
    ] },
    { key: 'spec', name: '二、具体规格（部位、等级、形态）', rows: [
      ['形态', formM ? '名称里记的形态：' + formM[1]
        : '暂缺，现账没记部位与形态'],
      ['等级', '暂缺，现账没记等级'],
      ['单位', row.unit || '份量（单位暂缺）'],
    ] },
    { key: 'sku', name: '三、采购规格（供应商、品牌、包装）', rows: [
      ['供应商', supName || '暂缺，名册上没这味料的供货家'],
      ['品牌与包装', '暂缺，现账没记品牌与包装规格'],
      ['采购编号', '暂缺，统一编号还没编'],
      ['今日价格', spot.price > 0
        ? _ing382Price(spot.price) + ' 一' + _ing382Unit(row) +
          '（' + spot.src + '价）'
        : '暂缺，今天没读到价，不编'],
      ['最近一单单价', lastBatch && lastBatch.unitPrice > 0
        ? _ing382Price(lastBatch.unitPrice) + ' 一' + _ing382Unit(row) +
          '（采购单 ' + (lastBatch.docNo || '单号暂缺') + '）'
        : '暂缺，这家店还没下过这味料的到货单'],
    ] },
    { key: 'batch', name: '四、库存批次（到货先后）', rows: [
      ['仓里现有量', qty == null ? '暂缺，库存账上还没登记'
        : _ing382QtyTxt(qty) + ' ' + _ing382Unit(row) + '（全公司共用一仓）'],
      ['一天约用', daily ? _ing382QtyTxt(daily) + ' ' + _ing382Unit(row)
        : '暂缺'],
      ['能供几天', cover != null ? '约 ' + cover + ' 天' : '暂缺'],
      ['到货批次', batches.length
        ? '这家店已到货 ' + batches.length + ' 批，最近一批' +
          row.lastArriveTxt + '进仓，哪批先出照到期先后走'
        : '暂缺，这家店还没有这味料的到货批次登记'],
    ] },
    { key: 'process', name: '五、加工与配方（净料率、边角料）', rows: [
      ['配方用量', recipe
        ? recipe.dishes.map(function (d) {
            return d.name + '一份用 ' + d.qty + ' ' + _ing382Unit(row);
          }).join('、') + '；各做一份一共用 ' + recipe.perRoundQty +
          ' ' + _ing382Unit(row)
        : '暂缺，在售菜配方里还没用上'],
      ['平日损耗率', shrink != null
        ? '切配烹饪大约 ' + _ing382Round2(shrink * 100) + '%'
        : '暂缺，损耗表上没这味料'],
      ['净料率', netRate != null
        ? '约 ' + netRate + '%（照平日损耗率推算，不是称出来的新数）'
        : '暂缺，损耗率没读到，净料率不编'],
      ['净料成本', netCost != null
        ? '约 ' + _ing382Price(netCost) + ' 一' + _ing382Unit(row) +
          '净料（今日价除以净料率推算，采购价涨它跟着涨）'
        : '暂缺，价或净料率没凑齐'],
      ['边角料去向', '暂缺，修整下来的边角料去哪还没登记'],
    ] },
  ];
  return row;
}
function _ing382EntryView(e, now, today) {
  var dueDay = e.day + _ing382Params.windowDays;
  var text = _ing382Date(e.day) + '给' + e.storeName + '照' + e.trackName +
    '赛道核对过食材清单（单号 ' + e.docNo + '，工时费 ' +
    _ing382Money(e.feeYuan) + '）；核对时菜单调用 ' + e.calledBefore +
    ' 味、仓里登记 ' + e.stockBefore + ' 味、菜单用到仓里没登记 ' +
    e.missingBefore + ' 味，眼下调用 ' + now.calledCount +
    ' 味、仓里登记 ' + now.stockCount + ' 味、没登记 ' +
    now.missingCount + ' 味' +
    (today >= dueDay
      ? '。已经满七天，变化只对照，不都算到这一笔头上。'
      : '。还没满七天，' + _ing382Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    trackKey: e.trackKey, trackName: e.trackName,
    calledBefore: e.calledBefore, stockBefore: e.stockBefore,
    missingBefore: e.missingBefore, feeYuan: e.feeYuan,
    day: e.day, dateTxt: _ing382Date(e.day),
    dueTxt: _ing382Date(dueDay), due: today >= dueDay, text: text,
  };
}
function _ing382Review(st, now, today) {
  var P = _ing382Params;
  var history = st ? st.entries.map(function (e) {
    return _ing382EntryView(e, now, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return {
      count: rows.length,
      feeYuan: rows.reduce(function (n, e) { return n + e.feeYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近七天亲手核对过' + recent.count + '回，工时费共 ' +
      _ing382Money(recent.feeYuan) + '；再往前七天核对过' +
      earlier.count + '回、工时费 ' + _ing382Money(earlier.feeYuan) +
      '。每回核对时调用几味、缺几味，眼下各是多少，都在下面对照。'
    : '近七天还没亲手给哪家店核对过赛道食材清单' +
      (earlier.count
        ? '；再往前七天核对过' + earlier.count + '回、工时费 ' +
          _ing382Money(earlier.feeYuan) + '。'
        : '；选定赛道亲手核对一回，七天后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}
/* 核对一回的账：工时费多少、能不能办、为什么不能。 */
function _ing382Step(store, track, summary, cash, today, lastDay) {
  var fee = _ing382Fee(summary ? summary.calledCount : 0);
  var why = '';
  if (!store) why = '没认出这是哪家店';
  else if (!_ing382Open(store)) {
    why = '这家店眼下没在营业（' + String(store.status || '') +
      '），清单核对等开起来再办';
  } else if (!track) why = '没认出这是哪个赛道';
  else if (!summary || !summary.calledCount) {
    why = '在售菜单还没调用到食材，清单先无从核对，菜单定下来再办';
  } else if (cash == null) {
    why = '公司现金的账还没对上，工时费够不够付先看不了';
  } else if (cash < fee) {
    why = '工时费要 ' + _ing382Money(fee) + '，公司现金只有 ' +
      _ing382Money(cash) + '，还差 ' + _ing382Money(fee - cash);
  } else if (lastDay && lastDay + _ing382Params.coolDays > today) {
    why = '上回' + _ing382Date(lastDay) + '刚给这家店照' + track.name +
      '赛道核对过，' + _ing382Date(lastDay + _ing382Params.coolDays) +
      '之后再核对下一回';
  }
  return {
    kind: 'check', kindName: '赛道食材清单核对',
    feeYuan: fee, can: !why, why: why || '现在就可以办',
  };
}

/* ---------- 只读现状 ---------- */
function ingredient382View(storeId, trackRef, invName) {
  if (storeId && typeof storeId === 'object') {
    invName = storeId.inv;
    trackRef = storeId.track;
    storeId = storeId.storeId;
  }
  var P = _ing382Params;
  var today = _ing382Day();
  var st = _ing382Peek();
  var stores = _ing382Stores();
  var wantStore = storeId != null && storeId !== ''
    ? String(storeId) : _ing382SelStore;
  var store = wantStore ? _ing382StoreById(wantStore) : null;
  if (!store) {
    store = stores.filter(function (s) { return _ing382Open(s); })[0] ||
      stores[0] || null;
  }
  var base = {
    known: false, day: today, dateTxt: _ing382Date(today),
    store: null, stores: stores.slice(0, P.topStores).map(function (s) {
      return { id: String(s.id), name: String(s.name || '门店').slice(0, 60),
        open: _ing382Open(s) };
    }),
    allStores: stores.map(function (s) {
      return { id: String(s.id), name: String(s.name || '门店').slice(0, 60),
        open: _ing382Open(s) };
    }),
    tracks: [], track: null, storeTrack: null,
    plan: null, generalCats: [], summary: null,
    invNames: [], selInv: '', sel: null, chain: [], step: null,
    cashYuan: _ing382Cash(), history: [], review: null,
    missing: [], text: '',
  };
  var now0 = { calledCount: 0, stockCount: 0, missingCount: 0 };
  if (!store) {
    base.text = '门店名单还没对上，哪家店照哪个赛道调用食材这里先看不了，不编品种。';
    base.missing.push(base.text);
    base.review = _ing382Review(st, now0, today);
    base.history = base.review.history;
    return base;
  }
  base.store = { id: String(store.id),
    name: String(store.name || '门店').slice(0, 60),
    city: String(store.city || '').slice(0, 20),
    kind: String(store.kind || '').slice(0, 20),
    mgr: String(store.mgr || '').trim().slice(0, 24),
    open: _ing382Open(store),
    status: String(store.status || '营业中').slice(0, 20) };
  var storeTrack = _ing382TrackOfKind(store.kind);
  base.storeTrack = storeTrack
    ? { key: storeTrack.key, name: storeTrack.name } : null;
  var track = _ing382TrackByRef(trackRef != null && trackRef !== ''
    ? trackRef : _ing382SelTrack) || storeTrack || _ing382Tracks[2];
  base.track = { key: track.key, name: track.name,
    kinds: track.kinds.slice(), note: track.note,
    isStoreKind: !!(storeTrack && storeTrack.key === track.key) };
  base.tracks = _ing382Tracks.map(function (t) {
    return { key: t.key, name: t.name, kinds: t.kinds.slice(),
      isStoreKind: !!(storeTrack && storeTrack.key === t.key),
      selected: t.key === track.key };
  });
  var stockRows = _ing382StockRows();
  var recipeUse = _ing382RecipeUse();
  var stockByInv = Object.create(null);
  (stockRows || []).forEach(function (r) { stockByInv[r.inv] = r; });
  var calledSet = Object.create(null);
  if (recipeUse) {
    Object.keys(recipeUse.byInv).forEach(function (k) { calledSet[k] = true; });
  }
  var unionSet = Object.create(null);
  Object.keys(stockByInv).forEach(function (k) { unionSet[k] = true; });
  Object.keys(calledSet).forEach(function (k) { unionSet[k] = true; });
  var unionNames = Object.keys(unionSet);
  var calledNames = Object.keys(calledSet);
  var stockNames = Object.keys(stockByInv);
  var missingNames = calledNames.filter(function (k) { return !stockByInv[k]; });
  var notCalledNames = stockNames.filter(function (k) { return !calledSet[k]; });
  var summary = {
    builtCount: unionNames.length,
    calledCount: calledNames.length,
    stockCount: stockNames.length,
    bothCount: calledNames.length - missingNames.length,
    missingCount: missingNames.length,
    missingNames: missingNames.slice(0, 24),
    notCalledCount: notCalledNames.length,
    dishCount: recipeUse ? recipeUse.dishCount : 0,
  };
  base.summary = summary;
  base.plan = {
    mainLow: _ing382Plan.mainLow, mainHigh: _ing382Plan.mainHigh,
    mainParts: _ing382Plan.mainParts.map(function (p) {
      return { name: p[0], low: p[1], high: p[2] };
    }),
    builtCount: summary.builtCount,
    gapToMainLow: Math.max(0, _ing382Plan.mainLow - summary.builtCount),
    storeLow: _ing382Plan.storeLow, storeHigh: _ing382Plan.storeHigh,
    storeParts: _ing382Plan.storeParts.map(function (p) {
      return { name: p[0], low: p[1], high: p[2] };
    }),
    calledCount: summary.calledCount,
    gapToStoreLow: Math.max(0, _ing382Plan.storeLow - summary.calledCount),
    overStoreHigh: Math.max(0, summary.calledCount - _ing382Plan.storeHigh),
    note: '以上区间是自家规划参考，不是行业标准，也不是现账已经建好的数。',
  };
  base.generalCats = _ing382GeneralCats.concat(['待归类']).map(function (cat) {
    var names = unionNames.filter(function (k) {
      return _ing382GeneralCat(k) === cat;
    });
    return {
      name: cat, builtCount: names.length,
      calledCount: names.filter(function (k) { return calledSet[k]; }).length,
      examples: names.slice(0, 6),
    };
  }).filter(function (c) { return c.name !== '待归类' || c.builtCount > 0; });
  var sortedNames = unionNames.slice().sort(function (a, b) {
    if (!!calledSet[a] !== !!calledSet[b]) return calledSet[a] ? -1 : 1;
    return a < b ? -1 : a > b ? 1 : 0;
  });
  base.invNames = sortedNames.slice(0, P.topInv);
  var wantInv = invName != null && invName !== ''
    ? String(invName) : _ing382SelInv;
  var selInv = unionSet[wantInv] ? wantInv : (sortedNames[0] || '');
  base.selInv = selInv;
  base.sel = selInv ? _ing382Layers(store, selInv, stockByInv[selInv] || null,
    recipeUse ? recipeUse.byInv[selInv] || null : null, track, today) : null;
  base.known = unionNames.length > 0;
  if (stockRows == null) {
    base.missing.push('库存账还没对上，仓里登记了几味暂缺；货进仓登记了，这里就会列出来。');
  }
  if (!recipeUse || !recipeUse.dishCount) {
    base.missing.push('在售菜单和配方还没对上，菜单调用了几味暂缺；菜单定下来这里就会列出来。');
  }
  if (!storeTrack) {
    base.missing.push(base.store.name + '的业态「' +
      (base.store.kind || '暂缺') + '」还没对上十二赛道里的哪一个，眼下先照' +
      track.name + '赛道看，不硬安。');
  }
  var rec = st && st.recs
    ? st.recs[base.store.id + '|' + track.key] : null;
  var lastDay = rec ? rec.lastDay : 0;
  base.checkCount = rec ? rec.count : 0;
  base.lastCheckTxt = lastDay ? _ing382Date(lastDay) : '';
  base.nextCheckTxt = lastDay && lastDay + P.coolDays > today
    ? _ing382Date(lastDay + P.coolDays) : '';
  base.step = _ing382Step(store, track, summary, base.cashYuan, today, lastDay);
  base.chain = [
    { key: 'track', label: '一、赛道目录',
      value: track.name + '赛道',
      text: base.store.name + '业态是「' + (base.store.kind || '暂缺') + '」' +
        (base.track.isStoreKind
          ? '，正对上' + track.name + '赛道；'
          : '，眼下照' + track.name + '赛道看清单；') +
        track.name + '专属库先补' + track.kinds.join('、') + '。' + track.note },
    { key: 'library', label: '二、集团主库',
      value: '已建档 ' + summary.builtCount + ' 味',
      text: '主库规划初期 ' + _ing382Plan.mainLow + ' 到 ' +
        _ing382Plan.mainHigh + ' 种（规划参考，不是行业标准）；现账库存与' +
        '配方并集已建档 ' + summary.builtCount + ' 味，离规划下限还差 ' +
        base.plan.gapToMainLow + ' 味。同一食材多赛道共用只建一份档案，' +
        '统一编号去重，专属库只补特有品种，不简单相加。' },
    { key: 'call', label: '三、门店按菜单调用',
      value: '调用 ' + summary.calledCount + ' 味',
      text: '单店规划 ' + _ing382Plan.storeLow + ' 到 ' +
        _ing382Plan.storeHigh + ' 种（规划参考）；在售菜单眼下调用 ' +
        summary.calledCount + ' 味' +
        (base.plan.gapToStoreLow
          ? '，离规划下限还差 ' + base.plan.gapToStoreLow +
            ' 味，随菜单与业态慢慢补，不一开始堆几百种'
          : base.plan.overStoreHigh
            ? '，比规划上限多 ' + base.plan.overStoreHigh +
              ' 味，看看哪些可以收一收'
            : '，正落在规划区间里') +
        '。门店只记调用关系、库存与批次，不重复建档。' },
    { key: 'gap', label: '四、仓里登记缺口',
      value: '没登记 ' + summary.missingCount + ' 味',
      text: summary.missingCount
        ? '菜单用到、仓里还没登记的有 ' + summary.missingCount + ' 味：' +
          summary.missingNames.join('、') +
          '；这几味量与价都暂缺，不编。仓里有、菜单还没用上的 ' +
          summary.notCalledCount + ' 味。'
        : '菜单调用的 ' + summary.calledCount +
          ' 味仓里都登记了；仓里有、菜单还没用上的 ' +
          summary.notCalledCount + ' 味。' },
    { key: 'check', label: '五、亲手核对与回看',
      value: '工时费 ' + _ing382Money(base.step.feeYuan),
      text: '请仓管和厨师长照' + track.name + '赛道逐味核对，工时费 ' +
        _ing382Money(base.step.feeYuan) + '（底数 ' +
        _ing382Money(P.feeBaseYuan) + ' 加每味 ' +
        _ing382Money(P.feePerYuan) + '，最多照 ' + P.feeCapCount +
        ' 味算）真扣公司现金一处、留单号；不扣仓里量，食材的钱采购时' +
        '已经付清，同一笔钱不付两遍。' + base.step.why + '。' },
  ];
  var now = { calledCount: summary.calledCount,
    stockCount: summary.stockCount, missingCount: summary.missingCount };
  base.review = _ing382Review(st, now, today);
  base.history = base.review.history;
  if (!unionNames.length) {
    base.text = base.store.name +
      '照' + track.name + '赛道调用的食材先看不了：库存账与在售菜配方都暂缺，不编品种。';
  } else {
    base.text = '集团主库现账已建档 ' + summary.builtCount +
      ' 味（规划参考初期 ' + _ing382Plan.mainLow + ' 到 ' +
      _ing382Plan.mainHigh + ' 种，还差 ' + base.plan.gapToMainLow +
      ' 味到下限）；' + base.store.name + '照在售菜单调用 ' +
      summary.calledCount + ' 味（单店规划参考 ' + _ing382Plan.storeLow +
      ' 到 ' + _ing382Plan.storeHigh + ' 种），仓里登记 ' +
      summary.stockCount + ' 味，菜单用到仓里没登记 ' +
      summary.missingCount + ' 味。眼下照' + track.name + '赛道看' +
      (selInv ? '，点开的是' + selInv + '的五层级' : '') + '。';
  }
  return base;
}

/* ---------- 亲手干预：赛道食材清单核对（两步确认） ---------- */
function _ing382PayCompany(total, why, bizId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'ingredient382', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口（v3.85 深查）：照原
 * 金额退回公司现金、摘要写清退回与单号，不冒充干预
 * 凭证；退不回去就明说，不装没事。 */
function _ing382RefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'ingredient382', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ing382RecordAlive(docNo) {
  var st = _ing382Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}
function ingredient382Check(storeId, trackRef, confirmed) {
  var store = _ing382StoreById(storeId);
  if (!store) {
    return _ing382Reject('store',
      '没认出这是哪家店，先选一家店再核对，钱一分没动。');
  }
  var track = _ing382TrackByRef(trackRef);
  if (!track) {
    return _ing382Reject('track',
      '没认出这是哪个赛道，先从十二赛道里选一个再核对，钱一分没动。',
      { storeId: String(store.id) });
  }
  var today = _ing382Day();
  var view = ingredient382View(store.id, track.key);
  var step = view.step;
  if (!step.can) {
    return _ing382Reject('check',
      view.store.name + '照' + track.name + '赛道这一回先核对不了：' +
      step.why + '，钱一分没动。',
      { storeId: String(store.id), trackKey: track.key,
        feeYuan: step.feeYuan });
  }
  if (confirmed !== true) {
    _ing382Confirm = store.id + ':' + track.key;
    _ing382SelStore = String(store.id);
    _ing382SelTrack = track.key;
    return _ing382Reject('confirm',
      '真要给' + view.store.name + '照' + track.name +
      '赛道核对食材清单吗？在售菜单调用 ' + view.summary.calledCount +
      ' 味、仓里登记 ' + view.summary.stockCount + ' 味、菜单用到仓里' +
      '没登记 ' + view.summary.missingCount + ' 味，仓管和厨师长逐味' +
      '对一遍，工时费 ' + _ing382Money(step.feeYuan) +
      ' 真扣公司现金一处、留单号凭证；不扣仓里量、不改售价、不改配方，' +
      '食材的钱采购时已经付清，同一笔钱不付两遍。七天后回看当时与眼下' +
      '对照。想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: String(store.id),
        trackKey: track.key, feeYuan: step.feeYuan,
        calledCount: view.summary.calledCount,
        missingCount: view.summary.missingCount });
  }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ing382HasState();
  var st = _ing382Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.ingredient382; } catch (e) {}
    }
  };
  if (!st) {
    return _ing382Reject('state',
      '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍调用味数与工时费，对不上整笔不动 */
  var fresh = ingredient382View(store.id, track.key);
  if (!fresh.step.can ||
      fresh.summary.calledCount !== view.summary.calledCount ||
      fresh.summary.stockCount !== view.summary.stockCount ||
      fresh.summary.missingCount !== view.summary.missingCount ||
      fresh.step.feeYuan !== step.feeYuan) {
    undoKey();
    return _ing382Reject('check',
      view.store.name + '眼下的账和刚才对不上，先不核对，钱一分没动。',
      { storeId: String(store.id), trackKey: track.key });
  }
  view = fresh;
  step = fresh.step;
  var seq = _ing382NextSeq(st);
  var docNo = 'QD-' + _ing382Ymd(today) + '-' + String(seq).padStart(3, '0');
  var basis = view.store.name + '照' + track.name + '赛道核对食材清单：' +
    '菜单调用 ' + view.summary.calledCount + ' 味、仓里登记 ' +
    view.summary.stockCount + ' 味、菜单用到仓里没登记 ' +
    view.summary.missingCount + ' 味，工时费 ' +
    _ing382Money(step.feeYuan) +
    ' 从公司现金出，不扣仓里量、不改售价不改配方。';
  var why = '赛道食材清单核对 ' + docNo + '（' + view.store.name + '·' +
    track.name + '，调用 ' + view.summary.calledCount + ' 味）';
  var cashBefore = view.cashYuan;
  if (!_ing382PayCompany(step.feeYuan, why, store.id + '|' + track.key)) {
    undoKey();
    return _ing382Reject('settle',
      '这一回核对的工时费没能付出去，核对没办成，钱一分没动，稍后再试。',
      { storeId: String(store.id), trackKey: track.key });
  }
  st = _ing382Peek() || st;
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'ingredient382-' + seq, docNo: docNo, kind: 'check',
    kindName: '赛道食材清单核对',
    storeId: String(store.id), storeName: view.store.name,
    trackKey: track.key, trackName: track.name,
    calledBefore: view.summary.calledCount,
    stockBefore: view.summary.stockCount,
    missingBefore: view.summary.missingCount,
    feeYuan: step.feeYuan, cashBefore: cashBefore,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ing382Peek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ing382RecordAlive(docNo)) {
    var refunded = _ing382RefundCompany(step.feeYuan, docNo, store.id + '|' + track.key);
    undoKey();
    _ing382Confirm = '';
    return _ing382Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: String(store.id), trackKey: track.key });
  }
  _ing382Confirm = '';
  _ing382SelStore = String(store.id);
  _ing382SelTrack = track.key;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('供应链中心', '仓管老周',
        view.store.name + '照' + track.name + '赛道把食材清单核对了一遍，' +
        '菜单调用 ' + view.summary.calledCount + ' 味、仓里没登记 ' +
        view.summary.missingCount + ' 味，工时费 ' +
        _ing382Money(step.feeYuan) + '（单号 ' + docNo + '）。',
        '经营');
    }
  } catch (e) {}
  _ing382Msg = '✓ ' + _ing382Date(today) + '，' + view.store.name + '照' +
    track.name + '赛道核对了食材清单（单号 ' + docNo + '），工时费 ' +
    _ing382Money(step.feeYuan) + ' 已从公司现金出；菜单调用 ' +
    view.summary.calledCount + ' 味、仓里没登记 ' +
    view.summary.missingCount + ' 味，' +
    _ing382Date(today + _ing382Params.coolDays) +
    '回看当时与眼下对照。同一家店同一赛道隔七天再核对下一回。';
  return {
    ok: true, docNo: docNo, kind: 'check',
    kindName: '赛道食材清单核对',
    storeId: String(store.id), storeName: view.store.name,
    trackKey: track.key, trackName: track.name,
    calledBefore: view.summary.calledCount,
    stockBefore: view.summary.stockCount,
    missingBefore: view.summary.missingCount,
    feeYuan: step.feeYuan, cashBefore: cashBefore,
    dateTxt: _ing382Date(today), basis: basis, msg: _ing382Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function ingredient382Act(act, arg, confirmed) {
  if ((act === 'check' || act === '赛道食材清单核对' || act === '清单核对') &&
      arg && typeof arg === 'object') {
    return ingredient382Check(arg.storeId,
      arg.track != null ? arg.track : arg.trackKey, confirmed === true);
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，主库慢慢看。' };
}

/* ---------- 卡片：集团食材主库（只看不落键） ---------- */
function _ing382BtnStyle(disabled, active) {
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
function _ing382HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ing382SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ing382RowHtml(label, amountTxt, note, danger) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ing382Esc(label) +
    (note ? ' <span style="' + _ing382SubStyle() + '">' +
      _ing382Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:' +
    (danger ? '#F1948A' : '#E8C87E') + '">' +
    _ing382Esc(amountTxt) + '</span></div>';
}
function ingredient382CardHTML() {
  var view = ingredient382View();
  var enc = function (v) { return _ing382Esc(encodeURIComponent(String(v))); };
  var html = '<div class="ingredient382-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ing382SubStyle() + '">' +
    '仓管老周把集团食材主库摆开看：通用食材一份档案各赛道共用，' +
    '十二个赛道再各补自己特有的那一截；门店照在售菜单调用，不重复建档。' +
    '规划区间都是自家规划参考，不是行业标准，也不是现账已经建好的数。' +
    '</div>';
  if (_ing382Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ing382Esc(_ing382Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ing382Esc(view.text) + '</div>';
  /* 选店 */
  html += '<div style="' + _ing382HeadStyle() + '">◆ 选一家店看</div>';
  if (!view.stores.length) {
    html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，选店先空着，不编哪家店。</div>';
  }
  html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
  var storesShown = (_ing382ShowAllStores && view.allStores)
    ? view.allStores : view.stores;
  if (view.allStores && view.allStores.length > view.stores.length) {
    html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
      (_ing382ShowAllStores
        ? '一共 ' + view.allStores.length + ' 家店，全摆出来了。'
        : '先摆前 ' + view.stores.length + ' 家店，还有 ' +
          (view.allStores.length - view.stores.length) +
          ' 家没摆出来。') + '</div>';
    html += '<button type="button" data-ing382-act="moreStores" style="' +
      _ing382BtnStyle(false, _ing382ShowAllStores) + '">' +
      (_ing382ShowAllStores
        ? '收起，只看前 ' + view.stores.length + ' 家店'
        : '展开全部 ' + view.allStores.length + ' 家店，挨个都能选') +
      '</button>';
  }
  storesShown.forEach(function (s) {
    var active = !!(view.store && s.id === view.store.id);
    html += '<button type="button" data-ing382-act="selStore|' + enc(s.id) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ing382BtnStyle(false, active) + '">' +
      (active ? '● ' : '◆ ') + _ing382Esc(s.name) +
      (s.open ? '' : '（没在营业）') + '</button>';
  });
  html += '</div>';
  if (!view.summary) {
    view.missing.forEach(function (m) {
      html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
        _ing382Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  /* 十二赛道目录 */
  html += '<div style="' + _ing382HeadStyle() + '">☰ 十二赛道目录</div>';
  html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
  view.tracks.forEach(function (t) {
    html += '<button type="button" data-ing382-act="selTrack|' + enc(t.key) +
      '" aria-pressed="' + (t.selected ? 'true' : 'false') + '" style="' +
      _ing382BtnStyle(false, t.selected) + '">' +
      (t.selected ? '● ' : '◆ ') + _ing382Esc(t.name) +
      (t.isStoreKind ? '（这家店的业态）' : '') + '</button>';
  });
  html += '</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ing382Esc(view.track.name) + '专属库先补：' +
    _ing382Esc(view.track.kinds.join('、')) + '。' +
    _ing382Esc(view.track.note) +
    '目录是规划，现账建了几味以下面读数为准。</div>';
  /* 主库规划与单店规划 */
  var plan = view.plan;
  html += '<div style="' + _ing382HeadStyle() + '">▲ 规划盘子（规划参考）</div>';
  html += '<div style="display:flex;flex-wrap:wrap;gap:8px;min-width:0">';
  [['主库规划', plan.mainLow + ' 到 ' + plan.mainHigh + ' 种'],
   ['现账已建档', plan.builtCount + ' 味'],
   ['离下限还差', plan.gapToMainLow + ' 味'],
   ['单店规划', plan.storeLow + ' 到 ' + plan.storeHigh + ' 种'],
   ['菜单调用', plan.calledCount + ' 味'],
  ].forEach(function (tile) {
    html += '<div style="box-sizing:border-box;flex:1 1 130px;min-width:0;' +
      'padding:8px;border-radius:12px;' +
      'border:1px solid rgba(216,178,106,.35);' +
      'background:rgba(216,178,106,.08)">' +
      '<div style="' + _ing382SubStyle() + '">' + _ing382Esc(tile[0]) +
      '</div><div style="font-weight:800;overflow-wrap:anywhere">' +
      _ing382Esc(tile[1]) + '</div></div>';
  });
  html += '</div>';
  plan.mainParts.forEach(function (p) {
    html += _ing382RowHtml('主库 · ' + p.name,
      p.low + ' 到 ' + p.high + ' 种', '规划参考', false);
  });
  plan.storeParts.forEach(function (p) {
    html += _ing382RowHtml('单店 · ' + p.name,
      p.low + ' 到 ' + p.high + ' 种', '规划参考', false);
  });
  html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
    _ing382Esc(plan.note) +
    '同一食材多赛道共用只建一份档案，统一编号去重，不简单相加。</div>';
  /* 通用库六类现账 */
  html += '<div style="' + _ing382HeadStyle() + '">☰ 通用库六类（现账）</div>';
  view.generalCats.forEach(function (c) {
    html += _ing382RowHtml(c.name,
      '已建档 ' + c.builtCount + ' 味',
      '菜单调用 ' + c.calledCount + ' 味' +
      (c.examples.length ? '，如 ' + c.examples.join('、') : ''),
      false);
  });
  /* 门店按菜单调用 */
  var sum = view.summary;
  html += '<div style="' + _ing382HeadStyle() + '">◆ ' +
    _ing382Esc(view.store.name) + '按菜单调用</div>';
  html += _ing382RowHtml('菜单调用', sum.calledCount + ' 味',
    '在售 ' + sum.dishCount + ' 道菜的配方并集', false);
  html += _ing382RowHtml('仓里登记', sum.stockCount + ' 味',
    '全公司共用一仓', false);
  html += _ing382RowHtml('菜单用到仓里没登记', sum.missingCount + ' 味',
    sum.missingNames.length ? sum.missingNames.join('、') : '都登记了',
    sum.missingCount > 0);
  html += _ing382RowHtml('仓里有菜单没用上', sum.notCalledCount + ' 味',
    '先备着，上新菜再调用', false);
  /* 选食材看五层级 */
  html += '<div style="' + _ing382HeadStyle() + '">▲ 点一味看五层级</div>';
  if (!view.invNames.length) {
    html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
      '现账还没有食材，五层级先空着，不编品种。</div>';
  }
  html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
  view.invNames.forEach(function (inv) {
    var active = inv === view.selInv;
    html += '<button type="button" data-ing382-act="selInv|' + enc(inv) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ing382BtnStyle(false, active) + '">' +
      (active ? '● ' : '◆ ') + _ing382Esc(inv) + '</button>';
  });
  html += '</div>';
  if (view.summary && view.summary.builtCount > view.invNames.length) {
    html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
      '现账一共 ' + view.summary.builtCount + ' 味，先摆 ' +
      view.invNames.length + ' 味，还有 ' +
      (view.summary.builtCount - view.invNames.length) +
      ' 味没摆出来。</div>';
  }
  if (view.sel) {
    html += '<div style="' + _ing382HeadStyle() + '">☰ ' +
      _ing382Esc(view.sel.inv) + '的五层级</div>';
    view.sel.layers.forEach(function (sec) {
      html += '<div style="' + _ing382HeadStyle() + '">' +
        _ing382Esc(sec.name) + '</div>';
      sec.rows.forEach(function (pair) {
        html += _ing382RowHtml(pair[0], pair[1], '', false);
      });
    });
  }
  /* 这一串 */
  html += '<div style="' + _ing382HeadStyle() + '">☰ 从赛道到核对这一串</div>';
  view.chain.forEach(function (s) {
    html += _ing382RowHtml(s.label, s.value, '', false);
    html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
      _ing382Esc(s.text) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
      _ing382Esc(m) + '</div>';
  });
  /* 干预一层 */
  html += '<div style="' + _ing382HeadStyle() + '">¥ 亲手干预 · ' +
    _ing382Esc(view.store.name) + '照' + _ing382Esc(view.track.name) +
    '赛道核对清单</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '请仓管和厨师长照菜单逐味核对，工时费 ' +
    _ing382Money(view.step.feeYuan) +
    ' 真扣公司现金一处、留单号凭证；不扣仓里量、不改售价、不改配方，' +
    '七天后回看当时与眼下对照。' +
    (view.lastCheckTxt
      ? '上回' + _ing382Esc(view.lastCheckTxt) + '核对过' +
        (view.nextCheckTxt
          ? '，' + _ing382Esc(view.nextCheckTxt) + '之后再核对' : '') + '。'
      : '') +
    '</div>';
  var confirming = _ing382Confirm === view.store.id + ':' + view.track.key;
  html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
  if (confirming && view.step.can) {
    html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
      'overflow-wrap:anywhere">真要照' + _ing382Esc(view.track.name) +
      '赛道核对吗？工时费 ' + _ing382Money(view.step.feeYuan) +
      ' 真扣公司现金一处。</span>';
    html += '<button type="button" data-ing382-act="yes|' +
      enc(view.store.id) + '|' + enc(view.track.key) + '" style="' +
      _ing382BtnStyle(false, true) + '">¥ 就这样办</button>';
    html += '<button type="button" data-ing382-act="no" style="' +
      _ing382BtnStyle(false, false) + '">✦ 再想想</button>';
  } else {
    html += '<button type="button" data-ing382-act="ask"' +
      (view.step.can ? '' : ' disabled') + ' style="' +
      _ing382BtnStyle(!view.step.can, false) + '">¥ 核对' +
      _ing382Esc(view.track.name) + '赛道食材清单 · 工时费 ' +
      _ing382Money(view.step.feeYuan) + '</button>';
  }
  html += '</div>';
  html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
    '公司现金眼下 ' +
    (view.cashYuan == null ? '暂缺' : _ing382Money(view.cashYuan)) +
    '；' + _ing382Esc(view.step.why) + '。</div>';
  /* 流水与回看一层 */
  html += '<div style="' + _ing382HeadStyle() + '">☰ 核对流水与七天回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ing382Esc(view.review.text) + '</div>';
  if (!view.history.length) {
    html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
      '还没有核对流水，亲手核对一回，这里就会留单号。</div>';
  }
  if (view.history.length > 6) {
    html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ing382SubStyle() + ';padding:2px 0">' +
      _ing382Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function ingredient382Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ing382Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) {
      root.innerHTML = ingredient382CardHTML();
      ingredient382Bind(root);
    }
  };
  root.querySelectorAll('[data-ing382-act]').forEach(function (b) {
    if (b._ing382Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ing382Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ing382-act') || '');
      var parts = act.split('|');
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      var view = ingredient382View();
      var r = null;
      if (act === 'moreStores') {
        _ing382ShowAllStores = !_ing382ShowAllStores;
        done('');
        return;
      } else if (parts[0] === 'selStore') {
        _ing382SelStore = decode(parts[1]);
        _ing382Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'selTrack') {
        _ing382SelTrack = decode(parts[1]);
        _ing382Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'selInv') {
        _ing382SelInv = decode(parts[1]);
        _ing382Confirm = '';
        done('');
        return;
      } else if (act === 'ask' && view.store && view.track) {
        r = ingredient382Check(view.store.id, view.track.key);
        if (!r || !r.needConfirm) _ing382Confirm = '';
      } else if (parts[0] === 'yes') {
        /* 确认钮带着店与赛道（v3.85 深查）：须与先问一句时
         * 记下的那家店那条赛道对上才真办，旧钮/串店不付钱。 */
        var yesStore = decode(parts[1]);
        var yesTrack = decode(parts[2]);
        if (!yesStore || !yesTrack ||
            _ing382Confirm !== yesStore + ':' + yesTrack) {
          _ing382Confirm = '';
          done('先认清是哪家店、哪条赛道再确认，钱一分没动。');
          return;
        }
        r = ingredient382Check(yesStore, yesTrack, true);
        _ing382Confirm = '';
      } else if (act === 'no') {
        _ing382Confirm = '';
        done('先不核对，清单照菜单调用着，仓里没登记的几味先记在心里。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function ingredient382Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>集团食材主库</h4><div id="ingredient382CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#ingredient382CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = ingredient382CardHTML();
    ingredient382Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 集团食材主库结束 v3.82 ================= */
