/* ================= 物件总册第五步（sandbox/asset388.js）v3.88 =================
 * 建模/系统组：九册到 v3.87 已逐册逐件登记齐，这一步
 * 不再新开册，做两件事：一是把九册摆到一处做复用核对，
 * 二是食材赛道专属抽样登记第二批。规矩照旧：每样东西
 * 一个编号（xw-<册码>-<类>-<名>-<序号>），编号定了不
 * 改名、不重用；精度照旧分近看细致、中景清楚、远看简
 * 洁三档；同一件东西多处摆、换个颜色换身衣裳、多条赛
 * 道共用，还是同一件、同一编号，不重复做、不重复存。
 * 纯看样子的一册不带经营数值：各册原有的造价、舒适
 * 分、仓里量、配方用量一律不带进这张卡、不进任何账，
 * 核对时只认名字、编号、精度档和眼下账上点不点得到。
 * 本文件只读现账、只派生描述，一分钱不动、不落任何键：
 *   ① 复用核对：人物、车辆、特效三册，设备、家具、建
 *      筑三册，食材、环境、道具三册，逐册把已登记的件
 *      收齐到一处核对——编号样子对不对、册码对不对册、
 *      有没有重号、同名的是不是重复登记了两件、每件主
 *      要精度档写明没有、哪些件眼下账上不止一处在取用
 *      同一编号。哪一册的登记还没对上就明说暂缺，不拿
 *      零冒充核对过；同名多件只摆出来待核对，不擅自合
 *      并、不擅自改号。各件眼下多少不相加成经营结论，
 *      总览只报登记了多少件样子、几册核对齐了；
 *   ② 食材抽样第二批：照十二个赛道各自的食材方向，每
 *      条赛道再抽几味典型食材登记进食材册，与第一批不
 *      重名。同一味多条赛道共用（豆腐、番茄、白砂糖这
 *      些）只登记一件、一个统一编号，册上写清哪几条赛
 *      道共用，不按赛道重复建、不简单相加。现账里已经
 *      登记过这一味的（仓里建了档或菜单真用到），就是
 *      同一件、沿用原编号，不再新编一个号重复登记；
 *   ③ 抽样只是抽样：主库一千五百到三千种、单店八十到
 *      一百二十种都是规划参考，明说不是现账已经建好的
 *      数，两批抽样加起来也不冒充整库建好，门店照自家
 *      菜单按需调用。门店按菜单调用几味、仓里登记几
 *      味、菜单用到仓里还没登记几味，缺口只读摆出来
 *      看，不在这册里补账、不改仓里量。
 * 只看不落键，选哪一页细看只记在眼前这一屏，关掉就
 * 忘，所以没有存档键、也不用读档接线。文案只写游戏
 * 世界里的事，界面上叫「九册复用核对与十二赛道食材抽
 * 样第二批」，日子一律写年月日。
 * 集成（集成组）：
 *   - 拼入顺序：排在 asset387.js 之后即可（前面几册的
 *     登记在场时收齐核对，不在也不报错，缺的那几册明
 *     说暂缺）；仓账与菜单配方守卫读取。拼版清单加本
 *     文件一块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 挂载建议：总部总览仿 asset387 加独立容器
 *       var _asset388Box = document.createElement('div');
 *       _asset388Box.id = 'asset388Box'; B.appendChild(_asset388Box);
 *       try { if (typeof asset388Mount === 'function') asset388Mount(_asset388Box); } catch (e) {}
 *     点哪一页就在卡里展开细看，无其他按钮；
 *   - 无存档键、无读档接线：全部现账现派生，旧档照常开。
 * 函数名查重：asset388 / ASSET388 / _a388 前缀在 sandbox
 * 内无重名（2026-12-18 grep 核过）。 */
var ASSET388_PARAMS = {
  /* 卡上每件至多点名这么多家店/道菜，其余报总数 */
  cardNameCap: 4,
  /* 数现账、收各册登记至多翻这么多行，坏档天价不放大 */
  rowCap: 2000,
  /* 缺口、同名、复用点名至多摆这么多件，其余报总数 */
  listNameCap: 12,
  /* 一册展开至多摆这么多件，其余报总数照编号在册 */
  entryShowCap: 60,
};

/* ---------- 九册册面（顺序照总册） ---------- */
var ASSET388_BOOKS = [
  { key: 'character', code: 'chr', name: '人物册', tierName: '近看细致',
    desc: '店里干活的人、总部办公的人、店门口的街坊、跑单的骑手和进店的客人。',
    reuse: '同一副样子多处摆只登记一件：换围裙颜色、换外套还是同一编号。' },
  { key: 'food', code: 'fod', name: '食材册', tierName: '近看细致',
    desc: '仓里建了档的、菜单真用到的，还有十二个赛道两批抽样登记的典型食材。',
    reuse: '同一味食材多条赛道共用、多家店调用只登记一件：换包装、换供货家还是同一编号。' },
  { key: 'equipment', code: 'eqp', name: '设备册', tierName: '近看细致',
    desc: '后厨的灶台冷柜烤箱、收银吧台展示柜，各家店照编号取同一件。',
    reuse: '同一台设备多家店摆只登记一件：换个颜色、换店牌字还是同一编号。' },
  { key: 'furniture', code: 'fur', name: '家具册', tierName: '近看细致',
    desc: '桌椅卡座、绿植隔断、吊灯橱窗外摆，店堂里坐的靠的看的。',
    reuse: '同一件家具多家店摆只登记一件：换布面颜色、换木色还是同一编号。' },
  { key: 'vehicle', code: 'veh', name: '车辆册', tierName: '中景清楚',
    desc: '送货的冷藏车、骑手两轮、老板座驾，还有街上跑的小汽车和公交。',
    reuse: '同一辆车多处跑只登记一件：换车身字、换颜色还是同一编号。' },
  { key: 'building', code: 'bld', name: '建筑册', tierName: '中景清楚',
    desc: '四种起步店面规格逐件登记，站在街对面认得出是哪一档、哪一家的。',
    reuse: '同一档店面多家店开只登记一件：换招牌字、换门头颜色还是同一编号。' },
  { key: 'environment', code: 'env', name: '环境册', tierName: '近看细致',
    desc: '店里的墙面地面，街面的行道树、河岸绿化、街灯和路面铺装。',
    reuse: '同一种墙面地面多家店用只登记一件：换个深浅、换店牌字还是同一编号。' },
  { key: 'prop', code: 'prp', name: '道具册', tierName: '近看细致',
    desc: '门头招牌，还有餐具、打包包装、菜单牌、货架、托盘这些手边小件。',
    reuse: '同一种招牌多家店挂只登记一件：换店名字、换个颜色还是同一编号。' },
  { key: 'vfx', code: 'vfx', name: '特效册', tierName: '近看细致',
    desc: '出锅的蒸汽、夜里的灯光、雨天的水花，看着热闹，不挡人看店。',
    reuse: '同一团蒸汽、同一档光多处摆只登记一件：浓一点淡一点还是同一编号。' },
];
var _a388TierNames = ['近看细致', '中景清楚', '远看简洁'];

