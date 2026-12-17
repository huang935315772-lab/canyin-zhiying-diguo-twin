/* ================= 门店合规与风险（sandbox/compliance360.js）v3.60 =================
 * 六套门店运营账的第四套第一步：老板选一家店，看这家店
 * 证照到期、食安事项、消防与健康证挂着什么风险，再亲手
 * 安排食安检测、消防维护两件真事。
 *
 * 读数从哪来（只读现账，不另造一本）：
 *   - 证照读法务证照台账 GAME.state.cross.law.licenses 里
 *     这家店的食品经营许可证、消防年检、员工健康证、营业
 *     执照年报四张：到期日、状态、欠着的罚款都照原账摆。
 *     台账不在场、或这家店没有那张证，就明说暂缺，不编
 *     到期日、不编状态。续办仍走法务那边，本卡不替它续。
 *   - 食安事项读设备与食安现账 equipSafe339View：临期食
 *     材、冷藏温度、食品留样、人员健康证四项与食安风险
 *     照原账摆；那本账不在场或风险暂缺就明说暂缺。健康
 *     证在证照与食安两边是同一张证，整体风险只算一回。
 *   - 整体风险不另造系数、不加权打分：只看已知事项里最
 *     要紧的那一档（平稳 / 留意 / 挂着事 / 要紧），并数清
 *     已过期、三十天内到期各几张。账缺的事项不进整体判
 *     定，卡上逐项标暂缺，免得把没记上的事当没事。
 *
 * 跨系统因果一条（只读传导，不双计）：
 *   合规风险高时，把监管检查与投诉的风险提示同门店健康
 *   分、顾客评分现账摆在一起提醒老板：健康分低于 70 有
 *   食品安全线索、低于 60 有消防隐患线索、评分低于 3.8
 *   有消费者投诉线索（照政府监管 gov352 的认定门槛摆，
 *   监管文件不在场就明说暂缺）；这家店在办的监管案件读
 *   cross.gov352 原账摆出。本卡只提醒、不替监管下认定、
 *   不改门店健康分与顾客评分、不另算来客好处——健康与
 *   评分该怎么变仍由巡检、证照、评价与监管各处原账记，
 *   同一件事不在这里再罚一遍、再奖一遍。
 *
 * 钱怎么走（每件动作只经一处出口、挂店号、带凭证）：
 *   - 安排食安检测、消防维护真扣公司现金，经
 *     GAME.mut.money.spend 一处、科目 misc、bizRef 挂这
 *     家店号、凭证号写进摘要。检测费按座位数计、维护费
 *     按面积计，座位面积没记上就按基础价，依据写进凭证。
 *   - 食安检测须食安风险有账才办（风险暂缺不凭空花
 *     钱），同店六十天内只办一回；上回检测还没到九十天
 *     周期、风险又平稳的，先不重复花钱。检测报告留档、
 *     下回检测日子记本卡台账；检测本身不改食安风险、不
 *     续食品经营许可证与健康证，查出的问题照报告整改。
 *   - 消防维护须消防年检有账、或门店健康分有账才办，同
 *     店九十天内只办一回；上回维护还没到一百八十天周
 *     期、消防又没挂要紧事的，先不重复花钱。维护查灭火
 *     器、疏散通道、燃气与油烟管道，不代替消防年检、不
 *     延长年检到期日。
 *   - 拒绝零副作用：假店、店没营业、依据暂缺、冷却没
 *     到、还没到期、现金不够，一律整笔不动——不扣钱、不
 *     落键、不留半张凭证。大额另走与其它部门同一道核对
 *     门（governanceMajorExecuteGate 守卫读）。
 * 状态挂 GAME.state.cross.compliance360（随全量克隆进存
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
 *     镜像再拼版；排在 store-equipsafe-ops.js 与 gov352.js
 *     之后（食安事项与监管提示读那两本现账），不在场也
 *     守卫降级、明说暂缺。证照读 cross.law 原账，无硬依
 *     赖文件顺序要求。
 *   - 界面：总部总览挂 compliance360Mount(el) 一行（自带
 *     选店与两项动作）；或摆 compliance360CardHTML(店id)
 *     后 compliance360Bind(box, 重画函数) 绑按钮。只读数
 *     据调 compliance360View(店id)，动作调
 *     compliance360FoodTest(店id) / compliance360FireMaint
 *     (店id)。
 *   - 日界：不需要。到期、冷却、下回日子都是看卡时按日
 *     子现算。
 *   - 读档后调 compliance360Restore(存档里的
 *     cross.compliance360，旧档传 undefined 清残留)。
 * 函数名查重：compliance360 / _compliance360 前缀在
 * sandbox 内无重名（2026-12-17 grep 核过，node_modules
 * 除外）。 */
