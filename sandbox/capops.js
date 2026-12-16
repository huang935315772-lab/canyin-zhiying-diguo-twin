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
 *  5) 新股东分红代扣个税（v2.58）：新股东分红计提改税后
 *     口径——分红时按 20% 代扣个人所得税（与创始人分红、
 *     演讲出场费同一口径），税款随分红现金一并划出并记
 *     代缴账（本域累计代扣/待缴 + 资本账 taxPayableC），
 *     应付账户只记税后到手额；税前/代扣/到手三数逐笔
 *     对平，界面明示。现金不够记欠账口径与既有一致；
 *     没有新股东时分红与从前完全一致。
 *
 *  6) 新股东沟通与关系（v2.58）：新股东关系分（满分 100，
 *     入账时 60）。沟通拜访、业绩通报、说明会都要真花钱、
 *     真耗时（办完前不能再办下一轮，同一件事有间隔），
 *     办了关系分涨、久不沟通慢慢掉。关系差到异议线以下，
 *     新股东会提异议（要求说明，或暂缓追加投入）：异议没
 *     化解前，新的可转债发行、股份回购、二期设立先停一停
 *     并明说；把关系维护回来异议才解除。关系好时新股东
 *     支持后续资本运作，可转债合计上限放宽到估值的 55%
 *     并明示。每一轮沟通与异议都留档。没有新股东时这套
 *     不启动、不落键。
 *
 *  7) 估值拆分基准日快照（v2.58）：估值报告生成时把基准日
 *     持股留一份记录随报告保存（capopsEquitySnapshot），
 *     拆分按基准日持股算、之后持股变动不改旧报告的表，
 *     界面明示基准日；旧报告没留这份记录的，如实标注
 *     按眼下持股拆分。
 *
 *  8) 新股东分户关系（v2.59）：转股股东与员工持股计划二期
 *     分开记关系分，各自入账 60 分，沟通分别花钱、分别
 *     耗时，久不沟通与分红欠账分别掉分，异议逐户提、
 *     逐户解除、逐户留档。任一户掉到 40 分以下提异议，
 *     除发可转债、股份回购、设立二期外，大额投资、
 *     收购交割与分红方案也先停（capopsHolderMajorGate，
 *     与董事会表决那道守卫并排核对；没立董事会时董事会
 *     那边照旧放行、不另设表决，异议这边照旧拦）。可转债
 *     上限放宽只按转股股东这一户判并明示，二期关系再好
 *     也不算进那条上限。旧档两户共用一本关系账的迁移：
 *     只有一户在册时那一户整本承下；两户都在册时旧关系
 *     分、异议、沟通间隔两户各承一份（不增不减），旧记录
 *     两户各留一份并加一条分户记录，旧沟通花费记在分户
 *     前的账上不重复算；一户都不在册时旧账先原样留着，
 *     等哪一户在册再承，不丢档。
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
  newHolderDivTaxRate: 0.20,   // 新股东分红代扣个税 20%（与创始人分红同一口径）
  relInitialScore: 60,         // 新股东入账时关系分
  relObjectionBelow: 40,       // 低于此分提异议
  relResolveAt: 45,            // 维护回此分异议解除（说明会答复「要求说明」到 40 即可）
  relSupportAt: 70,            // 达到此分新股东支持后续资本运作
  relDecayEveryDays: 30,       // 久不沟通：每满 30 天关系分掉一截
  relDecayPoints: 3,
  relOwedDividendPenalty: 5,   // 新股东分红欠账记下时关系分掉一截
  relSupportCbCapRatio: 0.55,  // 转股股东户关系好时可转债合计上限放宽到估值 55%（平常一半，只看这一户）
  relMajorInvestYuan: 500000,  // 异议扩围的大额投资线（与董事会重大事项投资线同数）
  relActions: {                // 沟通动作：真花钱、真耗时，同一件事有间隔
    call:    { label: '沟通拜访', costYuan: 20000, days: 1, gain: 4, cooldownDays: 7,
               desc: '登门或约饭聊一聊近况，听听对方的想法。' },
    briefing: { label: '业绩通报', costYuan: 30000, days: 2, gain: 6, cooldownDays: 30,
               desc: '把本期经营情况整理成文，正式通报过去。' },
    meeting: { label: '说明会', costYuan: 80000, days: 3, gain: 9, cooldownDays: 45,
               desc: '请对方到公司开说明会，账目与打算当面讲清、答疑。' }
  },
  logCap: 60
};

/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _coDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _coState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _coDay() { var st = _coState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _coNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
/* 公司挂牌上市后，股份增减走上市公司那套规矩（回购注销、定向
 * 增发、可转债转股都有价格底线、限售、停牌与窗口期拦截）：上市前
 * 这套资本运作的旧入口再改股权，会绕过那些拦截、还会把公众股与
 * 定增认购股东的占比冲掉。上市后只许现金了结旧账（旧可转债还本/
 * 提前赎回、二期离职回购、新股东分红支付），不再新发/转股/回购。 */
function _coListed() {
  var st = _coState();
  var L = st && st.capital && st.capital.listed;
  return !!(L && L.listed && L.code && L.sharesTotal > 0);
}
function _coListedGuard(what) {
  if (!_coListed()) return null;
  return { ok: false, reason: '公司已经挂牌上市，' + what
    + '要走上市公司那套规矩（回购注销、定向增发、可转债都在上市公司界面办，价格、限售、停牌与窗口期都有拦截）；上市前这套旧入口不再改股权，旧账的还本、赎回与分红支付照常办。' };
}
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
/* 拼进按钮 onclick 单引号里的名字：引号与反斜杠先躲开。 */
function _coJsStr(s) {
  return _coEsc(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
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
      esop2: null, holderRel: null,
      newHolderDiv: { payableYuan: 0, paidYuan: 0, owedNotedYuan: 0,
        grossAccruedYuan: 0, taxWithheldYuan: 0, taxPayableYuan: 0, entries: [] },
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
    return { payableYuan: 0, paidYuan: 0, owedNotedYuan: 0,
      grossAccruedYuan: 0, taxWithheldYuan: 0, taxPayableYuan: 0, entries: [] };
  }
  ['payableYuan', 'paidYuan', 'owedNotedYuan', 'taxWithheldYuan', 'taxPayableYuan'].forEach(function (k) {
    if (_coNum(d[k]) == null || d[k] < 0) d[k] = 0;
    d[k] = Math.round(d[k]);
  });
  /* 旧档没有税前累计：旧计提是税前额直接进应付，税前累计按
   * 应付加已付补，代扣按零，不追溯扣旧账的税。 */
  if (_coNum(d.grossAccruedYuan) == null || d.grossAccruedYuan < 0) {
    d.grossAccruedYuan = d.payableYuan + d.paidYuan + d.taxWithheldYuan;
  }
  d.grossAccruedYuan = Math.round(d.grossAccruedYuan);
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
    /* 税前/代扣/到手三数：旧记录没有时按税前等于到手、代扣零补 */
    ['grossYuan', 'taxYuan', 'netYuan'].forEach(function (k) {
      if (_coNum(e[k]) == null || e[k] < 0) e[k] = (k === 'taxYuan' ? 0 : e.amountYuan);
      e[k] = Math.round(e[k]);
    });
    if (!Array.isArray(e.holders)) e.holders = [];
    e.holders = e.holders.filter(function (h) { return h && typeof h === 'object' && typeof h.label === 'string'; });
    e.holders.forEach(function (h) {
      ['amountYuan', 'grossYuan', 'taxYuan', 'netYuan'].forEach(function (k) {
        if (_coNum(h[k]) == null || h[k] < 0) h[k] = (k === 'taxYuan' ? 0 : Math.round(+h.amountYuan || 0));
        h[k] = Math.round(h[k]);
      });
    });
    if (typeof e.note !== 'string') e.note = '';
  });
  if (d.entries.length > 120) d.entries = d.entries.slice(d.entries.length - 120);
  return d;
}
function _coHealRelAccount(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  if (_coNum(r.score) == null) r.score = CAPOPS_PARAMS.relInitialScore;
  r.score = Math.max(0, Math.min(100, Math.round(r.score)));
  if (_coNum(r.sinceDay) == null) r.sinceDay = _coDay();
  if (_coNum(r.lastContactDay) == null) r.lastContactDay = r.sinceDay;
  if (_coNum(r.busyUntilDay) == null) r.busyUntilDay = 0;
  if (_coNum(r.totalSpentYuan) == null || r.totalSpentYuan < 0) r.totalSpentYuan = 0;
  r.totalSpentYuan = Math.round(r.totalSpentYuan);
  if (!r.lastActionDay || typeof r.lastActionDay !== 'object' || Array.isArray(r.lastActionDay)) r.lastActionDay = {};
  Object.keys(CAPOPS_PARAMS.relActions).forEach(function (k) {
    if (_coNum(r.lastActionDay[k]) == null) delete r.lastActionDay[k];
  });
  if (r.objection && (typeof r.objection !== 'object' || Array.isArray(r.objection) ||
      ['要求说明', '暂缓追加投入'].indexOf(r.objection.kind) < 0)) r.objection = null;
  if (r.objection) {
    if (_coNum(r.objection.day) == null) r.objection.day = _coDay();
    if (typeof r.objection.note !== 'string') r.objection.note = '';
    if (_coNum(r.objection.resolvedDay) == null) r.objection.resolvedDay = null;
    if (r.objection.resolvedDay != null) r.objection = null; /* 已化解的不再挂着 */
  }
  if (!Array.isArray(r.records)) r.records = [];
  r.records = r.records.filter(function (x) {
    return x && typeof x === 'object' && typeof x.text === 'string';
  });
  r.records.forEach(function (x) {
    if (_coNum(x.day) == null) x.day = _coDay();
    if (typeof x.kind !== 'string') x.kind = '';
    if (typeof x.holderKey !== 'string') delete x.holderKey;
    ['costYuan', 'scoreAfter'].forEach(function (k) {
      if (_coNum(x[k]) == null) x[k] = 0;
      x[k] = Math.round(x[k]);
    });
  });
  if (r.records.length > 60) r.records = r.records.slice(r.records.length - 60);
  return r;
}
/* 关系账分户自愈与旧档迁移（只在动手/日界/恢复时跑，只读
 * 视图走 _coRelAccounts 投影、不落键）：新档是两户各一本
 * { bondholder, esop2 }；旧档是两户共用的一本（带 score）。
 * 迁移见文件头第 8 条：一户在册整本承下，两户在册各承一份，
 * 一户不在册旧账原样留着等承接，不丢档、不重复算花费。 */
