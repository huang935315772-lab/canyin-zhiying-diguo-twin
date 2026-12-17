/* ================= 委托经营 · 分工管店（sandbox/delegate-ops.js）v3.47 =================
 * 老板不用亲自盯每一家店：门店分三档管——亲自管的
 * 重点店（至多五家，老板天天盯着，招呼与出品都多
 * 一份心）、委托店长（店长本事大这家店就多招呼些
 * 客人，本事弱就少一截，但不至于拖垮）、委托区域
 * 经理与总部团队（默认档，区域经理带督导巡店、总
 * 部各中心在后面撑着，平稳多一小截）。没亲手分过
 * 工的店先按默认档摆着看，经营照旧、来客一分不
 * 变；老板亲手定了档才算数，切换不惩罚：委托档最
 * 差也只是少零点三个百分点，不会把店拖到没法玩。
 * 每店读数只读现账派生：店长是谁读门店现账
 * （store.mgr / store.mgrEmpId），能力与风格去总部
 * 名册（EMP）里对本人，对不上就明说暂缺、不编人、
 * 不编能力；区域经理在岗与否读区域事业部那本账
 * （orgRegionView 按城市归区），那本账不在场就退读
 * 名册里区域经理的人数，再读不到明说暂缺；总部团
 * 队办事快慢读既有办事速度那一截（汇报协作链首，
 * 不在场依次退读）。定档真扣交接费（单店一千五，
 * 一键批量每家八百、单次至多一万六），同一家店十
 * 四天内只改一次档；假店、档位没选对、已经是这一
 * 档、重点店满五家、店长空着还委托店长、间隔没
 * 到、现金不够、大额那道门没过，一律拒绝、零副作
 * 用、不落键。钱只经 GAME.mut.money.spend 真扣一
 * 次（进人力账），过大额聚合门。
 * 后果只经来客一处出口 delegate347Factor(store, day)：
 * 自身这一截亲自管至多多零点八个百分点、委托店长
 * 压在负零点三到正零点六个百分点、委托区域与总部
 * 压在零到正零点四个百分点；算时先看打包台、帮
 * 厨、评价回访、设备食安、配送、收银、班组借调已
 * 经多带了多少（读 storeOrderTrafficFactor、
 * kitchen331TrafficFactor、orderReview336TrafficFactor、
 * equipSafe339TrafficFactor、delivery342TrafficFactor、
 * storeCheckout343TrafficFactor、storeCrew344TrafficFactor
 * 七个既有出口），只补差额到合起来至多多百分之二
 * 为止，与宏观形势合起来至多多一成，同一批客人不
 * 重复算。没定过档恒为一、且不去读那七个出口，开
 * 局与旧档零变化。不往营收、复购、评分、办事速度
 * 别处再记一笔。
 * 状态挂 GAME.state.cross.delegate347（随全量克隆进
 * 存档，格式仍为 1），懒种子：第一次真定成一档才
 * 建，看卡、读快照只看不落键；台账记年月日并经
 * feedAdd 挂进公司动态。文案只写游戏世界里的事
 * （哪家店谁管、店长本事如何、区域经理在不在岗、
 * 花多少钱），日期一律年月日；状态带字带形（●绿·
 * 亲自管、▲黄·店长弱、■红·没人带、○暂缺），不只
 * 靠颜色；按钮不小于四十四像素；界面类名一律
 * delegate347- 前缀。函数名前缀 delegate347 / _dlg347
 * 已 grep 查重，sandbox 内无重名（2026-12-16）。
 * 集成（集成组）接线点：
 *   - 拼入顺序：排在 store-crew-ops.js 之后（来客合
 *     算要读它那一截补差额；区域与汇报那两本账全守
 *     卫，先后不致命），拼版清单里在班组那块之后加
 *     本文件一块，并同步 twin 仓库 sandbox/ 镜像再
 *     拼版；
 *   - 来客影响只接一处：storeops/storeops.js 的
 *     storeOpsTrafficFactor 里、班组
 *     storeCrew344TrafficFactor 那一行之后（同一段
 *     try 内或紧随其后）加
 *       try { if (typeof delegate347Factor === 'function') { var _dlgF = delegate347Factor(store, d); if (typeof _dlgF === 'number' && isFinite(_dlgF) && _dlgF > 0) f *= _dlgF; } } catch (e) {}
 *     必须排在班组那一行之后（本文件只补七个既有出
 *     口之外的差额，排前面会与班组重复算）；不要再
 *     叠一层上限，也不要接到营收、复购率、评分或办
 *     事速度的别处；
 *   - 总部总览（hq.js secHQ 总览段，orgReportMount
 *     那一行旁）加一行：
 *       if (typeof delegate347Mount === 'function') delegate347Mount(B);
 *     或自摆 delegate347CardHTML() 后调
 *     delegate347Bind(box, 重画函数)；
 *   - 读档（save.js，orgreport346 那一行旁）加一行，
 *     强制以存档为准覆盖、旧档无键清残留：
 *       try { if (typeof delegate347Restore === 'function') delegate347Restore(g && g.cross ? _saveClone(g.cross.delegate347) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'delegate347'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 *   - 残差指纹登记：customer/cust2.js 的
 *     _CUST2_RESID_CROSS_KEYS 数组里加 'delegate347'
 *     （与 'storecrew344' 同列）。本摊定档当天生效，
 *     登记后同日预读过明天需求再定档，明天需求不会
 *     吃旧缓存；不登记则最迟次日才刷新。
 * 入口：delegate347View() 一屏读数、delegate347Kpis()、
 * delegate347Set(storeId, tier, opts) 定一家店的档、
 * delegate347BulkRegion(opts) 其余店一键委托区域、
 * delegate347Delta(storeId) 自身这一截（只供摆数）、
 * delegate347Factor(store, day) 来客单一出口、
 * delegate347Restore(存档)、delegate347CardHTML()、
 * delegate347Bind(box, 重画)、delegate347Mount(el)。 */
