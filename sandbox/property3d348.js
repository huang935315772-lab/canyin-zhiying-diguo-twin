/* ================= 房产外观与楼层（sandbox/property3d348.js）v3.48 B路 =================
 * 站到楼外看名下的房子：整栋楼一层层叠起来，写字楼是整面
 * 玻璃幕墙、公寓一户户阳台、临街商铺门头招牌加橱窗、商业
 * 综合体下边裙楼上边塔楼，别墅与大平层各有各的样子。点哪
 * 一层哪一层亮起来，旁边写清这一层做什么用；看够了点进屋
 * 装修，回到原来那套室内摆家具的界面，一分钱的规矩不变。
 *
 * 只呈现、不另造经营账：样子只读房产原账（名字、所在城市、
 * 状态、是哪一类房子）与调用方给的楼层用途派生，不扣钱、
 * 不进存档、不改资产；账上没有的（确切在哪一层、所在城市）
 * 明说暂缺，先按寻常样子摆着看，不把缺的编成真数。开局零
 * 变化：默认还是原来的室内视图，只有老板点了「楼外看看」
 * 才切到外观，关掉再进来回到室内；楼层与视角只记当次打开。
 * 出租、出售、抵押这些买卖的事不在本文件里办，进屋装修仍
 * 走既有 homeDecorCanDecorate / openHomeDecor3D 的老规矩
 * （临街商铺不住人、已售/出售中/租赁中不能进屋布置）。
 *
 * 画法与门店临街外观、总部大堂同一路数：程序化几何、现写
 * 的字、不贴实景图。整栋楼共用一副单位盒子与圆柱几何，窗
 * 格、阳台、幕墙竖框、行道树与楼外的人都成批摆（一批一
 * 次画完），楼再高也不逐扇窗建东西；楼外的人封顶 24 个，
 * 只是街边人气的样子，不逐人算账。
 *
 * 集成（集成组）：
 *   - 拼入顺序：排在 founder/home3d.js 之后即可（只读房产原
 *     账，homeDecorCanDecorate / openHomeDecor3D 任一没拼入
 *     也不报错，进屋入口会把该调哪一处交回来）；拼版清单里
 *     加本文件一块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - 房产室内界面顶栏加「楼外看看 / 屋里」两颗按钮，状态
 *     记在当次打开的变量里，点按走数据面：
 *       var st = property348ViewNext(S.propView, 'exterior', spec);
 *       S.propView = st;              // {view, floor, close}
 *       var cam = property348CamOf(st, spec);
 *     Esc 同样走 property348ViewNext(st, 'escape', spec)：
 *     楼外先回屋里，屋里再按才关界面（close 为真）；
 *   - 外观实景：进楼外时才建、切回屋里可留着藏起来：
 *       var grp = property348Build(THREE, spec, st);
 *       scene.add(grp);
 *     选层变化时重建或只换高亮都行，重建前
 *     property348Dispose(grp) 把共用几何材质一并收掉；
 *   - 楼层选择与用途标签可直接挂卡：
 *       property3d348Mount(el, asset, { onView: function (st, spec) {
 *         // st.view==='exterior' 时把镜头挪到 property348CamOf(st, spec)，
 *         // 并把 property348Build 的楼摆出来；'interior' 时藏楼回屋里
 *       }});
 *     卡上按钮带 data-property348-view / -floor / -enter，
 *     也可以只取 property3d348CardHTML(spec, st) 自己做委托；
 *   - 从地图/资产列表进屋仍走既有入口；本文件的进屋衔接：
 *       var r = property348EnterInterior(assetId);
 *     能进就直接打开室内装修（opened 为真），不能进把原因
 *     摆给老板看（r.msg），什么都别动。
 * 函数名查重：property348 / _p348 前缀无重名；与房产经营账
 * （property-ops348.js）同名的 PROPERTY348_PARAMS/TYPES 与
 * property348Mount/CardHTML 本文件改名 PROPERTY3D348_* /
 * property3d348Mount/CardHTML 避让（集成组 2026-12-16）。 */
var PROPERTY3D348_PARAMS = {
  peopleMax: 24,        /* 楼外街边的人至多摆这么多，只是人气样子 */
  floorMax: 40,         /* 楼层封顶，坏输入钳回 */
  windowCap: 1600,      /* 窗格成批摆的上限，超了先摆临街面 */
};

/* 各类房子的整栋样子：层数、面宽、层高、开间与立面配色。
 * 现账里已有四类（公寓/自住房/大平层/别墅）加临街商铺；
 * 写字楼与商业综合体现账还没这类资产，先把样子备好，
 * 哪天资产账里有了整栋写字楼/综合体份额，传 type 进来
 * 就能看，不用再改本文件。 */
var PROPERTY3D348_TYPES = {
  apartment: { id: 'apartment', name: '公寓楼', floors: 18, widthM: 30,
    depthM: 14, floorH: 3, bays: 8, kind: 'balcony',
    desc: '一户户阳台排开，楼下大堂进出，窗边晾着衣裳、摆着花。',
    palette: { wall: 0xf0e2c8, wallCss: '#f0e2c8', trim: 0xc9a24b,
      glass: 0x9fd3ee, rail: 0x5a6b62, roof: 0x8a7a5c } },
  seed: { id: 'seed', name: '住宅楼', floors: 12, widthM: 26,
    depthM: 13, floorH: 3, bays: 7, kind: 'balcony',
    desc: '住了多年的住宅楼，阳台一家一个样，楼下是街坊常走的路。',
    palette: { wall: 0xe9dcc0, wallCss: '#e9dcc0', trim: 0xa8503a,
      glass: 0xa8d4ea, rail: 0x6b5a48, roof: 0x7d6a52 } },
  flat: { id: 'flat', name: '大平层塔楼', floors: 22, widthM: 32,
    depthM: 16, floorH: 3.4, bays: 6, kind: 'terrace',
    desc: '一层两户的大平层塔楼，整面落地玻璃，露台一层层退开。',
    palette: { wall: 0xdfe6e2, wallCss: '#dfe6e2', trim: 0xc9a24b,
      glass: 0x8fcbe8, rail: 0x3d5a4c, roof: 0x5c6b62 } },
  villa: { id: 'villa', name: '独栋别墅', floors: 3, widthM: 20,
    depthM: 14, floorH: 3.6, bays: 5, kind: 'villa',
    desc: '带院子的独栋别墅，露台泳池在楼上，院里绿树成荫。',
    palette: { wall: 0xf6efe3, wallCss: '#f6efe3', trim: 0x8f5c33,
      glass: 0xa8d8ea, rail: 0x5a4632, roof: 0x6b4a38 } },
  shop: { id: 'shop', name: '临街商铺', floors: 3, widthM: 18,
    depthM: 12, floorH: 4.2, bays: 4, kind: 'shopfront',
    desc: '临街一层商铺，门头招牌亮着，橱窗里摆着卖的东西，楼上退台。',
    palette: { wall: 0xf3e8d2, wallCss: '#f3e8d2', trim: 0x1e6b47,
      glass: 0xbfe0ea, rail: 0x5a6b62, roof: 0x8a7a5c } },
  office: { id: 'office', name: '写字楼', floors: 24, widthM: 34,
    depthM: 20, floorH: 3.8, bays: 10, kind: 'curtain',
    desc: '整面玻璃幕墙的写字楼，大堂挑高迎客，楼顶招牌老远看得见。',
    palette: { wall: 0xcfe0e8, wallCss: '#cfe0e8', trim: 0xc9a24b,
      glass: 0x7fb8d8, rail: 0x46606e, roof: 0x54646e } },
  complex: { id: 'complex', name: '商业综合体', floors: 20, widthM: 44,
    depthM: 26, floorH: 4.4, bays: 10, kind: 'podium', podiumFloors: 4,
    desc: '下边裙楼吃喝玩乐，上边塔楼办公住人，中庭玻璃透亮。',
    palette: { wall: 0xe6dcc4, wallCss: '#e6dcc4', trim: 0x1e6b47,
      glass: 0x8fc8e0, rail: 0x46606e, roof: 0x5c6b62 } },
};
/* 现账资产是哪一类房子：照 home3d 的档位口径对，临街商铺
 * 单列；认不出的住宅先按自住房的住宅楼样子看。 */