function _coHealHolderRel(s) {
  var raw = s.holderRel;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { s.holderRel = null; return null; }
  var box;
  if (raw.bondholder !== undefined || raw.esop2 !== undefined || raw.legacy !== undefined) {
    box = { bondholder: _coHealRelAccount(raw.bondholder),
      esop2: _coHealRelAccount(raw.esop2),
      legacySpentYuan: (_coNum(raw.legacySpentYuan) == null || raw.legacySpentYuan < 0)
        ? 0 : Math.round(raw.legacySpentYuan),
      migratedDay: _coNum(raw.migratedDay) == null ? null : raw.migratedDay };
    if (raw.legacy) {
      var oldPending = _coHealRelAccount(raw.legacy);
      if (oldPending) _coDistributeLegacyRel(box, oldPending, s, _coDay());
    }
  } else {
    var old = _coHealRelAccount(raw);
    if (!old) { s.holderRel = null; return null; }
    box = { bondholder: null, esop2: null, legacySpentYuan: 0, migratedDay: null };
    _coDistributeLegacyRel(box, old, s, _coDay());
  }
  if (box.legacyPending) { box.legacy = box.legacyPending; delete box.legacyPending; }
  s.holderRel = (box.bondholder || box.esop2 || box.legacy) ? box : null;
  return s.holderRel;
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
  _coHealHolderRel(s); /* 旧档无此键为 null；旧共用账在此分户迁移，有新股东时才懒建 */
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
  if (!eq) return null;
  var s = _coPeek();
  var d = s ? _coPendingDeltas(s) : _coPendingDeltas(null);
  /* 上市后读数以上市公司股权账为准（含公众股与定增认购股东）：
   * 旧整数份额账没有这两户，拿它归一化会把创始人占比冲高；
   * 旧账待写回量也不再叠加投影，免得同一屏两个占比打架。 */
  if (_coListed()) {
    var st0 = _coState();
    var total0 = Math.round(st0.capital.listed.sharesTotal);
    var pcts0 = {}, shares0 = {};
    CO_HOLDERS.forEach(function (h) {
      var pv = _coNum(eq[h.pct]);
      pcts0[h.key] = pv == null ? 0 : Math.max(0, Math.min(100, pv));
      shares0[h.key] = Math.round(total0 * pcts0[h.key] / 100);
    });
    var holders0 = CO_HOLDERS.map(function (h) {
      return { key: h.key, label: h.label, shares: shares0[h.key], pct: pcts0[h.key] };
    });
    [['public', 'publicPct', '公众股东'], ['placement', 'placementPct', '定向增发认购股东']]
      .forEach(function (x) {
        var pv = _coNum(eq[x[1]]);
        pcts0[x[0]] = pv == null ? 0 : Math.max(0, Math.min(100, pv));
        shares0[x[0]] = Math.round(total0 * pcts0[x[0]] / 100);
        if (pcts0[x[0]] > 0) holders0.push({ key: x[0], label: x[2],
          shares: shares0[x[0]], pct: pcts0[x[0]] });
      });
    return { eq: eq, totalShares: total0, shares: shares0,
      holders: holders0, pcts: pcts0, pending: d,
      outstandingShares: total0 - (shares0.treasury || 0),
      founderPct: pcts0.founder, familyPct: pcts0.family,
      controlWarning: pcts0.founder < CAPOPS_PARAMS.founderControlPct,
      controlNear: pcts0.founder >= CAPOPS_PARAMS.founderControlPct &&
        pcts0.founder < CAPOPS_PARAMS.founderWarnPct };
  }
  var base = _coSharesFromEq(eq);
  if (!base) return null;
  var applied = _coHasPending(d)
    ? _coApplyDeltas(base.shares, base.total, d)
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
  /* 上市后持股结构以上市公司股权账为准（含公众股与定增认购
   * 股东）：旧账待写回量不再写回，免得把这两户占比冲掉、创始人
   * 占比虚增。待写回量留账上明示，不落股权。 */
  if (_coListed()) return { synced: false, pending: d, listed: true };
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
  return (s && Array.isArray(s.bonds) ? s.bonds : []).reduce(function (sum, b) {
    return sum + ((b && (b.status === '存续' || b.status === '到期待处理') &&
      _coNum(b.principalYuan) != null) ? b.principalYuan : 0);
  }, 0);
}

/* ================= 1) 可转债发行 ================= */
function capopsIssueBond(amountYuan) {
  var _listedGuard = _coListedGuard('发行可转债');
  if (_listedGuard) return _listedGuard;
  var amount = Math.round(+amountYuan || 0);
  if (amount < CAPOPS_PARAMS.cbMinYuan || amount > CAPOPS_PARAMS.cbMaxYuan) {
    return { ok: false, reason: '一笔可转债要在 ' + _coMoney(CAPOPS_PARAMS.cbMinYuan) + ' 到 ' +
      _coMoney(CAPOPS_PARAMS.cbMaxYuan) + ' 之间。' };
  }
  var relGate = _coRelGate();
  if (relGate) return { ok: false, reason: relGate };
  if (_coPeek()) _coSyncEquity(_coEnsure()); /* 先补记此前待写回的，再按新总份额定价 */
  var val = _coValuation();
  if (!val) {
    return { ok: false, reason: '公司估值与持股账眼下读不到（暂无），转股价定不下来，这笔可转债先不发行。先有一份企业估值报告再来。' };
  }
  var peek = _coPeek();
  var outstanding = peek ? _coBondsOutstanding(peek) : 0;
  var support = capopsHolderSupport();
  var capRatio = support.cbCapRatio;
  var cap = Math.floor(val.valuationYuan * capRatio);
  if (outstanding + amount > cap) {
    return { ok: false, reason: '未了结的可转债已经有 ' + _coMoney(outstanding) + '，再发这笔就超过' +
      (support.cbCapRatio > CAPOPS_PARAMS.cbCapValuationRatio
        ? '上限（' + _coMoney(cap) + '，公司估值的 55%，这已经是转股股东这一户关系好、支持下放宽过的上限）'
        : '公司估值的一半（' + _coMoney(cap) + '）') +
      '了。' + support.cbCapNote +
      '债主将来全转成份额，原股东会被摊薄太多，这笔先不发行。' };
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
    _coMoney(couponHalf) + '，' + _coDateTxt(bond.maturityDay) + '到期。转股价定为每份 ' + _coPrice(convPriceC) +
    '（按' + val.source + '的每份 ' + _coPrice(val.perShareC) + ' 上浮两成），满半年后债主可按这个价换成公司份额。' +
    (support.cbCapRatio > CAPOPS_PARAMS.cbCapValuationRatio
      ? '转股股东这一户关系不错、支持这次发行，未了结可转债上限按公司估值的 55% 算（放宽只看转股股东这一户，员工持股计划二期那一户不算进这条上限）。' : ''), amount);
  _coBump();
  return { ok: true, bond: bond, couponHalfYuan: couponHalf,
    cbCapRatio: capRatio, cbCapBasis: 'bondholder', cbCapNote: support.cbCapNote,
    text: '可转债发行了：' + _coMoney(amount) + ' 已进账，年息 1.2%，每半年付息 ' + _coMoney(couponHalf) +
      '，' + _coDateTxt(bond.maturityDay) + '到期；转股价每份 ' + _coPrice(convPriceC) + '。' +
      (support.cbCapRatio > CAPOPS_PARAMS.cbCapValuationRatio ? support.cbCapNote : '') };
}
function _coFindBond(s, bondId) {
  if (!s) return null;
  for (var i = 0; i < s.bonds.length; i++) if (s.bonds[i].id === bondId) return s.bonds[i];
  return null;
}
/* 转股：新份额真实写回持股结构，债主入账为新股东，原股东等比摊薄。 */
function capopsConvertBond(bondId, opts) {
  var _listedGuard = _coListedGuard('可转债转股');
  if (_listedGuard) return _listedGuard;
  var peek = _coPeek();
  var bond = _coFindBond(peek, bondId);
  if (!bond) return { ok: false, reason: '没有这笔可转债。' };
  if (bond.status !== '存续' && bond.status !== '到期待处理') {
    return { ok: false, reason: '这笔可转债已经' + bond.status + '，不能再转股。' };
  }
  var day = _coDay();
  if (day < bond.issueDay + CAPOPS_PARAMS.cbConvertFromDays) {
    return { ok: false, reason: '这笔可转债要满半年（' + _coDateTxt((bond.issueDay + CAPOPS_PARAMS.cbConvertFromDays)) + '）后才能转股，眼下先付息等着。' };
  }
  var shares = Math.floor(bond.principalYuan * 100 / bond.convPriceC);
  if (shares <= 0) return { ok: false, reason: '本金按转股价折不出一份，先不转。' };
  var _convGate = _coFounderGate('equity', bond.principalYuan, opts);
  if (_convGate) return _convGate;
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
  _coEnsureHolderRel(s, day, '可转债转股股东作为新股东入账了，往后要常沟通，这一户的关系分从 ' +
    CAPOPS_PARAMS.relInitialScore + ' 分起，与员工持股计划二期那一户分开记。', 'bondholder');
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
    return { ok: false, reason: '这笔可转债' + _coDateTxt(bond.maturityDay) + '才到期。想提前了结，走提前赎回，要多付 3% 溢价。' };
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
function capopsBuyback(sharesWanted, opts) {
  var _listedGuard = _coListedGuard('股份回购');
  if (_listedGuard) return _listedGuard;
  var shares = Math.round(+sharesWanted || 0);
  if (shares <= 0) return { ok: false, reason: '先定要买回多少份。' };
  var relGate = _coRelGate();
  if (relGate) return { ok: false, reason: relGate };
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
  var _bbGate = _coFounderGate('equity', cost, opts);
  if (_bbGate) return _bbGate;
  if (!_coSpend(cost, '股份回购')) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '回购的钱没划出去，先不办。' }; }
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
function capopsCancelTreasury(sharesWanted, opts) {
  var _listedGuard = _coListedGuard('注销库存股');
  if (_listedGuard) return _listedGuard;
  var peek = _coPeek();
  if (!peek || peek.treasuryShares <= 0) return { ok: false, reason: '眼下没有库存股可注销。先回购，才有得注销。' };
  var shares = Math.round(+sharesWanted || 0);
  if (shares <= 0) shares = peek.treasuryShares;
  if (shares > peek.treasuryShares) {
    return { ok: false, reason: '库存股只有 ' + peek.treasuryShares.toLocaleString('en-US') + ' 份，注销不了 ' +
      shares.toLocaleString('en-US') + ' 份。' };
  }
  var _cancelGate = _coFounderGate('equity',
    peek.treasuryShares > 0 ? Math.round(peek.treasuryCostYuan * shares / peek.treasuryShares) : 0, opts);
  if (_cancelGate) return _cancelGate;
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
function capopsAllocateTreasuryToEsop2(sharesWanted, opts) {
  var _listedGuard = _coListedGuard('库存股划转');
  if (_listedGuard) return _listedGuard;
  var peek = _coPeek();
  if (!peek || !peek.esop2) return { ok: false, reason: '员工持股计划二期还没设立，库存股先没处划。先设立二期。' };
  if (peek.treasuryShares <= 0) return { ok: false, reason: '眼下没有库存股可划。先回购，才有得划。' };
  var shares = Math.round(+sharesWanted || 0);
  if (shares <= 0) shares = peek.treasuryShares;
  if (shares > peek.treasuryShares) {
    return { ok: false, reason: '库存股只有 ' + peek.treasuryShares.toLocaleString('en-US') + ' 份，划不了 ' +
      shares.toLocaleString('en-US') + ' 份。' };
  }
  var _allocGate = _coFounderGate('equity',
    peek.treasuryShares > 0 ? Math.round(peek.treasuryCostYuan * shares / peek.treasuryShares) : 0, opts);
  if (_allocGate) return _allocGate;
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
  var _listedGuard = _coListedGuard('设立员工持股计划二期');
  if (_listedGuard) return _listedGuard;
  opts = opts || {};
  var peek = _coPeek();
  if (peek && peek.esop2) return { ok: false, reason: '员工持股计划二期已经设立了，不用再设一遍。' };
  var relGate = _coRelGate();
  if (relGate) return { ok: false, reason: relGate };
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
  var _esop2Gate = _coFounderGate('equity', Math.round(pool * val.perShareC / 100), opts);
  if (_esop2Gate) return _esop2Gate;
  if (!_coSpend(CAPOPS_PARAMS.esop2SetupFeeYuan, '员工持股计划二期设立费')) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '设立费没付出去，二期先不设立。' };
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
function capopsSubscribeEsop2(name, sharesWanted, opts) {
  var _listedGuard = _coListedGuard('员工持股计划二期认购');
  if (_listedGuard) return _listedGuard;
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
  var _subGate = _coFounderGate('equity', amount, opts);
  if (_subGate) return _subGate;
  if (!_coEarn(amount, '员工持股计划二期认购款 · ' + name)) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '认购款没进账，这笔认购先不办。' };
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
  _coEnsureHolderRel(s, _coDay(), '员工持股计划二期认购份额入账了，二期作为新股东在册，往后要常沟通，这一户的关系分从 ' +
    CAPOPS_PARAMS.relInitialScore + ' 分起，与转股股东那一户分开记。', 'esop2');
  var eqTxt = needIssued > 0
    ? (sync && sync.synced
      ? '其中 ' + needIssued.toLocaleString('en-US') + ' 份是新发的，已经写进持股结构，总份额升到 ' +
        sync.totalAfter.toLocaleString('en-US') + ' 份，创始人占 ' + _coPctTxt(sync.founderPctAfter) + '%。' + _coControlTxt(sync)
      : '其中 ' + needIssued.toLocaleString('en-US') + ' 份要新发，持股账眼下读不到（暂无），先记在这本账上，读得到时补记。')
    : '这批份额用划进来的库存股顶，不用另外新发，总份额不变。';
  _coLog(s, _coDay(), name + '认购了二期份额 ' + shares.toLocaleString('en-US') + ' 份，按每份 ' + _coPrice(e.priceC) +
    ' 出了 ' + _coMoney(amount) + '，钱已进公司账。这批份额锁定期到' + _coDateTxt((e.setupDay + CAPOPS_PARAMS.esop2LockDays)) + '，之后分三批解锁。' + eqTxt, amount);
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
  /* v2.81 补办口硬校验：还在职的人不能按离职回购——这颗钮只补办
   * 已经离职、份额还挂着没买回的那笔（日界本会自动办，现金不够
   * 记待回购后也可在卡上亲手补办）。在职名单读不到时，只认已经
   * 记成「待回购」的人，其余先不办，不乱清人。 */
  var names281 = _coEmployees();
  if (names281 && names281.indexOf(name) >= 0) {
    return { ok: false, reason: name + '还在职，不能按离职把他的二期份额买回。等他真离职了，公司再按原认购价买回。' };
  }
  if (!names281 && member.status !== '待回购') {
    return { ok: false, reason: '在职名单眼下对不上，先不办' + name + '的离职回购，免得把还在职的人份额误买回来。' };
  }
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

/* 拆分依据（只读，不落键）：眼下登记持股折成的整数份额表，
 * 含余项（登记占比归属不到具体股东的那截）。读不到返回
 * { error: 说明 }，调用方标暂无，不编数。 */
function _coCurrentSplitBasis() {
  var eq = _coEqRaw();
  var regC = eq ? _coNum(eq.regCapitalC) : null;
  if (!eq || regC == null || regC <= 0 || Math.round(regC / 100) <= 0) {
    return { error: '持股账眼下读不到（暂无），股权拆分先标暂无，不编数。' };
  }
  var total0 = Math.round(regC / 100);
  var base = null, note = '';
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
      return { error: '持股账里各股东占比眼下暂无，股权拆分先标暂无，不编数。' };
    }
    var attributed = Math.min(total0, Math.round(total0 * sumPct / 100));
    var parts = _coLargestRemainder(weights, attributed);
    base = {};
    CO_HOLDERS.forEach(function (h, i) { base[h.key] = parts[i]; });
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
  var remainderShares = Math.max(0, total - attributedShares);
  return { shares: shares, totalShares: total, remainderShares: remainderShares,
    outstandingShares: attributedShares - (shares.treasury || 0) + remainderShares,
    note: note };
}
/* 基准日持股记录（随估值报告保存）：生成报告时留一份，之后
 * 持股再变动，旧报告的拆分仍按基准日这张表算。只读，不落键；
 * 持股账读不到返回 null，报告就不留这份记录、如实标注。 */
