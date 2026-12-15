/* ================= 透明厨房 · 员工关怀基金 · 社区共建 · 绿色门店（sandbox/csr.js）v2.50 =================
 * 四件事，全部公司出钱、玩家亲手开启、真扣真账，默认开局零变化：
 *  1) 食品安全透明厨房：明厨亮灶玻璃隔断 / 后厨直播屏 / 开放式出餐口，
 *     逐店或整批改造，改造当天真扣、要等工期、建成后才有效果；
 *     维护费按日真扣。口碑与来客影响只从 csrStoreEffect(storeId)
 *     这一个出口读（封顶），本文件绝不直接改客流、也不另外补现金。
 *  2) 员工关怀基金：公司注资真扣进基金、按月按人头计提真扣，
 *     每月按真实员工人数演算大病/困难补助并真发（从基金余额出，
 *     注资时已扣过公司现金，发补助不再重复扣）。余额不够时补助
 *     按比例打折并明示，账目（注资/计提/发出/余额）一笔笔留档。
 *  3) 社区共建：与门店所在社区合作（长者食堂助餐 / 环卫工人爱心餐 /
 *     社区活动共建），选项目定预算真扣，预算花完为止（按日折算
 *     持续期），口碑影响经同一出口封顶。
 *  4) 绿色门店认证：申请真付审核费，按读得到的数据评级（门店健康、
 *     客人评分、透明厨房、节能设备、食安星级、食材浪费），读不到
 *     的如实标「暂无」、分数只算读得到的部分；认证一年有效，
 *     到期复审，挂牌影响经同一出口。
 * 账户严格区分：这里花的每一分都是公司的钱，走公司总账；创始人
 * 以个人名义做的慈善在 founder2.js 走个人账户，两边不双计，
 * 界面也明示是公司出钱。
 * 状态挂 GAME.state.csr，玩家第一次动手才落键；只读与渲染不落键；
 * 旧档没有这个键照常读（csrRestore 自愈残缺字段）。日界推进走
 * csrV250Tick(day)，集成组挂载；没这个键时 tick 直接返回、零变化。
 * 界面文案只写游戏世界里的事（厨房、基金、社区、绿色门店），
 * 内部说法（ESG、中台、AI 之类）一律不进界面。
 * 加载位置建议：store.js 之后即可（只依赖 GAME；节能设备读
 * GAME.state.digital，全部守卫，缺了就标暂无）。
 */

/* ---- 透明厨房目录：造价按店面大小浮动（120㎡ 为基准），工期、维护 ---- */
var CSR_KITCHEN = [
  { id: 'glass', label: '明厨亮灶玻璃隔断', baseCost: 18000, buildDays: 10, maintPerDay: 20,
    trustPct: 3, guestPct: 1,
    desc: '后厨与大堂之间换成大玻璃，客人坐着就能看见师傅炒菜、备菜，吃得放心。' },
  { id: 'screen', label: '后厨直播屏', baseCost: 12000, buildDays: 7, maintPerDay: 35,
    trustPct: 2, guestPct: 1,
    desc: '大堂墙上挂一块屏，后厨洗菜切配下锅全程看得见，卫生做得好不好一目了然。' },
  { id: 'open', label: '开放式出餐口', baseCost: 22000, buildDays: 12, maintPerDay: 15,
    trustPct: 2, guestPct: 1,
    desc: '出餐口敞开，菜从锅里到托盘的路客人全程看着，热气腾腾也更招人。' }
];
/* ---- 社区共建项目：预算按日折算持续期，预算花完项目结束 ---- */
var CSR_COMMUNITY = [
  { id: 'elder', label: '长者食堂助餐', dailyCost: 300, trustPct: 2, guestPct: 1,
    desc: '每天给社区长者食堂供一批热乎菜，老人家吃得顺口，街坊都看在眼里。' },
  { id: 'sanitation', label: '环卫工人爱心餐', dailyCost: 200, trustPct: 2, guestPct: 0,
    desc: '清晨给扫街的环卫工人留一份热早餐，店门口常有人道谢。' },
  { id: 'activity', label: '社区活动共建', dailyCost: 250, trustPct: 1, guestPct: 2,
    desc: '和社区一起办邻里活动，店里出场地出吃食，附近住户都熟络起来。' }
];
/* 效果封顶：四件事叠起来也不许过头，单一出口 csrStoreEffect 统一封。 */
var CSR_EFFECT_CAP = { trustPct: 10, guestPct: 6 };
var CSR_CERT_FEE = 6000;        /* 绿色门店首次审核费 */
var CSR_CERT_RENEW_FEE = 4000;  /* 到期复审费 */
var CSR_CERT_REVIEW_DAYS = 14;  /* 审核要等的天数 */
var CSR_CERT_VALID_DAYS = 365;  /* 认证有效期 */
var CSR_FUND_CYCLE_DAYS = 30;   /* 关怀基金按月计提与发补助的周期 */
var CSR_FUND_MAX_PER_HEAD = 200;/* 每人每月计提上限 */
var CSR_GRANT_CAP = 60;         /* 补助记录留档上限 */

