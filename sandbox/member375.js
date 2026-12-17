/* ================= 老客回没回来（sandbox/member375.js）v3.75 =================
 * 会员第二步：品牌营销中心把老客按等级摆开看——哪一等
 * 还常来、哪一等睡着了、哪一等太久没来怕是要走，近一
 * 个月回来的人比再往前一个月多还是少，一眼看清；老板
 * 亲手回访一批睡着的老客，店长挨个打电话、备一份小
 * 礼，钱真从公司现金出、留单号凭证。
 *   ① 分层只读现账：每等在册多少人读会员账等级人数，
 *      睡着多少、太久没来多少、睡了多久、以前找回来过
 *      多少读沉睡批次，流失预警还压着多少读预警批次，
 *      还常来的人是在册减睡着与太久没来的；复购率读配
 *      送账上现成的数，储值与积分读会员账。哪本账不在
 *      场、哪一格读不到就明说暂缺，不拿种子数、估算数
 *      冒充，也不替会员账落键。近月对照读会员日记录与
 *      认真请老会员的期数：近一个月回来多少、找过多少，
 *      对再往前一个月；没有带日子的记录就明说对照暂缺。
 *   ② 亲手动作一件：回访一批老客。选一等、选回访一百
 *      人还是三百人（不超过这一等睡着的人），先问一
 *      句、确认了才真回访。店长排班打电话的工时加每人
 *      一份小礼拆开列，钱只从公司现金一处出（misc 科
 *      目），单号凭证留一笔。效果只记在这一笔台账里：
 *      回访时这一等睡着多少、太久没来多少、复购率多
 *      少，往后回看与眼下对照。不造任何好处：不添来客、
 *      不记营收、不改会员账，回来的人照常走门店的账，
 *      同一截客人不在两处算。
 *   ③ 防重复打扰：同一等隔十四天再回访下一回；认真请
 *      老会员正办着、沉睡召回正办着时不再另回访，同一
 *      批睡着的人不找两遍。这一等睡着的人太少、现金不
 *      够、会员账暂缺，整笔不动并明说为什么。大额另过
 *      既有重大事项核对，没确认之前一分钱不动。
 *   ④ 回看对照只读现账：近一个月与再往前一个月回访过
 *      几回、共花多少；每回回访时睡着多少人、眼下睡着
 *      多少人，摆在一起对照，只看变化、不把变化都算到
 *      回访头上。不另记一份账。
 * 状态挂 GAME.state.cross.member375（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看卡、看分层、选等级都不落
 * 键，第一次真确认回访才落键；旧档没有这一格照常打
 * 开，开局零变化。读档清洗只认白名单字段：记录须种类
 * 对、等级与批量档位对、人数在规矩之内且不超过回访时
 * 睡着的人、工时与小礼照规矩重算对平、单号样子对且单
 * 号里的日子与记录日子对得上、日子不在往后，重复单号
 * 只留一笔；先按日子新旧排好再留最近六十笔，公司流水
 * 里对得上凭证的先留，假记录挤不掉真记录；同一等挨得
 * 比十四天还近的后到记录不留；每等上回回访日子与次数
 * 一律由留下的记录现算，单独塞进来的假日子不算数、堵
 * 不了真回访。文案只写游戏世界里的事，日期一律年月
 * 日，按钮不小于 44px、带字带形，深玻璃面板浮在城市
 * 之上；行与按钮都能折行、不写死不换行，窄处也不重叠
 * 不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 supply374.js 之后、org375.js 之
 *     前（会员账、配送账、召回账都守卫读取，未拼入也
 *     不报错：读不到明说暂缺，回访会被婉拒、零副作
 *     用）。区块头尾标记见文件首尾两行；加块时同步把
 *     前一区块 supply374 的 end 改成本文件区块头，本
 *     文件区块 end 写 org375 的区块头；
 *   - 挂载：总部总览 hq.js 里 supply374Box 之后加独立
 *     容器 member375Box，再 member375Mount(容器) 一行
 *     （第二个参数可给整页重画回调，不给则卡内自重
 *     画）；或 member375CardHTML() 摆卡 +
 *     member375Bind(root, rerender) 绑按钮；
 *   - 读档后调 member375Restore(存档里的
 *     cross.member375，旧档传 undefined 清残留），与
 *     supply374Restore 同处调用，save.js 照 supply374
 *     那一行同法加一行 member375（函数不在场时走
 *     _saveForceSubkey 兜底）。只读看现状调
 *     member375View()（可传等级选一等）。动作入口：
 *     member375Visit(等级, 100 或 300) 先问一句、
 *     member375Visit(等级, 100 或 300, true) 确认真回
 *     访，或统一走 member375Act('visit', { tier: 等级,
 *     batch: 100 }, confirmed)。等级用 normal / silver
 *     / gold / black，也认中文名。
 * 函数名查重：member375 / _mem375 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _mem375Params = {
  batches: [100, 300],    /* 回访一批一百人还是三百人 */
  coolDays: 14,           /* 同一等隔这么久再回访下一回 */
  windowDays: 30,         /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,           /* 回访记录留最近这么多笔 */
  minPool: 50,            /* 这一等睡着的人少于这么多不值得专门回访 */
  baseYuan: 800,          /* 店长排班挨个打电话的工时 */
  perYuan: { normal: 6, silver: 10, gold: 16, black: 25 }, /* 每人小礼与招呼 */
};
var _mem375Tiers = ['normal', 'silver', 'gold', 'black'];
var _mem375TierNames = { normal: '注册会员', silver: '银卡会员',
  gold: '金卡会员', black: '黑金会员' };
var _mem375SelTier = '';  /* 卡上点选的等级，只存页面变量 */
var _mem375Msg = '';
var _mem375Confirm = '';  /* 先问一句时记下等级与批量，只记在眼前 */

