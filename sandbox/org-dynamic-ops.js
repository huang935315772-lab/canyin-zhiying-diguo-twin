/* ================= 集团组织 · 组织动态调整（sandbox/org-dynamic-ops.js）v3.39 =================
 * 组织路线第六小步：架构不再是摆着看的图，老板亲手能
 * 动它——在某个中心名下新设一个部门（自己起名、定编
 * 制人数、真扣设立费），把两个自建部门或下属职能并成
 * 一摊，正式成立或撤销六大区的区域事业部，把某个部
 * 门或下属职能改挂到另一个中心汇报。每办一件都真扣
 * 钱，十四天内只办一件，刚动完的架构要磨合三十天，
 * 这段日子各中心办事先慢一截，磨合过了，专事专办、
 * 并摊少扯皮、事业部直报的好处才显出来；没店的大区
 * 先挂牌成立事业部，人手空转，反而拖一点。拒绝一律
 * 零副作用：名字不合规、重名、编制不对、钱不够、冷
 * 却没到、大额那道门没过，一分不动、不落键。
 * 后果只经部门办事速度一处出口 orgDynSpeedFactor(中
 * 心)：它先读既有那一截（组织管理页合并后的 orgPage-
 * SpeedFactor，里面已含盘点、编制、区域与高管那几截；
 * 不在场依次退读编制、区域、高管那一截；都不在场为
 * 一），再乘组织调整这一截，合并压在正负百分之五之
 * 内，与前面几步同一合并口径。集成若保留原调用，改
 * 加 orgDynSpeedClaim(中心) 这一笔差额认领也行——两
 * 条路只走一条，不要既换出口又加差额，免得同一截快
 * 两遍。没动过架构这一截恒为零，开局恒为一。钱只经
 * GAME.mut.money.spend 真扣（进人力账），过大额聚合
 * 门。状态挂 GAME.state.cross.orgdyn339（随全量克隆
 * 进存档，格式仍为 1），懒种子：第一次真办成一件才
 * 建，看卡、读快照只看不落键；台账记年月日并经
 * feedAdd 挂进公司动态。文案只写游戏世界里的事（谁
 * 挂在谁名下、哪片大区挂了牌、花多少钱管到哪天），
 * 日期一律年月日；状态带字带形（●已成立、○未成立、
 * ▲磨合中、■空转），不只靠颜色；按钮不小于四十四
 * 像素。
 * 集成（集成组）接线点：
 *   - 本文件排在 org-page-ops.js 之后拼入（读它那一截
 *     时全守卫，先后不致命，但按此序最稳）。
 *   - 办事耗时只改一处口径：talent.js 里两处
 *     orgPageSpeedFactor(d.id) 调用换成
 *     orgDynSpeedFactor(d.id)（它内部已含盘点、编制、
 *     区域与高管那几截，不要再乘一遍、不要再叠一层封
 *     顶）；或保留原调用、另加 orgDynSpeedClaim(d.id)
 *     差额，二选一，不要两条路都走。
 *   - 总部总览挂 orgDynMount(el) 一行（新建、合并、事
 *     业部与汇报关系的按钮事件在挂载里绑好；想让这张
 *     卡排在组织几张卡之后，就排在 orgPageMount 之后
 *     调用）；或自摆 orgDynCardHTML() 后调
 *     orgDynBind(box, 重画函数)。
 *   - 日界调 orgDynTick(day) 一行（磨合到期提醒，不调
 *     也不丢账，打开卡片会懒结算）；读档后调
 *     orgDynRestore(存档里的 cross.orgdyn339，旧档传
 *     undefined) 清洗残留、防串档；save.js 读档段照
 *     orgpage338 那行同法加一行 orgdyn339。
 * 入口：orgDynView() 一屏读数、orgDynCreateDept(opts)
 * 新设部门、orgDynMergeUnits(opts) 合并两摊、
 * orgDynRegionBu(opts) 成立或撤销区域事业部、
 * orgDynReportTo(opts) 调整汇报关系、orgDynDelta()
 * 调整这一截、orgDynSpeedFactor(中心) 办事快慢单一出
 * 口、orgDynSpeedClaim(中心) 差额认领。 */
