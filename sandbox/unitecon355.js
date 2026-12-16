/* ================= 单位经济八指标（sandbox/unitecon355.js）v3.55 =================
 * 老板翻到一家店，想知道一单生意到底赚不赚钱：本卡把这家
 * 店本月至今的账拆成八个数摆出来——每份食材花多少、每单包
 * 装花多少、每位客人分摊多少水电、开门一小时人工花多少、
 * 一平方米店面卖多少钱、一天要卖多少单才不亏、开这家店的
 * 钱多久能赚回来、每卖一百块钱扣掉跟着生意走的花费还剩
 * 多少。选一家店看细账，或切到全店对比，一眼看出面积、地
 * 段、装修、设备、经营路数不同的店，哪个数差在哪。
 *
 * 只读现账，绝不另扣钱、绝不落键、开局零变化：
 *   - 钱只认总账流水里挂着这家店号的科目（与门店成本结构
 *     卡同口径）：营收认 rev_store + rev_dlv，食材认 food，
 *     水电燃气认 util，租金认 rent，人工认 labor，退款认
 *     refund，税费认 tax。同一笔钱只进一个数。
 *   - 单量现账没按月单列：用最近一个结算日的客单价（门店
 *     日营收 revenue ÷ 当日结账数 todayCust）去除本月营收，
 *     估算本月单量，卡上明说估算；结算日没数就明说暂缺，
 *     不拿别家店的客单价顶。份数同样没单列，一单按一份主
 *     菜粗算并明说；菜单读得到时另摆在售菜平均每份配方成
 *     本作对照（只读菜单与配方，不碰菜品账）。
 *   - 包装现账还没单列科目（成本结构卡同口径），每单包装
 *     成本明说暂缺、不按比例估，所以边际贡献里也没扣包装，
 *     卡上写明。哪天包装有了自己的科目，进来即可。
 *   - 水电：总账 util 科目有数就认账；没数才用水电燃气账
 *     单那份计量估算（utility354Estimate 守卫读，按账面覆
 *     盖天数折算）并标明估算。两处只认一处，防同一度电算
 *     两遍；账单缴付进了总账后自动改认账面数。
 *   - 人工：挂店号的 labor 流水有数认账（发薪流水通常挂
 *     发薪单不挂店号，所以常常没数）；没数按店员人数 × 每
 *     人每天日薪（SIM.LABOR_PER_DAY 守卫读）× 覆盖天数折
 *     算并标明。租金同理：没流水按面积 × 每平方米月租
 *     （SIM.RENT_PER_SQM 守卫读，缺省不编、明说暂缺）折算。
 *   - 开店投入：每家店实际花了多少现账没单列，按开店标准
 *     投入（PER_STORE，装修加设备首批，守卫读）算回收期并
 *     明说；最近一次装修花了多少（store.design.cost）另报
 *     一句，不并进投入免得重复算。本月没赚钱就明说回收期
 *     算不出来，不摆负数月份糊弄人。
 *   - 覆盖天数认本月流水里有营收记录的天数；流水被滚动
 *     掉的月份覆盖天数会少，卡上报明，日均数按覆盖天数折。
 * 只看不落键、不改存档。文案只写游戏世界里的事，日期一律
 * 年月日，按钮不小于 44px，赚亏带字带形不只靠颜色。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块（排在 cost354.js / utility354.js
 *     之后最好，水电估算与成本卡同页时数对得上；不在场也
 *     守卫降级），并同步 twin 仓库 sandbox/ 镜像再拼版。
 *   - 界面：单店详情或财务管理中心挂 unitecon355Mount(el,
 *     店id) 一行（自带选店与单店/全店对比切换）；或摆
 *     unitecon355CardHTML(店id) 后 unitecon355Bind(box, 重
 *     画函数) 绑切换。只摆数据调 unitecon355View(店id)，
 *     单店调 unitecon355StoreView(店id)。
 *   - 不需要日界调用、不需要读档恢复：全是现读现算。
 * 函数名查重：unitecon355 / _ue355 前缀在 sandbox 内无重名
 * （2026-12-16 grep 核过，node_modules 除外）。 */
