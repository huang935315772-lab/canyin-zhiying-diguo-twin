/* ================= 宏观形势（sandbox/macro-ops.js）v3.27 =================
 * 城里的大气候：经济增速、物价、基准利率、失业率、居民收入、
 * 市面资金、消费信心、楼市景气八个读数，每月公布一轮，跟着
 * 生意周期慢慢走——景气时客人舍得花钱、银行放款松、房东敢
 * 涨租；转冷时反过来。本文件只产出四个传导系数，不直接改
 * 任何一摊账：
 *   ① 贷款成本系数 macroLoanCostFactor()：基准利率高低决定
 *      新贷款利息贵贱（只管新申请，已签合同不回头改）。
 *   ② 餐饮需求系数 macroDemandFactor()：消费信心与居民收入
 *      决定街坊下馆子的劲头（只进既有来客账一处）。
 *   ③ 租金系数 macroRentFactor()：楼市景气决定新签/续签租金
 *      涨跌（只管新签续签，已签租约不回头改）。
 *   ④ 食材成本系数 macroFoodCostFactor()：物价涨幅决定食材
 *      进价涨跌（只进食材成本一处）。
 * 每个系数单一出口、封顶 0.92–1.08；开局八个读数都在平常
 * 水平、四个系数恒为 1，旧档第一次接上也从 1 起步、不跳账。
 * 月频定时结算：只认游戏日历的年月，1×/2×/4× 与快进只改变
 * 日子走多快，不改变公布结果——逐月走与一次跳十二个月，
 * 读数一模一样（macroOpsTick 补齐到期月份，不跳过不重复）。
 * 演算确定性：读数由月份序号与周期位置推导，不掷骰子，
 * 同一存档每次打开都是同一副形势；政策反应在里面——物价
 * 过热基准利率往上走，失业走高利率往下走、资金放宽。
 * 状态挂 GAME.state.cross.macroops327（随全量克隆进存档，
 * 格式仍为 1），懒种子：系数读取与快照只看不落键、没接上
 * 时系数恒 1；日界 macroOpsTick 或第一次打开宏观形势卡时
 * 落锚（锚定当月为平常水平）。文案只写游戏世界里的事
 * （城里景气如何、客人舍不舍得花钱、利息贵贱），日期一律
 * 年月日。
 * 集成（集成组）接线点，每处只乘一截、不要叠第二层封顶：
 *   - 来客：storeops/storeops.js 的 storeOpsTrafficFactor 里、
 *     周边居民那一行旁加
 *       try { if (typeof macroDemandFactor === 'function') {
 *         var _macD = macroDemandFactor();
 *         if (typeof _macD === 'number' && isFinite(_macD) && _macD > 0) f *= _macD;
 *       } } catch (e) {}
 *     不要再去 sim.js 需求基数另乘，同一批客人只算一遍。
 *   - 租金：rent-ops.js 新签/续签报价（rentOpsQuote）算出的
 *     月租乘 macroRentFactor() 一处；已签租约的应付
 *     （rentOpsDueFor）不要乘，合同价不回头改。
 *   - 食材：食材进价/成本率的唯一入口乘 macroFoodCostFactor()
 *     一处，不要在菜品毛利与配送实扣各乘一遍。
 *   - 贷款利率：bank/bank.js 新申请报价的利率乘
 *     macroLoanCostFactor() 一处（或等价换算成 bp 加到报价
 *     上，二选一）；已签合同读合同自己的 rate，不乘。
 *   - 日界调 macroOpsTick(day) 一行（每月初公布新读数、周期
 *     转段时提醒一次；不调也不丢账，打开卡片会补齐，重复
 *     调不重复公布）；读档后调 macroOpsRestore(存档里的
 *     cross.macroops327，旧档传 undefined)。
 *   - 界面：总部页或资本页挂 macroOpsMount(el) 一行，或直接
 *     摆 macroCardHTML()（无按钮，不用绑事件）。 */
