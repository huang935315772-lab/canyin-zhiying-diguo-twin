/* ================= 认识身边的人（sandbox/social350.js）v3.50 =================
 * 社交个人生活第一步：老板也是住在城里的人。首家营业店门口
 * 那约十二位具名街坊（读 pop-near-ops.js 的 popNearRosterOf
 * 现成名单，不另编一批人），从此不只是来客——每人有自己的
 * 性格、兴趣、看重什么、近来心情与家里情况，点开就能看；
 * 见面聊天、请喝咖啡、请吃饭，关系一点点累积，共同经历
 * 一条条记下来回头能翻。
 *   ① 人物只读既有名册：名册没拼进来、没有营业的店、或名
 *      册读不出来，就明说身边的人还没认全，绝不编人凑数。
 *      人格档案由店与姓名确定性派生，同一家店同一个人每次
 *      打开都是同一副性子，不掷骰子；
 *   ② 关系五维（熟悉/信任/亲密/好感/冲突）各自增减，初值
 *      按这人跟本店原本的熟络派生；界面只说生活话（还不太
 *      熟/面熟/朋友/好友，芥蒂大了明说有芥蒂），详情给程度
 *      词，不甩数字不甩公式；
 *   ③ 三种来往：聊天不花钱，请喝咖啡 ¥38、请吃饭 ¥168，
 *      花的都是老板个人账户的钱（守卫调用 _fdrBankC /
 *      _fdrBankAddC，单位分），绝不动公司现金。同一人同一
 *      件事一天至多一次，单次增减封顶；外向的人聊起来熟
 *      得快，内向的慢热，节俭的人被请吃饭会提醒别破费，
 *      好感涨得也克制——同一种示好，因人而异；
 *   ④ 人脉带来消息：与行当沾边的人（开店的、跑供应链的、
 *      懂铺面的）处成朋友后，聊天时偶尔捎来一条租赁、竞
 *      争或供应链的消息，数日才有一条，话里明说有真有假、
 *      自己掂量。消息只记下来给老板看，不送钱、不改任何
 *      经营账，信不信、用不用，老板自己定。
 * 状态挂 GAME.state.cross.social350（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看人、看卡、看消息都不落键，第一次
 * 真来往才落键；旧档没有这一格照常打开。开局零变化：不改
 * 任何经营系数，来客与营收一分不受影响。文案只写游戏世界
 * 里的事，日期一律年月日，按钮不小于 44px。
 * 集成（集成组）：
 *   - 拼入顺序：排在 pop-near-ops.js 与 founder/founder.js
 *     之后即可（两者都守卫读取，未拼入也不报错：名册不在
 *     明说还没认全，个人账户不在请客会被婉拒、聊天照常）；
 *     拼版清单加本文件一块，并同步 twin 仓库 sandbox/ 镜像
 *     再拼版；
 *   - 挂载：创始人私人生活页 social350Mount(el, rerender)
 *     一行（rerender 为整页重画回调，不给则卡内自重画）；
 *     或 social350CardHTML() 摆卡 + social350Bind(root,
 *     rerender) 绑按钮；点人展开详情即本版可见交互改进；
 *   - 读档后调 social350Restore(存档里的 cross.social350，
 *     旧档传 undefined 清残留）；消息只读读 social350Tips()。
 * 函数名查重：social350 / _soc350 前缀在 sandbox 内除既有
 * 接线（founder-ui 挂载、save 读档）外无重名（2026-12-16
 * grep 核过）。 */
var _soc350Params = {
  coffeeYuan: 38,       /* 请喝咖啡，老板个人账户出 */
  mealYuan: 168,        /* 请吃饭，老板个人账户出 */
  peopleCap: 12,        /* 身边认得的人约十二位，照名册来 */
  memCap: 8,            /* 每人留最近八条共同经历 */
  tipsCap: 12,          /* 朋友捎来的话留最近十二条 */
  tipCooldownDays: 4,   /* 消息数日才有一条，不天天有 */
  deltaCap: 8,          /* 单次来往任一维至多动八分 */
  relCap: 256,          /* 关系账至多记这么多人（满了先收最久没来往的） */
};
var _soc350Acts = [
  { id: 'chat', name: '聊天', costYuan: 0, when: '在店门口站着聊一会儿，不花钱' },
  { id: 'coffee', name: '请喝咖啡', costYuan: _soc350Params.coffeeYuan, when: '去街角咖啡馆坐坐，你请客' },
  { id: 'meal', name: '请吃饭', costYuan: _soc350Params.mealYuan, when: '找家小馆子吃顿饭，你请客' },
];
var _soc350Msg = '';
var _soc350Sel = null; /* 卡上眼下点开的人，只记在眼前、不进存档 */

