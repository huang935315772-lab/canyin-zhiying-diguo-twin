/* ================= 集团组织 · 区域事业部三级（sandbox/org-region-ops.js）v3.32 =================
 * 组织路线第三小步（ORG-ARCHITECTURE-DESIGN §5/§11 路线 3）：
 * 华南/华东/华北/华中/西南/西北六大区摆成三级——区域总经理
 * 带城市经理、城市经理带督导、督导巡店带店长。门店按真实
 * 城市归区：先读门店名册每家店的城市，名册还没摆出来时读
 * 城市分布账（广州数 + 各城市数，与中心归位同一口径）；
 * 对不上城市的门店与认不出的城市明说暂缺、单列未归区，
 * 不硬分、不编数。没开拓的区就摆未开拓，不编人。
 * 三级岗的人只读运营管理中心真实名册：名册岗位「区域经理」
 * 的人按华南、华东、华北的顺序带先开拓的区（名册没记辖区，
 * 顺序对位摆在明处，老板任命后钉住不再挪）；「运营督导」
 * 按各区门店多少摊开巡店（门店多的区多派，摊法摆在明处）。
 * 名册里没有城市经理这个岗，有店的城市一律明说待任命、
 * 眼下由区域经理直带督导，不编人。名册还没摆出来时人数读
 * 岗位编制账、姓名明说暂缺，工资按岗位薪资带中位粗估并
 * 标明。管理跨度 = 本区门店 ÷ 在岗督导，一名督导管超过
 * 八家店标吃紧、超过十家标很吃紧，没督导的区同样吃紧。
 * 区域编制 = 区域总经理一岗 + 有店城市的城市经理岗 +
 * 督导岗（每八家店一岗向上取整）；组织成本只读原账派生
 * 摆数、不另记账：工资是摊到本区的人在名册上的月薪合计，
 * 社保公积金按工资的百分之三十二派生（与工资预算同一
 * 口径），管理费按工资一成派生估算，三笔都不从这里扣钱。
 * 老板亲手能办两件事（都真扣钱、都有冷却）：
 *   ① 为吃紧区域增派督导：临时多派一名督导巡店整改，
 *      包干花钱、管三十天；正派着且还剩多于五天不重复
 *      花钱，临到期且仍吃紧可续派。不吃紧的区不派——
 *      人手够了还派人是白花钱。
 *   ② 任命区域经理：给已开拓却没人带的区任命一位区域
 *      总经理，人从名册里店长教练中挑绩效最高、在职的
 *      那位晋升（真人真名，不编人；名册里挑不出人就
 *      拒绝），花任命交接的钱，任命后长期带这一区。
 *   老板精力有限，任一件事办完，七天内不再办下一件，
 *   防一天把六个区全办一遍刷好处。
 * 后果只经部门办事速度一处出口
 * orgRegionCombinedSpeedFactor(部门)：既有高管那一截
 * （orgExecSpeedFactor，在场才读）乘上区域这一截——增派
 * 的督导每名在岗期间办事约快百分之零点八，任命的区域
 * 总经理每位约快百分之零点六，区域这一截合计至多约快
 * 百分之二，合并后压在正负百分之五之内。区域的事只
 * 利索运营管理中心一处（督导巡店整改归它带），别的
 * 中心原样返回既有那一截；没增派、没任命时恒等于既有
 * 系数，开局零变化。钱只经 GAME.mut.money.spend 真扣
 * （进人力账），过大额聚合门；被拦、现金不够、冷却没到、
 * 区不吃紧、区里已有人带，一分不动、不落键。
 * 状态挂 GAME.state.cross.orgregion332（随全量克隆进
 * 存档，格式仍为 1），懒种子：只看卡、读快照、算办事
 * 快慢都不落键，第一次真办成一件事才建；台账记年月日
 * 并经 feedAdd 挂进公司动态。文案只写游戏世界里的事
 * （哪区几家店、谁带哪区、一名督导管几家店、花多少钱
 * 管到哪天），日期一律年月日。
 * 集成（集成组）接线点：
 *   - 本文件排在 org-exec-ops.js 之后拼入（读它那一截
 *     时全守卫，先后不致命，但按此序最稳）。
 *   - 办事耗时只改一处口径：talent.js 里两处
 *     orgExecSpeedFactor(d.id) 调用换成
 *     orgRegionCombinedSpeedFactor(d.id)（它内部已含高管
 *     那一截，不要两个系数相乘、不要再叠一层封顶）。
 *   - 总部页或运营管理中心页挂 orgRegionMount(el) 一行
 *     （按钮事件在挂载里绑好）；或自摆 orgRegionCardHTML()
 *     后调 orgRegionBind(box, 重画函数)。
 *   - 日界调 orgRegionTick(day) 一行（增派到期提醒，不调
 *     也不丢账，打开卡片会懒结算）；读档后调
 *     orgRegionRestore(存档里的 cross.orgregion332，旧档
 *     传 undefined) 清洗残留。
 * 入口：orgRegionView() 一屏读数、orgRegionOf(区) 单区
 * 读数、orgRegionDispatchSupervisor(区, opts) 增派督导、
 * orgRegionAppointManager(区, opts) 任命区域经理、
 * orgRegionCombinedSpeedFactor(部门) 办事快慢单一出口。 */
var ORG_REGION_PARAMS = {
  dispatchCost: 15000,       /* 增派一名督导三十天包干：月薪加差旅 */
  dispatchDays: 30,          /* 一次增派管三十天 */
  dispatchRenewWindow: 5,    /* 还剩五天内且仍吃紧可续派 */
  appointCost: 18000,        /* 任命一位区域总经理：交接与调薪预付 */
  globalCooldownDays: 7,     /* 老板办完一件，七天内不再办下一件 */
  spanTight: 8,              /* 一名督导管超过八家店算吃紧 */
  spanVeryTight: 10,         /* 超过十家算很吃紧 */
  storesPerSupervisor: 8,    /* 督导编制：每八家店一岗 */
  dispatchGain: 0.008,       /* 增派督导在岗，运营办事约快百分之零点八 */
  appointGain: 0.006,        /* 任命一位区域总经理，运营办事约快百分之零点六 */
  regionGainCap: 0.02,       /* 区域这一截合计至多约快百分之二 */
  combinedFloor: 0.95,       /* 与高管那一截合并后压在正负百分之五内 */
  combinedCap: 1.05,
  socialRate: 0.32,          /* 社保公积金按工资百分之三十二（工资预算口径） */
  mgmtRate: 0.10,            /* 管理费按工资一成派生估算，只摆数 */
  logCap: 40,
};
/* 六大区与各自的城市（在中心归位六大区口径上补齐常见城市，
 * 认不出的城市单列未归区，不硬分）。顺序即名册区域经理
 * 对位带区的顺序：华南、华东、华北先带。 */