var _macroParams = {
  factorFloor: 0.92,       /* 四个传导系数下限，封顶只压 8% */
  factorCap: 1.08,         /* 四个传导系数上限，封顶只抬 8% */
  cycleMonths: 48,         /* 一轮生意周期约四年 */
  historyCap: 36, logCap: 40,
};
/* 平常水平（开局锚点）：八个读数都在这里时四个系数恒为 1。 */
var _macroBase = {
  gdp: 5.0,          /* 经济增速 % */
  cpi: 1.5,          /* 物价涨幅 % */
  baseRate: 3.10,    /* 基准利率 % */
  unemployment: 5.1, /* 失业率 % */
  income: 5.5,       /* 居民收入增速 % */
  money: 8.0,        /* 市面资金增速 % */
  confidence: 100,   /* 消费信心指数 */
  property: 100,     /* 楼市景气指数 */
};
/* 每个读数的合理界：演算与坏档清洗都收回界内。 */
var _macroBounds = {
  gdp: [2.5, 7.5], cpi: [-0.5, 4.5], baseRate: [1.8, 5.0],
  unemployment: [4.2, 6.5], income: [2.5, 8.5], money: [4.0, 13.0],
  confidence: [82, 118], property: [78, 128],
};
var _macroKeys = ['gdp', 'cpi', 'baseRate', 'unemployment', 'income', 'money', 'confidence', 'property'];
var _macroPhaseNames = {
  recovery: '复苏期', expansion: '扩张期', overheating: '过热期',
  tightening: '紧缩期', steady: '平稳期',
};
function _macroNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _macroRound(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _macroBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _macroDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 1; } catch (e) { return 1; }
}
function _macroDateOf(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 4, 4 + (Math.floor(day) - 1));
}
function _macroDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _macroDateOf(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
/* 年月序号：月频公布的唯一时钟，只认游戏日历。 */
function _macroYM(day) {
  var dt = _macroDateOf(Math.max(1, Math.floor(_macroNum(day, 1, 1000000, 1))));
  return dt.getFullYear() * 12 + dt.getMonth();
}
function _macroNextMonthDay(day) {
  var d = Math.max(1, Math.floor(day));
  var dt = _macroDateOf(d);
  var next = new Date(dt.getFullYear(), dt.getMonth() + 1, 1);
  var cur = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  return d + Math.round((next - cur) / 86400000);
}
function _macroEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _macroHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/* 同一月份的确定性小偏差：-1..1，同一存档恒定，不掷骰子。 */
function _macroJitter(seed, month, salt) {
  return ((_macroHash(seed + '|' + month + '|' + salt) % 2001) - 1000) / 1000;
}

/* ---------- 纯演算：读数、周期、系数（不读不写游戏状态） ---------- */
function macroBaselineIndicators() {
  var out = {};
  _macroKeys.forEach(function (k) { out[k] = _macroBase[k]; });
  return out;
}
function _macroCleanIndicators(raw) {
  var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  var out = {};
  _macroKeys.forEach(function (k) {
    var b = _macroBounds[k];
    out[k] = _macroRound(_macroNum(src[k], b[0], b[1], _macroBase[k]), 2);
  });
  return out;
}
/* 生意周期走到哪一段：只看眼下读数，物价与增速双高是过热，
 * 增速掉到低位或信心塌了是紧缩，信心先回来、增速还没跟上
 * 是复苏，增速站上高位是扩张，其余平稳。 */
function macroPhaseOf(ind) {
  var x = _macroCleanIndicators(ind);
  if (x.cpi >= 2.2 && x.gdp >= 5.5) return 'overheating';
  if (x.gdp <= 4.3 || x.confidence < 93 || (x.unemployment >= 5.6 && x.confidence < 96)) return 'tightening';
  if (x.gdp < 5.0 && x.confidence >= 98 && x.unemployment <= 5.2) return 'recovery';
  if (x.gdp >= 5.3) return 'expansion';
  return 'steady';
}
function _macroClampFactor(f) {
  return _macroRound(_macroNum(f, _macroParams.factorFloor, _macroParams.factorCap, 1), 4);
}
/* 四个传导系数：读数在平常水平时恒为 1，各自封顶 0.92–1.08。
 * 贷款只认基准利率，来客认信心与收入，租金认楼市，食材认物价，
 * 一条链只进一个出口，不交叉重复算。 */
function macroCoefficientsOf(ind) {
  var x = _macroCleanIndicators(ind);
  return {
    loan: _macroClampFactor(1 + (x.baseRate - _macroBase.baseRate) * 0.06),
    demand: _macroClampFactor(1 + (x.confidence - _macroBase.confidence) * 0.004 +
      (x.income - _macroBase.income) * 0.012),
    rent: _macroClampFactor(1 + (x.property - _macroBase.property) * 0.0035),
    food: _macroClampFactor(1 + (x.cpi - _macroBase.cpi) * 0.025),
  };
}
/* 公布下一月读数：周期位置定大方向（增速先动，物价与失业
 * 滞后几个月，信心与收入跟上，楼市最慢），上月读数向大方向
 * 靠拢一截；基准利率与市面资金带政策反应——物价过热加息、
 * 收资金，失业走高降息、放资金。month 为锚定后第几个月
 * （从 1 起），seed 为存档锚定年月，同一存档结果恒定。 */
function macroStepMonth(prev, month, seed) {
  var p = _macroCleanIndicators(prev);
  var m = Math.max(1, Math.round(_macroNum(month, 1, 1200, 1)));
  var sd = Math.round(_macroNum(seed, 0, 1000000, 0));
  var th = 2 * Math.PI * m / _macroParams.cycleMonths;
  var target = {
    gdp: _macroBase.gdp + 1.1 * Math.sin(th),
    cpi: _macroBase.cpi + 0.95 * Math.sin(th - 0.9),
    unemployment: _macroBase.unemployment - 0.38 * Math.sin(th - 0.5),
    income: _macroBase.income + 0.95 * Math.sin(th - 0.4),
    confidence: _macroBase.confidence + 7.5 * Math.sin(th - 0.2),
    property: _macroBase.property + 10 * Math.sin(th - 1.1),
  };
  var out = {};
  ['gdp', 'cpi', 'unemployment', 'income', 'confidence', 'property'].forEach(function (k) {
    var pull = k === 'property' ? 0.22 : 0.4;
    var jitter = _macroJitter(sd, m, k) * (k === 'confidence' || k === 'property' ? 0.5 : 0.04);
    out[k] = p[k] + (target[k] - p[k]) * pull + jitter;
  });
  /* 政策反应：看眼下物价与失业定利率与资金，一月最多挪一小步 */
  var rateTarget = _macroBase.baseRate + 0.38 * (out.cpi - _macroBase.cpi) -
    0.30 * (out.unemployment - _macroBase.unemployment);
  out.baseRate = p.baseRate + _macroNum(rateTarget - p.baseRate, -0.12, 0.12, 0);
  var moneyTarget = _macroBase.money + 1.7 * Math.sin(th + 0.6) -
    0.9 * Math.max(0, out.cpi - 2.0) + 0.8 * Math.max(0, out.unemployment - 5.4);
  out.money = p.money + (moneyTarget - p.money) * 0.4 + _macroJitter(sd, m, 'money') * 0.08;
  return _macroCleanIndicators(out);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _macroHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.macroops327 && typeof GAME.state.cross.macroops327 === 'object' && !Array.isArray(GAME.state.cross.macroops327)); } catch (e) { return false; }
}
function _macroBlank(day) {
  var ind = macroBaselineIndicators();
  return { v: 1, anchorDay: day, anchorYM: _macroYM(day), settledMonths: 0,
    indicators: ind, phase: macroPhaseOf(ind),
    history: [{ ym: _macroYM(day), phase: macroPhaseOf(ind), indicators: ind }], log: [] };
}
/* 坏档清洗：原型键、天文数、假读数收回界内，周期段按读数
 * 重算不信存档里写的。只清洗已有状态、不给旧档添新格。 */
