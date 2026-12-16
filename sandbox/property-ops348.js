/* ================= 名下房产 · 出租与买卖（sandbox/property-ops348.js）v3.48 =================
 * 房产不再只有住宅室内：补齐商业地产整栋、写字楼整层、
 * 公寓楼、独立商铺、商业综合体份额五类新房产，加上原有
 * 住宅（读老板名下原账 founderLife.assets 里 kind 为
 * house 的，不另造一本房子账）。每处房产逐层定用途（零
 * 售/餐饮/办公/住宅/仓储），用途决定招什么租客、租金档
 * 位；空层招租要等日子（要价越高于周边行情等得越久），
 * 签约先收首月租金，往后每月收租只进房东那一处现金账
 * （集团的进集团现金、老板个人的进个人银行账户，绝不两
 * 处都记）；租约到期没续租客就搬走，续租在到期前九十
 * 天内办，涨租一次涨过八个百分点租客当场退租。物业维
 * 修与空置持有成本逐月真扣：集团房产从集团现金扣、欠了
 * 记欠费并房子状况变差、维修一次付清；老板个人房产的
 * 物业费原就随家里每月开销一起付，这里只摆读数不重复
 * 扣。出售沿用老口径：挂牌等买家（成交价为估值的九四
 * 折到全价）、急售立刻到账八二折；老板个人房产的出售
 * 交回原有出售那条路（fdrSell）办，不另开一本卖房账，
 * 那条路不在场就明说暂缺、拒绝。抵押只走银行授信账：
 * 集团房产向往来银行申请抵押贷款（bankApplyLoan，抵押
 * 物评估值与六成上限都由银行那本账核），放款还款全在
 * 银行账里，这里只记这处房产押给了哪家行、防一房两押；
 * 个人房产想抵押先转到集团名下。集团与个人互转按估值
 * 公平价成交、买方真付钱给卖方，并留一笔关联交易审查
 * 备案（relatedWarnings，十四天后核对无误自动了结），
 * 不许白拿。集团买房、集团接手、抵押申请过大额核对门
 * （governanceMajorExecuteGate），老板花自己的钱买房不
 * 过集团的门。开局零变化：只看卡、读快照不落键、不动
 * 钱；第一次真买成、真招租等写操作才建状态。假房产、
 * 类型用途选错、层有人住着改用途、钱不够、已押着再押、
 * 账目暂缺，一律拒绝、零副作用、不落键。
 * 状态挂 GAME.state.cross.property348（随全量克隆进存
 * 档，格式仍为 1），懒种子；读档强制以存档为准覆盖、
 * 旧档无键清残留；坏档逐格清洗（原型键、陌生字段、假
 * 类型、未来日子、租客租金离谱的一律清掉）。文案只写
 * 游戏世界里的事（哪处房产、哪层住着谁、每月收多少
 * 租、花多少钱），日期一律年月日；状态带字带形（●绿·
 * 出租中、▲黄·空置、■红·欠物业费、○暂缺），不只靠颜
 * 色；按钮不小于四十四像素；界面类名一律 property348-
 * 前缀。函数名前缀 property348 / _pr348 已 grep 查重，
 * sandbox 内无重名（2026-12-16）。
 * 集成（集成组）接线点：
 *   - 拼入顺序：排在创始人房产与银行那两块之后即可（全
 *     守卫，任一没拼入也不报错、账缺明说暂缺）；拼版清
 *     单里加本文件一块，并同步 twin 仓库 sandbox/ 镜像
 *     再拼版；
 *   - 挂载建议：创始人房产页（老板看自家房子的那一页）
 *     下方加一行
 *       if (typeof property348Mount === 'function') property348Mount(B);
 *     或自摆 property348CardHTML() 后调
 *     property348Bind(box, 重画函数)。集团房产同卡摆，
 *     分账一目了然，不必另开一页；
 *   - 日推进：每天结算处加一行
 *       try { if (typeof property348Tick === 'function') property348Tick(); } catch (e) {}
 *     招租签约、每月收租、租约到期、集团物业费、挂牌
 *     成交、关联审查了结都靠它逐日落账；没建过状态时
 *     它什么都不做、不落键，快进逐日调用结果一致；
 *   - 读档（save.js，其它 cross 子键那一行旁）加一行，
 *     强制以存档为准覆盖、旧档无键清残留：
 *       try { if (typeof property348Restore === 'function') property348Restore(g && g.cross ? _saveClone(g.cross.property348) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'property348'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 *   - 集团房产估值 property348GroupAssetYuan() 供三表资
 *     产那一行读（只读汇总，不进营收）；个人房产估值原
 *     就在老板净资产账里，不要再加一遍。
 * 入口：property348View() 一屏读数、property348Kpis()、
 * property348Buy(类型, 'group'|'personal', opts) 买一处、
 * property348PlanFloor(id, 层号, 用途, opts) 定楼层用途、
 * property348LeaseOut(id, 层号, opts) 招租、
 * property348Renew(id, 层号, opts) 续租、
 * property348RaiseRent(id, 层号, 涨幅百分数, opts) 涨租、
 * property348Repair(id, opts) 维修付清欠费、
 * property348Sell(id, opts) 出售（opts.urgent 急售）、
 * property348CancelSell(id) 撤牌、
 * property348Mortgage(id, opts) 向银行申请抵押贷款、
 * property348Transfer(id, 'group'|'personal', opts) 公私
 * 互转、property348Tick() 逐日落账、
 * property348GroupAssetYuan()、property348Restore(存档)、
 * property348CardHTML()、property348Bind(box, 重画)、
 * property348Mount(el)。 */
var PROPERTY348_PARAMS = {
  urgentFactor: 0.82,        /* 急售到账 = 估值 × 0.82，与原有卖房口径一致 */
  listFactorMin: 0.94,       /* 挂牌成交价 = 估值 × 0.94~1.00 */
  raiseLeavePct: 8,          /* 一次涨过八个百分点，租客退租 */
  raiseCooldownDays: 180,    /* 同一租客半年内只谈一次涨租 */
  renewWindowDays: 90,       /* 到期前九十天内可续租 */
  planFloorCost: 30000,      /* 改一层用途的改造钱（隔墙、水电、招牌位） */
  mortgageCapRatio: 0.60,    /* 抵押贷款至多估值六成，银行那本账同口径再核 */
  relatedReviewDays: 14,     /* 公私互转关联审查备案十四天 */
  logCap: 40,
  floorCap: 40,
};
var PROPERTY348_TYPES = [
  { id: 'commercial', label: '商业地产整栋', priceYuan: 18000000, floors: 6, areaSqm: 6000,
    monthCostYuan: 26000, sellDays: 120, defaultUses: ['retail', 'retail', 'food', 'office', 'office', 'office'],
    desc: '临街整栋，底下做买卖、楼上办公，整栋都是自家的。' },
  { id: 'office', label: '写字楼整层', priceYuan: 5800000, floors: 1, areaSqm: 1100,
    monthCostYuan: 9500, sellDays: 90, defaultUses: ['office'],
    desc: '商务区整层，租给公司办公，租金稳、租客省心。' },
  { id: 'apartment', label: '公寓楼', priceYuan: 9600000, floors: 8, areaSqm: 3200,
    monthCostYuan: 14000, sellDays: 105, defaultUses: ['home', 'home', 'home', 'home', 'home', 'home', 'home', 'home'],
    desc: '整栋公寓逐层出租，住户多、空一层也不慌。' },
  { id: 'shop', label: '独立商铺', priceYuan: 1980000, floors: 1, areaSqm: 120,
    monthCostYuan: 1500, sellDays: 75, defaultUses: ['retail'],
    desc: '临街一层商铺，人流旺，租给商户收租。' },
  { id: 'complex', label: '商业综合体份额', priceYuan: 8000000, floors: 1, areaSqm: 0,
    monthCostYuan: 6000, sellDays: 90, defaultUses: ['retail'],
    desc: '综合体里的一份产权，按份额收租金，不逐间打理。' },
];
var PROPERTY348_USES = [
  { id: 'retail', label: '零售', yieldAnnual: 0.05, tenantKind: '商户' },
  { id: 'food', label: '餐饮', yieldAnnual: 0.055, tenantKind: '餐饮商户' },
  { id: 'office', label: '办公', yieldAnnual: 0.045, tenantKind: '公司' },
  { id: 'home', label: '住宅', yieldAnnual: 0.03, tenantKind: '住户' },
  { id: 'storage', label: '仓储', yieldAnnual: 0.035, tenantKind: '仓储客户' },
];
/* 哪类房产能定哪些用途：综合体份额不能改用途，商铺不能住人。 */
var PROPERTY348_ALLOWED = {
  commercial: ['retail', 'food', 'office', 'storage'],
  office: ['office', 'storage'],
  apartment: ['home', 'office'],
  shop: ['retail', 'food', 'storage'],
  complex: [],
  residential: ['home', 'office'],
};
var _pr348Msg = '';

function _pr348Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _pr348Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _pr348Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _pr348Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _pr348Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _pr348Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _pr348BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _pr348Hash(s) {
  s = String(s == null ? '' : s); var h = 2166136261;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h | 0);
}
function _pr348Type(id) {
  for (var i = 0; i < PROPERTY348_TYPES.length; i++) {
    if (PROPERTY348_TYPES[i].id === id) return PROPERTY348_TYPES[i];
  }
  return null;
}
function _pr348TypeLabel(id) {
  var t = _pr348Type(id);
  return t ? t.label : (id === 'residential' ? '住宅' : '房产');
}
function _pr348Use(id) {
  for (var i = 0; i < PROPERTY348_USES.length; i++) {
    if (PROPERTY348_USES[i].id === id) return PROPERTY348_USES[i];
  }
  return null;
}
function _pr348Reject(reason, msg) {
  return { ok: false, reason: reason, msg: msg + '钱一分没动。' };
}

/* ---------- 现金两处：集团现金与老板个人银行账户，严格分开 ---------- */
function _pr348GroupCash() {
  try {
    return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money &&
      isFinite(+GAME.state.money.cash)) ? Math.round(+GAME.state.money.cash) : null;
  } catch (e) { return null; }
}
function _pr348GroupSpend(amount, why, id, acct) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: acct || 'misc',
        bizRef: { type: 'property348', id: String(id || '') }, memo: why }));
  } catch (e) { return false; }
}
function _pr348GroupEarn(amount, why, id, acct) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(amount, why, { acct: acct || 'misc',
        bizRef: { type: 'property348', id: String(id || '') }, memo: why }));
  } catch (e) { return false; }
}
function _pr348FounderAcct() {
  try {
    var cap = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.capital : null;
    var a = cap && cap.accounts ? cap.accounts.founder : null;
    return (a && typeof a === 'object' && !Array.isArray(a)) ? a : null;
  } catch (e) { return null; }
}
function _pr348PersonalYuan() {
  var a = _pr348FounderAcct();
  return (a && isFinite(+a.bankC)) ? Math.floor(+a.bankC / 100) : null;
}
/* 个人账户进出（元）：扣款先核余额，流水记进老板自己的
 * 流水账（在场才记），集团现金一分不碰。 */
