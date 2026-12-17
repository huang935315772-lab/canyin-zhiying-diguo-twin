/* ================= 去城里走走（sandbox/social351.js）v3.51 =================
 * 社交个人生活第二步：认识了身边的人（v3.50），这一步走出
 * 店门——街角咖啡馆与社区公园两处公共生活场所，今天谁在
 * 那儿、能一起做点什么，都摆在眼前。
 *   ① 在场的人从 social350People() 的街坊里按日轮换选出，
 *      同一天同一处总是同一批人，明天换一批；一个人同一天
 *      只在一处出现，不分身。名册认不全就明说，不编人；
 *   ② 天气守卫读 cityWeather：雨雪雾雷时公园人少、咖啡馆
 *      人多，话里明说；天气读不到就明说看不清，不编晴雨，
 *      两处各按平常人数来；
 *   ③ 共同活动四样：公园散步（不花钱）、咖啡馆小聚（¥58）、
 *      送小礼物（¥88，按对方兴趣挑，节俭的人收贵重礼物会
 *      克制、甚至有点别扭）、把话说开（有芥蒂时才说得开，
 *      不花钱，修复芥蒂）。每人每样一天一次，单次五维增减
 *      封顶八分；花的都是老板个人账户的钱（守卫调用
 *      _fdrBankC / _fdrBankAddC，单位分），绝不动公司现金；
 *   ④ 共同经历写进 v3.50 的关系账（entry.mem 留最近八条，
 *      entry.last 用 351 前缀键记日子防撞），关系五维也在
 *      那本账上增减——认识的人那张卡回头就能翻到。注：
 *      v3.50 的账本清洗只认它自己的三样来往键，351 前缀键
 *      下次翻账会被它收走，所以「今天做过没有」以本文件自
 *      己的账（cross.social351 的 done）为准，两边都记、
 *      不靠单边；本文件每次看场所时还会把 351 日子键从本
 *      账补回 v3.50 关系账（只补已有账目、不落新键），免得
 *      拒绝一次就把日子键弄丢。集成时若给 v3.50 清洗加上
 *      351 键白名单，两边便完全一致，不加也不影响玩法。
 * 状态挂 GAME.state.cross.social351（随全量克隆进存档，格
 * 式仍为 1），懒种子：只看场所、看人、看卡都不落键，第一
 * 次真活动才落键；旧档没有这一格照常打开。拒绝零副作用：
 * 假人、假场所、假活动、人今天不在那儿、今天做过、没芥蒂
 * 硬要把话说开、余额不足，一律不落键不扣钱。开局零变化：
 * 不改任何经营系数，来客与营收一分不受影响。文案只写游戏
 * 世界里的事，日期一律年月日，按钮不小于 44px。卡片走暖
 * 色生活感的场景样子（参考 aux-engines/ui 的 Preline /
 * Shoelace 组件气质，只作参考、适配原生写法，不引入
 * React / Tailwind），与企业后台的冷色样子分开。
 * 集成（集成组）：
 *   - 拼入顺序：排在 social350.js 之后（人物、关系账、个人
 *     账户都守卫读取）；cityWeather 拼没拼进来都行，读不到
 *     明说天气看不清。拼版清单加本文件一块，并同步 twin
 *     仓库 sandbox/ 镜像再拼版；
 *   - 挂载：创始人私人生活页 social351Mount(el, rerender)
 *     一行，紧挨 social350Mount 之后（rerender 为整页重画
 *     回调，不给则卡内自重画）；或 social351CardHTML() 摆卡
 *     + social351Bind(root, rerender) 绑按钮；场所切换与点
 *     人展开即本版可见交互改进；
 *   - 读档后调 social351Restore(存档里的 cross.social351，
 *     旧档传 undefined 清残留），与 social350Restore 同处
 *     调用；只读看场所调 social351View()。
 * 函数名查重：social351 / _soc351 前缀在 sandbox 内无重名
 * （2026-12-16 grep 核过）。 */