function capopsEquitySnapshot() {
  var basis = _coCurrentSplitBasis();
  if (!basis || basis.error) return null;
  var shares = {};
  CO_HOLDERS.forEach(function (h) { shares[h.key] = basis.shares[h.key] || 0; });
  return { day: _coDay(), totalShares: basis.totalShares,
    outstandingShares: basis.outstandingShares,
    remainderShares: basis.remainderShares, shares: shares };
}
function _coBasisFromSnapshot(snap) {
  if (!snap || typeof snap !== 'object' || Array.isArray(snap)) return null;
  if (!snap.shares || typeof snap.shares !== 'object' || Array.isArray(snap.shares)) return null;
  var shares = {}, sum = 0, ok = true;
  CO_HOLDERS.forEach(function (h) {
    var v = snap.shares[h.key];
    if (_coNum(v) == null || v < 0 || Math.round(v) !== v) { if (v != null) ok = false; v = 0; }
    shares[h.key] = v; sum += v;
  });
  var total = _coNum(snap.totalShares);
  var remainderShares = _coNum(snap.remainderShares);
  if (!ok || total == null || total <= 0 || Math.round(total) !== total) return null;
  if (remainderShares == null) return null; /* 记录须带余项，缺了算残缺 */
  if (remainderShares < 0 || Math.round(remainderShares) !== remainderShares) return null;
  if (sum + remainderShares !== total) return null;
  var outstanding = sum - (shares.treasury || 0) + remainderShares;
  if (outstanding <= 0) return null;
  return { shares: shares, totalShares: total, remainderShares: remainderShares,
    outstandingShares: outstanding, note: '' };
}
/* 估值报告股权拆分（只读，不落键）：逐股东单列名称/份额/占比/
 * 每份价/所值金额，新股东在列；余项只剩登记占比归属不到具体
 * 股东的部分并明说；各行加余项与股权价值逐分对平。库存股是
 * 公司自己持有的份额，不占股权价值，每份价按扣除库存股后的
 * 份额折算。传了基准日持股记录（snapshot）就按基准日持股算、
 * 不再按眼下持股重算，basisKind 标「基准日」并带基准日；
 * 没传（旧报告）按眼下持股算并如实标注；记录残缺读不全时
 * 同样按眼下持股并明说。持股账读不到返回 available:false，
 * 调用方标暂无。 */
function capopsEquitySplit(equityC, snapshot) {
  var unavailable = function (note) {
    return { available: false, equityC: _coNum(equityC) == null ? null : Math.round(equityC),
      rows: [], remainderC: null, remainderShares: null, remainderPct: null,
      perShareC: null, totalShares: null, outstandingShares: null, totalC: null,
      basisKind: null, basisDay: null, basisDateLabel: null, note: note };
  };
  if (_coNum(equityC) == null) return unavailable('股权价值眼下暂无，拆分先标暂无。');
  equityC = Math.round(equityC);
  var basis = null, basisKind = '眼下', basisDay = null, basisDateLabel = null, basisNote = '';
  if (snapshot != null) {
    basis = _coBasisFromSnapshot(snapshot);
    if (basis) {
      basisKind = '基准日';
      basisDay = _coNum(snapshot.day);
      basisDateLabel = typeof snapshot.dateLabel === 'string' && snapshot.dateLabel
        ? snapshot.dateLabel : null;
      basisNote = '按估值基准日' + (basisDateLabel ? '（' + basisDateLabel + '）'
        : (basisDay != null ? '（' + _coDateTxt(basisDay) + '）' : '')) +
        '登记的持股拆分，基准日之后持股再有变动，也不改这张表。';
    } else {
      basisNote = '这份报告留下的基准日持股记录读不全，下表按眼下登记的持股拆分，持股若已变动，拆分会随之不同。';
    }
  } else {
    basisNote = '这份报告没有留基准日持股记录，下表按眼下登记的持股拆分，持股若已变动，拆分会随之不同。';
  }
  if (!basis) {
    basis = _coCurrentSplitBasis();
    if (!basis || basis.error) return unavailable(basis ? basis.error : '持股账眼下读不到（暂无），股权拆分先标暂无，不编数。');
  }
  var shares = basis.shares, total = basis.totalShares;
  var remainderShares = basis.remainderShares;
  var outstanding = basis.outstandingShares;
  var note = basis.note || '';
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
    totalC: totalC, basisKind: basisKind, basisDay: basisDay,
    basisDateLabel: basisDateLabel,
    note: basisNote + (note || (remainderShares > 0
      ? '余项是登记占比里归属不到具体股东的那部分，单列明示，没有摊进任何一位股东名下。'
      : '各股东逐一单列，余项为零，合计与股权价值对平。')) };
}

/* 分红计划（只读，不落键）：新股东按眼下占比税前应得多少，
 * 再按 20% 代扣个税折成税后到手。创始人、家族那两份先按
 * 分红执行处的同一算法扣掉，新股东税前那份不得超过剩下的
 * 部分，免得占比登记有出入时把总额分超。amountYuan 是税后
 * 到手额（计提进应付账户的数，分红执行处少划这一截现金，
 * 税款那截随分红现金一并划出）；grossYuan/taxYuan/netYuan
 * 三数对平。没有新股东或应得为零返回 null，分红与从前
 * 完全一致。 */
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
      shares: proj.shares[key] || 0, amountYuan: 0,
      grossYuan: 0, taxYuan: 0, netYuan: 0 };
  }).filter(function (h) { return h.pct > 0 && h.shares > 0; });
  var newPct = holders.reduce(function (a, h) { return a + h.pct; }, 0);
  if (!holders.length || newPct <= 0) return null;
  var grossYuan = Math.min(Math.round(totalYuan * newPct / 100),
    Math.floor(remainderC / 100));
  if (grossYuan <= 0) return null;
  var parts = _coLargestRemainder(holders.map(function (h) { return h.pct; }), grossYuan);
  var taxYuan = 0, netYuan = 0;
  holders.forEach(function (h, i) {
    h.grossYuan = parts[i];
    h.taxYuan = Math.round(h.grossYuan * CAPOPS_PARAMS.newHolderDivTaxRate);
    h.netYuan = h.grossYuan - h.taxYuan;
    h.amountYuan = h.netYuan; /* 到手额，与计提口径一致 */
    taxYuan += h.taxYuan;
    netYuan += h.netYuan;
  });
  return { amountYuan: netYuan, grossYuan: grossYuan, taxYuan: taxYuan,
    netYuan: netYuan, taxRate: CAPOPS_PARAMS.newHolderDivTaxRate,
    amountC: grossYuan * 100, grossC: grossYuan * 100,
    taxC: taxYuan * 100, netC: netYuan * 100, holders: holders,
    holderGate: capopsHolderMajorGate('dividend', totalYuan) };
}
/* 计提（税后口径）：把新股东税前那份从其他股东应付里摘
 * 出来，单独记进新股东分红账户；按 20% 代扣个税，税款随
 * 分红现金一并划出（分红执行处只少划税后到手这一截）并记
 * 代缴账（本域累计代扣/待缴，capSt.taxPayableC 同步加），
 * 应付只记税后到手，支付时再真扣到手额。税前/代扣/到手
 * 三数逐笔对平。capSt 是分红执行处的账，摘出后其应付按
 * 税前额同步减，不把税款混进其他股东应付。 */
