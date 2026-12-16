/* ================= 政府监管（sandbox/gov352.js）v3.52 =================
 * 政府监管第一步：机构台账 + 执法流程案件。监管机构是城
 * 市里独立运行的外部组织，按自己的计划巡查、受理投诉、
 * 检查认定；企业只能配合检查、提交材料、安排整改，觉得
 * 处理不公可以申请行政复议——机构的人事、计划与经费都
 * 不归企业管，卡上也没有那样的入口。
 *   ① 机构台账 gov352Agencies()：按有自家门店的城市派生
 *      四类市级机构（市场监督管理局 / 税务局 / 人力资源
 *      和社会保障局 / 消防救援支队）+ 每城一个市场监管基
 *      层所。统一机构 ID 如 gz-market、gz-market-base，
 *      同一座城永远同一个号，地图标记、详情与案件共用。
 *      办公地点摆在辖区门店坐标质心旁的确定位置（虚拟办
 *      公地点）；门店没坐标的城市明说位置还没摆上，不编。
 *      执法人员数、待处理案件、检查计划、巡查节奏与办结
 *      速度都按辖区门店数和眼下风险线索确定性派生，同一
 *      天看多少次都一样，辖区越忙、线索越多，巡查越密。
 *   ② 线索确定性产生，绝不随机罚款：门店健康分低于 70
 *      出食品安全线索（基层所）、顾客评分低于 3.8 出消
 *      费者投诉线索（市市场监管局）、健康分低于 60 出消
 *      防隐患线索（消防救援支队）；没风险就明说无线索。
 *      健康分或评分没记上的门店不凭空出线索。
 *   ③ 执法流程 gov352Do(action, caseKey, opts)：'cooperate'
 *      配合检查提交材料（不花钱）→ 受理检查认定：健康分
 *      65 及以上认定一般问题、责令整改；低于 65 认定严
 *      重问题、责令整改并处罚款（按门店营收两倍计、取整
 *      到百元、封顶 ¥20,000，认定后当场从公司现金缴纳，
 *      罚款只经这条流程产生）。投诉线索的门店若没记健康
 *      分，按评分折算认定。'rectify' 安排整改真扣钱（一
 *      般 ¥3,000 / 严重 ¥8,000）→ 整改中，三天后复查通
 *      过结案（复查在 gov352View() 里懒结算，食安与消防
 *      整改过关的门店健康分抬回 72）；'appeal' 申请行政
 *      复议（只有罚了款的案件能办，律师费 ¥2,000 真扣，
 *      一案一次：认定健康分 60 及以上复议减半、退回一半
 *      罚款到公司现金，低于 60 维持原处理）。每步都留记
 *      录（年月日 + 一句话）。结案后同一风险十四天内不再
 *      出新线索，免得刚整改完又被同一件事追着查。
 *   ④ 钱只走公司现金：GAME.mut.money.spend / earn，科目
 *      misc，bizRef type 'gov352'；大额先过与其它部门同
 *      一道门（governanceMajorExecuteGate 在场才守卫，确
 *      认经 opts 传入），现金不够或被门拦下都零副作用。
 *      合规不给来客好处——整改只是把问题解决掉，不涨客流。
 * 状态挂 GAME.state.cross.gov352（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看机构、线索、卡片都不落键，第一次
 * 真办理才落键；旧档没有这一格照常打开。拒绝零副作用：假
 * 动作、假线索、顺序不对、重复办理、现金不够，一律不落键
 * 不扣钱。开局零变化。文案只写游戏世界里的事，日期一律年
 * 月日，按钮不小于 44px。卡片走总部总览的企业经营冷色样
 * 子，与生活场景的暖色分开。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/ 镜
 *     像再拼版；与其它文件无硬依赖（fmtDate、governance
 *     门、money 出口都守卫读取）；
 *   - 挂载：总部总览 gov352Mount(el, rerender) 一行；或
 *     gov352CardHTML() 摆卡 + gov352Bind(root, rerender)
 *     绑按钮；机构点开详情即本版可见交互改进。地图机构
 *     图层读 gov352Agencies() 的 id / cat / level / lng /
 *     lat 摆标记，点标记按 id 回本卡详情；
 *   - 读档后调 gov352Restore(存档里的 cross.gov352，旧档
 *     传 undefined 清残留）；只读看调 gov352View()。
 * 函数名查重：gov352 / _gov352 前缀在 sandbox 内无重名
 * （2026-12-16 grep 核过）。 */
var _gov352Params = {
  foodHealth: 70,        /* 健康分低于此数出食品安全线索 */
  fireHealth: 60,        /* 健康分低于此数出消防隐患线索 */
  complaintRating: 3.8,  /* 评分低于此数出消费者投诉线索 */
  seriousHealth: 65,     /* 认定健康分低于此数算严重问题 */
  appealWinHealth: 60,   /* 认定健康分到此数复议减半 */
  fineRevenueMul: 2,     /* 罚款按门店营收的倍数计 */
  fineMin: 2000, fineCap: 20000,
  rectifyGeneral: 3000, rectifySerious: 8000,
  appealFee: 2000,
  reviewDays: 3,         /* 安排整改后几天复查 */
  cooldownDays: 14,      /* 结案后同一风险多少天内不出新线索 */
  healthAfterRectify: 72,
  caseCap: 80, logCap: 60,
};
/* 城市拼音首字母：机构 ID 的城名前缀；认不出的城市用稳定
 * 散列号，同一座城永远同一个前缀。 */
