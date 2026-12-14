/* ================= 品牌出海预备（sandbox/overseas.js）v2.54 =================
 * 老板亲手一步步往海外走，本文件只做「预备」，不编假开业：
 *  1) 海外市场调研：新加坡 / 曼谷 / 吉隆坡 / 悉尼四个候选市场，
 *     调研一家真扣 ¥120,000、真等 30 天，到了日子才出报告。报告里
 *     的市场规模、租金、竞争、口味适配都是确定性估算（同一市场同一
 *     轮次算出来一样），界面明示「调研估算」，不冒充真实统计。
 *     报告出来后隔 90 天可以再调研一轮刷新估算，照样真扣费真等。
 *  2) 海外首店筹备：只能选已经调研完的市场。分四步走——选址谈判、
 *     证照办理、装修筹备、团队招募培训，每一步都由老板亲手点开，
 *     点开时真扣那一步的钱、真等那一步的天数；走着的一步可以暂停
 *     （剩下的天数留着，恢复后接着等，不再扣钱），整件事可以放弃
 *     （已经花掉的钱不退，界面明说）。四步全走完，状态停在
 *     「筹备完成，待择日开业」：不自动开业、不进门店名单、
 *     不产生任何海外营收——开业是以后版本的事，这里不假装。
 *  3) 跨境供应链：给筹备中（或已筹备完成待开业）的海外首店搭一条
 *     线路，冷链海运 / 冷链空运两档，搭建费真扣、月维护费每 30 天
 *     真扣；可以停用，停用后不再扣维护费，恢复时先付一个月维护费
 *     再接着走（免得停停开开白占便宜）。关税与运费只给估算并明示
 *     估算的算法（按每月约 ¥300,000 货值估），眼下没有真货在走，
 *     这两笔不从账上扣，开业后按实际货量另算。这是往外送货的账，
 *     与进口原料那边的账分开记，不双计。
 * 现金不够时整笔拒绝、什么都不改（连状态键都不落）；所有事都得
 * 老板亲手开启，默认开局零变化。状态挂 GAME.state.overseas，
 * 第一次动手才落键；只读与渲染不落键、不动现金；旧档没有这个键
 * 照常读（overseasRestore 自愈残缺字段）。日界推进走
 * overseasV254Tick(day)，幂等；没这个键时直接返回、零变化。
 * 界面文案只写游戏世界里的事（调研、筹备、线路、钱和日子），
 * 不写实现说法。加载位置建议：store.js 之后即可，其余全守卫。
 */

/* ---- 候选市场：报告估算的底数（调研估算，不是真实统计） ---- */
var OVERSEAS_RESEARCH_COST = 120000;  // 调研一家市场真扣这么多
var OVERSEAS_RESEARCH_DAYS = 30;      // 调研真等这么多天
var OVERSEAS_RESEARCH_COOLDOWN = 90;  // 报告出来后隔这么多天才能再调研刷新
var OVERSEAS_MARKETS = [
  { id: 'singapore', name: '新加坡', sizeYi: 420, rentMonth: 98000, competition: 78,
    competitionLabel: '很挤', tasteFit: 82, laborMonth: 26000, tariffRate: 0.02, freightFactor: 1,
    note: '华人多、口味好接，铺面贵，旁边全是老牌子。' },
  { id: 'bangkok', name: '曼谷', sizeYi: 310, rentMonth: 46000, competition: 64,
    competitionLabel: '偏挤', tasteFit: 76, laborMonth: 11000, tariffRate: 0.08, freightFactor: 0.9,
    note: '游客多、夜市旺，口味要往酸辣上靠一靠。' },
  { id: 'kualalumpur', name: '吉隆坡', sizeYi: 240, rentMonth: 42000, competition: 58,
    competitionLabel: '还算宽松', tasteFit: 84, laborMonth: 13000, tariffRate: 0.06, freightFactor: 0.95,
    note: '华人多、口味最对路，铺面和人工都便宜些。' },
  { id: 'sydney', name: '悉尼', sizeYi: 380, rentMonth: 88000, competition: 70,
    competitionLabel: '偏挤', tasteFit: 68, laborMonth: 30000, tariffRate: 0.05, freightFactor: 1.6,
    note: '路途最远、人工最贵，口味要慢慢养。' }
];
/* ---- 首店筹备四步：每步真扣费、真耗时，老板亲手点开 ---- */
var OVERSEAS_STAGES = [
  { id: 'site',    label: '选址谈判',     cost: 180000, days: 20,
    desc: '看铺面、谈租金和租期，把位置先定下来。' },
  { id: 'license', label: '证照办理',     cost: 90000,  days: 25,
    desc: '公司、餐饮许可、卫生这些手续一趟趟办齐。' },
  { id: 'fitout',  label: '装修筹备',     cost: 450000, days: 40,
    desc: '量房、出图、订设备，装修的料和工先备好。' },
  { id: 'team',    label: '团队招募培训', cost: 220000, days: 30,
    desc: '招店长和伙计，送到国内老店跟岗学手艺。' }
];
/* ---- 跨境供应链两档：搭建费 + 月维护费真扣，关税运费只估算 ---- */
var OVERSEAS_SUPPLY_MODES = [
  { id: 'sea', label: '冷链海运', buildCost: 260000, monthlyFee: 18000, transitDays: 18,
    freightBase: 28000, desc: '便宜，就是慢，货在海上要走小半个月。' },
  { id: 'air', label: '冷链空运', buildCost: 420000, monthlyFee: 32000, transitDays: 3,
    freightBase: 76000, desc: '快，鲜货损耗小，就是运费和维护都贵。' }
];
var OVERSEAS_SUPPLY_GOODS_MONTH = 300000; // 估算关税时假定的每月货值
var OVERSEAS_LOG_CAP = 60;

