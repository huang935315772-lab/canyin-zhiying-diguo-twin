/* ================= 风险管理深化（sandbox/riskmgmt.js）v2.55 =================
 * 老板亲手开的三件事，默认开局零变化，玩家第一次动手才落键
 * （GAME.state.riskmgmt），只读与渲染不落键、不动现金：
 *
 *  1) 全面风险地图：只读现算、不落键、不留档。按眼下真实状态逐项
 *     算敞口——现金流（账上现金与门店数）、负债（借款与现金之比）、
 *     食安（门店档案里的健康/评分读数）、供应链（供应商名册家数与
 *     关系）、舆情（顾客口碑读数）、对手竞争（对手品牌/门店家数）、
 *     保障缺口（还没投保的险种）。哪项读不到就标「暂无」，不编数；
 *     每项都写明依据的真实数字，分低/中/高三档。
 *
 *  2) 保险组合：财产险 / 公众责任险 / 营业中断险三类，逐类投保。
 *     保费按门店数真扣（每店每年一口价，门店数读不到就拒绝投保，
 *     不猜规模），保额与每次出险的免赔额明示，一年期（365 天）；
 *     到期前 30 天提醒续保，到期未续保单失效。出险理赔按事件登记：
 *     同一事件只赔一次（留痕防重复），赔付 = 损失减免赔额、封顶
 *     保额（保期内累计赔付不超过保额），真进公司现金；没投保或
 *     保单已到期零赔付。现金不够付保费整笔拒绝、零副作用。
 *
 *  3) 应急预案演练：食安事件 / 断供 / 舆情 / 收银点单故障四类预案，
 *     花钱演练、真扣真耗时（2–3 天，演练没结束不算数）。演练完成
 *     后对应处置能力提升，单一出口 riskmgmtMitigation(kind) 给出
 *     出险损失可打折的比例（封顶三成），供别处消费；能力随时间
 *     衰减（每满 30 天降一截），要复演才补得回来。演练记录留档。
 *
 * 现金进出全走公司总账（GAME.mut.money.spend / earn），整笔办、
 * 办不动整笔拒绝、零副作用。日界推进走 riskmgmtV255Tick(day)，
 * 幂等（保单到期与续保提醒、演练完成、能力衰减）；没这个键时
 * 直接返回、零变化。旧档残缺字段由 riskmgmtRestore() 自愈。
 * 界面文案只写游戏世界里的事。加载位置建议：store.js 之后即可，
 * 其余全守卫。
 */

/* ---- 数值集中于此 ---- */
var RISK_PARAMS = {
  insurance: {
    property:    { name: '财产险',     premiumPerStoreYuan: 1800, coverPerStoreYuan: 500000, deductibleYuan: 5000,
                   covers: ['火灾', '水损', '设备损坏', '盗抢'], desc: '店里着火、漏水、设备坏了、东西被盗，修缮与重置的钱走这份保单。' },
    public:      { name: '公众责任险', premiumPerStoreYuan: 1200, coverPerStoreYuan: 300000, deductibleYuan: 3000,
                   covers: ['食安', '顾客受伤', '顾客财产损失'], desc: '顾客吃出问题、店里摔伤、财物受损，要赔给顾客的钱走这份保单。' },
    interruption:{ name: '营业中断险', premiumPerStoreYuan: 1500, coverPerStoreYuan: 200000, deductibleYuan: 10000,
                   covers: ['停业', '断供停业', '封路停业'], desc: '被迫关门停业期间少赚的钱与固定开支，走这份保单补一截。' }
  },
  policyTermDays: 365,         // 一年期
  renewRemindDays: 30,         // 到期前多少天提醒续保
  drills: {
    foodsafety: { name: '食安事件预案',   baseYuan: 20000, perStoreYuan: 500, days: 3,
                  desc: '一批食材查出问题时怎么封存、召回、对外说明，整套走一遍。' },
    supply:     { name: '断供预案',       baseYuan: 15000, perStoreYuan: 400, days: 2,
                  desc: '主力供应商突然断货时怎么切换备选、调菜单、保住出餐。' },
    public:     { name: '舆情预案',       baseYuan: 15000, perStoreYuan: 400, days: 2,
                  desc: '差评与投诉一下子涌上来时谁出面、怎么回应、怎么补救。' },
    system:     { name: '收银点单故障预案', baseYuan: 12000, perStoreYuan: 300, days: 3,
                  desc: '收银与点单出故障时怎么手工记账、照常出餐、不让顾客久等。' }
  },
  drillScoreGain: 25,          // 一次演练完成，处置能力 +25（满分 100）
  drillScoreCap: 100,
  drillDecayPer30Days: 5,      // 每满 30 天没复演，能力降 5
  mitigationCap: 0.30,         // 出险损失最多打七折（减三成）
  logCap: 60
};
/* 演练类别与出险类别的对应：mitigation 出口认两边的叫法。 */
var RISK_KIND_ALIAS = {
  foodsafety: 'foodsafety', '食安': 'foodsafety', '食安事件': 'foodsafety', public: 'public',
  supply: 'supply', '断供': 'supply', '断供停业': 'supply', interruption: 'supply',
  opinion: 'public', '舆情': 'public',
  system: 'system', '收银点单故障': 'system', '系统故障': 'system',
  property: 'property', '火灾': 'property', '水损': 'property', '设备损坏': 'property'
};