var ORG_DYN_PARAMS = {
  createBaseCost: 20000,     /* 新设部门设立费：挂牌、工位、交接 */
  createPerHeadCost: 2000,   /* 每名编制人数另算的设立费 */
  mergeCost: 12000,          /* 两摊并一摊：职责交接、账目并拢 */
  regionBuCost: 30000,       /* 正式成立区域事业部：挂牌、班子、办公 */
  regionBuUndoCost: 10000,   /* 撤销事业部：班子解散、事务交回 */
  reportCost: 6000,          /* 改汇报关系：交接与职责重新对齐 */
  cooldownDays: 14,          /* 架构十四天内只动一件 */
  settleDays: 30,            /* 动完磨合三十天，办事先慢一截 */
  settleDrag: 0.004,         /* 磨合这一截：约慢百分之零点四 */
  deptGain: 0.0015,          /* 一个自建部门专事专办的好处 */
  mergeGain: 0.002,          /* 并掉一摊、少一处扯皮的好处 */
  regionGain: 0.0015,        /* 有店大区成立事业部、直报的好处 */
  regionIdleDrag: 0.001,     /* 没店大区先挂牌、班子空转的拖累 */
  reportGain: 0.0005,        /* 一处汇报关系理顺的好处 */
  reportGainCap: 0.002,
  deltaFloor: -0.01,         /* 调整这一截自身压在正负百分之一内 */
  deltaCap: 0.01,
  combinedFloor: 0.95,       /* 与盘点编制区域高管合并后压在正负百分之五内 */
  combinedCap: 1.05,
  maxDepts: 8,               /* 自建部门至多八个，再多总部就散了 */
  minHeadcount: 1,
  maxHeadcount: 30,          /* 新设部门编制一至三十人 */
  logCap: 40,
};
/* 十二个单元（与中心归位同一份名单，读不到原账时照此摆）。 */
var _od339CentersFallback = [
  { id: 'president', name: '总裁办公室' }, { id: 'fin', name: '财务管理中心' },
  { id: 'hr', name: '人力资源中心' }, { id: 'ops', name: '运营管理中心' },
  { id: 'scm', name: '供应链管理中心' }, { id: 'mkt', name: '市场营销中心' },
  { id: 'rnd', name: '产品研发中心' }, { id: 'it', name: '信息技术中心' },
  { id: 'invest', name: '投资发展中心' }, { id: 'law', name: '法务与风控中心' },
  { id: 'aud', name: '审计监察中心' }, { id: 'adm', name: '行政管理中心' },
];
/* 现有下属职能：配送归供应链、客服归营销、质量安全归法务。 */
var _od339Subs = [
  { id: 'sub-dlv', name: '配送管理', centerId: 'scm' },
  { id: 'sub-cs', name: '客户服务', centerId: 'mkt' },
  { id: 'sub-qa', name: '质量安全', centerId: 'law' },
];
var _od339Regions = [
  { id: 'south', name: '华南' }, { id: 'east', name: '华东' },
  { id: 'north', name: '华北' }, { id: 'central', name: '华中' },
  { id: 'southwest', name: '西南' }, { id: 'northwest', name: '西北' },
];
var _od339Msg = '';

function _od339Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _od339Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _od339Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _od339Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _od339Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _od339Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _od339Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _od339Centers() {
  try {
    if (typeof ORG_ALIGN_CENTERS !== 'undefined' && Array.isArray(ORG_ALIGN_CENTERS) &&
        ORG_ALIGN_CENTERS.length) {
      return ORG_ALIGN_CENTERS.filter(function (c) { return c && c.id && c.name; })
        .map(function (c) { return { id: String(c.id), name: String(c.name).slice(0, 20) }; });
    }
  } catch (e) {}
  return _od339CentersFallback.slice();
}
function _od339Center(id) {
  var cs = _od339Centers();
  for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i];
  return null;
}
function _od339RegionDef(id) {
  for (var i = 0; i < _od339Regions.length; i++) if (_od339Regions[i].id === id) return _od339Regions[i];
  return null;
}
/* 大区眼下有没有店：只读区域那本账，读不到明说暂缺。 */
function _od339RegionStores() {
  var out = {};
  try {
    if (typeof orgRegionView === 'function') {
      var v = orgRegionView();
      if (v && Array.isArray(v.regions)) {
        v.regions.forEach(function (r) {
          if (r && r.id) out[r.id] = (typeof r.storeCount === 'number' && isFinite(r.storeCount))
            ? Math.max(0, Math.round(r.storeCount)) : null;
        });
      }
    }
  } catch (e) {}
  return out;
}