var _compliance360Params = {
  foodCoolDays: 60,      /* 同店食安检测冷却 */
  foodCycleDays: 90,     /* 食安检测一轮管九十天 */
  fireCoolDays: 90,      /* 同店消防维护冷却 */
  fireCycleDays: 180,    /* 消防维护一轮管一百八十天 */
  dueSoonDays: 30,       /* 三十天内到期算挂着事 */
  dueWatchDays: 90,      /* 九十天内到期算留意 */
  entryCap: 80,          /* 合规台账留最近这么多张凭证 */
  storeCap: 2000,
};
var _compliance360Licenses = [
  { type: 'food', name: '食品经营许可证' },
  { type: 'fire', name: '消防年检' },
  { type: 'health', name: '员工健康证' },
  { type: 'biz', name: '营业执照年报' },
];
var _compliance360SelStore = null; /* 卡上点选的门店，只存页面变量 */
var _compliance360Msg = '';

/* ---------- 小工具 ---------- */
function _compliance360Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _compliance360Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _compliance360BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
/* 店号只认短字符串或有限数字，对象数组塞进来一律不认。 */
function _compliance360OkStoreId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_compliance360BadId(id);
}
function _compliance360Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _compliance360Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _compliance360Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _compliance360Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _compliance360Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _compliance360LevelTxt(level) {
  if (level == null) return '? 暂缺';
  return ['● 平稳', '▲ 留意', '▲ 挂着事', '✕ 要紧'][level] || '? 暂缺';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _compliance360HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.compliance360 &&
      typeof GAME.state.cross.compliance360 === 'object' &&
      !Array.isArray(GAME.state.cross.compliance360));
  } catch (e) { return false; }
}
function _compliance360Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, stores: {}, entries: [] };
}
/* 坏档清洗：只认白名单字段，日子收回今天之前，原型键和多
 * 余格子一律丢掉。只清洗已有状态，不给旧档添格。 */
function _compliance360Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _compliance360Day();
  var dayOr0 = function (v) {
    var n = Math.round(_compliance360Num(v, 0, 100000, 0));
    return n > today ? 0 : n;
  };
  var stores = {};
  var rawS = (st.stores && typeof st.stores === 'object' && !Array.isArray(st.stores))
    ? st.stores : {};
  Object.keys(rawS).slice(0, 4000).forEach(function (k) {
    if (Object.keys(stores).length >= _compliance360Params.storeCap) return;
    var o = rawS[k];
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (!_compliance360OkStoreId(o.storeId)) return;
    var key = String(o.storeId);
    if (stores[key]) return;
    stores[key] = {
      storeId: o.storeId,
      lastFoodDay: dayOr0(o.lastFoodDay),
      lastFireDay: dayOr0(o.lastFireDay),
      foodCount: Math.round(_compliance360Num(o.foodCount, 0, 10000, 0)),
      fireCount: Math.round(_compliance360Num(o.fireCount, 0, 10000, 0)),
    };
  });
  var kinds = { foodtest: 1, firemaint: 1 };
  var seen = Object.create(null);
  var entries = [];
  /* 全量验真、去重、排序后再截 entryCap：不先截一段，
   * 免得前面堆假记录把后面的真记录挤掉。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    if (!docNo || !kinds[o.kind] || seen[docNo] ||
        !_compliance360OkStoreId(o.storeId)) return;
    seen[docNo] = true;
    var eDay = Math.min(today,
      Math.round(_compliance360Num(o.day, 0, 100000, 0)));
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: o.kind,
      storeId: o.storeId,
      storeName: String(o.storeName || '').slice(0, 40),
      amountYuan: Math.round(_compliance360Num(o.amountYuan, 0, 10000, 0)),
      day: eDay,
      nextDay: Math.min(eDay + 180, Math.max(eDay,
        Math.round(_compliance360Num(o.nextDay, eDay, eDay + 180, eDay)))),
      basis: String(o.basis || '').slice(0, 300),
    });
  });
  entries.sort(function (a, b) { return b.day - a.day; });
  if (entries.length > _compliance360Params.entryCap) {
    entries = entries.slice(0, _compliance360Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    var m = /-(\d+)$/.exec(o.docNo);
    if (m) seqSeen = Math.max(seqSeen, +m[1]);
  });
  return {
    v: 1,
    seq: Math.max(seqSeen,
      Math.round(_compliance360Num(st.seq, 0, 1000000, entries.length))),
    engagedDay: Math.min(today,
      Math.round(_compliance360Num(st.engagedDay, 0, 100000, 0))),
    stores: stores, entries: entries,
  };
}
function _compliance360Peek() {
  if (!_compliance360HasState()) return null;
  try {
    var clean = _compliance360Clean(GAME.state.cross.compliance360);
    if (clean) GAME.state.cross.compliance360 = clean;
    return clean;
  } catch (e) { return null; }
}
function _compliance360Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_compliance360HasState()) {
    GAME.state.cross.compliance360 = _compliance360Blank(_compliance360Day());
  }
  return _compliance360Peek();
}
/* 读档后以存档为准：传存档里的 compliance360，旧档传
 * undefined 删掉残留，不串档。 */
