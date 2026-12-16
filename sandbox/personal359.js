/* ================= 我的房子和车（sandbox/personal359.js）v3.59 =================
 * 创始人「私人生活」页新增「我的房子和车」卡：老板名下每
 * 套房子、每辆车一个月养它要花多少、空着要花多少、车还
 * 值多少，一屏看清，与公司账严格分开。
 *   ① 持有成本逐套逐辆摆：读创始人名下资产现账（与个人
 *      月度账单 personal355 同一本账）。现账里房子是物业、
 *      水电合在一笔每月打理费（monthCostC），车是保险、油
 *      费、保养合在一笔，账上暂未拆开——卡上把物业费、
 *      水电燃气、日常维修（车是油费或电费、保险、保养、
 *      停车）逐项摆出来，金额明说暂缺、未分开记，只给合
 *      笔总数，绝不编分项数。租着用的房车列每月租金。
 *   ② 出租与空置：已经租出去的房子读整栋房产那本账
 *      （cross.property348 的租客与租金，只读不改），摆每
 *      月租金与空置层数；本月租金到账读个人流水里正数的
 *      rent，与 personal355 同一口径。空置的房子摆每月空
 *      置还要花的打理费。自住房是自己住的，不算空置。
 *   ③ 车辆折旧与二手估值：每月估值约少多少按车龄折旧率
 *      （driftAnnual）与现估值（valueC）算，只看不扣现
 *      金；买入价、现估值、这些年估值少了多少、急售约能
 *      到手多少（估值八二折，既有急售口径）都标明是估算，
 *      没卖出就不算到手钱。
 *   ④ 亲手动作两件，都只动个人这本账：
 *      · 空置房产挂牌出租 / 下架：要价按现账估值定，估值
 *        年租金约百分之三、按月折算、整百取整，同一套房
 *        要价不会变来变去。本卡只记挂牌状态台账，绝不自
 *        己收租、绝不自己往个人账户打钱——租金到账只走
 *        既有月度出口（每月 1 日个人账单那条路，personal355
 *        转交 fdrTick；整栋房产的租金由那本账收），本卡不
 *        另开收租路、不双计。已经在整栋房产页经营招租的
 *        房子不在这里重复挂牌，指去那页办。自住房、出售
 *        中、租着用的、已经挂着的，一律说清缘由、什么都
 *        不记。
 *      · 车辆安排深度保养：日常保养已含在每月打理费里，
 *        这里是额外一次深度保养，价钱按现估值定（估值的
 *        千分之五，六百到八千之间、整百取整）。真扣个人
 *        账户一处出口（_fdrBankAddC），个人流水留一笔凭
 *        证，绝不动公司现金；钱不够明说差多少、什么都不
 *        扣。同一辆车九十天内只安排一次，冷却中明说下次
 *        能安排的日期。
 * 状态挂 GAME.state.cross.personal359（随全量克隆进存档，
 * 存档格式仍为 1），懒种子：只看卡、看房车都不落键，第
 * 一次真挂牌或真保养才落键；旧档没有这一格照常打开，开
 * 局零变化。读不到的账明说暂缺，不编数。文案只写游戏世
 * 界的事，日期一律年月日，按钮不小于 44px、带字带形，
 * 暖象牙、墨绿、黄铜金。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 personal355.js 之后即可（创始人
 *     账、个人账户、整栋房产账都守卫读取，缺席明说暂缺
 *     或拒绝动作、零副作用）；
 *   - 挂载：创始人私人生活页（founder-ui 私人生活页签
 *     末尾）personal355Mount 之后、romance356Mount 之前
 *     加 personal359Mount(el, rerender) 一行（rerender
 *     为整页重画回调，不给则卡内自重画）；或
 *     personal359CardHTML() 摆卡 + personal359Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 personal359Restore(存档里的
 *     cross.personal359，旧档传 undefined 清残留），与
 *     personal355Restore 同处调用；只读看调
 *     personal359View()。动作入口：
 *     personal359ListRent(assetId) 挂牌出租、
 *     personal359UnlistRent(assetId) 下架、
 *     personal359ServiceCar(assetId) 安排深度保养；
 *   - 收租口径提醒：本卡只记挂牌台账、不收租。现账里个
 *     人名下单套房（非整栋房产页经营的）还没有自动收租
 *     的月度出口——fdrTick 每月只扣打理费等支出，租金收
 *     入只读流水正数 rent。集成时若要让本卡挂牌的房子
 *     真租出收钱，须在既有月度出口里读本台账统一结算
 *     （一处出口），不要在本卡另开收钱路，免得与整栋房
 *     产那本账双计；在此之前卡上只说挂牌招租、不承诺已
 *     租出或租金到账。
 * 函数名查重：personal359 / _personal359 前缀在 sandbox
 * 内无重名（2026-12-16 grep 核过；personal355 的
 * personal355 / _per355 与本文件不重）。 */
var _personal359Params = {
  rentYieldAnnual: 0.03,   /* 挂牌要价：估值年租金约百分之三（与整栋房产住宅口径一致） */
  serviceRate: 0.005,      /* 深度保养价：现估值的千分之五 */
  serviceMinYuan: 600,
  serviceMaxYuan: 8000,
  serviceCooldownDays: 90, /* 同一辆车九十天内只安排一次深度保养 */
  listingCap: 128,
  serviceCap: 128,
  histCap: 24,
};
var _personal359Msg = '';

