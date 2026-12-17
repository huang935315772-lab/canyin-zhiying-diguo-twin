/* ================= 新手引导 · 阶段目标 · 成就墙（sandbox/guide.js）v2.52 =================
 * 陪新老板走完头几步，再把往后的大目标摆在明处，全部读真实经营数：
 *  1) 开局八步：看城、进店、定价上菜、翻账、为新店立项、招人培训、
 *     办促销、存档。能从账上和各处记录里看出来的（立项、招人培训、
 *     促销、改价上菜）日界自动记上；看不出来的（看没看、存没存）
 *     由玩家亲手点「我知道了 / 做完了」。整条走完发一笔创业扶持金
 *     真进现金，只发一次；可以先放一放，也可以从头再走一遍，
 *     重走不重发扶持金。
 *  2) 三个大目标：站稳脚跟 / 区域龙头 / 全国连锁，各看门店数、
 *     单月营收、客人给的口碑分三样，全够了才算达成，奖励真进现金、
 *     只发一次。口碑或营收读不到就如实标「暂无」，不编数、不误发。
 *  3) 成就墙二十一个（v2.54 扩容九个：二百家店、单月营收破千万、
 *     十座城、区域总部、海外落子、票据首开、担保首单、家族信托、
 *     收单签约）：首店、十/五十/一百家店、单月营收破百万、
 *     口碑九十分、收购一家、加盟首店、上市筹备启动等。解锁时写进
 *     企业档案（histRecord，守卫 typeof），本域也留一份；新成就同
 *     口径读真实状态守卫判定，读不到不解锁，无奖金不动现金。
 * 状态挂 GAME.state.guide；只读与渲染不落键、不动现金；旧档没有
 * 这个键照常读（guideRestore 自愈残缺字段）。
 * v2.53 遗留收尾：成就与大目标不依赖八步开始。日界走
 * guideV253Tick(day)（集成组挂载，替换旧 guideV252Tick 挂载点，
 * 不要两个一起调）：没点过开始引导也照常结算——成就解锁进企业
 * 档案、大目标达成发奖只发一次；八步本身仍须玩家亲手开始，
 * 没开始时日界不自动记步、不发扶持金。口径：开局时已经满足的
 * 成就照常解锁留档（成就本就没有奖金，不动现金）；开局时已经
 * 够格的大目标照常发奖一次并在记录里明示「开局时已经够格」
 * ——与亲手点开始时当场发奖同一口径，不让先后顺序决定有没有
 * 奖；默认开局（八家店）够不着第一个大目标，现金零变化。
 * guideV252Tick 保留旧行为作兼容（没落键直接返回），新挂载一律
 * 用 guideV253Tick。同一天重复调不重复发奖。界面文案只写游戏
 * 世界里的事（门店、客人、账本、扶持金），不写实现说法。
 * 加载位置建议：store.js 之后即可（其余全守卫）；想让成就进企业
 * 档案，就放在 history/history.js 之后。
 */

/* ---- 开局八步：auto 为能从真实记录里看出来的判定名，看不出的为 null（亲手确认） ---- */
var GUIDE_STEPS = [
  { id: 'city', title: '先看一眼这座城', confirm: '我知道了', auto: null,
    desc: '看看城里哪儿热闹、咱们的店都开在什么地方，心里先有张图。' },
  { id: 'store', title: '点开一家门店瞧瞧', confirm: '我知道了', auto: null,
    desc: '进一家店看看今天来了多少客人、卖了多少钱、店里还缺不缺人。' },
  { id: 'dish', title: '给菜定个价，或上架一道新菜', confirm: '做完了', auto: 'dish',
    desc: '菜单上的价钱和菜式都由你说了算，改一改、添一道，客人马上能看见。' },
  { id: 'finance', title: '翻一翻账本', confirm: '我知道了', auto: null,
    desc: '看看账上还有多少现金、每个月进多少出多少，欠着的贷款也在这儿。' },
  { id: 'expand', title: '为一家新店立项', confirm: '做完了', auto: 'expand',
    desc: '挑一座城、定下开几家，立了项就一步步往开业走。' },
  { id: 'hire', title: '招一个人，或送人去培训', confirm: '做完了', auto: 'hire',
    desc: '店里缺人就招，手艺生疏就送去培训，人齐了店才转得开。' },
  { id: 'promo', title: '办一次促销', confirm: '做完了', auto: 'promo',
    desc: '挑个玩法把客人请进来，预算花多少、办几天，都由你定。' },
  { id: 'save', title: '把眼下的进度存好', confirm: '做完了', auto: null,
    desc: '存上一份，往后不管走到哪一步，都能回到今天接着干。' }
];
var GUIDE_CHAIN_REWARD = 20000;   /* 走完八步的创业扶持金（元，真进现金，只发一次） */

/* ---- 三个大目标：门店数（家）/ 单月营收（元）/ 口碑分，全够才算达成 ---- */
var GUIDE_STAGES = [
  { id: 'stand', label: '站稳脚跟', stores: 12, monthRev: 1000000, reputation: 72, reward: 50000,
    desc: '十二家店开稳了，单月营收过百万，客人口碑也立得住。' },
  { id: 'regional', label: '区域龙头', stores: 30, monthRev: 5000000, reputation: 82, reward: 200000,
    desc: '三十家店铺开一片，单月营收五百万，提起这块牌子客人先想到咱们。' },
  { id: 'national', label: '全国连锁', stores: 60, monthRev: 20000000, reputation: 90, reward: 1000000,
    desc: '六十家店开遍大江南北，单月营收两千万，口碑九十分，牌子真正立住了。' }
];

