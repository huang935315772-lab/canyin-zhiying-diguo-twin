/* ================= 董事会 · 监事会（sandbox/governance.js）v2.50 =================
 * 公司大了，拍板不能只靠一个人。两件事，全部玩家亲手开启、真扣真账，
 * 默认开局零变化（没立董事会之前，重大事项不拦、融资估值不受影响）：
 *  1) 董事会：创始人 / 投资人代表 / 员工代表先就座，独立董事从候选人里
 *     任命、年薪按月摊扣；一届三年，到期改选。每季度开一次会（真扣
 *     会议费），议案在会上表决——每席按自己的立场看账面说话：投资人
 *     看钱够不够花，独立董事看风险与欠账，员工代表看会不会伤到门店
 *     与工资，创始人是提议人。确定性演算，不掷骰子。
 *     重大事项（大额投资 / 收购 / 分红 / 股权变动）在董事会立起来之后
 *     须先表决通过才可执行：集成方执行前调 governanceMajorGate(kind,
 *     amount) 只读核对、执行时调 gvConsumeMajor(kind, amount) 销掉
 *     这份通过记录（一事一议，用过作废，90 天内有效）。没立董事会时
 *     gate 一律放行，开局与旧玩法零变化。大事金额线（现行
 *     ¥500,000）立了董事会后可提议调整（¥100,000–¥2,000,000），
 *     同样上会表决、通过当场生效并留档，没立董事会改不了。
 *     改线生效后另记一笔复盘账（majorLineReview）：退居二线时
 *     大事拦到创始人面前的次数、亲手确认放行的次数、各类别
 *     分布，只记次数与金额档（两条线之下 / 两条线之间 / 两条
 *     线之上 / 不论金额），不改变拦不拦；没改过线不落这笔账，
 *     评估只读现算（governanceMajorLineReview），数据不够标
 *     暂无不编数。多次改线时，先前每一次的复盘账收进历次
 *     账（majorLineReviewPast，连同眼下这笔至多留最近 20
 *     次），日子、旧线、新线、票数与当时的拦下 / 放行 /
 *     日常事都留着可回看；没通过的改线不添历次。历次
 *     复盘（含最近一次）可下载表格 / 文字两份文件带走
 *     留底，也可摆出来整段复制，只读不扣钱不改档；历
 *     次账接近记满时董事会卡明说还剩几次、更早的会被
 *     顶掉。
 *  2) 监事会：设立真扣、每月运营费真扣；定期翻财务与关联往来的账，
 *     查出问题立整改、整改真扣、报告留档。监事会看的是董事会与股东
 *     层面的账（关联往来、欠费、借债压现金）；门店日常查账与舞弊
 *     调查仍归审计风控中心，两边不重复立项、不重复收费——本文件只
 *     只读引用欠费等现成账目，绝不改审计/内控的状态。
 * 表决结果进决策历史：typeof 守卫调用 history 的 histRecord(kind, title,
 * detail, amountYuan)（收购/分红/股权/投资四类），同时在本域 decisions
 * 里留一份，接口不在场也不丢记录。
 * 治理好坏对融资与估值的影响只经单一出口 governanceFinanceEffect()
 * 读（rateBp 封顶 -30~+20、valuationMult 封顶 0.99~1.03），本文件
 * 绝不直接改银行报价或估值数字。
 * 状态挂 GAME.state.governance，玩家第一次动手才落键；只读与渲染不
 * 落键；旧档没有这个键照常读（governanceRestore 自愈残缺字段）。
 * 日界推进走 governanceV250Tick(day)：独董月薪与监事会运营费按月
 * 摊扣、到期提醒；幂等、跨天补齐；没落键时直接返回、零变化。
 * 界面文案只写游戏世界里的事（开会、表决、查账、整改），不写系统
 * 怎么算。
 * 加载位置建议：store.js / capital 之后（持股只读 GAME.state.capital
 * .equityStruct，读不到如实标暂无、投资人席位空着）；history 在场时
 * 表决自动进决策历史，缺席只存本域。全部 typeof 守卫。
 */

/* ---- 钱与节奏（集中放置，便于日后调） ---- */
var GV_PARAMS = {
  boardSetupCost: 60000,      /* 立董事会：章程、登记、第一次筹备会 */
  boardTermDays: 1095,        /* 一届三年 */
  reelectCost: 20000,         /* 到期改选开一次股东会 */
  meetingCost: 30000,         /* 开一次董事会（与五年规划修编会同数） */
  meetingEveryDays: 90,       /* 每季度开一次 */
  majorInvestYuan: 500000,    /* 投资满这个数算重大事项（与审批链董事会级同线） */
  approvalValidDays: 90,      /* 表决通过后多久内可执行 */
  maxIndependent: 3,          /* 独立董事最多三席 */
  supSetupCost: 80000,        /* 立监事会：章程、登记、三位监事到岗 */
  supMonthlyCost: 12000,      /* 监事会每月运营费（监事津贴与查账人手） */
  supCheckCost: 25000,        /* 监事会翻一次账 */
  supCheckEveryDays: 90,      /* 每季度查一次 */
  payEveryDays: 30            /* 独董年薪、监事运营费按月摊扣 */
};
/* v2.69 重大事项金额线单一事实源，v2.70 起可由董事会
 * 决议调整：没改过线时读上面 GV_PARAMS.majorInvestYuan
 * 的现行线（¥500,000，开局零变化）；董事会表决通过改
 * 线后，新线存进本域状态 majorLineYuan，董事会判定、
 * 界面文案与创始人大事清单/判定/自检都读这一支，各处
 * 自动跟新线。改线只许在 ¥100,000–¥2,000,000 之间提
 * 议（下限防日常投入件件等开会、上限防大事绕过董事
 * 会），区间外与写坏的数一律不认、回退现行线，不崩、
 * 不误判。 */
var GV_MAJOR_LINE_FALLBACK_YUAN = 500000;
var GV_MAJOR_LINE_MIN_YUAN = 100000;
var GV_MAJOR_LINE_MAX_YUAN = 2000000;
/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _gvDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _gvMajorLineValid(v) {
  return (typeof v === 'number' && isFinite(v) && Math.round(v) === v &&
    v >= GV_MAJOR_LINE_MIN_YUAN && v <= GV_MAJOR_LINE_MAX_YUAN) ? v : null;
}
function governanceMajorLineYuan() {
  var g = _gvPeek();
  var saved = g ? _gvMajorLineValid(g.majorLineYuan) : null;
  if (saved != null) return saved;
  var v = GV_PARAMS.majorInvestYuan;
  return (typeof v === 'number' && isFinite(v) && v > 0)
    ? Math.round(v) : GV_MAJOR_LINE_FALLBACK_YUAN;
}
/* 独立董事候选人：年薪按月摊扣（年薪须能被 12 整除，月薪不带零头） */
var GV_CANDIDATES = [
  { id: 'chen', name: '陈守正', from: '做了二十年审计，账目上的事瞒不过他', annualYuan: 180000 },
  { id: 'zhou', name: '周明澜', from: '律所合伙人，合同与股权的事最拿手', annualYuan: 240000 },
  { id: 'wu', name: '吴嘉树', from: '连锁餐饮老将，开过两百多家店', annualYuan: 156000 }
];
/* 议案种类：major 的种类无论金额都要上会；投资看金额线 */
var GV_KINDS = {
  invest:   { label: '大额投资', hist: '投资', alwaysMajor: false },
  contingent: { label: '或有承诺', hist: '承诺', alwaysMajor: false },
  acquire:  { label: '收购',     hist: '收购', alwaysMajor: true },
  dividend: { label: '分红',     hist: '分红', alwaysMajor: true },
  equity:   { label: '股权变动', hist: '股权', alwaysMajor: true },
  majorline: { label: '调整大事金额线', hist: '组织', alwaysMajor: true },
  other:    { label: '其他事项', hist: '其他', alwaysMajor: false }
};
var GV_SEAT_LABEL = { founder: '创始人', investor: '投资人代表', independent: '独立董事', employee: '员工代表' };

