/* ================= 资本运作深化（sandbox/capops.js）v2.55 =================
 * 老板亲手开的三件事，默认开局零变化，玩家第一次动手才落键
 * （GAME.state.capops），只读与渲染不落键、不动现金：
 *
 *  1) 可转债发行：¥500万–¥5,000万（按钮三档，也可填额），发行款
 *     真进公司现金。票面年息 1.2%，明显低于普通公司债约 4.2%——
 *     便宜是因为债主将来能按事先定好的转股价换成公司份额。期限
 *     三年（1,080 天），每半年（180 天）付一次息、真扣现金；现金
 *     不够付息就记欠息、每天重试，不假装付了。满半年后可转股：
 *     按转股价折成份额，真实写回持股结构（capital 域
 *     equityStruct）：总份额增加、债主作为新股东入账、各股东
 *     按整数份额重算占比恒 100%，创始人跌破 51% 明示控股
 *     风险但不强行拦截；分红按新占比、估值每份价按新总份额
 *     算，不双计。公司还没上市，转出来的份额不能拿去市场上买卖，不假装
 *     已经上市交易。到期由老板选：转股，或还本（真扣）；到期前
 *     也可提前赎回，付本金的 103%（多出的 3% 是提前赎回的溢价）。
 *     转股价按发行时公司估值定（每份估值价上浮两成）；估值或
 *     持股账读不到就不发行、明说暂无，不编一个价。未转未还的
 *     可转债合计不得超过公司估值的一半。
 *
 *  2) 股份回购：按公司估值折出的每份价格，用公司现金真金白银
 *     买回份额，按各股东现有份额比例买回、记为库存股并写回
 *     持股结构（总份额不变，库存股单列）。累计买回不得超过
 *     总份额的一成，现金不够整笔拒绝、零副作用。库存股两条
 *     去处：注销（写回后总份额真变少、占比重算恒 100%，往后
 *     算每股收益、每股净资产时分母按总份额减库存股算，同一笔
 *     利润摊到每份上就厚些），或划给员工持股计划二期（库存股
 *     转为二期持有、写回持股结构）作认购的份额来源；二期认购
 *     超出划入库存股的那部分新发份额入账，已划入的不重复发。
 *     持股账读不到时先记本域账、待读得到时补记，不编数。估值读不到拒绝
 *     回购并说明，绝不编一个回购价。
 *
 *  3) 员工持股计划二期：设立费 ¥80,000 真扣，份额池最高占总
 *     份额 3%。员工按认购价（设立时每份估值价的八折）出钱认购，
 *     钱真进公司现金；锁定期一年（360 天），之后分三批解锁
 *     （满一年解四成、再半年解三成、再半年解完）。员工离职，
 *     公司按原认购价把他还没处置的份额全数买回（真扣现金），
 *     份额回池等下一个人；现金不够时记待回购、每天重试并明说。
 *     这是第二期计划，与先前的期权（要另外出钱行权才成份额）、
 *     与员工持股信托（信托持有、按信托份额分红）是三笔不同的账，
 *     界面明示，互不重复计算。
 *
 *  4) 新股东单列（v2.57）：估值报告拆股权价值时逐股东单列，
 *     转股进来的新股东、员工持股计划二期都在表里有自己一行
 *     （名称/份额/占比/每份价/所值金额），余项只剩真正归属
 *     不到具体股东的部分并明说，合计与股权价值对平、不双计；
 *     持股账读不到就标暂无，不编数。分红时新股东那份单独记
 *     进新股东分红账户（应付余额、逐笔记录），不再混进其他
 *     股东应付；计提时现金先留公司，支付时真扣现金，现金不
 *     够记欠账明说、日界重试。与员工持股信托、期权的分红是
 *     不同的账，互不重复。没有新股东时分红与从前完全一致。
 *
 * 现金进出全走公司总账（GAME.mut.money.spend / earn），整笔办、
 * 办不动整笔拒绝、零副作用。日界推进走 capopsV255Tick(day)，
 * 幂等；没这个键时直接返回、零变化。旧档残缺字段由
 * capopsRestore() 自愈。界面文案只写游戏世界里的事。
 * 加载位置建议：store.js 之后即可，其余全守卫。
 */

/* ---- 数值集中于此 ---- */
var CAPOPS_PARAMS = {
  cbTiersYuan: [5000000, 10000000, 50000000], // 发行按钮三档
  cbMinYuan: 5000000,          // 单笔可转债下限 ¥500万
  cbMaxYuan: 50000000,         // 单笔可转债上限 ¥5,000万
  cbCouponRate: 0.012,         // 票面年息 1.2%（低于普通公司债）
  cbPlainBondRate: 0.042,      // 普通公司债年息参考 4.2%（只作对照展示）
  cbTermDays: 1080,            // 期限三年（按一年 360 天计）
  cbCouponEveryDays: 180,      // 每半年付息
  cbConvertFromDays: 180,      // 满半年后可转股
  cbConvPremium: 1.2,          // 转股价 = 发行时每份估值价 × 1.2
  cbRedeemPremiumRate: 0.03,   // 提前赎回付本金 103%
  cbCapValuationRatio: 0.5,    // 未了结可转债合计 ≤ 公司估值一半
  buybackCapRatio: 0.10,       // 累计回购 ≤ 总份额一成
  esop2SetupFeeYuan: 80000,    // 二期设立费
  esop2PoolMaxRatio: 0.03,     // 份额池最高占总份额 3%
  esop2PoolDefaultShares: 100000,
  esop2PriceRatio: 0.8,        // 认购价 = 设立时每份估值价八折
  esop2LockDays: 360,          // 锁定期一年
  esop2UnlockBatches: [        // 解锁分批：距设立天数 → 累计可处置比例
    { afterDays: 360, cumRatio: 0.4 },
    { afterDays: 540, cumRatio: 0.7 },
    { afterDays: 720, cumRatio: 1 }
  ],
  founderControlPct: 51,       // 创始人控股线：跌破明示风险，不强行拦截转股
  founderWarnPct: 55,          // 接近控股线先提醒
  logCap: 60
};