/* ---------- 十二赛道与抽样第二批 ----------
 * 赛道方向照食材档案规格：第二批每条赛道再补几味典
 * 型食材，与第一批不重名。tracks 写这味哪几条赛道共
 * 用，共用的只登记一件。cat 是通用六类（肉类蛋白/蔬
 * 菜菌菇/面食主食/调味辅料/咖啡饮品/包装消耗）的编
 * 号类名，catName 是人话名。 */
var ASSET388_TRACKS = [
  { key: 'hotpot', name: '火锅' }, { key: 'bbq', name: '烧烤' },
  { key: 'chinese', name: '中餐' }, { key: 'western', name: '西餐' },
  { key: 'japanese', name: '日料' }, { key: 'korean', name: '韩餐' },
  { key: 'coffee', name: '咖啡' }, { key: 'dessert', name: '甜品' },
  { key: 'bakery', name: '烘焙' }, { key: 'burger', name: '汉堡炸鸡' },
  { key: 'tea', name: '茶饮' }, { key: 'fastfood', name: '中式快餐' },
];
var _a388CatNames = {
  protein: '肉类蛋白', veg: '蔬菜菌菇', staple: '面食主食',
  seasoning: '调味辅料', drink: '咖啡饮品', packing: '包装消耗',
  misc: '其他食材',
};
var ASSET388_SAMPLE = [
  /* 火锅：豆制品、涮品下水、粉类 */
  { slug: 'tofu', name: '豆腐', cat: 'protein',
    tracks: ['hotpot', 'chinese', 'fastfood'] },
  { slug: 'duckintestine', name: '鸭肠', cat: 'protein', tracks: ['hotpot'] },
  { slug: 'widenoodle', name: '宽粉', cat: 'staple',
    tracks: ['hotpot', 'fastfood'] },
  /* 烧烤：翅类、烤蔬菜、蒜蓉 */
  { slug: 'chickenwing', name: '鸡翅', cat: 'protein',
    tracks: ['bbq', 'burger'] },
  { slug: 'chives', name: '韭菜', cat: 'veg', tracks: ['bbq'] },
  { slug: 'garlicsauce', name: '蒜蓉酱', cat: 'seasoning', tracks: ['bbq'] },
  /* 中餐：时令果菜、排骨、姜 */
  { slug: 'tomato', name: '番茄', cat: 'veg',
    tracks: ['chinese', 'western', 'fastfood'] },
  { slug: 'porkribs', name: '排骨', cat: 'protein',
    tracks: ['chinese', 'fastfood'] },
  { slug: 'ginger', name: '生姜', cat: 'seasoning',
    tracks: ['chinese', 'fastfood'] },
  /* 西餐：芝士、洋葱、黑胡椒 */
  { slug: 'cheese', name: '芝士', cat: 'protein',
    tracks: ['western', 'burger', 'bakery'] },
  { slug: 'onion', name: '洋葱', cat: 'veg', tracks: ['western', 'burger'] },
  { slug: 'blackpepper', name: '黑胡椒', cat: 'seasoning',
    tracks: ['western', 'bbq'] },
  /* 日料：金枪鱼、乌冬、芥末 */
  { slug: 'tuna', name: '金枪鱼', cat: 'protein', tracks: ['japanese'] },
  { slug: 'udon', name: '乌冬面', cat: 'staple', tracks: ['japanese'] },
  { slug: 'wasabi', name: '芥末', cat: 'seasoning', tracks: ['japanese'] },
  /* 韩餐：烤肉片、大葱、芝麻油 */
  { slug: 'beefslice', name: '牛肉片', cat: 'protein',
    tracks: ['korean', 'hotpot'] },
  { slug: 'scallion', name: '大葱', cat: 'veg', tracks: ['korean', 'chinese'] },
  { slug: 'sesameoil', name: '芝麻油', cat: 'seasoning', tracks: ['korean'] },
  /* 咖啡：抹茶、焦糖、吸管 */
  { slug: 'matchapowder', name: '抹茶粉', cat: 'drink',
    tracks: ['coffee', 'tea', 'dessert'] },
  { slug: 'caramelsyrup', name: '焦糖糖浆', cat: 'drink',
    tracks: ['coffee', 'dessert'] },
  { slug: 'straw', name: '吸管', cat: 'packing', tracks: ['coffee', 'tea'] },
  /* 甜品：草莓、白砂糖、椰浆 */
  { slug: 'strawberry', name: '草莓', cat: 'veg',
    tracks: ['dessert', 'tea', 'bakery'] },
  { slug: 'sugar', name: '白砂糖', cat: 'seasoning',
    tracks: ['dessert', 'bakery', 'tea', 'coffee'] },
  { slug: 'coconutmilk', name: '椰浆', cat: 'drink',
    tracks: ['dessert', 'tea'] },
  /* 烘焙：低筋面粉、奶油奶酪、杏仁片 */
  { slug: 'cakeflour', name: '低筋面粉', cat: 'staple', tracks: ['bakery'] },
  { slug: 'creamcheese', name: '奶油奶酪', cat: 'protein',
    tracks: ['bakery', 'dessert'] },
  { slug: 'almondslices', name: '杏仁片', cat: 'veg',
    tracks: ['bakery', 'dessert'] },
  /* 汉堡炸鸡：培根、生菜、番茄酱 */
  { slug: 'bacon', name: '培根', cat: 'protein', tracks: ['burger', 'western'] },
  { slug: 'lettuce', name: '生菜', cat: 'veg', tracks: ['burger', 'bbq'] },
  { slug: 'ketchup', name: '番茄酱', cat: 'seasoning',
    tracks: ['burger', 'western'] },
  /* 茶饮：茉莉花茶、西柚、椰果 */
  { slug: 'jasminetea', name: '茉莉花茶', cat: 'drink', tracks: ['tea'] },
  { slug: 'grapefruit', name: '西柚', cat: 'veg', tracks: ['tea', 'dessert'] },
  { slug: 'coconutjelly', name: '椰果', cat: 'drink', tracks: ['tea'] },
  /* 中式快餐：土豆、卤蛋、粉丝 */
  { slug: 'potato', name: '土豆', cat: 'veg', tracks: ['fastfood', 'chinese'] },
  { slug: 'braisedegg', name: '卤蛋', cat: 'protein', tracks: ['fastfood'] },
  { slug: 'vermicelli', name: '粉丝', cat: 'staple',
    tracks: ['fastfood', 'chinese', 'hotpot'] },
];
/* 规划参考（不是行业标准、不是现账已有）：主库与单店
 * 规模照食材档案规格，卡上明说是规划。 */
