/* ================= 品牌出海（sandbox/overseas.js）v2.55 =================
 * 老板亲手一步步往海外走，从调研、筹备一直到首店真开业、真经营：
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
 *     「筹备完成，待择日开业」：不自动开业、不进国内门店名单、
 *     不产生任何海外营收，等老板亲手择日开业（见第 4 点）。
 *  3) 跨境供应链：给筹备中（或已筹备完成待开业）的海外首店搭一条
 *     线路，冷链海运 / 冷链空运两档，搭建费真扣、月维护费每 30 天
 *     真扣；可以停用，停用后不再扣维护费，恢复时先付一个月维护费
 *     再接着走（免得停停开开白占便宜）。开业前关税与运费只给估算
 *     并明示估算的算法（按每月约 ¥300,000 货值估），没有真货在走
 *     就不从账上扣；开业后按当日实际货值真算进每日账。这是往外
 *     送货的账，与进口原料那边的账分开记，不双计。
 *  4) 海外首店开业与经营（v2.55）：筹备完成后老板亲手择日开业，
 *     开业费真扣、现金不够整笔拒绝。开业后逐日真结算：外币营收
 *     按市场底数（租金、口味适配、竞争、市场规模）与确定性日波动
 *     演算，成本含租金、本地团队工资、食材货值，以及跨境线路的
 *     关税运费（没搭线路或线路停着时改本地采购，价高 25% 明示）；
 *     外币净额按当日汇率（确定性按日演算、界面明示）折人民币，
 *     真进/真出公司现金。亏损日真扣，现金不够的部分记欠账明示，
 *     往后盈利先还欠账。经营账逐日留痕（封顶 90 天），累计可查。
 *     可以暂停营业（暂停期间没营收、没工资食材，租金照付），也可
 *     关店（遣散与退租费用真扣，现金不够记欠账；关店后不再结算，
 *     记录留档，想再来得重新筹备）。
 * 开业、调研、筹备、搭线路现金不够时整笔拒绝、什么都不改（连
 * 状态键都不落）；所有事都得老板亲手开启，默认开局零变化，没
 * 开业就零营收零结算。状态挂 GAME.state.overseas，第一次动手
 * 才落键；只读与渲染不落键、不动现金；旧档没有这个键照常读
 * （overseasRestore 自愈残缺字段，含 v2.55 新增的门店字段）。
 * 日界推进走 overseasV255Tick(day)，幂等；旧名 overseasV254Tick
 * 保留为同一入口的兼容别名。没这个键时直接返回、零变化。
 * 界面文案只写游戏世界里的事（调研、筹备、线路、钱和日子），
 * 不写实现说法。加载位置建议：store.js 之后即可，其余全守卫。
 */

/* ---- 候选市场：报告估算的底数（调研估算，不是真实统计） ---- */
var OVERSEAS_RESEARCH_COST = 120000;  // 调研一家市场真扣这么多
var OVERSEAS_RESEARCH_DAYS = 30;      // 调研真等这么多天
var OVERSEAS_RESEARCH_COOLDOWN = 90;  // 报告出来后隔这么多天才能再调研刷新
/* rentMonth / laborMonth 是折成人民币的估算底数（laborMonth 为本地
 * 团队一个月工资一共多少）；开业时按 fxBase 折成当地币记账，
 * 每日再按当日汇率折回人民币进出公司现金。 */