var PROPERTY3D348_CATALOG_TYPE = {
  'house-apartment': 'apartment',
  'house-flat': 'flat',
  'house-villa': 'villa',
  'house-shop': 'shop',
  'prop348-commercial': 'complex',
  'prop348-office': 'office',
  'prop348-apartment': 'apartment',
  'prop348-shop': 'shop',
  'prop348-complex': 'complex',
};

/* ---------- 小工具 ---------- */
function _p348Num(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _p348Clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function _p348R2(v) { return Math.round(v * 100) / 100; }
function _p348Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _p348CleanText(v, cap) {
  if (typeof v !== 'string') return '';
  return v.replace(/[<>&"'`\\]/g, '').trim().slice(0, cap || 24);
}
function _p348Hash(s) {
  s = String(s == null ? '' : s);
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h | 0);
}
function _p348TypeOf(asset, opts) {
  var want = opts && typeof opts.type === 'string' ? opts.type : null;
  if (want && Object.prototype.hasOwnProperty.call(PROPERTY3D348_TYPES, want)) {
    return PROPERTY3D348_TYPES[want];
  }
  if (asset && asset.id === 'seed-home') return PROPERTY3D348_TYPES.seed;
  var byCat = asset && typeof asset.catalogId === 'string' &&
    Object.prototype.hasOwnProperty.call(PROPERTY3D348_CATALOG_TYPE, asset.catalogId)
    ? PROPERTY3D348_CATALOG_TYPE[asset.catalogId] : null;
  if (byCat) return PROPERTY3D348_TYPES[byCat];
  return PROPERTY3D348_TYPES.seed;
}
/* 按 id 找名下房产：先读房产原账，读不到明说没有，不编。 */
function _p348AssetOf(assetOrId) {
  if (assetOrId && typeof assetOrId === 'object' && !Array.isArray(assetOrId)) {
    return assetOrId;
  }
  if (assetOrId === undefined || assetOrId === null || assetOrId === '') return null;
  var list = null;
  try {
    if (typeof fdrState === 'function') {
      var st = fdrState(false);
      if (st && Array.isArray(st.assets)) list = st.assets;
    }
  } catch (e) { list = null; }
  if (!list) {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.state &&
          GAME.state.founderLife && Array.isArray(GAME.state.founderLife.assets)) {
        list = GAME.state.founderLife.assets;
      }
    } catch (e2) { list = null; }
  }
  if (!list) return null;
  for (var i = 0; i < list.length; i++) {
    if (list[i] && String(list[i].id) === String(assetOrId)) return list[i];
  }
  return null;
}
/* 这一层做什么用：调用方给了用途规划就照规划写（逐层定
 * 零售/餐饮/办公/住宅那本账将来接这里），没给就按这类楼
 * 的寻常样子写，并标明是寻常样子、不是账上定的。 */
function _p348FloorUse(type, level, floors, opts) {
  var given = null;
  var uses = opts && opts.floorUses;
  if (Array.isArray(uses)) given = uses[level - 1];
  else if (uses && typeof uses === 'object') given = uses[level];
  if (typeof given === 'string' && given.trim()) {
    return { use: _p348CleanText(given, 16), useKnown: true };
  }
  var top = level === floors;
  var use;
  if (type.id === 'villa') {
    use = level === 1 ? '起居 · 客厅餐厅'
      : top ? '露台 · 泳池花园' : '卧房 · 书房';
  } else if (type.id === 'shop') {
    use = level === 1 ? '临街商铺' : '铺面楼上';
  } else if (type.id === 'office') {
    use = level === 1 ? '大堂 · 前台'
      : level === 2 ? '会议 · 接待' : '办公';
  } else if (type.id === 'complex') {
    var pod = type.podiumFloors || 4;
    if (level <= pod) {
      use = ['零售 · 中庭', '餐饮', '零售 · 休闲', '餐饮 · 休闲'][level - 1] ||
        '商业裙楼';
    } else {
      use = (opts && opts.towerUse === '住宅') ? '住宅' : '办公';
    }
  } else if (type.id === 'flat') {
    use = level === 1 ? '大堂 · 会所' : '住宅 · 大平层';
  } else {
    use = level === 1 ? '大堂 · 信报箱' : '住宅';
  }
  return { use: use, useKnown: false };
}