var _ue355Sel = null; /* 卡上点选的门店 id，只存页面变量，不落存档 */
var _ue355Mode = 'one'; /* 'one' 单店细账 / 'all' 全店对比，只存页面变量 */
var _ue355OpenHours = 15; /* 营业时长：早上七点到晚上十点，与接单时段同口径 */
var _ue355PosName = { fast: '快餐快取', casual: '正餐家常', premium: '高端精致',
  trendy: '网红打卡', family: '亲子家庭' };
var _ue355StyleName = { simple: '简约清爽', warm: '温馨木质', brand: '品牌主题',
  luxury: '轻奢精装' };
var _ue355GearName = { basic: '基础灶台', standard: '商用标准', pro: '专业明档',
  smart: '智能厨房' };

function _ue355Num(v) {
  var n = +v;
  return isFinite(n) ? n : null;
}
function _ue355Esc(t) {
  return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _ue355MoneyC(c) {
  if (c == null || !isFinite(+c)) return '暂缺';
  var yuan = Math.round(+c) / 100;
  var sign = yuan < 0 ? '-¥' : '¥';
  return sign + Math.abs(yuan).toLocaleString('zh-CN',
    { minimumFractionDigits: Number.isInteger(yuan) ? 0 : 2, maximumFractionDigits: 2 });
}
function _ue355Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 1; }
  catch (e) { return 1; }
}
function _ue355Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ue355YmOfDay(day) {
  try { if (typeof finYmOfDay === 'function') return finYmOfDay(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _ue355YmTxt(ym) {
  var p = String(ym || '').split('-');
  return (p.length === 2) ? (+p[0]) + '年' + (+p[1]) + '月' : '本月';
}
function _ue355Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    if (Array.isArray(list) && list.length) {
      return list.filter(function (s) { return s && s.id != null && s.id !== ''; });
    }
  } catch (e) {}
  try {
    return (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX))
      ? BIZ.storesX.filter(function (s) { return s && s.id != null && s.id !== ''; }) : [];
  } catch (e) { return []; }
}
function _ue355Store(storeId) {
  var list = _ue355Stores();
  if (!list.length) return null;
  var want = (storeId != null && storeId !== '') ? storeId : _ue355Sel;
  var found = null;
  list.forEach(function (s) { if (String(s.id) === String(want)) found = s; });
  return found || list[0];
}
function _ue355Journal() {
  try {
    var j = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money)
      ? GAME.state.money.journal : null;
    return Array.isArray(j) ? j : null;
  } catch (e) { return null; }
}
function _ue355SimNum(key) {
  try {
    if (typeof SIM !== 'undefined' && SIM && isFinite(+SIM[key]) && +SIM[key] > 0) {
      return +SIM[key];
    }
  } catch (e) {}
  return null;
}
/* 门店样子一句话：面积、地段、业态、装修、设备、经营路数，
 * 对比时先看样子再看数。没装修过的店明说还没装修。 */
function _ue355Look(store) {
  var d = (store && store.design && typeof store.design === 'object') ? store.design : null;
  var area = _ue355Num(store && store.area);
  return {
    area: (area != null && area > 0) ? area : null,
    place: [store && store.city, store && store.zone].filter(Boolean).join(' · '),
    kind: String((store && store.kind) || ''),
    seats: _ue355Num(store && store.seats),
    staff: _ue355Num(store && store.staff),
    position: d ? (_ue355PosName[d.position] || '照寻常路数') : '还没装修',
    style: d ? (_ue355StyleName[d.style] || '') : '',
    gear: d ? (_ue355GearName[d.kitchenGear] || '') : '',
    designCostYuan: (d && _ue355Num(d.cost) != null && +d.cost > 0) ? +d.cost : null,
  };
}
/* 在售菜平均每份配方成本（元）：只读菜单与菜品库，不调会
 * 补种子的入口；菜单或配方读不到就返回空，明说暂缺。 */
