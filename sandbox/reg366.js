/* ================= 市场监管自主巡查（sandbox/reg366.js）v3.66 =================
 * 市场监督管理深化：监管那边按辖区风险自己排巡查——哪家
 * 店排在前面、下一轮哪天到、这一轮先看什么，老板在这张
 * 卡上看清，但排期不归咱们定，卡上没有指挥机构、改排期
 * 的入口。咱们能亲手办的只有两件：有线索时提交核查材
 * 料配合核查，认定责令整改后安排整改。两件都经政府监管
 * 那边原有的办理出口走，罚款与整改费真扣公司现金、留凭
 * 证、带冷却，本卡不另造价钱、不另扣一遍。
 *
 * 排期怎么排（只读现账，不另造一本）：
 *   - 辖区按门店账上的城市、所在区、商圈归组，与合规食
 *     安档案那张卡同一归属；账上没记城市、没记所在区就
 *     明说暂缺，不编区名、不编所名。
 *   - 风险分级低 / 中 / 高照合规现账 compliance360View
 *     的整体一档翻译，不另算分。分级只定监管重点：高风
 *     险约每周一轮、中风险约两周一轮、低风险约每月一
 *     轮，账暂缺判不了的先按摸底排，不把没记上的事当低
 *     风险。分级不是处罚依据，罚不罚、罚多少只看查实认
 *     定的事实。
 *   - 同一辖区里谁排前面，看风险档、在办案件与待核查线
 *     索多少、过期证照几张，排不出的再按店号定先后；下
 *     一轮日子由辖区与店号定死，同一天看多少次都一样，
 *     选店、交材料、安排整改都改不了这一轮的日子。把挂
 *     着的事改完、风险档降下来，往后的轮次自然排得松。
 *   - 线索照监管现账的门槛摆：健康分低出食品安全线索、
 *     顾客评分低出消费者投诉线索，消防隐患归消防那边、
 *     不在这张卡上办。投诉不等于违法，线索只是核查的起
 *     点：核查后可能未发现违法、不予立案，也可能证据不
 *     足继续核查，查实一般问题责令整改，查实严重问题依
 *     法罚款、停业整顿。程序依次是线索、核查、立案、调
 *     查取证、事实认定、告知、决定、整改复查、归档，认
 *     定以证据为准。
 *   - 证据追溯把能对上的账摆成一条链：线索从哪来（健康
 *     分、顾客评分眼下多少）、证照哪天到期、最近一笔进
 *     货向谁进的什么（采购单现账 cross.supply356，只窥
 *     原账不改账）、食安事项挂着什么、案件与监管记录走
 *     到哪一步、本卡交过什么材料花过什么钱。账缺的逐项
 *     明说暂缺，不编供应商、不编单号。
 *
 * 亲手动作两件（经现有出口，单一出口防双计）：
 *   - 提交核查材料：复用 gov352Do 的配合检查一处出口，
 *     材料交上去由监管那边核查认定；认定一般问题责令整
 *     改不罚款，认定严重问题罚款当场从公司现金缴纳、凭
 *     证记在监管账上，本卡另留一张材料回执对账。同店七
 *     天内只交一回，防反复递材料刷进度。认定结果由监管
 *     那边按事实定，本卡不替它下认定。
 *   - 安排整改：复用 gov352Do 的整改一处出口，整改费真
 *     扣公司现金、带凭证，整改后等监管复查，复查通过才
 *     结案归档；同一件案件只安排一回。没有责令整改的案
 *     件就不白花这笔钱。
 *   - 拒绝零副作用：假店、店没营业、依据暂缺、没有线索
 *     或案件、冷却没到、现金不够、监管账不在场，一律整
 *     笔不动——不扣钱、不落键、不留半张凭证。
 * 状态挂 GAME.state.cross.reg366（随全量克隆进存档，存
 * 档格式仍为 1），懒种子：只看卡、选店都不落本卡的键，
 * 第一次真交材料或真安排整改才落键留回执；旧档没有这一
 * 格照常打开，开局零变化。读档清洗只认白名单字段，原型
 * 键和多余格子写不进来，未来的日子收回，回执封顶。
 * 文案只写游戏世界的事，日期一律年月日，按钮不小于
 * 44px，状态带字带形不只靠颜色，卡面深玻璃、暖象牙、
 * 墨绿、黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 compliance360.js、gov352.js 与
 *     reg364.js 之后（风险、线索、案件读那几本现账，两
 *     件动作经 gov352Do 出口），不在场也守卫降级、明说
 *     暂缺。采购单现账只窥视已有账，无顺序要求。
 *   - 界面：总部总览或法务合规中心挂 reg366Mount(el) 一
 *     行（自带选店与两项动作，第二个参数可给店id、第三
 *     个给整页重画回调）；或摆 reg366CardHTML(店id) 后
 *     reg366Bind(box, 重画函数) 绑按钮。只读数据调
 *     reg366View(店id)，动作调 reg366Act('submit' /
 *     'rectify', 店id, opts)，或 reg366Submit(店id, opts)
 *     / reg366Rectify(店id, opts)。
 *   - 日界：不需要。排期、冷却、案件步数都是看卡时按日
 *     子与原账现算。
 *   - 读档后调 reg366Restore(存档里的 cross.reg366，旧
 *     档传 undefined 清残留)。
 * 函数名查重：reg366 / _reg366 前缀在 sandbox 内无重名
 * （2026-12-17 grep 核过，node_modules 除外）。 */
var _reg366Params = {
  submitCoolDays: 7,     /* 同店提交核查材料冷却 */
  cycleHigh: 7,          /* 高风险约每周巡查一轮 */
  cycleMid: 14,          /* 中风险约两周一轮 */
  cycleLow: 30,          /* 低风险约每月一轮 */
  cycleUnknown: 21,      /* 账暂缺先按摸底排，不当低风险 */
  entryCap: 80,          /* 本卡回执留最近这么多张 */
  storeCap: 2000,
  summaryCap: 300,       /* 排期汇总最多数这么多家 */
};
var _reg366Stages = ['线索', '核查', '立案', '调查取证', '事实认定',
  '告知', '决定', '整改复查', '归档'];
var _reg366Outcomes = ['核查后未发现违法，不予立案',
  '证据不足，继续核查再定', '查实一般问题，责令整改',
  '查实严重问题，依法罚款或停业整顿'];
var _reg366KindNames = {
  food: '食品安全', complaint: '消费者投诉', fire: '消防隐患',
};
var _reg366SelStore = null; /* 卡上点选的门店，只存页面变量 */
var _reg366Msg = '';

/* ---------- 小工具 ---------- */
function _reg366Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _reg366Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _reg366BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _reg366OkStoreId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_reg366BadId(id);
}
function _reg366Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _reg366Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _reg366Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _reg366Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _reg366Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _reg366Str(v, cap) {
  return (typeof v === 'string') ? v.trim().slice(0, cap || 40) : '';
}
function _reg366Hash(str) {
  var h = 0, s = String(str);
  for (var i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _reg366HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.reg366 &&
      typeof GAME.state.cross.reg366 === 'object' &&
      !Array.isArray(GAME.state.cross.reg366));
  } catch (e) { return false; }
}
function _reg366Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, stores: {}, entries: [] };
}
/* 坏档清洗：只认白名单字段，日子收回今天之前，原型键和多
 * 余格子一律丢掉，回执去重封顶。只清洗已有状态，不给旧
 * 档添格。 */
