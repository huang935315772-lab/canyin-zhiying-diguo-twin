/* ================= 银行家底与放款松紧（sandbox/bank-bs-ops.js）v3.28 =================
 * 每家合作银行都有自己的一本家底账：收进来的存款是它欠储户的钱，
 * 放出去的贷款是它等着收回的钱，怕收不回先留一笔坏账拨备，
 * 自有资本垫在最底下。每周结一次账：城里生意转冷、街坊收入掉、
 * 失业走高时，借钱的人里还不上的变多，坏账往上走，拨备跟着
 * 计提，资本被吃掉一截，银行就把新贷款的门槛抬高、额度压小；
 * 咱们自己逾期或触碰了与银行的借款约定，也会让合作行更谨慎。
 * 反过来景气回暖、坏账回落，门槛慢慢放宽。这一切只汇成一个
 * 出口系数 bankCreditFactor()（0.85–1.05）：集成组只在新贷款
 * 额度（或等价换算的利率）一处乘它，已签合同不回头改。
 * 开局各行家底都在平常水平、系数恒为 1；没接上（旧档还没打开
 * 过这张卡、日界还没调过）时只看不落键、系数恒为 1，不跳账。
 * 周频定时结算：只认游戏日子，每满七天结一周，快进一次跳很多
 * 天会把到期的每一周逐周补齐，与逐周走结果一致；1×/2×/4×
 * 只改日子走多快，不改结算结果。演算确定性：坏账由城里形势
 * （宏观形势卡的读数）与咱们自己的逾期/约定状态推导，不掷骰子。
 * 收缩有地板：系数最低 0.85，锚定后头九十天（新手期）最低
 * 0.97，不会把人逼进借不到一分钱的死局。老板有三手可打：
 * 提前还款（真扣现金、真减合同余额）、追加担保（付评估担保
 * 费、把担保记到合同上）、债务重组申请（付费展期降息、逾期
 * 转回正常）；信用分高还能豁免一部分收缩。三手都有冷却，
 * 银行拒绝时一分钱不动、账面零变化。
 * 状态挂 GAME.state.cross.bankbs328（随全量克隆进存档，格式
 * 仍为 1），懒种子只看不落键；bankBsTick 日界或第一次打开
 * 卡片时落锚。咱们在各行的存款与贷款余额只读真实账
 * （GAME.state.bank 的 deposits/bankLoans、money.cash/loan），
 * 不编造玩家余额；各行家底是全城聚合账，与咱们一家的往来
 * 分开摆。文案只写游戏世界里的事，日期一律年月日。
 * 集成（集成组）接线点，每处只乘一截、不要叠第二层封顶：
 *   - 新贷款额度：bank/bank.js 的 bankCreditLine 算出的 line
 *     乘 bankCreditFactor() 一处（或新申请报价利率按
 *     (1-factor) 等价换算成 bp，二选一）；已签合同读合同
 *     自己的 balance/rate，不乘。注意与宏观贷款成本系数、
 *     世界事件收紧各管一摊，不要把同一截紧缩乘两遍——本系数
 *     只认银行家底（坏账/资本/存贷比），宏观系数只认基准利率。
 *   - 日界调 bankBsTick(day) 一行（每周结算、松紧明显变化时
 *     提醒一次；不调也不丢账，打开卡片会补齐，重复调不重复
 *     结算）；读档后调 bankBsRestore(存档里的 cross.bankbs328，
 *     旧档传 undefined)。
 *   - 界面：银行页挂 bankBsMount(el) 一行（自带三动作按钮与
 *     事件绑定），或摆 bankBsCardHTML() 后自行绑
 *     [data-bankbs-act] 按钮调 bankBsAct(动作名)。 */
var _bbsParams = {
  factorFloor: 0.85,        /* 信贷系数地板：再紧也留八成半额度，不进死局 */
  factorCap: 1.05,          /* 信贷系数上限：再松也只多放半成 */
  noviceDays: 90,           /* 锚定后新手保护期（天） */
  noviceFloor: 0.97,        /* 新手期内系数地板 */
  weekDays: 7,
  historyCap: 26, logCap: 40,
  cooldownDays: { repay: 7, guarantee: 90, restructure: 180 },
  guaranteeFeeRate: 0.003,  /* 追加担保评估担保费：按在贷余额 0.3% */
  guaranteeFeeMin: 5000,
  restructureFeeRate: 0.002,/* 债务重组费：按在贷余额 0.2% */
  restructureFeeMin: 8000,
  restructureExtendDays: 180,
  restructureRateCut: 0.003,/* 重组后合同利率降 0.30 个百分点 */
  reliefCap: 0.04,          /* 担保/重组豁免收缩的上限 */
  reliefDays: 180,
};
/* 合作行名册：优先读银行页已有的名册（BANK_PARAMS.banks，
 * 含授信上限 cap 与性格 quotaSens）；银行页未拼入时用这份
 * 兜底名册，家底规模按授信上限同口径推导。 */