function _csrState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _csrDay() { var st = _csrState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _csrToday() { var d = _csrPeek(); return Math.max(_csrDay(), (d && _csrNum(d.lastDay) != null) ? d.lastDay : 0); }
function _csrNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _csrClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _csrMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _csrEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _csrStores() {
  var st = _csrState();
  var l = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : [];
  return l.filter(function (s) { return s && typeof s === 'object'; });
}
function _csrStore(storeId) {
  return _csrStores().filter(function (s) { return String(s.id) === String(storeId); })[0] || null;
}
function _csrStoreName(s) { return (s && s.name) ? String(s.name) : '未命名门店'; }
function _csrKitchenDef(id) {
  for (var i = 0; i < CSR_KITCHEN.length; i++) if (CSR_KITCHEN[i].id === id) return CSR_KITCHEN[i];
  return null;
}
function _csrCommunityDef(id) {
  for (var i = 0; i < CSR_COMMUNITY.length; i++) if (CSR_COMMUNITY[i].id === id) return CSR_COMMUNITY[i];
  return null;
}
/* 真实员工：优先员工名册，其次各店记的人数；都读不到返回 null（暂无）。 */
function _csrEmployees() {
  var st = _csrState();
  var list = (st && st.employees && Array.isArray(st.employees.list)) ? st.employees.list : null;
  if (list && list.length) return list.filter(function (e) { return e && typeof e === 'object'; });
  return null;
}
function _csrEmployeeCount() {
  var list = _csrEmployees();
  if (list) return list.length;
  var sum = 0, seen = false;
  _csrStores().forEach(function (s) {
    if (_csrNum(s.staff) != null && s.staff > 0) { sum += Math.round(s.staff); seen = true; }
  });
  return seen ? sum : null;
}
/* 只读现有状态（不落键）；动手时才 _csrEnsure 落键。 */
function _csrPeek() {
  var st = _csrState();
  return (st && st.csr && typeof st.csr === 'object' && !Array.isArray(st.csr)) ? st.csr : null;
}
function _csrFundShape() {
  return { balance: 0, totalIn: 0, totalAccrued: 0, totalOut: 0, monthlyPerHead: 0,
    startedDay: null, nextCycleDay: null, cycles: 0, grants: [], lastNote: '' };
}
function _csrEnsure() {
  var st = _csrState();
  if (!st) return null;
  if (!st.csr || typeof st.csr !== 'object' || Array.isArray(st.csr)) {
    st.csr = { kitchen: {}, fund: _csrFundShape(), community: [], certs: {},
      arrears: 0, lastDay: _csrDay(), seq: 0, log: [] };
  }
  var d = st.csr;
  if (!d.kitchen || typeof d.kitchen !== 'object' || Array.isArray(d.kitchen)) d.kitchen = {};
  if (!d.fund || typeof d.fund !== 'object' || Array.isArray(d.fund)) d.fund = _csrFundShape();
  if (!Array.isArray(d.fund.grants)) d.fund.grants = [];
  if (!Array.isArray(d.community)) d.community = [];
  if (!d.certs || typeof d.certs !== 'object' || Array.isArray(d.certs)) d.certs = {};
  if (_csrNum(d.arrears) == null || d.arrears < 0) d.arrears = 0;
  if (_csrNum(d.lastDay) == null) d.lastDay = _csrDay();
  if (_csrNum(d.seq) == null) d.seq = 0;
  if (!Array.isArray(d.log)) d.log = [];
  return d;
}
function _csrLog(d, text) {
  d.log.push({ day: _csrToday(), text: text });
  if (d.log.length > 60) d.log.splice(0, d.log.length - 60);
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') SIM.say('质量安全中心', '公司善举', text, '经营'); } catch (e) {}
}
function _csrCash() { var st = _csrState(); return st && st.money ? _csrNum(st.money.cash) : null; }
/* 真扣：走公司总账（GAME.mut.money.spend），扣不动返回 false、什么都不改。
 * 这里扣的全是公司的钱，与创始人个人账户严格分开。 */
function _csrSpend(amount, why, bizId, acct) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: acct || 'misc', bizRef: { type: 'csr', id: bizId || '' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _csrBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function _csrCashCheck(amount, what) {
  var cash = _csrCash();
  if (cash == null || cash < amount) {
    return { ok: false, reason: '公司账上现金不够：' + what + '要 ' + _csrMoney(amount) + '，账上只有 ' + _csrMoney(cash) + '。' };
  }
  return null;
}

/* ================= 1) 食品安全透明厨房 ================= */
function csrKitchenCost(store, itemId) {
  var def = _csrKitchenDef(itemId);
  if (!def || !store) return null;
  var area = _csrNum(store.area);
  var mul = area && area > 0 ? _csrClamp(area / 120, 0.7, 1.8) : 1;
  return Math.round(def.baseCost * mul / 100) * 100;
}
function _csrKitchenRec(storeId, itemId) {
  var d = _csrPeek();
  var per = d && d.kitchen ? d.kitchen[String(storeId)] : null;
  return (per && typeof per === 'object' && per[itemId] && typeof per[itemId] === 'object') ? per[itemId] : null;
}
function csrStoreKitchen(storeId) {
  var store = _csrStore(storeId);
  if (!store) return null;
  var day = _csrToday();
  return {
    storeId: store.id, name: _csrStoreName(store),
    items: CSR_KITCHEN.map(function (def) {
      var rec = _csrKitchenRec(store.id, def.id);
      if (!rec) return { itemId: def.id, label: def.label, desc: def.desc, state: 'none',
        cost: csrKitchenCost(store, def.id), buildDays: def.buildDays, maintPerDay: def.maintPerDay,
        trustPct: def.trustPct, guestPct: def.guestPct };
      if (rec.state === 'building') return { itemId: def.id, label: def.label, desc: def.desc, state: 'building',
        cost: rec.cost, startDay: rec.startDay, doneDay: rec.doneDay,
        daysLeft: Math.max(0, rec.doneDay - day), maintPerDay: def.maintPerDay };
      return { itemId: def.id, label: def.label, desc: def.desc, state: 'done',
        cost: rec.cost, builtDay: rec.builtDay, maintPerDay: def.maintPerDay,
        trustPct: def.trustPct, guestPct: def.guestPct };
    })
  };
}
function csrStartKitchen(storeId, itemId) {
  var def = _csrKitchenDef(itemId);
  if (!def) return { ok: false, reason: '没有这样改造。' };
  var store = _csrStore(storeId);
  if (!store) return { ok: false, reason: '没有这家门店。' };
  var rec = _csrKitchenRec(store.id, itemId);
  if (rec && rec.state === 'done') return { ok: false, reason: _csrStoreName(store) + '已经做好' + def.label + '了。' };
  if (rec && rec.state === 'building') return { ok: false, reason: _csrStoreName(store) + '的' + def.label + '正在做，还剩 ' + Math.max(0, rec.doneDay - _csrToday()) + ' 天。' };
  var cost = csrKitchenCost(store, itemId);
  var short = _csrCashCheck(cost, '给' + _csrStoreName(store) + '做' + def.label);
  if (short) return short;
  if (!_csrSpend(cost, _csrStoreName(store) + '做' + def.label + '（公司出钱）', 'kitchen-' + store.id + '-' + itemId, 'capex')) {
    return { ok: false, reason: '这笔钱没付出去，先看看公司账上现金。' };
  }
  var d = _csrEnsure();
  if (!d) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var key = String(store.id);
  if (!d.kitchen[key] || typeof d.kitchen[key] !== 'object') d.kitchen[key] = {};
  var day = _csrToday();
  d.kitchen[key][itemId] = { state: 'building', cost: cost, startDay: day, doneDay: day + def.buildDays, builtDay: null };
  _csrLog(d, _csrStoreName(store) + '开始做' + def.label + '，公司花了 ' + _csrMoney(cost) + '，约 ' + def.buildDays + ' 天做好。');
  _csrBump();
  return { ok: true, storeId: store.id, itemId: itemId, cost: cost, doneDay: day + def.buildDays };
}
/* 整批改造：总价先算清，钱不够整批不动（一分不扣），已做的跳过并报出来。 */
/* v2.66 大事拦截扩围：整批透明厨房、往关怀基金注资、社区共建这类大笔投入满 ¥500,000 是大额投资；退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次整笔拦下、零副作用，
 * 返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再办才放行。没退居二线、没到那条线、
 * 判定口未拼入，一律照旧。 */
function _csrFounderGate(kind, amountYuan, opts, what) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = kind;
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
    }
  }
  if (opts && opts.founderConfirmed) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
    return null;
  }
  var fn = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.fdrBackstageMajorGate === 'function') fn = GAME.sel.fdrBackstageMajorGate;
  } catch (e) {}
  if (!fn && typeof fdr2BackstageMajorGate === 'function') fn = fdr2BackstageMajorGate;
  if (!fn) return null;
  var g = null;
  try { g = fn(_kind, _amt, (opts && opts.probe) ? { probe: true } : undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: _kind,
      amountYuan: _amt,
      reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: _kind, amountYuan: _amt,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan,
      totalYuan: g.totalYuan,
      reason: (g.reason || '这件大事须你亲手拍板') +
        '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
  }
  return null;
}
function csrStartKitchenBatch(itemId, storeIds, opts) {
  var def = _csrKitchenDef(itemId);
  if (!def) return { ok: false, reason: '没有这样改造。' };
  var stores = _csrStores();
  if (Array.isArray(storeIds) && storeIds.length) {
    var want = {};
    storeIds.forEach(function (id) { want[String(id)] = 1; });
    stores = stores.filter(function (s) { return want[String(s.id)]; });
  }
  var todo = [], skipped = [];
  stores.forEach(function (s) {
    var rec = _csrKitchenRec(s.id, itemId);
    if (rec) skipped.push({ storeId: s.id, name: _csrStoreName(s), why: rec.state === 'done' ? '已经做好了' : '正在做' });
    else todo.push({ store: s, cost: csrKitchenCost(s, itemId) });
  });
  if (!todo.length) return { ok: false, reason: '没有需要做' + def.label + '的店了。', skipped: skipped };
  var total = todo.reduce(function (n, t) { return n + t.cost; }, 0);
  var short = _csrCashCheck(total, todo.length + ' 家店一起做' + def.label);
  if (short) { short.total = total; short.skipped = skipped; return short; }
  var _fgBatch = _csrFounderGate('invest', total, opts, '这批透明厨房改造');
  if (_fgBatch) { _fgBatch.total = total; _fgBatch.skipped = skipped; return _fgBatch; }
  if (!_csrSpend(total, todo.length + ' 家店一起做' + def.label + '（公司出钱）', 'kitchen-batch-' + itemId, 'capex')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '这笔钱没付出去，先看看公司账上现金。', total: total, skipped: skipped };
  }
  var d = _csrEnsure();
  var day = _csrToday();
  todo.forEach(function (t) {
    var key = String(t.store.id);
    if (!d.kitchen[key] || typeof d.kitchen[key] !== 'object') d.kitchen[key] = {};
    d.kitchen[key][itemId] = { state: 'building', cost: t.cost, startDay: day, doneDay: day + def.buildDays, builtDay: null };
  });
  _csrLog(d, todo.length + ' 家店一起开始做' + def.label + '，公司共花 ' + _csrMoney(total) + '，约 ' + def.buildDays + ' 天做好。');
  _csrBump();
  return { ok: true, itemId: itemId, count: todo.length, total: total, doneDay: day + def.buildDays,
    storeIds: todo.map(function (t) { return t.store.id; }), skipped: skipped };
}