function _ue355MenuAvgYuan() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.dishes : null;
    if (!st || !Array.isArray(st.menu) || !Array.isArray(st.library) ||
        typeof dishUnitCost !== 'function') return null;
    var byId = {};
    st.library.forEach(function (d) { if (d && d.id != null) byId[d.id] = d; });
    var sum = 0, n = 0, day = _ue355Day();
    st.menu.forEach(function (id) {
      var dish = byId[id];
      if (!dish || !Array.isArray(dish.recipe) || !dish.recipe.length) return;
      var c = _ue355Num(dishUnitCost(dish, day));
      if (c != null && c > 0) { sum += c; n++; }
    });
    return n ? { yuan: Math.round(sum / n * 100) / 100, dishes: n } : null;
  } catch (e) { return null; }
}
/* 水电估算（分）：账面没 util 流水时才用水电账单那份计量
 * 估算，按覆盖天数折算；估算不在场返回空。 */
function _ue355UtilEstC(store, days) {
  try {
    if (typeof utility354Estimate !== 'function') return null;
    var est = utility354Estimate(store, Math.max(1, days || 1));
    if (est && _ue355Num(est.totalYuan) != null) {
      return Math.round(+est.totalYuan * 100);
    }
  } catch (e) {}
  return null;
}

/* 单店八个数：本月至今现读现算。opts.ym 可指定月份。
 * 每个数带 src（账面/折算/估算/暂缺）与 basis（怎么来的），
 * 摆卡时逐条写明，读数的人不用猜。 */