var _bbsFallbackBanks = [
  { id: 'icbc', name: '工商银行', cap: 20000000, quotaSens: 0.6 },
  { id: 'ccb', name: '建设银行', cap: 15000000, quotaSens: 0.7 },
  { id: 'boc', name: '中国银行', cap: 12000000, quotaSens: 0.5 },
  { id: 'abc', name: '农业银行', cap: 10000000, quotaSens: 0.7 },
  { id: 'cmb', name: '招商银行', cap: 9000000, quotaSens: 0.9 },
  { id: 'bcom', name: '交通银行', cap: 10000000, quotaSens: 0.7 },
  { id: 'gzcb', name: '广州银行', cap: 6000000, quotaSens: 0.8 },
  { id: 'gzrcb', name: '广州农商行', cap: 3000000, quotaSens: 1.0 },
];
function _bbsNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _bbsRound(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _bbsBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _bbsDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 1; } catch (e) { return 1; }
}
function _bbsDateOf(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 4, 4 + (Math.floor(day) - 1));
}
function _bbsDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _bbsDateOf(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _bbsEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _bbsMoney(v) {
  var n = Math.round(+v || 0);
  if (Math.abs(n) >= 100000000) return '¥' + _bbsRound(n / 100000000, 2) + ' 亿';
  if (Math.abs(n) >= 10000) return '¥' + _bbsRound(n / 10000, 1) + ' 万';
  return '¥' + n.toLocaleString();
}
function _bbsHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/* 同一家行同一周的确定性小偏差：-1..1，同一存档恒定，不掷骰子。 */
function _bbsJitter(bankId, week, salt) {
  return ((_bbsHash(bankId + '|' + week + '|' + salt) % 2001) - 1000) / 1000;
}
function _bbsProfiles() {
  var list = null;
  try {
    if (typeof BANK_PARAMS !== 'undefined' && BANK_PARAMS && Array.isArray(BANK_PARAMS.banks) && BANK_PARAMS.banks.length) {
      list = BANK_PARAMS.banks;
    }
  } catch (e) {}
  var src = list || _bbsFallbackBanks;
  var out = [], seen = {};
  src.forEach(function (p) {
    if (!p || _bbsBadId(p.id) || seen[p.id]) return;
    seen[p.id] = true;
    out.push({ id: String(p.id), name: String(p.name || p.id),
      cap: _bbsNum(p.cap, 100000, 1e10, 5000000),
      quotaSens: _bbsNum(p.quotaSens, 0.1, 2, 0.7) });
  });
  return out.length ? out : _bbsFallbackBanks.slice();
}

/* ---------- 各行家底：种子、读数、纯演算 ---------- */
/* 开局家底（平常水平）：存款规模按授信上限推导（全城聚合账），
 * 存贷比六成八到七成八、坏账率百分之一到二、拨备覆盖约一倍八、
 * 资本充足率约一成一。资产=贷款+债券+准备金-拨备，
 * 负债与资本=存款+同业拆借+资本，两边配平。 */
function _bbsSeedBank(prof) {
  var h = _bbsHash(prof.id) % 1000 / 1000;
  var deposits = Math.round(prof.cap * (95 + h * 50));
  var ldr = 0.68 + h * 0.10;
  var loans = Math.round(deposits * ldr);
  var nplRate = 0.011 + h * 0.007;
  var npl = Math.round(loans * nplRate);
  var provision = Math.round(npl * 1.8);
  var capital = Math.round(loans * 0.85 * (0.108 + h * 0.016));
  var bonds = Math.round(deposits * 0.16);
  var reserves = Math.round(deposits * 0.09);
  var assets = loans + bonds + reserves - provision;
  var interbank = Math.max(0, assets - deposits - capital);
  /* 同业拆借补平后仍差的零头记回准备金，保证两边相等 */
  reserves += (deposits + interbank + capital) - assets;
  return { deposits: deposits, loans: loans, npl: npl, provision: provision,
    capital: capital, bonds: bonds, reserves: reserves, interbank: interbank };
}
function _bbsRatios(b) {
  var loans = Math.max(1, b.loans), deposits = Math.max(1, b.deposits);
  return {
    ldr: b.loans / deposits,
    nplRate: b.npl / loans,
    provisionCover: b.npl > 0 ? b.provision / b.npl : 3,
    car: b.capital / (loans * 0.85),
  };
}
function _bbsCleanBank(raw, prof) {
  var seed = _bbsSeedBank(prof);
  var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  var b = {};
  /* 规模收回这家行自己的量级：存款贷款按开局家底的五分之一到
   * 五倍封顶，天文数进不来，一家行也绑架不了全体系的松紧
   * （系数按存款加权）。多年经营的正常涨幅远在界内。 */
  b.deposits = Math.round(_bbsNum(src.deposits, seed.deposits * 0.2, seed.deposits * 5, seed.deposits));
  b.loans = Math.round(_bbsNum(src.loans, seed.loans * 0.2, seed.loans * 5, seed.loans));
  b.loans = Math.max(1, Math.min(b.loans, Math.round(b.deposits * 0.92)));
  b.npl = Math.min(Math.round(_bbsNum(src.npl, 0, 1e13, seed.npl)), b.loans);
  b.provision = Math.min(Math.round(_bbsNum(src.provision, 0, 1e13, seed.provision)),
    Math.round(b.loans * 0.2));
  b.capital = Math.round(_bbsNum(src.capital, b.loans * 0.85 * 0.02, seed.capital * 5, seed.capital));
  b.bonds = Math.round(_bbsNum(src.bonds, 0, b.deposits * 0.6, seed.bonds));
  b.reserves = Math.round(_bbsNum(src.reserves, 0, b.deposits, seed.reserves));
  b.interbank = Math.round(_bbsNum(src.interbank, 0, b.deposits, seed.interbank));
  /* 两边必须配平（贷款+债券+准备金-拨备 = 存款+同业拆借+资本）：
   * 正常结账出来的家底本来就平、原样保留；坏档不平的按结账
   * 同一口径用准备金/同业拆借补平，不摆一本对不上的账。 */
  var imbalance = (b.loans + b.bonds + b.reserves - b.provision)
    - (b.deposits + b.interbank + b.capital);
  if (Math.abs(imbalance) > 1) {
    var assetsNoRes = b.loans + b.bonds - b.provision;
    var liabCap = b.deposits + b.capital;
    if (liabCap >= assetsNoRes) {
      b.reserves = liabCap - assetsNoRes;
      b.interbank = 0;
      if (b.reserves > b.deposits * 0.30) {
        var extra = Math.round(b.reserves - b.deposits * 0.30);
        b.bonds += extra; b.reserves -= extra;
      }
    } else {
      b.reserves = Math.round(b.deposits * 0.05);
      b.interbank = assetsNoRes + b.reserves - liabCap;
    }
  }
  return b;
}
/* 城里形势给银行的压力：只读宏观形势卡的读数（没接上或读不到
 * 就是平常水平、压力为零）。增速掉、失业升、信心塌、收入慢，
 * 借钱的人里还不上的就多。返回 -1（很景气）..1（很冷）。 */
function _bbsMacroStressFor(day) {
  var ind = null;
  try {
    if (typeof macroSnapshot === 'function') {
      var snap = macroSnapshot();
      if (snap && snap.engaged && snap.indicators) {
        ind = snap.indicators;
        /* 快进补齐时按那一周所在月份的公布读数算，与逐周走一致。
         * 读宏观账本里留的全部月份，不只快照摆出的最近一年，
         * 免得跳得久了早期周次拿眼下形势冒充当时形势。 */
        var hist = snap.history;
        try {
          var rawHist = GAME.state.cross.macroops327.history;
          if (Array.isArray(rawHist) && rawHist.length) hist = rawHist;
        } catch (e) {}
        if (Array.isArray(hist) && hist.length) {
          var dt = _bbsDateOf(day);
          var ym = dt.getFullYear() * 12 + dt.getMonth();
          for (var i = hist.length - 1; i >= 0; i--) {
            if (hist[i] && hist[i].ym <= ym && hist[i].indicators) {
              ind = hist[i].indicators; break;
            }
          }
        }
      }
    }
  } catch (e) { ind = null; }
  if (!ind) return 0;
  var stress = (5.0 - _bbsNum(ind.gdp, 2.5, 7.5, 5.0)) * 0.22
    + (_bbsNum(ind.unemployment, 4.2, 6.5, 5.1) - 5.1) * 0.45
    + (100 - _bbsNum(ind.confidence, 82, 118, 100)) * 0.012
    + (5.5 - _bbsNum(ind.income, 2.5, 8.5, 5.5)) * 0.10
    + Math.max(0, _bbsNum(ind.baseRate, 1.8, 5.0, 3.1) - 3.1) * 0.08;
  return _bbsNum(stress, -1, 1, 0);
}
/* 咱们自己给合作行的压力：只读真实账——逾期笔数与金额、触碰
 * 借款约定、信用分。没借过钱、没逾期、约定正常，压力为零。 */
function _bbsPlayerStress() {
  var out = { stress: 0, overdueCount: 0, overdueYuan: 0, covenantBreach: false,
    creditScore: null, loanYuan: 0, depositYuan: 0 };
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.bank : null;
    if (st && Array.isArray(st.bankLoans)) {
      st.bankLoans.forEach(function (ln) {
        if (!ln || (ln.status !== 'active' && ln.status !== 'overdue')) return;
        out.loanYuan += Math.max(0, +ln.balance || 0);
        if (ln.status === 'overdue') {
          out.overdueCount++;
          out.overdueYuan += Math.max(0, +ln.balance || 0);
        }
      });
    }
    if (st && Array.isArray(st.deposits)) {
      st.deposits.forEach(function (d) {
        if (d && d.status === 'active') out.depositYuan += Math.max(0, +d.principal || 0);
      });
    }
    if (st && st.deep && st.deep.covenant && st.deep.covenant.status === '违约') out.covenantBreach = true;
    if (st && st.credit && isFinite(+st.credit.score)) out.creditScore = +st.credit.score;
  } catch (e) {}
  var s = Math.min(0.45, out.overdueCount * 0.15)
    + (out.loanYuan > 0 ? Math.min(0.3, out.overdueYuan / out.loanYuan * 0.3) : 0)
    + (out.covenantBreach ? 0.35 : 0)
    + (out.creditScore != null && out.creditScore < 60 ? 0.15 : 0);
  out.stress = _bbsNum(s, 0, 1, 0);
  return out;
}
/* 结一周账（纯演算，给定家底、周序、城里压力与咱们的压力，
 * 结果恒定）：存款随景气慢慢进出，贷款在坏账高、资本薄时
 * 放得慢甚至回收，坏账率向「形势定下的水平」靠拢，拨备按
 * 一倍八覆盖计提，利润留存补资本、计提吃资本。两边始终配平：
 * 存款进出与贷款收放的差额进准备金，准备金不够就同业拆借。 */