function capopsRecordNewHolderDividend(plan, capSt) {
  if (!plan || _coNum(plan.amountYuan) == null || plan.amountYuan <= 0) return null;
  var netYuan = Math.round(plan.netYuan != null ? plan.netYuan : plan.amountYuan);
  var grossYuan = Math.round(plan.grossYuan != null ? plan.grossYuan : netYuan);
  var taxYuan = Math.round(plan.taxYuan != null ? plan.taxYuan : grossYuan - netYuan);
  if (grossYuan !== netYuan + taxYuan) { taxYuan = grossYuan - netYuan; }
  if (netYuan <= 0 || grossYuan <= 0 || taxYuan < 0) return null;
  var holders = (Array.isArray(plan.holders) ? plan.holders : []).map(function (h) {
    var hNet = Math.round(h.netYuan != null ? h.netYuan : (+h.amountYuan || 0));
    var hGross = Math.round(h.grossYuan != null ? h.grossYuan : hNet);
    var hTax = Math.round(h.taxYuan != null ? h.taxYuan : hGross - hNet);
    return { key: h.key, label: h.label, pct: h.pct, shares: h.shares,
      amountYuan: hNet, grossYuan: hGross, taxYuan: hTax, netYuan: hNet };
  });
  var s = _coEnsure();
  if (!s) return null;
  if (capSt && _coNum(capSt.payablesC) != null) {
    capSt.payablesC = Math.max(0, Math.round(capSt.payablesC) - grossYuan * 100);
  }
  if (capSt && typeof capSt === 'object' && taxYuan > 0) {
    capSt.taxPayableC = Math.round((_coNum(capSt.taxPayableC) || 0) + taxYuan * 100);
  }
  var div = s.newHolderDiv, day = _coDay();
  div.payableYuan += netYuan;
  div.grossAccruedYuan += grossYuan;
  div.taxWithheldYuan += taxYuan;
  div.taxPayableYuan += taxYuan;
  div.owedNotedYuan = 0;
  if (holders.length) {
    holders.forEach(function (h) { _coEnsureHolderRel(s, day, null, h.key); });
  } else {
    _coEnsureHolderRel(s, day);
  }
  var who = holders.map(function (h) {
    return h.label + '（' + _coPctTxt(h.pct) + '%）税前应得 ' + _coMoney(h.grossYuan) +
      '，代扣个税 ' + _coMoney(h.taxYuan) + '，到手 ' + _coMoney(h.netYuan);
  }).join('、');
  div.entries.push({ day: day, kind: '计提', amountYuan: netYuan,
    grossYuan: grossYuan, taxYuan: taxYuan, netYuan: netYuan,
    balanceAfterYuan: div.payableYuan, holders: holders,
    note: '公司分红里新股东那份单独计提：' + who + '。' });
  if (div.entries.length > 120) div.entries = div.entries.slice(div.entries.length - 120);
  s.lastDay = day;
  _coLog(s, day, '公司分红里新股东税前应得 ' + _coMoney(grossYuan) + '（' + who +
    '），按 20% 代扣个人所得税 ' + _coMoney(taxYuan) +
    '，税款随分红现金一并划出、记进代缴账；税后到手 ' + _coMoney(netYuan) +
    ' 单独记进了新股东分红账户，应付余额 ' + _coMoney(div.payableYuan) +
    '，不再混进其他股东应付。到手这笔现金先留公司，支付时再真扣；员工持股信托与期权的分红不在这个账户里，不重复计算。', 0);
  _coBump();
  return { ok: true, amountYuan: netYuan, grossYuan: grossYuan,
    taxYuan: taxYuan, netYuan: netYuan,
    amountC: grossYuan * 100, grossC: grossYuan * 100,
    taxC: taxYuan * 100, netC: netYuan * 100,
    payableYuan: div.payableYuan, holders: holders,
    text: '新股东分红税前 ' + _coMoney(grossYuan) + '，代扣个税 ' + _coMoney(taxYuan) +
      '，税后到手 ' + _coMoney(netYuan) + ' 已单独计提，应付余额 ' + _coMoney(div.payableYuan) + '。' };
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
      grossYuan: paid, taxYuan: 0, netYuan: paid,
      balanceAfterYuan: div.payableYuan, holders: [],
      note: '支付新股东分红税后到手 ' + _coMoney(paid) + '（个税已在计提时代扣），现金已真扣。' });
    _coLog(s, day, '支付了新股东分红税后到手 ' + _coMoney(paid) +
      '（个税已在计提时代扣），现金已真扣，新股东分红账户应付余额 ' +
      _coMoney(div.payableYuan) + '，累计已付到手 ' + _coMoney(div.paidYuan) + '。', -paid);
    changed = true;
  }
  var shortfall = wanted - paid;
  if (shortfall > 0 && !(quietOwed && div.owedNotedYuan === shortfall)) {
    div.owedNotedYuan = shortfall;
    div.entries.push({ day: day, kind: '欠账', amountYuan: shortfall,
      grossYuan: shortfall, taxYuan: 0, netYuan: shortfall,
      balanceAfterYuan: div.payableYuan, holders: [],
      note: '现金不够支付新股东分红税后到手额，仍欠 ' + _coMoney(shortfall) + '。' });
    _coLog(s, day, '新股东分红税后到手要付 ' + _coMoney(wanted) + '，可账上现金不够' +
      (paid > 0 ? '，先付了 ' + _coMoney(paid) : '') + '，仍欠 ' + _coMoney(shortfall) +
      '，记欠账明说，不假装付清了。现金宽裕了会在日界自动重试支付。', 0);
    _coFeed('新股东分红欠账', '新股东分红仍欠 ' + _coMoney(shortfall) + '，等现金宽裕在日界自动重试支付。');
    /* 分红欠账伤关系：欠着哪一户的钱，哪一户掉一截（计提
     * 记录里写明了户；旧记录没写户时，在册的两户都算欠着），
     * 掉到线下那一户提异议，另一户不连带。 */
    var owedKeys = [];
    div.entries.forEach(function (e) {
      if (e.kind !== '计提') return;
      (e.holders || []).forEach(function (h) {
        if (CO_NEW_HOLDER_KEYS.indexOf(h.key) >= 0 && owedKeys.indexOf(h.key) < 0) {
          owedKeys.push(h.key);
        }
      });
    });
    if (!owedKeys.length) {
      owedKeys = CO_NEW_HOLDER_KEYS.filter(function (k) { return _coHolderPresent(k, s); });
    }
    owedKeys.forEach(function (k) {
      var rel = _coEnsureHolderRel(s, day, null, k);
      if (rel && rel.score > 0) {
        rel.score = Math.max(0, rel.score - CAPOPS_PARAMS.relOwedDividendPenalty);
        _coRelRecord(s, day, '分红欠账',
          _coHolderLabel(k) + '的分红欠账了，新股东分红账户还欠 ' + _coMoney(shortfall) +
          '，' + _coHolderLabel(k) + '心里不痛快，这一户的关系分掉到 ' + rel.score + '。', 0, k);
        _coRelCheckObjection(s, day, k);
      }
    });
    changed = true;
  }
  if (div.entries.length > 120) div.entries = div.entries.slice(div.entries.length - 120);
  if (changed) s.lastDay = Math.max(s.lastDay, day);
  return { paidYuan: paid, shortfallYuan: shortfall, changed: changed };
}
/* 亲手支付新股东分红：不填金额就付清全部应付；现金不够能付
 * 多少付多少，剩下的记欠账明说。 */
function capopsPayNewHolderDividend(amountYuan, opts) {
  var peek = _coPeek();
  if (!peek || !peek.newHolderDiv || !(peek.newHolderDiv.payableYuan > 0)) {
    return { ok: false, reason: '新股东分红账户眼下没有应付余额，没有要付的。' };
  }
  var _payGate = _coFounderGate('dividend',
    (_coNum(amountYuan) != null && amountYuan > 0)
      ? Math.min(Math.round(amountYuan), peek.newHolderDiv.payableYuan)
      : peek.newHolderDiv.payableYuan, opts);
  if (_payGate) return _payGate;
  var s = _coEnsure();
  var wanted = (_coNum(amountYuan) != null && amountYuan > 0)
    ? Math.min(Math.round(amountYuan), s.newHolderDiv.payableYuan)
    : s.newHolderDiv.payableYuan;
  var r = _coPayNewHolderDiv(s, wanted, _coDay(), false);
  if (!(r.paidYuan > 0)) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); }
  _coBump();
  return { ok: r.paidYuan > 0, paidYuan: r.paidYuan, shortfallYuan: r.shortfallYuan,
    payableYuan: s.newHolderDiv.payableYuan, totalPaidYuan: s.newHolderDiv.paidYuan,
    text: r.shortfallYuan > 0
      ? '新股东分红税后到手付了 ' + _coMoney(r.paidYuan) + '，现金不够，仍欠 ' + _coMoney(r.shortfallYuan) + '，已记欠账。'
      : '新股东分红税后到手付了 ' + _coMoney(r.paidYuan) + '，应付余额 ' + _coMoney(s.newHolderDiv.payableYuan) + '。' };
}
function _coNewHolderDivView() {
  var s = _coPeek();
  var div = (s && s.newHolderDiv && typeof s.newHolderDiv === 'object') ? s.newHolderDiv : null;
  if (!div) {
    return { payableYuan: 0, paidYuan: 0, grossAccruedYuan: 0,
      taxWithheldYuan: 0, taxPayableYuan: 0, entries: [] };
  }
  /* v2.59 待缴展示扣减：税务申报那边已缴清的本金不再算待缴，
   * 只扣视图展示数，代缴账本身的累计数不动，三边对平。 */
  var _taxFiledPaid = 0;
  try {
    if (typeof taxfileWithholdingPaidYuan === 'function') {
      _taxFiledPaid = Math.max(0, Math.round(+taxfileWithholdingPaidYuan() || 0));
    }
  } catch (e) {}
  return { payableYuan: Math.max(0, Math.round(+div.payableYuan || 0)),
    paidYuan: Math.max(0, Math.round(+div.paidYuan || 0)),
    grossAccruedYuan: Math.max(0, Math.round(+div.grossAccruedYuan || 0)),
    taxWithheldYuan: Math.max(0, Math.round(+div.taxWithheldYuan || 0)),
    taxPayableYuan: Math.max(0, Math.round(+div.taxPayableYuan || 0) - _taxFiledPaid),
    entries: (Array.isArray(div.entries) ? div.entries : []).map(function (e) {
      return { day: e.day, kind: e.kind, amountYuan: e.amountYuan,
        grossYuan: e.grossYuan != null ? e.grossYuan : e.amountYuan,
        taxYuan: e.taxYuan != null ? e.taxYuan : 0,
        netYuan: e.netYuan != null ? e.netYuan : e.amountYuan,
        balanceAfterYuan: e.balanceAfterYuan, note: e.note,
        holders: (Array.isArray(e.holders) ? e.holders : []).map(function (h) {
          return { key: h.key, label: h.label, pct: h.pct, shares: h.shares,
            amountYuan: h.amountYuan,
            grossYuan: h.grossYuan != null ? h.grossYuan : h.amountYuan,
            taxYuan: h.taxYuan != null ? h.taxYuan : 0,
            netYuan: h.netYuan != null ? h.netYuan : h.amountYuan };
        }) };
    }) };
}

/* ================= 6) 新股东沟通与关系（分户） =================
 * 转股股东与员工持股计划二期分开记关系分，各自入账 60 分，
 * 只在那一户真有份额在册时才建账；没有新股东不落键、动作
 * 直接拒绝。沟通真花钱真耗时，两户分别花、分别忙、分别算
 * 间隔；久不沟通那一户掉分，分红欠着哪一户哪一户掉分。
 * 任一户掉到 40 分以下提异议，异议没化解前，新的可转债
 * 发行、股份回购、二期设立先停，大额投资、收购交割与
 * 分红方案也先停（capopsHolderMajorGate 与董事会表决那道
 * 守卫并排核对）；把提异议那一户维护回来异议才解除，另一
 * 户关系好不能替它解除。可转债上限放宽只按转股股东这一
 * 户判。每一户的沟通与异议逐户留档。旧档共用一本账的
 * 迁移见文件头第 8 条。 */
var CO_REL_HOLDER_LABEL = { bondholder: '可转债转股股东', esop2: '员工持股计划二期' };
var CO_REL_BLOCKED_TXT = '新的可转债发行、股份回购、员工持股计划二期设立、大额投资、收购交割与分红方案';
function _coHolderLabel(key) { return CO_REL_HOLDER_LABEL[key] || '新股东'; }
/* 这一户眼下在不在册：持股账里有份额，或本域账里转过股/
 * 认过购（持股账读不到时也不漏）。 */
function _coHolderPresent(key, s) {
  var proj = _coProjectedEquity();
  if (proj && (proj.shares[key] || 0) > 0) return true;
  s = s || _coPeek();
  if (!s) return false;
  return key === 'bondholder' ? (s.convertedShares || 0) > 0
    : !!(s.esop2 && s.esop2.subscribedShares > 0);
}
function _coHasNewHolder() {
  return CO_NEW_HOLDER_KEYS.some(function (k) { return _coHolderPresent(k); });
}
/* 旧共用账分到在册的户头上（迁移与只读投影共用同一套
 * 说法）：只有一户在册且另一户没账时整本承下；两户都在册
 * 时旧分、异议、间隔各承一份，旧记录各留一份并加分户
 * 记录，旧花费记 legacySpentYuan 不重复算；一户不在册时
 * 挂 legacyPending 原样留着。box 是要填的两户账，old 不改。 */