function _pr348PersonalMove(deltaYuan, kind, note) {
  var a = _pr348FounderAcct();
  if (!a || !isFinite(+a.bankC)) return false;
  var deltaC = Math.round(deltaYuan) * 100;
  if (deltaC < 0 && +a.bankC < -deltaC) return false;
  a.bankC = Math.round(+a.bankC) + deltaC;
  try {
    var fl = GAME.state.founderLife;
    if (fl && Array.isArray(fl.ledger)) {
      fl.ledger.push({ day: _pr348Day(), kind: kind, amountC: deltaC, note: note });
      if (fl.ledger.length > 400) fl.ledger.splice(0, fl.ledger.length - 400);
    }
  } catch (e) {}
  return true;
}
function _pr348AcctOf(kind) {
  return (kind === 'buy' || kind === 'sell') ? 'capex' : 'misc';
}
function _pr348OwnerPay(owner, amount, why, id, kind) {
  if (amount <= 0) return true;
  return owner === 'group' ? _pr348GroupSpend(amount, why, id, _pr348AcctOf(kind))
    : _pr348PersonalMove(-amount, kind || 'upkeep', why);
}
function _pr348OwnerReceive(owner, amount, why, id, kind) {
  if (amount <= 0) return true;
  return owner === 'group' ? _pr348GroupEarn(amount, why, id, _pr348AcctOf(kind))
    : _pr348PersonalMove(amount, kind || 'rent', why);
}
function _pr348OwnerCash(owner) {
  return owner === 'group' ? _pr348GroupCash() : _pr348PersonalYuan();
}
function _pr348OwnerLabel(owner) { return owner === 'group' ? '集团名下' : '老板个人名下'; }

/* 大额核对门：集团的钱过大额那道门，老板自己的钱不过。 */
function _pr348Gate(amount, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', amount, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: amount,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return { ok: false, reason: 'gate', cost: amount,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' +
      _pr348Money(amount) + '，没确认之前一分钱不动。' };
}
function _pr348GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _pr348GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 老板名下原账：只读房子，个人新房也登记进去 ---------- */
function _pr348FlAssets() {
  try {
    var fl = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.founderLife : null;
    return (fl && Array.isArray(fl.assets)) ? fl.assets : null;
  } catch (e) { return null; }
}
function _pr348FlById(flId) {
  var assets = _pr348FlAssets();
  if (!assets || _pr348BadId(flId)) return null;
  for (var i = 0; i < assets.length; i++) {
    if (assets[i] && String(assets[i].id) === String(flId)) return assets[i];
  }
  return null;
}
function _pr348FlTypeOf(asset) {
  var c = String(asset.catalogId || '');
  if (c === 'house-shop') return 'shop';
  if (c === 'house-apartment') return 'apartment';
  if (c.indexOf('prop348-') === 0 && _pr348Type(c.slice(8))) return c.slice(8);
  return 'residential';
}
function _pr348FlFloors(asset, typeId) {
  var t = _pr348Type(typeId);
  var uses = t ? t.defaultUses : ['home'];
  return uses.map(function (u) { return { use: u, tenant: null, listing: null }; });
}

/* ---------- 状态：挂 cross.property348，懒种子、坏档清洗 ---------- */
function _pr348Blank() {
  return { v: 1, seq: 0, props: {}, relatedOpen: [],
    stats: { buys: 0, leases: 0, rentCollectedYuan: 0, upkeepPaidYuan: 0,
      sales: 0, transfers: 0, mortgages: 0 }, log: [] };
}
function _pr348HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.property348 && typeof GAME.state.cross.property348 === 'object' &&
      !Array.isArray(GAME.state.cross.property348));
  } catch (e) { return false; }
}
function _pr348CleanFloor(raw, today, typeId) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var use = _pr348Use(raw.use);
  if (!use) return null;
  var allowedUses = PROPERTY348_ALLOWED[typeId] || [];
  /* 综合体份额用途照原样留，其余类型只认允许的用途，坏档改回首选 */
  if (allowedUses.length && allowedUses.indexOf(use.id) < 0) {
    use = _pr348Use(allowedUses[0]);
    if (!use) return null;
  }
  var out = { use: use.id, tenant: null, listing: null };
  var t = raw.tenant;
  if (t && typeof t === 'object' && !Array.isArray(t) && typeof t.name === 'string' && t.name) {
    var rent = Math.round(_pr348Num(t.rentYuan, 0, 10000000, 0));
    var start = Math.round(_pr348Num(t.startDay, 0, 100000, 0));
    var end = Math.round(_pr348Num(t.endDay, 0, 100000, 0));
    var next = Math.round(_pr348Num(t.nextRentDay, 0, 100000, 0));
    if (rent > 0 && start >= 1 && start <= today && end > start && next >= start) {
      out.tenant = { name: String(t.name).slice(0, 30), rentYuan: rent,
        startDay: start, endDay: end, nextRentDay: next,
        lastRaiseDay: (isFinite(+t.lastRaiseDay) && Math.round(+t.lastRaiseDay) >= 1 &&
          Math.round(+t.lastRaiseDay) <= today) ? Math.round(+t.lastRaiseDay) : null };
    }
  }
  var l = raw.listing;
  if (!out.tenant && l && typeof l === 'object' && !Array.isArray(l)) {
    var ask = Math.round(_pr348Num(l.askYuan, 0, 10000000, 0));
    var ready = Math.round(_pr348Num(l.readyDay, 0, 100000, 0));
    var term = Math.round(_pr348Num(l.termMonths, 0, 60, 0));
    if (ask > 0 && ready >= 1 && term >= 1) {
      out.listing = { askYuan: ask, readyDay: ready, termMonths: term };
    }
  }
  return out;
}
function _pr348Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _pr348Day();
  var out = _pr348Blank();
  out.seq = Math.round(_pr348Num(st.seq, 0, 1000000, 0));
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  Object.keys(out.stats).forEach(function (k) {
    out.stats[k] = Math.round(_pr348Num(stats[k], 0, 1e12, 0));
  });
  var flAssets = _pr348FlAssets();
  var seenFlIds = Object.create(null);
  var maxSeq = out.seq;
  var rawProps = (st.props && typeof st.props === 'object' && !Array.isArray(st.props)) ? st.props : {};
  Object.keys(rawProps).slice(0, 10000).forEach(function (key) {
    if (_pr348BadId(key)) return;
    var r = rawProps[key];
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    var typeId = (r.type === 'residential' || _pr348Type(r.type)) ? r.type : null;
    if (!typeId) return;
    if (r.owner !== 'group' && r.owner !== 'personal') return;
    var flId = _pr348BadId(r.flId) ? null : String(r.flId);
    /* 个人房产原账在场却对不上号：房子已不在名下，清掉不
     * 收租；原账整本不在场时先留着，免得读档顺序洗掉。 */
    if (flId && flAssets && !_pr348FlById(flId)) return;
    if (flId && seenFlIds[flId]) return; /* 同一处房子只认一条，防重复收租造钱 */
    if (r.owner === 'personal' && !flId) return; /* 个人房产必须挂原账 */
    if (r.owner === 'group' && flId) return; /* 集团房产不挂老板原账，防串账 */
    var typeDef = _pr348Type(typeId);
    var floorLimit = typeDef ? typeDef.floors : 1;
    var floors = [];
    if (Array.isArray(r.floors)) {
      r.floors.slice(0, floorLimit).forEach(function (f) {
        var cf = _pr348CleanFloor(f, today, typeId);
        if (cf) floors.push(cf);
      });
    }
    if (!floors.length) return;
    var status = ['持有', '出售中', '已售'].indexOf(r.status) >= 0 ? r.status : '持有';
    var buyDay = Math.round(_pr348Num(r.buyDay, 0, 100000, 0));
    if (buyDay < 1 || buyDay > today) return;
    var rec = {
      id: key, type: typeId, owner: r.owner, flId: flId,
      name: typeof r.name === 'string' && r.name ? String(r.name).slice(0, 40) : _pr348TypeLabel(typeId),
      city: typeof r.city === 'string' && r.city ? String(r.city).slice(0, 20) : null,
      buyDay: buyDay,
      valueYuan: flId ? null : Math.round(_pr348Num(r.valueYuan, 0,
        typeDef ? typeDef.priceYuan * 3 : 1e12, 0)),
      monthCostYuan: flId ? null : Math.round(_pr348Num(r.monthCostYuan, 0,
        typeDef ? typeDef.monthCostYuan * 3 : 10000000, 0)),
      status: status, floors: floors,
      condition: Math.round(_pr348Num(r.condition, 0, 100, 100)),
      arrearsYuan: Math.round(_pr348Num(r.arrearsYuan, 0, 1e10, 0)),
      rentDueYuan: Math.round(_pr348Num(r.rentDueYuan, 0, 1e10, 0)),
      nextUpkeepDay: (isFinite(+r.nextUpkeepDay) && Math.round(+r.nextUpkeepDay) >= 1)
        ? Math.round(+r.nextUpkeepDay) : null,
      listDay: null, sellDueDay: null, sellPriceYuan: null, mortgage: null,
    };
    if (!flId && !(rec.valueYuan > 0)) return; /* 没估值的集团房产不认 */
    if (status === '出售中' && !flId) {
      var ld = Math.round(_pr348Num(r.listDay, 0, 100000, 0));
      var sd = Math.round(_pr348Num(r.sellDueDay, 0, 100000, 0));
      var sp = Math.round(_pr348Num(r.sellPriceYuan, 0, typeDef ? typeDef.priceYuan * 3 : 1e12, 0));
      if (ld >= 1 && ld <= today && sd > ld && sp > 0) {
        rec.listDay = ld; rec.sellDueDay = sd; rec.sellPriceYuan = sp;
      } else rec.status = '持有';
    }
    var m = r.mortgage;
    if (m && typeof m === 'object' && !Array.isArray(m) &&
        typeof m.bankId === 'string' && m.bankId && !_pr348BadId(m.bankId)) {
      var mDay = Math.round(_pr348Num(m.day, 0, 100000, 0));
      var mAmt = Math.round(_pr348Num(m.amountYuan, 0, 1e12, 0));
      if (mDay >= 1 && mDay <= today && mAmt > 0) {
        rec.mortgage = { bankId: String(m.bankId).slice(0, 20), amountYuan: mAmt,
          day: mDay, appId: _pr348BadId(m.appId) ? null : String(m.appId).slice(0, 40) };
      }
    }
    if (flId) seenFlIds[flId] = true;
    var seqHit = /^pr348-(\d+)$/.exec(key);
    if (seqHit) maxSeq = Math.max(maxSeq, +seqHit[1]);
    if (flId) {
      var flSeqHit = /^fa-pr348-(\d+)$/.exec(flId);
      if (flSeqHit) maxSeq = Math.max(maxSeq, +flSeqHit[1]);
    }
    out.props[key] = rec;
  });
  out.seq = maxSeq;
  if (Array.isArray(st.relatedOpen)) {
    st.relatedOpen.slice(0, 100).forEach(function (x) {
      if (!x || typeof x !== 'object' || _pr348BadId(x.id)) return;
      var day = Math.round(_pr348Num(x.day, 0, 100000, 0));
      var due = Math.round(_pr348Num(x.dueDay, 0, 100000, 0));
      var amt = Math.round(_pr348Num(x.amountYuan, 0, 1e12, 0));
      if (day >= 1 && day <= today && due > day && amt > 0) {
        out.relatedOpen.push({ id: String(x.id), day: day, dueDay: due, amountYuan: amt });
      }
    });
  }
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) {
      return x && typeof x === 'object' && x.text && isFinite(+x.day) &&
        Math.round(+x.day) >= 1 && Math.round(+x.day) <= today;
    })
    .map(function (x) { return { day: Math.round(+x.day), text: String(x.text).slice(0, 420) }; })
    .sort(function (a, b) { return b.day - a.day; })
    .slice(0, PROPERTY348_PARAMS.logCap);
  return out;
}
function _pr348Peek() {
  if (!_pr348HasState()) return null;
  try { return _pr348Clean(JSON.parse(JSON.stringify(GAME.state.cross.property348))); }
  catch (e) { return null; }
}
function _pr348Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_pr348HasState()) GAME.state.cross.property348 = _pr348Blank();
  var cleaned = _pr348Clean(GAME.state.cross.property348);
  GAME.state.cross.property348 = cleaned;
  return cleaned;
}
function property348Restore(saved) {
  if (arguments.length === 0) return _pr348Peek();
  _pr348Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _pr348Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.property348 = cleaned;
  else delete GAME.state.cross.property348;
  return _pr348Peek();
}
function _pr348Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > PROPERTY348_PARAMS.logCap) st.log.length = PROPERTY348_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('房产', '创始人', text, '资产'); } catch (e) {}
}

