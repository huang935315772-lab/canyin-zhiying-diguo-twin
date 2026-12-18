/* ================= 创始人财富与私人生活 · 上半场（sandbox/founder/founder.js，v2.36） =================
 * 个人财务 + 资产管理 + 消费商城。状态挂 GAME.state.founderLife，懒种子：
 * 查看（fdrOverview / fdrCatalog）只读构造、不落键；首次动手（mut）或 fdrTick 才落键。
 *
 * 两本账（用户定死）：创始人个人账户与集团账户严格隔离。个人支出只扣个人银行
 * 账户（capital 域 accounts.founder.bankC，分），绝不扣公司现金；个人资金来源
 * 只有五条——工资（capPayFounderSalary，固定周期、它自己防重）、年终奖金
 * （公司业绩 + 董事会表决）、股东分红（capital 域 capTransfer('dividend')，
 * 本文件不另开通道）、股权交易（卖给早期投资人增持）、个人投资收益。
 * 拿公司账户买私人用品走关联交易审查：默认拦截并留痕；硬要挪用则公司现金
 * 真扣、资产记个人，14 天后审查结算（补缴 20% 个税 + 滞纳金 + 信用受损）。
 *
 * 资产不是买完就完：每月持续支出（物业/保险油费保养/收藏养护）+ 房贷月供 +
 * 生活开销基线 ¥18,000/月 + 租赁月租，每月 1 日从个人账户扣；个人账户不够
 * 就记个人消费贷（年化 18% 按日计息），绝不回头动公司现金。估值按日演算：
 * 房产随城市房价缓慢升值、汽车年折旧约 15%、收藏品波动升值、金融产品按日
 * 收益——全部用 day+id 确定性哈希，禁止 Math.random，账目可复现。变现要时间：
 * 挂牌按流动性数日后成交（房产慢、车中、收藏品看品类、金融快），急售立刻
 * 到账但只给估值的 82%。
 *
 * 金额口径：内部一律整数分（字段带 C 后缀，同 capital 域）；对外视图一律元
 * （字段带 Yuan 后缀）。公司现金只走 GAME.mut.money（元，整数）。
 * 界面文案只写游戏世界的事（谁的钱、发生了什么、有什么影响）。
 */
var FDR_READY = false;

/* ================= 参数区（数值集中放置） ================= */
var FDR_PARAMS = {
  livingMonthlyYuan: 18000,     // 生活开销基线（吃穿住行、人情往来），每月 1 日扣
  creditRateAnnual: 0.18,       // 个人消费贷年化，按日计息、利息并入本金
  creditReserveYuan: 50000,     // 每月自动还消费贷时给个人账户留的底钱
  urgentFactor: 0.82,           // 急售到账 = 估值 × 0.82
  listFactorMinBp: 9400,        // 挂牌成交价 = 估值 × 0.94~1.00（确定性哈希定档）
  listFactorSpanBp: 601,
  upgradeCostPct: 0.15,         // 升级花估值的 15%
  upgradeValuePct: 0.22,        // 升级后估值 +22%
  upgradeCostUpPct: 0.10,       // 升级后月持续支出 +10%
  upgradeMax: 3,                // 每件资产最多升级 3 次
  relatedReviewDays: 14,        // 关联交易审查期限（天）
  relatedTaxRate: 0.20,         // 挪用补缴个税 20%
  relatedLateDailyRate: 0.0005, // 滞纳金：税款 × 万分之五 × 天数（自挪用日起算）
  relatedReputationHit: 5,      // 审查落定后声誉受损点数（累计在 reputationHit）
  bonusProfitPct: 0.03,         // 年终奖 = 近 12 个月净利润 × 3%
  bonusMinYuan: 10000,          // 董事会通过时的奖金下限
  bonusMaxYuan: 600000,         // 年终奖上限（约十个月工资）
  equityTaxRate: 0.20,          // 股权交易代扣个税 20%
  equityKeepPct: 51,            // 卖股后创始人持股不得低于 51%（保控股）
  equityProfitMultiple: 6,      // 读不到估值报告时，公司估值 = 年净利润 × 6
  mortgageRateAnnual: 0.042,    // 种子自住房房贷利率（月供里先息后本拆分用）
  ledgerCap: 500,               // 个人流水保留条数
  tickMaxDays: 400,             // 单次 fdrTick 最多补推进天数（防跳天失控）
  /* 开局个人账户口径（capital 域缺席时的只读兜底，与 CAP_PARAMS 一致） */
  seedBankYuan: 1500000, seedSalaryYuan: 60000, seedFounderPct: 78,
};

/* ================= 消费商城目录 =================
 * priceYuan 全款价 / monthCostYuan 买下后每月持续支出 / rentYuan 月租（0=不可租）
 * driftAnnual 估值年漂移（车为负=折旧）/ volDaily 日波动幅度 / sellDays 挂牌成交天数 */
var FDR_CATALOG = [
  /* 房产四档 */
  { id: 'house-apartment', kind: 'house', name: '江边两房公寓', priceYuan: 1280000, monthCostYuan: 900, rentYuan: 6500, driftAnnual: 0.025, volDaily: 0.00004, sellDays: 45, desc: '江边小区两房，推窗见江，物业费不高，适合先安个自己的窝。' },
  { id: 'house-flat', kind: 'house', name: '天河大平层', priceYuan: 2680000, monthCostYuan: 1800, rentYuan: 12000, driftAnnual: 0.03, volDaily: 0.00004, sellDays: 60, desc: '天河核心区大平层，一层两户，离总部近，客人来了也有面子。' },
  { id: 'house-villa', kind: 'house', name: '近郊独栋别墅', priceYuan: 6800000, monthCostYuan: 6500, rentYuan: 35000, driftAnnual: 0.02, volDaily: 0.00005, sellDays: 90, desc: '带院子的独栋别墅，清净是清净，物业和打理的钱也跟着上去了。' },
  { id: 'house-shop', kind: 'house', name: '临街商铺', priceYuan: 1980000, monthCostYuan: 1500, rentYuan: 9000, driftAnnual: 0.035, volDaily: 0.00006, sellDays: 75, desc: '临街一层商铺，人流旺，涨得比住宅快，卖的时候也更挑买家。' },
  /* 汽车四档 */
  { id: 'car-family', kind: 'car', name: '家用轿车', priceYuan: 189000, monthCostYuan: 2200, rentYuan: 4500, driftAnnual: -0.15, volDaily: 0.00002, sellDays: 14, desc: '省油好开的家用车，保险油费保养都不贵，代步足够。' },
  { id: 'car-business', kind: 'car', name: '商务七座车', priceYuan: 459000, monthCostYuan: 4600, rentYuan: 9500, driftAnnual: -0.15, volDaily: 0.00002, sellDays: 14, desc: '七座商务车，接送客人、跑门店都体面，油耗也跟着体面。' },
  { id: 'car-luxury', kind: 'car', name: '豪华轿车', priceYuan: 529000, monthCostYuan: 5200, rentYuan: 11000, driftAnnual: -0.16, volDaily: 0.00002, sellDays: 21, desc: '开出去就是老板的派头，保险和保养每年都是一笔不小的开销。' },
  { id: 'car-sport', kind: 'car', name: '敞篷跑车', priceYuan: 1280000, monthCostYuan: 9800, rentYuan: 26000, driftAnnual: -0.18, volDaily: 0.00003, sellDays: 30, desc: '周末兜风的玩具，贬值最快，养它比养一辆家用车贵好几倍。' },
  /* 收藏品四档 */
  { id: 'collect-wine', kind: 'collect', name: '窖藏名酒一箱', priceYuan: 88000, monthCostYuan: 150, rentYuan: 0, driftAnnual: 0.06, volDaily: 0.0005, sellDays: 21, desc: '整箱窖藏名酒，年份越老越值钱，要恒温恒湿存着。' },
  { id: 'collect-watch', kind: 'collect', name: '瑞士名表', priceYuan: 128000, monthCostYuan: 300, rentYuan: 0, driftAnnual: 0.04, volDaily: 0.0004, sellDays: 14, desc: '经典款机械表，戴在手上是身份，放着也慢慢升值。' },
  { id: 'collect-painting', kind: 'collect', name: '岭南名家字画', priceYuan: 260000, monthCostYuan: 200, rentYuan: 0, driftAnnual: 0.05, volDaily: 0.0006, sellDays: 30, desc: '岭南画派名家的真迹，挂在办公室镇场子，行情好时涨得快。' },
  { id: 'collect-jade', kind: 'collect', name: '翡翠玉器摆件', priceYuan: 360000, monthCostYuan: 250, rentYuan: 0, driftAnnual: 0.045, volDaily: 0.0006, sellDays: 30, desc: '种水上乘的翡翠摆件，懂行的人一眼就看得出分量。' },
  /* 金融产品三档（申购走个人账户，按日计收益波动） */
  { id: 'fin-money', kind: 'fin', name: '货币基金', priceYuan: 100000, monthCostYuan: 0, rentYuan: 0, driftAnnual: 0.018, volDaily: 0.00002, sellDays: 2, desc: '闲钱放这儿，收益不高但稳，急用钱两天就能赎回。' },
  { id: 'fin-bond', kind: 'fin', name: '债券基金', priceYuan: 200000, monthCostYuan: 0, rentYuan: 0, driftAnnual: 0.035, volDaily: 0.0004, sellDays: 2, desc: '主要投债券，收益比货币基金高一截，偶尔也会小跌。' },
  { id: 'fin-index', kind: 'fin', name: '指数基金', priceYuan: 300000, monthCostYuan: 0, rentYuan: 0, driftAnnual: 0.07, volDaily: 0.012, sellDays: 2, desc: '跟着大盘走，涨起来痛快，跌起来也心疼，适合放长线。' },
];

