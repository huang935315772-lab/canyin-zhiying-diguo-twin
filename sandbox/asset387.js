/* ================= 物件总册第四步（sandbox/asset387.js）v3.87 =================
 * 建模/系统组：接 v3.83 物件总册九册、v3.84 人物车辆特
 * 效三册、v3.86 设备家具建筑三册，把还没逐件开册的剩
 * 下三册——食材册、环境册、道具册——逐件登记进来，
 * 九册到此每册都有逐件登记。规矩照旧：每样东西一个编
 * 号（xw-<册码>-<类>-<名>-<序号>），编号定了不改名、
 * 不重用；精度照旧分近看细致、中景清楚、远看简洁三
 * 档，每件登记时写明主要照哪一档做；同一件东西多处
 * 摆、换个颜色还是同一件、同一编号，不重复做、不重复
 * 存。纯看样子的一册不带经营数值：图册上的造价、舒适
 * 分、仓里量、配方用量一律不进这张卡、不进任何账。
 * 本文件只读现账、只派生描述，一分钱不动、不落任何键：
 *   ① 环境册逐件照墙面、地面样子登记，眼下几家店用这
 *      一种照各家店已保存的装修数，只数亲手选下存住
 *      的，没选过的店不硬安开局样子；行道树、河岸绿
 *      化、街灯、路面铺装样子先登记进来，眼下多少没
 *      一本账，明说暂缺。图册没拼进来，墙面地面那几
 *      件明说暂缺、不编件数，街面那几件照样在册；
 *   ② 道具册逐件照门头招牌样子登记，眼下几家店挂这
 *      一种照已保存的招牌数；餐具、打包包装、菜单牌、
 *      货架、托盘样子先登记进来，眼下多少没一本账，
 *      明说暂缺；
 *   ③ 食材册一步：赛道专属库实体抽样登记。照食材档案
 *      规格里十二个赛道各自的食材方向，每条赛道抽几
 *      味典型食材先把实体登记进册——火锅的毛肚鸭血、
 *      日料的三文鱼寿司米、咖啡的咖啡豆牛奶这样。同一
 *      味多条赛道共用（牛奶、黄油、鸡蛋、海苔这些）
 *      只登记一件、一个统一编号，册上写清哪几条赛道
 *      共用，不按赛道重复建、不简单相加。抽样只是抽
 *      样：主库一千五百到三千种、单店八十到一百二十
 *      种都是规划参考，明说不是现账已经建好的数，抽
 *      样登记了几味不冒充整库建好。仓里已建档、菜单
 *      配方真用到的味也逐件并进这一册，名字对上抽样
 *      的就是同一件、同一编号，对不上的照名字编一个
 *      稳定编号（同名永远同号）；门店按菜单调用几味、
 *      仓里登记几味、菜单用到仓里还没登记几味，缺口
 *      只读摆出来看，不在这册里补账、不改仓里量；
 *   ④ 编号逐个校验：样子对不对、册码对不对册、有没有
 *      重号，总册的编号认法在场时再对一遍，对不上就
 *      不说对得上。各件眼下多少不相加成经营结论，总
 *      览只报登记了多少件样子、几件数得清。
 * 只看不落键，选哪一册细看只记在眼前这一屏，关掉就
 * 忘，所以没有存档键、也不用读档接线。文案只写游戏
 * 世界里的事，界面上叫「食材、环境、道具三册与十二
 * 赛道食材抽样」，日子一律写年月日。
 * 集成（集成组）：
 *   - 拼入顺序：排在 asset386.js 之后即可（编号认法在
 *     场时对一遍，不在也不报错）；装修图册、门店名单、
 *     仓账与菜单配方全守卫读取，任一本没拼进来那几件
 *     明说暂缺。拼版清单加本文件一块，并同步 twin 仓
 *     库 sandbox/ 镜像再拼版；
 *   - 挂载建议：总部总览仿 asset386 加独立容器
 *       var _asset387Box = document.createElement('div');
 *       _asset387Box.id = 'asset387Box'; B.appendChild(_asset387Box);
 *       try { if (typeof asset387Mount === 'function') asset387Mount(_asset387Box); } catch (e) {}
 *     点哪一册就在卡里展开细看，无其他按钮；
 *   - 无存档键、无读档接线：全部现账现派生，旧档照常开。
 * 函数名查重：asset387 / ASSET387 / _a387 前缀在 sandbox
 * 内无重名（2026-12-18 grep 核过）。 */
var ASSET387_PARAMS = {
  /* 卡上每件至多点名这么多家店/道菜，其余报总数 */
  cardNameCap: 4,
  /* 数现账至多翻这么多行，坏档天价不放大 */
  rowCap: 2000,
  /* 缺口点名至多摆这么多味，其余报总数 */
  gapNameCap: 12,
  /* 一册展开至多摆这么多件，其余报总数照编号在册 */
  entryShowCap: 60,
};

/* ---------- 三册册面 ---------- */
var ASSET387_BOOKS = [
  { key: 'food', code: 'fod', name: '食材册', tierName: '近看细致',
    desc: '仓里建了档的、菜单真用到的，还有十二个赛道先抽样登记的典型食材，摆上货架、端上桌时认得出是哪一味。',
    reuse: '同一味食材多条赛道共用、多家店调用只登记一件：换包装、换供货家还是同一编号。',
    missing: '仓账和菜单还没对上，现账那几味先不报数，抽样登记的照样在册。' },
  { key: 'environment', code: 'env', name: '环境册', tierName: '近看细致',
    desc: '店里的墙面地面逐件登记进来，街面的行道树、河岸绿化、街灯和路面铺装也先登记，往后雨后积水、冬天积雪都归这一册。',
    reuse: '同一种墙面地面多家店用只登记一件：换个深浅、换店牌字还是同一编号。',
    missing: '装修图册还没对上，墙面地面逐件登记先不报数。' },
  { key: 'prop', code: 'prp', name: '道具册', tierName: '近看细致',
    desc: '门头招牌逐件登记进来，餐具、打包包装、菜单牌、货架、托盘这些手边小件也先登记。',
    reuse: '同一种招牌多家店挂只登记一件：换店名字、换个颜色还是同一编号。',
    missing: '装修图册还没对上，门头招牌逐件登记先不报数。' },
];