function _macroClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _macroDay();
  st.v = 1;
  st.anchorDay = Math.min(today, Math.round(_macroNum(st.anchorDay, 1, 1000000, today)));
  /* 锚定年月只认锚定日：两处对不上是串档/坏档，以锚定日为准，
   * 否则一次打开会补结几十年、读数跳到不相干的年月。 */
  st.anchorYM = _macroYM(st.anchorDay);
  var elapsedMonths = Math.max(0, _macroYM(today) - st.anchorYM);
  var settledRaw = Math.round(_macroNum(st.settledMonths, 0, 1200, 0));
  st.settledMonths = Math.min(settledRaw, elapsedMonths);
  st.indicators = _macroCleanIndicators(st.indicators);
  if (settledRaw > elapsedMonths) {
    /* 已结月份超前于锚定后实际走过的月份：眼下读数是未来
     * 月份的，按实际月份从平常水平逐月重算回来，不跳账。 */
    var ind = macroBaselineIndicators(), hist0 = [{ ym: st.anchorYM,
      phase: macroPhaseOf(ind), indicators: ind }];
    /* v3.33 重算窗封顶：只真走最后 24 个月（绝对月份相位保留，
     * 平滑演算 24 期足够收敛），锚点远古不逐月磨上千期。 */
    for (var mi = Math.max(1, st.settledMonths - 23); mi <= st.settledMonths; mi++) {
      ind = macroStepMonth(ind, mi, st.anchorYM);
      hist0.push({ ym: st.anchorYM + mi, phase: macroPhaseOf(ind), indicators: ind });
    }
    st.indicators = ind;
    st.history = hist0.slice(-_macroParams.historyCap);
  }
  st.phase = macroPhaseOf(st.indicators);
  var hist = [];
  (Array.isArray(st.history) ? st.history : []).slice(-_macroParams.historyCap).forEach(function (h) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) return;
    var ind = _macroCleanIndicators(h.indicators);
    hist.push({ ym: Math.round(_macroNum(h.ym, 2000 * 12, 2100 * 12, st.anchorYM)),
      phase: macroPhaseOf(ind), indicators: ind });
  });
  if (!hist.length) hist = [{ ym: st.anchorYM + st.settledMonths, phase: st.phase, indicators: st.indicators }];
  st.history = hist;
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _macroParams.logCap).map(function (x) {
      return { day: Math.round(_macroNum(x.day, 0, 1000000, 0)), text: String(x.text).slice(0, 320) };
    });
  return st;
}
function _macroPeek() {
  if (!_macroHasState()) return null;
  try { return _macroClean(GAME.state.cross.macroops327); } catch (e) { return null; }
}
function _macroEnsure(day) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_macroHasState()) GAME.state.cross.macroops327 = _macroBlank(day);
  return _macroClean(GAME.state.cross.macroops327);
}
/* 读档后以存档为准：传存档里的 macroops327，旧档传 undefined 删掉残留。 */
function macroOpsRestore(saved) {
  if (arguments.length === 0) return _macroPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.macroops327 = _macroClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.macroops327;
  }
  return _macroPeek();
}
function _macroLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _macroParams.logCap) st.log.length = _macroParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('行无疆总部', '宏观形势', text, '经营'); } catch (e) {}
}
var _macroPhaseLines = {
  recovery: '城里生意缓过来了：街坊信心先回来，舍得下馆子的人一天比一天多，银行放款也松了些。',
  expansion: '城里生意正旺：街坊收入涨、信心足，下馆子舍得花钱；房东与银行也都敢开价。',
  overheating: '城里生意热过头了：物价涨得快，基准利率往上走，新贷款利息贵、食材进价也跟着涨。',
  tightening: '城里生意转冷了：街坊捂紧钱包、下馆子挑便宜的，银行放款谨慎，房东涨租也涨不动。',
  steady: '城里生意不冷不热：客人、利息、租金、食材价都跟平常差不多。',
};
/* 月频公布：补齐从锚定月到眼下月份之间到期的每一轮，逐月
 * 走与一次跳很多月结果一致；重复调不重复公布。第一次调用
 * 落锚（当月为平常水平、系数恒 1），之后每月初公布新读数，
 * 周期转段时提醒一次。
 * v3.33 补跑封顶：目标日封顶 36500（与存档/时钟同界），一次
 * 至多真补 24 个月——锚点写到远古/日子写成天文数时，超窗
 * 部分算术跳期、已结月份对齐到窗起点再逐月走。逐月演算是
 * 向目标靠拢的平滑过程，24 期足够收敛；跳期保留绝对月份，
 * 确定性偏差的相位与逐月补齐一致。正常快进（≤24 月）逐位
 * 不变。 */