var _soc351Params = {
  gatherYuan: 58,       /* 咖啡馆小聚，老板个人账户出 */
  giftYuan: 88,         /* 送小礼物，老板个人账户出 */
  deltaCap: 8,          /* 单次活动任一维至多动八分 */
  memCap: 8,            /* 关系账里每人留最近八条共同经历 */
  doneCap: 256,         /* 本账至多记这么多人的日子（满了先收最旧的） */
  talkMinConflict: 10,  /* 芥蒂到这个份上，才谈得上把话说开 */
};
var _soc351Places = [
  { id: 'cafe', name: '街角咖啡馆', mark: '⌂',
    desc: '推门就是咖啡香，靠窗的位置能看街景，坐下就不想走。' },
  { id: 'park', name: '社区公园', mark: '♧',
    desc: '树荫底下有长椅，绕着湖边慢慢走一圈，正好。' },
];
var _soc351Acts = [
  { id: 'walk', name: '公园散步', costYuan: 0, places: ['park'],
    when: '沿着湖边慢慢走，边走边聊，不花钱' },
  { id: 'gather', name: '咖啡馆小聚', costYuan: _soc351Params.gatherYuan,
    places: ['cafe'], when: '点上咖啡和小点心，坐下来好好聊聊' },
  { id: 'gift', name: '送小礼物', costYuan: _soc351Params.giftYuan,
    places: ['cafe', 'park'], when: '按对方的兴趣挑一份小礼物，你出钱' },
  { id: 'talk', name: '把话说开', costYuan: 0, places: ['cafe', 'park'],
    when: '心里有芥蒂时，坐下来把话摊开说清，不花钱' },
];
/* 按兴趣挑礼物：投其所好，价钱都压在 ¥88 这份心意里 */
var _soc351GiftByInterest = {
  '晨跑': '一条速干运动毛巾', '探店吃新馆子': '一张新馆子的双人券',
  '喝茶': '一小罐明前龙井', '摄影': '一本城市街景摄影集',
  '钓鱼': '一盒新式拟饵', '种花草': '一盆好养的绿植',
  '读书': '一本刚出的散文集', '看电影': '两张周末的电影票',
  '打羽毛球': '一筒耐打的羽毛球', '在家烘焙': '一套烘焙小模具',
  '下棋': '一副磁吸便携棋', '逛菜市场': '一个结实的买菜篮',
  '骑行': '一副骑行手套', '听老歌': '一张老歌黑胶唱片',
};
var _soc351Msg = '';
var _soc351Place = 'cafe'; /* 卡上眼下看的场所，只记在眼前、不进存档 */
var _soc351Sel = null;     /* 卡上眼下点开的人，只记在眼前、不进存档 */

/* ---------- 小工具 ---------- */
function _soc351Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _soc351Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _soc351BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _soc351Hash(str) {
  var h = 2166136261;
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _soc351Pick(list, seed, salt) {
  return list[_soc351Hash(seed + '|' + salt) % list.length];
}
function _soc351Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _soc351Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _soc351Money(yuan) {
  return '¥' + Math.round(yuan || 0).toLocaleString('zh-CN');
}
function _soc351PlaceOf(placeId) {
  var found = null;
  _soc351Places.forEach(function (p) { if (p.id === placeId) found = p; });
  return found;
}
function _soc351ActOf(actId) {
  var found = null;
  _soc351Acts.forEach(function (a) { if (a.id === actId) found = a; });
  return found;
}
function _soc351GiftFor(person) {
  var interests = (person && person.persona && person.persona.interests) || [];
  for (var i = 0; i < interests.length; i++) {
    if (_soc351GiftByInterest[interests[i]]) {
      return { interest: interests[i], giftName: _soc351GiftByInterest[interests[i]] };
    }
  }
  return { interest: interests[0] || '', giftName: '一份应季的水果礼盒' };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _soc351HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.social351 && typeof GAME.state.cross.social351 === 'object' &&
      !Array.isArray(GAME.state.cross.social351));
  } catch (e) { return false; }
}
function _soc351Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, done: {},
    stats: { walks: 0, gathers: 0, gifts: 0, talks: 0, costTotal: 0 } };
}
/* 坏档清洗：原型键、认不出的人、假活动、未来日子、天文数、
 * 多余格子一律收回界内。只清洗已有状态，不给旧档添格。 */