/* ---------- 整栋样子派生：只读不写，传进来的一个字都不改 ---------- */
function property348Of(assetOrId, opts) {
  var o = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  var asset = _p348AssetOf(assetOrId);
  var type = _p348TypeOf(asset, o);
  var missing = [];
  var name = _p348CleanText(asset && asset.name, 28) ||
    _p348CleanText(o.name, 28) || type.name;
  var city = _p348CleanText(asset && asset.city, 12) ||
    _p348CleanText(o.city, 12) || null;
  if (!city) missing.push('所在城市还没定');
  var status = asset && typeof asset.status === 'string' ? asset.status : null;
  /* 层数：账上/调用方给了就照给的，坏数钳回寻常范围 */
  var floorsRaw = _p348Num(o.floors);
  if (floorsRaw === null && asset) floorsRaw = _p348Num(asset.floors);
  var floors = floorsRaw === null ? type.floors
    : Math.round(_p348Clamp(floorsRaw, 1, PROPERTY3D348_PARAMS.floorMax));
  var podiumFloors = type.kind === 'podium'
    ? Math.min(type.podiumFloors || 4, Math.max(1, floors - 1)) : 0;
  /* 自家在哪一层：账上给了照账上，没给明说暂缺、先按中间
   * 一层亮着看（同一套房每次亮同一层，不乱跳）。别墅与
   * 商铺整栋都是自家的，不分层。 */
  var wholeBuilding = type.id === 'villa' || type.id === 'shop';
  var ownRaw = _p348Num(o.floor);
  if (ownRaw === null && asset) ownRaw = _p348Num(asset.floor);
  var ownFloor = null, ownFloorKnown = false;
  if (wholeBuilding) {
    ownFloor = null; ownFloorKnown = true;
  } else if (ownRaw !== null && ownRaw >= 1 && ownRaw <= floors) {
    ownFloor = Math.round(ownRaw); ownFloorKnown = true;
  } else {
    var seedKey = asset && asset.id ? String(asset.id) : name;
    var lo = podiumFloors + 2, hi = Math.max(lo, floors - 1);
    ownFloor = lo + (_p348Hash(seedKey) % Math.max(1, hi - lo + 1));
    missing.push('自家在哪一层还没记清，先按中间一层亮着看');
  }
  var widthM = type.widthM, depthM = type.depthM, floorH = type.floorH;
  var totalH = _p348R2(floors * floorH);
  var floorList = [];
  for (var lv = 1; lv <= floors; lv++) {
    var inPodium = podiumFloors > 0 && lv <= podiumFloors;
    var useInfo = _p348FloorUse(type, lv, floors, o);
    var isOwn = wholeBuilding ? true : lv === ownFloor;
    floorList.push({
      level: lv,
      label: lv + '层',
      use: useInfo.use,
      useKnown: useInfo.useKnown,
      useLabel: lv + '层 · ' + useInfo.use,
      y: _p348R2((lv - 0.5) * floorH),
      baseY: _p348R2((lv - 1) * floorH),
      height: floorH,
      widthM: inPodium ? widthM : (podiumFloors ? _p348R2(widthM * 0.62) : widthM),
      depthM: inPodium ? depthM : (podiumFloors ? _p348R2(depthM * 0.7) : depthM),
      inPodium: inPodium,
      isOwn: isOwn,
      ownLabel: wholeBuilding ? '整栋都是自家的'
        : isOwn ? (ownFloorKnown ? '自家这一层' : '先按这一层看') : '',
      windows: type.bays * 2,
      balconies: (type.kind === 'balcony' && lv > 1) ? type.bays
        : type.kind === 'terrace' && lv > 1 ? 2 : 0,
      desc: lv + '层是' + useInfo.use +
        (isOwn && !wholeBuilding ? '，自家就在这一层。' : '。'),
    });
  }
  /* 楼外街边的人：调用方给了人数就照给的封顶采样，没给按
   * 这类楼寻常的人气摆几个；位置在人行道与广场上，不进楼。 */
  var peopleRaw = _p348Num(o.people);
  var peopleWanted = peopleRaw === null
    ? (type.kind === 'podium' ? 16 : type.kind === 'shop' ? 10
      : type.kind === 'villa' ? 3 : 8)
    : Math.round(_p348Clamp(peopleRaw, 0, PROPERTY3D348_PARAMS.peopleMax));
  var people = [];
  var frontZ = depthM / 2;
  for (var pi = 0; pi < peopleWanted; pi++) {
    var lane = pi % 3;
    people.push({
      x: _p348R2(-widthM / 2 + 2 + (pi * 3.7) % Math.max(4, widthM - 4)),
      z: _p348R2(frontZ + 2.2 + lane * 1.5),
      variant: (pi * 5 + 3) % 24,
      hold: pi % 4 === 1 ? 'bag' : pi % 4 === 3 ? 'phone' : null,
    });
  }
  /* 能不能进屋布置：照既有规矩，原因说清；楼外看看不受
   * 挂牌/租赁影响，卖掉了的就不再是自家的楼。 */
  var canView = !(status === '已售');
  var canEnter = true, enterWhy = '';
  if (!asset && !o.type) { canEnter = false; enterWhy = '名下没有这套房子。'; }
  else if (type.id === 'shop') {
    canEnter = false;
    enterWhy = '临街商铺是做生意收租的，不住人，不能按住宅这样装修。';
  } else if (status === '已售') {
    canEnter = false; enterWhy = '「' + name + '」已经卖出去了，不能再进屋装修。';
  } else if (status === '出售中') {
    canEnter = false;
    enterWhy = '「' + name + '」正在挂牌出售，先撤牌、不卖了再进屋装修。';
  } else if (status === '租赁中') {
    canEnter = false;
    enterWhy = '「' + name + '」是租着用的，房东的房子不能自己掏钱装修；买下自己的再布置。';
  } else if (status !== null && status !== '持有') {
    canEnter = false; enterWhy = '「' + name + '」现在的状态不能进屋装修。';
  }
  var signText = _p348CleanText(o.signText, 18) ||
    (type.kind === 'shopfront' || type.kind === 'podium' ? name : '');
  var desc = '「' + name + '」是' + type.name + '，共' + floors + '层，' +
    type.desc +
    (wholeBuilding ? '整栋都是自家的。'
      : '自家在' + ownFloor + '层' +
        (ownFloorKnown ? '。' : '（账上没记确切楼层，先按这一层看）。')) +
    (city ? '房子在' + city + '。' : '');
  return {
    assetId: asset && asset.id !== undefined ? asset.id : null,
    name: name, city: city, status: status,
    type: type.id, typeName: type.name, kind: type.kind,
    floors: floors, podiumFloors: podiumFloors,
    widthM: widthM, depthM: depthM, floorH: floorH, totalH: totalH,
    bays: type.bays, frontZ: _p348R2(frontZ),
    palette: {
      wall: type.palette.wall, wallCss: type.palette.wallCss,
      trim: type.palette.trim, glass: type.palette.glass,
      rail: type.palette.rail, roof: type.palette.roof,
    },
    features: {
      curtainWall: type.kind === 'curtain' || type.kind === 'terrace',
      balconies: type.kind === 'balcony',
      terraces: type.kind === 'terrace' || type.id === 'villa',
      shopfront: type.kind === 'shopfront' || type.kind === 'podium',
      podium: podiumFloors > 0,
      canopy: type.kind === 'curtain' || type.kind === 'podium' ||
        type.kind === 'terrace',
      garden: type.id === 'villa',
      pool: type.id === 'villa',
    },
    signText: signText,
    ownFloor: ownFloor, ownFloorKnown: ownFloorKnown,
    wholeBuilding: wholeBuilding,
    floorList: floorList,
    people: people, peopleCap: PROPERTY3D348_PARAMS.peopleMax,
    canView: canView, canEnter: canEnter, enterWhy: enterWhy,
    missing: missing,
    desc: desc,
  };
}