function _reg366Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _reg366Day();
  var dayOr0 = function (v) {
    var n = Math.round(_reg366Num(v, 0, 100000, 0));
    return n > today ? 0 : n;
  };
  var stores = {};
  var realIds = null;
  try {
    var list = GAME.state.stores.list;
    if (Array.isArray(list) && list.length) {
      realIds = {};
      list.forEach(function (s) { if (s) realIds[String(s.id)] = 1; });
    }
  } catch (e) {}
  var rawS = (st.stores && typeof st.stores === 'object' && !Array.isArray(st.stores))
    ? st.stores : {};
  Object.keys(rawS).slice(0, 4000).forEach(function (k) {
    if (Object.keys(stores).length >= _reg366Params.storeCap) return;
    var o = rawS[k];
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (!_reg366OkStoreId(o.storeId)) return;
    var key = String(o.storeId);
    if (stores[key]) return;
    if (realIds && !realIds[key]) return;
    stores[key] = {
      storeId: o.storeId,
      lastSubmitDay: dayOr0(o.lastSubmitDay),
      submitCount: Math.round(_reg366Num(o.submitCount, 0, 10000, 0)),
      lastRectifyDay: dayOr0(o.lastRectifyDay),
      rectifyCount: Math.round(_reg366Num(o.rectifyCount, 0, 10000, 0)),
    };
  });
  var seen = Object.create(null);
  var entries = [];
  /* 全量验真、去重、排序后再截 entryCap：不先截一段，
   * 免得前面堆假记录把后面的真记录挤掉。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    if (!docNo || seen[docNo] || !_reg366OkStoreId(o.storeId)) return;
    if (o.kind !== 'submit' && o.kind !== 'rectify') return;
    seen[docNo] = true;
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: o.kind,
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      day: Math.min(today, Math.round(_reg366Num(o.day, 0, 100000, 0))),
      caseId: String(o.caseId || '').slice(0, 32),
      clueKey: String(o.clueKey || '').slice(0, 64),
      amountYuan: Math.round(_reg366Num(o.amountYuan, 0, 5000000, 0)),
      basis: String(o.basis || '').slice(0, 500),
    });
  });
  entries.sort(function (a, b) { return b.day - a.day; });
  if (entries.length > _reg366Params.entryCap) {
    entries = entries.slice(0, _reg366Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    var m = /-(\d+)$/.exec(o.docNo);
    if (m) seqSeen = Math.max(seqSeen, +m[1]);
  });
  return {
    v: 1,
    seq: Math.max(seqSeen,
      Math.round(_reg366Num(st.seq, 0, 1000000, entries.length))),
    engagedDay: Math.min(today,
      Math.round(_reg366Num(st.engagedDay, 0, 100000, 0))),
    stores: stores, entries: entries,
  };
}
function _reg366Peek() {
  if (!_reg366HasState()) return null;
  try {
    return _reg366Clean(JSON.parse(JSON.stringify(GAME.state.cross.reg366)));
  } catch (e) { return null; }
}
function _reg366Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_reg366HasState()) {
    GAME.state.cross.reg366 = _reg366Blank(_reg366Day());
  }
  GAME.state.cross.reg366 = _reg366Clean(GAME.state.cross.reg366);
  return GAME.state.cross.reg366;
}
/* 读档后以存档为准：传存档里的 reg366，旧档传 undefined
 * 删掉残留，不串档。 */
function reg366Restore(saved) {
  if (arguments.length === 0) return _reg366Peek();
  _reg366Msg = ''; _reg366SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.reg366 =
      _reg366Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.reg366;
  }
  return _reg366Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _reg366Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_reg366BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _reg366Store(storeId) {
  var list = _reg366Stores();
  if (storeId == null || storeId === '') {
    var found = null;
    list.forEach(function (s) {
      if (String(s.id) === String(_reg366SelStore)) found = s;
    });
    return found || list[0] || null;
  }
  var hit = null;
  list.forEach(function (s) { if (String(s.id) === String(storeId)) hit = s; });
  return hit;
}
function _reg366Operating(store) {
  return !store.status || store.status === '营业中';
}
function _reg366CityOf(store) {
  return _reg366Str(store.city, 20).replace(/市$/, '');
}
function _reg366DistrictOf(store) {
  var raw = _reg366Str(store.district, 20) ||
    _reg366Str(store.districtName, 20);
  if (raw) {
    var m = /^(.+?[区县])/.exec(raw);
    return m ? m[1] : raw;
  }
  var zm = /^(.+?区)/.exec(_reg366Str(store.zone, 40));
  return zm ? zm[1] : '';
}
function _reg366ZoneOf(store) {
  var zone = _reg366Str(store.zone, 40);
  if (!zone || zone === _reg366CityOf(store) ||
      zone === _reg366CityOf(store) + '市') return '';
  return zone;
}
function _reg366Jurisdiction(store) {
  var city = _reg366CityOf(store);
  var district = _reg366DistrictOf(store);
  var zone = _reg366ZoneOf(store);
  var storeName = String(store.name || '这家店');
  var agencyName = '', baseName = '', known = false, text;
  if (city && district) {
    known = true;
    agencyName = city + '市' + district + '市场监督管理局';
    var zoneCore = zone.replace(/^.+?区/, '').replace(/商圈$/, '');
    baseName = agencyName + (zoneCore || district.replace(/[区县]$/, '')) +
      '监管所';
    text = storeName + '归' + agencyName + '辖区，日常巡查由' +
      baseName + '排，投诉核查与抽检由区局、市局统筹。';
  } else if (city) {
    agencyName = city + '市市场监督管理局';
    text = storeName + '只记了在' + city + '市，所在区还没记上，' +
      '归哪个区局、哪个基层所巡查暂缺，先不编区名所名；' +
      (zone ? '眼下先按「' + zone + '」商圈一带排。' : '排期先按市局统筹看。');
  } else {
    text = storeName + '账上没记所在城市，归哪个市场监督管理局巡查暂缺，' +
      '先不编，把门店所在城市记进来再看。';
  }
  return {
    city: city, district: district, zone: zone,
    key: city + '|' + district + '|' + zone,
    agencyName: agencyName, baseName: baseName, known: known,
    label: (city ? city + '市' : '城市暂缺') +
      (district || '所在区暂缺') + (zone ? '·' + zone : ''),
    text: text,
  };
}
/* 合规现账：读 compliance360View，读不到返回 null 明说暂缺。
 * 它本身只看不落键，本卡不替它办事。 */
