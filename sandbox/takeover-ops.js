/* ================= 证券举牌收购（sandbox/takeover-ops.js）v3.36 A组 =================
 * 同业二十八家不只能小打小闹买几手：集团可以亲手大宗增持，
 * 一步步举牌——持股到 5% 首次披露，之后每增 5% 再披露，
 * 10%、15%、20% 一档档摆明；大宗增持最多走到 30%，到了
 * 30% 想再往前只能发要约收购，溢价摆在台面上，对方股东
 * 接不接受按这家公司的营收增速与利润率定死，好公司要价
 * 高、溢价给够才全额接受，给不够只接受一部分，不掷骰子。
 * 要约最多走到 75%，过半就是控股，控股后协同只摆预估
 * （见下），不直接给集团账加钱。
 * 持股比例读真实账：总股本按标的池总股本（不在标的池的
 * 按市值除以参考价，与同业市值同一本账），分子是同业投资
 * 账里集团与创始人两个账户的持股（一致行动，读 sectorinv331
 * 现账，卖掉自动变少）加大宗增持与要约买到的股。大宗与
 * 要约的股单独记在本文件账上，不塞进同业投资账——那本账
 * 单家成本上限三十万、股数也封了顶，塞进去会被清洗收回；
 * 两本账各记各的、汇总时相加不重复：同业投资汇总只含它
 * 那几手，本文件汇总只含大宗与要约的股，持股比例是两者
 * 合起来算。大宗与要约真扣集团现金（溢价与费用明示），
 * 股价涨了只是浮动盈亏好看，不给任何账户加一分现金。
 * 大宗增持的股眼下不能在同业投资卡上卖（那是小额买卖的
 * 账），减持举牌股份后续再开，先在卡上明说，免得老板以为
 * 买了就能随手卖掉落袋。
 * 规矩：大宗增持一笔 0.1–5 个百分点，同一家增持后冷却
 * 三天（披露期）才能再增；大宗最多到 30%，30% 以后只能
 * 要约；要约溢价 10%–40%，同一家两次要约间隔六十天；
 * 持股上限 75%。任何拒绝（没这家公司、百分点不对、冷却
 * 中、越过 30% 还想大宗、没到 30% 就发要约、目标不对、
 * 溢价太低没人接受、现金不够）都一分不动、不落键；大额
 * 支出过大事门。开局零持股、零变化，只看卡不落键。
 * 控股协同：找不到一处现成的、不会重复计算的集团账出口
 * 能安全承接协同收益（门店营收、利润各有自己的账，硬乘
 * 一笔会双计），所以第一步只摆协同预估、不进账：按对方
 * 年营收与行业亲疏估算，每年至多按对方营收的 0.3% 算，
 * 卡上明说只是预估、还没进集团账。后续真要落账，须由
 * 集成组指定唯一出口再接，本文件不先斩后奏。
 * 状态挂 GAME.state.cross.takeover336（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看不落键，第一次大宗增持或
 * 要约成交才落键；旧档没有这一格照常打开。文案只写游戏
 * 世界里的事（举牌、披露、大宗增持、溢价、要约、控股都
 * 是市场里的话），日期一律年月日，金额元记账。
 * 集成（集成组）接线点：
 *   - 拼版顺序排在 sector-index-ops.js、capital/capital.js、
 *     sector-invest-ops.js 之后（读同业价、市值与持仓账）；
 *     fund-ops.js、orderbook-ops.js 前后不限。
 *   - 界面：资本页基金机构卡下方挂 takeoverMount(el) 一行；
 *     或摆 takeoverCardHTML() 后 takeoverBind(box, 重画函数)。
 *   - 读档后调 takeoverRestore(存档里的 cross.takeover336，
 *     旧档传 undefined)——恢复强制覆盖，不传或传 undefined
 *     删掉上一局残留；存档侧随 cross 全量克隆自动带上这一
 *     格，save.js 只需在恢复时把存档值传进来。无需日界
 *     调用：冷却与持股比例按日子与现账现算。
 *   - 资产负债只读汇总：takeoverSummary() 的 blockValue
 *     （大宗与要约持股市值，元）加进集团资产一侧，与
 *     sectorInvSummary('corp') 的 posValueC 相加不重复
 *     （两本账的股不重叠）；floatPnl 只作附注，现金已在
 *     增持/要约时真扣，不要重复加，协同预估不进利润表。 */