function _soc351Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _soc351Day();
  st.v = 1;
  st.seq = Math.round(_soc351Num(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_soc351Num(st.engagedDay, 0, 100000, 0)));
  var done = {};
  var raw = (st.done && typeof st.done === 'object' && !Array.isArray(st.done)) ? st.done : {};
  var doneList = [];
  Object.keys(raw).slice(0, 1200).forEach(function (k) {
    if (_soc351BadId(k) || !/^soc[0-9a-f]{8}$/.test(k)) return;
    var r = raw[k];
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    var entry = {};
    var recent = 0;
    _soc351Acts.forEach(function (a) {
      if (r[a.id] != null) {
        entry[a.id] = Math.min(today, Math.round(_soc351Num(r[a.id], 0, 100000, 0)));
        if (entry[a.id] > recent) recent = entry[a.id];
      }
    });
    if (Object.keys(entry).length) doneList.push({ id: k, entry: entry, recent: recent });
  });
  /* 记满时先收最久没一起活动过的，眼下的人不被旧账挤掉
   * （挤掉会让同日防刷失效、花钱活动连点重复扣钱）。 */
  doneList.sort(function (a, b) { return b.recent - a.recent; });
  doneList.slice(0, _soc351Params.doneCap).forEach(function (x) {
    done[x.id] = x.entry;
  });
  st.done = done;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    walks: Math.round(_soc351Num(stats.walks, 0, 100000, 0)),
    gathers: Math.round(_soc351Num(stats.gathers, 0, 100000, 0)),
    gifts: Math.round(_soc351Num(stats.gifts, 0, 100000, 0)),
    talks: Math.round(_soc351Num(stats.talks, 0, 100000, 0)),
    costTotal: Math.round(_soc351Num(stats.costTotal, 0, 100000000, 0)),
  };
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'done', 'stats'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _soc351Peek() {
  if (!_soc351HasState()) return null;
  try { return _soc351Clean(GAME.state.cross.social351); } catch (e) { return null; }
}
function _soc351Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_soc351HasState()) GAME.state.cross.social351 = _soc351Blank(_soc351Day());
  return _soc351Clean(GAME.state.cross.social351);
}
/* 读档后以存档为准：传存档里的 social351，旧档传 undefined
 * 删掉残留，不串档。 */
function social351Restore(saved) {
  if (arguments.length === 0) return _soc351Peek();
  _soc351Msg = ''; _soc351Sel = null; _soc351Place = 'cafe';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.social351 = _soc351Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.social351;
  }
  return _soc351Peek();
}

/* ---------- 天气：守卫读 cityWeather，读不到明说看不清 ---------- */
function _soc351StoreCity() {
  try {
    var list = GAME.state.stores.list;
    if (Array.isArray(list)) {
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        if (s && !_soc351BadId(s.id) && (!s.status || s.status === '营业中') && s.city) {
          return String(s.city);
        }
      }
    }
  } catch (e) {}
  return null;
}
function _soc351Weather(today) {
  var name = '';
  try {
    if (typeof cityWeather === 'function') {
      var w = cityWeather(today, _soc351StoreCity() || undefined);
      if (typeof w === 'string') name = w;
      else if (w && typeof w === 'object') name = String(w.name || w.weather || '');
    }
  } catch (e) { name = ''; }
  name = name.trim().slice(0, 12);
  if (!name) {
    return { known: false, bad: false, name: '', mark: '?',
      parkCount: 3, cafeCount: 3,
      text: '今天天气看不清，出门前自己留意一眼；公园和咖啡馆都照常去得。' };
  }
  var bad = /雨|雪|雾|霾|雷|冰雹/.test(name);
  var mark = /雪/.test(name) ? '❄' : /雨|雷|冰雹/.test(name) ? '☂'
    : /雾|霾/.test(name) ? '≋' : /晴/.test(name) ? '☀' : '☁';
  if (bad) {
    return { known: true, bad: true, name: name, mark: mark,
      parkCount: 2, cafeCount: 4,
      text: '今天' + name + '，社区公园里人少，街角咖啡馆倒热闹些。' };
  }
  return { known: true, bad: false, name: name, mark: mark,
    parkCount: 4, cafeCount: 3,
    text: '今天' + name + '，社区公园里散步的人多，街角咖啡馆也坐得住。' };
}

/* 把 351 日子键从本账补回 v3.50 关系账：它的清洗只认自己
 * 的三样来往键，翻一次账就收走 351 键；只补已有账目，
 * 两边都没账时什么都不落。 */
