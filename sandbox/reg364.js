/* ================= 合规与食品安全中心（sandbox/reg364.js）v3.64 =================
 * 市场监督管理第一步深化：老板选一家店，先看清这家店归
 * 市、区、基层所哪三级市场监管管，再翻这家店的食品安
 * 全档案——食品经营许可证、员工健康证、供应商进货追
 * 溯、自查整改、冷藏留样临期各挂着什么事；监管那边有
 * 线索或案件的，把线索、核查、立案、调查、告知、决定
 * 六步走到哪一步、可能有哪几种结果摆在眼前。机构按自
 * 己的计划办事，企业只能配合检查、提交材料、安排整改，
 * 卡上没有指挥机构的入口。
 *
 * 读数从哪来（只读现账，不另造一本）：
 *   - 三级辖区按门店账上的城市、所在区、商圈归属派生：
 *     市级是所在城市的市场监督管理局，区级是所在区的市
 *     场监督管理局，基层所落到门店所在的区与商圈一带。
 *     门店账上没记城市、没记所在区，就逐级明说暂缺，不
 *     编区名、不编所名。商圈名里带区名的（如天河区珠江
 *     新城）照账面认区，只有商圈名没区名的，区级暂缺、
 *     基层所只说在哪个商圈一带。
 *   - 食安档案读门店合规现账 compliance360View：许可证
 *     与健康证到期、食安事项、整体风险、监管提示与在办
 *     案件都照原账摆；健康证在证照与食安两边是同一张
 *     证，只算一回。供应商追溯另窥采购单现账
 *     cross.supply356 里这家店最近一笔进货（向谁进、进
 *     的什么、哪天、单号多少），没有进货单就明说追溯账
 *     暂缺，不编供应商。合规现账不在场，档案逐项暂缺。
 *   - 风险分级低 / 中 / 高照合规现账的整体一档翻译（平
 *     稳与留意为低、挂着事为中、要紧为高），不另算分、
 *     不加权。分级只决定监管盯得紧不紧——巡查排多密、
 *     抽检先查谁，不是处罚依据；罚不罚、罚多少，只看
 *     查实认定的事实。账缺判不了就明说暂缺，不把没记上
 *     的事当低风险。
 *   - 投诉不等于违法：顾客投诉只是线索，监管核查后可能
 *     未发现违法、不予立案，也可能查实问题责令整改、依
 *     法处罚。案件六步与多结果照监管现账 cross.gov352
 *     原账摆（只读原账，不替监管结案、不改认定）；本卡
 *     不下认定、不改健康分与顾客评分。
 *
 * 亲手动作两件（经现有出口，单一出口防双计）：
 *   - 安排内部巡检：就是门店合规那边的食安检测，复用
 *     compliance360FoodTest 一处出口真扣公司现金、带凭
 *     证、挂店号、同店冷却防刷，本卡不另扣一遍、不另造
 *     价钱。合规现账不在场就明说办不了，钱一分不动。
 *   - 提交整改材料：把这家店眼下挂着的事（在办案件、证
 *     照食安问题）整理成一份材料交上去，留凭证、记日
 *     子，同店七天内只交一回，交材料本身不花钱。材料交
 *     上去只是配合，认定、复查、结案仍由监管那边按程
 *     序办，本卡不改案件状态、不替机构作决定。眼下没挂
 *     着事的店不白交材料。
 *   - 拒绝零副作用：假店、店没营业、依据暂缺、没挂着
 *     事、冷却没到、现金不够，一律整笔不动——不扣钱、
 *     不落键、不留半张凭证。
 * 状态挂 GAME.state.cross.reg364（随全量克隆进存档，存
 * 档格式仍为 1），懒种子：只看卡、选店、内部巡检都不
 * 落本卡的键，第一次真提交整改材料才落键；旧档没有这
 * 一格照常打开，开局零变化。读档清洗只认白名单字段，
 * 原型键和多余格子写不进来，未来的日子收回，凭证封顶。
 * 文案只写游戏世界的事，日期一律年月日，按钮不小于
 * 44px，状态带字带形不只靠颜色，卡面深玻璃、暖象牙、
 * 墨绿、黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 compliance360.js 与 gov352.js 之
 *     后（档案与案件读那两本现账），不在场也守卫降级、
 *     明说暂缺。采购单现账只窥视已有账，无顺序要求。
 *   - 界面：总部总览或法务合规中心挂 reg364Mount(el) 一
 *     行（自带选店与两项动作，第二个参数可给店id、第三
 *     个给整页重画回调）；或摆 reg364CardHTML(店id) 后
 *     reg364Bind(box, 重画函数) 绑按钮。只读数据调
 *     reg364View(店id)，动作调 reg364Act('inspect' /
 *     'submit', 店id, opts)，或 reg364Inspect(店id, opts)
 *     / reg364Submit(店id, opts)。
 *   - 日界：不需要。到期、冷却、案件步数都是看卡时按日
 *     子与原账现算。
 *   - 读档后调 reg364Restore(存档里的 cross.reg364，旧
 *     档传 undefined 清残留)。
 * 函数名查重：reg364 / _reg364 前缀在 sandbox 内无重名
 * （2026-12-17 grep 核过，node_modules 除外）。 */
var _reg364Params = {
  submitCoolDays: 7,     /* 同店提交整改材料冷却 */
  entryCap: 80,          /* 本卡台账留最近这么多张凭证 */
  storeCap: 2000,
  summaryCap: 300,       /* 全店风险汇总最多数这么多家 */
};
var _reg364Stages = ['线索', '核查', '立案', '调查', '告知', '决定'];
var _reg364KindNames = {
  food: '食品安全', complaint: '消费者投诉', fire: '消防隐患',
};
var _reg364SelStore = null; /* 卡上点选的门店，只存页面变量 */
var _reg364Msg = '';

