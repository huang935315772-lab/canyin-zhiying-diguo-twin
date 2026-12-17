/* ================= 集团组织 · 中心归位（sandbox/org-align-ops.js）v3.28 =================
 * 组织口径对齐第一小步（ORG-ARCHITECTURE-DESIGN §4/§11 路线 1）：
 * 现有 14 大中心归位到总裁办公室与各中心共十二个单元——
 * CEO 办公室升总裁办公室，拓展建设改称投资发展，法务合规
 * 改称法务与风控，品牌营销改称市场营销，审计风控改称审计
 * 监察（仍直报董事会）；质量安全降为法务与风控的下属职能，
 * 客户服务降为市场营销的下属职能，配送管理降为供应链的
 * 下属职能，战略数据的三摊事分挂总裁办公室（目标追踪）、
 * 信息技术（数据平台）、投资发展（并购与新城市评估）；
 * 产品研发从运营的菜品研发独立成中心，行政管理新设中心。
 * 账不搬家：负责人、编制、月预算一律只读现有中心原账，
 * 下属职能的编制预算随原中心一并摆出、不另记一本；战略
 * 数据分挂三处只摆职能、编制预算不重复计入任何中心，
 * 单列一行说明；产品研发与行政管理尚无独立负责人、编制
 * 与预算，如实标暂缺，不编人、不编数。以后新设的部门
 * （拆分出来的等）暂挂总裁办公室名下摆出，不会丢。
 * 股东会常设化读数：持股只读资本那边的持股账（创始人、
 * 家族、员工持股平台、早期投资人、期权池等），读不到
 * 明说暂缺；董事会席位、任期、下次开会日子只读治理那边
 * 的账，没立董事会就明说还没立。董事长与 CEO 分工摆清：
 * 董事长管治理（战略、重大投资、高管任免、监督审计），
 * CEO 管经营（预算内日常经营、各中心与区域门店），大事
 * 上董事会、日常事 CEO 拍板；眼下创始人董事长兼 CEO。
 * 本文件不改任何一摊账、不产出数值系数：纯读数与摆图。
 * 状态只记老板点开看的那个中心，挂
 * GAME.state.cross.orgalign328（随全量克隆进存档，格式
 * 仍为 1），懒种子：看卡、读快照只看不落键，老板点选
 * 中心时才落键；读档后调 orgAlignRestore(存档里的
 * cross.orgalign328，旧档传 undefined) 清洗残留。
 * 文案只写游戏世界里的事（谁管什么、谁向谁汇报、大事
 * 谁拍板），日期一律年月日。
 * 集成（集成组）接线点：
 *   - 总部页挂 orgAlignMount(el) 一行（点中心看下属职能，
 *     事件在挂载里绑好）；或摆 orgAlignCardHTML() 后自行
 *     给 [data-oa-center] 按钮绑点击调 orgAlignSelect(id)
 *     再重摆卡片。
 *   - 读档后调 orgAlignRestore(saved) 一行；不调也不丢账，
 *     只是点选记忆可能串档。 */