/* ---------- 小工具 ---------- */
function _personal359Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _personal359Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _personal359BadId(id) {
  return typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id) ||
    id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _personal359Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _personal359DateObj(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 4, 4 + (Math.floor(day) - 1));
}
function _personal359Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _personal359DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _personal359Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _personal359Y(c) { return Math.round((+c || 0)) / 100; }
/* 名下资产读数封顶：估值买入价最高二十亿、每月打理费与
 * 租金最高一百万，坏账塞个天文数不毒卡面与挂牌要价。 */
function _personal359AssetYuan(c, capYuan) {
  var n = +c;
  if (!isFinite(n) || n <= 0) return 0;
  return Math.min(capYuan, Math.round(n) / 100);
}
function _personal359BuyTxt(a, today) {
  var d = Math.floor(+a.buyDay);
  return (isFinite(d) && d >= 1 && d <= today) ? _personal359Date(d) : '';
}
function _personal359Round100(yuan) {
  return Math.max(100, Math.round(yuan / 100) * 100);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _personal359HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.personal359 &&
      typeof GAME.state.cross.personal359 === 'object' &&
      !Array.isArray(GAME.state.cross.personal359));
  } catch (e) { return false; }
}
function _personal359Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, listings: {}, services: {},
    history: [], stats: { listed: 0, unlisted: 0, serviced: 0, serviceCostTotal: 0 } };
}
/* 坏档清洗：原型键、认不出的资产、未来日子、天文数、多余
 * 格子一律收回界内。只清洗已有状态，不给旧档添格。 */
function _personal359Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _personal359Day();
  var clampDay = function (v) {
    return Math.min(today, Math.round(_personal359Num(v, 0, 100000, 0)));
  };
  st.v = 1;
  st.seq = Math.round(_personal359Num(st.seq, 0, 1000000, 0));
  st.engagedDay = clampDay(st.engagedDay);
  var listings = {};
  var rawList = (st.listings && typeof st.listings === 'object' &&
    !Array.isArray(st.listings)) ? st.listings : {};
  Object.keys(rawList).slice(0, 400).forEach(function (k) {
    if (_personal359BadId(k) || Object.keys(listings).length >= _personal359Params.listingCap) return;
    var r = rawList[k];
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    var ask = Math.round(_personal359Num(r.askRentYuan, 0, 10000000, 0));
    if (!(ask > 0)) return;
    listings[k] = { askRentYuan: ask, listDay: clampDay(r.listDay) };
  });
  st.listings = listings;
  var services = {};
  var rawSvc = (st.services && typeof st.services === 'object' &&
    !Array.isArray(st.services)) ? st.services : {};
  Object.keys(rawSvc).slice(0, 400).forEach(function (k) {
    if (_personal359BadId(k) || Object.keys(services).length >= _personal359Params.serviceCap) return;
    var r = rawSvc[k];
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    services[k] = {
      lastDay: clampDay(r.lastDay),
      costYuan: Math.round(_personal359Num(r.costYuan, 0, 1000000, 0)),
      count: Math.round(_personal359Num(r.count, 0, 100000, 0)),
    };
  });
  st.services = services;
  st.history = (Array.isArray(st.history) ? st.history : [])
    .filter(function (x) {
      return x && typeof x === 'object' && x.text &&
        ['list', 'unlist', 'service'].indexOf(x.kind) >= 0;
    })
    .slice(0, _personal359Params.histCap)
    .map(function (x) {
      return { day: clampDay(x.day),
        assetId: _personal359BadId(x.assetId) ? '' : x.assetId,
        name: String(x.name || '').slice(0, 40),
        kind: x.kind, text: String(x.text).slice(0, 300),
        costYuan: Math.round(_personal359Num(x.costYuan, 0, 1000000, 0)) };
    });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats))
    ? st.stats : {};
  st.stats = {
    listed: Math.round(_personal359Num(stats.listed, 0, 100000, 0)),
    unlisted: Math.round(_personal359Num(stats.unlisted, 0, 100000, 0)),
    serviced: Math.round(_personal359Num(stats.serviced, 0, 100000, 0)),
    serviceCostTotal: Math.round(_personal359Num(stats.serviceCostTotal, 0, 100000000, 0)),
  };
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'listings', 'services', 'history', 'stats']
        .indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _personal359Peek() {
  if (!_personal359HasState()) return null;
  try { return _personal359Clean(GAME.state.cross.personal359); } catch (e) { return null; }
}
function _personal359Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_personal359HasState()) GAME.state.cross.personal359 = _personal359Blank(_personal359Day());
  return _personal359Clean(GAME.state.cross.personal359);
}
/* 读档后以存档为准：传存档里的 personal359，旧档传
 * undefined 删掉残留，不串档。 */
function personal359Restore(saved) {
  if (arguments.length === 0) return _personal359Peek();
  _personal359Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.personal359 = _personal359Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.personal359;
  }
  return _personal359Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
/* 名下资产的账：已有原账读原账；还没落键时读开局名下那套
 * 房那辆车的样子（fdrState(false) 只看不落键）；读不到就
 * 明说暂缺。与 personal355 同一本账、同一读法。 */