/* ---------- 小工具 ---------- */
function _reg364Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _reg364Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _reg364BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _reg364OkStoreId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_reg364BadId(id);
}
function _reg364Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _reg364Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _reg364Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _reg364Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _reg364Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _reg364LevelTxt(level) {
  if (level == null) return '? 暂缺';
  return ['● 平稳', '▲ 留意', '▲ 挂着事', '✕ 要紧'][level] || '? 暂缺';
}
function _reg364Str(v, cap) {
  return (typeof v === 'string') ? v.trim().slice(0, cap || 40) : '';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _reg364HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.reg364 &&
      typeof GAME.state.cross.reg364 === 'object' &&
      !Array.isArray(GAME.state.cross.reg364));
  } catch (e) { return false; }
}
function _reg364Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, stores: {}, entries: [] };
}
/* 坏档清洗：只认白名单字段，日子收回今天之前，原型键和多
 * 余格子一律丢掉，凭证去重封顶。只清洗已有状态，不给旧
 * 档添格。 */
function _reg364Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _reg364Day();
  var dayOr0 = function (v) {
    var n = Math.round(_reg364Num(v, 0, 100000, 0));
    return n > today ? 0 : n;
  };
  var stores = {};
  var _realIds365 = null;
  try { var _l365 = GAME.state.stores.list; if (Array.isArray(_l365) && _l365.length) { _realIds365 = {}; _l365.forEach(function (s) { if (s) _realIds365[String(s.id)] = 1; }); } } catch (e) {}
  var rawS = (st.stores && typeof st.stores === 'object' && !Array.isArray(st.stores))
    ? st.stores : {};
  Object.keys(rawS).slice(0, 4000).forEach(function (k) {
    if (Object.keys(stores).length >= _reg364Params.storeCap) return;
    var o = rawS[k];
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (!_reg364OkStoreId(o.storeId)) return;
    var key = String(o.storeId);
    if (stores[key]) return;
    if (_realIds365 && !_realIds365[key]) return;
    stores[key] = {
      storeId: o.storeId,
      lastSubmitDay: dayOr0(o.lastSubmitDay),
      submitCount: Math.round(_reg364Num(o.submitCount, 0, 10000, 0)),
    };
  });
  var seen = Object.create(null);
  var entries = [];
  /* 全量验真、去重、排序后再截 entryCap：不先截一段，
   * 免得前面堆假记录把后面的真记录挤掉。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    if (!docNo || o.kind !== 'submit' || seen[docNo] ||
        !_reg364OkStoreId(o.storeId)) return;
    seen[docNo] = true;
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: 'submit',
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      day: Math.min(today, Math.round(_reg364Num(o.day, 0, 100000, 0))),
      basis: String(o.basis || '').slice(0, 300),
    });
  });
  entries.sort(function (a, b) { return b.day - a.day; });
  if (entries.length > _reg364Params.entryCap) {
    entries = entries.slice(0, _reg364Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    var m = /-(\d+)$/.exec(o.docNo);
    if (m) seqSeen = Math.max(seqSeen, +m[1]);
  });
  return {
    v: 1,
    seq: Math.max(seqSeen,
      Math.round(_reg364Num(st.seq, 0, 1000000, entries.length))),
    engagedDay: Math.min(today,
      Math.round(_reg364Num(st.engagedDay, 0, 100000, 0))),
    stores: stores, entries: entries,
  };
}
function _reg364Peek() {
  if (!_reg364HasState()) return null;
  try {
    var clean = _reg364Clean(GAME.state.cross.reg364);
    if (clean) GAME.state.cross.reg364 = clean;
    return clean;
  } catch (e) { return null; }
}
function _reg364Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_reg364HasState()) {
    GAME.state.cross.reg364 = _reg364Blank(_reg364Day());
  }
  return _reg364Peek();
}
/* 读档后以存档为准：传存档里的 reg364，旧档传 undefined
 * 删掉残留，不串档。 */
function reg364Restore(saved) {
  if (arguments.length === 0) return _reg364Peek();
  _reg364Msg = ''; _reg364SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.reg364 =
      _reg364Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.reg364;
  }
  return _reg364Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _reg364Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_reg364BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _reg364Store(storeId) {
  var list = _reg364Stores();
  if (storeId == null || storeId === '') {
    var found = null;
    list.forEach(function (s) {
      if (String(s.id) === String(_reg364SelStore)) found = s;
    });
    return found || list[0] || null;
  }
  var hit = null;
  list.forEach(function (s) { if (String(s.id) === String(storeId)) hit = s; });
  return hit;
}
/* 合规现账：读 compliance360View，读不到返回 null 明说暂缺。
 * 它本身只看不落键，本卡不替它办事。 */
function _reg364ComplianceView(store) {
  try {
    if (typeof compliance360View !== 'function') return null;
    var v = compliance360View(store.id);
    return (v && v.store && Array.isArray(v.licenses)) ? v : null;
  } catch (e) { return null; }
}
/* 供应商追溯：只窥采购单现账原账，不调会补种子的入口，
 * 不改那本账；这家店最近一笔进货就是追溯的凭据。 */
function _reg364SupplierTrace(store, today) {
  var item = {
    key: 'supplier', name: '供应商追溯', known: false,
    level: null, levelTxt: _reg364LevelTxt(null),
    supName: '', inv: '', docNo: '', day: null, dateTxt: '暂缺',
    text: '这家店供应商进货的账暂缺，进货台账与索证索票还没记进来，' +
      '先不编供应商，等采购单记进来再看。',
  };
  var raw = null;
  try {
    raw = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.supply356 : null;
  } catch (e) { raw = null; }
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.orders)) return item;
  var best = null;
  raw.orders.forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (String(o.storeId) !== String(store.id)) return;
    var day = Math.round(_reg364Num(o.day, 0, 100000, 0));
    var supName = _reg364Str(o.supName, 40);
    var inv = _reg364Str(o.inv, 40);
    if (!supName || !inv || day < 1 || day > today) return;
    if (!best || day > best.day) {
      best = { supName: supName, inv: inv, day: day,
        docNo: String(o.docNo || '').slice(0, 32) };
    }
  });
  if (!best) return item;
  item.known = true;
  item.supName = best.supName;
  item.inv = best.inv;
  item.docNo = best.docNo;
  item.day = best.day;
  item.dateTxt = _reg364Date(best.day);
  item.text = '最近一笔进货是' + item.dateTxt + '向' + best.supName +
    '进的' + best.inv +
    (best.docNo ? '（采购单 ' + best.docNo + '）' : '') +
    '，索证索票与进货台账以这张单为准，查追溯先对这张单。';
  return item;
}
/* 监管案件原账：只读 cross.gov352，不调 gov352View，免得
 * 看卡顺手替监管复查结案、退罚款、改健康分。 */