var _tkParams = {
  thresholds: [5, 10, 15, 20, 30], /* 举牌披露阶梯（%） */
  blockMinPoints: 0.1,     /* 大宗增持一笔最少百分点 */
  blockMaxPoints: 5,       /* 大宗增持一笔最多百分点 */
  blockCooldownDays: 3,    /* 同一家增持后披露期冷却天数 */
  blockStakeCapPct: 30,    /* 大宗增持最多走到 30%，再往前走要约 */
  offerTriggerPct: 30,     /* 持股到 30% 才能发要约收购 */
  offerMinPremiumPct: 10,  /* 要约溢价下限（%） */
  offerMaxPremiumPct: 40,  /* 要约溢价上限（%） */
  offerCooldownDays: 60,   /* 同一家两次要约最少间隔天数 */
  stakeCapPct: 75,         /* 持股上限（%），留公众股 */
  controlPct: 50,          /* 过半控股 */
  feeRate: 0.001,          /* 大宗与要约交易费用率，明示外加 */
  synergyRawRate: 0.008,   /* 协同预估底子：对方营收的 0.8% 再乘亲疏与持股 */
  synergyCapRevRate: 0.003,/* 协同预估每年至多按对方营收 0.3% 算 */
  qtyCap: 100000000000,    /* 股数清洗兜底上限；认得公司时按总股本推导 */
  costCap: 2000000000000,  /* 单家成本清洗上限（元） */
  sectorQtyCap: 1000000,   /* 同业投资账单家股数上限，与那本账清洗同界 */
  logCap: 40,
};
/* 行业亲疏：与餐饮主业越近，控股后协同越实在。 */
var _tkRelatedness = {
  catering: 1, food: 0.8, logistics: 0.8, retail: 0.6,
  tech: 0.4, property: 0.3, finance: 0.2,
};
var _tkMsg = '';
var _tkUiSym = null, _tkUiPoints = 1, _tkUiTarget = 51, _tkUiPremium = 25;
function _tkNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _tkClamp(v, lo, hi) {
  var n = +v;
  if (!isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}
function _tkRound(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _tkBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _tkDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _tkDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _tkMoney(n) {
  var v = Math.round(+n || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v).toLocaleString('zh-CN');
}
/* 大钱摆亿元，小钱摆万元，精确数另在报价里给全。 */
function _tkMoneyShort(n) {
  var v = +n || 0;
  if (Math.abs(v) >= 100000000) return '约 ¥' + _tkRound(v / 100000000, 2).toLocaleString('zh-CN') + ' 亿元';
  if (Math.abs(v) >= 10000) return '约 ¥' + _tkRound(v / 10000, 1).toLocaleString('zh-CN') + ' 万元';
  return _tkMoney(v);
}
function _tkPriceC(c) {
  var v = Math.round(+c || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v / 100).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _tkEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _tkOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _tkCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}

/* ---------- 同业公司、总股本与既有持仓（只读现账） ---------- */
function _tkCompanies(day) {
  if (typeof sectorInvCompanies !== 'function') return [];
  try { return sectorInvCompanies(day) || []; } catch (e) { return []; }
}
function _tkComp(sym, day) {
  if (_tkBadId(sym)) return null;
  var found = null;
  _tkCompanies(day).forEach(function (c) { if (c.sym === String(sym)) found = c; });
  return found;
}
/* 总股本：标的池里有的用标的池总股本，其余按开局市值除以
 * 开局参考价定死（锚点日取数备忘，之后市值与参考价同比例
 * 走、取整会让商数小漂，股本本身不随日子变，持股比例才
 * 不会因为取整卡在披露档下面）。 */
var _tkAnchorShares = null;
function _tkTotalShares(comp) {
  try {
    if (typeof CAP_POOL !== 'undefined' && Array.isArray(CAP_POOL)) {
      for (var i = 0; i < CAP_POOL.length; i++) {
        if (CAP_POOL[i].sym === comp.sym && +CAP_POOL[i].sharesOut > 0) {
          return Math.round(+CAP_POOL[i].sharesOut);
        }
      }
    }
  } catch (e) {}
  if (!_tkAnchorShares) {
    var map = Object.create(null);
    _tkCompanies(214).forEach(function (c) {
      if (!_tkBadId(c.sym) && c.priceC > 0 && c.capYi > 0) {
        map[c.sym] = Math.round(c.capYi * 10000000000 / c.priceC);
      }
    });
    if (Object.keys(map).length) _tkAnchorShares = map;
  }
  if (_tkAnchorShares && _tkAnchorShares[comp.sym] > 0) return _tkAnchorShares[comp.sym];
  if (!(comp.priceC > 0) || !(comp.capYi > 0)) return 0;
  return Math.round(comp.capYi * 10000000000 / comp.priceC);
}
/* 同业投资账现持股（集团+创始人，一致行动）：只读不清洗别
 * 人的账；没花过成本的股数不算（与那本账清洗同一规矩），
 * 股数钳在那本账的上限内，坏档撑不大持股比例。 */
function _tkSectorQty(sym, comp) {
  var out = { corp: 0, founder: 0, total: 0 };
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.sectorinv331 : null;
    if (!st || typeof st !== 'object' || !st.holdings) return out;
    ['corp', 'founder'].forEach(function (acct) {
      var h = st.holdings[acct] && st.holdings[acct][sym];
      if (!h || typeof h !== 'object') return;
      var qty = Math.round(_tkNum(h.qty, 0, _tkParams.sectorQtyCap, 0));
      if (!(qty > 0) || !(+h.costC > 0)) return;
      /* 成本与股数市值量级对不上（一分钱一百万股）不认：
       * 股数按成本能撑住的量收回，股价再怎么涨成本也不该
       * 低于眼下市值的五十分之一。 */
      if (comp && comp.priceC > 0) {
        qty = Math.min(qty, Math.floor(+h.costC / (comp.priceC * 0.02)));
        if (!(qty > 0)) return;
      }
      out[acct] = qty;
      out.total += qty;
    });
  } catch (e) {}
  return out;
}
/* 基本面强弱：营收增速与利润率越好，大宗卖家与对方股东
 * 要价越高。-1 弱、+1 强。 */
function _tkQuality(comp) {
  return _tkClamp((_tkNum(comp.growthPct, -50, 80, 8) - 8) / 16
    + (_tkNum(comp.marginPct, -30, 60, 10) - 10) / 30, -1, 1);
}
function _tkBlockPremiumPct(comp) {
  return _tkRound(_tkClamp(9 + _tkQuality(comp) * 4, 5, 15), 1);
}
/* 对方股东心里价位：溢价给到这个数才全额接受。 */
function _tkOfferRequiredPremiumPct(comp) {
  return _tkRound(_tkClamp(20 + _tkQuality(comp) * 8, 12, 30), 1);
}
function _tkPremiumPriceC(comp, premiumPct) {
  return Math.max(1, Math.round(comp.priceC * (1 + premiumPct / 100)));
}
function _tkFee(amount) {
  return Math.max(0, Math.round(amount * _tkParams.feeRate));
}
function _tkStakePct(qty, totalShares) {
  if (!(totalShares > 0)) return 0;
  return _tkRound(qty / totalShares * 100, 4);
}
function _tkReached(qty, totalShares, pct) {
  return totalShares > 0 && qty >= Math.ceil(totalShares * pct / 100);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _tkHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.takeover336
      && typeof GAME.state.cross.takeover336 === 'object'
      && !Array.isArray(GAME.state.cross.takeover336));
  } catch (e) { return false; }
}
function _tkBlank(today) {
  return { v: 1, engagedDay: today, companies: {},
    stats: { blockSpent: 0, offerSpent: 0, offers: 0 }, log: [] };
}
function _tkCleanCompany(raw, comp, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  /* 股数上限按这家公司总股本推导：银行总股本近百亿股，
   * 要约走到 75% 就是七十多亿股，不能被死上限截断丢股。 */
  var totalShares = comp ? _tkTotalShares(comp) : 0;
  var qtyCap = totalShares > 0 ? totalShares : _tkParams.qtyCap;
  var qty = Math.round(_tkNum(raw.blockQty, 0, qtyCap, 0));
  var cost = Math.round(_tkNum(raw.blockCost, 0, _tkParams.costCap, 0));
  /* 有股却没花过一分成本是坏账：股数收回，不白捡持股比例。 */
  if (qty > 0 && cost <= 0) qty = 0;
  /* 成本与股数市值量级对不上（一元成本拿下大半家公司）也是
   * 坏账：股数按成本能撑住的量收回——股价再怎么涨，成本
   * 也不该低于眼下市值的五十分之一，白拿的控股不认。 */
  if (qty > 0 && comp && comp.priceC > 0) {
    var supported = Math.floor(cost * 100 / (comp.priceC * 0.02));
    if (qty > supported) qty = Math.max(0, supported);
  }
  if (qty > 0 && totalShares > 0) {
    var capQty = Math.floor(totalShares * _tkParams.stakeCapPct / 100);
    if (capQty > 0 && qty > capQty) {
      cost = Math.round(cost * capQty / qty); /* 成本同比例收回，不凭空放大浮盈 */
      qty = capQty;
    }
  }
  var disclosed = {};
  var srcDisc = (raw.disclosed && typeof raw.disclosed === 'object' && !Array.isArray(raw.disclosed))
    ? raw.disclosed : {};
  _tkParams.thresholds.forEach(function (pct) {
    var d = Math.round(_tkNum(srcDisc[String(pct)], 0, 100000, 0));
    if (d > 0) disclosed[String(pct)] = Math.min(today, d);
  });
  var lastOffer = null;
  var lo = raw.lastOffer;
  if (lo && typeof lo === 'object' && !Array.isArray(lo)) {
    var loQty = Math.round(_tkNum(lo.acceptedQty, 0, qtyCap, 0));
    var loTotal = Math.round(_tkNum(lo.total, 0, _tkParams.costCap, 0));
    var loDay = Math.round(_tkNum(lo.day, 0, 100000, 0));
    if (loQty > 0 && loTotal > 0 && loDay > 0) {
      lastOffer = {
        day: Math.min(today, loDay),
        targetPct: _tkRound(_tkNum(lo.targetPct, 0, _tkParams.stakeCapPct, 0), 2),
        premiumPct: _tkRound(_tkNum(lo.premiumPct, 0, _tkParams.offerMaxPremiumPct, 0), 1),
        acceptedQty: loQty, total: loTotal,
        stakeAfterPct: _tkRound(_tkNum(lo.stakeAfterPct, 0, _tkParams.stakeCapPct, 0), 4),
      };
    }
  }
  var out = {
    blockQty: qty, blockCost: qty > 0 ? cost : 0, disclosed: disclosed,
    lastBlockDay: Math.min(today, Math.round(_tkNum(raw.lastBlockDay, 0, 100000, 0))),
    lastOfferDay: Math.min(today, Math.round(_tkNum(raw.lastOfferDay, 0, 100000, 0))),
    offerCount: Math.round(_tkNum(raw.offerCount, 0, 1000, 0)),
    controlledDay: Math.min(today, Math.round(_tkNum(raw.controlledDay, 0, 100000, 0))),
    lastOffer: lastOffer,
  };
  if (!(qty > 0) && !Object.keys(disclosed).length && !lastOffer && !out.offerCount) return null;
  return out;
}
function _tkClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _tkDay();
  st.v = 1;
  st.engagedDay = Math.min(today, Math.round(_tkNum(st.engagedDay, 0, 100000, 0)));
  var comps = _tkCompanies();
  var bySym = {};
  comps.forEach(function (c) { bySym[c.sym] = c; });
  var src = (st.companies && typeof st.companies === 'object' && !Array.isArray(st.companies))
    ? st.companies : {};
  var companies = {};
  Object.keys(src).forEach(function (sym) {
    if (_tkBadId(sym)) return;
    var comp = Object.prototype.hasOwnProperty.call(bySym, sym) ? bySym[sym] : null;
    /* 同业名单在场时只认二十八家；不在场时按代码形状认，不误删。 */
    if (comps.length ? !comp : !/^\d{6}\.(SH|SZ)$/.test(sym)) return;
    var row = _tkCleanCompany(src[sym], comp, today);
    if (row) companies[sym] = row;
  });
  st.companies = companies;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    blockSpent: Math.round(_tkNum(stats.blockSpent, 0, _tkParams.costCap, 0)),
    offerSpent: Math.round(_tkNum(stats.offerSpent, 0, _tkParams.costCap, 0)),
    offers: Math.round(_tkNum(stats.offers, 0, 1000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _tkParams.logCap).map(function (x) {
      return { day: Math.round(_tkNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  Object.keys(st).forEach(function (k) {
    if (['v', 'engagedDay', 'companies', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _tkPeek() {
  if (!_tkHasState()) return null;
  try { return _tkClean(GAME.state.cross.takeover336); } catch (e) { return null; }
}
function _tkEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_tkHasState()) GAME.state.cross.takeover336 = _tkBlank(_tkDay());
  return _tkClean(GAME.state.cross.takeover336);
}
/* 读档后以存档为准、强制覆盖：传存档里的 takeover336，旧档
 * 传 undefined 删掉残留；上一局卡上的话与选的公司一并清掉。 */
function takeoverRestore(saved) {
  if (arguments.length === 0) return _tkPeek();
  _tkMsg = '';
  _tkAnchorShares = null;
  _tkUiSym = null; _tkUiPoints = 1; _tkUiTarget = 51; _tkUiPremium = 25;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.takeover336 = _tkClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.takeover336;
  }
  return _tkPeek();
}
function _tkLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _tkParams.logCap) st.log.length = _tkParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('资本市场', '举牌收购', text, '经营'); } catch (e) {}
}
function _tkRow(st, sym) {
  if (!st || !st.companies) return null;
  return st.companies[sym] || null;
}

/* ---------- 一家公司的持股全貌（只读，不落键） ---------- */
function _tkSynergy(comp, stakePct, controlled) {
  if (!controlled) return null;
  var rel = _tkNum(_tkRelatedness[comp.sectorId], 0, 1, 0.3);
  var revYuan = _tkNum(comp.revYi, 0, 100000, 0) * 100000000;
  var rawAnnual = Math.round(revYuan * _tkParams.synergyRawRate * rel * stakePct / 100);
  var capAnnual = Math.round(revYuan * _tkParams.synergyCapRevRate);
  var estAnnual = Math.min(rawAnnual, capAnnual);
  return {
    estAnnual: estAnnual, rawAnnual: rawAnnual, capAnnual: capAnnual,
    capped: rawAnnual > capAnnual, relatedness: rel, appliedToLedger: false,
    txt: '控股后每年约多挣 ' + _tkMoneyShort(estAnnual)
      + '（至多按对方年营收的 0.3% 算），钱还没落袋、还没进集团账，'
      + '不会直接给集团加钱。',
  };
}
function _tkCompanyView(comp, st, today) {
  var totalShares = _tkTotalShares(comp);
  var sector = _tkSectorQty(comp.sym, comp);
  var row = _tkRow(st, comp.sym);
  var blockQty = row ? row.blockQty : 0;
  var blockCost = row ? row.blockCost : 0;
  var totalQty = sector.total + blockQty;
  /* 总持股（含同业投资账）摆出来至多 75%：大宗与要约那截
   * 清洗时已钳在 75% 以内，同业账小额买入顶过头的部分不
   * 把持股比例摆过上限。 */
  var stakePct = Math.min(_tkParams.stakeCapPct, _tkStakePct(totalQty, totalShares));
  var controlled = totalShares > 0 && totalQty > totalShares * _tkParams.controlPct / 100;
  var premiumPct = _tkBlockPremiumPct(comp);
  var premiumPriceC = _tkPremiumPriceC(comp, premiumPct);
  var ladder = _tkParams.thresholds.map(function (pct) {
    var reached = _tkReached(totalQty, totalShares, pct);
    var needQty = reached ? 0
      : Math.max(0, Math.ceil(totalShares * pct / 100) - totalQty);
    var estAmount = Math.round(needQty * premiumPriceC / 100);
    return {
      pct: pct, reached: reached,
      disclosedDay: row && row.disclosed[String(pct)] ? row.disclosed[String(pct)] : null,
      disclosedTxt: row && row.disclosed[String(pct)] ? _tkDate(row.disclosed[String(pct)]) : null,
      needQty: needQty,
      estCost: reached ? 0 : estAmount + _tkFee(estAmount),
      label: pct === 5 ? '首次举牌披露'
        : pct === 30 ? '可发要约收购' : '每增 5% 再披露',
    };
  });
  var next = null;
  ladder.forEach(function (l) { if (!next && !l.reached) next = l; });
  var blockValue = Math.round(blockQty * comp.priceC / 100);
  return {
    sym: comp.sym, name: comp.name, kind: comp.kind,
    sectorId: comp.sectorId, sectorName: comp.sectorName,
    priceC: comp.priceC, changePct: comp.changePct, capYi: comp.capYi,
    revYi: comp.revYi, growthPct: comp.growthPct, marginPct: comp.marginPct,
    totalShares: totalShares,
    sectorQty: sector.total, sectorCorpQty: sector.corp, sectorFounderQty: sector.founder,
    blockQty: blockQty, blockCost: blockCost, blockValue: blockValue,
    blockFloatPnl: blockQty > 0 ? blockValue - blockCost : 0,
    totalQty: totalQty, stakePct: stakePct,
    ladder: ladder, nextThreshold: next,
    disclosedPcts: ladder.filter(function (l) { return l.disclosedDay; })
      .map(function (l) { return l.pct; }),
    blockPremiumPct: premiumPct,
    offerRequiredPremiumPct: _tkOfferRequiredPremiumPct(comp),
    canOffer: _tkReached(totalQty, totalShares, _tkParams.offerTriggerPct)
      && totalShares > 0
      && totalQty * 100 < totalShares * _tkParams.stakeCapPct,
    controlled: controlled,
    controlledDay: row && row.controlledDay ? row.controlledDay : null,
    synergy: _tkSynergy(comp, stakePct, controlled),
    lastBlockDay: row ? row.lastBlockDay : 0,
    blockCooldownUntilDay: row && row.lastBlockDay
      ? row.lastBlockDay + _tkParams.blockCooldownDays : 0,
    blockCooldown: !!(row && row.lastBlockDay
      && today - row.lastBlockDay < _tkParams.blockCooldownDays),
    lastOfferDay: row ? row.lastOfferDay : 0,
    offerCooldownUntilDay: row && row.lastOfferDay
      ? row.lastOfferDay + _tkParams.offerCooldownDays : 0,
    offerCooldown: !!(row && row.lastOfferDay
      && today - row.lastOfferDay < _tkParams.offerCooldownDays),
    offerCount: row ? row.offerCount : 0,
    lastOffer: row ? row.lastOffer : null,
  };
}
function takeoverView(day) {
  var today = (day == null) ? _tkDay()
    : Math.round(_tkNum(day, 1, 100000, _tkDay()));
  var st = _tkPeek();
  var rows = _tkCompanies(today).map(function (c) {
    return _tkCompanyView(c, st, today);
  });
  var held = rows.filter(function (r) { return r.totalQty > 0; });
  var controlledRows = rows.filter(function (r) { return r.controlled; });
  var maxRow = null;
  rows.forEach(function (r) { if (!maxRow || r.stakePct > maxRow.stakePct) maxRow = r; });
  return {
    today: today, dateTxt: _tkDate(today), engaged: !!st, cash: _tkCash(),
    rows: rows, holdings: held, holdingsCount: held.length,
    blockHoldingsCount: rows.filter(function (r) { return r.blockQty > 0; }).length,
    controlled: controlledRows, controlledCount: controlledRows.length,
    maxStakePct: maxRow ? maxRow.stakePct : 0,
    maxStakeName: maxRow && maxRow.stakePct > 0 ? maxRow.name : null,
    blockValue: rows.reduce(function (s, r) { return s + r.blockValue; }, 0),
    blockCost: rows.reduce(function (s, r) { return s + r.blockCost; }, 0),
    floatPnl: rows.reduce(function (s, r) { return s + r.blockFloatPnl; }, 0),
    synergyAnnualEst: controlledRows.reduce(function (s, r) {
      return s + (r.synergy ? r.synergy.estAnnual : 0);
    }, 0),
    stats: st ? st.stats : { blockSpent: 0, offerSpent: 0, offers: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
/* 资产负债只读汇总接线口：只报大宗与要约那截市值，与同业
 * 投资汇总相加不重复；浮盈与协同预估只作附注，不进现金。 */
function takeoverSummary() {
  var v = takeoverView();
  return {
    holdingsCount: v.blockHoldingsCount, controlledCount: v.controlledCount,
    blockValue: v.blockValue, blockCost: v.blockCost, floatPnl: v.floatPnl,
    maxStakePct: v.maxStakePct, maxStakeName: v.maxStakeName,
    synergyAnnualEst: v.synergyAnnualEst, synergyAppliedToLedger: false,
  };
}
function takeoverKpis() {
  var v = takeoverView();
  return [
    ['最高持股', v.maxStakeName
      ? v.maxStakeName + ' ' + _tkRound(v.maxStakePct, 2) + '%' : '还没有举牌',
      v.maxStakeName ? '5% 首次披露，30% 可发要约' : '大宗增持一笔 0.1–5 个百分点'],
    ['大宗与要约持股', v.blockHoldingsCount
      ? v.blockHoldingsCount + ' 家 · 市值 ' + _tkMoneyShort(v.blockValue) : '还没有',
      v.blockHoldingsCount ? '成本 ' + _tkMoneyShort(v.blockCost) : '真扣集团现金买入'],
    ['浮动盈亏', (v.floatPnl > 0 ? '+' : '') + _tkMoneyShort(v.floatPnl),
      '只是账面，股价涨不给集团加现金'],
    ['控股公司', v.controlledCount ? v.controlledCount + ' 家' : '还没有控股',
      v.controlledCount
        ? '协同预估每年 ' + _tkMoneyShort(v.synergyAnnualEst) + '，还没进账'
        : '过半控股，协同只摆预估'],
  ];
}

/* ---------- 付钱与大事门：集团现金一处真扣 ---------- */
function _tkSpend(amount, why, refId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money
      && typeof GAME.mut.money.spend === 'function'
      && GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'takeover336', id: String(refId || '') }, memo: why }));
  } catch (e) { return false; }
}
function _tkGate(amount, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', amount, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: amount,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: amount,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 '
      + _tkMoneyShort(amount) + '，没确认之前一分钱不动。',
  };
}
function _tkGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _tkGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
/* 成交后把新跨过的披露档记下来（早该披露没披露的也补记），
 * 过半控股记下日子。返回这次新披露的档位。 */