var DELEGATE347_PARAMS = {
  selfCap: 5,              /* 亲自管的重点店至多五家 */
  setFee: 1500,            /* 单店定档交接费：盘点对账与排班对齐 */
  bulkFeePerStore: 800,    /* 一键批量交接每家八百 */
  bulkFeeCap: 16000,       /* 一键单次至多一万六，总部团队打包交接 */
  cooldownDays: 14,        /* 同一家店十四天内只改一次档 */
  selfGain: 0.008,         /* 亲自管至多多零点八个百分点 */
  managerFloor: -0.003,    /* 委托店长最差少零点三个百分点，不拖垮 */
  managerCap: 0.006,       /* 店长再能干至多多零点六个百分点 */
  regionCap: 0.004,        /* 委托区域与总部至多多零点四个百分点 */
  regionBase: 0.003,       /* 区域经理在岗平稳多零点三个百分点 */
  sharedCap: 0.02,         /* 与打包台等七截合起来至多多百分之二 */
  logCap: 40,
};
var DELEGATE347_TIERS = [
  { id: 'self', label: '亲自管', desc: '重点店，老板天天盯着' },
  { id: 'manager', label: '委托店长', desc: '店长说了算，本事大就多招呼客人' },
  { id: 'region', label: '委托区域经理与总部团队', desc: '区域经理带督导巡店，总部在后面撑着' },
];
var _dlg347Msg = '';
var _dlg347RegionCache = null;

function _dlg347Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _dlg347Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _dlg347Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _dlg347Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _dlg347Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _dlg347Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _dlg347Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _dlg347Tier(id) {
  for (var i = 0; i < DELEGATE347_TIERS.length; i++) {
    if (DELEGATE347_TIERS[i].id === id) return DELEGATE347_TIERS[i];
  }
  return null;
}
function _dlg347BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _dlg347Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && typeof s === 'object' && !_dlg347BadId(s.id); })
      : [];
  } catch (e) { return []; }
}
function _dlg347StoreById(id) {
  if (_dlg347BadId(id)) return null;
  var found = null;
  _dlg347Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _dlg347ResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') {
    return _dlg347BadId(storeOrId.id) ? null : storeOrId;
  }
  return _dlg347StoreById(storeOrId);
}
function _dlg347StoreName(store) {
  return store && store.name ? String(store.name).slice(0, 40) : '门店';
}

/* ---------- 状态：挂 cross.delegate347，懒种子、坏档清洗 ---------- */
function _dlg347HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.delegate347 && typeof GAME.state.cross.delegate347 === 'object' && !Array.isArray(GAME.state.cross.delegate347)); } catch (e) { return false; }
}
function _dlg347Blank() {
  return { v: 1, tiers: {}, lastBulkDay: null,
    stats: { sets: 0, bulks: 0, spentTotal: 0 }, log: [] };
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进
 * 来；假店、档位非法、日子排到明天以后、没真花过交
 * 接费自报一档的，一律清掉；亲自管超过五家按先定先
 * 留截断，其余丢掉不擅自改档。门店账还没摆出来时
 * （一家店都读不到）先不清店号，免得读档顺序把真档
 * 洗没了，店摆出来后再洗。 */
function _dlg347Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _dlg347Day();
  var out = _dlg347Blank();
  out.lastBulkDay = (st.lastBulkDay == null || !isFinite(+st.lastBulkDay)
    || Math.round(+st.lastBulkDay) < 1 || Math.round(+st.lastBulkDay) > today)
    ? null : Math.round(+st.lastBulkDay);
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    sets: Math.round(_dlg347Num(stats.sets, 0, 100000, 0)),
    bulks: Math.round(_dlg347Num(stats.bulks, 0, 100000, 0)),
    spentTotal: Math.round(_dlg347Num(stats.spentTotal, 0, 100000000, 0)),
  };
  var stores = _dlg347Stores();
  var known = {};
  stores.forEach(function (s) { known[String(s.id)] = true; });
  var rawTiers = (st.tiers && typeof st.tiers === 'object' && !Array.isArray(st.tiers))
    ? st.tiers : {};
  var rows = [];
  Object.keys(rawTiers).slice(0, 100000).forEach(function (key) {
    if (_dlg347BadId(key)) return;
    if (stores.length && !known[key]) return; /* 假店清掉 */
    var rec = rawTiers[key];
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return;
    var tier = _dlg347Tier(rec.tier);
    if (!tier) return; /* 档位非法清掉 */
    if (!isFinite(+rec.day)) return;
    var day = Math.round(+rec.day);
    if (day < 1 || day > today) return; /* 未来日子清掉 */
    var cost = Math.round(_dlg347Num(rec.cost, 0, 1000000, 0));
    if (cost < DELEGATE347_PARAMS.bulkFeePerStore) return; /* 没真花过钱不白给好处 */
    rows.push({ id: key, tier: tier.id, day: day, cost: cost });
  });
  /* 亲自管超上限截断：先定的先留，同日按店号排。 */
  var selfRows = rows.filter(function (r) { return r.tier === 'self'; })
    .sort(function (a, b) { return (a.day - b.day) || String(a.id).localeCompare(String(b.id)); });
  var selfKeep = {};
  selfRows.slice(0, DELEGATE347_PARAMS.selfCap).forEach(function (r) { selfKeep[r.id] = true; });
  rows.forEach(function (r) {
    if (r.tier === 'self' && !selfKeep[r.id]) return;
    out.tiers[r.id] = { tier: r.tier, day: r.day, cost: r.cost };
  });
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text && isFinite(+x.day) && Math.round(+x.day) >= 1 && Math.round(+x.day) <= today; })
    .map(function (x) { return { day: Math.round(+x.day), text: String(x.text).slice(0, 420) }; })
    .sort(function (a, b) { return b.day - a.day; })
    .slice(0, DELEGATE347_PARAMS.logCap);
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _dlg347Peek() {
  if (!_dlg347HasState()) return null;
  try { return _dlg347Clean(JSON.parse(JSON.stringify(GAME.state.cross.delegate347))); } catch (e) { return null; }
}
function _dlg347Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_dlg347HasState()) GAME.state.cross.delegate347 = _dlg347Blank();
  var cleaned = _dlg347Clean(GAME.state.cross.delegate347);
  GAME.state.cross.delegate347 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 delegate347，旧档传
 * undefined 删掉残留，上一局卡上的话不带进这一局。 */
