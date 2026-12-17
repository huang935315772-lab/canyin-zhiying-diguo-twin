/* ================= 个人与财富中心（sandbox/wealth368.js）v3.68 =================
 * 创始人私人生活页新增「个人与财富中心」卡第一步：老板
 * 个人家底一屏看清，与公司账严格分开，公司的钱一分不
 * 摆进个人家底、也一分不动。
 *   ① 一屏摆现账：个人现金（个人银行账户）、备用金（单
 *      独放着的个人钱，仍是老板自己的）、持股估值（自家
 *      公司持股与证券持仓分开摆，都标明是估值、不是现
 *      金；市值涨了只是账面好看，不给个人账户、更不给
 *      公司加现金，真卖出才有钱到账）、房产车辆估值（其
 *      他收藏理财另列，免得对不上）、负债、净资产（现金
 *      加备用金加证券账户现金加持股估值加房车等估值减
 *      负债）。还没上市，自家持股只摆控股比例、市值明说
 *      暂缺、未计入净资产，绝不假上市编市值；上市了读
 *      总股本、控股比例与最近股价算持股估值。读不到的账
 *      明说暂缺、不编数，缺了要紧的一笔净资产就明说暂
 *      缺，不拿零冒充。
 *   ② 每月持有成本与个人账单对照：房子车子等每月打理
 *      费、租着用的房车租金、车辆折旧（估算，不扣现金）
 *      读名下资产现账；每月固定账单、本月到手收入、净
 *      现金流、下一期扣款日子读个人月度账单那张卡的现
 *      账（personal355View，只读不改）。持有成本已经含
 *      在每月账单里，对照时明说、不再加一遍。个人现金
 *      加备用金够付几个月账单、备用金单独够几个月，都
 *      照现账算摆出来。与个人月度账单的净资产对照，差
 *      在哪儿（备用金单独放着、自家持股估值计没计入）
 *      一句说清，不让两张卡各说各话。
 *   ③ 亲手动作两件，都只动个人这本账：
 *      · 定一个财富小目标：备用金先备十万、备足三十
 *        万、备足六十万三选一。定目标不花钱，进度就看
 *        备用金备了多少；备满了就是办成了。改主意放下
 *        先问一句再确认，备用金还单独放着、不凭空消
 *        失；刚放下或刚办成，隔些日子再定新的。
 *      · 把闲钱挪到备用金单独放着 / 挪回个人账户：每
 *        笔真扣或真退回个人账户，只走一处出口
 *        （_wealth368MovePersonal），个人流水留一笔凭
 *        证，绝不动公司现金；钱不够明说差多少、什么都
 *        不动。挪回先问一句再确认，钱不锁死。挪进挪出
 *        隔些日子再挪下一笔，不一天来回倒。备用金仍是
 *        老板个人的钱，挪进挪出净资产不变，只是放的位
 *        置变了，卡上明说。
 *   ④ 回看对照只读现账：近一个月与再往前一个月，往备
 *      用金挪了多少、挪回多少、净增多少，摆在一起对
 *      照；最近一次定目标或挪钱时净资产多少、现在多
 *      少，也对照摆出来。不另记一份账，不给经营添任何
 *      好处，来客与营收一分不受影响。
 * 状态挂 GAME.state.cross.wealth368（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看卡、看家底都不落键，第一次
 * 真定小目标或真挪一笔才落键；旧档没有这一格照常打开，
 * 开局零变化。文案只写游戏世界里的事，日期一律年月日，
 * 按钮不小于 44px、带字带形，深玻璃面板浮在城市之上。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 founder/founder.js 与
 *     personal355.js 之后（个人账户、名下资产、个人月
 *     度账单、上市与持股现账都守卫读取，未拼入也不报
 *     错：读不到明说暂缺，花钱的动作会被婉拒、零副作
 *     用）；
 *   - 挂载：创始人私人生活页 personal359Mount 之后加
 *     wealth368Mount(el, rerender) 一行（rerender 为整
 *     页重画回调，不给则卡内自重画）；或
 *     wealth368CardHTML() 摆卡 + wealth368Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 wealth368Restore(存档里的
 *     cross.wealth368，旧档传 undefined 清残留），与
 *     personal355Restore 同处调用；只读看现状调
 *     wealth368View()。动作入口：wealth368GoalSet(goalId)
 *     定小目标（reserve100 / reserve300 / reserve600）、
 *     wealth368ReserveIn(yuan) 挪进备用金、
 *     wealth368ReserveOut(yuan, true) 挪回个人账户（不
 *     带确认只问一句）、wealth368GoalDrop(true) 放下小
 *     目标（不带确认只问一句），或统一走
 *     wealth368Act(act, arg, confirmed)。
 * 函数名查重：wealth368 / _wealth368 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过）。 */
var _wealth368Params = {
  moveCooldownDays: 7,    /* 挪进挪出备用金，隔这么久再挪下一笔 */
  dropCooldownDays: 14,   /* 小目标放下后，隔这么久再定新的 */
  doneCooldownDays: 7,    /* 小目标办成后，隔这么久再定新的 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  histCap: 24,            /* 定目标挪钱这些事留最近二十四条 */
};
var _wealth368Goals = [
  { id: 'reserve100', name: '备用金先备十万', mark: '✦', targetYuan: 100000,
    when: '先把十万闲钱单独放着，家里店里有个急事不慌' },
  { id: 'reserve300', name: '备用金备足三十万', mark: '◆', targetYuan: 300000,
    when: '三十万单独放着，几个月个人账单都有着落' },
  { id: 'reserve600', name: '备用金备足六十万', mark: '★', targetYuan: 600000,
    when: '六十万单独放着，日子过得更从容些' },
];
var _wealth368MoveSteps = [5000, 10000, 20000, 50000];
var _wealth368Msg = '';
var _wealth368Confirm = ''; /* 挪回或放下先问一句，只记在眼前 */

/* ---------- 小工具 ---------- */
function _wealth368Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _wealth368Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _wealth368Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _wealth368Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _wealth368Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _wealth368Y(c) { return Math.round((+c || 0)) / 100; }
/* 名下资产读数封顶：单件估值最高二十亿、每月打理费与租
 * 金最高一百万，坏账塞个天文数不毒卡面与净资产。 */
function _wealth368AssetYuan(c, capYuan) {
  var n = +c;
  if (!isFinite(n) || n <= 0) return 0;
  return Math.min(capYuan, Math.round(n) / 100);
}
function _wealth368GoalOf(goalId) {
  var found = null;
  _wealth368Goals.forEach(function (g) { if (g.id === goalId) found = g; });
  return found;
}
function _wealth368Round1(v) { return Math.round(v * 10) / 10; }

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _wealth368HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.wealth368 &&
      typeof GAME.state.cross.wealth368 === 'object' &&
      !Array.isArray(GAME.state.cross.wealth368));
  } catch (e) { return false; }
}
function _wealth368Blank(today) {
  return { v: 1, seq: 0, startedDay: today, reserveYuan: 0,
    lastMoveDay: 0, goal: null, goalCooldownUntil: 0, history: [],
    stats: { goalSets: 0, reserveIns: 0, reserveOuts: 0, goalDone: 0,
      goalDrops: 0, movedInTotal: 0, movedOutTotal: 0 } };
}
var _wealth368HistKinds = ['goal-set', 'reserve-in', 'reserve-out',
  'goal-done', 'goal-drop'];
