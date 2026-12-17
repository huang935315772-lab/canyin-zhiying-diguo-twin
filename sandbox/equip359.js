/* ================= 门店设备资产（sandbox/equip359.js）v3.59 =================
 * 六套门店运营账的第三套先落到一家店眼前：老板选一家店，
 * 看这家店主要设备各用了几年、还剩几年、账面还值多少、
 * 每月折旧多少、哪件保养到期、哪件故障风险高，再亲手
 * 安排保养、故障维修、更新换新、报废处置。
 *
 * 读数从哪来（只读现账，不另造一本）：
 *   - 主要设备与每件健康读设备与食安现账 equipSafe339View
 *     （业态设备清单与健康都在那边）；那本账不在场、或健
 *     康暂缺，就明说暂缺，不编设备、不编健康，动作也不办。
 *   - 原值：现账没有发票原值，按业态主要设备常价乘座位
 *     规模系数确定性估算（座位 60 个系数 1，封顶封底），
 *     卡上明说这是估算、不是买入发票价。换新后新设备原
 *     值就是这回真付的钱，记实付。已用年限按健康折算
 *     （健康越低用得越久，健康 5 约用到寿命），第一次亲
 *     手办事时把入账日子与原值冻进本卡台账，之后按日子
 *     真走，不随健康读数来回改年龄。
 *   - 折旧：残值 5%、直线法，月折旧 =（原值 − 残值）÷
 *    （寿命年数 × 12），账面净值不低于残值。折旧只记台
 *     账展示，不扣现金——门店日结与成本那边已有自己的出
 *     口，这里再扣一遍就是同一件设备付两次，卡上明说。
 *   - 保养到期：办过保养的按上回日子加九十天；没办过的
 *     按健康定（低于 70 已到期、70–84 三十天内、85 以
 *     上六十天内）。故障风险按健康确定性判定（70 以上
 *     平稳、60–69 留意、45–59 风险高、45 以下随时可能
 *     耽误出餐），只说风险，不造停机事实。
 *
 * 钱怎么走（每件动作只经一处出口、挂店号、带凭证）：
 *   - 安排保养、故障维修真扣公司现金，经
 *     GAME.mut.money.spend 一处、科目 misc（维修保养
 *     费）、bizRef 挂这家店号、凭证号写进摘要。健康回
 *     升只记本卡台账的加成并在本卡展示，慢慢回落，不叠
 *     改 equipSafe339 现账，免得同一截健康算两遍。保养
 *     同一件三十天内只办一回、维修十四天内只办一回，
 *     防连点刷健康。
 *   - 故障维修仅健康低于 60 可修；停机损失只估算展示
 *     （这家店日营收现账 × 停机天数，健康低于 45 估两
 *     天、其余一天），标明估算、不另扣现金——营收真少
 *     多少由门店日结自己记，这里不重复扣。
 *   - 更新换新真扣现金，科目 capex（置办家当）、挂店
 *     号；旧设备账面净值还高于原值三成时须老板亲手确认
 *     才办，没确认一分不动。新设备入台账、入账日子就是
 *     今天、折旧从头算，健康在本卡抬到约 96。
 *   - 报废处置仅剩寿命不足半年、或账面净值已贴近残值
 *     （不高于残值一倍半）可办；残值回收真入公司现金，
 *     经 GAME.mut.money.earn 一处、科目 capex、挂店
 *     号，台账随即注销，这件设备不再办事。
 *   - 拒绝零副作用：假店、假设备、健康暂缺、现金不够、
 *     冷却没到、大额未确认、维修健康没低到门槛、报废条
 *     件不满足、已注销，一律整笔不动——不扣钱、不落键、
 *     不留半张凭证。大额另走与其它部门同一道核对门
 *     （governanceMajorExecuteGate 守卫读）。
 * 状态挂 GAME.state.cross.equip359（随全量克隆进存档，
 * 存档格式仍为 1），懒种子：只看卡、选店都不落键，第一
 * 次真办事才落键；旧档没有这一格照常打开，开局零变化。
 * 读档清洗只认白名单字段，原型键和多余格子写不进来。
 * 文案只写游戏世界的事，日期一律年月日，按钮不小于
 * 44px，状态带字带形不只靠颜色，卡面暖象牙、墨绿、黄
 * 铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 store-equipsafe-ops.js 之后（设
 *     备与健康读那本现账），不在场也守卫降级、明说暂缺。
 *   - 界面：总部总览挂 equip359Mount(el) 一行（自带选
 *     店与四项动作）；或摆 equip359CardHTML(店id) 后
 *     equip359Bind(box, 重画函数) 绑按钮。只读数据调
 *     equip359View(店id)，动作调 equip359Maintain /
 *     equip359Repair / equip359Replace / equip359Scrap
 *     (店id, 设备id或设备名, {confirm:true})。
 *   - 日界：不需要。折旧、保养到期、健康加成回落都是
 *     看卡时按日子现算。
 *   - 读档后调 equip359Restore(存档里的 cross.equip359，
 *     旧档传 undefined 清残留)。
 * 函数名查重：equip359 / _equip359 前缀在 sandbox 内无
 * 重名（2026-12-16 grep 核过，node_modules 除外）。 */
var _equip359Params = {
  residualRate: 0.05,     /* 残值率 5%，直线法折旧 */
  repairLine: 60,         /* 健康低于这条线才可故障维修 */
  maintainCoolDays: 30,   /* 同一件保养冷却 */
  repairCoolDays: 14,     /* 同一件维修冷却 */
  maintainCycleDays: 90,  /* 保养一轮管九十天 */
  replaceCoolDays: 90,    /* 换新后九十天内不再换同一件 */
  confirmNetRate: 0.3,    /* 旧净值高于原值三成，换新须确认 */
  scrapRemainYears: 0.5,  /* 剩寿命不足半年可报废 */
  scrapNetRate: 1.5,      /* 净值不高于残值一倍半可报废 */
  entryCap: 80,           /* 设备台账留最近这么多张凭证 */
  assetCap: 2000,
};
/* 业态主要设备常价与寿命（原值估算的底数，卡上明说估算） */
var _equip359Base = {
  '冷藏柜': [28000, 8], '冷藏酒柜': [32000, 8], '灶台': [22000, 8],
  '排烟系统': [26000, 10], '收银系统': [12000, 5], '烤箱': [24000, 8],
  '醒发箱': [9000, 6], '制冰机': [14000, 6], '封口机': [6000, 5],
  '咖啡机': [18000, 6], '烤炉': [20000, 8], '蒸柜': [16000, 8],
  '煮面炉': [12000, 7], '保温柜': [9000, 7], '桌边电磁炉': [18000, 6],
  '汤底熬制锅': [15000, 7],
};
var _equip359SelStore = null;  /* 卡上点选的门店，只存页面变量 */
var _equip359Msg = '';
var _equip359PendingReplace = ''; /* 等老板确认换新的那件，只存页面变量 */