function _personal359FlView() {
  try {
    var fl = GAME.state.founderLife;
    if (fl && typeof fl === 'object' && !Array.isArray(fl)) return { fl: fl, landed: true };
  } catch (e) {}
  try {
    if (typeof fdrState === 'function') {
      var seed = fdrState(false);
      if (seed && typeof seed === 'object') return { fl: seed, landed: false };
    }
  } catch (e) {}
  return null;
}
function _personal359Assets(fl, kind) {
  return (Array.isArray(fl.assets) ? fl.assets.slice(0, 1000) : []).filter(function (a) {
    return a && typeof a === 'object' && a.kind === kind && a.status !== '已售' &&
      !_personal359BadId(String(a.id || ''));
  });
}
function _personal359AssetById(fl, assetId) {
  var all = Array.isArray(fl.assets) ? fl.assets.slice(0, 1000) : [];
  for (var i = 0; i < all.length; i++) {
    if (all[i] && String(all[i].id) === assetId) return all[i];
  }
  return null;
}
/* 整栋房产那本账只读：哪套个人房已在那页经营、租出去几层、
 * 每月租金多少、空置几层。只读 cross 原样，不清洗、不落键，
 * 免得看一眼就惊动那本账。 */
function _personal359Prop348ByFlId() {
  var out = {};
  try {
    var st = GAME.state.cross && GAME.state.cross.property348;
    if (!st || typeof st !== 'object' || Array.isArray(st) ||
        !st.props || typeof st.props !== 'object' || Array.isArray(st.props)) return out;
    Object.keys(st.props).forEach(function (k) {
      if (_personal359BadId(k)) return;
      var rec = st.props[k];
      if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return;
      var flId = rec.flId == null ? '' : String(rec.flId);
      if (_personal359BadId(flId) || out[flId]) return;
      var rentInYuan = 0, tenantFloors = 0, listingFloors = 0, vacantFloors = 0;
      (Array.isArray(rec.floors) ? rec.floors.slice(0, 200) : []).forEach(function (f) {
        if (!f || typeof f !== 'object') return;
        if (f.tenant && typeof f.tenant === 'object') {
          tenantFloors += 1;
          rentInYuan += Math.max(0, Math.round(_personal359Num(f.tenant.rentYuan, 0, 10000000, 0)));
        } else if (f.listing && typeof f.listing === 'object') {
          listingFloors += 1;
        } else {
          vacantFloors += 1;
        }
      });
      out[flId] = { rentInYuan: Math.min(10000000, rentInYuan),
        tenantFloors: tenantFloors,
        listingFloors: listingFloors, vacantFloors: vacantFloors };
    });
  } catch (e) {}
  return out;
}
/* 本月租金到账：个人流水正数 rent，与 personal355 同口径 */
function _personal359RentInThisMonthYuan(fl, today) {
  var dt = _personal359DateObj(today);
  var monthStart = today - (dt.getDate() - 1);
  var sumC = 0;
  (Array.isArray(fl.ledger) ? fl.ledger.slice(-5000) : []).forEach(function (l) {
    if (!l || l.kind !== 'rent') return;
    var d = Math.floor(+l.day);
    if (!isFinite(d) || d < monthStart || d > today) return;
    var amt = +l.amountC;
    if (isFinite(amt) && amt > 0) sumC += Math.min(100000000000, amt);
  });
  return Math.min(1000000000, _personal359Y(sumC));
}
function _personal359AskRentYuan(asset) {
  var valueYuan = _personal359AssetYuan(asset.valueC, 2000000000);
  if (!(valueYuan > 0)) return null;
  return _personal359Round100(valueYuan * _personal359Params.rentYieldAnnual / 12);
}
function _personal359ServiceQuoteYuan(asset) {
  var valueYuan = _personal359AssetYuan(asset.valueC, 2000000000);
  var raw = valueYuan * _personal359Params.serviceRate;
  var clamped = Math.max(_personal359Params.serviceMinYuan,
    Math.min(_personal359Params.serviceMaxYuan, raw));
  return _personal359Round100(clamped);
}
function _personal359UrgentFactor() {
  try {
    if (typeof FDR_PARAMS !== 'undefined' && FDR_PARAMS &&
        typeof FDR_PARAMS.urgentFactor === 'number' &&
        FDR_PARAMS.urgentFactor > 0 && FDR_PARAMS.urgentFactor <= 1) {
      return FDR_PARAMS.urgentFactor;
    }
  } catch (e) {}
  return 0.82;
}
var _personal359HouseParts = ['物业费', '水电燃气', '日常维修'];
var _personal359CarParts = ['油费或电费', '保险', '保养', '停车'];
function _personal359CostParts(labels) {
  /* 现账合笔未拆：逐项摆出来，金额暂缺，不编分项数 */
  return labels.map(function (label) {
    return { label: label, amountYuan: null, note: '账上未分开记' };
  });
}