/* ---------- 小工具 ---------- */
function _soc350Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _soc350Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _soc350BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _soc350Hash(str) {
  var h = 2166136261;
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _soc350U(seed, salt) {
  return (_soc350Hash(seed + '|' + salt) % 10000) / 10000;
}
function _soc350Pick(list, seed, salt) {
  return list[_soc350Hash(seed + '|' + salt) % list.length];
}
function _soc350Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _soc350Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _soc350Money(yuan) {
  return '¥' + Math.round(yuan || 0).toLocaleString('zh-CN');
}
function _soc350Act(actId) {
  var found = null;
  _soc350Acts.forEach(function (a) { if (a.id === actId) found = a; });
  return found;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _soc350HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.social350 && typeof GAME.state.cross.social350 === 'object' &&
      !Array.isArray(GAME.state.cross.social350));
  } catch (e) { return false; }
}
function _soc350Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, rel: {}, tips: [], lastTipDay: 0,
    stats: { chats: 0, coffees: 0, meals: 0, costTotal: 0 } };
}
function _soc350Dim(v) { return Math.round(_soc350Num(v, 0, 100, 0)); }
/* 坏档清洗：原型键、认不出的人、五维天文数、假动作、未来日
 * 子、多余格子一律收回界内。只清洗已有状态，不给旧档添格。 */
function _soc350Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _soc350Day();
  st.v = 1;
  st.seq = Math.round(_soc350Num(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_soc350Num(st.engagedDay, 0, 100000, 0)));
  st.lastTipDay = Math.min(today, Math.round(_soc350Num(st.lastTipDay, 0, 100000, 0)));
  var rel = {};
  var raw = (st.rel && typeof st.rel === 'object' && !Array.isArray(st.rel)) ? st.rel : {};
  var relList = [];
  Object.keys(raw).slice(0, 1200).forEach(function (k) {
    if (_soc350BadId(k) || !/^soc[0-9a-f]{8}$/.test(k)) return;
    var r = raw[k];
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    var last = {};
    var rawLast = (r.last && typeof r.last === 'object' && !Array.isArray(r.last)) ? r.last : {};
    /* 本账三样来往 + 场所那边四样活动的日子键（351 前缀）都认，
     * 只看这张卡不把场所日子键收走。 */
    _soc350Acts.map(function (a) { return a.id; })
      .concat(['351walk', '351gather', '351gift', '351talk'])
      .forEach(function (actId) {
        if (rawLast[actId] != null) {
          last[actId] = Math.min(today, Math.round(_soc350Num(rawLast[actId], 0, 100000, 0)));
        }
      });
    var mem = (Array.isArray(r.mem) ? r.mem : [])
      .filter(function (x) { return x && typeof x === 'object' && x.text; })
      .slice(0, _soc350Params.memCap)
      .map(function (x) {
        return { day: Math.min(today, Math.round(_soc350Num(x.day, 0, 100000, 0))),
          text: String(x.text).slice(0, 200) };
      });
    var entry = {
      familiar: _soc350Dim(r.familiar), trust: _soc350Dim(r.trust),
      intimate: _soc350Dim(r.intimate), liking: _soc350Dim(r.liking),
      conflict: _soc350Dim(r.conflict),
      metDay: Math.min(today, Math.round(_soc350Num(r.metDay, 0, 100000, 0))),
      last: last, mem: mem,
    };
    var recent = entry.metDay;
    Object.keys(last).forEach(function (actId) {
      if (last[actId] > recent) recent = last[actId];
    });
    relList.push({ id: k, entry: entry, recent: recent });
  });
  /* 记满时先收最久没来往的，眼下真来往的人不被旧账挤掉
   * （挤掉会让同日防刷失效、请客连点重复扣钱）。 */
  relList.sort(function (a, b) { return b.recent - a.recent; });
  relList.slice(0, _soc350Params.relCap).forEach(function (x) {
    rel[x.id] = x.entry;
  });
  st.rel = rel;
  st.tips = (Array.isArray(st.tips) ? st.tips : [])
    .filter(function (x) {
      return x && typeof x === 'object' && x.text &&
        ['lease', 'rival', 'supply'].indexOf(x.kind) >= 0;
    })
    .slice(0, _soc350Params.tipsCap)
    .map(function (x) {
      return {
        day: Math.min(today, Math.round(_soc350Num(x.day, 0, 100000, 0))),
        personId: /^soc[0-9a-f]{8}$/.test(String(x.personId || '')) ? String(x.personId) : '',
        from: String(x.from || '').slice(0, 40),
        kind: x.kind, text: String(x.text).slice(0, 300),
      };
    });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    chats: Math.round(_soc350Num(stats.chats, 0, 100000, 0)),
    coffees: Math.round(_soc350Num(stats.coffees, 0, 100000, 0)),
    meals: Math.round(_soc350Num(stats.meals, 0, 100000, 0)),
    costTotal: Math.round(_soc350Num(stats.costTotal, 0, 100000000, 0)),
  };
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'rel', 'tips', 'lastTipDay', 'stats'].indexOf(k) < 0) {
      delete st[k];
    }
  });
  return st;
}
function _soc350Peek() {
  if (!_soc350HasState()) return null;
  try { return _soc350Clean(GAME.state.cross.social350); } catch (e) { return null; }
}
function _soc350Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_soc350HasState()) GAME.state.cross.social350 = _soc350Blank(_soc350Day());
  return _soc350Clean(GAME.state.cross.social350);
}
/* 读档后以存档为准：传存档里的 social350，旧档传 undefined
 * 删掉残留，不串档。 */