/* ---------- 房产读数：自有记录 + 原账住宅派生，只读不落键 ---------- */
function _pr348ValueOf(rec) {
  if (rec.flId) {
    var a = _pr348FlById(rec.flId);
    return (a && isFinite(+a.valueC)) ? Math.round(+a.valueC / 100) : null;
  }
  return rec.valueYuan;
}
function _pr348MonthCostOf(rec) {
  if (rec.flId) {
    var a = _pr348FlById(rec.flId);
    return (a && isFinite(+a.monthCostC)) ? Math.round(+a.monthCostC / 100) : null;
  }
  return rec.monthCostYuan;
}
function _pr348StatusOf(rec) {
  if (rec.flId) {
    var a = _pr348FlById(rec.flId);
    if (!a) return '暂缺';
    return a.status === '租赁中' ? '租着用' : String(a.status || '持有');
  }
  return rec.status;
}
/* 全部房产清单：已建记录的在前，原账里还没经营过的住宅
 * 派生摆出（engaged 为假，只看不落键）。 */
function _pr348AllProps(peek) {
  var rows = [];
  var seenFl = {};
  if (peek) {
    Object.keys(peek.props).forEach(function (id) {
      var rec = peek.props[id];
      if (rec.flId) seenFl[rec.flId] = true;
      if (_pr348StatusOf(rec) === '已售' || _pr348StatusOf(rec) === '暂缺') return;
      rows.push({ rec: rec, engaged: true });
    });
  }
  var assets = _pr348FlAssets();
  if (assets) {
    assets.forEach(function (a) {
      if (!a || typeof a !== 'object' || a.kind !== 'house' || _pr348BadId(a.id)) return;
      if (seenFl[String(a.id)] || a.status === '已售') return;
      var typeId = _pr348FlTypeOf(a);
      rows.push({ engaged: false, rec: {
        id: 'fl:' + a.id, type: typeId, owner: 'personal', flId: String(a.id),
        name: String(a.name || '名下房产').slice(0, 40),
        city: a.city ? String(a.city).slice(0, 20) : null,
        buyDay: Math.round(_pr348Num(a.buyDay, 1, 100000, 1)),
        valueYuan: null, monthCostYuan: null, status: '持有',
        floors: _pr348FlFloors(a, typeId), condition: 100, arrearsYuan: 0, rentDueYuan: 0,
        nextUpkeepDay: null, listDay: null, sellDueDay: null,
        sellPriceYuan: null, mortgage: null,
      } });
    });
  }
  return rows;
}
function _pr348Find(peek, id) {
  if (_pr348BadId(id)) return null;
  var rows = _pr348AllProps(peek);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].rec.id) === String(id)) return rows[i];
  }
  return null;
}
function _pr348MarketRent(rec, floor) {
  var value = _pr348ValueOf(rec);
  var use = _pr348Use(floor.use);
  if (value == null || !use || !rec.floors.length) return null;
  var raw = value * use.yieldAnnual / rec.floors.length / 12;
  return Math.max(100, Math.round(raw / 100) * 100);
}
function _pr348TenantName(rec, floor, day) {
  var pools = {
    retail: ['巷口便利店', '优品杂货', '城市药房', '鲜果小站'],
    food: ['老街面馆', '巷子火锅', '晨光早餐', '川香小炒'],
    office: ['启明咨询', '恒信财税', '云帆设计', '致远律师事务所'],
    home: ['陈先生一家', '林女士', '周先生一家', '吴女士'],
    storage: ['顺达仓储', '邻里寄存', '同城配送站'],
  };
  var pool = pools[floor.use] || pools.retail;
  return pool[_pr348Hash(rec.id + ':' + floor.use + ':' + day) % pool.length];
}
function _pr348FloorView(rec, floor, idx) {
  var use = _pr348Use(floor.use);
  var market = _pr348MarketRent(rec, floor);
  var band, note;
  if (floor.tenant) {
    band = { label: '● 绿·出租中' };
    note = floor.tenant.name + '住着，每月租金 ' + _pr348Money(floor.tenant.rentYuan) +
      '，租约到' + _pr348Date(floor.tenant.endDay) + '，下次收租' +
      _pr348Date(floor.tenant.nextRentDay) + '。';
  } else if (floor.listing) {
    band = { label: '▲ 黄·招租中' };
    note = '要价每月 ' + _pr348Money(floor.listing.askYuan) + '，预计' +
      _pr348Date(floor.listing.readyDay) + '前后有租客签约。';
  } else {
    band = { label: '▲ 黄·空置' };
    note = market == null ? '周边行情还看不清，先把估值看清再定租金。'
      : '空着，周边同类每月约 ' + _pr348Money(market) + '，招租就能收钱。';
  }
  return { idx: idx, floorLabel: rec.type === 'complex' ? '份额' : ('第' + (idx + 1) + '层'),
    use: floor.use, useLabel: use ? use.label : floor.use,
    marketRentYuan: market, tenant: floor.tenant, listing: floor.listing,
    band: band, note: note };
}
function property348View() {
  var peek = _pr348Peek();
  var today = _pr348Day();
  var rows = _pr348AllProps(peek).map(function (row) {
    var rec = row.rec;
    var floors = rec.floors.map(function (f, i) { return _pr348FloorView(rec, f, i); });
    var rentIn = 0, vacant = 0;
    floors.forEach(function (f) {
      if (f.tenant) rentIn += f.tenant.rentYuan; else vacant++;
    });
    var status = _pr348StatusOf(rec);
    var band = rec.arrearsYuan > 0 ? { label: '■ 红·欠物业费' }
      : status === '出售中' ? { label: '▲ 黄·挂牌出售中' }
      : rentIn > 0 && vacant === 0 ? { label: '● 绿·全租出去了' }
      : rentIn > 0 ? { label: '● 绿·部分出租' }
      : { label: '▲ 黄·空置待租' };
    return { id: rec.id, type: rec.type, typeLabel: _pr348TypeLabel(rec.type),
      name: rec.name, city: rec.city, owner: rec.owner,
      ownerLabel: _pr348OwnerLabel(rec.owner), engaged: row.engaged,
      status: status, valueYuan: _pr348ValueOf(rec),
      monthCostYuan: _pr348MonthCostOf(rec), condition: rec.condition,
      arrearsYuan: rec.arrearsYuan, rentDueYuan: rec.rentDueYuan || 0, floors: floors, floorTotal: floors.length,
      vacantFloors: vacant, rentInYuan: rentIn, band: band,
      mortgage: rec.mortgage,
      hasMortgageDebt: !!(rec.flId && _pr348FlById(rec.flId) && _pr348FlById(rec.flId).mortgageDebtId),
      sellDueDay: rec.sellDueDay, sellPriceYuan: rec.sellPriceYuan,
      allowedUses: (PROPERTY348_ALLOWED[rec.type] || []).map(function (u) {
        var x = _pr348Use(u); return { id: u, label: x ? x.label : u };
      }) };
  });
  var groupValue = 0, personalValue = 0, rentIn = 0, upkeep = 0, vacant = 0;
  rows.forEach(function (r) {
    if (r.valueYuan != null && r.status !== '租着用') {
      if (r.owner === 'group') groupValue += r.valueYuan; else personalValue += r.valueYuan;
    }
    rentIn += r.rentInYuan; vacant += r.vacantFloors;
    if (r.owner === 'group' && r.monthCostYuan != null) upkeep += r.monthCostYuan;
  });
  var missing = [];
  if (!_pr348FlAssets()) missing.push('老板名下房产的账还没对上，先只看集团房产；到创始人房产页看过一回，个人房产就会列出来。');
  if (_pr348PersonalYuan() == null) missing.push('老板个人银行账户还没对上，个人买房与收租先办不了。');
  if (typeof bankApplyLoan !== 'function') missing.push('银行那边还没对上，抵押贷款先办不了。');
  return { dateTxt: _pr348Date(today), engaged: !!peek,
    catalog: PROPERTY348_TYPES.map(function (t) {
      return { id: t.id, label: t.label, priceYuan: t.priceYuan, floors: t.floors,
        areaSqm: t.areaSqm, monthCostYuan: t.monthCostYuan, desc: t.desc };
    }),
    uses: PROPERTY348_USES.map(function (u) { return { id: u.id, label: u.label }; }),
    props: rows,
    totals: { groupValueYuan: groupValue, personalValueYuan: personalValue,
      rentInYuan: rentIn, groupUpkeepYuan: upkeep, vacantFloors: vacant,
      propTotal: rows.length },
    groupCashYuan: _pr348GroupCash(), personalCashYuan: _pr348PersonalYuan(),
    missing: missing, msg: _pr348Msg,
    stats: peek ? peek.stats : _pr348Blank().stats,
    log: peek ? peek.log : [] };
}
function property348Kpis() {
  var v = property348View();
  return [
    ['名下房产', v.totals.propTotal + ' 处'],
    ['每月租金', v.totals.rentInYuan > 0 ? _pr348Money(v.totals.rentInYuan) : '还没租出去'],
    ['空置楼层', v.totals.vacantFloors + ' 层'],
    ['集团房产估值', v.totals.groupValueYuan > 0 ? _pr348Money(v.totals.groupValueYuan) : '暂无'],
  ];
}
function property348GroupAssetYuan() {
  return property348View().totals.groupValueYuan;
}