/* 坏档清洗：认不出的目标、未来日子、天文数、多余格子一
 * 律收回界内。只清洗已有状态，不给旧档添格。 */
function _wealth368Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _wealth368Day();
  var clampDay = function (v) {
    return Math.min(today, Math.round(_wealth368Num(v, 0, 100000, 0)));
  };
  st.v = 1;
  st.seq = Math.round(_wealth368Num(st.seq, 0, 1000000, 0));
  st.startedDay = clampDay(st.startedDay);
  st.reserveYuan = Math.round(_wealth368Num(st.reserveYuan, 0, 1000000000, 0));
  st.lastMoveDay = clampDay(st.lastMoveDay);
  var goal = st.goal;
  var preset = goal && typeof goal === 'object' && !Array.isArray(goal)
    ? _wealth368GoalOf(goal.id) : null;
  if (preset) {
    var doneDay = clampDay(goal.doneDay);
    if (!doneDay && st.reserveYuan >= preset.targetYuan) {
      doneDay = st.lastMoveDay || clampDay(goal.setDay);
    }
    st.goal = {
      id: preset.id, name: preset.name, targetYuan: preset.targetYuan,
      setDay: clampDay(goal.setDay), doneDay: doneDay,
    };
  } else {
    st.goal = null;
  }
  /* 可以记到往后，但不许记到天边去 */
  st.goalCooldownUntil = Math.round(
    _wealth368Num(st.goalCooldownUntil, 0, today + 90, 0));
  if (st.goalCooldownUntil <= today) st.goalCooldownUntil = 0;
  st.history = (Array.isArray(st.history) ? st.history : [])
    .filter(function (x) {
      return x && typeof x === 'object' && x.text &&
        _wealth368HistKinds.indexOf(x.kind) >= 0;
    })
    .slice(0, _wealth368Params.histCap)
    .map(function (x) {
      return { day: clampDay(x.day), kind: x.kind,
        text: String(x.text).slice(0, 300),
        amountYuan: Math.round(_wealth368Num(x.amountYuan, 0, 1000000000, 0)),
        netWorthYuan: (typeof x.netWorthYuan === 'number' && isFinite(x.netWorthYuan))
          ? Math.round(_wealth368Num(x.netWorthYuan, -100000000000, 100000000000, 0))
          : null };
    });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats))
    ? st.stats : {};
  st.stats = {
    goalSets: Math.round(_wealth368Num(stats.goalSets, 0, 100000, 0)),
    reserveIns: Math.round(_wealth368Num(stats.reserveIns, 0, 100000, 0)),
    reserveOuts: Math.round(_wealth368Num(stats.reserveOuts, 0, 100000, 0)),
    goalDone: Math.round(_wealth368Num(stats.goalDone, 0, 100000, 0)),
    goalDrops: Math.round(_wealth368Num(stats.goalDrops, 0, 100000, 0)),
    movedInTotal: Math.round(_wealth368Num(stats.movedInTotal, 0, 1000000000, 0)),
    movedOutTotal: Math.round(_wealth368Num(stats.movedOutTotal, 0, 1000000000, 0)),
  };
  /* 备用金只认真挪进挪出的差额：账上没有挪入记录的钱不认，
   * 改档塞进来的备用金不能凭空挪回个人账户。 */
  st.reserveYuan = Math.min(st.reserveYuan,
    Math.max(0, st.stats.movedInTotal - st.stats.movedOutTotal));
  if (st.goal && st.goal.doneDay && st.reserveYuan < st.goal.targetYuan) {
    st.goal.doneDay = 0;
  }
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'startedDay', 'reserveYuan', 'lastMoveDay', 'goal',
      'goalCooldownUntil', 'history', 'stats'].indexOf(k) < 0) {
      delete st[k];
    }
  });
  return st;
}
function _wealth368Peek() {
  if (!_wealth368HasState()) return null;
  try { return _wealth368Clean(JSON.parse(JSON.stringify(GAME.state.cross.wealth368))); } catch (e) { return null; }
}
function _wealth368Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_wealth368HasState()) GAME.state.cross.wealth368 = _wealth368Blank(_wealth368Day());
  return _wealth368Clean(GAME.state.cross.wealth368);
}
/* 读档后以存档为准：传存档里的 wealth368，旧档传
 * undefined 删掉残留，不串档。 */
function wealth368Restore(saved) {
  if (arguments.length === 0) return _wealth368Peek();
  _wealth368Msg = ''; _wealth368Confirm = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.wealth368 = _wealth368Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.wealth368;
  }
  return _wealth368Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
/* 名下资产与欠款的账：已有原账读原账；还没落键时读开局
 * 名下那套房那辆车的样子（fdrState(false) 只看不落键）；
 * 两样都读不到就明说暂缺。与个人月度账单同一本账。 */
function _wealth368FlView() {
  try {
    var fl = GAME.state.founderLife;
    if (fl && typeof fl === 'object' && !Array.isArray(fl)) return { fl: fl, landed: true };
  } catch (e) {}
  try {
    if (typeof fdrState === 'function') {
      var seed = fdrState(false);
      if (seed && typeof seed === 'object') return { fl: seed, landed: false };
    }
  } catch (e) {}
  return null;
}
function _wealth368Cap() {
  try {
    var cap = GAME.state.capital;
    if (cap && typeof cap === 'object' && !Array.isArray(cap)) return cap;
  } catch (e) {}
  return null;
}
function _wealth368BankYuan(cap) {
  var a = cap && cap.accounts ? cap.accounts.founder : null;
  if (a && typeof a.bankC === 'number' && isFinite(a.bankC)) {
    return Math.round(_wealth368Num(a.bankC, -10000000000000, 10000000000000, 0)) / 100;
  }
  try {
    if (typeof _fdrBankC === 'function') {
      var b = _fdrBankC();
      if (typeof b === 'number' && isFinite(b)) return Math.round(b) / 100;
    }
  } catch (e) {}
  return null;
}
/* 证券账户现金与持仓估值：账户账还没建时按个人月度账单
 * 的口径记零并明说；账在、持仓在、却认不出价钱时明说
 * 暂缺，不拿零冒充。 */