var ASSET388_PLAN = {
  mainLow: 1500, mainHigh: 3000, storeLow: 80, storeHigh: 120,
};

/* ---------- 小工具 ---------- */
function _a388Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _a388Obj(v) {
  return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
}
function _a388Arr(v) { return Array.isArray(v) ? v : null; }
function _a388BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 只窥视原格：账不在、形状不对就回 null 明说暂缺，绝不调
 * 会清洗会补种子会落键的入口，不报错、不编数。 */
function _a388State() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state &&
        typeof GAME.state === 'object' && !Array.isArray(GAME.state)) {
      return GAME.state;
    }
  } catch (e) {}
  return null;
}
function _a388Day() {
  var st = _a388State();
  var d = st && st.time ? +st.time.day : NaN;
  return (isFinite(d) && d >= 1 && d <= 100000) ? Math.floor(d) : null;
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _a388Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _a388Seg(raw) {
  var s = String(raw == null ? '' : raw).toLowerCase()
    .replace(/[^a-z0-9]/g, '').slice(0, 24);
  if (!s || !/^[a-z]/.test(s)) return null;
  return s;
}
function _a388MakeId(code, cat, name, seen) {
  var c = _a388Seg(cat), n = _a388Seg(name);
  if (!c || !n) return null;
  var seq = 1, id = '';
  do {
    id = 'xw-' + code + '-' + c + '-' + n + '-' + ('00' + seq).slice(-3);
    seq++;
  } while (seen[id] && seq <= 999);
  if (seen[id]) return null;
  seen[id] = true;
  return id;
}
function _a388TrackName(key) {
  var hit = '';
  ASSET388_TRACKS.forEach(function (t) { if (t.key === key) hit = t.name; });
  return hit;
}
function _a388BookOf(key) {
  var hit = null;
  ASSET388_BOOKS.forEach(function (b) { if (b.key === key) hit = b; });
  return hit;
}
/* 品种别名归一：与上一册同一口径——面粉（高筋）就是
 * 高筋面粉，五花肉（冷鲜）就是五花肉。去重、缺口、
 * 同名核对都照归一后的名字对。 */
var _a388Alias = {
  '面粉（高筋）': '高筋面粉', '面粉（低筋）': '低筋面粉',
  '面粉（中筋）': '中筋面粉', '辣椒（干）': '干辣椒',
  '食用油（大豆）': '大豆油',
};
function _a388NormName(name) {
  var s = String(name == null ? '' : name).trim().replace(/\s+/g, '');
  if (!s) return '';
  if (_a388Alias[s]) return _a388Alias[s];
  var t = s.replace(/[（(][^）)]*[）)]$/, '')
    .replace(/\d+(\.\d+)?(kg|g|ml|l|斤|克|千克|升|毫升|个|枚|包|袋|箱|瓶|盒|件|套|只|条|块)装?$/i, '')
    .replace(/(整箱|整包|散装|袋装|盒装|瓶装)$/, '');
  return t || s;
}
function _a388CatOf(name) {
  var n = String(name || '');
  if (/纸杯|餐盒|包装|封口|竹签|吸管|杯盖/.test(n)) return 'packing';
  return 'misc';
}

/* ---------- 编号校验（照总册规矩，九册册码都认） ---------- */
function asset388IdCheck(id, bookKey) {
  if (typeof id !== 'string' || id.length > 64) return null;
  var m = id.match(/^xw-(chr|fod|eqp|fur|veh|bld|env|prp|vfx)-([a-z][a-z0-9]*)-([a-z][a-z0-9]*)-([0-9]{3})$/);
  if (!m || m[4] === '000') return null;
  var keyOf = { chr: 'character', fod: 'food', eqp: 'equipment',
    fur: 'furniture', veh: 'vehicle', bld: 'building',
    env: 'environment', prp: 'prop', vfx: 'vfx' };
  var key = keyOf[m[1]];
  if (bookKey !== undefined && key !== bookKey) return null;
  /* 总册的编号认法在场时再对一遍，对不上就不认 */
  try {
    if (typeof asset383IdParse === 'function') {
      var p = asset383IdParse(id);
      if (!p || p.libKey !== key) return null;
    }
  } catch (e) { return null; }
  return { id: id, bookKey: key, code: m[1],
    cat: m[2], name: m[3], seq: parseInt(m[4], 10) };
}
function asset388Validate(rows) {
  var list = rows;
  if (!Array.isArray(list)) {
    list = [];
    asset388Books().forEach(function (b) {
      b.entries.forEach(function (e) {
        if (e.id) list.push({ id: e.id, bookKey: b.key, name: e.name });
      });
    });
  }
  var seen = Object.create(null), bad = [], dup = [];
  list.forEach(function (row) {
    var id = row && typeof row === 'object' ? row.id : row;
    var bookKey = row && typeof row === 'object' ? row.bookKey : undefined;
    if (!asset388IdCheck(id, bookKey)) { bad.push(String(id)); return; }
    if (seen[id]) dup.push(id);
    seen[id] = true;
  });
  return { ok: !bad.length && !dup.length, total: list.length,
    bad: bad, dup: dup };
}

