/* ================= 私域团长与社群团购（sandbox/groupbuy-ops.js）v3.22 =================
 * 社区团长手里有一群天天看她发消息的邻居。这一摊按真实私域团购
 * 的样子走，老板亲手办、钱和客都记真账：
 *   ① 团长库：几位社区团长摆在眼前——哪个社区、群里多少人、
 *      擅长带什么品类、佣金要几个点。签约真扣签约费、写明合作
 *      到哪天；解约后要歇一阵才能再签，合作中有团在跑不能解。
 *   ② 开团：选已签约的团长 + 引流套餐（价钱读店里真实套餐或
 *      在售菜品的团购价）+ 佣金率 + 办几天，排期开团。佣金压得
 *      太低团长直接拒单；压得比她开口的低，她勉强接了关系也凉。
 *      活动期间到店核销的客人只经既有来客那一处增量进来（见下
 *      集成说明），与联名、促销共用同一个总上限，不另开一本客账。
 *   ③ 核销对账：活动逐日记真实核销份数；后厨备货跟不上、店况
 *      差的时候核销要打折，台账里明说哪天为什么少。活动办完
 *      按核销份数分档算佣金（核销越多，后面的份数佣金率档位
 *      越高），老板亲手点结算、真扣现金一处、单场有上限；
 *      核销客人里一部分顺手入了会员，只进会员那一本账，本摊
 *      只记人数防重复，营收是门店自己卖的、这里绝不另记。
 *   ④ 团长关系与复盘：合作顺畅关系升、佣金压太低关系降，
 *      关系凉透了团长拒单。每一场核销多少、佣金多少、转了
 *      多少会员，都留在复盘台账里。
 * 状态挂 GAME.state.cross.groupbuyops（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键、开局零变化；旧档没有这一格
 * 照常打开。文案只写游戏世界里的事（哪位团长、哪个社区、
 * 哪天开团、核销了多少份）。
 *
 * 集成（集成组，本文件不改共享文件）：
 *   · 拼版：排在 cross.js 之后、marketing/abtest.js 之前或之后
 *     均可（只用 typeof 守卫读别家状态，不依赖加载顺序）。
 *   · 来客入口（关键一行）：marketing/abtest.js 的
 *     abBrandTrafficFactor 里，在 ipCollabs 那段之后、风波打折
 *     之前加一行：
 *       if (typeof groupbuyTrafficBonus === 'function')
 *         bonus += groupbuyTrafficBonus(day);
 *     这样团购核销客与促销/联名/IP 限定共用 factorCap=1.35
 *     总封顶、风波时同打对折；groupbuyTrafficBonus 自身另有
 *     0.08 上限。没签约没开团时恒为 0，开局与旧档零变化。
 *     注意 abBrandTrafficFactor 开头有 abBrandHasState() 早退：
 *     品牌那摊没动过时整段返回 1，团购增量会被一起挡住——
 *     集成时把早退改成「品牌没状态但团购有增量时照常往下算」，
 *     或把上面那行挪到早退之前并入 f。两种改法都只动那一处。
 *   · 界面挂点：会员/私域相关页调 groupbuyOpsMount(el) 一行
 *     （自带重画与按钮绑定，选中态不只靠颜色、触控 ≥44px）。
 *   · 日界：日推进调 groupbuyOpsTick(day) 一行（逐日记核销、
 *     到期转待结算、签约到期处理；不调也不丢账，打开界面会
 *     懒结算到今天，重复调用不重复记）。
 *   · 读档：读档后调 groupbuyOpsRestore(存档里的
 *     cross.groupbuyops，旧档传 undefined 删掉残留)。
 *   · 会员：转会员只调 member/member.js 的 membEnroll 一处；
 *     现金只走 GAME.mut.money.spend 一处，大额过
 *     governanceMajorExecuteGate 聚合门，与其它部门同一道门。 */
var GROUPBUY_OPS_PARAMS = {
  signTermDays: 90,        /* 签约一期合作天数 */
  resignCooldownDays: 14,  /* 解约后歇多少天才能再签 */
  expireCooldownDays: 7,   /* 到期没续，歇一周再谈 */
  campaignGapDays: 7,      /* 同一位团长两场团之间至少歇几天（档期） */
  maxActiveCampaigns: 3,   /* 全公司同时最多跑几场团，店里忙得过来 */
  campaignDays: [3, 5, 7],
  startOffsetMax: 7,       /* 最多提前一周排期 */
  rateMin: 0.05, rateMax: 0.25,
  refuseRateRatio: 0.7,    /* 佣金低于团长开口的七成，直接拒单 */
  relationRefuseBelow: 30, /* 关系凉到这个数以下，团长拒单 */
  dailyRedeemRate: 0.0035, /* 群里每人每天约核销的份数（内部计量） */
  fitMatch: 1.15, fitMiss: 0.9,
  trafficCapEach: 0.05, trafficCapTotal: 0.08,
  tier2At: 100, tier3At: 300, tierStep: 0.02, tierRateCap: 0.30,
  commissionCap: 60000,    /* 单场佣金上限，防一场团冲垮现金账 */
  memberRate: 0.18,        /* 核销客人里顺手入会员的比例 */
  campaignCap: 40, logCap: 40, dailyCap: 14,
};
var GROUPBUY_LEADERS = [
  { id: 'wangjie', name: '王姐', community: '客村花园', fans: 12000, specialty: '家常菜',
    askRate: 0.10, signFee: 8000, seg: 'family',
    desc: '在客村住了二十年，群里全是拖家带口的邻居，家常菜她一喊就有人下单' },
  { id: 'xiaolin', name: '小林', community: '江南西青年公寓', fans: 8000, specialty: '小吃',
    askRate: 0.12, signFee: 6000, seg: 'student',
    desc: '公寓楼里的年轻人跟她拼单拼惯了，小吃夜宵她带得动' },
  { id: 'chenbo', name: '陈伯', community: '体育西老社区', fans: 6000, specialty: '家常菜',
    askRate: 0.08, signFee: 5000, seg: 'family',
    desc: '老社区的热心肠，街坊信他，佣金要得不高，就是带货慢热' },
  { id: 'amei', name: '阿梅', community: '天河城写字楼群', fans: 15000, specialty: '工作餐',
    askRate: 0.13, signFee: 10000, seg: 'office',
    desc: '几栋写字楼的午餐群都在她手里，工作餐一开团办公室成片下单' },
  { id: 'dajun', name: '大军', community: '大学城宿舍群', fans: 10000, specialty: '小吃',
    askRate: 0.11, signFee: 7000, seg: 'student',
    desc: '宿舍楼长出身，学生群里一呼百应，夜宵小吃最对路' },
  { id: 'liuyi', name: '刘姨', community: '珠江新城高端小区', fans: 9000, specialty: '烘焙',
    askRate: 0.14, signFee: 9000, seg: 'family',
    desc: '小区里讲究吃的主妇都听她的，烘焙甜点她说好就有人买' },
];
var gbMsg = '';
var _gbSel = { leaderId: '', packageId: '', rateDelta: 0, days: 5 };
function _gbNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _gbBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _gbDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _gbDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '';
}
function _gbMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _gbPct(r) { return (Math.round(r * 1000) / 10) + '%'; }
function _gbEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _gbCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _gbLeaderDef(id) {
  if (_gbBadId(id)) return null;
  var found = null;
  GROUPBUY_LEADERS.forEach(function (l) { if (l.id === id) found = l; });
  return found;
}
function _gbStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    if (Array.isArray(list) && list.length) return list.filter(function (s) { return s && !_gbBadId(s.id); });
  } catch (e) {}
  return [];
}
function _gbHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.groupbuyops && typeof GAME.state.cross.groupbuyops === 'object' && !Array.isArray(GAME.state.cross.groupbuyops)); } catch (e) { return false; }
}
function _gbBlank() {
  return { v: 1, seq: 0, leaders: {}, campaigns: [],
    stats: { signed: 0, campaignsDone: 0, redeemedTotal: 0, commissionTotal: 0, membersTotal: 0 },
    log: [] };
}
/* 坏档清洗：只认名册里的团长、原型键不进账、天文数收回界内、
 * 重复的团只留一场、已结算的账不许改口。只清洗已有状态，
 * 不给旧档添新格（只看不落键）。 */