function _wealth368Sec(cap) {
  var a = cap && cap.accounts ? cap.accounts.founder : null;
  if (!a || typeof a !== 'object') {
    return { cashYuan: 0, positionsYuan: 0, known: false };
  }
  var sec = a.sec && typeof a.sec === 'object' ? a.sec : {};
  var cashC = 0;
  ['availC', 'frozenC', 'unsettledC'].forEach(function (k) {
    if (typeof sec[k] === 'number' && isFinite(sec[k])) {
      cashC += _wealth368Num(sec[k], -10000000000000, 10000000000000, 0);
    }
  });
  var pos = a.pos && typeof a.pos === 'object' && !Array.isArray(a.pos) ? a.pos : {};
  var hasPos = Object.keys(pos).some(function (sym) {
    return pos[sym] && (+pos[sym].qty || 0) > 0;
  });
  var positionsYuan = 0;
  if (hasPos) {
    var priced = null;
    try {
      if (typeof capPosValueC === 'function') priced = capPosValueC(cap, 'founder');
    } catch (e) { priced = null; }
    if (typeof priced !== 'number' || !isFinite(priced)) {
      return { cashYuan: _wealth368Y(cashC), positionsYuan: null, known: true };
    }
    positionsYuan = Math.min(100000000000, Math.max(0, _wealth368Y(priced)));
  }
  return { cashYuan: _wealth368Y(cashC), positionsYuan: positionsYuan, known: true };
}
/* 自家公司持股：未上市只摆控股比例、市值暂缺；上市了读
 * 总股本与最近股价算估值。挂牌日在往后就不算已上市。 */
function _wealth368OwnShares(cap, today) {
  var eq = cap && cap.equityStruct && typeof cap.equityStruct === 'object'
    ? cap.equityStruct : null;
  var pct = eq && typeof eq.founderPct === 'number' && isFinite(eq.founderPct)
    ? Math.round(_wealth368Num(eq.founderPct, 0, 100, 0) * 100) / 100 : null;
  var L = cap && cap.listed && typeof cap.listed === 'object' && !Array.isArray(cap.listed)
    ? cap.listed : null;
  var sharesTotal = L ? Math.round(_wealth368Num(L.sharesTotal, 0, 1000000000000, 0)) : 0;
  var listDay = L ? Math.round(_wealth368Num(L.listDay, 0, 100000, 0)) : 0;
  var listed = !!(L && L.listed && typeof L.code === 'string' && L.code &&
    sharesTotal > 0 && !(listDay > today));
  if (!listed) {
    return { listed: false, pct: pct, shares: null, priceYuan: null,
      valueYuan: null,
      text: pct == null
        ? '自家公司还没上市，控股比例的账也还没对上，持股估值暂缺，未计入净资产。'
        : '自家公司还没上市，你控股' + pct +
          '%，持股估值暂缺，未计入净资产；等真挂牌上市了再按股价算。' };
  }
  var priceC = null, barDay = null;
  (Array.isArray(L.bars) ? L.bars.slice(-2000) : []).forEach(function (b) {
    if (!b || typeof b !== 'object') return;
    var d = Math.round(+b.d || 0), c = Math.round(+b.c || 0);
    if (!(d > 0 && c > 0 && c <= 10000000) || d > today) return;
    if (barDay == null || d >= barDay) { barDay = d; priceC = c; }
  });
  if (priceC == null && Math.round(+L.issuePriceC || 0) > 0 &&
      Math.round(+L.issuePriceC) <= 10000000) {
    priceC = Math.round(+L.issuePriceC);
  }
  var shares = pct == null ? null : Math.round(sharesTotal * pct / 100);
  if (shares == null || priceC == null) {
    return { listed: true, pct: pct, shares: shares,
      priceYuan: priceC == null ? null : priceC / 100, valueYuan: null,
      text: '自家公司已经上市，但' +
        (shares == null ? '你持有多少股的账还没对上' : '最近股价还没对上') +
        '，持股估值暂缺，净资产先看不了，不编数。' };
  }
  var valueYuan = Math.min(1000000000000, Math.round(shares * priceC / 100));
  return { listed: true, pct: pct, shares: shares, priceYuan: priceC / 100,
    valueYuan: valueYuan,
    text: '自家公司持股' + shares.toLocaleString('zh-CN') + '股（控股' + pct +
      '%），按股价' + _wealth368Money(priceC / 100) + '算估值' +
      _wealth368Money(valueYuan) +
      '。这是估值、不是现金：股价涨了只是账面好看，不给个人账户、更不给公司加现金，真卖出才有钱到账。' };
}
var _wealth368KindNames = { house: '房产', car: '车辆', collect: '收藏', fin: '理财' };
/* 个人家底现账：现金、备用金、持股、房车、负债、净资产，
 * 与每月持有成本。一处算清，卡面与动作都认这一份。 */
function _wealth368Books() {
  var today = _wealth368Day();
  var st = _wealth368Peek();
  var reserveYuan = st ? st.reserveYuan : 0;
  var flv = _wealth368FlView();
  var cap = _wealth368Cap();
  var missing = [];
  var cashYuan = _wealth368BankYuan(cap);
  if (cashYuan == null) missing.push('个人银行账户余额暂缺，现金和净资产先看不了。');
  var sec = _wealth368Sec(cap);
  if (!sec.known) {
    missing.push('个人银行与证券的账还没对上，证券账户现金与持仓先按零看，账对上了再摆。');
  }
  if (sec.positionsYuan == null) {
    missing.push('证券持仓的价钱还没对上，持仓估值暂缺，净资产先看不了。');
  }
  var own = _wealth368OwnShares(cap, today);
  var houseYuan = null, carYuan = null, otherYuan = null;
  var holdingCashYuan = null, depreciationYuan = null;
  var debtsYuan = null, debtLines = [];
  if (!flv) {
    missing.push('你名下房子车子和欠款的账还没对上，房车估值、负债和净资产先看不了。');
  } else {
    var fl = flv.fl;
    houseYuan = 0; carYuan = 0; otherYuan = 0;
    holdingCashYuan = 0; depreciationYuan = 0;
    (Array.isArray(fl.assets) ? fl.assets.slice(0, 1000) : []).forEach(function (a) {
      if (!a || typeof a !== 'object' || a.status === '已售') return;
      var rented = a.status === '租赁中';
      if (!rented && (a.status === '持有' || a.status === '出售中')) {
        var v = _wealth368AssetYuan(a.valueC, 2000000000);
        if (a.kind === 'house') houseYuan += v;
        else if (a.kind === 'car') carYuan += v;
        else otherYuan += v;
      }
      holdingCashYuan += rented
        ? _wealth368AssetYuan(a.rentC, 1000000)
        : _wealth368AssetYuan(a.monthCostC, 1000000);
      if (!rented && a.kind === 'car' && typeof a.driftAnnual === 'number' &&
          isFinite(a.driftAnnual) && a.driftAnnual < 0) {
        depreciationYuan += Math.round(
          _wealth368AssetYuan(a.valueC, 2000000000) *
          Math.min(0.5, -a.driftAnnual) / 12);
      }
    });
    debtsYuan = 0;
    (Array.isArray(fl.debts) ? fl.debts.slice(0, 200) : []).forEach(function (d) {
      if (!d || typeof d !== 'object' || !(+d.balanceC > 0)) return;
      var bal = _wealth368AssetYuan(d.balanceC, 2000000000);
      debtsYuan += bal;
      debtLines.push({ id: String(d.id || ''), kind: String(d.kind || ''),
        name: String(d.name || '一笔欠款').slice(0, 40), balanceYuan: bal,
        monthPayYuan: _wealth368AssetYuan(d.monthPayC, 1000000) });
    });
  }
  var holdingsYuan = (sec.positionsYuan == null || own.valueYuan == null)
    ? null : sec.positionsYuan + own.valueYuan;
  var netWorthYuan = null;
  if (cashYuan != null && sec.positionsYuan != null && houseYuan != null &&
      debtsYuan != null && !(own.listed && own.valueYuan == null)) {
    netWorthYuan = Math.round(cashYuan + reserveYuan + sec.cashYuan +
      sec.positionsYuan + (own.valueYuan || 0) +
      houseYuan + carYuan + otherYuan - debtsYuan);
  }
  return {
    today: today, st: st, reserveYuan: reserveYuan,
    known: !!(flv || cap || cashYuan != null),
    cashYuan: cashYuan, secCashYuan: sec.cashYuan, secKnown: sec.known,
    positionsYuan: sec.positionsYuan, own: own, holdingsYuan: holdingsYuan,
    houseYuan: houseYuan, carYuan: carYuan, otherYuan: otherYuan,
    propertyVehicleYuan: houseYuan == null ? null : houseYuan + carYuan,
    debtsYuan: debtsYuan, debtLines: debtLines,
    netWorthYuan: netWorthYuan,
    holdingCashYuan: holdingCashYuan, depreciationYuan: depreciationYuan,
    missing: missing,
  };
}
/* 个人月度账单现账：每月账单、本月到手、净现金流与它那
 * 份净资产，只读对照，不改那张卡的账。 */