/* ---------- 十二赛道与抽样实体 ----------
 * 赛道方向照食材档案规格：每条赛道各有自己的食材体
 * 系，抽样先挑最典型的几味把实体登记进来。tracks 写
 * 这味哪几条赛道共用，共用的只登记一件。cat 是通用
 * 六类（肉类蛋白/蔬菜菌菇/面食主食/调味辅料/咖啡饮
 * 品/包装消耗）的编号类名，catName 是人话名。 */
var ASSET387_TRACKS = [
  { key: 'hotpot', name: '火锅' }, { key: 'bbq', name: '烧烤' },
  { key: 'chinese', name: '中餐' }, { key: 'western', name: '西餐' },
  { key: 'japanese', name: '日料' }, { key: 'korean', name: '韩餐' },
  { key: 'coffee', name: '咖啡' }, { key: 'dessert', name: '甜品' },
  { key: 'bakery', name: '烘焙' }, { key: 'burger', name: '汉堡炸鸡' },
  { key: 'tea', name: '茶饮' }, { key: 'fastfood', name: '中式快餐' },
];
var _a387CatNames = {
  protein: '肉类蛋白', veg: '蔬菜菌菇', staple: '面食主食',
  seasoning: '调味辅料', drink: '咖啡饮品', packing: '包装消耗',
  misc: '其他食材',
};
var ASSET387_SAMPLE = [
  /* 火锅：锅底香料、涮品、蘸料 */
  { slug: 'tripe', name: '毛肚', cat: 'protein', tracks: ['hotpot'] },
  { slug: 'duckblood', name: '鸭血', cat: 'protein', tracks: ['hotpot'] },
  { slug: 'hotpotbase', name: '火锅底料', cat: 'seasoning', tracks: ['hotpot'] },
  { slug: 'sesamesauce', name: '芝麻酱', cat: 'seasoning', tracks: ['hotpot'] },
  /* 烧烤：腌制肉串、撒料、签具 */
  { slug: 'lamb', name: '羊肉', cat: 'protein', tracks: ['bbq'] },
  { slug: 'oyster', name: '生蚝', cat: 'protein', tracks: ['bbq'] },
  { slug: 'cumin', name: '孜然粉', cat: 'seasoning', tracks: ['bbq'] },
  { slug: 'bambooskewer', name: '竹签', cat: 'packing', tracks: ['bbq'] },
  /* 中餐：时令主料、干货、复合调味 */
  { slug: 'beefbrisket', name: '牛腩', cat: 'protein', tracks: ['chinese'] },
  { slug: 'greens', name: '青菜', cat: 'veg', tracks: ['chinese'] },
  { slug: 'driedmushroom', name: '干香菇', cat: 'veg', tracks: ['chinese'] },
  { slug: 'lightsauce', name: '生抽', cat: 'seasoning', tracks: ['chinese', 'fastfood'] },
  /* 西餐：牛排部位、乳制品、西式主食、香草 */
  { slug: 'sirloin', name: '西冷牛排', cat: 'protein', tracks: ['western'] },
  { slug: 'butter', name: '黄油', cat: 'protein', tracks: ['western', 'dessert', 'bakery'] },
  { slug: 'pasta', name: '意面', cat: 'staple', tracks: ['western'] },
  { slug: 'rosemary', name: '迷迭香', cat: 'seasoning', tracks: ['western'] },
  /* 日料：刺身水产、寿司米海苔、味噌 */
  { slug: 'salmon', name: '三文鱼', cat: 'protein', tracks: ['japanese'] },
  { slug: 'sushirice', name: '寿司米', cat: 'staple', tracks: ['japanese'] },
  { slug: 'nori', name: '海苔', cat: 'veg', tracks: ['japanese', 'korean'] },
  { slug: 'miso', name: '味噌', cat: 'seasoning', tracks: ['japanese'] },
  /* 韩餐：辣酱大酱、泡菜、年糕、烤肉 */
  { slug: 'gochujang', name: '韩式辣酱', cat: 'seasoning', tracks: ['korean'] },
  { slug: 'kimchi', name: '泡菜', cat: 'veg', tracks: ['korean'] },
  { slug: 'ricecake', name: '年糕', cat: 'staple', tracks: ['korean'] },
  { slug: 'porkbelly', name: '五花肉', cat: 'protein', tracks: ['korean', 'bbq', 'hotpot'] },
  /* 咖啡：豆子、牛奶植物奶、杯具包装 */
  { slug: 'coffeebean', name: '咖啡豆', cat: 'drink', tracks: ['coffee'] },
  { slug: 'milk', name: '牛奶', cat: 'drink',
    tracks: ['coffee', 'dessert', 'bakery', 'tea', 'western'] },
  { slug: 'oatmilk', name: '燕麦奶', cat: 'drink', tracks: ['coffee'] },
  { slug: 'papercup', name: '纸杯', cat: 'packing', tracks: ['coffee', 'tea'] },
  /* 甜品：水果、奶油、吉利丁、巧克力 */
  { slug: 'mango', name: '芒果', cat: 'veg', tracks: ['dessert', 'tea'] },
  { slug: 'cream', name: '淡奶油', cat: 'drink', tracks: ['dessert', 'western'] },
  { slug: 'gelatin', name: '吉利丁', cat: 'seasoning', tracks: ['dessert'] },
  { slug: 'chocolate', name: '巧克力', cat: 'drink', tracks: ['dessert', 'bakery'] },
  /* 烘焙：面粉筋度、酵母、馅料果干 */
  { slug: 'breadflour', name: '高筋面粉', cat: 'staple', tracks: ['bakery'] },
  { slug: 'yeast', name: '酵母', cat: 'seasoning', tracks: ['bakery'] },
  { slug: 'raisin', name: '葡萄干', cat: 'veg', tracks: ['bakery'] },
  /* 汉堡炸鸡：鸡肉、汉堡胚薯条、裹粉腌料 */
  { slug: 'chickenleg', name: '鸡腿肉', cat: 'protein', tracks: ['burger'] },
  { slug: 'burgerbun', name: '汉堡胚', cat: 'staple', tracks: ['burger'] },
  { slug: 'frenchfries', name: '薯条', cat: 'staple', tracks: ['burger'] },
  { slug: 'coatingflour', name: '裹粉', cat: 'seasoning', tracks: ['burger'] },
  /* 茶饮：茶底、鲜果、小料、封口包装 */
  { slug: 'blacktea', name: '红茶叶', cat: 'drink', tracks: ['tea'] },
  { slug: 'tapioca', name: '珍珠', cat: 'drink', tracks: ['tea'] },
  { slug: 'lemon', name: '柠檬', cat: 'veg', tracks: ['tea', 'western'] },
  { slug: 'sealingfilm', name: '封口膜', cat: 'packing', tracks: ['tea'] },
  /* 中式快餐：米面主食、浇头卤味、打包耗材 */
  { slug: 'rice', name: '大米', cat: 'staple', tracks: ['fastfood', 'chinese'] },
  { slug: 'braisingsauce', name: '卤汁', cat: 'seasoning', tracks: ['fastfood'] },
  { slug: 'egg', name: '鸡蛋', cat: 'protein',
    tracks: ['fastfood', 'chinese', 'bakery', 'dessert'] },
  { slug: 'takeoutbox', name: '打包餐盒', cat: 'packing', tracks: ['fastfood'] },
];
/* 规划参考（不是行业标准、不是现账已有）：主库与单店
 * 规模照食材档案规格，卡上明说是规划。 */