/* ================= 小工具 ================= */
function _fdrDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay !== 'undefined') return gDay; } catch (e) {}
  return 214;
}
function _fdrDate(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 11, 3 + (day - 214)); // 第 214 天 = 2026-12-03（store.js 锚点）
}
function _fdrMonthKey(day) { var d = _fdrDate(day); return d.getFullYear() + '-' + (d.getMonth() + 1); }
function _fdrY(c) { return Math.round(+c || 0) / 100; }              // 分 → 元
function _fdrC(yuan) { return Math.round((+yuan || 0) * 100); }      // 元 → 分
function _fdrMoneyTxt(yuan) { return '¥' + Math.round(+yuan || 0).toLocaleString('zh-CN'); }
function _fdrHash(s) { s = String(s == null ? '' : s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h | 0); }
function _fdrEmit() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('founder', { type: 'update' }); } catch (e) {}
}
function _fdrCatalogOf(id) { for (var i = 0; i < FDR_CATALOG.length; i++) if (FDR_CATALOG[i].id === id) return FDR_CATALOG[i]; return null; }

/* capital 域只读窥探：不触发 capState() 落键（查看不落键，连 capital 也不惊动） */
function _fdrCapRead() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.capital && typeof GAME.state.capital === 'object') return GAME.state.capital;
  } catch (e) {}
  return null;
}
function _fdrBankC() {
  var cap = _fdrCapRead();
  var b = cap && cap.accounts && cap.accounts.founder ? cap.accounts.founder.bankC : null;
  return (typeof b === 'number' && isFinite(b)) ? Math.round(b) : _fdrC(FDR_PARAMS.seedBankYuan);
}
function _fdrSalaryMonthlyC() {
  var cap = _fdrCapRead();
  var s = cap && cap.accounts && cap.accounts.founder ? cap.accounts.founder.salaryMonthlyC : null;
  return (typeof s === 'number' && s > 0) ? Math.round(s) : _fdrC(FDR_PARAMS.seedSalaryYuan);
}
function _fdrFounderPct() {
  var cap = _fdrCapRead();
  var p = cap && cap.equityStruct ? cap.equityStruct.founderPct : null;
  return (typeof p === 'number' && isFinite(p)) ? p : FDR_PARAMS.seedFounderPct;
}
/* 个人证券市值（证券账户现金三桶 + 持仓市值），capital 缺席为 0 */
function _fdrSecValueC() {
  var cap = _fdrCapRead();
  if (!cap || !cap.accounts || !cap.accounts.founder) return 0;
  var sec = cap.accounts.founder.sec || {};
  var v = (sec.availC || 0) + (sec.frozenC || 0) + (sec.unsettledC || 0);
  try { if (typeof capPosValueC === 'function') v += capPosValueC(cap, 'founder') || 0; } catch (e) {}
  return Math.round(v);
}
/* 真正动个人银行账户：经 capState() 拿到活状态再增减（分） */
function _fdrBankAddC(deltaC) {
  var cap = null;
  try { if (typeof capState === 'function') cap = capState(); } catch (e) {}
  if (!cap) cap = _fdrCapRead();
  if (!cap || !cap.accounts || !cap.accounts.founder) return false;
  if (typeof cap.accounts.founder.bankC !== 'number') cap.accounts.founder.bankC = _fdrC(FDR_PARAMS.seedBankYuan);
  cap.accounts.founder.bankC = Math.round(cap.accounts.founder.bankC + deltaC);
  return true;
}
function _fdrCompanyCashYuan() { try { return GAME.state.money.cash || 0; } catch (e) { return 0; } }
function _fdrCompanySpendYuan(yuan, why) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) return !!GAME.mut.money.spend(yuan, why); } catch (e) {}
  return false;
}

/* ================= 状态：种子与懒落键 =================
 * 开局名下：自住房一套（估值 ¥420 万，房贷还剩 ¥180 万、月供 ¥9,800、物业
 * ¥1,200/月）+ 家用车一辆（¥38 万，保险油费保养 ¥3,500/月）。 */
function _fdrSeedState() {
  return {
    seq: 0,
    assets: [
      { id: 'seed-home', catalogId: null, kind: 'house', name: '自住房', buyDay: 1, buyPriceC: _fdrC(4200000), valueC: _fdrC(4200000), monthCostC: _fdrC(1200), status: '持有', note: '一家人住的房子，房贷还没还完。', upgrades: 0, driftAnnual: 0.03, volDaily: 0.00004, sellDays: 60, rentC: 0, mortgageDebtId: 'seed-mortgage', listDay: null, sellDueDay: null, sellPriceC: null },
      { id: 'seed-car', catalogId: null, kind: 'car', name: '家用车', buyDay: 1, buyPriceC: _fdrC(380000), valueC: _fdrC(380000), monthCostC: _fdrC(3500), status: '持有', note: '日常开的车，保险、油费、保养每月都要花钱。', upgrades: 0, driftAnnual: -0.15, volDaily: 0.00002, sellDays: 14, rentC: 0, mortgageDebtId: null, listDay: null, sellDueDay: null, sellPriceC: null },
    ],
    debts: [
      { id: 'seed-mortgage', kind: 'mortgage', name: '自住房房贷', balanceC: _fdrC(1800000), rateAnnual: FDR_PARAMS.mortgageRateAnnual, monthPayC: _fdrC(9800), note: '每月 1 日随生活开销一起从个人账户扣。', interestAccruedC: 0, interestUnloggedC: 0 },
    ],
    ledger: [],            // 个人流水 {day, kind, amountC（带符号）, note}
    related: [],           // 关联交易审查记录 {id, day, amountYuan, status, dueDay, ...}
    relatedWarnings: [],   // 关联交易提醒 {day, amountYuan, status, dueDay, note}
    taxHist: [],           // 个人已缴税 {day, year, amountC, kind}
    bonusYears: {},        // 年终奖已发年份 {2026: true}，一年一次防重
    reputationHit: 0,      // 声誉受损累计点数（审查落定时加）
    lastTickDay: null,     // fdrTick 已推进到的天（同日重复 tick 不重复扣）
    lastMonthlyKey: '',    // 月度支出已扣月份键
  };
}
function _fdrNorm(st) {
  var seed = _fdrSeedState();
  if (!st || typeof st !== 'object' || Array.isArray(st)) return seed;
  if (typeof st.seq !== 'number' || !isFinite(st.seq)) st.seq = 0;
  if (!Array.isArray(st.assets)) st.assets = seed.assets;
  st.assets = st.assets.filter(function (a) { return a && typeof a === 'object' && a.id && ['house', 'car', 'collect', 'fin'].indexOf(a.kind) >= 0; });
  st.assets.forEach(function (a) {
    a.name = String(a.name || '未命名资产');
    a.buyDay = (typeof a.buyDay === 'number') ? a.buyDay : 1;
    a.buyPriceC = Math.max(0, Math.round(+a.buyPriceC || 0));
    a.valueC = Math.max(0, Math.round(+a.valueC || 0));
    a.monthCostC = Math.max(0, Math.round(+a.monthCostC || 0));
    if (['持有', '出售中', '已售', '租赁中'].indexOf(a.status) < 0) a.status = '持有';
    a.note = String(a.note || '');
    a.upgrades = Math.max(0, Math.min(FDR_PARAMS.upgradeMax, Math.round(+a.upgrades || 0)));
    if (typeof a.driftAnnual !== 'number') a.driftAnnual = 0;
    if (typeof a.volDaily !== 'number') a.volDaily = 0;
    if (typeof a.sellDays !== 'number' || a.sellDays <= 0) a.sellDays = 14;
    a.rentC = Math.max(0, Math.round(+a.rentC || 0));
    if (a.status !== '出售中') { a.listDay = null; a.sellDueDay = null; a.sellPriceC = null; }
  });
  if (!Array.isArray(st.debts)) st.debts = seed.debts;
  st.debts = st.debts.filter(function (d) { return d && typeof d === 'object' && d.id && (+d.balanceC || 0) > 0; });
  st.debts.forEach(function (d) {
    d.kind = String(d.kind || 'credit'); d.name = String(d.name || '一笔负债');
    d.balanceC = Math.round(+d.balanceC || 0);
    if (typeof d.rateAnnual !== 'number') d.rateAnnual = d.kind === 'mortgage' ? FDR_PARAMS.mortgageRateAnnual : FDR_PARAMS.creditRateAnnual;
    d.monthPayC = Math.max(0, Math.round(+d.monthPayC || 0));
    d.note = String(d.note || '');
    if (typeof d.interestAccruedC !== 'number') d.interestAccruedC = 0;
    if (typeof d.interestUnloggedC !== 'number') d.interestUnloggedC = 0;
  });
  if (!Array.isArray(st.ledger)) st.ledger = [];
  if (!Array.isArray(st.related)) st.related = [];
  if (!Array.isArray(st.relatedWarnings)) st.relatedWarnings = [];
  if (!Array.isArray(st.taxHist)) st.taxHist = [];
  if (!st.bonusYears || typeof st.bonusYears !== 'object') st.bonusYears = {};
  if (typeof st.reputationHit !== 'number' || !isFinite(st.reputationHit)) st.reputationHit = 0;
  if (typeof st.lastTickDay !== 'number') st.lastTickDay = null;
  if (typeof st.lastMonthlyKey !== 'string') st.lastMonthlyKey = '';
  return st;
}
/* create=true 才落键（老板动手 / tick 时）；只读时返回未落键的种子视图 */
function fdrState(create) {
  var cur = null;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state) cur = GAME.state.founderLife; } catch (e) {}
  if (cur && typeof cur === 'object' && !Array.isArray(cur)) return _fdrNorm(cur);
  var fresh = _fdrSeedState();
  if (create) { try { GAME.state.founderLife = fresh; } catch (e) {} }
  return fresh;
}
function _fdrHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.founderLife && typeof GAME.state.founderLife === 'object'); } catch (e) { return false; }
}
function _fdrLedger(st, day, kind, amountC, note) {
  st.ledger.push({ day: day, kind: kind, amountC: Math.round(amountC || 0), note: String(note || '') });
  if (st.ledger.length > FDR_PARAMS.ledgerCap) st.ledger.splice(0, st.ledger.length - FDR_PARAMS.ledgerCap);
}
function _fdrTax(st, day, amountC, kind) {
  if (!(amountC > 0)) return;
  st.taxHist.push({ day: day, year: _fdrDate(day).getFullYear(), amountC: Math.round(amountC), kind: kind });
}
/* 个人账户扣款：够扣全扣；不够扣光余额、差额记个人消费贷（绝不碰公司现金）。
 * 返回 {paidC, borrowedC}。 */
