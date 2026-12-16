/* ================= 创始人房产 3D 装修（sandbox/founder/home3d.js 拼入，务必与源文件同步改） =================
 * 老板进自己的房子里摆家具：江边两房公寓、自住房、天河大平层、
 * 近郊独栋别墅各有各的平面与分区（玄关/客厅/餐厅/厨房/主卧/
 * 次卧/衣帽间/书房/健身区/露台，大房子才有泳池、火塘、台球
 * 与高尔夫模拟）。临街商铺不住人，明说不可装修。状态挂
 * GAME.state.homeDecor，按资产 id 分开存（items/paidCost/
 * appliedDay），随档走；没应用过的房子没有条目，家里照原样
 * 过日子，生活品质分一分不动。模板存 GAME.state.homeDecorTemplates。
 *
 * 钱的规矩（与创始人两本账一致）：装修只扣个人银行账户
 * （_fdrBankAddC），绝不扣公司现金。现有房子本就是装好的，
 * 第一次应用只收比原摆法多花的差额，照原摆法应用一分钱不收；
 * 之后只收「整套造价 − 已付造价」的差额，摆便宜了不退钱，
 * 已付造价不回落，同一套造价不重复收费。个人账户不够整笔
 * 拒绝、零副作用，并明说还差多少。已售/出售中/租赁中的房子
 * 不可装修，明说原因。卖掉的房子摆法按资产 id 存，不会串到
 * 别的房子上。
 *
 * 因果单一出口：homeDecorQualityBonus() 只读派生，未应用恒 0，
 * 以每套房原摆法为原点，奢华度与舒适度合算，封顶 -3..+8 分，
 * 只进 founder2 的 _fdr2Quality 生活品质分一处，不另开声望/
 * 满意度通道。界面文案只写家里发生的事，不写实现口径。
 * 画风：写实拟真、高饱和明快、柔和光影，程序化建模逐版靠，
 * 不贴实景图。 */
var HOMEDECOR_READY = false;
var HOMEDECOR_PARAMS = {
  templateCap: 12, peopleMax: 8,
  bonusMin: -3, bonusMax: 8, bonusK: 0.14,
  luxuryScale: 110, comfortScale: 140,
  paidCap: 5000000,
};
/* 家具库五分类：soft 软装家具 / tech 科技智能 / art 艺术收藏 /
 * outdoor 户外庭院 / party 生活派对。price 为整套造价（元，
 * 真实量级，收藏级可到几十万），luxury 奢华、comfort 舒适。 */
var HOMEDECOR_CATALOG = [
  { id: 'hdSofaL', cat: 'soft', name: 'L形沙发组', price: 68000, w: 3, d: 2, luxury: 6, comfort: 9, desc: '一家人窝着看电视、招待客人都在这里' },
  { id: 'hdSofa2', cat: 'soft', name: '双人沙发', price: 28000, w: 2, d: 1, luxury: 4, comfort: 7, desc: '靠窗放一张，午后晒太阳看书' },
  { id: 'hdDining', cat: 'soft', name: '六人餐桌', price: 42000, w: 3, d: 2, luxury: 5, comfort: 7, desc: '一家人吃饭、客人来了也坐得下' },
  { id: 'hdBedKing', cat: 'soft', name: '主卧大床', price: 56000, w: 3, d: 2, luxury: 6, comfort: 10, desc: '睡个好觉，第二天才有精神管公司' },
  { id: 'hdBedSingle', cat: 'soft', name: '次卧床', price: 18000, w: 1, d: 2, luxury: 2, comfort: 6, desc: '孩子或老人住，客人留宿也行' },
  { id: 'hdWardrobe', cat: 'soft', name: '衣帽间柜组', price: 48000, w: 3, d: 1, luxury: 5, comfort: 6, desc: '西装、礼服、包包各有各的位置' },
  { id: 'hdCinema', cat: 'tech', name: '家庭影院', price: 128000, w: 3, d: 1, luxury: 8, comfort: 8, desc: '大屏配环绕声，周末在家看大片' },
  { id: 'hdSmartLight', cat: 'tech', name: '全屋智能灯光', price: 36000, w: 2, d: 1, luxury: 5, comfort: 7, desc: '回家灯自己亮，夜里起身不摸黑' },
  { id: 'hdKitchenIsland', cat: 'tech', name: '智能厨房岛台', price: 88000, w: 3, d: 1, luxury: 7, comfort: 8, desc: '蒸烤、洗碗、净水一台配齐，下厨不将就' },
  { id: 'hdMassage', cat: 'tech', name: '按摩椅', price: 32000, w: 1, d: 1, luxury: 5, comfort: 9, desc: '忙一天回来，躺下松松筋骨' },
  { id: 'hdGolf', cat: 'tech', name: '高尔夫模拟器', price: 168000, w: 3, d: 2, luxury: 9, comfort: 6, desc: '不用出门，在家练挥杆陪客人打球' },
  { id: 'hdTreadmill', cat: 'tech', name: '智能跑步机', price: 26000, w: 2, d: 1, luxury: 3, comfort: 7, desc: '下雨天也在家跑，屏幕跟着路线走' },
  { id: 'hdStrength', cat: 'tech', name: '智能力量站', price: 22000, w: 2, d: 1, luxury: 3, comfort: 7, desc: '重量自己调，练完数据记在手机里' },
  { id: 'hdPiano', cat: 'art', name: '三角钢琴', price: 380000, w: 2, d: 2, luxury: 10, comfort: 7, desc: '客厅一角的镇宅之物，孩子练琴、客人也爱看' },
  { id: 'hdPainting', cat: 'art', name: '名家油画', price: 260000, w: 2, d: 1, luxury: 10, comfort: 5, desc: '挂在墙上，懂行的人一眼看得出分量' },
  { id: 'hdWine', cat: 'art', name: '恒温酒柜', price: 68000, w: 2, d: 1, luxury: 7, comfort: 5, desc: '窖藏名酒恒温恒湿存着，待客有面子' },
  { id: 'hdSculpture', cat: 'art', name: '雕塑摆件', price: 88000, w: 1, d: 1, luxury: 8, comfort: 4, desc: '玄关或客厅一放，进门就有气场' },
  { id: 'hdTea', cat: 'art', name: '茶席', price: 46000, w: 2, d: 1, luxury: 6, comfort: 7, desc: '整套茶具配原木茶台，谈事喝茶两不误' },
  { id: 'hdBookshelf', cat: 'art', name: '书墙', price: 38000, w: 2, d: 1, luxury: 5, comfort: 7, desc: '整面书墙，书房一下有了样子' },
  { id: 'hdPool', cat: 'outdoor', name: '露台泳池', price: 320000, w: 6, d: 3, luxury: 10, comfort: 9, desc: '顶层露台的泳池，夏天一家人都爱泡' },
  { id: 'hdFirepit', cat: 'outdoor', name: '火塘休息区', price: 42000, w: 2, d: 2, luxury: 6, comfort: 8, desc: '夜里围着火塘聊天，城市灯光在脚下' },
  { id: 'hdOutSofa', cat: 'outdoor', name: '户外沙发组', price: 36000, w: 3, d: 1, luxury: 5, comfort: 8, desc: '露台上吹风喝茶，看江景看夜景' },
  { id: 'hdPergola', cat: 'outdoor', name: '凉亭', price: 58000, w: 2, d: 2, luxury: 6, comfort: 6, desc: '院子里搭个凉亭，遮阳又好看' },
  { id: 'hdPlantWall', cat: 'outdoor', name: '绿植墙', price: 24000, w: 3, d: 1, luxury: 4, comfort: 7, desc: '整面绿墙，家里空气都清新些' },
  { id: 'hdBbq', cat: 'outdoor', name: '户外烧烤台', price: 28000, w: 2, d: 1, luxury: 5, comfort: 7, desc: '周末在露台烤串，朋友来了热闹' },
  { id: 'hdBilliards', cat: 'party', name: '台球桌', price: 98000, w: 3, d: 2, luxury: 8, comfort: 8, desc: '朋友来家里，先来两杆台球' },
  { id: 'hdBar', cat: 'party', name: '私人吧台', price: 72000, w: 3, d: 1, luxury: 7, comfort: 7, desc: '调酒、品酒都在这里，夜里小酌一杯' },
  { id: 'hdKtv', cat: 'party', name: '家庭K歌台', price: 48000, w: 2, d: 1, luxury: 6, comfort: 8, desc: '生日聚会唱起来，隔音做好不扰邻' },
  { id: 'hdGameTable', cat: 'party', name: '棋牌桌', price: 24000, w: 2, d: 2, luxury: 4, comfort: 7, desc: '过年过节一家人围一桌打牌下棋' },
  { id: 'hdPartyTable', cat: 'party', name: '派对长桌', price: 30000, w: 3, d: 1, luxury: 5, comfort: 7, desc: '自助餐摆一长桌，十几个人也招待得下' },
  { id: 'hdDj', cat: 'party', name: 'DJ台', price: 38000, w: 2, d: 1, luxury: 6, comfort: 6, desc: '派对音乐交给它，气氛一下就起来了' },
];
var HOMEDECOR_CATS = [
  { id: 'soft', name: '软装家具' },
  { id: 'tech', name: '科技智能' },
  { id: 'art', name: '艺术收藏' },
  { id: 'outdoor', name: '户外庭院' },
  { id: 'party', name: '生活派对' },
];
/* 一天里的四个样子（只管光线与人聚在哪儿，不进存档、不算钱） */
var HOMEDECOR_TIMES = [
  { id: 'morning', name: '清晨', desc: '晨光洒进客厅，厨房里飘着早餐香。',
    bg: 0xbfe0f2, fog: 0xcfe6f4, hemi: 1.05, sun: 2.1, sunColor: 0xffe8c4,
    sunPos: [-16, 14, 8], fill: 0.55, warm: 6, cityGlow: 0.12, lamp: 0.35,
    exposure: 1.12 },
  { id: 'afternoon', name: '午后', desc: '阳光正好，露台上吹吹风、看看江。',
    bg: 0x9fd2f2, fog: 0xbfe2f6, hemi: 1.12, sun: 2.45, sunColor: 0xfff3da,
    sunPos: [-10, 22, 12], fill: 0.65, warm: 4, cityGlow: 0.06, lamp: 0.2,
    exposure: 1.16 },
  { id: 'dusk', name: '黄昏', desc: '夕阳把客厅染成金色，城市灯火次第亮起。',
    bg: 0xf2b98a, fog: 0xeec39e, hemi: 0.82, sun: 1.55, sunColor: 0xffb36b,
    sunPos: [-20, 7, 6], fill: 0.4, warm: 14, cityGlow: 0.55, lamp: 0.8,
    exposure: 1.1 },
  { id: 'night', name: '夜晚', desc: '落地玻璃外是城市夜景，家里灯火温暖。',
    bg: 0x0d1d38, fog: 0x12263f, hemi: 0.42, sun: 0.35, sunColor: 0x9fc4ee,
    sunPos: [12, 18, -10], fill: 0.22, warm: 26, cityGlow: 1.15, lamp: 1.5,
    exposure: 1.05 },
];
var _homeById = Object.create(null);
HOMEDECOR_CATALOG.forEach(function (c) { _homeById[c.id] = c; });
var _homeUidSeq = 0;
function _homeClamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function _homeNum(v, dft) { return (typeof v === 'number' && isFinite(v)) ? v : dft; }
function _homeR2(v) { return Math.round(v * 100) / 100; }
function _homeMoney(n) {
  return '¥' + Math.round(_homeNum(n, 0)).toLocaleString('zh-CN');
}
function _homeEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _homeDay() {
  try { if (typeof _fdrDay === 'function') return _fdrDay(); } catch (e) {}
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) {
      return GAME.state.time.day;
    }
  } catch (e2) {}
  return 214;
}
function _homeDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(_homeNum(day, 1)) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _homeNewUid(items) {
  var taken = Object.create(null);
  (items || []).forEach(function (it) {
    if (it && it.uid != null) taken[String(it.uid)] = true;
  });
  var uid;
  do {
    _homeUidSeq += 1;
    uid = 'hd_' + Date.now().toString(36) + '_' + _homeUidSeq;
  } while (taken[uid]);
  return uid;
}
function _homeCloneItems(items) {
  return (items || []).map(function (it) {
    if (!it || typeof it !== 'object') return it;
    return { uid: it.uid, id: it.id, x: it.x, z: it.z, rot: it.rot || 0 };
  });
}
/* uid 归一：缺失/超长/重复的都换新，旋转拆除只动一件（v3.09 深查）。 */
function _homeFixUids(items) {
  var seen = Object.create(null);
  (items || []).forEach(function (it) {
    if (!it || typeof it !== 'object') return;
    var ok = (typeof it.uid === 'string' && it.uid.length > 0 &&
      it.uid.length <= 64) ||
      (typeof it.uid === 'number' && isFinite(it.uid));
    if (!ok || seen[String(it.uid)]) it.uid = _homeNewUid(items);
    seen[String(it.uid)] = true;
  });
  return items;
}
function _homeFoot(item) {
  var c = item && _homeById[item.id];
  if (!c) return null;
  var rot = ((item.rot || 0) % 360 + 360) % 360;
  return (rot === 90 || rot === 270) ? { w: c.d, d: c.w } : { w: c.w, d: c.d };
}
function _homeSafeKey(k) {
  return typeof k === 'string' && k.length > 0 && k.length <= 64 &&
    k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
}

/* ================= 房产档位平面 =================
 * 1 格约 1 米见方，面积照真实住宅量级：公寓约 90㎡、自住房
 * 约 140㎡、大平层约 260㎡、别墅约 420㎡带露台。分区照真实
 * 住宅排：里侧卧室衣帽书房，中间客厅餐厅厨房，前排玄关露台。 */