/* ---------- 写操作共用：先校验后建状态，拒绝零副作用 ---------- */
function _pr348Writable(id) {
  /* 返回 {peek, row}；row.rec 可能是派生记录，写时才落进状态。 */
  var peek = _pr348Peek();
  var row = _pr348Find(peek, id);
  return { peek: peek, row: row };
}
function _pr348CommitRec(st, rec) {
  st.props[rec.id] = rec;
  return rec;
}
function _pr348CheckUsable(row) {
  if (!row) return _pr348Reject('none', '没找到这处房产，先把房产看清再办。');
  var status = _pr348StatusOf(row.rec);
  if (status === '暂缺') return _pr348Reject('none', '这处房产的账还没对上，先把账看清再办。');
  if (status === '已售') return _pr348Reject('state', '这处房产已经卖出去了。');
  if (status === '租着用') return _pr348Reject('state', '这处房产是租着用的，不是自家的，不能拿来出租买卖。');
  return null;
}

/* ---------- 买一处新房产 ---------- */
function property348Buy(typeId, owner, opts) {
  opts = _pr348Opts(opts);
  var t = _pr348Type(typeId);
  if (!t) return _pr348Reject('none', '这类房产还没得买，换一类看看。');
  if (owner !== 'group' && owner !== 'personal') {
    return _pr348Reject('none', '先说清买到谁名下：集团，还是老板个人。');
  }
  var price = t.priceYuan;
  var cash = _pr348OwnerCash(owner);
  if (cash == null) {
    return _pr348Reject('none', owner === 'group'
      ? '集团现金账还没对上，先把账看清再买。' : '老板个人银行账户还没对上，先把账户看清再买。');
  }
  if (owner === 'personal' && !_pr348FlAssets()) {
    return _pr348Reject('none', '老板名下房产的账还没对上，先到创始人房产页看过一回再买个人房产。');
  }
  if (cash < price) {
    return _pr348Reject('cash', _pr348OwnerLabel(owner) + '的钱不够买「' + t.label +
      '」，要 ' + _pr348Money(price) + '，眼下只有 ' + _pr348Money(cash) + '。');
  }
  if (owner === 'group') {
    var gate = _pr348Gate(price, opts, '买下「' + t.label + '」');
    if (gate) return gate;
  }
  var today = _pr348Day();
  var st = _pr348Ensure();
  if (!st) { _pr348GateRollback(opts); return _pr348Reject('none', '账本还没摆好，先稍后再买。'); }
  var seq = st.seq + 1;
  var name = t.label + '·' + seq + '号';
  var why = '买下' + name + '（' + _pr348OwnerLabel(owner) + '）';
  var paid = owner === 'group'
    ? (function () {
        try {
          return !!(GAME.mut && GAME.mut.money && GAME.mut.money.spend(price, why,
            { acct: 'capex', bizRef: { type: 'property348', id: 'buy' + seq }, memo: why }));
        } catch (e) { return false; }
      })()
    : _pr348PersonalMove(-price, 'buy', why);
  if (!paid) { _pr348GateRollback(opts); return _pr348Reject('cash', '这笔钱划不出去，房子没买成。'); }
  _pr348GateCommit(opts);
  st.seq = Math.max(st.seq, seq);
  var rec = { id: 'pr348-' + seq, type: t.id, owner: owner, flId: null, name: name,
    city: typeof opts.city === 'string' && opts.city ? String(opts.city).slice(0, 20) : null,
    buyDay: today, valueYuan: price, monthCostYuan: t.monthCostYuan, status: '持有',
    floors: t.defaultUses.map(function (u) { return { use: u, tenant: null, listing: null }; }),
    condition: 100, arrearsYuan: 0, rentDueYuan: 0, nextUpkeepDay: today + 30,
    listDay: null, sellDueDay: null, sellPriceYuan: null, mortgage: null };
  if (owner === 'personal') {
    /* 登记进老板名下原账：净资产、每月物业费、估值涨跌都
     * 走原账，这里只管楼层与租客，不重复记一遍。 */
    var assets = _pr348FlAssets();
    var flId = 'fa-pr348-' + seq;
    assets.push({ id: flId, catalogId: 'prop348-' + t.id, kind: 'house', name: name,
      buyDay: today, buyPriceC: price * 100, valueC: price * 100,
      monthCostC: t.monthCostYuan * 100, status: '持有',
      note: '老板个人名下，出租收租进个人账户。', upgrades: 0,
      driftAnnual: 0.02, volDaily: 0.00004, sellDays: t.sellDays, rentC: 0,
      mortgageDebtId: null, listDay: null, sellDueDay: null, sellPriceC: null });
    rec.flId = flId; rec.valueYuan = null; rec.monthCostYuan = null;
  }
  _pr348CommitRec(st, rec);
  st.stats.buys++;
  var text = _pr348Date(today) + '，' + (owner === 'group' ? '集团' : '老板个人') +
    '花 ' + _pr348Money(price) + ' 买下' + name + '，共 ' + rec.floors.length +
    ' 层，空着等招租。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, name: name, priceYuan: price, owner: owner, msg: text };
}

/* ---------- 楼层用途规划 ---------- */
function property348PlanFloor(id, floorIdx, useId, opts) {
  opts = _pr348Opts(opts);
  var w = _pr348Writable(id);
  var bad = _pr348CheckUsable(w.row);
  if (bad) return bad;
  var rec = w.row.rec;
  var idx = Math.round(+floorIdx);
  if (!isFinite(idx) || idx < 0 || idx >= rec.floors.length) {
    return _pr348Reject('none', '没这一层，先把楼层看清再定用途。');
  }
  var use = _pr348Use(useId);
  var allowed = PROPERTY348_ALLOWED[rec.type] || [];
  if (!use || allowed.indexOf(useId) < 0) {
    return _pr348Reject('none', rec.type === 'complex'
      ? '综合体份额的用途由商场统一安排，自家改不了。'
      : '「' + _pr348TypeLabel(rec.type) + '」不能定成这个用途，换一个看看。');
  }
  var floor = rec.floors[idx];
  if (floor.tenant) return _pr348Reject('state', '这一层住着' + floor.tenant.name + '，租约没到期不能改用途。');
  if (floor.listing) return _pr348Reject('state', '这一层正在招租，先撤下招租再改用途。');
  if (floor.use === useId) return _pr348Reject('state', '这一层本来就是' + use.label + '用途，不用改。');
  if (_pr348StatusOf(rec) === '出售中') return _pr348Reject('state', '这处房产正在挂牌出售，先撤牌再改用途。');
  var cost = PROPERTY348_PARAMS.planFloorCost;
  var cash = _pr348OwnerCash(rec.owner);
  if (cash == null) return _pr348Reject('none', _pr348OwnerLabel(rec.owner) + '的账还没对上，先把账看清再改。');
  if (cash < cost) {
    return _pr348Reject('cash', '改一层用途要 ' + _pr348Money(cost) + ' 改造钱，' +
      _pr348OwnerLabel(rec.owner) + '眼下只有 ' + _pr348Money(cash) + '。');
  }
  var today = _pr348Day();
  var st = _pr348Ensure();
  if (!st) return _pr348Reject('none', '账本还没摆好，先稍后再改。');
  if (!_pr348OwnerPay(rec.owner, cost, rec.name + '第' + (idx + 1) + '层改' + use.label + '用途改造', rec.id, 'upgrade')) {
    return _pr348Reject('cash', '这笔改造钱划不出去，用途没改成。');
  }
  var live = st.props[rec.id] || _pr348CommitRec(st, JSON.parse(JSON.stringify(rec)));
  live.floors[idx].use = useId;
  var text = _pr348Date(today) + '，' + rec.name + '第' + (idx + 1) + '层改成' +
    use.label + '用途，花了 ' + _pr348Money(cost) + ' 改造钱，往后招' +
    use.tenantKind + '租客。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, floorIdx: idx, use: useId, costYuan: cost, msg: text };
}