function _reg364RawCases(store) {
  var raw = null;
  try {
    raw = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.gov352 : null;
  } catch (e) { raw = null; }
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cases)) return null;
  var today = _reg364Day();
  var out = [];
  raw.cases.forEach(function (c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return;
    if (String(c.storeId) !== String(store.id)) return;
    if (!_reg364KindNames[c.kind]) return;
    if (['ordered', 'rectifying', 'closed'].indexOf(c.status) < 0) return;
    var dayOr0 = function (v) {
      var n = Math.round(_reg364Num(v, 0, 100000, 0));
      return n > today ? 0 : n;
    };
    out.push({
      id: String(c.id || '').slice(0, 32), kind: c.kind,
      status: c.status,
      severity: c.severity === 'serious' ? 'serious' : 'general',
      fineYuan: Math.round(_reg364Num(c.fine, 0, 5000000, 0)),
      orderedDay: dayOr0(c.orderedDay),
      rectifyDay: dayOr0(c.rectifyDay),
      reviewDay: Math.round(_reg364Num(c.reviewDay, 0, 100000, 0)),
      closedDay: dayOr0(c.closedDay),
      appealed: !!c.appealed, appealWon: !!c.appealWon,
      refundYuan: Math.round(_reg364Num(c.refund, 0, 5000000, 0)),
    });
  });
  return out;
}

/* ---------- 三级辖区（按城市、所在区、商圈归属） ---------- */
function _reg364CityOf(store) {
  return _reg364Str(store.city, 20).replace(/市$/, '');
}
function _reg364DistrictOf(store) {
  var raw = _reg364Str(store.district, 20) ||
    _reg364Str(store.districtName, 20);
  if (raw) {
    var m = /^(.+?[区县])/.exec(raw);
    return m ? m[1] : raw;
  }
  var zone = _reg364Str(store.zone, 40);
  var zm = /^(.+?区)/.exec(zone);
  return zm ? zm[1] : '';
}
function _reg364ZoneOf(store) {
  var zone = _reg364Str(store.zone, 40);
  if (!zone || zone === _reg364CityOf(store) ||
      zone === _reg364CityOf(store) + '市') return '';
  return zone;
}
function _reg364Jurisdiction(store) {
  var city = _reg364CityOf(store);
  var district = _reg364DistrictOf(store);
  var zone = _reg364ZoneOf(store);
  var storeName = String(store.name || '这家店');
  var tiers = [];
  if (city) {
    tiers.push({
      level: '市级', known: true,
      name: city + '市市场监督管理局',
      text: '管' + city + '市全市的食品安全、价格、广告和消费者权益，' +
        '抽检计划与投诉核查由市局统筹，餐饮门店是日常盯着的重点。',
    });
  } else {
    tiers.push({
      level: '市级', known: false, name: '市市场监督管理局（归属暂缺）',
      text: storeName + '账上没记所在城市，归哪个市局管暂缺，先不编。',
    });
  }
  if (city && district) {
    tiers.push({
      level: '区级', known: true,
      name: city + '市' + district + '市场监督管理局',
      text: '管' + district + '辖区里的餐饮门店，许可证核发、日常检查' +
        '与投诉处理多半先到区局，' + storeName + '在它的辖区里。',
    });
  } else {
    tiers.push({
      level: '区级', known: false, name: '区市场监督管理局（归属暂缺）',
      text: storeName + '账上没记所在区' +
        (zone ? '（只记了商圈「' + zone + '」）' : '') +
        '，归哪个区局管暂缺，先不编区名，把门店所在区记进来再看。',
    });
  }
  if (city && district) {
    var zoneCore = zone.replace(/^.+?区/, '').replace(/商圈$/, '');
    var baseCore = zoneCore || district.replace(/[区县]$/, '');
    tiers.push({
      level: '基层所', known: true,
      name: city + '市' + district + '市场监督管理局' + baseCore + '监管所',
      text: '管' + district + (zone ? '「' + zone + '」' : '') +
        '一带门店的日常巡查，健康证、进货台账与后厨卫生逐项看，' +
        '食品安全的小事先到它这儿，查实了再往区局报。',
    });
  } else if (zone) {
    tiers.push({
      level: '基层所', known: false,
      name: '基层监管所（' + zone + '一带）',
      text: storeName + '在「' + zone + '」商圈，日常巡查归这一带的' +
        '基层监管所；所在区还没记上，正式所名暂缺，先不编。',
    });
  } else {
    tiers.push({
      level: '基层所', known: false, name: '基层监管所（归属暂缺）',
      text: storeName + '账上没记所在区与商圈，归哪个基层所巡查暂缺，先不编。',
    });
  }
  var knownCount = tiers.filter(function (t) { return t.known; }).length;
  return {
    city: city, district: district, zone: zone, tiers: tiers,
    knownCount: knownCount,
    text: storeName + '的三级辖区：' +
      tiers.map(function (t) {
        return t.level + (t.known ? t.name : '暂缺');
      }).join('、') + '。' +
      (knownCount < 3
        ? '账上没记全的逐级标了暂缺，不编区名所名。'
        : '日常巡查先到基层所，投诉核查与抽检由区局、市局统筹。'),
  };
}
/* 全店辖区汇总：按城市、所在区、商圈归组数店，不编归属。 */
function _reg364Jurisdictions() {
  var groups = Object.create(null), order = [];
  _reg364Stores().slice(0, 1000).forEach(function (s) {
    var city = _reg364CityOf(s), district = _reg364DistrictOf(s);
    var zone = _reg364ZoneOf(s);
    var key = city + '|' + district + '|' + zone;
    if (!groups[key]) {
      groups[key] = { city: city, district: district, zone: zone,
        storeCount: 0, storeNames: [] };
      order.push(key);
    }
    groups[key].storeCount++;
    if (groups[key].storeNames.length < 6) {
      groups[key].storeNames.push(String(s.name || '没名字的店'));
    }
  });
  var out = order.map(function (k) {
    var g = groups[k];
    g.text = (g.city ? g.city + '市' : '城市暂缺') +
      (g.district ? g.district : '所在区暂缺') +
      (g.zone ? '·' + g.zone : '') + '：' + g.storeCount + ' 家店';
    return g;
  });
  out.sort(function (a, b) {
    return b.storeCount - a.storeCount ||
      (a.text < b.text ? -1 : a.text > b.text ? 1 : 0);
  });
  return out.slice(0, 50);
}