function _coDistributeLegacyRel(box, old, s, day) {
  var present = CO_NEW_HOLDER_KEYS.filter(function (k) {
    return _coHolderPresent(k, s) && !box[k];
  });
  if (!present.length) { box.legacyPending = old; return box; }
  if (present.length === 1 && !box.bondholder && !box.esop2) {
    box[present[0]] = old;
    return box;
  }
  present.forEach(function (k) {
    var label = _coHolderLabel(k);
    var records = (old.records || []).map(function (x) {
      return { day: x.day, kind: x.kind, text: x.text,
        costYuan: x.costYuan, scoreAfter: x.scoreAfter,
        holderKey: x.holderKey || k };
    });
    records.push({ day: day, kind: '分户',
      text: '以前转股股东与员工持股计划二期共用一本关系账，从今天起两户分开记：旧关系分 ' +
        old.score + ' 分两户各承一份，不增不减；往后' + label +
        '的沟通、掉分与异议都记在这一户账上，另一户不连带。',
      costYuan: 0, scoreAfter: old.score, holderKey: k });
    box[k] = { score: old.score, sinceDay: old.sinceDay,
      lastContactDay: old.lastContactDay, busyUntilDay: old.busyUntilDay,
      totalSpentYuan: 0,
      lastActionDay: Object.assign({}, old.lastActionDay || {}),
      objection: old.objection ? { day: old.objection.day, kind: old.objection.kind,
        note: old.objection.note +
          '（分户后这一户的异议照旧挂着，把这一户维护回来才解除。）',
        resolvedDay: null, holderKey: k } : null,
      records: records.slice(-60) };
  });
  box.legacySpentYuan = (box.legacySpentYuan || 0) +
    Math.max(0, Math.round(+old.totalSpentYuan || 0));
  box.migratedDay = day;
  return box;
}
/* 只读投影（不落键、不改旧账）：把眼下关系账读成两户账。
 * 旧共用账按迁移说法投影展示，真正落键等动手/日界/恢复。 */
function _coRelAccounts(s) {
  var empty = { bondholder: null, esop2: null, legacySpentYuan: 0, migratedDay: null };
  if (!s || !s.holderRel || typeof s.holderRel !== 'object' || Array.isArray(s.holderRel)) {
    return empty;
  }
  var raw = s.holderRel;
  if (raw.bondholder !== undefined || raw.esop2 !== undefined || raw.legacy !== undefined) {
    var box = { bondholder: raw.bondholder || null, esop2: raw.esop2 || null,
      legacySpentYuan: Math.max(0, Math.round(+raw.legacySpentYuan || 0)),
      migratedDay: raw.migratedDay != null ? raw.migratedDay : null };
    if (raw.legacy) _coDistributeLegacyRel(box, raw.legacy, s, _coDay());
    return box;
  }
  var projected = { bondholder: null, esop2: null, legacySpentYuan: 0, migratedDay: null };
  _coDistributeLegacyRel(projected, raw, s, _coDay());
  return projected;
}
function _coRelRecord(s, day, kind, text, costYuan, holderKey) {
  var box = s && s.holderRel;
  var r = (box && holderKey) ? box[holderKey] : null;
  if (!r) return;
  r.records.push({ day: day, kind: kind, text: text,
    costYuan: Math.round(+costYuan || 0), scoreAfter: r.score, holderKey: holderKey });
  if (r.records.length > 60) r.records = r.records.slice(r.records.length - 60);
}
/* 建某一户的账（或在册两户都建）：新入账 60 分；已经有账
 * 的不重新起算，另一户不受影响。旧共用账先迁移再建缺的。 */
function _coEnsureHolderRel(s, day, whyText, holderKey) {
  if (!s) return null;
  if (holderKey && CO_NEW_HOLDER_KEYS.indexOf(holderKey) < 0) return null;
  if (s.holderRel) _coHealHolderRel(s);
  var keys = holderKey ? [holderKey]
    : CO_NEW_HOLDER_KEYS.filter(function (k) { return _coHolderPresent(k, s); });
  if (!keys.length) return null;
  if (!s.holderRel) {
    s.holderRel = { bondholder: null, esop2: null, legacySpentYuan: 0, migratedDay: null };
  }
  keys.forEach(function (k) {
    if (!s.holderRel[k]) {
      if (!_coHolderPresent(k, s)) return;
      s.holderRel[k] = { score: CAPOPS_PARAMS.relInitialScore, sinceDay: day,
        lastContactDay: day, busyUntilDay: 0, totalSpentYuan: 0,
        lastActionDay: {}, objection: null, records: [] };
      _coRelRecord(s, day, '入账',
        (holderKey && whyText) ? whyText
          : _coHolderLabel(k) + '入账了，往后要常沟通，这一户的关系分从 ' +
            CAPOPS_PARAMS.relInitialScore + ' 分起，与另一户分开记。', 0, k);
    } else if (holderKey && whyText) {
      _coRelRecord(s, day, '入账',
        _coHolderLabel(k) + '又有新份额入账，这一户的关系分照旧 ' + s.holderRel[k].score +
        ' 分，不重新起算，另一户也不受影响。', 0, k);
    }
  });
  if (!s.holderRel.bondholder && !s.holderRel.esop2 && !s.holderRel.legacy) {
    s.holderRel = null;
  }
  return holderKey ? (s.holderRel ? s.holderRel[holderKey] : null) : s.holderRel;
}
function _coRelLevel(score, objection) {
  if (objection || score < CAPOPS_PARAMS.relObjectionBelow) return '异议';
  if (score >= CAPOPS_PARAMS.relSupportAt) return '支持';
  return '中立';
}
/* 异议检查（逐户）：掉到线下就提异议并留档；已挂着不重复提。 */
function _coRelCheckObjection(s, day, holderKey) {
  var box = s && s.holderRel;
  if (!box) return false;
  var keys = holderKey ? [holderKey] : CO_NEW_HOLDER_KEYS;
  var changed = false;
  keys.forEach(function (k) {
    var r = box[k];
    if (!r || r.objection || r.score >= CAPOPS_PARAMS.relObjectionBelow) return;
    var label = _coHolderLabel(k);
    var kind = r.score < 30 ? '暂缓追加投入' : '要求说明';
    var note = kind === '暂缓追加投入'
      ? label + '把话说得很直：关系已经凉到这个地步，在说明清楚、关系缓和之前，他们要求暂缓追加投入，' +
        CO_REL_BLOCKED_TXT + '都先停一停。'
      : label + '提了异议，要求公司就近来的经营与分红安排给出说明；在说明清楚、关系缓和之前，' +
        CO_REL_BLOCKED_TXT + '都先停一停。';
    r.objection = { day: day, kind: kind, note: note, resolvedDay: null, holderKey: k };
    _coRelRecord(s, day, '异议', note + '（关系分 ' + r.score + '）', 0, k);
    _coLog(s, day, note, 0);
    _coFeed(label + '提异议', label + '关系分 ' + r.score + '，已提异议（' + kind +
      '），新的资本运作与大额事项先停，等把这一户沟通缓和。');
    changed = true;
  });
  return changed;
}
/* 可转债上限放宽的说法：只看转股股东这一户，明示给老板。 */
function _coCbCapNote(bondView, esopView) {
  if (bondView && bondView.level === '支持') {
    return '未了结可转债合计上限放宽到公司估值的 55%，是按转股股东这一户判的（关系分 ' +
      bondView.score + '，已到支持线）；员工持股计划二期那一户关系如何，不算进这条上限。';
  }
  if (bondView) {
    return '未了结可转债合计上限按公司估值的一半算：放宽只看转股股东这一户，眼下转股股东关系分 ' +
      bondView.score + '，还没到 ' + CAPOPS_PARAMS.relSupportAt + ' 分的支持线' +
      (esopView && esopView.level === '支持'
        ? '；员工持股计划二期关系再好，也不算进这条上限。' : '。');
  }
  return '未了结可转债合计上限按公司估值的一半算：放宽只看转股股东这一户，眼下还没有转股股东' +
    (esopView && esopView.level === '支持'
      ? '，员工持股计划二期关系再好也不算进这条上限。' : '。');
}
function _coHolderRelViewOne(key, box) {
  var present = _coHolderPresent(key);
  var r = box ? box[key] : null;
  if (!present && !r) return null;
  var label = _coHolderLabel(key);
  var score = r ? r.score : CAPOPS_PARAMS.relInitialScore;
  var objection = null;
  if (r && r.objection) {
    objection = { day: r.objection.day, kind: r.objection.kind, note: r.objection.note,
      holderKey: key, label: label, score: score };
  } else if (score < CAPOPS_PARAMS.relObjectionBelow) {
    objection = { day: null, kind: score < 30 ? '暂缓追加投入' : '要求说明',
      note: label + '关系分已掉到 ' + score + '，异议已经摆在桌面上，' +
        CO_REL_BLOCKED_TXT + '都先停一停。',
      holderKey: key, label: label, score: score };
  }
  var level = _coRelLevel(score, objection);
  return { key: key, holderKey: key, label: label, hasNewHolder: true,
    present: present, score: score, level: level, objection: objection,
    busyUntilDay: r ? r.busyUntilDay : 0,
    lastContactDay: r ? r.lastContactDay : null,
    totalSpentYuan: r ? r.totalSpentYuan : 0,
    records: r ? r.records.map(function (x) {
      return { day: x.day, kind: x.kind, text: x.text, costYuan: x.costYuan,
        scoreAfter: x.scoreAfter, holderKey: key, label: label };
    }) : [],
    note: level === '异议'
      ? label + '正提着异议（' + objection.kind + '），' + CO_REL_BLOCKED_TXT +
        '先停一停。把这一户的沟通做起来、关系分维护回来，异议才解除；另一户维护得再好，也不能替这一户解除。'
      : (level === '支持'
        ? (key === 'bondholder'
          ? label + '关系不错，支持公司后续的资本运作；未了结可转债合计上限放宽到公司估值的 55%，正是按这一户判的。'
          : label + '关系不错，支持公司后续的资本运作；不过可转债上限放宽只看转股股东那一户，这一户关系好不算进那条上限。')
        : label + '关系平稳。常沟通、及时通报，这一户的关系分就涨；久不联系，慢慢就凉了。') };
}
/* 只读视图（不落键）：不带户头看两户合起来的样子（score
 * 取两户里低的那户，level 取差的那户，holders 里逐户分开
 * 给）；带户头只看那一户。没有新股东 score 为 null；有新
 * 股东但还没建账时按入账分展示，不为了看一眼就落键。 */