var _gov352CityCode = {
  '广州': 'gz', '深圳': 'sz', '上海': 'sh', '北京': 'bj', '杭州': 'hz',
  '成都': 'cd', '重庆': 'cq', '武汉': 'wh', '西安': 'xa', '南京': 'nj',
  '苏州': 'suz', '天津': 'tj', '长沙': 'cs', '郑州': 'zz', '青岛': 'qd',
  '大连': 'dl', '厦门': 'xm', '昆明': 'km', '合肥': 'hf', '福州': 'fz',
  '济南': 'jn', '沈阳': 'sy', '哈尔滨': 'heb', '长春': 'cc',
  '石家庄': 'sjz', '太原': 'ty', '南昌': 'nc', '贵阳': 'gy',
  '南宁': 'nn', '兰州': 'lz', '海口': 'hk', '乌鲁木齐': 'wlmq',
  '呼和浩特': 'hhht', '银川': 'yc', '西宁': 'xn', '拉萨': 'ls',
  '东莞': 'dg', '佛山': 'fs', '无锡': 'wx', '宁波': 'nb', '温州': 'wz',
};
var _gov352Cats = [
  { cat: 'market', suffix: '市场监督管理局', level: '市级',
    duty: '管全市的食品安全、价格、广告和消费者权益，餐饮门店是它日常盯着的重点。',
    plans: ['本月抽查餐饮门店的进货台账与后厨卫生，投诉多的店先查。',
      '本月开展价格与广告专项检查，菜单标价、促销说法都要对得上。',
      '本月受理消费者投诉集中核查，同一家店投诉扎堆的优先上门。'],
    staffBase: 36, backlogBase: 18, dx: 0.012, dy: 0.008 },
  { cat: 'tax', suffix: '税务局', level: '市级',
    duty: '管全市企业的税务登记、申报与缴纳，发票开具也在它这儿核对。',
    plans: ['本月核对餐饮企业的申报与发票开具，账实对不上的约谈说明。',
      '本月开展发票使用抽查，连锁门店逐店核对开票记录。',
      '本月提醒汇算清缴进度，逾期未报的企业逐户催办。'],
    staffBase: 30, backlogBase: 14, dx: -0.011, dy: 0.009 },
  { cat: 'labor', suffix: '人力资源和社会保障局', level: '市级',
    duty: '管全市的用工合同、社保缴纳与工资发放，员工投诉多半先到它这儿。',
    plans: ['本月抽查餐饮企业的劳动合同与社保缴纳，临时用工是重点。',
      '本月受理工资拖欠投诉，核实一家处理一家。',
      '本月开展用工规范巡查，排班与加班记录都要留痕。'],
    staffBase: 24, backlogBase: 11, dx: 0.010, dy: -0.010 },
  { cat: 'fire', suffix: '消防救援支队', level: '市级',
    duty: '管全市的消防安全，餐饮后厨的燃气、油烟管道与疏散通道是检查重点。',
    plans: ['本月排查餐饮场所燃气与油烟管道，隐患当场下整改通知。',
      '本月抽查疏散通道与灭火器材，堵了通道的限期清理。',
      '本月开展夜间营业场所消防巡查，后厨留人值守情况一并核对。'],
    staffBase: 28, backlogBase: 12, dx: -0.012, dy: -0.008 },
];
var _gov352Kinds = {
  food: { name: '食品安全线索', cat: 'market', base: true,
    source: '基层所日常巡查发现' },
  complaint: { name: '消费者投诉线索', cat: 'market', base: false,
    source: '消费者投诉转来' },
  fire: { name: '消防隐患线索', cat: 'fire', base: false,
    source: '消防隐患排查发现' },
};
var _gov352Msg = '';
var _gov352Sel = null; /* 卡上眼下点开的机构，只记在眼前、不进存档 */

/* ---------- 小工具 ---------- */
function _gov352Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _gov352Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _gov352BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _gov352Hash(str) {
  var h = 2166136261;
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function _gov352Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _gov352Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _gov352Money(yuan) {
  return '¥' + Math.round(yuan || 0).toLocaleString('zh-CN');
}
function _gov352CityName(city) {
  var c = String(city || '').trim();
  return /市$/.test(c) ? c : c + '市';
}
function _gov352Cash() {
  try {
    var c = +GAME.state.money.cash;
    return isFinite(c) ? c : null;
  } catch (e) { return null; }
}

/* ---------- 门店与城市（只读派生） ---------- */
function _gov352Stores() {
  var out = [];
  try {
    var list = GAME.state.stores.list;
    if (!Array.isArray(list)) return out;
    list.forEach(function (s) {
      if (!s || _gov352BadId(s.id) || !s.city) return;
      if (s.status && s.status !== '营业中') return;
      out.push(s);
    });
  } catch (e) {}
  return out;
}
function _gov352Cities() {
  /* 城名先收掉「市」字再归组（广州与广州市是同一座城），
   * 字典用无原型对象：城名叫 constructor / __proto__ 也
   * 不崩、不污染。 */
  var byCity = Object.create(null), order = [];
  _gov352Stores().forEach(function (s) {
    var city = String(s.city).trim().replace(/市$/, '');
    if (!city) return;
    if (!byCity[city]) { byCity[city] = []; order.push(city); }
    byCity[city].push(s);
  });
  /* 城名前缀：拼音首字母优先，两座城撞了后者带散列尾号，
   * 按城名排序定先后，同一批城市永远同一套号；尾号还撞
   * 就接着加，直到机构号不重。 */
  var used = Object.create(null), codes = Object.create(null);
  order.slice().sort().forEach(function (city) {
    var code = Object.prototype.hasOwnProperty.call(_gov352CityCode, city)
      ? _gov352CityCode[city]
      : ('c' + _gov352Hash(city).toString(16).slice(0, 6));
    var tail = _gov352Hash(city).toString(16);
    var n = 0;
    while (used[code]) {
      n += 1;
      code = code + tail.slice(0, 2) + (n > 1 ? String(n) : '');
    }
    used[code] = true;
    codes[city] = code;
  });
  return order.map(function (city) {
    var stores = byCity[city];
    var lngs = [], lats = [], zones = [];
    stores.forEach(function (s) {
      var lng = +s.lng, lat = +s.lat;
      if (isFinite(lng) && isFinite(lat) && lng !== 0 && lat !== 0 &&
          Math.abs(lng) <= 180 && Math.abs(lat) <= 90) {
        lngs.push(lng); lats.push(lat);
      }
      if (s.zone && zones.indexOf(String(s.zone)) < 0) zones.push(String(s.zone));
    });
    var centroid = null;
    if (lngs.length) {
      var sum = function (a) { return a.reduce(function (n, x) { return n + x; }, 0); };
      centroid = { lng: sum(lngs) / lngs.length, lat: sum(lats) / lats.length };
    }
    return { city: city, code: codes[city], stores: stores,
      centroid: centroid, zones: zones };
  });
}
function _gov352HealthOf(s) {
  var h = +s.health;
  return (s.health != null && isFinite(h)) ? Math.max(0, Math.min(100, h)) : null;
}
function _gov352RatingOf(s) {
  var r = +s.rating;
  return (s.rating != null && isFinite(r)) ? Math.max(0, Math.min(5, r)) : null;
}
/* 认定用的健康分：记了健康分用健康分；投诉线索的门店没记
 * 健康分时按评分折算（满分五分折成百分），不凭空编。 */
function _gov352FindingHealth(s) {
  var h = _gov352HealthOf(s);
  if (h != null) return Math.round(h);
  var r = _gov352RatingOf(s);
  return r == null ? null : Math.round(r * 20);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _gov352HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.gov352 && typeof GAME.state.cross.gov352 === 'object' &&
      !Array.isArray(GAME.state.cross.gov352));
  } catch (e) { return false; }
}
function _gov352Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, cases: [], log: [],
    stats: { cooperated: 0, fines: 0, rectified: 0, appeals: 0,
      refunds: 0, closed: 0, spent: 0 } };
}
function _gov352CleanCase(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (!/^gov352-\d+$/.test(String(raw.id || ''))) return null;
  /* 种类白名单：constructor / __proto__ 这类原型键不算案件 */
  if (['food', 'complaint', 'fire'].indexOf(raw.kind) < 0) return null;
  if (['ordered', 'rectifying', 'closed'].indexOf(raw.status) < 0) return null;
  if ((typeof raw.storeId !== 'string' && typeof raw.storeId !== 'number') ||
      _gov352BadId(raw.storeId)) return null;
  var day = function (v, hi) {
    return Math.min(hi == null ? today : hi,
      Math.round(_gov352Num(v, 0, 100000, 0)));
  };
  var health = Math.round(_gov352Num(raw.health, 0, 100, 0));
  /* 认定口径自洽：严重与否由认定健康分定，一般问题没有罚款，
   * 严重问题罚款在下限与封顶之间且取整到百元——自相矛盾的
   * 坏档案件不能靠复议退回一笔没缴过的罚款。 */
  var severity = health < _gov352Params.seriousHealth ? 'serious' : 'general';
  var fine = Math.round(_gov352Num(raw.fine, 0, _gov352Params.fineCap, 0) / 100) * 100;
  if (severity !== 'serious' || fine < _gov352Params.fineMin) fine = 0;
  var clueKey = String(raw.clueKey || '');
  if (!/^clue-.+-(food|complaint|fire)$/.test(clueKey) ||
      clueKey.slice(-(raw.kind.length + 1)) !== '-' + raw.kind) {
    clueKey = 'clue-' + String(raw.storeId) + '-' + raw.kind;
  }
  var c = {
    id: String(raw.id),
    clueKey: clueKey,
    kind: raw.kind,
    storeId: raw.storeId,
    storeName: String(raw.storeName || '门店').slice(0, 40),
    city: String(raw.city || '').slice(0, 20),
    agencyId: /^[a-z0-9-]+$/.test(String(raw.agencyId || '')) ? String(raw.agencyId) : '',
    agencyName: String(raw.agencyName || '').slice(0, 40),
    status: raw.status,
    severity: severity,
    health: health,
    fine: fine,
    rectifyCost: severity === 'serious'
      ? _gov352Params.rectifySerious : _gov352Params.rectifyGeneral,
    foundDay: day(raw.foundDay), orderedDay: day(raw.orderedDay),
    rectifyDay: day(raw.rectifyDay),
    reviewDay: day(raw.reviewDay, today + 30),
    closedDay: day(raw.closedDay),
    appealed: !!raw.appealed,
    appealWon: false,
    refund: 0,
    refundDue: 0,
  };
  if (!c.orderedDay) c.orderedDay = c.foundDay || today;
  if (!c.foundDay || c.foundDay > c.orderedDay) c.foundDay = c.orderedDay;
  /* 复议口径自洽：没复议过没有退回；认定健康分到线才减半，
   * 已退 + 待退至多罚款一半。 */
  if (c.appealed && fine > 0 && health >= _gov352Params.appealWinHealth) {
    var half = Math.floor(fine / 2);
    c.appealWon = true;
    c.refund = Math.min(half,
      Math.round(_gov352Num(raw.refund, 0, _gov352Params.fineCap, 0)));
    c.refundDue = Math.min(half - c.refund,
      Math.round(_gov352Num(raw.refundDue, 0, _gov352Params.fineCap, 0)));
  }
  /* 流程口径自洽：整改中/已结案必须真安排过整改，复查日
   * 恒为整改后三天——没整改过的假案件退回责令整改，不能
   * 看一眼就白结案、白抬健康分、白占结案冷却。 */
  var rectified = c.rectifyDay > 0 && c.rectifyDay >= c.orderedDay;
  if (c.status === 'ordered' || !rectified) {
    c.status = 'ordered';
    c.rectifyDay = 0; c.reviewDay = 0; c.closedDay = 0;
  } else {
    c.reviewDay = c.rectifyDay + _gov352Params.reviewDays;
    if (c.status === 'closed') {
      if (c.closedDay < c.reviewDay) {
        if (c.reviewDay <= today) c.closedDay = c.reviewDay;
        else { c.status = 'rectifying'; c.closedDay = 0; }
      }
    } else {
      c.closedDay = 0;
    }
  }
  return c;
}
/* 坏档清洗：原型键、假案件、重复案件、天文数、多余格子一
 * 律收回界内。只清洗已有状态，不给旧档添格。 */