/* ---- 成就墙二十一个（v2.54 扩容九个）：check 为判定名，读不到真实记录时守卫跳过、绝不误发 ---- */
var GUIDE_ACHIEVEMENTS = [
  { id: 'first-store', label: '第一家店', check: 'stores:1', desc: '第一家店开门迎客。' },
  { id: 'stores-10', label: '十家店', check: 'stores:10', desc: '门店开到十家。' },
  { id: 'stores-50', label: '五十家店', check: 'stores:50', desc: '门店开到五十家。' },
  { id: 'stores-100', label: '一百家店', check: 'stores:100', desc: '门店开到一百家，满城都是咱们的招牌。' },
  { id: 'expand-first', label: '第一次立项开新店', check: 'expand', desc: '头一回为新店立项，往外走出第一步。' },
  { id: 'promo-first', label: '第一次办促销', check: 'promo', desc: '头一回办促销，把客人请进店里。' },
  { id: 'chain-done', label: '开局八步走完', check: 'chain', desc: '看城、进店、定价、翻账、立项、招人、促销、存档，一步没落。' },
  { id: 'rev-1m', label: '单月营收破百万', check: 'monthRev:1000000', desc: '一个月卖出一百万往上。' },
  { id: 'rep-90', label: '口碑九十分', check: 'reputation:90', desc: '客人给的口碑分到了九十。' },
  { id: 'acquire-first', label: '收购一家', check: 'acquire', desc: '把别人家的店买下来，招牌换成咱们的。' },
  { id: 'franchise-first', label: '加盟首店', check: 'franchise', desc: '第一家加盟店开起来，有人愿意跟着这块牌子干。' },
  { id: 'ipo-start', label: '上市筹备启动', check: 'ipo', desc: '上市的筹备正式启动，往敲钟那天走。' },
  /* v2.54 成就墙扩容（新增九个）：同旧口径——读真实状态守卫判定，
   * 读不到不解锁、不误发；解锁进企业档案只记一次，无奖金不动现金；
   * 旧档已解锁的照常保留。 */
  { id: 'stores-200', label: '二百家店', check: 'stores:200', desc: '门店开到二百家，招牌连成一片。' },
  { id: 'rev-10m', label: '单月营收破千万', check: 'monthRev:10000000', desc: '一个月卖出一千万往上。' },
  { id: 'cities-10', label: '十座城里有店', check: 'cities:10', desc: '十座城里都开上了咱们的店。' },
  { id: 'region-hq', label: '区域总部设立', check: 'regionHq', desc: '头一个区域总部立起来，一片店有人就近管着。' },
  { id: 'overseas-first', label: '海外落子', check: 'overseas', desc: '海外的筹备落了地，头一处海外落点有了。' },
  { id: 'bill-first', label: '票据首开', check: 'bill', desc: '头一回开出票据，账期往来多了一样凭据。' },
  { id: 'guarantee-first', label: '担保首单', check: 'guarantee', desc: '头一回办成担保，有人肯为咱们的信用站台。' },
  { id: 'trust-first', label: '家族信托设立', check: 'trust', desc: '家族信托设立好了，一笔钱护住家人。' },
  { id: 'acquire-sign', label: '门店收单签约', check: 'bankAcquire', desc: '各店扫码刷卡的钱改走银行结算，签下头一份收单约。' }
];
var GUIDE_ARCHIVE_CAP = 60;
var GUIDE_LOG_CAP = 60;

function _guideState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _guideDay() { var st = _guideState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _guideNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _guideMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _guideEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _guideDateText(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 11, 3 + (day - 214));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _guideStep(id) {
  for (var i = 0; i < GUIDE_STEPS.length; i++) if (GUIDE_STEPS[i].id === id) return GUIDE_STEPS[i];
  return null;
}
function _guideStage(id) {
  for (var i = 0; i < GUIDE_STAGES.length; i++) if (GUIDE_STAGES[i].id === id) return GUIDE_STAGES[i];
  return null;
}
function _guideAchievement(id) {
  for (var i = 0; i < GUIDE_ACHIEVEMENTS.length; i++) if (GUIDE_ACHIEVEMENTS[i].id === id) return GUIDE_ACHIEVEMENTS[i];
  return null;
}
/* 只读现有状态（不落键）；玩家动手时才 _guideEnsure 落键。 */
function _guidePeek() {
  var st = _guideState();
  return (st && st.guide && typeof st.guide === 'object' && !Array.isArray(st.guide)) ? st.guide : null;
}
function _guideToday() {
  var g = _guidePeek();
  return Math.max(_guideDay(), (g && _guideNum(g.lastDay) != null) ? g.lastDay : 0);
}
function _guideEnsure() {
  var st = _guideState();
  if (!st) return null;
  if (!st.guide || typeof st.guide !== 'object' || Array.isArray(st.guide)) {
    /* 新落键：八步还没亲手开始（chainStarted=false、startedDay=null），
     * 第一次结算记为开局基线（baselinePending），结算时明示。 */
    st.guide = { startedDay: null, chainStarted: false, baselinePending: true,
      skipped: false, doneSteps: [],
      chainRewardPaid: false, chainRewardDay: null, stagesPaid: {}, stagesBaseline: {},
      achievements: {}, archive: [], lastDay: _guideDay(), seq: 0, log: [] };
  }
  var g = st.guide;
  if (!Array.isArray(g.doneSteps)) g.doneSteps = [];
  /* 旧档没有 chainStarted：旧口径落键即玩家动过手，按已开始懒补齐，
   * 不把老玩家的进度打回未开始；baselinePending 缺失按已结算过补，
   * 不追溯改标老记录。 */
  if (typeof g.chainStarted !== 'boolean') g.chainStarted = true;
  if (typeof g.baselinePending !== 'boolean') g.baselinePending = false;
  if (_guideNum(g.startedDay) == null) g.startedDay = null;
  if (typeof g.skipped !== 'boolean') g.skipped = !!g.skipped;
  if (typeof g.chainRewardPaid !== 'boolean') g.chainRewardPaid = !!g.chainRewardPaid;
  if (!g.stagesPaid || typeof g.stagesPaid !== 'object' || Array.isArray(g.stagesPaid)) g.stagesPaid = {};
  if (!g.stagesBaseline || typeof g.stagesBaseline !== 'object' || Array.isArray(g.stagesBaseline)) g.stagesBaseline = {};
  if (!g.achievements || typeof g.achievements !== 'object' || Array.isArray(g.achievements)) g.achievements = {};
  if (!Array.isArray(g.archive)) g.archive = [];
  if (_guideNum(g.lastDay) == null) g.lastDay = _guideDay();
  if (_guideNum(g.seq) == null) g.seq = 0;
  if (!Array.isArray(g.log)) g.log = [];
  return g;
}
function _guideLog(g, text) {
  g.log.push({ day: _guideToday(), text: text });
  if (g.log.length > GUIDE_LOG_CAP) g.log.splice(0, g.log.length - GUIDE_LOG_CAP);
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') SIM.say('CEO 办公室', '新手上路', text, '经营'); } catch (e) {}
}
function _guideBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
/* 真进现金：走公司总账，进不去返回 false、什么都不记，改天再发。 */
function _guideEarn(amount, why, bizId) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'guide', id: bizId || '' }, memo: why });
    }
  } catch (e) {}
  return false;
}
/* 大事留档：本域 archive 必留一份；企业档案可用（histRecord）就同步写入。 */
function _guideArchive(g, kind, title, detail, amountYuan) {
  var entry = { day: _guideToday(), date: _guideDateText(_guideToday()), kind: kind, title: title,
    detail: detail, amountYuan: _guideNum(amountYuan) != null ? Math.round(amountYuan) : null, inHistory: false };
  try {
    if (typeof histRecord === 'function') entry.inHistory = !!histRecord(kind, title, detail, amountYuan);
  } catch (e) {}
  g.archive.unshift(entry);
  if (g.archive.length > GUIDE_ARCHIVE_CAP) g.archive.length = GUIDE_ARCHIVE_CAP;
  return entry;
}

