/* ================= 物件总册第五十三步（sandbox/asset452.js）v4.52 =================
 * 建模/系统组：九册到 v3.92 已逐册逐件登记齐、复用核
 * 对过五轮、食材抽样登记了前四十九批一千七百六十六味（另包装九件不算味），这一步不再
 * 新开册，做两件事：一是把九册复用核对再深化一小步，
 * 二是食材赛道专属抽样登记第五十批。规矩照旧：每样东西
 * 一个编号（xw-<册码>-<类>-<名>-<序号>），编号定了不
 * 改名、不重用；精度照旧分近看细致、中景清楚、远看简
 * 洁三档；同一件东西多处摆、换个颜色换身衣裳、多条赛
 * 道共用，还是同一件、同一编号，不重复做、不重复存。
 * 纯看样子的一册不带经营数值：各册原有的造价、舒适
 * 分、仓里量、配方用量一律不带进这张卡、不进任何账，
 * 核对时只认名字、编号、样子细致程度和眼下账上点不点得到。
 * 本文件只读现账、只派生描述，一分钱不动、不落任何键：
 *   ① 复用核对深化：照上一轮的规矩再核对五十批乘
 *      十二赛道六百格（编号、册码、重号、同名、
 *      样子细致程度、赛道引用、格内编号/同名/末段/
 *      类段/单位/说明/赛道清单/名称写法/序号连续性/
 *      册码段/名段/复用说法/说明批次与典型食材与赛
 *      道与抽样与共用与顺序与句首句尾整句标点字数/
 *      编号名段长度/名称字数/共用赛道数/编号总长/编号连字符段数/首段记号/末段序号位数/名段小写字母/类段小写字母/册码段小写字母/册码段长度/类段长度/首段长度/段间无空段/全段小写/末段纯数字/首段纯小写字母/编号连字符个数/编号字符/编号首尾无连字符/编号无连续连字符/编号无空格/编号无下划线），
 *      这回再多核两样：格内编号无空格（编号里没
 *      有空格）与格内编号无下划线（编号里没有下划
 *      线），对不上或编号暂缺的单列清单只摆出来核
 *      对、不擅自改号；没对上的册格内编号无空格与编号无下划线数不到，明说暂缺。缺格与不足三味的格列补录清
 *      单只摆出来待补、不擅自登记；同名多件分清同一
 *      册重复还是跨册两件；账上点得到与只登记样子按
 *      册分开列。哪一册的登记还没对上就明说暂缺，不
 *      拿零冒充核对过。各件眼下多少不相加成经营结
 *      论，总览只报登记了多少件样子、几册核对齐了；
 *   ② 食材抽样第五十批：照十二个赛道各自的食材方向，每
 *      条赛道再抽三味典型食材登记进食材册，与前四十九批
 *      一千七百六十六味（另包装九件）不重名。同一味多条赛道共用（酸菜白肉锅底盘、韩式辣炒鱿鱼盘、
 *      海盐焦糖千层杯这些）只登记一件、一个统一编号，册上
 *      写清哪几条赛道共用，不按赛道重复建、不简单相
 *      加。现账里已经登记过这一味的（仓里建了档或菜
 *      单真用到），就是同一件、沿用原编号，不再新编
 *      一个号重复登记；前四十九批已登记的更不重复登记。
 *   ③ 抽样只是抽样：主库一千五百到三千种、单店八十到
 *      一百二十种都是规划参考，明说不是现账已经建好的
 *      数，五十批抽样加起来也不冒充整库建好，门店照自家
 *      菜单按需调用。门店按菜单调用几味、仓里登记几
 *      味、菜单用到仓里还没登记几味，缺口只读摆出来
 *      看，不在这册里补账、不改仓里量。
 * 只看不落键，选哪一页细看只记在眼前这一屏，关掉就
 * 忘，所以没有存档键、也不用读档接线。文案只写游戏
 * 世界里的事，界面上叫「食材册添新味 · 第五十批」，日子一律写年月日。
 * 集成（集成组）：
 *   - 拼入顺序：排在 asset451.js 之后即可（前面几册的
 *     登记在场时收齐核对，不在也不报错，缺的那几册明
 *     说暂缺）；仓账与菜单配方守卫读取。拼版清单加本
 *     文件一块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 挂载建议：总部总览仿 asset452 加独立容器
 *       var _asset452Box = document.createElement('div');
 *       _asset452Box.id = 'asset452Box'; B.appendChild(_asset452Box);
 *       try { if (typeof asset452Mount === 'function') asset452Mount(_asset452Box); } catch (e) {}
 *     点哪一页就在卡里展开细看，无其他按钮；
 *   - 无存档键、无读档接线：全部现账现派生，旧档照常开。
 * 函数名查重：asset452 / ASSET452 / _a452 前缀在 sandbox
 * 内无重名（2026-12-19 grep 核过）。 */