var HOMEDECOR_TIERS = {
  apartment: { id: 'apartment', name: '江边两房公寓', area: 90, cols: 10, rows: 9,
    desc: '两房一厅，推窗见江，小而温馨。' },
  seed: { id: 'seed', name: '自住房', area: 140, cols: 14, rows: 10,
    desc: '一家人住了多年的房子，房贷还没还完。' },
  flat: { id: 'flat', name: '天河大平层', area: 260, cols: 20, rows: 13,
    desc: '一层两户的大平层，落地玻璃看城市，露台能摆火塘。' },
  villa: { id: 'villa', name: '近郊独栋别墅', area: 420, cols: 28, rows: 15,
    desc: '带大露台的独栋别墅，泳池、台球、影音区都摆得下。' },
};
function _homeZones(tierId) {
  if (tierId === 'apartment') return [
    { id: 'master', name: '主卧', x: 0, z: 0, w: 4, d: 4 },
    { id: 'second', name: '次卧', x: 4, z: 0, w: 3, d: 4 },
    { id: 'wardrobe', name: '衣帽间', x: 7, z: 0, w: 3, d: 2 },
    { id: 'study', name: '书房', x: 7, z: 2, w: 3, d: 2 },
    { id: 'living', name: '客厅', x: 0, z: 4, w: 5, d: 5 },
    { id: 'dining', name: '餐厅', x: 5, z: 4, w: 3, d: 3 },
    { id: 'kitchen', name: '厨房', x: 8, z: 4, w: 2, d: 3 },
    { id: 'entry', name: '玄关', x: 5, z: 7, w: 3, d: 2 },
    { id: 'terrace', name: '阳台', x: 8, z: 7, w: 2, d: 2 },
  ];
  if (tierId === 'seed') return [
    { id: 'master', name: '主卧', x: 0, z: 0, w: 4, d: 5 },
    { id: 'wardrobe', name: '衣帽间', x: 4, z: 0, w: 3, d: 3 },
    { id: 'second', name: '次卧', x: 7, z: 0, w: 4, d: 4 },
    { id: 'study', name: '书房', x: 11, z: 0, w: 3, d: 4 },
    { id: 'fitness', name: '健身区', x: 4, z: 3, w: 3, d: 2 },
    { id: 'living', name: '客厅', x: 0, z: 5, w: 6, d: 5 },
    { id: 'dining', name: '餐厅', x: 6, z: 5, w: 4, d: 3 },
    { id: 'kitchen', name: '厨房', x: 10, z: 5, w: 4, d: 3 },
    { id: 'entry', name: '玄关', x: 6, z: 8, w: 4, d: 2 },
    { id: 'terrace', name: '露台', x: 10, z: 8, w: 4, d: 2 },
  ];
  if (tierId === 'flat') return [
    { id: 'master', name: '主卧', x: 0, z: 0, w: 6, d: 5 },
    { id: 'wardrobe', name: '衣帽间', x: 6, z: 0, w: 4, d: 5 },
    { id: 'second', name: '次卧', x: 10, z: 0, w: 5, d: 5 },
    { id: 'study', name: '书房', x: 15, z: 0, w: 5, d: 5 },
    { id: 'fitness', name: '健身区', x: 0, z: 5, w: 5, d: 4 },
    { id: 'living', name: '客厅', x: 5, z: 5, w: 8, d: 4 },
    { id: 'dining', name: '餐厅', x: 13, z: 5, w: 4, d: 4 },
    { id: 'kitchen', name: '厨房', x: 17, z: 5, w: 3, d: 4 },
    { id: 'entry', name: '玄关', x: 0, z: 9, w: 4, d: 4 },
    { id: 'billiards', name: '台球区', x: 4, z: 9, w: 6, d: 4 },
    { id: 'terrace', name: '露台', x: 10, z: 9, w: 10, d: 4 },
  ];
  return [
    { id: 'master', name: '主卧', x: 0, z: 0, w: 7, d: 6 },
    { id: 'wardrobe', name: '衣帽间', x: 7, z: 0, w: 4, d: 6 },
    { id: 'second', name: '次卧', x: 11, z: 0, w: 6, d: 6 },
    { id: 'study', name: '书房', x: 17, z: 0, w: 5, d: 6 },
    { id: 'fitness', name: '健身区', x: 22, z: 0, w: 6, d: 6 },
    { id: 'living', name: '客厅', x: 0, z: 6, w: 10, d: 4 },
    { id: 'dining', name: '餐厅', x: 10, z: 6, w: 6, d: 4 },
    { id: 'kitchen', name: '厨房', x: 16, z: 6, w: 6, d: 4 },
    { id: 'billiards', name: '台球区', x: 22, z: 6, w: 6, d: 4 },
    { id: 'entry', name: '玄关', x: 0, z: 10, w: 5, d: 5 },
    { id: 'media', name: '影音区', x: 5, z: 10, w: 7, d: 5 },
    { id: 'terrace', name: '露台泳池', x: 12, z: 10, w: 16, d: 5 },
  ];
}
function _homeTierOfAsset(asset) {
  if (!asset || asset.kind !== 'house') return null;
  if (asset.id === 'seed-home') return HOMEDECOR_TIERS.seed;
  if (asset.catalogId === 'house-apartment') return HOMEDECOR_TIERS.apartment;
  if (asset.catalogId === 'house-flat') return HOMEDECOR_TIERS.flat;
  if (asset.catalogId === 'house-villa') return HOMEDECOR_TIERS.villa;
  if (asset.catalogId === 'house-shop') return null;
  return HOMEDECOR_TIERS.seed;
}
function _homeAssetOf(assetId) {
  try {
    if (typeof fdrState !== 'function') return null;
    var st = fdrState(false);
    if (!st || !Array.isArray(st.assets)) return null;
    for (var i = 0; i < st.assets.length; i++) {
      if (st.assets[i] && st.assets[i].id === assetId) return st.assets[i];
    }
  } catch (e) {}
  return null;
}
/* 这套房能不能进屋装修：不能就把原因说清，零副作用。 */
function homeDecorCanDecorate(assetId) {
  var asset = _homeAssetOf(assetId);
  if (!asset) return { ok: false, reason: '名下没有这套房子。' };
  if (!_homeSafeKey(asset.id)) {
    return { ok: false, reason: '这套房子的账目对不上，先回资产列表看看。' };
  }
  if (asset.kind !== 'house') {
    return { ok: false, reason: '「' + asset.name + '」不是住人的房子，不能这样布置。' };
  }
  if (asset.catalogId === 'house-shop') {
    return { ok: false, reason: '临街商铺是做生意收租的，不住人，不能按住宅这样装修。' };
  }
  if (asset.status === '已售') {
    return { ok: false, reason: '「' + asset.name + '」已经卖出去了，不能再进屋装修。' };
  }
  if (asset.status === '出售中') {
    return { ok: false, reason: '「' + asset.name + '」正在挂牌出售，先撤牌、不卖了再进屋装修。' };
  }
  if (asset.status === '租赁中') {
    return { ok: false, reason: '「' + asset.name + '」是租着用的，房东的房子不能自己掏钱装修；买下自己的再布置。' };
  }
  if (asset.status !== '持有') {
    return { ok: false, reason: '「' + asset.name + '」现在的状态不能进屋装修。' };
  }
  return { ok: true, asset: asset, tier: _homeTierOfAsset(asset) };
}
function homeDecorPlanOf(assetId) {
  var asset = _homeAssetOf(assetId);
  var tier = asset ? _homeTierOfAsset(asset) : null;
  if (!tier) return null;
  return {
    isHomePlan: true, assetId: asset.id, assetName: asset.name,
    tierId: tier.id, tierName: tier.name, area: tier.area,
    cols: tier.cols, rows: tier.rows, desc: tier.desc,
    valueYuan: Math.round(_homeNum(asset.valueC, 0) / 100),
    zones: _homeZones(tier.id),
  };
}
function _homePlanOfTier(tierId) {
  /* 只认自有档位键：__proto__/constructor 不是档位（v3.09 深查） */
  var tier = (typeof tierId === 'string' &&
    Object.prototype.hasOwnProperty.call(HOMEDECOR_TIERS, tierId))
    ? HOMEDECOR_TIERS[tierId] : null;
  if (!tier) return null;
  return {
    isHomePlan: true, assetId: null, assetName: tier.name,
    tierId: tier.id, tierName: tier.name, area: tier.area,
    cols: tier.cols, rows: tier.rows, desc: tier.desc,
    valueYuan: 0, zones: _homeZones(tier.id),
  };
}
function homeDecorValidate(items, plan) {
  if (!plan || !plan.isHomePlan) {
    return { ok: false, reason: '这套房子的平面读不出来，请重新进屋看看。' };
  }
  if (!Array.isArray(items)) {
    return { ok: false, reason: '这套摆法读不出来，请重新摆一遍再应用。' };
  }
  if (items.length > plan.cols * plan.rows) {
    return { ok: false, reason: '家里摆不下这么多件，先撤掉一些再应用。' };
  }
  var occ = Object.create(null);
  for (var i = 0; i < items.length; i++) {
    var it = items[i], c = it && _homeById[it.id];
    if (!c) return { ok: false, reason: '有一件家具认不出来，请撤掉它再应用。' };
    var rot = (it.rot == null) ? 0 : it.rot;
    if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) {
      return { ok: false, reason: '「' + c.name + '」的朝向不对，旋转摆正了再应用。' };
    }
    if (typeof it.x !== 'number' || typeof it.z !== 'number' ||
        Math.floor(it.x) !== it.x || Math.floor(it.z) !== it.z) {
      return { ok: false, reason: '「' + c.name + '」没落在地面格子上，挪正了再应用。' };
    }
    var f = _homeFoot(it);
    if (it.x < 0 || it.z < 0 || it.x + f.w > plan.cols || it.z + f.d > plan.rows) {
      return { ok: false, reason: '「' + c.name + '」摆到房子外面去了，挪回来再应用。' };
    }
    for (var dz = 0; dz < f.d; dz++) {
      for (var dx = 0; dx < f.w; dx++) {
        var k = (it.x + dx) + ',' + (it.z + dz);
        if (occ[k]) {
          return { ok: false, reason: '「' + c.name + '」和别的家具叠在一起了，挪开再应用。' };
        }
        occ[k] = true;
      }
    }
  }
  return { ok: true };
}

/* 原摆法：房子买下时本就装好的样子，照这套应用不花钱。 */
function homeDecorDefaultLayout(plan) {
  if (!plan || !plan.isHomePlan) return [];
  var items = [], occ = Object.create(null);
  function put(id, x, z, rot) {
    var c = _homeById[id];
    if (!c) return false;
    var it = { uid: 'hddef_' + items.length, id: id, x: x, z: z, rot: rot || 0 };
    var f = _homeFoot(it);
    if (x < 0 || z < 0 || x + f.w > plan.cols || z + f.d > plan.rows) return false;
    for (var dz = 0; dz < f.d; dz++) for (var dx = 0; dx < f.w; dx++) {
      if (occ[(x + dx) + ',' + (z + dz)]) return false;
    }
    for (var dz2 = 0; dz2 < f.d; dz2++) for (var dx2 = 0; dx2 < f.w; dx2++) {
      occ[(x + dx2) + ',' + (z + dz2)] = true;
    }
    items.push(it);
    return true;
  }
  if (plan.tierId === 'apartment') {
    put('hdBedKing', 0, 0); put('hdBedSingle', 4, 0);
    put('hdWardrobe', 7, 0); put('hdBookshelf', 7, 2);
    put('hdSofaL', 0, 4); put('hdDining', 5, 4);
    put('hdKitchenIsland', 8, 4, 90);
    put('hdTea', 0, 7); put('hdMassage', 3, 7);
    put('hdSmartLight', 5, 7); put('hdOutSofa', 7, 8);
  } else if (plan.tierId === 'seed') {
    put('hdBedKing', 0, 0); put('hdWardrobe', 4, 0);
    put('hdBedSingle', 8, 0); put('hdBedSingle', 9, 0);
    put('hdBookshelf', 11, 0); put('hdTea', 11, 2);
    put('hdTreadmill', 4, 3);
    put('hdSofaL', 0, 5); put('hdDining', 6, 5);
    put('hdKitchenIsland', 10, 5);
    put('hdSofa2', 0, 8); put('hdMassage', 4, 8);
    put('hdWine', 6, 8); put('hdOutSofa', 10, 8);
    put('hdPlantWall', 10, 9);
  } else if (plan.tierId === 'flat') {
    put('hdBedKing', 0, 0); put('hdMassage', 4, 0);
    put('hdWardrobe', 6, 0); put('hdWardrobe', 6, 3);
    put('hdBedSingle', 10, 0); put('hdBedSingle', 12, 0);
    put('hdBookshelf', 15, 0); put('hdPainting', 18, 0);
    put('hdTea', 15, 3);
    put('hdTreadmill', 0, 5); put('hdStrength', 3, 5);
    put('hdMassage', 0, 7); put('hdSmartLight', 2, 8);
    put('hdSofaL', 5, 6); put('hdCinema', 9, 5);
    put('hdDining', 13, 5); put('hdKitchenIsland', 17, 5);
    put('hdWine', 17, 7);
    put('hdSculpture', 0, 9); put('hdBilliards', 4, 9);
    put('hdFirepit', 10, 10); put('hdOutSofa', 13, 9);
    put('hdPergola', 17, 9); put('hdPlantWall', 13, 12);
    put('hdBbq', 17, 12);
  } else {
    put('hdBedKing', 1, 0); put('hdPainting', 5, 0);
    put('hdWardrobe', 7, 0); put('hdWardrobe', 7, 3);
    put('hdBedSingle', 11, 0); put('hdBedSingle', 13, 0);
    put('hdSofa2', 15, 0);
    put('hdBookshelf', 17, 0); put('hdPainting', 20, 0);
    put('hdTea', 17, 3);
    put('hdTreadmill', 22, 0); put('hdStrength', 25, 0);
    put('hdGolf', 22, 3); put('hdMassage', 26, 3);
    put('hdSofaL', 1, 6); put('hdCinema', 5, 6);
    put('hdPiano', 8, 6); put('hdSmartLight', 1, 9);
    put('hdDining', 11, 6); put('hdWine', 14, 6);
    put('hdPartyTable', 11, 9);
    put('hdKitchenIsland', 17, 6); put('hdBar', 19, 9);
    put('hdBilliards', 23, 6); put('hdKtv', 23, 9);
    put('hdDj', 26, 9);
    put('hdSculpture', 0, 10); put('hdPlantWall', 1, 13);
    put('hdSofa2', 6, 10); put('hdGameTable', 9, 10);
    put('hdCinema', 6, 13);
    put('hdPool', 13, 10); put('hdFirepit', 20, 10);
    put('hdOutSofa', 23, 10); put('hdPergola', 26, 12);
    put('hdPlantWall', 13, 13); put('hdBbq', 20, 13);
  }
  return items;
}
var _homeDefaultCache = Object.create(null);
function _homeDefaultOf(plan) {
  var key = plan.tierId;
  if (!_homeDefaultCache[key]) {
    var items = homeDecorDefaultLayout(plan);
    _homeDefaultCache[key] = {
      items: items, metrics: homeDecorMetrics(items, plan),
    };
  }
  return _homeDefaultCache[key];
}
function homeDecorMetrics(items, plan) {
  if (!plan || !plan.isHomePlan) plan = _homePlanOfTier('seed');
  var P = HOMEDECOR_PARAMS;
  var list = Array.isArray(items) ? items : [];
  var cost = 0, luxurySum = 0, comfortSum = 0, occCells = 0, count = 0;
  var occ = Object.create(null);
  for (var i = 0; i < list.length && i < 1000; i++) {
    var it = list[i], c = it && _homeById[it.id];
    if (!c) continue;
    var rot = (it.rot == null) ? 0 : it.rot;
    if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) continue;
    if (typeof it.x !== 'number' || typeof it.z !== 'number' ||
        Math.floor(it.x) !== it.x || Math.floor(it.z) !== it.z) continue;
    var f = _homeFoot(it);
    if (it.x < 0 || it.z < 0 || it.x + f.w > plan.cols || it.z + f.d > plan.rows) continue;
    var overlaps = false;
    for (var oz = 0; oz < f.d && !overlaps; oz++) {
      for (var ox = 0; ox < f.w; ox++) {
        if (occ[(it.x + ox) + ',' + (it.z + oz)]) { overlaps = true; break; }
      }
    }
    if (overlaps) continue;
    cost += c.price; luxurySum += c.luxury; comfortSum += c.comfort;
    count += 1;
    for (var dz = 0; dz < f.d; dz++) for (var dx = 0; dx < f.w; dx++) {
      occ[(it.x + dx) + ',' + (it.z + dz)] = true;
      occCells += 1;
    }
  }
  var totalCells = plan.cols * plan.rows;
  return {
    cost: cost, count: count,
    luxury: Math.round(100 * (1 - Math.exp(-luxurySum / P.luxuryScale))),
    comfort: Math.round(100 * (1 - Math.exp(-comfortSum / P.comfortScale))),
    luxurySum: luxurySum, comfortSum: comfortSum,
    progress: totalCells > 0 ? Math.round(occCells / totalCells * 100) : 0,
    occCells: occCells, totalCells: totalCells,
    area: plan.area, tierId: plan.tierId, tierName: plan.tierName,
    zones: plan.zones,
  };
}
/* 这套摆法相对原摆法值多少分（生活品质分口径，未封顶前） */
function _homeBonusDelta(items, plan) {
  var base = _homeDefaultOf(plan).metrics;
  var m = homeDecorMetrics(items, plan);
  return _homeR2(((m.luxury - base.luxury) + (m.comfort - base.comfort)) *
    HOMEDECOR_PARAMS.bonusK);
}
function _homeStateMap(create) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
    var cur = GAME.state.homeDecor;
    if (cur && typeof cur === 'object' && !Array.isArray(cur)) return cur;
    if (create) {
      GAME.state.homeDecor = {};
      return GAME.state.homeDecor;
    }
    return null;
  } catch (e) { return null; }
}
function _homeCleanItems(rawItems, plan) {
  var clean = [], uids = Object.create(null);
  var cap = plan.cols * plan.rows;
  for (var i = 0; i < rawItems.length && i < 2000 && clean.length < cap; i++) {
    var it = rawItems[i];
    if (!it || typeof it !== 'object' || Array.isArray(it) || !_homeById[it.id]) continue;
    var rot = (it.rot === 90 || it.rot === 180 || it.rot === 270) ? it.rot : 0;
    var uidOk = (typeof it.uid === 'string' && it.uid.length > 0 && it.uid.length <= 64) ||
      (typeof it.uid === 'number' && isFinite(it.uid));
    var cand = {
      uid: (uidOk && !uids[String(it.uid)]) ? it.uid : _homeNewUid(clean),
      id: it.id,
      x: Math.floor(_homeNum(it.x, -99)),
      z: Math.floor(_homeNum(it.z, -99)),
      rot: rot,
    };
    if (!homeDecorValidate(clean.concat([cand]), plan).ok) continue;
    uids[String(cand.uid)] = true;
    clean.push(cand);
  }
  return clean;
}
/* 懒清洗：没应用过就不写字段；有则逐套房洗坏数据，原型键与
 * 认不出的条目丢弃，已付造价与摆法对齐，不凭空造钱。资产
 * 还没对上号的条目先按最大平面洗形状留着，进屋时再按那套
 * 房的平面细洗，绝不串到别的房子。 */
