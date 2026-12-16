/* ================= 集团财务深化（sandbox/groupfin.js）v2.58 =================
 * 老板亲手把已经在做的生意登记成子公司，再看一本合并账。
 * 默认开局零变化：没登记就不落键（GAME.state.groupfin），只读
 * 与渲染不落键、不动现金；第一次成功登记才落键。
 *
 *  1) 子公司登记：能登记的只有已经真实存在的两类生意——海外
 *     正在营业（或暂停营业）的门店（只读窥视 GAME.state.overseas，
 *     不惊动那边的账、不替它落键），和已经设立的区域总部（只读
 *     窥视 GAME.state.region）。读不到对应生意就明示暂无、不能
 *     登记，绝不编一家出来。登记费 ¥100,000 当场真扣（含头一个
 *     月），往后每满 30 天管理费 ¥12,000 真扣；现金不够付管理
 *     费就记欠账明示，往后每天重试补付，老板也可亲手补清。
 *     可以撤销登记：往后不再扣管理费，登记费不退，欠账还欠着，
 *     补清了才能把同一门生意重新登记。登记只是把这门生意纳入
 *     集团账目，海外店、区域总部原来的经营与收费照旧，不另起
 *     一套账、不重复收费。
 *
 *  2) 合并报表（只读现算，不动现金）：母公司一行读真实账——
 *     现金与贷款读公司总账，本月营收与净利润读当月账目
 *     （finMonthPL，守卫式调用，读不到标暂无不编数）；子公司
 *     逐家列示真实数并注明来源：海外店读它自己的累计营收、
 *     成本、净额与已进母公司现金的数，区域总部读它累计协同
 *     省下的钱、已付运营费与欠账。没登记的生意不进合并范围；
 *     登记了但原来的账读不到时，那一家标暂无、合并数明示不全，
 *     不拿零冒充。
 *
 *  3) 内部往来抵消：海外净额、区域协同省下的钱、区域运营费、
 *     登记费与管理费，这些钱都已经真实进出过母公司现金。合并
 *     时逐笔列示抵消，同一笔钱不算两遍，并给出对平的账：
 *     母公司现金 + 子公司已进出母公司现金的数 + 抵消数 =
 *     合并现金（就是母公司现金这一口袋钱）；子公司累计贡献 =
 *     已进出母公司现金的数 + 尚未结清的内部往来（海外还没结清
 *     的净额、区域运营费欠账、管理费欠账），两边逐分对平。
 *     本月合并净利润就是母公司当月净利润——子公司的钱发生时
 *     已经流进母公司的月账，再加一遍就是双计；区域协同按月
 *     拆不开的数明示暂无，不硬拆。
 *
 * v2.58 子公司深化（全部老板亲手点、默认零变化）：
 *  4) 本月单列：每家子公司本月营收 / 利润 / 现金变化单列看——
 *     海外店逐日账按当月逐笔加，区域总部读它自己的结算记录
 *     （运营费与协同省下的钱；它不直接卖货，营收标暂无）。
 *     读不到标暂无不编数。单列只是把已经流进母公司月账的钱
 *     拆开看，合并本月净利润不再叠加，不双计。
 *  5) 资金调拨：母公司往子公司账上拨钱（下拨真扣母公司现金、
 *     进子公司账上现金），子公司往母公司上划（真进母公司
 *     现金、子公司账上真扣）；子公司欠着管理费时，上划先拿
 *     去补清欠账，剩下的才算上划。现金不够整笔拒绝、零副作用，
 *     每一笔都记在往来记录与子公司自己的调拨账上，合并时
 *     逐笔抵消。合并现金 = 母公司现金 + 子公司账上现金。
 *  6) 考核与分红：老板亲手考核，按累计净贡献（已算设立筹备、
 *     登记管理费与欠账）与本月利润定达标 / 待改进，记录留档；
 *     待改进明示差在哪、怎么整改。达标了可分红上缴，上限是
 *     还没分过的净贡献的一半，分红真进母公司现金、子公司
 *     留存真扣（账上现金先扣），不算本月营收利润、不双计。
 *  7) 累计贡献补齐：区域总部设立费读它自己的记录，海外筹备费
 *     与开业费读筹备记录与门店自己的账，纳入对应子公司累计
 *     贡献（已付的钱合并时抵消）；读不到的那截标暂无、不编数，
 *     累计贡献 = 已进出母公司现金 + 尚未结清仍逐分对平。
 *
 * v2.59 子公司独立授信（全部老板亲手点、默认零变化）：
 *  8) 已登记子公司可亲手申请独立授信额度，按它自己的累计净
 *     贡献核额：母公司担保的额度是净贡献八成、利息低些；不
 *     担保的额度是净贡献一半、利息高些，风险当场明示——担保
 *     了到期子公司还不上，母公司要替它还、钱从母公司现金出；
 *     不担保银行只找子公司，还不上就欠在子公司账上、不能再
 *     提款也不能分红。净贡献还没回正、欠着管理费的，先不给
 *     额度，还差多少明示。提款真进子公司账上现金、记子公司
 *     自己的借款，与母公司贷款分开列、合并时相加不双计；每
 *     满 30 天利息从子公司账上真扣，账上不够的记欠息。还款
 *     先还欠息、再还本金，从子公司账上出。额度 180 天到期：
 *     到期先从子公司账上还，担保的差多少母公司替还多少（子
 *     公司往后上划先补管理费欠账、再还母公司替还的钱），不
 *     担保的差额欠在子公司账上、利息照算。利息是这家子公司
 *     的花费，进它累计贡献；提款还款本金只是借钱还钱，不算
 *     营收利润。海外子公司的周转金预拨也并进合并账：店里
 *     口袋的钱算子公司账上现金，预拨出去还没回来的逐笔抵消。
 *
 * 现金进出全走公司总账（GAME.mut.money.spend / earn），整笔办、办不
 * 动整笔拒绝、零副作用。日界推进走 groupfinV257Tick(day)，
 * 幂等；没这个键时直接返回、零变化。旧档残缺字段由
 * groupfinRestore() 自愈，只修自己的键，不碰海外与区域的账，
 * 换档不会把旧登记重放到新档上。界面文案只写游戏世界里的事。
 * 加载位置建议：store.js 之后即可，其余全守卫。
 */

/* ---- 数值集中于此 ---- */
var GROUPFIN_PARAMS = {
  setupFeeYuan: 100000,     // 登记一家子公司的登记费，含头一个月
  monthlyFeeYuan: 12000,    // 每家子公司每 30 天的管理费
  billCycleDays: 30,        // 管理费周期（天），自登记日起算
  transferPresetYuan: 50000, // 界面一键调拨的金额，老板也可另填数
  dividendPayoutRatio: 0.5, // 分红上限占还没分过的净贡献的份额
  assessmentValidDays: 90,  // 一次考核达标后多久内可凭它分红
  transferLogCap: 30,       // 每家子公司留多少笔调拨记录
  assessmentCap: 12,        // 每家子公司留多少次考核记录
  /* v2.59 子公司独立授信 */
  creditLimitRatioGuaranteed: 0.8, // 母公司担保：额度占净贡献的份额
  creditLimitRatioPlain: 0.5,      // 不担保：额度占净贡献的份额
  creditLimitCapYuan: 2000000,     // 一家子公司额度上限
  creditRateGuaranteed: 0.048,     // 担保年息
  creditRatePlain: 0.066,          // 不担保年息
  creditTermDays: 180,             // 额度期限（天），到期本金要还清
  creditInterestCycleDays: 30,     // 每满这么多天扣一次利息
  creditDrawPresetYuan: 50000,     // 界面一键提款/还款的金额
  creditLogCap: 30,                // 每家子公司留多少笔提款还款记录
  logCap: 60
};
/* 候选生意的叫法：只认这几个已有的市场与城市群，读不到不编。 */
var GROUPFIN_MARKET_NAMES = {
  singapore: '新加坡', bangkok: '曼谷', kualalumpur: '吉隆坡', sydney: '悉尼'
};
var GROUPFIN_CLUSTER_NAMES = {
  gba: '粤港澳大湾区', yrd: '长三角', jjj: '京津冀'
};

/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _gfDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _gfState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _gfDay() { var st = _gfState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _gfNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _gfMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _gfEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _gfJsId(s) { return _gfEsc(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")); }
function _gfCash() { var st = _gfState(); return st && st.money ? _gfNum(st.money.cash) : null; }
function _gfSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'groupfin' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _gfEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'groupfin' }, memo: why });
    }
  } catch (e) {}
  return false;
}
/* 某一天属于哪个月（与母公司月账同一把尺），读不到返回 null。 */
function _gfYmOfDay(day) {
  try {
    var ym = null;
    if (typeof finYmOfDay === 'function') ym = finYmOfDay(day);
    else if (typeof SIM !== 'undefined' && SIM && typeof SIM._taxYm === 'function') ym = SIM._taxYm(day).ym;
    return (typeof ym === 'string' && /^\d{4}-\d{2}$/.test(ym)) ? ym : null;
  } catch (e) { return null; }
}
function _gfBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function _gfFeed(title, body) {
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', title + '：' + body, '经营'); } catch (e) {}
}

/* 只读现有状态（不落键）；第一次成功登记时才 _gfEnsure 落键。 */
function _gfPeek() {
  var st = _gfState();
  return (st && st.groupfin && typeof st.groupfin === 'object' && !Array.isArray(st.groupfin)) ? st.groupfin : null;
}
function _gfEnsure() {
  var st = _gfState();
  if (!st) return null;
  if (!st.groupfin || typeof st.groupfin !== 'object' || Array.isArray(st.groupfin)) {
    st.groupfin = { subs: [], log: [], lastDay: _gfDay(), lastTickDay: _gfDay(), seq: 0 };
  }
  _gfHeal(st.groupfin);
  return st.groupfin;
}
function _gfHealSub(sub) {
  if (!sub || typeof sub !== 'object' || Array.isArray(sub)) return null;
  if (sub.kind !== 'overseas' && sub.kind !== 'region') return null;
  if (typeof sub.sourceId !== 'string' || !sub.sourceId) return null;
  if (typeof sub.name !== 'string' || !sub.name) return null;
  if (typeof sub.id !== 'string' || !sub.id) sub.id = 'sub-' + sub.sourceId;
  sub.active = !!sub.active;
  if (_gfNum(sub.registeredDay) == null) sub.registeredDay = _gfDay();
  if (_gfNum(sub.closedDay) == null) sub.closedDay = null;
  if (sub.active && _gfNum(sub.nextBillDay) == null) {
    sub.nextBillDay = sub.registeredDay + GROUPFIN_PARAMS.billCycleDays;
    if (sub.nextBillDay <= _gfDay()) sub.nextBillDay = _gfDay() + GROUPFIN_PARAMS.billCycleDays;
  }
  if (!sub.active) sub.nextBillDay = _gfNum(sub.nextBillDay);
  ['setupFeesPaidYuan', 'mgmtFeesPaidYuan', 'arrearsYuan', 'registerCount'].forEach(function (k) {
    if (_gfNum(sub[k]) == null || sub[k] < 0) sub[k] = 0;
    sub[k] = Math.round(sub[k]);
  });
  if (sub.registerCount < 1) sub.registerCount = 1;
  /* v2.58 新账懒补齐：旧档登记账没有这些字段时补零，不编钱。 */
  ['cashYuan', 'transfersDownYuan', 'transfersUpYuan', 'dividendsPaidYuan'].forEach(function (k) {
    if (_gfNum(sub[k]) == null || sub[k] < 0) sub[k] = 0;
    sub[k] = Math.round(sub[k]);
  });
  if (!Array.isArray(sub.transfers)) sub.transfers = [];
  sub.transfers = sub.transfers.filter(function (e) {
    return e && typeof e === 'object' && (e.dir === 'down' || e.dir === 'up') &&
      _gfNum(e.amountYuan) != null && e.amountYuan > 0;
  }).slice(-GROUPFIN_PARAMS.transferLogCap);
  if (!Array.isArray(sub.assessments)) sub.assessments = [];
  sub.assessments = sub.assessments.filter(function (e) {
    return e && typeof e === 'object' && (e.grade === '达标' || e.grade === '待改进');
  }).slice(-GROUPFIN_PARAMS.assessmentCap);
  if (_gfNum(sub.lastDividendDay) == null) sub.lastDividendDay = null;
  /* v2.59 独立授信懒补齐：旧档没有这本账是真没申请过，留空；
   * 有账的把残缺字段补齐，不编额度、不编借款。 */
  if (sub.credit != null) {
    var cr = sub.credit;
    if (!cr || typeof cr !== 'object' || Array.isArray(cr) ||
        _gfNum(cr.limitYuan) == null || cr.limitYuan <= 0) {
      sub.credit = null;
    } else {
      cr.limitYuan = Math.round(cr.limitYuan);
      cr.guaranteed = !!cr.guaranteed;
      if (_gfNum(cr.annualRate) == null || cr.annualRate <= 0) {
        cr.annualRate = cr.guaranteed
          ? GROUPFIN_PARAMS.creditRateGuaranteed : GROUPFIN_PARAMS.creditRatePlain;
      }
      if (_gfNum(cr.approvedDay) == null) cr.approvedDay = _gfDay();
      if (_gfNum(cr.dueDay) == null) cr.dueDay = cr.approvedDay + GROUPFIN_PARAMS.creditTermDays;
      ['debtYuan', 'interestArrearsYuan', 'interestPaidYuan', 'drawnTotalYuan',
       'repaidTotalYuan', 'guaranteePaidYuan', 'guaranteeOwedYuan',
       'guaranteeArrearsYuan', 'interestGuaranteePaidYuan',
       'guaranteeArrearsInterestYuan'].forEach(function (k) {
        if (_gfNum(cr[k]) == null || cr[k] < 0) cr[k] = 0;
        cr[k] = Math.round(cr[k]);
      });
      if (_gfNum(cr.nextInterestDay) == null) cr.nextInterestDay = null;
      cr.overdue = !!cr.overdue && (cr.debtYuan > 0 || cr.interestArrearsYuan > 0);
      cr.maturityHandled = !!cr.maturityHandled;
      if (!Array.isArray(cr.records)) cr.records = [];
      cr.records = cr.records.filter(function (e) {
        return e && typeof e === 'object' &&
          ['draw', 'repay', 'interest', 'guarantee'].indexOf(e.kind) >= 0 &&
          _gfNum(e.amountYuan) != null && e.amountYuan > 0;
      }).slice(-GROUPFIN_PARAMS.creditLogCap);
    }
  } else {
    sub.credit = null;
  }
  return sub;
}
function _gfHeal(s) {
  if (!Array.isArray(s.subs)) s.subs = [];
  var seen = {};
  s.subs = s.subs.map(_gfHealSub).filter(function (sub) {
    if (!sub || seen[sub.sourceId]) return false; /* 同一门生意只留一本登记账 */
    seen[sub.sourceId] = true;
    return true;
  });
  if (!Array.isArray(s.log)) s.log = [];
  s.log = s.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (s.log.length > GROUPFIN_PARAMS.logCap) s.log = s.log.slice(s.log.length - GROUPFIN_PARAMS.logCap);
  if (_gfNum(s.lastDay) == null) s.lastDay = _gfDay();
  if (_gfNum(s.lastTickDay) == null) s.lastTickDay = _gfDay();
  if (_gfNum(s.seq) == null) s.seq = 0;
  return s;
}
function groupfinRestore() {
  var s = _gfPeek();
  if (!s) return false; /* 没这个键就不落键，开局样子照旧 */
  _gfHeal(s); /* 只修自己的登记账，不碰海外与区域的账，防串档重放 */
  return true;
}
function _gfLog(s, day, text, amount) {
  s.seq += 1;
  s.log.push({ id: 'gf' + s.seq, day: day, text: text, amount: Math.round(+amount || 0) });
  if (s.log.length > GROUPFIN_PARAMS.logCap) s.log.splice(0, s.log.length - GROUPFIN_PARAMS.logCap);
}
function _gfFindSub(s, idOrSource) {
  if (!s || !Array.isArray(s.subs)) return null;
  for (var i = 0; i < s.subs.length; i++) {
    if (s.subs[i].id === idOrSource || s.subs[i].sourceId === idOrSource) return s.subs[i];
  }
  return null;
}