/* ---------- 现账窥视：仓账、菜单配方（只认味名） ---------- */
function _a388StockNames(st) {
  var items = st && _a388Obj(st.inventory) ? _a388Arr(st.inventory.items) : null;
  if (!items) return null;
  var seen = Object.create(null), out = [];
  items.slice(0, ASSET388_PARAMS.rowCap).forEach(function (row) {
    var name = null;
    if (Array.isArray(row)) name = row[0];
    else if (_a388Obj(row)) name = row.name;
    if (typeof name !== 'string' || !name.trim()) return;
    name = _a388NormName(name.trim().slice(0, 40));
    if (!name || _a388BadId(name) || seen[name]) return;
    seen[name] = true;
    out.push(name);
  });
  return out;
}
function _a388RecipeUse(st) {
  var dishes = st && _a388Obj(st.dishes) ? st.dishes : null;
  if (!dishes || !_a388Arr(dishes.menu) || !_a388Arr(dishes.library)) return null;
  var byId = Object.create(null);
  var truncated = dishes.library.length > ASSET388_PARAMS.rowCap ||
    dishes.menu.length > ASSET388_PARAMS.rowCap;
  dishes.library.slice(0, ASSET388_PARAMS.rowCap).forEach(function (d) {
    if (_a388Obj(d) && !_a388BadId(d.id)) byId[String(d.id)] = d;
  });
  var byInv = Object.create(null), dishCount = 0, unresolved = 0;
  dishes.menu.slice(0, ASSET388_PARAMS.rowCap).forEach(function (id) {
    var dish = byId[String(id)];
    if (!dish || !_a388Arr(dish.recipe)) { unresolved++; return; }
    dishCount++;
    if (dish.recipe.length > 200) truncated = true;
    dish.recipe.slice(0, 200).forEach(function (r) {
      if (!_a388Obj(r) || typeof r.inv !== 'string' || !r.inv.trim()) {
        unresolved++; return;
      }
      var qty = +r.qty;
      if (!isFinite(qty) || !(qty > 0)) { unresolved++; return; }
      var inv = _a388NormName(r.inv.trim().slice(0, 40));
      if (!inv || _a388BadId(inv)) { unresolved++; return; }
      var a = byInv[inv] || (byInv[inv] = { dishes: [] });
      var dName = String(dish.name || '在售菜').slice(0, 40);
      if (a.dishes.indexOf(dName) < 0) a.dishes.push(dName);
    });
  });
  return { byInv: byInv, dishCount: dishCount,
    unresolved: unresolved, truncated: truncated };
}
/* ---------- 收齐九册登记（只带样子的事，不带经营数值） ---------- */
function _a388CleanEntry(book, e) {
  if (!_a388Obj(e)) return null;
  var name = typeof e.name === 'string' && e.name.trim()
    ? e.name.trim().slice(0, 40) : '';
  if (!name || _a388BadId(name)) return null;
  var count = (typeof e.count === 'number' && isFinite(e.count) && e.count >= 0)
    ? Math.min(1000000, e.count) : null;
  return {
    id: typeof e.id === 'string' && e.id ? e.id.slice(0, 64) : null,
    bookKey: book.key, name: name,
    catName: typeof e.catName === 'string' && e.catName
      ? e.catName.slice(0, 20) : book.name.replace(/册$/, ''),
    tierName: typeof e.tierName === 'string' ? e.tierName.slice(0, 20) : '',
    unit: typeof e.unit === 'string' && e.unit ? e.unit.slice(0, 8) : '件',
    desc: typeof e.desc === 'string' ? e.desc.slice(0, 80) : '',
    reuse: typeof e.reuse === 'string' && e.reuse
      ? e.reuse.slice(0, 120) : book.reuse,
    count: count,
    countText: typeof e.countText === 'string' && e.countText
      ? e.countText.slice(0, 160) : '眼下多少暂缺，不编数。',
    examples: _a388Arr(e.examples)
      ? e.examples.filter(function (x) { return typeof x === 'string'; })
        .slice(0, ASSET388_PARAMS.cardNameCap)
        .map(function (x) { return x.slice(0, 40); })
      : [],
    tracks: _a388Arr(e.tracks)
      ? e.tracks.filter(function (x) { return typeof x === 'string'; })
        .slice(0, 12).map(function (x) { return x.slice(0, 20); })
      : [],
    sample: e.sample === true,
    batch: e.batch === 2 ? 2 : (e.sample === true ? 1 : 0),
    idOk: false, idText: '',
  };
}
function _a388Gather() {
  var got = Object.create(null); /* bookKey -> {entries, status} */
  var take = function (fn) {
    var rows = null;
    try { rows = fn(); } catch (e) { rows = null; }
    if (!Array.isArray(rows)) return;
    rows.slice(0, 32).forEach(function (row) {
      if (!_a388Obj(row) || !_a388BookOf(row.key) || got[row.key]) return;
      if (!Array.isArray(row.entries)) return;
      var book = _a388BookOf(row.key);
      got[row.key] = {
        status: typeof row.status === 'string' ? row.status : 'registered',
        entries: row.entries.slice(0, ASSET388_PARAMS.rowCap)
          .map(function (e) { return _a388CleanEntry(book, e); })
          .filter(Boolean),
      };
    });
  };
  try { if (typeof asset384Books === 'function') take(asset384Books); } catch (e) {}
  try { if (typeof asset386Books === 'function') take(asset386Books); } catch (e) {}
  try { if (typeof asset387Books === 'function') take(asset387Books); } catch (e) {}
  return got;
}
/* 第一批抽样几味：上一册的抽样页在场时照它数，不在明
 * 说暂缺，不凭记忆报数。 */
function _a388FirstBatchCount() {
  try {
    if (typeof asset387TrackSample === 'function') {
      var s = asset387TrackSample();
      if (s && typeof s.sampleCount === 'number' &&
          isFinite(s.sampleCount) && s.sampleCount >= 0) {
        return Math.floor(s.sampleCount);
      }
    }
  } catch (e) {}
  return null;
}