function social350Restore(saved) {
  if (arguments.length === 0) return _soc350Peek();
  _soc350Msg = ''; _soc350Sel = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.social350 = _soc350Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.social350;
  }
  return _soc350Peek();
}

/* ---------- 人物：读既有名册，补人格档案 ---------- */
function _soc350Store() {
  var list = null;
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores &&
        Array.isArray(GAME.state.stores.list)) list = GAME.state.stores.list;
  } catch (e) {}
  if (!list) return null;
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (s && !_soc350BadId(s.id) && (!s.status || s.status === '营业中')) return s;
  }
  return null;
}
var _soc350Interests = ['晨跑', '探店吃新馆子', '喝茶', '摄影', '钓鱼', '种花草',
  '读书', '看电影', '打羽毛球', '在家烘焙', '下棋', '逛菜市场', '骑行', '听老歌'];
var _soc350Values = ['重家庭', '重事业', '重安稳', '重自由', '重情义', '重体面'];
var _soc350Moods = ['近来心情不错', '近来有些疲惫', '近来心里装着事',
  '近来日子平平淡淡', '近来干劲挺足', '近来想歇一歇'];
var _soc350KinByFamily = {
  '三口之家': '和爱人孩子住一起，周末多半陪家人',
  '四口之家': '家里两个孩子，日子围着孩子转',
  '小两口': '和爱人住一起，还没要孩子',
  '单身独住': '一个人住，父母在老家，常打电话',
  '住宿舍': '住宿舍，和室友处得不错',
  '与同学合租': '和同学合租，饭搭子就是室友',
  '与朋友合租': '和朋友合租，周末常一起做饭',
  '与老人同住': '和老人住一起，照应得上',
  '老两口': '老两口过日子，儿女在外地',
  '独住': '一个人住，邻居常来串门',
  '与子女同住': '和儿女住一起，帮着带孙辈',
};
/* 与行当沾不沾边：开店的、跑供应的、懂铺面的，处熟了能捎
 * 来租赁/竞争/供应链的消息。按营生认，认不出就不算。 */
function _soc350IndustryOf(job, kindId) {
  var j = String(job || '');
  if (/供应|批发|物流|配送|菜市场|摊主/.test(j)) return { industry: true, kind: 'supply', kindName: '供应链' };
  if (/地产|中介|物业|租赁/.test(j)) return { industry: true, kind: 'lease', kindName: '铺面租赁' };
  if (/餐饮|咖啡|烘焙|饭店|餐馆|小吃/.test(j)) return { industry: true, kind: 'rival', kindName: '同行竞争' };
  if (/店主|超市|便利店|药店|理发店|打印店/.test(j)) {
    return { industry: true, kind: kindId === 'shopkeeper' ? 'lease' : 'rival',
      kindName: kindId === 'shopkeeper' ? '铺面租赁' : '同行竞争' };
  }
  if (/销售|银行|会计/.test(j)) return { industry: true, kind: 'rival', kindName: '同行竞争' };
  return { industry: false, kind: null, kindName: null };
}
function _soc350Persona(seed, p, today) {
  var uSocial = _soc350U(seed, 'social');
  var social = uSocial < 0.38 ? '外向' : uSocial < 0.72 ? '慢热' : '内向';
  var temper = _soc350U(seed, 'temper') < 0.5 ? '理性' : '感性';
  /* 花钱性子与对价格计不计较咬合：越计较越节俭 */
  var spendScore = _soc350Num(p.priceSens, 0, 1, 0.5) * 0.6 + _soc350U(seed, 'spend') * 0.4;
  var spend = spendScore > 0.58 ? '节俭' : spendScore < 0.34 ? '大方' : '适中';
  var i1 = _soc350Pick(_soc350Interests, seed, 'int1');
  var i2 = _soc350Pick(_soc350Interests, seed, 'int2');
  if (i2 === i1) i2 = _soc350Interests[(_soc350Interests.indexOf(i1) + 5) % _soc350Interests.length];
  return {
    social: social, temper: temper, spend: spend,
    interests: [i1, i2],
    values: _soc350Pick(_soc350Values, seed, 'values'),
    /* 心情按周慢慢变，同一周里打开几次都是同一副样子 */
    mood: _soc350Pick(_soc350Moods, seed, 'mood' + Math.floor(Math.max(0, today - 1) / 7)),
    kin: _soc350KinByFamily[String(p.family || '')] || '家里情况还没聊起过',
  };
}
/* 五维初值：跟本店越熟，熟悉与好感起步越高；信任亲密要靠
 * 真来往慢慢攒，起步克制；芥蒂起步近乎没有。 */