function capopsHolderRelationView(holderKey) {
  var box = _coRelAccounts(_coPeek());
  if (holderKey) {
    var one = CO_NEW_HOLDER_KEYS.indexOf(holderKey) >= 0
      ? _coHolderRelViewOne(holderKey, box) : null;
    if (one) return one;
    return { key: holderKey, holderKey: holderKey, label: _coHolderLabel(holderKey),
      hasNewHolder: false, present: false, score: null, level: '无新股东',
      objection: null, busyUntilDay: 0, lastContactDay: null,
      totalSpentYuan: 0, records: [],
      note: _coHolderLabel(holderKey) + '还没入账，这一户不用维护。' };
  }
  var holders = { bondholder: _coHolderRelViewOne('bondholder', box),
    esop2: _coHolderRelViewOne('esop2', box) };
  var list = CO_NEW_HOLDER_KEYS.map(function (k) { return holders[k]; }).filter(Boolean);
  var cbCapNote = _coCbCapNote(holders.bondholder, holders.esop2);
  if (!list.length) {
    if (box.legacyPending) {
      var old = box.legacyPending;
      var oldObjection = old.objection
        ? { day: old.objection.day, kind: old.objection.kind, note: old.objection.note,
            holderKey: null, label: '新股东', score: old.score } : null;
      return { hasNewHolder: true, score: old.score,
        level: _coRelLevel(old.score, oldObjection), objection: oldObjection,
        objections: oldObjection ? [oldObjection] : [],
        holders: holders, holderList: [], cbCapNote: cbCapNote,
        busyUntilDay: old.busyUntilDay, lastContactDay: old.lastContactDay,
        totalSpentYuan: old.totalSpentYuan,
        records: (old.records || []).map(function (x) {
          return { day: x.day, kind: x.kind, text: x.text, costYuan: x.costYuan,
            scoreAfter: x.scoreAfter, holderKey: x.holderKey || null, label: '新股东' };
        }),
        note: '以前两户共用一本关系账，眼下两户都不在册，旧账先原样留着；等哪一户在册，这本账就由那一户承下，不丢。' };
    }
    return { hasNewHolder: false, score: null, level: '无新股东', objection: null,
      objections: [], holders: holders, holderList: [], cbCapNote: cbCapNote,
      busyUntilDay: 0, lastContactDay: null, totalSpentYuan: 0, records: [],
      note: '眼下没有新股东，不用维护这层关系。转股或员工持股计划二期认购之后，新股东入账，沟通与关系从那时起算。' };
  }
  var objections = list.filter(function (v) { return v.objection; })
    .map(function (v) { return v.objection; });
  var level = objections.length ? '异议'
    : (list.every(function (v) { return v.level === '支持'; }) ? '支持' : '中立');
  var records = [];
  list.forEach(function (v) { records = records.concat(v.records); });
  records.sort(function (a, b) { return a.day - b.day; });
  var note;
  if (objections.length) {
    note = objections.map(function (o) {
      return o.label + '正提着异议（' + o.kind + '，关系分 ' + o.score + '）';
    }).join('、') + '，' + CO_REL_BLOCKED_TXT +
      '先停一停。把提异议那一户的沟通做起来、关系分维护回来，异议才解除；另一户关系好也不能替它解除。';
  } else if (list.length > 1) {
    note = '转股股东与员工持股计划二期分开记关系分：转股股东 ' + holders.bondholder.score +
      ' 分（' + holders.bondholder.level + '），员工持股计划二期 ' + holders.esop2.score +
      ' 分（' + holders.esop2.level + '）。沟通、掉分与异议各记各的。' + cbCapNote;
  } else {
    note = list[0].note + (list[0].key === 'esop2' ? cbCapNote : '');
  }
  return { hasNewHolder: true,
    score: Math.min.apply(null, list.map(function (v) { return v.score; })),
    level: level, objection: objections[0] || null, objections: objections,
    holders: holders, holderList: list, cbCapNote: cbCapNote,
    legacySpentYuan: box.legacySpentYuan, migratedDay: box.migratedDay,
    busyUntilDay: Math.min.apply(null, list.map(function (v) { return v.busyUntilDay; })),
    lastContactDay: Math.max.apply(null, list.map(function (v) {
      return v.lastContactDay == null ? 0 : v.lastContactDay;
    })) || null,
    totalSpentYuan: box.legacySpentYuan + list.reduce(function (sum, v) {
      return sum + v.totalSpentYuan;
    }, 0),
    records: records, note: note };
}
/* 给集成组消费的出口：眼下新股东支不支持后续资本运作。
 * blocksCapitalOps / blocksMajorOps 看任一户异议；
 * cbCapRatio 只按转股股东这一户判并明示。 */
function capopsHolderSupport() {
  var v = capopsHolderRelationView();
  var bond = v.holders ? v.holders.bondholder : null;
  var esop = v.holders ? v.holders.esop2 : null;
  var blocked = !!(v.objections && v.objections.length);
  return { hasNewHolder: v.hasNewHolder, score: v.score, level: v.level,
    objection: v.objection, objections: v.objections || [],
    holders: v.holders, holderList: v.holderList,
    blocksCapitalOps: blocked, blocksMajorOps: blocked,
    cbCapRatio: (bond && bond.level === '支持')
      ? CAPOPS_PARAMS.relSupportCbCapRatio : CAPOPS_PARAMS.cbCapValuationRatio,
    cbCapBasis: 'bondholder', cbCapBasisLabel: '可转债转股股东',
    cbCapNote: v.cbCapNote,
    bondholderScore: bond ? bond.score : null,
    bondholderLevel: bond ? bond.level : null,
    esop2Score: esop ? esop.score : null,
    esop2Level: esop ? esop.level : null,
    note: v.note };
}
/* v2.65 大事拦截接线：转股/回购/注销/划转/二期设立与认购都
 * 是股权变动，新股东分红支付是分红，不论金额都是大事；退居
 * 二线时不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次执行整笔拦下、
 * 零副作用并返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再执行才放行。没退居二线照旧。
 * 日界自动补付新股东分红同样停下等老板确认，不代行；日界
 * 自己核对走 probe，不算真拦到老板面前、不往改线复盘账
 * 上逐日记数，亲手支付被拦才记。 */
function _coFounderGate(kind, amountYuan, opts) {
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
        reason: '老板那边还没核对清楚，' + '这件大事' + '先放一放，核对完再办。' };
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
      reason: '老板那边还没核对清楚，' + '这件大事' + '先放一放，核对完再办。' };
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
/* 界面按钮统一入口：先办，撞上大事门就请老板确认，亲手点
 * 确认才带 founderConfirmed 再办；点取消什么都不办。 */
function capopsMajorAct(name, arg1, arg2, opts) {
  var fns = { convertBond: capopsConvertBond, buyback: capopsBuyback,
    cancelTreasury: capopsCancelTreasury,
    allocateTreasuryToEsop2: capopsAllocateTreasuryToEsop2,
    setupEsop2: capopsSetupEsop2, subscribeEsop2: capopsSubscribeEsop2,
    payNewHolderDividend: capopsPayNewHolderDividend };
  var fn = fns[name];
  if (!fn) return { ok: false, reason: '这件事眼下办不了。' };
  var call = function (confirmed) {
    if (name === 'setupEsop2') {
      var o = {}; var src = arg1 || {};
      Object.keys(src).forEach(function (k) { o[k] = src[k]; });
      if (confirmed) o.founderConfirmed = true;
      return fn(o);
    }
    if (name === 'subscribeEsop2') return fn(arg1, arg2, confirmed ? { founderConfirmed: true } : null);
    if (name === 'payNewHolderDividend') return fn(arg1, confirmed ? { founderConfirmed: true } : null);
    return fn(arg1, confirmed ? { founderConfirmed: true } : null);
  };
  var r = call(!!(opts && opts.founderConfirmed));
  if (r && !r.ok && r.needFounderConfirm) {
    var yes = false;
    try {
      if (typeof window !== 'undefined' && window && typeof window.confirm === 'function')
        yes = !!window.confirm(r.reason + '\n\n你确认亲手拍板办这件事吗？');
    } catch (e) {}
    if (yes) r = call(true);
    else if (typeof toastMsg === 'function') toastMsg(r.reason);
  } else if (r && !r.ok && r.reason && typeof toastMsg === 'function') {
    toastMsg(r.reason);
  }
  return r;
}
/* 异议拦截（既有三件事）：任一户挂着异议就先停，明说哪
 * 一户、零副作用。 */
function _coRelGate() {
  var v = capopsHolderRelationView();
  if (!v.objections || !v.objections.length) return null;
  return v.objections.map(function (o) {
    return o.label + '正提着异议（' + o.kind + '，关系分 ' + o.score + '）';
  }).join('、') + '，这件事先停一停。先把提异议那一户的沟通做起来——沟通拜访、业绩通报或开说明会，' +
    '关系分维护回来、异议解除后再办；另一户关系好也不能替这一户解除。';
}
/* 异议扩围守卫（只读，不落键）：大额投资 / 收购交割 /
 * 分红方案执行前核对。任一户提着异议就拦下并明说哪一户；
 * 同时并排核对董事会表决那道守卫（governanceMajorGate 在
 * 场才核）——没立董事会时董事会那边照旧放行、不另设表决，
 * 异议这边照旧拦；两边都拦时两条原因都写明。投资没到大额
 * 线（与董事会重大事项投资线同数）不拦。执行处须在动钱
 * 之前调，拦下时一分不动。 */
function capopsHolderMajorGate(kind, amountYuan) {
  var labels = { invest: '大额投资', acquire: '收购交割', dividend: '分红方案' };
  var amount = Math.round(+amountYuan || 0);
  if (!labels[kind]) {
    return { allowed: false, required: true, kind: kind, amountYuan: amount,
      blockedBy: ['kind'], objectionHolders: [], boardGate: null,
      reason: '事项种类不对，先说清是大额投资、收购交割还是分红方案。' };
  }
  var threshold = CAPOPS_PARAMS.relMajorInvestYuan;
  try {
    if (typeof governanceMajorLineYuan === 'function') {
      var _line = governanceMajorLineYuan();
      if (typeof _line === 'number' && _line > 0) threshold = _line;
    }
  } catch (e) {}
  var boardGate = null, boardBlock = null;
  try {
    if (typeof governanceMajorGate === 'function') {
      boardGate = governanceMajorGate(kind, amount);
      if (boardGate && !boardGate.allowed) {
        boardBlock = boardGate.reason ||
          '这件事是重大事项，须先上董事会表决通过才能执行：先提议案，再开董事会表决。';
      }
    }
  } catch (e) {
    boardBlock = '董事会那边还没核对清楚，这件事先放一放，核对完再办。';
  }
  var v = capopsHolderRelationView();
  var objections = (kind === 'invest' && amount < threshold) ? [] : (v.objections || []);
  var holderBlock = objections.length
    ? objections.map(function (o) {
        return o.label + '正提着异议（' + o.kind + '，关系分 ' + o.score + '）';
      }).join('、') + '，' + labels[kind] + '先停一停。先把提异议那一户的沟通做起来——' +
      '沟通拜访、业绩通报或开说明会，关系分维护回来、异议解除后再办；另一户关系好也不能替这一户解除。'
    : null;
  var blockedBy = [];
  if (holderBlock) blockedBy.push('holderObjection');
  if (boardBlock) blockedBy.push('board');
  var reason;
  if (holderBlock && boardBlock) {
    reason = holderBlock + '另外，' + boardBlock;
  } else if (holderBlock) {
    reason = holderBlock + (boardGate && !boardGate.required
      ? '董事会还没立起来，那边照旧不用表决，这次是新股东异议拦下的。' : '');
  } else if (boardBlock) {
    reason = boardBlock;
  } else if (kind === 'invest' && amount < threshold) {
    reason = '这笔投资没到大额的那条线（' + _coMoney(threshold) +
      '），新股东异议不拦这一笔，照常推进。';
  } else {
    reason = '新股东没有提异议' +
      (boardGate ? '，董事会那边也放行' : '') + '，' + labels[kind] + '照常推进。';
  }
  return { allowed: !blockedBy.length,
    required: !!holderBlock || !!(boardGate && boardGate.required),
    kind: kind, label: labels[kind], amountYuan: amount,
    thresholdYuan: kind === 'invest' ? threshold : null,
    blockedBy: blockedBy,
    objectionHolders: objections.map(function (o) {
      return { key: o.holderKey, holderKey: o.holderKey, label: o.label,
        score: o.score, kind: o.kind };
    }),
    boardGate: boardGate, reason: reason };
}
/* 亲手沟通（分户）：真花钱、真耗时，忙与间隔都按那一户
 * 算，另一户同一天照样能沟通。两户都在册时必须指明跟哪
 * 一户沟通；只有一户在册时不指明就办那一户（旧按钮照用）。 */
