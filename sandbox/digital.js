/* ================= 门店换新设备 · 账目汇聚 · 选址参谋（sandbox/digital.js）v2.49 =================
 * 三件事，全部玩家亲手开启、真扣真账，默认开局零变化：
 *  1) 门店换新设备：自助点餐机 / 智能后厨 / 智能排班，逐店或整批投入，
 *     投入当天真扣、要等工期、建成后才有效果；效果只从
 *     digitalStoreEffect(storeId) 这一个出口读（封顶，见下），本文件
 *     绝不另外往现金里补「省下的钱」，免得同一份好处算两遍。
 *     维护费按日真扣，设备按年头折旧（只记账面还值多少，不动现金）。
 *  2) 全公司账目汇到一处：分四档投入，档位越高，能看清的账越细
 *     （从只看总数，到分科目，到逐店，到逐店带依据）。读的都是现成
 *     账目与门店档案现算，没记下的如实标「暂无」，不编数。
 *     汇账与整理账目的人手钱按日真扣。
 *  3) 选址参谋：花一笔钱请人去候选商圈摸底，读商圈客流、同行家数、
 *     预计租金、离自家店远近给分与依据；查不到的标「暂无」，分数
 *     只算查得到的部分。报告留档，只给建议，绝不自动开店——要开，
 *     玩家拿着报告去扩张那边自己立项（digitalSiteHandoff 给衔接信息）。
 * 状态挂 GAME.state.digital，玩家第一次动手才落键；只读与渲染不落键；
 * 旧档没有这个键照常读（digitalRestore 自愈残缺字段）。日界推进走
 * digitalV249Tick(day)，集成组挂载；没这个键时 tick 直接返回、零变化。
 * 界面文案只写游戏世界里的事（设备、账目、商圈、租金），不写系统
 * 怎么算；内部说法（中台、AI 之类）一律不进界面。
 * 加载位置建议：store.js / expand.js / citystats.js / databoard.js 之后
 * （选址读 PLAN_CITIES 与 cityAreaFacts，账目细看借 databoard 的异动
 * 说明；全部 typeof 守卫，缺了就少读一部分、如实标暂无）。
 */

/* ---- 设备目录：造价按店面大小浮动（120㎡ 为基准），工期、维护、年头 ---- */
var DG_EQUIP = [
  { id: 'kiosk', label: '自助点餐机', baseCost: 28000, buildDays: 7, maintPerDay: 45, lifeYears: 5,
    laborSavePct: 6, speedPct: 8, errorCutPct: 20,
    desc: '客人自己点单付钱，柜台前少排长队，收银的人手能腾出来招呼客人。' },
  { id: 'kitchen', label: '智能后厨', baseCost: 65000, buildDays: 14, maintPerDay: 110, lifeYears: 7,
    laborSavePct: 5, speedPct: 18, errorCutPct: 30,
    desc: '后厨的活儿排得明明白白，哪道菜先下锅、哪口灶空着，一眼看清，出餐快、错菜少。' },
  { id: 'schedule', label: '智能排班', baseCost: 18000, buildDays: 5, maintPerDay: 35, lifeYears: 3,
    laborSavePct: 8, speedPct: 4, errorCutPct: 10,
    desc: '按各时段忙闲排班，忙时人手够、闲时不空等，少花冤枉人工钱。' }
];
/* 效果封顶：三样全上也不许叠过头，单一出口 digitalStoreEffect 统一封。 */
var DG_EFFECT_CAP = { laborSavePct: 18, speedPct: 25, errorCutPct: 60 };
/* ---- 账目汇聚四档：0 是开局样子（各店自己记），往上逐档投入 ---- */
var DG_PLATFORM = [
  { level: 0, label: '各店自己记账', cost: 0, buildDays: 0, govPerDay: 0,
    desc: '每家店记自己的账，总部月底才凑齐，看得到总数，看不清细处。' },
  { level: 1, label: '总部每日汇总', cost: 120000, buildDays: 14, govPerDay: 200,
    desc: '各店的账每天送到总部，分科目看得清：营收、食材、人工各花了多少。' },
  { level: 2, label: '全公司一本账', cost: 300000, buildDays: 21, govPerDay: 450,
    desc: '所有门店的账并到一本上，哪家店不对劲当天就看得出来。' },
  { level: 3, label: '账目随到随看', cost: 650000, buildDays: 30, govPerDay: 900,
    desc: '账一发生总部就看得见，涨跌背后是哪家店、什么缘故，都能追到根上。' }
];
var DG_SITE_FEE = 8000;        /* 请选址参谋摸底一趟的钱 */
var DG_SITE_REPORT_CAP = 30;   /* 报告留档上限，旧的先走 */
var DG_RENT_PER_SQM = 120;     /* 月租口径兜底，与扩张那边同数 */
var DG_RESIDUAL_PCT = 5;       /* 设备用到最后还剩的账面价值占比 */