function _soc350SeedRel(seed, familiarity) {
  var fam = Math.round(_soc350Num(familiarity, 0, 1, 0) * 70);
  return {
    familiar: fam,
    trust: Math.round(fam * 0.55),
    intimate: Math.round(fam * 0.3),
    liking: Math.min(85, Math.round(18 + fam * 0.45)),
    conflict: _soc350Hash(seed + '|conflict') % 5,
  };
}
function _soc350StageOf(rel) {
  if (rel.conflict >= 45) return { id: 'rift', name: '有些芥蒂', mark: '▲' };
  var score = rel.familiar * 0.4 + rel.trust * 0.25 + rel.liking * 0.2 + rel.intimate * 0.15;
  if (score >= 66 && rel.familiar >= 55) return { id: 'close', name: '好友', mark: '★' };
  if (score >= 46) return { id: 'friend', name: '朋友', mark: '●' };
  if (score >= 26) return { id: 'acquaintance', name: '面熟', mark: '◐' };
  return { id: 'new', name: '还不太熟', mark: '○' };
}
function _soc350Degree(dim, v) {
  if (dim === 'familiar') return v >= 70 ? '很熟' : v >= 45 ? '挺熟' : v >= 22 ? '面熟' : '还不熟';
  if (dim === 'trust') return v >= 70 ? '很放心你' : v >= 45 ? '信得过你' : v >= 22 ? '还在慢慢看' : '还不太放心';
  if (dim === 'intimate') return v >= 70 ? '很亲近' : v >= 45 ? '亲近' : v >= 22 ? '不远不近' : '还隔着一层';
  if (dim === 'liking') return v >= 70 ? '很喜欢和你来往' : v >= 45 ? '对你有好感' : v >= 22 ? '平平淡淡' : '有些疏远';
  return v >= 45 ? '芥蒂不小' : v >= 18 ? '有点小别扭' : '没什么芥蒂';
}
/* 身边的人（只看不落键）：名册读不到明说还没认全，不编人。 */
function social350People() {
  var today = _soc350Day();
  var store = _soc350Store();
  var base = { known: false, storeId: null, storeName: null,
    dateTxt: _soc350Date(today), people: [], text: '' };
  if (!store) {
    base.text = '还没有营业的店，身边的人还没认全；等店开起来，门口的街坊慢慢就熟了。';
    return base;
  }
  base.storeId = store.id;
  base.storeName = String(store.name || '没名字的店');
  var roster = null;
  try {
    if (typeof popNearRosterOf === 'function') roster = popNearRosterOf(store.id, today);
  } catch (e) { roster = null; }
  if (!roster || !Array.isArray(roster.people) || !roster.people.length) {
    base.text = base.storeName + '门口的街坊还没认全，先在店里多露露面，过些日子再来看看。';
    return base;
  }
  var st = _soc350Peek();
  var people = [];
  var seenIds = {};
  roster.people.slice(0, _soc350Params.peopleCap).forEach(function (p) {
    if (!p || typeof p.name !== 'string' || !p.name) return;
    var seed = String(store.id) + '|' + p.name + '|' + String(p.job || '');
    var personId = 'soc' + ('0000000' + _soc350Hash(seed).toString(16)).slice(-8);
    if (seenIds[personId]) return; /* 同号只摆一位，不共用一本关系账 */
    seenIds[personId] = true;
    var saved = st && st.rel[personId] ? st.rel[personId] : null;
    var rel = saved
      ? { familiar: saved.familiar, trust: saved.trust, intimate: saved.intimate,
          liking: saved.liking, conflict: saved.conflict }
      : _soc350SeedRel(seed, p.familiarity);
    var stage = _soc350StageOf(rel);
    var ind = _soc350IndustryOf(p.job, p.kindId);
    people.push({
      personId: personId, name: p.name,
      kindId: p.kindId || null, kindName: String(p.kindName || ''),
      job: String(p.job || ''), ageBand: String(p.ageBand || ''),
      family: String(p.family || ''), slot: String(p.slot || ''),
      walkMinutes: _soc350Num(p.walkMinutes, 0, 120, null),
      diet: String(p.diet || ''), relation: String(p.relation || ''),
      persona: _soc350Persona(seed, p, today),
      industry: ind.industry, industryKind: ind.kind, industryKindName: ind.kindName,
      rel: rel, stage: stage.id, stageName: stage.name, stageMark: stage.mark,
      stageText: stage.id === 'rift'
        ? '你们之间有些芥蒂，见面都客气得生分。'
        : stage.id === 'close' ? '已经是无话不谈的好友了。'
        : stage.id === 'friend' ? '处成了朋友，见面能聊上半天。'
        : stage.id === 'acquaintance' ? '面熟了，见面会点头打招呼。'
        : '还不太熟，见过几次面。',
      degrees: {
        familiar: _soc350Degree('familiar', rel.familiar),
        trust: _soc350Degree('trust', rel.trust),
        intimate: _soc350Degree('intimate', rel.intimate),
        liking: _soc350Degree('liking', rel.liking),
        conflict: _soc350Degree('conflict', rel.conflict),
      },
      met: !!saved,
      lastActs: saved ? Object.assign({}, saved.last) : {},
      mem: saved ? saved.mem.map(function (m) {
        return { day: m.day, dateTxt: _soc350Date(m.day), text: m.text };
      }) : [],
    });
  });
  if (!people.length) {
    base.text = base.storeName + '门口的街坊还没认全，先在店里多露露面，过些日子再来看看。';
    return base;
  }
  base.known = true;
  base.people = people;
  var friends = people.filter(function (x) {
    return x.stage === 'friend' || x.stage === 'close';
  }).length;
  base.text = base.storeName + '门口认得' + people.length + '位街坊' +
    (friends ? '，其中' + friends + '位已经处成了朋友' : '') +
    '；点开谁，就能看看对方是个什么样的人。';
  return base;
}
function _soc350PersonById(personId) {
  if (_soc350BadId(personId) || typeof personId !== 'string') return null;
  var view = social350People();
  if (!view.known) return null;
  for (var i = 0; i < view.people.length; i++) {
    if (view.people[i].personId === personId) {
      return { person: view.people[i], view: view };
    }
  }
  return null;
}

