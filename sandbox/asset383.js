/* ================= 物件总册（sandbox/asset383.js）v3.83 =================
 * 建模/美术组：统一物件标准第一步。先把规矩定下来、把册
 * 子开出来，再逐版往里登记、逐件照规矩做样子，不一口气
 * 乱堆。城里摆的每样东西分九册登记：人物、食材、设备、
 * 家具、车辆、建筑、环境、道具、特效；每样东西在总册里
 * 只有一个编号，各家店、各条街照编号取用，同一件东西多
 * 处摆、换个颜色换身衣裳还是同一件，不重复做、不重复存。
 * 本文件只读现账、只派生描述，一分钱不动、不落任何键：
 *   ① 登记数照现账数，不编：设备与家具读装修图册的家具
 *      设备清单（后厨与收银吧台归设备册，其余归家具
 *      册），建筑读四种起步店面规格，环境读墙面地面，
 *      道具先登记门头招牌，食材读仓里已建档的味数；图
 *      册或仓账没拼进来就明说暂缺，不拿零冒充；
 *   ② 人物、车辆、特效三册还没开册登记，登记数就是零，
 *      卡上明说——人不等于没有，店里街上照常有人走动，
 *      只是还没逐个编进总册；车与蒸汽灯光同理，逐版登
 *      记进来；
 *   ③ 精度分三档摆在明处：近看细致（走进店里凑近看也
 *      经得起看）、中景清楚（站在街对面认得出是什么、
 *      哪家的）、远看简洁（整条街整座城一起看时只留轮
 *      廓和招牌）。每册先定主要用哪一档，登记数照档汇
 *      总；远处的东西不占近处的工夫，凑近了再摆细。
 *   ④ 编号规矩在本文件定死并可校验：每样东西一个编号，
 *      写明哪一册、哪一类、叫什么、第几号，编号定了不
 *      改名、不重用，改样子换颜色都还是原编号。
 * 纯看样子的一册：不带经营数值、不改任何账、只看不落
 * 键，选哪一册细看只记在眼前这一屏，关掉就忘。文案只
 * 写游戏世界里的事，界面上叫「物件总册」；做样子的细
 * 规矩（文件样子、远近三档的工夫上限、用料、整屏摆多
 * 少不卡、怎么复用）写在设计文档
 * design-history/v383/ASSET-STANDARD.md 与本文件
 * ASSET383_STANDARD 常量里，不摆到玩家眼前。
 * 集成（集成组）：
 *   - 拼入顺序：排在 storeops/decor3d.js 与 assetlib348.js
 *     之后即可（只读它们的图册；不在也不报错，缺的那
 *     几册明说暂缺）；拼版清单加本文件一块，并同步 twin
 *     仓库 sandbox/ 镜像再拼版；
 *   - 挂载建议：总部总览或装修页挂整张卡
 *       if (typeof asset383Mount === 'function') asset383Mount(B);
 *     点哪一册就在卡里展开细看，无其他按钮；
 *   - 无存档键、无读档接线：全部现账现派生，旧档照常开。
 * 函数名查重：asset383 / ASSET383 / _a383 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过）。 */
var ASSET383_PARAMS = {
  /* 卡上每册至多点名这么多件，其余报总数 */
  cardNameCap: 6,
  /* 食材味数至多数这么多行仓账 */
  foodRowCap: 500,
};

/* ---------- 九册登记表（册名、册码、主要精度档） ---------- */
/* tier: near 近看细致 / mid 中景清楚 / far 远看简洁。
 * desc 只写游戏世界里的事；source 写明登记数从哪本现账
 * 数（给集成组与测试看，不上界面）。 */