function bankBsStepWeek(bank, prof, week, macroStress, playerStress) {
  var b = _bbsCleanBank(bank, prof);
  var ms = _bbsNum(macroStress, -1, 1, 0);
  var ps = _bbsNum(playerStress, 0, 1, 0);
  var r0 = _bbsRatios(b);
  var seed = _bbsSeedBank(prof);
  var baseNplRate = seed.npl / Math.max(1, seed.loans);
  /* 坏账率目标：平常水平打底，城里越冷、咱们越拖欠，目标越高；
     咱们一家的影响封顶，不会拖垮整家行。 */
  var targetNplRate = _bbsNum(baseNplRate + ms * 0.012 + ps * 0.006, 0.004, 0.06, baseNplRate);
  var nplRate = r0.nplRate + (targetNplRate - r0.nplRate) * 0.18
    + _bbsJitter(prof.id, week, 'npl') * 0.0002;
  nplRate = _bbsNum(nplRate, 0.003, 0.07, baseNplRate);
  /* 存款：景气时街坊与企业把钱存进来，转冷时慢慢流出 */
  var depGrowth = 0.0012 - ms * 0.0022 + _bbsJitter(prof.id, week, 'dep') * 0.0006;
  var deposits = Math.round(b.deposits * (1 + _bbsNum(depGrowth, -0.01, 0.01, 0)));
  /* 贷款：坏账高过两倍平常、资本充足率跌破一成，银行就收着放；
     景气且家底厚时多放。性格越灵敏（quotaSens 大）收放越明显。 */
  var tight = Math.max(0, nplRate - baseNplRate * 1.6) * 22
    + Math.max(0, 0.10 - r0.car) * 3.2
    + Math.max(0, r0.ldr - 0.82) * 1.4;
  var loanGrowth = (0.0016 - ms * 0.0018 - tight * 0.01 * prof.quotaSens)
    + _bbsJitter(prof.id, week, 'loan') * 0.0005;
  var loans = Math.round(b.loans * (1 + _bbsNum(loanGrowth, -0.012, 0.012, 0)));
  loans = Math.max(1, Math.min(loans, Math.round(deposits * 0.92)));
  var npl = Math.round(loans * nplRate);
  var provision = Math.round(npl * 1.8);
  /* 利润留存：息差收入减拨备计提增量，补进资本（可正可负） */
  var profit = Math.round(loans * 0.016 / 52) - (provision - b.provision);
  var capital = Math.max(Math.round(loans * 0.85 * 0.055), b.capital + profit);
  var bonds = Math.round(deposits * 0.16);
  /* 准备金与同业拆借配平两边 */
  var assetsNoRes = loans + bonds - provision;
  var liabCap = deposits + capital;
  var reserves, interbank;
  if (liabCap >= assetsNoRes) {
    reserves = liabCap - assetsNoRes;
    interbank = 0;
    if (reserves > deposits * 0.30) { /* 准备金太厚，多余的转债券 */
      var extra = Math.round(reserves - deposits * 0.30);
      bonds += extra; reserves -= extra;
    }
  } else {
    reserves = Math.round(deposits * 0.05);
    interbank = assetsNoRes + reserves - liabCap;
  }
  return { deposits: deposits, loans: loans, npl: npl, provision: provision,
    capital: capital, bonds: bonds, reserves: reserves, interbank: interbank };
}
/* 信贷系数纯演算：各行坏账率、资本充足率、存贷比相对开局
 * 平常水平的偏离，按存款规模加权，汇成一个系数。家底都在
 * 平常水平时恒为 1；坏账升、资本薄、存贷比高就往下压，
 * 地板 0.85；家底比平常还厚时最多抬到 1.05。 */