function compliance360Restore(saved) {
  if (arguments.length === 0) return _compliance360Peek();
  _compliance360Msg = ''; _compliance360SelStore = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.compliance360 =
      _compliance360Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.compliance360;
  }
  return _compliance360Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _compliance360Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_compliance360BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _compliance360Store(storeId) {
  var list = _compliance360Stores();
  if (storeId == null || storeId === '') {
    var found = null;
    list.forEach(function (s) {
      if (String(s.id) === String(_compliance360SelStore)) found = s;
    });
    return found || list[0] || null;
  }
  var hit = null;
  list.forEach(function (s) { if (String(s.id) === String(storeId)) hit = s; });
  return hit;
}
function _compliance360HealthOf(store) {
  var h = store ? +store.health : NaN;
  return (store && store.health != null && isFinite(h))
    ? Math.round(_compliance360Num(h, 0, 100, 0)) : null;
}
function _compliance360RatingOf(store) {
  var r = store ? +store.rating : NaN;
  return (store && store.rating != null && isFinite(r))
    ? Math.round(_compliance360Num(r, 0, 5, 0) * 10) / 10 : null;
}
/* 证照现账：只读 cross.law 原账，不触发法务日结、不替它
 * 补证；读不到那张证就暂缺。 */
function _compliance360License(store, def, today) {
  var P = _compliance360Params;
  var item = {
    key: def.type, name: def.name, known: false, level: null,
    levelTxt: _compliance360LevelTxt(null), statusTxt: '暂缺',
    expiryDay: null, expiryTxt: '暂缺', daysLeft: null,
    fineDueYuan: null,
    text: '这家店' + def.name + '的账暂缺，先不编到期日，等证照记进来再看。',
  };
  var law = null;
  try {
    law = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.law : null;
  } catch (e) { law = null; }
  if (!law || typeof law !== 'object' || !Array.isArray(law.licenses)) return item;
  var lic = null;
  law.licenses.slice(0, 5000).forEach(function (l) {
    if (l && typeof l === 'object' && l.type === def.type &&
        String(l.storeId) === String(store.id) && isFinite(+l.expiryDay)) lic = l;
  });
  if (!lic) return item;
  /* 到期日收在十年内：坏账塞个天文日子，日期会写坏、
   * 还剩多少天也没法看。 */
  var expiryDay = Math.max(today - 3650,
    Math.min(today + 3650, Math.round(+lic.expiryDay)));
  var daysLeft = expiryDay - today;
  var status = String(lic.status || '').slice(0, 12);
  var fineDue = Math.round(_compliance360Num(lic.fineDue, 0, 5000000, 0));
  var level;
  if (status === '已过期' || daysLeft < 0) level = 3;
  else if (daysLeft <= P.dueSoonDays) level = 2;
  else if (daysLeft <= P.dueWatchDays || status === '年检中' || status === '办理中') level = 1;
  else level = 0;
  if (fineDue > 0 && level < 2) level = 2;
  item.known = true;
  item.level = level;
  item.levelTxt = _compliance360LevelTxt(level);
  item.statusTxt = status || (daysLeft < 0 ? '已过期' : '有效');
  item.expiryDay = expiryDay;
  item.expiryTxt = _compliance360Date(expiryDay);
  item.daysLeft = daysLeft;
  item.fineDueYuan = fineDue;
  item.text = def.name + item.expiryTxt + '到期' +
    (daysLeft < 0 ? '，已经过期 ' + (-daysLeft) + ' 天，得赶紧补办'
      : daysLeft === 0 ? '，就是今天到期，续办要马上排上'
      : '，还有 ' + daysLeft + ' 天') +
    (status === '年检中' || status === '办理中' ? '，眼下正在办理' : '') +
    (fineDue > 0 ? '，还欠着罚款 ' + _compliance360Money(fineDue) + ' 没交' : '') +
    '。续办走法务那边，这张卡不替它续。';
  return item;
}
/* 食安现账：读 equipSafe339View，读不到返回 null 明说暂缺。 */
function _compliance360SafeView(store) {
  try {
    if (typeof equipSafe339View !== 'function') return null;
    var v = equipSafe339View(store.id);
    return (v && Array.isArray(v.risks)) ? v : null;
  } catch (e) { return null; }
}
/* 监管提示：门槛照 gov352 的认定摆，案件读 cross.gov352
 * 原账；不调 gov352View，免得看卡顺手替监管结案改健康。 */