function macroOpsTick(day) {
  var out = { settled: 0, phaseChanged: false, phase: 'steady' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return out;
  var today = (day == null) ? Math.min(36500, Math.max(1, _macroDay()))
    : Math.max(1, Math.round(_macroNum(day, 1, 36500, Math.min(36500, Math.max(1, _macroDay())))));
  var st = _macroEnsure(today);
  if (!st) return out;
  var target = Math.max(0, _macroYM(today) - st.anchorYM);
  if (target - st.settledMonths > 24) st.settledMonths = target - 24;
  while (st.settledMonths < target) {
    var prevPhase = st.phase;
    st.settledMonths++;
    st.indicators = macroStepMonth(st.indicators, st.settledMonths, st.anchorYM);
    st.phase = macroPhaseOf(st.indicators);
    st.history.push({ ym: st.anchorYM + st.settledMonths, phase: st.phase, indicators: st.indicators });
    if (st.history.length > _macroParams.historyCap) st.history.splice(0, st.history.length - _macroParams.historyCap);
    out.settled++;
    if (st.phase !== prevPhase) {
      out.phaseChanged = true;
      _macroLog(st, today, '宏观形势进入' + _macroPhaseNames[st.phase] + '。' + _macroPhaseLines[st.phase]);
    }
  }
  out.phase = st.phase;
  return out;
}

/* ---------- 系数出口与快照（只看不落键） ---------- */
function macroCoefficients() {
  var st = _macroPeek();
  return st ? macroCoefficientsOf(st.indicators) : { loan: 1, demand: 1, rent: 1, food: 1 };
}
function macroLoanCostFactor() { return macroCoefficients().loan; }
function macroDemandFactor() { return macroCoefficients().demand; }
function macroRentFactor() { return macroCoefficients().rent; }
function macroFoodCostFactor() { return macroCoefficients().food; }
/* 状态快照：没接上时报平常水平（engaged 为假、系数恒 1），
 * 不落键；接上后报眼下读数、较上月变化与四个系数。 */
function macroSnapshot() {
  var today = _macroDay();
  var st = _macroPeek();
  var ind = st ? st.indicators : macroBaselineIndicators();
  var prev = (st && st.history.length >= 2) ? st.history[st.history.length - 2].indicators : null;
  var deltas = {};
  _macroKeys.forEach(function (k) { deltas[k] = prev ? _macroRound(ind[k] - prev[k], 2) : 0; });
  var phase = st ? st.phase : macroPhaseOf(ind);
  return {
    engaged: !!st, today: today, dateTxt: _macroDate(today),
    anchorDay: st ? st.anchorDay : null,
    settledMonths: st ? st.settledMonths : 0,
    phase: phase, phaseName: _macroPhaseNames[phase], phaseLine: _macroPhaseLines[phase],
    indicators: ind, deltas: deltas,
    coefficients: st ? macroCoefficientsOf(ind) : { loan: 1, demand: 1, rent: 1, food: 1 },
    nextPublishTxt: _macroDate(_macroNextMonthDay(today)),
    history: st ? st.history.slice(-12) : [],
    log: st ? st.log.slice(0, 6) : [],
  };
}
function macroOpsView() { return macroSnapshot(); }
function macroOpsKpis() {
  var v = macroSnapshot();
  var x = v.indicators;
  return [
    ['城里生意', v.phaseName, v.phaseLine],
    ['经济增速', x.gdp.toFixed(1) + '%', '物价涨幅 ' + x.cpi.toFixed(1) + '% · 失业率 ' + x.unemployment.toFixed(1) + '%'],
    ['基准利率', x.baseRate.toFixed(2) + '%', '新贷款利息' + _macroFactorWords(v.coefficients.loan, '贵', '便宜')],
    ['消费信心', String(Math.round(x.confidence)), '街坊下馆子' + _macroFactorWords(v.coefficients.demand, '更舍得花钱', '更挑便宜的')],
  ];
}
function macroOpsEffect() {
  var v = macroSnapshot();
  return { engaged: v.engaged, phase: v.phase, phaseName: v.phaseName,
    indicators: v.indicators, coefficients: v.coefficients };
}
/* 系数翻成人话：约多/少几个百分点，贴着 1 就说跟平常差不多。 */
function _macroFactorWords(f, upWord, downWord) {
  var pct = Math.round((f - 1) * 1000) / 10;
  if (Math.abs(pct) < 0.5) return '跟平常差不多';
  return '约' + (pct > 0 ? upWord : downWord) + ' ' + Math.abs(pct) + '%';
}

/* 宏观形势卡：八个读数、城里走到哪一段、对餐饮四摊事的
 * 影响摆在眼前。打开时先补齐到期公布（第一次打开落锚，
 * 当月系数恒 1）。无按钮，不用绑事件。 */
function macroCardHTML() {
  macroOpsTick();
  var v = macroSnapshot();
  var x = v.indicators, c = v.coefficients;
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var deltaTxt = function (k, unit) {
    var d = v.deltas[k];
    if (!v.settledMonths || Math.abs(d) < 0.05) return '与上月持平';
    return '较上月' + (d > 0 ? '升' : '降') + ' ' + Math.abs(d).toFixed(1) + unit;
  };
  var rows = [
    ['经济增速', x.gdp.toFixed(1) + '%', deltaTxt('gdp', ' 个百分点')],
    ['物价涨幅', x.cpi.toFixed(1) + '%', deltaTxt('cpi', ' 个百分点')],
    ['基准利率', x.baseRate.toFixed(2) + '%', deltaTxt('baseRate', ' 个百分点')],
    ['失业率', x.unemployment.toFixed(1) + '%', deltaTxt('unemployment', ' 个百分点')],
    ['居民收入增速', x.income.toFixed(1) + '%', deltaTxt('income', ' 个百分点')],
    ['市面资金增速', x.money.toFixed(1) + '%', deltaTxt('money', ' 个百分点')],
    ['消费信心指数', String(Math.round(x.confidence)), deltaTxt('confidence', ' 点')],
    ['楼市景气指数', String(Math.round(x.property)), deltaTxt('property', ' 点')],
  ].map(function (r) {
    return '<div style="display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">' +
      '<span style="font-size:12px;font-weight:700">' + r[0] + '</span>' +
      '<span style="font-size:12px;font-weight:800">' + r[1] +
      ' <small style="color:var(--mut);font-weight:700">' + r[2] + '</small></span></div>';
  }).join('');
  var impact = [
    '来客：街坊下馆子' + (Math.abs(c.demand - 1) < 0.005 ? '跟平常差不多' :
      (c.demand > 1 ? '更舍得花钱' : '更挑便宜的') + '，来客' +
      _macroFactorWords(c.demand, '多', '少')) + '。',
    '新贷款：利息' + _macroFactorWords(c.loan, '贵', '便宜') + '，已签的合同不回头改。',
    '新签续签租金：' + _macroFactorWords(c.rent, '涨', '跌') + '，已签的租约不回头改。',
    '食材进价：' + _macroFactorWords(c.food, '涨', '跌') + '，菜单价改不改老板自己定。',
  ].map(function (t) {
    return '<div style="font-size:11.5px;font-weight:700;line-height:1.7">· ' + _macroEsc(t) + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="macroCard" style="margin-bottom:12px"><h4>宏观形势</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('城里生意', v.phaseName, v.phaseLine) +
    kpi('经济增速', x.gdp.toFixed(1) + '%', '物价涨幅 ' + x.cpi.toFixed(1) + '% · 失业率 ' + x.unemployment.toFixed(1) + '%') +
    kpi('基准利率', x.baseRate.toFixed(2) + '%', '新贷款利息' + _macroFactorWords(c.loan, '贵', '便宜')) +
    kpi('消费信心', String(Math.round(x.confidence)), '下次公布 ' + v.nextPublishTxt) +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">城里的大气候每月公布一轮：景气时街坊舍得下馆子、银行放款松、房东敢涨租；转冷时反过来。读数只慢慢挪，不会一夜变天，老板提前看一眼，心里有数再定开店与借钱的节奏。</div>' +
    rows +
    '<div style="margin-top:8px"><div style="font-size:12px;font-weight:800">对咱们餐饮的影响</div>' + impact + '</div>' +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (l) { return _macroEsc(_macroDate(l.day) + ' · ' + l.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
/* 总部页/资本页挂载：把宏观形势卡摆到眼前（无按钮）。 */
function macroOpsMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="macroBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#macroBox');
  if (box) box.innerHTML = macroCardHTML();
}
