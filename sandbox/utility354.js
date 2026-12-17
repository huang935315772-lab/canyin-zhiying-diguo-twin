/* ================= 门店公共事业账单（sandbox/utility354.js）v3.54 =================
 * 每家直营门店独立三表（电表 / 水表 / 燃气表）计量出账：
 * 电费、水费、燃气费、污水处理费、垃圾处理费五项，逐店
 * 逐月一张账单，计量起止、消耗量、单价、应付金额、付款
 * 状态、供应商与财务凭证号齐全，老板在财务页逐店点开看。
 *   ① 电力按设备实际运行算：E = Σ(P×T×L)，设备清单按门
 *      店面积档与业态派生（冷藏柜 / 冷冻柜 / 空调 / 照明 /
 *      厨房电设备 / 洗碗设备 / 排烟 / 热水 / 收银小电），
 *      功率、每日运行小时、负载系数逐台列明；客流越旺厨
 *      房与洗碗设备转得越久，设备越老（门店健康分越低）
 *      负载系数越高。停业的店只剩冷藏冷冻与基础照明。
 *   ② 水按四处用水相加：W = 厨房 + 餐具 + 卫生间 + 清洁，
 *      厨房与餐具随来客数走，卫生间随来客与员工走，清洁
 *      随面积走，四项分开列。燃气随来客与业态火力走（烧
 *      烤最费气、茶饮几乎不用气），污水按用水量的九成随
 *      水同源计，垃圾按来客与面积估重量计费。
 *   ③ 单价：电费阶梯（月用电 3000 度以内一档、超出部分
 *      二档），水费 / 燃气 / 污水 / 垃圾按量计价，单价写
 *      在账单每一行上。参数按现有费用口径校准：典型门店
 *      计量账单与平日计提大体相当，差额不大。
 *
 * 账怎么走（防双计，集成组照此接，不要另开扣款路）：
 * 门店日结平日已按营收 6% 计提水电燃气、进水电科目
 * （util，利润表「水电燃气」一行读的就是它），本文件不碰
 * 日结、不重复扣全额。月度账单出账时把计量总额与同期已
 * 计提（营收 6% × 计量天数）对账，账单只记差额应付：
 * 计量比计提高，付款时只补差额；计量比计提低，付款时把
 * 多计提的那截退回公司现金。补与退都只经水电科目（util）
 * 一处出口，与日结计提同科目对冲，一度电只算一遍。天气
 * 极端时多出的水电、节能改造省回的水电，仍走各自原有出
 * 口，本账单不另算一遍。
 *
 * 开通与出账：没开通之前只看预估、不落键、不动账，开局零
 * 变化；老板点「开通三表账簿」才落键，计量从开通那天起
 * 算、不追溯。开通后满三十天日界自动出账（utility354Tick，
 * 重复调不重复出），也可以提前手动出账（至少满七天）。
 * 账单出账后十五天内付清，逾期在卡上标红提醒（滞纳与停
 * 供是下一步的事，本步只提醒、不罚钱）。
 * 状态挂 GAME.state.cross.utility354（随全量克隆进存档，
 * 存档格式仍为 1），懒种子：只看预估、账单、卡片都不落
 * 键；旧档没有这一格照常打开。拒绝零副作用：假动作、假
 * 账单、没开通就出账付款、计量期太短、重复付款、现金不
 * 够补差额，一律不落键不扣钱。文案只写游戏世界里的事
 * （哪家店、用了多少度电多少吨水、账单多少钱、哪天到期），
 * 日期一律年月日，按钮不小于 44px。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/ 镜
 *     像再拼版；与其它文件无硬依赖（fmtDate、governance
 *     门、money 出口都守卫读取）；
 *   - 挂载：财务管理中心页 utility354Mount(el, rerender)
 *     一行；或 utility354CardHTML() 摆卡 +
 *     utility354Bind(root, rerender) 绑按钮；逐店点开看设
 *     备清单与用水四项即本版可见交互改进；
 *   - 日界调 utility354Tick(day) 一行（满三十天自动出账，
 *     没开通时是空转、不落键）；
 *   - 读档后调 utility354Restore(存档里的 cross.utility354，
 *     旧档传 undefined 清残留）；只读看调 utility354View()。
 * 函数名查重：utility354 / _util354 前缀在 sandbox 内无重
 * 名（2026-12-16 grep 核过）。 */
var _util354Params = {
  utilRateOfRev: 0.06,     /* 平日计提：营收 6% 进水电科目（与门店日结同口径） */
  elecTierKwh: 3000,       /* 电费阶梯分界（度/月） */
  elecPrice1: 1.08,        /* 一档电价 元/度 */
  elecPrice2: 1.25,        /* 二档电价 元/度 */
  waterPrice: 5.8,         /* 水费 元/吨 */
  gasPrice: 4.3,           /* 燃气费 元/立方米 */
  sewageRate: 0.9,         /* 污水量 = 用水量 × 0.9 */
  sewagePrice: 1.4,        /* 污水处理费 元/吨 */
  garbagePrice: 0.5,       /* 垃圾处理费 元/公斤 */
  minIssueDays: 7,         /* 手动出账至少计量满七天 */
  autoIssueDays: 30,       /* 开通后满三十天自动出账 */
  dueDays: 15,             /* 出账后十五天内付清 */
  billCap: 400, logCap: 60,
};
/* 业态参数：客单价（估来客数）、厨房电设备、燃气火力。
 * kind 读门店真实业态字段，认不出按正餐算。 */