function _riskState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _riskDay() { var st = _riskState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _riskNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _riskMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _riskEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _riskCash() { var st = _riskState(); return st && st.money ? _riskNum(st.money.cash) : null; }
function _riskSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'riskmgmt' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _riskEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'riskmgmt' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _riskBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function _riskFeed(title, body) {
  try { if (typeof feedAdd === 'function') feedAdd('质量安全中心', '风险岗', title + '：' + body, '经营'); } catch (e) {}
}

/* ---- 守卫读取真实状态：读不到返回 null，调用方标暂无/拒绝，不编数 ---- */
function _riskStoreCount() {
  var st = _riskState();
  if (!st || !st.stores) return null;
  var total = _riskNum(st.stores.total);
  if (total != null && total > 0) return Math.round(total);
  if (Array.isArray(st.stores.list) && st.stores.list.length) return st.stores.list.length;
  return null;
}
function _riskLoanYuan() {
  var st = _riskState();
  if (!st || !st.money) return null;
  var loan = _riskNum(st.money.loan);
  if (loan != null) return Math.max(0, loan);
  if (Array.isArray(st.money.loans)) {
    return st.money.loans.reduce(function (sum, l) {
      return sum + (l && _riskNum(l.balance) != null ? Math.max(0, l.balance) : 0);
    }, 0);
  }
  return null;
}
function _riskStoreList() {
  var st = _riskState();
  return (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : null;
}
/* 食安读数：门店档案里的健康/评分字段，有几家读几家。 */
function _riskFoodSafety() {
  var list = _riskStoreList();
  if (!list || !list.length) return null;
  var vals = [], field = null;
  ['foodStar', 'safetyStar', 'health', 'rating'].forEach(function (k) {
    if (vals.length) return;
    var got = list.map(function (s) { return s ? _riskNum(s[k]) : null; }).filter(function (v) { return v != null; });
    if (got.length) { vals = got; field = k; }
  });
  if (!vals.length) return null;
  var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
  var min = Math.min.apply(null, vals);
  return { avg: avg, min: min, count: vals.length,
    scale: (field === 'foodStar' || field === 'safetyStar' || avg <= 5) ? 5 : 100 };
}
function _riskSuppliers() {
  var st = _riskState();
  var list = (st && st.kitchen && Array.isArray(st.kitchen.suppliers)) ? st.kitchen.suppliers : null;
  if ((!list || !list.length) && typeof kitchenState === 'function') {
    try { var ks = kitchenState(); if (ks && Array.isArray(ks.suppliers)) list = ks.suppliers; } catch (e) {}
  }
  if (!list || !list.length) return null;
  var rels = list.map(function (x) { return x ? _riskNum(x.rel) : null; }).filter(function (v) { return v != null; });
  return { count: list.length,
    avgRel: rels.length ? rels.reduce(function (a, b) { return a + b; }, 0) / rels.length : null,
    minRel: rels.length ? Math.min.apply(null, rels) : null };
}
/* 口碑读数：顾客那边的口碑分（每店每层），能读到多少算多少。 */
function _riskReputation() {
  var st = _riskState();
  var c = st ? st.customers : null;
  if (!c || typeof c !== 'object') return null;
  var vals = [];
  (function walk(o, depth) {
    if (!o || typeof o !== 'object' || depth > 4 || vals.length > 500) return;
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if ((k === 'rep' || k === 'reputation' || k === 'repScore') && _riskNum(v) != null) vals.push(v);
      else if (v && typeof v === 'object') walk(v, depth + 1);
    });
  })(c, 0);
  if (!vals.length) return null;
  var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
  return { avg: avg, min: Math.min.apply(null, vals), count: vals.length, scale: avg <= 5 ? 5 : 100 };
}
function _riskRivals() {
  var st = _riskState();
  var r = st ? st.rivals : null;
  if (!r || typeof r !== 'object') return null;
  var brands = Array.isArray(r.brands) ? r.brands.length : null;
  var stores = Array.isArray(r.stores) ? r.stores.length : null;
  if (brands == null && stores == null) return null;
  return { brands: brands, stores: stores };
}