function _dgState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _dgDay() { var st = _dgState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
/* 本域的「今天」：游戏日与上次日界推进取大者，免得工期倒着算。 */
function _dgToday() { var d = _dgPeek(); return Math.max(_dgDay(), (d && _dgNum(d.lastDay) != null) ? d.lastDay : 0); }
function _dgNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _dgClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _dgMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _dgEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _dgStores() {
  var st = _dgState();
  var l = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : [];
  return l.filter(function (s) { return s && typeof s === 'object'; });
}
function _dgStoreName(s) { return (s && s.name) ? String(s.name) : '未命名门店'; }
function _dgEquipDef(id) {
  for (var i = 0; i < DG_EQUIP.length; i++) if (DG_EQUIP[i].id === id) return DG_EQUIP[i];
  return null;
}
/* 只读现有状态（不落键）；动手时才 _dgEnsure 落键。 */
function _dgPeek() {
  var st = _dgState();
  return (st && st.digital && typeof st.digital === 'object' && !Array.isArray(st.digital)) ? st.digital : null;
}
function _dgEnsure() {
  var st = _dgState();
  if (!st) return null;
  if (!st.digital || typeof st.digital !== 'object' || Array.isArray(st.digital)) {
    st.digital = { equip: {}, platform: { level: 0, buildingTo: null, doneDay: null, sinceDay: null },
      siteReports: [], arrears: 0, lastDay: _dgDay(), seq: 0, log: [] };
  }
  var d = st.digital;
  if (!d.equip || typeof d.equip !== 'object' || Array.isArray(d.equip)) d.equip = {};
  if (!d.platform || typeof d.platform !== 'object') d.platform = { level: 0, buildingTo: null, doneDay: null, sinceDay: null };
  if (!Array.isArray(d.siteReports)) d.siteReports = [];
  if (_dgNum(d.arrears) == null || d.arrears < 0) d.arrears = 0;
  if (_dgNum(d.lastDay) == null) d.lastDay = _dgDay();
  if (_dgNum(d.seq) == null) d.seq = 0;
  if (!Array.isArray(d.log)) d.log = [];
  return d;
}
function _dgLog(d, text) {
  d.log.push({ day: _dgToday(), text: text });
  if (d.log.length > 60) d.log.splice(0, d.log.length - 60);
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') SIM.say('信息技术中心', '门店设备', text, '经营'); } catch (e) {}
}
function _dgCash() { var st = _dgState(); return st && st.money ? _dgNum(st.money.cash) : null; }
/* 真扣：走公司总账（GAME.mut.money.spend），扣不动返回 false、什么都不改。 */
function _dgSpend(amount, why, bizId, acct) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: acct || 'capex', bizRef: { type: 'digital', id: bizId || '' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _dgBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }

/* ================= 1) 门店换新设备 ================= */
/* 造价：店面越大越贵（120㎡ 基准，0.7–1.8 倍封顶）；没记面积按基准价。 */
function dgEquipCost(store, equipId) {
  var def = _dgEquipDef(equipId);
  if (!def || !store) return null;
  var area = _dgNum(store.area);
  var mul = area && area > 0 ? _dgClamp(area / 120, 0.7, 1.8) : 1;
  return Math.round(def.baseCost * mul / 100) * 100;
}
function _dgEquipRec(storeId, equipId) {
  var d = _dgPeek();
  var per = d && d.equip ? d.equip[String(storeId)] : null;
  return (per && typeof per === 'object' && per[equipId] && typeof per[equipId] === 'object') ? per[equipId] : null;
}
/* 一家店三样设备的情形（只读，不落键）：没装 / 在装（还剩几天）/ 装好了
 * （账面还值多少、每天维护多少）。 */
function dgStoreEquip(storeId) {
  var store = _dgStores().filter(function (s) { return String(s.id) === String(storeId); })[0] || null;
  if (!store) return null;
  var day = _dgToday();
  return {
    storeId: store.id, name: _dgStoreName(store),
    items: DG_EQUIP.map(function (def) {
      var rec = _dgEquipRec(store.id, def.id);
      var cost = dgEquipCost(store, def.id);
      if (!rec) return { equipId: def.id, label: def.label, desc: def.desc, state: 'none',
        cost: cost, buildDays: def.buildDays, maintPerDay: def.maintPerDay,
        laborSavePct: def.laborSavePct, speedPct: def.speedPct, errorCutPct: def.errorCutPct };
      if (rec.state === 'building') return { equipId: def.id, label: def.label, desc: def.desc, state: 'building',
        cost: rec.cost, startDay: rec.startDay, doneDay: rec.doneDay,
        daysLeft: Math.max(0, rec.doneDay - day), maintPerDay: def.maintPerDay };
      var book = Math.max(Math.round(rec.cost * DG_RESIDUAL_PCT / 100), rec.cost - Math.round(rec.accumDep || 0));
      return { equipId: def.id, label: def.label, desc: def.desc, state: 'done',
        cost: rec.cost, builtDay: rec.builtDay, bookValue: book,
        accumDep: Math.round(rec.accumDep || 0), maintPerDay: def.maintPerDay,
        laborSavePct: def.laborSavePct, speedPct: def.speedPct, errorCutPct: def.errorCutPct };
    })
  };
}
/* 效果单一出口：集成组在经营结算里只读这里，封顶后给数；欠费停用时全为 0。
 * 本文件不另行补现金，好处只在这里算一次。 */
function digitalStoreEffect(storeId) {
  var out = { storeId: storeId, laborSavePct: 0, speedPct: 0, errorCutPct: 0, active: [], suspended: false };
  var d = _dgPeek();
  if (!d) return out;
  if (d.arrears > 0) { out.suspended = true; return out; }
  DG_EQUIP.forEach(function (def) {
    var rec = _dgEquipRec(storeId, def.id);
    if (rec && rec.state === 'done') {
      out.laborSavePct += def.laborSavePct;
      out.speedPct += def.speedPct;
      out.errorCutPct += def.errorCutPct;
      out.active.push(def.id);
    }
  });
  out.laborSavePct = Math.min(out.laborSavePct, DG_EFFECT_CAP.laborSavePct);
  out.speedPct = Math.min(out.speedPct, DG_EFFECT_CAP.speedPct);
  out.errorCutPct = Math.min(out.errorCutPct, DG_EFFECT_CAP.errorCutPct);
  return out;
}
/* 逐店投入：真扣、记工期；钱不够或已经装了/在装，什么都不改。 */
function dgStartEquip(storeId, equipId) {
  var def = _dgEquipDef(equipId);
  if (!def) return { ok: false, reason: '没有这样设备。' };
  var store = _dgStores().filter(function (s) { return String(s.id) === String(storeId); })[0] || null;
  if (!store) return { ok: false, reason: '没有这家门店。' };
  var rec = _dgEquipRec(store.id, equipId);
  if (rec && rec.state === 'done') return { ok: false, reason: _dgStoreName(store) + '已经装好' + def.label + '了。' };
  if (rec && rec.state === 'building') return { ok: false, reason: _dgStoreName(store) + '的' + def.label + '正在装，还剩 ' + Math.max(0, rec.doneDay - _dgToday()) + ' 天。' };
  var cost = dgEquipCost(store, equipId);
  var cash = _dgCash();
  if (cash == null || cash < cost) return { ok: false, reason: '账上现金不够：装' + def.label + '要 ' + _dgMoney(cost) + '，账上只有 ' + _dgMoney(cash) + '。' };
  if (!_dgSpend(cost, _dgStoreName(store) + '装' + def.label, 'equip-' + store.id + '-' + equipId, 'capex')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var d = _dgEnsure();
  if (!d) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var key = String(store.id);
  if (!d.equip[key] || typeof d.equip[key] !== 'object') d.equip[key] = {};
  var day = _dgToday();
  d.equip[key][equipId] = { state: 'building', cost: cost, startDay: day, doneDay: day + def.buildDays, builtDay: null, accumDep: 0 };
  _dgLog(d, _dgStoreName(store) + '开始装' + def.label + '，花了 ' + _dgMoney(cost) + '，约 ' + def.buildDays + ' 天装好。');
  _dgBump();
  return { ok: true, storeId: store.id, equipId: equipId, cost: cost, doneDay: day + def.buildDays };
}
/* 整批投入：给名单就装名单里的，不给就装所有还没装的店；总价先算清，
 * 钱不够整批不动（一分不扣），已装/在装的跳过并报出来。 */
/* v2.66 大事拦截扩围：整批换设备、把账目汇到最细一档这类大笔投入满 ¥500,000 是大额投资；退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次整笔拦下、零副作用，
 * 返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再办才放行。没退居二线、没到那条线、
 * 判定口未拼入，一律照旧。 */
function _dgFounderGate(kind, amountYuan, opts, what) {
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
function dgStartEquipBatch(equipId, storeIds, opts) {
  var def = _dgEquipDef(equipId);
  if (!def) return { ok: false, reason: '没有这样设备。' };
  var stores = _dgStores();
  if (Array.isArray(storeIds) && storeIds.length) {
    var want = {};
    storeIds.forEach(function (id) { want[String(id)] = 1; });
    stores = stores.filter(function (s) { return want[String(s.id)]; });
  }
  var todo = [], skipped = [];
  stores.forEach(function (s) {
    var rec = _dgEquipRec(s.id, equipId);
    if (rec) skipped.push({ storeId: s.id, name: _dgStoreName(s), why: rec.state === 'done' ? '已经装好了' : '正在装' });
    else todo.push({ store: s, cost: dgEquipCost(s, equipId) });
  });
  if (!todo.length) return { ok: false, reason: '没有需要装' + def.label + '的店了。', skipped: skipped };
  var total = todo.reduce(function (n, t) { return n + t.cost; }, 0);
  var cash = _dgCash();
  if (cash == null || cash < total) {
    return { ok: false, reason: '账上现金不够：' + todo.length + ' 家店一起装' + def.label + '要 ' + _dgMoney(total) + '，账上只有 ' + _dgMoney(cash) + '。可以先挑几家装。', total: total, skipped: skipped };
  }
  var _fgBatch = _dgFounderGate('invest', total, opts, '这批设备');
  if (_fgBatch) { _fgBatch.total = total; _fgBatch.skipped = skipped; return _fgBatch; }
  if (!_dgSpend(total, todo.length + ' 家店一起装' + def.label, 'equip-batch-' + equipId, 'capex')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '这笔钱没付出去，先看看账上现金。', total: total, skipped: skipped };
  }
  var d = _dgEnsure();
  var day = _dgToday();
  todo.forEach(function (t) {
    var key = String(t.store.id);
    if (!d.equip[key] || typeof d.equip[key] !== 'object') d.equip[key] = {};
    d.equip[key][equipId] = { state: 'building', cost: t.cost, startDay: day, doneDay: day + def.buildDays, builtDay: null, accumDep: 0 };
  });
  _dgLog(d, todo.length + ' 家店一起开始装' + def.label + '，共花 ' + _dgMoney(total) + '，约 ' + def.buildDays + ' 天装好。');
  _dgBump();
  return { ok: true, equipId: equipId, count: todo.length, total: total, doneDay: day + def.buildDays,
    storeIds: todo.map(function (t) { return t.store.id; }), skipped: skipped };
}

/* ================= 2) 全公司账目汇到一处 ================= */
function dgPlatform() {
  var d = _dgPeek();
  var p = (d && d.platform && typeof d.platform === 'object') ? d.platform : { level: 0, buildingTo: null, doneDay: null, sinceDay: null };
  var level = _dgClamp(Math.round(_dgNum(p.level) || 0), 0, DG_PLATFORM.length - 1);
  var cur = DG_PLATFORM[level];
  var next = level < DG_PLATFORM.length - 1 ? DG_PLATFORM[level + 1] : null;
  var building = (_dgNum(p.buildingTo) != null && p.buildingTo > level) ? DG_PLATFORM[p.buildingTo] : null;
  return {
    level: level, label: cur.label, desc: cur.desc, govPerDay: cur.govPerDay, sinceDay: p.sinceDay || null,
    building: building ? { toLevel: building.level, label: building.label, doneDay: p.doneDay,
      daysLeft: Math.max(0, (p.doneDay || _dgToday()) - _dgToday()) } : null,
    next: (!building && next) ? { level: next.level, label: next.label, desc: next.desc,
      cost: next.cost, buildDays: next.buildDays, govPerDay: next.govPerDay } : null
  };
}
function dgUpgradePlatform(opts) {
  var pf = dgPlatform();
  if (pf.building) return { ok: false, reason: '正在往「' + pf.building.label + '」走，还剩 ' + pf.building.daysLeft + ' 天，先等这一档落定。' };
  if (!pf.next) return { ok: false, reason: '账目已经汇到最细一档了。' };
  var cash = _dgCash();
  if (cash == null || cash < pf.next.cost) {
    return { ok: false, reason: '账上现金不够：走到「' + pf.next.label + '」要 ' + _dgMoney(pf.next.cost) + '，账上只有 ' + _dgMoney(cash) + '。' };
  }
  var _fgPf = _dgFounderGate('invest', pf.next.cost, opts, '把账目汇到「' + pf.next.label + '」');
  if (_fgPf) return _fgPf;
  if (!_dgSpend(pf.next.cost, '账目汇聚走到「' + pf.next.label + '」', 'platform-' + pf.next.level, 'capex')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var d = _dgEnsure();
  var day = _dgToday();
  d.platform.buildingTo = pf.next.level;
  d.platform.doneDay = day + pf.next.buildDays;
  _dgLog(d, '开始把账目往「' + pf.next.label + '」汇，花了 ' + _dgMoney(pf.next.cost) + '，约 ' + pf.next.buildDays + ' 天落定。');
  _dgBump();
  return { ok: true, toLevel: pf.next.level, cost: pf.next.cost, doneDay: d.platform.doneDay };
}
/* 账目齐不齐（只读现算）：几家店报了营收/健康、账目记了几天。 */
function dgDataCompleteness() {
  var stores = _dgStores();
  var st = _dgState();
  var jd = (st && st.money && st.money.journalDaily && typeof st.money.journalDaily === 'object') ? st.money.journalDaily : {};
  var journalDays = Object.keys(jd).filter(function (k) { return jd[k] && jd[k].byAcct; }).length;
  var withRev = stores.filter(function (s) { return _dgNum(s.revenue) != null; }).length;
  var withHealth = stores.filter(function (s) { return _dgNum(s.health) != null; }).length;
  return { storeCount: stores.length, withRevenue: withRev, withHealth: withHealth, journalDays: journalDays,
    text: stores.length
      ? stores.length + ' 家店里 ' + withRev + ' 家报了今日营收、' + withHealth + ' 家有健康记录；账目记了 ' + journalDays + ' 天。'
      : '还没有门店档案，账目无从汇起。' };
}
var _DG_ACCTS = [
  { acct: 'rev_store', dir: 'inC', label: '门店营收' },
  { acct: 'food', dir: 'outC', label: '食材开支' },
  { acct: 'labor', dir: 'outC', label: '人工开支' },
  { acct: 'rent', dir: 'outC', label: '房租开支' },
  { acct: 'refund', dir: 'outC', label: '退款' }
];
function _dgJournalDays() {
  var st = _dgState();
  var jd = (st && st.money && st.money.journalDaily && typeof st.money.journalDaily === 'object') ? st.money.journalDaily : {};
  return Object.keys(jd).map(function (k) { return +k; }).filter(function (d) { return isFinite(d) && jd[d] && jd[d].byAcct; }).sort(function (a, b) { return a - b; });
}
function _dgAcctC(day, acct, dir) {
  var st = _dgState();
  var jd = (st && st.money && st.money.journalDaily) ? st.money.journalDaily[day] : null;
  var ba = (jd && jd.byAcct) ? jd.byAcct[acct] : null;
  return ba ? (_dgNum(ba[dir]) || 0) : 0;
}
/* 能看清多少账，随档位变细；数字全部现算自账目与门店档案：
 *  0 档：只报总数（最近一天进出多少）；
 *  1 档：再分科目，跟此前日均比涨跌；
 *  2 档：再逐店点名（营收明显低于同城中间那家、健康告警）；
 *  3 档：再带依据（借 databoard 的异动说明，没有就用本文件现算的依据）。
 * 账目天数不够就如实说暂无，不拿旧数充数。 */
function dgAnalysis() {
  var pf = dgPlatform();
  var out = { level: pf.level, label: pf.label, completeness: dgDataCompleteness(),
    totals: null, accounts: [], stores: [], note: '' };
  var days = _dgJournalDays();
  if (!days.length) { out.note = '账目还没记下任何一天，先经营几天再来看。'; return out; }
  var latest = days[days.length - 1];
  var st = _dgState();
  var jd = st.money.journalDaily[latest];
  out.totals = { day: latest, inYuan: Math.round((_dgNum(jd.inC) || 0) / 100),
    outYuan: Math.round((_dgNum(jd.outC) || 0) / 100),
    text: '最近记账的一天，进了 ' + _dgMoney((_dgNum(jd.inC) || 0) / 100) + '，出了 ' + _dgMoney((_dgNum(jd.outC) || 0) / 100) + '。' };
  if (pf.level === 0) {
    out.note = '现在各店自己记账，总部只看得到总数。把账目汇起来，能分科目、逐店看清。';
    return out;
  }
  var prior = days.slice(Math.max(0, days.length - 1 - 7), days.length - 1);
  if (!prior.length) { out.note = '账目才记了 1 天，还比不出涨跌；多记几天再来看。'; return out; }
  _DG_ACCTS.forEach(function (def) {
    var latestC = _dgAcctC(latest, def.acct, def.dir);
    var avgC = prior.reduce(function (n, d) { return n + _dgAcctC(d, def.acct, def.dir); }, 0) / prior.length;
    if (latestC === 0 && avgC === 0) {
      out.accounts.push({ acct: def.acct, label: def.label, latestYuan: null, avgYuan: null, deltaPct: null,
        text: def.label + '：暂无记录' });
      return;
    }
    var pct = avgC > 0 ? Math.round((latestC - avgC) / avgC * 100) : null;
    out.accounts.push({ acct: def.acct, label: def.label,
      latestYuan: Math.round(latestC / 100), avgYuan: Math.round(avgC / 100), deltaPct: pct,
      text: def.label + '这天 ' + _dgMoney(latestC / 100) + '，此前 ' + prior.length + ' 天日均 ' +
        _dgMoney(avgC / 100) + (pct == null ? '（平日没有，这天新出现的）'
          : pct === 0 ? '，跟平日打平' : '，' + (pct > 0 ? '涨了' : '跌了') + '约 ' + Math.abs(pct) + '%') });
  });
  if (pf.level >= 2) {
    var stores = _dgStores();
    var byCity = {};
    stores.forEach(function (s) { if (s.city && _dgNum(s.revenue) != null) (byCity[s.city] = byCity[s.city] || []).push(s); });
    Object.keys(byCity).forEach(function (city) {
      var l = byCity[city];
      if (l.length < 3) return;
      var sorted = l.map(function (s) { return s.revenue; }).sort(function (a, b) { return a - b; });
      var med = sorted.length % 2 ? sorted[(sorted.length - 1) / 2]
        : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      if (!(med > 0)) return;
      l.forEach(function (s) {
        if (s.revenue < med * 0.6) {
          out.stores.push({ storeId: s.id, name: _dgStoreName(s),
            text: _dgStoreName(s) + '今日营收 ' + _dgMoney(s.revenue) + '，只有' + city + '中间那家（' +
              _dgMoney(med) + '）的 ' + Math.round(s.revenue / med * 100) + '%' +
              ((_dgNum(s.health) != null) ? '，健康 ' + s.health + ' 分' : '，健康暂无记录') });
        }
      });
    });
    stores.forEach(function (s) {
      if (_dgNum(s.health) != null && s.health < 60) {
        out.stores.push({ storeId: s.id, name: _dgStoreName(s),
          text: _dgStoreName(s) + '健康只剩 ' + s.health + ' 分，再拖下去客人要跑' });
      }
    });
    if (!out.stores.length) out.note = '逐店看了一遍，没有哪家店明显掉队。';
  }
  if (pf.level >= 3) {
    /* 依据：优先借 databoard 的异动说明（同一本账、同一口径），
     * 没加载就用本文件现算的食材占比与不健康门店作依据。 */
    var reasons = [];
    try {
      if (typeof dbAnomalies === 'function') {
        var anom = dbAnomalies();
        (anom.account || []).forEach(function (a) {
          reasons.push(a.verdict + '。' + (a.reasons || []).join('；'));
        });
      }
    } catch (e) {}
    if (!reasons.length) {
      var revL = _dgAcctC(latest, 'rev_store', 'inC');
      var foodL = _dgAcctC(latest, 'food', 'outC');
      if (revL > 0 && foodL > 0) reasons.push('食材占营收约 ' + Math.round(foodL / revL * 100) + '%，盯紧这个数，涨过头利润就薄了。');
      var sick = _dgStores().filter(function (s) { return _dgNum(s.health) != null && s.health < 70; });
      if (sick.length) reasons.push('有 ' + sick.length + ' 家店健康低于 70 分（' +
        sick.slice(0, 3).map(function (s) { return _dgStoreName(s) + ' ' + s.health + ' 分'; }).join('、') + '），生意容易被拖住。');
    }
    out.reasons = reasons;
    if (!reasons.length && !out.note) out.note = '最近一天的账没有涨跌特别大的项，暂时追不到要紧的缘故。';
  }
  return out;
}

/* ================= 3) 选址参谋 ================= */
function dgSiteCandidates() {
  try {
    if (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES && typeof PLAN_CITIES === 'object') {
      return Object.keys(PLAN_CITIES).map(function (city) {
        return { city: city, areas: Array.isArray(PLAN_CITIES[city]) ? PLAN_CITIES[city].slice() : [] };
      });
    }
  } catch (e) {}
  return [];
}
function _dgAreaFacts(city, area) {
  try {
    if (typeof cityAreaFacts === 'function') {
      var f = cityAreaFacts(city, area) || {};
      return { flow: _dgNum(f.flow), comp: _dgNum(f.comp), spend: _dgNum(f.spend), trade: f.trade || null };
    }
  } catch (e) {}
  return { flow: null, comp: null, spend: null, trade: null };
}
function _dgRentPerSqm() {
  try {
    if (typeof CITY_ENTRY_PARAMS !== 'undefined' && CITY_ENTRY_PARAMS && _dgNum(CITY_ENTRY_PARAMS.rentPerSqm) > 0) {
      return CITY_ENTRY_PARAMS.rentPerSqm;
    }
  } catch (e) {}
  return DG_RENT_PER_SQM;
}
/* 请参谋摸底：先验位置与现金，真扣 ¥8,000，报告留档。分数只算查得到
 * 的部分（客流/同行查不到就标暂无、权重让给租金与离自家店远近），
 * 只给建议，绝不自动开店。 */
function dgAssessSite(city, area, kind, areaSqm) {
  city = String(city || '').trim(); area = String(area || '').trim();
  if (!city || !area) return { ok: false, reason: '先选一座城、一个商圈，参谋才好去摸底。' };
  var cands = dgSiteCandidates();
  if (cands.length) {
    var hit = cands.filter(function (c) { return c.city === city; })[0];
    if (!hit) return { ok: false, reason: city + '还不在我们的版图打算里，参谋没法去。' };
    if (hit.areas.indexOf(area) < 0) return { ok: false, reason: area + '不在' + city + '的候选商圈里。' };
  }
  var cash = _dgCash();
  if (cash == null || cash < DG_SITE_FEE) {
    return { ok: false, reason: '账上现金不够：请参谋摸底一趟要 ' + _dgMoney(DG_SITE_FEE) + '，账上只有 ' + _dgMoney(cash) + '。' };
  }
  if (!_dgSpend(DG_SITE_FEE, '请选址参谋去' + city + area + '摸底', 'site-' + city + '-' + area, 'misc')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var sqm = (_dgNum(areaSqm) > 0) ? Math.round(areaSqm) : 120;
  var rentMonthly = sqm * _dgRentPerSqm();
  var facts = _dgAreaFacts(city, area);
  var ownInCity = _dgStores().filter(function (s) { return s.city === city; });
  /* 同城自家店的平均今日营收（有记录才算），给租金压力一个真实参照 */
  var ownRev = ownInCity.filter(function (s) { return _dgNum(s.revenue) > 0; });
  var ownAvgRev = ownRev.length ? ownRev.reduce(function (n, s) { return n + s.revenue; }, 0) / ownRev.length : null;
  var parts = [];
  if (facts.flow != null) {
    parts.push({ key: 'flow', label: '商圈客流', score: Math.round(_dgClamp(facts.flow / 128000 * 100, 5, 100)),
      text: '商圈日客流约 ' + (facts.flow / 10000).toFixed(1) + ' 万人' +
        (facts.spend != null ? '，人均消费约 ' + _dgMoney(facts.spend) : '') });
  } else {
    parts.push({ key: 'flow', label: '商圈客流', score: null, text: '商圈客流暂无，签约前要实地蹲点数人头' });
  }
  if (facts.comp != null) {
    parts.push({ key: 'comp', label: '同行多少', score: Math.round(_dgClamp(100 - facts.comp * 0.35, 5, 100)),
      text: '这个商圈里同行有 ' + facts.comp + ' 家' });
  } else {
    parts.push({ key: 'comp', label: '同行多少', score: null, text: '同行家数暂无，要到街面上数一遍才知道' });
  }
  var rentRef = ownAvgRev ? ownAvgRev * 30 : 6500 * 30;
  var rentBurden = rentMonthly / rentRef;
  parts.push({ key: 'rent', label: '租金压力', score: Math.round(_dgClamp(110 - rentBurden * 400, 5, 100)),
    text: sqm + '㎡ 预计月租 ' + _dgMoney(rentMonthly) +
      (ownAvgRev ? '，约占自家' + city + '门店平均月营收的 ' + Math.round(rentBurden * 100) + '%'
                 : '（自家在' + city + '还没有营收记录可比，租金轻重暂无参照）') });
  var ownScore = ownInCity.length === 0 ? 85 : ownInCity.length <= 2 ? 75 : ownInCity.length <= 5 ? 55 : 40;
  parts.push({ key: 'own', label: '离自家店远近', score: ownScore,
    text: ownInCity.length ? '自家在' + city + '已有 ' + ownInCity.length + ' 家店，新店会跟自家店分客人'
                            : '自家在' + city + '还没有店，不用担心跟自己抢客人' });
  var weights = { flow: 35, comp: 25, rent: 20, own: 20 };
  var wSum = 0, sSum = 0;
  parts.forEach(function (p) { if (p.score != null) { wSum += weights[p.key]; sSum += p.score * weights[p.key]; } });
  var score = wSum ? Math.round(sSum / wSum) : null;
  var partial = facts.flow == null || facts.comp == null;
  var grade = score == null ? '暂无' : score >= 80 ? '值得先看' : score >= 65 ? '可以谈' : score >= 50 ? '谨慎' : '先放一放';
  var risks = [];
  if (facts.comp != null && facts.comp >= 150) risks.push('同行太多，客人选择太多，新店容易被淹没。');
  if (facts.flow != null && facts.flow < 50000) risks.push('商圈不算热闹，靠回头客撑，开店前先想好留客的法子。');
  if (rentBurden > 0.12) risks.push('租金不低，营收跟不上时租金先把利润吃掉。');
  if (partial) risks.push('客流或同行数暂无，这个分数只算了查得到的部分，签约前务必实地看。');
  var advice = (score == null ? area + '查得到的太少，先别定。'
    : score >= 80 ? area + '可以作为' + city + '的首选位置，先去谈铺位。'
    : score >= 65 ? area + '能谈，但租金和租期要压一压再签。'
    : score >= 50 ? area + '先别急着定，再看看同城其他商圈。'
    : area + '暂时不建议，换个商圈再请参谋看。') +
    '报告只是建议，要开店去扩张那边自己立项。';
  var d = _dgEnsure();
  d.seq += 1;
  var rec = { id: 'site-' + d.seq, day: _dgToday(), city: city, area: area,
    kind: kind ? String(kind) : '', areaSqm: sqm, fee: DG_SITE_FEE,
    flow: facts.flow, comp: facts.comp, spend: facts.spend, trade: facts.trade,
    rentMonthly: rentMonthly, ownInCity: ownInCity.length,
    ownAvgRev: ownAvgRev ? Math.round(ownAvgRev) : null,
    score: score, grade: grade, partial: partial, parts: parts, risks: risks, advice: advice };
  d.siteReports.unshift(rec);
  if (d.siteReports.length > DG_SITE_REPORT_CAP) d.siteReports.length = DG_SITE_REPORT_CAP;
  _dgLog(d, '选址参谋看完' + city + area + '：' + grade + (score != null ? '（' + score + ' 分）' : '') + '，报告留档了。');
  _dgBump();
  return { ok: true, report: rec };
}
function dgSiteReports() {
  var d = _dgPeek();
  return (d && Array.isArray(d.siteReports)) ? d.siteReports.slice() : [];
}
/* 与扩张立项衔接：只把报告里的位置信息递过去，不替玩家立项。 */
function dgSiteHandoff(reportId) {
  var rec = dgSiteReports().filter(function (r) { return r && String(r.id) === String(reportId); })[0] || null;
  if (!rec) return { ok: false, reason: '没有这份报告。' };
  return { ok: true, city: rec.city, area: rec.area, kind: rec.kind || '', score: rec.score,
    grade: rec.grade, partial: rec.partial,
    note: '拿着这份报告去扩张那边立项：' + rec.city + ' · ' + rec.area +
      (rec.score != null ? '，参谋给了 ' + rec.score + ' 分（' + rec.grade + '）' : '') +
      (rec.partial ? '；客流或同行数暂无，立项前先实地看一趟。' : '。') };
}

/* ================= 总览 / 欠费 / 日界推进 ================= */
function dgOverview() {
  var d = _dgPeek();
  var stores = _dgStores();
  var built = 0, building = 0, maintPerDay = 0, bookValue = 0;
  stores.forEach(function (s) {
    var info = dgStoreEquip(s.id);
    if (!info) return;
    info.items.forEach(function (it) {
      if (it.state === 'done') { built++; maintPerDay += it.maintPerDay; bookValue += it.bookValue || 0; }
      else if (it.state === 'building') building++;
    });
  });
  var pf = dgPlatform();
  return {
    started: !!d, storeCount: stores.length,
    equipBuilt: built, equipBuilding: building, maintPerDay: maintPerDay, bookValue: bookValue,
    platform: pf, govPerDay: pf.govPerDay,
    dailyCost: maintPerDay + pf.govPerDay,
    arrears: d ? Math.round(d.arrears || 0) : 0,
    suspended: !!(d && d.arrears > 0),
    siteReportCount: dgSiteReports().length,
    completeness: dgDataCompleteness()
  };
}
/* 补交欠费：真扣，扣多少算多少；欠费清了设备才重新出力。 */
function dgPayArrears() {
  var d = _dgPeek();
  if (!d || !(d.arrears > 0)) return { ok: false, reason: '没有欠着的维护费。' };
  var cash = _dgCash();
  var pay = Math.min(Math.round(d.arrears), Math.max(0, Math.floor(cash || 0)));
  if (pay <= 0) return { ok: false, reason: '账上没钱补交，先回款再说。' };
  if (!_dgSpend(pay, '补交设备维护与账目整理欠费', 'arrears', 'misc')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  d.arrears = Math.round(d.arrears) - pay;
  _dgLog(d, '补交了 ' + _dgMoney(pay) + ' 欠费' + (d.arrears > 0 ? '，还欠 ' + _dgMoney(d.arrears) + '。' : '，欠费清了，设备重新出力。'));
  _dgBump();
  return { ok: true, paid: pay, arrears: d.arrears };
}
/* 日界推进（集成组在日界挂载）：完工、按日扣维护费与账目整理费、
 * 记折旧。幂等：同一天重复调不重复扣；跨多天一次补齐。没落键
 * （玩家从没动过）直接返回，开局零变化。钱不够时能付多少付多少，
 * 剩下的记欠费，欠费期间设备不出力（digitalStoreEffect 全为 0）。 */
function digitalV249Tick(day) {
  var d = _dgPeek();
  if (!d) return { changed: false, reason: 'not-started' };
  day = (_dgNum(day) != null) ? Math.round(day) : _dgDay();
  var last = (_dgNum(d.lastDay) != null) ? Math.round(d.lastDay) : day;
  if (day <= last) return { changed: false, reason: 'already' };
  var events = [];
  /* 完工：设备与账目汇聚 */
  Object.keys(d.equip || {}).forEach(function (storeKey) {
    var per = d.equip[storeKey] || {};
    Object.keys(per).forEach(function (equipId) {
      var rec = per[equipId];
      var def = _dgEquipDef(equipId);
      if (rec && rec.state === 'building' && rec.doneDay <= day) {
        rec.state = 'done'; rec.builtDay = rec.doneDay;
        var store = _dgStores().filter(function (s) { return String(s.id) === storeKey; })[0];
        events.push((store ? _dgStoreName(store) : '一家门店') + '的' + (def ? def.label : '设备') + '装好了，开始出力。');
      }
    });
  });
  if (d.platform && _dgNum(d.platform.buildingTo) != null && d.platform.doneDay != null && d.platform.doneDay <= day) {
    d.platform.level = d.platform.buildingTo;
    d.platform.sinceDay = d.platform.doneDay;
    d.platform.buildingTo = null; d.platform.doneDay = null;
    events.push('账目汇聚走到「' + DG_PLATFORM[d.platform.level].label + '」，能看清的账更细了。');
  }
  /* 按日费用与折旧：只算 (last, day] 这段日子里已经装好/已落定的 */
  var due = 0;
  Object.keys(d.equip || {}).forEach(function (storeKey) {
    var per = d.equip[storeKey] || {};
    Object.keys(per).forEach(function (equipId) {
      var rec = per[equipId];
      var def = _dgEquipDef(equipId);
      if (!rec || !def || rec.state !== 'done' || _dgNum(rec.builtDay) == null) return;
      var activeDays = Math.max(0, day - Math.max(last, rec.builtDay));
      if (!activeDays) return;
      due += def.maintPerDay * activeDays;
      var depCap = rec.cost * (100 - DG_RESIDUAL_PCT) / 100;
      rec.accumDep = Math.min(depCap, (rec.accumDep || 0) + rec.cost / (def.lifeYears * 365) * activeDays);
    });
  });
  /* 整理费按档位分段：落定之前按旧档、落定之后按新档，不多收不少收 */
  var pf = dgPlatform();
  var govSwitch = (d.platform && _dgNum(d.platform.sinceDay) != null) ? d.platform.sinceDay : null;
  if (govSwitch != null && govSwitch > last && govSwitch <= day && pf.level > 0) {
    due += DG_PLATFORM[pf.level - 1].govPerDay * (govSwitch - last);
    due += pf.govPerDay * (day - govSwitch);
  } else if (pf.govPerDay > 0) {
    var govFrom = Math.max(last, govSwitch != null ? govSwitch : last);
    due += pf.govPerDay * Math.max(0, day - govFrom);
  }
  due = Math.round(due);
  var paid = 0;
  if (due > 0) {
    var cash = _dgCash();
    paid = Math.min(due, Math.max(0, Math.floor(cash || 0)));
    if (paid > 0 && !_dgSpend(paid, '设备维护与账目整理', 'daily', 'misc')) paid = 0;
    if (paid < due) {
      d.arrears = Math.round(d.arrears || 0) + (due - paid);
      events.push('维护费没付齐，欠下 ' + _dgMoney(due - paid) + '，欠费期间新设备不出力，先补交再说。');
    }
  }
  d.lastDay = day;
  events.forEach(function (t) { _dgLog(d, t); });
  _dgBump();
  return { changed: true, day: day, days: day - last, due: due, paid: paid,
    arrears: Math.round(d.arrears || 0), events: events };
}
/* 读档后自愈：残缺字段清掉/补齐，合法记录原样保留；没这个键什么都不做。 */
function digitalRestore() {
  var st = _dgState();
  if (!st || !st.digital) return false;
  if (typeof st.digital !== 'object' || Array.isArray(st.digital)) { delete st.digital; return true; }
  var d = st.digital;
  var storeIds = {};
  _dgStores().forEach(function (s) { storeIds[String(s.id)] = 1; });
  if (!d.equip || typeof d.equip !== 'object' || Array.isArray(d.equip)) d.equip = {};
  Object.keys(d.equip).forEach(function (storeKey) {
    if (!storeIds[storeKey] || !d.equip[storeKey] || typeof d.equip[storeKey] !== 'object') { delete d.equip[storeKey]; return; }
    Object.keys(d.equip[storeKey]).forEach(function (equipId) {
      var rec = d.equip[storeKey][equipId];
      if (!_dgEquipDef(equipId) || !rec || typeof rec !== 'object' ||
          (rec.state !== 'building' && rec.state !== 'done') || !(_dgNum(rec.cost) > 0)) {
        delete d.equip[storeKey][equipId]; return;
      }
      if (rec.state === 'building' && _dgNum(rec.doneDay) == null) delete d.equip[storeKey][equipId];
      if (rec.state === 'done' && _dgNum(rec.builtDay) == null) rec.builtDay = _dgDay();
      if (_dgNum(rec.accumDep) == null || rec.accumDep < 0) rec.accumDep = 0;
    });
    if (!Object.keys(d.equip[storeKey]).length) delete d.equip[storeKey];
  });
  if (!d.platform || typeof d.platform !== 'object') d.platform = { level: 0, buildingTo: null, doneDay: null, sinceDay: null };
  d.platform.level = _dgClamp(Math.round(_dgNum(d.platform.level) || 0), 0, DG_PLATFORM.length - 1);
  if (_dgNum(d.platform.buildingTo) == null || d.platform.buildingTo <= d.platform.level ||
      d.platform.buildingTo >= DG_PLATFORM.length || _dgNum(d.platform.doneDay) == null) {
    d.platform.buildingTo = null; d.platform.doneDay = null;
  }
  if (!Array.isArray(d.siteReports)) d.siteReports = [];
  d.siteReports = d.siteReports.filter(function (r) {
    return r && typeof r === 'object' && r.city && r.area;
  }).slice(0, DG_SITE_REPORT_CAP);
  if (_dgNum(d.arrears) == null || d.arrears < 0) d.arrears = 0;
  if (_dgNum(d.lastDay) == null) d.lastDay = _dgDay();
  if (_dgNum(d.seq) == null) d.seq = d.siteReports.length;
  if (!Array.isArray(d.log)) d.log = [];
  return true;
}

/* ================= 界面（集成组挂载：按钮 data-dg-* 由宿主页面接线） ================= */
function digitalHTML() {
  var ov = dgOverview();
  var stores = _dgStores();
  var h = '<div class="miniCard glass" style="margin-top:12px"><h4>门店换新设备</h4>';
  h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '给门店装自助点餐机、智能后厨、智能排班，少用人手、出餐更快、上错菜更少。' +
    '装的时候要花钱、要等工期，装好后每天还要付维护费。' +
    (ov.equipBuilt || ov.equipBuilding
      ? '眼下装好了 ' + ov.equipBuilt + ' 样' + (ov.equipBuilding ? '，还有 ' + ov.equipBuilding + ' 样在装' : '') +
        '，设备账面还值 ' + _dgMoney(ov.bookValue) + '，每天维护与账目整理共 ' + _dgMoney(ov.dailyCost) + '。'
      : '眼下还没有一家店装过，先挑一家试试。') + '</div>';
  if (ov.arrears > 0) {
    h += '<div style="font-size:12.5px;font-weight:800;color:#FF9D9D;line-height:1.7;margin-top:6px">' +
      '欠着 ' + _dgMoney(ov.arrears) + ' 维护费，新设备暂时不出力。' +
      '<button class="actBtn" style="min-height:44px;margin-left:8px" data-dg-pay-arrears="1">补交欠费</button></div>';
  }
  if (!stores.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">还没有门店档案，暂无可装的店。</div>';
  } else {
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + DG_EQUIP.map(function (def) {
      return '<button class="actBtn" style="min-height:44px" data-dg-batch="' + def.id + '">所有店一起装' + _dgEsc(def.label) + '</button>';
    }).join('') + '</div>';
    h += stores.map(function (s) {
      var info = dgStoreEquip(s.id);
      var eff = digitalStoreEffect(s.id);
      var effText = eff.active.length
        ? '眼下这家店：少用人手约 ' + eff.laborSavePct + '%、出餐快约 ' + eff.speedPct + '%、上错菜少约 ' + eff.errorCutPct + '%。'
        : (eff.suspended ? '欠费期间，这家店的新设备不出力。' : '这家店还没有装好的新设备。');
      return '<div style="border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:10px 12px;margin-top:8px">' +
        '<div style="font-weight:900">' + _dgEsc(_dgStoreName(s)) +
        (s.city ? ' <small style="color:var(--mut)">' + _dgEsc(s.city) + '</small>' : '') + '</div>' +
        '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6">' + _dgEsc(effText) + '</div>' +
        info.items.map(function (it) {
          var right = it.state === 'done'
            ? '已装好 · 账面还值 ' + _dgMoney(it.bookValue) + ' · 每天维护 ' + _dgMoney(it.maintPerDay)
            : it.state === 'building'
              ? '正在装，还剩 ' + it.daysLeft + ' 天'
              : '<button class="actBtn" style="min-height:44px" data-dg-equip="' + _dgEsc(s.id) + ':' + it.equipId + '">装' +
                _dgEsc(it.label) + ' ' + _dgMoney(it.cost) + ' · ' + it.buildDays + ' 天装好</button>';
          return '<div class="kvR"><span><b>' + _dgEsc(it.label) + '</b> <small style="color:var(--mut)">' +
            _dgEsc(it.desc) + '</small></span><span>' + right + '</span></div>';
        }).join('') + '</div>';
    }).join('');
  }
  /* 账目汇聚 */
  var pf = ov.platform;
  var an = dgAnalysis();
  h += '<h4 style="margin-top:16px">全公司账目汇到一处</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '眼下是「' + _dgEsc(pf.label) + '」：' + _dgEsc(pf.desc) + ' ' + _dgEsc(ov.completeness.text) +
    (pf.govPerDay ? '整理账目每天花 ' + _dgMoney(pf.govPerDay) + '。' : '') + '</div>';
  if (pf.building) {
    h += '<div style="font-size:12.5px;font-weight:800;line-height:1.7;margin-top:6px">正在往「' +
      _dgEsc(pf.building.label) + '」走，还剩 ' + pf.building.daysLeft + ' 天落定。</div>';
  } else if (pf.next) {
    h += '<div style="margin-top:8px"><button class="actBtn blue" style="min-height:44px" data-dg-platform="1">' +
      '走到「' + _dgEsc(pf.next.label) + '」 ' + _dgMoney(pf.next.cost) + ' · ' + pf.next.buildDays +
      ' 天落定 · 之后每天整理费 ' + _dgMoney(pf.next.govPerDay) + '</button>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6;margin-top:4px">' + _dgEsc(pf.next.desc) + '</div></div>';
  }
  if (an.totals) h += '<div class="kvR"><span>' + _dgEsc(an.totals.text) + '</span></div>';
  h += an.accounts.map(function (a) {
    return '<div class="kvR"><span>' + _dgEsc(a.text) + '</span></div>';
  }).join('');
  h += an.stores.map(function (s) {
    return '<div class="kvR"><span>' + _dgEsc(s.text) + '</span></div>';
  }).join('');
  if (an.reasons && an.reasons.length) {
    h += an.reasons.map(function (r) {
      return '<div class="kvR"><span>' + _dgEsc(r) + '</span></div>';
    }).join('');
  }
  if (an.note) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _dgEsc(an.note) + '</div>';
  }
  /* 选址参谋 */
  var cands = dgSiteCandidates();
  h += '<h4 style="margin-top:16px">选址参谋</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '花 ' + _dgMoney(DG_SITE_FEE) + ' 请参谋去候选商圈摸底：客流、同行、租金、离自家店远近都看一遍，' +
    '查不到的如实说暂无。报告只给建议，要开店去扩张那边自己立项。</div>';
  if (!cands.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">候选商圈暂无，参谋没地方去。</div>';
  } else {
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">' +
      '<select id="dgSiteCity" style="min-height:44px">' + cands.map(function (c) {
        return '<option value="' + _dgEsc(c.city) + '">' + _dgEsc(c.city) + '</option>';
      }).join('') + '</select>' +
      '<select id="dgSiteArea" style="min-height:44px">' + cands[0].areas.map(function (a) {
        return '<option value="' + _dgEsc(a) + '">' + _dgEsc(a) + '</option>';
      }).join('') + '</select>' +
      '<button class="actBtn blue" style="min-height:44px" data-dg-site="1">请参谋去看看 ' + _dgMoney(DG_SITE_FEE) + '</button></div>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6">换城市后，商圈名单跟着换（宿主页面接线）。</div>';
  }
  var reports = dgSiteReports();
  if (reports.length) {
    h += reports.slice(0, 6).map(function (r) {
      return '<div style="border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:10px 12px;margin-top:8px">' +
        '<div style="font-weight:900">' + _dgEsc(r.city) + ' · ' + _dgEsc(r.area) +
        (r.score != null ? ' <small style="color:var(--mut)">' + r.score + ' 分 · ' + _dgEsc(r.grade) + '</small>' : ' <small style="color:var(--mut)">暂无分数</small>') + '</div>' +
        (r.parts || []).map(function (p) {
          return '<div class="kvR"><span>' + _dgEsc(p.label) + '：' + _dgEsc(p.text) + '</span></div>';
        }).join('') +
        (r.risks || []).map(function (t) {
          return '<div class="kvR"><span>' + _dgEsc(t) + '</span></div>';
        }).join('') +
        '<div style="font-size:12.5px;font-weight:800;line-height:1.7;margin-top:4px">' + _dgEsc(r.advice) + '</div>' +
        '<button class="actBtn" style="min-height:44px;margin-top:6px" data-dg-handoff="' + _dgEsc(r.id) + '">拿这份报告去扩张立项</button></div>';
    }).join('');
  } else {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">还没有请参谋看过地方，报告会留在这里。</div>';
  }
  h += '<div id="dgMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 databoard.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.digitalOverview) {
      GAME.sel.digitalOverview = dgOverview;
      GAME.sel.digitalStoreEffect = digitalStoreEffect;
      GAME.sel.digitalAnalysis = dgAnalysis;
      GAME.sel.digitalSiteReports = dgSiteReports;
    }
    if (GAME.mut && !GAME.mut.digital) {
      GAME.mut.digital = { startEquip: dgStartEquip, startEquipBatch: dgStartEquipBatch,
        upgradePlatform: dgUpgradePlatform, assessSite: dgAssessSite,
        siteHandoff: dgSiteHandoff, payArrears: dgPayArrears };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/digital.js，建议放在 expand.js /
 *    citystats.js / databoard.js 区块之后（只依赖 GAME，其余全守卫）。
 *    全局名：DG_EQUIP / DG_PLATFORM / dg* 函数 / digitalStoreEffect /
 *    digitalV249Tick / digitalRestore / digitalHTML。
 * 2) 日界 tick：在日界推进处调 digitalV249Tick(day)（幂等、跨天补齐；
 *    玩家没动过时零变化）。效果出口：经营结算只读
 *    digitalStoreEffect(storeId) 的 laborSavePct / speedPct /
 *    errorCutPct（已封顶、欠费为 0），不要在别处再补一份节省的钱。
 * 3) save.js 恢复段加一行（同 databoard 手法，format 仍为 1）：
 *      if (g && g.digital) { try { GAME.state.digital = _saveClone(g.digital);
 *        if (typeof digitalRestore === 'function') digitalRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.digital 一个（equip / platform /
 *    siteReports / arrears / lastDay / seq / log 全在里面）。不加这一行，
 *    设备与报告只在本次打开期间有效，读档回开局样子（不丢档、不报错）。
 * 4) 界面挂载：信息技术中心工作台（首选）或 CEO 总览拼 digitalHTML()；
 *    宿主给 [data-dg-equip="店id:设备id"] / [data-dg-batch] /
 *    [data-dg-platform] / [data-dg-pay-arrears] / [data-dg-site] /
 *    [data-dg-handoff] 接点击，分别调 GAME.mut.digital.startEquip /
 *    .startEquipBatch / .upgradePlatform / .payArrears /
 *    .assessSite(城市, 商圈)（读 #dgSiteCity / #dgSiteArea 的值，城市
 *    切换时按 dgSiteCandidates() 刷新商圈名单）/ .siteHandoff(id)
 *    （把返回的城市商圈带去扩张立项页，不自动立项），之后重渲染本
 *    卡片，失败时把 reason 写进 #dgMsg。 */