var ASSET383_LIBRARIES = [
  { key: 'character', code: 'chr', name: '人物册', tier: 'near',
    desc: '街坊、员工、客人，还有总部里办公的人，走路坐下吃饭干活说话搬东西开车，样子各有各的。',
    source: '还没开册登记' },
  { key: 'food', code: 'fod', name: '食材册', tier: 'near',
    desc: '仓里建了档的每味食材，摆上货架、端上桌时认得出是哪一味、什么规格。',
    source: '仓里已建档味数' },
  { key: 'equipment', code: 'eqp', name: '设备册', tier: 'near',
    desc: '后厨的灶台冷柜烤箱、收银吧台展示柜，各家店照图册取同一件，摆法各家自己的。',
    source: '装修图册后厨与收银吧台' },
  { key: 'furniture', code: 'fur', name: '家具册', tier: 'near',
    desc: '桌椅卡座、绿植隔断、吊灯橱窗外摆，店堂里坐的靠的看的都在这一册。',
    source: '装修图册其余家具' },
  { key: 'vehicle', code: 'veh', name: '车辆册', tier: 'mid',
    desc: '街上跑的车、送货的车、公交和两轮，站在街边认得出是哪家的、往哪去。',
    source: '还没开册登记' },
  { key: 'building', code: 'bld', name: '建筑册', tier: 'mid',
    desc: '店面规格先登记四种，往后住宅写字楼商场市政楼逐栋编进来，重要的楼能走进去。',
    source: '四种起步店面规格' },
  { key: 'environment', code: 'env', name: '环境册', tier: 'near',
    desc: '墙面地面先登记，往后树木河岸街灯路面、雨后的积水冬天的积雪都归这一册。',
    source: '墙面与地面样子' },
  { key: 'prop', code: 'prp', name: '道具册', tier: 'near',
    desc: '门头招牌先登记，往后餐具包装菜单牌、货架托盘这些手边小件逐件编进来。',
    source: '门头招牌样子' },
  { key: 'vfx', code: 'vfx', name: '特效册', tier: 'near',
    desc: '出锅的蒸汽、夜里的灯光、雨天的水花，看着热闹，不挡人看店。',
    source: '还没开册登记' },
];

/* ---------- 精度三档 ---------- */
var ASSET383_TIERS = [
  { id: 'near', name: '近看细致',
    desc: '走进店里、凑到跟前看也经得起看，边角纹理都摆齐。' },
  { id: 'mid', name: '中景清楚',
    desc: '站在街对面看，认得出是什么、哪一家的，细处收一收。' },
  { id: 'far', name: '远看简洁',
    desc: '整条街整座城一起看时只留轮廓和招牌，不抢眼、不拖慢。' },
];

/* ---------- 统一标准（给建模与集成看，不上界面） ----------
 * 与 design-history/v383/ASSET-STANDARD.md 同一份口径，
 * 改一处须同步另一处。数值是制作与性能预算，不是经营
 * 数值，永不进任何账。 */
var ASSET383_STANDARD = {
  /* 统一编号：xw-<册码>-<类>-<名>-<序号>，全小写字母数字
   * 与连字符；类与名以字母开头，旧编号里的驼峰写法转小
   * 写（如 brandGlow → brandglow）；序号三位 001–999，
   * 同册同类同名下顺延；编号一经登记不改名、不重用，
   * 换材质换颜色换衣裳仍是原编号，样子大改才新编一号
   * 并在登记表里注明接替谁。 */
  idRule: {
    prefix: 'xw',
    pattern: '^xw-(chr|fod|eqp|fur|veh|bld|env|prp|vfx)-[a-z][a-z0-9]*-[a-z][a-z0-9]*-[0-9]{3}$',
    example: 'xw-fur-seat-booth4-001',
    immutable: true,
  },
  /* 文件样子：glTF 2.0 二进制 GLB，一件一个文件、贴图
   * 内嵌不外链；单位米、Y 轴向上、正面朝 +Z；原点落
   * 在占地中心地面（人物在脚底中心、车辆在车身中心地
   * 面、建筑在地块中心地面）；坐标与地图经纬度之间只
   * 走统一转换，不在模型里写死位置。 */
  glb: {
    format: 'glTF 2.0 binary (.glb)', unit: 'meter', up: 'Y', front: '+Z',
    origin: '占地中心地面', texturesEmbedded: true, externalRefs: false,
    textureMaxPx: { near: 2048, mid: 1024, far: 512 },
    textureFormat: 'KTX2 优先，WebP 兜底',
    compression: 'Draco 或 meshopt 二选一，全库统一一种',
    animationNames: ['idle', 'walk', 'sit', 'eat', 'work', 'talk', 'carry', 'drive'],
  },
  /* 远近三档（LOD）：每件登记时定主档，并备齐不高于主
   * 档的远档样子；切换距离按档定，远档优先同件多处摆
   * 一份（实例化），整街整城远景合并轮廓（HLOD）。 */
  lod: {
    near: { maxTriangles: 30000, switchWithinM: 25 },
    mid: { maxTriangles: 8000, switchWithinM: 120 },
    far: { maxTriangles: 800, switchWithinM: Infinity },
  },
  /* 用料（材质）：PBR 金属粗糙度一套走天下；每件至多
   * 3 种用料，贴图成套（颜色/法线/粗糙金属遮蔽打包）；
   * 颜色贴图按 sRGB、其余按线性；品牌色只用行无疆墨
   * 绿、奶油、黄铜金三色点缀，不整片同色复制。 */
  material: {
    model: 'PBR metallic-roughness', maxPerAsset: 3,
    maps: ['baseColor(sRGB)', 'normal(linear)', 'ORM(linear)'],
    brandColors: ['墨绿', '奶油', '黄铜金'],
  },
  /* 整屏预算（PC 网页）：一屏同时摆的样子与贴图有上限，
   * 超了先降远档、再减远处件数，不许卡住经营操作。 */
  budget: {
    maxDrawCallsPerScreen: 600,
    maxTrianglesPerScreen: 1500000,
    maxTextureMemoryMB: 512,
    targetFps: 60,
  },
  /* 复用：同件多处摆只存一份样子（同冰箱多店、同货车
   * 多供应商）；变体只换用料、换衣裳、换招牌字，不另
   * 做一件；人物共用一套骨骼动作，换装换脸不换骨架；
   * 登记表记清每件被哪些地方取用，改一件先看牵连。 */
  reuse: {
    singleSource: true,
    variants: ['换用料', '换衣裳', '换招牌字'],
    sharedSkeleton: true,
  },
};

