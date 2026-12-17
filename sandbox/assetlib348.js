/* ================= 装修图册（sandbox/assetlib348.js）v3.48 =================
 * 老板定的三层样子第一步：店面规格（40/60/80/120㎡四种起步
 * 店面）→ 图册里的门头、家具设备、墙面地面 → 每家店照图册
 * 挑出来的一份自家摆法。开一百家店也只是照图册组合，不用
 * 一家存一整套屋子；改一家只改这一家，别家照旧。
 * 本文件只读现账、只派生描述，一分钱不动、不落任何键：
 *   ① 图册四类条目全部只读引用现账，不复制一份新账：家具
 *      设备读 storeops/decor3d.js 的 DECOR3D_CATALOG（现
 *      34 件）、门头读 DECOR3D_SIGN_STYLES（4 种）、墙面地
 *      面读 DECOR3D_WALL_STYLES / DECOR3D_FLOOR_STYLES
 *      （各 4 种），店面规格的店面格数与分档读面积四档
 *      DECOR3D_TIERS / decor3dPlanOf。造价、座位、舒适分
 *      都是现账原数，本文件不另定价、不另算来客；
 *   ② 每家店的一份摆法由它自己的装修数据派生：亲手摆过
 *      的读 store.decor3d（家具位置朝向、墙面地面、门头、
 *      已付造价），没摆过的照开局摆法 decor3dDefaultLayout
 *      看，明说还没亲手摆过。派生出来的是抄件，改抄件不
 *      动店里真摆法，改一家不影响别家；座位/造价/动线读
 *      decor3dMetrics 现算，与店里同一本账；
 *   ③ 地图上每家店只摆招牌和店面轮廓，点进哪家才把哪家
 *      店堂摆齐，出来就收起、换一家先收起上一家——本文件
 *      只给出这份安排（哪家摆轮廓、哪家摆齐、收起哪家、
 *      要备多少件），不真摆一百家店堂；
 *   ④ 六大系统一小步（居民）：图册卡下带一小块周边街坊，
 *      只读 pop-life-ops.js 的 popLife344Of 现成读数（哪
 *      一截街坊最旺、今天什么日子、构成与手头松紧），不
 *      带招客增量、不进任何系数，防双计；那本账没拼进来
 *      或这家店没在营业就明说暂缺，不编街坊。
 * 口径说明（给集成组）：40/60/80/120㎡是起步店面规格，
 * 现有面积四档是小店 40–119㎡、标准店 120–199㎡、大店
 * 200–319㎡、旗舰店 320㎡起，两者不冲突——规格说的是
 * 「照多大的店面起步挑」，分档说的是「这家店实际多大、
 * 店堂摆多宽」。比 120㎡大的店照 120㎡规格起步挑、店堂
 * 仍按它自己的分档摆宽，不把大店缩成小店。
 * 文案只写游戏世界里的事，界面上叫「装修图册」。
 * 集成（集成组）：
 *   - 拼入顺序：排在 storeops/decor3d.js 之后即可（只读
 *     它的图册与平面；pop-life-ops.js 在不在都不报错，
 *     不在街坊小块明说暂缺）；拼版清单加本文件一块，并
 *     同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 挂载建议：门店装修页或地图侧栏挂整张卡
 *       if (typeof assetlib348Mount === 'function') assetlib348Mount(B, selectedStoreId);
 *     只读卡、无按钮，selectedStoreId 给当前选中的店，
 *     不给就看第一家营业的店；进店摆齐的安排读
 *     assetlib348LoadPlan({ focusStoreId: id, fromStoreId: prevId })，
 *     照 plan.interior.prepare 备那一家、plan.release 收
 *     起上一家，地图轮廓读 plan.map；
 *   - 无存档键、无读档接线：全部现账现派生，旧档照常开。
 * 函数名查重：assetlib348 / ASSETLIB348 / _al348 前缀在
 * sandbox 内无重名（2026-12-16 grep 核过）。 */