/* ================= 真实经营数（只读，读不到记 null、绝不编数） ================= */
/* 门店数：以门店登记表 list 的长度为准；登记表还空着时才看总数。 */
function _guideStoreCount() {
  var st = _guideState();
  if (!st || !st.stores) return null;
  var list = Array.isArray(st.stores.list) ? st.stores.list.filter(function (s) { return s && typeof s === 'object'; }) : [];
  if (list.length) return list.length;
  return _guideNum(st.stores.total);
}
function _guideAcctNetC(v) {
  if (typeof v === 'number' && isFinite(v)) return v;
  if (v && typeof v === 'object') return (_guideNum(v.inC) || 0) - (_guideNum(v.outC) || 0);
  return 0;
}
/* 单月营收：月账里最高的一个月 → 近 30 天总账营收（记满 15 天才算）
 * → 按各店今日营收折算一个月。全读不到记 null 并注明。 */
function _guideMonthRev() {
  var today = _guideToday();
  var year = new Date(2026, 11, 3 + (today - 214)).getFullYear();
  try { if (typeof gameDate === 'function') year = gameDate(today).getFullYear(); } catch (e) {}
  try {
    if (typeof finLedgerMonths === 'function') {
      var best = null;
      [year, year - 1].forEach(function (y) {
        finLedgerMonths(y, '').forEach(function (r) {
          if (r && _guideNum(r.revC) != null && r.revC > 0 && (r.days || 0) > 0 &&
              (!best || r.revC > best.revC)) best = r;
        });
      });
      if (best) return { yuan: Math.round(best.revC / 100), note: '按 ' + best.ym + ' 的月账' };
    }
  } catch (e) {}
  var st = _guideState();
  var jd = (st && st.money && st.money.journalDaily && typeof st.money.journalDaily === 'object') ? st.money.journalDaily : {};
  var revC = 0, days = 0;
  for (var d = today - 29; d <= today; d++) {
    var rec = jd[d];
    if (!rec || !rec.byAcct) continue;
    var c = _guideAcctNetC(rec.byAcct.rev_store) + _guideAcctNetC(rec.byAcct.rev_dlv);
    if (c !== 0 || rec.byAcct.rev_store != null || rec.byAcct.rev_dlv != null) { revC += c; days++; }
  }
  if (days >= 15 && revC > 0) {
    return { yuan: Math.round(revC / 100), note: '按近 30 天账上的营收（记了 ' + days + ' 天）' };
  }
  var list = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : [];
  var daily = 0, seen = false;
  list.forEach(function (s) {
    if (s && _guideNum(s.revenue) != null && s.revenue > 0) { daily += s.revenue; seen = true; }
  });
  if (seen) return { yuan: Math.round(daily * 30), note: '按有档案门店今日营收折算一个月' };
  return { yuan: null, note: '营收账目暂无' };
}
/* 口碑分：客人对各店各层客人的印象分，先按客人构成加权、再各店平均。
 * 印象分还没记下来时记 null，界面标「暂无」，不拿别的数顶替。 */
function _guideReputation() {
  var st = _guideState();
  var cust = st && st.customers;
  if (!cust || !cust.rep || typeof cust.rep !== 'object') return null;
  var mix = (cust.mix && typeof cust.mix === 'object') ? cust.mix : {};
  var storeScores = [];
  Object.keys(cust.rep).forEach(function (storeId) {
    var rep = cust.rep[storeId];
    if (!rep || typeof rep !== 'object') return;
    var m = (mix[storeId] && typeof mix[storeId] === 'object') ? mix[storeId] : null;
    var sum = 0, wsum = 0;
    Object.keys(rep).forEach(function (seg) {
      var v = _guideNum(rep[seg]);
      if (v == null) return;
      var w = (m && _guideNum(m[seg]) != null && m[seg] > 0) ? m[seg] : 1;
      sum += v * w; wsum += w;
    });
    if (wsum > 0) storeScores.push(sum / wsum);
  });
  if (!storeScores.length) return null;
  var avg = storeScores.reduce(function (n, x) { return n + x; }, 0) / storeScores.length;
  return Math.round(avg * 10) / 10;
}
function _guideMetrics() {
  var mr = _guideMonthRev();
  return { stores: _guideStoreCount(), monthRev: mr.yuan, monthRevNote: mr.note,
    reputation: _guideReputation() };
}

/* ---- 各处真实记录的守卫读取：域还没建起来一律当「还没做到」，不误判 ---- */
function _guideHasPlan() {
  var st = _guideState();
  var plans = null;
  try { plans = st ? st.plans : null; } catch (e) { plans = null; }
  if (!Array.isArray(plans)) {
    try { if (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) plans = PLANS; } catch (e) {}
  }
  if (!Array.isArray(plans)) return false;
  return plans.some(function (p) { return p && p.status !== 'cancelled'; });
}
function _guideHasPromo() {
  var st = _guideState();
  var ab = st && st.abtest;
  if (!ab || typeof ab !== 'object') return false;
  if (ab.brand && Array.isArray(ab.brand.promos) && ab.brand.promos.length) return true;
  if (ab.current && typeof ab.current === 'object') return true;
  if (Array.isArray(ab.history) && ab.history.length) return true;
  return false;
}
function _guideHasHireOrTraining() {
  var st = _guideState();
  var emp = st && st.employees;
  if (!emp || typeof emp !== 'object') return false;
  if (Array.isArray(emp.flows) && emp.flows.some(function (f) {
    return f && (f.kind === '入职' || f.kind === '培训');
  })) return true;
  var t = emp.training;
  if (t && typeof t === 'object') {
    if (Array.isArray(t.runs) && t.runs.length) return true;
    if (Array.isArray(t.list) && t.list.length) return true;
    if (Array.isArray(t.active) && t.active.length) return true;
    if (Array.isArray(t.history) && t.history.length) return true;
  }
  return false;
}
function _guideHasDishAction() {
  var st = _guideState();
  var d = st && st.dishes;
  if (!d || typeof d !== 'object') return false;
  if (_guideNum(d.menuVer) != null && d.menuVer > 0) return true;
  if (Array.isArray(d.library) && d.library.some(function (x) {
    return x && Array.isArray(x.priceChanges) && x.priceChanges.length;
  })) return true;
  if (d.storeOps && typeof d.storeOps === 'object') {
    var hit = false;
    Object.keys(d.storeOps).forEach(function (storeId) {
      var ops = d.storeOps[storeId];
      if (ops && typeof ops === 'object' && Object.keys(ops).length) hit = true;
    });
    if (hit) return true;
  }
  return false;
}
function _guideHasAcquire() {
  var st = _guideState();
  var acq = st && st.acquire;
  if (!acq || typeof acq !== 'object') return false;
  if (Array.isArray(acq.holdings) && acq.holdings.length) return true;
  if (Array.isArray(acq.deals) && acq.deals.some(function (x) { return x && x.stage === '已交割'; })) return true;
  return false;
}
function _guideHasFranchiseStore() {
  var st = _guideState();
  var fr = st && st.franchise;
  if (!fr || !Array.isArray(fr.stores)) return false;
  return fr.stores.some(function (s) {
    return s && ['已退出', '已关闭', '已终止', '已关店'].indexOf(s.state) < 0;
  });
}
function _guideHasIpo() {
  var st = _guideState();
  var cap = st && st.capital;
  return !!(cap && typeof cap === 'object' && cap.ipo && typeof cap.ipo === 'object');
}
/* ---- v2.54 新增成就的守卫读取：各域还没建起来、字段读不到一律
 * 当「还没做到」，绝不拿别的数顶替、绝不误发 ---- */