/* ---------- 只读现状 ---------- */
function personal359View() {
  var today = _personal359Day();
  var base = {
    known: false, day: today, dateTxt: _personal359Date(today),
    houses: [], cars: [], totals: null, rentInThisMonthYuan: 0,
    missing: [], history: [], text: '',
  };
  var flv = _personal359FlView();
  if (!flv) {
    base.text = '你名下房子和车子的账还没对上，这里先看不了；' +
      '到创始人页看过一回，账对上了就会逐套逐辆列出来。';
    base.missing.push('名下房子与车子的账暂缺');
    return base;
  }
  var fl = flv.fl;
  var st = _personal359Peek();
  var listings = st ? st.listings : {};
  var services = st ? st.services : {};
  var prop348 = _personal359Prop348ByFlId();
  var missing = [];

  var houses = _personal359Assets(fl, 'house').map(function (a) {
    var id = String(a.id);
    var name = String(a.name || '没名字的房子').slice(0, 40);
    var rentedUse = a.status === '租赁中';
    var selling = a.status === '出售中';
    var selfHome = id === 'seed-home';
    var p348 = prop348[id] || null;
    var listing = listings[id] || null;
    var monthCostYuan = rentedUse
      ? _personal359AssetYuan(a.rentC, 1000000)
      : _personal359AssetYuan(a.monthCostC, 1000000);
    var askRentYuan = _personal359AskRentYuan(a);
    var occupancy, occupancyTxt, canList = false, listReason = '';
    if (rentedUse) {
      occupancy = 'rentedUse';
      occupancyTxt = '租着用的，每月租金从个人账户出，不算自己的资产。';
      listReason = '这套是租着用的，不是自己的房子，不能挂牌出租。';
    } else if (selling) {
      occupancy = 'selling';
      occupancyTxt = '已经挂牌出售中，先把卖房的事定下来。';
      listReason = '这套已经挂牌出售中，不能同时挂牌出租；先撤下出售再说。';
    } else if (p348 && p348.tenantFloors > 0) {
      occupancy = 'rentedOut';
      occupancyTxt = '出租中，每月租金' + _personal359Money(p348.rentInYuan) +
        '进个人账户' + (p348.vacantFloors > 0
          ? '，还有' + p348.vacantFloors + '层空着' : '，没有空置的层') + '。';
      listReason = '这套已经在房产页出租经营了，招租收租都在那页办，这里不重复挂牌，免得租金算两遍。';
    } else if (p348) {
      occupancy = 'managed';
      occupancyTxt = p348.listingFloors > 0
        ? '在房产页招租中，还没签下租客。'
        : '在房产页经营着，眼下空置' + p348.vacantFloors + '层。';
      listReason = '这套已经在房产页经营了，招租在那页办，这里不重复挂牌，免得租金算两遍。';
    } else if (listing) {
      occupancy = 'listed';
      occupancyTxt = '挂牌招租中，要价每月' + _personal359Money(listing.askRentYuan) +
        '，自' + _personal359Date(listing.listDay) + '挂牌，已挂' +
        Math.max(0, today - listing.listDay) + '天，还没签下租客，租金还没到账。';
      listReason = '这套已经挂牌招租了，不用重复挂；不想租了可以下架。';
    } else if (selfHome) {
      occupancy = 'selfHome';
      occupancyTxt = '自己住的房子，不算空置。';
      listReason = '这是自己住的房子，挂牌出租了就没地方住了，先不挂。';
    } else {
      occupancy = 'vacant';
      occupancyTxt = '空置着，没人住，每月还要花' +
        _personal359Money(monthCostYuan) + '打理费。';
      if (askRentYuan == null) {
        listReason = '这套房子的估值还没对上，先把估值看清再定租金。';
      } else {
        canList = true;
      }
    }
    return {
      id: id, name: name, status: String(a.status || '持有'),
      valueYuan: _personal359AssetYuan(a.valueC, 2000000000),
      buyPriceYuan: _personal359AssetYuan(a.buyPriceC, 2000000000),
      buyDateTxt: _personal359BuyTxt(a, today),
      monthCostYuan: monthCostYuan,
      costParts: _personal359CostParts(_personal359HouseParts),
      costNote: rentedUse ? '每月租金一笔。'
        : '物业、水电燃气、日常维修合在一笔每月打理费里，账上暂未分开记，分项金额暂缺。',
      occupancy: occupancy, occupancyTxt: occupancyTxt,
      rentInYuan: p348 ? p348.rentInYuan : 0,
      vacantFloors: p348 ? p348.vacantFloors : (occupancy === 'vacant' || occupancy === 'listed' ? 1 : 0),
      askRentYuan: listing ? listing.askRentYuan : askRentYuan,
      listDay: listing ? listing.listDay : null,
      listDateTxt: listing ? _personal359Date(listing.listDay) : '',
      listedDays: listing ? Math.max(0, today - listing.listDay) : 0,
      canList: canList, canUnlist: !!listing, listReason: listReason,
    };
  });

  var cars = _personal359Assets(fl, 'car').map(function (a) {
    var id = String(a.id);
    var name = String(a.name || '没名字的车').slice(0, 40);
    var rentedUse = a.status === '租赁中';
    var selling = a.status === '出售中';
    var valueYuan = _personal359AssetYuan(a.valueC, 2000000000);
    var buyPriceYuan = _personal359AssetYuan(a.buyPriceC, 2000000000);
    var depMonthlyYuan = 0;
    if (!rentedUse && typeof a.driftAnnual === 'number' &&
        isFinite(a.driftAnnual) && a.driftAnnual < 0) {
      depMonthlyYuan = Math.round(
        valueYuan * Math.min(0.5, -a.driftAnnual) / 12);
    }
    var svc = services[id] || null;
    var nextServiceDay = svc && svc.lastDay
      ? svc.lastDay + _personal359Params.serviceCooldownDays : null;
    var cooling = !!(nextServiceDay && nextServiceDay > today);
    var quoteYuan = _personal359ServiceQuoteYuan(a);
    var canService = !rentedUse && !selling && !cooling;
    var serviceReason = rentedUse
      ? '这辆是租着用的，保养归出租方，不用自己花钱安排。'
      : selling ? '这辆已经挂牌出售中，先把卖车的事定下来。'
      : cooling ? '上回深度保养是' + _personal359Date(svc.lastDay) +
          '，车况正好，' + _personal359Date(nextServiceDay) + '之后再安排下一次。'
      : '';
    return {
      id: id, name: name, status: String(a.status || '持有'),
      valueYuan: valueYuan, buyPriceYuan: buyPriceYuan,
      buyDateTxt: _personal359BuyTxt(a, today),
      monthCostYuan: rentedUse
        ? _personal359AssetYuan(a.rentC, 1000000)
        : _personal359AssetYuan(a.monthCostC, 1000000),
      costParts: _personal359CostParts(_personal359CarParts),
      costNote: rentedUse ? '每月租金一笔。'
        : '油费或电费、保险、保养、停车合在一笔每月打理费里，账上暂未分开记，分项金额暂缺。',
      depreciationMonthlyYuan: depMonthlyYuan,
      depreciationTotalYuan: Math.max(0, buyPriceYuan - valueYuan),
      resaleEstimateYuan: Math.round(valueYuan * _personal359UrgentFactor()),
      estimateNote: '现估值、折旧、二手估值都是估算，没卖出就不算到手钱；急售约八二折，挂牌慢慢卖能多拿些。',
      serviceQuoteYuan: quoteYuan,
      lastServiceDay: svc && svc.lastDay ? svc.lastDay : null,
      lastServiceTxt: svc && svc.lastDay ? _personal359Date(svc.lastDay) : '',
      nextServiceTxt: cooling ? _personal359Date(nextServiceDay) : '',
      serviceCount: svc ? svc.count : 0,
      canService: canService, serviceReason: serviceReason,
    };
  });

  if (!houses.length && !cars.length) {
    missing.push('名下还没有房子和车子，买下或租下之后这里会逐套逐辆列出来。');
  }
  var totals = {
    houseCount: houses.length, carCount: cars.length,
    houseMonthCostYuan: houses.reduce(function (s, h) { return s + h.monthCostYuan; }, 0),
    carMonthCostYuan: cars.reduce(function (s, c) { return s + c.monthCostYuan; }, 0),
    depreciationMonthlyYuan: cars.reduce(function (s, c) {
      return s + c.depreciationMonthlyYuan;
    }, 0),
    vacantCount: houses.filter(function (h) { return h.occupancy === 'vacant'; }).length,
    listedCount: houses.filter(function (h) { return h.occupancy === 'listed'; }).length,
    rentedOutCount: houses.filter(function (h) { return h.occupancy === 'rentedOut'; }).length,
    rentInYuan: houses.reduce(function (s, h) { return s + h.rentInYuan; }, 0),
    vacancyCostYuan: houses.filter(function (h) {
      return h.occupancy === 'vacant' || h.occupancy === 'listed';
    }).reduce(function (s, h) { return s + h.monthCostYuan; }, 0),
  };
  base.known = true;
  base.houses = houses;
  base.cars = cars;
  base.totals = totals;
  base.rentInThisMonthYuan = _personal359RentInThisMonthYuan(fl, today);
  base.missing = missing;
  base.history = st ? st.history.map(function (h) {
    return { day: h.day, dateTxt: _personal359Date(h.day), assetId: h.assetId,
      name: h.name, kind: h.kind, text: h.text, costYuan: h.costYuan };
  }) : [];
  base.text = '名下' + totals.houseCount + '套房子、' + totals.carCount +
    '辆车，每月打理费房子' + _personal359Money(totals.houseMonthCostYuan) +
    '、车子' + _personal359Money(totals.carMonthCostYuan) +
    (totals.depreciationMonthlyYuan > 0
      ? '，车子估值每月约少' + _personal359Money(totals.depreciationMonthlyYuan) + '（估算，不扣现金）'
      : '') +
    (totals.rentedOutCount > 0
      ? '；出租中的房子每月租金' + _personal359Money(totals.rentInYuan) + '进个人账户'
      : '') +
    (totals.vacantCount > 0
      ? '；' + totals.vacantCount + '套房子空置着，每月空置打理费' +
        _personal359Money(totals.vacancyCostYuan)
      : '') + '。';
  return base;
}
function _personal359Hist(st, today, asset, kind, text, costYuan) {
  st.history.unshift({ day: today, assetId: String(asset.id),
    name: String(asset.name || '').slice(0, 40), kind: kind, text: text,
    costYuan: Math.round(costYuan || 0) });
  if (st.history.length > _personal359Params.histCap) {
    st.history.length = _personal359Params.histCap;
  }
}