function homeDecorEnsure() {
  var map = _homeStateMap(false);
  if (!map) {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.state &&
          GAME.state.homeDecor !== undefined) delete GAME.state.homeDecor;
    } catch (e) {}
    return null;
  }
  var out = {};
  Object.keys(map).forEach(function (assetId) {
    if (!_homeSafeKey(assetId)) return;
    var d = map[assetId];
    if (!d || typeof d !== 'object' || Array.isArray(d) || !Array.isArray(d.items)) return;
    var plan = homeDecorPlanOf(assetId) || _homePlanOfTier('villa');
    var clean = _homeCleanItems(d.items, plan);
    var metrics = homeDecorMetrics(clean, plan);
    var baseCost = _homeDefaultOf(plan).metrics.cost;
    var paid = _homeNum(d.paidCost, NaN);
    var entry = {
      items: clean,
      paidCost: (isFinite(paid) && paid >= 0)
        ? Math.min(Math.round(paid),
            Math.max(HOMEDECOR_PARAMS.paidCap, metrics.cost))
        : Math.max(metrics.cost, baseCost),
      appliedDay: (typeof d.appliedDay === 'number' && isFinite(d.appliedDay) &&
        d.appliedDay > 0) ? Math.min(Math.floor(d.appliedDay), 36500) : _homeDay(),
    };
    out[assetId] = entry;
  });
  try { GAME.state.homeDecor = out; } catch (e2) {}
  return out;
}
function _homeEntryOf(assetId) {
  var map = _homeStateMap(false);
  if (!map || !_homeSafeKey(assetId)) return null;
  var d = map[assetId];
  return (d && typeof d === 'object' && !Array.isArray(d) && Array.isArray(d.items))
    ? d : null;
}
var _homeApplyGuard = false;
function homeDecorApply(assetId, items) {
  if (_homeApplyGuard) {
    return { ok: false, reason: '装修正在应用，等这一笔落定再点。' };
  }
  _homeApplyGuard = true;
  try { return _homeApplyInner(assetId, items); }
  finally { _homeApplyGuard = false; }
}
function _homeApplyInner(assetId, items) {
  var can = homeDecorCanDecorate(assetId);
  if (!can.ok) return { ok: false, reason: can.reason };
  var plan = homeDecorPlanOf(assetId);
  var savedItems = Array.isArray(items) ? _homeCloneItems(items) : items;
  var v = homeDecorValidate(savedItems, plan);
  if (!v.ok) return { ok: false, reason: v.reason };
  var metrics = homeDecorMetrics(savedItems, plan);
  /* 整套造价有上限：摆得再奢华也封顶，超了整笔拒绝（v3.09 深查） */
  if (metrics.cost > HOMEDECOR_PARAMS.paidCap) {
    return { ok: false, reason: '这套装修整套造价 ' +
      _homeMoney(metrics.cost) + '，超过家里装修 ' +
      _homeMoney(HOMEDECOR_PARAMS.paidCap) +
      ' 的上限，先撤掉几件贵的再应用。' };
  }
  var prev = _homeEntryOf(assetId);
  var prevPaid;
  if (prev) {
    var paid = _homeNum(prev.paidCost, NaN);
    prevPaid = (isFinite(paid) && paid >= 0)
      ? Math.min(Math.round(paid), Math.max(HOMEDECOR_PARAMS.paidCap,
          homeDecorMetrics(prev.items, plan).cost))
      : Math.max(homeDecorMetrics(prev.items, plan).cost,
          _homeDefaultOf(plan).metrics.cost);
  } else {
    prevPaid = _homeDefaultOf(plan).metrics.cost;
  }
  var charged = Math.max(0, metrics.cost - prevPaid);
  var chargedC = Math.round(charged * 100);
  if (charged > 0) {
    var bankC = null;
    try { if (typeof _fdrBankC === 'function') bankC = _fdrBankC(); } catch (e) {}
    if (bankC == null || !isFinite(bankC)) {
      return { ok: false, reason: '个人账户这会儿读不出来，装修先不应用，家里照旧。' };
    }
    if (bankC < chargedC) {
      return { ok: false, reason: '个人账户余额不够：这次装修要补 ' +
        _homeMoney(charged) + '，还差 ' +
        _homeMoney(charged - Math.floor(bankC / 100)) +
        '。私人装修只能花个人账户的钱，不能动公司的钱。' };
    }
    var canPay = false;
    try {
      canPay = typeof capState === 'function' ||
        (typeof _fdrCapRead === 'function' && !!_fdrCapRead());
    } catch (e2) {}
    if (!canPay || typeof _fdrBankAddC !== 'function') {
      return { ok: false, reason: '个人账户这笔钱划不出去，装修先不应用，家里照旧。' };
    }
  }
  _homeFixUids(savedItems);
  var paidCost = Math.max(prevPaid, metrics.cost);
  var today = _homeDay();
  var deducted = false;
  var prevEntry = prev;
  try {
    if (charged > 0) {
      if (!_fdrBankAddC(-chargedC)) {
        return { ok: false, reason: '个人账户这笔钱划不出去，装修先不应用，家里照旧。' };
      }
      deducted = true;
    }
    var map = _homeStateMap(true);
    if (!map) throw new Error('no state');
    map[assetId] = {
      items: savedItems, paidCost: paidCost, appliedDay: today,
    };
    if (charged > 0 && typeof fdrState === 'function') {
      var st = fdrState(true);
      if (st && typeof _fdrLedger === 'function') {
        _fdrLedger(st, today, 'upgrade', -chargedC,
          '给「' + can.asset.name + '」装修布置，花了 ' + _homeMoney(charged) +
          ' 个人账户的钱，家里现在奢华度 ' + metrics.luxury +
          '、舒适度 ' + metrics.comfort + '。');
      }
    }
  } catch (e3) {
    /* 整笔回滚：钱退回个人账户，摆法恢复应用前的样子，
     * 不留「没花钱却摆好了」的半笔账（v3.09 深查）。 */
    if (deducted) { try { _fdrBankAddC(chargedC); } catch (e4) {} }
    try {
      var map2 = _homeStateMap(false);
      if (map2) {
        if (prevEntry) map2[assetId] = prevEntry;
        else delete map2[assetId];
        if (!Object.keys(map2).length) delete GAME.state.homeDecor;
      }
    } catch (e5) {}
    return { ok: false, reason: '摆法没存下来，请稍后再试，钱没有扣。' };
  }
  try { if (typeof _fdrEmit === 'function') _fdrEmit(); } catch (e5) {}
  return {
    ok: true, charged: charged, paidCost: paidCost, metrics: metrics,
    bonus: homeDecorQualityBonus(),
    note: charged > 0
      ? '「' + can.asset.name + '」照新摆法布置好了，这次从个人账户补了 ' +
        _homeMoney(charged) + '。'
      : '「' + can.asset.name + '」照新摆法布置好了，没再花钱。',
  };
}
/* 因果单一出口（只读派生）：没应用过恒 0；每套已应用的房子
 * 以原摆法为原点算奢华/舒适差，合算后封顶 -3..+8 分。只读，
 * 不改任何状态；房子卖了/租出去了就不算这套的。 */
function homeDecorQualityBonus() {
  var map = _homeStateMap(false);
  if (!map) return 0;
  var sum = 0, any = false;
  Object.keys(map).forEach(function (assetId) {
    if (!_homeSafeKey(assetId)) return;
    var can = homeDecorCanDecorate(assetId);
    if (!can.ok) return;
    var entry = _homeEntryOf(assetId);
    if (!entry) return;
    var plan = homeDecorPlanOf(assetId);
    if (!plan || !homeDecorValidate(entry.items, plan).ok) return;
    sum += _homeBonusDelta(entry.items, plan);
    any = true;
  });
  if (!any) return 0;
  return _homeR2(_homeClamp(sum, HOMEDECOR_PARAMS.bonusMin,
    HOMEDECOR_PARAMS.bonusMax));
}
/* 界面预览：这套房换成眼前摆法后，生活品质分会变成多少 */
function homeDecorBonusPreview(assetId, items) {
  var plan = homeDecorPlanOf(assetId);
  /* 已售/租赁的房子与摆不合法的摆法不进预览分（v3.09 深查） */
  if (!plan || !Array.isArray(items) ||
      !homeDecorCanDecorate(assetId).ok ||
      !homeDecorValidate(items, plan).ok) return homeDecorQualityBonus();
  var map = _homeStateMap(false) || {};
  var sum = _homeBonusDelta(items, plan);
  Object.keys(map).forEach(function (otherId) {
    if (otherId === assetId || !_homeSafeKey(otherId)) return;
    if (!homeDecorCanDecorate(otherId).ok) return;
    var entry = _homeEntryOf(otherId);
    var otherPlan = homeDecorPlanOf(otherId);
    if (!entry || !otherPlan ||
        !homeDecorValidate(entry.items, otherPlan).ok) return;
    sum += _homeBonusDelta(entry.items, otherPlan);
  });
  return _homeR2(_homeClamp(sum, HOMEDECOR_PARAMS.bonusMin,
    HOMEDECOR_PARAMS.bonusMax));
}
function homeDecorReport(assetId) {
  var can = homeDecorCanDecorate(assetId);
  if (!can.ok) return { ok: false, reason: can.reason, bonus: homeDecorQualityBonus() };
  var plan = homeDecorPlanOf(assetId);
  var entry = _homeEntryOf(assetId);
  var items = entry ? entry.items : homeDecorDefaultLayout(plan);
  var metrics = homeDecorMetrics(items, plan);
  return {
    ok: true, applied: !!entry, assetId: assetId,
    assetName: can.asset.name, area: plan.area, tierName: plan.tierName,
    valueYuan: plan.valueYuan, metrics: metrics,
    paidCost: entry ? _homeNum(entry.paidCost, metrics.cost)
      : _homeDefaultOf(plan).metrics.cost,
    appliedDay: entry ? entry.appliedDay : null,
    bonus: homeDecorQualityBonus(),
    bonusText: '家里布置得越奢华舒适，一家人住得越舒坦，生活品质分' +
      '跟着涨，最多涨 ' + HOMEDECOR_PARAMS.bonusMax + ' 分；' +
      '把家具撤空了，住着不舒服，最多扣 ' +
      Math.abs(HOMEDECOR_PARAMS.bonusMin) + ' 分。',
  };
}
/* 摆法模板：与门店/总部模板分开存，最多 12 套，记着是哪档房子 */
function _homeTemplates() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state) {
      if (!Array.isArray(GAME.state.homeDecorTemplates)) {
        GAME.state.homeDecorTemplates = [];
      }
      var raw = GAME.state.homeDecorTemplates, clean = [];
      for (var i = 0; i < raw.length && i < 100 &&
           clean.length < HOMEDECOR_PARAMS.templateCap; i++) {
        var t = raw[i];
        if (!t || typeof t !== 'object' || Array.isArray(t) ||
            !Array.isArray(t.items)) continue;
        var plan = _homePlanOfTier(t.tierId) || _homePlanOfTier('villa');
        if (!homeDecorValidate(t.items, plan).ok) continue;
        var items = _homeFixUids(_homeCloneItems(t.items));
        clean.push({
          name: (typeof t.name === 'string' && t.name.trim())
            ? t.name.trim().slice(0, 24) : ('家里摆法' + (clean.length + 1)),
          tierId: plan.tierId, items: items,
          savedDay: (typeof t.savedDay === 'number' && isFinite(t.savedDay) &&
            t.savedDay > 0) ? Math.min(Math.floor(t.savedDay), 36500) : _homeDay(),
        });
      }
      GAME.state.homeDecorTemplates = clean;
      return clean;
    }
  } catch (e) {}
  return null;
}
function homeDecorSaveTemplate(name, assetId, items) {
  var plan = homeDecorPlanOf(assetId);
  if (!plan) return { ok: false, reason: '这套房子读不出来，模板先存不了。' };
  var arr = _homeTemplates();
  if (!arr) return { ok: false, reason: '模板暂时存不了，请稍后再试。' };
  if (arr.length >= HOMEDECOR_PARAMS.templateCap) {
    return { ok: false, reason: '模板已经存满 ' + HOMEDECOR_PARAMS.templateCap +
      ' 套，先删掉一套旧的再存。' };
  }
  if (!Array.isArray(items) || !homeDecorValidate(items, plan).ok) {
    return { ok: false, reason: '这套摆法摆不进家里，先摆正了再存模板。' };
  }
  var cloned = _homeFixUids(_homeCloneItems(items));
  var tpl = {
    name: (typeof name === 'string' && name.trim())
      ? name.trim().slice(0, 24) : ('家里摆法' + (arr.length + 1)),
    tierId: plan.tierId, items: cloned, savedDay: _homeDay(),
  };
  arr.push(tpl);
  return { ok: true, name: tpl.name };
}
function homeDecorApplyTemplate(assetId, template) {
  if (!template || typeof template !== 'object' || Array.isArray(template) ||
      !Array.isArray(template.items)) {
    return { ok: false, reason: '这套模板读不出来，请重新存一套再套用。' };
  }
  return homeDecorApply(assetId, template.items);
}
/* 家里的人（只管样子，不进存档）：家人、管家、客人在客厅、
 * 餐厅、露台活动，时段不同聚的地方不同，封顶 8 人。 */
function homeDecorTimeOf(input) {
  var found = null, i;
  if (typeof input === 'string') {
    for (i = 0; i < HOMEDECOR_TIMES.length; i++) {
      if (HOMEDECOR_TIMES[i].id === input) found = HOMEDECOR_TIMES[i];
    }
  }
  if (!found) {
    var min = 600;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time &&
          typeof GAME.state.time.min === 'number') min = GAME.state.time.min;
      else if (typeof gMin !== 'undefined') min = gMin;
    } catch (e) {}
    found = min < 540 ? HOMEDECOR_TIMES[0]
      : min < 1020 ? HOMEDECOR_TIMES[1]
      : min < 1200 ? HOMEDECOR_TIMES[2] : HOMEDECOR_TIMES[3];
  }
  return found;
}
function homeDecorPeoplePlan(items, plan, timeInput) {
  if (!plan || !plan.isHomePlan) return [];
  var time = homeDecorTimeOf(timeInput);
  var occ = Object.create(null);
  (Array.isArray(items) ? items : []).forEach(function (it) {
    var f = it && _homeFoot(it);
    if (!f) return;
    for (var dz = 0; dz < f.d; dz++) for (var dx = 0; dx < f.w; dx++) {
      occ[(it.x + dx) + ',' + (it.z + dz)] = true;
    }
  });
  var zoneById = Object.create(null);
  plan.zones.forEach(function (zn) { zoneById[zn.id] = zn; });
  var spotsByTime = {
    morning: [['kitchen', '在厨房做早餐'], ['dining', '在餐厅吃早餐'],
      ['living', '在客厅喝晨茶'], ['terrace', '在露台透透气']],
    afternoon: [['living', '在客厅歇着'], ['study', '在书房看书'],
      ['terrace', '在露台吹风'], ['dining', '在餐厅喝下午茶']],
    dusk: [['terrace', '在露台看夕阳'], ['dining', '在餐厅准备晚饭'],
      ['living', '在客厅聊天'], ['kitchen', '在厨房忙晚饭']],
    night: [['living', '在客厅看夜景'], ['terrace', '在露台看城市灯火'],
      ['dining', '在餐厅小酌'], ['media', '在影音区看电影']],
  };
  var roles = ['家人', '家人', '管家', '家人', '客人', '家人', '管家', '客人'];
  var want = plan.tierId === 'apartment' ? 4
    : plan.tierId === 'seed' ? 5 : plan.tierId === 'flat' ? 6 : 8;
  var people = [];
  var spots = spotsByTime[time.id] || spotsByTime.afternoon;
  for (var si = 0; si < spots.length && people.length < want; si++) {
    var zn = zoneById[spots[si][0]];
    if (!zn) continue;
    var perZone = si === 0 ? 3 : 2;
    for (var n = 0; n < perZone && people.length < want; n++) {
      var placed = false;
      for (var zz = zn.z; zz < zn.z + zn.d && !placed; zz++) {
        for (var xx = zn.x; xx < zn.x + zn.w && !placed; xx++) {
          var key = xx + ',' + zz;
          if (occ[key]) continue;
          occ[key] = true;
          people.push({
            role: roles[people.length % roles.length],
            activityName: spots[si][1],
            zoneId: zn.id,
            x: xx + 0.5 - plan.cols / 2,
            z: zz + 0.5 - plan.rows / 2,
            rotY: (people.length * 1.37) % (Math.PI * 2),
            pose: (spots[si][0] === 'dining' || spots[si][0] === 'living')
              ? 'sit' : 'stand',
            variant: people.length * 3 + si,
            hold: spots[si][0] === 'kitchen' ? 'tray' : null,
          });
          placed = true;
        }
      }
    }
  }
  return people.slice(0, HOMEDECOR_PARAMS.peopleMax);
}

/* ================= 建模：家里家具 =================
 * 程序化几何 + 柔和光影材质，原点在占地中心、地面 y=0、
 * +z 为正面、1 格 = 1 米。发光件挂 userData.homeGlow，
 * 昼夜切换时统一调亮度；夜里家里灯火暖、窗外城市亮。 */
