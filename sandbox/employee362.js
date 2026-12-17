/* ================= 门店员工运营（sandbox/employee362.js）v3.62 =================
 * 六套门店运营账的第五套第一步：老板选一家店，看这家店
 * 有多少人、五岗各缺几人、本月招聘培训工服劳保员工餐宿
 * 舍离职替补花了多少钱，再亲手安排全员培训、替补招募
 * 两件真事。
 *
 * 读数从哪来（只读现账，不另造一本）：
 *   - 员工人数读门店现账 store.staff，座位、业态、营业状
 *     态同读门店现账；人数没记上就明说暂缺，不编人。
 *   - 岗位构成读班组岗位现账 storeCrew344View：店长/厨
 *     师/服务员/收银/打包五岗应到、当班、缺几人、排班
 *     档与最缺哪岗照原账摆。那本账不在场、或人数座位缺
 *     一样算不出分岗，就明说岗位分工暂缺，只摆总人数，
 *     不自己再分一遍岗，免得两处分法对不上。
 *   - 本月员工分项花费读总账流水 GAME.state.money.
 *     journal 里挂这家店号的流水：人工工资认 labor 科
 *     目合计；招聘、培训、工服劳保、员工餐、宿舍、离职
 *     替补六项按流水摘要里写的事项认（labor 与 misc 两
 *     科目都看）。流水里没有那一项就明说暂缺，不摆零——
 *     零和没记上是两回事。分项与人工工资是同一本账里看
 *     的两面，只作对照，不把分项再加进工资里算第二遍。
 *     本卡自己办的培训与替补招募不在分项里重复认，单列
 *     在本卡台账，同一笔钱只算一回。
 *   - 人手要不要紧只看已知缺口分档（平稳 / 留意 / 挂着
 *     事 / 要紧），不另造系数、不加权打分；缺口账暂缺就
 *     不判，卡上明说。
 *
 * 跨系统因果一条（只读传导，不双计）：
 *   缺口大时把人手吃紧同门店健康分、顾客评分现账摆在一
 *   起提醒老板：人手不够招呼跟不上，评价与巡检都容易受
 *   牵连。本卡只提醒、不改健康分与顾客评分、不另算来客
 *   好处——借调替班的好处仍由班组岗位那边一处进账，培
 *   训与招募的效果只记本卡台账（哪天办的、几个人、花多
 *   少、哪天复核），不改店员总数、不改排班、不叠改现
 *   账，同一批人不重复算。招来的人真到岗后人数怎么记，
 *   仍走门店与人事原账，本卡不替它添人。
 *
 * 钱怎么走（每件动作只经一处出口、挂店号、带凭证）：
 *   - 全员培训、替补招募真扣公司现金，经
 *     GAME.mut.money.spend 一处、科目 misc、bizRef 挂这
 *     家店号、凭证号写进摘要。培训费按店员人数计，招募
 *     费按这回招几人计（至多三人，含面试、入职体检与工
 *     服劳保），依据写进凭证。
 *   - 全员培训须店员人数有账才办（人数暂缺不凭空花
 *     钱），同店三十天内只办一回；上回培训还没到九十天
 *     周期、人手又不吃紧的，先不重复花钱。
 *   - 替补招募须岗位缺口有账且真缺人才办（缺口暂缺或
 *     五岗已齐都不花钱），同店四十五天内只办一回；上回
 *     招募还没到九十天、缺口又不大的，先等这批人到岗站
 *     稳再看。招募只记台账与预计到岗复核日，不直接把店
 *     员总数加上去。
 *   - 拒绝零副作用：假店、店没营业、依据暂缺、五岗已
 *     齐、冷却没到、还没到期、现金不够，一律整笔不动—
 *     —不扣钱、不落键、不留半张凭证。大额另走与其它部
 *     门同一道核对门（governanceMajorExecuteGate 守卫
 *     读）。
 * 状态挂 GAME.state.cross.employee362（随全量克隆进存
 * 档，存档格式仍为 1），懒种子：只看卡、选店都不落键，
 * 第一次真办事才落键；旧档没有这一格照常打开，开局零
 * 变化。读档清洗只认白名单字段，原型键和多余格子写不
 * 进来，未来的日子收回。
 * 文案只写游戏世界的事，日期一律年月日，按钮不小于
 * 44px，状态带字带形不只靠颜色，卡面深玻璃、暖象牙、
 * 墨绿、黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 store-crew-ops.js 之后（岗位构成
 *     读那本现账），不在场也守卫降级、明说暂缺。员工分
 *     项读总账流水原账，无硬依赖文件顺序要求。
 *   - 界面：总部总览 hq.js secHQ 总览段、compliance360
 *     那一格之后照同款加独立容器一行：
 *       var _emp362Box = document.createElement('div');
 *       _emp362Box.id = 'employee362Box';
 *       B.appendChild(_emp362Box);
 *       if (typeof employee362Mount === 'function')
 *         employee362Mount(_emp362Box);
 *     或摆 employee362CardHTML(店id) 后
 *     employee362Bind(box, 重画函数) 绑按钮。只读数据调
 *     employee362View(店id)，动作调
 *     employee362Train(店id) / employee362Recruit(店id)。
 *   - 日界：不需要。冷却、下回日子都是看卡时按日子现算。
 *   - 读档后调 employee362Restore(存档里的
 *     cross.employee362，旧档传 undefined 清残留)。
 * 函数名查重：employee362 / _employee362 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过，node_modules 除外）。
 */