/* ---------- 小工具 ---------- */
function _equip359Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _equip359Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _equip359Round1(n) { return Math.round((+n || 0) * 10) / 10; }
function _equip359Round2(n) { return Math.round((+n || 0) * 100) / 100; }
function _equip359BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
/* 店号只认短字符串或有限数字，对象数组塞进来一律不认。 */
function _equip359OkStoreId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_equip359BadId(id);
}
function _equip359Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _equip359Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _equip359Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _equip359Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _equip359Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _equip359HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.equip359 &&
      typeof GAME.state.cross.equip359 === 'object' &&
      !Array.isArray(GAME.state.cross.equip359));
  } catch (e) { return false; }
}
function _equip359Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, assets: {}, entries: [] };
}
function _equip359Key(storeId, name) { return String(storeId) + '|' + String(name); }
/* 坏档清洗：只认白名单字段，日子收回今天之前，原型键和多
 * 余格子一律丢掉。只清洗已有状态，不给旧档添格。 */
function _equip359Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _equip359Day();
  var assets = {};
  var rawA = (st.assets && typeof st.assets === 'object' && !Array.isArray(st.assets))
    ? st.assets : {};
  Object.keys(rawA).slice(0, 4000).forEach(function (k) {
    if (Object.keys(assets).length >= _equip359Params.assetCap) return;
    var o = rawA[k];
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (!_equip359OkStoreId(o.storeId)) return;
    var name = String(o.name || '').slice(0, 40);
    if (!name || _equip359BadId(name)) return;
    var key = _equip359Key(o.storeId, name);
    if (assets[key]) return;
    var dayOr0 = function (v) {
      var n = Math.round(_equip359Num(v, 0, 100000, 0));
      return n > today ? 0 : n;
    };
    assets[key] = {
      storeId: o.storeId, name: name,
      installDay: Math.max(today - 5475, Math.min(today,
        Math.round(_equip359Num(o.installDay, -20000, 100000, today)))),
      /* 原值封顶十万：常价乘规模系数最高五万多，换新实付
       * 同档；封顶放宽到五百万，坏档塞个大原值再报废，
       * 残值回收就能凭空入账几十万。 */
      originalYuan: Math.round(_equip359Num(o.originalYuan, 0, 100000, 0)),
      originalSrc: o.originalSrc === 'paid' ? 'paid' : 'est',
      lifeYears: Math.round(_equip359Num(o.lifeYears, 1, 12, 8)),
      status: o.status === 'scrapped' ? 'scrapped' : 'active',
      boost: _equip359Round1(_equip359Num(o.boost, 0, 60, 0)),
      boostDay: dayOr0(o.boostDay),
      lastMaintainDay: dayOr0(o.lastMaintainDay),
      lastRepairDay: dayOr0(o.lastRepairDay),
      lastReplaceDay: dayOr0(o.lastReplaceDay),
      scrapDay: dayOr0(o.scrapDay),
      gen: Math.round(_equip359Num(o.gen, 0, 999, 0)),
    };
  });
  var kinds = { maintain: 1, repair: 1, replace: 1, scrap: 1 };
  var seen = Object.create(null);
  var entries = [];
  /* 全量验真、去重、排序后再截 entryCap：不先截一段，
   * 免得前面堆假记录把后面的真记录挤掉。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    var name = String(o.name || '').slice(0, 40);
    if (!docNo || !name || !kinds[o.kind] || seen[docNo] ||
        !_equip359OkStoreId(o.storeId)) return;
    seen[docNo] = true;
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: o.kind,
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      name: name,
      amountYuan: Math.round(_equip359Num(o.amountYuan, 0, 100000, 0)),
      day: Math.min(today, Math.round(_equip359Num(o.day, 0, 100000, 0))),
      basis: String(o.basis || '').slice(0, 260),
    });
  });
  entries.sort(function (a, b) { return b.day - a.day; });
  if (entries.length > _equip359Params.entryCap) {
    entries = entries.slice(0, _equip359Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    var m = /-(\d+)$/.exec(o.docNo);
    if (m) seqSeen = Math.max(seqSeen, +m[1]);
  });
  return {
    v: 1,
    seq: Math.max(seqSeen, Math.round(_equip359Num(st.seq, 0, 1000000, entries.length))),
    engagedDay: Math.min(today, Math.round(_equip359Num(st.engagedDay, 0, 100000, 0))),
    assets: assets, entries: entries,
  };
}
function _equip359Peek() {
  if (!_equip359HasState()) return null;
  try {
    var clean = _equip359Clean(GAME.state.cross.equip359);
    if (clean) GAME.state.cross.equip359 = clean;
    return clean;
  } catch (e) { return null; }
}
function _equip359Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_equip359HasState()) GAME.state.cross.equip359 = _equip359Blank(_equip359Day());
  return _equip359Peek();
}
/* 读档后以存档为准：传存档里的 equip359，旧档传 undefined
 * 删掉残留，不串档。 */