function _homePalette(THREE) {
  var cache = Object.create(null);
  function mat(color, rough, metal, extra) {
    var key = color + '|' + rough + '|' + metal + '|' +
      (extra ? JSON.stringify(extra) : '');
    if (cache[key]) return cache[key];
    var opts = { color: color, roughness: rough == null ? 0.75 : rough,
      metalness: metal == null ? 0 : metal };
    if (extra) for (var k in extra) opts[k] = extra[k];
    cache[key] = new THREE.MeshStandardMaterial(opts);
    return cache[key];
  }
  return {
    mat: mat,
    walnut: mat(0x8a5a34, 0.55, 0, { envMapIntensity: 0.55 }),
    walnutDeep: mat(0x5f3d22, 0.6),
    oak: mat(0xd8ab6e, 0.55, 0, { envMapIntensity: 0.55 }),
    oakLight: mat(0xf0c48c, 0.52),
    cream: mat(0xfaf3e6, 0.9),
    linen: mat(0xf3ead8, 0.95),
    fabricBlue: mat(0x3d6d9e, 0.92),
    fabricTeal: mat(0x2e8b7a, 0.92),
    fabricRust: mat(0xc96f4a, 0.92),
    fabricGrey: mat(0xb8b0a4, 0.95),
    leather: mat(0x7a4a2c, 0.62, 0, { envMapIntensity: 0.6 }),
    marble: mat(0xf4efe6, 0.18, 0, { envMapIntensity: 0.95 }),
    brass: mat(0xd4ab52, 0.2, 0.95, { envMapIntensity: 1.2 }),
    black: mat(0x23262b, 0.38, 0.35, { envMapIntensity: 0.7 }),
    steel: mat(0xc3ccd3, 0.22, 0.9, { envMapIntensity: 1.1 }),
    steelDark: mat(0x85919b, 0.32, 0.85),
    leaf1: mat(0x3f9e57, 0.9), leaf2: mat(0x74c476, 0.9),
    leafDeep: mat(0x22785a, 0.9),
    terra: mat(0xc06a4a, 0.85),
    screen: mat(0x101c2c, 0.22, 0.2,
      { emissive: 0x2a7dba, emissiveIntensity: 0.75 }),
    felt: mat(0x1e7a4c, 0.95),
    water: mat(0x2fb9d8, 0.12, 0.05,
      { transparent: true, opacity: 0.86, envMapIntensity: 1.3,
        emissive: 0x1a7d9e, emissiveIntensity: 0.35 }),
    paper: mat(0xffffff, 0.9),
    red: mat(0xc0392b, 0.6), gold: mat(0xf2c14e, 0.45, 0.4),
  };
}
function _homeBox(g, THREE, m, w, h, d, x, y, z, ry) {
  var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  if (ry) mesh.rotation.y = ry;
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
function _homeCyl(g, THREE, m, rTop, rBot, h, x, y, z, seg) {
  var mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBot, h, seg || 16), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
function _homeBall(g, THREE, m, r, x, y, z) {
  var mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 11), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  g.add(mesh);
  return mesh;
}
function _homeGlow(mesh, base) {
  mesh.userData.homeGlow = base || 1;
  if (mesh.material && mesh.material.emissiveIntensity != null) {
    mesh.userData.homeGlowBase = mesh.material.emissiveIntensity;
  }
  return mesh;
}
function _homeChair(g, THREE, P, x, z, ry, mSeat) {
  var c = new THREE.Group();
  c.position.set(x, 0, z); c.rotation.y = ry || 0;
  _homeBox(c, THREE, mSeat || P.linen, 0.46, 0.08, 0.44, 0, 0.46, 0);
  _homeBox(c, THREE, mSeat || P.linen, 0.44, 0.52, 0.07, 0, 0.78, -0.22);
  [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(
    function (p) { _homeCyl(c, THREE, P.walnutDeep, 0.025, 0.025, 0.44, p[0], 0.22, p[1], 8); });
  g.add(c);
  return c;
}
function _homePlantAt(g, THREE, P, x, z, s) {
  s = s || 1;
  _homeCyl(g, THREE, P.terra, 0.2 * s, 0.15 * s, 0.34 * s, x, 0.17 * s, z, 12);
  _homeCyl(g, THREE, P.walnutDeep, 0.025 * s, 0.035 * s, 0.5 * s, x, 0.55 * s, z, 8);
  for (var i = 0; i < 5; i++) {
    var a = i * 1.7;
    var leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24 * s, 0),
      i % 2 ? P.leaf2 : P.leaf1);
    leaf.position.set(x + Math.sin(a) * 0.16 * s,
      (0.85 + (i % 3) * 0.16) * s, z + Math.cos(a) * 0.16 * s);
    leaf.scale.y = 1.25;
    leaf.castShadow = true;
    g.add(leaf);
  }
}
function _homeLampShade(g, THREE, P, x, y, z, r) {
  var shade = _homeCyl(g, THREE,
    P.mat(0xffd9a0, 0.7, 0, { emissive: 0xffb36b, emissiveIntensity: 0.9 }),
    r * 0.72, r, r * 1.1, x, y, z, 14);
  return _homeGlow(shade, 1);
}
function _homeBuildPiece(THREE, catItem) {
  var P = _homePalette(THREE);
  var g = new THREE.Group();
  var id = catItem && catItem.id;
  var i, x;
  switch (id) {
    case 'hdSofaL': case 'hdSofa2': case 'hdOutSofa': {
      var w = id === 'hdSofa2' ? 1.8 : 2.8;
      var mFab = id === 'hdOutSofa' ? P.fabricTeal
        : id === 'hdSofa2' ? P.fabricRust : P.fabricBlue;
      _homeBox(g, THREE, mFab, w, 0.42, 0.92, 0, 0.32, 0);
      _homeBox(g, THREE, mFab, w, 0.62, 0.24, 0, 0.72, -0.36);
      _homeBox(g, THREE, mFab, 0.26, 0.34, 0.92, -w / 2 + 0.13, 0.62, 0);
      _homeBox(g, THREE, mFab, 0.26, 0.34, 0.92, w / 2 - 0.13, 0.62, 0);
      var n = id === 'hdSofa2' ? 2 : 3;
      for (i = 0; i < n; i++) {
        x = -w / 2 + 0.32 + (w - 0.64) * (i + 0.5) / n;
        _homeBox(g, THREE, P.linen, (w - 0.7) / n, 0.14, 0.78, x, 0.56, 0.04);
        _homeBox(g, THREE, i % 2 ? P.gold : P.cream, 0.34, 0.34, 0.12,
          x, 0.78, -0.2, i * 0.2 - 0.2);
      }
      if (id === 'hdSofaL') {
        _homeBox(g, THREE, mFab, 0.95, 0.42, 0.95, w / 2 - 0.48, 0.32, 0.92);
        _homeBox(g, THREE, P.linen, 0.85, 0.14, 0.85, w / 2 - 0.48, 0.56, 0.92);
        _homeBox(g, THREE, P.walnut, 1.15, 0.06, 0.6, -0.35, 0.36, 0.95);
        _homeCyl(g, THREE, P.brass, 0.03, 0.03, 0.34, -0.85, 0.17, 0.95, 8);
        _homeCyl(g, THREE, P.brass, 0.03, 0.03, 0.34, 0.15, 0.17, 0.95, 8);
      }
      if (id === 'hdOutSofa') {
        _homeCyl(g, THREE, P.walnutDeep, 0.04, 0.04, 1.7, -1.25, 0.85, -0.3, 8);
        var canopy = _homeBox(g, THREE, P.cream, 2.9, 0.05, 1.15, 0, 1.72, 0);
        canopy.rotation.z = 0.06;
      }
      break;
    }
    case 'hdDining': case 'hdPartyTable': {
      var tw = id === 'hdDining' ? 2.5 : 2.7;
      _homeBox(g, THREE, P.walnut, tw, 0.08, 1.25, 0, 0.74, 0);
      _homeBox(g, THREE, P.marble, tw - 0.3, 0.03, 0.95, 0, 0.79, 0);
      [[-tw / 2 + 0.15, -0.5], [tw / 2 - 0.15, -0.5],
       [-tw / 2 + 0.15, 0.5], [tw / 2 - 0.15, 0.5]].forEach(function (p) {
        _homeBox(g, THREE, P.walnutDeep, 0.09, 0.72, 0.09, p[0], 0.36, p[1]);
      });
      for (i = 0; i < 3; i++) {
        x = -tw / 2 + (i + 0.5) * tw / 3;
        _homeChair(g, THREE, P, x, -0.95, 0, P.fabricTeal);
        _homeChair(g, THREE, P, x, 0.95, Math.PI, P.fabricTeal);
        _homeCyl(g, THREE, P.paper, 0.14, 0.14, 0.02, x, 0.82, -0.32, 14);
        _homeCyl(g, THREE, P.paper, 0.14, 0.14, 0.02, x, 0.82, 0.32, 14);
      }
      _homeCyl(g, THREE, P.brass, 0.05, 0.08, 0.22, 0, 0.9, 0, 10);
      _homeBall(g, THREE, P.fabricRust, 0.13, 0, 1.08, 0);
      _homeBall(g, THREE, P.leaf2, 0.1, 0.12, 1.02, 0.06);
      break;
    }
    case 'hdBedKing': case 'hdBedSingle': {
      var bw = id === 'hdBedKing' ? 2.1 : 0.95;
      _homeBox(g, THREE, P.walnut, bw + 0.24, 0.32, 2.0, 0, 0.2, 0);
      _homeBox(g, THREE, P.linen, bw, 0.26, 1.9, 0, 0.46, 0.02);
      _homeBox(g, THREE, id === 'hdBedKing' ? P.fabricBlue : P.fabricTeal,
        bw, 0.12, 1.25, 0, 0.58, 0.34);
      _homeBox(g, THREE, P.walnutDeep, bw + 0.3, 1.15, 0.14, 0, 0.72, -0.98);
      _homeBox(g, THREE, P.oakLight, bw * 0.7, 0.7, 0.05, 0, 0.85, -0.9);
      var pn = id === 'hdBedKing' ? 2 : 1;
      for (i = 0; i < pn; i++) {
        x = pn === 1 ? 0 : (i === 0 ? -bw / 4 : bw / 4);
        _homeBox(g, THREE, P.paper, bw / pn - 0.24, 0.14, 0.44, x, 0.64, -0.62);
      }
      if (id === 'hdBedKing') {
        [-1.32, 1.32].forEach(function (nx) {
          _homeBox(g, THREE, P.walnut, 0.44, 0.46, 0.4, nx, 0.23, -0.72);
          _homeCyl(g, THREE, P.brass, 0.025, 0.025, 0.3, nx, 0.6, -0.72, 8);
          _homeLampShade(g, THREE, P, nx, 0.86, -0.72, 0.13);
        });
      }
      break;
    }
    case 'hdWardrobe': {
      _homeBox(g, THREE, P.walnut, 2.9, 2.3, 0.62, 0, 1.15, -0.14);
      for (i = 0; i < 4; i++) {
        x = -1.09 + i * 0.73;
        _homeBox(g, THREE, i % 2 ? P.oakLight : P.cream, 0.66, 2.14, 0.04, x, 1.15, 0.19);
        _homeCyl(g, THREE, P.brass, 0.018, 0.018, 0.5, x + 0.24, 1.15, 0.24, 8);
      }
      var strip = _homeBox(g, THREE,
        P.mat(0xffd9a0, 0.6, 0, { emissive: 0xffc37a, emissiveIntensity: 1 }),
        2.9, 0.05, 0.05, 0, 2.34, 0.16);
      _homeGlow(strip, 1);
      break;
    }
    case 'hdCinema': case 'hdKtv': {
      _homeBox(g, THREE, P.walnutDeep, 2.8, 0.42, 0.55, 0, 0.21, 0.14);
      _homeBox(g, THREE, P.black, 2.6, 1.42, 0.07, 0, 1.42, -0.2);
      var scr = _homeBox(g, THREE, P.screen, 2.46, 1.3, 0.03, 0, 1.42, -0.15);
      _homeGlow(scr, 1);
      [-1.32, 1.32].forEach(function (sx) {
        _homeBox(g, THREE, P.black, 0.24, 0.95, 0.3, sx, 0.48, 0.14);
        _homeCyl(g, THREE, P.steelDark, 0.07, 0.07, 0.04, sx, 0.72, 0.3, 12)
          .rotation.x = Math.PI / 2;
        _homeCyl(g, THREE, P.steelDark, 0.045, 0.045, 0.04, sx, 0.42, 0.3, 12)
          .rotation.x = Math.PI / 2;
      });
      if (id === 'hdKtv') {
        [-0.4, 0.4].forEach(function (mx) {
          _homeCyl(g, THREE, P.black, 0.03, 0.03, 0.3, mx, 0.58, 0.3, 8)
            .rotation.z = 0.5;
          _homeBall(g, THREE, P.steel, 0.055, mx + 0.08, 0.72, 0.3);
        });
      }
      break;
    }
    case 'hdSmartLight': {
      _homeBox(g, THREE, P.marble, 1.8, 0.08, 0.6, 0, 0.5, 0);
      _homeBox(g, THREE, P.walnut, 1.7, 0.44, 0.5, 0, 0.24, 0);
      [-0.62, 0, 0.62].forEach(function (lx, li) {
        _homeCyl(g, THREE, P.brass, 0.02, 0.02, 0.72 - li * 0.12, lx, 1.15, 0, 8);
        _homeLampShade(g, THREE, P, lx, 0.82 - li * 0.1, 0, 0.17);
      });
      var panel = _homeBox(g, THREE, P.screen, 0.42, 0.3, 0.03, 0.55, 0.72, 0.26);
      _homeGlow(panel, 0.8);
      break;
    }
    case 'hdKitchenIsland': {
      _homeBox(g, THREE, P.cream, 2.85, 0.86, 0.82, 0, 0.43, 0);
      _homeBox(g, THREE, P.marble, 3.0, 0.07, 0.95, 0, 0.9, 0);
      for (i = 0; i < 3; i++) {
        x = -0.95 + i * 0.95;
        _homeBox(g, THREE, P.fabricTeal, 0.82, 0.66, 0.04, x, 0.42, 0.43);
        _homeBox(g, THREE, P.brass, 0.5, 0.03, 0.03, x, 0.72, 0.47);
      }
      _homeCyl(g, THREE, P.steel, 0.16, 0.16, 0.03, -0.85, 0.95, 0, 16);
      _homeCyl(g, THREE, P.steel, 0.13, 0.13, 0.03, -0.45, 0.95, 0.14, 16);
      _homeBox(g, THREE, P.black, 0.62, 0.03, 0.44, 0.55, 0.95, 0);
      _homeCyl(g, THREE, P.steel, 0.025, 0.025, 0.42, 1.18, 1.14, -0.2, 8);
      _homeBox(g, THREE, P.steel, 0.04, 0.04, 0.4, 1.18, 1.34, 0);
      [-0.7, 0, 0.7].forEach(function (sx) {
        _homeCyl(g, THREE, P.leather, 0.19, 0.19, 0.07, sx, 0.66, 0.78, 14);
        _homeCyl(g, THREE, P.steelDark, 0.03, 0.03, 0.62, sx, 0.32, 0.78, 8);
      });
      break;
    }
    case 'hdMassage': {
      _homeBox(g, THREE, P.leather, 0.82, 0.34, 0.95, 0, 0.34, 0.05);
      var back = _homeBox(g, THREE, P.leather, 0.82, 1.05, 0.26, 0, 0.82, -0.4);
      back.rotation.x = -0.22;
      _homeBox(g, THREE, P.cream, 0.5, 0.3, 0.14, 0, 1.18, -0.5);
      [-0.46, 0.46].forEach(function (ax) {
        _homeBox(g, THREE, P.walnutDeep, 0.14, 0.22, 0.8, ax, 0.62, 0.05);
      });
      var leg = _homeBox(g, THREE, P.leather, 0.72, 0.2, 0.55, 0, 0.3, 0.62);
      leg.rotation.x = 0.35;
      break;
    }
    case 'hdGolf': {
      _homeBox(g, THREE, P.leafDeep, 2.9, 0.06, 1.9, 0, 0.03, 0);
      _homeBox(g, THREE, P.black, 2.9, 2.2, 0.08, 0, 1.1, -0.92);
      var fairway = _homeBox(g, THREE,
        P.mat(0x1d5c3d, 0.6, 0, { emissive: 0x2e9e6b, emissiveIntensity: 0.55 }),
        2.7, 2.0, 0.03, 0, 1.1, -0.87);
      _homeGlow(fairway, 0.9);
      _homeCyl(g, THREE, P.paper, 0.045, 0.045, 0.045, 0.3, 0.1, 0.35, 10);
      var club = _homeCyl(g, THREE, P.steel, 0.015, 0.015, 1.05, -0.75, 0.55, 0.45, 8);
      club.rotation.z = 0.5;
      _homeBox(g, THREE, P.steelDark, 0.16, 0.07, 0.07, -1.0, 0.08, 0.45);
      break;
    }
    case 'hdTreadmill': {
      _homeBox(g, THREE, P.black, 1.85, 0.16, 0.72, 0, 0.12, 0);
      _homeBox(g, THREE, P.steelDark, 1.5, 0.04, 0.52, -0.08, 0.21, 0);
      [-0.3, 0.3].forEach(function (pz) {
        _homeCyl(g, THREE, P.steelDark, 0.035, 0.035, 1.05, 0.82, 0.68, pz, 8);
      });
      _homeBox(g, THREE, P.black, 0.12, 0.42, 0.78, 0.86, 1.32, 0);
      var dash = _homeBox(g, THREE, P.screen, 0.04, 0.32, 0.62, 0.8, 1.34, 0);
      _homeGlow(dash, 0.8);
      break;
    }
    case 'hdStrength': {
      _homeBox(g, THREE, P.black, 1.8, 0.1, 0.7, 0, 0.05, 0);
      [-0.8, 0.8].forEach(function (px) {
        _homeBox(g, THREE, P.steelDark, 0.09, 1.7, 0.09, px, 0.85, -0.24);
      });
      _homeBox(g, THREE, P.steelDark, 1.7, 0.08, 0.08, 0, 1.72, -0.24);
      _homeCyl(g, THREE, P.steel, 0.025, 0.025, 1.7, 0, 1.28, 0.05, 10)
        .rotation.z = Math.PI / 2;
      [-0.72, -0.58, 0.58, 0.72].forEach(function (px, pi) {
        _homeCyl(g, THREE, pi % 2 ? P.red : P.black, 0.21, 0.21, 0.07,
          px, 1.28, 0.05, 18).rotation.z = Math.PI / 2;
      });
      _homeBox(g, THREE, P.leather, 1.05, 0.1, 0.34, 0, 0.48, 0.12);
      break;
    }
    case 'hdPiano': {
      _homeBox(g, THREE, P.black, 1.45, 0.28, 1.55, 0, 0.72, -0.1);
      var lid = _homeBox(g, THREE, P.black, 1.4, 0.05, 1.45, -0.18, 1.12, -0.16);
      lid.rotation.z = 0.42;
      _homeBox(g, THREE, P.paper, 1.22, 0.05, 0.24, 0, 0.7, 0.78);
      for (i = 0; i < 12; i++) {
        _homeBox(g, THREE, P.black, 0.045, 0.03, 0.13,
          -0.52 + i * 0.095, 0.74, 0.82);
      }
      [[-0.62, 0.62], [0.62, 0.62], [0.45, -0.72]].forEach(function (p) {
        _homeCyl(g, THREE, P.black, 0.055, 0.045, 0.62, p[0], 0.31, p[1], 10);
      });
      _homeBox(g, THREE, P.black, 0.85, 0.09, 0.34, 0, 0.48, 1.02);
      _homeBox(g, THREE, P.leather, 0.8, 0.07, 0.3, 0, 0.55, 1.02);
      break;
    }
    case 'hdPainting': {
      _homeBox(g, THREE, P.walnutDeep, 1.9, 1.5, 0.1, 0, 1.25, -0.3);
      _homeBox(g, THREE, P.brass, 1.78, 1.38, 0.04, 0, 1.25, -0.24);
      _homeBox(g, THREE, P.mat(0x7fb2d9, 0.85), 1.62, 1.22, 0.03, 0, 1.25, -0.21);
      _homeBall(g, THREE, P.gold, 0.2, -0.45, 1.55, -0.18);
      var hill = _homeBox(g, THREE, P.leafDeep, 1.5, 0.42, 0.03, 0.05, 0.9, -0.18);
      hill.rotation.z = 0.12;
      _homeBox(g, THREE, P.walnut, 1.9, 0.5, 0.55, 0, 0.25, 0.05);
      _homePlantAt(g, THREE, P, 0.72, 0.08, 0.75);
      break;
    }
    case 'hdWine': case 'hdBar': {
      var ww = id === 'hdBar' ? 2.85 : 1.9;
      _homeBox(g, THREE, P.walnutDeep, ww, id === 'hdBar' ? 1.05 : 1.95,
        0.58, 0, (id === 'hdBar' ? 1.05 : 1.95) / 2, -0.1);
      var glassM = new THREE.MeshStandardMaterial({ color: 0xbfe3ff,
        roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.28,
        depthWrite: false });
      var pane = _homeBox(g, THREE, glassM, ww - 0.16,
        id === 'hdBar' ? 0.8 : 1.66, 0.03,
        0, (id === 'hdBar' ? 0.55 : 1.02), 0.22);
      pane.castShadow = false;
      var rows = id === 'hdBar' ? 2 : 4;
      for (var r = 0; r < rows; r++) {
        var ry = 0.32 + r * 0.42;
        _homeBox(g, THREE, P.oak, ww - 0.2, 0.04, 0.4, 0, ry, 0.02);
        for (i = 0; i < Math.floor(ww / 0.24); i++) {
          x = -ww / 2 + 0.24 + i * 0.24;
          _homeCyl(g, THREE, i % 3 ? P.leafDeep : P.red, 0.045, 0.045,
            0.3, x, ry + 0.17, 0.02, 8);
        }
      }
      if (id === 'hdBar') {
        _homeBox(g, THREE, P.marble, ww + 0.1, 0.06, 0.75, 0, 1.08, 0);
        [-0.85, 0, 0.85].forEach(function (sx) {
          _homeCyl(g, THREE, P.leather, 0.2, 0.2, 0.08, sx, 0.74, 0.62, 14);
          _homeCyl(g, THREE, P.brass, 0.03, 0.03, 0.7, sx, 0.36, 0.62, 8);
        });
      }
      break;
    }
    case 'hdSculpture': {
      _homeBox(g, THREE, P.marble, 0.62, 0.85, 0.62, 0, 0.43, 0);
      var body = _homeCyl(g, THREE, P.brass, 0.14, 0.24, 0.85, 0, 1.28, 0, 14);
      body.rotation.z = 0.14;
      _homeBall(g, THREE, P.brass, 0.17, 0.1, 1.82, 0);
      var arm = _homeCyl(g, THREE, P.brass, 0.045, 0.045, 0.62, 0.3, 1.45, 0, 8);
      arm.rotation.z = -0.9;
      break;
    }
    case 'hdTea': {
      _homeBox(g, THREE, P.walnut, 1.85, 0.09, 0.82, 0, 0.42, 0);
      [[-0.82, -0.32], [0.82, -0.32], [-0.82, 0.32], [0.82, 0.32]].forEach(
        function (p) { _homeBox(g, THREE, P.walnutDeep, 0.08, 0.4, 0.08, p[0], 0.2, p[1]); });
      _homeCyl(g, THREE, P.terra, 0.13, 0.16, 0.16, -0.35, 0.55, 0, 12);
      _homeBall(g, THREE, P.terra, 0.07, -0.35, 0.66, 0);
      [-0.02, 0.28, 0.58].forEach(function (cx) {
        _homeCyl(g, THREE, P.paper, 0.055, 0.04, 0.06, cx, 0.5, 0.14, 10);
      });
      _homeChair(g, THREE, P, -0.5, 0.72, Math.PI, P.linen);
      _homeChair(g, THREE, P, 0.5, -0.72, 0, P.linen);
      break;
    }
    case 'hdBookshelf': {
      _homeBox(g, THREE, P.walnut, 1.9, 2.15, 0.42, 0, 1.08, -0.2);
      var bookCols = [P.red, P.fabricBlue, P.fabricTeal, P.gold, P.cream];
      for (var sh = 0; sh < 4; sh++) {
        var sy = 0.32 + sh * 0.5;
        _homeBox(g, THREE, P.oakLight, 1.78, 0.045, 0.36, 0, sy, -0.16);
        for (i = 0; i < 9; i++) {
          if ((i + sh) % 7 === 6) continue;
          _homeBox(g, THREE, bookCols[(i + sh) % 5], 0.11,
            0.34 + ((i * 7 + sh) % 3) * 0.04, 0.26,
            -0.78 + i * 0.19, sy + 0.2, -0.16);
        }
      }
      _homeBox(g, THREE, P.walnut, 1.5, 0.07, 0.65, 0, 0.74, 0.42);
      _homeChair(g, THREE, P, 0, 0.95, Math.PI, P.leather);
      break;
    }
    case 'hdPool': {
      _homeBox(g, THREE, P.marble, 6.0, 0.42, 3.0, 0, 0.21, 0);
      var water = _homeBox(g, THREE, P.water, 5.6, 0.1, 2.6, 0, 0.44, 0);
      water.castShadow = false;
      _homeGlow(water, 0.7);
      for (i = 0; i < 4; i++) {
        _homeBox(g, THREE, P.oakLight, 0.5, 0.05, 2.7, -2.55 + i * 0.55, 0.46, 0);
      }
      [-2.2, 2.2].forEach(function (lx) {
        _homeBox(g, THREE, P.cream, 0.62, 0.12, 1.7, lx, 0.18, 1.95);
        var recline = _homeBox(g, THREE, P.cream, 0.62, 0.1, 0.8, lx, 0.42, 1.35);
        recline.rotation.x = -0.6;
        _homeCyl(g, THREE, P.walnutDeep, 0.035, 0.035, 1.9, lx + 0.55, 0.95, 1.9, 8);
        var umb = _homeCyl(g, THREE, P.fabricRust, 0.06, 0.95, 0.42,
          lx + 0.55, 1.95, 1.9, 10);
        umb.castShadow = true;
      });
      break;
    }
    case 'hdFirepit': {
      _homeCyl(g, THREE, P.steelDark, 0.52, 0.4, 0.42, 0, 0.28, 0, 18);
      var flame = _homeCyl(g, THREE,
        P.mat(0xff9a3c, 0.6, 0, { emissive: 0xff7a1a, emissiveIntensity: 1.6 }),
        0.1, 0.34, 0.55, 0, 0.72, 0, 12);
      flame.castShadow = false;
      _homeGlow(flame, 1.6);
      _homeBall(g, THREE, P.gold, 0.13, 0.08, 0.62, 0.05);
      for (i = 0; i < 4; i++) {
        var a = i * Math.PI / 2 + 0.4;
        _homeChair(g, THREE, P, Math.sin(a) * 0.82, Math.cos(a) * 0.82,
          a + Math.PI, P.fabricRust);
      }
      break;
    }
    case 'hdPergola': {
      [[-0.88, -0.88], [0.88, -0.88], [-0.88, 0.88], [0.88, 0.88]].forEach(
        function (p) { _homeBox(g, THREE, P.walnut, 0.13, 2.3, 0.13, p[0], 1.15, p[1]); });
      for (i = 0; i < 5; i++) {
        _homeBox(g, THREE, P.oak, 2.05, 0.07, 0.16, 0, 2.34, -0.85 + i * 0.43);
      }
      _homeBox(g, THREE, P.oak, 0.16, 0.07, 2.05, -0.88, 2.42, 0);
      _homeBox(g, THREE, P.oak, 0.16, 0.07, 2.05, 0.88, 2.42, 0);
      _homePlantAt(g, THREE, P, -0.7, 0.7, 1.05);
      _homeBox(g, THREE, P.linen, 1.15, 0.34, 0.6, 0.25, 0.32, 0.3);
      _homeBox(g, THREE, P.linen, 1.15, 0.5, 0.16, 0.25, 0.68, 0.02);
      break;
    }
    case 'hdPlantWall': {
      _homeBox(g, THREE, P.walnutDeep, 2.9, 2.0, 0.24, 0, 1.0, -0.28);
      for (var py = 0; py < 4; py++) {
        for (var px = 0; px < 6; px++) {
          var leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 0),
            (px + py) % 3 === 0 ? P.leaf2
              : (px + py) % 3 === 1 ? P.leaf1 : P.leafDeep);
          leaf.position.set(-1.22 + px * 0.49, 0.35 + py * 0.46,
            -0.08 + ((px * 7 + py) % 3) * 0.05);
          leaf.scale.y = 1.15;
          leaf.castShadow = true;
          g.add(leaf);
        }
      }
      _homeBox(g, THREE, P.terra, 2.9, 0.3, 0.5, 0, 0.15, -0.05);
      break;
    }
    case 'hdBbq': {
      _homeBox(g, THREE, P.steelDark, 1.5, 0.72, 0.66, -0.15, 0.44, 0);
      _homeBox(g, THREE, P.black, 1.35, 0.08, 0.56, -0.15, 0.84, 0);
      for (i = 0; i < 5; i++) {
        _homeBox(g, THREE, P.steel, 1.25, 0.025, 0.045, -0.15, 0.9, -0.2 + i * 0.1);
      }
      var coals = _homeBox(g, THREE,
        P.mat(0xff7a3c, 0.8, 0, { emissive: 0xd94f04, emissiveIntensity: 0.9 }),
        1.15, 0.04, 0.4, -0.15, 0.87, 0);
      _homeGlow(coals, 1);
      _homeBox(g, THREE, P.oak, 0.55, 0.05, 0.6, 0.72, 0.78, 0);
      _homeCyl(g, THREE, P.paper, 0.16, 0.16, 0.03, 0.72, 0.83, 0, 14);
      break;
    }
    case 'hdBilliards': {
      _homeBox(g, THREE, P.walnutDeep, 2.85, 0.24, 1.7, 0, 0.72, 0);
      _homeBox(g, THREE, P.felt, 2.6, 0.07, 1.45, 0, 0.87, 0);
      [[-1.28, -0.72], [1.28, -0.72], [-1.28, 0.72], [1.28, 0.72]].forEach(
        function (p) {
          _homeBox(g, THREE, P.walnutDeep, 0.16, 0.62, 0.16, p[0], 0.31, p[1]);
          _homeCyl(g, THREE, P.black, 0.09, 0.09, 0.05, p[0], 0.92, p[1], 12);
        });
      _homeCyl(g, THREE, P.black, 0.09, 0.09, 0.05, 0, 0.92, -0.72, 12);
      _homeCyl(g, THREE, P.black, 0.09, 0.09, 0.05, 0, 0.92, 0.72, 12);
      var ballCols = [P.paper, P.red, P.gold, P.fabricBlue, P.black];
      ballCols.forEach(function (bc, bi) {
        _homeBall(g, THREE, bc, 0.055,
          0.45 + (bi % 3) * 0.13, 0.96, (bi - 2) * 0.09);
      });
      var cue = _homeCyl(g, THREE, P.oakLight, 0.016, 0.022, 1.45, -0.55, 0.98, 0.25, 8);
      cue.rotation.z = Math.PI / 2 - 0.12;
      cue.rotation.y = 0.35;
      [-0.7, 0, 0.7].forEach(function (lx) {
        _homeCyl(g, THREE, P.brass, 0.015, 0.015, 0.85, lx, 2.0, 0, 8);
        _homeLampShade(g, THREE, P, lx, 1.55, 0, 0.2);
      });
      break;
    }
    case 'hdGameTable': {
      _homeBox(g, THREE, P.walnut, 1.55, 0.09, 1.55, 0, 0.74, 0);
      _homeBox(g, THREE, P.felt, 1.3, 0.04, 1.3, 0, 0.8, 0);
      [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]].forEach(
        function (p) { _homeBox(g, THREE, P.walnutDeep, 0.1, 0.72, 0.1, p[0], 0.36, p[1]); });
      for (i = 0; i < 4; i++) {
        var ga = i * Math.PI / 2;
        _homeChair(g, THREE, P, Math.sin(ga) * 1.02, Math.cos(ga) * 1.02,
          ga + Math.PI, P.leather);
      }
      _homeBox(g, THREE, P.paper, 0.3, 0.03, 0.42, 0, 0.84, 0, 0.4);
      _homeCyl(g, THREE, P.red, 0.09, 0.09, 0.05, 0.35, 0.85, -0.3, 12);
      _homeCyl(g, THREE, P.gold, 0.09, 0.09, 0.05, -0.35, 0.85, 0.3, 12);
      break;
    }
    case 'hdDj': {
      _homeBox(g, THREE, P.black, 1.85, 0.95, 0.62, 0, 0.48, 0);
      var front = _homeBox(g, THREE,
        P.mat(0x2a1a4a, 0.5, 0, { emissive: 0x7a3cff, emissiveIntensity: 0.8 }),
        1.7, 0.6, 0.04, 0, 0.48, 0.33);
      _homeGlow(front, 1);
      [-0.48, 0.48].forEach(function (dx) {
        _homeCyl(g, THREE, P.steelDark, 0.3, 0.3, 0.05, dx, 1.0, 0, 20);
        _homeCyl(g, THREE, P.black, 0.1, 0.1, 0.06, dx, 1.01, 0, 14);
      });
      [-0.82, 0.82].forEach(function (sx) {
        _homeBox(g, THREE, P.black, 0.3, 0.62, 0.32, sx, 1.28, -0.05);
        var cone = _homeCyl(g, THREE, P.fabricBlue, 0.1, 0.1, 0.04, sx, 1.32, 0.13, 14);
        cone.rotation.x = Math.PI / 2;
      });
      break;
    }
    default: {
      _homeBox(g, THREE, P.oak, 0.9, 0.6, 0.9, 0, 0.3, 0);
      break;
    }
  }
  return g;
}