/* ---- 状态落键/自愈：动手才 _riskEnsure，只读走 _riskPeek ---- */
function _riskPeek() {
  var st = _riskState();
  return (st && st.riskmgmt && typeof st.riskmgmt === 'object' && !Array.isArray(st.riskmgmt)) ? st.riskmgmt : null;
}
function _riskEnsure() {
  var st = _riskState();
  if (!st) return null;
  if (!st.riskmgmt || typeof st.riskmgmt !== 'object' || Array.isArray(st.riskmgmt)) {
    st.riskmgmt = { policies: {}, claims: [], drills: {}, log: [],
      lastDay: _riskDay(), lastTickDay: _riskDay(), seq: 0 };
  }
  _riskHeal(st.riskmgmt);
  return st.riskmgmt;
}
function _riskHealPolicy(p) {
  if (!p || typeof p !== 'object' || !RISK_PARAMS.insurance[p.kind]) return null;
  if (_riskNum(p.premiumYuan) == null || p.premiumYuan < 0) p.premiumYuan = 0;
  if (_riskNum(p.coverYuan) == null || p.coverYuan <= 0) return null;
  if (_riskNum(p.deductibleYuan) == null || p.deductibleYuan < 0) {
    p.deductibleYuan = RISK_PARAMS.insurance[p.kind].deductibleYuan;
  }
  if (_riskNum(p.startDay) == null) p.startDay = _riskDay();
  if (_riskNum(p.endDay) == null) p.endDay = p.startDay + RISK_PARAMS.policyTermDays;
  if (_riskNum(p.paidTotalYuan) == null || p.paidTotalYuan < 0) p.paidTotalYuan = 0;
  if (_riskNum(p.storeCount) == null) p.storeCount = null;
  if (['生效中', '已到期'].indexOf(p.status) < 0) p.status = _riskDay() <= p.endDay ? '生效中' : '已到期';
  p.reminded = !!p.reminded;
  ['premiumYuan', 'coverYuan', 'deductibleYuan', 'paidTotalYuan'].forEach(function (k) { p[k] = Math.round(p[k]); });
  return p;
}
function _riskHealClaim(c) {
  if (!c || typeof c !== 'object' || typeof c.eventId !== 'string' || !c.eventId) return null;
  if (!RISK_PARAMS.insurance[c.kind]) return null;
  if (typeof c.eventKind !== 'string') c.eventKind = '';
  if (_riskNum(c.lossYuan) == null || c.lossYuan < 0) c.lossYuan = 0;
  if (_riskNum(c.payoutYuan) == null || c.payoutYuan < 0) c.payoutYuan = 0;
  if (_riskNum(c.day) == null) c.day = _riskDay();
  c.lossYuan = Math.round(c.lossYuan); c.payoutYuan = Math.round(c.payoutYuan);
  return c;
}
function _riskHealDrill(d, kind) {
  if (!d || typeof d !== 'object' || !RISK_PARAMS.drills[kind]) return null;
  if (_riskNum(d.score) == null || d.score < 0) d.score = 0;
  if (d.score > RISK_PARAMS.drillScoreCap) d.score = RISK_PARAMS.drillScoreCap;
  if (_riskNum(d.count) == null || d.count < 0) d.count = 0;
  if (_riskNum(d.lastDoneDay) == null) d.lastDoneDay = null;
  if (_riskNum(d.lastDecayDay) == null) d.lastDecayDay = d.lastDoneDay != null ? d.lastDoneDay : _riskDay();
  if (d.active && typeof d.active === 'object') {
    if (_riskNum(d.active.startDay) == null) d.active.startDay = _riskDay();
    if (_riskNum(d.active.finishDay) == null) {
      d.active.finishDay = d.active.startDay + RISK_PARAMS.drills[kind].days;
    }
    if (_riskNum(d.active.costYuan) == null || d.active.costYuan < 0) d.active.costYuan = 0;
  } else d.active = null;
  d.score = Math.round(d.score); d.count = Math.round(d.count);
  return d;
}
function _riskHeal(s) {
  if (!s.policies || typeof s.policies !== 'object' || Array.isArray(s.policies)) s.policies = {};
  Object.keys(s.policies).forEach(function (k) {
    var p = _riskHealPolicy(s.policies[k]);
    if (p && p.kind === k) s.policies[k] = p; else delete s.policies[k];
  });
  if (!Array.isArray(s.claims)) s.claims = [];
  s.claims = s.claims.map(_riskHealClaim).filter(Boolean);
  if (!s.drills || typeof s.drills !== 'object' || Array.isArray(s.drills)) s.drills = {};
  Object.keys(s.drills).forEach(function (k) {
    var d = _riskHealDrill(s.drills[k], k);
    if (d) s.drills[k] = d; else delete s.drills[k];
  });
  if (!Array.isArray(s.log)) s.log = [];
  s.log = s.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (s.log.length > RISK_PARAMS.logCap) s.log = s.log.slice(s.log.length - RISK_PARAMS.logCap);
  if (_riskNum(s.lastDay) == null) s.lastDay = _riskDay();
  if (_riskNum(s.lastTickDay) == null) s.lastTickDay = _riskDay();
  if (_riskNum(s.seq) == null) s.seq = 0;
  return s;
}
function riskmgmtRestore() {
  var s = _riskPeek();
  if (!s) return false; /* 没这个键就不落键，开局样子照旧 */
  _riskHeal(s);
  return true;
}
function _riskLog(s, day, text, amount) {
  s.seq += 1;
  s.log.push({ id: 'risk' + s.seq, day: day, text: text, amount: Math.round(+amount || 0) });
  if (s.log.length > RISK_PARAMS.logCap) s.log.splice(0, s.log.length - RISK_PARAMS.logCap);
}