var OVERSEAS_MARKETS = [
  { id: 'singapore', name: '新加坡', sizeYi: 420, rentMonth: 98000, competition: 78,
    competitionLabel: '很挤', tasteFit: 82, laborMonth: 26000, tariffRate: 0.02, freightFactor: 1,
    currency: 'SGD', currencyLabel: '新加坡元', fxBase: 5.35, teamSize: 12,
    note: '华人多、口味好接，铺面贵，旁边全是老牌子。' },
  { id: 'bangkok', name: '曼谷', sizeYi: 310, rentMonth: 46000, competition: 64,
    competitionLabel: '偏挤', tasteFit: 76, laborMonth: 11000, tariffRate: 0.08, freightFactor: 0.9,
    currency: 'THB', currencyLabel: '泰铢', fxBase: 0.21, teamSize: 14,
    note: '游客多、夜市旺，口味要往酸辣上靠一靠。' },
  { id: 'kualalumpur', name: '吉隆坡', sizeYi: 240, rentMonth: 42000, competition: 58,
    competitionLabel: '还算宽松', tasteFit: 84, laborMonth: 13000, tariffRate: 0.06, freightFactor: 0.95,
    currency: 'MYR', currencyLabel: '马来西亚林吉特', fxBase: 1.55, teamSize: 12,
    note: '华人多、口味最对路，铺面和人工都便宜些。' },
  { id: 'sydney', name: '悉尼', sizeYi: 380, rentMonth: 88000, competition: 70,
    competitionLabel: '偏挤', tasteFit: 68, laborMonth: 30000, tariffRate: 0.05, freightFactor: 1.6,
    currency: 'AUD', currencyLabel: '澳元', fxBase: 4.7, teamSize: 10,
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
/* ---- 首店开业与经营（v2.55） ---- */
var OVERSEAS_OPEN_COST = 150000;      // 择日开业真扣的开业费
var OVERSEAS_FOOD_RATE = 0.32;        // 食材货值约占当日营收的比例
var OVERSEAS_LOCAL_PREMIUM = 0.25;    // 没走跨境线路时本地采购价高这么多
var OVERSEAS_LEDGER_CAP = 90;         // 经营账逐日留痕封顶天数
var OVERSEAS_CLOSE_SEVERANCE_MONTHS = 2; // 关店遣散：两个月团队工资
var OVERSEAS_CLOSE_LEASE_MONTHS = 1;     // 关店退租：一个月租金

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
/* 确定性种子哈希：同一市场同一天算出来永远一样，不掷骰子。 */
function _ovHash01(seed) {
  var h = 2166136261;
  var s = String(seed);
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}
/* 当日汇率：1 单位当地币折多少人民币。围绕开业底数按日小幅涨落
 * （±3% 内），同一市场同一天永远一个数，界面明示这个数。 */
function overseasFxRate(marketId, day) {
  var m = _ovMarket(marketId);
  if (!m) return null;
  var d = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  var drift = (_ovHash01(m.id + '|fx|' + d) - 0.5) * 0.06;
  return Math.round(m.fxBase * (1 + drift) * 10000) / 10000;
}
function _ovFxText(market, amountFx) {
  if (amountFx == null) return '暂无';
  var n = Math.round(amountFx * 100) / 100;
  return (n < 0 ? '-' : '') + market.currency + ' ' +
    Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _ovRateText(market, rate) {
  return '1 ' + market.currency + '（' + market.currencyLabel + '）折 ¥' +
    (rate == null ? '暂无' : rate.toFixed(4));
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
/* 真进账：走公司总账的 earn 入口（store.js），办不动返回 false。 */
function _ovEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'overseas' }, memo: why });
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
      store: null, storeHistory: [], log: [], lastTickDay: _ovDay(), seq: 0 };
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
  /* v2.55 门店字段自愈：v2.54 旧档没有 store，补 null 不编开业；
   * 残缺的门店按市场底数补齐，累计缺失时由逐日账重算。 */
  if (o.store != null) {
    var st2 = o.store, sm2 = (st2 && typeof st2 === 'object' && !Array.isArray(st2))
      ? _ovMarket(st2.marketId) : null;
    if (!sm2) {
      o.store = null;
    } else {
      if (['open', 'paused', 'closed'].indexOf(st2.status) < 0) st2.status = 'closed';
      if (_ovNum(st2.openedDay) == null) st2.openedDay = _ovDay();
      st2.currency = sm2.currency;
      st2.currencyLabel = sm2.currencyLabel;
      if (_ovNum(st2.fxBase) == null || st2.fxBase <= 0) st2.fxBase = sm2.fxBase;
      if (_ovNum(st2.rentMonth) == null || st2.rentMonth < 0) st2.rentMonth = sm2.rentMonth;
      if (_ovNum(st2.laborMonth) == null || st2.laborMonth < 0) st2.laborMonth = sm2.laborMonth;
      if (_ovNum(st2.tasteFit) == null) st2.tasteFit = sm2.tasteFit;
      if (_ovNum(st2.competition) == null) st2.competition = sm2.competition;
      if (_ovNum(st2.sizeYi) == null) st2.sizeYi = sm2.sizeYi;
      if (_ovNum(st2.teamSize) == null || st2.teamSize < 1) st2.teamSize = sm2.teamSize;
      st2.teamSize = Math.floor(st2.teamSize);
      if (_ovNum(st2.wageMonth) == null || st2.wageMonth < 0) {
        st2.wageMonth = Math.round(st2.laborMonth / st2.teamSize);
      }
      if (_ovNum(st2.openCost) == null || st2.openCost < 0) st2.openCost = OVERSEAS_OPEN_COST;
      if (_ovNum(st2.debtCny) == null || st2.debtCny < 0) st2.debtCny = 0;
      if (_ovNum(st2.receivableCny) == null || st2.receivableCny < 0) st2.receivableCny = 0;
      if (_ovNum(st2.lastSettledDay) == null) {
        /* 缺结算水位时不回头补算旧日子，从眼下接着记。 */
        st2.lastSettledDay = Math.max(st2.openedDay, _ovNum(o.lastTickDay) || _ovDay());
      }
      if (_ovNum(st2.pausedDay) == null) st2.pausedDay = null;
      if (_ovNum(st2.closedDay) == null) st2.closedDay = null;
      if (_ovNum(st2.closeCost) == null || st2.closeCost < 0) st2.closeCost = 0;
      if (!Array.isArray(st2.ledger)) st2.ledger = [];
      st2.ledger = st2.ledger.filter(function (e) {
        return e && typeof e === 'object' && _ovNum(e.day) != null && _ovNum(e.netCny) != null;
      });
      if (st2.ledger.length > OVERSEAS_LEDGER_CAP) {
        st2.ledger = st2.ledger.slice(st2.ledger.length - OVERSEAS_LEDGER_CAP);
      }
      if (!st2.totals || typeof st2.totals !== 'object' || Array.isArray(st2.totals) ||
          _ovNum(st2.totals.days) == null) {
        st2.totals = { days: 0, revenueCny: 0, costCny: 0, netCny: 0, cashDeltaCny: 0 };
        st2.ledger.forEach(function (e) {
          st2.totals.days += 1;
          st2.totals.revenueCny += Math.round(+e.revenueCny || 0);
          st2.totals.netCny += Math.round(+e.netCny || 0);
          st2.totals.cashDeltaCny += Math.round(+e.cashDeltaCny || 0);
        });
        st2.totals.costCny = st2.totals.revenueCny - st2.totals.netCny;
      } else {
        ['revenueCny', 'costCny', 'netCny', 'cashDeltaCny'].forEach(function (k) {
          if (_ovNum(st2.totals[k]) == null) st2.totals[k] = 0;
        });
      }
    }
  } else {
    o.store = null;
  }
  if (!Array.isArray(o.storeHistory)) o.storeHistory = [];
  o.storeHistory = o.storeHistory.filter(function (e) {
    return e && typeof e === 'object' && _ovMarket(e.marketId);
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
  var storeClosed = !!(o && o.store && o.store.status === 'closed');
  if (_ovPrepActive(o) && !storeClosed) {
    var cur = _ovMarket(o.prep.marketId);
    return { ok: false, already: true,
      reason: (o.store && (o.store.status === 'open' || o.store.status === 'paused'))
        ? cur.name + '首店正在营业，先把这一家安顿好再说下一家。'
        : o.prep.status === 'ready'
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
  if (o.store && o.store.status === 'closed') {
    /* 关掉的首店连同它的筹备一起留档，重新筹备一家新的。 */
    if (o.prep) { o.prepHistory.push(o.prep); o.prep = null; }
    o.storeHistory.push(o.store);
    o.store = null;
    if (o.supply && o.supply.status !== 'stopped') {
      o.supply.status = 'stopped';
      o.supply.stoppedReason = '首店已经关了，线路跟着停了';
      o.supply.stoppedDay = _ovDay();
    }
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
  if (o.store && (o.store.status === 'open' || o.store.status === 'paused')) {
    return { ok: false, reason: m.name + '首店已经开业营业了，不在这里放弃；真要收摊，走关店。' };
  }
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
  if (o.store && o.store.status === 'closed') {
    return { ok: false, reason: '这家首店已经关了，不用再给它搭线路；重新筹备后再搭。' };
  }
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
  if (!o.prep || o.prep.status === 'abandoned' || o.prep.marketId !== s.marketId ||
      (o.store && o.store.status === 'closed')) {
    return { ok: false, reason: '这条线路对应的首店已经不在了，恢复不了；重新筹备后再搭新线路。' };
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

/* ================= 首店开业与经营（v2.55） ================= */
/* 关店要花的钱：遣散两个月团队工资 + 退租一个月租金，开店时定下的
 * 租金与工资底数算，界面提前明示。 */
function _ovCloseCost(store) {
  var severance = Math.round((_ovNum(store.laborMonth) || 0) * OVERSEAS_CLOSE_SEVERANCE_MONTHS);
  var leaseExit = Math.round((_ovNum(store.rentMonth) || 0) * OVERSEAS_CLOSE_LEASE_MONTHS);
  return { severance: severance, leaseExit: leaseExit, total: severance + leaseExit };
}
/* 该付的钱真付：现金够多少付多少，不够的部分记欠账明示，不藏账。
 * 返回 { paid, debtAdded }，paid + debtAdded = amount。 */
function _ovPayOrDebt(store, amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { paid: 0, debtAdded: 0 };
  var cash = _ovCash();
  var paid = Math.max(0, Math.min(cash == null ? 0 : cash, amount));
  if (paid > 0 && !_ovSpend(paid, why)) paid = 0;
  var debtAdded = amount - paid;
  if (debtAdded > 0) store.debtCny += debtAdded;
  return { paid: paid, debtAdded: debtAdded };
}
/* 当日净额（人民币）真进/真出现金：盈利先还欠账、余下进账；
 * 亏损真扣、现金不够记欠账。对平关系：
 * netCny = cashDeltaCny + debtRepaidCny - debtAddedCny + receivableAddedCny。 */
function _ovApplyNetCny(store, netCny, why) {
  var out = { cashDeltaCny: 0, debtAddedCny: 0, debtRepaidCny: 0, receivableAddedCny: 0 };
  netCny = Math.round(+netCny || 0);
  if (netCny > 0) {
    out.debtRepaidCny = Math.min(store.debtCny, netCny);
    store.debtCny -= out.debtRepaidCny;
    var rest = netCny - out.debtRepaidCny;
    if (rest > 0) {
      if (_ovEarn(rest, why)) out.cashDeltaCny = rest;
      else { store.receivableCny += rest; out.receivableAddedCny = rest; }
    }
  } else if (netCny < 0) {
    var r = _ovPayOrDebt(store, -netCny, why);
    out.cashDeltaCny = -r.paid;
    out.debtAddedCny = r.debtAdded;
  }
  return out;
}
/* 筹备完成、待择日开业时老板亲手开业：开业费真扣，现金不够整笔
 * 拒绝、什么都不改。租金/工资/口味/竞争按最新调研报告定下来，
 * 本地团队人数与月薪一并定下，往后逐日结算照这个底数走。 */
function overseasOpenStore() {
  var o = _ovPeek();
  if (!o || !o.prep) return { ok: false, reason: '眼下没有筹备好的海外首店，先把筹备走完再谈开业。' };
  _ovHeal(o);
  var p = o.prep, m = _ovMarket(p.marketId);
  if (o.store && (o.store.status === 'open' || o.store.status === 'paused')) {
    return { ok: false, already: true, reason: m.name + '首店已经开业了，不用重复开。' };
  }
  if (o.store && o.store.status === 'closed') {
    return { ok: false, reason: m.name + '首店已经关了，关掉的店不能直接重开；想再来得重新筹备一家。' };
  }
  if (p.status !== 'ready') {
    return { ok: false, reason: m.name + '首店还没筹备完（四步走完才行），眼下开不了业。' };
  }
  if (!_ovCanPay(OVERSEAS_OPEN_COST)) return _ovNoCash(OVERSEAS_OPEN_COST, m.name + '首店的开业费');
  if (!_ovSpend(OVERSEAS_OPEN_COST, '海外首店开业：' + m.name)) {
    return { ok: false, reason: '开业费没扣成，这回先不开业，什么都没动。' };
  }
  var day = _ovDay();
  var report = (o.research && o.research[m.id] && o.research[m.id].report) || null;
  var rentMonth = report && _ovNum(report.rentMonth) != null ? report.rentMonth : m.rentMonth;
  var laborMonth = report && _ovNum(report.laborMonth) != null ? report.laborMonth : m.laborMonth;
  o.store = {
    marketId: m.id, status: 'open', openedDay: day,
    currency: m.currency, currencyLabel: m.currencyLabel, fxBase: m.fxBase,
    rentMonth: rentMonth, laborMonth: laborMonth,
    tasteFit: report && _ovNum(report.tasteFit) != null ? report.tasteFit : m.tasteFit,
    competition: report && _ovNum(report.competition) != null ? report.competition : m.competition,
    sizeYi: report && _ovNum(report.sizeYi) != null ? report.sizeYi : m.sizeYi,
    teamSize: m.teamSize, wageMonth: Math.round(laborMonth / m.teamSize),
    openCost: OVERSEAS_OPEN_COST, debtCny: 0, receivableCny: 0,
    lastSettledDay: day, pausedDay: null, closedDay: null, closeCost: 0,
    ledger: [], totals: { days: 0, revenueCny: 0, costCny: 0, netCny: 0, cashDeltaCny: 0 }
  };
  var rate = overseasFxRate(m.id, day);
  var supplyLive = !!(o.supply && o.supply.status === 'active' && o.supply.marketId === m.id);
  _ovLog(o, day, m.name + '首店开业了，开业费 ' + _ovMoney(OVERSEAS_OPEN_COST) +
    ' 已付。本地团队 ' + m.teamSize + ' 人，月工资一共约 ' + _ovMoney(laborMonth) +
    '；店里收 ' + m.currencyLabel + '（' + m.currency + '），今日汇率 ' +
    _ovRateText(m, rate) + '。' + (supplyLive
      ? '国内的料走跨境线路送，关税运费按实际货量进每日账。'
      : '眼下没有走着的跨境线路，食材先在当地采购，价钱比国内送过去高 ' +
        Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '%，这笔差价进每日账。') +
    '明日起逐日结算进账。', OVERSEAS_OPEN_COST);
  _ovBump();
  return { ok: true, marketId: m.id, openedDay: day, cost: OVERSEAS_OPEN_COST,
    currency: m.currency, currencyLabel: m.currencyLabel, rate: rate,
    teamSize: m.teamSize, wageMonth: o.store.wageMonth, laborMonth: laborMonth,
    rentMonth: rentMonth,
    text: m.name + '首店开业了，开业费 ' + _ovMoney(OVERSEAS_OPEN_COST) +
      ' 已付，明日起逐日结算。' };
}
function overseasPauseStore() {
  var o = _ovPeek();
  if (!o || !o.store) return { ok: false, reason: '眼下没有开业的海外首店。' };
  _ovHeal(o);
  var s = o.store, m = _ovMarket(s.marketId);
  if (s.status === 'paused') return { ok: false, already: true, reason: m.name + '首店已经暂停营业了。' };
  if (s.status === 'closed') return { ok: false, reason: m.name + '首店已经关了。' };
  var day = _ovDay();
  s.status = 'paused';
  s.pausedDay = day;
  _ovLog(o, day, m.name + '首店暂停营业。暂停期间没有营收，团队工资和食材也不花，' +
    '但铺面租金照付（每月 ' + _ovMoney(s.rentMonth) + '，逐日扣），恢复营业随时可以。', 0);
  _ovBump();
  return { ok: true, text: m.name + '首店暂停营业，租金照付，恢复随时可以。' };
}
function overseasResumeStore() {
  var o = _ovPeek();
  if (!o || !o.store) return { ok: false, reason: '眼下没有开业的海外首店。' };
  _ovHeal(o);
  var s = o.store, m = _ovMarket(s.marketId);
  if (s.status === 'open') return { ok: false, already: true, reason: m.name + '首店正在营业，不用恢复。' };
  if (s.status === 'closed') return { ok: false, reason: m.name + '首店已经关了，恢复不了；想再来得重新筹备。' };
  var day = _ovDay();
  s.status = 'open';
  s.pausedDay = null;
  _ovLog(o, day, m.name + '首店恢复营业，明日起照常逐日结算。', 0);
  _ovBump();
  return { ok: true, text: m.name + '首店恢复营业了。' };
}
/* 关店：遣散与退租真扣，现金不够的部分记欠账明示（收摊不被现金
 * 卡住，但账不藏）；供应链跟着停，往后不再结算，记录留档。 */
function overseasCloseStore() {
  var o = _ovPeek();
  if (!o || !o.store) return { ok: false, reason: '眼下没有开业的海外首店。' };
  _ovHeal(o);
  var s = o.store, m = _ovMarket(s.marketId);
  if (s.status === 'closed') return { ok: false, already: true, reason: m.name + '首店已经关了。' };
  var day = _ovDay();
  var cc = _ovCloseCost(s);
  var r = _ovPayOrDebt(s, cc.total, '海外首店关店：' + m.name + '（遣散与退租）');
  s.status = 'closed';
  s.closedDay = day;
  s.pausedDay = null;
  s.closeCost = cc.total;
  s.closeSeveranceCny = cc.severance;
  s.closeLeaseExitCny = cc.leaseExit;
  s.closePaidCny = r.paid;
  s.closeDebtCny = r.debtAdded;
  var supplyNote = '';
  if (o.supply && o.supply.marketId === s.marketId && o.supply.status !== 'stopped') {
    o.supply.status = 'stopped';
    o.supply.stoppedReason = '首店关了，线路跟着停了';
    o.supply.stoppedDay = day;
    supplyNote = '给这家店送货的线路也停了，往后不再扣维护费。';
  }
  _ovLog(o, day, m.name + '首店关了。遣散本地团队 ' + s.teamSize + ' 人花 ' +
    _ovMoney(cc.severance) + '，退租花 ' + _ovMoney(cc.leaseExit) + '，一共 ' +
    _ovMoney(cc.total) + '：现金付了 ' + _ovMoney(r.paid) +
    (r.debtAdded > 0 ? '，还欠 ' + _ovMoney(r.debtAdded) + ' 记在账上，往后有钱先还这笔。' : '，全付清了。') +
    supplyNote + '这家店的账留档，不再结算。', r.paid);
  _ovBump();
  return { ok: true, marketId: m.id, closedDay: day, closeCost: cc.total,
    severance: cc.severance, leaseExit: cc.leaseExit,
    paid: r.paid, debtAdded: r.debtAdded, debtCny: s.debtCny,
    text: m.name + '首店关了，遣散与退租一共 ' + _ovMoney(cc.total) +
      '，现金付了 ' + _ovMoney(r.paid) +
      (r.debtAdded > 0 ? '，还欠 ' + _ovMoney(r.debtAdded) + ' 记在账上。' : '，全付清了。') };
}
/* 逐日结算一天（营业或暂停）：外币营收与成本按底数和确定性日波动
 * 演算，净额按当日汇率折人民币真进/真出现金，逐日账留痕。
 * 营业日营收底数：铺面月租折日租的三倍打底，口味越对路、竞争越
 * 松、市场越大营收越高；新店头一个月慢慢养客（七成半起、三十天
 * 养满）；当日再带 ±15% 的确定性日波动。食材货值约占营收三成二：
 * 走跨境线路时关税按货值乘当地税率、运费按实际货量摊（货量以
 * 每月 ¥300,000 货值为一档线路的满档），没走线路时本地采购
 * 价高 25%。暂停日只有租金。 */
function _ovSettleStoreDay(o, day) {
  var s = o.store;
  if (!s || (s.status !== 'open' && s.status !== 'paused')) return null;
  if (day <= s.openedDay || day <= s.lastSettledDay) return null;
  var m = _ovMarket(s.marketId);
  var rate = overseasFxRate(s.marketId, day);
  var paused = s.status === 'paused';
  var revenueFx = 0, rentFx = s.rentMonth / s.fxBase / 30, laborFx = 0;
  var foodFx = 0, localPremiumFx = 0, tariffFx = 0, freightFx = 0;
  var supplyMode = 'local';
  if (!paused) {
    var age = day - s.openedDay;
    var ramp = Math.min(1, 0.75 + 0.25 * age / 30);
    var wave = 0.85 + 0.3 * _ovHash01(s.marketId + '|trade|' + day);
    var revenueCnyBase = (s.rentMonth / 30) * 3 *
      (s.tasteFit / 80) * (1 - (s.competition - 60) / 200) *
      (0.9 + s.sizeYi / 4200) * ramp * wave;
    revenueFx = revenueCnyBase / s.fxBase;
    laborFx = s.laborMonth / s.fxBase / 30;
    foodFx = revenueFx * OVERSEAS_FOOD_RATE;
    var supply = (o.supply && o.supply.status === 'active' && o.supply.marketId === s.marketId)
      ? o.supply : null;
    if (supply) {
      var mode = _ovMode(supply.mode);
      supplyMode = supply.mode;
      tariffFx = foodFx * m.tariffRate;
      var goodsMonthCny = foodFx * s.fxBase * 30;
      freightFx = (mode.freightBase * m.freightFactor / 30) *
        (goodsMonthCny / OVERSEAS_SUPPLY_GOODS_MONTH) / s.fxBase;
    } else {
      localPremiumFx = foodFx * OVERSEAS_LOCAL_PREMIUM;
    }
  }
  var foodCostFx = foodFx + localPremiumFx;
  var totalCostFx = rentFx + laborFx + foodCostFx + tariffFx + freightFx;
  var netFx = revenueFx - totalCostFx;
  var netCny = Math.round(netFx * rate);
  var revenueCny = Math.round(revenueFx * rate);
  var applied = _ovApplyNetCny(s, netCny,
    '海外首店当日结算：' + m.name + '（第 ' + day + ' 天）');
  var r2 = function (v) { return Math.round(v * 100) / 100; };
  var entry = {
    day: day, kind: paused ? 'paused' : 'open', currency: s.currency, rate: rate,
    revenueFx: r2(revenueFx), rentFx: r2(rentFx), laborFx: r2(laborFx),
    foodFx: r2(foodFx), localPremiumFx: r2(localPremiumFx),
    tariffFx: r2(tariffFx), freightFx: r2(freightFx),
    supplyMode: paused ? 'paused' : supplyMode,
    totalCostFx: r2(totalCostFx), netFx: r2(netFx),
    revenueCny: revenueCny, costCny: revenueCny - netCny, netCny: netCny,
    cashDeltaCny: applied.cashDeltaCny, debtAddedCny: applied.debtAddedCny,
    debtRepaidCny: applied.debtRepaidCny, receivableAddedCny: applied.receivableAddedCny,
    debtCny: s.debtCny
  };
  s.ledger.push(entry);
  if (s.ledger.length > OVERSEAS_LEDGER_CAP) {
    s.ledger.splice(0, s.ledger.length - OVERSEAS_LEDGER_CAP);
  }
  s.totals.days += 1;
  s.totals.revenueCny += revenueCny;
  s.totals.costCny += entry.costCny;
  s.totals.netCny += netCny;
  s.totals.cashDeltaCny += applied.cashDeltaCny;
  s.lastSettledDay = day;
  if (applied.debtAddedCny > 0) {
    _ovLog(o, day, m.name + '首店这天亏了 ' + _ovMoney(-netCny) +
      '（折人民币），账上现金只够付 ' + _ovMoney(-applied.cashDeltaCny) +
      '，还欠 ' + _ovMoney(applied.debtAddedCny) + ' 记在账上，一共欠 ' +
      _ovMoney(s.debtCny) + '，往后盈利先还这笔。', -applied.cashDeltaCny);
  }
  return entry;
}

/* ================= 日界推进（幂等） ================= */
function overseasV255Tick(day) {
  var o = _ovPeek();
  if (!o) return { ok: true, changed: false }; /* 没动过就零变化 */
  _ovHeal(o);
  var target = _ovNum(day) != null ? Math.floor(day) : _ovDay();
  if (target <= o.lastTickDay) {
    return { ok: true, changed: false, charged: 0, settledDays: 0, netCny: 0, cashDeltaCny: 0 };
  }
  var changed = false, charged = 0, settledDays = 0, netCnySum = 0, cashDeltaSum = 0;
  var fromDay = o.lastTickDay;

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

  /* 逐日往前走：供应链月维护费到日子真扣（现金不够就先停下这条
   * 线路并明说，不硬扣、不欠账，之后食材改本地采购价进每日账），
   * 海外首店逐日结算。两笔账按日子先后走，跨多少天补多少天。 */
  for (var d = fromDay + 1; d <= target; d++) {
    var s = o.supply;
    if (s && s.status === 'active') {
      var m3 = _ovMarket(s.marketId), mode = _ovMode(s.mode);
      while (s.status === 'active' && s.nextChargeDay <= d) {
        var chargeDay = s.nextChargeDay;
        if (!_ovCanPay(s.monthlyFee) ||
            !_ovSpend(s.monthlyFee, '跨境供应链维护费：' + m3.name + ' · ' + mode.label)) {
          s.status = 'suspended';
          s.stoppedReason = '现金不够付维护费，线路先停下了';
          s.stoppedDay = chargeDay;
          _ovLog(o, chargeDay, '账上现金不够付' + m3.name + '线路的维护费（每 30 天 ' +
            _ovMoney(s.monthlyFee) + '），线路先停下了，没扣钱也没欠账。' +
            (o.store && o.store.status === 'open'
              ? '店里食材先改本地采购，价钱高 ' + Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '%。' : '') +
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
    var entry = _ovSettleStoreDay(o, d);
    if (entry) {
      settledDays += 1;
      netCnySum += entry.netCny;
      cashDeltaSum += entry.cashDeltaCny;
      changed = true;
    }
  }

  o.lastTickDay = target;
  if (changed) _ovBump();
  return { ok: true, changed: changed, charged: charged,
    settledDays: settledDays, netCny: netCnySum, cashDeltaCny: cashDeltaSum };
}
/* v2.54 旧名兼容：与 overseasV255Tick 同一个入口，协调员日界挂
 * overseasV255Tick 即可；两个都挂也幂等，第二回零变化。 */
function overseasV254Tick(day) { return overseasV255Tick(day); }

/* ================= 只读总览（不落键、不动现金） ================= */
function overseasOverview() {
  var o = _ovPeek();
  var day = _ovDay();
  var markets = OVERSEAS_MARKETS.map(function (m) {
    var r = o && o.research ? o.research[m.id] : null;
    var status = !r ? 'none' : r.status;
    return {
      id: m.id, name: m.name, status: status,
      currency: m.currency, currencyLabel: m.currencyLabel,
      todayRate: overseasFxRate(m.id, day), teamSize: m.teamSize,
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
        : null,
      canOpen: p.status === 'ready' && !(o.store &&
        (o.store.status === 'open' || o.store.status === 'paused' || o.store.status === 'closed')),
      openCost: OVERSEAS_OPEN_COST,
      currency: pm ? pm.currency : '', currencyLabel: pm ? pm.currencyLabel : '',
      todayRate: pm ? overseasFxRate(pm.id, day) : null,
      teamSize: pm ? pm.teamSize : null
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
  var store = null;
  if (o && o.store) {
    var st3 = o.store, stm = _ovMarket(st3.marketId);
    var cc = _ovCloseCost(st3);
    store = {
      marketId: st3.marketId, marketName: stm ? stm.name : '', status: st3.status,
      openedDay: st3.openedDay, pausedDay: st3.pausedDay, closedDay: st3.closedDay,
      currency: st3.currency, currencyLabel: st3.currencyLabel,
      todayRate: overseasFxRate(st3.marketId, day),
      rentMonth: st3.rentMonth, laborMonth: st3.laborMonth,
      teamSize: st3.teamSize, wageMonth: st3.wageMonth,
      openCost: st3.openCost, debtCny: st3.debtCny, receivableCny: st3.receivableCny,
      lastSettledDay: st3.lastSettledDay,
      closeCost: st3.status === 'closed' ? st3.closeCost : cc.total,
      closeSeverance: cc.severance, closeLeaseExit: cc.leaseExit,
      closePaidCny: st3.closePaidCny || 0, closeDebtCny: st3.closeDebtCny || 0,
      supplyLive: !!(o.supply && o.supply.status === 'active' &&
        o.supply.marketId === st3.marketId),
      localPremiumRate: OVERSEAS_LOCAL_PREMIUM,
      totals: { days: (st3.totals && st3.totals.days) || 0,
        revenueCny: (st3.totals && st3.totals.revenueCny) || 0,
        costCny: (st3.totals && st3.totals.costCny) || 0,
        netCny: (st3.totals && st3.totals.netCny) || 0,
        cashDeltaCny: (st3.totals && st3.totals.cashDeltaCny) || 0 },
      ledger: Array.isArray(st3.ledger) ? st3.ledger.slice() : []
    };
  }
  return {
    started: !!o, day: day, markets: markets, prep: prep, supply: supply, store: store,
    openCost: OVERSEAS_OPEN_COST,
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
  if (ov.store && (ov.store.status === 'open' || ov.store.status === 'paused')) {
    h += '<p>' + _ovEsc(ov.store.marketName) + '首店已经开业，店里收' +
      _ovEsc(ov.store.currencyLabel) + '，每日的账按当日汇率折成人民币进出公司现金，' +
      '逐日记在下面。</p>';
  } else if (ov.store && ov.store.status === 'closed') {
    h += '<p>' + _ovEsc(ov.store.marketName) + '首店已经关了，账留档在下面。' +
      '想再往海外走，重新调研、重新筹备一家。</p>';
  } else {
    h += '<p>先把海外市场摸清楚，再一步步筹备首店。筹备完成也只是待择日开业，' +
      '不会自己开门，也不会有海外进账——开业的日子由你来定。</p>';
  }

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
        ' 分，本地团队月工资一共约 ' + _ovMoney(r.laborMonth) + '。' + _ovEsc(r.note);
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
  var storeClosed = !!(ov.store && ov.store.status === 'closed');
  if (!prep || prep.status === 'abandoned' || storeClosed) {
    if (storeClosed) {
      h += '<p>' + _ovEsc(ov.store.marketName) + '首店已经关了（第 ' + ov.store.closedDay +
        ' 天关的），遣散与退租一共花了 ' + _ovMoney(ov.store.closeCost) +
        '。想再来，重新选一个调研完的市场筹备新店，筹备的钱重新花。</p>';
    } else if (prep && prep.status === 'abandoned') {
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
    if (prep.status === 'ready' && ov.store &&
        (ov.store.status === 'open' || ov.store.status === 'paused')) {
      h += '<p>筹备的四步都走完了，这家店第 ' + ov.store.openedDay + ' 天已经开业，' +
        '经营账记在下面。</p>';
    } else if (prep.status === 'ready') {
      var pmk = _ovMarket(prep.marketId);
      var supplyLive = !!(ov.supply && ov.supply.status === 'active' &&
        ov.supply.marketId === prep.marketId);
      h += '<p>筹备完成，待择日开业。眼下还没开门，不在门店名单里，也没有海外进账，' +
        '等你定开业的日子。开业费 ' + _ovMoney(OVERSEAS_OPEN_COST) + '，点开业当天真扣，' +
        '现金不够就先不开。开业后店里收' + _ovEsc(prep.currencyLabel) + '（' +
        _ovEsc(prep.currency) + '），今日汇率 ' + _ovRateText(pmk, prep.todayRate) +
        '，每日净额按当日汇率折人民币进出公司现金；本地团队 ' + prep.teamSize +
        ' 人，工资逐日扣。' + (supplyLive
          ? '跨境线路走着，食材关税运费按实际货量进每日账。'
          : '眼下没有走着的跨境线路，食材先在当地采购，价钱高 ' +
            Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '%，差价进每日账；' +
            '也可以先在下面把线路搭好再开业。') + '</p>';
      h += '<p><button onclick="GAME.mut.overseas.openStore()">择日开业：今天开' +
        _ovEsc(prep.marketName) + '首店（开业费 ' + _ovMoney(OVERSEAS_OPEN_COST) +
        '）</button></p>';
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

  if (ov.store) {
    var so = ov.store, smk = _ovMarket(so.marketId);
    h += '<h4>' + _ovEsc(so.marketName) + '首店经营账</h4>';
    if (so.status === 'closed') {
      h += '<p>这家店第 ' + so.openedDay + ' 天开业、第 ' + so.closedDay +
        ' 天关店。遣散本地团队 ' + so.teamSize + ' 人花了 ' + _ovMoney(so.closeSeverance) +
        '，退租花了 ' + _ovMoney(so.closeLeaseExit) + '，现金付了 ' +
        _ovMoney(so.closePaidCny) +
        (so.closeDebtCny > 0 ? '，还欠 ' + _ovMoney(so.closeDebtCny) + ' 记在账上。' : '，全付清了。') +
        '关店后不再结算，下面的账是留档。</p>';
    } else {
      h += '<p>' + (so.status === 'paused'
          ? '眼下暂停营业：没有营收，团队工资和食材不花，铺面租金照付逐日扣。'
          : '正在营业，明日起的每一天都逐日结算。') +
        '第 ' + so.openedDay + ' 天开业，开业费 ' + _ovMoney(so.openCost) +
        ' 已付。店里收' + _ovEsc(so.currencyLabel) + '（' + _ovEsc(so.currency) +
        '），今日汇率 ' + _ovRateText(smk, so.todayRate) +
        '。铺面月租 ' + _ovMoney(so.rentMonth) + '，本地团队 ' + so.teamSize +
        ' 人、每人月薪约 ' + _ovMoney(so.wageMonth) + '，工资一共每月 ' +
        _ovMoney(so.laborMonth) + '，租金工资都逐日扣。' +
        (so.supplyLive
          ? '食材走跨境线路送，关税运费按实际货量进每日账。'
          : '眼下没走跨境线路，食材在当地采购，价钱高 ' +
            Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '%，差价进每日账。') + '</p>';
    }
    if (so.debtCny > 0) {
      h += '<p>这家店还欠着 ' + _ovMoney(so.debtCny) +
        '（亏损或关店时现金不够付的部分），记在账上不藏；往后盈利先还这笔，余下才进公司现金。</p>';
    }
    if (so.receivableCny > 0) {
      h += '<p>还有 ' + _ovMoney(so.receivableCny) + ' 盈利没能进到公司现金，记在账上等着收。</p>';
    }
    if (!so.totals.days) {
      h += '<p>还没有结算过的日子，明日起逐日记账：外币营收、租金、工资、食材、' +
        '关税运费一笔笔列清，再按当日汇率折人民币。</p>';
    } else {
      h += '<p>开业以来结算了 ' + so.totals.days + ' 天：营收折人民币一共 ' +
        _ovMoney(so.totals.revenueCny) + '，各项花费一共 ' + _ovMoney(so.totals.costCny) +
        '，净额 ' + _ovMoney(so.totals.netCny) + '，实际进出公司现金 ' +
        _ovMoney(so.totals.cashDeltaCny) + '。</p>';
      h += '<ul>';
      so.ledger.slice(-7).reverse().forEach(function (e) {
        if (e.kind === 'paused') {
          h += '<li>第 ' + e.day + ' 天（暂停营业）：租金 ' + _ovFxText(smk, e.rentFx) +
            '，当日汇率 ' + _ovRateText(smk, e.rate) + '，折人民币亏 ' +
            _ovMoney(-e.netCny) + '，现金' +
            (e.cashDeltaCny < 0 ? '付了 ' + _ovMoney(-e.cashDeltaCny) : '没付') +
            (e.debtAddedCny > 0 ? '，欠账添了 ' + _ovMoney(e.debtAddedCny) : '') + '。</li>';
        } else {
          h += '<li>第 ' + e.day + ' 天：营收 ' + _ovFxText(smk, e.revenueFx) +
            '，租金 ' + _ovFxText(smk, e.rentFx) + '，工资 ' + _ovFxText(smk, e.laborFx) +
            '，食材 ' + _ovFxText(smk, e.foodFx + e.localPremiumFx) +
            (e.localPremiumFx > 0
              ? '（含本地采购价高 ' + Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '% 的差价 ' +
                _ovFxText(smk, e.localPremiumFx) + '）'
              : '，关税 ' + _ovFxText(smk, e.tariffFx) + '，运费 ' + _ovFxText(smk, e.freightFx)) +
            '，净额 ' + _ovFxText(smk, e.netFx) + '，当日汇率 ' + _ovRateText(smk, e.rate) +
            '，折人民币' + (e.netCny >= 0 ? '赚 ' + _ovMoney(e.netCny) : '亏 ' + _ovMoney(-e.netCny)) +
            '，现金' + (e.cashDeltaCny > 0 ? '进了 ' + _ovMoney(e.cashDeltaCny)
              : e.cashDeltaCny < 0 ? '付了 ' + _ovMoney(-e.cashDeltaCny) : '没进没出') +
            (e.debtRepaidCny > 0 ? '，先还了欠账 ' + _ovMoney(e.debtRepaidCny) : '') +
            (e.debtAddedCny > 0 ? '，欠账添了 ' + _ovMoney(e.debtAddedCny) : '') + '。</li>';
        }
      });
      h += '</ul>';
      if (so.ledger.length > 7) {
        h += '<p>逐日账留了最近 ' + so.ledger.length + ' 天，更早的收进累计里了。</p>';
      }
    }
    if (so.status === 'open') {
      h += '<p><button onclick="GAME.mut.overseas.pauseStore()">暂停营业（租金照付）</button> ' +
        '<button onclick="GAME.mut.overseas.closeStore()">关店（遣散与退租一共 ' +
        _ovMoney(so.closeCost) + '）</button></p>';
    } else if (so.status === 'paused') {
      h += '<p><button onclick="GAME.mut.overseas.resumeStore()">恢复营业</button> ' +
        '<button onclick="GAME.mut.overseas.closeStore()">关店（遣散与退租一共 ' +
        _ovMoney(so.closeCost) + '）</button></p>';
    }
  }

  h += '<h4>跨境供应链</h4>';
  var supply = ov.supply;
  var prepLive = prep && prep.status !== 'abandoned';
  var storeLive = !!(ov.store && (ov.store.status === 'open' || ov.store.status === 'paused'));
  if (storeClosed) {
    h += '<p>首店已经关了，给它送货的线路也停了，往后不再扣维护费。' +
      '重新筹备新店后再搭新线路。</p>';
  } else if (!prepLive) {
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
      '搭建费和月维护费真从账上扣；' + (storeLive
        ? '搭好后食材改走这条线路，关税运费按实际货量进每日账，' +
          '不再付本地采购高 ' + Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '% 的差价。' +
          '下面各档的关税运费是按每月约 ' + _ovMoney(OVERSEAS_SUPPLY_GOODS_MONTH) +
          ' 货值估的估算，实际按当日货量算。'
        : '关税和运费眼下只是估算——按每月约 ' +
          _ovMoney(OVERSEAS_SUPPLY_GOODS_MONTH) + ' 货值估，没有真货在走就不扣，' +
          '开业后按实际货量另算。') + '</p>';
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
    if (est2 && storeLive && supply.status === 'active') {
      h += '<p>店里的食材正走这条线路，关税与运费按当日实际货量进每日经营账，' +
        '逐日列在上面。路上约 ' + est2.transitDays + ' 天。</p>';
    } else if (est2) {
      h += '<p>关税与运费估算：按每月约 ' + _ovMoney(est2.goodsMonth) + ' 货值估，' +
        '关税每月约 ' + _ovMoney(est2.tariffMonth) + '，运费每月约 ' +
        _ovMoney(est2.freightMonth) + '，路上约 ' + est2.transitDays +
        ' 天。' + (storeLive
          ? '线路眼下停着，食材改本地采购，价钱高 ' +
            Math.round(OVERSEAS_LOCAL_PREMIUM * 100) + '% 进每日账；恢复线路后关税运费按实际货量算。'
          : '眼下没有真货在走，这两笔不从账上扣，开业后按实际货量另算。') + '</p>';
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
    if (GAME.mut) {
      if (!GAME.mut.overseas) GAME.mut.overseas = {};
      var _ovMut = { startResearch: overseasStartResearch, startPrep: overseasStartPrep,
        startNextStage: overseasStartNextStage, pausePrep: overseasPausePrep,
        resumePrep: overseasResumePrep, abandonPrep: overseasAbandonPrep,
        buildSupply: overseasBuildSupply, stopSupply: overseasStopSupply,
        resumeSupply: overseasResumeSupply, openStore: overseasOpenStore,
        pauseStore: overseasPauseStore, resumeStore: overseasResumeStore,
        closeStore: overseasCloseStore, tick: overseasV255Tick };
      Object.keys(_ovMut).forEach(function (k) {
        if (typeof GAME.mut.overseas[k] !== 'function') GAME.mut.overseas[k] = _ovMut[k];
      });
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 已有区块 sandbox/overseas.js，store.js 之后即可
 *    （全守卫）。全局名：OVERSEAS_* 常量 / overseas* 函数（含
 *    overseasOpenStore / overseasPauseStore / overseasResumeStore /
 *    overseasCloseStore / overseasFxRate）/ overseasV255Tick /
 *    overseasRestore / overseasHTML / overseasOverview；
 *    GAME.mut.overseas.*（含 openStore / pauseStore / resumeStore /
 *    closeStore，tick 指向 overseasV255Tick）与
 *    GAME.sel.overseasOverview 已薄注册，按钮 onclick 直调
 *    GAME.mut.overseas.*。
 * 2) 日界 tick：请把日界推进处改调 overseasV255Tick(day)（幂等；
 *    玩家没动过时零变化）。调研出报告、筹备步办完、供应链月维护
 *    费、海外首店逐日结算都在里面；筹备下一步与开业不会自动开、
 *    不会自动扣，等老板亲手点。旧名 overseasV254Tick 是同一入口
 *    的兼容别名（sim.js 现挂旧名也能跑通结算），两个都挂也幂等。
 * 3) save.js 恢复段维持 v2.54 那一行（format 仍为 1）：
 *      if (g && g.overseas) { try { GAME.state.overseas = _saveClone(g.overseas);
 *        if (typeof overseasRestore === 'function') overseasRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.overseas 一个（门店与逐日账
 *    都在里面）；overseasRestore 会自愈 v2.54 旧档缺的门店字段。
 * 4) 界面挂载：总部或战略相关页面拼 overseasHTML()；宿主在调用
 *    GAME.mut.overseas.* 后重渲染本卡片，失败时把返回的 reason
 *    显示给老板。
 * 5) 铁律提醒：没开业就零营收零结算；开业后海外首店在本文件里
 *    单独记账，不往国内门店名单里加店（国内经营账不被它污染，
 *    海外净额只以人民币真进/真出公司现金）。跨境供应链是往外
 *    送货的账，与进口原料分开，不双计；开业前关税运费只是估算
 *    展示不扣账，开业后按实际货量进每日账。 */