function equip359Restore(saved) {
  if (arguments.length === 0) return _equip359Peek();
  _equip359Msg = ''; _equip359SelStore = null; _equip359PendingReplace = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.equip359 = _equip359Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.equip359;
  }
  return _equip359Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _equip359Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_equip359BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _equip359Store(storeId) {
  var list = _equip359Stores();
  if (storeId == null || storeId === '') {
    var found = null;
    list.forEach(function (s) {
      if (String(s.id) === String(_equip359SelStore)) found = s;
    });
    return found || list[0] || null;
  }
  var hit = null;
  list.forEach(function (s) { if (String(s.id) === String(storeId)) hit = s; });
  return hit;
}
/* 设备与健康现账：读不到返回 null，卡上明说暂缺不编。 */
function _equip359SafeView(store) {
  try {
    if (typeof equipSafe339View !== 'function') return null;
    var v = equipSafe339View(store.id);
    return (v && Array.isArray(v.equipments)) ? v : null;
  } catch (e) { return null; }
}
function _equip359ScaleFactor(store) {
  var seats = (store && typeof store.seats === 'number' && isFinite(store.seats) &&
    store.seats > 0) ? Math.min(1000, store.seats) : 60;
  return _equip359Round2(_equip359Num(0.7 + seats / 200, 0.8, 1.8, 1));
}
function _equip359Estimate(store, name) {
  var base = _equip359Base[name] || [15000, 8];
  var factor = _equip359ScaleFactor(store);
  return {
    originalYuan: Math.round(base[0] * factor / 100) * 100,
    lifeYears: base[1], factor: factor,
  };
}
function _equip359Risk(health) {
  if (health == null) return { risk: 'unknown', riskTxt: '? 健康暂缺，故障风险判不了' };
  if (health >= 70) return { risk: 'low', riskTxt: '● 故障风险低，运转平稳' };
  if (health >= 60) return { risk: 'watch', riskTxt: '▲ 故障风险留意，有点老化' };
  if (health >= 45) return { risk: 'high', riskTxt: '▲ 故障风险高，拖下去容易耽误出餐' };
  return { risk: 'critical', riskTxt: '✕ 故障风险很高，随时可能耽误出餐' };
}
/* 一件设备的账面：原值、已用与剩余寿命、折旧、净值、保养
 * 到期、四项动作能不能办。只现算，不落键。 */
function _equip359Item(store, eq, rec, revenue, today) {
  var P = _equip359Params;
  var name = String(eq.name || '').slice(0, 40);
  var baseHealth = (typeof eq.health === 'number' && isFinite(eq.health))
    ? Math.round(_equip359Num(eq.health, 0, 100, 0)) : null;
  var boost = 0;
  if (rec && rec.boost > 0 && rec.boostDay > 0) {
    boost = Math.max(0, _equip359Round1(
      rec.boost - Math.max(0, today - rec.boostDay) * 0.05));
  }
  var health = baseHealth == null ? null
    : Math.round(_equip359Num(baseHealth + boost, 0, 98, baseHealth));
  var est = _equip359Estimate(store, name);
  var item = {
    id: _equip359Key(store.id, name), name: name,
    baseHealth: baseHealth, boost: boost, health: health,
    label: health == null ? '暂缺' : String(eq.label || ''),
    status: rec ? rec.status : 'active', gen: rec ? rec.gen : 0,
    originalYuan: null, originalSrc: '', lifeYears: est.lifeYears,
    installDay: null, installTxt: '暂缺',
    usedYears: null, remainYears: null,
    residualYuan: null, monthlyDepYuan: null,
    accumDepYuan: null, netYuan: null,
    nextMaintainDay: null, nextMaintainTxt: '暂缺', maintainDue: false,
    maintainCost: null, canMaintain: false, maintainWhy: '',
    repairCost: null, canRepair: false, repairWhy: '',
    downtimeDays: null, downtimeLossYuan: null,
    replaceCost: est.originalYuan, canReplace: false, replaceWhy: '',
    needConfirmReplace: false,
    canScrap: false, scrapWhy: '', scrapRecoveryYuan: null,
    lastMaintainDay: rec ? rec.lastMaintainDay : 0,
    lastRepairDay: rec ? rec.lastRepairDay : 0,
  };
  var risk = _equip359Risk(item.status === 'scrapped' ? null : health);
  item.risk = item.status === 'scrapped' ? 'scrapped' : risk.risk;
  item.riskTxt = item.status === 'scrapped'
    ? '● 已报废注销，不再上岗' : risk.riskTxt;
  if (baseHealth == null) {
    item.maintainWhy = item.repairWhy = item.replaceWhy = item.scrapWhy =
      '这件设备健康暂缺，先把店况记进来再办，不凭空花钱。';
    return item;
  }
  var original = (rec && rec.originalYuan > 0) ? rec.originalYuan : est.originalYuan;
  var life = (rec && rec.lifeYears > 0) ? rec.lifeYears : est.lifeYears;
  var installDay;
  if (rec) {
    installDay = rec.installDay;
  } else {
    /* 没办过事的设备：已用年限按健康折算，健康 5 约用到寿命 */
    var usedFrac = _equip359Num((100 - baseHealth) / 95, 0, 1, 0);
    installDay = today - Math.round(usedFrac * life * 365);
  }
  var usedDays = Math.max(0, today - installDay);
  var residual = Math.round(original * P.residualRate);
  var accum = Math.min(original - residual,
    Math.round((original - residual) * Math.min(1, usedDays / (life * 365))));
  item.originalYuan = original;
  item.originalSrc = (rec && rec.originalSrc === 'paid') ? 'paid' : 'est';
  item.lifeYears = life;
  item.installDay = installDay;
  item.installTxt = _equip359Date(installDay);
  item.usedYears = _equip359Round1(usedDays / 365);
  item.remainYears = _equip359Round1(Math.max(0, life - usedDays / 365));
  item.residualYuan = residual;
  item.monthlyDepYuan = Math.round((original - residual) / (life * 12));
  item.accumDepYuan = accum;
  item.netYuan = Math.max(residual, original - accum);
  item.scrapRecoveryYuan = residual;
  item.maintainCost = Math.min(3000, Math.max(300, Math.round(original * 0.02)));
  item.repairCost = Math.min(12000, Math.max(800, Math.round(original * 0.08)));
  item.downtimeDays = health < 45 ? 2 : 1;
  item.downtimeLossYuan = revenue == null ? null
    : Math.round(revenue * item.downtimeDays);
  if (rec && rec.lastMaintainDay > 0) {
    item.nextMaintainDay = rec.lastMaintainDay + P.maintainCycleDays;
  } else {
    item.nextMaintainDay = today + (health < 70 ? 0 : health < 85 ? 30 : 60);
  }
  item.nextMaintainTxt = _equip359Date(item.nextMaintainDay);
  item.maintainDue = item.nextMaintainDay <= today;
  if (item.status === 'scrapped') {
    item.maintainWhy = item.repairWhy = item.replaceWhy = item.scrapWhy =
      '这件设备已经报废注销，台账上不再办事。';
    return item;
  }
  /* 保养 */
  var maintainCoolUntil = item.lastMaintainDay > 0
    ? item.lastMaintainDay + P.maintainCoolDays : 0;
  if (maintainCoolUntil > today) {
    item.maintainWhy = '这件设备刚保养过，先缓一缓，' +
      _equip359Date(maintainCoolUntil) + '之后再看要不要保养。';
  } else if (health >= 96) {
    item.maintainWhy = '这件设备健康约 ' + health + '，运转顺畅，眼下保养是白花钱。';
  } else item.canMaintain = true;
  /* 维修 */
  var repairCoolUntil = item.lastRepairDay > 0
    ? item.lastRepairDay + P.repairCoolDays : 0;
  if (health >= P.repairLine) {
    item.repairWhy = '这件设备健康约 ' + health + '，还没低到要抢修的地步，日常保养就够了。';
  } else if (repairCoolUntil > today) {
    item.repairWhy = '这件设备刚修过，先观察一阵，' +
      _equip359Date(repairCoolUntil) + '之后再看要不要修。';
  } else item.canRepair = true;
  /* 换新 */
  var replaceCoolUntil = (rec && rec.lastReplaceDay > 0)
    ? rec.lastReplaceDay + P.replaceCoolDays : 0;
  item.needConfirmReplace = item.netYuan > original * P.confirmNetRate;
  if (replaceCoolUntil > today) {
    item.replaceWhy = '这件设备刚换新不久，' +
      _equip359Date(replaceCoolUntil) + '之前不用再换。';
  } else item.canReplace = true;
  /* 报废 */
  if (item.remainYears <= P.scrapRemainYears ||
      item.netYuan <= residual * P.scrapNetRate) {
    item.canScrap = true;
  } else {
    item.scrapWhy = '这件设备还剩约 ' + item.remainYears + ' 年寿命、账面净值 ' +
      _equip359Money(item.netYuan) + '，还远没到报废的时候，先用着。';
  }
  return item;
}