function _gbClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _gbDay();
  st.v = 1;
  st.seq = Math.round(_gbNum(st.seq, 0, 1000000, 0));
  var leaders = {};
  var rawL = (st.leaders && typeof st.leaders === 'object' && !Array.isArray(st.leaders)) ? st.leaders : {};
  Object.keys(rawL).forEach(function (k) {
    var def = _gbLeaderDef(k);
    var r = rawL[k];
    if (!def || !r || typeof r !== 'object' || Array.isArray(r)) return;
    var signedDay = r.signedDay == null ? null
      : Math.min(today, Math.round(_gbNum(r.signedDay, 0, 100000, 0)));
    leaders[k] = {
      signed: !!r.signed,
      signedDay: signedDay,
      untilDay: r.untilDay == null ? null : Math.round(_gbNum(r.untilDay, 0,
        (signedDay == null ? today : signedDay) + GROUPBUY_OPS_PARAMS.signTermDays - 1, 0)),
      cooldownUntil: r.cooldownUntil == null ? null : Math.round(_gbNum(r.cooldownUntil, 0,
        today + GROUPBUY_OPS_PARAMS.resignCooldownDays, 0)),
      relation: Math.round(_gbNum(r.relation, 0, 100, 50)),
      campaigns: Math.round(_gbNum(r.campaigns, 0, 100000, 0)),
      totalRedeemed: Math.round(_gbNum(r.totalRedeemed, 0, 10000000, 0)),
      totalCommission: Math.round(_gbNum(r.totalCommission, 0, 100000000, 0)),
      totalMembers: Math.round(_gbNum(r.totalMembers, 0, 10000000, 0)),
      lastEndDay: r.lastEndDay == null ? null : Math.round(_gbNum(r.lastEndDay, 0, 100000, 0)),
    };
  });
  st.leaders = leaders;
  var seen = {}, camps = [];
  (Array.isArray(st.campaigns) ? st.campaigns : []).forEach(function (c) {
    if (!c || typeof c !== 'object' || Array.isArray(c) || _gbBadId(c.id) || seen[c.id]) return;
    seen[c.id] = 1; /* 同一场的团只留第一笔，后面重复的整笔丢掉 */
    var def = _gbLeaderDef(c.leaderId);
    if (!def) return;
    if (['排期中', '进行中', '待结算', '已结算', '已取消'].indexOf(c.status) < 0) return;
    var days = GROUPBUY_OPS_PARAMS.campaignDays.indexOf(Math.round(_gbNum(c.days, 1, 30, 5))) >= 0
      ? Math.round(_gbNum(c.days, 1, 30, 5)) : 5;
    var startDay = Math.round(_gbNum(c.startDay, 0, 100000, 0));
    var seenDay = {}, daily = [];
    (Array.isArray(c.daily) ? c.daily : []).forEach(function (d) {
      if (!d || typeof d !== 'object' || Array.isArray(d)) return;
      var dd = Math.round(_gbNum(d.day, 0, 100000, -1));
      if (dd < startDay || dd > startDay + days - 1 || seenDay[dd]) return;
      seenDay[dd] = 1;
      daily.push({ day: dd,
        redeemed: Math.round(_gbNum(d.redeemed, 0, Math.ceil(def.fans * 0.008), 0)),
        prepFactor: Math.round(_gbNum(d.prepFactor, 0, 1, 1) * 1000) / 1000,
        note: String(d.note || '').slice(0, 120) });
    });
    daily.sort(function (a, b) { return a.day - b.day; });
    var redeemed = daily.reduce(function (n, d) { return n + d.redeemed; }, 0);
    camps.push({
      id: String(c.id), leaderId: def.id,
      packageId: _gbBadId(c.packageId) ? '' : String(c.packageId).slice(0, 60),
      packageName: String(c.packageName || '引流套餐').slice(0, 60),
      packageCat: String(c.packageCat || '').slice(0, 20),
      price: Math.round(_gbNum(c.price, 1, 500, 50)),
      rate: Math.round(_gbNum(c.rate, GROUPBUY_OPS_PARAMS.rateMin, GROUPBUY_OPS_PARAMS.rateMax, def.askRate) * 10000) / 10000,
      days: days, startDay: startDay, endDay: startDay + days - 1,
      status: c.status,
      traffic: Math.round(_gbNum(c.traffic, 0, GROUPBUY_OPS_PARAMS.trafficCapEach, 0) * 10000) / 10000,
      expectedRedeem: Math.round(_gbNum(c.expectedRedeem, 0, Math.ceil(def.fans * 0.008) * days, 0)),
      daily: daily.slice(0, GROUPBUY_OPS_PARAMS.dailyCap),
      redeemed: redeemed,
      commission: c.status === '已结算' ? Math.round(_gbNum(c.commission, 0, GROUPBUY_OPS_PARAMS.commissionCap, 0)) : 0,
      members: c.status === '已结算' ? Math.round(_gbNum(c.members, 0, 100000, 0)) : 0,
      memberCredited: c.status === '已结算' ? !!c.memberCredited : false,
      settledDay: c.settledDay == null ? null : Math.round(_gbNum(c.settledDay, 0, 100000, 0)),
      prepNote: String(c.prepNote || '').slice(0, 160),
      createdDay: Math.round(_gbNum(c.createdDay, 0, 100000, 0)),
    });
  });
  if (camps.length > GROUPBUY_OPS_PARAMS.campaignCap) {
    var liveCamps = camps.filter(function (c) {
      return c.status !== '已结算' && c.status !== '已取消'; });
    var doneCamps = camps.filter(function (c) {
      return c.status === '已结算' || c.status === '已取消'; });
    st.campaigns = doneCamps.slice(-Math.max(0,
      GROUPBUY_OPS_PARAMS.campaignCap - liveCamps.length)).concat(liveCamps);
  } else st.campaigns = camps;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    signed: Math.round(_gbNum(stats.signed, 0, 100000, 0)),
    campaignsDone: Math.round(_gbNum(stats.campaignsDone, 0, 100000, 0)),
    redeemedTotal: Math.round(_gbNum(stats.redeemedTotal, 0, 10000000, 0)),
    commissionTotal: Math.round(_gbNum(stats.commissionTotal, 0, 100000000, 0)),
    membersTotal: Math.round(_gbNum(stats.membersTotal, 0, 10000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, GROUPBUY_OPS_PARAMS.logCap)
    .map(function (x) { return { day: Math.round(_gbNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 200) }; });
  return st;
}
function _gbPeek() {
  if (!_gbHasState()) return null;
  try { return _gbClean(GAME.state.cross.groupbuyops); } catch (e) { return null; }
}
function _gbEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_gbHasState()) GAME.state.cross.groupbuyops = _gbBlank();
  return _gbClean(GAME.state.cross.groupbuyops);
}
/* 读档后以存档为准：传存档里的 groupbuyops，旧档传 undefined 删掉残留。 */
function groupbuyOpsRestore(saved) {
  if (arguments.length === 0) return _gbPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.groupbuyops = _gbClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.groupbuyops;
  }
  return _gbPeek();
}
function _gbLog(st, today, text) {
  st.log.unshift({ day: today, text: text });
  if (st.log.length > GROUPBUY_OPS_PARAMS.logCap) st.log.length = GROUPBUY_OPS_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('私域团购', '市场部', text, '团购'); } catch (e) {}
}
function _gbSpend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'groupbuyops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _gbGate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _gbMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _gbGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _gbGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _gbOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 引流套餐读真实价：先读店里真摆着的套餐（dishes.combo.combos
 * 在售的），没有套餐就拿在售菜品做团购券（团购价为售价八五折）；
 * 菜品那摊还没动过时只看不落键，退到招牌菜牌价。不编价。 */