/* ================= 1) 全面风险地图（只读现算，不落键） ================= */
function _riskLevel(score) { return score >= 2 ? '高' : (score === 1 ? '中' : '低'); }
function riskmgmtMap() {
  var cash = _riskCash(), stores = _riskStoreCount(), loan = _riskLoanYuan();
  var food = _riskFoodSafety(), sup = _riskSuppliers(), rep = _riskReputation(), riv = _riskRivals();
  var peek = _riskPeek();
  var items = [];

  if (cash == null) {
    items.push({ key: 'cashflow', name: '现金流', level: '暂无', basis: '账上现金眼下读不到，这项先标暂无。' });
  } else {
    var perStore = stores ? cash / stores : null;
    var lv = (cash < 100000 || (perStore != null && perStore < 3000)) ? 2
      : ((cash < 500000 || (perStore != null && perStore < 10000)) ? 1 : 0);
    items.push({ key: 'cashflow', name: '现金流', level: _riskLevel(lv),
      basis: '账上现金 ' + _riskMoney(cash) + (stores ? '，' + stores + ' 家店摊下来每店约 ' + _riskMoney(perStore) : '，门店数暂无') +
        '。现金越薄，一次大额支出或一轮停业就越容易把账掏空。' });
  }

  if (loan == null || cash == null) {
    items.push({ key: 'debt', name: '负债', level: '暂无', basis: '借款或现金眼下读不到，这项先标暂无。' });
  } else {
    var ratio = cash > 0 ? loan / cash : (loan > 0 ? 99 : 0);
    var lv2 = ratio > 3 ? 2 : (ratio > 1 ? 1 : 0);
    items.push({ key: 'debt', name: '负债', level: _riskLevel(lv2),
      basis: '借款合计 ' + _riskMoney(loan) + '，是账上现金 ' + _riskMoney(cash) + ' 的 ' +
        (cash > 0 ? ratio.toFixed(1) : '—') + ' 倍。倍数越高，每月还本付息压得越重。' });
  }

  if (!food) {
    items.push({ key: 'foodsafety', name: '食安', level: '暂无', basis: '门店档案里眼下没有食安方面的读数，这项先标暂无。' });
  } else {
    var pct = food.avg / food.scale * 100, minPct = food.min / food.scale * 100;
    var lv3 = (pct < 70 || minPct < 60) ? 2 : ((pct < 85 || minPct < 75) ? 1 : 0);
    items.push({ key: 'foodsafety', name: '食安', level: _riskLevel(lv3),
      basis: '读到 ' + food.count + ' 家店的食安读数，平均 ' + food.avg.toFixed(1) + '（满分 ' + food.scale +
        '），最低一家 ' + food.min.toFixed(1) + '。最低的那家就是最容易出事的那家。' });
  }

  if (!sup) {
    items.push({ key: 'supply', name: '供应链', level: '暂无', basis: '供应商名册眼下读不到，这项先标暂无。' });
  } else {
    var lv4 = (sup.count < 3 || (sup.minRel != null && sup.minRel < 40)) ? 2
      : ((sup.count < 6 || (sup.avgRel != null && sup.avgRel < 60)) ? 1 : 0);
    items.push({ key: 'supply', name: '供应链', level: _riskLevel(lv4),
      basis: '名册里 ' + sup.count + ' 家供应商' +
        (sup.avgRel != null ? '，关系平均 ' + Math.round(sup.avgRel) + '、最低 ' + Math.round(sup.minRel) : '，关系读数暂无') +
        '。家数越少、关系越淡，一家断供就越没得换。' });
  }

  if (!rep) {
    items.push({ key: 'reputation', name: '舆情', level: '暂无', basis: '顾客口碑读数眼下读不到，这项先标暂无。' });
  } else {
    var rpct = rep.avg / rep.scale * 100;
    var lv5 = rpct < 60 ? 2 : (rpct < 75 ? 1 : 0);
    items.push({ key: 'reputation', name: '舆情', level: _riskLevel(lv5),
      basis: '顾客口碑平均 ' + rep.avg.toFixed(1) + '（满分 ' + rep.scale + '，读到 ' + rep.count +
        ' 处），最低 ' + rep.min.toFixed(1) + '。口碑越低，一次投诉越容易发酵成一波差评。' });
  }

  if (!riv) {
    items.push({ key: 'competition', name: '对手竞争', level: '暂无', basis: '对手那边的家数眼下读不到，这项先标暂无。' });
  } else {
    var rivStores = riv.stores || 0, rivBrands = riv.brands || 0;
    var lv6 = (rivStores >= 8 || rivBrands >= 6) ? 2 : ((rivStores >= 3 || rivBrands >= 3) ? 1 : 0);
    items.push({ key: 'competition', name: '对手竞争', level: _riskLevel(lv6),
      basis: '对手品牌 ' + (riv.brands == null ? '暂无' : riv.brands + ' 个') + '、对手门店 ' +
        (riv.stores == null ? '暂无' : riv.stores + ' 家') + '。贴身开店与打价格战的对手越多，客流被分走得越快。' });
  }

  var kinds = Object.keys(RISK_PARAMS.insurance);
  var covered = kinds.filter(function (k) {
    var p = peek && peek.policies ? peek.policies[k] : null;
    return p && p.status === '生效中' && _riskDay() <= p.endDay;
  });
  var lv7 = covered.length === 0 ? 2 : (covered.length < kinds.length ? 1 : 0);
  items.push({ key: 'coverage', name: '保障缺口', level: _riskLevel(lv7),
    basis: '三类保险眼下生效 ' + covered.length + ' 类' +
      (covered.length ? '（' + covered.map(function (k) { return RISK_PARAMS.insurance[k].name; }).join('、') + '）' : '') +
      '。没投保的那类真出事，损失全得自己扛。' });

  var worst = null;
  items.forEach(function (it) {
    if (it.level === '暂无') return;
    var sc = it.level === '高' ? 2 : (it.level === '中' ? 1 : 0);
    if (worst == null || sc > worst) worst = sc;
  });
  return { day: _riskDay(), items: items,
    overall: worst == null ? '暂无' : _riskLevel(worst),
    storeCount: stores, cashYuan: cash, loanYuan: loan };
}