/* ---------- 设备视图（只看不落键） ---------- */
function equip359View(storeId) {
  var today = _equip359Day();
  var store = _equip359Store(storeId);
  var base = {
    known: false, day: today, dateTxt: _equip359Date(today),
    store: null, stores: _equip359Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店') };
    }),
    kindName: '', kindKnown: false, equipHealth: null,
    revenue: null, cashYuan: _equip359Cash(),
    items: [], entries: [],
    totalNetYuan: null, totalMonthlyDepYuan: null,
    missing: [], text: '',
  };
  if (!store) {
    base.text = (storeId != null && storeId !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看设备。'
      : '眼下还没有门店，等第一家店开起来再看设备。';
    base.missing.push(base.text);
    return base;
  }
  base.store = { id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), kind: String(store.kind || '') };
  base.revenue = (typeof store.revenue === 'number' && isFinite(store.revenue))
    ? Math.min(10000000, Math.max(0, Math.round(store.revenue))) : null;
  var st = _equip359Peek();
  if (st) {
    base.entries = st.entries.filter(function (o) {
      return String(o.storeId) === String(store.id);
    }).slice(0, 6).map(function (o) {
      return {
        docNo: o.docNo, kind: o.kind, name: o.name,
        amountYuan: o.amountYuan, day: o.day,
        dateTxt: _equip359Date(o.day), basis: o.basis,
      };
    });
  }
  if (store.status && store.status !== '营业中') {
    base.text = base.store.name + '眼下没在营业，设备停着，等开起来再看。';
    base.missing.push(base.text);
    return base;
  }
  var safe = _equip359SafeView(store);
  if (!safe || !safe.equipments.length) {
    base.text = base.store.name + '主要设备和健康的账暂缺，先不编单子；' +
      '店况记进来这里就会列出来。';
    base.missing.push(base.text);
    return base;
  }
  base.kindName = String(safe.kindName || '');
  base.kindKnown = !!safe.kindKnown;
  base.equipHealth = (typeof safe.equipHealth === 'number' &&
    isFinite(safe.equipHealth)) ? safe.equipHealth : null;
  base.items = safe.equipments.map(function (eq) {
    var rec = st ? st.assets[_equip359Key(store.id, String(eq.name || ''))] : null;
    return _equip359Item(store, eq, rec || null, base.revenue, today);
  });
  var anyHealth = base.items.some(function (x) { return x.health != null; });
  if (!anyHealth) {
    base.missing.push(base.store.name +
      '设备健康的账暂缺，已用年限和账面净值先算不了，也不凭空花钱。');
    base.text = base.store.name + '主要设备摆在下面，健康暂缺，先把店况记进来。';
    return base;
  }
  base.known = true;
  var active = base.items.filter(function (x) {
    return x.status !== 'scrapped' && x.netYuan != null;
  });
  base.totalNetYuan = active.reduce(function (n, x) { return n + x.netYuan; }, 0);
  base.totalMonthlyDepYuan = active.reduce(function (n, x) {
    return n + x.monthlyDepYuan;
  }, 0);
  var due = active.filter(function (x) { return x.maintainDue; });
  var risky = active.filter(function (x) {
    return x.risk === 'high' || x.risk === 'critical';
  });
  base.text = base.store.name + '主要设备 ' + base.items.length +
    ' 件，账面净值合计约 ' + _equip359Money(base.totalNetYuan) +
    '，每月折旧约 ' + _equip359Money(base.totalMonthlyDepYuan) +
    '（只记设备账，不从现金里扣）' +
    (risky.length ? '；▲ ' + risky.map(function (x) { return x.name; }).join('、') +
      '故障风险高' : '；● 眼下没有故障风险高的设备') +
    (due.length ? '；▲ ' + due.map(function (x) { return x.name; }).join('、') +
      '保养到期了。' : '；● 保养都还没到期。');
  return base;
}

