/* ================= 物件总册第三步（sandbox/asset386.js）v3.86 =================
 * 建模/系统组：接 v3.83 物件总册与 v3.84 人物、车辆、特效
 * 三册，把此前只报了件数、没逐件登记的设备册、家具册、
 * 建筑册逐件开册，再把食材档案往前推一小步：批次流水。
 * 九册规矩照旧：每样东西一个编号（xw-<册码>-<类>-<名>-
 * <序号>），编号定了不改名、不重用；精度照旧分近看细致、
 * 中景清楚、远看简洁三档，每件登记时写明主要照哪一档
 * 做；同一件东西多处摆、换个颜色还是同一件、同一编号，
 * 不重复做、不重复存。纯看样子的一册不带经营数值：图册
 * 上的造价、座位、舒适分一律不进这张卡、不进任何账。
 * 本文件只读现账、只派生描述，一分钱不动、不落任何键：
 *   ① 设备与家具逐件照装修图册登记：后厨与收银吧台归设
 *      备册，其余归家具册，每件编号由册码、图册类别与图
 *      册原名小写拼成（驼峰转小写，照总册规矩），同名重
 *      件顺延序号、不重号。眼下摆了多少照各家店已保存的
 *      摆法数，只数亲手摆下存住的；一家店的摆法都没对
 *      上就明说暂缺，不拿开局摆法冒充亲手摆的。图册没拼
 *      进来，整册明说暂缺、不编件数；
 *   ② 建筑册逐件照四种起步店面规格登记，眼下几家店是这
 *      一档照门店名单的面积对档数，点得到店名；面积没记
 *      的店不硬安档位，单独报数。住宅、写字楼、商场、市
 *      政楼还没逐栋编进来，卡上明说，不冒充已登记；
 *   ③ 食材批次流水一小步：把现账里真发生过的四类事按日
 *      子排成一条流水——采购到货入仓、临期优先领料与报
 *      损登记、盘点与报废登记、赛道食材清单核对。只窥视
 *      原格，绝不调会清洗、会补种子、会落键的入口；哪本
 *      账没拼进来就明说那一类暂缺，账在但一笔没有就是
 *      零、明说还没有。流水只照原单摆量与单号，不重算钱、
 *      不改仓里量，同一批货在两处办过就摆两笔、各自单号
 *      认得清，不合并也不重复处置。每一笔照单号编一个食
 *      材册编号（xw-fod-flow-…）认这笔流水，单号暂缺的
 *      不编编号、明说暂缺；
 *   ④ 编号逐个校验：样子对不对、册码对不对册、有没有重
 *      号，总册的编号认法在场时再对一遍，对不上就不说对
 *      得上。各件眼下摆了多少不相加成经营结论，总览只报
 *      登记了多少件样子、几件数得清、流水几笔。
 * 只看不落键，选哪一册细看只记在眼前这一屏，关掉就忘。
 * 文案只写游戏世界里的事，界面上叫「设备、家具、建筑
 * 三册与食材批次流水」。
 * 集成（集成组）：
 *   - 拼入顺序：排在 asset384.js 之后即可（编号认法在场
 *     时对一遍，不在也不报错）；装修图册、门店名单与四
 *     本食材账全守卫读取，任一本没拼进来那几件明说暂
 *     缺。拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - 挂载建议：总部总览仿 asset384 加独立容器
 *       var _asset386Box = document.createElement('div');
 *       _asset386Box.id = 'asset386Box'; B.appendChild(_asset386Box);
 *       try { if (typeof asset386Mount === 'function') asset386Mount(_asset386Box); } catch (e) {}
 *     点哪一册就在卡里展开细看，无其他按钮；
 *   - 无存档键、无读档接线：全部现账现派生，旧档照常开。
 * 函数名查重：asset386 / ASSET386 / _a386 前缀在 sandbox
 * 内无重名（2026-12-18 grep 核过）。 */
var ASSET386_PARAMS = {
  /* 卡上每件至多点名这么多家店，其余报总数 */
  cardNameCap: 4,
  /* 数现账至多翻这么多行，坏档天价不放大 */
  rowCap: 2000,
  /* 批次流水卡上至多摆最近这么多笔，其余报总数 */
  flowShowCap: 12,
  /* 一册展开至多摆这么多件，其余报总数照编号在册 */
  entryShowCap: 60,
};