/* ---------- 朋友捎来的话（只读列出） ---------- */
function social350Tips() {
  var st = _soc350Peek();
  if (!st) return [];
  return st.tips.map(function (t) {
    return { day: t.day, dateTxt: _soc350Date(t.day), personId: t.personId,
      from: t.from, kind: t.kind,
      kindName: t.kind === 'lease' ? '铺面租赁' : t.kind === 'supply' ? '供应链' : '同行竞争',
      text: t.text };
  });
}
var _soc350TipTexts = {
  lease: [
    '听说这条街往东走，临街有个铺面要转租，房东急着出手，租金还能谈；真假我不敢打包票，你自己去看看再定。',
    '有人说隔壁商圈下个月要腾出一间铺子，位置不差，就是转让费要得高；话是听来的，未必准，你自己掂量。',
    '听说街口那排铺子的房东打算整排续租，租金要往上走一截；是真是假还说不准，续约前多打听打听。',
  ],
  rival: [
    '听说对面街要新开一家同行，装修已经进场了，开业多半要打价格战；消息有真有假，你自己留意着。',
    '有人说附近几家店最近在悄悄涨价，客人抱怨不少；这话听听就好，未必准，别急着跟着动。',
    '听说有家连锁在这一带看铺子，想一口气开两家；真假难说，你心里有个数就行。',
  ],
  supply: [
    '听说最近冻品批发价要往上走，几家供货的都在囤货；话是听来的，未必准，进货前多比两家。',
    '有人说城郊新开了个冷链仓，配送能便宜一截，就是刚开业不稳当；真假自己掂量，别急着换。',
    '听说下个月蔬菜批发市场要整修，送货怕是要绕路；是真是假还说不准，提前和供货的打个招呼。',
  ],
};

