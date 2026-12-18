/* ================= 节假日用工怎么传到账上（sandbox/chain394a.js）v3.94 =================
 * 五链新一条（封路、联名、夜市、水电账单、装修、团
 * 餐、新菜、加盟、设备、商圈、人走、抽检、账期、复
 * 购、涨价、抽佣、房租、分流、人手、信用、配送、菜
 * 品、外卖差评、中央厨房延误、停水停电、员工宿舍均
 * 已做，节假日用工未做过完整链）：把一家店节假日排
 * 班一路摆到账上——哪个假期、哪天开始哪天结束、还
 * 剩多少天，假期来客大约多几成、店里现有人手够不
 * 够、缺几个人，全员假期上班加班费大约多少，排班缺
 * 口让客人约多等多久、约少卖多少，假期营收机会与人
 * 力成本传到门店与集团现金多少，节前排班储备与节后
 * 轮休慰问两头现金摆哪头，员工、店长、总部人事、客
 * 人谁连着谁，一张卡看清；老板亲手选一件办，钱真从
 * 公司现金出、留单号凭证；一个月后回看当时与眼下对
 * 照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、城市、商圈、业态、店长、状态、评分、店况、
 *      在岗人数、昨日营收与单量）；假期日子照真实节假
 *      日历（与街区节日同一张历：元旦、春节、五一、
 *      端午、中秋、国庆的真实日子与假期长短），不编
 *      假期。来客大约多几成照假期惯例估算、明说估
 *      算；需要人手、排班缺口、加班费、约多等多久、
 *      约少卖多少都照在岗人数与日营收折算，明说估
 *      算、不另加不另扣现金——真卖多少、真发多少加
 *      班费由门店与发薪那两本账自己记，假期来客变多
 *      也已在客流那条路算过，不重复算。公司本月利润
 *      守卫读成本那张卡。哪一环读不到明说暂缺，不编
 *      人手、不编营收。只看不落键、也不替别家的账落
 *      键。
 *   ② 亲手干预两件，各守其时、选一件办：节前排班储
 *      备（假期开始前七天内：提前排班、约好临时工与
 *      跨店支援、给假期值班的人先备下补贴，办事底钱
 *      加照在岗人数算的跑动花费，封顶），或节后轮休
 *      慰问（假期结束后七天内：排轮休、发慰问、把连
 *      轴转的人歇回来，底钱加照在岗人数算的花费，封
 *      顶）。先问一句、确认了才真办。钱只从公司现金
 *      一处出（misc 科目、挂这家店编号），单号凭证留
 *      一笔。这一笔只记干预本身与办时快照：当时哪个
 *      假期、离假期还有几天或结束几天、在岗与缺口、
 *      加班费与约少卖、日营收，往后回看与眼下对照。
 *      不改排班表、不替发薪发加班费（加班费仍走发薪
 *      那条路），同一笔钱不在两处算；不保证客人就不
 *      等，没被选中的店一分一毫不动。平日、假期正当
 *      中、没开门的店不花这笔钱，日常排班就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。在岗人数、日营收暂缺、时辰不对、
 *      现金不够，整笔不动并明说为什么。大额另过既有
 *      重大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain394a（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时时辰与种类对得
 * 上（储备必在节前七天内、慰问必在节后七天内）、假
 * 期名字与起止日子照节假日历对得上、来客多几成照假
 * 期惯例对得上、需要人手与缺口、加班费、约多等、约
 * 少卖和办事花费照规矩重算对平、单号样子对且单号里
 * 的日子与记录日子对得上、日子不在往后，重复单号只
 * 留一笔；先按日子新旧排好再留最近六十笔，公司流水
 * 里对得上凭证的先留，假记录挤不掉真记录；同一家店
 * 挨得比三十天还近的后到记录不留；每家店上回日子与
 * 次数一律由留下的记录现算，单独塞进来的假日子不算
 * 数、堵不了真干预。文案只写游戏世界里的事，日期一
 * 律年月日，按钮不小于 44px、带字带形，深玻璃面板
 * 浮在城市之上；行与按钮都能折行、不写死不换行，窄
 * 处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在上一条链之后（门店名单、成本那
 *     张卡都守卫读取，未拼入也不报错：读不到明说暂
 *     缺，干预会被婉拒、零副作用）。区块头尾标记见文
 *     件首尾两行；加块时同步把前一区块的 end 改成本
 *     文件区块头，本文件区块 end 写后一区块头；
 *   - 挂载：总部总览（hq.js，照 chain392aBox 那两行）
 *     加独立容器 chain394aBox，再 chain394aMount(容
 *     器) 一行（第二个参数可给整页重画回调，不给则卡
 *     内自重画）；或 chain394aCardHTML() 摆卡 +
 *     chain394aBind(root, rerender) 绑按钮；
 *   - 读档后调 chain394aRestore(存档里的
 *     cross.chain394a，旧档传 undefined 清残留），与
 *     chain392bRestore 同处调用；save.js 照同法登记：
 *     深裁豁免表加 chain394a: 1，恢复处加一行
 *     chain394a（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 chain394aView()（可传店编号
 *     或店名选一家）。动作入口：chain394aHelp(店编号,
 *     'reserve'|'rest') 先问一句、chain394aHelp(店编
 *     号, 种类, true) 确认真办，或统一走
 *     chain394aAct('reserve'|'rest', 店编号,
 *     confirmed)。
 * 函数名查重：chain394a / _ch394a 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch394aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  reserve: { baseYuan: 1200, perStaffYuan: 80, capYuan: 6000 },
  rest: { baseYuan: 800, perStaffYuan: 50, capYuan: 4000 },
  edgeDays: 7,            /* 节前储备、节后慰问各守假期边上这么多天 */
  dayWageYuan: 150,       /* 在岗一人一天的人工（与发薪那本账同一口径） */
  overtimeExtra: 2,       /* 法定节假日上班三倍工资里多出的两倍 */
  waitPerGapMin: 6,       /* 每缺一个人，客人约多等这么多分钟（估算） */
  waitCapMin: 45,
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
/* 真实节假日历：与街区节日同一张历（农历节日按当年
 * 实际日子）。after 是假期在节日当天之后还放几天；
 * surgePct 是假期来客大约多几成（估算，国庆、五一、
 * 春节与客流那条路的假期涨幅同一口径）。 */
var _ch394aFestivals = [
  { name: '元旦', md: '01-01', after: 2, surgePct: 10 },
  { name: '春节', dates: { 2026: '02-17', 2027: '02-06', 2028: '01-26' },
    after: 6, surgePct: 15 },
  { name: '五一', md: '05-01', after: 4, surgePct: 20 },
  { name: '端午', dates: { 2026: '06-19', 2027: '06-09', 2028: '05-28' },
    after: 2, surgePct: 10 },
  { name: '中秋', dates: { 2026: '09-25', 2027: '09-15', 2028: '10-03' },
    after: 2, surgePct: 10 },
  { name: '国庆', md: '10-01', after: 6, surgePct: 30 },
];
var _ch394aKinds = ['reserve', 'rest'];
var _ch394aKindNames = { reserve: '节前排班储备', rest: '节后轮休慰问' };
var _ch394aDocPrefix = { reserve: 'PB', rest: 'LX' };
var _ch394aPhaseNames = { before: '节前', during: '假期中',
  after: '节后', calm: '平日', closed: '没开门' };
