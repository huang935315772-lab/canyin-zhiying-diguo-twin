/* ================= 境外上市先看清三条路（sandbox/offshore428.js）v4.28 =================
 * 境外上市第一步：先不搭架子，先把三条路看清。红筹是境外
 * 公司直接拿着境内公司的股权，协议控制是境内公司还登记在
 * 境内股东名下、靠一摞协议把话语权和钱的去向拴住，开曼
 * 是在开曼立一家公司当最外层、往后上市融资都挂在它名下。
 * 三条路不是一回事，也不是谁比谁高一级：开曼只是最外层
 * 那家公司，境内门店怎么连到它名下，还得在直持和协议之
 * 间另选；选哪条都要真花钱、年年维护、担各自的风险，不
 * 是点一下就升级。
 *   ① 只读现账，读不到明说暂缺、不编数：持股读
 *      GAME.state.capital.equityStruct（创始人/家族/员工
 *      持股平台/早期投资人/期权池等占比与注册资本），上
 *      市与否读 capital.listed，董事会席位、监事会没整改
 *      的事、欠费读 GAME.state.governance，门店数读门店
 *      名单。股权六权分开摆：谁拿着股权、谁能投票、董事
 *      会里谁坐着、实际上谁说了算、分红的钱按谁的份走、
 *      协议拴住了没有——账上没记的（比如一股多票、协议
 *      文本）就明说暂缺，不拿持股比例冒充。只看不落键、
 *      不替持股账和治理账落键。
 *   ② 三条路的花费照眼下门店数粗算摆出来对照：筹备一
 *      笔、往后年年一笔，门店越多、要理的股权和合同越
 *      多，花费越厚。这是筹备时拿来比的粗数，不是已经花
 *      出去的钱，不进账、不重复算；真要搭时律师审计承销
 *      各自那条路另算。什么都不办、不上市，也是一条路：
 *      不用年年交维护钱、不用把账摊给外人看，代价是融
 *      不到境外的钱。
 *   ③ 协议控制的风险照现账派生，不掷骰子：协议不是直
 *      接拿股权，底子就比直持悬；协议还没签、董事会还没
 *      立、监事会查出的事还没整改、欠着费没付、创始人持
 *      股不过半、门店铺得越大，一样一样往上加；刚请律师
 *      评估过、刚把协议逐条审过，往下减一点。风险高低
 *      跟着治理和合同履行走，账变了它才变。
 *   ④ 亲手干预两件选一件：请境外律师把三条路哪条走得
 *      通评估一遍，或把协议控制那摞协议逐条审一遍，先问
 *      一句确认了才真办，钱只从公司现金一处出（misc 科
 *      目、挂所看那条路的编号）留单号 OA/OV，只记干预与
 *      办时样子，不改持股、不立境外公司、不签协议——评
 *      估和审查只是把路看清，搭架子是往后的事。两件合算
 *      隔三十天再办下一回；持股账暂缺、现金不够整笔不
 *      动明说为什么；大额另过既有重大事项核对。两步确认
 *      绑全快照，样子变了拒绝重确认不扣款。
 *   ⑤ 一个月回看只读现账对照，只看变化不归因。
 * 防双计（新词回补说明）：本卡新词「境外律师架构评估」
 * 「VIE协议合规审查」已回补进旧链各卡的强词排除表，免
 * 得旧卡把本卡干预流水误认成自家那一截重复算；本卡流水
 * 挂 offshore428 编号、不挂门店编号，本就不进门店食材等
 * 花费账。三条路的筹备与维护粗数只摆出来比，不进账。
 * 状态挂 GAME.state.cross.offshore428（格式仍为 1），懒
 * 种子只看不落键，旧档照常打开，开局零变化。读档清洗白
 * 名单验真同 rival427 模式。文案只写游戏世界的事，日期
 * 年月日，按钮不小于 44px。集成：拼版排在 rival427.js
 * 之后（加块同步改前一区块 end）；总部 hq.js 加
 * offshore428Box 容器调 offshore428Mount；save.js 登记
 * offshore428 豁免一行（豁免表加 offshore428: 1）与恢复
 * 一行（offshore428Restore(_saveClone(g.cross.offshore428)，
 * 旧档传 undefined）。函数名查重：offshore428 / _off428
 * 无重名。 */
var _off428Params = {
  coolDays: 30,
  windowDays: 30,
  entryCap: 60,
  lawyer: { baseYuan: 60000, perStoreYuan: 800, capYuan: 150000 },
  review: { baseYuan: 45000, perStoreYuan: 600, capYuan: 110000 },
};
var _off428Kinds = ['lawyer', 'review'];
var _off428KindNames = { lawyer: '境外律师架构评估', review: 'VIE协议合规审查|搅拌机|拌馅机|压缩机|冷机组|挂单试探|请做市商报价' };
var _off428DocPrefix = { lawyer: 'OA', review: 'OV' };
var _off428ArchKeys = ['redchip', 'vie', 'cayman'];
var _off428Archs = {
  redchip: {
    name: '红筹直持', setupBase: 900000, setupPerStore: 12000,
    annualBase: 250000, annualPerStore: 3000, riskBase: 18,
    controlWay: '境外公司直接拿着境内公司的股权',
    how: '在境外立一家控股公司，把境内公司的股权转到它名下，' +
      '往后境外融资的钱顺着股权进到境内门店。',
    good: '话语权落在股权上，看得见摸得着；分红、转让都按股权走，' +
      '不用靠一摞协议拴着。',
    bad: '股权要真转过去：外资能不能进这一行、转让要交多少税、' +
      '钱怎么合规进来出去，一关一关都要过；有一关卡住，整条路就停。',
    fit: '境内业务能让外资直接拿股权、股东肯把股权转出去时，这条最直。',
  },
  vie: {
    name: '协议控制', setupBase: 1300000, setupPerStore: 16000,
    annualBase: 380000, annualPerStore: 4500, riskBase: 0,
    controlWay: '境内股权不动，靠协议拴住话语权和收益',
    how: '境内公司还登记在境内股东名下，境外那头在境内设一家公司，' +
      '靠独家合作、股权质押、独家购买权、表决权委托这一摞协议，' +
      '把经营的话语权和赚到的钱拴到境外。',
    good: '境内股权不用转，外资进不来的行当也能先把境外上市的架子搭起来。',
    bad: '拴住的是纸，不是股权：协议认不认、质押登记办没办、登记股东' +
      '翻不翻脸、往后政策变不变，任何一处出事，话语权和收益都可能' +
      '拿不回来；也不是所有受限行当都能靠协议绕过去。',
    fit: '外资直接拿股权走不通、又确实要去境外融资时，才轮到这条。',
  },
  cayman: {
    name: '开曼控股', setupBase: 700000, setupPerStore: 9000,
    annualBase: 180000, annualPerStore: 2200, riskBase: 24,
    controlWay: '开曼公司当最外层，上市融资挂它名下',
    how: '在开曼立一家公司当最外层，往后发股、融资、给员工期权都挂' +
      '在它名下；它底下再连香港公司，境内门店怎么连上来另定。',
    good: '开曼那边的公司法对发股、期权、不同投票权都宽松，' +
      '境外投资人也认这个壳，往后上市申报省事些。',
    bad: '它只是最外层那家公司，本身不解决境内门店怎么连：底下还得' +
      '选直持还是协议，该过的关一关不少；年年注册年审、法律维护' +
      '都要花钱，壳立着不用也是白花。',
    fit: '已经想清楚要去境外上市、需要一个境外投资人认的外层时用它；' +
      '单立一个开曼公司，什么都还没解决。',
  },
};
var _off428Holders = [
  { key: 'founder', pct: 'founderPct', label: '创始人' },
  { key: 'family', pct: 'familyPct', label: '家族' },
  { key: 'platform', pct: 'platformPct', label: '员工持股平台' },
  { key: 'investor', pct: 'investorPct', label: '早期投资人' },
  { key: 'optionPool', pct: 'optionPoolPct', label: '期权池' },
  { key: 'employee', pct: 'employeePct', label: '员工行权持股' },
  { key: 'bondholder', pct: 'bondholderPct', label: '可转债转股股东' },
  { key: 'treasury', pct: 'treasuryPct', label: '库存股（公司自己拿着）' },
  { key: 'esop2', pct: 'esop2Pct', label: '员工持股计划二期' },
  { key: 'public', pct: 'publicPct', label: '上市流通股东' },
  { key: 'placement', pct: 'placementPct', label: '定向增发股东' },
];
var _off428Sel = '';
var _off428Msg = '';
var _off428Confirm = '';