var _util354Kinds = {
  '粉面': { ticket: 32, kitchenName: '煮面设备', kitchenKw: 6.0, gasPerGuest: 0.070 },
  '面馆': { ticket: 34, kitchenName: '煮面设备', kitchenKw: 6.0, gasPerGuest: 0.070 },
  '米线': { ticket: 33, kitchenName: '煮米线设备', kitchenKw: 6.0, gasPerGuest: 0.068 },
  '快餐': { ticket: 36, kitchenName: '炒灶电设备', kitchenKw: 7.0, gasPerGuest: 0.075 },
  '茶饮': { ticket: 24, kitchenName: '制茶制冰设备', kitchenKw: 5.0, gasPerGuest: 0.008 },
  '烧烤': { ticket: 68, kitchenName: '烤炉电设备', kitchenKw: 6.5, gasPerGuest: 0.160 },
  '烘焙': { ticket: 42, kitchenName: '烤箱', kitchenKw: 9.0, gasPerGuest: 0.045 },
  '酒馆': { ticket: 75, kitchenName: '后厨电设备', kitchenKw: 6.0, gasPerGuest: 0.060 },
};
var _util354KindDefault = { ticket: 55, kitchenName: '后厨电设备', kitchenKw: 6.5, gasPerGuest: 0.075 };
var _util354Lines = [
  { kind: 'elec', name: '电费', unit: '度', supplierSuffix: '供电公司' },
  { kind: 'water', name: '水费', unit: '吨', supplierSuffix: '自来水公司' },
  { kind: 'gas', name: '燃气费', unit: '立方米', supplierSuffix: '燃气公司' },
  { kind: 'sewage', name: '污水处理费', unit: '吨', supplierSuffix: '水务集团' },
  { kind: 'garbage', name: '垃圾处理费', unit: '公斤', supplierSuffix: '环卫集团' },
];
var _util354Msg = '';
var _util354Pending = null;
var _util354Sel = null; /* 卡上眼下点开的门店，只记在眼前、不进存档 */