/* ---------- 第二批登记：与已登记的同名就是同一件 ---------- */
function _a388Collect() {
  var st = _a388State();
  var stockNames = _a388StockNames(st);
  var recipeUse = _a388RecipeUse(st);
  var stockSet = Object.create(null), calledSet = Object.create(null);
  (stockNames || []).forEach(function (n) { stockSet[n] = true; });
  if (recipeUse) {
    Object.keys(recipeUse.byInv).forEach(function (n) { calledSet[n] = true; });
  }
  var got = _a388Gather();
  var seenIds = Object.create(null);
  Object.keys(got).forEach(function (k) {
    got[k].entries.forEach(function (e) { if (e.id) seenIds[e.id] = true; });
  });
  var foodBook = _a388BookOf('food');
  var foodEntries = got.food ? got.food.entries.slice() : [];
  var foodByName = Object.create(null);
  foodEntries.forEach(function (e) {
    var nk = _a388NormName(e.name);
    if (!foodByName[nk]) foodByName[nk] = e;
    if (e.unit === '味') e.count = null;
  });
  var statusText = function (name) {
    var inStock = stockNames === null ? null : !!stockSet[name];
    var called = recipeUse === null ? null : !!calledSet[name];
    if (inStock === null && called === null) {
      return { inStock: null, called: null,
        text: '仓账和菜单还没对上，眼下登记与调用暂缺。' };
    }
    var parts = [];
    parts.push(inStock === null ? '仓里登记没有暂缺'
      : inStock ? '仓里已登记' : '仓里还没登记');
    parts.push(called === null ? '菜单调用没有暂缺'
      : called ? '菜单有菜在用' : '菜单还没用到');
    var gap = inStock === false && called === true
      ? '——这味是缺口，只摆出来看，不在这册里补账。' : '。';
    return { inStock: inStock, called: called, text: parts.join('，') + gap };
  };
  var batch2 = [], mergedCount = 0, overlapFirst = 0;
  ASSET388_SAMPLE.forEach(function (s) {
    var trackNames = s.tracks.map(_a388TrackName).filter(Boolean);
    var stt = statusText(s.name);
    var old = foodByName[_a388NormName(s.name)] || null;
    if (old) {
      /* 现账或第一批已经登记过这一味：同一件、沿用原编
       * 号，第二批只把赛道共用写清，不重复登记一件。 */
      mergedCount++;
      var wasFirst = !!(old.sample && old.batch === 1);
      if (wasFirst) overlapFirst++;
      trackNames.forEach(function (t) {
        if (old.tracks.indexOf(t) < 0) old.tracks.push(t);
      });
      /* 抽样编号照 slug 恒定，优先于现账照名字算的短号：
       * 合并后册上那件同步成第二批抽样，类名与说法照
       * 抽样那味，不留现账旧样子。第一批已登记的沿用
       * 第一批编号与批次。 */
      if (!wasFirst) {
        var canon = 'xw-' + foodBook.code + '-' + s.cat + '-' +
          s.slug + '-001';
        if (old.id !== canon && !seenIds[canon]) {
          if (old.id) delete seenIds[old.id];
          old.id = canon; seenIds[canon] = true;
        } else if (old.id !== canon) {
          var nid = _a388MakeId(foodBook.code, s.cat, s.slug, seenIds);
          if (nid) { if (old.id) delete seenIds[old.id]; old.id = nid; }
        }
        old.sample = true; old.batch = 2;
        old.catName = _a388CatNames[s.cat] || '其他食材';
        old.tierName = foodBook.tierName; old.unit = '味';
        old.count = null;
        old.desc = '十二赛道抽样第二批登记的典型食材，' +
          (trackNames.length > 1
            ? trackNames.join('、') + '赛道共用这一件。'
            : trackNames.join('、') + '赛道用的这一件。');
      }
      batch2.push({
        id: old.id, name: s.name, catName: _a388CatNames[s.cat] || '其他食材',
        tierName: foodBook.tierName, unit: '味', tracks: trackNames,
        merged: true, inStock: stt.inStock, called: stt.called,
        countText: '现账里已经登记过这一味，第二批' +
          (wasFirst ? '沿用原编号' : '照抽样编号') +
          (old.id ? ' ' + old.id : '（编号暂缺）') +
          '，不重复登记。' + stt.text,
        examples: recipeUse && recipeUse.byInv[s.name]
          ? recipeUse.byInv[s.name].dishes.slice(0, ASSET388_PARAMS.cardNameCap)
          : [],
      });
      return;
    }
    var id = _a388MakeId(foodBook.code, s.cat, s.slug, seenIds);
    var e = {
      id: id, bookKey: 'food', name: s.name,
      catName: _a388CatNames[s.cat] || '其他食材',
      tierName: foodBook.tierName, unit: '味',
      desc: '十二赛道抽样第二批登记的典型食材，' +
        (trackNames.length > 1
          ? trackNames.join('、') + '赛道共用这一件。'
          : trackNames.join('、') + '赛道用的这一件。'),
      reuse: foodBook.reuse,
      count: null,
      countText: stt.text,
      examples: recipeUse && recipeUse.byInv[s.name]
        ? recipeUse.byInv[s.name].dishes.slice(0, ASSET388_PARAMS.cardNameCap)
        : [],
      tracks: trackNames, sample: true, batch: 2, idOk: false, idText: '',
    };
    foodByName[_a388NormName(s.name)] = e;
    foodEntries.push(e);
    batch2.push({
      id: id, name: s.name, catName: e.catName,
      tierName: e.tierName, unit: '味', tracks: trackNames,
      merged: false, inStock: stt.inStock, called: stt.called,
      countText: stt.text, examples: e.examples,
    });
  });
  /* 九册成形：没对上的册登记数明说暂缺，不拿零冒充 */
  var books = ASSET388_BOOKS.map(function (book) {
    var entries, status;
    if (book.key === 'food') {
      entries = foodEntries;
      status = (got.food && got.food.status !== 'partial' &&
          stockNames !== null && recipeUse !== null)
        ? 'registered' : 'partial';
    } else if (got[book.key]) {
      entries = got[book.key].entries;
      status = got[book.key].status === 'missing' ? 'partial'
        : (got[book.key].status || 'registered');
    } else {
      entries = [];
      status = 'missing';
    }
    entries.forEach(function (e) {
      e.idOk = !!e.id && !!asset388IdCheck(e.id, book.key);
      e.idText = e.id ? '编号 ' + e.id
        : '编号暂缺，这件的名字拼不出编号，不硬编。';
    });
    var known = entries.filter(function (e) { return e.count !== null; });
    return {
      key: book.key, code: book.code, name: book.name,
      tierName: book.tierName, desc: book.desc, reuse: book.reuse,
      status: status, entries: entries,
      registered: (status === 'missing' || status === 'partial')
        ? null : entries.length,
      knownCount: known.length,
      countText: status === 'missing'
        ? '这一册的登记还没对上，逐件登记先不报数。'
        : status === 'partial'
          ? '这一册只对上一截，登记件数暂缺，已摆出的照编号在册。'
          : '逐件登记了' + entries.length + '件样子。',
    };
  });
  return {
    books: books, batch2: batch2, mergedCount: mergedCount,
    overlapFirst: overlapFirst,
    firstBatchCount: _a388FirstBatchCount(),
    stockNames: stockNames, recipeUse: recipeUse,
  };
}
function asset388Books() { return _a388Collect().books; }

