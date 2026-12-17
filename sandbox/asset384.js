/* ================= 物件总册第二步（sandbox/asset384.js）v3.84 =================
 * 建模/美术组：接 v3.83 物件总册，把此前零登记的人物册、
 * 车辆册、特效册开册登记。九册规矩照旧：每样东西一个编
 * 号（xw-<册码>-<类>-<名>-<序号>），编号定了不改名、不
 * 重用；精度照旧分近看细致、中景清楚、远看简洁三档，每
 * 件登记时写明主要照哪一档做；同一件东西多处摆、换个颜
 * 色换身衣裳还是同一件、同一编号，不重复做、不重复存。
 * 本文件只读现账、只派生描述，一分钱不动、不落任何键：
 *   ① 登记的是样子种类，眼下有多少照现账数：门店店员读
 *      门店名单的店员数、总部员工读员工名册、店门口街坊
 *      读认识的人那本账（不在场退回店门口街坊册）、自营
 *      与第三方骑手读配送骑手名册、自有冷藏车读中央厨房
 *      车队、老板座驾读老板名下资产、店里时段光与蒸汽灶
 *      火读装修图册的时段与细节上限、天气光影读城里天气
 *      的种类、夜里街灯光只窥视眼下开法。只窥视原格，绝
 *      不调会补种子、会落键的入口；账没拼进来、格子是空
 *      的，就明说暂缺，不拿零冒充、更不编数；
 *   ② 数不到的明说数不到：到店客人来来去去没有一本名
 *      册、第三方冷链车与街上车流公交没记在自家账上、骑
 *      手名册记人没记车、雨天水花下雨才有——这几件样子
 *      照样登记进册，眼下多少明说暂缺，逐版有账了再补数；
 *   ③ 每册展开点名清单：每件写清名字、编号、主要精度
 *      档、眼下账上有多少（或暂缺）、账上点得到的名字、
 *      多处摆时怎么换色换装还是同一编号。编号逐个校验：
 *      样子对不对、册码对不对册、有没有重号，总册的编号
 *      认法在场时再对一遍，对不上就不说对得上；
 *   ④ 各件的现账数不相加成一个总人数/总辆数：总部名册
 *      里也有骑手队长、街坊也会进店当客人，硬加会把同一
 *      个人算两遍。总览只报登记了多少件样子、几件数得
 *      清、几件暂缺。
 * 纯看样子的一册：不带经营数值、不改任何账、只看不落
 * 键，选哪一册细看只记在眼前这一屏，关掉就忘。文案只
 * 写游戏世界里的事，界面上叫「人物、车辆、特效三册」。
 * 集成（集成组）：
 *   - 拼入顺序：排在 asset383.js 之后即可（编号认法在场
 *     时对一遍，不在也不报错）；其余现账全守卫读取，任
 *     一本没拼进来那几件明说暂缺。拼版清单加本文件一
 *     块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 挂载建议：总部总览挂整张卡
 *       if (typeof asset384Mount === 'function') asset384Mount(B);
 *     点哪一册就在卡里展开细看，无其他按钮；
 *   - 无存档键、无读档接线：全部现账现派生，旧档照常开。
 * 函数名查重：asset384 / ASSET384 / _a384 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过）。 */
var ASSET384_PARAMS = {
  /* 卡上每件至多点名这么多位/辆，其余报总数 */
  cardNameCap: 4,
  /* 数现账至多翻这么多行，坏档天价不放大 */
  rowCap: 2000,
};

/* ---------- 三册登记表（册名、册码、主要精度档、件） ---------- */
/* tierName 只写游戏世界里的说法；source 写明眼下多少从哪
 * 本现账数（给集成组与测试看，不上界面）；missing 是数不
 * 到时卡上明说的话。 */