function _reg366ComplianceView(store) {
  try {
    if (typeof compliance360View !== 'function') return null;
    var v = compliance360View(store.id);
    return (v && v.store && Array.isArray(v.licenses)) ? v : null;
  } catch (e) { return null; }
}
function _reg366GradeOf(cv) {
  if (!cv || cv.overallLevel == null) return null;
  return cv.overallLevel >= 3 ? '高' : cv.overallLevel >= 2 ? '中' : '低';
}
function _reg366Risk(store, cv) {
  var grade = _reg366GradeOf(cv);
  var disclaimer = '风险分级只定监管重点——巡查排多密、先查哪家，' +
    '不是处罚依据；罚不罚、罚多少，只看查实认定的事实。';
  if (!grade) {
    return { grade: null, gradeTxt: '? 暂缺', known: false,
      basisTxt: '这家店证照与食安的账暂缺，风险分级先判不了，' +
        '不把没记上的事当低风险，巡查先按摸底排。',
      disclaimer: disclaimer, text: '风险分级暂缺。' + disclaimer };
  }
  var basis = '照合规现账整体一档定的：整体' + cv.overallTxt +
    (cv.expiredCount ? '，有 ' + cv.expiredCount + ' 张证已经过期' : '') +
    (cv.due30Count ? '，有 ' + cv.due30Count + ' 张证三十天内到期' : '') +
    '，食安风险' + (cv.riskScore == null ? '暂缺'
      : '约 ' + cv.riskScore + '（' + cv.riskLevelName + '）') +
    (cv.worstRisk && cv.worstRisk.level > 0
      ? '，最要紧的是' + cv.worstRisk.name : '') + '。';
  return { grade: grade,
    gradeTxt: (grade === '高' ? '✕ ' : grade === '中' ? '▲ ' : '● ') +
      grade + '风险',
    known: true, basisTxt: basis, disclaimer: disclaimer,
    text: '风险分级' + grade + '。' + basis + disclaimer };
}
/* 监管案件原账：只读 cross.gov352，不调 gov352View，免得
 * 看卡顺手替监管复查结案、退罚款、改健康分。 */