/* ---------- 九册复用核对 ---------- */
function _a388AuditOf(col) {
  var pool = [];
  col.books.forEach(function (b) {
    b.entries.forEach(function (e) { pool.push(e); });
  });
  var byId = Object.create(null), byName = Object.create(null);
  var bad = [], tierMissing = [], reuseProof = [];
  var tierCounts = { '近看细致': 0, '中景清楚': 0, '远看简洁': 0 };
  pool.forEach(function (e) {
    if (!e.id || !asset388IdCheck(e.id, e.bookKey)) {
      bad.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    }
    if (e.id && asset388IdCheck(e.id)) {
      /* 重号照编号本身数：同一编号摆进错册也算重号 */
      var row = byId[e.id] || (byId[e.id] = { id: e.id, count: 0, books: [] });
      row.count++;
      var bName = _a388BookOf(e.bookKey).name;
      if (row.books.indexOf(bName) < 0) row.books.push(bName);
    }
    var nk = e.bookKey === 'food' ? _a388NormName(e.name) : e.name;
    var nm = byName[nk] || (byName[nk] = { name: nk, ids: [], books: [] });
    if (e.id && nm.ids.indexOf(e.id) < 0) nm.ids.push(e.id);
    var bn = _a388BookOf(e.bookKey).name;
    if (nm.books.indexOf(bn) < 0) nm.books.push(bn);
    if (_a388TierNames.indexOf(e.tierName) >= 0) tierCounts[e.tierName]++;
    else tierMissing.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    if (e.tracks.length > 1 ||
        (e.unit !== '味' && e.count !== null && e.count >= 2)) {
      reuseProof.push({
        id: e.id, bookKey: e.bookKey, name: e.name,
        text: e.tracks.length > 1
          ? e.tracks.join('、') + '赛道共用同一编号'
          : '眼下账上' + e.count + e.unit + '取用同一编号',
      });
    }
  });
  var dup = Object.keys(byId)
    .map(function (k) { return byId[k]; })
    .filter(function (r) { return r.count > 1; });
  var sameName = Object.keys(byName)
    .map(function (k) { return byName[k]; })
    .filter(function (r) { return r.ids.length > 1; });
  var missingBooks = col.books
    .filter(function (b) { return b.status === 'missing'; })
    .map(function (b) { return b.name; });
  var partialBooks = col.books
    .filter(function (b) { return b.status === 'partial' || b.status === 'empty'; })
    .map(function (b) { return b.name; });
  var registered = 0, known = 0;
  col.books.forEach(function (b) {
    if (b.registered !== null) registered += b.registered;
    known += b.knownCount;
  });
  var clean = !missingBooks.length && !partialBooks.length &&
    !dup.length && !bad.length && !sameName.length && !tierMissing.length;
  var cap = ASSET388_PARAMS.listNameCap;
  var text = '九册摆到一处核对：眼下收齐' +
    (9 - missingBooks.length - partialBooks.length) + '册' +
    (missingBooks.length || partialBooks.length
      ? '、对上的册登记' + registered + '件样子（没对上的不算进这个数）'
      : '、登记' + registered + '件样子') +
    '，能照账数清' + known + '件' +
    (missingBooks.length
      ? '；' + missingBooks.join('、') + '的登记还没对上，那几册先不报数、也不算核对过'
      : '') +
    (partialBooks.length
      ? '；' + partialBooks.join('、') + '只对上一截，那一截先不报数' : '') +
    '。同一件多处摆、多条赛道共用，还是同一编号。';
  var checkText;
  if (dup.length || bad.length) {
    checkText = '编号有对不上的：' +
      (dup.length ? '重号' + dup.length + '个' : '') +
      (dup.length && bad.length ? '，' : '') +
      (bad.length ? '样子或册码对不上的' + bad.length + '件' : '') +
      '，先别照这册取用。';
  } else if (!pool.length) {
    checkText = '编号无从对起，先不说对得上。';
  } else {
    checkText = '已摆出的' + pool.length +
      '件编号逐个对过，没有重号、没有对错册的' +
      (sameName.length
        ? '；同名多件' + sameName.length +
          '组摆出来待核对，是不是同一件重复登记，不擅自合并'
        : '，也没有同名重复登记的') +
      (tierMissing.length
        ? '；' + tierMissing.length + '件主要精度档还没写明' : '') +
      (clean ? '。九册复用核对齐了。' : '。没对上的那几册还不能算核对齐。');
  }
  return {
    key: 'audit', name: '九册复用核对',
    books: col.books.map(function (b) {
      return { key: b.key, name: b.name, status: b.status,
        registered: b.registered, knownCount: b.knownCount,
        countText: b.countText };
    }),
    registered: registered, knownCount: known, poolCount: pool.length,
    missingBooks: missingBooks, partialBooks: partialBooks,
    dup: dup.slice(0, cap), dupCount: dup.length,
    bad: bad.slice(0, cap), badCount: bad.length,
    sameName: sameName.slice(0, cap), sameNameCount: sameName.length,
    tierMissing: tierMissing.slice(0, cap),
    tierMissingCount: tierMissing.length,
    tierCounts: tierCounts,
    reuseProof: reuseProof.slice(0, cap),
    reuseProofCount: reuseProof.length,
    clean: clean, text: text, checkText: checkText,
  };
}
function asset388ReuseAudit() { return _a388AuditOf(_a388Collect()); }