var ASSETLIB348_PARAMS = {
  /* 四种起步店面规格（㎡），老板定的 40/60/80/120 */
  shellAreas: [40, 60, 80, 120],
  shellNames: ['档口小店', '街边小店', '社区小店', '标准店面'],
  shellDescs: [
    '四十平的档口店面，后厨靠后墙，堂食摆得精巧，适合茶饮小吃起步',
    '六十平的街边店面，收银等位挨着店门，街坊路过顺手进店',
    '八十平的社区店面，卡座桌椅分区摆开，周边街坊坐得住',
    '一百二十平的标准店面，后厨堂食各成一区，临街橱窗摆得开',
  ],
  instanceCap: 300,    /* 一次派生至多这么多家店，其余明说没摆全 */
  cardStoreCap: 8,     /* 卡上门店至多摆这么多家，其余报总数 */
};

/* ---------- 小工具 ---------- */
function _al348Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _al348Num(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _al348Money(n) {
  var v = _al348Num(n);
  return v === null ? '还没核清' : '¥' + Math.round(v).toLocaleString('zh-CN');
}
function _al348BadId(id) {
  return id === undefined || id === null || id === '' ||
    id === '__proto__' || id === 'constructor' || id === 'prototype';
}
/* 图册现账在不在：家具/门头/墙面地面/面积四档缺一类就明说，
 * 不拿空图册冒充齐全。 */
function _al348Source() {
  var missing = [];
  var src = { catalog: null, cats: null, signs: null, walls: null, floors: null, tiers: null };
  try { if (typeof DECOR3D_CATALOG !== 'undefined' && Array.isArray(DECOR3D_CATALOG)) src.catalog = DECOR3D_CATALOG; } catch (e) {}
  try { if (typeof DECOR3D_CATS !== 'undefined' && Array.isArray(DECOR3D_CATS)) src.cats = DECOR3D_CATS; } catch (e) {}
  try { if (typeof DECOR3D_SIGN_STYLES !== 'undefined' && Array.isArray(DECOR3D_SIGN_STYLES)) src.signs = DECOR3D_SIGN_STYLES; } catch (e) {}
  try { if (typeof DECOR3D_WALL_STYLES !== 'undefined' && Array.isArray(DECOR3D_WALL_STYLES)) src.walls = DECOR3D_WALL_STYLES; } catch (e) {}
  try { if (typeof DECOR3D_FLOOR_STYLES !== 'undefined' && Array.isArray(DECOR3D_FLOOR_STYLES)) src.floors = DECOR3D_FLOOR_STYLES; } catch (e) {}
  try { if (typeof DECOR3D_TIERS !== 'undefined' && Array.isArray(DECOR3D_TIERS)) src.tiers = DECOR3D_TIERS; } catch (e) {}
  if (!src.catalog) missing.push('家具设备的图册还没备齐，先不摆这一类。');
  if (!src.signs) missing.push('门头招牌的图册还没备齐，先不摆这一类。');
  if (!src.walls || !src.floors) missing.push('墙面地面的图册还没备齐，先不摆这一类。');
  if (!src.tiers) missing.push('店面大小还没量清，起步店面先不摆。');
  src.missing = missing;
  src.ready = missing.length === 0;
  return src;
}
function _al348Plan(store) {
  try {
    if (typeof decor3dPlanOf === 'function') return decor3dPlanOf(store);
  } catch (e) {}
  return null;
}
function _al348Stores() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores &&
        Array.isArray(GAME.state.stores.list)) return GAME.state.stores.list;
  } catch (e) {}
  return null;
}
function _al348ResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object' && !Array.isArray(storeOrId)) {
    /* 传进来的是店对象：表里有这家就读表里真店那份 */
    var list = _al348Stores();
    if (list && !_al348BadId(storeOrId.id)) {
      for (var i = 0; i < list.length; i++) {
        if (list[i] && String(list[i].id) === String(storeOrId.id)) return list[i];
      }
      return null; /* 表已建好，表外假店不认 */
    }
    return storeOrId; /* 门店表还没建起来时认对象本身（独立测算） */
  }
  if (_al348BadId(storeOrId)) return null;
  var stores = _al348Stores();
  if (!stores) return null;
  for (var j = 0; j < stores.length; j++) {
    if (stores[j] && String(stores[j].id) === String(storeOrId)) return stores[j];
  }
  return null;
}