/* ================= 建模：房子与窗外城市 =================
 * 等轴鸟瞰的整层住宅：原木地板、分区地面、里侧与左侧落地
 * 玻璃看城市楼群，前排与右排是楼板立面，像把房子切开看。
 * 城市窗格程序画，夜里亮起来；不贴实景图。 */
function _homeCityTexture(THREE, seed) {
  try {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#5d7488'; ctx.fillRect(0, 0, 128, 256);
    for (var y = 0; y < 16; y++) {
      for (var x = 0; x < 6; x++) {
        var lit = ((x * 31 + y * 17 + seed * 13) % 5) !== 0;
        ctx.fillStyle = lit ? 'rgba(255,214,140,.95)' : 'rgba(52,74,96,.92)';
        ctx.fillRect(6 + x * 21, 6 + y * 16, 15, 10);
      }
    }
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace && 'colorSpace' in tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  } catch (e) { return null; }
}
function _homeBuildRoom(THREE, plan) {
  var P = _homePalette(THREE);
  var g = new THREE.Group();
  var cols = plan.cols, rows = plan.rows;
  var floor = _homeBox(g, THREE, P.mat(0xe2b98a, 0.68), cols, 0.3, rows, 0, -0.15, 0);
  floor.castShadow = false;
  for (var fx = -cols / 2 + 1; fx < cols / 2; fx += 1) {
    var seam = _homeBox(g, THREE, P.mat(0xcda06e, 0.8), 0.025, 0.012, rows, fx, 0.006, 0);
    seam.castShadow = false;
  }
  var zoneColors = {
    master: 0x8a6db8, second: 0x6db8a8, wardrobe: 0xc9a24e,
    study: 0x4a86a8, fitness: 0x53b7a1, living: 0xd4ab52,
    dining: 0xe08a4e, kitchen: 0x9aa5ad, entry: 0x22785a,
    terrace: 0x2fb9d8, billiards: 0x1e7a4c, media: 0x7a3cff,
  };
  plan.zones.forEach(function (zn) {
    var inlay = new THREE.Mesh(
      new THREE.PlaneGeometry(zn.w - 0.1, zn.d - 0.1),
      new THREE.MeshStandardMaterial({
        color: zoneColors[zn.id] || 0x999999, roughness: 0.92,
        transparent: true, opacity: zn.id === 'terrace' ? 0.16 : 0.1 }));
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.set(zn.x + zn.w / 2 - cols / 2, 0.012,
      zn.z + zn.d / 2 - rows / 2);
    inlay.receiveShadow = true;
    g.add(inlay);
    /* 分区描边：黄铜细线把每个房间轻轻勾出来 */
    var trimM = P.mat(0xb08a3e, 0.5, 0.6);
    var cx = zn.x + zn.w / 2 - cols / 2, cz = zn.z + zn.d / 2 - rows / 2;
    [[zn.w, 0.045, cx, cz - zn.d / 2 + 0.03],
     [zn.w, 0.045, cx, cz + zn.d / 2 - 0.03]].forEach(function (s) {
      var t = _homeBox(g, THREE, trimM, s[0], 0.02, s[1], s[2], 0.014, s[3]);
      t.castShadow = false;
    });
    [[0.045, zn.d, cx - zn.w / 2 + 0.03, cz],
     [0.045, zn.d, cx + zn.w / 2 - 0.03, cz]].forEach(function (s) {
      var t = _homeBox(g, THREE, trimM, s[0], 0.02, s[1], s[2], 0.014, s[3]);
      t.castShadow = false;
    });
  });
  /* 落地玻璃：后墙与左墙整面，窗外看城市 */
  var glassM = new THREE.MeshStandardMaterial({ color: 0xcfe9f7,
    roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.15,
    depthWrite: false, emissive: 0x9fd3ee, emissiveIntensity: 0.1 });
  var mullionM = P.mat(0x6b7d8a, 0.35, 0.7);
  function curtain(x, z, w, ry) {
    var pane = _homeBox(g, THREE, glassM, w, 3.3, 0.05, x, 1.65, z, ry);
    pane.castShadow = false; pane.receiveShadow = false;
    var n = Math.max(2, Math.round(w / 2));
    for (var i = 0; i <= n; i++) {
      var off = -w / 2 + (w / n) * i;
      _homeBox(g, THREE, mullionM, ry ? 0.09 : 0.07, 3.3, ry ? 0.07 : 0.09,
        x + (ry ? 0 : off), 1.65, z + (ry ? off : 0));
    }
    [0.06, 1.65, 3.24].forEach(function (yy) {
      _homeBox(g, THREE, mullionM, ry ? 0.09 : w, 0.07, ry ? w : 0.09,
        x, yy, z);
    });
  }
  curtain(0, -rows / 2 - 0.1, cols, 0);
  curtain(-cols / 2 - 0.1, 0, rows, Math.PI / 2);
  /* 窗外城市楼群：位置写死，同一套房每次看出去一样 */
  var cityMats = [0, 1, 2].map(function (seed) {
    var tex = _homeCityTexture(THREE, seed);
    return tex
      ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85,
          emissive: 0xffd68c, emissiveMap: tex, emissiveIntensity: 0.12 })
      : P.mat(0x7d94a8, 0.85);
  });
  var cityTones = [0x8fa8bc, 0xa8b8c4, 0x7d94a8, 0xb8ac9c, 0x94a8b4];
  function tower(x, z, w, d, h, seed) {
    var t = _homeBox(g, THREE, cityMats[seed % 3], w, h, d, x, h / 2 - 7, z);
    t.castShadow = false; t.receiveShadow = false;
    var cap = _homeBox(g, THREE, P.mat(cityTones[seed % cityTones.length], 0.9),
      w + 0.15, 0.25, d + 0.15, x, h - 6.9, z);
    cap.castShadow = false; cap.receiveShadow = false;
  }
  for (var ti = 0; ti < 10; ti++) {
    tower(-cols / 2 - 9 - (ti % 3) * 5.5, -rows / 2 + ti * (rows / 9),
      3 + (ti % 3), 3.2, 9 + ((ti * 37) % 10), ti);
    tower(-cols / 2 + ti * (cols / 9), -rows / 2 - 9 - (ti % 2) * 6,
      3.4, 3 + (ti % 3), 10 + ((ti * 53) % 11), ti + 3);
  }
  /* 江面（公寓与大平层看江）：左侧一片水光 */
  if (plan.tierId === 'apartment' || plan.tierId === 'flat') {
    var river = new THREE.Mesh(new THREE.PlaneGeometry(16, rows + 22),
      new THREE.MeshStandardMaterial({ color: 0x2e8bb8, roughness: 0.15,
        metalness: 0.1, transparent: true, opacity: 0.85,
        emissive: 0x1a5c7d, emissiveIntensity: 0.3 }));
    river.rotation.x = -Math.PI / 2;
    river.position.set(-cols / 2 - 13, -6.4, 0);
    g.add(river);
    g.userData.riverMat = river.material;
  }
  /* 楼板立面：前排与右排往下是幕墙，整层悬在高处；
   * 别墅是独栋，换成草坪与院墙的样子。 */
  if (plan.tierId === 'villa') {
    var lawn = _homeBox(g, THREE, P.mat(0x4da35e, 0.95),
      cols + 7, 0.24, rows + 7, 0, -0.42, 0);
    lawn.castShadow = false;
    for (var gi = 0; gi < 9; gi++) {
      _homePlantAt(g, THREE, P, -cols / 2 + gi * (cols / 8), rows / 2 + 2.2, 1.5);
      _homePlantAt(g, THREE, P, cols / 2 + 2.2, -rows / 2 + gi * (rows / 8), 1.3);
    }
  } else {
    var slabM = P.mat(0xd8d2c6, 0.8);
    _homeBox(g, THREE, slabM, cols + 0.5, 0.45, 0.5, 0, -0.42, rows / 2 + 0.1);
    _homeBox(g, THREE, slabM, 0.5, 0.45, rows + 0.5, cols / 2 + 0.1, -0.42, 0);
    var facadeF = _homeBox(g, THREE, cityMats[1], cols, 3.4, 0.18,
      0, -2.35, rows / 2 + 0.12);
    facadeF.castShadow = false; facadeF.receiveShadow = false;
    var facadeR = _homeBox(g, THREE, cityMats[2], 0.18, 3.4, rows,
      cols / 2 + 0.12, -2.35, 0);
    facadeR.castShadow = false; facadeR.receiveShadow = false;
  }
  /* 露台栏杆：前排玻璃栏杆，站在露台边看城市 */
  var terrace = null;
  plan.zones.forEach(function (zn) { if (zn.id === 'terrace') terrace = zn; });
  if (terrace && plan.tierId !== 'apartment') {
    var railM = new THREE.MeshStandardMaterial({ color: 0xbfe3ff,
      roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.3,
      depthWrite: false });
    var rx = terrace.x + terrace.w / 2 - cols / 2;
    var rail = _homeBox(g, THREE, railM, terrace.w, 0.95, 0.05,
      rx, 0.48, rows / 2 - 0.04);
    rail.castShadow = false;
    _homeBox(g, THREE, P.brass, terrace.w, 0.06, 0.09, rx, 0.99, rows / 2 - 0.04);
  }
  g.userData.cityMats = cityMats;
  g.userData.glassMat = glassM;
  return g;
}
var _homeThumbCache = Object.create(null);
function _homeBuildScene(THREE, stage, S, hooks) {
  hooks = hooks || {};
  var plan = S.plan;
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if (THREE.SRGBColorSpace && 'outputColorSpace' in renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  if (THREE.ACESFilmicToneMapping != null) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
  }
  stage.appendChild(renderer.domElement);
  var el = renderer.domElement;
  el.style.position = 'absolute'; el.style.inset = '0';
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd2f2);
  scene.fog = new THREE.Fog(0xbfe2f6, 65, 150);
  var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 180);
  var camRadius = Math.max(plan.cols, plan.rows) * 0.95;
  var cam = { theta: 0.55, phi: 0.88, radius: camRadius, tx: 0, ty: 0, tz: 0.5 };
  function applyCam() {
    var sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
    camera.position.set(
      cam.tx + cam.radius * sp * Math.sin(cam.theta),
      Math.max(1.4, (cam.ty || 0) + cam.radius * cp),
      cam.tz + cam.radius * sp * Math.cos(cam.theta));
    camera.lookAt(cam.tx, cam.ty || 0, cam.tz);
  }
  var hemi = new THREE.HemisphereLight(0xeaf6ff, 0xa8845c, 1.1);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff1d6, 2.3);
  sun.position.set(-14, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  var half = Math.max(plan.cols, plan.rows) / 2 + 4;
  sun.shadow.camera.left = -half; sun.shadow.camera.right = half;
  sun.shadow.camera.top = half; sun.shadow.camera.bottom = -half;
  sun.shadow.camera.near = 4; sun.shadow.camera.far = 70;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
  scene.add(sun);
  var fill = new THREE.DirectionalLight(0xcfe9ff, 0.6);
  fill.position.set(12, 12, -8);
  scene.add(fill);
  var warmLights = [];
  [[-plan.cols / 4, 0], [plan.cols / 4, -plan.rows / 5],
   [0, plan.rows / 4]].forEach(function (p) {
    var warm = new THREE.PointLight(0xffd9a0, 10, 18, 2);
    warm.position.set(p[0], 2.9, p[1]);
    scene.add(warm);
    warmLights.push(warm);
  });
  var room = _homeBuildRoom(THREE, plan);
  scene.add(room);
  var furniture = new THREE.Group(); scene.add(furniture);
  var peopleGroup = new THREE.Group(); scene.add(peopleGroup);
  /* v3.48 楼外看看：整栋楼外观组，进楼外才建、回屋里收起；
   * 只呈现不另造账，摆法价钱都不动。 */
  var exteriorGroup = null, exteriorOn = false;
  var peopleAnim = [];
  var ghost = null, selBox = null;
  var disposed = false, rafId = null, idleTimer = null;
  function safeDispose(fn) { try { fn(); } catch (e) {} }
  function disposeObj(o) {
    if (!o) return;
    o.traverse(function (n) {
      if (n.geometry) safeDispose(function () { n.geometry.dispose(); });
      if (n.material) {
        (Array.isArray(n.material) ? n.material : [n.material]).forEach(
          function (m) {
            ['map', 'bumpMap', 'emissiveMap'].forEach(function (k) {
              if (m[k]) safeDispose(function () { m[k].dispose(); });
            });
            safeDispose(function () { m.dispose(); });
          });
      }
    });
  }
  function clearGroup(gr) {
    while (gr.children.length) {
      var c = gr.children[0];
      gr.remove(c);
      disposeObj(c);
    }
  }
  function cellCenter(item) {
    var f = _homeFoot(item);
    return {
      x: item.x + f.w / 2 - plan.cols / 2,
      z: item.z + f.d / 2 - plan.rows / 2,
    };
  }
  /* 昼夜时段：只换光线、城市灯火与家里灯的亮度，摆法不动 */
  function setTimeOfDay(timeId) {
    var t = homeDecorTimeOf(timeId);
    S.timeId = t.id;
    scene.background = new THREE.Color(t.bg);
    scene.fog = new THREE.Fog(t.fog, 65, 150);
    hemi.intensity = t.hemi;
    sun.intensity = t.sun;
    sun.color = new THREE.Color(t.sunColor);
    sun.position.set(t.sunPos[0], t.sunPos[1], t.sunPos[2]);
    fill.intensity = t.fill;
    warmLights.forEach(function (w) { w.intensity = t.warm; });
    if (renderer.toneMappingExposure != null) {
      renderer.toneMappingExposure = t.exposure;
    }
    (room.userData.cityMats || []).forEach(function (m) {
      if (m.emissiveIntensity != null) m.emissiveIntensity = t.cityGlow;
    });
    if (room.userData.glassMat) {
      room.userData.glassMat.emissiveIntensity =
        t.id === 'night' ? 0.03 : 0.1;
      room.userData.glassMat.opacity = t.id === 'night' ? 0.08 : 0.15;
    }
    if (room.userData.riverMat) {
      room.userData.riverMat.emissiveIntensity =
        t.id === 'night' ? 0.55 : 0.3;
    }
    furniture.traverse(function (n) {
      if (n.isMesh && n.userData.homeGlow && n.material &&
          n.material.emissiveIntensity != null) {
        var base = n.userData.homeGlowBase != null
          ? n.userData.homeGlowBase : 1;
        n.material.emissiveIntensity = base * t.lamp *
          (n.userData.homeGlow || 1);
      }
    });
    buildPeople();
    requestRender();
    return t;
  }
  /* 家里的人：家人、管家、客人在客厅餐厅露台活动；
   * 点选家具时不挡手（点选只认家具那一层）。 */
  function buildPeople() {
    clearGroup(peopleGroup);
    peopleAnim = [];
    var M = (typeof Decor3DModels !== 'undefined') ? Decor3DModels : null;
    homeDecorPeoplePlan(S.items, plan, S.timeId).forEach(function (p) {
      var person = null;
      if (M && typeof M.buildPerson === 'function') {
        var look = {};
        Object.keys(p).forEach(function (k) { look[k] = p[k]; });
        look.role = 'customer';
        try { person = M.buildPerson(THREE, look); } catch (e) { person = null; }
      }
      if (!person || !person.isObject3D) {
        var P = _homePalette(THREE);
        person = new THREE.Group();
        _homeCyl(person, THREE, P.fabricBlue, 0.17, 0.21, 0.85,
          0, p.pose === 'sit' ? 0.85 : 1.05, 0, 10);
        var head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10),
          P.mat(0xf2c9a4, 0.65));
        head.position.y = p.pose === 'sit' ? 1.45 : 1.68;
        person.add(head);
      }
      person.position.set(p.x, 0, p.z);
      person.rotation.y = p.rotY;
      person.traverse(function (n) {
        if (n.isMesh && n.castShadow !== false) {
          n.castShadow = true; n.receiveShadow = true;
        }
      });
      peopleGroup.add(person);
      peopleAnim.push({
        g: person,
        parts: (person.userData && person.userData.parts) || null,
        phase: (person.userData && typeof person.userData.phase === 'number')
          ? person.userData.phase : (p.variant || 0) * 0.7,
        pose: p.pose, hold: p.hold || null,
      });
    });
  }
  function updatePeople(t) {
    for (var i = 0; i < peopleAnim.length; i++) {
      var a = peopleAnim[i], pt = a.parts;
      var breathe = Math.sin(t * 1.6 + a.phase);
      a.g.position.y = breathe * (a.pose === 'sit' ? 0.004 : 0.009);
      if (!pt) continue;
      if (pt.head) {
        pt.head.rotation.y = Math.sin(t * 0.45 + a.phase * 1.7) * 0.2;
        pt.head.rotation.x = Math.sin(t * 0.8 + a.phase) * 0.04 +
          (a.pose === 'sit' ? 0.06 : 0);
      }
      if (pt.armL) {
        pt.armL.rotation.x = pt.armLx +
          Math.sin(t * 1.1 + a.phase) * 0.035;
      }
      if (pt.armR) {
        pt.armR.rotation.x = pt.armRx +
          Math.sin(t * 1.1 + a.phase + 1.3) * 0.035;
      }
    }
  }
  function rebuild() {
    clearGroup(furniture);
    S.items.forEach(function (item) {
      var c = _homeById[item.id];
      if (!c) return;
      var piece = _homeBuildPiece(THREE, c);
      var ctr = cellCenter(item);
      piece.position.set(ctr.x, 0, ctr.z);
      piece.rotation.y = -((item.rot || 0) * Math.PI / 180);
      piece.traverse(function (n) { n.userData.homeUid = item.uid; });
      furniture.add(piece);
    });
    setTimeOfDay(S.timeId);
    refreshSelection();
    updateGhost();
    requestRender();
  }
  function refreshSelection() {
    if (selBox) { scene.remove(selBox); disposeObj(selBox); selBox = null; }
    var it = null;
    S.items.forEach(function (x) {
      if (String(x.uid) === String(S.selectedUid)) it = x;
    });
    if (!it) { requestRender(); return; }
    var f = _homeFoot(it), ctr = cellCenter(it);
    selBox = new THREE.Mesh(
      new THREE.BoxGeometry(f.w + 0.12, 0.06, f.d + 0.12),
      new THREE.MeshBasicMaterial({ color: 0x35c4e8, transparent: true,
        opacity: 0.5 }));
    selBox.position.set(ctr.x, 0.04, ctr.z);
    scene.add(selBox);
    if (hooks.onSelMoved) hooks.onSelMoved();
    requestRender();
  }
  function ghostOkAt(cell) {
    if (!cell || !S.placingId) return false;
    var cand = { uid: '__ghost', id: S.placingId, x: cell.x, z: cell.z,
      rot: S.placingRot };
    return homeDecorValidate(S.items.concat([cand]), plan).ok;
  }
  function updateGhost() {
    if (ghost) { scene.remove(ghost); disposeObj(ghost); ghost = null; }
    if (!S.placingId || !S.ghostCell) { requestRender(); return; }
    var c = _homeById[S.placingId];
    ghost = _homeBuildPiece(THREE, c);
    var cand = { id: S.placingId, x: S.ghostCell.x, z: S.ghostCell.z,
      rot: S.placingRot };
    var ctr = cellCenter(cand);
    ghost.position.set(ctr.x, 0.02, ctr.z);
    ghost.rotation.y = -((S.placingRot || 0) * Math.PI / 180);
    var ok = ghostOkAt(S.ghostCell);
    S.ghostOk = ok;
    ghost.traverse(function (n) {
      if (n.isMesh) {
        n.material = new THREE.MeshBasicMaterial({
          color: ok ? 0x35e0a1 : 0xff7a6b, transparent: true, opacity: 0.45 });
        n.castShadow = false;
      }
    });
    scene.add(ghost);
    requestRender();
  }
  function projectToScreen(wx, wz) {
    var v = new THREE.Vector3(wx, 1.2, wz);
    v.project(camera);
    var r = el.getBoundingClientRect();
    return { x: (v.x * 0.5 + 0.5) * r.width, y: (-v.y * 0.5 + 0.5) * r.height };
  }
  /* 缩略图：借同一块画布离屏渲一张家具小图，逐件排队画，
   * 每画完一张先把家里画面恢复出来，主场景不黑屏。 */
  var thumbQueue = [], thumbBusy = false;
  function makeThumbs(onProgress) {
    if (thumbBusy) return;
    thumbQueue = HOMEDECOR_CATALOG.filter(function (c) {
      return !_homeThumbCache[c.id];
    });
    if (!thumbQueue.length) return;
    thumbBusy = true;
    var tScene = new THREE.Scene();
    tScene.background = new THREE.Color(0x2a4f73);
    tScene.add(new THREE.HemisphereLight(0xdff2ff, 0x8a6d4f, 1.1));
    var tSun = new THREE.DirectionalLight(0xfff1d6, 2);
    tSun.position.set(4, 7, 5);
    tScene.add(tSun);
    var tCam = new THREE.PerspectiveCamera(36, 1.35, 0.1, 60);
    function restoreMain() {
      try {
        renderer.setSize(stage.clientWidth || 800, stage.clientHeight || 600);
        camera.aspect = (stage.clientWidth || 800) / (stage.clientHeight || 600);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      } catch (e) {}
    }
    function step() {
      if (disposed || !thumbQueue.length) {
        thumbBusy = false;
        safeDispose(function () { disposeObj(tScene); });
        if (!disposed) { restoreMain(); resize(); }
        return;
      }
      var c = thumbQueue.shift();
      var piece = _homeBuildPiece(THREE, c);
      tScene.add(piece);
      var dist = Math.max(c.w, c.d) * 1.9 + 2.4;
      tCam.position.set(dist * 0.72, dist * 0.62, dist * 0.85);
      tCam.lookAt(0, 0.55, 0);
      try {
        renderer.setSize(270, 200);
        renderer.render(tScene, tCam);
        _homeThumbCache[c.id] = el.toDataURL('image/png');
      } catch (e) {}
      tScene.remove(piece);
      disposeObj(piece);
      if (onProgress) onProgress();
      restoreMain();
      setTimeout(step, 30);
    }
    try { renderer.render(scene, camera); } catch (e) {}
    setTimeout(step, 30);
  }
  /* 指针：左键拖转视角、右键/中键拖挪视角、滚轮缩放、
   * 点地面放家具、点家具选中。 */
  var ray = new THREE.Raycaster();
  var groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pointerCell(e) {
    var r = el.getBoundingClientRect();
    var nd = new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(nd, camera);
    var pt = new THREE.Vector3();
    if (!ray.ray.intersectPlane(groundPlane, pt)) return null;
    var cx = Math.floor(pt.x + plan.cols / 2);
    var cz = Math.floor(pt.z + plan.rows / 2);
    if (S.placingId) {
      var f = _homeFoot({ id: S.placingId, rot: S.placingRot });
      cx = Math.min(cx, plan.cols - f.w);
      cz = Math.min(cz, plan.rows - f.d);
      cx = Math.max(0, cx); cz = Math.max(0, cz);
    }
    return { x: cx, z: cz };
  }
  function pickUid(e) {
    var r = el.getBoundingClientRect();
    var nd = new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(nd, camera);
    var hits = ray.intersectObjects(furniture.children, true);
    for (var i = 0; i < hits.length; i++) {
      var uid = hits[i].object.userData && hits[i].object.userData.homeUid;
      if (uid != null) return uid;
    }
    return null;
  }
  var drag = null;
  el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  el.addEventListener('pointerdown', function (e) {
    drag = { x: e.clientX, y: e.clientY, button: e.button, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
  });
  el.addEventListener('pointermove', function (e) {
    if (S.placingId && !drag) {
      var cell = pointerCell(e);
      if (cell && (!S.ghostCell || cell.x !== S.ghostCell.x ||
          cell.z !== S.ghostCell.z)) {
        S.ghostCell = cell;
        updateGhost();
      }
    }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    if (!drag.moved) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.button === 2 || drag.button === 1 || e.shiftKey) {
      var scale = cam.radius / 420;
      var sin = Math.sin(cam.theta), cos = Math.cos(cam.theta);
      cam.tx -= (dx * cos - dy * sin) * scale;
      cam.tz += (dx * sin + dy * cos) * scale;
      cam.tx = _homeClamp(cam.tx, -plan.cols / 2, plan.cols / 2);
      cam.tz = _homeClamp(cam.tz, -plan.rows / 2, plan.rows / 2);
    } else {
      cam.theta -= dx * 0.005;
      cam.phi = _homeClamp(cam.phi - dy * 0.004, 0.14, 1.35);
    }
    applyCam();
    if (hooks.onSelMoved) hooks.onSelMoved();
    requestRender();
  });
  function endPointer(e) {
    if (!drag) return;
    var wasClick = !drag.moved && drag.button === 0;
    drag = null;
    if (!wasClick) return;
    if (exteriorOn) return;
    if (S.placingId) {
      var cell = pointerCell(e);
      if (cell && hooks.onPlace) hooks.onPlace(cell);
      return;
    }
    var uid = pickUid(e);
    if (hooks.onPick) hooks.onPick(uid);
  }
  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', function () { drag = null; });
  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    cam.radius = _homeClamp(cam.radius * (e.deltaY > 0 ? 1.1 : 0.9),
      7, exteriorOn ? 120 : camRadius * 1.7);
    applyCam();
    if (hooks.onSelMoved) hooks.onSelMoved();
    requestRender();
  }, { passive: false });
  function setExterior(state, spec) {
    var want = !!(state && state.view === 'exterior' &&
      typeof property348Build === 'function');
    if (exteriorGroup) {
      scene.remove(exteriorGroup);
      if (typeof property348Dispose === 'function') {
        try { property348Dispose(exteriorGroup); } catch (e) { disposeObj(exteriorGroup); }
      } else disposeObj(exteriorGroup);
      exteriorGroup = null;
    }
    exteriorOn = want;
    room.visible = !want;
    furniture.visible = !want;
    peopleGroup.visible = !want;
    if (want) {
      exteriorGroup = property348Build(THREE, spec, state);
      scene.add(exteriorGroup);
      var c = (typeof property348CamOf === 'function')
        ? property348CamOf(state, spec) : null;
      if (c) {
        cam.theta = c.theta; cam.phi = c.phi; cam.radius = c.radius * 1.9; /* 退远些把整栋楼收进画面 */
        cam.tx = c.tx || 0; cam.ty = c.ty || 0; cam.tz = c.tz || 0;
      }
    } else {
      cam.theta = 0.55; cam.phi = 0.88; cam.radius = camRadius;
      cam.tx = 0; cam.ty = 0; cam.tz = 0.5;
    }
    applyCam();
    requestRender();
    return want;
  }
  function resize() {
    if (disposed || thumbBusy) return;
    var w = stage.clientWidth || 800, h = stage.clientHeight || 600;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    requestRender();
  }
  var ro = (typeof ResizeObserver !== 'undefined')
    ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(stage);
  window.addEventListener('resize', resize);
  var reduceMotion = false;
  try {
    reduceMotion = !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {}
  var idleMs = 62;
  function renderOnce() {
    rafId = null;
    if (disposed || thumbBusy) return;
    var t0 = performance.now();
    if (!reduceMotion) updatePeople(t0 / 1000);
    renderer.render(scene, camera);
    var costMs = performance.now() - t0;
    if (costMs > 34) idleMs = Math.min(250, idleMs + 31);
    else if (costMs < 16 && idleMs > 62) idleMs = Math.max(62, idleMs - 16);
    if (hooks.onSelMoved) hooks.onSelMoved();
    if (S.roam) {
      cam.theta += 0.0032;
      applyCam();
      rafId = requestAnimationFrame(renderOnce);
    }
  }
  function requestRender() {
    if (disposed || rafId != null || thumbBusy) return;
    rafId = requestAnimationFrame(renderOnce);
  }
  function idleTick() {
    idleTimer = null;
    if (disposed || reduceMotion) return;
    if (!document.hidden && peopleAnim.length && !S.roam) requestRender();
    idleTimer = setTimeout(idleTick, idleMs);
  }
  applyCam();
  resize();
  rebuild();
  if (!reduceMotion) idleTimer = setTimeout(idleTick, idleMs);
  return {
    rebuild: rebuild,
    refreshSelection: refreshSelection,
    updateGhost: updateGhost,
    makeThumbs: makeThumbs,
    projectToScreen: projectToScreen,
    cellCenterOf: function (item) { return cellCenter(item); },
    setTimeOfDay: setTimeOfDay,
    viewIso: function () {
      cam.theta = 0.55; cam.phi = 0.88; cam.radius = camRadius;
      cam.tx = 0; cam.ty = 0; cam.tz = 0.5; applyCam(); requestRender();
    },
    viewTop: function () {
      cam.theta = 0; cam.phi = 0.14; cam.radius = camRadius + 2;
      cam.tx = 0; cam.ty = 0; cam.tz = 0; applyCam(); requestRender();
    },
    setExterior: setExterior,
    setRoam: function (on) { if (on) requestRender(); },
    dispose: function () {
      disposed = true;
      S.roam = false;
      peopleAnim = [];
      if (rafId != null) cancelAnimationFrame(rafId);
      if (idleTimer != null) clearTimeout(idleTimer);
      if (ro) safeDispose(function () { ro.disconnect(); });
      window.removeEventListener('resize', resize);
      safeDispose(function () { clearGroup(furniture); });
      safeDispose(function () { clearGroup(peopleGroup); });
      if (selBox) safeDispose(function () { disposeObj(selBox); });
      if (ghost) safeDispose(function () { disposeObj(ghost); });
      safeDispose(function () { disposeObj(room); });
      if (exteriorGroup) safeDispose(function () {
        if (typeof property348Dispose === 'function') property348Dispose(exteriorGroup);
        else disposeObj(exteriorGroup);
      });
      if (sun.shadow && sun.shadow.map) {
        safeDispose(function () { sun.shadow.map.dispose(); });
        sun.shadow.map = null;
      }
      safeDispose(function () { renderer.dispose(); });
      safeDispose(function () {
        if (renderer.forceContextLoss) renderer.forceContextLoss();
      });
      if (el.parentNode) el.parentNode.removeChild(el);
    },
  };
}