function _gov352Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _gov352Day();
  st.v = 1;
  st.seq = Math.round(_gov352Num(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_gov352Num(st.engagedDay, 0, 100000, 0)));
  var seen = Object.create(null), seenOpenClue = Object.create(null), cases = [];
  (Array.isArray(st.cases) ? st.cases : []).slice(0, 400).forEach(function (raw) {
    var c = _gov352CleanCase(raw, today);
    if (!c) return;
    /* 序号接续已有案件号，坏档把 seq 写小了也不撞号 */
    var num = parseInt(c.id.slice(7), 10);
    if (isFinite(num) && num > st.seq) st.seq = num;
    if (seen[c.id]) return;
    /* 同一线索至多一件未结案件，重复的收走，免得整改复议各收两遍 */
    if (c.status !== 'closed' && seenOpenClue[c.clueKey]) return;
    seen[c.id] = true;
    if (c.status !== 'closed') seenOpenClue[c.clueKey] = true;
    cases.push(c);
  });
  /* 台账上限只收已结案的旧案件，未结清的一件不丢 */
  var openCount = cases.filter(function (x) { return x.status !== 'closed'; }).length;
  var closedBudget = Math.max(0, _gov352Params.caseCap - openCount);
  var closedKept = 0;
  st.cases = cases.filter(function (c) {
    if (c.status !== 'closed') return true;
    closedKept += 1;
    return closedKept <= closedBudget;
  });
  var log = [];
  (Array.isArray(st.log) ? st.log : []).slice(0, 400).forEach(function (raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
    var text = String(raw.text || '').trim().slice(0, 220);
    if (!text) return;
    log.push({
      day: Math.min(today, Math.round(_gov352Num(raw.day, 0, 100000, 0))),
      caseId: /^gov352-\d+$/.test(String(raw.caseId || '')) ? String(raw.caseId) : '',
      text: text,
    });
  });
  st.log = log.slice(0, _gov352Params.logCap);
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats))
    ? st.stats : {};
  st.stats = {
    cooperated: Math.round(_gov352Num(stats.cooperated, 0, 100000, 0)),
    fines: Math.round(_gov352Num(stats.fines, 0, 100000000, 0)),
    rectified: Math.round(_gov352Num(stats.rectified, 0, 100000, 0)),
    appeals: Math.round(_gov352Num(stats.appeals, 0, 100000, 0)),
    refunds: Math.round(_gov352Num(stats.refunds, 0, 100000000, 0)),
    closed: Math.round(_gov352Num(stats.closed, 0, 100000, 0)),
    spent: Math.round(_gov352Num(stats.spent, 0, 100000000, 0)),
  };
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'cases', 'log', 'stats'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _gov352Peek() {
  if (!_gov352HasState()) return null;
  try { return _gov352Clean(GAME.state.cross.gov352); } catch (e) { return null; }
}
function _gov352Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_gov352HasState()) GAME.state.cross.gov352 = _gov352Blank(_gov352Day());
  return _gov352Clean(GAME.state.cross.gov352);
}
/* 读档后以存档为准：传存档里的 gov352，旧档传 undefined
 * 删掉残留，不串档。 */
