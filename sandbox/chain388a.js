/* ================= 夜市人流怎么传到账上（sandbox/chain388a.js）v3.88 =================
 * 五链新一条（查 CHANGELOG：装修停业、团餐大单、新菜
 * 上架、加盟口碑、商圈热闹、设备、人走、抽检、房租、
 * 分流均已做，夜市人流未做过完整链）：把一家店今晚
 * 夜市人多人少一路摆到账上——所在城今晚什么天、夜市
 * 人流约是平常几成，夜里这一截约占全天人流多少，照
 * 日营收折算今晚约多卖还是少卖多少，座位与夜班接不
 * 接得住，传到门店与集团现金多少，夜市口迎客与夜班
 * 备货守摊两头现金摆哪头，店长、夜班伙计、夜市摊主
 * 与街坊、总部运营四方谁连着谁，一张卡看清；老板亲
 * 手选一件办，钱真从公司现金出、留单号凭证；一个月
 * 后回看当时与眼下对照。
 *   ① 链条只读现账守卫：门店名单只窥视门店原格（店
 *      名、城市、商圈、业态、店长、状态、座位、评分、
 *      店况、昨日营收与单量）；今晚天气与夜市人流守
 *      卫读天气那本账（所在城、天气、夜市人流约平常
 *      百分之几，读数时把天气账原样放回，不替它落
 *      键）；夜里占全天人流几成守卫读门口人流那本账
 *      的夜里一档。绝不调会补种子、会清洗的入口。多
 *      卖少卖照日营收乘夜里占比乘人流涨落折算摆数，
 *      明说估算、不另加不另扣现金——真卖多少由门店那
 *      本账自己记，人流涨落也已在来客那条路算过，不
 *      重复算。公司本月利润守卫读成本那张卡。哪一环
 *      读不到明说暂缺，不编天气、不编人流、不编营收。
 *   ② 亲手干预两件，选一件办：夜市口迎客（店长带人
 *      在夜市口迎客、把逛夜市那拨人往店里引，办事底
 *      钱加照日营收算的跑动花费，封顶），或夜班备货
 *      守摊（夜班伙计提前备货守摊、人多时出餐不掉链
 *      子、人少时少备少损耗，底钱加照日营收算的花
 *      费，封顶）。先问一句、确认了才真办。钱只从公
 *      司现金一处出（misc 科目、挂这家店编号），单号
 *      凭证留一笔。这一笔只记干预本身与办时快照：当
 *      时天气、夜市人流、夜里占比、日营收、多卖少卖
 *      估算、评分、店况、座位，往后回看与眼下对照。
 *      不改天气、不改人流、不改评分与营收（真卖多少
 *      仍走门店那条路），同一笔钱不在两处算；不保证
 *      夜里就爆满，没被选中的店一分一毫不动。今晚人
 *      流照常、没开门的店不花这笔钱，日常经营就够。
 *   ③ 防重复花钱：同一家店隔三十天再办下一回（两件
 *      合算冷却）。天气、夜里占比或日营收暂缺、今晚
 *      人流照常、现金不够，整笔不动并明说为什么。大
 *      额另过既有重大事项核对，没确认之前一分钱不动。
 *   ④ 一个月回看只读现账：每笔记录办时各环读数对眼
 *      下同一家店各环读数，满没满一个月、哪天回看摆
 *      明；近一个月与再往前一个月办过几回、共花多少
 *      对照。只看变化、不把变化都算到这一笔头上。不
 *      另记一份账。
 * 状态挂 GAME.state.cross.chain388a（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选店都
 * 不落键，第一次真确认干预才落键；旧档没有这一格照
 * 常打开，开局零变化。读档清洗只认白名单字段：记录
 * 须种类对、店编号与店名样子对、办时夜市人流确多或
 * 确少且与当时天气对得上、多卖少卖与办事花费照规矩
 * 重算对平、单号样子对且单号里的日子与记录日子对得
 * 上、日子不在往后，重复单号只留一笔；先按日子新旧
 * 排好再留最近六十笔，公司流水里对得上凭证的先留，
 * 假记录挤不掉真记录；同一家店挨得比三十天还近的后
 * 到记录不留；每家店上回日子与次数一律由留下的记录
 * 现算，单独塞进来的假日子不算数、堵不了真干预。文
 * 案只写游戏世界里的事，日期一律年月日，按钮不小于
 * 44px、带字带形，深玻璃面板浮在城市之上；行与按钮
 * 都能折行、不写死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 chain387b.js 之后（门店名单、
 *     天气、门口人流、成本那张卡都守卫读取，未拼入
 *     也不报错：读不到明说暂缺，干预会被婉拒、零副
 *     作用）。区块头尾标记见文件首尾两行；加块时同
 *     步把前一区块的 end 改成本文件区块头，本文件区
 *     块 end 写后一区块头；
 *   - 挂载：总部总览加独立容器 chain388aBox，再
 *     chain388aMount(容器) 一行（第二个参数可给整页
 *     重画回调，不给则卡内自重画）；或
 *     chain388aCardHTML() 摆卡 + chain388aBind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 chain388aRestore(存档里的
 *     cross.chain388a，旧档传 undefined 清残留），与
 *     chain387aRestore 同处调用；save.js 照同法登记：
 *     深裁豁免表加 chain388a: 1，恢复处加一行
 *     chain388a（函数不在场时走 _saveForceSubkey 兜
 *     底）。只读看现状调 chain388aView()（可传店编号
 *     或店名选一家）。动作入口：chain388aHelp(店编号,
 *     'stall'|'late') 先问一句、chain388aHelp(店编号,
 *     种类, true) 确认真办，或统一走
 *     chain388aAct('stall'|'late', 店编号, confirmed)。
 * 函数名查重：chain388a / _ch388a 前缀在 sandbox 内无
 * 重名（2026-12-18 grep 核过，node_modules 除外）。 */
var _ch388aParams = {
  coolDays: 30,           /* 同一家店隔这么久再办下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 干预记录留最近这么多笔 */
  busyPedPct: 105,        /* 夜市人流到平常百分之这么多算人多 */
  quietPedPct: 95,        /* 夜市人流到平常百分之这么多以下算人少 */
  stall: { baseYuan: 1200, revPct: 0.08, capYuan: 6000 },
  late: { baseYuan: 1800, revPct: 0.12, capYuan: 8000 },
  topRows: 8,             /* 卡上先摆最要紧的这么多家 */
};
var _ch388aKinds = ['stall', 'late'];
var _ch388aKindNames = { stall: '夜市口迎客', late: '夜班备货守摊' };
var _ch388aPhaseNames = { busy: '夜里人多', quiet: '夜里人少',
  calm: '夜里照常', closed: '没开门', missing: '夜里账暂缺' };
/* 各样天气夜市人流约是平常百分之几（与天气那本账同
 * 规矩：高温纳凉逛夜市的人多，寒潮暴雨夜里街上冷清） */
var _ch388aWx = {
  sun: { name: '晴', pedPct: 100 }, cloud: { name: '多云', pedPct: 98 },
  rain: { name: '雨', pedPct: 82 }, storm: { name: '暴雨', pedPct: 55 },
  snow: { name: '雪', pedPct: 65 }, fog: { name: '雾', pedPct: 80 },
  heat: { name: '高温', pedPct: 110 }, cold: { name: '寒潮', pedPct: 62 },
};
var _ch388aSelId = '';    /* 卡上点选的店，只存页面变量 */
var _ch388aMsg = '';
var _ch388aConfirm = '';  /* 先问一句时记下种类与店，只记在眼前 */
var _ch388aShowAll = false; /* 排行展开全部店，只存页面变量 */

/* ---------- 小工具 ---------- */
function _ch388aEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _ch388aNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ch388aRound1(n) { return Math.round((+n || 0) * 10) / 10; }
function _ch388aDay() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _ch388aDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ch388aYmd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _ch388aMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _ch388aState() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _ch388aIsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限数才认，读不到返回 null（暂缺，不编） */
function _ch388aReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _ch388aCash() {
  var st = _ch388aState();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _ch388aReject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _ch388aMsg = msg;
  return r;
}
function _ch388aKindId(v) {
  if (_ch388aKinds.indexOf(v) >= 0) return v;
  var hit = null;
  _ch388aKinds.forEach(function (k) {
    if (_ch388aKindNames[k] === v) hit = k;
  });
  return hit;
}
function _ch388aBadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照日营收算的跑动花费，封顶；清洗
 * 时照同一规矩重算对平。 */