function unitecon355StoreView(storeId, opts) {
  opts = opts || {};
  var store = _ue355Store(storeId);
  var ym = (typeof opts.ym === 'string' && /^\d{4}-\d{2}$/.test(opts.ym))
    ? opts.ym : _ue355YmOfDay(_ue355Day());
  var base = { ym: ym, ymTxt: _ue355YmTxt(ym), dateTxt: _ue355Date(_ue355Day()),
    store: store ? { id: store.id, name: String(store.name || '这家店') } : null,
    look: store ? _ue355Look(store) : null };
  if (!store) {
    base.known = false;
    base.note = '还没找到门店，这张卡先空着。';
    base.metrics = [];
    return base;
  }
  var journal = _ue355Journal();
  var acctC = {}, revDays = {}, entries = 0;
  if (journal) {
    journal.forEach(function (e) {
      if (!e || !e.bizRef || String(e.bizRef.id) !== String(store.id)) return;
      if (typeof e.day !== 'number' || _ue355YmOfDay(e.day) !== ym) return;
      var amtC = Math.round(+e.amountC || 0);
      if (['rev_store', 'rev_dlv', 'food', 'util', 'rent', 'labor', 'refund', 'tax']
          .indexOf(e.acct) < 0) return;
      acctC[e.acct] = (acctC[e.acct] || 0) + amtC;
      entries++;
      if (e.acct === 'rev_store' || e.acct === 'rev_dlv') revDays[e.day] = true;
    });
  }
  var has = function (a) { return Object.prototype.hasOwnProperty.call(acctC, a); };
  var revC = (has('rev_store') || has('rev_dlv'))
    ? (acctC.rev_store || 0) + (acctC.rev_dlv || 0) : null;
  var days = Object.keys(revDays).length;
  base.entries = entries;
  base.days = days;
  base.revC = revC;
  /* 单量估算：最近结算日客单价去除本月营收 */
  var dayRevYuan = _ue355Num(store.revenue);
  var dayCust = _ue355Num(store.todayCust);
  var ticketC = (dayRevYuan != null && dayRevYuan > 0 && dayCust != null && dayCust > 0)
    ? Math.round(dayRevYuan * 100 / dayCust) : null;
  var orders = (revC != null && revC > 0 && ticketC)
    ? Math.max(1, Math.round(revC / ticketC)) : null;
  base.ticketC = ticketC;
  base.orders = orders;
  /* 各笔花费：账面优先，没账面按明说的口径折算，再没有暂缺 */
  var foodC = has('food') ? -acctC.food : null;
  var utilC = has('util') ? -acctC.util : null;
  var utilSrc = utilC != null ? '账面' : null;
  if (utilC == null && days > 0) {
    utilC = _ue355UtilEstC(store, days);
    if (utilC != null) utilSrc = '估算';
  }
  var rentC = has('rent') ? -acctC.rent : null;
  var rentSrc = rentC != null ? '账面' : null;
  var rentPerSqm = _ue355SimNum('RENT_PER_SQM');
  if (rentC == null && base.look.area && rentPerSqm && days > 0) {
    rentC = Math.round(base.look.area * rentPerSqm / 30 * days * 100);
    rentSrc = '折算';
  }
  var laborC = has('labor') ? -acctC.labor : null;
  var laborSrc = laborC != null ? '账面' : null;
  var laborPerDay = _ue355SimNum('LABOR_PER_DAY');
  if (laborC == null && base.look.staff && laborPerDay && days > 0) {
    laborC = Math.round(base.look.staff * laborPerDay * days * 100);
    laborSrc = '折算';
  }
  var refundC = has('refund') ? -acctC.refund : 0;
  var taxC = has('tax') ? -acctC.tax : 0;
  base.costs = { foodC: foodC, utilC: utilC, utilSrc: utilSrc, rentC: rentC,
    rentSrc: rentSrc, laborC: laborC, laborSrc: laborSrc,
    refundC: refundC, taxC: taxC };
  var menuAvg = _ue355MenuAvgYuan();
  var perOrder = function (c) {
    return (c != null && orders) ? Math.round(c / orders) : null;
  };
  var metrics = [];
  /* 1 每份食材成本 */
  var foodPer = perOrder(foodC);
  metrics.push({ key: 'foodPerServing', label: '每份食材成本', unit: '元/份',
    valueC: foodPer, src: foodPer != null ? '估算单量' : '暂缺',
    basis: foodPer != null
      ? '本月食材 ' + _ue355MoneyC(foodC) + ' ÷ 估算 ' + orders.toLocaleString('zh-CN')
        + ' 单，一单按一份主菜粗算，份数现账没单列。'
        + (menuAvg ? '对照：在售 ' + menuAvg.dishes + ' 道菜平均每份配方成本 ¥'
          + menuAvg.yuan.toFixed(2) + '。' : '')
      : (foodC == null ? '本月食材流水暂缺，算不出来，不编数。'
        : '最近结算日客单价暂缺，单量估不出来，这项先空着。') });
  /* 2 每单包装成本 */
  metrics.push({ key: 'packPerOrder', label: '每单包装成本', unit: '元/单',
    valueC: null, src: '暂缺',
    basis: '包装现账还没单列，暂缺，没算进下面的数，不按比例估。' });
  /* 3 每客水电分摊 */
  var utilPer = perOrder(utilC);
  metrics.push({ key: 'utilPerGuest', label: '每客水电分摊', unit: '元/位',
    valueC: utilPer, src: utilPer != null ? utilSrc : '暂缺',
    basis: utilPer != null
      ? '本月水电燃气 ' + _ue355MoneyC(utilC) + '（' + utilSrc + '）÷ 估算 '
        + orders.toLocaleString('zh-CN') + ' 位结账客人。'
        + (utilSrc === '估算' ? '账面还没认到水电流水，先按计量估算，缴付进账后改认账面。' : '')
      : '水电账面与计量估算都暂缺，这项先空着，不编数。' });
  /* 4 每小时人工成本（全店开门一小时） */
  var laborHourC = (laborC != null && days > 0)
    ? Math.round(laborC / days / _ue355OpenHours) : null;
  metrics.push({ key: 'laborPerHour', label: '每小时人工成本', unit: '元/小时',
    valueC: laborHourC, src: laborHourC != null ? laborSrc : '暂缺',
    basis: laborHourC != null
      ? '全店开门一小时的人工：本月人工 ' + _ue355MoneyC(laborC) + '（' + laborSrc
        + (laborSrc === '折算' ? '，店员 ' + base.look.staff + ' 人 × 每人每天 ¥'
          + laborPerDay : '') + '）÷ ' + days + ' 天 ÷ 每天营业 ' + _ue355OpenHours
        + ' 小时（早上七点到晚上十点）。'
      : '人工账面暂缺，店员人数或日薪也读不到，这项先空着。' });
  /* 5 每平方米营收 */
  var revPerSqmC = (revC != null && base.look.area)
    ? Math.round(revC / base.look.area) : null;
  metrics.push({ key: 'revPerSqm', label: '每平方米营收', unit: '元/㎡',
    valueC: revPerSqmC, src: revPerSqmC != null ? '账面' : '暂缺',
    basis: revPerSqmC != null
      ? base.ymTxt + '至今营收 ' + _ue355MoneyC(revC) + ' ÷ 店面 ' + base.look.area
        + ' 平方米，账面覆盖 ' + days + ' 天；折到每天每平方米约 '
        + (days > 0 ? _ue355MoneyC(Math.round(revPerSqmC / days)) : '暂缺') + '。'
      : (revC == null ? '本月营收流水暂缺，算不出来。' : '店面面积暂缺，算不出来。') });
  /* 8 先算边际贡献率，盈亏平衡要用每单贡献 */
  var variableC = (foodC != null && utilC != null)
    ? foodC + utilC + refundC : null;
  var contribC = (revC != null && revC > 0 && variableC != null)
    ? revC - variableC : null;
  var contribPct = contribC != null ? +(contribC / revC * 100).toFixed(1) : null;
  /* 6 每日盈亏平衡订单量 */
  var fixedDayC = (rentC != null && laborC != null && days > 0)
    ? (rentC + laborC) / days : null;
  var contribPerOrderC = (contribC != null && orders) ? contribC / orders : null;
  var beOrders = null, beNote = '';
  if (fixedDayC != null && contribPerOrderC != null && contribPerOrderC > 0) {
    beOrders = Math.ceil(fixedDayC / contribPerOrderC);
    beNote = '一天固定花费约 ' + _ue355MoneyC(Math.round(fixedDayC))
      + '（租金' + rentSrc + '、人工' + laborSrc + '），每单扣掉食材、水电、退款还剩约 '
      + _ue355MoneyC(Math.round(contribPerOrderC)) + '，卖满 ' + beOrders
      + ' 单才够付固定花费。包装没单列、没扣，真实平衡点会再高一点。';
  } else if (contribPerOrderC != null && contribPerOrderC <= 0) {
    beNote = '每单扣掉食材、水电、退款已经不剩钱，卖得越多亏得越多，'
      + '平衡点算不出来，先把每单的账做正。';
  } else {
    beNote = '租金、人工或每单剩下的钱有暂缺，平衡点先空着，不编数。';
  }
  metrics.push({ key: 'breakEvenOrders', label: '每日盈亏平衡订单量', unit: '单/天',
    value: beOrders, src: beOrders != null ? '折算' : '暂缺', basis: beNote });
  /* 7 单店投资回收期 */
  var profitC = (revC != null && foodC != null && utilC != null &&
      rentC != null && laborC != null)
    ? revC - foodC - utilC - rentC - laborC - refundC - taxC : null;
  var investYuan = null;
  try {
    if (typeof PER_STORE === 'number' && isFinite(PER_STORE) && PER_STORE > 0) {
      investYuan = PER_STORE;
    }
  } catch (e) {}
  var paybackMonths = null, payNote = '';
  if (investYuan != null && profitC != null && days > 0 && profitC > 0) {
    var monthlyProfitC = profitC / days * 30;
    paybackMonths = +(investYuan * 100 / monthlyProfitC).toFixed(1);
    payNote = '开店投入按标准 ' + _ue355MoneyC(investYuan * 100)
      + '（装修加设备首批，这家店实际花了多少现账没单列）；本月至今经营利润 '
      + _ue355MoneyC(profitC) + '，按覆盖 ' + days + ' 天折算整月约 '
      + _ue355MoneyC(Math.round(monthlyProfitC)) + '，照这个速度约 '
      + paybackMonths + ' 个月赚回投入。'
      + (base.look.designCostYuan
        ? '最近一次装修花了 ' + _ue355MoneyC(base.look.designCostYuan * 100)
          + '，没并进投入，免得重复算。' : '');
  } else if (profitC != null && profitC <= 0) {
    payNote = '本月至今经营利润 ' + _ue355MoneyC(profitC)
      + '，还没赚钱，回收期算不出来，先把店做盈利。';
  } else if (investYuan == null) {
    payNote = '开店标准投入读不到，回收期暂缺，不编数。';
  } else {
    payNote = '本月账有暂缺，经营利润算不全，回收期先空着。';
  }
  metrics.push({ key: 'paybackMonths', label: '单店投资回收期', unit: '个月',
    value: paybackMonths, src: paybackMonths != null ? '折算' : '暂缺',
    basis: payNote });
  /* 8 边际贡献率 */
  metrics.push({ key: 'contribPct', label: '边际贡献率', unit: '%',
    value: contribPct, src: contribPct != null ? '账面' : '暂缺',
    basis: contribPct != null
      ? '每卖一百块钱，扣掉食材、水电燃气、顾客退款还剩 ' + contribPct
        + ' 元去付租金和人工。包装没单列、没扣，真实剩下的会再少一点。'
      : '营收、食材或水电有暂缺，这项先空着，不编数。' });
  base.known = entries > 0;
  base.profitC = profitC;
  base.metrics = metrics;
  base.note = base.known
    ? '账面覆盖 ' + days + ' 天、认到 ' + entries + ' 笔挂店号流水；'
      + (orders ? '本月单量按最近结算日客单价 ' + _ue355MoneyC(ticketC)
        + ' 估算约 ' + orders.toLocaleString('zh-CN') + ' 单。'
        : '最近结算日客单价暂缺，单量估不出来。')
      + '财务把一单的账摊在桌上。'
    : '这家店' + base.ymTxt + '还没认到挂店号的流水，八个数大多暂缺，不编数。';
  return base;
}