function delegate347Restore(saved) {
  if (arguments.length === 0) return _dlg347Peek();
  _dlg347Msg = '';
  _dlg347RegionCache = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _dlg347Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.delegate347 = cleaned;
  else delete GAME.state.cross.delegate347;
  return _dlg347Peek();
}
function _dlg347Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > DELEGATE347_PARAMS.logCap) st.log.length = DELEGATE347_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '创始人', text, '组织'); } catch (e) {}
}
function _dlg347Spend(amount, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'delegate347', id: String(storeId == null ? 'hq' : storeId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _dlg347Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _dlg347Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _dlg347GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _dlg347GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 读现有账：店长、区域经理、总部办事快慢 ---------- */
function _dlg347Emps() {
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP)) return EMP;
  } catch (e) {}
  return null;
}
/* 店长读数：名字读门店现账，本人去名册对（先按编号、
 * 再按名字），能力与风格读得到才用；对不上明说暂缺，
 * 不编人、不编能力。 */
function _dlg347ManagerOf(store) {
  var name = (store && typeof store.mgr === 'string') ? store.mgr.trim().slice(0, 20) : '';
  if (!name) return { name: null, ability: null, styleLabel: null, missing: 'vacant',
    note: '店长还空着' };
  var emps = _dlg347Emps();
  var emp = null;
  if (emps) {
    if (store.mgrEmpId != null) {
      emp = emps.filter(function (e) {
        return e && String(e.id) === String(store.mgrEmpId) && e.name === name;
      })[0] || null;
    }
    if (!emp) emp = emps.filter(function (e) { return e && e.name === name; })[0] || null;
  }
  if (!emp) return { name: name, ability: null, styleLabel: null, missing: 'roster',
    note: '店长' + name + '不在总部名册里，本事还看不清' };
  var ability = isFinite(+emp.ability)
    ? Math.round(_dlg347Num(+emp.ability, 0, 100, 0)) : null;
  var styleRaw = typeof emp.style === 'string' ? emp.style : '';
  var styleLabel = /aggressive|激进|进取/.test(styleRaw) ? '激进'
    : /conservative|保守/.test(styleRaw) ? '保守'
    : /steady|稳健|稳重/.test(styleRaw) ? '稳健' : null;
  return { name: name, ability: ability, styleLabel: styleLabel,
    missing: ability == null ? 'ability' : null,
    note: '店长' + name + (ability == null ? '，本事还看不清'
      : '，本事 ' + ability + ' 分' + (styleLabel ? '，行事' + styleLabel : '，行事风格还看不清')) };
}
/* 区域读数：先读区域事业部那本账（按城市归区、区域
 * 经理在不在岗），不在场退读名册里区域经理人数，再
 * 读不到明说暂缺。同一天同一本账只算一遍。 */
function _dlg347RegionOf(store) {
  var today = _dlg347Day();
  var city = store && typeof store.city === 'string' ? store.city : '';
  var apptKey = '';
  try {
    var rc = GAME.state.cross && GAME.state.cross.orgregion332;
    if (rc && rc.stats) apptKey = String(rc.stats.appointments || 0) + '/' + String(rc.lastActionDay || '');
  } catch (e) {}
  var cacheKey = today + '|' + _dlg347Stores().length + '|' + apptKey;
  if (!_dlg347RegionCache || _dlg347RegionCache.key !== cacheKey) {
    var byCity = null, poolOnDuty = null;
    try {
      if (typeof orgRegionView === 'function') {
        var v = orgRegionView();
        if (v && Array.isArray(v.regions)) {
          byCity = Object.create(null);
          v.regions.forEach(function (r) {
            if (!r || !Array.isArray(r.cities)) return;
            var onDuty = !!(r.manager && (r.manager.status === '在岗' || r.manager.status === '已任命'));
            r.cities.forEach(function (c) {
              if (c && c.city) byCity[c.city] = { regionName: r.name || '', onDuty: onDuty,
                managerName: r.manager && r.manager.name ? String(r.manager.name).slice(0, 20) : null };
            });
          });
          if (v.pool && isFinite(+v.pool.regionManagerOnDuty)) {
            poolOnDuty = Math.round(+v.pool.regionManagerOnDuty);
          }
        }
      }
    } catch (e) { byCity = null; }
    if (poolOnDuty == null) {
      var emps = _dlg347Emps();
      if (emps) {
        poolOnDuty = emps.filter(function (e) {
          return e && e.dept === 'ops' && e.slot === '区域经理'
            && (!e.status || e.status === '在职' || e.status === '试用期');
        }).length;
      }
    }
    _dlg347RegionCache = { key: cacheKey, byCity: byCity, poolOnDuty: poolOnDuty };
  }
  var hit = (_dlg347RegionCache.byCity && city) ? _dlg347RegionCache.byCity[city] : null;
  if (hit) {
    return { regionName: hit.regionName, onDuty: hit.onDuty,
      managerName: hit.managerName, missing: null,
      note: hit.onDuty
        ? hit.regionName + '区域经理' + (hit.managerName ? hit.managerName : '') + '在岗带这一片'
        : hit.regionName + '还没有区域经理带这一片，总部团队先兜着' };
  }
  if (_dlg347RegionCache.poolOnDuty != null) {
    var on = _dlg347RegionCache.poolOnDuty > 0;
    return { regionName: null, onDuty: on, managerName: null, missing: null,
      note: on ? '区域经理在岗 ' + _dlg347RegionCache.poolOnDuty + ' 人带各片店'
        : '区域经理眼下没人在岗，总部团队先兜着' };
  }
  return { regionName: null, onDuty: null, managerName: null, missing: 'region',
    note: '区域经理在不在岗还看不清' };
}
/* 总部团队办事快慢既有那一截：汇报协作链首，不在场
 * 依次退读协调梯队、钱账、闭环、调整、盘点、编制、
 * 区域、高管；都不在场为一。 */