/* ---------- 食安档案与风险分级 ---------- */
function _reg364Archive(store, cv, today) {
  var items = [];
  var licOf = function (key) {
    var hit = null;
    if (cv) cv.licenses.forEach(function (l) { if (l.key === key) hit = l; });
    return hit;
  };
  var licItem = function (srcKey, key, name, extra) {
    var lic = licOf(srcKey);
    if (!lic) {
      return { key: key, name: name, known: false, level: null,
        levelTxt: _reg364LevelTxt(null), expiryTxt: '暂缺',
        text: '这家店' + name + '的账暂缺，先不编到期日，等证照记进来再看。' };
    }
    return { key: key, name: name, known: !!lic.known,
      level: lic.level, levelTxt: lic.levelTxt,
      expiryTxt: lic.expiryTxt, statusTxt: lic.statusTxt,
      daysLeft: lic.daysLeft, fineDueYuan: lic.fineDueYuan,
      text: lic.text + (extra || '') };
  };
  items.push(licItem('food', 'license', '食品经营许可证'));
  items.push(licItem('health', 'health', '员工健康证',
    '这张证与食安事项里的人员健康证是同一张，只算一回。'));
  items.push(_reg364SupplierTrace(store, today));
  /* 自查整改：上回食安检测办没办、下回哪天到期，照合规现账。 */
  var self = { key: 'selfcheck', name: '自查整改', known: false,
    level: null, levelTxt: _reg364LevelTxt(null),
    text: '这家店自查整改的账暂缺，先不编办没办过，等合规那边的事记进来再看。' };
  if (cv && cv.actions && cv.actions.foodTest) {
    var ft = cv.actions.foodTest;
    var hanging = (cv.foodRisks || []).filter(function (r) {
      return r.known && r.level >= 2 && r.key !== 'cert';
    }).map(function (r) { return r.name; });
    self.known = cv.riskScore != null || !!ft.lastDay;
    self.lastTxt = ft.lastTxt;
    self.nextTxt = ft.nextTxt;
    self.text = self.known
      ? '上回食安检测' + (ft.lastDay
          ? ft.lastTxt + '办的，下回' + ft.nextTxt + '到期'
          : '还没办过') +
        (hanging.length
          ? '；眼下挂着事的是' + hanging.join('、') + '，自查先盯这几项，改完留好记录。'
          : '；食安事项眼下没挂要紧事，日常自查照常做、记录留好。')
      : '这家店食安风险的账暂缺，自查整改先判不了，等巡检与证照记进来再看。';
  }
  items.push(self);
  /* 冷藏、留样、临期：照食安事项原账摆，健康证不在这里重复。 */
  var dailyRisks = cv ? (cv.foodRisks || []).filter(function (r) {
    return r.key !== 'cert';
  }) : [];
  var dailyKnown = dailyRisks.filter(function (r) { return r.known; });
  var dailyLevel = dailyKnown.length
    ? Math.max.apply(null, dailyKnown.map(function (r) { return r.level; }))
    : null;
  items.push({
    key: 'daily', name: '冷藏留样与临期食材',
    known: dailyKnown.length > 0, level: dailyLevel,
    levelTxt: _reg364LevelTxt(dailyLevel),
    text: dailyRisks.length
      ? dailyRisks.map(function (r) { return r.name + '：' + r.text; }).join('')
      : '这家店冷藏温度、食品留样、临期食材的账暂缺，先判不了，不编风险。',
  });
  return items;
}
function _reg364GradeOf(cv) {
  if (!cv || cv.overallLevel == null) return null;
  return cv.overallLevel >= 3 ? '高' : cv.overallLevel >= 2 ? '中' : '低';
}
function _reg364Risk(store, cv) {
  var grade = _reg364GradeOf(cv);
  var disclaimer = '风险分级只决定监管盯得紧不紧——巡查排多密、抽检先查谁，' +
    '不是处罚依据；罚不罚、罚多少，只看查实认定的事实。';
  if (!grade) {
    return { grade: null, gradeTxt: '? 暂缺', known: false,
      basisTxt: '这家店证照与食安的账暂缺，风险分级先判不了，不把没记上的事当低风险。',
      disclaimer: disclaimer,
      text: '风险分级暂缺。' + disclaimer };
  }
  var basis = '照合规现账整体一档定的：整体' + cv.overallTxt +
    (cv.expiredCount ? '，有 ' + cv.expiredCount + ' 张证已经过期' : '') +
    (cv.due30Count ? '，有 ' + cv.due30Count + ' 张证三十天内到期' : '') +
    '，食安风险' + (cv.riskScore == null ? '暂缺'
      : '约 ' + cv.riskScore + '（' + cv.riskLevelName + '）') +
    (cv.worstRisk && cv.worstRisk.level > 0
      ? '，最要紧的是' + cv.worstRisk.name : '') + '。';
  var watch = grade === '高'
    ? '这一档监管盯得最紧，巡查与抽检多半先到这家店，先把挂着的事改完。'
    : grade === '中'
      ? '这一档巡查会排得密一些，挂着的事别拖，改完留好记录。'
      : '这一档照常巡查，把卫生、证照与进货台账的日常做扎实就是。';
  return { grade: grade,
    gradeTxt: (grade === '高' ? '✕ ' : grade === '中' ? '▲ ' : '● ') +
      grade + '风险',
    known: true, basisTxt: basis, disclaimer: disclaimer,
    text: '风险分级' + grade + '。' + basis + watch + disclaimer };
}
function _reg364RiskSummary() {
  var sum = { low: 0, mid: 0, high: 0, unknown: 0, total: 0, text: '' };
  var list = _reg364Stores().slice(0, _reg364Params.summaryCap);
  list.forEach(function (s) {
    sum.total++;
    var grade = _reg364GradeOf(_reg364ComplianceView(s));
    if (grade === '高') sum.high++;
    else if (grade === '中') sum.mid++;
    else if (grade === '低') sum.low++;
    else sum.unknown++;
  });
  sum.text = sum.total
    ? '全店风险分级：低 ' + sum.low + ' 家、中 ' + sum.mid + ' 家、高 ' +
      sum.high + ' 家' +
      (sum.unknown ? '，还有 ' + sum.unknown + ' 家账暂缺判不了' : '') +
      '。分级只排监管盯的先后，不是处罚依据。'
    : '眼下还没有门店，风险分级等第一家店开起来再看。';
  return sum;
}