/* ---------- 小工具 ---------- */
function _a383Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _a383LibByKey(key) {
  for (var i = 0; i < ASSET383_LIBRARIES.length; i++) {
    if (ASSET383_LIBRARIES[i].key === key) return ASSET383_LIBRARIES[i];
  }
  return null;
}
function _a383TierById(id) {
  for (var i = 0; i < ASSET383_TIERS.length; i++) {
    if (ASSET383_TIERS[i].id === id) return ASSET383_TIERS[i];
  }
  return null;
}
/* 只读守卫取现账：图册与仓账没拼进来就回 null 明说暂缺，
 * 不报错、不编数（与 assetlib348 同一读法）。 */
function _a383Catalog() {
  try { if (typeof DECOR3D_CATALOG !== 'undefined' && Array.isArray(DECOR3D_CATALOG)) return DECOR3D_CATALOG; } catch (e) {}
  return null;
}
function _a383Tiers() {
  try { if (typeof DECOR3D_TIERS !== 'undefined' && Array.isArray(DECOR3D_TIERS)) return DECOR3D_TIERS; } catch (e) {}
  return null;
}
function _a383Walls() {
  try { if (typeof DECOR3D_WALL_STYLES !== 'undefined' && Array.isArray(DECOR3D_WALL_STYLES)) return DECOR3D_WALL_STYLES; } catch (e) {}
  return null;
}
function _a383Floors() {
  try { if (typeof DECOR3D_FLOOR_STYLES !== 'undefined' && Array.isArray(DECOR3D_FLOOR_STYLES)) return DECOR3D_FLOOR_STYLES; } catch (e) {}
  return null;
}
function _a383Signs() {
  try { if (typeof DECOR3D_SIGN_STYLES !== 'undefined' && Array.isArray(DECOR3D_SIGN_STYLES)) return DECOR3D_SIGN_STYLES; } catch (e) {}
  return null;
}

/* ---------- 编号：编一个、认一个 ---------- */
function _a383SegOk(seg) {
  return typeof seg === 'string' && /^[a-z][a-z0-9]*$/.test(seg) && seg.length <= 24;
}
function asset383IdOf(libKey, cat, name, seq) {
  var lib = _a383LibByKey(libKey);
  if (!lib || !_a383SegOk(cat) || !_a383SegOk(name)) return null;
  if (typeof seq !== 'number' || !isFinite(seq) || Math.floor(seq) !== seq ||
      seq < 1 || seq > 999) return null;
  return 'xw-' + lib.code + '-' + cat + '-' + name + '-' +
    ('00' + seq).slice(-3);
}
function asset383IdParse(id) {
  if (typeof id !== 'string' || id.length > 64) return null;
  var m = id.match(/^xw-(chr|fod|eqp|fur|veh|bld|env|prp|vfx)-([a-z][a-z0-9]*)-([a-z][a-z0-9]*)-([0-9]{3})$/);
  if (!m) return null;
  var lib = null;
  ASSET383_LIBRARIES.forEach(function (l) { if (l.code === m[1]) lib = l; });
  if (!lib || m[4] === '000') return null;
  return { id: id, libKey: lib.key, libName: lib.name, code: m[1],
    cat: m[2], name: m[3], seq: parseInt(m[4], 10) };
}

