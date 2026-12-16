/* ================= 门店设备与食安（sandbox/store-equipsafe-ops.js）v3.39 =================
 * 门店经营模拟辅线：在 v3.24 设备维保、v3.23 临期去化、
 * 质量安全中心食安巡检、法务证照日历与 v3.31 厨房队列 /
 * v3.36 逐单评价之上，把每家店的设备健康与食安风险摆到总
 * 部总览上，再给老板两个亲手能办的动作，不另造一本账：
 *   ① 设备健康只读现账现算：冷藏、灶台、排烟、收银等设备
 *      按门店业态摆（火锅看电磁炉与汤锅、烘焙看烤箱醒发
 *      箱、茶饮看制冰机封口机……），整店健康先读设备维保
 *      那本账（equipOpsView），维保文件没拼入时按同一把尺
 *      读门店店况/口碑/生意强度折；每件设备在整店健康上
 *      按忙碌程度与固定偏磨损，同样的一天同样的店读数每
 *      次一样。店况账缺就明说暂缺、不摆假数；业态账缺按
 *      寻常后厨摆并明说。只看不落键、不动钱，开局零变化；
 *   ② 食安风险只读现账现算，四项各有来历、账缺明说暂缺
 *      不编：临期食材读仓里临期批次（expiryOpsView，各店
 *      共用一个仓，文案明说仓里），冷藏温度与食品留样读
 *      质量安全中心巡检问题单/巡检记录里挂着的事，人员
 *      健康证读法务证照日历里这家店那张证的到期日。四项
 *      一项账都没有时风险明说暂缺，不凭空给分；
 *   ③ 老板亲手两动作：设备够旧的店安排设备大检修（师傅
 *      逐件查冷藏灶台排烟收银、换易损件，管六天），食安
 *      风险够高的店安排食安自查整改（店长带人逐项自查、
 *      临期先处置、温度留样补记录、健康证排续办，管五
 *      天），都真扣钱、明天起管用。设备还健康、食安还平
 *      稳、生意太淡的闲店、已经办着、刚办完还在歇、现金
 *      不够、店没营业，都拒绝且一分不动、不落键；同一家
 *      店同一时间只办一轮，全公司同时至多三家，办完歇一
 *      阵才能再办，防连点刷来客。大额走与其它部门同一道
 *      核对门；
 *   ④ 因果单一出口：两动作多带的来客只经
 *      equipSafe339TrafficFactor 一处进账，大检修单独至多
 *      多 0.6 个百分点、自查整改单独至多多 0.5 个百分点；
 *      算好处时先看打包台、帮厨补货、差评回访已经多带了
 *      多少（读 storeOrderTrafficFactor、
 *      kitchen331TrafficFactor、orderReview336TrafficFactor
 *      三个既有出口的返回值），只补到合起来至多多 2% 为
 *      止，与宏观形势合起来至多多一成，同一批客人不重复
 *      算。没办恒为 1、且不去读那三个出口，开局与旧版逐
 *      位一致。钱只经 GAME.mut.money.spend 真扣一次。既有
 *      出口都不读本文件，无互调绕圈。
 * 状态挂 GAME.state.cross.equipsafe339（随全量克隆进存
 * 档，格式仍为 1），只在真办成后才建；旧档没有这一格照
 * 常打开。文案只写游戏世界里的事（哪家店哪件设备旧了、
 * 哪项食安挂着事、花多少钱、哪天起管用）。
 * 集成（集成组）：
 *   - 拼入顺序：排在 order-review-ops.js 之后（只读设备
 *     维保/临期/巡检/证照现账与三个既有来客出口，任一没
 *     拼入也不报错、账缺明说暂缺）；
 *   - 总部总览（hq.js secHQ 总览段，orderReview336Mount
 *     那一行旁）加一行：
 *       if (typeof equipSafe339Mount === 'function') equipSafe339Mount(B);
 *   - 日界（sim.js，orderReview336Tick 那一行旁）加一行：
 *       try { if (typeof equipSafe339Tick === 'function') equipSafe339Tick(day); } catch (e) {}
 *     不调也不丢账，打开牌子会把办完的日子补记；
 *   - 读档（save.js，orderreview336 那一行旁）加一行：
 *       try { if (typeof equipSafe339Restore === 'function') equipSafe339Restore(g && g.cross ? _saveClone(g.cross.equipsafe339) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'equipsafe339'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 *   - 来客影响只接一处：storeops/storeops.js 的
 *     storeOpsTrafficFactor 里、逐单评价
 *     orderReview336TrafficFactor 那一行之后（同一段 try
 *     内或紧随其后）加
 *       try { if (typeof equipSafe339TrafficFactor === 'function') { var _esF = equipSafe339TrafficFactor(store, d); if (typeof _esF === 'number' && isFinite(_esF) && _esF > 0) f *= _esF; } } catch (e) {}
 *     不要再叠一层上限（本文件已与打包台/帮厨/补货/回访
 *     合算至多多 2%、与宏观合算至多多一成），也不要再往
 *     厨房或评价出口里合并一遍——大检修与自查整改的好处
 *     只从这一处进来，乘两次就是双计。不要接到营收、翻
 *     台、设备健康或食安分的别处。
 * 函数名查重：equipSafe339 / EQUIPSAFE339 / _es339 前缀
 * 在 sandbox 内无重名（2026-12-16 grep 核过）。 */