function _fdrPayPersonal(st, day, amountC, noteForDebt) {
  amountC = Math.round(amountC || 0);
  if (amountC <= 0) return { paidC: 0, borrowedC: 0 };
  var bankC = Math.max(0, _fdrBankC());
  var paidC = Math.min(bankC, amountC);
  if (paidC > 0) _fdrBankAddC(-paidC);
  var borrowedC = amountC - paidC;
  if (borrowedC > 0) {
    var debt = null;
    st.debts.forEach(function (d) { if (d.kind === 'credit') debt = d; });
    if (!debt) {
      debt = { id: 'credit-1', kind: 'credit', name: '个人消费贷', balanceC: 0, rateAnnual: FDR_PARAMS.creditRateAnnual, monthPayC: 0, note: '个人账户不够花时借的，年化 18%，利息按天算。', interestAccruedC: 0, interestUnloggedC: 0 };
      st.debts.push(debt);
    }
    debt.balanceC += borrowedC;
    _fdrLedger(st, day, 'loan', 0, (noteForDebt || '个人账户不够') + '，差额 ' + _fdrMoneyTxt(_fdrY(borrowedC)) + ' 记入个人消费贷（年化 18%），没动公司的钱。');
  }
  return { paidC: paidC, borrowedC: borrowedC };
}

/* ================= 只读视图 ================= */
function _fdrAssetView(a) {
  var rented = a.status === '租赁中';
  return {
    id: a.id, kind: a.kind, name: a.name, buyDay: a.buyDay,
    buyPriceYuan: _fdrY(a.buyPriceC),
    valueYuan: rented ? _fdrY(a.valueC) : _fdrY(a.valueC),
    monthCostYuan: a.status === '已售' ? 0 : (rented ? _fdrY(a.rentC) : _fdrY(a.monthCostC)),
    status: a.status, note: a.note || '',
    upgrades: a.upgrades || 0,
    rentYuan: _fdrY(a.rentC || 0),
    sellDueDay: a.sellDueDay || null,
    sellPriceYuan: a.sellPriceC ? _fdrY(a.sellPriceC) : null,
  };
}
function fdrCatalog() {
  return FDR_CATALOG.map(function (c) {
    return { id: c.id, kind: c.kind, name: c.name, priceYuan: c.priceYuan, monthCostYuan: c.monthCostYuan, rentYuan: c.rentYuan, desc: c.desc };
  });
}
/* 个人财务总览：只读不落键（种子资产没落键也能看见） */
function fdrOverview() {
  var st = fdrState(false);
  var today = _fdrDay();
  var bankC = _fdrBankC();
  var secC = _fdrSecValueC();
  var assetsC = 0, debtC = 0;
  st.assets.forEach(function (a) { if (a.status === '持有' || a.status === '出售中') assetsC += a.valueC; });
  st.debts.forEach(function (d) { debtC += d.balanceC; });
  var incomeC = 0, spendC = 0;
  st.ledger.forEach(function (l) {
    if (l.day > today - 30 && l.day <= today) {
      if (l.amountC > 0) incomeC += l.amountC; else spendC += -l.amountC;
    }
  });
  var year = _fdrDate(today).getFullYear();
  var taxC = 0;
  st.taxHist.forEach(function (t) { if (t.year === year) taxC += t.amountC || 0; });
  var cap = _fdrCapRead(); // 分红代扣的个税记在 capital 域，一并算进今年已缴
  if (cap && cap.accounts && cap.accounts.founder && Array.isArray(cap.accounts.founder.divTaxHist)) {
    cap.accounts.founder.divTaxHist.forEach(function (t) {
      if (t && typeof t.day === 'number' && _fdrDate(t.day).getFullYear() === year) taxC += t.taxC || 0;
    });
  }
  return {
    bankYuan: _fdrY(bankC),
    salaryMonthlyYuan: _fdrY(_fdrSalaryMonthlyC()),
    founderPct: _fdrFounderPct(),
    netWorthYuan: _fdrY(bankC + secC + assetsC - debtC),
    assetsValueYuan: _fdrY(assetsC),
    secValueYuan: _fdrY(secC),
    debtYuan: _fdrY(debtC),
    monthSpendYuan: _fdrY(spendC),
    monthIncomeYuan: _fdrY(incomeC),
    cashflow30Yuan: _fdrY(incomeC - spendC),
    livingMonthlyYuan: FDR_PARAMS.livingMonthlyYuan,
    reputationHit: st.reputationHit || 0,
    /* 个人声誉（v2.41，下半场派生）：只读守卫，下半场缺席时为 null */
    reputation: (function () {
      try { if (typeof fdr2ReputationImpact === 'function') return fdr2ReputationImpact(); } catch (e) {}
      return null;
    })(),
    pendingSales: st.assets.filter(function (a) { return a.status === '出售中'; }).map(function (a) {
      return { id: a.id, assetId: a.id, name: a.name, kind: a.kind, listDay: a.listDay, dueDay: a.sellDueDay, priceYuan: _fdrY(a.sellPriceC || 0), expectedYuan: _fdrY(a.sellPriceC || 0) };
    }),
    taxYearYuan: _fdrY(taxC),
    assets: st.assets.filter(function (a) { return a.status !== '已售'; }).map(_fdrAssetView),
    debts: st.debts.map(function (d) {
      return { id: d.id, kind: d.kind, name: d.name, amountYuan: _fdrY(d.balanceC), balanceYuan: _fdrY(d.balanceC), rateAnnual: d.rateAnnual, monthPayYuan: _fdrY(d.monthPayC), note: d.note || '' };
    }),
    ledger: st.ledger.slice(-30).map(function (l) {
      return { day: l.day, kind: l.kind, amountYuan: _fdrY(l.amountC), note: l.note || '' };
    }),
    relatedWarnings: st.relatedWarnings.map(function (w) {
      return { day: w.day, amountYuan: w.amountYuan, status: w.status, dueDay: (w.dueDay == null ? null : w.dueDay), note: w.note || '' };
    }),
    relatedReviews: st.related.map(function (r) {
      return { id: r.id, day: r.day, amountYuan: r.amountYuan, status: r.status, dueDay: r.dueDay, note: r.note || '' };
    }),
  };
}