/* 开了店的城市数：按门店登记表的城市去重；一家店都没记城市时
 * 记 null（暂无），不编。 */
function _guideCityCount() {
  var st = _guideState();
  var list = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : null;
  if (!list) return null;
  var seen = {}, n = 0;
  list.forEach(function (s) {
    if (s && typeof s === 'object' && typeof s.city === 'string' && s.city && !seen[s.city]) {
      seen[s.city] = true; n++;
    }
  });
  return n > 0 ? n : null;
}
/* 一处记录算不算「真有一处」：数组非空，或对象里有名单/已设立标记。 */
function _guideHasRecord(v) {
  if (Array.isArray(v)) return v.some(function (x) { return x && typeof x === 'object'; });
  if (!v || typeof v !== 'object') return false;
  if (Array.isArray(v.list) && v.list.length) return true;
  if (Array.isArray(v.centers) && v.centers.length) return true;
  if (Array.isArray(v.stores) && v.stores.length) return true;
  if (v.established === true || v.done === true || v.prepared === true) return true;
  if (_guideNum(v.setupDay) != null || _guideNum(v.sinceDay) != null) return true;
  return false;
}
function _guideHasRegionHq() {
  var st = _guideState();
  if (!st) return false;
  if (_guideHasRecord(st.regionHq) || _guideHasRecord(st.regionalHq) ||
      _guideHasRecord(st.regionHqs) || _guideHasRecord(st.regionalHqs)) return true;
  var gov = st.governance;
  if (gov && typeof gov === 'object' &&
      (_guideHasRecord(gov.regionHqs) || _guideHasRecord(gov.regionalHqs) ||
       _guideHasRecord(gov.regions))) return true;
  var hq = st.hq;
  if (hq && typeof hq === 'object' && _guideHasRecord(hq.regions)) return true;
  /* v2.54 区域总部真状态：region.clusters 里有设立记录 */
  var rg = st.region;
  if (rg && typeof rg === 'object' && rg.clusters && typeof rg.clusters === 'object' &&
      Object.keys(rg.clusters).some(function (k) {
        var c = rg.clusters[k];
        return c && typeof c === 'object' && _guideNum(c.sinceDay) != null;
      })) return true;
  return false;
}
function _guideHasOverseas() {
  var st = _guideState();
  if (!st) return false;
  if (_guideHasRecord(st.overseas)) return true;
  /* v2.54 海外首店筹备真状态：prep 在办或筹备史有记录 */
  var ov = st.overseas;
  if (ov && typeof ov === 'object' &&
      ((ov.prep && typeof ov.prep === 'object') ||
       (Array.isArray(ov.prepHistory) && ov.prepHistory.length))) return true;
  /* 眼下真实的海外落点：供应链那边在租的海外仓 */
  try {
    var whs = st.kitchen && st.kitchen.supply && st.kitchen.supply.global &&
      st.kitchen.supply.global.warehouses;
    if (Array.isArray(whs) && whs.some(function (w) {
      return w && w.kind === '海外仓' && w.state === '在租';
    })) return true;
  } catch (e) {}
  return false;
}
/* 银行那边的票据/担保：先看专账名单，没有再看银行流水的类别，
 * 类别里真写着票据/担保才算，不凭正文里提一句就解锁。 */
function _guideBankHas(kindWords, listKeys) {
  var st = _guideState();
  var bank = st && st.bank;
  if (!bank || typeof bank !== 'object') return false;
  for (var i = 0; i < listKeys.length; i++) {
    if (Array.isArray(bank[listKeys[i]]) &&
        bank[listKeys[i]].some(function (x) { return x && typeof x === 'object'; })) return true;
  }
  if (Array.isArray(bank.ledger)) {
    return bank.ledger.some(function (e) {
      if (!e || typeof e.kind !== 'string') return false;
      return kindWords.some(function (w) { return e.kind.indexOf(w) >= 0; });
    });
  }
  return false;
}
function _guideScfHas(key) {
  var st = _guideState();
  var scf = st && st.scfinance;
  return !!(scf && typeof scf === 'object' && Array.isArray(scf[key]) &&
    scf[key].some(function (x) { return x && typeof x === 'object'; }));
}
function _guideHasBill() { return _guideScfHas('notes') || _guideBankHas(['票据', '承兑'], ['bills', 'notes', 'acceptances']); }
function _guideHasGuarantee() { return _guideScfHas('guarantees') || _guideBankHas(['担保', '保函'], ['guarantees', 'guaranteeList']); }
function _guideHasTrust() {
  var st = _guideState();
  try {
    var trust = st && st.founderLife && st.founderLife.legacy && st.founderLife.legacy.trust;
    if (trust && typeof trust === 'object' &&
      ((_guideNum(trust.balanceC) != null && trust.balanceC > 0) ||
       _guideNum(trust.setupDay) != null)) return true;
    /* v2.54 员工持股信托真状态 */
    var scfTrust = st && st.scfinance && st.scfinance.trust;
    return !!(scfTrust && typeof scfTrust === 'object' && _guideNum(scfTrust.setupDay) != null);
  } catch (e) { return false; }
}
function _guideHasBankAcquire() {
  var st = _guideState();
  var bank = st && st.bank;
  return !!(bank && typeof bank === 'object' && bank.acquire &&
    typeof bank.acquire === 'object' && typeof bank.acquire.bankId === 'string' &&
    bank.acquire.bankId);
}
function _guideAutoDone(auto) {
  if (auto === 'dish') return _guideHasDishAction();
  if (auto === 'expand') return _guideHasPlan();
  if (auto === 'hire') return _guideHasHireOrTraining();
  if (auto === 'promo') return _guideHasPromo();
  return false;
}
function _guideAchievementMet(ach, metrics, g) {
  var parts = String(ach.check || '').split(':');
  var kind = parts[0], need = _guideNum(+parts[1]);
  if (kind === 'stores') return metrics.stores != null && need != null && metrics.stores >= need;
  if (kind === 'monthRev') return metrics.monthRev != null && need != null && metrics.monthRev >= need;
  if (kind === 'reputation') return metrics.reputation != null && need != null && metrics.reputation >= need;
  if (kind === 'expand') return _guideHasPlan();
  if (kind === 'promo') return _guideHasPromo();
  if (kind === 'acquire') return _guideHasAcquire();
  if (kind === 'franchise') return _guideHasFranchiseStore();
  if (kind === 'ipo') return _guideHasIpo();
  if (kind === 'cities') { var cc = _guideCityCount(); return cc != null && need != null && cc >= need; }
  if (kind === 'regionHq') return _guideHasRegionHq();
  if (kind === 'overseas') return _guideHasOverseas();
  if (kind === 'bill') return _guideHasBill();
  if (kind === 'guarantee') return _guideHasGuarantee();
  if (kind === 'trust') return _guideHasTrust();
  if (kind === 'bankAcquire') return _guideHasBankAcquire();
  if (kind === 'chain') return !!g && GUIDE_STEPS.every(function (s) { return g.doneSteps.indexOf(s.id) >= 0; });
  return false;
}