function _soc351SyncLast() {
  var st = _soc351Peek();
  if (!st) return;
  var rel = null;
  try {
    if (GAME.state.cross && GAME.state.cross.social350 &&
        GAME.state.cross.social350.rel &&
        typeof GAME.state.cross.social350.rel === 'object') {
      rel = GAME.state.cross.social350.rel;
    }
  } catch (e) {}
  if (!rel) return;
  Object.keys(st.done).forEach(function (pid) {
    var entry = rel[pid];
    if (!entry || typeof entry !== 'object') return;
    if (!entry.last || typeof entry.last !== 'object') entry.last = {};
    Object.keys(st.done[pid]).forEach(function (actId) {
      entry.last['351' + actId] = st.done[pid][actId];
    });
  });
}

/* ---------- 场所与在场的人（只看不落键） ---------- */
function social351View() {
  var today = _soc351Day();
  var wx = _soc351Weather(today);
  var base = { known: false, dateTxt: _soc351Date(today), weather: wx,
    places: [], text: '' };
  var view = null;
  try {
    if (typeof social350People === 'function') view = social350People();
  } catch (e) { view = null; }
  _soc351SyncLast();
  if (!view || !view.known || !Array.isArray(view.people) || !view.people.length) {
    base.text = (view && view.text)
      ? view.text
      : '身边的人还没认全，先在店里多露露面，过些日子再去城里走走。';
    base.places = _soc351Places.map(function (p) {
      return { id: p.id, name: p.name, mark: p.mark, desc: p.desc,
        people: [], note: '今天还没碰见熟人。' };
    });
    return base;
  }
  /* 按日轮换：全街坊按今天的次序排队，公园先领走它的人数、
   * 咖啡馆再领走它的人数——同日稳定、隔日换人、两处不重人 */
  var ranked = view.people.slice().sort(function (a, b) {
    var ha = _soc351Hash(today + '|' + a.personId);
    var hb = _soc351Hash(today + '|' + b.personId);
    if (ha !== hb) return ha - hb;
    return a.personId < b.personId ? -1 : 1;
  });
  var parkPeople = ranked.slice(0, wx.parkCount);
  var cafePeople = ranked.slice(wx.parkCount, wx.parkCount + wx.cafeCount);
  var st = _soc351Peek();
  var enrich = function (p, placeId) {
    var gift = _soc351GiftFor(p);
    var doneRaw = (st && st.done[p.personId]) || {};
    var doneToday = {};
    _soc351Acts.forEach(function (a) { doneToday[a.id] = doneRaw[a.id] === today; });
    return Object.assign({}, p, {
      placeId: placeId, giftName: gift.giftName, giftInterest: gift.interest,
      doneToday: doneToday,
      canTalk: !!(p.rel && p.rel.conflict >= _soc351Params.talkMinConflict),
    });
  };
  var byPlace = { cafe: cafePeople, park: parkPeople };
  base.known = true;
  base.places = _soc351Places.map(function (p) {
    var people = byPlace[p.id].map(function (x) { return enrich(x, p.id); });
    var note = p.id === 'park'
      ? (wx.known && wx.bad
          ? '今天' + wx.name + '，公园里人少，来的都是不怕天气的。'
          : '今天公园里有' + people.length + '位熟人。')
      : (wx.known && wx.bad
          ? '今天' + wx.name + '，大家都躲进咖啡馆来了，人比平常多。'
          : '今天咖啡馆里有' + people.length + '位熟人。');
    return { id: p.id, name: p.name, mark: p.mark, desc: p.desc,
      people: people, note: note };
  });
  base.text = wx.text + '点开谁，就能一起做点什么。';
  return base;
}
function social351Places() { return social351View().places; }
function _soc351FindAt(view, placeId, personId) {
  var place = null, person = null;
  view.places.forEach(function (p) {
    if (p.id === placeId) {
      place = p;
      p.people.forEach(function (x) { if (x.personId === personId) person = x; });
    }
  });
  return { place: place, person: person };
}