/* ---- 守卫窥视：海外与区域的账只读，不调用对方的落键入口 ---- */
function _gfOverseasRaw() {
  var st = _gfState();
  return (st && st.overseas && typeof st.overseas === 'object' && !Array.isArray(st.overseas)) ? st.overseas : null;
}
function _gfRegionRaw() {
  var st = _gfState();
  return (st && st.region && typeof st.region === 'object' && !Array.isArray(st.region)) ? st.region : null;
}
function _gfOverseasStores() {
  var o = _gfOverseasRaw();
  if (!o) return null;
  var list = Array.isArray(o.stores) ? o.stores.slice() : [];
  if (!list.length && o.store && typeof o.store === 'object') list = [o.store];
  return list.filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); });
}
function _gfStoreSourceId(store) {
  var id = (typeof store.id === 'string' && store.id) ? store.id
    : ('ov-store-' + (_gfNum(store.storeNo) != null ? Math.round(store.storeNo) : 1));
  return 'overseas:' + id;
}
function _gfStoreName(store) {
  var market = GROUPFIN_MARKET_NAMES[store.marketId] || null;
  if (!market) return null;
  var no = _gfNum(store.storeNo) != null ? Math.round(store.storeNo) : 1;
  return '行无疆·' + market + (no > 1 ? no + '店' : '') + '子公司';
}
function _gfRegionRec(clusterId) {
  var r = _gfRegionRaw();
  if (!r || !r.clusters || typeof r.clusters !== 'object' || Array.isArray(r.clusters)) return null;
  var rec = r.clusters[clusterId];
  return (rec && typeof rec === 'object' && !Array.isArray(rec)) ? rec : null;
}

/* 能登记的生意清单（只读现算）：海外活店 + 已设立的区域总部。
 * 读不到就把暂无的原因写明，清单里不编造。 */
function _gfCandidates() {
  var s = _gfPeek();
  var out = [], notes = [];
  var stores = _gfOverseasStores();
  if (stores == null) {
    notes.push('海外业务暂无：还没有海外门店的账，先把海外首店开起来再来登记。');
  } else {
    var live = stores.filter(function (x) {
      return (x.status === 'open' || x.status === 'paused') && _gfStoreName(x);
    });
    if (!live.length) {
      notes.push('海外业务暂无可登记的门店：海外店还没开业，或已经关了。');
    }
    live.forEach(function (store) {
      var sourceId = _gfStoreSourceId(store);
      var sub = _gfFindSub(s, sourceId);
      out.push({ sourceId: sourceId, kind: 'overseas', name: _gfStoreName(store),
        sourceLabel: '海外门店（' + (GROUPFIN_MARKET_NAMES[store.marketId]) + '，' +
          (store.status === 'paused' ? '暂停营业' : '正在营业') + '）',
        registered: !!(sub && sub.active),
        blockedArrearsYuan: (sub && !sub.active && sub.arrearsYuan > 0) ? sub.arrearsYuan : 0,
        detail: _gfOverseasDetail(store) });
    });
  }
  var region = _gfRegionRaw();
  if (!region) {
    notes.push('区域总部暂无：还没有设立过区域总部，先在城市群里设起来再来登记。');
  } else {
    var activeClusters = Object.keys(GROUPFIN_CLUSTER_NAMES).filter(function (id) {
      var rec = _gfRegionRec(id);
      return !!(rec && rec.active);
    });
    if (!activeClusters.length) {
      notes.push('区域总部暂无可登记的：眼下没有正在运作的区域总部。');
    }
    activeClusters.forEach(function (id) {
      var sourceId = 'region:' + id;
      var sub = _gfFindSub(s, sourceId);
      out.push({ sourceId: sourceId, kind: 'region',
        name: GROUPFIN_CLUSTER_NAMES[id] + '子公司',
        sourceLabel: '区域总部（' + GROUPFIN_CLUSTER_NAMES[id] + '）',
        registered: !!(sub && sub.active),
        blockedArrearsYuan: (sub && !sub.active && sub.arrearsYuan > 0) ? sub.arrearsYuan : 0,
        detail: _gfRegionDetail(_gfRegionRec(id)) });
    });
  }
  out.forEach(function (c) {
    c.eligible = !c.registered && !(c.blockedArrearsYuan > 0);
    c.reason = c.registered ? '已经登记为子公司了。'
      : (c.blockedArrearsYuan > 0
        ? '上次撤销后还欠着 ' + _gfMoney(c.blockedArrearsYuan) + ' 管理费，补清了才能重新登记。'
        : '');
  });
  return { candidates: out, notes: notes };
}
function _gfOverseasDetail(store) {
  var t = (store.totals && typeof store.totals === 'object' && !Array.isArray(store.totals)) ? store.totals : null;
  return {
    status: store.status || null,
    revenueYuan: t ? _gfNum(t.revenueCny) : null,
    costYuan: t ? _gfNum(t.costCny) : null,
    netYuan: t ? _gfNum(t.netCny) : null,
    cashSettledYuan: t ? _gfNum(t.cashDeltaCny) : null,
    debtYuan: _gfNum(store.debtCny),
    receivableYuan: _gfNum(store.receivableCny),
    /* v2.59 周转金预拨：旧店账没有这几笔就是真没预拨过，按零读。 */
    workingCashYuan: Math.max(0, Math.round(_gfNum(store.workingCashCny) || 0)),
    advanceOutstandingYuan: Math.max(0, Math.round(_gfNum(store.advanceOutstandingCny) || 0)),
    advanceGivenYuan: Math.max(0, Math.round(_gfNum(store.advanceGivenCny) || 0)),
    advanceRecalledYuan: Math.max(0, Math.round(_gfNum(store.advanceRecalledCny) || 0)),
    advanceAutoRepaidYuan: Math.max(0, Math.round(_gfNum(store.advanceAutoRepaidCny) || 0))
  };
}
function _gfRegionDetail(rec) {
  if (!rec) return null;
  return {
    active: !!rec.active, synergy: !!rec.synergy,
    savingsGotYuan: _gfNum(rec.savingsGot),
    feesPaidYuan: _gfNum(rec.feesPaid),
    arrearsYuan: _gfNum(rec.arrears)
  };
}

/* ---- v2.58：设立筹备费与本月单列，只读对方真实记录 ---- */
/* 海外筹备费：筹备记录里对上这家店的那一份已花数；开业费读
 * 门店自己的账。哪截读不到哪截标暂无，绝不拿定价冒充实付。 */
function _gfOverseasFounding(store) {
  var openYuan = _gfNum(store.openCost);
  if (openYuan != null && openYuan < 0) openYuan = null;
  var prepYuan = null, o = _gfOverseasRaw();
  if (o) {
    var preps = [];
    if (o.prep && typeof o.prep === 'object' && !Array.isArray(o.prep)) preps.push(o.prep);
    if (Array.isArray(o.prepHistory)) preps = preps.concat(o.prepHistory);
    for (var i = 0; i < preps.length; i++) {
      var pr = preps[i];
      if (pr && typeof pr === 'object' && pr.openedStoreId && store.id &&
          pr.openedStoreId === store.id && _gfNum(pr.spent) != null && pr.spent >= 0) {
        prepYuan = Math.round(pr.spent);
        break;
      }
    }
  }
  var known = (openYuan == null && prepYuan == null) ? null
    : Math.round(openYuan || 0) + (prepYuan || 0);
  return { knownYuan: known, prepYuan: prepYuan,
    openYuan: openYuan == null ? null : Math.round(openYuan),
    complete: openYuan != null && prepYuan != null,
    label: '筹备与开业费（已付）',
    note: known == null ? '这家店的筹备与开业费暂无（记录读不到），累计贡献还没算这截。'
      : (prepYuan == null ? '开业费 ' + _gfMoney(Math.round(openYuan)) +
          ' 已算进累计贡献；筹备费暂无（记录读不到），还没算。'
        : (openYuan == null ? '筹备费 ' + _gfMoney(prepYuan) +
            ' 已算进累计贡献；开业费暂无（记录读不到），还没算。'
          : '筹备费 ' + _gfMoney(prepYuan) + ' 与开业费 ' +
            _gfMoney(Math.round(openYuan)) + ' 都已算进累计贡献。')) };
}
/* 区域总部设立费：先读它自己逐笔留下的设立费账（v2.59 起
 * 独立留账，不随往来记录滚动丢失），逐笔相加；留账还没补过
 * 的旧档退回往来记录里认设立那几笔实付数。两处都找不到就
 * 标暂无，不拿现行价钱冒充当年实付；留账标着不全的，读得
 * 到的那截算进累计贡献，更早那截仍标暂无。 */
function _gfRegionFounding(clusterId) {
  var r = _gfRegionRaw(), name = GROUPFIN_CLUSTER_NAMES[clusterId] || '';
  var rec = _gfRegionRec(clusterId);
  if (rec && Array.isArray(rec.setupFeeRecords)) {
    var kept = rec.setupFeeRecords.filter(function (e) {
      return e && typeof e === 'object' && _gfNum(e.amount) != null && e.amount > 0;
    });
    if (kept.length) {
      var keptTotal = kept.reduce(function (a, e) { return a + Math.round(e.amount); }, 0);
      var keptComplete = rec.setupFeeComplete === true;
      return { knownYuan: keptTotal, prepYuan: null, openYuan: keptTotal,
        complete: keptComplete, label: '区域总部设立费（已付）',
        preserved: true, recordCount: kept.length,
        note: keptComplete
          ? '设立费 ' + _gfMoney(keptTotal) + ' 已算进累计贡献（按区域总部自己的记录）。'
          : '设立费里读得到的 ' + _gfMoney(keptTotal) +
            ' 已算进累计贡献；更早那截暂无（记录没留下来），还没算。' };
    }
    if (rec.setupFeeComplete === true && _gfNum(rec.setupFeesPaid) != null &&
        rec.setupFeesPaid >= 0) {
      var paidTotal = Math.round(rec.setupFeesPaid);
      return { knownYuan: paidTotal, prepYuan: null, openYuan: paidTotal,
        complete: true, label: '区域总部设立费（已付）',
        preserved: true, recordCount: 0,
        note: '设立费 ' + _gfMoney(paidTotal) + ' 已算进累计贡献（按区域总部自己的记录）。' };
    }
  }
  var total = null, count = 0;
  if (r && Array.isArray(r.log) && name) {
    r.log.forEach(function (e) {
      if (e && typeof e.text === 'string' && _gfNum(e.amount) != null && e.amount < 0 &&
          e.text.indexOf(name + '区域总部设立了') === 0) {
        total = (total || 0) + Math.round(-e.amount);
        count += 1;
      }
    });
  }
  return { knownYuan: total, prepYuan: null, openYuan: total,
    complete: total != null, label: '区域总部设立费（已付）',
    preserved: false, recordCount: count,
    note: total == null ? '这个区域总部的设立费暂无（记录读不到），累计贡献还没算这截。'
      : '设立费 ' + _gfMoney(total) + ' 已算进累计贡献（按区域总部自己的记录）。' };
}
function _gfMonthBlank(ym, note) {
  return { ym: ym, available: false, revenueYuan: null, profitYuan: null,
    cashChangeYuan: null, savingsYuan: null, feeYuan: null, note: note };
}
/* 海外本月单列：逐日账里当月每一笔加起来；逐日账读不到、
 * 或当月一笔都读不到，标暂无，不拿累计数拆、不编零。 */
function _gfOverseasMonth(store) {
  var ym = _gfYmOfDay(_gfDay());
  if (!ym) return _gfMonthBlank(null, '眼下是哪一个月读不到，本月单列暂无。');
  if (!Array.isArray(store.ledger)) {
    return _gfMonthBlank(ym, '这家海外店的逐日账暂无，本月营收、利润与现金变化先标暂无。');
  }
  var rev = 0, net = 0, cash = 0, days = 0, bad = false;
  store.ledger.forEach(function (e) {
    if (!e || typeof e !== 'object' || _gfNum(e.day) == null) return;
    if (_gfYmOfDay(Math.floor(e.day)) !== ym) return;
    if (_gfNum(e.revenueCny) == null || _gfNum(e.netCny) == null ||
        _gfNum(e.cashDeltaCny) == null) { bad = true; return; }
    rev += Math.round(e.revenueCny); net += Math.round(e.netCny);
    cash += Math.round(e.cashDeltaCny); days += 1;
  });
  if (bad) return _gfMonthBlank(ym, '这家海外店本月的逐日账不全，本月单列暂无。');
  if (!days) {
    var t = (store.totals && typeof store.totals === 'object') ? store.totals : null;
    if (t && _gfNum(t.days) === 0) {
      return { ym: ym, available: true, revenueYuan: 0, profitYuan: 0,
        cashChangeYuan: 0, savingsYuan: null, feeYuan: null,
        note: '这家店还没结算过，本月营收、利润与现金变化都是零。' };
    }
    return _gfMonthBlank(ym, '这家海外店本月的逐日账暂无，本月单列先标暂无，不拿累计数顶替。');
  }
  return { ym: ym, available: true, revenueYuan: rev, profitYuan: net,
    cashChangeYuan: cash, savingsYuan: null, feeYuan: null,
    note: '本月 ' + days + ' 天逐日账相加，折人民币；利润还没扣登记与管理费。' };
}
/* 区域本月单列：读它自己的结算记录——运营费付了多少、协同
 * 省下多少。本月还没结算过就标暂无；它不直接卖货，营收暂无。 */
function _gfRegionMonth(clusterId) {
  var ym = _gfYmOfDay(_gfDay());
  if (!ym) return _gfMonthBlank(null, '眼下是哪一个月读不到，本月单列暂无。');
  var r = _gfRegionRaw(), name = GROUPFIN_CLUSTER_NAMES[clusterId] || '';
  if (!r || !Array.isArray(r.log) || !name) {
    return _gfMonthBlank(ym, '这个区域总部的结算记录暂无，本月单列先标暂无。');
  }
  var savings = 0, fee = 0, cash = 0, settled = 0;
  r.log.forEach(function (e) {
    if (!e || typeof e.text !== 'string' || _gfNum(e.day) == null) return;
    if (_gfYmOfDay(Math.floor(e.day)) !== ym) return;
    var nums = (e.text.match(/¥[\d,]+/g) || []).map(function (x) {
      return Math.round(+x.slice(1).replace(/,/g, '') || 0);
    });
    if (e.text.indexOf(name + '区域总部运营费') === 0 && e.text.indexOf('已付') >= 0) {
      fee += nums.length ? nums[0] : 0;
      savings += (e.text.indexOf('省下') >= 0 && nums.length > 1) ? nums[1] : 0;
      cash += _gfNum(e.amount) != null ? Math.round(e.amount) : 0;
      settled += 1;
    } else if (e.text.indexOf(name + '区域总部这一期运营费') === 0 &&
        e.text.indexOf('现金不够付') >= 0) {
      fee += nums.length ? nums[0] : 0; /* 这一期欠着，协同停发，现金没动 */
      settled += 1;
    } else if (e.text.indexOf(name + '欠下的运营费') === 0 &&
        e.text.indexOf('补清了') >= 0) {
      cash += _gfNum(e.amount) != null ? Math.round(e.amount) : 0;
      settled += 1;
    }
  });
  if (!settled) {
    return _gfMonthBlank(ym, '这个区域总部本月还没结算过，本月运营费与协同省下的钱暂无。');
  }
  return { ym: ym, available: true, revenueYuan: null,
    profitYuan: savings - fee, cashChangeYuan: cash,
    savingsYuan: savings, feeYuan: fee,
    note: '区域总部不直接卖货，本月营收暂无；本月协同省下 ' + _gfMoney(savings) +
      '、运营费 ' + _gfMoney(fee) + '，还没扣登记与管理费。' };
}
/* 登记着的子公司眼下对应的真实账：读不到返回 available:false。 */
function _gfSubSource(sub) {
  if (sub.kind === 'overseas') {
    var stores = _gfOverseasStores();
    if (!stores) return { available: false, note: '海外门店的账眼下读不到（暂无）。' };
    for (var i = 0; i < stores.length; i++) {
      if (_gfStoreSourceId(stores[i]) === sub.sourceId) {
        var d = _gfOverseasDetail(stores[i]);
        if (d.netYuan == null || d.cashSettledYuan == null) {
          return { available: false, note: '这家海外店的经营账不全（暂无），先不算进合并数。' };
        }
        return { available: true, detail: d, status: stores[i].status || null,
          founding: _gfOverseasFounding(stores[i]), month: _gfOverseasMonth(stores[i]) };
      }
    }
    return { available: false, note: '这家海外店的账眼下读不到（暂无）。' };
  }
  var clusterId = sub.sourceId.slice('region:'.length);
  var rec = _gfRegionRec(clusterId);
  if (!rec) return { available: false, note: '这个区域总部的账眼下读不到（暂无）。' };
  var rd = _gfRegionDetail(rec);
  if (rd.savingsGotYuan == null || rd.feesPaidYuan == null || rd.arrearsYuan == null) {
    return { available: false, note: '这个区域总部的账不全（暂无），先不算进合并数。' };
  }
  return { available: true, detail: rd, status: rec.active ? '正在运作' : '已撤销',
    founding: _gfRegionFounding(clusterId), month: _gfRegionMonth(clusterId) };
}