var _ch394aSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch394aMsg = '';
var _ch394aConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch394aShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch394aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch394aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch394aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch394aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch394aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch394aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch394aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch394aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch394aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch394aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch394aCash() {
  var st = _ch394aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch394aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch394aMsg = msg;
  return r;
}
function _ch394aKindId(v) {
  if (_ch394aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch394aKinds.forEach(function (k) {
    if (_ch394aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch394aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照在岗人数算的跑动花费，封顶；清
 * 洗时照同一规矩重算对平。 */
function _ch394aCost(kind, staff) {
  var kp = _ch394aParams[kind];
  var basis = Math.max(0, Math.round(+staff || 0));
  var sub = basis * kp.perStaffYuan;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* ---------- 节假日历（真实日子，照历算，不编假期） ---------- */
/* 某个假期在某年的起止游戏日；历上没有这一年返回 null */
function _ch394aFestInstance(fest, year) {
  var md = fest.md || (fest.dates && fest.dates[year]);
  if (!md) return null;
  var parts = md.split('-');
  var startUtc = Date.UTC(year, +parts[0] - 1, +parts[1]);
  var anchorUtc = Date.UTC(2026, 4, 4);
  var startDay = Math.round((startUtc - anchorUtc) / 864e5) + 1;
  return { name: fest.name, year: year, startDay: startDay,
    endDay: startDay + fest.after, holidayDays: fest.after + 1,
    surgePct: fest.surgePct };
}
function _ch394aFestByName(name) {
  var hit = null;
  _ch394aFestivals.forEach(function (f) { if (f.name === name) hit = f; });
  return hit;
}
/* 今天离哪个假期最近：假期中优先，其次节前节后边上
 * 七天内离得近的；都不沾边就是平日，顺带报下一个假
 * 期还有多少天。 */
function _ch394aHolidayOf(today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  var y = dt.getFullYear();
  var best = null, next = null;
  _ch394aFestivals.forEach(function (fest) {
    for (var yy = y - 1; yy <= y + 1; yy++) {
      var inst = _ch394aFestInstance(fest, yy);
      if (!inst) continue;
      var phase = '', offset = null;
      if (today >= inst.startDay && today <= inst.endDay) {
        phase = 'during'; offset = today - inst.startDay;
      } else if (inst.startDay - today >= 1 &&
          inst.startDay - today <= _ch394aParams.edgeDays) {
        phase = 'before'; offset = inst.startDay - today;
      } else if (today - inst.endDay >= 1 &&
          today - inst.endDay <= _ch394aParams.edgeDays) {
        phase = 'after'; offset = today - inst.endDay;
      }
      if (phase) {
        var cand = { name: inst.name, year: inst.year,
          startDay: inst.startDay, endDay: inst.endDay,
          holidayDays: inst.holidayDays, surgePct: inst.surgePct,
          phase: phase, offsetDays: offset };
        if (!best ||
            (cand.phase === 'during' && best.phase !== 'during') ||
            (cand.phase === best.phase &&
              cand.offsetDays < best.offsetDays) ||
            (cand.phase !== 'during' && best.phase !== 'during' &&
              cand.phase !== best.phase &&
              cand.offsetDays < best.offsetDays)) {
          best = cand;
        }
      }
      if (inst.startDay > today &&
          (!next || inst.startDay < next.startDay)) {
        next = { name: inst.name, startDay: inst.startDay,
          endDay: inst.endDay, holidayDays: inst.holidayDays,
          surgePct: inst.surgePct, inDays: inst.startDay - today };
      }
    }
  });
  return { fest: best, next: next };
}
/* 照假期来客多几成折算人手与账（估算）：需要人手、
 * 缺口、全员假期上班多出的加班费、客人约多等、缺口
 * 不补一天约少卖。清洗时照同一规矩重算对平。 */
function _ch394aNeedStaff(staff, surgePct) {
  if (staff == null || surgePct == null) return null;
  return Math.ceil(staff * (1 + surgePct / 100));
}
function _ch394aGap(staff, surgePct) {
  var need = _ch394aNeedStaff(staff, surgePct);
  return need == null ? null : Math.max(0, need - staff);
}
function _ch394aOvertimePay(staff, holidayDays) {
  if (staff == null || holidayDays == null) return null;
  return staff * holidayDays * _ch394aParams.dayWageYuan *
    _ch394aParams.overtimeExtra;
}
function _ch394aWaitExtra(gap) {
  if (gap == null) return null;
  return Math.min(_ch394aParams.waitCapMin,
    gap * _ch394aParams.waitPerGapMin);
}
function _ch394aEstLostRevDay(dailyRevYuan, staff, surgePct) {
  var need = _ch394aNeedStaff(staff, surgePct);
  var gap = _ch394aGap(staff, surgePct);
  if (dailyRevYuan == null || need == null || !(need > 0)) return null;
  if (!gap) return 0;
  return Math.round(dailyRevYuan * (1 + surgePct / 100) *
    (gap / need) * 0.5);
}
function _ch394aExtraRev(dailyRevYuan, surgePct, holidayDays) {
  if (dailyRevYuan == null || surgePct == null ||
      holidayDays == null) return null;
  return Math.round(dailyRevYuan * surgePct / 100 * holidayDays);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch394aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain394a &&
      typeof GAME.state.cross.chain394a === 'object' &&
      !Array.isArray(GAME.state.cross.chain394a));
  } catch (e) { return false; }
}
function _ch394aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch394aNextSeq(st0) {
  var seq = (st0 ? st0.seq : 0) + 1;
  if (isFinite(seq) && seq >= 1 && seq <= 999999999) return seq;
  var used = Object.create(null);
  (st0 && Array.isArray(st0.entries) ? st0.entries : []).forEach(function (e) {
    if (e && isFinite(e.seqNo)) used[e.seqNo] = true;
  });
  seq = 1;
  while (used[seq]) seq++;
  return seq;
}
/* 公司流水里对得上凭证的干预：单号、日子、金额都对得
 * 上，摘要是干预出口写下的那句，还认得出哪家店、哪一
 * 件、哪个假期、离假期还剩几天或结束几天；清洗留记
 * 录时这类先留。 */
function _ch394aJournalVerified() {
  var hits = [];
  var st = _ch394aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('节前排班储备 ') === 0 ? 'reserve'
      : memo.indexOf('节后轮休慰问 ') === 0 ? 'rest' : '';
    if (!kind) return;
    var m = /(?:PB|LX)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _ch394aKindNames[kind] +
      ' ([\\s\\S]+) 假期(\\S+) ' +
      (kind === 'reserve' ? '还剩' : '结束') +
      '(\\d+)天(?: 在岗(\\d+)人 日营收(\\d+)元 (\\d+)单)?（单号 ' + m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain394a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      storeName: hM ? hM[1] : null,
      festivalName: hM ? hM[2] : null,
      offsetDays: hM ? parseInt(hM[3], 10) : null,
      staff: hM && hM[4] ? +hM[4] : null,
      dailyRevYuan: hM && hM[5] ? +hM[5] : null,
      orders: hM && hM[6] ? +hM[6] : null,
      day: Math.floor(_ch394aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch394aNum(e.amountC, -10000000000000, 0, 0) / 100),
      bizId: String(biz.id),
    });
  });
  /* v4.21审计：办事费退回同单号抵消凭证，已退款不复活、不占冷却；
   * 单号序号仍认原凭证防重用。 */
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain394a' || biz.id == null) return;
    var amt = _ch394aNum(e.amountC, 0, 10000000000000, 0);
    for (var i = 0; i < hits.length; i++) {
      if (!hits[i].refunded && hits[i].docNo === rm[1] &&
          hits[i].bizId === String(biz.id) &&
          Math.round(amt / 100) === hits[i].amountYuan) {
        hits[i].refunded = true;
        break;
      }
    }
  });
  return hits;
}
/* 流水覆盖得到这天没有：总账在场且这天没被滚动淘汰，
 * 真办过的必在流水里留凭证；对不上凭证的记录是假的，
 * 不留、不设冷却。总账不在场或这天已被淘汰，验不了，
 * 不拿它卡记录。 */