/* ---------- 案件六步与多结果 ---------- */
function _reg364StageList(currentIx, doneThrough) {
  return _reg364Stages.map(function (name, i) {
    return { name: name,
      state: i <= doneThrough ? 'done' : i === currentIx ? 'current' : 'todo',
      stateTxt: i <= doneThrough ? '✓ 已走完'
        : i === currentIx ? '● 眼下这步' : '○ 还没到' };
  });
}
function _reg364ClueViews(cv) {
  if (!cv || !cv.gov || !Array.isArray(cv.gov.clues)) return [];
  return cv.gov.clues.slice(0, 20).map(function (c) {
    var kindName = _reg364KindNames[c.kind] || String(c.kindName || '监管');
    var outcomes = c.kind === 'complaint'
      ? ['核查后未发现违法，不予立案', '查实一般问题，责令整改',
         '查实违法行为，依法警告或罚款', '问题严重，停业整顿']
      : ['核查后未发现违法，不予立案', '查实一般问题，责令整改',
         '查实违法行为，依法警告或罚款', '问题严重，停业整顿'];
    return {
      id: '', kind: c.kind, kindName: kindName, isClue: true,
      status: 'clue', statusName: '线索，待核查',
      stageIx: 0, stageTxt: '线索',
      stages: _reg364StageList(0, -1),
      outcomes: outcomes,
      resultTxt: '还没核查认定，结果未定',
      text: String(c.text || '') +
        (c.kind === 'complaint'
          ? '投诉不等于违法，核查属实才谈得上立案与处理。'
          : '线索不等于认定，核查属实才谈得上立案与处理。') +
        '可能的结果：' + outcomes.join('；') + '。',
    };
  });
}
function _reg364CaseViews(rawCases) {
  if (!rawCases) return [];
  var ordered = rawCases.filter(function (c) { return c.status !== 'closed'; })
    .concat(rawCases.filter(function (c) { return c.status === 'closed'; }));
  return ordered.slice(0, 20).map(function (c) {
    var kindName = _reg364KindNames[c.kind];
    var statusName = c.status === 'ordered' ? '已作出决定，责令整改'
      : c.status === 'rectifying' ? '决定后整改中，等复查' : '已结案';
    var resultTxt, outcomes;
    if (c.status === 'ordered') {
      resultTxt = '决定：认定' +
        (c.severity === 'serious' ? '严重问题' : '一般问题') + '，责令整改' +
        (c.fineYuan > 0 ? '，并处罚款 ' + _reg364Money(c.fineYuan) : '') +
        (c.orderedDay ? '（' + _reg364Date(c.orderedDay) + '作出）' : '');
      outcomes = ['安排整改，改完等复查',
        c.fineYuan > 0 && !c.appealed
          ? '对罚款不服，可申请行政复议' : '配合复查，整改到位结案'];
    } else if (c.status === 'rectifying') {
      resultTxt = '决定已作出，整改中' +
        (c.reviewDay ? '，' + _reg364Date(c.reviewDay) + '前后复查' : '，等复查');
      outcomes = ['复查通过，案件结案', '复查没过，继续整改再复查'];
    } else {
      resultTxt = '已结案' +
        (c.closedDay ? '（' + _reg364Date(c.closedDay) + '）' : '') +
        (c.appealed
          ? (c.appealWon
              ? '，复议减半，已退回罚款 ' + _reg364Money(c.refundYuan)
              : '，复议维持原处理')
          : '，整改到位');
      outcomes = ['结案后同一件事短期内不再重复查，日常照常盯紧'];
    }
    return {
      id: c.id, kind: c.kind, kindName: kindName, isClue: false,
      status: c.status, statusName: statusName,
      severity: c.severity, fineYuan: c.fineYuan,
      stageIx: 5, stageTxt: '决定',
      stages: _reg364StageList(-1, 5),
      outcomes: outcomes, resultTxt: resultTxt,
      text: kindName + '的事，六步已走到决定：' + resultTxt + '。' +
        '接下来可能：' + outcomes.join('；') + '。' +
        (c.kind === 'fire'
          ? '这件归消防那边管，不在市场监管辖区里，整改照样要做完。'
          : '认定与复查由监管那边按程序办，企业配合整改、提交材料。'),
    };
  });
}