function _reg366GovPresent() {
  return typeof gov352Do === 'function';
}
function _reg366RawGov() {
  var raw = null;
  try {
    raw = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.gov352 : null;
  } catch (e) { raw = null; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return raw;
}
function _reg366RawCases(store) {
  var raw = _reg366RawGov();
  if (!raw || !Array.isArray(raw.cases)) return null;
  var today = _reg366Day();
  var out = [];
  raw.cases.forEach(function (c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return;
    if (String(c.storeId) !== String(store.id)) return;
    if (!_reg366KindNames[c.kind]) return;
    if (['ordered', 'rectifying', 'closed'].indexOf(c.status) < 0) return;
    var dayOr0 = function (v) {
      var n = Math.round(_reg366Num(v, 0, 100000, 0));
      return n > today ? 0 : n;
    };
    var severity = c.severity === 'serious' ? 'serious' : 'general';
    out.push({
      id: String(c.id || '').slice(0, 32), kind: c.kind,
      clueKey: String(c.clueKey || '').slice(0, 64),
      status: c.status, severity: severity,
      fineYuan: Math.round(_reg366Num(c.fine, 0, 5000000, 0)),
      rectifyCost: Math.round(_reg366Num(c.rectifyCost, 0, 500000, 0)) ||
        (severity === 'serious' ? 8000 : 3000),
      agencyName: _reg366Str(c.agencyName, 40),
      foundDay: dayOr0(c.foundDay), orderedDay: dayOr0(c.orderedDay),
      rectifyDay: dayOr0(c.rectifyDay),
      reviewDay: Math.round(_reg366Num(c.reviewDay, 0, 100000, 0)),
      closedDay: dayOr0(c.closedDay),
      appealed: !!c.appealed, appealWon: !!c.appealWon,
      refundYuan: Math.round(_reg366Num(c.refund, 0, 5000000, 0)),
    });
  });
  return out;
}
function _reg366HealthOf(store, cv) {
  if (cv && cv.health != null) return cv.health;
  var h = +store.health;
  return (store.health != null && isFinite(h))
    ? Math.round(Math.max(0, Math.min(100, h))) : null;
}
function _reg366RatingOf(store, cv) {
  if (cv && cv.rating != null) return cv.rating;
  var r = +store.rating;
  return (store.rating != null && isFinite(r))
    ? Math.round(Math.max(0, Math.min(5, r)) * 10) / 10 : null;
}

/* ---------- 线索与案件程序 ---------- */
function _reg366StageList(currentIx, doneThrough) {
  return _reg366Stages.map(function (name, i) {
    return { name: name,
      state: i <= doneThrough ? 'done' : i === currentIx ? 'current' : 'todo',
      stateTxt: i <= doneThrough ? '✓ 已走完'
        : i === currentIx ? '● 眼下这步' : '○ 还没到' };
  });
}
/* 线索照监管门槛摆：健康分低于 70 食安、低于 60 消防、
 * 评分低于 3.8 投诉；在办同类与刚结案十四天内的不再亮。
 * 监管账不在场就不摆线索，明说暂缺。 */
function _reg366Clues(store, cv, rawCases, today) {
  if (!_reg366GovPresent() || !_reg366Operating(store)) return [];
  var health = _reg366HealthOf(store, cv);
  var rating = _reg366RatingOf(store, cv);
  var openKinds = {}, coolingKinds = {};
  (rawCases || []).forEach(function (c) {
    if (c.status !== 'closed') openKinds[c.kind] = true;
    else if (c.closedDay && today - c.closedDay < 14) {
      coolingKinds[c.kind] = true;
    }
  });
  var out = [];
  var push = function (kind, source, detail) {
    if (openKinds[kind] || coolingKinds[kind]) return;
    var inScope = kind !== 'fire';
    out.push({
      clueKey: 'clue-' + String(store.id) + '-' + kind,
      kind: kind, kindName: _reg366KindNames[kind], inScope: inScope,
      source: source, health: health, rating: rating,
      status: 'clue', statusName: '线索，待核查',
      stageIx: 0, stageTxt: '线索',
      stages: _reg366StageList(0, -1),
      outcomes: _reg366Outcomes.slice(),
      resultTxt: '还没核查认定，结果未定',
      text: detail +
        (kind === 'complaint'
          ? '投诉不等于违法，核查属实才谈得上立案与处理。'
          : kind === 'fire'
            ? '这条归消防那边管，不在这张卡上办，隐患照样要查清改完。'
            : '线索不等于认定，核查属实才谈得上立案与处理。') +
        (inScope
          ? '可能的结果：' + _reg366Outcomes.join('；') + '。'
          : ''),
    });
  };
  if (health != null && health < 70) {
    push('food', '基层所日常巡查发现',
      '门店健康分只有 ' + health +
      '，进货台账、后厨卫生与留样记录怕是经不起细查，基层所巡查时记下了。');
  }
  if (rating != null && rating < 3.8) {
    push('complaint', '消费者投诉转来',
      '顾客评分只有 ' + rating.toFixed(1) +
      ' 分，投诉攒了不少，市场监管局把线索转了过来，要核实处理。');
  }
  if (health != null && health < 60) {
    push('fire', '消防巡查发现',
      '门店健康分只有 ' + health +
      '，后厨燃气、油烟管道与疏散通道都得查一遍。');
  }
  return out;
}
function _reg366CaseViews(rawCases, today) {
  if (!rawCases) return [];
  var ordered = rawCases.filter(function (c) { return c.status !== 'closed'; })
    .concat(rawCases.filter(function (c) { return c.status === 'closed'; }));
  return ordered.slice(0, 20).map(function (c) {
    var kindName = _reg366KindNames[c.kind];
    var inScope = c.kind !== 'fire';
    var statusName = c.status === 'ordered' ? '已作出决定，责令整改'
      : c.status === 'rectifying' ? '决定后整改中，等复查' : '已结案归档';
    var resultTxt, outcomes, stageIx, doneThrough;
    if (c.status === 'ordered') {
      stageIx = 7; doneThrough = 6;
      resultTxt = '决定：认定' +
        (c.severity === 'serious' ? '严重问题' : '一般问题') + '，责令整改' +
        (c.fineYuan > 0 ? '，并处罚款 ' + _reg366Money(c.fineYuan) : '') +
        (c.orderedDay ? '（' + _reg366Date(c.orderedDay) + '作出）' : '');
      outcomes = ['安排整改，改完等复查，复查通过结案归档',
        c.fineYuan > 0 && !c.appealed
          ? '对罚款不服，可申请行政复议' : '复查没过，继续整改再复查'];
    } else if (c.status === 'rectifying') {
      stageIx = 7; doneThrough = 6;
      resultTxt = '决定已作出，整改中' +
        (c.rectifyDay ? '（' + _reg366Date(c.rectifyDay) + '安排整改）' : '') +
        (c.reviewDay
          ? (today >= c.reviewDay
              ? '，复查日子到了，等监管那边复查结案'
              : '，' + _reg366Date(c.reviewDay) + '前后复查')
          : '，等复查');
      outcomes = ['复查通过，案件结案归档', '复查没过，继续整改再复查'];
    } else {
      stageIx = -1; doneThrough = 8;
      resultTxt = '已结案归档' +
        (c.closedDay ? '（' + _reg366Date(c.closedDay) + '）' : '') +
        (c.appealed
          ? (c.appealWon
              ? '，复议减半，已退回罚款 ' + _reg366Money(c.refundYuan)
              : '，复议维持原处理')
          : '，整改到位');
      outcomes = ['结案后同一件事短期内不再重复查，日常照常盯紧'];
    }
    return {
      id: c.id, kind: c.kind, kindName: kindName, inScope: inScope,
      status: c.status, statusName: statusName,
      severity: c.severity, fineYuan: c.fineYuan,
      rectifyCost: c.rectifyCost, agencyName: c.agencyName,
      orderedDay: c.orderedDay, rectifyDay: c.rectifyDay,
      reviewDay: c.reviewDay, closedDay: c.closedDay,
      stageIx: stageIx,
      stageTxt: stageIx >= 0 ? _reg366Stages[stageIx] : '归档',
      stages: _reg366StageList(stageIx, doneThrough),
      outcomes: outcomes, resultTxt: resultTxt,
      text: kindName + '的事，程序走到' +
        (stageIx >= 0 ? _reg366Stages[stageIx] : '归档') + '：' +
        resultTxt + '。接下来可能：' + outcomes.join('；') + '。' +
        (inScope
          ? '认定、复查、结案由监管那边按程序办，企业配合整改、提交材料。'
          : '这件归消防那边管，不在市场监管辖区里，整改照样要做完。'),
    };
  });
}

/* ---------- 自主巡查排期（辖区风险定，咱们改不了） ---------- */
function _reg366CycleOf(grade) {
  var P = _reg366Params;
  return grade === '高' ? P.cycleHigh
    : grade === '中' ? P.cycleMid
    : grade === '低' ? P.cycleLow : P.cycleUnknown;
}
function _reg366Patrol(store, jurisdiction, grade, clueCount, openCount,
    expiredCount, today) {
  var cycle = _reg366CycleOf(grade);
  var anchor = _reg366Hash(jurisdiction.key + '|' + String(store.id)) % cycle;
  var offset = (anchor - (today % cycle) + cycle) % cycle;
  var nextDay = today + offset;
  return {
    cycleDays: cycle, nextDay: nextDay,
    nextDateTxt: _reg366Date(nextDay), daysUntil: offset,
    grade: grade, clueCount: clueCount, openCount: openCount,
    expiredCount: expiredCount,
    playerCanChange: false,
  };
}
function _reg366Focus(store, cv, grade, clues, cases) {
  var focus = [];
  var kinds = {};
  clues.forEach(function (c) { if (c.inScope) kinds[c.kind] = true; });
  if (kinds.food || grade === '高') {
    focus.push('后厨卫生、冷藏温度与食品留样');
    focus.push('进货台账与索证索票');
  }
  if (kinds.complaint) focus.push('消费者投诉逐件核查');
  if (cv && cv.expiredCount) focus.push('已经过期的证照');
  else if (cv && cv.due30Count) focus.push('三十天内到期的证照');
  if (cases.some(function (c) { return c.inScope && c.status !== 'closed'; })) {
    focus.push('在办案件的整改情况');
  }
  if (!focus.length) {
    focus.push(grade == null
      ? '先摸清证照、健康证与进货台账'
      : '证照、健康证与进货台账的日常');
  }
  return focus.slice(0, 5);
}
/* 本辖区排期顺序：风险档、在办案件、待核查线索、过期证照
 * 依次定先后，再排不出按店号。只数营业中的店。 */
function _reg366Schedule(selected, today, cache) {
  var selJur = _reg366Jurisdiction(selected);
  var rows = [];
  _reg366Stores().slice(0, _reg366Params.summaryCap).forEach(function (s) {
    if (!_reg366Operating(s)) return;
    var jur = _reg366Jurisdiction(s);
    if (jur.key !== selJur.key) return;
    var info = cache[String(s.id)];
    if (!info) {
      var cv = _reg366ComplianceView(s);
      var rawCases = _reg366RawCases(s);
      var clues = _reg366Clues(s, cv, rawCases, today)
        .filter(function (c) { return c.inScope; });
      var open = (rawCases || []).filter(function (c) {
        return c.kind !== 'fire' && c.status !== 'closed';
      });
      info = { cv: cv, rawCases: rawCases, clues: clues, open: open,
        grade: _reg366GradeOf(cv) };
      cache[String(s.id)] = info;
    }
    var patrol = _reg366Patrol(s, jur, info.grade, info.clues.length,
      info.open.length, info.cv ? info.cv.expiredCount : 0, today);
    rows.push({
      storeId: s.id, storeName: String(s.name || '没名字的店'),
      grade: info.grade,
      gradeTxt: info.grade
        ? (info.grade === '高' ? '✕ ' : info.grade === '中' ? '▲ ' : '● ') +
          info.grade + '风险'
        : '? 暂缺',
      cycleDays: patrol.cycleDays, nextDay: patrol.nextDay,
      nextDateTxt: patrol.nextDateTxt, daysUntil: patrol.daysUntil,
      clueCount: info.clues.length, openCount: info.open.length,
      expiredCount: info.cv ? info.cv.expiredCount : 0,
      selected: String(s.id) === String(selected.id),
    });
  });
  var gradeW = { '高': 3, '中': 2, '低': 1 };
  rows.sort(function (a, b) {
    return (gradeW[b.grade] || 0) - (gradeW[a.grade] || 0) ||
      b.openCount - a.openCount || b.clueCount - a.clueCount ||
      b.expiredCount - a.expiredCount ||
      (String(a.storeId) < String(b.storeId) ? -1
        : String(a.storeId) > String(b.storeId) ? 1 : 0);
  });
  rows.forEach(function (r, i) {
    r.priority = i + 1;
    r.text = '本辖区顺位 ' + r.priority + '，' + r.gradeTxt +
      '，约每 ' + r.cycleDays + ' 天一轮，下一轮排在' +
      r.nextDateTxt + (r.daysUntil === 0 ? '（就是今天）' : '') + '。';
  });
  return rows;
}
function _reg366Jurisdictions(today, cache) {
  var groups = Object.create(null), order = [];
  _reg366Stores().slice(0, _reg366Params.summaryCap).forEach(function (s) {
    if (!_reg366Operating(s)) return;
    var jur = _reg366Jurisdiction(s);
    if (!groups[jur.key]) {
      groups[jur.key] = { key: jur.key, label: jur.label,
        agencyName: jur.agencyName, baseName: jur.baseName,
        storeCount: 0, high: 0, mid: 0, low: 0, unknown: 0,
        earliestNextDay: null };
      order.push(jur.key);
    }
    var g = groups[jur.key];
    g.storeCount++;
    var info = cache[String(s.id)];
    var grade = info ? info.grade
      : _reg366GradeOf(_reg366ComplianceView(s));
    if (grade === '高') g.high++;
    else if (grade === '中') g.mid++;
    else if (grade === '低') g.low++;
    else g.unknown++;
    var patrol = _reg366Patrol(s, jur, grade, 0, 0, 0, today);
    if (g.earliestNextDay == null || patrol.nextDay < g.earliestNextDay) {
      g.earliestNextDay = patrol.nextDay;
    }
  });
  var out = order.map(function (k) {
    var g = groups[k];
    g.earliestNextTxt = g.earliestNextDay
      ? _reg366Date(g.earliestNextDay) : '暂缺';
    g.text = g.label + '：' + g.storeCount + ' 家店' +
      '（高 ' + g.high + '、中 ' + g.mid + '、低 ' + g.low +
      (g.unknown ? '、暂缺 ' + g.unknown : '') +
      '），最近一轮巡查排在' + g.earliestNextTxt + '。';
    return g;
  });
  out.sort(function (a, b) {
    return b.high - a.high || b.storeCount - a.storeCount ||
      (a.label < b.label ? -1 : a.label > b.label ? 1 : 0);
  });
  return out.slice(0, 50);
}

/* ---------- 证据追溯 ---------- */
function _reg366SupplierTrace(store, today) {
  var item = {
    key: 'supplier', name: '进货追溯', known: false,
    ref: '', day: null, dateTxt: '暂缺',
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
    var day = Math.round(_reg366Num(o.day, 0, 100000, 0));
    var supName = _reg366Str(o.supName, 40);
    var inv = _reg366Str(o.inv, 40);
    if (!supName || !inv || day < 1 || day > today) return;
    if (!best || day > best.day) {
      best = { supName: supName, inv: inv, day: day,
        docNo: String(o.docNo || '').slice(0, 32) };
    }
  });
  if (!best) return item;
  item.known = true;
  item.ref = best.docNo;
  item.day = best.day;
  item.dateTxt = _reg366Date(best.day);
  item.text = '最近一笔进货是' + item.dateTxt + '向' + best.supName +
    '进的' + best.inv +
    (best.docNo ? '（采购单 ' + best.docNo + '）' : '') +
    '，索证索票与进货台账以这张单为准，查追溯先对这张单。';
  return item;
}
function _reg366Evidence(store, cv, clues, cases, entries, today) {
  var out = [];
  clues.forEach(function (c) {
    out.push({
      key: 'clue-' + c.kind, name: c.kindName + '线索来源',
      known: true, ref: c.clueKey, day: today,
      dateTxt: _reg366Date(today),
      text: '来源：' + c.source + '。' + c.text,
    });
  });
  if (cv) {
    cv.licenses.forEach(function (l) {
      out.push({
        key: 'license-' + l.key, name: l.name, known: !!l.known,
        ref: '', day: null,
        dateTxt: l.known ? l.expiryTxt : '暂缺',
        text: l.text,
      });
    });
    (cv.foodRisks || []).filter(function (r) {
      return r.known && r.level >= 2;
    }).slice(0, 4).forEach(function (r) {
      out.push({
        key: 'foodrisk-' + r.key, name: r.name, known: true,
        ref: '', day: today, dateTxt: _reg366Date(today),
        text: r.text,
      });
    });
  } else {
    out.push({
      key: 'license', name: '证照与食安事项', known: false,
      ref: '', day: null, dateTxt: '暂缺',
      text: '这家店证照与食安的账暂缺，许可证、健康证哪天到期先判不了，不编。',
    });
  }
  out.push(_reg366SupplierTrace(store, today));
  cases.slice(0, 6).forEach(function (c) {
    out.push({
      key: 'case-' + c.id, name: c.kindName + '案件记录',
      known: true, ref: c.id,
      day: c.closedDay || c.rectifyDay || c.orderedDay || null,
      dateTxt: (c.closedDay || c.rectifyDay || c.orderedDay)
        ? _reg366Date(c.closedDay || c.rectifyDay || c.orderedDay) : '暂缺',
      text: c.resultTxt + '。',
    });
  });
  var raw = _reg366RawGov();
  if (raw && Array.isArray(raw.log) && cases.length) {
    var caseIds = {};
    cases.forEach(function (c) { caseIds[c.id] = true; });
    raw.log.filter(function (l) {
      return l && caseIds[String(l.caseId || '')];
    }).slice(0, 3).forEach(function (l) {
      var day = Math.round(_reg366Num(l.day, 0, 100000, 0));
      out.push({
        key: 'govlog', name: '监管记录', known: true,
        ref: String(l.caseId || '').slice(0, 32),
        day: day || null,
        dateTxt: day ? _reg366Date(day) : '暂缺',
        text: String(l.text || '').slice(0, 220),
      });
    });
  }
  entries.slice(0, 6).forEach(function (o) {
    out.push({
      key: 'receipt-' + o.docNo,
      name: o.kind === 'submit' ? '提交材料回执' : '安排整改回执',
      known: true, ref: o.docNo, day: o.day,
      dateTxt: _reg366Date(o.day), text: o.basis,
    });
  });
  return out.slice(0, 24);
}