/* ================= 2) 员工关怀基金 ================= */
function csrFund() {
  var d = _csrPeek();
  var f = (d && d.fund && typeof d.fund === 'object') ? d.fund : _csrFundShape();
  var emp = _csrEmployeeCount();
  return {
    started: !!(d && f.startedDay != null),
    balance: Math.round(f.balance || 0),
    totalIn: Math.round(f.totalIn || 0),
    totalAccrued: Math.round(f.totalAccrued || 0),
    totalOut: Math.round(f.totalOut || 0),
    monthlyPerHead: Math.round(f.monthlyPerHead || 0),
    employeeCount: emp,
    monthlyAccrual: (emp != null) ? Math.round((f.monthlyPerHead || 0) * emp) : null,
    startedDay: f.startedDay != null ? f.startedDay : null,
    nextCycleDay: f.nextCycleDay != null ? f.nextCycleDay : null,
    cycles: Math.round(f.cycles || 0),
    grants: Array.isArray(f.grants) ? f.grants.slice() : [],
    lastNote: f.lastNote || ''
  };
}
function _csrFundStart(d) {
  var f = d.fund;
  if (f.startedDay == null) {
    f.startedDay = _csrToday();
    f.nextCycleDay = f.startedDay + CSR_FUND_CYCLE_DAYS;
  }
}
/* 公司注资：真扣公司现金进基金。 */
function csrFundInject(amount, opts) {
  amount = Math.round(+amount || 0);
  if (!(amount > 0)) return { ok: false, reason: '要注资多少，先写清楚。' };
  var short = _csrCashCheck(amount, '往员工关怀基金注资');
  if (short) return short;
  var _fgFund = _csrFounderGate('invest', amount, opts, '往员工关怀基金注这笔钱');
  if (_fgFund) return _fgFund;
  if (!_csrSpend(amount, '公司往员工关怀基金注资', 'fund-inject', 'misc')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '这笔钱没付出去，先看看公司账上现金。' };
  }
  var d = _csrEnsure();
  _csrFundStart(d);
  d.fund.balance = Math.round(d.fund.balance || 0) + amount;
  d.fund.totalIn = Math.round(d.fund.totalIn || 0) + amount;
  _csrLog(d, '公司往员工关怀基金注资 ' + _csrMoney(amount) + '，基金里现有 ' + _csrMoney(d.fund.balance) + '。');
  _csrBump();
  return { ok: true, amount: amount, balance: d.fund.balance, nextCycleDay: d.fund.nextCycleDay };
}
/* 按月计提：每人每月多少，公司每月真扣进基金；定 0 即停提。 */
function csrFundSetMonthly(perHead) {
  perHead = Math.round(+perHead || 0);
  if (perHead < 0 || perHead > CSR_FUND_MAX_PER_HEAD) {
    return { ok: false, reason: '每人每月计提要在 ¥0 到 ' + _csrMoney(CSR_FUND_MAX_PER_HEAD) + ' 之间。' };
  }
  var d = _csrEnsure();
  if (!d) return { ok: false, reason: '眼下记不下，稍后再试。' };
  _csrFundStart(d);
  d.fund.monthlyPerHead = perHead;
  var emp = _csrEmployeeCount();
  _csrLog(d, perHead > 0
    ? '员工关怀基金改为每人每月计提 ' + _csrMoney(perHead) +
      (emp != null ? '，按眼下 ' + emp + ' 名员工，每月公司出 ' + _csrMoney(perHead * emp) + '。' : '（员工人数暂无，计提金额到时按名册算）。')
    : '员工关怀基金停了每月计提，基金里的钱照常发补助。');
  _csrBump();
  return { ok: true, monthlyPerHead: perHead, employeeCount: emp,
    monthlyAccrual: emp != null ? perHead * emp : null, nextCycleDay: d.fund.nextCycleDay };
}
/* 每月补助演算（确定性）：人数越多，家里出大事的员工越多。
 * 每 50 名员工约 1 例、每月至多 6 例；每例应发 ¥10,000 起，
 * 随月份与次序在 ¥10,000 / ¥15,000 / ¥20,000 间轮换；
 * 受助员工从真实名册里按日与次序定人，同一天重算结果不变。 */
function _csrGrantCases(cycleIndex) {
  var emp = _csrEmployeeCount();
  if (emp == null || emp <= 0) return { employeeCount: emp, cases: [] };
  var n = Math.min(6, Math.floor(emp / 50));
  var list = _csrEmployees();
  var cases = [];
  for (var i = 0; i < n; i++) {
    var who = null;
    if (list && list.length) {
      var e = list[(cycleIndex * 13 + i * 29) % list.length];
      who = (e && e.name) ? String(e.name) : null;
    }
    cases.push({ name: who, due: 10000 + ((cycleIndex + i) % 3) * 5000,
      kind: i % 2 === 0 ? '大病补助' : '困难补助' });
  }
  return { employeeCount: emp, cases: cases };
}

/* ================= 3) 社区共建 ================= */
function csrCommunityActive(storeId) {
  var d = _csrPeek();
  var day = _csrToday();
  var list = (d && Array.isArray(d.community)) ? d.community : [];
  return list.filter(function (p) {
    return p && p.state === 'active' && p.endDay > day &&
      (storeId == null || String(p.storeId) === String(storeId));
  }).map(function (p) {
    var def = _csrCommunityDef(p.projectId);
    return { id: p.id, storeId: p.storeId, projectId: p.projectId,
      label: def ? def.label : p.projectId, budget: p.budget,
      startDay: p.startDay, endDay: p.endDay, daysLeft: Math.max(0, p.endDay - day) };
  });
}
function csrStartCommunity(storeId, projectId, budget, opts) {
  var def = _csrCommunityDef(projectId);
  if (!def) return { ok: false, reason: '没有这个社区项目。' };
  var store = _csrStore(storeId);
  if (!store) return { ok: false, reason: '没有这家门店。' };
  budget = Math.round(+budget || 0);
  if (budget < def.dailyCost * 10) {
    return { ok: false, reason: def.label + '至少要备 ' + _csrMoney(def.dailyCost * 10) + '，才够做十天。' };
  }
  var dup = csrCommunityActive(store.id).filter(function (p) { return p.projectId === projectId; })[0];
  if (dup) return { ok: false, reason: _csrStoreName(store) + '的' + def.label + '还在做，还剩 ' + dup.daysLeft + ' 天，做完再续。' };
  var short = _csrCashCheck(budget, '给' + _csrStoreName(store) + '做' + def.label);
  if (short) return short;
  var _fgComm = _csrFounderGate('invest', budget, opts, '这笔社区共建的钱');
  if (_fgComm) return _fgComm;
  if (!_csrSpend(budget, _csrStoreName(store) + '社区共建：' + def.label + '（公司出钱）',
      'community-' + store.id + '-' + projectId, 'misc')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '这笔钱没付出去，先看看公司账上现金。' };
  }
  var d = _csrEnsure();
  d.seq += 1;
  var day = _csrToday();
  var days = Math.floor(budget / def.dailyCost);
  var rec = { id: 'community-' + d.seq, storeId: store.id, projectId: projectId,
    budget: budget, startDay: day, endDay: day + days, state: 'active' };
  d.community.push(rec);
  _csrLog(d, _csrStoreName(store) + '和所在社区一起做' + def.label + '，公司备了 ' +
    _csrMoney(budget) + '，能做约 ' + days + ' 天。');
  _csrBump();
  return { ok: true, id: rec.id, storeId: store.id, projectId: projectId,
    budget: budget, days: days, endDay: rec.endDay };
}