/* ================= 2) 保险组合 ================= */
function _riskQuote(kind) {
  var cfg = RISK_PARAMS.insurance[kind];
  if (!cfg) return null;
  var stores = _riskStoreCount();
  if (stores == null) return { kind: kind, name: cfg.name, storeCount: null,
    premiumYuan: null, coverYuan: null, deductibleYuan: cfg.deductibleYuan, covers: cfg.covers.slice() };
  return { kind: kind, name: cfg.name, storeCount: stores,
    premiumYuan: cfg.premiumPerStoreYuan * stores,
    coverYuan: cfg.coverPerStoreYuan * stores,
    deductibleYuan: cfg.deductibleYuan, covers: cfg.covers.slice() };
}
function riskBuyInsurance(kind) {
  var cfg = RISK_PARAMS.insurance[kind];
  if (!cfg) return { ok: false, reason: '没有这一类保险。能投的是财产险、公众责任险、营业中断险。' };
  var quote = _riskQuote(kind);
  if (quote.storeCount == null) {
    return { ok: false, reason: '门店数眼下读不到（暂无），保费没法按规模算，这份' + cfg.name + '先不投。' };
  }
  var day = _riskDay();
  var peek = _riskPeek();
  var old = peek && peek.policies ? peek.policies[kind] : null;
  var renewing = !!(old && old.status === '生效中' && day <= old.endDay);
  if (renewing && old.endDay - day > RISK_PARAMS.renewRemindDays) {
    return { ok: false, reason: cfg.name + '还在保，到第 ' + old.endDay + ' 天才到期。到期前 ' +
      RISK_PARAMS.renewRemindDays + ' 天内再续，不用重复投。' };
  }
  var cash = _riskCash();
  if (cash == null || cash < quote.premiumYuan) {
    return { ok: false, reason: cfg.name + '一年保费要 ' + _riskMoney(quote.premiumYuan) + '（' +
      quote.storeCount + ' 家店，每店 ' + _riskMoney(cfg.premiumPerStoreYuan) + '），账上现金不够，整笔先不投，一分没动。' };
  }
  if (!_riskSpend(quote.premiumYuan, cfg.name + (renewing ? '续保保费' : '保费'))) {
    return { ok: false, reason: '保费没付出去，这份' + cfg.name + '先不投。' };
  }
  var s = _riskEnsure();
  if (!s) return { ok: false, reason: '眼下还投不了保。' };
  /* 续保不断保：起保日沿用旧单，到期日顺延一年，保额重新算满。 */
  var startDay = renewing ? old.startDay : day;
  var policy = { kind: kind, premiumYuan: quote.premiumYuan, coverYuan: quote.coverYuan,
    deductibleYuan: cfg.deductibleYuan, storeCount: quote.storeCount,
    startDay: startDay,
    endDay: renewing ? old.endDay + RISK_PARAMS.policyTermDays : day + RISK_PARAMS.policyTermDays - 1,
    status: '生效中', paidTotalYuan: 0, reminded: false };
  s.policies[kind] = policy;
  s.lastDay = day;
  _riskLog(s, day, (renewing ? '续保了' : '投保了') + cfg.name + '：保费 ' + _riskMoney(quote.premiumYuan) +
    ' 已付（' + quote.storeCount + ' 家店），保额 ' + _riskMoney(quote.coverYuan) + '，每次出险先自己承担免赔额 ' +
    _riskMoney(cfg.deductibleYuan) + '，保到第 ' + policy.endDay + ' 天。保的是' + cfg.covers.join('、') + '。',
    -quote.premiumYuan);
  _riskBump();
  return { ok: true, policy: policy, renewed: renewing,
    text: cfg.name + (renewing ? '续上了' : '投上了') + '：保费 ' + _riskMoney(quote.premiumYuan) +
      '，保额 ' + _riskMoney(quote.coverYuan) + '，免赔额 ' + _riskMoney(cfg.deductibleYuan) +
      '，保到第 ' + policy.endDay + ' 天。' };
}
/* 出险理赔：按事件登记，同一事件只赔一次；没投保/已到期零赔付；
 * 赔付 = 损失 − 免赔额，保期内累计封顶保额，真进现金。 */
function riskFileClaim(kind, eventId, lossYuan, eventKind) {
  var cfg = RISK_PARAMS.insurance[kind];
  if (!cfg) return { ok: false, payoutYuan: 0, reason: '没有这一类保险，理赔先不登记。' };
  if (typeof eventId !== 'string' || !eventId) {
    return { ok: false, payoutYuan: 0, reason: '先把这次出事的事件编号填上，同一件事只能赔一次，得对得上号。' };
  }
  var loss = Math.round(+lossYuan || 0);
  if (loss <= 0) return { ok: false, payoutYuan: 0, reason: '先把这次的实际损失填上，理赔按损失算。' };
  var ek = typeof eventKind === 'string' && eventKind ? eventKind : cfg.covers[0];
  if (cfg.covers.indexOf(ek) < 0) {
    return { ok: false, payoutYuan: 0,
      reason: '「' + ek + '」不在' + cfg.name + '的保障里（保的是' + cfg.covers.join('、') + '），这笔赔不了。' };
  }
  var peek = _riskPeek();
  var policy = peek && peek.policies ? peek.policies[kind] : null;
  var day = _riskDay();
  if (!policy || policy.status !== '生效中' || day > policy.endDay || day < policy.startDay) {
    return { ok: false, payoutYuan: 0,
      reason: cfg.name + (policy ? '已经到期了' : '还没投保') + '，这次「' + ek + '」的损失 ' +
        _riskMoney(loss) + ' 没有赔付，只能自己扛。' };
  }
  var dup = peek.claims.some(function (c) { return c.eventId === eventId; });
  if (dup) {
    return { ok: false, payoutYuan: 0, reason: '事件 ' + eventId + ' 已经登记理赔过了，同一件事不能赔两遍。' };
  }
  var remaining = Math.max(0, policy.coverYuan - policy.paidTotalYuan);
  var payout = Math.min(remaining, Math.max(0, loss - policy.deductibleYuan));
  if (payout > 0 && !_riskEarn(payout, cfg.name + '理赔 · ' + ek)) {
    return { ok: false, payoutYuan: 0, reason: '理赔款没进账，这次先不登记，回头再办。' };
  }
  var s = _riskEnsure();
  var claim = { eventId: eventId, kind: kind, eventKind: ek, lossYuan: loss,
    payoutYuan: payout, day: day };
  s.claims.push(claim);
  s.policies[kind].paidTotalYuan += payout;
  s.lastDay = day;
  _riskLog(s, day, '出险理赔：' + ek + '损失 ' + _riskMoney(loss) + '，' + cfg.name + '扣掉免赔额 ' +
    _riskMoney(policy.deductibleYuan) + ' 后赔付 ' + _riskMoney(payout) +
    (payout > 0 ? '，已进账' : '（损失没过免赔额，这次不赔）') + '。保期内已累计赔付 ' +
    _riskMoney(s.policies[kind].paidTotalYuan) + '，保额还剩 ' +
    _riskMoney(Math.max(0, policy.coverYuan - s.policies[kind].paidTotalYuan)) + '。', payout);
  if (payout > 0) _riskFeed(cfg.name + '理赔到账', ek + '损失 ' + _riskMoney(loss) + '，赔付 ' + _riskMoney(payout) + ' 已进账。');
  _riskBump();
  return { ok: true, claim: claim, payoutYuan: payout,
    text: payout > 0
      ? cfg.name + '赔付 ' + _riskMoney(payout) + ' 已进账（损失 ' + _riskMoney(loss) + ' 减免赔额 ' +
        _riskMoney(policy.deductibleYuan) + '）。'
      : '这次损失 ' + _riskMoney(loss) + ' 没过免赔额 ' + _riskMoney(policy.deductibleYuan) + '，不赔，已登记留痕。' };
}