function _ch394aJournalCovered(day) {
  var st = _ch394aState();
  var money = st && _ch394aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时时辰与种类对得上、假期起止照节假日
 * 历对得上、人手缺口加班费约多等约少卖和办事花费照
 * 规矩重算对平、单号样子对且单号里的日子与记录日子
 * 对得上、日子不在往后。合格记录先全筛出来再排新旧
 * 截断，前面堆多少垃圾也挤不掉真记录；重复单号在流
 * 水验真排序之后才去重，同单号优先留流水对得上的那
 * 笔。同一家店挨得比三十天还近的后到记录不留；每家
 * 店上回日子与次数由留下的记录现算，单独塞的假日子
 * 不算数。只清洗已有状态，不给旧档添格。 */
function _ch394aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch394aDay();
  var P = _ch394aParams;
  var hits = _ch394aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch394aKindId(o.kind);
      if (!kind || _ch394aBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (phase !== (kind === 'reserve' ? 'before' : 'after')) return;
      var fest = _ch394aFestByName(String(o.festivalName || ''));
      if (!fest) return;
      var opt = function (v, lo, hi, round) {
        if (v == null) return null;
        var n = _ch394aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round === 1 ? _ch394aRound1(n) : Math.round(n);
      };
      var startDay = opt(o.festivalStartDayBefore, 1, 100000, 0);
      var endDay = opt(o.festivalEndDayBefore, 1, 100000, 0);
      var holidayDays = opt(o.holidayDaysBefore, 1, 30, 0);
      var offsetDays = opt(o.offsetDaysBefore, 1, P.edgeDays, 0);
      var surgePct = opt(o.surgePctBefore, 0, 100, 0);
      var staff = opt(o.staffBefore, 1, 10000, 0);
      var needStaff = opt(o.needStaffBefore, 1, 20000, 0);
      var gap = opt(o.gapBefore, 0, 10000, 0);
      var overtimePay = opt(o.overtimePayBefore, 0, 100000000, 0);
      var waitExtra = opt(o.waitExtraMinBefore, 0, P.waitCapMin, 0);
      var dailyOrders = opt(o.dailyOrdersBefore, 0, 1000000, 0);
      var storeRating = opt(o.storeRatingBefore, 0, 5, 1);
      var health = opt(o.healthBefore, 0, 100, 0);
      if ([startDay, endDay, holidayDays, offsetDays, surgePct, staff,
        needStaff, gap, overtimePay, waitExtra, dailyOrders,
        storeRating, health].indexOf(undefined) >= 0) return;
      if (startDay == null || endDay == null || holidayDays == null ||
          offsetDays == null || surgePct == null || staff == null) return;
      /* 假期起止照节假日历对得上：这一年这个假期就从这天开始 */
      var dt = new Date(2026, 4, 4 + (startDay - 1));
      var inst = _ch394aFestInstance(fest, dt.getFullYear());
      if (!inst || inst.startDay !== startDay ||
          inst.endDay !== endDay ||
          inst.holidayDays !== holidayDays ||
          inst.surgePct !== surgePct) return;
      var day = Math.round(_ch394aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      /* 办时时辰与种类对得上：储备在节前、慰问在节后 */
      if (kind === 'reserve') {
        if (startDay - day !== offsetDays) return;
      } else if (day - endDay !== offsetDays) return;
      if (needStaff !== _ch394aNeedStaff(staff, surgePct)) return;
      if (gap !== _ch394aGap(staff, surgePct)) return;
      if (overtimePay !== _ch394aOvertimePay(staff, holidayDays)) return;
      if (waitExtra !== _ch394aWaitExtra(gap)) return;
      var dailyRev = opt(o.dailyRevBefore, 1, 100000000, 0);
      if (dailyRev === undefined || dailyRev == null) return;
      if (Math.round(_ch394aNum(o.basisStaff, 0, 1e9, 0)) !== staff) return;
      var est = _ch394aEstLostRevDay(dailyRev, staff, surgePct);
      if (Math.round(_ch394aNum(o.estLostRevDayBefore, -1, 1e12, -1)) !== est) return;
      var extra = _ch394aExtraRev(dailyRev, surgePct, holidayDays);
      if (Math.round(_ch394aNum(o.extraRevBefore, -1, 1e12, -1)) !== extra) return;
      var cost = _ch394aCost(kind, staff);
      if (Math.round(_ch394aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch394aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch394aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _ch394aDocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _ch394aYmd(day)) return;
      entries.push({
        id: 'chain394a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch394aKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase, festivalName: fest.name,
        festivalStartDayBefore: startDay, festivalEndDayBefore: endDay,
        holidayDaysBefore: holidayDays, offsetDaysBefore: offsetDays,
        surgePctBefore: surgePct, staffBefore: staff,
        needStaffBefore: needStaff, gapBefore: gap,
        overtimePayBefore: overtimePay, waitExtraMinBefore: waitExtra,
        estLostRevDayBefore: est, extraRevBefore: extra,
        dailyOrdersBefore: dailyOrders,
        dailyRevBefore: dailyRev,
        storeRatingBefore: storeRating, healthBefore: health,
        basisStaff: staff,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店编号对上）加单号、日子、金额、摘要里的种类、
   * 假期名字、离假期几天，假记录换一家店、换个种类抢
   * 不到真记录那笔流水；认领次序按记录内容定死，不靠
   * 存档里摆的先后。 */
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
          h.amountYuan === e.totalYuan &&
          h.bizId === e.storeId && h.kind === e.kind &&
          h.storeName === e.storeName &&
          h.festivalName === e.festivalName &&
          h.offsetDays === e.offsetDaysBefore &&
          (h.staff == null || (h.staff === e.staffBefore &&
            h.dailyRevYuan === e.dailyRevBefore &&
            h.orders === (e.dailyOrdersBefore || 0)));
  };
  entries.forEach(function (e) {
    e._sortKey = JSON.stringify(e);
    e._full = (hitsByDoc[e.docNo] || []).some(function (h) {
      return claimOk(h, e);
    });
  });
  /* 同单号先认与流水全对平的那笔，假记录抢不走凭证 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    if (a._full !== b._full) return a._full ? -1 : 1;
    return a._sortKey < b._sortKey ? -1 : a._sortKey > b._sortKey ? 1 : 0;
  }).forEach(function (e) {
    var bucket = hitsByDoc[e.docNo] || [];
    for (var i = 0; i < bucket.length; i++) {
      if (claimOk(bucket[i], e)) {
        bucket.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries.forEach(function (e) {
    delete e._sortKey; delete e._full;
  });
  entries = entries.filter(function (e) {
    return e.verified || !_ch394aJournalCovered(e.day);
  });
  entries.sort(function (a, b) {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  var _aggSrc425 = entries.slice(); /* v4.25 聚合源：截断前合格记录 */
  /* 截断先保每家店最近一笔、至多留上限四倍：店多记
   * 录多时，旧记录再多也挤不掉某家店上回办理的日子、
   * 让冷却提前失效；其余记录再照上限补。 */
  /* 截断优先保流水验真过的：验真过的先留（每家店最
   * 近一笔先保、其余照上限补），没验真的后留且不许
   * 挤掉验真过的、也不许占验真记录的冷却日子。 */
  var latestOf = function (wantVerified) {
    var m = Object.create(null);
    entries.forEach(function (e) {
      if (!!e.verified !== wantVerified) return;
      var cur = m[e.storeId];
      if (!cur || e.day > cur.day ||
          (e.day === cur.day && e.seqNo > cur.seqNo)) m[e.storeId] = e;
    });
    return m;
  };
  var latestVerified = latestOf(true);
  var latestUnverified = latestOf(false);
  var latestCap = Math.max(P.entryCap * 4,
    Object.keys(latestVerified).length +
    Object.keys(latestUnverified).length);
  var kept = [];
  var keptSet = new Set();
  var keptDays = Object.create(null);
  var clashOf = function (e) {
    return (keptDays[e.storeId] || []).some(function (d) {
      return Math.abs(d - e.day) < P.coolDays;
    });
  };
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e);
    (keptDays[e.storeId] || (keptDays[e.storeId] = [])).push(e.day);
  };
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= latestCap) return;
    if (latestVerified[e.storeId] === e) keepOne(e);
  });
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= P.entryCap ||
        keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= latestCap) return;
    if (latestUnverified[e.storeId] === e && !clashOf(e)) keepOne(e);
  });
  entries.forEach(function (e) {
    if (e.verified || kept.length >= P.entryCap ||
        keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var storeRecs = {};
  try { Object.setPrototypeOf(storeRecs, null); } catch (e) {}
  /* 单号序号保留存档里记的与留存记录里最大的那个，
   * 记录被截断淘汰后也不重用旧单号，免得重复扣款。 */
  var seq = Math.round(_ch394aNum(st.seq, 0, 999999999, 0));
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = storeRecs[e.storeId] ||
      (storeRecs[e.storeId] = { storeId: e.storeId, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  /* v4.25 P2-4：review 聚合计数防 entryCap 丢——被截断但不与
   * 留存记录冷却相撞的合格记录，聚合留单号/日子/金额（只留
   * 近两个回看窗），回看计数不因记录截断缩水；上回落档的
   * 聚合须流水验真或流水已滚动淘汰才留，假聚合不留，已退
   * 款的不复活。 */
  var _agg425 = [];
  var _aggSeen425 = Object.create(null);
  var _keptDoc425 = Object.create(null);
  entries.forEach(function (e) { _keptDoc425[e.docNo] = true; });
  var _aggPush425 = function (docNo, day, totalYuan) {
    if (_aggSeen425[docNo] || _keptDoc425[docNo]) return;
    if (!(day > today - P.windowDays * 2) || day > today) return;
    if (!(totalYuan > 0) || totalYuan > 100000000) return;
    _aggSeen425[docNo] = true;
    _agg425.push({ docNo: docNo, day: day, totalYuan: totalYuan });
    var _s425 = +(String(docNo).match(/-(\d{3,9})$/) || [])[1];
    if (_s425 >= 1) seq = Math.max(seq, _s425);
  };
  var _clash425 = entries.slice();
  (_aggSrc425 || []).slice().sort(function (a, b) {
    return b.day - a.day || b.seqNo - a.seqNo;
  }).forEach(function (e) {
    if (_keptDoc425[e.docNo]) return;
    var _id425 = e.storeId != null ? e.storeId : e.dishId;
    var _bad425 = _clash425.some(function (k) {
      var _kid425 = k.storeId != null ? k.storeId : k.dishId;
      return _kid425 === _id425 && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (_bad425) return;
    _clash425.push(e);
    _aggPush425(e.docNo, e.day, e.totalYuan);
  });
  var _st425 = _ch394aState();
  var _mo425 = _st425 && _ch394aIsObj(_st425.money) ? _st425.money : null;
  (Array.isArray(st.agg) ? st.agg : []).forEach(function (a) {
    if (!a || typeof a !== 'object' || Array.isArray(a)) return;
    var docNo = String(a.docNo || '');
    if (!/^[A-Z]{2}-\d{8}-\d{3,9}$/.test(docNo)) return;
    var day = Math.round(+a.day);
    var totalYuan = Math.round(+a.totalYuan);
    if (!isFinite(day) || !isFinite(totalYuan)) return;
    if (hits.some(function (h) {
      return h.docNo === docNo && h.refunded;
    })) return;
    var _hit425 = hits.some(function (h) {
      return h.docNo === docNo && h.day === day &&
        h.amountYuan === totalYuan && !h.refunded;
    });
    var _drop425 = _mo425 ? +_mo425.journalDroppedDay : NaN;
    if (!_hit425 && _mo425 && Array.isArray(_mo425.journal) &&
        !(isFinite(_drop425) && _drop425 >= day)) return;
    _aggPush425(docNo, day, totalYuan);
  });
  _agg425.sort(function (a, b) { return b.day - a.day; });
  if (_agg425.length > 10000) _agg425 = _agg425.slice(0, 10000);
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_ch394aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
/* 只看不写回：清洗只在手里算一份，状态原格一字不动，
 * 看卡、看链条、选店都不改存档里的样子。 */
function _ch394aPeek() {
  if (!_ch394aHasState()) return null;
  try { return _ch394aClean(GAME.state.cross.chain394a); }
  catch (e) { return null; }
}
function _ch394aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch394aHasState()) GAME.state.cross.chain394a = _ch394aBlank(_ch394aDay());
  var clean = _ch394aPeek();
  if (clean) GAME.state.cross.chain394a = clean;
  return clean;
}
/* 读档后以存档为准：传存档里的 chain394a，旧档传
 * undefined 删掉残留，不串档。 */
function chain394aRestore(saved) {
  if (arguments.length === 0) return _ch394aPeek();
  _ch394aMsg = ''; _ch394aConfirm = ''; _ch394aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain394a =
      _ch394aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain394a;
  }
  return _ch394aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch394aCompanyProfit() {
  try {
    if (typeof cost354CompanyView !== 'function') return null;
    var pv = cost354CompanyView();
    if (!pv || !pv.known || pv.profitC == null ||
        !isFinite(+pv.profitC)) return null;
    return { ymTxt: String(pv.ymTxt || ''),
      profitYuan: Math.round(+pv.profitC / 100),
      profitPct: pv.profitPct == null ? null : +pv.profitPct };
  } catch (e) { return null; }
}
/* 一家店节假日用工这一串：哪个假期、在岗够不够、缺
 * 口与加班费、约多等约少卖。只窥视门店原格。 */
function _ch394aRow(s, today, hol) {
  var ld = _ch394aIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch394aReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch394aReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var lastOrders = _ch394aReadNum(ld.orders, 0, 1000000);
  var dailyOrders = lastOrders > 0 ? Math.round(lastOrders) : null;
  var staff0 = _ch394aReadNum(s.staff, 1, 10000);
  var staff = staff0 == null ? null : Math.round(staff0);
  var open = !s.status || s.status === '营业中';
  var key = String(s.id);
  var rawName = String(s.name || '').trim().slice(0, 60);
  var fest = hol.fest;
  var phase = !open ? 'closed' : fest ? fest.phase : 'calm';
  var surgePct = fest ? fest.surgePct : null;
  var needStaff = _ch394aNeedStaff(staff, surgePct);
  var gap = _ch394aGap(staff, surgePct);
  var storeRating0 = _ch394aReadNum(s.rating, 0, 5);
  var health0 = _ch394aReadNum(s.health, 0, 100);
  var row = {
    id: key, rawId: s.id,
    name: rawName || '没名字的店',
    nameOk: !!rawName && !/[<>]/.test(rawName),
    city: String(s.city || '').trim().slice(0, 20),
    zone: String(s.zone || '').trim().slice(0, 30),
    kind: String(s.kind || '').trim().slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    status: String(s.status || '营业中').slice(0, 20),
    open: open,
    phase: phase, phaseName: _ch394aPhaseNames[phase],
    eligible: open && (phase === 'before' || phase === 'after'),
    festivalName: fest ? fest.name : '',
    festivalStartDay: fest ? fest.startDay : null,
    festivalEndDay: fest ? fest.endDay : null,
    holidayDays: fest ? fest.holidayDays : null,
    offsetDays: fest ? fest.offsetDays : null,
    surgePct: phase === 'closed' ? null : surgePct,
    staff: staff, needStaff: phase === 'closed' ? null : needStaff,
    gap: phase === 'closed' ? null : gap,
    overtimePayYuan: phase === 'closed' || !fest ? null
      : _ch394aOvertimePay(staff, fest.holidayDays),
    waitExtraMin: phase === 'closed' ? null : _ch394aWaitExtra(gap),
    estLostRevDayYuan: phase === 'closed' ? null
      : _ch394aEstLostRevDay(dailyRev, staff, surgePct),
    extraRevYuan: phase === 'closed' || !fest ? null
      : _ch394aExtraRev(dailyRev, surgePct, fest.holidayDays),
    dailyOrders: dailyOrders,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    storeRating: storeRating0 == null ? null : _ch394aRound1(storeRating0),
    health: health0 == null ? null : Math.round(health0),
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (open && staff == null) row.missing.push('在岗人数');
  if (open && dailyRev == null) row.missing.push('日营收');
  if (open && dailyOrders == null) row.missing.push('昨日单量');
  return row;
}
function _ch394aBook(today, st) {
  var state = _ch394aState();
  var list = state && _ch394aIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var hol = _ch394aHolidayOf(today);
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, eligibleCount: 0, duringCount: 0,
    gapTotal: null, overtimeTotal: null, estLostTotal: null,
    missing: [], holiday: hol };
  if (!list) {
    book.missing = ['门店名单', '在岗人数', '日营收'];
    return book;
  }
  var seen = Object.create(null);
  var gapSum = 0, gapKnown = 0, otSum = 0, otKnown = 0;
  var estSum = 0, estKnown = 0;
  list.slice(0, 1000).forEach(function (s) {
    if (!_ch394aIsObj(s) || _ch394aBadId(s.id)) return;
    var key = String(s.id);
    if (seen[key]) return;
    seen[key] = true;
    var row = _ch394aRow(s, today, hol);
    var rec = st && st.stores ? st.stores[key] : null;
    if (rec) {
      row.helpCount = rec.count;
      row.lastDay = rec.lastDay;
      row.lastTxt = rec.lastDay ? _ch394aDate(rec.lastDay) : '';
      row.nextDay = rec.lastDay ? rec.lastDay + _ch394aParams.coolDays : 0;
      row.nextTxt = row.nextDay > today ? _ch394aDate(row.nextDay) : '';
    }
    if (row.eligible) book.eligibleCount++;
    if (row.phase === 'during') book.duringCount++;
    if (row.open && row.phase !== 'calm') {
      if (row.gap != null) { gapSum += row.gap; gapKnown++; }
      if (row.overtimePayYuan != null) { otSum += row.overtimePayYuan; otKnown++; }
      if (row.estLostRevDayYuan != null) {
        estSum += row.estLostRevDayYuan; estKnown++;
      }
    }
    book.rows.push(row);
  });
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (hol.fest) {
    if (gapKnown) book.gapTotal = gapSum;
    if (otKnown) book.overtimeTotal = otSum;
    if (estKnown) book.estLostTotal = estSum;
  }
  /* 节前节后能办的排最前、假期中其次，缺口越要紧越靠前 */
  var rank = { before: 0, after: 0, during: 1, calm: 2, closed: 3 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return (b.gap || 0) - (a.gap || 0) ||
      (b.overtimePayYuan || 0) - (a.overtimePayYuan || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!hol.fest) book.missing.push('眼下不在假期边上');
  return book;
}
/* 干预一回的账：照在岗人数算办事花费，能不能办、为
 * 什么不能，都在这里说清。两件各守其时。 */
function _ch394aStep(row, kind, today, cash) {
  var cost = row && row.staff > 0
    ? _ch394aCost(kind, row.staff)
    : { baseYuan: _ch394aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var wantPhase = kind === 'reserve' ? 'before' : 'after';
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch394aBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门接客，假期排班先传不到这家店账上，不凭空花钱';
  } else if (row.phase === 'calm') {
    why = '眼下是平日，假期还远，' + _ch394aKindNames[kind] +
      '是白花钱，日常排班就够了';
  } else if (row.phase === 'during') {
    why = row.festivalName + '假期正当中，店里人手都在岗上转，' +
      '眼下' + _ch394aKindNames[kind] + '赶不上趟；' +
      (kind === 'reserve'
        ? '储备要在节前办，假期结束后再办轮休慰问'
        : '等假期结束、连轴转的人歇下来再办');
  } else if (row.phase !== wantPhase) {
    why = kind === 'reserve'
      ? row.festivalName + '假期已经结束，节前排班储备赶不上趟了，眼下该办的是节后轮休慰问'
      : row.festivalName + '假期还没开始，轮休慰问要等假期结束再办，眼下该办的是节前排班储备';
  } else if (row.staff == null) {
    why = row.name + '的在岗人数暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.dailyRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (!(cost.totalYuan > 0)) {
    why = row.name + '这一回的办事花费还没算清，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch394aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch394aMoney(cash) + '，还差 ' +
      _ch394aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch394aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisStaff: row ? row.staff : null,
    can: !why, why: why || '现在就可以办',
  };
}

/* 选中店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；现金摆哪头与几方关系各占一环。 */
function _ch394aChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  var fest = group.holiday ? group.holiday.fest : null;
  var next = group.holiday ? group.holiday.next : null;
  /* 一、假期从哪来 */
  var holText, holValue;
  if (row.phase === 'closed') {
    holText = row.name + '眼下' + row.status + '，没开门接客，' +
      '假期排班先传不到这家店账上；重新开门了这里就会摆出来。';
    holValue = '没开门';
  } else if (!fest) {
    holText = row.name + (place ? '在' + place : '') +
      '，眼下是平日，不在假期边上' +
      (next ? '；下一个假期是' + next.name + '，' +
        _ch394aDate(next.startDay) + '开始、放 ' + next.holidayDays +
        ' 天，还有 ' + next.inDays + ' 天' : '') +
      '。假期一临近，这里就会摆出要备多少人手、加班费多少。';
    holValue = '平日';
  } else {
    holText = row.name + (place ? '在' + place : '') + '，' +
      fest.name + '假期' + _ch394aDate(fest.startDay) + '开始、' +
      _ch394aDate(fest.endDay) + '结束，一共放 ' + fest.holidayDays + ' 天' +
      (row.phase === 'before'
        ? '，还剩 ' + row.offsetDays + ' 天就放假'
        : row.phase === 'during'
          ? '，眼下假期正当中、已经放了 ' + (row.offsetDays + 1) + ' 天'
          : '，假期已经结束 ' + row.offsetDays + ' 天') +
      '。放假街坊一家人出来吃饭的多，店里却也要有人值班：' +
      '来客大约比平日多 ' + fest.surgePct + '%（估算），' +
      '排班先紧起来，跟着紧的是加班费与客人等待。';
    holValue = fest.name + ' · ' + row.phaseName +
      (row.phase === 'before' ? ' · 还剩 ' + row.offsetDays + ' 天'
        : row.phase === 'after' ? ' · 结束 ' + row.offsetDays + ' 天' : '');
  }
  steps.push({ key: 'holiday', label: '一、假期从哪来',
    known: row.phase !== 'closed',
    value: holValue, text: holText });
  /* 二、排班加班：人手够不够 */
  var staffText;
  if (row.staff == null) {
    staffText = row.name + '在岗人数暂缺：门店账有一格没记上，' +
      '假期要备多少人先算不了，不拿零冒充。';
  } else if (!fest || row.phase === 'closed') {
    staffText = row.name + '眼下在岗 ' + row.staff + ' 人' +
      (row.phase === 'closed' ? '，没开门，假期排班先不摆。'
        : '，平日照常排班；假期临近了再看缺口。') +
      (row.storeRating != null
        ? '门店评分眼下 ' + row.storeRating + ' 分、店况 ' +
          (row.health != null ? row.health + ' 分' : '暂缺') + '。' : '');
  } else {
    staffText = row.name + '眼下在岗 ' + row.staff + ' 人，' +
      fest.name + '假期来客大约多 ' + fest.surgePct + '%（估算），' +
      '照这个样子大约需要 ' + row.needStaff + ' 人' +
      (row.gap > 0
        ? '，排班缺口 ' + row.gap + ' 人：缺的人要靠在岗的人加班顶、' +
          '或提前约临时工与跨店支援，不然高峰时段后厨与前厅都转不开。'
        : '，现有人手够用，假期照常轮班就转得开。') +
      (row.storeRating != null
        ? '门店评分眼下 ' + row.storeRating + ' 分、店况 ' +
          (row.health != null ? row.health + ' 分' : '暂缺') + '。' : '') +
      '员工也想回家过节，谁值班谁轮休，' + mgrTxt + '排班时先得说清。';
  }
  steps.push({ key: 'staffing', label: '二、排班加班，人手够不够',
    known: row.staff != null,
    value: row.staff == null ? '暂缺'
      : '在岗 ' + row.staff + ' 人' +
        (row.gap != null && fest ? ' · 缺 ' + row.gap + ' 人' : ''),
    text: staffText });
  /* 三、加班费人力成本 */
  var otText;
  if (row.overtimePayYuan == null) {
    otText = row.name + '假期加班费暂缺：' +
      (row.staff == null ? '在岗人数' : '假期') +
      '有一格没对上，先算不了，不编加班费。';
  } else {
    otText = row.name + '在岗 ' + row.staff + ' 人' +
      (fest ? '、' + fest.name + '假期 ' + fest.holidayDays + ' 天' : '') +
      '，法定节假日上班是三倍工资，全员假期在岗多出的加班费大约 ' +
      _ch394aMoney(row.overtimePayYuan) + '（估算，照一人一天 ' +
      _ch394aMoney(_ch394aParams.dayWageYuan) + '、多出两倍折算）。' +
      '这笔钱真发多少走发薪那条路，这里不另扣、不重复算；' +
      '排班时多排一个人、多休一天，加班费就跟着变，' +
      '人力成本先动，利润跟着动。';
  }
  steps.push({ key: 'overtime', label: '三、加班费人力成本',
    known: row.overtimePayYuan != null,
    value: row.overtimePayYuan == null ? '暂缺'
      : '加班费约 ' + _ch394aMoney(row.overtimePayYuan),
    text: otText });
  /* 四、排班缺口与服务等待 */
  var waitText;
  if (row.waitExtraMin == null || !fest) {
    waitText = row.name + '假期客人约多等多久暂缺：' +
      (row.staff == null ? '在岗人数有一格没记上'
        : row.phase === 'closed' ? '没开门'
        : '眼下是平日') +
      '，先算不了，不拿零冒充。';
  } else if (!row.gap) {
    waitText = row.name + '假期人手够用，客人等待照平常样子，' +
      '翻台跟得上，排班缺口这一环先不压营收。';
  } else {
    waitText = row.name + '排班缺 ' + row.gap + ' 人，假期高峰时段' +
      '客人大约多等 ' + row.waitExtraMin + ' 分钟（估算）' +
      (row.estLostRevDayYuan != null && row.estLostRevDayYuan > 0
        ? '，等不及走掉的与翻台慢下来的，一天约少卖 ' +
          _ch394aMoney(row.estLostRevDayYuan) + '（估算）'
        : '') +
      '。等待先伤的是客人感受，跟着伤的是评分与回头客；' +
      '真卖多少由门店那本账记，这里不另加不另扣现金。';
  }
  steps.push({ key: 'wait', label: '四、排班缺口与服务等待',
    known: row.waitExtraMin != null && !!fest,
    value: !fest ? '平日'
      : row.waitExtraMin == null ? '暂缺'
      : row.gap ? '约多等 ' + row.waitExtraMin + ' 分钟' : '等待照常',
    text: waitText });
  /* 五、营收利润现金机会成本 */
  var moneyText;
  if (row.phase === 'closed') {
    moneyText = row.name + '节假日用工这串眼下摆不全，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch394aMoney(group.cashYuan)) + '。';
  } else {
    moneyText = row.name + '平常日营收约 ' +
      (row.dailyRevYuan == null ? '暂缺'
        : _ch394aMoney(row.dailyRevYuan) + '（' + row.dailyRevSrc + '）') +
      (row.extraRevYuan != null && fest
        ? '，' + fest.name + '假期来客多 ' + fest.surgePct +
          '%，整个假期大约多卖 ' + _ch394aMoney(row.extraRevYuan) +
          '（估算）' : '') +
      (row.overtimePayYuan != null
        ? '，加班费大约多出 ' + _ch394aMoney(row.overtimePayYuan) : '') +
      (row.estLostRevDayYuan != null && row.estLostRevDayYuan > 0 && fest
        ? '；缺口不补，假期里一天约少卖 ' +
          _ch394aMoney(row.estLostRevDayYuan) + '、整个假期约少卖 ' +
          _ch394aMoney(row.estLostRevDayYuan * fest.holidayDays) +
          '（估算）' : '') +
      (group.eligibleCount
        ? '；眼下节前节后能办的店 ' + group.eligibleCount + ' 家' +
          (group.gapTotal != null
            ? '，排班缺口合计 ' + group.gapTotal + ' 人' : '') +
          (group.overtimeTotal != null
            ? '，加班费合计约 ' + _ch394aMoney(group.overtimeTotal) : '')
        : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch394aMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch394aMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。假期多卖的钱与多出的人力成本两头摆，缺口少卖的是机会成本；' +
      '一家店排班紧不紧，先动这家店的客人等待，再动集团现金与利润。';
  }
  steps.push({ key: 'money', label: '五、营收利润现金机会成本',
    known: row.phase !== 'closed',
    value: row.extraRevYuan != null && fest
      ? '假期约多卖 ' + _ch394aMoney(row.extraRevYuan) : '暂缺',
    text: moneyText });
  /* 六、现金摆哪头 */
  var reserveCost = row.staff > 0
    ? _ch394aCost('reserve', row.staff).totalYuan : null;
  var restCost = row.staff > 0
    ? _ch394aCost('rest', row.staff).totalYuan : null;
  var oppText;
  if (reserveCost == null || row.phase === 'calm' ||
      row.phase === 'closed') {
    oppText = row.phase === 'calm'
      ? '眼下是平日，节前排班储备与节后轮休慰问都是白花钱；' +
        '现金留着，等假期临近了再比。'
      : '在岗人数暂缺或这家店没开门，节前排班储备与节后轮休慰问' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '节前排班储备眼下要花 ' + _ch394aMoney(reserveCost) +
      '，现金先出去这一截，换的是假期人手提前约好、值班补贴先备下，' +
      '高峰时段少等几分钟；节后轮休慰问花 ' +
      _ch394aMoney(restCost) +
      '，便宜些，把连轴转的人轮休歇回来、慰问发到手，' +
      '节后的人心与到岗先稳住。什么都不办，排班照原样转' +
      (row.gap > 0
        ? '，缺的 ' + row.gap + ' 人靠在岗的人加班顶，' +
          '客人约多等 ' + row.waitExtraMin + ' 分钟' : '') +
      (row.estLostRevDayYuan > 0
        ? '，一天约少卖的 ' + _ch394aMoney(row.estLostRevDayYuan) +
          ' 就靠日常慢慢补' : '') +
      '。哪头划算，看离假期还有几天、缺口大不大、' +
      '员工连轴转了多久、现金眼下紧不紧。真卖多少仍走门店那条路，' +
      '这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、节前储备还是节后慰问',
    known: reserveCost != null && row.phase !== 'calm' &&
      row.phase !== 'closed',
    value: fest ? fest.name + ' · ' + row.phaseName : '平日',
    text: oppText });
  /* 七、几方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: '员工假期值班拿三倍工资，也惦记回家过节，' +
      '排班公不公平、轮休说不说得清，先动的是人心与到岗；' +
      mgrTxt + '排班表，缺口多大、谁顶高峰、谁节后轮休，' +
      '排得细客人就少等一些，拖着不管高峰先乱了；' +
      '总部人事看各店缺口与加班费，临时工与跨店支援从哪调、' +
      '慰问发多少，老板亲手定节前排班储备还是节后轮休慰问；' +
      '客人假期一家人出来吃饭，等得久了先掂量还等不等，' +
      '熟客改天再来、生客转去不用等的那家。' +
      '节假日用工先动的是排班表，跟着动的是加班费与客人等待，' +
      '再往后才是少卖多少、门店营收与集团现金；' +
      '拖着不理，员工累垮了节后人手更紧，客人也未必马上回来。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch394aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch394aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('时辰', e.festivalName + _ch394aPhaseNames[e.phaseBefore],
      row ? (row.festivalName
        ? row.festivalName + row.phaseName : row.phaseName) : null),
    cmp('在岗', e.staffBefore + ' 人',
      row && row.staff != null ? row.staff + ' 人' : null),
    cmp('排班缺口', e.gapBefore + ' 人',
      row && row.gap != null ? row.gap + ' 人' : null),
    cmp('加班费约', _ch394aMoney(e.overtimePayBefore),
      row && row.overtimePayYuan != null
        ? _ch394aMoney(row.overtimePayYuan) : null),
    cmp('客人约多等', e.waitExtraMinBefore + ' 分钟',
      row && row.waitExtraMin != null ? row.waitExtraMin + ' 分钟' : null),
    cmp('一天约少卖', _ch394aMoney(e.estLostRevDayBefore),
      row && row.estLostRevDayYuan != null
        ? _ch394aMoney(row.estLostRevDayYuan) : null),
    cmp('日营收', _ch394aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch394aMoney(row.dailyRevYuan) : null),
  ].filter(Boolean);
  var text = _ch394aDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch394aMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch394aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    festivalName: e.festivalName,
    festivalNameNow: row ? row.festivalName : null,
    offsetDaysBefore: e.offsetDaysBefore,
    staffBefore: e.staffBefore, staffNow: row ? row.staff : null,
    gapBefore: e.gapBefore, gapNow: row ? row.gap : null,
    overtimePayBefore: e.overtimePayBefore,
    overtimePayNow: row ? row.overtimePayYuan : null,
    waitExtraMinBefore: e.waitExtraMinBefore,
    waitExtraMinNow: row ? row.waitExtraMin : null,
    estLostRevDayBefore: e.estLostRevDayBefore,
    estLostRevDayNow: row ? row.estLostRevDayYuan : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch394aDate(e.day),
    dueTxt: _ch394aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch394aReview(st, rowById, today) {
  var P = _ch394aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch394aEntryView(e, rowById, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    var _seen425 = Object.create(null);
    rows.forEach(function (e) { _seen425[e.docNo] = true; });
    ((st && Array.isArray(st.agg)) ? st.agg : []).forEach(function (e) {
      if (e && !_seen425[e.docNo] && e.day > fromDay && e.day <= toDay) {
        rows.push(e);
      }
    });
    return {
      count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近一个月亲手办过' + recent.count + '回，共花' +
      _ch394aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch394aMoney(earlier.totalYuan) +
      '。每回办时哪个假期、在岗与缺口多少、加班费与约少卖多少，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办节前排班储备或节后轮休慰问' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch394aMoney(earlier.totalYuan) + '。'
        : '；假期临近或刚结束，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain394aView(selId) {
  var P = _ch394aParams;
  var today = _ch394aDay();
  var cash = _ch394aCash();
  var st = _ch394aPeek();
  var book = _ch394aBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    eligibleCount: book.eligibleCount, duringCount: book.duringCount,
    gapTotal: book.gapTotal, overtimeTotal: book.overtimeTotal,
    estLostTotal: book.estLostTotal,
    holiday: book.holiday,
    companyProfit: _ch394aCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch394aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var fest = book.holiday.fest;
  var missing = [];
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店假期排班紧先看不了，不编人手。');
  } else if (!fest) {
    missing.push('眼下不在假期边上，这串先摆平日的店，不编假期。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch394aReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，节假日用工这串先看不了，不编人手、不编加班费。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，' +
      (fest
        ? fest.name + '假期' + _ch394aPhaseNames[fest.phase] +
          '（' + _ch394aDate(fest.startDay) + '开始、' +
          _ch394aDate(fest.endDay) + '结束），节前节后能办的 ' +
          book.eligibleCount + ' 家' +
          (book.gapTotal != null
            ? '，排班缺口合计 ' + book.gapTotal + ' 人' : '') +
          (book.overtimeTotal != null
            ? '，加班费合计约 ' + _ch394aMoney(book.overtimeTotal) : '')
        : '眼下是平日，下一个假期是' +
          (book.holiday.next
            ? book.holiday.next.name + '（' +
              _ch394aDate(book.holiday.next.startDay) + '开始）'
            : '暂缺')) +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.staff != null ? '，在岗 ' + sel.staff + ' 人' : '') +
      (sel.gap != null && fest ? '、排班缺 ' + sel.gap + ' 人' : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch394aMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch394aDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch394aChain(sel, group) : [],
    steps: sel ? {
      reserve: _ch394aStep(sel, 'reserve', today, cash),
      rest: _ch394aStep(sel, 'rest', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch394aGate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try {
    gate = governanceMajorExecuteGate('invest', fee, opts,
      { boardCheck: true, boardConsume: true });
  } catch (e) {
    return { ok: false, reason: 'gate', cost: fee,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' +
      _ch394aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch394aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch394aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：节前排班储备与节后轮休慰问的办
 * 事费只从这里走，misc 科目、挂这家店编号。付不出去
 * 整笔不动。 */
function _ch394aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain394a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司现
 * 金、摘要写清退回与单号，不冒充干预凭证；退不回去
 * 就明说，不装没事。 */
function _ch394aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain394a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch394aRecordAlive(docNo) {
  var st = _ch394aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：节前排班储备 / 节后轮休慰问（两步确认） ---------- */
function chain394aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch394aKindId(kindName);
  if (!kind) {
    return _ch394aReject('kind',
      '没认出办哪一件，先选节前排班储备还是节后轮休慰问再办，钱一分没动。');
  }
  var view0 = chain394aView(storeId);
  var row0 = view0.sel;
  if (!row0 || (String(row0.id) !== String(storeId) &&
      row0.name !== String(storeId))) {
    return _ch394aReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch394aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch394aReject('help',
      row.name + '这一回先办不了：' +
        (step ? step.why : '这家店的账暂缺') + '，钱一分没动。',
      { storeId: row.id, kind: kind, phase: row.phase,
        totalYuan: step ? step.totalYuan : 0 });
  }
  var whenTxt = kind === 'reserve'
    ? row.festivalName + '假期' + _ch394aDate(row.festivalStartDay) +
      '开始，还剩 ' + row.offsetDays + ' 天'
    : row.festivalName + '假期' + _ch394aDate(row.festivalEndDay) +
      '结束，已经结束 ' + row.offsetDays + ' 天';
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch394aConfirm = confirmKey421;
    _ch394aSelId = row.id;
    return _ch394aReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？' + whenTxt +
      '，在岗 ' + row.staff + ' 人、大约需要 ' + row.needStaff +
      ' 人、排班缺 ' + row.gap + ' 人，加班费大约 ' +
      _ch394aMoney(row.overtimePayYuan) + '（估算），平常日营收约 ' +
      _ch394aMoney(row.dailyRevYuan) +
      (row.estLostRevDayYuan != null && row.estLostRevDayYuan > 0
        ? '，缺口不补一天约少卖 ' +
          _ch394aMoney(row.estLostRevDayYuan) + '（估算）' : '') +
      '。' + (kind === 'reserve'
        ? '提前排班、约好临时工与跨店支援、给假期值班的人先备下补贴，办事底钱 '
        : '排轮休、发慰问、把连轴转的人歇回来，办事底钱 ') +
      _ch394aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch394aMoney(step.subYuan) + '，一共 ' +
      _ch394aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时排班的样子，' +
      '不改排班表、不替发薪发加班费，真卖多少仍走门店那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, festivalName: row.festivalName,
        offsetDays: row.offsetDays, staff: row.staff, gap: row.gap,
        overtimePayYuan: row.overtimePayYuan,
        dailyRevYuan: row.dailyRevYuan,
        estLostRevDayYuan: row.estLostRevDayYuan,
        totalYuan: step.totalYuan });
  }
  var askedKey = kind + ':' + row.id + ':';
  if (_ch394aConfirm.indexOf(askedKey) === 0 &&
      _ch394aConfirm !== confirmKey421) {
    var askedYuan = +String(_ch394aConfirm).split(':')[2];
    _ch394aConfirm = confirmKey421;
    _ch394aSelId = row.id;
    return _ch394aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch394aMoney(askedYuan) + '，眼下一共 ' +
      _ch394aMoney(step.totalYuan) +
      '，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, storeId: row.id, kind: kind,
        askedYuan: askedYuan, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch394aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch394aMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch394aHasState();
  var st = _ch394aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain394a; } catch (e) {}
    }
  };
  if (!st) {
    _ch394aGateRollback(gateOpts);
    return _ch394aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍时辰、人手与日营收，对不上整笔不动 */
  var fresh = chain394aView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.festivalName !== row.festivalName ||
      freshRow.festivalStartDay !== row.festivalStartDay ||
      freshRow.festivalEndDay !== row.festivalEndDay ||
      freshRow.offsetDays !== row.offsetDays ||
      freshRow.staff !== row.staff ||
      freshRow.gap !== row.gap ||
      freshRow.overtimePayYuan !== row.overtimePayYuan ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshRow.estLostRevDayYuan !== row.estLostRevDayYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch394aGateRollback(gateOpts);
    return _ch394aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch394aEnsure() || st;
  var seq = _ch394aNextSeq(st);
  var docNo = _ch394aDocPrefix[kind] + '-' + _ch394aYmd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = row.name + whenTxt + '，在岗 ' + row.staff +
    ' 人、大约需要 ' + row.needStaff + ' 人、排班缺 ' + row.gap +
    ' 人，加班费大约 ' + _ch394aMoney(row.overtimePayYuan) +
    '（估算），平常日营收约 ' + _ch394aMoney(row.dailyRevYuan) +
    (row.estLostRevDayYuan != null && row.estLostRevDayYuan > 0
      ? '，缺口不补一天约少卖 ' +
        _ch394aMoney(row.estLostRevDayYuan) + '（估算）' : '') +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch394aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch394aMoney(step.subYuan) +
    '，钱从公司现金出，不改排班表，真卖多少仍走门店那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 假期' + row.festivalName + ' ' +
    (kind === 'reserve' ? '还剩' : '结束') + row.offsetDays + '天' +
    ' 在岗' + row.staff + '人 日营收' + row.dailyRevYuan +
    '元 ' + (row.dailyOrders || 0) + '单' +
    '（单号 ' + docNo + '）';
  if (!_ch394aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch394aGateRollback(gateOpts);
    return _ch394aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain394a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, festivalName: row.festivalName,
    festivalStartDayBefore: row.festivalStartDay,
    festivalEndDayBefore: row.festivalEndDay,
    holidayDaysBefore: row.holidayDays,
    offsetDaysBefore: row.offsetDays,
    surgePctBefore: row.surgePct, staffBefore: row.staff,
    needStaffBefore: row.needStaff, gapBefore: row.gap,
    overtimePayBefore: row.overtimePayYuan,
    waitExtraMinBefore: row.waitExtraMin,
    estLostRevDayBefore: row.estLostRevDayYuan,
    extraRevBefore: row.extraRevYuan,
    dailyOrdersBefore: row.dailyOrders,
    dailyRevBefore: row.dailyRevYuan,
    storeRatingBefore: row.storeRating, healthBefore: row.health,
    basisStaff: row.staff,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var _cleaned = _ch394aPeek();
  if (_cleaned) GAME.state.cross.chain394a = _cleaned;
  if (!_ch394aRecordAlive(docNo)) {
    var refunded = _ch394aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch394aGateRollback(gateOpts);
    undoKey();
    _ch394aConfirm = '';
    return _ch394aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch394aGateCommit(gateOpts);
  _ch394aConfirm = '';
  _ch394aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('人力资源中心', '门店用工',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch394aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时' + whenTxt + '、排班缺 ' + row.gap +
        ' 人，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch394aMsg = '✓ ' + _ch394aDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch394aMoney(step.totalYuan) + '（底钱 ' +
    _ch394aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch394aMoney(step.subYuan) + '）；当时' + whenTxt + '，' +
    _ch394aDate(today + _ch394aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, festivalName: row.festivalName,
    offsetDaysBefore: row.offsetDays, staffBefore: row.staff,
    gapBefore: row.gap, overtimePayBefore: row.overtimePayYuan,
    estLostRevDayBefore: row.estLostRevDayYuan,
    dailyRevBefore: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch394aDate(today), basis: basis, msg: _ch394aMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain394aAct(act, arg, confirmed) {
  var kind = _ch394aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain394aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，节假日用工这串慢慢看。' };
}

/* ---------- 卡片：节假日用工怎么传到账上（只看不落键） ---------- */
function _ch394aBtnStyle(disabled, active) {
  return 'box-sizing:border-box;max-width:100%;min-height:44px;' +
    'padding:8px 14px;margin:4px 6px 4px 0;white-space:normal;' +
    'overflow-wrap:anywhere;text-align:center;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:' + (active
      ? 'linear-gradient(165deg,rgba(96,74,34,.95),rgba(74,56,26,.95))'
      : 'linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92))') +
    ';color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _ch394aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch394aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch394aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch394aEsc(label) +
    (note ? ' <span style="' + _ch394aSubStyle() + '">' +
      _ch394aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch394aEsc(amountTxt) + '</span></div>';
}
function chain394aCardHTML() {
  var view = chain394aView();
  var html = '<div class="chain394a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch394aSubStyle() + '">' +
    '总部人事把节假日用工这串摆开看：哪个假期、还剩多少天、' +
    '在岗够不够、排班缺几个人、加班费大约多少、' +
    '客人约多等多久约少卖多少、传到门店与公司账上多少；' +
    '假期临近就亲手办节前排班储备，假期结束就办节后轮休慰问。' +
    '</div>';
  if (_ch394aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch394aEsc(_ch394aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch394aEsc(view.text) + '</div>';
  html += '<div style="' + _ch394aHeadStyle() + '">▲ 哪家店假期排班最紧</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch394aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家排班紧。' + '</div>';
  }
  var rowsShown = (_ch394aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch394aSubStyle() + ';padding:2px 0">' +
      (_ch394aShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch394a-act="more" style="' +
      _ch394aBtnStyle(false, _ch394aShowAll) + '">' +
      (_ch394aShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch394aRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      (r.festivalName ? r.festivalName + ' · ' : '') + r.phaseName +
        (r.gap != null && r.festivalName ? ' · 缺 ' + r.gap + ' 人' : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.staff != null ? '在岗 ' + r.staff + ' 人' : '在岗暂缺',
        r.overtimePayYuan != null
          ? '加班费约 ' + _ch394aMoney(r.overtimePayYuan) : '',
        r.estLostRevDayYuan != null && r.estLostRevDayYuan > 0
          ? '一天约少卖 ' + _ch394aMoney(r.estLostRevDayYuan) : '']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch394a-act="sel|' +
      _ch394aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch394aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch394aEsc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.sel) {
    html += '<div style="' + _ch394aHeadStyle() + '">☰ ' +
      _ch394aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch394aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch394aSubStyle() + ';padding:2px 0">' +
        _ch394aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch394aSubStyle() + ';padding:2px 0">' +
      _ch394aEsc(m) + '</div>';
  });
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch394aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch394aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时排班的样子，' +
      '不改排班表、不替发薪发加班费，一个月后回看当时与眼下对照。' +
      '</div>';
    _ch394aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch394aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch394aEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch394aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch394a-act="yes|' + kind + '|' +
          _ch394aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch394aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch394a-act="no" style="' +
          _ch394aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch394a-act="ask|' + kind + '|' +
          _ch394aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch394aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch394aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch394aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch394aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch394aMoney(step.subYuan) + '；' +
        _ch394aEsc(step.why) + '。</div>';
    });
  }
  html += '<div style="' + _ch394aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch394aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch394aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch394aSubStyle() + ';padding:2px 0">' +
      _ch394aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain394aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch394aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain394aCardHTML(); chain394aBind(root); }
  };
  root.querySelectorAll('[data-ch394a-act]').forEach(function (b) {
    if (b._ch394aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch394aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch394a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch394aShowAll = !_ch394aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch394aSelId = decode(parts[1]);
        _ch394aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain394aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch394aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain394aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _ch394aConfirm = '';
      } else if (act === 'no') {
        _ch394aConfirm = '';
        done('先不办，钱还留在公司现金里，这家店照原样排班。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain394aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>节假日用工怎么传到账上</h4><div id="chain394aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain394aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain394aCardHTML();
    chain394aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 节假日用工怎么传到账上结束 v3.94 ================= */