/* ---------- 图册：四类条目只读引用现账，返回抄件 ---------- */
function _al348ShellEntry(area, idx, src) {
  var plan = _al348Plan({ area: area });
  var tier = null;
  if (src.tiers) {
    for (var i = 0; i < src.tiers.length; i++) {
      if (plan && src.tiers[i].id === plan.tier) tier = src.tiers[i];
    }
  }
  return {
    key: 'building:shell' + area, kind: 'building', refId: 'shell' + area,
    name: area + '㎡' + ASSETLIB348_PARAMS.shellNames[idx],
    areaSqm: area,
    tierId: plan ? plan.tier : null,
    tierName: plan ? plan.tierName : null,
    cols: plan ? plan.cols : null, rows: plan ? plan.rows : null,
    seatsRep: tier ? tier.seatsRep : null,
    desc: ASSETLIB348_PARAMS.shellDescs[idx],
  };
}
function assetlib348Registry() {
  var src = _al348Source();
  var catName = Object.create(null);
  (src.cats || []).forEach(function (c) { if (c && c.id) catName[c.id] = String(c.name || c.id); });
  var building = src.tiers
    ? ASSETLIB348_PARAMS.shellAreas.map(function (a, i) { return _al348ShellEntry(a, i, src); })
    : [];
  var sign = (src.signs || []).map(function (s) {
    return {
      key: 'sign:' + s.id, kind: 'sign', refId: s.id,
      name: String(s.name || s.id), price: _al348Num(s.price),
      isDefault: s.id === 'brandGlow', desc: String(s.desc || ''),
    };
  });
  var furniture = (src.catalog || []).map(function (c) {
    return {
      key: 'furniture:' + c.id, kind: 'furniture', refId: c.id,
      name: String(c.name || c.id), cat: c.cat || null,
      catName: catName[c.cat] || String(c.cat || ''),
      price: _al348Num(c.price), seats: _al348Num(c.seats),
      w: _al348Num(c.w), d: _al348Num(c.d),
      zone: c.zone || null, desc: String(c.desc || ''),
    };
  });
  var material = [];
  (src.walls || []).forEach(function (s) {
    material.push({
      key: 'material:wall:' + s.id, kind: 'material', refId: s.id,
      surface: 'wall', surfaceName: '墙面',
      name: String(s.name || s.id), price: _al348Num(s.price),
      isDefault: s.id === 'warmPlaster', desc: String(s.desc || ''),
    });
  });
  (src.floors || []).forEach(function (s) {
    material.push({
      key: 'material:floor:' + s.id, kind: 'material', refId: s.id,
      surface: 'floor', surfaceName: '地面',
      name: String(s.name || s.id), price: _al348Num(s.price),
      isDefault: s.id === 'oakFloor', desc: String(s.desc || ''),
    });
  });
  var categories = [
    { id: 'building', name: '店面规格', entries: building },
    { id: 'sign', name: '门头招牌', entries: sign },
    { id: 'furniture', name: '家具设备', entries: furniture },
    { id: 'material', name: '墙面地面', entries: material },
  ];
  categories.forEach(function (c) { c.count = c.entries.length; });
  return {
    ready: src.ready, missing: src.missing.slice(),
    categories: categories,
    counts: {
      building: building.length, sign: sign.length,
      furniture: furniture.length, material: material.length,
      total: building.length + sign.length + furniture.length + material.length,
    },
    text: src.ready
      ? '图册里有' + building.length + '种店面规格、' + sign.length +
        '种门头、' + furniture.length + '件家具设备、' + material.length +
        '种墙面地面，各家店照着挑、照着摆。'
      : '图册还没备齐，缺的在下面明说，先不拿空图册糊弄。',
  };
}
var _al348EntryCache = null;
/* 按图册编号取一条（抄件）；认不出的编号回 null。编号表
 * 备一份在手边，图册样数变了就重备，不必每次翻完整本。 */
function assetlib348Entry(key) {
  if (typeof key !== 'string' || !key || key.length > 80) return null;
  if (key === '__proto__' || key === 'constructor' || key === 'prototype') return null;
  var reg = assetlib348Registry();
  var stamp = reg.counts.total + '|' + reg.missing.join('|');
  if (!_al348EntryCache || _al348EntryCache.stamp !== stamp) {
    var index = Object.create(null);
    reg.categories.forEach(function (c) {
      c.entries.forEach(function (e) { index[e.key] = e; });
    });
    _al348EntryCache = { stamp: stamp, index: index };
  }
  if (!Object.prototype.hasOwnProperty.call(_al348EntryCache.index, key)) return null;
  var hit = _al348EntryCache.index[key];
  var copy = {};
  Object.keys(hit).forEach(function (k) { copy[k] = hit[k]; });
  return copy;
}
/* 这家店照哪种店面规格起步挑：按面积就近靠档（50/70/100
 * 为界），比 120㎡大照 120㎡规格起步、店堂仍按自家分档摆
 * 宽；面积读不出或小得不合常理（不足 40㎡）回 null 明说。 */