/* ---------- 状态：挂 cross.orgdyn339，懒种子、坏档清洗 ---------- */
function _od339HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orgdyn339 && typeof GAME.state.cross.orgdyn339 === 'object' && !Array.isArray(GAME.state.cross.orgdyn339)); } catch (e) { return false; }
}
function _od339Blank() {
  return { v: 1, lastActionDay: null, settleUntilDay: null, settleNotified: 0,
    nextSeq: 1, depts: [], mergedAway: {}, regions: {}, reports: {},
    stats: { actions: 0, spentTotal: 0 }, log: [] };
}
function _od339CleanName(v) {
  if (typeof v !== 'string') return '';
  return v.replace(/[<>&"'`\\]/g, '').trim().slice(0, 12);
}
function _od339UnitIdOk(id) {
  return typeof id === 'string' &&
    (/^dept-\d{1,6}$/.test(id) || _od339Subs.some(function (s) { return s.id === id; }));
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进
 * 来；部门至多八个、名字去尖角去重、编制收回界内，事
 * 业部只认六大区，汇报与合并只认自家单位编号，磨合不
 * 许拖到天荒地老，台账与统计截断封顶。 */
function _od339Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _od339Day();
  var out = _od339Blank();
  out.lastActionDay = (st.lastActionDay == null || !isFinite(+st.lastActionDay)) ? null
    : Math.min(today, Math.round(_od339Num(st.lastActionDay, 0, 100000, 0)));
  out.settleUntilDay = (st.settleUntilDay == null || !isFinite(+st.settleUntilDay)) ? null
    : Math.round(_od339Num(st.settleUntilDay, 0,
        today + ORG_DYN_PARAMS.settleDays - 1, 0));
  out.settleNotified = st.settleNotified ? 1 : 0;
  out.nextSeq = Math.round(_od339Num(st.nextSeq, 1, 100000, 1));
  var seenNames = {}, seenIds = {};
  /* 先清洗再数上限：无效部门排在前面不挤掉真部门 */
  out.depts = (Array.isArray(st.depts) ? st.depts : [])
    .filter(function (d) { return d && typeof d === 'object' && !Array.isArray(d); })
    .map(function (d) {
      var name = _od339CleanName(d.name);
      var id = (typeof d.id === 'string' && /^dept-\d{1,6}$/.test(d.id)) ? d.id : '';
      if (!name || name.length < 2 || !id || seenNames[name] || seenIds[id]) return null;
      if (!_od339Center(d.centerId)) return null;
      seenNames[name] = 1; seenIds[id] = 1;
      return {
        id: id, name: name, centerId: d.centerId,
        headcount: Math.round(_od339Num(d.headcount, 1, 60, 1)),
        createdDay: Math.min(today, Math.round(_od339Num(d.createdDay, 0, 100000, 0))),
        mergedFrom: (Array.isArray(d.mergedFrom) ? d.mergedFrom : []).slice(0, 12)
          .map(_od339CleanName).filter(function (x) { return x; }),
      };
    })
    .filter(function (d) { return !!d; })
    .slice(0, ORG_DYN_PARAMS.maxDepts);
  /* 序号抬到已有部门号之上：坏档 nextSeq 归零时新部门不撞号被去重吞掉 */
  out.depts.forEach(function (d) {
    var n = Math.round(+d.id.slice(5)) || 0;
    if (n >= out.nextSeq) out.nextSeq = n + 1;
  });
  var mergedAway = (st.mergedAway && typeof st.mergedAway === 'object' && !Array.isArray(st.mergedAway))
    ? st.mergedAway : {};
  /* 并入的目标得是眼下真有的摊子，被并的不能还摆在部门名单里，
   * 两摊互并成环的都不认——假合并目标不撤摊、不白给并摊好处 */
  var liveIds = {};
  _od339Subs.forEach(function (s) { liveIds[s.id] = 1; });
  out.depts.forEach(function (d) { liveIds[d.id] = 1; });
  var deptIds = {};
  out.depts.forEach(function (d) { deptIds[d.id] = 1; });
  /* 沿合并链跟到最后：最后落到真有的摊子才算数（先并进自建
   * 部门、那部门后来又并走的链照样认），成环或落空的丢掉 */
  var resolvesLive = function (start) {
    var seen = {}, cur = start;
    while (cur && !liveIds[cur]) {
      if (seen[cur] || !_od339UnitIdOk(cur)) return false;
      seen[cur] = 1;
      cur = mergedAway[cur];
    }
    return !!cur;
  };
  var _od339MergedKept = 0;
  Object.keys(mergedAway).forEach(function (k) {
    if (_od339MergedKept >= 400) return;
    var into = mergedAway[k];
    if (_od339UnitIdOk(k) && k !== into && !deptIds[k] && resolvesLive(into)) {
      out.mergedAway[k] = into;
      _od339MergedKept++;
    }
  });
  var regions = (st.regions && typeof st.regions === 'object' && !Array.isArray(st.regions))
    ? st.regions : {};
  _od339Regions.forEach(function (r) {
    var rec = regions[r.id];
    if (rec && typeof rec === 'object' && !Array.isArray(rec) && rec.established) {
      out.regions[r.id] = { established: 1,
        day: Math.min(today, Math.round(_od339Num(rec.day, 0, 100000, 0))) };
    }
  });
  var reports = (st.reports && typeof st.reports === 'object' && !Array.isArray(st.reports))
    ? st.reports : {};
  Object.keys(reports).slice(0, 40).forEach(function (k) {
    if (_od339UnitIdOk(k) && _od339Center(reports[k])) out.reports[k] = reports[k];
  });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    actions: Math.round(_od339Num(stats.actions, 0, 100000, 0)),
    spentTotal: Math.round(_od339Num(stats.spentTotal, 0, 100000000, 0)),
  };
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, ORG_DYN_PARAMS.logCap)
    .map(function (x) { return { day: Math.round(_od339Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _od339Peek() {
  if (!_od339HasState()) return null;
  try { return _od339Clean(JSON.parse(JSON.stringify(GAME.state.cross.orgdyn339))); } catch (e) { return null; }
}
function _od339Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_od339HasState()) GAME.state.cross.orgdyn339 = _od339Blank();
  var cleaned = _od339Clean(GAME.state.cross.orgdyn339);
  GAME.state.cross.orgdyn339 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 orgdyn339，旧档传
 * undefined 删掉残留，上一局卡上的话不带进这一局。 */
function orgDynRestore(saved) {
  if (arguments.length === 0) return _od339Peek();
  _od339Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _od339Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.orgdyn339 = cleaned;
  else delete GAME.state.cross.orgdyn339;
  return _od339Peek();
}
function _od339Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORG_DYN_PARAMS.logCap) st.log.length = ORG_DYN_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', '创始人', text, '组织'); } catch (e) {}
}
function _od339Spend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'orgdyn339', id: 'hq' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _od339Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _od339Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _od339GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _od339GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* 眼下还在的单位：自建部门加没被并掉的下属职能，各自
 * 挂在哪个中心汇报（改过汇报的按改后的算）。 */
function _od339Units(st) {
  var units = [];
  _od339Subs.forEach(function (s) {
    if (st && st.mergedAway[s.id]) return;
    var centerId = (st && st.reports[s.id]) || s.centerId;
    units.push({ id: s.id, name: s.name, kind: 'sub', headcount: null,
      centerId: centerId, defaultCenterId: s.centerId,
      centerName: (_od339Center(centerId) || {}).name || centerId,
      moved: centerId !== s.centerId, mergedFrom: [] });
  });
  (st ? st.depts : []).forEach(function (d) {
    if (st.mergedAway[d.id]) return;
    var centerId = st.reports[d.id] || d.centerId;
    units.push({ id: d.id, name: d.name, kind: 'dept', headcount: d.headcount,
      centerId: centerId, defaultCenterId: d.centerId,
      centerName: (_od339Center(centerId) || {}).name || centerId,
      moved: centerId !== d.centerId, mergedFrom: d.mergedFrom.slice(),
      createdDay: d.createdDay });
  });
  return units;
}
function _od339MergeCount(st) {
  if (!st) return 0;
  var n = Object.keys(st.mergedAway).length;
  st.depts.forEach(function (d) { n += d.mergedFrom.length; });
  /* 下属职能并进自建部门时两处都记了名（撤摊记一处、
   * 存续部门记一处），数的时候只算一摊。 */
  Object.keys(st.mergedAway).forEach(function (fromId) {
    var into = st.depts.filter(function (d) { return d.id === st.mergedAway[fromId]; })[0];
    var sub = _od339Subs.filter(function (s) { return s.id === fromId; })[0];
    if (into && sub && into.mergedFrom.indexOf(sub.name) >= 0) n--;
  });
  return Math.max(0, n);
}

/* ---------- 一屏读数（不落键） ---------- */
function orgDynView() {
  var today = _od339Day();
  var st = _od339Peek();
  var units = _od339Units(st);
  var stores = _od339RegionStores();
  var regions = _od339Regions.map(function (r) {
    var rec = st && st.regions[r.id] ? st.regions[r.id] : null;
    var storeCount = (r.id in stores) ? stores[r.id] : null;
    return { id: r.id, name: r.name, established: !!rec,
      establishedTxt: rec ? _od339Date(rec.day) : null,
      storeCount: storeCount,
      idle: !!(rec && storeCount === 0),
      note: rec
        ? (storeCount === 0
          ? '■ 已成立事业部，可这片还没店，班子先空转着。'
          : '● 已成立事业部，区域的事直报总裁办公室。')
        : (storeCount == null
          ? '○ 还没成立事业部，这片门店分布暂缺。'
          : storeCount > 0
            ? '○ 还没成立事业部，眼下由运营管理中心直带，' + storeCount + ' 家店。'
            : '○ 还没成立事业部，这片还没有店。') };
  });
  var settling = !!(st && st.settleUntilDay != null && today <= st.settleUntilDay);
  var nextDay = (st && st.lastActionDay != null &&
    today - st.lastActionDay < ORG_DYN_PARAMS.cooldownDays)
    ? st.lastActionDay + ORG_DYN_PARAMS.cooldownDays : null;
  return {
    today: today, dateTxt: _od339Date(today), engaged: !!st,
    centers: _od339Centers(), units: units,
    depts: units.filter(function (u) { return u.kind === 'dept'; }),
    subs: units.filter(function (u) { return u.kind === 'sub'; }),
    merges: _od339MergeCount(st),
    regions: regions,
    establishedRegions: regions.filter(function (r) { return r.established; }).length,
    movedReports: units.filter(function (u) { return u.moved; }).length,
    delta: orgDynDelta(),
    settling: { active: settling,
      untilTxt: settling ? _od339Date(st.settleUntilDay) : null,
      daysLeft: settling ? st.settleUntilDay - today : 0 },
    canAct: nextDay == null,
    nextTxt: nextDay != null ? _od339Date(nextDay) : '',
    costs: { createBase: ORG_DYN_PARAMS.createBaseCost,
      createPerHead: ORG_DYN_PARAMS.createPerHeadCost,
      merge: ORG_DYN_PARAMS.mergeCost,
      regionBu: ORG_DYN_PARAMS.regionBuCost,
      regionBuUndo: ORG_DYN_PARAMS.regionBuUndoCost,
      report: ORG_DYN_PARAMS.reportCost },
    maxDepts: ORG_DYN_PARAMS.maxDepts,
    stats: st ? st.stats : { actions: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function orgDynKpis() {
  var v = orgDynView();
  return [
    ['自建部门', v.depts.length + ' 个',
      v.depts.length ? v.depts.map(function (d) { return d.name; }).join('、')
        : '还没新设，专事专办的摊子可以自己搭'],
    ['区域事业部', v.establishedRegions + ' / 6 个大区已成立',
      v.regions.some(function (r) { return r.idle; })
        ? '有事业部还没店，班子空转' : '有店的大区挂牌后直报总裁办公室'],
    ['并摊与汇报', '并掉 ' + v.merges + ' 摊 · 改挂 ' + v.movedReports + ' 处',
      '并摊少扯皮，汇报理顺了事有人接'],
    ['组织调整', v.settling.active ? '▲ 磨合到' + v.settling.untilTxt
      : v.nextTxt ? v.nextTxt + '之后可再办' : '随时可办',
      '新设、合并、成立事业部、改汇报，老板亲自定'],
  ];
}

/* ---------- 因果单一出口：部门办事速度 ---------- */
/* 调整这一截（只供摆数）：自建部门、并摊、有店大区的
 * 事业部与理顺的汇报各添一点，没店先挂牌的事业部拖
 * 一点，刚动完三十天磨合先慢一截；没动过恒为零。集
 * 成处不要拿它再乘一遍，用下面的 orgDynSpeedFactor
 * 或差额认领。 */
function orgDynDelta() {
  var st = _od339Peek();
  if (!st) return 0;
  var today = _od339Day();
  var stores = _od339RegionStores();
  var d = 0;
  d += Math.min(st.depts.filter(function (x) { return !st.mergedAway[x.id]; }).length,
    ORG_DYN_PARAMS.maxDepts) * ORG_DYN_PARAMS.deptGain;
  d += Math.min(_od339MergeCount(st), 12) * ORG_DYN_PARAMS.mergeGain;
  _od339Regions.forEach(function (r) {
    if (!st.regions[r.id]) return;
    /* 这片有没有店读不到时不摆好处也不拖累，明说暂缺的那截不进账 */
    if (stores[r.id] === 0) d -= ORG_DYN_PARAMS.regionIdleDrag;
    else if (stores[r.id] > 0) d += ORG_DYN_PARAMS.regionGain;
  });
  var moved = _od339Units(st).filter(function (u) { return u.moved; }).length;
  d += Math.min(moved * ORG_DYN_PARAMS.reportGain, ORG_DYN_PARAMS.reportGainCap);
  if (st.settleUntilDay != null && today <= st.settleUntilDay) {
    d -= ORG_DYN_PARAMS.settleDrag;
  }
  d = Math.max(ORG_DYN_PARAMS.deltaFloor, Math.min(ORG_DYN_PARAMS.deltaCap, d));
  return Math.round(d * 10000) / 10000;
}
/* 既有那几截：组织管理页合并后的办事快慢（已含盘点、
 * 编制、区域与高管），在场才读；不在场依次退读编制、
 * 区域、高管；都不在场为一。 */
function _od339BaseFactor(deptId) {
  var fns = [
    typeof orgPageSpeedFactor === 'function' ? orgPageSpeedFactor : null,
    typeof orgStaffSpeedFactor === 'function' ? orgStaffSpeedFactor : null,
    typeof orgRegionCombinedSpeedFactor === 'function' ? orgRegionCombinedSpeedFactor : null,
    typeof orgExecSpeedFactor === 'function' ? orgExecSpeedFactor : null,
  ];
  for (var i = 0; i < fns.length; i++) {
    if (!fns[i]) continue;
    try {
      var f = +fns[i](deptId);
      if (isFinite(f) && f > 0) return f;
    } catch (e) {}
  }
  return 1;
}
/* 办事快慢单一出口：既有那几截乘调整这一截，合并压在
 * 正负百分之五内。架构的事利索所有中心，不分部门；没
 * 动过时恒等于既有那几截，开局恒为一。 */
function orgDynSpeedFactor(deptId) {
  var base = _od339BaseFactor(deptId);
  var combined = base * (1 + orgDynDelta());
  combined = Math.max(ORG_DYN_PARAMS.combinedFloor,
    Math.min(ORG_DYN_PARAMS.combinedCap, combined));
  return Math.round(combined * 10000) / 10000;
}
/* 差额认领：集成若保留原调用，只加这一笔差额即得合并
 * 后的快慢。换出口与加差额二选一，不要两条路都走。 */
function orgDynSpeedClaim(deptId) {
  var base = _od339BaseFactor(deptId);
  return Math.round((orgDynSpeedFactor(deptId) - base) * 10000) / 10000;
}

/* ---------- 老板亲手：四件调整 ---------- */
/* 共用一道关：冷却、现金、大额门都过了才真扣钱，花成
 * 之后才记账。校验在调用方先做完，拒绝零副作用。 */
function _od339Precheck(what) {
  var today = _od339Day();
  var st = _od339Peek();
  if (st && st.lastActionDay != null &&
      today - st.lastActionDay < ORG_DYN_PARAMS.cooldownDays) {
    return { ok: false, reason: 'cooldown',
      msg: '架构' + _od339Date(st.lastActionDay) + '刚动过，' +
        _od339Date(st.lastActionDay + ORG_DYN_PARAMS.cooldownDays) +
        '之后再办下一件——' + what + '先放一放，刚调整的摊子先跑一阵子看看，钱一分没动。' };
  }
  return { ok: true, today: today, st: st };
}
function _od339Commit(pre, cost, what, why, opts, apply) {
  var cash = _od339Cash();
  if (cash != null && cash < cost) {
    return { ok: false, reason: 'cash', cost: cost, cash: cash,
      msg: '账上现金只有 ' + _od339Money(cash) + '，' + what + '要 ' + _od339Money(cost) +
        '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _od339Gate(cost, opts, what);
  if (blocked) return blocked;
  if (!_od339Spend(cost, why)) {
    _od339GateRollback(opts);
    return { ok: false, reason: 'cash', cost: cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _od339GateCommit(opts);
  var state = _od339Ensure();
  var extra = apply(state) || {};
  state.lastActionDay = pre.today;
  state.settleUntilDay = pre.today + ORG_DYN_PARAMS.settleDays - 1;
  state.settleNotified = 0;
  state.stats.actions++;
  state.stats.spentTotal += cost;
  var text = extra.text;
  _od339Log(state, pre.today, text);
  _od339Msg = '✔ ' + text;
  var out = { ok: true, cost: cost, msg: _od339Msg,
    settleUntilTxt: _od339Date(state.settleUntilDay),
    delta: orgDynDelta(), factor: orgDynSpeedFactor('ops') };
  Object.keys(extra).forEach(function (k) { if (k !== 'text') out[k] = extra[k]; });
  return out;
}
function _od339SettleTxt(today) {
  return '新摊子磨合到' + _od339Date(today + ORG_DYN_PARAMS.settleDays - 1) +
    '，这段日子各中心办事先慢一截，磨合过了才利索。';
}

/* 新设部门：选挂靠中心、起名、定编制，真扣设立费。 */
function orgDynCreateDept(opts) {
  opts = _od339Opts(opts);
  var what = '新设部门';
  var pre = _od339Precheck(what);
  if (!pre.ok) return pre;
  var center = _od339Center(opts.centerId);
  if (!center) {
    return { ok: false, reason: 'none',
      msg: '挂靠的中心没选对，新部门得挂在总裁办公室或某个中心名下，钱一分没动。' };
  }
  var rawName = typeof opts.name === 'string' ? opts.name.trim() : '';
  var name = _od339CleanName(rawName);
  if (!name || name !== rawName || name.length < 2 || name.length > 12) {
    return { ok: false, reason: 'name',
      msg: '部门名字要二到十二个字，只用汉字、字母、数字与间隔号，别带尖角引号，钱一分没动。' };
  }
  var taken = _od339Centers().map(function (c) { return c.name; })
    .concat(_od339Units(pre.st).map(function (u) { return u.name; }));
  if (taken.indexOf(name) >= 0) {
    return { ok: false, reason: 'name',
      msg: '「' + name + '」已经有了，换个名字再设，免得两摊事喊混了，钱一分没动。' };
  }
  var headcount = +opts.headcount;
  if (!isFinite(headcount) || Math.floor(headcount) !== headcount ||
      headcount < ORG_DYN_PARAMS.minHeadcount || headcount > ORG_DYN_PARAMS.maxHeadcount) {
    return { ok: false, reason: 'headcount',
      msg: '编制人数要在一到三十人之间定个数，钱一分没动。' };
  }
  if (pre.st && pre.st.depts.length >= ORG_DYN_PARAMS.maxDepts) {
    return { ok: false, reason: 'cap',
      msg: '自建部门已经有 ' + ORG_DYN_PARAMS.maxDepts +
        ' 个了，再设总部就散了；先把相近的两摊并一并，钱一分没动。' };
  }
  var cost = ORG_DYN_PARAMS.createBaseCost + headcount * ORG_DYN_PARAMS.createPerHeadCost;
  return _od339Commit(pre, cost, what,
    '新设部门「' + name + '」挂' + center.name + '：设立费与编制安置', opts,
    function (state) {
      var id = 'dept-' + state.nextSeq;
      state.nextSeq++;
      state.depts.push({ id: id, name: name, centerId: center.id,
        headcount: headcount, createdDay: pre.today, mergedFrom: [] });
      return { deptId: id, name: name, centerId: center.id, headcount: headcount,
        text: '老板' + _od339Date(pre.today) + '在' + center.name + '名下新设「' + name +
          '」，编制 ' + headcount + ' 人，花了 ' + _od339Money(cost) +
          '。这摊事从今往后专人专办，向' + center.name + '汇报。' +
          _od339SettleTxt(pre.today) };
    });
}

/* 合并两摊：自建部门或下属职能两两可并，存续的那摊
 * 留名，被并的摊子撤掉，编制并到存续摊上。 */
function orgDynMergeUnits(opts) {
  opts = _od339Opts(opts);
  var what = '合并部门';
  var pre = _od339Precheck(what);
  if (!pre.ok) return pre;
  var units = _od339Units(pre.st);
  var from = units.filter(function (u) { return u.id === opts.fromId; })[0];
  var into = units.filter(function (u) { return u.id === opts.intoId; })[0];
  if (!from || !into || from.id === into.id) {
    return { ok: false, reason: 'none',
      msg: '要并的两摊没选对：从自建部门与下属职能里挑两摊不一样的，钱一分没动。' };
  }
  var cost = ORG_DYN_PARAMS.mergeCost;
  return _od339Commit(pre, cost, what,
    '合并「' + from.name + '」进「' + into.name + '」：职责交接与账目并拢', opts,
    function (state) {
      var intoDept = state.depts.filter(function (d) { return d.id === into.id; })[0];
      if (intoDept) {
        intoDept.mergedFrom.push(from.name);
        if (from.headcount) {
          intoDept.headcount = Math.min(60, intoDept.headcount + from.headcount);
        }
      } else {
        state.mergedAway[from.id] = into.id;
      }
      if (from.kind === 'dept') {
        state.depts = state.depts.filter(function (d) { return d.id !== from.id; });
      } else if (intoDept) {
        state.mergedAway[from.id] = into.id;
      }
      delete state.reports[from.id];
      return { fromId: from.id, intoId: into.id,
        text: '老板' + _od339Date(pre.today) + '把「' + from.name + '」并进「' +
          into.name + '」，花了 ' + _od339Money(cost) + '。两摊事合成一摊管，' +
          '往后向' + into.centerName + '汇报，少一处来回扯皮。' +
          _od339SettleTxt(pre.today) };
    });
}

/* 成立或撤销区域事业部：六大区逐个挂牌或撤牌。 */
function orgDynRegionBu(opts) {
  opts = _od339Opts(opts);
  var def = _od339RegionDef(opts.regionId);
  var establish = opts.action !== 'dissolve';
  var what = def ? (establish ? '成立' + def.name + '事业部' : '撤销' + def.name + '事业部')
    : '调整区域事业部';
  var pre = _od339Precheck(what);
  if (!pre.ok) return pre;
  if (!def) {
    return { ok: false, reason: 'none',
      msg: '大区没选对，华南、华东、华北、华中、西南、西北六大区里挑一个，钱一分没动。' };
  }
  var has = !!(pre.st && pre.st.regions[def.id]);
  if (establish && has) {
    return { ok: false, reason: 'state',
      msg: def.name + '事业部已经成立了，牌子还挂着，不用再挂一遍，钱一分没动。' };
  }
  if (!establish && !has) {
    return { ok: false, reason: 'state',
      msg: def.name + '事业部还没成立，没牌子可撤，钱一分没动。' };
  }
  var storeCount = _od339RegionStores()[def.id];
  var cost = establish ? ORG_DYN_PARAMS.regionBuCost : ORG_DYN_PARAMS.regionBuUndoCost;
  return _od339Commit(pre, cost, what,
    what + '：班子与事务交接', opts,
    function (state) {
      if (establish) state.regions[def.id] = { established: 1, day: pre.today };
      else delete state.regions[def.id];
      return { regionId: def.id, established: establish,
        text: establish
          ? '老板' + _od339Date(pre.today) + '正式成立' + def.name + '事业部，花了 ' +
            _od339Money(cost) + '。' +
            (storeCount === 0
              ? '这片还没店，班子先搭起来空转着，等店开过去再派上用场。'
              : storeCount > 0
                ? '这片 ' + storeCount + ' 家店的事从今往后由事业部直报总裁办公室，不再绕运营管理中心一圈。'
                : '这片的事从今往后由事业部直报总裁办公室。') +
            _od339SettleTxt(pre.today)
          : '老板' + _od339Date(pre.today) + '撤销' + def.name + '事业部，花了 ' +
            _od339Money(cost) + '。这片的事交回运营管理中心直带，班子解散、人手另行安置。' +
            _od339SettleTxt(pre.today) };
    });
}

/* 调整汇报关系：把一摊改挂到另一个中心名下汇报。 */
function orgDynReportTo(opts) {
  opts = _od339Opts(opts);
  var what = '调整汇报关系';
  var pre = _od339Precheck(what);
  if (!pre.ok) return pre;
  var unit = _od339Units(pre.st).filter(function (u) { return u.id === opts.unitId; })[0];
  var center = _od339Center(opts.centerId);
  if (!unit || !center) {
    return { ok: false, reason: 'none',
      msg: '要改挂的那摊或新中心没选对，从自建部门与下属职能里挑一摊、再挑一个中心，钱一分没动。' };
  }
  if (unit.centerId === center.id) {
    return { ok: false, reason: 'state',
      msg: '「' + unit.name + '」眼下就向' + center.name + '汇报，不用改，钱一分没动。' };
  }
  var cost = ORG_DYN_PARAMS.reportCost;
  return _od339Commit(pre, cost, what,
    '「' + unit.name + '」改挂' + center.name + '汇报：交接与职责对齐', opts,
    function (state) {
      if (center.id === unit.defaultCenterId) delete state.reports[unit.id];
      else state.reports[unit.id] = center.id;
      return { unitId: unit.id, centerId: center.id,
        text: '老板' + _od339Date(pre.today) + '把「' + unit.name + '」从' +
          unit.centerName + '改挂到' + center.name + '名下汇报，花了 ' +
          _od339Money(cost) + '。往后这摊事' + center.name + '说了算，' +
          '原中心不再插手。' + _od339SettleTxt(pre.today) };
    });
}
/* 日界/懒结算：磨合到期提醒一次，重复调不重复记；没
 * 动过架构直接返回不落键。 */
function orgDynTick(day) {
  var out = { ended: 0 };
  if (!_od339HasState()) return out;
  var today = (day == null) ? _od339Day()
    : Math.min(_od339Day(), Math.round(_od339Num(day, 0, 100000, _od339Day())));
  var st = _od339Ensure();
  if (!st) return out;
  if (st.settleUntilDay != null && today > st.settleUntilDay && !st.settleNotified) {
    st.settleNotified = 1;
    out.ended++;
    _od339Log(st, st.settleUntilDay + 1, '组织调整的磨合期过了，管到' +
      _od339Date(st.settleUntilDay) + '为止，各中心办事回到调整后的样子；' +
      (st.lastActionDay != null &&
        today - st.lastActionDay < ORG_DYN_PARAMS.cooldownDays
        ? _od339Date(st.lastActionDay + ORG_DYN_PARAMS.cooldownDays) +
          '之后老板可以再动下一件。'
        : '老板随时可以再动下一件。'));
  }
  return out;
}

/* ---------- 界面：总部总览一张卡，老板亲手动架构 ---------- */
function _od339Line(text) {
  return '<div style="font-size:11.5px;font-weight:700;line-height:1.8">' +
    _od339Esc(text) + '</div>';
}
function _od339MutLine(text) {
  return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">' +
    _od339Esc(text) + '</div>';
}
function orgDynCardHTML() {
  orgDynTick();
  var v = orgDynView();
  var msg = _od339Msg;
  _od339Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var fieldStyle = 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);background:transparent;color:inherit;font-weight:700';
  var dis = v.canAct ? '' : ' disabled';
  var centerOpts = v.centers.map(function (c) {
    return '<option value="' + _od339Esc(c.id) + '">' + _od339Esc(c.name) + '</option>';
  }).join('');
  var unitOpts = v.units.map(function (u) {
    return '<option value="' + _od339Esc(u.id) + '">' + _od339Esc(u.name) +
      '（挂' + _od339Esc(u.centerName) + '）</option>';
  }).join('');
  var unitRows = v.units.map(function (u) {
    return _od339Line('● ' + u.name +
      (u.kind === 'dept' ? '（自建部门，编制 ' + u.headcount + ' 人）' : '（下属职能）') +
      '，向' + u.centerName + '汇报' +
      (u.mergedFrom.length ? '，已并入' + u.mergedFrom.join('、') : '') + '。');
  }).join('');
  var regionRows = v.regions.map(function (r) {
    var btn = r.established
      ? '<button class="actBtn" data-orgdyn-region="' + r.id +
        '" data-orgdyn-action="dissolve" style="' + btnStyle + '"' + dis +
        '>撤销' + r.name + '事业部 · 花 ' + _od339Money(v.costs.regionBuUndo) + '</button>'
      : '<button class="actBtn" data-orgdyn-region="' + r.id +
        '" data-orgdyn-action="establish" style="' + btnStyle + '"' + dis +
        '>成立' + r.name + '事业部 · 花 ' + _od339Money(v.costs.regionBu) + '</button>';
    return _od339Line(r.name + '：' + r.note +
      (r.establishedTxt ? '（' + r.establishedTxt + '成立）' : '')) +
      '<div>' + btn + '</div>';
  }).join('');
  var pct = Math.round(Math.abs(v.delta) * 10000) / 100;
  var deltaLine = v.delta > 0
    ? '● 眼下架构理顺了，各中心办事约快 ' + pct + '%。'
    : v.delta < 0
      ? (v.settling.active
        ? '▲ 眼下还在磨合，各中心办事约慢 ' + pct + '%，磨合到' + v.settling.untilTxt + '。'
        : '■ 眼下架构有点拖后腿，各中心办事约慢 ' + pct + '%。')
      : '各中心办事如常，架构还没动过，或者好处与磨合正好抵平。';
  var logRows = v.log.map(function (x) {
    return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
      _od339Esc(_od339Date(x.day)) + ' ' + _od339Esc(x.text) + '</div>';
  }).join('');
  var boxStyle = 'border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)';
  return '<div class="miniCard glass" id="orgDynCard" style="margin-bottom:12px"><h4>组织调整</h4>' +
    '<div class="cpNote" style="margin:6px 0">行无疆的架构老板说了算：新设部门、并掉相近的摊子、' +
    '给大区挂事业部的牌子、把一摊事改挂到别的中心汇报，都在这张卡上办。' +
    '每办一件真花钱，十四天内只办一件，刚动完要磨合一阵子，磨合过了办事才利索。</div>' +
    (msg ? '<div role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">' + _od339Esc(msg) + '</div>' : '') +
    _od339MutLine('眼下是' + v.dateTxt + '。') +
    _od339Line(deltaLine) +
    (v.canAct ? '' : _od339Line('▲ 架构刚动过，' + v.nextTxt + '之后再办下一件。')) +
    '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">眼下的摊子</div>' +
    unitRows +
    _od339MutLine('自建部门 ' + v.depts.length + ' / ' + v.maxDepts + ' 个，已并掉 ' +
      v.merges + ' 摊，改挂汇报 ' + v.movedReports + ' 处。') + '</div>' +
    '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">新设部门</div>' +
    _od339MutLine('起名、选挂靠的中心、定编制人数。设立费 ' + _od339Money(v.costs.createBase) +
      '，每名编制另算 ' + _od339Money(v.costs.createPerHead) + '。') +
    '<div><input id="od339Name" type="text" maxlength="12" placeholder="部门名字，如：团餐事业部" style="' +
    fieldStyle + 'min-width:200px" aria-label="新部门名字">' +
    '<select id="od339Center" style="' + fieldStyle + '" aria-label="挂靠中心">' + centerOpts + '</select>' +
    '<select id="od339Heads" style="' + fieldStyle + '" aria-label="编制人数">' +
    [3, 5, 8, 12, 20, 30].map(function (n) {
      return '<option value="' + n + '"' + (n === 5 ? ' selected' : '') + '>编制 ' + n + ' 人</option>';
    }).join('') + '</select></div>' +
    '<div><button class="actBtn" data-orgdyn-create="1" style="' + btnStyle + '"' + dis +
    '>新设部门 · 设立费 ' + _od339Money(v.costs.createBase) + ' 起</button></div></div>' +
    '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">合并两摊</div>' +
    _od339MutLine('把相近的两摊并成一摊管，存续的那摊留名，被并的摊子撤掉。花 ' +
      _od339Money(v.costs.merge) + '。') +
    '<div><select id="od339From" style="' + fieldStyle + '" aria-label="被并的摊子">' + unitOpts + '</select>' +
    '<span style="font-weight:800">并进</span>' +
    '<select id="od339Into" style="' + fieldStyle + '" aria-label="存续的摊子">' + unitOpts + '</select></div>' +
    '<div><button class="actBtn" data-orgdyn-merge="1" style="' + btnStyle + '"' + dis +
    '>合并两摊 · 花 ' + _od339Money(v.costs.merge) + '</button></div></div>' +
    '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">区域事业部</div>' +
    _od339MutLine('有店的大区成立事业部后直报总裁办公室；还没店就先挂牌，班子会空转。') +
    regionRows + '</div>' +
    '<div style="' + boxStyle + '"><div style="font-size:13px;font-weight:800">调整汇报关系</div>' +
    _od339MutLine('把一摊事改挂到另一个中心名下汇报。花 ' + _od339Money(v.costs.report) + '。') +
    '<div><select id="od339Unit" style="' + fieldStyle + '" aria-label="要改挂的摊子">' + unitOpts + '</select>' +
    '<span style="font-weight:800">改挂</span>' +
    '<select id="od339ReportCenter" style="' + fieldStyle + '" aria-label="新汇报中心">' + centerOpts + '</select></div>' +
    '<div><button class="actBtn" data-orgdyn-report="1" style="' + btnStyle + '"' + dis +
    '>调整汇报关系 · 花 ' + _od339Money(v.costs.report) + '</button></div></div>' +
    (logRows ? '<div style="margin-top:9px">' + logRows + '</div>' : '') +
    '</div>';
}
function _od339Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function orgDynBind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var val = function (sel) {
    var el = box.querySelector ? box.querySelector(sel) : null;
    return el ? el.value : '';
  };
  var run = function (fn, opts) {
    var r = fn(opts);
    if (r && r.needFounderConfirm && _od339Confirm(r.msg + '\n确认要办吗？')) {
      opts.founderConfirmed = true;
      r = fn(opts);
    }
    if (r && !r.ok && r.msg) _od339Msg = r.msg;
    if (typeof redraw === 'function') redraw();
  };
  box.querySelectorAll('[data-orgdyn-create]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      run(orgDynCreateDept, { name: val('#od339Name'),
        centerId: val('#od339Center'), headcount: +val('#od339Heads') });
    });
  });
  box.querySelectorAll('[data-orgdyn-merge]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      run(orgDynMergeUnits, { fromId: val('#od339From'), intoId: val('#od339Into') });
    });
  });
  box.querySelectorAll('[data-orgdyn-region]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      run(orgDynRegionBu, { regionId: btn.getAttribute('data-orgdyn-region'),
        action: btn.getAttribute('data-orgdyn-action') });
    });
  });
  box.querySelectorAll('[data-orgdyn-report]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      run(orgDynReportTo, { unitId: val('#od339Unit'),
        centerId: val('#od339ReportCenter') });
    });
  });
}
function orgDynMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="orgDynBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#orgDynBox');
  if (!box) return;
  var draw = function () { box.innerHTML = orgDynCardHTML(); orgDynBind(box, draw); };
  draw();
}