/* ---------- 小工具 ---------- */
function _mem375Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _mem375Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _mem375Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _mem375Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _mem375Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _mem375Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _mem375Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _mem375People(n) {
  return Math.round(+n || 0).toLocaleString('zh-CN') + ' 人';
}
function _mem375State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _mem375IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _mem375ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _mem375Cash() {
  var st = _mem375State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _mem375Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _mem375Msg = msg;
  return r;
}
function _mem375TierId(v) {
  if (_mem375Tiers.indexOf(v) >= 0) return v;
  var hit = null;
  _mem375Tiers.forEach(function (t) {
    if (_mem375TierNames[t] === v) hit = t;
  });
  return hit;
}
function _mem375Cost(tier, people) {
  var gift = people * _mem375Params.perYuan[tier];
  return { baseYuan: _mem375Params.baseYuan, giftYuan: gift,
    totalYuan: _mem375Params.baseYuan + gift };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _mem375HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.member375 &&
      typeof GAME.state.cross.member375 === 'object' &&
      !Array.isArray(GAME.state.cross.member375));
  } catch (e) { return false; }
}
function _mem375Blank(today) {
  var tiers = {};
  try { Object.setPrototypeOf(tiers, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, tiers: tiers, entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _mem375NextSeq(st0) {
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
/* 公司流水里对得上凭证的回访：单号、日子、金额都对得
 * 上，摘要是回访出口写下的那句，还认得出回访的哪一
 * 等；清洗留记录时这类先留。流水整本扫，不先截断。 */
function _mem375JournalVerified() {
  var hits = [];
  var st = _mem375State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    if (memo.indexOf('老客回访') < 0) return;
    var m = /HF-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var tierM = /老客回访 (.+?) (\d+) 人/.exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'member375' || biz.id == null) return;
    hits.push({
      docNo: m[0],
      day: Math.floor(_mem375Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_mem375Num(e.amountC, -10000000000000, 0, 0) / 100),
      tierName: tierM ? tierM[1] : '',
      people: tierM ? +tierM[2] : 0,
      bizId: String(biz.id),
    });
  });
  return hits;
}
/* 坏档清洗：只认白名单字段。记录须种类对、等级与批量
 * 档位对、人数在规矩之内且不超过回访时睡着的人、工时
 * 与小礼照规矩重算正好对平、单号样子对且单号里的日子
 * 与记录日子对得上、日子不在往后。合格记录先全筛出来
 * 再排新旧截断，前面堆多少垃圾也挤不掉真记录；重复单
 * 号在流水验真排序之后才去重，同单号优先留流水对得上
 * 的那笔。同一等挨得比十四天还近的后到记录不留；每等
 * 上回回访日子与次数由留下的记录现算，单独塞的假日子
 * 不算数。只清洗已有状态，不给旧档添格。 */
function _mem375Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _mem375Day();
  var P = _mem375Params;
  var hits = _mem375JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'visit') return;
      var tier = _mem375TierId(o.tier);
      if (!tier) return;
      var batch = Math.round(_mem375Num(o.batch, 0, 100000, 0));
      if (P.batches.indexOf(batch) < 0) return;
      var people = Math.round(_mem375Num(o.people, 0, 100000, 0));
      if (!(people >= P.minPool) || people > batch) return;
      var cost = _mem375Cost(tier, people);
      if (Math.round(_mem375Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_mem375Num(o.giftYuan, 0, 1e12, 0)) !== cost.giftYuan ||
          Math.round(_mem375Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var countBefore = (o.countBefore == null) ? null
        : Math.round(_mem375Num(o.countBefore, -1, 50000000, -1));
      if (countBefore != null && !(countBefore >= people)) return;
      var sleepBefore = Math.round(_mem375Num(o.sleepBefore, -1, 50000000, -1));
      var lostBefore = Math.round(_mem375Num(o.lostBefore, -1, 50000000, -1));
      var activeBefore = Math.round(_mem375Num(o.activeBefore, -1, 50000000, -1));
      if (!(sleepBefore >= people) || !(lostBefore >= 0) ||
          !(activeBefore >= 0)) return;
      var repBefore = (o.repurchaseBefore == null) ? null
        : _mem375Round1(_mem375Num(o.repurchaseBefore, -1, 100, -1));
      if (repBefore != null && !(repBefore >= 0)) return;
      var day = Math.round(_mem375Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^HF-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _mem375Ymd(day)) return;
      entries.push({
        id: 'member375-' + (+m[2]), docNo: docNo, kind: 'visit',
        tier: tier, tierName: _mem375TierNames[tier],
        batch: batch, people: people, countBefore: countBefore,
        baseYuan: cost.baseYuan, giftYuan: cost.giftYuan,
        totalYuan: cost.totalYuan,
        sleepBefore: sleepBefore, lostBefore: lostBefore,
        activeBefore: activeBefore, repurchaseBefore: repBefore,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领绑流水上的 bizRef
   * （种类与等级都对上）加单号、日子、金额、摘要里的
   * 等级与人数，假记录换一等抢不到真记录那笔流水；
   * 认领次序按记录内容定死，不靠存档里摆的先后。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
          hits[i].amountYuan === e.totalYuan &&
          hits[i].bizId === e.tier && hits[i].tierName === e.tierName &&
          hits[i].people === e.people) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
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
  var kept = [];
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap) return;
    var clash = kept.some(function (k) {
      return k.tier === e.tier && Math.abs(k.day - e.day) < P.coolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var tierRecs = {};
  try { Object.setPrototypeOf(tierRecs, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = tierRecs[e.tier] ||
      (tierRecs[e.tier] = { tier: e.tier, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_mem375Num(st.engagedDay, 0, 100000, 0))),
    tiers: tierRecs, entries: entries,
  };
}
function _mem375Peek() {
  if (!_mem375HasState()) return null;
  try {
    var clean = _mem375Clean(GAME.state.cross.member375);
    if (clean) GAME.state.cross.member375 = clean;
    return clean;
  } catch (e) { return null; }
}
function _mem375Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_mem375HasState()) GAME.state.cross.member375 = _mem375Blank(_mem375Day());
  return _mem375Peek();
}
/* 读档后以存档为准：传存档里的 member375，旧档传
 * undefined 删掉残留，不串档。 */
function member375Restore(saved) {
  if (arguments.length === 0) return _mem375Peek();
  _mem375Msg = ''; _mem375Confirm = ''; _mem375SelTier = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.member375 =
      _mem375Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.member375;
  }
  return _mem375Peek();
}

/* ---------- 读现账（只读，不落键、不替会员账落键） ---------- */
/* 会员账原样窥视：等级人数、沉睡批次、流失预警、储值、
 * 积分、会员日记录、认真请老会员的期数。账不在场返回
 * null，绝不调会补种子的入口。 */
function _mem375Book() {
  var st = _mem375State();
  var m = st && _mem375IsObj(st.member) ? st.member : null;
  var book = {
    known: !!m, total: null, storedBalance: null,
    pointsOutstanding: null, concessionMonth: null,
    tiers: _mem375Tiers.map(function (t) {
      return { tier: t, name: _mem375TierNames[t], count: null,
        sleep: null, lost: null, active: null, churnWatch: null,
        avgSleepDays: null, returnedTotal: null, lastRecallDay: 0 };
    }),
    tierTotal: null, sleepTotal: null, lostTotal: null,
    activeTotal: null, churnWatchTotal: null,
    openWinback: null, memberDayHistory: null, winbackCampaigns: null,
    missing: [],
  };
  if (!m) {
    book.missing = ['会员总数', '等级人数', '沉睡会员', '流失预警', '储值余额', '积分'];
    return book;
  }
  book.total = _mem375ReadNum(m.total, 50000000);
  if (_mem375IsObj(m.stored)) {
    book.storedBalance = _mem375ReadNum(m.stored.balance, 100000000000);
  }
  if (_mem375IsObj(m.points)) {
    var issued = _mem375ReadNum(m.points.issued);
    var redeemed = _mem375ReadNum(m.points.redeemed);
    var expired = _mem375ReadNum(m.points.expired);
    if (issued != null && redeemed != null && expired != null) {
      book.pointsOutstanding = Math.max(0, Math.round(issued - redeemed - expired));
    }
  }
  if (_mem375IsObj(m.concession)) {
    book.concessionMonth = _mem375ReadNum(m.concession.monthYuan, 10000000000);
  }
  var byTier = _mem375IsObj(m.byTier) ? m.byTier : null;
  /* 等级写法先归一化：账上记英文编号还是中文名都认，
   * 认不出的不算，也不因为写法不同就对不上行。 */
  var countByTier = Object.create(null);
  if (byTier) {
    Object.keys(byTier).forEach(function (k) {
      var tid = _mem375TierId(k);
      if (tid && countByTier[tid] == null) countByTier[tid] = byTier[k];
    });
  }
  var tierSum = 0, tierKnown = 0;
  book.tiers.forEach(function (row) {
    row.count = byTier ? _mem375ReadNum(countByTier[row.tier], 50000000) : null;
    if (row.count != null) {
      row.count = Math.round(row.count);
      tierSum += row.count; tierKnown++;
    }
  });
  if (tierKnown === _mem375Tiers.length) book.tierTotal = tierSum;
  if (Array.isArray(m.sleep)) {
    var sleepSum = 0, lostSum = 0;
    book.tiers.forEach(function (row) {
      row.sleep = 0; row.lost = 0; row.returnedTotal = 0;
      row._wDays = 0; row._w = 0;
    });
    m.sleep.slice(0, 1000).forEach(function (b) {
      if (!_mem375IsObj(b)) return;
      var tid = _mem375TierId(b.tier);
      if (!tid) return;
      var row = null;
      book.tiers.forEach(function (r) { if (r.tier === tid) row = r; });
      if (!row) return;
      var count = _mem375ReadNum(b.count, 50000000);
      var lost = _mem375ReadNum(b.lost, 50000000);
      if (count != null) {
        row.sleep += Math.round(count); sleepSum += Math.round(count);
        var sd = _mem375ReadNum(b.sleepDays, 3650);
        if (sd != null && count > 0) { row._wDays += sd * count; row._w += count; }
      }
      if (lost != null) { row.lost += Math.round(lost); lostSum += Math.round(lost); }
      var ret = _mem375ReadNum(b.returnedTotal, 50000000);
      if (ret != null) row.returnedTotal += Math.round(ret);
      var lrd = Math.round(_mem375Num(b.lastRecallDay, 0, 100000, 0));
      if (lrd > row.lastRecallDay) row.lastRecallDay = lrd;
    });
    book.tiers.forEach(function (row) {
      row.sleep = Math.min(row.sleep, 50000000);
      row.lost = Math.min(row.lost, 50000000);
      row.avgSleepDays = row._w > 0 ? Math.round(row._wDays / row._w) : null;
      delete row._wDays; delete row._w;
    });
    book.sleepTotal = Math.min(sleepSum, 50000000);
    book.lostTotal = Math.min(lostSum, 50000000);
  }
  if (Array.isArray(m.churnWatch)) {
    var watchSum = 0;
    book.tiers.forEach(function (row) { row.churnWatch = 0; });
    m.churnWatch.slice(0, 1000).forEach(function (t) {
      if (!_mem375IsObj(t)) return;
      var tid = _mem375TierId(t.tier);
      if (!tid) return;
      if (t.state && t.state !== '待处理' && t.state !== '处理中') return;
      var count = _mem375ReadNum(t.count, 50000000);
      if (count == null) return;
      var matched = false;
      book.tiers.forEach(function (r) {
        if (r.tier === tid) {
          r.churnWatch += Math.round(count);
          matched = true;
        }
      });
      if (matched) watchSum += Math.round(count);
    });
    book.churnWatchTotal = Math.min(watchSum, 50000000);
  }
  if (book.tierTotal != null && book.sleepTotal != null) {
    var activeSum = 0;
    book.tiers.forEach(function (row) {
      row.active = Math.max(0, row.count - (row.sleep || 0) - (row.lost || 0));
      activeSum += row.active;
    });
    book.activeTotal = activeSum;
  }
  if (_mem375IsObj(m.deep)) {
    if (_mem375IsObj(m.deep.memberDay) &&
        Array.isArray(m.deep.memberDay.history)) {
      book.memberDayHistory = m.deep.memberDay.history;
    }
    if (_mem375IsObj(m.deep.winback) &&
        Array.isArray(m.deep.winback.campaigns)) {
      book.winbackCampaigns = m.deep.winback.campaigns;
      book.openWinback = m.deep.winback.campaigns.filter(function (c) {
        return _mem375IsObj(c) && c.state === 'open';
      }).length;
    }
  }
  if (book.total == null) book.missing.push('会员总数');
  if (book.tierTotal == null) book.missing.push('等级人数');
  if (book.sleepTotal == null) book.missing.push('沉睡会员');
  if (book.churnWatchTotal == null) book.missing.push('流失预警');
  if (book.storedBalance == null) book.missing.push('储值余额');
  if (book.pointsOutstanding == null) book.missing.push('积分');
  return book;
}
/* 复购率读配送账现成的数：账不在场明说暂缺，不拿锚点
 * 数冒充眼下的复购。 */
function _mem375Repurchase() {
  var st = _mem375State();
  var d = st && _mem375IsObj(st.delivery) ? st.delivery : null;
  var stats = d && _mem375IsObj(d.stats) ? d.stats : null;
  if (!stats || typeof stats.repurchase !== 'number' ||
      !isFinite(stats.repurchase)) return null;
  return _mem375Round1(Math.max(0, Math.min(100, stats.repurchase)));
}
/* 沉睡召回正办着没有：读那本账的在办期数，只窥视。 */
function _mem375OpenRecall(today) {
  var st = _mem375State();
  var deep = st && _mem375IsObj(st.cross) ? st.cross.memberdeep336 : null;
  if (!_mem375IsObj(deep) || !Array.isArray(deep.campaigns)) return 0;
  return deep.campaigns.filter(function (c) {
    return _mem375IsObj(c) && c.kind === 'recall' &&
      isFinite(+c.startDay) && isFinite(+c.endDay) &&
      today >= +c.startDay && today <= +c.endDay;
  }).length;
}
/* 近月对照：会员日多回来的人、认真请老会员找过的人，
 * 近一个月对再往前一个月。记录不在场返回 null 明说暂
 * 缺；记录在场但一期没办，零就是实数。 */
function _mem375Recent(book, today) {
  var P = _mem375Params;
  var bucket = function (rows, dayOf, numOf, fromDay, toDay) {
    var count = 0, people = 0;
    rows.forEach(function (r) {
      if (!_mem375IsObj(r)) return;
      var day = Math.round(_mem375Num(dayOf(r), 0, 100000, 0));
      if (!(day > fromDay && day <= toDay)) return;
      count++;
      var n = _mem375ReadNum(numOf(r), 50000000);
      if (n != null) people += Math.round(n);
    });
    return { runs: count, people: people };
  };
  var md = null, wb = null;
  if (book.memberDayHistory) {
    var mdRows = book.memberDayHistory.filter(function (h) {
      return _mem375IsObj(h) && !h.skipped;
    });
    md = {
      recent: bucket(mdRows, function (r) { return r.day; },
        function (r) { return r.people; }, today - P.windowDays, today),
      earlier: bucket(mdRows, function (r) { return r.day; },
        function (r) { return r.people; },
        today - P.windowDays * 2, today - P.windowDays),
    };
  }
  if (book.winbackCampaigns) {
    wb = {
      recent: bucket(book.winbackCampaigns,
        function (r) { return r.startDay; },
        function (r) { return r.targeted; }, today - P.windowDays, today),
      earlier: bucket(book.winbackCampaigns,
        function (r) { return r.startDay; },
        function (r) { return r.targeted; },
        today - P.windowDays * 2, today - P.windowDays),
    };
  }
  var parts = [];
  if (md) {
    parts.push('近一个月会员日多回来约 ' + _mem375People(md.recent.people) +
      '，再往前一个月约 ' + _mem375People(md.earlier.people));
  }
  if (wb) {
    parts.push('近一个月认真请老会员开过 ' + wb.recent.runs + ' 期、找过约 ' +
      _mem375People(wb.recent.people) + '，再往前一个月开过 ' +
      wb.earlier.runs + ' 期、找过约 ' + _mem375People(wb.earlier.people));
  }
  return {
    memberDay: md, winback: wb,
    text: parts.length ? parts.join('；') + '。'
      : '会员日与认真请老会员带日子的记录暂缺，近一个月和再往前一个月先对照不了，不编回来多少。',
  };
}
function _mem375TierLevel(row) {
  if (row.count == null || row.sleep == null) {
    return { key: 'unknown', label: '看不清', mark: '？' };
  }
  var share = row.count > 0 ? (row.sleep + (row.lost || 0)) / row.count : 0;
  if (share >= 0.35) return { key: 'urgent', label: '睡走了一大截', mark: '▲' };
  if (share >= 0.2) return { key: 'watch', label: '睡着的不少', mark: '▲' };
  return { key: 'ok', label: '还认店', mark: '●' };
}
function _mem375TierView(row, book, today, st) {
  var level = _mem375TierLevel(row);
  var rec = st && st.tiers ? st.tiers[row.tier] : null;
  var lastDay = rec ? rec.lastDay : 0;
  var nextDay = lastDay ? lastDay + _mem375Params.coolDays : 0;
  var reasons = [];
  if (row.count == null) reasons.push('这一等在册多少人暂缺');
  else reasons.push('在册 ' + _mem375People(row.count));
  if (row.sleep == null) reasons.push('睡着多少人暂缺');
  else {
    reasons.push('睡着 ' + _mem375People(row.sleep) +
      (row.avgSleepDays != null ? '，平均睡了约 ' + row.avgSleepDays + ' 天' : '') +
      '，太久没来 ' + _mem375People(row.lost || 0));
  }
  if (row.active != null) reasons.push('还常来的约 ' + _mem375People(row.active));
  if (row.churnWatch == null) reasons.push('流失预警压着多少暂缺');
  else if (row.churnWatch > 0) {
    reasons.push('流失预警还压着 ' + _mem375People(row.churnWatch) + '，再不招呼怕是要走');
  } else reasons.push('流失预警眼下没压着人');
  if (row.returnedTotal) {
    reasons.push('以前找回来过约 ' + _mem375People(row.returnedTotal));
  }
  if (row.lastRecallDay && today - row.lastRecallDay < 45) {
    reasons.push('这一等' + _mem375Date(row.lastRecallDay) + '刚被找过，别反复打扰');
  }
  if (lastDay) {
    reasons.push('上回' + _mem375Date(lastDay) + '亲手回访过' +
      (nextDay > today ? '，' + _mem375Date(nextDay) + '之后再回访' : ''));
  }
  return {
    tier: row.tier, name: row.name, count: row.count,
    sleep: row.sleep, lost: row.lost, active: row.active,
    churnWatch: row.churnWatch, avgSleepDays: row.avgSleepDays,
    returnedTotal: row.returnedTotal,
    sleepShare: (row.count > 0 && row.sleep != null)
      ? Math.round((row.sleep + (row.lost || 0)) / row.count * 1000) / 10 : null,
    level: level.key, levelLabel: level.label, mark: level.mark,
    visitCount: rec ? rec.count : 0,
    lastDay: lastDay, lastTxt: lastDay ? _mem375Date(lastDay) : '',
    nextDay: nextDay, nextTxt: nextDay > today ? _mem375Date(nextDay) : '',
    reasons: reasons,
  };
}
/* 回访一批的账：照这一等睡着的人封顶，工时与小礼拆
 * 开。能不能回访、为什么不能，都在这里说清。 */
function _mem375Step(row, batch, today, cash, busy) {
  var P = _mem375Params;
  /* 回访人数照批量、睡着的人、在册人数三头封顶：睡着
   * 的记多了也不能回访比在册还多的人。 */
  var people = (row.sleep != null && row.count != null)
    ? Math.min(batch, row.sleep, row.count) : 0;
  var cost = people ? _mem375Cost(row.tier, people)
    : { baseYuan: 0, giftYuan: 0, totalYuan: 0 };
  var why = '';
  if (row.count == null || row.sleep == null) {
    why = '这一等在册与睡着的人数暂缺，先把会员账记细了再回访，免得闭着眼睛找人';
  } else if (people < P.minPool) {
    why = row.count < P.minPool
      ? '这一等在册只有 ' + _mem375People(row.count) +
        '，太少了不值得专门回访'
      : '这一等睡着的只有 ' + _mem375People(row.sleep) +
        '，太少了不值得专门回访，等睡下来的人多些再找';
  } else if (busy.openWinback > 0) {
    why = '认真请老会员正办着，同一批睡着的人不找两遍，等那期结完再回访';
  } else if (busy.openRecall > 0) {
    why = '沉睡召回正办着，同一批睡着的人不找两遍，等那期办完再回访';
  } else if (row.nextDay > today) {
    why = '上回' + row.lastTxt + '刚回访过这一等，' + row.nextTxt +
      '之后再回访，免得反复打扰老客';
  } else if (cash == null) why = '公司现金的账还没对上，先不回访';
  else if (cash < cost.totalYuan) {
    why = '回访这一批要花 ' + _mem375Money(cost.totalYuan) +
      '，公司现金只有 ' + _mem375Money(cash) + '，还差 ' +
      _mem375Money(cost.totalYuan - cash);
  }
  return {
    batch: batch, people: people, perYuan: P.perYuan[row.tier],
    baseYuan: cost.baseYuan, giftYuan: cost.giftYuan,
    totalYuan: cost.totalYuan,
    canVisit: !why, why: why || '现在就可以回访',
  };
}
/* ---------- 回看对照：回访时睡着多少对眼下睡着多少 ---------- */
function _mem375EntryView(e, rowByTier) {
  var row = rowByTier[e.tier];
  var nowSleep = row ? row.sleep : null;
  var text = _mem375Date(e.day) + '回访了' + e.tierName + ' ' +
    _mem375People(e.people) + '（单号 ' + e.docNo + '），花了' +
    _mem375Money(e.totalYuan) + '；回访时这一等睡着 ' +
    _mem375People(e.sleepBefore) + '、太久没来 ' +
    _mem375People(e.lostBefore);
  if (nowSleep == null) text += '；眼下这一等睡着多少暂缺，变化先对照不了。';
  else text += '，眼下睡着 ' + _mem375People(nowSleep) +
    '。变化只对照，不都算到回访头上。';
  return {
    docNo: e.docNo, tier: e.tier, tierName: e.tierName,
    people: e.people, batch: e.batch, totalYuan: e.totalYuan,
    day: e.day, dateTxt: _mem375Date(e.day),
    sleepBefore: e.sleepBefore, sleepNow: nowSleep,
    lostBefore: e.lostBefore, activeBefore: e.activeBefore,
    repurchaseBefore: e.repurchaseBefore, text: text,
  };
}

/* ---------- 只读现状 ---------- */
function member375View(tierName) {
  var P = _mem375Params;
  var today = _mem375Day();
  var cash = _mem375Cash();
  var st = _mem375Peek();
  var book = _mem375Book();
  var repurchase = _mem375Repurchase();
  var busy = {
    openWinback: book.openWinback || 0,
    openRecall: _mem375OpenRecall(today),
  };
  var missing = [];
  if (cash == null) missing.push('公司现金的账还没对上，回访要花多少、够不够付先看不了。');
  if (!book.known) {
    missing.push('会员账暂缺，老客回没回来先看不了；会员账记上等级人数与沉睡批次，这里就会摆出来。');
  } else if (book.missing.length) {
    missing.push('会员账上' + book.missing.join('、') +
      '暂缺，读到多少摆多少，不拿估算数充数。');
  }
  if (repurchase == null) missing.push('复购率暂缺，配送账还没记到这一格，先不编。');
  var rows = book.tiers.map(function (r) {
    return _mem375TierView(r, book, today, st);
  });
  var rowByTier = Object.create(null);
  rows.forEach(function (r) { rowByTier[r.tier] = r; });
  var want = _mem375TierId(tierName) || _mem375TierId(_mem375SelTier);
  var sel = want ? rowByTier[want] : null;
  if (!sel) {
    /* 默认看睡走份额最高的那一等 */
    sel = rows.slice().sort(function (a, b) {
      return (b.sleepShare == null ? -1 : b.sleepShare) -
        (a.sleepShare == null ? -1 : a.sleepShare);
    })[0] || null;
  }
  var recent = _mem375Recent(book, today);
  var review = _mem375Review(st, rowByTier, today);
  var known = book.tierTotal != null && book.sleepTotal != null;
  var text;
  if (!book.known) {
    text = '会员账还没对上，老客回没回来这里先看不了，不编分层。';
  } else if (known) {
    text = '在册会员 ' + _mem375People(book.tierTotal) + '，还常来的约 ' +
      _mem375People(book.activeTotal) + '，睡着 ' +
      _mem375People(book.sleepTotal) + '，太久没来 ' +
      _mem375People(book.lostTotal) +
      (book.churnWatchTotal != null
        ? '，流失预警还压着 ' + _mem375People(book.churnWatchTotal) : '') +
      (repurchase != null ? '；近三十天复购率 ' + repurchase + '%' : '') +
      (cash == null ? '。' : '。公司现金眼下 ' + _mem375Money(cash) + '。');
  } else {
    text = '会员账只读到一部分，分层先照读到的摆，暂缺的都在下面明说。';
  }
  return {
    known: known, day: today, dateTxt: _mem375Date(today),
    cashYuan: cash, repurchase: repurchase,
    total: book.total, tierTotal: book.tierTotal,
    sleepTotal: book.sleepTotal, lostTotal: book.lostTotal,
    activeTotal: book.activeTotal, churnWatchTotal: book.churnWatchTotal,
    storedBalance: book.storedBalance,
    pointsOutstanding: book.pointsOutstanding,
    concessionMonth: book.concessionMonth,
    openWinback: busy.openWinback, openRecall: busy.openRecall,
    rows: rows, selTier: sel ? sel.tier : '', sel: sel,
    steps: sel ? P.batches.map(function (b) {
      return _mem375Step(sel, b, today, cash, busy);
    }) : [],
    recent: recent, history: review.history, review: review,
    missing: missing, text: text,
  };
}
function _mem375Review(st, rowByTier, today) {
  var P = _mem375Params;
  var history = st ? st.entries.map(function (e) {
    return _mem375EntryView(e, rowByTier);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return {
      count: rows.length,
      people: rows.reduce(function (n, e) { return n + e.people; }, 0),
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近一个月亲手回访过' + recent.count + '回、找过 ' +
      _mem375People(recent.people) + '，共花' +
      _mem375Money(recent.totalYuan) + '；再往前一个月回访过' +
      earlier.count + '回，共花' + _mem375Money(earlier.totalYuan) +
      '。每回回访时睡着多少、眼下睡着多少都在下面对照。'
    : '近一个月还没亲手回访过老客' +
      (earlier.count
        ? '；再往前一个月回访过' + earlier.count + '回，共花' +
          _mem375Money(earlier.totalYuan) + '。'
        : '；哪一等睡走了一大截，就亲手回访一批。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _mem375Gate(fee, opts, what) {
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
      _mem375Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _mem375GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _mem375GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 公司现金一处出口：回访只从这里走，misc 科目。付不
 * 出去整笔不动。 */
function _mem375PayCompany(total, why, tier) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'member375', id: tier }, memo: why }));
  } catch (e) { return false; }
}