var _employee362Params = {
  trainCoolDays: 30,     /* 同店全员培训冷却 */
  trainCycleDays: 90,    /* 全员培训一轮管九十天 */
  recruitCoolDays: 45,   /* 同店替补招募冷却 */
  recruitCycleDays: 90,  /* 替补招募一轮九十天内先看这批人站稳 */
  recruitArriveDays: 14, /* 招募后预计到岗复核的日子 */
  recruitMaxHeads: 3,    /* 一回至多招三人 */
  trainPerHead: 180,     /* 培训费每人 */
  recruitPerHead: 1200,  /* 招募费每人，含面试体检工服劳保 */
  entryCap: 80,          /* 员工台账留最近这么多张凭证 */
  storeCap: 2000,
};
var _employee362CostItems = [
  { key: 'hire', name: '招聘', words: ['招聘', '招募'] },
  { key: 'train', name: '培训', words: ['培训'] },
  { key: 'uniform', name: '工服劳保', words: ['工服', '劳保', '工作服'] },
  { key: 'meal', name: '员工餐', words: ['员工餐', '餐补'] },
  { key: 'dorm', name: '宿舍', words: ['宿舍', '住宿'] },
  { key: 'turnover', name: '离职替补', words: ['离职', '替补', '补偿'] },
];
var _employee362SelStore = null; /* 卡上点选的门店，只存页面变量 */
var _employee362Msg = '';

/* ---------- 小工具 ---------- */
function _employee362Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _employee362Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _employee362BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
/* 店号只认短字符串或有限数字，对象数组塞进来一律不认。 */
function _employee362OkStoreId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_employee362BadId(id);
}
function _employee362Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _employee362Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _employee362Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _employee362Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _employee362Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _employee362LevelTxt(level) {
  if (level == null) return '? 暂缺';
  return ['● 平稳', '▲ 留意', '▲ 挂着事', '✕ 要紧'][level] || '? 暂缺';
}
function _employee362Ym(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _employee362HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.employee362 &&
      typeof GAME.state.cross.employee362 === 'object' &&
      !Array.isArray(GAME.state.cross.employee362));
  } catch (e) { return false; }
}
function _employee362Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, stores: {}, entries: [] };
}
/* 坏档清洗：只认白名单字段，日子收回今天之前，原型键和多
 * 余格子一律丢掉。只清洗已有状态，不给旧档添格。 */
function _employee362Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _employee362Day();
  var dayOr0 = function (v) {
    var n = Math.round(_employee362Num(v, 0, 100000, 0));
    return n > today ? 0 : n;
  };
  var stores = {};
  var _realIds365 = null;
  try { var _l365 = GAME.state.stores.list; if (Array.isArray(_l365) && _l365.length) { _realIds365 = {}; _l365.forEach(function (s) { if (s) _realIds365[String(s.id)] = 1; }); } } catch (e) {}
  var rawS = (st.stores && typeof st.stores === 'object' && !Array.isArray(st.stores))
    ? st.stores : {};
  Object.keys(rawS).slice(0, 4000).forEach(function (k) {
    if (Object.keys(stores).length >= _employee362Params.storeCap) return;
    var o = rawS[k];
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (!_employee362OkStoreId(o.storeId)) return;
    var key = String(o.storeId);
    if (stores[key]) return;
    if (_realIds365 && !_realIds365[key]) return;
    stores[key] = {
      storeId: o.storeId,
      lastTrainDay: dayOr0(o.lastTrainDay),
      lastRecruitDay: dayOr0(o.lastRecruitDay),
      trainCount: Math.round(_employee362Num(o.trainCount, 0, 10000, 0)),
      recruitCount: Math.round(_employee362Num(o.recruitCount, 0, 10000, 0)),
      recruitedHeads: Math.round(_employee362Num(o.recruitedHeads, 0, 10000, 0)),
    };
  });
  var kinds = { train: 1, recruit: 1 };
  var seen = Object.create(null);
  var entries = [];
  /* 全量验真、去重、排序后再截 entryCap：不先截一段，
   * 免得前面堆假记录把后面的真记录挤掉。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    if (!docNo || !kinds[o.kind] || seen[docNo] ||
        !_employee362OkStoreId(o.storeId)) return;
    seen[docNo] = true;
    var eDay = Math.min(today,
      Math.round(_employee362Num(o.day, 0, 100000, 0)));
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: o.kind,
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      amountYuan: Math.round(_employee362Num(o.amountYuan, 0, 10000, 0)),
      heads: Math.round(_employee362Num(o.heads, 0, 200, 0)),
      day: eDay,
      nextDay: Math.min(eDay + 180, Math.max(eDay,
        Math.round(_employee362Num(o.nextDay, eDay, eDay + 180, eDay)))),
      basis: String(o.basis || '').slice(0, 300),
    });
  });
  entries.sort(function (a, b) { return b.day - a.day; });
  if (entries.length > _employee362Params.entryCap) {
    entries = entries.slice(0, _employee362Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    var m = /-(\d+)$/.exec(o.docNo);
    if (m) seqSeen = Math.max(seqSeen, +m[1]);
  });
  return {
    v: 1,
    seq: Math.max(seqSeen,
      Math.round(_employee362Num(st.seq, 0, 1000000, entries.length))),
    engagedDay: Math.min(today,
      Math.round(_employee362Num(st.engagedDay, 0, 100000, 0))),
    stores: stores, entries: entries,
  };
}
function _employee362Peek() {
  if (!_employee362HasState()) return null;
  try {
    var clean = _employee362Clean(GAME.state.cross.employee362);
    if (clean) GAME.state.cross.employee362 = clean;
    return clean;
  } catch (e) { return null; }
}
function _employee362Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_employee362HasState()) {
    GAME.state.cross.employee362 = _employee362Blank(_employee362Day());
  }
  return _employee362Peek();
}
/* 读档后以存档为准：传存档里的 employee362，旧档传
 * undefined 删掉残留，不串档。 */