/* ================= 只读总览（不落键、不动现金） ================= */
function guideOverview() {
  var g = _guidePeek();
  var doneSteps = (g && Array.isArray(g.doneSteps)) ? g.doneSteps : [];
  var metrics = _guideMetrics();
  var steps = GUIDE_STEPS.map(function (s) {
    var done = doneSteps.indexOf(s.id) >= 0;
    return { id: s.id, title: s.title, desc: s.desc, confirm: s.confirm, done: done,
      autoReady: !done && !!s.auto && _guideAutoDone(s.auto) };
  });
  var doneCount = steps.filter(function (s) { return s.done; }).length;
  var current = null;
  for (var i = 0; i < steps.length; i++) if (!steps[i].done) { current = steps[i]; break; }
  var stages = GUIDE_STAGES.map(function (stage) {
    var items = [
      { key: 'stores', label: '门店', now: metrics.stores, target: stage.stores, unit: '家' },
      { key: 'monthRev', label: '单月营收', now: metrics.monthRev, target: stage.monthRev, unit: '元' },
      { key: 'reputation', label: '口碑分', now: metrics.reputation, target: stage.reputation, unit: '分' }
    ].map(function (it) {
      var known = it.now != null;
      var met = known && it.now >= it.target;
      var pct = known ? Math.max(0, Math.min(100, Math.round(it.now / it.target * 100))) : 0;
      var nowText = !known ? '暂无'
        : it.key === 'monthRev' ? _guideMoney(it.now)
        : it.key === 'reputation' ? (Math.round(it.now * 10) / 10) + ' 分'
        : it.now + ' 家';
      var targetText = it.key === 'monthRev' ? _guideMoney(it.target)
        : it.key === 'reputation' ? it.target + ' 分' : it.target + ' 家';
      var leftText = !known ? '暂无，还看不出差多少'
        : met ? '已经够了'
        : it.key === 'monthRev' ? '还差 ' + _guideMoney(it.target - it.now)
        : it.key === 'reputation' ? '还差 ' + (Math.round((it.target - it.now) * 10) / 10) + ' 分'
        : '还差 ' + (it.target - it.now) + ' 家';
      return { key: it.key, label: it.label, now: it.now, target: it.target, known: known,
        met: met, pct: pct, nowText: nowText, targetText: targetText, leftText: leftText };
    });
    var paidDay = (g && g.stagesPaid && _guideNum(g.stagesPaid[stage.id]) != null) ? g.stagesPaid[stage.id] : null;
    return { id: stage.id, label: stage.label, desc: stage.desc, reward: stage.reward,
      items: items, met: items.every(function (it) { return it.met; }),
      paid: paidDay != null, paidDay: paidDay,
      baselinePaid: !!(g && g.stagesBaseline && g.stagesBaseline[stage.id]) };
  });
  var achievements = GUIDE_ACHIEVEMENTS.map(function (ach) {
    var rec = (g && g.achievements && g.achievements[ach.id] && typeof g.achievements[ach.id] === 'object')
      ? g.achievements[ach.id] : null;
    return { id: ach.id, label: ach.label, desc: ach.desc, unlocked: !!rec,
      day: rec ? _guideNum(rec.day) : null, date: rec ? (rec.date || '') : '',
      baseline: !!(rec && rec.baseline) };
  });
  return {
    /* started 只认八步亲手开始；settled 表示成就/大目标已经在记了 */
    started: !!(g && (typeof g.chainStarted === 'boolean' ? g.chainStarted : true)),
    settled: !!g,
    skipped: !!(g && g.skipped),
    steps: steps, doneCount: doneCount, stepTotal: GUIDE_STEPS.length,
    currentStep: current, chainDone: doneCount >= GUIDE_STEPS.length,
    chainReward: GUIDE_CHAIN_REWARD,
    chainRewardPaid: !!(g && g.chainRewardPaid),
    metrics: metrics, stages: stages, achievements: achievements,
    unlockedCount: achievements.filter(function (a) { return a.unlocked; }).length,
    archive: (g && Array.isArray(g.archive)) ? g.archive.slice() : [],
    log: (g && Array.isArray(g.log)) ? g.log.slice() : []
  };
}

/* ================= 结算：自动记步 / 扶持金 / 大目标奖励 / 成就 ================= */
/* 一次全查（玩家动手或日界时调）：新做到的记上，该发的钱真发、只发一次。
 * 钱进不去就不记已发，改天再查还会补发；已发过的绝不重发。 */