function assetlib348TemplateForArea(area) {
  var a = _al348Num(area);
  if (a === null || a < ASSETLIB348_PARAMS.shellAreas[0]) return null;
  var idx = a < 50 ? 0 : a < 70 ? 1 : a < 100 ? 2 : 3;
  var entry = assetlib348Entry('building:shell' + ASSETLIB348_PARAMS.shellAreas[idx]);
  if (!entry) return null;
  entry.fitText = a > 120
    ? '这家店有' + Math.round(a) + '㎡，照120㎡规格起步挑，店堂按它自己的大小摆宽。'
    : '这家店有' + Math.round(a) + '㎡，照' + entry.areaSqm + '㎡规格挑摆法正合适。';
  return entry;
}

/* ---------- 每家店的一份摆法：由自家装修数据派生 ---------- */
function _al348Hash(str) {
  var h = 2166136261;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return ('0000000' + h.toString(16)).slice(-8);
}
/* 一份摆法的对号：店面规格、门头、墙面地面与每件家具的
 * 位置朝向一样，对号就一样——两家店对号相同就是照同一套
 * 组合摆的，图册里只存一份组合的样子就够。 */
function _al348Signature(parts) {
  var items = (parts.items || []).map(function (it) {
    return [it.id, it.x, it.z, it.rot || 0].join('|');
  }).sort();
  return _al348Hash([
    parts.templateKey || '', parts.tierId || '', parts.signId || '',
    parts.wallId || '', parts.floorId || '', items.join(';'),
  ].join('#'));
}
function assetlib348InstanceOf(storeOrId) {
  var store = _al348ResolveStore(storeOrId);
  if (!store) return null;
  var src = _al348Source();
  var plan = _al348Plan(store);
  var applied = !!(store.decor3d && typeof store.decor3d === 'object' &&
    !Array.isArray(store.decor3d) && Array.isArray(store.decor3d.items));
  var rawItems = applied ? store.decor3d.items : null;
  if (!rawItems) {
    try {
      if (typeof decor3dDefaultLayout === 'function') rawItems = decor3dDefaultLayout(store);
    } catch (e) { rawItems = null; }
  }
  if (!Array.isArray(rawItems)) rawItems = [];
  var byId = Object.create(null), catName = Object.create(null);
  (src.catalog || []).forEach(function (c) { if (c && c.id) byId[c.id] = c; });
  (src.cats || []).forEach(function (c) { if (c && c.id) catName[c.id] = String(c.name || c.id); });
  var items = rawItems.slice(0, 1000).map(function (it) {
    var c = (it && typeof it === 'object') ? byId[it.id] : null;
    return {
      uid: (it && (typeof it.uid === 'string' || typeof it.uid === 'number')) ? it.uid : null,
      id: it && it.id !== undefined ? it.id : null,
      name: c ? String(c.name || c.id) : '认不出的家具',
      cat: c ? (c.cat || null) : null,
      catName: c ? (catName[c.cat] || String(c.cat || '')) : '',
      known: !!c,
      x: it ? _al348Num(it.x) : null, z: it ? _al348Num(it.z) : null,
      rot: (it && _al348Num(it.rot) !== null) ? it.rot : 0,
      w: c ? _al348Num(c.w) : null, d: c ? _al348Num(c.d) : null,
    };
  });
  var byCat = {};
  items.forEach(function (it) {
    if (it.known && it.cat) byCat[it.cat] = (byCat[it.cat] || 0) + 1;
  });
  var style = { wall: 'warmPlaster', floor: 'oakFloor' }, signId = 'brandGlow';
  try {
    if (typeof decor3dStyleOf === 'function') style = decor3dStyleOf(undefined, store);
  } catch (e) {}
  try {
    if (typeof decor3dSignOf === 'function') signId = decor3dSignOf(undefined, store);
  } catch (e) {}
  var signEntry = assetlib348Entry('sign:' + signId);
  var wallEntry = assetlib348Entry('material:wall:' + style.wall);
  var floorEntry = assetlib348Entry('material:floor:' + style.floor);
  var area = _al348Num(store.area);
  var template = assetlib348TemplateForArea(area);
  var metrics = null;
  try {
    if (typeof decor3dMetrics === 'function') {
      var m = decor3dMetrics(rawItems, store, style, signId);
      metrics = {
        seats: m.seats, cost: m.cost, furnitureCost: m.furnitureCost,
        styleCost: m.styleCost, signCost: m.signCost,
        flow: m.flow, comfort: m.comfort, dailyCap: m.dailyCap,
        budgetLimit: m.budgetLimit,
      };
    }
  } catch (e) { metrics = null; }
  var valid = null;
  try {
    if (typeof decor3dValidate === 'function') {
      var v = decor3dValidate(rawItems, store);
      valid = { ok: !!v.ok, reason: v.ok ? '' : String(v.reason || '') };
    }
  } catch (e) { valid = null; }
  var inst = {
    storeId: store.id !== undefined ? store.id : null,
    storeName: String(store.name || '没名字的店'),
    city: store.city ? String(store.city) : null,
    kind: store.kind ? String(store.kind) : null,
    status: store.status ? String(store.status) : null,
    areaSqm: area !== null && area > 0 ? Math.round(area) : null,
    areaKnown: !!(plan && plan.areaKnown),
    tierId: plan ? plan.tier : null,
    tierName: plan ? plan.tierName : null,
    cols: plan ? plan.cols : null, rows: plan ? plan.rows : null,
    template: template,
    templateKey: template ? template.key : null,
    sign: { id: signId, key: 'sign:' + signId,
      name: signEntry ? signEntry.name : signId,
      isDefault: signId === 'brandGlow' },
    material: {
      wall: { id: style.wall, key: 'material:wall:' + style.wall,
        name: wallEntry ? wallEntry.name : style.wall,
        isDefault: style.wall === 'warmPlaster' },
      floor: { id: style.floor, key: 'material:floor:' + style.floor,
        name: floorEntry ? floorEntry.name : style.floor,
        isDefault: style.floor === 'oakFloor' },
    },
    applied: applied,
    appliedCost: applied ? _al348Num(store.decor3d.appliedCost) : null,
    sourceText: applied
      ? '这家店亲手摆过，照它自己记下的摆法看。'
      : '这家店还没亲手摆过，先照开局摆法看，进店就能照图册改。',
    items: items, itemCount: items.length, byCat: byCat,
    metrics: metrics, valid: valid,
  };
  inst.signature = _al348Signature({
    templateKey: inst.templateKey, tierId: inst.tierId,
    signId: signId, wallId: style.wall, floorId: style.floor, items: items,
  });
  inst.text = inst.storeName + '是' + (inst.tierName || '店面大小还没量清') +
    (inst.areaSqm ? '（' + inst.areaSqm + '㎡）' : '') + '，店堂里摆了' +
    inst.itemCount + '件' +
    (metrics ? '、' + metrics.seats + '个座位' : '') +
    '，门头是' + inst.sign.name + '，墙面' + inst.material.wall.name +
    '、地面' + inst.material.floor.name + '。' + inst.sourceText;
  return inst;
}
/* 校验一份摆法抄件本身站不站得住：图册里有没有这几样、
 * 家具摆没摆出店堂、叠没叠在一起、编号重没重。只查抄件，
 * 不动店里真摆法；对号对不对单独报，不当毛病——照图册改
 * 过的摆法对号自然变，改完照店里重新抄一份就是。 */