/* ---------- 挂牌出租 / 下架：只记台账，不收租 ---------- */
function personal359ListRent(assetId) {
  var today = _personal359Day();
  if (_personal359BadId(assetId)) {
    return { ok: false, reason: 'asset', msg: '没认出这是哪套房子，先看看名下的房子再定。' };
  }
  var flv = _personal359FlView();
  if (!flv) {
    return { ok: false, reason: 'ledger',
      msg: '你名下房子和车子的账还没对上，先不挂牌，什么都没记。' };
  }
  var asset = _personal359AssetById(flv.fl, assetId);
  if (!asset || asset.status === '已售') {
    return { ok: false, reason: 'asset', msg: '没认出这是哪套房子，先看看名下的房子再定。' };
  }
  if (asset.kind !== 'house') {
    return { ok: false, reason: 'kind',
      msg: '「' + String(asset.name || '这件资产') + '」不是房子，不能挂牌出租。' };
  }
  var view = personal359View();
  var house = null;
  view.houses.forEach(function (h) { if (h.id === assetId) house = h; });
  if (!house || !house.canList) {
    return { ok: false, reason: house ? house.occupancy : 'asset',
      msg: house && house.listReason ? house.listReason
        : '这套房子眼下不能挂牌出租，什么都没记。' };
  }
  /* 挂牌台账记满了就整笔拒绝：先记后被上限挤掉，老板
   * 以为挂上了其实没挂上。 */
  var st0 = _personal359Peek();
  if (st0 && !st0.listings[assetId] &&
      Object.keys(st0.listings).length >= _personal359Params.listingCap) {
    return { ok: false, reason: 'cap',
      msg: '挂牌招租的房子已经记满了，先下架一套再挂这套，什么都没记。' };
  }
  var st = _personal359Ensure();
  if (!st) return { ok: false, reason: 'state', msg: '眼下记不下这笔挂牌，过会儿再试。' };
  if (st.listings[assetId]) {
    return { ok: false, reason: 'listed',
      msg: '这套已经挂牌招租了，不用重复挂；不想租了可以下架。' };
  }
  st.seq += 1;
  st.stats.listed += 1;
  st.listings[assetId] = { askRentYuan: house.askRentYuan, listDay: today };
  var text = '把「' + house.name + '」挂牌出租，要价每月' +
    _personal359Money(house.askRentYuan) + '，等租客上门看房。';
  _personal359Hist(st, today, asset, 'list', text, 0);
  return { ok: true, msg: _personal359Date(today) + '，' + text +
      '签下租约后租金按月进你个人账户，挂牌本身不收钱、也不动公司的账；空置期间每月打理费照旧从个人账户出。',
    assetId: assetId, name: house.name, askRentYuan: house.askRentYuan,
    dateTxt: _personal359Date(today) };
}
function personal359UnlistRent(assetId) {
  var today = _personal359Day();
  if (_personal359BadId(assetId)) {
    return { ok: false, reason: 'asset', msg: '没认出这是哪套房子，先看看名下的房子再定。' };
  }
  var st0 = _personal359Peek();
  if (!st0 || !st0.listings[assetId]) {
    return { ok: false, reason: 'notListed',
      msg: '这套房子没有挂牌招租，没什么可下架的，什么都没记。' };
  }
  var flv = _personal359FlView();
  var asset = flv ? _personal359AssetById(flv.fl, assetId) : null;
  var name = asset ? String(asset.name || '这套房子').slice(0, 40) : '这套房子';
  var st = _personal359Ensure();
  if (!st) return { ok: false, reason: 'state', msg: '眼下记不下这笔下架，过会儿再试。' };
  delete st.listings[assetId];
  st.seq += 1;
  st.stats.unlisted += 1;
  var text = '把「' + name + '」从招租挂牌上撤下来了，先空着。';
  _personal359Hist(st, today, { id: assetId, name: name }, 'unlist', text, 0);
  return { ok: true, msg: _personal359Date(today) + '，' + text +
      '每月打理费照旧从个人账户出。',
    assetId: assetId, name: name, dateTxt: _personal359Date(today) };
}