/* ---- 母公司真实账：现金、贷款、当月营收与净利润，读不到标暂无 ---- */
function _gfParent() {
  var st = _gfState();
  var cash = _gfCash();
  var loan = (st && st.money) ? _gfNum(st.money.loan) : null;
  var monthRev = null, monthNet = null, monthYm = null, monthPartial = null;
  try {
    if (typeof finMonthPL === 'function') {
      var day = _gfDay(), ym = null;
      if (typeof finYmOfDay === 'function') ym = finYmOfDay(day);
      else if (typeof SIM !== 'undefined' && SIM && typeof SIM._taxYm === 'function') ym = SIM._taxYm(day).ym;
      if (typeof ym === 'string' && /^\d{4}-\d{2}$/.test(ym)) {
        var pl = finMonthPL(+ym.slice(0, 4), ym);
        if (pl && _gfNum(pl.revC) != null && _gfNum(pl.netC) != null) {
          monthRev = Math.round(pl.revC / 100);
          monthNet = Math.round(pl.netC / 100);
          monthYm = (typeof pl.ym === 'string' && pl.ym) ? pl.ym : ym;
          monthPartial = !!pl.partial;
        }
      }
    }
  } catch (e) {}
  return { cashYuan: cash, loanYuan: loan, monthRevYuan: monthRev,
    monthNetYuan: monthNet, monthYm: monthYm, monthPartial: monthPartial };
}

/* ================= 登记 / 撤销 / 补清欠账 ================= */
function groupfinRegister(sourceId) {
  var cand = null;
  var found = _gfCandidates();
  found.candidates.forEach(function (c) { if (c.sourceId === sourceId) cand = c; });
  if (!cand) {
    return { ok: false, reason: '这门生意眼下暂无，不能登记为子公司。' +
      (found.notes.length ? found.notes.join('') : '先把海外店开起来、或把区域总部设起来再来。') };
  }
  if (cand.registered) return { ok: false, already: true, reason: cand.name + '已经登记为子公司了。' };
  if (cand.blockedArrearsYuan > 0) {
    return { ok: false, reason: cand.name + '上次撤销后还欠着 ' + _gfMoney(cand.blockedArrearsYuan) +
      ' 管理费，先补清了再重新登记。' };
  }
  var cash = _gfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不登记。' };
  if (cash < GROUPFIN_PARAMS.setupFeeYuan) {
    return { ok: false, reason: '登记一家子公司要 ' + _gfMoney(GROUPFIN_PARAMS.setupFeeYuan) +
      ' 登记费，账上现金不够，这回先不登记，什么都没动。' };
  }
  if (!_gfSpend(GROUPFIN_PARAMS.setupFeeYuan, '登记子公司：' + cand.name)) {
    return { ok: false, reason: '登记费没扣成，子公司先不登记。' };
  }
  var s = _gfEnsure();
  if (!s) return { ok: false, reason: '眼下还登记不了。' };
  var day = _gfDay();
  var sub = _gfFindSub(s, sourceId);
  if (sub) { /* 撤销后重新登记：同一本账接着记，累计费用不抹掉 */
    sub.active = true;
    sub.name = cand.name;
    sub.registeredDay = day;
    sub.closedDay = null;
    sub.nextBillDay = day + GROUPFIN_PARAMS.billCycleDays;
    sub.setupFeesPaidYuan += GROUPFIN_PARAMS.setupFeeYuan;
    sub.registerCount += 1;
  } else {
    s.seq += 1;
    sub = { id: 'sub-' + s.seq, sourceId: sourceId, kind: cand.kind, name: cand.name,
      active: true, registeredDay: day, closedDay: null,
      nextBillDay: day + GROUPFIN_PARAMS.billCycleDays,
      setupFeesPaidYuan: GROUPFIN_PARAMS.setupFeeYuan,
      mgmtFeesPaidYuan: 0, arrearsYuan: 0, registerCount: 1,
      cashYuan: 0, transfersDownYuan: 0, transfersUpYuan: 0,
      dividendsPaidYuan: 0, lastDividendDay: null, transfers: [], assessments: [],
      credit: null };
    s.subs.push(sub);
  }
  s.lastDay = day;
  _gfLog(s, day, cand.name + '登记为子公司了，登记费 ' + _gfMoney(GROUPFIN_PARAMS.setupFeeYuan) +
    ' 已付清（含头一个月），往后每满 ' + GROUPFIN_PARAMS.billCycleDays + ' 天管理费 ' +
    _gfMoney(GROUPFIN_PARAMS.monthlyFeeYuan) + '。这门生意原来的经营照旧，只是从今往后进集团的合并账。',
    -GROUPFIN_PARAMS.setupFeeYuan);
  _gfBump();
  return { ok: true, sub: sub, setupFeeYuan: GROUPFIN_PARAMS.setupFeeYuan,
    nextBillDay: sub.nextBillDay,
    text: cand.name + '登记为子公司了，登记费 ' + _gfMoney(GROUPFIN_PARAMS.setupFeeYuan) + ' 已付清。' };
}
function groupfinRevoke(idOrSource) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub || !sub.active) return { ok: false, reason: '眼下没有这家登记着的子公司。' };
  var cr0 = (sub.credit && typeof sub.credit === 'object') ? sub.credit : null;
  if (cr0 && ((cr0.debtYuan || 0) > 0 || (cr0.interestArrearsYuan || 0) > 0 ||
      (cr0.guaranteeArrearsYuan || 0) > 0)) {
    return { ok: false, reason: sub.name + '的独立授信还没结清（借款 ' +
      _gfMoney(Math.round(cr0.debtYuan || 0)) + '、欠息 ' +
      _gfMoney(Math.round(cr0.interestArrearsYuan || 0)) +
      '），先把借款还清了再撤销登记，什么都没动。' };
  }
  _gfHeal(s);
  sub.active = false;
  sub.closedDay = _gfDay();
  sub.nextBillDay = null;
  s.lastDay = _gfDay();
  _gfLog(s, _gfDay(), sub.name + '撤销登记了，往后不再扣管理费，登记费不退' +
    (sub.arrearsYuan > 0 ? '；还欠着 ' + _gfMoney(sub.arrearsYuan) + ' 管理费，补清了才能重新登记' : '') +
    '。这门生意本身照旧经营，只是不再进集团的合并账。', 0);
  _gfBump();
  return { ok: true, sub: sub, arrearsYuan: sub.arrearsYuan,
    text: sub.name + '撤销登记了，往后不再扣管理费。' };
}
function groupfinPayArrears(idOrSource) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub || !(sub.arrearsYuan > 0)) return { ok: false, reason: '这家子公司眼下不欠管理费。' };
  var due = Math.round(sub.arrearsYuan);
  var cash = _gfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不补付。' };
  if (cash < due) {
    return { ok: false, reason: '补清欠下的管理费要 ' + _gfMoney(due) + '，账上现金不够，这回先不补，什么都没动。' };
  }
  if (!_gfSpend(due, '补付' + sub.name + '欠下的管理费')) {
    return { ok: false, reason: '欠费没补成，先等等。' };
  }
  _gfHeal(s);
  sub.arrearsYuan = 0;
  sub.mgmtFeesPaidYuan += due;
  s.lastDay = _gfDay();
  _gfLog(s, _gfDay(), sub.name + '欠下的管理费 ' + _gfMoney(due) + ' 补清了。', -due);
  _gfBump();
  return { ok: true, sub: sub, paidYuan: due,
    text: sub.name + '欠下的管理费 ' + _gfMoney(due) + ' 补清了。' };
}


/* ================= v2.58 资金调拨 / 考核 / 分红 =================
 * 全部老板亲手点。先把每一道关验完、钱真动成了，才记账；
 * 任何一步不过整笔拒绝、什么都不改。 */
function _gfAmountArg(amount, preset) {
  if (amount == null) return preset;
  var n = Math.round(+amount);
  return (isFinite(n) && n > 0) ? n : null;
}
/* v2.58 海外子公司调拨与店账对接：下拨先补店里欠账、上划先结盈利待收，
 * 这一截在 overseas 侧记往来账（overseasRecordTransfer 只记账不动现金），
 * 不再进子公司账上现金，防同一笔钱在两本账上各算一次；剩下的才进/出
 * 子公司账上现金。读不到海外账时按旧口径整笔进账上现金。 */
function _gfOverseasSettleCap(sub, dir) {
  if (!sub || sub.kind !== 'overseas') return 0;
  try {
    if (typeof overseasStoreContribution !== 'function') return 0;
    var c = overseasStoreContribution(sub.sourceId.slice('overseas:'.length));
    if (!c || !c.available) return 0;
    var cap = dir === 'down' ? c.debtCny : c.receivableCny;
    return (typeof cap === 'number' && isFinite(cap) && cap > 0) ? Math.round(cap) : 0;
  } catch (e) { return 0; }
}
function _gfOverseasRecord(sub, dir, amt) {
  if (!(amt > 0)) return;
  try {
    if (typeof overseasRecordTransfer === 'function') {
      overseasRecordTransfer(sub.sourceId.slice('overseas:'.length), dir, amt,
        { transferId: 'gf-' + sub.id + '-' + _gfDay() + '-' + dir + '-' + amt + '-' +
          (sub.transfers ? sub.transfers.length : 0) });
    }
  } catch (e) {}
}
/* v2.66 大事拦截扩围、v2.67 或有承诺（子公司授信核定额度）：
 * 往子公司下拨大笔钱与承诺敞口满 ¥500,000 是大额投资；退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次整笔拦下、零副作用，
 * 返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再办才放行。没退居二线、没到那条线、
 * 判定口未拼入，一律照旧。 */
function _gfFounderGate(kind, amountYuan, opts, what) {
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
function groupfinTransfer(idOrSource, dir, amount, opts) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub) return { ok: false, reason: '眼下没有这家子公司，先登记了再调拨。' };
  if (dir !== 'down' && dir !== 'up') {
    return { ok: false, reason: '调拨方向不对：要么母公司下拨，要么子公司上划。' };
  }
  var amt = _gfAmountArg(amount, GROUPFIN_PARAMS.transferPresetYuan);
  if (amt == null) return { ok: false, reason: '调拨金额要填一个正数，这回什么都没动。' };
  var subCash = Math.max(0, Math.round(_gfNum(sub.cashYuan) || 0));
  var arrears = Math.max(0, Math.round(_gfNum(sub.arrearsYuan) || 0));
  if (dir === 'down') {
    if (!sub.active) return { ok: false, reason: sub.name + '已经撤销登记了，不再往它账上拨钱。' };
    var cash = _gfCash();
    if (cash == null) return { ok: false, reason: '母公司账上现金读不到，先不下拨。' };
    if (cash < amt) {
      return { ok: false, reason: '往' + sub.name + '下拨 ' + _gfMoney(amt) +
        '，母公司账上现金不够，这回整笔先不拨，什么都没动。' };
    }
    var _fgDown = _gfFounderGate('invest', amt, opts, '往' + sub.name + '下拨这笔钱');
    if (_fgDown) return _fgDown;
    if (!_gfSpend(amt, '母公司下拨给' + sub.name)) {
      if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '下拨没办成，钱没动。' };
    }
    _gfHeal(s);
    var settleDown = Math.min(amt, _gfOverseasSettleCap(sub, 'down'));
    sub.cashYuan += amt - settleDown;
    sub.transfersDownYuan += amt;
    sub.transfers.push({ day: _gfDay(), dir: 'down', amountYuan: amt, arrearsPaidYuan: 0,
      overseasSettledYuan: settleDown });
    if (sub.transfers.length > GROUPFIN_PARAMS.transferLogCap) {
      sub.transfers.splice(0, sub.transfers.length - GROUPFIN_PARAMS.transferLogCap);
    }
    s.lastDay = _gfDay();
    _gfOverseasRecord(sub, 'down', settleDown);
    _gfLog(s, _gfDay(), '母公司往' + sub.name + '下拨 ' + _gfMoney(amt) +
      (settleDown > 0 ? '，其中 ' + _gfMoney(settleDown) + ' 先补清店里欠账' : '') +
      '，它账上现金现在 ' + _gfMoney(sub.cashYuan) + '。', -amt);
    _gfBump();
    return { ok: true, sub: sub, dir: dir, amountYuan: amt, subCashYuan: sub.cashYuan,
      overseasSettledYuan: settleDown,
      text: '已往' + sub.name + '下拨 ' + _gfMoney(amt) +
        (settleDown > 0 ? '，先补清了店里欠账 ' + _gfMoney(settleDown) : '') + '。' };
  }
  /* 上划：撤销了的也能上划清账；抵扣顺序：先补清欠着的管理费，
   * 再还母公司替它还授信借款的那笔，剩下的才算上划。
   * 海外店先结盈利待收那一截不从账上现金出。 */
  var settleUp = Math.min(amt, _gfOverseasSettleCap(sub, 'up'));
  if (subCash < amt - settleUp) {
    return { ok: false, reason: sub.name + '账上现金只有 ' + _gfMoney(subCash) +
      (settleUp > 0 ? '、盈利待收 ' + _gfMoney(settleUp) : '') +
      '，上划 ' + _gfMoney(amt) + ' 不够，这回整笔先不上划，什么都没动。' };
  }
  if (!_gfEarn(amt, sub.name + '资金上划母公司')) {
    return { ok: false, reason: '上划没办成，钱没动。' };
  }
  _gfHeal(s);
  var arrearsPaid = Math.min(arrears, amt - settleUp);
  var guaranteeOwed0 = (sub.credit && _gfNum(sub.credit.guaranteeOwedYuan) != null)
    ? Math.max(0, Math.round(sub.credit.guaranteeOwedYuan)) : 0;
  var guaranteeRecovered = Math.min(guaranteeOwed0, amt - settleUp - arrearsPaid);
  sub.cashYuan -= amt - settleUp;
  sub.transfersUpYuan += amt;
  if (arrearsPaid > 0) {
    sub.arrearsYuan -= arrearsPaid;
    sub.mgmtFeesPaidYuan += arrearsPaid;
  }
  if (guaranteeRecovered > 0 && sub.credit) {
    sub.credit.guaranteeOwedYuan -= guaranteeRecovered;
  }
  sub.transfers.push({ day: _gfDay(), dir: 'up', amountYuan: amt, arrearsPaidYuan: arrearsPaid,
    guaranteeRecoveredYuan: guaranteeRecovered,
    overseasSettledYuan: settleUp });
  if (sub.transfers.length > GROUPFIN_PARAMS.transferLogCap) {
    sub.transfers.splice(0, sub.transfers.length - GROUPFIN_PARAMS.transferLogCap);
  }
  s.lastDay = _gfDay();
  _gfOverseasRecord(sub, 'up', settleUp);
  _gfLog(s, _gfDay(), sub.name + '往母公司上划 ' + _gfMoney(amt) +
    (settleUp > 0 ? '，其中结清盈利待收 ' + _gfMoney(settleUp) : '') +
    (arrearsPaid > 0 ? '，先补清欠着的管理费 ' + _gfMoney(arrearsPaid) : '') +
    (guaranteeRecovered > 0 ? '，再还母公司替它还借款的 ' + _gfMoney(guaranteeRecovered) : '') +
    '，已经进母公司现金，它账上现金现在 ' + _gfMoney(sub.cashYuan) + '。', amt);
  _gfBump();
  return { ok: true, sub: sub, dir: dir, amountYuan: amt,
    arrearsPaidYuan: arrearsPaid, guaranteeRecoveredYuan: guaranteeRecovered,
    overseasSettledYuan: settleUp, subCashYuan: sub.cashYuan,
    text: sub.name + '已上划 ' + _gfMoney(amt) +
      (settleUp > 0 ? '，结清了盈利待收 ' + _gfMoney(settleUp) : '') +
      (arrearsPaid > 0 ? '，先补清了欠着的管理费 ' + _gfMoney(arrearsPaid) : '') +
      (guaranteeRecovered > 0 ? '，再还了母公司替它还借款的 ' + _gfMoney(guaranteeRecovered) : '') +
      '。' };
}
function groupfinAssess(idOrSource) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub || !sub.active) return { ok: false, reason: '眼下没有这家登记着的子公司，先登记了再考核。' };
  var cons = _gfSubConsolidation(sub);
  if (!cons.sourceAvailable || cons.standaloneYuan == null) {
    return { ok: false, reason: sub.name + '的账眼下读不到（暂无），先不考核，什么都没记。' };
  }
  var calc = cons.assessment;
  _gfHeal(s);
  var rec = { day: _gfDay(), grade: calc.grade,
    netContributionYuan: cons.standaloneYuan,
    monthProfitYuan: (cons.month && cons.month.available) ? cons.month.profitYuan : null,
    distributableYuan: calc.distributableYuan, dividendCapYuan: calc.dividendCapYuan,
    dividendsPaidAtAssessYuan: cons.dividendsPaidYuan, note: calc.note };
  sub.assessments.push(rec);
  if (sub.assessments.length > GROUPFIN_PARAMS.assessmentCap) {
    sub.assessments.splice(0, sub.assessments.length - GROUPFIN_PARAMS.assessmentCap);
  }
  s.lastDay = _gfDay();
  _gfLog(s, _gfDay(), calc.note, 0);
  _gfBump();
  return { ok: true, sub: sub, assessment: rec, grade: rec.grade,
    dividendCapYuan: rec.dividendCapYuan, text: calc.note };
}
function groupfinDividend(idOrSource, amount) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub || !sub.active) return { ok: false, reason: '眼下没有这家登记着的子公司，不能分红上缴。' };
  var cons = _gfSubConsolidation(sub);
  if (!cons.sourceAvailable || cons.standaloneYuan == null) {
    return { ok: false, reason: sub.name + '的账眼下读不到（暂无），先不分红，什么都没动。' };
  }
  var latest = cons.latestAssessment;
  if (!latest) {
    return { ok: false, reason: sub.name + '还没考核过，先考核、达标了才能分红上缴。' };
  }
  if (latest.grade !== '达标') {
    return { ok: false, reason: sub.name + '上回考核待改进，不能分红。' +
      (cons.assessment ? cons.assessment.note : '') };
  }
  if (_gfDay() - latest.day > GROUPFIN_PARAMS.assessmentValidDays) {
    return { ok: false, reason: sub.name + '上回考核已经过了 ' +
      GROUPFIN_PARAMS.assessmentValidDays + ' 天，先重新考核再分红。' };
  }
  if (cons.creditBlocksDividend) {
    return { ok: false, reason: sub.name + '的授信还没结清（借款 ' +
      _gfMoney(cons.credit.debtYuan) + '、欠息 ' +
      _gfMoney(cons.credit.interestArrearsYuan) +
      (cons.credit.guaranteeOwedYuan > 0 ? '、还欠母公司替还的 ' +
        _gfMoney(cons.credit.guaranteeOwedYuan) : '') +
      '），先还清了再分红，什么都没动。' };
  }
  var available = cons.dividendAvailableYuan;
  if (!(available > 0)) {
    return { ok: false, reason: sub.name + '眼下没有可分红上缴的留存净贡献了，什么都没动。' };
  }
  var amt = _gfAmountArg(amount, available);
  if (amt == null) return { ok: false, reason: '分红金额要填一个正数，这回什么都没动。' };
  if (amt > available) {
    return { ok: false, reason: sub.name + '这回最多可分红上缴 ' + _gfMoney(available) +
      '，填的 ' + _gfMoney(amt) + ' 超了，整笔先不分，什么都没动。' };
  }
  if (!_gfEarn(amt, sub.name + '分红上缴母公司')) {
    return { ok: false, reason: '分红没办成，钱没动。' };
  }
  _gfHeal(s);
  var fromCash = Math.min(sub.cashYuan, amt);
  sub.cashYuan -= fromCash;
  sub.dividendsPaidYuan += amt;
  sub.lastDividendDay = _gfDay();
  s.lastDay = _gfDay();
  _gfLog(s, _gfDay(), sub.name + '分红上缴 ' + _gfMoney(amt) + '，已经进母公司现金' +
    (fromCash > 0 ? '，其中 ' + _gfMoney(fromCash) + ' 从它账上现金扣' : '') +
    '，它留存的净贡献相应少了 ' + _gfMoney(amt) +
    '。这是上缴留存的钱，不算本月营收利润。', amt);
  _gfBump();
  return { ok: true, sub: sub, amountYuan: amt, fromCashYuan: fromCash,
    subCashYuan: sub.cashYuan, dividendsPaidYuan: sub.dividendsPaidYuan,
    text: sub.name + '分红上缴 ' + _gfMoney(amt) + '，已进母公司现金。' };
}