/* ---------- 合规与食品安全视图（只看不落键） ---------- */
function reg364View(storeId) {
  var today = _reg364Day();
  var store = _reg364Store(storeId);
  var base = {
    known: false, day: today, dateTxt: _reg364Date(today),
    store: null,
    stores: _reg364Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店') };
    }),
    cashYuan: _reg364Cash(),
    jurisdiction: null, jurisdictions: _reg364Jurisdictions(),
    archive: [], risk: null, riskSummary: _reg364RiskSummary(),
    complaint: null, clues: [], cases: [],
    flow: { stages: _reg364Stages.slice(),
      outcomes: ['核查后未发现违法，不予立案', '查实一般问题，责令整改',
        '查实违法行为，依法警告或罚款', '问题严重，停业整顿'],
      text: '一件监管的事从线索起步，依次核查、立案、调查、告知，' +
        '最后才作出决定；走到哪一步、结果是哪一种，看查实的事实，' +
        '投诉与线索都不等于违法。' },
    actions: null, entries: [], missing: [], text: '',
  };
  if (!store) {
    base.text = (storeId != null && storeId !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看辖区与食安档案。'
      : '眼下还没有门店，等第一家店开起来再看辖区与食安档案。';
    base.missing.push(base.text);
    base.risk = _reg364Risk(null, null);
    base.complaint = { known: false, rating: null, clueCount: 0,
      text: '投诉的账暂缺。投诉不等于违法，核查属实才谈得上处理。' };
    return base;
  }
  var operating = !store.status || store.status === '营业中';
  base.store = {
    id: store.id, name: String(store.name || '没名字的店'),
    city: _reg364CityOf(store), district: _reg364DistrictOf(store),
    zone: _reg364ZoneOf(store), kind: String(store.kind || ''),
    status: String(store.status || ''), operating: operating,
  };
  base.jurisdiction = _reg364Jurisdiction(store);
  base.jurisdiction.tiers.forEach(function (t) {
    if (!t.known) base.missing.push(t.level + '辖区暂缺：' + t.text);
  });
  var cv = _reg364ComplianceView(store);
  if (!cv) {
    base.missing.push(base.store.name +
      '合规与食安的账暂缺，许可证、健康证、自查整改先判不了，不编档案。');
  }
  base.archive = _reg364Archive(store, cv, today);
  base.archive.forEach(function (a) {
    if (!a.known) base.missing.push(a.name + '暂缺：' + a.text);
  });
  base.risk = _reg364Risk(store, cv);
  base.clues = _reg364ClueViews(cv);
  var rawCases = _reg364RawCases(store);
  if (rawCases == null && cv && cv.gov && !cv.gov.known) {
    base.missing.push('监管案件的账暂缺，这家店有没有在办案件先判不了，不编。');
  }
  base.cases = _reg364CaseViews(rawCases);
  var rating = cv ? cv.rating
    : (store.rating != null && isFinite(+store.rating)
        ? Math.round(_reg364Num(store.rating, 0, 5, 0) * 10) / 10 : null);
  var complaintClues = base.clues.filter(function (c) {
    return c.kind === 'complaint';
  }).length;
  var complaintCases = base.cases.filter(function (c) {
    return c.kind === 'complaint' && c.status !== 'closed';
  }).length;
  base.complaint = {
    known: rating != null, rating: rating,
    clueCount: complaintClues, openCaseCount: complaintCases,
    text: '投诉不等于违法：' +
      (rating == null
        ? '这家店顾客评分的账暂缺，投诉多不多先判不了。'
        : '这家店顾客评分 ' + rating.toFixed(1) + ' 分') +
      (complaintClues
        ? '，眼下有消费者投诉线索待核查，核查后可能未发现违法、不予立案，' +
          '也可能查实问题责令整改，结果看事实。'
        : complaintCases
          ? '，眼下有消费者投诉案件在办，按六步走到哪一步看下面。'
          : '，眼下没有消费者投诉线索，把顾客评价的日常做好就是。'),
  };
  base.known = base.jurisdiction.knownCount > 0 || !!(cv && cv.known);
  /* 两件亲手动作能不能办 */
  var st = _reg364Peek();
  var rec = st ? st.stores[String(store.id)] : null;
  var lastSubmit = rec ? rec.lastSubmitDay : 0;
  var openCases = base.cases.filter(function (c) {
    return c.status === 'ordered' || c.status === 'rectifying';
  });
  var hanging = !!(cv && cv.overallLevel != null && cv.overallLevel >= 2);
  var inspect = { kind: 'inspect', name: '内部巡检', can: false, why: '',
    cost: null, lastTxt: '还没办过', nextTxt: '办完再定' };
  if (!operating) {
    inspect.why = base.store.name + '眼下没在营业，等开起来再安排内部巡检。';
  } else if (!cv || !cv.actions || !cv.actions.foodTest) {
    inspect.why = '这家店合规与食安的账暂缺，先把证照与巡检记进来，' +
      '再看要不要安排内部巡检，不凭空花钱。';
  } else {
    var ft = cv.actions.foodTest;
    inspect.cost = ft.cost;
    inspect.lastTxt = ft.lastTxt;
    inspect.nextTxt = ft.nextTxt;
    inspect.can = !!ft.can;
    inspect.why = ft.can
      ? '请检测的人查食材、冷藏温度、食品留样与后厨卫生，报告留档；' +
        '与门店合规那边的食安检测是同一件事，不会重复扣钱。'
      : ft.why;
  }
  var submit = { kind: 'submit', name: '提交整改材料', can: false, why: '',
    cost: 0, lastDay: lastSubmit || null,
    lastTxt: lastSubmit ? _reg364Date(lastSubmit) : '还没交过',
    coolUntilDay: lastSubmit ? lastSubmit + _reg364Params.submitCoolDays : null,
    basisCount: openCases.length + (hanging ? 1 : 0) };
  if (!operating) {
    submit.why = base.store.name + '眼下没在营业，等开起来再提交整改材料。';
  } else if (!cv && !openCases.length) {
    submit.why = '这家店合规与监管的账暂缺，先把证照、巡检与案件记进来，' +
      '再看要不要提交整改材料，不白交一份空材料。';
  } else if (!openCases.length && !hanging) {
    submit.why = '这家店眼下没挂着要整改的事，不用白交材料；' +
      '等真有案件或食安问题挂上，再整理材料交上去。';
  } else if (lastSubmit &&
      lastSubmit + _reg364Params.submitCoolDays > today) {
    submit.why = '这家店' + _reg364Date(lastSubmit) +
      '刚交过整改材料，先等监管那边看，' +
      _reg364Date(lastSubmit + _reg364Params.submitCoolDays) +
      '之后再看要不要补交。';
    submit.cooldown = true;
  } else {
    submit.can = true;
    submit.why = '把眼下挂着的事整理成材料交上去留档，交材料不花钱；' +
      '认定、复查、结案仍由监管那边按程序办。';
  }
  base.actions = { inspect: inspect, submit: submit };
  if (st) {
    base.entries = st.entries.filter(function (o) {
      return String(o.storeId) === String(store.id);
    }).slice(0, 6).map(function (o) {
      return { docNo: o.docNo, kind: o.kind, day: o.day,
        dateTxt: _reg364Date(o.day), basis: o.basis };
    });
  }
  base.text = base.jurisdiction.text + base.risk.text +
    base.complaint.text +
    (base.cases.length
      ? '监管那边有 ' + base.cases.length + ' 件这家店的事，六步走到哪一步看下面。'
      : base.clues.length
        ? '眼下有 ' + base.clues.length + ' 条线索待核查，还没认定。'
        : '眼下没有监管线索与案件，照常把卫生、证照和进货台账盯紧。');
  return base;
}