function _tkRecordCrossings(row, viewAfterQty, totalShares, today) {
  var crossed = [];
  _tkParams.thresholds.forEach(function (pct) {
    if (_tkReached(viewAfterQty, totalShares, pct) && !row.disclosed[String(pct)]) {
      row.disclosed[String(pct)] = today;
      crossed.push(pct);
    }
  });
  if (totalShares > 0 && viewAfterQty > totalShares * _tkParams.controlPct / 100
    && !row.controlledDay) {
    row.controlledDay = today;
  }
  return crossed;
}
function _tkCrossedTxt(crossed) {
  if (!crossed.length) return '';
  return '这次跨过 ' + crossed.map(function (p) { return p + '%'; }).join('、')
    + ' 披露档，已按规矩披露举牌。';
}

/* ---------- 大宗增持：先算清溢价与披露档，再亲手增持 ---------- */
function takeoverQuoteBlock(sym, points, opts) {
  opts = _tkOpts(opts);
  if (sym && typeof sym === 'object') {
    opts = sym; points = opts.points; sym = opts.sym;
  }
  var comp = _tkComp(sym);
  if (!comp) return { ok: false, reason: 'none', msg: '没找着这家同业公司，先看同业榜再定，一分没动。' };
  /* 先校验原始输入再取整：5.04 个百分点不能四舍五入成 5
   * 绕过一笔上限，0.05 也不能进位成 0.1 绕过下限。 */
  if (!isFinite(+points) || +points < _tkParams.blockMinPoints
    || +points > _tkParams.blockMaxPoints) {
    return { ok: false, reason: 'points',
      msg: '大宗增持一笔 ' + _tkParams.blockMinPoints + '–' + _tkParams.blockMaxPoints
        + ' 个百分点，定准了再增持，一分没动。' };
  }
  var pts = _tkRound(+points, 1);
  var today = _tkDay();
  var st = _tkPeek();
  var v = _tkCompanyView(comp, st, today);
  /* 股数向上取整手：增持 5 个百分点就真够着 5% 披露档，
   不差几十股卡在档下面。 */
  var qty = Math.ceil(v.totalShares * pts / 100 / 100) * 100;
  /* 这一笔会越过 30% 时只增持到 30% 为止（股数向上取整手，
   * 正好够着要约门槛），多出的百分点不买、也不多扣钱。 */
  var capQty30 = Math.ceil(v.totalShares * _tkParams.blockStakeCapPct / 100);
  var trimmedTo30 = false;
  if (v.totalQty < capQty30 && v.totalQty + qty > capQty30) {
    qty = Math.ceil((capQty30 - v.totalQty) / 100) * 100;
    trimmedTo30 = true;
  }
  var premiumPriceC = _tkPremiumPriceC(comp, v.blockPremiumPct);
  var amount = Math.round(qty * premiumPriceC / 100);
  var fee = _tkFee(amount);
  var total = amount + fee;
  var stakeAfterPct = _tkStakePct(v.totalQty + qty, v.totalShares);
  var crossed = _tkParams.thresholds.filter(function (pct) {
    return !_tkReached(v.totalQty, v.totalShares, pct)
      && _tkReached(v.totalQty + qty, v.totalShares, pct);
  });
  var can = true, reason = '', why = '';
  if (!(qty > 0)) {
    can = false; reason = 'qty'; why = '这一笔股数太少，大宗增持至少增持 0.1 个百分点。';
  } else if (v.blockCooldown) {
    can = false; reason = 'cooldown';
    why = comp.name + '上次增持还在披露期，' + _tkDate(v.blockCooldownUntilDay)
      + '起才能再大宗增持。';
  } else if (_tkReached(v.totalQty, v.totalShares, _tkParams.blockStakeCapPct)) {
    can = false; reason = 'cap';
    why = '大宗增持最多走到 ' + _tkParams.blockStakeCapPct + '%，眼下已持有 '
      + _tkRound(v.stakePct, 2) + '%，已经到 30%，再往前请发要约收购。';
  }
  var cash = _tkCash();
  if (can && cash != null && cash < total) {
    can = false; reason = 'cash';
    why = '集团账上现金只有 ' + _tkMoneyShort(cash) + '，大宗增持' + comp.name
      + ' ' + pts + ' 个百分点连费用要 ' + _tkMoneyShort(total)
      + '，先把现金腾出来再增持。';
  }
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    dateTxt: _tkDate(today), sym: comp.sym, name: comp.name,
    sectorName: comp.sectorName, points: pts, qty: qty,
    totalShares: v.totalShares, priceC: comp.priceC,
    premiumPct: v.blockPremiumPct, premiumPriceC: premiumPriceC,
    amount: amount, fee: fee, total: total, cash: cash,
    stakeBeforePct: v.stakePct, stakeAfterPct: stakeAfterPct,
    crossedThresholds: crossed, nextThreshold: v.nextThreshold,
    trimmedTo30: trimmedTo30,
    cooldownUntilDay: v.blockCooldownUntilDay,
  };
}
/* 老板亲手大宗增持：全过了才真扣集团现金、才落键。 */
function takeoverBlockBuy(sym, points, opts) {
  opts = _tkOpts(opts);
  if (sym && typeof sym === 'object') {
    opts = sym; points = opts.points; sym = opts.sym;
  }
  var q = takeoverQuoteBlock(sym, points, opts);
  if (!q.ok) return q;
  var what = '大宗增持' + q.name;
  if (!q.can) return { ok: false, reason: q.reason, cost: q.total, quote: q, msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.total, msg: what + '眼下办不了，钱一分没动。' };
  }
  var blocked = _tkGate(q.total, opts, what);
  if (blocked) { blocked.quote = q; return blocked; }
  var why = '大宗增持同业股：' + q.name + ' ' + q.qty.toLocaleString('zh-CN')
    + ' 股，溢价 ' + q.premiumPct + '%，连费用 ' + _tkMoney(q.total);
  if (!_tkSpend(q.total, why, q.sym)) {
    _tkGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.total, quote: q,
      msg: what + '没办成，钱一分没动，稍后再增持。' };
  }
  _tkGateCommit(opts);
  var st = _tkEnsure();
  var row = _tkRow(st, q.sym) || (st.companies[q.sym] = {
    blockQty: 0, blockCost: 0, disclosed: {}, lastBlockDay: 0,
    lastOfferDay: 0, offerCount: 0, controlledDay: 0, lastOffer: null,
  });
  row.blockQty += q.qty;
  row.blockCost += q.total; /* 成本含溢价与费用 */
  row.lastBlockDay = q.today;
  st.stats.blockSpent += q.total;
  var comp = _tkComp(q.sym);
  var vAfter = _tkCompanyView(comp, st, q.today);
  var crossed = _tkRecordCrossings(row, vAfter.totalQty, vAfter.totalShares, q.today);
  var text = '集团大宗增持' + q.name + '（' + q.sectorName + '）'
    + q.qty.toLocaleString('zh-CN') + ' 股：参考价每股 '
    + _tkPriceC(q.priceC) + '，溢价 ' + q.premiumPct + '% 按每股 '
    + _tkPriceC(q.premiumPriceC) + ' 成交，连费用共扣集团现金 '
    + _tkMoney(q.total) + '（' + _tkMoneyShort(q.total) + '）。持股从 '
    + _tkRound(q.stakeBeforePct, 2) + '% 走到 ' + _tkRound(vAfter.stakePct, 2) + '%。'
    + _tkCrossedTxt(crossed)
    + (vAfter.nextThreshold
      ? '下一档 ' + vAfter.nextThreshold.pct + '%（' + vAfter.nextThreshold.label
        + '）还差 ' + vAfter.nextThreshold.needQty.toLocaleString('zh-CN')
        + ' 股、约 ' + _tkMoneyShort(vAfter.nextThreshold.estCost) + '。'
      : '披露阶梯已走完，接下来可以发要约收购。')
    + _tkDate(q.today + _tkParams.blockCooldownDays) + '起可再大宗增持这家。'
    + '股价涨了只是浮动盈亏好看，不会给集团加现金。';
  _tkLog(st, q.today, text);
  _tkMsg = '✔ ' + text;
  return { ok: true, sym: q.sym, name: q.name, qty: q.qty, points: q.points,
    premiumPct: q.premiumPct, amount: q.amount, fee: q.fee, total: q.total,
    stakeBeforePct: q.stakeBeforePct, stakeAfterPct: vAfter.stakePct,
    crossedThresholds: crossed, quote: q, msg: '✔ ' + text };
}