/* ---------- 小工具 ---------- */
function _util354Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _util354Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _util354BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _util354Hash(str) {
  var h = 2166136261;
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _util354Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _util354Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _util354Ym(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0');
}
function _util354Money(yuan) {
  return '¥' + Math.round(yuan || 0).toLocaleString('zh-CN');
}
function _util354Round2(n) { return Math.round(n * 100) / 100; }
function _util354Cash() {
  try {
    var c = +GAME.state.money.cash;
    return isFinite(c) ? c : null;
  } catch (e) { return null; }
}

/* ---------- 门店（只读派生） ---------- */
function _util354Stores() {
  var out = [];
  try {
    var list = GAME.state.stores.list;
    if (!Array.isArray(list)) return out;
    list.forEach(function (s) {
      if (!s || _util354BadId(s.id)) return;
      out.push(s);
    });
  } catch (e) {}
  return out;
}
function _util354StoreById(id) {
  var list = _util354Stores();
  for (var i = 0; i < list.length; i++) {
    if (String(list[i].id) === String(id)) return list[i];
  }
  return null;
}
function _util354KindOf(s) {
  var k = s && s.kind != null ? String(s.kind) : '';
  return Object.prototype.hasOwnProperty.call(_util354Kinds, k)
    ? _util354Kinds[k] : _util354KindDefault;
}

/* ---------- 每日计量演算（纯派生，只看不落键） ----------
 * 电 E = Σ(P×T×L)：设备清单按面积档与业态派生，逐台列
 * 明；水 W = 厨房 + 餐具 + 卫生间 + 清洁；燃气随来客火
 * 力；污水随水同源；垃圾按重量。停业店只剩冷藏冷冻与基
 * 础照明、少量清洁用水。 */
function _util354DailyOf(s) {
  var P = _util354Params;
  var kind = _util354KindOf(s);
  var area = _util354Num(s && s.area, 30, 2000, 180);
  var open = !(s && s.status && s.status !== '营业中');
  var rev = open ? Math.max(0, _util354Num(s && s.revenue, 0, 10000000, 0)) : 0;
  var guests = open ? Math.round(rev / kind.ticket) : 0;
  var staff = Math.round(_util354Num(s && s.staff, 0, 500, 12));
  var health = (s && s.health != null && isFinite(+s.health))
    ? Math.max(0, Math.min(100, +s.health)) : 80;
  /* 设备越老负载越高：健康 80 为基准，每低 10 分多耗约 1% */
  var ageMul = Math.max(0.97, Math.min(1.08, 1 + (80 - health) * 0.001));
  var fridgeUnits = area < 80 ? 1 : (area < 220 ? 2 : 3);
  var acUnits = Math.max(1, Math.ceil(area / 90));
  var kitchenHours = Math.max(4, Math.min(9, guests / 30));
  var dishHours = Math.max(1.5, Math.min(4, guests / 60));
  var devices = [
    { name: '商用冷藏柜', units: fridgeUnits, kw: 0.5, hours: 24, load: 0.55 },
    { name: '商用冷冻柜', units: fridgeUnits, kw: 0.8, hours: 24, load: 0.60 },
  ];
  if (open) {
    devices.push({ name: '空调', units: acUnits, kw: 3.7, hours: 13, load: 0.78 });
    devices.push({ name: '照明系统', units: 1, kw: _util354Round2(area * 0.008), hours: 13, load: 0.90 });
    devices.push({ name: kind.kitchenName, units: 1, kw: kind.kitchenKw, hours: _util354Round2(kitchenHours), load: 0.68 });
    devices.push({ name: '洗碗设备', units: 1, kw: 4.0, hours: _util354Round2(dishHours), load: 0.85 });
    devices.push({ name: '排烟系统', units: 1, kw: _util354Round2(Math.max(1.2, area * 0.012)), hours: 12, load: 0.85 });
    devices.push({ name: '热水设备', units: 1, kw: 3.0, hours: _util354Round2(Math.max(2, Math.min(6, staff / 3))), load: 0.60 });
    devices.push({ name: '收银与小电', units: 1, kw: 0.6, hours: 13, load: 0.80 });
  } else {
    devices.push({ name: '基础照明', units: 1, kw: _util354Round2(area * 0.002), hours: 8, load: 0.80 });
  }
  var elecKwh = 0;
  devices.forEach(function (d) {
    d.kwh = _util354Round2(d.units * d.kw * d.hours * d.load * ageMul);
    elecKwh += d.kwh;
  });
  elecKwh = _util354Round2(elecKwh);
  var waterParts = open ? {
    kitchen: _util354Round2(guests * 0.006 + area * 0.002),
    dishes: _util354Round2(guests * 0.011),
    toilet: _util354Round2((guests + staff * 4) * 0.007),
    cleaning: _util354Round2(0.3 + area * 0.0015),
  } : {
    kitchen: 0, dishes: 0, toilet: _util354Round2(staff * 0.01),
    cleaning: _util354Round2(0.1 + area * 0.0005),
  };
  var waterT = _util354Round2(waterParts.kitchen + waterParts.dishes +
    waterParts.toilet + waterParts.cleaning);
  var gasM3 = open ? _util354Round2(guests * kind.gasPerGuest + staff * 0.05) : 0;
  var sewageT = _util354Round2(waterT * P.sewageRate);
  var garbageKg = open
    ? _util354Round2(guests * 0.28 + area * 0.02)
    : _util354Round2(area * 0.01);
  return {
    open: open, area: area, revenue: rev, guests: guests, staff: staff,
    devices: devices, waterParts: waterParts,
    usage: { elec: elecKwh, water: waterT, gas: gasM3, sewage: sewageT, garbage: garbageKg },
    accruedYuan: Math.round(rev * P.utilRateOfRev),
  };
}
/* 一段计量期的账单行：用量 = 每日计量 × 天数，电费走阶
 * 梯，其余按量计价；金额取整到元，行合计即账单总额。 */
function _util354LinesOf(s, daily, days) {
  var P = _util354Params;
  var city = String((s && s.city) || '').trim().replace(/市$/, '') || '本市';
  return _util354Lines.map(function (meta) {
    var usage = _util354Round2((daily.usage[meta.kind] || 0) * days);
    var amount, priceTxt;
    if (meta.kind === 'elec') {
      var tier1 = Math.min(usage, P.elecTierKwh);
      var tier2 = Math.max(0, usage - P.elecTierKwh);
      amount = Math.round(tier1 * P.elecPrice1 + tier2 * P.elecPrice2);
      priceTxt = tier2 > 0
        ? P.elecPrice1.toFixed(2) + ' 元/度（' + P.elecTierKwh + ' 度内）· ' +
          P.elecPrice2.toFixed(2) + ' 元/度（超出部分）'
        : P.elecPrice1.toFixed(2) + ' 元/度';
    } else {
      var price = meta.kind === 'water' ? P.waterPrice
        : meta.kind === 'gas' ? P.gasPrice
        : meta.kind === 'sewage' ? P.sewagePrice : P.garbagePrice;
      amount = Math.round(usage * price);
      priceTxt = price.toFixed(2) + ' 元/' + meta.unit;
    }
    return {
      kind: meta.kind, name: meta.name, unit: meta.unit,
      usage: usage, priceTxt: priceTxt, amountYuan: amount,
      supplier: city + meta.supplierSuffix,
    };
  });
}
function _util354EstimateOf(s, days) {
  var daily = _util354DailyOf(s);
  var lines = _util354LinesOf(s, daily, days);
  var total = lines.reduce(function (n, l) { return n + l.amountYuan; }, 0);
  var accrued = 0; /* 日结并未真扣计提，账单按计量全额付，不退虚构计提 */
  return {
    storeId: s.id, storeName: String(s.name || '门店'),
    city: String(s.city || ''), kind: String(s.kind || '正餐'),
    area: daily.area, open: daily.open, guests: daily.guests,
    days: days, devices: daily.devices, waterParts: daily.waterParts,
    dailyUsage: daily.usage, lines: lines,
    totalYuan: total, accruedYuan: accrued, diffYuan: total,
  };
}
/* 只读预估：传门店 id 或门店对象，days 默认三十天。不落键。 */
function utility354Estimate(storeOrId, days) {
  var s = (storeOrId && typeof storeOrId === 'object')
    ? storeOrId : _util354StoreById(storeOrId);
  if (!s || _util354BadId(s.id)) return null;
  var d = Math.round(_util354Num(days, 1, 366, 30));
  return _util354EstimateOf(s, d);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _util354HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.utility354 && typeof GAME.state.cross.utility354 === 'object' &&
      !Array.isArray(GAME.state.cross.utility354));
  } catch (e) { return false; }
}
function _util354Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, bills: [], stores: {}, log: [],
    stats: { issued: 0, paid: 0, supplemented: 0, refunded: 0 } };
}
function _util354CleanLine(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var meta = null;
  _util354Lines.forEach(function (m) { if (m.kind === raw.kind) meta = m; });
  if (!meta) return null;
  var usage = _util354Round2(_util354Num(raw.usage, 0, 1000000, 0));
  var Pp = _util354Params;
  var amount = meta.kind === 'elec'
    ? Math.round(Math.min(usage, Pp.elecTierKwh) * Pp.elecPrice1 + Math.max(0, usage - Pp.elecTierKwh) * Pp.elecPrice2)
    : Math.round(usage * (meta.kind === 'water' ? Pp.waterPrice : meta.kind === 'gas' ? Pp.gasPrice : meta.kind === 'sewage' ? Pp.sewagePrice : Pp.garbagePrice));
  return {
    kind: meta.kind, name: meta.name, unit: meta.unit,
    usage: usage,
    priceTxt: String(raw.priceTxt || '').slice(0, 80),
    amountYuan: amount,
    supplier: String(raw.supplier || '').slice(0, 40),
    meterStart: (raw.meterStart == null) ? null
      : _util354Round2(_util354Num(raw.meterStart, 0, 100000000, 0)),
    meterEnd: (raw.meterEnd == null) ? null
      : _util354Round2(_util354Num(raw.meterEnd, 0, 100000000, 0)),
  };
}
function _util354CleanBill(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (!/^util354-\d+$/.test(String(raw.id || ''))) return null;
  if ((typeof raw.storeId !== 'string' && typeof raw.storeId !== 'number') ||
      _util354BadId(raw.storeId)) return null;
  if (['unpaid', 'paid'].indexOf(raw.status) < 0) return null;
  var seenKind = Object.create(null), lines = [];
  (Array.isArray(raw.lines) ? raw.lines : []).slice(0, 10).forEach(function (r) {
    var l = _util354CleanLine(r);
    if (!l || seenKind[l.kind]) return;
    seenKind[l.kind] = true;
    lines.push(l);
  });
  if (!lines.length) return null;
  var day = function (v, hi) {
    return Math.min(hi == null ? today : hi,
      Math.round(_util354Num(v, 0, 100000, 0)));
  };
  var startDay = day(raw.periodStartDay), endDay = day(raw.periodEndDay);
  if (!startDay || endDay < startDay || endDay - startDay + 1 > 62) return null;
  var issuedDay = day(raw.issuedDay) || endDay;
  /* 总额与差额一律按行与计提重算，坏档改数对不上账 */
  var total = lines.reduce(function (n, l) { return n + l.amountYuan; }, 0);
  var accrued = 0; var diff = total;
  var b = {
    id: String(raw.id), storeId: raw.storeId,
    storeName: String(raw.storeName || '门店').slice(0, 40),
    city: String(raw.city || '').slice(0, 20),
    periodStartDay: startDay, periodEndDay: endDay,
    days: endDay - startDay + 1,
    issuedDay: issuedDay,
    dueDay: Math.min(today + 366, Math.round(_util354Num(raw.dueDay, 0, 100000, 0))) ||
      issuedDay + _util354Params.dueDays,
    status: raw.status, lines: lines,
    totalYuan: total, accruedYuan: accrued, diffYuan: diff,
    settledYuan: 0, paidDay: 0,
    voucherNo: /^UT354-\d{6}-\d{4}$/.test(String(raw.voucherNo || ''))
      ? String(raw.voucherNo) : '',
  };
  /* 已付必须真结清过：结算额恒等于差额，没付清的退回待付 */
  if (b.status === 'paid') {
    var paidDay = day(raw.paidDay);
    if (!paidDay || Math.round(_util354Num(raw.settledYuan, -100000000, 100000000, NaN)) !== diff) {
      b.status = 'unpaid';
    } else {
      b.settledYuan = diff;
      b.paidDay = paidDay;
    }
  }
  return b;
}
function _util354Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _util354Day();
  st.v = 1;
  st.seq = Math.round(_util354Num(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_util354Num(st.engagedDay, 0, 100000, 0)));
  var seen = Object.create(null), bills = [];
  (Array.isArray(st.bills) ? st.bills : []).slice(0, 5000).forEach(function (raw) {
    /* 序号接续见过的最大账单号（包括被收走的假账单），坏档
     * 把 seq 写小了也不撞号 */
    var m = /^util354-(\d+)$/.exec(String(raw && raw.id || ''));
    if (m && +m[1] > st.seq) st.seq = +m[1];
    var b = _util354CleanBill(raw, today);
    if (!b) return;
    if (seen[b.id]) return;
    seen[b.id] = true;
    bills.push(b);
  });
  /* 台账上限只收已付的旧账单，未付的一张不丢 */
  var unpaidCount = bills.filter(function (x) { return x.status !== 'paid'; }).length;
  var paidBudget = Math.max(0, _util354Params.billCap - unpaidCount);
  var paidKept = 0;
  st.bills = bills.filter(function (b) {
    if (b.status !== 'paid') return true;
    paidKept += 1;
    return paidKept <= paidBudget;
  });
  var stores = {};
  if (st.stores && typeof st.stores === 'object' && !Array.isArray(st.stores)) {
    var _util354StoreKept = 0;
    Object.keys(st.stores).forEach(function (k) {
      if (_util354StoreKept >= 400 || _util354BadId(k)) return;
      var r = st.stores[k];
      if (!r || typeof r !== 'object' || Array.isArray(r)) return;
      var readings = {};
      ['elec', 'water', 'gas'].forEach(function (kind) {
        readings[kind] = (r.readings && r.readings[kind] != null)
          ? _util354Round2(_util354Num(r.readings[kind], 0, 100000000, 0)) : null;
      });
      _util354StoreKept++;
      stores[k] = {
        lastBilledDay: Math.min(today,
          Math.round(_util354Num(r.lastBilledDay, 0, 100000, 0))),
        readings: readings,
      };
    });
  }
  st.stores = stores;
  var log = [];
  (Array.isArray(st.log) ? st.log : []).forEach(function (raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
    var text = String(raw.text || '').trim().slice(0, 220);
    if (!text) return;
    log.push({
      day: Math.min(today, Math.round(_util354Num(raw.day, 0, 100000, 0))),
      billId: /^util354-\d+$/.test(String(raw.billId || '')) ? String(raw.billId) : '',
      text: text,
    });
  });
  st.log = log.slice(0, _util354Params.logCap);
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats))
    ? st.stats : {};
  st.stats = {
    issued: Math.round(_util354Num(stats.issued, 0, 100000, 0)),
    paid: Math.round(_util354Num(stats.paid, 0, 100000, 0)),
    supplemented: Math.round(_util354Num(stats.supplemented, 0, 100000000, 0)),
    refunded: Math.round(_util354Num(stats.refunded, 0, 100000000, 0)),
  };
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'bills', 'stores', 'log', 'stats'].indexOf(k) < 0) {
      delete st[k];
    }
  });
  return st;
}
function _util354Peek() {
  if (!_util354HasState()) return null;
  try { return _util354Clean(GAME.state.cross.utility354); } catch (e) { return null; }
}
function _util354Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_util354HasState()) GAME.state.cross.utility354 = _util354Blank(_util354Day());
  return _util354Clean(GAME.state.cross.utility354);
}
/* 读档后以存档为准：传存档里的 utility354，旧档传
 * undefined 删掉残留，不串档。 */