/* ---------- 来往：聊天 / 请喝咖啡 / 请吃饭 ---------- */
function _soc350MemText(person, actId, today) {
  var seed = person.personId + '|' + today + '|' + actId;
  var name = person.name;
  if (actId === 'chat') {
    if (person.persona.social === '外向') {
      return _soc350Pick([
        '在店门口和' + name + '聊了半天，把周边几条街的吃食数了个遍。',
        '和' + name + '站在店门口聊街坊间的闲事，笑声引得路人回头。',
      ], seed, 'mem');
    }
    if (person.persona.social === '内向') {
      return _soc350Pick([
        '和' + name + '简单聊了几句，话不多，但句句实在。',
        '在店门口和' + name + '聊了聊近况，慢慢打开了话匣子。',
      ], seed, 'mem');
    }
    return _soc350Pick([
      '和' + name + '在店门口聊了聊最近的日子，越聊越投机。',
      '和' + name + '聊起' + person.persona.interests[0] + '，发现还挺有共同话题。',
    ], seed, 'mem');
  }
  if (actId === 'coffee') {
    return _soc350Pick([
      '请' + name + '在街角咖啡馆坐了坐，聊了聊各自的近况。',
      '和' + name + '喝了杯咖啡，聊起家里最近的事。',
    ], seed, 'mem');
  }
  if (person.persona.spend === '节俭') {
    return '请' + name + '吃了顿饭，直说别破费，下次请回来。';
  }
  return _soc350Pick([
    '请' + name + '在小馆子吃了顿饭，聊得很尽兴。',
    '和' + name + '边吃边聊，把行当里的门道讲了不少。',
  ], seed, 'mem');
}
function _soc350Deltas(person, actId) {
  var d = { familiar: 0, trust: 0, intimate: 0, liking: 0, conflict: 0 };
  var social = person.persona.social, spend = person.persona.spend;
  if (actId === 'chat') {
    d.familiar = social === '外向' ? 6 : social === '慢热' ? 4 : 3;
    d.liking = person.persona.temper === '感性' ? 3 : 2;
    d.trust = 1;
    d.intimate = person.rel.familiar >= 35 ? 2 : 1;
    d.conflict = -1;
  } else if (actId === 'coffee') {
    d.familiar = social === '内向' ? 3 : 4;
    d.liking = spend === '节俭' ? 3 : 4;
    d.trust = 2; d.intimate = 2; d.conflict = -1;
  } else {
    d.familiar = 5; d.trust = 3; d.intimate = 4;
    d.liking = spend === '大方' ? 6 : spend === '节俭' ? 2 : 5;
    d.conflict = spend === '节俭' ? 0 : -1;
  }
  Object.keys(d).forEach(function (k) {
    d[k] = Math.max(-_soc350Params.deltaCap, Math.min(_soc350Params.deltaCap, d[k]));
  });
  return d;
}
function social350Interact(personId, actId) {
  var act = _soc350Act(actId);
  if (!act) {
    return { ok: false, reason: 'act',
      msg: '来往就这几样：聊天、请喝咖啡、请吃饭，选一样再来。' };
  }
  var found = _soc350PersonById(personId);
  if (!found) {
    return { ok: false, reason: 'person',
      msg: '没认出这是谁，先看看身边认得的人再定。' };
  }
  var person = found.person;
  var today = _soc350Day();
  /* 一天至多一次：先看账（不落键）再决定，拒绝零副作用 */
  var peek = _soc350Peek();
  var saved = peek && peek.rel[personId] ? peek.rel[personId] : null;
  if (saved && saved.last[actId] === today) {
    return { ok: false, reason: 'today',
      msg: '今天已经和' + person.name + act.name.replace(/^请/, '') +
        '过了，明天再约，别把人累着。' };
  }
  var costC = act.costYuan * 100;
  if (costC > 0) {
    if (typeof _fdrBankC !== 'function' || typeof _fdrBankAddC !== 'function') {
      return { ok: false, reason: 'bank',
        msg: '你个人账户的账还没对上，先不请客；聊天不花钱，照样能聊。' };
    }
    var bankC = null;
    try { bankC = _fdrBankC(); } catch (e) { bankC = null; }
    if (typeof bankC !== 'number' || !isFinite(bankC)) {
      return { ok: false, reason: 'bank',
        msg: '你个人账户的账还没对上，先不请客；聊天不花钱，照样能聊。' };
    }
    if (bankC < costC) {
      return { ok: false, reason: 'balance',
        msg: '你个人账户里只剩' + _soc350Money(Math.max(0, Math.floor(bankC / 100))) +
          '，不够' + act.name + '的' + _soc350Money(act.costYuan) +
          '；私人请客不能动公司的钱，先聊聊天吧。' };
    }
  }
  var hadState = _soc350HasState();
  var st = _soc350Ensure();
  if (!st) {
    return { ok: false, reason: 'state', msg: '眼下记不下这段来往，过会儿再试。' };
  }
  if (costC > 0) {
    var paid = false;
    try { paid = !!_fdrBankAddC(-costC); } catch (e) { paid = false; }
    if (!paid) {
      if (!hadState) delete GAME.state.cross.social350; /* 拒绝不留痕 */
      return { ok: false, reason: 'bank',
        msg: '你个人账户这笔钱划不出去，先不请客；聊天不花钱，照样能聊。' };
    }
  }
  var entry = st.rel[personId];
  if (!entry) {
    entry = { familiar: person.rel.familiar, trust: person.rel.trust,
      intimate: person.rel.intimate, liking: person.rel.liking,
      conflict: person.rel.conflict, metDay: today, last: {}, mem: [] };
    st.rel[personId] = entry;
  }
  var beforeStage = _soc350StageOf(entry);
  var want = _soc350Deltas(person, actId);
  var applied = {};
  ['familiar', 'trust', 'intimate', 'liking', 'conflict'].forEach(function (k) {
    var next = Math.max(0, Math.min(100, entry[k] + want[k]));
    applied[k] = next - entry[k];
    entry[k] = next;
  });
  entry.last[actId] = today;
  if (!entry.metDay) entry.metDay = today;
  var memText = _soc350MemText(person, actId, today);
  entry.mem.unshift({ day: today, text: memText });
  if (entry.mem.length > _soc350Params.memCap) entry.mem.length = _soc350Params.memCap;
  st.seq += 1;
  if (actId === 'chat') st.stats.chats += 1;
  else if (actId === 'coffee') st.stats.coffees += 1;
  else st.stats.meals += 1;
  st.stats.costTotal += act.costYuan;
  var afterStage = _soc350StageOf(entry);
  /* 人脉捎话：行当里的人、处成朋友、聊天时偶尔带一条消息；
   * 数日冷却，只记录展示，不送钱不改经营账。 */
  var tip = null;
  if (actId === 'chat' && person.industry &&
      (afterStage.id === 'friend' || afterStage.id === 'close') &&
      today - st.lastTipDay >= _soc350Params.tipCooldownDays &&
      _soc350Hash(personId + '|tip|' + today) % 3 !== 0) {
    var kind = person.industryKind || 'rival';
    tip = { day: today, dateTxt: _soc350Date(today), personId: personId,
      from: person.name, kind: kind,
      kindName: kind === 'lease' ? '铺面租赁' : kind === 'supply' ? '供应链' : '同行竞争',
      text: _soc350Pick(_soc350TipTexts[kind], personId + '|' + today, 'tip') };
    st.tips.unshift({ day: tip.day, personId: tip.personId, from: tip.from,
      kind: tip.kind, text: tip.text });
    if (st.tips.length > _soc350Params.tipsCap) st.tips.length = _soc350Params.tipsCap;
    st.lastTipDay = today;
  }
  var msg = memText;
  if (costC > 0) msg += '花了你个人账户' + _soc350Money(act.costYuan) + '。';
  if (actId === 'meal' && person.persona.spend === '节俭') {
    msg += person.name + '是节俭的人，临走还念叨下次别这么破费。';
  }
  if (afterStage.id !== beforeStage.id) {
    msg += '你们的关系近了一步，如今算是' + afterStage.name + '了。';
  }
  if (tip) {
    msg += '聊着聊着，' + person.name + '还捎了句话：' + tip.text;
  }
  _soc350Sel = personId;
  var fresh = _soc350PersonById(personId);
  return { ok: true, msg: msg, act: actId, actName: act.name,
    costYuan: act.costYuan, dateTxt: _soc350Date(today),
    person: fresh ? fresh.person : person, deltas: applied,
    stage: afterStage.id, stageName: afterStage.name, tip: tip };
}