/* ---------- 钱出口与核对门 ---------- */
function _equip359Gate(fee, opts, what) {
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
      _equip359Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _equip359GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _equip359GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _equip359Spend(store, amount, acct, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: acct, bizRef: { type: 'store', id: store.id }, memo: why }));
  } catch (e) { return false; }
}
function _equip359Earn(store, amount, acct, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(amount, why,
        { acct: acct, bizRef: { type: 'store', id: store.id }, memo: why }));
  } catch (e) { return false; }
}
function _equip359DocNo(prefix, seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return prefix + '-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _equip359Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _equip359Msg = msg;
  return r;
}
/* 选店选设备先对上现账，假店假设备整笔不动。 */
function _equip359Resolve(storeId, equipId) {
  if (storeId == null || storeId === '' || _equip359BadId(storeId)) {
    return { err: _equip359Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。') };
  }
  var store = _equip359Store(storeId);
  if (!store) {
    return { err: _equip359Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。') };
  }
  if (_equip359BadId(equipId)) {
    return { err: _equip359Reject('equip',
      '没认出这是哪件设备，先看设备清单再办，钱一分没动。') };
  }
  var view = equip359View(store.id);
  var item = null;
  view.items.forEach(function (x) {
    if (x.id === String(equipId) || x.name === String(equipId)) item = x;
  });
  if (!item) {
    return { err: _equip359Reject('equip',
      '这家店主要设备里没有「' + String(equipId) +
      '」，先从清单里选一件，钱一分没动。') };
  }
  if (item.health == null) {
    return { err: _equip359Reject('missing',
      item.name + '健康暂缺，先把店况记进来再办，不凭空花钱，钱一分没动。') };
  }
  if (item.status === 'scrapped') {
    return { err: _equip359Reject('scrapped',
      item.name + '已经报废注销，台账上不再办事，钱一分没动。') };
  }
  return { store: store, view: view, item: item };
}
/* 办事后把这件设备冻进台账并留凭证（钱已真动才走到这）。 */
function _equip359Record(store, item, kind, docNo, amount, basis, patch) {
  var st = _equip359Ensure();
  if (!st) return null;
  var today = _equip359Day();
  var seq = Math.round(_equip359Num(docNo.split('-').pop(), 0, 1000000, 0));
  st.seq = Math.max(st.seq + 1, seq);
  var key = item.id;
  var rec = st.assets[key] || {
    storeId: store.id, name: item.name,
    installDay: item.installDay, originalYuan: item.originalYuan,
    originalSrc: item.originalSrc, lifeYears: item.lifeYears,
    status: 'active', boost: item.boost, boostDay: item.boost > 0 ? today : 0,
    lastMaintainDay: item.lastMaintainDay, lastRepairDay: item.lastRepairDay,
    lastReplaceDay: 0, scrapDay: 0, gen: item.gen,
  };
  Object.keys(patch || {}).forEach(function (k) { rec[k] = patch[k]; });
  st.assets[key] = rec;
  st.entries.unshift({
    id: 'equip359-' + seq, docNo: docNo, kind: kind,
    storeId: store.id, storeName: String(store.name || ''),
    name: item.name, amountYuan: amount, day: today, basis: basis,
  });
  _equip359Peek();
  return rec;
}
function _equip359Feed(store, text) {
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('运营管理中心', '设备主管老陈', text, '经营');
    }
  } catch (e) {}
}
function _equip359NextSeq() {
  var st = _equip359Peek();
  return (st ? st.seq : 0) + 1;
}

/* ---------- 亲手动作一：安排保养 ---------- */
function equip359Maintain(storeId, equipId, opts) {
  opts = _equip359Opts(opts);
  var today = _equip359Day();
  var got = _equip359Resolve(storeId, equipId);
  if (got.err) return got.err;
  var store = got.store, item = got.item;
  if (!item.canMaintain) {
    var cool = item.lastMaintainDay > 0 &&
      item.lastMaintainDay + _equip359Params.maintainCoolDays > today;
    return _equip359Reject(cool ? 'cooldown' : 'healthy',
      item.maintainWhy + '钱一分没动。', { cost: item.maintainCost });
  }
  var cost = item.maintainCost;
  var cash = _equip359Cash();
  if (cash == null || cash < cost) {
    return _equip359Reject('cash', '给' + item.name + '保养要 ' +
      _equip359Money(cost) + '，公司现金眼下' +
      (cash == null ? '对不上' : '只有 ' + _equip359Money(cash)) +
      '，不够付，先缓一缓，钱一分没动。', { cost: cost });
  }
  var gate = _equip359Gate(cost, opts, '给' + store.name + '的' + item.name + '安排保养');
  if (gate) { _equip359Msg = gate.msg; return gate; }
  var seq = _equip359NextSeq();
  var docNo = _equip359DocNo('BY', seq, today);
  var after = Math.min(98, item.health + 8);
  var basis = store.name + '的' + item.name + '安排保养：健康约 ' + item.health +
    '，师傅清油污、换滤芯易损件、逐项调试，保养费 ' + _equip359Money(cost) +
    ' 现款付清，下回保养' + _equip359Date(today + _equip359Params.maintainCycleDays) +
    '到期。健康回升记在本卡设备账上。';
  var why = '保养单 ' + docNo + '：' + store.name + '的' + item.name + '保养';
  if (!_equip359Spend(store, cost, 'misc', why)) {
    _equip359GateRollback(opts);
    return _equip359Reject('settle', '保养费没能付出去，这回没办成，钱一分没动，稍后再试。');
  }
  _equip359GateCommit(opts);
  _equip359Record(store, item, 'maintain', docNo, cost, basis, {
    boost: _equip359Round1(item.boost + (after - item.health)),
    boostDay: today, lastMaintainDay: today,
  });
  _equip359Feed(store, store.name + '的' + item.name + '保养完了，花了 ' +
    _equip359Money(cost) + '（单号 ' + docNo + '），健康约从 ' + item.health +
    ' 抬到 ' + after + '，下回保养' +
    _equip359Date(today + _equip359Params.maintainCycleDays) + '到期。');
  _equip359Msg = '✓ 保养完了：' + item.name + '健康约从 ' + item.health +
    ' 抬到 ' + after + '，保养费 ' + _equip359Money(cost) +
    ' 已付清（单号 ' + docNo + '），下回保养' +
    _equip359Date(today + _equip359Params.maintainCycleDays) + '到期。';
  return {
    ok: true, docNo: docNo, storeId: store.id, equipId: item.id,
    name: item.name, cost: cost, healthBefore: item.health,
    healthAfter: after, basis: basis, msg: _equip359Msg,
  };
}