function _ch388aCost(kind, dailyRevYuan) {
  var kp = _ch388aParams[kind];
  var basis = Math.max(0, Math.round(+dailyRevYuan || 0));
  var sub = Math.round(basis * kp.revPct / 100) * 100;
  var total = Math.min(kp.capYuan, kp.baseYuan + sub);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
/* 今晚约多卖少卖：日营收乘夜里占比乘夜市人流涨落，
 * 人多为正、人少为负；哪一格暂缺返回 null 明说暂缺。
 * 清洗时照同一规矩重算对平。 */
function _ch388aNightDelta(dailyRevYuan, nightSharePct, nightPedPct) {
  if (!(dailyRevYuan > 0) || !(nightSharePct > 0) ||
      !(nightPedPct > 0)) return null;
  return Math.round(dailyRevYuan * nightSharePct / 100 *
    (nightPedPct - 100) / 100);
}
function _ch388aPhaseOf(nightPedPct) {
  if (nightPedPct == null) return 'missing';
  if (nightPedPct >= _ch388aParams.busyPedPct) return 'busy';
  if (nightPedPct <= _ch388aParams.quietPedPct) return 'quiet';
  return 'calm';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _ch388aHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.chain388a &&
      typeof GAME.state.cross.chain388a === 'object' &&
      !Array.isArray(GAME.state.cross.chain388a));
  } catch (e) { return false; }
}
function _ch388aBlank(today) {
  var stores = {};
  try { Object.setPrototypeOf(stores, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, stores: stores, entries: [], agg: [] };
}
function _ch388aNextSeq(st0) {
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
 * 件、当时夜市人流几成、夜里占全天几成；清洗留记录
 * 时这类先留。 */
function _ch388aJournalVerified() {
  var hits = [];
  var st = _ch388aState();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('夜市口迎客 ') === 0 ? 'stall'
      : memo.indexOf('夜班备货守摊 ') === 0 ? 'late' : '';
    if (!kind) return;
    var m = /(?:YS|ZX)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = / 夜市人流约平常百分之(\d+) 夜里约占全天百分之([\d.]+)（单号 /.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'chain388a' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      day: Math.floor(_ch388aNum(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_ch388aNum(e.amountC, -10000000000000, 0, 0) / 100),
      nightPedPct: hM ? +hM[1] : null,
      nightSharePct: hM ? +hM[2] : null,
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
    if (!biz || biz.type !== 'chain388a' || biz.id == null) return;
    var amt = _ch388aNum(e.amountC, 0, 10000000000000, 0);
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
function _ch388aJournalCovered(day) {
  var st = _ch388aState();
  var money = st && _ch388aIsObj(st.money) ? st.money : null;
  if (!money || !Array.isArray(money.journal)) return false;
  try {
    if (typeof LEDGER === 'undefined' || !LEDGER ||
        typeof LEDGER.post !== 'function') return false;
  } catch (e) { return false; }
  var dropped = +money.journalDroppedDay;
  return !(isFinite(dropped) && dropped >= day);
}
/* 坏档清洗：只认白名单字段。记录须种类对、店编号与店
 * 名样子对、办时夜市人流确多或确少且与当时天气对得
 * 上、多卖少卖与办事花费照规矩重算对平、单号样子对
 * 且单号里的日子与记录日子对得上、日子不在往后。合
 * 格记录先全筛出来再排新旧截断，前面堆多少垃圾也挤
 * 不掉真记录；重复单号在流水验真排序之后才去重，同
 * 单号优先留流水对得上的那笔。同一家店挨得比三十天
 * 还近的后到记录不留；每家店上回日子与次数由留下的
 * 记录现算，单独塞的假日子不算数。只清洗已有状态，
 * 不给旧档添格。 */
function _ch388aClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ch388aDay();
  var P = _ch388aParams;
  var hits = _ch388aJournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _ch388aKindId(o.kind);
      if (!kind || _ch388aBadId(o.storeId)) return;
      var storeName = String(o.storeName || '').trim();
      if (!storeName || storeName.length > 60 || /[<>]/.test(storeName)) return;
      var phase = String(o.phaseBefore || '');
      if (['busy', 'quiet'].indexOf(phase) < 0) return;
      var wx = _ch388aWx[String(o.weatherBefore || '')];
      if (!wx) return;
      var pedPct = Math.round(_ch388aNum(o.nightPedPctBefore, 0, 200, 0));
      if (pedPct !== wx.pedPct || _ch388aPhaseOf(pedPct) !== phase) return;
      var opt = function (v, lo, hi, round1) {
        if (v == null) return null;
        var n = _ch388aReadNum(v, lo, hi);
        if (n == null) return undefined;
        return round1 ? _ch388aRound1(n) : Math.round(n);
      };
      var sharePct = opt(o.nightSharePctBefore, 0.1, 60, true);
      var rating = opt(o.ratingBefore, 0, 5, true);
      var health = opt(o.healthBefore, 0, 100, false);
      var seats = opt(o.seatsBefore, 0, 10000, false);
      if (sharePct === undefined || sharePct == null ||
          rating === undefined || health === undefined ||
          seats === undefined) return;
      var day = Math.round(_ch388aNum(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var dailyRev = Math.round(_ch388aNum(o.dailyRevBefore, 0, 100000000, 0));
      if (!(dailyRev > 0)) return;
      var delta = _ch388aNightDelta(dailyRev, sharePct, pedPct);
      if (Math.round(_ch388aNum(o.nightDeltaBefore, -1000000000, 1000000000, 0)) !== delta) return;
      if (Math.round(_ch388aNum(o.basisYuan, 0, 1e12, 0)) !== dailyRev) return;
      var cost = _ch388aCost(kind, dailyRev);
      if (Math.round(_ch388aNum(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_ch388aNum(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_ch388aNum(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = /^(?:YS|ZX)-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _ch388aYmd(day)) return;
      entries.push({
        id: 'chain388a-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _ch388aKindNames[kind],
        storeId: String(o.storeId), storeName: storeName,
        phaseBefore: phase, weatherBefore: String(o.weatherBefore),
        weatherNameBefore: wx.name, nightPedPctBefore: pedPct,
        nightSharePctBefore: sharePct, dailyRevBefore: dailyRev,
        nightDeltaBefore: delta, ratingBefore: rating,
        healthBefore: health, seatsBefore: seats,
        basisYuan: dailyRev,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （店编号对上）加单号、日子、金额、摘要里的种类、
   * 夜市人流与夜里占比，假记录换一家店、换个种类抢不
   * 到真记录那笔流水；认领次序按记录内容定死，不靠存
   * 档里摆的先后。 */
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  entries.forEach(function (e) { e._sortKey = JSON.stringify(e); });
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    return a._sortKey < b._sortKey ? -1 : a._sortKey > b._sortKey ? 1 : 0;
  }).forEach(function (e) {
    var bucket = hitsByDoc[e.docNo] || [];
    for (var i = 0; i < bucket.length; i++) {
      if (bucket[i].docNo === e.docNo && bucket[i].day === e.day &&
          bucket[i].amountYuan === e.totalYuan &&
          bucket[i].bizId === e.storeId && bucket[i].kind === e.kind &&
          bucket[i].nightPedPct === e.nightPedPctBefore &&
          bucket[i].nightSharePct === e.nightSharePctBefore) {
        bucket.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  entries.forEach(function (e) { delete e._sortKey; });
  entries = entries.filter(function (e) {
    return e.verified || !_ch388aJournalCovered(e.day);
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
  var latestByStore = Object.create(null);
  entries.forEach(function (e) {
    var cur = latestByStore[e.storeId];
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      latestByStore[e.storeId] = e;
    }
  });
  /* 每家最近一笔至多留上限四倍：按已排好的先后（验真
   * 在前、日子新在前）取，坏档塞十万家也放大不了。 */
  var kept = [];
  var keptSet = new Set();
  var keptDays = Object.create(null);
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e);
    (keptDays[e.storeId] || (keptDays[e.storeId] = [])).push(e.day);
  };
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap * 4) return;
    if (latestByStore[e.storeId] === e) keepOne(e);
  });
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || keptSet.has(e)) return;
    var days = keptDays[e.storeId] || [];
    var clash = days.some(function (d) {
      return Math.abs(d - e.day) < P.coolDays;
    });
    if (!clash) keepOne(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var storeRecs = {};
  try { Object.setPrototypeOf(storeRecs, null); } catch (e) {}
  var seq = 0;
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
  var _st425 = _ch388aState();
  var _mo425 = _st425 && _ch388aIsObj(_st425.money) ? _st425.money : null;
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
      Math.round(_ch388aNum(st.engagedDay, 0, 100000, 0))),
    stores: storeRecs, entries: entries, agg: _agg425,
  };
}
function _ch388aPeek() {
  if (!_ch388aHasState()) return null;
  try {
    var clean = _ch388aClean(GAME.state.cross.chain388a);
    if (clean) GAME.state.cross.chain388a = clean;
    return clean;
  } catch (e) { return null; }
}
function _ch388aEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ch388aHasState()) GAME.state.cross.chain388a = _ch388aBlank(_ch388aDay());
  return _ch388aPeek();
}
/* 读档后以存档为准：传存档里的 chain388a，旧档传
 * undefined 删掉残留，不串档。 */
function chain388aRestore(saved) {
  if (arguments.length === 0) return _ch388aPeek();
  _ch388aMsg = ''; _ch388aConfirm = ''; _ch388aSelId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.chain388a =
      _ch388aClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.chain388a;
  }
  return _ch388aPeek();
}

/* ---------- 读现账（只读，不落键、不替别家的账落键） ---------- */
/* 公司本月利润：守卫读成本那张卡的公司口径，读不到明
 * 说暂缺，不编利润。 */
function _ch388aCompanyProfit() {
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
/* 天气账读数时会顺手补它自己的懒种子、记住看的是哪座
 * 城。只看卡不该改账：读之前把那一格原样记下，读完放
 * 回去。同步读数，中间没有别的事插进来，放回是安全的。 */
function _ch388aReadOnly(fn) {
  var state = _ch388aState();
  if (!state) return fn();
  var hadEco = _ch388aIsObj(state.eco);
  var hadDyn = !!(hadEco && _ch388aIsObj(state.eco.dyn242));
  var dynCopy = null;
  if (hadDyn) {
    try { dynCopy = JSON.stringify(state.eco.dyn242); } catch (e) { dynCopy = null; }
  }
  try {
    return fn();
  } finally {
    try {
      if (!hadEco) delete state.eco;
      else if (!hadDyn) delete state.eco.dyn242;
      else if (dynCopy != null) state.eco.dyn242 = JSON.parse(dynCopy);
    } catch (e) {}
  }
}
/* 一座城今晚的天气与夜市人流：守卫读天气那本账，城认
 * 不出、天气对不上夜市人流规矩都返回 null 明说暂缺，
 * 不拿别座城的天气冒充。同一座城只读一回。 */
function _ch388aWeather(cityRaw, today, cache) {
  var key = String(cityRaw || '');
  if (Object.prototype.hasOwnProperty.call(cache, key)) return cache[key];
  var out = null;
  try {
    if (typeof DynCity !== 'undefined' && DynCity &&
        typeof DynCity.wxCityKey === 'function' &&
        typeof DynCity.wxOfDay === 'function' &&
        typeof DynCity.wxOpsFactors === 'function') {
      var city = DynCity.wxCityKey(key);
      if (city) {
        var w = DynCity.wxOfDay(today, { city: city });
        var wx = w && _ch388aWx[String(w.weather || '')];
        if (wx) {
          var ops = DynCity.wxOpsFactors(w.weather);
          var pedPct = ops && isFinite(+ops.nightPed)
            ? Math.round(+ops.nightPed * 100) : null;
          if (pedPct === wx.pedPct) {
            out = { city: String(city).slice(0, 20),
              weather: String(w.weather),
              weatherName: String(w.name || wx.name).slice(0, 8),
              temp: _ch388aReadNum(w.temp, -60, 60),
              nightPedPct: pedPct };
          }
        }
      }
    }
  } catch (e) { out = null; }
  cache[key] = out;
  return out;
}
/* 夜里占全天人流几成：守卫读门口人流那本账的夜里一
 * 档，读不到返回 null 明说暂缺，不拿单量硬编占比。 */
function _ch388aNightFlow(store, today) {
  try {
    if (typeof popFlowOf !== 'function') return null;
    var v = popFlowOf(store, today);
    if (!v || !_ch388aIsObj(v) || !Array.isArray(v.periods)) return null;
    var night = null;
    v.periods.forEach(function (p) {
      if (p && p.id === 'night') night = p;
    });
    if (!night || !isFinite(+night.share)) return null;
    var sharePct = _ch388aRound1(+night.share * 100);
    if (!(sharePct > 0) || sharePct > 60) return null;
    return { nightSharePct: sharePct,
      dayName: String(v.dayName || '').slice(0, 20),
      rough: !!v.rough };
  } catch (e) { return null; }
}
/* 一家店今晚这一串：什么天、人流几成、夜里占比、多卖
 * 少卖、座位接不接得住。只窥视门店原格与守卫读数。 */
function _ch388aRow(s, today, wxCache) {
  var ld = _ch388aIsObj(s.lastDay) ? s.lastDay : {};
  var lastRev = _ch388aReadNum(ld.revenue, 0, 100000000);
  var todayRev = _ch388aReadNum(s.revenue, 0, 100000000);
  var dailyRev = lastRev > 0 ? Math.round(lastRev)
    : todayRev > 0 ? Math.round(todayRev) : null;
  var dailyRevSrc = lastRev > 0 ? '昨日结算' : todayRev > 0 ? '今日' : '';
  var ordersRaw = lastRev > 0 ? _ch388aReadNum(ld.orders, 0, 1000000)
    : _ch388aReadNum(s.todayCust, 0, 1000000);
  var orders = ordersRaw > 0 ? Math.round(ordersRaw) : null;
  var open = !s.status || s.status === '营业中';
  var wx = open ? _ch388aWeather(s.city, today, wxCache) : null;
  var flow = open ? _ch388aNightFlow(s, today) : null;
  var pedPct = wx ? wx.nightPedPct : null;
  var sharePct = flow ? flow.nightSharePct : null;
  var phase = !open ? 'closed'
    : (!wx || !flow) ? 'missing' : _ch388aPhaseOf(pedPct);
  var delta = _ch388aNightDelta(dailyRev, sharePct, pedPct);
  var nightOrders = (orders != null && sharePct != null && pedPct != null)
    ? Math.round(orders * sharePct / 100 * pedPct / 100) : null;
  var rating0 = _ch388aReadNum(s.rating, 0, 5);
  var health0 = _ch388aReadNum(s.health, 0, 100);
  var rawName = String(s.name || '').trim().slice(0, 60);
  var row = {
    id: String(s.id), rawId: s.id,
    name: rawName || '没名字的店',
    nameOk: !!rawName && !/[<>]/.test(rawName),
    city: String(s.city || '').trim().slice(0, 20),
    zone: String(s.zone || '').trim().slice(0, 30),
    kind: String(s.kind || '').trim().slice(0, 20),
    mgr: String(s.mgr || '').trim().slice(0, 24),
    status: String(s.status || '营业中').slice(0, 20),
    open: open,
    seats: _ch388aReadNum(s.seats, 0, 10000) == null
      ? null : Math.round(s.seats),
    rating: rating0 == null ? null : _ch388aRound1(rating0),
    health: health0 == null ? null : Math.round(health0),
    phase: phase, phaseName: _ch388aPhaseNames[phase],
    eligible: phase === 'busy' || phase === 'quiet',
    weather: wx ? wx.weather : null,
    weatherName: wx ? wx.weatherName : '',
    wxCity: wx ? wx.city : '',
    temp: wx ? wx.temp : null,
    nightPedPct: pedPct, nightSharePct: sharePct,
    dayName: flow ? flow.dayName : '', rough: flow ? flow.rough : false,
    dailyRevYuan: dailyRev, dailyRevSrc: dailyRevSrc,
    orders: orders, nightOrders: nightOrders,
    ticketYuan: dailyRev != null && orders > 0
      ? Math.round(dailyRev / orders) : null,
    netProfitYuan: _ch388aReadNum(ld.netProfit, -100000000, 100000000) == null
      ? null : Math.round(ld.netProfit),
    nightDeltaYuan: delta,
    helpCount: 0, lastDay: 0, lastTxt: '', nextDay: 0, nextTxt: '',
    missing: [],
  };
  if (open && !wx) row.missing.push('今晚天气与夜市人流');
  if (open && !flow) row.missing.push('夜里占全天人流几成');
  if (dailyRev == null) row.missing.push('日营收');
  if (row.rating == null) row.missing.push('评分');
  return row;
}
function _ch388aBook(today, st) {
  var state = _ch388aState();
  var list = state && _ch388aIsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  var book = { known: false, rows: [], storeCount: null,
    openCount: null, busyCount: 0, quietCount: 0,
    nightDeltaTotal: null, totalDailyRevYuan: null, missing: [] };
  if (!list) {
    book.missing = ['门店名单', '今晚天气与夜市人流', '日营收'];
    return book;
  }
  var seen = Object.create(null);
  var wxCache = Object.create(null);
  var deltaSum = 0, deltaKnown = 0, revSum = 0, revKnown = 0;
  var build = function () {
    list.slice(0, 1000).forEach(function (s) {
      if (!_ch388aIsObj(s) || _ch388aBadId(s.id)) return;
      var key = String(s.id);
      if (seen[key]) return;
      seen[key] = true;
      var row = _ch388aRow(s, today, wxCache);
      var rec = st && st.stores ? st.stores[key] : null;
      if (rec) {
        row.helpCount = rec.count;
        row.lastDay = rec.lastDay;
        row.lastTxt = rec.lastDay ? _ch388aDate(rec.lastDay) : '';
        row.nextDay = rec.lastDay ? rec.lastDay + _ch388aParams.coolDays : 0;
        row.nextTxt = row.nextDay > today ? _ch388aDate(row.nextDay) : '';
      }
      if (row.phase === 'busy') book.busyCount++;
      if (row.phase === 'quiet') book.quietCount++;
      if (row.eligible && row.nightDeltaYuan != null) {
        deltaSum += row.nightDeltaYuan; deltaKnown++;
      }
      if (row.open && row.dailyRevYuan != null) {
        revSum += row.dailyRevYuan; revKnown++;
      }
      book.rows.push(row);
    });
  };
  _ch388aReadOnly(build);
  book.storeCount = book.rows.length;
  book.openCount = book.rows.filter(function (r) { return r.open; }).length;
  book.known = book.storeCount > 0;
  if (deltaKnown) book.nightDeltaTotal = deltaSum;
  if (revKnown) book.totalDailyRevYuan = revSum;
  /* 夜里人多或人少的排最前（多卖少卖越要紧越靠前），
   * 照常的其次，没开门与账暂缺的排后面 */
  var rank = { busy: 0, quiet: 0, calm: 1, closed: 2, missing: 2 };
  book.rows.sort(function (a, b) {
    if (rank[a.phase] !== rank[b.phase]) return rank[a.phase] - rank[b.phase];
    return Math.abs(b.nightDeltaYuan || 0) - Math.abs(a.nightDeltaYuan || 0);
  });
  if (!book.storeCount) book.missing.push('门店名单');
  else if (!book.busyCount && !book.quietCount) {
    book.missing.push('今晚夜市人多或人少的店');
  }
  return book;
}
/* 干预一回的账：照日营收算办事花费，能不能办、为什么
 * 不能，都在这里说清。 */
function _ch388aStep(row, kind, today, cash) {
  var cost = row && row.dailyRevYuan > 0
    ? _ch388aCost(kind, row.dailyRevYuan)
    : { baseYuan: _ch388aParams[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!row) why = '没认出这是哪家店';
  else if (_ch388aBadId(row.id) || !row.nameOk) {
    why = '这家店的编号或名字暂缺，先把门店账记细了再办';
  } else if (row.phase === 'closed') {
    why = row.name + '眼下' + row.status + '，没开门迎客，夜市人再多也接不住，不凭空花钱';
  } else if (row.phase === 'missing') {
    why = row.name + '的' + row.missing.join('、') +
      '有一格暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.phase === 'calm') {
    why = row.name + '今晚' + row.weatherName + '，夜市人流约平常百分之' +
      row.nightPedPct + '，夜里照常，眼下' + _ch388aKindNames[kind] +
      '是白花钱，日常经营就够了';
  } else if (row.dailyRevYuan == null) {
    why = row.name + '的日营收暂缺，先把账记细了再办，免得闭着眼睛花钱';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚给这家店办过，' +
      row.nextTxt + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _ch388aMoney(cost.totalYuan) +
      '，公司现金只有 ' + _ch388aMoney(cash) + '，还差 ' +
      _ch388aMoney(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _ch388aKindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan,
    basisYuan: row ? row.dailyRevYuan : null,
    can: !why, why: why || '现在就可以办',
  };
}
/* 选中店的链条逐环摆：每一环读数与一句话，读不到明
 * 说暂缺；现金摆哪头与四方关系各占一环。 */
function _ch388aChain(row, group) {
  var steps = [];
  if (!row) return steps;
  var mgrTxt = row.mgr ? '店长' + row.mgr : '这家店的店长';
  var place = [row.city, row.zone].filter(Boolean).join(' · ');
  /* 一、今晚什么天、夜市多少人 */
  var wxText, wxValue;
  if (row.phase === 'closed') {
    wxText = row.name + '眼下' + row.status + '，没开门，今晚夜市人多人少' +
      '都传不到这家店账上；重新开门了这里就会摆出来。';
    wxValue = '没开门';
  } else if (!row.weather) {
    wxText = row.name + (place ? '在' + place : '') +
      '，今晚天气与夜市人流暂缺：所在城的天气账还没对上，' +
      '不拿别座城的天气冒充、不编人流。';
    wxValue = '暂缺';
  } else {
    wxText = row.name + (place ? '在' + place : '') + '，今晚' +
      (row.wxCity || row.city) + row.weatherName +
      (row.temp != null ? '、约 ' + Math.round(row.temp) + ' 度' : '') +
      '，夜市人流约是平常的百分之' + row.nightPedPct +
      (row.phase === 'busy'
        ? '。天热，出来纳凉逛夜市的人多，街口到店门口这一截人来人往，' +
          '接得住就是多卖，接不住人就散到别家摊子。'
        : row.phase === 'quiet'
          ? '。天不好，夜里街上冷清，逛夜市的人少，店门口这一截跟着清淡，' +
            '备多了损耗、备少了又怕零星客人扑空。'
          : '。夜里人流照常，不多不少，靠日常招呼就够。');
    wxValue = row.weatherName + ' · 人流约平常百分之' + row.nightPedPct;
  }
  steps.push({ key: 'weather', label: '一、今晚什么天、夜市多少人',
    known: !!row.weather, value: wxValue, text: wxText });
  /* 二、夜里占全天多少 */
  var shareText;
  if (row.nightSharePct == null) {
    shareText = row.name + '夜里占全天人流几成暂缺：门口人流那本账' +
      '还没摆上桌，先算不了，不拿单量硬编一个占比。';
  } else {
    shareText = row.name + '门口人流里，夜里这一截约占全天百分之' +
      row.nightSharePct + (row.dayName ? '（今天是' + row.dayName + '）' : '') +
      (row.rough ? '，街坊构成是粗估的，这个占比也是约数' : '') +
      (row.orders != null
        ? '；一天约 ' + row.orders + ' 单，照今晚人流折算夜里约 ' +
          row.nightOrders + ' 单' : '；一天多少单暂缺') +
      '。夜里占比越重，夜市人多人少传到这家店账上越明显；' +
      '占比轻的店，夜市再热闹也只是添个零头。';
  }
  steps.push({ key: 'share', label: '二、夜里占全天多少',
    known: row.nightSharePct != null,
    value: row.nightSharePct == null ? '暂缺'
      : '夜里约占全天百分之' + row.nightSharePct,
    text: shareText });
  /* 三、今晚约多卖少卖多少 */
  var deltaText;
  if (row.nightDeltaYuan == null) {
    deltaText = row.name + '今晚约多卖少卖多少暂缺：' +
      (row.phase === 'closed' ? '没开门'
        : !row.weather ? '今晚天气与夜市人流'
        : row.nightSharePct == null ? '夜里占比'
        : '日营收') +
      '有一格没记上，先算不了，不拿零冒充。';
  } else if (row.nightDeltaYuan === 0) {
    deltaText = row.name + '日营收约 ' + _ch388aMoney(row.dailyRevYuan) +
      '（' + row.dailyRevSrc + '），今晚夜市人流照常，' +
      '夜里这一截约不多卖也不少卖。';
  } else {
    deltaText = row.name + '日营收约 ' + _ch388aMoney(row.dailyRevYuan) +
      '（' + row.dailyRevSrc + '）' +
      (row.ticketYuan != null ? '、客单约 ' + _ch388aMoney(row.ticketYuan) : '') +
      '，夜里约占全天百分之' + row.nightSharePct + '、人流约平常百分之' +
      row.nightPedPct + '，今晚约' +
      (row.nightDeltaYuan > 0
        ? '多卖 ' + _ch388aMoney(row.nightDeltaYuan)
        : '少卖 ' + _ch388aMoney(-row.nightDeltaYuan)) + '（估算）。' +
      (row.nightDeltaYuan > 0
        ? '这截钱在街上走着，接进店里才是营收；迎客跟不上、' +
          '出餐排长队，人转身就去夜市摊子了。'
        : '这截营收今晚多半漏掉，房租人工照旧走；备货还照平常备，' +
          '卖不掉的食材就是损耗。') +
      '真卖多少由门店那本账记，这里不另加不另扣现金，' +
      '人流涨落也不重复算。';
  }
  steps.push({ key: 'delta', label: '三、今晚约多卖少卖多少',
    known: row.nightDeltaYuan != null,
    value: row.nightDeltaYuan == null ? '暂缺'
      : row.nightDeltaYuan > 0 ? '约多卖 ' + _ch388aMoney(row.nightDeltaYuan)
      : row.nightDeltaYuan < 0 ? '约少卖 ' + _ch388aMoney(-row.nightDeltaYuan)
      : '照常',
    text: deltaText });
  /* 四、座位与夜班接不接得住 */
  var seatText;
  if (row.phase === 'closed') {
    seatText = row.name + '没开门，座位与夜班眼下都用不上。';
  } else {
    seatText = row.name +
      (row.seats != null ? '有 ' + row.seats + ' 个座位' : '座位暂缺') +
      (row.nightOrders != null ? '，今晚夜里约 ' + row.nightOrders + ' 单' : '') +
      (row.rating != null ? '，眼下评分 ' + row.rating + ' 分' : '，评分暂缺') +
      (row.health != null ? '、店况 ' + row.health + ' 分' : '') + '。' +
      (row.phase === 'busy'
        ? '人多时拼的是翻台与出餐：座位坐满、后厨压单，逛夜市的人' +
          '没耐心久等，招呼与备货有一头掉链子，多卖的那截就漏掉。'
        : row.phase === 'quiet'
          ? '人少时拼的是别浪费：夜班人手与备货照平常排，' +
            '人工食材钱照走，营收却少一截，损耗最容易在这种夜里冒出来。'
          : '夜里照常，座位与夜班照平常排就够。');
  }
  steps.push({ key: 'seats', label: '四、座位与夜班接不接得住',
    known: row.open && row.seats != null,
    value: row.seats == null ? '暂缺' : row.seats + ' 个座位' +
      (row.rating != null ? ' · 评分 ' + row.rating : ''),
    text: seatText });
  /* 五、传到门店与集团账 */
  var moneyText;
  if (row.nightDeltaYuan == null) {
    moneyText = row.name + '今晚多卖少卖暂缺，传到账上多少先算不了；' +
      '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch388aMoney(group.cashYuan)) + '。';
  } else {
    moneyText = row.name + '今晚约' +
      (row.nightDeltaYuan >= 0
        ? '多卖 ' + _ch388aMoney(row.nightDeltaYuan)
        : '少卖 ' + _ch388aMoney(-row.nightDeltaYuan)) + '（估算）' +
      (row.dailyRevYuan > 0
        ? '，约占这家店一天营收百分之' +
          _ch388aRound1(Math.abs(row.nightDeltaYuan) / row.dailyRevYuan * 100)
        : '') +
      (group.busyCount || group.quietCount
        ? '；眼下夜里人多的店 ' + group.busyCount + ' 家、人少的 ' +
          group.quietCount + ' 家' +
          (group.nightDeltaTotal != null
            ? '，这几家今晚合计约' +
              (group.nightDeltaTotal >= 0
                ? '多卖 ' + _ch388aMoney(group.nightDeltaTotal)
                : '少卖 ' + _ch388aMoney(-group.nightDeltaTotal)) + '（估算）'
            : '')
        : '') +
      '。公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _ch388aMoney(group.cashYuan)) +
      (group.companyProfit
        ? '，' + (group.companyProfit.ymTxt || '本月') + '公司利润约 ' +
          _ch388aMoney(group.companyProfit.profitYuan)
        : '，公司本月利润暂缺') +
      '。一座城夜里冷清，先动的是这座城几家店的夜里营收，' +
      '再动集团现金与利润；别座城天气不一样，不跟着一起变。';
  }
  steps.push({ key: 'money', label: '五、传到门店与集团账',
    known: row.nightDeltaYuan != null,
    value: row.nightDeltaYuan == null ? '暂缺'
      : (row.nightDeltaYuan >= 0 ? '约多卖 ' : '约少卖 ') +
        _ch388aMoney(Math.abs(row.nightDeltaYuan)),
    text: moneyText });
  /* 六、现金摆哪头 */
  var stallCost = row.dailyRevYuan > 0
    ? _ch388aCost('stall', row.dailyRevYuan).totalYuan : null;
  var lateCost = row.dailyRevYuan > 0
    ? _ch388aCost('late', row.dailyRevYuan).totalYuan : null;
  var oppText;
  if (stallCost == null || !row.eligible) {
    oppText = row.phase === 'calm'
      ? '今晚夜市人流照常，夜市口迎客与夜班备货守摊眼下都是白花钱；' +
        '现金留着，等哪晚人多或人少再比。'
      : '日营收暂缺或这家店今晚夜里账暂缺，夜市口迎客与夜班备货守摊' +
        '哪头划算先算不了；现金先留在公司账上，等账记进来再比。';
  } else {
    oppText = '夜市口迎客眼下要花 ' + _ch388aMoney(stallCost) +
      '，现金先出去这一截，换的是把逛夜市那拨人往店里引；' +
      '夜班备货守摊花 ' + _ch388aMoney(lateCost) +
      '，贵些，备货与夜班先排稳，人多时出餐不掉链子、' +
      '人少时少备少损耗。什么都不办，今晚约' +
      (row.nightDeltaYuan >= 0
        ? '多卖的 ' + _ch388aMoney(row.nightDeltaYuan) +
          ' 能接多少全看店里临场招呼'
        : '少卖的 ' + _ch388aMoney(-row.nightDeltaYuan) +
          ' 就靠日常慢慢补、备多了的损耗自己担') +
      '；迎客跟一天营收比约是 ' +
      _ch388aRound1(stallCost / Math.max(1, row.dailyRevYuan) * 100) +
      '%。哪头划算，看今晚人多还是人少、夜里占比多重、' +
      '评分多少、现金眼下紧不紧。真卖多少仍走门店那条路，' +
      '这一笔不重复算。';
  }
  steps.push({ key: 'opportunity', label: '六、夜市口迎客还是夜班守摊',
    known: stallCost != null && row.eligible,
    value: row.nightDeltaYuan != null
      ? (row.nightDeltaYuan >= 0 ? '约多卖 ' : '约少卖 ') +
        _ch388aMoney(Math.abs(row.nightDeltaYuan)) : '暂缺',
    text: oppText });
  /* 七、四方关系 */
  steps.push({ key: 'people', label: '七、谁和谁连着', known: true,
    value: row.name,
    text: mgrTxt + '守夜市这一截：人多时带人到街口迎客、盯翻台，' +
      '人少时收备货、排夜班别浪费；夜班伙计备货守摊，出餐快慢、' +
      '损耗多少都在他们手里，累了招呼就跟不上；夜市摊主与街坊' +
      '是同一条街上的人，摊子热闹把人引来、也跟店里抢同一拨客人，' +
      '街坊逛夜市顺路进店，吃得好下回还来、等太久转身去摊子；' +
      '总部运营看各城天气与夜里营收，老板亲手定迎客还是守摊。' +
      '夜市先动的是街上多少人，跟着动的是夜里单量与多卖少卖，' +
      '再往后才是门店营收、损耗、口碑与集团现金；拖着不理，' +
      '人多时接不住、人少时白损耗。' });
  return steps;
}
/* ---------- 一个月回看：办时各环读数对眼下同一家店 ---------- */
function _ch388aEntryView(e, rowById, today) {
  var row = rowById[e.storeId] || null;
  var dueDay = e.day + _ch388aParams.windowDays;
  var cmp = function (label, before, now) {
    if (before == null && now == null) return '';
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var deltaTxt = function (v) {
    return v == null ? null
      : v >= 0 ? '约多卖 ' + _ch388aMoney(v) : '约少卖 ' + _ch388aMoney(-v);
  };
  var parts = [
    cmp('夜里样子', _ch388aPhaseNames[e.phaseBefore],
      row ? row.phaseName : null),
    cmp('天气', e.weatherNameBefore, row && row.weatherName ? row.weatherName : null),
    cmp('夜市人流', '约平常百分之' + e.nightPedPctBefore,
      row && row.nightPedPct != null ? '约平常百分之' + row.nightPedPct : null),
    cmp('夜里占比', '约占全天百分之' + e.nightSharePctBefore,
      row && row.nightSharePct != null
        ? '约占全天百分之' + row.nightSharePct : null),
    cmp('日营收', _ch388aMoney(e.dailyRevBefore),
      row && row.dailyRevYuan != null
        ? _ch388aMoney(row.dailyRevYuan) : null),
    cmp('今晚多卖少卖', deltaTxt(e.nightDeltaBefore),
      row ? deltaTxt(row.nightDeltaYuan) : null),
    cmp('评分', e.ratingBefore, row && row.rating != null ? row.rating : null),
  ].filter(Boolean);
  var text = _ch388aDate(e.day) + '给' + e.storeName + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' +
    _ch388aMoney(e.totalYuan) + '；' + parts.join('；') +
    (!row ? '。这家店眼下不在门店名单上，变化先对照不了。'
      : today >= dueDay
        ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
        : '。还没满一个月，' + _ch388aDate(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    storeId: e.storeId, storeName: e.storeName,
    phaseBefore: e.phaseBefore, phaseNow: row ? row.phase : null,
    weatherBefore: e.weatherBefore,
    weatherNow: row ? row.weather : null,
    nightPedPctBefore: e.nightPedPctBefore,
    nightPedPctNow: row ? row.nightPedPct : null,
    nightSharePctBefore: e.nightSharePctBefore,
    nightSharePctNow: row ? row.nightSharePct : null,
    dailyRevBefore: e.dailyRevBefore,
    dailyRevNow: row ? row.dailyRevYuan : null,
    nightDeltaBefore: e.nightDeltaBefore,
    nightDeltaNow: row ? row.nightDeltaYuan : null,
    ratingBefore: e.ratingBefore, ratingNow: row ? row.rating : null,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _ch388aDate(e.day),
    dueTxt: _ch388aDate(dueDay), due: today >= dueDay,
    text: text,
  };
}
function _ch388aReview(st, rowById, today) {
  var P = _ch388aParams;
  var history = st ? st.entries.map(function (e) {
    return _ch388aEntryView(e, rowById, today);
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
      _ch388aMoney(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _ch388aMoney(earlier.totalYuan) +
      '。每回办时什么天、夜市人流几成、夜里占比多少、' +
      '约多卖少卖多少，眼下各是多少，都在下面对照。'
    : '近一个月还没亲手给哪家店办夜市口迎客或夜班备货守摊' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _ch388aMoney(earlier.totalYuan) + '。'
        : '；哪家店今晚夜里人多或人少，就亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状 ---------- */
function chain388aView(selId) {
  var P = _ch388aParams;
  var today = _ch388aDay();
  var cash = _ch388aCash();
  var st = _ch388aPeek();
  var book = _ch388aBook(today, st);
  var rowById = Object.create(null);
  book.rows.forEach(function (r) { rowById[r.id] = r; });
  var group = {
    cashYuan: cash,
    storeKnown: book.known,
    storeCount: book.storeCount, openCount: book.openCount,
    busyCount: book.busyCount, quietCount: book.quietCount,
    nightDeltaTotal: book.nightDeltaTotal,
    totalDailyRevYuan: book.totalDailyRevYuan,
    companyProfit: _ch388aCompanyProfit(),
  };
  var want = selId != null && selId !== '' ? String(selId) : _ch388aSelId;
  var sel = want ? rowById[want] || null : null;
  if (!sel && want) {
    book.rows.forEach(function (r) { if (!sel && r.name === want) sel = r; });
  }
  if (!sel) sel = book.rows[0] || null;
  var missing = [];
  if (!book.storeCount) {
    missing.push('门店名单暂缺，哪家店今晚夜里人多先看不了，不编人流。');
  } else if (!book.busyCount && !book.quietCount) {
    missing.push('今晚没有夜市人多或人少的店，这串先摆照常的夜里，不编人流。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  if (sel && sel.missing.length) {
    missing.push(sel.name + '的' + sel.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  var review = _ch388aReview(st, rowById, today);
  var text;
  if (!book.rows.length) {
    text = '门店名单还没对上，夜市人流这串先看不了，不编天气、不编人流。';
  } else {
    text = '门店名单上 ' + book.storeCount + ' 家店，今晚夜里人多的 ' +
      book.busyCount + ' 家、人少的 ' + book.quietCount + ' 家' +
      (book.nightDeltaTotal != null
        ? '，这几家今晚合计约' +
          (book.nightDeltaTotal >= 0
            ? '多卖 ' + _ch388aMoney(book.nightDeltaTotal)
            : '少卖 ' + _ch388aMoney(-book.nightDeltaTotal)) + '（估算）' : '') +
      '。眼下看的是' + sel.name + '（' + sel.phaseName + '）' +
      (sel.weatherName ? '，今晚' + sel.weatherName : '') +
      (sel.nightPedPct != null
        ? '，夜市人流约平常百分之' + sel.nightPedPct : '') +
      (sel.nightDeltaYuan != null && sel.nightDeltaYuan !== 0
        ? '，约' + (sel.nightDeltaYuan > 0 ? '多卖 ' : '少卖 ') +
          _ch388aMoney(Math.abs(sel.nightDeltaYuan)) : '') +
      '。' + (cash == null ? '' : '公司现金眼下 ' + _ch388aMoney(cash) + '。');
  }
  return {
    known: book.rows.length > 0, day: today, dateTxt: _ch388aDate(today),
    cashYuan: cash, group: group,
    rows: book.rows.slice(0, P.topRows), allRows: book.rows,
    selId: sel ? sel.id : '', sel: sel,
    chain: sel ? _ch388aChain(sel, group) : [],
    steps: sel ? {
      stall: _ch388aStep(sel, 'stall', today, cash),
      late: _ch388aStep(sel, 'late', today, cash),
    } : null,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _ch388aGate(fee, opts, what) {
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
      _ch388aMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ch388aGateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _ch388aGateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：夜市口迎客与夜班备货守摊的办事费
 * 只从这里走，misc 科目、挂这家店编号。付不出去整笔
 * 不动。 */
function _ch388aPayCompany(total, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'chain388a', id: storeId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付了钱记录却没留住时的退回出口：照原金额退回公司现
 * 金、摘要写清退回与单号，不冒充干预凭证；退不回去
 * 就明说，不装没事。 */
function _ch388aRefundCompany(total, docNo, bizId) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'chain388a', id: bizId },
          memo: why }));
  } catch (e) { return false; }
}
/* 付钱后验记录存活：照白名单再收一遍后这张单还在，
 * 才算真办成；不在就是快照越界被清洗丢掉，须退钱。 */
function _ch388aRecordAlive(docNo) {
  var st = _ch388aPeek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}

/* ---------- 亲手干预：夜市口迎客 / 夜班备货守摊（两步确认） ---------- */
function chain388aHelp(storeId, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _ch388aKindId(kindName);
  if (!kind) {
    return _ch388aReject('kind',
      '没认出办哪一件，先选夜市口迎客还是夜班备货守摊再办，钱一分没动。');
  }
  var view0 = chain388aView(storeId);
  var row0 = view0.sel;
  if (!row0 || String(row0.id) !== String(storeId)) {
    return _ch388aReject('store',
      '门店名单上没认出这家店，先选一家再办，钱一分没动。');
  }
  var today = _ch388aDay();
  var view = view0;
  var row = row0;
  var step = view.steps ? view.steps[kind] : null;
  if (!step || !step.can) {
    return _ch388aReject('help',
      row.name + '这一回先办不了：' +
        (step ? step.why : '这家店的账暂缺') + '，钱一分没动。',
      { storeId: row.id, kind: kind, phase: row.phase,
        totalYuan: step ? step.totalYuan : 0 });
  }
  /* v4.21审计：确认绑全快照（整行样子+现金+日子），问后漂移重确认。 */
  var confirmKey421 = kind + ':' +
    (row.id != null ? row.id : row.dishId) + ':' + step.totalYuan +
    ':' + today + ':' + row.phase + ':' +
    JSON.stringify(row) + ':' + view.cashYuan;
  if (confirmed !== true) {
    _ch388aConfirm = confirmKey421;
    _ch388aSelId = row.id;
    return _ch388aReject('confirm',
      '真要给' + row.name + '办' + step.kindName + '吗？今晚' +
      (row.wxCity || row.city) + row.weatherName + '，夜市人流约平常百分之' +
      row.nightPedPct + '，夜里约占全天百分之' + row.nightSharePct +
      '，日营收约 ' + _ch388aMoney(row.dailyRevYuan) +
      '，今晚约' + (row.nightDeltaYuan >= 0 ? '多卖 ' : '少卖 ') +
      _ch388aMoney(Math.abs(row.nightDeltaYuan)) + '（估算）' +
      (row.rating != null ? '，评分 ' + row.rating + ' 分' : '，评分暂缺') +
      '。' + (kind === 'stall'
        ? '店长带人在夜市口迎客、把逛夜市那拨人往店里引，办事底钱 '
        : '夜班伙计提前备货守摊、人多时出餐不掉链子人少时少备少损耗，办事底钱 ') +
      _ch388aMoney(step.baseYuan) + '、跑动花费 ' +
      _ch388aMoney(step.subYuan) + '，一共 ' +
      _ch388aMoney(step.totalYuan) +
      '，钱从公司现金出。这一笔只记你亲手办过这件事和当时天气人流，' +
      '不改天气、不改人流与评分，真卖多少仍走门店那条路，' +
      '同一笔钱不算两遍。一个月后回看当时与眼下对照。' +
      '想好了再确认，什么都还没变。',
      { needConfirm: true, storeId: row.id, kind: kind,
        phase: row.phase, nightPedPct: row.nightPedPct,
        nightSharePct: row.nightSharePct,
        dailyRevYuan: row.dailyRevYuan,
        nightDeltaYuan: row.nightDeltaYuan,
        totalYuan: step.totalYuan });
  }
  if (_ch388aConfirm.indexOf(kind + ':' +
        (row.id != null ? row.id : row.dishId) + ':') === 0 &&
      _ch388aConfirm !== confirmKey421) {
    var askedYuan421 = +String(_ch388aConfirm).split(':')[2];
    _ch388aConfirm = confirmKey421;
    _ch388aSelId = row.id != null ? row.id : row.dishId;
    return _ch388aReject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _ch388aMoney(isFinite(askedYuan421) ? askedYuan421 : 0) +
      '，眼下一共 ' + _ch388aMoney(step.totalYuan) +
      '，日子或眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, kind: kind,
        askedYuan: isFinite(askedYuan421) ? askedYuan421 : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _ch388aGate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _ch388aMsg = gate.msg; return gate; }
  /* 确认了才落键；办不成把新格收走，整笔零副作用 */
  var hadKey = _ch388aHasState();
  var st = _ch388aEnsure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.chain388a; } catch (e) {}
    }
  };
  if (!st) {
    _ch388aGateRollback(gateOpts);
    return _ch388aReject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍天气、人流与日营收，对不上整笔不动 */
  var fresh = chain388aView(row.id);
  var freshRow = fresh.sel;
  var freshStep = fresh.steps ? fresh.steps[kind] : null;
  if (!freshRow || String(freshRow.id) !== String(row.id) ||
      !freshStep || !freshStep.can ||
      JSON.stringify(freshRow) !== JSON.stringify(row) ||
      fresh.cashYuan !== view.cashYuan ||
      freshRow.phase !== row.phase ||
      freshRow.weather !== row.weather ||
      freshRow.nightPedPct !== row.nightPedPct ||
      freshRow.nightSharePct !== row.nightSharePct ||
      freshRow.dailyRevYuan !== row.dailyRevYuan ||
      freshRow.nightDeltaYuan !== row.nightDeltaYuan ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _ch388aGateRollback(gateOpts);
    return _ch388aReject('help',
      row.name + '眼下的账和刚才对不上，先不办，钱一分没动。',
      { storeId: row.id, kind: kind });
  }
  row = freshRow;
  step = freshStep;
  st = _ch388aPeek() || st;
  var seq = _ch388aNextSeq(st);
  var docNo = 'YS-' + _ch388aYmd(today) + '-' + String(seq).padStart(3, '0');
  var basis = row.name + '今晚' + row.weatherName +
    '，夜市人流约平常百分之' + row.nightPedPct +
    '，夜里约占全天百分之' + row.nightSharePct +
    '，日营收约 ' + _ch388aMoney(row.dailyRevYuan) +
    '，今晚约' + (row.nightDeltaYuan >= 0 ? '多卖 ' : '少卖 ') +
    _ch388aMoney(Math.abs(row.nightDeltaYuan)) + '（估算）' +
    '；亲手办' + step.kindName + '，底钱 ' +
    _ch388aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch388aMoney(step.subYuan) +
    '，钱从公司现金出，不改天气与人流，真卖多少仍走门店那条路。';
  var why = step.kindName + ' ' + row.name +
    ' 夜市人流约平常百分之' + row.nightPedPct +
    ' 夜里约占全天百分之' + row.nightSharePct +
    '（单号 ' + docNo + '）';
  if (!_ch388aPayCompany(step.totalYuan, why, row.rawId)) {
    undoKey();
    _ch388aGateRollback(gateOpts);
    return _ch388aReject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { storeId: row.id, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'chain388a-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, weatherBefore: row.weather,
    weatherNameBefore: row.weatherName,
    nightPedPctBefore: row.nightPedPct,
    nightSharePctBefore: row.nightSharePct,
    dailyRevBefore: row.dailyRevYuan,
    nightDeltaBefore: row.nightDeltaYuan,
    ratingBefore: row.rating, healthBefore: row.health,
    seatsBefore: row.seats, basisYuan: row.dailyRevYuan,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _ch388aPeek(); /* 照白名单再收一遍，次数与日子现算 */
  if (!_ch388aRecordAlive(docNo)) {
    var refunded = _ch388aRefundCompany(step.totalYuan, docNo, row.rawId);
    _ch388aGateRollback(gateOpts);
    undoKey();
    _ch388aConfirm = '';
    return _ch388aReject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { storeId: row.id, kind: kind });
  }
  _ch388aGateCommit(gateOpts);
  _ch388aConfirm = '';
  _ch388aSelId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '门店运营',
        '亲手给' + row.name + '办了' + step.kindName + '，花了 ' +
        _ch388aMoney(step.totalYuan) + '（单号 ' + docNo +
        '）；当时今晚' + row.weatherName + '、夜市人流约平常百分之' +
        row.nightPedPct + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _ch388aMsg = '✓ ' + _ch388aDate(today) + '，给' + row.name +
    '办了' + step.kindName + '（单号 ' + docNo + '），花了 ' +
    _ch388aMoney(step.totalYuan) + '（底钱 ' +
    _ch388aMoney(step.baseYuan) + '、跑动花费 ' +
    _ch388aMoney(step.subYuan) + '）；当时今晚' + row.weatherName +
    '、夜市人流约平常百分之' + row.nightPedPct + '，' +
    _ch388aDate(today + _ch388aParams.coolDays) +
    '回看当时与眼下对照。同一家店隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    storeId: row.id, storeName: row.name,
    phaseBefore: row.phase, weatherBefore: row.weather,
    weatherNameBefore: row.weatherName,
    nightPedPctBefore: row.nightPedPct,
    nightSharePctBefore: row.nightSharePct,
    dailyRevBefore: row.dailyRevYuan,
    nightDeltaBefore: row.nightDeltaYuan,
    ratingBefore: row.rating,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _ch388aDate(today), basis: basis, msg: _ch388aMsg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function chain388aAct(act, arg, confirmed) {
  var kind = _ch388aKindId(act);
  if (kind) {
    var storeId = arg && typeof arg === 'object' ? arg.storeId : arg;
    return chain388aHelp(storeId, kind, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，夜市人流这串慢慢看。' };
}

/* ---------- 卡片：夜市人流怎么传到账上（只看不落键） ---------- */
function _ch388aBtnStyle(disabled, active) {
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
function _ch388aHeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _ch388aSubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _ch388aRowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _ch388aEsc(label) +
    (note ? ' <span style="' + _ch388aSubStyle() + '">' +
      _ch388aEsc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _ch388aEsc(amountTxt) + '</span></div>';
}
function chain388aCardHTML() {
  var view = chain388aView();
  var html = '<div class="chain388a-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _ch388aSubStyle() + '">' +
    '总部运营把夜市人流这串摆开看：今晚什么天、夜市人流约平常几成、' +
    '夜里约占全天多少、今晚约多卖少卖多少、座位与夜班接不接得住、' +
    '传到门店与公司账上多少；哪家店今晚夜里人多或人少，' +
    '就亲手办夜市口迎客、或夜班备货守摊。' +
    '</div>';
  if (_ch388aMsg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _ch388aEsc(_ch388aMsg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _ch388aEsc(view.text) + '</div>';
  html += '<div style="' + _ch388aHeadStyle() + '">▲ 哪家店今晚夜里人多或人少</div>';
  if (!view.rows.length) {
    html += '<div style="' + _ch388aSubStyle() + ';padding:2px 0">' +
      '门店名单暂缺，排行先空着，不编哪家夜里人多。' + '</div>';
  }
  /* 排行先摆最要紧的几家，其余说清还有多少、点开都能
   * 选，排在后面的一家都不能选不着。 */
  var rowsShown = (_ch388aShowAll && view.allRows) ? view.allRows : view.rows;
  if (view.allRows && view.allRows.length > view.rows.length) {
    html += '<div style="' + _ch388aSubStyle() + ';padding:2px 0">' +
      (_ch388aShowAll
        ? '门店名单上一共 ' + view.allRows.length + ' 家店，全摆出来了。'
        : '先摆最要紧的 ' + view.rows.length + ' 家店，还有 ' +
          (view.allRows.length - view.rows.length) +
          ' 家店没摆出来。') + '</div>';
    html += '<button type="button" data-ch388a-act="more" style="' +
      _ch388aBtnStyle(false, _ch388aShowAll) + '">' +
      (_ch388aShowAll ? '收起，只看最要紧的 ' + view.rows.length + ' 家店'
        : '展开全部 ' + view.allRows.length + ' 家店，挨个都能选') +
      '</button>';
  }
  rowsShown.forEach(function (r) {
    var active = r.id === view.selId;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _ch388aRowHtml(
      (r.eligible ? '▲ ' : '● ') + r.name,
      r.phaseName + (r.nightPedPct != null
        ? ' · 人流约平常百分之' + r.nightPedPct : ''),
      [[[r.city, r.zone].filter(Boolean).join(' · '),
        r.mgr ? '店长' + r.mgr : '',
        r.weatherName ? '今晚' + r.weatherName : '',
        r.nightSharePct != null
          ? '夜里约占全天百分之' + r.nightSharePct : '',
        r.nightDeltaYuan != null && r.nightDeltaYuan !== 0
          ? '约' + (r.nightDeltaYuan > 0 ? '多卖 ' : '少卖 ') +
            _ch388aMoney(Math.abs(r.nightDeltaYuan)) : '',
        r.rating != null ? '评分 ' + r.rating : '评分暂缺']
        .filter(Boolean).join('，'),
       r.lastDay ? '上回' + r.lastTxt + '办过' +
         (r.nextTxt ? '，' + r.nextTxt + '之后再办' : '') : '',
      ].filter(Boolean).join('；'));
    html += '<button type="button" data-ch388a-act="sel|' +
      _ch388aEsc(encodeURIComponent(r.id)) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _ch388aBtnStyle(false, active) + '">' +
      (active ? '● 正在看这家' : '◆ 看这家') + ' · ' +
      _ch388aEsc(r.name) + '</button>';
    html += '</div>';
  });
  /* 选中店的完整链条 */
  if (view.sel) {
    html += '<div style="' + _ch388aHeadStyle() + '">☰ ' +
      _ch388aEsc(view.sel.name) + '这一串</div>';
    view.chain.forEach(function (s) {
      html += _ch388aRowHtml(s.label, s.value, '');
      html += '<div style="' + _ch388aSubStyle() + ';padding:2px 0">' +
        _ch388aEsc(s.text) + '</div>';
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _ch388aSubStyle() + ';padding:2px 0">' +
      _ch388aEsc(m) + '</div>';
  });
  /* 亲手干预 */
  if (view.sel && view.steps) {
    var sel = view.sel;
    html += '<div style="' + _ch388aHeadStyle() + '">¥ 亲手干预 · ' +
      _ch388aEsc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '钱从公司现金出、记在这家店名下；这一笔只记干预本身与当时天气人流，' +
      '不改天气与人流，真卖多少仍走门店那条路，' +
      '一个月后回看当时与眼下对照。' +
      '</div>';
    _ch388aKinds.forEach(function (kind) {
      var step = view.steps[kind];
      var confirming = _ch388aConfirm.indexOf(kind + ':' + sel.id + ':') === 0;
      html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
      if (confirming) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要给' + _ch388aEsc(sel.name) +
          '办' + step.kindName + '吗？一共 ' + _ch388aMoney(step.totalYuan) +
          '，钱从公司现金出。</span>';
        html += '<button type="button" data-ch388a-act="yes|' + kind + '|' +
          _ch388aEsc(encodeURIComponent(sel.id)) + '" style="' +
          _ch388aBtnStyle(false, true) + '">¥ 就这样办</button>';
        html += '<button type="button" data-ch388a-act="no" style="' +
          _ch388aBtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-ch388a-act="ask|' + kind + '|' +
          _ch388aEsc(encodeURIComponent(sel.id)) + '"' +
          (step.can ? '' : ' disabled') + ' style="' +
          _ch388aBtnStyle(!step.can, false) + '">¥ ' + step.kindName +
          ' · ' + _ch388aMoney(step.totalYuan) + '</button>';
      }
      html += '</div>';
      html += '<div style="' + _ch388aSubStyle() + ';padding:2px 0">' +
        step.kindName + '，底钱 ' +
        _ch388aMoney(step.baseYuan) + '、跑动花费 ' +
        _ch388aMoney(step.subYuan) + '；' +
        _ch388aEsc(step.why) + '。</div>';
    });
  }
  /* 一个月回看 */
  html += '<div style="' + _ch388aHeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _ch388aEsc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _ch388aSubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _ch388aSubStyle() + ';padding:2px 0">' +
      _ch388aEsc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function chain388aBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _ch388aMsg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = chain388aCardHTML(); chain388aBind(root); }
  };
  root.querySelectorAll('[data-ch388a-act]').forEach(function (b) {
    if (b._ch388aBound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._ch388aBound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-ch388a-act') || '');
      var parts = act.split('|');
      var r = null;
      var decode = function (v) {
        try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
      };
      if (act === 'more') {
        _ch388aShowAll = !_ch388aShowAll;
        done('');
        return;
      } else if (parts[0] === 'sel') {
        _ch388aSelId = decode(parts[1]);
        _ch388aConfirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = chain388aHelp(decode(parts[2]), parts[1]);
        if (!r || !r.needConfirm) _ch388aConfirm = '';
      } else if (parts[0] === 'yes') {
        r = chain388aHelp(decode(parts[2]), parts[1], true,
          { founderConfirmed: true });
        _ch388aConfirm = '';
      } else if (act === 'no') {
        _ch388aConfirm = '';
        done('先不办，钱还留在公司现金里，这家店照原样迎夜市的客人。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function chain388aMount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>夜市人流怎么传到账上</h4><div id="chain388aCardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#chain388aCardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = chain388aCardHTML();
    chain388aBind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 夜市人流怎么传到账上结束 v3.88 ================= */