/* ---------- 要约收购：30% 起发，溢价定接受多少 ---------- */
function takeoverQuoteOffer(sym, targetPct, premiumPct, opts) {
  opts = _tkOpts(opts);
  if (sym && typeof sym === 'object') {
    opts = sym; targetPct = opts.targetPct; premiumPct = opts.premiumPct; sym = opts.sym;
  }
  var comp = _tkComp(sym);
  if (!comp) return { ok: false, reason: 'none', msg: '没找着这家同业公司，先看同业榜再定，一分没动。' };
  /* 先校验原始输入再取整，界外目标/溢价不靠四舍五入进门 */
  if (targetPct != null && (!isFinite(+targetPct)
    || +targetPct <= _tkParams.offerTriggerPct || +targetPct > _tkParams.stakeCapPct)) {
    return { ok: false, reason: 'target',
      msg: '要约目标持股得在 ' + _tkParams.offerTriggerPct + '% 以上、'
        + _tkParams.stakeCapPct + '% 以内（过半就是控股），定准了再发，一分没动。' };
  }
  var target = targetPct == null ? 51 : _tkRound(+targetPct, 1);
  if (premiumPct != null && (!isFinite(+premiumPct)
    || +premiumPct < _tkParams.offerMinPremiumPct
    || +premiumPct > _tkParams.offerMaxPremiumPct)) {
    return { ok: false, reason: 'premium',
      msg: '要约溢价 ' + _tkParams.offerMinPremiumPct + '%–'
        + _tkParams.offerMaxPremiumPct + '%，溢价摆明了再发，一分没动。' };
  }
  var premium = premiumPct == null ? 25 : _tkRound(+premiumPct, 1);
  var today = _tkDay();
  var st = _tkPeek();
  var v = _tkCompanyView(comp, st, today);
  var required = v.offerRequiredPremiumPct;
  var desiredQty = Math.max(0,
    Math.ceil((v.totalShares * target / 100 - v.totalQty) / 100) * 100);
  var ratio = premium >= required ? 1 : Math.pow(premium / required, 2);
  var acceptedQty = premium >= required ? desiredQty
    : Math.floor(desiredQty * ratio / 100) * 100;
  var premiumPriceC = _tkPremiumPriceC(comp, premium);
  var amount = Math.round(acceptedQty * premiumPriceC / 100);
  var fee = _tkFee(amount);
  var total = amount + fee;
  var stakeAfterPct = _tkStakePct(v.totalQty + acceptedQty, v.totalShares);
  var can = true, reason = '', why = '';
  /* 30% 门用股数精确判：差一百股到 30% 时显示会四舍五入
   * 成 30%，但还没到门槛，不能发要约。 */
  if (!_tkReached(v.totalQty, v.totalShares, _tkParams.offerTriggerPct)) {
    can = false; reason = 'trigger';
    why = '持股到 ' + _tkParams.offerTriggerPct + '% 才能发要约收购，眼下持有'
      + comp.name + ' ' + _tkRound(v.stakePct, 2) + '%，先大宗增持举牌走到 30%。';
  } else if (!(desiredQty > 0)) {
    can = false; reason = 'target';
    why = '眼下已持有' + comp.name + ' ' + _tkRound(v.stakePct, 2)
      + '%，要约目标 ' + target + '% 还没眼下高，目标定高些再发。';
  } else if (v.offerCooldown) {
    can = false; reason = 'cooldown';
    why = comp.name + '上次要约还没满六十天，' + _tkDate(v.offerCooldownUntilDay)
      + '起才能再发要约。';
  } else if (!(acceptedQty > 0)) {
    can = false; reason = 'accept';
    why = '溢价 ' + premium + '% 太低，对方股东心里价位约溢价 ' + required
      + '%，没人愿意接受；把溢价抬高再发。';
  }
  var cash = _tkCash();
  if (can && cash != null && cash < total) {
    can = false; reason = 'cash';
    why = '集团账上现金只有 ' + _tkMoneyShort(cash) + '，这笔要约预计接受 '
      + acceptedQty.toLocaleString('zh-CN') + ' 股、连费用要 ' + _tkMoneyShort(total)
      + '，先把现金腾出来再发。';
  }
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    dateTxt: _tkDate(today), sym: comp.sym, name: comp.name,
    sectorName: comp.sectorName, targetPct: target, premiumPct: premium,
    requiredPremiumPct: required, priceC: comp.priceC,
    premiumPriceC: premiumPriceC, desiredQty: desiredQty,
    acceptedQty: acceptedQty,
    acceptancePct: desiredQty > 0 ? _tkRound(acceptedQty / desiredQty * 100, 1) : 0,
    fullAccept: acceptedQty >= desiredQty && desiredQty > 0,
    amount: amount, fee: fee, total: total, cash: cash,
    stakeBeforePct: v.stakePct, stakeAfterPct: stakeAfterPct,
    controlAfter: stakeAfterPct > _tkParams.controlPct,
    cooldownUntilDay: v.offerCooldownUntilDay,
  };
}
/* 老板亲手发要约：接受多少按对方基本面定死，只为接受的股
 * 付钱，真扣集团现金；没人接受就不发、一分不动。 */