/* ================= 购买 =================
 * 正常购买：只扣个人银行账户，买不起明确拒绝且零副作用（不落键、不动账）。
 * opts.payFrom==='company'：关联交易审查默认拦截，记提醒 + 流水，绝不扣公司现金。
 * opts.forceRelated===true：硬要挪用——公司现金真扣、资产记个人、立审查记录，
 * 14 天后 fdrTick 结算补税滞纳金与信用后果。opts.amountYuan 仅金融产品可改申购额。 */
function fdrBuy(catalogId, opts) {
  opts = opts || {};
  var item = _fdrCatalogOf(catalogId);
  if (!item) return { ok: false, reason: '商城里没有这件东西' };
  var priceYuan = item.priceYuan;
  if (item.kind === 'fin' && typeof opts.amountYuan === 'number' && opts.amountYuan > 0) {
    priceYuan = Math.round(opts.amountYuan);
    if (priceYuan < 10000) return { ok: false, reason: '申购金额至少 ¥10,000' };
  }
  var today = _fdrDay();
  var priceC = _fdrC(priceYuan);

  if (opts.payFrom === 'company' && !opts.forceRelated) {
    var st0 = fdrState(true);
    var warn = { day: today, amountYuan: priceYuan, status: '已拦截', dueDay: null, note: '想用公司账户买「' + item.name + '」，被关联交易审查拦下' };
    st0.relatedWarnings.push(warn);
    _fdrLedger(st0, today, 'other', 0, '关联交易审查拦下一笔：想用公司的钱买「' + item.name + '」（' + _fdrMoneyTxt(priceYuan) + '），私人消费只能花个人账户的钱。');
    _fdrEmit();
    return { ok: false, reason: '关联交易审查没通过：私人消费不能用公司账户的钱，要买请走个人账户' };
  }

  if (opts.forceRelated) {
    if (_fdrCompanyCashYuan() < priceYuan) {
      var st1 = fdrState(true);
      st1.relatedWarnings.push({ day: today, amountYuan: priceYuan, status: '已拦截', dueDay: null, note: '想用公司账户买「' + item.name + '」，公司现金也不够' });
      _fdrLedger(st1, today, 'other', 0, '关联交易审查拦下一笔：想用公司的钱买「' + item.name + '」，公司现金也不够这笔数。');
      _fdrEmit();
      return { ok: false, reason: '公司现金也不够这笔数，关联交易审查已留痕' };
    }
    if (!_fdrCompanySpendYuan(priceYuan, '关联交易购置：' + item.name)) {
      return { ok: false, reason: '公司账户这笔钱划不出去' };
    }
    var st2 = fdrState(true);
    var asset2 = _fdrNewAsset(st2, item, today, priceC, '用公司账户的钱买的，审计正在盯着这笔账。');
    st2.assets.push(asset2);
    var rec = { id: 'rel-' + (++st2.seq), day: today, amountYuan: priceYuan, status: '审查中', dueDay: today + FDR_PARAMS.relatedReviewDays, assetId: asset2.id, note: '用公司账户买「' + item.name + '」' };
    st2.related.push(rec);
    st2.relatedWarnings.push({ day: today, amountYuan: priceYuan, status: '审查中', dueDay: rec.dueDay, note: rec.note, reviewId: rec.id });
    _fdrLedger(st2, today, 'buy', 0, '用公司账户的钱买下「' + item.name + '」（' + _fdrMoneyTxt(priceYuan) + '），关联交易审查已立案，' + FDR_PARAMS.relatedReviewDays + ' 天内要给审计一个交代。');
    _fdrEmit();
    return { ok: true, asset: _fdrAssetView(asset2), review: { id: rec.id, day: rec.day, amountYuan: rec.amountYuan, status: rec.status, dueDay: rec.dueDay }, note: '东西买下了，但这笔钱是公司的，审计已经立案审查' };
  }

  if (_fdrBankC() < priceC) {
    return { ok: false, reason: '个人账户余额不够，还差 ' + _fdrMoneyTxt(priceYuan - _fdrY(_fdrBankC())) + '；私人消费不能动公司的钱' };
  }
  var st = fdrState(true);
  if (!_fdrBankAddC(-priceC)) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var asset = _fdrNewAsset(st, item, today, priceC, item.kind === 'fin' ? '用个人账户申购的，收益涨跌都算自己的。' : '');
  st.assets.push(asset);
  _fdrLedger(st, today, item.kind === 'fin' ? 'invest' : 'buy', -priceC, '用个人账户买下「' + item.name + '」' + (item.monthCostYuan ? '，往后每月还要花 ' + _fdrMoneyTxt(item.monthCostYuan) + ' 养它。' : '。'));
  _fdrEmit();
  return { ok: true, asset: _fdrAssetView(asset), note: '「' + item.name + '」买下了，花的是个人账户的钱' };
}
function _fdrNewAsset(st, item, day, priceC, note) {
  return {
    id: 'fa-' + (++st.seq), catalogId: item.id, kind: item.kind, name: item.name,
    buyDay: day, buyPriceC: priceC, valueC: priceC, monthCostC: _fdrC(item.monthCostYuan),
    status: '持有', note: note || '', upgrades: 0,
    driftAnnual: item.driftAnnual, volDaily: item.volDaily, sellDays: item.sellDays,
    rentC: 0, mortgageDebtId: null, listDay: null, sellDueDay: null, sellPriceC: null,
  };
}
function _fdrFindAsset(st, assetId) {
  for (var i = 0; i < st.assets.length; i++) if (st.assets[i].id === assetId) return st.assets[i];
  return null;
}

/* ================= 出售 / 撤牌 =================
 * 急售：立刻到账估值 × 0.82。挂牌：按流动性 sellDays 天后以挂牌时定下的
 * 价格（估值 × 0.94~1.00，确定性哈希定档）成交。带房贷的房子卖掉时，
 * 先拿卖房款还清房贷，剩下的才进个人账户。 */
function _fdrSettleSale(st, day, asset, proceedsC, howTxt) {
  var mortgageC = 0;
  if (asset.mortgageDebtId) {
    var idx = -1;
    st.debts.forEach(function (d, i) { if (d.id === asset.mortgageDebtId) { mortgageC = d.balanceC; idx = i; } });
    if (idx >= 0) st.debts.splice(idx, 1);
    asset.mortgageDebtId = null;
  }
  var netC = proceedsC - mortgageC;
  if (netC >= 0) { if (netC > 0) _fdrBankAddC(netC); }
  else _fdrPayPersonal(st, day, -netC, '卖房款不够还清房贷');
  asset.status = '已售'; asset.listDay = null; asset.sellDueDay = null; asset.sellPriceC = null;
  _fdrLedger(st, day, 'sell', netC, howTxt + '「' + asset.name + '」成交 ' + _fdrMoneyTxt(_fdrY(proceedsC)) +
    (mortgageC ? '，先还清房贷 ' + _fdrMoneyTxt(_fdrY(mortgageC)) + '，到手 ' + _fdrMoneyTxt(_fdrY(netC)) + '。' : '，钱进了个人账户。'));
  return { proceedsYuan: _fdrY(proceedsC), mortgageRepaidYuan: _fdrY(mortgageC), netYuan: _fdrY(netC) };
}
function fdrSell(assetId, opts) {
  opts = opts || {};
  var view = fdrState(false);
  var probe = _fdrFindAsset(view, assetId);
  if (!probe) return { ok: false, reason: '名下没有这件资产' };
  if (probe.status === '已售') return { ok: false, reason: '这件东西已经卖出去了' };
  if (probe.status === '租赁中') return { ok: false, reason: '租来的东西不是自己的，不能卖；不想要了就退租' };
  var today = _fdrDay();
  var st = fdrState(true);
  var asset = _fdrFindAsset(st, assetId);
  if (opts.urgent) {
    var proceedsC = Math.round(asset.valueC * FDR_PARAMS.urgentFactor);
    var r = _fdrSettleSale(st, today, asset, proceedsC, '急售');
    _fdrEmit();
    return { ok: true, asset: _fdrAssetView(asset), proceedsYuan: r.proceedsYuan, mortgageRepaidYuan: r.mortgageRepaidYuan, netYuan: r.netYuan, note: '急售成交，到手 ' + _fdrMoneyTxt(r.netYuan) + '，比慢慢卖少拿了些' };
  }
  if (asset.status === '出售中') return { ok: false, reason: '已经挂牌出售了，等买家接手' };
  var factorBp = FDR_PARAMS.listFactorMinBp + (_fdrHash(asset.id + ':' + today) % FDR_PARAMS.listFactorSpanBp);
  asset.status = '出售中'; asset.listDay = today;
  asset.sellDueDay = today + asset.sellDays;
  asset.sellPriceC = Math.round(asset.valueC * factorBp / 10000);
  _fdrLedger(st, today, 'sell', 0, '把「' + asset.name + '」挂牌出售，挂牌价 ' + _fdrMoneyTxt(_fdrY(asset.sellPriceC)) + '，行情好的话约 ' + asset.sellDays + ' 天能成交。');
  _fdrEmit();
  return { ok: true, asset: _fdrAssetView(asset), dueDay: asset.sellDueDay, priceYuan: _fdrY(asset.sellPriceC), expectedYuan: _fdrY(asset.sellPriceC), note: '已挂牌，约 ' + asset.sellDays + ' 天成交，挂牌价 ' + _fdrMoneyTxt(_fdrY(asset.sellPriceC)) };
}
function fdrCancelSell(assetId) {
  var probe = _fdrFindAsset(fdrState(false), assetId);
  if (!probe) return { ok: false, reason: '名下没有这件资产' };
  if (probe.status !== '出售中') return { ok: false, reason: '这件东西没在挂牌出售' };
  var st = fdrState(true);
  var asset = _fdrFindAsset(st, assetId);
  asset.status = '持有'; asset.listDay = null; asset.sellDueDay = null; asset.sellPriceC = null;
  _fdrLedger(st, _fdrDay(), 'sell', 0, '把「' + asset.name + '」撤牌了，不卖了。');
  _fdrEmit();
  return { ok: true, asset: _fdrAssetView(asset), note: '撤牌了，「' + asset.name + '」还是自己的' };
}