/* ---------- 楼层切换数据面：逐层高亮与用途标签 ---------- */
function property348FloorOf(spec, level) {
  if (!spec || !Array.isArray(spec.floorList)) return null;
  var lv = _p348Num(level);
  if (lv === null) return null;
  lv = Math.round(lv);
  for (var i = 0; i < spec.floorList.length; i++) {
    if (spec.floorList[i].level === lv) return spec.floorList[i];
  }
  return null;
}
/* 选哪一层哪一层亮：选中层描边发亮、标签摆在楼边，其余
 * 层压暗一点；没选层时自家那层淡淡亮着。纯派生不改 spec。 */
function property348Highlight(spec, selectedLevel) {
  var sel = property348FloorOf(spec, selectedLevel);
  var floors = (spec && Array.isArray(spec.floorList) ? spec.floorList : [])
    .map(function (f) {
      var isSel = !!sel && f.level === sel.level;
      return {
        level: f.level, label: f.label, use: f.use, useLabel: f.useLabel,
        y: f.y, isOwn: f.isOwn, ownLabel: f.ownLabel,
        selected: isSel,
        highlight: isSel ? 'strong' : (!sel && f.isOwn ? 'soft' : 'none'),
        dim: !!sel && !isSel,
        opacity: isSel ? 1 : sel ? 0.55 : 1,
        tag: isSel ? f.useLabel + (f.ownLabel ? ' · ' + f.ownLabel : '')
          : f.useLabel,
        tagPos: { x: _p348R2(f.widthM / 2 + 1.6), y: f.y, z: _p348R2(f.depthM / 2) },
      };
    });
  return {
    selected: sel ? sel.level : null,
    selectedFloor: sel,
    floors: floors,
    desc: sel
      ? '正看着' + sel.useLabel +
        (sel.ownLabel ? '，' + sel.ownLabel + '。' : '。') +
        '点别的层换着看，点屋里回到家里。'
      : '整栋楼一层层看，点哪一层哪一层亮起来，旁边写着这一层做什么用。',
  };
}

/* ---------- 室内外切换数据面：默认屋里，与从前一模一样 ---------- */
function property348ViewOf(state) {
  var s = (state && typeof state === 'object') ? state : {};
  var view = s.view === 'exterior' ? 'exterior' : 'interior';
  var floor = _p348Num(s.floor);
  return {
    view: view,
    floor: floor === null ? null : Math.max(1, Math.round(floor)),
    close: false,
  };
}
/* 点按怎么走：楼外/屋里/来回切/选层（选层自动站到楼外
 * 看那一层亮起来）/上下层/Esc 逐级往回（楼外先回屋里，
 * 屋里再按才关）。坏动作原地不动。 */
function property348ViewNext(current, action, spec) {
  var cur = property348ViewOf(current);
  var maxFloor = spec && _p348Num(spec.floors) !== null
    ? Math.max(1, Math.round(spec.floors)) : null;
  var clampFloor = function (lv) {
    lv = Math.max(1, Math.round(lv));
    return maxFloor ? Math.min(maxFloor, lv) : lv;
  };
  if (action === 'exterior') {
    return { view: 'exterior', floor: cur.floor, close: false };
  }
  if (action === 'interior') {
    return { view: 'interior', floor: cur.floor, close: false };
  }
  if (action === 'toggle') {
    return { view: cur.view === 'exterior' ? 'interior' : 'exterior',
      floor: cur.floor, close: false };
  }
  if (action === 'escape') {
    return cur.view === 'exterior'
      ? { view: 'interior', floor: cur.floor, close: false }
      : { view: 'interior', floor: cur.floor, close: true };
  }
  if (action === 'floorUp' || action === 'floorDown') {
    var base = cur.floor !== null ? cur.floor
      : (spec && _p348Num(spec.ownFloor) !== null ? spec.ownFloor : 1);
    return { view: 'exterior',
      floor: clampFloor(base + (action === 'floorUp' ? 1 : -1)),
      close: false };
  }
  if (typeof action === 'string' && action.indexOf('floor:') === 0) {
    var lv = _p348Num(Number(action.slice(6)));
    if (lv === null) return cur;
    return { view: 'exterior', floor: clampFloor(lv), close: false };
  }
  if (typeof action === 'number' && isFinite(action)) {
    return { view: 'exterior', floor: clampFloor(action), close: false };
  }
  return cur;
}
/* 两个视角的镜头预设位：屋里就是原来的样子（集成组沿用
 * 室内界面自己的镜头，本文件只报 view）；楼外退到街对面
 * 抬头看整栋，楼越高退得越远，选了层镜头对着那一层。 */
function property348CamOf(state, spec) {
  var st = property348ViewOf(state);
  var s = spec || {};
  var totalH = _p348Num(s.totalH) !== null ? s.totalH : 36;
  var widthM = _p348Num(s.widthM) !== null ? s.widthM : 28;
  if (st.view !== 'exterior') {
    return { view: 'interior', theta: 0.62, phi: 0.92, radius: 24,
      tx: 0, ty: 0, tz: 0.4 };
  }
  var sel = property348FloorOf(s, st.floor);
  var ty = sel ? sel.y : _p348R2(totalH * 0.42);
  return {
    view: 'exterior', theta: 0.34, phi: 1.14,
    radius: _p348R2(_p348Clamp(Math.max(widthM * 1.15, totalH * 0.95), 26, 96)),
    tx: 0, ty: _p348R2(ty), tz: 0,
  };
}

/* ---------- 与既有室内装修衔接的入口 ---------- */
/* 点进屋装修：能进就打开原来那套室内界面（规矩一分不变，
 * 钱仍只从个人账户出）；不能进把原因说清、零副作用。室内
 * 界面还没拼进来时把该调哪一处交回给集成组，不假装打开。 */