/* ================= 4) 绿色门店认证 ================= */
/* 评级依据：只读读得到的数据，读不到标暂无、分数只算读得到的部分。 */
function csrCertCriteria(storeId) {
  var store = _csrStore(storeId);
  if (!store) return null;
  var st = _csrState();
  var parts = [];
  var health = _csrNum(store.health);
  parts.push({ key: 'health', label: '门店健康', weight: 25,
    score: health != null ? Math.round(_csrClamp(health, 0, 100)) : null,
    text: health != null ? '门店健康 ' + Math.round(health) + ' 分' : '门店健康暂无记录' });
  var rating = _csrNum(store.rating);
  parts.push({ key: 'rating', label: '客人评分', weight: 20,
    score: rating != null ? Math.round(_csrClamp(rating / 5 * 100, 0, 100)) : null,
    text: rating != null ? '客人评分 ' + rating + ' 分（满分 5 分）' : '客人评分暂无记录' });
  var kitchenDone = CSR_KITCHEN.filter(function (def) {
    var rec = _csrKitchenRec(store.id, def.id);
    return rec && rec.state === 'done';
  }).length;
  parts.push({ key: 'kitchen', label: '透明厨房', weight: 15,
    score: Math.round(kitchenDone / CSR_KITCHEN.length * 100),
    text: kitchenDone ? '透明厨房做好了 ' + kitchenDone + ' 样' : '透明厨房还没做' });
  var digital = (st && st.digital && typeof st.digital === 'object') ? st.digital : null;
  var equipDone = null;
  if (digital && digital.equip && typeof digital.equip === 'object') {
    var per = digital.equip[String(store.id)];
    equipDone = per ? Object.keys(per).filter(function (k) { return per[k] && per[k].state === 'done'; }).length : 0;
  }
  parts.push({ key: 'energy', label: '节能设备', weight: 15,
    score: equipDone != null ? Math.round(_csrClamp(equipDone / 3, 0, 1) * 100) : null,
    text: equipDone == null ? '节能设备暂无记录' : equipDone ? '新设备装好了 ' + equipDone + ' 样' : '新设备还没装' });
  var foodStar = _csrNum(store.foodStar) != null ? store.foodStar : _csrNum(store.safetyStar);
  parts.push({ key: 'foodStar', label: '食安星级', weight: 15,
    score: foodStar != null ? Math.round(_csrClamp(foodStar / 5 * 100, 0, 100)) : null,
    text: foodStar != null ? '食安 ' + foodStar + ' 星' : '食安星级暂无记录' });
  var waste = _csrNum(store.wastePct) != null ? store.wastePct : _csrNum(store.wasteRate);
  parts.push({ key: 'waste', label: '食材浪费', weight: 10,
    score: waste != null ? Math.round(_csrClamp(100 - waste * 8, 0, 100)) : null,
    text: waste != null ? '食材浪费约 ' + waste + '%' : '食材浪费暂无记录' });
  var wSum = 0, sSum = 0;
  parts.forEach(function (p) { if (p.score != null) { wSum += p.weight; sSum += p.score * p.weight; } });
  var score = wSum ? Math.round(sSum / wSum) : null;
  var stars = score == null ? null : score >= 85 ? 5 : score >= 75 ? 4 : score >= 60 ? 3 : 0;
  return { storeId: store.id, parts: parts, score: score, stars: stars,
    partial: parts.some(function (p) { return p.score == null; }) };
}
function _csrCertRec(storeId) {
  var d = _csrPeek();
  var rec = d && d.certs ? d.certs[String(storeId)] : null;
  return (rec && typeof rec === 'object') ? rec : null;
}
function csrStoreCert(storeId) {
  var store = _csrStore(storeId);
  if (!store) return null;
  var rec = _csrCertRec(store.id);
  var day = _csrToday();
  var criteria = csrCertCriteria(store.id);
  if (!rec) return { storeId: store.id, name: _csrStoreName(store), state: 'none',
    fee: CSR_CERT_FEE, reviewDays: CSR_CERT_REVIEW_DAYS, criteria: criteria };
  if (rec.state === 'reviewing') return { storeId: store.id, name: _csrStoreName(store), state: 'reviewing',
    fee: rec.fee, applyDay: rec.applyDay, doneDay: rec.doneDay,
    daysLeft: Math.max(0, rec.doneDay - day), criteria: criteria };
  if (rec.state === 'certified' && rec.expireDay > day) {
    return { storeId: store.id, name: _csrStoreName(store), state: 'certified',
      stars: rec.stars, score: rec.score, certifiedDay: rec.certifiedDay, expireDay: rec.expireDay,
      daysLeft: rec.expireDay - day, renewFee: CSR_CERT_RENEW_FEE,
      canRenew: rec.expireDay - day <= 30, criteria: rec.criteria || criteria };
  }
  return { storeId: store.id, name: _csrStoreName(store),
    state: (rec.state === 'certified' || rec.state === 'expired') ? 'expired' : 'failed',
    stars: rec.stars || 0, score: rec.score, expireDay: rec.expireDay || null,
    fee: (rec.state === 'certified' || rec.state === 'expired') ? CSR_CERT_RENEW_FEE : CSR_CERT_FEE,
    reviewDays: CSR_CERT_REVIEW_DAYS, criteria: rec.criteria || criteria };
}
function csrApplyCert(storeId) {
  var store = _csrStore(storeId);
  if (!store) return { ok: false, reason: '没有这家门店。' };
  var cur = csrStoreCert(store.id);
  if (cur.state === 'reviewing') {
    return { ok: false, reason: _csrStoreName(store) + '的绿色门店认证正在审核，还剩 ' + cur.daysLeft + ' 天出结果。' };
  }
  if (cur.state === 'certified' && !cur.canRenew) {
    return { ok: false, reason: _csrStoreName(store) + '已经是绿色' + cur.stars + '星门店，还剩 ' + cur.daysLeft + ' 天到期，到期前一个月再复审。' };
  }
  var renew = cur.state === 'expired' || (cur.state === 'certified' && cur.canRenew);
  var fee = renew ? CSR_CERT_RENEW_FEE : CSR_CERT_FEE;
  var short = _csrCashCheck(fee, (renew ? '复审' : '申请') + _csrStoreName(store) + '的绿色门店认证');
  if (short) return short;
  if (!_csrSpend(fee, _csrStoreName(store) + '绿色门店认证' + (renew ? '复审' : '审核') + '费（公司出钱）',
      'cert-' + store.id, 'misc')) {
    return { ok: false, reason: '这笔钱没付出去，先看看公司账上现金。' };
  }
  var d = _csrEnsure();
  var day = _csrToday();
  d.certs[String(store.id)] = { state: 'reviewing', fee: fee, renew: renew,
    applyDay: day, doneDay: day + CSR_CERT_REVIEW_DAYS,
    stars: cur.stars || 0, score: cur.score != null ? cur.score : null,
    certifiedDay: cur.certifiedDay || null, expireDay: cur.expireDay || null, criteria: null };
  _csrLog(d, _csrStoreName(store) + (renew ? '申请绿色门店认证复审' : '申请绿色门店认证') +
    '，公司付了审核费 ' + _csrMoney(fee) + '，约 ' + CSR_CERT_REVIEW_DAYS + ' 天出结果。');
  _csrBump();
  return { ok: true, storeId: store.id, fee: fee, renew: renew, doneDay: day + CSR_CERT_REVIEW_DAYS };
}

/* ================= 效果单一出口 =================
 * 经营结算只读这里：透明厨房 + 社区共建 + 绿色门店挂牌，
 * 统一封顶；欠维护费期间全为 0。本文件不另行补现金，
 * 好处只在这里算一次。 */
function csrStoreEffect(storeId) {
  var out = { storeId: storeId, trustPct: 0, guestPct: 0, active: [], suspended: false };
  var d = _csrPeek();
  if (!d) return out;
  if (d.arrears > 0) { out.suspended = true; return out; }
  CSR_KITCHEN.forEach(function (def) {
    var rec = _csrKitchenRec(storeId, def.id);
    if (rec && rec.state === 'done') {
      out.trustPct += def.trustPct;
      out.guestPct += def.guestPct;
      out.active.push('kitchen-' + def.id);
    }
  });
  csrCommunityActive(storeId).forEach(function (p) {
    var def = _csrCommunityDef(p.projectId);
    if (def) {
      out.trustPct += def.trustPct;
      out.guestPct += def.guestPct;
      out.active.push('community-' + def.id);
    }
  });
  var cert = csrStoreCert(storeId);
  if (cert && cert.state === 'certified') {
    out.guestPct += cert.stars >= 5 ? 3 : cert.stars === 4 ? 2 : 1;
    out.trustPct += cert.stars >= 4 ? 1 : 0;
    out.active.push('green-' + cert.stars);
  }
  out.trustPct = Math.min(out.trustPct, CSR_EFFECT_CAP.trustPct);
  out.guestPct = Math.min(out.guestPct, CSR_EFFECT_CAP.guestPct);
  return out;
}

/* ================= 总览 / 欠费 / 日界推进 ================= */
function csrOverview() {
  var d = _csrPeek();
  var stores = _csrStores();
  var built = 0, building = 0, maintPerDay = 0, certified = 0;
  stores.forEach(function (s) {
    var info = csrStoreKitchen(s.id);
    if (info) info.items.forEach(function (it) {
      if (it.state === 'done') { built++; maintPerDay += it.maintPerDay; }
      else if (it.state === 'building') building++;
    });
    var cert = csrStoreCert(s.id);
    if (cert && cert.state === 'certified') certified++;
  });
  return {
    started: !!d, storeCount: stores.length,
    kitchenBuilt: built, kitchenBuilding: building, maintPerDay: maintPerDay,
    fund: csrFund(),
    communityActive: csrCommunityActive(null).length,
    certifiedStores: certified,
    arrears: d ? Math.round(d.arrears || 0) : 0,
    suspended: !!(d && d.arrears > 0)
  };
}
function csrPayArrears() {
  var d = _csrPeek();
  if (!d || !(d.arrears > 0)) return { ok: false, reason: '没有欠着的维护费。' };
  var cash = _csrCash();
  var pay = Math.min(Math.round(d.arrears), Math.max(0, Math.floor(cash || 0)));
  if (pay <= 0) return { ok: false, reason: '公司账上没钱补交，先回款再说。' };
  if (!_csrSpend(pay, '补交透明厨房维护欠费（公司出钱）', 'arrears', 'misc')) {
    return { ok: false, reason: '这笔钱没付出去，先看看公司账上现金。' };
  }
  d.arrears = Math.round(d.arrears) - pay;
  _csrLog(d, '公司补交了 ' + _csrMoney(pay) + ' 维护欠费' +
    (d.arrears > 0 ? '，还欠 ' + _csrMoney(d.arrears) + '。' : '，欠费清了，透明厨房重新出力。'));
  _csrBump();
  return { ok: true, paid: pay, arrears: d.arrears };
}
/* 日界推进（集成组在日界挂载）：透明厨房完工、维护费按日真扣、
 * 关怀基金每月计提与发补助、社区项目到期、绿色认证出结果与到期。
 * 幂等：同一天重复调不重复扣；跨多天一次补齐。没落键（玩家从没
 * 动过）直接返回，开局零变化。维护费付不齐记欠费，欠费期间
 * csrStoreEffect 全为 0；计提付不齐能提多少提多少并明示。 */