/* ---------- 招租 / 续租 / 涨租 ---------- */
function property348LeaseOut(id, floorIdx, opts) {
  opts = _pr348Opts(opts);
  var w = _pr348Writable(id);
  var bad = _pr348CheckUsable(w.row);
  if (bad) return bad;
  var rec = w.row.rec;
  var idx = Math.round(+floorIdx);
  if (!isFinite(idx) || idx < 0 || idx >= rec.floors.length) {
    return _pr348Reject('none', '没这一层，先把楼层看清再招租。');
  }
  var floor = rec.floors[idx];
  if (floor.tenant) return _pr348Reject('state', '这一层已经租给' + floor.tenant.name + '了。');
  if (floor.listing) return _pr348Reject('state', '这一层已经在招租了，等租客上门。');
  if (_pr348StatusOf(rec) === '出售中') return _pr348Reject('state', '这处房产正在挂牌出售，先撤牌再招租。');
  var market = _pr348MarketRent(rec, floor);
  if (market == null) return _pr348Reject('none', '这处房产估值还没核清，租金定不准，先把估值看清再招租。');
  var ask = opts.rentYuan == null ? market : Math.round(+opts.rentYuan);
  if (!isFinite(ask) || ask <= 0 || ask > market * 3) {
    return _pr348Reject('none', '要价每月 ' + _pr348Money(isFinite(ask) ? ask : 0) +
      ' 太离谱，周边同类每月约 ' + _pr348Money(market) + '，把要价定实在些。');
  }
  var term = opts.termMonths == null ? 12 : Math.round(+opts.termMonths);
  if (!isFinite(term) || term < 6 || term > 36) {
    return _pr348Reject('none', '租期定在半年到三年之间，太短租客不安定、太长自家被绑住。');
  }
  var ratio = ask / market;
  var waitDays = ratio <= 1 ? 7 : ratio <= 1.1 ? 21 : ratio <= 1.25 ? 45 : 90;
  var today = _pr348Day();
  var st = _pr348Ensure();
  if (!st) return _pr348Reject('none', '账本还没摆好，先稍后再招租。');
  var live = st.props[rec.id] || _pr348CommitRec(st, JSON.parse(JSON.stringify(rec)));
  live.floors[idx].listing = { askYuan: ask, readyDay: today + waitDays, termMonths: term };
  var text = _pr348Date(today) + '，' + rec.name + '第' + (idx + 1) + '层挂出招租，每月要价 ' +
    _pr348Money(ask) + '（周边约 ' + _pr348Money(market) + '），预计' +
    _pr348Date(today + waitDays) + '前后签约。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, floorIdx: idx, askYuan: ask, marketRentYuan: market,
    readyDay: today + waitDays, readyDateTxt: _pr348Date(today + waitDays), msg: text };
}
function property348Renew(id, floorIdx, opts) {
  opts = _pr348Opts(opts);
  var w = _pr348Writable(id);
  var bad = _pr348CheckUsable(w.row);
  if (bad) return bad;
  var rec = w.row.rec;
  var idx = Math.round(+floorIdx);
  var floor = (isFinite(idx) && idx >= 0 && idx < rec.floors.length) ? rec.floors[idx] : null;
  if (!floor || !floor.tenant) return _pr348Reject('state', '这一层没有租客，谈不上续租，先招租。');
  var today = _pr348Day();
  if (floor.tenant.endDay - today > PROPERTY348_PARAMS.renewWindowDays) {
    return _pr348Reject('state', floor.tenant.name + '的租约到' + _pr348Date(floor.tenant.endDay) +
      '才到期，临到期前九十天再谈续租。');
  }
  var term = opts.termMonths == null ? 12 : Math.round(+opts.termMonths);
  if (!isFinite(term) || term < 6 || term > 36) {
    return _pr348Reject('none', '续租期定在半年到三年之间。');
  }
  var st = _pr348Ensure();
  if (!st) return _pr348Reject('none', '账本还没摆好，先稍后再续租。');
  var live = st.props[rec.id];
  var tenant = live.floors[idx].tenant;
  tenant.endDay = Math.max(tenant.endDay, today) + term * 30;
  var text = _pr348Date(today) + '，' + rec.name + '第' + (idx + 1) + '层的' + tenant.name +
    '续租 ' + term + ' 个月，每月租金照旧 ' + _pr348Money(tenant.rentYuan) +
    '，租约到' + _pr348Date(tenant.endDay) + '。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, floorIdx: idx, endDay: tenant.endDay,
    endDateTxt: _pr348Date(tenant.endDay), msg: text };
}
function property348RaiseRent(id, floorIdx, pct, opts) {
  opts = _pr348Opts(opts);
  var w = _pr348Writable(id);
  var bad = _pr348CheckUsable(w.row);
  if (bad) return bad;
  var rec = w.row.rec;
  var idx = Math.round(+floorIdx);
  var floor = (isFinite(idx) && idx >= 0 && idx < rec.floors.length) ? rec.floors[idx] : null;
  if (!floor || !floor.tenant) return _pr348Reject('state', '这一层没有租客，没法谈涨租。');
  var p = +pct;
  if (!isFinite(p) || p <= 0 || p > 30) {
    return _pr348Reject('none', '涨幅写清百分数，一次谈涨三成以内。');
  }
  var today = _pr348Day();
  var tenant = floor.tenant;
  if (tenant.lastRaiseDay != null &&
      today - tenant.lastRaiseDay < PROPERTY348_PARAMS.raiseCooldownDays) {
    return _pr348Reject('state', tenant.name + '上次涨租是' + _pr348Date(tenant.lastRaiseDay) +
      '，半年内只谈一次，' + _pr348Date(tenant.lastRaiseDay + PROPERTY348_PARAMS.raiseCooldownDays) + '后再谈。');
  }
  var st = _pr348Ensure();
  if (!st) return _pr348Reject('none', '账本还没摆好，先稍后再谈。');
  var live = st.props[rec.id];
  var lt = live.floors[idx].tenant;
  if (p > PROPERTY348_PARAMS.raiseLeavePct) {
    var leftName = lt.name, oldRent = lt.rentYuan;
    live.floors[idx].tenant = null;
    var leftText = _pr348Date(today) + '，' + rec.name + '第' + (idx + 1) + '层要涨租 ' +
      p + '%，' + leftName + '嫌涨太狠，退租搬走了，这一层空了出来（原每月 ' +
      _pr348Money(oldRent) + '）。';
    _pr348Log(st, today, leftText);
    _pr348Msg = '';
    return { ok: true, id: rec.id, floorIdx: idx, left: true, tenantName: leftName, msg: leftText };
  }
  lt.rentYuan = Math.round(lt.rentYuan * (1 + p / 100) / 10) * 10;
  lt.lastRaiseDay = today;
  var text = _pr348Date(today) + '，' + rec.name + '第' + (idx + 1) + '层的' + lt.name +
    '同意涨租 ' + p + '%，每月租金涨到 ' + _pr348Money(lt.rentYuan) + '，下次收租起按新价。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, floorIdx: idx, left: false, rentYuan: lt.rentYuan, msg: text };
}

/* ---------- 物业维修：付清欠费、修好房子 ---------- */
function property348Repair(id, opts) {
  opts = _pr348Opts(opts);
  var w = _pr348Writable(id);
  var bad = _pr348CheckUsable(w.row);
  if (bad) return bad;
  var rec = w.row.rec;
  var value = _pr348ValueOf(rec);
  if (value == null) return _pr348Reject('none', '这处房产估值还没核清，维修钱算不准。');
  var fixCost = rec.condition >= 100 ? 0
    : Math.max(1000, Math.round((100 - rec.condition) * value * 0.0002 / 100) * 100);
  var cost = rec.arrearsYuan + fixCost;
  if (cost <= 0) return _pr348Reject('state', rec.name + '状况好好的，物业费也没欠，不用修。');
  var cash = _pr348OwnerCash(rec.owner);
  if (cash == null) return _pr348Reject('none', _pr348OwnerLabel(rec.owner) + '的账还没对上，先把账看清再修。');
  if (cash < cost) {
    return _pr348Reject('cash', '维修加付清欠费要 ' + _pr348Money(cost) + '，' +
      _pr348OwnerLabel(rec.owner) + '眼下只有 ' + _pr348Money(cash) + '。');
  }
  var today = _pr348Day();
  var st = _pr348Ensure();
  if (!st) return _pr348Reject('none', '账本还没摆好，先稍后再修。');
  if (!_pr348OwnerPay(rec.owner, cost, rec.name + '物业维修与付清欠费', rec.id, 'upkeep')) {
    return _pr348Reject('cash', '这笔维修钱划不出去，房子没修成。');
  }
  var live = st.props[rec.id] || _pr348CommitRec(st, JSON.parse(JSON.stringify(rec)));
  live.arrearsYuan = 0;
  live.condition = 100;
  st.stats.upkeepPaidYuan += cost;
  var text = _pr348Date(today) + '，' + rec.name + '修好了，花了 ' + _pr348Money(cost) +
    (fixCost > 0 && rec.arrearsYuan > 0 ? '（含付清欠的物业费 ' + _pr348Money(rec.arrearsYuan) + '）' : '') +
    '，房子状况恢复如新。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, costYuan: cost, msg: text };
}

/* ---------- 出售：个人房产交回原路，集团房产挂牌/急售 ---------- */
function _pr348MortgageActive(rec) {
  if (!rec.mortgage) return false;
  try {
    var bank = GAME.state.bank;
    if (bank && typeof bank === 'object') {
      var tag = 'property348:' + rec.id;
      var apps = Array.isArray(bank.applications) ? bank.applications : [];
      var loans = Array.isArray(bank.bankLoans) ? bank.bankLoans : [];
      var loanHit = loans.some(function (ln) {
        return ln && ln.collateral && ln.collateral.type === tag &&
          (ln.status === 'active' || ln.status === 'overdue') && +ln.balance > 0;
      });
      if (loanHit) return true;
      if (rec.mortgage.appId) {
        var app = null;
        apps.forEach(function (a) {
          if (a && String(a.id) === String(rec.mortgage.appId)) app = a;
        });
        if (app) {
          if (app.status === '已取消' || app.status === '已拒绝') return false;
          if (app.status === '已放款') return false; /* 放款后只认上面那笔贷款，还清即解押 */
          return true;
        }
        /* 按申请号查无此押：递交后三天内先当在途，过了作废 */
        return _pr348Day() - rec.mortgage.day <= 3;
      }
      var hit = apps.some(function (a) {
        return a && a.collateral && a.collateral.type === tag &&
          a.status !== '已拒绝' && a.status !== '已取消' && a.status !== '已放款';
      });
      if (hit) return true;
      if (_pr348Day() - rec.mortgage.day > 3) return false;
    }
  } catch (e) {}
  return true;
}
function property348Sell(id, opts) {
  opts = _pr348Opts(opts);
  var w = _pr348Writable(id);
  var bad = _pr348CheckUsable(w.row);
  if (bad) return bad;
  var rec = w.row.rec;
  if (_pr348MortgageActive(rec)) {
    return _pr348Reject('state', rec.name + '还押在银行，先把抵押贷款还清再卖。');
  }
  if (rec.arrearsYuan > 0) {
    return _pr348Reject('state', rec.name + '还欠着物业费 ' + _pr348Money(rec.arrearsYuan) + '，先付清再卖。');
  }
  var today = _pr348Day();
  if (rec.flId) {
    if (typeof fdrSell !== 'function') {
      return _pr348Reject('none', '这边先卖不了老板个人的房子，先到创始人房产页卖这处房子。');
    }
    var r = null;
    try { r = fdrSell(rec.flId, { urgent: !!opts.urgent }); } catch (e) { r = null; }
    if (!r || !r.ok) {
      return _pr348Reject('state', (r && r.reason) ? String(r.reason) + '。' : '这处房子眼下卖不了。');
    }
    var st0 = _pr348Ensure();
    if (st0) {
      if (opts.urgent) {
        var live0 = st0.props[rec.id];
        if (live0) { live0.status = '已售'; live0.floors.forEach(function (f) { f.tenant = null; f.listing = null; }); }
        st0.stats.sales++;
      }
      _pr348Log(st0, today, _pr348Date(today) + '，' + rec.name +
        (opts.urgent ? '急售成交，钱进了老板个人账户。' : '挂牌出售，等买家接手。'));
    }
    _pr348Msg = '';
    return { ok: true, id: rec.id, urgent: !!opts.urgent,
      proceedsYuan: r.proceedsYuan || null, priceYuan: r.priceYuan || null,
      msg: String(r.note || '办好了。') };
  }
  if (rec.status === '出售中' && !opts.urgent) {
    return _pr348Reject('state', rec.name + '已经挂牌出售了，等买家接手。');
  }
  var value = _pr348ValueOf(rec);
  if (value == null || !(value > 0)) return _pr348Reject('none', '这处房产估值还没核清，卖价定不准。');
  var st = _pr348Ensure();
  if (!st) return _pr348Reject('none', '账本还没摆好，先稍后再卖。');
  var live = st.props[rec.id];
  if (opts.urgent) {
    var proceeds = Math.round(value * PROPERTY348_PARAMS.urgentFactor);
    if (!_pr348OwnerReceive(rec.owner, proceeds, '急售' + rec.name, rec.id, 'sell')) {
      return _pr348Reject('none', '卖房的钱进不了账，房子没卖成。');
    }
    live.status = '已售'; live.listDay = null; live.sellDueDay = null; live.sellPriceYuan = null;
    live.floors.forEach(function (f) { f.tenant = null; f.listing = null; });
    st.stats.sales++;
    var urgentText = _pr348Date(today) + '，' + rec.name + '急售成交，到手 ' +
      _pr348Money(proceeds) + ' 进了' + (rec.owner === 'group' ? '集团现金' : '老板个人账户') +
      '，比慢慢卖少拿了些。';
    _pr348Log(st, today, urgentText);
    _pr348Msg = '';
    return { ok: true, id: rec.id, urgent: true, proceedsYuan: proceeds, msg: urgentText };
  }
  var t = _pr348Type(rec.type);
  var sellDays = t ? t.sellDays : 60;
  var factor = PROPERTY348_PARAMS.listFactorMin +
    (_pr348Hash(rec.id + ':' + today) % 7) / 100;
  live.status = '出售中';
  live.floors.forEach(function (f) { f.listing = null; });
  live.listDay = today;
  live.sellDueDay = today + sellDays;
  live.sellPriceYuan = Math.round(value * factor);
  var text = _pr348Date(today) + '，' + rec.name + '挂牌出售，挂牌价 ' +
    _pr348Money(live.sellPriceYuan) + '，行情好的话' + _pr348Date(live.sellDueDay) + '前后成交。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, urgent: false, priceYuan: live.sellPriceYuan,
    sellDueDay: live.sellDueDay, msg: text };
}
function property348CancelSell(id) {
  var w = _pr348Writable(id);
  var bad = _pr348CheckUsable(w.row);
  if (bad) return bad;
  var rec = w.row.rec;
  var today = _pr348Day();
  if (rec.flId) {
    if (typeof fdrCancelSell !== 'function') {
      return _pr348Reject('none', '这边先撤不了牌，先到创始人房产页撤牌。');
    }
    var r = null;
    try { r = fdrCancelSell(rec.flId); } catch (e) { r = null; }
    if (!r || !r.ok) {
      return _pr348Reject('state', (r && r.reason) ? String(r.reason) + '。' : '这处房子没在挂牌出售。');
    }
    _pr348Msg = '';
    return { ok: true, id: rec.id, msg: String(r.note || '撤牌了。') };
  }
  if (rec.status !== '出售中') return _pr348Reject('state', rec.name + '没在挂牌出售。');
  var st = _pr348Ensure();
  if (!st) return _pr348Reject('none', '账本还没摆好，先稍后再撤牌。');
  var live = st.props[rec.id];
  live.status = '持有'; live.listDay = null; live.sellDueDay = null; live.sellPriceYuan = null;
  var text = _pr348Date(today) + '，' + rec.name + '撤牌了，不卖了，还是自家的。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, msg: text };
}