function _ovState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _ovDay() { var st = _ovState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _ovNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _ovMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _ovEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _ovMarket(id) {
  for (var i = 0; i < OVERSEAS_MARKETS.length; i++) if (OVERSEAS_MARKETS[i].id === id) return OVERSEAS_MARKETS[i];
  return null;
}
function _ovStage(id) {
  for (var i = 0; i < OVERSEAS_STAGES.length; i++) if (OVERSEAS_STAGES[i].id === id) return OVERSEAS_STAGES[i];
  return null;
}
function _ovMode(id) {
  for (var i = 0; i < OVERSEAS_SUPPLY_MODES.length; i++) if (OVERSEAS_SUPPLY_MODES[i].id === id) return OVERSEAS_SUPPLY_MODES[i];
  return null;
}
function _ovCash() { var st = _ovState(); return st && st.money ? _ovNum(st.money.cash) : null; }
/* 真扣：走公司总账，办不动返回 false、什么都不改。 */
function _ovSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'overseas' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _ovBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
/* 付钱前的整笔检查：现金读不到或不够就拒绝，调用方还没落键、没改状态。 */
function _ovCanPay(amount) {
  var cash = _ovCash();
  return cash != null && cash >= amount;
}
function _ovNoCash(amount, what) {
  return { ok: false, reason: '账上现金不够付' + what + '（要 ' + _ovMoney(amount) +
    '，眼下 ' + _ovMoney(_ovCash()) + '），这笔先不办，什么都没动。' };
}

/* 只读现有状态（不落键）；动手时才 _ovEnsure 落键。 */
function _ovPeek() {
  var st = _ovState();
  return (st && st.overseas && typeof st.overseas === 'object' && !Array.isArray(st.overseas)) ? st.overseas : null;
}
function _ovEnsure() {
  var st = _ovState();
  if (!st) return null;
  if (!st.overseas || typeof st.overseas !== 'object' || Array.isArray(st.overseas)) {
    st.overseas = { research: {}, prep: null, prepHistory: [], supply: null, supplyHistory: [],
      log: [], lastTickDay: _ovDay(), seq: 0 };
  }
  _ovHeal(st.overseas);
  return st.overseas;
}
/* 调研报告的确定性估算：同一市场、同一轮次，算出来永远一样。
 * 刷新轮次只带一点涨落，让新报告和旧报告有个交代。 */
function _ovReport(market, cycle, doneDay) {
  var factors = [1, 1.03, 0.98, 1.05];
  var f = factors[((cycle % 4) + 4) % 4];
  var taste = Math.max(0, Math.min(100, market.tasteFit + (((cycle % 3) + 3) % 3) - (cycle > 0 ? 1 : 0)));
  return {
    marketId: market.id, cycle: cycle, doneDay: doneDay,
    sizeYi: Math.round(market.sizeYi * f),
    rentMonth: Math.round(market.rentMonth * f / 1000) * 1000,
    competition: market.competition, competitionLabel: market.competitionLabel,
    tasteFit: taste, laborMonth: market.laborMonth,
    note: market.note
  };
}
/* 关税与运费估算：按每月货值和线路远近估，只给老板心里有数，
 * 眼下没有真货在走，不从账上扣。 */
function _ovSupplyEstimate(market, mode) {
  return {
    goodsMonth: OVERSEAS_SUPPLY_GOODS_MONTH,
    tariffRate: market.tariffRate,
    tariffMonth: Math.round(OVERSEAS_SUPPLY_GOODS_MONTH * market.tariffRate),
    freightMonth: Math.round(mode.freightBase * market.freightFactor / 1000) * 1000,
    transitDays: mode.transitDays
  };
}
/* 自愈残缺字段（原地修，不新建键）。 */
function _ovHeal(o) {
  if (!o.research || typeof o.research !== 'object' || Array.isArray(o.research)) o.research = {};
  Object.keys(o.research).forEach(function (id) {
    var m = _ovMarket(id), r = o.research[id];
    if (!m || !r || typeof r !== 'object' || Array.isArray(r)) { delete o.research[id]; return; }
    if (r.status !== 'doing' && r.status !== 'done') r.status = r.report ? 'done' : 'doing';
    if (_ovNum(r.startedDay) == null) r.startedDay = _ovDay();
    if (_ovNum(r.doneDay) == null) r.doneDay = r.startedDay + OVERSEAS_RESEARCH_DAYS;
    if (_ovNum(r.cycle) == null || r.cycle < 0) r.cycle = 0;
    r.cycle = Math.floor(r.cycle);
    if (r.status === 'done') {
      if (_ovNum(r.lastDoneDay) == null) r.lastDoneDay = r.doneDay;
      if (!r.report || typeof r.report !== 'object') r.report = _ovReport(m, r.cycle, r.lastDoneDay);
    } else {
      if (_ovNum(r.lastDoneDay) == null) r.lastDoneDay = null;
      if (!r.report || typeof r.report !== 'object') r.report = null;
    }
  });
  if (o.prep != null) {
    var p = o.prep;
    if (!p || typeof p !== 'object' || Array.isArray(p) || !_ovMarket(p.marketId)) {
      o.prep = null;
    } else {
      if (['doing', 'between', 'paused', 'ready', 'abandoned'].indexOf(p.status) < 0) p.status = 'between';
      if (_ovNum(p.stageIndex) == null) p.stageIndex = 0;
      p.stageIndex = Math.max(0, Math.min(OVERSEAS_STAGES.length, Math.floor(p.stageIndex)));
      if (p.status === 'ready') p.stageIndex = OVERSEAS_STAGES.length;
      if (_ovNum(p.startedDay) == null) p.startedDay = _ovDay();
      if (_ovNum(p.spent) == null || p.spent < 0) p.spent = 0;
      if (_ovNum(p.stageStartedDay) == null) p.stageStartedDay = null;
      if (_ovNum(p.stageDoneDay) == null) p.stageDoneDay = null;
      if (_ovNum(p.remainingDays) == null) p.remainingDays = null;
      if (_ovNum(p.readyDay) == null) p.readyDay = null;
      if (!Array.isArray(p.history)) p.history = [];
      p.history = p.history.filter(function (e) {
        return e && typeof e === 'object' && _ovStage(e.stageId);
      });
    }
  }
  if (!Array.isArray(o.prepHistory)) o.prepHistory = [];
  o.prepHistory = o.prepHistory.filter(function (e) {
    return e && typeof e === 'object' && _ovMarket(e.marketId);
  });
  if (o.supply != null) {
    var s = o.supply;
    if (!s || typeof s !== 'object' || Array.isArray(s) || !_ovMarket(s.marketId) || !_ovMode(s.mode)) {
      o.supply = null;
    } else {
      if (['active', 'stopped', 'suspended'].indexOf(s.status) < 0) s.status = 'stopped';
      var mode = _ovMode(s.mode);
      if (_ovNum(s.builtDay) == null) s.builtDay = _ovDay();
      if (_ovNum(s.buildCost) == null) s.buildCost = mode.buildCost;
      if (_ovNum(s.monthlyFee) == null) s.monthlyFee = mode.monthlyFee;
      if (_ovNum(s.nextChargeDay) == null) s.nextChargeDay = s.builtDay + 30;
      if (_ovNum(s.totalPaid) == null || s.totalPaid < 0) s.totalPaid = s.buildCost;
      if (typeof s.stoppedReason !== 'string') s.stoppedReason = '';
    }
  }
  if (!Array.isArray(o.supplyHistory)) o.supplyHistory = [];
  o.supplyHistory = o.supplyHistory.filter(function (e) {
    return e && typeof e === 'object' && _ovMarket(e.marketId) && _ovMode(e.mode);
  });
  if (!Array.isArray(o.log)) o.log = [];
  o.log = o.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (o.log.length > OVERSEAS_LOG_CAP) o.log = o.log.slice(o.log.length - OVERSEAS_LOG_CAP);
  if (_ovNum(o.lastTickDay) == null) o.lastTickDay = _ovDay();
  if (_ovNum(o.seq) == null) o.seq = 0;
  return o;
}
function overseasRestore() {
  var o = _ovPeek();
  if (!o) return false; /* 没这个键就不落键，开局样子照旧 */
  _ovHeal(o);
  return true;
}
function _ovLog(o, day, text, cost) {
  o.seq += 1;
  o.log.push({ id: 'ov' + o.seq, day: day, text: text, cost: Math.round(+cost || 0) });
  if (o.log.length > OVERSEAS_LOG_CAP) o.log.splice(0, o.log.length - OVERSEAS_LOG_CAP);
}

/* ================= 市场调研 ================= */
function overseasStartResearch(marketId) {
  var m = _ovMarket(marketId);
  if (!m) return { ok: false, reason: '没有这个候选市场。' };
  var day = _ovDay();
  var o = _ovPeek();
  var r = o && o.research ? o.research[marketId] : null;
  if (r && r.status === 'doing') {
    return { ok: false, already: true,
      reason: m.name + '正在调研，第 ' + r.doneDay + ' 天出报告，不用重复花钱。' };
  }
  if (r && r.status === 'done' && r.lastDoneDay != null &&
      day < r.lastDoneDay + OVERSEAS_RESEARCH_COOLDOWN) {
    return { ok: false, cooldown: true,
      reason: m.name + '的报告刚出来不久，第 ' + (r.lastDoneDay + OVERSEAS_RESEARCH_COOLDOWN) +
        ' 天之后再调研刷新，眼下先照这份报告看。' };
  }
  if (!_ovCanPay(OVERSEAS_RESEARCH_COST)) return _ovNoCash(OVERSEAS_RESEARCH_COST, m.name + '的市场调研');
  if (!_ovSpend(OVERSEAS_RESEARCH_COST, '海外市场调研：' + m.name)) {
    return { ok: false, reason: '调研费没扣成，这回先不调研，什么都没动。' };
  }
  o = _ovEnsure();
  if (!o) return { ok: false, reason: '眼下还开不了调研。' };
  var cycle = r ? (r.cycle || 0) + 1 : 0;
  o.research[marketId] = { status: 'doing', startedDay: day,
    doneDay: day + OVERSEAS_RESEARCH_DAYS, cycle: cycle,
    lastDoneDay: r ? r.lastDoneDay : null, report: r ? r.report : null };
  _ovLog(o, day, '派人去' + m.name + '做市场调研，花了 ' + _ovMoney(OVERSEAS_RESEARCH_COST) +
    '，第 ' + (day + OVERSEAS_RESEARCH_DAYS) + ' 天出报告。', OVERSEAS_RESEARCH_COST);
  _ovBump();
  return { ok: true, marketId: marketId, cost: OVERSEAS_RESEARCH_COST,
    doneDay: day + OVERSEAS_RESEARCH_DAYS,
    text: m.name + '的调研开始了，花了 ' + _ovMoney(OVERSEAS_RESEARCH_COST) +
      '，第 ' + (day + OVERSEAS_RESEARCH_DAYS) + ' 天出报告。' };
}

/* ================= 首店筹备 ================= */
function _ovPrepActive(o) {
  return !!(o && o.prep && o.prep.status !== 'abandoned');
}
/* 点开筹备的下一步（含第一步）：先验钱、真扣，再记状态。 */
function _ovBeginStage(o, day) {
  var p = o.prep;
  var stage = OVERSEAS_STAGES[p.stageIndex];
  var m = _ovMarket(p.marketId);
  if (!_ovCanPay(stage.cost)) return _ovNoCash(stage.cost, m.name + '首店的「' + stage.label + '」');
  if (!_ovSpend(stage.cost, '海外首店筹备：' + m.name + ' · ' + stage.label)) {
    return { ok: false, reason: '「' + stage.label + '」的钱没扣成，这一步先不开，什么都没动。' };
  }
  p.status = 'doing';
  p.stageStartedDay = day;
  p.stageDoneDay = day + stage.days;
  p.remainingDays = null;
  p.spent += stage.cost;
  p.history.push({ stageId: stage.id, label: stage.label, cost: stage.cost,
    startedDay: day, doneDay: null });
  _ovLog(o, day, m.name + '首店开始「' + stage.label + '」，花了 ' + _ovMoney(stage.cost) +
    '，第 ' + p.stageDoneDay + ' 天办完这一步。', stage.cost);
  _ovBump();
  return { ok: true, marketId: p.marketId, stageId: stage.id, cost: stage.cost,
    doneDay: p.stageDoneDay,
    text: m.name + '首店「' + stage.label + '」开始了，花了 ' + _ovMoney(stage.cost) +
      '，第 ' + p.stageDoneDay + ' 天办完这一步。' };
}
function overseasStartPrep(marketId) {
  var m = _ovMarket(marketId);
  if (!m) return { ok: false, reason: '没有这个候选市场。' };
  var o = _ovPeek();
  var r = o && o.research ? o.research[marketId] : null;
  if (!r || r.status !== 'done' || !r.report) {
    return { ok: false, reason: m.name + '还没调研完，先把市场摸清楚再谈筹备开店。' };
  }
  if (_ovPrepActive(o)) {
    var cur = _ovMarket(o.prep.marketId);
    return { ok: false, already: true,
      reason: o.prep.status === 'ready'
        ? cur.name + '首店已经筹备完成、待择日开业，先把这一家安顿好再说下一家。'
        : cur.name + '首店正在筹备，一次只筹备一家，先把这一家走完。' };
  }
  /* 第一步的钱先验好再落任何状态：现金不够整笔拒绝、零副作用。 */
  var first = OVERSEAS_STAGES[0];
  if (!_ovCanPay(first.cost)) return _ovNoCash(first.cost, m.name + '首店的「' + first.label + '」');
  o = _ovEnsure();
  if (!o) return { ok: false, reason: '眼下还开不了筹备。' };
  if (o.prep && o.prep.status === 'abandoned') {
    o.prepHistory.push(o.prep);
    o.prep = null;
  }
  o.prep = { marketId: marketId, status: 'between', stageIndex: 0,
    startedDay: _ovDay(), spent: 0, stageStartedDay: null, stageDoneDay: null,
    remainingDays: null, readyDay: null, history: [] };
  var res = _ovBeginStage(o, _ovDay());
  if (!res.ok) { o.prep = null; return res; } /* 扣费失败不留半截筹备 */
  return res;
}
function overseasStartNextStage() {
  var o = _ovPeek();
  if (!o || !o.prep) return { ok: false, reason: '眼下没有在筹备的海外首店。' };
  _ovHeal(o);
  var p = o.prep, m = _ovMarket(p.marketId);
  if (p.status === 'ready') return { ok: false, already: true, reason: m.name + '首店已经筹备完成，待择日开业，没有下一步了。' };
  if (p.status === 'abandoned') return { ok: false, reason: m.name + '首店的筹备已经放弃了，想再来得重新开始。' };
  if (p.status === 'doing') {
    var stage = OVERSEAS_STAGES[p.stageIndex];
    return { ok: false, already: true, reason: '「' + stage.label + '」正在办，第 ' + p.stageDoneDay + ' 天办完，办完再开下一步。' };
  }
  if (p.status === 'paused') return { ok: false, reason: '筹备正暂停着，先恢复再往下走。' };
  return _ovBeginStage(o, _ovDay());
}
function overseasPausePrep() {
  var o = _ovPeek();
  if (!o || !o.prep) return { ok: false, reason: '眼下没有在筹备的海外首店。' };
  _ovHeal(o);
  var p = o.prep, m = _ovMarket(p.marketId);
  if (p.status !== 'doing') {
    return { ok: false, reason: p.status === 'paused' ? '筹备已经暂停着了。'
      : '眼下没有正在办的一步，不用暂停——下一步开不开由你说了算。' };
  }
  var day = _ovDay();
  p.remainingDays = Math.max(0, (p.stageDoneDay || day) - day);
  p.status = 'paused';
  var stage = OVERSEAS_STAGES[p.stageIndex];
  _ovLog(o, day, m.name + '首店的「' + stage.label + '」先暂停，还剩 ' + p.remainingDays +
    ' 天的活，恢复后接着办，不再另外花钱。', 0);
  _ovBump();
  return { ok: true, remainingDays: p.remainingDays,
    text: '「' + stage.label + '」暂停了，还剩 ' + p.remainingDays + ' 天，恢复后接着办。' };
}
function overseasResumePrep() {
  var o = _ovPeek();
  if (!o || !o.prep) return { ok: false, reason: '眼下没有在筹备的海外首店。' };
  _ovHeal(o);
  var p = o.prep, m = _ovMarket(p.marketId);
  if (p.status !== 'paused') return { ok: false, reason: '筹备眼下没暂停，不用恢复。' };
  var day = _ovDay();
  var stage = OVERSEAS_STAGES[p.stageIndex];
  p.status = 'doing';
  p.stageDoneDay = day + Math.max(0, p.remainingDays || 0);
  p.remainingDays = null;
  _ovLog(o, day, m.name + '首店的「' + stage.label + '」恢复了，第 ' + p.stageDoneDay + ' 天办完这一步。', 0);
  _ovBump();
  return { ok: true, doneDay: p.stageDoneDay,
    text: '「' + stage.label + '」接着办，第 ' + p.stageDoneDay + ' 天办完。' };
}
function overseasAbandonPrep() {
  var o = _ovPeek();
  if (!o || !o.prep) return { ok: false, reason: '眼下没有在筹备的海外首店。' };
  _ovHeal(o);
  var p = o.prep, m = _ovMarket(p.marketId);
  if (p.status === 'abandoned') return { ok: false, already: true, reason: m.name + '首店的筹备已经放弃过了。' };
  if (p.status === 'ready') {
    return { ok: false, reason: m.name + '首店已经筹备完成、待择日开业，就差临门一脚，不在这里放弃。' };
  }
  var day = _ovDay();
  p.status = 'abandoned';
  p.abandonedDay = day;
  p.remainingDays = null;
  var supplyNote = '';
  if (o.supply && o.supply.marketId === p.marketId && o.supply.status !== 'stopped') {
    o.supply.status = 'stopped';
    o.supply.stoppedReason = '首店筹备放弃，线路跟着停了';
    o.supply.stoppedDay = day;
    supplyNote = '给这家店搭的供应链线路也跟着停了，往后不再扣维护费。';
  }
  _ovLog(o, day, m.name + '首店的筹备放弃了，已经花掉的 ' + _ovMoney(p.spent) +
    ' 不退。' + supplyNote, 0);
  _ovBump();
  return { ok: true, spent: p.spent,
    text: m.name + '首店的筹备放弃了，已经花掉的 ' + _ovMoney(p.spent) + ' 不退。' + supplyNote };
}

/* ================= 跨境供应链 ================= */
function overseasBuildSupply(modeId) {
  var mode = _ovMode(modeId);
  if (!mode) return { ok: false, reason: '没有这一档线路。' };
  var o = _ovPeek();
  if (!o || !o.prep || o.prep.status === 'abandoned') {
    return { ok: false, reason: '先把海外首店的筹备开起来，再给它搭供应链线路。' };
  }
  _ovHeal(o);
  if (o.supply && o.supply.status !== 'stopped') {
    var curMode = _ovMode(o.supply.mode);
    return { ok: false, already: true,
      reason: '已经有一条' + curMode.label + '线路了，先停用它再换。' };
  }
  var m = _ovMarket(o.prep.marketId);
  if (!_ovCanPay(mode.buildCost)) return _ovNoCash(mode.buildCost, m.name + '的' + mode.label + '线路搭建');
  if (!_ovSpend(mode.buildCost, '跨境供应链搭建：' + m.name + ' · ' + mode.label)) {
    return { ok: false, reason: '搭建费没扣成，线路先不搭，什么都没动。' };
  }
  var day = _ovDay();
  if (o.supply) { o.supplyHistory.push(o.supply); o.supply = null; }
  o.supply = { marketId: m.id, mode: mode.id, status: 'active', builtDay: day,
    buildCost: mode.buildCost, monthlyFee: mode.monthlyFee,
    nextChargeDay: day + 30, totalPaid: mode.buildCost, stoppedReason: '', stoppedDay: null };
  var est = _ovSupplyEstimate(m, mode);
  _ovLog(o, day, '给' + m.name + '首店搭好了' + mode.label + '线路，搭建花了 ' +
    _ovMoney(mode.buildCost) + '，往后每 30 天维护费 ' + _ovMoney(mode.monthlyFee) +
    '，下回第 ' + (day + 30) + ' 天扣。', mode.buildCost);
  _ovBump();
  return { ok: true, marketId: m.id, mode: mode.id, buildCost: mode.buildCost,
    monthlyFee: mode.monthlyFee, nextChargeDay: day + 30, estimate: est,
    text: m.name + '的' + mode.label + '线路搭好了，搭建 ' + _ovMoney(mode.buildCost) +
      ' 已付，维护费每 30 天 ' + _ovMoney(mode.monthlyFee) + '。' };
}
function overseasStopSupply() {
  var o = _ovPeek();
  if (!o || !o.supply) return { ok: false, reason: '眼下没有搭好的供应链线路。' };
  _ovHeal(o);
  if (o.supply.status === 'stopped') return { ok: false, already: true, reason: '这条线路已经停用了。' };
  var day = _ovDay();
  var m = _ovMarket(o.supply.marketId), mode = _ovMode(o.supply.mode);
  o.supply.status = 'stopped';
  o.supply.stoppedReason = '老板亲手停的';
  o.supply.stoppedDay = day;
  _ovLog(o, day, m.name + '的' + mode.label + '线路停用了，往后不再扣维护费，搭建花掉的 ' +
    _ovMoney(o.supply.buildCost) + ' 不退。', 0);
  _ovBump();
  return { ok: true, text: '线路停用了，往后不再扣维护费。' };
}
function overseasResumeSupply() {
  var o = _ovPeek();
  if (!o || !o.supply) return { ok: false, reason: '眼下没有搭好的供应链线路。' };
  _ovHeal(o);
  var s = o.supply;
  if (s.status === 'active') return { ok: false, already: true, reason: '这条线路正在走着，不用恢复。' };
  if (!o.prep || o.prep.status === 'abandoned' || o.prep.marketId !== s.marketId) {
    return { ok: false, reason: '这条线路对应的首店筹备已经不在了，恢复不了；重新筹备后再搭新线路。' };
  }
  var m = _ovMarket(s.marketId), mode = _ovMode(s.mode);
  if (!_ovCanPay(s.monthlyFee)) return _ovNoCash(s.monthlyFee, m.name + '线路恢复的一个月维护费');
  if (!_ovSpend(s.monthlyFee, '跨境供应链维护费：' + m.name + ' · ' + mode.label)) {
    return { ok: false, reason: '维护费没扣成，线路先不恢复，什么都没动。' };
  }
  var day = _ovDay();
  s.status = 'active';
  s.stoppedReason = '';
  s.stoppedDay = null;
  s.totalPaid += s.monthlyFee;
  s.nextChargeDay = day + 30;
  _ovLog(o, day, m.name + '的' + mode.label + '线路恢复了，先付了一个月维护费 ' +
    _ovMoney(s.monthlyFee) + '，下回第 ' + s.nextChargeDay + ' 天扣。', s.monthlyFee);
  _ovBump();
  return { ok: true, monthlyFee: s.monthlyFee, nextChargeDay: s.nextChargeDay,
    text: '线路恢复了，一个月维护费 ' + _ovMoney(s.monthlyFee) + ' 已付。' };
}

/* ================= 日界推进（幂等） ================= */
function overseasV254Tick(day) {
  var o = _ovPeek();
  if (!o) return { ok: true, changed: false }; /* 没动过就零变化 */
  _ovHeal(o);
  var target = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  if (target <= o.lastTickDay) return { ok: true, changed: false };
  var changed = false, charged = 0;

  /* 调研到期出报告 */
  Object.keys(o.research).forEach(function (id) {
    var r = o.research[id], m = _ovMarket(id);
    if (r.status === 'doing' && r.doneDay <= target) {
      r.status = 'done';
      r.lastDoneDay = r.doneDay;
      r.report = _ovReport(m, r.cycle, r.doneDay);
      _ovLog(o, r.doneDay, m.name + '的市场调研报告出来了（调研估算）：当地餐饮一年约 ' +
        r.report.sizeYi + ' 亿元，铺面月租约 ' + _ovMoney(r.report.rentMonth) +
        '，竞争' + r.report.competitionLabel + '，口味适配 ' + r.report.tasteFit + ' 分。', 0);
      changed = true;
    }
  });

  /* 筹备当前步到期：办完这一步就停下等老板开下一步；
   * 最后一步办完停在「筹备完成，待择日开业」，不自动开业。 */
  var p = o.prep;
  if (p && p.status === 'doing' && p.stageDoneDay != null && p.stageDoneDay <= target) {
    var m2 = _ovMarket(p.marketId);
    var stage = OVERSEAS_STAGES[p.stageIndex];
    var doneDay = p.stageDoneDay;
    for (var i = p.history.length - 1; i >= 0; i--) {
      if (p.history[i].stageId === stage.id && p.history[i].doneDay == null) {
        p.history[i].doneDay = doneDay;
        break;
      }
    }
    p.stageIndex += 1;
    p.stageStartedDay = null;
    p.stageDoneDay = null;
    if (p.stageIndex >= OVERSEAS_STAGES.length) {
      p.status = 'ready';
      p.readyDay = doneDay;
      _ovLog(o, doneDay, m2.name + '首店四步筹备全走完了，筹备完成，待择日开业。' +
        '眼下还没开门，不在门店名单里，也没有海外进账，等老板定开业的日子。', 0);
    } else {
      p.status = 'between';
      var next = OVERSEAS_STAGES[p.stageIndex];
      _ovLog(o, doneDay, m2.name + '首店「' + stage.label + '」办完了。下一步「' +
        next.label + '」要花 ' + _ovMoney(next.cost) + '、约 ' + next.days +
        ' 天，开不开、什么时候开，老板说了算。', 0);
    }
    changed = true;
  }

  /* 供应链月维护费：到日子真扣，一次跨多个月逐月扣；
   * 现金不够就先停下这条线路并明说，不硬扣、不欠账。 */
  var s = o.supply;
  if (s && s.status === 'active') {
    var m3 = _ovMarket(s.marketId), mode = _ovMode(s.mode);
    while (s.status === 'active' && s.nextChargeDay <= target) {
      var chargeDay = s.nextChargeDay;
      if (!_ovCanPay(s.monthlyFee) ||
          !_ovSpend(s.monthlyFee, '跨境供应链维护费：' + m3.name + ' · ' + mode.label)) {
        s.status = 'suspended';
        s.stoppedReason = '现金不够付维护费，线路先停下了';
        s.stoppedDay = chargeDay;
        _ovLog(o, chargeDay, '账上现金不够付' + m3.name + '线路的维护费（每 30 天 ' +
          _ovMoney(s.monthlyFee) + '），线路先停下了，没扣钱也没欠账。' +
          '等现金宽裕了，老板亲手恢复。', 0);
        changed = true;
        break;
      }
      charged += s.monthlyFee;
      s.totalPaid += s.monthlyFee;
      s.nextChargeDay = chargeDay + 30;
      _ovLog(o, chargeDay, m3.name + '的' + mode.label + '线路维护费 ' +
        _ovMoney(s.monthlyFee) + ' 已付，下回第 ' + s.nextChargeDay + ' 天扣。', s.monthlyFee);
      changed = true;
    }
  }

  o.lastTickDay = target;
  if (changed) _ovBump();
  return { ok: true, changed: changed, charged: charged };
}

/* ================= 只读总览（不落键、不动现金） ================= */
function overseasOverview() {
  var o = _ovPeek();
  var day = _ovDay();
  var markets = OVERSEAS_MARKETS.map(function (m) {
    var r = o && o.research ? o.research[m.id] : null;
    var status = !r ? 'none' : r.status;
    return {
      id: m.id, name: m.name, status: status,
      researchCost: OVERSEAS_RESEARCH_COST, researchDays: OVERSEAS_RESEARCH_DAYS,
      startedDay: r ? r.startedDay : null,
      doneDay: r ? r.doneDay : null,
      lastDoneDay: r ? r.lastDoneDay : null,
      canResearch: status === 'none' ||
        (status === 'done' && r.lastDoneDay != null && day >= r.lastDoneDay + OVERSEAS_RESEARCH_COOLDOWN),
      refreshDay: (status === 'done' && r.lastDoneDay != null)
        ? r.lastDoneDay + OVERSEAS_RESEARCH_COOLDOWN : null,
      report: r && r.report ? {
        sizeYi: r.report.sizeYi, rentMonth: r.report.rentMonth,
        competition: r.report.competition, competitionLabel: r.report.competitionLabel,
        tasteFit: r.report.tasteFit, laborMonth: r.report.laborMonth,
        note: r.report.note, cycle: r.report.cycle, doneDay: r.report.doneDay
      } : null
    };
  });
  var prep = null;
  if (o && o.prep) {
    var p = o.prep, pm = _ovMarket(p.marketId);
    prep = {
      marketId: p.marketId, marketName: pm ? pm.name : '', status: p.status,
      stageIndex: p.stageIndex, startedDay: p.startedDay, spent: p.spent,
      stageStartedDay: p.stageStartedDay, stageDoneDay: p.stageDoneDay,
      remainingDays: p.remainingDays, readyDay: p.readyDay,
      stages: OVERSEAS_STAGES.map(function (st, idx) {
        var rec = null;
        for (var i = 0; i < p.history.length; i++) {
          if (p.history[i].stageId === st.id) rec = p.history[i];
        }
        return { id: st.id, label: st.label, cost: st.cost, days: st.days, desc: st.desc,
          state: p.status === 'ready' || idx < p.stageIndex ? 'done'
            : idx === p.stageIndex && p.status === 'doing' ? 'doing'
            : idx === p.stageIndex && p.status === 'paused' ? 'paused' : 'waiting',
          startedDay: rec ? rec.startedDay : null, doneDay: rec ? rec.doneDay : null };
      }),
      nextStage: (p.status === 'between' && p.stageIndex < OVERSEAS_STAGES.length)
        ? { id: OVERSEAS_STAGES[p.stageIndex].id, label: OVERSEAS_STAGES[p.stageIndex].label,
            cost: OVERSEAS_STAGES[p.stageIndex].cost, days: OVERSEAS_STAGES[p.stageIndex].days }
        : null
    };
  }
  var supply = null;
  if (o && o.supply) {
    var s = o.supply, sm = _ovMarket(s.marketId), smode = _ovMode(s.mode);
    supply = {
      marketId: s.marketId, marketName: sm ? sm.name : '', mode: s.mode,
      modeLabel: smode ? smode.label : '', status: s.status,
      builtDay: s.builtDay, buildCost: s.buildCost, monthlyFee: s.monthlyFee,
      nextChargeDay: s.nextChargeDay, totalPaid: s.totalPaid,
      stoppedReason: s.stoppedReason,
      estimate: (sm && smode) ? _ovSupplyEstimate(sm, smode) : null
    };
  }
  return {
    started: !!o, day: day, markets: markets, prep: prep, supply: supply,
    supplyModes: OVERSEAS_SUPPLY_MODES.map(function (md) {
      return { id: md.id, label: md.label, buildCost: md.buildCost,
        monthlyFee: md.monthlyFee, transitDays: md.transitDays, desc: md.desc };
    }),
    stages: OVERSEAS_STAGES.map(function (st) {
      return { id: st.id, label: st.label, cost: st.cost, days: st.days, desc: st.desc };
    }),
    log: o && Array.isArray(o.log) ? o.log.slice() : []
  };
}

/* ================= 界面 ================= */
function overseasHTML() {
  var ov = overseasOverview();
  var h = '<div class="overseas-card">';
  h += '<h3>品牌出海预备</h3>';
  h += '<p>先把海外市场摸清楚，再一步步筹备首店。筹备完成也只是待择日开业，' +
    '不会自己开门，也不会有海外进账——开业的日子由你来定。</p>';

  h += '<h4>海外市场调研</h4>';
  h += '<p>调研一家市场花 ' + _ovMoney(OVERSEAS_RESEARCH_COST) + '、约 ' +
    OVERSEAS_RESEARCH_DAYS + ' 天出报告。报告里的数都是调研估算，给你拿主意用，' +
    '不是当地的真实统计。</p>';
  ov.markets.forEach(function (m) {
    h += '<div><strong>' + _ovEsc(m.name) + '</strong>';
    if (m.status === 'doing') {
      h += ' 正在调研，第 ' + m.doneDay + ' 天出报告。';
    } else if (m.status === 'done' && m.report) {
      var r = m.report;
      h += ' 调研估算：当地餐饮一年约 ' + r.sizeYi + ' 亿元，铺面月租约 ' +
        _ovMoney(r.rentMonth) + '，竞争' + _ovEsc(r.competitionLabel) +
        '（' + r.competition + ' 分），口味适配 ' + r.tasteFit +
        ' 分，伙计月薪约 ' + _ovMoney(r.laborMonth) + '。' + _ovEsc(r.note);
      if (m.canResearch) {
        h += ' <button onclick="GAME.mut.overseas.startResearch(\'' + m.id + '\')">再调研一轮刷新（' +
          _ovMoney(OVERSEAS_RESEARCH_COST) + '）</button>';
      } else {
        h += ' 第 ' + m.refreshDay + ' 天之后可以再调研刷新。';
      }
    } else {
      h += ' 还没调研。 <button onclick="GAME.mut.overseas.startResearch(\'' + m.id +
        '\')">开始调研（' + _ovMoney(OVERSEAS_RESEARCH_COST) + '，约 ' +
        OVERSEAS_RESEARCH_DAYS + ' 天）</button>';
    }
    h += '</div>';
  });

  h += '<h4>海外首店筹备</h4>';
  var prep = ov.prep;
  if (!prep || prep.status === 'abandoned') {
    if (prep && prep.status === 'abandoned') {
      h += '<p>' + _ovEsc(prep.marketName) + '首店的筹备已经放弃，花掉的 ' +
        _ovMoney(prep.spent) + ' 不退。想再来，重新选一个调研完的市场开始。</p>';
    }
    var ready = ov.markets.filter(function (m) { return m.status === 'done'; });
    if (!ready.length) {
      h += '<p>还没有调研完的市场。先完成一家调研，再谈筹备开店。</p>';
    } else {
      h += '<p>选一个已经调研完的市场，开始筹备首店。第一步「' +
        _ovEsc(OVERSEAS_STAGES[0].label) + '」花 ' + _ovMoney(OVERSEAS_STAGES[0].cost) +
        '、约 ' + OVERSEAS_STAGES[0].days + ' 天；四步一共约 ' +
        _ovMoney(OVERSEAS_STAGES.reduce(function (a, s) { return a + s.cost; }, 0)) +
        '。中途可以暂停，也可以放弃，放弃后已经花掉的钱不退。</p>';
      ready.forEach(function (m) {
        h += '<p><button onclick="GAME.mut.overseas.startPrep(\'' + m.id + '\')">在' +
          _ovEsc(m.name) + '筹备首店</button></p>';
      });
    }
  } else {
    h += '<p>' + _ovEsc(prep.marketName) + '首店已经花了 ' + _ovMoney(prep.spent) + '。</p>';
    h += '<ul>';
    prep.stages.forEach(function (st) {
      var mark = st.state === 'done' ? '（办完了）'
        : st.state === 'doing' ? '（正在办，第 ' + prep.stageDoneDay + ' 天办完）'
        : st.state === 'paused' ? '（暂停着，还剩 ' + prep.remainingDays + ' 天）' : '（还没开）';
      h += '<li>' + _ovEsc(st.label) + mark + '：' + _ovEsc(st.desc) +
        ' 花 ' + _ovMoney(st.cost) + '、约 ' + st.days + ' 天。</li>';
    });
    h += '</ul>';
    if (prep.status === 'ready') {
      h += '<p>筹备完成，待择日开业。眼下还没开门，不在门店名单里，也没有海外进账，' +
        '等你定开业的日子。</p>';
    } else if (prep.status === 'between' && prep.nextStage) {
      h += '<p><button onclick="GAME.mut.overseas.startNextStage()">开始下一步「' +
        _ovEsc(prep.nextStage.label) + '」（' + _ovMoney(prep.nextStage.cost) + '，约 ' +
        prep.nextStage.days + ' 天）</button> ' +
        '<button onclick="GAME.mut.overseas.abandonPrep()">放弃筹备（已花的 ' +
        _ovMoney(prep.spent) + ' 不退）</button></p>';
    } else if (prep.status === 'doing') {
      h += '<p><button onclick="GAME.mut.overseas.pausePrep()">暂停这一步</button> ' +
        '<button onclick="GAME.mut.overseas.abandonPrep()">放弃筹备（已花的 ' +
        _ovMoney(prep.spent) + ' 不退）</button></p>';
    } else if (prep.status === 'paused') {
      h += '<p><button onclick="GAME.mut.overseas.resumePrep()">恢复筹备</button> ' +
        '<button onclick="GAME.mut.overseas.abandonPrep()">放弃筹备（已花的 ' +
        _ovMoney(prep.spent) + ' 不退）</button></p>';
    }
  }

  h += '<h4>跨境供应链</h4>';
  var supply = ov.supply;
  var prepLive = prep && prep.status !== 'abandoned';
  if (!prepLive) {
    h += '<p>先把海外首店的筹备开起来，再给它搭送货的线路。</p>';
  } else if (!supply || supply.status === 'stopped') {
    if (supply && supply.status === 'stopped') {
      h += '<p>' + _ovEsc(supply.marketName) + '的' + _ovEsc(supply.modeLabel) +
        '线路停用着，往后不扣维护费。' +
        (supply.marketId === prep.marketId
          ? '恢复要先付一个月维护费 ' + _ovMoney(supply.monthlyFee) + '。' : '') + '</p>';
      if (supply.marketId === prep.marketId) {
        h += '<p><button onclick="GAME.mut.overseas.resumeSupply()">恢复这条线路（先付 ' +
          _ovMoney(supply.monthlyFee) + '）</button></p>';
      }
    }
    h += '<p>给' + _ovEsc(prep.marketName) + '首店搭一条线路，往后国内的料往那边送。' +
      '搭建费和月维护费真从账上扣；关税和运费眼下只是估算——按每月约 ' +
      _ovMoney(OVERSEAS_SUPPLY_GOODS_MONTH) + ' 货值估，没有真货在走就不扣，' +
      '开业后按实际货量另算。</p>';
    var pm = _ovMarket(prep.marketId);
    ov.supplyModes.forEach(function (md) {
      var est = _ovSupplyEstimate(pm, _ovMode(md.id));
      h += '<p><button onclick="GAME.mut.overseas.buildSupply(\'' + md.id + '\')">搭' +
        _ovEsc(md.label) + '线路（搭建 ' + _ovMoney(md.buildCost) + '）</button> ' +
        _ovEsc(md.desc) + ' 维护费每 30 天 ' + _ovMoney(md.monthlyFee) +
        '；关税估算每月约 ' + _ovMoney(est.tariffMonth) + '，运费估算每月约 ' +
        _ovMoney(est.freightMonth) + '，路上约 ' + est.transitDays + ' 天。</p>';
    });
  } else {
    var est2 = supply.estimate;
    h += '<p>' + _ovEsc(supply.marketName) + '的' + _ovEsc(supply.modeLabel) + '线路' +
      (supply.status === 'active'
        ? '正在走着，维护费每 30 天 ' + _ovMoney(supply.monthlyFee) +
          '，下回第 ' + supply.nextChargeDay + ' 天扣。'
        : '停下了：' + _ovEsc(supply.stoppedReason) + '。恢复要先付一个月维护费 ' +
          _ovMoney(supply.monthlyFee) + '。') +
      '这条线路一共花了 ' + _ovMoney(supply.totalPaid) + '。</p>';
    if (est2) {
      h += '<p>关税与运费估算：按每月约 ' + _ovMoney(est2.goodsMonth) + ' 货值估，' +
        '关税每月约 ' + _ovMoney(est2.tariffMonth) + '，运费每月约 ' +
        _ovMoney(est2.freightMonth) + '，路上约 ' + est2.transitDays +
        ' 天。眼下没有真货在走，这两笔不从账上扣，开业后按实际货量另算。</p>';
    }
    if (supply.status === 'active') {
      h += '<p><button onclick="GAME.mut.overseas.stopSupply()">停用这条线路（往后不扣维护费）</button></p>';
    } else {
      h += '<p><button onclick="GAME.mut.overseas.resumeSupply()">恢复这条线路（先付 ' +
        _ovMoney(supply.monthlyFee) + '）</button></p>';
    }
  }

  h += '<h4>出海记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有出海的记录。调研、筹备、搭线路花掉的钱和办完的事，都会一笔笔记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (e) {
      h += '<li>第 ' + _ovEsc(e.day) + ' 天：' + _ovEsc(e.text) +
        (e.cost ? '（花了 ' + _ovMoney(e.cost) + '）' : '') + '</li>';
    });
    h += '</ul>';
    if (ov.log.length > 10) h += '<p>更早的还有 ' + (ov.log.length - 10) + ' 条，先收着。</p>';
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 pace.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.overseasOverview) {
      GAME.sel.overseasOverview = overseasOverview;
    }
    if (GAME.mut && !GAME.mut.overseas) {
      GAME.mut.overseas = { startResearch: overseasStartResearch, startPrep: overseasStartPrep,
        startNextStage: overseasStartNextStage, pausePrep: overseasPausePrep,
        resumePrep: overseasResumePrep, abandonPrep: overseasAbandonPrep,
        buildSupply: overseasBuildSupply, stopSupply: overseasStopSupply,
        resumeSupply: overseasResumeSupply, tick: overseasV254Tick };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/overseas.js，store.js 之后即可
 *    （全守卫）。全局名：OVERSEAS_* 常量 / overseas* 函数 /
 *    overseasV254Tick / overseasRestore / overseasHTML /
 *    overseasOverview；GAME.mut.overseas.* 与 GAME.sel.overseasOverview
 *    已薄注册，按钮 onclick 直调 GAME.mut.overseas.*。
 * 2) 日界 tick：在日界推进处调 overseasV254Tick(day)（幂等；玩家
 *    没动过时零变化）。调研出报告、筹备步办完、供应链月维护费
 *    都在里面；筹备下一步不会自动开、不会自动扣，等老板亲手点。
 * 3) save.js 恢复段加一行（format 仍为 1）：
 *      if (g && g.overseas) { try { GAME.state.overseas = _saveClone(g.overseas);
 *        if (typeof overseasRestore === 'function') overseasRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.overseas 一个。不加这一行，
 *    出海预备只在本次打开期间有效，读档回开局样子（不丢档）。
 * 4) 界面挂载：总部或战略相关页面拼 overseasHTML()；宿主在调用
 *    GAME.mut.overseas.* 后重渲染本卡片，失败时把返回的 reason
 *    显示给老板。
 * 5) 铁律提醒：海外首店只到「筹备完成，待择日开业」，本文件不往
 *    门店名单里加店、不产生海外营收；以后版本真开业时再接经营。
 *    跨境供应链是往外送货的账，与进口原料分开，不双计；关税与
 *    运费眼下只是估算展示，不扣账。 */