var ORG_REGIONS = [
  { id: 'south', name: '华南', cities: ['广州', '深圳', '东莞', '佛山', '珠海', '中山', '惠州', '汕头', '湛江', '海口', '三亚', '南宁', '桂林', '柳州'] },
  { id: 'east', name: '华东', cities: ['上海', '杭州', '南京', '苏州', '宁波', '无锡', '常州', '南通', '扬州', '徐州', '温州', '合肥', '福州', '厦门', '泉州', '济南', '青岛', '烟台', '潍坊'] },
  { id: 'north', name: '华北', cities: ['北京', '天津', '石家庄', '唐山', '保定', '太原', '大同', '呼和浩特', '包头'] },
  { id: 'central', name: '华中', cities: ['武汉', '长沙', '郑州', '洛阳', '南昌', '赣州', '襄阳', '宜昌', '岳阳'] },
  { id: 'southwest', name: '西南', cities: ['成都', '重庆', '昆明', '大理', '贵阳', '遵义', '绵阳'] },
  { id: 'northwest', name: '西北', cities: ['西安', '宝鸡', '榆林', '兰州', '天水', '银川', '西宁', '乌鲁木齐'] },
];
var _org332Msg = '';

function _org332Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _org332Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _org332Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _org332Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _org332Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _org332Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _org332RegionDef(id) {
  for (var i = 0; i < ORG_REGIONS.length; i++) if (ORG_REGIONS[i].id === id) return ORG_REGIONS[i];
  return null;
}
function _org332BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _org332Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}

/* ---------- 门店按真实城市归区（读不到明说暂缺，不硬分） ---------- */
/* 先读门店名册每家店的城市（已关店的不再归区管）；名册还
 * 没摆出来时读城市分布账（广州数 + 各城市数）。两处都读
 * 不到返回 null，各区门店数标暂缺。认不出的城市单列。 */
function _org332StoreCounts() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) {}
  var stores = (st && st.stores && typeof st.stores === 'object') ? st.stores : null;
  if (!stores) return null;
  var perCity = Object.create(null), counted = 0, source = null; /* 城市名可能是 toString 这类词 */
  var list = Array.isArray(stores.list) ? stores.list : [];
  if (list.length) {
    source = 'list';
    list.slice(0, 100000).forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      if (s.status === '已关店' || s.status === 'closed') return;
      var city = (typeof s.city === 'string' && s.city) ? s.city.slice(0, 20) : '城市暂缺';
      perCity[city] = Math.min(100000, (perCity[city] || 0) + 1);
      counted++;
    });
  } else {
    var gz = (typeof stores.gz === 'number' && isFinite(stores.gz))
      ? Math.max(0, Math.min(100000, Math.floor(stores.gz))) : null;
    var byCity = (stores.byCity && typeof stores.byCity === 'object' && !Array.isArray(stores.byCity))
      ? stores.byCity : null;
    if (gz == null && !byCity) return null;
    source = 'byCity';
    if (byCity) {
      Object.keys(byCity).slice(0, 500).forEach(function (city) {
        if (_org332BadId(city)) return;
        var n = (typeof byCity[city] === 'number' && isFinite(byCity[city]))
          ? Math.max(0, Math.min(100000, Math.floor(byCity[city]))) : 0;
        if (n > 0) {
          perCity[city] = Math.min(100000, (perCity[city] || 0) + n);
          counted += n;
        }
      });
    }
    /* 广州数与各城市数里若都有广州，是同一批店记了两处，
     * 以多的那处为准，不许相加双计。 */
    if (gz) {
      var gzCounted = perCity['广州'] || 0;
      if (gz > gzCounted) {
        perCity['广州'] = gz;
        counted += gz - gzCounted;
      }
    }
    if (!counted) return null;
  }
  var total = (typeof stores.total === 'number' && isFinite(stores.total))
    ? Math.max(0, Math.min(100000, Math.floor(stores.total))) : null;
  return { perCity: perCity, counted: Math.min(100000, counted), total: total, source: source };
}

/* ---------- 名册三级岗的人（只读真实名册，不编人） ---------- */
/* 岗位编制账一行：编制、在岗、薪资带中位（名册没摆出来时
 * 人数与工资粗估的依据）。 */
function _org332PosRow(slot) {
  try {
    var rows = (typeof DEPT_POS !== 'undefined' && DEPT_POS && Array.isArray(DEPT_POS.ops))
      ? DEPT_POS.ops : [];
    for (var i = 0; i < rows.length; i++) {
      if (rows[i] && rows[i][0] === slot) {
        var band = String(rows[i][3] || '').replace(/¥|k/g, '').split('–');
        var lo = (+band[0] || 0) * 1000, hi = (+band[1] || 0) * 1000;
        return {
          quota: Math.max(0, Math.floor(_org332Num(rows[i][1], 0, 10000, 0))),
          onDuty: Math.max(0, Math.floor(_org332Num(rows[i][2], 0, 10000, 0))),
          salaryMid: (lo && hi) ? Math.round((lo + hi) / 2) : null,
        };
      }
    }
  } catch (e) {}
  return { quota: 0, onDuty: 0, salaryMid: null };
}
/* 名册里运营管理中心某个岗位的人（姓名、月薪、绩效、状态）。
 * 名册还没摆出来返回 null——人数改读岗位编制账，姓名暂缺，
 * 绝不替老板编一个人出来。 */
function _org332Roster(slot) {
  try {
    if (typeof EMP === 'undefined' || !Array.isArray(EMP)) return null;
    return EMP.filter(function (e) {
      /* 离职的人不在岗：不带区、不巡店、不计工资。没记
       * 状态的按在职算，试用期也算在岗。 */
      return e && typeof e === 'object' && e.dept === 'ops' && e.slot === slot && e.name
        && (!e.status || e.status === '在职' || e.status === '试用期');
    }).map(function (e) {
      return {
        name: String(e.name).slice(0, 20),
        salary: (typeof e.salary === 'number' && isFinite(e.salary) && e.salary > 0)
          ? Math.min(1000000, Math.round(e.salary)) : null,
        perf: (typeof e.perf === 'number' && isFinite(e.perf)) ? Math.round(e.perf) : null,
        ability: (typeof e.ability === 'number' && isFinite(e.ability)) ? Math.round(e.ability) : null,
        status: e.status ? String(e.status).slice(0, 10) : '在职',
      };
    });
  } catch (e) { return null; }
}
/* 一摊人的月薪合计：名册在场逐人加真数；名册不在场按岗位
 * 薪资带中位乘人数粗估并标 rough。 */