/* ---------- 共同活动 ---------- */
function _soc351Deltas(person, actId) {
  var d = { familiar: 0, trust: 0, intimate: 0, liking: 0, conflict: 0 };
  var per = person.persona || {};
  if (actId === 'walk') {
    d.familiar = per.social === '外向' ? 5 : per.social === '内向' ? 3 : 4;
    d.liking = per.temper === '感性' ? 4 : 3;
    d.trust = 2; d.intimate = 2; d.conflict = -2;
  } else if (actId === 'gather') {
    d.familiar = per.social === '内向' ? 3 : 4;
    d.liking = per.spend === '节俭' ? 3 : 4;
    d.trust = 3; d.intimate = 3; d.conflict = -1;
  } else if (actId === 'gift') {
    d.familiar = 2; d.trust = 1; d.intimate = 2;
    /* 节俭的人收贵重礼物会克制，甚至有点别扭；还不熟就送
     * 礼也显得太重——示好过头，适得其反但只轻微 */
    d.liking = per.spend === '节俭' ? 1 : per.spend === '大方' ? 6 : 4;
    d.conflict = per.spend === '节俭' ? 2 : -1;
    if (person.rel && person.rel.familiar < 22) {
      d.liking = Math.max(0, d.liking - 2);
      d.conflict += 1;
    }
  } else { /* talk：把话说开，芥蒂降得最多，信任跟着回来 */
    d.familiar = 1; d.intimate = 1;
    if (per.temper === '理性') { d.conflict = -8; d.trust = 4; d.liking = 2; }
    else { d.conflict = -6; d.trust = 3; d.liking = 3; }
  }
  Object.keys(d).forEach(function (k) {
    d[k] = Math.max(-_soc351Params.deltaCap, Math.min(_soc351Params.deltaCap, d[k]));
  });
  return d;
}
function _soc351MemText(person, place, actId, giftName, today) {
  var seed = person.personId + '|' + today + '|' + actId;
  var name = person.name;
  if (actId === 'walk') {
    return _soc351Pick([
      '和' + name + '在社区公园沿着湖边散了步，聊起' +
        (person.persona.interests[0] || '近来的日子') + '，越走越投机。',
      '在社区公园碰见' + name + '，一起绕着树荫走了两圈，说了不少家常。',
    ], seed, 'mem');
  }
  if (actId === 'gather') {
    return _soc351Pick([
      '在街角咖啡馆和' + name + '小聚，咖啡续了一杯，聊了聊各自的近况。',
      '和' + name + '在咖啡馆靠窗的位置坐了坐，看着街景慢慢聊。',
    ], seed, 'mem');
  }
  if (actId === 'gift') {
    return '在' + place.name + '送了' + name + giftName + '，正合对方的兴趣。';
  }
  return '和' + name + '在' + place.name + '把心里的话说开了，先前那点别扭散了大半。';
}
function social351Do(placeId, personId, actId) {
  var act = _soc351ActOf(actId);
  if (!act) {
    return { ok: false, reason: 'act',
      msg: '一起能做的就这几样：公园散步、咖啡馆小聚、送小礼物、把话说开，选一样再来。' };
  }
  var placeDef = _soc351PlaceOf(placeId);
  if (!placeDef) {
    return { ok: false, reason: 'place',
      msg: '城里常去的就两处：街角咖啡馆和社区公园，选一处再走。' };
  }
  if (act.places.indexOf(placeId) < 0) {
    return { ok: false, reason: 'placeAct',
      msg: act.name + '不在' + placeDef.name + '做，换个地方再约。' };
  }
  if (_soc351BadId(personId) || typeof personId !== 'string') {
    return { ok: false, reason: 'person',
      msg: '没认出这是谁，先看看今天在场的人再定。' };
  }
  var today = _soc351Day();
  var view = social351View();
  if (!view.known) {
    return { ok: false, reason: 'people', msg: view.text };
  }
  var found = _soc351FindAt(view, placeId, personId);
  if (!found.person) {
    var knownPerson = null;
    try {
      if (typeof _soc350PersonById === 'function') {
        var f = _soc350PersonById(personId);
        if (f) knownPerson = f.person;
      }
    } catch (e) {}
    _soc351SyncLast(); /* 查人翻了 v3.50 的账，把 351 日子键补回 */
    if (!knownPerson) {
      return { ok: false, reason: 'person',
        msg: '没认出这是谁，先看看今天在场的人再定。' };
    }
    return { ok: false, reason: 'absent',
      msg: '今天没在' + placeDef.name + '碰见' + knownPerson.name +
        '，改天再约，或者去另一处看看。' };
  }
  var person = found.person;
  /* 一天至多一次：先看账（不落键）再决定，拒绝零副作用 */
  if (person.doneToday[actId]) {
    return { ok: false, reason: 'today',
      msg: '今天已经和' + person.name + act.name + '过了，明天再约，别把人累着。' };
  }
  if (actId === 'talk' && !person.canTalk) {
    return { ok: false, reason: 'noConflict',
      msg: '你和' + person.name + '之间没什么芥蒂，不用把话说开，寻常聊聊就好。' };
  }
  var costC = act.costYuan * 100;
  if (costC > 0) {
    if (typeof _fdrBankC !== 'function' || typeof _fdrBankAddC !== 'function') {
      return { ok: false, reason: 'bank',
        msg: '你个人账户的账还没对上，先不花钱；散步和把话说开都不花钱，照样能去。' };
    }
    var bankC = null;
    try { bankC = _fdrBankC(); } catch (e) { bankC = null; }
    if (typeof bankC !== 'number' || !isFinite(bankC)) {
      return { ok: false, reason: 'bank',
        msg: '你个人账户的账还没对上，先不花钱；散步和把话说开都不花钱，照样能去。' };
    }
    if (bankC < costC) {
      return { ok: false, reason: 'balance',
        msg: '你个人账户里只剩' + _soc351Money(Math.max(0, Math.floor(bankC / 100))) +
          '，不够' + act.name + '的' + _soc351Money(act.costYuan) +
          '；私人来往不能动公司的钱，先散散步吧。' };
    }
  }
  if (typeof _soc350Ensure !== 'function') {
    return { ok: false, reason: 'people',
      msg: '身边的人还没认全，先在店里多露露面，过些日子再来。' };
  }
  var had351 = _soc351HasState();
  var had350 = false;
  try {
    had350 = !!(GAME.state.cross && GAME.state.cross.social350);
  } catch (e) {}
  var st = _soc351Ensure();
  var st350 = null;
  try { st350 = _soc350Ensure(); } catch (e) { st350 = null; }
  var rollback = function () {
    if (!had351) delete GAME.state.cross.social351;
    if (!had350) delete GAME.state.cross.social350;
  };
  if (!st || !st350 || !st350.rel || typeof st350.rel !== 'object') {
    if (st || st350) rollback();
    return { ok: false, reason: 'state', msg: '眼下记不下这段来往，过会儿再试。' };
  }
  if (costC > 0) {
    var paid = false;
    try { paid = !!_fdrBankAddC(-costC); } catch (e) { paid = false; }
    if (!paid) {
      rollback(); /* 拒绝不留痕 */
      return { ok: false, reason: 'bank',
        msg: '你个人账户这笔钱划不出去，先不花钱；散步和把话说开都不花钱，照样能去。' };
    }
  }
  /* 关系账写回 v3.50 那本：五维、记忆、351 前缀日子键 */
  var entry = st350.rel[personId];
  if (!entry) {
    entry = { familiar: person.rel.familiar, trust: person.rel.trust,
      intimate: person.rel.intimate, liking: person.rel.liking,
      conflict: person.rel.conflict, metDay: today, last: {}, mem: [] };
    st350.rel[personId] = entry;
  }
  if (!entry.last || typeof entry.last !== 'object') entry.last = {};
  if (!Array.isArray(entry.mem)) entry.mem = [];
  var stageOf = function (rel) {
    try {
      if (typeof _soc350StageOf === 'function') return _soc350StageOf(rel);
    } catch (e) {}
    return { id: person.stage, name: person.stageName, mark: person.stageMark };
  };
  var beforeStage = stageOf(entry);
  var want = _soc351Deltas(person, actId);
  var applied = {};
  ['familiar', 'trust', 'intimate', 'liking', 'conflict'].forEach(function (k) {
    var next = Math.max(0, Math.min(100, entry[k] + want[k]));
    applied[k] = next - entry[k];
    entry[k] = next;
  });
  entry.last['351' + actId] = today;
  if (!entry.metDay) entry.metDay = today;
  var memText = _soc351MemText(person, placeDef, actId, person.giftName, today);
  entry.mem.unshift({ day: today, text: memText });
  if (entry.mem.length > _soc351Params.memCap) entry.mem.length = _soc351Params.memCap;
  /* 本账记日子与次数：「今天做过没有」以这里为准 */
  if (!st.done[personId]) st.done[personId] = {};
  st.done[personId][actId] = today;
  st.seq += 1;
  if (actId === 'walk') st.stats.walks += 1;
  else if (actId === 'gather') st.stats.gathers += 1;
  else if (actId === 'gift') st.stats.gifts += 1;
  else st.stats.talks += 1;
  st.stats.costTotal += act.costYuan;
  var afterStage = stageOf(entry);
  var msg = memText;
  if (costC > 0) msg += '花了你个人账户' + _soc351Money(act.costYuan) + '。';
  if (actId === 'gift' && person.persona.spend === '节俭') {
    msg += person.name + '是节俭的人，接过去时直说太破费，下次别这样了。';
  } else if (actId === 'gift' && person.rel.familiar < 22) {
    msg += '你们还不算熟，这份礼显得有点重，对方收得有些不好意思。';
  }
  if (actId === 'talk') {
    msg += '话说开了，往后见面就不用客气得生分了。';
  }
  if (afterStage.id !== beforeStage.id && afterStage.id !== 'rift') {
    msg += '你们的关系近了一步，如今算是' + afterStage.name + '了。';
  }
  _soc351Place = placeId;
  _soc351Sel = personId;
  var freshPerson = Object.assign({}, person, {
    rel: { familiar: entry.familiar, trust: entry.trust,
      intimate: entry.intimate, liking: entry.liking, conflict: entry.conflict },
    stage: afterStage.id, stageName: afterStage.name, stageMark: afterStage.mark,
    met: true,
    mem: entry.mem.map(function (m) {
      return { day: m.day, dateTxt: _soc351Date(m.day), text: m.text };
    }),
    doneToday: Object.assign({}, person.doneToday, { [actId]: true }),
    canTalk: entry.conflict >= _soc351Params.talkMinConflict,
  });
  return { ok: true, msg: msg, place: placeId, placeName: placeDef.name,
    act: actId, actName: act.name, costYuan: act.costYuan,
    dateTxt: _soc351Date(today), person: freshPerson, deltas: applied,
    stage: afterStage.id, stageName: afterStage.name,
    giftName: actId === 'gift' ? person.giftName : null };
}