/* ---------- 登记数：照现账数，缺账明说暂缺 ---------- */
/* 设备/家具：装修图册清单按类分册，点名至多几件。 */
function _a383CatalogSplit() {
  var catalog = _a383Catalog();
  if (!catalog) return null;
  var eqp = [], fur = [];
  catalog.forEach(function (c) {
    if (!c || typeof c !== 'object' || !c.id) return;
    var entry = { refId: String(c.id), name: String(c.name || c.id) };
    if (c.cat === 'kitchen' || c.cat === 'counter') eqp.push(entry);
    else fur.push(entry);
  });
  return { equipment: eqp, furniture: fur };
}
/* 建筑/环境/道具：先读装修图册登记（assetlib348），它不
 * 在就退回图册原表数样数，两处都没有回 null 明说暂缺。 */
function _a383348Counts() {
  try {
    if (typeof assetlib348Registry !== 'function') return null;
    var reg = assetlib348Registry();
    if (reg && reg.counts) return reg.counts;
  } catch (e) {}
  return null;
}
function _a383StyleNames(arr) {
  if (!arr) return null;
  return arr.filter(function (s) { return s && s.id; })
    .map(function (s) { return { refId: String(s.id), name: String(s.name || s.id) }; });
}
/* 食材：仓里已建档的味数（同名只算一味），仓账不在回
 * null；仓账在但一味没建档就是零，明说是零。 */
function _a383FoodNames() {
  var items = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state &&
        GAME.state.inventory && Array.isArray(GAME.state.inventory.items)) {
      items = GAME.state.inventory.items;
    }
  } catch (e) { items = null; }
  if (!items) return null;
  var seen = Object.create(null), out = [];
  items.slice(0, ASSET383_PARAMS.foodRowCap).forEach(function (row) {
    var name = null;
    if (Array.isArray(row)) name = row[0];
    else if (row && typeof row === 'object') name = row.name;
    if (typeof name !== 'string' || !name.trim()) return;
    name = name.trim();
    if (seen[name]) return;
    seen[name] = true;
    out.push({ refId: name, name: name });
  });
  return out;
}
function asset383Libraries() {
  var split = _a383CatalogSplit();
  var counts348 = _a383348Counts();
  var walls = _a383StyleNames(_a383Walls());
  var floors = _a383StyleNames(_a383Floors());
  var signs = _a383StyleNames(_a383Signs());
  var tiers = _a383Tiers();
  var food = _a383FoodNames();

  /* 每册的登记条目：数组=已登记（可为空册），null=现账
   * 没拼进来暂缺。建筑册只有样数没有逐件名时，条目用
   * 规格名占位点名，样数以登记表为准。 */
  var entries = {
    character: [],
    food: food,
    equipment: split ? split.equipment : null,
    furniture: split ? split.furniture : null,
    vehicle: [],
    building: null,
    environment: (walls && floors) ? walls.concat(floors) : null,
    prop: signs,
    vfx: [],
  };
  if (counts348 && typeof counts348.building === 'number') {
    entries.building = [];
    for (var i = 0; i < counts348.building; i++) {
      entries.building.push({ refId: 'shell' + i, name: '起步店面规格' });
    }
  } else if (tiers) {
    entries.building = tiers.filter(function (t) { return t && t.id; })
      .map(function (t) { return { refId: String(t.id), name: String(t.name || t.id) }; });
  }
  if (entries.environment === null && counts348 &&
      typeof counts348.material === 'number') {
    entries.environment = [];
    for (var j = 0; j < counts348.material; j++) {
      entries.environment.push({ refId: 'material' + j, name: '墙面地面样子' });
    }
  }
  if (entries.prop === null && counts348 &&
      typeof counts348.sign === 'number') {
    entries.prop = [];
    for (var k = 0; k < counts348.sign; k++) {
      entries.prop.push({ refId: 'sign' + k, name: '门头招牌样子' });
    }
  }

  return ASSET383_LIBRARIES.map(function (lib) {
    var list = entries[lib.key];
    var tier = _a383TierById(lib.tier);
    var status = list === null ? 'missing'
      : (list.length ? 'registered' : 'empty');
    return {
      key: lib.key, code: lib.code, name: lib.name, desc: lib.desc,
      source: lib.source, tier: lib.tier,
      tierName: tier ? tier.name : lib.tier,
      status: status,
      count: list === null ? null : list.length,
      entries: list === null ? [] : list.slice(),
      countText: status === 'missing' ? '这一册的账还没对上，先不报数。'
        : status === 'empty' ? '还没开册登记，逐版编进来。'
        : '已登记' + list.length + '件。',
    };
  });
}