/* ================= 租赁 / 退租 =================
 * 首月租金立刻从个人账户扣，往后每月 1 日随月度支出一起扣。租来的不算
 * 自己的资产，不进净资产；租不起明确拒绝、零副作用。 */
function fdrRent(catalogId) {
  var item = _fdrCatalogOf(catalogId);
  if (!item) return { ok: false, reason: '商城里没有这件东西' };
  if (!(item.rentYuan > 0)) return { ok: false, reason: '「' + item.name + '」只能买，不能租' };
  var rentC = _fdrC(item.rentYuan);
  if (_fdrBankC() < rentC) return { ok: false, reason: '个人账户余额不够付首月租金 ' + _fdrMoneyTxt(item.rentYuan) };
  var today = _fdrDay();
  var st = fdrState(true);
  if (!_fdrBankAddC(-rentC)) return { ok: false, reason: '个人账户这笔钱划不出去' };
  var asset = {
    id: 'fa-' + (++st.seq), catalogId: item.id, kind: item.kind, name: item.name,
    buyDay: today, buyPriceC: 0, valueC: _fdrC(item.priceYuan), monthCostC: 0,
    status: '租赁中', note: '租着用的，每月租金 ' + _fdrMoneyTxt(item.rentYuan) + '，不算自己的资产。',
    upgrades: 0, driftAnnual: item.driftAnnual, volDaily: item.volDaily, sellDays: item.sellDays,
    rentC: rentC, mortgageDebtId: null, listDay: null, sellDueDay: null, sellPriceC: null,
  };
  st.assets.push(asset);
  _fdrLedger(st, today, 'rent', -rentC, '租下「' + item.name + '」，首月租金 ' + _fdrMoneyTxt(item.rentYuan) + ' 从个人账户扣了，往后每月 1 日扣租。');
  _fdrEmit();
  return { ok: true, asset: _fdrAssetView(asset), note: '「' + item.name + '」租下了，每月租金 ' + _fdrMoneyTxt(item.rentYuan) };
}
function fdrEndRent(assetId) {
  var probe = _fdrFindAsset(fdrState(false), assetId);
  if (!probe) return { ok: false, reason: '名下没有这件资产' };
  if (probe.status !== '租赁中') return { ok: false, reason: '这件东西不是租来的' };
  var st = fdrState(true);
  var asset = _fdrFindAsset(st, assetId);
  var view = _fdrAssetView(asset);
  st.assets = st.assets.filter(function (a) { return a.id !== assetId; });
  _fdrLedger(st, _fdrDay(), 'rent', 0, '把租的「' + asset.name + '」退了，往后不用再付每月 ' + _fdrMoneyTxt(_fdrY(asset.rentC)) + ' 的租金。');
  _fdrEmit();
  return { ok: true, asset: view, note: '退租了，每月少花 ' + _fdrMoneyTxt(view.rentYuan) };
}

/* ================= 升级 =================
 * 花估值的 15%（个人账户），估值 +22%、每月持续支出 +10%，每件最多 3 次。 */
function fdrUpgrade(assetId) {
  var probe = _fdrFindAsset(fdrState(false), assetId);
  if (!probe) return { ok: false, reason: '名下没有这件资产' };
  if (probe.status === '已售') return { ok: false, reason: '这件东西已经卖出去了' };
  if (probe.status === '租赁中') return { ok: false, reason: '租来的东西不能自己掏钱升级' };
  if (probe.status === '出售中') return { ok: false, reason: '正在挂牌出售，先撤牌再升级' };
  if (probe.kind === 'fin') return { ok: false, reason: '理财产品不能升级，想多投就再申购一份' };
  if ((probe.upgrades || 0) >= FDR_PARAMS.upgradeMax) return { ok: false, reason: '已经升级到顶了，再花钱也不值' };
  var costC = Math.round(probe.valueC * FDR_PARAMS.upgradeCostPct);
  if (_fdrBankC() < costC) return { ok: false, reason: '个人账户余额不够升级，还差 ' + _fdrMoneyTxt(_fdrY(costC - _fdrBankC())) };
  var today = _fdrDay();
  var st = fdrState(true);
  var asset = _fdrFindAsset(st, assetId);
  if (!_fdrBankAddC(-costC)) return { ok: false, reason: '个人账户这笔钱划不出去' };
  asset.valueC = Math.round(asset.valueC * (1 + FDR_PARAMS.upgradeValuePct));
  asset.monthCostC = Math.round(asset.monthCostC * (1 + FDR_PARAMS.upgradeCostUpPct));
  asset.upgrades = (asset.upgrades || 0) + 1;
  _fdrLedger(st, today, 'upgrade', -costC, '给「' + asset.name + '」升级改造花了 ' + _fdrMoneyTxt(_fdrY(costC)) + '，现在估值 ' + _fdrMoneyTxt(_fdrY(asset.valueC)) + '，每月养它的钱也涨了。');
  _fdrEmit();
  return { ok: true, asset: _fdrAssetView(asset), costYuan: _fdrY(costC), note: '「' + asset.name + '」升级好了，现在值 ' + _fdrMoneyTxt(_fdrY(asset.valueC)) };
}

/* ================= 公司业绩（年终奖 / 股权估值共用） =================
 * 年利润口径统一（v4.21）：① 财务月账真净利（营收扣食材、人工、
 * 房租、水电、其他运营与税费）优先，近 12 个月、按实记天数折算
 * 全年，含估算月明说；无成本拆分的估算行不算真净利。② 月账记
 * 不够时用逐日门店账面结余（只扣房租食材，未扣人工、总部、水电
 * 与税费，明说），够 30 天才用、按跨度天数折年，缺日重日不放大。
 * ③ 只有昨日一天结余时按 365 天折。④ 还没有实收时按营收估
 * （日营收 × 365 × 6%）：先用逐日实收日均，没有实收才用接管时
 * 各店账面日均推算并明说推算。 */