function capopsNewHolderRelationAction(kind, holderKey) {
  var act = CAPOPS_PARAMS.relActions[kind];
  if (!act) return { ok: false, reason: '没有这种沟通方式。' };
  if (holderKey && typeof holderKey === 'object') holderKey = holderKey.holder || holderKey.holderKey;
  var presentKeys = CO_NEW_HOLDER_KEYS.filter(function (k) { return _coHolderPresent(k); });
  if (!presentKeys.length) {
    return { ok: false, reason: '眼下没有新股东，这层关系不用维护。转股或员工持股计划二期认购之后再来。' };
  }
  if (!holderKey) {
    if (presentKeys.length > 1) {
      return { ok: false, reason: '眼下转股股东与员工持股计划二期都在册，沟通要分开办：' +
        '先选跟哪一户沟通，两户的花费、耗时与关系分各记各的。' };
    }
    holderKey = presentKeys[0];
  }
  if (CO_NEW_HOLDER_KEYS.indexOf(holderKey) < 0 || presentKeys.indexOf(holderKey) < 0) {
    return { ok: false, reason: _coHolderLabel(holderKey) + '还没入账，这一户不用维护。' };
  }
  var label = _coHolderLabel(holderKey);
  var day = _coDay();
  var box0 = _coRelAccounts(_coPeek());
  var r0 = box0[holderKey];
  if (r0 && day < r0.busyUntilDay) {
    return { ok: false, holderKey: holderKey, reason: '跟' + label +
      '的上一轮沟通还没收尾，要到' + _coDateTxt(r0.busyUntilDay) + '才腾得出手。沟通要花时间，急不来；另一户的沟通不受这一轮影响。' };
  }
  if (r0 && r0.lastActionDay && r0.lastActionDay[kind] != null &&
      day < r0.lastActionDay[kind] + act.cooldownDays) {
    return { ok: false, holderKey: holderKey, reason: '跟' + label + '的' + act.label +
      '刚办过不久，下一次要等到' + _coDateTxt((r0.lastActionDay[kind] + act.cooldownDays)) + '。太勤了对方也吃不消，换一种沟通方式，或等几天。' };
  }
  var cash = _coCash();
  if (cash == null || cash < act.costYuan) {
    return { ok: false, holderKey: holderKey, reason: '跟' + label + '办一轮' + act.label +
      '要花 ' + _coMoney(act.costYuan) + '，账上现金不够，这轮先不办，一分没动。' };
  }
  if (!_coSpend(act.costYuan, '新股东沟通 · ' + label + ' · ' + act.label)) {
    return { ok: false, holderKey: holderKey, reason: act.label + '的钱没划出去，这轮先不办。' };
  }
  var s = _coEnsure();
  if (!s) return { ok: false, reason: '眼下还办不了。' };
  var r = _coEnsureHolderRel(s, day, null, holderKey);
  if (!r) return { ok: false, reason: '眼下没有新股东，这层关系不用维护。' };
  var before = r.score;
  r.score = Math.max(0, Math.min(100, r.score + act.gain));
  r.lastContactDay = day;
  r.busyUntilDay = day + act.days;
  r.lastActionDay[kind] = day;
  r.totalSpentYuan += act.costYuan;
  var resolved = false;
  if (r.objection) {
    var need = (r.objection.kind === '要求说明' && kind === 'meeting')
      ? CAPOPS_PARAMS.relObjectionBelow : CAPOPS_PARAMS.relResolveAt;
    if (r.score >= need) {
      resolved = true;
      _coRelRecord(s, day, '异议解除',
        '这一轮' + act.label + '把话说开了，' + label + '的异议（' + r.objection.kind +
        '）解除。', 0, holderKey);
      r.objection = null;
    }
  }
  var otherKey = holderKey === 'bondholder' ? 'esop2' : 'bondholder';
  var other = s.holderRel ? s.holderRel[otherKey] : null;
  var otherObjection = (other && (other.objection ||
    other.score < CAPOPS_PARAMS.relObjectionBelow))
    ? _coHolderLabel(otherKey) : null;
  var text = '跟' + label + '办了一轮' + act.label + '，花了 ' + _coMoney(act.costYuan) +
    '，前后忙了 ' + act.days + ' 天。' + label + '关系分从 ' + before + ' 涨到 ' + r.score +
    (resolved ? '，这一户的异议已经解除' +
        (otherObjection ? '；不过' + otherObjection + '的异议还挂着，' +
          CO_REL_BLOCKED_TXT + '还得再停一停。' : '，新的资本运作与大额事项可以照常办了。')
      : (r.objection
        ? '，但这一户的异议（' + r.objection.kind + '）还挂着，关系分要维护到 ' +
          CAPOPS_PARAMS.relResolveAt + ' 分才解除，' + CO_REL_BLOCKED_TXT + '还得再停一停。'
        : (r.score >= CAPOPS_PARAMS.relSupportAt
          ? '，' + label + '明确支持公司后续的资本运作' +
            (holderKey === 'bondholder'
              ? '，未了结可转债上限按公司估值的 55% 算（只看这一户）。'
              : '；可转债上限放宽只看转股股东那一户，这一户关系好不算进那条上限。')
          : '。')));
  _coRelRecord(s, day, act.label, text, act.costYuan, holderKey);
  _coLog(s, day, text, -act.costYuan);
  s.lastDay = day;
  _coBump();
  return { ok: true, kind: kind, label: act.label,
    holderKey: holderKey, holderLabel: label,
    costYuan: act.costYuan, days: act.days, busyUntilDay: r.busyUntilDay,
    scoreBefore: before, scoreAfter: r.score,
    level: _coRelLevel(r.score, r.objection),
    objection: r.objection ? { day: r.objection.day, kind: r.objection.kind,
      note: r.objection.note, holderKey: holderKey, label: label, score: r.score } : null,
    objectionResolved: resolved, text: text };
}
/* 日界：久不沟通逐户掉分，掉到线下那一户提异议。 */
function _coHolderRelDay(s, day) {
  var box = s.holderRel;
  if (!box) return false;
  var changed = false;
  CO_NEW_HOLDER_KEYS.forEach(function (k) {
    var r = box[k];
    if (!r) return;
    var gap = day - r.lastContactDay;
    if (gap > 0 && gap % CAPOPS_PARAMS.relDecayEveryDays === 0 && r.score > 0) {
      r.score = Math.max(0, r.score - CAPOPS_PARAMS.relDecayPoints);
      var text = '已经 ' + gap + ' 天没跟' + _coHolderLabel(k) +
        '沟通了，关系凉了一截，这一户的关系分掉到 ' + r.score + '。';
      _coRelRecord(s, day, '久未沟通', text, 0, k);
      _coLog(s, day, text, 0);
      changed = true;
    }
    if (_coRelCheckObjection(s, day, k)) changed = true;
  });
  return changed;
}

/* ================= 日界推进（幂等） ================= */
function capopsV255Tick(day) {
  var s = _coPeek();
  if (!s) return { ok: true, changed: false }; /* 没动过就零变化 */
  _coHeal(s);
  var sync = _coSyncEquity(s); /* 待写回的持股变动在日界补记一次 */
  var target = _coNum(day) != null ? Math.floor(day) : _coDay();
  /* v3.41 B 组：补跑封顶（与 pace/overseas 同口径）——目标日
   * 不越存档上限 36500，补跑窗至多 370 天，毒档负天文基线
   * 不逐日磨到挂死。 */
  target = Math.min(36500, target);
  if (target - s.lastTickDay > 370) s.lastTickDay = target - 370;
  if (target <= s.lastTickDay) return { ok: true, changed: !!(sync && sync.synced) };
  var changed = !!(sync && sync.synced);
  /* 有新股东但某一户关系账还没建（旧档或后入账的那一户）：
   * 那一户从眼下起算 60 分，不追溯掉分，另一户照旧。 */
  if (_coHasNewHolder()) {
    var relAccounts = _coRelAccounts(s);
    var relMissing = CO_NEW_HOLDER_KEYS.some(function (k) {
      return _coHolderPresent(k, s) && !relAccounts[k];
    });
    _coEnsureHolderRel(s, target);
    if (relMissing) changed = true;
  }
  while (s.lastTickDay < target) {
    var d = s.lastTickDay + 1;
    s.bonds.forEach(function (b) { if (_coBondDay(s, b, d)) changed = true; });
    if (_coEsop2Day(s, d)) changed = true;
    if (_coHolderRelDay(s, d)) changed = true;
    /* v2.65：退居二线时分红是大事，日界不自动补付，留着等
     * 老板亲手确认支付；没退居二线照旧自动补付。 */
    if (s.newHolderDiv.payableYuan > 0 &&
        !_coFounderGate('dividend', s.newHolderDiv.payableYuan,
          { probe: true }) &&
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
    esop2: null, newHolderDiv: _coNewHolderDivView(),
    holderRel: capopsHolderRelationView(), holderSupport: capopsHolderSupport(),
    log: []
  };
  if (s) {
    ov.bonds = (Array.isArray(s.bonds) ? s.bonds : []).filter(function (b) { return b && typeof b === 'object'; }).map(function (b) {
      return { id: b.id, principalYuan: b.principalYuan, issueDay: b.issueDay,
        maturityDay: b.maturityDay, couponRate: b.couponRate, convPriceC: b.convPriceC,
        nextCouponDay: b.nextCouponDay, status: b.status,
        couponPaidYuan: b.couponPaidYuan, couponOwedYuan: b.couponOwedYuan,
        convertedShares: b.convertedShares, settledYuan: b.settledYuan };
    });
    ov.bondsOutstandingYuan = _coBondsOutstanding(s);
    ov.buybacks = (Array.isArray(s.buybacks) ? s.buybacks : []).filter(function (x) { return x && typeof x === 'object'; }).map(function (x) {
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
        members: (Array.isArray(e.members) ? e.members : []).filter(function (m) { return m && typeof m === 'object'; }).map(function (m) {
          return { name: m.name, shares: m.shares, paidYuan: m.paidYuan,
            unlockedShares: m.unlockedShares, status: m.status,
            /* v2.81 只读现算、不落键：还在不在职（名单读不到为 null）、
             * 现在补办离职回购要付多少（份额 × 原认购价）。 */
            employed: names ? names.indexOf(m.name) >= 0 : null,
            repurchaseYuan: Math.round(m.shares * e.priceC / 100) };
        }) };
    }
    ov.log = Array.isArray(s.log) ? s.log.slice() : [];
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
      h += '<li>' + _coMoney(b.principalYuan) + ' 可转债，' + _coDateTxt(b.maturityDay) + '到期，转股价每份 ' +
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
      '，锁定期到' + _coDateTxt(e.lockUntilDay) + '，认购款共进账 ' + _coMoney(e.totalSubscribedYuan) + '。</p>';
    if (ov.employees && ov.employees.length) {
      ov.employees.slice(0, 4).forEach(function (name) {
        h += '<div>' + _coEsc(name) + ' <button onclick="GAME.mut.capops.subscribeEsop2(\'' +
          _coEsc(name) + '\',10000)">认购 10,000 份</button></div>';
      });
    } else {
      h += '<p>在职员工名单眼下暂无，认购先办不了。</p>';
    }
    if (e.members.length) {
      /* 待补办的排前面摆，名单再长也不会把补办行截掉 */
      var shownMembers = e.members.filter(function (m) {
        return m.status !== '已离职回购' && m.shares > 0 &&
          (m.status === '待回购' || m.employed === false);
      }).concat(e.members.filter(function (m) {
        return !(m.status !== '已离职回购' && m.shares > 0 &&
          (m.status === '待回购' || m.employed === false));
      })).slice(0, 12);
      h += '<ul>';
      shownMembers.forEach(function (m) {
        h += '<li>' + _coEsc(m.name) + ' 持有 ' + m.shares.toLocaleString('en-US') + ' 份，已解锁 ' +
          m.unlockedShares.toLocaleString('en-US') + ' 份，' + _coEsc(m.status);
        /* v2.81 补办钮：只给已经离职、份额还没买回的人。在职持有
         * 只显示状态，没有钮——这不是踢人钮。办成后份额回池，
         * 池里可认购的份额随之多出来，下一位员工能认购。 */
        if (m.status !== '已离职回购' && m.shares > 0 &&
            (m.status === '待回购' || m.employed === false)) {
          h += '。已离职，份额待买回：现金够了每天自动办，也可以现在补办，' +
            '买回的份额回到池里，下一位员工就能认购。 ' +
            '<button onclick="capopsEsop2LeaveUI(\'' + _coJsStr(m.name) +
            '\')">补办离职回购 · ' + _coMoney(m.repurchaseYuan) + '</button>';
        } else if (m.status !== '已离职回购' && m.employed === null) {
          h += '。在职名单眼下对不上，先不办离职回购。';
        }
        h += '</li>';
      });
      h += '</ul>';
      if (e.members.length > shownMembers.length) {
        h += '<p>名单里还有 ' + (e.members.length - shownMembers.length) +
          ' 人没摆出来，要补办离职回购的都排在前面了。</p>';
      }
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
        h += '<li>' + _coDateTxt(x.day) + ' · ' + _coEsc(x.kind) + '：' + _coEsc(x.note) + '</li>';
      });
      h += '</ul>';
    } else {
      h += '<p>还没有转股、回购、注销或划转的变动记录。</p>';
    }
  }

  h += '<h4>新股东分红账户</h4>';
  h += '<p>转股进来的新股东、员工持股计划二期应得的分红单独记在这个账户，不混进其他股东应付。分红时按 20% 代扣个人所得税，税款随分红现金一并划出、记进代缴账，应付只记税后到手额；到手这笔现金先留公司，支付时真扣现金。应付余额平常会在日界自动支付，现金不够记欠账明说、等现金宽裕重试，也可以亲手提前支付；你退居二线时分红是大事，不自动付，得等你亲手确认。员工持股信托与期权的分红不在这个账户里，不重复计算。</p>';
  var nhd = ov.newHolderDiv || { payableYuan: 0, paidYuan: 0, grossAccruedYuan: 0, taxWithheldYuan: 0, taxPayableYuan: 0, entries: [] };
  var _taxFiledPaidHtml = 0;
  try {
    if (typeof taxfileWithholdingPaidYuan === 'function') {
      _taxFiledPaidHtml = Math.max(0, Math.round(+taxfileWithholdingPaidYuan() || 0));
    }
  } catch (e) {}
  h += '<p>累计税前应得 ' + _coMoney(nhd.grossAccruedYuan || 0) + '，累计代扣个税 ' +
    _coMoney(nhd.taxWithheldYuan || 0) + '（待缴 ' + _coMoney(nhd.taxPayableYuan || 0) +
    (_taxFiledPaidHtml > 0 ? '，已申报缴清 ' + _coMoney(_taxFiledPaidHtml) : '') +
    '），累计已付到手 ' + _coMoney(nhd.paidYuan) + '，应付余额（税后）' + _coMoney(nhd.payableYuan) + '。</p>';
  if (nhd.payableYuan > 0) {
    h += '<p><button onclick="GAME.mut.capops.payNewHolderDividend()">支付新股东分红 ' + _coMoney(nhd.payableYuan) + '</button></p>';
  }
  if (nhd.entries.length) {
    h += '<ul>';
    nhd.entries.slice(-8).reverse().forEach(function (e) {
      h += '<li>' + _coDateTxt(e.day) + ' · ' + _coEsc(e.kind) + ' ' + _coMoney(e.amountYuan) +
        (e.kind === '计提'
          ? '（税前 ' + _coMoney(e.grossYuan) + '，代扣个税 ' + _coMoney(e.taxYuan) +
            '，到手 ' + _coMoney(e.netYuan) + '）'
          : '') +
        '，应付余额 ' + _coMoney(e.balanceAfterYuan) + '。' + _coEsc(e.note) + '</li>';
    });
    h += '</ul>';
  } else {
    h += '<p>还没有新股东分红的记录。转股或二期认购之后再分红，新股东那份会单列在这里。</p>';
  }

  h += '<h4>新股东沟通与关系</h4>';
  var rel = ov.holderRel || capopsHolderRelationView();
  if (!rel.hasNewHolder) {
    h += '<p>眼下没有新股东，不用维护这层关系。转股或员工持股计划二期认购之后，新股东入账，沟通与关系从那时起算。</p>';
  } else {
    h += '<p>' + _coEsc(rel.note) + '</p>';
    if (rel.totalSpentYuan > 0) {
      h += '<p>为维护这两层关系，沟通上累计花了 ' + _coMoney(rel.totalSpentYuan) +
        (rel.legacySpentYuan > 0
          ? '（其中分户之前共用一本账时花了 ' + _coMoney(rel.legacySpentYuan) + '）' : '') +
        '。</p>';
    }
    h += '<p>沟通要花钱也要花时间：跟一户办一轮期间，腾不出手再跟这一户办下一轮，同一件事也不能连着办；另一户的沟通不受影响。久不联系，那一户的关系慢慢就凉；分红欠着哪一户，哪一户心里不痛快。任一户提了异议，新的可转债发行、股份回购、员工持股计划二期设立、大额投资、收购交割与分红方案都先停一停，把提异议那一户维护回来才解除。</p>';
    (rel.holderList || []).forEach(function (one) {
      h += '<h5>' + _coEsc(one.label) + '</h5>';
      h += '<p>' + _coEsc(one.label) + '关系分 ' + one.score + ' 分（满分 100），眼下是「' +
        _coEsc(one.level) + '」。' + _coEsc(one.note) + '</p>';
      if (one.objection) {
        h += '<p>异议挂着：' + (one.objection.day != null
          ? _coDateTxt(one.objection.day) : '') + _coEsc(one.label) + '提了「' +
          _coEsc(one.objection.kind) + '」。' + _coEsc(one.objection.note) + '</p>';
      }
      if (one.totalSpentYuan > 0) {
        h += '<p>跟' + _coEsc(one.label) + '沟通累计花了 ' + _coMoney(one.totalSpentYuan) + '。</p>';
      }
      h += '<p>' + Object.keys(CAPOPS_PARAMS.relActions).map(function (k) {
        var a = CAPOPS_PARAMS.relActions[k];
        return '<button onclick="GAME.mut.capops.holderRelationAction(\'' + k + '\',\'' +
          one.key + '\')">' + _coEsc(a.label) + ' · ' + _coMoney(a.costYuan) +
          ' · 忙 ' + a.days + ' 天</button>';
      }).join(' ') + '</p>';
      if (one.records.length) {
        h += '<ul>';
        one.records.slice(-8).reverse().forEach(function (x) {
          h += '<li>' + _coDateTxt(x.day) + ' · ' + _coEsc(x.kind) + '：' + _coEsc(x.text) + '</li>';
        });
        h += '</ul>';
      } else {
        h += '<p>还没有跟' + _coEsc(one.label) + '沟通过。先登门聊一聊，或把本期经营情况通报过去。</p>';
      }
    });
    h += '<p>' + Object.keys(CAPOPS_PARAMS.relActions).map(function (k) {
      var a = CAPOPS_PARAMS.relActions[k];
      return _coEsc(a.label) + '：' + _coEsc(a.desc);
    }).join('<br>') + '</p>';
  }

  h += '<h4>往来记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。发行、付息、转股、回购、认购的每一笔都会记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (entry) {
      h += '<li>' + _coDateTxt(entry.day) + '：' + _coEsc(entry.text) + '</li>';
    });
    h += '</ul>';
  }
  h += '</div>';
  return h;
}