/* ================= v2.59 子公司独立授信 =================
 * 申请、提款、还款全由老板亲手点；先验完每一道关才记账，
 * 办不动整笔拒绝、零副作用。额度按这家子公司自己的累计净
 * 贡献核：担保八成、不担保一半，上限 ¥2,000,000。提款进子
 * 公司账上现金、记它自己的借款，与母公司贷款分开；利息每
 * 满 30 天从子公司账上真扣（日界推进里办），账上不够记欠息；
 * 还款先还欠息、再还本金。 */
function _gfCreditLimitYuan(standaloneYuan, guaranteed) {
  if (standaloneYuan == null || standaloneYuan <= 0) return 0;
  var ratio = guaranteed ? GROUPFIN_PARAMS.creditLimitRatioGuaranteed
    : GROUPFIN_PARAMS.creditLimitRatioPlain;
  return Math.min(GROUPFIN_PARAMS.creditLimitCapYuan,
    Math.floor(standaloneYuan * ratio));
}
function _gfCreditRate(guaranteed) {
  return guaranteed ? GROUPFIN_PARAMS.creditRateGuaranteed
    : GROUPFIN_PARAMS.creditRatePlain;
}
function _gfCreditRecord(cr, day, kind, amountYuan) {
  cr.records.push({ day: day, kind: kind, amountYuan: Math.round(amountYuan),
    debtAfterYuan: cr.debtYuan, interestArrearsAfterYuan: cr.interestArrearsYuan });
  if (cr.records.length > GROUPFIN_PARAMS.creditLogCap) {
    cr.records.splice(0, cr.records.length - GROUPFIN_PARAMS.creditLogCap);
  }
}
function _gfCreditRiskText(name, guaranteed, limitYuan) {
  return guaranteed
    ? '母公司给' + name + '担保：额度 ' + _gfMoney(limitYuan) + '、年息 ' +
      (GROUPFIN_PARAMS.creditRateGuaranteed * 100).toFixed(1) +
      '%。要说清的是，到期它还不上，母公司要替它还，钱从母公司现金出，' +
      '往后它上划时先把替还的钱还回来。'
    : name + '自己借、母公司不担保：额度 ' + _gfMoney(limitYuan) + '、年息 ' +
      (GROUPFIN_PARAMS.creditRatePlain * 100).toFixed(1) +
      '%，比担保的额度低、利息高。到期它还不上，银行只找它，欠款留在它账上、' +
      '利息照算，不能再提款也不能分红，母公司现金不替它出。';
}
function groupfinApplyCredit(idOrSource, guaranteed, opts) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub || !sub.active) {
    return { ok: false, reason: '眼下没有这家登记着的子公司，先登记了再申请授信。' };
  }
  var wantGuarantee = guaranteed === true ||
    (guaranteed && typeof guaranteed === 'object' && guaranteed.guaranteed === true);
  var cons = _gfSubConsolidation(sub);
  if (!cons.sourceAvailable || cons.standaloneYuan == null) {
    return { ok: false, reason: sub.name + '的账眼下读不到（暂无），先不核额度，什么都没记。' };
  }
  if (sub.arrearsYuan > 0) {
    return { ok: false, reason: sub.name + '还欠着管理费 ' + _gfMoney(sub.arrearsYuan) +
      '，先补清欠账再申请授信，什么都没动。' };
  }
  var old = (sub.credit && typeof sub.credit === 'object') ? sub.credit : null;
  if (old && ((old.debtYuan || 0) > 0 || (old.interestArrearsYuan || 0) > 0 ||
      (old.guaranteeArrearsYuan || 0) > 0)) {
    return { ok: false, reason: sub.name + '眼下的授信还没结清（借款 ' +
      _gfMoney(Math.round(old.debtYuan || 0)) + '、欠息 ' +
      _gfMoney(Math.round(old.interestArrearsYuan || 0)) +
      '），先还清了再重新申请，额度与担保先不改。' };
  }
  if (old && (old.guaranteeOwedYuan || 0) > 0) {
    return { ok: false, reason: '母公司替' + sub.name + '还过借款，它还欠母公司 ' +
      _gfMoney(Math.round(old.guaranteeOwedYuan)) +
      ' 没还回来，先上划还清了再申请新的授信。' };
  }
  if (cons.standaloneYuan <= 0) {
    return { ok: false, reason: sub.name + '累计净贡献还是 ' +
      _gfMoney(cons.standaloneYuan) + '，还没回正' +
      (cons.standaloneYuan < 0 ? '，还差 ' + _gfMoney(-cons.standaloneYuan) : '') +
      '；银行按它自己的净贡献核额度，眼下先不给额度，什么都没动。' };
  }
  var limit = _gfCreditLimitYuan(cons.standaloneYuan, wantGuarantee);
  if (limit <= 0) {
    return { ok: false, reason: sub.name + '眼下核不出授信额度，什么都没动。' };
  }
  /* v2.67 或有承诺：承诺点在申请核额这一刻——额度一核下来，
   * 子公司就能在额度内提款，母公司担保的到期还要替它还，
   * 敞口按核定额度算；满 ¥500,000 退居二线时须老板亲手
   * 拍板。额度批下之后的提款是已批额度内的执行，不再重复
   * 拦（提款超不过已确认的额度）。 */
  var _fgCredit = _gfFounderGate('credit', limit,
    opts || (guaranteed && typeof guaranteed === 'object' ? guaranteed : null),
    '给' + sub.name + '申请这笔独立授信');
  if (_fgCredit) {
    _fgCredit.exposureYuan = limit;
    _fgCredit.limitYuan = limit;
    _fgCredit.guaranteed = wantGuarantee;
    return _fgCredit;
  }
  _gfHeal(s);
  var day = _gfDay();
  var keep = old || { interestPaidYuan: 0, drawnTotalYuan: 0, repaidTotalYuan: 0,
    guaranteePaidYuan: 0, guaranteeOwedYuan: 0, records: [] };
  sub.credit = {
    limitYuan: limit, guaranteed: wantGuarantee,
    annualRate: _gfCreditRate(wantGuarantee),
    approvedDay: day, dueDay: day + GROUPFIN_PARAMS.creditTermDays,
    debtYuan: 0, interestArrearsYuan: 0,
    interestPaidYuan: Math.max(0, Math.round(keep.interestPaidYuan || 0)),
    drawnTotalYuan: Math.max(0, Math.round(keep.drawnTotalYuan || 0)),
    repaidTotalYuan: Math.max(0, Math.round(keep.repaidTotalYuan || 0)),
    guaranteePaidYuan: Math.max(0, Math.round(keep.guaranteePaidYuan || 0)),
    interestGuaranteePaidYuan: Math.max(0, Math.round(keep.interestGuaranteePaidYuan || 0)),
    guaranteeOwedYuan: 0, guaranteeArrearsYuan: 0, guaranteeArrearsInterestYuan: 0,
    nextInterestDay: null, overdue: false, maturityHandled: false,
    records: Array.isArray(keep.records) ? keep.records : []
  };
  s.lastDay = day;
  var risk = _gfCreditRiskText(sub.name, wantGuarantee, limit);
  _gfLog(s, day, sub.name + '申请到独立授信额度 ' + _gfMoney(limit) +
    '（按它累计净贡献 ' + _gfMoney(cons.standaloneYuan) + ' 核的，' +
    (wantGuarantee ? '母公司担保' : '母公司不担保') + '，年息 ' +
    (sub.credit.annualRate * 100).toFixed(1) + '%，' + _gfDateTxt(sub.credit.dueDay) + '到期）。' + risk + '提款进它自己账上、记它自己的借款，与母公司贷款分开。', 0);
  _gfBump();
  try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.founder && typeof GAME.mut.founder.recordMajorConfirm === 'function') GAME.mut.founder.recordMajorConfirm('credit', limit, '给' + sub.name + '申请独立授信', { alreadyCounted: true }); } catch (e) {}
  return { ok: true, sub: sub, credit: sub.credit, limitYuan: limit,
    guaranteed: wantGuarantee, annualRate: sub.credit.annualRate,
    dueDay: sub.credit.dueDay, standaloneYuan: cons.standaloneYuan,
    text: sub.name + '的独立授信额度批下来了：' + _gfMoney(limit) + '，' +
      (wantGuarantee ? '母公司担保' : '母公司不担保') + '，年息 ' +
      (sub.credit.annualRate * 100).toFixed(1) + '%，' + _gfDateTxt(sub.credit.dueDay) + '到期。' + risk };
}
function groupfinDrawCredit(idOrSource, amount) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub || !sub.active) {
    return { ok: false, reason: '眼下没有这家登记着的子公司，不能提款。' };
  }
  var cr = (sub.credit && typeof sub.credit === 'object') ? sub.credit : null;
  if (!cr || !(cr.limitYuan > 0)) {
    return { ok: false, reason: sub.name + '还没申请独立授信额度，先申请了再提款。' };
  }
  if (cr.overdue || (cr.interestArrearsYuan || 0) > 0) {
    return { ok: false, reason: sub.name + '的授信借款已经逾期（欠款 ' +
      _gfMoney(Math.round(cr.debtYuan || 0)) + '、欠息 ' +
      _gfMoney(Math.round(cr.interestArrearsYuan || 0)) +
      '），先还清欠息与借款，不能再提款。' };
  }
  if (_gfDay() > cr.dueDay) {
    return { ok: false, reason: sub.name + '的授信额度' + _gfDateTxt(cr.dueDay) + '已经到期，先把借款还清、重新申请额度再提款。' };
  }
  var headroom = Math.max(0, Math.round(cr.limitYuan) - Math.round(cr.debtYuan || 0));
  var amt = _gfAmountArg(amount, Math.min(GROUPFIN_PARAMS.creditDrawPresetYuan, headroom));
  if (amt == null || amt <= 0) {
    return { ok: false, reason: headroom <= 0
      ? sub.name + '的授信额度已经提满了（额度 ' + _gfMoney(cr.limitYuan) +
        '、借款 ' + _gfMoney(Math.round(cr.debtYuan || 0)) + '），先还款再提。'
      : '提款金额要填一个正数，这回什么都没动。' };
  }
  if (amt > headroom) {
    return { ok: false, reason: sub.name + '最多还能提 ' + _gfMoney(headroom) +
      '（额度 ' + _gfMoney(cr.limitYuan) + '、已经借了 ' +
      _gfMoney(Math.round(cr.debtYuan || 0)) + '），填的 ' + _gfMoney(amt) +
      ' 超了，整笔先不提，什么都没动。' };
  }
  _gfHeal(s);
  cr = sub.credit;
  var day = _gfDay();
  if (!(cr.debtYuan > 0)) {
    cr.nextInterestDay = day + GROUPFIN_PARAMS.creditInterestCycleDays;
  }
  cr.debtYuan += amt;
  cr.drawnTotalYuan += amt;
  sub.cashYuan += amt;
  _gfCreditRecord(cr, day, 'draw', amt);
  s.lastDay = day;
  _gfLog(s, day, sub.name + '从自己的授信额度里提款 ' + _gfMoney(amt) +
    '，钱进了它账上现金（现在 ' + _gfMoney(sub.cashYuan) +
    '），它自己的借款一共 ' + _gfMoney(cr.debtYuan) + '，与母公司贷款分开记；' +
    '利息每满 ' + GROUPFIN_PARAMS.creditInterestCycleDays + ' 天从它账上扣，' + _gfDateTxt(cr.dueDay) + '到期还清。', 0);
  _gfBump();
  return { ok: true, sub: sub, credit: cr, amountYuan: amt,
    debtYuan: cr.debtYuan, subCashYuan: sub.cashYuan,
    headroomYuan: Math.max(0, cr.limitYuan - cr.debtYuan),
    text: sub.name + '提款 ' + _gfMoney(amt) + ' 已进它账上，它自己的借款一共 ' +
      _gfMoney(cr.debtYuan) + '。' };
}
function groupfinRepayCredit(idOrSource, amount) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub) return { ok: false, reason: '眼下没有这家子公司。' };
  var cr = (sub.credit && typeof sub.credit === 'object') ? sub.credit : null;
  if (!cr) return { ok: false, reason: sub.name + '没有独立授信借款，不用还。' };
  var debt = Math.max(0, Math.round(cr.debtYuan || 0));
  var arrearsInt = Math.max(0, Math.round(cr.interestArrearsYuan || 0));
  var guaranteeArrears = Math.max(0, Math.round(cr.guaranteeArrearsYuan || 0));
  var owed = debt + arrearsInt;
  if (owed <= 0 && guaranteeArrears <= 0) {
    return { ok: false, reason: sub.name + '的授信借款已经还清了，不用再还。' };
  }
  var subCash = Math.max(0, Math.round(_gfNum(sub.cashYuan) || 0));
  if (owed <= 0) {
    /* 母公司担保替还时现金不够留下的欠账，从母公司现金补。 */
    var gAmt = _gfAmountArg(amount, guaranteeArrears);
    if (gAmt == null) return { ok: false, reason: '还款金额要填一个正数，这回什么都没动。' };
    if (gAmt > guaranteeArrears) {
      return { ok: false, reason: '母公司替' + sub.name + '还借款还欠着 ' +
        _gfMoney(guaranteeArrears) + '，填的 ' + _gfMoney(gAmt) +
        ' 超了，整笔先不还，什么都没动。' };
    }
    var cash0 = _gfCash();
    if (cash0 == null || cash0 < gAmt) {
      return { ok: false, reason: '母公司现金不够补这笔替还欠账 ' + _gfMoney(gAmt) +
        '，整笔先不还，什么都没动。' };
    }
    if (!_gfSpend(gAmt, '补付替' + sub.name + '还授信借款的欠账')) {
      return { ok: false, reason: '这笔替还欠账没补成，钱没动。' };
    }
    _gfHeal(s);
    cr = sub.credit;
    var gInt = Math.min(gAmt, cr.guaranteeArrearsInterestYuan || 0);
    cr.guaranteeArrearsInterestYuan -= gInt;
    cr.interestGuaranteePaidYuan += gInt;
    cr.guaranteeArrearsYuan -= gAmt;
    cr.guaranteePaidYuan += gAmt;
    cr.guaranteeOwedYuan += gAmt;
    _gfCreditRecord(cr, _gfDay(), 'guarantee', gAmt);
    s.lastDay = _gfDay();
    _gfLog(s, _gfDay(), '母公司补付了替' + sub.name + '还授信借款的欠账 ' +
      _gfMoney(gAmt) + '，还欠 ' + _gfMoney(cr.guaranteeArrearsYuan) +
      '；替还的钱记在' + sub.name + '账上，往后上划先还回来。', -gAmt);
    _gfBump();
    return { ok: true, sub: sub, credit: cr, amountYuan: gAmt,
      guaranteeArrearsYuan: cr.guaranteeArrearsYuan,
      guaranteeOwedYuan: cr.guaranteeOwedYuan,
      text: '母公司已补付替' + sub.name + '还借款的欠账 ' + _gfMoney(gAmt) + '。' };
  }
  var amt = _gfAmountArg(amount,
    Math.min(GROUPFIN_PARAMS.creditDrawPresetYuan, subCash, owed));
  if (amt == null || amt <= 0) {
    return { ok: false, reason: subCash <= 0
      ? sub.name + '账上现金是 ' + _gfMoney(subCash) +
        '，还不了授信借款；先往它账上拨钱再还，什么都没动。'
      : '还款金额要填一个正数，这回什么都没动。' };
  }
  if (amt > owed) {
    return { ok: false, reason: sub.name + '授信借款加欠息一共 ' + _gfMoney(owed) +
      '，填的 ' + _gfMoney(amt) + ' 超了，整笔先不还，什么都没动。' };
  }
  if (amt > subCash) {
    return { ok: false, reason: sub.name + '账上现金只有 ' + _gfMoney(subCash) +
      '，还款 ' + _gfMoney(amt) + ' 不够，整笔先不还，什么都没动。' };
  }
  _gfHeal(s);
  cr = sub.credit;
  var day = _gfDay();
  var interestPart = Math.min(cr.interestArrearsYuan, amt);
  var principalPart = amt - interestPart;
  sub.cashYuan -= amt;
  cr.interestArrearsYuan -= interestPart;
  cr.interestPaidYuan += interestPart;
  cr.debtYuan -= principalPart;
  cr.repaidTotalYuan += principalPart;
  if (cr.debtYuan <= 0 && cr.interestArrearsYuan <= 0) {
    cr.overdue = false;
    cr.nextInterestDay = null;
  }
  _gfCreditRecord(cr, day, 'repay', amt);
  s.lastDay = day;
  _gfLog(s, day, sub.name + '还授信借款 ' + _gfMoney(amt) + '，从它账上现金出' +
    (interestPart > 0 ? '，先还欠息 ' + _gfMoney(interestPart) : '') +
    (principalPart > 0 ? (interestPart > 0 ? '、再还本金 ' : '，还本金 ') +
      _gfMoney(principalPart) : '') +
    '；还欠借款 ' + _gfMoney(cr.debtYuan) + '、欠息 ' +
    _gfMoney(cr.interestArrearsYuan) + '。', 0);
  _gfBump();
  return { ok: true, sub: sub, credit: cr, amountYuan: amt,
    interestPaidYuan: interestPart, principalPaidYuan: principalPart,
    debtYuan: cr.debtYuan, interestArrearsYuan: cr.interestArrearsYuan,
    subCashYuan: sub.cashYuan,
    text: sub.name + '已还授信借款 ' + _gfMoney(amt) +
      (interestPart > 0 ? '，先还了欠息 ' + _gfMoney(interestPart) : '') +
      '，还欠借款 ' + _gfMoney(cr.debtYuan) + '。' };
}