var ORG_ALIGN_CENTERS = [
  { id: 'president', name: '总裁办公室', kind: 'office', primaryDeptId: 'ceo',
    subDeptIds: [], shared: [{ deptId: 'str', fn: '目标追踪' }],
    functions: ['战略规划', '经营会议', '目标管理', '决议跟踪'],
    note: '原来的 CEO 办公室升格，战略数据的目标追踪一并归到这里盯。' },
  { id: 'fin', name: '财务管理中心', kind: 'center', primaryDeptId: 'fin',
    subDeptIds: [], shared: [],
    functions: ['核算', '资金', '预算', '税务', '财务分析'],
    note: '钱的账都在这里算，预算内花钱各中心自己办，超了先过财务这一关。' },
  { id: 'hr', name: '人力资源中心', kind: 'center', primaryDeptId: 'hr',
    subDeptIds: [], shared: [],
    functions: ['招聘', '组织发展', '薪酬绩效', '劳动关系'],
    note: '招人、定薪、考核、劳动关系都归这里，高管任免要上董事会。' },
  { id: 'ops', name: '运营管理中心', kind: 'center', primaryDeptId: 'ops',
    subDeptIds: [], shared: [],
    functions: ['门店运营', '区域管理', '督导巡店', '服务标准'],
    note: '门店开得好不好归这里管，区域与督导都从这里往下带。' },
  { id: 'scm', name: '供应链管理中心', kind: 'center', primaryDeptId: 'scm',
    subDeptIds: ['dlv'], shared: [],
    functions: ['供应商', '采购', '仓储', '物流配送', '成本控制'],
    note: '配送管理降为这里的下属职能，买货、存货、送货一条线管到底。' },
  { id: 'mkt', name: '市场营销中心', kind: 'center', primaryDeptId: 'mkt',
    subDeptIds: ['cs'], shared: [],
    functions: ['品牌', '广告', '会员', '营销活动', '客户服务'],
    note: '原来的品牌营销改称市场营销，客户服务降为下属职能，客人找上门有人接。' },
  { id: 'rnd', name: '产品研发中心', kind: 'center', primaryDeptId: null,
    subDeptIds: [], shared: [{ deptId: 'ops', fn: '菜品研发' }],
    functions: ['菜单研发', '配方', '食品测试', '产品迭代'],
    note: '菜品研发从运营里独立出来成中心；独立负责人、编制与预算暂缺，眼下仍与运营共用一摊人。' },
  { id: 'it', name: '信息技术中心', kind: 'center', primaryDeptId: 'it',
    subDeptIds: [], shared: [{ deptId: 'str', fn: '数据平台' }],
    functions: ['收银与门店系统', '数据平台', '网络安全', '运维'],
    note: '战略数据的数据平台一摊归到这里，门店系统与数据一处管。' },
  { id: 'invest', name: '投资发展中心', kind: 'center', primaryDeptId: 'exp',
    subDeptIds: [], shared: [{ deptId: 'str', fn: '并购与新城市评估' }],
    functions: ['商圈研究', '选址', '租赁', '开店拓展', '并购评估'],
    note: '原来的拓展建设改称投资发展，新开店与买下别人的店都先在这里算账。' },
  { id: 'law', name: '法务与风控中心', kind: 'center', primaryDeptId: 'law',
    subDeptIds: ['qa'], shared: [],
    functions: ['法律', '合同', '合规', '风险控制', '质量安全'],
    note: '质量安全降为这里的下属职能，食安巡检与合同证照一起把关。' },
  { id: 'aud', name: '审计监察中心', kind: 'center', primaryDeptId: 'aud',
    subDeptIds: [], shared: [], directToBoard: true,
    functions: ['财务审计', '门店稽核', '舞弊调查'],
    note: '原来的审计风控改称审计监察，查账的事不经 CEO，直接报董事会。' },
  { id: 'adm', name: '行政管理中心', kind: 'center', primaryDeptId: null,
    subDeptIds: [], shared: [],
    functions: ['办公设施', '行政采购', '固定资产', '后勤'],
    note: '新设中心，总部的办公、采购与后勤归到这里；负责人、编制与预算暂缺，待任命再摆。' },
];
var _oaHolders = [
  { key: 'founder', pct: 'founderPct', label: '创始人' },
  { key: 'family', pct: 'familyPct', label: '家族' },
  { key: 'platform', pct: 'platformPct', label: '员工持股平台' },
  { key: 'investor', pct: 'investorPct', label: '早期投资人' },
  { key: 'optionPool', pct: 'optionPoolPct', label: '期权池' },
  { key: 'employee', pct: 'employeePct', label: '员工行权持股' },
  { key: 'bondholder', pct: 'bondholderPct', label: '可转债转股股东' },
  { key: 'treasury', pct: 'treasuryPct', label: '库存股（公司持有）' },
  { key: 'esop2', pct: 'esop2Pct', label: '员工持股计划二期' },
];
var _oaSeatLabels = { founder: '创始人', investor: '投资人代表', independent: '独立董事', employee: '员工代表' };
var _oaRegions = [
  { id: 'south', name: '华南', cities: ['广州', '深圳', '东莞', '佛山', '珠海', '海口', '南宁'] },
  { id: 'east', name: '华东', cities: ['上海', '杭州', '南京', '苏州', '宁波', '合肥', '福州', '厦门', '济南', '青岛'] },
  { id: 'north', name: '华北', cities: ['北京', '天津', '石家庄', '太原', '呼和浩特'] },
  { id: 'central', name: '华中', cities: ['武汉', '长沙', '郑州', '南昌'] },
  { id: 'southwest', name: '西南', cities: ['成都', '重庆', '昆明', '贵阳'] },
  { id: 'northwest', name: '西北', cities: ['西安', '兰州', '银川', '西宁', '乌鲁木齐'] },
];