function assetlib348ValidateInstance(inst) {
  var problems = [];
  if (!inst || typeof inst !== 'object' || Array.isArray(inst)) {
    return { ok: false, problems: ['这份摆法读不出来，请照店里重新抄一份摆法。'],
      signature: null, signatureMatches: false };
  }
  if (inst.templateKey != null && !assetlib348Entry(inst.templateKey)) {
    problems.push('店面规格在图册里找不到，请照图册重新挑一种。');
  }
  var signId = inst.sign && inst.sign.id;
  if (!signId || !assetlib348Entry('sign:' + signId)) {
    problems.push('门头招牌在图册里找不到，请照图册重新挑一种。');
  }
  var wallId = inst.material && inst.material.wall && inst.material.wall.id;
  var floorId = inst.material && inst.material.floor && inst.material.floor.id;
  if (!wallId || !assetlib348Entry('material:wall:' + wallId)) {
    problems.push('墙面在图册里找不到，请照图册重新挑一种。');
  }
  if (!floorId || !assetlib348Entry('material:floor:' + floorId)) {
    problems.push('地面在图册里找不到，请照图册重新挑一种。');
  }
  var items = Array.isArray(inst.items) ? inst.items : null;
  if (!items) {
    problems.push('店堂里摆了什么读不出来，请照店里重新抄一份摆法。');
    items = [];
  }
  var cols = _al348Num(inst.cols), rows = _al348Num(inst.rows);
  try {
    if (typeof decor3dValidate === 'function' && cols && rows) {
      var v = decor3dValidate(items.map(function (it) {
        return { uid: it && it.uid, id: it && it.id, x: it && it.x, z: it && it.z, rot: it && it.rot };
      }), { cols: cols, rows: rows });
      if (!v.ok) problems.push(String(v.reason || '这套摆法摆不进这家店面。'));
    } else if (items.length) {
      problems.push('这家店面多宽读不出来，先不查家具摆没摆出店堂。');
    }
  } catch (e) {
    problems.push('这套摆法查不下去，请照店里重新抄一份摆法。');
  }
  if (inst.itemCount !== undefined && inst.itemCount !== items.length) {
    problems.push('记下的件数和实际摆的对不上，请照店里重新抄一份摆法。');
  }
  var signature = _al348Signature({
    templateKey: inst.templateKey || null, tierId: inst.tierId || null,
    signId: signId || null, wallId: wallId || null, floorId: floorId || null,
    items: items,
  });
  return {
    ok: problems.length === 0, problems: problems,
    signature: signature,
    signatureMatches: typeof inst.signature === 'string' && inst.signature === signature,
  };
}
/* 全部门店各抄一份摆法，并数清有多少家照同一种样子摆的：
 * 一百家店照图册组合，组合的样数远少于店数，这就是不用
 * 一家存一整套屋子的凭据。只读不落键。 */