function _compliance360Gov(store, health, rating, today) {
  var gov = {
    known: false, clues: [], cases: [],
    text: '监管检查与投诉的账暂缺，这项先不判，等监管那边的事记进来再看。',
  };
  if (typeof gov352View !== 'function') return gov;
  gov.known = true;
  var kindNames = { food: '食品安全线索', complaint: '消费者投诉线索', fire: '消防隐患线索' };
  var statusNames = { ordered: '已认定，责令整改', rectifying: '整改中，等复查', closed: '已结案' };
  var raw = null;
  try {
    raw = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.gov352 : null;
  } catch (e) { raw = null; }
  var cases = (raw && Array.isArray(raw.cases)) ? raw.cases.slice(0, 500) : [];
  var openKinds = {}, coolingKinds = {};
  cases.forEach(function (c) {
    if (!c || typeof c !== 'object' || String(c.storeId) !== String(store.id)) return;
    if (!kindNames[c.kind]) return;
    if (c.status !== 'closed') {
      openKinds[c.kind] = true;
      gov.cases.push({
        kind: c.kind, kindName: kindNames[c.kind],
        statusName: statusNames[c.status] || '在办',
        text: '监管那边挂着一件' + kindNames[c.kind].replace('线索', '') +
          '的事，眼下' + (statusNames[c.status] || '在办') +
          '，按认定结果把整改做完、等复查。',
      });
    } else if (c.closedDay && Math.round(+c.closedDay) >= 1 &&
        Math.round(+c.closedDay) <= today &&
        today - Math.round(+c.closedDay) < 14) {
      coolingKinds[c.kind] = true;
    }
  });
  var push = function (kind, text) {
    if (!openKinds[kind] && !coolingKinds[kind]) {
      gov.clues.push({ kind: kind, kindName: kindNames[kind], text: text });
    }
  };
  if (health != null && health < 60) {
    push('fire', '门店健康分只有 ' + health +
      '，后厨燃气、油烟管道与疏散通道都得查一遍，消防那边容易盯上。');
  }
  if (health != null && health < 70) {
    push('food', '门店健康分只有 ' + health +
      '，进货台账、后厨卫生与留样记录怕是经不起细查，基层所巡查容易记下。');
  }
  if (rating != null && rating < 3.8) {
    push('complaint', '顾客评分只有 ' + rating.toFixed(1) +
      ' 分，投诉攒了不少，市场监管局容易把线索转过来核实。');
  }
  if (gov.cases.length) {
    gov.text = '监管那边有 ' + gov.cases.length +
      ' 件这家店的事在办，先把整改做完、等复查。';
  } else if (gov.clues.length) {
    gov.text = '眼下有 ' + gov.clues.length +
      ' 条监管风险提示，还没认定，先把后厨与评价的日常做扎实。';
  } else if (health == null && rating == null) {
    gov.text = '这家店健康分与顾客评分的账暂缺，监管提示先判不了，不凭空说没事。';
  } else {
    gov.text = '● 眼下没有监管风险提示，照常把卫生、消防和顾客评价盯紧，' +
      '巡查来了配合就是。';
  }
  return gov;
}
function _compliance360FoodCost(store) {
  var seats = (store && typeof store.seats === 'number' && isFinite(store.seats) &&
    store.seats > 0) ? Math.min(1000, store.seats) : null;
  if (seats == null) return { cost: 1500, basis: '座位数没记上，按基础价计' };
  return {
    cost: Math.min(3600, Math.max(1200, Math.round((1200 + seats * 6) / 10) * 10)),
    basis: '按 ' + Math.round(seats) + ' 个座位计',
  };
}
function _compliance360FireCost(store) {
  var area = (store && typeof store.area === 'number' && isFinite(store.area) &&
    store.area > 0) ? Math.min(5000, store.area) : null;
  if (area == null) return { cost: 1800, basis: '面积没记上，按基础价计' };
  return {
    cost: Math.min(4500, Math.max(1500, Math.round((1500 + area * 4) / 10) * 10)),
    basis: '按 ' + Math.round(area) + ' 平方米计',
  };
}