/* ---------- 抵押：走银行授信账，不另造借贷 ---------- */
function property348Mortgage(id, opts) {
  opts = _pr348Opts(opts);
  var w = _pr348Writable(id);
  var bad = _pr348CheckUsable(w.row);
  if (bad) return bad;
  var rec = w.row.rec;
  if (rec.owner !== 'group') {
    return _pr348Reject('state', rec.name + '在老板个人名下，银行授信是集团的账；先把房子转到集团名下再抵押。');
  }
  if (_pr348StatusOf(rec) === '出售中') return _pr348Reject('state', rec.name + '正在挂牌出售，先撤牌再抵押。');
  if (_pr348MortgageActive(rec)) {
    return _pr348Reject('state', rec.name + '已经押在银行了，一处房子不能押两回。');
  }
  if (typeof bankApplyLoan !== 'function') {
    return _pr348Reject('none', '银行那边还没对上，抵押贷款先办不了。');
  }
  var value = _pr348ValueOf(rec);
  if (value == null || !(value > 0)) return _pr348Reject('none', '这处房产估值还没核清，银行核不了抵押额度。');
  var cap = Math.floor(value * PROPERTY348_PARAMS.mortgageCapRatio);
  var amount = opts.amountYuan == null ? Math.floor(cap * 0.8) : Math.round(+opts.amountYuan);
  if (!isFinite(amount) || amount <= 0) return _pr348Reject('none', '先写清想贷多少。');
  if (amount > cap) {
    return _pr348Reject('none', '抵押贷款至多估值六成，' + rec.name + '估值 ' +
      _pr348Money(value) + '，至多贷 ' + _pr348Money(cap) + '。');
  }
  var bankId = typeof opts.bankId === 'string' && opts.bankId ? opts.bankId : null;
  if (!bankId) {
    try { bankId = GAME.state.bank && GAME.state.bank.mainBankId ? String(GAME.state.bank.mainBankId) : null; }
    catch (e) { bankId = null; }
  }
  if (!bankId || _pr348BadId(bankId)) {
    return _pr348Reject('none', '先选一家往来银行，再申请抵押贷款。');
  }
  var termDays = opts.termDays == null ? 1095 : Math.round(+opts.termDays);
  if (!isFinite(termDays) || termDays < 365 || termDays > 1095) {
    return _pr348Reject('none', '抵押贷款期限定在一年到三年之间。');
  }
  var gate = _pr348Gate(amount, opts, '拿' + rec.name + '抵押贷款 ' + _pr348Money(amount));
  if (gate) return gate;
  var st = _pr348Ensure();
  if (!st) { _pr348GateRollback(opts); return _pr348Reject('none', '账本还没摆好，先稍后再抵押。'); }
  var r = null;
  try {
    r = bankApplyLoan(bankId, 'mortgage', amount, 'fixed', termDays,
      { collateralValue: value, collateralType: 'property348:' + rec.id });
  } catch (e) { r = null; }
  if (!r || !r.ok) {
    _pr348GateRollback(opts);
    return _pr348Reject('state', (r && r.reason) ? String(r.reason) + '。' : '银行没受理这笔抵押贷款。');
  }
  _pr348GateCommit(opts);
  var today = _pr348Day();
  var live = st.props[rec.id];
  live.mortgage = { bankId: bankId, amountYuan: amount, day: today,
    appId: r.application && r.application.id ? String(r.application.id) : null };
  st.stats.mortgages++;
  var bankName = bankId;
  try {
    if (typeof bankById === 'function') {
      var prof = bankById(bankId);
      if (prof && prof.name) bankName = String(prof.name);
    }
  } catch (e) {}
  var text = _pr348Date(today) + '，拿' + rec.name + '（估值 ' + _pr348Money(value) +
    '）向' + bankName + '申请抵押贷款 ' + _pr348Money(amount) + '，银行正在审批，批下来钱进集团现金、往后按银行账还款。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, bankId: bankId, amountYuan: amount,
    approveDays: r.approveDays || null, msg: text };
}

/* ---------- 集团与个人互转：公平价成交 + 关联审查备案 ---------- */
function property348Transfer(id, toOwner, opts) {
  opts = _pr348Opts(opts);
  var w = _pr348Writable(id);
  var bad = _pr348CheckUsable(w.row);
  if (bad) return bad;
  var rec = w.row.rec;
  if (toOwner !== 'group' && toOwner !== 'personal') {
    return _pr348Reject('none', '先说清转到谁名下：集团，还是老板个人。');
  }
  if (toOwner === rec.owner) {
    return _pr348Reject('state', rec.name + '本来就在' + _pr348OwnerLabel(toOwner) + '，不用转。');
  }
  if (_pr348StatusOf(rec) === '出售中') return _pr348Reject('state', rec.name + '正在挂牌出售，先撤牌再互转。');
  if (_pr348MortgageActive(rec)) return _pr348Reject('state', rec.name + '还押在银行，先还清抵押贷款再互转。');
  if (rec.flId) {
    var flAsset0 = _pr348FlById(rec.flId);
    if (flAsset0 && flAsset0.mortgageDebtId) {
      return _pr348Reject('state', rec.name + '还背着房贷，先把房贷还清再互转，免得债跟房分了家。');
    }
  }
  if (rec.arrearsYuan > 0) {
    return _pr348Reject('state', rec.name + '还欠着物业费 ' + _pr348Money(rec.arrearsYuan) + '，先付清再互转。');
  }
  var value = _pr348ValueOf(rec);
  if (value == null || !(value > 0)) return _pr348Reject('none', '这处房产估值还没核清，公平价定不准，不能白转。');
  if (toOwner === 'personal' && !_pr348FlAssets()) {
    return _pr348Reject('none', '老板名下房产的账还没对上，先到创始人房产页看过一回再转到个人名下。');
  }
  var buyerCash = _pr348OwnerCash(toOwner);
  if (buyerCash == null) {
    return _pr348Reject('none', _pr348OwnerLabel(toOwner) + '的账还没对上，先把账看清再互转。');
  }
  if (buyerCash < value) {
    return _pr348Reject('cash', '互转按估值 ' + _pr348Money(value) + ' 公平价成交，' +
      _pr348OwnerLabel(toOwner) + '眼下只有 ' + _pr348Money(buyerCash) + '，付不起就不能白拿。');
  }
  if (toOwner === 'group') {
    var gate = _pr348Gate(value, opts, '集团接手' + rec.name);
    if (gate) return gate;
  }
  var today = _pr348Day();
  var st = _pr348Ensure();
  if (!st) { _pr348GateRollback(opts); return _pr348Reject('none', '账本还没摆好，先稍后再互转。'); }
  var why = rec.name + '公私互转（估值公平价）';
  if (!_pr348OwnerPay(toOwner, value, why, rec.id, 'buy')) {
    _pr348GateRollback(opts);
    return _pr348Reject('cash', '买方的钱划不出去，互转没办成。');
  }
  if (!_pr348OwnerReceive(rec.owner, value, why, rec.id, 'sell')) {
    /* 卖方收不进账就把买方的钱退回，不留半截账 */
    _pr348OwnerReceive(toOwner, value, why + '退回', rec.id, 'other');
    _pr348GateRollback(opts);
    return _pr348Reject('none', '卖方账户收不进这笔钱，互转没办成，钱已退回。');
  }
  _pr348GateCommit(opts);
  var live = st.props[rec.id] || _pr348CommitRec(st, JSON.parse(JSON.stringify(rec)));
  var monthCost = _pr348MonthCostOf(rec);
  if (toOwner === 'group') {
    var asset = _pr348FlById(live.flId);
    if (asset) { asset.status = '已售'; asset.note = '已按估值转到集团名下，集团真金白银付了款。'; }
    live.flId = null;
    live.valueYuan = value;
    live.monthCostYuan = monthCost == null ? 0 : monthCost;
    live.nextUpkeepDay = today + 30;
  } else {
    var assets = _pr348FlAssets();
    var seq = ++st.seq;
    var flId = 'fa-pr348-' + seq;
    assets.push({ id: flId, catalogId: 'prop348-' + live.type, kind: 'house',
      name: live.name, buyDay: today, buyPriceC: value * 100, valueC: value * 100,
      monthCostC: (monthCost || 0) * 100, status: '持有',
      note: '老板个人名下，出租收租进个人账户。', upgrades: 0,
      driftAnnual: 0.02, volDaily: 0.00004,
      sellDays: (_pr348Type(live.type) || {}).sellDays || 60, rentC: 0,
      mortgageDebtId: null, listDay: null, sellDueDay: null, sellPriceC: null });
    live.flId = flId;
    live.valueYuan = null;
    live.monthCostYuan = null;
    live.nextUpkeepDay = null;
  }
  live.owner = toOwner;
  st.stats.transfers++;
  /* 关联交易审查备案：留痕十四天，价格即估值、核对无误
   * 后由逐日落账了结；不是挪用，不另罚。 */
  var reviewId = 'pr348-rel-' + (++st.seq);
  st.relatedOpen.push({ id: reviewId, day: today,
    dueDay: today + PROPERTY348_PARAMS.relatedReviewDays, amountYuan: value });
  try {
    var fl = GAME.state.founderLife;
    if (fl && Array.isArray(fl.relatedWarnings)) {
      fl.relatedWarnings.push({ day: today, amountYuan: value, status: '审查中',
        dueDay: today + PROPERTY348_PARAMS.relatedReviewDays,
        note: rec.name + '在集团与老板个人之间互转，按估值 ' + _pr348Money(value) + ' 成交',
        reviewId: reviewId });
    }
  } catch (e) {}
  var text = _pr348Date(today) + '，' + rec.name + '按估值 ' + _pr348Money(value) +
    ' 从' + _pr348OwnerLabel(rec.owner) + '转到' + _pr348OwnerLabel(toOwner) +
    '，买方真付了款，关联交易审查备案十四天，租客照旧住着。';
  _pr348Log(st, today, text);
  _pr348Msg = '';
  return { ok: true, id: rec.id, toOwner: toOwner, priceYuan: value, msg: text };
}