function bankBsFactorOf(banks, profiles) {
  var profs = profiles || _bbsProfiles();
  var wSum = 0, dev = 0;
  profs.forEach(function (prof) {
    var raw = banks && banks[prof.id];
    if (!raw) return;
    var b = _bbsCleanBank(raw, prof);
    var seed = _bbsSeedBank(prof);
    var r = _bbsRatios(b), rs = _bbsRatios(seed);
    var d = (r.nplRate - rs.nplRate) * 9.0
      + Math.max(0, rs.car - r.car) * 1.6 - Math.max(0, r.car - rs.car) * 0.5
      + Math.max(0, r.ldr - rs.ldr) * 0.55 - Math.max(0, rs.ldr - r.ldr) * 0.18;
    dev += d * b.deposits;
    wSum += b.deposits;
  });
  if (!wSum) return 1;
  return _bbsRound(_bbsNum(1 - dev / wSum, _bbsParams.factorFloor, _bbsParams.factorCap, 1), 4);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _bbsHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.bankbs328 && typeof GAME.state.cross.bankbs328 === 'object'
      && !Array.isArray(GAME.state.cross.bankbs328));
  } catch (e) { return false; }
}
function _bbsBlank(day) {
  var banks = {};
  _bbsProfiles().forEach(function (prof) { banks[prof.id] = _bbsSeedBank(prof); });
  return { v: 1, anchorDay: day, settledWeeks: 0, banks: banks,
    relief: 0, reliefUntilDay: 0, cooldownUntil: {}, pledges: {},
    history: [{ week: 0, day: day, factor: 1 }], log: [] };
}
function _bbsClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _bbsDay();
  st.v = 1;
  st.anchorDay = Math.min(today, Math.round(_bbsNum(st.anchorDay, 1, 1000000, today)));
  /* 已结周数不许超前于锚定后实际走过的日子（串档/坏档收回） */
  /* 上限与天数上限同口径：第 1 天锚定到第 36500 天共 5214 周，
   * 钳低了重复 tick 会把已结的周再补一遍。 */
  st.settledWeeks = Math.min(Math.round(_bbsNum(st.settledWeeks, 0, 5215, 0)),
    Math.max(0, Math.floor((today - st.anchorDay) / _bbsParams.weekDays)));
  var banks = {};
  var src = (st.banks && typeof st.banks === 'object' && !Array.isArray(st.banks)) ? st.banks : {};
  _bbsProfiles().forEach(function (prof) { banks[prof.id] = _bbsCleanBank(src[prof.id], prof); });
  st.banks = banks;
  st.relief = _bbsRound(_bbsNum(st.relief, 0, _bbsParams.reliefCap, 0), 4);
  /* 豁免与冷却都有期限：坏档写成永久的收回最长一轮之内 */
  st.reliefUntilDay = Math.round(_bbsNum(st.reliefUntilDay, 0, today + _bbsParams.reliefDays, 0));
  var cd = {};
  var cdSrc = (st.cooldownUntil && typeof st.cooldownUntil === 'object' && !Array.isArray(st.cooldownUntil))
    ? st.cooldownUntil : {};
  ['repay', 'guarantee', 'restructure'].forEach(function (k) {
    cd[k] = Math.round(_bbsNum(cdSrc[k], 0, today + _bbsParams.cooldownDays[k], 0));
  });
  st.cooldownUntil = cd;
  var pledges = {};
  var pSrc = (st.pledges && typeof st.pledges === 'object' && !Array.isArray(st.pledges)) ? st.pledges : {};
  _bbsProfiles().forEach(function (prof) {
    var p = pSrc[prof.id];
    if (p && typeof p === 'object' && !Array.isArray(p) && +p.value > 0) {
      pledges[prof.id] = { value: Math.round(_bbsNum(p.value, 0, 1e12, 0)),
        day: Math.round(_bbsNum(p.day, 0, 1000000, 0)) };
    }
  });
  st.pledges = pledges;
  var hist = [];
  (Array.isArray(st.history) ? st.history : []).slice(-_bbsParams.historyCap).forEach(function (h) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) return;
    hist.push({ week: Math.round(_bbsNum(h.week, 0, st.settledWeeks, 0)),
      day: Math.round(_bbsNum(h.day, 0, today, st.anchorDay)),
      factor: _bbsRound(_bbsNum(h.factor, _bbsParams.factorFloor, _bbsParams.factorCap, 1), 4) });
  });
  if (!hist.length) hist = [{ week: st.settledWeeks, day: st.anchorDay + st.settledWeeks * 7,
    factor: bankBsFactorOf(st.banks) }];
  st.history = hist;
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _bbsParams.logCap).map(function (x) {
      return { day: Math.round(_bbsNum(x.day, 0, 1000000, 0)), text: String(x.text).slice(0, 320) };
    });
  return st;
}
function _bbsPeek() {
  if (!_bbsHasState()) return null;
  try { return _bbsClean(GAME.state.cross.bankbs328); } catch (e) { return null; }
}
function _bbsEnsure(day) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_bbsHasState()) GAME.state.cross.bankbs328 = _bbsBlank(day);
  return _bbsClean(GAME.state.cross.bankbs328);
}
/* 读档后以存档为准：传存档里的 bankbs328，旧档传 undefined 删掉残留。 */
function bankBsRestore(saved) {
  if (arguments.length === 0) return _bbsPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.bankbs328 = _bbsClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.bankbs328;
  }
  return _bbsPeek();
}
function _bbsLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _bbsParams.logCap) st.log.length = _bbsParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '银行往来', text, '经营'); } catch (e) {}
}
/* 眼下系数（已落锚状态）：家底偏离汇成一截，担保/重组豁免与
 * 信用好的豁免只往回补收缩、不额外抬高；新手期地板 0.97。 */
function _bbsFactorNow(st, day) {
  var raw = bankBsFactorOf(st.banks);
  var f = raw;
  if (f < 1) {
    var relief = (day <= st.reliefUntilDay) ? st.relief : 0;
    var ps = _bbsPlayerStress();
    if (ps.creditScore != null && ps.creditScore >= 80 && ps.overdueCount === 0 && !ps.covenantBreach) {
      relief += (1 - f) * Math.min(0.4, (ps.creditScore - 80) / 50);
    }
    f = Math.min(1, f + Math.min(_bbsParams.reliefCap + 0.02, relief));
  }
  var floor = (day - st.anchorDay < _bbsParams.noviceDays)
    ? _bbsParams.noviceFloor : _bbsParams.factorFloor;
  return _bbsRound(_bbsNum(f, floor, _bbsParams.factorCap, 1), 4);
}
/* 唯一出口：新贷款额度（或等价利率）只乘这一截。没接上恒 1。 */
function bankCreditFactor() {
  var st = _bbsPeek();
  if (!st) return 1;
  return _bbsFactorNow(st, _bbsDay());
}
function _bbsWords(f) {
  if (f >= 0.995 && f <= 1.005) return '放款跟平常一样松紧';
  if (f > 1.005) return '放款比平常松，新贷款额度约多 ' + _bbsRound((f - 1) * 100, 1) + '%';
  if (f >= 0.97) return '放款略收紧，新贷款额度约少 ' + _bbsRound((1 - f) * 100, 1) + '%';
  if (f >= 0.92) return '放款明显收紧，新贷款额度约少 ' + _bbsRound((1 - f) * 100, 1) + '%';
  return '放款大幅收紧，新贷款额度约少 ' + _bbsRound((1 - f) * 100, 1) + '%，但不会再往下压';
}
/* 周频结算：补齐从锚定日起到期的每一周，逐周走与一次跳很多
 * 天结果一致；重复调不重复结算。第一次调用落锚（各行平常
 * 水平、系数恒 1）。松紧跨过明显档位时提醒一次。
 * v3.33 补跑封顶：目标日封顶 36500（与存档/时钟同界），一次
 * 至多真补 64 周——锚点写到远古/日子写成天文数时，超窗部分
 * 算术跳期、已结周数对齐到窗起点再逐周走。逐周演算是向目标
 * 靠拢的平滑过程，64 周足够收敛；跳期保留绝对周数，确定性
 * 偏差的相位与逐周补齐一致。正常快进（≤64 周）逐位不变。 */