function _fdrAnnualProfit() {
  var today = _fdrDay();
  /* 逐日账去重（同日留最后一行），供结余档与实收日均共用 */
  var hist = [];
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) {
      var byDay = {};
      SIM.cashHistory.forEach(function (h) {
        if (h && typeof h.day === 'number' && h.day > today - 365 && h.day <= today) byDay[h.day] = h;
      });
      hist = Object.keys(byDay).map(function (k) { return byDay[k]; })
        .sort(function (a, b) { return a.day - b.day; });
    }
  } catch (e) {}
  try {
    if (typeof finLedgerMonths === 'function') {
      var d = _fdrDate(today);
      var ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      var all = finLedgerMonths(d.getFullYear() - 1, ym).concat(finLedgerMonths(d.getFullYear(), ym));
      var nets = all.filter(function (r) {
        return r && typeof r.netC === 'number' && typeof r.foodC === 'number';
      }).slice(-12);
      var days = nets.reduce(function (n, r) {
        return n + ((typeof r.days === 'number' && r.days > 0) ? r.days : 0);
      }, 0);
      var effDays = days > 0 ? days : nets.length * 365 / 12;
      if (nets.length && effDays >= 30) {
        var netYuan = nets.reduce(function (n, r) { return n + r.netC; }, 0) / 100;
        var est = nets.some(function (r) { return r.source === 'estimate'; });
        return {
          profitYuan: Math.round(netYuan * 365 / effDays),
          source: '财务月账近' + nets.length + '个月净利润（实记' +
            Math.round(effDays) + '天' + (est ? '，含估算月' : '') + '）折算全年',
        };
      }
    }
  } catch (e) {}
  var profRows = hist.filter(function (h) { return typeof h.profit === 'number'; });
  if (profRows.length >= 30) {
    var span = profRows[profRows.length - 1].day - profRows[0].day + 1;
    var sum = profRows.reduce(function (n, h) { return n + h.profit; }, 0);
    return {
      profitYuan: Math.round(sum * 365 / Math.max(span, profRows.length)),
      source: '近' + span + '天门店账面结余（未扣人工、总部、水电与税费，实记' +
        profRows.length + '天）折算全年',
    };
  }
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && typeof SIM.lastSettle.profit === 'number') {
      return {
        profitYuan: Math.round(SIM.lastSettle.profit * 365),
        source: '昨日一天门店账面结余（未扣人工、总部、水电与税费）折算全年',
      };
    }
  } catch (e) {}
  var revRows = hist.filter(function (h) { return typeof h.rev === 'number' && h.rev > 0; }).slice(-30);
  if (revRows.length) {
    var revAvg = revRows.reduce(function (n, h) { return n + h.rev; }, 0) / revRows.length;
    return {
      profitYuan: Math.round(revAvg * 365 * 0.06),
      source: '按近' + revRows.length + '天实收日均营收估的年利润（净利率按 6% 估）',
    };
  }
  var dailyRev = 0;
  try {
    var storesX = (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX : [];
    var total = 0;
    try { total = GAME.state.stores.total || storesX.length; } catch (e) { total = storesX.length; }
    if (storesX.length && total > 0) {
      var avg = storesX.reduce(function (n, s) { return n + (+s.revenue || 0); }, 0) / storesX.length;
      dailyRev = avg * total;
    }
  } catch (e) {}
  return {
    profitYuan: Math.round(dailyRev * 365 * 0.06),
    source: '按接管时各店账面日均推算的年利润（净利率按 6% 估，还没有逐日实收）',
  };
}

/* ================= 年终奖金 =================
 * 只在每年 12 月申请；金额 = 近 12 个月净利润 × 3%（下限 ¥1 万、上限 ¥60 万）；
 * 董事会表决是确定性的：公司赚钱就通过、亏损就否决。代扣个税按工资税档
 * （capital 域 capSalaryTaxC，读不到按 20%），公司现金真扣、净额进个人账户。
 * 一年只能领一次；被否决不占名额，业绩好转了同月还能再申请。 */
function fdrBonus() {
  var today = _fdrDay();
  var d = _fdrDate(today);
  if (d.getMonth() !== 11) return { ok: false, reason: '年终奖每年 12 月才申请，现在还没到时候' };
  var year = d.getFullYear();
  if (fdrState(false).bonusYears[year]) return { ok: false, reason: '今年的年终奖已经领过了' };
  var perf = _fdrAnnualProfit();
  if (!(perf.profitYuan > 0)) {
    return { ok: false, reason: '董事会否决了：今年公司没赚到钱（' + perf.source + ' ' + _fdrMoneyTxt(perf.profitYuan) + '），没有年终奖' };
  }
  var grossYuan = Math.max(FDR_PARAMS.bonusMinYuan, Math.min(FDR_PARAMS.bonusMaxYuan, Math.round(perf.profitYuan * FDR_PARAMS.bonusProfitPct)));
  if (_fdrCompanyCashYuan() < grossYuan) {
    return { ok: false, reason: '董事会批了 ' + _fdrMoneyTxt(grossYuan) + '，但公司现金不够发，等现金宽裕了再申请' };
  }
  var taxC = null;
  try { if (typeof capSalaryTaxC === 'function') taxC = capSalaryTaxC(_fdrC(grossYuan)); } catch (e) {}
  if (typeof taxC !== 'number' || !isFinite(taxC)) taxC = Math.round(_fdrC(grossYuan) * 0.20);
  if (!_fdrCompanySpendYuan(grossYuan, '创始人年终奖金')) return { ok: false, reason: '公司账户这笔钱划不出去' };
  var st = fdrState(true);
  var netC = _fdrC(grossYuan) - taxC;
  _fdrBankAddC(netC);
  st.bonusYears[year] = true;
  _fdrTax(st, today, taxC, 'bonus');
  _fdrLedger(st, today, 'bonus', netC, '年终奖到账：董事会按' + perf.source + ' ' + _fdrMoneyTxt(perf.profitYuan) + ' 批了 ' + _fdrMoneyTxt(grossYuan) + '，代扣个税 ' + _fdrMoneyTxt(_fdrY(taxC)) + '。');
  _fdrEmit();
  return { ok: true, grossYuan: grossYuan, taxYuan: _fdrY(taxC), netYuan: _fdrY(netC), profitYuan: perf.profitYuan, note: '年终奖到账 ' + _fdrMoneyTxt(_fdrY(netC)) + '（已代扣个税 ' + _fdrMoneyTxt(_fdrY(taxC)) + '）' };
}

/* ================= 股权交易 =================
 * 把创始人持股卖 pct 个百分点给早期投资人增持；卖后持股不得低于 51%。
 * 公司估值优先读估值报告（GAME.sel 上的估值口），读不到按年净利润 × 6，
 * 还读不到就按公司现金等净资产兜底，口径写在返回的 valuationNote 里。
 * 款项是买家付给创始人个人的，不经过公司账户；代扣 20% 个税后进个人账户，
 * equityStruct 持股真增减并留痕。 */
function _fdrCompanyValuation() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel) {
      var names = ['valuationReport', 'valReport', 'groupValuation', 'companyValuation'];
      for (var i = 0; i < names.length; i++) {
        if (typeof GAME.sel[names[i]] === 'function') {
          var r = GAME.sel[names[i]]();
          var v = (typeof r === 'number') ? r : (r && (r.valueYuan || r.totalYuan || r.equityValueYuan || r.valuationYuan));
          if (typeof v === 'number' && v > 0) return { valuationYuan: Math.round(v), note: '按公司估值报告' };
        }
      }
    }
  } catch (e) {}
  var perf = _fdrAnnualProfit();
  if (perf.profitYuan > 0) {
    return { valuationYuan: perf.profitYuan * FDR_PARAMS.equityProfitMultiple, note: '按年净利润 ' + _fdrMoneyTxt(perf.profitYuan) + ' 的 ' + FDR_PARAMS.equityProfitMultiple + ' 倍估（' + perf.source + '）' };
  }
  var cash = Math.max(0, _fdrCompanyCashYuan());
  return { valuationYuan: cash, note: '公司还没利润，按账上现金估' };
}
/* v2.51 重大事项先过董事会：股权变动执行前只读核对、成功后销账。
 * 没立董事会一律放行零变化；治理域未拼入同样放行。
 * v2.65 大事拦截接线：股权变动不论金额都是大事，退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次执行整笔拦下、
 * 零副作用并返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再执行才放行。没退居二线照旧。
 * 与董事会那道门并排：都过才执行，都拦时两条原因都写明。 */