function _wealth368Bill355() {
  var v = null;
  try {
    if (typeof personal355View === 'function') v = personal355View();
  } catch (e) { v = null; }
  if (!v || !v.known || !v.bill || !v.income || !v.four) return null;
  var num = function (x) {
    return (typeof x === 'number' && isFinite(x)) ? Math.round(x) : null;
  };
  return {
    monthTxt: String(v.monthTxt || ''),
    billYuan: num(v.bill.totalYuan),
    incomeYuan: num(v.income.totalYuan),
    netCashflowYuan: num(v.netCashflowYuan),
    billStatusTxt: String(v.bill.statusTxt || ''),
    nextDueTxt: String(v.bill.nextDueTxt || ''),
    netWorthYuan: num(v.four.netWorthYuan),
  };
}
function _wealth368Hist(st, today, kind, text, amountYuan) {
  var books = _wealth368Books();
  st.history.unshift({ day: today, kind: kind, text: text,
    amountYuan: Math.round(amountYuan || 0),
    netWorthYuan: books.netWorthYuan });
  if (st.history.length > _wealth368Params.histCap) {
    st.history.length = _wealth368Params.histCap;
  }
}

/* ---------- 个人账户一处出口：挪进挪出都从这里走 ---------- */
function _wealth368BankReady() {
  return typeof _fdrBankC === 'function' &&
    typeof _fdrBankAddC === 'function' && typeof fdrState === 'function';
}
function _wealth368BankCheck(costYuan) {
  if (!_wealth368BankReady()) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不挪钱，钱一分没动。' };
  }
  var bankC = null;
  try { bankC = _fdrBankC(); } catch (e) { bankC = null; }
  if (typeof bankC !== 'number' || !isFinite(bankC)) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不挪钱，钱一分没动。' };
  }
  var bankYuan = Math.max(0, Math.floor(bankC / 100));
  if (bankYuan < costYuan) {
    return { ok: false, reason: 'balance',
      msg: '你个人账户里只剩' + _wealth368Money(bankYuan) + '，不够挪这笔的' +
        _wealth368Money(costYuan) + '，还差' +
        _wealth368Money(costYuan - bankYuan) +
        '；备用金只能挪自己的闲钱，不能动公司的钱，钱一分没动。' };
  }
  return null;
}
/* deltaYuan 负数挪进备用金、正数挪回个人账户。先动个人
 * 账户，动成了留一笔凭证；凭证记不下就原样退回。 */
function _wealth368MovePersonal(deltaYuan, voucherNote, today) {
  var moved = false;
  try { moved = !!_fdrBankAddC(deltaYuan * 100); } catch (e) { moved = false; }
  if (!moved) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户这笔钱划不出去，先不挪，钱一分没动。' };
  }
  var noted = false;
  try {
    var fl = fdrState(true);
    if (fl && Array.isArray(fl.ledger)) {
      fl.ledger.push({ day: today, kind: 'other',
        amountC: deltaYuan * 100, note: voucherNote });
      noted = true;
    }
  } catch (e) { noted = false; }
  if (!noted) {
    try { _fdrBankAddC(-deltaYuan * 100); } catch (e) {}
    return { ok: false, reason: 'bank',
      msg: '这笔钱记不下凭证，先不挪，钱已经原样留在个人账户。' };
  }
  return { ok: true };
}
function _wealth368MoveReady(st, today) {
  if (st && st.lastMoveDay &&
      st.lastMoveDay + _wealth368Params.moveCooldownDays > today) {
    return { ok: false, reason: 'moveCooldown',
      msg: '上一笔刚在' + _wealth368Date(st.lastMoveDay) + '挪过，' +
        _wealth368Date(st.lastMoveDay + _wealth368Params.moveCooldownDays) +
        '之后再挪下一笔，钱慢慢备、不来回倒。' };
  }
  return null;
}

/* ---------- 回看对照：近一个月对再往前一个月 ---------- */
function _wealth368ReviewView(st, today, books) {
  var windowDays = _wealth368Params.windowDays;
  var bucket = function (fromDay, toDay) {
    var out = { movedInYuan: 0, movedOutYuan: 0, netYuan: 0 };
    if (!st) return out;
    st.history.forEach(function (h) {
      if (h.day <= fromDay || h.day > toDay) return;
      if (h.kind === 'reserve-in') out.movedInYuan += h.amountYuan;
      else if (h.kind === 'reserve-out') out.movedOutYuan += h.amountYuan;
    });
    out.netYuan = out.movedInYuan - out.movedOutYuan;
    return out;
  };
  var recent = bucket(today - windowDays, today);
  var earlier = bucket(today - windowDays * 2, today - windowDays);
  var lastSnap = null;
  if (st) {
    for (var i = 0; i < st.history.length; i++) {
      if (st.history[i].netWorthYuan != null) {
        lastSnap = { day: st.history[i].day,
          dateTxt: _wealth368Date(st.history[i].day),
          netWorthYuan: st.history[i].netWorthYuan };
        break;
      }
    }
  }
  var text = '近一个月往备用金挪了' + _wealth368Money(recent.movedInYuan) +
    '、挪回' + _wealth368Money(recent.movedOutYuan) + '，净增' +
    _wealth368Money(recent.netYuan) + '；再往前一个月挪了' +
    _wealth368Money(earlier.movedInYuan) + '、挪回' +
    _wealth368Money(earlier.movedOutYuan) + '，净增' +
    _wealth368Money(earlier.netYuan) + '。';
  if (lastSnap && books.netWorthYuan != null) {
    var diff = books.netWorthYuan - lastSnap.netWorthYuan;
    text += lastSnap.dateTxt + '那回记下时净资产' +
      _wealth368Money(lastSnap.netWorthYuan) + '，现在' +
      _wealth368Money(books.netWorthYuan) + '，' +
      (diff > 0 ? '多了' + _wealth368Money(diff)
        : diff < 0 ? '少了' + _wealth368Money(-diff) : '没变') +
      '；挪进挪出备用金本身不增减净资产，变化来自工资分红、账单与估值涨跌。';
  }
  return { recent: recent, earlier: earlier, lastSnap: lastSnap, text: text };
}