function bankBsTick(day) {
  var out = { settled: 0, factor: 1, changed: false };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return out;
  var today = (day == null) ? Math.min(36500, Math.max(1, _bbsDay()))
    : Math.max(1, Math.round(_bbsNum(day, 1, 36500, Math.min(36500, Math.max(1, _bbsDay())))));
  var st = _bbsEnsure(today);
  if (!st) return out;
  var target = Math.max(0, Math.floor((today - st.anchorDay) / _bbsParams.weekDays));
  if (target - st.settledWeeks > 64) st.settledWeeks = target - 64;
  var profs = _bbsProfiles();
  var ps = _bbsPlayerStress().stress;
  var before = _bbsFactorNow(st, today);
  while (st.settledWeeks < target) {
    st.settledWeeks++;
    var weekDay = st.anchorDay + st.settledWeeks * _bbsParams.weekDays;
    var ms = _bbsMacroStressFor(weekDay);
    profs.forEach(function (prof) {
      st.banks[prof.id] = bankBsStepWeek(st.banks[prof.id], prof, st.settledWeeks, ms, ps);
    });
    st.history.push({ week: st.settledWeeks, day: weekDay, factor: bankBsFactorOf(st.banks) });
    if (st.history.length > _bbsParams.historyCap) {
      st.history.splice(0, st.history.length - _bbsParams.historyCap);
    }
    out.settled++;
  }
  out.factor = _bbsFactorNow(st, today);
  var band = function (f) { return f >= 0.995 ? 0 : (f >= 0.97 ? 1 : (f >= 0.92 ? 2 : 3)); };
  if (out.settled > 0 && band(out.factor) !== band(before)) {
    out.changed = true;
    var worst = null;
    profs.forEach(function (prof) {
      var r = _bbsRatios(st.banks[prof.id]);
      if (!worst || r.nplRate > worst.r.nplRate) worst = { prof: prof, r: r };
    });
    _bbsLog(st, today, '合作银行' + _bbsWords(out.factor) + '。'
      + (worst ? worst.prof.name + '坏账率 ' + _bbsRound(worst.r.nplRate * 100, 2)
        + '%、资本充足率 ' + _bbsRound(worst.r.car * 100, 1) + '%，审批比先前谨慎。' : '')
      + '已签的合同不回头改，只影响新申请。');
  }
  return out;
}

/* ---------- 快照（只看不落键） ---------- */
function bankBsSnapshot() {
  var today = _bbsDay();
  var st = _bbsPeek();
  var profs = _bbsProfiles();
  var ps = _bbsPlayerStress();
  /* 咱们在各行的真实往来：只读 deposits/bankLoans，不编造 */
  var ours = {};
  try {
    var bst = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.bank : null;
    if (bst && Array.isArray(bst.deposits)) bst.deposits.forEach(function (d) {
      if (!d || d.status !== 'active' || _bbsBadId(d.bankId)) return;
      ours[d.bankId] = ours[d.bankId] || { deposit: 0, loan: 0, overdue: 0 };
      ours[d.bankId].deposit += Math.max(0, +d.principal || 0);
    });
    if (bst && Array.isArray(bst.bankLoans)) bst.bankLoans.forEach(function (ln) {
      if (!ln || (ln.status !== 'active' && ln.status !== 'overdue') || _bbsBadId(ln.bankId)) return;
      ours[ln.bankId] = ours[ln.bankId] || { deposit: 0, loan: 0, overdue: 0 };
      ours[ln.bankId].loan += Math.max(0, +ln.balance || 0);
      if (ln.status === 'overdue') ours[ln.bankId].overdue += Math.max(0, +ln.balance || 0);
    });
  } catch (e) {}
  var rows = profs.map(function (prof) {
    var b = st ? st.banks[prof.id] : _bbsSeedBank(prof);
    var r = _bbsRatios(b);
    var o = ours[prof.id] || { deposit: 0, loan: 0, overdue: 0 };
    return { id: prof.id, name: prof.name, deposits: b.deposits, loans: b.loans,
      npl: b.npl, provision: b.provision, capital: b.capital,
      bonds: b.bonds, reserves: b.reserves, interbank: b.interbank,
      ldr: _bbsRound(r.ldr, 4), nplRate: _bbsRound(r.nplRate, 4),
      provisionCover: _bbsRound(r.provisionCover, 2), car: _bbsRound(r.car, 4),
      ourDeposit: Math.round(o.deposit), ourLoan: Math.round(o.loan),
      ourOverdue: Math.round(o.overdue),
      pledge: (st && st.pledges[prof.id]) ? st.pledges[prof.id].value : 0 };
  });
  var factor = st ? _bbsFactorNow(st, today) : 1;
  var novice = st ? (today - st.anchorDay < _bbsParams.noviceDays) : true;
  return { engaged: !!st, today: today, dateTxt: _bbsDate(today),
    anchorDay: st ? st.anchorDay : null,
    settledWeeks: st ? st.settledWeeks : 0,
    nextSettleTxt: _bbsDate(st ? st.anchorDay + (st.settledWeeks + 1) * 7 : today + 7),
    factor: factor, factorWords: _bbsWords(factor), novice: novice,
    relief: (st && today <= st.reliefUntilDay) ? st.relief : 0,
    cooldownUntil: st ? st.cooldownUntil : { repay: 0, guarantee: 0, restructure: 0 },
    player: ps, banks: rows,
    history: st ? st.history.slice(-12) : [],
    log: st ? st.log.slice(0, 6) : [] };
}
function bankBsView() { return bankBsSnapshot(); }
function bankBsKpis() {
  var v = bankBsSnapshot();
  var totDep = 0, totLoan = 0, totNpl = 0;
  v.banks.forEach(function (b) { totDep += b.deposits; totLoan += b.loans; totNpl += b.npl; });
  return [
    ['合作银行放款', v.factorWords, '已签合同不回头改，只影响新申请'],
    ['各行存款合计', _bbsMoney(totDep), '贷款合计 ' + _bbsMoney(totLoan)
      + ' · 存贷比 ' + _bbsRound(totLoan / Math.max(1, totDep) * 100, 1) + '%'],
    ['各行坏账合计', _bbsMoney(totNpl), '坏账率 ' + _bbsRound(totNpl / Math.max(1, totLoan) * 100, 2) + '%'],
    ['咱们的往来', '在贷 ' + _bbsMoney(v.player.loanYuan),
      '存款 ' + _bbsMoney(v.player.depositYuan)
      + (v.player.overdueCount ? ' · 逾期 ' + v.player.overdueCount + ' 笔' : ' · 没有逾期')],
  ];
}