function employee362Restore(saved) {
  if (arguments.length === 0) return _employee362Peek();
  _employee362Msg = ''; _employee362SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.employee362 =
      _employee362Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.employee362;
  }
  return _employee362Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _employee362Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_employee362BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _employee362Store(storeId) {
  var list = _employee362Stores();
  if (storeId == null || storeId === '') {
    var found = null;
    list.forEach(function (s) {
      if (String(s.id) === String(_employee362SelStore)) found = s;
    });
    return found || list[0] || null;
  }
  var hit = null;
  list.forEach(function (s) { if (String(s.id) === String(storeId)) hit = s; });
  return hit;
}
function _employee362StaffOf(store) {
  return (store && typeof store.staff === 'number' && isFinite(store.staff) &&
    store.staff > 0) ? Math.min(200, Math.floor(store.staff)) : null;
}
function _employee362HealthOf(store) {
  var h = store ? +store.health : NaN;
  return (store && store.health != null && isFinite(h))
    ? Math.round(_employee362Num(h, 0, 100, 0)) : null;
}
function _employee362RatingOf(store) {
  var r = store ? +store.rating : NaN;
  return (store && store.rating != null && isFinite(r))
    ? Math.round(_employee362Num(r, 0, 5, 0) * 10) / 10 : null;
}
/* 岗位现账：读 storeCrew344View，读不到或分不出岗返回
 * null 明说暂缺，不自己再分一遍。 */
function _employee362CrewView(store) {
  try {
    if (typeof storeCrew344View !== 'function') return null;
    var v = storeCrew344View(store.id);
    return (v && v.known && Array.isArray(v.roles) && v.roles.length) ? v : null;
  } catch (e) { return null; }
}
/* 本月员工分项：读总账流水挂这家店号的 labor / misc，
 * 人工工资认 labor 合计，六项按摘要事项认；本卡自己的
 * 凭证不在分项里重复认。没认到就是暂缺，不摆零。 */
function _employee362Costs(store, today) {
  var ym = _employee362Ym(today);
  var items = _employee362CostItems.map(function (d) {
    return { key: d.key, name: d.name, known: false, amountYuan: null, count: 0,
      text: '本月' + d.name + '的账暂缺，先不编数，等流水记进来再看。' };
  });
  var out = {
    ym: ym, journalKnown: false,
    laborKnown: false, laborYuan: null, laborCount: 0,
    items: items,
  };
  var journal = null;
  try {
    journal = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money)
      ? GAME.state.money.journal : null;
  } catch (e) { journal = null; }
  if (!Array.isArray(journal)) return out;
  out.journalKnown = true;
  var laborC = 0;
  journal.slice(0, 20000).forEach(function (e) {
    if (!e || typeof e !== 'object' || !e.bizRef ||
        e.bizRef.type !== 'store' ||
        String(e.bizRef.id) !== String(store.id)) return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        _employee362Ym(e.day) !== ym) return;
    if (e.acct !== 'labor' && e.acct !== 'misc') return;
    var amtC = isFinite(+e.amountC)
      ? Math.max(-1000000000, Math.min(1000000000, Math.round(+e.amountC))) : 0;
    if (amtC >= 0) return; /* 只认花出去的 */
    if (e.acct === 'labor') { laborC += -amtC; out.laborCount++; }
    var memo = String(e.memo || '');
    if (/培训单 PX-|招募单 TB-/.test(memo)) return; /* 本卡的钱单列台账 */
    var _matched = false;
    _employee362CostItems.forEach(function (d, i) {
      if (_matched) return;
      var hit = d.words.some(function (w) { return memo.indexOf(w) >= 0; });
      if (!hit) return;
      _matched = true;
      var it = items[i];
      it.known = true;
      it.amountYuan = (it.amountYuan || 0) + Math.round(-amtC / 100);
      it.count++;
    });
  });
  if (out.laborCount > 0) {
    out.laborKnown = true;
    out.laborYuan = Math.round(laborC / 100);
  }
  items.forEach(function (it) {
    if (it.known) {
      it.text = '本月' + it.name + '花了 ' + _employee362Money(it.amountYuan) +
        '（' + it.count + ' 笔流水），照总账摘要认的。';
    }
  });
  return out;
}
function _employee362TrainCost(staff) {
  return {
    cost: Math.min(9000, Math.max(600,
      Math.round(staff * _employee362Params.trainPerHead / 10) * 10)),
    basis: '按 ' + staff + ' 人、每人 ' +
      _employee362Money(_employee362Params.trainPerHead) + ' 计',
  };
}
function _employee362RecruitCost(heads) {
  return {
    cost: heads * _employee362Params.recruitPerHead,
    basis: '招 ' + heads + ' 人、每人 ' +
      _employee362Money(_employee362Params.recruitPerHead) +
      ' 计（含面试、入职体检与工服劳保）',
  };
}