/* ---------- 合规视图（只看不落键） ---------- */
function compliance360View(storeId) {
  var P = _compliance360Params;
  var today = _compliance360Day();
  var store = _compliance360Store(storeId);
  var base = {
    known: false, day: today, dateTxt: _compliance360Date(today),
    store: null,
    stores: _compliance360Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '没名字的店') };
    }),
    cashYuan: _compliance360Cash(),
    licenses: [], foodRisks: [],
    riskScore: null, riskLevelName: '暂缺', riskKnownCount: 0, worstRisk: null,
    health: null, rating: null,
    gov: { known: false, clues: [], cases: [], text: '' },
    overallLevel: null, overallTxt: _compliance360LevelTxt(null),
    expiredCount: 0, due30Count: 0,
    actions: null, entries: [], missing: [], text: '',
  };
  if (!store) {
    base.text = (storeId != null && storeId !== '')
      ? '没认出这是哪家店，先从门店清单里选一家再看合规。'
      : '眼下还没有门店，等第一家店开起来再看合规。';
    base.missing.push(base.text);
    return base;
  }
  var operating = !store.status || store.status === '营业中';
  base.store = {
    id: store.id, name: String(store.name || '没名字的店'),
    city: String(store.city || ''), kind: String(store.kind || ''),
    status: String(store.status || ''), operating: operating,
  };
  base.health = _compliance360HealthOf(store);
  base.rating = _compliance360RatingOf(store);
  base.licenses = _compliance360Licenses.map(function (def) {
    return _compliance360License(store, def, today);
  });
  var safe = _compliance360SafeView(store);
  if (safe) {
    base.riskScore = (typeof safe.riskScore === 'number' && isFinite(safe.riskScore))
      ? Math.round(_compliance360Num(safe.riskScore, 0, 100, 0)) : null;
    base.riskLevelName = String(safe.riskLevelName || '暂缺').slice(0, 20);
    base.riskKnownCount = Math.round(_compliance360Num(safe.riskKnownCount, 0, 99, 0));
    base.foodRisks = safe.risks.slice(0, 20).map(function (r) {
      var level = (r && r.known && typeof r.level === 'number' && isFinite(r.level))
        ? Math.max(0, Math.min(3, Math.round(r.level))) : null;
      return {
        key: String((r && r.key) || '').slice(0, 40),
        name: String((r && r.name) || '食安事项').slice(0, 40),
        known: level != null, level: level,
        levelTxt: _compliance360LevelTxt(level),
        text: String((r && r.text) || '').slice(0, 300),
      };
    });
    var worst = null;
    base.foodRisks.forEach(function (r) {
      if (r.known && (!worst || r.level > worst.level)) worst = r;
    });
    base.worstRisk = worst;
  } else {
    base.missing.push(base.store.name +
      '食安事项的账暂缺，临期食材、冷藏温度、食品留样先判不了，不编风险。');
  }
  base.licenses.forEach(function (l) {
    if (!l.known) base.missing.push(l.text);
    if (l.known && l.daysLeft < 0) base.expiredCount++;
    if (l.known && l.daysLeft >= 0 && l.daysLeft <= P.dueSoonDays) base.due30Count++;
  });
  if (base.riskScore == null && safe) {
    base.missing.push(base.store.name +
      '食安四项的账都暂缺，食安风险先判不了，等巡检与证照记进来再看。');
  }
  if (base.health == null) {
    base.missing.push(base.store.name + '健康分的账暂缺，监管提示里靠健康分判的那截先不判。');
  }
  if (base.rating == null) {
    base.missing.push(base.store.name + '顾客评分的账暂缺，投诉提示先判不了。');
  }
  base.gov = _compliance360Gov(store, base.health, base.rating, today);
  if (!base.gov.known) base.missing.push(base.gov.text);
  /* 整体只看已知事项最要紧的一档；健康证两边同一张只算一回，
   * 食安四项里的健康证不再重复进整体。 */
  var levels = [];
  base.licenses.forEach(function (l) { if (l.known) levels.push(l.level); });
  base.foodRisks.forEach(function (r) {
    if (r.known && r.key !== 'cert') levels.push(r.level);
  });
  if (levels.length) {
    base.overallLevel = Math.max.apply(null, levels);
    base.overallTxt = _compliance360LevelTxt(base.overallLevel);
  }
  base.known = levels.length > 0 || base.health != null || base.rating != null;
  /* 两件亲手动作能不能办 */
  var st = _compliance360Peek();
  var rec = st ? st.stores[String(store.id)] : null;
  var food = _compliance360FoodCost(store);
  var fire = _compliance360FireCost(store);
  var fireLic = base.licenses[1];
  var mkAction = function (cfg) {
    var lastDay = rec ? rec[cfg.lastKey] : 0;
    var a = {
      kind: cfg.kind, name: cfg.name, cost: cfg.cost, costBasis: cfg.costBasis,
      can: false, why: '',
      lastDay: lastDay || null,
      lastTxt: lastDay ? _compliance360Date(lastDay) : '还没办过',
      nextDay: lastDay ? lastDay + cfg.cycleDays : null,
      nextTxt: lastDay ? _compliance360Date(lastDay + cfg.cycleDays) : '办完再定',
      coolUntilDay: lastDay ? lastDay + cfg.coolDays : null,
    };
    if (!operating) {
      a.why = base.store.name + '眼下没在营业，等开起来再安排' + cfg.name + '。';
    } else if (!cfg.basisKnown) {
      a.why = cfg.missingWhy;
    } else if (lastDay && lastDay + cfg.coolDays > today) {
      a.why = '这家店' + _compliance360Date(lastDay) + '刚办过' + cfg.name +
        '，先缓一缓，' + _compliance360Date(lastDay + cfg.coolDays) +
        '之后再看要不要办。';
      a.cooldown = true;
    } else if (lastDay && lastDay + cfg.cycleDays > today && !cfg.urgent) {
      a.why = '上回' + cfg.name + '管到' +
        _compliance360Date(lastDay + cfg.cycleDays) +
        '，眼下又没挂要紧事，到期再办不迟，先不重复花钱。';
      a.notDue = true;
    } else a.can = true;
    return a;
  };
  base.actions = {
    foodTest: mkAction({
      kind: 'foodtest', name: '食安检测', cost: food.cost, costBasis: food.basis,
      lastKey: 'lastFoodDay', coolDays: P.foodCoolDays, cycleDays: P.foodCycleDays,
      basisKnown: base.riskScore != null,
      missingWhy: '这家店食安风险的账暂缺，先巡检一次、把证照记进来，再看要不要安排食安检测，不凭空花钱。',
      urgent: base.riskScore != null && base.riskScore >= 30,
    }),
    fireMaint: mkAction({
      kind: 'firemaint', name: '消防维护', cost: fire.cost, costBasis: fire.basis,
      lastKey: 'lastFireDay', coolDays: P.fireCoolDays, cycleDays: P.fireCycleDays,
      basisKnown: fireLic.known || base.health != null,
      missingWhy: '这家店消防年检与健康分的账都暂缺，先把证照与店况记进来，再看要不要安排消防维护，不凭空花钱。',
      urgent: (fireLic.known && fireLic.level >= 2) ||
        (base.health != null && base.health < 60),
    }),
  };
  if (st) {
    var kindTxt = { foodtest: '食安检测', firemaint: '消防维护' };
    base.entries = st.entries.filter(function (o) {
      return String(o.storeId) === String(store.id);
    }).slice(0, 6).map(function (o) {
      return {
        docNo: o.docNo, kind: o.kind, kindTxt: kindTxt[o.kind],
        amountYuan: o.amountYuan, day: o.day,
        dateTxt: _compliance360Date(o.day),
        nextTxt: o.nextDay ? _compliance360Date(o.nextDay) : '',
        basis: o.basis,
      };
    });
  }
  if (!base.known) {
    base.text = base.store.name +
      '证照与食安的账都暂缺，先不编风险；证照与巡检记进来这里就会列出来。';
    return base;
  }
  base.text = base.store.name + '合规整体' + base.overallTxt +
    '（只看已知事项里最要紧的一档，账缺的不算没事）' +
    (base.expiredCount ? '；✕ 有 ' + base.expiredCount + ' 张证已经过期' : '') +
    (base.due30Count ? '；▲ 有 ' + base.due30Count + ' 张证三十天内到期' : '') +
    '；食安风险' + (base.riskScore == null ? '暂缺'
      : '约 ' + base.riskScore + '（' + base.riskLevelName + '）') +
    '；健康分' + (base.health == null ? '暂缺' : base.health) +
    '、顾客评分' + (base.rating == null ? '暂缺' : base.rating.toFixed(1) + ' 分') +
    '。' + base.gov.text +
    '这张卡只把风险摆出来提醒，不替监管下认定，也不改健康分和顾客评分。';
  return base;
}