var EQUIPSAFE339_PARAMS = {
  maxStores: 3,          /* 全公司同时至多三家店办着 */
  sharedCap: 0.02,       /* 与打包台/帮厨/补货/回访合起来至多多 2% */
  idleRevenue: 1500,     /* 日营收低于这条线算闲店，先别花这笔钱 */
  overhaul: {
    days: 6, cooldownDays: 10, bonusCap: 0.006,
    healthLine: 82,      /* 整店设备健康低于这条线才值得大检修 */
    worstLine: 68,       /* 或最旧那件低于这条线也值得 */
    costBase: 2600, costPerSeat: 18, costCap: 9000,
    bonusBase: 0.002, bonusSlope: 0.00012,
  },
  selfcheck: {
    days: 5, cooldownDays: 8, bonusCap: 0.005,
    riskLine: 30,        /* 食安风险到这条线才值得自查整改 */
    costBase: 900, costPerSeat: 8, costPerStaff: 20, costCap: 4000,
    bonusBase: 0.0015, bonusSlope: 0.00005,
  },
  roundCap: 60, logCap: 40,
};
var EQUIPSAFE339_KINDS = [
  { key: 'overhaul', name: '设备大检修' },
  { key: 'selfcheck', name: '食安自查整改' },
];
/* 按业态摆设备：寻常后厨四件打底，各业态换上自家要紧的件 */
var EQUIPSAFE339_EQUIP = {
  '火锅': ['冷藏柜', '桌边电磁炉', '汤底熬制锅', '排烟系统', '收银系统'],
  '烘焙': ['冷藏柜', '烤箱', '醒发箱', '排烟系统', '收银系统'],
  '茶饮': ['冷藏柜', '制冰机', '封口机', '收银系统'],
  '咖啡': ['冷藏柜', '咖啡机', '制冰机', '收银系统'],
  '烧烤': ['冷藏柜', '烤炉', '排烟系统', '收银系统'],
  '粤菜': ['冷藏柜', '灶台', '蒸柜', '排烟系统', '收银系统'],
  '粉面': ['冷藏柜', '煮面炉', '排烟系统', '收银系统'],
  '面馆': ['冷藏柜', '煮面炉', '排烟系统', '收银系统'],
  '米线': ['冷藏柜', '煮面炉', '排烟系统', '收银系统'],
  '快餐': ['冷藏柜', '灶台', '保温柜', '排烟系统', '收银系统'],
  '酒馆': ['冷藏酒柜', '灶台', '排烟系统', '收银系统'],
};
var EQUIPSAFE339_EQUIP_DEFAULT = ['冷藏柜', '灶台', '排烟系统', '收银系统'];
var _es339Msg = '';
function _es339Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _es339BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _es339Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _es339Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.round(day) - 1)); /* 开业那天是 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _es339Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _es339Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _es339Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_es339BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _es339StoreById(id) {
  var found = null;
  _es339Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
/* 直传门店对象也只认真实名单里那一家：名单上没有的假店
 * 对象一律当没找到，假店自带的营收健康不算数、不花钱。 */
function _es339ResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') {
    return _es339BadId(storeOrId.id) ? null : _es339StoreById(storeOrId.id);
  }
  return _es339StoreById(storeOrId);
}
function _es339Open(store) { return !!store && (!store.status || store.status === '营业中'); }
function _es339Seats(store) {
  return (store && typeof store.seats === 'number' && isFinite(store.seats) && store.seats > 0)
    ? Math.min(1000, Math.floor(store.seats)) : 60;
}
function _es339Staff(store) {
  return (store && typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0)
    ? Math.min(200, Math.floor(store.staff)) : 12;
}
function _es339KindOk(k) {
  return EQUIPSAFE339_KINDS.some(function (x) { return x.key === k; });
}
function _es339KindName(k) {
  var found = '';
  EQUIPSAFE339_KINDS.forEach(function (x) { if (x.key === k) found = x.name; });
  return found;
}
function _es339Hash(s) {
  var h = 0, str = String(s || '');
  for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000;
  return h;
}

/* ---------- 设备健康：先读维保现账，读不到按同一把尺折 ---------- */
var _es339EquipCache = { key: '', map: null };
function _es339EquipBaseMap() {
  var stores = _es339Stores();
  var eoKey = '';
  try {
    var eo0 = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.equipops : null;
    if (eo0 && eo0.stores) eoKey = Object.keys(eo0.stores).sort().map(function (k) {
      var rec = eo0.stores[k] || {};
      return k + ':' + rec.health + ':' + rec.healthDay;
    }).join(',');
  } catch (e) {}
  var key = _es339Day() + '|' + eoKey + '|' + stores.map(function (s) {
    return [s.id, s.health, s.rating, s.revenue, s.area, s.status].join(':');
  }).join('|');
  if (_es339EquipCache.key === key && _es339EquipCache.map) return _es339EquipCache.map;
  var map = {};
  try {
    if (typeof equipOpsView === 'function') {
      var v = equipOpsView();
      /* 只认有真账的店：店况记着、或维保账里管过留了锚。两样
       * 都没有时维保那边摆的是寻常数，这里明说暂缺不借。 */
      var managed = {};
      try {
        var eo = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
          ? GAME.state.cross.equipops : null;
        if (eo && eo.stores && typeof eo.stores === 'object') {
          Object.keys(eo.stores).forEach(function (k) {
            var rec = eo.stores[k];
            if (rec && rec.health != null && isFinite(+rec.health)) managed[k] = 1;
          });
        }
      } catch (e) {}
      var healthKnown = {};
      stores.forEach(function (s) {
        if (typeof s.health === 'number' && isFinite(s.health)) healthKnown[String(s.id)] = 1;
      });
      if (v && Array.isArray(v.stores)) v.stores.forEach(function (r) {
        if (r && !_es339BadId(r.storeId) && typeof r.health === 'number' && isFinite(r.health) &&
            (healthKnown[String(r.storeId)] || managed[String(r.storeId)])) {
          map[String(r.storeId)] = Math.round(_es339Num(r.health, 5, 98, 80) * 10) / 10;
        }
      });
    }
  } catch (e) { map = {}; }
  _es339EquipCache = { key: key, map: map };
  return map;
}
/* 维保文件没拼入时的同一把尺：店况 + 口碑 − 生意强度磨损
 * + 店号偏，与 equip-ops.js 的 _eqoBaseHealth 同口径。店况
 * 账缺返回 null，明说暂缺不编。 */