var ASSET384_BOOKS = [
  { key: 'character', code: 'chr', name: '人物册', tierName: '近看细致',
    desc: '店里干活的人、总部办公的人、店门口的街坊、跑单的骑手和进店的客人，走路坐下吃饭干活说话，各有各的样子。',
    reuse: '同一副样子多处摆只登记一件：各家店换围裙颜色、街坊换外套、骑手换外卖箱颜色，还是同一编号，认人靠名字和脸，不靠衣裳。',
    entries: [
      { id: 'xw-chr-staff-store-001', name: '门店店员', tierName: '近看细致', unit: '人',
        reuse: '各家店同一套样子，换围裙颜色、换店牌字还是同一编号。',
        source: '门店名单的店员数',
        missing: '门店名单还没对上，店员多少人先不报数。' },
      { id: 'xw-chr-staff-hq-001', name: '总部员工', tierName: '近看细致', unit: '人',
        reuse: '各中心同一套样子，换工牌、换衣裳颜色还是同一编号。',
        source: '员工名册',
        missing: '员工名册还没对上，总部多少人先不报数。' },
      { id: 'xw-chr-resident-neighbor-001', name: '店门口街坊', tierName: '近看细致', unit: '位',
        reuse: '同一位街坊在不同店门口露面、换身外套，还是同一编号。',
        source: '认识的人那本账，退回店门口街坊册',
        missing: '店门口的街坊还没认全，先不报数。' },
      { id: 'xw-chr-rider-self-001', name: '自营骑手', tierName: '中景清楚', unit: '人',
        reuse: '各家店的自营骑手同一套样子，换外卖箱颜色还是同一编号。',
        source: '配送骑手名册里自家的',
        missing: '骑手名册还没对上，自营骑手多少人先不报数。' },
      { id: 'xw-chr-rider-third-001', name: '第三方骑手', tierName: '中景清楚', unit: '人',
        reuse: '外面几家的骑手同一套样子，换外卖箱颜色分哪家，还是同一编号。',
        source: '配送骑手名册里外面的',
        missing: '骑手名册还没对上，第三方骑手多少人先不报数。' },
      { id: 'xw-chr-guest-diner-001', name: '到店客人', tierName: '近看细致', unit: '位',
        reuse: '一家人、同事、情侣进店，换衣裳换座位还是同一编号。',
        source: '没有一本名册记眼下几位客人',
        missing: '客人来来去去，没有一本名册记眼下几位，暂缺不编。' },
    ] },
  { key: 'vehicle', code: 'veh', name: '车辆册', tierName: '中景清楚',
    desc: '送货的冷藏车、骑手两轮、老板座驾，还有街上跑的小汽车和公交，站在街边认得出是哪家的、往哪去。',
    reuse: '同一辆车多处跑只登记一件：冷藏车换车身字、座驾换颜色、街上小汽车换牌照样子，还是同一编号。',
    entries: [
      { id: 'xw-veh-delivery-coldtruck-001', name: '自有冷藏车', tierName: '中景清楚', unit: '辆',
        reuse: '自家车队同一款车，换车身字、换颜色还是同一编号。',
        source: '中央厨房车队',
        missing: '中央厨房的车队账还没对上，自有冷藏车几辆先不报数。' },
      { id: 'xw-veh-delivery-thirdtruck-001', name: '第三方冷链车', tierName: '中景清楚', unit: '辆',
        reuse: '外面冷链公司的车同一款样子，换车身字分哪家，还是同一编号。',
        source: '外面车队多少辆没记在自家账上',
        missing: '外面车队多少辆没记在自家账上，暂缺不编。' },
      { id: 'xw-veh-rider-bike-001', name: '骑手两轮', tierName: '中景清楚', unit: '辆',
        reuse: '骑手两轮同一款样子，换外卖箱颜色还是同一编号。',
        source: '骑手名册记人没记车',
        missing: '骑手名册记人没记车，眼下多少辆两轮暂缺不编。' },
      { id: 'xw-veh-founder-car-001', name: '老板座驾', tierName: '近看细致', unit: '辆',
        reuse: '老板的车换颜色、停在总部还是店门口，还是同一编号。',
        source: '老板名下资产里的车',
        missing: '老板名下资产的账还没对上，座驾几辆先不报数。' },
      { id: 'xw-veh-street-car-001', name: '街上小汽车', tierName: '远看简洁', unit: '辆',
        reuse: '街上小汽车同一款样子，换颜色换牌照样子还是同一编号。',
        source: '街上车流没一本账记眼下几辆',
        missing: '街上车来车往，没一本账记眼下几辆，暂缺不编。' },
      { id: 'xw-veh-street-bus-001', name: '公交车', tierName: '中景清楚', unit: '辆',
        reuse: '公交车同一款样子，换线路牌还是同一编号。',
        source: '公交眼下几辆在跑没记在自家账上',
        missing: '公交眼下几辆在跑没记在自家账上，暂缺不编。' },
    ] },
  { key: 'vfx', code: 'vfx', name: '特效册', tierName: '近看细致',
    desc: '出锅的蒸汽、灶上的火、店里一天四档光、天气变脸、夜里街灯和雨天水花，看着热闹，不挡人看店。',
    reuse: '同一团蒸汽、同一档光多处摆只登记一件：浓一点淡一点、亮一点暗一点，还是同一编号。',
    entries: [
      { id: 'xw-vfx-kitchen-steam-001', name: '后厨蒸汽', tierName: '近看细致', unit: '团',
        reuse: '各家店后厨同一团蒸汽，冒得浓一点淡一点还是同一编号。',
        source: '装修图册一间店蒸汽的上限',
        missing: '一间店蒸汽至多冒几团还没对上，先不报数。' },
      { id: 'xw-vfx-kitchen-flame-001', name: '灶火', tierName: '近看细致', unit: '处',
        reuse: '各家店灶上同一簇火，火大一点小一点还是同一编号。',
        source: '装修图册一间店灶火的上限',
        missing: '一间店灶火至多几处还没对上，先不报数。' },
      { id: 'xw-vfx-light-mood-001', name: '店里时段光', tierName: '近看细致', unit: '档',
        reuse: '清晨到夜宵同一套光，各家店照时段换档，还是同一编号。',
        source: '装修图册的时段样子',
        missing: '店里时段光的账还没对上，几档先不报数。' },
      { id: 'xw-vfx-weather-sky-001', name: '天气光影', tierName: '中景清楚', unit: '种',
        reuse: '晴天雨天同一套天光，换个天气还是同一编号。',
        source: '城里天气的种类',
        missing: '城里天气的账还没对上，几种天气先不报数。' },
      { id: 'xw-vfx-light-nightshow-001', name: '夜里街灯光', tierName: '中景清楚', unit: '盏',
        reuse: '夜里街灯同一套光，换个颜色、亮一点暗一点还是同一编号。',
        source: '只窥视眼下夜景灯的开法，多少盏没账',
        missing: '夜里街灯多少盏没一本账，暂缺不编。' },
      { id: 'xw-vfx-rain-puddle-001', name: '雨天水花与积水', tierName: '近看细致', unit: '处',
        reuse: '雨天街面同一片水花，雨大一点小一点还是同一编号。',
        source: '下雨才有，眼下多少处没记',
        missing: '下雨才有，眼下多少处没记，暂缺不编。' },
    ] },
];