function _dlg347HqSpeed() {
  var fns = [
    typeof orgReportSpeedFactor === 'function' ? orgReportSpeedFactor : null,
    typeof orgPeopleSpeedFactor === 'function' ? orgPeopleSpeedFactor : null,
    typeof finLedger342SpeedFactor === 'function' ? finLedger342SpeedFactor : null,
    typeof orgLoopSpeedFactor === 'function' ? orgLoopSpeedFactor : null,
    typeof orgDynSpeedFactor === 'function' ? orgDynSpeedFactor : null,
    typeof orgPageSpeedFactor === 'function' ? orgPageSpeedFactor : null,
    typeof orgStaffSpeedFactor === 'function' ? orgStaffSpeedFactor : null,
    typeof orgRegionCombinedSpeedFactor === 'function' ? orgRegionCombinedSpeedFactor : null,
    typeof orgExecSpeedFactor === 'function' ? orgExecSpeedFactor : null,
  ];
  for (var i = 0; i < fns.length; i++) {
    if (!fns[i]) continue;
    try {
      var f = +fns[i]('ops');
      if (isFinite(f) && f > 0) return Math.round(f * 10000) / 10000;
    } catch (e) {}
  }
  return 1;
}

/* ---------- 自身这一截与来客单一出口 ---------- */
/* 自身这一截（只供摆数）：没亲手定过档恒零；亲自管
 * 多零点八个百分点；委托店长按店长本事与风格正负
 * 一小截、地板负零点三个百分点，店长本事暂缺恒零不
 * 编；委托区域与总部按区域经理在岗与总部办事快慢平
 * 稳一小截、地板为零，委托不挨罚。 */
function _dlg347OwnDelta(store, rec) {
  if (!store || !rec) return 0;
  var d = 0;
  if (rec.tier === 'self') {
    d = DELEGATE347_PARAMS.selfGain;
  } else if (rec.tier === 'manager') {
    var mgr = _dlg347ManagerOf(store);
    if (mgr.ability == null) return 0;
    d = mgr.ability >= 85 ? 0.006
      : mgr.ability >= 75 ? 0.004
      : mgr.ability >= 65 ? 0.002
      : mgr.ability >= 55 ? 0 : -0.002;
    if (mgr.styleLabel === '激进') d += mgr.ability >= 70 ? 0.001 : -0.001;
    else if (mgr.styleLabel === '稳健') d += 0.0005;
    d = Math.max(DELEGATE347_PARAMS.managerFloor,
      Math.min(DELEGATE347_PARAMS.managerCap, d));
  } else if (rec.tier === 'region') {
    var region = _dlg347RegionOf(store);
    d = region.onDuty ? DELEGATE347_PARAMS.regionBase : 0;
    var speed = _dlg347HqSpeed();
    if (speed >= 1.02) d += 0.001;
    else if (speed <= 0.98) d -= 0.001;
    d = Math.max(0, Math.min(DELEGATE347_PARAMS.regionCap, d));
  }
  return Math.round(d * 10000) / 10000;
}
function delegate347Delta(storeOrId) {
  var store = _dlg347ResolveStore(storeOrId);
  if (!store) return 0;
  var st = _dlg347Peek();
  var rec = st ? st.tiers[String(store.id)] : null;
  return _dlg347OwnDelta(store, rec);
}
/* 来客单一出口：自身这一截只补七个既有出口之外的差
 * 额，合起来至多多百分之二、与宏观合起来至多多一
 * 成；负截（店长弱）照实少一截、地板负零点三个百
 * 分点。没定过档恒为一且不读那七个出口。 */