/* ---------- 只读现状 ---------- */
function wealth368View() {
  var books = _wealth368Books();
  var today = books.today;
  var st = books.st;
  var bill = _wealth368Bill355();
  var missing = books.missing.slice();
  if (!bill) {
    missing.push('个人月度账单的账还没对上，每月账单与本月到手暂缺，先只看持有成本。');
  }
  var coverMonths = null, reserveCoverMonths = null;
  if (bill && bill.billYuan > 0 && books.cashYuan != null) {
    coverMonths = _wealth368Round1(
      Math.max(0, books.cashYuan + books.reserveYuan) / bill.billYuan);
    reserveCoverMonths = _wealth368Round1(books.reserveYuan / bill.billYuan);
  }
  var monthlyText;
  if (!bill) {
    monthlyText = books.holdingCashYuan == null
      ? '每月持有成本暂缺，个人月度账单也还没对上，先不编数。'
      : '房子车子等每月打理费与租金一共' +
        _wealth368Money(books.holdingCashYuan) +
        (books.depreciationYuan > 0
          ? '，车辆估值每月约少' + _wealth368Money(books.depreciationYuan) +
            '（估算，不扣现金）' : '') +
        '。个人月度账单还没对上，每月账单总额暂缺。';
  } else {
    monthlyText = '房子车子等每月打理费与租金一共' +
      _wealth368Money(books.holdingCashYuan || 0) +
      (books.depreciationYuan > 0
        ? '，车辆估值每月约少' + _wealth368Money(books.depreciationYuan) +
          '（估算，不扣现金）' : '') +
      '；这笔已经含在每月固定账单' + _wealth368Money(bill.billYuan) +
      '里，不再加一遍。' + bill.monthTxt + '你个人到手' +
      _wealth368Money(bill.incomeYuan) + '，照本月到手减每月账单算净现金流' +
      _wealth368Money(bill.netCashflowYuan) + '。' + bill.billStatusTxt +
      (coverMonths == null ? ''
        : '个人现金加备用金够付约' + coverMonths + '个月账单，其中备用金单独够约' +
          reserveCoverMonths + '个月。');
  }
  var netDiffYuan = null, netDiffText = '';
  if (bill && bill.netWorthYuan != null && books.netWorthYuan != null) {
    netDiffYuan = books.netWorthYuan - bill.netWorthYuan;
    netDiffText = '个人月度账单那份净资产是' +
      _wealth368Money(bill.netWorthYuan) + '，这里是' +
      _wealth368Money(books.netWorthYuan) +
      (netDiffYuan === 0 ? '，两边对得上。'
        : '，差' + _wealth368Money(Math.abs(netDiffYuan)) + '：' +
          '备用金' + _wealth368Money(books.reserveYuan) +
          '单独放着、这里算进家底' +
          (books.own.valueYuan != null
            ? '，自家持股估值' + _wealth368Money(books.own.valueYuan) +
              '也只在这里计入' : '') +
          '，其余认同一本账。');
  }
  var goal = null;
  if (st && st.goal) {
    var preset = _wealth368GoalOf(st.goal.id);
    var done = !!st.goal.doneDay || books.reserveYuan >= st.goal.targetYuan;
    var pct = Math.min(100, Math.round(books.reserveYuan * 100 / st.goal.targetYuan));
    goal = {
      id: st.goal.id, name: st.goal.name, mark: preset ? preset.mark : '✦',
      targetYuan: st.goal.targetYuan, reserveYuan: books.reserveYuan,
      leftYuan: Math.max(0, st.goal.targetYuan - books.reserveYuan),
      pct: pct, done: done,
      setTxt: st.goal.setDay ? _wealth368Date(st.goal.setDay) : '',
      doneTxt: st.goal.doneDay ? _wealth368Date(st.goal.doneDay) : '',
      text: done
        ? '小目标「' + st.goal.name + '」已经备满' +
          _wealth368Money(st.goal.targetYuan) + '，办成了；备用金眼下' +
          _wealth368Money(books.reserveYuan) + '单独放着。'
        : '小目标「' + st.goal.name + '」要备' +
          _wealth368Money(st.goal.targetYuan) + '，备用金已经备了' +
          _wealth368Money(books.reserveYuan) + '（' + pct + '%），还差' +
          _wealth368Money(st.goal.targetYuan - books.reserveYuan) + '。',
    };
  }
  var moveWait = _wealth368MoveReady(st, today);
  var review = _wealth368ReviewView(st, today, books);
  var text = !books.known
    ? '你个人家底的账还没对上，这里先看不了；到创始人页看过一回，账对上了就会一屏列出来。公司的账不在这里摆。'
    : '你个人现金' +
      (books.cashYuan == null ? '暂缺' : _wealth368Money(books.cashYuan)) +
      '，备用金' + _wealth368Money(books.reserveYuan) + '单独放着，净资产' +
      (books.netWorthYuan == null ? '暂缺' : _wealth368Money(books.netWorthYuan)) +
      '。持股与房车都是估值、不是现金，公司的钱不在个人家底里。';
  return {
    known: books.known, day: today, dateTxt: _wealth368Date(today),
    cashYuan: books.cashYuan, reserveYuan: books.reserveYuan,
    secCashYuan: books.secCashYuan, positionsYuan: books.positionsYuan,
    ownShares: books.own, holdingsYuan: books.holdingsYuan,
    houseYuan: books.houseYuan, carYuan: books.carYuan,
    otherAssetsYuan: books.otherYuan,
    propertyVehicleYuan: books.propertyVehicleYuan,
    debtsYuan: books.debtsYuan, debtLines: books.debtLines,
    netWorthYuan: books.netWorthYuan,
    netWorthNote: '现金加备用金加证券账户现金加持股估值加房车等估值减负债；' +
      (books.own.valueYuan == null
        ? '自家持股估值暂缺、未计入。' : '自家持股按估值计入，不是现金。'),
    monthly: {
      holdingCashYuan: books.holdingCashYuan,
      depreciationYuan: books.depreciationYuan,
      billYuan: bill ? bill.billYuan : null,
      incomeYuan: bill ? bill.incomeYuan : null,
      netCashflowYuan: bill ? bill.netCashflowYuan : null,
      monthTxt: bill ? bill.monthTxt : '',
      billStatusTxt: bill ? bill.billStatusTxt : '',
      nextDueTxt: bill ? bill.nextDueTxt : '',
      coverMonths: coverMonths, reserveCoverMonths: reserveCoverMonths,
      billNetWorthYuan: bill ? bill.netWorthYuan : null,
      netDiffYuan: netDiffYuan, netDiffText: netDiffText,
      text: monthlyText,
    },
    goal: goal,
    goalOptions: _wealth368Goals.map(function (g) {
      return { id: g.id, name: g.name, mark: g.mark,
        targetYuan: g.targetYuan, when: g.when };
    }),
    moveSteps: _wealth368MoveSteps.slice(),
    canMove: !moveWait,
    nextMoveTxt: moveWait ? moveWait.msg : '现在就可以挪一笔',
    goalCooldownTxt: st && st.goalCooldownUntil > today
      ? _wealth368Date(st.goalCooldownUntil) + '之后再定新的小目标' : '',
    review: review,
    history: st ? st.history.map(function (h) {
      return { day: h.day, dateTxt: _wealth368Date(h.day), kind: h.kind,
        text: h.text, amountYuan: h.amountYuan,
        netWorthYuan: h.netWorthYuan };
    }) : [],
    missing: missing,
    text: text,
  };
}