/* ---------- 三册册面（件照现账逐件派生，不写死清单） ---------- */
var ASSET386_BOOKS = [
  { key: 'equipment', code: 'eqp', name: '设备册', tierName: '近看细致',
    desc: '后厨的灶台冷柜烤箱、收银吧台展示柜，逐件登记进来，各家店照编号取同一件，摆法各家自己的。',
    reuse: '同一台设备多家店摆只登记一件：换个颜色、换店牌字还是同一编号。',
    missing: '装修图册还没对上，设备册逐件登记先不报数。' },
  { key: 'furniture', code: 'fur', name: '家具册', tierName: '近看细致',
    desc: '桌椅卡座、绿植隔断、吊灯橱窗外摆，店堂里坐的靠的看的逐件登记进来。',
    reuse: '同一件家具多家店摆只登记一件：换布面颜色、换木色还是同一编号。',
    missing: '装修图册还没对上，家具册逐件登记先不报数。' },
  { key: 'building', code: 'bld', name: '建筑册', tierName: '中景清楚',
    desc: '四种起步店面规格逐件登记进来，站在街对面认得出是哪一档、哪一家的；住宅写字楼商场市政楼还没逐栋编进来，逐版补。',
    reuse: '同一档店面多家店开只登记一件：换招牌字、换门头颜色还是同一编号。',
    missing: '店面规格的账还没对上，建筑册逐件登记先不报数。' },
];
/* 图册类别的人话名（认不出的类别照原名摆，不硬安） */
var _a386CatNames = {
  kitchen: '后厨设备', counter: '收银吧台', seats: '桌椅卡座',
  green: '软装绿植', light: '灯光墙面', storefront: '橱窗外摆',
};

/* ---------- 小工具 ---------- */
function _a386Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _a386Obj(v) {
  return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
}
function _a386Arr(v) { return Array.isArray(v) ? v : null; }
function _a386BadId(id) {
  return id == null || String(id) === '' || String(id) === '__proto__' ||
    String(id) === 'constructor' || String(id) === 'prototype';
}
/* 只窥视原格：账不在、形状不对就回 null 明说暂缺，绝不调
 * 会清洗会补种子会落键的入口，不报错、不编数。 */