/* ---------- 逐日落账：签约、收租、到期、物业费、挂牌成交 ---------- */
function property348Tick() {
  if (!_pr348HasState()) return { ok: true, changed: 0 };
  var st = _pr348Ensure();
  if (!st) return { ok: true, changed: 0 };
  var today = _pr348Day();
  var changed = 0;
  Object.keys(st.props).forEach(function (id) {
    var rec = st.props[id];
    if (rec.status === '已售') return;
    var status = _pr348StatusOf(rec);
    if (status === '已售' || status === '暂缺' || status === '租着用') {
      rec.floors.forEach(function (f) { f.tenant = null; f.listing = null; });
      return;
    }
    rec.floors.forEach(function (floor, idx) {
      /* 招租签约：到日子租客上门，先收首月租金 */
      if (floor.listing && floor.listing.readyDay <= today) {
        var ask = floor.listing.askYuan;
        var term = floor.listing.termMonths;
        var name = _pr348TenantName(rec, floor, floor.listing.readyDay);
        floor.listing = null;
        floor.tenant = { name: name, rentYuan: ask, startDay: today,
          endDay: today + term * 30, nextRentDay: today + 30, lastRaiseDay: null };
        var gotFirst = _pr348OwnerReceive(rec.owner, ask, rec.name + '第' + (idx + 1) + '层首月租金（' + name + '）', rec.id, 'rent');
        st.stats.leases++;
        if (gotFirst) { st.stats.rentCollectedYuan += ask; rec.rentDueYuan = 0; }
        else {
          /* 首月没进账：收租日退回今天，下回落账再收，应收记明 */
          floor.tenant.nextRentDay = today;
          rec.rentDueYuan = ask;
        }
        changed++;
        _pr348Log(st, today, _pr348Date(today) + '，' + rec.name + '第' + (idx + 1) +
          '层租出去了，租客是' + name + '，每月租金 ' + _pr348Money(ask) +
          (gotFirst
            ? '，首月租金已进' + (rec.owner === 'group' ? '集团现金' : '老板个人账户')
            : '，首月租金还没进账，先记着应收，下回再收') +
          '，租约到' + _pr348Date(floor.tenant.endDay) + '。');
      }
      /* 每月收租：只进房东那一处现金账，快进逐日不重收 */
      var tenant = floor.tenant;
      if (tenant) {
        var guard = 0;
        /* 首月签约时已收，往后每三十天收一回，到期那天不再多收一月 */
        while (tenant.nextRentDay <= today && tenant.nextRentDay < tenant.endDay && guard++ < 60) {
          if (!_pr348OwnerReceive(rec.owner, tenant.rentYuan,
            rec.name + '第' + (idx + 1) + '层租金（' + tenant.name + '）', rec.id, 'rent')) {
            rec.rentDueYuan = tenant.rentYuan; /* 没进账不推进收租日，下回再收 */
            break;
          }
          st.stats.rentCollectedYuan += tenant.rentYuan;
          rec.rentDueYuan = 0;
          tenant.nextRentDay += 30;
          changed++;
        }
        if (today > tenant.endDay) {
          _pr348Log(st, today, _pr348Date(today) + '，' + rec.name + '第' + (idx + 1) +
            '层的' + tenant.name + '租约到期搬走了，这一层空了出来，等招租。');
          floor.tenant = null;
          changed++;
        }
      }
    });
    /* 集团房产物业费逐月真扣；个人房产随家里开销走，不重扣 */
    if (rec.owner === 'group' && (rec.status === '持有' || rec.status === '出售中') && rec.nextUpkeepDay != null) {
      var guard2 = 0;
      while (rec.nextUpkeepDay <= today && guard2++ < 60) {
        var cost = rec.monthCostYuan || 0;
        if (cost > 0) {
          if (_pr348GroupSpend(cost, rec.name + '物业费与运营成本', rec.id)) {
            st.stats.upkeepPaidYuan += cost;
          } else {
            rec.arrearsYuan += cost;
            rec.condition = Math.max(0, rec.condition - 10);
            _pr348Log(st, today, _pr348Date(today) + '，集团现金不够付' + rec.name +
              '的物业费 ' + _pr348Money(cost) + '，先欠着，房子状况变差，尽快维修付清。');
          }
          changed++;
        }
        rec.nextUpkeepDay += 30;
      }
    }
    /* 挂牌到期成交（集团房产；个人房产成交走原账那条路） */
    if (!rec.flId && rec.status === '出售中' && rec.sellDueDay != null && rec.sellDueDay <= today) {
      var proceeds = rec.sellPriceYuan || 0;
      var arrearsSettle = Math.min(rec.arrearsYuan || 0, proceeds);
      var netProceeds = proceeds - arrearsSettle;
      if (proceeds > 0 && _pr348OwnerReceive(rec.owner, netProceeds, '出售' + rec.name, rec.id, 'sell')) {
        rec.arrearsYuan = 0;
        rec.status = '已售';
        rec.listDay = null; rec.sellDueDay = null; rec.sellPriceYuan = null;
        rec.floors.forEach(function (f) { f.tenant = null; f.listing = null; });
        st.stats.sales++;
        changed++;
        _pr348Log(st, today, _pr348Date(today) + '，' + rec.name + '卖出去了，到手 ' +
          _pr348Money(netProceeds) + ' 进了集团现金' +
          (arrearsSettle > 0 ? '（欠的物业费 ' + _pr348Money(arrearsSettle) + ' 已在成交时结清）' : '') + '。');
      }
    }
  });
  /* 关联审查备案到期了结 */
  if (st.relatedOpen.length) {
    var still = [];
    st.relatedOpen.forEach(function (x) {
      if (x.dueDay <= today) {
        changed++;
        try {
          var fl = GAME.state.founderLife;
          if (fl && Array.isArray(fl.relatedWarnings)) {
            fl.relatedWarnings.forEach(function (w) {
              if (w && w.reviewId === x.id && w.status === '审查中') w.status = '已处理';
            });
          }
        } catch (e) {}
        _pr348Log(st, today, _pr348Date(today) + '，一笔 ' + _pr348Money(x.amountYuan) +
          ' 的公私互转关联审查核对无误，了结了。');
      } else still.push(x);
    });
    st.relatedOpen = still;
  }
  return { ok: true, changed: changed };
}