/* ---------- 员工视图（只看不落键） ---------- */
function employee362View(storeId) {
  var P = _employee362Params;
  var today = _employee362Day();
  var store = _employee362Store(storeId);
  var base = {
    known: false, day: today, dateTxt: _employee362Date(today),
    store: null,
    stores: _employee362Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店') };
    }),
    cashYuan: _employee362Cash(),
    staff: null, seats: null, onDuty: null, rosterTxt: '',
    roles: [], needTotal: null, gapTotal: null, worstRole: null,
    tightScore: null, level: null, levelTxt: _employee362LevelTxt(null),
    health: null, rating: null, remindTxt: '',
    costs: null, actions: null, entries: [], missing: [], text: '',
  };
  if (!store) {
    base.text = (storeId != null && storeId !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看员工。'
      : '眼下还没有门店，等第一家店开起来再看员工。';
    base.missing.push(base.text);
    return base;
  }
  var operating = !store.status || store.status === '营业中';
  base.store = {
    id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), kind: String(store.kind || ''),
    status: String(store.status || ''), operating: operating,
  };
  base.staff = _employee362StaffOf(store);
  base.seats = (typeof store.seats === 'number' && isFinite(store.seats) &&
    store.seats > 0) ? Math.min(1000, Math.floor(store.seats)) : null;
  base.health = _employee362HealthOf(store);
  base.rating = _employee362RatingOf(store);
  var crew = operating ? _employee362CrewView(store) : null;
  if (crew) {
    base.onDuty = (typeof crew.onDuty === 'number' && isFinite(crew.onDuty))
      ? Math.round(crew.onDuty) : null;
    base.rosterTxt = String(crew.rosterText || '').slice(0, 20);
    base.needTotal = (typeof crew.needTotal === 'number' && isFinite(crew.needTotal))
      ? Math.round(crew.needTotal) : null;
    base.gapTotal = (typeof crew.gapTotal === 'number' && isFinite(crew.gapTotal))
      ? Math.round(crew.gapTotal) : null;
    base.tightScore = (typeof crew.tightScore === 'number' && isFinite(crew.tightScore))
      ? Math.round(_employee362Num(crew.tightScore, 0, 100, 0)) : null;
    base.roles = crew.roles.slice(0, 10).map(function (r) {
      return {
        key: String((r && r.key) || '').slice(0, 40),
        name: String((r && r.name) || '岗位').slice(0, 20),
        need: Math.round(_employee362Num(r && r.need, 0, 200, 0)),
        have: Math.round(_employee362Num(r && r.have, 0, 200, 0)),
        gap: Math.round(_employee362Num(r && r.gap, 0, 200, 0)),
      };
    });
    if (crew.worstRole) {
      base.worstRole = {
        name: String(crew.worstRole.name || '').slice(0, 20),
        gap: Math.round(_employee362Num(crew.worstRole.gap, 0, 200, 0)),
      };
    }
  }
  if (base.staff == null) {
    base.missing.push(base.store.name +
      '店员人数的账暂缺，先不编人，等人数记进来再看岗位与培训。');
  } else if (!crew && operating) {
    base.missing.push(base.store.name +
      '岗位分工的账暂缺，五岗各缺几人先判不了，只摆总人数，不自己再分一遍岗。');
  }
  if (base.gapTotal != null) {
    base.level = base.gapTotal === 0 ? 0
      : base.gapTotal <= 2 ? 1
      : base.gapTotal <= 4 ? 2 : 3;
    base.levelTxt = _employee362LevelTxt(base.level);
  }
  base.costs = _employee362Costs(store, today);
  if (!base.costs.journalKnown) {
    base.missing.push(base.store.name +
      '本月员工花费的总账流水暂缺，招聘培训工服劳保员工餐宿舍离职替补都先不编数。');
  } else {
    if (!base.costs.laborKnown) {
      base.missing.push(base.store.name + '本月人工工资的流水暂缺，先不编数。');
    }
    base.costs.items.forEach(function (it) {
      if (!it.known) base.missing.push(it.text);
    });
  }
  if (base.health == null) {
    base.missing.push(base.store.name + '健康分的账暂缺，人手牵连巡检那截先不判。');
  }
  if (base.rating == null) {
    base.missing.push(base.store.name + '顾客评分的账暂缺，人手牵连评价那截先不判。');
  }
  /* 跨系统只读提醒：缺口同健康评分摆一起，不改原账。 */
  if (base.gapTotal != null && base.gapTotal >= 3) {
    base.remindTxt = '▲ 这家店当班缺 ' + base.gapTotal +
      ' 人，招呼跟不上，顾客评价与巡检都容易受牵连' +
      (base.health == null ? '' : '，眼下健康分 ' + base.health) +
      (base.rating == null ? '' : '、顾客评分 ' + base.rating.toFixed(1) + ' 分') +
      '。这里只提醒，不改健康分和顾客评分，借调替班仍走班组那边。';
  } else if (base.gapTotal != null && base.gapTotal > 0) {
    base.remindTxt = '▲ 这家店当班缺 ' + base.gapTotal +
      ' 人，忙时招呼会吃紧，先盯着评价与巡检，别等投诉攒起来。';
  } else if (base.gapTotal === 0) {
    base.remindTxt = '● 五岗都齐了，人手招呼得过来，照常把培训与排班盯紧就是。';
  } else {
    base.remindTxt = '岗位缺口的账暂缺，人手吃不吃紧先判不了，不凭空说没事。';
  }
  base.known = base.staff != null;
  /* 两件亲手动作能不能办 */
  var st = _employee362Peek();
  var rec = st ? st.stores[String(store.id)] : null;
  var train = base.staff != null ? _employee362TrainCost(base.staff)
    : { cost: 0, basis: '人数没记上，费用先算不了' };
  var heads = base.gapTotal != null && base.gapTotal > 0
    ? Math.min(P.recruitMaxHeads, base.gapTotal) : 0;
  var recruit = heads > 0 ? _employee362RecruitCost(heads)
    : { cost: 0, basis: '缺口没定下来，费用先算不了' };
  var mkAction = function (cfg) {
    var lastDay = rec ? rec[cfg.lastKey] : 0;
    var a = {
      kind: cfg.kind, name: cfg.name, cost: cfg.cost, costBasis: cfg.costBasis,
      heads: cfg.heads || 0,
      can: false, why: '',
      lastDay: lastDay || null,
      lastTxt: lastDay ? _employee362Date(lastDay) : '还没办过',
      nextDay: lastDay ? lastDay + cfg.cycleDays : null,
      nextTxt: lastDay ? _employee362Date(lastDay + cfg.cycleDays) : '办完再定',
      coolUntilDay: lastDay ? lastDay + cfg.coolDays : null,
    };
    if (!operating) {
      a.why = base.store.name + '眼下没在营业，等开起来再安排' + cfg.name + '。';
    } else if (!cfg.basisKnown) {
      a.why = cfg.missingWhy;
      if (cfg.noGap) a.noGap = true;
    } else if (lastDay && lastDay + cfg.coolDays > today) {
      a.why = '这家店' + _employee362Date(lastDay) + '刚办过' + cfg.name +
        '，先缓一缓，' + _employee362Date(lastDay + cfg.coolDays) +
        '之后再看要不要办。';
      a.cooldown = true;
    } else if (lastDay && lastDay + cfg.cycleDays > today && !cfg.urgent) {
      a.why = cfg.notDueWhy(lastDay);
      a.notDue = true;
    } else a.can = true;
    return a;
  };
  base.actions = {
    train: mkAction({
      kind: 'train', name: '全员培训', cost: train.cost, costBasis: train.basis,
      heads: base.staff || 0,
      lastKey: 'lastTrainDay', coolDays: P.trainCoolDays, cycleDays: P.trainCycleDays,
      basisKnown: base.staff != null,
      missingWhy: '这家店店员人数的账暂缺，先把人数记进来，再看要不要安排全员培训，不凭空花钱。',
      urgent: base.gapTotal != null && base.gapTotal >= 3,
      notDueWhy: function (lastDay) {
        return '上回全员培训管到' + _employee362Date(lastDay + P.trainCycleDays) +
          '，人手又不算吃紧，到期再办不迟，先不重复花钱。';
      },
    }),
    recruit: mkAction({
      kind: 'recruit', name: '替补招募', cost: recruit.cost,
      costBasis: recruit.basis, heads: heads,
      lastKey: 'lastRecruitDay', coolDays: P.recruitCoolDays,
      cycleDays: P.recruitCycleDays,
      basisKnown: heads > 0,
      noGap: base.gapTotal === 0,
      missingWhy: base.gapTotal === 0
        ? '五岗都齐了、当班正好够用，眼下替补招募是白花钱，等真缺人再招。'
        : '这家店岗位缺口的账暂缺，先把人数与座位记进来、看清缺哪岗，再招替补，不凭空花钱。',
      urgent: base.gapTotal != null && base.gapTotal >= 3,
      notDueWhy: function (lastDay) {
        return '上回替补招募的人还没站稳（' +
          _employee362Date(lastDay + P.recruitCycleDays) +
          '前先看这批），缺口又不大，先等他们到岗再看要不要再招。';
      },
    }),
  };
  if (st) {
    var kindTxt = { train: '全员培训', recruit: '替补招募' };
    base.entries = st.entries.filter(function (o) {
      return String(o.storeId) === String(store.id);
    }).slice(0, 6).map(function (o) {
      return {
        docNo: o.docNo, kind: o.kind, kindTxt: kindTxt[o.kind],
        amountYuan: o.amountYuan, heads: o.heads, day: o.day,
        dateTxt: _employee362Date(o.day),
        nextTxt: o.nextDay ? _employee362Date(o.nextDay) : '',
        basis: o.basis,
      };
    });
  }
  if (!base.known) {
    base.text = base.store.name +
      '店员人数的账暂缺，先不编人、不编岗位；人数记进来这里就会列出来。';
    return base;
  }
  base.text = base.store.name + '店员 ' + base.staff + ' 人' +
    (base.onDuty == null ? '' : '，当班约 ' + base.onDuty + ' 人' +
      (base.rosterTxt ? '（' + base.rosterTxt + '）' : '')) +
    (base.gapTotal == null ? '，岗位缺口暂缺'
      : base.gapTotal === 0 ? '，五岗都齐了'
      : '，当班缺 ' + base.gapTotal + ' 人' +
        (base.worstRole && base.worstRole.gap > 0
          ? '，最缺' + base.worstRole.name : '')) +
    '，人手' + base.levelTxt +
    '；本月人工工资' + (base.costs.laborKnown
      ? ' ' + _employee362Money(base.costs.laborYuan) : '暂缺') +
    '，健康分' + (base.health == null ? '暂缺' : base.health) +
    '、顾客评分' + (base.rating == null ? '暂缺' : base.rating.toFixed(1) + ' 分') +
    '。' + base.remindTxt +
    '培训与招募的效果只记这张卡的台账，不改店员总数和排班。';
  return base;
}