function _fdrFounderGate(amountYuan, opts) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = 'equity';
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: false, boardConsume: false }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + '这件事' + '先放一放，核对完再办。' };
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
      reason: '老板那边还没核对清楚，' + '这件事' + '先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: _kind, amountYuan: _amt,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan,
      totalYuan: g.totalYuan,
      reason: (g.reason || '股权变动须你亲手拍板') +
        '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
  }
  return null;
}
function _fdrMajorGate(amountYuan, opts) {
  var blocks = [];
  try {
    if (typeof governanceMajorGate === 'function') {
      var g = governanceMajorGate('equity', Math.round(amountYuan || 0));
      if (g && !g.allowed) blocks.push({ by: 'board',
        reason: g.reason || '股权变动是重大事项，须先上董事会表决通过才能执行：先提议案，再开董事会表决。' });
    }
  } catch (e) {
    blocks.push({ by: 'board', reason: '董事会那边还没核对清楚，这件事先放一放，核对完再办。' });
  }
  var fg = _fdrFounderGate(amountYuan, opts);
  if (fg) blocks.push({ by: 'founder', reason: fg.reason });
  if (!blocks.length) return null;
  var out = { ok: false, blockedBy: blocks.map(function (b) { return b.by; }),
    majorKind: 'equity', amountYuan: Math.round(amountYuan || 0),
    reason: blocks.map(function (b) { return b.reason; }).join('另外，') };
  if (fg && fg.needFounderConfirm) {
    out.needFounderConfirm = true;
    out.founderMustDecide = true;
  }
  return out;
}
function _fdrConsumeMajor(amountYuan) {
  try {
    if (typeof gvConsumeMajor === 'function') return gvConsumeMajor('equity', Math.round(amountYuan || 0));
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.governance &&
        typeof GAME.mut.governance.consumeMajor === 'function') {
      return GAME.mut.governance.consumeMajor('equity', Math.round(amountYuan || 0));
    }
  } catch (e) {}
  return null;
}
function fdrSellEquity(pct, opts) {
  pct = Math.round((+pct || 0) * 100) / 100;
  if (!(pct > 0)) return { ok: false, reason: '要卖多少个百分点，先写清楚' };
  /* 上市后股份在市场上交易：限售、窗口期、预披露与90日额度都得走减持那条路，
   * 不能再按未上市估值私下卖给早期投资人绕过去。 */
  var _capListed = _fdrCapRead();
  if (_capListed && _capListed.listed && _capListed.listed.listed && _capListed.listed.code)
    return { ok: false, reason: '公司已经挂牌上市，股份要卖只能走减持：限售期满、避开披露窗口期、提前15个交易日预披露，再在90日额度内卖，不能私下转让' };
  var founderPct = _fdrFounderPct();
  if (founderPct - pct < FDR_PARAMS.equityKeepPct) {
    return { ok: false, reason: '卖完只剩 ' + (Math.round((founderPct - pct) * 100) / 100) + '%，低于 51% 就保不住控股了，最多能卖 ' + (Math.round((founderPct - FDR_PARAMS.equityKeepPct) * 100) / 100) + ' 个百分点' };
  }
  var val = _fdrCompanyValuation();
  if (!(val.valuationYuan > 0)) return { ok: false, reason: '公司现在估不出价，股权卖不出去' };
  var grossYuan = Math.round(val.valuationYuan * pct / 100);
  var taxC = Math.round(_fdrC(grossYuan) * FDR_PARAMS.equityTaxRate);
  var netC = _fdrC(grossYuan) - taxC;
  var today = _fdrDay();
  var cap = null;
  try { if (typeof capState === 'function') cap = capState(); } catch (e) {}
  if (!cap || !cap.equityStruct) return { ok: false, reason: '股权登记还没准备好，稍后再试' };
  /* 重大事项（v2.51）：立了董事会，卖股权须先表决通过（议案金额
   * 按成交价）；拦下时持股与个人账户一分不动。 */
  var _sellGate = _fdrMajorGate(grossYuan, opts);
  if (_sellGate) return _sellGate;
  var st = fdrState(true);
  cap.equityStruct.founderPct = Math.round((cap.equityStruct.founderPct - pct) * 100) / 100;
  cap.equityStruct.investorPct = Math.round(((cap.equityStruct.investorPct || 0) + pct) * 100) / 100;
  if (!Array.isArray(cap.equityStruct.history)) cap.equityStruct.history = [];
  cap.equityStruct.history.push({ day: today, kind: '股权转让', note: '创始人转让 ' + pct + '% 股权给早期投资人增持，持股降至 ' + cap.equityStruct.founderPct + '%' });
  _fdrBankAddC(netC);
  _fdrTax(st, today, taxC, 'equity');
  _fdrLedger(st, today, 'equity', netC, '卖出 ' + pct + ' 个百分点股权给早期投资人，公司估值 ' + _fdrMoneyTxt(val.valuationYuan) + '（' + val.note + '），成交 ' + _fdrMoneyTxt(grossYuan) + '，代扣个税 ' + _fdrMoneyTxt(_fdrY(taxC)) + '，持股还剩 ' + cap.equityStruct.founderPct + '%。');
  try { if (typeof histRecord === 'function') histRecord('股权', '创始人卖出 ' + pct + ' 个百分点股权', '公司估值 ' + _fdrMoneyTxt(val.valuationYuan) + '，成交 ' + _fdrMoneyTxt(grossYuan) + '，持股还剩 ' + cap.equityStruct.founderPct + '%', grossYuan); } catch (e) {}
  _fdrConsumeMajor(grossYuan);
  /* 大事确认记录（v2.67/v2.68）：退居二线时亲手确认
   * 放行的留一笔；亲政时办的只在打开亲政留档后才记，
   * 关着时记一笔那头会明说不用留、什么都不动。记录
   * 那头不在场时照旧卖股，不受影响。 */
  var _sellConfirmRec = null;
  try {
    var _recFn = null;
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.founder &&
        typeof GAME.mut.founder.recordMajorConfirm === 'function') {
      _recFn = GAME.mut.founder.recordMajorConfirm;
    } else if (typeof fdr2RecordMajorConfirm === 'function') {
      _recFn = fdr2RecordMajorConfirm;
    }
    if (_recFn) {
      var _rr = _recFn('equity', grossYuan,
        '卖出 ' + pct + ' 个百分点股权给早期投资人，成交 ' +
        _fdrMoneyTxt(grossYuan) + '。');
      if (_rr && _rr.ok) _sellConfirmRec = _rr.record;
    }
  } catch (e) {}
  _fdrEmit();
  return { ok: true, pct: pct, valuationYuan: val.valuationYuan, valuationNote: val.note, grossYuan: grossYuan, taxYuan: _fdrY(taxC), netYuan: _fdrY(netC), founderPct: cap.equityStruct.founderPct, investorPct: cap.equityStruct.investorPct, majorConfirmRecorded: !!_sellConfirmRec, note: '股权卖出 ' + pct + ' 个百分点，到账 ' + _fdrMoneyTxt(_fdrY(netC)) + '，持股还剩 ' + cap.equityStruct.founderPct + '%' };
}

/* ================= 日界推进 fdrTick(day) =================
 * 集成组挂 sim 日界逐日调用；跳天时逐日补齐（最多补 400 天），同日重复
 * 调用不重复扣。每天做：①工资（每月首次推进时调 capPayFounderSalary，
 * 它按月份键防重，公司现金真扣、预扣个税后进个人账户）②资产估值演算
 * ③挂牌出售到期成交 ④关联交易审查到期结算 ⑤个人消费贷按日计息。
 * 每月 1 日另做：⑥月度支出（生活开销 + 房贷月供 + 资产持续支出 + 租金，
 * 个人账户不够记消费贷）与消费贷自动还款（留 ¥5 万底钱，多的先还贷）。 */