/* ---------- 老板三手：提前还款 / 追加担保 / 债务重组 ---------- */
function _bbsCash() {
  try { return Math.max(0, +GAME.state.money.cash || 0); } catch (e) { return 0; }
}
function _bbsSpend(amount, why) {
  try {
    if (GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why);
    }
  } catch (e) { return false; }
  if (_bbsCash() < amount) return false;
  try { GAME.state.money.cash -= amount; return true; } catch (e) { return false; }
}
function _bbsOurLoans() {
  var out = [];
  try {
    var bst = GAME.state.bank;
    if (bst && Array.isArray(bst.bankLoans)) bst.bankLoans.forEach(function (ln) {
      if (ln && (ln.status === 'active' || ln.status === 'overdue') && +ln.balance > 0) out.push(ln);
    });
  } catch (e) {}
  return out;
}
function _bbsPickLoan(opts) {
  var loans = _bbsOurLoans();
  if (!loans.length) return null;
  if (opts && opts.loanId) {
    for (var i = 0; i < loans.length; i++) if (loans[i].id === opts.loanId) return loans[i];
    return null;
  }
  if (opts && opts.bankId) {
    var inBank = loans.filter(function (ln) { return ln.bankId === opts.bankId; });
    if (!inBank.length) return null;
    loans = inBank;
  }
  /* 先还逾期的，再还余额最大的 */
  return loans.slice().sort(function (a, b) {
    var ao = a.status === 'overdue' ? 1 : 0, bo = b.status === 'overdue' ? 1 : 0;
    return (bo - ao) || ((+b.balance || 0) - (+a.balance || 0));
  })[0];
}
function _bbsBankName(bankId) {
  var profs = _bbsProfiles();
  for (var i = 0; i < profs.length; i++) if (profs[i].id === bankId) return profs[i].name;
  return '合作银行';
}
function _bbsCooldownLeft(action, today) {
  var st = _bbsPeek();
  if (!st) return 0;
  return Math.max(0, (st.cooldownUntil[action] || 0) - today);
}
/* 动作后记账：落锚（若还没）、设冷却、给豁免、调整该行家底
 * （咱们还进去的钱让该行贷款资产真减少、准备金真增加）。 */
function _bbsAfterAct(action, today, bankId, loanDelta, reliefAdd, text) {
  var st = _bbsEnsure(today);
  if (!st) return null;
  st.cooldownUntil[action] = today + _bbsParams.cooldownDays[action];
  if (reliefAdd > 0) {
    st.relief = _bbsRound(Math.min(_bbsParams.reliefCap,
      ((today <= st.reliefUntilDay) ? st.relief : 0) + reliefAdd), 4);
    st.reliefUntilDay = today + _bbsParams.reliefDays;
  }
  if (bankId && st.banks[bankId] && loanDelta) {
    var b = st.banks[bankId];
    var cut = Math.min(b.loans - 1, Math.max(0, Math.round(loanDelta)));
    b.loans -= cut;
    b.reserves += cut;
    b.npl = Math.min(b.npl, b.loans);
  }
  _bbsLog(st, today, text);
  return st;
}
/* 提前还款：优先走银行页既有还款口径（现金、合同余额、债务
 * 总额只动一次，抵押/银团一年内费用照旧）；银行页未拼入时
 * 按同一口径直改真实账。拒绝（没贷款/现金不够/冷却中）时
 * 一分钱不动。 */
function bankBsEarlyRepay(opts) {
  opts = (opts && typeof opts === 'object') ? opts : {};
  var today = _bbsDay();
  var left = _bbsCooldownLeft('repay', today);
  if (left > 0) return { ok: false, reason: '刚还过一笔，' + left + ' 天后（'
    + _bbsDate(today + left) + '）再提前还款，免得银行反复改合同' };
  var ln = _bbsPickLoan(opts);
  if (!ln) return { ok: false, reason: '眼下没有在还的银行贷款，不必提前还款' };
  var amount = Math.round(+opts.amount || 0);
  if (amount <= 0) amount = Math.min(Math.round(+ln.balance),
    Math.max(10000, Math.round(+ln.balance * 0.1)));
  amount = Math.min(amount, Math.round(+ln.balance));
  if (amount <= 0) return { ok: false, reason: '还款金额要大于零' };
  var fee = 0;
  if ((ln.kind === 'mortgage' || ln.kind === 'synd')
    && typeof ln.takenDay === 'number' && today - ln.takenDay < 365) {
    fee = Math.round(amount * 0.005);
  }
  if (_bbsCash() < amount + fee) {
    return { ok: false, reason: '可用现金不够：还 ' + _bbsMoney(amount)
      + (fee ? '另加提前还款费用 ' + _bbsMoney(fee) : '')
      + '，手头只有 ' + _bbsMoney(_bbsCash()) };
  }
  var bankId = ln.bankId, bankName = _bbsBankName(bankId);
  var res;
  if (typeof bankRepayLoan === 'function') {
    res = bankRepayLoan(ln.id, amount);
    if (!res || !res.ok) return { ok: false, reason: (res && res.reason) || '银行没受理这笔还款' };
    amount = res.paid; fee = res.fee || 0;
  } else {
    if (!_bbsSpend(amount + fee, '提前偿还银行贷款')) {
      return { ok: false, reason: '付款失败，账面没有变化' };
    }
    ln.balance = Math.round(+ln.balance) - amount;
    try { GAME.state.money.loan -= amount; } catch (e) {}
    if (Array.isArray(ln.schedule)) {
      var rest = amount;
      ln.schedule.forEach(function (inst) {
        if (rest <= 0 || !inst || (inst.status !== '待付' && inst.status !== '逾期')) return;
        var cut = Math.min(+inst.amt || 0, rest);
        inst.amt -= cut; rest -= cut;
        if (inst.amt <= 0) { inst.amt = 0; inst.status = '已付'; inst.paidDay = today; }
      });
      var anyOverdue = ln.schedule.some(function (i) { return i && i.status === '逾期'; });
      if (!anyOverdue && ln.status === 'overdue') ln.status = 'active';
    }
    if (ln.balance <= 0) { ln.balance = 0; ln.status = 'closed'; ln.closedDay = today; }
    res = { ok: true, paid: amount, fee: fee, closed: ln.status === 'closed' };
  }
  var text = '提前还了' + bankName + '贷款 ' + _bbsMoney(amount)
    + (fee ? '，提前还款费用 ' + _bbsMoney(fee) : '')
    + (res.closed ? '，这笔贷款已结清' : '') + '。银行看咱们还款主动，新申请时更愿意给额度。';
  _bbsAfterAct('repay', today, bankId, amount, 0.01, text);
  return { ok: true, action: 'repay', paid: amount, fee: fee, closed: !!res.closed,
    bankId: bankId, factor: bankCreditFactor(), text: text };
}
/* 追加担保：付评估担保费，把门店设备等担保记到合同上，银行
 * 有了兜底就愿意少压一点额度。没有在贷、担保已足额、现金
 * 不够或冷却中，银行不受理、零副作用。 */