/* ---------- 钱出口与核对门 ---------- */
function _employee362Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try {
    gate = governanceMajorExecuteGate('invest', fee, opts,
      { boardCheck: true, boardConsume: true });
  } catch (e) {
    return { ok: false, reason: 'gate', cost: fee,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' +
      _employee362Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _employee362GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _employee362GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _employee362Spend(store, amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'store', id: store.id }, memo: why }));
  } catch (e) { return false; }
}
function _employee362DocNo(prefix, seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return prefix + '-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _employee362Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _employee362Msg = msg;
  return r;
}
function _employee362NextSeq() {
  var st = _employee362Peek();
  return (st ? st.seq : 0) + 1;
}
/* 办事后把日子冻进本卡台账并留凭证（钱已真动才走到这）。 */
function _employee362Record(store, kind, docNo, amount, heads, nextDay, basis) {
  var st = _employee362Ensure();
  if (!st) return null;
  var today = _employee362Day();
  var seq = Math.round(_employee362Num(docNo.split('-').pop(), 0, 1000000, 0));
  st.seq = Math.max(st.seq + 1, seq);
  var key = String(store.id);
  var rec = st.stores[key] || {
    storeId: store.id, lastTrainDay: 0, lastRecruitDay: 0,
    trainCount: 0, recruitCount: 0, recruitedHeads: 0,
  };
  if (kind === 'train') { rec.lastTrainDay = today; rec.trainCount++; }
  else {
    rec.lastRecruitDay = today; rec.recruitCount++;
    rec.recruitedHeads += heads;
  }
  st.stores[key] = rec;
  st.entries.unshift({
    id: 'employee362-' + seq, docNo: docNo, kind: kind,
    storeId: store.id, storeName: String(store.name || ''),
    amountYuan: amount, heads: heads, day: today,
    nextDay: nextDay, basis: basis,
  });
  _employee362Peek();
  return rec;
}
function _employee362Feed(text) {
  try {
    if (typeof feedAdd !== 'function') return;
    feedAdd('人力资源中心', '人事经理', text, '人事');
  } catch (e) {}
}