/* ---------- 亲手动作 ---------- */
function _reg364Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _reg364Msg = msg;
  return r;
}
function _reg364DocNo(seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return 'ZG-' + ymd + '-' + String(seq).padStart(3, '0');
}
/* 内部巡检复用门店合规食安检测一处出口：钱、凭证、冷却
 * 都在那本账里，本卡不另扣、不落键。 */
function reg364Inspect(storeId, opts) {
  opts = _reg364Opts(opts);
  if (_reg364BadId(storeId) || !_reg364Store(storeId)) {
    return _reg364Reject('store',
      '没认出这是哪家店，先选一家店再安排内部巡检，钱一分没动。');
  }
  if (typeof compliance360FoodTest !== 'function') {
    return _reg364Reject('missing',
      '这家店合规与食安的账暂缺，内部巡检先办不了，钱一分没动。');
  }
  var r = null;
  try { r = compliance360FoodTest(storeId, opts); } catch (e) { r = null; }
  if (!r || typeof r !== 'object') {
    return _reg364Reject('settle',
      '内部巡检没能办成，钱一分没动，稍后再试。');
  }
  _reg364Msg = r.msg || '';
  var out = {};
  Object.keys(r).forEach(function (k) { out[k] = r[k]; });
  out.action = 'inspect';
  return out;
}
/* 提交整改材料：留凭证、记日子、同店冷却；不花钱，不改
 * 案件状态，认定复查结案仍由监管那边办。 */