function _guideCheckAll(g, opts) {
  var events = [];
  var metrics = _guideMetrics();
  /* opts.steps===false：八步还没亲手开始，只结成就与大目标，不自动记步 */
  var settleSteps = !opts || opts.steps !== false;
  var baseline = !!g.baselinePending;
  var baselineBlocked = false;
  if (settleSteps && !g.skipped) {
    GUIDE_STEPS.forEach(function (s) {
      if (g.doneSteps.indexOf(s.id) < 0 && s.auto && _guideAutoDone(s.auto)) {
        g.doneSteps.push(s.id);
        events.push('「' + s.title + '」这一步做到了，记上了。');
      }
    });
  }
  var chainDone = GUIDE_STEPS.every(function (s) { return g.doneSteps.indexOf(s.id) >= 0; });
  if (chainDone && !g.chainRewardPaid) {
    if (_guideEarn(GUIDE_CHAIN_REWARD, '开局八步走完，创业扶持金到账', 'chain-reward')) {
      g.chainRewardPaid = true;
      g.chainRewardDay = _guideToday();
      var chainText = '开局八步一步没落全走完了，创业扶持金 ' + _guideMoney(GUIDE_CHAIN_REWARD) + ' 已经进账。';
      _guideArchive(g, '荣誉', '开局八步走完', chainText, GUIDE_CHAIN_REWARD);
      events.push(chainText);
    }
  }
  GUIDE_STAGES.forEach(function (stage) {
    if (_guideNum(g.stagesPaid[stage.id]) != null) return;
    var met = metrics.stores != null && metrics.stores >= stage.stores &&
      metrics.monthRev != null && metrics.monthRev >= stage.monthRev &&
      metrics.reputation != null && metrics.reputation >= stage.reputation;
    if (!met) return;
    if (!_guideEarn(stage.reward, '达成「' + stage.label + '」，奖励到账', 'stage-' + stage.id)) {
      if (baseline) baselineBlocked = true; /* 钱没进去，基线标记留到补发那天再明示 */
      return;
    }
    g.stagesPaid[stage.id] = _guideToday();
    if (baseline) g.stagesBaseline[stage.id] = true;
    var text = '「' + stage.label + '」达成了' +
      (baseline ? '（开局时已经够格，奖励照常进账，只发这一次）' : '') +
      '：门店 ' + metrics.stores + ' 家、单月营收 ' +
      _guideMoney(metrics.monthRev) + '、口碑 ' + metrics.reputation + ' 分，奖励 ' +
      _guideMoney(stage.reward) + ' 已经进账。';
    _guideArchive(g, '荣誉', '达成大目标：' + stage.label, text, stage.reward);
    events.push(text);
  });
  GUIDE_ACHIEVEMENTS.forEach(function (ach) {
    if (g.achievements[ach.id]) return;
    if (!_guideAchievementMet(ach, metrics, g)) return;
    var text = '成就「' + ach.label + '」解锁了' +
      (baseline ? '（开局时已经做到）' : '') + '：' + ach.desc;
    var entry = _guideArchive(g, '荣誉', '达成成就：' + ach.label, text, null);
    g.achievements[ach.id] = { day: _guideToday(), date: _guideDateText(_guideToday()),
      inHistory: entry.inHistory, baseline: baseline };
    events.push(text);
  });
  if (baseline && !baselineBlocked) g.baselinePending = false;
  events.forEach(function (t) { _guideLog(g, t); });
  return events;
}

/* ================= 玩家动手：开始 / 确认一步 / 先放一放 / 从头再来 / 查一查 ================= */
function guideStart() {
  var g = _guideEnsure();
  if (!g) return { ok: false, reason: '眼下记不下，稍后再试。' };
  g.chainStarted = true;
  if (_guideNum(g.startedDay) == null) g.startedDay = _guideDay();
  g.skipped = false;
  g.lastDay = Math.max(_guideNum(g.lastDay) || 0, _guideDay());
  var events = _guideCheckAll(g);
  _guideBump();
  return { ok: true, overview: guideOverview(), events: events };
}
/* 亲手确认一步（看城、翻账这类看不出来的也走这里）；不带 id 就确认当前这步。 */
function guideConfirmStep(stepId) {
  var g = _guideEnsure();
  if (!g) return { ok: false, reason: '眼下记不下，稍后再试。' };
  var step = stepId ? _guideStep(stepId) : null;
  if (!step) {
    for (var i = 0; i < GUIDE_STEPS.length; i++) {
      if (g.doneSteps.indexOf(GUIDE_STEPS[i].id) < 0) { step = GUIDE_STEPS[i]; break; }
    }
  }
  if (!step) return { ok: false, reason: '八步都走完了，不用再点了。' };
  g.chainStarted = true; /* 亲手点确认，就是亲手开始走八步 */
  if (_guideNum(g.startedDay) == null) g.startedDay = _guideDay();
  g.skipped = false;
  var already = g.doneSteps.indexOf(step.id) >= 0;
  if (!already) {
    g.doneSteps.push(step.id);
    _guideLog(g, '「' + step.title + '」这一步记上了（' +
      g.doneSteps.length + ' / ' + GUIDE_STEPS.length + '）。');
  }
  var events = _guideCheckAll(g);
  _guideBump();
  return { ok: true, stepId: step.id, already: already, overview: guideOverview(), events: events };
}
/* 先放一放：八步先不走了，大目标和成就照常记；扶持金要走完才有。 */
function guideSkip() {
  var g = _guideEnsure();
  if (!g) return { ok: false, reason: '眼下记不下，稍后再试。' };
  g.chainStarted = true;
  if (_guideNum(g.startedDay) == null) g.startedDay = _guideDay();
  g.skipped = true;
  _guideLog(g, '开局八步先放一放，想起来了随时接着走。');
  _guideBump();
  return { ok: true, overview: guideOverview() };
}
/* 从头再走一遍：步数清零，扶持金、大目标奖励、成就都保留，不重发。 */
function guideRestart() {
  var g = _guideEnsure();
  if (!g) return { ok: false, reason: '眼下记不下，稍后再试。' };
  g.doneSteps = [];
  g.skipped = false;
  g.chainStarted = true;
  g.startedDay = _guideDay();
  _guideLog(g, '开局八步从头再走一遍' +
    (g.chainRewardPaid ? '，扶持金之前领过了，这回不再发。' : '。'));
  var events = _guideCheckAll(g);
  _guideBump();
  return { ok: true, overview: guideOverview(), events: events };
}
/* 亲手查一查：大目标、成就当场记上，该发的钱当场发；八步已经
 * 亲手开始的，顺带记上做到的步，没开始的不替玩家开始。 */
function guideCheckNow() {
  var g = _guideEnsure();
  if (!g) return { ok: false, reason: '眼下记不下，稍后再试。' };
  g.lastDay = Math.max(_guideNum(g.lastDay) || 0, _guideDay());
  var events = _guideCheckAll(g, { steps: !!g.chainStarted });
  _guideBump();
  return { ok: true, overview: guideOverview(), events: events };
}

/* ================= 日界推进 / 读档自愈 ================= */
/* 日界推进（集成组在日界挂载 guideV253Tick，替换旧挂载点）：
 * 成就与大目标不依赖八步开始——没落键也落键结算，解锁进企业
 * 档案、达成发奖只发一次；八步没亲手开始时不自动记步。已开始
 * 且没放一放的，顺带自动记上做到的步。幂等：同一天重复调不
 * 重复结算（第一次基线结算例外，当天也要结清）；日子倒退不结。 */
function guideV253Tick(day) {
  day = (_guideNum(day) != null) ? Math.round(day) : _guideDay();
  var existed = !!_guidePeek();
  var g = _guideEnsure();
  if (!g) return { changed: false, reason: 'no-state' };
  var last = (_guideNum(g.lastDay) != null) ? Math.round(g.lastDay) : day;
  if (existed && day < last) return { changed: false, reason: 'already' };
  if (existed && day <= last && !g.baselinePending) return { changed: false, reason: 'already' };
  g.lastDay = Math.max(last, day); /* 先推进「今天」，奖励与留档都记在这一天 */
  var events = _guideCheckAll(g, { steps: !!g.chainStarted });
  _guideBump();
  return { changed: true, day: g.lastDay, days: Math.max(0, g.lastDay - last), events: events };
}
/* 旧名兼容：没落键时保持旧行为直接返回（v2.52 口径）；已落键的
 * 按新口径结算。集成组请改挂 guideV253Tick，不要两个一起调。 */