/* ---------- 十二赛道抽样第二批与菜单调用缺口（只读） ---------- */
function _a388SampleOf(col) {
  var tracks = ASSET388_TRACKS.map(function (t) {
    var names = ASSET388_SAMPLE
      .filter(function (s) { return s.tracks.indexOf(t.key) >= 0; })
      .map(function (s) { return s.name; });
    return { key: t.key, name: t.name, sampleCount: names.length, names: names };
  });
  var shared = ASSET388_SAMPLE.filter(function (s) { return s.tracks.length > 1; });
  var gap = null;
  if (col.stockNames !== null && col.recipeUse !== null) {
    var stockSet = Object.create(null);
    col.stockNames.forEach(function (n) { stockSet[n] = true; });
    var calledNames = Object.keys(col.recipeUse.byInv).sort();
    var missingNames = calledNames.filter(function (n) { return !stockSet[n]; });
    var cap = ASSET388_PARAMS.listNameCap;
    var missingPacking = missingNames.filter(function (n) {
      return _a388CatOf(n) === 'packing';
    });
    gap = {
      calledCount: calledNames.length,
      stockCount: col.stockNames.length,
      missingCount: missingNames.length,
      missingNames: missingNames.slice(0, cap),
      missingPackingCount: missingPacking.length,
      dishCount: col.recipeUse.dishCount,
      unresolved: col.recipeUse.unresolved || 0,
      truncated: !!col.recipeUse.truncated ||
        col.stockNames.length >= ASSET388_PARAMS.rowCap,
      text: '门店照在售菜单调用' + calledNames.length + '味，仓里登记了' +
        col.stockNames.length + '味；菜单用到、仓里还没登记的有' +
        missingNames.length + '味' +
        (missingNames.length
          ? '：' + missingNames.slice(0, cap).join('、') +
            (missingNames.length > cap ? '等，其余照样是缺口' : '')
          : '') +
        (missingPacking.length
          ? '；其中包装消耗' + missingPacking.length +
            '件另算，不算食材味' : '') +
        (col.recipeUse.unresolved
          ? '；另有' + col.recipeUse.unresolved +
            '处配方没写清味名或用量，没算进调用' : '') +
        (col.recipeUse.truncated ||
            col.stockNames.length >= ASSET388_PARAMS.rowCap
          ? '；账上行数多，这回只翻了前' + ASSET388_PARAMS.rowCap +
            '行，其余没摆进来' : '') +
        '。缺口只摆出来看，不在这册里补账。',
    };
  }
  var batch2Gap = col.batch2.filter(function (e) {
    return e.inStock === false && e.called === true;
  });
  var cumulative = col.firstBatchCount === null ? null
    : col.firstBatchCount + ASSET388_SAMPLE.length - col.overlapFirst;
  var planText = '主库初期' + ASSET388_PLAN.mainLow + '到' +
    ASSET388_PLAN.mainHigh + '种、单店' + ASSET388_PLAN.storeLow + '到' +
    ASSET388_PLAN.storeHigh + '种，都是规划参考，不是现账已经建好的数；' +
    (cumulative !== null
      ? '两批抽样加起来登记了' + cumulative + '味典型食材，'
      : '第一批抽样几味还没对上，两批合计先不报数，') +
    '仍只是抽样，不冒充整库建好，门店照自家菜单按需调用。';
  return {
    key: 'sample2', name: '十二赛道食材抽样第二批',
    tracks: tracks, entries: col.batch2,
    sampleCount: ASSET388_SAMPLE.length,
    newCount: ASSET388_SAMPLE.length - col.mergedCount,
    mergedCount: col.mergedCount,
    firstBatchCount: col.firstBatchCount,
    cumulativeCount: cumulative,
    packingCount: ASSET388_SAMPLE.filter(function (x) {
      return x.cat === 'packing';
    }).length,
    sharedCount: shared.length,
    sharedNames: shared.map(function (s) { return s.name; }),
    batch2GapNames: batch2Gap.map(function (e) { return e.name; }),
    planText: planText, gap: gap,
    text: '十二个赛道第二批各抽几味典型食材登记进食材册，共' +
      ASSET388_SAMPLE.length + '件，其中包装消耗' +
      ASSET388_SAMPLE.filter(function (x) {
        return x.cat === 'packing';
      }).length + '件另算、不算食材味；' + shared.length +
      '味多条赛道共用，只登记一件、一个编号，不按赛道重复建' +
      (col.mergedCount
        ? '；' + col.mergedCount +
          '味现账里已经登记过，沿用原编号，不重复登记'
        : '') +
      '。' + planText +
      (gap ? gap.text
        : '仓账或菜单还没对上，门店菜单调用与缺口暂缺，不编数。'),
  };
}
function asset388TrackSample2() { return _a388SampleOf(_a388Collect()); }