/* ---------- 钱出口与核对门 ---------- */
function _compliance360Gate(fee, opts, what) {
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
      _compliance360Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _compliance360GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _compliance360GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _compliance360Spend(store, amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'store', id: store.id }, memo: why }));
  } catch (e) { return false; }
}
function _compliance360DocNo(prefix, seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return prefix + '-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _compliance360Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _compliance360Msg = msg;
  return r;
}
function _compliance360NextSeq() {
  var st = _compliance360Peek();
  return (st ? st.seq : 0) + 1;
}
/* 办事后把日子冻进本卡台账并留凭证（钱已真动才走到这）。 */
function _compliance360Record(store, kind, docNo, amount, nextDay, basis) {
  var st = _compliance360Ensure();
  if (!st) return null;
  var today = _compliance360Day();
  var seq = Math.round(_compliance360Num(docNo.split('-').pop(), 0, 1000000, 0));
  st.seq = Math.max(st.seq + 1, seq);
  var key = String(store.id);
  var rec = st.stores[key] || {
    storeId: store.id, lastFoodDay: 0, lastFireDay: 0, foodCount: 0, fireCount: 0,
  };
  if (kind === 'foodtest') { rec.lastFoodDay = today; rec.foodCount++; }
  else { rec.lastFireDay = today; rec.fireCount++; }
  st.stores[key] = rec;
  st.entries.unshift({
    id: 'compliance360-' + seq, docNo: docNo, kind: kind,
    storeId: store.id, storeName: String(store.name || ''),
    amountYuan: amount, day: today, nextDay: nextDay, basis: basis,
  });
  _compliance360Peek();
  return rec;
}
function _compliance360Feed(kind, text) {
  try {
    if (typeof feedAdd !== 'function') return;
    if (kind === 'foodtest') feedAdd('质量安全中心', '周敏', text, '品控');
    else feedAdd('法务合规中心', '吴律师', text, '法务');
  } catch (e) {}
}