/* ---------- 定财富小目标 / 放下（两步确认） ---------- */
function wealth368GoalSet(goalId) {
  var preset = _wealth368GoalOf(goalId);
  if (!preset) {
    return { ok: false, reason: 'goal',
      msg: '财富小目标就这几样：备用金先备十万、备足三十万、备足六十万，选一样再定。' };
  }
  var today = _wealth368Day();
  var st0 = _wealth368Peek();
  if (st0 && st0.goal && !st0.goal.doneDay &&
      st0.reserveYuan < st0.goal.targetYuan) {
    return { ok: false, reason: 'goalBusy',
      msg: '你正备着「' + st0.goal.name + '」，备用金已经备了' +
        _wealth368Money(st0.reserveYuan) +
        '；先把这一件办成，或者先放下，再定新的。' };
  }
  if (st0 && st0.goalCooldownUntil > today) {
    return { ok: false, reason: 'goalCooldown',
      msg: '上一个小目标刚放下或办成，先过些寻常日子，' +
        _wealth368Date(st0.goalCooldownUntil) + '之后再定新的，不贪多。' };
  }
  var reserveYuan = st0 ? st0.reserveYuan : 0;
  var alreadyDone = reserveYuan >= preset.targetYuan;
  var st = _wealth368Ensure();
  if (!st) {
    return { ok: false, reason: 'state', msg: '眼下记不下这个小目标，过会儿再试。' };
  }
  st.seq += 1;
  st.stats.goalSets += 1;
  st.goal = { id: preset.id, name: preset.name,
    targetYuan: preset.targetYuan, setDay: today,
    doneDay: alreadyDone ? today : 0 };
  _wealth368Hist(st, today, 'goal-set',
    '定下财富小目标：' + preset.name + '，要备' +
      _wealth368Money(preset.targetYuan) + '。', 0);
  var msg = _wealth368Date(today) + '，定下财富小目标「' + preset.name +
    '」，要备' + _wealth368Money(preset.targetYuan) +
    '。定目标不花钱，往后把闲钱一点点挪到备用金单独放着。';
  if (alreadyDone) {
    st.stats.goalDone += 1;
    st.goalCooldownUntil = today + _wealth368Params.doneCooldownDays;
    _wealth368Hist(st, today, 'goal-done',
      '小目标「' + preset.name + '」备用金已经备满，办成了。', 0);
    msg += '备用金已经备了' + _wealth368Money(reserveYuan) + '，这一件已经办成了。';
  }
  _wealth368Confirm = '';
  return { ok: true, goal: preset.id, goalName: preset.name,
    targetYuan: preset.targetYuan, reserveYuan: reserveYuan,
    done: alreadyDone, costYuan: 0, dateTxt: _wealth368Date(today), msg: msg };
}
function wealth368GoalDrop(confirmed) {
  var today = _wealth368Day();
  var st0 = _wealth368Peek();
  if (!st0 || !st0.goal) {
    return { ok: false, reason: 'noGoal', msg: '你还没定财富小目标，没什么可放下的。' };
  }
  var goal0 = st0.goal;
  if (goal0.doneDay || st0.reserveYuan >= goal0.targetYuan) {
    return { ok: false, reason: 'goalDone',
      msg: '小目标「' + goal0.name + '」已经办成了，不用放下；备用金还单独放着。' };
  }
  if (confirmed !== true) {
    return { ok: false, reason: 'confirm', needConfirm: true,
      msg: '真要放下小目标「' + goal0.name + '」吗？备用金已经备了' +
        _wealth368Money(st0.reserveYuan) +
        '，还单独放着、不会消失，想用时挪回个人账户就行。想好了再确认，什么都还没变。' };
  }
  var st = _wealth368Ensure();
  if (!st) {
    return { ok: false, reason: 'state', msg: '眼下记不下这件事，过会儿再试。' };
  }
  st.seq += 1;
  st.stats.goalDrops += 1;
  st.goal = null;
  st.goalCooldownUntil = today + _wealth368Params.dropCooldownDays;
  _wealth368Hist(st, today, 'goal-drop',
    '财富小目标「' + goal0.name + '」先放下，备用金' +
      _wealth368Money(st.reserveYuan) + '还单独放着。', 0);
  _wealth368Confirm = '';
  return { ok: true, reserveYuan: st.reserveYuan, costYuan: 0,
    dateTxt: _wealth368Date(today),
    msg: _wealth368Date(today) + '，小目标「' + goal0.name +
      '」先放下。备用金' + _wealth368Money(st.reserveYuan) +
      '还单独放着，想用时挪回个人账户；公司的账没动。' };
}