function csrV250Tick(day) {
  var d = _csrPeek();
  if (!d) return { changed: false, reason: 'not-started' };
  day = (_csrNum(day) != null) ? Math.round(day) : _csrDay();
  var last = (_csrNum(d.lastDay) != null) ? Math.round(d.lastDay) : day;
  if (day <= last) return { changed: false, reason: 'already' };
  var events = [];
  /* 透明厨房完工 */
  Object.keys(d.kitchen || {}).forEach(function (storeKey) {
    var per = d.kitchen[storeKey] || {};
    Object.keys(per).forEach(function (itemId) {
      var rec = per[itemId];
      var def = _csrKitchenDef(itemId);
      if (rec && rec.state === 'building' && rec.doneDay <= day) {
        rec.state = 'done'; rec.builtDay = rec.doneDay;
        var store = _csrStore(storeKey);
        events.push((store ? _csrStoreName(store) : '一家门店') + '的' + (def ? def.label : '透明厨房') + '做好了，客人看得见后厨了。');
      }
    });
  });
  /* 维护费：只算 (last, day] 这段日子里已经做好的 */
  var due = 0;
  Object.keys(d.kitchen || {}).forEach(function (storeKey) {
    var per = d.kitchen[storeKey] || {};
    Object.keys(per).forEach(function (itemId) {
      var rec = per[itemId];
      var def = _csrKitchenDef(itemId);
      if (!rec || !def || rec.state !== 'done' || _csrNum(rec.builtDay) == null) return;
      due += def.maintPerDay * Math.max(0, day - Math.max(last, rec.builtDay));
    });
  });
  due = Math.round(due);
  var paid = 0;
  if (due > 0) {
    var cash = _csrCash();
    paid = Math.min(due, Math.max(0, Math.floor(cash || 0)));
    if (paid > 0 && !_csrSpend(paid, '透明厨房维护（公司出钱）', 'daily', 'misc')) paid = 0;
    if (paid < due) {
      d.arrears = Math.round(d.arrears || 0) + (due - paid);
      events.push('透明厨房维护费没付齐，欠下 ' + _csrMoney(due - paid) + '，欠费期间客人看不见的好处先停一停，补交再说。');
    }
  }
  /* 关怀基金：每月先计提（公司真扣进基金），再发补助（从基金余额出） */
  var f = d.fund;
  var fundPaid = 0, fundDue = 0;
  if (f && f.startedDay != null && _csrNum(f.nextCycleDay) != null) {
    /* v3.29 B 组：补跑窗封顶 370 天，毒档 nextCycleDay 一万天前
     * 不再逐月计提几百期；跳过期数保持原周期相位。 */
    if (f.nextCycleDay < day - 370) {
      f.nextCycleDay += Math.ceil((day - 370 - f.nextCycleDay) / CSR_FUND_CYCLE_DAYS) * CSR_FUND_CYCLE_DAYS;
    }
    while (f.nextCycleDay <= day) {
      f.cycles = Math.round(f.cycles || 0) + 1;
      var emp = _csrEmployeeCount();
      var accrualDue = (emp != null && f.monthlyPerHead > 0) ? Math.round(f.monthlyPerHead * emp) : 0;
      if (accrualDue > 0) {
        var cashNow = _csrCash();
        var accrualPaid = Math.min(accrualDue, Math.max(0, Math.floor(cashNow || 0)));
        if (accrualPaid > 0 && !_csrSpend(accrualPaid, '员工关怀基金每月计提（公司出钱）', 'fund-accrual', 'misc')) accrualPaid = 0;
        f.balance = Math.round(f.balance || 0) + accrualPaid;
        f.totalAccrued = Math.round(f.totalAccrued || 0) + accrualPaid;
        events.push(accrualPaid < accrualDue
          ? '这个月关怀基金应计提 ' + _csrMoney(accrualDue) + '，公司账上只够提 ' + _csrMoney(accrualPaid) + '，剩下的先欠着。'
          : '公司这个月往员工关怀基金计提了 ' + _csrMoney(accrualPaid) +
            '（' + emp + ' 名员工，每人 ' + _csrMoney(f.monthlyPerHead) + '）。');
      }
      var plan = _csrGrantCases(f.cycles);
      if (plan.cases.length) {
        var totalDue = plan.cases.reduce(function (n, c) { return n + c.due; }, 0);
        var balance = Math.round(f.balance || 0);
        var ratio = totalDue > 0 ? Math.min(1, balance / totalDue) : 1;
        var totalPaid = 0;
        plan.cases.forEach(function (c) {
          var grantPaid = Math.floor(c.due * ratio);
          totalPaid += grantPaid;
          f.grants.unshift({ day: f.nextCycleDay, cycle: f.cycles, name: c.name,
            kind: c.kind, due: c.due, paid: grantPaid, discounted: grantPaid < c.due });
        });
        if (f.grants.length > CSR_GRANT_CAP) f.grants.length = CSR_GRANT_CAP;
        f.balance = balance - totalPaid;
        f.totalOut = Math.round(f.totalOut || 0) + totalPaid;
        fundDue += totalDue; fundPaid += totalPaid;
        var names = plan.cases.map(function (c) { return c.name || '一位员工'; }).join('、');
        f.lastNote = ratio < 1
          ? '基金里钱不够，这个月 ' + plan.cases.length + ' 例补助（' + names + '）应发 ' +
            _csrMoney(totalDue) + '，只够发 ' + _csrMoney(totalPaid) + '，每例都打了折。公司再注资，下个月就能发足。'
          : '这个月给 ' + names + ' 发了补助，共 ' + _csrMoney(totalPaid) + '，基金里还剩 ' + _csrMoney(f.balance) + '。';
        events.push(f.lastNote);
      } else {
        f.lastNote = emp == null
          ? '员工名册暂无，这个月关怀基金没有发补助。'
          : '这个月没有员工需要大病或困难补助，基金里还剩 ' + _csrMoney(Math.round(f.balance || 0)) + '。';
        events.push(f.lastNote);
      }
      f.nextCycleDay += CSR_FUND_CYCLE_DAYS;
    }
  }
  /* 社区项目到期 */
  (d.community || []).forEach(function (p) {
    if (p && p.state === 'active' && p.endDay <= day) {
      p.state = 'done';
      var store = _csrStore(p.storeId);
      var def = _csrCommunityDef(p.projectId);
      events.push((store ? _csrStoreName(store) : '一家门店') + '的' + (def ? def.label : '社区项目') +
        '做完了，备的 ' + _csrMoney(p.budget) + ' 花到了实处。');
    }
  });
  /* 绿色认证出结果 / 到期 */
  Object.keys(d.certs || {}).forEach(function (storeKey) {
    var rec = d.certs[storeKey];
    if (!rec || typeof rec !== 'object') return;
    var store = _csrStore(storeKey);
    var name = store ? _csrStoreName(store) : '一家门店';
    if (rec.state === 'reviewing' && rec.doneDay <= day) {
      var crit = csrCertCriteria(storeKey);
      rec.criteria = crit;
      rec.score = crit ? crit.score : null;
      if (crit && crit.stars >= 3) {
        rec.state = 'certified';
        rec.stars = crit.stars;
        rec.certifiedDay = rec.doneDay;
        rec.expireDay = rec.doneDay + CSR_CERT_VALID_DAYS;
        events.push(name + '通过绿色门店认证，挂牌绿色' + crit.stars + '星（' + crit.score +
          ' 分），一年内有效' + (crit.partial ? '；有几项暂无记录，分数只算了查得到的部分' : '') + '。');
      } else {
        rec.state = 'failed';
        rec.stars = 0;
        rec.expireDay = null;
        events.push(name + '这次没通过绿色门店认证' +
          (crit && crit.score != null ? '（' + crit.score + ' 分，要 60 分才挂牌）' : '（查得到的数据太少）') +
          '，把短板补一补再申请。');
      }
    } else if (rec.state === 'certified' && rec.expireDay != null && rec.expireDay <= day) {
      events.push(name + '的绿色' + rec.stars + '星门店认证到期了，牌子先摘下，复审通过再挂。');
      rec.state = 'expired';
    }
  });
  d.lastDay = day;
  events.forEach(function (t) { _csrLog(d, t); });
  _csrBump();
  return { changed: true, day: day, days: day - last, due: due, paid: paid,
    arrears: Math.round(d.arrears || 0), fundDue: fundDue, fundPaid: fundPaid,
    fundBalance: d.fund ? Math.round(d.fund.balance || 0) : 0, events: events };
}
/* 读档后自愈：残缺字段清掉/补齐，合法记录原样保留；没这个键什么都不做。 */
function csrRestore() {
  var st = _csrState();
  if (!st || !st.csr) return false;
  if (typeof st.csr !== 'object' || Array.isArray(st.csr)) { delete st.csr; return true; }
  var d = st.csr;
  var storeIds = {};
  _csrStores().forEach(function (s) { storeIds[String(s.id)] = 1; });
  if (!d.kitchen || typeof d.kitchen !== 'object' || Array.isArray(d.kitchen)) d.kitchen = {};
  Object.keys(d.kitchen).forEach(function (storeKey) {
    if (!storeIds[storeKey] || !d.kitchen[storeKey] || typeof d.kitchen[storeKey] !== 'object') { delete d.kitchen[storeKey]; return; }
    Object.keys(d.kitchen[storeKey]).forEach(function (itemId) {
      var rec = d.kitchen[storeKey][itemId];
      if (!_csrKitchenDef(itemId) || !rec || typeof rec !== 'object' ||
          (rec.state !== 'building' && rec.state !== 'done') || !(_csrNum(rec.cost) > 0)) {
        delete d.kitchen[storeKey][itemId]; return;
      }
      if (rec.state === 'building' && _csrNum(rec.doneDay) == null) delete d.kitchen[storeKey][itemId];
      if (rec.state === 'done' && _csrNum(rec.builtDay) == null) rec.builtDay = _csrDay();
    });
    if (!Object.keys(d.kitchen[storeKey]).length) delete d.kitchen[storeKey];
  });
  if (!d.fund || typeof d.fund !== 'object' || Array.isArray(d.fund)) d.fund = _csrFundShape();
  var f = d.fund;
  ['balance', 'totalIn', 'totalAccrued', 'totalOut', 'monthlyPerHead', 'cycles'].forEach(function (k) {
    if (_csrNum(f[k]) == null || f[k] < 0) f[k] = 0;
  });
  f.monthlyPerHead = Math.min(f.monthlyPerHead, CSR_FUND_MAX_PER_HEAD);
  if (_csrNum(f.startedDay) == null) { f.startedDay = null; f.nextCycleDay = null; }
  else if (_csrNum(f.nextCycleDay) == null) f.nextCycleDay = f.startedDay + CSR_FUND_CYCLE_DAYS;
  if (!Array.isArray(f.grants)) f.grants = [];
  f.grants = f.grants.filter(function (g) {
    return g && typeof g === 'object' && _csrNum(g.due) != null && _csrNum(g.paid) != null;
  }).slice(0, CSR_GRANT_CAP);
  if (typeof f.lastNote !== 'string') f.lastNote = '';
  if (!Array.isArray(d.community)) d.community = [];
  d.community = d.community.filter(function (p) {
    return p && typeof p === 'object' && storeIds[String(p.storeId)] &&
      _csrCommunityDef(p.projectId) && _csrNum(p.budget) > 0 && _csrNum(p.endDay) != null;
  });
  d.community.forEach(function (p) { if (p.state !== 'active' && p.state !== 'done') p.state = 'done'; });
  if (!d.certs || typeof d.certs !== 'object' || Array.isArray(d.certs)) d.certs = {};
  Object.keys(d.certs).forEach(function (storeKey) {
    var rec = d.certs[storeKey];
    if (!storeIds[storeKey] || !rec || typeof rec !== 'object' ||
        ['reviewing', 'certified', 'failed', 'expired'].indexOf(rec.state) < 0) {
      delete d.certs[storeKey]; return;
    }
    if (rec.state === 'reviewing' && _csrNum(rec.doneDay) == null) delete d.certs[storeKey];
    if (rec.state === 'certified' && (_csrNum(rec.expireDay) == null || !(rec.stars >= 3))) delete d.certs[storeKey];
  });
  if (_csrNum(d.arrears) == null || d.arrears < 0) d.arrears = 0;
  if (_csrNum(d.lastDay) == null) d.lastDay = _csrDay();
  if (_csrNum(d.seq) == null) d.seq = d.community.length;
  if (!Array.isArray(d.log)) d.log = [];
  return true;
}