function groupbuyOpsPackages() {
  var out = [];
  try {
    var dishes = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.dishes : null;
    if (dishes && typeof dishes === 'object' && !Array.isArray(dishes)) {
      var combos = (dishes.combo && Array.isArray(dishes.combo.combos)) ? dishes.combo.combos : [];
      combos.forEach(function (c) {
        if (!c || _gbBadId(c.id) || c.active === false || !(+c.price > 0)) return;
        out.push({ id: 'combo:' + c.id, name: String(c.name || '套餐').slice(0, 40),
          cat: String(c.cat || '').slice(0, 20), price: Math.round(_gbNum(c.price, 1, 500, 50)),
          listPrice: Math.round(_gbNum(c.price, 1, 500, 50)), kind: '套餐' });
      });
      if (!out.length && Array.isArray(dishes.library) && Array.isArray(dishes.menu)) {
        var byId = {};
        dishes.library.forEach(function (d) { if (d && !_gbBadId(d.id)) byId[d.id] = d; });
        dishes.menu.forEach(function (mid) {
          var d = byId[mid];
          if (!d || !(+d.price > 0)) return;
          out.push({ id: 'dish:' + d.id, name: String(d.name || '招牌菜').slice(0, 40) + '团购券',
            cat: String(d.cat || '').slice(0, 20),
            price: Math.min(500, Math.max(1, Math.round(+d.price * 0.85))),
            listPrice: Math.round(_gbNum(d.price, 1, 500, 50)), kind: '团购券' });
        });
      }
    }
  } catch (e) {}
  if (!out.length) {
    try {
      var top = (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.menuTop)) ? BIZ.menuTop : null;
      if (top) top.forEach(function (m, i) {
        if (!Array.isArray(m) || !m[0]) return;
        var p = parseFloat(String(m[2] || '').replace(/[¥,]/g, '')) || 0;
        if (!(p > 0)) return;
        out.push({ id: 'menu:' + i, name: String(m[0]).slice(0, 40) + '团购券', cat: '',
          price: Math.min(500, Math.max(1, Math.round(p * 0.85))),
          listPrice: Math.round(_gbNum(p, 1, 500, 50)), kind: '团购券' });
      });
    } catch (e) {}
  }
  return out.slice(0, 8);
}
function _gbPackage(id) {
  var found = null;
  groupbuyOpsPackages().forEach(function (p) { if (p.id === id) found = p; });
  return found;
}
/* 备货跟不跟得上：读原料还能用几天与门店店况。原料快见底的
 * 样数越多、店况越差，核销打折越狠，台账里明说。不另扣钱、
 * 不另记营收，只是客人来了吃不上、核销份数实打实少。 */
function groupbuyOpsPrep() {
  var low = 0, total = 0;
  try {
    var items = (typeof GAME !== 'undefined' && GAME.state && GAME.state.inventory && Array.isArray(GAME.state.inventory.items))
      ? GAME.state.inventory.items : [];
    items.forEach(function (it) {
      if (!Array.isArray(it)) return;
      total++;
      if ((it[3] == null ? 99 : +it[3]) < 2) low++;
    });
  } catch (e) {}
  var stores = _gbStores();
  var health = null;
  if (stores.length) {
    var sum = 0, n = 0;
    stores.forEach(function (s) { if (typeof s.health === 'number') { sum += s.health; n++; } });
    if (n) health = Math.round(sum / n);
  }
  var factor = 1, notes = [];
  if (total && low >= 4) { factor *= 0.6; notes.push(low + ' 样原料只够用不到两天，后厨备货跟不上'); }
  else if (total && low >= 2) { factor *= 0.8; notes.push(low + ' 样原料快见底，备货有点紧'); }
  else if (total && low === 1) { factor *= 0.92; notes.push('有 1 样原料快见底'); }
  if (health != null && health < 65) { factor *= 0.75; notes.push('门店店况只有 ' + health + ' 分，出餐慢、客人等不住'); }
  else if (health != null && health < 75) { factor *= 0.88; notes.push('门店店况 ' + health + ' 分，出餐有点跟不上'); }
  factor = Math.round(Math.max(0.4, Math.min(1, factor)) * 1000) / 1000;
  return { factor: factor, lowItems: low, health: health,
    note: notes.length ? notes.join('；') + '，核销打了折。' : '' };
}
/* 一天能核销多少份：群里人数 × 品类合不合 × 佣金给得足不足
 * × 关系热不热，再乘备货那一折。开团前预览与逐日记账同一把尺。 */
function _gbDailyRedeem(def, pkgCat, rate, relation, prepFactor) {
  var fit = (pkgCat && pkgCat === def.specialty) ? GROUPBUY_OPS_PARAMS.fitMatch : GROUPBUY_OPS_PARAMS.fitMiss;
  var rateFactor = Math.max(0.7, Math.min(1.15, rate / def.askRate));
  var relFactor = 0.8 + Math.max(0, Math.min(100, relation)) / 100 * 0.4;
  return Math.max(0, Math.round(def.fans * GROUPBUY_OPS_PARAMS.dailyRedeemRate * fit * rateFactor * relFactor * prepFactor));
}
/* 佣金阶梯：前 100 份按谈好的佣金率，101–300 份高两个点，
 * 300 份往后高四个点，档位价有顶、单场佣金有上限。 */