function gov352Restore(saved) {
  if (arguments.length === 0) return _gov352Peek();
  _gov352Msg = ''; _gov352Sel = null;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.gov352 = _gov352Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.gov352;
  }
  return _gov352Peek();
}
function _gov352Log(st, day, caseId, text) {
  st.log.unshift({ day: day, caseId: caseId || '', text: text });
  if (st.log.length > _gov352Params.logCap) st.log.length = _gov352Params.logCap;
}

/* ---------- 线索：确定性派生，只看不落键 ---------- */
function _gov352RawClues() {
  var clues = [];
  _gov352Cities().forEach(function (c) {
    c.stores.forEach(function (s) {
      var health = _gov352HealthOf(s);
      var rating = _gov352RatingOf(s);
      var name = String(s.name || '门店');
      var push = function (kind, detail) {
        var def = _gov352Kinds[kind];
        clues.push({
          key: 'clue-' + String(s.id) + '-' + kind,
          kind: kind, kindName: def.name, source: def.source,
          storeId: s.id, storeName: name, city: c.city,
          agencyId: c.code + '-' + def.cat + (def.base ? '-base' : ''),
          health: health, rating: rating, detail: detail,
        });
      };
      if (health != null && health < _gov352Params.fireHealth) {
        push('fire', name + '健康分只有 ' + Math.round(health) +
          '，后厨燃气、油烟管道与疏散通道都得查一遍，消防那边已经盯上了。');
      }
      if (health != null && health < _gov352Params.foodHealth) {
        push('food', name + '健康分只有 ' + Math.round(health) +
          '，进货台账、后厨卫生与留样记录怕是经不起细查，基层所巡查时记下了。');
      }
      if (rating != null && rating < _gov352Params.complaintRating) {
        push('complaint', name + '顾客评分只有 ' + rating.toFixed(1) +
          ' 分，投诉攒了不少，市场监管局把线索转了过来，要核实处理。');
      }
    });
  });
  var rank = { fire: 0, food: 1, complaint: 2 };
  clues.sort(function (a, b) {
    if (rank[a.kind] !== rank[b.kind]) return rank[a.kind] - rank[b.kind];
    var ha = a.health == null ? 999 : a.health;
    var hb = b.health == null ? 999 : b.health;
    if (ha !== hb) return ha - hb;
    return a.key < b.key ? -1 : 1;
  });
  return clues;
}
function _gov352OpenCase(st, clueKey) {
  if (!st) return null;
  var found = null;
  st.cases.forEach(function (c) {
    if (c.clueKey === clueKey && c.status !== 'closed') found = c;
  });
  return found;
}
function _gov352Cooling(st, clueKey, today) {
  if (!st) return false;
  var cool = false;
  st.cases.forEach(function (c) {
    if (c.clueKey === clueKey && c.status === 'closed' && c.closedDay &&
        today - c.closedDay < _gov352Params.cooldownDays) cool = true;
  });
  return cool;
}

/* ---------- 机构台账与机构自身运行（只看不落键） ---------- */
function gov352Agencies() {
  var today = _gov352Day();
  var st = _gov352Peek();
  var rawClues = _gov352RawClues();
  var out = [];
  _gov352Cities().forEach(function (c) {
    var defs = _gov352Cats.concat([{
      cat: 'market', suffix: '市场监督管理局基层监管所', level: '基层',
      base: true,
      duty: '管辖区里门店的日常巡查，食品安全的小事多半先到它这儿，' +
        '查实了再往市局报。',
      plans: ['本周逐街巡查餐饮门店，健康证、进货台账与后厨卫生逐项看。',
        '本周回访上月整改过的门店，改没改到位当场核对。',
        '本周受理辖区投诉，同一家店反复被投诉的重点上门。'],
      staffBase: 8, backlogBase: 8, dx: 0.004, dy: 0.003,
    }]);
    defs.forEach(function (def) {
      var id = c.code + '-' + def.cat + (def.base ? '-base' : '');
      var seed = _gov352Hash(id);
      var storeCount = c.stores.length;
      var riskCount = rawClues.filter(function (x) { return x.agencyId === id; }).length;
      var openCases = st ? st.cases.filter(function (x) {
        return x.agencyId === id && x.status !== 'closed';
      }).length : 0;
      var staff = Math.min(320, def.staffBase +
        storeCount * (def.base ? 2 : 5) + (seed % (def.base ? 5 : 13)));
      var backlogBase = (seed % def.backlogBase) + storeCount * (def.base ? 1 : 2);
      var backlog = backlogBase + openCases;
      var patrolDays = Math.max(3, Math.min(14,
        (def.base ? 9 : 14) - storeCount - riskCount * 2));
      var settleDays = Math.max(3, Math.min(12,
        Math.round(5 + backlog / 12 - staff / 40)));
      var load = storeCount * 2 + riskCount * 3 + backlog;
      var intensity = load >= 34 ? '吃紧' : load >= 20 ? '偏紧' : '平稳';
      var week = Math.floor(today / 7);
      var plan = def.plans[(seed + week) % def.plans.length];
      var jurisdiction = _gov352CityName(c.city) + '全市' +
        (c.zones.length ? '（咱们的店在' + c.zones.join('、') + '）' : '') +
        '。' + def.duty;
      out.push({
        id: id,
        name: _gov352CityName(c.city) + def.suffix,
        cat: def.cat, level: def.level, city: c.city,
        jurisdiction: jurisdiction,
        stores: storeCount, staff: staff, backlog: backlog,
        openCases: openCases, riskClues: riskCount,
        plan: plan,
        patrolDays: patrolDays,
        patrolText: '约每 ' + patrolDays + ' 天巡查一轮辖区门店' +
          (riskCount ? '，眼下有 ' + riskCount + ' 条与咱们相关的风险线索，巡查排得更密' : ''),
        settleDays: settleDays,
        efficiencyText: '一般案件约 ' + settleDays + ' 天有处理结果' +
          (backlog >= 20 ? '，手头案件积压偏多，排队要等一等' : ''),
        intensity: intensity,
        lng: c.centroid ? +(c.centroid.lng + def.dx).toFixed(6) : null,
        lat: c.centroid ? +(c.centroid.lat + def.dy).toFixed(6) : null,
        locText: c.centroid
          ? '办公地点在' + _gov352CityName(c.city) + '辖区内，地图上摆了标记。'
          : '办公地点的位置还没摆上地图，先按辖区与检查计划办事，不编位置。',
      });
    });
  });
  return out;
}
function _gov352AgencyById(id) {
  var found = null;
  gov352Agencies().forEach(function (a) { if (a.id === id) found = a; });
  return found;
}