/* ================= 界面（集成组挂载：按钮 data-csr-* 由宿主页面接线） =================
 * v2.51 体验打磨：68 家店不再一口气全列——默认只渲染前 8 家的逐店
 * 卡片，其余点「展开全部」才渲染（省下大半字符串与逐店现算），展开
 * 状态记在本文件变量里，宿主重渲染本卡片后不丢；展开按钮自带
 * onclick，不用宿主新接线。折叠区里的逐店按钮由 _csrBindCard 按
 * 宿主同一口径接线（办不成把原因写进 #csrMsg）。
 * v2.52 遗留收尾：展开/收起与展开后办成的事改走 csrRefreshPanels
 * 整页同步（守卫调宿主 renderMod，找不到才只换本卡），同页其他
 * 面板当场跟上；展开状态不丢、入口由宿主重接、按钮只接一次防
 * 重复扣费。 */
var CSR_STORE_PAGE = 8;         /* 逐店卡片默认先显几家 */
var _csrStoresExpanded = false; /* 展开状态只记在当次打开期间，不进存档 */
function _csrStoreCardHTML(s) {
  var info = csrStoreKitchen(s.id);
  var eff = csrStoreEffect(s.id);
  var effText = eff.active.length
    ? '眼下这家店：客人更放心约 ' + eff.trustPct + '%、更愿意来约 ' + eff.guestPct + '%。'
    : (eff.suspended ? '欠费期间，这家店的好处先停一停。' : '这家店还没有做过这些事。');
  var cert = csrStoreCert(s.id);
  var certText = cert.state === 'certified'
    ? '绿色' + cert.stars + '星门店，还剩 ' + cert.daysLeft + ' 天到期' +
      (cert.canRenew ? '，可以复审了' : '') + '。'
    : cert.state === 'reviewing' ? '绿色门店认证正在审核，还剩 ' + cert.daysLeft + ' 天出结果。'
    : cert.state === 'expired' ? '绿色门店认证到期了，复审通过再挂牌。'
    : cert.state === 'failed' ? '上次绿色门店认证没通过，补好短板再申请。'
    : '还没申请绿色门店认证。';
  var critText = (cert.criteria && cert.criteria.parts ? cert.criteria.parts : []).map(function (p) {
    return p.text;
  }).join('；');
  var community = csrCommunityActive(s.id);
  return '<div style="border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:10px 12px;margin-top:8px">' +
    '<div style="font-weight:900">' + _csrEsc(_csrStoreName(s)) +
    (s.city ? ' <small style="color:var(--mut)">' + _csrEsc(s.city) + '</small>' : '') + '</div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6">' + _csrEsc(effText) + '</div>' +
    info.items.map(function (it) {
      var right = it.state === 'done'
        ? '已做好 · 每天维护 ' + _csrMoney(it.maintPerDay)
        : it.state === 'building'
          ? '正在做，还剩 ' + it.daysLeft + ' 天'
          : '<button class="actBtn" style="min-height:44px" data-csr-kitchen="' + _csrEsc(s.id) + ':' + it.itemId + '">做' +
            _csrEsc(it.label) + ' ' + _csrMoney(it.cost) + ' · ' + it.buildDays + ' 天做好</button>';
      return '<div class="kvR"><span><b>' + _csrEsc(it.label) + '</b> <small style="color:var(--mut)">' +
        _csrEsc(it.desc) + '</small></span><span>' + right + '</span></div>';
    }).join('') +
    '<div class="kvR"><span><b>绿色门店</b> <small style="color:var(--mut)">' + _csrEsc(certText) +
    (critText ? '眼下情形：' + _csrEsc(critText) + '。' : '') + '</small></span><span>' +
    (cert.state === 'reviewing' ? '等结果'
      : cert.state === 'certified' && !cert.canRenew ? '已挂牌'
      : '<button class="actBtn" style="min-height:44px" data-csr-cert="' + _csrEsc(s.id) + '">' +
        (cert.state === 'expired' || cert.canRenew ? '复审绿色门店 ' + _csrMoney(CSR_CERT_RENEW_FEE)
          : '申请绿色门店认证 ' + _csrMoney(CSR_CERT_FEE)) + ' · ' + CSR_CERT_REVIEW_DAYS + ' 天出结果</button>') +
    '</span></div>' +
    CSR_COMMUNITY.map(function (def) {
      var active = community.filter(function (p) { return p.projectId === def.id; })[0];
      var right = active
        ? '正在做，还剩 ' + active.daysLeft + ' 天（备了 ' + _csrMoney(active.budget) + '）'
        : '<button class="actBtn" style="min-height:44px" data-csr-community="' + _csrEsc(s.id) + ':' + def.id + ':30000">' +
          '做' + _csrEsc(def.label) + '，公司备 ¥30,000</button>';
      return '<div class="kvR"><span><b>' + _csrEsc(def.label) + '</b> <small style="color:var(--mut)">' +
        _csrEsc(def.desc) + '每天约花 ' + _csrMoney(def.dailyCost) + '，备多少做多久。</small></span><span>' + right + '</span></div>';
    }).join('') + '</div>';
}
/* 本卡片自渲染后的按钮接线：与宿主 data-csr-* 同一口径，只在本卡片
 * 被展开/收起按钮换掉时用；宿主整页重渲染时仍由宿主接线。
 * 同一按钮只接一次（_csrBound 标记），免得重复接线一次点击扣两遍；
 * 办成后走 csrRefreshPanels 让整页一起跟上，办不成只写原因、不刷新。 */