/* ---------- 一屏总览（只看不落键） ---------- */
var _a388SelBook = null; /* 眼前选的哪一页，只记这一屏 */
function asset388View(selKey) {
  var col = _a388Collect();
  var audit = _a388AuditOf(col);
  var sample = _a388SampleOf(col);
  var tabs = [
    { key: 'audit', name: audit.name,
      registered: (audit.missingBooks.length ||
        audit.partialBooks.length) ? null : audit.registered },
    { key: 'sample2', name: sample.name, registered: sample.sampleCount },
  ].concat(col.books.map(function (b) {
    return { key: b.key, name: b.name, registered: b.registered };
  }));
  var want = selKey !== undefined ? selKey : _a388SelBook;
  var sel = null;
  col.books.forEach(function (b) { if (b.key === want) sel = b; });
  var selAudit = want === 'audit';
  var selSample = want === 'sample2';
  if (!sel && !selAudit && !selSample) selAudit = true;
  var day = _a388Day();
  return {
    books: col.books, audit: audit, sample: sample, tabs: tabs,
    selected: sel, selectedAudit: selAudit, selectedSample: selSample,
    registered: audit.registered, knownCount: audit.knownCount,
    missingBooks: audit.missingBooks, partialBooks: audit.partialBooks,
    dateText: day !== null ? '册子核对到' + _a388Date(day) + '。' : '',
    text: audit.text, checkText: audit.checkText,
  };
}
function asset388CardHTML(selKey) {
  var v = asset388View(selKey);
  var html = '<div class="asset388-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    ((v.missingBooks.length || v.partialBooks.length)
      ? '九册摆到一处核对复用，' +
        v.missingBooks.concat(v.partialBooks).join('、') +
        '还没对上、件数暂缺；十二个赛道的典型食材再抽样登记第二批，菜单调用的缺口只摆出来看。'
      : '九册登记齐了，这回摆到一处核对复用；十二个赛道的典型食材再抽样登记第二批，菜单调用的缺口只摆出来看。') +
    (v.dateText ? _a388Esc(v.dateText) : '') + '</div>';
  html += '<div style="margin:6px 0">' + _a388Esc(v.text) + '</div>';
  html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">';
  v.tabs.forEach(function (b) {
    var on = v.selectedAudit ? b.key === 'audit'
      : v.selectedSample ? b.key === 'sample2'
      : (v.selected && b.key === v.selected.key);
    html += '<button type="button" data-a388-book="' + _a388Esc(b.key) + '"' +
      ' style="min-height:44px;padding:6px 12px;border-radius:10px;cursor:pointer;' +
      'border:1px solid rgba(128,128,128,.45);background:' +
      (on ? 'rgba(201,162,75,.28)' : 'transparent') + ';color:inherit">' +
      _a388Esc(b.name) + ' ' +
      (b.registered === null ? '暂缺' : b.registered +
        (b.key === 'sample2' ? '味抽样' : '件')) + '</button>';
  });
  html += '</div>';
  if (v.selectedAudit) {
    var a = v.audit;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">九册复用核对</div>';
    a.books.forEach(function (b) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a388Esc(b.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        (b.registered === null ? '登记暂缺'
          : '登记' + b.registered + '件 · 能照账数清' + b.knownCount + '件') +
        '</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a388Esc(b.countText) + '</div>';
      html += '</div>';
    });
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '主要精度档：近看细致' + a.tierCounts['近看细致'] + '件、中景清楚' +
      a.tierCounts['中景清楚'] + '件、远看简洁' + a.tierCounts['远看简洁'] +
      '件' +
      (a.tierMissingCount ? '，还有' + a.tierMissingCount + '件还没写明' : '') +
      '。</div>';
    if (a.reuseProofCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '眼下账上点得到多处取用同一编号的' + a.reuseProofCount + '件' +
        (a.reuseProofCount > a.reuseProof.length ? '，先点名这几件' : '') +
        '：</div>';
      a.reuseProof.forEach(function (r) {
        html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
          _a388Esc(r.name) + '（' + _a388Esc(r.id || '编号暂缺') + '）' +
          _a388Esc(r.text) + '。</div>';
      });
    }
    if (a.sameNameCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '同名多件待核对' + a.sameNameCount + '组：' +
        a.sameName.map(function (r) {
          return _a388Esc(r.name) + '（' + r.books.map(_a388Esc).join('、') + '）';
        }).join('；') + '。是不是同一件重复登记，不擅自合并。</div>';
    }
    if (a.dupCount || a.badCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        a.dup.map(function (r) {
          return '重号 ' + _a388Esc(r.id) + '（' +
            r.books.map(_a388Esc).join('、') + '）';
        }).concat(a.bad.map(function (r) {
          return '对不上 ' + _a388Esc(r.name) + '（' +
            _a388Esc(r.id || '编号暂缺') + '）';
        })).join('；') + '。</div>';
    }
    html += '</div>';
  } else if (v.selectedSample) {
    var sample = v.sample;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">十二赛道食材抽样第二批</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a388Esc(sample.text) + '</div>';
    sample.tracks.forEach(function (t) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a388Esc(t.name) +
        '赛道</span> <span style="opacity:.75;font-size:12px">第二批抽样登记' +
        t.sampleCount + '味</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        t.names.map(_a388Esc).join(' · ') + '</div>';
      html += '</div>';
    });
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '多条赛道共用的' + sample.sharedCount + '味：' +
      sample.sharedNames.map(_a388Esc).join('、') +
      '，每味只登记一件、一个编号。</div>';
    sample.entries.forEach(function (e) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a388Esc(e.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _a388Esc(e.catName) + ' · ' + _a388Esc(e.tierName) + ' · 编号 ' +
        _a388Esc(e.id || '暂缺') + ' · ' +
        e.tracks.map(_a388Esc).join('、') +
        (e.tracks.length > 1 ? '赛道共用' : '赛道用的') +
        '</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a388Esc(e.countText) + '</div>';
      if (e.examples.length) {
        html += '<div style="opacity:.75;font-size:12px">账上点得到：' +
          e.examples.map(_a388Esc).join(' · ') + '</div>';
      }
      html += '</div>';
    });
    html += '</div>';
  } else if (v.selected) {
    var sel = v.selected;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">' + _a388Esc(sel.name) +
      ' · 主要照' + _a388Esc(sel.tierName) + '做</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a388Esc(sel.desc) + '</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a388Esc(sel.reuse) + ' ' + _a388Esc(sel.countText) + '</div>';
    sel.entries.slice(0, ASSET388_PARAMS.entryShowCap).forEach(function (e) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a388Esc(e.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _a388Esc(e.catName) + ' · ' + _a388Esc(e.tierName || '精度档暂缺') +
        ' · ' + _a388Esc(e.idText) +
        (e.batch === 2 ? ' · 第二批抽样' : e.batch === 1 ? ' · 第一批抽样' : '') +
        '</span></div>';
      if (e.desc) {
        html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
          _a388Esc(e.desc) + '</div>';
      }
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a388Esc(e.countText) + '</div>';
      if (e.examples.length) {
        html += '<div style="opacity:.75;font-size:12px">账上点得到：' +
          e.examples.map(_a388Esc).join(' · ') + '</div>';
      }
      html += '</div>';
    });
    if (sel.entries.length > ASSET388_PARAMS.entryShowCap) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '这一册先摆' + ASSET388_PARAMS.entryShowCap + '件，其余' +
        (sel.entries.length - ASSET388_PARAMS.entryShowCap) +
        '件照编号在册，不在这张卡里逐件摆。</div>';
    }
    html += '</div>';
  }
  html += '<div style="opacity:.85;font-size:12px;margin-top:8px">' +
    _a388Esc(v.checkText) + '</div>';
  html += '</div>';
  return html;
}
function asset388Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-a388-book]').forEach(function (b) {
    if (b._a388Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._a388Bound = true;
    b.addEventListener('click', function () {
      _a388SelBook = String(b.getAttribute('data-a388-book') || '');
      if (typeof rerender === 'function') rerender();
      else if (root) {
        root.innerHTML = asset388CardHTML();
        asset388Bind(root);
      }
    });
  });
}
function asset388Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>九册复用核对与十二赛道食材抽样第二批</h4>' +
    '<div id="asset388CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#asset388CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = asset388CardHTML();
    asset388Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 物件总册第五步结束 v3.88 ================= */