function reg364Submit(storeId, opts) {
  opts = _reg364Opts(opts);
  if (_reg364BadId(storeId)) {
    return _reg364Reject('store',
      '没认出这是哪家店，先选一家店再提交整改材料，什么都没动。');
  }
  var store = _reg364Store(storeId);
  if (!store) {
    return _reg364Reject('store',
      '没认出这是哪家店，先选一家店再提交整改材料，什么都没动。');
  }
  var view = reg364View(store.id);
  var action = view.actions.submit;
  if (!action.can) {
    var reason = !view.store.operating ? 'closed'
      : action.cooldown ? 'cooldown'
      : action.basisCount ? 'missing' : 'nothing';
    /* 账暂缺与没挂着事分开报，方便老板知道下一步 */
    if (reason === 'nothing' &&
        view.missing.some(function (m) { return m.indexOf('合规与食安的账暂缺') >= 0; }) &&
        !view.cases.length) reason = 'missing';
    return _reg364Reject(reason, action.why + '什么都没动。');
  }
  var today = _reg364Day();
  var st0 = _reg364Peek();
  var seq = (st0 ? st0.seq : 0) + 1;
  var docNo = _reg364DocNo(seq, today);
  var openTxt = view.cases.filter(function (c) {
    return c.status === 'ordered' || c.status === 'rectifying';
  }).map(function (c) { return c.kindName + '（' + c.statusName + '）'; });
  var hangingNames = view.archive.filter(function (a) {
    return a.known && a.level != null && a.level >= 2;
  }).map(function (a) { return a.name; });
  var basis = view.store.name + '提交整改材料：' +
    (openTxt.length ? '在办案件' + openTxt.join('、') + '；' : '') +
    (hangingNames.length ? '档案里挂着事的是' + hangingNames.join('、') + '；' : '') +
    '辖区' + view.jurisdiction.tiers.map(function (t) {
      return t.known ? t.name : t.level + '暂缺';
    }).join('、') +
    '。材料' + view.dateTxt + '交上去留档（单号 ' + docNo +
    '），交材料不花钱；认定、复查、结案仍由监管那边按程序办，' +
    '这份材料不替机构作决定。';
  var st = _reg364Ensure();
  if (!st) {
    return _reg364Reject('settle',
      '整改材料没能记上，这回没交成，什么都没动，稍后再试。');
  }
  st.seq = Math.max(st.seq + 1, seq);
  var key = String(store.id);
  var rec = st.stores[key] || {
    storeId: store.id, lastSubmitDay: 0, submitCount: 0,
  };
  rec.lastSubmitDay = today;
  rec.submitCount++;
  st.stores[key] = rec;
  st.entries.unshift({
    id: 'reg364-' + seq, docNo: docNo, kind: 'submit',
    storeId: store.id, storeName: String(store.name || ''),
    day: today, basis: basis,
  });
  _reg364Peek();
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('法务合规中心', '吴律师',
        view.store.name + '整改材料交上去了（单号 ' + docNo +
        '），等监管那边复查，认定与结案按程序办。', '法务');
    }
  } catch (e) {}
  _reg364Msg = '✓ 整改材料交上去了：' + view.store.name +
    '（单号 ' + docNo + '），交材料没花钱；认定、复查、结案' +
    '仍由监管那边按程序办。';
  return { ok: true, action: 'submit', docNo: docNo,
    storeId: store.id, kind: 'submit', cost: 0,
    basis: basis, msg: _reg364Msg };
}
function reg364Act(action, storeId, opts) {
  if (action === 'inspect') return reg364Inspect(storeId, opts);
  if (action === 'submit') return reg364Submit(storeId, opts);
  return _reg364Reject('action',
    '没认出这是要办哪件事，先选内部巡检或提交整改材料，什么都没动。');
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _reg364BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _reg364Row(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _reg364Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _reg364Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _reg364Esc(valueTxt) + '</span></div>';
}
function _reg364StageTxt(stages) {
  return stages.map(function (s) {
    return (s.state === 'done' ? '✓' : s.state === 'current' ? '●' : '○') +
      s.name;
  }).join(' → ');
}
function reg364CardHTML(storeId) {
  var view = reg364View(storeId);
  var html = '<div class="reg364-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '吴律师把这家店归哪一级市场监管管、食安档案里挂着什么事摆在桌上。' +
    '账上没记上的就写暂缺，不编区名所名；机构按自己的计划办事，' +
    '咱们能做的是配合检查、提交材料、安排整改。' +
    '</div>';
  if (_reg364Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _reg364Esc(_reg364Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-reg364-store="' +
        _reg364Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _reg364BtnStyle(active) + '">' +
        _reg364Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _reg364Esc(m) + '</div>';
    });
    html += '<div style="margin:6px 0">' +
      _reg364Esc(view.riskSummary.text) + '</div>';
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _reg364Esc(view.text) +
    (view.cashYuan == null ? ''
      : '公司现金眼下 ' + _reg364Money(view.cashYuan) + '。') +
    '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _reg364Esc(view.store.name) + '三级辖区</div>';
  view.jurisdiction.tiers.forEach(function (t) {
    html += _reg364Row(t.level + '　' + (t.known ? '● 已认清' : '? 暂缺'),
      t.name, t.text);
  });
  if (view.jurisdictions.length > 1) {
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">各店辖区：' +
      _reg364Esc(view.jurisdictions.map(function (g) {
        return g.text;
      }).join('；')) + '。</div>';
  }
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '食品安全档案（风险分级 ' + _reg364Esc(view.risk.gradeTxt) + '）</div>';
  view.archive.forEach(function (a) {
    html += _reg364Row(a.name + '　' + a.levelTxt,
      a.known ? (a.expiryTxt && a.key !== 'supplier' && a.key !== 'daily' &&
          a.key !== 'selfcheck' ? a.expiryTxt + '到期' : '有账')
        : '暂缺',
      a.text);
  });
  html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
    _reg364Esc(view.risk.text) + '</div>';
  html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
    _reg364Esc(view.riskSummary.text) + '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '监管案件走到哪一步</div>';
  html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
    _reg364Esc(view.flow.text + '可能的结果：' +
      view.flow.outcomes.join('；') + '。') + '</div>';
  html += '<div style="margin:4px 0">' +
    _reg364Esc(view.complaint.text) + '</div>';
  view.clues.forEach(function (c) {
    html += '<div style="margin:4px 0">▲ ' +
      _reg364Esc(c.kindName + '线索 · ' + _reg364StageTxt(c.stages)) +
      '<div style="opacity:.85;font-size:12px">' +
      _reg364Esc(c.text) + '</div></div>';
  });
  view.cases.forEach(function (c) {
    html += '<div style="margin:4px 0">▲ ' +
      _reg364Esc(c.kindName + ' · ' + c.statusName + ' · ' +
        _reg364StageTxt(c.stages)) +
      '<div style="opacity:.85;font-size:12px">' +
      _reg364Esc(c.text) + '</div></div>';
  });
  if (!view.clues.length && !view.cases.length) {
    html += '<div style="margin:4px 0">● 眼下没有监管线索与案件，' +
      '巡查来了配合检查就是。</div>';
  }
  var acts = [view.actions.inspect, view.actions.submit];
  html += '<div style="margin:6px 0">';
  acts.forEach(function (a) {
    if (a.can) {
      html += '<button type="button" data-reg364-' + a.kind + '="' +
        _reg364Esc(view.store.id) + '" style="' +
        _reg364BtnStyle(false) + '">' +
        (a.kind === 'inspect'
          ? '安排内部巡检 · ' + _reg364Money(a.cost)
          : '提交整改材料') + '</button>';
    }
  });
  html += '</div>';
  acts.forEach(function (a) {
    html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
      _reg364Esc(a.name + '：上回' + a.lastTxt +
        (a.kind === 'inspect' && a.cost != null
          ? '，下回' + a.nextTxt + '到期' : '') +
        '。' + a.why) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _reg364Esc(m) + '</div>';
  });
  if (view.entries.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店提交过的整改材料</div>';
    view.entries.forEach(function (o) {
      html += _reg364Row(o.dateTxt + ' · ' + o.docNo,
        '整改材料已交', '等监管那边复查');
    });
  }
  html += '</div>';
  return html;
}
function reg364Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = reg364CardHTML(_reg364SelStore);
          reg364Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._reg364Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._reg364Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-reg364-store]', function (b) {
    _reg364SelStore = b.getAttribute('data-reg364-store');
    draw();
  });
  var act = function (attr, fn) {
    bindAll('[' + attr + ']', function (b) {
      var sid = b.getAttribute(attr);
      if (sid != null && sid !== '') _reg364SelStore = sid;
      var view = reg364View(_reg364SelStore);
      if (view.store) fn(view.store.id);
      draw();
    });
  };
  act('data-reg364-inspect', function (sid) { reg364Inspect(sid); });
  act('data-reg364-submit', function (sid) { reg364Submit(sid); });
}
/* 总部总览挂载：整张卡摆到眼前，选店办事后重画。 */
function reg364Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _reg364SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>合规与食品安全中心</h4><div id="reg364Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#reg364Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = reg364CardHTML(_reg364SelStore);
    reg364Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 合规与食品安全中心结束 v3.64 ================= */