function _csrBindCard(root) {
  if (!root || !root.querySelectorAll) return;
  var msg = function (r) {
    var m = root.querySelector ? root.querySelector('#csrMsg') : null;
    if (m && r && r.ok === false) m.textContent = r.reason || '这件事暂时办不了';
    return !(r && r.ok === false);
  };
  var bind = function (sel, fn) {
    root.querySelectorAll(sel).forEach(function (b) {
      if (!b || b._csrBound) return;
      b._csrBound = true;
      b.addEventListener('click', function () { if (msg(fn(b))) csrRefreshPanels('action'); });
    });
  };
  var mut = (typeof GAME !== 'undefined' && GAME && GAME.mut) ? GAME.mut.csr : null;
  if (!mut) return;
  bind('[data-csr-kitchen]', function (b) { var p = String(b.dataset.csrKitchen).split(':'); return mut.startKitchen(p[0], p[1]); });
  bind('[data-csr-kitchen-batch]', function (b) { return mut.startKitchenBatch(b.dataset.csrKitchenBatch); });
  bind('[data-csr-fund-inject]', function (b) { return mut.fundInject(+b.dataset.csrFundInject); });
  bind('[data-csr-fund-monthly]', function (b) { return mut.fundSetMonthly(+b.dataset.csrFundMonthly); });
  bind('[data-csr-community]', function (b) { var p = String(b.dataset.csrCommunity).split(':'); return mut.startCommunity(p[0], p[1], +p[2]); });
  bind('[data-csr-cert]', function (b) { return mut.applyCert(b.dataset.csrCert); });
  bind('[data-csr-pay-arrears]', function () { return mut.payArrears(); });
}
function _csrRerenderCard() {
  try {
    if (typeof document === 'undefined' || !document.getElementById) return;
    var card = document.getElementById('csrCard');
    if (!card || !card.parentNode) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = csrHTML();
    var fresh = tmp.firstElementChild;
    if (!fresh) return;
    card.parentNode.replaceChild(fresh, card);
    _csrBindCard(fresh);
  } catch (e) {}
}
/* v2.52 展开区刷新同步：展开/收起、以及展开后逐店办成的事（改造/
 * 认证/社区/基金/补交欠费），都要让同页其他面板（现金、总览等）
 * 当场跟上，不能只换本卡、等下次刷新。做法：先发通知（GAME.emit
 * 'csr' + 页面事件 csr:changed，宿主或别的面板可订阅），再守卫调用
 * 宿主现成的整页重渲染入口 renderMod(#modBody, curDept, 当前模块)
 * ——hq.js 里宿主给 data-csr-* 接线后正是这么刷的；展开状态记在
 * 模块变量里，整页重渲染后不丢，逐店入口由宿主重新接线、不重复。
 * 找不到宿主入口时退回只换本卡（_csrRerenderCard 自接线）。
 * 返回 'host'（整页已刷）或 'card'（只刷了本卡），供测试与排查。 */