function property348EnterInterior(assetId, hooks) {
  var h = (hooks && typeof hooks === 'object') ? hooks : {};
  var canFn = typeof h.can === 'function' ? h.can
    : (typeof homeDecorCanDecorate === 'function' ? homeDecorCanDecorate : null);
  if (canFn) {
    var can = null;
    try { can = canFn(assetId); } catch (e) { can = null; }
    if (!can || !can.ok) {
      return { ok: false, opened: false,
        msg: (can && can.reason) || '这套房子眼下不能进屋装修。' };
    }
  } else {
    var spec = property348Of(assetId);
    if (!spec.canEnter) {
      return { ok: false, opened: false, msg: spec.enterWhy };
    }
  }
  var openFn = typeof h.open === 'function' ? h.open
    : (typeof openHomeDecor3D === 'function' ? openHomeDecor3D : null);
  if (!openFn) {
    return { ok: true, opened: false, action: 'openHomeDecor3D',
      assetId: assetId, msg: '进屋装修，家具照常在屋里摆。' };
  }
  var opened = false;
  try { opened = openFn(assetId) !== false; } catch (e2) { opened = false; }
  return { ok: opened, opened: opened, assetId: assetId,
    msg: opened ? '进屋了，家具照常摆，钱从个人账户出。'
      : '屋里眼下打不开，先回资产列表看看。' };
}

/* ---------- 卡片与按钮（文案只写房子本身的事，按钮够大） ---------- */
function property348ButtonHTML(spec, state) {
  var st = property348ViewOf(state);
  var style = 'min-height:44px;padding:10px 16px;border-radius:10px;cursor:pointer;';
  var out = '';
  if (spec && spec.canView === false) {
    out += '<button type="button" disabled style="' + style + 'opacity:.55">' +
      '这套房子已经卖出去了</button>';
  } else if (st.view === 'exterior') {
    out += '<button type="button" data-property348-view="interior" style="' +
      style + '">回到屋里</button>';
  } else {
    out += '<button type="button" data-property348-view="exterior" style="' +
      style + '">楼外看看</button>';
  }
  if (spec && spec.canEnter) {
    out += '<button type="button" data-property348-enter="' +
      _p348Esc(String(spec.assetId == null ? '' : spec.assetId)) +
      '" style="' + style + '">进屋装修</button>';
  } else if (spec && spec.enterWhy) {
    out += '<button type="button" disabled style="' + style + 'opacity:.55">' +
      _p348Esc(spec.enterWhy) + '</button>';
  }
  return out;
}
function property3d348CardHTML(spec, state) {
  var st = property348ViewOf(state);
  var s = spec || property348Of(null, {});
  var hl = property348Highlight(s, st.view === 'exterior' ? st.floor : null);
  var html = '<div class="property348-card" id="property3d348Card">';
  html += '<div style="font-weight:600">' + _p348Esc(s.name) +
    ' · ' + _p348Esc(s.typeName) + ' · 共' + s.floors + '层</div>';
  html += '<div style="opacity:.75;font-size:12px">' + _p348Esc(s.desc) + '</div>';
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">' +
    property348ButtonHTML(s, st) + '</div>';
  if (st.view === 'exterior') {
    html += '<div style="opacity:.75;font-size:12px">' +
      _p348Esc(hl.desc) + '</div>';
    html += '<div style="display:flex;flex-direction:column;gap:4px;margin-top:6px">';
    /* 楼层从上往下摆，像站在街边抬头数楼 */
    for (var i = hl.floors.length - 1; i >= 0; i--) {
      var f = hl.floors[i];
      html += '<button type="button" data-property348-floor="' + f.level +
        '" aria-pressed="' + (f.selected ? 'true' : 'false') +
        '" style="min-height:44px;padding:8px 12px;border-radius:10px;' +
        'cursor:pointer;text-align:left;' +
        (f.selected ? 'outline:2px solid #c9a24b;font-weight:700;text-decoration:underline;' : '') +
        '">' +
        _p348Esc(f.tag) + (f.selected ? ' · 正看着这一层' : '') + '</button>';
    }
    html += '</div>';
  } else {
    html += '<div style="opacity:.75;font-size:12px">' +
      '现在在屋里，家具照常摆。点「楼外看看」站到街边看整栋楼，' +
      '一层层点着看这一层做什么用。</div>';
  }
  html += '</div>';
  return html;
}
/* 挂卡：点楼外/屋里/选层只换当次视角并通知集成组挪镜头
 * 摆楼；点进屋装修走既有入口。状态只记当次，不进存档。 */
function property3d348Mount(el, assetOrId, hooks) {
  if (!el || typeof document === 'undefined') return false;
  var h = (hooks && typeof hooks === 'object') ? hooks : {};
  var spec = property348Of(assetOrId, h.opts);
  var state = property348ViewOf(h.state);
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  var redraw = function () {
    var ae = document.activeElement;
    var key = ae && card.contains && card.contains(ae) && ae.getAttribute
      ? (ae.getAttribute('data-property348-floor') ||
         ae.getAttribute('data-property348-view')) : null;
    card.innerHTML = '<h4>这栋楼</h4><div>' +
      property3d348CardHTML(spec, state) + '</div>';
    if (key) {
      var next = card.querySelector('[data-property348-floor="' + key + '"]') ||
        card.querySelector('[data-property348-view="' + key + '"]');
      if (next && next.focus) next.focus();
    }
  };
  redraw();
  el.appendChild(card);
  card.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest
      ? ev.target.closest('[data-property348-view],[data-property348-floor],[data-property348-enter]')
      : null;
    if (!t) return;
    if (t.getAttribute('data-property348-enter') !== null &&
        t.getAttribute('data-property348-enter') !== undefined &&
        t.hasAttribute && t.hasAttribute('data-property348-enter')) {
      var r = property348EnterInterior(spec.assetId, h);
      if (!r.ok && typeof toast === 'function') toast(r.msg);
      if (typeof h.onEnter === 'function') h.onEnter(r, spec);
      return;
    }
    var action = null;
    if (t.hasAttribute && t.hasAttribute('data-property348-floor')) {
      action = 'floor:' + t.getAttribute('data-property348-floor');
    } else {
      action = t.getAttribute('data-property348-view');
    }
    if (!action) return;
    state = property348ViewNext(state, action, spec);
    redraw();
    if (typeof h.onView === 'function') h.onView(state, spec);
  });
  return true;
}