var ASSET387_PLAN = {
  mainLow: 1500, mainHigh: 3000, storeLow: 80, storeHigh: 120,
};
/* 环境/道具先登记的样子：眼下多少没一本账，暂缺不编 */
var _a387StreetEntries = [
  { id: 'xw-env-street-tree-001', name: '行道树', tierName: '中景清楚', unit: '棵',
    desc: '街边一排排的树，站在街对面认得出树冠和树干。',
    reuse: '同一棵树的样子多条街摆只登记一件：换个树冠大小、换个季节颜色还是同一编号。',
    missing: '街上行道树多少棵没一本账，暂缺不编。' },
  { id: 'xw-env-street-riverbank-001', name: '河岸绿化', tierName: '远看简洁', unit: '段',
    desc: '河边成片的草地和灌木，整条河一起看时留一抹绿。',
    reuse: '同一段河岸绿化多处摆只登记一件：换个深浅还是同一编号。',
    missing: '河岸绿化多少段没一本账，暂缺不编。' },
  { id: 'xw-env-street-streetlamp-001', name: '街灯', tierName: '中景清楚', unit: '盏',
    desc: '路边一盏盏街灯，夜里亮起来照着人行道。',
    reuse: '同一盏街灯的样子多条街摆只登记一件：换个灯色还是同一编号。',
    missing: '街灯多少盏没一本账，暂缺不编。' },
  { id: 'xw-env-street-pavement-001', name: '路面铺装', tierName: '中景清楚', unit: '段',
    desc: '人行道和店门口的铺地砖，脚下认得出纹路。',
    reuse: '同一段铺装多处摆只登记一件：换个砖色还是同一编号。',
    missing: '路面铺装多少段没一本账，暂缺不编。' },
];
var _a387PropEntries = [
  { id: 'xw-prp-table-tableware-001', name: '餐具', tierName: '近看细致', unit: '套',
    desc: '碗碟筷勺摆上桌的样子，凑近看认得出是哪家的。',
    reuse: '同一套餐具多家店摆只登记一件：换个釉色、换店牌字还是同一编号。',
    missing: '各家店餐具多少套没一本账，暂缺不编。' },
  { id: 'xw-prp-pack-takeoutpack-001', name: '打包包装', tierName: '近看细致', unit: '件',
    desc: '打包袋、餐盒、封口贴的样子，拎在手里认得出哪家的。',
    reuse: '同一种打包包装多家店用只登记一件：换个袋面字还是同一编号。',
    missing: '打包包装多少件没一本账，暂缺不编。' },
  { id: 'xw-prp-sign-menuboard-001', name: '菜单牌', tierName: '近看细致', unit: '块',
    desc: '店门口和收银台边的菜单牌，菜名价钱摆在明处。',
    reuse: '同一块菜单牌的样子多家店摆只登记一件：换菜名换价钱还是同一编号。',
    missing: '菜单牌多少块没一本账，暂缺不编。' },
  { id: 'xw-prp-store-shelf-001', name: '货架', tierName: '近看细致', unit: '组',
    desc: '仓里和店里摆货的架子，一层层摆得齐整。',
    reuse: '同一组货架多处摆只登记一件：换个层数还是同一编号。',
    missing: '货架多少组没一本账，暂缺不编。' },
  { id: 'xw-prp-table-tray-001', name: '托盘', tierName: '近看细致', unit: '个',
    desc: '端菜收桌用的托盘，服务员手里来来去去。',
    reuse: '同一个托盘的样子多家店用只登记一件：换个颜色还是同一编号。',
    missing: '托盘多少个没一本账，暂缺不编。' },
];