/* ================= 日界推进（幂等） =================
 * 每家登记着的子公司每满 30 天扣一次管理费；现金不够记欠账，
 * 欠账往后每天重试整笔补付。撤销了的不再扣，欠账照样重试。
 * v2.59 授信也在日界里办，顺序写死：先补母公司替还留下的
 * 欠账，再补管理费欠账，再扣到期的授信利息（子公司账上真
 * 扣、不够记欠息），再办授信到期还款（先欠息、再本金；担保
 * 的差额母公司替还），最后扣当期管理费。 */
function groupfinV257Tick(day) {
  var s = _gfPeek();
  if (!s) return { ok: true, changed: false }; /* 没登记过就零变化 */
  _gfHeal(s);
  var target = _gfNum(day) != null ? Math.floor(day) : _gfDay();
  /* v3.41 B 组：补跑封顶（与 pace/overseas 同口径）——目标日
   * 不越存档上限 36500，补跑窗至多 370 天，毒档负天文基线
   * 不逐日磨、也不逐期真扣天文期管理费。 */
  target = Math.min(36500, target);
  if (target - s.lastTickDay > 370) s.lastTickDay = target - 370;
  if (target <= s.lastTickDay) return { ok: true, changed: false };
  var charged = 0, arrearsAdded = 0, arrearsPaid = 0;
  var creditInterestPaid = 0, creditInterestArrearsAdded = 0;
  var creditRepaid = 0, guaranteePaid = 0;
  while (s.lastTickDay < target) {
    var d = s.lastTickDay + 1;
    s.subs.forEach(function (sub) {
      var cr = sub.credit;
      if (cr && cr.guaranteeArrearsYuan > 0) {
        var gcash = _gfCash();
        var gpay = Math.max(0, Math.min(gcash == null ? 0 : gcash,
          cr.guaranteeArrearsYuan));
        if (gpay > 0 && _gfSpend(gpay, '补付替' + sub.name + '还授信借款的欠账')) {
          var gint = Math.min(gpay, cr.guaranteeArrearsInterestYuan || 0);
          cr.guaranteeArrearsInterestYuan -= gint;
          cr.interestGuaranteePaidYuan += gint;
          cr.guaranteeArrearsYuan -= gpay;
          cr.guaranteePaidYuan += gpay;
          cr.guaranteeOwedYuan += gpay;
          guaranteePaid += gpay;
          _gfCreditRecord(cr, d, 'guarantee', gpay);
          _gfLog(s, d, '母公司补付了替' + sub.name + '还授信借款的欠账 ' +
            _gfMoney(gpay) + '，还欠 ' + _gfMoney(cr.guaranteeArrearsYuan) +
            '；替还的钱记在它账上，往后上划先还回来。', -gpay);
        }
      }
      if (sub.arrearsYuan > 0) {
        var cash0 = _gfCash();
        if (cash0 != null && cash0 >= sub.arrearsYuan &&
            _gfSpend(sub.arrearsYuan, '补付' + sub.name + '欠下的管理费')) {
          _gfLog(s, d, sub.name + '把欠着的管理费 ' + _gfMoney(sub.arrearsYuan) + ' 补付清了。', -sub.arrearsYuan);
          arrearsPaid += sub.arrearsYuan;
          sub.mgmtFeesPaidYuan += sub.arrearsYuan;
          sub.arrearsYuan = 0;
        }
      }
      if (cr && cr.debtYuan > 0 && cr.nextInterestDay != null) {
        var iguard = 0;
        while (cr.debtYuan > 0 && cr.nextInterestDay != null &&
            cr.nextInterestDay <= d && iguard < 400) {
          iguard += 1;
          var iDay = cr.nextInterestDay;
          cr.nextInterestDay = iDay + GROUPFIN_PARAMS.creditInterestCycleDays;
          var interest = Math.round(cr.debtYuan * cr.annualRate / 12);
          if (interest <= 0) continue;
          var ipay = Math.min(sub.cashYuan, interest);
          sub.cashYuan -= ipay;
          cr.interestPaidYuan += ipay;
          creditInterestPaid += ipay;
          var iowed = interest - ipay;
          if (iowed > 0) {
            cr.interestArrearsYuan += iowed;
            creditInterestArrearsAdded += iowed;
          }
          _gfCreditRecord(cr, iDay, 'interest', interest);
          _gfLog(s, iDay, sub.name + '授信借款这一期利息 ' + _gfMoney(interest) +
            '：它账上真扣了 ' + _gfMoney(ipay) +
            (iowed > 0 ? '，账上不够，还欠息 ' + _gfMoney(iowed) +
              ' 记在它账上，还款时先还欠息' : '，全付清了') +
            '。借款还欠 ' + _gfMoney(cr.debtYuan) + '。', 0);
          if (iowed > 0) {
            _gfFeed('子公司授信欠息', sub.name + '欠息 ' +
              _gfMoney(cr.interestArrearsYuan) + '，先还欠息再谈提款分红。');
          }
        }
      }
      if (cr && !cr.maturityHandled && d >= cr.dueDay) {
        cr.maturityHandled = true;
        var owedAtDue = cr.debtYuan + cr.interestArrearsYuan;
        if (owedAtDue > 0) {
          var payFromSub = Math.min(sub.cashYuan, owedAtDue);
          var intPart = Math.min(cr.interestArrearsYuan, payFromSub);
          var prinPart = payFromSub - intPart;
          sub.cashYuan -= payFromSub;
          cr.interestArrearsYuan -= intPart;
          cr.interestPaidYuan += intPart;
          creditInterestPaid += intPart;
          cr.debtYuan -= prinPart;
          cr.repaidTotalYuan += prinPart;
          creditRepaid += prinPart;
          var leftAtDue = cr.debtYuan + cr.interestArrearsYuan;
          if (leftAtDue <= 0) {
            cr.overdue = false;
            cr.nextInterestDay = null;
            _gfLog(s, cr.dueDay, sub.name + '的授信借款到期了，从它账上还清了' +
              (intPart > 0 ? '（先还欠息 ' + _gfMoney(intPart) + '）' : '') +
              '，借款与欠息都结清。', 0);
          } else if (cr.guaranteed) {
            var pcash = _gfCash();
            var ppay = Math.max(0, Math.min(pcash == null ? 0 : pcash, leftAtDue));
            if (ppay > 0 && !_gfSpend(ppay, '母公司替' + sub.name + '还授信借款')) {
              ppay = 0;
            }
            var leftInt = cr.interestArrearsYuan, leftPrin = cr.debtYuan;
            /* 替还先结欠息、再结本金；替还的利息截仍是这家子公司
             * 的花费，记清免得从累计贡献里消失。没替上的利息截
             * 留在替还欠账里，补付时先结它。 */
            var intCovered = Math.min(ppay, leftInt);
            cr.interestGuaranteePaidYuan += intCovered;
            cr.guaranteeArrearsInterestYuan += leftInt - intCovered;
            cr.interestArrearsYuan = 0;
            cr.debtYuan = 0;
            cr.overdue = false;
            cr.nextInterestDay = null;
            cr.guaranteePaidYuan += ppay;
            cr.guaranteeOwedYuan += ppay;
            cr.guaranteeArrearsYuan += leftAtDue - ppay;
            guaranteePaid += ppay;
            if (ppay > 0) _gfCreditRecord(cr, cr.dueDay, 'guarantee', ppay);
            _gfLog(s, cr.dueDay, sub.name + '的授信借款到期，它账上只够还 ' +
              _gfMoney(payFromSub) + '，还差 ' + _gfMoney(leftAtDue) +
              '（欠息 ' + _gfMoney(leftInt) + '、本金 ' + _gfMoney(leftPrin) +
              '）。母公司担保在先，替它还了 ' + _gfMoney(ppay) +
              (leftAtDue - ppay > 0 ? '，母公司现金还不够，剩下 ' +
                _gfMoney(leftAtDue - ppay) + ' 记成替还欠账，现金宽裕了马上补' : '') +
              '；替还的钱记在它账上，往后上划先还回来。', -ppay);
            _gfFeed('母公司替子公司还借款', sub.name + '到期还差 ' +
              _gfMoney(leftAtDue) + '，母公司按担保替还。');
          } else {
            cr.overdue = true;
            _gfLog(s, cr.dueDay, sub.name + '的授信借款到期，它账上只够还 ' +
              _gfMoney(payFromSub) + '，还差 ' + _gfMoney(leftAtDue) +
              '。母公司没有担保，这笔欠款留在它账上、利息照算，' +
              '不能再提款也不能分红；往它账上拨钱后亲手还款，先还欠息、再还本金。', 0);
            _gfFeed('子公司授信逾期', sub.name + '到期还差 ' +
              _gfMoney(leftAtDue) + '，欠在它自己账上。');
          }
        }
      }
      if (!sub.active) return;
      var guard = 0;
      while (sub.nextBillDay != null && sub.nextBillDay <= d && guard < 400) {
        guard += 1;
        var billDay = sub.nextBillDay;
        sub.nextBillDay = billDay + GROUPFIN_PARAMS.billCycleDays;
        var cash = _gfCash();
        if (cash == null || cash < GROUPFIN_PARAMS.monthlyFeeYuan ||
            !_gfSpend(GROUPFIN_PARAMS.monthlyFeeYuan, sub.name + '管理费')) {
          sub.arrearsYuan += GROUPFIN_PARAMS.monthlyFeeYuan;
          arrearsAdded += GROUPFIN_PARAMS.monthlyFeeYuan;
          _gfLog(s, billDay, sub.name + '这一期管理费 ' + _gfMoney(GROUPFIN_PARAMS.monthlyFeeYuan) +
            ' 现金不够付，先记成欠账，现金宽裕了马上补付。', 0);
          _gfFeed('子公司管理费没付上', sub.name + '欠管理费 ' + _gfMoney(sub.arrearsYuan) + '，等现金宽裕补付。');
        } else {
          sub.mgmtFeesPaidYuan += GROUPFIN_PARAMS.monthlyFeeYuan;
          charged += GROUPFIN_PARAMS.monthlyFeeYuan;
          _gfLog(s, billDay, sub.name + '这一期管理费 ' + _gfMoney(GROUPFIN_PARAMS.monthlyFeeYuan) + ' 已付。',
            -GROUPFIN_PARAMS.monthlyFeeYuan);
        }
      }
    });
    s.lastTickDay = d;
  }
  s.lastDay = Math.max(s.lastDay, target);
  var changed = !!(charged || arrearsAdded || arrearsPaid ||
    creditInterestPaid || creditInterestArrearsAdded || creditRepaid || guaranteePaid);
  if (changed) _gfBump();
  return { ok: true, changed: changed, chargedYuan: charged,
    arrearsAddedYuan: arrearsAdded, arrearsPaidYuan: arrearsPaid,
    creditInterestPaidYuan: creditInterestPaid,
    creditInterestArrearsAddedYuan: creditInterestArrearsAdded,
    creditRepaidYuan: creditRepaid, guaranteePaidYuan: guaranteePaid };
}