function utility354Restore(saved) {
  if (arguments.length === 0) return _util354Peek();
  _util354Msg = ''; _util354Sel = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.utility354 = _util354Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.utility354;
  }
  return _util354Peek();
}
function _util354Log(st, day, billId, text) {
  st.log.unshift({ day: day, billId: billId || '', text: text });
  if (st.log.length > _util354Params.logCap) st.log.length = _util354Params.logCap;
}

/* ---------- 出账与付款 ---------- */
function _util354StoreState(st, s) {
  var key = String(s.id);
  if (!st.stores[key]) {
    /* 三表初始读数按店号定死，同一家店永远同一个起数 */
    st.stores[key] = {
      lastBilledDay: st.engagedDay >= _util354Day() ? st.engagedDay - 1 : _util354Day(),
      readings: {
        elec: 10000 + (_util354Hash('elec|' + key) % 90000),
        water: 1000 + (_util354Hash('water|' + key) % 9000),
        gas: 1000 + (_util354Hash('gas|' + key) % 9000),
      },
    };
  }
  return st.stores[key];
}
function _util354IssueOne(st, s, today) {
  var ss = _util354StoreState(st, s);
  var startDay = ss.lastBilledDay + 1;
  var endDay = Math.min(today, startDay + 30);
  var days = endDay - startDay + 1;
  var est = _util354EstimateOf(s, days);
  st.seq += 1;
  var lines = est.lines.map(function (l) {
    var out = {
      kind: l.kind, name: l.name, unit: l.unit, usage: l.usage,
      priceTxt: l.priceTxt, amountYuan: l.amountYuan, supplier: l.supplier,
      meterStart: null, meterEnd: null,
    };
    if (ss.readings[l.kind] != null) {
      out.meterStart = ss.readings[l.kind];
      out.meterEnd = _util354Round2(ss.readings[l.kind] + l.usage);
      ss.readings[l.kind] = out.meterEnd;
    }
    return out;
  });
  var bill = {
    id: 'util354-' + st.seq, storeId: s.id,
    storeName: est.storeName, city: est.city,
    periodStartDay: startDay, periodEndDay: endDay, days: days,
    issuedDay: today, dueDay: today + _util354Params.dueDays,
    status: 'unpaid', lines: lines,
    totalYuan: est.totalYuan, accruedYuan: est.accruedYuan,
    diffYuan: est.diffYuan, settledYuan: 0, paidDay: 0,
    voucherNo: 'UT354-' + _util354Ym(today) + '-' +
      String(st.seq).padStart(4, '0'),
  };
  ss.lastBilledDay = endDay;
  st.bills.unshift(bill);
  st.stats.issued += 1;
  _util354Log(st, today, bill.id, bill.storeName + ' ' +
    _util354Date(startDay) + '至' + _util354Date(endDay) + '的公共事业账单已出：计量 ' +
    _util354Money(bill.totalYuan) + '，一共 ' + _util354Money(bill.diffYuan) + ' 待付。');
  return bill;
}
function _util354Gate(fee, opts, what) {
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
      _util354Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _util354GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _util354GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 差额只经水电科目一处出口：补差额 spend、退多计提 earn，
 * 与日结计提同科目对冲，不重复扣全额。 */
function _util354SettleDiff(bill) {
  var why = bill.storeName + '公共事业账单（' + bill.voucherNo + '）';
  try {
    if (bill.diffYuan > 0) {
      return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
        typeof GAME.mut.money.spend === 'function' &&
        GAME.mut.money.spend(bill.diffYuan, why,
          { acct: 'util', bizRef: { type: 'store', id: bill.storeId }, memo: why }));
    }
    if (bill.diffYuan < 0) {
      return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
        typeof GAME.mut.money.earn === 'function' &&
        GAME.mut.money.earn(-bill.diffYuan, why,
          { acct: 'util', bizRef: { type: 'store', id: bill.storeId }, memo: why }));
    }
    return true;
  } catch (e) { return false; }
}
/* 办理入口：'start' 开通三表账簿；'issue' 给一家店出账
 * （key 为门店 id，至少计量满七天）；'pay' 付一张账单（key 为账单 id）。拒绝零副作用。 */