function unitecon355View(storeId, opts) {
  var stores = _ue355Stores();
  return { dateTxt: _ue355Date(_ue355Day()),
    stores: stores.map(function (s) {
      return { id: s.id, name: String(s.name || '门店') };
    }),
    one: unitecon355StoreView(storeId, opts),
    all: stores.map(function (s) { return unitecon355StoreView(s.id, opts); }) };
}

function _ue355MetricTxt(m) {
  if (m.valueC != null) return _ue355MoneyC(m.valueC);
  if (m.value != null) {
    return m.key === 'contribPct' ? (m.value >= 0 ? '▲ ' : '▼ ') + m.value + '%'
      : m.value.toLocaleString('zh-CN');
  }
  return '暂缺';
}
function _ue355LookTxt(look) {
  if (!look) return '';
  var parts = [];
  if (look.place) parts.push(look.place);
  if (look.kind) parts.push(look.kind);
  if (look.area) parts.push(look.area + ' 平方米');
  if (look.seats) parts.push(look.seats + ' 个座位');
  if (look.staff) parts.push('店员 ' + look.staff + ' 人');
  parts.push(look.position + (look.style ? ' · ' + look.style : '')
    + (look.gear ? ' · ' + look.gear : ''));
  return parts.join(' · ');
}
function _ue355OneHTML(v) {
  var h = '<div style="margin-top:8px"><b>' + _ue355Esc(v.store ? v.store.name : '门店')
    + '</b><div>' + _ue355Esc(_ue355LookTxt(v.look)) + '</div></div>';
  v.metrics.forEach(function (m) {
    h += '<div style="display:flex;justify-content:space-between;gap:12px;margin-top:10px">'
      + '<b>' + _ue355Esc(m.label) + '</b><span>' + _ue355Esc(_ue355MetricTxt(m))
      + (m.valueC != null || m.value != null
        ? ' <small>' + _ue355Esc(m.unit) + ' · ' + _ue355Esc(m.src) + '</small>' : '')
      + '</span></div>'
      + '<div style="margin-top:2px">' + _ue355Esc(m.basis) + '</div>';
  });
  h += '<div style="margin-top:10px">' + _ue355Esc(v.note) + '</div>';
  return h;
}
function _ue355AllHTML(all) {
  if (!all.length) return '<div style="margin-top:8px">还没找到门店，对比表先空着。</div>';
  var head = ['门店', '样子', '每份食材', '每单包装', '每客水电', '每小时人工',
    '每平方米营收', '平衡单量/天', '回收期/月', '边际贡献率'];
  var h = '<div style="overflow-x:auto;margin-top:8px"><table class="pl"><tr>'
    + head.map(function (t) { return '<th>' + _ue355Esc(t) + '</th>'; }).join('')
    + '</tr>';
  all.forEach(function (v) {
    var byKey = {};
    v.metrics.forEach(function (m) { byKey[m.key] = m; });
    var cell = function (key) {
      var m = byKey[key];
      return '<td>' + _ue355Esc(m ? _ue355MetricTxt(m) : '暂缺') + '</td>';
    };
    h += '<tr><td><b>' + _ue355Esc(v.store ? v.store.name : '门店') + '</b></td>'
      + '<td>' + _ue355Esc(_ue355LookTxt(v.look)) + '</td>'
      + cell('foodPerServing') + cell('packPerOrder') + cell('utilPerGuest')
      + cell('laborPerHour') + cell('revPerSqm') + cell('breakEvenOrders')
      + cell('paybackMonths') + cell('contribPct') + '</tr>';
  });
  h += '</table></div>'
    + '<div style="margin-top:8px">包装现账还没单列，各店都暂缺；'
    + '单量按各店最近结算日客单价估算，点「单店细账」看每家店每个数怎么来的。</div>';
  return h;
}
function unitecon355CardHTML(storeId) {
  var v = unitecon355View(storeId);
  var selId = v.one.store ? String(v.one.store.id) : '';
  var chips = v.stores.map(function (s) {
    var on = String(s.id) === selId;
    return '<button class="actBtn" data-ue355-store="' + _ue355Esc(s.id) + '" '
      + 'style="min-height:44px;margin:0 6px 6px 0' + (on ? ';font-weight:700' : '') + '">'
      + (on ? '● ' : '○ ') + _ue355Esc(s.name) + '</button>';
  }).join('');
  var modeBtn = function (mode, label) {
    var on = _ue355Mode === mode;
    return '<button class="actBtn" data-ue355-mode="' + mode + '" '
      + 'style="min-height:44px;margin:0 6px 6px 0' + (on ? ';font-weight:700' : '') + '">'
      + (on ? '● ' : '○ ') + label + '</button>';
  };
  var h = '<div class="miniCard glass"><h4>一单的账 · ' + _ue355Esc(v.one.ymTxt)
    + '至今</h4>'
    + '<div>截至' + _ue355Esc(v.dateTxt)
    + '，一家店一单生意赚不赚钱，看这八个数。财务把一单的账摊在桌上。</div>'
    + '<div style="margin-top:8px">' + modeBtn('one', '单店细账')
    + modeBtn('all', '全店对比') + '</div>';
  if (_ue355Mode === 'all') {
    h += _ue355AllHTML(v.all);
  } else {
    h += (chips ? '<div style="margin-top:2px">' + chips + '</div>' : '')
      + _ue355OneHTML(v.one);
  }
  return h + '</div>';
}
function unitecon355Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var redraw = function () {
    if (typeof rerender === 'function') rerender();
    else { root.innerHTML = unitecon355CardHTML(_ue355Sel); unitecon355Bind(root); }
  };
  Array.prototype.forEach.call(root.querySelectorAll('[data-ue355-store]'),
    function (btn) {
      btn.addEventListener('click', function () {
        _ue355Sel = btn.getAttribute('data-ue355-store');
        _ue355Mode = 'one';
        redraw();
      });
    });
  Array.prototype.forEach.call(root.querySelectorAll('[data-ue355-mode]'),
    function (btn) {
      btn.addEventListener('click', function () {
        _ue355Mode = btn.getAttribute('data-ue355-mode') === 'all' ? 'all' : 'one';
        redraw();
      });
    });
}
function unitecon355Mount(el, storeId) {
  if (!el) return;
  if (storeId != null && storeId !== '') _ue355Sel = storeId;
  el.innerHTML = unitecon355CardHTML(_ue355Sel);
  unitecon355Bind(el);
}
/* ================= 单位经济八指标结束 v3.55 ================= */