/* ---------- 亲手动作二：故障维修（仅健康低于门槛） ---------- */
function equip359Repair(storeId, equipId, opts) {
  opts = _equip359Opts(opts);
  var today = _equip359Day();
  var got = _equip359Resolve(storeId, equipId);
  if (got.err) return got.err;
  var store = got.store, item = got.item;
  if (!item.canRepair) {
    var cool = item.health < _equip359Params.repairLine &&
      item.lastRepairDay > 0 &&
      item.lastRepairDay + _equip359Params.repairCoolDays > today;
    return _equip359Reject(cool ? 'cooldown' : 'healthy',
      item.repairWhy + '钱一分没动。', { cost: item.repairCost });
  }
  var cost = item.repairCost;
  var cash = _equip359Cash();
  if (cash == null || cash < cost) {
    return _equip359Reject('cash', '修' + item.name + '要 ' +
      _equip359Money(cost) + '，公司现金眼下' +
      (cash == null ? '对不上' : '只有 ' + _equip359Money(cash)) +
      '，不够付，先缓一缓，钱一分没动。', { cost: cost });
  }
  var gate = _equip359Gate(cost, opts, '给' + store.name + '的' + item.name + '故障维修');
  if (gate) { _equip359Msg = gate.msg; return gate; }
  var seq = _equip359NextSeq();
  var docNo = _equip359DocNo('WX', seq, today);
  var after = Math.min(98, item.health + 18);
  var lossTxt = item.downtimeLossYuan == null
    ? '这家店日营收暂缺，停机损失先估不了'
    : '停机约 ' + item.downtimeDays + ' 天，按这家店日营收约 ' +
      _equip359Money(got.view.revenue) + ' 估算，耽误的生意约 ' +
      _equip359Money(item.downtimeLossYuan) + '（估算，不另扣现金）';
  var basis = store.name + '的' + item.name + '故障维修：健康约 ' + item.health +
    '，' + item.riskTxt + '，师傅换故障件、调试到能稳当上岗，维修费 ' +
    _equip359Money(cost) + ' 现款付清；' + lossTxt + '。健康回升记在本卡设备账上。';
  var why = '维修单 ' + docNo + '：' + store.name + '的' + item.name + '故障维修';
  if (!_equip359Spend(store, cost, 'misc', why)) {
    _equip359GateRollback(opts);
    return _equip359Reject('settle', '维修费没能付出去，这回没修成，钱一分没动，稍后再试。');
  }
  _equip359GateCommit(opts);
  _equip359Record(store, item, 'repair', docNo, cost, basis, {
    boost: _equip359Round1(item.boost + (after - item.health)),
    boostDay: today, lastRepairDay: today,
  });
  _equip359Feed(store, store.name + '的' + item.name + '修好了，花了 ' +
    _equip359Money(cost) + '（单号 ' + docNo + '），健康约从 ' + item.health +
    ' 抬到 ' + after + '；' + lossTxt + '。');
  _equip359Msg = '✓ 修好了：' + item.name + '健康约从 ' + item.health +
    ' 抬到 ' + after + '，维修费 ' + _equip359Money(cost) +
    ' 已付清（单号 ' + docNo + '）。' + lossTxt + '。';
  return {
    ok: true, docNo: docNo, storeId: store.id, equipId: item.id,
    name: item.name, cost: cost, healthBefore: item.health,
    healthAfter: after, downtimeDays: item.downtimeDays,
    downtimeLossYuan: item.downtimeLossYuan, basis: basis, msg: _equip359Msg,
  };
}