function utility354Do(action, key, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  if (['start', 'issue', 'pay'].indexOf(action) < 0) {
    return { ok: false, reason: 'action',
      msg: '这摊事能办的就三样：开通三表账簿、出账、付账单，选一样再来。' };
  }
  var today = _util354Day();
  if (action === 'start') {
    if (_util354HasState()) {
      return { ok: false, reason: 'started', msg: '三表账簿已经开通了，各店按月出账，不用再开通。' };
    }
    if (!_util354Stores().length) {
      return { ok: false, reason: 'nostore', msg: '眼下还没有门店，等第一家店开起来再开通三表账簿。' };
    }
    var st0 = _util354Ensure();
    if (!st0) return { ok: false, reason: 'state', msg: '账簿没能开通，稍后再试，钱一分没动。' };
    _util354Stores().forEach(function (s) { _util354StoreState(st0, s); });
    _util354Log(st0, today, '', '各店三表账簿开通，电表、水表、燃气表从今天起计量，按月出账。');
    _util354Msg = '三表账簿开通了，各店从今天起计量，满三十天自动出账，也可以提前手动出账。';
    return { ok: true, action: 'start', engagedDay: today, msg: _util354Msg };
  }
  if (!_util354HasState()) {
    return { ok: false, reason: 'notstarted',
      msg: '三表账簿还没开通，先开通再' + (action === 'issue' ? '出账' : '付款') + '。' };
  }
  var st = _util354Peek();
  if (!st) return { ok: false, reason: 'state', msg: '账簿读不出来，稍后再试，钱一分没动。' };
  if (action === 'issue') {
    var s = _util354StoreById(key);
    if (!s) return { ok: false, reason: 'store', msg: '没认出这是哪家店，先看各店清单再定。' };
    var ss = st.stores[String(s.id)] || _util354StoreState(st, s);
    var startDay = ss.lastBilledDay + 1;
    var days = today - startDay + 1;
    if (days < _util354Params.minIssueDays) {
      return { ok: false, reason: 'early', days: days,
        msg: s.name + '这期才计量了 ' + days + ' 天，满 ' +
          _util354Params.minIssueDays + ' 天再出账，账单才看得出名堂。' };
    }
    var bill = _util354IssueOne(st, s, today);
    _util354Msg = bill.storeName + '的账单出好了：计量 ' + _util354Money(bill.totalYuan) +
      '，一共 ' + _util354Money(bill.diffYuan) + ' 待付。';
    return { ok: true, action: 'issue', billId: bill.id,
      totalYuan: bill.totalYuan, accruedYuan: bill.accruedYuan,
      diffYuan: bill.diffYuan, msg: _util354Msg };
  }
  /* pay */
  var target = null;
  st.bills.forEach(function (b) { if (b.id === key) target = b; });
  if (!target) return { ok: false, reason: 'bill', msg: '没认出这是哪张账单，先看账单清单再定。' };
  if (target.status === 'paid') {
    return { ok: false, reason: 'paid', msg: '这张账单已经结清了，不用再付。' };
  }
  if (target.diffYuan > 0) {
    var cash = _util354Cash();
    if (cash == null || cash < target.diffYuan) {
      return { ok: false, reason: 'cash', cost: target.diffYuan,
        msg: '付这张账单要 ' + _util354Money(target.diffYuan) +
          '，公司现金眼下不够，先缓一缓，账单还挂着待付。' };
    }
    var gate = _util354Gate(target.diffYuan, opts, '付公共事业账单');
    if (gate) return gate;
  }
  if (!_util354SettleDiff(target)) {
    _util354GateRollback(opts);
    return { ok: false, reason: 'settle',
      msg: '这张账单没能结清，钱一分没动，稍后再试。' };
  }
  _util354GateCommit(opts);
  target.status = 'paid';
  target.settledYuan = target.diffYuan;
  target.paidDay = today;
  st.stats.paid += 1;
  if (target.diffYuan > 0) st.stats.supplemented += target.diffYuan;
  if (target.diffYuan < 0) st.stats.refunded += -target.diffYuan;
  _util354Log(st, today, target.id, target.storeName + '的账单结清：' +
    '付了 ' + _util354Money(target.diffYuan) + '。');
  _util354Msg = target.storeName + '的账单结清了。';
  return { ok: true, action: 'pay', billId: target.id,
    settledYuan: target.diffYuan, msg: _util354Msg };
}
/* 日界：开通后满三十天的门店自动出账；没开通空转不落键，
 * 重复调不重复出。 */