/* ---------- 自主巡查视图（只看不落键） ---------- */
function reg366View(storeId) {
  var today = _reg366Day();
  var store = _reg366Store(storeId);
  var cache = Object.create(null);
  var base = {
    known: false, day: today, dateTxt: _reg366Date(today),
    store: null,
    stores: _reg366Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店') };
    }),
    cashYuan: _reg366Cash(),
    jurisdiction: null, jurisdictions: [],
    risk: null, patrol: null, schedule: [],
    procedure: { stages: _reg366Stages.slice(),
      outcomes: _reg366Outcomes.slice(),
      text: '一件监管的事从线索起步，依次核查、立案、调查取证、' +
        '事实认定、告知，作出决定后整改复查，最后归档；' +
        '走到哪一步、结果是哪一种，看查实的证据，' +
        '投诉与线索都不等于违法。' },
    complaint: null, clues: [], cases: [], evidence: [],
    actions: null, entries: [], missing: [], text: '',
  };
  if (!store) {
    base.text = (storeId != null && storeId !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看巡查排期。'
      : '眼下还没有门店，等第一家店开起来再看巡查排期。';
    base.missing.push(base.text);
    base.risk = _reg366Risk(null, null);
    base.complaint = { known: false, rating: null, clueCount: 0,
      text: '投诉的账暂缺。投诉不等于违法，核查属实才谈得上处理。' };
    base.jurisdictions = _reg366Jurisdictions(today, cache);
    return base;
  }
  var operating = _reg366Operating(store);
  var jurisdiction = _reg366Jurisdiction(store);
  base.store = {
    id: store.id, name: String(store.name || '没名字的店'),
    city: jurisdiction.city, district: jurisdiction.district,
    zone: jurisdiction.zone, kind: String(store.kind || ''),
    status: String(store.status || ''), operating: operating,
  };
  base.jurisdiction = jurisdiction;
  if (!jurisdiction.known) base.missing.push(jurisdiction.text);
  var cv = _reg366ComplianceView(store);
  if (!cv) {
    base.missing.push(base.store.name +
      '合规与食安的账暂缺，风险分级先判不了，不编档案。');
  }
  var rawCases = _reg366RawCases(store);
  if (!_reg366GovPresent()) {
    base.missing.push('监管那边的账暂缺，线索与案件先判不了，' +
      '提交材料与安排整改也先办不了，不编。');
  } else if (rawCases == null) {
    /* 监管在场但这家店还没案件记录，不是账缺 */
    rawCases = [];
  }
  var clues = _reg366Clues(store, cv, rawCases, today);
  var cases = _reg366CaseViews(rawCases, today);
  base.clues = clues;
  base.cases = cases;
  base.risk = _reg366Risk(store, cv);
  var marketClues = clues.filter(function (c) { return c.inScope; });
  var openCases = cases.filter(function (c) {
    return c.inScope && c.status !== 'closed';
  });
  cache[String(store.id)] = { cv: cv, rawCases: rawCases,
    clues: marketClues, open: openCases, grade: base.risk.grade };
  base.schedule = operating ? _reg366Schedule(store, today, cache) : [];
  base.jurisdictions = _reg366Jurisdictions(today, cache);
  var mine = null;
  base.schedule.forEach(function (r) { if (r.selected) mine = r; });
  var patrol = _reg366Patrol(store, jurisdiction, base.risk.grade,
    marketClues.length, openCases.length,
    cv ? cv.expiredCount : 0, today);
  patrol.priority = mine ? mine.priority : null;
  patrol.priorityTotal = base.schedule.length;
  patrol.focus = _reg366Focus(store, cv, base.risk.grade, clues, cases);
  patrol.basisTxt = '排期照辖区风险排：' + base.risk.gradeTxt +
    '，约每 ' + patrol.cycleDays + ' 天一轮' +
    (marketClues.length ? '，眼下有 ' + marketClues.length + ' 条线索待核查' : '') +
    (openCases.length ? '，有 ' + openCases.length + ' 件案件在办' : '') +
    (cv && cv.expiredCount ? '，有 ' + cv.expiredCount + ' 张证已经过期' : '') +
    '。';
  patrol.text = !operating
    ? base.store.name + '眼下没在营业，巡查排期先停一停，等开起来再排。'
    : '下一轮巡查排在' + patrol.nextDateTxt +
      (patrol.daysUntil === 0 ? '（就是今天）'
        : '（还有 ' + patrol.daysUntil + ' 天）') +
      '，约每 ' + patrol.cycleDays + ' 天一轮' +
      (patrol.priority
        ? '，本辖区 ' + patrol.priorityTotal + ' 家店里顺位 ' +
          patrol.priority
        : '') +
      '。这一轮先看：' + patrol.focus.join('、') +
      '。排期由监管那边按辖区风险定，咱们改不了，也不用去改；' +
      '同一天看多少次都一样，把挂着的事改完、风险降下来，' +
      '往后的轮次自然排得松些。';
  base.patrol = patrol;
  var rating = _reg366RatingOf(store, cv);
  var complaintClues = clues.filter(function (c) {
    return c.kind === 'complaint';
  }).length;
  var complaintCases = cases.filter(function (c) {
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
          '也可能查实问题责令整改，结果看证据。'
        : complaintCases
          ? '，眼下有消费者投诉案件在办，按程序走到哪一步看下面。'
          : '，眼下没有消费者投诉线索，把顾客评价的日常做好就是。'),
  };
  base.known = !!jurisdiction.city || !!(cv && cv.known) ||
    _reg366GovPresent();
  /* 两件亲手动作能不能办 */
  var st = _reg366Peek();
  var rec = st ? st.stores[String(store.id)] : null;
  var entries = st ? st.entries.filter(function (o) {
    return String(o.storeId) === String(store.id);
  }) : [];
  base.entries = entries.slice(0, 6).map(function (o) {
    return { docNo: o.docNo, kind: o.kind,
      kindTxt: o.kind === 'submit' ? '提交核查材料' : '安排整改',
      day: o.day, dateTxt: _reg366Date(o.day),
      caseId: o.caseId, clueKey: o.clueKey,
      amountYuan: o.amountYuan, basis: o.basis };
  });
  base.evidence = _reg366Evidence(store, cv, clues, cases, entries, today);
  base.evidence.forEach(function (e) {
    if (!e.known) base.missing.push(e.name + '暂缺：' + e.text);
  });
  var lastSubmit = rec ? rec.lastSubmitDay : 0;
  var submitTarget = marketClues[0] || null;
  var submit = { kind: 'submit', name: '提交核查材料', can: false, why: '',
    cost: null, clueKey: submitTarget ? submitTarget.clueKey : '',
    clueKind: submitTarget ? submitTarget.kind : '',
    lastDay: lastSubmit || null,
    lastTxt: lastSubmit ? _reg366Date(lastSubmit) : '还没交过',
    coolUntilDay: lastSubmit ? lastSubmit + _reg366Params.submitCoolDays : null };
  if (!operating) {
    submit.why = base.store.name + '眼下没在营业，等开起来再提交核查材料。';
  } else if (!_reg366GovPresent()) {
    submit.why = '监管那边的账暂缺，核查材料先交不上去，等监管的事记进来再看。';
  } else if (!submitTarget) {
    submit.why = openCases.length
      ? '这家店的线索已经立案在办，先把认定结果的整改做完，不用再交核查材料。'
      : '这家店眼下没有待核查的线索，不用白交材料；' +
        '等巡查或投诉真有线索记下，再整理材料配合核查。';
  } else if (lastSubmit &&
      lastSubmit + _reg366Params.submitCoolDays > today) {
    submit.why = '这家店' + _reg366Date(lastSubmit) +
      '刚交过核查材料，先等监管那边核查，' +
      _reg366Date(lastSubmit + _reg366Params.submitCoolDays) +
      '之后再看要不要补交。';
    submit.cooldown = true;
  } else {
    submit.can = true;
    submit.why = '把' + submitTarget.kindName +
      '线索的材料整理好交上去配合核查，认定以证据为准；' +
      '认定一般问题责令整改不罚款，认定严重问题罚款当场从公司现金缴纳。';
  }
  var rectifyTarget = null;
  cases.forEach(function (c) {
    if (!rectifyTarget && c.inScope && c.status === 'ordered') {
      rectifyTarget = c;
    }
  });
  var lastRectify = rec ? rec.lastRectifyDay : 0;
  var rectify = { kind: 'rectify', name: '安排整改', can: false, why: '',
    cost: rectifyTarget ? rectifyTarget.rectifyCost : null,
    caseId: rectifyTarget ? rectifyTarget.id : '',
    lastDay: lastRectify || null,
    lastTxt: lastRectify ? _reg366Date(lastRectify) : '还没安排过' };
  if (!operating) {
    rectify.why = base.store.name + '眼下没在营业，等开起来再安排整改。';
  } else if (!_reg366GovPresent()) {
    rectify.why = '监管那边的账暂缺，整改先安排不了，等监管的事记进来再看。';
  } else if (!rectifyTarget) {
    rectify.why = openCases.length
      ? '这家店的案件已经在整改中，等监管复查就是，不用重复花钱。'
      : '这家店眼下没有责令整改的案件，不用白花整改费；' +
        '先把日常卫生、证照与进货台账盯紧。';
  } else {
    rectify.can = true;
    rectify.why = '按' + rectifyTarget.kindName +
      '案件的认定结果安排整改，整改费 ' +
      _reg366Money(rectifyTarget.rectifyCost) +
      '从公司现金付，改完等监管复查，复查通过才结案归档。';
  }
  base.actions = { submit: submit, rectify: rectify };
  base.text = jurisdiction.text + patrol.text + base.risk.text +
    base.complaint.text +
    (cases.length
      ? '监管那边有 ' + cases.length + ' 件这家店的事，程序走到哪一步看下面。'
      : marketClues.length
        ? '眼下有 ' + marketClues.length + ' 条线索待核查，还没认定。'
        : '眼下没有监管线索与案件，巡查来了配合检查就是。');
  return base;
}