/* ---------- 复查懒结算：整改到期在看的时候结案 ---------- */
function _gov352Settle() {
  var st = _gov352Peek();
  if (!st) return 0;
  var today = _gov352Day();
  var settled = 0;
  /* 复议退回待到账的补退：退回那笔当时没走通就记着，
   * 之后每次看卡顺手补退，只退一次、账目对得上。 */
  st.cases.forEach(function (c) {
    if (!c.refundDue || c.refundDue <= 0) return;
    var due = c.refundDue;
    var why = '行政复议退回罚款：' + c.storeName + '复议减半，' +
      c.agencyName + '退回罚款 ' + _gov352Money(due);
    if (_gov352Earn(due, why, c.id)) {
      c.refund += due;
      c.refundDue = 0;
      st.stats.refunds += due;
      settled += 1;
      _gov352Log(st, today, c.id,
        _gov352Date(today) + '，' + c.storeName + '复议退回的罚款 ' +
        _gov352Money(due) + ' 到账了。');
    }
  });
  st.cases.forEach(function (c) {
    if (c.status !== 'rectifying' || !c.reviewDay || today < c.reviewDay) return;
    c.status = 'closed';
    c.closedDay = c.reviewDay;
    st.stats.closed += 1;
    settled += 1;
    var healthNote = '';
    if (c.kind === 'food' || c.kind === 'fire') {
      try {
        var store = null;
        _gov352Stores().forEach(function (s) {
          if (String(s.id) === String(c.storeId)) store = s;
        });
        var h = store ? _gov352HealthOf(store) : null;
        if (store && h != null && h < _gov352Params.healthAfterRectify &&
            GAME.mut && GAME.mut.stores &&
            typeof GAME.mut.stores.setHealth === 'function' &&
            GAME.mut.stores.setHealth(store.id, _gov352Params.healthAfterRectify)) {
          healthNote = '，门店健康分抬回 ' + _gov352Params.healthAfterRectify;
        }
      } catch (e) {}
    }
    _gov352Log(st, c.closedDay, c.id,
      _gov352Date(c.closedDay) + '，' + c.agencyName + '复查' + c.storeName +
      '，整改到位，案件结案' + healthNote + '。');
  });
  return settled;
}

/* ---------- 视图（只看不落键；复查到期顺手结案） ---------- */
function _gov352CaseView(c, today) {
  var statusName = c.status === 'ordered' ? '已认定，责令整改'
    : c.status === 'rectifying' ? '整改中，等复查' : '已结案';
  return Object.assign({}, c, {
    kindName: _gov352Kinds[c.kind].name,
    statusName: statusName,
    severityName: c.severity === 'serious' ? '严重问题' : '一般问题',
    orderedDateTxt: c.orderedDay ? _gov352Date(c.orderedDay) : '',
    rectifyDateTxt: c.rectifyDay ? _gov352Date(c.rectifyDay) : '',
    reviewDateTxt: c.reviewDay ? _gov352Date(c.reviewDay) : '',
    closedDateTxt: c.closedDay ? _gov352Date(c.closedDay) : '',
    canRectify: c.status === 'ordered',
    canAppeal: c.status !== 'closed' && c.fine > 0 && !c.appealed,
    appealText: !c.appealed ? ''
      : c.appealWon
        ? '复议减半，已退回罚款 ' + _gov352Money(c.refund) +
          (c.refundDue ? '（另有 ' + _gov352Money(c.refundDue) + ' 退回待到账）' : '')
        : '复议维持原处理，罚款不退',
    daysToReview: c.status === 'rectifying'
      ? Math.max(0, c.reviewDay - today) : 0,
  });
}
function gov352View() {
  _gov352Settle();
  var today = _gov352Day();
  var st = _gov352Peek();
  var agencies = gov352Agencies();
  var agencyName = {};
  agencies.forEach(function (a) { agencyName[a.id] = a.name; });
  var clues = _gov352RawClues().filter(function (x) {
    return !_gov352OpenCase(st, x.key) && !_gov352Cooling(st, x.key, today);
  }).map(function (x) {
    return Object.assign({}, x, {
      agencyName: agencyName[x.agencyId] || '',
      dateTxt: _gov352Date(today),
      text: x.detail + '还没认定，先配合检查把情况说清，认定之后才谈得上整改与罚款。',
    });
  });
  var cases = (st ? st.cases : []).map(function (c) {
    return _gov352CaseView(c, today);
  });
  var open = cases.filter(function (c) { return c.status !== 'closed'; });
  var cities = _gov352Cities();
  var text;
  if (!cities.length) {
    text = '咱们还没有营业中的门店，监管机构的台账等第一家店开起来再摆。';
  } else if (clues.length) {
    text = '眼下有 ' + clues.length + ' 条风险线索' +
      (open.length ? '，另有 ' + open.length + ' 件案件在办' : '') +
      '。机构按自己的计划办事，企业能做的是配合检查、提交材料、安排整改。';
  } else if (open.length) {
    text = '没有新的风险线索，还有 ' + open.length +
      ' 件案件在办，按认定结果把整改做完、等复查。';
  } else {
    text = '眼下没有新的风险线索，各店照常把卫生、消防和顾客评价盯紧，' +
      '机构巡查来了配合就是。';
  }
  return {
    known: cities.length > 0,
    dateTxt: _gov352Date(today),
    agencies: agencies,
    clues: clues,
    cases: cases,
    openCases: open,
    log: (st ? st.log : []).map(function (l) {
      return { day: l.day, dateTxt: _gov352Date(l.day),
        caseId: l.caseId, text: l.text };
    }),
    stats: st ? Object.assign({}, st.stats)
      : { cooperated: 0, fines: 0, rectified: 0, appeals: 0,
          refunds: 0, closed: 0, spent: 0 },
    cash: _gov352Cash(),
    text: text,
  };
}

/* ---------- 钱与大额门 ---------- */
function _gov352Gate(fee, opts, what) {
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
      _gov352Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _gov352GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _gov352GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
function _gov352Spend(cost, why, caseId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(cost, why,
        { acct: 'misc', bizRef: { type: 'gov352', id: String(caseId) },
          memo: why }));
  } catch (e) { return false; }
}
function _gov352Earn(cost, why, caseId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(cost, why,
        { acct: 'misc', bizRef: { type: 'gov352', id: String(caseId) },
          memo: why }));
  } catch (e) { return false; }
}
function _gov352FineOf(store) {
  var rev = +store.revenue;
  if (!isFinite(rev) || rev <= 0) rev = 3000;
  var fine = Math.round(rev * _gov352Params.fineRevenueMul / 100) * 100;
  return Math.max(_gov352Params.fineMin,
    Math.min(_gov352Params.fineCap, fine));
}