function _coState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _coDay() { var st = _coState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _coNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _coMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _coPrice(priceC) { /* 分 → ¥x.xx */
  if (priceC == null) return '暂无';
  return '¥' + (Math.round(priceC) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _coEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _coCash() { var st = _coState(); return st && st.money ? _coNum(st.money.cash) : null; }
function _coSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'capops' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _coEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'capops' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _coBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function _coFeed(title, body) {
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', title + '：' + body, '经营'); } catch (e) {}
}

/* 只读现有状态（不落键）；动手时才 _coEnsure 落键。 */
function _coPeek() {
  var st = _coState();
  return (st && st.capops && typeof st.capops === 'object' && !Array.isArray(st.capops)) ? st.capops : null;
}
function _coEnsure() {
  var st = _coState();
  if (!st) return null;
  if (!st.capops || typeof st.capops !== 'object' || Array.isArray(st.capops)) {
    st.capops = { bonds: [], buybacks: [], treasuryShares: 0, treasuryCostYuan: 0,
      cancelledShares: 0, totalBoughtShares: 0, convertedShares: 0,
      esop2IssuedShares: 0,
      equityApplied: { converted: 0, bought: 0, cancelled: 0, allocated: 0, esopIssued: 0 },
      esop2: null, newHolderDiv: { payableYuan: 0, paidYuan: 0, owedNotedYuan: 0, entries: [] },
      log: [], lastDay: _coDay(), lastTickDay: _coDay(), seq: 0 };
  }
  _coHeal(st.capops);
  return st.capops;
}
function _coHealBond(b) {
  if (!b || typeof b !== 'object') return null;
  if (_coNum(b.principalYuan) == null || b.principalYuan <= 0) return null;
  b.principalYuan = Math.round(b.principalYuan);
  if (typeof b.id !== 'string' || !b.id) b.id = 'cb-x';
  if (_coNum(b.issueDay) == null) b.issueDay = _coDay();
  if (_coNum(b.maturityDay) == null) b.maturityDay = b.issueDay + CAPOPS_PARAMS.cbTermDays;
  if (_coNum(b.couponRate) == null || b.couponRate < 0) b.couponRate = CAPOPS_PARAMS.cbCouponRate;
  if (_coNum(b.convPriceC) == null || b.convPriceC <= 0) b.convPriceC = 100;
  b.convPriceC = Math.round(b.convPriceC);
  if (_coNum(b.nextCouponDay) == null) b.nextCouponDay = b.issueDay + CAPOPS_PARAMS.cbCouponEveryDays;
  if (['存续', '到期待处理', '已转股', '已还本', '已提前赎回'].indexOf(b.status) < 0) b.status = '存续';
  ['couponPaidYuan', 'couponOwedYuan', 'convertedShares', 'settledYuan'].forEach(function (k) {
    if (_coNum(b[k]) == null || b[k] < 0) b[k] = 0;
    b[k] = Math.round(b[k]);
  });
  if (_coNum(b.settledDay) == null) b.settledDay = null;
  return b;
}
function _coHealBuyback(x) {
  if (!x || typeof x !== 'object') return null;
  if (_coNum(x.shares) == null || x.shares <= 0) return null;
  x.shares = Math.round(x.shares);
  if (typeof x.id !== 'string' || !x.id) x.id = 'bb-x';
  if (_coNum(x.day) == null) x.day = _coDay();
  if (_coNum(x.priceC) == null || x.priceC <= 0) x.priceC = 100;
  x.priceC = Math.round(x.priceC);
  if (_coNum(x.costYuan) == null || x.costYuan < 0) x.costYuan = Math.round(x.shares * x.priceC / 100);
  x.costYuan = Math.round(x.costYuan);
  return x;
}
function _coHealEsop2(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
  if (_coNum(e.setupDay) == null) e.setupDay = _coDay();
  if (_coNum(e.poolShares) == null || e.poolShares <= 0) return null;
  e.poolShares = Math.round(e.poolShares);
  if (_coNum(e.priceC) == null || e.priceC <= 0) e.priceC = 100;
  e.priceC = Math.round(e.priceC);
  ['subscribedShares', 'treasuryBackedShares', 'totalSubscribedYuan', 'totalRepurchasedYuan', 'leftCount'].forEach(function (k) {
    if (_coNum(e[k]) == null || e[k] < 0) e[k] = 0;
    e[k] = Math.round(e[k]);
  });
  if (!Array.isArray(e.members)) e.members = [];
  e.members = e.members.filter(function (m) { return m && typeof m === 'object' && typeof m.name === 'string' && m.name; });
  e.members.forEach(function (m) {
    ['shares', 'paidYuan', 'unlockedShares', 'repurchasedShares'].forEach(function (k) {
      if (_coNum(m[k]) == null || m[k] < 0) m[k] = 0;
      m[k] = Math.round(m[k]);
    });
    if (m.unlockedShares > m.shares) m.unlockedShares = m.shares;
    if (['在职持有', '待回购', '已离职回购'].indexOf(m.status) < 0) m.status = '在职持有';
    if (_coNum(m.joinDay) == null) m.joinDay = e.setupDay;
  });
  /* 认购总数以成员账为准重算，免得残档两边对不上 */
  e.subscribedShares = e.members.reduce(function (sum, m) {
    return sum + (m.status === '已离职回购' ? 0 : m.shares);
  }, 0);
  return e;
}
function _coHealNewHolderDiv(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) {
    return { payableYuan: 0, paidYuan: 0, owedNotedYuan: 0, entries: [] };
  }
  ['payableYuan', 'paidYuan', 'owedNotedYuan'].forEach(function (k) {
    if (_coNum(d[k]) == null || d[k] < 0) d[k] = 0;
    d[k] = Math.round(d[k]);
  });
  if (!Array.isArray(d.entries)) d.entries = [];
  d.entries = d.entries.filter(function (e) {
    return e && typeof e === 'object' && ['计提', '支付', '欠账'].indexOf(e.kind) >= 0;
  });
  d.entries.forEach(function (e) {
    if (_coNum(e.day) == null) e.day = _coDay();
    ['amountYuan', 'balanceAfterYuan'].forEach(function (k) {
      if (_coNum(e[k]) == null || e[k] < 0) e[k] = 0;
      e[k] = Math.round(e[k]);
    });
    if (!Array.isArray(e.holders)) e.holders = [];
    e.holders = e.holders.filter(function (h) { return h && typeof h === 'object' && typeof h.label === 'string'; });
    if (typeof e.note !== 'string') e.note = '';
  });
  if (d.entries.length > 120) d.entries = d.entries.slice(d.entries.length - 120);
  return d;
}
function _coHeal(s) {
  if (!Array.isArray(s.bonds)) s.bonds = [];
  s.bonds = s.bonds.map(_coHealBond).filter(Boolean);
  if (!Array.isArray(s.buybacks)) s.buybacks = [];
  s.buybacks = s.buybacks.map(_coHealBuyback).filter(Boolean);
  ['treasuryShares', 'treasuryCostYuan', 'cancelledShares', 'totalBoughtShares', 'convertedShares'].forEach(function (k) {
    if (_coNum(s[k]) == null || s[k] < 0) s[k] = 0;
    s[k] = Math.round(s[k]);
  });
  s.esop2 = _coHealEsop2(s.esop2);
  s.newHolderDiv = _coHealNewHolderDiv(s.newHolderDiv); /* 旧档无此键按零补，不动别处 */
  /* 持股回写补记账：equityApplied 记已写回持股结构的量。旧档没有
   * 这个键时全按 0，restore 时把此前转股/回购/注销/划转一次性
   * 补记进持股结构；补记过就不再重复（防双计、防串档重放）。 */
  if (!s.equityApplied || typeof s.equityApplied !== 'object' || Array.isArray(s.equityApplied)) {
    s.equityApplied = { converted: 0, bought: 0, cancelled: 0, allocated: 0, esopIssued: 0 };
  }
  ['converted', 'bought', 'cancelled', 'allocated', 'esopIssued'].forEach(function (k) {
    if (_coNum(s.equityApplied[k]) == null || s.equityApplied[k] < 0) s.equityApplied[k] = 0;
    s.equityApplied[k] = Math.round(s.equityApplied[k]);
  });
  /* 残档计数互证：累计买回至少含库存+已注销+已划二期；累计转股
   * 至少含各笔债已转份额之和。二期已新发份额旧档无此键时，按
   * 已认购超出划入库存股的部分估（离职回池的那截旧档无从追溯，
   * 只补记眼下还认着的，不多发）。 */
  var allocatedNow = s.esop2 ? s.esop2.treasuryBackedShares : 0;
  s.totalBoughtShares = Math.max(s.totalBoughtShares,
    s.treasuryShares + s.cancelledShares + allocatedNow);
  s.convertedShares = Math.max(s.convertedShares, s.bonds.reduce(function (sum, b) {
    return sum + (b.status === '已转股' ? b.convertedShares : 0);
  }, 0));
  if (_coNum(s.esop2IssuedShares) == null || s.esop2IssuedShares < 0) {
    s.esop2IssuedShares = s.esop2
      ? Math.max(0, s.esop2.subscribedShares - s.esop2.treasuryBackedShares) : 0;
  }
  s.esop2IssuedShares = Math.round(s.esop2IssuedShares);
  if (!Array.isArray(s.log)) s.log = [];
  s.log = s.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (s.log.length > CAPOPS_PARAMS.logCap) s.log = s.log.slice(s.log.length - CAPOPS_PARAMS.logCap);
  if (_coNum(s.lastDay) == null) s.lastDay = _coDay();
  if (_coNum(s.lastTickDay) == null) s.lastTickDay = _coDay();
  if (_coNum(s.seq) == null) s.seq = 0;
  return s;
}
function capopsRestore() {
  var s = _coPeek();
  if (!s) return false; /* 没这个键就不落键，开局样子照旧 */
  _coHeal(s);
  _coSyncEquity(s); /* 旧档此前未写回的转股/回购/注销/划转在此补记一次 */
  return true;
}
function _coLog(s, day, text, amount) {
  s.seq += 1;
  s.log.push({ id: 'co' + s.seq, day: day, text: text, amount: Math.round(+amount || 0) });
  if (s.log.length > CAPOPS_PARAMS.logCap) s.log.splice(0, s.log.length - CAPOPS_PARAMS.logCap);
}


/* ================= 持股结构回写 =================
 * 事实源只有一本账：GAME.state.capital.equityStruct。分红读
 * founderPct、估值拆分读各占比、每份价读 regCapitalC 折的总
 * 份额，所以回写这本账后全账自动一致，不另设第二本。
 * 份额一律整数：eq.shares 记各股东整数份额，占比由整数份额
 * 按最大余数法分到 0.0001% 单位、合计恒 100%，不用浮点凑。
 * 本域计数（convertedShares 等）与 equityApplied 的差额就是
 * 待写回量；写回后两者相等，重复 restore/tick 不再重放。
 * 只读投影 _coProjectedEquity 把待写回量算进眼下持股供展示
 * 与定价，不落键、不改对方的账。 */
var CO_HOLDERS = [
  { key: 'founder', pct: 'founderPct', label: '创始人' },
  { key: 'family', pct: 'familyPct', label: '家族' },
  { key: 'platform', pct: 'platformPct', label: '员工持股平台' },
  { key: 'investor', pct: 'investorPct', label: '早期投资人' },
  { key: 'optionPool', pct: 'optionPoolPct', label: '期权池' },
  { key: 'employee', pct: 'employeePct', label: '员工行权持股' },
  { key: 'bondholder', pct: 'bondholderPct', label: '可转债转股股东' },
  { key: 'treasury', pct: 'treasuryPct', label: '库存股（公司持有）' },
  { key: 'esop2', pct: 'esop2Pct', label: '员工持股计划二期' }
];
function _coEqRaw() {
  var st = _coState();
  var eq = (st && st.capital && st.capital.equityStruct &&
    typeof st.capital.equityStruct === 'object' && !Array.isArray(st.capital.equityStruct))
    ? st.capital.equityStruct : null;
  return eq;
}
function _coLargestRemainder(weights, total) {
  var n = weights.length, out = [], sum = 0, i;
  for (i = 0; i < n; i++) { weights[i] = Math.max(0, +weights[i] || 0); sum += weights[i]; out.push(0); }
  if (total <= 0) return out;
  if (sum <= 0) return null;
  var assigned = 0, frac = [];
  for (i = 0; i < n; i++) {
    var quota = total * weights[i] / sum;
    out[i] = Math.floor(quota);
    assigned += out[i];
    frac.push({ i: i, f: quota - out[i] });
  }
  frac.sort(function (a, b) { return (b.f - a.f) || (a.i - b.i); });
  for (i = 0; assigned < total && i < frac.length; i++, assigned++) out[frac[i].i] += 1;
  return out;
}
function _coPctOf(shares, total) {
  /* 各占比（%）由整数份额分 1,000,000 个 0.0001% 单位，合计恒 100 */
  var weights = CO_HOLDERS.map(function (h) { return shares[h.key] || 0; });
  var units = _coLargestRemainder(weights, 1000000);
  var pcts = {};
  CO_HOLDERS.forEach(function (h, i) { pcts[h.key] = units ? units[i] / 10000 : 0; });
  return pcts;
}
function _coHoldersList(shares, total) {
  var pcts = _coPctOf(shares, total);
  return CO_HOLDERS.map(function (h) {
    return { key: h.key, label: h.label, shares: shares[h.key] || 0, pct: pcts[h.key] };
  });
}
function _coSharesFromEq(eq) {
  if (!eq) return null;
  var regC = _coNum(eq.regCapitalC);
  if (regC == null || regC <= 0) return null;
  var total = Math.round(regC / 100); /* 每份面值 ¥1 */
  if (total <= 0) return null;
  /* 已有整数份额账且与各占比对得上就用它；对不上说明别处改过占比
   * （注资/转让/期权池等），以眼下占比为准重新折整数份额，
   * 不把别处的改动冲掉。 */
  if (eq.shares && typeof eq.shares === 'object' && !Array.isArray(eq.shares)) {
    var shares = {}, sum = 0, ok = true;
    CO_HOLDERS.forEach(function (h) {
      var v = eq.shares[h.key];
      if (_coNum(v) == null || v < 0 || Math.round(v) !== v) { if (v != null) ok = false; v = 0; }
      shares[h.key] = v; sum += v;
    });
    if (ok && sum === total) {
      var pcts = _coPctOf(shares, total), consistent = true;
      CO_HOLDERS.forEach(function (h) {
        var pv = _coNum(eq[h.pct]);
        if (pv != null && Math.abs(pv - pcts[h.key]) > 0.00011) consistent = false;
      });
      if (consistent) return { total: total, shares: shares };
    }
  }
  var weights = CO_HOLDERS.map(function (h) {
    var pv = _coNum(eq[h.pct]);
    return pv == null ? 0 : Math.max(0, pv);
  });
  var parts = _coLargestRemainder(weights, total);
  if (!parts) return null;
  var derived = {};
  CO_HOLDERS.forEach(function (h, i) { derived[h.key] = parts[i]; });
  return { total: total, shares: derived };
}
function _coPendingDeltas(s) {
  if (!s) return { converted: 0, bought: 0, cancelled: 0, allocated: 0, esopIssued: 0 };
  var a = s.equityApplied || {};
  var allocated = s.esop2 ? s.esop2.treasuryBackedShares : 0;
  return {
    converted: Math.max(0, s.convertedShares - (a.converted || 0)),
    bought: Math.max(0, s.totalBoughtShares - (a.bought || 0)),
    cancelled: Math.max(0, s.cancelledShares - (a.cancelled || 0)),
    allocated: Math.max(0, allocated - (a.allocated || 0)),
    esopIssued: Math.max(0, (s.esop2IssuedShares || 0) - (a.esopIssued || 0))
  };
}
function _coHasPending(d) {
  return d.converted > 0 || d.bought > 0 || d.cancelled > 0 || d.allocated > 0 || d.esopIssued > 0;
}
/* 把待写回量逐笔落到份额表（副本）上，返回新表与每步留痕。
 * 顺序：先回购进库存，再注销、划转，最后转股与二期认购新发，
 * 与旧档补记时各计数之间的包含关系对得上。 */
function _coApplyDeltas(sharesIn, totalIn, d) {
  var shares = {}, total = totalIn, steps = [];
  CO_HOLDERS.forEach(function (h) { shares[h.key] = sharesIn[h.key] || 0; });
  function reduceProportionally(amount, excludeKey) {
    var keys = CO_HOLDERS.filter(function (h) { return h.key !== excludeKey; });
    var weights = keys.map(function (h) { return shares[h.key]; });
    var parts = _coLargestRemainder(weights, amount);
    if (!parts) return false;
    keys.forEach(function (h, i) { shares[h.key] -= Math.min(parts[i], shares[h.key]); });
    return true;
  }
  function step(kind, n) {
    if (n <= 0) return;
    var pcts = _coPctOf(shares, total);
    steps.push({ kind: kind, shares: n, totalAfter: total,
      founderPctAfter: pcts.founder, treasuryAfter: shares.treasury });
  }
  if (d.bought > 0) {
    var buy = Math.min(d.bought, total - shares.treasury);
    if (buy > 0 && reduceProportionally(buy, 'treasury')) shares.treasury += buy;
    step('回购', d.bought);
  }
  if (d.cancelled > 0) {
    var fromTreasury = Math.min(d.cancelled, shares.treasury);
    shares.treasury -= fromTreasury;
    var rest = d.cancelled - fromTreasury;
    if (rest > 0) reduceProportionally(Math.min(rest, total - d.cancelled), 'treasury');
    total = Math.max(1, total - d.cancelled);
    step('注销', d.cancelled);
  }
  if (d.allocated > 0) {
    var move = Math.min(d.allocated, shares.treasury);
    shares.treasury -= move;
    shares.esop2 += d.allocated;
    total += (d.allocated - move); /* 库存不够的残档差额按新发补齐，不吞份额 */
    step('划转', d.allocated);
  }
  if (d.converted > 0) {
    shares.bondholder += d.converted;
    total += d.converted;
    step('转股', d.converted);
  }
  if (d.esopIssued > 0) {
    shares.esop2 += d.esopIssued;
    total += d.esopIssued;
    step('二期认购', d.esopIssued);
  }
  return { shares: shares, total: total, steps: steps };
}
function _coProjectedEquity() {
  var eq = _coEqRaw();
  var base = _coSharesFromEq(eq);
  if (!base) return null;
  var s = _coPeek();
  var d = s ? _coPendingDeltas(s) : _coPendingDeltas(null);
  var applied = _coHasPending(d) ? _coApplyDeltas(base.shares, base.total, d)
    : { shares: base.shares, total: base.total, steps: [] };
  var holders = _coHoldersList(applied.shares, applied.total);
  var pcts = _coPctOf(applied.shares, applied.total);
  return { eq: eq, totalShares: applied.total, shares: applied.shares,
    holders: holders, pcts: pcts, pending: d,
    outstandingShares: applied.total - (applied.shares.treasury || 0),
    founderPct: pcts.founder,
    familyPct: pcts.family,
    controlWarning: pcts.founder < CAPOPS_PARAMS.founderControlPct,
    controlNear: pcts.founder >= CAPOPS_PARAMS.founderControlPct &&
      pcts.founder < CAPOPS_PARAMS.founderWarnPct };
}
function _coWriteEq(eq, shares, total) {
  var pcts = _coPctOf(shares, total);
  eq.shares = {};
  CO_HOLDERS.forEach(function (h) {
    eq.shares[h.key] = shares[h.key] || 0;
    eq[h.pct] = pcts[h.key];
  });
  eq.totalShares = total;
  eq.regCapitalC = total * 100; /* 每份面值 ¥1，注册资本随总份额走 */
  return pcts;
}
var CO_STEP_NOTES = {
  '回购': function (st) { return '按各股东现有份额比例买回 ' + st.shares.toLocaleString('en-US') + ' 份记为库存股，总份额仍 ' + st.totalAfter.toLocaleString('en-US') + ' 份，创始人占 ' + _coPctTxt(st.founderPctAfter) + '%'; },
  '注销': function (st) { return '注销库存股 ' + st.shares.toLocaleString('en-US') + ' 份，总份额降到 ' + st.totalAfter.toLocaleString('en-US') + ' 份，创始人占 ' + _coPctTxt(st.founderPctAfter) + '%'; },
  '划转': function (st) { return '把 ' + st.shares.toLocaleString('en-US') + ' 份库存股划给员工持股计划二期，总份额仍 ' + st.totalAfter.toLocaleString('en-US') + ' 份，创始人占 ' + _coPctTxt(st.founderPctAfter) + '%'; },
  '转股': function (st) { return '可转债转股新发 ' + st.shares.toLocaleString('en-US') + ' 份给债主，总份额升到 ' + st.totalAfter.toLocaleString('en-US') + ' 份，创始人占 ' + _coPctTxt(st.founderPctAfter) + '%' + (st.founderPctAfter < CAPOPS_PARAMS.founderControlPct ? '，已跌破 51% 控股线' : ''); },
  '二期认购': function (st) { return '员工持股计划二期认购新发 ' + st.shares.toLocaleString('en-US') + ' 份，总份额升到 ' + st.totalAfter.toLocaleString('en-US') + ' 份，创始人占 ' + _coPctTxt(st.founderPctAfter) + '%' + (st.founderPctAfter < CAPOPS_PARAMS.founderControlPct ? '，已跌破 51% 控股线' : ''); }
};
function _coPctTxt(pct) {
  if (pct == null) return '暂无';
  return String(Math.round(pct * 100) / 100);
}
/* 真写回：待写回量落进 equityStruct 并在 history 留痕。
 * 没待写回量就不碰持股账（默认开局零变化）；持股账读不到
 * 返回 null，差额留着待读得到时补记。 */
function _coSyncEquity(s) {
  if (!s) return null;
  var d = _coPendingDeltas(s);
  if (!_coHasPending(d)) return { synced: false, pending: d };
  var eq = _coEqRaw();
  var base = _coSharesFromEq(eq);
  if (!base) return null;
  var beforePcts = _coPctOf(base.shares, base.total);
  var applied = _coApplyDeltas(base.shares, base.total, d);
  var pcts = _coWriteEq(eq, applied.shares, applied.total);
  if (!Array.isArray(eq.history)) eq.history = [];
  applied.steps.forEach(function (st) {
    eq.history.push({ day: _coDay(), kind: st.kind,
      note: CO_STEP_NOTES[st.kind](st), shares: st.shares,
      totalSharesAfter: st.totalAfter, founderPctAfter: st.founderPctAfter });
  });
  s.equityApplied = {
    converted: s.convertedShares, bought: s.totalBoughtShares,
    cancelled: s.cancelledShares,
    allocated: s.esop2 ? s.esop2.treasuryBackedShares : 0,
    esopIssued: s.esop2IssuedShares || 0
  };
  return { synced: true, steps: applied.steps,
    totalBefore: base.total, totalAfter: applied.total,
    founderPctBefore: beforePcts.founder, founderPctAfter: pcts.founder,
    holders: _coHoldersList(applied.shares, applied.total),
    outstandingAfter: applied.total - (applied.shares.treasury || 0),
    controlWarning: pcts.founder < CAPOPS_PARAMS.founderControlPct,
    controlNear: pcts.founder >= CAPOPS_PARAMS.founderControlPct &&
      pcts.founder < CAPOPS_PARAMS.founderWarnPct };
}
function _coControlTxt(projOrSync) {
  if (!projOrSync) return '';
  var f = projOrSync.founderPctAfter != null ? projOrSync.founderPctAfter : projOrSync.founderPct;
  if (f == null) return '';
  if (f < CAPOPS_PARAMS.founderControlPct) {
    return '提醒：创始人持股已降到 ' + _coPctTxt(f) + '%，跌破 51% 控股线——往后重大事项表决、再融资摊薄时，控股地位守不守得住要格外当心。这笔没有强行拦下，但风险已经摆在明面上。';
  }
  if (f < CAPOPS_PARAMS.founderWarnPct) {
    return '提醒：创始人持股 ' + _coPctTxt(f) + '%，离 51% 控股线不远了，再摊薄几轮就要守不住控股。';
  }
  return '';
}

/* ---- 守卫读取：持股 / 估值 / 员工名单，读不到返回 null 不编数 ---- */
function _coEquity() {
  var proj = _coProjectedEquity();
  if (!proj) return null;
  return {
    founderPct: proj.pcts.founder, familyPct: proj.pcts.family,
    platformPct: proj.pcts.platform, investorPct: proj.pcts.investor,
    optionPoolPct: proj.pcts.optionPool, employeePct: proj.pcts.employee,
    bondholderPct: proj.pcts.bondholder, treasuryPct: proj.pcts.treasury,
    esop2Pct: proj.pcts.esop2,
    baseShares: proj.totalShares, /* 总份额（含库存股） */
    outstandingShares: proj.outstandingShares, /* 扣除库存股，每股收益/净资产分母 */
    holders: proj.holders, controlWarning: proj.controlWarning
  };
}
/* 公司估值（元）+ 每份价（分）。先看最近一份企业估值报告的股权
 * 价值，没有报告再看资本那边现成的估值参考数；两处都读不到
 * 返回 null，调用方拒绝并明说。只读，不去惊动对方的账。 */
function _coValuation() {
  var st = _coState();
  var eq = _coEquity();
  if (!st || !eq || !eq.baseShares) return null;
  var valuationC = null, source = null;
  var reps = (st.valuation && Array.isArray(st.valuation.reports)) ? st.valuation.reports : null;
  if (reps) {
    for (var i = reps.length - 1; i >= 0; i--) {
      var r = reps[i];
      if (!r || typeof r !== 'object') continue;
      if (r.bridge && _coNum(r.bridge.equityC) != null && r.bridge.equityC > 0) {
        valuationC = r.bridge.equityC; source = '最近一份企业估值报告'; break;
      }
      if (r.synth && _coNum(r.synth.midC) != null && r.synth.midC > 0) {
        valuationC = r.synth.midC; source = '最近一份企业估值报告'; break;
      }
    }
  }
  if (valuationC == null && st.capital && st.capital.accounts &&
      st.capital.accounts.corp && st.capital.accounts.corp.sec &&
      typeof capGroupValuationC === 'function') {
    try {
      var gv = capGroupValuationC(st.capital);
      if (_coNum(gv) != null && gv > 0) { valuationC = gv; source = '公司眼下的估值参考数'; }
    } catch (e) {}
  }
  if (valuationC == null || !eq.outstandingShares || eq.outstandingShares <= 0) return null;
  /* 每份价按扣除库存股后的份额算，与每股收益、每股净资产同一分母；
   * 转股/注销写回后总份额变了，这里自动跟着变，不双计。 */
  return { valuationYuan: Math.round(valuationC / 100), baseShares: eq.baseShares,
    outstandingShares: eq.outstandingShares,
    perShareC: Math.max(1, Math.round(valuationC / eq.outstandingShares)), source: source, equity: eq };
}
function _coEmployees() {
  var st = _coState();
  var list = (st && st.employees && Array.isArray(st.employees.list)) ? st.employees.list : null;
  if (!list || !list.length) return null;
  var names = list.map(function (e) { return e && e.name ? String(e.name) : null; }).filter(Boolean);
  return names.length ? names : null;
}
function _coBondsOutstanding(s) {
  return s.bonds.reduce(function (sum, b) {
    return sum + ((b.status === '存续' || b.status === '到期待处理') ? b.principalYuan : 0);
  }, 0);
}

/* ================= 1) 可转债发行 ================= */
function capopsIssueBond(amountYuan) {
  var amount = Math.round(+amountYuan || 0);
  if (amount < CAPOPS_PARAMS.cbMinYuan || amount > CAPOPS_PARAMS.cbMaxYuan) {
    return { ok: false, reason: '一笔可转债要在 ' + _coMoney(CAPOPS_PARAMS.cbMinYuan) + ' 到 ' +
      _coMoney(CAPOPS_PARAMS.cbMaxYuan) + ' 之间。' };
  }
  if (_coPeek()) _coSyncEquity(_coEnsure()); /* 先补记此前待写回的，再按新总份额定价 */
  var val = _coValuation();
  if (!val) {
    return { ok: false, reason: '公司估值与持股账眼下读不到（暂无），转股价定不下来，这笔可转债先不发行。先有一份企业估值报告再来。' };
  }
  var peek = _coPeek();
  var outstanding = peek ? _coBondsOutstanding(peek) : 0;
  var cap = Math.floor(val.valuationYuan * CAPOPS_PARAMS.cbCapValuationRatio);
  if (outstanding + amount > cap) {
    return { ok: false, reason: '未了结的可转债已经有 ' + _coMoney(outstanding) + '，再发这笔就超过公司估值的一半（' +
      _coMoney(cap) + '）了。债主将来全转成份额，原股东会被摊薄太多，这笔先不发行。' };
  }
  if (!_coEarn(amount, '可转债发行款到账')) {
    return { ok: false, reason: '发行款没进账，这笔可转债先不发行。' };
  }
  var s = _coEnsure();
  if (!s) return { ok: false, reason: '眼下还发行不了。' };
  var day = _coDay();
  s.seq += 1;
  var convPriceC = Math.max(1, Math.round(val.perShareC * CAPOPS_PARAMS.cbConvPremium));
  var bond = { id: 'cb-' + s.seq, principalYuan: amount, issueDay: day,
    maturityDay: day + CAPOPS_PARAMS.cbTermDays, couponRate: CAPOPS_PARAMS.cbCouponRate,
    convPriceC: convPriceC, nextCouponDay: day + CAPOPS_PARAMS.cbCouponEveryDays,
    status: '存续', couponPaidYuan: 0, couponOwedYuan: 0,
    convertedShares: 0, settledYuan: 0, settledDay: null };
  s.bonds.push(bond);
  s.lastDay = day;
  var couponHalf = Math.round(amount * CAPOPS_PARAMS.cbCouponRate / 2);
  _coLog(s, day, '发行了一笔 ' + _coMoney(amount) + ' 的可转债，发行款已进账。票面年息 1.2%（普通公司债约 4.2%，便宜是因为债主将来能换份额），每半年付息 ' +
    _coMoney(couponHalf) + '，第 ' + bond.maturityDay + ' 天到期。转股价定为每份 ' + _coPrice(convPriceC) +
    '（按' + val.source + '的每份 ' + _coPrice(val.perShareC) + ' 上浮两成），满半年后债主可按这个价换成公司份额。', amount);
  _coBump();
  return { ok: true, bond: bond, couponHalfYuan: couponHalf,
    text: '可转债发行了：' + _coMoney(amount) + ' 已进账，年息 1.2%，每半年付息 ' + _coMoney(couponHalf) +
      '，第 ' + bond.maturityDay + ' 天到期；转股价每份 ' + _coPrice(convPriceC) + '。' };
}
function _coFindBond(s, bondId) {
  if (!s) return null;
  for (var i = 0; i < s.bonds.length; i++) if (s.bonds[i].id === bondId) return s.bonds[i];
  return null;
}
/* 转股：新份额真实写回持股结构，债主入账为新股东，原股东等比摊薄。 */
function capopsConvertBond(bondId) {
  var peek = _coPeek();
  var bond = _coFindBond(peek, bondId);
  if (!bond) return { ok: false, reason: '没有这笔可转债。' };
  if (bond.status !== '存续' && bond.status !== '到期待处理') {
    return { ok: false, reason: '这笔可转债已经' + bond.status + '，不能再转股。' };
  }
  var day = _coDay();
  if (day < bond.issueDay + CAPOPS_PARAMS.cbConvertFromDays) {
    return { ok: false, reason: '这笔可转债要满半年（第 ' + (bond.issueDay + CAPOPS_PARAMS.cbConvertFromDays) +
      ' 天）后才能转股，眼下先付息等着。' };
  }
  var shares = Math.floor(bond.principalYuan * 100 / bond.convPriceC);
  if (shares <= 0) return { ok: false, reason: '本金按转股价折不出一份，先不转。' };
  var s = _coEnsure();
  _coSyncEquity(s); /* 先补记此前待写回的，本笔摊薄才算得准 */
  var eqBefore = _coEquity();
  bond = _coFindBond(s, bondId);
  bond.status = '已转股';
  bond.convertedShares = shares;
  bond.settledDay = day;
  s.convertedShares += shares;
  s.lastDay = day;
  var sync = _coSyncEquity(s);
  var dilutionPct = (sync && sync.synced)
    ? Math.round(shares / sync.totalAfter * 10000) / 100 : null;
  var controlTxt = sync && sync.synced ? _coControlTxt(sync) : '';
  var relText = (sync && sync.synced)
    ? '新发的 ' + shares.toLocaleString('en-US') + ' 份已经写进持股结构：总份额从 ' +
      sync.totalBefore.toLocaleString('en-US') + ' 份升到 ' + sync.totalAfter.toLocaleString('en-US') +
      ' 份，债主作为新股东约占 ' + dilutionPct + '%，原股东的占比被摊薄这么多，创始人从 ' +
      _coPctTxt(sync.founderPctBefore) + '% 降到 ' + _coPctTxt(sync.founderPctAfter) +
      '%。往后分红按新占比分、每份估值价按新总份额算。' + controlTxt
    : '持股账眼下读不到（暂无），摊薄多少先标暂无；转出的 ' + shares.toLocaleString('en-US') +
      ' 份先记在这本账上，持股账读得到时马上补记进去，不会漏。';
  _coLog(s, day, '一笔 ' + _coMoney(bond.principalYuan) + ' 的可转债转成了份额：按每份 ' + _coPrice(bond.convPriceC) +
    ' 折出 ' + shares.toLocaleString('en-US') + ' 份，不再还本、不再付息' +
    (bond.couponOwedYuan > 0 ? '（还欠着的利息 ' + _coMoney(bond.couponOwedYuan) + ' 照旧要付清）' : '') +
    '。' + relText + '公司还没上市，这份份额不能拿去市场上买卖。', 0);
  if (sync && sync.synced && sync.controlWarning) {
    _coFeed('创始人持股跌破控股线', '可转债转股后创始人持股 ' + _coPctTxt(sync.founderPctAfter) +
      '%，已跌破 51% 控股线，重大事项表决与再融资摊薄时要格外当心。');
  }
  _coBump();
  return { ok: true, bond: bond, shares: shares, dilutionPct: dilutionPct,
    totalSharesAfter: sync && sync.synced ? sync.totalAfter : null,
    founderPctBefore: eqBefore ? eqBefore.founderPct : null,
    founderPctAfter: sync && sync.synced ? sync.founderPctAfter : null,
    controlWarning: !!(sync && sync.synced && sync.controlWarning),
    equitySynced: !!(sync && sync.synced),
    text: '转股了：' + _coMoney(bond.principalYuan) + ' 折成 ' + shares.toLocaleString('en-US') + ' 份。' + relText };
}
/* 到期还本：本金加欠息整笔真扣，现金不够整笔拒绝。 */
function capopsRepayBond(bondId) {
  var peek = _coPeek();
  var bond = _coFindBond(peek, bondId);
  if (!bond) return { ok: false, reason: '没有这笔可转债。' };
  if (bond.status !== '存续' && bond.status !== '到期待处理') {
    return { ok: false, reason: '这笔可转债已经' + bond.status + '，不用再还。' };
  }
  var day = _coDay();
  if (day < bond.maturityDay) {
    return { ok: false, reason: '这笔可转债第 ' + bond.maturityDay + ' 天才到期。想提前了结，走提前赎回，要多付 3% 溢价。' };
  }
  var total = bond.principalYuan + bond.couponOwedYuan;
  var cash = _coCash();
  if (cash == null || cash < total) {
    return { ok: false, reason: '到期要还 ' + _coMoney(total) + '（本金加欠息），账上现金不够，整笔先不还，一分没动。也可以改走转股，不用出现金。' };
  }
  if (!_coSpend(total, '可转债到期还本')) return { ok: false, reason: '还本的钱没划出去，先不还。' };
  var s = _coEnsure();
  bond = _coFindBond(s, bondId);
  bond.status = '已还本';
  bond.settledYuan = total;
  bond.couponOwedYuan = 0;
  bond.settledDay = day;
  s.lastDay = day;
  _coLog(s, day, '一笔 ' + _coMoney(bond.principalYuan) + ' 的可转债到期还本了，连欠息一共付了 ' + _coMoney(total) + '，这笔债了结。', -total);
  _coBump();
  return { ok: true, bond: bond, paidYuan: total, text: '到期还本了，一共付了 ' + _coMoney(total) + '。' };
}
/* 提前赎回：到期前付本金 103% 加欠息，整笔真扣。 */
function capopsRedeemBond(bondId) {
  var peek = _coPeek();
  var bond = _coFindBond(peek, bondId);
  if (!bond) return { ok: false, reason: '没有这笔可转债。' };
  if (bond.status !== '存续') {
    return { ok: false, reason: '这笔可转债眼下是' + bond.status + '，不能提前赎回。' };
  }
  var day = _coDay();
  if (day >= bond.maturityDay) {
    return { ok: false, reason: '这笔可转债已经到期了，直接还本或转股，不用再付提前赎回的溢价。' };
  }
  var premium = Math.round(bond.principalYuan * CAPOPS_PARAMS.cbRedeemPremiumRate);
  var total = bond.principalYuan + premium + bond.couponOwedYuan;
  var cash = _coCash();
  if (cash == null || cash < total) {
    return { ok: false, reason: '提前赎回要付 ' + _coMoney(total) + '（本金加 3% 溢价' +
      (bond.couponOwedYuan > 0 ? '加欠息' : '') + '），账上现金不够，整笔先不赎，一分没动。' };
  }
  if (!_coSpend(total, '可转债提前赎回')) return { ok: false, reason: '赎回的钱没划出去，先不赎。' };
  var s = _coEnsure();
  bond = _coFindBond(s, bondId);
  bond.status = '已提前赎回';
  bond.settledYuan = total;
  bond.couponOwedYuan = 0;
  bond.settledDay = day;
  s.lastDay = day;
  _coLog(s, day, '提前赎回了一笔 ' + _coMoney(bond.principalYuan) + ' 的可转债，付了本金加 3% 溢价' +
    (premium ? '（溢价 ' + _coMoney(premium) + '）' : '') + '，一共 ' + _coMoney(total) +
    '。债主没等到转股，这笔债就此了结，往后不用再付息。', -total);
  _coBump();
  return { ok: true, bond: bond, paidYuan: total, premiumYuan: premium,
    text: '提前赎回了，一共付了 ' + _coMoney(total) + '（含 3% 溢价 ' + _coMoney(premium) + '）。' };
}
/* 日界里处理一笔债：先补付欠息，再到付息日计息，到期转待处理。 */
function _coBondDay(s, bond, day) {
  var changed = false;
  if (bond.couponOwedYuan > 0) {
    var cash0 = _coCash();
    if (cash0 != null && cash0 >= bond.couponOwedYuan &&
        _coSpend(bond.couponOwedYuan, '可转债补付欠息')) {
      _coLog(s, day, '一笔 ' + _coMoney(bond.principalYuan) + ' 的可转债把欠着的利息 ' +
        _coMoney(bond.couponOwedYuan) + ' 补付清了。', -bond.couponOwedYuan);
      bond.couponPaidYuan += bond.couponOwedYuan;
      bond.couponOwedYuan = 0;
      changed = true;
    }
  }
  if (bond.status !== '存续') return changed;
  while (day >= bond.nextCouponDay && bond.nextCouponDay <= bond.maturityDay) {
    var coupon = Math.round(bond.principalYuan * bond.couponRate / 2);
    var cash = _coCash();
    if (cash != null && cash >= coupon && _coSpend(coupon, '可转债半年付息')) {
      bond.couponPaidYuan += coupon;
      _coLog(s, day, '一笔 ' + _coMoney(bond.principalYuan) + ' 的可转债付了半年利息 ' + _coMoney(coupon) + '。', -coupon);
    } else {
      bond.couponOwedYuan += coupon;
      _coLog(s, day, '一笔 ' + _coMoney(bond.principalYuan) + ' 的可转债到付息日子了，可账上现金不够付这半年利息 ' +
        _coMoney(coupon) + '，先记欠息，现金宽裕了马上补付。', 0);
      _coFeed('可转债利息没付上', _coMoney(bond.principalYuan) + ' 的可转债欠息 ' + _coMoney(bond.couponOwedYuan) + '，等现金宽裕补付。');
    }
    bond.nextCouponDay += CAPOPS_PARAMS.cbCouponEveryDays;
    changed = true;
  }
  if (day >= bond.maturityDay && bond.status === '存续') {
    bond.status = '到期待处理';
    _coLog(s, day, '一笔 ' + _coMoney(bond.principalYuan) + ' 的可转债到期了。老板定：按每份 ' + _coPrice(bond.convPriceC) +
      ' 转成份额（不用出现金，原股东占比会被摊薄），或整笔还本' +
      (bond.couponOwedYuan > 0 ? '（连欠息共 ' + _coMoney(bond.principalYuan + bond.couponOwedYuan) + '）' : '') +
      '。定下来之前，这笔债先挂着。', 0);
    _coFeed('可转债到期', _coMoney(bond.principalYuan) + ' 的可转债到期，等老板定转股还是还本。');
    changed = true;
  }
  return changed;
}

/* ================= 2) 股份回购 ================= */
function capopsBuyback(sharesWanted) {
  var shares = Math.round(+sharesWanted || 0);
  if (shares <= 0) return { ok: false, reason: '先定要买回多少份。' };
  if (_coPeek()) _coSyncEquity(_coEnsure());
  var val = _coValuation();
  if (!val) {
    return { ok: false, reason: '公司估值眼下读不到（暂无），每份值多少钱定不下来，回购先不办。先有一份企业估值报告再来，不编一个回购价。' };
  }
  var peek = _coPeek();
  var bought = peek ? peek.totalBoughtShares : 0;
  var capShares = Math.floor(val.baseShares * CAPOPS_PARAMS.buybackCapRatio);
  if (bought + shares > capShares) {
    return { ok: false, reason: '累计已经买回 ' + bought.toLocaleString('en-US') + ' 份，再买这笔就超过总份额的一成（上限 ' +
      capShares.toLocaleString('en-US') + ' 份）了。买回太多，留给原股东的份额就太薄，这笔先不办。' };
  }
  if (shares > val.outstandingShares) {
    return { ok: false, reason: '扣除库存股后在外面的份额只有 ' + val.outstandingShares.toLocaleString('en-US') +
      ' 份，买回不了 ' + shares.toLocaleString('en-US') + ' 份。' };
  }
  var cost = Math.round(shares * val.perShareC / 100);
  var cash = _coCash();
  if (cash == null || cash < cost) {
    return { ok: false, reason: '按每份 ' + _coPrice(val.perShareC) + ' 买回 ' + shares.toLocaleString('en-US') +
      ' 份要 ' + _coMoney(cost) + '，账上现金不够，整笔先不办，一分没动。' };
  }
  if (!_coSpend(cost, '股份回购')) return { ok: false, reason: '回购的钱没划出去，先不办。' };
  var s = _coEnsure();
  if (!s) return { ok: false, reason: '眼下还办不了回购。' };
  var day = _coDay();
  s.seq += 1;
  var rec = { id: 'bb-' + s.seq, day: day, shares: shares, priceC: val.perShareC, costYuan: cost };
  s.buybacks.push(rec);
  s.treasuryShares += shares;
  s.treasuryCostYuan += cost;
  s.totalBoughtShares += shares;
  s.lastDay = day;
  var sync = _coSyncEquity(s);
  var eqTxt = (sync && sync.synced)
    ? '按各股东现有份额比例买回并写进持股结构：总份额仍 ' + sync.totalAfter.toLocaleString('en-US') +
      ' 份，库存股单列，创始人占 ' + _coPctTxt(sync.founderPctAfter) +
      '%；算每股收益、每股净资产时分母按扣除库存股后的 ' + sync.outstandingAfter.toLocaleString('en-US') + ' 份算。'
    : '持股账眼下读不到（暂无），这笔回购先记在这本账上，读得到时补记进持股结构。';
  _coLog(s, day, '按' + val.source + '折出的每份 ' + _coPrice(val.perShareC) + '，买回了 ' +
    shares.toLocaleString('en-US') + ' 份，一共花了 ' + _coMoney(cost) + '。买回的份额记为库存股，眼下共 ' +
    s.treasuryShares.toLocaleString('en-US') + ' 份，可以注销，也可以划给员工持股计划二期。' + eqTxt, -cost);
  _coBump();
  return { ok: true, buyback: rec, costYuan: cost, treasuryShares: s.treasuryShares,
    totalSharesAfter: sync && sync.synced ? sync.totalAfter : null,
    founderPctAfter: sync && sync.synced ? sync.founderPctAfter : null,
    equitySynced: !!(sync && sync.synced),
    text: '买回了 ' + shares.toLocaleString('en-US') + ' 份，花了 ' + _coMoney(cost) + '，记为库存股。' + eqTxt };
}
/* 注销库存股：不动现金；总份额真减少并写回持股结构，占比重算恒 100%。 */
function capopsCancelTreasury(sharesWanted) {
  var peek = _coPeek();
  if (!peek || peek.treasuryShares <= 0) return { ok: false, reason: '眼下没有库存股可注销。先回购，才有得注销。' };
  var shares = Math.round(+sharesWanted || 0);
  if (shares <= 0) shares = peek.treasuryShares;
  if (shares > peek.treasuryShares) {
    return { ok: false, reason: '库存股只有 ' + peek.treasuryShares.toLocaleString('en-US') + ' 份，注销不了 ' +
      shares.toLocaleString('en-US') + ' 份。' };
  }
  var s = _coEnsure();
  _coSyncEquity(s);
  var avgCost = s.treasuryShares > 0 ? Math.round(s.treasuryCostYuan * shares / s.treasuryShares) : 0;
  s.treasuryShares -= shares;
  s.treasuryCostYuan = Math.max(0, s.treasuryCostYuan - avgCost);
  s.cancelledShares += shares;
  s.lastDay = _coDay();
  var sync = _coSyncEquity(s);
  var denomText = (sync && sync.synced)
    ? '已经写进持股结构：总份额从 ' + sync.totalBefore.toLocaleString('en-US') + ' 份降到 ' +
      sync.totalAfter.toLocaleString('en-US') + ' 份，各股东占比重算、合计仍是 100%，创始人占 ' +
      _coPctTxt(sync.founderPctAfter) + '%。算每股收益、每股净资产时分母按扣除库存股后的 ' +
      sync.outstandingAfter.toLocaleString('en-US') + ' 份算，同一笔利润摊到每份上就厚些。'
    : '持股账眼下读不到（暂无），总份额先标暂无；注销的 ' + shares.toLocaleString('en-US') +
      ' 份先记在这本账上，持股账读得到时补记，往后算每股收益、每股净资产时分母要把它们扣掉。';
  _coLog(s, _coDay(), '注销了 ' + shares.toLocaleString('en-US') + ' 份库存股（当初买回花了约 ' + _coMoney(avgCost) +
    '，注销本身不再花钱）。' + denomText, 0);
  _coBump();
  return { ok: true, cancelledShares: shares, totalCancelledShares: s.cancelledShares,
    treasuryShares: s.treasuryShares,
    totalSharesAfter: sync && sync.synced ? sync.totalAfter : null,
    outstandingAfter: sync && sync.synced ? sync.outstandingAfter : null,
    founderPctAfter: sync && sync.synced ? sync.founderPctAfter : null,
    equitySynced: !!(sync && sync.synced),
    text: '注销了 ' + shares.toLocaleString('en-US') + ' 份库存股。' + denomText };
}
/* 库存股划给员工持股计划二期：不动现金，库存股转为二期持有并写回持股结构。 */
function capopsAllocateTreasuryToEsop2(sharesWanted) {
  var peek = _coPeek();
  if (!peek || !peek.esop2) return { ok: false, reason: '员工持股计划二期还没设立，库存股先没处划。先设立二期。' };
  if (peek.treasuryShares <= 0) return { ok: false, reason: '眼下没有库存股可划。先回购，才有得划。' };
  var shares = Math.round(+sharesWanted || 0);
  if (shares <= 0) shares = peek.treasuryShares;
  if (shares > peek.treasuryShares) {
    return { ok: false, reason: '库存股只有 ' + peek.treasuryShares.toLocaleString('en-US') + ' 份，划不了 ' +
      shares.toLocaleString('en-US') + ' 份。' };
  }
  var s = _coEnsure();
  _coSyncEquity(s);
  var avgCost = s.treasuryShares > 0 ? Math.round(s.treasuryCostYuan * shares / s.treasuryShares) : 0;
  s.treasuryShares -= shares;
  s.treasuryCostYuan = Math.max(0, s.treasuryCostYuan - avgCost);
  s.esop2.poolShares += shares;
  s.esop2.treasuryBackedShares += shares;
  s.lastDay = _coDay();
  var sync = _coSyncEquity(s);
  var eqTxt = (sync && sync.synced)
    ? '持股结构里这批份额已从库存股转到员工持股计划二期名下，总份额仍 ' +
      sync.totalAfter.toLocaleString('en-US') + ' 份，创始人占 ' + _coPctTxt(sync.founderPctAfter) + '%。'
    : '持股账眼下读不到（暂无），这笔划转先记在这本账上，读得到时补记进持股结构。';
  _coLog(s, _coDay(), '把 ' + shares.toLocaleString('en-US') + ' 份库存股划给了员工持股计划二期，二期池子涨到 ' +
    s.esop2.poolShares.toLocaleString('en-US') + ' 份。员工认购时先认这批已经买回来的份额，不用再另外增发。' + eqTxt, 0);
  _coBump();
  return { ok: true, shares: shares, poolShares: s.esop2.poolShares, treasuryShares: s.treasuryShares,
    totalSharesAfter: sync && sync.synced ? sync.totalAfter : null,
    founderPctAfter: sync && sync.synced ? sync.founderPctAfter : null,
    equitySynced: !!(sync && sync.synced),
    text: '划了 ' + shares.toLocaleString('en-US') + ' 份库存股进二期池子，池子现有 ' +
      s.esop2.poolShares.toLocaleString('en-US') + ' 份。' + eqTxt };
}

/* ================= 3) 员工持股计划二期 ================= */
function capopsSetupEsop2(opts) {
  opts = opts || {};
  var peek = _coPeek();
  if (peek && peek.esop2) return { ok: false, reason: '员工持股计划二期已经设立了，不用再设一遍。' };
  var names = _coEmployees();
  if (!names) return { ok: false, reason: '在职员工名单眼下读不到（暂无），二期先不设立——份额要认到具体的人头上。' };
  if (_coPeek()) _coSyncEquity(_coEnsure());
  var val = _coValuation();
  if (!val) {
    return { ok: false, reason: '公司估值眼下读不到（暂无），员工认购价定不下来，二期先不设立。先有一份企业估值报告再来。' };
  }
  var pool = Math.round(+opts.poolShares || CAPOPS_PARAMS.esop2PoolDefaultShares);
  var poolCap = Math.floor(val.baseShares * CAPOPS_PARAMS.esop2PoolMaxRatio);
  if (pool <= 0 || pool > poolCap) {
    return { ok: false, reason: '二期份额池要在 1 到 ' + poolCap.toLocaleString('en-US') + ' 份之间（最高占总份额 3%）。' };
  }
  var cash = _coCash();
  if (cash == null || cash < CAPOPS_PARAMS.esop2SetupFeeYuan) {
    return { ok: false, reason: '设立费要 ' + _coMoney(CAPOPS_PARAMS.esop2SetupFeeYuan) + '，账上现金不够，二期先不设立，一分没动。' };
  }
  if (!_coSpend(CAPOPS_PARAMS.esop2SetupFeeYuan, '员工持股计划二期设立费')) {
    return { ok: false, reason: '设立费没付出去，二期先不设立。' };
  }
  var s = _coEnsure();
  if (!s) return { ok: false, reason: '眼下还设立不了二期。' };
  var day = _coDay();
  var priceC = Math.max(1, Math.round(val.perShareC * CAPOPS_PARAMS.esop2PriceRatio));
  s.esop2 = { setupDay: day, poolShares: pool, priceC: priceC,
    subscribedShares: 0, treasuryBackedShares: 0,
    totalSubscribedYuan: 0, totalRepurchasedYuan: 0, leftCount: 0, members: [] };
  s.lastDay = day;
  _coLog(s, day, '员工持股计划二期设立了，设立费 ' + _coMoney(CAPOPS_PARAMS.esop2SetupFeeYuan) + ' 已付。池子 ' +
    pool.toLocaleString('en-US') + ' 份，员工认购价每份 ' + _coPrice(priceC) + '（设立时每份估值价 ' +
    _coPrice(val.perShareC) + ' 的八折），锁定期一年，之后分三批解锁。这是第二期，与先前的期权、与员工持股信托是三笔不同的账，不重复计算。',
    -CAPOPS_PARAMS.esop2SetupFeeYuan);
  _coBump();
  return { ok: true, esop2: s.esop2, priceC: priceC,
    text: '二期设立了：池子 ' + pool.toLocaleString('en-US') + ' 份，认购价每份 ' + _coPrice(priceC) +
      '，锁定期一年后分三批解锁。' };
}
function capopsSubscribeEsop2(name, sharesWanted) {
  var peek = _coPeek();
  if (!peek || !peek.esop2) return { ok: false, reason: '员工持股计划二期还没设立，先设立再认购。' };
  var names = _coEmployees();
  if (!names) return { ok: false, reason: '在职员工名单眼下读不到（暂无），认购先不办——份额要认到具体的人头上。' };
  if (names.indexOf(name) < 0) return { ok: false, reason: '在职名单里没有' + name + '，认购先不办。' };
  var e = peek.esop2;
  var member = null;
  for (var i = 0; i < e.members.length; i++) {
    if (e.members[i].name === name && e.members[i].status !== '已离职回购') member = e.members[i];
  }
  if (member && member.status === '待回购') {
    return { ok: false, reason: name + '已经离职、份额等着公司买回，不能再认购。' };
  }
  var shares = Math.round(+sharesWanted || 0);
  if (shares <= 0) return { ok: false, reason: '先定认购多少份。' };
  var left = e.poolShares - e.subscribedShares;
  if (shares > left) {
    return { ok: false, reason: '二期池子还剩 ' + left.toLocaleString('en-US') + ' 份可认购，认不了 ' +
      shares.toLocaleString('en-US') + ' 份。可以先把库存股划进来把池子做大。' };
  }
  var amount = Math.round(shares * e.priceC / 100);
  if (!_coEarn(amount, '员工持股计划二期认购款 · ' + name)) {
    return { ok: false, reason: '认购款没进账，这笔认购先不办。' };
  }
  var s = _coEnsure();
  e = s.esop2;
  member = null;
  for (var j = 0; j < e.members.length; j++) {
    if (e.members[j].name === name && e.members[j].status !== '已离职回购') member = e.members[j];
  }
  if (!member) {
    member = { name: name, shares: 0, paidYuan: 0, unlockedShares: 0,
      repurchasedShares: 0, status: '在职持有', joinDay: _coDay() };
    e.members.push(member);
  }
  _coSyncEquity(s); /* 先补记此前待写回的 */
  member.shares += shares;
  member.paidYuan += amount;
  e.subscribedShares += shares;
  e.totalSubscribedYuan += amount;
  s.lastDay = _coDay();
  /* 认购份额先用划进来的库存股顶，顶不住的那截才新发进持股
   * 结构；已经顶住的不重复发，总份额不虚增。 */
  var needIssued = Math.max(0, e.subscribedShares - e.treasuryBackedShares - (s.esop2IssuedShares || 0));
  s.esop2IssuedShares = (s.esop2IssuedShares || 0) + needIssued;
  var sync = needIssued > 0 ? _coSyncEquity(s) : null;
  var eqTxt = needIssued > 0
    ? (sync && sync.synced
      ? '其中 ' + needIssued.toLocaleString('en-US') + ' 份是新发的，已经写进持股结构，总份额升到 ' +
        sync.totalAfter.toLocaleString('en-US') + ' 份，创始人占 ' + _coPctTxt(sync.founderPctAfter) + '%。' + _coControlTxt(sync)
      : '其中 ' + needIssued.toLocaleString('en-US') + ' 份要新发，持股账眼下读不到（暂无），先记在这本账上，读得到时补记。')
    : '这批份额用划进来的库存股顶，不用另外新发，总份额不变。';
  _coLog(s, _coDay(), name + '认购了二期份额 ' + shares.toLocaleString('en-US') + ' 份，按每份 ' + _coPrice(e.priceC) +
    ' 出了 ' + _coMoney(amount) + '，钱已进公司账。这批份额锁定期到第 ' + (e.setupDay + CAPOPS_PARAMS.esop2LockDays) +
    ' 天，之后分三批解锁。' + eqTxt, amount);
  _coBump();
  return { ok: true, member: member, shares: shares, paidYuan: amount,
    issuedShares: needIssued,
    totalSharesAfter: sync && sync.synced ? sync.totalAfter : null,
    founderPctAfter: sync && sync.synced ? sync.founderPctAfter : null,
    controlWarning: !!(sync && sync.synced && sync.controlWarning),
    text: name + '认购了 ' + shares.toLocaleString('en-US') + ' 份，出资 ' + _coMoney(amount) + ' 已进账。' + eqTxt };
}
/* 离职回购：按原认购价整笔买回，真扣；现金不够拒绝/记待回购。 */
function _coEsop2Repurchase(s, member, day, quiet) {
  var e = s.esop2;
  var amount = Math.round(member.shares * e.priceC / 100);
  var cash = _coCash();
  if (cash == null || cash < amount) {
    if (member.status !== '待回购') {
      member.status = '待回购';
      _coLog(s, day, member.name + '离职了，他在二期的 ' + member.shares.toLocaleString('en-US') +
        ' 份要按原认购价 ' + _coMoney(amount) + ' 买回，可账上现金不够，先记待回购，每天重试。', 0);
      _coFeed('二期份额待回购', member.name + '离职份额要 ' + _coMoney(amount) + ' 买回，现金不够，先记待回购。');
    }
    return { ok: false, amountYuan: amount };
  }
  if (!_coSpend(amount, '员工持股计划二期离职回购 · ' + member.name)) {
    return { ok: false, amountYuan: amount };
  }
  var shares = member.shares;
  member.repurchasedShares += shares;
  member.shares = 0;
  member.unlockedShares = 0;
  member.status = '已离职回购';
  e.subscribedShares = Math.max(0, e.subscribedShares - shares);
  e.totalRepurchasedYuan += amount;
  e.leftCount += 1;
  _coLog(s, day, member.name + '离职了，公司按原认购价把他在二期的 ' + shares.toLocaleString('en-US') +
    ' 份全数买回，付了 ' + _coMoney(amount) + '。份额回到二期池子、仍记在二期名下，等下一个人认购，总份额不变。', -amount);
  return { ok: true, amountYuan: amount, shares: shares };
}
function capopsEsop2Leave(name) {
  var peek = _coPeek();
  if (!peek || !peek.esop2) return { ok: false, reason: '员工持股计划二期还没设立。' };
  var member = null;
  for (var i = 0; i < peek.esop2.members.length; i++) {
    if (peek.esop2.members[i].name === name && peek.esop2.members[i].status !== '已离职回购') member = peek.esop2.members[i];
  }
  if (!member) return { ok: false, reason: '二期名单里没有' + name + '（或他的份额已经买回了）。' };
  var amount = Math.round(member.shares * peek.esop2.priceC / 100);
  var cash = _coCash();
  if (cash == null || cash < amount) {
    return { ok: false, reason: '按原认购价买回' + name + '的份额要 ' + _coMoney(amount) +
      '，账上现金不够，整笔先不办，一分没动。等现金宽裕再办，或等日界自动重试。' };
  }
  var s = _coEnsure();
  member = null;
  for (var j = 0; j < s.esop2.members.length; j++) {
    if (s.esop2.members[j].name === name && s.esop2.members[j].status !== '已离职回购') member = s.esop2.members[j];
  }
  var r = _coEsop2Repurchase(s, member, _coDay());
  if (!r.ok) return { ok: false, reason: '回购的钱没划出去，先不办。' };
  s.lastDay = _coDay();
  _coBump();
  return { ok: true, shares: r.shares, paidYuan: r.amountYuan,
    text: name + '的 ' + r.shares.toLocaleString('en-US') + ' 份已按原认购价买回，付了 ' + _coMoney(r.amountYuan) + '。' };
}
function _coEsop2Day(s, day) {
  var e = s.esop2;
  if (!e) return false;
  var changed = false;
  /* 解锁分批：到日子按累计比例放开，逐人记数 */
  var cum = 0;
  CAPOPS_PARAMS.esop2UnlockBatches.forEach(function (b) {
    if (day >= e.setupDay + b.afterDays) cum = Math.max(cum, b.cumRatio);
  });
  if (cum > 0) {
    e.members.forEach(function (m) {
      if (m.status !== '在职持有') return;
      var target = Math.floor(m.shares * cum);
      if (target > m.unlockedShares) {
        var newly = target - m.unlockedShares;
        m.unlockedShares = target;
        _coLog(s, day, m.name + '在二期的份额又解锁了 ' + newly.toLocaleString('en-US') + ' 份，累计可处置 ' +
          m.unlockedShares.toLocaleString('en-US') + ' 份' +
          (cum >= 1 ? '，锁定期满，全部解锁' : '，剩下的还锁着') + '。', 0);
        changed = true;
      }
    });
  }
  /* 离职回购：在职名单读得到才核，读不到不乱清人；待回购每天重试 */
  var names = _coEmployees();
  e.members.slice().forEach(function (m) {
    if (m.status === '已离职回购') return;
    var gone = names && names.indexOf(m.name) < 0;
    if (gone || m.status === '待回购') {
      var before = m.status;
      var r = _coEsop2Repurchase(s, m, day);
      if (r.ok || before !== m.status) changed = true;
    }
  });
  return changed;
}

/* ================= 4) 新股东单列：估值拆分与分红账户 =================
 * 后进股东指可转债转股股东与员工持股计划二期：他们不是开局
 * 就在的股东，估值拆分与分红都给他们单列一行、单独一本账。
 * 员工持股平台（信托持有）与员工行权持股（期权行权）不在此
 * 列，他们的分红走各自的账，不重复计算。 */
var CO_NEW_HOLDER_KEYS = ['bondholder', 'esop2'];
function _coIsNewHolder(key) { return CO_NEW_HOLDER_KEYS.indexOf(key) >= 0; }

/* 估值报告股权拆分（只读，不落键）：逐股东单列名称/份额/占比/
 * 每份价/所值金额，新股东在列；余项只剩登记占比归属不到具体
 * 股东的部分并明说；各行加余项与股权价值逐分对平。库存股是
 * 公司自己持有的份额，不占股权价值，每份价按扣除库存股后的
 * 份额折算。持股账读不到返回 available:false，调用方标暂无。 */
function capopsEquitySplit(equityC) {
  if (_coNum(equityC) == null) {
    return { available: false, equityC: null, rows: [], remainderC: null,
      remainderShares: null, remainderPct: null, perShareC: null,
      totalShares: null, outstandingShares: null, totalC: null,
      note: '股权价值眼下暂无，拆分先标暂无。' };
  }
  equityC = Math.round(equityC);
  var eq = _coEqRaw();
  var regC = eq ? _coNum(eq.regCapitalC) : null;
  if (!eq || regC == null || regC <= 0 || Math.round(regC / 100) <= 0) {
    return { available: false, equityC: equityC, rows: [], remainderC: null,
      remainderShares: null, remainderPct: null, perShareC: null,
      totalShares: null, outstandingShares: null, totalC: null,
      note: '持股账眼下读不到（暂无），股权拆分先标暂无，不编数。' };
  }
  var total0 = Math.round(regC / 100);
  var base = null, remainderShares = 0, note = '';
  /* 整数份额账与占比对得上就用它；对不上按登记占比折份额，
   * 登记占比没占满 100% 的那截就是余项，不摊给别人冒充。 */
  if (eq.shares && typeof eq.shares === 'object' && !Array.isArray(eq.shares)) {
    var sh = {}, sum = 0, ok = true;
    CO_HOLDERS.forEach(function (h) {
      var v = eq.shares[h.key];
      if (_coNum(v) == null || v < 0 || Math.round(v) !== v) { if (v != null) ok = false; v = 0; }
      sh[h.key] = v; sum += v;
    });
    if (ok && sum === total0) {
      var pcts0 = _coPctOf(sh, total0), consistent = true;
      CO_HOLDERS.forEach(function (h) {
        var pv = _coNum(eq[h.pct]);
        if (pv != null && Math.abs(pv - pcts0[h.key]) > 0.00011) consistent = false;
      });
      if (consistent) base = sh;
    }
  }
  if (!base) {
    var weights = CO_HOLDERS.map(function (h) {
      var pv = _coNum(eq[h.pct]);
      return pv == null ? 0 : Math.max(0, pv);
    });
    var sumPct = weights.reduce(function (a, b) { return a + b; }, 0);
    if (sumPct <= 0) {
      return { available: false, equityC: equityC, rows: [], remainderC: null,
        remainderShares: null, remainderPct: null, perShareC: null,
        totalShares: null, outstandingShares: null, totalC: null,
        note: '持股账里各股东占比眼下暂无，股权拆分先标暂无，不编数。' };
    }
    var attributed = Math.min(total0, Math.round(total0 * sumPct / 100));
    var parts = _coLargestRemainder(weights, attributed);
    base = {};
    CO_HOLDERS.forEach(function (h, i) { base[h.key] = parts[i]; });
    remainderShares = total0 - attributed;
    if (sumPct > 100.0001) {
      note = '登记的各股东占比合计超过 100%，份额已按登记占比折算，合计仍与总份额对平。';
    }
  }
  var s = _coPeek();
  var d = s ? _coPendingDeltas(s) : _coPendingDeltas(null);
  var applied = _coHasPending(d) ? _coApplyDeltas(base, total0, d)
    : { shares: base, total: total0 };
  var shares = applied.shares, total = applied.total;
  var attributedShares = CO_HOLDERS.reduce(function (a, h) { return a + (shares[h.key] || 0); }, 0);
  remainderShares = Math.max(0, total - attributedShares);
  var outstanding = attributedShares - (shares.treasury || 0) + remainderShares;
  /* 占比（含余项）分 1,000,000 个 0.0001% 单位，合计恒 100 */
  var pctWeights = CO_HOLDERS.map(function (h) { return shares[h.key] || 0; }).concat([remainderShares]);
  var pctUnits = _coLargestRemainder(pctWeights, 1000000) || pctWeights.map(function () { return 0; });
  /* 金额按份额分（库存股不占），余项按其份额分，逐分对平 */
  var sign = equityC < 0 ? -1 : 1;
  var valueWeights = CO_HOLDERS.map(function (h) {
    return h.key === 'treasury' ? 0 : (shares[h.key] || 0);
  }).concat([remainderShares]);
  var valueParts = outstanding > 0
    ? (_coLargestRemainder(valueWeights, Math.abs(equityC)) || valueWeights.map(function () { return 0; }))
    : valueWeights.map(function () { return 0; });
  var perShareC = outstanding > 0 ? Math.round(equityC / outstanding) : null;
  var rows = CO_HOLDERS.map(function (h, i) {
    return { key: h.key, label: h.label, isNewHolder: _coIsNewHolder(h.key),
      shares: shares[h.key] || 0, pct: pctUnits[i] / 10000,
      perShareC: h.key === 'treasury' ? null : perShareC,
      valueC: sign * valueParts[i] };
  });
  var remainderC = outstanding > 0 ? sign * valueParts[valueParts.length - 1] : equityC;
  var totalC = rows.reduce(function (a, r) { return a + r.valueC; }, 0) + remainderC;
  return { available: true, equityC: equityC, rows: rows,
    remainderC: remainderC, remainderShares: remainderShares,
    remainderPct: pctUnits[pctUnits.length - 1] / 10000,
    perShareC: perShareC, totalShares: total, outstandingShares: outstanding,
    totalC: totalC,
    note: note || (remainderShares > 0
      ? '余项是登记占比里归属不到具体股东的那部分，单列明示，没有摊进任何一位股东名下。'
      : '各股东逐一单列，余项为零，合计与股权价值对平。') };
}

/* 分红计划（只读，不落键）：新股东按眼下占比应得多少。创始人、
 * 家族那两份先按分红执行处的同一算法扣掉，新股东那份不得
 * 超过剩下的部分，免得占比登记有出入时把总额分超。没有新
 * 股东或应得为零返回 null，分红与从前完全一致。 */
function capopsNewHolderDividendPlan(totalPaidC) {
  totalPaidC = Math.round(+totalPaidC || 0);
  var totalYuan = Math.floor(totalPaidC / 100);
  if (totalYuan <= 0) return null;
  var proj = _coProjectedEquity();
  var eq = _coEqRaw();
  if (!proj || !eq) return null;
  var founderGrossC = Math.round(totalPaidC * Math.max(0, +eq.founderPct || 0) / 100);
  var familyPct = Math.max(0, Math.min(100, +eq.familyPct || 0));
  var familyGrossC = Math.min(Math.max(0, totalPaidC - founderGrossC),
    Math.round(totalPaidC * familyPct / 100));
  var remainderC = Math.max(0, totalPaidC - founderGrossC - familyGrossC);
  var holders = CO_NEW_HOLDER_KEYS.map(function (key) {
    var meta = null;
    CO_HOLDERS.forEach(function (h) { if (h.key === key) meta = h; });
    return { key: key, label: meta.label, pct: proj.pcts[key] || 0,
      shares: proj.shares[key] || 0, amountYuan: 0 };
  }).filter(function (h) { return h.pct > 0 && h.shares > 0; });
  var newPct = holders.reduce(function (a, h) { return a + h.pct; }, 0);
  if (!holders.length || newPct <= 0) return null;
  var amountYuan = Math.min(Math.round(totalYuan * newPct / 100),
    Math.floor(remainderC / 100));
  if (amountYuan <= 0) return null;
  var parts = _coLargestRemainder(holders.map(function (h) { return h.pct; }), amountYuan);
  holders.forEach(function (h, i) { h.amountYuan = parts[i]; });
  return { amountYuan: amountYuan, amountC: amountYuan * 100, holders: holders };
}
/* 计提：把新股东那份从其他股东应付里摘出来，单独记进新股东
 * 分红账户。现金在计提时还没付出去（分红执行处少划这一截），
 * 支付时再真扣。capSt 是分红执行处的账，摘出后其应付同步减。 */
function capopsRecordNewHolderDividend(plan, capSt) {
  if (!plan || _coNum(plan.amountYuan) == null || plan.amountYuan <= 0) return null;
  var amountYuan = Math.round(plan.amountYuan);
  var holders = (Array.isArray(plan.holders) ? plan.holders : []).map(function (h) {
    return { key: h.key, label: h.label, pct: h.pct, shares: h.shares,
      amountYuan: Math.round(+h.amountYuan || 0) };
  });
  var s = _coEnsure();
  if (!s) return null;
  if (capSt && _coNum(capSt.payablesC) != null) {
    capSt.payablesC = Math.max(0, Math.round(capSt.payablesC) - amountYuan * 100);
  }
  var div = s.newHolderDiv, day = _coDay();
  div.payableYuan += amountYuan;
  div.owedNotedYuan = 0;
  var who = holders.map(function (h) {
    return h.label + '（' + _coPctTxt(h.pct) + '%）应得 ' + _coMoney(h.amountYuan);
  }).join('、');
  div.entries.push({ day: day, kind: '计提', amountYuan: amountYuan,
    balanceAfterYuan: div.payableYuan, holders: holders,
    note: '公司分红里新股东那份单独计提：' + who + '。' });
  if (div.entries.length > 120) div.entries = div.entries.slice(div.entries.length - 120);
  s.lastDay = day;
  _coLog(s, day, '公司分红里新股东应得的 ' + _coMoney(amountYuan) + '（' + who +
    '）单独记进了新股东分红账户，应付余额 ' + _coMoney(div.payableYuan) +
    '，不再混进其他股东应付。这笔现金先留公司，支付时再真扣；员工持股信托与期权的分红不在这个账户里，不重复计算。', 0);
  _coBump();
  return { ok: true, amountYuan: amountYuan, amountC: amountYuan * 100,
    payableYuan: div.payableYuan, holders: holders,
    text: '新股东分红 ' + _coMoney(amountYuan) + ' 已单独计提，应付余额 ' + _coMoney(div.payableYuan) + '。' };
}
function _coPayNewHolderDiv(s, wantedYuan, day, quietOwed) {
  var div = s.newHolderDiv;
  var wanted = Math.min(Math.round(+wantedYuan || 0), div.payableYuan);
  if (wanted <= 0) return { paidYuan: 0, shortfallYuan: 0, changed: false };
  var cash = _coCash();
  var payAmt = cash == null ? 0 : Math.min(wanted, Math.floor(cash));
  var paid = 0, changed = false;
  if (payAmt > 0 && _coSpend(payAmt, '支付新股东分红')) {
    paid = payAmt;
    div.payableYuan -= paid;
    div.paidYuan += paid;
    if (div.payableYuan <= 0) div.owedNotedYuan = 0;
    div.entries.push({ day: day, kind: '支付', amountYuan: paid,
      balanceAfterYuan: div.payableYuan, holders: [],
      note: '支付新股东分红 ' + _coMoney(paid) + '，现金已真扣。' });
    _coLog(s, day, '支付了新股东分红 ' + _coMoney(paid) + '，现金已真扣，新股东分红账户应付余额 ' +
      _coMoney(div.payableYuan) + '，累计已付 ' + _coMoney(div.paidYuan) + '。', -paid);
    changed = true;
  }
  var shortfall = wanted - paid;
  if (shortfall > 0 && !(quietOwed && div.owedNotedYuan === shortfall)) {
    div.owedNotedYuan = shortfall;
    div.entries.push({ day: day, kind: '欠账', amountYuan: shortfall,
      balanceAfterYuan: div.payableYuan, holders: [],
      note: '现金不够支付新股东分红，仍欠 ' + _coMoney(shortfall) + '。' });
    _coLog(s, day, '新股东分红要付 ' + _coMoney(wanted) + '，可账上现金不够' +
      (paid > 0 ? '，先付了 ' + _coMoney(paid) : '') + '，仍欠 ' + _coMoney(shortfall) +
      '，记欠账明说，不假装付清了。现金宽裕了会在日界自动重试支付。', 0);
    _coFeed('新股东分红欠账', '新股东分红仍欠 ' + _coMoney(shortfall) + '，等现金宽裕在日界自动重试支付。');
    changed = true;
  }
  if (div.entries.length > 120) div.entries = div.entries.slice(div.entries.length - 120);
  if (changed) s.lastDay = Math.max(s.lastDay, day);
  return { paidYuan: paid, shortfallYuan: shortfall, changed: changed };
}
/* 亲手支付新股东分红：不填金额就付清全部应付；现金不够能付
 * 多少付多少，剩下的记欠账明说。 */
function capopsPayNewHolderDividend(amountYuan) {
  var peek = _coPeek();
  if (!peek || !peek.newHolderDiv || !(peek.newHolderDiv.payableYuan > 0)) {
    return { ok: false, reason: '新股东分红账户眼下没有应付余额，没有要付的。' };
  }
  var s = _coEnsure();
  var wanted = (_coNum(amountYuan) != null && amountYuan > 0)
    ? Math.min(Math.round(amountYuan), s.newHolderDiv.payableYuan)
    : s.newHolderDiv.payableYuan;
  var r = _coPayNewHolderDiv(s, wanted, _coDay(), false);
  _coBump();
  return { ok: r.paidYuan > 0, paidYuan: r.paidYuan, shortfallYuan: r.shortfallYuan,
    payableYuan: s.newHolderDiv.payableYuan, totalPaidYuan: s.newHolderDiv.paidYuan,
    text: r.shortfallYuan > 0
      ? '新股东分红付了 ' + _coMoney(r.paidYuan) + '，现金不够，仍欠 ' + _coMoney(r.shortfallYuan) + '，已记欠账。'
      : '新股东分红付了 ' + _coMoney(r.paidYuan) + '，应付余额 ' + _coMoney(s.newHolderDiv.payableYuan) + '。' };
}
function _coNewHolderDivView() {
  var s = _coPeek();
  var div = (s && s.newHolderDiv && typeof s.newHolderDiv === 'object') ? s.newHolderDiv : null;
  if (!div) return { payableYuan: 0, paidYuan: 0, entries: [] };
  return { payableYuan: Math.max(0, Math.round(+div.payableYuan || 0)),
    paidYuan: Math.max(0, Math.round(+div.paidYuan || 0)),
    entries: (Array.isArray(div.entries) ? div.entries : []).map(function (e) {
      return { day: e.day, kind: e.kind, amountYuan: e.amountYuan,
        balanceAfterYuan: e.balanceAfterYuan, note: e.note,
        holders: (Array.isArray(e.holders) ? e.holders : []).map(function (h) {
          return { key: h.key, label: h.label, pct: h.pct, shares: h.shares, amountYuan: h.amountYuan };
        }) };
    }) };
}

/* ================= 日界推进（幂等） ================= */
function capopsV255Tick(day) {
  var s = _coPeek();
  if (!s) return { ok: true, changed: false }; /* 没动过就零变化 */
  _coHeal(s);
  var sync = _coSyncEquity(s); /* 待写回的持股变动在日界补记一次 */
  var target = _coNum(day) != null ? Math.floor(day) : _coDay();
  if (target <= s.lastTickDay) return { ok: true, changed: !!(sync && sync.synced) };
  var changed = !!(sync && sync.synced);
  while (s.lastTickDay < target) {
    var d = s.lastTickDay + 1;
    s.bonds.forEach(function (b) { if (_coBondDay(s, b, d)) changed = true; });
    if (_coEsop2Day(s, d)) changed = true;
    if (s.newHolderDiv.payableYuan > 0 &&
        _coPayNewHolderDiv(s, s.newHolderDiv.payableYuan, d, true).changed) changed = true;
    s.lastTickDay = d;
  }
  s.lastDay = Math.max(s.lastDay, target);
  if (changed) _coBump();
  return { ok: true, changed: changed };
}

/* ================= 只读总览（不落键） ================= */
function capopsOverview() {
  var s = _coPeek();
  var val = _coValuation();
  var eq = _coEquity();
  var names = _coEmployees();
  var ov = {
    started: !!s,
    cashYuan: _coCash(),
    valuationYuan: val ? val.valuationYuan : null,
    valuationSource: val ? val.source : null,
    perShareC: val ? val.perShareC : null,
    baseShares: eq ? eq.baseShares : null,
    outstandingShares: eq ? eq.outstandingShares : null,
    founderPct: eq ? eq.founderPct : null,
    equity: _coEquityView(),
    employees: names,
    bonds: [], bondsOutstandingYuan: 0,
    buybacks: [], treasuryShares: 0, treasuryCostYuan: 0,
    cancelledShares: 0, totalBoughtShares: 0, convertedShares: 0,
    esop2: null, newHolderDiv: _coNewHolderDivView(), log: []
  };
  if (s) {
    ov.bonds = s.bonds.map(function (b) {
      return { id: b.id, principalYuan: b.principalYuan, issueDay: b.issueDay,
        maturityDay: b.maturityDay, couponRate: b.couponRate, convPriceC: b.convPriceC,
        nextCouponDay: b.nextCouponDay, status: b.status,
        couponPaidYuan: b.couponPaidYuan, couponOwedYuan: b.couponOwedYuan,
        convertedShares: b.convertedShares, settledYuan: b.settledYuan };
    });
    ov.bondsOutstandingYuan = _coBondsOutstanding(s);
    ov.buybacks = s.buybacks.map(function (x) {
      return { id: x.id, day: x.day, shares: x.shares, priceC: x.priceC, costYuan: x.costYuan };
    });
    ov.treasuryShares = s.treasuryShares;
    ov.treasuryCostYuan = s.treasuryCostYuan;
    ov.cancelledShares = s.cancelledShares;
    ov.totalBoughtShares = s.totalBoughtShares;
    ov.convertedShares = s.convertedShares;
    if (s.esop2) {
      var e = s.esop2;
      ov.esop2 = { setupDay: e.setupDay, poolShares: e.poolShares, priceC: e.priceC,
        subscribedShares: e.subscribedShares,
        availableShares: Math.max(0, e.poolShares - e.subscribedShares),
        treasuryBackedShares: e.treasuryBackedShares,
        totalSubscribedYuan: e.totalSubscribedYuan,
        totalRepurchasedYuan: e.totalRepurchasedYuan, leftCount: e.leftCount,
        lockUntilDay: e.setupDay + CAPOPS_PARAMS.esop2LockDays,
        members: e.members.map(function (m) {
          return { name: m.name, shares: m.shares, paidYuan: m.paidYuan,
            unlockedShares: m.unlockedShares, status: m.status };
        }) };
    }
    ov.log = s.log.slice();
  }
  return ov;
}
/* 持股结构视图（只读）：各股东份额/占比/变动记录。
 * 读不到标暂无不编数；占比由整数份额算、合计恒 100。 */
function _coEquityView() {
  var proj = _coProjectedEquity();
  if (!proj) {
    return { available: false, totalShares: null, outstandingShares: null,
      holders: [], totalPct: null, founderPct: null, familyPct: null,
      controlWarning: false, controlNear: false, history: [],
      note: '持股账眼下读不到（暂无），各股东份额先标暂无。' };
  }
  var kinds = ['转股', '回购', '注销', '划转', '二期认购'];
  var hist = (proj.eq && Array.isArray(proj.eq.history)) ? proj.eq.history : [];
  return { available: true, totalShares: proj.totalShares,
    outstandingShares: proj.outstandingShares,
    treasuryShares: proj.shares.treasury || 0,
    holders: proj.holders,
    totalPct: Math.round(proj.holders.reduce(function (sum, h) { return sum + h.pct; }, 0) * 10000) / 10000,
    founderPct: proj.founderPct, familyPct: proj.familyPct,
    controlWarning: proj.controlWarning, controlNear: proj.controlNear,
    pending: proj.pending,
    history: hist.filter(function (x) { return x && kinds.indexOf(x.kind) >= 0; })
      .map(function (x) { return { day: x.day, kind: x.kind, note: x.note,
        shares: x.shares != null ? x.shares : null,
        totalSharesAfter: x.totalSharesAfter != null ? x.totalSharesAfter : null,
        founderPctAfter: x.founderPctAfter != null ? x.founderPctAfter : null }; }),
    note: '' };
}

/* ================= 界面 ================= */
function capopsHTML() {
  var ov = capopsOverview();
  var h = '<div class="capops-card">';
  h += '<h3>可转债、股份回购与员工持股二期</h3>';
  h += '<p>三件事都由你亲手开，不开就什么都不动。';
  if (ov.valuationYuan != null) {
    h += '眼下公司估值 ' + _coMoney(ov.valuationYuan) + '（' + _coEsc(ov.valuationSource) + '），总份额 ' +
      ov.baseShares.toLocaleString('en-US') + ' 份，每份约 ' + _coPrice(ov.perShareC) +
      (ov.founderPct != null ? '，创始人持股 ' + _coPctTxt(ov.founderPct) + '%' : '') + '。';
  } else {
    h += '公司估值眼下暂无，转股价、回购价、认购价都定不下来，先有一份企业估值报告再来办这三件事。';
  }
  h += '</p>';

  h += '<h4>可转债</h4>';
  h += '<p>发行可转债，钱先真进公司账，票面年息 1.2%，比普通公司债约 4.2% 便宜——便宜是因为债主将来能按事先定好的转股价换成公司份额。期限三年，每半年付一次息；满半年后可转股，到期由你定转股还是还本，到期前也可付 3% 溢价提前赎回。转股时新份额写进持股结构，债主成为新股东，原股东占比被摊薄，创始人跌破 51% 会明示控股风险；公司还没上市，这份份额不能拿去市场上买卖。</p>';
  if (ov.valuationYuan != null) {
    h += '<p>' + CAPOPS_PARAMS.cbTiersYuan.map(function (amt) {
      return '<button onclick="GAME.mut.capops.issueBond(' + amt + ')">发行 ' + _coMoney(amt) + ' 可转债</button>';
    }).join(' ') + '</p>';
  }
  if (ov.bonds.length) {
    h += '<ul>';
    ov.bonds.slice(-8).reverse().forEach(function (b) {
      h += '<li>' + _coMoney(b.principalYuan) + ' 可转债，第 ' + b.maturityDay + ' 天到期，转股价每份 ' +
        _coPrice(b.convPriceC) + '，' + _coEsc(b.status) +
        (b.couponOwedYuan > 0 ? '，欠息 ' + _coMoney(b.couponOwedYuan) : '') +
        (b.status === '已转股' ? '，转出 ' + b.convertedShares.toLocaleString('en-US') + ' 份' : '');
      if (b.status === '存续' || b.status === '到期待处理') {
        h += ' <button onclick="GAME.mut.capops.convertBond(\'' + _coEsc(b.id) + '\')">转股</button>';
        if (b.status === '存续') {
          h += ' <button onclick="GAME.mut.capops.redeemBond(\'' + _coEsc(b.id) + '\')">提前赎回（付 103%）</button>';
        } else {
          h += ' <button onclick="GAME.mut.capops.repayBond(\'' + _coEsc(b.id) + '\')">到期还本</button>';
        }
      }
      h += '</li>';
    });
    h += '</ul>';
  } else {
    h += '<p>还没有发行过可转债。</p>';
  }

  h += '<h4>股份回购</h4>';
  h += '<p>按估值折出的每份价格用公司现金、按各股东现有份额比例买回份额，记为库存股并写进持股结构；累计买回不超过总份额的一成。库存股可以注销——总份额真变少、占比重算，往后算每股收益、每股净资产时分母按扣除库存股后的份额算，同一笔利润摊到每份上就厚些；也可以划给员工持股计划二期，转到二期名下。</p>';
  if (ov.valuationYuan != null) {
    h += '<p><button onclick="GAME.mut.capops.buyback(10000)">按每份 ' + _coPrice(ov.perShareC) + ' 回购 10,000 份</button></p>';
  }
  h += '<p>库存股眼下 ' + ov.treasuryShares.toLocaleString('en-US') + ' 份' +
    (ov.treasuryShares > 0 ? '（买回共花了 ' + _coMoney(ov.treasuryCostYuan) + '）' : '') +
    '，累计注销 ' + ov.cancelledShares.toLocaleString('en-US') + ' 份。</p>';
  if (ov.treasuryShares > 0) {
    h += '<p><button onclick="GAME.mut.capops.cancelTreasury(' + ov.treasuryShares + ')">注销全部库存股</button>';
    if (ov.esop2) {
      h += ' <button onclick="GAME.mut.capops.allocateTreasuryToEsop2(' + ov.treasuryShares + ')">全部划给员工持股二期</button>';
    }
    h += '</p>';
  }

  h += '<h4>员工持股计划二期</h4>';
  h += '<p>这是第二期，与先前的期权（要另外出钱行权才成份额）、与员工持股信托（信托持有、按信托份额分红）是三笔不同的账，不重复计算。员工出钱认购，钱真进公司账，认购份额先用划进来的库存股顶、顶不住的才新发进持股结构；锁定期一年，之后分三批解锁；离职时公司按原认购价把份额买回，份额回池仍记在二期名下。</p>';
  if (!ov.esop2) {
    if (ov.valuationYuan != null) {
      h += '<p>设立费 ' + _coMoney(CAPOPS_PARAMS.esop2SetupFeeYuan) + '，池子 ' +
        CAPOPS_PARAMS.esop2PoolDefaultShares.toLocaleString('en-US') + ' 份，认购价为每份估值价的八折。</p>';
      h += '<p><button onclick="GAME.mut.capops.setupEsop2({poolShares:' +
        CAPOPS_PARAMS.esop2PoolDefaultShares + '})">设立员工持股计划二期</button></p>';
    }
  } else {
    var e = ov.esop2;
    h += '<p>二期池子 ' + e.poolShares.toLocaleString('en-US') + ' 份，认购价每份 ' + _coPrice(e.priceC) +
      '，已认购 ' + e.subscribedShares.toLocaleString('en-US') + ' 份，还剩 ' +
      e.availableShares.toLocaleString('en-US') + ' 份' +
      (e.treasuryBackedShares > 0 ? '（其中 ' + e.treasuryBackedShares.toLocaleString('en-US') + ' 份是划进来的库存股）' : '') +
      '，锁定期到第 ' + e.lockUntilDay + ' 天，认购款共进账 ' + _coMoney(e.totalSubscribedYuan) + '。</p>';
    if (ov.employees && ov.employees.length) {
      ov.employees.slice(0, 4).forEach(function (name) {
        h += '<div>' + _coEsc(name) + ' <button onclick="GAME.mut.capops.subscribeEsop2(\'' +
          _coEsc(name) + '\',10000)">认购 10,000 份</button></div>';
      });
    } else {
      h += '<p>在职员工名单眼下暂无，认购先办不了。</p>';
    }
    if (e.members.length) {
      h += '<ul>';
      e.members.slice(-8).forEach(function (m) {
        h += '<li>' + _coEsc(m.name) + ' 持有 ' + m.shares.toLocaleString('en-US') + ' 份，已解锁 ' +
          m.unlockedShares.toLocaleString('en-US') + ' 份，' + _coEsc(m.status) + '</li>';
      });
      h += '</ul>';
    }
  }

  h += '<h4>持股结构</h4>';
  if (!ov.equity || !ov.equity.available) {
    h += '<p>持股账眼下暂无，各股东份额与占比先标暂无，不编数。</p>';
  } else {
    var evw = ov.equity;
    h += '<p>总份额 ' + evw.totalShares.toLocaleString('en-US') + ' 份' +
      (evw.treasuryShares > 0 ? '，其中库存股 ' + evw.treasuryShares.toLocaleString('en-US') +
        ' 份，算每股收益、每股净资产时分母按 ' + evw.outstandingShares.toLocaleString('en-US') + ' 份算' : '') +
      '。转股、回购、注销、划转都会写进这张表，分红按表里的占比分。</p>';
    if (evw.controlWarning) {
      h += '<p>提醒：创始人持股 ' + _coPctTxt(evw.founderPct) + '%，已跌破 51% 控股线，重大事项表决与再融资摊薄时要格外当心。</p>';
    } else if (evw.controlNear) {
      h += '<p>提醒：创始人持股 ' + _coPctTxt(evw.founderPct) + '%，离 51% 控股线不远了。</p>';
    }
    h += '<table><tr><th>股东</th><th>份额</th><th>占比</th></tr>';
    evw.holders.forEach(function (holder) {
      if (!holder.shares) return;
      h += '<tr><td>' + _coEsc(holder.label) + '</td><td>' + holder.shares.toLocaleString('en-US') +
        ' 份</td><td>' + _coPctTxt(holder.pct) + '%</td></tr>';
    });
    h += '<tr><td>合计</td><td>' + evw.totalShares.toLocaleString('en-US') + ' 份</td><td>100%</td></tr></table>';
    if (evw.history.length) {
      h += '<ul>';
      evw.history.slice(-8).reverse().forEach(function (x) {
        h += '<li>第 ' + _coEsc(x.day) + ' 天 · ' + _coEsc(x.kind) + '：' + _coEsc(x.note) + '</li>';
      });
      h += '</ul>';
    } else {
      h += '<p>还没有转股、回购、注销或划转的变动记录。</p>';
    }
  }

  h += '<h4>新股东分红账户</h4>';
  h += '<p>转股进来的新股东、员工持股计划二期应得的分红单独记在这个账户，不混进其他股东应付。分红时先计提、现金先留公司，支付时真扣现金；应付余额会在日界自动支付，现金不够记欠账明说、等现金宽裕重试，也可以亲手提前支付。员工持股信托与期权的分红不在这个账户里，不重复计算。</p>';
  var nhd = ov.newHolderDiv || { payableYuan: 0, paidYuan: 0, entries: [] };
  h += '<p>应付余额 ' + _coMoney(nhd.payableYuan) + '，累计已付 ' + _coMoney(nhd.paidYuan) + '。</p>';
  if (nhd.payableYuan > 0) {
    h += '<p><button onclick="GAME.mut.capops.payNewHolderDividend()">支付新股东分红 ' + _coMoney(nhd.payableYuan) + '</button></p>';
  }
  if (nhd.entries.length) {
    h += '<ul>';
    nhd.entries.slice(-8).reverse().forEach(function (e) {
      h += '<li>第 ' + _coEsc(e.day) + ' 天 · ' + _coEsc(e.kind) + ' ' + _coMoney(e.amountYuan) +
        '，应付余额 ' + _coMoney(e.balanceAfterYuan) + '。' + _coEsc(e.note) + '</li>';
    });
    h += '</ul>';
  } else {
    h += '<p>还没有新股东分红的记录。转股或二期认购之后再分红，新股东那份会单列在这里。</p>';
  }

  h += '<h4>往来记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。发行、付息、转股、回购、认购的每一笔都会记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (entry) {
      h += '<li>第 ' + _coEsc(entry.day) + ' 天：' + _coEsc(entry.text) + '</li>';
    });
    h += '</ul>';
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册 ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.capopsOverview) GAME.sel.capopsOverview = capopsOverview;
    if (GAME.sel && !GAME.sel.capopsEquityView) GAME.sel.capopsEquityView = _coEquityView;
    if (GAME.sel && !GAME.sel.capopsEquitySplit) GAME.sel.capopsEquitySplit = capopsEquitySplit;
    if (GAME.sel && !GAME.sel.capopsNewHolderDivView) GAME.sel.capopsNewHolderDivView = _coNewHolderDivView;
    if (GAME.mut && !GAME.mut.capops) {
      GAME.mut.capops = { issueBond: capopsIssueBond, convertBond: capopsConvertBond,
        repayBond: capopsRepayBond, redeemBond: capopsRedeemBond,
        buyback: capopsBuyback, cancelTreasury: capopsCancelTreasury,
        allocateTreasuryToEsop2: capopsAllocateTreasuryToEsop2,
        setupEsop2: capopsSetupEsop2, subscribeEsop2: capopsSubscribeEsop2,
        esop2Leave: capopsEsop2Leave, payNewHolderDividend: capopsPayNewHolderDividend,
        tick: capopsV255Tick };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/capops.js，store.js 之后即可（全守卫）。
 *    全局名：CAPOPS_PARAMS / capops* 函数 / capopsV255Tick /
 *    capopsRestore / capopsHTML / capopsOverview。
 * 2) 日界 tick：在日界推进处调 capopsV255Tick(day)（幂等；玩家没
 *    动过时零变化）。可转债半年付息与欠息补付、到期转待处理、
 *    二期分批解锁与离职回购重试都在里面；到期转股还是还本等
 *    老板亲手选，tick 不替他选、不自动扣本金。
 * 3) save.js 恢复段（format 仍为 1，已有接线）：capital 先恢复、
 *    capops 后恢复并调 capopsRestore()；旧档此前未写回持股的
 *    转股/回购/注销/划转在 restore 时按 equityApplied 差额
 *    补记一次，重复恢复不重放（防双计、防串档）。新增字段都
 *    在既有键内：capops.equityApplied / esop2IssuedShares，
 *    equityStruct.shares / totalShares / bondholderPct /
 *    treasuryPct / esop2Pct。
 * 4) 界面挂载：财务或总览拼 capopsHTML()；按钮 onclick 直调
 *    GAME.mut.capops.*（issueBond / convertBond / repayBond /
 *    redeemBond / buyback / cancelTreasury /
 *    allocateTreasuryToEsop2 / setupEsop2 / subscribeEsop2 /
 *    esop2Leave），宿主在调用后重渲染本卡片，失败时把返回的
 *    reason 显示给老板。按钮上的预设数（发行三档、回购与认购
 *    各 10,000 份、二期池子 100,000 份）只是按钮上的数，函数
 *    本身接受任意合规数额。
 * 5) 持股事实源 GAME.state.capital.equityStruct：转股/回购/
 *    注销/划转/二期认购新发都真实写回它（整数份额 eq.shares
 *    + 各占比 + regCapitalC + history 留痕），分红读新
 *    founderPct、估值每份价读新总份额（扣库存股），全账
 *    一致不双计。v2.57 新股东单列：估值报告拆分读
 *    capopsEquitySplit(equityC)（逐股东单列、余项明示、合计
 *    对平，读不到标暂无）；分红执行处守卫调
 *    capopsNewHolderDividendPlan + capopsRecordNewHolderDividend
 *    把新股东那份摘进 capops.newHolderDiv 单独账户，支付走
 *    GAME.mut.capops.payNewHolderDividend / 日界自动重试，
 *    现金不够记欠账。估值读 valuation.reports 最近一份股权价值
 *    （没有报告时才请 capGroupValuationC）、员工名单读
 *    employees.list；读不到分别拒绝/标暂无，持股账读不到时
 *    变动先记本域、读得到时补记。与期权池/已行权持股、员工
 *    持股信托三笔账互不重复。持股视图入口 capopsOverview()
 *    的 equity 字段 / GAME.sel.capopsEquityView()。 */