function _es339EquipBase(store) {
  var map = _es339EquipBaseMap();
  if (map[String(store.id)] != null) return map[String(store.id)];
  if (!(typeof store.health === 'number' && isFinite(store.health))) return null;
  var h = _es339Num(store.health, 0, 100, 80);
  var rating = _es339Num(store.rating, 3, 5, 4.2);
  var area = _es339Num(store.area, 30, 2000, 180);
  var revenue = _es339Num(store.revenue, 0, 1000000, 0);
  var intensity = revenue / area;
  var wear = intensity > 45 ? 3 : intensity > 35 ? 2 : intensity > 25 ? 1 : 0;
  var seed = 0;
  var idNum = +store.id;
  if (isFinite(idNum)) seed = ((Math.round(idNum) * 37) % 7) - 3;
  else seed = (_es339Hash(store.id) % 7) - 3;
  return Math.round(_es339Num(h + Math.round((rating - 4.2) * 5) - wear + seed, 8, 97, 80));
}
function _es339EquipLabel(h) {
  if (h == null) return '暂缺';
  if (h >= 85) return '运转顺畅';
  if (h >= 70) return '运转正常';
  if (h >= 60) return '有点老化';
  if (h >= 45) return '故障风险高';
  return '随时停摆';
}
function _es339Equipments(store) {
  var kindName = '';
  ['kind', 'format', 'bizType'].forEach(function (f) {
    if (!kindName && typeof store[f] === 'string' && store[f].trim()) kindName = store[f].trim().slice(0, 20);
  });
  var names = EQUIPSAFE339_EQUIP[kindName] || EQUIPSAFE339_EQUIP_DEFAULT;
  var base = _es339EquipBase(store);
  var seats = _es339Seats(store);
  var revenue = (typeof store.revenue === 'number' && isFinite(store.revenue))
    ? Math.max(0, store.revenue) : null;
  var intensity = revenue != null ? revenue / Math.max(1, seats) : 0;
  var hotWear = intensity > 160 ? 5 : intensity > 120 ? 3 : intensity > 80 ? 1 : 0;
  var list = names.map(function (name) {
    if (base == null) return { name: name, health: null, label: '暂缺' };
    var adj = (_es339Hash(String(store.id) + '|' + name) % 11) - 6; /* 每件固定偏 -6..+4 */
    if (name === '收银系统') adj += 3;
    if (name === '排烟系统') adj -= 2;
    if (/灶台|烤箱|烤炉|煮面炉|蒸柜|电磁炉|熬制锅/.test(name)) adj -= hotWear;
    var health = Math.round(_es339Num(base + adj, 5, 98, base));
    return { name: name, health: health, label: _es339EquipLabel(health) };
  });
  var equipHealth = null, worst = null;
  if (base != null && list.length) {
    equipHealth = Math.round(list.reduce(function (n, e) { return n + e.health; }, 0) / list.length);
    list.forEach(function (e) { if (!worst || e.health < worst.health) worst = e; });
  }
  return { kindName: kindName, kindKnown: !!kindName, base: base,
    list: list, equipHealth: equipHealth, worst: worst };
}

/* ---------- 食安风险：四项各读各的现账，账缺明说暂缺 ---------- */
function _es339RiskItem(key, name, known, level, text) {
  var names = ['平稳', '留意', '挂着事', '要紧'];
  return { key: key, name: name, known: !!known,
    level: known ? Math.max(0, Math.min(3, Math.round(level))) : null,
    levelName: known ? names[Math.max(0, Math.min(3, Math.round(level)))] : '暂缺',
    points: known ? [0, 12, 25, 40][Math.max(0, Math.min(3, Math.round(level)))] : 0,
    text: text };
}
function _es339RiskExpiry() {
  var items = null;
  try {
    items = (typeof GAME !== 'undefined' && GAME.state && GAME.state.inventory)
      ? GAME.state.inventory.items : null;
  } catch (e) { items = null; }
  if (!Array.isArray(items) || typeof expiryOpsView !== 'function') {
    return _es339RiskItem('expiry', '临期食材', false, null,
      '仓里临期食材的账暂缺，这项先不算，等仓里记上货再看。');
  }
  var v = null;
  try { v = expiryOpsView(); } catch (e) { v = null; }
  if (!v || !Array.isArray(v.batches)) {
    return _es339RiskItem('expiry', '临期食材', false, null,
      '仓里临期食材的账暂缺，这项先不算，等仓里记上货再看。');
  }
  var n = v.batches.length;
  var expired = Math.round(_es339Num(v.expiredCount, 0, 1000, 0));
  var value = Math.round(_es339Num(v.totalValue, 0, 100000000, 0));
  if (!n) return _es339RiskItem('expiry', '临期食材', true, 0,
    '仓里没有临期批次，各店共用的仓还算清爽。');
  var level = expired > 0 ? 3 : (n >= 2 || value >= 20000) ? 2 : 1;
  var first = v.batches[0] || {};
  return _es339RiskItem('expiry', '临期食材', true, level,
    '仓里压着 ' + n + ' 批临期食材、货值约 ' + _es339Money(value) +
    (expired > 0 ? '，其中 ' + expired + ' 批已经过了处置期限，只能报损销毁' :
      '，最要紧的是那批' + String(first.inv || '食材') +
      (first.deadlineTxt ? '，要在' + first.deadlineTxt + '前处置' : '')) +
    '（各店共用一个仓）。');
}
/* 温度/留样读巡检现账：只读 cross.qa 原账，不调 qaState，
 * 免得只看一眼就替人家建账。查过这家店（有巡检记录或问题
 * 单）才算有账；没查过明说暂缺。 */