/* 天气种类的人话名（城里天气账的键对到这里，认不出的不数） */
var _a384WeatherNames = {
  sun: '晴天', cloud: '多云', rain: '下雨', storm: '雷雨',
  snow: '下雪', fog: '起雾', heat: '闷热', cold: '寒潮',
};

/* ---------- 小工具 ---------- */
function _a384Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _a384BookByKey(key) {
  for (var i = 0; i < ASSET384_BOOKS.length; i++) {
    if (ASSET384_BOOKS[i].key === key) return ASSET384_BOOKS[i];
  }
  return null;
}
function _a384BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
/* 只窥视原格：账不在、形状不对就回 null 明说暂缺，绝不调
 * 会补种子会落键的入口，不报错、不编数。 */
function _a384State() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state &&
        typeof GAME.state === 'object' && !Array.isArray(GAME.state)) {
      return GAME.state;
    }
  } catch (e) {}
  return null;
}
function _a384Arr(v) { return Array.isArray(v) ? v : null; }
function _a384Obj(v) {
  return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
}
function _a384Names(list, pick) {
  var out = [];
  (list || []).slice(0, ASSET384_PARAMS.rowCap).forEach(function (row) {
    if (out.length >= ASSET384_PARAMS.cardNameCap) return;
    var s = pick(row);
    if (typeof s === 'string' && s.trim()) out.push(s.trim().slice(0, 40));
  });
  return out;
}