function assetlib348Instances() {
  var stores = _al348Stores();
  if (!stores) {
    return { known: false, stores: [], storeCount: 0, truncated: false,
      distinctCombos: 0, sharedCombos: [], templateUse: {},
      furnitureKindsUsed: 0,
      text: '门店的账还没对上，先不摆各家店的摆法。' };
  }
  var cap = ASSETLIB348_PARAMS.instanceCap;
  var list = [];
  for (var i = 0; i < stores.length && list.length < cap; i++) {
    var s = stores[i];
    if (!s || typeof s !== 'object' || _al348BadId(s.id)) continue;
    var inst = assetlib348InstanceOf(s);
    if (inst) list.push(inst);
  }
  var bySig = Object.create(null), templateUse = {}, kinds = Object.create(null);
  list.forEach(function (inst) {
    (bySig[inst.signature] = bySig[inst.signature] || []).push(inst.storeId);
    var tk = inst.templateKey || '还没定';
    templateUse[tk] = (templateUse[tk] || 0) + 1;
    inst.items.forEach(function (it) { if (it.known) kinds[it.id] = true; });
  });
  var shared = Object.keys(bySig)
    .filter(function (sig) { return bySig[sig].length > 1; })
    .map(function (sig) {
      return { signature: sig, storeIds: bySig[sig].slice(), count: bySig[sig].length };
    })
    .sort(function (a, b) { return b.count - a.count; });
  var distinct = Object.keys(bySig).length;
  return {
    known: true, stores: list, storeCount: list.length,
    truncated: stores.length > list.length && list.length >= cap,
    distinctCombos: distinct, sharedCombos: shared,
    templateUse: templateUse,
    furnitureKindsUsed: Object.keys(kinds).length,
    text: list.length
      ? '共' + list.length + '家店，店堂一共' + distinct +
        '种样子' + (shared.length
          ? '，其中' + shared.length + '种有好几家店照着摆'
          : '') + '；改一家只改这一家，别家照旧。'
      : '还没有门店，先在地图上开一家店，再回这里看各家的摆法。',
  };
}