/* v2.81 二期离职回购补办钮的回话：先确认、办完把结果说给老板听，
 * 办不成也明说原因（在职拒绝、现金不够都在这里露面，不静默）。 */
function capopsEsop2LeaveUI(name) {
  try {
    if (typeof confirm === 'function' &&
        !confirm('补办' + name + '的离职回购吗？公司按原认购价把他的二期份额买回，钱从公司账上出，份额回到池里。')) {
      return { ok: false, reason: '先不办。' };
    }
  } catch (e) {}
  var r = null;
  try { r = GAME.mut.capops.esop2Leave(name); } catch (e) { r = null; }
  if (!r) r = { ok: false, reason: '这笔回购眼下办不了，回头再试。' };
  try {
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.text : r.reason);
  } catch (e) {}
  return r;
}

/* ---------------- sel / mut 薄注册 ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.capopsOverview) GAME.sel.capopsOverview = capopsOverview;
    if (GAME.sel && !GAME.sel.capopsEquityView) GAME.sel.capopsEquityView = _coEquityView;
    if (GAME.sel && !GAME.sel.capopsEquitySplit) GAME.sel.capopsEquitySplit = capopsEquitySplit;
    if (GAME.sel && !GAME.sel.capopsNewHolderDivView) GAME.sel.capopsNewHolderDivView = _coNewHolderDivView;
    if (GAME.sel && !GAME.sel.capopsHolderRelationView) GAME.sel.capopsHolderRelationView = capopsHolderRelationView;
    if (GAME.sel && !GAME.sel.capopsHolderSupport) GAME.sel.capopsHolderSupport = capopsHolderSupport;
    if (GAME.sel && !GAME.sel.capopsHolderMajorGate) GAME.sel.capopsHolderMajorGate = capopsHolderMajorGate;
    if (GAME.sel && !GAME.sel.capopsEquitySnapshot) GAME.sel.capopsEquitySnapshot = capopsEquitySnapshot;
    if (GAME.mut && !GAME.mut.capops) {
      GAME.mut.capops = { issueBond: capopsIssueBond,
        convertBond: function (id, opts) { return capopsMajorAct('convertBond', id, null, opts); },
        repayBond: capopsRepayBond, redeemBond: capopsRedeemBond,
        buyback: function (n, opts) { return capopsMajorAct('buyback', n, null, opts); },
        cancelTreasury: function (n, opts) { return capopsMajorAct('cancelTreasury', n, null, opts); },
        allocateTreasuryToEsop2: function (n, opts) { return capopsMajorAct('allocateTreasuryToEsop2', n, null, opts); },
        setupEsop2: function (o) { return capopsMajorAct('setupEsop2', o, null, o); },
        subscribeEsop2: function (name, n, opts) { return capopsMajorAct('subscribeEsop2', name, n, opts); },
        esop2Leave: capopsEsop2Leave,
        payNewHolderDividend: function (amt, opts) { return capopsMajorAct('payNewHolderDividend', amt, null, opts); },
        holderRelationAction: capopsNewHolderRelationAction,
        /* v2.81：capopsMajorAct 是七个子动作共用的内部入口（转股/回购/
         * 注销/划转/设立二期/认购/支付新股东分红各自有钮、各自从
         * 真实对象行取参数），不再单独挂出来，免得绕过子动作那道
         * 大事确认与参数来源。函数本身保留，供上面的包装层调用。 */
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
 *    的 equity 字段 / GAME.sel.capopsEquityView()。
 * 6) v2.58：新股东分红计提改税后口径（plan.amountYuan 为
 *    税后到手，grossYuan/taxYuan/netYuan 三数对平，amountC
 *    仍为税前分值供分红执行处算其他股东应付；代扣记
 *    capops.newHolderDiv 的 taxWithheldYuan/taxPayableYuan
 *    并同步资本账 taxPayableC，分红执行处无需改）。新股东
 *    关系 capops.holderRel（旧档懒建），动作走
 *    GAME.mut.capops.holderRelationAction('call'|'briefing'|
 *    'meeting')，支持/异议出口 GAME.sel.capopsHolderSupport()
 *    （blocksCapitalOps / cbCapRatio），异议拦截已在
 *    capops 内对发债/回购/设立二期生效；日界掉分与异议在
 *    capopsV255Tick 内。估值基准日快照：报告生成处调
 *    capopsEquitySnapshot() 存进报告 holderSnapshot（估值
 *    报告页已接 valAttachHolderSnapshot），拆分调
 *    capopsEquitySplit(equityC, rep.holderSnapshot)。
 * 7) v2.59 分户：capops.holderRel 改为两户各一本
 *    { bondholder, esop2, legacySpentYuan, migratedDay }
 *    （旧共用账在 restore/tick/动手时迁移，迁移说法见文件
 *    头第 8 条；只读视图投影展示、不落键）。沟通动作
 *    GAME.mut.capops.holderRelationAction(kind, holderKey)，
 *    holderKey 为 'bondholder' / 'esop2'，两户都在册时
 *    必传、只有一户时可省。视图 capopsHolderRelationView()
 *    带 holders/holderList/objections 逐户给，带 holderKey
 *    只看一户；capopsHolderSupport() 的 cbCapRatio 只按
 *    转股股东户判（cbCapBasis/cbCapNote 明示），
 *    blocksCapitalOps/blocksMajorOps 看任一户异议。异议
 *    扩围守卫 GAME.sel.capopsHolderMajorGate(kind,
 *    amountYuan)，kind 为 invest/acquire/dividend，只读
 *    不落键，与 governanceMajorGate 并排核对（没立董事会
 *    时董事会那边照旧放行）；集成组须在动钱之前把它接进
 *    大额投资、收购交割（acquire 交割处）、分红方案
 *    （capital 分红处，分红计划 plan.holderGate 已带这份
 *    核对结果）三处执行点，拦下时把 reason 显示给老板、
 *    一分不动。发可转债/回购/设立二期的异议拦截已在
 *    capops 内生效，不用另接。 */