/* ---------- 企业办理：配合 / 整改 / 复议 ---------- */
function gov352Do(action, caseKey, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  if (['cooperate', 'rectify', 'appeal'].indexOf(action) < 0) {
    return { ok: false, reason: 'action',
      msg: '企业能办的就三样：配合检查、安排整改、申请行政复议，选一样再来。' };
  }
  if (_gov352BadId(caseKey) || typeof caseKey !== 'string') {
    return { ok: false, reason: 'case',
      msg: '没认出这是哪条线索或哪件案件，先看眼下的线索与案件再定。' };
  }
  var today = _gov352Day();
  var st0 = _gov352Peek();

  if (action === 'cooperate') {
    var clue = null;
    _gov352RawClues().forEach(function (x) { if (x.key === caseKey) clue = x; });
    if (!clue) {
      return { ok: false, reason: 'clue',
        msg: '眼下没有这条线索了，门店情况变了就按新的来，先看线索列表。' };
    }
    if (_gov352OpenCase(st0, clue.key)) {
      return { ok: false, reason: 'repeat',
        msg: clue.storeName + '这件事已经在办了，按认定结果往下走，不用重复配合。' };
    }
    if (_gov352Cooling(st0, clue.key, today)) {
      return { ok: false, reason: 'cooldown',
        msg: clue.storeName + '这件事刚结案不久，机构短期内不会就同一风险再查，先把日常做扎实。' };
    }
    var store = null;
    _gov352Stores().forEach(function (s) {
      if (String(s.id) === String(clue.storeId)) store = s;
    });
    var health = store ? _gov352FindingHealth(store) : null;
    if (!store || health == null) {
      return { ok: false, reason: 'clue',
        msg: '这家店的情况还没记全，先把门店的日常记录补上再配合检查。' };
    }
    var agency = _gov352AgencyById(clue.agencyId);
    var agencyName = agency ? agency.name : _gov352CityName(clue.city) + '监管机构';
    var serious = health < _gov352Params.seriousHealth;
    var fine = serious ? _gov352FineOf(store) : 0;
    var caseId = 'gov352-' + ((st0 ? st0.seq : 0) + 1);
    var what = '缴纳' + clue.storeName + '的罚款';
    if (fine > 0) {
      var cash = _gov352Cash();
      if (cash == null || cash < fine) {
        return { ok: false, reason: 'cash', cost: fine,
          msg: '检查认定是严重问题，要罚 ' + _gov352Money(fine) +
            '，公司现金眼下不够缴纳。先把现金筹够再配合走完流程，钱一分没动。' };
      }
      var blocked = _gov352Gate(fine, opts, what);
      if (blocked) return blocked;
    }
    var had = _gov352HasState();
    var st = _gov352Ensure();
    if (!st) {
      if (fine > 0) _gov352GateRollback(opts);
      return { ok: false, reason: 'state', msg: '眼下记不下这件案件，过会儿再试。' };
    }
    if (fine > 0) {
      var why = '行政处罚罚款：' + agencyName + '检查' + clue.storeName +
        '认定严重问题（' + clue.kindName.replace('线索', '') +
        '，健康分 ' + health + '），罚款 ' + _gov352Money(fine);
      if (!_gov352Spend(fine, why, caseId)) {
        _gov352GateRollback(opts);
        if (!had) delete GAME.state.cross.gov352;
        return { ok: false, reason: 'cash', cost: fine,
          msg: '罚款没能缴出去，流程先停在这里，钱一分没动，筹够现金再来。' };
      }
      _gov352GateCommit(opts);
    }
    st.seq += 1;
    var c = {
      id: 'gov352-' + st.seq, clueKey: clue.key, kind: clue.kind,
      storeId: clue.storeId, storeName: clue.storeName, city: clue.city,
      agencyId: clue.agencyId, agencyName: agencyName,
      status: 'ordered', severity: serious ? 'serious' : 'general',
      health: health, fine: fine,
      rectifyCost: serious ? _gov352Params.rectifySerious
        : _gov352Params.rectifyGeneral,
      foundDay: today, orderedDay: today, rectifyDay: 0,
      reviewDay: 0, closedDay: 0,
      appealed: false, appealWon: false, refund: 0, refundDue: 0,
    };
    st.cases.unshift(c);
    /* 台账上限只收最旧的已结案案件，未结清的一件不丢 */
    for (var i = st.cases.length - 1; i >= 0 && st.cases.length > _gov352Params.caseCap; i--) {
      if (st.cases[i].status === 'closed') st.cases.splice(i, 1);
    }
    st.stats.cooperated += 1;
    st.stats.fines += fine;
    st.stats.spent += fine;
    var msg = _gov352Date(today) + '，' + agencyName + '受理' + clue.storeName +
      '的' + clue.kindName + '，咱们配合检查、提交了材料。检查认定' +
      (serious
        ? '严重问题：责令整改，罚款 ' + _gov352Money(fine) + ' 已从公司现金缴纳。'
        : '一般问题：责令整改，不罚款。') +
      '接下来安排整改，整改费约 ' + _gov352Money(c.rectifyCost) + '。';
    _gov352Log(st, today, c.id, msg);
    _gov352Msg = msg;
    _gov352Sel = clue.agencyId;
    return { ok: true, action: action, msg: msg, cost: fine, fine: fine,
      case: _gov352CaseView(c, today), dateTxt: _gov352Date(today) };
  }

  /* 整改与复议：按案件号或线索号找未结案件 */
  var target = null;
  if (st0) {
    st0.cases.forEach(function (c) {
      if (c.id === caseKey || c.clueKey === caseKey) {
        if (!target || c.status !== 'closed') target = c;
      }
    });
  }
  if (!target) {
    return { ok: false, reason: 'case',
      msg: '还没这件案件。先配合检查，等机构受理认定了，再谈整改与复议。' };
  }
  /* 复查已到期的案件按已结案看待，不在这里顺手改账 */
  var effectivelyClosed = target.status === 'closed' ||
    (target.status === 'rectifying' && target.reviewDay && today >= target.reviewDay);

  if (action === 'rectify') {
    if (effectivelyClosed) {
      return { ok: false, reason: 'repeat',
        msg: target.storeName + '这件案件已经结案了，不用再安排整改。' };
    }
    if (target.status === 'rectifying') {
      return { ok: false, reason: 'repeat',
        msg: target.storeName + '已经在整改中，' +
          _gov352Date(target.reviewDay) + '复查，等结果就是。' };
    }
    var cost = target.rectifyCost;
    var cash2 = _gov352Cash();
    if (cash2 == null || cash2 < cost) {
      return { ok: false, reason: 'cash', cost: cost,
        msg: '安排整改要花 ' + _gov352Money(cost) + '，公司现金眼下不够，钱一分没动。' };
    }
    var blocked2 = _gov352Gate(cost, opts, '给' + target.storeName + '安排整改');
    if (blocked2) return blocked2;
    var why2 = '责令整改：' + target.storeName + '按' + target.agencyName +
      '认定结果整改（' + _gov352Kinds[target.kind].name.replace('线索', '') +
      '，' + (target.severity === 'serious' ? '严重' : '一般') + '问题），整改费 ' +
      _gov352Money(cost);
    if (!_gov352Spend(cost, why2, target.id)) {
      _gov352GateRollback(opts);
      return { ok: false, reason: 'cash', cost: cost,
        msg: '整改费没能付出去，案件还停在责令整改，钱一分没动。' };
    }
    _gov352GateCommit(opts);
    target.status = 'rectifying';
    target.rectifyDay = today;
    target.reviewDay = today + _gov352Params.reviewDays;
    st0.stats.rectified += 1;
    st0.stats.spent += cost;
    var msg2 = _gov352Date(today) + '，' + target.storeName + '安排了整改，花了 ' +
      _gov352Money(cost) + '，' + _gov352Date(target.reviewDay) +
      '机构来复查，改到位就结案。';
    _gov352Log(st0, today, target.id, msg2);
    _gov352Msg = msg2;
    _gov352Sel = target.agencyId;
    return { ok: true, action: action, msg: msg2, cost: cost,
      case: _gov352CaseView(target, today), dateTxt: _gov352Date(today) };
  }

  /* appeal */
  if (effectivelyClosed) {
    return { ok: false, reason: 'repeat',
      msg: target.storeName + '这件案件已经结案了，复议的时限过了。' };
  }
  if (!target.fine) {
    return { ok: false, reason: 'noFine',
      msg: target.storeName + '这件案件认定的是一般问题、没有罚款，没有可复议的处罚。' };
  }
  if (target.appealed) {
    return { ok: false, reason: 'repeat',
      msg: target.storeName + '这件案件已经复议过了，结果就是那样，不再重复申请。' };
  }
  var fee = _gov352Params.appealFee;
  var cash3 = _gov352Cash();
  if (cash3 == null || cash3 < fee) {
    return { ok: false, reason: 'cash', cost: fee,
      msg: '申请复议请律师要花 ' + _gov352Money(fee) + '，公司现金眼下不够，钱一分没动。' };
  }
  var blocked3 = _gov352Gate(fee, opts, '为' + target.storeName + '的罚款申请复议');
  if (blocked3) return blocked3;
  var why3 = '行政复议律师费：' + target.storeName + '对' + target.agencyName +
    '的罚款 ' + _gov352Money(target.fine) + ' 申请复议，律师费 ' + _gov352Money(fee);
  if (!_gov352Spend(fee, why3, target.id)) {
    _gov352GateRollback(opts);
    return { ok: false, reason: 'cash', cost: fee,
      msg: '律师费没能付出去，复议还没递上去，钱一分没动。' };
  }
  _gov352GateCommit(opts);
  target.appealed = true;
  st0.stats.appeals += 1;
  st0.stats.spent += fee;
  var won = target.health >= _gov352Params.appealWinHealth;
  var refund = 0, refundDue = 0;
  if (won) {
    refund = Math.floor(target.fine / 2);
    var why4 = '行政复议退回罚款：' + target.storeName + '复议减半，' +
      target.agencyName + '退回罚款 ' + _gov352Money(refund);
    if (!_gov352Earn(refund, why4, target.id)) {
      refundDue = refund;
      refund = 0;
    }
    target.appealWon = true;
    target.refund = refund;
    target.refundDue = refundDue;
    st0.stats.refunds += refund;
  }
  var msg3 = _gov352Date(today) + '，为' + target.storeName + '的罚款申请了行政复议，' +
    '律师费 ' + _gov352Money(fee) + '。复议结果：' +
    (won
      ? '处罚减半，退回罚款 ' + _gov352Money(refund || refundDue) +
        (refundDue ? '，退回待到账，账上先记着。' : '，已回到公司现金。')
      : '维持原处理，罚款 ' + _gov352Money(target.fine) + ' 不退。') +
    '整改照常要做完。';
  _gov352Log(st0, today, target.id, msg3);
  _gov352Msg = msg3;
  _gov352Sel = target.agencyId;
  return { ok: true, action: action, msg: msg3, cost: fee,
    refund: refund, refundDue: refundDue, appealWon: won,
    case: _gov352CaseView(target, today), dateTxt: _gov352Date(today) };
}