/* ---------- 车辆深度保养：真扣个人账户一处出口 ---------- */
function personal359ServiceCar(assetId) {
  var today = _personal359Day();
  if (_personal359BadId(assetId)) {
    return { ok: false, reason: 'asset', msg: '没认出这是哪辆车，先看看名下的车子再定。' };
  }
  var flv = _personal359FlView();
  if (!flv) {
    return { ok: false, reason: 'ledger',
      msg: '你名下房子和车子的账还没对上，先不安排保养，钱一分没动。' };
  }
  var asset = _personal359AssetById(flv.fl, assetId);
  if (!asset || asset.status === '已售') {
    return { ok: false, reason: 'asset', msg: '没认出这是哪辆车，先看看名下的车子再定。' };
  }
  if (asset.kind !== 'car') {
    return { ok: false, reason: 'kind',
      msg: '「' + String(asset.name || '这件资产') + '」不是车子，安排不了车辆保养。' };
  }
  var view = personal359View();
  var car = null;
  view.cars.forEach(function (c) { if (c.id === assetId) car = c; });
  if (!car || !car.canService) {
    return { ok: false, reason: car ? car.status : 'asset',
      msg: (car && car.serviceReason ? car.serviceReason : '这辆车眼下安排不了保养。') +
        '钱一分没动。' };
  }
  /* 保养台账记满了就整笔拒绝：扣了钱却记不下冷却，
   * 同一辆车就能连着安排、连着扣钱。 */
  var st0 = _personal359Peek();
  if (st0 && !st0.services[assetId] &&
      Object.keys(st0.services).length >= _personal359Params.serviceCap) {
    return { ok: false, reason: 'cap',
      msg: '深度保养的车子已经记满了，这辆先缓一缓，钱一分没动。' };
  }
  if (typeof _fdrBankC !== 'function' || typeof _fdrBankAddC !== 'function' ||
      typeof fdrState !== 'function') {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不安排保养，钱一分没动。' };
  }
  var costYuan = car.serviceQuoteYuan;
  var costC = costYuan * 100;
  var bankC = null;
  try { bankC = _fdrBankC(); } catch (e) { bankC = null; }
  if (typeof bankC !== 'number' || !isFinite(bankC)) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不安排保养，钱一分没动。' };
  }
  if (bankC < costC) {
    return { ok: false, reason: 'balance',
      msg: '你个人账户里只剩' + _personal359Money(Math.max(0, Math.floor(bankC / 100))) +
        '，不够这次深度保养的' + _personal359Money(costYuan) + '，还差' +
        _personal359Money(costYuan - Math.max(0, Math.floor(bankC / 100))) +
        '；保养不能动公司的钱，钱一分没动。' };
  }
  /* 先扣个人账户，扣成了再记账；扣不成什么都不留 */
  var paid = false;
  try { paid = !!_fdrBankAddC(-costC); } catch (e) { paid = false; }
  if (!paid) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户这笔钱划不出去，先不安排保养，钱一分没动。' };
  }
  var st = _personal359Ensure();
  if (!st) {
    try { _fdrBankAddC(costC); } catch (e) {}
    return { ok: false, reason: 'state', msg: '眼下记不下这笔保养，钱已经退回个人账户。' };
  }
  /* 个人流水留一笔凭证（日常保养在每月打理费里，这笔是额外深度保养） */
  try {
    var fl = fdrState(true);
    if (fl && Array.isArray(fl.ledger)) {
      fl.ledger.push({ day: today, kind: 'other', amountC: -costC,
        note: '给「' + car.name + '」安排深度保养，花了' +
          _personal359Money(costYuan) + '，从个人账户出；日常保养已含在每月打理费里，这笔是额外的。' });
    }
  } catch (e) {}
  var prev = st.services[assetId] || { lastDay: 0, costYuan: 0, count: 0 };
  st.services[assetId] = { lastDay: today, costYuan: costYuan, count: prev.count + 1 };
  st.seq += 1;
  st.stats.serviced += 1;
  st.stats.serviceCostTotal += costYuan;
  var text = '给「' + car.name + '」安排了一次深度保养，花了' +
    _personal359Money(costYuan) + '。';
  _personal359Hist(st, today, asset, 'service', text, costYuan);
  var nextTxt = _personal359Date(today + _personal359Params.serviceCooldownDays);
  return { ok: true, msg: _personal359Date(today) + '，' + text +
      '钱从你个人账户出，没动公司的账；车况记下了，下一次' + nextTxt + '之后再安排。',
    assetId: assetId, name: car.name, costYuan: costYuan,
    dateTxt: _personal359Date(today), nextServiceTxt: nextTxt };
}