/* ================= 3) 应急预案演练 ================= */
function _riskDrillCost(kind) {
  var cfg = RISK_PARAMS.drills[kind];
  if (!cfg) return null;
  var stores = _riskStoreCount();
  if (stores == null) return null;
  return cfg.baseYuan + cfg.perStoreYuan * stores;
}
/* 处置能力现算（含衰减，只读不落键）：满分 100。 */
function _riskDrillScore(kind, day) {
  var peek = _riskPeek();
  var d = peek && peek.drills ? peek.drills[kind] : null;
  if (!d) return 0;
  var at = _riskNum(day) != null ? day : _riskDay();
  var decaySteps = Math.max(0, Math.floor((at - d.lastDecayDay) / 30));
  return Math.max(0, Math.min(RISK_PARAMS.drillScoreCap,
    d.score - decaySteps * RISK_PARAMS.drillDecayPer30Days));
}
/* 单一出口：出险损失可打折的比例（0 到三成），别处消费。
 * kind 认演练类别，也认出险/险种类别（食安→食安预案，断供→断供
 * 预案，舆情→舆情预案，收银点单故障→对应预案；财产险那类没有
 * 对应演练，恒 0）。没演练过恒 0，不落键、不动现金。 */
function riskmgmtMitigation(kind) {
  var drillKind = RISK_KIND_ALIAS[kind];
  if (!drillKind || !RISK_PARAMS.drills[drillKind]) return 0;
  var score = _riskDrillScore(drillKind, _riskDay());
  return Math.min(RISK_PARAMS.mitigationCap, score / RISK_PARAMS.drillScoreCap * RISK_PARAMS.mitigationCap);
}
function riskStartDrill(kind) {
  var cfg = RISK_PARAMS.drills[kind];
  if (!cfg) return { ok: false, reason: '没有这一类预案。能演练的是食安事件、断供、舆情、收银点单故障。' };
  var cost = _riskDrillCost(kind);
  if (cost == null) {
    return { ok: false, reason: '门店数眼下读不到（暂无），演练花费没法按规模算，这场先不开。' };
  }
  var peek = _riskPeek();
  var cur = peek && peek.drills ? peek.drills[kind] : null;
  if (cur && cur.active) {
    return { ok: false, reason: cfg.name + '正在演练，第 ' + cur.active.finishDay + ' 天才结束，等这场走完再开下一场。' };
  }
  var cash = _riskCash();
  if (cash == null || cash < cost) {
    return { ok: false, reason: cfg.name + '演练一场要 ' + _riskMoney(cost) + '（场地、物料、加班费），账上现金不够，整场先不开，一分没动。' };
  }
  if (!_riskSpend(cost, cfg.name + '演练')) {
    return { ok: false, reason: '演练的钱没付出去，这场先不开。' };
  }
  var s = _riskEnsure();
  if (!s) return { ok: false, reason: '眼下还开不了演练。' };
  var day = _riskDay();
  if (!s.drills[kind]) s.drills[kind] = { score: 0, count: 0, lastDoneDay: null, lastDecayDay: day, active: null };
  /* 开演前先把衰减结清，免得旧能力与新演练叠着算两遍。 */
  s.drills[kind].score = _riskDrillScore(kind, day);
  s.drills[kind].lastDecayDay = day;
  s.drills[kind].active = { startDay: day, finishDay: day + cfg.days, costYuan: cost };
  s.lastDay = day;
  _riskLog(s, day, cfg.name + '演练开场，花费 ' + _riskMoney(cost) + ' 已付，' + cfg.desc +
    '演练要 ' + cfg.days + ' 天，第 ' + (day + cfg.days) + ' 天结束，结束了处置能力才算数。', -cost);
  _riskBump();
  return { ok: true, kind: kind, costYuan: cost, finishDay: day + cfg.days,
    text: cfg.name + '演练开场了，花费 ' + _riskMoney(cost) + '，第 ' + (day + cfg.days) + ' 天结束。' };
}