function bankBsAddGuarantee(opts) {
  opts = (opts && typeof opts === 'object') ? opts : {};
  var today = _bbsDay();
  var left = _bbsCooldownLeft('guarantee', today);
  if (left > 0) return { ok: false, reason: '担保刚追加过，' + left + ' 天后（'
    + _bbsDate(today + left) + '）再谈，银行要重新评估' };
  var ln = _bbsPickLoan(opts);
  if (!ln) return { ok: false, reason: '眼下没有在贷合同，追加担保无从记起' };
  var balance = Math.round(+ln.balance);
  /* 担保只认合同上记的那一处：追加时已把担保记进合同的
   * 担保物价值，家底卡上的追加记录是同一笔的台账，不能再
   * 加一遍，否则覆盖五成会被算成足额、再也追加不了。 */
  var covered = (ln.collateral && +ln.collateral.value > 0)
    ? Math.round(+ln.collateral.value * 0.6) : 0;
  if (covered >= balance) {
    return { ok: false, reason: '这笔贷款的担保已经足额覆盖，再追加也帮不上忙' };
  }
  var pledge = Math.round(+opts.amount || 0);
  if (pledge <= 0) pledge = Math.max(50000, Math.round((balance - covered) * 0.5));
  pledge = Math.min(pledge, balance - covered);
  var fee = Math.max(_bbsParams.guaranteeFeeMin,
    Math.round(balance * _bbsParams.guaranteeFeeRate));
  if (_bbsCash() < fee) {
    return { ok: false, reason: '可用现金不够付评估担保费 ' + _bbsMoney(fee)
      + '，手头只有 ' + _bbsMoney(_bbsCash()) };
  }
  if (!_bbsSpend(fee, '追加担保评估担保费')) {
    return { ok: false, reason: '付款失败，账面没有变化' };
  }
  var bankId = ln.bankId, bankName = _bbsBankName(bankId);
  if (!ln.collateral || typeof ln.collateral !== 'object') {
    ln.collateral = { type: '追加担保', value: 0 };
  }
  ln.collateral.value = Math.round(+ln.collateral.value || 0) + Math.round(pledge / 0.6);
  ln._guarantee328 = { day: today, pledge: pledge, fee: fee };
  var text = '给' + bankName + '的贷款追加了 ' + _bbsMoney(pledge)
    + ' 担保，评估担保费 ' + _bbsMoney(fee)
    + '。银行有了兜底，新申请额度少压一截。';
  var st = _bbsAfterAct('guarantee', today, bankId, 0,
    Math.min(0.03, 0.01 + pledge / Math.max(1, balance) * 0.04), text);
  if (st) st.pledges[bankId] = { value: ((st.pledges[bankId] || {}).value || 0) + pledge, day: today };
  return { ok: true, action: 'guarantee', pledge: pledge, fee: fee,
    bankId: bankId, factor: bankCreditFactor(), text: text };
}
/* 债务重组申请：逾期、触碰约定或放款明显收紧时才谈得成；
 * 付费后合同展期半年、利率降一点、逾期期次顺延转回正常。
 * 信用太差银行直接拒绝，拒绝零副作用。 */
function bankBsRestructure(opts) {
  opts = (opts && typeof opts === 'object') ? opts : {};
  var today = _bbsDay();
  var left = _bbsCooldownLeft('restructure', today);
  if (left > 0) return { ok: false, reason: '刚重组过，' + left + ' 天后（'
    + _bbsDate(today + left) + '）银行才肯再谈' };
  var ln = _bbsPickLoan(opts);
  if (!ln) return { ok: false, reason: '眼下没有在贷合同，不必谈重组' };
  var ps = _bbsPlayerStress();
  var factor = bankCreditFactor();
  var needy = ln.status === 'overdue' || ps.covenantBreach || factor < 0.97;
  if (!needy) {
    return { ok: false, reason: '这笔贷款还得顺顺当当、银行放款也不紧，银行不受理重组' };
  }
  if (ps.creditScore != null && ps.creditScore < 55) {
    return { ok: false, reason: '咱们信用分只有 ' + Math.round(ps.creditScore)
      + '，银行不敢谈重组，先把逾期补上、把信用养回来' };
  }
  var balance = Math.round(+ln.balance);
  var fee = Math.max(_bbsParams.restructureFeeMin,
    Math.round(balance * _bbsParams.restructureFeeRate));
  if (_bbsCash() < fee) {
    return { ok: false, reason: '可用现金不够付重组费 ' + _bbsMoney(fee)
      + '，手头只有 ' + _bbsMoney(_bbsCash()) };
  }
  if (!_bbsSpend(fee, '债务重组费用')) {
    return { ok: false, reason: '付款失败，账面没有变化' };
  }
  var bankId = ln.bankId, bankName = _bbsBankName(bankId);
  var extend = _bbsParams.restructureExtendDays;
  if (typeof ln.dueDay === 'number') ln.dueDay += extend;
  if (Array.isArray(ln.schedule)) {
    ln.schedule.forEach(function (inst) {
      if (!inst || (inst.status !== '待付' && inst.status !== '逾期')) return;
      if (typeof inst.dueDay === 'number') inst.dueDay += extend;
      if (inst.status === '逾期') inst.status = '待付';
    });
  }
  if (ln.status === 'overdue') ln.status = 'active';
  var oldRate = (typeof ln.rate === 'number') ? ln.rate : null;
  if (oldRate != null) ln.rate = Math.max(0.01, _bbsRound(oldRate - _bbsParams.restructureRateCut, 4));
  ln._restructured328 = { day: today, fee: fee, extendDays: extend };
  var text = bankName + '同意债务重组：合同展期半年'
    + (oldRate != null ? '，利率降到 ' + _bbsRound(ln.rate * 100, 2) + '%' : '')
    + '，重组费 ' + _bbsMoney(fee) + '。喘口气，把经营稳住再谈新钱。';
  _bbsAfterAct('restructure', today, bankId, 0, 0.02, text);
  return { ok: true, action: 'restructure', fee: fee, extendDays: extend,
    rate: (typeof ln.rate === 'number') ? ln.rate : null,
    bankId: bankId, factor: bankCreditFactor(), text: text };
}
function bankBsAct(action, opts) {
  if (action === 'repay') return bankBsEarlyRepay(opts);
  if (action === 'guarantee') return bankBsAddGuarantee(opts);
  if (action === 'restructure') return bankBsRestructure(opts);
  return { ok: false, reason: '没有这一手' };
}

/* ---------- 界面卡 ---------- */
function _bbsActBtn(action, label, sub, disabled, why) {
  return '<button type="button" data-bankbs-act="' + action + '"'
    + (disabled ? ' disabled aria-disabled="true"' : '')
    + ' style="flex:1;min-width:150px;min-height:44px;padding:8px 10px;border-radius:10px;'
    + 'border:2px solid var(--line,rgba(128,128,128,.4));background:var(--card,transparent);'
    + 'color:inherit;text-align:left;cursor:' + (disabled ? 'not-allowed' : 'pointer')
    + ';opacity:' + (disabled ? '0.55' : '1') + '">'
    + '<span style="display:block;font-size:13px;font-weight:800">'
    + (disabled ? '○ ' : '● ') + _bbsEsc(label) + '</span>'
    + '<span style="display:block;font-size:11px;font-weight:700;color:var(--mut);line-height:1.5">'
    + _bbsEsc(disabled && why ? why : sub) + '</span></button>';
}
/* 银行家底卡：各行存贷比槽位、存款/贷款/坏账/拨备/资本读数、
 * 放款松紧人话与三手按钮。打开时先补齐到期周结算（第一次
 * 打开落锚，系数恒 1）。按钮触控不小于 44px，可用与否不只
 * 靠颜色（实心/空心圆点加文字说明）。 */