/* ---------- 编号校验（照总册规矩） ---------- */
function asset384IdCheck(id, bookKey) {
  if (typeof id !== 'string' || id.length > 64) return null;
  var m = id.match(/^xw-(chr|veh|vfx)-([a-z][a-z0-9]*)-([a-z][a-z0-9]*)-([0-9]{3})$/);
  if (!m || m[4] === '000') return null;
  var book = null;
  ASSET384_BOOKS.forEach(function (b) { if (b.code === m[1]) book = b; });
  if (!book) return null;
  if (bookKey !== undefined && book.key !== bookKey) return null;
  /* 总册的编号认法在场时再对一遍，对不上就不认 */
  try {
    if (typeof asset383IdParse === 'function') {
      var p = asset383IdParse(id);
      if (!p || p.libKey !== book.key) return null;
    }
  } catch (e) { return null; }
  return { id: id, bookKey: book.key, bookName: book.name, code: m[1],
    cat: m[2], name: m[3], seq: parseInt(m[4], 10) };
}
/* 逐个校验一批登记：样子、册码对册、重号。默认校验本册
 * 全部登记；传进来的清单照同样规矩校验。 */
function asset384Validate(rows) {
  var list = rows;
  if (!Array.isArray(list)) {
    list = [];
    ASSET384_BOOKS.forEach(function (b) {
      b.entries.forEach(function (e) {
        list.push({ id: e.id, bookKey: b.key, name: e.name });
      });
    });
  }
  var seen = Object.create(null), bad = [], dup = [];
  list.forEach(function (row) {
    var id = row && typeof row === 'object' ? row.id : row;
    var bookKey = row && typeof row === 'object' ? row.bookKey : undefined;
    if (!asset384IdCheck(id, bookKey)) { bad.push(String(id)); return; }
    if (seen[id]) dup.push(id);
    seen[id] = true;
  });
  return { ok: !bad.length && !dup.length, total: list.length,
    bad: bad, dup: dup };
}

/* ---------- 眼下多少：照现账数，数不到回 null ---------- */
/* 每件回 {count, text, examples, note}：count 是账上数得清
 * 的数，数不到为 null；text 给了就照它说（上限、开法这类
 * 不是死数的）；examples 是账上点得到的名字。 */