function groupbuyOpsCommission(redeemed, price, rate) {
  var n = Math.max(0, Math.round(+redeemed || 0));
  var p = Math.max(0, +price || 0);
  var r1 = Math.min(GROUPBUY_OPS_PARAMS.tierRateCap, Math.max(0, +rate || 0));
  var r2 = Math.min(GROUPBUY_OPS_PARAMS.tierRateCap, r1 + GROUPBUY_OPS_PARAMS.tierStep);
  var r3 = Math.min(GROUPBUY_OPS_PARAMS.tierRateCap, r1 + GROUPBUY_OPS_PARAMS.tierStep * 2);
  var n1 = Math.min(n, GROUPBUY_OPS_PARAMS.tier2At);
  var n2 = Math.min(Math.max(0, n - GROUPBUY_OPS_PARAMS.tier2At), GROUPBUY_OPS_PARAMS.tier3At - GROUPBUY_OPS_PARAMS.tier2At);
  var n3 = Math.max(0, n - GROUPBUY_OPS_PARAMS.tier3At);
  var raw = Math.round(p * (n1 * r1 + n2 * r2 + n3 * r3));
  return { redeemed: n, price: p, rates: [r1, r2, r3], tiers: [n1, n2, n3],
    raw: raw, commission: Math.min(GROUPBUY_OPS_PARAMS.commissionCap, raw),
    capped: raw > GROUPBUY_OPS_PARAMS.commissionCap };
}
function _gbLeaderRow(st, def, today) {
  var rec = st ? st.leaders[def.id] : null;
  var signed = !!(rec && rec.signed && (rec.untilDay == null || rec.untilDay >= today));
  var activeCamp = null;
  if (st) st.campaigns.forEach(function (c) {
    if (c.leaderId === def.id && (c.status === '排期中' || c.status === '进行中')) activeCamp = c;
  });
  return {
    id: def.id, name: def.name, community: def.community, fans: def.fans,
    specialty: def.specialty, askRate: def.askRate, signFee: def.signFee,
    seg: def.seg, desc: def.desc,
    signed: signed,
    signedDay: rec ? rec.signedDay : null,
    untilDay: rec ? rec.untilDay : null,
    untilTxt: (rec && rec.untilDay != null) ? _gbDate(rec.untilDay) : '',
    cooldownUntil: rec ? rec.cooldownUntil : null,
    cooldownTxt: (rec && rec.cooldownUntil != null && rec.cooldownUntil > today) ? _gbDate(rec.cooldownUntil) : '',
    relation: rec ? rec.relation : 50,
    campaigns: rec ? rec.campaigns : 0,
    totalRedeemed: rec ? rec.totalRedeemed : 0,
    totalCommission: rec ? rec.totalCommission : 0,
    totalMembers: rec ? rec.totalMembers : 0,
    lastEndDay: rec ? rec.lastEndDay : null,
    activeCampaignId: activeCamp ? activeCamp.id : '',
  };
}
function _gbCampaignRow(c, today) {
  var def = _gbLeaderDef(c.leaderId);
  return {
    id: c.id, leaderId: c.leaderId, leaderName: def ? def.name : '',
    community: def ? def.community : '',
    packageId: c.packageId, packageName: c.packageName, packageCat: c.packageCat,
    price: c.price, rate: c.rate, days: c.days,
    startDay: c.startDay, endDay: c.endDay,
    startTxt: _gbDate(c.startDay), endTxt: _gbDate(c.endDay),
    status: c.status, traffic: c.traffic,
    expectedRedeem: c.expectedRedeem, redeemed: c.redeemed,
    commission: c.commission, members: c.members,
    settledDay: c.settledDay,
    settledTxt: c.settledDay != null ? _gbDate(c.settledDay) : '',
    prepNote: c.prepNote,
    daily: c.daily.slice(),
    activeToday: (c.status === '排期中' || c.status === '进行中') && today >= c.startDay && today <= c.endDay,
  };
}
/* 一屏读数（只读）：团长、套餐、活动、复盘台账。不落键。 */
function groupbuyOpsView() {
  var today = _gbDay();
  var st = _gbPeek();
  var leaders = GROUPBUY_LEADERS.map(function (def) { return _gbLeaderRow(st, def, today); });
  var camps = (st ? st.campaigns : []).map(function (c) { return _gbCampaignRow(c, today); });
  return {
    today: today, dateTxt: _gbDate(today),
    engaged: !!st,
    leaders: leaders,
    packages: groupbuyOpsPackages(),
    campaigns: camps.filter(function (c) { return c.status !== '已结算' && c.status !== '已取消'; }),
    ledger: camps.filter(function (c) { return c.status === '已结算'; }).reverse(),
    prep: groupbuyOpsPrep(),
    trafficBonus: groupbuyTrafficBonus(today),
    stats: st ? st.stats : { signed: 0, campaignsDone: 0, redeemedTotal: 0, commissionTotal: 0, membersTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function groupbuyOpsKpis() {
  var v = groupbuyOpsView();
  var signedN = v.leaders.filter(function (l) { return l.signed; }).length;
  var running = v.campaigns.filter(function (c) { return c.activeToday; }).length;
  var waiting = v.campaigns.filter(function (c) { return c.status === '待结算'; }).length;
  return [
    ['签约团长', signedN + ' 位'],
    ['正在开团', running + ' 场'],
    ['待结算', waiting + ' 场'],
    ['累计核销', v.stats.redeemedTotal.toLocaleString('zh-CN') + ' 份'],
  ];
}
/* 来客增量单一出口：活动期间核销客带来的那一截，自身上限
 * 0.08；集成组把它加进 abBrandTrafficFactor 的 bonus，与
 * 促销/联名/IP 限定共用 1.35 总封顶（见文件头）。没开团恒 0。 */
function groupbuyTrafficBonus(day) {
  var st = _gbPeek();
  if (!st) return 0;
  var d = (day == null || !isFinite(+day)) ? _gbDay() : Math.round(+day);
  var sum = 0;
  st.campaigns.forEach(function (c) {
    if ((c.status === '排期中' || c.status === '进行中') && d >= c.startDay && d <= c.endDay) {
      sum += Math.max(0, c.traffic || 0);
    }
  });
  return Math.round(Math.min(GROUPBUY_OPS_PARAMS.trafficCapTotal, sum) * 10000) / 10000;
}
/* 日界/懒结算：逐日记核销（同一天只记一笔，快进与逐日一致）、
 * 办完转待结算、签约到期没团在跑就到期。重复调用不重复记账；
 * 没动过这摊事时直接返回、不落键。 */
function groupbuyOpsTick(day) {
  var out = { recorded: 0, redeemed: 0, ended: [], expired: [] };
  if (!_gbHasState()) return out;
  var today = (day == null) ? _gbDay() : Math.round(_gbNum(day, 0, 100000, _gbDay()));
  var st = _gbEnsure();
  if (!st) return out;
  var prep = groupbuyOpsPrep();
  st.campaigns.forEach(function (c) {
    if (c.status !== '排期中' && c.status !== '进行中') return;
    var def = _gbLeaderDef(c.leaderId);
    var rec = st.leaders[c.leaderId];
    var last = Math.min(today, c.endDay);
    for (var d = c.startDay; d <= last; d++) {
      var has = c.daily.some(function (x) { return x.day === d; });
      if (has) continue;
      var n = def ? _gbDailyRedeem(def, c.packageCat, c.rate, rec ? rec.relation : 50, prep.factor) : 0;
      c.daily.push({ day: d, redeemed: n, prepFactor: prep.factor, note: prep.note });
      c.daily.sort(function (a, b) { return a.day - b.day; });
      out.recorded++;
      out.redeemed += n;
      if (prep.note && c.prepNote.indexOf(prep.note) < 0) {
        c.prepNote = (c.prepNote ? c.prepNote + ' ' : '') + _gbDate(d) + '：' + prep.note;
        c.prepNote = c.prepNote.slice(0, 160);
      }
    }
    c.redeemed = c.daily.reduce(function (s, x) { return s + x.redeemed; }, 0);
    if (today >= c.startDay && today <= c.endDay) c.status = '进行中';
    if (today > c.endDay) {
      c.status = '待结算';
      out.ended.push(c.id);
      _gbLog(st, c.endDay, (def ? def.name : '团长') + '在' + (def ? def.community : '社区') +
        '开的「' + c.packageName + '」团办完了，一共核销 ' + c.redeemed.toLocaleString('zh-CN') +
        ' 份，等老板点结算给佣金。' + (c.prepNote ? c.prepNote : ''));
    }
  });
  GROUPBUY_LEADERS.forEach(function (def) {
    var rec = st.leaders[def.id];
    if (!rec || !rec.signed || rec.untilDay == null || today <= rec.untilDay) return;
    var busy = st.campaigns.some(function (c) {
      return c.leaderId === def.id && (c.status === '排期中' || c.status === '进行中' || c.status === '待结算');
    });
    if (busy) return;
    rec.signed = false;
    rec.cooldownUntil = today + GROUPBUY_OPS_PARAMS.expireCooldownDays;
    out.expired.push(def.id);
    _gbLog(st, today, '和' + def.name + '（' + def.community + '）的合作到期了，' +
      _gbDate(rec.cooldownUntil) + ' 之后可以再谈续约。');
  });
  return out;
}
/* 通用花钱：先看现金、过大额门，全过了才真扣。拒绝零副作用。 */
function _gbPay(fee, opts, what) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: fee, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _gbCash();
  if (cash != null && cash < fee) {
    return { ok: false, reason: 'cash', cost: fee, cash: cash,
      msg: '账上现金只有 ' + _gbMoney(cash) + '，' + what + '要 ' + _gbMoney(fee) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _gbGate(fee, opts, what);
  if (blocked) return blocked;
  if (!_gbSpend(fee, what)) {
    _gbGateRollback(opts);
    return { ok: false, reason: 'cash', cost: fee, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _gbGateCommit(opts);
  return null;
}
function groupbuyOpsSign(leaderId, opts) {
  opts = _gbOpts(opts);
  var def = _gbLeaderDef(leaderId);
  if (!def) return { ok: false, reason: 'none', msg: '没找着这位团长，先看团长名单再签。' };
  groupbuyOpsTick();
  var today = _gbDay();
  var st0 = _gbPeek();
  var row = _gbLeaderRow(st0, def, today);
  if (row.signed) {
    return { ok: false, reason: 'active', msg: def.name + '已经签着了，合作到 ' + row.untilTxt + '，不用重复签。' };
  }
  if (row.cooldownUntil != null && row.cooldownUntil > today) {
    return { ok: false, reason: 'cooldown', msg: def.name + '刚解约/到期不久，说好歇一阵，' + _gbDate(row.cooldownUntil) + ' 之后再谈签约。' };
  }
  var payErr = _gbPay(def.signFee, opts, '和' + def.name + '签约');
  if (payErr) return payErr;
  var st = _gbEnsure();
  var rec = st.leaders[def.id] || { relation: 50, campaigns: 0, totalRedeemed: 0, totalCommission: 0, totalMembers: 0, lastEndDay: null };
  rec.signed = true;
  rec.signedDay = today;
  rec.untilDay = today + GROUPBUY_OPS_PARAMS.signTermDays - 1;
  rec.cooldownUntil = null;
  st.leaders[def.id] = rec;
  st.stats.signed++;
  var msg = '和' + def.name + '签约了：' + def.community + '群里约 ' + def.fans.toLocaleString('zh-CN') +
    ' 人，擅长带' + def.specialty + '，佣金她开口 ' + _gbPct(def.askRate) + '。签约费 ' +
    _gbMoney(def.signFee) + ' 已付，合作到 ' + _gbDate(rec.untilDay) + '。';
  _gbLog(st, today, msg);
  return { ok: true, cost: def.signFee, untilDay: rec.untilDay, untilTxt: _gbDate(rec.untilDay), msg: '✔ ' + msg };
}
function groupbuyOpsUnsign(leaderId, opts) {
  opts = _gbOpts(opts);
  var def = _gbLeaderDef(leaderId);
  if (!def) return { ok: false, reason: 'none', msg: '没找着这位团长。' };
  groupbuyOpsTick();
  var today = _gbDay();
  var st = _gbPeek();
  var row = _gbLeaderRow(st, def, today);
  if (!row.signed) return { ok: false, reason: 'none', msg: def.name + '眼下没签约，不用解。' };
  if (row.activeCampaignId) {
    return { ok: false, reason: 'active', msg: def.name + '还有一场团在跑，团没办完不能解约，先把这一场办完结清。' };
  }
  var waiting = st && st.campaigns.some(function (c) { return c.leaderId === def.id && c.status === '待结算'; });
  if (waiting) {
    return { ok: false, reason: 'active', msg: def.name + '上一场团还没结算佣金，结清了再谈解约，别欠着人家的钱。' };
  }
  var st2 = _gbEnsure();
  var rec = st2.leaders[def.id];
  rec.signed = false;
  rec.cooldownUntil = today + GROUPBUY_OPS_PARAMS.resignCooldownDays;
  rec.relation = Math.max(0, rec.relation - 5);
  var msg = '和' + def.name + '解约了，签约费已经付出去的不退。' +
    _gbDate(rec.cooldownUntil) + ' 之后想再合作再谈，她心里多少有点不痛快。';
  _gbLog(st2, today, msg);
  return { ok: true, cooldownUntil: rec.cooldownUntil, msg: '✔ ' + msg };
}
/* 开团预览（只读）：预计核销、佣金大概、备货提醒，话说在前面。 */
function groupbuyOpsPreview(leaderId, packageId, opts) {
  opts = _gbOpts(opts);
  var today = _gbDay();
  var def = _gbLeaderDef(leaderId);
  var pkg = _gbPackage(packageId);
  var days = GROUPBUY_OPS_PARAMS.campaignDays.indexOf(+opts.days) >= 0 ? +opts.days : 5;
  var offset = Math.round(_gbNum(opts.startOffset, 1, GROUPBUY_OPS_PARAMS.startOffsetMax, 1));
  var base = { leaderId: leaderId, packageId: packageId, days: days, startOffset: offset,
    startDay: today + offset, endDay: today + offset + days - 1, cash: _gbCash() };
  if (!def) { base.ok = false; base.reason = '先选一位团长。'; return base; }
  if (!pkg) { base.ok = false; base.reason = '先选一个引流套餐。'; return base; }
  var rate = Math.round(_gbNum(opts.rate, GROUPBUY_OPS_PARAMS.rateMin, GROUPBUY_OPS_PARAMS.rateMax, def.askRate) * 10000) / 10000;
  base.rate = rate;
  base.price = pkg.price;
  base.packageName = pkg.name;
  var st = _gbPeek();
  var row = _gbLeaderRow(st, def, today);
  base.relation = row.relation;
  if (!row.signed) { base.ok = false; base.reason = def.name + '还没签约，先签约再开团。'; return base; }
  if (base.endDay > row.untilDay) {
    base.ok = false;
    base.reason = '和' + def.name + '的合作到 ' + row.untilTxt + ' 就到期了，这场团办不完，先续约或把日子提前。';
    return base;
  }
  if (row.relation < GROUPBUY_OPS_PARAMS.relationRefuseBelow) {
    base.ok = false;
    base.reason = def.name + '跟咱们的关系凉透了（' + row.relation + ' 分），这一场她拒单。先把之前的账结清、佣金给足，关系暖回来再开团。';
    return base;
  }
  if (rate < def.askRate * GROUPBUY_OPS_PARAMS.refuseRateRatio) {
    base.ok = false;
    base.reason = '佣金只给 ' + _gbPct(rate) + '，' + def.name + '开口要 ' + _gbPct(def.askRate) +
      '，压得太低她直接拒单了，钱一分没动。';
    return base;
  }
  var prep = groupbuyOpsPrep();
  var daily = _gbDailyRedeem(def, pkg.cat, rate, row.relation, prep.factor);
  base.dailyRedeem = daily;
  base.expectedRedeem = daily * days;
  base.expectedCommission = groupbuyOpsCommission(base.expectedRedeem, pkg.price, rate).commission;
  base.expectedMembers = Math.round(base.expectedRedeem * GROUPBUY_OPS_PARAMS.memberRate);
  base.prepNote = prep.note;
  base.rateNote = rate >= def.askRate ? '佣金给足了，她带货有劲。'
    : '佣金比她开口的低，她勉强接，关系会凉一点、带货也慢一截。';
  base.ok = true; base.reason = '';
  return base;
}
function groupbuyOpsOpen(leaderId, packageId, opts) {
  opts = _gbOpts(opts);
  groupbuyOpsTick();
  var pre = groupbuyOpsPreview(leaderId, packageId, opts);
  if (!pre.ok) return { ok: false, reason: 'refused', msg: pre.reason };
  var def = _gbLeaderDef(leaderId);
  var pkg = _gbPackage(packageId);
  var today = _gbDay();
  var st0 = _gbPeek();
  var camps = st0 ? st0.campaigns : [];
  var overlap = camps.some(function (c) {
    return c.leaderId === leaderId && (c.status === '排期中' || c.status === '进行中')
      && pre.startDay <= c.endDay && pre.endDay >= c.startDay;
  });
  if (overlap) return { ok: false, reason: 'active', msg: def.name + '那几天已经有一场团了，一位团长同时只能带一场，换个日子。' };
  var row = _gbLeaderRow(st0, def, today);
  var gapHit = camps.some(function (c) {
    return c.leaderId === leaderId && c.status !== '已结算' && c.status !== '已取消' &&
      pre.startDay <= c.endDay + GROUPBUY_OPS_PARAMS.campaignGapDays &&
      c.startDay <= pre.endDay + GROUPBUY_OPS_PARAMS.campaignGapDays;
  });
  if (gapHit) {
    return { ok: false, reason: 'cooldown', msg: def.name + '手头已经排了团，群里要歇几天再开下一场，换个日子或换位团长。' };
  }
  if (row.lastEndDay != null && pre.startDay - row.lastEndDay <= GROUPBUY_OPS_PARAMS.campaignGapDays
      && pre.startDay > row.lastEndDay) {
    return { ok: false, reason: 'cooldown', msg: def.name + '上一场团 ' + _gbDate(row.lastEndDay) +
      ' 才办完，群里要歇几天，' + _gbDate(row.lastEndDay + GROUPBUY_OPS_PARAMS.campaignGapDays + 1) + ' 之后再开下一场。' };
  }
  var activeN = camps.filter(function (c) {
    return (c.status === '排期中' || c.status === '进行中') && pre.startDay <= c.endDay && pre.endDay >= c.startDay;
  }).length;
  if (activeN >= GROUPBUY_OPS_PARAMS.maxActiveCampaigns) {
    return { ok: false, reason: 'active', msg: '那几天已经有 ' + activeN + ' 场团在跑了，店里忙不过来，先把手头的办完。' };
  }
  if (!_gbStores().length) return { ok: false, reason: 'none', msg: '眼下还没有营业中的门店，团开了客人没地方核销。' };
  if (camps.length >= GROUPBUY_OPS_PARAMS.campaignCap &&
      !camps.some(function (c) { return c.status === '已结算' || c.status === '已取消'; })) {
    return { ok: false, reason: 'active', msg: '手头没结清的团已经排满了，先把之前的办完结清再开新团。' };
  }
  /* 来客那一截按预计核销占全店日单量的比例算，单场有上限；
   * 真正进客流时与其它活动共用总上限（见文件头集成说明）。 */
  var dailyOrders = 0;
  _gbStores().forEach(function (s) { dailyOrders += Math.max(0, (+s.revenue || 0) / 33); });
  var traffic = Math.round(Math.max(0, Math.min(GROUPBUY_OPS_PARAMS.trafficCapEach,
    pre.dailyRedeem / Math.max(200, dailyOrders))) * 10000) / 10000;
  var st = _gbEnsure();
  var camp = {
    id: 'gb-' + (++st.seq), leaderId: def.id,
    packageId: pkg.id, packageName: pkg.name, packageCat: pkg.cat,
    price: pkg.price, rate: pre.rate, days: pre.days,
    startDay: pre.startDay, endDay: pre.endDay,
    status: '排期中', traffic: traffic,
    expectedRedeem: pre.expectedRedeem,
    daily: [], redeemed: 0, commission: 0, members: 0,
    memberCredited: false, settledDay: null, prepNote: '', createdDay: today,
  };
  st.campaigns.push(camp);
  while (st.campaigns.length > GROUPBUY_OPS_PARAMS.campaignCap) {
    var evictAt = -1;
    for (var ei = 0; ei < st.campaigns.length; ei++) {
      if (st.campaigns[ei].status === '已结算' || st.campaigns[ei].status === '已取消') { evictAt = ei; break; }
    }
    if (evictAt < 0) break; /* 没结清的团不许挤掉，佣金账不能凭空没了 */
    st.campaigns.splice(evictAt, 1);
  }
  var msg = def.name + '在' + def.community + '开团了：「' + pkg.name + '」团购价 ' + _gbMoney(pkg.price) +
    '，佣金 ' + _gbPct(pre.rate) + ' 起、核销越多档位越高，' + _gbDate(pre.startDay) + ' 到 ' +
    _gbDate(pre.endDay) + ' 共 ' + pre.days + ' 天，预计核销约 ' + pre.expectedRedeem.toLocaleString('zh-CN') +
    ' 份、佣金约 ' + _gbMoney(pre.expectedCommission) + '，办完按真实核销结算。' + pre.rateNote +
    (pre.prepNote ? '提醒：' + pre.prepNote : '');
  _gbLog(st, today, msg);
  return { ok: true, id: camp.id, campaign: _gbCampaignRow(camp, today), preview: pre, msg: '✔ ' + msg };
}
/* 结算：按真实核销分档算佣金，真扣现金一处；转会员只进会员
 * 那一本账（membEnroll），本摊只记人数。现金不够/被聚合门拦/
 * 会员账接不上时整单不动、留待结算，绝不先扣钱再说。 */
function groupbuyOpsSettle(campaignId, opts) {
  opts = _gbOpts(opts);
  if (_gbBadId(campaignId)) return { ok: false, reason: 'none', msg: '没找着这一场团，先看活动列表再结算。' };
  groupbuyOpsTick();
  var today = _gbDay();
  var st0 = _gbPeek();
  var camp0 = null;
  if (st0) st0.campaigns.forEach(function (c) { if (c.id === String(campaignId)) camp0 = c; });
  if (!camp0) return { ok: false, reason: 'none', msg: '这一场团不在台账里了。' };
  if (camp0.status === '已结算') {
    return { ok: false, reason: 'done', msg: '这一场已经结算过了，佣金 ' + _gbMoney(camp0.commission) + '，不用重复付。' };
  }
  if (camp0.status !== '待结算' || today <= camp0.endDay) {
    return { ok: false, reason: 'active', msg: '这一场团还没办完（' + _gbDate(camp0.endDay) + ' 结束），办完再按核销结算。' };
  }
  var def = _gbLeaderDef(camp0.leaderId);
  var calc = groupbuyOpsCommission(camp0.redeemed, camp0.price, camp0.rate);
  var members = Math.round(camp0.redeemed * GROUPBUY_OPS_PARAMS.memberRate);
  if (members > 0 && typeof membEnroll !== 'function') {
    return { ok: false, reason: 'state', msg: '会员那本账眼下接不上，结算先放一放，钱一分没动，稍后再结。' };
  }
  var what = '结算' + (def ? def.name : '团长') + '「' + camp0.packageName + '」团购佣金';
  if (calc.commission > 0) {
    var payErr = _gbPay(calc.commission, opts, what);
    if (payErr) return payErr;
  }
  var st = _gbEnsure();
  var camp = null;
  st.campaigns.forEach(function (c) { if (c.id === String(campaignId)) camp = c; });
  var credited = 0;
  if (members > 0 && !camp.memberCredited) {
    var okEnroll = false;
    try { okEnroll = !!membEnroll(members, def ? def.seg : 'family', 'normal', camp.endDay); } catch (e) { okEnroll = false; }
    if (okEnroll) { credited = members; camp.memberCredited = true; }
  }
  camp.status = '已结算';
  camp.commission = calc.commission;
  camp.members = credited;
  camp.settledDay = today;
  var rec = st.leaders[camp.leaderId] || { signed: false, relation: 50, campaigns: 0, totalRedeemed: 0, totalCommission: 0, totalMembers: 0, lastEndDay: null };
  rec.campaigns++;
  rec.totalRedeemed += camp.redeemed;
  rec.totalCommission += calc.commission;
  rec.totalMembers += credited;
  rec.lastEndDay = camp.endDay;
  var relDelta = 0;
  if (camp.rate >= (def ? def.askRate : camp.rate)) relDelta += 6;
  else if (camp.rate >= (def ? def.askRate : camp.rate) - 0.02) relDelta += 2;
  else relDelta -= 8;
  if (camp.expectedRedeem > 0 && camp.redeemed >= camp.expectedRedeem * 0.9) relDelta += 3;
  if (camp.prepNote) relDelta -= 2;
  rec.relation = Math.max(0, Math.min(100, rec.relation + relDelta));
  st.leaders[camp.leaderId] = rec;
  st.stats.campaignsDone++;
  st.stats.redeemedTotal += camp.redeemed;
  st.stats.commissionTotal += calc.commission;
  st.stats.membersTotal += credited;
  var msg = (def ? def.name : '团长') + '「' + camp.packageName + '」结算完了：核销 ' +
    camp.redeemed.toLocaleString('zh-CN') + ' 份（前 ' + calc.tiers[0] + ' 份按 ' + _gbPct(calc.rates[0]) +
    (calc.tiers[1] ? '、中间 ' + calc.tiers[1] + ' 份按 ' + _gbPct(calc.rates[1]) : '') +
    (calc.tiers[2] ? '、后面 ' + calc.tiers[2] + ' 份按 ' + _gbPct(calc.rates[2]) : '') +
    '），佣金 ' + _gbMoney(calc.commission) + (calc.capped ? '（单场最多付这么多）' : '') +
    ' 已付清；核销客人里 ' + credited.toLocaleString('zh-CN') + ' 位顺手入了会员。' +
    (camp.prepNote ? camp.prepNote : '') +
    (relDelta > 0 ? '合作顺畅，' + (def ? def.name : '团长') + '跟咱们更热络了。'
      : relDelta < 0 ? '佣金压得低/客人扑了空，' + (def ? def.name : '团长') + '心里凉了一截。' : '');
  _gbLog(st, today, msg);
  return { ok: true, id: camp.id, redeemed: camp.redeemed, commission: calc.commission,
    members: credited, relation: rec.relation, msg: '✔ ' + msg };
}
/* —— 界面：团长名单、开团排期、佣金阶梯、复盘台账 —— */
function _gbBtn(act, arg, label, hot, pressed) {
  return '<button class="actBtn' + (hot ? '' : ' blue') + '" data-gb-act="' + act + '"' +
    (arg ? ' data-gb-arg="' + _gbEsc(arg) + '"' : '') +
    (pressed != null ? ' aria-pressed="' + (pressed ? 'true' : 'false') + '"' : '') +
    ' style="min-height:44px;min-width:44px;margin:4px 6px 0 0">' + label + '</button>';
}
function groupbuyOpsHTML() {
  groupbuyOpsTick();
  var v = groupbuyOpsView();
  var msg = gbMsg;
  gbMsg = '';
  var selLeader = null;
  v.leaders.forEach(function (l) { if (l.id === _gbSel.leaderId && l.signed) selLeader = l; });
  if (!selLeader) {
    v.leaders.forEach(function (l) { if (!selLeader && l.signed) selLeader = l; });
    _gbSel.leaderId = selLeader ? selLeader.id : '';
  }
  var selPkg = null;
  v.packages.forEach(function (p) { if (p.id === _gbSel.packageId) selPkg = p; });
  if (!selPkg && v.packages.length) { selPkg = v.packages[0]; _gbSel.packageId = selPkg.id; }
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var signedN = v.leaders.filter(function (l) { return l.signed; }).length;
  var runningN = v.campaigns.filter(function (c) { return c.activeToday; }).length;
  var waitingN = v.campaigns.filter(function (c) { return c.status === '待结算'; }).length;
  var leaderRows = v.leaders.map(function (l) {
    var state = l.signed
      ? '已签约，合作到 ' + l.untilTxt + ' · 关系 ' + l.relation + ' 分' +
        (l.campaigns ? ' · 带过 ' + l.campaigns + ' 场，核销 ' + l.totalRedeemed.toLocaleString('zh-CN') + ' 份' : '')
      : (l.cooldownTxt ? '歇着，' + l.cooldownTxt + ' 之后可再签 · 关系 ' + l.relation + ' 分'
        : '还没签约' + (l.campaigns ? ' · 以前带过 ' + l.campaigns + ' 场' : ''));
    var btns = '';
    if (l.signed) {
      var isSel = selLeader && selLeader.id === l.id;
      btns = _gbBtn('pickLeader', l.id, (isSel ? '✓ 已选她开团' : '选她开团'), isSel, isSel) +
        _gbBtn('unsign', l.id, '解约', false);
    } else if (!l.cooldownTxt) {
      btns = _gbBtn('sign', l.id, '签约 · ' + _gbMoney(l.signFee), true);
    }
    return '<div class="kvR"><span><b>' + _gbEsc(l.name) + '</b> · ' + _gbEsc(l.community) +
      '<br><small style="color:var(--mut)">群里约 ' + l.fans.toLocaleString('zh-CN') + ' 人，擅长带' +
      _gbEsc(l.specialty) + '，佣金开口 ' + _gbPct(l.askRate) + '。' + _gbEsc(l.desc) + '<br>' + state +
      '</small></span><span>' + btns + '</span></div>';
  }).join('');
  var pkgBtns = v.packages.map(function (p) {
    var isSel = selPkg && selPkg.id === p.id;
    return _gbBtn('pickPkg', p.id,
      (isSel ? '✓ 已选：' : '') + _gbEsc(p.name) + ' ' + _gbMoney(p.price) +
      (p.listPrice > p.price ? '（原价 ' + _gbMoney(p.listPrice) + '）' : ''),
      isSel, isSel);
  }).join('');
  var rateBtns = '', daysBtns = '', openRow = '';
  if (selLeader && selPkg) {
    var rateOpts = [
      { delta: -0.03, label: '佣金压低一点' },
      { delta: 0, label: '按她开口的给' },
      { delta: 0.03, label: '佣金给足一点' },
    ];
    rateBtns = rateOpts.map(function (o) {
      var r = Math.max(GROUPBUY_OPS_PARAMS.rateMin, Math.min(GROUPBUY_OPS_PARAMS.rateMax, selLeader.askRate + o.delta));
      var isSel = _gbSel.rateDelta === o.delta;
      return _gbBtn('pickRate', String(o.delta),
        (isSel ? '✓ 已选：' : '') + o.label + ' ' + _gbPct(r), isSel, isSel);
    }).join('');
    daysBtns = GROUPBUY_OPS_PARAMS.campaignDays.map(function (d) {
      var isSel = _gbSel.days === d;
      return _gbBtn('pickDays', String(d), (isSel ? '✓ 已选：' : '') + '办 ' + d + ' 天', isSel, isSel);
    }).join('');
    var rate = Math.max(GROUPBUY_OPS_PARAMS.rateMin, Math.min(GROUPBUY_OPS_PARAMS.rateMax, selLeader.askRate + _gbSel.rateDelta));
    var pre = groupbuyOpsPreview(selLeader.id, selPkg.id, { days: _gbSel.days, rate: rate, startOffset: 1 });
    openRow = '<div style="font-size:12.5px;line-height:1.8;margin-top:8px">' +
      (pre.ok
        ? selLeader.name + '明天（' + _gbDate(pre.startDay) + '）在' + selLeader.community + '开「' +
          _gbEsc(selPkg.name) + '」的团，办 ' + pre.days + ' 天到 ' + _gbDate(pre.endDay) +
          '，预计核销约 ' + pre.expectedRedeem.toLocaleString('zh-CN') + ' 份、佣金约 ' +
          _gbMoney(pre.expectedCommission) + '、约 ' + pre.expectedMembers.toLocaleString('zh-CN') +
          ' 位客人顺手入会员。' + pre.rateNote + (pre.prepNote ? '提醒：' + pre.prepNote : '')
        : _gbEsc(pre.reason)) + '</div>' +
      (pre.ok ? _gbBtn('open', '', '就这么开团', true) : '');
  }
  var campRows = v.campaigns.map(function (c) {
    var state = c.status === '待结算'
      ? c.endTxt + ' 办完，核销 ' + c.redeemed.toLocaleString('zh-CN') + ' 份，等结算佣金'
      : (c.activeToday
        ? '正在开团，' + c.startTxt + ' 到 ' + c.endTxt + '，已核销 ' + c.redeemed.toLocaleString('zh-CN') + ' 份'
        : c.startTxt + ' 开团，办到 ' + c.endTxt + '，预计核销约 ' + c.expectedRedeem.toLocaleString('zh-CN') + ' 份');
    var btn = c.status === '待结算'
      ? _gbBtn('settle', c.id, '结算佣金', true)
      : '<span style="color:var(--mut);font-size:11.5px;font-weight:700">办完再结算</span>';
    return '<div class="kvR"><span><b>' + _gbEsc(c.leaderName) + ' · 「' + _gbEsc(c.packageName) + '」</b>' +
      '<br><small style="color:var(--mut)">团购价 ' + _gbMoney(c.price) + '，佣金 ' + _gbPct(c.rate) +
      ' 起。' + state + (c.prepNote ? '<br>' + _gbEsc(c.prepNote) : '') + '</small></span><span>' + btn + '</span></div>';
  }).join('');
  var ledgerRows = v.ledger.slice(0, 8).map(function (c) {
    return '<div class="kvR"><span><b>' + _gbEsc(c.leaderName) + ' · 「' + _gbEsc(c.packageName) + '」</b>' +
      '<br><small style="color:var(--mut)">' + c.startTxt + ' 到 ' + c.endTxt + '，核销 ' +
      c.redeemed.toLocaleString('zh-CN') + ' 份，佣金 ' + _gbMoney(c.commission) + '，' +
      c.members.toLocaleString('zh-CN') + ' 位客人入了会员，' + c.settledTxt + ' 结清。</small></span></div>';
  }).join('');
  return '<div class="miniCard glass" id="gbCard" style="margin-bottom:12px"><h4>社区团长开团，邻居到店核销</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('签约团长', signedN + ' 位', signedN ? '合作中的团长在下面' : '先签一位社区团长') +
    kpi('正在开团', runningN + ' 场', '核销客人陆续到店') +
    kpi('待结算', waitingN + ' 场', waitingN ? '办完的团等付佣金' : '没有欠着的佣金') +
    kpi('累计核销', v.stats.redeemedTotal.toLocaleString('zh-CN') + ' 份',
      v.stats.membersTotal ? '其中 ' + v.stats.membersTotal.toLocaleString('zh-CN') + ' 位入了会员' : '核销客人里有人会入会员') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">团长在社区群里喊一嗓子，邻居下单、到店核销。佣金按真实核销份数分档算：前 ' +
    GROUPBUY_OPS_PARAMS.tier2At + ' 份按谈好的佣金率，往后每多一档高两个点，核销越多她挣得越多、带货越有劲。' +
    '佣金压太低她会拒单；后厨备货跟不上时核销会打折，台账里明说。营收是门店自己卖的，这里只付佣金、记核销。</div>' +
    '<div class="toolRow"><span class="cnt gbMsg">' + _gbEsc(msg) + '</span></div>' +
    '<h4 style="margin-top:14px">社区团长</h4>' + leaderRows +
    '<h4 style="margin-top:14px">开一场团</h4>' +
    (selLeader
      ? '<div style="font-size:12px;color:var(--mut);font-weight:700">引流套餐（价钱是店里真摆着的）</div><div>' + pkgBtns + '</div>' +
        '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">佣金给多少</div><div>' + rateBtns + '</div>' +
        '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">办几天</div><div>' + daysBtns + '</div>' + openRow
      : '<div style="font-size:12px;color:var(--mut);font-weight:700">先在上面签一位团长，再选套餐开团。</div>') +
    '<h4 style="margin-top:14px">团购活动</h4>' +
    (campRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有在跑的团，签好团长就能开第一场。</div>') +
    '<h4 style="margin-top:14px">复盘台账</h4>' +
    (ledgerRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">还没结算过团购，每一场核销多少、佣金多少、多少客人入会员，结清后都记在这里。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">' +
      v.log.slice(0, 3).map(function (x) { return _gbEsc(_gbDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _gbConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function groupbuyOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    gbMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var run = function (fn, confirmText) {
    var r = fn({});
    if (r && r.needFounderConfirm && _gbConfirm(r.msg + '\n' + confirmText)) r = fn({ founderConfirmed: true });
    done(r && r.msg);
  };
  root.querySelectorAll('[data-gb-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.dataset.gbAct;
      var arg = b.dataset.gbArg || '';
      if (act === 'pickLeader') { _gbSel.leaderId = arg; done(''); return; }
      if (act === 'pickPkg') { _gbSel.packageId = arg; done(''); return; }
      if (act === 'pickRate') { _gbSel.rateDelta = +arg || 0; done(''); return; }
      if (act === 'pickDays') { _gbSel.days = +arg || 5; done(''); return; }
      if (act === 'sign') {
        run(function (opts) { return groupbuyOpsSign(arg, opts); }, '确认签约吗？');
      } else if (act === 'unsign') {
        if (!_gbConfirm('解约后签约费不退，还要歇一阵才能再签。确认解约吗？')) return;
        var r0 = groupbuyOpsUnsign(arg, {});
        done(r0 && r0.msg);
      } else if (act === 'open') {
        var v = groupbuyOpsView();
        var leader = null;
        v.leaders.forEach(function (l) { if (l.id === _gbSel.leaderId) leader = l; });
        if (!leader) { done('先选一位已签约的团长。'); return; }
        var rate = Math.max(GROUPBUY_OPS_PARAMS.rateMin, Math.min(GROUPBUY_OPS_PARAMS.rateMax, leader.askRate + _gbSel.rateDelta));
        var r1 = groupbuyOpsOpen(_gbSel.leaderId, _gbSel.packageId, { days: _gbSel.days, rate: rate, startOffset: 1 });
        done(r1 && r1.msg);
      } else if (act === 'settle') {
        run(function (opts) { return groupbuyOpsSettle(arg, opts); }, '确认结算佣金吗？');
      }
    });
  });
}
/* 挂载：把团购卡摆到眼前，按钮点完重画。集成组在会员/私域
 * 相关页调 groupbuyOpsMount(el) 一行即可。 */
function groupbuyOpsMount(el, d) {
  if (!el || (d && d.id !== 'mkt') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="gbBox"></div>';
  el.appendChild(card);
  var box = card.querySelector('#gbBox');
  var draw = function () {
    box.innerHTML = groupbuyOpsHTML();
    groupbuyOpsBind(box, draw);
  };
  draw();
}