/* ---------- 挪进备用金 / 挪回个人账户（两步确认） ---------- */
function wealth368ReserveIn(yuan) {
  var amount = Math.round(+yuan || 0);
  if (_wealth368MoveSteps.indexOf(amount) < 0) {
    return { ok: false, reason: 'amount',
      msg: '往备用金挪钱就这几档：' +
        _wealth368MoveSteps.map(function (s) {
          return _wealth368Money(s);
        }).join('、') + '，选一档再挪。' };
  }
  var today = _wealth368Day();
  var st0 = _wealth368Peek();
  var wait = _wealth368MoveReady(st0, today);
  if (wait) return wait;
  var bankErr = _wealth368BankCheck(amount);
  if (bankErr) return bankErr;
  var hadKey = _wealth368HasState();
  var st = _wealth368Ensure();
  if (!st) {
    return { ok: false, reason: 'state', msg: '眼下记不下这一笔，过会儿再试。' };
  }
  var moved = _wealth368MovePersonal(-amount,
    '把闲钱' + _wealth368Money(amount) +
      '挪到备用金单独放着，从个人账户出；公司的账没动。', today);
  if (!moved.ok) {
    if (!hadKey) {
      try { delete GAME.state.cross.wealth368; } catch (e) {}
    }
    return moved;
  }
  st.seq += 1;
  st.reserveYuan += amount;
  st.lastMoveDay = today;
  st.stats.reserveIns += 1;
  st.stats.movedInTotal += amount;
  /* 先定这一笔是不是备满：记历史时会回看现账清洗状态，
   * 备满的日子不能被清洗抢先填上、把办成这件事吞掉。 */
  var goalDone = !!(st.goal && !st.goal.doneDay &&
    st.reserveYuan >= st.goal.targetYuan);
  if (goalDone) {
    st.goal.doneDay = today;
    st.stats.goalDone += 1;
    st.goalCooldownUntil = today + _wealth368Params.doneCooldownDays;
  }
  _wealth368Hist(st, today, 'reserve-in',
    '往备用金挪了' + _wealth368Money(amount) + '，一共备了' +
      _wealth368Money(st.reserveYuan) + '。', amount);
  var msg = _wealth368Date(today) + '，把' + _wealth368Money(amount) +
    '闲钱挪到备用金单独放着，一共备了' + _wealth368Money(st.reserveYuan) +
    '。钱还是你个人的，只是放的位置变了，净资产不变；没动公司的账。';
  if (goalDone) {
    _wealth368Hist(st, today, 'goal-done',
      '小目标「' + st.goal.name + '」备用金备满' +
        _wealth368Money(st.goal.targetYuan) + '，办成了。', 0);
    msg += '小目标「' + st.goal.name + '」备满了，办成了。';
  }
  _wealth368Confirm = '';
  return { ok: true, msg: msg, amountYuan: amount, costYuan: amount,
    reserveYuan: st.reserveYuan, goalDone: goalDone,
    dateTxt: _wealth368Date(today) };
}
function wealth368ReserveOut(yuan, confirmed) {
  var amount = Math.round(+yuan || 0);
  if (_wealth368MoveSteps.indexOf(amount) < 0) {
    return { ok: false, reason: 'amount',
      msg: '从备用金挪回就这几档：' +
        _wealth368MoveSteps.map(function (s) {
          return _wealth368Money(s);
        }).join('、') + '，选一档再挪。' };
  }
  var today = _wealth368Day();
  var st0 = _wealth368Peek();
  if (!st0 || !(st0.reserveYuan > 0)) {
    return { ok: false, reason: 'noReserve',
      msg: '备用金里还没备下钱，没什么可挪回的。' };
  }
  var wait = _wealth368MoveReady(st0, today);
  if (wait) return wait;
  var realAmount = Math.min(amount, st0.reserveYuan);
  if (confirmed !== true) {
    return { ok: false, reason: 'confirm', needConfirm: true,
      amountYuan: realAmount,
      msg: '真要把备用金里的' + _wealth368Money(realAmount) +
        '挪回个人账户吗？挪回后备用金还剩' +
        _wealth368Money(st0.reserveYuan - realAmount) +
        '。想好了再确认，什么都还没变。' };
  }
  if (!_wealth368BankReady()) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户的账还没对上，先不挪钱，钱一分没动。' };
  }
  var st = _wealth368Ensure();
  if (!st) {
    return { ok: false, reason: 'state', msg: '眼下记不下这一笔，过会儿再试。' };
  }
  var moved = _wealth368MovePersonal(realAmount,
    '把备用金里的' + _wealth368Money(realAmount) +
      '挪回个人账户；公司的账没动。', today);
  if (!moved.ok) return moved;
  st.seq += 1;
  st.reserveYuan -= realAmount;
  st.lastMoveDay = today;
  st.stats.reserveOuts += 1;
  st.stats.movedOutTotal += realAmount;
  _wealth368Hist(st, today, 'reserve-out',
    '从备用金挪回' + _wealth368Money(realAmount) + '到个人账户，还剩' +
      _wealth368Money(st.reserveYuan) + '。', realAmount);
  _wealth368Confirm = '';
  return { ok: true, amountYuan: realAmount, costYuan: 0,
    reserveYuan: st.reserveYuan, dateTxt: _wealth368Date(today),
    msg: _wealth368Date(today) + '，把备用金里的' +
      _wealth368Money(realAmount) + '挪回个人账户，还剩' +
      _wealth368Money(st.reserveYuan) +
      '单独放着。钱还是你个人的，净资产不变；没动公司的账。' };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function wealth368Act(act, arg, confirmed) {
  if (act === 'goal-set') return wealth368GoalSet(arg);
  if (act === 'reserve-in') return wealth368ReserveIn(arg);
  if (act === 'reserve-out') return wealth368ReserveOut(arg, confirmed === true);
  if (act === 'goal-drop') return wealth368GoalDrop(confirmed === true);
  return { ok: false, reason: 'act', msg: '这件事先不做，家底慢慢看。' };
}