/* ---------- 外观实景：共用几何、成批摆窗格阳台幕墙 ---------- */
function _p348TextPlane(THREE, text, w, h, bg, ink) {
  var mat = null;
  try {
    if (typeof document !== 'undefined' && document.createElement) {
      var c = document.createElement('canvas');
      c.width = 1024; c.height = Math.max(96, Math.round(1024 * h / w));
      var ctx = c.getContext && c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var px = c.height * 0.52;
        ctx.font = '700 ' + Math.round(px) +
          'px "PingFang SC","Microsoft YaHei",sans-serif';
        var tw = ctx.measureText(text).width;
        if (tw > c.width * 0.92) {
          px = px * c.width * 0.92 / tw;
          ctx.font = '700 ' + Math.round(px) +
            'px "PingFang SC","Microsoft YaHei",sans-serif';
        }
        ctx.fillText(text, c.width / 2, c.height / 2);
        var tex = new THREE.CanvasTexture(c);
        if (THREE.SRGBColorSpace && 'colorSpace' in tex) {
          tex.colorSpace = THREE.SRGBColorSpace;
        }
        mat = new THREE.MeshStandardMaterial({
          map: tex, emissiveMap: tex, emissive: 0xffffff,
          emissiveIntensity: 0.35, roughness: 0.55,
        });
      }
    }
  } catch (e) { mat = null; }
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(bg), roughness: 0.6,
      emissive: new THREE.Color(bg), emissiveIntensity: 0.18,
    });
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}
/* 把整栋样子摆成实景：逐层楼体叠起来，选中层描金边、其
 * 余层压暗；窗格/阳台/幕墙竖框/行道树/街边的人都成批摆。
 * 只呈现，不读不写经营账；state 没给就整栋平看、自家层
 * 淡淡亮着。返回的组带 userData 计数，方便集成组核对
 * 摆了多少东西。 */