function _es339QaLedger(store) {
  var qa = null;
  try {
    qa = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.qa : null;
  } catch (e) { qa = null; }
  if (!qa || typeof qa !== 'object' || Array.isArray(qa)) return null;
  var issues = (Array.isArray(qa.issues) ? qa.issues : []).filter(function (x) {
    return x && typeof x === 'object' && String(x.storeId) === String(store.id);
  });
  var inspections = (Array.isArray(qa.inspections) ? qa.inspections : []).filter(function (x) {
    return x && typeof x === 'object' &&
      (String(x.storeId) === String(store.id) ||
        (x.storeId == null && String(x.storeName || '') === String(store.name || '')));
  });
  if (!issues.length && !inspections.length) return null;
  return { issues: issues, inspections: inspections };
}
function _es339RiskQa(store, key, name, itemName, word) {
  var led = _es339QaLedger(store);
  if (!led) {
    return _es339RiskItem(key, name, false, null,
      '这家店还没被巡检查过，' + name + '的账暂缺，这项先不算。');
  }
  var sev = { '一般': 1, '较重': 2, '重大': 3 };
  var worst = 0, worstText = '';
  led.issues.forEach(function (x) {
    if (x.status === '已关闭') return;
    var hit = false, text = '', itemSev = 0;
    (Array.isArray(x.qaItems) ? x.qaItems : []).forEach(function (it) {
      if (it && it.name === itemName && it.level && it.level !== '合格') {
        hit = true; text = String(it.text || '');
        itemSev = Math.max(itemSev, sev[it.level] || 1);
      }
    });
    if (!hit) {
      (Array.isArray(x.findings) ? x.findings : []).forEach(function (f) {
        if (typeof f === 'string' && f.indexOf(word) >= 0 &&
            !/齐全|没问题|没有/.test(f)) { hit = true; text = f; }
      });
      itemSev = sev[x.level] || 1; /* 没逐项清单时按整单等级算 */
    }
    if (hit && itemSev > worst) { worst = itemSev; worstText = text; }
  });
  if (worst > 0) {
    return _es339RiskItem(key, name, true, worst,
      '巡检问题单上挂着：' + (worstText || name + '有事没改完') + '。');
  }
  var last = led.inspections[0] || null;
  return _es339RiskItem(key, name, true, 0,
    '巡检问题单上没有挂' + name + '的事' +
    (last && isFinite(+last.day) ? '，最近一次查是' + _es339Date(+last.day) : '') + '。');
}
function _es339RiskCert(store, today) {
  var law = null;
  try {
    law = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.law : null;
  } catch (e) { law = null; }
  var lic = null;
  if (law && typeof law === 'object' && Array.isArray(law.licenses)) {
    law.licenses.forEach(function (l) {
      if (l && typeof l === 'object' && l.type === 'health' &&
          String(l.storeId) === String(store.id)) lic = l;
    });
  }
  if (lic && isFinite(+lic.expiryDay)) {
    var left = Math.round(+lic.expiryDay) - today;
    if (lic.status === '已过期' || left < 0) {
      return _es339RiskItem('cert', '人员健康证', true, 3,
        '这家店员工健康证已经过期（' + _es339Date(+lic.expiryDay) +
        '到期），得赶紧排续办，过期的不能上岗。');
    }
    if (left <= 30) {
      return _es339RiskItem('cert', '人员健康证', true, 2,
        '这家店员工健康证' + _es339Date(+lic.expiryDay) + '到期，只剩 ' +
        left + ' 天，续办要排上日程了。');
    }
    if (left <= 90) {
      return _es339RiskItem('cert', '人员健康证', true, 1,
        '这家店员工健康证' + _es339Date(+lic.expiryDay) + '到期，还有 ' +
        left + ' 天，先留意着。');
    }
    return _es339RiskItem('cert', '人员健康证', true, 0,
      '这家店员工健康证' + _es339Date(+lic.expiryDay) + '才到期，还早。');
  }
  if (typeof store.cert === 'string' && store.cert.trim()) {
    var cert = store.cert.trim().slice(0, 40);
    if (/过期/.test(cert)) return _es339RiskItem('cert', '人员健康证', true, 3,
      '门店证照上记着：' + cert + '，得赶紧排续办。');
    if (/健康证/.test(cert) && /待续|临近|到期/.test(cert)) {
      return _es339RiskItem('cert', '人员健康证', true, 2,
        '门店证照上记着：' + cert + '，续办要排上日程了。');
    }
    return _es339RiskItem('cert', '人员健康证', true, 0,
      '门店证照上记着：' + cert + '。');
  }
  return _es339RiskItem('cert', '人员健康证', false, null,
    '这家店人员健康证的账暂缺，这项先不算，等证照记进来再看。');
}
function _es339Risks(store, today) {
  var items = [
    _es339RiskExpiry(),
    _es339RiskQa(store, 'temp', '冷藏温度', '冷链温度', '温度'),
    _es339RiskQa(store, 'sample', '食品留样', '食品留样', '留样'),
    _es339RiskCert(store, today),
  ];
  var known = items.filter(function (x) { return x.known; });
  var score = known.length
    ? Math.min(100, known.reduce(function (n, x) { return n + x.points; }, 0)) : null;
  var worst = null;
  known.forEach(function (x) { if (!worst || x.level > worst.level) worst = x; });
  return { items: items, score: score, knownCount: known.length,
    missing: items.filter(function (x) { return !x.known; }).map(function (x) { return x.name; }),
    worst: worst,
    levelName: score == null ? '暂缺' : score >= 55 ? '要紧' : score >= 30 ? '挂着事' : score > 0 ? '留意' : '平稳' };
}

/* ---------- 状态：挂 cross.equipsafe339，懒种子、坏档清洗 ---------- */
function _es339HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.equipsafe339 && typeof GAME.state.cross.equipsafe339 === 'object' && !Array.isArray(GAME.state.cross.equipsafe339)); } catch (e) { return false; }
}
function _es339Blank(today) {
  return { v: 1, seq: 0, lastTickDay: today, rounds: [], cooldowns: {},
    stats: { overhauls: 0, selfchecks: 0, spent: 0 }, log: [] };
}
function _es339StoreKeyOk(k) {
  if (_es339BadId(k)) return false;
  return _es339Stores().some(function (x) { return String(x.id) === String(k); });
}
/* 坏档清洗：原型键、天文数、假动作、重复轮次、同一家店日子
 * 重叠、早已过期的轮次收回界内。只清洗已有状态、不给旧档
 * 添新格。 */