function utility354Tick(day) {
  if (!_util354HasState()) return { ok: true, issued: 0 };
  var st = _util354Peek();
  if (!st) return { ok: true, issued: 0 };
  var today = Math.round(_util354Num(day, 1, 100000, _util354Day()));
  var issued = 0;
  _util354Stores().forEach(function (s) {
    var ss = st.stores[String(s.id)];
    if (!ss) { _util354StoreState(st, s); return; }
    var startDay = ss.lastBilledDay + 1;
    if (today - startDay + 1 >= _util354Params.autoIssueDays) {
      _util354IssueOne(st, s, today);
      issued += 1;
    }
  });
  return { ok: true, issued: issued };
}

/* ---------- 视图（只读，不落键） ---------- */
function _util354BillView(b, today) {
  var overdue = b.status !== 'paid' && today > b.dueDay;
  return {
    id: b.id, storeId: b.storeId, storeName: b.storeName, city: b.city,
    periodStartDay: b.periodStartDay, periodEndDay: b.periodEndDay,
    periodTxt: _util354Date(b.periodStartDay) + '至' + _util354Date(b.periodEndDay),
    days: b.days, issuedDay: b.issuedDay, issuedTxt: _util354Date(b.issuedDay),
    dueDay: b.dueDay, dueTxt: _util354Date(b.dueDay),
    status: b.status, overdue: overdue,
    statusTxt: b.status === 'paid' ? '已付' : (overdue ? '逾期未付' : '待付'),
    lines: b.lines, totalYuan: b.totalYuan, accruedYuan: b.accruedYuan,
    diffYuan: b.diffYuan, settledYuan: b.settledYuan,
    paidTxt: b.paidDay ? _util354Date(b.paidDay) : '',
    voucherNo: b.voucherNo,
  };
}
function utility354View() {
  var today = _util354Day();
  var st = _util354Peek();
  var stores = _util354Stores().map(function (s) {
    var est = _util354EstimateOf(s, 30);
    var ss = st ? st.stores[String(s.id)] : null;
    var startDay = st ? ((ss ? ss.lastBilledDay : st.engagedDay - 1) + 1) : null;
    return {
      storeId: s.id, storeName: est.storeName, city: est.city,
      kind: est.kind, area: est.area, open: est.open, guests: est.guests,
      devices: est.devices, waterParts: est.waterParts,
      dailyUsage: est.dailyUsage, monthLines: est.lines,
      monthTotalYuan: est.totalYuan, monthAccruedYuan: est.accruedYuan,
      monthDiffYuan: est.diffYuan,
      meterDays: st ? Math.max(0, today - startDay + 1) : 0,
      canIssue: !!st && (today - startDay + 1) >= _util354Params.minIssueDays,
    };
  });
  var bills = st ? st.bills.map(function (b) { return _util354BillView(b, today); }) : [];
  var unpaid = bills.filter(function (b) { return b.status !== 'paid'; });
  return {
    engaged: !!st, dateTxt: _util354Date(today),
    engagedTxt: st ? _util354Date(st.engagedDay) : '',
    stores: stores, bills: bills,
    totals: {
      storeCount: stores.length,
      unpaidCount: unpaid.length,
      overdueCount: unpaid.filter(function (b) { return b.overdue; }).length,
      unpaidDiffYuan: unpaid.reduce(function (n, b) { return n + b.diffYuan; }, 0),
      monthTotalYuan: stores.reduce(function (n, r) { return n + r.monthTotalYuan; }, 0),
      monthAccruedYuan: stores.reduce(function (n, r) { return n + r.monthAccruedYuan; }, 0),
    },
    stats: st ? st.stats : { issued: 0, paid: 0, supplemented: 0, refunded: 0 },
    log: st ? st.log : [],
    msg: _util354Msg,
  };
}