/* ---------- 卡片：我的房子和车（只看不落键） ---------- */
function _personal359BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(156,116,44,.65);' +
    'background:linear-gradient(165deg,#F7EEDB,#EFE3C8);color:#1E4D3E;' +
    'font-weight:700;cursor:' + (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _personal359Row(label, amountTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:4px 0;border-top:1px solid rgba(156,116,44,.30)">' +
    '<span>' + _personal359Esc(label) +
    (note ? ' <span style="opacity:.75;font-size:12px">' + _personal359Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:700;white-space:nowrap;color:#1E4D3E">' +
    _personal359Esc(amountTxt) + '</span></div>';
}
function _personal359PartsHTML(parts) {
  return parts.map(function (p) {
    return _personal359Row(p.label, '暂缺', p.note);
  }).join('');
}
function personal359CardHTML() {
  var view = personal359View();
  var html = '<div class="personal359-card" style="' +
    'background:linear-gradient(165deg,#F7EEDB,#EFE3C8 58%,#E7DEC4);' +
    'border:1px solid rgba(201,154,60,.55);border-left:4px solid #1E4D3E;' +
    'border-radius:16px;padding:12px;color:#1E332A">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '房子车子都是你个人的，和公司账分开记：打理费、租金、保养都走个人账户。' +
    '</div>';
  if (_personal359Msg) {
    html += '<div role="status" style="margin:6px 0">' + _personal359Esc(_personal359Msg) + '</div>';
  }
  if (!view.known) {
    html += '<div style="margin:6px 0">' + _personal359Esc(view.text) + '</div></div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _personal359Esc(view.text) + '</div>';
  if (view.rentInThisMonthYuan > 0) {
    html += _personal359Row('本月租金到账', _personal359Money(view.rentInThisMonthYuan),
      '已进个人账户');
  }
  html += '<div style="font-weight:700;margin-top:8px;color:#1E4D3E">⌂ 房子</div>';
  if (!view.houses.length) {
    html += '<div style="opacity:.75;font-size:12px">名下还没有房子。</div>';
  }
  view.houses.forEach(function (h) {
    html += '<div style="border-top:1px solid rgba(156,116,44,.35);padding:6px 0">';
    html += '<div style="font-weight:700">⌂ ' + _personal359Esc(h.name) +
      ' <span style="opacity:.75;font-size:12px">估值' +
      _personal359Money(h.valueYuan) + '（估算）</span></div>';
    html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
      _personal359Esc(h.occupancyTxt) + '</div>';
    html += _personal359Row('每月打理费合计', _personal359Money(h.monthCostYuan) + '/月',
      h.costNote);
    html += _personal359PartsHTML(h.costParts);
    if (h.canList) {
      html += '<button type="button" data-personal359-list="' + _personal359Esc(h.id) +
        '" style="' + _personal359BtnStyle(false) + '">⌂ 挂牌出租 · 要价' +
        _personal359Money(h.askRentYuan) + '/月</button>';
      html += '<div style="opacity:.75;font-size:12px">挂牌不收钱；签下租约后租金按月进个人账户。</div>';
    } else if (h.canUnlist) {
      html += '<button type="button" data-personal359-unlist="' + _personal359Esc(h.id) +
        '" style="' + _personal359BtnStyle(false) + '">✕ 下架招租</button>';
    } else if (h.listReason) {
      html += '<div style="opacity:.75;font-size:12px">' + _personal359Esc(h.listReason) + '</div>';
    }
    html += '</div>';
  });
  html += '<div style="font-weight:700;margin-top:8px;color:#1E4D3E">▣ 车子</div>';
  if (!view.cars.length) {
    html += '<div style="opacity:.75;font-size:12px">名下还没有车子。</div>';
  }
  view.cars.forEach(function (c) {
    html += '<div style="border-top:1px solid rgba(156,116,44,.35);padding:6px 0">';
    html += '<div style="font-weight:700">▣ ' + _personal359Esc(c.name) +
      ' <span style="opacity:.75;font-size:12px">现估值' +
      _personal359Money(c.valueYuan) + '（估算）</span></div>';
    html += _personal359Row('每月打理费合计', _personal359Money(c.monthCostYuan) + '/月',
      c.costNote);
    html += _personal359PartsHTML(c.costParts);
    if (c.depreciationMonthlyYuan > 0) {
      html += _personal359Row('折旧', '每月约少' + _personal359Money(c.depreciationMonthlyYuan),
        '估算，估值往下走，不扣现金');
    }
    html += _personal359Row('二手估值', '急售约' + _personal359Money(c.resaleEstimateYuan),
      c.estimateNote);
    if (c.lastServiceTxt) {
      html += '<div style="opacity:.85;font-size:12px">上回深度保养：' +
        _personal359Esc(c.lastServiceTxt) +
        (c.nextServiceTxt ? '，下一次' + _personal359Esc(c.nextServiceTxt) + '之后再安排' : '') +
        '。</div>';
    }
    if (c.canService) {
      html += '<button type="button" data-personal359-service="' + _personal359Esc(c.id) +
        '" style="' + _personal359BtnStyle(false) + '">⚙ 安排深度保养 · ' +
        _personal359Money(c.serviceQuoteYuan) + '</button>';
      html += '<div style="opacity:.75;font-size:12px">日常保养已含在每月打理费里，这次是额外的深度保养，从个人账户出。</div>';
    } else if (c.serviceReason) {
      html += '<div style="opacity:.75;font-size:12px">' + _personal359Esc(c.serviceReason) + '</div>';
    }
    html += '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.75;font-size:12px;margin:4px 0">' +
      _personal359Esc(m) + '</div>';
  });
  if (view.history.length) {
    html += '<div style="margin-top:8px;font-weight:700;color:#1E4D3E">近来办过的事</div>';
    view.history.slice(0, 5).forEach(function (h) {
      html += '<div style="opacity:.85;font-size:12px;padding:2px 0">' +
        _personal359Esc(h.dateTxt) + '，' + _personal359Esc(h.text) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function personal359Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _personal359Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = personal359CardHTML(); personal359Bind(root); }
  };
  root.querySelectorAll('[data-personal359-list]').forEach(function (b) {
    if (b._personal359Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._personal359Bound = true;
    b.addEventListener('click', function () {
      var r = personal359ListRent(b.getAttribute('data-personal359-list'));
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-personal359-unlist]').forEach(function (b) {
    if (b._personal359Bound) return;
    b._personal359Bound = true;
    b.addEventListener('click', function () {
      var r = personal359UnlistRent(b.getAttribute('data-personal359-unlist'));
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-personal359-service]').forEach(function (b) {
    if (b._personal359Bound) return;
    b._personal359Bound = true;
    b.addEventListener('click', function () {
      var r = personal359ServiceCar(b.getAttribute('data-personal359-service'));
      done(r && r.msg);
    });
  });
}
/* 创始人私人生活页挂载：整张卡摆到眼前，挂牌、保养后重画。 */
function personal359Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>我的房子和车</h4><div id="personal359Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#personal359Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = personal359CardHTML();
    personal359Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 我的房子和车结束 v3.59 ================= */