function delegate347Factor(storeOrId, day) {
  var store = _dlg347ResolveStore(storeOrId);
  if (!store) return 1;
  var st = _dlg347Peek();
  var rec = st ? st.tiers[String(store.id)] : null;
  if (!rec) return 1;
  var own = _dlg347OwnDelta(store, rec);
  if (own === 0) return 1;
  if (own < 0) return Math.round((1 + own) * 10000) / 10000;
  var d = (day == null) ? _dlg347Day()
    : Math.round(_dlg347Num(day, 0, 100000, _dlg347Day()));
  var others = 1;
  var fns = [
    typeof storeOrderTrafficFactor === 'function' ? storeOrderTrafficFactor : null,
    typeof kitchen331TrafficFactor === 'function' ? kitchen331TrafficFactor : null,
    typeof orderReview336TrafficFactor === 'function' ? orderReview336TrafficFactor : null,
    typeof equipSafe339TrafficFactor === 'function' ? equipSafe339TrafficFactor : null,
    typeof delivery342TrafficFactor === 'function' ? delivery342TrafficFactor : null,
    typeof storeCheckout343TrafficFactor === 'function' ? storeCheckout343TrafficFactor : null,
    typeof storeCrew344TrafficFactor === 'function' ? storeCrew344TrafficFactor : null,
  ];
  fns.forEach(function (fn) {
    if (!fn) return;
    try {
      var f = +fn(store, d);
      if (isFinite(f) && f > 0) others *= f;
    } catch (e) {}
  });
  var cap = (1 + DELEGATE347_PARAMS.sharedCap) / others - 1;
  try {
    if (typeof macroDemandFactor === 'function') {
      var macF = +macroDemandFactor();
      if (isFinite(macF) && macF > 1) cap = Math.min(cap, 1.10 / (macF * others) - 1);
    }
  } catch (e) {}
  var bonus = Math.floor((Math.min(own, Math.max(0, cap)) + 1e-9) * 10000) / 10000;
  return Math.round((1 + bonus) * 10000) / 10000;
}