/* ---------- 界面卡 ---------- */
function _pr348BtnStyle() {
  return 'min-height:44px;padding:8px 14px;border-radius:10px;font-weight:800;cursor:pointer';
}
function _pr348SelStyle() {
  return 'min-height:44px;padding:6px 10px;border-radius:10px;font-weight:700;max-width:100%';
}
function property348CardHTML() {
  var v = property348View();
  var btn = _pr348BtnStyle(), sel = _pr348SelStyle();
  var html = '<div class="property348-card" id="property348Card" style="border:1px solid var(--line,#ddd);border-radius:14px;padding:14px;margin:10px 0">' +
    '<div style="font-size:16px;font-weight:900">名下房产 · 出租与买卖</div>' +
    '<div style="font-size:12.5px;font-weight:700;line-height:1.8">' + _pr348Esc(v.dateTxt) +
    ' · 共 ' + v.totals.propTotal + ' 处房产，每月租金 ' +
    (v.totals.rentInYuan > 0 ? _pr348Money(v.totals.rentInYuan) : '还没租出去') +
    '，空置 ' + v.totals.vacantFloors + ' 层。集团房产估值 ' +
    _pr348Money(v.totals.groupValueYuan) + '，老板个人房产估值 ' +
    _pr348Money(v.totals.personalValueYuan) + '，两本账分开算。</div>';
  if (v.msg) {
    html += '<div class="property348-msg" role="status" aria-live="polite" style="font-size:12.5px;font-weight:800;line-height:1.8">' +
      _pr348Esc(v.msg) + '</div>';
  }
  v.missing.forEach(function (m) {
    html += '<div style="font-size:12.5px;font-weight:700;line-height:1.8">○ ' +
      _pr348Esc(m) + '</div>';
  });
  html += '<div style="margin-top:10px"><div style="font-size:13px;font-weight:900">再买一处</div>' +
    '<div style="font-size:12px;font-weight:700;line-height:1.8">挑一类、说清买到谁名下，点买下前会再跟你核对房名和价钱。</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px">' +
    '<select id="pr348Catalog" aria-label="挑一类房产" style="' + sel + '">' +
    v.catalog.map(function (c) {
      return '<option value="' + _pr348Esc(c.id) + '">' + _pr348Esc(c.label) + ' · ' +
        _pr348Money(c.priceYuan) + ' · ' + c.floors + '层 · 每月物业 ' +
        _pr348Money(c.monthCostYuan) + '</option>';
    }).join('') + '</select>' +
    '<select id="pr348Owner" aria-label="买到谁名下" style="' + sel + '">' +
    '<option value="group">买到集团名下</option>' +
    '<option value="personal">买到老板个人名下</option></select>' +
    '<button class="actBtn property348-btn" data-property348-buy="1" style="' + btn + '">买下这一处</button>' +
    '</div><div style="font-size:12px;font-weight:700;line-height:1.8">' +
    v.catalog.map(function (c) { return _pr348Esc(c.label) + '：' + _pr348Esc(c.desc); }).join(' ') +
    '集团的钱买集团的房，老板的钱买老板的房，不混账。</div></div>';
  html += '<div style="margin-top:12px"><div style="font-size:13px;font-weight:900">手里的房产</div>';
  if (!v.props.length) {
    html += '<div style="font-size:12.5px;font-weight:700;line-height:1.8">手里还没有房产。就在上面「再买一处」挑一处整栋或商铺，买下后逐层招租收租。</div>';
  }
  v.props.forEach(function (p) {
    var pid = _pr348Esc(String(p.id));
    var dis = function (cond, why) {
      return cond ? ' disabled title="' + _pr348Esc(why) + '" aria-label="' + _pr348Esc(why) + '"' : '';
    };
    html += '<div class="property348-prop" data-property348-prop="' + pid + '" style="border-top:1px solid var(--line,#eee);padding:10px 0">' +
      '<div style="font-size:13.5px;font-weight:900">' + _pr348Esc(p.band.label) + ' · ' +
      _pr348Esc(p.name) + '（' + _pr348Esc(p.typeLabel) + '，' + _pr348Esc(p.ownerLabel) + '）</div>' +
      '<div style="font-size:12.5px;font-weight:700;line-height:1.8">估值 ' +
      (p.valueYuan == null ? '还没核清' : _pr348Money(p.valueYuan)) + '，每月物业 ' +
      (p.monthCostYuan == null ? '还没核清' : _pr348Money(p.monthCostYuan)) +
      (p.owner === 'personal' ? '（随家里每月开销一起付）' : '（从集团现金逐月扣，挂牌期间也照扣）') +
      '，每月租金 ' + (p.rentInYuan > 0 ? _pr348Money(p.rentInYuan) : '还没租出去') +
      '，房子状况 ' + p.condition + ' 分' +
      (p.arrearsYuan > 0 ? '，欠物业费 ' + _pr348Money(p.arrearsYuan) : '') +
      (p.rentDueYuan > 0 ? '，有租金 ' + _pr348Money(p.rentDueYuan) + ' 还没进账' : '') +
      (p.mortgage ? '，已押在银行申请贷款 ' + _pr348Money(p.mortgage.amountYuan) : '') +
      (p.hasMortgageDebt ? '，还背着房贷' : '') +
      '。</div>';
    p.floors.forEach(function (f) {
      html += '<div style="font-size:12.5px;font-weight:700;line-height:1.8">' +
        _pr348Esc(f.band.label) + ' · ' + _pr348Esc(f.floorLabel) + '（' +
        _pr348Esc(f.useLabel) + '）：' + _pr348Esc(f.note) + '</div>';
    });
    html += '<div style="font-size:12px;font-weight:700;line-height:1.8">先挑楼层，再招租、续租或谈涨租；要价空着就按周边行情。</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px">' +
      '<select class="pr348FloorSel" aria-label="挑一层" style="' + sel + '">' +
      p.floors.map(function (f) {
        return '<option value="' + f.idx + '">' + _pr348Esc(f.floorLabel) + '（' +
          _pr348Esc(f.useLabel) + '）</option>';
      }).join('') + '</select>' +
      '<input class="pr348RentIn" type="number" min="0" aria-label="每月要价，空着按行情" placeholder="每月要价，空着按行情" style="' + sel + ';width:170px">' +
      '<button class="actBtn property348-btn" data-property348-lease="' + pid + '" style="' + btn + '">招租</button>' +
      '<button class="actBtn property348-btn" data-property348-renew="' + pid + '" style="' + btn + '">续租一年</button>' +
      '<button class="actBtn property348-btn" data-property348-raise="' + pid + '" style="' + btn + '">涨租 5%</button>' +
      '</div>';
    if (p.allowedUses.length) {
      html += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px">' +
        '<select class="pr348UseSel" aria-label="这一层改什么用途" style="' + sel + '">' +
        p.allowedUses.map(function (u) {
          return '<option value="' + _pr348Esc(u.id) + '">改成' + _pr348Esc(u.label) + '用途</option>';
        }).join('') + '</select>' +
        '<button class="actBtn property348-btn" data-property348-plan="' + pid + '" style="' + btn +
        '">定这一层用途 · 改造 ' + _pr348Money(PROPERTY348_PARAMS.planFloorCost) + '</button></div>';
    }
    html += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px">' +
      '<button class="actBtn property348-btn" data-property348-repair="' + pid + '" style="' + btn + '"' +
        dis(p.condition >= 100 && !(p.arrearsYuan > 0), p.name + '状况好好的，物业费也没欠，不用修') + '>维修付清欠费</button>' +
      '<button class="actBtn property348-btn property348-danger" data-property348-sell="' + pid + '" style="' + btn + '"' +
        dis(p.status === '出售中', p.name + '已经挂牌出售了，等买家接手') + '>挂牌出售</button>' +
      '<button class="actBtn property348-btn property348-danger" data-property348-urgent="' + pid + '" style="' + btn + '">急售八二折</button>' +
      '<button class="actBtn property348-btn" data-property348-cancel="' + pid + '" style="' + btn + '"' +
        dis(p.status !== '出售中', p.name + '没在挂牌出售，不用撤牌') + '>撤牌不卖了</button>' +
      '<button class="actBtn property348-btn" data-property348-mortgage="' + pid + '" style="' + btn + '"' +
        dis(p.owner !== 'group' || p.status === '出售中' || !!p.mortgage,
          p.owner !== 'group' ? p.name + '在老板个人名下，先转到集团名下再抵押'
            : p.status === '出售中' ? p.name + '正在挂牌出售，先撤牌再抵押'
            : p.name + '已经押在银行了') + '>向银行抵押贷款</button>' +
      '<button class="actBtn property348-btn" data-property348-transfer="' + pid + '" style="' + btn + '"' +
        dis(p.status === '出售中' || p.hasMortgageDebt,
          p.hasMortgageDebt ? p.name + '还背着房贷，先还清再互转'
            : p.name + '正在挂牌出售，先撤牌再互转') + '>' +
      (p.owner === 'group' ? '按估值转到老板个人名下' : '按估值转到集团名下') + '</button>' +
      '</div></div>';
  });
  html += '</div>';
  if (v.log.length) {
    html += '<div class="property348-logs" style="margin-top:10px">' + v.log.map(function (x) {
      return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
        _pr348Esc(x.text) + '</div>';
    }).join('') + '</div>';
  }
  return html + '</div>';
}
function _pr348Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
var _pr348Busy = false;
function property348Bind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var val = function (sel) {
    var el = box.querySelector ? box.querySelector(sel) : null;
    return el ? el.value : '';
  };
  var run = function (fn) {
    if (_pr348Busy) return;
    _pr348Busy = true;
    try {
      var r = fn({});
      if (r && r.needFounderConfirm && _pr348Confirm(r.msg + '\n确认要办吗？')) {
        r = fn({ founderConfirmed: true });
      }
      if (r && !r.ok && r.msg) _pr348Msg = r.msg;
    } finally { _pr348Busy = false; }
    if (typeof redraw === 'function') redraw();
  };
  var propOf = function (id) {
    var rows = property348View().props;
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].id) === String(id)) return rows[i];
    }
    return null;
  };
  box.querySelectorAll('[data-property348-buy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var typeId = val('#pr348Catalog'), owner = val('#pr348Owner');
      var cat = null;
      property348View().catalog.forEach(function (c) { if (c.id === typeId) cat = c; });
      if (cat && !_pr348Confirm('买下「' + cat.label + '」，花 ' + _pr348Money(cat.priceYuan) +
          '，买到' + (owner === 'group' ? '集团' : '老板个人') + '名下，确认吗？')) return;
      run(function (opts) { return property348Buy(typeId, owner, opts); });
    });
  });
  var bindEach = function (attr, fn) {
    box.querySelectorAll('[' + attr + ']').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        var id = btn.getAttribute(attr);
        var wrap = btn.closest ? btn.closest('[data-property348-prop]') : null;
        var floorEl = wrap ? wrap.querySelector('.pr348FloorSel') : null;
        var floorIdx = floorEl ? floorEl.value : 0;
        run(function (opts) { return fn(id, floorIdx, wrap, opts); });
      });
    });
  };
  bindEach('data-property348-lease', function (id, floorIdx, wrap) {
    var rentEl = wrap ? wrap.querySelector('.pr348RentIn') : null;
    var rent = rentEl ? rentEl.value : '';
    return property348LeaseOut(id, floorIdx, rent ? { rentYuan: +rent } : {});
  });
  bindEach('data-property348-renew', function (id, floorIdx) {
    return property348Renew(id, floorIdx, {});
  });
  bindEach('data-property348-raise', function (id, floorIdx) {
    return property348RaiseRent(id, floorIdx, 5, {});
  });
  bindEach('data-property348-plan', function (id, floorIdx, wrap) {
    var useEl = wrap ? wrap.querySelector('.pr348UseSel') : null;
    return property348PlanFloor(id, floorIdx, useEl ? useEl.value : '', {});
  });
  bindEach('data-property348-repair', function (id) { return property348Repair(id, {}); });
  bindEach('data-property348-sell', function (id) { return property348Sell(id, {}); });
  bindEach('data-property348-urgent', function (id) {
    var p = propOf(id);
    var amt = p && p.valueYuan ? Math.round(p.valueYuan * PROPERTY348_PARAMS.urgentFactor) : null;
    if (!_pr348Confirm('急售「' + (p ? p.name : '这处房产') + '」立刻到账' +
        (amt ? '约 ' + _pr348Money(amt) : '八二折') + '，比慢慢卖少拿不少，确认吗？')) {
      return { ok: false, msg: '' };
    }
    return property348Sell(id, { urgent: true });
  });
  bindEach('data-property348-cancel', function (id) { return property348CancelSell(id); });
  bindEach('data-property348-mortgage', function (id, floorIdx, wrap, opts) {
    var p = propOf(id);
    var amt = p && p.valueYuan
      ? Math.floor(Math.floor(p.valueYuan * PROPERTY348_PARAMS.mortgageCapRatio) * 0.8) : null;
    if (!_pr348Confirm('拿「' + (p ? p.name : '这处房产') + '」向银行抵押贷款' +
        (amt ? '约 ' + _pr348Money(amt) : '') + '，批下来钱进集团现金、往后按银行账还款，确认吗？')) {
      return { ok: false, msg: '' };
    }
    return property348Mortgage(id, opts);
  });
  bindEach('data-property348-transfer', function (id, floorIdx, wrap, opts) {
    var p = propOf(id);
    if (!p) return { ok: false, msg: '没找到这处房产，先把房产看清再办。' };
    var toOwner = p.owner === 'group' ? 'personal' : 'group';
    if (!_pr348Confirm('把「' + p.name + '」按估值 ' +
        (p.valueYuan ? _pr348Money(p.valueYuan) : '公平价') + ' 从' +
        _pr348OwnerLabel(p.owner) + '转到' + _pr348OwnerLabel(toOwner) +
        '，买方真付款，确认吗？')) {
      return { ok: false, msg: '' };
    }
    return property348Transfer(id, toOwner, opts);
  });
}
function property348Mount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="property348Box"></div>';
  el.appendChild(card);
  var box = card.querySelector('#property348Box');
  if (!box) return;
  var draw = function () {
    var ae = document.activeElement;
    var focusKey = ae && box.contains && box.contains(ae)
      ? (ae.id || (ae.getAttribute && (ae.getAttribute('data-property348-lease') ||
          ae.getAttribute('data-property348-sell') || ae.className))) : null;
    box.innerHTML = property348CardHTML();
    property348Bind(box, draw);
    if (focusKey) {
      var next = box.querySelector('#' + focusKey) ||
        box.querySelector('.' + String(focusKey).split(' ')[0]);
      if (next && next.focus) next.focus();
    }
  };
  draw();
}