/* ---------- 一屏总览（只看不落键） ---------- */
var _a383SelLib = null; /* 眼前选的哪一册，只记这一屏 */
function asset383View(selKey) {
  var libs = asset383Libraries();
  var sel = null;
  var want = selKey !== undefined ? selKey : _a383SelLib;
  libs.forEach(function (l) { if (l.key === want) sel = l; });
  if (!sel) {
    for (var i = 0; i < libs.length; i++) {
      if (libs[i].status === 'registered') { sel = libs[i]; break; }
    }
  }
  if (!sel) sel = libs[0];
  var total = 0, missing = [], empty = [];
  libs.forEach(function (l) {
    if (l.count === null) missing.push(l.name);
    else total += l.count;
    if (l.status === 'empty') empty.push(l.name);
  });
  var tiers = ASSET383_TIERS.map(function (t) {
    var inTier = libs.filter(function (l) { return l.tier === t.id; });
    var count = 0, known = true;
    inTier.forEach(function (l) {
      if (l.count === null) known = false;
      else count += l.count;
    });
    return { id: t.id, name: t.name, desc: t.desc, count: count,
      known: known, libNames: inTier.map(function (l) { return l.name; }) };
  });
  return {
    libraries: libs, selected: sel, tiers: tiers,
    total: total, missing: missing, empty: empty,
    text: '总册九册，眼下登记了' + total + '件' +
      (empty.length ? '；' + empty.join('、') + '还没开册' : '') +
      (missing.length ? '；' + missing.join('、') + '的账还没对上，先不报数' : '') +
      '。同一件东西各家照编号取用，改一家不影响别家。',
  };
}
function asset383CardHTML(selKey) {
  var v = asset383View(selKey);
  var html = '<div class="asset383-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '店里、街上、总部里摆的每样东西，都在总册里有一页，各家照着取用。</div>';
  html += '<div style="margin:6px 0">' + _a383Esc(v.text) + '</div>';
  html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">';
  v.libraries.forEach(function (l) {
    var on = v.selected && l.key === v.selected.key;
    html += '<button type="button" data-a383-lib="' + _a383Esc(l.key) + '"' +
      ' style="min-height:44px;padding:6px 12px;border-radius:10px;cursor:pointer;' +
      'border:1px solid rgba(128,128,128,.45);background:' +
      (on ? 'rgba(201,162,75,.28)' : 'transparent') + ';color:inherit">' +
      _a383Esc(l.name) + ' ' +
      (l.count === null ? '暂缺' : l.count + '件') + '</button>';
  });
  html += '</div>';
  var sel = v.selected;
  if (sel) {
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">' + _a383Esc(sel.name) +
      ' · ' + _a383Esc(sel.tierName) + '</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a383Esc(sel.desc) + '</div>';
    html += '<div style="opacity:.85;font-size:12px">' +
      _a383Esc(sel.countText) + '</div>';
    if (sel.entries.length) {
      var cap = ASSET383_PARAMS.cardNameCap;
      html += '<div style="opacity:.75;font-size:12px;margin-top:4px">' +
        sel.entries.slice(0, cap).map(function (e) {
          return _a383Esc(e.name);
        }).join(' · ') +
        (sel.entries.length > cap
          ? ' · 其余' + (sel.entries.length - cap) + '件照样在册' : '') +
        '</div>';
    }
    html += '</div>';
  }
  html += '<div style="margin-top:8px"><div style="font-weight:600">看多细，分三档</div>';
  v.tiers.forEach(function (t) {
    html += '<div style="opacity:.85;font-size:12px;padding:2px 0">' +
      _a383Esc(t.name) + '：' + _a383Esc(t.desc) +
      '这一档登记了' + t.count + '件' +
      (t.known ? '' : '（还有册子的账没对上，不止这个数）') +
      (t.libNames.length ? '，' + _a383Esc(t.libNames.join('、')) + '主要照这一档做' : '') +
      '。</div>';
  });
  html += '</div></div>';
  return html;
}
function asset383Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-a383-lib]').forEach(function (b) {
    if (b._a383Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._a383Bound = true;
    b.addEventListener('click', function () {
      _a383SelLib = String(b.getAttribute('data-a383-lib') || '');
      if (typeof rerender === 'function') rerender();
      else if (root) {
        root.innerHTML = asset383CardHTML();
        asset383Bind(root);
      }
    });
  });
}
function asset383Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>物件总册</h4><div id="asset383CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#asset383CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = asset383CardHTML();
    asset383Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 物件总册结束 v3.83 ================= */