function _es339Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var P = EQUIPSAFE339_PARAMS, today = _es339Day();
  st.v = 1;
  st.seq = Math.round(_es339Num(st.seq, 0, 1000000, 0));
  st.lastTickDay = Math.min(today, Math.round(_es339Num(st.lastTickDay, 0, 100000, today)));
  var seen = Object.create(null), rounds = [];
  (Array.isArray(st.rounds) ? st.rounds : []).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || _es339BadId(r.id) || seen[r.id]) return;
    if (!_es339KindOk(r.kind)) return;
    if (!_es339StoreKeyOk(r.storeId)) return; /* 名单上没有的店，轮次不算数、不占三家名额 */
    /* 没真花过钱的轮次不白给来客好处：成本至少够这一轮的起步价 */
    if (!(+r.cost >= P[r.kind].costBase)) return;
    var kp = P[r.kind];
    if (isFinite(+r.startDay) && +r.startDay < today - 60 - kp.days) return;
    var startDay = Math.round(_es339Num(r.startDay, today - 60, today + 7, today + 1));
    var endDay = startDay + kp.days;
    if (endDay < today - 60) return;
    var overlap = rounds.some(function (x) {
      return String(x.storeId) === String(r.storeId) && startDay < x.endDay && x.startDay < endDay;
    });
    if (overlap) return;
    seen[r.id] = 1;
    rounds.push({
      id: String(r.id), kind: r.kind, storeId: r.storeId,
      storeName: String(r.storeName || '门店').slice(0, 60),
      day: Math.round(_es339Num(r.day, startDay - 7, startDay, startDay - 1)),
      startDay: startDay, endDay: endDay,
      cost: Math.round(_es339Num(r.cost, 0, kp.costCap, 0)),
      bonus: Math.round(_es339Num(r.bonus, 0, kp.bonusCap, 0) * 10000) / 10000,
      equipHealth: (r.equipHealth == null || !isFinite(+r.equipHealth)) ? null
        : Math.round(_es339Num(r.equipHealth, 0, 100, 0)),
      riskScore: (r.riskScore == null || !isFinite(+r.riskScore)) ? null
        : Math.round(_es339Num(r.riskScore, 0, 100, 0)),
      endedLogged: !!r.endedLogged,
    });
  });
  /* 全公司同时至多三家办着：坏档塞十家同时生效的轮次，按先
   * 后只留三家，多的丢掉，不绕过上限刷来客。 */
  var keptRounds = [];
  rounds.forEach(function (r) {
    var concurrent = keptRounds.filter(function (x) {
      return r.startDay < x.endDay && x.startDay < r.endDay;
    }).length;
    if (concurrent < P.maxStores) keptRounds.push(r);
  });
  while (keptRounds.length > P.roundCap) {
    var endedIx = -1;
    for (var ri = 0; ri < keptRounds.length; ri++) {
      if (keptRounds[ri].endDay <= today) { endedIx = ri; break; }
    }
    if (endedIx < 0) break;
    keptRounds.splice(endedIx, 1);
  }
  st.rounds = keptRounds;
  st.rounds.forEach(function (r) {
    var m = String(r.id).match(/^es339-(\d+)$/);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var cooldowns = {};
  var rawC = (st.cooldowns && typeof st.cooldowns === 'object' && !Array.isArray(st.cooldowns)) ? st.cooldowns : {};
  Object.keys(rawC).slice(0, 200).forEach(function (k) {
    if (!_es339StoreKeyOk(k)) return;
    var raw = (rawC[k] && typeof rawC[k] === 'object' && !Array.isArray(rawC[k])) ? rawC[k] : {};
    cooldowns[k] = {
      overhaul: Math.round(_es339Num(raw.overhaul, 0, today + P.overhaul.days + P.overhaul.cooldownDays + 7, 0)),
      selfcheck: Math.round(_es339Num(raw.selfcheck, 0, today + P.selfcheck.days + P.selfcheck.cooldownDays + 7, 0)),
    };
  });
  st.cooldowns = cooldowns;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    overhauls: Math.round(_es339Num(stats.overhauls, 0, 100000, 0)),
    selfchecks: Math.round(_es339Num(stats.selfchecks, 0, 100000, 0)),
    spent: Math.round(_es339Num(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, P.logCap).map(function (x) {
      return { day: Math.round(_es339Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) };
    });
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'lastTickDay', 'rounds', 'cooldowns', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _es339Peek() {
  if (!_es339HasState()) return null;
  try { return _es339Clean(GAME.state.cross.equipsafe339); } catch (e) { return null; }
}
function _es339Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_es339HasState()) GAME.state.cross.equipsafe339 = _es339Blank(_es339Day());
  return _es339Clean(GAME.state.cross.equipsafe339);
}
/* 读档后以存档为准：传存档里的 equipsafe339，旧档传 undefined 删掉残留。 */
function equipSafe339Restore(saved) {
  if (arguments.length === 0) return _es339Peek();
  _es339Msg = ''; /* 上一局的话不带进这一局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.equipsafe339 = _es339Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.equipsafe339;
  }
  return _es339Peek();
}
function _es339Log(st, day, text, dept) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > EQUIPSAFE339_PARAMS.logCap) st.log.length = EQUIPSAFE339_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd(dept || '运营管理中心', '运营', text, '门店'); } catch (e) {}
}
function _es339RoundFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && day >= r.startDay && day < r.endDay) found = r;
  });
  return found;
}
function _es339PendingFor(st, storeId, day) {
  if (!st) return null;
  var found = null;
  st.rounds.forEach(function (r) {
    if (String(r.storeId) === String(storeId) && r.startDay > day) found = r;
  });
  return found;
}

/* 一家店今天的设备与食安（只读现算）：每件设备健康多少、
 * 最旧哪件、食安四项各挂什么事、风险多少，两个动作能不能
 * 办、花多少钱、来客约多几成也一并说清。只看不落键。 */
function equipSafe339View(storeOrId, day) {
  var P = EQUIPSAFE339_PARAMS;
  var store = _es339ResolveStore(storeOrId);
  var today = (day == null) ? _es339Day() : Math.round(_es339Num(day, 0, 100000, _es339Day()));
  var view = { store: store || null, today: today, dateText: _es339Date(today),
    open: false, seats: 0, staff: 0, revenue: null, idle: false,
    kindName: '', kindKnown: false, equipments: [], equipHealth: null,
    equipLabel: '暂缺', worstEquip: null, equipHealthAfter: null,
    risks: [], riskScore: null, riskLevelName: '暂缺', riskKnownCount: 0,
    riskMissing: [], worstRisk: null, riskAfterEst: null,
    active: false, activeKind: '', pending: false, concurrent: 0,
    actions: {}, why: '' };
  EQUIPSAFE339_KINDS.forEach(function (k) {
    view.actions[k.key] = { kind: k.key, name: k.name, can: false, why: '',
      cost: 0, bonus: 0, bonusPct: 0, days: P[k.key].days,
      startDay: today + 1, endDay: today + 1 + P[k.key].days,
      cooldownUntil: 0, concurrent: 0 };
  });
  if (!store) { view.why = '没找到这家店。'; return view; }
  view.open = _es339Open(store);
  view.seats = _es339Seats(store);
  view.staff = _es339Staff(store);
  view.revenue = (typeof store.revenue === 'number' && isFinite(store.revenue))
    ? Math.max(0, Math.round(store.revenue)) : null;
  view.idle = view.revenue != null && view.revenue < P.idleRevenue;
  if (!view.open) {
    view.why = '这家店眼下没在营业，设备停着、后厨没开火，等开起来再看。';
    EQUIPSAFE339_KINDS.forEach(function (k) { view.actions[k.key].why = view.why; });
    return view;
  }
  var eq = _es339Equipments(store);
  view.kindName = eq.kindName;
  view.kindKnown = eq.kindKnown;
  view.equipments = eq.list;
  view.equipHealth = eq.equipHealth;
  view.equipLabel = _es339EquipLabel(eq.equipHealth);
  view.worstEquip = eq.worst;
  if (eq.equipHealth != null) {
    var gain = Math.round(_es339Num(Math.round((100 - eq.equipHealth) * 0.45), 4, 18, 4));
    view.equipHealthAfter = Math.min(98, eq.equipHealth + gain);
  }
  var rk = _es339Risks(store, today);
  view.risks = rk.items;
  view.riskScore = rk.score;
  view.riskLevelName = rk.levelName;
  view.riskKnownCount = rk.knownCount;
  view.riskMissing = rk.missing;
  view.worstRisk = rk.worst;
  view.riskAfterEst = rk.score == null ? null : Math.round(rk.score * 0.45);
  var st = _es339Peek();
  var activeRound = _es339RoundFor(st, store.id, today);
  view.active = !!activeRound;
  view.activeKind = activeRound ? activeRound.kind : '';
  view.pending = !!_es339PendingFor(st, store.id, today);
  EQUIPSAFE339_KINDS.forEach(function (k) {
    var a = view.actions[k.key], kp = P[k.key];
    a.cooldownUntil = (st && st.cooldowns[String(store.id)])
      ? Math.round(_es339Num(st.cooldowns[String(store.id)][k.key], 0, 100000, 0)) : 0;
    if (st) st.rounds.forEach(function (r) {
      if (a.startDay < r.endDay && r.startDay < a.endDay) a.concurrent++;
    });
    if (k.key === 'overhaul') {
      a.cost = Math.min(kp.costCap, kp.costBase + view.seats * kp.costPerSeat);
      if (view.equipHealth != null) {
        a.bonus = Math.round(Math.min(kp.bonusCap,
          kp.bonusBase + Math.max(0, kp.healthLine - view.equipHealth) * kp.bonusSlope) * 10000) / 10000;
      }
    } else {
      a.cost = Math.min(kp.costCap,
        kp.costBase + view.seats * kp.costPerSeat + view.staff * kp.costPerStaff);
      if (view.riskScore != null) {
        a.bonus = Math.round(Math.min(kp.bonusCap,
          kp.bonusBase + view.riskScore * kp.bonusSlope) * 10000) / 10000;
      }
    }
    a.bonusPct = Math.round(a.bonus * 1000) / 10;
    if (view.active) {
      a.why = _es339KindName(view.activeKind) + '已经办着了，这几天先把这一轮办完，不用再安排。';
    } else if (view.pending) {
      a.why = '已经安排好了，' + _es339Date(today + 1) + '起就办，这几天先等师傅和店长到岗。';
    } else if (a.cooldownUntil > today) {
      a.why = '上一轮' + k.name + '刚办完，先缓一缓，' + _es339Date(a.cooldownUntil) +
        '之后再看要不要办。';
    } else if (view.idle) {
      a.why = '这家店眼下生意淡、日营收约 ' + _es339Money(view.revenue) +
        '，先把客人招回来，' + k.name + '这笔钱等生意旺了再花。';
    } else if (k.key === 'overhaul' && view.equipHealth == null) {
      a.why = '这家店设备健康的账暂缺，先把店况记进来再看要不要大检修，不凭空花钱。';
    } else if (k.key === 'overhaul' && view.equipHealth >= P.overhaul.healthLine &&
        (!view.worstEquip || view.worstEquip.health >= P.overhaul.worstLine)) {
      a.why = '设备健康约 ' + view.equipHealth + '（' + view.equipLabel + '），最旧的' +
        (view.worstEquip ? view.worstEquip.name + '也有 ' + view.worstEquip.health : '设备也不旧') +
        '，眼下大检修是白花钱，日常巡检保养就够了。';
    } else if (k.key === 'selfcheck' && view.riskScore == null) {
      a.why = '这家店食安四项的账都暂缺，先巡检一次、把证照记进来，再看要不要自查整改，不凭空花钱。';
    } else if (k.key === 'selfcheck' && view.riskScore < P.selfcheck.riskLine &&
        (!view.worstRisk || view.worstRisk.level < 2)) {
      a.why = '食安风险约 ' + view.riskScore + '（' + view.riskLevelName + '），四项里没挂要紧事' +
        (view.riskMissing.length ? '（' + view.riskMissing.join('、') + '的账暂缺、没算进来）' : '') +
        '，眼下自查整改是白花钱，日常自查就够了。';
    } else if (a.concurrent >= P.maxStores) {
      a.why = '这几天已经有三家店办着大检修或自查整改了，师傅和店长分身乏术，先紧着最要紧的那几家。';
    } else a.can = true;
  });
  view.concurrent = Math.max(view.actions.overhaul.concurrent, view.actions.selfcheck.concurrent);
  return view;
}
/* 最要紧的营业店（只读）：设备越旧、食安风险越高排越前。 */
function equipSafe339Worst(day) {
  return _es339Stores().filter(_es339Open)
    .map(function (s) { return equipSafe339View(s, day); })
    .sort(function (a, b) {
      var ah = a.equipHealth == null ? 100 : a.equipHealth;
      var bh = b.equipHealth == null ? 100 : b.equipHealth;
      var ar = a.riskScore == null ? 0 : a.riskScore;
      var br = b.riskScore == null ? 0 : b.riskScore;
      return (ah - ar) - (bh - br);
    });
}
/* 办着的那轮增量（只摆数、不进账）：没办、日子不对、店没
 * 营业恒 0。 */
function equipSafe339Bonus(storeOrId, day) {
  var st = _es339Peek();
  if (!st) return 0;
  var store = _es339ResolveStore(storeOrId);
  if (!store || _es339BadId(store.id) || !_es339Open(store)) return 0;
  var d = (day == null) ? _es339Day() : Math.round(_es339Num(day, 0, 100000, _es339Day()));
  var round = _es339RoundFor(st, store.id, d);
  if (!round) return 0;
  return Math.max(0, Math.min(EQUIPSAFE339_PARAMS[round.kind].bonusCap, round.bonus));
}
/* 因果单一出口：大检修/自查整改只从这里多带一截来客，单
 * 独至多多 0.6/0.5 个百分点，且与打包台、帮厨、补货、差
 * 评回访合起来至多多 2%，与宏观形势合起来至多多一成。没
 * 办恒为 1（且不读那三个既有出口，开局零变化）；那几截已
 * 经把客人带满时，这里一截不多带。向下取四位小数，免得四
 * 舍五入顶过上限。 */
function equipSafe339TrafficFactor(storeOrId, day) {
  var bonus = equipSafe339Bonus(storeOrId, day);
  if (!(bonus > 0)) return 1;
  var store = _es339ResolveStore(storeOrId);
  var d = (day == null) ? _es339Day() : Math.round(_es339Num(day, 0, 100000, _es339Day()));
  var others = 1;
  try {
    if (typeof storeOrderTrafficFactor === 'function') {
      var packF = +storeOrderTrafficFactor(store, d);
      if (isFinite(packF) && packF > 0) others *= packF;
    }
  } catch (e) {}
  try {
    if (typeof kitchen331TrafficFactor === 'function') {
      var kitchenF = +kitchen331TrafficFactor(store, d);
      if (isFinite(kitchenF) && kitchenF > 0) others *= kitchenF;
    }
  } catch (e) {}
  try {
    if (typeof orderReview336TrafficFactor === 'function') {
      var reviewF = +orderReview336TrafficFactor(store, d);
      if (isFinite(reviewF) && reviewF > 0) others *= reviewF;
    }
  } catch (e) {}
  var cap = (1 + EQUIPSAFE339_PARAMS.sharedCap) / others - 1;
  try {
    if (typeof macroDemandFactor === 'function') {
      var macF = +macroDemandFactor();
      if (isFinite(macF) && macF > 1) cap = Math.min(cap, 1.10 / (macF * others) - 1);
    }
  } catch (e) {}
  bonus = Math.floor((Math.min(bonus, Math.max(0, cap)) + 1e-9) * 10000) / 10000;
  return Math.round((1 + bonus) * 10000) / 10000;
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _es339Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _es339Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _es339GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _es339GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _es339Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 老板亲手安排一轮：先核够不够格与重复，全过了才真扣钱、
 * 才落键；拒绝时一分不动。明天起管用，管五到六天。 */
function equipSafe339Arrange(storeId, kind, opts) {
  opts = _es339Opts(opts);
  if (!_es339KindOk(kind)) {
    return { ok: false, reason: 'none', msg: '没找着这种办法，先看各店设备与食安再安排。' };
  }
  var view = equipSafe339View(storeId);
  var a = view.actions[kind];
  if (!a.can) return { ok: false, reason: 'blocked', msg: a.why, view: view };
  var what = '给' + view.store.name + '安排' + a.name;
  var blocked = _es339Gate(a.cost, opts, what);
  if (blocked) { blocked.view = view; return blocked; }
  var why = kind === 'overhaul'
    ? '设备大检修：' + view.store.name + '设备健康约 ' + view.equipHealth +
      '、最旧的是' + (view.worstEquip ? view.worstEquip.name + '（约 ' + view.worstEquip.health + '）' : '后厨设备') +
      '，师傅逐件查冷藏灶台排烟收银、换易损件，管六天'
    : '食安自查整改：' + view.store.name + '食安风险约 ' + view.riskScore +
      '、最要紧的是' + (view.worstRisk ? view.worstRisk.name : '食安') +
      '，店长带人逐项自查整改，管五天';
  var paid = false;
  try {
    paid = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(a.cost, why,
        { acct: kind === 'overhaul' ? 'capex' : 'misc',
          bizRef: { type: 'equipsafe339', id: String(view.store.id) }, memo: why }));
  } catch (e) { paid = false; }
  if (!paid) {
    _es339GateRollback(opts);
    return { ok: false, reason: 'cash', view: view,
      msg: '现金不够，这轮' + a.name + '先放一放，店里先把日常巡检和自查做扎实。' };
  }
  _es339GateCommit(opts);
  var st = _es339Ensure();
  var round = { id: 'es339-' + (++st.seq), kind: kind, storeId: view.store.id,
    storeName: String(view.store.name || '门店'), day: view.today,
    startDay: a.startDay, endDay: a.endDay, cost: a.cost, bonus: a.bonus,
    equipHealth: view.equipHealth, riskScore: view.riskScore, endedLogged: false };
  st.rounds.unshift(round);
  while (st.rounds.length > EQUIPSAFE339_PARAMS.roundCap) {
    var endedIx = -1;
    for (var ri = st.rounds.length - 1; ri >= 0; ri--) {
      if (st.rounds[ri].endDay <= view.today) { endedIx = ri; break; }
    }
    if (endedIx < 0) break;
    st.rounds.splice(endedIx, 1);
  }
  if (!st.cooldowns[String(view.store.id)]) {
    st.cooldowns[String(view.store.id)] = { overhaul: 0, selfcheck: 0 };
  }
  st.cooldowns[String(view.store.id)][kind] =
    a.endDay + EQUIPSAFE339_PARAMS[kind].cooldownDays;
  if (kind === 'overhaul') st.stats.overhauls += 1; else st.stats.selfchecks += 1;
  st.stats.spent += a.cost;
  var text = kind === 'overhaul'
    ? view.store.name + '设备健康约 ' + view.equipHealth + '、最旧的是' +
      (view.worstEquip ? view.worstEquip.name + '（约 ' + view.worstEquip.health + '）' : '后厨设备') +
      '，老板安排了设备大检修：师傅逐件查、换易损件，花了 ' + _es339Money(a.cost) +
      '。' + _es339Date(a.startDay) + '起后厨转得顺了，设备健康约抬到 ' +
      view.equipHealthAfter + '，来客约多 ' + a.bonusPct +
      '%（与打包台、帮厨、补货、回访合起来至多多 2%），管到' +
      _es339Date(a.endDay - 1) + '。'
    : view.store.name + '食安风险约 ' + view.riskScore + '、最要紧的是' +
      (view.worstRisk ? view.worstRisk.name : '食安') +
      '，老板安排了食安自查整改：店长带人逐项自查、临期先处置、温度留样补记录、健康证排续办，花了 ' +
      _es339Money(a.cost) + '。' + _es339Date(a.startDay) +
      '起后厨规矩紧起来，食安风险约降到 ' + view.riskAfterEst +
      '，来客约多 ' + a.bonusPct +
      '%（与打包台、帮厨、补货、回访合起来至多多 2%），管到' +
      _es339Date(a.endDay - 1) + '。';
  _es339Log(st, view.today, text, kind === 'overhaul' ? '运营管理中心' : '质量安全中心');
  _es339Msg = '✔ ' + text;
  return { ok: true, round: round, cost: a.cost, bonus: a.bonus, msg: _es339Msg };
}
function equipSafe339Overhaul(storeId, opts) { return equipSafe339Arrange(storeId, 'overhaul', opts); }
function equipSafe339SelfCheck(storeId, opts) { return equipSafe339Arrange(storeId, 'selfcheck', opts); }
/* 日界：把办完的轮次补记一笔。没办过不建状态、不落键；重
 * 复调、跳天调都只记一次。 */
function equipSafe339Tick(day) {
  var st = _es339Peek();
  if (!st) return { ended: 0 };
  var today = (day == null) ? _es339Day()
    : Math.min(_es339Day(), Math.round(_es339Num(day, 0, 100000, _es339Day())));
  var ended = 0;
  st.rounds.forEach(function (r) {
    if (!r.endedLogged && r.endDay <= today) {
      r.endedLogged = true;
      ended++;
      _es339Log(st, r.endDay, r.storeName + '的' + _es339KindName(r.kind) + '到' +
        _es339Date(r.endDay - 1) + '就办完了，' +
        (r.kind === 'overhaul' ? '后厨设备回到平常的巡检保养。' : '后厨回到平常的日常自查。'),
        r.kind === 'overhaul' ? '运营管理中心' : '质量安全中心');
    }
  });
  if (today > st.lastTickDay) st.lastTickDay = today;
  return { ended: ended };
}

/* ---------- 总部总览卡：各店设备与食安 + 两个亲手动作 ---------- */
function _es339HealthPill(v) {
  if (v.equipHealth == null) return 'pill mid';
  if (v.equipHealth >= 85) return 'pill gold';
  if (v.equipHealth >= 70) return 'pill';
  if (v.equipHealth >= 60) return 'pill mid';
  return 'pill warn';
}
function _es339RiskPill(v) {
  if (v.riskScore == null) return 'pill mid';
  if (v.riskScore >= 55) return 'pill warn';
  if (v.riskScore >= 30) return 'pill mid';
  return 'pill';
}
function equipSafe339CardHTML() {
  equipSafe339Tick();
  var stores = _es339Stores().filter(_es339Open);
  var h = '<div class="es339">';
  h += '<div class="es339-note">看看每家店的设备与食安：冷藏、灶台、排烟、收银等设备' +
    '健康多少、最旧哪件，食安四项——临期食材、冷藏温度、食品留样、人员健康证——各挂' +
    '什么事，哪项账暂缺就明说暂缺。设备够旧的店可以安排设备大检修管六天，食安风险够' +
    '高的店可以安排食安自查整改管五天，来客约多一截（至多多 0.6%，与打包台、帮厨、' +
    '补货、回访合起来至多多 2%）。</div>';
  if (_es339Msg) h += '<div class="es339-msg" role="status" aria-live="polite">' + _es339Esc(_es339Msg) + '</div>';
  if (!stores.length) {
    h += '<div class="es339-note">眼下没有营业中的门店，设备停着、后厨没开火，等门店开起来再看。</div></div>';
    return h;
  }
  var views = stores.map(function (s) { return equipSafe339View(s); });
  var worst = equipSafe339Worst()[0];
  h += '<div class="es339-note">' + _es339Esc(worst.dateText) + ' · 眼下最要紧的是' +
    _es339Esc(worst.store.name) + '：设备健康' +
    (worst.equipHealth == null ? '暂缺' : '约 ' + worst.equipHealth +
      (worst.worstEquip ? '、最旧的是' + _es339Esc(worst.worstEquip.name) +
        '（约 ' + worst.worstEquip.health + '）' : '')) +
    '，食安风险' + (worst.riskScore == null ? '暂缺' : '约 ' + worst.riskScore +
      '（' + _es339Esc(worst.riskLevelName) + '）') + '。</div>';
  views.forEach(function (v) {
    h += '<div class="es339-row">' +
      '<div class="es339-line"><span>' + _es339Esc(v.store.name) +
      (v.kindKnown ? '（' + _es339Esc(v.kindName) + '）' : '（业态暂缺，按寻常后厨看）') +
      '</span><span><span class="' + _es339HealthPill(v) + '">设备' +
      _es339Esc(v.equipLabel) + '</span> <b>' +
      (v.equipHealth == null ? '设备健康暂缺' : '设备健康约 ' + v.equipHealth) +
      '</b> <span class="' + _es339RiskPill(v) + '">食安' +
      _es339Esc(v.riskLevelName) + '</span> <b>' +
      (v.riskScore == null ? '食安风险暂缺' : '食安风险约 ' + v.riskScore) +
      '</b></span></div>' +
      '<div class="es339-line"><span>' + v.equipments.map(function (e) {
        return _es339Esc(e.name) + ' ' + (e.health == null ? '暂缺' : e.health);
      }).join(' · ') + '</span></div>';
    v.risks.forEach(function (r) {
      h += '<div class="es339-line"><span>' + _es339Esc(r.name) + '（' +
        _es339Esc(r.levelName) + '）</span><span>' + _es339Esc(r.text) + '</span></div>';
    });
    EQUIPSAFE339_KINDS.forEach(function (k) {
      var a = v.actions[k.key];
      if (a.can) {
        h += '<div class="es339-line"><span>' + _es339Esc(_es339Date(a.startDay)) + '起' +
          (k.key === 'overhaul'
            ? '设备健康约抬到 ' + v.equipHealthAfter
            : '食安风险约降到 ' + v.riskAfterEst) +
          '，来客约多</span><b>' + a.bonusPct + '%</b></div>' +
          '<button class="actBtn es339-go" style="min-height:44px" onclick="equipSafe339Act(\'' +
          _es339Esc(String(v.store.id)).replace(/'/g, '') + '\',\'' + k.key + '\')">安排' +
          _es339Esc(k.name) + ' · ' + _es339Money(a.cost) + '</button>';
      } else {
        h += '<div class="es339-note">' + _es339Esc(k.name) + '：' + _es339Esc(a.why) + '</div>';
      }
    });
    h += '</div>';
  });
  var st = _es339Peek();
  if (st && st.log.length) {
    h += '<div class="es339-log">';
    st.log.slice(0, 4).forEach(function (e) {
      h += '<div class="es339-note">' + _es339Esc(e.text) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function equipSafe339Refresh() {
  try {
    var box = (typeof document !== 'undefined') ? document.getElementById('equipSafe339Box') : null;
    if (box) box.innerHTML = equipSafe339CardHTML();
  } catch (e) {}
}
function equipSafe339Act(storeId, kind) {
  var r = equipSafe339Arrange(storeId, kind, {});
  if (r && r.needFounderConfirm) {
    var yes = false;
    try { yes = typeof confirm === 'function' && !!confirm(r.msg + '\n确认要办吗？'); } catch (e) {}
    if (yes) r = equipSafe339Arrange(storeId, kind, { founderConfirmed: true });
  }
  if (!r.ok) _es339Msg = r.msg;
  equipSafe339Refresh();
  return r;
}
function equipSafe339Mount(el) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>设备与食安</h4><div id="equipSafe339Box">' + equipSafe339CardHTML() + '</div>';
  el.appendChild(card);
  return true;
}