function guideV252Tick(day) {
  if (!_guidePeek()) return { changed: false, reason: 'not-started' };
  return guideV253Tick(day);
}
/* 读档后自愈：残缺字段清掉/补齐，合法记录原样保留；没这个键什么都不做。 */
function guideRestore() {
  var st = _guideState();
  if (!st || !st.guide) return false;
  if (typeof st.guide !== 'object' || Array.isArray(st.guide)) { delete st.guide; return true; }
  var g = st.guide;
  if (!Array.isArray(g.doneSteps)) g.doneSteps = [];
  g.doneSteps = g.doneSteps.filter(function (id, idx) {
    return !!_guideStep(id) && g.doneSteps.indexOf(id) === idx;
  });
  if (typeof g.skipped !== 'boolean') g.skipped = !!g.skipped;
  /* 新字段懒补齐防串档：旧档缺 chainStarted 按已开始（旧口径落键即
   * 动过手），缺 baselinePending 按已结算，不追溯改标老记录。 */
  if (typeof g.chainStarted !== 'boolean') g.chainStarted = true;
  if (typeof g.baselinePending !== 'boolean') g.baselinePending = false;
  if (typeof g.chainRewardPaid !== 'boolean') g.chainRewardPaid = !!g.chainRewardPaid;
  if (_guideNum(g.chainRewardDay) == null) g.chainRewardDay = null;
  if (!g.stagesPaid || typeof g.stagesPaid !== 'object' || Array.isArray(g.stagesPaid)) g.stagesPaid = {};
  Object.keys(g.stagesPaid).forEach(function (id) {
    if (!_guideStage(id) || _guideNum(g.stagesPaid[id]) == null) delete g.stagesPaid[id];
  });
  if (!g.stagesBaseline || typeof g.stagesBaseline !== 'object' || Array.isArray(g.stagesBaseline)) g.stagesBaseline = {};
  Object.keys(g.stagesBaseline).forEach(function (id) {
    if (!_guideStage(id) || !g.stagesBaseline[id]) delete g.stagesBaseline[id];
    else g.stagesBaseline[id] = true;
  });
  if (!g.achievements || typeof g.achievements !== 'object' || Array.isArray(g.achievements)) g.achievements = {};
  Object.keys(g.achievements).forEach(function (id) {
    var rec = g.achievements[id];
    if (!_guideAchievement(id) || !rec || typeof rec !== 'object') { delete g.achievements[id]; return; }
    if (_guideNum(rec.day) == null) rec.day = _guideDay();
    if (typeof rec.date !== 'string') rec.date = _guideDateText(rec.day);
    rec.baseline = !!rec.baseline;
  });
  if (!Array.isArray(g.archive)) g.archive = [];
  g.archive = g.archive.filter(function (e) {
    return e && typeof e === 'object' && e.title;
  }).slice(0, GUIDE_ARCHIVE_CAP);
  if (_guideNum(g.startedDay) == null) g.startedDay = null; /* 没亲手开始就是还没开始 */
  if (_guideNum(g.lastDay) == null) g.lastDay = _guideDay();
  if (_guideNum(g.seq) == null) g.seq = 0;
  if (!Array.isArray(g.log)) g.log = [];
  g.log = g.log.filter(function (e) { return e && typeof e === 'object' && e.text; }).slice(-GUIDE_LOG_CAP);
  return true;
}

/* ================= 界面（按钮 onclick 调本文件全局函数） ================= */
/* v3.21 B 组：按钮直调全局绕过了卡片挂载处的失败提示包装，
 * 办不成（八步走完还点、眼下记不下）只重渲染像没点中。
 * 按钮统一走这里：办不成把原因当场说给老板听。 */