/* ---------- 卡片：个人与财富中心（只看不落键） ---------- */
function _wealth368BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
    'color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _wealth368HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E';
}
function _wealth368SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC';
}
function _wealth368Row(label, amountTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span>' + _wealth368Esc(label) +
    (note ? ' <span style="' + _wealth368SubStyle() + '">' +
      _wealth368Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:700;white-space:nowrap;color:#E8C87E">' +
    _wealth368Esc(amountTxt) + '</span></div>';
}
function _wealth368Amt(yuan) {
  return yuan == null ? '暂缺' : _wealth368Money(yuan);
}
function wealth368CardHTML() {
  var view = wealth368View();
  var html = '<div class="wealth368-card" style="' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _wealth368SubStyle() + '">' +
    '你个人这本账和公司账分开记：工资分红进个人账户，房子车子日常开支也从个人账户出，公司的钱不在个人家底里。' +
    '</div>';
  if (_wealth368Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _wealth368Esc(_wealth368Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _wealth368Esc(view.text) + '</div>';
  if (!view.known) {
    html += '<div style="' + _wealth368SubStyle() + '">' +
      '账对上了，这里会把现金、持股、房车、负债与净资产一屏摆出来。' +
      '</div></div>';
    return html;
  }
  /* 家底一屏 */
  html += '<div style="' + _wealth368HeadStyle() + '">◆ 你个人有多少钱</div>';
  html += _wealth368Row('个人现金', _wealth368Amt(view.cashYuan), '个人银行账户');
  html += _wealth368Row('备用金', _wealth368Money(view.reserveYuan),
    '单独放着，还是你个人的钱');
  html += _wealth368Row('证券账户现金', _wealth368Money(view.secCashYuan),
    '在证券账户里，还没买成股票');
  html += _wealth368Row('证券持仓估值', _wealth368Amt(view.positionsYuan),
    '估值、不是现金，真卖出才有钱到账');
  html += _wealth368Row('自家公司持股估值', _wealth368Amt(view.ownShares.valueYuan),
    view.ownShares.listed ? '估值、不是现金' : '还没上市，未计入净资产');
  html += '<div style="' + _wealth368SubStyle() + ';padding:2px 0">' +
    _wealth368Esc(view.ownShares.text) + '</div>';
  html += _wealth368Row('房产估值', _wealth368Amt(view.houseYuan), '估算，没卖出不算到手钱');
  html += _wealth368Row('车辆估值', _wealth368Amt(view.carYuan), '估算，没卖出不算到手钱');
  if (view.otherAssetsYuan > 0) {
    html += _wealth368Row('收藏理财估值', _wealth368Money(view.otherAssetsYuan), '估算');
  }
  html += _wealth368Row('个人负债', _wealth368Amt(view.debtsYuan),
    view.debtsYuan > 0 ? '房贷、消费贷等欠款' : '没有欠款');
  view.debtLines.forEach(function (d) {
    html += _wealth368Row('· ' + d.name, _wealth368Money(d.balanceYuan),
      d.monthPayYuan > 0 ? '每月还' + _wealth368Money(d.monthPayYuan) : '');
  });
  html += _wealth368Row('个人净资产', _wealth368Amt(view.netWorthYuan),
    view.netWorthNote);
  /* 每月持有成本与个人账单对照 */
  html += '<div style="' + _wealth368HeadStyle() + '">⚖ 每月持有成本与个人账单</div>';
  html += '<div style="margin:4px 0">' + _wealth368Esc(view.monthly.text) + '</div>';
  if (view.monthly.netDiffText) {
    html += '<div style="' + _wealth368SubStyle() + ';padding:2px 0">' +
      _wealth368Esc(view.monthly.netDiffText) + '</div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _wealth368SubStyle() + ';padding:2px 0">' +
      _wealth368Esc(m) + '</div>';
  });
  /* 财富小目标 */
  html += '<div style="' + _wealth368HeadStyle() + '">✦ 财富小目标</div>';
  if (view.goal) {
    html += '<div style="margin:4px 0">' + view.goal.mark + ' ' +
      _wealth368Esc(view.goal.text) + '</div>';
    html += '<div style="height:10px;border-radius:999px;' +
      'background:rgba(243,234,216,.18);overflow:hidden;margin:4px 0">' +
      '<div style="height:10px;width:' + view.goal.pct + '%;' +
      'background:linear-gradient(90deg,#C99A3C,#E8C87E)"></div></div>';
    if (!view.goal.done) {
      if (_wealth368Confirm === 'drop') {
        html += '<div style="margin-top:8px">真要放下这个小目标吗？备用金还单独放着、不会消失。</div>';
        html += '<button type="button" data-wealth368-act="goal-drop-yes"' +
          ' style="' + _wealth368BtnStyle(false) + '">♡ 就这样放下吧</button>';
        html += '<button type="button" data-wealth368-act="goal-drop-no"' +
          ' style="' + _wealth368BtnStyle(false) + '">✦ 再想想</button>';
      } else {
        html += '<div><button type="button" data-wealth368-act="goal-drop-ask"' +
          ' style="' + _wealth368BtnStyle(false) +
          '">♡ 放下这个小目标</button></div>';
      }
    } else if (view.goalCooldownTxt) {
      html += '<div style="' + _wealth368SubStyle() + '">' +
        _wealth368Esc(view.goal.doneTxt) + '备满的。' +
        _wealth368Esc(view.goalCooldownTxt) + '。</div>';
    }
  }
  if (!view.goal || (view.goal.done && !view.goalCooldownTxt)) {
    if (view.goalCooldownTxt && !view.goal) {
      html += '<div style="' + _wealth368SubStyle() + '">' +
        _wealth368Esc(view.goalCooldownTxt) + '。</div>';
    } else {
      view.goalOptions.forEach(function (g) {
        html += '<button type="button" data-wealth368-act="goal-set:' +
          _wealth368Esc(g.id) + '" style="' + _wealth368BtnStyle(false) +
          '">' + g.mark + ' ' + _wealth368Esc(g.name) + '</button>';
        html += '<div style="' + _wealth368SubStyle() + '">' +
          _wealth368Esc(g.when) + '。定目标不花钱。</div>';
      });
    }
  }
  /* 备用金挪进挪出 */
  html += '<div style="' + _wealth368HeadStyle() + '">▣ 备用金</div>';
  html += '<div style="' + _wealth368SubStyle() + '">' +
    '把闲钱挪到备用金单独放着，或者挪回个人账户；只动你个人的钱，不动公司的账。' +
    _wealth368Esc(view.nextMoveTxt) + '。</div>';
  view.moveSteps.forEach(function (s) {
    html += '<button type="button" data-wealth368-act="reserve-in:' + s +
      '"' + (view.canMove ? '' : ' disabled') + ' style="' +
      _wealth368BtnStyle(!view.canMove) + '">▣ 挪进 ' +
      _wealth368Money(s) + '</button>';
  });
  if (view.reserveYuan > 0) {
    html += '<div style="margin-top:6px"></div>';
    view.moveSteps.forEach(function (s) {
      if (_wealth368Confirm === 'out:' + s) {
        html += '<div style="margin-top:8px">真要把备用金里的' +
          _wealth368Money(Math.min(s, view.reserveYuan)) +
          '挪回个人账户吗？</div>';
        html += '<button type="button" data-wealth368-act="reserve-out-yes:' +
          s + '" style="' + _wealth368BtnStyle(false) +
          '">▣ 就这样挪回</button>';
        html += '<button type="button" data-wealth368-act="reserve-out-no"' +
          ' style="' + _wealth368BtnStyle(false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-wealth368-act="reserve-out-ask:' +
          s + '"' + (view.canMove ? '' : ' disabled') + ' style="' +
          _wealth368BtnStyle(!view.canMove) + '">↩ 挪回 ' +
          _wealth368Money(Math.min(s, view.reserveYuan)) + '</button>';
      }
    });
  }
  /* 回看对照 */
  html += '<div style="' + _wealth368HeadStyle() + '">☰ 回看对照</div>';
  html += '<div style="margin:4px 0">' + _wealth368Esc(view.review.text) + '</div>';
  if (view.history.length) {
    html += '<div style="' + _wealth368HeadStyle() + '">近来办过的事</div>';
    view.history.slice(0, 6).forEach(function (h) {
      html += '<div style="' + _wealth368SubStyle() + ';padding:2px 0">' +
        _wealth368Esc(h.dateTxt) + '，' + _wealth368Esc(h.text) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function wealth368Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _wealth368Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = wealth368CardHTML(); wealth368Bind(root); }
  };
  root.querySelectorAll('[data-wealth368-act]').forEach(function (b) {
    if (b._wealth368Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._wealth368Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-wealth368-act') || '');
      var r = null;
      if (act.indexOf('goal-set:') === 0) {
        r = wealth368GoalSet(act.slice(9));
      } else if (act.indexOf('reserve-in:') === 0) {
        r = wealth368ReserveIn(+act.slice(11));
      } else if (act.indexOf('reserve-out-ask:') === 0) {
        _wealth368Confirm = 'out:' + act.slice(16); done(''); return;
      } else if (act.indexOf('reserve-out-yes:') === 0) {
        r = wealth368ReserveOut(+act.slice(16), true);
      } else if (act === 'reserve-out-no' || act === 'goal-drop-no') {
        _wealth368Confirm = ''; done(''); return;
      } else if (act === 'goal-drop-ask') {
        _wealth368Confirm = 'drop'; done(''); return;
      } else if (act === 'goal-drop-yes') {
        r = wealth368GoalDrop(true);
      }
      done(r && r.msg);
    });
  });
}
/* 创始人私人生活页挂载：整张卡摆到眼前，办完事重画。 */
function wealth368Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>个人与财富中心</h4><div id="wealth368Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#wealth368Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = wealth368CardHTML();
    wealth368Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 个人与财富中心结束 v3.68 ================= */