function takeoverOffer(sym, targetPct, premiumPct, opts) {
  opts = _tkOpts(opts);
  if (sym && typeof sym === 'object') {
    opts = sym; targetPct = opts.targetPct; premiumPct = opts.premiumPct; sym = opts.sym;
  }
  var q = takeoverQuoteOffer(sym, targetPct, premiumPct, opts);
  if (!q.ok) return q;
  var what = '要约收购' + q.name;
  if (!q.can) return { ok: false, reason: q.reason, cost: q.total, quote: q, msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.total, msg: what + '眼下办不了，钱一分没动。' };
  }
  var blocked = _tkGate(q.total, opts, what);
  if (blocked) { blocked.quote = q; return blocked; }
  var why = '要约收购同业股：' + q.name + ' 接受 '
    + q.acceptedQty.toLocaleString('zh-CN') + ' 股，溢价 ' + q.premiumPct
    + '%，连费用 ' + _tkMoney(q.total);
  if (!_tkSpend(q.total, why, q.sym)) {
    _tkGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.total, quote: q,
      msg: what + '没办成，钱一分没动，稍后再发。' };
  }
  _tkGateCommit(opts);
  var st = _tkEnsure();
  var row = _tkRow(st, q.sym) || (st.companies[q.sym] = {
    blockQty: 0, blockCost: 0, disclosed: {}, lastBlockDay: 0,
    lastOfferDay: 0, offerCount: 0, controlledDay: 0, lastOffer: null,
  });
  row.blockQty += q.acceptedQty;
  row.blockCost += q.total;
  row.lastOfferDay = q.today;
  row.offerCount++;
  st.stats.offerSpent += q.total;
  st.stats.offers++;
  var comp = _tkComp(q.sym);
  var vAfter = _tkCompanyView(comp, st, q.today);
  var crossed = _tkRecordCrossings(row, vAfter.totalQty, vAfter.totalShares, q.today);
  row.lastOffer = {
    day: q.today, targetPct: q.targetPct, premiumPct: q.premiumPct,
    acceptedQty: q.acceptedQty, total: q.total,
    stakeAfterPct: vAfter.stakePct,
  };
  var text = '集团向' + q.name + '（' + q.sectorName + '）股东发要约收购：目标持股 '
    + q.targetPct + '%，溢价 ' + q.premiumPct + '%（参考价每股 '
    + _tkPriceC(q.priceC) + '、要约价每股 ' + _tkPriceC(q.premiumPriceC)
    + '；这家营收增速 ' + _tkRound(comp.growthPct, 1) + '%、利润率 '
    + _tkRound(comp.marginPct, 1) + '%，对方股东心里价位约溢价 '
    + q.requiredPremiumPct + '%）。'
    + (q.fullAccept
      ? '股东全额接受 ' + q.acceptedQty.toLocaleString('zh-CN') + ' 股'
      : '股东只接受了 ' + q.acceptedQty.toLocaleString('zh-CN') + ' 股（想买 '
        + q.desiredQty.toLocaleString('zh-CN') + ' 股，接受约 ' + q.acceptancePct + '%）')
    + '，连费用共扣集团现金 ' + _tkMoney(q.total) + '（' + _tkMoneyShort(q.total)
    + '），没接受的那截一分没花。持股从 ' + _tkRound(q.stakeBeforePct, 2)
    + '% 走到 ' + _tkRound(vAfter.stakePct, 2) + '%'
    + (vAfter.controlled ? '，已经过半控股。' : '，还没过半。')
    + _tkCrossedTxt(crossed)
    + (vAfter.synergy ? vAfter.synergy.txt : '')
    + _tkDate(q.today + _tkParams.offerCooldownDays) + '起可再对这家发要约。'
    + '股价涨了只是浮动盈亏好看，不会给集团加现金。';
  _tkLog(st, q.today, text);
  _tkMsg = '✔ ' + text;
  return { ok: true, sym: q.sym, name: q.name, targetPct: q.targetPct,
    premiumPct: q.premiumPct, requiredPremiumPct: q.requiredPremiumPct,
    desiredQty: q.desiredQty, acceptedQty: q.acceptedQty,
    acceptancePct: q.acceptancePct, fullAccept: q.fullAccept,
    amount: q.amount, fee: q.fee, total: q.total,
    stakeBeforePct: q.stakeBeforePct, stakeAfterPct: vAfter.stakePct,
    controlled: vAfter.controlled, synergy: vAfter.synergy,
    crossedThresholds: crossed, quote: q, msg: '✔ ' + text };
}