function _a386State() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state &&
        typeof GAME.state === 'object' && !Array.isArray(GAME.state)) {
      return GAME.state;
    }
  } catch (e) {}
  return null;
}
function _a386Day() {
  var st = _a386State();
  var d = st && st.time ? +st.time.day : NaN;
  return (isFinite(d) && d >= 1 && d <= 100000) ? Math.floor(d) : null;
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _a386Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _a386QtyTxt(q) {
  var n = Math.round((+q || 0) * 10) / 10;
  return (n % 1 ? n.toLocaleString('zh-CN')
    : Math.round(n).toLocaleString('zh-CN'));
}
/* 编号的一截：小写字母数字，字母开头；拼不出的回 null，
 * 那件明说编号暂缺，不硬编。 */
function _a386Seg(raw) {
  var s = String(raw == null ? '' : raw).toLowerCase()
    .replace(/[^a-z0-9]/g, '').slice(0, 24);
  if (!s || !/^[a-z]/.test(s)) return null;
  return s;
}
function _a386MakeId(code, cat, name, seen) {
  var c = _a386Seg(cat), n = _a386Seg(name);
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

/* ---------- 编号校验（照总册规矩） ---------- */
function asset386IdCheck(id, bookKey) {
  if (typeof id !== 'string' || id.length > 64) return null;
  var m = id.match(/^xw-(eqp|fur|bld|fod)-([a-z][a-z0-9]*)-([a-z][a-z0-9]*)-([0-9]{3})$/);
  if (!m || m[4] === '000') return null;
  var keyOf = { eqp: 'equipment', fur: 'furniture',
    bld: 'building', fod: 'food' };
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
/* 逐个校验一批登记：样子、册码对册、重号。默认校验本卡
 * 三册全部登记（照现账派生，图册不在就是零件）；传进来
 * 的清单照同样规矩校验。 */
function asset386Validate(rows) {
  var list = rows;
  if (!Array.isArray(list)) {
    list = [];
    asset386Books().forEach(function (b) {
      b.entries.forEach(function (e) {
        if (e.id) list.push({ id: e.id, bookKey: b.key, name: e.name });
      });
    });
  }
  var seen = Object.create(null), bad = [], dup = [];
  list.forEach(function (row) {
    var id = row && typeof row === 'object' ? row.id : row;
    var bookKey = row && typeof row === 'object' ? row.bookKey : undefined;
    if (!asset386IdCheck(id, bookKey)) { bad.push(String(id)); return; }
    if (seen[id]) dup.push(id);
    seen[id] = true;
  });
  return { ok: !bad.length && !dup.length, total: list.length,
    bad: bad, dup: dup };
}

/* ---------- 设备/家具：照图册逐件登记、照摆法数 ---------- */
function _a386Catalog() {
  try {
    if (typeof DECOR3D_CATALOG !== 'undefined' &&
        Array.isArray(DECOR3D_CATALOG)) return DECOR3D_CATALOG;
  } catch (e) {}
  return null;
}
function _a386Tiers() {
  try {
    if (typeof DECOR3D_TIERS !== 'undefined' &&
        Array.isArray(DECOR3D_TIERS)) return DECOR3D_TIERS;
  } catch (e) {}
  return null;
}
function _a386Stores(st) {
  var list = st && _a386Obj(st.stores) ? _a386Arr(st.stores.list) : null;
  if (!list) return null;
  return list.slice(0, ASSET386_PARAMS.rowCap)
    .filter(function (s) { return _a386Obj(s) && !_a386BadId(s.id); });
}
/* 各家店已保存摆法里每件摆了多少、在哪几家摆。摆法一本
 * 都没对上回 null：眼下摆了多少明说暂缺。 */
function _a386Placed(stores) {
  if (!stores) return null;
  var byRef = Object.create(null), laidStores = 0;
  stores.forEach(function (s) {
    var items = _a386Obj(s.decor3d) ? _a386Arr(s.decor3d.items) : null;
    if (!items) return;
    laidStores++;
    items.slice(0, ASSET386_PARAMS.rowCap).forEach(function (it) {
      if (!_a386Obj(it) || _a386BadId(it.id)) return;
      var ref = String(it.id);
      var row = byRef[ref] || (byRef[ref] = { count: 0, stores: [] });
      row.count++;
      var sName = String(s.name || '没名字的店').slice(0, 40);
      if (row.stores.indexOf(sName) < 0 &&
          row.stores.length < ASSET386_PARAMS.cardNameCap) {
        row.stores.push(sName);
      }
    });
  });
  if (!laidStores) return null;
  return { byRef: byRef, laidStores: laidStores };
}
function _a386CatalogBook(book, catalog, placed, seen) {
  if (!catalog) {
    return { key: book.key, code: book.code, name: book.name,
      tierName: book.tierName, desc: book.desc, reuse: book.reuse,
      status: 'missing', entries: [], registered: null, knownCount: 0,
      countText: book.missing };
  }
  var entries = [];
  catalog.slice(0, ASSET386_PARAMS.rowCap).forEach(function (c) {
    if (!_a386Obj(c) || _a386BadId(c.id)) return;
    var isEqp = c.cat === 'kitchen' || c.cat === 'counter';
    if ((book.key === 'equipment') !== isEqp) return;
    var id = _a386MakeId(book.code, c.cat, c.id, seen);
    var got = placed ? placed.byRef[String(c.id)] : null;
    var count = placed ? (got ? got.count : 0) : null;
    entries.push({
      id: id, refId: String(c.id),
      name: String(c.name || c.id).slice(0, 40),
      catName: _a386CatNames[c.cat] || String(c.cat || '店里物件').slice(0, 20),
      tierName: book.tierName, unit: '件',
      desc: String(c.desc || '').slice(0, 60),
      reuse: book.reuse, count: count,
      countText: count !== null
        ? '眼下各家店亲手摆了' + count + '件。'
        : '各家店的摆法还没对上，眼下摆了多少暂缺。',
      note: placed
        ? '照' + placed.laidStores + '家店已保存的摆法数的，开局摆法不算亲手摆的。'
        : '',
      examples: got ? got.stores.slice() : [],
      idOk: !!id && !!asset386IdCheck(id, book.key),
      idText: id ? '编号 ' + id : '编号暂缺，这件的名字拼不出编号，不硬编。',
    });
  });
  var known = entries.filter(function (e) { return e.count !== null; });
  return { key: book.key, code: book.code, name: book.name,
    tierName: book.tierName, desc: book.desc, reuse: book.reuse,
    status: entries.length ? 'registered' : 'empty',
    entries: entries, registered: entries.length,
    knownCount: known.length,
    countText: entries.length
      ? '逐件登记了' + entries.length + '件样子。'
      : '图册里这一册眼下一件都没有，明说是零。' };
}
/* ---------- 建筑：照店面规格逐件登记、照面积对档 ---------- */
function _a386BuildingBook(book, tiers, stores, seen) {
  if (!tiers) {
    return { key: book.key, code: book.code, name: book.name,
      tierName: book.tierName, desc: book.desc, reuse: book.reuse,
      status: 'missing', entries: [], registered: null, knownCount: 0,
      countText: book.missing };
  }
  /* 面积照连续区间对档：这一档从它的下限起、到下一档
   * 下限止（119.5㎡也落得进小店），一家店只落一档；
   * 比最小一档还小的店单独报，不硬塞进小店。 */
  var sorted = tiers.slice(0, 64)
    .filter(function (t) { return _a386Obj(t) && !_a386BadId(t.id); })
    .sort(function (x, y) { return (+x.areaMin || 0) - (+y.areaMin || 0); });
  var noArea = 0, belowSmall = 0;
  var byTier = Object.create(null);
  if (stores) {
    stores.forEach(function (st) {
      var area = +st.area;
      if (!isFinite(area) || area <= 0) { noArea++; return; }
      var hit = null;
      sorted.forEach(function (t) {
        var lo = +t.areaMin;
        if (isFinite(lo) && area >= lo) hit = t;
      });
      if (!hit) { belowSmall++; return; }
      var row = byTier[String(hit.id)] ||
        (byTier[String(hit.id)] = { count: 0, names: [] });
      row.count++;
      if (row.names.length < ASSET386_PARAMS.cardNameCap) {
        row.names.push(String(st.name || '没名字的店').slice(0, 40) +
          ' ' + Math.round(area) + '㎡');
      }
    });
  }
  var entries = [];
  sorted.forEach(function (t, i) {
    var id = _a386MakeId(book.code, 'store', t.id, seen);
    var lo = +t.areaMin;
    var nextLo = i + 1 < sorted.length ? +sorted[i + 1].areaMin : NaN;
    var got = byTier[String(t.id)];
    var count = stores ? (got ? got.count : 0) : null;
    var areaTxt = isFinite(lo)
      ? (isFinite(nextLo)
        ? Math.round(lo) + '㎡起、不到' + Math.round(nextLo) + '㎡'
        : Math.round(lo) + '㎡起')
      : '面积暂缺';
    var notes = [];
    if (stores && noArea) {
      notes.push('还有' + noArea + '家店没记面积，没硬安档位。');
    }
    if (stores && belowSmall && i === 0) {
      notes.push('还有' + belowSmall + '家店比最小一档还小，单独报、没硬塞进这一档。');
    }
    entries.push({
      id: id, refId: String(t.id),
      name: String(t.name || t.id).slice(0, 40) + '店面',
      catName: '起步店面', tierName: book.tierName, unit: '家',
      desc: String(t.desc || '').slice(0, 60),
      reuse: book.reuse, count: count, areaText: areaTxt,
      countText: count !== null
        ? '眼下' + count + '家店是这一档（' + areaTxt + '）。'
        : '门店名单还没对上，几家店是这一档暂缺（' + areaTxt + '）。',
      note: notes.join(''),
      examples: got ? got.names : [],
      idOk: !!id && !!asset386IdCheck(id, book.key),
      idText: id ? '编号 ' + id : '编号暂缺，这件的名字拼不出编号，不硬编。',
    });
  });
  var known = entries.filter(function (e) { return e.count !== null; });
  return { key: book.key, code: book.code, name: book.name,
    tierName: book.tierName, desc: book.desc, reuse: book.reuse,
    status: entries.length ? 'registered' : 'empty',
    entries: entries, registered: entries.length,
    knownCount: known.length, belowSmall: stores ? belowSmall : null,
    noArea: stores ? noArea : null,
    countText: entries.length
      ? '逐件登记了' + entries.length + '件样子。' +
        (stores && belowSmall
          ? '比最小一档还小的店有' + belowSmall + '家，单独报。' : '')
      : '店面规格眼下一件都没有，明说是零。' };
}
function asset386Books() {
  var st = _a386State();
  var catalog = _a386Catalog();
  var tiers = _a386Tiers();
  var stores = _a386Stores(st);
  var placed = _a386Placed(stores);
  var seen = Object.create(null);
  return ASSET386_BOOKS.map(function (book) {
    if (book.key === 'building') {
      return _a386BuildingBook(book, tiers, stores, seen);
    }
    return _a386CatalogBook(book, catalog, placed, seen);
  });
}

/* ---------- 食材批次流水（只窥视四本现账） ---------- */
function _a386CrossBox(st, key) {
  var cross = st ? _a386Obj(st.cross) : null;
  return cross ? _a386Obj(cross[key]) : null;
}
function _a386FlowRow(kind, kindName, o, day, qty, extra) {
  var inv = String(o.inv || '').slice(0, 40);
  if (!inv || _a386BadId(inv)) return null;
  if (!isFinite(day) || day < 1 || day > 100000) return null;
  var today = _a386Day();
  if (today !== null && day > today) return null;
  var docNo = String(o.docNo || '').slice(0, 40);
  return {
    kind: kind, kindName: kindName, inv: inv,
    storeName: String(extra.storeName || o.storeName || '').slice(0, 40),
    supName: String(o.supName || '').slice(0, 40),
    trackName: String(o.trackName || '').slice(0, 20),
    docNo: docNo, day: Math.floor(day), dateTxt: _a386Date(day),
    qty: (qty !== null && isFinite(qty) && qty >= 0) ? qty : null,
    qtyText: extra.qtyText != null ? String(extra.qtyText).slice(0, 24)
      : (qty !== null && isFinite(qty) ? String(qty) : ''),
    unit: String(extra.unit || o.unit || '').slice(0, 12),
    note: extra.note || '',
    id: null, idText: docNo ? '' : '单号暂缺，这笔不编编号。',
  };
}
/* 流水编号照单号算稳定短号：同一单号永远同号，不随
 * 账上先后与同日排序变。 */
function _a386FlowHash(docNo) {
  var s = String(docNo || ''), h = 5381;
  for (var i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  }
  return 'f' + h.toString(36);
}
function _a386DocNums(docNo) {
  return String(docNo || '').match(/\d+/g) || [];
}
function asset386FoodFlow() {
  var st = _a386State();
  var stores = _a386Stores(st);
  var storeNameOf = function (id) {
    var hit = '';
    (stores || []).forEach(function (s) {
      if (String(s.id) === String(id)) hit = String(s.name || '').slice(0, 40);
    });
    return hit;
  };
  var sources = [
    { key: 'supply', name: '采购到货入仓' },
    { key: 'ingredient380', name: '临期领料与报损登记' },
    { key: 'inv358', name: '盘点与报废登记' },
    { key: 'ingredient382', name: '赛道食材清单核对' },
  ];
  var rows = [], present = Object.create(null), voidedChecks = 0;
  var truncatedSources = [];
  /* 一、采购到货入仓：只认已到货的采购单 */
  var sup = _a386CrossBox(st, 'supply356');
  var orders = sup ? _a386Arr(sup.orders) : null;
  if (orders) {
    if (orders.length > ASSET386_PARAMS.rowCap) truncatedSources.push('采购到货入仓');
    present.supply = true;
    orders.slice(0, ASSET386_PARAMS.rowCap).forEach(function (o) {
      if (!_a386Obj(o) || !(+o.qty > 0)) return;
      var row = _a386FlowRow('supply', '到货入仓', o, +o.arriveDay,
        +o.qty, { storeName: storeNameOf(o.storeId),
          qtyText: o.qty, unit: o.unit,
          note: '哪批先出照到期先后走，先到期先出。' });
      if (row) rows.push(row);
    });
  }
  /* 二、临期优先领料与报损登记 */
  var ing380 = _a386CrossBox(st, 'ingredient380');
  var e380 = ing380 ? _a386Arr(ing380.entries) : null;
  if (e380) {
    if (e380.length > ASSET386_PARAMS.rowCap) truncatedSources.push('临期领料与报损登记');
    present.ingredient380 = true;
    e380.slice(0, ASSET386_PARAMS.rowCap).forEach(function (o) {
      if (!_a386Obj(o) || !(+o.qty > 0)) return;
      var kindName = o.kind === 'usefirst' ? '临期优先领料'
        : o.kind === 'scrap' ? '报损登记' : '';
      if (!kindName) return;
      var row = _a386FlowRow(o.kind, kindName, o, +o.day, +o.qty,
        { qtyText: o.qty, unit: o.unit, note: o.kind === 'scrap'
          ? '过期或临期的量封存清运，不上桌。'
          : '临期批次先领到后厨先用。' });
      if (row) rows.push(row);
    });
  }
  /* 三、盘点与报废登记 */
  var inv358 = _a386CrossBox(st, 'inv358');
  var e358 = inv358 ? _a386Arr(inv358.entries) : null;
  if (e358) {
    if (e358.length > ASSET386_PARAMS.rowCap) truncatedSources.push('盘点与报废登记');
    present.inv358 = true;
    e358.slice(0, ASSET386_PARAMS.rowCap).forEach(function (o) {
      if (!_a386Obj(o)) return;
      if (o.kind === 'count') {
        var bq = +o.bookQty, aq = +o.actualQty;
        var row = _a386FlowRow('count', '盘点登记', o, +o.day, null,
          { note: '账面 ' +
            (isFinite(bq) && bq >= 0 ? _a386QtyTxt(bq) : '暂缺') +
            '、实盘 ' +
            (isFinite(aq) && aq >= 0 ? _a386QtyTxt(aq) : '暂缺') +
            (isFinite(bq) && isFinite(aq)
              ? '，账面改成实盘数。' : '，数没记清，先不改账面。') });
        if (row) rows.push(row);
      } else if (o.kind === 'scrap' && +o.qty > 0) {
        var row2 = _a386FlowRow('scrap358', '报废登记', o, +o.day,
          +o.qty, { qtyText: o.qty, unit: o.unit,
            note: '报废多少从仓里现有量里扣多少，只扣一处。' });
        if (row2) rows.push(row2);
      }
    });
  }
  /* 四、赛道食材清单核对（赛道专属库实体一小步的流水） */
  var ing382 = _a386CrossBox(st, 'ingredient382');
  var e382 = ing382 ? _a386Arr(ing382.entries) : null;
  if (e382) {
    if (e382.length > ASSET386_PARAMS.rowCap) truncatedSources.push('赛道食材清单核对');
    present.ingredient382 = true;
    e382.slice(0, ASSET386_PARAMS.rowCap).forEach(function (o) {
      if (!_a386Obj(o) || o.kind !== 'check') return;
      var called = Math.round(+o.calledBefore);
      var missing = Math.round(+o.missingBefore);
      var calledOk = isFinite(called) && called >= 0;
      var missingOk = isFinite(missing) && missing >= 0;
      if (calledOk && missingOk && missing > called) {
        voidedChecks++;
        return;
      }
      var row = _a386FlowRow('check', '赛道清单核对',
        { inv: o.trackName ? o.trackName + '赛道清单' : '',
          docNo: o.docNo, storeName: o.storeName,
          trackName: o.trackName },
        +o.day, null,
        { note: '核对时菜单调用 ' +
            (calledOk ? called + ' 味' : '几味暂缺') +
            '、仓里没登记 ' +
            (missingOk ? missing + ' 味' : '几味暂缺') + '。' });
      if (row) rows.push(row);
    });
  }
  /* 照日子从新到旧排，同日照单号排；每笔照单号编食材册
   * 编号认这笔流水，重单号顺延序号不重号。 */
  rows.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    var na = _a386DocNums(a.docNo), nb = _a386DocNums(b.docNo);
    for (var i = 0; i < Math.max(na.length, nb.length); i++) {
      var d = (+nb[i] || 0) - (+na[i] || 0);
      if (d) return d;
    }
    if (a.docNo !== b.docNo) return a.docNo < b.docNo ? 1 : -1;
    if (a.kind !== b.kind) return a.kind < b.kind ? -1 : 1;
    return a.inv < b.inv ? -1 : a.inv > b.inv ? 1 : 0;
  });
  var seen = Object.create(null);
  rows.forEach(function (r) {
    if (!r.docNo) return;
    r.id = _a386MakeId('fod', 'flow', _a386FlowHash(r.docNo), seen);
    r.idText = r.id ? '编号 ' + r.id
      : '编号暂缺，这笔的单号拼不出编号，不硬编。';
  });
  var missingSources = sources
    .filter(function (s) { return !present[s.key]; })
    .map(function (s) { return s.name; });
  var byKind = Object.create(null);
  rows.forEach(function (r) {
    byKind[r.kindName] = (byKind[r.kindName] || 0) + 1;
  });
  var anyPresent = sources.some(function (s) { return present[s.key]; });
  return {
    key: 'foodflow', name: '食材批次流水',
    status: !anyPresent ? 'missing' : (rows.length ? 'registered' : 'empty'),
    rows: rows, total: rows.length, byKind: byKind,
    missingSources: missingSources,
    voidedChecks: voidedChecks, truncatedSources: truncatedSources,
    shown: rows.slice(0, ASSET386_PARAMS.flowShowCap),
    text: !anyPresent
      ? '食材的四本账都还没对上，批次流水暂缺，不编流水。'
      : rows.length
        ? '现账里真发生过的食材流水共' + rows.length +
          '笔，照日子从新到旧排，卡上留最近' +
          Math.min(rows.length, ASSET386_PARAMS.flowShowCap) +
          '笔；只照原单摆，不重算钱、不改仓里量。' +
          (voidedChecks
            ? '另有' + voidedChecks +
              '笔核对数对不上（没登记的比调用的还多），作废不认。' : '') +
          (truncatedSources.length
            ? truncatedSources.join('、') + '那本账笔数多，这回只翻了前' +
              ASSET386_PARAMS.rowCap + '笔，其余没摆进来。' : '') +
          (missingSources.length
            ? missingSources.join('、') + '那本账还没对上，那一类暂缺。' : '')
        : '账对上了，眼下还没有一笔食材流水，明说是零；' +
          '货到仓、领料报损、盘点或核对办过，这里就会排出来。' +
          (missingSources.length
            ? missingSources.join('、') + '那本账还没对上，那一类暂缺。' : ''),
  };
}

/* ---------- 一屏总览（只看不落键） ---------- */
var _a386SelBook = null; /* 眼前选的哪一册，只记这一屏 */
function asset386View(selKey) {
  var books = asset386Books();
  var flow = asset386FoodFlow();
  var tabs = books.map(function (b) {
    return { key: b.key, name: b.name, registered: b.registered,
      status: b.status };
  }).concat([{ key: flow.key, name: flow.name,
    registered: flow.total, status: flow.status }]);
  var want = selKey !== undefined ? selKey : _a386SelBook;
  var sel = null;
  books.forEach(function (b) { if (b.key === want) sel = b; });
  var selFlow = want === flow.key;
  if (!sel && !selFlow) sel = books[0];
  var registered = 0, known = 0, missingBooks = [];
  books.forEach(function (b) {
    if (b.registered !== null) registered += b.registered;
    known += b.knownCount;
    if (b.status === 'missing') missingBooks.push(b.name);
  });
  var check = asset386Validate(
    books.reduce(function (acc, b) {
      b.entries.forEach(function (e) {
        if (e.id) acc.push({ id: e.id, bookKey: b.key });
      });
      return acc;
    }, []));
  return {
    books: books, flow: flow, tabs: tabs,
    selected: selFlow ? null : sel, selectedFlow: selFlow,
    registered: registered, knownCount: known, check: check,
    missingBooks: missingBooks,
    text: '设备、家具、建筑三册逐件登记' +
      (missingBooks.length
        ? '，对上的册共登记' + registered + '件样子；' +
          missingBooks.join('、') + '的账还没对上，件数暂缺、不算进这个数'
        : '，共登记' + registered + '件样子') +
      '；眼下能照账数清' + known + '件' +
      '。同一件多处摆、换个颜色还是同一编号。' +
      '食材批次流水眼下' +
      (flow.status === 'missing' ? '暂缺' : flow.total + '笔') + '。',
    checkText: check.total
      ? (check.ok
        ? '已摆出的' + check.total +
          '件编号逐个对过，没有重号、没有对错册的' +
          (missingBooks.length ? '；没对上的那几册还不能算核对齐。' : '。')
        : '编号有对不上的，先别照这册取用。')
      : '三册的账都还没对上，编号无从对起，先不说对得上。',
  };
}
function asset386CardHTML(selKey) {
  var v = asset386View(selKey);
  var html = '<div class="asset386-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    (v.missingBooks.length
      ? '此前只报了件数的设备、家具和店面逐件登记中，' +
        v.missingBooks.join('、') +
        '还没对上、件数暂缺；食材进出仓的流水也排成一条线。'
      : '此前只报了件数的设备、家具和店面，这回逐件登记进来；食材进出仓的流水也排成一条线。') +
    '</div>';
  html += '<div style="margin:6px 0">' + _a386Esc(v.text) + '</div>';
  html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">';
  v.tabs.forEach(function (b) {
    var on = v.selectedFlow ? b.key === 'foodflow'
      : (v.selected && b.key === v.selected.key);
    html += '<button type="button" data-a386-book="' + _a386Esc(b.key) + '"' +
      ' style="min-height:44px;padding:6px 12px;border-radius:10px;cursor:pointer;' +
      'border:1px solid rgba(128,128,128,.45);background:' +
      (on ? 'rgba(201,162,75,.28)' : 'transparent') + ';color:inherit">' +
      _a386Esc(b.name) + ' ' +
      (b.registered === null || b.status === 'missing' ? '暂缺'
        : b.registered + (b.key === 'foodflow' ? '笔' : '件')) +
      '</button>';
  });
  html += '</div>';
  if (v.selectedFlow) {
    var flow = v.flow;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">食材批次流水</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a386Esc(flow.text) + '</div>';
    flow.shown.forEach(function (r) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a386Esc(r.kindName) +
        ' · ' + _a386Esc(r.inv) + '</span> ' +
        '<span style="opacity:.75;font-size:12px">' + _a386Esc(r.dateTxt) +
        (r.storeName ? ' · ' + _a386Esc(r.storeName) : '') +
        (r.supName ? ' · ' + _a386Esc(r.supName) + '供的' : '') +
        '</span></div>';
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        (r.qty !== null
          ? '这一笔量是 ' + _a386Esc(r.qtyText || r.qty) +
            (r.unit ? ' ' + _a386Esc(r.unit) : '，单位原单没记') + '。'
          : '') +
        _a386Esc(r.note) + '</div>';
      html += '<div style="opacity:.75;font-size:12px">' +
        (r.docNo ? '单号 ' + _a386Esc(r.docNo) + ' · ' : '') +
        _a386Esc(r.idText) + '</div>';
      html += '</div>';
    });
    if (flow.total > flow.shown.length) {
      html += '<div style="opacity:.75;font-size:12px;margin-top:4px">' +
        '只摆最近' + flow.shown.length + '笔，其余' +
        (flow.total - flow.shown.length) + '笔照样在账上。</div>';
    }
    html += '</div>';
  } else if (v.selected) {
    var sel = v.selected;
    html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.25)">';
    html += '<div style="font-weight:600">' + _a386Esc(sel.name) +
      ' · 主要照' + _a386Esc(sel.tierName) + '做</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a386Esc(sel.desc) + '</div>';
    html += '<div style="opacity:.85;font-size:12px;margin:4px 0">' +
      _a386Esc(sel.reuse) + ' ' + _a386Esc(sel.countText) + '</div>';
    sel.entries.slice(0, ASSET386_PARAMS.entryShowCap).forEach(function (e) {
      html += '<div style="padding:6px 0;border-top:1px solid rgba(128,128,128,.18)">';
      html += '<div><span style="font-weight:600">' + _a386Esc(e.name) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _a386Esc(e.catName) + ' · ' + _a386Esc(e.tierName) + ' · ' +
        _a386Esc(e.idText) + '</span></div>';
      if (e.desc) {
        html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
          _a386Esc(e.desc) + '。</div>';
      }
      html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
        _a386Esc(e.countText) +
        (e.note ? _a386Esc(e.note) : '') + '</div>';
      if (e.examples.length) {
        html += '<div style="opacity:.75;font-size:12px">账上点得到：' +
          e.examples.map(_a386Esc).join(' · ') + '</div>';
      }
      html += '</div>';
    });
    if (sel.entries.length > ASSET386_PARAMS.entryShowCap) {
      html += '<div style="opacity:.85;font-size:12px;margin-top:6px">' +
        '这一册先摆' + ASSET386_PARAMS.entryShowCap + '件，其余' +
        (sel.entries.length - ASSET386_PARAMS.entryShowCap) +
        '件照编号在册，不在这张卡里逐件摆。</div>';
    }
    html += '</div>';
  }
  html += '<div style="opacity:.85;font-size:12px;margin-top:8px">' +
    _a386Esc(v.checkText) + '</div>';
  html += '</div>';
  return html;
}
function asset386Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-a386-book]').forEach(function (b) {
    if (b._a386Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._a386Bound = true;
    b.addEventListener('click', function () {
      _a386SelBook = String(b.getAttribute('data-a386-book') || '');
      if (typeof rerender === 'function') rerender();
      else if (root) {
        root.innerHTML = asset386CardHTML();
        asset386Bind(root);
      }
    });
  });
}
function asset386Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>设备、家具、建筑三册与食材批次流水</h4>' +
    '<div id="asset386CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#asset386CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = asset386CardHTML();
    asset386Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 物件总册第三步结束 v3.86 ================= */