function _oaState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _oaNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _oaEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _oaDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.max(1, Math.floor(day)) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _oaMoney(yuan) {
  if (yuan == null) return '暂缺';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _oaDepts() {
  try { return (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) ? DEPTS : []; } catch (e) { return []; }
}
function _oaDept(id) {
  var ds = _oaDepts();
  for (var i = 0; i < ds.length; i++) if (ds[i] && ds[i].id === id) return ds[i];
  return null;
}
function _oaCenterDef(id) {
  for (var i = 0; i < ORG_ALIGN_CENTERS.length; i++) if (ORG_ALIGN_CENTERS[i].id === id) return ORG_ALIGN_CENTERS[i];
  return null;
}
/* 一个现有中心的原账读数：负责人、编制、月预算（¥万），
 * 读不到的项为 null，不编。 */
function _oaBound(v, lo, hi) {
  var n = _oaNum(v);
  return n == null ? null : Math.max(lo, Math.min(hi, n));
}
function _oaDeptView(d, role, fn) {
  if (!d) return null;
  return {
    deptId: d.id, deptName: String(d.name || d.id).slice(0, 40), role: role, fn: fn || null,
    lead: d.lead ? String(d.lead).slice(0, 40) : null,
    /* 编制预算收回界内：负数与天文数不进总账 */
    hc: _oaBound(d.hc, 0, 100000), budgetWan: _oaBound(d.budget, 0, 1000000),
    usedPct: _oaBound(d.used, 0, 1000),
  };
}

/* ---------- 十二单元归位（只读原账，不搬账、不双计） ---------- */
function orgAlignCenters() {
  var known = {};
  ORG_ALIGN_CENTERS.forEach(function (c) {
    if (c.primaryDeptId) known[c.primaryDeptId] = true;
    c.subDeptIds.forEach(function (id) { known[id] = true; });
    c.shared.forEach(function (s) { known[s.deptId] = true; });
  });
  /* 新设部门（拆分等）暂挂总裁办公室，不丢 */
  var extra = _oaDepts().filter(function (d) { return d && d.id && !known[d.id]; });
  return ORG_ALIGN_CENTERS.map(function (c) {
    var primary = c.primaryDeptId ? _oaDeptView(_oaDept(c.primaryDeptId), 'primary') : null;
    var subs = c.subDeptIds.map(function (id) { return _oaDeptView(_oaDept(id), 'sub'); })
      .filter(function (x) { return !!x; });
    if (c.id === 'president') {
      extra.forEach(function (d) {
        var v = _oaDeptView(d, 'sub', '新设部门，暂挂总裁办公室');
        if (v) subs.push(v);
      });
    }
    var shared = c.shared.map(function (s) { return _oaDeptView(_oaDept(s.deptId), 'shared', s.fn); })
      .filter(function (x) { return !!x; });
    var counted = (primary ? [primary] : []).concat(subs);
    var hc = counted.length ? counted.reduce(function (n, x) { return n + (x.hc || 0); }, 0) : null;
    var budgetWan = counted.length
      ? counted.reduce(function (n, x) { return n + (x.budgetWan || 0); }, 0) : null;
    return {
      id: c.id, name: c.name, kind: c.kind, directToBoard: !!c.directToBoard,
      functions: c.functions.slice(), note: c.note,
      lead: primary ? primary.lead : null,
      hc: hc, budgetWan: budgetWan,
      primary: primary, subs: subs, shared: shared,
      staffNote: primary ? null
        : (c.id === 'rnd' ? '独立负责人、编制与预算暂缺，眼下与运营管理中心共用一摊人'
          : '负责人、编制与预算暂缺，待任命'),
    };
  });
}
/* 归位总账：每个现有中心去了哪、编制预算计没计入。
 * 分挂三处的战略数据只摆职能不计入，单列 sharedOnly，
 * 保证计入 + 分挂 = 现有中心总账，不丢、不双计。 */
function orgAlignMapping() {
  var centers = orgAlignCenters();
  var legacy = [];
  var countedHc = 0, countedBudgetWan = 0;
  centers.forEach(function (c) {
    if (c.primary) legacy.push({ deptId: c.primary.deptId, deptName: c.primary.deptName,
      centerId: c.id, centerName: c.name, role: 'primary', counted: true });
    c.subs.forEach(function (s) {
      legacy.push({ deptId: s.deptId, deptName: s.deptName, centerId: c.id,
        centerName: c.name, role: 'sub', counted: true });
    });
    if (c.hc != null) countedHc += c.hc;
    if (c.budgetWan != null) countedBudgetWan += c.budgetWan;
  });
  var sharedIds = {};
  centers.forEach(function (c) {
    c.shared.forEach(function (s) { sharedIds[s.deptId] = true; });
  });
  var sharedOnly = [];
  Object.keys(sharedIds).forEach(function (id) {
    if (legacy.some(function (x) { return x.deptId === id; })) return; /* 已计入别处（如运营）不单列 */
    var v = _oaDeptView(_oaDept(id), 'shared');
    if (v) sharedOnly.push(v);
  });
  var totalHc = 0, totalBudgetWan = 0;
  _oaDepts().forEach(function (d) {
    var dv = _oaDeptView(d, 'total');
    if (!dv) return;
    totalHc += dv.hc || 0;
    totalBudgetWan += dv.budgetWan || 0;
  });
  return {
    centers: centers, legacy: legacy, sharedOnly: sharedOnly,
    countedHc: countedHc, countedBudgetWan: countedBudgetWan,
    sharedHc: sharedOnly.reduce(function (n, x) { return n + (x.hc || 0); }, 0),
    sharedBudgetWan: sharedOnly.reduce(function (n, x) { return n + (x.budgetWan || 0); }, 0),
    totalHc: totalHc, totalBudgetWan: totalBudgetWan,
    deptCount: _oaDepts().length,
  };
}

/* ---------- 股东会常设读数与董事会（只读真账，读不到明说暂缺） ---------- */
function orgAlignShareholders() {
  var st = _oaState();
  var eq = (st && st.capital && st.capital.equityStruct &&
    typeof st.capital.equityStruct === 'object' && !Array.isArray(st.capital.equityStruct))
    ? st.capital.equityStruct : null;
  var holders = [], totalPct = 0;
  if (eq) {
    _oaHolders.forEach(function (h) {
      var pct = _oaNum(eq[h.pct]);
      /* 单个持股超一百是坏账，不摆；合计超一百按比例收回一百，
       * 股东会读数永远不超整家公司。 */
      if (pct != null && pct > 0 && pct <= 100) {
        holders.push({ key: h.key, label: h.label, pct: Math.round(pct * 100) / 100 });
        totalPct += pct;
      }
    });
    if (totalPct > 100) {
      holders.forEach(function (h) { h.pct = Math.round(h.pct / totalPct * 10000) / 100; });
      totalPct = 100;
    }
  }
  var available = holders.length > 0;
  var gov = (st && st.governance && typeof st.governance === 'object' && !Array.isArray(st.governance))
    ? st.governance : null;
  var board = (gov && gov.board && typeof gov.board === 'object' && !Array.isArray(gov.board))
    ? gov.board : null;
  var seats = (board && Array.isArray(board.seats))
    ? board.seats.filter(function (s) { return s && typeof s === 'object'; }).slice(0, 30) : [];
  var majorLineYuan = null;
  try {
    if (typeof governanceMajorLineYuan === 'function') majorLineYuan = _oaNum(governanceMajorLineYuan());
  } catch (e) {}
  return {
    available: available,
    holders: holders,
    totalPct: available ? Math.round(totalPct * 100) / 100 : null,
    duties: ['选举董事', '决定利润分配', '批准重大事项'],
    note: available
      ? '股东会是公司最高权力：董事谁来当、利润怎么分、重大事项批不批，都在这里定。'
      : '持股账暂缺：谁占多少股眼下读不到，股东会先摆着，不编持股。',
    board: {
      established: !!board,
      seats: seats.map(function (s) {
        return { type: s.type || null, label: _oaSeatLabels[s.type] || '董事',
          name: s.name ? String(s.name).slice(0, 40) : null, vacant: !!s.vacant };
      }),
      termEndTxt: board && _oaBound(board.termEndDay, 1, 100000) != null ? _oaDate(board.termEndDay) : null,
      nextMeetingTxt: board && _oaBound(board.nextMeetingDay, 1, 100000) != null ? _oaDate(board.nextMeetingDay) : null,
      majorLineYuan: majorLineYuan,
      note: board
        ? '董事会管战略、重大投资与高管任免，审计监察查账直接报到这里。'
        : '董事会还没立起来：眼下大事仍由老板拍板，立起来后重大事项先上会表决。',
    },
  };
}

/* ---------- 董事长与 CEO 分工（治理 vs 经营，人话摆清） ---------- */
function orgAlignRoles() {
  var sh = orgAlignShareholders();
  var line = sh.board.majorLineYuan;
  return {
    samePerson: true,
    samePersonNote: '眼下创始人董事长兼 CEO，治理与经营一把抓；将来聘了职业 CEO，老板退居董事长专管大事，日常经营交 CEO。',
    chairman: {
      title: '董事长 · 管治理',
      duties: ['主持董事会，定战略方向', '重大投资、收购与分红先上会', '高管任免由董事会定', '盯着审计监察，查账结果直接报董事会'],
    },
    ceo: {
      title: 'CEO · 管经营',
      duties: ['预算内日常经营自己拍板', '带总裁办公室、各中心与区域门店', '开经营会议，盯决议落实', '门店、供应链、营销的日常事不过董事会'],
    },
    boundaryNote: line != null
      ? '分界线摆明：投资满 ' + _oaMoney(line) + ' 的大事先上董事会表决，没到这条线的日常经营 CEO 拍板就办，不用事事等开会。'
      : '分界线摆明：重大投资、收购、分红、股权变动这类大事上董事会表决，预算内的日常经营 CEO 拍板就办，不用事事等开会。',
  };
}

/* ---------- 区域与门店（六大区，无店明说未开拓） ---------- */
function orgAlignRegions() {
  var st = _oaState();
  var stores = (st && st.stores && typeof st.stores === 'object') ? st.stores : null;
  var perCity = {}, counted = 0;
  var list = stores && Array.isArray(stores.list) ? stores.list : [];
  if (list.length) {
    list.slice(0, 100000).forEach(function (s) {
      if (s && s.city) { perCity[s.city] = (perCity[s.city] || 0) + 1; counted++; }
    });
  } else if (stores) {
    var gz = _oaBound(stores.gz, 0, 100000);
    if (gz != null) { perCity['广州'] = Math.floor(gz); counted += Math.floor(gz); }
    var byCity = (stores.byCity && typeof stores.byCity === 'object') ? stores.byCity : {};
    Object.keys(byCity).slice(0, 500).forEach(function (city) {
      var n = _oaBound(byCity[city], 0, 100000);
      if (n != null && n > 0) {
        perCity[city] = Math.min(100000, (perCity[city] || 0) + Math.floor(n));
        counted += Math.floor(n);
      }
    });
    counted = Math.min(100000, counted);
  }
  var total = stores ? _oaBound(stores.total, 0, 100000) : null;
  if (total != null) total = Math.floor(total);
  var regions = _oaRegions.map(function (r) {
    var n = 0, cities = [];
    r.cities.forEach(function (city) {
      if (perCity[city] > 0) { n += perCity[city]; cities.push(city + ' ' + perCity[city] + ' 家'); }
    });
    return { id: r.id, name: r.name, storeCount: n, cities: cities, opened: n > 0 };
  });
  return {
    regions: regions,
    storeTotal: total,
    countedStores: counted,
    note: total != null && counted < total
      ? '门店一共 ' + total + ' 家，眼下能对上城市的 ' + counted + ' 家，其余分布暂缺，不硬分到各区。'
      : (total != null ? '门店一共 ' + total + ' 家，区域总经理带城市经理、督导再到店长，一级带一级。'
        : '门店总数暂缺，区域先摆着，有店的区才算开拓。'),
  };
}

/* ---------- 状态：只记点选的中心，懒种子只看不落键 ---------- */
function _oaHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.orgalign328 && typeof GAME.state.cross.orgalign328 === 'object' &&
      !Array.isArray(GAME.state.cross.orgalign328));
  } catch (e) { return false; }
}
function _oaClean(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var sel = (typeof raw.selectedCenterId === 'string' && _oaCenterDef(raw.selectedCenterId))
    ? raw.selectedCenterId : null;
  var day = _oaNum(raw.updatedDay);
  return { v: 1, selectedCenterId: sel,
    updatedDay: day != null ? Math.max(0, Math.min(100000, Math.floor(day))) : 0 };
}
function _oaPeek() {
  if (!_oaHasState()) return null;
  try { return _oaClean(GAME.state.cross.orgalign328); } catch (e) { return null; }
}
function _oaSelectedId() {
  var st = _oaPeek();
  return (st && st.selectedCenterId) || 'president';
}
/* 老板点选中心才落键；点错了什么都不改。 */
function orgAlignSelect(centerId) {
  if (!_oaCenterDef(centerId)) return { ok: false, reason: '没有这个中心。' };
  var st = _oaState();
  if (!st) return { ok: false, reason: '眼下摆不开这张图。' };
  if (!st.cross || typeof st.cross !== 'object' || Array.isArray(st.cross)) {
    st.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var day = 0;
  try { day = Math.floor(GAME.state.time.day) || 0; } catch (e) {}
  st.cross.orgalign328 = { v: 1, selectedCenterId: centerId, updatedDay: day };
  return { ok: true, selectedCenterId: centerId };
}
/* 读档后以存档为准：传存档里的 orgalign328，旧档传
 * undefined 删掉残留；坏值清洗成没点选过。 */
function orgAlignRestore(saved) {
  if (arguments.length === 0) return _oaPeek();
  var st = _oaState();
  if (!st) return null;
  if (!st.cross || typeof st.cross !== 'object' || Array.isArray(st.cross)) {
    st.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _oaClean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) st.cross.orgalign328 = cleaned;
  else delete st.cross.orgalign328;
  return _oaPeek();
}

function orgAlignSnapshot() {
  var mapping = orgAlignMapping();
  return {
    engaged: _oaHasState(),
    selectedCenterId: _oaSelectedId(),
    centers: mapping.centers, legacy: mapping.legacy, sharedOnly: mapping.sharedOnly,
    countedHc: mapping.countedHc, countedBudgetWan: mapping.countedBudgetWan,
    sharedHc: mapping.sharedHc, sharedBudgetWan: mapping.sharedBudgetWan,
    totalHc: mapping.totalHc, totalBudgetWan: mapping.totalBudgetWan,
    deptCount: mapping.deptCount,
    shareholders: orgAlignShareholders(),
    roles: orgAlignRoles(),
    regions: orgAlignRegions(),
  };
}
function orgAlignView() { return orgAlignSnapshot(); }
function orgAlignKpis() {
  var v = orgAlignSnapshot();
  var founder = v.shareholders.holders.filter(function (h) { return h.key === 'founder'; })[0];
  return [
    ['总部各中心', v.centers.length + ' 个单元', '总裁办公室带各中心，负责人与编制摆在图上'],
    ['总部编制', v.totalHc + ' 人', '月预算 ¥' + v.totalBudgetWan + ' 万'],
    ['创始人持股', founder ? founder.pct + '%' : '暂缺',
      v.shareholders.available ? '股东会定董事选举、利润分配与重大事项' : '持股账暂缺，不编'],
    ['区域门店', v.regions.storeTotal != null ? v.regions.storeTotal + ' 家' : '暂缺',
      v.regions.regions.filter(function (r) { return r.opened; }).map(function (r) { return r.name; }).join('、') + '已开拓'],
  ];
}

/* ---------- 界面：层级线一张图，点中心看下属职能 ---------- */
function _oaPctTxt(pct) {
  return (Math.round(pct * 10) / 10).toString().replace(/\.0$/, '') + '%';
}
function _oaCenterMeta(c) {
  if (c.hc == null) return '编制与月预算暂缺';
  return '编制 ' + c.hc + ' 人 · 月预算 ¥' + c.budgetWan + ' 万';
}
function orgAlignCardHTML(selectedId) {
  var v = orgAlignSnapshot();
  var selId = _oaCenterDef(selectedId) ? selectedId : v.selectedCenterId;
  var sel = v.centers.filter(function (c) { return c.id === selId; })[0] || v.centers[0];
  var sh = v.shareholders, roles = v.roles, rg = v.regions;
  var node = function (title, body) {
    return '<div style="border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;' +
      'padding:8px 12px;text-align:center;background:rgba(128,160,200,.08)">' +
      '<div style="font-size:14px;font-weight:800">' + _oaEsc(title) + '</div>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + body + '</div></div>';
  };
  var link = '<div style="width:2px;height:14px;margin:0 auto;background:var(--line,rgba(128,128,128,.45))"></div>';
  var holderTxt = sh.available
    ? sh.holders.map(function (h) { return _oaEsc(h.label) + ' ' + _oaPctTxt(h.pct); }).join(' · ')
    : '持股账暂缺，谁占多少股眼下读不到';
  var boardTxt = sh.board.established
    ? (sh.board.seats.length
        ? sh.board.seats.map(function (s) {
            return _oaEsc(s.label) + (s.vacant ? '（席位空着）' : (s.name ? ' ' + _oaEsc(s.name) : ''));
          }).join(' · ')
        : '席位暂缺')
      + (sh.board.termEndTxt ? '<br>本届任期到 ' + _oaEsc(sh.board.termEndTxt) + '，到期开股东会改选' : '')
      + (sh.board.nextMeetingTxt ? '<br>下次开会 ' + _oaEsc(sh.board.nextMeetingTxt) : '')
    : '董事会还没立起来，眼下大事仍由老板拍板';
  var tiles = v.centers.map(function (c) {
    var on = c.id === sel.id;
    return '<button type="button" data-oa-center="' + c.id + '" style="text-align:left;cursor:pointer;' +
      'border:1px solid ' + (on ? 'var(--accent,#d9a441)' : 'var(--line,rgba(128,128,128,.35))') + ';' +
      'border-radius:9px;padding:7px 9px;background:' + (on ? 'rgba(217,164,65,.14)' : 'rgba(128,160,200,.06)') + ';' +
      'color:inherit;font:inherit">' +
      '<div style="font-size:12.5px;font-weight:800">' + _oaEsc(c.name) +
      (c.directToBoard ? ' <small style="color:var(--mut);font-weight:700">直报董事会</small>' : '') + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700;line-height:1.6">' +
      _oaEsc(c.lead || '负责人暂缺') + '<br>' + _oaEsc(_oaCenterMeta(c)) + '</div></button>';
  }).join('');
  var fnRows = sel.functions.map(function (f) {
    return '<span style="border:1px solid var(--line,rgba(128,128,128,.35));border-radius:999px;' +
      'padding:2px 9px;font-size:11.5px;font-weight:700">' + _oaEsc(f) + '</span>';
  }).join(' ');
  var subRows = [];
  if (sel.primary) {
    subRows.push('本中心原账：' + sel.primary.deptName + '，' +
      (sel.primary.lead || '负责人暂缺') + '，编制 ' + (sel.primary.hc == null ? '暂缺' : sel.primary.hc + ' 人') +
      '，月预算 ' + (sel.primary.budgetWan == null ? '暂缺' : '¥' + sel.primary.budgetWan + ' 万') + '。');
  }
  sel.subs.forEach(function (s) {
    subRows.push('下属职能：' + s.deptName + (s.fn ? '（' + s.fn + '）' : '') + '，' +
      (s.lead || '负责人暂缺') + '，编制 ' + (s.hc == null ? '暂缺' : s.hc + ' 人') +
      '，月预算 ' + (s.budgetWan == null ? '暂缺' : '¥' + s.budgetWan + ' 万') + '，账仍记在它自己名下。');
  });
  sel.shared.forEach(function (s) {
    subRows.push(s.fn + '一摊由' + s.deptName + '的人在做（' + (s.lead || '负责人暂缺') +
      '），编制与预算仍记在' + s.deptName + '名下，这里不重复算。');
  });
  if (sel.staffNote) subRows.push(sel.staffNote + '。');
  var detail = '<div style="border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;' +
    'padding:9px 12px;margin-top:10px">' +
    '<div style="font-size:13px;font-weight:800">' + _oaEsc(sel.name) + ' · 下属职能</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:7px 0">' + fnRows + '</div>' +
    '<div style="font-size:11.5px;font-weight:700;line-height:1.8">' + _oaEsc(sel.note) + '</div>' +
    subRows.map(function (t) {
      return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' + _oaEsc(t) + '</div>';
    }).join('') + '</div>';
  var sharedNote = v.sharedOnly.length
    ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8;margin-top:8px">' +
      v.sharedOnly.map(function (s) {
        return _oaEsc(s.deptName) + '的三摊事分挂总裁办公室、信息技术与投资发展，它的编制 ' +
          (s.hc == null ? '暂缺' : s.hc + ' 人') + '、月预算 ' +
          (s.budgetWan == null ? '暂缺' : '¥' + s.budgetWan + ' 万') +
          '仍记在自己名下，没有重复算进任何中心。';
      }).join('') + '</div>'
    : '';
  var regionChips = rg.regions.map(function (r) {
    return '<div style="flex:1;min-width:96px;border:1px solid var(--line,rgba(128,128,128,.35));' +
      'border-radius:9px;padding:6px 8px;text-align:center;background:rgba(128,160,200,.06)">' +
      '<div style="font-size:12.5px;font-weight:800">' + _oaEsc(r.name) + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700;line-height:1.6">' +
      (r.opened ? _oaEsc(r.cities.join(' · ')) : '未开拓') + '</div></div>';
  }).join('');
  var roleBox = function (r) {
    return '<div style="flex:1;min-width:200px;border:1px solid var(--line,rgba(128,128,128,.35));' +
      'border-radius:10px;padding:8px 12px;background:rgba(128,160,200,.08)">' +
      '<div style="font-size:13px;font-weight:800;text-align:center">' + _oaEsc(r.title) + '</div>' +
      r.duties.map(function (d) {
        return '<div style="font-size:11.5px;font-weight:700;line-height:1.8">· ' + _oaEsc(d) + '</div>';
      }).join('') + '</div>';
  };
  return '<div class="miniCard glass" id="orgAlignCard" style="margin-bottom:12px"><h4>集团组织</h4>' +
    '<div class="cpNote" style="margin:6px 0">谁管什么、谁向谁汇报，一张图摆清：股东会定大事的方向，董事会把关，' +
    '董事长管治理、CEO 管经营，往下是总裁办公室与各中心，再到区域与门店。点一个中心，看它底下管哪些事。</div>' +
    node('股东会', holderTxt + '<br>' + _oaEsc(sh.note)) + link +
    node('董事会', boardTxt + '<br>' + _oaEsc(sh.board.note)) + link +
    '<div style="display:flex;gap:10px;flex-wrap:wrap">' + roleBox(roles.chairman) + roleBox(roles.ceo) + '</div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8;margin-top:7px">' +
    _oaEsc(roles.samePersonNote) + _oaEsc(roles.boundaryNote) + '</div>' + link +
    '<div style="font-size:12.5px;font-weight:800;text-align:center;margin-bottom:7px">总裁办公室与各中心</div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px">' + tiles + '</div>' +
    detail + sharedNote + link +
    '<div style="font-size:12.5px;font-weight:800;text-align:center;margin-bottom:7px">区域事业部</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap">' + regionChips + '</div>' + link +
    node('门店', _oaEsc(rg.note) + '<br>店长对自己那家店的盈亏负责，督导巡店整改，城市经理与区域总经理一级带一级。') +
    '</div>';
}
/* 总部页挂载：摆图并绑点选，点了记下看的是哪个中心再重摆。 */
function orgAlignMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="orgAlignBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#orgAlignBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = orgAlignCardHTML();
    if (box.querySelectorAll) {
      box.querySelectorAll('[data-oa-center]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          orgAlignSelect(btn.getAttribute('data-oa-center'));
          draw();
        });
      });
    }
  };
  draw();
}