function csrRefreshPanels(reason) {
  try {
    if (typeof GAME !== 'undefined' && GAME && typeof GAME.emit === 'function') {
      GAME.emit('csr', { type: reason || 'change', expanded: _csrStoresExpanded });
    }
  } catch (e) {}
  try {
    if (typeof document !== 'undefined' && document && typeof document.dispatchEvent === 'function' &&
        typeof CustomEvent === 'function') {
      document.dispatchEvent(new CustomEvent('csr:changed',
        { detail: { type: reason || 'change', expanded: _csrStoresExpanded } }));
    }
  } catch (e2) {}
  try {
    if (typeof document !== 'undefined' && document && document.getElementById &&
        typeof renderMod === 'function' &&
        typeof curDept !== 'undefined' && curDept && Array.isArray(curDept.mods)) {
      var card = document.getElementById('csrCard');
      var modBody = document.getElementById('modBody');
      var inside = !modBody || typeof modBody.contains !== 'function' || !card || modBody.contains(card);
      if (card && modBody && inside) {
        var mod = null;
        try { if (typeof wbMod === 'number') mod = curDept.mods[wbMod] || null; } catch (e3) {}
        if (!mod || mod.sp !== 'ceohub') {
          mod = curDept.mods.filter(function (m) { return m && m.sp === 'ceohub'; })[0] || mod;
        }
        if (mod) { renderMod(modBody, curDept, mod); return 'host'; }
      }
    }
  } catch (e4) {}
  _csrRerenderCard();
  return 'card';
}
function csrToggleMoreStores() {
  _csrStoresExpanded = !_csrStoresExpanded;
  csrRefreshPanels('toggle');
  return _csrStoresExpanded;
}
function csrHTML() {
  var stores = _csrStores();
  var fund = csrFund();
  /* 头部合计只读原始记录一趟扫完（与 csrOverview 同口径），不再为
   * 没展开的店逐家现算认证情形；逐店卡片只算真正显出来的那几家。 */
  var d = _csrPeek();
  var day = _csrToday();
  var kitchenBuilt = 0, kitchenBuilding = 0, maintPerDay = 0, certifiedStores = 0;
  stores.forEach(function (s) {
    var per = (d && d.kitchen && typeof d.kitchen === 'object') ? d.kitchen[String(s.id)] : null;
    if (per && typeof per === 'object') CSR_KITCHEN.forEach(function (def) {
      var rec = per[def.id];
      if (rec && rec.state === 'done') { kitchenBuilt++; maintPerDay += def.maintPerDay; }
      else if (rec && rec.state === 'building') kitchenBuilding++;
    });
    var certRec = (d && d.certs && typeof d.certs === 'object') ? d.certs[String(s.id)] : null;
    if (certRec && certRec.state === 'certified' && certRec.expireDay > day) certifiedStores++;
  });
  var arrears = d ? Math.round(d.arrears || 0) : 0;
  var communityActive = csrCommunityActive(null).length;
  var h = '<div class="miniCard glass" id="csrCard" style="margin-top:12px"><h4>公司做的好事</h4>';
  h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '下面四件事花的都是公司的钱，从公司账上出，和老板以个人名义做的慈善分开算，互不相干。' +
    '做不做、做多少，都由你定；不做的话，什么都不会变。</div>';
  if (arrears > 0) {
    h += '<div style="font-size:12.5px;font-weight:800;color:#FF9D9D;line-height:1.7;margin-top:6px">' +
      '欠着 ' + _csrMoney(arrears) + ' 透明厨房维护费，客人看不见的好处暂时停了。' +
      '<button class="actBtn" style="min-height:44px;margin-left:8px" data-csr-pay-arrears="1">公司补交欠费</button></div>';
  }
  /* 透明厨房 */
  h += '<h4 style="margin-top:16px">食品安全透明厨房</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '把后厨亮给客人看：玻璃隔断、直播屏、开放式出餐口。改造要花公司的钱、要等工期，' +
    '做好后每天还要付维护费。客人看得见，吃得放心，口碑和来客都会好一些。' +
    (kitchenBuilt || kitchenBuilding
      ? '眼下做好了 ' + kitchenBuilt + ' 样' + (kitchenBuilding ? '，还有 ' + kitchenBuilding + ' 样在做' : '') +
        '，每天维护共 ' + _csrMoney(maintPerDay) + '。'
      : '眼下还没有一家店做过，先挑一家试试。') + '</div>';
  if (!stores.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      '眼下还没有开着的店。等第一家店开起来，再挑一家把后厨亮给客人看。</div>';
  } else {
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + CSR_KITCHEN.map(function (def) {
      return '<button class="actBtn" style="min-height:44px" data-csr-kitchen-batch="' + def.id + '">所有店一起做' + _csrEsc(def.label) + '</button>';
    }).join('') + '</div>';
    var shownStores = _csrStoresExpanded ? stores : stores.slice(0, CSR_STORE_PAGE);
    h += shownStores.map(_csrStoreCardHTML).join('');
    if (stores.length > CSR_STORE_PAGE) {
      h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:10px">' +
        (_csrStoresExpanded
          ? '全部 ' + stores.length + ' 家店都展开了，逐店的事都在各自卡片里办；办完可以收起，只看前 ' + CSR_STORE_PAGE + ' 家。'
          : '先看前 ' + CSR_STORE_PAGE + ' 家，其余 ' + (stores.length - CSR_STORE_PAGE) +
            ' 家先收着，点开再逐店办，免得这一页拖得太长。') + '</div>' +
        '<div style="margin-top:6px"><button class="actBtn" style="min-height:44px" onclick="csrToggleMoreStores()">' +
        (_csrStoresExpanded ? '收起，只看前 ' + CSR_STORE_PAGE + ' 家'
          : '展开全部 ' + stores.length + ' 家店') + '</button></div>';
    }
  }
  /* 员工关怀基金 */
  h += '<h4 style="margin-top:16px">员工关怀基金</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '公司先把钱放进基金，员工家里遇上大病或难处，每月从基金里发补助。' +
    '注资和每月计提都从公司账上出；发补助时花的是基金里的钱，不会再扣公司一遍。' +
    (fund.started
      ? '基金里现有 ' + _csrMoney(fund.balance) + '（公司一共注资 ' + _csrMoney(fund.totalIn) +
        '、每月计提一共 ' + _csrMoney(fund.totalAccrued) + '、补助一共发出 ' + _csrMoney(fund.totalOut) + '）。'
      : '基金还没建起来，公司先注一笔钱，或者定下每月计提，才开始发补助。') +
    (fund.employeeCount != null ? '眼下有 ' + fund.employeeCount + ' 名员工。' : '员工名册还没理清，人数先空着，等名册齐了再按人头算。') +
    (fund.monthlyPerHead > 0
      ? '每月每人计提 ' + _csrMoney(fund.monthlyPerHead) +
        (fund.monthlyAccrual != null ? '，公司每月出 ' + _csrMoney(fund.monthlyAccrual) + '。' : '。')
      : '眼下没有每月计提。') +
    (fund.lastNote ? fund.lastNote : '') + '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
    [50000, 100000, 300000].map(function (amt) {
      return '<button class="actBtn" style="min-height:44px" data-csr-fund-inject="' + amt + '">公司注资 ' + _csrMoney(amt) + '</button>';
    }).join('') +
    [0, 20, 50, 100].map(function (per) {
      return '<button class="actBtn" style="min-height:44px" data-csr-fund-monthly="' + per + '">' +
        (per ? '每月每人计提 ' + _csrMoney(per) : '停每月计提') + '</button>';
    }).join('') + '</div>';
  if (fund.grants.length) {
    var grantRow = function (g) {
      return '<div class="kvR"><span>' + _csrEsc(g.name || '一位员工') + '的' + _csrEsc(g.kind || '补助') +
        '：应发 ' + _csrMoney(g.due) + '，实发 ' + _csrMoney(g.paid) +
        (g.discounted ? '（基金钱不够，打了折）' : '') + '</span></div>';
    };
    h += fund.grants.slice(0, 6).map(grantRow).join('');
    if (fund.grants.length > 6) {
      h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800;padding:10px 0;min-height:44px">' +
        '更早发出的补助（' + (fund.grants.length - 6) + ' 笔，点开看，再点收起）</summary>' +
        fund.grants.slice(6).map(grantRow).join('') + '</details>';
    }
  } else {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      '基金还没发过补助。谁家遇上难处、补助发下去，这里会一笔笔记下发给了谁、发了多少。</div>';
  }
  /* 社区共建总览 */
  h += '<h4 style="margin-top:16px">社区共建</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '和门店所在的社区一起做事：长者食堂助餐、环卫工人爱心餐、社区活动。点开一家店，在它下面选项目、备预算，' +
    '钱从公司账上出，备多少做多久。' +
    (communityActive ? '眼下有 ' + communityActive + ' 个社区项目正在做。' : '眼下还没有在做的社区项目。') +
    '这和老板以个人名义做的公益分开算，不重复记。</div>';
  h += '<h4 style="margin-top:16px">绿色门店认证</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '申请要付审核费，等 ' + CSR_CERT_REVIEW_DAYS + ' 天出结果。评审的人会到店里看：店面收拾得怎么样、客人评多少分、' +
    '后厨亮没亮给客人看、设备费不费电、食安几颗星、食材浪费多不多；哪一项还没个说法，就先空着不算。' +
    '挂上绿色三星、四星或五星的牌子，客人更愿意来；牌子一年有效，到期复审。点开一家店就能申请。' +
    (certifiedStores ? '眼下有 ' + certifiedStores + ' 家店挂着牌子。' : '眼下还没有店挂牌。') + '</div>';
  h += '<div id="csrMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 digital.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.csrOverview) {
      GAME.sel.csrOverview = csrOverview;
      GAME.sel.csrStoreEffect = csrStoreEffect;
      GAME.sel.csrFund = csrFund;
      GAME.sel.csrStoreCert = csrStoreCert;
    }
    if (GAME.mut && !GAME.mut.csr) {
      GAME.mut.csr = { startKitchen: csrStartKitchen, startKitchenBatch: csrStartKitchenBatch,
        fundInject: csrFundInject, fundSetMonthly: csrFundSetMonthly,
        startCommunity: csrStartCommunity, applyCert: csrApplyCert,
        payArrears: csrPayArrears };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/csr.js，建议放在 store.js 之后
 *    （只依赖 GAME，其余全守卫；节能设备读 GAME.state.digital）。
 *    全局名：CSR_KITCHEN / CSR_COMMUNITY / csr* 函数 /
 *    csrStoreEffect / csrV250Tick / csrRestore / csrHTML。
 * 2) 日界 tick：在日界推进处调 csrV250Tick(day)（幂等、跨天补齐；
 *    玩家没动过时零变化）。效果出口：经营结算只读
 *    csrStoreEffect(storeId) 的 trustPct（口碑好感）/ guestPct
 *    （来客意愿），已封顶、欠费为 0；不要在别处再补一份好处，
 *    也不要把公司这边的善举和创始人个人慈善（founder2.js，
 *    个人账户）混算。
 * 3) save.js 恢复段加一行（同 digital 手法，format 仍为 1）：
 *      if (g && g.csr) { try { GAME.state.csr = _saveClone(g.csr);
 *        if (typeof csrRestore === 'function') csrRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.csr 一个（kitchen / fund /
 *    community / certs / arrears / lastDay / seq / log 全在里面）。
 *    不加这一行，改造、基金、社区项目与认证只在本次打开期间
 *    有效，读档回开局样子（不丢档、不报错）。
 * 4) 界面挂载：质量安全中心工作台（首选）或 CEO 总览拼 csrHTML()；
 *    宿主给 [data-csr-kitchen="店id:项目id"] / [data-csr-kitchen-batch] /
 *    [data-csr-fund-inject="金额"] / [data-csr-fund-monthly="每人金额"] /
 *    [data-csr-community="店id:项目id:预算"] / [data-csr-cert="店id"] /
 *    [data-csr-pay-arrears] 接点击，分别调 GAME.mut.csr.startKitchen /
 *    .startKitchenBatch / .fundInject / .fundSetMonthly /
 *    .startCommunity / .applyCert / .payArrears，之后重渲染本卡片，
 *    失败时把 reason 写进 #csrMsg。逐店卡片默认只显前 8 家，
 *    「展开全部/收起」按钮自带 onclick 调 csrToggleMoreStores()；
 *    v2.52 起展开/收起与展开后办成的事都走 csrRefreshPanels：
 *    发 GAME.emit('csr') 与页面事件 csr:changed，并守卫调用宿主
 *    renderMod(#modBody, curDept, ceohub 模块) 整页重渲染，同页
 *    其他面板当场跟上；宿主入口不在场时才退回只换 #csrCard
 *    并自接线。展开状态记在模块变量里，整页重渲染后不丢、
 *    不进存档；宿主不用新增接线。
 * 5) 未开通桩评估（v2.52 D 组，逐项结论，不硬开假功能）：
 *    本文件与 replay 两文件内没有未开通桩；v2.51 提到的两项都在
 *    bank/bank.js（不在本组可改范围），评估如下——
 *    ① 早付折扣 bankPaySupplierEarly：v2.53 已开放（供应商折扣条款+应付提前付清入口+界面触发点齐备）。v2.52 评估时暂不开放，原因是：应付台账在
 *       kitchen 域已有（账期挂应付、到期自动付、逾期罚息），但
 *       还差：供应商给的早付折扣条款（折扣率/折扣期）、提前
 *       付清一笔应付的入口（真扣折后金额、消应付、记省下的
 *       钱）、界面触发点；且该函数现为无参守卫。缺这些硬开
 *       只能编一个折扣数。开放须改 bank.js + kitchen 应付域。
 *    ② 收单签约 bankSignAcquire：v2.53 已开放（各行费率表+收款方式拆分+每日手续费真扣齐备）。v2.52 评估时暂不开放，还差：各行收单
 *       费率、门店收款按支付方式拆分（现结账记录只有堂食/
 *       外卖之分，没有扫码/刷卡/现金之分）、每日手续费真扣与
 *       到账时滞、与日结算接线防双扣、界面触发点。缺这些硬开
 *       只能改个状态、不动真钱。开放须改 bank.js + sim 结算。
 *    ③ 供应链代付 bankAskBankPay 已转发 bankSupplierPayFinance
 *       真落地（银行先付供应商、公司延期还本付息），不是桩；
 *       自营外卖渠道「未开通」是默认状态、platOpenOwnChannel
 *       可真开通，也不是桩。两项桩在开放前继续明确拒绝、零
 *       副作用，不产生任何资金动作。 */