function guideBtnClick(act, arg) {
  var fn = { start: guideStart, restart: guideRestart, skip: guideSkip,
    checkNow: guideCheckNow, confirmStep: guideConfirmStep }[act];
  if (!fn) return { ok: false, reason: '这一步眼下点不了。' };
  var r = fn(arg);
  if (r && r.ok === false && r.reason && typeof toastMsg === 'function') {
    try { toastMsg('⚠ ' + r.reason); } catch (e) {}
  }
  return r;
}
function _guideBar(pct) {
  return '<div style="height:8px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:4px">' +
    '<div style="height:100%;width:' + Math.max(0, Math.min(100, pct)) + '%;background:#E8C476"></div></div>';
}
function guideHTML() {
  var ov = guideOverview();
  var h = '<div class="miniCard glass" style="margin-top:12px"><h4>新手上路</h4>';
  h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
    '头一回当老板，先把八件小事一件件做顺：看城、进店、定价、翻账、立项、招人、促销、存档。' +
    '全走完有一笔创业扶持金 ' + _guideMoney(ov.chainReward) + ' 进账，只发一次。' +
    '往后还有三个大目标和一面成就墙，够格了奖励真金白银进账。</div>';
  if (!ov.started) {
    h += '<div style="margin-top:8px"><button class="actBtn blue" style="min-height:44px" onclick="guideBtnClick(\'start\')">' +
      '开始走这八步</button></div>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6;margin-top:4px">' +
      '不开始也不耽误经营，店照常开、账照常走；想起来了再回来走也行。' +
      '下面的大目标和成就不用等这八步，每天都会记上，够格了奖励进账，只发一次。</div>';
  } else if (ov.skipped && !ov.chainDone) {
    h += '<div style="font-size:12.5px;font-weight:800;line-height:1.7;margin-top:8px">' +
      '这八步先放一放了，已经走了 ' + ov.doneCount + ' / ' + ov.stepTotal + ' 步。' +
      '大目标和成就照常记，扶持金等八步走完再发。</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
      '<button class="actBtn blue" style="min-height:44px" onclick="guideBtnClick(\'start\')">接着走</button>' +
      '<button class="actBtn" style="min-height:44px" onclick="guideBtnClick(\'restart\')">从头再走一遍</button></div>';
  } else if (ov.chainDone) {
    h += '<div style="font-size:12.5px;font-weight:800;line-height:1.7;margin-top:8px">' +
      '开局八步全走完了' +
      (ov.chainRewardPaid ? '，创业扶持金 ' + _guideMoney(ov.chainReward) + ' 已经进账。'
                          : '，扶持金还没进账，点下面的「查一查」当场发。') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
      '<button class="actBtn" style="min-height:44px" onclick="guideBtnClick(\'restart\')">再走一遍</button>' +
      '<button class="actBtn" style="min-height:44px" onclick="guideBtnClick(\'checkNow\')">查一查大目标和成就</button></div>';
  }
  /* 八步清单 */
  h += '<h4 style="margin-top:16px">开局八步（已走 ' + ov.doneCount + ' / ' + ov.stepTotal + '）</h4>';
  ov.steps.forEach(function (s, idx) {
    var isCurrent = ov.currentStep && ov.currentStep.id === s.id && !ov.skipped;
    h += '<div class="kvR"><span>' + (s.done ? '✓ ' : (idx + 1) + '. ') +
      '<b>' + _guideEsc(s.title) + '</b>' +
      (isCurrent ? ' <small style="color:#E8C476">眼下这一步</small>' : '') +
      '<br><small style="color:var(--mut)">' + _guideEsc(s.desc) + '</small>' +
      (s.autoReady ? '<br><small style="color:#7BC98F">这件事看着已经做到了，点一下记上。</small>' : '') +
      '</span>' +
      (s.done ? '<b style="color:#7BC98F">做完了</b>'
              : '<button class="actBtn' + (isCurrent ? ' blue' : '') + '" style="min-height:44px" ' +
                'onclick="guideBtnClick(\'confirmStep\',\'' + s.id + '\')">' + _guideEsc(s.confirm) + '</button>') +
      '</div>';
  });
  if (ov.started && !ov.skipped && !ov.chainDone) {
    h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
      '<button class="actBtn" style="min-height:44px" onclick="guideBtnClick(\'skip\')">先放一放</button>' +
      '<button class="actBtn" style="min-height:44px" onclick="guideBtnClick(\'checkNow\')">查一查做到哪了</button></div>';
  }
  /* 三个大目标 */
  h += '<h4 style="margin-top:16px">往后的三个大目标</h4>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6">' +
    '眼下门店 ' + (ov.metrics.stores == null ? '暂无' : ov.metrics.stores + ' 家') +
    '，单月营收 ' + _guideMoney(ov.metrics.monthRev) + '（' + _guideEsc(ov.metrics.monthRevNote) + '），' +
    '口碑 ' + (ov.metrics.reputation == null ? '暂无' : ov.metrics.reputation + ' 分') + '。</div>';
  ov.stages.forEach(function (stage) {
    h += '<div style="margin-top:10px"><div style="font-size:13px;font-weight:900">' +
      _guideEsc(stage.label) + ' · 奖励 ' + _guideMoney(stage.reward) +
      (stage.paid ? ' <span style="color:#7BC98F">已达成，奖励进账了' +
                      (stage.baselinePaid ? '（开局时已经够格）' : '') + '</span>'
                  : stage.met ? ' <span style="color:#E8C476">已经够格，查一查就发奖</span>' : '') +
      '</div><div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.6">' +
      _guideEsc(stage.desc) + '</div>';
    stage.items.forEach(function (it) {
      h += '<div style="font-size:12.5px;font-weight:700;line-height:1.6;margin-top:6px">' +
        _guideEsc(it.label) + '：' + _guideEsc(it.nowText) + ' / ' + _guideEsc(it.targetText) +
        '（' + _guideEsc(it.leftText) + '）</div>' + _guideBar(it.pct);
    });
    h += '</div>';
  });
  /* 成就墙 */
  h += '<h4 style="margin-top:16px">成就墙（已解锁 ' + ov.unlockedCount + ' / ' + ov.achievements.length + '）</h4>';
  ov.achievements.forEach(function (a) {
    h += '<div class="kvR"><span>' + (a.unlocked ? '★ ' : '☆ ') + '<b>' + _guideEsc(a.label) + '</b> ' +
      '<small style="color:var(--mut)">' + _guideEsc(a.desc) + '</small></span>' +
      (a.unlocked ? '<b style="color:#E8C476">' + _guideEsc(a.date || '已解锁') +
                      (a.baseline ? '（开局时已经做到）' : '') + '</b>'
                  : '<span style="color:var(--mut);font-weight:700">还没解锁</span>') + '</div>';
  });
  /* 留下的记录 */
  if (ov.archive.length) {
    var row = function (e) {
      return '<div class="kvR"><span><b>' + _guideEsc(e.title) + '</b> <small style="color:var(--mut)">' +
        _guideEsc(e.date || '') + '</small><br>' + _guideEsc(e.detail || '') + '</span></div>';
    };
    h += '<h4 style="margin-top:16px">这一路留下的记录</h4>' + ov.archive.slice(0, 6).map(row).join('');
    if (ov.archive.length > 6) {
      h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800;padding:10px 0;min-height:44px">' +
        '更早的记录（' + (ov.archive.length - 6) + ' 条，点开看，再点收起）</summary>' +
        ov.archive.slice(6).map(row).join('') + '</details>';
    }
  }
  h += '<div id="guideMsg" style="font-size:12.5px;font-weight:800;margin-top:8px"></div></div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 annual.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.guideOverview) {
      GAME.sel.guideOverview = guideOverview;
    }
    if (GAME.mut && !GAME.mut.guide) {
      GAME.mut.guide = { start: guideStart, confirmStep: guideConfirmStep,
        skip: guideSkip, restart: guideRestart, checkNow: guideCheckNow,
        tick: guideV253Tick };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/guide.js，建议放在 history/history.js
 *    区块之后（成就与奖励经 histRecord 进企业档案；守卫 typeof，缺了
 *    只留本域 archive）。全局名：GUIDE_STEPS / GUIDE_STAGES /
 *    GUIDE_ACHIEVEMENTS / guide* 函数 / guideV253Tick（guideV252Tick
 *    为旧名兼容）/ guideRestore / guideHTML。
 * 2) 日界 tick：把日界推进处的 guideV252Tick(day) 换成
 *    guideV253Tick(day)，不要两个一起调（幂等；没点过开始引导也
 *    结算成就与大目标，八步没亲手开始时不自动记步）。大目标奖励、
 *    成就解锁都在 tick 里结算，奖励真进现金且只发一次。
 * 3) save.js 恢复段加一行（同 annual 手法，format 仍为 1）：
 *      if (g && g.guide) { try { GAME.state.guide = _saveClone(g.guide);
 *        if (typeof guideRestore === 'function') guideRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.guide 一个（chainStarted /
 *    baselinePending / doneSteps / chainRewardPaid / stagesPaid /
 *    stagesBaseline / achievements / archive / lastDay /
 *    log 全在里面）。不加这一行，进度只在本次打开期间有效，读档回
 *    开局样子（不丢档），但扶持金与奖励的「只发一次」也随之失效，
 *    务必接上。
 * 4) 界面挂载：总览或 CEO 办公室拼 guideHTML()；按钮 onclick 直调
 *    guideStart() / guideConfirmStep(id) / guideSkip() /
 *    guideRestart() / guideCheckNow()，宿主在调用后重渲染本卡片，
 *    失败时把返回的 reason 写进 #guideMsg。 */