/* ---------- 卡片：点人展开详情（只看不落键） ---------- */
function _soc350BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid rgba(128,128,128,.45);' +
    'background:rgba(128,128,128,.12);color:inherit;cursor:' +
    (disabled ? 'default' : 'pointer') + ';opacity:' + (disabled ? '.55' : '1');
}
function social350CardHTML(selectedId) {
  var view = social350People();
  var today = _soc350Day();
  var selId = selectedId != null ? selectedId : _soc350Sel;
  var html = '<div class="social350-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '店门口来来往往的街坊，慢慢就成了认识的人；点开谁，看看对方是个什么样的人。' +
    '</div>';
  if (_soc350Msg) {
    html += '<div role="status" style="margin:6px 0">' + _soc350Esc(_soc350Msg) + '</div>';
  }
  if (!view.known) {
    html += '<div style="margin:6px 0">' + _soc350Esc(view.text) + '</div></div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _soc350Esc(view.text) + '</div>';
  var tips = social350Tips();
  if (tips.length) {
    html += '<div style="margin:8px 0"><div style="font-weight:600">朋友捎来的话</div>' +
      '<div style="opacity:.75;font-size:12px">这些话有真有假，自己掂量着听，别全当准信儿。</div>';
    tips.slice(0, 3).forEach(function (t) {
      html += '<div style="padding:4px 0;border-top:1px solid rgba(128,128,128,.25)">' +
        '<span style="opacity:.75;font-size:12px">' + _soc350Esc(t.dateTxt) + ' · ' +
        _soc350Esc(t.from) + ' · ' + _soc350Esc(t.kindName) + '</span><div>' +
        _soc350Esc(t.text) + '</div></div>';
    });
    html += '</div>';
  }
  view.people.forEach(function (p) {
    var open = selId === p.personId;
    html += '<div style="border-top:1px solid rgba(128,128,128,.25)">';
    html += '<button type="button" data-soc350-person="' + _soc350Esc(p.personId) +
      '" aria-expanded="' + (open ? 'true' : 'false') +
      '" style="display:block;width:100%;text-align:left;min-height:44px;' +
      'padding:8px 4px;background:none;border:none;color:inherit;cursor:pointer">' +
      '<span style="font-weight:600">' + _soc350Esc(p.name) + '</span>' +
      ' <span style="opacity:.75;font-size:12px">' + _soc350Esc(p.job) +
      (p.ageBand ? ' · ' + _soc350Esc(p.ageBand) : '') + '</span>' +
      ' <span>' + p.stageMark + ' ' + _soc350Esc(p.stageName) + '</span>' +
      (open ? ' <span aria-hidden="true">▾</span>' : ' <span aria-hidden="true">▸</span>') +
      '</button>';
    if (open) {
      var per = p.persona;
      html += '<div style="padding:2px 4px 10px">';
      html += '<div style="opacity:.85;font-size:12px">' +
        _soc350Esc(per.social) + '、' + _soc350Esc(per.temper) + '，花钱' +
        _soc350Esc(per.spend) + '；喜欢' + _soc350Esc(per.interests.join('、')) +
        '；' + _soc350Esc(per.values) + '。' + _soc350Esc(per.mood) + '。' +
        _soc350Esc(per.kin) + '。' +
        (p.slot ? '常在' + _soc350Esc(p.slot) + '来店里' : '') +
        (p.diet ? '，爱吃' + _soc350Esc(p.diet) : '') + '。</div>';
      html += '<div style="margin:6px 0">' + _soc350Esc(p.stageText) + '</div>';
      html += '<div style="opacity:.85;font-size:12px">' +
        '熟悉：' + _soc350Esc(p.degrees.familiar) +
        ' · 信任：' + _soc350Esc(p.degrees.trust) +
        ' · 亲密：' + _soc350Esc(p.degrees.intimate) +
        ' · 好感：' + _soc350Esc(p.degrees.liking) +
        ' · 芥蒂：' + _soc350Esc(p.degrees.conflict) + '</div>';
      if (p.mem.length) {
        html += '<div style="margin-top:6px;font-weight:600">一起经历过的事</div>';
        p.mem.forEach(function (m) {
          html += '<div style="opacity:.85;font-size:12px;padding:2px 0">' +
            _soc350Esc(m.dateTxt) + '，' + _soc350Esc(m.text) + '</div>';
        });
      } else {
        html += '<div style="opacity:.75;font-size:12px;margin-top:6px">' +
          '还没正经聊过，见面打个招呼，慢慢就熟了。</div>';
      }
      html += '<div style="margin-top:6px">';
      _soc350Acts.forEach(function (a) {
        var doneToday = p.lastActs[a.id] === today;
        var label = doneToday
          ? '今天' + a.name.replace(/^请/, '') + '过了'
          : a.name + (a.costYuan ? ' ' + _soc350Money(a.costYuan) : '（不花钱）');
        html += '<button type="button" data-soc350-act="' +
          _soc350Esc(p.personId + '|' + a.id) + '"' +
          (doneToday ? ' disabled' : '') +
          ' style="' + _soc350BtnStyle(doneToday) + '">' +
          _soc350Esc(label) + '</button>';
      });
      html += '</div>';
      html += '<div style="opacity:.75;font-size:12px">' +
        '请客花的是你个人账户的钱，不动公司的账；同一件事一天一次，细水长流。</div>';
      html += '</div>';
    }
    html += '</div>';
  });
  html += '</div>';
  return html;
}
function social350Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _soc350Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-soc350-person]').forEach(function (b) {
    if (b._soc350Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._soc350Bound = true;
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-soc350-person');
      _soc350Sel = (_soc350Sel === id) ? null : id;
      done('');
    });
  });
  root.querySelectorAll('[data-soc350-act]').forEach(function (b) {
    if (b._soc350Bound) return;
    b._soc350Bound = true;
    b.addEventListener('click', function () {
      var parts = String(b.getAttribute('data-soc350-act') || '').split('|');
      var r = social350Interact(parts[0], parts[1]);
      done(r && r.msg);
    });
  });
}
/* 创始人私人生活页挂载：整张卡摆到眼前，点人展开、来往后重画。 */
function social350Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>认识的人</h4><div id="social350Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#social350Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = social350CardHTML();
    social350Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