function _org332SalaryOf(people, count, slot) {
  if (people) {
    var sum = 0, missing = false;
    people.forEach(function (p) {
      if (p.salary != null) sum += p.salary; else missing = true;
    });
    return { salary: sum, rough: missing };
  }
  var row = _org332PosRow(slot);
  return { salary: row.salaryMid != null ? row.salaryMid * count : 0, rough: true };
}

/* ---------- 状态：挂 cross.orgregion332，懒种子、坏档清洗 ---------- */
function _org332HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orgregion332 && typeof GAME.state.cross.orgregion332 === 'object' && !Array.isArray(GAME.state.cross.orgregion332)); } catch (e) { return false; }
}
function _org332Blank() {
  return { v: 1, lastActionDay: null, regions: {},
    stats: { dispatches: 0, appointments: 0, spentTotal: 0 }, log: [] };
}
/* 坏档清洗：只认六大区，原型键与陌生区丢掉；增派管到天荒
 * 地老收回界内（临到期续派至多管到今天之后三十五天）；
 * 任命的人只认店长教练晋升这一路，姓名截断。 */
function _org332Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _org332Day();
  var out = _org332Blank();
  out.lastActionDay = (st.lastActionDay == null || !isFinite(+st.lastActionDay)) ? null
    : Math.min(today, Math.round(_org332Num(st.lastActionDay, 0, 100000, 0)));
  var raw = (st.regions && typeof st.regions === 'object' && !Array.isArray(st.regions)) ? st.regions : {};
  ORG_REGIONS.forEach(function (def) {
    var rec = raw[def.id];
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return;
    var clean = {
      extraStartDay: (rec.extraStartDay == null || !isFinite(+rec.extraStartDay)) ? null
        : Math.min(today, Math.round(_org332Num(rec.extraStartDay, 0, 100000, 0))),
      extraUntilDay: (rec.extraUntilDay == null || !isFinite(+rec.extraUntilDay)) ? null
        : Math.round(_org332Num(rec.extraUntilDay, 0,
            today + ORG_REGION_PARAMS.dispatchDays + ORG_REGION_PARAMS.dispatchRenewWindow, 0)),
      extraCost: Math.round(_org332Num(rec.extraCost, 0, 1000000, 0)),
      expiredNotified: rec.expiredNotified ? 1 : 0,
      lastDispatchDay: (rec.lastDispatchDay == null || !isFinite(+rec.lastDispatchDay)) ? null
        : Math.min(today, Math.round(_org332Num(rec.lastDispatchDay, 0, 100000, 0))),
      appointed: null,
    };
    if (clean.extraUntilDay == null || clean.extraStartDay == null) {
      clean.extraStartDay = null; clean.extraUntilDay = null; clean.extraCost = 0;
    }
    var ap = rec.appointed;
    if (ap && typeof ap === 'object' && !Array.isArray(ap) &&
        typeof ap.name === 'string' && ap.name.trim() && ap.fromSlot === '店长教练') {
      clean.appointed = {
        name: ap.name.trim().slice(0, 20), fromSlot: '店长教练',
        day: Math.min(today, Math.round(_org332Num(ap.day, 0, 100000, 0))),
        cost: Math.round(_org332Num(ap.cost, 0, 1000000, 0)),
      };
    }
    if (clean.extraUntilDay != null || clean.appointed || clean.lastDispatchDay != null) {
      out.regions[def.id] = clean;
    }
  });
  /* 同一个人不许同时带两个区拿两份好处：同名任命只留一区
   * （优先留有店的区），其余收回待任命。任命的人若已在
   * 名册上离职，也收回，不让离职的人继续带区。 */
  var counts0 = _org332StoreCounts();
  var openedOf = function (def) {
    return !!(counts0 && def.cities.some(function (c) { return counts0.perCity[c] > 0; }));
  };
  var leftNames = Object.create(null);
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
      var seenEmp = Object.create(null);
      EMP.forEach(function (e) {
        if (!e || typeof e !== 'object' || !e.name) return;
        var nm = String(e.name).slice(0, 20);
        if (!e.status || e.status === '在职' || e.status === '试用期') seenEmp[nm] = true;
        else if (!seenEmp[nm]) leftNames[nm] = true;
      });
      Object.keys(seenEmp).forEach(function (nm) { delete leftNames[nm]; });
    }
  } catch (e) {}
  var appointedSeen = Object.create(null);
  ORG_REGIONS.forEach(function (def) {
    var rec = out.regions[def.id];
    if (!rec || !rec.appointed) return;
    if (leftNames[rec.appointed.name]) { rec.appointed = null; return; }
    var prevId = appointedSeen[rec.appointed.name];
    if (!prevId) { appointedSeen[rec.appointed.name] = def.id; return; }
    var prevDef = _org332RegionDef(prevId);
    if (openedOf(def) && prevDef && !openedOf(prevDef)) {
      out.regions[prevId].appointed = null;
      appointedSeen[rec.appointed.name] = def.id;
    } else {
      rec.appointed = null;
    }
  });
  ORG_REGIONS.forEach(function (def) {
    var rec = out.regions[def.id];
    if (rec && rec.extraUntilDay == null && !rec.appointed && rec.lastDispatchDay == null) {
      delete out.regions[def.id];
    }
  });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    dispatches: Math.round(_org332Num(stats.dispatches, 0, 100000, 0)),
    appointments: Math.round(_org332Num(stats.appointments, 0, 100000, 0)),
    spentTotal: Math.round(_org332Num(stats.spentTotal, 0, 100000000, 0)),
  };
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, ORG_REGION_PARAMS.logCap)
    .map(function (x) { return { day: Math.round(_org332Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _org332Peek() {
  if (!_org332HasState()) return null;
  try { return _org332Clean(JSON.parse(JSON.stringify(GAME.state.cross.orgregion332))); } catch (e) { return null; }
}
function _org332Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_org332HasState()) GAME.state.cross.orgregion332 = _org332Blank();
  var cleaned = _org332Clean(GAME.state.cross.orgregion332);
  GAME.state.cross.orgregion332 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 orgregion332，旧档传
 * undefined 删掉残留。 */
function orgRegionRestore(saved) {
  if (arguments.length === 0) return _org332Peek();
  _org332Msg = ''; /* 上一局卡上的话不带进这一局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _org332Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.orgregion332 = cleaned;
  else delete GAME.state.cross.orgregion332;
  return _org332Peek();
}
function _org332Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORG_REGION_PARAMS.logCap) st.log.length = ORG_REGION_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '创始人', text, '组织'); } catch (e) {}
}
function _org332Spend(amount, regionId, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'orgregion332', id: String(regionId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _org332Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _org332Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _org332GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _org332GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 六大区一屏读数（只读，不落键） ---------- */
/* 督导按各区门店多少摊开：先按比例取整，余数大的区先补
 * 一名；门店为零的区不摊。摊的是名册在岗督导总数，增派
 * 的临时督导另算。 */
function _org332AllocateSupervisors(regions, poolCount) {
  var opened = regions.filter(function (r) { return r.storeCount > 0; });
  var totalStores = opened.reduce(function (n, r) { return n + r.storeCount; }, 0);
  var alloc = {};
  regions.forEach(function (r) { alloc[r.id] = 0; });
  if (!totalStores || poolCount <= 0) return alloc;
  var remainders = [];
  var assigned = 0;
  opened.forEach(function (r, ix) {
    var exact = poolCount * r.storeCount / totalStores;
    alloc[r.id] = Math.floor(exact);
    assigned += alloc[r.id];
    remainders.push({ id: r.id, rem: exact - Math.floor(exact), ix: ix });
  });
  remainders.sort(function (a, b) { return (b.rem - a.rem) || (a.ix - b.ix); });
  for (var i = 0; assigned < poolCount && i < remainders.length; i++) {
    alloc[remainders[i].id]++;
    assigned++;
  }
  return alloc;
}
function orgRegionView() {
  var today = _org332Day();
  var st = _org332Peek();
  var counts = _org332StoreCounts();
  var mgrRoster = _org332Roster('区域经理');
  var supRoster = _org332Roster('运营督导');
  var mgrPos = _org332PosRow('区域经理');
  var supPos = _org332PosRow('运营督导');
  var mgrPoolCount = mgrRoster ? mgrRoster.length : mgrPos.onDuty;
  var supPoolCount = supRoster ? supRoster.length : supPos.onDuty;
  var appointedNames = Object.create(null);
  if (st) {
    Object.keys(st.regions).forEach(function (id) {
      var ap = st.regions[id].appointed;
      if (ap) appointedNames[ap.name] = id;
    });
  }
  /* 区域经理对位带区：已任命的区钉住任命的人，其余已开拓
   * 的区按华南、华东、华北顺序分名册里的人，分完为止。 */
  var base = ORG_REGIONS.map(function (def) {
    var cities = [], storeCount = null;
    if (counts) {
      storeCount = 0;
      def.cities.forEach(function (city) {
        if (counts.perCity[city] > 0) {
          cities.push({ city: city, stores: counts.perCity[city] });
          storeCount += counts.perCity[city];
        }
      });
    }
    return { def: def, cities: cities, storeCount: storeCount };
  });
  var alloc = _org332AllocateSupervisors(
    base.map(function (b) { return { id: b.def.id, storeCount: b.storeCount || 0 }; }),
    supPoolCount);
  var mgrQueue = mgrRoster
    ? mgrRoster.filter(function (p) { return !appointedNames[p.name]; })
    : null;
  var mgrQueueCount = mgrPoolCount;
  var supCursor = 0;
  var regions = base.map(function (b) {
    var def = b.def;
    var opened = b.storeCount != null && b.storeCount > 0;
    var rec = st ? st.regions[def.id] : null;
    var appointed = rec ? rec.appointed : null;
    var manager = null;
    if (!opened) {
      manager = { name: null, slot: null, status: '未开拓', appointed: false,
        note: def.name + '还没开拓，区域总经理的岗先空着，有店了再任命。' };
    } else if (appointed) {
      manager = { name: appointed.name, slot: '区域总经理', status: '已任命', appointed: true,
        fromSlot: appointed.fromSlot, appointedDay: appointed.day,
        appointedTxt: _org332Date(appointed.day),
        note: appointed.name + '由店长教练晋升任命，' + _org332Date(appointed.day) + '起带' + def.name + '。' };
    } else if (mgrQueue && mgrQueue.length) {
      var person = mgrQueue.shift();
      manager = { name: person.name, slot: '区域经理', status: '在岗', appointed: false,
        salary: person.salary, perf: person.perf,
        note: person.name + '是名册里的区域经理，眼下带' + def.name + '。' };
    } else if (!mgrRoster && mgrQueueCount > 0) {
      mgrQueueCount--;
      manager = { name: null, slot: '区域经理', status: '在岗', appointed: false,
        note: '名册里有区域经理带' + def.name + '，姓名暂缺，名册摆出来再对名字。' };
    } else {
      manager = { name: null, slot: null, status: '待任命', appointed: false,
        note: def.name + '还没有区域总经理，老板任命一位才有人带这一片。' };
    }
    var allocated = opened ? (alloc[def.id] || 0) : 0;
    var supNames = null;
    if (supRoster) {
      supNames = supRoster.slice(supCursor, supCursor + allocated);
      supCursor += allocated;
    }
    var extraActive = !!(rec && rec.extraUntilDay != null &&
      today >= rec.extraStartDay && today <= rec.extraUntilDay);
    var extraDaysLeft = extraActive ? rec.extraUntilDay - today : 0;
    var onDutySup = allocated + (extraActive ? 1 : 0);
    var span = (opened && onDutySup > 0)
      ? Math.round(b.storeCount / onDutySup * 10) / 10 : null;
    var tight = opened && (onDutySup === 0 || span > ORG_REGION_PARAMS.spanTight);
    var tightLevel = !tight ? '从容'
      : (onDutySup === 0 || span > ORG_REGION_PARAMS.spanVeryTight) ? '很吃紧' : '吃紧';
    var cityQuota = opened ? b.cities.length : 0;
    var supQuota = opened
      ? Math.max(1, Math.ceil(b.storeCount / ORG_REGION_PARAMS.storesPerSupervisor)) : 0;
    var staffingQuota = opened ? 1 + cityQuota + supQuota : 0;
    var staffingOnDuty = opened
      ? ((manager.status === '在岗' || manager.status === '已任命') ? 1 : 0) + onDutySup : 0;
    /* 组织成本只读原账派生：工资加社保公积金加管理费。 */
    var mgrSalary = { salary: 0, rough: false };
    if (opened && (manager.status === '在岗' || manager.status === '已任命')) {
      if (manager.salary != null) mgrSalary = { salary: manager.salary, rough: false };
      else if (appointed) {
        var coach = (_org332Roster('店长教练') || []).filter(function (p) {
          return p.name === appointed.name;
        })[0];
        mgrSalary = coach && coach.salary != null
          ? { salary: coach.salary, rough: false }
          : _org332SalaryOf(null, 1, '区域经理');
      } else {
        mgrSalary = _org332SalaryOf(null, 1, '区域经理');
      }
    }
    var supSalary = _org332SalaryOf(supNames, allocated, '运营督导');
    var salary = mgrSalary.salary + supSalary.salary;
    var social = Math.round(salary * ORG_REGION_PARAMS.socialRate);
    var mgmt = Math.round(salary * ORG_REGION_PARAMS.mgmtRate);
    var canDispatch = tight && (!extraActive ||
      extraDaysLeft <= ORG_REGION_PARAMS.dispatchRenewWindow);
    return {
      id: def.id, name: def.name,
      storeCount: b.storeCount, cities: b.cities, opened: opened,
      manager: manager,
      cityManagers: {
        quota: cityQuota, onDuty: 0, names: [],
        status: opened ? '待任命' : '未开拓',
        note: opened
          ? '名册里暂无城市经理这个岗，' + cityQuota + ' 座有店的城市待任命，眼下由区域经理直带督导。'
          : def.name + '未开拓，城市经理的岗先空着。',
      },
      supervisors: {
        quota: supQuota, allocated: allocated, onDuty: onDutySup,
        names: supNames ? supNames.map(function (p) { return p.name; }) : null,
        extraActive: extraActive,
        extraUntilDay: extraActive ? rec.extraUntilDay : null,
        extraUntilTxt: extraActive ? _org332Date(rec.extraUntilDay) : null,
        extraDaysLeft: extraDaysLeft,
        span: span, tight: tight, tightLevel: tightLevel,
        spanTxt: !opened ? '未开拓'
          : onDutySup === 0 ? '没督导巡店'
          : '一名督导管 ' + span + ' 家店',
      },
      staffing: { quota: staffingQuota, onDuty: staffingOnDuty },
      cost: {
        salary: salary, social: social, mgmt: mgmt,
        total: salary + social + mgmt,
        rough: mgrSalary.rough || supSalary.rough,
      },
      canDispatch: canDispatch,
      dispatchCost: ORG_REGION_PARAMS.dispatchCost,
      canAppoint: opened && manager.status === '待任命',
      appointCost: ORG_REGION_PARAMS.appointCost,
      note: !opened
        ? (b.storeCount == null
            ? def.name + '的门店分布暂缺，先不摆人。'
            : def.name + '还没有店，未开拓，不摆人。')
        : tight
          ? def.name + b.storeCount + ' 家店，' +
            (onDutySup === 0 ? '还没有督导巡店' : '一名督导管 ' + span + ' 家店') +
            '，' + tightLevel + '，巡店整改容易拖。'
          : def.name + b.storeCount + ' 家店，一名督导管 ' + span + ' 家店，巡得过来。',
    };
  });
  var unassigned = [], unassignedCount = 0;
  if (counts) {
    var knownCity = Object.create(null);
    ORG_REGIONS.forEach(function (def) {
      def.cities.forEach(function (c) { knownCity[c] = true; });
    });
    Object.keys(counts.perCity).forEach(function (city) {
      if (!knownCity[city]) {
        unassigned.push({ city: city, stores: counts.perCity[city] });
        unassignedCount += counts.perCity[city];
      }
    });
  }
  var assignedStores = regions.reduce(function (n, r) { return n + (r.storeCount || 0); }, 0);
  var nextTxt = (st && st.lastActionDay != null &&
    today - st.lastActionDay < ORG_REGION_PARAMS.globalCooldownDays)
    ? _org332Date(st.lastActionDay + ORG_REGION_PARAMS.globalCooldownDays) : '';
  return {
    today: today, dateTxt: _org332Date(today), engaged: !!st,
    regions: regions,
    pool: {
      regionManagers: mgrRoster ? mgrRoster.map(function (p) { return p.name; }) : null,
      regionManagerQuota: mgrPos.quota, regionManagerOnDuty: mgrPoolCount,
      supervisors: supRoster ? supRoster.map(function (p) { return p.name; }) : null,
      supervisorQuota: supPos.quota, supervisorOnDuty: supPoolCount,
      rosterMissing: !mgrRoster || !supRoster,
    },
    totals: {
      storeTotal: counts ? counts.total : null,
      countedStores: counts ? counts.counted : null,
      assignedStores: counts ? assignedStores : null,
      unassigned: unassigned, unassignedCount: unassignedCount,
      openedRegions: regions.filter(function (r) { return r.opened; }).length,
      tightRegions: regions.filter(function (r) { return r.supervisors.tight; })
        .map(function (r) { return r.name; }),
      staffingQuota: regions.reduce(function (n, r) { return n + r.staffing.quota; }, 0),
      staffingOnDuty: regions.reduce(function (n, r) { return n + r.staffing.onDuty; }, 0),
      costTotal: regions.reduce(function (n, r) { return n + r.cost.total; }, 0),
      salaryTotal: regions.reduce(function (n, r) { return n + r.cost.salary; }, 0),
    },
    note: !counts
      ? '门店分布暂缺：哪座城有几家店眼下读不到，六大区先摆着，不硬分、不编数。'
      : (counts.total != null && counts.counted < counts.total
          ? '门店一共 ' + counts.total + ' 家，眼下能对上城市的 ' + counts.counted +
            ' 家，其余分布暂缺，不硬分到各区；跨度与吃紧只按对得上的门店算。'
          : '门店按所在城市归区，区域总经理带城市经理、督导再到店长，一级带一级。') +
        (unassignedCount
          ? '另有 ' + unassignedCount + ' 家店的城市还没归进六大区（' +
            unassigned.map(function (u) { return u.city + ' ' + u.stores + ' 家'; }).join('、') +
            '），先单列着。'
          : ''),
    nextTxt: nextTxt,
    stats: st ? st.stats : { dispatches: 0, appointments: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function orgRegionOf(regionId) {
  var v = orgRegionView();
  for (var i = 0; i < v.regions.length; i++) {
    if (v.regions[i].id === regionId) return v.regions[i];
  }
  return null;
}
function orgRegionKpis() {
  var v = orgRegionView();
  return [
    ['已开拓大区', v.totals.openedRegions + ' / 6',
      v.regions.filter(function (r) { return r.opened; }).map(function (r) { return r.name; }).join('、') || '还没开拓'],
    ['吃紧区域', v.totals.tightRegions.length ? v.totals.tightRegions.join('、') : '没有',
      '一名督导管超过八家店算吃紧'],
    ['区域编制', v.totals.staffingOnDuty + ' / ' + v.totals.staffingQuota + ' 人',
      '区域总经理、城市经理与督导三级岗'],
    ['区域组织成本', _org332Money(v.totals.costTotal) + ' / 月',
      '工资、社保公积金与管理费都算在里面'],
  ];
}

/* ---------- 因果单一出口：部门办事速度 ---------- */
/* 区域这一截（只供摆数）：增派督导在岗与任命的区域总经理
 * 合成，封顶约百分之二。没办过恒为零。集成处不要拿它再
 * 乘一遍——用下面的 orgRegionCombinedSpeedFactor。 */
function orgRegionGain() {
  var st = _org332Peek();
  if (!st) return 0;
  var today = _org332Day();
  var counts = _org332StoreCounts();
  var gain = 0;
  var appointedCounted = Object.create(null);
  ORG_REGIONS.forEach(function (def) {
    var rec = st.regions[def.id];
    if (!rec) return;
    var opened = false;
    if (counts) {
      opened = def.cities.some(function (c) { return counts.perCity[c] > 0; });
    }
    if (!opened) return;
    if (rec.extraUntilDay != null && today >= rec.extraStartDay && today <= rec.extraUntilDay) {
      gain += ORG_REGION_PARAMS.dispatchGain;
    }
    if (rec.appointed && !appointedCounted[rec.appointed.name]) {
      appointedCounted[rec.appointed.name] = true;
      gain += ORG_REGION_PARAMS.appointGain;
    }
  });
  return Math.round(Math.min(ORG_REGION_PARAMS.regionGainCap, gain) * 10000) / 10000;
}
/* 办事快慢单一出口：既有高管那一截乘区域这一截，合并压在
 * 正负百分之五内。区域的事只利索运营管理中心，别的中心
 * 原样返回既有那一截；没增派、没任命恒等于既有系数。 */
function orgRegionCombinedSpeedFactor(deptId) {
  var base = 1;
  try {
    if (typeof orgExecSpeedFactor === 'function') {
      var f = +orgExecSpeedFactor(deptId);
      if (isFinite(f) && f > 0) base = f;
    }
  } catch (e) {}
  var gain = deptId === 'ops' ? orgRegionGain() : 0;
  var combined = base * (1 + gain);
  combined = Math.max(ORG_REGION_PARAMS.combinedFloor,
    Math.min(ORG_REGION_PARAMS.combinedCap, combined));
  return Math.round(combined * 10000) / 10000;
}

/* ---------- 老板亲手：增派督导 / 任命区域经理 ---------- */
function _org332Precheck(regionId) {
  var def = _org332BadId(regionId) ? null : _org332RegionDef(regionId);
  if (!def) return { ok: false, reason: 'none', msg: '先定好是哪一个区，六大区都在名单上。' };
  var view = orgRegionView();
  var region = null;
  view.regions.forEach(function (r) { if (r.id === def.id) region = r; });
  var today = _org332Day();
  var st = _org332Peek();
  if (st && st.lastActionDay != null &&
      today - st.lastActionDay < ORG_REGION_PARAMS.globalCooldownDays) {
    return { ok: false, reason: 'cooldown', region: region,
      msg: '老板刚亲自办过区域的事，' +
        _org332Date(st.lastActionDay + ORG_REGION_PARAMS.globalCooldownDays) +
        '之后再办下一件——增派督导、任命区域经理都得老板亲自盯，急不来，钱一分没动。' };
  }
  return { ok: true, def: def, region: region, today: today };
}
/* 真扣钱才落键：现金、大额门都过了才花钱，花成之后才记账。
 * 拒绝零副作用。 */
function _org332Commit(pre, cost, what, why, opts, apply) {
  var cash = _org332Cash();
  if (cash != null && cash < cost) {
    return { ok: false, reason: 'cash', cost: cost, cash: cash,
      msg: '账上现金只有 ' + _org332Money(cash) + '，' + what + '要 ' + _org332Money(cost) +
        '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _org332Gate(cost, opts, what);
  if (blocked) return blocked;
  if (!_org332Spend(cost, pre.def.id, why)) {
    _org332GateRollback(opts);
    return { ok: false, reason: 'cash', cost: cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _org332GateCommit(opts);
  var st = _org332Ensure();
  if (!st.regions[pre.def.id]) {
    st.regions[pre.def.id] = {
      extraStartDay: null, extraUntilDay: null, extraCost: 0,
      expiredNotified: 0, lastDispatchDay: null, appointed: null,
    };
  }
  apply(st, st.regions[pre.def.id]);
  st.lastActionDay = pre.today;
  st.stats.spentTotal += cost;
  return { ok: true, st: st, rec: st.regions[pre.def.id] };
}
/* 为吃紧区域增派督导：临时多派一名，管三十天，真扣包干钱。 */
function orgRegionDispatchSupervisor(regionId, opts) {
  opts = _org332Opts(opts);
  var pre = _org332Precheck(regionId);
  if (!pre.ok) return pre;
  var region = pre.region;
  var what = '给' + pre.def.name + '增派督导';
  if (!region.opened) {
    return { ok: false, reason: 'unopened',
      msg: region.storeCount == null
        ? pre.def.name + '的门店分布暂缺，哪片吃紧还看不清，先不派人，钱一分没动。'
        : pre.def.name + '还没有店，未开拓，不用派督导，钱一分没动。' };
  }
  if (!region.supervisors.tight) {
    return { ok: false, reason: 'notTight',
      msg: pre.def.name + '一名督导管 ' + region.supervisors.span +
        ' 家店，巡得过来，不吃紧就别多花这笔钱，钱一分没动。' };
  }
  if (region.supervisors.extraActive &&
      region.supervisors.extraDaysLeft > ORG_REGION_PARAMS.dispatchRenewWindow) {
    return { ok: false, reason: 'active',
      msg: pre.def.name + '已经增派了督导，管到' + region.supervisors.extraUntilTxt +
        '，还剩 ' + region.supervisors.extraDaysLeft + ' 天，临到期仍吃紧再续派，别重复花钱。' };
  }
  var cost = ORG_REGION_PARAMS.dispatchCost;
  var renewing = region.supervisors.extraActive;
  var untilDay = renewing
    ? region.supervisors.extraUntilDay + ORG_REGION_PARAMS.dispatchDays
    : pre.today + ORG_REGION_PARAMS.dispatchDays - 1;
  var why = '增派督导：' + pre.def.name + '临时多派一名督导巡店整改三十天';
  var done = _org332Commit(pre, cost, what, why, opts, function (st, rec) {
    if (!renewing) rec.extraStartDay = pre.today;
    rec.extraUntilDay = untilDay;
    rec.extraCost = cost;
    rec.expiredNotified = 0;
    rec.lastDispatchDay = pre.today;
    st.stats.dispatches++;
  });
  if (!done.ok) return done;
  var after = orgRegionOf(pre.def.id);
  var text = '老板' + _org332Date(pre.today) + '给' + pre.def.name +
    (renewing ? '续派' : '增派') + '了一名督导：' + pre.def.name + region.storeCount +
    ' 家店原先' + (region.supervisors.onDuty === 0
      ? '没督导巡店'
      : '一名督导管 ' + region.supervisors.span + ' 家店') + '，' +
    region.supervisors.tightLevel + '；多派一名后' +
    (after && after.supervisors.span != null
      ? '一名督导管 ' + after.supervisors.span + ' 家店' : '有人巡店了') +
    '，包干花了 ' + _org332Money(cost) + '，管到' + _org332Date(untilDay) +
    '。巡店整改利索一点，运营管理中心办事约快百分之' +
    (Math.round(orgRegionGain() * 1000) / 10) + '。';
  _org332Log(done.st, pre.today, text);
  _org332Msg = '✔ ' + text;
  return { ok: true, regionId: pre.def.id, regionName: pre.def.name, cost: cost,
    untilDay: untilDay, untilTxt: _org332Date(untilDay), renewing: renewing,
    span: after ? after.supervisors.span : null,
    factor: orgRegionCombinedSpeedFactor('ops'), msg: _org332Msg };
}
/* 任命区域经理：从名册店长教练里挑绩效最高、在职的那位
 * 晋升带这一区，真扣任命交接的钱。挑不出人就拒绝。 */
function _org332AppointCandidate() {
  var coaches = _org332Roster('店长教练');
  if (!coaches) return null;
  var st = _org332Peek();
  var appointedNames = Object.create(null);
  if (st) {
    Object.keys(st.regions).forEach(function (id) {
      var ap = st.regions[id].appointed;
      if (ap) appointedNames[ap.name] = true;
    });
  }
  var pool = coaches.filter(function (p) {
    return p.status === '在职' && !appointedNames[p.name];
  });
  pool.sort(function (a, b) {
    return ((b.perf || 0) - (a.perf || 0)) || ((b.ability || 0) - (a.ability || 0));
  });
  return pool.length ? pool[0] : null;
}
function orgRegionAppointManager(regionId, opts) {
  opts = _org332Opts(opts);
  var pre = _org332Precheck(regionId);
  if (!pre.ok) return pre;
  var region = pre.region;
  var what = '给' + pre.def.name + '任命区域经理';
  if (!region.opened) {
    return { ok: false, reason: 'unopened',
      msg: region.storeCount == null
        ? pre.def.name + '的门店分布暂缺，先看清哪片有店再任命，钱一分没动。'
        : pre.def.name + '还没有店，未开拓，先开出店来再任命区域经理，钱一分没动。' };
  }
  if (region.manager.status !== '待任命') {
    return { ok: false, reason: 'seated',
      msg: pre.def.name + '已经有人带了' +
        (region.manager.name ? '（' + region.manager.name + '）' : '') +
        '，不用再任命，钱一分没动。' };
  }
  var candidate = _org332AppointCandidate();
  if (!candidate) {
    return { ok: false, reason: 'noCandidate',
      msg: '名册里眼下挑不出能晋升带区的店长教练，先把人培养出来再任命，钱一分没动。' };
  }
  var cost = ORG_REGION_PARAMS.appointCost;
  var why = '任命区域经理：' + candidate.name + '晋升带' + pre.def.name;
  var done = _org332Commit(pre, cost, what, why, opts, function (st, rec) {
    rec.appointed = {
      name: candidate.name, fromSlot: '店长教练', day: pre.today, cost: cost,
    };
    st.stats.appointments++;
  });
  if (!done.ok) return done;
  var text = '老板' + _org332Date(pre.today) + '任命' + candidate.name + '带' +
    pre.def.name + '：他原是店长教练，绩效 ' + (candidate.perf != null ? candidate.perf : '暂缺') +
    ' 分，晋升为' + pre.def.name + '区域总经理，带这一片 ' + region.storeCount +
    ' 家店，任命交接花了 ' + _org332Money(cost) +
    '。有人专管这一片，巡店整改有人盯，运营管理中心办事约快百分之' +
    (Math.round(orgRegionGain() * 1000) / 10) + '。';
  _org332Log(done.st, pre.today, text);
  _org332Msg = '✔ ' + text;
  return { ok: true, regionId: pre.def.id, regionName: pre.def.name,
    name: candidate.name, fromSlot: '店长教练', cost: cost,
    factor: orgRegionCombinedSpeedFactor('ops'), msg: _org332Msg };
}
/* 日界/懒结算：增派到期提醒一次，重复调不重复记；没动过
 * 这摊事直接返回不落键。 */
function orgRegionTick(day) {
  var out = { ended: 0 };
  if (!_org332HasState()) return out;
  var today = (day == null) ? _org332Day()
    : Math.round(_org332Num(day, 0, 100000, _org332Day()));
  var st = _org332Ensure();
  if (!st) return out;
  ORG_REGIONS.forEach(function (def) {
    var rec = st.regions[def.id];
    if (rec && rec.extraUntilDay != null && today > rec.extraUntilDay && !rec.expiredNotified) {
      rec.expiredNotified = 1;
      out.ended++;
      _org332Log(st, rec.extraUntilDay + 1, def.name + '增派的督导到期撤下了，管到' +
        _org332Date(rec.extraUntilDay) + '为止；这一片若还吃紧，老板可以再增派一名。');
    }
  });
  return out;
}

/* ---------- 界面：六大区三级岗一张卡，老板亲手增派、任命 ---------- */
function orgRegionCardHTML() {
  orgRegionTick();
  var v = orgRegionView();
  var msg = _org332Msg;
  _org332Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var tiles = v.regions.map(function (r) {
    var head = '<div style="font-size:13px;font-weight:800">' + _org332Esc(r.name) +
      ' <small style="color:var(--mut);font-weight:700">' +
      (r.storeCount == null ? '门店分布暂缺'
        : r.opened ? r.cities.map(function (c) { return c.city + ' ' + c.stores + ' 家'; }).join(' · ')
        : '未开拓') + '</small>' +
      (r.supervisors.tight
        ? ' <span style="color:#d9534f;font-weight:800">' + r.supervisors.tightLevel + '</span>' : '') +
      '</div>';
    var mgrLine = '区域总经理：' + (r.manager.name
      ? '<b>' + _org332Esc(r.manager.name) + '</b>（' + _org332Esc(r.manager.status) + '）'
      : _org332Esc(r.manager.status)) + ' · ' + _org332Esc(r.manager.note);
    var cityLine = '城市经理：' + _org332Esc(r.cityManagers.status) +
      (r.opened ? '（' + r.cityManagers.quota + ' 座有店的城市）' : '') +
      ' · ' + _org332Esc(r.cityManagers.note);
    var supLine = '督导：编制 ' + r.supervisors.quota + ' 名 · 在岗 ' + r.supervisors.onDuty +
      ' 名' + (r.supervisors.names && r.supervisors.names.length
        ? '（' + r.supervisors.names.map(_org332Esc).join('、') + '）'
        : r.opened && r.supervisors.allocated > 0 ? '（姓名暂缺）' : '') +
      (r.supervisors.extraActive
        ? '，含增派一名管到' + _org332Esc(r.supervisors.extraUntilTxt) : '') +
      ' · ' + _org332Esc(r.supervisors.spanTxt) +
      (r.opened ? '（' + r.supervisors.tightLevel + '）' : '');
    var costLine = r.opened
      ? '区域编制 ' + r.staffing.onDuty + ' / ' + r.staffing.quota + ' 人 · 组织成本约 ' +
        _org332Money(r.cost.total) + ' / 月（工资 ' + _org332Money(r.cost.salary) +
        '、社保公积金 ' + _org332Money(r.cost.social) + '、管理费 ' +
        _org332Money(r.cost.mgmt) + (r.cost.rough ? '，粗估' : '') + '）'
      : '区域编制与组织成本等开拓后再摆';
    var btns = '';
    if (r.opened) {
      btns += r.canDispatch
        ? '<button class="actBtn" data-orgregion-dispatch="' + r.id + '" style="' + btnStyle +
          '">增派督导 · 花 ' + _org332Money(r.dispatchCost) + ' 管三十天</button>'
        : '<button class="actBtn" disabled aria-pressed="false" style="' + btnStyle +
          '">增派督导 · ' + (r.supervisors.tight ? '已增派，临到期再续' : '不吃紧，不用派') + '</button>';
      if (r.canAppoint) {
        btns += '<button class="actBtn" data-orgregion-appoint="' + r.id + '" style="' + btnStyle +
          '">任命区域经理 · 花 ' + _org332Money(r.appointCost) + '</button>';
      }
    }
    return '<div style="border:1px solid ' +
      (r.supervisors.tight ? 'rgba(217,83,79,.55)' : 'var(--line,rgba(128,128,128,.35))') +
      ';border-radius:10px;padding:9px 11px;background:rgba(128,160,200,.06)">' + head +
      '<div style="font-size:11.5px;font-weight:700;line-height:1.8">' + mgrLine + '<br>' +
      cityLine + '<br>' + supLine + '<br>' + _org332Esc(costLine) + '</div>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' +
      _org332Esc(r.note) + '</div>' +
      (btns ? '<div style="margin-top:4px">' + btns + '</div>' : '') + '</div>';
  }).join('');
  var logRows = v.log.map(function (x) {
    return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
      _org332Esc(_org332Date(x.day)) + ' ' + _org332Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="orgRegionCard" style="margin-bottom:12px"><h4>区域事业部</h4>' +
    '<div class="cpNote" style="margin:6px 0">六大区一级带一级：区域总经理带城市经理、督导巡店带店长。' +
    '一名督导管超过八家店就吃紧，巡店整改容易拖，老板可以给吃紧的区增派一名督导管三十天；' +
    '已开拓却没人带的区，可以从店长教练里任命一位区域经理。' +
    _org332Esc(v.note) +
    (v.nextTxt ? '老板刚办过一件，' + _org332Esc(v.nextTxt) + '之后再办下一件。' : '') + '</div>' +
    (msg ? '<div style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0">' + _org332Esc(msg) + '</div>' : '') +
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:8px">' + tiles + '</div>' +
    (logRows ? '<div style="margin-top:9px">' + logRows + '</div>' : '') +
    '</div>';
}
function _org332Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function orgRegionBind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var done = function (m) {
    _org332Msg = m || '';
    if (typeof redraw === 'function') redraw();
  };
  var runWithGate = function (run, first) {
    var r = first;
    if (r && r.needFounderConfirm && _org332Confirm(r.msg + '\n确认要办吗？')) {
      r = run({ founderConfirmed: true });
    }
    done(r && r.msg);
  };
  box.querySelectorAll('[data-orgregion-dispatch]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-orgregion-dispatch');
      var r = orgRegionOf(id);
      if (!r) return;
      if (!_org332Confirm('给' + r.name + '增派一名督导，花 ' +
        _org332Money(ORG_REGION_PARAMS.dispatchCost) + ' 管三十天，巡店整改利索一点。确认吗？')) return;
      runWithGate(function (opts) { return orgRegionDispatchSupervisor(id, opts); },
        orgRegionDispatchSupervisor(id, {}));
    });
  });
  box.querySelectorAll('[data-orgregion-appoint]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-orgregion-appoint');
      var r = orgRegionOf(id);
      if (!r) return;
      if (!_org332Confirm('给' + r.name + '任命一位区域经理，从店长教练里晋升，花 ' +
        _org332Money(ORG_REGION_PARAMS.appointCost) + '。确认吗？')) return;
      runWithGate(function (opts) { return orgRegionAppointManager(id, opts); },
        orgRegionAppointManager(id, {}));
    });
  });
}
function orgRegionMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="orgRegionBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#orgRegionBox');
  if (!box) return;
  var draw = function () { box.innerHTML = orgRegionCardHTML(); orgRegionBind(box, draw); };
  draw();
}