/* ================= 日界推进（幂等） ================= */
function riskmgmtV255Tick(day) {
  var s = _riskPeek();
  if (!s) return { ok: true, changed: false }; /* 没动过就零变化 */
  _riskHeal(s);
  var target = _riskNum(day) != null ? Math.floor(day) : _riskDay();
  if (target <= s.lastTickDay) return { ok: true, changed: false };
  var changed = false;
  while (s.lastTickDay < target) {
    var d = s.lastTickDay + 1;
    Object.keys(s.policies).forEach(function (k) {
      var p = s.policies[k], cfg = RISK_PARAMS.insurance[k];
      if (p.status !== '生效中') return;
      if (!p.reminded && d >= p.endDay - RISK_PARAMS.renewRemindDays && d <= p.endDay) {
        p.reminded = true;
        _riskLog(s, d, cfg.name + '到第 ' + p.endDay + ' 天到期，记得在到期前续保，断了保再出事就没得赔了。', 0);
        _riskFeed(cfg.name + '快到期了', '保到第 ' + p.endDay + ' 天，记得续保。');
        changed = true;
      }
      if (d > p.endDay) {
        p.status = '已到期';
        _riskLog(s, d, cfg.name + '到期了，保单失效。保期内一共赔付 ' + _riskMoney(p.paidTotalYuan) +
          '。要继续保就重新投保，断保期间出事没有赔付。', 0);
        _riskFeed(cfg.name + '已到期', '保单失效，要继续保请重新投保。');
        changed = true;
      }
    });
    Object.keys(s.drills).forEach(function (k) {
      var dr = s.drills[k], cfg = RISK_PARAMS.drills[k];
      if (dr.active && d >= dr.active.finishDay) {
        dr.active = null;
        dr.count += 1;
        dr.lastDoneDay = d;
        dr.score = Math.min(RISK_PARAMS.drillScoreCap, dr.score + RISK_PARAMS.drillScoreGain);
        dr.lastDecayDay = d;
        _riskLog(s, d, cfg.name + '演练结束（第 ' + dr.count + ' 场）。真出事时处置更顺手，损失最多能少三成，' +
          '眼下这份本事约能少 ' + Math.round(riskmgmtMitigation(k) * 100) +
          '%。本事会随时间生疏，每满 30 天降一截，记得复演。', 0);
        changed = true;
      } else if (!dr.active && dr.score > 0) {
        var steps = Math.floor((d - dr.lastDecayDay) / 30);
        if (steps > 0) {
          dr.score = Math.max(0, dr.score - steps * RISK_PARAMS.drillDecayPer30Days);
          dr.lastDecayDay += steps * 30;
          _riskLog(s, d, cfg.name + '许久没复演，处置本事生疏了些（眼下 ' + dr.score +
            ' 分），真出事能少损失的成数也跟着降。再演练一场能补回来。', 0);
          changed = true;
        }
      }
    });
    s.lastTickDay = d;
  }
  s.lastDay = Math.max(s.lastDay, target);
  if (changed) _riskBump();
  return { ok: true, changed: changed };
}

/* ================= 只读总览（不落键） ================= */
function riskmgmtOverview() {
  var s = _riskPeek();
  var day = _riskDay();
  var ov = {
    started: !!s, day: day, map: riskmgmtMap(),
    policies: {}, claims: [], drills: {}, log: []
  };
  Object.keys(RISK_PARAMS.insurance).forEach(function (k) {
    var cfg = RISK_PARAMS.insurance[k];
    var p = s && s.policies ? s.policies[k] : null;
    ov.policies[k] = { kind: k, name: cfg.name, desc: cfg.desc, covers: cfg.covers.slice(),
      quote: _riskQuote(k),
      policy: p ? { premiumYuan: p.premiumYuan, coverYuan: p.coverYuan,
        deductibleYuan: p.deductibleYuan, storeCount: p.storeCount,
        startDay: p.startDay, endDay: p.endDay, status: p.status,
        paidTotalYuan: p.paidTotalYuan,
        coverLeftYuan: Math.max(0, p.coverYuan - p.paidTotalYuan),
        daysLeft: p.endDay - day } : null };
  });
  Object.keys(RISK_PARAMS.drills).forEach(function (k) {
    var cfg = RISK_PARAMS.drills[k];
    var d = s && s.drills ? s.drills[k] : null;
    ov.drills[k] = { kind: k, name: cfg.name, desc: cfg.desc, days: cfg.days,
      costYuan: _riskDrillCost(k),
      score: _riskDrillScore(k, day),
      mitigation: riskmgmtMitigation(k),
      count: d ? d.count : 0,
      lastDoneDay: d ? d.lastDoneDay : null,
      active: d && d.active ? { startDay: d.active.startDay, finishDay: d.active.finishDay,
        costYuan: d.active.costYuan } : null };
  });
  if (s) {
    ov.claims = s.claims.map(function (c) {
      return { eventId: c.eventId, kind: c.kind, eventKind: c.eventKind,
        lossYuan: c.lossYuan, payoutYuan: c.payoutYuan, day: c.day };
    });
    ov.log = s.log.slice();
  }
  return ov;
}