/* ---------- 亲手动作（经监管原有出口） ---------- */
function _reg366Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _reg366Msg = msg;
  return r;
}
function _reg366DocNo(seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return 'XC-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _reg366EvidenceRefs(view) {
  return view.evidence.filter(function (e) { return e.known && e.ref; })
    .slice(0, 4).map(function (e) { return e.name + ' ' + e.ref; })
    .join('、');
}
/* 钱与认定都在监管出口里走完，本卡只在办成后留一张回执
 * 对账；办不成把刚落的键收回去，整笔零副作用。 */
function _reg366Do(kind, storeId, opts) {
  opts = _reg366Opts(opts);
  var isSubmit = kind === 'submit';
  var name = isSubmit ? '提交核查材料' : '安排整改';
  if (_reg366BadId(storeId)) {
    return _reg366Reject('store',
      '没认出这是哪家店，先选一家店再' + name + '，什么都没动。');
  }
  var store = _reg366Store(storeId);
  if (!store) {
    return _reg366Reject('store',
      '没认出这是哪家店，先选一家店再' + name + '，什么都没动。');
  }
  var view = reg366View(store.id);
  var action = isSubmit ? view.actions.submit : view.actions.rectify;
  if (!action.can) {
    var reason = !view.store.operating ? 'closed'
      : action.cooldown ? 'cooldown'
      : !_reg366GovPresent() ? 'missing' : 'nothing';
    return _reg366Reject(reason, action.why + '什么都没动。',
      { cost: action.cost });
  }
  if (!isSubmit) {
    var cash = _reg366Cash();
    if (cash == null || cash < action.cost) {
      return _reg366Reject('cash',
        '给' + view.store.name + '安排整改要 ' +
        _reg366Money(action.cost) + '，公司现金眼下' +
        (cash == null ? '对不上' : '只有 ' + _reg366Money(cash)) +
        '，不够付，先筹够再办，什么都没动。', { cost: action.cost });
    }
  }
  var today = _reg366Day();
  var had = _reg366HasState();
  var st = _reg366Ensure();
  if (!st) {
    return _reg366Reject('settle',
      name + '没能记上，这回没办成，什么都没动，稍后再试。');
  }
  var r = null;
  try {
    r = isSubmit
      ? gov352Do('cooperate', action.clueKey, opts)
      : gov352Do('rectify', action.caseId, opts);
  } catch (e) { r = null; }
  if (!r || typeof r !== 'object' || !r.ok) {
    if (!had) {
      try { delete GAME.state.cross.reg366; } catch (e) {}
    }
    if (r && typeof r === 'object') {
      _reg366Msg = r.msg || '';
      var out = {};
      Object.keys(r).forEach(function (k) { out[k] = r[k]; });
      out.action = kind;
      return out;
    }
    return _reg366Reject('settle',
      name + '没能办成，什么都没动，稍后再试。');
  }
  var amount = Math.round(_reg366Num(
    isSubmit ? (r.fine != null ? r.fine : r.cost) : r.cost,
    0, 5000000, 0));
  var caseId = (r.case && r.case.id) ? String(r.case.id)
    : (isSubmit ? '' : action.caseId);
  var seq = st.seq + 1;
  var docNo = _reg366DocNo(seq, today);
  var refs = _reg366EvidenceRefs(view);
  var basis = view.store.name + name + '（回执 ' + docNo + '，' +
    view.dateTxt + '）：' +
    (isSubmit
      ? '就' + _reg366KindNames[action.clueKind] + '线索提交材料配合核查' +
        (caseId ? '，案件 ' + caseId : '') + '，监管那边认定' +
        (amount > 0
          ? '严重问题，罚款 ' + _reg366Money(amount) + ' 已从公司现金缴纳'
          : '一般问题，责令整改、不罚款') + '。'
      : '按案件 ' + caseId + ' 的认定结果安排整改，整改费 ' +
        _reg366Money(amount) + ' 已从公司现金付清，改完等监管复查。') +
    (refs ? '证据对账：' + refs + '。' : '') +
    '下一轮巡查仍排在' + view.patrol.nextDateTxt +
    '，排期不因交材料、安排整改而改；认定、复查、结案由监管那边按程序办。';
  st.seq = seq;
  var key = String(store.id);
  var rec = st.stores[key] || {
    storeId: store.id, lastSubmitDay: 0, submitCount: 0,
    lastRectifyDay: 0, rectifyCount: 0,
  };
  if (isSubmit) { rec.lastSubmitDay = today; rec.submitCount++; }
  else { rec.lastRectifyDay = today; rec.rectifyCount++; }
  st.stores[key] = rec;
  st.entries.unshift({
    id: 'reg366-' + seq, docNo: docNo, kind: kind,
    storeId: store.id, storeName: String(store.name || ''),
    day: today, caseId: caseId,
    clueKey: isSubmit ? action.clueKey : '',
    amountYuan: amount, basis: basis,
  });
  _reg366Clean(st);
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('法务合规中心', '吴律师',
        view.store.name + name + '办完了（回执 ' + docNo + '）' +
        (amount > 0 ? '，花了 ' + _reg366Money(amount) : '，没花钱') +
        '，认定与复查由监管那边按程序办。', '法务');
    }
  } catch (e) {}
  _reg366Msg = '✓ ' + name + '办完了：' + view.store.name +
    '（回执 ' + docNo + '）' +
    (amount > 0 ? '，' + _reg366Money(amount) + ' 已从公司现金付清'
      : '，没花钱') +
    '。下一轮巡查仍排在' + view.patrol.nextDateTxt +
    '，认定、复查、结案由监管那边按程序办。';
  return { ok: true, action: kind, docNo: docNo,
    storeId: store.id, kind: kind, caseId: caseId,
    clueKey: isSubmit ? action.clueKey : '',
    cost: amount, fine: isSubmit ? amount : 0,
    basis: basis, msg: _reg366Msg, dateTxt: view.dateTxt,
    patrolNextTxt: view.patrol.nextDateTxt };
}
function reg366Submit(storeId, opts) {
  return _reg366Do('submit', storeId, opts);
}
function reg366Rectify(storeId, opts) {
  return _reg366Do('rectify', storeId, opts);
}
function reg366Act(action, storeId, opts) {
  if (action === 'submit') return reg366Submit(storeId, opts);
  if (action === 'rectify') return reg366Rectify(storeId, opts);
  return _reg366Reject('action',
    '企业能亲手办的就两样：提交核查材料、安排整改。' +
    '巡查排期由监管那边定，咱们改不了，什么都没动。');
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _reg366BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _reg366Row(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _reg366Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _reg366Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _reg366Esc(valueTxt) + '</span></div>';
}
function _reg366StageTxt(stages) {
  return stages.map(function (s) {
    return (s.state === 'done' ? '✓' : s.state === 'current' ? '●' : '○') +
      s.name;
  }).join(' → ');
}
function reg366CardHTML(storeId) {
  var view = reg366View(storeId);
  var html = '<div class="reg366-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '吴律师把监管那边给这家店排的巡查摆在桌上：哪天到、这一轮先看什么、' +
    '线索与案件走到哪一步、证据能对上哪些账。排期由监管那边按辖区风险定，' +
    '咱们改不了；能亲手办的是提交核查材料、安排整改。' +
    '</div>';
  if (_reg366Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _reg366Esc(_reg366Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-reg366-store="' +
        _reg366Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _reg366BtnStyle(active) + '">' +
        _reg366Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _reg366Esc(m) + '</div>';
    });
    view.jurisdictions.forEach(function (g) {
      html += '<div style="margin:4px 0">' + _reg366Esc(g.text) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _reg366Esc(view.text) +
    (view.cashYuan == null ? ''
      : '公司现金眼下 ' + _reg366Money(view.cashYuan) + '。') +
    '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _reg366Esc(view.store.name) + '的自主巡查排期（风险分级 ' +
    _reg366Esc(view.risk.gradeTxt) + '）</div>';
  html += _reg366Row('所属辖区',
    view.jurisdiction.baseName || view.jurisdiction.agencyName || '暂缺',
    view.jurisdiction.text);
  html += _reg366Row('下一轮巡查', view.patrol.nextDateTxt,
    view.patrol.text);
  html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
    _reg366Esc(view.patrol.basisTxt + view.risk.disclaimer) + '</div>';
  if (view.schedule.length > 1) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '本辖区排期顺序</div>';
    view.schedule.forEach(function (r) {
      html += _reg366Row(
        '顺位 ' + r.priority + '　' + r.storeName +
          (r.selected ? '（这家店）' : ''),
        r.nextDateTxt, r.text);
    });
  }
  if (view.jurisdictions.length > 1) {
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">各辖区：' +
      _reg366Esc(view.jurisdictions.map(function (g) {
        return g.text;
      }).join('')) + '</div>';
  }
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '线索与案件走到哪一步</div>';
  html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
    _reg366Esc(view.procedure.text + '可能的结果：' +
      view.procedure.outcomes.join('；') + '。') + '</div>';
  html += '<div style="margin:4px 0">' +
    _reg366Esc(view.complaint.text) + '</div>';
  view.clues.forEach(function (c) {
    html += '<div style="margin:4px 0">▲ ' +
      _reg366Esc(c.kindName + '线索 · ' + _reg366StageTxt(c.stages)) +
      '<div style="opacity:.85;font-size:12px">' +
      _reg366Esc(c.text) + '</div></div>';
  });
  view.cases.forEach(function (c) {
    html += '<div style="margin:4px 0">▲ ' +
      _reg366Esc(c.kindName + ' · ' + c.statusName + ' · ' +
        _reg366StageTxt(c.stages)) +
      '<div style="opacity:.85;font-size:12px">' +
      _reg366Esc(c.text) + '</div></div>';
  });
  if (!view.clues.length && !view.cases.length) {
    html += '<div style="margin:4px 0">● 眼下没有监管线索与案件，' +
      '巡查来了配合检查就是。</div>';
  }
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '证据追溯</div>';
  view.evidence.forEach(function (e) {
    html += _reg366Row(e.name + '　' + (e.known ? '● 有账' : '? 暂缺'),
      e.ref || e.dateTxt, e.text);
  });
  var acts = [view.actions.submit, view.actions.rectify];
  html += '<div style="margin:6px 0">';
  acts.forEach(function (a) {
    if (a.can) {
      html += '<button type="button" data-reg366-' + a.kind + '="' +
        _reg366Esc(view.store.id) + '" style="' +
        _reg366BtnStyle(false) + '">' +
        (a.kind === 'rectify'
          ? '安排整改 · ' + _reg366Money(a.cost)
          : '提交核查材料') + '</button>';
    }
  });
  html += '</div>';
  acts.forEach(function (a) {
    html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
      _reg366Esc(a.name + '：上回' + a.lastTxt + '。' + a.why) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _reg366Esc(m) + '</div>';
  });
  if (view.entries.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店的回执</div>';
    view.entries.forEach(function (o) {
      html += _reg366Row(o.dateTxt + ' · ' + o.docNo,
        o.kindTxt + (o.amountYuan > 0
          ? ' · ' + _reg366Money(o.amountYuan) : ' · 没花钱'),
        o.basis);
    });
  }
  html += '</div>';
  return html;
}
function reg366Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = reg366CardHTML(_reg366SelStore);
          reg366Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._reg366Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._reg366Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-reg366-store]', function (b) {
    _reg366SelStore = b.getAttribute('data-reg366-store');
    draw();
  });
  var act = function (attr, fn) {
    bindAll('[' + attr + ']', function (b) {
      var sid = b.getAttribute(attr);
      if (sid != null && sid !== '') _reg366SelStore = sid;
      var view = reg366View(_reg366SelStore);
      if (view.store) fn(view.store.id);
      draw();
    });
  };
  act('data-reg366-submit', function (sid) { reg366Submit(sid); });
  act('data-reg366-rectify', function (sid) { reg366Rectify(sid); });
}
/* 总部总览挂载：整张卡摆到眼前，选店办事后重画。 */
function reg366Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _reg366SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>市场监管自主巡查</h4><div id="reg366Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#reg366Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = reg366CardHTML(_reg366SelStore);
    reg366Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 市场监管自主巡查结束 v3.66 ================= */