/* ---------- 地图轮廓与进店摆齐的安排（只给安排，不真摆） ---------- */
function _al348Coord(store) {
  var lat = _al348Num(store && store.lat), lng = _al348Num(store && store.lng);
  if (lat === null || lng === null) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat: lat, lng: lng };
}
function assetlib348LoadPlan(opts, instancesOpt) {
  var o = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var all = (instancesOpt && Array.isArray(instancesOpt.stores)) ? instancesOpt : assetlib348Instances();
  var focusId = o.focusStoreId !== undefined ? o.focusStoreId : o.insideStoreId;
  var fromId = o.fromStoreId;
  var problems = [];
  var map = all.stores.map(function (inst) {
    var store = _al348ResolveStore(inst.storeId);
    var coord = _al348Coord(store);
    return {
      storeId: inst.storeId, storeName: inst.storeName,
      level: 'map', show: '只摆招牌和店面轮廓',
      templateKey: inst.templateKey, tierId: inst.tierId,
      signId: inst.sign.id, signName: inst.sign.name,
      lat: coord ? coord.lat : null, lng: coord ? coord.lng : null,
      located: !!coord,
    };
  });
  var interior = null, focus = null;
  if (focusId !== undefined && focusId !== null) {
    for (var i = 0; i < all.stores.length; i++) {
      if (String(all.stores[i].storeId) === String(focusId)) focus = all.stores[i];
    }
    if (!focus) {
      problems.push('地图上没找到要进的这家店，先回地图上看看。');
    } else {
      interior = {
        storeId: focus.storeId, storeName: focus.storeName,
        level: 'interior', show: '把这家店堂摆齐',
        signature: focus.signature, itemCount: focus.itemCount,
        prepare: [
          '摆齐店堂里的' + focus.itemCount + '件桌椅设备',
          '墙面照' + focus.material.wall.name + '、地面照' + focus.material.floor.name,
          '门头照' + focus.sign.name + '挂上店名',
        ],
      };
    }
  }
  var release = [];
  if (fromId !== undefined && fromId !== null &&
      String(fromId) !== String(focusId)) {
    var from = null;
    for (var j = 0; j < all.stores.length; j++) {
      if (String(all.stores[j].storeId) === String(fromId)) from = all.stores[j];
    }
    if (from) {
      release.push({
        storeId: from.storeId, storeName: from.storeName,
        show: '收起这家店堂，地图上只留招牌和轮廓',
        itemCount: from.itemCount,
      });
    }
  }
  var totalItems = all.stores.reduce(function (n, inst) { return n + inst.itemCount; }, 0);
  return {
    known: all.known, problems: problems,
    map: map, interior: interior, release: release,
    budget: {
      mapCount: map.length,
      interiorCount: interior ? 1 : 0,
      itemsPrepared: interior ? interior.itemCount : 0,
      itemsAcrossStores: totalItems,
    },
    text: !all.known
      ? '门店的账还没对上，地图上先不摆自家门店。'
      : '在地图上先看各家的招牌' +
        (interior
          ? '，点进「' + interior.storeName + '」再看店堂里摆的' +
            interior.itemCount + '件桌椅设备'
          : '，点进哪家再看哪家的店堂') + '。',
  };
}

/* ---------- 六大系统一小步（居民）：周边街坊小块，只读 ---------- */
function assetlib348NeighborCard(storeOrId) {
  var store = _al348ResolveStore(storeOrId);
  if (!store) {
    return { known: false, storeId: null,
      text: '没找到这家店，周边街坊的样子还看不清。' };
  }
  var life = null;
  try {
    if (typeof popLife344Of === 'function') life = popLife344Of(store);
  } catch (e) { life = null; }
  if (!life) {
    return { known: false, storeId: store.id,
      storeName: String(store.name || '没名字的店'),
      text: '这家店周边街坊的样子还看不清，先照图册把店堂摆好。' };
  }
  var mix = life.mix || {};
  return {
    known: true, storeId: store.id, storeName: life.storeName,
    dayName: life.dayName || null,
    topSegmentName: life.topSegmentName || null,
    paydayName: life.payday ? life.payday.name : null,
    mix: {
      officePct: _al348Num(mix.officePct), familyPct: _al348Num(mix.familyPct),
      youthPct: _al348Num(mix.youthPct), studentPct: _al348Num(mix.studentPct),
      walkPct: _al348Num(mix.walkPct),
      incomeName: mix.incomeName || null, priceName: mix.priceName || null,
    },
    sourceText: life.sourceText || '',
    text: '周边街坊里' + (life.topSegmentName || '各样的人') + '最旺，今天是' +
      (life.dayName || '寻常日子') + '，街坊' + (mix.incomeName || '收入中等') +
      '、' + (mix.priceName || '价格适中就好') +
      '；挑桌椅和门头时照着这拨人摆，坐得住、认得出。',
  };
}