/* ---------- 卡片：政府监管（总部总览冷色，只看不落键） ---------- */
function _gov352BtnStyle(active, disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:8px;border:1px solid rgba(90,120,160,.55);' +
    'background:' + (active ? 'rgba(90,140,200,.35)' : 'rgba(120,160,210,.14)') +
    ';color:inherit;cursor:' + (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function gov352CardHTML(selectedId) {
  var view = gov352View();
  var selId = selectedId != null ? selectedId : _gov352Sel;
  var html = '<div class="gov352-card" style="' +
    'background:linear-gradient(155deg,rgba(70,100,140,.20),' +
    'rgba(120,150,190,.08) 45%,rgba(90,120,160,.14));' +
    'border:1px solid rgba(90,120,160,.40);border-radius:12px;padding:12px">';
  html += '<div style="font-weight:700;font-size:15px">政府监管</div>';
  html += '<div style="opacity:.85;font-size:12px">' +
    _gov352Esc(view.dateTxt) + ' · ' + _gov352Esc(view.text) + '</div>';
  html += '<div style="opacity:.8;font-size:12px;margin:4px 0">' +
    '机构自己运行：人员安排、检查计划与经费都由政府那边定，企业只能配合——' +
    '接受检查、提交材料、安排整改，觉得处理不公可以申请行政复议。</div>';
  if (_gov352Msg) {
    html += '<div role="status" style="margin:6px 0">' + _gov352Esc(_gov352Msg) + '</div>';
  }
  if (!view.known) {
    html += '<div style="margin:6px 0">' + _gov352Esc(view.text) + '</div></div>';
    return html;
  }
  /* 地图机构图层开关：四类可开可关，与地图圆点同一套机构 */
  if (typeof govmap352ChipsHTML === 'function') {
    try {
      html += '<div style="margin-top:8px;font-weight:600">地图上的机构</div>' +
        '<div style="margin:4px 0">' + govmap352ChipsHTML() + '</div>';
    } catch (e) {}
  }
  /* 机构台账：点开看详情 */
  html += '<div style="margin-top:8px;font-weight:600">监管机构</div>';
  view.agencies.forEach(function (a) {
    var open = selId === a.id;
    html += '<div style="border-top:1px solid rgba(90,120,160,.30)">';
    html += '<button type="button" data-gov352-agency="' + _gov352Esc(a.id) +
      '" aria-expanded="' + (open ? 'true' : 'false') +
      '" style="display:block;width:100%;text-align:left;min-height:44px;' +
      'padding:8px 4px;background:none;border:none;color:inherit;cursor:pointer">' +
      '<span style="font-weight:600">' + _gov352Esc(a.name) + '</span>' +
      ' <span style="opacity:.75;font-size:12px">' + _gov352Esc(a.level) +
      ' · 监管咱们 ' + a.stores + ' 家店 · 待处理 ' + a.backlog + ' 件 · ' +
      _gov352Esc(a.intensity) + '</span>' +
      (open ? ' <span aria-hidden="true">▾</span>' : ' <span aria-hidden="true">▸</span>') +
      '</button>';
    if (open) {
      html += '<div style="padding:2px 4px 10px;font-size:13px">';
      html += '<div>管辖范围：' + _gov352Esc(a.jurisdiction) + '</div>';
      html += '<div style="opacity:.9">执法人员 ' + a.staff + ' 人 · ' +
        _gov352Esc(a.patrolText) + ' · ' + _gov352Esc(a.efficiencyText) + '。</div>';
      html += '<div style="opacity:.9">检查计划：' + _gov352Esc(a.plan) + '</div>';
      html += '<div style="opacity:.9">' + _gov352Esc(a.locText) + '</div>';
      var mine = view.cases.filter(function (c) { return c.agencyId === a.id; });
      html += '<div style="margin-top:6px;font-weight:600">与行无疆相关的案件</div>';
      if (!mine.length) {
        html += '<div style="opacity:.85">暂无，这家机构还没查过咱们。</div>';
      } else {
        mine.slice(0, 5).forEach(function (c) {
          html += '<div style="opacity:.9;padding:2px 0">' +
            _gov352Esc(c.orderedDateTxt) + '，' + _gov352Esc(c.storeName) +
            ' ' + _gov352Esc(c.kindName) + '，' + _gov352Esc(c.severityName) +
            (c.fine ? '，罚款 ' + _gov352Money(c.fine) : '') +
            '，' + _gov352Esc(c.statusName) + '。</div>';
        });
      }
      html += '</div>';
    }
    html += '</div>';
  });
  /* 风险线索 */
  html += '<div style="margin-top:10px;font-weight:600">眼下风险线索</div>';
  if (!view.clues.length) {
    html += '<div style="opacity:.9">眼下没有新的风险线索，各店照常把卫生、' +
      '消防和顾客评价盯紧。</div>';
  } else {
    view.clues.forEach(function (x) {
      html += '<div style="border-top:1px solid rgba(90,120,160,.30);padding:6px 4px">';
      html += '<div><span style="font-weight:600">' + _gov352Esc(x.kindName) +
        '</span> <span style="opacity:.75;font-size:12px">' +
        _gov352Esc(x.source) + ' · ' + _gov352Esc(x.agencyName) + '</span></div>';
      html += '<div style="opacity:.92">' + _gov352Esc(x.text) + '</div>';
      html += '<button type="button" data-gov352-act="' +
        _gov352Esc('cooperate|' + x.key) + '" style="' +
        _gov352BtnStyle(false, false) +
        '">配合检查，提交材料（认定严重问题会罚款）</button>';
      html += '</div>';
    });
  }
  /* 在办与已结案件 */
  if (view.cases.length) {
    html += '<div style="margin-top:10px;font-weight:600">案件办理</div>';
    view.cases.slice(0, 8).forEach(function (c) {
      html += '<div style="border-top:1px solid rgba(90,120,160,.30);padding:6px 4px">';
      html += '<div><span style="font-weight:600">' + _gov352Esc(c.storeName) +
        '</span> <span style="opacity:.85">' + _gov352Esc(c.kindName) + ' · ' +
        _gov352Esc(c.severityName) + ' · ' + _gov352Esc(c.statusName) + '</span></div>';
      html += '<div style="opacity:.88;font-size:13px">' +
        _gov352Esc(c.orderedDateTxt) + '由' + _gov352Esc(c.agencyName) + '认定' +
        (c.fine ? '，罚款 ' + _gov352Money(c.fine) + ' 已缴纳' : '，不罚款') +
        (c.status === 'rectifying'
          ? '；' + _gov352Esc(c.reviewDateTxt) + '复查' : '') +
        (c.status === 'closed' ? '；' + _gov352Esc(c.closedDateTxt) + '结案' : '') +
        (c.appealText ? '；' + _gov352Esc(c.appealText) : '') + '。</div>';
      if (c.canRectify) {
        html += '<button type="button" data-gov352-act="' +
          _gov352Esc('rectify|' + c.id) + '" style="' +
          _gov352BtnStyle(false, false) + '">安排整改 ' +
          _gov352Money(c.rectifyCost) + '</button>';
      }
      if (c.canAppeal) {
        html += '<button type="button" data-gov352-act="' +
          _gov352Esc('appeal|' + c.id) + '" style="' +
          _gov352BtnStyle(false, false) + '">申请行政复议（律师费 ' +
          _gov352Money(_gov352Params.appealFee) + '）</button>';
      }
      html += '</div>';
    });
  }
  if (view.log.length) {
    html += '<div style="margin-top:10px;font-weight:600">办理记录</div>';
    view.log.slice(0, 5).forEach(function (l) {
      html += '<div style="opacity:.85;font-size:12px;padding:2px 0">' +
        _gov352Esc(l.text) + '</div>';
    });
  }
  html += '</div>';
  return html;
}
function _gov352Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; }
  catch (e) { return false; }
}
function gov352Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _gov352Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  if (typeof govmap352BindChips === 'function') {
    try { govmap352BindChips(root, rerender); } catch (e) {}
  }
  root.querySelectorAll('[data-gov352-agency]').forEach(function (b) {
    if (b._gov352Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._gov352Bound = true;
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-gov352-agency');
      _gov352Sel = (_gov352Sel === id) ? null : id;
      done('');
    });
  });
  root.querySelectorAll('[data-gov352-act]').forEach(function (b) {
    if (b._gov352Bound) return;
    b._gov352Bound = true;
    b.addEventListener('click', function () {
      var raw = String(b.getAttribute('data-gov352-act') || '');
      var cut = raw.indexOf('|');
      var action = cut < 0 ? raw : raw.slice(0, cut);
      var key = cut < 0 ? '' : raw.slice(cut + 1);
      var r = gov352Do(action, key);
      /* 大额须老板亲手拍板时，确认后带确认重试，不让办理卡死 */
      if (r && r.needFounderConfirm &&
          _gov352Confirm(r.msg + '\n确认要办吗？')) {
        r = gov352Do(action, key, { founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，点机构、办案件后重画。 */
function gov352Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>政府监管</h4><div id="gov352Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#gov352Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = gov352CardHTML();
    gov352Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