function property348Build(THREE, spec, state) {
  var s = spec || property348Of(null, {});
  var st = property348ViewOf(state);
  var hl = property348Highlight(s, st.view === 'exterior' ? st.floor : null);
  var pal = s.palette;
  var root = new THREE.Group();
  root.name = 'property348_building';
  /* 共用几何：一副单位盒子缩放成所有楼体楼板，一副圆柱
   * 当树干与人，一副圆球当树冠与人头，不逐件建几何。 */
  var boxGeo = new THREE.BoxGeometry(1, 1, 1);
  var cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  var ballGeo = new THREE.SphereGeometry(0.5, 12, 10);
  var matCache = {};
  var mat = function (key, color, rough, extra) {
    if (!matCache[key]) {
      var p = { color: color, roughness: rough == null ? 0.75 : rough };
      if (extra) for (var k in extra) p[k] = extra[k];
      matCache[key] = new THREE.MeshStandardMaterial(p);
    }
    return matCache[key];
  };
  var wallMat = mat('wall', pal.wall, 0.8);
  /* 非选中层压暗用深一号的实色，不做透明，免得整栋透成鬼影 */
  var dimColor = new THREE.Color(pal.wall);
  if (dimColor.multiplyScalar) dimColor.multiplyScalar(0.68);
  var dimMat = mat('wallDim', dimColor, 0.85);
  var trimMat = mat('trim', pal.trim, 0.5, { metalness: 0.25 });
  var roofMat = mat('roof', pal.roof, 0.9);
  var glassMat = mat('glass', pal.glass, 0.12,
    { metalness: 0.35, transparent: true, opacity: 0.82,
      emissive: pal.glass, emissiveIntensity: 0.08 });
  var litMat = mat('lit', 0xffd98a, 0.4,
    { emissive: 0xffc46b, emissiveIntensity: 0.85 });
  var railMat = mat('rail', pal.rail, 0.6, { metalness: 0.3 });
  var goldMat = mat('gold', 0xc9a24b, 0.35,
    { metalness: 0.5, emissive: 0xc9a24b, emissiveIntensity: 0.45 });
  var greenMat = mat('green', 0x3e7d4e, 0.9);
  var trunkMat = mat('trunk', 0x6b4a38, 0.9);
  var groundMat = mat('ground', 0xb9c4bb, 0.95);
  var roadMat = mat('road', 0x4a5560, 0.95);
  var poolMat = mat('pool', 0x3fa8c9, 0.15,
    { transparent: true, opacity: 0.9, emissive: 0x2a7fa8,
      emissiveIntensity: 0.2 });
  var meshCount = 0;
  var box = function (parent, m, w, h, d, x, y, z, name) {
    var mesh = new THREE.Mesh(boxGeo, m);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    if (name) mesh.name = name;
    parent.add(mesh);
    meshCount += 1;
    return mesh;
  };
  /* 地面：广场、人行道、马路，楼站在街边 */
  var ground = new THREE.Group();
  ground.name = 'property348_ground';
  root.add(ground);
  var gw = Math.max(s.widthM + 22, 46);
  box(ground, groundMat, gw, 0.2, s.depthM + 20, 0, -0.1, 2, 'property348_plaza');
  box(ground, roadMat, gw, 0.22, 7, 0, -0.08, s.frontZ + 9.5, 'property348_road');
  box(ground, mat('walk', 0xd8d2c2, 0.95), gw, 0.24, 3.4, 0, -0.06,
    s.frontZ + 4.2, 'property348_sidewalk');
  if (s.features.garden) {
    box(ground, greenMat, s.widthM + 8, 0.26, 6, 0, -0.04,
      s.frontZ + 3, 'property348_garden');
  }
  /* 逐层楼体：裙楼宽、塔楼收窄退台，选中层描金边 */
  var tower = new THREE.Group();
  tower.name = 'property348_tower';
  root.add(tower);
  var hlByLevel = {};
  hl.floors.forEach(function (f) { hlByLevel[f.level] = f; });
  s.floorList.forEach(function (f) {
    var h = hlByLevel[f.level];
    var m = h && h.dim ? dimMat : wallMat;
    var inset = s.type === 'villa' && f.level > 1 ? (f.level - 1) * 1.6 : 0;
    box(tower, m, f.widthM - inset, f.height - 0.12, f.depthM - inset * 0.6,
      0, f.y, f.inPodium ? 0 : -0.6,
      'property348_floor_' + f.level);
    /* 层间在临街面压一条收边线，楼层一层层数得清，
     * 只压正面一条，不做整片楼板檐 */
    box(tower, trimMat, f.widthM - inset + 0.1, 0.14, 0.16,
      0, f.baseY + 0.07,
      (f.inPodium ? 0 : -0.6) + (f.depthM - inset * 0.6) / 2 + 0.04);
    if (h && h.highlight !== 'none') {
      var em = h.highlight === 'strong' ? goldMat : trimMat;
      var hw = (f.widthM - inset) / 2 + 0.22;
      var hd = (f.depthM - inset * 0.6) / 2 + 0.22;
      var cz = f.inPodium ? 0 : -0.6;
      box(tower, em, hw * 2, 0.16, 0.16, 0, f.baseY + f.height - 0.1,
        cz + hd, 'property348_highlight_' + f.level);
      box(tower, em, hw * 2, 0.16, 0.16, 0, f.baseY + 0.1, cz + hd);
      box(tower, em, 0.16, 0.16, hd * 2, -hw, f.baseY + f.height - 0.1, cz);
      box(tower, em, 0.16, 0.16, hd * 2, hw, f.baseY + f.height - 0.1, cz);
      /* 选中层标签牌摆在楼边，写清这一层做什么用 */
      if (h.highlight === 'strong') {
        var tag = _p348TextPlane(THREE, h.tag, 7.2, 1.15, '#174f36', '#f6efe3');
        tag.position.set(hw + 3.9, f.y, cz + hd);
        tag.name = 'property348_floor_tag';
        tower.add(tag);
        meshCount += 1;
      }
    }
  });
  /* 屋顶：女儿墙、设备箱；别墅露台泳池、写字楼楼顶招牌 */
  var topF = s.floorList[s.floorList.length - 1];
  var roofY = s.totalH;
  box(tower, roofMat, topF.widthM + 0.3, 0.35, topF.depthM + 0.3,
    0, roofY + 0.17, s.podiumFloors ? -0.6 : 0, 'property348_roof');
  box(tower, railMat, Math.min(6, topF.widthM * 0.3), 1.1, 3,
    -topF.widthM / 4, roofY + 0.9, -1, 'property348_roof_box');
  if (s.features.pool) {
    box(tower, poolMat, 8, 0.3, 4.4, topF.widthM / 5, roofY + 0.5, 1.6,
      'property348_pool');
  }
  if (s.signText && (s.type === 'office' || s.type === 'complex')) {
    var roofSign = _p348TextPlane(THREE, s.signText,
      Math.min(16, s.widthM * 0.5), 1.9, '#174f36', '#f6efe3');
    roofSign.position.set(0, roofY + 1.6, topF.depthM / 2 - 0.4);
    roofSign.name = 'property348_roof_sign';
    tower.add(roofSign);
    meshCount += 1;
  }
  /* 成批摆：窗格（亮窗分开一批）、阳台、幕墙竖框 */
  var dummy = new THREE.Object3D();
  var winSpots = [], litSpots = [], balcSpots = [], mullSpots = [];
  var seedBase = _p348Hash(s.name + s.type);
  s.floorList.forEach(function (f) {
    var cz = f.inPodium ? 0 : -0.6;
    var frontZ = cz + f.depthM / 2 + 0.06;
    var backZ = cz - f.depthM / 2 - 0.06;
    var bays = s.features.curtainWall && !f.inPodium ? s.bays
      : Math.max(3, Math.round(s.bays * f.widthM / s.widthM));
    for (var b = 0; b < bays; b++) {
      var x = -f.widthM / 2 + (b + 0.5) * f.widthM / bays;
      var winW = s.features.curtainWall ? f.widthM / bays - 0.35
        : Math.min(1.7, f.widthM / bays * 0.55);
      var winH = s.features.curtainWall ? f.height - 0.7
        : f.height * 0.52;
      var spot = { x: x, y: f.y + 0.15, z: frontZ, w: winW, h: winH };
      if ((seedBase + f.level * 31 + b * 17) % 6 === 0) litSpots.push(spot);
      else winSpots.push(spot);
      winSpots.push({ x: x, y: f.y + 0.15, z: backZ, w: winW, h: winH });
      if (s.features.balconies && f.level > 1) {
        balcSpots.push({ x: x, y: f.baseY + 0.55, z: frontZ + 0.75,
          w: Math.min(2.6, f.widthM / bays * 0.8) });
      }
      if (s.features.curtainWall) {
        mullSpots.push({ x: x - f.widthM / bays / 2, y: f.y, z: frontZ + 0.05,
          h: f.height });
      }
    }
    if (s.features.terraces && f.level > 1 && s.type === 'flat') {
      balcSpots.push({ x: -f.widthM / 4, y: f.baseY + 0.5, z: frontZ + 0.9,
        w: f.widthM * 0.42 });
      balcSpots.push({ x: f.widthM / 4, y: f.baseY + 0.5, z: frontZ + 0.9,
        w: f.widthM * 0.42 });
    }
  });
  var instanced = 0;
  var batch = function (spots, material, name, place) {
    if (!spots.length) return null;
    var capped = spots.slice(0, PROPERTY3D348_PARAMS.windowCap);
    var im = new THREE.InstancedMesh(boxGeo, material, capped.length);
    capped.forEach(function (sp, i) {
      place(sp);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.name = name;
    root.add(im);
    instanced += 1;
    meshCount += 1;
    return im;
  };
  batch(winSpots, glassMat, 'property348_windows', function (sp) {
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.scale.set(sp.w, sp.h, 0.1);
    dummy.rotation.set(0, 0, 0);
  });
  batch(litSpots, litMat, 'property348_windows_lit', function (sp) {
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.scale.set(sp.w, sp.h, 0.1);
    dummy.rotation.set(0, 0, 0);
  });
  batch(balcSpots, railMat, 'property348_balconies', function (sp) {
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.scale.set(sp.w, 0.14, 1.5);
    dummy.rotation.set(0, 0, 0);
  });
  /* 阳台栏杆再成批一排，站在楼下看得出是一户户阳台 */
  batch(balcSpots, glassMat, 'property348_balcony_rails', function (sp) {
    dummy.position.set(sp.x, sp.y + 0.55, sp.z + 0.72);
    dummy.scale.set(sp.w, 1.0, 0.07);
    dummy.rotation.set(0, 0, 0);
  });
  batch(mullSpots, trimMat, 'property348_mullions', function (sp) {
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.scale.set(0.14, sp.h, 0.14);
    dummy.rotation.set(0, 0, 0);
  });
  /* 门头与大堂：商铺/裙楼招牌带加橱窗，写字楼/大平层雨棚 */
  var entry = new THREE.Group();
  entry.name = 'property348_entry';
  root.add(entry);
  var gf = s.floorList[0];
  var gFront = gf.depthM / 2;
  if (s.features.shopfront) {
    var bandW = Math.min(s.widthM * 0.92, 34);
    var band = _p348TextPlane(THREE, s.signText || s.name,
      bandW, 1.7, '#174f36', '#f6efe3');
    band.position.set(0, gf.height + 0.55, gFront + 0.35);
    band.name = 'property348_shop_sign';
    entry.add(band);
    meshCount += 1;
    for (var sb = 0; sb < s.bays; sb++) {
      var sx = -s.widthM / 2 + (sb + 0.5) * s.widthM / s.bays;
      if (Math.abs(sx) < 2.4) continue; /* 正门留出来 */
      box(entry, glassMat, s.widthM / s.bays - 0.7, gf.height - 1.1, 0.14,
        sx, (gf.height - 1.1) / 2 + 0.25, gFront + 0.12,
        'property348_shop_window');
      box(entry, trimMat, s.widthM / s.bays - 0.5, 0.12, 1.5,
        sx, gf.height - 0.55, gFront + 0.85, 'property348_awning');
    }
  }
  /* 正门玻璃与雨棚，各类楼都有个像样的入口 */
  box(entry, glassMat, 4.4, Math.min(3.6, gf.height - 0.5), 0.16,
    0, Math.min(3.6, gf.height - 0.5) / 2, gFront + 0.14,
    'property348_door');
  if (s.features.canopy || s.features.shopfront) {
    box(entry, trimMat, 7.5, 0.22, 2.6, 0, Math.min(4.1, gf.height - 0.15),
      gFront + 1.35, 'property348_canopy');
  }
  box(entry, mat('step', 0xcfc6ae, 0.95), 6.4, 0.24, 1.8,
    0, 0.12, gFront + 1.1, 'property348_steps');
  /* 行道树成批摆：树干一批、树冠一批 */
  var treeSpots = [];
  var treeN = s.type === 'villa' ? 7 : 6;
  for (var ti = 0; ti < treeN; ti++) {
    treeSpots.push({
      x: -s.widthM / 2 - 3 + ti * (s.widthM + 6) / Math.max(1, treeN - 1),
      z: s.frontZ + 3.1 + (ti % 2) * 0.8,
      s: 0.9 + (ti % 3) * 0.18,
    });
  }
  var trunkIM = new THREE.InstancedMesh(cylGeo, trunkMat, treeSpots.length);
  treeSpots.forEach(function (sp, i) {
    dummy.position.set(sp.x, 1.1 * sp.s, sp.z);
    dummy.scale.set(0.35, 2.2 * sp.s, 0.35);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    trunkIM.setMatrixAt(i, dummy.matrix);
  });
  trunkIM.instanceMatrix.needsUpdate = true;
  trunkIM.name = 'property348_trees_trunk';
  root.add(trunkIM);
  var crownIM = new THREE.InstancedMesh(ballGeo, greenMat, treeSpots.length);
  treeSpots.forEach(function (sp, i) {
    dummy.position.set(sp.x, 3.1 * sp.s, sp.z);
    dummy.scale.set(2.3 * sp.s, 2.6 * sp.s, 2.3 * sp.s);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    crownIM.setMatrixAt(i, dummy.matrix);
  });
  crownIM.instanceMatrix.needsUpdate = true;
  crownIM.name = 'property348_trees_crown';
  root.add(crownIM);
  instanced += 2;
  meshCount += 2;
  /* 街边的人成批摆：身子一批、头一批，封顶见参数 */
  var people = s.people.slice(0, PROPERTY3D348_PARAMS.peopleMax);
  if (people.length) {
    var bodyColors = [0x2a6b8a, 0xa8503a, 0x1e6b47, 0xc9a24b, 0x5a4a7d, 0xd8d2c2];
    var bodyIM = new THREE.InstancedMesh(cylGeo,
      mat('people', 0xffffff, 0.85), people.length);
    var headIM = new THREE.InstancedMesh(ballGeo,
      mat('skin', 0xe8c39a, 0.8), people.length);
    people.forEach(function (p, i) {
      dummy.position.set(p.x, 0.85, p.z);
      dummy.scale.set(0.52, 1.15, 0.52);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bodyIM.setMatrixAt(i, dummy.matrix);
      if (bodyIM.setColorAt && THREE.Color) {
        bodyIM.setColorAt(i, new THREE.Color(
          bodyColors[p.variant % bodyColors.length]));
      }
      dummy.position.set(p.x, 1.68, p.z);
      dummy.scale.set(0.42, 0.46, 0.42);
      dummy.updateMatrix();
      headIM.setMatrixAt(i, dummy.matrix);
    });
    bodyIM.instanceMatrix.needsUpdate = true;
    if (bodyIM.instanceColor) bodyIM.instanceColor.needsUpdate = true;
    headIM.instanceMatrix.needsUpdate = true;
    bodyIM.name = 'property348_people_body';
    headIM.name = 'property348_people_head';
    root.add(bodyIM);
    root.add(headIM);
    instanced += 2;
    meshCount += 2;
  }
  root.userData.property348 = {
    type: s.type, floors: s.floors, selectedFloor: hl.selected,
    windows: Math.min(winSpots.length + litSpots.length,
      PROPERTY3D348_PARAMS.windowCap * 2),
    litWindows: litSpots.length,
    balconies: balcSpots.length,
    mullions: mullSpots.length,
    people: people.length, peopleCap: PROPERTY3D348_PARAMS.peopleMax,
    meshes: meshCount, instancedMeshes: instanced,
    sharedGeometries: 3,
  };
  return root;
}
/* 收掉外观实景：共用几何材质只收一次，标签牌的贴图一并收。 */
function property348Dispose(group) {
  if (!group || typeof group.traverse !== 'function') return false;
  var geos = [], mats = [];
  group.traverse(function (node) {
    if (node.isInstancedMesh && node.dispose) {
      try { node.dispose(); } catch (e) {}
    }
    if (node.geometry && geos.indexOf(node.geometry) < 0) {
      geos.push(node.geometry);
    }
    var ms = Array.isArray(node.material) ? node.material
      : node.material ? [node.material] : [];
    ms.forEach(function (m) { if (mats.indexOf(m) < 0) mats.push(m); });
  });
  geos.forEach(function (g) { if (g.dispose) g.dispose(); });
  mats.forEach(function (m) {
    if (m.map && m.map.dispose) m.map.dispose();
    if (m.emissiveMap && m.emissiveMap !== m.map && m.emissiveMap.dispose) {
      m.emissiveMap.dispose();
    }
    if (m.dispose) m.dispose();
  });
  if (group.parent && group.parent.remove) group.parent.remove(group);
  return true;
}