var ASSET452_PARAMS = {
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
var ASSET452_BOOKS = [
  { key: 'character', code: 'chr', name: '人物册', tierName: '近看细致',
    desc: '店里干活的人、总部办公的人、店门口的街坊、跑单的骑手和进店的客人。',
    reuse: '同一副样子多处摆只登记一件：换围裙颜色、换外套还是同一编号。' },
  { key: 'food', code: 'fod', name: '食材册', tierName: '近看细致',
    desc: '仓里建了档的、菜单真用到的，还有十二个赛道逐批添进来的典型食材。',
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
var _a452TierNames = ['近看细致', '中景清楚', '远看简洁'];

/* ---------- 十二赛道与抽样第五十批 ----------
 * 赛道方向照食材档案规格：第五十批每条赛道再补三味典
 * 型食材，与前四十九批一千七百六十六味（另包装九件）不重名、不重号。tracks 写这味哪几条赛道共
 * 用，共用的只登记一件。cat 是通用六类（肉类蛋白/蔬
 * 菜菌菇/面食主食/调味辅料/咖啡饮品/包装消耗）的编
 * 号类名，catName 是人话名。 */
var ASSET452_TRACKS = [
  { key: 'hotpot', name: '火锅' }, { key: 'bbq', name: '烧烤' },
  { key: 'chinese', name: '中餐' }, { key: 'western', name: '西餐' },
  { key: 'japanese', name: '日料' }, { key: 'korean', name: '韩餐' },
  { key: 'coffee', name: '咖啡' }, { key: 'dessert', name: '甜品' },
  { key: 'bakery', name: '烘焙' }, { key: 'burger', name: '汉堡炸鸡' },
  { key: 'tea', name: '茶饮' }, { key: 'fastfood', name: '中式快餐' },
];
var _a452CatNames = {
  protein: '肉类蛋白', veg: '蔬菜菌菇', staple: '面食主食',
  seasoning: '调味辅料', drink: '咖啡饮品', packing: '包装消耗',
  misc: '其他食材',
};
var ASSET452_SAMPLE = [
  /* 火锅：酸菜白肉锅底盘、现切牛板腱盘、手工鲜虾云吞盘 */
  { slug: 'sourcabbageporkbase', name: '酸菜白肉锅底盘', cat: 'seasoning',
    tracks: ['hotpot', 'chinese'] },
  { slug: 'freshbeefbladeplate', name: '现切牛板腱盘', cat: 'protein',
    tracks: ['hotpot'] },
  { slug: 'freshshrimpwonton', name: '手工鲜虾云吞盘', cat: 'protein',
    tracks: ['hotpot', 'chinese'] },
  /* 烧烤：炭烤黑椒牛肉串、炭烤玉米芝士串、炭烤辣白菜五花串 */
  { slug: 'blackpepperbeefskewer', name: '炭烤黑椒牛肉串', cat: 'protein',
    tracks: ['bbq', 'chinese'] },
  { slug: 'corncheeseskewer', name: '炭烤玉米芝士串', cat: 'veg',
    tracks: ['bbq'] },
  { slug: 'kimchiporkbellyskewer', name: '炭烤辣白菜五花串', cat: 'protein',
    tracks: ['bbq', 'korean'] },
  /* 中餐：糖醋排骨盘、清炒西兰花盘、凉拌裙带菜盘 */
  { slug: 'sweetandsourribplate', name: '糖醋排骨盘', cat: 'protein',
    tracks: ['chinese', 'fastfood'] },
  { slug: 'stirfriedbroccoliplate', name: '清炒西兰花盘', cat: 'veg',
    tracks: ['chinese'] },
  { slug: 'wakamesaladplate', name: '凉拌裙带菜盘', cat: 'veg',
    tracks: ['chinese', 'fastfood'] },
  /* 西餐：罗勒青酱虾仁意面盘、香煎鸡胸藜麦盘、芝士焗蘑菇盅 */
  { slug: 'basilpestoshrimppasta', name: '罗勒青酱虾仁意面盘', cat: 'staple',
    tracks: ['western'] },
  { slug: 'chickenquinoaplate', name: '香煎鸡胸藜麦盘', cat: 'protein',
    tracks: ['western', 'japanese'] },
  { slug: 'cheesemushroomcup', name: '芝士焗蘑菇盅', cat: 'veg',
    tracks: ['western', 'chinese'] },
  /* 日料：蓝鳍金枪鱼寿司盘、日式姜烧猪肉饭盒、日式南瓜浓汤盅 */
  { slug: 'bluefintunasushi', name: '蓝鳍金枪鱼寿司盘', cat: 'protein',
    tracks: ['japanese'] },
  { slug: 'shogayakiporkbox', name: '日式姜烧猪肉饭盒', cat: 'staple',
    tracks: ['japanese', 'fastfood'] },
  { slug: 'pumpkinsoupcup', name: '日式南瓜浓汤盅', cat: 'veg',
    tracks: ['japanese', 'chinese'] },
  /* 韩餐：韩式辣炒鱿鱼盘、韩式冷面盒、韩式豆腐大酱汤盅 */
  { slug: 'koreanspicysquid', name: '韩式辣炒鱿鱼盘', cat: 'protein',
    tracks: ['korean', 'fastfood'] },
  { slug: 'koreancoldnoodlebox', name: '韩式冷面盒', cat: 'staple',
    tracks: ['korean'] },
  { slug: 'doenjangtofusoup', name: '韩式豆腐大酱汤盅', cat: 'protein',
    tracks: ['korean', 'chinese'] },
  /* 咖啡：香水柠檬美式咖啡、茉莉清茶拿铁咖啡、榛果冰拿铁咖啡 */
  { slug: 'perfumelemonamericano', name: '香水柠檬美式咖啡', cat: 'drink',
    tracks: ['coffee', 'tea'] },
  { slug: 'jasminetealattecoffee', name: '茉莉清茶拿铁咖啡', cat: 'drink',
    tracks: ['coffee', 'tea'] },
  { slug: 'hazelnuticedlatte', name: '榛果冰拿铁咖啡', cat: 'drink',
    tracks: ['coffee'] },
  /* 甜品：海盐焦糖千层杯、抹茶巴斯克蛋糕杯、荔枝玫瑰冻杯 */
  { slug: 'seasaltcaramelcrepe', name: '海盐焦糖千层杯', cat: 'staple',
    tracks: ['dessert', 'bakery'] },
  { slug: 'matchabasquecheesecake', name: '抹茶巴斯克蛋糕杯', cat: 'staple',
    tracks: ['dessert', 'coffee'] },
  { slug: 'lycheerosejellycup', name: '荔枝玫瑰冻杯', cat: 'staple',
    tracks: ['dessert', 'tea'] },
  /* 烘焙：蔓越莓司康饼、肉松海苔面包卷、明太子法棍面包 */
  { slug: 'cranberrysconebun', name: '蔓越莓司康饼', cat: 'staple',
    tracks: ['bakery', 'coffee'] },
  { slug: 'porkflossseaweedroll', name: '肉松海苔面包卷', cat: 'staple',
    tracks: ['bakery'] },
  { slug: 'mentaikobaguettebun', name: '明太子法棍面包', cat: 'staple',
    tracks: ['bakery', 'coffee'] },
  /* 汉堡炸鸡：三层芝士牛肉堡、香辣炸鸡柳拼盘、培根蘑菇牛肉堡 */
  { slug: 'triplecheesebeefburger', name: '三层芝士牛肉堡', cat: 'staple',
    tracks: ['burger'] },
  { slug: 'spicychickenstrips', name: '香辣炸鸡柳拼盘', cat: 'protein',
    tracks: ['burger', 'chinese'] },
  { slug: 'baconmushroombeefburger', name: '培根蘑菇牛肉堡', cat: 'staple',
    tracks: ['burger', 'western'] },
  /* 茶饮：葡萄柚茉莉茶杯、蜜桃乌龙茶冻杯、黑糖珍珠奶茶杯 */
  { slug: 'grapefruitjasminetea', name: '葡萄柚茉莉茶杯', cat: 'drink',
    tracks: ['tea', 'dessert'] },
  { slug: 'peachoolongjellycup', name: '蜜桃乌龙茶冻杯', cat: 'drink',
    tracks: ['tea'] },
  { slug: 'brownsugarbubbletea', name: '黑糖珍珠奶茶杯', cat: 'drink',
    tracks: ['tea'] },
  /* 中式快餐：咖喱土豆牛肉盖饭、青椒鸡蛋盖饭、板栗焖鸡盖饭 */
  { slug: 'currypotatobeefrice', name: '咖喱土豆牛肉盖饭', cat: 'staple',
    tracks: ['fastfood', 'chinese'] },
  { slug: 'pepperedeggbowlrice', name: '青椒鸡蛋盖饭', cat: 'staple',
    tracks: ['fastfood'] },
  { slug: 'chestnutchickenrice', name: '板栗焖鸡盖饭', cat: 'staple',
    tracks: ['fastfood', 'chinese'] },
];
/* 规划参考（不是行业标准、不是现账已有）：主库与单店
 * 规模照食材档案规格，卡上明说是规划。 */
var ASSET452_PLAN = {
  mainLow: 1500, mainHigh: 3000, storeLow: 80, storeHigh: 120,
};

/* ---------- 小工具 ---------- */
function _a452Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _a452Obj(v) {
  return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
}
function _a452Arr(v) { return Array.isArray(v) ? v : null; }
function _a452BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 只窥视原格：账不在、形状不对就回 null 明说暂缺，绝不调
 * 会清洗会补种子会落键的入口，不报错、不编数。 */
function _a452State() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state &&
        typeof GAME.state === 'object' && !Array.isArray(GAME.state)) {
      return GAME.state;
    }
  } catch (e) {}
  return null;
}
function _a452Day() {
  var st = _a452State();
  var d = st && st.time ? +st.time.day : NaN;
  return (isFinite(d) && d >= 1 && d <= 100000) ? Math.floor(d) : null;
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _a452Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _a452Seg(raw) {
  var s = String(raw == null ? '' : raw).toLowerCase()
    .replace(/[^a-z0-9]/g, '').slice(0, 24);
  if (!s || !/^[a-z]/.test(s)) return null;
  return s;
}
function _a452MakeId(code, cat, name, seen) {
  var c = _a452Seg(cat), n = _a452Seg(name);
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
function _a452TrackName(key) {
  var hit = '';
  ASSET452_TRACKS.forEach(function (t) { if (t.key === key) hit = t.name; });
  return hit;
}
function _a452BookOf(key) {
  var hit = null;
  ASSET452_BOOKS.forEach(function (b) { if (b.key === key) hit = b; });
  return hit;
}
/* 品种别名归一：与上一册同一口径——面粉（高筋）就是
 * 高筋面粉，五花肉（冷鲜）就是五花肉。去重、缺口、
 * 同名核对都照归一后的名字对。 */
var _a452Alias = {
  '面粉（高筋）': '高筋面粉', '面粉（低筋）': '低筋面粉',
  '面粉（中筋）': '中筋面粉', '辣椒（干）': '干辣椒',
  '食用油（大豆）': '大豆油',
};
function _a452NormName(name) {
  var s = String(name == null ? '' : name).trim().replace(/\s+/g, '');
  if (!s) return '';
  if (_a452Alias[s]) return _a452Alias[s];
  var t = s.replace(/[（(][^）)]*[）)]$/, '')
    .replace(/\d+(\.\d+)?(kg|g|ml|l|斤|克|千克|升|毫升|个|枚|包|袋|箱|瓶|盒|件|套|只|条|块)装?$/i, '')
    .replace(/(整箱|整包|散装|袋装|盒装|瓶装)$/, '');
  return t || s;
}
function _a452CatOf(name) {
  var n = String(name || '');
  if (/纸杯|餐盒|包装|封口|竹签|吸管|杯盖|滤纸/.test(n)) return 'packing';
  return 'misc';
}

/* ---------- 编号校验（照总册规矩，九册册码都认） ---------- */
function asset452IdCheck(id, bookKey) {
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
function asset452Validate(rows) {
  var list = rows;
  if (!Array.isArray(list)) {
    list = [];
    asset452Books().forEach(function (b) {
      b.entries.forEach(function (e) {
        list.push({ id: e.id || null, bookKey: b.key, name: e.name });
      });
    });
  }
  var seen = Object.create(null), bad = [], dup = [];
  list.forEach(function (row) {
    var id = row && typeof row === 'object' ? row.id : row;
    var bookKey = row && typeof row === 'object' ? row.bookKey : undefined;
    if (!asset452IdCheck(id, bookKey)) { bad.push(String(id)); return; }
    if (seen[id]) dup.push(id);
    seen[id] = true;
  });
  return { ok: !bad.length && !dup.length, total: list.length,
    bad: bad, dup: dup };
}

/* ---------- 现账窥视：仓账、菜单配方（只认味名） ---------- */
function _a452StockNames(st) {
  var items = st && _a452Obj(st.inventory) ? _a452Arr(st.inventory.items) : null;
  if (!items) return null;
  var seen = Object.create(null), out = [];
  out.truncated = items.length > ASSET452_PARAMS.rowCap;
  items.slice(0, ASSET452_PARAMS.rowCap).forEach(function (row) {
    var name = null;
    if (Array.isArray(row)) name = row[0];
    else if (_a452Obj(row)) name = row.name;
    if (typeof name !== 'string' || !name.trim()) return;
    name = _a452NormName(name.trim().slice(0, 40));
    if (!name || _a452BadId(name) || seen[name]) return;
    seen[name] = true;
    out.push(name);
  });
  return out;
}
function _a452RecipeUse(st) {
  var dishes = st && _a452Obj(st.dishes) ? st.dishes : null;
  if (!dishes || !_a452Arr(dishes.menu) || !_a452Arr(dishes.library)) return null;
  var byId = Object.create(null);
  var truncated = dishes.library.length > ASSET452_PARAMS.rowCap ||
    dishes.menu.length > ASSET452_PARAMS.rowCap;
  dishes.library.slice(0, ASSET452_PARAMS.rowCap).forEach(function (d) {
    if (_a452Obj(d) && !_a452BadId(d.id)) byId[String(d.id)] = d;
  });
  var byInv = Object.create(null), dishCount = 0, unresolved = 0;
  dishes.menu.slice(0, ASSET452_PARAMS.rowCap).forEach(function (id) {
    var dish = byId[String(id)];
    if (!dish || !_a452Arr(dish.recipe)) { unresolved++; return; }
    dishCount++;
    if (dish.recipe.length > 200) truncated = true;
    dish.recipe.slice(0, 200).forEach(function (r) {
      if (!_a452Obj(r) || typeof r.inv !== 'string' || !r.inv.trim()) {
        unresolved++; return;
      }
      var qty = +r.qty;
      if (!isFinite(qty) || !(qty > 0)) { unresolved++; return; }
      var inv = _a452NormName(r.inv.trim().slice(0, 40));
      if (!inv || _a452BadId(inv)) { unresolved++; return; }
      var a = byInv[inv] || (byInv[inv] = { dishes: [] });
      var dName = String(dish.name || '在售菜').slice(0, 40);
      if (a.dishes.indexOf(dName) < 0) a.dishes.push(dName);
    });
  });
  return { byInv: byInv, dishCount: dishCount,
    unresolved: unresolved, truncated: truncated };
}
/* ---------- 收齐九册登记（只带样子的事，不带经营数值） ---------- */
function _a452CleanEntry(book, e) {
  if (!_a452Obj(e)) return null;
  var name = typeof e.name === 'string' && e.name.trim()
    ? e.name.trim().slice(0, 40) : '';
  if (!name || _a452BadId(name)) return null;
  var count = (typeof e.count === 'number' && isFinite(e.count) && e.count >= 0)
    ? Math.min(1000000, e.count) : null;
  return {
    id: typeof e.id === 'string' && e.id ? e.id.slice(0, 200) : null,
    bookKey: book.key, name: name,
    catName: typeof e.catName === 'string' && e.catName
      ? e.catName.slice(0, 20) : book.name.replace(/册$/, ''),
    tierName: typeof e.tierName === 'string' ? e.tierName.slice(0, 20) : '',
    unit: typeof e.unit === 'string' && e.unit ? e.unit.slice(0, 8) : '件',
    desc: typeof e.desc === 'string' ? e.desc.slice(0, 80) : '',
    reuse: typeof e.reuse === 'string' && e.reuse
      ? e.reuse.slice(0, 120) : book.reuse,
    count: count,
    countText: typeof e.countText === 'string' && e.countText &&
        !/(造价|舒适|仓里量|用量|价格|成本|利润|营收|\d)/.test(e.countText)
      ? e.countText.slice(0, 160) : '眼下多少暂缺，不编数。',
    examples: _a452Arr(e.examples)
      ? e.examples.filter(function (x) { return typeof x === 'string'; })
        .slice(0, ASSET452_PARAMS.cardNameCap)
        .map(function (x) { return x.slice(0, 40); })
      : [],
    tracks: _a452Arr(e.tracks)
      ? e.tracks.filter(function (x) { return typeof x === 'string'; })
        .slice(0, 24).map(function (x) { return x.slice(0, 20); })
      : [],
    sample: e.sample === true,
    batch: (e.batch === 1 || e.batch === 2 || e.batch === 3 || e.batch === 4 || e.batch === 5 || e.batch === 6 || e.batch === 7 || e.batch === 8 || e.batch === 9 || e.batch === 10 || e.batch === 11 || e.batch === 12 || e.batch === 13 || e.batch === 14 || e.batch === 15 || e.batch === 16 || e.batch === 17 || e.batch === 18 || e.batch === 19 || e.batch === 20 || e.batch === 21 || e.batch === 22 || e.batch === 23 || e.batch === 24 || e.batch === 25 || e.batch === 26 || e.batch === 27 || e.batch === 28 || e.batch === 29 || e.batch === 30 || e.batch === 31 || e.batch === 32 || e.batch === 33 || e.batch === 34 || e.batch === 35 || e.batch === 36 || e.batch === 37 || e.batch === 38 || e.batch === 39 || e.batch === 40 || e.batch === 41 || e.batch === 42 || e.batch === 43 || e.batch === 44 || e.batch === 45 || e.batch === 46 || e.batch === 47 || e.batch === 48 || e.batch === 49) ? e.batch : 0,
    idOk: false, idText: '',
  };
}
function _a452Gather() {
  var got = Object.create(null); /* bookKey -> {entries, status} */
  var take = function (fn) {
    var rows = null;
    try { rows = fn(); } catch (e) { rows = null; }
    if (!Array.isArray(rows)) return;
    rows.slice(0, 32).forEach(function (row) {
      if (!_a452Obj(row) || !_a452BookOf(row.key)) return;
      /* v4.13深查：上一版某册没对上（missing/空册）时往前补，
       * 不被空册占位挡住。 */
      if (got[row.key] && got[row.key].status !== 'missing' &&
          got[row.key].entries.length) return;
      if (!Array.isArray(row.entries)) return;
      var book = _a452BookOf(row.key);
      var sliced = row.entries.slice(0, ASSET452_PARAMS.rowCap);
      var cleaned = sliced
        .map(function (e) { return _a452CleanEntry(book, e); })
        .filter(Boolean);
      got[row.key] = {
        status: (row.entries.length > ASSET452_PARAMS.rowCap ||
            cleaned.length < sliced.length)
          ? 'partial'
          : typeof row.status === 'string' ? row.status : 'registered',
        entries: cleaned,
      };
    });
  };
  /* 先收上一轮核对齐的九册（含前四十九批食材），哪册没对
   * 上再往前几册补，补不到的明说暂缺。收齐就停，不再往
   * 前翻，免得一层层重复收同一批册子越翻越慢。 */
  try { if (typeof asset451Books === 'function') take(asset451Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length &&
      Object.keys(got).every(function (k) {
        return got[k].status !== 'missing' && got[k].entries.length;
      })) return got;
  try { if (typeof asset450Books === 'function') take(asset450Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset448Books === 'function') take(asset448Books); } catch (e) {}
  try { if (typeof asset447Books === 'function') take(asset447Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset446Books === 'function') take(asset446Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset444Books === 'function') take(asset444Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset443Books === 'function') take(asset443Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset439Books === 'function') take(asset439Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset438Books === 'function') take(asset438Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset436Books === 'function') take(asset436Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset435Books === 'function') take(asset435Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset434Books === 'function') take(asset434Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset431Books === 'function') take(asset431Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset430Books === 'function') take(asset430Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset428Books === 'function') take(asset428Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset427Books === 'function') take(asset427Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset426Books === 'function') take(asset426Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset424Books === 'function') take(asset424Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset423Books === 'function') take(asset423Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset422Books === 'function') take(asset422Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset420Books === 'function') take(asset420Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset419Books === 'function') take(asset419Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset418Books === 'function') take(asset418Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset416Books === 'function') take(asset416Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset415Books === 'function') take(asset415Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset414Books === 'function') take(asset414Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset415Books === 'function') take(asset415Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset411Books === 'function') take(asset411Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset410Books === 'function') take(asset410Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset408Books === 'function') take(asset408Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset407Books === 'function') take(asset407Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset406Books === 'function') take(asset406Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset404Books === 'function') take(asset404Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset403Books === 'function') take(asset403Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset402Books === 'function') take(asset402Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset400Books === 'function') take(asset400Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset399Books === 'function') take(asset399Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset398Books === 'function') take(asset398Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset396Books === 'function') take(asset396Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset395Books === 'function') take(asset395Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset394Books === 'function') take(asset394Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset392Books === 'function') take(asset392Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset391Books === 'function') take(asset391Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset390Books === 'function') take(asset390Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset388Books === 'function') take(asset388Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset387Books === 'function') take(asset387Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset386Books === 'function') take(asset386Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  try { if (typeof asset384Books === 'function') take(asset384Books); } catch (e) {}
  if (Object.keys(got).length >= ASSET452_BOOKS.length) return got;
  return got;
}
/* 前四十九批抽样合计几件：上一轮的抽样页在场时照它数，
 * 不在明说暂缺，不凭记忆报一千七百七十五件。 */
function _a452PrevBatchCount() {
  try {
    if (typeof asset451TrackSample49 === 'function') {
      var s = asset451TrackSample49();
      if (s && typeof s.cumulativeCount === 'number' &&
          isFinite(s.cumulativeCount) && s.cumulativeCount >= 0) {
        return Math.floor(s.cumulativeCount);
      }
    }
  } catch (e) {}
  return null;
}

/* ---------- 第五十批登记：与已登记的同名就是同一件 ---------- */
/* 收齐九册只算一遍：总部一屏里几张卡、核对与抽样页
 * 反复要同一份册子，照现账样子记一份复用；现账变了
 * （日子、门店、仓账、菜单任一变）就重算，不拿旧册
 * 冒充眼下。 */
var _a452CollectCache = null;
function _a452Collect() {
  var st = _a452State();
  var key = null;
  try {
    key = JSON.stringify([st && st.time ? st.time.day : null,
      st && st.stores ? st.stores.list : null,
      st && st.inventory ? st.inventory.items : null,
      st && st.dishes ? [st.dishes.menu, st.dishes.library] : null,
      (function () {
        try {
          var _pb451 = typeof asset451Books === 'function'
            ? asset451Books() : null;
          return _pb451 ? _pb451.map(function (b) {
            return [b.key, b.status, (b.entries || []).map(
              function (e) { return e.id + '|' + e.name; })];
          }) : null;
        } catch (e) { return null; }
      })()]);
  } catch (e) { key = null; }
  if (key != null && _a452CollectCache && _a452CollectCache.key === key) {
    return _a452CollectCache.val;
  }
  var val = _a452CollectFresh();
  if (key != null) _a452CollectCache = { key: key, val: val };
  return val;
}
function _a452CollectFresh() {
  var st = _a452State();
  var stockNames = _a452StockNames(st);
  var recipeUse = _a452RecipeUse(st);
  var stockSet = Object.create(null), calledSet = Object.create(null);
  (stockNames || []).forEach(function (n) { stockSet[n] = true; });
  if (recipeUse) {
    Object.keys(recipeUse.byInv).forEach(function (n) { calledSet[n] = true; });
  }
  var got = _a452Gather();
  var seenIds = Object.create(null);
  Object.keys(got).forEach(function (k) {
    got[k].entries.forEach(function (e) { if (e.id) seenIds[e.id] = true; });
  });
  var foodBook = _a452BookOf('food');
  var foodEntries = got.food ? got.food.entries.slice() : [];
  var foodByName = Object.create(null);
  foodEntries.forEach(function (e) {
    var nk = _a452NormName(e.name);
    var cur = foodByName[nk];
    /* 同名多件统一优先序：抽样登记的先于现账的、
     * 批次早的先于晚的，三张卡认同一件。 */
    if (!cur || (e.sample && !cur.sample) ||
        (e.sample && cur.sample &&
          (e.batch || 1) < (cur.batch || 1))) foodByName[nk] = e;
    if (e.unit === '味') e.count = null;
  });
  /* 同一味食材跨卡同一编号：不管哪一批抽样登记的，
   * 现账那件都照抽样编号（抽样已登记的沿用原编号
   * 优先），三张卡统一这一优先序。 */
  var otherSamples = [
      (typeof ASSET387_SAMPLE !== 'undefined' ? ASSET387_SAMPLE : null),
      (typeof ASSET388_SAMPLE !== 'undefined' ? ASSET388_SAMPLE : null),
      (typeof ASSET390_SAMPLE !== 'undefined' ? ASSET390_SAMPLE : null),
      (typeof ASSET391_SAMPLE !== 'undefined' ? ASSET391_SAMPLE : null),
      (typeof ASSET392_SAMPLE !== 'undefined' ? ASSET392_SAMPLE : null),
      (typeof ASSET394_SAMPLE !== 'undefined' ? ASSET394_SAMPLE : null),
      (typeof ASSET395_SAMPLE !== 'undefined' ? ASSET395_SAMPLE : null),
      (typeof ASSET396_SAMPLE !== 'undefined' ? ASSET396_SAMPLE : null),
      (typeof ASSET398_SAMPLE !== 'undefined' ? ASSET398_SAMPLE : null),
      (typeof ASSET399_SAMPLE !== 'undefined' ? ASSET399_SAMPLE : null),
      (typeof ASSET400_SAMPLE !== 'undefined' ? ASSET400_SAMPLE : null),
      (typeof ASSET402_SAMPLE !== 'undefined' ? ASSET402_SAMPLE : null),
      (typeof ASSET403_SAMPLE !== 'undefined' ? ASSET403_SAMPLE : null),
      (typeof ASSET404_SAMPLE !== 'undefined' ? ASSET404_SAMPLE : null),
      (typeof ASSET406_SAMPLE !== 'undefined' ? ASSET406_SAMPLE : null),
      (typeof ASSET407_SAMPLE !== 'undefined' ? ASSET407_SAMPLE : null),
      (typeof ASSET408_SAMPLE !== 'undefined' ? ASSET408_SAMPLE : null),
      (typeof ASSET410_SAMPLE !== 'undefined' ? ASSET410_SAMPLE : null),
      (typeof ASSET411_SAMPLE !== 'undefined' ? ASSET411_SAMPLE : null),
      (typeof ASSET412_SAMPLE !== 'undefined' ? ASSET412_SAMPLE : null),
      (typeof ASSET414_SAMPLE !== 'undefined' ? ASSET414_SAMPLE : null),
      (typeof ASSET415_SAMPLE !== 'undefined' ? ASSET415_SAMPLE : null),
      (typeof ASSET416_SAMPLE !== 'undefined' ? ASSET416_SAMPLE : null),
      (typeof ASSET418_SAMPLE !== 'undefined' ? ASSET418_SAMPLE : null),
      (typeof ASSET419_SAMPLE !== 'undefined' ? ASSET419_SAMPLE : null),
      (typeof ASSET420_SAMPLE !== 'undefined' ? ASSET420_SAMPLE : null),
      (typeof ASSET422_SAMPLE !== 'undefined' ? ASSET422_SAMPLE : null),
      (typeof ASSET423_SAMPLE !== 'undefined' ? ASSET423_SAMPLE : null),
      (typeof ASSET424_SAMPLE !== 'undefined' ? ASSET424_SAMPLE : null),
      (typeof ASSET426_SAMPLE !== 'undefined' ? ASSET426_SAMPLE : null),
      (typeof ASSET427_SAMPLE !== 'undefined' ? ASSET427_SAMPLE : null),
      (typeof ASSET428_SAMPLE !== 'undefined' ? ASSET428_SAMPLE : null),
      (typeof ASSET430_SAMPLE !== 'undefined' ? ASSET430_SAMPLE : null),
      (typeof ASSET431_SAMPLE !== 'undefined' ? ASSET431_SAMPLE : null),
      (typeof ASSET432_SAMPLE !== 'undefined' ? ASSET432_SAMPLE : null),
      (typeof ASSET434_SAMPLE !== 'undefined' ? ASSET434_SAMPLE : null),
      (typeof ASSET435_SAMPLE !== 'undefined' ? ASSET435_SAMPLE : null),
      (typeof ASSET436_SAMPLE !== 'undefined' ? ASSET436_SAMPLE : null),
      (typeof ASSET438_SAMPLE !== 'undefined' ? ASSET438_SAMPLE : null),
      (typeof ASSET439_SAMPLE !== 'undefined' ? ASSET439_SAMPLE : null),
      (typeof ASSET443_SAMPLE !== 'undefined' ? ASSET443_SAMPLE : null),
      (typeof ASSET444_SAMPLE !== 'undefined' ? ASSET444_SAMPLE : null),
      (typeof ASSET446_SAMPLE !== 'undefined' ? ASSET446_SAMPLE : null),
      (typeof ASSET447_SAMPLE !== 'undefined' ? ASSET447_SAMPLE : null),
      (typeof ASSET448_SAMPLE !== 'undefined' ? ASSET448_SAMPLE : null),
      (typeof ASSET450_SAMPLE !== 'undefined' ? ASSET450_SAMPLE : null),
      (typeof ASSET451_SAMPLE !== 'undefined' ? ASSET451_SAMPLE : null),
      (typeof ASSET452_SAMPLE !== 'undefined' ? ASSET452_SAMPLE : null)
  ];
  otherSamples.forEach(function (list) {
    if (!Array.isArray(list)) return;
    list.forEach(function (sm) {
      var e = foodByName[_a452NormName(sm.name)];
      if (!e || e.sample) return;
      var canon = 'xw-' + foodBook.code + '-' + sm.cat + '-' +
        sm.slug + '-001';
      if (e.id === canon) return;
      if (!seenIds[canon]) {
        if (e.id && !foodEntries.some(function (x) {
          return x !== e && x.id === e.id;
        })) delete seenIds[e.id];
        e.id = canon; seenIds[canon] = true;
      } else {
        var nid = _a452MakeId(foodBook.code, sm.cat, sm.slug, seenIds);
        if (nid) e.id = nid;
      }
    });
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
  var batch50 = [], mergedCount = 0, overlapPrev = 0;
  ASSET452_SAMPLE.forEach(function (s) {
    var trackNames = s.tracks.map(_a452TrackName).filter(Boolean);
    var stt = statusText(s.name);
    var old = foodByName[_a452NormName(s.name)] || null;
    if (old) {
      /* 现账或前四十九批已经登记过这一味：同一件、沿用原编
       * 号，第五十批只把赛道共用写清，不重复登记一件。 */
      mergedCount++;
      var wasPrev = !!(old.sample && (old.batch === 1 || old.batch === 2 || old.batch === 3 || old.batch === 4 || old.batch === 5 || old.batch === 6 || old.batch === 7 || old.batch === 8 || old.batch === 9 || old.batch === 10 || old.batch === 11 || old.batch === 12 || old.batch === 13 || old.batch === 14 || old.batch === 15 || old.batch === 16 || old.batch === 17 || old.batch === 18 || old.batch === 19 || old.batch === 20 || old.batch === 21 || old.batch === 22 || old.batch === 23 || old.batch === 24 || old.batch === 25 || old.batch === 26 || old.batch === 27 || old.batch === 28 || old.batch === 29 || old.batch === 30 || old.batch === 31 || old.batch === 32 || old.batch === 33 || old.batch === 34 || old.batch === 35 || old.batch === 36 || old.batch === 37 || old.batch === 38 || old.batch === 39 || old.batch === 40 || old.batch === 41 || old.batch === 42 || old.batch === 43 || old.batch === 44 || old.batch === 45 || old.batch === 46 || old.batch === 47 || old.batch === 48));
      if (wasPrev) overlapPrev++;
      trackNames.forEach(function (t) {
        if (old.tracks.indexOf(t) < 0) old.tracks.push(t);
      });
      /* 抽样编号照 slug 恒定，优先于现账照名字算的短号：
       * 合并后册上那件同步成第五十批抽样，类名与说法照
       * 抽样那味，不留现账旧样子。前四十九批已登记的沿用
       * 原编号与原批次。 */
      if (!wasPrev) {
        var canon = 'xw-' + foodBook.code + '-' + s.cat + '-' +
          s.slug + '-001';
        if (old.id !== canon && !seenIds[canon]) {
          if (old.id && !foodEntries.some(function (x) {
            return x !== old && x.id === old.id;
          })) delete seenIds[old.id];
          old.id = canon; seenIds[canon] = true;
        } else if (old.id !== canon) {
          var nid = _a452MakeId(foodBook.code, s.cat, s.slug, seenIds);
          if (nid) {
            if (old.id && !foodEntries.some(function (x) {
              return x !== old && x.id === old.id;
            })) delete seenIds[old.id];
            old.id = nid;
          }
        }
        old.sample = true; old.batch = 50;
        old.catName = _a452CatNames[s.cat] || '其他食材';
        old.tierName = foodBook.tierName; old.unit = '味';
        old.count = null;
        old.desc = '十二赛道抽样第五十批登记的典型食材，' +
          (trackNames.length > 1
            ? trackNames.join('、') + '赛道共用这一件。'
            : trackNames.join('、') + '赛道用的这一件。');
      }
      batch50.push({
        id: old.id, name: s.name, catName: _a452CatNames[s.cat] || '其他食材',
        tierName: foodBook.tierName, unit: '味', tracks: trackNames,
        merged: true, inStock: stt.inStock, called: stt.called,
        countText: '现账里已经登记过这一味，第五十批' +
          (wasPrev ? '沿用原编号' : '照抽样编号') +
          (old.id ? ' ' + old.id : '（编号暂缺）') +
          '，不重复登记。' + stt.text,
        examples: recipeUse && recipeUse.byInv[s.name]
          ? recipeUse.byInv[s.name].dishes.slice(0, ASSET452_PARAMS.cardNameCap)
          : [],
      });
      return;
    }
    var id = _a452MakeId(foodBook.code, s.cat, s.slug, seenIds);
    var e = {
      id: id, bookKey: 'food', name: s.name,
      catName: _a452CatNames[s.cat] || '其他食材',
      tierName: foodBook.tierName, unit: '味',
      desc: '十二赛道抽样第五十批登记的典型食材，' +
        (trackNames.length > 1
          ? trackNames.join('、') + '赛道共用这一件。'
          : trackNames.join('、') + '赛道用的这一件。'),
      reuse: foodBook.reuse,
      count: null,
      countText: stt.text,
      examples: recipeUse && recipeUse.byInv[s.name]
        ? recipeUse.byInv[s.name].dishes.slice(0, ASSET452_PARAMS.cardNameCap)
        : [],
      tracks: trackNames, sample: true, batch: 50, idOk: false, idText: '',
    };
    foodByName[_a452NormName(s.name)] = e;
    foodEntries.push(e);
    batch50.push({
      id: id, name: s.name, catName: e.catName,
      tierName: e.tierName, unit: '味', tracks: trackNames,
      merged: false, inStock: stt.inStock, called: stt.called,
      countText: stt.text, examples: e.examples,
    });
  });
  /* 九册成形：没对上的册登记数明说暂缺，不拿零冒充 */
  var books = ASSET452_BOOKS.map(function (book) {
    var entries, status;
    if (book.key === 'food') {
      entries = foodEntries;
      status = (got.food && got.food.status === 'registered' &&
          stockNames !== null && !stockNames.truncated &&
          recipeUse !== null && !recipeUse.truncated)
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
      e.idOk = !!e.id && !!asset452IdCheck(e.id, book.key);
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
    books: books, batch50: batch50, mergedCount: mergedCount,
    overlapPrev: overlapPrev,
    prevBatchCount: _a452PrevBatchCount(),
    stockNames: stockNames, recipeUse: recipeUse,
  };
}
function asset452Books() { return _a452Collect().books; }

/* ---------- 九册复用核对深化一小步 ---------- */
function _a452AuditOf(col) {
  var pool = [];
  col.books.forEach(function (b) {
    b.entries.forEach(function (e) { pool.push(e); });
  });
  var byId = Object.create(null), byName = Object.create(null);
  var bad = [], tierMissing = [], reuseProof = [], descMissing = [];
  var pointedCount = 0;
  var reuseTrackCount = 0, reusePlaceCount = 0;
  var foodBatchCounts = { batch1: 0, batch2: 0, batch3: 0, batch4: 0, batch5: 0, batch6: 0, batch7: 0, batch8: 0, batch9: 0, batch10: 0, batch11: 0, batch12: 0, batch13: 0, batch14: 0, batch15: 0, batch16: 0, batch17: 0, batch18: 0, batch19: 0, batch20: 0, batch21: 0, batch22: 0, batch23: 0, batch24: 0, batch25: 0, batch26: 0, batch27: 0, batch28: 0, batch29: 0, batch30: 0, batch31: 0, batch32: 0, batch33: 0, batch34: 0, batch35: 0, batch36: 0, batch37: 0, batch38: 0, batch39: 0, batch40: 0, batch41: 0, batch42: 0, batch43: 0, batch44: 0, batch45: 0, batch46: 0, batch47: 0, batch48: 0, batch49: 0, batch50: 0, sampleNoBatch: 0 };
  var tierCounts = { '近看细致': 0, '中景清楚': 0, '远看简洁': 0 };
  pool.forEach(function (e) {
    if (!e.id || !asset452IdCheck(e.id, e.bookKey)) {
      bad.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    }
    if (e.id && asset452IdCheck(e.id)) {
      /* 重号照编号本身数：同一编号摆进错册也算重号 */
      var row = byId[e.id] || (byId[e.id] = { id: e.id, count: 0, books: [] });
      row.count++;
      var bName = _a452BookOf(e.bookKey).name;
      if (row.books.indexOf(bName) < 0) row.books.push(bName);
    }
    var nk = e.bookKey === 'food' ? _a452NormName(e.name) : e.name;
    var nm = byName[nk] ||
      (byName[nk] = { name: nk, ids: [], books: [], perBook: Object.create(null) });
    if (e.id && nm.ids.indexOf(e.id) < 0) nm.ids.push(e.id);
    var bn = _a452BookOf(e.bookKey).name;
    if (nm.books.indexOf(bn) < 0) nm.books.push(bn);
    var pb = nm.perBook[e.bookKey] || (nm.perBook[e.bookKey] = []);
    if (e.id && pb.indexOf(e.id) < 0) pb.push(e.id);
    if (!e.desc) descMissing.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    if (e.examples.length) pointedCount++;
    if (e.bookKey === 'food' && e.sample) {
      if (e.batch === 1) foodBatchCounts.batch1++;
      else if (e.batch === 2) foodBatchCounts.batch2++;
      else if (e.batch === 3) foodBatchCounts.batch3++;
      else if (e.batch === 4) foodBatchCounts.batch4++;
      else if (e.batch === 5) foodBatchCounts.batch5++;
      else if (e.batch === 6) foodBatchCounts.batch6++;
      else if (e.batch === 7) foodBatchCounts.batch7++;
      else if (e.batch === 8) foodBatchCounts.batch8++;
      else if (e.batch === 9) foodBatchCounts.batch9++;
      else if (e.batch === 10) foodBatchCounts.batch10++;
      else if (e.batch === 11) foodBatchCounts.batch11++;
      else if (e.batch === 12) foodBatchCounts.batch12++;
      else if (e.batch === 13) foodBatchCounts.batch13++;
      else if (e.batch === 14) foodBatchCounts.batch14++;
      else if (e.batch === 15) foodBatchCounts.batch15++;
      else if (e.batch === 16) foodBatchCounts.batch16++;
      else if (e.batch === 17) foodBatchCounts.batch17++;
      else if (e.batch === 18) foodBatchCounts.batch18++;
      else if (e.batch === 19) foodBatchCounts.batch19++;
      else if (e.batch === 20) foodBatchCounts.batch20++;
      else if (e.batch === 21) foodBatchCounts.batch21++;
      else if (e.batch === 22) foodBatchCounts.batch22++;
      else if (e.batch === 23) foodBatchCounts.batch23++;
      else if (e.batch === 24) foodBatchCounts.batch24++;
      else if (e.batch === 25) foodBatchCounts.batch25++;
      else if (e.batch === 26) foodBatchCounts.batch26++;
      else if (e.batch === 27) foodBatchCounts.batch27++;
      else if (e.batch === 28) foodBatchCounts.batch28++;
      else if (e.batch === 29) foodBatchCounts.batch29++;
      else if (e.batch === 30) foodBatchCounts.batch30++;
      else if (e.batch === 31) foodBatchCounts.batch31++;
      else if (e.batch === 32) foodBatchCounts.batch32++;
      else if (e.batch === 33) foodBatchCounts.batch33++;
      else if (e.batch === 34) foodBatchCounts.batch34++;
      else if (e.batch === 35) foodBatchCounts.batch35++;
      else if (e.batch === 36) foodBatchCounts.batch36++;
      else if (e.batch === 37) foodBatchCounts.batch37++;
      else if (e.batch === 38) foodBatchCounts.batch38++;
      else if (e.batch === 39) foodBatchCounts.batch39++;
      else if (e.batch === 40) foodBatchCounts.batch40++;
      else if (e.batch === 41) foodBatchCounts.batch41++;
      else if (e.batch === 42) foodBatchCounts.batch42++;
      else if (e.batch === 43) foodBatchCounts.batch43++;
      else if (e.batch === 44) foodBatchCounts.batch44++;
      else if (e.batch === 45) foodBatchCounts.batch45++;
      else if (e.batch === 46) foodBatchCounts.batch46++;
      else if (e.batch === 47) foodBatchCounts.batch47++;
      else if (e.batch === 48) foodBatchCounts.batch48++;
      else if (e.batch === 49) foodBatchCounts.batch49++;
      else if (e.batch === 50) foodBatchCounts.batch50++;
      else foodBatchCounts.sampleNoBatch++;
    }
    if (_a452TierNames.indexOf(e.tierName) >= 0) tierCounts[e.tierName]++;
    else tierMissing.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    if (e.tracks.length > 1) reuseTrackCount++;
    if (e.unit !== '味' && e.count !== null && e.count >= 2) reusePlaceCount++;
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
  /* 编号末段同名却分属不同册：多半是两件，摆出来核对 */
  var bySeg = Object.create(null);
  pool.forEach(function (e) {
    var p = e.id && asset452IdCheck(e.id);
    if (!p) return;
    var seg = bySeg[p.name] ||
      (bySeg[p.name] = { segment: p.name, ids: [], books: [] });
    if (seg.ids.indexOf(e.id) < 0) seg.ids.push(e.id);
    var bn2 = _a452BookOf(e.bookKey).name;
    if (seg.books.indexOf(bn2) < 0) seg.books.push(bn2);
  });
  var segmentConflicts = Object.keys(bySeg)
    .map(function (k) { return bySeg[k]; })
    .filter(function (r) { return r.books.length > 1; });
  /* 册间引用完整性：食材件写明的赛道须是十二赛道里
   * 的，写了册上没有的赛道、抽样件没写赛道，都是引
   * 用对不上；编号末段跨册同名是册与册之间的引用组。
   * 没对上的册引用数不到，清单只算已摆出的件。 */
  var trackNameSet = Object.create(null);
  ASSET452_TRACKS.forEach(function (t) { trackNameSet[t.name] = true; });
  var refTrackCount = 0, refDangling = [], sampleNoTrack = [];
  pool.forEach(function (e) {
    e.tracks.forEach(function (t) {
      refTrackCount++;
      if (!trackNameSet[t]) {
        refDangling.push({ id: e.id, bookKey: e.bookKey,
          name: e.name, track: t });
      }
    });
    if (e.bookKey === 'food' && e.sample && !e.tracks.length) {
      sampleNoTrack.push({ id: e.id, bookKey: e.bookKey, name: e.name });
    }
  });
  /* 编号连续性缺口：同一编号前段（册码-类-名）下序号
   * 从 001 起逐个对，缺的序号按册列清单。缺号可能是
   * 退下的件、编号不重用，只摆出来核对，不擅自补号。 */
  var byPrefix = Object.create(null);
  pool.forEach(function (e) {
    var p = e.id && asset452IdCheck(e.id, e.bookKey);
    if (!p) return;
    var prefix = 'xw-' + p.code + '-' + p.cat + '-' + p.name;
    var row = byPrefix[prefix] || (byPrefix[prefix] = {
      prefix: prefix, bookKey: e.bookKey, name: e.name, seqs: [] });
    if (row.seqs.indexOf(p.seq) < 0) row.seqs.push(p.seq);
  });
  var padSeq = function (n) { return ('00' + n).slice(-3); };
  var seqGaps = Object.keys(byPrefix)
    .map(function (k) {
      var r = byPrefix[k];
      var seqs = r.seqs.slice().sort(function (a, b) { return a - b; });
      var missing = [];
      for (var i = 1; i <= seqs[seqs.length - 1]; i++) {
        if (seqs.indexOf(i) < 0) missing.push(padSeq(i));
      }
      return { prefix: r.prefix, bookKey: r.bookKey,
        bookName: _a452BookOf(r.bookKey).name, name: r.name,
        present: seqs.map(padSeq), missing: missing };
    })
    .filter(function (r) { return r.missing.length; });
  var seqGapTotal = seqGaps.reduce(function (n, r) {
    return n + r.missing.length;
  }, 0);
  var seqGapsByBook = ASSET452_BOOKS.map(function (book) {
    var gaps = seqGaps.filter(function (r) {
      return r.bookKey === book.key;
    });
    return { key: book.key, name: book.name,
      groupCount: gaps.length,
      gapCount: gaps.reduce(function (n, r) {
        return n + r.missing.length;
      }, 0),
      names: gaps.slice(0, ASSET452_PARAMS.listNameCap)
        .map(function (r) { return r.name; }) };
  }).filter(function (r) { return r.groupCount > 0; });
  /* 第十三步再深一层：五十批乘十二赛道六百格逐格核
   * 对——每格登记几味逐格数，缺格与不足三味的格列
   * 补录清单、差几味写清，只摆出来待补、不擅自登记；
   * 每格再复核格内编号：格内重号、编号暂缺或对不
   * 上、同一编号前段序号在格内断号的单列清单。没对
   * 上的册补录与格内编号都数不到，明说暂缺，不拿已
   * 摆出的格冒充全部核对过。只数登记，不带经营数值。 */
  var batchTrackCells = [], batchTrackMissing = [];
  for (var _bt = 1; _bt <= 50; _bt++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var n = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _bt &&
          e.tracks.indexOf(tr.name) >= 0;
      }).length;
      batchTrackCells.push({ batch: _bt, track: tr.name, count: n });
      if (!n) batchTrackMissing.push({ batch: _bt, track: tr.name });
    });
  }

  var batchTrackRefill = [], batchTrackRefillNeed = 0;
  var cellIdIssues = [], cellIdChecked = 0;
  for (var _cb = 1; _cb <= 50; _cb++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cell = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _cb &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      if (cell.length < 3) {
        batchTrackRefill.push({ batch: _cb, track: tr.name,
          count: cell.length, need: 3 - cell.length });
        batchTrackRefillNeed += 3 - cell.length;
      }
      cellIdChecked += cell.length;
      var seenCell = Object.create(null), dupCell = 0;
      var missingCell = 0, badCell = 0, byCellPrefix = Object.create(null);
      cell.forEach(function (e) {
        if (!e.id) { missingCell++; return; }
        if (seenCell[e.id]) dupCell++;
        seenCell[e.id] = true;
        var pp = asset452IdCheck(e.id, 'food');
        if (!pp) { badCell++; return; }
        var pre = 'xw-' + pp.code + '-' + pp.cat + '-' + pp.name;
        var sq = byCellPrefix[pre] ||
          (byCellPrefix[pre] = { name: e.name, seqs: [] });
        if (sq.seqs.indexOf(pp.seq) < 0) sq.seqs.push(pp.seq);
      });
      var seqBreaks = Object.keys(byCellPrefix)
        .map(function (k) { return byCellPrefix[k]; })
        .filter(function (r) {
          var sq2 = r.seqs.slice().sort(function (x, y) { return x - y; });
          for (var i2 = 1; i2 <= sq2[sq2.length - 1]; i2++) {
            if (sq2.indexOf(i2) < 0) return true;
          }
          return false;
        })
        .map(function (r) { return r.name; });
      if (dupCell || missingCell || badCell || seqBreaks.length) {
        cellIdIssues.push({ batch: _cb, track: tr.name,
          count: cell.length,
          distinctIdCount: Object.keys(seenCell).length,
          dupIdCount: dupCell, missingIdCount: missingCell,
          badIdCount: badCell, seqBreakNames: seqBreaks });
      }
    });
  }
  /* 第十三步再深一层：四十八批逐批看十二赛道覆盖齐没有，
   * 每批哪几条赛道一味都没有单列；六百格再复核
   * 格内同名——同一格里同名多件是重复登记的苗头，单
   * 列清单只摆出来核对、不擅自合并。没对上的册覆盖与
   * 格内同名都数不到，明说暂缺。只数登记，不带数值。 */
  var batchCoverage = [];
  for (var _bc = 1; _bc <= 50; _bc++) {
    var _cov = [], _missT = [];
    ASSET452_TRACKS.forEach(function (tr) {
      var has = pool.some(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _bc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      if (has) _cov.push(tr.name); else _missT.push(tr.name);
    });
    batchCoverage.push({ batch: _bc, trackCount: _cov.length,
      missingTracks: _missT });
  }
  var batchCoverageGap = batchCoverage.filter(function (r) {
    return r.missingTracks.length;
  });
  var cellNameIssues = [], cellNameChecked = 0;
  for (var _nc = 1; _nc <= 50; _nc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellN = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _nc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellNameChecked += cellN.length;
      var seenN = Object.create(null), dupN = [];
      cellN.forEach(function (e) {
        var nk2 = _a452NormName(e.name);
        if (seenN[nk2] && dupN.indexOf(nk2) < 0) dupN.push(nk2);
        seenN[nk2] = true;
      });
      if (dupN.length) {
        cellNameIssues.push({ batch: _nc, track: tr.name,
          count: cellN.length, dupNames: dupN });
      }
    });
  }
  /* 第十三步再深一层：五十批乘十二赛道六百格逐格
   * 复核格内编号末段同名——同一格里编号末段同名多件
   * 单列清单只摆出来核对、不擅自合并。没对上的册格
   * 内末段同名数不到，明说暂缺。只数登记，不带数值。 */
  var cellTailIssues = [], cellTailChecked = 0;
  for (var _tc = 1; _tc <= 50; _tc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellT = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _tc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellTailChecked += cellT.length;
      var seenT = Object.create(null), dupT = [];
      cellT.forEach(function (e) {
        var ppT = e.id ? asset452IdCheck(e.id, 'food') : null;
        if (!ppT) return;
        if (seenT[ppT.name] && dupT.indexOf(ppT.name) < 0) dupT.push(ppT.name);
        seenT[ppT.name] = true;
      });
      if (dupT.length) {
        cellTailIssues.push({ batch: _tc, track: tr.name,
          count: cellT.length, dupTails: dupT });
      }
    });
  }
  /* 第十四步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号类段与册上类名——册上类名写明了
   * 却与编号里的类段对不上（编号写蔬菜菌菇、册上写
   * 肉类蛋白这类），单列清单只摆出来核对、不擅自改名
   * 改号；类名没写明的不算对不上。没对上的册格内类
   * 名数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellCatIssues = [], cellCatChecked = 0;
  var _catNameSet = Object.create(null);
  Object.keys(_a452CatNames).forEach(function (k) {
    _catNameSet[_a452CatNames[k]] = k;
  });
  for (var _cc = 1; _cc <= 50; _cc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellC = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _cc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellCatChecked += cellC.length;
      var badCat = [];
      cellC.forEach(function (e) {
        var ppC = e.id ? asset452IdCheck(e.id, 'food') : null;
        if (!ppC || !_catNameSet[e.catName]) return;
        if (_catNameSet[e.catName] !== ppC.cat &&
            badCat.indexOf(e.name) < 0) badCat.push(e.name);
      });
      if (badCat.length) {
        cellCatIssues.push({ batch: _cc, track: tr.name,
          count: cellC.length, badCatNames: badCat });
      }
    });
  }
  /* 第十五步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内登记单位——抽样食材一味一件，册上单
   * 位写成份、件这类不是「味」的单列清单只摆出来核
   * 对、不擅自改单位。没对上的册格内单位数不到，明
   * 说暂缺。只数登记，不带经营数值。 */
  var cellUnitIssues = [], cellUnitChecked = 0;
  for (var _uc = 1; _uc <= 50; _uc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellU = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _uc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellUnitChecked += cellU.length;
      var badUnit = [];
      cellU.forEach(function (e) {
        if (e.unit !== '味' && badUnit.indexOf(e.name) < 0) {
          badUnit.push(e.name);
        }
      });
      if (badUnit.length) {
        cellUnitIssues.push({ batch: _uc, track: tr.name,
          count: cellU.length, badUnitNames: badUnit });
      }
    });
  }
  /* 第十六步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子细致程度——食材册照近看细致做，格内精
   * 度档没写明或写成中景清楚、远看简洁这类别的档的
   * 单列清单只摆出来核对、不擅自改样子细致程度。没对上的册格
   * 内样子细致程度数不到，明说暂缺。只数登记，不带数值。 */
  var cellTierIssues = [], cellTierChecked = 0;
  for (var _gc = 1; _gc <= 50; _gc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellG = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _gc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellTierChecked += cellG.length;
      var badTier = [];
      cellG.forEach(function (e) {
        if (e.tierName !== '近看细致' && badTier.indexOf(e.name) < 0) {
          badTier.push(e.name);
        }
      });
      if (badTier.length) {
        cellTierIssues.push({ batch: _gc, track: tr.name,
          count: cellG.length, badTierNames: badTier });
      }
    });
  }
  /* 第十七步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明——抽样食材样子说明没写明
   * 的单列清单只摆出来核对、不擅自补写。没对上的册
   * 格内样子说明数不到，明说暂缺。只数登记，不带数值。 */
  var cellDescIssues = [], cellDescChecked = 0;
  for (var _dc = 1; _dc <= 50; _dc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellD = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescChecked += cellD.length;
      var badDesc = [];
      cellD.forEach(function (e) {
        if (!e.desc && badDesc.indexOf(e.name) < 0) {
          badDesc.push(e.name);
        }
      });
      if (badDesc.length) {
        cellDescIssues.push({ batch: _dc, track: tr.name,
          count: cellD.length, badDescNames: badDesc });
      }
    });
  }
  /* 第十八步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内赛道清单——同一味赛道清单里同一赛道
   * 重复写、或写了十二赛道之外的赛道的单列清单只摆
   * 出来核对、不擅自改赛道清单。没对上的册格内赛道
   * 清单数不到，明说暂缺。只数登记，不带数值。 */
  var cellTrackIssues = [], cellTrackChecked = 0;
  var _trackNames432 = ASSET452_TRACKS.map(function (t) { return t.name; });
  for (var _kc = 1; _kc <= 50; _kc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellK = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _kc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellTrackChecked += cellK.length;
      var badTrack = [];
      cellK.forEach(function (e) {
        var seenTr = Object.create(null), bad = false;
        e.tracks.forEach(function (tn) {
          if (seenTr[tn] || _trackNames432.indexOf(tn) < 0) bad = true;
          seenTr[tn] = true;
        });
        if (bad && badTrack.indexOf(e.name) < 0) badTrack.push(e.name);
      });
      if (badTrack.length) {
        cellTrackIssues.push({ batch: _kc, track: tr.name,
          count: cellK.length, badTrackNames: badTrack });
      }
    });
  }
  /* 赛道写的是册上没有的、或压根没写赛道的抽样件，
   * 进不了任何一格：也计入这一层对不上的清单，不
   * 能因为没进格就报格内赛道清单都对得上。 */
  var _orphanTrack432 = Object.create(null);
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample) return;
    var hasKnown = e.tracks.some(function (tn) {
      return _trackNames432.indexOf(tn) >= 0;
    });
    if (hasKnown) return;
    cellTrackChecked++;
    var trackTxt = e.tracks.length
      ? e.tracks.join('、') : '（没写赛道）';
    var oKey = (e.batch || 0) + '|' + trackTxt;
    var oRow = _orphanTrack432[oKey] ||
      (_orphanTrack432[oKey] = { batch: e.batch || 0,
        track: trackTxt, count: 0, badTrackNames: [] });
    oRow.count++;
    if (oRow.badTrackNames.indexOf(e.name) < 0) {
      oRow.badTrackNames.push(e.name);
    }
  });
  Object.keys(_orphanTrack432)
    .map(function (k) { return _orphanTrack432[k]; })
    .sort(function (a, b) {
      return a.batch - b.batch ||
        (a.track < b.track ? -1 : a.track > b.track ? 1 : 0);
    })
    .forEach(function (r) { cellTrackIssues.push(r); });
  /* 第十九步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内名称写法——册上名字带规格或包装后缀
   * （括号规格、重量、整箱散装这类）、照本名对不上
   * 的单列清单只摆出来核对、不擅自改名；照本名登记
   * 的不算对不上。没对上的册格内名称写法数不到，明
   * 说暂缺。只数登记，不带经营数值。 */
  var cellNameFormIssues = [], cellNameFormChecked = 0;
  for (var _fc = 1; _fc <= 50; _fc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellF = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _fc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellNameFormChecked += cellF.length;
      var badNameForm = [];
      cellF.forEach(function (e) {
        if (_a452NormName(e.name) !== e.name &&
            badNameForm.indexOf(e.name) < 0) {
          badNameForm.push(e.name);
        }
      });
      if (badNameForm.length) {
        cellNameFormIssues.push({ batch: _fc, track: tr.name,
          count: cellF.length, badNameFormNames: badNameForm });
      }
    });
  }
  /* 第二十步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号序号连续性——同一编号前段下序号
   * 从001起逐个对，缺号的、缺的是哪几个序号单列清
   * 单只摆出来核对、不擅自补号；缺号可能是退下的件、
   * 编号不重用。没对上的册格内序号连续性数不到，明
   * 说暂缺。只数登记，不带经营数值。 */
  var cellSeqGapIssues = [], cellSeqGapChecked = 0, cellSeqGapTotal = 0;
  var cellSeqBadIdTotal = 0;
  for (var _qc = 1; _qc <= 50; _qc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellQ = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _qc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellSeqGapChecked += cellQ.length;
      var byQPrefix = Object.create(null);
      var badSeqId = [];
      cellQ.forEach(function (e) {
        var ppQ = e.id ? asset452IdCheck(e.id, 'food') : null;
        if (!ppQ) {
          /* 没编号或编号对不上的，序号无从对起，也计入
           * 这一层对不上的清单，不报无缺号。 */
          cellSeqBadIdTotal++;
          if (badSeqId.indexOf(e.name) < 0) badSeqId.push(e.name);
          return;
        }
        var preQ = 'xw-' + ppQ.code + '-' + ppQ.cat + '-' + ppQ.name;
        var rowQ = byQPrefix[preQ] ||
          (byQPrefix[preQ] = { name: e.name, seqs: [] });
        if (rowQ.seqs.indexOf(ppQ.seq) < 0) rowQ.seqs.push(ppQ.seq);
      });
      var gapRowsQ = Object.keys(byQPrefix)
        .map(function (k) { return byQPrefix[k]; })
        .map(function (r) {
          var seqsQ = r.seqs.slice().sort(function (x, y) { return x - y; });
          var missingQ = [];
          for (var iQ = 1; iQ <= seqsQ[seqsQ.length - 1]; iQ++) {
            if (seqsQ.indexOf(iQ) < 0) missingQ.push(padSeq(iQ));
          }
          return { name: r.name, present: seqsQ.map(padSeq),
            missing: missingQ };
        })
        .filter(function (r) { return r.missing.length; });
      if (gapRowsQ.length || badSeqId.length) {
        cellSeqGapTotal += gapRowsQ.reduce(function (nQ, r) {
          return nQ + r.missing.length;
        }, 0);
        cellSeqGapIssues.push({ batch: _qc, track: tr.name,
          count: cellQ.length,
          gapNames: gapRowsQ.map(function (r) { return r.name; }),
          gaps: gapRowsQ, badIdNames: badSeqId });
      }
    });
  }
  /* 第二十一步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号册码段——食材册的件编号册码段须
   * 是食材册码，写成别册册码、或编号暂缺对不上的单
   * 列清单只摆出来核对、不擅自改号。没对上的册格内
   * 册码段数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellCodeIssues = [], cellCodeChecked = 0, cellCodeBadTotal = 0;
  for (var _kc = 1; _kc <= 50; _kc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellK = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _kc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellCodeChecked += cellK.length;
      var badCode = [];
      cellK.forEach(function (e) {
        var ppK = e.id ? asset452IdCheck(e.id) : null;
        if (!ppK || ppK.code !== 'fod') {
          cellCodeBadTotal++;
          if (badCode.indexOf(e.name) < 0) badCode.push(e.name);
        }
      });
      if (badCode.length) {
        cellCodeIssues.push({ batch: _kc, track: tr.name,
          count: cellK.length, badCodeNames: badCode });
      }
    });
  }
  /* 第二十二步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号名段与册上名——这味登记时定的名
   * 段写在抽样册上，编号名段与它对不上、或编号暂缺
   * 对不上的单列清单只摆出来核对、不擅自改名改号。
   * 没对上的册格内名段数不到，明说暂缺。只数登记，
   * 不带经营数值。 */
  var slugByName = Object.create(null);
  [ASSET452_SAMPLE,
      (typeof ASSET387_SAMPLE !== 'undefined' ? ASSET387_SAMPLE : null),
      (typeof ASSET388_SAMPLE !== 'undefined' ? ASSET388_SAMPLE : null),
      (typeof ASSET390_SAMPLE !== 'undefined' ? ASSET390_SAMPLE : null),
      (typeof ASSET391_SAMPLE !== 'undefined' ? ASSET391_SAMPLE : null),
      (typeof ASSET392_SAMPLE !== 'undefined' ? ASSET392_SAMPLE : null),
      (typeof ASSET394_SAMPLE !== 'undefined' ? ASSET394_SAMPLE : null),
      (typeof ASSET395_SAMPLE !== 'undefined' ? ASSET395_SAMPLE : null),
      (typeof ASSET396_SAMPLE !== 'undefined' ? ASSET396_SAMPLE : null),
      (typeof ASSET398_SAMPLE !== 'undefined' ? ASSET398_SAMPLE : null),
      (typeof ASSET399_SAMPLE !== 'undefined' ? ASSET399_SAMPLE : null),
      (typeof ASSET400_SAMPLE !== 'undefined' ? ASSET400_SAMPLE : null),
      (typeof ASSET402_SAMPLE !== 'undefined' ? ASSET402_SAMPLE : null),
      (typeof ASSET403_SAMPLE !== 'undefined' ? ASSET403_SAMPLE : null),
      (typeof ASSET404_SAMPLE !== 'undefined' ? ASSET404_SAMPLE : null),
      (typeof ASSET406_SAMPLE !== 'undefined' ? ASSET406_SAMPLE : null),
      (typeof ASSET407_SAMPLE !== 'undefined' ? ASSET407_SAMPLE : null),
      (typeof ASSET408_SAMPLE !== 'undefined' ? ASSET408_SAMPLE : null),
      (typeof ASSET410_SAMPLE !== 'undefined' ? ASSET410_SAMPLE : null),
      (typeof ASSET411_SAMPLE !== 'undefined' ? ASSET411_SAMPLE : null),
      (typeof ASSET412_SAMPLE !== 'undefined' ? ASSET412_SAMPLE : null),
      (typeof ASSET414_SAMPLE !== 'undefined' ? ASSET414_SAMPLE : null),
      (typeof ASSET415_SAMPLE !== 'undefined' ? ASSET415_SAMPLE : null),
      (typeof ASSET416_SAMPLE !== 'undefined' ? ASSET416_SAMPLE : null),
      (typeof ASSET418_SAMPLE !== 'undefined' ? ASSET418_SAMPLE : null),
      (typeof ASSET419_SAMPLE !== 'undefined' ? ASSET419_SAMPLE : null),
      (typeof ASSET420_SAMPLE !== 'undefined' ? ASSET420_SAMPLE : null),
      (typeof ASSET422_SAMPLE !== 'undefined' ? ASSET422_SAMPLE : null),
      (typeof ASSET423_SAMPLE !== 'undefined' ? ASSET423_SAMPLE : null),
      (typeof ASSET424_SAMPLE !== 'undefined' ? ASSET424_SAMPLE : null),
      (typeof ASSET426_SAMPLE !== 'undefined' ? ASSET426_SAMPLE : null),
      (typeof ASSET427_SAMPLE !== 'undefined' ? ASSET427_SAMPLE : null),
      (typeof ASSET428_SAMPLE !== 'undefined' ? ASSET428_SAMPLE : null),
      (typeof ASSET430_SAMPLE !== 'undefined' ? ASSET430_SAMPLE : null),
      (typeof ASSET431_SAMPLE !== 'undefined' ? ASSET431_SAMPLE : null),
      (typeof ASSET432_SAMPLE !== 'undefined' ? ASSET432_SAMPLE : null),
      (typeof ASSET434_SAMPLE !== 'undefined' ? ASSET434_SAMPLE : null),
      (typeof ASSET435_SAMPLE !== 'undefined' ? ASSET435_SAMPLE : null),
      (typeof ASSET436_SAMPLE !== 'undefined' ? ASSET436_SAMPLE : null),
      (typeof ASSET438_SAMPLE !== 'undefined' ? ASSET438_SAMPLE : null),
      (typeof ASSET439_SAMPLE !== 'undefined' ? ASSET439_SAMPLE : null),
      (typeof ASSET443_SAMPLE !== 'undefined' ? ASSET443_SAMPLE : null),
      (typeof ASSET444_SAMPLE !== 'undefined' ? ASSET444_SAMPLE : null),
      (typeof ASSET446_SAMPLE !== 'undefined' ? ASSET446_SAMPLE : null),
      (typeof ASSET447_SAMPLE !== 'undefined' ? ASSET447_SAMPLE : null),
      (typeof ASSET448_SAMPLE !== 'undefined' ? ASSET448_SAMPLE : null),
      (typeof ASSET450_SAMPLE !== 'undefined' ? ASSET450_SAMPLE : null),
      (typeof ASSET451_SAMPLE !== 'undefined' ? ASSET451_SAMPLE : null),
      (typeof ASSET452_SAMPLE !== 'undefined' ? ASSET452_SAMPLE : null)
  ].forEach(function (list) {
    if (!Array.isArray(list)) return;
    list.forEach(function (sm) {
      if (sm && typeof sm.name === 'string' && typeof sm.slug === 'string' &&
          !slugByName[_a452NormName(sm.name)]) {
        slugByName[_a452NormName(sm.name)] = sm.slug;
      }
    });
  });
  var cellSlugIssues = [], cellSlugChecked = 0, cellSlugBadTotal = 0;
  for (var _sc = 1; _sc <= 50; _sc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellS = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _sc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellSlugChecked += cellS.length;
      var badSlug = [];
      cellS.forEach(function (e) {
        var ppS = e.id ? asset452IdCheck(e.id) : null;
        var wantSlug = slugByName[_a452NormName(e.name)];
        if (!ppS || (wantSlug && ppS.name !== wantSlug)) {
          cellSlugBadTotal++;
          if (badSlug.indexOf(e.name) < 0) badSlug.push(e.name);
        }
      });
      if (badSlug.length) {
        cellSlugIssues.push({ batch: _sc, track: tr.name,
          count: cellS.length, badSlugNames: badSlug });
      }
    });
  }
  /* 第二十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内复用说法——同一味多条赛道共用、多
   * 家店调用只登记一件、同一编号，复用说法没写明只
   * 登记一件或同一编号的单列清单只摆出来核对、不擅
   * 自改说法。没对上的册格内复用说法数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellReuseIssues = [], cellReuseChecked = 0, cellReuseBadTotal = 0;
  for (var _rc = 1; _rc <= 50; _rc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellR = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _rc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellReuseChecked += cellR.length;
      var badReuse = [];
      cellR.forEach(function (e) {
        var reuseText = typeof e.reuse === 'string' ? e.reuse : '';
        if (reuseText.indexOf('只登记一件') < 0 ||
            reuseText.indexOf('同一编号') < 0) {
          cellReuseBadTotal++;
          if (badReuse.indexOf(e.name) < 0) badReuse.push(e.name);
        }
      });
      if (badReuse.length) {
        cellReuseIssues.push({ batch: _rc, track: tr.name,
          count: cellR.length, badReuseNames: badReuse });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明批次说法——样子说明里写的批
   * 次须与登记批次对得上（第一批说明里不写批次也算对
   * 得上），写错批次、或第二批起说明里没写批次的单列
   * 清单只摆出来核对、不擅自改说明。没对上的册格内样
   * 子说明批次说法数不到，明说暂缺。只数登记，不带数
   * 值。 */
  var _batchWord432 = ['', '第一批', '第二批', '第三批', '第四批',
    '第五批', '第六批', '第七批', '第八批', '第九批', '第十批',
    '第十一批', '第十二批', '第十三批', '第十四批', '第十五批',
    '第十六批', '第十七批', '第十八批', '第十九批', '第二十批',
    '第二十一批', '第二十二批', '第二十三批', '第二十四批', '第二十五批', '第二十六批', '第二十七批', '第二十八批', '第二十九批', '第三十批', '第三十一批', '第三十二批', '第三十三批', '第三十四批', '第三十五批', '第三十六批', '第三十七批', '第三十八批', '第三十九批', '第四十批', '第四十一批', '第四十二批', '第四十三批', '第四十四批', '第四十五批', '第四十六批', '第四十七批', '第四十八批', '第四十九批', '第五十批'];
  var cellBatchDescIssues = [], cellBatchDescChecked = 0;
  var cellBatchDescBadTotal = 0;
  for (var _bd = 1; _bd <= 50; _bd++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellBD = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _bd &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellBatchDescChecked += cellBD.length;
      var badBatchDesc = [];
      cellBD.forEach(function (e) {
        var descText = typeof e.desc === 'string' ? e.desc : '';
        var wantWord = _batchWord432[e.batch] || '';
        var okWord = e.batch === 1
          ? _batchWord432.slice(2).every(function (w) {
              return descText.indexOf(w) < 0;
            })
          : !!wantWord && descText.indexOf(wantWord) >= 0;
        if (!okWord) {
          cellBatchDescBadTotal++;
          if (badBatchDesc.indexOf(e.name) < 0) badBatchDesc.push(e.name);
        }
      });
      if (badBatchDesc.length) {
        cellBatchDescIssues.push({ batch: _bd, track: tr.name,
          count: cellBD.length, badBatchDescNames: badBatchDesc });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明典型食材说法——抽样登记的
   * 样子说明须写明典型食材，没写明的单列清单只摆
   * 出来核对、不擅自改说明。没对上的册格内样子说
   * 明典型食材说法数不到，明说暂缺。只数登记，不
   * 带经营数值。 */
  var cellDescKindIssues = [], cellDescKindChecked = 0;
  var cellDescKindBadTotal = 0;
  for (var _dk = 1; _dk <= 50; _dk++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDK = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dk &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescKindChecked += cellDK.length;
      var badDescKind = [];
      cellDK.forEach(function (e) {
        var descKindText = typeof e.desc === 'string' ? e.desc : '';
        if (descKindText.indexOf('典型食材') < 0) {
          cellDescKindBadTotal++;
          if (badDescKind.indexOf(e.name) < 0) badDescKind.push(e.name);
        }
      });
      if (badDescKind.length) {
        cellDescKindIssues.push({ batch: _dk, track: tr.name,
          count: cellDK.length, badDescKindNames: badDescKind });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明赛道说法——样子说明须写明
   * 哪几条赛道共用这一件、或单条赛道用的那条赛道，
   * 没写明、或写漏了共用赛道的单列清单只摆出来核
   * 对、不擅自改说明。没对上的册格内样子说明赛道说
   * 法数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellDescTrackIssues = [], cellDescTrackChecked = 0;
  var cellDescTrackBadTotal = 0;
  for (var _dt = 1; _dt <= 50; _dt++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDT = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dt &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescTrackChecked += cellDT.length;
      var badDescTrack = [];
      cellDT.forEach(function (e) {
        var descTrackText = typeof e.desc === 'string' ? e.desc : '';
        var formOk = e.tracks.length > 1
          ? descTrackText.indexOf('赛道共用这一件') >= 0
          : descTrackText.indexOf('赛道用的这一件') >= 0;
        var namesOk = e.tracks.every(function (t) {
          return descTrackText.indexOf(t) >= 0;
        });
        if (!formOk || !namesOk) {
          cellDescTrackBadTotal++;
          if (badDescTrack.indexOf(e.name) < 0) badDescTrack.push(e.name);
        }
      });
      if (badDescTrack.length) {
        cellDescTrackIssues.push({ batch: _dt, track: tr.name,
          count: cellDT.length, badDescTrackNames: badDescTrack });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号序号首件——抽样件是这一味首件登
   * 记，编号序号照001，序号不是001、或编号暂缺对不
   * 上的单列清单只摆出来核对、不擅自改号。没对上的
   * 册格内编号序号首件数不到，明说暂缺。只数登记，
   * 不带经营数值。 */
  var cellSeqOneIssues = [], cellSeqOneChecked = 0;
  var cellSeqOneBadTotal = 0;
  for (var _so = 1; _so <= 50; _so++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellSO = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _so &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellSeqOneChecked += cellSO.length;
      var badSeqOne = [];
      cellSO.forEach(function (e) {
        var pSO = e.id && asset452IdCheck(e.id, 'food');
        if (!pSO || pSO.seq !== 1) {
          cellSeqOneBadTotal++;
          if (badSeqOne.indexOf(e.name) < 0) badSeqOne.push(e.name);
        }
      });
      if (badSeqOne.length) {
        cellSeqOneIssues.push({ batch: _so, track: tr.name,
          count: cellSO.length, badSeqOneNames: badSeqOne });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明抽样说法——抽样登记的样
   * 子说明须写明是十二赛道抽样添进来的，没写明
   * 的单列清单只摆出来核对、不擅自改说明。没对
   * 上的册格内样子说明抽样说法数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellDescSampleIssues = [], cellDescSampleChecked = 0;
  var cellDescSampleBadTotal = 0;
  for (var _ds = 1; _ds <= 50; _ds++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDS = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _ds &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescSampleChecked += cellDS.length;
      var badDescSample = [];
      cellDS.forEach(function (e) {
        var descSampleText = typeof e.desc === 'string' ? e.desc : '';
        if (descSampleText.indexOf('十二赛道抽样') < 0) {
          cellDescSampleBadTotal++;
          if (badDescSample.indexOf(e.name) < 0) badDescSample.push(e.name);
        }
      });
      if (badDescSample.length) {
        cellDescSampleIssues.push({ batch: _ds, track: tr.name,
          count: cellDS.length, badDescSampleNames: badDescSample });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明共用说法——多条赛道共用的
   * 样子说明须写明赛道共用这一件，单条赛道用的须
   * 写明那条赛道用的这一件，写反或没写清的单列清
   * 单只摆出来核对、不擅自改说明。没对上的册格内
   * 样子说明共用说法数不到，明说暂缺。只数登记，
   * 不带经营数值。 */
  var cellDescShareIssues = [], cellDescShareChecked = 0;
  var cellDescShareBadTotal = 0;
  for (var _dh = 1; _dh <= 50; _dh++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDH = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dh &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescShareChecked += cellDH.length;
      var badDescShare = [];
      cellDH.forEach(function (e) {
        var descShareText = typeof e.desc === 'string' ? e.desc : '';
        var shareOk = e.tracks.length > 1
          ? descShareText.indexOf('赛道共用这一件') >= 0
          : e.tracks.length === 1 &&
            descShareText.indexOf('赛道用的这一件') >= 0 &&
            descShareText.indexOf('共用这一件') < 0;
        if (!shareOk) {
          cellDescShareBadTotal++;
          if (badDescShare.indexOf(e.name) < 0) badDescShare.push(e.name);
        }
      });
      if (badDescShare.length) {
        cellDescShareIssues.push({ batch: _dh, track: tr.name,
          count: cellDH.length, badDescShareNames: badDescShare });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明赛道顺序——样子说明里赛道写
   * 的先后须与册上赛道清单顺序对得上，写反顺序、或
   * 漏写赛道的单列清单只摆出来核对、不擅自改说明。
   * 没对上的册格内样子说明赛道顺序数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellDescTrackOrderIssues = [], cellDescTrackOrderChecked = 0;
  var cellDescTrackOrderBadTotal = 0;
  for (var _do = 1; _do <= 50; _do++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDO = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _do &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescTrackOrderChecked += cellDO.length;
      var badDescTrackOrder = [];
      cellDO.forEach(function (e) {
        var descOrderText = typeof e.desc === 'string' ? e.desc : '';
        var posOrder = -1, orderOk = true;
        e.tracks.forEach(function (t) {
          var atOrder = descOrderText.indexOf(t, posOrder + 1);
          if (atOrder < 0) orderOk = false;
          else posOrder = atOrder;
        });
        if (!orderOk) {
          cellDescTrackOrderBadTotal++;
          if (badDescTrackOrder.indexOf(e.name) < 0) {
            badDescTrackOrder.push(e.name);
          }
        }
      });
      if (badDescTrackOrder.length) {
        cellDescTrackOrderIssues.push({ batch: _do, track: tr.name,
          count: cellDO.length,
          badDescTrackOrderNames: badDescTrackOrder });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明句尾说法——样子说明须以
   * 「这一件。」收尾，没写清收尾的单列清单只摆出来
   * 核对、不擅自改说明。没对上的册格内样子说明句
   * 尾数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellDescEndingIssues = [], cellDescEndingChecked = 0;
  var cellDescEndingBadTotal = 0;
  for (var _de = 1; _de <= 50; _de++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDE = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _de &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescEndingChecked += cellDE.length;
      var badDescEnding = [];
      cellDE.forEach(function (e) {
        var descEndingText = typeof e.desc === 'string' ? e.desc : '';
        if (descEndingText.slice(-4) !== '这一件。') {
          cellDescEndingBadTotal++;
          if (badDescEnding.indexOf(e.name) < 0) badDescEnding.push(e.name);
        }
      });
      if (badDescEnding.length) {
        cellDescEndingIssues.push({ batch: _de, track: tr.name,
          count: cellDE.length, badDescEndingNames: badDescEnding });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明句首说法——样子说明须以
   * 「十二赛道抽样」开头，没写清开头的单列清单只摆
   * 出来核对、不擅自改说明。没对上的册格内样子说
   * 明句首数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellDescOpeningIssues = [], cellDescOpeningChecked = 0;
  var cellDescOpeningBadTotal = 0;
  for (var _dn = 1; _dn <= 50; _dn++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDN = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dn &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescOpeningChecked += cellDN.length;
      var badDescOpening = [];
      cellDN.forEach(function (e) {
        var descOpeningText = typeof e.desc === 'string' ? e.desc : '';
        if (descOpeningText.slice(0, 6) !== '十二赛道抽样') {
          cellDescOpeningBadTotal++;
          if (badDescOpening.indexOf(e.name) < 0) badDescOpening.push(e.name);
        }
      });
      if (badDescOpening.length) {
        cellDescOpeningIssues.push({ batch: _dn, track: tr.name,
          count: cellDN.length, badDescOpeningNames: badDescOpening });
      }
    });
  }
  /* 第三十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明整句说法——样子说明须与登
   * 记批次、典型食材、哪几条赛道共用或单条赛道用
   * 逐字对得上（第一批说明里不写批次也算对得上），
   * 对不上的单列清单只摆出来核对、不擅自改说明。没
   * 对上的册格内样子说明整句数不到，明说暂缺。只数
   * 登记，不带经营数值。 */
  var cellDescWholeIssues = [], cellDescWholeChecked = 0;
  var cellDescWholeBadTotal = 0;
  for (var _dw = 1; _dw <= 50; _dw++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDW = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dw &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescWholeChecked += cellDW.length;
      var badDescWhole = [];
      cellDW.forEach(function (e) {
        var descWholeText = typeof e.desc === 'string' ? e.desc : '';
        var wantDescWhole = '十二赛道抽样' +
          (e.batch === 1 ? '' : (_batchWord432[e.batch] || '')) +
          '登记的典型食材，' + (e.tracks.length > 1
            ? e.tracks.join('、') + '赛道共用这一件。'
            : e.tracks.join('、') + '赛道用的这一件。');
        if (descWholeText !== wantDescWhole) {
          cellDescWholeBadTotal++;
          if (badDescWhole.indexOf(e.name) < 0) badDescWhole.push(e.name);
        }
      });
      if (badDescWhole.length) {
        cellDescWholeIssues.push({ batch: _dw, track: tr.name,
          count: cellDW.length, badDescWholeNames: badDescWhole });
      }
    });
  }
  /* 第三十四步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明标点——样子说明照一处逗号分
   * 开登记说法与赛道说法、一处句号收尾，逗号或句号
   * 缺了、多写了、或混进别的标点的单列清单只摆出来
   * 核对、不擅自改说明。没对上的册格内样子说明标点
   * 数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellDescPunctIssues = [], cellDescPunctChecked = 0;
  var cellDescPunctBadTotal = 0;
  for (var _dp = 1; _dp <= 50; _dp++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDP = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dp &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescPunctChecked += cellDP.length;
      var badDescPunct = [];
      cellDP.forEach(function (e) {
        var descPunctText = typeof e.desc === 'string' ? e.desc : '';
        var commaCount = descPunctText.split('，').length - 1;
        var periodCount = descPunctText.split('。').length - 1;
        var punctOk = commaCount === 1 && periodCount === 1 &&
          descPunctText.slice(-1) === '。' &&
          !/[；：！？、,.!?;:]/.test(
            descPunctText.replace(/、/g, ''));
        if (!punctOk) {
          cellDescPunctBadTotal++;
          if (badDescPunct.indexOf(e.name) < 0) {
            badDescPunct.push(e.name);
          }
        }
      });
      if (badDescPunct.length) {
        cellDescPunctIssues.push({ batch: _dp, track: tr.name,
          count: cellDP.length, badDescPunctNames: badDescPunct });
      }
    });
  }
  /* 第三十五步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内样子说明字数——样子说明字数须照登记
   * 批次、典型食材、哪几条赛道共用或单条赛道用拼起
   * 来对得上（第一批说明里不写批次也算对得上），字
   * 数对不上的单列清单只摆出来核对、不擅自改说明。
   * 没对上的册格内样子说明字数数不到，明说暂缺。只
   * 数登记，不带经营数值。 */
  var cellDescLenIssues = [], cellDescLenChecked = 0;
  var cellDescLenBadTotal = 0;
  for (var _dl = 1; _dl <= 50; _dl++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellDL = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _dl &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellDescLenChecked += cellDL.length;
      var badDescLen = [];
      cellDL.forEach(function (e) {
        var descLenText = typeof e.desc === 'string' ? e.desc : '';
        var wantDescLen = ('十二赛道抽样' +
          (e.batch === 1 ? '' : (_batchWord432[e.batch] || '')) +
          '登记的典型食材，' + (e.tracks.length > 1
            ? e.tracks.join('、') + '赛道共用这一件。'
            : e.tracks.join('、') + '赛道用的这一件。')).length;
        if (descLenText.length !== wantDescLen) {
          cellDescLenBadTotal++;
          if (badDescLen.indexOf(e.name) < 0) {
            badDescLen.push(e.name);
          }
        }
      });
      if (badDescLen.length) {
        cellDescLenIssues.push({ batch: _dl, track: tr.name,
          count: cellDL.length, badDescLenNames: badDescLen });
      }
    });
  }
  /* 第三十七步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号名段长度——编号名段须是三到二
   * 十四个小写字母，太短认不出是哪味、太长照编号念
   * 不顺、混进数字的单列清单只摆出来核对、不擅自改
   * 号。没对上的册格内编号名段长度数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellSlugLenIssues = [], cellSlugLenChecked = 0;
  var cellSlugLenBadTotal = 0;
  for (var _sl = 1; _sl <= 50; _sl++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellSL = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _sl &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellSlugLenChecked += cellSL.length;
      var badSlugLen = [];
      cellSL.forEach(function (e) {
        var ppSL = e.id ? asset452IdCheck(e.id) : null;
        var segSL = ppSL ? ppSL.name : '';
        if (!ppSL || segSL.length < 3 || segSL.length > 24 ||
            !/^[a-z]+$/.test(segSL)) {
          cellSlugLenBadTotal++;
          if (badSlugLen.indexOf(e.name) < 0) badSlugLen.push(e.name);
        }
      });
      if (badSlugLen.length) {
        cellSlugLenIssues.push({ batch: _sl, track: tr.name,
          count: cellSL.length, badSlugLenNames: badSlugLen });
      }
    });
  }
  /* 第三十七步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内名称字数——册上名字须是二到十二个
   * 字，太短认不出是哪味、太长照菜单念不顺的单列清
   * 单只摆出来核对、不擅自改名。没对上的册格内名称
   * 字数数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellNameLenIssues = [], cellNameLenChecked = 0;
  var cellNameLenBadTotal = 0;
  for (var _nl = 1; _nl <= 50; _nl++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellNL = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _nl &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellNameLenChecked += cellNL.length;
      var badNameLen = [];
      cellNL.forEach(function (e) {
        var lenNL = e.name ? Array.from(String(e.name)).length : 0;
        if (lenNL < 2 || lenNL > 12) {
          cellNameLenBadTotal++;
          if (badNameLen.indexOf(e.name) < 0) badNameLen.push(e.name);
        }
      });
      if (badNameLen.length) {
        cellNameLenIssues.push({ batch: _nl, track: tr.name,
          count: cellNL.length, badNameLenNames: badNameLen });
      }
    });
  }
  /* 第三十八步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内共用赛道数——每味须写明一到六条赛
   * 道，没写赛道或一条味挂太多赛道的单列清单只摆出
   * 来核对、不擅自改赛道。没对上的册格内共用赛道数
   * 数不到，明说暂缺。只数登记，不带经营数值。 */
  var cellTrackCountIssues = [], cellTrackCountChecked = 0;
  var cellTrackCountBadTotal = 0;
  for (var _tcn = 1; _tcn <= 50; _tcn++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellTC = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _tcn &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellTrackCountChecked += cellTC.length;
      var badTrackCount = [];
      cellTC.forEach(function (e) {
        if (!(e.tracks.length >= 1 && e.tracks.length <= 6)) {
          cellTrackCountBadTotal++;
          if (badTrackCount.indexOf(e.name) < 0) {
            badTrackCount.push(e.name);
          }
        }
      });
      if (badTrackCount.length) {
        cellTrackCountIssues.push({ batch: _tcn, track: tr.name,
          count: cellTC.length, badTrackCountNames: badTrackCount });
      }
    });
  }
  /* 没写赛道的抽样件进不了任何一格：也计入这一层对
   * 不上的清单，不能因为没进格就报都对得上。 */
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellTrackCountChecked++;
    cellTrackCountBadTotal++;
    cellTrackCountIssues.push({ batch: e.batch || 0,
      track: '（没写赛道）', count: 1,
      badTrackCountNames: [e.name] });
  });
  /* 第三十九步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号总长——编号全长须在十八到四十八
   * 个字符之间，太短认不出是哪件、太长照册念不顺或
   * 编号暂缺的单列清单只摆出来核对、不擅自改号。没
   * 对上的册格内编号总长数不到，明说暂缺。只数登
   * 记，不带经营数值。 */
  var cellIdLenIssues = [], cellIdLenChecked = 0;
  var cellIdLenBadTotal = 0;
  for (var _idl = 1; _idl <= 50; _idl++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIL = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _idl &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdLenChecked += cellIL.length;
      var badIdLen = [];
      cellIL.forEach(function (e) {
        if (!e.id || e.id.length < 18 || e.id.length > 48) {
          cellIdLenBadTotal++;
          if (badIdLen.indexOf(e.name) < 0) badIdLen.push(e.name);
        }
      });
      if (badIdLen.length) {
        cellIdLenIssues.push({ batch: _idl, track: tr.name,
          count: cellIL.length, badIdLenNames: badIdLen });
      }
    });
  }
  /* 没写赛道的抽样件进不了任何一格：也计入这一层对
   * 不上的清单，不能因为没进格就报都对得上。 */
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdLenChecked++;
    if (!e.id || e.id.length < 18 || e.id.length > 48) {
      cellIdLenBadTotal++;
      cellIdLenIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdLenNames: [e.name] });
    }
  });
  /* 第四十一步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号连字符段数——编号须是五段（行
   * 无疆记号、册码、类、名、序号），段数不对或编号
   * 暂缺的单列清单只摆出来核对、不擅自改号。没对上
   * 的册格内编号连字符段数数不到，明说暂缺。只数登
   * 记，不带经营数值。 */
  var cellIdSegIssues = [], cellIdSegChecked = 0;
  var cellIdSegBadTotal = 0;
  for (var _isg = 1; _isg <= 50; _isg++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIS = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _isg &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdSegChecked += cellIS.length;
      var badIdSeg = [];
      cellIS.forEach(function (e) {
        if (!e.id || String(e.id).split('-').length !== 5) {
          cellIdSegBadTotal++;
          if (badIdSeg.indexOf(e.name) < 0) badIdSeg.push(e.name);
        }
      });
      if (badIdSeg.length) {
        cellIdSegIssues.push({ batch: _isg, track: tr.name,
          count: cellIS.length, badIdSegNames: badIdSeg });
      }
    });
  }
  /* 没写赛道的抽样件进不了任何一格：也计入这一层对
   * 不上的清单，不能因为没进格就报都对得上。 */
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdSegChecked++;
    if (!e.id || String(e.id).split('-').length !== 5) {
      cellIdSegBadTotal++;
      cellIdSegIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdSegNames: [e.name] });
    }
  });
  /* 第四十一步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号首段记号——编号头一段须是行无疆
   * 记号，写错或编号暂缺的单列清单只摆出来核对、不擅
   * 自改号。没对上的册格内编号首段记号数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdHeadIssues = [], cellIdHeadChecked = 0;
  var cellIdHeadBadTotal = 0;
  for (var _ihd = 1; _ihd <= 50; _ihd++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIH = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _ihd &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdHeadChecked += cellIH.length;
      var badIdHead = [];
      cellIH.forEach(function (e) {
        if (!e.id || String(e.id).split('-')[0] !== 'xw') {
          cellIdHeadBadTotal++;
          if (badIdHead.indexOf(e.name) < 0) badIdHead.push(e.name);
        }
      });
      if (badIdHead.length) {
        cellIdHeadIssues.push({ batch: _ihd, track: tr.name,
          count: cellIH.length, badIdHeadNames: badIdHead });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdHeadChecked++;
    if (!e.id || String(e.id).split('-')[0] !== 'xw') {
      cellIdHeadBadTotal++;
      cellIdHeadIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdHeadNames: [e.name] });
    }
  });
  /* 第四十二步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号末段序号位数——编号末一段序号须
   * 是三位数字，位数不对、不是数字或编号暂缺的单列
   * 清单只摆出来核对、不擅自改号。没对上的册格内编
   * 号末段序号位数数不到，明说暂缺。只数登记，不带
   * 经营数值。 */
  var cellSeqLenIssues = [], cellSeqLenChecked = 0;
  var cellSeqLenBadTotal = 0;
  for (var _isl = 1; _isl <= 50; _isl++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIL2 = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _isl &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellSeqLenChecked += cellIL2.length;
      var badSeqLen = [];
      cellIL2.forEach(function (e) {
        var tail = e.id ? String(e.id).split('-').pop() : '';
        if (!e.id || !/^[0-9]{3}$/.test(tail)) {
          cellSeqLenBadTotal++;
          if (badSeqLen.indexOf(e.name) < 0) badSeqLen.push(e.name);
        }
      });
      if (badSeqLen.length) {
        cellSeqLenIssues.push({ batch: _isl, track: tr.name,
          count: cellIL2.length, badSeqLenNames: badSeqLen });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellSeqLenChecked++;
    var tail2 = e.id ? String(e.id).split('-').pop() : '';
    if (!e.id || !/^[0-9]{3}$/.test(tail2)) {
      cellSeqLenBadTotal++;
      cellSeqLenIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badSeqLenNames: [e.name] });
    }
  });
  /* 第四十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号名段小写字母——编号名段须只由
   * 小写字母拼成，混了大写、数字或编号暂缺的单列
   * 清单只摆出来核对、不擅自改号。没对上的册格内编
   * 号名段小写字母数不到，明说暂缺。只数登记，不带
   * 经营数值。 */
  var cellSlugCaseIssues = [], cellSlugCaseChecked = 0;
  var cellSlugCaseBadTotal = 0;
  for (var _isc = 1; _isc <= 50; _isc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIC2 = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _isc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellSlugCaseChecked += cellIC2.length;
      var badSlugCase = [];
      cellIC2.forEach(function (e) {
        var seg = e.id ? String(e.id).split('-')[3] : '';
        if (!e.id || !/^[a-z]+$/.test(seg || '')) {
          cellSlugCaseBadTotal++;
          if (badSlugCase.indexOf(e.name) < 0) badSlugCase.push(e.name);
        }
      });
      if (badSlugCase.length) {
        cellSlugCaseIssues.push({ batch: _isc, track: tr.name,
          count: cellIC2.length, badSlugCaseNames: badSlugCase });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellSlugCaseChecked++;
    var seg2 = e.id ? String(e.id).split('-')[3] : '';
    if (!e.id || !/^[a-z]+$/.test(seg2 || '')) {
      cellSlugCaseBadTotal++;
      cellSlugCaseIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badSlugCaseNames: [e.name] });
    }
  });
  /* 第四十四步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号类段小写字母——编号类段须只由
   * 小写字母拼成，混了大写、数字或编号暂缺的单列
   * 清单只摆出来核对、不擅自改号。没对上的册格内编
   * 号类段小写字母数不到，明说暂缺。只数登记，不带
   * 经营数值。 */
  var cellCatCaseIssues = [], cellCatCaseChecked = 0;
  var cellCatCaseBadTotal = 0;
  for (var _icc = 1; _icc <= 50; _icc++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIC3 = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _icc &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellCatCaseChecked += cellIC3.length;
      var badCatCase = [];
      cellIC3.forEach(function (e) {
        var seg = e.id ? String(e.id).split('-')[2] : '';
        if (!e.id || !/^[a-z]+$/.test(seg || '')) {
          cellCatCaseBadTotal++;
          if (badCatCase.indexOf(e.name) < 0) badCatCase.push(e.name);
        }
      });
      if (badCatCase.length) {
        cellCatCaseIssues.push({ batch: _icc, track: tr.name,
          count: cellIC3.length, badCatCaseNames: badCatCase });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellCatCaseChecked++;
    var seg2 = e.id ? String(e.id).split('-')[2] : '';
    if (!e.id || !/^[a-z]+$/.test(seg2 || '')) {
      cellCatCaseBadTotal++;
      cellCatCaseIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badCatCaseNames: [e.name] });
    }
  });
  /* 第四十五步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号册码段小写字母——编号册码段须只由
   * 小写字母拼成，混了大写、数字或编号暂缺的单列
   * 清单只摆出来核对、不擅自改号。没对上的册格内编
   * 号册码段小写字母数不到，明说暂缺。只数登记，不带
   * 经营数值。 */
  var cellCodeCaseIssues = [], cellCodeCaseChecked = 0;
  var cellCodeCaseBadTotal = 0;
  for (var _icd = 1; _icd <= 50; _icd++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIC4 = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _icd &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellCodeCaseChecked += cellIC4.length;
      var badCodeCase = [];
      cellIC4.forEach(function (e) {
        var seg = e.id ? String(e.id).split('-')[1] : '';
        if (!e.id || !/^[a-z]+$/.test(seg || '')) {
          cellCodeCaseBadTotal++;
          if (badCodeCase.indexOf(e.name) < 0) badCodeCase.push(e.name);
        }
      });
      if (badCodeCase.length) {
        cellCodeCaseIssues.push({ batch: _icd, track: tr.name,
          count: cellIC4.length, badCodeCaseNames: badCodeCase });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellCodeCaseChecked++;
    var seg2 = e.id ? String(e.id).split('-')[1] : '';
    if (!e.id || !/^[a-z]+$/.test(seg2 || '')) {
      cellCodeCaseBadTotal++;
      cellCodeCaseIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badCodeCaseNames: [e.name] });
    }
  });
  /* 第四十八步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号册码段长度——编号册码段须正好三位
   * 字母，长了短了或编号暂缺的单列清单只摆出来核对、
   * 不擅自改号。没对上的册格内编号册码段长度数不到，
   * 明说暂缺。只数登记，不带经营数值。 */
  var cellCodeLenIssues = [], cellCodeLenChecked = 0;
  var cellCodeLenBadTotal = 0;
  for (var _ice = 1; _ice <= 50; _ice++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIC5 = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _ice &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellCodeLenChecked += cellIC5.length;
      var badCodeLen = [];
      cellIC5.forEach(function (e) {
        var seg = e.id ? String(e.id).split('-')[1] : '';
        if (!e.id || !seg || seg.length !== 3) {
          cellCodeLenBadTotal++;
          if (badCodeLen.indexOf(e.name) < 0) badCodeLen.push(e.name);
        }
      });
      if (badCodeLen.length) {
        cellCodeLenIssues.push({ batch: _ice, track: tr.name,
          count: cellIC5.length, badCodeLenNames: badCodeLen });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellCodeLenChecked++;
    var seg2 = e.id ? String(e.id).split('-')[1] : '';
    if (!e.id || !seg2 || seg2.length !== 3) {
      cellCodeLenBadTotal++;
      cellCodeLenIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badCodeLenNames: [e.name] });
    }
  });
  /* 第四十八步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号类段长度——编号类段长度须与册上
   * 类名对得上（肉类蛋白七位、蔬菜菌菇三位、面食主
   * 食六位、调味辅料九位、咖啡饮品五位、包装消耗七
   * 位、其他食材四位），长了短了、类名认不出或编号
   * 暂缺的单列清单只摆出来核对、不擅自改号。没对上
   * 的册格内编号类段长度数不到，明说暂缺。只数登
   * 记，不带经营数值。 */
  var _catLenOf = { '肉类蛋白': 7, '蔬菜菌菇': 3, '面食主食': 6,
    '调味辅料': 9, '咖啡饮品': 5, '包装消耗': 7, '其他食材': 4 };
  var cellCatLenIssues = [], cellCatLenChecked = 0;
  var cellCatLenBadTotal = 0;
  for (var _icl = 1; _icl <= 50; _icl++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIC6 = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _icl &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellCatLenChecked += cellIC6.length;
      var badCatLen = [];
      cellIC6.forEach(function (e) {
        var seg = e.id ? String(e.id).split('-')[2] : '';
        if (!e.id || !seg || _catLenOf[e.catName] == null ||
            seg.length !== _catLenOf[e.catName]) {
          cellCatLenBadTotal++;
          if (badCatLen.indexOf(e.name) < 0) badCatLen.push(e.name);
        }
      });
      if (badCatLen.length) {
        cellCatLenIssues.push({ batch: _icl, track: tr.name,
          count: cellIC6.length, badCatLenNames: badCatLen });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellCatLenChecked++;
    var seg2 = e.id ? String(e.id).split('-')[2] : '';
    if (!e.id || !seg2 || _catLenOf[e.catName] == null ||
        seg2.length !== _catLenOf[e.catName]) {
      cellCatLenBadTotal++;
      cellCatLenIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badCatLenNames: [e.name] });
    }
  });
  /* 第四十八步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号首段长度——编号首段须正好两位
   * 字母，长了短了或编号暂缺的单列清单只摆出来核对、
   * 不擅自改号。没对上的册格内编号首段长度数不到，
   * 明说暂缺。只数登记，不带经营数值。 */
  var cellHeadLenIssues = [], cellHeadLenChecked = 0;
  var cellHeadLenBadTotal = 0;
  for (var _ihl = 1; _ihl <= 50; _ihl++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIC7 = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _ihl &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellHeadLenChecked += cellIC7.length;
      var badHeadLen = [];
      cellIC7.forEach(function (e) {
        var seg = e.id ? String(e.id).split('-')[0] : '';
        if (!e.id || !seg || seg.length !== 2) {
          cellHeadLenBadTotal++;
          if (badHeadLen.indexOf(e.name) < 0) badHeadLen.push(e.name);
        }
      });
      if (badHeadLen.length) {
        cellHeadLenIssues.push({ batch: _ihl, track: tr.name,
          count: cellIC7.length, badHeadLenNames: badHeadLen });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellHeadLenChecked++;
    var seg2 = e.id ? String(e.id).split('-')[0] : '';
    if (!e.id || !seg2 || seg2.length !== 2) {
      cellHeadLenBadTotal++;
      cellHeadLenIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badHeadLenNames: [e.name] });
    }
  });
  /* 第五十步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号段间无空段——编号段与段之间不许空段、首尾不许连字符，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号段间无空段数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdGapIssues = [], cellIdGapChecked = 0;
  var cellIdGapBadTotal = 0;
  for (var _igp = 1; _igp <= 50; _igp++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIC8 = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _igp &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdGapChecked += cellIC8.length;
      var badIdGap = [];
      cellIC8.forEach(function (e) {
        if (!e.id || !(!/(^-|-$|--)/.test(String(e.id)))) {
          cellIdGapBadTotal++;
          if (badIdGap.indexOf(e.name) < 0) badIdGap.push(e.name);
        }
      });
      if (badIdGap.length) {
        cellIdGapIssues.push({ batch: _igp, track: tr.name,
          count: cellIC8.length, badIdGapNames: badIdGap });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdGapChecked++;
    if (!e.id || !(!/(^-|-$|--)/.test(String(e.id)))) {
      cellIdGapBadTotal++;
      cellIdGapIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdGapNames: [e.name] });
    }
  });
  /* 第五十步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号全段小写——整串编号不许大写字母，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号全段小写数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdCaseIssues = [], cellIdCaseChecked = 0;
  var cellIdCaseBadTotal = 0;
  for (var _ics = 1; _ics <= 50; _ics++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellIC9 = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _ics &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdCaseChecked += cellIC9.length;
      var badIdCase = [];
      cellIC9.forEach(function (e) {
        if (!e.id || !(String(e.id) === String(e.id).toLowerCase())) {
          cellIdCaseBadTotal++;
          if (badIdCase.indexOf(e.name) < 0) badIdCase.push(e.name);
        }
      });
      if (badIdCase.length) {
        cellIdCaseIssues.push({ batch: _ics, track: tr.name,
          count: cellIC9.length, badIdCaseNames: badIdCase });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdCaseChecked++;
    if (!e.id || !(String(e.id) === String(e.id).toLowerCase())) {
      cellIdCaseBadTotal++;
      cellIdCaseIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdCaseNames: [e.name] });
    }
  });
  /* 第五十步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号末段纯数字——末段序号只许数字，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号末段纯数字数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdTailDigitIssues = [], cellIdTailDigitChecked = 0;
  var cellIdTailDigitBadTotal = 0;
  for (var _itd = 1; _itd <= 50; _itd++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellICTailDigit = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _itd &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdTailDigitChecked += cellICTailDigit.length;
      var badIdTailDigit = [];
      cellICTailDigit.forEach(function (e) {
        if (!e.id || !/^\d+$/.test(String(e.id).split('-').pop() || '')) {
          cellIdTailDigitBadTotal++;
          if (badIdTailDigit.indexOf(e.name) < 0) badIdTailDigit.push(e.name);
        }
      });
      if (badIdTailDigit.length) {
        cellIdTailDigitIssues.push({ batch: _itd, track: tr.name,
          count: cellICTailDigit.length, badIdTailDigitNames: badIdTailDigit });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdTailDigitChecked++;
    if (!e.id || !/^\d+$/.test(String(e.id).split('-').pop() || '')) {
      cellIdTailDigitBadTotal++;
      cellIdTailDigitIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdTailDigitNames: [e.name] });
    }
  });
  /* 第五十步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号首段纯小写字母——首段记号只许小写字母，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号首段纯小写字母数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdHeadAlphaIssues = [], cellIdHeadAlphaChecked = 0;
  var cellIdHeadAlphaBadTotal = 0;
  for (var _iha = 1; _iha <= 50; _iha++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellICHeadAlpha = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _iha &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdHeadAlphaChecked += cellICHeadAlpha.length;
      var badIdHeadAlpha = [];
      cellICHeadAlpha.forEach(function (e) {
        if (!e.id || !/^[a-z]+$/.test(String(e.id).split('-')[0] || '')) {
          cellIdHeadAlphaBadTotal++;
          if (badIdHeadAlpha.indexOf(e.name) < 0) badIdHeadAlpha.push(e.name);
        }
      });
      if (badIdHeadAlpha.length) {
        cellIdHeadAlphaIssues.push({ batch: _iha, track: tr.name,
          count: cellICHeadAlpha.length, badIdHeadAlphaNames: badIdHeadAlpha });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdHeadAlphaChecked++;
    if (!e.id || !/^[a-z]+$/.test(String(e.id).split('-')[0] || '')) {
      cellIdHeadAlphaBadTotal++;
      cellIdHeadAlphaIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdHeadAlphaNames: [e.name] });
    }
  });
  /* 第五十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号连字符个数——编号里的连字符正好四个，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号连字符个数数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdHyphenIssues = [], cellIdHyphenChecked = 0;
  var cellIdHyphenBadTotal = 0;
  for (var _ihy = 1; _ihy <= 50; _ihy++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellICHYphen = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _ihy &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdHyphenChecked += cellICHYphen.length;
      var badIdHyphen = [];
      cellICHYphen.forEach(function (e) {
        if (!e.id || !((String(e.id).split('-').length - 1) === 4)) {
          cellIdHyphenBadTotal++;
          if (badIdHyphen.indexOf(e.name) < 0) badIdHyphen.push(e.name);
        }
      });
      if (badIdHyphen.length) {
        cellIdHyphenIssues.push({ batch: _ihy, track: tr.name,
          count: cellICHYphen.length, badIdHyphenNames: badIdHyphen });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdHyphenChecked++;
    if (!e.id || !((String(e.id).split('-').length - 1) === 4)) {
      cellIdHyphenBadTotal++;
      cellIdHyphenIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdHyphenNames: [e.name] });
    }
  });
  /* 第五十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号字符——编号只许小写字母、数字和连字符，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号字符数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdCharsetIssues = [], cellIdCharsetChecked = 0;
  var cellIdCharsetBadTotal = 0;
  for (var _ich = 1; _ich <= 50; _ich++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellICCharset = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _ich &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdCharsetChecked += cellICCharset.length;
      var badIdCharset = [];
      cellICCharset.forEach(function (e) {
        if (!e.id || !(/^[a-z0-9-]+$/.test(String(e.id)))) {
          cellIdCharsetBadTotal++;
          if (badIdCharset.indexOf(e.name) < 0) badIdCharset.push(e.name);
        }
      });
      if (badIdCharset.length) {
        cellIdCharsetIssues.push({ batch: _ich, track: tr.name,
          count: cellICCharset.length, badIdCharsetNames: badIdCharset });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdCharsetChecked++;
    if (!e.id || !(/^[a-z0-9-]+$/.test(String(e.id)))) {
      cellIdCharsetBadTotal++;
      cellIdCharsetIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdCharsetNames: [e.name] });
    }
  });
  /* 第五十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号首尾无连字符——编号不以连字符开头或结尾，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号首尾无连字符数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdEdgeIssues = [], cellIdEdgeChecked = 0;
  var cellIdEdgeBadTotal = 0;
  for (var _ied = 1; _ied <= 50; _ied++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellICEdge = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _ied &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdEdgeChecked += cellICEdge.length;
      var badIdEdge = [];
      cellICEdge.forEach(function (e) {
        if (!e.id || !(!/^-|-$/.test(String(e.id)))) {
          cellIdEdgeBadTotal++;
          if (badIdEdge.indexOf(e.name) < 0) badIdEdge.push(e.name);
        }
      });
      if (badIdEdge.length) {
        cellIdEdgeIssues.push({ batch: _ied, track: tr.name,
          count: cellICEdge.length, badIdEdgeNames: badIdEdge });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdEdgeChecked++;
    if (!e.id || !(!/^-|-$/.test(String(e.id)))) {
      cellIdEdgeBadTotal++;
      cellIdEdgeIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdEdgeNames: [e.name] });
    }
  });
  /* 第五十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号无连续连字符——编号里没有两个连字符连在一起，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号无连续连字符数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdDoubleIssues = [], cellIdDoubleChecked = 0;
  var cellIdDoubleBadTotal = 0;
  for (var _idb = 1; _idb <= 50; _idb++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellICDouble = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _idb &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdDoubleChecked += cellICDouble.length;
      var badIdDouble = [];
      cellICDouble.forEach(function (e) {
        if (!e.id || !(String(e.id).indexOf('--') < 0)) {
          cellIdDoubleBadTotal++;
          if (badIdDouble.indexOf(e.name) < 0) badIdDouble.push(e.name);
        }
      });
      if (badIdDouble.length) {
        cellIdDoubleIssues.push({ batch: _idb, track: tr.name,
          count: cellICDouble.length, badIdDoubleNames: badIdDouble });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdDoubleChecked++;
    if (!e.id || !(String(e.id).indexOf('--') < 0)) {
      cellIdDoubleBadTotal++;
      cellIdDoubleIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdDoubleNames: [e.name] });
    }
  });
  /* 第五十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号无空格——编号里没有空格，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号无空格数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdSpaceIssues = [], cellIdSpaceChecked = 0;
  var cellIdSpaceBadTotal = 0;
  for (var _isp = 1; _isp <= 50; _isp++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellICS = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _isp &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdSpaceChecked += cellICS.length;
      var badIdSpace = [];
      cellICS.forEach(function (e) {
        if (!e.id || !(String(e.id).indexOf(' ') < 0)) {
          cellIdSpaceBadTotal++;
          if (badIdSpace.indexOf(e.name) < 0) badIdSpace.push(e.name);
        }
      });
      if (badIdSpace.length) {
        cellIdSpaceIssues.push({ batch: _isp, track: tr.name,
          count: cellICS.length, badIdSpaceNames: badIdSpace });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdSpaceChecked++;
    if (!e.id || !(String(e.id).indexOf(' ') < 0)) {
      cellIdSpaceBadTotal++;
      cellIdSpaceIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdSpaceNames: [e.name] });
    }
  });
  /* 第五十三步再深一层：五十批乘十二赛道六百格
   * 逐格复核格内编号无下划线——编号里没有下划线，
   * 对不上或编号暂缺的单列清单只摆出来核对、不擅自
   * 改号。没对上的册格内编号无下划线数不到，明说暂
   * 缺。只数登记，不带经营数值。 */
  var cellIdUnderIssues = [], cellIdUnderChecked = 0;
  var cellIdUnderBadTotal = 0;
  for (var _iun = 1; _iun <= 50; _iun++) {
    ASSET452_TRACKS.forEach(function (tr) {
      var cellICU = pool.filter(function (e) {
        return e.bookKey === 'food' && e.sample && e.batch === _iun &&
          e.tracks.indexOf(tr.name) >= 0;
      });
      cellIdUnderChecked += cellICU.length;
      var badIdUnder = [];
      cellICU.forEach(function (e) {
        if (!e.id || !(String(e.id).indexOf('_') < 0)) {
          cellIdUnderBadTotal++;
          if (badIdUnder.indexOf(e.name) < 0) badIdUnder.push(e.name);
        }
      });
      if (badIdUnder.length) {
        cellIdUnderIssues.push({ batch: _iun, track: tr.name,
          count: cellICU.length, badIdUnderNames: badIdUnder });
      }
    });
  }
  pool.forEach(function (e) {
    if (e.bookKey !== 'food' || !e.sample || e.tracks.length) return;
    cellIdUnderChecked++;
    if (!e.id || !(String(e.id).indexOf('_') < 0)) {
      cellIdUnderBadTotal++;
      cellIdUnderIssues.push({ batch: e.batch || 0,
        track: '（没写赛道）', count: 1,
        badIdUnderNames: [e.name] });
    }
  });
  /* 样子细致程度缺口按册列清单：哪册缺几件、缺的是哪几件 */
  var tierGapsByBook = ASSET452_BOOKS.map(function (book) {
    var gaps = tierMissing.filter(function (r) {
      return r.bookKey === book.key;
    });
    return { key: book.key, name: book.name, gapCount: gaps.length,
      names: gaps.slice(0, ASSET452_PARAMS.listNameCap)
        .map(function (r) { return r.name; }) };
  }).filter(function (r) { return r.gapCount > 0; });
  var tierGapTotal = tierMissing.length;
  /* 账上点得到与只登记样子按册分开列，样子说明缺口按册列 */
  var pointedByBook = col.books.map(function (b) {
    var pointed = b.entries.filter(function (e) {
      return e.examples.length;
    }).length;
    return { key: b.key, name: b.name, pointedCount: pointed,
      shapeOnlyCount: b.entries.length - pointed };
  });
  var descGapsByBook = ASSET452_BOOKS.map(function (book) {
    var gaps = descMissing.filter(function (r) {
      return r.bookKey === book.key;
    });
    return { key: book.key, name: book.name, gapCount: gaps.length,
      names: gaps.slice(0, ASSET452_PARAMS.listNameCap)
        .map(function (r) { return r.name; }) };
  }).filter(function (r) { return r.gapCount > 0; });
  var dup = Object.keys(byId)
    .map(function (k) { return byId[k]; })
    .filter(function (r) { return r.count > 1; });
  var idCrossBook = dup.filter(function (r) { return r.books.length > 1; });
  var sameName = Object.keys(byName)
    .map(function (k) { return byName[k]; })
    .filter(function (r) { return r.ids.length > 1; })
    .map(function (r) {
      /* 分清同一册里重复登记，还是跨册同名两件 */
      var sameBook = Object.keys(r.perBook).some(function (k) {
        return r.perBook[k].length > 1;
      });
      return { name: r.name, ids: r.ids, books: r.books,
        sameBook: sameBook, crossBook: r.books.length > 1,
        kindText: sameBook && r.books.length > 1 ? '同一册里有重复、又跨了册'
          : sameBook ? '同一册里重复登记'
          : '跨册同名、是两件' };
    });
  var sameNameSameBookCount = sameName.filter(function (r) {
    return r.sameBook;
  }).length;
  var sameNameCrossBookCount = sameName.filter(function (r) {
    return r.crossBook;
  }).length;
  var shapeOnlyCount = pool.length - pointedCount;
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
    !dup.length && !bad.length && !sameName.length && !tierMissing.length &&
    !foodBatchCounts.sampleNoBatch && !refDangling.length &&
    !sampleNoTrack.length && !batchTrackMissing.length &&
    !cellIdIssues.length && !cellNameIssues.length && !cellTailIssues.length && !cellCatIssues.length && !cellUnitIssues.length && !cellTierIssues.length && !cellDescIssues.length && !cellTrackIssues.length && !cellNameFormIssues.length && !cellSeqGapIssues.length && !cellCodeIssues.length && !cellSlugIssues.length && !cellReuseIssues.length && !cellBatchDescIssues.length && !cellDescKindIssues.length && !cellDescTrackIssues.length && !cellSeqOneIssues.length && !cellDescSampleIssues.length && !cellDescShareIssues.length && !cellDescTrackOrderIssues.length && !cellDescEndingIssues.length && !cellDescOpeningIssues.length && !cellDescWholeIssues.length && !cellDescPunctIssues.length && !cellDescLenIssues.length && !cellSlugLenIssues.length && !cellNameLenIssues.length && !cellTrackCountIssues.length && !cellIdLenIssues.length && !cellIdSegIssues.length && !cellIdHeadIssues.length && !cellSeqLenIssues.length && !cellSlugCaseIssues.length && !cellCatCaseIssues.length && !cellCodeCaseIssues.length && !cellCodeLenIssues.length && !cellCatLenIssues.length && !cellHeadLenIssues.length && !cellIdGapIssues.length && !cellIdCaseIssues.length && !cellIdTailDigitIssues.length && !cellIdHeadAlphaIssues.length && !cellIdHyphenIssues.length && !cellIdCharsetIssues.length && !cellIdEdgeIssues.length && !cellIdDoubleIssues.length && !cellIdSpaceIssues.length && !cellIdUnderIssues.length && !(typeof batchTrackRefill !== 'undefined' && batchTrackRefill.length);
  /* 样子说明还没写明的只摆出来待补，不挡照编号取用，
   * 也不算核对没齐——那是册面说明的欠账，不是编号的。
   * 编号缺号同理：可能是退下的件，只摆出来核对。 */
  var cap = ASSET452_PARAMS.listNameCap;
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
    '。同一件多处摆、多条赛道共用，还是同一编号。' +
    (pool.length
      ? '账上点得到例子的' + pointedCount + '件，只登记了样子的' +
        shapeOnlyCount + '件，只登记样子不算毛病、也不冒充账上在用。'
      : '') +
    (foodBatchCounts.batch1 || foodBatchCounts.batch2 ||
        foodBatchCounts.batch3 || foodBatchCounts.batch4 ||
        foodBatchCounts.batch5 || foodBatchCounts.batch6 || foodBatchCounts.batch7 || foodBatchCounts.batch8 || foodBatchCounts.batch9 || foodBatchCounts.batch10 || foodBatchCounts.batch11 || foodBatchCounts.batch12 || foodBatchCounts.batch13 || foodBatchCounts.batch14 || foodBatchCounts.batch15 || foodBatchCounts.batch16 || foodBatchCounts.batch17 || foodBatchCounts.batch18 || foodBatchCounts.batch19 || foodBatchCounts.batch20 || foodBatchCounts.batch21 || foodBatchCounts.batch22 || foodBatchCounts.batch23 || foodBatchCounts.batch24 || foodBatchCounts.batch25 || foodBatchCounts.batch26 || foodBatchCounts.batch27 || foodBatchCounts.batch28 || foodBatchCounts.batch29 || foodBatchCounts.batch30 || foodBatchCounts.batch31 || foodBatchCounts.batch32 || foodBatchCounts.batch33 || foodBatchCounts.batch34 || foodBatchCounts.batch35 || foodBatchCounts.batch36 || foodBatchCounts.batch37 || foodBatchCounts.batch38 || foodBatchCounts.batch39 ||
        foodBatchCounts.batch40 || foodBatchCounts.batch41 || foodBatchCounts.batch42 || foodBatchCounts.batch43 || foodBatchCounts.batch44 || foodBatchCounts.batch45 || foodBatchCounts.batch46 || foodBatchCounts.batch47 || foodBatchCounts.batch48 || foodBatchCounts.batch49 || foodBatchCounts.batch50
      ? '食材抽样第一批' + foodBatchCounts.batch1 + '味、第二批' +
        foodBatchCounts.batch2 + '味、第三批' + foodBatchCounts.batch3 +
        '味、第四批' + foodBatchCounts.batch4 + '味、第五批' +
        foodBatchCounts.batch5 + '味、第六批' + foodBatchCounts.batch6 + '味、第七批' +
        foodBatchCounts.batch7 + '味、第八批' + foodBatchCounts.batch8 + '味、第九批' + foodBatchCounts.batch9 + '味、第十批' + foodBatchCounts.batch10 + '味、第十一批' + foodBatchCounts.batch11 + '味、第十二批' + foodBatchCounts.batch12 + '味、第十三批' + foodBatchCounts.batch13 + '味、第十四批' + foodBatchCounts.batch14 + '味、第十五批' + foodBatchCounts.batch15 + '味、第十六批' + foodBatchCounts.batch16 + '味、第十七批' + foodBatchCounts.batch17 + '味、第十八批' + foodBatchCounts.batch18 + '味、第十九批' + foodBatchCounts.batch19 + '味、第二十批' + foodBatchCounts.batch20 + '味、第二十一批' + foodBatchCounts.batch21 + '味、第二十二批' + foodBatchCounts.batch22 + '味、第二十三批' + foodBatchCounts.batch23 + '味、第二十四批' + foodBatchCounts.batch24 + '味、第二十五批' + foodBatchCounts.batch25 + '味、第二十六批' + foodBatchCounts.batch26 + '味、第二十七批' + foodBatchCounts.batch27 + '味、第二十八批' + foodBatchCounts.batch28 + '味、第二十九批' + foodBatchCounts.batch29 + '味、第三十批' + foodBatchCounts.batch30 + '味、第三十一批' + foodBatchCounts.batch31 + '味、第三十二批' + foodBatchCounts.batch32 + '味、第三十三批' + foodBatchCounts.batch33 + '味、第三十四批' + foodBatchCounts.batch34 + '味、第三十五批' + foodBatchCounts.batch35 + '味、第三十六批' + foodBatchCounts.batch36 + '味、第三十七批' + foodBatchCounts.batch37 + '味、第三十八批' + foodBatchCounts.batch38 + '味、第三十九批' + foodBatchCounts.batch39 + '味、第四十批' + foodBatchCounts.batch40 + '味、第四十一批' + foodBatchCounts.batch41 + '味、第四十二批' + foodBatchCounts.batch42 + '味、第四十三批' + foodBatchCounts.batch43 + '味、第四十四批' + foodBatchCounts.batch44 + '味、第四十五批' + foodBatchCounts.batch45 + '味、第四十六批' + foodBatchCounts.batch46 + '味、第四十七批' + foodBatchCounts.batch47 + '味、第四十八批' + foodBatchCounts.batch48 + '味、第四十九批' + foodBatchCounts.batch49 + '味、第五十批' + foodBatchCounts.batch50 + '味。'
      : '') +
    (pool.length
      ? '复用实证分两类：多条赛道共用同一编号的' + reuseTrackCount +
        '件、多处取用同一编号的' + reusePlaceCount +
        '件；账上点得到与只登记样子、样子说明缺口都按册列在下面清单里。'
      : '') +
    (segmentConflicts.length
      ? '编号末段同名却分属不同册的' + segmentConflicts.length +
        '组摆出来核对，多半是两件，也防同一件在两册各登记一遍。'
      : '') +
    (tierGapTotal
      ? '样子细致程度缺口共' + tierGapTotal + '件，按册列在下面清单里。' : '') +
    (pool.length
      ? '册间引用核对：食材写明赛道引用' + refTrackCount + '处' +
        (refDangling.length
          ? '，其中' + refDangling.length + '处写的是册上没有的赛道'
          : '，都对得上十二赛道') +
        (sampleNoTrack.length
          ? '；' + sampleNoTrack.length + '味抽样食材没写赛道' : '') +
        '；编号末段跨册同名的引用组' + segmentConflicts.length + '组' +
        (missingBooks.length || partialBooks.length
          ? '（没对上的册引用数不到，先不算全册核对过）' : '') + '。'
      : '') +
    (pool.length
      ? (seqGapTotal || bad.length
          ? '编号连续性对不上的：' +
            (seqGapTotal
              ? '缺口共' + seqGapTotal + '个序号、' +
                seqGaps.length + '组，按册列在下面清单里'
              : '') +
            (bad.length
              ? (seqGapTotal ? '，' : '') + '编号暂缺或对不上的' +
                bad.length + '件，序号无从对起'
              : '') +
            '，缺号可能是退下的件，不擅自补号。'
          : '编号连续性：已摆出的件同一编号前段下序号从001起无缺号' +
            (missingBooks.length || partialBooks.length
              ? '，没对上的册缺号数不到、暂缺' : '') + '。')
      : '');
  if (pool.length) {
    text += '批次与赛道逐格核对：五十批乘十二赛道共' +
      batchTrackCells.length + '格' +
      (batchTrackMissing.length
        ? '，其中' + batchTrackMissing.length +
          '格一味都没有，列在下面清单里'
        : '，每格都登记了食材') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册逐格数不到，先不算全部核对过）' : '') + '。';
    text += (batchTrackRefill.length
        ? '缺格补录清单：' + batchTrackRefill.length +
          '格不足三味、共差' + batchTrackRefillNeed +
          '味，列在下面清单里，只摆出来待补、不擅自登记'
        : '缺格补录清单：六百格每格都登记了至少三味，没有要补录的格') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册补录数不到、暂缺）' : '') + '。' +
      '格内编号连续性复核：六百格里共复核' + cellIdChecked + '味次' +
      (cellIdIssues.length
        ? '，' + cellIdIssues.length +
          '格编号有对不上的，列在下面清单里'
        : '，格内没有重号、没有编号暂缺或对不上的、同一编号前段序号在格内无断号') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号数不到、暂缺）' : '') + '。';
    text += '逐批赛道覆盖：五十批里' +
      (batchCoverageGap.length
        ? batchCoverageGap.length + '批有赛道一味都没有，列在下面清单里'
        : '每批十二赛道都登记了食材') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册覆盖数不到、暂缺）' : '') + '。' +
      '格内同名复核：六百格里共复核' + cellNameChecked + '味次' +
      (cellNameIssues.length
        ? '，' + cellNameIssues.length +
          '格有同名多件，列在下面清单里，只摆出来核对、不擅自合并'
        : '，格内没有同名多件') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内同名数不到、暂缺）' : '') + '。' +
      '格内编号末段同名复核：六百格里共复核' + cellTailChecked + '味次' +
      (cellTailIssues.length
        ? '，' + cellTailIssues.length +
          '格有编号末段同名多件，列在下面清单里，只摆出来核对、不擅自合并'
        : '，格内没有编号末段同名多件') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内末段同名数不到、暂缺）' : '') + '。' +
      '格内编号类段与册上类名复核：六百格里共复核' + cellCatChecked + '味次' +
      (cellCatIssues.length
        ? '，' + cellCatIssues.length +
          '格有类名与编号对不上的，列在下面清单里，只摆出来核对、不擅自改名改号'
        : '，格内没有类名与编号对不上的') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内类名数不到、暂缺）' : '') + '。' +
      '格内登记单位复核：六百格里共复核' + cellUnitChecked + '味次' +
      (cellUnitIssues.length
        ? '，' + cellUnitIssues.length +
          '格有单位不是「味」的，列在下面清单里，只摆出来核对、不擅自改单位'
        : '，格内单位都照「味」登记') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内单位数不到、暂缺）' : '') + '。' +
      '格内样子细致程度复核：六百格里共复核' + cellTierChecked + '味次' +
      (cellTierIssues.length
        ? '，' + cellTierIssues.length +
          '格有样子细致程度没写明或不是近看细致的，列在下面清单里，只摆出来核对、不擅自改样子细致程度'
        : '，格内样子细致程度都照近看细致登记') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子细致程度数不到、暂缺）' : '') + '。' +
      '格内样子说明复核：六百格里共复核' + cellDescChecked + '味次' +
      (cellDescIssues.length
        ? '，' + cellDescIssues.length +
          '格有样子说明没写明的，列在下面清单里，只摆出来核对、不擅自补写'
        : '，格内样子说明都写明了') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明数不到、暂缺）' : '') + '。' +
      '格内赛道清单复核：六百格里共复核' + cellTrackChecked + '味次' +
      (cellTrackIssues.length
        ? '，' + cellTrackIssues.length +
          '格有赛道清单对不上的，列在下面清单里，只摆出来核对、不擅自改赛道清单'
        : '，格内赛道清单都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内赛道清单数不到、暂缺）' : '') + '。' +
      '格内名称写法复核：六百格里共复核' + cellNameFormChecked + '味次' +
      (cellNameFormIssues.length
        ? '，' + cellNameFormIssues.length +
          '格有名称带规格或包装后缀的，列在下面清单里，只摆出来核对、不擅自改名'
        : '，格内名称都照本名登记') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内名称写法数不到、暂缺）' : '') + '。' +
      '格内编号序号连续性复核：六百格里共复核' + cellSeqGapChecked + '味次' +
      (cellSeqGapIssues.length
        ? '，' + cellSeqGapIssues.length +
          (cellSeqGapTotal
            ? '格有编号序号缺号的、共缺' + cellSeqGapTotal + '个序号' +
              (cellSeqBadIdTotal
                ? '，另有编号暂缺或对不上的' + cellSeqBadIdTotal + '味次'
                : '')
            : '格有编号暂缺或对不上的' + cellSeqBadIdTotal + '味次') +
          '，列在下面清单里，只摆出来核对、不擅自补号'
        : '，格内同一编号前段下序号从001起无缺号') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内序号连续性数不到、暂缺）' : '') + '。' +
      '格内编号册码段复核：六百格里共复核' + cellCodeChecked + '味次' +
      (cellCodeIssues.length
        ? '，' + cellCodeIssues.length +
          '格有编号册码段不是食材册码或编号暂缺对不上的、共' +
          cellCodeBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号册码段都是食材册码') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内册码段数不到、暂缺）' : '') + '。' +
      '格内编号名段复核：六百格里共复核' + cellSlugChecked + '味次' +
      (cellSlugIssues.length
        ? '，' + cellSlugIssues.length +
          '格有编号名段与册上名对不上或编号暂缺对不上的、共' +
          cellSlugBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改名改号'
        : '，格内编号名段都与册上名对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内名段数不到、暂缺）' : '') + '。' +
      '格内复用说法复核：六百格里共复核' + cellReuseChecked + '味次' +
      (cellReuseIssues.length
        ? '，' + cellReuseIssues.length +
          '格有复用说法没写明只登记一件同一编号的、共' +
          cellReuseBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说法'
        : '，格内复用说法都写明只登记一件、同一编号') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内复用说法数不到、暂缺）' : '') + '。' +
      '格内样子说明批次说法复核：六百格里共复核' +
      cellBatchDescChecked + '味次' +
      (cellBatchDescIssues.length
        ? '，' + cellBatchDescIssues.length +
          '格有样子说明批次与登记批次对不上的、共' +
          cellBatchDescBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明批次都与登记批次对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明批次说法数不到、暂缺）' : '') + '。' +
      '格内样子说明典型食材说法复核：六百格里共复核' +
      cellDescKindChecked + '味次' +
      (cellDescKindIssues.length
        ? '，' + cellDescKindIssues.length +
          '格有样子说明没写明典型食材的、共' +
          cellDescKindBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明典型食材') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明典型食材说法数不到、暂缺）' : '') + '。' +
      '格内样子说明赛道说法复核：六百格里共复核' +
      cellDescTrackChecked + '味次' +
      (cellDescTrackIssues.length
        ? '，' + cellDescTrackIssues.length +
          '格有样子说明赛道说法对不上的、共' +
          cellDescTrackBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明哪几条赛道共用或哪条赛道用') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明赛道说法数不到、暂缺）' : '') + '。' +
      '格内编号序号首件复核：六百格里共复核' +
      cellSeqOneChecked + '味次' +
      (cellSeqOneIssues.length
        ? '，' + cellSeqOneIssues.length +
          '格有编号序号不是001的、共' +
          cellSeqOneBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内抽样件编号序号都是001') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号序号首件数不到、暂缺）' : '') + '。' +
      '格内样子说明抽样说法复核：六百格里共复核' +
      cellDescSampleChecked + '味次' +
      (cellDescSampleIssues.length
        ? '，' + cellDescSampleIssues.length +
          '格有样子说明没写明十二赛道抽样的、共' +
          cellDescSampleBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明十二赛道抽样') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明抽样说法数不到、暂缺）' : '') + '。' +
      '格内样子说明共用说法复核：六百格里共复核' +
      cellDescShareChecked + '味次' +
      (cellDescShareIssues.length
        ? '，' + cellDescShareIssues.length +
          '格有样子说明共用与单用写反或没写清的、共' +
          cellDescShareBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明共用与单用都写清') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明共用说法数不到、暂缺）' : '') + '。' +
      '格内样子说明赛道顺序复核：六百格里共复核' +
      cellDescTrackOrderChecked + '味次' +
      (cellDescTrackOrderIssues.length
        ? '，' + cellDescTrackOrderIssues.length +
          '格有样子说明赛道顺序与册上清单对不上的、共' +
          cellDescTrackOrderBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明赛道顺序都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明赛道顺序数不到、暂缺）' : '') + '。' +
      '格内样子说明句尾复核：六百格里共复核' +
      cellDescEndingChecked + '味次' +
      (cellDescEndingIssues.length
        ? '，' + cellDescEndingIssues.length +
          '格有样子说明句尾没写清的、共' +
          cellDescEndingBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明句尾都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明句尾数不到、暂缺）' : '') + '。' +
      '格内样子说明句首复核：六百格里共复核' +
      cellDescOpeningChecked + '味次' +
      (cellDescOpeningIssues.length
        ? '，' + cellDescOpeningIssues.length +
          '格有样子说明句首没写清的、共' +
          cellDescOpeningBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明句首都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明句首数不到、暂缺）' : '') + '。' +
      '格内样子说明整句复核：六百格里共复核' +
      cellDescWholeChecked + '味次' +
      (cellDescWholeIssues.length
        ? '，' + cellDescWholeIssues.length +
          '格有样子说明整句对不上的、共' +
          cellDescWholeBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明整句都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明整句数不到、暂缺）' : '') + '。' +
      '格内样子说明标点复核：六百格里共复核' +
      cellDescPunctChecked + '味次' +
      (cellDescPunctIssues.length
        ? '，' + cellDescPunctIssues.length +
          '格有样子说明标点对不上的、共' +
          cellDescPunctBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明标点都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明标点数不到、暂缺）' : '') + '。' +
      '格内样子说明字数复核：六百格里共复核' +
      cellDescLenChecked + '味次' +
      (cellDescLenIssues.length
        ? '，' + cellDescLenIssues.length +
          '格有样子说明字数对不上的、共' +
          cellDescLenBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改说明'
        : '，格内样子说明字数都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内样子说明字数数不到、暂缺）' : '') + '。' +
      '格内编号名段长度复核：六百格里共复核' +
      cellSlugLenChecked + '味次' +
      (cellSlugLenIssues.length
        ? '，' + cellSlugLenIssues.length +
          '格有编号名段长度对不上的、共' +
          cellSlugLenBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号名段长度都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号名段长度数不到、暂缺）' : '') + '。' +
      '格内名称字数复核：六百格里共复核' +
      cellNameLenChecked + '味次' +
      (cellNameLenIssues.length
        ? '，' + cellNameLenIssues.length +
          '格有名称字数对不上的、共' +
          cellNameLenBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改名'
        : '，格内名称字数都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内名称字数数不到、暂缺）' : '') + '。' +
      '格内共用赛道数复核：六百格里共复核' +
      cellTrackCountChecked + '味次' +
      (cellTrackCountIssues.length
        ? '，' + cellTrackCountIssues.length +
          '格有共用赛道数对不上的、共' +
          cellTrackCountBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改赛道'
        : '，格内共用赛道数都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内共用赛道数数不到、暂缺）' : '') + '。' +
      '格内编号总长复核：六百格里共复核' +
      cellIdLenChecked + '味次' +
      (cellIdLenIssues.length
        ? '，' + cellIdLenIssues.length +
          '格有编号总长对不上的、共' +
          cellIdLenBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号总长都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号总长数不到、暂缺）' : '') + '。' +
      '格内编号连字符段数复核：六百格里共复核' +
      cellIdSegChecked + '味次' +
      (cellIdSegIssues.length
        ? '，' + cellIdSegIssues.length +
          '格有编号连字符段数对不上的、共' +
          cellIdSegBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号连字符段数都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号连字符段数数不到、暂缺）' : '') + '。' +
      '格内编号首段记号复核：六百格里共复核' +
      cellIdHeadChecked + '味次' +
      (cellIdHeadIssues.length
        ? '，' + cellIdHeadIssues.length +
          '格有编号首段记号对不上的、共' +
          cellIdHeadBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号首段记号都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号首段记号数不到、暂缺）' : '') + '。' +
      '格内编号末段序号位数复核：六百格里共复核' +
      cellSeqLenChecked + '味次' +
      (cellSeqLenIssues.length
        ? '，' + cellSeqLenIssues.length +
          '格有编号末段序号位数对不上的、共' +
          cellSeqLenBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号末段序号位数都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号末段序号位数数不到、暂缺）' : '') + '。' +
      '格内编号名段小写字母复核：六百格里共复核' +
      cellSlugCaseChecked + '味次' +
      (cellSlugCaseIssues.length
        ? '，' + cellSlugCaseIssues.length +
          '格有编号名段小写字母对不上的、共' +
          cellSlugCaseBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号名段小写字母都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号名段小写字母数不到、暂缺）' : '') + '。' +
      '格内编号类段小写字母复核：六百格里共复核' +
      cellCatCaseChecked + '味次' +
      (cellCatCaseIssues.length
        ? '，' + cellCatCaseIssues.length +
          '格有编号类段小写字母对不上的、共' +
          cellCatCaseBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号类段小写字母都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号类段小写字母数不到、暂缺）' : '') + '。' +
      '格内编号册码段小写字母复核：六百格里共复核' +
      cellCodeCaseChecked + '味次' +
      (cellCodeCaseIssues.length
        ? '，' + cellCodeCaseIssues.length +
          '格有编号册码段小写字母对不上的、共' +
          cellCodeCaseBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号册码段小写字母都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号册码段小写字母数不到、暂缺）' : '') + '。' +
      '格内编号册码段长度复核：六百格里共复核' +
      cellCodeLenChecked + '味次' +
      (cellCodeLenIssues.length
        ? '，' + cellCodeLenIssues.length +
          '格有编号册码段长度对不上的、共' +
          cellCodeLenBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号册码段长度都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号册码段长度数不到、暂缺）' : '') + '。' +
      '格内编号类段长度复核：六百格里共复核' +
      cellCatLenChecked + '味次' +
      (cellCatLenIssues.length
        ? '，' + cellCatLenIssues.length +
          '格有编号类段长度对不上的、共' +
          cellCatLenBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号类段长度都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号类段长度数不到、暂缺）' : '') + '。' +
      '格内编号首段长度复核：六百格里共复核' +
      cellHeadLenChecked + '味次' +
      (cellHeadLenIssues.length
        ? '，' + cellHeadLenIssues.length +
          '格有编号首段长度对不上的、共' +
          cellHeadLenBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号首段长度都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号首段长度数不到、暂缺）' : '') + '。' +
      '格内编号段间无空段复核：六百格里共复核' +
      cellIdGapChecked + '味次' +
      (cellIdGapIssues.length
        ? '，' + cellIdGapIssues.length +
          '格有编号段间无空段对不上的、共' +
          cellIdGapBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号段间无空段都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号段间无空段数不到、暂缺）' : '') + '。' +
      '格内编号全段小写复核：六百格里共复核' +
      cellIdCaseChecked + '味次' +
      (cellIdCaseIssues.length
        ? '，' + cellIdCaseIssues.length +
          '格有编号全段小写对不上的、共' +
          cellIdCaseBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号全段小写都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号全段小写数不到、暂缺）' : '') + '。' +
      '格内编号末段纯数字复核：六百格里共复核' +
      cellIdTailDigitChecked + '味次' +
      (cellIdTailDigitIssues.length
        ? '，' + cellIdTailDigitIssues.length +
          '格有编号末段纯数字对不上的、共' +
          cellIdTailDigitBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号末段纯数字都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号末段纯数字数不到、暂缺）' : '') + '。' +
      '格内编号首段纯小写字母复核：六百格里共复核' +
      cellIdHeadAlphaChecked + '味次' +
      (cellIdHeadAlphaIssues.length
        ? '，' + cellIdHeadAlphaIssues.length +
          '格有编号首段纯小写字母对不上的、共' +
          cellIdHeadAlphaBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号首段纯小写字母都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号首段纯小写字母数不到、暂缺）' : '') + '。' +
      '格内编号连字符个数复核：六百格里共复核' +
      cellIdHyphenChecked + '味次' +
      (cellIdHyphenIssues.length
        ? '，' + cellIdHyphenIssues.length +
          '格有编号连字符个数对不上的、共' +
          cellIdHyphenBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号连字符个数都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号连字符个数数不到、暂缺）' : '') + '。' +
      '格内编号字符复核：六百格里共复核' +
      cellIdCharsetChecked + '味次' +
      (cellIdCharsetIssues.length
        ? '，' + cellIdCharsetIssues.length +
          '格有编号字符对不上的、共' +
          cellIdCharsetBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号字符都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号字符数不到、暂缺）' : '') + '。' +
      '格内编号首尾无连字符复核：六百格里共复核' +
      cellIdEdgeChecked + '味次' +
      (cellIdEdgeIssues.length
        ? '，' + cellIdEdgeIssues.length +
          '格有编号首尾无连字符对不上的、共' +
          cellIdEdgeBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号首尾无连字符都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号首尾无连字符数不到、暂缺）' : '') + '。' +
      '格内编号无连续连字符复核：六百格里共复核' +
      cellIdDoubleChecked + '味次' +
      (cellIdDoubleIssues.length
        ? '，' + cellIdDoubleIssues.length +
          '格有编号无连续连字符对不上的、共' +
          cellIdDoubleBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号无连续连字符都对得上') +
      (missingBooks.length || partialBooks.length
        ? '（没对上的册格内编号无连续连字符数不到、暂缺）' : '') + '。' +
      '格内编号无空格复核：六百格里共复核' +
      cellIdSpaceChecked + '味次' +
      (cellIdSpaceIssues.length
        ? '，' + cellIdSpaceIssues.length +
          '格有编号无空格对不上的、共' +
          cellIdSpaceBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号无空格都对得上') +
      (missingBooks.length
        ? '（没对上的册格内编号无空格数不到、暂缺）' : '') + '。' +
      '格内编号无下划线复核：六百格里共复核' +
      cellIdUnderChecked + '味次' +
      (cellIdUnderIssues.length
        ? '，' + cellIdUnderIssues.length +
          '格有编号无下划线对不上的、共' +
          cellIdUnderBadTotal + '味次，列在下面清单里，只摆出来核对、不擅自改号'
        : '，格内编号无下划线都对得上') +
      (missingBooks.length
        ? '（没对上的册格内编号无下划线数不到、暂缺）' : '') + '。' ;
  }
  var checkText;
  if (dup.length || bad.length) {
    checkText = '编号有对不上的：' +
      (dup.length ? '重号' + dup.length + '个' +
        (idCrossBook.length ? '（其中' + idCrossBook.length +
          '个同一编号摆进了两册以上，是跨册冲突）' : '') : '') +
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
        ? '；' + tierMissing.length + '件主要样子细致程度还没写明' : '') +
      (descMissing.length
        ? '；另有' + descMissing.length +
          '件样子说明还没写明，摆出来待补，不挡照编号取用' : '') +
      (foodBatchCounts.sampleNoBatch
        ? '；' + foodBatchCounts.sampleNoBatch + '味抽样食材批次还没写明' : '') +
      (segmentConflicts.length
        ? '；编号末段同名却分属不同册的' + segmentConflicts.length +
          '组摆出来核对，不擅自合并、不擅自改号' : '') +
      (refDangling.length
        ? '；' + refDangling.length + '处赛道引用写的是册上没有的赛道' : '') +
      (sampleNoTrack.length
        ? '；' + sampleNoTrack.length + '味抽样食材没写赛道、引用对不上' : '') +
      (seqGapTotal
        ? '；编号缺号' + seqGapTotal + '个摆出来核对，可能是退下的件，不擅自补号' : '') +
      (cellIdIssues.length
        ? '；' + cellIdIssues.length + '格格内编号有对不上的，摆出来核对' : '') +
      (cellNameIssues.length
        ? '；' + cellNameIssues.length + '格格内同名多件摆出来核对，不擅自合并' : '') +
      (cellTailIssues.length
        ? '；' + cellTailIssues.length + '格格内编号末段同名多件摆出来核对，不擅自合并' : '') +
      (cellCatIssues.length
        ? '；' + cellCatIssues.length + '格格内类名与编号对不上摆出来核对，不擅自改名改号' : '') +
      (cellUnitIssues.length
        ? '；' + cellUnitIssues.length + '格格内单位不是「味」摆出来核对，不擅自改单位' : '') +
      (cellTierIssues.length
        ? '；' + cellTierIssues.length + '格格内样子细致程度没写明或不是近看细致摆出来核对，不擅自改样子细致程度' : '') +
      (cellDescIssues.length
        ? '；' + cellDescIssues.length + '格格内样子说明没写明摆出来核对，不擅自补写' : '') +
      (cellTrackIssues.length
        ? '；' + cellTrackIssues.length + '格格内赛道清单对不上摆出来核对，不擅自改赛道清单' : '') +
      (cellNameFormIssues.length
        ? '；' + cellNameFormIssues.length + '格格内名称带规格或包装后缀摆出来核对，不擅自改名' : '') +
      (cellSeqGapIssues.length
        ? '；' + cellSeqGapIssues.length + '格格内编号序号对不上摆出来核对，不擅自补号' : '') +
      (cellCodeIssues.length
        ? '；' + cellCodeIssues.length + '格格内编号册码段对不上摆出来核对，不擅自改号' : '') +
      (cellSlugIssues.length
        ? '；' + cellSlugIssues.length + '格格内编号名段与册上名对不上摆出来核对，不擅自改名改号' : '') +
      (cellReuseIssues.length
        ? '；' + cellReuseIssues.length + '格格内复用说法没写明只登记一件同一编号摆出来核对，不擅自改说法' : '') +
      (cellBatchDescIssues.length
        ? '；' + cellBatchDescIssues.length + '格格内样子说明批次与登记批次对不上摆出来核对，不擅自改说明' : '') +
      (cellDescKindIssues.length
        ? '；' + cellDescKindIssues.length + '格格内样子说明没写明典型食材摆出来核对，不擅自改说明' : '') +
      (cellDescTrackIssues.length
        ? '；' + cellDescTrackIssues.length + '格格内样子说明赛道说法对不上摆出来核对，不擅自改说明' : '') +
      (cellSeqOneIssues.length
        ? '；' + cellSeqOneIssues.length + '格格内编号序号不是001摆出来核对，不擅自改号' : '') +
      (cellDescSampleIssues.length
        ? '；' + cellDescSampleIssues.length + '格格内样子说明没写明十二赛道抽样摆出来核对，不擅自改说明' : '') +
      (cellDescShareIssues.length
        ? '；' + cellDescShareIssues.length + '格格内样子说明共用与单用写反或没写清摆出来核对，不擅自改说明' : '') +
      (cellDescTrackOrderIssues.length
        ? '；' + cellDescTrackOrderIssues.length + '格格内样子说明赛道顺序与册上清单对不上摆出来核对，不擅自改说明' : '') +
      (cellDescEndingIssues.length
        ? '；' + cellDescEndingIssues.length + '格格内样子说明句尾没写清摆出来核对，不擅自改说明' : '') +
      (cellDescOpeningIssues.length
        ? '；' + cellDescOpeningIssues.length + '格格内样子说明句首没写清摆出来核对，不擅自改说明' : '') +
      (cellDescWholeIssues.length
        ? '；' + cellDescWholeIssues.length + '格格内样子说明整句对不上摆出来核对，不擅自改说明' : '') +
      (cellDescPunctIssues.length
        ? '；' + cellDescPunctIssues.length + '格格内样子说明标点对不上摆出来核对，不擅自改说明' : '') +
      (cellDescLenIssues.length
        ? '；' + cellDescLenIssues.length + '格格内样子说明字数对不上摆出来核对，不擅自改说明' : '') +
      (cellSlugLenIssues.length
        ? '；' + cellSlugLenIssues.length + '格格内编号名段长度对不上摆出来核对，不擅自改号' : '') +
      (cellNameLenIssues.length
        ? '；' + cellNameLenIssues.length + '格格内名称字数对不上摆出来核对，不擅自改名' : '') +
      (cellTrackCountIssues.length
        ? '；' + cellTrackCountIssues.length + '格格内共用赛道数对不上摆出来核对，不擅自改赛道' : '') +
      (cellIdLenIssues.length
        ? '；' + cellIdLenIssues.length + '格格内编号总长对不上摆出来核对，不擅自改号' : '') +
      (cellIdSegIssues.length
        ? '；' + cellIdSegIssues.length + '格格内编号连字符段数对不上摆出来核对，不擅自改号' : '') +
      (cellIdHeadIssues.length
        ? '；' + cellIdHeadIssues.length + '格格内编号首段记号对不上摆出来核对，不擅自改号' : '') +
      (cellSeqLenIssues.length
        ? '；' + cellSeqLenIssues.length + '格格内编号末段序号位数对不上摆出来核对，不擅自改号' : '') +
      (cellSlugCaseIssues.length
        ? '；' + cellSlugCaseIssues.length + '格格内编号名段小写字母对不上摆出来核对，不擅自改号' : '') +
      (cellCatCaseIssues.length
        ? '；' + cellCatCaseIssues.length + '格格内编号类段小写字母对不上摆出来核对，不擅自改号' : '') +
      (cellCodeCaseIssues.length
        ? '；' + cellCodeCaseIssues.length + '格格内编号册码段小写字母对不上摆出来核对，不擅自改号' : '') +
      (cellCodeLenIssues.length
        ? '；' + cellCodeLenIssues.length + '格格内编号册码段长度对不上摆出来核对，不擅自改号' : '') +
      (cellCatLenIssues.length
        ? '；' + cellCatLenIssues.length + '格格内编号类段长度对不上摆出来核对，不擅自改号' : '') +
      (cellHeadLenIssues.length
        ? '；' + cellHeadLenIssues.length + '格格内编号首段长度对不上摆出来核对，不擅自改号' : '') +
      (cellIdGapIssues.length
        ? '；' + cellIdGapIssues.length + '格格内编号段间无空段对不上摆出来核对，不擅自改号' : '') +
      (cellIdCaseIssues.length
        ? '；' + cellIdCaseIssues.length + '格格内编号全段小写对不上摆出来核对，不擅自改号' : '') +
      (cellIdTailDigitIssues.length
        ? '；' + cellIdTailDigitIssues.length + '格格内编号末段纯数字对不上摆出来核对，不擅自改号' : '') +
      (cellIdHeadAlphaIssues.length
        ? '；' + cellIdHeadAlphaIssues.length + '格格内编号首段纯小写字母对不上摆出来核对，不擅自改号' : '') +
      (cellIdHyphenIssues.length
        ? '；' + cellIdHyphenIssues.length + '格格内编号连字符个数对不上摆出来核对，不擅自改号' : '') +
      (cellIdCharsetIssues.length
        ? '；' + cellIdCharsetIssues.length + '格格内编号字符对不上摆出来核对，不擅自改号' : '') +
      (cellIdEdgeIssues.length
        ? '；' + cellIdEdgeIssues.length + '格格内编号首尾无连字符对不上摆出来核对，不擅自改号' : '') +
      (cellIdDoubleIssues.length
        ? '；' + cellIdDoubleIssues.length + '格格内编号无连续连字符对不上摆出来核对，不擅自改号' : '') +
      (cellIdSpaceIssues.length
        ? '；' + cellIdSpaceIssues.length + '格格内编号无空格对不上摆出来核对，不擅自改号' : '') +
      (cellIdUnderIssues.length
        ? '；' + cellIdUnderIssues.length + '格格内编号无下划线对不上摆出来核对，不擅自改号' : '') +
      (clean ? '。册子都对齐了。'
        : (missingBooks.length || partialBooks.length)
          ? '。没对上的那几册还不能算核对齐。'
          : '。上面没写明的补齐前还不能算核对齐。');
  }
  return {
    key: 'audit', name: '册子对一对',
    books: col.books.map(function (b) {
      return { key: b.key, name: b.name, status: b.status,
        registered: b.registered, knownCount: b.knownCount,
        countText: b.countText };
    }),
    registered: registered, knownCount: known, poolCount: pool.length,
    missingBooks: missingBooks, partialBooks: partialBooks,
    dup: dup.slice(0, cap), dupCount: dup.length,
    idCrossBook: idCrossBook.slice(0, cap),
    idCrossBookCount: idCrossBook.length,
    segmentConflicts: segmentConflicts.slice(0, cap),
    segmentConflictCount: segmentConflicts.length,
    refTrackCount: refTrackCount,
    refDangling: refDangling.slice(0, cap),
    refDanglingCount: refDangling.length,
    sampleNoTrack: sampleNoTrack.slice(0, cap),
    sampleNoTrackCount: sampleNoTrack.length,
    refCrossBookCount: segmentConflicts.length,
    seqGaps: seqGaps.slice(0, cap),
    seqGapGroupCount: seqGaps.length,
    seqGapTotal: seqGapTotal,
    seqGapsByBook: seqGapsByBook,
    batchTrackCells: batchTrackCells,
    batchTrackMissing: batchTrackMissing.slice(0, cap),
    batchTrackMissingCount: batchTrackMissing.length,
    batchTrackRefill: batchTrackRefill.slice(0, cap),
    batchTrackRefillCount: batchTrackRefill.length,
    batchTrackRefillNeed: batchTrackRefillNeed,
    cellIdIssues: cellIdIssues.slice(0, cap),
    cellIdIssueCount: cellIdIssues.length,
    cellIdChecked: cellIdChecked,
    batchCoverage: batchCoverage,
    batchCoverageGapCount: batchCoverageGap.length,
    cellNameIssues: cellNameIssues.slice(0, cap),
    cellNameIssueCount: cellNameIssues.length,
    cellNameChecked: cellNameChecked,
    cellTailIssues: cellTailIssues.slice(0, cap),
    cellTailIssueCount: cellTailIssues.length,
    cellTailChecked: cellTailChecked,
    cellCatIssues: cellCatIssues.slice(0, cap),
    cellCatIssueCount: cellCatIssues.length,
    cellCatChecked: cellCatChecked,
    cellUnitIssues: cellUnitIssues.slice(0, cap),
    cellUnitIssueCount: cellUnitIssues.length,
    cellUnitChecked: cellUnitChecked,
    cellTierIssues: cellTierIssues.slice(0, cap),
    cellTierIssueCount: cellTierIssues.length,
    cellTierChecked: cellTierChecked,
    cellDescIssues: cellDescIssues.slice(0, cap),
    cellDescIssueCount: cellDescIssues.length,
    cellDescChecked: cellDescChecked,
    cellTrackIssues: cellTrackIssues.slice(0, cap),
    cellTrackIssueCount: cellTrackIssues.length,
    cellTrackChecked: cellTrackChecked,
    cellNameFormIssues: cellNameFormIssues.slice(0, cap),
    cellNameFormIssueCount: cellNameFormIssues.length,
    cellNameFormChecked: cellNameFormChecked,
    cellSeqGapIssues: cellSeqGapIssues.slice(0, cap),
    cellSeqGapIssueCount: cellSeqGapIssues.length,
    cellSeqGapChecked: cellSeqGapChecked,
    cellSeqGapTotal: cellSeqGapTotal,
    cellSeqBadIdTotal: cellSeqBadIdTotal,
    cellCodeIssues: cellCodeIssues.slice(0, cap),
    cellCodeIssueCount: cellCodeIssues.length,
    cellCodeChecked: cellCodeChecked,
    cellCodeBadTotal: cellCodeBadTotal,
    cellSlugIssues: cellSlugIssues.slice(0, cap),
    cellSlugIssueCount: cellSlugIssues.length,
    cellSlugChecked: cellSlugChecked,
    cellSlugBadTotal: cellSlugBadTotal,
    cellReuseIssues: cellReuseIssues.slice(0, cap),
    cellReuseIssueCount: cellReuseIssues.length,
    cellReuseChecked: cellReuseChecked,
    cellReuseBadTotal: cellReuseBadTotal,
    cellBatchDescIssues: cellBatchDescIssues.slice(0, cap),
    cellBatchDescIssueCount: cellBatchDescIssues.length,
    cellBatchDescChecked: cellBatchDescChecked,
    cellBatchDescBadTotal: cellBatchDescBadTotal,
    cellDescKindIssues: cellDescKindIssues.slice(0, cap),
    cellDescKindIssueCount: cellDescKindIssues.length,
    cellDescKindChecked: cellDescKindChecked,
    cellDescKindBadTotal: cellDescKindBadTotal,
    cellDescTrackIssues: cellDescTrackIssues.slice(0, cap),
    cellDescTrackIssueCount: cellDescTrackIssues.length,
    cellDescTrackChecked: cellDescTrackChecked,
    cellDescTrackBadTotal: cellDescTrackBadTotal,
    cellSeqOneIssues: cellSeqOneIssues.slice(0, cap),
    cellSeqOneIssueCount: cellSeqOneIssues.length,
    cellSeqOneChecked: cellSeqOneChecked,
    cellSeqOneBadTotal: cellSeqOneBadTotal,
    cellDescSampleIssues: cellDescSampleIssues.slice(0, cap),
    cellDescSampleIssueCount: cellDescSampleIssues.length,
    cellDescSampleChecked: cellDescSampleChecked,
    cellDescSampleBadTotal: cellDescSampleBadTotal,
    cellDescShareIssues: cellDescShareIssues.slice(0, cap),
    cellDescShareIssueCount: cellDescShareIssues.length,
    cellDescShareChecked: cellDescShareChecked,
    cellDescShareBadTotal: cellDescShareBadTotal,
    cellDescTrackOrderIssues: cellDescTrackOrderIssues.slice(0, cap),
    cellDescTrackOrderIssueCount: cellDescTrackOrderIssues.length,
    cellDescTrackOrderChecked: cellDescTrackOrderChecked,
    cellDescTrackOrderBadTotal: cellDescTrackOrderBadTotal,
    cellDescEndingIssues: cellDescEndingIssues.slice(0, cap),
    cellDescEndingIssueCount: cellDescEndingIssues.length,
    cellDescEndingChecked: cellDescEndingChecked,
    cellDescEndingBadTotal: cellDescEndingBadTotal,
    cellDescOpeningIssues: cellDescOpeningIssues.slice(0, cap),
    cellDescOpeningIssueCount: cellDescOpeningIssues.length,
    cellDescOpeningChecked: cellDescOpeningChecked,
    cellDescOpeningBadTotal: cellDescOpeningBadTotal,
    cellDescWholeIssues: cellDescWholeIssues.slice(0, cap),
    cellDescWholeIssueCount: cellDescWholeIssues.length,
    cellDescWholeChecked: cellDescWholeChecked,
    cellDescWholeBadTotal: cellDescWholeBadTotal,
    cellDescPunctIssues: cellDescPunctIssues.slice(0, cap),
    cellDescPunctIssueCount: cellDescPunctIssues.length,
    cellDescPunctChecked: cellDescPunctChecked,
    cellDescPunctBadTotal: cellDescPunctBadTotal,
    cellDescLenIssues: cellDescLenIssues.slice(0, cap),
    cellDescLenIssueCount: cellDescLenIssues.length,
    cellDescLenChecked: cellDescLenChecked,
    cellDescLenBadTotal: cellDescLenBadTotal,
    cellSlugLenIssues: cellSlugLenIssues.slice(0, cap),
    cellSlugLenIssueCount: cellSlugLenIssues.length,
    cellSlugLenChecked: cellSlugLenChecked,
    cellSlugLenBadTotal: cellSlugLenBadTotal,
    cellNameLenIssues: cellNameLenIssues.slice(0, cap),
    cellNameLenIssueCount: cellNameLenIssues.length,
    cellNameLenChecked: cellNameLenChecked,
    cellNameLenBadTotal: cellNameLenBadTotal,
    cellTrackCountIssues: cellTrackCountIssues.slice(0, cap),
    cellTrackCountIssueCount: cellTrackCountIssues.length,
    cellTrackCountChecked: cellTrackCountChecked,
    cellTrackCountBadTotal: cellTrackCountBadTotal,
    cellIdLenIssues: cellIdLenIssues.slice(0, cap),
    cellIdLenIssueCount: cellIdLenIssues.length,
    cellIdLenChecked: cellIdLenChecked,
    cellIdLenBadTotal: cellIdLenBadTotal,
    cellIdSegIssues: cellIdSegIssues.slice(0, cap),
    cellIdSegIssueCount: cellIdSegIssues.length,
    cellIdSegChecked: cellIdSegChecked,
    cellIdSegBadTotal: cellIdSegBadTotal,
    cellIdHeadIssues: cellIdHeadIssues.slice(0, cap),
    cellIdHeadIssueCount: cellIdHeadIssues.length,
    cellIdHeadChecked: cellIdHeadChecked,
    cellIdHeadBadTotal: cellIdHeadBadTotal,
    cellSeqLenIssues: cellSeqLenIssues.slice(0, cap),
    cellSeqLenIssueCount: cellSeqLenIssues.length,
    cellSeqLenChecked: cellSeqLenChecked,
    cellSeqLenBadTotal: cellSeqLenBadTotal,
    cellSlugCaseIssues: cellSlugCaseIssues.slice(0, cap),
    cellSlugCaseIssueCount: cellSlugCaseIssues.length,
    cellSlugCaseChecked: cellSlugCaseChecked,
    cellSlugCaseBadTotal: cellSlugCaseBadTotal,
    cellCatCaseIssues: cellCatCaseIssues.slice(0, cap),
    cellCatCaseIssueCount: cellCatCaseIssues.length,
    cellCatCaseChecked: cellCatCaseChecked,
    cellCatCaseBadTotal: cellCatCaseBadTotal,
    cellCodeCaseIssues: cellCodeCaseIssues.slice(0, cap),
    cellCodeCaseIssueCount: cellCodeCaseIssues.length,
    cellCodeCaseChecked: cellCodeCaseChecked,
    cellCodeCaseBadTotal: cellCodeCaseBadTotal,
    cellCodeLenIssues: cellCodeLenIssues.slice(0, cap),
    cellCodeLenIssueCount: cellCodeLenIssues.length,
    cellCodeLenChecked: cellCodeLenChecked,
    cellCodeLenBadTotal: cellCodeLenBadTotal,
    cellCatLenIssues: cellCatLenIssues.slice(0, cap),
    cellCatLenIssueCount: cellCatLenIssues.length,
    cellCatLenChecked: cellCatLenChecked,
    cellCatLenBadTotal: cellCatLenBadTotal,
    cellHeadLenIssues: cellHeadLenIssues.slice(0, cap),
    cellHeadLenIssueCount: cellHeadLenIssues.length,
    cellHeadLenChecked: cellHeadLenChecked,
    cellHeadLenBadTotal: cellHeadLenBadTotal,
    cellIdGapIssues: cellIdGapIssues.slice(0, cap),
    cellIdGapIssueCount: cellIdGapIssues.length,
    cellIdGapChecked: cellIdGapChecked,
    cellIdGapBadTotal: cellIdGapBadTotal,
    cellIdCaseIssues: cellIdCaseIssues.slice(0, cap),
    cellIdCaseIssueCount: cellIdCaseIssues.length,
    cellIdCaseChecked: cellIdCaseChecked,
    cellIdCaseBadTotal: cellIdCaseBadTotal,
    cellIdTailDigitIssues: cellIdTailDigitIssues.slice(0, cap),
    cellIdTailDigitIssueCount: cellIdTailDigitIssues.length,
    cellIdTailDigitChecked: cellIdTailDigitChecked,
    cellIdTailDigitBadTotal: cellIdTailDigitBadTotal,
    cellIdHeadAlphaIssues: cellIdHeadAlphaIssues.slice(0, cap),
    cellIdHeadAlphaIssueCount: cellIdHeadAlphaIssues.length,
    cellIdHeadAlphaChecked: cellIdHeadAlphaChecked,
    cellIdHeadAlphaBadTotal: cellIdHeadAlphaBadTotal,
    cellIdHyphenIssues: cellIdHyphenIssues.slice(0, cap),
    cellIdHyphenIssueCount: cellIdHyphenIssues.length,
    cellIdHyphenChecked: cellIdHyphenChecked,
    cellIdHyphenBadTotal: cellIdHyphenBadTotal,
    cellIdCharsetIssues: cellIdCharsetIssues.slice(0, cap),
    cellIdCharsetIssueCount: cellIdCharsetIssues.length,
    cellIdCharsetChecked: cellIdCharsetChecked,
    cellIdCharsetBadTotal: cellIdCharsetBadTotal,
    cellIdEdgeIssues: cellIdEdgeIssues.slice(0, cap),
    cellIdEdgeIssueCount: cellIdEdgeIssues.length,
    cellIdEdgeChecked: cellIdEdgeChecked,
    cellIdEdgeBadTotal: cellIdEdgeBadTotal,
    cellIdDoubleIssues: cellIdDoubleIssues.slice(0, cap),
    cellIdDoubleIssueCount: cellIdDoubleIssues.length,
    cellIdDoubleChecked: cellIdDoubleChecked,
    cellIdDoubleBadTotal: cellIdDoubleBadTotal,
    cellIdSpaceIssues: cellIdSpaceIssues.slice(0, cap),
    cellIdSpaceIssueCount: cellIdSpaceIssues.length,
    cellIdSpaceChecked: cellIdSpaceChecked,
    cellIdSpaceBadTotal: cellIdSpaceBadTotal,
    cellIdUnderIssues: cellIdUnderIssues.slice(0, cap),
    cellIdUnderIssueCount: cellIdUnderIssues.length,
    cellIdUnderChecked: cellIdUnderChecked,
    cellIdUnderBadTotal: cellIdUnderBadTotal,
    tierGapsByBook: tierGapsByBook, tierGapTotal: tierGapTotal,
    pointedByBook: pointedByBook, descGapsByBook: descGapsByBook,
    reuseTrackCount: reuseTrackCount, reusePlaceCount: reusePlaceCount,
    bad: bad.slice(0, cap), badCount: bad.length,
    sameName: sameName.slice(0, cap), sameNameCount: sameName.length,
    sameNameSameBookCount: sameNameSameBookCount,
    sameNameCrossBookCount: sameNameCrossBookCount,
    descMissing: descMissing.slice(0, cap),
    descMissingCount: descMissing.length,
    pointedCount: pointedCount, shapeOnlyCount: shapeOnlyCount,
    foodBatchCounts: foodBatchCounts,
    tierMissing: tierMissing.slice(0, cap),
    tierMissingCount: tierMissing.length,
    tierCounts: tierCounts,
    reuseProof: reuseProof.slice(0, cap),
    reuseProofCount: reuseProof.length,
    clean: clean, text: text, checkText: checkText,
  };
}
function asset452ReuseAudit() { return _a452AuditOf(_a452Collect()); }

/* ---------- 十二赛道抽样第五十批与菜单调用缺口（只读） ---------- */
function _a452SampleOf(col) {
  var tracks = ASSET452_TRACKS.map(function (t) {
    var names = ASSET452_SAMPLE
      .filter(function (s) { return s.tracks.indexOf(t.key) >= 0; })
      .map(function (s) { return s.name; });
    return { key: t.key, name: t.name, sampleCount: names.length, names: names };
  });
  var shared = ASSET452_SAMPLE.filter(function (s) { return s.tracks.length > 1; });
  var gap = null;
  if (col.stockNames !== null && col.recipeUse !== null) {
    var stockSet = Object.create(null);
    col.stockNames.forEach(function (n) { stockSet[n] = true; });
    var calledNames = Object.keys(col.recipeUse.byInv).sort();
    var missingNames = calledNames.filter(function (n) { return !stockSet[n]; });
    var cap = ASSET452_PARAMS.listNameCap;
    var missingPacking = missingNames.filter(function (n) {
      return _a452CatOf(n) === 'packing';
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
        !!col.stockNames.truncated,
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
            col.stockNames.truncated
          ? '；账上行数多，这回只翻了前' + ASSET452_PARAMS.rowCap +
            '行，其余没摆进来' : '') +
        '。缺口只摆出来看，不在这册里补账。',
    };
  }
  var batch50Gap = col.batch50.filter(function (e) {
    return e.inStock === false && e.called === true;
  });
  var _foodBook450 = (col.books || []).filter(function (b) {
    return b.key === 'food';
  })[0];
  var cumulative = col.prevBatchCount === null ||
      !_foodBook450 || _foodBook450.status !== 'registered' ? null
    : col.prevBatchCount + ASSET452_SAMPLE.length - col.overlapPrev;
  /* 累计对账照现账数包装件：抽样件里类名是包装消耗的
   * 不算味，味数 = 累计件数 - 包装件数，不写死九件。 */
  var packingCumulative = cumulative === null ? null
    : _foodBook450.entries.filter(function (e) {
        return e.sample && (e.catName === '包装消耗' ||
          (e.id && e.id.indexOf('-packing-') >= 0));
      }).length;
  var cumulativeFlavor = cumulative === null ? null
    : cumulative - packingCumulative;
  var planText = '主库初期' + ASSET452_PLAN.mainLow + '到' +
    ASSET452_PLAN.mainHigh + '种、单店' + ASSET452_PLAN.storeLow + '到' +
    ASSET452_PLAN.storeHigh + '种，都是规划参考，不是现账已经建好的数；' +
    (cumulative !== null
      ? '五十批抽样加起来登记了' + cumulativeFlavor + '味典型食材（另包装' + packingCumulative + '件不算味），'
      : '前四十九批抽样几味还没对上，五十批合计先不报数，') +
    '仍只是抽样，不冒充整库建好，门店照自家菜单按需调用。';
  return {
    key: 'sample50', name: '食材册添新味 · 第五十批',
    tracks: tracks, entries: col.batch50,
    sampleCount: ASSET452_SAMPLE.length,
    newCount: ASSET452_SAMPLE.length - col.mergedCount,
    mergedCount: col.mergedCount,
    prevBatchCount: col.prevBatchCount,
    cumulativeCount: cumulative,
    cumulativeFlavorCount: cumulativeFlavor,
    packingCumulativeCount: packingCumulative,
    packingCount: ASSET452_SAMPLE.filter(function (x) {
      return x.cat === 'packing';
    }).length,
    sharedCount: shared.length,
    sharedNames: shared.map(function (s) { return s.name; }),
    batch50GapNames: batch50Gap.map(function (e) { return e.name; }),
    planText: planText, gap: gap,
    text: '十二个赛道第五十批各添几味新食材进食材册，共' +
      ASSET452_SAMPLE.length + '件，其中包装消耗' +
      ASSET452_SAMPLE.filter(function (x) {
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
function asset452TrackSample50() { return _a452SampleOf(_a452Collect()); }

/* ---------- 一屏总览（只看不落键） ---------- */
var _a452SelBook = null; /* 眼前选的哪一页，只记这一屏 */
function asset452View(selKey) {
  var col = _a452Collect();
  var audit = _a452AuditOf(col);
  var sample = _a452SampleOf(col);
  var tabs = [
    { key: 'audit', name: audit.name,
      registered: (audit.missingBooks.length ||
        audit.partialBooks.length) ? null : audit.registered },
    { key: 'sample50', name: sample.name, registered: sample.sampleCount },
  ].concat(col.books.map(function (b) {
    return { key: b.key, name: b.name, registered: b.registered };
  }));
  var want = selKey !== undefined ? selKey : _a452SelBook;
  var sel = null;
  col.books.forEach(function (b) { if (b.key === want) sel = b; });
  var selAudit = want === 'audit';
  var selSample = want === 'sample50';
  if (!sel && !selAudit && !selSample) selAudit = true;
  var day = _a452Day();
  return {
    books: col.books, audit: audit, sample: sample, tabs: tabs,
    selected: sel, selectedAudit: selAudit, selectedSample: selSample,
    registered: audit.registered, knownCount: audit.knownCount,
    missingBooks: audit.missingBooks, partialBooks: audit.partialBooks,
    dateText: day !== null ? '册子核对到' + _a452Date(day) + '。' : '',
    text: audit.text, checkText: audit.checkText,
  };
}
function asset452CardHTML(selKey) {
  var v = asset452View(selKey);
  var html = '<div class="asset452-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    ((v.missingBooks.length || v.partialBooks.length)
      ? '册子摆到一处对一对，' +
        v.missingBooks.concat(v.partialBooks).join('、') +
        '还没对上、件数暂缺；十二个赛道的典型食材再添第五十批新味，菜单还缺哪味只摆出来看。'
      : '店里常用的家伙什与食材都记在册子上，这回摆到一处对一对；十二个赛道的典型食材再添第五十批新味，菜单还缺哪味只摆出来看。') +
    (v.dateText ? _a452Esc(v.dateText) : '') + '</div>';
  html += '<div style="margin:6px 0">' + _a452Esc(v.text) + '</div>';
  html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">';
  v.tabs.forEach(function (b) {
    var on = v.selectedAudit ? b.key === 'audit'
      : v.selectedSample ? b.key === 'sample50'
      : (v.selected && b.key === v.selected.key);
    html += '<button type="button" data-a450-book="' + _a452Esc(b.key) + '"' +
      ' style="min-height:44px;padding:6px 12px;border-radius:10px;cursor:pointer;' +
      'border:1px solid rgba(128,128,128,.45);background:' +
      (on ? 'rgba(201,162,75,.28)' : 'transparent') + ';color:inherit">' +
      _a452Esc(b.name) + ' ' +
      (b.registered === null ? '暂缺' : b.registered +
        (b.key === 'sample50' ? '味抽样' : '件')) + '</button>';
  });
  html += '</div>';
  if (v.selectedAudit) {
    var a = v.audit;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">册子对一对</div>';
    a.books.forEach(function (b) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a452Esc(b.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        (b.registered === null ? '登记暂缺'
          : '登记' + b.registered + '件 · 能照账数清' + b.knownCount + '件') +
        '</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a452Esc(b.countText) + '</div>';
      html += '</div>';
    });
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '主要样子细致程度：近看细致' + a.tierCounts['近看细致'] + '件、中景清楚' +
      a.tierCounts['中景清楚'] + '件、远看简洁' + a.tierCounts['远看简洁'] +
      '件' +
      (a.tierMissingCount ? '，还有' + a.tierMissingCount + '件还没写明' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '账上点得到例子的' + a.pointedCount + '件，只登记了样子的' +
      a.shapeOnlyCount + '件；食材抽样第一批' + a.foodBatchCounts.batch1 +
      '味、第二批' + a.foodBatchCounts.batch2 + '味、第三批' +
      a.foodBatchCounts.batch3 + '味、第四批' + a.foodBatchCounts.batch4 +
      '味、第五批' + a.foodBatchCounts.batch5 +
      '味、第六批' + a.foodBatchCounts.batch6 + '味、第七批' + a.foodBatchCounts.batch7 +
      '味、第八批' + a.foodBatchCounts.batch8 + '味、第九批' + a.foodBatchCounts.batch9 + '味、第十批' + a.foodBatchCounts.batch10 + '味、第十一批' + a.foodBatchCounts.batch11 + '味、第十二批' + a.foodBatchCounts.batch12 + '味、第十三批' + a.foodBatchCounts.batch13 + '味、第十四批' + a.foodBatchCounts.batch14 + '味、第十五批' + a.foodBatchCounts.batch15 + '味、第十六批' + a.foodBatchCounts.batch16 + '味、第十七批' + a.foodBatchCounts.batch17 + '味、第十八批' + a.foodBatchCounts.batch18 + '味、第十九批' + a.foodBatchCounts.batch19 + '味、第二十批' + a.foodBatchCounts.batch20 + '味、第二十一批' + a.foodBatchCounts.batch21 + '味、第二十二批' + a.foodBatchCounts.batch22 + '味、第二十三批' + a.foodBatchCounts.batch23 + '味、第二十四批' + a.foodBatchCounts.batch24 + '味、第二十五批' + a.foodBatchCounts.batch25 + '味、第二十六批' + a.foodBatchCounts.batch26 + '味、第二十七批' + a.foodBatchCounts.batch27 + '味、第二十八批' + a.foodBatchCounts.batch28 + '味、第二十九批' + a.foodBatchCounts.batch29 + '味、第三十批' + a.foodBatchCounts.batch30 + '味、第三十一批' + a.foodBatchCounts.batch31 + '味、第三十二批' + a.foodBatchCounts.batch32 + '味、第三十三批' + a.foodBatchCounts.batch33 + '味、第三十四批' + a.foodBatchCounts.batch34 + '味、第三十五批' + a.foodBatchCounts.batch35 + '味、第三十六批' + a.foodBatchCounts.batch36 + '味、第三十七批' + a.foodBatchCounts.batch37 + '味、第三十八批' + a.foodBatchCounts.batch38 + '味、第三十九批' + a.foodBatchCounts.batch39 + '味、第四十批' + a.foodBatchCounts.batch40 + '味、第四十一批' + a.foodBatchCounts.batch41 + '味、第四十二批' + a.foodBatchCounts.batch42 + '味、第四十三批' + a.foodBatchCounts.batch43 + '味、第四十四批' + a.foodBatchCounts.batch44 + '味、第四十五批' + a.foodBatchCounts.batch45 + '味、第四十六批' + a.foodBatchCounts.batch46 + '味、第四十七批' + a.foodBatchCounts.batch47 + '味、第四十八批' + a.foodBatchCounts.batch48 + '味、第四十九批' + a.foodBatchCounts.batch49 + '味、第五十批' + a.foodBatchCounts.batch50 + '味' +
      (a.foodBatchCounts.sampleNoBatch
        ? '，还有' + a.foodBatchCounts.sampleNoBatch + '味批次还没写明' : '') +
      '。</div>';
    if (a.descMissingCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '样子说明还没写明的' + a.descMissingCount + '件：' +
        a.descMissing.map(function (r) { return _a452Esc(r.name); }).join('、') +
        (a.descMissingCount > a.descMissing.length ? '等' : '') + '。</div>';
    }
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '账上点得到与只登记样子按册列：' +
      a.pointedByBook.map(function (r) {
        return _a452Esc(r.name) + '点得到' + r.pointedCount +
          '件、只登记样子' + r.shapeOnlyCount + '件';
      }).join('；') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '复用实证分两类：多条赛道共用同一编号的' + a.reuseTrackCount +
      '件、多处取用同一编号的' + a.reusePlaceCount + '件。</div>';
    if (a.descGapsByBook.length) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '样子说明缺口按册列：' +
        a.descGapsByBook.map(function (r) {
          return _a452Esc(r.name) + '缺' + r.gapCount + '件（' +
            r.names.map(_a452Esc).join('、') +
            (r.gapCount > r.names.length ? '等' : '') + '）';
        }).join('；') + '。</div>';
    }
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '册间引用核对：食材写明赛道引用' + a.refTrackCount + '处' +
      (a.refDanglingCount
        ? '，其中' + a.refDanglingCount + '处写的是册上没有的赛道：' +
          a.refDangling.map(function (r) {
            return _a452Esc(r.name) + '写了「' + _a452Esc(r.track) + '」';
          }).join('、') +
          (a.refDanglingCount > a.refDangling.length ? '等' : '')
        : '，都对得上十二赛道') +
      (a.sampleNoTrackCount
        ? '；' + a.sampleNoTrackCount + '味抽样食材没写赛道：' +
          a.sampleNoTrack.map(function (r) {
            return _a452Esc(r.name);
          }).join('、') +
          (a.sampleNoTrackCount > a.sampleNoTrack.length ? '等' : '')
        : '') +
      '；编号末段跨册同名的引用组' + a.refCrossBookCount + '组' +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册引用数不到，先不算全册核对过）' : '') + '。</div>';
    if (a.seqGapTotal || a.badCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        (a.seqGapTotal
          ? '编号连续性缺口清单共' + a.seqGapTotal + '个序号、' +
            a.seqGapGroupCount + '组，按册列：' +
            a.seqGapsByBook.map(function (r) {
              return _a452Esc(r.name) + '缺' + r.gapCount + '个（' +
                r.names.map(_a452Esc).join('、') +
                (r.groupCount > r.names.length ? '等' : '') + '）';
            }).join('；') + '；逐组摆：' +
            a.seqGaps.map(function (r) {
              return _a452Esc(r.name) + '（' + _a452Esc(r.prefix) +
                ' 在册' + r.present.join('、') + '，缺' +
                r.missing.join('、') + '）';
            }).join('；') +
            (a.seqGapGroupCount > a.seqGaps.length ? '等' : '') + '。'
          : '') +
        (a.badCount
          ? '编号暂缺或对不上的' + a.badCount +
            '件，序号无从对起，摆出来核对。'
          : '') +
        '缺号可能是退下的件、编号不重用，不擅自补号。</div>';
    } else {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '编号连续性：已摆出的件同一编号前段下序号从001起无缺号' +
        ((a.missingBooks.length || a.partialBooks.length)
          ? '，没对上的册缺号数不到、暂缺' : '') + '。</div>';
    }
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '批次与赛道逐格核对：五十批乘十二赛道共' +
      (a.batchTrackCells ? a.batchTrackCells.length : 0) + '格' +
      (a.batchTrackMissingCount
        ? '，其中' + a.batchTrackMissingCount + '格一味都没有：' +
          a.batchTrackMissing.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道';
          }).join('、') +
          (a.batchTrackMissingCount > a.batchTrackMissing.length ? '等' : '')
        : '，每格都登记了食材') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册逐格数不到，先不算全部核对过）' : '') + '。</div>';

    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      (a.batchTrackRefillCount
        ? '缺格补录清单共' + a.batchTrackRefillCount + '格、差' +
          a.batchTrackRefillNeed + '味：' +
          a.batchTrackRefill.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道现有' + r.count + '味、差' + r.need + '味';
          }).join('、') +
          (a.batchTrackRefillCount > a.batchTrackRefill.length ? '等' : '') +
          '。只摆出来待补、不擅自登记'
        : '缺格补录清单：六百格每格都登记了至少三味，没有要补录的格') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册补录数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号连续性复核：六百格里共复核' + a.cellIdChecked + '味次' +
      (a.cellIdIssueCount
        ? '，' + a.cellIdIssueCount + '格编号有对不上的：' +
          a.cellIdIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道' +
              (r.dupIdCount ? '重号' + r.dupIdCount + '个' : '') +
              (r.missingIdCount ? '编号暂缺' + r.missingIdCount + '味' : '') +
              (r.badIdCount ? '编号对不上' + r.badIdCount + '味' : '') +
              (r.seqBreakNames.length
                ? '序号断号（' + r.seqBreakNames.map(_a452Esc).join('、') + '）'
                : '');
          }).join('；') +
          (a.cellIdIssueCount > a.cellIdIssues.length ? '等' : '')
        : '，格内没有重号、没有编号暂缺或对不上的、同一编号前段序号在格内无断号') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '逐批赛道覆盖：' +
      a.batchCoverage.map(function (r) {
        return '第' + r.batch + '批覆盖' + r.trackCount + '条赛道' +
          (r.missingTracks.length
            ? '（缺' + r.missingTracks.map(_a452Esc).join('、') + '）' : '');
      }).join('；') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册覆盖数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内同名复核：六百格里共复核' + a.cellNameChecked + '味次' +
      (a.cellNameIssueCount
        ? '，' + a.cellNameIssueCount + '格有同名多件：' +
          a.cellNameIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道同名（' +
              r.dupNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellNameIssueCount > a.cellNameIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自合并'
        : '，格内没有同名多件') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内同名数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号末段同名复核：六百格里共复核' + a.cellTailChecked + '味次' +
      (a.cellTailIssueCount
        ? '，' + a.cellTailIssueCount + '格有编号末段同名多件：' +
          a.cellTailIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道末段同名（' +
              r.dupTails.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellTailIssueCount > a.cellTailIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自合并'
        : '，格内没有编号末段同名多件') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内末段同名数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号类段与册上类名复核：六百格里共复核' + a.cellCatChecked + '味次' +
      (a.cellCatIssueCount
        ? '，' + a.cellCatIssueCount + '格有类名与编号对不上的：' +
          a.cellCatIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道类名对不上（' +
              r.badCatNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellCatIssueCount > a.cellCatIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改名改号'
        : '，格内没有类名与编号对不上的') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内类名数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内登记单位复核：六百格里共复核' + a.cellUnitChecked + '味次' +
      (a.cellUnitIssueCount
        ? '，' + a.cellUnitIssueCount + '格有单位不是「味」的：' +
          a.cellUnitIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道单位对不上（' +
              r.badUnitNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellUnitIssueCount > a.cellUnitIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改单位'
        : '，格内单位都照「味」登记') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内单位数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子细致程度复核：六百格里共复核' + a.cellTierChecked + '味次' +
      (a.cellTierIssueCount
        ? '，' + a.cellTierIssueCount + '格有样子细致程度没写明或不是近看细致的：' +
          a.cellTierIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道样子细致程度对不上（' +
              r.badTierNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellTierIssueCount > a.cellTierIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改样子细致程度'
        : '，格内样子细致程度都照近看细致登记') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子细致程度数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明复核：六百格里共复核' + a.cellDescChecked + '味次' +
      (a.cellDescIssueCount
        ? '，' + a.cellDescIssueCount + '格有样子说明没写明的：' +
          a.cellDescIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道样子说明没写明（' +
              r.badDescNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescIssueCount > a.cellDescIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自补写'
        : '，格内样子说明都写明了') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内赛道清单复核：六百格里共复核' + a.cellTrackChecked + '味次' +
      (a.cellTrackIssueCount
        ? '，' + a.cellTrackIssueCount + '格有赛道清单对不上的：' +
          a.cellTrackIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道赛道清单对不上（' +
              r.badTrackNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellTrackIssueCount > a.cellTrackIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改赛道清单'
        : '，格内赛道清单都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内赛道清单数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内名称写法复核：六百格里共复核' + a.cellNameFormChecked + '味次' +
      (a.cellNameFormIssueCount
        ? '，' + a.cellNameFormIssueCount + '格有名称带规格或包装后缀的：' +
          a.cellNameFormIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道名称写法对不上（' +
              r.badNameFormNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellNameFormIssueCount > a.cellNameFormIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改名'
        : '，格内名称都照本名登记') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内名称写法数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号序号连续性复核：六百格里共复核' + a.cellSeqGapChecked + '味次' +
      (a.cellSeqGapIssueCount
        ? '，' + a.cellSeqGapIssueCount + '格有编号序号对不上的：' +
          a.cellSeqGapIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道' +
              (r.gaps.length
                ? '序号缺号（' + r.gaps.map(function (g) {
                    return _a452Esc(g.name) + '缺' + g.missing.join('、');
                  }).join('；') + '）'
                : '') +
              (r.badIdNames && r.badIdNames.length
                ? (r.gaps.length ? '；' : '') +
                  '编号暂缺或对不上（' +
                  r.badIdNames.map(_a452Esc).join('、') + '）'
                : '');
          }).join('；') +
          (a.cellSeqGapIssueCount > a.cellSeqGapIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自补号'
        : '，格内同一编号前段下序号从001起无缺号') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内序号连续性数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号册码段复核：六百格里共复核' + a.cellCodeChecked + '味次' +
      (a.cellCodeIssueCount
        ? '，' + a.cellCodeIssueCount + '格有编号册码段对不上的：' +
          a.cellCodeIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道册码段对不上（' +
              r.badCodeNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellCodeIssueCount > a.cellCodeIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号册码段都是食材册码') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内册码段数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号名段复核：六百格里共复核' + a.cellSlugChecked + '味次' +
      (a.cellSlugIssueCount
        ? '，' + a.cellSlugIssueCount + '格有编号名段对不上的：' +
          a.cellSlugIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道名段对不上（' +
              r.badSlugNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellSlugIssueCount > a.cellSlugIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改名改号'
        : '，格内编号名段都与册上名对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内名段数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内复用说法复核：六百格里共复核' + a.cellReuseChecked + '味次' +
      (a.cellReuseIssueCount
        ? '，' + a.cellReuseIssueCount + '格有复用说法没写明的：' +
          a.cellReuseIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) + '赛道复用说法没写明（' +
              r.badReuseNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellReuseIssueCount > a.cellReuseIssues.length ? '等' : '') +
          '。只摆出来核对、不擅自改说法'
        : '，格内复用说法都写明只登记一件、同一编号') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内复用说法数不到、暂缺）' : '') + '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明批次说法复核：六百格里共复核' +
      a.cellBatchDescChecked + '味次' +
      (a.cellBatchDescIssueCount
        ? '，' + a.cellBatchDescIssueCount +
          '格有样子说明批次对不上的：' +
          a.cellBatchDescIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明批次对不上（' +
              r.badBatchDescNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellBatchDescIssueCount > a.cellBatchDescIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明批次都与登记批次对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明批次说法数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明典型食材说法复核：六百格里共复核' +
      a.cellDescKindChecked + '味次' +
      (a.cellDescKindIssueCount
        ? '，' + a.cellDescKindIssueCount +
          '格有样子说明没写明典型食材的：' +
          a.cellDescKindIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明典型食材说法对不上（' +
              r.badDescKindNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescKindIssueCount > a.cellDescKindIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明典型食材') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明典型食材说法数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明赛道说法复核：六百格里共复核' +
      a.cellDescTrackChecked + '味次' +
      (a.cellDescTrackIssueCount
        ? '，' + a.cellDescTrackIssueCount +
          '格有样子说明赛道说法对不上的：' +
          a.cellDescTrackIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明赛道说法对不上（' +
              r.badDescTrackNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescTrackIssueCount > a.cellDescTrackIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明哪几条赛道共用或哪条赛道用') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明赛道说法数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号序号首件复核：六百格里共复核' +
      a.cellSeqOneChecked + '味次' +
      (a.cellSeqOneIssueCount
        ? '，' + a.cellSeqOneIssueCount +
          '格有编号序号不是001的：' +
          a.cellSeqOneIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号序号不是001（' +
              r.badSeqOneNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellSeqOneIssueCount > a.cellSeqOneIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内抽样件编号序号都是001') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号序号首件数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明抽样说法复核：六百格里共复核' +
      a.cellDescSampleChecked + '味次' +
      (a.cellDescSampleIssueCount
        ? '，' + a.cellDescSampleIssueCount +
          '格有样子说明没写明十二赛道抽样的：' +
          a.cellDescSampleIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明抽样说法对不上（' +
              r.badDescSampleNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescSampleIssueCount > a.cellDescSampleIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明都写明十二赛道抽样') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明抽样说法数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明共用说法复核：六百格里共复核' +
      a.cellDescShareChecked + '味次' +
      (a.cellDescShareIssueCount
        ? '，' + a.cellDescShareIssueCount +
          '格有样子说明共用与单用写反或没写清的：' +
          a.cellDescShareIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明共用说法对不上（' +
              r.badDescShareNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescShareIssueCount > a.cellDescShareIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明共用与单用都写清') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明共用说法数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明赛道顺序复核：六百格里共复核' +
      a.cellDescTrackOrderChecked + '味次' +
      (a.cellDescTrackOrderIssueCount
        ? '，' + a.cellDescTrackOrderIssueCount +
          '格有样子说明赛道顺序与册上清单对不上的：' +
          a.cellDescTrackOrderIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明赛道顺序对不上（' +
              r.badDescTrackOrderNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescTrackOrderIssueCount >
              a.cellDescTrackOrderIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明赛道顺序都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明赛道顺序数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明句尾复核：六百格里共复核' +
      a.cellDescEndingChecked + '味次' +
      (a.cellDescEndingIssueCount
        ? '，' + a.cellDescEndingIssueCount +
          '格有样子说明句尾没写清的：' +
          a.cellDescEndingIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明句尾没写清（' +
              r.badDescEndingNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescEndingIssueCount >
              a.cellDescEndingIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明句尾都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明句尾数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明句首复核：六百格里共复核' +
      a.cellDescOpeningChecked + '味次' +
      (a.cellDescOpeningIssueCount
        ? '，' + a.cellDescOpeningIssueCount +
          '格有样子说明句首没写清的：' +
          a.cellDescOpeningIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明句首没写清（' +
              r.badDescOpeningNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescOpeningIssueCount >
              a.cellDescOpeningIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明句首都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明句首数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明整句复核：六百格里共复核' +
      a.cellDescWholeChecked + '味次' +
      (a.cellDescWholeIssueCount
        ? '，' + a.cellDescWholeIssueCount +
          '格有样子说明整句对不上的：' +
          a.cellDescWholeIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明整句对不上（' +
              r.badDescWholeNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescWholeIssueCount >
              a.cellDescWholeIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明整句都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明整句数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明标点复核：六百格里共复核' +
      a.cellDescPunctChecked + '味次' +
      (a.cellDescPunctIssueCount
        ? '，' + a.cellDescPunctIssueCount +
          '格有样子说明标点对不上的：' +
          a.cellDescPunctIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明标点对不上（' +
              r.badDescPunctNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescPunctIssueCount >
              a.cellDescPunctIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明标点都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明标点数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内样子说明字数复核：六百格里共复核' +
      a.cellDescLenChecked + '味次' +
      (a.cellDescLenIssueCount
        ? '，' + a.cellDescLenIssueCount +
          '格有样子说明字数对不上的：' +
          a.cellDescLenIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道样子说明字数对不上（' +
              r.badDescLenNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellDescLenIssueCount >
              a.cellDescLenIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改说明'
        : '，格内样子说明字数都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内样子说明字数数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号名段长度复核：六百格里共复核' +
      a.cellSlugLenChecked + '味次' +
      (a.cellSlugLenIssueCount
        ? '，' + a.cellSlugLenIssueCount +
          '格有编号名段长度对不上的：' +
          a.cellSlugLenIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号名段长度对不上（' +
              r.badSlugLenNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellSlugLenIssueCount >
              a.cellSlugLenIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号名段长度都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号名段长度数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内名称字数复核：六百格里共复核' +
      a.cellNameLenChecked + '味次' +
      (a.cellNameLenIssueCount
        ? '，' + a.cellNameLenIssueCount +
          '格有名称字数对不上的：' +
          a.cellNameLenIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道名称字数对不上（' +
              r.badNameLenNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellNameLenIssueCount >
              a.cellNameLenIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改名'
        : '，格内名称字数都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内名称字数数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内共用赛道数复核：六百格里共复核' +
      a.cellTrackCountChecked + '味次' +
      (a.cellTrackCountIssueCount
        ? '，' + a.cellTrackCountIssueCount +
          '格有共用赛道数对不上的：' +
          a.cellTrackCountIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道共用赛道数对不上（' +
              r.badTrackCountNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellTrackCountIssueCount >
              a.cellTrackCountIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改赛道'
        : '，格内共用赛道数都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内共用赛道数数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号总长复核：六百格里共复核' +
      a.cellIdLenChecked + '味次' +
      (a.cellIdLenIssueCount
        ? '，' + a.cellIdLenIssueCount +
          '格有编号总长对不上的：' +
          a.cellIdLenIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号总长对不上（' +
              r.badIdLenNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdLenIssueCount >
              a.cellIdLenIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号总长都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号总长数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号连字符段数复核：六百格里共复核' +
      a.cellIdSegChecked + '味次' +
      (a.cellIdSegIssueCount
        ? '，' + a.cellIdSegIssueCount +
          '格有编号连字符段数对不上的：' +
          a.cellIdSegIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号连字符段数对不上（' +
              r.badIdSegNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdSegIssueCount >
              a.cellIdSegIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号连字符段数都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号连字符段数数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号首段记号复核：六百格里共复核' +
      a.cellIdHeadChecked + '味次' +
      (a.cellIdHeadIssueCount
        ? '，' + a.cellIdHeadIssueCount +
          '格有编号首段记号对不上的：' +
          a.cellIdHeadIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号首段记号对不上（' +
              r.badIdHeadNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdHeadIssueCount >
              a.cellIdHeadIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号首段记号都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号首段记号数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号末段序号位数复核：六百格里共复核' +
      a.cellSeqLenChecked + '味次' +
      (a.cellSeqLenIssueCount
        ? '，' + a.cellSeqLenIssueCount +
          '格有编号末段序号位数对不上的：' +
          a.cellSeqLenIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号末段序号位数对不上（' +
              r.badSeqLenNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellSeqLenIssueCount >
              a.cellSeqLenIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号末段序号位数都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号末段序号位数数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号名段小写字母复核：六百格里共复核' +
      a.cellSlugCaseChecked + '味次' +
      (a.cellSlugCaseIssueCount
        ? '，' + a.cellSlugCaseIssueCount +
          '格有编号名段小写字母对不上的：' +
          a.cellSlugCaseIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号名段小写字母对不上（' +
              r.badSlugCaseNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellSlugCaseIssueCount >
              a.cellSlugCaseIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号名段小写字母都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号名段小写字母数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号类段小写字母复核：六百格里共复核' +
      a.cellCatCaseChecked + '味次' +
      (a.cellCatCaseIssueCount
        ? '，' + a.cellCatCaseIssueCount +
          '格有编号类段小写字母对不上的：' +
          a.cellCatCaseIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号类段小写字母对不上（' +
              r.badCatCaseNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellCatCaseIssueCount >
              a.cellCatCaseIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号类段小写字母都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号类段小写字母数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号册码段小写字母复核：六百格里共复核' +
      a.cellCodeCaseChecked + '味次' +
      (a.cellCodeCaseIssueCount
        ? '，' + a.cellCodeCaseIssueCount +
          '格有编号册码段小写字母对不上的：' +
          a.cellCodeCaseIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号册码段小写字母对不上（' +
              r.badCodeCaseNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellCodeCaseIssueCount >
              a.cellCodeCaseIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号册码段小写字母都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号册码段小写字母数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号册码段长度复核：六百格里共复核' +
      a.cellCodeLenChecked + '味次' +
      (a.cellCodeLenIssueCount
        ? '，' + a.cellCodeLenIssueCount +
          '格有编号册码段长度对不上的：' +
          a.cellCodeLenIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号册码段长度对不上（' +
              r.badCodeLenNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellCodeLenIssueCount >
              a.cellCodeLenIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号册码段长度都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号册码段长度数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号类段长度复核：六百格里共复核' +
      a.cellCatLenChecked + '味次' +
      (a.cellCatLenIssueCount
        ? '，' + a.cellCatLenIssueCount +
          '格有编号类段长度对不上的：' +
          a.cellCatLenIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号类段长度对不上（' +
              r.badCatLenNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellCatLenIssueCount >
              a.cellCatLenIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号类段长度都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号类段长度数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号首段长度复核：六百格里共复核' +
      a.cellHeadLenChecked + '味次' +
      (a.cellHeadLenIssueCount
        ? '，' + a.cellHeadLenIssueCount +
          '格有编号首段长度对不上的：' +
          a.cellHeadLenIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号首段长度对不上（' +
              r.badHeadLenNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellHeadLenIssueCount >
              a.cellHeadLenIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号首段长度都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号首段长度数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号段间无空段复核：六百格里共复核' +
      a.cellIdGapChecked + '味次' +
      (a.cellIdGapIssueCount
        ? '，' + a.cellIdGapIssueCount +
          '格有编号段间无空段对不上的：' +
          a.cellIdGapIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号段间无空段对不上（' +
              r.badIdGapNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdGapIssueCount >
              a.cellIdGapIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号段间无空段都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号段间无空段数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号全段小写复核：六百格里共复核' +
      a.cellIdCaseChecked + '味次' +
      (a.cellIdCaseIssueCount
        ? '，' + a.cellIdCaseIssueCount +
          '格有编号全段小写对不上的：' +
          a.cellIdCaseIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号全段小写对不上（' +
              r.badIdCaseNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdCaseIssueCount >
              a.cellIdCaseIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号全段小写都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号全段小写数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号末段纯数字复核：六百格里共复核' +
      a.cellIdTailDigitChecked + '味次' +
      (a.cellIdTailDigitIssueCount
        ? '，' + a.cellIdTailDigitIssueCount +
          '格有编号末段纯数字对不上的：' +
          a.cellIdTailDigitIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号末段纯数字对不上（' +
              r.badIdTailDigitNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdTailDigitIssueCount >
              a.cellIdTailDigitIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号末段纯数字都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号末段纯数字数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号首段纯小写字母复核：六百格里共复核' +
      a.cellIdHeadAlphaChecked + '味次' +
      (a.cellIdHeadAlphaIssueCount
        ? '，' + a.cellIdHeadAlphaIssueCount +
          '格有编号首段纯小写字母对不上的：' +
          a.cellIdHeadAlphaIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号首段纯小写字母对不上（' +
              r.badIdHeadAlphaNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdHeadAlphaIssueCount >
              a.cellIdHeadAlphaIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号首段纯小写字母都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号首段纯小写字母数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号连字符个数复核：六百格里共复核' +
      a.cellIdHyphenChecked + '味次' +
      (a.cellIdHyphenIssueCount
        ? '，' + a.cellIdHyphenIssueCount +
          '格有编号连字符个数对不上的：' +
          a.cellIdHyphenIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号连字符个数对不上（' +
              r.badIdHyphenNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdHyphenIssueCount >
              a.cellIdHyphenIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号连字符个数都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号连字符个数数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号字符复核：六百格里共复核' +
      a.cellIdCharsetChecked + '味次' +
      (a.cellIdCharsetIssueCount
        ? '，' + a.cellIdCharsetIssueCount +
          '格有编号字符对不上的：' +
          a.cellIdCharsetIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号字符对不上（' +
              r.badIdCharsetNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdCharsetIssueCount >
              a.cellIdCharsetIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号字符都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号字符数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号首尾无连字符复核：六百格里共复核' +
      a.cellIdEdgeChecked + '味次' +
      (a.cellIdEdgeIssueCount
        ? '，' + a.cellIdEdgeIssueCount +
          '格有编号首尾无连字符对不上的：' +
          a.cellIdEdgeIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号首尾无连字符对不上（' +
              r.badIdEdgeNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdEdgeIssueCount >
              a.cellIdEdgeIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号首尾无连字符都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号首尾无连字符数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号无连续连字符复核：六百格里共复核' +
      a.cellIdDoubleChecked + '味次' +
      (a.cellIdDoubleIssueCount
        ? '，' + a.cellIdDoubleIssueCount +
          '格有编号无连续连字符对不上的：' +
          a.cellIdDoubleIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号无连续连字符对不上（' +
              r.badIdDoubleNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdDoubleIssueCount >
              a.cellIdDoubleIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号无连续连字符都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号无连续连字符数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号无空格复核：六百格里共复核' +
      a.cellIdSpaceChecked + '味次' +
      (a.cellIdSpaceIssueCount
        ? '，' + a.cellIdSpaceIssueCount +
          '格有编号无空格对不上的：' +
          a.cellIdSpaceIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号无空格对不上（' +
              r.badIdSpaceNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdSpaceIssueCount >
              a.cellIdSpaceIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号无空格都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号无空格数不到、暂缺）' : '') +
      '。</div>';
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '格内编号无下划线复核：六百格里共复核' +
      a.cellIdUnderChecked + '味次' +
      (a.cellIdUnderIssueCount
        ? '，' + a.cellIdUnderIssueCount +
          '格有编号无下划线对不上的：' +
          a.cellIdUnderIssues.map(function (r) {
            return '第' + r.batch + '批' + _a452Esc(r.track) +
              '赛道编号无下划线对不上（' +
              r.badIdUnderNames.map(_a452Esc).join('、') + '）';
          }).join('；') +
          (a.cellIdUnderIssueCount >
              a.cellIdUnderIssues.length
            ? '等' : '') +
          '。只摆出来核对、不擅自改号'
        : '，格内编号无下划线都对得上') +
      ((a.missingBooks.length || a.partialBooks.length)
        ? '（没对上的册格内编号无下划线数不到、暂缺）' : '') +
      '。</div>';
    if (a.segmentConflictCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '编号末段同名却分属不同册的' + a.segmentConflictCount + '组：' +
        a.segmentConflicts.map(function (r) {
          return _a452Esc(r.segment) + '（' +
            r.books.map(_a452Esc).join('、') + '）';
        }).join('；') +
        '。多半是两件，也防同一件在两册各登记一遍，不擅自合并。</div>';
    }
    if (a.tierGapTotal) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '样子细致程度缺口清单共' + a.tierGapTotal + '件：' +
        a.tierGapsByBook.map(function (r) {
          return _a452Esc(r.name) + '缺' + r.gapCount + '件（' +
            r.names.map(_a452Esc).join('、') +
            (r.gapCount > r.names.length ? '等' : '') + '）';
        }).join('；') + '。</div>';
    }
    if (a.idCrossBookCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '同一编号摆进两册以上的跨册冲突' + a.idCrossBookCount + '个：' +
        a.idCrossBook.map(function (r) {
          return _a452Esc(r.id) + '（' + r.books.map(_a452Esc).join('、') + '）';
        }).join('；') + '。</div>';
    }
    if (a.reuseProofCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '眼下账上点得到多处取用同一编号的' + a.reuseProofCount + '件' +
        (a.reuseProofCount > a.reuseProof.length ? '，先点名这几件' : '') +
        '：</div>';
      a.reuseProof.forEach(function (r) {
        html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
          _a452Esc(r.name) + '（' + _a452Esc(r.id || '编号暂缺') + '）' +
          _a452Esc(r.text) + '。</div>';
      });
    }
    if (a.sameNameCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '同名多件待核对' + a.sameNameCount + '组：' +
        a.sameName.map(function (r) {
          return _a452Esc(r.name) + '（' + r.books.map(_a452Esc).join('、') +
            '，' + _a452Esc(r.kindText) + '）';
        }).join('；') + '。是不是同一件重复登记，不擅自合并。</div>';
    }
    if (a.dupCount || a.badCount) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        a.dup.map(function (r) {
          return '重号 ' + _a452Esc(r.id) + '（' +
            r.books.map(_a452Esc).join('、') + '）';
        }).concat(a.bad.map(function (r) {
          return '对不上 ' + _a452Esc(r.name) + '（' +
            _a452Esc(r.id || '编号暂缺') + '）';
        })).join('；') + '。</div>';
    }
    html += '</div>';
  } else if (v.selectedSample) {
    var sample = v.sample;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">食材册添新味 · 第五十批</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a452Esc(sample.text) + '</div>';
    sample.tracks.forEach(function (t) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a452Esc(t.name) +
        '赛道</span> <span style="opacity:.75;font-size:12px">第五十批新味' +
        t.sampleCount + '味</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        t.names.map(_a452Esc).join(' · ') + '</div>';
      html += '</div>';
    });
    html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
      '多条赛道共用的' + sample.sharedCount + '味：' +
      sample.sharedNames.map(_a452Esc).join('、') +
      '，每味只登记一件、一个编号。</div>';
    sample.entries.forEach(function (e) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a452Esc(e.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _a452Esc(e.catName) + ' · ' + _a452Esc(e.tierName) + ' · 编号 ' +
        _a452Esc(e.id || '暂缺') + ' · ' +
        e.tracks.map(_a452Esc).join('、') +
        (e.tracks.length > 1 ? '赛道共用' : '赛道用的') +
        '</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a452Esc(e.countText) + '</div>';
      if (e.examples.length) {
        html += '<div style="opacity:.75;font-size:12px">账上点得到：' +
          e.examples.map(_a452Esc).join(' · ') + '</div>';
      }
      html += '</div>';
    });
    html += '</div>';
  } else if (v.selected) {
    var sel = v.selected;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">' + _a452Esc(sel.name) +
      ' · 主要照' + _a452Esc(sel.tierName) + '做</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a452Esc(sel.desc) + '</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a452Esc(sel.reuse) + ' ' + _a452Esc(sel.countText) + '</div>';
    sel.entries.slice(0, ASSET452_PARAMS.entryShowCap).forEach(function (e) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a452Esc(e.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _a452Esc(e.catName) + ' · ' + _a452Esc(e.tierName || '样子细致程度暂缺') +
        ' · ' + _a452Esc(e.idText) +
        (e.batch === 49 ? ' · 第五十批抽样' : e.batch === 48 ? ' · 第五十批抽样' : e.batch === 47 ? ' · 第四十七批抽样' : e.batch === 46 ? ' · 第四十六批抽样' : e.batch === 45 ? ' · 第四十五批抽样' : e.batch === 44 ? ' · 第四十四批抽样' : e.batch === 43 ? ' · 第四十三批抽样' : e.batch === 42 ? ' · 第四十二批抽样' : e.batch === 41 ? ' · 第四十一批抽样' : e.batch === 40 ? ' · 第四十批抽样' : e.batch === 39 ? ' · 第三十九批抽样' : e.batch === 38 ? ' · 第三十八批抽样' : e.batch === 37 ? ' · 第三十七批抽样' : e.batch === 36 ? ' · 第三十六批抽样' : e.batch === 35 ? ' · 第三十五批抽样' : e.batch === 34 ? ' · 第三十四批抽样' : e.batch === 33 ? ' · 第三十三批抽样' : e.batch === 32 ? ' · 第三十二批抽样' : e.batch === 31 ? ' · 第三十一批抽样' : e.batch === 30 ? ' · 第三十批抽样' : e.batch === 29 ? ' · 第二十九批抽样' : e.batch === 28 ? ' · 第二十八批抽样' : e.batch === 27 ? ' · 第二十七批抽样' : e.batch === 26 ? ' · 第二十六批抽样' : e.batch === 25 ? ' · 第二十五批抽样' : e.batch === 24 ? ' · 第二十四批抽样' : e.batch === 23 ? ' · 第二十三批抽样' : e.batch === 22 ? ' · 第二十二批抽样' : e.batch === 21 ? ' · 第二十一批抽样' : e.batch === 20 ? ' · 第二十批抽样' : e.batch === 19 ? ' · 第十九批抽样' : e.batch === 18 ? ' · 第十八批抽样' : e.batch === 17 ? ' · 第十七批抽样' : e.batch === 16 ? ' · 第十六批抽样' : e.batch === 15 ? ' · 第十五批抽样' : e.batch === 14 ? ' · 第十四批抽样' : e.batch === 13 ? ' · 第十三批抽样' : e.batch === 12 ? ' · 第十二批抽样' : e.batch === 11 ? ' · 第十一批抽样' : e.batch === 10 ? ' · 第十批抽样' : e.batch === 9 ? ' · 第九批抽样' : e.batch === 8 ? ' · 第八批抽样' : e.batch === 7 ? ' · 第七批抽样' : e.batch === 6 ? ' · 第六批抽样' : e.batch === 5 ? ' · 第五批抽样' : e.batch === 4 ? ' · 第四批抽样' : e.batch === 3 ? ' · 第三批抽样' : e.batch === 2 ? ' · 第二批抽样' : e.batch === 1 ? ' · 第一批抽样' : '') +
        '</span></div>';
      if (e.desc) {
        html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
          _a452Esc(e.desc) + '</div>';
      }
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a452Esc(e.countText) + '</div>';
      if (e.examples.length) {
        html += '<div style="opacity:.75;font-size:12px">账上点得到：' +
          e.examples.map(_a452Esc).join(' · ') + '</div>';
      }
      html += '</div>';
    });
    if (sel.entries.length > ASSET452_PARAMS.entryShowCap) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '这一册先摆' + ASSET452_PARAMS.entryShowCap + '件，其余' +
        (sel.entries.length - ASSET452_PARAMS.entryShowCap) +
        '件照编号在册，不在这张卡里逐件摆。</div>';
    }
    html += '</div>';
  }
  html += '<div style="opacity:.85;font-size:12px;margin-top:8px">' +
    _a452Esc(v.checkText) + '</div>';
  html += '</div>';
  return html;
}
function asset452Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-a450-book]').forEach(function (b) {
    if (b._a452Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._a452Bound = true;
    b.addEventListener('click', function () {
      _a452SelBook = String(b.getAttribute('data-a450-book') || '');
      if (typeof rerender === 'function') rerender();
      else if (root) {
        root.innerHTML = asset452CardHTML();
        asset452Bind(root);
      }
    });
  });
}
function asset452Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>食材册添新味 · 第五十批</h4>' +
    '<div id="asset452CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#asset452CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = asset452CardHTML();
    asset452Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 物件总册第五十三步结束 v4.52 ================= */