function _fdrTickSalary(st, day, summary) {
  var res = null;
  try { if (typeof capPayFounderSalary === 'function') res = capPayFounderSalary({}); } catch (e) {}
  if (res && res.ok) {
    _fdrTax(st, day, res.taxC || 0, 'salary');
    _fdrLedger(st, day, 'salary', res.netC || 0, '工资到账 ' + _fdrMoneyTxt(_fdrY(res.netC || 0)) + '（月薪 ' + _fdrMoneyTxt(_fdrY(res.grossC || 0)) + '，已预扣个税 ' + _fdrMoneyTxt(_fdrY(res.taxC || 0)) + '）。');
    summary.salary = { grossYuan: _fdrY(res.grossC || 0), taxYuan: _fdrY(res.taxC || 0), netYuan: _fdrY(res.netC || 0) };
  }
}
function _fdrTickValuation(st, day) {
  st.assets.forEach(function (a) {
    if (a.status === '已售' || a.status === '租赁中') return;
    var noise = ((_fdrHash(a.id + '@' + day) % 2001) - 1000) / 1000; // -1~1 确定性
    var factor = 1 + (a.driftAnnual || 0) / 365 + noise * (a.volDaily || 0);
    a.valueC = Math.max(0, Math.round(a.valueC * factor));
  });
}
function _fdrTickSales(st, day, summary) {
  st.assets.forEach(function (a) {
    if (a.status === '出售中' && a.sellDueDay != null && day >= a.sellDueDay) {
      var r = _fdrSettleSale(st, day, a, a.sellPriceC || 0, '挂牌出售的');
      summary.sold.push({ assetId: a.id, name: a.name, proceedsYuan: r.proceedsYuan, netYuan: r.netYuan });
    }
  });
}
function _fdrTickRelated(st, day, summary) {
  st.related.forEach(function (rec) {
    if (rec.status !== '审查中' || day < rec.dueDay) return;
    var amountC = _fdrC(rec.amountYuan);
    var taxC = Math.round(amountC * FDR_PARAMS.relatedTaxRate);
    var days = Math.max(0, day - rec.day);
    var lateC = Math.round(taxC * FDR_PARAMS.relatedLateDailyRate * days);
    var totalC = taxC + lateC;
    var pay = _fdrPayPersonal(st, day, totalC, '关联交易补税和滞纳金');
    rec.status = '已处理'; rec.taxYuan = _fdrY(taxC); rec.lateYuan = _fdrY(lateC); rec.settledDay = day;
    st.relatedWarnings.forEach(function (w) { if (w.reviewId === rec.id) w.status = '已处理'; });
    st.reputationHit = (st.reputationHit || 0) + FDR_PARAMS.relatedReputationHit;
    _fdrTax(st, day, taxC, 'related');
    _fdrLedger(st, day, 'tax', -totalC, '关联交易审查落定：挪用 ' + _fdrMoneyTxt(rec.amountYuan) + ' 补缴个税 ' + _fdrMoneyTxt(_fdrY(taxC)) + '、滞纳金 ' + _fdrMoneyTxt(_fdrY(lateC)) + '，从个人账户扣' + (pay.borrowedC ? '（不够的部分记了消费贷）' : '') + '，公司的信用也跟着受了影响。');
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function') {
        GAME.mut.credit.record('纳税', '关联交易补缴', rec.id, { level: '不良', amount: rec.amountYuan, note: '创始人用公司账户购置私人资产，审查后补缴个税与滞纳金' });
      }
    } catch (e) {}
    summary.relatedSettled.push({ id: rec.id, amountYuan: rec.amountYuan, taxYuan: _fdrY(taxC), lateYuan: _fdrY(lateC), status: rec.status });
  });
}
function _fdrTickMonthly(st, day, summary) {
  var key = _fdrMonthKey(day);
  if (st.lastMonthlyKey === key) return;
  st.lastMonthlyKey = key;
  var livingC = _fdrC(FDR_PARAMS.livingMonthlyYuan);
  var upkeepC = 0, rentC = 0, mortgageC = 0;
  st.assets.forEach(function (a) {
    if (a.status === '持有' || a.status === '出售中') upkeepC += a.monthCostC;
    else if (a.status === '租赁中') rentC += a.rentC;
  });
  st.debts.forEach(function (d) {
    if (d.kind === 'mortgage' && d.balanceC > 0) {
      var payC = Math.min(d.monthPayC, d.balanceC + Math.round(d.balanceC * d.rateAnnual / 12));
      var interestC = Math.round(d.balanceC * d.rateAnnual / 12);
      var principalC = Math.max(0, Math.min(d.balanceC, payC - interestC));
      d.balanceC -= principalC;
      mortgageC += payC;
    }
  });
  st.debts = st.debts.filter(function (d) { return d.balanceC > 0; });
  /* 下半场（v2.37 私人生活/团队/传承）月度支出守卫并入：家庭开销、住宅档位
   * 差额、私人团队月薪、信托管理费。founder2 缺席时与 v2.36 完全一致。 */
  var lifeMonthlyC = 0, lifePartsTxt = '';
  try {
    if (typeof fdr2MonthlyC === 'function') {
      var lifeMonthly = fdr2MonthlyC(st);
      if (lifeMonthly && typeof lifeMonthly.totalC === 'number' && lifeMonthly.totalC > 0) {
        lifeMonthlyC = Math.round(lifeMonthly.totalC);
        lifePartsTxt = (Array.isArray(lifeMonthly.parts) ? lifeMonthly.parts : []).map(function (p) {
          return '、' + p.label + ' ' + _fdrMoneyTxt(_fdrY(p.amountC));
        }).join('');
      }
    }
  } catch (e) { lifeMonthlyC = 0; lifePartsTxt = ''; }
  var totalC = livingC + upkeepC + rentC + mortgageC + lifeMonthlyC;
  var pay = _fdrPayPersonal(st, day, totalC, '本月生活开销和月供');
  _fdrLedger(st, day, 'living', -totalC, '本月个人支出：生活开销 ' + _fdrMoneyTxt(_fdrY(livingC)) +
    (mortgageC ? '、房贷月供 ' + _fdrMoneyTxt(_fdrY(mortgageC)) : '') +
    (upkeepC ? '、养资产 ' + _fdrMoneyTxt(_fdrY(upkeepC)) : '') +
    (rentC ? '、租金 ' + _fdrMoneyTxt(_fdrY(rentC)) : '') +
    lifePartsTxt +
    '，都从个人账户出' + (pay.borrowedC ? '（不够的记了消费贷）' : '') + '。');
  summary.monthlyChargedYuan = _fdrY(totalC);
  if (lifeMonthlyC > 0) summary.monthlyLifeYuan = _fdrY(lifeMonthlyC);
  summary.monthlyBorrowedYuan = _fdrY(pay.borrowedC);
  /* 消费贷利息每月记一笔流水（利息本身按日并入本金） */
  st.debts.forEach(function (d) {
    if (d.kind === 'credit' && d.interestUnloggedC > 0) {
      _fdrLedger(st, day, 'interest', 0, '个人消费贷这个月利息 ' + _fdrMoneyTxt(_fdrY(d.interestUnloggedC)) + '，已并入欠款本金。');
      d.interestUnloggedC = 0;
    }
  });
  /* 个人账户宽裕时自动还消费贷，留 ¥5 万底钱 */
  var credit = null;
  st.debts.forEach(function (d) { if (d.kind === 'credit') credit = d; });
  if (credit && credit.balanceC > 0) {
    var spareC = _fdrBankC() - _fdrC(FDR_PARAMS.creditReserveYuan);
    if (spareC > 0) {
      var repayC = Math.min(spareC, credit.balanceC);
      _fdrBankAddC(-repayC);
      credit.balanceC -= repayC;
      _fdrLedger(st, day, 'loan', -repayC, '个人账户宽裕，先还了 ' + _fdrMoneyTxt(_fdrY(repayC)) + ' 个人消费贷' + (credit.balanceC > 0 ? '，还欠 ' + _fdrMoneyTxt(_fdrY(credit.balanceC)) + '。' : '，消费贷还清了。'));
      summary.creditRepaidYuan = _fdrY(repayC);
      st.debts = st.debts.filter(function (d) { return d.balanceC > 0; });
    }
  }
}
function fdrTick(day) {
  day = (typeof day === 'number' && isFinite(day)) ? Math.round(day) : _fdrDay();
  var st = fdrState(true);
  var summary = { ok: true, day: day, salary: null, monthlyChargedYuan: 0, monthlyBorrowedYuan: 0, creditRepaidYuan: 0, sold: [], relatedSettled: [], interestYuan: 0 };
  var from = (st.lastTickDay == null) ? day : st.lastTickDay + 1;
  if (from > day) return summary; // 同日重复 tick / 往回 tick：不重复扣
  if (day - from + 1 > FDR_PARAMS.tickMaxDays) from = day - FDR_PARAMS.tickMaxDays + 1;
  for (var d = from; d <= day; d++) {
    if (d === day) _fdrTickSalary(st, d, summary); // 工资按当前月份发（capPayFounderSalary 自己防重）
    _fdrTickValuation(st, d);
    _fdrTickSales(st, d, summary);
    _fdrTickRelated(st, d, summary);
    st.debts.forEach(function (debt) {
      if (debt.kind === 'credit' && debt.balanceC > 0) {
        var interestC = Math.round(debt.balanceC * debt.rateAnnual / 365);
        debt.balanceC += interestC;
        debt.interestAccruedC += interestC;
        debt.interestUnloggedC += interestC;
        summary.interestYuan += _fdrY(interestC);
      }
    });
    /* 下半场日界守卫推进：身心状态回落、人脉线索月结、信托年度分配（自带防重） */
    try {
      if (typeof fdr2Tick === 'function') {
        var lifeTick = fdr2Tick(d);
        if (lifeTick && lifeTick.lead) { if (!summary.lifeLeads) summary.lifeLeads = []; summary.lifeLeads.push(lifeTick.lead); }
        if (lifeTick && lifeTick.trustDistribution) { if (!summary.trustDistributions) summary.trustDistributions = []; summary.trustDistributions.push(lifeTick.trustDistribution); }
        if (lifeTick && lifeTick.socialEvent) { if (!summary.socialEvents) summary.socialEvents = []; summary.socialEvents.push(lifeTick.socialEvent); }
        if (lifeTick && lifeTick.healthEvent) { if (!summary.healthEvents) summary.healthEvents = []; summary.healthEvents.push(lifeTick.healthEvent); }
        if (lifeTick && lifeTick.familyEvents && lifeTick.familyEvents.length) { if (!summary.familyEvents) summary.familyEvents = []; summary.familyEvents = summary.familyEvents.concat(lifeTick.familyEvents); }
      }
    } catch (e) {}
    if (_fdrDate(d).getDate() === 1) _fdrTickMonthly(st, d, summary);
    st.lastTickDay = d;
  }
  summary.interestYuan = Math.round(summary.interestYuan * 100) / 100;
  _fdrEmit();
  return summary;
}

/* ================= 注册（守卫式，同 capital 的 capInstall） ================= */
function fdrInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.fdrOverview) {
      GAME.sel.fdrOverview = fdrOverview;
      GAME.sel.fdrCatalog = fdrCatalog;
    }
    if (GAME.mut && !GAME.mut.founder) {
      GAME.mut.founder = {
        buy: function (catalogId, opts) { return fdrBuy(catalogId, opts); },
        sell: function (assetId, opts) { return fdrSell(assetId, opts); },
        cancelSell: function (assetId) { return fdrCancelSell(assetId); },
        rent: function (catalogId) { return fdrRent(catalogId); },
        endRent: function (assetId) { return fdrEndRent(assetId); },
        upgrade: function (assetId) { return fdrUpgrade(assetId); },
        bonus: function () { return fdrBonus(); },
        sellEquity: function (pct, opts) { return fdrSellEquity(pct, opts); },
      };
    }
    return true;
  } catch (e) { return false; }
}
fdrInstall();
FDR_READY = true;