/* ---------- 亲手动作三：更新换新（净值高须确认） ---------- */
function equip359Replace(storeId, equipId, opts) {
  opts = _equip359Opts(opts);
  var today = _equip359Day();
  var got = _equip359Resolve(storeId, equipId);
  if (got.err) return got.err;
  var store = got.store, item = got.item;
  if (!item.canReplace) {
    return _equip359Reject('cooldown', item.replaceWhy + '钱一分没动。',
      { cost: item.replaceCost });
  }
  var cost = item.replaceCost;
  var cash = _equip359Cash();
  if (cash == null || cash < cost) {
    return _equip359Reject('cash', '给' + item.name + '换新要 ' +
      _equip359Money(cost) + '，公司现金眼下' +
      (cash == null ? '对不上' : '只有 ' + _equip359Money(cash)) +
      '，不够付，先缓一缓，钱一分没动。', { cost: cost });
  }
  if (item.needConfirmReplace && opts.confirm !== true) {
    return _equip359Reject('confirm', '旧' + item.name + '账面净值还有 ' +
      _equip359Money(item.netYuan) + '，还值不少钱，现在换新要花 ' +
      _equip359Money(cost) + '，须你亲手确认一遍再换，没确认之前一分钱不动。',
      { needConfirm: true, cost: cost, netYuan: item.netYuan });
  }
  var gate = _equip359Gate(cost, opts, '给' + store.name + '的' + item.name + '更新换新');
  if (gate) { _equip359Msg = gate.msg; return gate; }
  var seq = _equip359NextSeq();
  var docNo = _equip359DocNo('HX', seq, today);
  var est = _equip359Estimate(store, item.name);
  var basis = store.name + '的' + item.name + '更新换新：旧设备用了约 ' +
    item.usedYears + ' 年、账面净值 ' + _equip359Money(item.netYuan) +
    '，新设备 ' + _equip359Money(cost) + ' 现款付清、' + _equip359Date(today) +
    '入账，寿命 ' + est.lifeYears + ' 年、残值 ' +
    _equip359Money(Math.round(cost * _equip359Params.residualRate)) +
    '，折旧从头算、只记设备账不扣现金。';
  var why = '换新单 ' + docNo + '：' + store.name + '的' + item.name + '更新换新';
  if (!_equip359Spend(store, cost, 'capex', why)) {
    _equip359GateRollback(opts);
    return _equip359Reject('settle', '换新的钱没能付出去，这回没换成，钱一分没动，稍后再试。');
  }
  _equip359GateCommit(opts);
  _equip359Record(store, item, 'replace', docNo, cost, basis, {
    installDay: today, originalYuan: cost, originalSrc: 'paid',
    lifeYears: est.lifeYears, status: 'active',
    boost: Math.max(0, 96 - item.baseHealth), boostDay: today,
    lastMaintainDay: 0, lastRepairDay: 0, lastReplaceDay: today,
    scrapDay: 0, gen: item.gen + 1,
  });
  _equip359PendingReplace = '';
  _equip359Feed(store, store.name + '的' + item.name + '换新了，花了 ' +
    _equip359Money(cost) + '（单号 ' + docNo + '），新设备' +
    _equip359Date(today) + '入账，折旧从头算。');
  _equip359Msg = '✓ 换新了：新' + item.name + '花了 ' + _equip359Money(cost) +
    '（单号 ' + docNo + '），' + _equip359Date(today) +
    '入账，健康约 96，折旧从头算、只记设备账不扣现金。';
  return {
    ok: true, docNo: docNo, storeId: store.id, equipId: item.id,
    name: item.name, cost: cost, oldNetYuan: item.netYuan,
    healthAfter: 96, basis: basis, msg: _equip359Msg,
  };
}

/* ---------- 亲手动作四：报废处置（残值回收真入现金） ---------- */
function equip359Scrap(storeId, equipId, opts) {
  opts = _equip359Opts(opts);
  var today = _equip359Day();
  var got = _equip359Resolve(storeId, equipId);
  if (got.err) return got.err;
  var store = got.store, item = got.item;
  if (!item.canScrap) {
    return _equip359Reject('condition', item.scrapWhy + '钱一分没动。',
      { netYuan: item.netYuan, remainYears: item.remainYears });
  }
  var recovery = item.scrapRecoveryYuan;
  var seq = _equip359NextSeq();
  var docNo = _equip359DocNo('BF', seq, today);
  var basis = store.name + '的' + item.name + '报废处置：用了约 ' +
    item.usedYears + ' 年、还剩约 ' + item.remainYears + ' 年寿命、账面净值 ' +
    _equip359Money(item.netYuan) + '，按残值回收 ' + _equip359Money(recovery) +
    ' 入公司现金，台账注销，这件设备不再上岗。';
  var why = '报废单 ' + docNo + '：' + store.name + '的' + item.name + '报废处置残值回收';
  if (recovery > 0 && !_equip359Earn(store, recovery, 'capex', why)) {
    return _equip359Reject('settle', '残值回收的钱没能入账，这回没报废成，钱一分没动，稍后再试。');
  }
  _equip359Record(store, item, 'scrap', docNo, recovery, basis, {
    status: 'scrapped', scrapDay: today, boost: 0, boostDay: 0,
  });
  _equip359Feed(store, store.name + '的' + item.name + '报废了，残值回收 ' +
    _equip359Money(recovery) + ' 入公司现金（单号 ' + docNo + '），台账已经注销。');
  _equip359Msg = '✓ 报废了：' + item.name + '残值回收 ' +
    _equip359Money(recovery) + ' 已入公司现金（单号 ' + docNo +
    '），台账注销，这件设备不再上岗。';
  return {
    ok: true, docNo: docNo, storeId: store.id, equipId: item.id,
    name: item.name, recoveryYuan: recovery, netYuan: item.netYuan,
    basis: basis, msg: _equip359Msg,
  };
}