/* ---------- 卡片（财务页挂载） ---------- */
function _util354Btn(action, key, label, primary) {
  return '<button type="button" data-util354="' + action + '|' +
    _util354Esc(key == null ? '' : key) + '" style="min-height:44px;padding:8px 14px;' +
    'border-radius:10px;border:1px solid var(--line);cursor:pointer;font:inherit;' +
    'font-weight:800;' + (primary
      ? 'background:var(--acc,#2E7D6B);color:#fff;'
      : 'background:rgba(255,255,255,.06);color:inherit;') + '">' +
    _util354Esc(label) + '</button>';
}
function utility354FinanceCardHTML(selectedId) {
  var v = utility354View();
  var sel = selectedId != null ? selectedId : _util354Sel;
  var h = '<div class="miniCard glass" style="padding:14px 16px">' +
    '<h4 style="margin:0 0 6px">门店公共事业账单</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '每家店电表、水表、燃气表独立计量，电费、水费、燃气费、污水处理费、垃圾处理费按月出账。' +
    '账单到了照计量付清，进这家店这个月的成本。</div>';
  if (v.msg) {
    h += '<div style="font-size:12.5px;font-weight:800;margin:8px 0">' +
      _util354Esc(v.msg) + '</div>';
  }
  if (!v.engaged) {
    h += '<div style="font-size:12.5px;font-weight:700;margin:8px 0">三表账簿还没开通。' +
      '眼下 ' + v.totals.storeCount + ' 家店按眼下生意估算，一个月计量约 ' +
      _util354Money(v.totals.monthTotalYuan) + '。</div>' +
      _util354Btn('start', '', '开通三表账簿', true);
  } else {
    h += '<div style="font-size:12.5px;font-weight:700;margin:8px 0">' +
      _util354Esc(v.engagedTxt) + '开通 · 待付账单 ' + v.totals.unpaidCount + ' 张' +
      (v.totals.overdueCount ? '（逾期 ' + v.totals.overdueCount + ' 张，尽快付清免得催缴）' : '') +
      ' · 待付合计 ' + _util354Money(v.totals.unpaidDiffYuan) + '</div>';
  }
  v.stores.forEach(function (r) {
    var open = sel != null && String(sel) === String(r.storeId);
    h += '<div style="border-top:1px solid var(--line);padding:10px 0">' +
      '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">' +
      '<div style="font-weight:900">' + _util354Esc(r.storeName) +
      ' <span style="color:var(--mut);font-weight:700;font-size:12px">' +
      _util354Esc(r.kind) + ' · ' + r.area + '㎡' + (r.open ? '' : ' · 停业中') +
      (v.engaged ? ' · 本期已计量 ' + r.meterDays + ' 天' : '') + '</span></div>' +
      '<div style="font-weight:800;font-size:12.5px">月计量约 ' +
      _util354Money(r.monthTotalYuan) + '</div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
      _util354Btn('sel', r.storeId, open ? '收起明细' : '看设备与用水明细', false) +
      (v.engaged && r.canIssue ? _util354Btn('issue', r.storeId, '给这家店出账', false) : '') +
      '</div>';
    if (open) {
      h += '<div style="font-size:12.5px;line-height:1.8;margin-top:8px">' +
        '<div style="font-weight:900">用电设备（每日）</div>' +
        r.devices.map(function (d) {
          return '<div>' + _util354Esc(d.name) + ' ' + d.units + ' 台 · ' + d.kw +
            ' 千瓦 · 每天约 ' + d.hours + ' 小时 · 约 ' + d.kwh + ' 度</div>';
        }).join('') +
        '<div style="font-weight:900;margin-top:6px">用水四处（每日）</div>' +
        '<div>厨房 ' + r.waterParts.kitchen + ' 吨 · 餐具 ' + r.waterParts.dishes +
        ' 吨 · 卫生间 ' + r.waterParts.toilet + ' 吨 · 清洁 ' + r.waterParts.cleaning + ' 吨</div>' +
        '<div style="font-weight:900;margin-top:6px">按三十天估算</div>' +
        r.monthLines.map(function (l) {
          return '<div>' + _util354Esc(l.name) + ' ' + l.usage + ' ' + _util354Esc(l.unit) +
            ' · ' + _util354Esc(l.priceTxt) + ' · ' + _util354Money(l.amountYuan) +
            '（' + _util354Esc(l.supplier) + '）</div>';
        }).join('') + '</div>';
    }
    h += '</div>';
  });
  if (v.bills.length) {
    h += '<div style="font-weight:900;margin:12px 0 4px">账单</div>';
    v.bills.slice(0, 20).forEach(function (b) {
      h += '<div style="border-top:1px solid var(--line);padding:10px 0">' +
        '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">' +
        '<div style="font-weight:900">' + _util354Esc(b.storeName) +
        ' <span style="color:var(--mut);font-weight:700;font-size:12px">' +
        _util354Esc(b.periodTxt) + ' · 凭证 ' + _util354Esc(b.voucherNo) + '</span></div>' +
        '<div style="font-weight:900;' + (b.overdue ? 'color:#E5534B;' : '') + '">' +
        _util354Esc(b.statusTxt) + '</div></div>' +
        '<div style="font-size:12.5px;line-height:1.8;margin-top:4px">' +
        b.lines.map(function (l) {
          return '<div>' + _util354Esc(l.name) + ' ' + l.usage + ' ' + _util354Esc(l.unit) +
            (l.meterStart != null ? '（表读数 ' + l.meterStart + ' → ' + l.meterEnd + '）' : '') +
            ' · ' + _util354Esc(l.priceTxt) + ' · ' + _util354Money(l.amountYuan) +
            '（' + _util354Esc(l.supplier) + '）</div>';
        }).join('') +
        '<div style="font-weight:800">账单合计 ' + _util354Money(b.totalYuan) +
        (b.status !== 'paid' ? ' · 待付 ' + _util354Money(b.diffYuan) : ' · 已付清') +
        ' · ' + _util354Esc(b.dueTxt) + '前付清' +
        (b.paidTxt ? ' · ' + _util354Esc(b.paidTxt) + '已结清' : '') + '</div></div>' +
        (b.status !== 'paid'
          ? '<div style="margin-top:8px">' +
            _util354Btn('pay', b.id, (_util354Pending && _util354Pending.id === b.id ? '确认付清 ' : '付清账单 ') + _util354Money(b.diffYuan), true) +
            '</div>' : '') +
        '</div>';
    });
  }
  if (v.log.length) {
    h += '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.8;margin-top:10px">' +
      v.log.slice(0, 6).map(function (l) {
        return '<div>' + _util354Esc(_util354Date(l.day)) + ' ' + _util354Esc(l.text) + '</div>';
      }).join('') + '</div>';
  }
  return h + '</div>';
}
function utility354FinanceBind(root, rerender) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('[data-util354]').forEach(function (btn) {
    if (btn._util354Bound) return; btn._util354Bound = true;
    btn.addEventListener('click', function () {
      var parts = String(btn.getAttribute('data-util354') || '').split('|');
      var action = parts[0], key = parts.slice(1).join('|');
      if (action === 'sel') {
        _util354Sel = (String(_util354Sel) === String(key)) ? null : key;
      } else {
        var opts = {};
        if (action === 'pay' && _util354Pending && _util354Pending.id === key) {
          opts = { confirm: true, founderConfirmed: true, boardConfirmed: true };
        }
        var r = utility354Do(action, key, opts);
        if (r && (r.needFounderConfirm || r.needConfirm)) _util354Pending = { id: key };
        else if (r && r.ok) _util354Pending = null;
        if (r && r.msg) _util354Msg = r.msg;
      }
      if (typeof rerender === 'function') rerender();
    });
  });
}
function utility354FinanceMount(el, rerender) {
  if (!el) return;
  el.innerHTML = utility354FinanceCardHTML();
  utility354FinanceBind(el, rerender || function () { utility354FinanceMount(el, rerender); });
}