/* ---------- 一屏读数（不落键） ---------- */
function _dlg347PctTxt(delta) {
  var pct = Math.round(Math.abs(delta) * 10000) / 100;
  return delta > 0 ? '约多 ' + pct + '% 的客人'
    : delta < 0 ? '约少 ' + pct + '% 的客人' : '客人照常';
}
function _dlg347Row(store, st, today) {
  var rec = st ? st.tiers[String(store.id)] : null;
  var tierId = rec ? rec.tier : 'region'; /* 没分过工先按默认档摆 */
  var tier = _dlg347Tier(tierId);
  var mgr = _dlg347ManagerOf(store);
  var region = _dlg347RegionOf(store);
  var delta = _dlg347OwnDelta(store, rec);
  var band = !rec ? { id: 'unset', label: '○ 还没分工' }
    : tierId === 'self' ? { id: 'green', label: '● 绿·亲自管' }
    : tierId === 'manager' && mgr.ability != null && mgr.ability < 55
      ? { id: 'yellow', label: '▲ 黄·店长弱' }
    : tierId === 'manager' && mgr.ability == null
      ? { id: 'unknown', label: '○ 店长本事还看不清' }
    : tierId === 'region' && region.onDuty === false
      ? { id: 'red', label: '■ 红·没人带' }
    : tierId === 'region' && region.onDuty == null
      ? { id: 'unknown', label: '○ 区域还没定' }
      : { id: 'green', label: '● 绿·有人管' };
  var who = tierId === 'self' ? '老板亲自盯着'
    : tierId === 'manager' ? mgr.note
    : region.note + '，总部各中心在后面撑着';
  var effect = !rec
    ? '还没亲手分工，经营照旧；定成默认档后' +
      _dlg347PctTxt(_dlg347OwnDelta(store, { tier: 'region' })) + '。'
    : '眼下' + _dlg347PctTxt(delta) + '。';
  var nextDay = (rec && today - rec.day < DELEGATE347_PARAMS.cooldownDays)
    ? rec.day + DELEGATE347_PARAMS.cooldownDays : null;
  return {
    storeId: store.id, storeName: _dlg347StoreName(store),
    city: typeof store.city === 'string' ? store.city : '',
    tier: tierId, tierLabel: tier.label, engaged: !!rec,
    setDay: rec ? rec.day : null,
    setTxt: rec ? _dlg347Date(rec.day) + '定的' : '',
    manager: mgr, region: region, delta: delta, band: band,
    canChange: nextDay == null,
    nextTxt: nextDay != null ? _dlg347Date(nextDay) : '',
    note: band.label + ' ' + _dlg347StoreName(store) + '「' + tier.label + '」，' +
      who + '；' + effect +
      (nextDay != null ? _dlg347Date(nextDay) + '之后才能再改档。' : ''),
  };
}
function delegate347View() {
  var today = _dlg347Day();
  var st = _dlg347Peek();
  var stores = _dlg347Stores();
  var rows = stores.map(function (s) { return _dlg347Row(s, st, today); });
  var counts = { self: 0, manager: 0, region: 0, unset: 0 };
  rows.forEach(function (r) {
    counts[r.tier]++;
    if (!r.engaged) counts.unset++;
  });
  var speed = _dlg347HqSpeed();
  return {
    today: today, dateTxt: _dlg347Date(today), engaged: !!st,
    storeTotal: stores.length, counts: counts,
    selfCap: DELEGATE347_PARAMS.selfCap,
    selfNames: rows.filter(function (r) { return r.tier === 'self' && r.engaged; })
      .map(function (r) { return r.storeName; }),
    rows: rows,
    tiers: DELEGATE347_TIERS.map(function (t) {
      return { id: t.id, label: t.label, desc: t.desc, count: counts[t.id] };
    }),
    hqSpeed: speed,
    hqNote: speed >= 1.02 ? '总部各中心办事利索，委托出去的店多沾一点光'
      : speed <= 0.98 ? '总部各中心办事有点拖，委托出去的店少沾一点光，但不挨罚'
      : '总部各中心办事如常',
    costs: { set: DELEGATE347_PARAMS.setFee,
      bulkPerStore: DELEGATE347_PARAMS.bulkFeePerStore,
      bulkCap: DELEGATE347_PARAMS.bulkFeeCap },
    stats: st ? st.stats : { sets: 0, bulks: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function delegate347Kpis() {
  var v = delegate347View();
  return [
    ['亲自管', v.counts.self + '/' + v.selfCap + ' 家重点店',
      v.selfNames.length ? v.selfNames.join('、') : '还没挑重点店，老板亲自盯的至多五家'],
    ['委托店长', v.counts.manager + ' 家',
      '店长本事大就多招呼客人，弱也只少一小截'],
    ['委托区域与总部', v.counts.region + ' 家',
      v.counts.unset ? '其中 ' + v.counts.unset + ' 家还没亲手分工，经营照旧'
        : '区域经理带督导巡店，总部在后面撑着'],
    ['总部办事', v.hqNote, '委托出去的店跟着沾光或少沾一点，不挨罚'],
  ];
}

/* ---------- 老板亲手：定档与一键委托 ---------- */
var _dlg347Busy = false;
function _dlg347Commit(fee, what, why, opts, storeId, apply) {
  var cash = _dlg347Cash();
  if (cash != null && cash < fee) {
    return { ok: false, reason: 'cash', cost: fee, cash: cash,
      msg: '账上现金只有 ' + _dlg347Money(cash) + '，' + what + '要 ' + _dlg347Money(fee) +
        '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _dlg347Gate(fee, opts, what);
  if (blocked) return blocked;
  var hadState = _dlg347HasState();
  var state = _dlg347Ensure();
  if (!state) {
    _dlg347GateRollback(opts);
    return { ok: false, reason: 'state', cost: fee, msg: what + '没办成，账本还没摆好，钱一分没动，稍后再办。' };
  }
  if (!_dlg347Spend(fee, why, storeId)) {
    if (!hadState) { try { delete GAME.state.cross.delegate347; } catch (e) {} }
    _dlg347GateRollback(opts);
    return { ok: false, reason: 'cash', cost: fee, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _dlg347GateCommit(opts);
  var extra;
  try { extra = apply(state) || {}; } catch (e) {
    /* 记账出岔子就把钱退回，不留先扣钱后没账的半截 */
    try {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
          typeof GAME.mut.money.earn === 'function') {
        GAME.mut.money.earn(fee, why + '退回', { acct: 'labor',
          bizRef: { type: 'delegate347', id: String(storeId == null ? 'hq' : storeId) },
          memo: why + '退回' });
      }
    } catch (e2) {}
    return { ok: false, reason: 'state', cost: fee, msg: what + '没办成，钱已退回，稍后再办。' };
  }
  state.stats.spentTotal += fee;
  _dlg347Log(state, _dlg347Day(), extra.text);
  _dlg347Msg = '✔ ' + extra.text;
  var out = { ok: true, cost: fee, msg: _dlg347Msg };
  Object.keys(extra).forEach(function (k) { if (k !== 'text') out[k] = extra[k]; });
  return out;
}
/* 定一家店的档：真扣交接费，十四天内只改一次。拒绝
 * 一律零副作用、不落键。 */
function delegate347Set(storeId, tierId, opts) {
  if (_dlg347Busy) return { ok: false, reason: 'busy', msg: '上一件分工的事还在办，先等它办完，钱一分没动。' };
  _dlg347Busy = true;
  try { return _dlg347SetInner(storeId, tierId, opts); }
  finally { _dlg347Busy = false; }
}
function _dlg347SetInner(storeId, tierId, opts) {
  opts = _dlg347Opts(opts);
  var today = _dlg347Day();
  var store = _dlg347StoreById(storeId);
  if (!store) {
    return { ok: false, reason: 'none',
      msg: '这家店对不上账，先挑一家正开着的店再定档，钱一分没动。' };
  }
  var tier = _dlg347Tier(tierId);
  if (!tier) {
    return { ok: false, reason: 'none',
      msg: '管法没选对，从亲自管、委托店长、委托区域经理与总部团队三档里挑一档，钱一分没动。' };
  }
  var st = _dlg347Peek();
  var rec = st ? st.tiers[String(store.id)] : null;
  if (rec && rec.tier === tier.id) {
    return { ok: false, reason: 'state',
      msg: _dlg347StoreName(store) + '眼下已经是「' + tier.label + '」，不用重复花这笔交接费，钱一分没动。' };
  }
  if (rec && today - rec.day < DELEGATE347_PARAMS.cooldownDays) {
    return { ok: false, reason: 'cooldown',
      msg: _dlg347StoreName(store) + _dlg347Date(rec.day) + '刚定过档，' +
        _dlg347Date(rec.day + DELEGATE347_PARAMS.cooldownDays) +
        '之后再改——刚交接完先让新管法跑一阵子，钱一分没动。' };
  }
  if (tier.id === 'self' && st) {
    var selfCount = Object.keys(st.tiers).filter(function (k) {
      return st.tiers[k].tier === 'self';
    }).length;
    if (selfCount >= DELEGATE347_PARAMS.selfCap) {
      return { ok: false, reason: 'cap',
        msg: '亲自管的重点店已经满 ' + DELEGATE347_PARAMS.selfCap +
          ' 家，老板一个人盯不过来；先把一家重点店委托出去，再挑这家，钱一分没动。' };
    }
  }
  var mgr = _dlg347ManagerOf(store);
  if (tier.id === 'manager' && !mgr.name) {
    return { ok: false, reason: 'state',
      msg: _dlg347StoreName(store) + '店长还空着，委托店长没人接；先任命了店长，或改委托区域经理与总部团队，钱一分没动。' };
  }
  var fee = DELEGATE347_PARAMS.setFee;
  var name = _dlg347StoreName(store);
  return _dlg347Commit(fee, '给' + name + '定档',
    '委托经营定档：' + name + '改「' + tier.label + '」，交接盘点与排班对齐',
    opts, store.id, function (state) {
      state.tiers[String(store.id)] = { tier: tier.id, day: today, cost: fee };
      state.stats.sets++;
      var delta = _dlg347OwnDelta(store, state.tiers[String(store.id)]);
      var who = tier.id === 'self' ? '老板亲自盯着这家重点店'
        : tier.id === 'manager' ? mgr.note + '，店里大小事店长说了算'
        : _dlg347RegionOf(store).note + '，总部各中心在后面撑着';
      return { storeId: store.id, tier: tier.id, label: tier.label, delta: delta,
        text: '老板' + _dlg347Date(today) + '把' + name + '定成「' + tier.label +
          '」，交接花了 ' + _dlg347Money(fee) + '。' + who + '，眼下' +
          _dlg347PctTxt(delta) + '。' };
    });
}
/* 一键把其余店委托区域经理与总部团队：亲自管的重点
 * 店不动，其余（委托店长的与还没分工的）一并转过去；
 * 刚改过档还在间隔里的店跳过并报数。每家八百、单
 * 次至多一万六。 */
function delegate347BulkRegion(opts) {
  if (_dlg347Busy) return { ok: false, reason: 'busy', msg: '上一件分工的事还在办，先等它办完，钱一分没动。' };
  _dlg347Busy = true;
  try { return _dlg347BulkInner(opts); }
  finally { _dlg347Busy = false; }
}
function _dlg347BulkInner(opts) {
  opts = _dlg347Opts(opts);
  var today = _dlg347Day();
  var stores = _dlg347Stores();
  if (!stores.length) {
    return { ok: false, reason: 'none',
      msg: '一家店都对不上，先把门店看清再批量定档，钱一分没动。' };
  }
  var st = _dlg347Peek();
  var targets = [], skippedCooldown = 0, keptSelf = 0, already = 0;
  stores.forEach(function (s) {
    var rec = st ? st.tiers[String(s.id)] : null;
    if (rec && rec.tier === 'self') { keptSelf++; return; }
    if (rec && rec.tier === 'region') { already++; return; }
    if (rec && today - rec.day < DELEGATE347_PARAMS.cooldownDays) { skippedCooldown++; return; }
    targets.push(s);
  });
  if (!targets.length) {
    return { ok: false, reason: 'state',
      msg: '其余店眼下都已经委托区域经理与总部团队了' +
        (skippedCooldown ? '（另有 ' + skippedCooldown + ' 家刚改过档、还在间隔里）' : '') +
        '，不用重复花交接费，钱一分没动。' };
  }
  var fee = Math.min(DELEGATE347_PARAMS.bulkFeeCap,
    targets.length * DELEGATE347_PARAMS.bulkFeePerStore);
  var perStore = Math.max(DELEGATE347_PARAMS.bulkFeePerStore,
    Math.floor(fee / targets.length));
  var names = targets.slice(0, 6).map(_dlg347StoreName);
  return _dlg347Commit(fee, '其余店一键委托区域经理与总部团队',
    '委托经营批量定档：' + targets.length + ' 家店交区域经理与总部团队，批量交接盘点',
    opts, 'hq', function (state) {
      targets.forEach(function (s) {
        state.tiers[String(s.id)] = { tier: 'region', day: today, cost: perStore };
      });
      state.lastBulkDay = today;
      state.stats.bulks++;
      state.stats.sets += targets.length;
      return { changed: targets.length, keptSelf: keptSelf, already: already,
        skippedCooldown: skippedCooldown,
        text: '老板' + _dlg347Date(today) + '把其余 ' + targets.length + ' 家店（' +
          names.join('、') + (targets.length > names.length ? '等' : '') +
          '）一键委托区域经理与总部团队，批量交接花了 ' + _dlg347Money(fee) +
          '。区域经理带督导巡店、总部各中心在后面撑着' +
          (keptSelf ? '；亲自管的 ' + keptSelf + ' 家重点店不动' : '') +
          (skippedCooldown ? '；' + skippedCooldown + ' 家刚改过档，这回先跳过' : '') + '。' };
    });
}

/* ---------- 界面：总部总览一张卡，老板亲手分工管店 ---------- */
function _dlg347Line(text) {
  return '<div class="delegate347-line" style="font-size:11.5px;font-weight:700;line-height:1.8">' +
    _dlg347Esc(text) + '</div>';
}
function _dlg347MutLine(text) {
  return '<div class="delegate347-line delegate347-muted" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">' +
    _dlg347Esc(text) + '</div>';
}
function delegate347CardHTML() {
  var v = delegate347View();
  var msg = _dlg347Msg;
  _dlg347Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var fieldStyle = 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);background:transparent;color:inherit;font-weight:700';
  var boxStyle = 'border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)';
  var tierLines = [
    _dlg347Line('● 亲自管 ' + v.counts.self + '/' + v.selfCap + ' 家重点店' +
      (v.selfNames.length ? '：' + v.selfNames.join('、') : '') +
      '。老板天天盯着，约多 0.8% 的客人。'),
    _dlg347Line('委托店长 ' + v.counts.manager +
      ' 家。店长本事大就多招呼客人，弱也只少一小截，不拖垮。'),
    _dlg347Line('委托区域经理与总部团队 ' + v.counts.region + ' 家' +
      (v.counts.unset ? '（其中 ' + v.counts.unset + ' 家还没亲手分工，经营照旧）' : '') +
      '。区域经理带督导巡店、总部撑着，平稳约多 0.3% 的客人。'),
    _dlg347MutLine(v.hqNote + '。'),
  ].join('');
  var order = { self: 0, manager: 1, region: 2 };
  var shown = v.rows.slice().sort(function (a, b) {
    return ((a.engaged ? 0 : 1) - (b.engaged ? 0 : 1)) || (order[a.tier] - order[b.tier]);
  }).slice(0, 15);
  var rowLines = shown.map(function (r) { return _dlg347Line(r.note); }).join('') +
    (v.rows.length > shown.length
      ? _dlg347MutLine('其余 ' + (v.rows.length - shown.length) + ' 家照上面三档管着，挑店定档时都能选到。')
      : '');
  var storeOpts = v.rows.map(function (r) {
    return '<option value="' + _dlg347Esc(r.storeId) + '">' +
      _dlg347Esc(r.storeName + ' · ' + r.tierLabel + (r.engaged ? '' : '（还没分工）')) + '</option>';
  }).join('');
  var tierOpts = v.tiers.map(function (t) {
    return '<option value="' + t.id + '">' + _dlg347Esc(t.label) + '</option>';
  }).join('');
  return '<div class="miniCard glass delegate347-card" id="delegate347Card" style="margin-bottom:12px"><h4>委托经营 · 分工管店</h4>' +
    '<div class="cpNote delegate347-note" style="margin:6px 0">老板不用亲自盯每一家店：重点店亲自管，其余委托店长，或委托区域经理与总部团队。' +
    '没亲手分过工的店经营照旧，定了档才算数；委托出去不挨罚，店长弱也只少一小截客人。</div>' +
    (msg ? '<div class="delegate347-msg" role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">' + _dlg347Esc(msg) + '</div>' : '') +
    _dlg347MutLine('眼下是' + v.dateTxt + '，一共 ' + v.storeTotal + ' 家店。') +
    '<div class="delegate347-box" style="' + boxStyle + '"><div class="delegate347-title" style="font-size:13px;font-weight:800">三档怎么分</div>' +
    tierLines + '</div>' +
    '<div class="delegate347-box" style="' + boxStyle + '"><div class="delegate347-title" style="font-size:13px;font-weight:800">每家店谁管</div>' +
    (v.rows.length ? rowLines : _dlg347Line('○ 一家店都对不上，先在地图上开一家店，再回这里分工。')) + '</div>' +
    '<div class="delegate347-box" style="' + boxStyle + '"><div class="delegate347-title" style="font-size:13px;font-weight:800">亲手定档</div>' +
    '<div class="delegate347-actions"><select id="dlg347Store" class="delegate347-field" style="' +
    fieldStyle + '" aria-label="挑一家店">' + storeOpts + '</select>' +
    '<select id="dlg347Tier" class="delegate347-field" style="' +
    fieldStyle + '" aria-label="挑一档管法">' + tierOpts + '</select>' +
    '<button class="actBtn delegate347-btn" data-delegate347-set="1" style="' +
    btnStyle + '">定这一档 · 交接花 ' + _dlg347Money(v.costs.set) + '</button></div>' +
    _dlg347MutLine('同一家店十四天内只改一次档，刚交接完先让新管法跑一阵子。') +
    '<div class="delegate347-actions"><button class="actBtn delegate347-btn" data-delegate347-bulk="1" style="' +
    btnStyle + '">其余店一键委托区域经理与总部团队 · 每家 ' +
    _dlg347Money(v.costs.bulkPerStore) + '</button></div>' +
    _dlg347MutLine('亲自管的重点店不动，其余店一并交过去，批量交接单次至多 ' +
      _dlg347Money(v.costs.bulkCap) + '。') + '</div>' +
    (v.log.length ? '<div class="delegate347-logs" style="margin-top:9px">' +
      v.log.map(function (x) {
        return '<div class="delegate347-log" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
          _dlg347Esc(_dlg347Date(x.day)) + ' ' + _dlg347Esc(x.text) + '</div>';
      }).join('') + '</div>' : '') +
    '</div>';
}
function _dlg347Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function delegate347Bind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var val = function (sel) {
    var el = box.querySelector ? box.querySelector(sel) : null;
    return el ? el.value : '';
  };
  var run = function (fn) {
    var r = fn({});
    if (r && r.needFounderConfirm && _dlg347Confirm(r.msg + '\n确认要办吗？')) {
      r = fn({ founderConfirmed: true });
    }
    if (r && !r.ok && r.msg) _dlg347Msg = r.msg;
    if (typeof redraw === 'function') redraw();
  };
  box.querySelectorAll('[data-delegate347-set]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var storeId = val('#dlg347Store'), tier = val('#dlg347Tier');
      run(function (opts) { return delegate347Set(storeId, tier, opts); });
    });
  });
  box.querySelectorAll('[data-delegate347-bulk]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!_dlg347Confirm('亲自管的重点店不动，其余店（包括委托店长的）一并委托区域经理与总部团队，确认吗？')) return;
      run(function (opts) { return delegate347BulkRegion(opts); });
    });
  });
}
function delegate347Mount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="delegate347Box"></div>';
  el.appendChild(card);
  var box = card.querySelector('#delegate347Box');
  if (!box) return;
  var draw = function () {
    var ae = document.activeElement;
    var key = ae && box.contains && box.contains(ae)
      ? (ae.id || (ae.getAttribute && Object.keys(ae.dataset || {})[0])) : null;
    box.innerHTML = delegate347CardHTML();
    delegate347Bind(box, draw);
    if (key) {
      var next = box.querySelector('#' + key);
      if (next && next.focus) next.focus();
    }
  };
  draw();
}