function _off428Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _off428Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _off428Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _off428Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _off428Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _off428Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _off428Pct(p) {
  if (p == null || !isFinite(+p)) return '暂缺';
  var n = Math.round(+p * 100) / 100;
  return (Math.round(n) === n ? String(Math.round(n)) : String(n)) + '%';
}
function _off428State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _off428IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _off428ReadNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return null;
  if (v < lo || v > hi) return null;
  return v;
}
function _off428Cash() {
  var st = _off428State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _off428Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _off428Msg = msg;
  return r;
}
function _off428KindId(v) {
  if (_off428Kinds.indexOf(v) >= 0) return v;
  var hit = null;
  _off428Kinds.forEach(function (k) {
    if (_off428KindNames[k] === v) hit = k;
  });
  return hit;
}
function _off428ArchId(v) {
  if (_off428ArchKeys.indexOf(v) >= 0) return v;
  var hit = null;
  _off428ArchKeys.forEach(function (k) {
    if (_off428Archs[k].name === v) hit = k;
  });
  return hit;
}
function _off428BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype' ||
    !/^[\w-]{1,64}$/.test(String(id));
}
/* 办事花费：底钱加照门店数算的跑动花费，封顶；清洗时照
 * 同一规矩重算对平。门店越多，要理的股权合同越多。 */
function _off428Cost(kind, stores) {
  var kp = _off428Params[kind];
  var basis = Math.max(0, Math.round(+stores || 0));
  var total = Math.min(kp.capYuan, kp.baseYuan + basis * kp.perStoreYuan);
  return { baseYuan: kp.baseYuan, subYuan: total - kp.baseYuan,
    totalYuan: total };
}
function _off428RiskLevel(score) {
  if (score >= 75) return '高';
  if (score >= 55) return '较高';
  if (score >= 35) return '中';
  return '低';
}
function _off428HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.offshore428 &&
      typeof GAME.state.cross.offshore428 === 'object' &&
      !Array.isArray(GAME.state.cross.offshore428));
  } catch (e) { return false; }
}
function _off428Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, lastDay: 0, count: 0,
    entries: [], agg: [] };
}
function _off428NextSeq(st0) {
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
function _off428JournalVerified() {
  var hits = [];
  var st = _off428State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var kind = memo.indexOf('境外律师架构评估 ') === 0 ? 'lawyer'
      : memo.indexOf('VIE协议合规审查|搅拌机|拌馅机|压缩机|冷机组|挂单试探|请做市商报价 ') === 0 ? 'review' : '';
    if (!kind) return;
    var m = /(?:OA|OV)-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
    if (!m) return;
    var hM = new RegExp('^' + _off428KindNames[kind] +
      ' ([\\s\\S]+) 创始人持股(\\d+(?:\\.\\d+)?)% 门店(\\d+)家 协议风险(\\d+)分（单号 ' +
      m[0] + '）$').exec(memo);
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'offshore428' || biz.id == null) return;
    hits.push({
      docNo: m[0], kind: kind,
      archName: hM ? hM[1] : null,
      day: Math.floor(_off428Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_off428Num(e.amountC, -10000000000000, 0, 0) / 100),
      founderPct: hM ? +hM[2] : null,
      stores: hM ? +hM[3] : null,
      risk: hM ? +hM[4] : null,
      bizId: String(biz.id),
    });
  });
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var rm = /^办事费退回（单号 ([A-Z]{2}-\d{8}-\d{3,9})）$/
      .exec(String(e.memo || ''));
    if (!rm) return;
    var biz = (e.bizRef && typeof e.bizRef === 'object' &&
      !Array.isArray(e.bizRef)) ? e.bizRef : null;
    if (!biz || biz.type !== 'offshore428' || biz.id == null) return;
    var amt = _off428Num(e.amountC, 0, 10000000000000, 0);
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

/* 坏档清洗：只认白名单字段。记录须种类与所看那条路对、
 * 创始人持股与门店数与协议风险样子对、办事花费照门店数
 * 重算对平、单号样子对且单号里的日子与记录日子对得上、
 * 日子不在往后。合格记录先全筛出来再排新旧截断；重复单
 * 号在流水验真排序之后才去重，同单号优先留流水对得上的
 * 那笔。两件合算挨得比三十天还近的后到记录不留；上回日
 * 子与次数由留下的记录现算。只清洗已有状态，不给旧档添
 * 格。 */