/* ---------- 卡片：去城里走走（只看不落键） ---------- */
function _soc351BtnStyle(active, disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(180,120,60,.55);' +
    'background:' + (active ? 'rgba(255,176,102,.45)' : 'rgba(255,240,214,.35)') +
    ';color:inherit;cursor:' + (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function social351CardHTML(placeId, selectedId) {
  var view = social351View();
  var curPlaceId = _soc351PlaceOf(placeId) ? placeId : _soc351Place;
  var selId = selectedId != null ? selectedId : _soc351Sel;
  var html = '<div class="social351-card" style="' +
    'background:linear-gradient(155deg,rgba(255,176,102,.22),' +
    'rgba(255,240,214,.10) 45%,rgba(126,184,120,.18));' +
    'border:1px solid rgba(180,120,60,.35);border-radius:16px;padding:12px">';
  html += '<div style="font-weight:700;font-size:15px">去城里走走</div>';
  html += '<div style="opacity:.85;font-size:12px">' +
    _soc351Esc(view.dateTxt) + ' · ' + view.weather.mark + ' ' +
    _soc351Esc(view.text) + '</div>';
  if (_soc351Msg) {
    html += '<div role="status" style="margin:6px 0">' + _soc351Esc(_soc351Msg) + '</div>';
  }
  if (!view.known) {
    html += '<div style="margin:6px 0">' + _soc351Esc(view.text) + '</div></div>';
    return html;
  }
  html += '<div style="margin:6px 0" role="group" aria-label="选一处去走走">';
  view.places.forEach(function (p) {
    var active = p.id === curPlaceId;
    html += '<button type="button" data-soc351-place="' + _soc351Esc(p.id) +
      '" aria-pressed="' + (active ? 'true' : 'false') + '" style="' +
      _soc351BtnStyle(active, false) + '">' + p.mark + ' ' +
      _soc351Esc(p.name) + '（' + p.people.length + '位熟人）</button>';
  });
  html += '</div>';
  var cur = null;
  view.places.forEach(function (p) { if (p.id === curPlaceId) cur = p; });
  html += '<div style="opacity:.9">' + _soc351Esc(cur.desc) + '</div>';
  html += '<div style="opacity:.8;font-size:12px;margin:2px 0 4px">' +
    _soc351Esc(cur.note) + '</div>';
  cur.people.forEach(function (p) {
    var open = selId === p.personId;
    html += '<div style="border-top:1px solid rgba(180,120,60,.30)">';
    html += '<button type="button" data-soc351-person="' + _soc351Esc(p.personId) +
      '" aria-expanded="' + (open ? 'true' : 'false') +
      '" style="display:block;width:100%;text-align:left;min-height:44px;' +
      'padding:8px 4px;background:none;border:none;color:inherit;cursor:pointer">' +
      '<span style="font-weight:600">' + _soc351Esc(p.name) + '</span>' +
      ' <span style="opacity:.75;font-size:12px">' + _soc351Esc(p.job) +
      (p.ageBand ? ' · ' + _soc351Esc(p.ageBand) : '') + '</span>' +
      ' <span>' + p.stageMark + ' ' + _soc351Esc(p.stageName) + '</span>' +
      (open ? ' <span aria-hidden="true">▾</span>' : ' <span aria-hidden="true">▸</span>') +
      '</button>';
    if (open) {
      var per = p.persona;
      html += '<div style="padding:2px 4px 10px">';
      html += '<div style="opacity:.85;font-size:12px">' +
        _soc351Esc(per.social) + '、' + _soc351Esc(per.temper) + '，花钱' +
        _soc351Esc(per.spend) + '；喜欢' + _soc351Esc(per.interests.join('、')) +
        '。' + _soc351Esc(per.mood) + '。</div>';
      html += '<div style="margin:6px 0">' + _soc351Esc(p.stageText) + '</div>';
      html += '<div style="opacity:.85;font-size:12px">' +
        '熟悉：' + _soc351Esc(p.degrees.familiar) +
        ' · 信任：' + _soc351Esc(p.degrees.trust) +
        ' · 亲密：' + _soc351Esc(p.degrees.intimate) +
        ' · 好感：' + _soc351Esc(p.degrees.liking) +
        ' · 芥蒂：' + _soc351Esc(p.degrees.conflict) + '</div>';
      if (p.mem.length) {
        html += '<div style="margin-top:6px;font-weight:600">一起经历过的事</div>';
        p.mem.slice(0, 3).forEach(function (m) {
          html += '<div style="opacity:.85;font-size:12px;padding:2px 0">' +
            _soc351Esc(m.dateTxt) + '，' + _soc351Esc(m.text) + '</div>';
        });
      }
      html += '<div style="margin-top:6px">';
      _soc351Acts.forEach(function (a) {
        if (a.places.indexOf(cur.id) < 0) return;
        var doneToday = p.doneToday[a.id];
        var noTalk = a.id === 'talk' && !p.canTalk;
        var disabled = doneToday || noTalk;
        var label = doneToday
          ? '今天' + a.name + '过了'
          : noTalk ? '没什么芥蒂，不用把话说开'
          : a.name + (a.costYuan ? ' ' + _soc351Money(a.costYuan) : '（不花钱）');
        html += '<button type="button" data-soc351-act="' +
          _soc351Esc(cur.id + '|' + p.personId + '|' + a.id) + '"' +
          (disabled ? ' disabled' : '') +
          ' style="' + _soc351BtnStyle(false, disabled) + '">' +
          _soc351Esc(label) + '</button>';
      });
      html += '</div>';
      html += '<div style="opacity:.75;font-size:12px">' +
        '送小礼物会按' + _soc351Esc(p.name) + '喜欢的' +
        _soc351Esc(p.giftInterest) + '挑' + _soc351Esc(p.giftName) +
        '；花钱的活动走你个人账户，不动公司的账，同一件事一天一次。</div>';
      html += '</div>';
    }
    html += '</div>';
  });
  html += '</div>';
  return html;
}
function social351Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _soc351Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-soc351-place]').forEach(function (b) {
    if (b._soc351Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._soc351Bound = true;
    b.addEventListener('click', function () {
      _soc351Place = b.getAttribute('data-soc351-place');
      _soc351Sel = null;
      done('');
    });
  });
  root.querySelectorAll('[data-soc351-person]').forEach(function (b) {
    if (b._soc351Bound) return;
    b._soc351Bound = true;
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-soc351-person');
      _soc351Sel = (_soc351Sel === id) ? null : id;
      done('');
    });
  });
  root.querySelectorAll('[data-soc351-act]').forEach(function (b) {
    if (b._soc351Bound) return;
    b._soc351Bound = true;
    b.addEventListener('click', function () {
      var parts = String(b.getAttribute('data-soc351-act') || '').split('|');
      var r = social351Do(parts[0], parts[1], parts[2]);
      done(r && r.msg);
    });
  });
}
/* 创始人私人生活页挂载：整张卡摆到眼前，换场所、点人、活动后重画。 */
function social351Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>去城里走走</h4><div id="social351Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#social351Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = social351CardHTML();
    social351Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