/* ================= 界面：进屋装修 =================
 * 顶部标题与时段、右侧装修配置五分类、底部物业数据条。
 * 编辑中的摆法是副本，点「应用装修」之前家里一分一毫不动，
 * 钱也一分不扣。左键拖动转视角、滚轮缩放、右键拖动挪视角；
 * 点家具卡再点地面放下，点已摆的家具浮出旋转/拆除。 */
var _homeCatColor = { soft: '#3d6d9e', tech: '#2e6d8c', art: '#8a5a9e',
  outdoor: '#2e8b7a', party: '#c96f4a' };
function openHomeDecor3D(assetId) {
  var can = homeDecorCanDecorate(assetId);
  if (!can.ok) {
    try { if (typeof toastMsg === 'function') toastMsg(can.reason); } catch (e) {}
    return false;
  }
  if (typeof document === 'undefined' || !document.body) return false;
  homeDecorEnsure();
  var plan = homeDecorPlanOf(assetId);
  var entry = _homeEntryOf(assetId);
  var old = document.getElementById('homeDecorRoot');
  if (old) {
    try { if (old._homeClose) old._homeClose(true); else old.remove(); } catch (e2) {}
  }
  var S = {
    assetId: assetId, plan: plan,
    items: entry ? _homeCloneItems(entry.items)
      : homeDecorDefaultLayout(plan),
    paidCost: entry ? _homeNum(entry.paidCost,
        homeDecorMetrics(entry.items, plan).cost)
      : _homeDefaultOf(plan).metrics.cost,
    cat: 'soft', placingId: null, placingRot: 0, ghostCell: null,
    propView: { view: 'interior', floor: null },
    propSpec: (typeof property348Of === 'function')
      ? property348Of(assetId) : null,
    ghostOk: false, selectedUid: null, roam: false,
    timeId: homeDecorTimeOf().id,
    undoStack: [], redoStack: [], closed: false,
  };
  var root = document.createElement('div');
  root.id = 'homeDecorRoot';
  root.innerHTML =
    '<style>' +
    '#homeDecorRoot{position:fixed;inset:0;z-index:1200;background:#081426;color:#dcebf7;' +
    'font-family:"PingFang SC","Microsoft YaHei",sans-serif;display:flex;flex-direction:column}' +
    '#homeDecorRoot *{box-sizing:border-box}' +
    '.hd3-top{display:flex;align-items:center;gap:14px;padding:10px 16px;background:linear-gradient(180deg,#10263f,#0b1c30);border-bottom:1px solid #8a6d2f;flex-wrap:wrap}' +
    '.hd3-title{font-size:19px;font-weight:700;letter-spacing:.5px;color:#f2d492}' +
    '.hd3-store{color:#8fd8f2;font-size:13px;border:1px solid #24506e;border-radius:14px;padding:3px 10px}' +
    '.hd3-tools{display:flex;gap:8px;margin-left:auto;flex-wrap:wrap;align-items:center}' +
    '.hd3-timelabel{color:#8fd8f2;font-size:12.5px;font-weight:700}' +
    '.hd3-btn{background:#14304c;color:#cfe6f5;border:1px solid #26506f;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:13px}' +
    '.hd3-btn:hover{background:#1a3f61}.hd3-btn.on{background:#0e6d8c;border-color:#35c4e8;color:#fff}' +
    '.hd3-main{flex:1;display:flex;min-height:0}' +
    '.hd3-stage{flex:1;position:relative;min-width:0;background:radial-gradient(120% 100% at 50% 0%,#1a4066 0%,#0c1e33 70%)}' +
    '.hd3-stage canvas{display:block}' +
    '.hd3-hint{position:absolute;z-index:5;left:50%;top:12px;transform:translateX(-50%);background:rgba(8,24,42,.88);' +
    'border:1px solid #2b5a7d;border-radius:16px;padding:6px 14px;font-size:13px;display:none;align-items:center;gap:10px;white-space:nowrap}' +
    '.hd3-selbar{position:absolute;background:rgba(8,24,42,.92);border:1px solid #35c4e8;border-radius:10px;' +
    'padding:6px 8px;display:none;align-items:center;gap:8px;font-size:13px;transform:translate(-50%,-130%);white-space:nowrap;z-index:5}' +
    '.hd3-loading{position:absolute;z-index:4;inset:0;display:flex;align-items:center;justify-content:center;color:#9fc6dd;font-size:15px;text-align:center;padding:20px}' +
    '.hd3-side{width:318px;flex:none;background:#0d2138;border-left:1px solid #1e3a56;display:flex;flex-direction:column;min-height:0}' +
    '.hd3-side h3{margin:12px 14px 8px;font-size:16px}' +
    '.hd3-plan{margin:0 14px 10px;color:#9fc6dd;font-size:12.5px;line-height:1.6;' +
    'background:linear-gradient(180deg,#12304c,#0f2740);border:1px solid #234a6b;' +
    'border-radius:10px;padding:9px 11px;max-height:132px;overflow-y:auto}' +
    '.hd3-plan b{color:#f2c14e}' +
    '.hd3-tabs{display:flex;gap:4px;padding:0 10px;flex-wrap:wrap}' +
    '.hd3-tab{background:transparent;color:#9fc6dd;border:none;border-bottom:2px solid transparent;padding:6px 7px;cursor:pointer;font-size:13px}' +
    '.hd3-tab.on{color:#35c4e8;border-bottom-color:#35c4e8;font-weight:700}' +
    '.hd3-cards{flex:1;overflow-y:auto;padding:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-content:start}' +
    '.hd3-card{background:linear-gradient(180deg,#14304e,#10263f);border:1px solid #234a6b;border-radius:12px;padding:8px;cursor:pointer;text-align:left;color:#dcebf7;width:100%}' +
    '.hd3-card:hover{border-color:#35c4e8}.hd3-card.on{border-color:#35c4e8;background:#0e3a54;box-shadow:0 0 0 1px #35c4e8 inset}' +
    '.hd3-swatch{height:88px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;color:rgba(255,255,255,.92);margin-bottom:8px}' +
    '.hd3-thumb{height:88px;border-radius:9px;margin-bottom:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;' +
    'background:radial-gradient(90% 110% at 50% 18%,#3d6486 0%,#1d3d5c 55%,#122c47 100%)}' +
    '.hd3-thumb img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35))}' +
    '.hd3-card .nm{font-size:14px;font-weight:700;line-height:1.3}' +
    '.hd3-card .pr{color:#f2c14e;font-size:13px;margin-top:3px}' +
    '.hd3-card .ds{color:#9fc6dd;font-size:12px;margin-top:2px;line-height:1.45}' +
    '.hd3-tpl{border-top:1px solid #1e3a56;padding:10px 14px;max-height:186px;overflow-y:auto}' +
    '.hd3-tpl h4{margin:0 0 8px;font-size:13px;color:#9fc6dd}' +
    '.hd3-tplrow{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;' +
    'background:linear-gradient(180deg,#14304e,#10263f);border:1px solid #234a6b;border-radius:10px;padding:7px 8px}' +
    '.hd3-tplrow .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}' +
    '.hd3-bottom{display:flex;align-items:center;gap:18px;padding:10px 16px;background:#0b1c30;border-top:1px solid #1e3a56;flex-wrap:wrap}' +
    '.hd3-stats{display:flex;gap:20px;flex-wrap:wrap;font-size:13px;color:#9fc6dd}' +
    '.hd3-stats b{color:#fff;font-size:15px}' +
    '.hd3-stats .gold{color:#f2c14e}.hd3-stats .bad{color:#ff7a6b}.hd3-stats .good{color:#7BC98F}' +
    '.hd3-bar{width:120px;height:6px;background:#1c3a57;border-radius:3px;overflow:hidden;display:inline-block;vertical-align:middle;margin-left:6px}' +
    '.hd3-bar i{display:block;height:100%;background:#35c4e8}' +
    '.hd3-actions{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}' +
    '.hd3-apply{background:linear-gradient(180deg,#f6c453,#e09a1f);color:#3a2703;border:none;border-radius:8px;padding:8px 18px;font-weight:700;cursor:pointer;font-size:14px}' +
    '.hd3-save{background:#0e6d8c;color:#fff;border:1px solid #35c4e8;border-radius:8px;padding:8px 14px;cursor:pointer;font-size:13px}' +
    '.hd3-toast{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);background:rgba(8,24,42,.94);' +
    'border:1px solid #35c4e8;border-radius:10px;padding:9px 16px;font-size:14px;display:none;max-width:86%;text-align:center;z-index:6}' +
    '@media (max-width:900px){.hd3-side{width:240px}.hd3-title{font-size:16px}}' +
    '</style>' +
    '<div class="hd3-top">' +
      '<div class="hd3-title">' + _homeEsc(plan.assetName) + ' · 进屋装修</div>' +
      '<span class="hd3-store">' + plan.area + '㎡ · ' + _homeEsc(plan.tierName) +
        ' · 现在值 ' + _homeMoney(plan.valueYuan) + '</span>' +
      '<div class="hd3-tools">' +
        '<span class="hd3-timelabel">家里这时候</span>' +
        HOMEDECOR_TIMES.map(function (t) {
          return '<button class="hd3-btn' + (S.timeId === t.id ? ' on' : '') +
            '" data-time="' + t.id + '" aria-pressed="' +
            (S.timeId === t.id ? 'true' : 'false') + '">' + t.name + '</button>';
        }).join('') +
        '<button class="hd3-btn" data-act="exterior">楼外看看</button>' +
        '<button class="hd3-btn on" data-act="interior">回到屋里</button>' +
        '<button class="hd3-btn" data-act="iso">等轴视角</button>' +
        '<button class="hd3-btn" data-act="top">俯视全屋</button>' +
        '<button class="hd3-btn" data-act="roam">四处走走看看</button>' +
        '<button class="hd3-btn" data-act="close">关闭 ✕</button>' +
      '</div>' +
    '</div>' +
    '<div class="hd3-main">' +
      '<div class="hd3-stage" id="hd3Stage">' +
        '<div class="hd3-loading" id="hd3Loading">正在把家里搬进来…</div>' +
        '<div class="hd3-hint" id="hd3Hint"></div>' +
        '<div class="hd3-selbar" id="hd3Selbar"></div>' +
        '<div class="hd3-toast" id="hd3Toast"></div>' +
      '</div>' +
      '<div class="hd3-side">' +
        '<h3>装修配置</h3>' +
        '<div class="hd3-plan">这套房 <b>' + plan.area + '㎡</b>，' +
          _homeEsc(plan.desc) + '分区：' +
          plan.zones.map(function (zn) { return zn.name; }).join('、') +
          '。房子本就是装好的，照现在的样子应用不花钱，摆得更奢华舒适' +
          '只补多花的差额，钱从你的个人账户出，不动公司的钱。' +
          '家里布置得越好，一家人住得越舒坦，生活品质分跟着涨，' +
          '最多涨 ' + HOMEDECOR_PARAMS.bonusMax + ' 分；把家具撤空了' +
          '住着不舒服，最多扣 ' + Math.abs(HOMEDECOR_PARAMS.bonusMin) +
          ' 分。家人、管家和客人会在客厅、餐厅与露台活动，' +
          '点上面「家里这时候」看看清晨到夜晚的样子。</div>' +
        '<div class="hd3-plan" id="hd3PropCard" style="max-height:300px"></div>' +
        '<div class="hd3-tabs" id="hd3Tabs"></div>' +
        '<div class="hd3-cards" id="hd3Cards"></div>' +
        '<div class="hd3-tpl"><h4>已存摆法模板（套用先换过来看看，应用才花钱）</h4>' +
        '<div id="hd3Tpls"></div></div>' +
      '</div>' +
    '</div>' +
    '<div class="hd3-bottom">' +
      '<div class="hd3-stats" id="hd3Stats"></div>' +
      '<div class="hd3-actions">' +
        '<button class="hd3-btn" data-act="undo">撤销</button>' +
        '<button class="hd3-btn" data-act="redo">重做</button>' +
        '<button class="hd3-save" data-act="template">保存模板</button>' +
        '<button class="hd3-apply" data-act="apply">应用装修</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);
  function $(id) { return root.querySelector('#' + id); }
  var toastTimer = null;
  function toast(text) {
    var el = $('hd3Toast');
    el.textContent = text;
    el.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.display = 'none'; }, 4200);
  }
  function metrics() { return homeDecorMetrics(S.items, S.plan); }
  function pushUndo() {
    S.undoStack.push(JSON.stringify(S.items));
    if (S.undoStack.length > 50) S.undoStack.shift();
    S.redoStack.length = 0;
  }
  function selectedItem() {
    for (var i = 0; i < S.items.length; i++) {
      if (String(S.items[i].uid) === String(S.selectedUid)) return S.items[i];
    }
    return null;
  }
  var sceneApi = null;
  function renderTabs() {
    $('hd3Tabs').innerHTML = HOMEDECOR_CATS.map(function (c) {
      return '<button class="hd3-tab' + (S.cat === c.id ? ' on' : '') +
        '" data-cat="' + c.id + '">' + c.name + '</button>';
    }).join('');
    Array.prototype.forEach.call(root.querySelectorAll('.hd3-tab'), function (b) {
      b.onclick = function () {
        S.cat = b.getAttribute('data-cat');
        renderTabs(); renderCards();
      };
    });
  }
  function renderCards() {
    var list = HOMEDECOR_CATALOG.filter(function (c) { return c.cat === S.cat; });
    $('hd3Cards').innerHTML = list.map(function (c) {
      var thumb = _homeThumbCache[c.id];
      var pic = thumb
        ? '<div class="hd3-thumb"><img src="' + thumb + '" alt="' +
          _homeEsc(c.name) + '"></div>'
        : '<div class="hd3-swatch" style="background:linear-gradient(145deg,' +
          _homeCatColor[c.cat] + ',#122c47)">' +
          _homeEsc(c.name.charAt(0)) + '</div>';
      return '<button class="hd3-card' + (S.placingId === c.id ? ' on' : '') +
        '" data-id="' + c.id + '">' + pic +
        '<div class="nm">' + _homeEsc(c.name) + '</div>' +
        '<div class="pr">造价 ' + _homeMoney(c.price) + '</div>' +
        '<div class="ds">奢华 ' + c.luxury + ' · 舒适 ' + c.comfort +
        ' · 占地 ' + c.w + '×' + c.d + '</div>' +
        '<div class="ds">' + _homeEsc(c.desc) + '</div>' +
      '</button>';
    }).join('');
    Array.prototype.forEach.call(root.querySelectorAll('.hd3-card'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-id');
        if (S.placingId === id) { cancelPlacing(); return; }
        S.placingId = id;
        S.placingRot = 0;
        S.selectedUid = null;
        renderCards(); refreshHint(); refreshSelbar();
        if (sceneApi) sceneApi.updateGhost();
      };
    });
  }
  function renderTemplates() {
    var tpls = _homeTemplates() || [];
    $('hd3Tpls').innerHTML = tpls.length ? tpls.map(function (t, i) {
      var fits = homeDecorValidate(t.items, S.plan).ok;
      var m = homeDecorMetrics(t.items, _homePlanOfTier(t.tierId) || S.plan);
      return '<div class="hd3-tplrow"><span class="nm">' + _homeEsc(t.name) +
        ' · ' + _homeMoney(m.cost) + (fits ? '' : ' · 这套房摆不下') +
        '</span>' +
        '<button class="hd3-btn" data-tpl="' + i + '">套用</button>' +
        '<button class="hd3-btn" data-tpldel="' + i + '">删</button></div>';
    }).join('') : '<div style="color:#9fc6dd;font-size:12.5px">还没有存过摆法，' +
      '摆出一套顺手的就存下来，下次一键套用。</div>';
    Array.prototype.forEach.call(root.querySelectorAll('[data-tpl]'), function (b) {
      b.onclick = function () {
        var t = (_homeTemplates() || [])[+b.getAttribute('data-tpl')];
        if (!t) return;
        if (!homeDecorValidate(t.items, S.plan).ok) {
          toast('「' + t.name + '」是给更大的房子摆的，这套房摆不下，换一套试试。');
          return;
        }
        pushUndo();
        S.items = _homeCloneItems(t.items);
        S.selectedUid = null;
        cancelPlacing();
        afterItemsChange();
        toast('已套用「' + t.name + '」先看看，满意了点「应用装修」才花钱。');
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-tpldel]'), function (b) {
      b.onclick = function () {
        var arr = _homeTemplates();
        if (arr) arr.splice(+b.getAttribute('data-tpldel'), 1);
        renderTemplates();
      };
    });
  }
  function refreshStats() {
    var m = metrics();
    var diff = Math.max(0, m.cost - S.paidCost);
    var bonus = homeDecorBonusPreview(S.assetId, S.items);
    var bankYuan = null;
    try {
      if (typeof _fdrBankC === 'function') bankYuan = Math.floor(_fdrBankC() / 100);
    } catch (e) {}
    var short = (bankYuan != null && diff > bankYuan) ? diff - bankYuan : 0;
    $('hd3Stats').innerHTML =
      '<span>物业 <b>' + _homeEsc(plan.assetName) + '</b> · ' + plan.area + '㎡</span>' +
      '<span>评估价值 <b class="gold">' + _homeMoney(plan.valueYuan) + '</b></span>' +
      '<span>装修进度 <b>' + m.progress + '%</b>' +
        '<span class="hd3-bar"><i style="width:' + m.progress + '%"></i></span></span>' +
      '<span>奢华度 <b>' + m.luxury + '</b></span>' +
      '<span>舒适度 <b>' + m.comfort + '</b></span>' +
      '<span>生活满意度影响 <b class="' + (bonus > 0 ? 'good' : bonus < 0 ? 'bad' : '') +
        '">' + (bonus > 0 ? '+' : '') + bonus + ' 分</b>（应用后算进生活品质）</span>' +
      '<span>整套造价 <b>' + _homeMoney(m.cost) + '</b></span>' +
      '<span>这次要补 <b class="' + (short > 0 ? 'bad' : 'gold') + '">' +
        _homeMoney(diff) + '</b>' +
        (short > 0 ? '（个人账户还差 ' + _homeMoney(short) + '）'
          : bankYuan != null ? '（个人账户 ' + _homeMoney(bankYuan) + '）' : '') +
      '</span>';
  }
  function refreshHint() {
    var el = $('hd3Hint');
    if (!S.placingId) { el.style.display = 'none'; el.innerHTML = ''; return; }
    var c = _homeById[S.placingId];
    el.style.display = 'flex';
    el.innerHTML = '<span>正在摆放「' + _homeEsc(c.name) +
      '」：点地面放下，拖动转视角</span>' +
      '<button class="hd3-btn" id="hd3HintRot">旋转90°</button>' +
      '<button class="hd3-btn" id="hd3HintOff">不摆了</button>';
    $('hd3HintRot').onclick = function () {
      S.placingRot = (S.placingRot + 90) % 360;
      if (sceneApi) sceneApi.updateGhost();
    };
    $('hd3HintOff').onclick = cancelPlacing;
  }
  function refreshSelbar() {
    var el = $('hd3Selbar');
    var it = selectedItem();
    if (!it) { el.style.display = 'none'; el.innerHTML = ''; return; }
    var c = _homeById[it.id];
    el.style.display = 'flex';
    el.innerHTML = '<span>' + _homeEsc(c.name) + '</span>' +
      '<button class="hd3-btn" id="hd3SelRot">旋转90°</button>' +
      '<button class="hd3-btn" id="hd3SelDel">拆除</button>' +
      '<button class="hd3-btn" id="hd3SelOff">✕</button>';
    $('hd3SelRot').onclick = rotateSelected;
    $('hd3SelDel').onclick = removeSelected;
    $('hd3SelOff').onclick = function () {
      S.selectedUid = null; refreshSelbar();
      if (sceneApi) sceneApi.refreshSelection();
    };
    positionSelbar();
  }
  function positionSelbar() {
    var it = selectedItem();
    if (!it || !sceneApi) return;
    var ctr = sceneApi.cellCenterOf(it);
    var p = sceneApi.projectToScreen(ctr.x, ctr.z);
    var el = $('hd3Selbar');
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
  }
  function cancelPlacing() {
    S.placingId = null;
    S.ghostCell = null;
    renderCards(); refreshHint();
    if (sceneApi) sceneApi.updateGhost();
  }
  function rotateSelected() {
    var it = selectedItem();
    if (!it) return;
    var next = _homeCloneItems(S.items);
    next.forEach(function (x) {
      if (String(x.uid) === String(it.uid)) x.rot = ((x.rot || 0) + 90) % 360;
    });
    if (!homeDecorValidate(next, S.plan).ok) {
      toast('转过来会撞上旁边的家具，先挪开一点再转。');
      return;
    }
    pushUndo();
    S.items = next;
    afterItemsChange();
  }
  function removeSelected() {
    var it = selectedItem();
    if (!it) return;
    pushUndo();
    S.items = S.items.filter(function (x) {
      return String(x.uid) !== String(it.uid);
    });
    S.selectedUid = null;
    afterItemsChange();
  }
  function afterItemsChange() {
    refreshStats();
    refreshSelbar();
    if (sceneApi) sceneApi.rebuild();
  }
  /* v3.48 楼外/屋里切换：顶栏两钮与侧栏楼层卡同一状态，
   * 只记当次打开；选层站到楼外看那一层亮起来。 */
  function applyPropView() {
    var st = S.propView;
    Array.prototype.forEach.call(
      root.querySelectorAll('[data-act="exterior"],[data-act="interior"]'),
      function (b) {
        var on = b.getAttribute('data-act') === st.view;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    var card = $('hd3PropCard');
    if (card) {
      card.innerHTML = (typeof property3d348CardHTML === 'function' && S.propSpec)
        ? property3d348CardHTML(S.propSpec, st)
        : '这栋楼的样子暂时看不了，先在屋里摆家具。';
    }
    if (sceneApi && sceneApi.setExterior) {
      sceneApi.setExterior(st, S.propSpec);
    }
  }
  function propViewNext(action) {
    if (typeof property348ViewNext === 'function') {
      S.propView = property348ViewNext(S.propView, action, S.propSpec);
    } else if (action === 'exterior' || action === 'interior') {
      S.propView = { view: action, floor: S.propView.floor };
    }
    if (S.propView && S.propView.view === 'exterior') {
      if (S.placingId) cancelPlacing();
      if (S.selectedUid) {
        S.selectedUid = null; refreshSelbar();
        if (sceneApi) sceneApi.refreshSelection();
      }
    }
    applyPropView();
  }
  var _propCardEl = $('hd3PropCard');
  if (_propCardEl) _propCardEl.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest
      ? ev.target.closest('[data-property348-view],[data-property348-floor],[data-property348-enter]')
      : null;
    if (!el) return;
    if (el.hasAttribute('data-property348-enter')) { propViewNext('interior'); return; }
    if (el.hasAttribute('data-property348-floor')) {
      propViewNext('floor:' + el.getAttribute('data-property348-floor'));
    } else {
      propViewNext(el.getAttribute('data-property348-view'));
    }
  });
  Array.prototype.forEach.call(root.querySelectorAll('[data-act]'), function (b) {
    b.onclick = function () {
      var act = b.getAttribute('data-act');
      if (act === 'close') closeDecor();
      else if (act === 'exterior' || act === 'interior') propViewNext(act);
      else if (act === 'iso' && sceneApi) sceneApi.viewIso();
      else if (act === 'top' && sceneApi) sceneApi.viewTop();
      else if (act === 'roam') {
        S.roam = !S.roam;
        b.classList.toggle('on', S.roam);
        if (sceneApi) sceneApi.setRoam(S.roam);
      } else if (act === 'undo') {
        if (!S.undoStack.length) { toast('没有可撤销的摆法了。'); return; }
        S.redoStack.push(JSON.stringify(S.items));
        S.items = JSON.parse(S.undoStack.pop());
        S.selectedUid = null;
        afterItemsChange();
      } else if (act === 'redo') {
        if (!S.redoStack.length) { toast('没有可重做的摆法了。'); return; }
        S.undoStack.push(JSON.stringify(S.items));
        S.items = JSON.parse(S.redoStack.pop());
        S.selectedUid = null;
        afterItemsChange();
      } else if (act === 'template') {
        var n = (_homeTemplates() || []).length + 1;
        var r = homeDecorSaveTemplate(plan.assetName + '摆法' + n,
          S.assetId, S.items);
        toast(r.ok ? '已存为模板「' + r.name + '」，下次一键套用。' : r.reason);
        renderTemplates();
      } else if (act === 'apply') {
        var res = homeDecorApply(S.assetId, S.items);
        if (!res.ok) { toast(res.reason); return; }
        S.paidCost = res.paidCost;
        refreshStats();
        toast(res.note);
      }
    };
  });
  /* 昼夜时段切换：点哪档就看家里那时候的样子——光线、城市
   * 灯火和人聚在哪儿立刻换，摆法和价钱都不动。 */
  Array.prototype.forEach.call(root.querySelectorAll('[data-time]'), function (b) {
    b.onclick = function () {
      var t = homeDecorTimeOf(b.getAttribute('data-time'));
      if (S.timeId === t.id) return;
      S.timeId = t.id;
      Array.prototype.forEach.call(root.querySelectorAll('[data-time]'),
        function (x) {
          var on = x.getAttribute('data-time') === t.id;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      if (sceneApi && sceneApi.setTimeOfDay) sceneApi.setTimeOfDay(t.id);
      toast(t.name + '：' + t.desc + '只是看看这时候的样子，摆法和价钱都不动。');
    };
  });
  function onKey(e) {
    if (S.closed) return;
    if (e.key === 'Escape') {
      e.stopPropagation(); e.preventDefault();
      if (S.propView && S.propView.view === 'exterior') propViewNext('escape');
      else if (S.placingId) cancelPlacing();
      else if (S.selectedUid) {
        S.selectedUid = null; refreshSelbar();
        if (sceneApi) sceneApi.refreshSelection();
      } else closeDecor();
    } else if ((e.key === 'r' || e.key === 'R') && S.placingId) {
      S.placingRot = (S.placingRot + 90) % 360;
      if (sceneApi) sceneApi.updateGhost();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && S.selectedUid) {
      removeSelected();
    }
  }
  document.addEventListener('keydown', onKey, true);
  function closeDecor(replacing) {
    if (S.closed) return;
    S.closed = true;
    document.removeEventListener('keydown', onKey, true);
    if (toastTimer) clearTimeout(toastTimer);
    if (sceneApi) sceneApi.dispose();
    if (root.parentNode) root.parentNode.removeChild(root);
    if (!replacing && typeof scene3d346ExitIfInside === 'function') {
      try { scene3d346ExitIfInside('home', S.assetId); } catch (e) {}
    }
  }
  root._homeClose = closeDecor;
  applyPropView();
  renderTabs();
  renderCards();
  renderTemplates();
  refreshStats();
  var stage = $('hd3Stage');
  import('three').then(function (THREE) {
    if (S.closed) return;
    var loading = $('hd3Loading');
    if (loading) loading.style.display = 'none';
    sceneApi = _homeBuildScene(THREE, stage, S, {
      onPlace: function (cell) {
        var cand = { uid: _homeNewUid(S.items), id: S.placingId,
          x: cell.x, z: cell.z, rot: S.placingRot };
        if (!homeDecorValidate(S.items.concat([cand]), S.plan).ok) {
          toast('这里摆不下，换个空地再放。');
          return;
        }
        pushUndo();
        S.items.push(cand);
        afterItemsChange();
      },
      onPick: function (uid) {
        S.selectedUid = uid;
        refreshSelbar();
        if (sceneApi) sceneApi.refreshSelection();
      },
      onSelMoved: positionSelbar,
    });
    if (S.propView && S.propView.view === 'exterior') applyPropView();
    sceneApi.makeThumbs(function () { if (!S.closed) renderCards(); });
  }).catch(function () {
    var loading = $('hd3Loading');
    if (loading) loading.textContent = '家里画面没搬进来，请关掉再进来看看。';
  });
  return true;
}

HOMEDECOR_READY = true;