var groupfinV258Tick = groupfinV257Tick; /* v2.58 无新增日界事项，沿用同一推进 */
var groupfinV259Tick = groupfinV257Tick; /* v2.59 授信利息与到期在同一推进里 */

/* ================= 合并账（只读现算，不落键、不动现金） =================
 * 每家登记着的子公司算三笔账，逐分对平：
 *   累计贡献 = 已进出母公司现金的数 + 尚未结清的内部往来
 * 海外店：贡献是累计净额减登记与管理费；已进出的是净额里已经
 *   进了母公司现金的那截（cashDelta）减已付的登记与管理费；
 *   没结清的是净额与已进现金之差（母公司替它垫的、或欠它的）
 *   再减管理费欠账。
 * 区域总部：贡献是协同省下的钱减运营费（已付加欠账）再减登记
 *   与管理费；已进出的是省下的钱减已付运营费再减已付登记与
 *   管理费；没结清的是运营费欠账与管理费欠账（还没付出去）。
 * 抵消逐笔列示：已进出母公司现金的每一截，合并时抵消掉，
 * 不与母公司现金再加一遍。 */
/* 考核怎么定档（只读现算，不留档）：累计净贡献已经回正、没欠
 * 管理费、本月没亏，才算达标；差在哪就把整改话说清。 */
function _gfAssessCalc(name, standaloneYuan, arrearsYuan, month, founding, dividendsPaidYuan, credit) {
  var fixes = [];
  if (standaloneYuan == null) fixes.push('这家子公司的账眼下读不到，先把账补齐再考核。');
  else if (standaloneYuan <= 0) {
    fixes.push('累计净贡献还是 ' + _gfMoney(standaloneYuan) + '，设立筹备与登记管理费还没挣回来' +
      (standaloneYuan < 0 ? '，还差 ' + _gfMoney(-standaloneYuan) + ' 回正' : '') +
      '；先把营收做上去、成本压下来，回正了再谈分红。');
  }
  if (arrearsYuan > 0) fixes.push('还欠着管理费 ' + _gfMoney(arrearsYuan) + '，先补清欠账。');
  if (month && month.available && month.profitYuan != null && month.profitYuan < 0) {
    fixes.push('本月亏了 ' + _gfMoney(-month.profitYuan) + '，先查本月营收与成本，把这个月扭过来。');
  }
  if (founding && !founding.complete) fixes.push(founding.note);
  var creditOverdue = !!(credit && (credit.overdue || credit.interestArrearsYuan > 0 ||
    credit.guaranteeArrearsYuan > 0));
  if (creditOverdue) {
    fixes.push('授信借款还没结清（借款 ' + _gfMoney(credit.debtYuan) + '、欠息 ' +
      _gfMoney(credit.interestArrearsYuan) +
      (credit.guaranteeArrearsYuan > 0 ? '、母公司替还欠账 ' +
        _gfMoney(credit.guaranteeArrearsYuan) : '') +
      '），先还清欠息与借款，不能提款也不能分红。');
  } else if (credit && credit.guaranteeOwedYuan > 0) {
    fixes.push('母公司替它还过借款，它还欠母公司 ' +
      _gfMoney(credit.guaranteeOwedYuan) + '，先上划还回来再谈分红。');
  }
  var grade = (standaloneYuan != null && standaloneYuan > 0 && !(arrearsYuan > 0) &&
    !creditOverdue &&
    !(month && month.available && month.profitYuan != null && month.profitYuan < 0))
    ? '达标' : '待改进';
  var distributable = standaloneYuan == null ? null
    : Math.max(0, standaloneYuan - Math.max(0, Math.round(dividendsPaidYuan || 0)));
  var cap = (grade === '达标' && distributable != null)
    ? Math.floor(distributable * GROUPFIN_PARAMS.dividendPayoutRatio) : 0;
  return { grade: grade, fixes: fixes, distributableYuan: distributable,
    dividendCapYuan: cap,
    note: grade === '达标'
      ? name + '累计净贡献 ' + _gfMoney(standaloneYuan) + '，已经回正' +
        (month && month.available && month.profitYuan != null
          ? '，本月利润 ' + _gfMoney(month.profitYuan) : '，本月单列暂无') +
        '，考核达标。还没分过的净贡献 ' + _gfMoney(distributable) +
        '，这回最多可分红上缴 ' + _gfMoney(cap) + '，剩下的留在这家子公司账上。'
      : name + '考核待改进：' + fixes.join('') };
}
function _gfSubConsolidation(sub) {
  var src = _gfSubSource(sub);
  var feesPaid = sub.setupFeesPaidYuan + sub.mgmtFeesPaidYuan;
  var base = { id: sub.id, sourceId: sub.sourceId, kind: sub.kind, name: sub.name,
    active: sub.active, registeredDay: sub.registeredDay, closedDay: sub.closedDay,
    nextBillDay: sub.nextBillDay, setupFeesPaidYuan: sub.setupFeesPaidYuan,
    mgmtFeesPaidYuan: sub.mgmtFeesPaidYuan, arrearsYuan: sub.arrearsYuan,
    registerCount: sub.registerCount,
    sourceAvailable: src.available, sourceNote: src.available ? '' : src.note,
    detail: src.available ? src.detail : null,
    cashYuan: Math.max(0, Math.round(_gfNum(sub.cashYuan) || 0)),
    transfersDownYuan: Math.max(0, Math.round(_gfNum(sub.transfersDownYuan) || 0)),
    transfersUpYuan: Math.max(0, Math.round(_gfNum(sub.transfersUpYuan) || 0)),
    dividendsPaidYuan: Math.max(0, Math.round(_gfNum(sub.dividendsPaidYuan) || 0)),
    lastDividendDay: _gfNum(sub.lastDividendDay),
    transfers: Array.isArray(sub.transfers) ? sub.transfers.slice() : [],
    assessments: Array.isArray(sub.assessments) ? sub.assessments.slice() : [],
    founding: src.available ? src.founding : null,
    month: src.available ? src.month : null,
    credit: (sub.credit && typeof sub.credit === 'object') ? {
      limitYuan: Math.round(sub.credit.limitYuan || 0),
      guaranteed: !!sub.credit.guaranteed,
      annualRate: _gfNum(sub.credit.annualRate),
      approvedDay: _gfNum(sub.credit.approvedDay),
      dueDay: _gfNum(sub.credit.dueDay),
      debtYuan: Math.max(0, Math.round(_gfNum(sub.credit.debtYuan) || 0)),
      interestArrearsYuan: Math.max(0, Math.round(_gfNum(sub.credit.interestArrearsYuan) || 0)),
      interestPaidYuan: Math.max(0, Math.round(_gfNum(sub.credit.interestPaidYuan) || 0)),
      drawnTotalYuan: Math.max(0, Math.round(_gfNum(sub.credit.drawnTotalYuan) || 0)),
      repaidTotalYuan: Math.max(0, Math.round(_gfNum(sub.credit.repaidTotalYuan) || 0)),
      guaranteePaidYuan: Math.max(0, Math.round(_gfNum(sub.credit.guaranteePaidYuan) || 0)),
      guaranteeOwedYuan: Math.max(0, Math.round(_gfNum(sub.credit.guaranteeOwedYuan) || 0)),
      guaranteeArrearsYuan: Math.max(0, Math.round(_gfNum(sub.credit.guaranteeArrearsYuan) || 0)),
      interestGuaranteePaidYuan: Math.max(0, Math.round(_gfNum(sub.credit.interestGuaranteePaidYuan) || 0)),
      guaranteeArrearsInterestYuan: Math.max(0, Math.round(_gfNum(sub.credit.guaranteeArrearsInterestYuan) || 0)),
      nextInterestDay: _gfNum(sub.credit.nextInterestDay),
      overdue: !!sub.credit.overdue,
      headroomYuan: Math.max(0, Math.round(sub.credit.limitYuan || 0) -
        Math.max(0, Math.round(_gfNum(sub.credit.debtYuan) || 0))),
      records: Array.isArray(sub.credit.records) ? sub.credit.records.slice() : []
    } : null,
    creditPreview: null,
    overseasWorkingCashYuan: 0, advanceOutstandingYuan: 0,
    assessment: null, dividendAvailableYuan: 0,
    lines: [], eliminations: [],
    standaloneYuan: null, settledYuan: null, unsettledYuan: null };
  if (!src.available) return base;
  var d = src.detail;
  if (sub.kind === 'overseas') {
    if (d.revenueYuan != null) {
      base.lines.push({ label: '累计营收', amountYuan: Math.round(d.revenueYuan), source: '这家海外店自己的经营账' });
    }
    if (d.costYuan != null) {
      base.lines.push({ label: '累计成本', amountYuan: -Math.round(d.costYuan), source: '这家海外店自己的经营账' });
    }
    base.lines.push({ label: '累计净额', amountYuan: Math.round(d.netYuan),
      source: '这家海外店自己的经营账，折人民币' });
    var unsettledOv = Math.round(d.netYuan) - Math.round(d.cashSettledYuan);
    base.overseasWorkingCashYuan = d.workingCashYuan || 0;
    base.advanceOutstandingYuan = d.advanceOutstandingYuan || 0;
    base.standaloneYuan = Math.round(d.netYuan) - feesPaid - sub.arrearsYuan;
    base.settledYuan = Math.round(d.cashSettledYuan) - feesPaid;
    base.unsettledYuan = unsettledOv - sub.arrearsYuan;
    base.eliminations.push({ label: sub.name + '净额已进母公司现金的那截，合并时不再加一遍',
      amountYuan: -Math.round(d.cashSettledYuan),
      basis: '海外店每天结算，净额折人民币已经真进真出母公司现金（累计 ' +
        _gfMoney(Math.round(d.cashSettledYuan)) + '），合并现金里已经含着它。' });
    base.unsettledNote = '尚未结清 ' + _gfMoney(base.unsettledYuan) + '：净额里还没进母公司现金的 ' +
      _gfMoney(unsettledOv) +
      (d.debtYuan != null && d.debtYuan > 0 ? '（含母公司替它垫付、它还欠着的 ' + _gfMoney(Math.round(d.debtYuan)) + '）' : '') +
      (d.receivableYuan != null && d.receivableYuan > 0 ? '（含母公司还欠它的 ' + _gfMoney(Math.round(d.receivableYuan)) + '）' : '') +
      (sub.arrearsYuan > 0 ? '，再减欠着的管理费 ' + _gfMoney(sub.arrearsYuan) : '') +
      '。这是集团内部的往来，合并现金里已经含着，不再加一遍。';
  } else {
    base.lines.push({ label: '协同累计省下的钱', amountYuan: Math.round(d.savingsGotYuan),
      source: '这个区域总部自己的账，省下的钱已进母公司现金' });
    base.lines.push({ label: '区域总部运营费（已付）', amountYuan: -Math.round(d.feesPaidYuan),
      source: '这个区域总部自己的账，已从母公司现金付出' });
    if (d.arrearsYuan > 0) {
      base.lines.push({ label: '区域总部运营费欠账', amountYuan: -Math.round(d.arrearsYuan),
        source: '这个区域总部自己的账，还没付出去' });
    }
    base.standaloneYuan = Math.round(d.savingsGotYuan) - Math.round(d.feesPaidYuan) -
      Math.round(d.arrearsYuan) - feesPaid - sub.arrearsYuan;
    base.settledYuan = Math.round(d.savingsGotYuan) - Math.round(d.feesPaidYuan) - feesPaid;
    base.unsettledYuan = -Math.round(d.arrearsYuan) - sub.arrearsYuan;
    base.eliminations.push({ label: sub.name + '协同省下的钱与运营费已进出母公司现金，合并时不再算一遍',
      amountYuan: -(Math.round(d.savingsGotYuan) - Math.round(d.feesPaidYuan)),
      basis: '协同省下的 ' + _gfMoney(Math.round(d.savingsGotYuan)) + ' 已经进账，运营费已付 ' +
        _gfMoney(Math.round(d.feesPaidYuan)) + ' 已经出账，合并现金里都已经含着。' });
    base.unsettledNote = '尚未结清 ' + _gfMoney(base.unsettledYuan) + '：' +
      (d.arrearsYuan > 0 ? '区域运营费欠账 ' + _gfMoney(Math.round(d.arrearsYuan)) : '区域运营费没欠账') +
      (sub.arrearsYuan > 0 ? '，管理费欠账 ' + _gfMoney(sub.arrearsYuan) : '，管理费没欠账') +
      '，都还没付出去，合并现金里已经含着，不再加一遍。';
  }
  /* v2.58：设立筹备费纳入累计贡献；调拨与分红只挪钱的位置，
   * 不改变累计贡献——下拨的钱留在子公司账上（尚未结清），
   * 上划与分红的钱进了母公司现金（已进出），逐分对平。 */
  var foundingYuan = (base.founding && base.founding.knownYuan != null)
    ? base.founding.knownYuan : 0;
  if (base.founding) {
    base.lines.push({ label: base.founding.label,
      amountYuan: base.founding.knownYuan == null ? null : -base.founding.knownYuan,
      source: base.founding.note });
  }
  var netDownYuan = base.transfersDownYuan - base.transfersUpYuan;
  /* v2.59：海外周转金预拨出去还没收回的，先从已进出里扣掉
   * （盈利自动归还已含在逐日现金变化里，不另加）；授信利息
   * 是这家子公司的花费，进累计贡献（已付的从它账上出、欠息
   * 还没付，都先记在尚未结清）；母公司担保替还的钱从母公司
   * 现金出去，记已进出、合并时抵消，子公司欠母公司这笔。 */
  var advanceNetOutYuan = (sub.kind === 'overseas' && d)
    ? (d.advanceGivenYuan || 0) - (d.advanceRecalledYuan || 0) : 0;
  var creditInterestYuan = base.credit
    ? base.credit.interestPaidYuan + base.credit.interestArrearsYuan +
      base.credit.interestGuaranteePaidYuan +
      base.credit.guaranteeArrearsInterestYuan : 0;
  var guaranteePaidYuan = base.credit ? base.credit.guaranteePaidYuan : 0;
  base.advanceNetOutYuan = advanceNetOutYuan;
  base.creditInterestYuan = creditInterestYuan;
  base.standaloneYuan -= foundingYuan + creditInterestYuan;
  base.settledYuan += -foundingYuan + base.dividendsPaidYuan - netDownYuan
    - advanceNetOutYuan - guaranteePaidYuan;
  base.unsettledYuan = base.standaloneYuan - base.settledYuan;
  if (foundingYuan > 0) {
    base.eliminations.push({ label: sub.name + base.founding.label.replace('（已付）', '') +
        '已从母公司现金付出，子公司账上同一笔不再扣一遍',
      amountYuan: foundingYuan,
      basis: base.founding.note + '这笔钱已经从母公司现金出去，合并时只扣一次。' });
  }
  if (netDownYuan !== 0) {
    base.eliminations.push({ label: sub.name + '与母公司之间的资金调拨，合并时抵消',
      amountYuan: netDownYuan,
      basis: '母公司一共下拨 ' + _gfMoney(base.transfersDownYuan) + '、子公司一共上划 ' +
        _gfMoney(base.transfersUpYuan) + '，净调拨 ' + _gfMoney(netDownYuan) +
        ' 只是集团内部挪钱，合并时不算营收也不算利润。' });
  }
  if (base.dividendsPaidYuan > 0) {
    base.eliminations.push({ label: sub.name + '分红上缴已进母公司现金，合并时不再算一遍利润',
      amountYuan: -base.dividendsPaidYuan,
      basis: '一共分红上缴 ' + _gfMoney(base.dividendsPaidYuan) +
        '，是把这家子公司留存的净贡献上缴，不是新挣的钱，合并利润里不叠加。' });
  }
  if (advanceNetOutYuan !== 0) {
    base.eliminations.push({ label: sub.name + '的周转金预拨，合并时抵消',
      amountYuan: advanceNetOutYuan,
      basis: '母公司一共预拨周转金 ' + _gfMoney(d.advanceGivenYuan || 0) +
        '、亲手与关店收回 ' + _gfMoney(d.advanceRecalledYuan || 0) +
        '，盈利自动归还的 ' + _gfMoney(d.advanceAutoRepaidYuan || 0) +
        ' 已经含在逐日现金变化里。店里口袋还放着 ' +
        _gfMoney(base.overseasWorkingCashYuan) + '，欠母公司预拨 ' +
        _gfMoney(base.advanceOutstandingYuan) +
        '，只是集团内部挪钱，合并时不算营收也不算利润。' });
  }
  if (guaranteePaidYuan > 0) {
    base.eliminations.push({ label: '母公司替' + sub.name + '还授信借款，合并时抵消',
      amountYuan: guaranteePaidYuan,
      basis: '母公司按担保一共替它还了 ' + _gfMoney(guaranteePaidYuan) +
        '，钱已经从母公司现金出去；它还欠母公司 ' +
        _gfMoney(base.credit.guaranteeOwedYuan) +
        '，往后上划先还回来，合并时同一笔不算两遍。' });
  }
  if (creditInterestYuan > 0) {
    base.lines.push({ label: '授信利息（已付加欠息）', amountYuan: -creditInterestYuan,
      source: '这家子公司自己的授信借款利息，已付的从它账上出' });
  }
  base.assessment = _gfAssessCalc(sub.name, base.standaloneYuan, sub.arrearsYuan,
    base.month, base.founding, base.dividendsPaidYuan, base.credit);
  /* 授信核额预览（只读现算）：按眼下净贡献，担保与不担保各能
   * 申请多少；已经有借款没结清的先不预览新额度。 */
  var creditBusy = !!(base.credit && (base.credit.debtYuan > 0 ||
    base.credit.interestArrearsYuan > 0 || base.credit.guaranteeArrearsYuan > 0 ||
    base.credit.guaranteeOwedYuan > 0));
  base.creditPreview = {
    standaloneYuan: base.standaloneYuan,
    limitGuaranteedYuan: _gfCreditLimitYuan(base.standaloneYuan, true),
    limitPlainYuan: _gfCreditLimitYuan(base.standaloneYuan, false),
    rateGuaranteed: GROUPFIN_PARAMS.creditRateGuaranteed,
    ratePlain: GROUPFIN_PARAMS.creditRatePlain,
    termDays: GROUPFIN_PARAMS.creditTermDays,
    canApply: !!(sub.active && !creditBusy && base.standaloneYuan > 0 &&
      !(sub.arrearsYuan > 0)),
    busy: creditBusy
  };
  var latest = base.assessments.length ? base.assessments[base.assessments.length - 1] : null;
  base.latestAssessment = latest;
  var creditBlocksDividend = !!(base.credit && (base.credit.overdue ||
    base.credit.interestArrearsYuan > 0 || base.credit.guaranteeArrearsYuan > 0 ||
    base.credit.guaranteeOwedYuan > 0));
  base.creditBlocksDividend = creditBlocksDividend;
  if (!creditBlocksDividend && latest && latest.grade === '达标' && sub.active &&
      _gfDay() - latest.day <= GROUPFIN_PARAMS.assessmentValidDays) {
    var usedSince = base.dividendsPaidYuan - Math.max(0, Math.round(latest.dividendsPaidAtAssessYuan || 0));
    base.dividendAvailableYuan = Math.max(0, Math.min(
      Math.round(latest.dividendCapYuan || 0) - usedSince,
      base.assessment.dividendCapYuan));
  }
  if (foundingYuan > 0 || netDownYuan !== 0 || base.dividendsPaidYuan > 0 ||
      base.cashYuan > 0 || advanceNetOutYuan !== 0 || creditInterestYuan > 0 ||
      guaranteePaidYuan > 0) {
    base.unsettledNote = '尚未结清一共 ' + _gfMoney(base.unsettledYuan) +
      '（已算设立筹备费、资金调拨、分红上缴、周转金预拨与授信利息）；' +
      '这家子公司账上现金 ' + _gfMoney(base.cashYuan) +
      (base.overseasWorkingCashYuan > 0 ? '，海外店口袋里周转金 ' +
        _gfMoney(base.overseasWorkingCashYuan) : '') +
      '，一共分红上缴过 ' + _gfMoney(base.dividendsPaidYuan) +
      (base.credit && base.credit.debtYuan > 0 ? '，它自己的授信借款还欠 ' +
        _gfMoney(base.credit.debtYuan) + '（与母公司贷款分开）' : '') +
      '。集团内部的往来，合并现金就按母公司现金加子公司账上现金算，不再加一遍。';
  }
  base.lines.push({ label: '登记费与管理费（已付）', amountYuan: -feesPaid,
    source: '登记这家子公司时与往后每期从母公司现金付出的' });
  if (sub.arrearsYuan > 0) {
    base.lines.push({ label: '管理费欠账', amountYuan: -sub.arrearsYuan,
      source: '这家子公司的登记账，还没付出去' });
  }
  base.eliminations.push({ label: sub.name + '登记费与管理费已从母公司现金付出，子公司账上同一笔不再扣一遍',
    amountYuan: feesPaid,
    basis: '登记费与已付管理费共 ' + _gfMoney(feesPaid) +
      ' 已经从母公司现金出去，合并时把子公司账上这一扣抵消掉，只扣一次。' });
  return base;
}
function groupfinOverview() {
  var s = _gfPeek();
  var found = _gfCandidates();
  var parent = _gfParent();
  /* v3.21 B 组：残档/旧档子字段缺失或坏条目时总览不崩——
   * 只读地按登记规矩验一遍，验不过的先不列（读档自愈时
   * 还会正式清掉），不落键、不改开局样子。 */
  var subs = (s && Array.isArray(s.subs))
    ? s.subs.map(function (sub) {
        try { return _gfHealSub(JSON.parse(JSON.stringify(sub))); } catch (e) { return null; }
      }).filter(Boolean).map(_gfSubConsolidation)
    : [];
  var activeSubs = subs.filter(function (x) { return x.active; });
  var counted = activeSubs.filter(function (x) { return x.sourceAvailable; });
  var complete = counted.length === activeSubs.length && parent.cashYuan != null;
  var standaloneTotal = counted.reduce(function (sum, x) { return sum + x.standaloneYuan; }, 0);
  var settledTotal = counted.reduce(function (sum, x) { return sum + x.settledYuan; }, 0);
  var unsettledTotal = counted.reduce(function (sum, x) { return sum + x.unsettledYuan; }, 0);
  var eliminations = [];
  counted.forEach(function (x) { eliminations = eliminations.concat(x.eliminations); });
  var eliminationTotal = eliminations.reduce(function (sum, e) { return sum + e.amountYuan; }, 0);
  var arrearsTotal = subs.reduce(function (sum, x) { return sum + x.arrearsYuan; }, 0);
  /* 子公司账上现金含海外店口袋里的周转金，都是集团的钱。 */
  var subCashTotal = activeSubs.reduce(function (sum, x) {
    return sum + x.cashYuan + (x.overseasWorkingCashYuan || 0);
  }, 0);
  var subCreditDebtTotal = activeSubs.reduce(function (sum, x) {
    return sum + (x.credit ? x.credit.debtYuan : 0);
  }, 0);
  var subCreditInterestArrearsTotal = activeSubs.reduce(function (sum, x) {
    return sum + (x.credit ? x.credit.interestArrearsYuan : 0);
  }, 0);
  var guaranteeOwedTotal = activeSubs.reduce(function (sum, x) {
    return sum + (x.credit ? x.credit.guaranteeOwedYuan + x.credit.guaranteeArrearsYuan : 0);
  }, 0);
  var monthSubs = activeSubs.map(function (x) {
    return { id: x.id, name: x.name, month: x.month };
  });
  var monthCounted = counted.filter(function (x) { return x.month && x.month.available; });
  var monthProfitTotal = monthCounted.length
    ? monthCounted.reduce(function (sum, x) { return sum + (x.month.profitYuan || 0); }, 0)
    : (activeSubs.length ? null : 0);
  return {
    started: !!s,
    setupFeeYuan: GROUPFIN_PARAMS.setupFeeYuan,
    monthlyFeeYuan: GROUPFIN_PARAMS.monthlyFeeYuan,
    billCycleDays: GROUPFIN_PARAMS.billCycleDays,
    transferPresetYuan: GROUPFIN_PARAMS.transferPresetYuan,
    creditDrawPresetYuan: GROUPFIN_PARAMS.creditDrawPresetYuan,
    creditTermDays: GROUPFIN_PARAMS.creditTermDays,
    candidates: found.candidates,
    candidateNotes: found.notes,
    subs: subs,
    activeSubCount: activeSubs.length,
    arrearsTotalYuan: arrearsTotal,
    parent: parent,
    consolidated: {
      complete: complete,
      countedSubCount: counted.length,
      /* 合并现金 = 母公司现金 + 登记着的子公司账上现金；子公司
       * 已进出母公司现金的数逐笔抵消，不再加一遍。对平：母公司
       * 现金 + 已进出数 + 抵消数 = 母公司现金，再加子公司账上
       * 现金 = 合并现金。没调拨过时子公司账上是零，与从前一样。 */
      cashYuan: parent.cashYuan == null ? null : parent.cashYuan + subCashTotal,
      parentCashYuan: parent.cashYuan,
      subCashYuan: subCashTotal,
      loanYuan: parent.loanYuan,
      /* 子公司自己的授信借款与母公司贷款分开列，合并借款相加，
       * 同一笔不算两遍；提款进子公司账上现金已含在合并现金里。 */
      subCreditDebtYuan: subCreditDebtTotal,
      subCreditInterestArrearsYuan: subCreditInterestArrearsTotal,
      guaranteeOwedYuan: guaranteeOwedTotal,
      totalLoanYuan: parent.loanYuan == null ? null
        : parent.loanYuan + subCreditDebtTotal,
      monthRevYuan: parent.monthRevYuan,
      monthNetYuan: parent.monthNetYuan,
      monthYm: parent.monthYm,
      monthPartial: parent.monthPartial,
      monthNote: parent.monthNetYuan == null
        ? '母公司本月账目暂无，合并的本月营收与净利润先标暂无，不拿子公司的累计数顶替。'
        : '子公司的钱已经算进母公司这个月的账里，本月合并净利润就是母公司当月净利润。' +
          '下面每家子公司的本月单列只是拆开看这笔钱，不再加一遍；读不到的标暂无。',
      monthSubs: monthSubs,
      monthSubProfitTotalYuan: monthProfitTotal,
      monthSubComplete: activeSubs.length ? monthCounted.length === activeSubs.length : true,
      standaloneTotalYuan: counted.length ? standaloneTotal : (activeSubs.length ? null : 0),
      settledTotalYuan: counted.length ? settledTotal : (activeSubs.length ? null : 0),
      unsettledTotalYuan: counted.length ? unsettledTotal : (activeSubs.length ? null : 0),
      contributionBalanced: counted.length
        ? (standaloneTotal === settledTotal + unsettledTotal) : null,
      eliminations: eliminations,
      eliminationTotalYuan: counted.length ? eliminationTotal : (activeSubs.length ? null : 0),
      cashReconciliation: parent.cashYuan == null ? null : {
        parentCashYuan: parent.cashYuan,
        settledYuan: counted.length ? settledTotal : (activeSubs.length ? null : 0),
        eliminationYuan: counted.length ? eliminationTotal : (activeSubs.length ? null : 0),
        subCashYuan: subCashTotal,
        consolidatedCashYuan: parent.cashYuan + subCashTotal,
        balanced: counted.length
          ? (parent.cashYuan + settledTotal + eliminationTotal === parent.cashYuan)
          : (activeSubs.length ? null : true)
      }
    },
    log: (s && Array.isArray(s.log)) ? s.log.slice() : []
  };
}