function _gvState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _gvDay() { var st = _gvState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _gvNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _gvClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _gvMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _gvEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _gvPeek() {
  var st = _gvState();
  return (st && st.governance && typeof st.governance === 'object' && !Array.isArray(st.governance)) ? st.governance : null;
}
function _gvToday() { var g = _gvPeek(); return Math.max(_gvDay(), (g && _gvNum(g.lastDay) != null) ? g.lastDay : 0); }
function _gvFresh() {
  return { board: null, supervisory: null, proposals: [], meetings: [], decisions: [],
    arrears: 0, lastDay: _gvDay(), seq: 0, log: [] };
}
function _gvEnsure() {
  var st = _gvState();
  if (!st) return null;
  if (!st.governance || typeof st.governance !== 'object' || Array.isArray(st.governance)) st.governance = _gvFresh();
  var g = st.governance;
  if (!Array.isArray(g.proposals)) g.proposals = [];
  if (!Array.isArray(g.meetings)) g.meetings = [];
  if (!Array.isArray(g.decisions)) g.decisions = [];
  if (_gvNum(g.arrears) == null || g.arrears < 0) g.arrears = 0;
  if (_gvNum(g.lastDay) == null) g.lastDay = _gvDay();
  if (_gvNum(g.seq) == null) g.seq = 0;
  /* 序号接续（v2.77）：seq 落后于已有议案/整改单号时抬
   * 到最大后缀，新单号不与旧的撞号（读档恢复同口径）。 */
  var maxSeq = 0;
  var scanSeq = function (id) {
    var m = /^gv[pf]-(\d+)$/.exec(String(id || ''));
    if (m) maxSeq = Math.max(maxSeq, +m[1]);
  };
  g.proposals.forEach(function (p) { scanSeq(p && p.id); });
  if (g.supervisory && Array.isArray(g.supervisory.findings)) {
    g.supervisory.findings.forEach(function (f) { scanSeq(f && f.id); });
  }
  if (g.seq < maxSeq) g.seq = maxSeq;
  if (!Array.isArray(g.log)) g.log = [];
  return g;
}
function _gvLog(g, text) {
  g.log.push({ day: _gvToday(), text: text });
  if (g.log.length > 60) g.log.splice(0, g.log.length - 60);
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') SIM.say('CEO 办公室', '董事会', text, '经营'); } catch (e) {}
}
function _gvCash() { var st = _gvState(); return st && st.money ? _gvNum(st.money.cash) : null; }
function _gvSpend(amount, why, bizId) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'governance', id: bizId || '' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _gvBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
/* 持股只读：capital 域 equityStruct（创始人/投资人/员工平台），读不到全为 null */
function _gvEquity() {
  var st = _gvState();
  var eq = (st && st.capital && st.capital.equityStruct && typeof st.capital.equityStruct === 'object')
    ? st.capital.equityStruct : null;
  if (!eq) return { founderPct: null, investorPct: null, platformPct: null };
  return { founderPct: _gvNum(eq.founderPct), investorPct: _gvNum(eq.investorPct), platformPct: _gvNum(eq.platformPct) };
}
function _gvCandidate(id) {
  for (var i = 0; i < GV_CANDIDATES.length; i++) if (GV_CANDIDATES[i].id === id) return GV_CANDIDATES[i];
  return null;
}
function _gvBoard() { var g = _gvPeek(); return (g && g.board && typeof g.board === 'object') ? g.board : null; }
function _gvSup() { var g = _gvPeek(); return (g && g.supervisory && typeof g.supervisory === 'object') ? g.supervisory : null; }
function _gvSeats() { var b = _gvBoard(); return (b && Array.isArray(b.seats)) ? b.seats : []; }
function _gvOpenFindings() {
  var s = _gvSup();
  return (s && Array.isArray(s.findings)) ? s.findings.filter(function (f) { return f && f.status === 'open'; }) : [];
}
function gvIsMajor(kind, amount) {
  var def = GV_KINDS[kind];
  if (!def) return false;
  if (def.alwaysMajor) return true;
  return (kind === 'invest' || kind === 'contingent') &&
    (_gvNum(amount) || 0) >= governanceMajorLineYuan();
}

/* ================= 1) 董事会构成 ================= */
/* 立董事会：创始人、员工代表就座；投资人持股读得到且大于 0，投资人
 * 代表就座，读不到席位先空着（如实标暂无，不编持股）。真扣筹备费。 */
function gvEstablishBoard() {
  if (_gvBoard()) return { ok: false, reason: '董事会已经立起来了。' };
  var cost = GV_PARAMS.boardSetupCost;
  var cash = _gvCash();
  if (cash == null || cash < cost) {
    return { ok: false, reason: '账上现金不够：立董事会要 ' + _gvMoney(cost) + '，账上只有 ' + _gvMoney(cash) + '。' };
  }
  if (!_gvSpend(cost, '立董事会：章程、登记与筹备会', 'board-setup')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var g = _gvEnsure();
  var day = _gvToday();
  var eq = _gvEquity();
  var seats = [
    { id: 'founder', type: 'founder', name: '创始人（你）', sinceDay: day },
    { id: 'investor', type: 'investor', name: '早期投资人代表', sinceDay: day,
      vacant: !(eq.investorPct != null && eq.investorPct > 0) },
    { id: 'employee', type: 'employee', name: '员工代表', sinceDay: day }
  ];
  g.board = { establishedDay: day, termStartDay: day, termEndDay: day + GV_PARAMS.boardTermDays,
    seats: seats, nextMeetingDay: day + GV_PARAMS.meetingEveryDays, lastMeetingDay: null, meetingsHeld: 0 };
  _gvLog(g, '董事会立起来了：创始人、员工代表就座' +
    (seats[1].vacant ? '，投资人代表席位先空着' : '，投资人代表也到了') +
    '。往后大额投资、或有承诺、收购、分红、股权变动都要先上会表决。');
  _gvBump();
  return { ok: true, cost: cost, termEndDay: g.board.termEndDay, nextMeetingDay: g.board.nextMeetingDay };
}
/* 任命独立董事：首月薪水当场真扣，之后每月摊扣；一人一席，最多三席。 */
function gvAppointIndependent(candidateId) {
  var b = _gvBoard();
  if (!b) return { ok: false, reason: '先立董事会，才有独立董事的席位。' };
  var cand = _gvCandidate(candidateId);
  if (!cand) return { ok: false, reason: '候选人名单里没有这位。' };
  var seats = _gvSeats();
  if (seats.some(function (s) { return s && s.type === 'independent' && s.candidateId === cand.id; })) {
    return { ok: false, reason: cand.name + '已经在董事会里了。' };
  }
  var indCount = seats.filter(function (s) { return s && s.type === 'independent'; }).length;
  if (indCount >= GV_PARAMS.maxIndependent) return { ok: false, reason: '独立董事三席已经坐满了。' };
  var monthly = Math.round(cand.annualYuan / 12);
  var cash = _gvCash();
  if (cash == null || cash < monthly) {
    return { ok: false, reason: '账上现金不够：请' + cand.name + '来，首月薪水就要 ' + _gvMoney(monthly) + '，账上只有 ' + _gvMoney(cash) + '。' };
  }
  if (!_gvSpend(monthly, '独立董事' + cand.name + '首月薪水', 'independent-' + cand.id)) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var g = _gvEnsure();
  var day = _gvToday();
  var seat = { id: 'ind-' + cand.id, type: 'independent', candidateId: cand.id, name: cand.name,
    annualYuan: cand.annualYuan, monthlyYuan: monthly, sinceDay: day, nextPayDay: day + GV_PARAMS.payEveryDays };
  g.board.seats.push(seat);
  _gvLog(g, cand.name + '出任独立董事，年薪 ' + _gvMoney(cand.annualYuan) + ' 按月发，首月 ' + _gvMoney(monthly) + ' 已付。');
  _gvBump();
  return { ok: true, seatId: seat.id, name: cand.name, monthlyYuan: monthly, nextPayDay: seat.nextPayDay };
}
/* 请独立董事离席：补一个月薪水作交接，席位空出来。 */
function gvRemoveIndependent(seatId) {
  var b = _gvBoard();
  if (!b) return { ok: false, reason: '还没有董事会。' };
  var seat = _gvSeats().filter(function (s) { return s && s.id === seatId && s.type === 'independent'; })[0] || null;
  if (!seat) return { ok: false, reason: '没有这位独立董事。' };
  var cost = seat.monthlyYuan || Math.round((seat.annualYuan || 0) / 12);
  var cash = _gvCash();
  if (cash == null || cash < cost) {
    return { ok: false, reason: '账上现金不够：请' + seat.name + '离席要补一个月薪水 ' + _gvMoney(cost) + '，账上只有 ' + _gvMoney(cash) + '。' };
  }
  if (!_gvSpend(cost, '独立董事' + seat.name + '离席交接', 'independent-out-' + seat.candidateId)) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var g = _gvEnsure();
  g.board.seats = g.board.seats.filter(function (s) { return s && s.id !== seatId; });
  _gvLog(g, seat.name + '离开了董事会，补了一个月薪水作交接。');
  _gvBump();
  return { ok: true, seatId: seatId, cost: cost };
}
/* 任期满了改选：开一次股东会真扣，在任的人续一届。没到期不能提前改。 */
function gvReelectBoard() {
  var b = _gvBoard();
  if (!b) return { ok: false, reason: '还没有董事会。' };
  var day = _gvToday();
  if (day < b.termEndDay) {
    return { ok: false, reason: '这一届董事会还没到期（还剩 ' + (b.termEndDay - day) + ' 天），到期再改选。' };
  }
  var cost = GV_PARAMS.reelectCost;
  var cash = _gvCash();
  if (cash == null || cash < cost) {
    return { ok: false, reason: '账上现金不够：改选开股东会要 ' + _gvMoney(cost) + '，账上只有 ' + _gvMoney(cash) + '。' };
  }
  if (!_gvSpend(cost, '董事会到期改选股东会', 'board-reelect')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var g = _gvEnsure();
  g.board.termStartDay = day;
  g.board.termEndDay = day + GV_PARAMS.boardTermDays;
  /* 改选时再看一次持股：投资人席位该坐人就坐人 */
  var eq = _gvEquity();
  g.board.seats.forEach(function (s) {
    if (s && s.type === 'investor') s.vacant = !(eq.investorPct != null && eq.investorPct > 0);
  });
  _gvLog(g, '董事会改选完成，在任董事续一届，任期到' + _gvDateTxt(g.board.termEndDay) + '。');
  _gvBump();
  return { ok: true, cost: cost, termEndDay: g.board.termEndDay };
}

/* ================= 2) 议案与表决 ================= */
function gvPropose(kind, title, amount) {
  var b = _gvBoard();
  if (!b) return { ok: false, reason: '先立董事会，议案才有地方上会。' };
  if (!GV_KINDS[kind]) return { ok: false, reason: '议案种类不对：大额投资、或有承诺、收购、分红、股权变动或其他事项。' };
  if (kind === 'majorline') return { ok: false, reason: '调整大事金额线单独提议：说清想把线调到多少，董事会表决通过才算数。' };
  title = String(title == null ? '' : title).trim();
  if (!title) return { ok: false, reason: '议案得有个说法，写清要办什么事。' };
  amount = Math.round(_gvNum(amount) || 0);
  if (amount < 0) return { ok: false, reason: '议案金额不能是负数。' };
  var g = _gvEnsure();
  g.seq += 1;
  var p = { id: 'gvp-' + g.seq, kind: kind, title: title, amount: amount,
    submittedKind: kind, submittedAmount: amount,
    major: gvIsMajor(kind, amount), status: 'pending', proposedDay: _gvToday(),
    decidedDay: null, votes: [], approve: 0, oppose: 0, validUntilDay: null, consumedDay: null };
  g.proposals.push(p);
  _gvLog(g, '议案上了桌：「' + title + '」（' + GV_KINDS[kind].label +
    (amount ? '，' + _gvMoney(amount) : '') + '），等下次董事会表决。');
  _gvBump();
  return { ok: true, proposal: p };
}
/* 提议调整大事金额线：没立董事会不可改；新线只许在
 * ¥100,000–¥2,000,000 之间、须是整元、不能与现行线
 * 相同，桌上已有一项待表决的改线议案时先等它表决。
 * 不合规矩一律拒绝、零副作用（不落键、不扣钱、线不
 * 动）。提议本身不改线——开董事会表决通过才生效，
 * 没通过线照旧。 */
function gvProposeMajorLine(newLineYuan) {
  if (!_gvBoard()) {
    return { ok: false, reason: '还没有董事会，大事金额线改不了：先立董事会，线调到多少由董事会表决说了算，眼下仍是满 ' +
      _gvMoney(governanceMajorLineYuan()) + ' 算大事。' };
  }
  var valid = _gvMajorLineValid(newLineYuan);
  if (valid == null) {
    return { ok: false, reason: '这条线调不到这个数：大事金额线只许在 ' + _gvMoney(GV_MAJOR_LINE_MIN_YUAN) +
      ' 到 ' + _gvMoney(GV_MAJOR_LINE_MAX_YUAN) + ' 之间、填整元。线太低日常投入件件等开会，线太高大事就绕过董事会了。' };
  }
  var oldLine = governanceMajorLineYuan();
  if (valid === oldLine) {
    return { ok: false, reason: '大事金额线本来就是满 ' + _gvMoney(oldLine) + ' 算大事，不用再提议。' };
  }
  var g0 = _gvPeek();
  var pending = (g0 && Array.isArray(g0.proposals) ? g0.proposals : []).filter(function (p) {
    return p && p.kind === 'majorline' && p.status === 'pending';
  })[0] || null;
  if (pending) {
    return { ok: false, reason: '桌上已经有一项「' + pending.title + '」等着表决，先开会把它定下来，再提新的。' };
  }
  var g = _gvEnsure();
  g.seq += 1;
  var p = { id: 'gvp-' + g.seq, kind: 'majorline', submittedKind: 'majorline',
    submittedAmount: valid,
    title: '把大事金额线从 ' + _gvMoney(oldLine) + ' 调到 ' + _gvMoney(valid),
    amount: valid, oldLineYuan: oldLine, newLineYuan: valid,
    major: true, status: 'pending', proposedDay: _gvToday(),
    decidedDay: null, votes: [], approve: 0, oppose: 0, validUntilDay: null, consumedDay: null };
  g.proposals.push(p);
  _gvLog(g, '议案上了桌：「' + p.title + '」，等下次董事会表决；表决通过前，仍是满 ' +
    _gvMoney(oldLine) + ' 算大事。');
  _gvBump();
  return { ok: true, proposal: p, oldLineYuan: oldLine, newLineYuan: valid };
}
/* 每席立场（确定性，看账面说话）：
 * 创始人是提议人，赞成；投资人看这笔钱占现金多少、分红是否伤筋动骨；
 * 独立董事更严，还看有没有欠费与未整改的问题；员工代表怕现金被抽干
 * 伤门店与工资，分红最谨慎。理由写进表决记录，玩家看得懂。 */
function _gvVote(seat, p, ctx) {
  var amount = p.amount || 0;
  var cash = ctx.cash;
  var ratio = (cash != null && cash > 0) ? amount / cash : (amount > 0 ? 99 : 0);
  var pctTxt = cash != null && cash > 0 ? '约占账上现金的 ' + Math.round(ratio * 100) + '%' : '账上现金暂无';
  if (seat.type === 'founder') return { vote: 'approve', why: '提议人，赞成推进。' };
  if (p.kind === 'majorline') {
    /* 改线看的是新线高低，不是花多少钱：线抬太高大事绕过
     * 董事会，投资人与独立董事不答应（公司大了、账上钱
     * 多了，投资人能接受的线跟着抬；独立董事只认一步步
     * 抬、一回至多抬到现行线两倍，¥1,000,000 以内不拦）；
     * 线压太低日常投入件件等开会，员工代表不答应；账还
     * 没理清时独立董事先不松口。 */
    var newLine = _gvMajorLineValid(p.newLineYuan) || amount;
    var oldLine = ctx.majorLineYuan || governanceMajorLineYuan();
    if (seat.type === 'investor') {
      var invCap = Math.max(1000000, (cash != null && cash > 0) ? cash * 0.5 : 0);
      return newLine <= invCap
        ? { vote: 'approve', why: '满 ' + _gvMoney(newLine) + ' 算大事，该上会的大事还上得了会，赞成。' }
        : { vote: 'oppose', why: '线抬到 ' + _gvMoney(newLine) + '，太多大事绕过董事会就办了，反对。' };
    }
    if (seat.type === 'independent') {
      if (ctx.arrears > 0) return { vote: 'oppose', why: '公司还欠着 ' + _gvMoney(ctx.arrears) + ' 没付，账没理清先别松这条线，反对。' };
      if (ctx.openFindings > 0) return { vote: 'oppose', why: '监事会查出的问题还没整改完，先整改再谈松线，反对。' };
      return newLine <= Math.max(1000000, oldLine * 2)
        ? { vote: 'approve', why: '从 ' + _gvMoney(oldLine) + ' 调到 ' + _gvMoney(newLine) + '，步子稳妥，赞成。' }
        : { vote: 'oppose', why: '一回从 ' + _gvMoney(oldLine) + ' 抬到 ' + _gvMoney(newLine) + ' 太猛，先小步调、过阵子再议，反对。' };
    }
    return newLine >= 200000
      ? { vote: 'approve', why: '满 ' + _gvMoney(newLine) + ' 算大事，门店日常投入不用件件等开会，赞成。' }
      : { vote: 'oppose', why: '线压到 ' + _gvMoney(newLine) + '，门店日常投入件件要等开会，周转等不起，反对。' };
  }
  if (seat.type === 'investor') {
    if (p.kind === 'dividend') {
      return ratio <= 0.5
        ? { vote: 'approve', why: '分红' + pctTxt + '，分完公司还转得动，赞成。' }
        : { vote: 'oppose', why: '分红' + pctTxt + '，分完现金太紧，反对。' };
    }
    if (p.kind === 'equity') {
      return ctx.openFindings === 0 && ctx.arrears === 0
        ? { vote: 'approve', why: '账面干净，股权变动可以谈，赞成。' }
        : { vote: 'oppose', why: '还有没整改完的问题，先理清再动股权，反对。' };
    }
    return ratio <= 0.5
      ? { vote: 'approve', why: '这笔钱' + pctTxt + '，花得起，赞成。' }
      : { vote: 'oppose', why: '这笔钱' + pctTxt + '，花完现金见底，反对。' };
  }
  if (seat.type === 'independent') {
    if (ctx.arrears > 0) return { vote: 'oppose', why: '公司还欠着 ' + _gvMoney(ctx.arrears) + ' 没付，先把欠账清了再议大事，反对。' };
    if (ctx.openFindings > 0) return { vote: 'oppose', why: '监事会查出的问题还没整改完，先整改再议大事，反对。' };
    if (p.kind === 'dividend' || p.kind === 'equity') {
      return ratio <= 0.35
        ? { vote: 'approve', why: '金额' + pctTxt + '，不伤公司元气，赞成。' }
        : { vote: 'oppose', why: '金额' + pctTxt + '，对股东与公司都太重，反对。' };
    }
    return ratio <= 0.4
      ? { vote: 'approve', why: '金额' + pctTxt + '，风险可控，赞成。' }
      : { vote: 'oppose', why: '金额' + pctTxt + '，一旦失手公司要伤筋动骨，反对。' };
  }
  /* 员工代表 */
  if (p.kind === 'dividend') {
    return ratio <= 0.2
      ? { vote: 'approve', why: '分红不多，不影响门店与工资，赞成。' }
      : { vote: 'oppose', why: '钱分走太多，怕门店周转与工资受影响，反对。' };
  }
  if (p.kind === 'equity') return { vote: 'approve', why: '股权的事不直接动门店，赞成。' };
  return ratio <= 0.6
    ? { vote: 'approve', why: '投下去门店有活干、大家有奔头，赞成。' }
    : { vote: 'oppose', why: '这笔钱' + pctTxt + '，怕投完门店没钱周转，反对。' };
}
function _gvRecordDecision(p, passed) {
  var g = _gvEnsure();
  var def = GV_KINDS[p.kind] || GV_KINDS.other;
  var title = '董事会表决「' + p.title + '」' + (passed ? '通过' : '未通过') + '（' + p.id + '）';
  var detail = p.kind === 'majorline'
    ? '大事金额线从 ' + _gvMoney(p.oldLineYuan) + ' 调到 ' + _gvMoney(p.newLineYuan) +
      '，赞成 ' + p.approve + ' 票、反对 ' + p.oppose + ' 票。' +
      (passed ? '从今往后投资满 ' + _gvMoney(p.newLineYuan) + ' 就要上董事会表决。'
        : '没通过，金额线还是满 ' + _gvMoney(p.oldLineYuan) + ' 算大事。')
    : def.label + (p.amount ? ' ' + _gvMoney(p.amount) : '') + '，赞成 ' + p.approve +
      ' 票、反对 ' + p.oppose + ' 票。' +
      (passed ? '通过后 ' + GV_PARAMS.approvalValidDays + ' 天内可执行。' : '这件事先放下，条件变了再上会。');
  var rec = { day: _gvToday(), proposalId: p.id, kind: p.kind, title: title,
    detail: detail, amount: p.amount, passed: passed };
  if (p.kind === 'majorline') { rec.oldLineYuan = p.oldLineYuan; rec.newLineYuan = p.newLineYuan; }
  g.decisions.push(rec);
  if (g.decisions.length > 100) g.decisions.splice(0, g.decisions.length - 100);
  try {
    if (typeof histRecord === 'function') histRecord(def.hist, title, detail, p.amount || null);
  } catch (e) {}
}
/* 开董事会：真扣会议费，桌上待表决的议案逐个表决；没议案就开季度
 * 例会听经营汇报。任期已满未改选的董事会不能表决。钱不够不开会、
 * 议案原样留桌上，零副作用。 */
function gvHoldBoardMeeting() {
  var b = _gvBoard();
  if (!b) return { ok: false, reason: '先立董事会，才有会可开。' };
  var day = _gvToday();
  if (day >= b.termEndDay) {
    return { ok: false, reason: '这一届董事会任期已满，先改选再开会表决。' };
  }
  var cost = GV_PARAMS.meetingCost;
  var cash = _gvCash();
  if (cash == null || cash < cost) {
    return { ok: false, reason: '账上现金不够：开一次董事会要 ' + _gvMoney(cost) + '，账上只有 ' + _gvMoney(cash) + '，议案先留桌上。' };
  }
  if (!_gvSpend(cost, '召开董事会', 'board-meeting')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var g = _gvEnsure();
  var ctx = { cash: _gvCash(), arrears: Math.round(g.arrears || 0), openFindings: _gvOpenFindings().length,
    majorLineYuan: governanceMajorLineYuan() };
  var voters = g.board.seats.filter(function (s) { return s && !s.vacant; });
  var decided = [];
  g.proposals.forEach(function (p) {
    if (!p || p.status !== 'pending') return;
    if (p.kind === 'majorline') {
      /* 留痕记表决当天的现行线；新线写坏了的议案不表决、
       * 原样留桌上（读档自愈本会清掉，这里再守一道） */
      if (_gvMajorLineValid(p.newLineYuan) == null) return;
      p.oldLineYuan = governanceMajorLineYuan();
      ctx.majorLineYuan = p.oldLineYuan;
    }
    p.votes = voters.map(function (seat) {
      var v = _gvVote(seat, p, ctx);
      return { seatId: seat.id, seatType: seat.type, name: seat.name, vote: v.vote, why: v.why };
    });
    p.approve = p.votes.filter(function (v) { return v.vote === 'approve'; }).length;
    p.oppose = p.votes.filter(function (v) { return v.vote === 'oppose'; }).length;
    var passed = p.approve > p.oppose;
    p.status = passed ? 'approved' : 'rejected';
    p.decidedDay = day;
    p.validUntilDay = (passed && p.kind !== 'majorline') ? day + GV_PARAMS.approvalValidDays : null;
    if (p.kind === 'majorline') {
      /* 改线在表决通过当场生效，不留待执行记录；通过与
       * 没通过都留档（旧线/新线/日子/票数），没通过线不
       * 动。生效后各处读 governanceMajorLineYuan() 自动
       * 跟新线。 */
      if (passed) {
        /* 先把上一笔复盘账收进历次账（日子、两条线、票
         * 数与当时的拦下 / 放行 / 日常事原样留着），再让
         * 新线生效、开一笔新账：往后退居二线时大事拦到
         * 面前、亲手放行都记在新账上（见
         * gvNoteMajorLineGateEvent）；没通过不换账、也不
         * 添历次。 */
        _gvReviewArchiveCurrent(g, day);
        g.majorLineYuan = p.newLineYuan; p.consumedDay = day;
        g.majorLineReview = _gvReviewFresh(day, p.oldLineYuan, p.newLineYuan, false, day,
          { approve: p.approve, oppose: p.oppose });
      }
      if (!Array.isArray(g.majorLineHist)) g.majorLineHist = [];
      g.majorLineHist.push({ day: day, proposalId: p.id, oldLineYuan: p.oldLineYuan,
        newLineYuan: p.newLineYuan, passed: passed, approve: p.approve, oppose: p.oppose });
      if (g.majorLineHist.length > 40) g.majorLineHist.splice(0, g.majorLineHist.length - 40);
    }
    decided.push(p);
    _gvRecordDecision(p, passed);
    if (p.kind === 'majorline') {
      _gvLog(g, passed
        ? '大事金额线调好了：从满 ' + _gvMoney(p.oldLineYuan) + ' 算大事，改成满 ' +
          _gvMoney(p.newLineYuan) + ' 算大事（赞成 ' + p.approve + '、反对 ' + p.oppose + '）。'
        : '调整大事金额线的议案没通过（赞成 ' + p.approve + '、反对 ' + p.oppose +
          '），仍是满 ' + _gvMoney(p.oldLineYuan) + ' 算大事。');
    }
  });
  g.board.lastMeetingDay = day;
  g.board.meetingsHeld = (g.board.meetingsHeld || 0) + 1;
  g.board.nextMeetingDay = day + GV_PARAMS.meetingEveryDays;
  var meeting = { day: day, cost: cost, proposalIds: decided.map(function (p) { return p.id; }),
    text: decided.length
      ? '董事会开完：' + decided.map(function (p) {
          return '「' + p.title + '」' + (p.status === 'approved' ? '通过' : '未通过') +
            '（赞成 ' + p.approve + '、反对 ' + p.oppose + '）';
        }).join('；') + '。'
      : '董事会开完季度例会，听了经营汇报，桌上没有待表决的议案。' };
  g.meetings.push(meeting);
  if (g.meetings.length > 40) g.meetings.splice(0, g.meetings.length - 40);
  _gvLog(g, meeting.text);
  _gvBump();
  return { ok: true, cost: cost, day: day, decided: decided, nextMeetingDay: g.board.nextMeetingDay, text: meeting.text };
}
/* 重大事项拦截口径（集成方执行前只读核对）：
 * 没立董事会 / 不是重大事项 → 放行（开局零变化）；
 * 立了董事会且是重大事项 → 须有一份已通过、未用过、未过期、金额
 * 够覆盖的同类议案，否则拦下并说清下一步。 */
/* 或有承诺的四种说法（开承兑票据/签担保/给子公司授信/
 * 跟供应商签框架协议）归同一类，与退居二线那道门同口径
 * （v2.77：此前董事会这道认不出这四种说法，满线担保/承
 * 兑没上会就办了）。 */
function _gvMajorKind(kind) {
  if (kind === 'acceptance' || kind === 'guarantee' ||
      kind === 'credit' || kind === 'framework') return 'contingent';
  return kind;
}
function _gvMajorGateHit(kind, amount) {
  var day = _gvToday();
  var g = _gvPeek();
  return (g && Array.isArray(g.proposals) ? g.proposals : []).filter(function (p) {
    /* 议案提交时是什么类别、多少钱，表决通过后不许换：
     * 类别或金额被改过的通过记录不认，免得拿一份小事
     * 的通过去办大事。旧档议案没留这个记号的照旧认。 */
    return p && p.kind === kind && p.status === 'approved' && p.consumedDay == null &&
      (p.submittedKind == null || p.submittedKind === p.kind) &&
      (p.submittedAmount == null ||
        Math.round(_gvNum(p.submittedAmount) || 0) === Math.round(_gvNum(p.amount) || 0)) &&
      p.validUntilDay != null && day <= p.validUntilDay && (p.amount || 0) >= amount;
  })[0] || null;
}
/* 近 30 天同类已办多少：账记在创始人那边（退居二线
 * 与董事会共用一本），这里只读核对、绝不记账；那份
 * 不在场时按零算，单笔口径照旧。 */
function _gvMajorSpendWindow(kind) {
  try {
    if (typeof fdr2MajorSpendWindow === 'function') {
      var w = fdr2MajorSpendWindow(kind);
      if (w && _gvNum(w.sumYuan) != null) {
        return { sumYuan: Math.max(0, Math.round(w.sumYuan)),
          count: Math.max(0, Math.round(_gvNum(w.count) || 0)),
          windowDays: Math.round(_gvNum(w.windowDays) || 30) };
      }
    }
  } catch (e) {}
  return { sumYuan: 0, count: 0, windowDays: 30 };
}
function governanceMajorGate(kind, amount) {
  amount = Math.round(_gvNum(amount) || 0);
  kind = _gvMajorKind(kind);
  var def = GV_KINDS[kind];
  if (!def) return { allowed: false, required: true, reason: '事项种类不对，先说清是大额投资、或有承诺、收购、分红还是股权变动。' };
  if (kind === 'majorline') return { allowed: false, required: true,
    reason: '大事金额线在开会表决时就定下来了，不用再拿通过记录去执行；想再调，重新提议上会。' };
  if (!_gvBoard()) return { allowed: true, required: false, reason: '董事会还没立起来，这件事照旧由你拍板。' };
  /* 反拆分：大额投资单笔没到线，近 30 天同类已办的
   * 加上这一笔满线，也按重大事项上会；议案金额须盖
   * 住这阵子同类事的总数，拆小了也躲不过去。 */
  var line = governanceMajorLineYuan();
  var win = (kind === 'invest' || kind === 'contingent')
    ? _gvMajorSpendWindow(kind)
    : { sumYuan: 0, count: 0, windowDays: 30 };
  var aggregated = (kind === 'invest' || kind === 'contingent') &&
    amount > 0 && amount < line &&
    win.sumYuan > 0 && win.sumYuan + amount >= line;
  if (!gvIsMajor(kind, amount) && !aggregated) {
    return { allowed: true, required: false, aggregated: false,
      windowSumYuan: win.sumYuan, windowCount: win.count,
      reason: '这笔数没到上董事会的那条线，照常推进。' };
  }
  var needYuan = aggregated ? win.sumYuan + amount : amount;
  var hit = _gvMajorGateHit(kind, needYuan);
  if (hit) {
    return { allowed: true, required: true, proposalId: hit.id,
      aggregated: aggregated, windowSumYuan: win.sumYuan,
      windowCount: win.count, windowDays: win.windowDays,
      totalYuan: win.sumYuan + amount, needYuan: needYuan,
      reason: '董事会已通过「' + hit.title + '」（赞成 ' + hit.approve + '、反对 ' + hit.oppose + '），可以执行。' };
  }
  return { allowed: false, required: true, aggregated: aggregated,
    windowSumYuan: win.sumYuan, windowCount: win.count,
    windowDays: win.windowDays, totalYuan: win.sumYuan + amount,
    needYuan: needYuan,
    reason: aggregated
      ? '这笔' + def.label + '单看只有 ' + _gvMoney(amount) + '，可这阵子同类事已经办了 ' +
        win.count + ' 笔、共 ' + _gvMoney(win.sumYuan) + '，加上这一笔，近 ' +
        win.windowDays + ' 天同类事加起来已满线（共 ' + _gvMoney(needYuan) +
        '），拆成几笔办也算重大事项，须先上董事会表决通过才能执行：' +
        '先提议案（金额写清这阵子同类事的总数 ' + _gvMoney(needYuan) +
        '），再开董事会表决。'
      : def.label + (amount ? ' ' + _gvMoney(amount) : '') + ' 是重大事项，须先上董事会表决通过才能执行：先提议案，再开董事会表决。' };
}
/* ---- v2.75 过门记账回滚/对账（统一口径） ----
 * 过门放行时先记的账都是「先记、办成才算数」：董事会
 * 通过记录销掉、同类累计记一笔，同时留一张凭据（只在
 * 眼下这次办事里用，不进存档、不摆到界面上）。随后真
 * 办成了，这笔账就落定（执行处成功后自己销账的——收
 * 购交割、分红注资等——销账那一刻自动落定）；随后没
 * 办成（钱没付出去、交割没成等），执行处调
 * governanceMajorGateRollback(opts) 把这一笔撤回：通过
 * 记录恢复可用、同类累计里这一笔撤掉不占窗口，事情
 * 回到过门之前，改天条件够了可以原样再办。凭据只认
 * 一次：撤过或已落定的再撤什么都不动，防重复回滚把
 * 别笔账也撤掉；同日同类同金额的别笔凭记号分开，不
 * 会误撤。没立董事会、没退居二线时过门本来就不记
 * 账，回滚同样什么都不动，开局零变化。凭据至多留最
 * 近 200 张，更早的当作已办成落定、不再回滚。 */
var _gvGateTickets = [];
var _gvGateTicketSeq = 0;
var _gvLastConsumedProposal = null;
function _gvGateTicketNew(kind, amount, awaitingConsume) {
  _gvGateTicketSeq += 1;
  var t = { id: 'gvgt-' + _gvToday() + '-' + _gvGateTicketSeq,
    kind: kind, amountYuan: amount, day: _gvToday(),
    status: 'pending', awaitingConsume: !!awaitingConsume,
    proposal: null, proposalId: null, consumedDay: null,
    spendRecorded: false, unattached: false };
  _gvGateTickets.push(t);
  if (_gvGateTickets.length > 200) {
    _gvGateTickets.splice(0, _gvGateTickets.length - 200);
  }
  /* 办完这一轮就落定（v2.77）：执行处没办成时在同一次
   * 办事里同步回滚，赶在这之前；办事结束还没回滚的，
   * 不论执行处有没有主动落账，这笔账都算数——事后拿
   * 着 opts 再撤、或不带凭据撤最近一笔，都撤不回已办
   * 成的事，通过记录不能重用。 */
  var settle = function () {
    if (t.status === 'pending') {
      t.status = 'committed';
      t.awaitingConsume = false;
    }
  };
  try {
    if (typeof queueMicrotask === 'function') queueMicrotask(settle);
    else if (typeof setTimeout === 'function') setTimeout(settle, 0);
  } catch (e) {}
  return t;
}
function _gvGateTicketById(id) {
  for (var i = _gvGateTickets.length - 1; i >= 0; i--) {
    if (_gvGateTickets[i].id === id) return _gvGateTickets[i];
  }
  return null;
}
/* 从 opts 的凭据栈里摘掉这一张，栈顶恢复成外层那张
 * （嵌套过门共用一份 opts 时内层不覆盖外层，v2.77）。 */
function _gvGateTicketDetach(ref, t) {
  if (!ref || typeof ref !== 'object' || !t) return;
  if (Array.isArray(ref._gateTicketStack)) {
    var ix = ref._gateTicketStack.indexOf(t.id);
    if (ix >= 0) ref._gateTicketStack.splice(ix, 1);
    ref.gateTicket = ref._gateTicketStack.length
      ? ref._gateTicketStack[ref._gateTicketStack.length - 1] : null;
  } else if (ref.gateTicket === t.id) {
    ref.gateTicket = null;
  }
}
function _gvGateTicketFind(ref) {
  if (typeof ref === 'string') return _gvGateTicketById(ref);
  if (ref && typeof ref === 'object') {
    /* 凭据栈：嵌套过门时认栈顶还没落定的那张（内层先
     * 撤/先落定，外层那张还在栈里）。 */
    if (Array.isArray(ref._gateTicketStack) && ref._gateTicketStack.length) {
      for (var i = ref._gateTicketStack.length - 1; i >= 0; i--) {
        var t = _gvGateTicketById(ref._gateTicketStack[i]);
        if (t && t.status === 'pending') return t;
      }
      return _gvGateTicketById(
        ref._gateTicketStack[ref._gateTicketStack.length - 1]);
    }
    var id = ref.gateTicket || ref.id || null;
    if (id) return _gvGateTicketById(id);
    /* opts 上凭据已被清掉（撤过/落定过/被拦下）：不再
     * 退回去认别张凭据，防重复回滚误撤别笔。 */
    return null;
  }
  /* 没带凭据（v2.77）：只认执行处根本没把 opts 传进来
   * 的那张（凭据没挂到任何人手里，失败回滚只能这样
   * 撤）；挂在 opts 上的凭据不带凭据撤不动，免得事后
   * 误撤/重用别笔已办成的账。 */
  for (var j = _gvGateTickets.length - 1; j >= 0; j--) {
    if (_gvGateTickets[j].status === 'pending' &&
        _gvGateTickets[j].unattached) return _gvGateTickets[j];
  }
  return null;
}
/* 办成了落账：这笔账从此算数，再回滚也不撤。 */
function governanceMajorGateCommit(ref) {
  var t = _gvGateTicketFind(ref);
  if (!t) return { ok: true, committed: false, already: true };
  if (t.status !== 'pending') {
    return { ok: true, committed: false, already: true, status: t.status };
  }
  t.status = 'committed';
  t.awaitingConsume = false;
  _gvGateTicketDetach(ref, t);
  return { ok: true, committed: true, kind: t.kind, amountYuan: t.amountYuan };
}
/* 没办成撤账：通过记录恢复、同类累计撤这一笔。只撤
 * 一次，重复调、或办成落账后再调，都什么都不动。 */
function governanceMajorGateRollback(ref) {
  var t = _gvGateTicketFind(ref);
  if (!t) return { ok: true, rolledBack: false, already: true };
  _gvGateTicketDetach(ref, t);
  if (t.status !== 'pending') {
    return { ok: true, rolledBack: false, already: true, status: t.status };
  }
  t.status = 'rolledBack';
  t.awaitingConsume = false;
  var spendRemoved = false;
  if (t.spendRecorded) {
    try {
      var r = null;
      if (typeof fdr2RollbackMajorSpend === 'function') {
        r = fdr2RollbackMajorSpend(t.id);
      } else if (typeof GAME !== 'undefined' && GAME && GAME.mut &&
          GAME.mut.founder &&
          typeof GAME.mut.founder.rollbackMajorSpend === 'function') {
        r = GAME.mut.founder.rollbackMajorSpend(t.id);
      }
      spendRemoved = !!(r && r.removed);
    } catch (e) {}
  }
  var proposalRestored = false;
  if (t.proposal && t.consumedDay != null) {
    var g = _gvPeek();
    var stillThere = !!(g && Array.isArray(g.proposals) &&
      g.proposals.indexOf(t.proposal) >= 0);
    if (stillThere && t.proposal.consumedDay === t.consumedDay) {
      t.proposal.consumedDay = null;
      proposalRestored = true;
      try {
        _gvLog(_gvEnsure(), '「' + t.proposal.title +
          '」这件事没办成，董事会通过的记录先恢复留着，条件够了再按这份通过办。');
        _gvBump();
      } catch (e) {}
    }
  }
  return { ok: true, rolledBack: true, kind: t.kind,
    amountYuan: t.amountYuan, spendRemoved: spendRemoved,
    proposalRestored: proposalRestored, proposalId: t.proposalId };
}
/* 执行时销掉通过记录（一事一议，用过作废）；拦得住就什么都不改。
 * 销的就是核对时命中的那一份本身，不按议案号再找一遍——旧档
 * 议案号重了时，按号找会销错排在前面的没通过那份，真通过的
 * 反而能拿去用第二遍。 */
function gvConsumeMajor(kind, amount) {
  amount = Math.round(_gvNum(amount) || 0);
  kind = _gvMajorKind(kind);
  var gate = governanceMajorGate(kind, amount);
  if (!gate.allowed) return { ok: false, reason: gate.reason, required: gate.required };
  if (!gate.required) return { ok: true, required: false, reason: gate.reason };
  var g = _gvEnsure();
  var p = _gvMajorGateHit(kind, gate.needYuan != null ? gate.needYuan : amount);
  if (!p) return { ok: false, required: true,
    reason: '董事会通过的那份记录眼下找不到了，这件事先放一放，重新提议上会。' };
  p.consumedDay = _gvToday();
  _gvLastConsumedProposal = p;
  _gvLog(g, '按董事会通过的「' + p.title + '」执行了' + GV_KINDS[kind].label + '，这份通过记录就此用完。');
  _gvBump();
  /* 执行处成功后自己销账的（收购交割、分红注资等），
   * 销账这一刻就是办成了：过门时留的凭据随之落定，
   * 往后回滚也撤不掉这笔。 */
  for (var i = _gvGateTickets.length - 1; i >= 0; i--) {
    var t = _gvGateTickets[i];
    if (t.status === 'pending' && t.awaitingConsume &&
        t.kind === kind && t.amountYuan === amount) {
      t.proposal = p; t.proposalId = p.id;
      t.consumedDay = p.consumedDay;
      governanceMajorGateCommit(t.id);
      break;
    }
  }
  return { ok: true, required: true, proposalId: p.id, reason: gate.reason };
}

/* ---- v2.74 大事执行门（各处执行前统一过这一道） ----
 * 收购、分红、股权变动、大额投资立了董事会须先表决
 * 通过；退居二线时大事须创始人亲手拍板；大额投资与
 * 或有承诺拆成几笔、近 30 天同类加起来满线，同样
 * 拦。两道门并排核对、原因都写明；被拦下时一分不
 * 动、什么都不记。放行时：董事会通过记录一事一议
 * 销掉（cfg.boardConsume 为 false 的执行处——收购交
 * 割、分红注资等——成功后自己销账，这里不重复销；
 * cfg.boardCheck 为 false 时董事会那道已在别处核对，
 * 这里只管创始人那道），这一笔记进同类累计的账（只
 * 有真去办才记，预览走 probe 只看不记、不销账）。
 * 没立董事会、没退居二线、没到线，照旧放行。 */
var GV_BOARD_GATE_KINDS = { invest: true, contingent: true, acquire: true, dividend: true, equity: true };
function governanceMajorExecuteGate(kind, amountYuan, opts, cfg) {
  kind = _gvMajorKind(kind);
  var optsGiven = !!(opts && typeof opts === 'object');
  opts = optsGiven ? opts : {};
  cfg = cfg || {};
  var amount = Math.round(_gvNum(amountYuan) || 0);
  var probe = !!opts.probe;
  var blocks = [];
  var boardGate = null;
  if (cfg.boardCheck !== false && GV_BOARD_GATE_KINDS[kind]) {
    try {
      boardGate = governanceMajorGate(kind, amount);
      if (boardGate && !boardGate.allowed) {
        blocks.push({ by: 'board', reason: boardGate.reason ||
          '这件事是重大事项，须先上董事会表决通过才能执行：先提议案，再开董事会表决。' });
      }
    } catch (e) {
      blocks.push({ by: 'board',
        reason: '董事会那边还没核对清楚，这件事先放一放，核对完再办。' });
    }
  }
  var founderBlock = null;
  if (!opts.founderConfirmed) {
    var fn = null;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
          typeof GAME.sel.fdrBackstageMajorGate === 'function') {
        fn = GAME.sel.fdrBackstageMajorGate;
      }
    } catch (e) {}
    if (!fn && typeof fdr2BackstageMajorGate === 'function') {
      fn = fdr2BackstageMajorGate;
    }
    if (fn) {
      var g = null;
      try { g = fn(kind, amount, probe ? { probe: true } : undefined); }
      catch (e) {
        founderBlock = { by: 'founder',
          reason: '老板那边还没核对清楚，这件大事先放一放，核对完再办。' };
      }
      if (!founderBlock && g && g.founderMustDecide) {
        founderBlock = { by: 'founder', aggregated: !!g.aggregated,
          windowSumYuan: g.windowSumYuan, windowCount: g.windowCount,
          totalYuan: g.totalYuan,
          reason: (g.reason || '这件大事须你亲手拍板') +
            '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
      }
    }
  }
  if (founderBlock) blocks.push(founderBlock);
  if (blocks.length) {
    /* 被拦不发凭据，也不清 opts 上外层那张（嵌套时外层
     * 还没办完）；没挂过凭据的 opts 标空，防事后误认。 */
    if (!probe && optsGiven && !Array.isArray(opts._gateTicketStack)) {
      try { opts.gateTicket = null; } catch (e) {}
    }
    var out = { ok: false,
      blockedBy: blocks.map(function (b) { return b.by; }),
      majorKind: kind, amountYuan: amount,
      reason: blocks.map(function (b) { return b.reason; }).join('另外，') };
    if (founderBlock) {
      out.needFounderConfirm = true;
      out.founderMustDecide = true;
      if (founderBlock.aggregated) {
        out.aggregated = true;
        out.windowSumYuan = founderBlock.windowSumYuan;
        out.windowCount = founderBlock.windowCount;
        out.totalYuan = founderBlock.totalYuan;
      }
    }
    if (boardGate && boardGate.aggregated) {
      out.aggregated = true;
      out.windowSumYuan = boardGate.windowSumYuan;
      out.windowCount = boardGate.windowCount;
      out.totalYuan = boardGate.totalYuan;
    }
    return out;
  }
  if (probe) return null;
  /* v2.75 先记后办、办成才算数：放行时销账/记账都先
   * 记下并留一张凭据挂在 opts 上，随后没办成执行处凭
   * 这张凭据整笔撤回（见 governanceMajorGateRollback）。
   * cfg.boardConsume 为 false 的执行处成功后自己销账，
   * 销账时凭据自动落定；没办成、没走到销账，凭据还
   * 在，撤回时只撤同类累计那一笔，通过记录本来就没
   * 销、原样留着。 */
  var ticket = _gvGateTicketNew(kind, amount,
    cfg.boardConsume === false);
  ticket.unattached = !optsGiven;
  try {
    if (!Array.isArray(opts._gateTicketStack)) opts._gateTicketStack = [];
    opts._gateTicketStack.push(ticket.id);
    opts.gateTicket = ticket.id;
  } catch (e) { ticket.unattached = true; }
  if (cfg.boardConsume !== false && boardGate && boardGate.required) {
    _gvLastConsumedProposal = null;
    var consumed = gvConsumeMajor(kind, amount);
    if (!consumed.ok) {
      ticket.status = 'rolledBack';
      _gvGateTicketDetach(opts, ticket);
      return { ok: false, blockedBy: ['board'], majorKind: kind,
        amountYuan: amount,
        reason: consumed.reason ||
          '董事会通过的那份记录眼下找不到了，这件事先放一放，重新提议上会。' };
    }
    ticket.proposal = _gvLastConsumedProposal;
    ticket.proposalId = consumed.proposalId || null;
    ticket.consumedDay = ticket.proposal
      ? ticket.proposal.consumedDay : _gvToday();
  }
  try {
    var noted = null;
    if (typeof fdr2NoteMajorSpend === 'function') {
      noted = fdr2NoteMajorSpend(kind, amount, ticket.id);
    } else if (typeof GAME !== 'undefined' && GAME && GAME.mut &&
        GAME.mut.founder &&
        typeof GAME.mut.founder.noteMajorSpend === 'function') {
      noted = GAME.mut.founder.noteMajorSpend(kind, amount, ticket.id);
    }
    ticket.spendRecorded = !!(noted && noted.recorded);
  } catch (e) {}
  return null;
}

/* ================= 2b) 改线复盘 =================
 * 董事会把大事金额线调过之后，这条线拦得合不合用，要有
 * 账可看：改线生效当场在本域开一笔复盘账（majorLineReview，
 * 随 governance 域保存、format 仍为 1），退居二线时大事
 * 拦到创始人面前、亲手确认放行、以及送来核对没到新线
 * 的投资与或有承诺，都只记次数、类别与金额档（两条线之
 * 下 / 两条线之间 / 两条线之上；收购、分红、股权变动不
 * 论金额单列一档），不记具体事项、不改变拦不拦。没改过
 * 线、没退居二线一概不记、不落键；旧档改过线却没这笔
 * 账的，评估明说暂无，往后头一件事送来核对时才懒补齐
 * 并标明只算那天起的（partial），不把没记下的编出来。
 * 每次改线通过都换一笔新账接着记，眼下这笔仍是
 * majorLineReview（最近一次的看法不变）；换账前，上一
 * 笔连同日子、旧线、新线、表决票数、拦下 / 放行 /
 * 日常事三笔数与类别分布收进历次账 majorLineReviewPast，
 * 连同眼下这笔至多留最近 GV_REVIEW_HIST_MAX 次改线，
 * 更早的自然顶掉，账不会越攒越大。没通过不换账、也
 * 不添历次。旧档只有最近一笔（没有历次账）的，评估与
 * 界面就只摆这一笔，不拿改线留档把更早几次的拦下 /
 * 放行数编出来；下一次改线通过时，这一笔才收进历次。
 * 旧档改过线却连最近一笔都没记下的，下一次改线时只
 * 把那一次的日子、两条线与票数收进历次，拦下 / 放行
 * 明说当时没记下、暂无。 */
var GV_REVIEW_KINDS = { acquire: '收购', dividend: '分红', equity: '股权变动',
  invest: '大额投资', contingent: '或有承诺' };
var GV_REVIEW_BANDS = ['always', 'belowBoth', 'between', 'aboveBoth', 'unknownAmount'];
var GV_REVIEW_HIST_MAX = 20; /* 历次复盘连同眼下这笔至多留最近 20 次改线 */
var GV_REVIEW_HIST_NEAR_SLOTS = 3; /* 还能再记这么多次就到上限时，界面先提醒一句 */
/* 历次账离上限还差多少（只读现算）：还没接近时 note
 * 为空、界面什么都不摆；接近或记满时明说还剩几次、
 * 更早的会被顶掉，想留底先下载一份。 */
function _gvReviewHistoryCap(kept) {
  kept = Math.max(0, Math.min(GV_REVIEW_HIST_MAX, Math.round(_gvNum(kept) || 0)));
  var slotsLeft = GV_REVIEW_HIST_MAX - kept;
  var nearLimit = kept > 0 && slotsLeft <= GV_REVIEW_HIST_NEAR_SLOTS;
  var note = '';
  if (nearLimit && slotsLeft > 0) {
    note = '历次改线账已记下 ' + kept + ' 次，最多留最近 ' + GV_REVIEW_HIST_MAX +
      ' 次，还能再记 ' + slotsLeft + ' 次；记满后再改线，最早那次会被顶掉，想留底先下载一份。';
  } else if (nearLimit) {
    note = '历次改线账已记满 ' + GV_REVIEW_HIST_MAX +
      ' 次，下一次改线通过时，最早那次会被顶掉，想留底先下载一份。';
  }
  return { max: GV_REVIEW_HIST_MAX, kept: kept, slotsLeft: slotsLeft,
    nearLimit: nearLimit, note: note };
}
function _gvReviewBucket() { return { total: 0, byKind: {}, byBand: {} }; }
function _gvReviewVotes(v) {
  var n = _gvNum(v);
  return (n != null && n >= 0) ? Math.min(1000, Math.round(n)) : null;
}
function _gvReviewFresh(day, oldLineYuan, newLineYuan, partial, sinceDay, votes) {
  return { day: day, oldLineYuan: oldLineYuan, newLineYuan: newLineYuan,
    approve: votes ? _gvReviewVotes(votes.approve) : null,
    oppose: votes ? _gvReviewVotes(votes.oppose) : null,
    sinceDay: sinceDay, partial: !!partial,
    blocked: _gvReviewBucket(), confirmed: _gvReviewBucket(),
    passedDaily: _gvReviewBucket() };
}
function _gvReviewCount(v) {
  return (typeof v === 'number' && isFinite(v) && v > 0)
    ? Math.min(1000000, Math.floor(v)) : 0;
}
function _gvReviewBucketClean(raw) {
  var out = _gvReviewBucket();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.keys(GV_REVIEW_KINDS).forEach(function (k) {
    var n = _gvReviewCount(raw.byKind && raw.byKind[k]);
    if (n) { out.byKind[k] = n; out.total += n; }
  });
  GV_REVIEW_BANDS.forEach(function (b) {
    var n = _gvReviewCount(raw.byBand && raw.byBand[b]);
    if (n) out.byBand[b] = Math.min(n, out.total);
  });
  return out;
}
/* 复盘账自愈（纯读构造，不写状态）：日子与两条线对不上
 * 的整笔不认，次数只认非负整数、类别与金额档只认清单
 * 里的，总数按类别重算。眼下这笔的新线须与现行线对得
 * 上（防串档）；历次账的新线是当时的线、与现行线不同
 * 是常态，只验两条线本身合不合规矩，串不串档另由历
 * 次账与眼下这笔接不接得上把关（见 _gvReviewPastClean）。
 * recorded 为 false 的是旧档没记下拦下 / 放行的那一次，
 * 只留日子、两条线与票数，三笔数不认、评估标暂无。 */
function _gvReviewClean(raw, isCurrent) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var day = _gvNum(raw.day), sinceDay = _gvNum(raw.sinceDay);
  var oldLine = _gvNum(raw.oldLineYuan);
  var newLine = _gvMajorLineValid(raw.newLineYuan);
  if (day == null || day < 0 || oldLine == null || oldLine <= 0 || newLine == null) return null;
  oldLine = Math.round(oldLine);
  if (oldLine === newLine) return null;
  if (isCurrent !== false && newLine !== governanceMajorLineYuan()) return null;
  var out = _gvReviewFresh(Math.round(day), oldLine, newLine, raw.partial === true,
    sinceDay == null ? Math.round(day) : Math.round(sinceDay),
    { approve: raw.approve, oppose: raw.oppose });
  var untilDay = _gvNum(raw.untilDay);
  if (untilDay != null && untilDay >= out.day) out.untilDay = Math.round(untilDay);
  if (raw.recorded === false) { out.recorded = false; return out; }
  out.blocked = _gvReviewBucketClean(raw.blocked);
  out.confirmed = _gvReviewBucketClean(raw.confirmed);
  out.passedDaily = _gvReviewBucketClean(raw.passedDaily);
  return out;
}
/* 一笔复盘账没记票数时（旧档），按日子与两条线去改线
 * 留档里找同一次表决的票数补上——那是当时真留下的数；
 * 找不到就留空，评估与界面明说票数暂无，不编。 */
function _gvReviewFillVotes(g, review) {
  if (!review || (review.approve != null && review.oppose != null)) return review;
  var hist = (g && Array.isArray(g.majorLineHist)) ? g.majorLineHist : [];
  for (var i = hist.length - 1; i >= 0; i--) {
    var r = hist[i];
    if (r && r.passed && Math.round(_gvNum(r.day) || -1) === review.day &&
        Math.round(_gvNum(r.oldLineYuan) || -1) === review.oldLineYuan &&
        r.newLineYuan === review.newLineYuan) {
      if (review.approve == null) review.approve = _gvReviewVotes(r.approve);
      if (review.oppose == null) review.oppose = _gvReviewVotes(r.oppose);
      break;
    }
  }
  return review;
}
/* 历次账自愈（纯读构造）：逐笔验过，再看接不接得上眼
 * 下这笔——历次的线须一笔接一笔（上一笔的新线是下一
 * 笔的旧线，最后一笔的新线是眼下这笔的旧线），日子须
 * 往前走；接不上的从断处往前整段不认（防串档，宁可少
 * 摆也不摆别局的账）。眼下这笔不在场时历次账无从对
 * 照，整份不认。至多留最近 GV_REVIEW_HIST_MAX-1 笔历
 * 次（连同眼下这笔凑满上限）。 */
function _gvReviewPastClean(g, current) {
  if (!g || !current || !Array.isArray(g.majorLineReviewPast)) return [];
  var rows = [];
  g.majorLineReviewPast.forEach(function (raw) {
    var r = _gvReviewClean(raw, false);
    if (r) rows.push(_gvReviewFillVotes(g, r));
  });
  var chain = [current];
  for (var i = rows.length - 1; i >= 0; i--) {
    var head = chain[0], r = rows[i];
    if (r.newLineYuan !== head.oldLineYuan || r.day > head.day) break;
    if (r.day === head.day && r.oldLineYuan === head.oldLineYuan) break; /* 与下一笔重复 */
    chain.unshift(r);
  }
  chain.pop(); /* 去掉眼下这笔，只留历次 */
  return chain.slice(-(GV_REVIEW_HIST_MAX - 1));
}
/* 改线通过、换新账之前，把上一笔收进历次账：上一笔在
 * 场就原样收（补上到哪天为止）；上一笔没记下（旧档改
 * 过线没这笔账）就只收那一次的日子、两条线与票数，
 * 拦下 / 放行标没记下。从没改过线、或上一笔与眼下这
 * 条线对不上（串档的账），什么都不收。收完按上限顶掉
 * 最早的。 */
function _gvReviewArchiveCurrent(g, untilDay) {
  var prev = _gvReviewClean(g.majorLineReview);
  if (!prev) {
    var last = _gvLatestPassedMajorLine(g);
    if (!last || last.newLineYuan !== governanceMajorLineYuan() ||
        last.oldLineYuan === last.newLineYuan) return;
    prev = _gvReviewFresh(last.day, last.oldLineYuan, last.newLineYuan, true, last.day,
      { approve: last.approve, oppose: last.oppose });
    prev.recorded = false;
  } else {
    prev = _gvReviewFillVotes(g, prev);
  }
  prev.untilDay = untilDay;
  var past = _gvReviewPastClean(g, prev);
  past.push(prev);
  g.majorLineReviewPast = past.slice(-(GV_REVIEW_HIST_MAX - 1));
}
function _gvLatestPassedMajorLine(g) {
  var hist = (g && Array.isArray(g.majorLineHist)) ? g.majorLineHist : [];
  for (var i = hist.length - 1; i >= 0; i--) {
    var r = hist[i];
    if (r && r.passed && _gvNum(r.day) != null &&
        _gvMajorLineValid(r.newLineYuan) != null &&
        typeof r.oldLineYuan === 'number' && isFinite(r.oldLineYuan) && r.oldLineYuan > 0) {
      return { day: Math.round(r.day), oldLineYuan: Math.round(r.oldLineYuan),
        newLineYuan: r.newLineYuan,
        approve: _gvNum(r.approve) || 0, oppose: _gvNum(r.oppose) || 0 };
    }
  }
  return null;
}
function _gvReviewBand(review, kind, amountYuan) {
  if (kind === 'acquire' || kind === 'dividend' || kind === 'equity') return 'always';
  var amount = _gvNum(amountYuan);
  if (amount == null || amount < 0) return 'unknownAmount';
  var lo = Math.min(review.oldLineYuan, review.newLineYuan);
  var hi = Math.max(review.oldLineYuan, review.newLineYuan);
  if (amount < lo) return 'belowBoth';
  if (amount < hi) return 'between';
  return 'aboveBoth';
}
/* 创始人那边送来一笔：退居二线时大事拦到面前（blocked）、
 * 亲手确认放行办成（confirmed）、送来核对没到新线当日常
 * 事代行（passedDaily）。只在改过线之后才记；旧档改过线
 * 没这笔账的，从头一笔起懒补齐并标 partial。没改过线、
 * 类别认不出、董事会那份状态不在场，一概不记不落键。 */
function gvNoteMajorLineGateEvent(outcome, kind, amountYuan) {
  if (outcome !== 'blocked' && outcome !== 'confirmed' && outcome !== 'passedDaily') return false;
  if (!GV_REVIEW_KINDS[kind]) return false;
  var g = _gvPeek();
  if (!g) return false;
  var review = _gvReviewClean(g.majorLineReview);
  if (!review) {
    var last = _gvLatestPassedMajorLine(g);
    if (!last || last.newLineYuan !== governanceMajorLineYuan() ||
        last.oldLineYuan === last.newLineYuan) return false;
    review = _gvReviewFresh(last.day, last.oldLineYuan, last.newLineYuan, true, _gvToday(),
      { approve: last.approve, oppose: last.oppose });
  } else {
    review = _gvReviewFillVotes(g, review);
  }
  var bucket = review[outcome];
  var band = _gvReviewBand(review, kind, amountYuan);
  bucket.total += 1;
  bucket.byKind[kind] = (bucket.byKind[kind] || 0) + 1;
  bucket.byBand[band] = (bucket.byBand[band] || 0) + 1;
  g.majorLineReview = review;
  return true;
}
function _gvReviewKindText(bucket) {
  return Object.keys(GV_REVIEW_KINDS).filter(function (k) { return bucket.byKind[k]; })
    .map(function (k) { return GV_REVIEW_KINDS[k] + ' ' + bucket.byKind[k] + ' 件'; }).join('、');
}
/* 一次改线的复盘条目（眼下这笔与历次共用同一副样子）：
 * 日子、旧线、新线、票数、拦下 / 放行 / 日常事三笔数
 * 与类别分布、若仍按旧线的对照，以及一句说清的话。
 * 当时没记下拦下 / 放行的那一次（recorded 为 false），
 * 三笔数与对照一律暂无，不拿零冒充没发生过。 */
function _gvReviewEntry(review, isCurrent) {
  var head = _gvDateTxt(review.day) + '董事会把大事金额线从 ' + _gvMoney(review.oldLineYuan) +
    ' 调到 ' + _gvMoney(review.newLineYuan) + '。';
  var entry = { day: review.day, untilDay: review.untilDay != null ? review.untilDay : null,
    oldLineYuan: review.oldLineYuan, newLineYuan: review.newLineYuan,
    approve: review.approve, oppose: review.oppose,
    current: !!isCurrent, recorded: review.recorded !== false,
    stats: null, counterfactual: null, note: '' };
  if (!entry.recorded) {
    entry.note = head + '改线后有几件大事拦到你面前、你亲手放行了几件，当时没记下，暂无。';
    return entry;
  }
  var raised = review.newLineYuan > review.oldLineYuan;
  var wouldBlock = raised ? (review.passedDaily.byBand.between || 0) : 0;
  var wouldNotBlock = raised ? 0 : (review.blocked.byBand.between || 0);
  entry.stats = { sinceDay: review.sinceDay, partial: review.partial,
    blocked: review.blocked, confirmed: review.confirmed,
    passedDaily: review.passedDaily,
    byKind: Object.keys(GV_REVIEW_KINDS).map(function (k) {
      return { kind: k, label: GV_REVIEW_KINDS[k],
        blocked: review.blocked.byKind[k] || 0,
        confirmed: review.confirmed.byKind[k] || 0,
        passedDaily: review.passedDaily.byKind[k] || 0 };
    }) };
  entry.counterfactual = { raised: raised,
    wouldHaveBlockedUnderOld: wouldBlock,
    wouldNotHaveBlockedUnderOld: wouldNotBlock,
    confirmedInBetween: review.confirmed.byBand.between || 0 };
  var note = head;
  if (review.partial) {
    note += '这笔账是' + _gvDateTxt(review.sinceDay) + '才开始记的，改线后到那之前拦下、放行多少暂无，下面只算' + _gvDateTxt(review.sinceDay) + '起的。';
  }
  if (!review.blocked.total && !review.confirmed.total) {
    note += (review.partial ? '记账以来' : '改线后') +
      '还没有大事拦到你面前，你也没有亲手确认放行过。';
  } else {
    note += (review.partial ? '记账以来' : '改线后') + '，退居二线时有 ' + review.blocked.total +
      ' 件大事拦到你面前' +
      (review.blocked.total ? '（' + _gvReviewKindText(review.blocked) + '）' : '') +
      '，你亲手确认放行了 ' + review.confirmed.total + ' 件' +
      (review.confirmed.total ? '（' + _gvReviewKindText(review.confirmed) + '）' : '') + '。';
  }
  if (raised) {
    note += wouldBlock
      ? '若还按旧线 ' + _gvMoney(review.oldLineYuan) + '，这期间送到你跟前核对过的投资与或有承诺里，有 ' +
        wouldBlock + ' 件本会被拦下，如今没到新线、不用拦到你面前。'
      : '若还按旧线 ' + _gvMoney(review.oldLineYuan) +
        '，这期间送到你跟前核对过的投资与或有承诺里，还没有哪件是旧线会拦、新线放过去的。';
  } else {
    note += wouldNotBlock
      ? '若还按旧线 ' + _gvMoney(review.oldLineYuan) + '，拦下的里面有 ' + wouldNotBlock +
        ' 件本不会拦到你面前，是线压低后才拦下的。'
      : '若还按旧线 ' + _gvMoney(review.oldLineYuan) +
        '，拦下的这些照样会拦到你面前，还没有哪件是线压低后才多拦下的。';
  }
  entry.note = note;
  return entry;
}
/* 改线影响评估（只读现算，不落键）：改线前后线值、改线
 * 日子、改线后被拦与亲手放行数及类别分布、若仍按旧线
 * 会有多少笔本会被拦 / 本不会被拦（只算退居二线时送到
 * 创始人跟前核对过的投资与或有承诺，没送来核对的日常
 * 投入不在里面，明说不硬凑）。没改过线明示；改过线却
 * 没记下这笔账的，被拦 / 放行 / 旧线对照一律暂无。历
 * 次改线挂在 history 里（从早到晚，最后一笔是最近一
 * 次），每一笔的样子与最近一次相同；没改过线为空表，
 * 旧档只有最近一笔就只有一笔。 */
function governanceMajorLineReview() {
  var g = _gvPeek();
  var cur = governanceMajorLineYuan();
  var review = g ? _gvReviewFillVotes(g, _gvReviewClean(g.majorLineReview)) : null;
  var last = g ? _gvLatestPassedMajorLine(g) : null;
  if (!review && !last) {
    var saved = g ? _gvMajorLineValid(g.majorLineYuan) : null;
    if (saved != null && saved !== GV_PARAMS.majorInvestYuan) {
      return { changed: true, currentLineYuan: cur, lastChange: null,
        stats: null, counterfactual: null, history: [],
        historyCap: _gvReviewHistoryCap(0),
        note: '这条线调过，眼下是满 ' + _gvMoney(cur) + ' 算大事；哪天从多少调过来的、' +
          '改线后有几件大事拦到你面前，眼下暂无记录，不硬凑。往后拦到你面前的大事会逐件记在这里。' };
    }
    return { changed: false, currentLineYuan: cur, lastChange: null,
      stats: null, counterfactual: null, history: [],
      historyCap: _gvReviewHistoryCap(0),
      note: '这条线还没调过，一直是满 ' + _gvMoney(cur) + ' 算大事，没有改线后的事可复盘。' };
  }
  var change = last && (!review || last.day >= review.day) ? last
    : { day: review.day, oldLineYuan: review.oldLineYuan,
        newLineYuan: review.newLineYuan,
        approve: review.approve, oppose: review.oppose };
  var head = _gvDateTxt(change.day) + '董事会把大事金额线从 ' + _gvMoney(change.oldLineYuan) +
    ' 调到 ' + _gvMoney(change.newLineYuan) + '。';
  if (!review) {
    /* 旧档改过线没记下这笔账：历次只摆最近这一次的
     * 日子、两条线与票数，拦下 / 放行暂无，更早几次
     * 不补造。 */
    var only = (last && last.newLineYuan === cur && last.oldLineYuan !== last.newLineYuan)
      ? [_gvReviewEntry({ day: last.day, oldLineYuan: last.oldLineYuan,
          newLineYuan: last.newLineYuan, approve: last.approve,
          oppose: last.oppose, recorded: false }, true)]
      : [];
    return { changed: true, currentLineYuan: cur, lastChange: change,
      stats: null, counterfactual: null, history: only,
      historyCap: _gvReviewHistoryCap(only.length),
      note: head + '改线后有几件大事拦到你面前、你亲手放行了几件，当时没记下，暂无；' +
        '往后拦到你面前的大事会逐件记在这里，再回头看这条线调得合不合用。' };
  }
  /* 最近一次的看法与先前一字不变（lastChange / stats /
   * counterfactual / note），历次账另挂 history。 */
  var current = _gvReviewEntry(review, true);
  var history = _gvReviewPastClean(g, review).map(function (r) {
    return _gvReviewEntry(r, false);
  });
  history.push(current);
  return { changed: true, currentLineYuan: cur, lastChange: change,
    stats: current.stats, counterfactual: current.counterfactual,
    history: history, historyCap: _gvReviewHistoryCap(history.length),
    note: current.note };
}

/* ---- 历次改线复盘导出一份留底（v2.73） ----
 * 把历次复盘账（含最近一次，从早到晚）抄成一份可以
 * 整段复制的内容：表格逐次逐格列清（日子、两条线、
 * 票数、拦下 / 放行 / 日常事三笔数与类别分布、若仍
 * 按旧线的对照、说明），文字逐次念清。数全走上面同
 * 一份评估，与董事会卡上摆的对平；当时没记下的那一
 * 次三笔数与对照标暂无，不拿零冒充。没改过线、旧档
 * 没记下时表格只有表头、文字明说暂无，不补造。只读
 * 抄写：不花钱、不改记录、不落键。另可存成一份真文
 * 件带走（表格打头带个记号，表格软件打开时中文不
 * 乱；文件名带上今天的日子）；存不了文件明说，请整
 * 段复制留底，不崩。纯的那几支只算内容与文件名，谁
 * 都能测；真存的那支才碰存文件的本事。 */
function _gvCsvCell(text) {
  var s = String(text == null ? '' : text);
  /* 文字格以 = + - @ | % 打头时加个记号，表格软件打开只当
   * 文字看、不当公式算；前导空白/全角空格/BOM 后跟公式符
   * 同样防（表格软件会先剥空白再认公式）；数字本身照旧。
   * v3.41 B 组补：零宽/控制字符打头、全角公式符（＝＋－＠）
   * 打头同样加记号，剥掉不可见字符后认公式的软件也挡住。 */
  if (typeof text === 'string' &&
      /^[\s\u3000\ufeff\u200b-\u200d\u2060\u0000-\u001f\u007f]*[=+\-@|%＝＋－＠]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function _gvReviewExportHeader() {
  var header = ['第几次改线', '改线日子', '记到哪天',
    '旧线（元）', '新线（元）', '赞成票', '反对票', '记账情形',
    '拦到你面前（件）', '亲手确认放行（件）', '没到新线当日常事代行（件）',
    '若还按旧线本会被拦下（件）', '若还按旧线本不会拦下（件）'];
  Object.keys(GV_REVIEW_KINDS).forEach(function (k) {
    header.push(GV_REVIEW_KINDS[k] + '拦下（件）',
      GV_REVIEW_KINDS[k] + '放行（件）',
      GV_REVIEW_KINDS[k] + '日常代行（件）');
  });
  header.push('说明');
  return header;
}
function _gvReviewExportRow(e, idx) {
  var row = [idx + 1, _gvDateTxt(e.day),
    e.untilDay != null ? _gvDateTxt(e.untilDay) : '眼下这条线',
    e.oldLineYuan, e.newLineYuan,
    e.approve != null ? e.approve : '暂无',
    e.oppose != null ? e.oppose : '暂无'];
  if (!e.recorded || !e.stats) {
    row.push('当时没记下，暂无');
    for (var i = 0; i < 5; i++) row.push('暂无');
    Object.keys(GV_REVIEW_KINDS).forEach(function () {
      row.push('暂无', '暂无', '暂无');
    });
  } else {
    var s = e.stats, cf = e.counterfactual;
    row.push(s.partial
      ? _gvDateTxt(s.sinceDay) + '才开始记，只算那天起'
      : '改线后一直记着');
    row.push(s.blocked.total, s.confirmed.total, s.passedDaily.total,
      cf ? cf.wouldHaveBlockedUnderOld : '暂无',
      cf ? cf.wouldNotHaveBlockedUnderOld : '暂无');
    s.byKind.forEach(function (k) {
      row.push(k.blocked, k.confirmed, k.passedDaily);
    });
  }
  row.push(e.note || '');
  return row;
}
function _gvReviewExportTextLines(review) {
  var history = review.history || [];
  var lines = ['董事会历次改线复盘（共 ' + history.length + ' 次' +
    (history.length ? '，含最近一次' : '') + '）'];
  if (!history.length) {
    lines.push(review.note);
    return lines;
  }
  history.forEach(function (e, idx) {
    lines.push('第 ' + (idx + 1) + ' 次：' + _gvDateTxt(e.day) + '董事会把大事金额线从 ' + _gvMoney(e.oldLineYuan) +
      ' 调到 ' + _gvMoney(e.newLineYuan) +
      (e.approve != null && e.oppose != null
        ? '（赞成 ' + e.approve + '、反对 ' + e.oppose + '）'
        : '（票数暂无）') +
      (e.untilDay != null ? '，记到' + _gvDateTxt(e.untilDay) : '，是眼下这条线') + '。');
    if (!e.recorded || !e.stats) {
      lines.push('改线后有几件大事拦到你面前、你亲手放行了几件，当时没记下，暂无。');
      return;
    }
    var s = e.stats, cf = e.counterfactual;
    var line = (s.partial
        ? '这笔账' + _gvDateTxt(s.sinceDay) + '才开始记，只算那天起的：' : '改线后') +
      '拦到你面前 ' + s.blocked.total + ' 件' +
      (s.blocked.total ? '（' + _gvReviewKindText(s.blocked) + '）' : '') +
      '，你亲手确认放行 ' + s.confirmed.total + ' 件' +
      (s.confirmed.total ? '（' + _gvReviewKindText(s.confirmed) + '）' : '') +
      '，没到新线当日常事代行 ' + s.passedDaily.total + ' 件' +
      (s.passedDaily.total ? '（' + _gvReviewKindText(s.passedDaily) + '）' : '') + '。';
    if (cf && cf.raised) {
      line += cf.wouldHaveBlockedUnderOld
        ? '若还按旧线 ' + _gvMoney(e.oldLineYuan) + '，有 ' + cf.wouldHaveBlockedUnderOld + ' 件本会被拦下。'
        : '若还按旧线 ' + _gvMoney(e.oldLineYuan) + '，还没有哪件是旧线会拦、新线放过去的。';
    } else if (cf) {
      line += cf.wouldNotHaveBlockedUnderOld
        ? '若还按旧线 ' + _gvMoney(e.oldLineYuan) + '，拦下的里面有 ' +
          cf.wouldNotHaveBlockedUnderOld + ' 件本不会拦到你面前，是线压低后才拦下的。'
        : '若还按旧线 ' + _gvMoney(e.oldLineYuan) + '，还没有哪件是线压低后才多拦下的。';
    }
    lines.push(line);
  });
  return lines;
}
function governanceMajorLineReviewExport(format) {
  var fmt = format == null ? 'csv' : String(format);
  if (fmt !== 'csv' && fmt !== 'text') {
    return { ok: false,
      reason: '导出要说清抄成表格还是文字，眼下这两种都能抄，记录本身不动。' };
  }
  var review = governanceMajorLineReview();
  var history = review.history || [];
  var content;
  if (fmt === 'csv') {
    var lines = [_gvReviewExportHeader().map(_gvCsvCell).join(',')];
    history.forEach(function (e, idx) {
      lines.push(_gvReviewExportRow(e, idx).map(_gvCsvCell).join(','));
    });
    content = lines.join('\n');
  } else {
    content = _gvReviewExportTextLines(review).join('\n');
  }
  return {
    ok: true, format: fmt, count: history.length,
    rowCount: history.length, historyCap: review.historyCap,
    content: content,
    filename: '董事会改线复盘' + (fmt === 'csv' ? '.csv' : '.txt'),
    note: history.length
      ? '抄好了：历次改线复盘共 ' + history.length +
        ' 次（含最近一次）都在里面，整段复制就能留底。抄这份不花钱，记录本身不动。'
      : '眼下没有记下的改线复盘，这份' +
        (fmt === 'csv' ? '只有表头' : '明说暂无') +
        '；抄这份不花钱，记录本身不动。',
  };
}
/* 董事会卡上眼下摆不摆抄好的那一份、摆哪一种：只换
 * 这一页的看法，不进存档、不动账。 */
var _gvReviewExportShown = null;
function gvShowMajorLineReviewExport(format) {
  if (format == null || format === '' || format === 'hide') {
    _gvReviewExportShown = null;
    return { ok: true, format: null,
      note: '抄好的那一份收起来了，记录照旧留着。' };
  }
  var exp = governanceMajorLineReviewExport(format);
  if (!exp.ok) return exp;
  _gvReviewExportShown = exp.format;
  return exp;
}
function _gvReviewFileDate(dateStr) {
  if (typeof dateStr === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  try {
    if (typeof gameDate === 'function') {
      var dt = gameDate(_gvToday());
      if (dt && typeof dt.getFullYear === 'function') {
        var mm = String(dt.getMonth() + 1);
        var dd = String(dt.getDate());
        return dt.getFullYear() + '-' +
          (mm.length < 2 ? '0' + mm : mm) + '-' +
          (dd.length < 2 ? '0' + dd : dd);
      }
    }
  } catch (e) {}
  var now = new Date();
  var m2 = String(now.getMonth() + 1);
  var d2 = String(now.getDate());
  return now.getFullYear() + '-' +
    (m2.length < 2 ? '0' + m2 : m2) + '-' +
    (d2.length < 2 ? '0' + d2 : d2);
}
/* 存成一份文件的样子：抄内容走上面同一支导出，这里
 * 只管起名与防乱码的记号。 */
function governanceMajorLineReviewDownloadFile(format, dateStr) {
  var exp = governanceMajorLineReviewExport(format);
  if (!exp.ok) return exp;
  var isCsv = exp.format === 'csv';
  return {
    ok: true, format: exp.format, count: exp.count,
    rowCount: exp.rowCount, historyCap: exp.historyCap,
    filename: '董事会改线复盘-' + _gvReviewFileDate(dateStr) +
      (isCsv ? '.csv' : '.txt'),
    /* 表格文件打头带个记号，表格软件打开时中文不乱 */
    content: isCsv ? '\ufeff' + exp.content : exp.content,
    mimeType: isCsv ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8',
    note: exp.count
      ? '历次改线复盘共 ' + exp.count +
        ' 次（含最近一次），存成一份文件带走；存文件不花钱，记录本身不动。'
      : '眼下没有记下的改线复盘，这份文件' +
        (isCsv ? '只有表头' : '明说暂无') +
        '；存文件不花钱，记录本身不动。',
  };
}
function _gvDownloadPick(opts, name) {
  if (opts && Object.prototype.hasOwnProperty.call(opts, name)) {
    return opts[name];
  }
  try {
    if (name === 'document' &&
        typeof document !== 'undefined') return document;
    if (name === 'Blob' && typeof Blob !== 'undefined') return Blob;
    if (name === 'URL' && typeof URL !== 'undefined') return URL;
    if (typeof window !== 'undefined' && window) return window[name];
  } catch (e) {}
  return null;
}
/* 真存成一份文件带走：存不了返回 false，由上头明说、
 * 请整段复制留底，不崩，记录本身不动。 */
function _gvTryDownloadFile(file, opts) {
  var url = null;
  var link = null;
  try {
    var doc = _gvDownloadPick(opts, 'document');
    var BlobCtor = _gvDownloadPick(opts, 'Blob');
    var urlApi = _gvDownloadPick(opts, 'URL');
    if (!doc || typeof doc.createElement !== 'function' ||
        typeof BlobCtor !== 'function' || !urlApi ||
        typeof urlApi.createObjectURL !== 'function') {
      return false;
    }
    url = urlApi.createObjectURL(
      new BlobCtor([file.content], { type: file.mimeType }));
    link = doc.createElement('a');
    link.href = url;
    link.download = file.filename;
    if (link.style) link.style.display = 'none';
    if (doc.body && typeof doc.body.appendChild === 'function') {
      doc.body.appendChild(link);
    }
    link.click();
    if (link.parentNode &&
        typeof link.parentNode.removeChild === 'function') {
      link.parentNode.removeChild(link);
    } else if (typeof link.remove === 'function') {
      link.remove();
    }
    link = null;
    if (typeof urlApi.revokeObjectURL === 'function') {
      var revoke = function () {
        try { urlApi.revokeObjectURL(url); } catch (e) {}
      };
      if (typeof setTimeout === 'function') setTimeout(revoke, 1000);
      else revoke();
    }
    return true;
  } catch (e) {
    try {
      if (link && link.parentNode &&
          typeof link.parentNode.removeChild === 'function') {
        link.parentNode.removeChild(link);
      }
    } catch (e2) {}
    return false;
  }
}
function governanceDownloadMajorLineReview(format, opts) {
  var file = governanceMajorLineReviewDownloadFile(format,
    opts && opts.date);
  if (!file.ok) return file;
  var out = {
    format: file.format, count: file.count,
    rowCount: file.rowCount, historyCap: file.historyCap,
    filename: file.filename, content: file.content,
  };
  if (!_gvTryDownloadFile(file, opts)) {
    out.ok = false;
    out.reason = '眼下这台机器存不了文件，先把历次改线复盘' +
      '整段复制留底，记录本身不动。';
    return out;
  }
  out.ok = true;
  out.note = file.count
    ? '存好了：历次改线复盘共 ' + file.count +
      ' 次（含最近一次）已经存成「' + file.filename +
      '」带走。存文件不花钱，记录本身不动。'
    : '存好了：眼下没有记下的改线复盘，「' + file.filename + '」' +
      (file.format === 'csv' ? '只有表头' : '明说暂无') +
      '。存文件不花钱，记录本身不动。';
  return out;
}

/* ================= 3) 监事会 ================= */
function gvEstablishSupervisory() {
  if (_gvSup()) return { ok: false, reason: '监事会已经立起来了。' };
  var total = GV_PARAMS.supSetupCost + GV_PARAMS.supMonthlyCost;
  var cash = _gvCash();
  if (cash == null || cash < total) {
    return { ok: false, reason: '账上现金不够：立监事会连首月运营费要 ' + _gvMoney(total) + '，账上只有 ' + _gvMoney(cash) + '。' };
  }
  if (!_gvSpend(total, '立监事会与首月运营费', 'supervisory-setup')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var g = _gvEnsure();
  var day = _gvToday();
  g.supervisory = { establishedDay: day, monthlyYuan: GV_PARAMS.supMonthlyCost,
    nextPayDay: day + GV_PARAMS.payEveryDays, nextCheckDay: day, lastCheckDay: null,
    checksHeld: 0, findings: [], reports: [] };
  _gvLog(g, '监事会立起来了，三位监事到岗，往后定期翻财务与关联往来的账。');
  _gvBump();
  return { ok: true, cost: total, monthlyYuan: GV_PARAMS.supMonthlyCost };
}
/* 只读现查的问题（不编数）：关联往来未了结、欠费、借债压现金。
 * 审计/内控那边的事不在这里重复立项。 */
function _gvFindIssues() {
  var st = _gvState();
  var issues = [];
  var founder = (st && st.founder && typeof st.founder === 'object') ? st.founder : null;
  var related = [];
  if (founder) {
    ['related', 'relatedWarnings'].forEach(function (k) {
      if (Array.isArray(founder[k])) related = related.concat(founder[k]);
    });
  }
  var open = related.filter(function (r) {
    if (!r || typeof r !== 'object') return false;
    var s = String(r.status || '');
    return !/已结|已处理|已整改|已关闭|已拦截/.test(s);
  });
  if (open.length) {
    var amt = open.reduce(function (n, r) { return n + Math.abs(_gvNum(r.amountYuan) || 0); }, 0);
    issues.push({ kind: 'related', title: '关联往来有 ' + open.length + ' 笔没了结',
      detail: '创始人与公司之间的往来还有 ' + open.length + ' 笔没给说法' +
        (amt ? '，涉及 ' + _gvMoney(amt) : '') + '，合同与定价要补齐。',
      fixCost: _gvClamp(15000 + Math.round(amt * 0.02 / 100) * 100, 15000, 80000) });
  }
  var g = _gvPeek();
  var digitalArrears = (st && st.digital && _gvNum(st.digital.arrears) > 0) ? Math.round(st.digital.arrears) : 0;
  var arrears = Math.round((g && g.arrears) || 0) + digitalArrears;
  if (arrears > 0) {
    issues.push({ kind: 'arrears', title: '有 ' + _gvMoney(arrears) + ' 欠费没付',
      detail: '欠费挂在账上，供应商与合作方都看得见。整改费是请人把欠账理清的钱，欠费本身另行补交，不重复算。',
      fixCost: 5000 });
  }
  var cash = _gvCash();
  var loan = (st && st.money) ? _gvNum(st.money.loan) : null;
  if (cash != null && loan != null && loan > 0 && loan > cash * 2) {
    issues.push({ kind: 'debt', title: '借款压得比现金还重',
      detail: '账上现金 ' + _gvMoney(cash) + '，借款 ' + _gvMoney(loan) + '，还款安排要摆到桌面上说清。',
      fixCost: 20000 });
  }
  return issues;
}
/* 监事会查账：真扣查账费，报告留档；查出的问题立整改（同类未整改的
 * 不重复立）。没到定期查账的日子不能提前翻。 */
function gvRunSupervisoryCheck() {
  var s = _gvSup();
  if (!s) return { ok: false, reason: '先立监事会，才有人翻账。' };
  var day = _gvToday();
  if (s.lastCheckDay != null && day < s.nextCheckDay) {
    return { ok: false, reason: '上次查账刚过没多久，下次定期查账在' + _gvDateTxt(s.nextCheckDay) + '（还剩 ' + (s.nextCheckDay - day) + ' 天）。' };
  }
  var cost = GV_PARAMS.supCheckCost;
  var cash = _gvCash();
  if (cash == null || cash < cost) {
    return { ok: false, reason: '账上现金不够：监事会翻一次账要 ' + _gvMoney(cost) + '，账上只有 ' + _gvMoney(cash) + '。' };
  }
  var issues = _gvFindIssues();
  if (!_gvSpend(cost, '监事会定期查账', 'supervisory-check')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var g = _gvEnsure();
  var added = [];
  issues.forEach(function (it) {
    var dup = g.supervisory.findings.some(function (f) { return f && f.kind === it.kind && f.status === 'open'; });
    if (dup) return;
    g.seq += 1;
    var f = { id: 'gvf-' + g.seq, kind: it.kind, title: it.title, detail: it.detail,
      fixCost: it.fixCost, status: 'open', foundDay: day, fixedDay: null };
    g.supervisory.findings.push(f);
    added.push(f);
  });
  var openCount = _gvOpenFindings().length;
  var report = { day: day, cost: cost, found: added.map(function (f) { return f.id; }),
    text: added.length
      ? '监事会查完账，查出 ' + added.length + ' 个问题：' + added.map(function (f) { return f.title; }).join('；') + '。整改一项项来。'
      : (openCount
        ? '监事会查完账，这次没添新问题，先前 ' + openCount + ' 个问题还等着整改。'
        : '监事会查完账，财务与关联往来都干净，没有要整改的问题。') };
  g.supervisory.reports.push(report);
  if (g.supervisory.reports.length > 40) g.supervisory.reports.splice(0, g.supervisory.reports.length - 40);
  g.supervisory.lastCheckDay = day;
  g.supervisory.nextCheckDay = day + GV_PARAMS.supCheckEveryDays;
  g.supervisory.checksHeld = (g.supervisory.checksHeld || 0) + 1;
  _gvLog(g, report.text);
  _gvBump();
  return { ok: true, cost: cost, day: day, findings: added, openCount: openCount,
    nextCheckDay: g.supervisory.nextCheckDay, text: report.text };
}
/* 整改：真扣整改费，问题销账；钱不够问题原样留着。 */
function gvFixFinding(findingId) {
  var s = _gvSup();
  if (!s) return { ok: false, reason: '还没有监事会。' };
  var f = (Array.isArray(s.findings) ? s.findings : []).filter(function (x) { return x && x.id === findingId; })[0] || null;
  if (!f) return { ok: false, reason: '没有这个问题。' };
  if (f.status !== 'open') return { ok: false, reason: '这个问题已经整改完了。' };
  var cash = _gvCash();
  if (cash == null || cash < f.fixCost) {
    return { ok: false, reason: '账上现金不够：整改「' + f.title + '」要 ' + _gvMoney(f.fixCost) + '，账上只有 ' + _gvMoney(cash) + '。' };
  }
  if (!_gvSpend(f.fixCost, '监事会整改：' + f.title, 'fix-' + f.id)) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  var g = _gvEnsure();
  var rec = g.supervisory.findings.filter(function (x) { return x && x.id === findingId; })[0];
  rec.status = 'fixed';
  rec.fixedDay = _gvToday();
  _gvLog(g, '整改完了：「' + rec.title + '」，花了 ' + _gvMoney(rec.fixCost) + '，监事会销了账。');
  _gvBump();
  return { ok: true, findingId: findingId, cost: rec.fixCost, openCount: _gvOpenFindings().length };
}

/* ================= 4) 治理好坏 → 融资与估值（单一出口，封顶） ================= */
function gvScore() {
  var g = _gvPeek();
  if (!g || (!g.board && !g.supervisory)) return { started: false, score: 0, parts: [] };
  var day = _gvToday();
  var parts = [];
  var score = 0;
  if (g.board) {
    score += 25; parts.push('董事会立起来了');
    var ind = _gvSeats().filter(function (s) { return s && s.type === 'independent'; }).length;
    var indPts = [0, 15, 25, 30][Math.min(ind, 3)];
    score += indPts;
    if (ind) parts.push('独立董事 ' + ind + ' 位在座');
    if (day >= g.board.termEndDay) { score -= 10; parts.push('董事会任期已满还没改选'); }
    else if (g.board.lastMeetingDay != null && day <= g.board.nextMeetingDay) { score += 10; parts.push('董事会按季度开会'); }
    else if (g.board.lastMeetingDay == null && day <= g.board.nextMeetingDay) { score += 5; parts.push('董事会还没开过会'); }
    else parts.push('董事会开会拖过了季度');
  }
  if (g.supervisory) {
    score += 20; parts.push('监事会立起来了');
    if (g.supervisory.lastCheckDay != null && day <= g.supervisory.nextCheckDay + 30) { score += 5; parts.push('监事会按期查账'); }
  }
  var open = _gvOpenFindings().length;
  if (open) { score -= Math.min(20, open * 10); parts.push('有 ' + open + ' 个问题等着整改'); }
  if ((g.arrears || 0) > 0) { score -= 10; parts.push('独董薪水或监事会运营费欠着'); }
  return { started: true, score: _gvClamp(Math.round(score), 0, 100), parts: parts };
}
/* 唯一出口：银行与投资人只读这里。没动手时 rateBp 0、倍率 1，零变化；
 * 治理越齐整，借钱越便宜、估值越被看好，封顶不许过头。 */
function governanceFinanceEffect() {
  var s = gvScore();
  if (!s.started) {
    return { started: false, score: 0, rateBp: 0, valuationMult: 1,
      text: '董事会与监事会还没立起来，银行与投资人照旧看账面说话。' };
  }
  var rateBp = _gvClamp(Math.round((55 - s.score) * 0.8), -30, 20);
  var valuationMult = Math.round(_gvClamp(1 + (s.score - 55) * 0.0007, 0.99, 1.03) * 10000) / 10000;
  var text = rateBp < 0
    ? '公司治理齐整，银行与投资人看得放心：借钱利率有望低约 ' + (Math.abs(rateBp) / 100).toFixed(2) + ' 个百分点，估值也更被看好。'
    : rateBp > 0
      ? '公司治理还没齐整，银行与投资人心里没底：借钱利率可能高约 ' + (rateBp / 100).toFixed(2) + ' 个百分点。把独立董事请齐、监事会立起来、问题整改完，会好很多。'
      : '公司治理中规中矩，银行与投资人照账面说话。';
  return { started: true, score: s.score, rateBp: rateBp, valuationMult: valuationMult, text: text };
}

/* ================= 总览 / 欠费 / 日界推进 ================= */
function gvOverview() {
  var g = _gvPeek();
  var b = _gvBoard();
  var s = _gvSup();
  var day = _gvToday();
  var eq = _gvEquity();
  var seats = _gvSeats().map(function (seat) {
    return { id: seat.id, type: seat.type, typeLabel: GV_SEAT_LABEL[seat.type] || seat.type,
      name: seat.name, vacant: !!seat.vacant,
      annualYuan: seat.annualYuan || null, monthlyYuan: seat.monthlyYuan || null,
      sinceDay: seat.sinceDay || null, nextPayDay: seat.nextPayDay || null };
  });
  var seatedIds = {};
  seats.forEach(function (seat) { if (seat.type === 'independent') seatedIds[seat.id] = 1; });
  var candidates = GV_CANDIDATES.filter(function (c) { return !seatedIds['ind-' + c.id]; })
    .map(function (c) {
      return { id: c.id, name: c.name, from: c.from, annualYuan: c.annualYuan,
        monthlyYuan: Math.round(c.annualYuan / 12) };
    });
  var proposals = (g && Array.isArray(g.proposals)) ? g.proposals : [];
  return {
    started: !!g,
    equity: eq,
    majorLineYuan: governanceMajorLineYuan(),
    majorLine: { yuan: governanceMajorLineYuan(),
      minYuan: GV_MAJOR_LINE_MIN_YUAN, maxYuan: GV_MAJOR_LINE_MAX_YUAN,
      canPropose: !!b,
      pending: proposals.filter(function (p) {
        return p && p.kind === 'majorline' && p.status === 'pending'; })[0] || null,
      hist: (g && Array.isArray(g.majorLineHist)) ? g.majorLineHist.slice(-6).reverse() : [],
      review: governanceMajorLineReview() },
    board: b ? { establishedDay: b.establishedDay, termEndDay: b.termEndDay,
      termExpired: day >= b.termEndDay, termDaysLeft: Math.max(0, b.termEndDay - day),
      nextMeetingDay: b.nextMeetingDay, meetingOverdue: day > b.nextMeetingDay,
      lastMeetingDay: b.lastMeetingDay, meetingsHeld: b.meetingsHeld || 0, seats: seats } : null,
    candidates: b ? candidates : [],
    pendingProposals: proposals.filter(function (p) { return p && p.status === 'pending'; }),
    decidedProposals: proposals.filter(function (p) { return p && p.status !== 'pending'; }).slice(-8).reverse(),
    meetings: (g && Array.isArray(g.meetings)) ? g.meetings.slice(-4).reverse() : [],
    supervisory: s ? { establishedDay: s.establishedDay, monthlyYuan: s.monthlyYuan,
      nextCheckDay: s.nextCheckDay, checkDue: day >= s.nextCheckDay,
      lastCheckDay: s.lastCheckDay, checksHeld: s.checksHeld || 0,
      openFindings: _gvOpenFindings(),
      reports: (Array.isArray(s.reports) ? s.reports.slice(-4).reverse() : []) } : null,
    arrears: g ? Math.round(g.arrears || 0) : 0,
    finance: governanceFinanceEffect(),
    scoreParts: gvScore().parts,
    log: (g && Array.isArray(g.log)) ? g.log.slice(-6).reverse() : []
  };
}
function gvPayArrears() {
  var g = _gvPeek();
  if (!g || !(g.arrears > 0)) return { ok: false, reason: '没有欠着的薪水与运营费。' };
  var cash = _gvCash();
  var pay = Math.min(Math.round(g.arrears), Math.max(0, Math.floor(cash || 0)));
  if (pay <= 0) return { ok: false, reason: '账上没钱补交，先回款再说。' };
  if (!_gvSpend(pay, '补交独立董事薪水与监事会运营费欠费', 'arrears')) {
    return { ok: false, reason: '这笔钱没付出去，先看看账上现金。' };
  }
  g.arrears = Math.round(g.arrears) - pay;
  _gvLog(g, '补交了 ' + _gvMoney(pay) + ' 欠费' + (g.arrears > 0 ? '，还欠 ' + _gvMoney(g.arrears) + '。' : '，欠费清了。'));
  _gvBump();
  return { ok: true, paid: pay, arrears: g.arrears };
}
/* 日界推进：独董月薪、监事会运营费到月真扣（跨多月一次补齐，付不齐
 * 记欠费）；会议、查账、改选到期只提醒不自动开（开会查账要玩家亲手
 * 点）。幂等：同一天重复调不重复扣。没落键直接返回，零变化。 */
function governanceV250Tick(day) {
  var g = _gvPeek();
  if (!g) return { changed: false, reason: 'not-started' };
  day = (_gvNum(day) != null) ? Math.round(day) : _gvDay();
  var last = (_gvNum(g.lastDay) != null) ? Math.round(g.lastDay) : day;
  if (day <= last) return { changed: false, reason: 'already' };
  var events = [];
  var due = 0;
  /* 到期几期一次算清（与逐月推进同口径）：付薪日子被写坏
   * 成很早的日子时，也不逐期空转。月薪只认正数，写坏的
   * 不抵扣别人的费用。 */
  var settlePay = function (holder) {
    if (!holder || _gvNum(holder.nextPayDay) == null ||
        holder.nextPayDay > day) return;
    var periods = Math.floor((day - holder.nextPayDay) /
      GV_PARAMS.payEveryDays) + 1;
    var monthly = Math.max(0, Math.round(_gvNum(holder.monthlyYuan) || 0));
    due += monthly * periods;
    holder.nextPayDay += periods * GV_PARAMS.payEveryDays;
  };
  _gvSeats().forEach(function (seat) {
    if (seat && seat.type === 'independent') settlePay(seat);
  });
  if (g.supervisory) settlePay(g.supervisory);
  due = Math.round(due);
  var paid = 0;
  if (due > 0) {
    var cash = _gvCash();
    paid = Math.min(due, Math.max(0, Math.floor(cash || 0)));
    if (paid > 0 && !_gvSpend(paid, '独立董事薪水与监事会运营费', 'monthly')) paid = 0;
    if (paid < due) {
      g.arrears = Math.round(g.arrears || 0) + (due - paid);
      events.push('独立董事薪水与监事会运营费没付齐，欠下 ' + _gvMoney(due - paid) + '，先补交再说。');
    }
  }
  if (g.board && last < g.board.termEndDay && day >= g.board.termEndDay) {
    events.push('这一届董事会任期满了，要开股东会改选，改选前不能表决。');
  } else if (g.board && last <= g.board.nextMeetingDay && day > g.board.nextMeetingDay) {
    events.push('董事会季度例会到期了，桌上' +
      ((g.proposals || []).some(function (p) { return p && p.status === 'pending'; }) ? '还有议案等着表决。' : '没有议案，也该听听经营汇报。'));
  }
  if (g.supervisory && g.supervisory.lastCheckDay != null &&
      last < g.supervisory.nextCheckDay && day >= g.supervisory.nextCheckDay) {
    events.push('监事会到定期查账的日子了。');
  }
  g.lastDay = day;
  events.forEach(function (t) { _gvLog(g, t); });
  _gvBump();
  return { changed: true, day: day, days: day - last, due: due, paid: paid,
    arrears: Math.round(g.arrears || 0), events: events };
}
/* 读档后自愈：残缺字段清掉/补齐，合法记录原样保留；没这个键什么都不做。 */
function governanceRestore() {
  var st = _gvState();
  if (!st || !st.governance) return false;
  if (typeof st.governance !== 'object' || Array.isArray(st.governance)) { delete st.governance; return true; }
  var g = st.governance;
  if (g.board && (typeof g.board !== 'object' || Array.isArray(g.board) || !Array.isArray(g.board.seats))) g.board = null;
  if (g.board) {
    g.board.seats = g.board.seats.filter(function (s) {
      if (!(s && typeof s === 'object' && GV_SEAT_LABEL[s.type] && s.name)) return false;
      /* 独立董事只认候选人名单上的人：认不出的席位整席清掉，
       * 免得残缺档里负数/天价月薪抵扣费用或造出天价欠费。 */
      if (s.type === 'independent' && !_gvCandidate(s.candidateId)) return false;
      return true;
    }).map(function (s) {
      if (s.type === 'independent') {
        var cand = _gvCandidate(s.candidateId);
        s.annualYuan = cand.annualYuan;
        s.monthlyYuan = Math.round(cand.annualYuan / 12);
        if (_gvNum(s.nextPayDay) == null || s.nextPayDay < 0) {
          s.nextPayDay = _gvDay() + GV_PARAMS.payEveryDays;
        }
      }
      return s;
    });
    if (!g.board.seats.some(function (s) { return s.type === 'founder'; })) g.board = null;
    else {
      if (_gvNum(g.board.termEndDay) == null) g.board.termEndDay = _gvDay() + GV_PARAMS.boardTermDays;
      if (_gvNum(g.board.nextMeetingDay) == null) g.board.nextMeetingDay = _gvDay() + GV_PARAMS.meetingEveryDays;
      if (_gvNum(g.board.meetingsHeld) == null) g.board.meetingsHeld = 0;
    }
  }
  if (g.supervisory && (typeof g.supervisory !== 'object' || Array.isArray(g.supervisory))) g.supervisory = null;
  if (g.supervisory) {
    var s = g.supervisory;
    /* 运营费是定额，写坏/写偏的都校回定额，不造天价欠费 */
    s.monthlyYuan = GV_PARAMS.supMonthlyCost;
    if (_gvNum(s.nextPayDay) == null || s.nextPayDay < 0) {
      s.nextPayDay = _gvDay() + GV_PARAMS.payEveryDays;
    }
    if (_gvNum(s.nextCheckDay) == null) s.nextCheckDay = _gvDay();
    if (!Array.isArray(s.findings)) s.findings = [];
    s.findings = s.findings.filter(function (f) {
      return f && typeof f === 'object' && f.id && f.title && _gvNum(f.fixCost) > 0 &&
        (f.status === 'open' || f.status === 'fixed');
    });
    if (!Array.isArray(s.reports)) s.reports = [];
    s.reports = s.reports.filter(function (r) { return r && typeof r === 'object' && r.text; }).slice(-40);
  }
  /* 改过的金额线随本域保存：合法的原样保留，写坏或越
   * 出可调区间的清掉、回退现行线；改线留档同样自愈。 */
  if (_gvMajorLineValid(g.majorLineYuan) == null) delete g.majorLineYuan;
  if (!Array.isArray(g.majorLineHist)) g.majorLineHist = [];
  g.majorLineHist = g.majorLineHist.filter(function (r) {
    return r && typeof r === 'object' && _gvNum(r.day) != null &&
      _gvMajorLineValid(r.newLineYuan) != null &&
      (typeof r.oldLineYuan === 'number' && isFinite(r.oldLineYuan) && r.oldLineYuan > 0);
  }).map(function (r) {
    r.oldLineYuan = Math.round(r.oldLineYuan);
    r.passed = !!r.passed;
    if (_gvNum(r.approve) == null) r.approve = 0;
    if (_gvNum(r.oppose) == null) r.oppose = 0;
    return r;
  }).slice(-40);
  /* 改线复盘账同样自愈：与眼下这条线对不上的整笔清掉
   * （防串档），旧档没这笔账不补、不编，评估那边明说暂无。
   * 历次账逐笔验、须与眼下这笔接得上才留（接不上的整
   * 段清掉），按上限留最近的；旧档只有最近一笔、没有
   * 历次账的，不在这里补键，评估只摆那一笔。 */
  if (g.majorLineReview != null) {
    var cleanReview = _gvReviewClean(g.majorLineReview);
    if (cleanReview) g.majorLineReview = _gvReviewFillVotes(g, cleanReview);
    else delete g.majorLineReview;
  }
  if (g.majorLineReviewPast != null) {
    var cleanPast = g.majorLineReview
      ? _gvReviewPastClean(g, g.majorLineReview) : [];
    if (cleanPast.length) g.majorLineReviewPast = cleanPast;
    else delete g.majorLineReviewPast;
  }
  if (!Array.isArray(g.proposals)) g.proposals = [];
  g.proposals = g.proposals.filter(function (p) {
    return p && typeof p === 'object' && p.id && GV_KINDS[p.kind] && p.title &&
      ['pending', 'approved', 'rejected'].indexOf(p.status) >= 0 &&
      (p.kind !== 'majorline' || _gvMajorLineValid(p.newLineYuan) != null);
  }).map(function (p) {
    p.amount = Math.max(0, Math.round(_gvNum(p.amount) || 0));
    if (p.kind === 'majorline') {
      p.amount = p.newLineYuan;
      if (!(typeof p.oldLineYuan === 'number' && isFinite(p.oldLineYuan) && p.oldLineYuan > 0)) {
        p.oldLineYuan = governanceMajorLineYuan();
      }
      p.oldLineYuan = Math.round(p.oldLineYuan);
    }
    p.major = gvIsMajor(p.kind, p.amount);
    if (!Array.isArray(p.votes)) p.votes = [];
    if (_gvNum(p.approve) == null) p.approve = 0;
    if (_gvNum(p.oppose) == null) p.oppose = 0;
    return p;
  });
  if (!Array.isArray(g.meetings)) g.meetings = [];
  g.meetings = g.meetings.filter(function (m) { return m && typeof m === 'object' && m.text; }).slice(-40);
  if (!Array.isArray(g.decisions)) g.decisions = [];
  g.decisions = g.decisions.filter(function (d) { return d && typeof d === 'object' && d.title; }).slice(-100);
  if (_gvNum(g.arrears) == null || g.arrears < 0) g.arrears = 0;
  if (_gvNum(g.lastDay) == null) g.lastDay = _gvDay();
  /* 序号接续：至少抬到现有议案/整改单号的最大后缀，序号
   * 写坏或议案被清掉几份时，新单号也不与旧的撞号。 */
  var maxSeq = 0;
  var scanSeq = function (id) {
    var m = /^gv[pf]-(\d+)$/.exec(String(id || ''));
    if (m) maxSeq = Math.max(maxSeq, +m[1]);
  };
  g.proposals.forEach(function (p) { scanSeq(p && p.id); });
  if (g.supervisory && Array.isArray(g.supervisory.findings)) {
    g.supervisory.findings.forEach(function (f) { scanSeq(f && f.id); });
  }
  if (_gvNum(g.seq) == null || g.seq < maxSeq) g.seq = maxSeq;
  if (!Array.isArray(g.log)) g.log = [];
  return true;
}

/* ================= 界面（集成组挂载：按钮 data-gv-* 由宿主页面接线） ================= */
/* 更早几次改线的复盘（最近一次已在上面摆着，这里只摆
 * 更早的，从近到远；只有最近一次时什么都不加）。文案
 * 只写那天董事会定了什么、后来几件大事拦到面前、放行
 * 了几件。 */
function _gvReviewPastHTML(review) {
  var past = (review && Array.isArray(review.history) ? review.history : [])
    .filter(function (e) { return e && !e.current; }).reverse();
  if (!past.length) return '';
  var row = function (e) {
    var h = '<div class="kvR"><span>' + _gvDateTxt(e.day) + '：金额线 ' +
      _gvMoney(e.oldLineYuan) + ' → ' + _gvMoney(e.newLineYuan) +
      (e.approve != null && e.oppose != null
        ? '（赞成 ' + e.approve + '、反对 ' + e.oppose + '）' : '（票数暂无）');
    if (!e.recorded || !e.stats) {
      return h + '。改线后有几件大事拦到你面前、你亲手放行了几件，当时没记下，暂无。</span></div>';
    }
    var s = e.stats, cf = e.counterfactual;
    h += '。' + (s.partial
        ? '这笔账' + _gvDateTxt(s.sinceDay) + '才开始记，只算那天起的：' : '改线后') +
      '拦到你面前 ' + s.blocked.total + ' 件' +
      (s.blocked.total ? '（' + _gvReviewKindText(s.blocked) + '）' : '') +
      '，你亲手确认放行 ' + s.confirmed.total + ' 件' +
      (s.confirmed.total ? '（' + _gvReviewKindText(s.confirmed) + '）' : '') +
      '，没到新线当日常事代行 ' + s.passedDaily.total + ' 件。';
    if (cf && cf.raised) {
      h += cf.wouldHaveBlockedUnderOld
        ? '若还按旧线 ' + _gvMoney(e.oldLineYuan) + '，有 ' + cf.wouldHaveBlockedUnderOld + ' 件本会被拦下。'
        : '若还按旧线 ' + _gvMoney(e.oldLineYuan) + '，还没有哪件是旧线会拦、新线放过去的。';
    } else if (cf) {
      h += cf.wouldNotHaveBlockedUnderOld
        ? '若还按旧线 ' + _gvMoney(e.oldLineYuan) + '，拦下的里面有 ' +
          cf.wouldNotHaveBlockedUnderOld + ' 件本不会拦到你面前，是线压低后才拦下的。'
        : '若还按旧线 ' + _gvMoney(e.oldLineYuan) + '，还没有哪件是线压低后才多拦下的。';
    }
    return h + '</span></div>';
  };
  var h = '<div style="font-size:12.5px;font-weight:800;margin-top:8px">更早的改线</div>' +
    past.slice(0, 3).map(row).join('');
  if (past.length > 3) {
    h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800;padding:10px 0;min-height:44px">' +
      '再早的改线（' + (past.length - 3) + ' 次，点开看，再点收起）</summary>' +
      past.slice(3).map(row).join('') + '</details>';
  }
  return h;
}
/* 历次改线复盘带走（v2.73）：接近记满时先明说还剩几
 * 次、更早的会被顶掉；还没接近什么都不摆。下载与摆
 * 出来整段复制两种都给，存不了会明说。文案只写这份
 * 账记了几次、怎么带走。 */
function _gvReviewExportHTML(review) {
  var history = (review && Array.isArray(review.history)) ? review.history : [];
  var cap = (review && review.historyCap) || _gvReviewHistoryCap(history.length);
  var h = '';
  if (cap.note) {
    h += '<div style="font-size:12.5px;font-weight:800;color:#FFD98A;line-height:1.7;margin-top:8px">' +
      _gvEsc(cap.note) + '</div>';
  }
  h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:6px">' +
    (history.length
      ? '历次改线复盘共 ' + history.length +
        ' 次（含最近一次），可以存成一份文件带走，也可以先摆出来整段复制留底。'
      : '眼下没有记下的改线复盘可带走：现在下载，表格只有表头，文字会明说暂无。') +
    '存文件不花钱，记录本身不动，存不了会明说请整段复制。</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' +
    '<button class="actBtn" style="min-height:44px" data-gv-review-download="csv">下载改线复盘（表格）</button>' +
    '<button class="actBtn" style="min-height:44px" data-gv-review-download="text">下载改线复盘（文字）</button>' +
    '<button class="actBtn" style="min-height:44px" data-gv-review-export="csv">导出改线复盘（表格）</button>' +
    '<button class="actBtn" style="min-height:44px" data-gv-review-export="text">导出改线复盘（文字）</button></div>';
  if (_gvReviewExportShown) {
    var exp = governanceMajorLineReviewExport(_gvReviewExportShown);
    if (exp.ok) {
      h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:8px">' +
        _gvEsc(exp.note) + '下面这份整段复制就能留底。</div>' +
        '<textarea readonly rows="8" style="width:100%;box-sizing:border-box;padding:6px;font-size:13px">' +
        _gvEsc(exp.content) + '</textarea>' +
        '<div style="margin-top:6px"><button class="actBtn" style="min-height:44px" ' +
        'data-gv-review-export="hide">收起这一份</button></div>';
    }
  }
  return h;
}
function governanceHTML() {
  var ov = gvOverview();
  var h = '<div class="miniCard glass" style="margin-top:12px"><h4>董事会</h4>';
  if (!ov.board) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      '眼下公司的大事都由你一个人拍板。立起董事会，创始人、投资人代表、员工代表坐到一张桌上，' +
      '再请独立董事把关；往后大额投资、或有承诺、收购、分红、股权变动都要先上会表决，通过了才能办。' +
      '眼下投资满 ' + _gvMoney(ov.majorLineYuan) + ' 算大事，这条线也得等董事会立起来、表决通过才能调。' +
      '银行与投资人也爱看这个：桌上有人把关，借钱与估值都好说话些。</div>' +
      '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:6px">' +
      '<b>改线复盘</b>：' + _gvEsc(ov.majorLine.review.note) + '</div>' +
      _gvReviewPastHTML(ov.majorLine.review) +
      _gvReviewExportHTML(ov.majorLine.review) +
      '<div style="margin-top:8px"><button class="actBtn blue" style="min-height:44px" data-gv-board="1">' +
      '立董事会 ' + _gvMoney(GV_PARAMS.boardSetupCost) + '</button></div>';
  } else {
    var b = ov.board;
    var eq = ov.equity;
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      '这一届董事会' + (b.termExpired ? '任期已满，要改选了，改选前不能表决。'
        : '任期还剩 ' + b.termDaysLeft + ' 天。') +
      (eq.founderPct != null
        ? '持股：创始人 ' + eq.founderPct + '%、投资人 ' + (eq.investorPct == null ? '暂无' : eq.investorPct + '%') +
          '、员工持股平台 ' + (eq.platformPct == null ? '暂无' : eq.platformPct + '%') + '。'
        : '持股暂无记录。') +
      '每季度开一次会，开会花 ' + _gvMoney(GV_PARAMS.meetingCost) + '；' +
      (b.meetingOverdue ? '这季度的会已经拖过了。' : '下次例会最迟' + _gvDateTxt(b.nextMeetingDay) + '。') + '</div>';
    h += b.seats.map(function (seat) {
      var right = seat.vacant ? '席位空着'
        : seat.type === 'independent'
          ? '年薪 ' + _gvMoney(seat.annualYuan) + '，每月发 ' + _gvMoney(seat.monthlyYuan) +
            ' <button class="actBtn" style="min-height:44px;margin-left:6px" data-gv-remove="' + _gvEsc(seat.id) + '">请他离席</button>'
          : '在座';
      return '<div class="kvR"><span><b>' + _gvEsc(seat.typeLabel) + '</b> ' + _gvEsc(seat.name) +
        '</span><span>' + right + '</span></div>';
    }).join('');
    if (ov.candidates.length) {
      h += '<div style="font-size:12.5px;font-weight:800;margin-top:8px">请独立董事</div>' +
        ov.candidates.map(function (c) {
          return '<div class="kvR"><span><b>' + _gvEsc(c.name) + '</b> <small style="color:var(--mut)">' +
            _gvEsc(c.from) + '；年薪 ' + _gvMoney(c.annualYuan) + ' 按月发</small></span>' +
            '<span><button class="actBtn" style="min-height:44px" data-gv-appoint="' + _gvEsc(c.id) + '">任命，首月 ' +
            _gvMoney(c.monthlyYuan) + '</button></span></div>';
        }).join('');
    } else {
      h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:8px">' +
        '能请的独立董事都请到了，桌边坐得满满当当；有人离席，这里会再空出位子来请新人。</div>';
    }
    if (b.termExpired) {
      h += '<div style="margin-top:8px"><button class="actBtn blue" style="min-height:44px" data-gv-reelect="1">' +
        '开股东会改选 ' + _gvMoney(GV_PARAMS.reelectCost) + '</button></div>';
    }
    /* 议案 */
    h += '<div style="font-size:12.5px;font-weight:800;margin-top:12px">上会议案</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center">' +
      '<select id="gvKind" style="min-height:44px">' +
      Object.keys(GV_KINDS).filter(function (k) { return k !== 'majorline'; }).map(function (k) {
        return '<option value="' + k + '">' + GV_KINDS[k].label + '</option>';
      }).join('') + '</select>' +
      '<input id="gvTitle" placeholder="要办什么事，如：收购邻街一家粉面馆" style="min-height:44px;flex:1;min-width:180px">' +
      '<input id="gvAmount" type="number" min="0" value="0" style="min-height:44px;width:130px">' +
      '<button class="actBtn" style="min-height:44px" data-gv-propose="1">把议案放上桌</button></div>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6;margin-top:4px">' +
      '金额填这件事要花的钱。收购、分红、股权变动无论多少都要表决；投资满 ' +
      _gvMoney(governanceMajorLineYuan()) + ' 也要表决，拆成几笔、近 30 天同类投资加起来满线同样要表决。通过后 ' + GV_PARAMS.approvalValidDays +
      ' 天内可执行，用过一次就作废。</div>';
    /* 大事金额线：现行线摆明，提议调整走同样的上会表决 */
    h += '<div style="font-size:12.5px;font-weight:800;margin-top:12px">大事金额线</div>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6;margin-top:4px">' +
      '眼下投资满 ' + _gvMoney(ov.majorLineYuan) + ' 算大事，要先上董事会表决。公司大了想把线抬高、' +
      '或想把关更严把线压低，都可以提议调整（只许在 ' + _gvMoney(ov.majorLine.minYuan) + ' 到 ' +
      _gvMoney(ov.majorLine.maxYuan) + ' 之间），开会表决通过才生效，没通过照旧。</div>' +
      (ov.majorLine.pending
        ? '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:6px">' +
          '「' + _gvEsc(ov.majorLine.pending.title) + '」已经放上桌了，等开会表决。</div>'
        : '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center">' +
          '<input id="gvMajorLine" type="number" min="' + ov.majorLine.minYuan + '" max="' +
          ov.majorLine.maxYuan + '" step="10000" value="' + ov.majorLineYuan +
          '" style="min-height:44px;width:150px">' +
          '<button class="actBtn" style="min-height:44px" data-gv-majorline="1">提议调整金额线</button></div>') +
      ov.majorLine.hist.map(function (r) {
        return '<div class="kvR"><span>' + _gvDateTxt(r.day) + '表决：金额线 ' + _gvMoney(r.oldLineYuan) +
          ' → ' + _gvMoney(r.newLineYuan) + '，' + (r.passed ? '通过，已生效' : '未通过，线没动') +
          '（赞成 ' + r.approve + '、反对 ' + r.oppose + '）</span></div>';
      }).join('') +
      '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:6px">' +
      '<b>改线复盘</b>：' + _gvEsc(ov.majorLine.review.note) + '</div>' +
      _gvReviewPastHTML(ov.majorLine.review) +
      _gvReviewExportHTML(ov.majorLine.review);
    if (ov.pendingProposals.length) {
      var pendingRow = function (p) {
        return '<div class="kvR"><span>待表决：「' + _gvEsc(p.title) + '」（' + GV_KINDS[p.kind].label +
          (p.amount ? '，' + _gvMoney(p.amount) : '') + '）</span></div>';
      };
      h += ov.pendingProposals.slice(0, 5).map(pendingRow).join('');
      if (ov.pendingProposals.length > 5) {
        h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800;padding:10px 0;min-height:44px">' +
          '其余待表决的议案（' + (ov.pendingProposals.length - 5) + ' 项，点开看，再点收起）</summary>' +
          ov.pendingProposals.slice(5).map(pendingRow).join('') + '</details>';
      }
    } else {
      h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
        '桌上没有待表决的议案。有大事要办，先在上面把议案放上桌，开会时一起表决。</div>';
    }
    h += '<div style="margin-top:8px"><button class="actBtn blue" style="min-height:44px" data-gv-meeting="1">' +
      '开董事会' + (ov.pendingProposals.length ? '表决 ' + ov.pendingProposals.length + ' 项议案' : '听经营汇报') +
      ' ' + _gvMoney(GV_PARAMS.meetingCost) + '</button></div>';
    var decidedCard = function (p) {
      return '<div style="border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:10px 12px;margin-top:8px">' +
        '<div style="font-weight:900">「' + _gvEsc(p.title) + '」' +
        (p.status === 'approved' ? '通过' : '未通过') +
        ' <small style="color:var(--mut)">赞成 ' + p.approve + '、反对 ' + p.oppose +
        (p.consumedDay ? ' · 已按此执行' : p.status === 'approved' ? ' · ' + _gvDateTxt(p.validUntilDay) + '前可执行' : '') +
        '</small></div>' +
        (p.votes || []).map(function (v) {
          return '<div class="kvR"><span>' + _gvEsc(GV_SEAT_LABEL[v.seatType] || v.seatType) + ' ' +
            _gvEsc(v.name) + '：' + (v.vote === 'approve' ? '赞成' : '反对') + '。' + _gvEsc(v.why) + '</span></div>';
        }).join('') + '</div>';
    };
    h += ov.decidedProposals.slice(0, 3).map(decidedCard).join('');
    if (ov.decidedProposals.length > 3) {
      h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800;padding:10px 0;min-height:44px">' +
        '更早表决过的议案（' + (ov.decidedProposals.length - 3) + ' 项，点开看谁赞成谁反对，再点收起）</summary>' +
        ov.decidedProposals.slice(3).map(decidedCard).join('') + '</details>';
    }
  }
  /* 监事会 */
  h += '<h4 style="margin-top:16px">监事会</h4>';
  if (!ov.supervisory) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      '请三位监事盯着财务与关联往来的账：你与公司之间的钱、欠着的费、借债压不压现金，' +
      '每季度翻一次，查出问题立整改。门店日常查账仍归审计风控中心，两边各查各的，不重复花钱。</div>' +
      '<div style="margin-top:8px"><button class="actBtn blue" style="min-height:44px" data-gv-sup="1">' +
      '立监事会 ' + _gvMoney(GV_PARAMS.supSetupCost + GV_PARAMS.supMonthlyCost) +
      '（含首月运营费，之后每月 ' + _gvMoney(GV_PARAMS.supMonthlyCost) + '）</button></div>';
  } else {
    var s = ov.supervisory;
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      '三位监事在岗，每月运营费 ' + _gvMoney(s.monthlyYuan) + '；每季度翻一次账，一次 ' +
      _gvMoney(GV_PARAMS.supCheckCost) + '。' +
      (s.lastCheckDay == null ? '还没查过账，随时可以请他们翻。'
        : s.checkDue ? '到定期查账的日子了。' : '下次查账在' + _gvDateTxt(s.nextCheckDay) + '。') +
      '门店日常查账仍归审计风控中心，两边各查各的。</div>' +
      '<div style="margin-top:8px"><button class="actBtn blue" style="min-height:44px" data-gv-check="1">' +
      '请监事会查账 ' + _gvMoney(GV_PARAMS.supCheckCost) + '</button></div>';
    if (s.openFindings.length) {
      var findingCard = function (f) {
        return '<div style="border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:10px 12px;margin-top:8px">' +
          '<div style="font-weight:900">' + _gvEsc(f.title) + '</div>' +
          '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _gvEsc(f.detail) + '</div>' +
          '<button class="actBtn" style="min-height:44px;margin-top:6px" data-gv-fix="' + _gvEsc(f.id) + '">' +
          '整改 ' + _gvMoney(f.fixCost) + '</button></div>';
      };
      h += s.openFindings.slice(0, 3).map(findingCard).join('');
      if (s.openFindings.length > 3) {
        h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800;padding:10px 0;min-height:44px">' +
          '其余等着整改的问题（' + (s.openFindings.length - 3) + ' 个，点开逐个整改，再点收起）</summary>' +
          s.openFindings.slice(3).map(findingCard).join('') + '</details>';
      }
    } else if (s.lastCheckDay != null) {
      h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:8px">' +
        '监事会翻过账了，眼下没有查出要整改的问题；到日子再请他们翻下一回。</div>';
    }
    h += s.reports.map(function (r) {
      return '<div class="kvR"><span>' + _gvDateTxt(r.day) + '查账：' + _gvEsc(r.text) + '</span></div>';
    }).join('');
  }
  if (ov.arrears > 0) {
    h += '<div style="font-size:12.5px;font-weight:800;color:#FF9D9D;line-height:1.7;margin-top:8px">' +
      '欠着 ' + _gvMoney(ov.arrears) + ' 独立董事薪水与监事会运营费。' +
      '<button class="actBtn" style="min-height:44px;margin-left:8px" data-gv-arrears="1">补交欠费</button></div>';
  }
  h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:10px">' +
    _gvEsc(ov.finance.text) + '</div>';
  h += '<div id="gvMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 digital.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.governanceOverview) {
      GAME.sel.governanceOverview = gvOverview;
      GAME.sel.governanceFinanceEffect = governanceFinanceEffect;
      GAME.sel.governanceMajorGate = governanceMajorGate;
      GAME.sel.governanceMajorExecuteGate = governanceMajorExecuteGate;
      GAME.sel.governanceMajorGateRollback = governanceMajorGateRollback;
      GAME.sel.governanceMajorGateCommit = governanceMajorGateCommit;
    }
    if (GAME.sel && !GAME.sel.governanceMajorLine) {
      GAME.sel.governanceMajorLine = governanceMajorLineYuan;
    }
    if (GAME.sel && !GAME.sel.governanceMajorLineReview) {
      GAME.sel.governanceMajorLineReview = governanceMajorLineReview;
    }
    if (GAME.sel && !GAME.sel.governanceMajorLineReviewExport) {
      GAME.sel.governanceMajorLineReviewExport =
        governanceMajorLineReviewExport;
    }
    if (GAME.sel && !GAME.sel.governanceMajorLineReviewDownloadFile) {
      GAME.sel.governanceMajorLineReviewDownloadFile =
        governanceMajorLineReviewDownloadFile;
    }
    if (GAME.sel && !GAME.sel.governanceDownloadMajorLineReview) {
      GAME.sel.governanceDownloadMajorLineReview =
        governanceDownloadMajorLineReview;
    }
    if (GAME.mut && !GAME.mut.governance) {
      GAME.mut.governance = { establishBoard: gvEstablishBoard,
        appointIndependent: gvAppointIndependent, removeIndependent: gvRemoveIndependent,
        reelectBoard: gvReelectBoard, propose: gvPropose, proposeMajorLine: gvProposeMajorLine,
        holdMeeting: gvHoldBoardMeeting,
        consumeMajor: gvConsumeMajor,
        rollbackMajorGate: governanceMajorGateRollback,
        commitMajorGate: governanceMajorGateCommit,
        establishSupervisory: gvEstablishSupervisory,
        runCheck: gvRunSupervisoryCheck, fixFinding: gvFixFinding, payArrears: gvPayArrears };
    }
    if (GAME.mut && GAME.mut.governance) {
      /* 历次改线复盘导出与存文件只读、不动账，挂在这里
       * 是为了董事会卡按钮直调后宿主照旧重渲染、失败时
       * 把明说的话显示给老板。 */
      if (!GAME.mut.governance.showMajorLineReviewExport) {
        GAME.mut.governance.showMajorLineReviewExport =
          gvShowMajorLineReviewExport;
      }
      if (!GAME.mut.governance.downloadMajorLineReview) {
        GAME.mut.governance.downloadMajorLineReview =
          governanceDownloadMajorLineReview;
      }
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/governance.js，建议放在 capital 与
 *    history 区块之后（只依赖 GAME，其余全守卫；持股只读
 *    GAME.state.capital.equityStruct，表决守卫调用 histRecord）。
 *    全局名：GV_PARAMS / GV_CANDIDATES / GV_KINDS / gv* 函数 /
 *    governanceMajorGate / governanceFinanceEffect /
 *    governanceMajorLineYuan / governanceMajorLineReview /
 *    governanceMajorLineReviewExport /
 *    governanceMajorLineReviewDownloadFile /
 *    governanceDownloadMajorLineReview /
 *    governanceV250Tick / governanceRestore / governanceHTML。
 *    改线复盘挂在 governanceHTML 的大事金额线一节里（hq
 *    已拼这张卡，不用另挂），历次导出与接近记满的提醒
 *    也在同一节；创始人那边判定口记账走
 *    gvNoteMajorLineGateEvent，守卫调用、缺席零变化。
 * 2) 日界 tick：在日界推进处调 governanceV250Tick(day)（幂等、跨天
 *    补齐；玩家没动过时零变化）。
 * 3) 重大事项拦截：收购交割 / 分红执行 / 股权变动 / 大额投资执行前
 *    调 governanceMajorGate(kind, amount)（kind: invest/acquire/
 *    dividend/equity），allowed 为 false 时把 reason 给玩家并拦下；
 *    真正执行时调 GAME.mut.governance.consumeMajor(kind, amount)
 *    销掉通过记录。没立董事会时 gate 一律放行，不影响旧玩法。
 *    融资/估值只读 governanceFinanceEffect() 的 rateBp /
 *    valuationMult（已封顶），不要在别处再叠一份。
 * 4) save.js 恢复段加一行（同 digital 手法，format 仍为 1）：
 *      if (g && g.governance) { try { GAME.state.governance = _saveClone(g.governance);
 *        if (typeof governanceRestore === 'function') governanceRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.governance 一个（board /
 *    supervisory / proposals / meetings / decisions / arrears /
 *    lastDay / seq / log 全在里面；表决改过的大事金额线
 *    majorLineYuan 与改线留档 majorLineHist 也在里面，
 *    governanceRestore 自愈，旧档没这两个字段照常读；
 *    改线复盘账 majorLineReview 同样在里面，没改过线
 *    不落这个字段，旧档改过线没这笔账评估明说暂无；
 *    历次复盘账 majorLineReviewPast 也在里面，连同眼
 *    下这笔至多留最近 20 次，旧档没有这个字段照常读、
 *    只摆最近一笔，不补造更早几次）。
 * 5) 界面挂载：CEO 办公室工作台拼 governanceHTML()；宿主给
 *    [data-gv-board] / [data-gv-appoint="候选人id"] /
 *    [data-gv-remove="席位id"] / [data-gv-reelect] / [data-gv-propose]
 *    （读 #gvKind / #gvTitle / #gvAmount）/ [data-gv-majorline]
 *    （读 #gvMajorLine 的数，调 proposeMajorLine）/ [data-gv-meeting] /
 *    [data-gv-sup] / [data-gv-check] / [data-gv-fix="问题id"] /
 *    [data-gv-arrears] 接点击，分别调 GAME.mut.governance.* 对应
 *    方法，之后重渲染本卡片，失败时把 reason 写进 #gvMsg。
 *    历次改线复盘带走：[data-gv-review-export="csv|text|hide"]
 *    调 showMajorLineReviewExport 后重渲染（摆出来整段复制
 *    或收起）；[data-gv-review-download="csv|text"] 调
 *    downloadMajorLineReview，存好了把 note 写进 #gvMsg，
 *    存不了把 reason 写进 #gvMsg 并摆出同一份整段复制。
 *    导出与存文件只读：不扣钱、不改档、不落新键，集成
 *    组不用另加存档字段。 */