/* ---------- 集成适配：账单形状转给账单卡与成本卡 ----------
 * A 组账单（lines/totalYuan/diffYuan）转成 B 组约定的形状
 * （items/total/prevTotal/status），挂 window.__utility354Bill。
 * 只读最新一张已出账单与上一张对比；没开通或还没出账就
 * 返回空，账单卡明说暂缺，不拿预估冒充账单。只看不落键。 */
function _util354BillForStore(store) {
  try {
    var id = (store && typeof store === 'object') ? store.id : store;
    if (_util354BadId(id)) return null;
    var st = _util354Peek();
    if (!st) return null;
    var mine = st.bills.filter(function (b) { return String(b.storeId) === String(id); });
    if (!mine.length) return null;
    var b = mine[0], prev = mine[1] || null;
    var keyOf = { elec: 'electric', water: 'water', gas: 'gas', sewage: 'sewage', garbage: 'garbage' };
    var items = {};
    b.lines.forEach(function (l) {
      var k = keyOf[l.kind];
      if (!k) return;
      var pl = prev ? prev.lines.filter(function (x) { return x.kind === l.kind; })[0] : null;
      items[k] = { usage: l.usage, unit: l.unit, amount: l.amountYuan,
        prevUsage: pl ? pl.usage : undefined, prevAmount: pl ? pl.amountYuan : undefined };
    });
    var today = _util354Day();
    return {
      periodStartDay: b.periodStartDay, periodEndDay: b.periodEndDay,
      dueDay: b.dueDay,
      status: b.status === 'paid' ? 'paid' : (today > b.dueDay ? 'overdue' : 'unpaid'),
      total: b.totalYuan, prevTotal: prev ? prev.totalYuan : undefined,
      items: items,
    };
  } catch (e) { return null; }
}
try { if (typeof window !== 'undefined' && window) window.__utility354Bill = _util354BillForStore; } catch (e) {}
try { globalThis.__utility354Bill = _util354BillForStore; } catch (e) {}

/* A 组财务卡与 B 组单店账单卡原同名，集成时按传参分流：
 * 传门店对象走单店账单卡，不传或传门店号走财务总卡。 */
function utility354CardHTML(a, b) {
  if (a && typeof a === 'object' && typeof utility354BillCardHTML === 'function') {
    return utility354BillCardHTML(a, b);
  }
  return utility354FinanceCardHTML(a);
}
function utility354Bind(root, a, b, c) {
  if ((arguments.length > 2 || (a && typeof a === 'object')) &&
      typeof utility354BillBind === 'function') {
    return utility354BillBind(root, a, b, c);
  }
  return utility354FinanceBind(root, a);
}
function utility354Mount(el, a, b) {
  if (a && typeof a === 'object' && typeof utility354BillMount === 'function') {
    return utility354BillMount(el, a, b);
  }
  return utility354FinanceMount(el, a);
}