/* ---------- 亲手动作：回访一批老客（两步确认） ---------- */
function member375Visit(tierName, batch, confirmed, opts) {
  var P = _mem375Params;
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var stepBatch = Math.round(+batch || 0);
  if (P.batches.indexOf(stepBatch) < 0) {
    return _mem375Reject('batch',
      '回访一批就这两档：一百人、三百人，选一档再回访，钱一分没动。');
  }
  var tier = _mem375TierId(tierName);
  if (!tier) {
    return _mem375Reject('tier',
      '没认出回访哪一等老客，先从分层里选一等再回访，钱一分没动。');
  }
  var today = _mem375Day();
  var view = member375View(tier);
  var row = view.sel;
  var busy = { openWinback: view.openWinback, openRecall: view.openRecall };
  var step = _mem375Step(row, stepBatch, today, view.cashYuan, busy);
  if (!step.canVisit) {
    return _mem375Reject('visit',
      row.name + '这一批先回访不了：' + step.why + '，钱一分没动。',
      { tier: tier, batch: stepBatch, people: step.people,
        totalYuan: step.totalYuan });
  }
  if (confirmed !== true) {
    _mem375Confirm = tier + ':' + stepBatch;
    _mem375SelTier = tier;
    return _mem375Reject('confirm',
      '真要回访' + row.name + ' ' + _mem375People(step.people) +
      '吗？这一等在册 ' + _mem375People(row.count) + '、睡着 ' +
      _mem375People(row.sleep) + '、太久没来 ' +
      _mem375People(row.lost || 0) +
      '。店长排班挨个打电话的工时 ' + _mem375Money(step.baseYuan) +
      '、每人一份小礼 ' + _mem375Money(step.perYuan) + ' 共 ' +
      _mem375Money(step.giftYuan) + '，一共 ' +
      _mem375Money(step.totalYuan) +
      '，钱从公司现金出。回访只记这一笔，回来的人照常走门店的账，这里不添来客也不记营收。想好了再确认，什么都还没变。',
      { needConfirm: true, tier: tier, batch: stepBatch,
        people: step.people, totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _mem375Gate(step.totalYuan, gateOpts, '这一批回访');
  if (gate) { _mem375Msg = gate.msg; return gate; }
  /* 确认了才落键；回访不成把新格收走，整笔零副作用 */
  var hadKey = _mem375HasState();
  var st = _mem375Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.member375; } catch (e) {}
    }
  };
  if (!st) {
    _mem375GateRollback(gateOpts);
    return _mem375Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍分层与现金，对不上整笔不动 */
  var fresh = member375View(tier);
  var freshRow = fresh.sel;
  var freshStep = freshRow ? _mem375Step(freshRow, stepBatch, today,
    fresh.cashYuan,
    { openWinback: fresh.openWinback, openRecall: fresh.openRecall }) : null;
  if (!freshRow || freshRow.tier !== tier || !freshStep.canVisit ||
      freshStep.people !== step.people ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _mem375GateRollback(gateOpts);
    return _mem375Reject('visit',
      row.name + '眼下的账和刚才对不上，先不回访，钱一分没动。',
      { tier: tier, batch: stepBatch });
  }
  row = freshRow;
  step = freshStep;
  st = _mem375Peek() || st;
  var seq = _mem375NextSeq(st);
  var docNo = 'HF-' + _mem375Ymd(today) + '-' + String(seq).padStart(3, '0');
  var activeBefore = row.active != null ? row.active
    : Math.max(0, row.count - row.sleep - (row.lost || 0));
  var basis = row.name + '在册 ' + _mem375People(row.count) + '、睡着 ' +
    _mem375People(row.sleep) + '、太久没来 ' + _mem375People(row.lost || 0) +
    '、还常来的约 ' + _mem375People(activeBefore) + '（' + row.levelLabel +
    '）' + (fresh.repurchase != null
      ? '，近三十天复购率 ' + fresh.repurchase + '%' : '') +
    '；亲手回访 ' + _mem375People(step.people) + '，工时 ' +
    _mem375Money(step.baseYuan) + '、小礼 ' + _mem375Money(step.giftYuan) +
    '，钱从公司现金出，回来的人照常走门店的账。';
  var why = '老客回访 ' + row.name + ' ' + step.people + ' 人（单号 ' +
    docNo + '）';
  if (!_mem375PayCompany(step.totalYuan, why, tier)) {
    undoKey();
    _mem375GateRollback(gateOpts);
    return _mem375Reject('settle',
      '这一批回访的钱没能付出去，回访没办成，钱一分没动，稍后再试。',
      { tier: tier, batch: stepBatch });
  }
  _mem375GateCommit(gateOpts);
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'member375-' + seq, docNo: docNo, kind: 'visit',
    tier: tier, tierName: row.name, batch: stepBatch,
    people: step.people, countBefore: row.count,
    baseYuan: step.baseYuan,
    giftYuan: step.giftYuan, totalYuan: step.totalYuan,
    sleepBefore: row.sleep, lostBefore: row.lost || 0,
    activeBefore: activeBefore, repurchaseBefore: fresh.repurchase,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _mem375Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _mem375Confirm = '';
  _mem375SelTier = tier;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('品牌营销中心', '品牌总监孙悦',
        '亲手回访了' + row.name + ' ' + _mem375People(step.people) +
        '，花了 ' + _mem375Money(step.totalYuan) + '（单号 ' + docNo +
        '）；回访时这一等睡着 ' + _mem375People(row.sleep) +
        '，回来的人照常走门店的账。', '经营');
    }
  } catch (e) {}
  _mem375Msg = '✓ ' + _mem375Date(today) + '，回访了' + row.name + ' ' +
    _mem375People(step.people) + '（单号 ' + docNo + '），花了 ' +
    _mem375Money(step.totalYuan) + '（工时 ' +
    _mem375Money(step.baseYuan) + '、小礼 ' +
    _mem375Money(step.giftYuan) +
    '）；回访时这一等睡着 ' + _mem375People(row.sleep) +
    '，往后回看与眼下对照。同一等隔十四天再回访下一回。';
  return {
    ok: true, docNo: docNo, tier: tier, tierName: row.name,
    batch: stepBatch, people: step.people,
    baseYuan: step.baseYuan, giftYuan: step.giftYuan,
    totalYuan: step.totalYuan,
    sleepBefore: row.sleep, lostBefore: row.lost || 0,
    activeBefore: activeBefore, repurchaseBefore: fresh.repurchase,
    dateTxt: _mem375Date(today), basis: basis, msg: _mem375Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function member375Act(act, arg, confirmed) {
  if (act === 'visit') {
    var a = arg && typeof arg === 'object' ? arg : {};
    return member375Visit(a.tier, a.batch, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，分层慢慢看。' };
}

/* ---------- 卡片：老客回没回来（只看不落键） ---------- */
function _mem375BtnStyle(disabled, active) {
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
function _mem375HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _mem375SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _mem375Row(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _mem375Esc(label) +
    (note ? ' <span style="' + _mem375SubStyle() + '">' +
      _mem375Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _mem375Esc(amountTxt) + '</span></div>';
}
function member375CardHTML() {
  var view = member375View();
  var html = '<div class="member375-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _mem375SubStyle() + '">' +
    '品牌总监孙悦把老客按等级摆开看：哪一等还常来、哪一等睡着了、哪一等怕是要走；' +
    '哪一等睡走了一大截，就亲手回访一批。' +
    '</div>';
  if (_mem375Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _mem375Esc(_mem375Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _mem375Esc(view.text) + '</div>';
  html += '<div style="' + _mem375HeadStyle() + '">● 老客分层</div>';
  view.rows.forEach(function (r) {
    var active = r.tier === view.selTier;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _mem375Row(r.mark + ' ' + r.name,
      r.sleep == null ? '睡着多少暂缺'
        : '睡着 ' + _mem375People(r.sleep) + ' · ' + r.levelLabel,
      r.count == null ? '在册多少暂缺'
        : '在册 ' + _mem375People(r.count) +
          (r.active != null ? '，还常来的约 ' + _mem375People(r.active) : '') +
          (r.sleepShare != null ? '，睡走约 ' + r.sleepShare + '%' : ''));
    html += '<div style="' + _mem375SubStyle() + ';padding:2px 0">' +
      _mem375Esc(r.reasons.join('；')) + '。</div>';
    html += '<button type="button" data-mem375-act="sel:' + r.tier +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _mem375BtnStyle(false, active) + '">' +
      (active ? '● 正在看这一等' : '◆ 看这一等') + ' · ' +
      _mem375Esc(r.name) + '</button>';
    html += '</div>';
  });
  if (view.storedBalance != null || view.pointsOutstanding != null) {
    html += '<div style="' + _mem375SubStyle() + ';padding:2px 0">' +
      _mem375Esc('卡里还压着储值 ' +
        (view.storedBalance == null ? '暂缺' : _mem375Money(view.storedBalance)) +
        '、没用掉的积分 ' +
        (view.pointsOutstanding == null
          ? '暂缺' : view.pointsOutstanding.toLocaleString('zh-CN') + ' 分') +
        '，都是欠老客的，回访时心里有数。') + '</div>';
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _mem375SubStyle() + ';padding:2px 0">' +
      _mem375Esc(m) + '</div>';
  });
  html += '<div style="' + _mem375HeadStyle() + '">☰ 近一个月对照</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _mem375Esc(view.recent.text) + '</div>';
  /* 回访一批老客 */
  if (view.sel) {
    var sel = view.sel;
    html += '<div style="' + _mem375HeadStyle() + '">¥ 回访一批 · ' +
      _mem375Esc(sel.name) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      '店长挨个打电话、备一份小礼，钱从公司现金出；回访只记这一笔，回来的人照常走门店的账，不添来客也不记营收。' +
      '</div>';
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    view.steps.forEach(function (s) {
      var key = sel.tier + ':' + s.batch;
      var label = s.batch === 100 ? '回访一百人' : '回访三百人';
      if (_mem375Confirm === key) {
        html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要' + label + '（' +
          _mem375Esc(sel.name) + '）吗？一共 ' +
          _mem375Money(s.totalYuan) + '，钱从公司现金出。</span>';
        html += '<button type="button" data-mem375-act="yes:' + sel.tier +
          ':' + s.batch + '" style="' + _mem375BtnStyle(false, true) +
          '">¥ 就这样回访</button>';
        html += '<button type="button" data-mem375-act="no" style="' +
          _mem375BtnStyle(false, false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-mem375-act="ask:' + sel.tier +
          ':' + s.batch + '"' + (s.canVisit ? '' : ' disabled') +
          ' style="' + _mem375BtnStyle(!s.canVisit, false) + '">¥ ' +
          label + ' · ' + _mem375Money(s.totalYuan) + '</button>';
      }
    });
    html += '</div>';
    view.steps.forEach(function (s) {
      html += '<div style="' + _mem375SubStyle() + ';padding:2px 0">' +
        (s.batch === 100 ? '回访一百人' : '回访三百人') + '：实际找 ' +
        _mem375People(s.people) + '，工时 ' + _mem375Money(s.baseYuan) +
        '、小礼 ' + _mem375Money(s.giftYuan) + '；' +
        _mem375Esc(s.why) + '。</div>';
    });
  }
  /* 回看对照 */
  html += '<div style="' + _mem375HeadStyle() + '">☰ 回看近一个月回访</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _mem375Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _mem375SubStyle() + ';padding:2px 0">' +
      _mem375Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function member375Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _mem375Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = member375CardHTML(); member375Bind(root); }
  };
  root.querySelectorAll('[data-mem375-act]').forEach(function (b) {
    if (b._mem375Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._mem375Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-mem375-act') || '');
      var r = null;
      var parts = act.split(':');
      if (parts[0] === 'sel') {
        _mem375SelTier = parts[1] || '';
        _mem375Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = member375Visit(parts[1], +parts[2]);
        if (!r || !r.needConfirm) _mem375Confirm = '';
      } else if (parts[0] === 'yes') {
        r = member375Visit(parts[1], +parts[2], true,
          { founderConfirmed: true });
        _mem375Confirm = '';
      } else if (act === 'no') {
        _mem375Confirm = '';
        done('先不回访，钱还留在公司现金里，老客照常来。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function member375Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>老客回没回来</h4><div id="member375CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#member375CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = member375CardHTML();
    member375Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 老客回没回来结束 v3.75 ================= */