/* ---------- 一屏总览与卡片（只看不落键） ---------- */
function assetlib348View(selectedId) {
  var reg = assetlib348Registry();
  var all = assetlib348Instances();
  var sel = null;
  all.stores.forEach(function (inst) {
    if (selectedId != null && String(inst.storeId) === String(selectedId)) sel = inst;
  });
  if (!sel) {
    for (var i = 0; i < all.stores.length; i++) {
      if (all.stores[i].status === '营业中') { sel = all.stores[i]; break; }
    }
  }
  if (!sel) sel = all.stores[0] || null;
  return {
    registry: reg, instances: all, selected: sel,
    loadPlan: assetlib348LoadPlan(sel ? { focusStoreId: sel.storeId } : {}, all),
    neighbor: sel ? assetlib348NeighborCard(sel.storeId)
      : { known: false, storeId: null, text: '还没有门店，先开一家店再看周边街坊。' },
  };
}
function assetlib348CardHTML(selectedId) {
  var v = assetlib348View(selectedId);
  var reg = v.registry;
  var html = '<div class="assetlib348-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '各家店照这本图册挑样子，改一家不影响别家。</div>';
  reg.missing.forEach(function (t) {
    html += '<div style="opacity:.75;font-size:12px;margin:4px 0">' + _al348Esc(t) + '</div>';
  });
  html += '<div style="margin:6px 0">' + _al348Esc(reg.text) + '</div>';
  var shells = reg.categories[0].entries;
  if (shells.length) {
    html += '<div style="opacity:.85;font-size:12px">' +
      shells.map(function (e) {
        return _al348Esc(e.name) + '（' + _al348Esc(e.tierName || '大小还没量清') + '）';
      }).join(' · ') + '</div>';
  }
  html += '<div style="margin:6px 0">' + _al348Esc(v.instances.text) + '</div>';
  var cap = ASSETLIB348_PARAMS.cardStoreCap;
  v.instances.stores.slice(0, cap).forEach(function (inst) {
    html += '<div style="padding:4px 0;border-top:1px solid rgba(128,128,128,.25)">' +
      '<div>' + _al348Esc(inst.storeName) +
      (inst.storeId === (v.selected && v.selected.storeId) ? ' ▲' : '') + '</div>' +
      '<div style="opacity:.75;font-size:12px">' +
      _al348Esc(inst.tierName || '店面大小还没量清') +
      (inst.areaSqm ? ' ' + inst.areaSqm + '㎡' : '') +
      ' · 摆了' + inst.itemCount + '件' +
      (inst.metrics ? ' · ' + inst.metrics.seats + '个座位 · 装修造价' +
        _al348Money(inst.metrics.cost) : '') +
      ' · 门头' + _al348Esc(inst.sign.name) +
      ' · 墙面' + _al348Esc(inst.material.wall.name) +
      '、地面' + _al348Esc(inst.material.floor.name) +
      (inst.applied ? ' · 亲手摆过' : ' · 还没亲手摆过') +
      '</div></div>';
  });
  if (v.instances.stores.length > cap) {
    html += '<div style="opacity:.75;font-size:12px">其余' +
      (v.instances.stores.length - cap) + '家照样从图册里挑，在地图上点进哪家看哪家。</div>';
  }
  html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
    _al348Esc(v.loadPlan.text) + '</div>';
  html += '<div style="margin-top:8px"><div style="font-weight:600">周边街坊</div>' +
    '<div style="opacity:.85;font-size:12px">' + _al348Esc(v.neighbor.text) + '</div></div>';
  html += '</div>';
  return html;
}
function assetlib348Mount(el, selectedId) {
  if (!el || typeof document === 'undefined') return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>装修图册</h4><div id="assetlib348Box">' +
    assetlib348CardHTML(selectedId) + '</div>';
  el.appendChild(card);
  return true;
}