/* ---------- 亲手动作：食安检测 / 消防维护 ---------- */
function _compliance360Do(kind, storeId, opts) {
  opts = _compliance360Opts(opts);
  var P = _compliance360Params;
  var today = _compliance360Day();
  var isFood = kind === 'foodtest';
  var name = isFood ? '食安检测' : '消防维护';
  if (_compliance360BadId(storeId)) {
    return _compliance360Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  var store = _compliance360Store(storeId);
  if (!store) {
    return _compliance360Reject('store',
      '没认出这是哪家店，先选一家店再办，钱一分没动。');
  }
  var view = compliance360View(store.id);
  var action = isFood ? view.actions.foodTest : view.actions.fireMaint;
  if (!action.can) {
    var reason = !view.store.operating ? 'closed'
      : action.cooldown ? 'cooldown'
      : action.notDue ? 'notdue' : 'missing';
    return _compliance360Reject(reason, action.why + '钱一分没动。',
      { cost: action.cost });
  }
  var cost = action.cost;
  var cash = _compliance360Cash();
  if (cash == null || cash < cost) {
    return _compliance360Reject('cash', '给' + store.name + '安排' + name + '要 ' +
      _compliance360Money(cost) + '，公司现金眼下' +
      (cash == null ? '对不上' : '只有 ' + _compliance360Money(cash)) +
      '，不够付，先缓一缓，钱一分没动。', { cost: cost });
  }
  var gate = _compliance360Gate(cost, opts,
    '给' + store.name + '安排' + name);
  if (gate) { _compliance360Msg = gate.msg; return gate; }
  var seq = _compliance360NextSeq();
  var cycleDays = isFood ? P.foodCycleDays : P.fireCycleDays;
  var nextDay = today + cycleDays;
  var docNo, basis, why;
  if (isFood) {
    docNo = _compliance360DocNo('JC', seq, today);
    basis = store.name + '安排食安检测：食安风险约 ' + view.riskScore +
      '（' + view.riskLevelName + '）' +
      (view.worstRisk && view.worstRisk.level > 0
        ? '，最要紧的是' + view.worstRisk.name : '') +
      '，请检测的人查食材、冷藏温度、食品留样与后厨卫生，报告留档，' +
      '检测费 ' + _compliance360Money(cost) + '（' + action.costBasis +
      '）现款付清，下回检测' + _compliance360Date(nextDay) +
      '到期。检测本身不改食安风险、不续证，查出的问题照报告整改。';
    why = '检测单 ' + docNo + '：' + store.name + '食安检测';
  } else {
    docNo = _compliance360DocNo('XF', seq, today);
    var fireLic = view.licenses[1];
    basis = store.name + '安排消防维护：' +
      (fireLic.known
        ? '消防年检' + fireLic.expiryTxt + '到期（' + fireLic.statusTxt + '）'
        : '消防年检的账暂缺') +
      (view.health == null ? '' : '，门店健康分 ' + view.health) +
      '，师傅逐项查灭火器、疏散通道、燃气与油烟管道，该换的换、该清的清，' +
      '维护费 ' + _compliance360Money(cost) + '（' + action.costBasis +
      '）现款付清，下回维护' + _compliance360Date(nextDay) +
      '到期。维护不代替消防年检、不延长年检到期日。';
    why = '维护单 ' + docNo + '：' + store.name + '消防维护';
  }
  if (!_compliance360Spend(store, cost, why)) {
    _compliance360GateRollback(opts);
    return _compliance360Reject('settle',
      name + '的钱没能付出去，这回没办成，钱一分没动，稍后再试。');
  }
  _compliance360GateCommit(opts);
  _compliance360Record(store, kind, docNo, cost, nextDay, basis);
  _compliance360Feed(kind, store.name + name + '办完了，花了 ' +
    _compliance360Money(cost) + '（单号 ' + docNo + '），下回' +
    _compliance360Date(nextDay) + '到期' +
    (isFood ? '，报告留档，查出的问题照报告整改。'
      : '，灭火器、疏散通道、燃气与油烟管道都查了一遍。'));
  _compliance360Msg = '✓ ' + name + '办完了：' + store.name + '花了 ' +
    _compliance360Money(cost) + '（单号 ' + docNo + '），下回' +
    _compliance360Date(nextDay) + '到期。' +
    (isFood ? '报告留档，检测本身不改食安风险、不续证。'
      : '维护不代替消防年检、不延长年检到期日。');
  return {
    ok: true, docNo: docNo, storeId: store.id, kind: kind,
    cost: cost, nextDay: nextDay, nextTxt: _compliance360Date(nextDay),
    basis: basis, msg: _compliance360Msg,
  };
}
function compliance360FoodTest(storeId, opts) {
  return _compliance360Do('foodtest', storeId, opts);
}
function compliance360FireMaint(storeId, opts) {
  return _compliance360Do('firemaint', storeId, opts);
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _compliance360BtnStyle(active) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    (active
      ? 'background:#14532d;color:#fbf6ea;font-weight:700'
      : 'background:#fbf6ea;color:#17352b');
}
function _compliance360Row(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _compliance360Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _compliance360Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _compliance360Esc(valueTxt) + '</span></div>';
}
function compliance360CardHTML(storeId) {
  var view = compliance360View(storeId);
  var html = '<div class="compliance360-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),rgba(20,83,45,.88));' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '吴律师和周敏把这家店的证照与食安摆在桌上：哪张证哪天到期、' +
    '食安哪项挂着事、消防与健康证要不要紧，都在下面。账上没记上的' +
    '就写暂缺，不编日子。食安检测与消防维护真付钱，续证仍走法务那边。' +
    '</div>';
  if (_compliance360Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _compliance360Esc(_compliance360Msg) + '</div>';
  }
  if (view.stores.length > 1) {
    html += '<div style="margin:6px 0">';
    view.stores.forEach(function (s) {
      var active = !!(view.store && String(view.store.id) === String(s.id));
      html += '<button type="button" data-compliance360-store="' +
        _compliance360Esc(s.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _compliance360BtnStyle(active) + '">' +
        _compliance360Esc(s.name) + '</button>';
    });
    html += '</div>';
  }
  if (!view.store) {
    view.missing.forEach(function (m) {
      html += '<div style="margin:6px 0">' + _compliance360Esc(m) + '</div>';
    });
    html += '</div>';
    return html;
  }
  html += '<div style="margin:6px 0">' + _compliance360Esc(view.text) +
    (view.cashYuan == null ? ''
      : '公司现金眼下 ' + _compliance360Money(view.cashYuan) + '。') +
    '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    _compliance360Esc(view.store.name) + '证照到期</div>';
  view.licenses.forEach(function (l) {
    html += _compliance360Row(l.name + '　' + l.levelTxt,
      l.known ? l.expiryTxt + '到期' : '暂缺',
      l.known ? l.statusTxt +
        (l.daysLeft < 0 ? '，已过期 ' + (-l.daysLeft) + ' 天'
          : '，还有 ' + l.daysLeft + ' 天') +
        (l.fineDueYuan > 0
          ? '，欠罚款 ' + _compliance360Money(l.fineDueYuan) : '')
        : '账暂缺，不编到期日');
  });
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '食安事项' + (view.riskScore == null ? '（风险暂缺）'
      : '（风险约 ' + view.riskScore + '，' +
        _compliance360Esc(view.riskLevelName) + '）') + '</div>';
  if (view.foodRisks.length) {
    view.foodRisks.forEach(function (r) {
      html += _compliance360Row(r.name + '　' + r.levelTxt,
        r.known ? r.levelTxt.split(' ')[1] : '暂缺', r.text);
    });
  } else {
    html += '<div style="margin:4px 0">食安事项的账暂缺，先判不了，不编风险。</div>';
  }
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '监管与评价提醒</div>';
  html += _compliance360Row('门店健康分',
    view.health == null ? '暂缺' : String(view.health),
    view.health == null ? '账暂缺，靠健康分判的提示先不判'
      : view.health < 60 ? '✕ 低于 60，食品安全与消防都容易被盯上'
      : view.health < 70 ? '▲ 低于 70，食品安全容易被巡查记下'
      : '● 没低到被巡查盯上的地步');
  html += _compliance360Row('顾客评分',
    view.rating == null ? '暂缺' : view.rating.toFixed(1) + ' 分',
    view.rating == null ? '账暂缺，投诉提示先判不了'
      : view.rating < 3.8 ? '▲ 低于 3.8 分，投诉容易被转过来核实'
      : '● 投诉还没攒到被转过来核实的地步');
  view.gov.clues.forEach(function (c) {
    html += '<div style="margin:3px 0">▲ ' + _compliance360Esc(c.kindName) +
      '提示：' + _compliance360Esc(c.text) + '</div>';
  });
  view.gov.cases.forEach(function (c) {
    html += '<div style="margin:3px 0">▲ ' + _compliance360Esc(c.text) + '</div>';
  });
  if (!view.gov.clues.length && !view.gov.cases.length) {
    html += '<div style="margin:3px 0">' + _compliance360Esc(view.gov.text) + '</div>';
  }
  html += '<div style="opacity:.78;font-size:12px;margin:3px 0">' +
    '这里只提醒，不替监管下认定，也不改健康分和顾客评分；' +
    '该整改的照认定办，该续的证照法务那边办。</div>';
  var acts = [view.actions.foodTest, view.actions.fireMaint];
  html += '<div style="margin:6px 0">';
  acts.forEach(function (a) {
    if (a.can) {
      html += '<button type="button" data-compliance360-' +
        (a.kind === 'foodtest' ? 'foodtest' : 'firemaint') + '="1" style="' +
        _compliance360BtnStyle(false) + '">安排' + a.name + ' · ' +
        _compliance360Money(a.cost) + '</button>';
    }
  });
  html += '</div>';
  acts.forEach(function (a) {
    html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
      _compliance360Esc(a.name + '：上回' + a.lastTxt +
        (a.lastDay ? '，下回' + a.nextTxt + '到期' : '') +
        '，费用' + a.costBasis + '。' + (a.can ? '' : a.why)) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _compliance360Esc(m) + '</div>';
  });
  if (view.entries.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '这家店的合规台账</div>';
    view.entries.forEach(function (o) {
      html += _compliance360Row(o.dateTxt + ' · ' + o.docNo,
        o.kindTxt + ' ' + _compliance360Money(o.amountYuan),
        '已付清' + (o.nextTxt ? '，下回' + o.nextTxt + '到期' : ''));
    });
  }
  html += '</div>';
  return html;
}
function compliance360Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = compliance360CardHTML(_compliance360SelStore);
          compliance360Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._compliance360Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._compliance360Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-compliance360-store]', function (b) {
    _compliance360SelStore = b.getAttribute('data-compliance360-store');
    draw();
  });
  var act = function (attr, fn) {
    bindAll('[' + attr + ']', function () {
      var view = compliance360View(_compliance360SelStore);
      if (view.store) fn(view.store.id);
      draw();
    });
  };
  act('data-compliance360-foodtest', function (sid) {
    compliance360FoodTest(sid);
  });
  act('data-compliance360-firemaint', function (sid) {
    compliance360FireMaint(sid);
  });
}
/* 总部总览挂载：整张卡摆到眼前，选店办事后重画。 */
function compliance360Mount(el, storeId, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  if (storeId != null && storeId !== '') _compliance360SelStore = storeId;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>门店合规与风险</h4><div id="compliance360Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#compliance360Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = compliance360CardHTML(_compliance360SelStore);
    compliance360Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 门店合规与风险结束 v3.60 ================= */