/* ================= 界面 ================= */
/* 申请授信按钮：额度满 ¥500,000 且退居二线时先拦下请老板
 * 确认，亲手点确认才带 founderConfirmed 再申请（v2.67）。 */
function _gfApplyCreditOnclick(id, guaranteed) {
  var base = "GAME.mut.groupfin.applyCredit('" + _gfJsId(id) + "'," +
    (guaranteed ? 'true' : 'false');
  return '(function(){var r=' + base + ');' +
    "if(r&&!r.ok&&r.needFounderConfirm&&typeof confirm==='function'&&" +
    "confirm(r.reason+'\\n\\n你确认亲手拍板给这家子公司申请这笔授信吗？'))" +
    base + ',{founderConfirmed:true});})()';
}
function groupfinHTML() {
  var ov = groupfinOverview();
  var con = ov.consolidated;
  var h = '<div class="groupfin-card">';
  h += '<h3>集团账目与子公司</h3>';
  h += '<p>已经在做的海外店、区域总部，可以登记成子公司，把账并到集团一本账上看。' +
    '不登记就什么都不动；登记费 ' + _gfMoney(ov.setupFeeYuan) + '（含头一个月），往后每满 ' +
    ov.billCycleDays + ' 天管理费 ' + _gfMoney(ov.monthlyFeeYuan) +
    '。登记只是并账，这门生意原来的经营照旧。</p>';

  h += '<h4>可以登记的生意</h4>';
  if (!ov.candidates.length) {
    ov.candidateNotes.forEach(function (note) { h += '<p>' + _gfEsc(note) + '</p>'; });
    if (!ov.candidateNotes.length) h += '<p>眼下暂无可以登记的生意。</p>';
  } else {
    h += '<ul>';
    ov.candidates.forEach(function (c) {
      h += '<li>' + _gfEsc(c.name) + '，来自' + _gfEsc(c.sourceLabel) + '。';
      if (c.registered) h += '已经登记为子公司了。';
      else if (c.reason) h += _gfEsc(c.reason);
      else {
        h += '<button onclick="GAME.mut.groupfin.register(\'' + _gfJsId(c.sourceId) +
          '\')">登记为子公司（登记费 ' + _gfMoney(ov.setupFeeYuan) + '）</button>';
      }
      h += '</li>';
    });
    h += '</ul>';
    ov.candidateNotes.forEach(function (note) { h += '<p>' + _gfEsc(note) + '</p>'; });
  }

  h += '<h4>子公司名单</h4>';
  if (!ov.subs.length) {
    h += '<p>还没有登记过子公司。登记了的生意会列在这里，每家的账也并进下面的合并账。</p>';
  } else {
    h += '<ul>';
    ov.subs.forEach(function (sub) {
      h += '<li>' + _gfEsc(sub.name) + '，' + _gfDateTxt(sub.registeredDay) + '登记，' +
        (sub.active ? '登记着，下一次管理费在' + _gfDateTxt(sub.nextBillDay) : '已撤销登记') +
        '。登记费与已付管理费共 ' + _gfMoney(sub.setupFeesPaidYuan + sub.mgmtFeesPaidYuan) +
        (sub.arrearsYuan > 0 ? '，还欠着管理费 ' + _gfMoney(sub.arrearsYuan) : '') + '。';
      if (!sub.sourceAvailable) h += _gfEsc(sub.sourceNote);
      if (sub.active) {
        h += ' <button onclick="GAME.mut.groupfin.revoke(\'' + _gfJsId(sub.id) + '\')">撤销登记</button>';
      }
      if (sub.arrearsYuan > 0) {
        h += ' <button onclick="GAME.mut.groupfin.payArrears(\'' + _gfJsId(sub.id) +
          '\')">补清欠下的管理费 ' + _gfMoney(sub.arrearsYuan) + '</button>';
      }
      h += '</li>';
    });
    h += '</ul>';
  }

  h += '<h4>资金调拨、考核与分红</h4>';
  if (!ov.subs.length) {
    h += '<p>登记了子公司之后，母公司可以往它账上拨钱，它也可以往母公司上划；' +
      '考核达标了，还能把留存的净贡献分红上缴。没登记就什么都不动。</p>';
  } else {
    h += '<ul>';
    ov.subs.forEach(function (sub) {
      h += '<li>' + _gfEsc(sub.name) + '账上现金 ' + _gfMoney(sub.cashYuan) +
        '，一共下拨 ' + _gfMoney(sub.transfersDownYuan) + '、上划 ' +
        _gfMoney(sub.transfersUpYuan) + '、分红上缴 ' + _gfMoney(sub.dividendsPaidYuan) + '。';
      if (sub.latestAssessment) {
        h += '上回考核（' + _gfDateTxt(sub.latestAssessment.day) + '）：' +
          _gfEsc(sub.latestAssessment.grade) + '。' + _gfEsc(sub.latestAssessment.note);
      } else if (sub.active && sub.assessment) {
        h += '还没考核过。眼下看：' + _gfEsc(sub.assessment.note);
      }
      if (sub.active) {
        h += ' <button onclick="GAME.mut.groupfin.transfer(\'' + _gfJsId(sub.id) +
          '\',\'down\')">下拨 ' + _gfMoney(ov.transferPresetYuan) + '</button>';
        h += ' <button onclick="GAME.mut.groupfin.assess(\'' + _gfJsId(sub.id) +
          '\')">考核这家子公司</button>';
        if (sub.dividendAvailableYuan > 0) {
          h += ' <button onclick="GAME.mut.groupfin.dividend(\'' + _gfJsId(sub.id) +
            '\')">分红上缴 ' + _gfMoney(sub.dividendAvailableYuan) + '</button>';
        }
      }
      if (sub.cashYuan > 0) {
        h += ' <button onclick="GAME.mut.groupfin.transfer(\'' + _gfJsId(sub.id) +
          '\',\'up\',' + Math.min(ov.transferPresetYuan, sub.cashYuan) +
          ')">上划 ' + _gfMoney(Math.min(ov.transferPresetYuan, sub.cashYuan)) + '</button>';
        if (sub.arrearsYuan > 0) h += '上划先补清欠着的管理费。';
      }
      h += '</li>';
    });
    h += '</ul>';
  }

  h += '<h4>子公司独立授信</h4>';
  if (!ov.subs.length) {
    h += '<p>登记了子公司之后，它可以按自己的累计净贡献申请独立授信额度，' +
      '提款进它自己账上、记它自己的借款，与母公司贷款分开。没登记就什么都不动。</p>';
  } else {
    h += '<ul>';
    ov.subs.forEach(function (sub) {
      var cr = sub.credit, pv = sub.creditPreview;
      h += '<li>' + _gfEsc(sub.name) + '：';
      if (cr) {
        h += '授信额度 ' + _gfMoney(cr.limitYuan) + '，' +
          (cr.guaranteed ? '母公司担保' : '母公司不担保') + '，年息 ' +
          (cr.annualRate != null ? (cr.annualRate * 100).toFixed(1) : '暂无') +
          '%，' + _gfDateTxt(cr.dueDay) + '到期；它自己的借款 ' + _gfMoney(cr.debtYuan) +
          '，还能提 ' + _gfMoney(cr.headroomYuan) +
          (cr.interestArrearsYuan > 0 ? '，欠息 ' + _gfMoney(cr.interestArrearsYuan) : '') +
          (cr.overdue ? '，已经逾期，不能再提款也不能分红' : '') +
          (cr.guaranteeOwedYuan > 0 ? '，还欠母公司替还的 ' +
            _gfMoney(cr.guaranteeOwedYuan) + '，上划时先还回来' : '') +
          (cr.guaranteeArrearsYuan > 0 ? '，母公司替还还欠着 ' +
            _gfMoney(cr.guaranteeArrearsYuan) + ' 没补上' : '') +
          '。利息每满 30 天从它账上真扣，还款先还欠息、再还本金。';
        if (cr.guaranteed) {
          h += '母公司担保在先：到期它还不上，母公司要替它还，钱从母公司现金出。';
        } else {
          h += '母公司不担保：到期它还不上，银行只找它，欠款留在它账上、利息照算。';
        }
        if (sub.active && !cr.overdue && !(cr.interestArrearsYuan > 0) &&
            cr.headroomYuan > 0) {
          var drawAmt = Math.min(ov.creditDrawPresetYuan, cr.headroomYuan);
          h += ' <button onclick="GAME.mut.groupfin.drawCredit(\'' + _gfJsId(sub.id) +
            '\',' + drawAmt + ')">提款 ' + _gfMoney(drawAmt) + '</button>';
        }
        var owedNow = cr.debtYuan + cr.interestArrearsYuan;
        if (owedNow > 0 && sub.cashYuan > 0) {
          var repayAmt = Math.min(ov.creditDrawPresetYuan, sub.cashYuan, owedNow);
          h += ' <button onclick="GAME.mut.groupfin.repayCredit(\'' + _gfJsId(sub.id) +
            '\',' + repayAmt + ')">还款 ' + _gfMoney(repayAmt) + '</button>';
        } else if (owedNow > 0) {
          h += '它账上现金不够还款，先往它账上拨钱再还。';
        }
        if (cr.guaranteeArrearsYuan > 0) {
          h += ' <button onclick="GAME.mut.groupfin.repayCredit(\'' + _gfJsId(sub.id) +
            '\')">补付替还欠账 ' + _gfMoney(cr.guaranteeArrearsYuan) + '</button>';
        }
      } else if (pv && sub.active) {
        if (pv.canApply) {
          h += '累计净贡献 ' + _gfMoney(pv.standaloneYuan) +
            '，可以按它自己的净贡献申请独立授信：母公司担保额度 ' +
            _gfMoney(pv.limitGuaranteedYuan) + '、年息 ' +
            (pv.rateGuaranteed * 100).toFixed(1) +
            '%，但到期它还不上母公司要替它还；不担保额度 ' +
            _gfMoney(pv.limitPlainYuan) + '、年息 ' +
            (pv.ratePlain * 100).toFixed(1) +
            '%，额度低、利息高，还不上欠在它自己账上。期限 ' + pv.termDays +
            ' 天，提款进它账上、记它自己的借款，与母公司贷款分开。';
          h += ' <button onclick="' + _gfApplyCreditOnclick(sub.id, true) +
            '">申请授信（母公司担保，额度 ' +
            _gfMoney(pv.limitGuaranteedYuan) + '）</button>';
          h += ' <button onclick="' + _gfApplyCreditOnclick(sub.id, false) +
            '">申请授信（不担保，额度 ' +
            _gfMoney(pv.limitPlainYuan) + '）</button>';
        } else {
          h += '眼下还申请不了独立授信：' +
            (pv.standaloneYuan == null ? '它的账暂无。'
              : pv.standaloneYuan <= 0
                ? '累计净贡献还是 ' + _gfMoney(pv.standaloneYuan) + '，还没回正' +
                  (pv.standaloneYuan < 0 ? '，还差 ' + _gfMoney(-pv.standaloneYuan) : '') +
                  '，银行按净贡献核额度，眼下先不给。'
                : sub.arrearsYuan > 0
                  ? '还欠着管理费 ' + _gfMoney(sub.arrearsYuan) + '，先补清欠账。'
                  : '先把眼下的账结清。');
        }
      } else {
        h += '已经撤销登记，不再申请授信。';
      }
      if (sub.overseasWorkingCashYuan > 0 || sub.advanceOutstandingYuan > 0) {
        h += '海外店口袋里周转金 ' + _gfMoney(sub.overseasWorkingCashYuan) +
          '，欠母公司预拨 ' + _gfMoney(sub.advanceOutstandingYuan) +
          '，盈利先还欠账、再自动归还预拨。';
      }
      h += '</li>';
    });
    h += '</ul>';
  }

  h += '<h4>合并报表</h4>';
  h += '<table><tr><th>账目</th><th>金额</th><th>这笔数从哪来</th></tr>';
  h += '<tr><td>母公司现金</td><td>' + _gfMoney(ov.parent.cashYuan) + '</td><td>公司总账</td></tr>';
  h += '<tr><td>母公司贷款</td><td>' + _gfMoney(ov.parent.loanYuan) + '</td><td>公司总账</td></tr>';
  h += '<tr><td>子公司自己的授信借款</td><td>' + _gfMoney(con.subCreditDebtYuan) +
    '</td><td>各家子公司自己的借款，与母公司贷款分开' +
    (con.subCreditInterestArrearsYuan > 0 ? '，另欠息 ' +
      _gfMoney(con.subCreditInterestArrearsYuan) : '') + '</td></tr>';
  h += '<tr><td>合并借款</td><td>' + _gfMoney(con.totalLoanYuan) +
    '</td><td>母公司贷款加子公司自己的借款，同一笔不算两遍</td></tr>';
  h += '<tr><td>母公司本月营收' + (ov.parent.monthYm ? '（' + _gfEsc(ov.parent.monthYm) + '）' : '') +
    '</td><td>' + _gfMoney(ov.parent.monthRevYuan) + '</td><td>' +
    (ov.parent.monthRevYuan == null ? '本月账目暂无' : '母公司当月账目') + '</td></tr>';
  h += '<tr><td>母公司本月净利润</td><td>' + _gfMoney(ov.parent.monthNetYuan) + '</td><td>' +
    (ov.parent.monthNetYuan == null ? '本月账目暂无' : '母公司当月账目') + '</td></tr>';
  ov.subs.filter(function (x) { return x.active; }).forEach(function (sub) {
    if (!sub.sourceAvailable) {
      h += '<tr><td>' + _gfEsc(sub.name) + '</td><td>暂无</td><td>' + _gfEsc(sub.sourceNote) + '</td></tr>';
      return;
    }
    sub.lines.forEach(function (line) {
      h += '<tr><td>' + _gfEsc(sub.name) + ' · ' + _gfEsc(line.label) + '</td><td>' +
        _gfMoney(line.amountYuan) + '</td><td>' + _gfEsc(line.source) + '</td></tr>';
    });
    h += '<tr><td>' + _gfEsc(sub.name) + ' · 累计贡献</td><td>' + _gfMoney(sub.standaloneYuan) +
      '</td><td>上面几笔相加</td></tr>';
    if (sub.month) {
      var mLabel = sub.month.ym ? '本月（' + sub.month.ym + '）' : '本月';
      h += '<tr><td>' + _gfEsc(sub.name) + ' · ' + mLabel + '营收</td><td>' +
        _gfMoney(sub.month.revenueYuan) + '</td><td>' + _gfEsc(sub.month.note) + '</td></tr>';
      h += '<tr><td>' + _gfEsc(sub.name) + ' · ' + mLabel + '利润</td><td>' +
        _gfMoney(sub.month.profitYuan) + '</td><td>单列看，不再加进合并本月净利润</td></tr>';
      h += '<tr><td>' + _gfEsc(sub.name) + ' · ' + mLabel + '现金变化</td><td>' +
        _gfMoney(sub.month.cashChangeYuan) + '</td><td>这家子公司本月真进真出的现金</td></tr>';
    }
  });
  h += '<tr><td>合并现金</td><td>' + _gfMoney(con.cashYuan) +
    '</td><td>母公司现金 ' + _gfMoney(con.parentCashYuan) + ' 加子公司账上现金 ' +
    _gfMoney(con.subCashYuan) + '，子公司已进出母公司的钱不再加一遍</td></tr>';
  h += '<tr><td>合并本月净利润</td><td>' + _gfMoney(con.monthNetYuan) + '</td><td>' +
    (con.monthNetYuan == null ? '本月账目暂无' : '母公司当月净利润，子公司的钱已流进月账') + '</td></tr>';
  h += '</table>';
  h += '<p>' + _gfEsc(con.monthNote) + '</p>';
  if (!con.complete && ov.activeSubCount > 0) {
    h += '<p>有登记着的子公司账目暂无，下面的合并数还不全，读得到账了会自动补上。</p>';
  }
  if (con.standaloneTotalYuan != null) {
    h += '<p>登记着的子公司累计贡献共 ' + _gfMoney(con.standaloneTotalYuan) + '，其中已经进出母公司现金的 ' +
      _gfMoney(con.settledTotalYuan) + '，尚未结清的内部往来 ' + _gfMoney(con.unsettledTotalYuan) +
      '，两笔相加正好是累计贡献，账是对平的。</p>';
  }

  h += '<h4>内部往来抵消</h4>';
  if (!con.eliminations.length) {
    h += '<p>眼下没有要抵消的内部往来。登记了子公司之后，海外净额、区域协同省下的钱、登记与管理费，' +
      '这些已经进出母公司现金的钱会逐笔列在这里，合并时不算两遍。</p>';
  } else {
    h += '<ul>';
    con.eliminations.forEach(function (e) {
      h += '<li>' + _gfEsc(e.label) + '：抵消 ' + _gfMoney(e.amountYuan) + '。' + _gfEsc(e.basis) + '</li>';
    });
    h += '</ul>';
    if (con.cashReconciliation && con.cashReconciliation.settledYuan != null) {
      var rec = con.cashReconciliation;
      h += '<p>对平账：母公司现金 ' + _gfMoney(rec.parentCashYuan) + '，加上子公司已进出母公司现金的 ' +
        _gfMoney(rec.settledYuan) + '，再加上抵消 ' + _gfMoney(rec.eliminationYuan) +
        '，正好回到母公司现金；再加子公司账上现金 ' + _gfMoney(rec.subCashYuan || 0) +
        '，就是合并现金 ' + _gfMoney(rec.consolidatedCashYuan) + '，同一笔钱没有算两遍。</p>';
    }
    ov.subs.filter(function (x) { return x.active && x.sourceAvailable; }).forEach(function (sub) {
      if (sub.unsettledNote) h += '<p>' + _gfEsc(sub.name) + '：' + _gfEsc(sub.unsettledNote) + '</p>';
    });
  }

  h += '<h4>往来记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。登记、管理费、欠账补付的每一笔都会记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (entry) {
      h += '<li>' + _gfDateTxt(entry.day) + '：' + _gfEsc(entry.text) + '</li>';
    });
    h += '</ul>';
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册 ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel) GAME.sel.groupfinOverview = groupfinOverview;
    if (GAME.mut) {
      if (!GAME.mut.groupfin) GAME.mut.groupfin = {};
      GAME.mut.groupfin.register = groupfinRegister;
      GAME.mut.groupfin.revoke = groupfinRevoke;
      GAME.mut.groupfin.payArrears = groupfinPayArrears;
      GAME.mut.groupfin.transfer = groupfinTransfer;
      GAME.mut.groupfin.assess = groupfinAssess;
      GAME.mut.groupfin.dividend = groupfinDividend;
      GAME.mut.groupfin.applyCredit = groupfinApplyCredit;
      GAME.mut.groupfin.drawCredit = groupfinDrawCredit;
      GAME.mut.groupfin.repayCredit = groupfinRepayCredit;
      GAME.mut.groupfin.tick = groupfinV257Tick;
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/groupfin.js，store.js 之后即可
 *    （全守卫；海外与区域只读窥视 GAME.state.overseas /
 *    GAME.state.region，不调用对方落键入口，加载顺序不限）。
 *    全局名：GROUPFIN_PARAMS / GROUPFIN_MARKET_NAMES /
 *    GROUPFIN_CLUSTER_NAMES / groupfinRegister / groupfinRevoke /
 *    groupfinPayArrears / groupfinTransfer / groupfinAssess /
 *    groupfinDividend / groupfinApplyCredit / groupfinDrawCredit /
 *    groupfinRepayCredit / groupfinV257Tick / groupfinV258Tick /
 *    groupfinV259Tick / groupfinRestore /
 *    groupfinOverview / groupfinHTML。
 * 2) 日界 tick：在日界推进处调 groupfinV257Tick(day)（幂等；
 *    没登记过时零变化）。每家子公司每满 30 天管理费 ¥12,000
 *    真扣，现金不够记欠账、往后每天重试整笔补付；授信利息
 *    每满 30 天从子公司账上真扣、到期还款与担保替还也在
 *    同一推进里（groupfinV259Tick 是同一函数）。
 * 3) save.js：白名单加 groupfin 一键，恢复段调 groupfinRestore()
 *    （没这个键不落键；只自愈自己的登记账，不碰海外与区域的
 *    账，防串档重放）。format 不用升。
 * 4) 界面挂载：财务或总览拼 groupfinHTML()；按钮 onclick 直调
 *    GAME.mut.groupfin.*（register / revoke / payArrears /
 *    transfer / assess / dividend / applyCredit / drawCredit /
 *    repayCredit），宿主
 *    在调用后重渲染本卡片，失败时把返回的 reason 显示给老板。
 *    只读入口 groupfinOverview() / GAME.sel.groupfinOverview()，
 *    合并数与抵消明细都在 overview.consolidated 里，每家子公司的
 *    本月单列在 subs[].month、设立筹备费在 subs[].founding、
 *    账上现金与考核分红在 subs[].cashYuan / assessment /
 *    latestAssessment / dividendAvailableYuan、独立授信在
 *    subs[].credit / creditPreview，合并借款在
 *    consolidated.totalLoanYuan（母公司贷款 loanYuan 与子公司
 *    借款 subCreditDebtYuan 分开列）。save 白名单仍只
 *    groupfin 一键，新字段都在里面，format 不用升。
 * 5) 母公司本月营收与净利润守卫式读 finMonthPL（年月经
 *    finYmOfDay 或 SIM._taxYm 取），读不到标暂无；现金与贷款
 *    读 GAME.state.money。合并只读现算不动现金，只有登记费、
 *    管理费、欠账补付与担保替还真扣母公司现金，授信提款进
 *    子公司账上、利息与还款从子公司账上出。 */