function bankBsCardHTML() {
  bankBsTick();
  var v = bankBsSnapshot();
  var rows = v.banks.map(function (b) {
    var ldrPct = Math.round(b.ldr * 100);
    var slotPct = Math.max(0, Math.min(100, Math.round(b.ldr / 0.92 * 100)));
    var tightWord = b.nplRate >= 0.03 ? '坏账偏高，审批收紧'
      : (b.nplRate >= 0.02 ? '坏账走高，审批谨慎'
        : (b.car < 0.095 ? '资本偏薄，放款谨慎' : '家底稳健'));
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">'
      + '<span style="font-size:12.5px;font-weight:800">' + _bbsEsc(b.name) + '</span>'
      + '<span style="font-size:11.5px;font-weight:700;color:var(--mut)">' + tightWord + '</span></div>'
      + '<div role="img" aria-label="' + _bbsEsc(b.name) + '存贷比 ' + ldrPct + '%" '
      + 'style="height:10px;border-radius:5px;background:var(--line,rgba(128,128,128,.25));margin:5px 0;overflow:hidden">'
      + '<div style="height:100%;width:' + slotPct + '%;background:var(--acc,#2e7d5b)"></div></div>'
      + '<div style="font-size:11.5px;font-weight:700;line-height:1.7">'
      + '存贷比 ' + ldrPct + '% · 存款 ' + _bbsMoney(b.deposits) + ' · 贷款 ' + _bbsMoney(b.loans)
      + ' · 坏账率 ' + _bbsRound(b.nplRate * 100, 2) + '%（坏账 ' + _bbsMoney(b.npl) + '）'
      + ' · 拨备 ' + _bbsMoney(b.provision) + '（覆盖 ' + b.provisionCover + ' 倍）'
      + ' · 资本充足率 ' + _bbsRound(b.car * 100, 1) + '%'
      + (b.ourLoan || b.ourDeposit
        ? '<br>咱们在这家：存款 ' + _bbsMoney(b.ourDeposit) + ' · 在贷 ' + _bbsMoney(b.ourLoan)
          + (b.ourOverdue ? ' · 其中逾期 ' + _bbsMoney(b.ourOverdue) : '')
          + (b.pledge ? ' · 已追加担保 ' + _bbsMoney(b.pledge) : '')
        : '')
      + '</div></div>';
  }).join('');
  var today = v.today;
  var cdWhy = function (action, label) {
    var until = v.cooldownUntil[action] || 0;
    return until > today ? label + '冷却中，' + _bbsDate(until) + ' 后再谈' : '';
  };
  var hasLoan = v.player.loanYuan > 0;
  var btns = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'
    + _bbsActBtn('repay', '提前还款', '主动还一截本金，银行更愿意给新额度',
      !hasLoan || !!cdWhy('repay'), cdWhy('repay') || '眼下没有在还的贷款')
    + _bbsActBtn('guarantee', '追加担保', '付评估担保费，把担保记到合同上少压额度',
      !hasLoan || !!cdWhy('guarantee'), cdWhy('guarantee') || '眼下没有在贷合同')
    + _bbsActBtn('restructure', '债务重组申请', '逾期或放款收紧时谈展期降息，喘口气',
      !hasLoan || !!cdWhy('restructure'), cdWhy('restructure') || '眼下没有在贷合同')
    + '</div>';
  return '<div class="miniCard glass" id="bankBsCard" style="margin-bottom:12px"><h4>合作银行家底</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">'
    + '<div style="flex:1;min-width:160px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">眼下放款松紧</div>'
    + '<div style="font-size:16px;font-weight:800">' + _bbsEsc(v.factorWords) + '</div>'
    + '<div style="font-size:11px;color:var(--mut);font-weight:700">已签的合同不回头改，只影响新申请'
    + (v.novice ? '；头九十天有保护，额度最多压 3%' : '') + '</div></div>'
    + '<div style="flex:1;min-width:160px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">咱们的往来</div>'
    + '<div style="font-size:16px;font-weight:800">在贷 ' + _bbsMoney(v.player.loanYuan) + '</div>'
    + '<div style="font-size:11px;color:var(--mut);font-weight:700">存款 ' + _bbsMoney(v.player.depositYuan)
    + (v.player.overdueCount ? ' · 逾期 ' + v.player.overdueCount + ' 笔，合作行会更谨慎' : ' · 没有逾期')
    + (v.player.covenantBreach ? ' · 触碰了借款约定' : '')
    + (v.player.creditScore != null ? ' · 信用分 ' + Math.round(v.player.creditScore) : '')
    + '</div></div>'
    + '<div style="flex:1;min-width:140px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">下次结账</div>'
    + '<div style="font-size:16px;font-weight:800">' + _bbsEsc(v.nextSettleTxt) + '</div>'
    + '<div style="font-size:11px;color:var(--mut);font-weight:700">各行每周结一次家底账，坏账与资本慢慢变，不会一夜翻脸</div></div>'
    + '</div>'
    + '<div class="cpNote" style="margin:6px 0">银行不是只会报价的机器：它收存款、放贷款，怕坏账就留拨备，资本垫在底下。城里生意转冷、借钱的人还不上的变多，它就抬高新贷款门槛——哪怕咱们经营得好，也可能被压额度。老板可以提前还款、追加担保，或在吃紧时谈债务重组，把主动权拿回来一点。</div>'
    + rows + btns
    + '<div data-bankbs-msg style="font-size:12px;font-weight:700;line-height:1.7;margin-top:8px"></div>'
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (l) {
        return _bbsEsc(_bbsDate(l.day) + ' · ' + l.text);
      }).join('<br>') + '</div>' : '')
    + '</div>';
}
/* 银行页挂载：摆卡并绑三手按钮，动作后整卡刷新、结果写回卡内。 */
function bankBsMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="bankBsBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#bankBsBox');
  if (!box) return;
  var render = function (msg) {
    box.innerHTML = bankBsCardHTML();
    if (msg) {
      var m = box.querySelector('[data-bankbs-msg]');
      if (m) m.textContent = msg;
    }
    var btns = box.querySelectorAll ? box.querySelectorAll('[data-bankbs-act]') : [];
    Array.prototype.forEach.call(btns, function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        var res = bankBsAct(btn.getAttribute('data-bankbs-act'));
        render(res && res.ok ? '✔ ' + res.text : '✘ ' + ((res && res.reason) || '银行没受理'));
        try { if (typeof toastMsg === 'function') toastMsg(res && res.ok ? res.text : res.reason); } catch (e) {}
      });
    });
  };
  render('');
}