/* ---------- 小工具 ---------- */
function _a387Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _a387Obj(v) {
  return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
}
function _a387Arr(v) { return Array.isArray(v) ? v : null; }
function _a387BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 只窥视原格：账不在、形状不对就回 null 明说暂缺，绝不调
 * 会清洗会补种子会落键的入口，不报错、不编数。 */
function _a387State() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state &&
        typeof GAME.state === 'object' && !Array.isArray(GAME.state)) {
      return GAME.state;
    }
  } catch (e) {}
  return null;
}
function _a387Day() {
  var st = _a387State();
  var d = st && st.time ? +st.time.day : NaN;
  return (isFinite(d) && d >= 1 && d <= 100000) ? Math.floor(d) : null;
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _a387Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _a387Seg(raw) {
  var s = String(raw == null ? '' : raw).toLowerCase()
    .replace(/[^a-z0-9]/g, '').slice(0, 24);
  if (!s || !/^[a-z]/.test(s)) return null;
  return s;
}
function _a387MakeId(code, cat, name, seen) {
  var c = _a387Seg(cat), n = _a387Seg(name);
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
/* 现账食材名多是中文，拼不出英文名：照名字本身算一个
 * 稳定短号，同名永远同号，不随账上先后变。 */
function _a387NameSlug(name) {
  var s = String(name || ''), h = 5381;
  for (var i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  }
  return 'n' + h.toString(36);
}
function _a387TrackName(key) {
  var hit = '';
  ASSET387_TRACKS.forEach(function (t) { if (t.key === key) hit = t.name; });
  return hit;
}
/* 品种别名归一：仓里菜单里写的规格名与册上品种名是
 * 同一味——面粉（高筋）就是高筋面粉，五花肉（冷鲜）
 * 就是五花肉。去重、缺口、同名核对都照归一后的名字
 * 对，不把同一味登记两件、也不报假缺口。 */
var _a387Alias = {
  '面粉（高筋）': '高筋面粉', '面粉（低筋）': '低筋面粉',
  '面粉（中筋）': '中筋面粉', '辣椒（干）': '干辣椒',
  '食用油（大豆）': '大豆油',
};
function _a387NormName(name) {
  var s = String(name == null ? '' : name).trim().replace(/\s+/g, '');
  if (!s) return '';
  if (_a387Alias[s]) return _a387Alias[s];
  var t = s.replace(/[（(][^）)]*[）)]$/, '')
    .replace(/\d+(\.\d+)?(kg|g|ml|l|斤|克|千克|升|毫升|个|枚|包|袋|箱|瓶|盒|件|套|只|条|块)装?$/i, '')
    .replace(/(整箱|整包|散装|袋装|盒装|瓶装)$/, '');
  return t || s;
}

/* ---------- 编号校验（照总册规矩） ---------- */
function asset387IdCheck(id, bookKey) {
  if (typeof id !== 'string' || id.length > 64) return null;
  var m = id.match(/^xw-(fod|env|prp)-([a-z][a-z0-9]*)-([a-z][a-z0-9]*)-([0-9]{3})$/);
  if (!m || m[4] === '000') return null;
  var keyOf = { fod: 'food', env: 'environment', prp: 'prop' };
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
function asset387Validate(rows) {
  var list = rows;
  if (!Array.isArray(list)) {
    list = [];
    asset387Books().forEach(function (b) {
      b.entries.forEach(function (e) {
        if (e.id) list.push({ id: e.id, bookKey: b.key, name: e.name });
      });
    });
  }
  var seen = Object.create(null), bad = [], dup = [];
  list.forEach(function (row) {
    var id = row && typeof row === 'object' ? row.id : row;
    var bookKey = row && typeof row === 'object' ? row.bookKey : undefined;
    if (!asset387IdCheck(id, bookKey)) { bad.push(String(id)); return; }
    if (seen[id]) dup.push(id);
    seen[id] = true;
  });
  return { ok: !bad.length && !dup.length, total: list.length,
    bad: bad, dup: dup };
}

/* ---------- 现账窥视：门店、仓账、菜单配方 ---------- */
function _a387Stores(st) {
  var list = st && _a387Obj(st.stores) ? _a387Arr(st.stores.list) : null;
  if (!list) return null;
  return list.slice(0, ASSET387_PARAMS.rowCap)
    .filter(function (s) { return _a387Obj(s) && !_a387BadId(s.id); });
}
/* 各家店已保存装修里每种墙面/地面/招牌几家店在用。装修
 * 一本都没对上回 null：眼下几家在用明说暂缺。只数亲手
 * 选下存住的，没选过的不硬安开局样子。 */
function _a387StyleUse(stores) {
  if (!stores) return null;
  var wall = Object.create(null), floor = Object.create(null),
    sign = Object.create(null), laidStores = 0;
  var bump = function (box, ref, sName) {
    if (_a387BadId(ref)) return;
    var row = box[String(ref)] || (box[String(ref)] = { count: 0, stores: [] });
    row.count++;
    if (row.stores.indexOf(sName) < 0 &&
        row.stores.length < ASSET387_PARAMS.cardNameCap) row.stores.push(sName);
  };
  stores.forEach(function (s) {
    var decor = _a387Obj(s.decor3d);
    if (!decor) return;
    laidStores++;
    var sName = String(s.name || '没名字的店').slice(0, 40);
    var style = _a387Obj(decor.style);
    if (style) { bump(wall, style.wall, sName); bump(floor, style.floor, sName); }
    bump(sign, decor.sign, sName);
  });
  if (!laidStores) return null;
  return { wall: wall, floor: floor, sign: sign, laidStores: laidStores };
}
/* 仓里已建档的味名（只认名字，不读量）：仓账不在回
 * null；仓账在一味没建档就是空，明说是零。 */
function _a387StockNames(st) {
  var items = st && _a387Obj(st.inventory) ? _a387Arr(st.inventory.items) : null;
  if (!items) return null;
  var seen = Object.create(null), out = [];
  items.slice(0, ASSET387_PARAMS.rowCap).forEach(function (row) {
    var name = null;
    if (Array.isArray(row)) name = row[0];
    else if (_a387Obj(row)) name = row.name;
    if (typeof name !== 'string' || !name.trim()) return;
    name = _a387NormName(name.trim().slice(0, 40));
    if (!name || _a387BadId(name) || seen[name]) return;
    seen[name] = true;
    out.push(name);
  });
  return out;
}
/* 菜单配方真用到的味：哪味几道菜在用。菜单账不在回
 * null 明说暂缺；只认味名与菜名，不读用量。 */
function _a387RecipeUse(st) {
  var dishes = st && _a387Obj(st.dishes) ? st.dishes : null;
  if (!dishes || !_a387Arr(dishes.menu) || !_a387Arr(dishes.library)) return null;
  var byId = Object.create(null);
  var truncated = dishes.library.length > ASSET387_PARAMS.rowCap ||
    dishes.menu.length > ASSET387_PARAMS.rowCap;
  dishes.library.slice(0, ASSET387_PARAMS.rowCap).forEach(function (d) {
    if (_a387Obj(d) && !_a387BadId(d.id)) byId[String(d.id)] = d;
  });
  var byInv = Object.create(null), dishCount = 0, unresolved = 0;
  dishes.menu.slice(0, ASSET387_PARAMS.rowCap).forEach(function (id) {
    var dish = byId[String(id)];
    if (!dish || !_a387Arr(dish.recipe)) { unresolved++; return; }
    dishCount++;
    if (dish.recipe.length > 200) truncated = true;
    dish.recipe.slice(0, 200).forEach(function (r) {
      if (!_a387Obj(r) || typeof r.inv !== 'string' || !r.inv.trim()) {
        unresolved++; return;
      }
      /* 用量没写清或不是正数，不算菜单真调用了这一味 */
      var qty = +r.qty;
      if (!isFinite(qty) || !(qty > 0)) { unresolved++; return; }
      var inv = _a387NormName(r.inv.trim().slice(0, 40));
      if (!inv || _a387BadId(inv)) { unresolved++; return; }
      var a = byInv[inv] || (byInv[inv] = { dishes: [] });
      var dName = String(dish.name || '在售菜').slice(0, 40);
      if (a.dishes.indexOf(dName) < 0) a.dishes.push(dName);
    });
  });
  return { byInv: byInv, dishCount: dishCount,
    unresolved: unresolved, truncated: truncated };
}
/* 现账味名归通用六类：认不出的归其他食材，不硬塞 */
function _a387CatOf(name) {
  var n = String(name || '');
  if (/纸杯|餐盒|包装|封口|竹签|吸管|杯盖/.test(n)) return 'packing';
  if (/咖啡|茶叶|茶底|珍珠|椰果|奶茶|果酱|糖浆/.test(n)) return 'drink';
  if (/鸡精|调味|调料|辣椒|花椒|酱|醋|香料|底料|孜然|酵母|吉利丁|盐|糖/.test(n)) return 'seasoning';
  if (/米|面粉|面条|意面|年糕|汉堡胚|薯条|裹粉|粉/.test(n)) return 'staple';
  if (/肉|鸡|鸭|牛|羊|猪|鱼|虾|蟹|海鲜|蛋|奶|芝士|黄油|毛肚|生蚝|三文鱼/.test(n)) return 'protein';
  if (/青菜|蔬菜|瓜|茄|豆|菌|菇|葱|姜|蒜|土豆|萝卜|白菜|生菜|番茄|水果|柠檬|芒果|泡菜|海苔/.test(n)) return 'veg';
  return 'misc';
}

/* ---------- 食材册：抽样实体 + 现账并集，去重一件一号 ---------- */
function _a387FoodBook(book, stockNames, recipeUse, seen) {
  var stockSet = Object.create(null), calledSet = Object.create(null);
  (stockNames || []).forEach(function (n) { stockSet[n] = true; });
  if (recipeUse) {
    Object.keys(recipeUse.byInv).forEach(function (n) { calledSet[n] = true; });
  }
  var ledgerKnown = stockNames !== null || recipeUse !== null;
  var entries = [], byName = Object.create(null);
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
    return { inStock: inStock, called: called,
      text: parts.join('，') + gap };
  };
  /* 一、抽样实体逐件登记：共用的只登记一件 */
  ASSET387_SAMPLE.forEach(function (s) {
    if (byName[s.name]) return;
    var id = _a387MakeId(book.code, s.cat, s.slug, seen);
    var st = statusText(s.name);
    var trackNames = s.tracks.map(_a387TrackName).filter(Boolean);
    var e = {
      id: id, refId: s.slug, name: s.name, sample: true,
      catName: _a387CatNames[s.cat] || '其他食材',
      tierName: book.tierName, unit: '味',
      desc: '十二赛道抽样登记的典型食材，' +
        (trackNames.length > 1
          ? trackNames.join('、') + '赛道共用这一件。'
          : trackNames.join('、') + '赛道用的这一件。'),
      reuse: book.reuse, tracks: trackNames,
      inStock: st.inStock, called: st.called,
      /* 食材只认登记与调用，眼下多少没一本量账，不拿
       * 一件冒充数得清 */
      count: null,
      countText: st.text,
      examples: recipeUse && recipeUse.byInv[s.name]
        ? recipeUse.byInv[s.name].dishes.slice(0, ASSET387_PARAMS.cardNameCap)
        : [],
      idOk: !!id && !!asset387IdCheck(id, book.key),
      idText: id ? '编号 ' + id : '编号暂缺，这件的名字拼不出编号，不硬编。',
    };
    byName[s.name] = e;
    entries.push(e);
  });
  /* 二、现账并集里抽样没覆盖的味逐件并进来，照名字编
   * 稳定编号；名字对上抽样的已是同一件，不重复登记。 */
  var extra = [];
  (stockNames || []).forEach(function (n) { if (!byName[n]) extra.push(n); });
  Object.keys(calledSet).forEach(function (n) {
    if (!byName[n] && extra.indexOf(n) < 0) extra.push(n);
  });
  extra.sort();
  extra.forEach(function (name) {
    var cat = _a387CatOf(name);
    var id = _a387MakeId(book.code, cat, _a387NameSlug(name), seen);
    var st = statusText(name);
    var e = {
      id: id, refId: name, name: name, sample: false,
      catName: _a387CatNames[cat] || '其他食材',
      tierName: book.tierName, unit: '味',
      desc: '现账里真有的一味，照名字登记进来，同一味多家店调用还是这一件。',
      reuse: book.reuse, tracks: [],
      inStock: st.inStock, called: st.called, count: null,
      countText: st.text,
      examples: recipeUse && recipeUse.byInv[name]
        ? recipeUse.byInv[name].dishes.slice(0, ASSET387_PARAMS.cardNameCap)
        : [],
      idOk: !!id && !!asset387IdCheck(id, book.key),
      idText: id ? '编号 ' + id : '编号暂缺，这件的名字拼不出编号，不硬编。',
    };
    byName[name] = e;
    entries.push(e);
  });
  var known = entries.filter(function (e) { return e.count !== null; });
  var partial = stockNames === null || recipeUse === null;
  return { key: book.key, code: book.code, name: book.name,
    tierName: book.tierName, desc: book.desc, reuse: book.reuse,
    status: partial ? 'partial' : 'registered', entries: entries,
    registered: partial ? null : entries.length,
    knownCount: known.length, sampleCount: ASSET387_SAMPLE.length,
    extraCount: extra.length, ledgerKnown: ledgerKnown,
    countText: '抽样登记了' + ASSET387_SAMPLE.length + '味典型食材' +
      (ledgerKnown
        ? '，现账里另有' + extra.length + '味逐件并进来，共登记' +
          entries.length + '件样子。'
        : '；' + book.missing) };
}

/* ---------- 环境/道具：照图册逐件登记 + 先登记的样子 ---------- */
function _a387Styles(globalName) {
  try {
    var v = null;
    if (globalName === 'wall' && typeof DECOR3D_WALL_STYLES !== 'undefined') v = DECOR3D_WALL_STYLES;
    if (globalName === 'floor' && typeof DECOR3D_FLOOR_STYLES !== 'undefined') v = DECOR3D_FLOOR_STYLES;
    if (globalName === 'sign' && typeof DECOR3D_SIGN_STYLES !== 'undefined') v = DECOR3D_SIGN_STYLES;
    if (Array.isArray(v)) return v;
  } catch (e) {}
  return null;
}
function _a387StyleEntries(book, styles, cat, catName, useBox, laidStores, seen) {
  var entries = [];
  if (!styles) return entries;
  styles.slice(0, 64).forEach(function (s) {
    if (!_a387Obj(s) || _a387BadId(s.id)) return;
    var id = _a387MakeId(book.code, cat, s.id, seen);
    var got = useBox ? useBox[String(s.id)] : null;
    var count = useBox ? (got ? got.count : 0) : null;
    entries.push({
      id: id, refId: String(s.id),
      name: String(s.name || s.id).slice(0, 40),
      catName: catName, tierName: book.tierName, unit: '家',
      /* 只写样子的事：图册里的造价舒适分不进纯看样子的册 */
      desc: catName + '的一种样子，各家店照编号取同一件。',
      reuse: book.reuse, count: count,
      countText: count !== null
        ? '眼下' + count + '家店亲手选了这一种。'
        : '各家店的装修还没对上，眼下几家在用暂缺。',
      note: useBox
        ? '照' + laidStores + '家店已保存的装修数的，没选过的店不硬安开局样子。'
        : '',
      examples: got ? got.stores.slice() : [],
      idOk: !!id && !!asset387IdCheck(id, book.key),
      idText: id ? '编号 ' + id : '编号暂缺，这件的名字拼不出编号，不硬编。',
    });
  });
  return entries;
}
function _a387StaticEntries(book, list, seen) {
  return list.map(function (s) {
    if (seen[s.id]) return null;
    seen[s.id] = true;
    return {
      id: s.id, refId: s.id, name: s.name,
      catName: book.name.replace(/册$/, ''), tierName: s.tierName,
      unit: s.unit, desc: s.desc, reuse: s.reuse, count: null,
      countText: s.missing, note: '', examples: [],
      idOk: !!asset387IdCheck(s.id, book.key),
      idText: '编号 ' + s.id,
    };
  }).filter(Boolean);
}
function _a387EnvPropBook(book, use, seen) {
  var entries = [], catalogKnown = true;
  if (book.key === 'environment') {
    var walls = _a387Styles('wall'), floors = _a387Styles('floor');
    catalogKnown = !!(walls && floors);
    entries = entries
      .concat(_a387StyleEntries(book, walls, 'wall', '墙面',
        use ? use.wall : null, use ? use.laidStores : 0, seen))
      .concat(_a387StyleEntries(book, floors, 'floor', '地面',
        use ? use.floor : null, use ? use.laidStores : 0, seen))
      .concat(_a387StaticEntries(book, _a387StreetEntries, seen));
  } else {
    var signs = _a387Styles('sign');
    catalogKnown = !!signs;
    entries = entries
      .concat(_a387StyleEntries(book, signs, 'sign', '门头招牌',
        use ? use.sign : null, use ? use.laidStores : 0, seen))
      .concat(_a387StaticEntries(book, _a387PropEntries, seen));
  }
  var known = entries.filter(function (e) { return e.count !== null; });
  return { key: book.key, code: book.code, name: book.name,
    tierName: book.tierName, desc: book.desc, reuse: book.reuse,
    status: catalogKnown ? 'registered' : 'partial',
    entries: entries, registered: catalogKnown ? entries.length : null,
    knownCount: known.length, catalogKnown: catalogKnown,
    countText: catalogKnown
      ? '逐件登记了' + entries.length + '件样子。'
      : book.missing + '先登记的' + entries.length + '件样子照样在册。' };
}
function asset387Books() {
  var st = _a387State();
  var stores = _a387Stores(st);
  var use = _a387StyleUse(stores);
  var stockNames = _a387StockNames(st);
  var recipeUse = _a387RecipeUse(st);
  var seen = Object.create(null);
  return ASSET387_BOOKS.map(function (book) {
    if (book.key === 'food') return _a387FoodBook(book, stockNames, recipeUse, seen);
    return _a387EnvPropBook(book, use, seen);
  });
}

/* ---------- 十二赛道抽样与菜单调用缺口（只读） ---------- */
function asset387TrackSample() {
  var st = _a387State();
  var stockNames = _a387StockNames(st);
  var recipeUse = _a387RecipeUse(st);
  var tracks = ASSET387_TRACKS.map(function (t) {
    var names = ASSET387_SAMPLE
      .filter(function (s) { return s.tracks.indexOf(t.key) >= 0; })
      .map(function (s) { return s.name; });
    return { key: t.key, name: t.name, sampleCount: names.length, names: names };
  });
  /* 共用去重：一味多赛道只算一件，抽样件数照去重后数 */
  var shared = ASSET387_SAMPLE.filter(function (s) { return s.tracks.length > 1; });
  var gap = null;
  if (stockNames !== null && recipeUse !== null) {
    var stockSet = Object.create(null);
    stockNames.forEach(function (n) { stockSet[n] = true; });
    var calledNames = Object.keys(recipeUse.byInv).sort();
    var missingNames = calledNames.filter(function (n) { return !stockSet[n]; });
    var missingPacking = missingNames.filter(function (n) {
      return _a387CatOf(n) === 'packing';
    });
    gap = {
      calledCount: calledNames.length,
      stockCount: stockNames.length,
      missingCount: missingNames.length,
      missingNames: missingNames.slice(0, ASSET387_PARAMS.gapNameCap),
      missingPackingCount: missingPacking.length,
      dishCount: recipeUse.dishCount,
      unresolved: recipeUse.unresolved || 0,
      truncated: !!recipeUse.truncated ||
        stockNames.length >= ASSET387_PARAMS.rowCap,
      text: '门店照在售菜单调用' + calledNames.length + '味，仓里登记了' +
        stockNames.length + '味；菜单用到、仓里还没登记的有' +
        missingNames.length + '味' +
        (missingNames.length
          ? '：' + missingNames.slice(0, ASSET387_PARAMS.gapNameCap).join('、') +
            (missingNames.length > ASSET387_PARAMS.gapNameCap
              ? '等，其余照样是缺口' : '')
          : '') +
        (missingPacking.length
          ? '；其中包装消耗' + missingPacking.length +
            '件另算，不算食材味' : '') +
        (recipeUse.unresolved
          ? '；另有' + recipeUse.unresolved +
            '处配方没写清味名或用量，没算进调用' : '') +
        (recipeUse.truncated ||
            stockNames.length >= ASSET387_PARAMS.rowCap
          ? '；账上行数多，这回只翻了前' + ASSET387_PARAMS.rowCap +
            '行，其余没摆进来' : '') +
        '。缺口只摆出来看，不在这册里补账。',
    };
  }
  var planText = '主库初期' + ASSET387_PLAN.mainLow + '到' +
    ASSET387_PLAN.mainHigh + '种、单店' + ASSET387_PLAN.storeLow + '到' +
    ASSET387_PLAN.storeHigh + '种，都是规划参考，不是现账已经建好的数；' +
    '眼下只是抽样登记了' + ASSET387_SAMPLE.length +
    '味典型食材，不冒充整库建好，门店照自家菜单按需调用。';
  var packingCount = ASSET387_SAMPLE.filter(function (x) {
    return x.cat === 'packing';
  }).length;
  return {
    key: 'tracksample', name: '十二赛道食材抽样',
    tracks: tracks, sampleCount: ASSET387_SAMPLE.length,
    packingCount: packingCount,
    foodCount: ASSET387_SAMPLE.length - packingCount,
    sharedCount: shared.length,
    sharedNames: shared.map(function (s) { return s.name; }),
    planText: planText, gap: gap,
    text: '十二个赛道各抽几味典型食材登记进食材册，共' +
      ASSET387_SAMPLE.length + '件，其中包装消耗' + packingCount +
      '件另算、不算食材味；' + shared.length +
      '味多条赛道共用，只登记一件、一个编号，不按赛道重复建。' + planText +
      (gap ? gap.text
        : '仓账或菜单还没对上，门店菜单调用与缺口暂缺，不编数。'),
  };
}

/* ---------- 一屏总览（只看不落键） ---------- */
var _a387SelBook = null; /* 眼前选的哪一册，只记这一屏 */
function asset387View(selKey) {
  var books = asset387Books();
  var sample = asset387TrackSample();
  var tabs = books.map(function (b) {
    return { key: b.key, name: b.name, registered: b.registered,
      status: b.status };
  }).concat([{ key: sample.key, name: sample.name,
    registered: sample.sampleCount, status: 'registered' }]);
  var want = selKey !== undefined ? selKey : _a387SelBook;
  var sel = null;
  books.forEach(function (b) { if (b.key === want) sel = b; });
  var selSample = want === sample.key;
  if (!sel && !selSample) sel = books[0];
  var registered = 0, known = 0, partialBooks = [];
  books.forEach(function (b) {
    if (b.registered !== null) registered += b.registered;
    known += b.knownCount;
    if (b.status === 'partial') partialBooks.push(b.name);
  });
  var check = asset387Validate(
    books.reduce(function (acc, b) {
      b.entries.forEach(function (e) {
        if (e.id) acc.push({ id: e.id, bookKey: b.key });
      });
      return acc;
    }, []));
  var day = _a387Day();
  return {
    books: books, sample: sample, tabs: tabs,
    selected: selSample ? null : sel, selectedSample: selSample,
    registered: registered, knownCount: known, check: check,
    dateText: day !== null ? '册子核对到' + _a387Date(day) + '。' : '',
    partialBooks: partialBooks,
    text: '食材、环境、道具三册逐件登记' +
      (partialBooks.length
        ? '，对上的册共登记' + registered + '件样子；' +
          partialBooks.join('、') +
          '只对上一截，那几册登记件数暂缺、不算进这个数'
        : '，共登记' + registered + '件样子') +
      '；眼下能照账数清' + known + '件。' +
      '同一件多处摆、多条赛道共用，还是同一编号。' +
      (partialBooks.length ? '' : '九册到此每册都有逐件登记。'),
    checkText: check.total
      ? (check.ok
        ? '已摆出的' + check.total +
          '件编号逐个对过，没有重号、没有对错册的' +
          (partialBooks.length ? '；没对上的那几册还不能算核对齐。' : '。')
        : '编号有对不上的，先别照这册取用。')
      : '编号无从对起，先不说对得上。',
  };
}
function asset387CardHTML(selKey) {
  var v = asset387View(selKey);
  var html = '<div class="asset387-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    (v.partialBooks.length
      ? '总册剩下三册逐件登记中，' + v.partialBooks.join('、') +
        '还没对上、件数暂缺；十二个赛道的典型食材先抽样登记，菜单调用的缺口只摆出来看。'
      : '总册剩下三册这回逐件登记进来；十二个赛道的典型食材先抽样登记，菜单调用的缺口只摆出来看。') +
    (v.dateText ? _a387Esc(v.dateText) : '') + '</div>';
  html += '<div style="margin:6px 0">' + _a387Esc(v.text) + '</div>';
  html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">';
  v.tabs.forEach(function (b) {
    var on = v.selectedSample ? b.key === 'tracksample'
      : (v.selected && b.key === v.selected.key);
    html += '<button type="button" data-a387-book="' + _a387Esc(b.key) + '"' +
      ' style="min-height:44px;padding:6px 12px;border-radius:10px;cursor:pointer;' +
      'border:1px solid rgba(128,128,128,.45);background:' +
      (on ? 'rgba(201,162,75,.28)' : 'transparent') + ';color:inherit">' +
      _a387Esc(b.name) + ' ' +
      (b.registered === null ? '暂缺'
        : b.registered + (b.key === 'tracksample' ? '件抽样' : '件')) +
      '</button>';
  });
  html += '</div>';
  if (v.selectedSample) {
    var sample = v.sample;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">十二赛道食材抽样</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a387Esc(sample.text) + '</div>';
    sample.tracks.forEach(function (t) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a387Esc(t.name) +
        '赛道</span> <span style="opacity:.75;font-size:12px">抽样登记' +
        t.sampleCount + '味</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        t.names.map(_a387Esc).join(' · ') + '</div>';
      html += '</div>';
    });
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '多条赛道共用的' + sample.sharedCount + '味：' +
      sample.sharedNames.map(_a387Esc).join('、') +
      '，每味只登记一件、一个编号。</div>';
    html += '</div>';
  } else if (v.selected) {
    var sel = v.selected;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">' + _a387Esc(sel.name) +
      ' · 主要照' + _a387Esc(sel.tierName) + '做</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a387Esc(sel.desc) + '</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a387Esc(sel.reuse) + ' ' + _a387Esc(sel.countText) + '</div>';
    sel.entries.slice(0, ASSET387_PARAMS.entryShowCap).forEach(function (e) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a387Esc(e.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _a387Esc(e.catName) + ' · ' + _a387Esc(e.tierName) + ' · ' +
        _a387Esc(e.idText) + '</span></div>';
      if (e.desc) {
        html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
          _a387Esc(e.desc) + '</div>';
      }
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a387Esc(e.countText) +
        (e.note ? _a387Esc(e.note) : '') + '</div>';
      if (e.examples.length) {
        html += '<div style="opacity:.75;font-size:12px">账上点得到：' +
          e.examples.map(_a387Esc).join(' · ') + '</div>';
      }
      html += '</div>';
    });
    if (sel.entries.length > ASSET387_PARAMS.entryShowCap) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '这一册先摆' + ASSET387_PARAMS.entryShowCap + '件，其余' +
        (sel.entries.length - ASSET387_PARAMS.entryShowCap) +
        '件照编号在册，不在这张卡里逐件摆。</div>';
    }
    html += '</div>';
  }
  html += '<div style="opacity:.85;font-size:12px;margin-top:8px">' +
    _a387Esc(v.checkText) + '</div>';
  html += '</div>';
  return html;
}
function asset387Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-a387-book]').forEach(function (b) {
    if (b._a387Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._a387Bound = true;
    b.addEventListener('click', function () {
      _a387SelBook = String(b.getAttribute('data-a387-book') || '');
      if (typeof rerender === 'function') rerender();
      else if (root) {
        root.innerHTML = asset387CardHTML();
        asset387Bind(root);
      }
    });
  });
}
function asset387Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>食材、环境、道具三册与十二赛道食材抽样</h4>' +
    '<div id="asset387CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#asset387CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = asset387CardHTML();
    asset387Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 物件总册第四步结束 v3.87 ================= */