function _off428Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _off428Day();
  var P = _off428Params;
  var hits = _off428JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      var kind = _off428KindId(o.kind);
      var arch = _off428ArchId(o.arch);
      if (!kind || !arch) return;
      if (String(o.archName || '') !== _off428Archs[arch].name) return;
      var founderRaw = _off428ReadNum(o.founderPctBefore, 0, 100);
      var storesRaw = _off428ReadNum(o.storesBefore, 1, 100000);
      var riskRaw = _off428ReadNum(o.riskBefore, 0, 100);
      if (founderRaw == null || storesRaw == null || riskRaw == null) return;
      var founderPct = Math.round(founderRaw * 100) / 100;
      var stores = Math.round(storesRaw);
      var risk = Math.round(riskRaw);
      var opt = function (v, hi) {
        if (v == null) return null;
        var n = _off428ReadNum(v, 0, hi);
        return n == null ? undefined : Math.round(n);
      };
      var boardSeats = opt(o.boardSeatsBefore, 1000);
      var openFindings = opt(o.openFindingsBefore, 100000);
      if (boardSeats === undefined || openFindings === undefined) return;
      var day = Math.round(_off428Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      if (Math.round(_off428Num(o.basisYuan, 0, 1e12, 0)) !== stores) return;
      var cost = _off428Cost(kind, stores);
      if (Math.round(_off428Num(o.baseYuan, 0, 1e12, 0)) !== cost.baseYuan ||
          Math.round(_off428Num(o.subYuan, 0, 1e12, 0)) !== cost.subYuan ||
          Math.round(_off428Num(o.totalYuan, 0, 1e12, 0)) !== cost.totalYuan) return;
      var docNo = String(o.docNo || '');
      var m = new RegExp('^' + _off428DocPrefix[kind] + '-(\\d{8})-(\\d{3,9})$')
        .exec(docNo);
      if (!m || m[1] !== _off428Ymd(day)) return;
      entries.push({
        id: 'offshore428-' + (+m[2]), docNo: docNo, kind: kind,
        kindName: _off428KindNames[kind],
        arch: arch, archName: _off428Archs[arch].name,
        founderPctBefore: founderPct, storesBefore: stores,
        riskBefore: risk, boardSeatsBefore: boardSeats,
        openFindingsBefore: openFindings, basisYuan: stores,
        baseYuan: cost.baseYuan, subYuan: cost.subYuan,
        totalYuan: cost.totalYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 记录丢失但流水凭证还在时照凭证重建，冷却与单号不失效。 */
  hits.forEach(function (h) {
    if (entries.some(function (e) { return e.docNo === h.docNo; })) return;
    if (h.refunded) return;
    var arch = _off428ArchId(h.bizId);
    if (!arch || _off428Archs[arch].name !== h.archName) return;
    if (!(h.day >= 1) || h.day > today) return;
    if (h.founderPct == null || h.founderPct < 0 || h.founderPct > 100) return;
    if (!(h.stores >= 1) || h.stores > 100000) return;
    if (h.risk == null || h.risk < 0 || h.risk > 100) return;
    var docM = new RegExp('^' + _off428DocPrefix[h.kind] +
      '-(\\d{8})-(\\d{3,9})$').exec(h.docNo);
    if (!docM || docM[1] !== _off428Ymd(h.day)) return;
    var cost = _off428Cost(h.kind, h.stores);
    if (cost.totalYuan !== h.amountYuan) return;
    entries.push({
      id: 'offshore428-' + (+docM[2]), docNo: h.docNo, kind: h.kind,
      kindName: _off428KindNames[h.kind],
      arch: arch, archName: _off428Archs[arch].name,
      founderPctBefore: Math.round(h.founderPct * 100) / 100,
      storesBefore: h.stores, riskBefore: h.risk,
      boardSeatsBefore: null, openFindingsBefore: null,
      basisYuan: h.stores,
      baseYuan: cost.baseYuan, subYuan: cost.subYuan,
      totalYuan: cost.totalYuan, day: h.day, basis: '',
      seqNo: +docM[2], verified: false,
    });
  });
  var hitsByDoc = Object.create(null);
  hits.forEach(function (h) {
    if (!h.refunded) (hitsByDoc[h.docNo] || (hitsByDoc[h.docNo] = [])).push(h);
  });
  var claimOk = function (h, e) {
    return h.docNo === e.docNo && h.day === e.day &&
      h.amountYuan === e.totalYuan && h.bizId === e.arch &&
      h.kind === e.kind && h.archName === e.archName &&
      h.founderPct === e.founderPctBefore && h.stores === e.storesBefore &&
      h.risk === e.riskBefore;
  };
  entries.forEach(function (e) {
    e._sortKey = JSON.stringify(e);
    e._full = (hitsByDoc[e.docNo] || []).some(function (h) {
      return claimOk(h, e);
    });
  });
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
  entries.forEach(function (e) { delete e._sortKey; delete e._full; });
  entries = entries.filter(function (e) {
    if (e.verified) return true;
    var st0 = _off428State();
    var mo = st0 && _off428IsObj(st0.money) ? st0.money : null;
    if (!mo || !Array.isArray(mo.journal)) return false;
    var dropped = +mo.journalDroppedDay;
    return isFinite(dropped) && dropped >= e.day;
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
  var aggSrc = entries.slice();
  var latestVerified = null, latestUnverified = null;
  entries.forEach(function (e) {
    var cur = e.verified ? latestVerified : latestUnverified;
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      if (e.verified) latestVerified = e; else latestUnverified = e;
    }
  });
  var kept = [], keptSet = new Set(), keptDays = [];
  var clashOf = function (e) {
    return keptDays.some(function (d) {
      return Math.abs(d - e.day) < P.coolDays;
    });
  };
  var keepOne = function (e) {
    kept.push(e); keptSet.add(e); keptDays.push(e.day);
  };
  if (latestVerified) keepOne(latestVerified);
  entries.forEach(function (e) {
    if (!e.verified || kept.length >= P.entryCap || keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  if (latestUnverified && kept.length < P.entryCap &&
      !clashOf(latestUnverified)) keepOne(latestUnverified);
  entries.forEach(function (e) {
    if (e.verified || kept.length >= P.entryCap || keptSet.has(e)) return;
    if (!clashOf(e)) keepOne(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seq = Math.round(_off428Num(st.seq, 0, 999999999, 0));
  hits.forEach(function (h) {
    var hs = +(String(h.docNo).match(/-(\d{3,9})$/) || [])[1];
    if (hs >= 1) seq = Math.max(seq, hs);
  });
  var lastDay = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    if (e.day > lastDay) lastDay = e.day;
  });
  /* 回看聚合计数防截断丢：被截断但不与留存记录冷却相撞的
   * 合格记录聚合留单号/日子/金额（只留近两个回看窗）。 */
  var agg = [], aggSeen = Object.create(null), keptDoc = Object.create(null);
  entries.forEach(function (e) { keptDoc[e.docNo] = true; });
  var aggPush = function (docNo, day, totalYuan) {
    if (aggSeen[docNo] || keptDoc[docNo]) return;
    if (!(day > today - P.windowDays * 2) || day > today) return;
    if (!(totalYuan > 0) || totalYuan > 100000000) return;
    aggSeen[docNo] = true;
    agg.push({ docNo: docNo, day: day, totalYuan: totalYuan });
    var s = +(String(docNo).match(/-(\d{3,9})$/) || [])[1];
    if (s >= 1) seq = Math.max(seq, s);
  };
  var clashList = entries.slice();
  aggSrc.slice().sort(function (a, b) {
    return b.day - a.day || b.seqNo - a.seqNo;
  }).forEach(function (e) {
    if (keptDoc[e.docNo]) return;
    var bad = clashList.some(function (k) {
      return Math.abs(k.day - e.day) < P.coolDays;
    });
    if (bad) return;
    clashList.push(e);
    aggPush(e.docNo, e.day, e.totalYuan);
  });
  var st1 = _off428State();
  var mo1 = st1 && _off428IsObj(st1.money) ? st1.money : null;
  (Array.isArray(st.agg) ? st.agg : []).forEach(function (a) {
    if (!a || typeof a !== 'object' || Array.isArray(a)) return;
    var docNo = String(a.docNo || '');
    if (!/^[A-Z]{2}-\d{8}-\d{3,9}$/.test(docNo)) return;
    var day = Math.round(+a.day), totalYuan = Math.round(+a.totalYuan);
    if (!isFinite(day) || !isFinite(totalYuan)) return;
    if (hits.some(function (h) { return h.docNo === docNo && h.refunded; })) return;
    var hit = hits.some(function (h) {
      return h.docNo === docNo && h.day === day &&
        h.amountYuan === totalYuan && !h.refunded;
    });
    var dropped = mo1 ? +mo1.journalDroppedDay : NaN;
    if (!hit && mo1 && Array.isArray(mo1.journal) &&
        !(isFinite(dropped) && dropped >= day)) return;
    aggPush(docNo, day, totalYuan);
  });
  agg.sort(function (a, b) { return b.day - a.day; });
  if (agg.length > 10000) agg = agg.slice(0, 10000);
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_off428Num(st.engagedDay, 0, 100000, 0))),
    lastDay: lastDay, count: entries.length,
    entries: entries, agg: agg,
  };
}
function _off428Peek() {
  if (!_off428HasState()) return null;
  try { return _off428Clean(GAME.state.cross.offshore428); }
  catch (e) { return null; }
}
function _off428Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_off428HasState()) GAME.state.cross.offshore428 = _off428Blank(_off428Day());
  var clean = _off428Peek();
  if (clean) GAME.state.cross.offshore428 = clean;
  return clean;
}
function offshore428Restore(saved) {
  if (arguments.length === 0) return _off428Peek();
  _off428Msg = ''; _off428Confirm = ''; _off428Sel = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.offshore428 =
      _off428Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.offshore428;
  }
  return _off428Peek();
}

/* ---------- 读现账（只读，不唤起播种、不改持股与治理账） ---------- */
function _off428Book(st) {
  var state = _off428State();
  var book = {
    stores: 0, storesKnown: false, equityKnown: false,
    founderPct: null, holders: [], holderTotalPct: null,
    regCapitalYuan: null, listed: false, listedCode: '',
    ipoStage: '', boardKnown: false, boardSeats: null,
    boardVacant: 0, boardTypes: [], openFindings: null,
    arrearsYuan: null, contractKnown: false, contractCount: 0,
    votingKnown: false, founderVotingPct: null,
    lastDay: st ? st.lastDay : 0, helpCount: st ? st.count : 0,
    missing: [],
  };
  var list = state && _off428IsObj(state.stores) &&
    Array.isArray(state.stores.list) ? state.stores.list : null;
  book.storesDetailed = list ? Math.min(100000, list.length) : 0;
  var _totalStores = state && _off428IsObj(state.stores)
    ? _off428ReadNum(state.stores.total, 0, 100000) : null;
  book.stores = Math.max(book.storesDetailed,
    _totalStores == null ? 0 : Math.round(_totalStores));
  book.storesKnown = book.stores > 0;
  var cap = state && _off428IsObj(state.capital) ? state.capital : null;
  var eq = cap && _off428IsObj(cap.equityStruct) ? cap.equityStruct : null;
  if (eq) {
    var total = 0, any = false;
    _off428Holders.forEach(function (h) {
      var p = _off428ReadNum(eq[h.pct], 0, 100);
      if (p == null) return;
      any = true;
      total += p;
      if (p > 0) {
        book.holders.push({ key: h.key, label: h.label,
          pct: Math.round(p * 100) / 100 });
      }
      if (h.key === 'founder') {
        book.founderPct = Math.round(p * 100) / 100;
      }
    });
    if (any && book.founderPct != null) {
      book.equityKnown = true;
      book.holderTotalPct = Math.round(total * 100) / 100;
    }
    var regC = _off428ReadNum(eq.regCapitalC, 0, 100000000000000);
    if (regC != null && regC > 0) {
      book.regCapitalYuan = Math.round(regC / 100);
    }
    var vote = _off428ReadNum(eq.founderVotingPct, 0, 100);
    if (vote == null) vote = _off428ReadNum(eq.votingFounderPct, 0, 100);
    if (vote != null) {
      book.votingKnown = true;
      book.founderVotingPct = Math.round(vote * 100) / 100;
    }
  }
  var L = cap && _off428IsObj(cap.listed) ? cap.listed : null;
  if (L && L.listed && L.code && +L.sharesTotal > 0) {
    book.listed = true;
    book.listedCode = String(L.code).slice(0, 20);
  }
  var ipo = cap && _off428IsObj(cap.ipo) ? cap.ipo : null;
  if (ipo && typeof ipo.stage === 'string') {
    book.ipoStage = ipo.stage.slice(0, 40);
  }
  var contracts = cap && Array.isArray(cap.vieContracts) ? cap.vieContracts
    : cap && Array.isArray(cap.offshoreContracts) ? cap.offshoreContracts
    : null;
  if (contracts && contracts.length) {
    book.contractKnown = true;
    book.contractCount = Math.min(10000, contracts.length);
  }
  var gov = state && _off428IsObj(state.governance) ? state.governance : null;
  var board = gov && _off428IsObj(gov.board) ? gov.board : null;
  if (board && Array.isArray(board.seats) && board.seats.length) {
    book.boardKnown = true;
    book.boardSeats = 0;
    board.seats.slice(0, 1000).forEach(function (s) {
      if (!_off428IsObj(s)) return;
      if (s.vacant) { book.boardVacant++; return; }
      book.boardSeats++;
      var t = typeof s.type === 'string' ? s.type.slice(0, 20) : '';
      if (t && book.boardTypes.indexOf(t) < 0) book.boardTypes.push(t);
    });
  }
  var sup = gov && _off428IsObj(gov.supervisory) ? gov.supervisory : null;
  if (sup && Array.isArray(sup.findings)) {
    book.openFindings = sup.findings.filter(function (f) {
      return f && f.status === 'open';
    }).length;
  } else if (gov) {
    book.openFindings = 0;
  }
  if (gov) {
    var arr = _off428ReadNum(gov.arrears, 0, 100000000000);
    book.arrearsYuan = arr == null ? null : Math.round(arr);
  }
  if (!book.equityKnown) book.missing.push('持股账');
  if (!book.storesKnown) book.missing.push('门店名单');
  if (!book.boardKnown) book.missing.push('董事会');
  if (!book.votingKnown) book.missing.push('一股多票的安排');
  if (!book.contractKnown) book.missing.push('协议文本');
  return book;
}
function _off428GovAdj(book) {
  var adj = 0;
  if (!book.boardKnown) adj += 8;
  if (book.openFindings) adj += Math.min(12, book.openFindings * 4);
  if (book.arrearsYuan > 0) adj += 6;
  if (book.founderPct != null && book.founderPct < 51) adj += 6;
  return adj;
}
function _off428VieRisk(book, st, today) {
  var factors = [];
  var add = function (label, points, text) {
    if (!points) return;
    factors.push({ label: label, points: points, text: text });
  };
  add('协议不是直持', 35,
    '境内股权不在境外公司名下，拴住话语权和收益的是协议；' +
    '协议认不认、能不能真执行，底子就比直接拿股权悬。');
  if (!book.contractKnown) {
    add('协议还没签', 15,
      '账上还没有协议文本，独家合作、股权质押、独家购买权、' +
      '表决权委托一样都没落纸，质押登记更没办。');
  }
  if (!book.boardKnown) {
    add('董事会还没立', 15,
      '大事没有董事会过一遍，协议签了由谁盯着履行、登记股东' +
      '有异议时谁出面，都还没个定处。');
  }
  if (book.openFindings) {
    add('监事会查出的事没整改', Math.min(18, book.openFindings * 6),
      '监事会还有 ' + book.openFindings + ' 件查出的事没整改完；' +
      '自家账都还没理顺，协议履行时更容易扯皮。');
  }
  if (book.arrearsYuan > 0) {
    add('欠着费没付', 10,
      '还欠着 ' + _off428Money(book.arrearsYuan) + ' 没付；' +
      '该付的钱拖着，协议里约定的钱往来也容易跟着拖。');
  }
  if (book.founderPct != null && book.founderPct < 51) {
    add('创始人持股不过半', 12,
      '创始人持股 ' + _off428Pct(book.founderPct) + '，不过半；' +
      '登记股东那边话语权不小，协议拴得再紧也要看人脸色。');
    if (book.founderPct < 34) {
      add('创始人持股不足三分之一', 8,
        '持股连三分之一都不到，重大事项都未必拦得住，' +
        '协议控制更像借来的话语权。');
    }
  }
  if (book.stores > 50) {
    add('门店铺得大', 8,
      '眼下 ' + book.stores + ' 家店，协议要罩住的门店、资产、' +
      '钱往来越多，哪一处漏了都是口子。');
  } else if (book.stores > 20) {
    add('门店已经不少', 5,
      '眼下 ' + book.stores + ' 家店，协议要罩住的范围不小，' +
      '履行时要盯的地方跟着多。');
  }
  var entries = st && Array.isArray(st.entries) ? st.entries : [];
  var recentLawyer = entries.some(function (e) {
    return e.kind === 'lawyer' && today - e.day <= 180 && e.day <= today;
  });
  var recentReview = entries.some(function (e) {
    return e.kind === 'review' && today - e.day <= 180 && e.day <= today;
  });
  if (recentReview) {
    add('刚逐条审过协议', -8,
      '近半年请人把协议逐条审过，明显对不上的地方先知道了，' +
      '悬着的劲小一点；审过不等于签了，更不等于往后不出事。');
  }
  if (recentLawyer) {
    add('刚请境外律师评估过', -4,
      '近半年请境外律师把三条路评估过，哪条走不通先知道了，' +
      '不至于闭着眼睛搭架子。');
  }
  var score = factors.reduce(function (n, f) { return n + f.points; }, 0);
  if (score > 95) {
    factors.push({ label: '再高也封顶', points: 95 - score,
      text: '几样悬事叠在一起已经够高，再往上加也没有新意思，封顶摆。' });
    score = 95;
  }
  if (score < 5) {
    factors.push({ label: '再低也留底', points: 5 - score,
      text: '协议控制再理顺也不是直接拿股权，留一点底子摆着。' });
    score = 5;
  }
  return { score: score, level: _off428RiskLevel(score), factors: factors };
}
function _off428ArchRows(book, vieRisk) {
  var adj = _off428GovAdj(book);
  return _off428ArchKeys.map(function (key) {
    var a = _off428Archs[key];
    var score = key === 'vie' ? vieRisk.score
      : Math.max(5, Math.min(95, a.riskBase + adj));
    return {
      key: key, name: a.name, controlWay: a.controlWay,
      how: a.how, good: a.good, bad: a.bad, fit: a.fit,
      setupYuan: a.setupBase + a.setupPerStore * book.stores,
      annualYuan: a.annualBase + a.annualPerStore * book.stores,
      riskScore: score, riskLevel: _off428RiskLevel(score),
    };
  });
}
function _off428Rights(book) {
  var holderTxt = book.holders.map(function (h) {
    return h.label + ' ' + _off428Pct(h.pct);
  }).join('、');
  var seatNames = { founder: '创始人', investor: '早期投资人代表',
    employee: '员工代表', independent: '独立董事' };
  var seatTxt = book.boardTypes.map(function (t) {
    return seatNames[t] || t;
  }).join('、');
  return [
    { key: 'ownership', label: '一、股权在谁名下',
      known: book.equityKnown,
      value: book.equityKnown ? '创始人 ' + _off428Pct(book.founderPct) : '暂缺',
      text: book.equityKnown
        ? '眼下股权这样分：' + holderTxt +
          (book.holderTotalPct != null && Math.abs(book.holderTotalPct - 100) > 0.5
            ? '；记着的合计 ' + _off428Pct(book.holderTotalPct) +
              '，差 ' + _off428Pct(Math.abs(100 - book.holderTotalPct)) +
              ' 没记清在谁名下，先按记着的看、不替它凑满' : '') +
          (book.regCapitalYuan
            ? '；注册资本 ' + _off428Money(book.regCapitalYuan) : '') +
          '。这是境内公司账上的股权，还没有转到任何境外公司名下。'
        : '持股账暂缺，谁拿着多少股权先看不了，不编比例。' },
    { key: 'voting', label: '二、投票时谁的票重',
      known: book.votingKnown,
      value: book.votingKnown
        ? '创始人票数占 ' + _off428Pct(book.founderVotingPct) : '暂缺',
      text: book.votingKnown
        ? '账上记着创始人投票占 ' + _off428Pct(book.founderVotingPct) +
          '，和持股 ' + _off428Pct(book.founderPct) + ' 分开算；' +
          '经济权益降下去，话语权还能靠票数保住，代价是别的股东' +
          '未必肯认。'
        : '账上没记一股多票这类安排，投票先只能照持股比例看；' +
          '真要让创始人少拿股权还保住话语权，章程里得另写，' +
          '别的股东和境外投资人认不认是另一回事。' },
    { key: 'board', label: '三、董事会里谁坐着',
      known: book.boardKnown,
      value: book.boardKnown ? book.boardSeats + ' 席有人坐' : '暂缺',
      text: book.boardKnown
        ? '董事会眼下 ' + book.boardSeats + ' 席有人坐' +
          (seatTxt ? '（' + seatTxt + '）' : '') +
          (book.boardVacant ? '，还有 ' + book.boardVacant + ' 席空着' : '') +
          '。境外架子搭起来后，境外那层公司的董事会谁坐、' +
          '境内门店的大事谁拍板，还要另定。'
        : '董事会暂缺，大事还没有董事会过一遍；境外上市要看的' +
          '治理，先在这里就缺一截。' },
    { key: 'actual', label: '四、实际上谁说了算',
      known: book.equityKnown,
      value: !book.equityKnown ? '暂缺'
        : book.founderPct >= 51 ? '创始人控股'
        : book.founderPct >= 34 ? '创始人是大股东但不过半'
        : '创始人持股不足三分之一',
      text: !book.equityKnown
        ? '持股账暂缺，实际上谁说了算先看不了。'
        : book.founderPct >= 51
          ? '创始人持股 ' + _off428Pct(book.founderPct) +
            '，过半控股，境内公司的大事实际上还是你说了算；' +
            '往后境外融资摊薄下去，这条线要盯住。'
          : '创始人持股 ' + _off428Pct(book.founderPct) +
            '，不过半，实际上说了算要靠董事会席位和别的股东' +
            '商量着来；再摊薄下去，话语权更悬。' },
    { key: 'economic', label: '五、分红的钱按谁的份走',
      known: book.equityKnown,
      value: book.equityKnown ? '创始人 ' + _off428Pct(book.founderPct) : '暂缺',
      text: book.equityKnown
        ? '分红按持股份走，创始人拿 ' + _off428Pct(book.founderPct) +
          ' 那份。境外上市后，境内门店赚的钱要先顺着股权或协议' +
          '走到境外公司，再分给境外股东；中间每一层都要交代清楚，' +
          '不是赚了就直接到手。'
        : '持股账暂缺，分红按谁的份走先看不了。' },
    { key: 'contract', label: '六、协议拴住了没有',
      known: book.contractKnown,
      value: book.contractKnown ? '记着 ' + book.contractCount + ' 份协议' : '还没签',
      text: book.contractKnown
        ? '账上记着 ' + book.contractCount + ' 份协议，话语权和收益' +
          '靠它们拴着；拴得紧不紧，要看履行和登记办没办。'
        : '协议还没签，账上没有协议文本：独家合作、股权质押、' +
          '独家购买权、表决权委托一样都没落纸。眼下境内公司' +
          '就是境内股东直接拿着，没有协议控制这一层。' },
  ];
}
function _off428Step(book, kind, today, cash) {
  var cost = book.stores > 0
    ? _off428Cost(kind, book.stores)
    : { baseYuan: _off428Params[kind].baseYuan, subYuan: 0, totalYuan: 0 };
  var why = '';
  if (!book.equityKnown) {
    why = '持股账暂缺，先把谁拿着多少股权理清了再办，免得闭着眼睛花钱';
  } else if (!book.storesKnown) {
    why = '门店名单暂缺，要理多少家店的股权合同先算不了';
  } else if (!(cost.totalYuan > 0)) {
    why = '这一回的办事花费还没算清，先把账记细了再办';
  } else if (book.lastDay && book.lastDay + _off428Params.coolDays > today) {
    why = '上回' + _off428Date(book.lastDay) + '刚办过，' +
      _off428Date(book.lastDay + _off428Params.coolDays) + '之后再办下一回';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < cost.totalYuan) {
    why = '这一回要花 ' + _off428Money(cost.totalYuan) +
      '，公司现金只有 ' + _off428Money(cash) + '，还差 ' +
      _off428Money(cost.totalYuan - cash);
  }
  return {
    kind: kind, kindName: _off428KindNames[kind],
    baseYuan: cost.baseYuan, subYuan: cost.subYuan,
    totalYuan: cost.totalYuan, basisYuan: book.stores || null,
    can: !why, why: why || '现在就可以办',
  };
}
function _off428Chain(sel, book, rights, vieRisk, group) {
  var steps = [];
  steps.push({ key: 'arch', label: '一、三条路先分清', known: true,
    value: sel.name,
    text: '红筹是境外公司直接拿境内股权，协议控制是股权不动、' +
      '靠协议拴，开曼是最外层那家上市的公司。三条路不是并排' +
      '的三选一：开曼立好了，底下还得选直持还是协议。眼下看' +
      '的是' + sel.name + '：' + sel.how + sel.good + sel.bad });
  var own = rights[0], vote = rights[1];
  steps.push({ key: 'rights', label: '二、股权和票数分开看',
    known: book.equityKnown,
    value: book.equityKnown ? '创始人 ' + _off428Pct(book.founderPct) : '暂缺',
    text: own.text + vote.text });
  var board = rights[2], actual = rights[3], contract = rights[5];
  steps.push({ key: 'control', label: '三、谁说了算分开看',
    known: book.equityKnown, value: actual.value,
    text: actual.text + board.text + contract.text });
  steps.push({ key: 'vieRisk', label: '四、协议控制悬在哪',
    known: true, value: '风险' + vieRisk.level + ' · ' + vieRisk.score + ' 分',
    text: '协议控制眼下风险' + vieRisk.level + '（' + vieRisk.score +
      ' 分）：' + vieRisk.factors.map(function (f) {
        return f.label + (f.points > 0 ? ' +' : ' ') + f.points;
      }).join('、') +
      '。这分跟着治理和合同履行走——董事会立没立、查出的事' +
      '整改没整改、协议签没签，账变了它才变，不凭空跳。' +
      '直持和开曼没有协议这一层悬事，风险低一截，但各有各的关。' });
  steps.push({ key: 'cost', label: '五、要花多少钱',
    known: book.storesKnown,
    value: '筹备约 ' + _off428Money(sel.setupYuan),
    text: sel.name + '照眼下全国 ' + book.stores + ' 家店粗算' +
      (book.storesDetailed && book.storesDetailed < book.stores
        ? '（其中有档案的 ' + book.storesDetailed + ' 家）' : '') +
      '，筹备约 ' +
      _off428Money(sel.setupYuan) + '，往后年年维护约 ' +
      _off428Money(sel.annualYuan) +
      '。这是筹备时拿来比的粗数，不是已经花出去的钱，不进账、' +
      '不重复算；真搭时律师、审计、承销各自那条路另算，' +
      '门店越多、要理的股权合同越多，这笔越厚。' });
  steps.push({ key: 'impact', label: '六、传到公司这边', known: true,
    value: group.cashYuan == null ? '现金暂缺' : _off428Money(group.cashYuan),
    text: '公司现金眼下 ' +
      (group.cashYuan == null ? '暂缺' : _off428Money(group.cashYuan)) +
      '。' + (book.listed
        ? '公司已经在境内上市（' + book.listedCode + '），再搭境外' +
          '架子是两头都要交代，境内股东那边的规矩一样不能落。'
        : '公司还没上市' +
          (book.ipoStage ? '，上市筹备记着「' + book.ipoStage + '」' : '') +
          '。境外这条路真走下去，往后年年审计、披露、股东会' +
          '都要照境外的规矩来，账要摊给外人看，这是长期的事，' +
          '不是上市那一天的事。') +
      '筹备的钱真花出去，先动的是公司现金，跟着动的是股东' +
      '结构和话语权，再往后才是能不能融到境外的钱。' });
  var c1 = book.stores > 0 ? _off428Cost('lawyer', book.stores).totalYuan : null;
  var c2 = book.stores > 0 ? _off428Cost('review', book.stores).totalYuan : null;
  steps.push({ key: 'choice', label: '七、先评估还是先审协议',
    known: c1 != null && book.equityKnown,
    value: sel.name,
    text: c1 == null || !book.equityKnown
      ? '持股账或门店名单暂缺，先评估还是先审协议哪头划算先算不了；现金先留在公司账上。'
      : '请境外律师评估要花 ' + _off428Money(c1) +
        '，把三条路哪条走得通、哪关会卡住先摸清；把协议逐条审' +
        '一遍花 ' + _off428Money(c2) +
        '，便宜些，专看协议控制那摞纸拴不拴得住。什么都不办' +
        '也行：不上市就不用年年交维护钱、不用把账摊给外人看，' +
        '代价是融不到境外的钱。选哪条都不是免费升级，每条路' +
        '都有自己的花费、风险和长期交代。' });
  steps.push({ key: 'people', label: '八、谁和谁连着', known: true,
    value: sel.name,
    text: '创始人先拿主意走不走境外这条路，早期投资人盯着自己的' +
      '股权转不转、票数怎么算，员工持股平台关心期权往后挂在' +
      '哪家公司名下，董事会要把大事过一遍，境外律师和审计' +
      '只管把关口说清、替不了老板拍板。协议控制那条路还多一' +
      '方：境内登记股东，纸拴得再紧，也要他一直认。' });
  return steps;
}
function _off428EntryView(e, book, vieRisk, today) {
  var dueDay = e.day + _off428Params.windowDays;
  var cmp = function (label, before, now) {
    return label + '办时' + (before == null ? '暂缺' : before) +
      '、眼下' + (now == null ? '暂缺' : now);
  };
  var parts = [
    cmp('看的是哪条路', e.archName, e.archName),
    cmp('创始人持股', _off428Pct(e.founderPctBefore),
      book.founderPct != null ? _off428Pct(book.founderPct) : null),
    cmp('门店', e.storesBefore + ' 家',
      book.storesKnown ? book.stores + ' 家' : null),
    cmp('协议风险', e.riskBefore + ' 分', vieRisk.score + ' 分'),
  ];
  var text = _off428Date(e.day) + '办了' + e.kindName +
    '（单号 ' + e.docNo + '），花了' + _off428Money(e.totalYuan) +
    '；' + parts.join('；') +
    (today >= dueDay
      ? '。已经满一个月，变化只对照，不都算到这一笔头上。'
      : '。还没满一个月，' + _off428Date(dueDay) + '再回看，变化只对照。');
  return {
    docNo: e.docNo, kind: e.kind, kindName: e.kindName,
    arch: e.arch, archName: e.archName,
    founderPctBefore: e.founderPctBefore, founderPctNow: book.founderPct,
    storesBefore: e.storesBefore, storesNow: book.storesKnown ? book.stores : null,
    riskBefore: e.riskBefore, riskNow: vieRisk.score,
    totalYuan: e.totalYuan, day: e.day, dateTxt: _off428Date(e.day),
    dueTxt: _off428Date(dueDay), due: today >= dueDay, text: text,
  };
}
function _off428Review(st, book, vieRisk, today) {
  var P = _off428Params;
  var history = st ? st.entries.map(function (e) {
    return _off428EntryView(e, book, vieRisk, today);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    var seen = Object.create(null);
    rows.forEach(function (e) { seen[e.docNo] = true; });
    ((st && Array.isArray(st.agg)) ? st.agg : []).forEach(function (e) {
      if (e && !seen[e.docNo] && e.day > fromDay && e.day <= toDay) {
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
      _off428Money(recent.totalYuan) + '；再往前一个月办过' +
      earlier.count + '回，共花' + _off428Money(earlier.totalYuan) +
      '。每回办时创始人持股多少、多少家店、协议风险多少分，' +
      '眼下各是多少，都在下面对照。'
    : '近一个月还没请境外律师评估、也没审过协议' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共花' +
          _off428Money(earlier.totalYuan) + '。'
        : '；想走境外这条路，就先亲手办一回，一个月后回看。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}
function offshore428View(selArch) {
  var today = _off428Day();
  var cash = _off428Cash();
  var st = _off428Peek();
  var book = _off428Book(st);
  var vieRisk = _off428VieRisk(book, st, today);
  var archs = _off428ArchRows(book, vieRisk);
  var want = selArch != null && selArch !== '' ? _off428ArchId(selArch)
    : _off428ArchId(_off428Sel);
  var sel = null;
  archs.forEach(function (a) { if (a.key === want) sel = a; });
  if (!sel) sel = archs[0];
  var rights = _off428Rights(book);
  var group = {
    cashYuan: cash, stores: book.stores, storesKnown: book.storesKnown,
    storesDetailed: book.storesDetailed,
    founderPct: book.founderPct, holders: book.holders,
    holderTotalPct: book.holderTotalPct,
    regCapitalYuan: book.regCapitalYuan,
    listed: book.listed, listedCode: book.listedCode,
    ipoStage: book.ipoStage,
    boardKnown: book.boardKnown, boardSeats: book.boardSeats,
    openFindings: book.openFindings, arrearsYuan: book.arrearsYuan,
    contractKnown: book.contractKnown,
    lastDay: book.lastDay, helpCount: book.helpCount,
  };
  var missing = [];
  if (!book.equityKnown) {
    missing.push('持股账暂缺，谁拿着多少股权先看不了，不编比例；三条路的花费照门店数还能比。');
  }
  if (!book.storesKnown) {
    missing.push('门店名单暂缺，三条路的筹备花费先粗算不了。');
  }
  if (!book.boardKnown) {
    missing.push('董事会暂缺，大事还没有董事会过一遍，协议风险里这一截先算悬着。');
  }
  if (!book.votingKnown) {
    missing.push('一股多票的安排账上没记，投票先只能照持股比例看。');
  }
  if (!book.contractKnown) {
    missing.push('协议文本暂缺，协议还没签，眼下没有协议控制这一层。');
  }
  if (cash == null) {
    missing.push('公司现金的账还没对上，干预要花多少、够不够付先看不了。');
  }
  var review = _off428Review(st, book, vieRisk, today);
  var text = '眼下 ' + book.stores + ' 家店' +
    (book.equityKnown
      ? '，创始人持股 ' + _off428Pct(book.founderPct) : '，持股账暂缺') +
    (book.listed ? '，已经在境内上市' : '，还没上市') +
    '。境外三条路：红筹直持筹备约 ' +
    _off428Money(archs[0].setupYuan) + '、协议控制约 ' +
    _off428Money(archs[1].setupYuan) + '、开曼控股约 ' +
    _off428Money(archs[2].setupYuan) +
    '，往后年年都要维护。协议控制眼下风险' + vieRisk.level +
    '（' + vieRisk.score + ' 分）。眼下看的是' + sel.name + '。' +
    (cash == null ? '' : '公司现金眼下 ' + _off428Money(cash) + '。');
  return {
    known: book.equityKnown && book.storesKnown,
    day: today, dateTxt: _off428Date(today),
    cashYuan: cash, group: group, book: book,
    archs: archs, selKey: sel.key, sel: sel,
    rights: rights, vieRisk: vieRisk,
    chain: _off428Chain(sel, book, rights, vieRisk, group),
    steps: {
      lawyer: _off428Step(book, 'lawyer', today, cash),
      review: _off428Step(book, 'review', today, cash),
    },
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

function _off428Gate(fee, opts, what) {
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
      _off428Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _off428GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _off428GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
function _off428PayCompany(total, why, arch) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'offshore428', id: arch },
          memo: why }));
  } catch (e) { return false; }
}
function _off428RefundCompany(total, docNo, arch) {
  try {
    var why = '办事费退回（单号 ' + docNo + '）';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(total, why,
        { acct: 'misc', bizRef: { type: 'offshore428', id: arch },
          memo: why }));
  } catch (e) { return false; }
}
function _off428RecordAlive(docNo) {
  var st = _off428Peek();
  return !!(st && Array.isArray(st.entries) &&
    st.entries.some(function (e) { return e.docNo === docNo; }));
}
function _off428SnapOf(view) {
  return {
    arch: view.sel.key, founderPct: view.group.founderPct,
    stores: view.group.stores, risk: view.vieRisk.score,
    boardSeats: view.group.boardSeats,
    openFindings: view.group.openFindings,
    cashYuan: view.cashYuan,
  };
}

/* ---------- 亲手干预：境外律师架构评估 / VIE协议合规审查|搅拌机|拌馅机|压缩机|冷机组|挂单试探|请做市商报价（两步确认） ---------- */
function offshore428Help(archKey, kindName, confirmed, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var kind = _off428KindId(kindName);
  if (!kind) {
    return _off428Reject('kind',
      '没认出办哪一件，先选请境外律师评估还是审协议再办，钱一分没动。');
  }
  var arch = _off428ArchId(archKey);
  if (!arch) {
    return _off428Reject('arch',
      '没认出看的是哪条路，先选红筹直持、协议控制还是开曼控股再办，钱一分没动。');
  }
  var today = _off428Day();
  var view = offshore428View(arch);
  var step = view.steps[kind];
  if (!step.can) {
    return _off428Reject('help',
      '这一回先办不了：' + step.why + '，钱一分没动。',
      { arch: arch, kind: kind, totalYuan: step.totalYuan });
  }
  var snap = _off428SnapOf(view);
  var confirmKey = kind + ':' + arch + ':' + step.totalYuan +
    ':' + today + ':' + JSON.stringify(snap);
  var askedKey = _off428Confirm;
  var yesKey = typeof confirmed === 'string' ? confirmed
    : confirmed === true ? askedKey : '';
  if (!yesKey || !askedKey) {
    _off428Confirm = confirmKey;
    _off428Sel = arch;
    return _off428Reject('confirm',
      '真要办' + step.kindName + '吗？眼下看的是' + view.sel.name +
      '，创始人持股 ' + _off428Pct(view.group.founderPct) + '、' +
      view.group.stores + ' 家店，协议控制风险' + view.vieRisk.level +
      '（' + view.vieRisk.score + ' 分）。' +
      (kind === 'lawyer'
        ? '请境外律师把三条路哪条走得通、哪关会卡住评估一遍，办事底钱 '
        : '把协议控制那摞协议逐条审一遍，看话语权和收益拴不拴得住，办事底钱 ') +
      _off428Money(step.baseYuan) + '、跑动花费 ' +
      _off428Money(step.subYuan) + '，一共 ' +
      _off428Money(step.totalYuan) +
      '，钱从公司现金出。这一笔只是把路看清：不改持股、不立' +
      '境外公司、不签协议，搭架子是往后的事，同一笔钱不算两遍。' +
      '一个月后回看当时与眼下对照。想好了再确认，什么都还没变。',
      { needConfirm: true, arch: arch, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        founderPct: view.group.founderPct, stores: view.group.stores,
        risk: view.vieRisk.score, totalYuan: step.totalYuan });
  }
  if (yesKey !== askedKey || yesKey !== confirmKey) {
    var askedYuan = +String(askedKey).split(':')[2];
    _off428Confirm = confirmKey;
    _off428Sel = arch;
    return _off428Reject('confirm',
      '这一回和刚才问你时对不上了：刚才一共 ' +
      _off428Money(isFinite(askedYuan) ? askedYuan : 0) + '，眼下一共 ' +
      _off428Money(step.totalYuan) +
      '，日子或持股门店眼下的样子也可能变了，钱一分没动。照眼下再确认一遍，确认了才办。',
      { needConfirm: true, arch: arch, kind: kind,
        confirmed: confirmKey, confirmKey: confirmKey,
        askedYuan: isFinite(askedYuan) ? askedYuan : null,
        totalYuan: step.totalYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _off428Gate(step.totalYuan, gateOpts, '这一回干预');
  if (gate) { _off428Msg = gate.msg; return gate; }
  var hadKey = _off428HasState();
  var st = _off428Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.offshore428; } catch (e) {}
    }
  };
  if (!st) {
    _off428GateRollback(gateOpts);
    return _off428Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fresh = offshore428View(arch);
  var freshStep = fresh.steps[kind];
  if (!freshStep.can ||
      JSON.stringify(_off428SnapOf(fresh)) !== JSON.stringify(snap) ||
      freshStep.totalYuan !== step.totalYuan) {
    undoKey();
    _off428GateRollback(gateOpts);
    return _off428Reject('help',
      '眼下的账和刚才对不上，先不办，钱一分没动。',
      { arch: arch, kind: kind });
  }
  view = fresh;
  step = freshStep;
  st = _off428Ensure() || st;
  var seq = _off428NextSeq(st);
  var docNo = _off428DocPrefix[kind] + '-' + _off428Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '看的是' + view.sel.name + '，创始人持股 ' +
    _off428Pct(view.group.founderPct) + '、' + view.group.stores +
    ' 家店，协议控制风险' + view.vieRisk.level + '（' +
    view.vieRisk.score + ' 分）；亲手办' + step.kindName + '，底钱 ' +
    _off428Money(step.baseYuan) + '、跑动花费 ' +
    _off428Money(step.subYuan) +
    '，钱从公司现金出，不改持股、不立境外公司、不签协议。';
  var why = step.kindName + ' ' + view.sel.name +
    ' 创始人持股' + String(view.group.founderPct) +
    '% 门店' + view.group.stores + '家 协议风险' +
    view.vieRisk.score + '分（单号 ' + docNo + '）';
  if (!_off428PayCompany(step.totalYuan, why, arch)) {
    undoKey();
    _off428GateRollback(gateOpts);
    return _off428Reject('settle',
      '这一回的钱没能付出去，干预没办成，钱一分没动，稍后再试。',
      { arch: arch, kind: kind });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'offshore428-' + seq, docNo: docNo, kind: kind,
    kindName: step.kindName,
    arch: arch, archName: view.sel.name,
    founderPctBefore: view.group.founderPct,
    storesBefore: view.group.stores,
    riskBefore: view.vieRisk.score,
    boardSeatsBefore: view.group.boardSeats,
    openFindingsBefore: view.group.openFindings,
    basisYuan: view.group.stores,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  var cleaned = _off428Peek();
  if (cleaned) GAME.state.cross.offshore428 = cleaned;
  if (!_off428RecordAlive(docNo)) {
    var refunded = _off428RefundCompany(step.totalYuan, docNo, arch);
    _off428GateRollback(gateOpts);
    undoKey();
    _off428Confirm = '';
    return _off428Reject('settle',
      refunded
        ? '这一回的账没能记稳，办事费已退回公司现金，先不办，稍后再试。'
        : '这一回的账没能记稳，办事费退回也失败了，先别重复办，核对公司现金流水（单号 ' + docNo + '）再说。',
      { arch: arch, kind: kind });
  }
  _off428GateCommit(gateOpts);
  _off428Confirm = '';
  _off428Sel = arch;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('投资发展中心', '境外上市筹备',
        '亲手办了' + step.kindName + '，花了 ' +
        _off428Money(step.totalYuan) + '（单号 ' + docNo +
        '）；当时看的是' + view.sel.name + '，创始人持股 ' +
        _off428Pct(view.group.founderPct) + '，一个月后回看对照。',
        '经营');
    }
  } catch (e) {}
  _off428Msg = '✓ ' + _off428Date(today) + '，办了' + step.kindName +
    '（单号 ' + docNo + '），花了 ' + _off428Money(step.totalYuan) +
    '（底钱 ' + _off428Money(step.baseYuan) + '、跑动花费 ' +
    _off428Money(step.subYuan) + '）；当时看的是' + view.sel.name +
    '，创始人持股 ' + _off428Pct(view.group.founderPct) + '、' +
    view.group.stores + ' 家店，协议控制风险' + view.vieRisk.level +
    '。' + _off428Date(today + _off428Params.coolDays) +
    '回看当时与眼下对照。两件合算隔三十天再办下一回。';
  return {
    ok: true, docNo: docNo, kind: kind, kindName: step.kindName,
    arch: arch, archName: view.sel.name,
    founderPctBefore: view.group.founderPct,
    storesBefore: view.group.stores,
    riskBefore: view.vieRisk.score,
    baseYuan: step.baseYuan, subYuan: step.subYuan,
    totalYuan: step.totalYuan,
    dateTxt: _off428Date(today), basis: basis, msg: _off428Msg,
  };
}
function offshore428Act(act, arg, confirmed) {
  var kind = _off428KindId(act);
  if (kind) {
    var arch = arg && typeof arg === 'object' ? arg.arch : arg;
    return offshore428Help(arch, kind,
      confirmed === true || typeof confirmed === 'string'
        ? confirmed : false,
      { founderConfirmed: !!(arg && typeof arg === 'object' &&
          arg.founderConfirmed === true) });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，境外这三条路慢慢看。' };
}

/* ---------- 卡片：境外上市先看清三条路（只看不落键） ---------- */
function _off428BtnStyle(disabled, active) {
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
function _off428HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _off428SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _off428RowHtml(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _off428Esc(label) +
    (note ? ' <span style="' + _off428SubStyle() + '">' +
      _off428Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _off428Esc(amountTxt) + '</span></div>';
}
function offshore428CardHTML() {
  var view = offshore428View();
  var html = '<div class="offshore428-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _off428SubStyle() + '">' +
    '去境外上市之前，先把红筹、协议、开曼三条路的花费和悬处看清。' +
    '</div>';
  if (_off428Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _off428Esc(_off428Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _off428Esc(view.text) + '</div>';
  html += '<div style="' + _off428HeadStyle() + '">▲ 三条路摆一起比</div>';
  view.archs.forEach(function (a) {
    var active = a.key === view.selKey;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _off428RowHtml(
      (active ? '● ' : '◆ ') + a.name,
      '筹备约 ' + _off428Money(a.setupYuan) +
        ' · 年年约 ' + _off428Money(a.annualYuan) +
        ' · 风险' + a.riskLevel,
      a.controlWay + '。' + a.fit);
    html += '<button type="button" data-off428-act="sel|' + a.key +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _off428BtnStyle(false, active) + '">' +
      (active ? '● 正在看这条' : '◆ 看这条') + ' · ' +
      _off428Esc(a.name) + '</button>';
    html += '</div>';
  });
  html += '<div style="' + _off428HeadStyle() + '">☰ 股权六权分开看</div>';
  view.rights.forEach(function (r) {
    html += _off428RowHtml(r.label, r.value, '');
    html += '<div style="' + _off428SubStyle() + ';padding:2px 0">' +
      _off428Esc(r.text) + '</div>';
  });
  html += '<div style="' + _off428HeadStyle() + '">☰ ' +
    _off428Esc(view.sel.name) + '这一串</div>';
  view.chain.forEach(function (s) {
    html += _off428RowHtml(s.label, s.value, '');
    html += '<div style="' + _off428SubStyle() + ';padding:2px 0">' +
      _off428Esc(s.text) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _off428SubStyle() + ';padding:2px 0">' +
      _off428Esc(m) + '</div>';
  });
  html += '<div style="' + _off428HeadStyle() + '">¥ 亲手干预 · ' +
    _off428Esc(view.sel.name) + '</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    '钱从公司现金出。这一笔只是把路看清：不改持股、不立境外公司、' +
    '不签协议，一个月后回看当时与眼下对照。' +
    '</div>';
  _off428Kinds.forEach(function (kind) {
    var step = view.steps[kind];
    var confirming = _off428Confirm.indexOf(kind + ':' + view.selKey + ':') === 0;
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (confirming) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要办' + step.kindName + '吗？一共 ' +
        _off428Money(step.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-off428-act="yes|' + kind + '|' +
        view.selKey + '" style="' +
        _off428BtnStyle(false, true) + '">¥ 就这样办</button>';
      html += '<button type="button" data-off428-act="no" style="' +
        _off428BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-off428-act="ask|' + kind + '|' +
        view.selKey + '"' +
        (step.can ? '' : ' disabled') + ' style="' +
        _off428BtnStyle(!step.can, false) + '">¥ ' + step.kindName +
        ' · ' + _off428Money(step.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _off428SubStyle() + ';padding:2px 0">' +
      step.kindName + '，底钱 ' +
      _off428Money(step.baseYuan) + '、跑动花费 ' +
      _off428Money(step.subYuan) + '；' +
      _off428Esc(step.why) + '。</div>';
  });
  html += '<div style="' + _off428HeadStyle() + '">☰ 一个月回看</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _off428Esc(view.review.text) + '</div>';
  if (view.history.length > 6) {
    html += '<div style="' + _off428SubStyle() + ';padding:2px 0">' +
      '流水一共 ' + view.history.length + ' 笔，先摆最近 6 笔，还有 ' +
      (view.history.length - 6) + ' 笔更早的没摆出来。' + '</div>';
  }
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _off428SubStyle() + ';padding:2px 0">' +
      _off428Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function offshore428Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _off428Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = offshore428CardHTML(); offshore428Bind(root); }
  };
  root.querySelectorAll('[data-off428-act]').forEach(function (b) {
    if (b._off428Bound) return;
    b._off428Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-off428-act') || '');
      var parts = act.split('|');
      var r = null;
      if (parts[0] === 'sel') {
        _off428Sel = parts[1];
        _off428Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'ask') {
        r = offshore428Help(parts[2], parts[1]);
        if (!r || !r.needConfirm) _off428Confirm = '';
      } else if (parts[0] === 'yes') {
        r = offshore428Help(parts[2], parts[1], _off428Confirm,
          { founderConfirmed: true });
        if (!r || !r.needConfirm) _off428Confirm = '';
      } else if (act === 'no') {
        _off428Confirm = '';
        done('先不办，钱还留在公司现金里，三条路慢慢看。');
        return;
      }
      done(r && r.msg);
    });
  });
}
function offshore428Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>境外上市先看清三条路</h4><div id="offshore428CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#offshore428CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = offshore428CardHTML();
    offshore428Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 境外上市先看清三条路结束 v4.28 ================= */