function _a384StoreStaff(st) {
  var list = st && st.stores ? _a384Arr(st.stores.list) : null;
  if (!list) return null;
  var sum = 0, known = 0, unknown = 0;
  list.slice(0, ASSET384_PARAMS.rowCap).forEach(function (s) {
    if (!_a384Obj(s)) return;
    if (typeof s.staff === 'number' && isFinite(s.staff) && s.staff >= 0) {
      sum += Math.floor(s.staff); known++;
    } else unknown++;
  });
  if (!known && unknown) return null; /* 一家都没记人数，不拿零冒充 */
  return { count: sum,
    note: unknown ? '还有' + unknown + '家店没记店员数，这个数不全。'
      : '照' + known + '家店的店员数加的。',
    examples: _a384Names(list, function (s) {
      return _a384Obj(s) && typeof s.staff === 'number'
        ? String(s.name || '没名字的店') + ' ' + Math.floor(s.staff) + '人' : null;
    }) };
}
function _a384HqStaff(st) {
  var list = st && st.employees ? _a384Arr(st.employees.list) : null;
  if (!list) return null;
  var rows = list.slice(0, ASSET384_PARAMS.rowCap)
    .filter(function (e) { return _a384Obj(e) && e.name; });
  return { count: rows.length, note: '照员工名册数的人。',
    examples: _a384Names(rows, function (e) {
      return String(e.name) + (e.pos || e.slot ? '·' + String(e.pos || e.slot) : '');
    }) };
}
function _a384Neighbors(st) {
  var people = null, where = '';
  try {
    if (typeof social350People === 'function') {
      var v = social350People();
      if (v && v.known !== false && Array.isArray(v.people) && v.people.length) {
        people = v.people;
        where = v.storeName ? String(v.storeName) + '门口' : '';
      }
    }
  } catch (e) { people = null; }
  if (!people) {
    try {
      if (typeof popNearRosterOf === 'function' && st && st.stores &&
          Array.isArray(st.stores.list)) {
        for (var i = 0; i < st.stores.list.length; i++) {
          var s = st.stores.list[i];
          if (_a384Obj(s) && !_a384BadId(s.id) &&
              (!s.status || s.status === '营业中')) {
            var roster = popNearRosterOf(s.id);
            if (roster && Array.isArray(roster.people) && roster.people.length) {
              people = roster.people;
              where = String(s.name || '没名字的店') + '门口';
            }
            break;
          }
        }
      }
    } catch (e) { people = null; }
  }
  if (!people) return null;
  var rows = people.slice(0, ASSET384_PARAMS.rowCap)
    .filter(function (p) { return _a384Obj(p) && p.name; });
  if (!rows.length) return null;
  return { count: rows.length,
    note: (where ? where + '认得的街坊' : '认得的街坊') +
      '，别家店门口的还没逐个认全。',
    examples: _a384Names(rows, function (p) {
      return String(p.name) + (p.kindName ? '·' + String(p.kindName) : '');
    }) };
}
function _a384Riders(st, self) {
  var list = st && st.delivery ? _a384Arr(st.delivery.riders) : null;
  if (!list) return null;
  var rows = list.slice(0, ASSET384_PARAMS.rowCap).filter(function (r) {
    return _a384Obj(r) && r.name &&
      (self ? r.provider === 'self' : r.provider !== 'self');
  });
  return { count: rows.length, note: '照骑手名册数的人。',
    examples: _a384Names(rows, function (r) { return String(r.name); }) };
}
function _a384ColdTrucks(st) {
  var kitchen = st ? _a384Obj(st.kitchen) : null;
  var fleet = kitchen ? _a384Obj(kitchen.fleet) : null;
  var list = fleet ? _a384Arr(fleet.vehicles) : null;
  if (!list) return null;
  var rows = list.slice(0, ASSET384_PARAMS.rowCap)
    .filter(function (v) { return _a384Obj(v) && v.id; });
  var mode = fleet.mode === '自营' ? '眼下冷链靠自家车队跑。'
    : fleet.mode === '混合' ? '眼下冷链自家车和外面的车一起跑。'
    : fleet.mode === '第三方' ? '眼下冷链靠外面的车队跑。' : '';
  return { count: rows.length,
    note: (rows.length ? '照中央厨房车队数的车。' : '车队账上眼下没有自有车。') + mode,
    examples: _a384Names(rows, function (v) { return '冷藏车 ' + String(v.id); }) };
}
function _a384FounderCars(st) {
  var life = st ? _a384Obj(st.founderLife) : null;
  var list = life ? _a384Arr(life.assets) : null;
  if (!list) return null;
  var rows = list.slice(0, ASSET384_PARAMS.rowCap).filter(function (a) {
    return _a384Obj(a) && a.kind === 'car' && a.status !== '已售';
  });
  return { count: rows.length, note: '照老板名下资产数的车，卖掉的不算。',
    examples: _a384Names(rows, function (a) {
      return String(a.name || '没名字的车');
    }) };
}
function _a384DetailCap(key, label, unit) {
  var caps = null;
  try {
    if (typeof DECOR3D_PEAK !== 'undefined' && DECOR3D_PEAK &&
        DECOR3D_PEAK.detailCaps) caps = DECOR3D_PEAK.detailCaps;
  } catch (e) { caps = null; }
  var cap = caps ? caps[key] : null;
  if (typeof cap !== 'number' || !isFinite(cap) || cap <= 0) return null;
  return { count: null,
    text: '一间店忙起来至多' + label + Math.floor(cap) + unit +
      '，眼下几' + unit + '随忙闲变，不报死数。',
    examples: [], note: '' };
}
function _a384Moods() {
  var moods = null;
  try {
    if (typeof DECOR3D_MOODS !== 'undefined' && Array.isArray(DECOR3D_MOODS)) {
      moods = DECOR3D_MOODS;
    }
  } catch (e) { moods = null; }
  if (!moods) return null;
  var rows = moods.filter(function (m) { return _a384Obj(m) && m.name; });
  if (!rows.length) return null;
  return { count: rows.length, note: '照店里时段样子数的档。',
    examples: rows.map(function (m) { return String(m.name); }) };
}
function _a384WeatherKinds() {
  var ops = null;
  try {
    if (typeof DynCity !== 'undefined' && DynCity && DynCity.WX_OPS &&
        typeof DynCity.WX_OPS === 'object') ops = DynCity.WX_OPS;
  } catch (e) { ops = null; }
  if (!ops) return null;
  var names = Object.keys(ops)
    .filter(function (k) { return _a384WeatherNames[k]; })
    .map(function (k) { return _a384WeatherNames[k]; });
  if (!names.length) return null;
  return { count: names.length, note: '照城里天气种类数的。',
    examples: names.slice(0, ASSET384_PARAMS.cardNameCap) };
}
function _a384NightLight(st) {
  var mode = null;
  try {
    var eco = st ? _a384Obj(st.eco) : null;
    var dyn = eco ? _a384Obj(eco.dyn242) : null;
    var v244 = dyn ? _a384Obj(dyn.v244) : null;
    var light = v244 ? _a384Obj(v244.light) : null;
    if (light && ['auto', 'on', 'off'].indexOf(light.mode) >= 0) mode = light.mode;
  } catch (e) { mode = null; }
  if (!mode) return null;
  var how = mode === 'on' ? '每晚都开' : mode === 'off' ? '眼下关着' : '节日期间自动开';
  return { count: null,
    text: '夜里街灯' + how + '，多少盏没一本账，暂缺不编。',
    examples: [], note: '' };
}
function _a384CountOf(entryId, st) {
  switch (entryId) {
    case 'xw-chr-staff-store-001': return _a384StoreStaff(st);
    case 'xw-chr-staff-hq-001': return _a384HqStaff(st);
    case 'xw-chr-resident-neighbor-001': return _a384Neighbors(st);
    case 'xw-chr-rider-self-001': return _a384Riders(st, true);
    case 'xw-chr-rider-third-001': return _a384Riders(st, false);
    case 'xw-veh-delivery-coldtruck-001': return _a384ColdTrucks(st);
    case 'xw-veh-founder-car-001': return _a384FounderCars(st);
    case 'xw-vfx-kitchen-steam-001': return _a384DetailCap('steam', '冒', '团');
    case 'xw-vfx-kitchen-flame-001': return _a384DetailCap('flames', '有', '处');
    case 'xw-vfx-light-mood-001': return _a384Moods();
    case 'xw-vfx-weather-sky-001': return _a384WeatherKinds();
    case 'xw-vfx-light-nightshow-001': return _a384NightLight(st);
    default: return null; /* 没账的那几件，明说暂缺 */
  }
}