/* ================= 界面 ================= */
function riskmgmtHTML() {
  var ov = riskmgmtOverview();
  var h = '<div class="riskmgmt-card">';
  h += '<h3>风险地图、保险与应急演练</h3>';
  h += '<p>先看清眼下哪几处最容易出事，再决定投哪份保、演哪套预案。地图只是看，不花钱；投保与演练都由你亲手开，不开就什么都不动。</p>';

  h += '<h4>全面风险地图（眼下整体：' + _riskEsc(ov.map.overall) + '）</h4>';
  h += '<ul>';
  ov.map.items.forEach(function (it) {
    h += '<li>' + _riskEsc(it.name) + '：<b>' + _riskEsc(it.level) + '</b>。' + _riskEsc(it.basis) + '</li>';
  });
  h += '</ul>';

  h += '<h4>保险组合</h4>';
  Object.keys(ov.policies).forEach(function (k) {
    var e = ov.policies[k], q = e.quote, p = e.policy;
    h += '<div><b>' + _riskEsc(e.name) + '</b>：' + _riskEsc(e.desc) + '保的是' + _riskEsc(e.covers.join('、')) + '。';
    if (p && p.status === '生效中') {
      h += '眼下在保：保额 ' + _riskMoney(p.coverYuan) + '（还剩 ' + _riskMoney(p.coverLeftYuan) +
        '），免赔额 ' + _riskMoney(p.deductibleYuan) + '，保到第 ' + p.endDay + ' 天（还剩 ' + p.daysLeft + ' 天）。';
      if (p.daysLeft <= RISK_PARAMS.renewRemindDays) {
        h += ' 快到期了，记得续保。 <button onclick="GAME.mut.riskmgmt.buyInsurance(\'' + k + '\')">续保一年' +
          (q.premiumYuan != null ? ' · ' + _riskMoney(q.premiumYuan) : '') + '</button>';
      }
    } else {
      if (p) h += '上一份已到期失效，断保期间出事没有赔付。';
      if (q.premiumYuan == null) {
        h += '门店数眼下暂无，保费没法按规模算，先投不了。';
      } else {
        h += '一年保费 ' + _riskMoney(q.premiumYuan) + '（' + q.storeCount + ' 家店），保额 ' +
          _riskMoney(q.coverYuan) + '，每次出险先自己承担免赔额 ' + _riskMoney(q.deductibleYuan) + '。 ' +
          '<button onclick="GAME.mut.riskmgmt.buyInsurance(\'' + k + '\')">投保' + _riskEsc(e.name) + '一年</button>';
      }
    }
    h += '</div>';
  });
  h += '<p>真出事时按事件登记理赔：损失减免赔额、封顶保额，赔款进公司账上；同一件事只赔一次，没投保的那类零赔付。</p>';
  if (ov.claims.length) {
    h += '<ul>';
    ov.claims.slice(-8).reverse().forEach(function (c) {
      h += '<li>第 ' + c.day + ' 天 ' + _riskEsc(c.eventKind) + '损失 ' + _riskMoney(c.lossYuan) + '，' +
        _riskEsc(RISK_PARAMS.insurance[c.kind].name) + '赔付 ' + _riskMoney(c.payoutYuan) + '。</li>';
    });
    h += '</ul>';
  }

  h += '<h4>应急预案演练</h4>';
  h += '<p>演练要花钱也要花几天，结束了才算数。练得越熟，真出事时损失越少（最多少三成）；久不复演本事会生疏。</p>';
  Object.keys(ov.drills).forEach(function (k) {
    var d = ov.drills[k];
    h += '<div><b>' + _riskEsc(d.name) + '</b>：' + _riskEsc(d.desc);
    if (d.active) {
      h += '正在演练，第 ' + d.active.finishDay + ' 天结束。';
    } else if (d.costYuan == null) {
      h += '门店数眼下暂无，花费没法按规模算，先开不了。';
    } else {
      h += '一场 ' + _riskMoney(d.costYuan) + '、' + d.days + ' 天。眼下处置本事 ' + d.score +
        ' 分，真出事约能少损失 ' + Math.round(d.mitigation * 100) + '%（已演练 ' + d.count + ' 场）。 ' +
        '<button onclick="GAME.mut.riskmgmt.startDrill(\'' + k + '\')">演练一场</button>';
    }
    h += '</div>';
  });

  h += '<h4>往来记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。投保、理赔、演练的每一笔进出都会记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (e) {
      h += '<li>第 ' + _riskEsc(e.day) + ' 天：' + _riskEsc(e.text) + '</li>';
    });
    h += '</ul>';
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册 ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.riskmgmtOverview) GAME.sel.riskmgmtOverview = riskmgmtOverview;
    if (GAME.sel && !GAME.sel.riskmgmtMap) GAME.sel.riskmgmtMap = riskmgmtMap;
    if (GAME.mut && !GAME.mut.riskmgmt) {
      GAME.mut.riskmgmt = { buyInsurance: riskBuyInsurance, fileClaim: riskFileClaim,
        startDrill: riskStartDrill, mitigation: riskmgmtMitigation, tick: riskmgmtV255Tick };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/riskmgmt.js，store.js 之后即可（全守卫）。
 *    全局名：RISK_PARAMS / RISK_KIND_ALIAS / risk* 函数 /
 *    riskmgmtV255Tick / riskmgmtRestore / riskmgmtHTML /
 *    riskmgmtOverview / riskmgmtMap / riskmgmtMitigation。
 * 2) 日界 tick：在日界推进处调 riskmgmtV255Tick(day)（幂等；玩家
 *    没动过时零变化）。保单续保提醒与到期、演练完成、处置能力
 *    衰减都在里面。
 * 3) save.js 恢复段加一行（format 仍为 1）：
 *      if (g && g.riskmgmt) { try { GAME.state.riskmgmt = _saveClone(g.riskmgmt);
 *        if (typeof riskmgmtRestore === 'function') riskmgmtRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.riskmgmt 一个。
 * 4) 界面挂载：质量安全或总览拼 riskmgmtHTML()；按钮 onclick 直调
 *    GAME.mut.riskmgmt.*（buyInsurance / startDrill），宿主在调用后
 *    重渲染本卡片，失败时把返回的 reason 显示给老板。
 * 5) 事件侧接线（出险理赔与损失打折）：游戏内事件发生时，先取
 *    riskmgmtMitigation(事件类别)（认 '食安'/'断供'/'舆情'/
 *    '收银点单故障' 及 foodsafety/supply/public/system，返回 0–0.30），
 *    实际损失按 (1 − 该比例) 打折后再结算；若事件属于已投保类别，
 *    调 GAME.mut.riskmgmt.fileClaim(险种, 事件唯一编号, 打折后损失,
 *    事件类别) 登记理赔（险种 property/public/interruption，事件
 *    类别须在该险种保障清单内），赔款真进现金、同一编号防重复。
 *    本文件不主动监听事件，避免与事件侧重复结算。
 * 6) 守卫读取（只读，不改对方的账）：门店数与门店档案
 *    GAME.state.stores（total/list）、现金与借款 GAME.state.money
 *    （cash/loan/loans）、供应商 GAME.state.kitchen.suppliers
 *    （没有时请 kitchenState() 摆名册）、口碑 GAME.state.customers
 *    内的 rep/reputation 读数、对手 GAME.state.rivals 的
 *    brands/stores 家数。读不到逐项标暂无或拒绝动手，不编数。 */