/* ---------- 亲手动作：全员培训 / 替补招募 ---------- */
function _employee362Do(kind, storeId, opts) {
  opts = _employee362Opts(opts);
  var P = _employee362Params;
  var today = _employee362Day();
  var isTrain = kind === 'train';
  var name = isTrain ? '全员培训' : '替补招募';
  if (_employee362BadId(storeId)) {
    return _employee362Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  var store = _employee362Store(storeId);
  if (!store) {
    return _employee362Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  var view = employee362View(store.id);
  var action = isTrain ? view.actions.train : view.actions.recruit;
  if (!action.can) {
    var reason = !view.store.operating ? 'closed'
      : action.cooldown ? 'cooldown'
      : action.notDue ? 'notdue'
      : action.noGap ? 'nogap' : 'missing';
    return _employee362Reject(reason, action.why + '钱一分没动。',
      { cost: action.cost });
  }
  var cost = action.cost;
  var cash = _employee362Cash();
  if (cash == null || cash < cost) {
    return _employee362Reject('cash', '给' + store.name + '安排' + name + '要 ' +
      _employee362Money(cost) + '，公司现金眼下' +
      (cash == null ? '对不上' : '只有 ' + _employee362Money(cash)) +
      '，不够付，先缓一缓，钱一分没动。', { cost: cost });
  }
  var gate = _employee362Gate(cost, opts,
    '给' + store.name + '安排' + name);
  if (gate) { _employee362Msg = gate.msg; return gate; }
  var seq = _employee362NextSeq();
  var nextDay = today + (isTrain ? P.trainCycleDays : P.recruitArriveDays);
  var docNo, basis, why;
  if (isTrain) {
    docNo = _employee362DocNo('PX', seq, today);
    basis = store.name + '安排全员培训：店员 ' + view.staff + ' 人' +
      (view.gapTotal == null ? '' : '，当班缺 ' + view.gapTotal + ' 人' +
        (view.worstRole && view.worstRole.gap > 0
          ? '（最缺' + view.worstRole.name + '）' : '')) +
      '，请师傅把出餐、收银与待客的活儿逐岗过一遍，培训费 ' +
      _employee362Money(cost) + '（' + action.costBasis +
      '）现款付清，下回培训' + _employee362Date(nextDay) +
      '到期。培训只记这张台账，不改店员总数、排班与健康评分。';
    why = '培训单 ' + docNo + '：' + store.name + '全员培训';
  } else {
    docNo = _employee362DocNo('TB', seq, today);
    basis = store.name + '安排替补招募：当班缺 ' + view.gapTotal + ' 人' +
      (view.worstRole && view.worstRole.gap > 0
        ? '，最缺' + view.worstRole.name : '') +
      '，这回招 ' + action.heads + ' 人，招募费 ' +
      _employee362Money(cost) + '（' + action.costBasis +
      '）现款付清，预计' + _employee362Date(nextDay) +
      '到岗复核。招募只记这张台账，不直接把店员总数加上去，' +
      '人真到岗后人数走门店与人事原账。';
    why = '招募单 ' + docNo + '：' + store.name + '替补招募';
  }
  if (!_employee362Spend(store, cost, why)) {
    _employee362GateRollback(opts);
    return _employee362Reject('settle',
      name + '的钱没能付出去，这回没办成，钱一分没动，稍后再试。');
  }
  _employee362GateCommit(opts);
  _employee362Record(store, kind, docNo, cost, action.heads, nextDay, basis);
  _employee362Feed(store.name + name + '办完了，花了 ' +
    _employee362Money(cost) + '（单号 ' + docNo + '），' +
    (isTrain
      ? '下回培训' + _employee362Date(nextDay) + '到期。'
      : '招 ' + action.heads + ' 人，预计' + _employee362Date(nextDay) +
        '到岗复核。'));
  _employee362Msg = '✓ ' + name + '办完了：' + store.name + '花了 ' +
    _employee362Money(cost) + '（单号 ' + docNo + '），' +
    (isTrain
      ? '下回培训' + _employee362Date(nextDay) + '到期。培训只记台账，不改店员总数和排班。'
      : '招 ' + action.heads + ' 人，预计' + _employee362Date(nextDay) +
        '到岗复核。招募只记台账，不直接添人数。');
  return {
    ok: true, docNo: docNo, storeId: store.id, kind: kind,
    cost: cost, heads: action.heads,
    nextDay: nextDay, nextTxt: _employee362Date(nextDay),
    basis: basis, msg: _employee362Msg,
  };
}
function employee362Train(storeId, opts) {
  return _employee362Do('train', storeId, opts);
}
function employee362Recruit(storeId, opts) {
  return _employee362Do('recruit', storeId, opts);
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _employee362BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _employee362Row(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _employee362Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _employee362Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _employee362Esc(valueTxt) + '</span></div>';
}
function employee362CardHTML(storeId) {
  var view = employee362View(storeId);
  var html = '<div class="employee362-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '人事经理把这家店的人摆在桌上：多少人、五岗各缺几人、本月招聘' +
    '培训工服劳保员工餐宿舍离职替补花了多少钱，都在下面。账上没记' +
    '上的就写暂缺，不编人数。全员培训与替补招募真付钱，只记这张台' +
    '账，不替门店添人。' +
    '</div>';
  if (_employee362Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _employee362Esc(_employee362Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-employee362-store="' +
        _employee362Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _employee362BtnStyle(active) + '">' +
        _employee362Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _employee362Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _employee362Esc(view.text) +
    (view.cashYuan == null ? ''
      : '公司现金眼下 ' + _employee362Money(view.cashYuan) + '。') +
    '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _employee362Esc(view.store.name) + '人数与岗位　' +
    _employee362Esc(view.levelTxt) + '</div>';
  html += _employee362Row('店员总数',
    view.staff == null ? '暂缺' : view.staff + ' 人',
    view.staff == null ? '账暂缺，不编人'
      : view.onDuty == null ? '当班人数暂缺'
      : '当班约 ' + view.onDuty + ' 人' +
        (view.rosterTxt ? '，' + view.rosterTxt : ''));
  if (view.roles.length) {
    view.roles.forEach(function (r) {
      html += _employee362Row(r.name,
        '当班 ' + r.have + ' / 应到 ' + r.need + ' 人',
        r.gap > 0 ? '▲ 缺 ' + r.gap + ' 人' : '● 齐了');
    });
  } else {
    html += '<div style="margin:4px 0">岗位分工的账暂缺，五岗各缺几人先判不了。</div>';
  }
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '本月员工花费</div>';
  html += _employee362Row('人工工资',
    view.costs.laborKnown ? _employee362Money(view.costs.laborYuan) : '暂缺',
    view.costs.laborKnown
      ? '本月 ' + view.costs.laborCount + ' 笔发薪流水'
      : '本月发薪流水暂缺，不编数');
  view.costs.items.forEach(function (it) {
    html += _employee362Row(it.name,
      it.known ? _employee362Money(it.amountYuan) : '暂缺',
      it.known ? '本月 ' + it.count + ' 笔，照流水摘要认的'
        : '本月流水里没记上，不摆零');
  });
  html += '<div style="opacity:.78;font-size:12px;margin:3px 0">' +
    '分项与人工工资是同一本账里看的两面，只作对照，不把分项再加进' +
    '工资里算第二遍；这张卡办的培训与招募单列在下方台账。</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '人手与评价提醒</div>';
  html += _employee362Row('门店健康分',
    view.health == null ? '暂缺' : String(view.health),
    view.health == null ? '账暂缺，牵连巡检那截先不判' : '');
  html += _employee362Row('顾客评分',
    view.rating == null ? '暂缺' : view.rating.toFixed(1) + ' 分',
    view.rating == null ? '账暂缺，牵连评价那截先不判' : '');
  html += '<div style="margin:3px 0">' + _employee362Esc(view.remindTxt) + '</div>';
  var acts = [view.actions.train, view.actions.recruit];
  html += '<div style="margin:6px 0">';
  acts.forEach(function (a) {
    if (a.can) {
      html += '<button type="button" data-employee362-' +
        (a.kind === 'train' ? 'train' : 'recruit') + '="1" style="' +
        _employee362BtnStyle(false) + '">安排' + a.name + ' · ' +
        _employee362Money(a.cost) + '</button>';
    }
  });
  html += '</div>';
  acts.forEach(function (a) {
    html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
      _employee362Esc(a.name + '：上回' + a.lastTxt +
        (a.lastDay ? '，下回' + a.nextTxt + '到期' : '') +
        '，费用' + a.costBasis + '。' + (a.can ? '' : a.why)) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _employee362Esc(m) + '</div>';
  });
  if (view.entries.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店的员工台账</div>';
    view.entries.forEach(function (o) {
      html += _employee362Row(o.dateTxt + ' · ' + o.docNo,
        o.kindTxt + ' ' + _employee362Money(o.amountYuan),
        '已付清' + (o.heads ? '，' + o.heads + ' 人' : '') +
          (o.nextTxt ? '，' + o.nextTxt +
            (o.kind === 'train' ? '下回培训到期' : '到岗复核') : ''));
    });
  }
  html += '</div>';
  return html;
}
function employee362Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = employee362CardHTML(_employee362SelStore);
          employee362Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._employee362Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._employee362Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-employee362-store]', function (b) {
    _employee362SelStore = b.getAttribute('data-employee362-store');
    draw();
  });
  var act = function (attr, fn) {
    bindAll('[' + attr + ']', function () {
      var view = employee362View(_employee362SelStore);
      if (view.store) {
        var r = fn(view.store.id);
        if (r && !r.ok && r.needFounderConfirm &&
            typeof confirm === 'function' && confirm(r.msg)) {
          fn(view.store.id, { founderConfirmed: true });
        }
      }
      draw();
    });
  };
  act('data-employee362-train', function (sid, opts) {
    return employee362Train(sid, opts);
  });
  act('data-employee362-recruit', function (sid, opts) {
    return employee362Recruit(sid, opts);
  });
}
/* 总部总览挂载：整张卡摆到眼前，选店办事后重画。 */
function employee362Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _employee362SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>门店员工运营</h4><div id="employee362Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#employee362Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = employee362CardHTML(_employee362SelStore);
    employee362Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 门店员工运营结束 v3.62 ================= */