/* ---------- 三册展开（只看不落键） ---------- */
function asset384Books() {
  var st = _a384State();
  return ASSET384_BOOKS.map(function (book) {
    var entries = book.entries.map(function (e) {
      var got = null;
      try { got = _a384CountOf(e.id, st); } catch (err) { got = null; }
      var count = got && typeof got.count === 'number' ? got.count : null;
      var countText = got && got.text ? got.text
        : count !== null ? '眼下账上有' + count + e.unit + '。'
        : e.missing;
      return {
        id: e.id, name: e.name, tierName: e.tierName, unit: e.unit,
        reuse: e.reuse, source: e.source,
        count: count, countText: countText,
        status: count !== null ? 'known'
          : (got && got.text ? 'described' : 'missing'),
        note: got && got.note ? got.note : '',
        examples: got && Array.isArray(got.examples) ? got.examples : [],
        idOk: !!asset384IdCheck(e.id, book.key),
      };
    });
    var known = entries.filter(function (e) { return e.count !== null; });
    var missing = entries.filter(function (e) { return e.status === 'missing'; });
    return {
      key: book.key, code: book.code, name: book.name,
      tierName: book.tierName, desc: book.desc, reuse: book.reuse,
      entries: entries, registered: entries.length,
      knownCount: known.length,
      missingNames: missing.map(function (e) { return e.name; }),
    };
  });
}
var _a384SelBook = null; /* 眼前选的哪一册，只记这一屏 */
function asset384View(selKey) {
  var books = asset384Books();
  var sel = null;
  var want = selKey !== undefined ? selKey : _a384SelBook;
  books.forEach(function (b) { if (b.key === want) sel = b; });
  if (!sel) sel = books[0];
  var registered = 0, known = 0;
  books.forEach(function (b) {
    registered += b.registered;
    known += b.knownCount;
  });
  var check = asset384Validate();
  return {
    books: books, selected: sel, registered: registered,
    knownCount: known, check: check,
    text: '人物、车辆、特效三册新开，共登记' + registered +
      '件样子；眼下能照账数清' + known + '件，其余明说暂缺、不编数。' +
      '同一件多处摆、换色换装还是同一编号。',
    checkText: check.ok
      ? '编号逐个对过，' + check.total + '件没有重号、没有对错册的。'
      : '编号有对不上的，先别照这册取用。',
  };
}
function asset384CardHTML(selKey) {
  var v = asset384View(selKey);
  var html = '<div class="asset384-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '此前没开册的人、车和热闹光影，这回逐件登记进来，各家照编号取用。</div>';
  html += '<div style="margin:6px 0">' + _a384Esc(v.text) + '</div>';
  html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">';
  v.books.forEach(function (b) {
    var on = v.selected && b.key === v.selected.key;
    html += '<button type="button" data-a384-book="' + _a384Esc(b.key) + '"' +
      ' style="min-height:44px;padding:6px 12px;border-radius:10px;cursor:pointer;' +
      'border:1px solid rgba(128,128,128,.45);background:' +
      (on ? 'rgba(201,162,75,.28)' : 'transparent') + ';color:inherit">' +
      _a384Esc(b.name) + ' ' + b.registered + '件</button>';
  });
  html += '</div>';
  var sel = v.selected;
  if (sel) {
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">' + _a384Esc(sel.name) +
      ' · 主要照' + _a384Esc(sel.tierName) + '做</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a384Esc(sel.desc) + '</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a384Esc(sel.reuse) + '</div>';
    sel.entries.forEach(function (e) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a384Esc(e.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _a384Esc(e.tierName) + ' · 编号 ' + _a384Esc(e.id) + '</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a384Esc(e.countText) +
        (e.note ? _a384Esc(e.note) : '') + '</div>';
      if (e.examples.length) {
        html += '<div style="opacity:.75;font-size:12px">账上点得到：' +
          e.examples.map(_a384Esc).join(' · ') + '</div>';
      }
      html += '<div style="opacity:.75;font-size:12px">' +
        _a384Esc(e.reuse) + '</div>';
      html += '</div>';
    });
    html += '</div>';
  }
  html += '<div style="opacity:.85;font-size:12px;margin-top:8px">' +
    _a384Esc(v.checkText) + '</div>';
  html += '</div>';
  return html;
}
function asset384Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-a384-book]').forEach(function (b) {
    if (b._a384Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._a384Bound = true;
    b.addEventListener('click', function () {
      _a384SelBook = String(b.getAttribute('data-a384-book') || '');
      if (typeof rerender === 'function') rerender();
      else if (root) {
        root.innerHTML = asset384CardHTML();
        asset384Bind(root);
      }
    });
  });
}
function asset384Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>人物、车辆、特效三册</h4><div id="asset384CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#asset384CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = asset384CardHTML();
    asset384Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 物件总册第二步结束 v3.84 ================= */