/* ---------- 卡片（暖象牙、墨绿、黄铜金） ---------- */
function _equip359BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fffaf0;color:#17352b');
}
function _equip359Row(label, amountTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:4px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _equip359Esc(label) +
    (note ? ' <span style="opacity:.75;font-size:12px">' +
      _equip359Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap">' +
    _equip359Esc(amountTxt) + '</span></div>';
}
function equip359CardHTML(storeId) {
  var view = equip359View(storeId);
  var html = '<div class="equip359-card" style="background:linear-gradient(180deg,#fbf6ea,#f3ead6);' +
    'color:#17352b;border:1px solid #b08d3e;border-radius:14px;padding:14px 16px">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '设备主管老陈把设备账摆在桌上：这家店主要设备各用了几年、账面还值多少、' +
    '哪件保养到期、哪件故障风险高，都在下面。原值按业态和座位数估算、不是买入发票价；' +
    '折旧只记设备账，不从现金里扣。保养、维修、换新真付钱，报废残值真入现金。' +
    '</div>';
  if (_equip359Msg) {
    html += '<div role="status" style="margin:6px 0">' + _equip359Esc(_equip359Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-equip359-store="' + _equip359Esc(s.id) +
        '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
        _equip359BtnStyle(active) + '">' + _equip359Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store || !view.items.length) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _equip359Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _equip359Esc(view.text) +
    (view.cashYuan == null ? '' : '公司现金眼下 ' + _equip359Money(view.cashYuan) + '。') +
    '</div>';
  html += '<div style="font-weight:700;color:#14532d;margin-top:8px">' +
    _equip359Esc(view.store.name) + '主要设备' +
    (view.kindKnown ? '（' + _equip359Esc(view.kindName) + '）' : '（业态暂缺，按寻常后厨看）') +
    '</div>';
  view.items.forEach(function (x) {
    html += '<div style="padding:8px 0;border-top:1px solid rgba(176,141,62,.45)">';
    html += '<div style="font-weight:700;color:#14532d">' + _equip359Esc(x.name) +
      (x.gen > 0 ? '（第 ' + (x.gen + 1) + ' 台）' : '') +
      '　' + _equip359Esc(x.riskTxt) + '</div>';
    if (x.health == null) {
      html += '<div style="margin:4px 0">健康暂缺，已用年限和账面净值先算不了，也不凭空花钱。</div>';
      html += '</div>';
      return;
    }
    html += _equip359Row('健康', '约 ' + x.health + '（' + x.label + '）',
      x.boost > 0 ? '保养维修抬上来的那截记在本卡账上' : '');
    html += _equip359Row('原值与寿命',
      _equip359Money(x.originalYuan) + ' · 寿命 ' + x.lifeYears + ' 年',
      (x.originalSrc === 'paid' ? '换新实付，' : '按业态和座位数估算，') +
      x.installTxt + '入账，已用约 ' + x.usedYears + ' 年、还剩约 ' +
      x.remainYears + ' 年');
    html += _equip359Row('账面净值', _equip359Money(x.netYuan),
      '每月折旧约 ' + _equip359Money(x.monthlyDepYuan) +
      '、已折旧约 ' + _equip359Money(x.accumDepYuan) +
      '、残值 ' + _equip359Money(x.residualYuan) + '，折旧只记账不扣现金');
    html += _equip359Row('下回保养',
      (x.maintainDue ? '▲ 已到期 · ' : '● ') + x.nextMaintainTxt,
      x.maintainDue ? '到期了，安排一回保养' : '还没到期');
    if (x.status !== 'scrapped') {
      html += '<div style="margin:4px 0">';
      if (x.canMaintain) {
        html += '<button type="button" data-equip359-maintain="' + _equip359Esc(x.id) +
          '" style="' + _equip359BtnStyle(false) + '">安排保养 · ' +
          _equip359Money(x.maintainCost) + '</button>';
      }
      if (x.canRepair) {
        html += '<button type="button" data-equip359-repair="' + _equip359Esc(x.id) +
          '" style="' + _equip359BtnStyle(false) + '">故障维修 · ' +
          _equip359Money(x.repairCost) + '</button>' +
          '<span style="opacity:.75;font-size:12px">停机约 ' + x.downtimeDays +
          ' 天，耽误的生意估算约 ' +
          (x.downtimeLossYuan == null ? '暂缺' : _equip359Money(x.downtimeLossYuan)) +
          '，不另扣现金</span>';
      }
      if (x.canReplace) {
        if (_equip359PendingReplace === x.id && x.needConfirmReplace) {
          html += '<button type="button" data-equip359-replace-confirm="' +
            _equip359Esc(x.id) + '" style="' + _equip359BtnStyle(true) +
            '">确认换新 · ' + _equip359Money(x.replaceCost) +
            '（旧净值 ' + _equip359Money(x.netYuan) + '）</button>';
        } else {
          html += '<button type="button" data-equip359-replace="' + _equip359Esc(x.id) +
            '" style="' + _equip359BtnStyle(false) + '">更新换新 · ' +
            _equip359Money(x.replaceCost) +
            (x.needConfirmReplace ? '（旧净值高，须确认）' : '') + '</button>';
        }
      }
      if (x.canScrap) {
        html += '<button type="button" data-equip359-scrap="' + _equip359Esc(x.id) +
          '" style="' + _equip359BtnStyle(false) + '">报废处置 · 残值回收 ' +
          _equip359Money(x.scrapRecoveryYuan) + '</button>';
      }
      html += '</div>';
      [x.maintainWhy, x.repairWhy, x.replaceWhy, x.scrapWhy].forEach(function (w) {
        if (w) {
          html += '<div style="opacity:.75;font-size:12px;margin:2px 0">' +
            _equip359Esc(w) + '</div>';
        }
      });
    }
    html += '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.75;font-size:12px;margin:4px 0">' +
      _equip359Esc(m) + '</div>';
  });
  if (view.entries.length) {
    var kindTxt = { maintain: '保养', repair: '维修', replace: '换新', scrap: '报废' };
    html += '<div style="font-weight:700;color:#14532d;margin-top:8px">这家店的设备台账</div>';
    view.entries.forEach(function (o) {
      html += _equip359Row(o.dateTxt + ' · ' + o.docNo,
        kindTxt[o.kind] + ' ' + _equip359Money(o.amountYuan),
        o.name + (o.kind === 'scrap' ? '，残值已入现金' : '，已付清'));
    });
  }
  html += '</div>';
  return html;
}
function equip359Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) { box.innerHTML = equip359CardHTML(_equip359SelStore); equip359Bind(box); }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._equip359Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._equip359Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-equip359-store]', function (b) {
    _equip359SelStore = b.getAttribute('data-equip359-store');
    _equip359PendingReplace = '';
    draw();
  });
  var act = function (attr, fn) {
    bindAll('[' + attr + ']', function (b) {
      var view = equip359View(_equip359SelStore);
      if (view.store) fn(view.store.id, b.getAttribute(attr));
      draw();
    });
  };
  act('data-equip359-maintain', function (sid, id) { equip359Maintain(sid, id); });
  act('data-equip359-repair', function (sid, id) { equip359Repair(sid, id); });
  act('data-equip359-scrap', function (sid, id) { equip359Scrap(sid, id); });
  act('data-equip359-replace', function (sid, id) {
    var r = equip359Replace(sid, id);
    _equip359PendingReplace = (r && r.needConfirm) ? id : '';
  });
  act('data-equip359-replace-confirm', function (sid, id) {
    equip359Replace(sid, id, { confirm: true });
    _equip359PendingReplace = '';
  });
}
/* 总部总览挂载：整张卡摆到眼前，选店办事后重画。 */
function equip359Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _equip359SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>门店设备资产</h4><div id="equip359Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#equip359Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = equip359CardHTML(_equip359SelStore);
    equip359Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 门店设备资产结束 v3.59 ================= */