/* ---------- 界面卡 ---------- */
function _tkBtnStyle(hot) {
  return 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);'
    + (hot ? 'border:2px solid var(--acc,#2e7d5b);font-weight:800;' : '');
}
function _tkInputStyle() {
  return 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);width:120px;box-sizing:border-box;';
}
function _tkLadderHTML(r) {
  return r.ladder.map(function (l) {
    var state = l.disclosedDay
      ? '✓ 已披露（' + _tkEsc(l.disclosedTxt) + '）'
      : l.reached ? '▲ 已到档、待披露'
      : '还差 ' + l.needQty.toLocaleString('zh-CN') + ' 股 · 约 ' + _tkMoneyShort(l.estCost);
    return '<div style="display:flex;gap:10px;flex-wrap:wrap;padding:4px 0;'
      + 'border-bottom:1px solid var(--line,rgba(128,128,128,.2));font-size:12px;font-weight:700">'
      + '<span style="min-width:52px;font-weight:800">' + l.pct + '%</span>'
      + '<span style="min-width:110px">' + _tkEsc(l.label) + '</span>'
      + '<span style="color:var(--mut)">' + state + '</span></div>';
  }).join('');
}
function _tkBlockPreviewHTML(q) {
  if (!q || !q.ok) return _tkEsc(q ? q.msg : '');
  return '大宗增持<b>' + _tkEsc(q.name) + '</b> ' + q.points + ' 个百分点（'
    + q.qty.toLocaleString('zh-CN') + ' 股）：参考价每股 ' + _tkPriceC(q.priceC)
    + '，大宗溢价 ' + q.premiumPct + '% 按每股 ' + _tkPriceC(q.premiumPriceC)
    + '，连费用共扣集团现金 ' + _tkMoney(q.total) + '（' + _tkMoneyShort(q.total)
    + '）。持股从 ' + _tkRound(q.stakeBeforePct, 2) + '% 走到 '
    + _tkRound(q.stakeAfterPct, 2) + '%'
    + (q.crossedThresholds.length
      ? '，跨过 ' + q.crossedThresholds.map(function (p) { return p + '%'; }).join('、')
        + ' 披露档，要按规矩披露举牌'
      : '')
    + (q.trimmedTo30 ? '，这一笔只增持到 30% 为止，多出的百分点不买' : '')
    + '。增持后冷却三天披露，' + _tkDate(q.today + _tkParams.blockCooldownDays)
    + '起可再增持这家；大宗最多走到 30%，之后走要约。'
    + (q.can ? '' : '<b>' + _tkEsc(q.why) + '</b>');
}
function _tkOfferPreviewHTML(q) {
  if (!q || !q.ok) return _tkEsc(q ? q.msg : '');
  return '向<b>' + _tkEsc(q.name) + '</b>股东发要约：目标持股 ' + q.targetPct
    + '%，溢价 ' + q.premiumPct + '%（要约价每股 ' + _tkPriceC(q.premiumPriceC)
    + '；对方股东心里价位约溢价 ' + q.requiredPremiumPct + '%）。预计接受 '
    + q.acceptedQty.toLocaleString('zh-CN') + ' 股（想买 '
    + q.desiredQty.toLocaleString('zh-CN') + ' 股，接受约 ' + q.acceptancePct
    + '%），连费用共扣集团现金 ' + _tkMoney(q.total) + '（' + _tkMoneyShort(q.total)
    + '），没接受的那截不花钱。持股从 ' + _tkRound(q.stakeBeforePct, 2)
    + '% 走到 ' + _tkRound(q.stakeAfterPct, 2) + '%'
    + (q.controlAfter ? '，过半控股' : '，还没过半')
    + '。同一家两次要约间隔六十天。'
    + (q.can ? '' : '<b>' + _tkEsc(q.why) + '</b>');
}
function takeoverCardHTML() {
  var v = takeoverView();
  var msg = _tkMsg;
  _tkMsg = '';
  if (!v.rows.length) {
    return '<div class="miniCard glass" id="takeoverCard" style="margin-bottom:12px">'
      + '<h4>举牌收购</h4><div style="font-size:12px;color:var(--mut);font-weight:700">'
      + '同业公司名单眼下暂缺，先看七行业指数。</div></div>';
  }
  var sel = null;
  v.rows.forEach(function (r) { if (r.sym === _tkUiSym) sel = r; });
  if (!sel) { sel = v.rows[0]; _tkUiSym = sel.sym; }
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">'
      + label + '</div><div style="font-size:17px;font-weight:800">' + _tkEsc(val)
      + '</div><div style="font-size:11px;color:var(--mut);font-weight:700">'
      + _tkEsc(sub) + '</div></div>';
  };
  var kpis = takeoverKpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var options = v.rows.map(function (r) {
    return '<option value="' + _tkEsc(r.sym) + '"'
      + (r.sym === sel.sym ? ' selected' : '') + '>'
      + _tkEsc(r.name) + '（' + _tkEsc(r.sectorName) + '）持股 '
      + _tkRound(r.stakePct, 2) + '% · 市值 ' + r.capYi.toLocaleString('zh-CN') + ' 亿</option>';
  }).join('');
  var holdingRows = v.holdings.length ? v.holdings.map(function (r) {
    var pnlColor = r.blockFloatPnl > 0 ? '#d33' : r.blockFloatPnl < 0 ? '#1a9e54' : 'var(--mut)';
    return '<div style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25));'
      + 'font-size:12px;font-weight:700;line-height:1.7"><b>' + _tkEsc(r.name) + '</b>（'
      + _tkEsc(r.sectorName) + '）持股 ' + _tkRound(r.stakePct, 2) + '% · 共 '
      + r.totalQty.toLocaleString('zh-CN') + ' 股（同业投资账 '
      + r.sectorQty.toLocaleString('zh-CN') + ' 股 + 大宗与要约 '
      + r.blockQty.toLocaleString('zh-CN') + ' 股）'
      + (r.blockQty > 0
        ? ' · 大宗与要约市值 ' + _tkMoneyShort(r.blockValue) + ' · 成本 '
          + _tkMoneyShort(r.blockCost) + ' · <span style="color:' + pnlColor
          + '">' + (r.blockFloatPnl > 0 ? '▲ ' : r.blockFloatPnl < 0 ? '▼ ' : '● ')
          + '浮动盈亏 ' + (r.blockFloatPnl > 0 ? '+' : '') + _tkMoneyShort(r.blockFloatPnl)
          + '</span>'
        : '')
      + (r.disclosedPcts.length
        ? ' · 已披露 ' + r.disclosedPcts.map(function (p) { return p + '%'; }).join('、')
        : '')
      + (r.controlled ? ' · <span class="pill gold">已控股</span>' : '')
      + (r.synergy ? '<br>' + _tkEsc(r.synergy.txt) : '')
      + '</div>';
  }).join('')
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0">'
      + '还没有持有任何同业公司的股份，先从大宗增持举牌走起。</div>';
  return '<div class="miniCard glass" id="takeoverCard" style="margin-bottom:12px"><h4>举牌收购</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">' + _tkEsc(v.dateTxt)
    + '，二十八家同业公司都可以举牌收购：持股到 5% 首次披露，之后每增 5% 再披露，'
    + '10%、15%、20% 一档档往上；大宗增持最多走到 30%，到了 30% 发要约收购，'
    + '溢价给够对方股东才全额接受，过半就是控股。持股比例把同业投资账里集团与'
    + '创始人两个账户的股和大宗、要约买到的股合起来算；大宗与要约真扣集团现金，'
    + '股价涨了只是浮动盈亏好看，不会给集团加一分现金。大宗增持的股先拿着，'
    + '不在同业投资卡上随手卖。集团账上现金 '
    + (v.cash == null ? '暂缺' : _tkMoneyShort(v.cash)) + '。</div>'
    + '<div class="toolRow"><span class="cnt tkMsg" role="status" aria-live="polite">'
    + _tkEsc(msg) + '</span></div>'
    + '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">看哪家</div>'
    + '<label style="font-size:11.5px;font-weight:700">公司 <select data-tk-field="sym" style="'
    + _tkInputStyle() + 'width:auto">' + options + '</select></label>'
    + '<div style="font-size:12px;font-weight:700;line-height:1.7">'
    + '<b>' + _tkEsc(sel.name) + '</b>（' + _tkEsc(sel.sectorName) + ' · '
    + _tkEsc(sel.kind) + '）市值约 ' + sel.capYi.toLocaleString('zh-CN')
    + ' 亿元，总股本 ' + sel.totalShares.toLocaleString('zh-CN') + ' 股，参考价每股 '
    + _tkPriceC(sel.priceC) + '，营收增速 ' + _tkRound(sel.growthPct, 1)
    + '%、利润率 ' + _tkRound(sel.marginPct, 1) + '%。眼下持股 '
    + _tkRound(sel.stakePct, 2) + '%（同业投资账 ' + sel.sectorQty.toLocaleString('zh-CN')
    + ' 股 + 大宗与要约 ' + sel.blockQty.toLocaleString('zh-CN') + ' 股）。</div>'
    + '<div style="font-size:12.5px;font-weight:800;margin-top:8px">举牌披露阶梯</div>'
    + _tkLadderHTML(sel) + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">大宗增持</div>'
    + '<label style="font-size:11.5px;font-weight:700">增持百分点 <input type="number" inputmode="decimal" min="'
    + _tkParams.blockMinPoints + '" max="' + _tkParams.blockMaxPoints
    + '" step="0.1" value="' + _tkUiPoints + '" data-tk-field="points" style="'
    + _tkInputStyle() + '"></label>'
    + '<div data-tk-block-preview="1" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">'
    + _tkBlockPreviewHTML(takeoverQuoteBlock(sel.sym, _tkUiPoints)) + '</div>'
    + '<button class="actBtn" data-tk-block="1" style="' + _tkBtnStyle(true)
    + '">按上面选的大宗增持</button></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">要约收购</div>'
    + '<label style="font-size:11.5px;font-weight:700">目标持股（%） <input type="number" inputmode="decimal" min="31" max="'
    + _tkParams.stakeCapPct + '" step="1" value="' + _tkUiTarget
    + '" data-tk-field="target" style="' + _tkInputStyle() + '"></label>'
    + '<label style="font-size:11.5px;font-weight:700">溢价（%） <input type="number" inputmode="decimal" min="'
    + _tkParams.offerMinPremiumPct + '" max="' + _tkParams.offerMaxPremiumPct
    + '" step="1" value="' + _tkUiPremium + '" data-tk-field="premium" style="'
    + _tkInputStyle() + '"></label>'
    + '<div data-tk-offer-preview="1" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">'
    + _tkOfferPreviewHTML(takeoverQuoteOffer(sel.sym, _tkUiTarget, _tkUiPremium)) + '</div>'
    + '<button class="actBtn" data-tk-offer="1" style="' + _tkBtnStyle(true)
    + '">按上面选的发要约</button>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
    + '持股到 30% 才能发要约；好公司股东要价高，溢价给不够只接受一部分，'
    + '没接受的那截不花钱。控股后每年约多挣一截，钱还没落袋、还没进集团账。</div></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">集团持股</div>'
    + holdingRows + '</div>'
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) {
        return _tkEsc(_tkDate(x.day) + ' · ' + x.text);
      }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _tkConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function _tkReadForm(root) {
  var fields = {};
  root.querySelectorAll('[data-tk-field]').forEach(function (inp) {
    fields[inp.getAttribute('data-tk-field')] = inp.value;
  });
  return {
    sym: fields.sym || _tkUiSym,
    points: +fields.points, target: +fields.target, premium: +fields.premium,
  };
}
function takeoverBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _tkMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var refreshPreview = function () {
    var form = _tkReadForm(root);
    if (_tkComp(form.sym)) _tkUiSym = form.sym;
    if (isFinite(form.points)) _tkUiPoints = form.points;
    if (isFinite(form.target)) _tkUiTarget = form.target;
    if (isFinite(form.premium)) _tkUiPremium = form.premium;
    root.querySelectorAll('[data-tk-block-preview]').forEach(function (el) {
      el.innerHTML = _tkBlockPreviewHTML(takeoverQuoteBlock(_tkUiSym, _tkUiPoints));
    });
    root.querySelectorAll('[data-tk-offer-preview]').forEach(function (el) {
      el.innerHTML = _tkOfferPreviewHTML(takeoverQuoteOffer(_tkUiSym, _tkUiTarget, _tkUiPremium));
    });
  };
  root.querySelectorAll('[data-tk-field]').forEach(function (inp) {
    if (inp.addEventListener) {
      inp.addEventListener('change', refreshPreview);
      inp.addEventListener('input', refreshPreview);
    }
  });
  root.querySelectorAll('[data-tk-block]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = _tkReadForm(root);
      var q = takeoverQuoteBlock(form.sym, form.points);
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      if (!_tkConfirm('集团大宗增持' + q.name + ' ' + q.points + ' 个百分点（'
        + q.qty.toLocaleString('zh-CN') + ' 股），溢价 ' + q.premiumPct
        + '%，连费用共扣集团现金 ' + _tkMoney(q.total) + '，持股走到 '
        + _tkRound(q.stakeAfterPct, 2) + '%，确认吗？')) return;
      var run = function (opts) { return takeoverBlockBuy(form.sym, form.points, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _tkConfirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-tk-offer]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = _tkReadForm(root);
      var q = takeoverQuoteOffer(form.sym, form.target, form.premium);
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      if (!_tkConfirm('集团向' + q.name + '股东发要约收购：目标持股 ' + q.targetPct
        + '%，溢价 ' + q.premiumPct + '%，预计接受 '
        + q.acceptedQty.toLocaleString('zh-CN') + ' 股，连费用共扣集团现金 '
        + _tkMoney(q.total) + '，持股走到 ' + _tkRound(q.stakeAfterPct, 2)
        + '%，确认吗？')) return;
      var run = function (opts) {
        return takeoverOffer(form.sym, form.target, form.premium, opts);
      };
      var r = run({});
      if (r && r.needFounderConfirm && _tkConfirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
}
/* 资本页挂载：把举牌收购卡摆到基金机构卡下方，按钮点完重画。 */
function takeoverMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="takeoverBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#takeoverBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = takeoverCardHTML();
    takeoverBind(box, draw);
  };
  draw();
}
